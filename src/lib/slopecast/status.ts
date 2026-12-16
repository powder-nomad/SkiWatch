/**
 * Slope/lift open-closed status from Slopecast's public read API
 * (`GET /v1/places/{slug}/status`). Item ids are `<place_slug>.<open-ski-data id>`.
 */

const envBase = (import.meta.env.VITE_SLOPECAST_API_BASE_URL as string | undefined)?.trim();
// Dev goes through the Vite proxy (vite.config.ts); production calls the API directly,
// which must list https://powder-nomad.github.io in SLOPECAST_CORS_ORIGINS.
const defaultBase = import.meta.env.DEV ? "/slopecast/v1" : "https://api.pk3d.dev/slopecast/v1";
const apiBase = (envBase || defaultBase).replace(/\/+$/, "");

/** Statuses older than this are not shown: the scraper polls every 5–30 minutes. */
export const MAX_STATUS_AGE_MS = 35 * 60 * 1000;
export const POLL_INTERVAL_MS = 5 * 60 * 1000;

export type RunState = "open" | "closed";
export type ItemStatus = { state: RunState; observedAt: Date };

type WireItem = { id: string; state: string; label?: string; observed_at: string };
export type WirePlaceStatus = { place_slug: string; lifts?: WireItem[]; slopes?: WireItem[] };

export type PlaceStatus = {
  slopes: Map<string, ItemStatus>;
  lifts: Map<string, ItemStatus>;
  /** Newest observation among the items kept; undefined when none are. */
  observedAt?: Date;
};

function freshItems(items: WireItem[] | undefined, slug: string, now: number, maxAgeMs: number) {
  const out = new Map<string, ItemStatus>();
  const prefix = `${slug}.`;
  for (const item of items ?? []) {
    if (item.state !== "open" && item.state !== "closed") continue;
    if (!item.id.startsWith(prefix)) continue;
    const observedAt = new Date(item.observed_at);
    const age = now - observedAt.getTime();
    if (Number.isNaN(age) || age > maxAgeMs) continue;
    out.set(item.id.slice(prefix.length), { state: item.state, observedAt });
  }
  return out;
}

/** Keeps open/closed items observed recently; drops `unknown`, stale and foreign ids. */
export function toPlaceStatus(wire: WirePlaceStatus, now = Date.now(), maxAgeMs = MAX_STATUS_AGE_MS): PlaceStatus {
  const slopes = freshItems(wire.slopes, wire.place_slug, now, maxAgeMs);
  const lifts = freshItems(wire.lifts, wire.place_slug, now, maxAgeMs);
  const times = [...slopes.values(), ...lifts.values()].map((s) => s.observedAt.getTime());
  return { slopes, lifts, observedAt: times.length ? new Date(Math.max(...times)) : undefined };
}

/** Undefined when Slopecast doesn't cover the place (404). Throws on other failures. */
export async function fetchPlaceStatus(slug: string, signal?: AbortSignal): Promise<PlaceStatus | undefined> {
  const res = await fetch(`${apiBase}/places/${encodeURIComponent(slug)}/status`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`Slopecast ${res.status}`);
  return toPlaceStatus((await res.json()) as WirePlaceStatus);
}
