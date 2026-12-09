"use client";

import { useCallback, useEffect, useState } from "react";
import { buildWeatherApiUrl, withWeatherApiHeaders } from "@/lib/api/weatherClient";
import {
  parseRidgecastForecast,
  parseRidgecastWeather,
  WeatherResult,
} from "@/lib/weather/forecast";

type WeatherStatus = "idle" | "loading" | "success" | "error";

type WeatherOptions = {
  mode?: "forecast" | "now";
  enabled?: boolean;
  timeoutMs?: number;
};

type WeatherState = {
  status: WeatherStatus;
  data?: WeatherResult;
  error?: Error;
  reload: () => void;
};

export class WeatherFetchError extends Error {
  status?: number;
  payload?: unknown;

  constructor(message: string, options?: { status?: number; payload?: unknown }) {
    super(message);
    this.name = "WeatherFetchError";
    this.status = options?.status;
    this.payload = options?.payload;
  }
}

type CachedEntry = {
  data: WeatherResult;
  expiresAt: number;
};

const cache = new Map<string, CachedEntry>();
const inflight = new Map<string, Promise<WeatherResult>>();
const MAX_CONCURRENT = 3;
let activeFetches = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot() {
  if (activeFetches < MAX_CONCURRENT) {
    activeFetches += 1;
    return Promise.resolve(() => releaseSlot());
  }
  return new Promise<() => void>((resolve) => {
    waitQueue.push(() => {
      activeFetches += 1;
      resolve(() => releaseSlot());
    });
  });
}

function releaseSlot() {
  activeFetches = Math.max(0, activeFetches - 1);
  const next = waitQueue.shift();
  if (next) {
    next();
  }
}

async function fetchWithTimeout(url: string, timeoutMs: number, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, ...init });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

function makeKey(slug: string, mode: "forecast" | "now") {
  return `${slug}:${mode}`;
}

function getNextSlotExpiration(now: Date = new Date()) {
  const next = new Date(now);
  const minutes = next.getMinutes();
  if (minutes < 15) {
    next.setMinutes(15, 0, 0);
  } else if (minutes < 45) {
    next.setMinutes(45, 0, 0);
  } else {
    next.setHours(next.getHours() + 1, 15, 0, 0);
  }

  if (next.getTime() <= now.getTime()) {
    next.setTime(now.getTime() + 30 * 60 * 1000);
  }
  return next.getTime();
}

// Persisted copy so reloads and new tabs reuse a reading instead of spending
// the shared browser key's hourly quota again. `raw` is dropped (unused, large).
const STORAGE_PREFIX = "skiwatch:weather:v1:";
// On a failed fetch, a stored reading this recent is shown instead of an error.
const STALE_FALLBACK_MS = 6 * 60 * 60 * 1000;

type StoredEntry = CachedEntry & { fetchedAt: number };

function readStored(key: string): StoredEntry | undefined {
  try {
    const text = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (!text) return undefined;
    const entry = JSON.parse(text) as StoredEntry;
    if (!entry?.data?.summary || typeof entry.expiresAt !== "number") return undefined;
    return entry;
  } catch {
    return undefined;
  }
}

function writeStored(key: string, entry: StoredEntry) {
  try {
    window.localStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify({ ...entry, data: { ...entry.data, raw: null } })
    );
  } catch {
    /* storage full or unavailable: the in-memory cache still works */
  }
}

function getCachedResult(key: string) {
  const entry = cache.get(key) ?? readStored(key);
  if (!entry) return undefined;
  if (entry.expiresAt > Date.now()) {
    cache.set(key, entry);
    return entry.data;
  }
  cache.delete(key);
  return undefined;
}

function getStaleResult(key: string) {
  const entry = readStored(key);
  if (entry && Date.now() - entry.fetchedAt < STALE_FALLBACK_MS) {
    return entry.data;
  }
  return undefined;
}

function storeResult(key: string, data: WeatherResult) {
  const entry = { data, expiresAt: getNextSlotExpiration(), fetchedAt: Date.now() };
  cache.set(key, entry);
  writeStored(key, entry);
}

// Places Ridgecast has no data for (404) or can't reach upstream for (502/503)
// are remembered for a while instead of being asked again on every visit.
const FAILURE_TTL_MS = 30 * 60 * 1000;
const failures = new Map<string, { error: WeatherFetchError; expiresAt: number }>();

function rememberFailure(key: string, error: unknown) {
  if (error instanceof WeatherFetchError && [404, 502, 503].includes(error.status ?? 0)) {
    failures.set(key, { error, expiresAt: Date.now() + FAILURE_TTL_MS });
  }
}

function recentFailure(key: string) {
  const entry = failures.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt > Date.now()) return entry.error;
  failures.delete(key);
  return undefined;
}

async function toFetchError(response: Response) {
  const text = await response.text();
  let payload: unknown = text;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    /* plain text */
  }
  const extractedMessage =
    typeof payload === "object" && payload && "detail" in payload
      ? String((payload as { detail?: string }).detail)
      : typeof payload === "object" && payload && "error" in payload
        ? String((payload as { error?: string }).error)
        : text;
  return new WeatherFetchError(extractedMessage || `Weather request failed (${response.status})`, {
    status: response.status,
    payload,
  });
}

// "now" requests made within a few ms of each other (the sidebar asks for
// every resort at once) go out as one /weather?places=... call, which costs
// one request against the shared browser key instead of one per resort.
const BATCH_WINDOW_MS = 30;
const BATCH_MAX_PLACES = 100;
type Waiter = { resolve: (result: WeatherResult) => void; reject: (error: unknown) => void };
const nowQueue = new Map<string, Waiter[]>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function queueNow(slug: string, timeoutMs: number) {
  return new Promise<WeatherResult>((resolve, reject) => {
    const waiters = nowQueue.get(slug) ?? [];
    waiters.push({ resolve, reject });
    nowQueue.set(slug, waiters);
    if (!flushTimer) {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        void flushNow(timeoutMs);
      }, BATCH_WINDOW_MS);
    }
  });
}

type BatchPayload = {
  places?: Record<string, unknown>;
  errors?: Record<string, { status?: number; detail?: string }>;
};

async function flushNow(timeoutMs: number) {
  const batch = new Map(nowQueue);
  nowQueue.clear();
  const slugs = [...batch.keys()];
  for (let i = 0; i < slugs.length; i += BATCH_MAX_PLACES) {
    const chunk = slugs.slice(i, i + BATCH_MAX_PLACES);
    const release = await acquireSlot();
    try {
      const url = buildWeatherApiUrl(`weather?places=${chunk.map(encodeURIComponent).join(",")}`);
      const response = await fetchWithTimeout(url, timeoutMs, withWeatherApiHeaders());
      if (!response.ok) throw await toFetchError(response);
      const json = (await response.json()) as BatchPayload;
      for (const slug of chunk) {
        const waiters = batch.get(slug) ?? [];
        const key = makeKey(slug, "now");
        const body = json.places?.[slug];
        if (body) {
          const parsed = parseRidgecastWeather(body);
          storeResult(key, parsed);
          waiters.forEach((w) => w.resolve(parsed));
        } else {
          const e = json.errors?.[slug];
          const error = new WeatherFetchError(e?.detail ?? "Weather request failed", {
            status: e?.status ?? 404,
            payload: e,
          });
          rememberFailure(key, error);
          waiters.forEach((w) => w.reject(error));
        }
      }
    } catch (error) {
      for (const slug of chunk) (batch.get(slug) ?? []).forEach((w) => w.reject(error));
    } finally {
      release();
    }
  }
}

async function fetchForecast(slug: string, timeoutMs: number) {
  const key = makeKey(slug, "forecast");
  const release = await acquireSlot();
  try {
    const response = await fetchWithTimeout(
      buildWeatherApiUrl(`places/${slug}/forecast`),
      timeoutMs,
      withWeatherApiHeaders()
    );
    if (!response.ok) throw await toFetchError(response);
    const parsed = parseRidgecastForecast(await response.json());
    storeResult(key, parsed);
    return parsed;
  } catch (error) {
    rememberFailure(key, error);
    throw error;
  } finally {
    release();
  }
}

// Exported for tests.
export async function fetchWeather(slug: string, mode: "forecast" | "now", timeoutMs: number) {
  const key = makeKey(slug, mode);
  const cached = getCachedResult(key);
  if (cached) {
    return cached;
  }
  if (inflight.has(key)) {
    return inflight.get(key)!;
  }
  const failed = recentFailure(key);
  if (failed) {
    const stale = getStaleResult(key);
    if (stale) return stale;
    throw failed;
  }

  const promise = (mode === "now" ? queueNow(slug, timeoutMs) : fetchForecast(slug, timeoutMs))
    .then((result) => {
      inflight.delete(key);
      return result;
    })
    .catch((error) => {
      inflight.delete(key);
      const stale = getStaleResult(key);
      if (stale) {
        return stale;
      }
      throw error;
    });

  inflight.set(key, promise);
  return promise;
}

export function useWeather(resortSlug?: string, options?: WeatherOptions): WeatherState {
  const mode = options?.mode ?? "forecast";
  const enabled = options?.enabled ?? true;
  const timeoutMs = options?.timeoutMs ?? 8000;
  const [status, setStatus] = useState<WeatherStatus>(resortSlug && enabled ? "loading" : "idle");
  const [data, setData] = useState<WeatherResult | undefined>();
  const [error, setError] = useState<Error | undefined>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!resortSlug || !enabled) {
      setStatus("idle");
      setData(undefined);
      setError(undefined);
      return;
    }

    let cancelled = false;
    setStatus("loading");
    setError(undefined);

    fetchWeather(resortSlug, mode, timeoutMs)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setStatus("success");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err : new Error("Failed to load weather"));
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [resortSlug, mode, enabled, timeoutMs, nonce]);

  const reload = useCallback(() => {
    if (!resortSlug) return;
    const key = makeKey(resortSlug, mode);
    cache.delete(key);
    inflight.delete(key);
    failures.delete(key);
    setNonce((value) => value + 1);
  }, [resortSlug, mode]);

  return {
    status,
    data,
    error,
    reload,
  };
}
