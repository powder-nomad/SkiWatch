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

async function fetchWeather(slug: string, mode: "forecast" | "now", timeoutMs: number) {
  const key = makeKey(slug, mode);
  const cached = getCachedResult(key);
  if (cached) {
    return cached;
  }
  if (inflight.has(key)) {
    return inflight.get(key)!;
  }

  // Ridgecast v2 routes — no query params, the server handles station/grid
  // mapping from the place_slug.
  const path = mode === "now" ? `places/${slug}/weather` : `places/${slug}/forecast`;
  const url = buildWeatherApiUrl(path);

  const promise = acquireSlot()
    .then(async (release) => {
      try {
        const response = await fetchWithTimeout(url, timeoutMs, withWeatherApiHeaders());
        if (!response.ok) {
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
          throw new WeatherFetchError(
            extractedMessage || `Weather request failed (${response.status})`,
            { status: response.status, payload }
          );
        }
        const json = await response.json();
        const parsed: WeatherResult =
          mode === "now" ? parseRidgecastWeather(json) : parseRidgecastForecast(json);

        const entry = { data: parsed, expiresAt: getNextSlotExpiration(), fetchedAt: Date.now() };
        cache.set(key, entry);
        writeStored(key, entry);
        return parsed;
      } finally {
        release();
        inflight.delete(key);
      }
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
    setNonce((value) => value + 1);
  }, [resortSlug, mode]);

  return {
    status,
    data,
    error,
    reload,
  };
}
