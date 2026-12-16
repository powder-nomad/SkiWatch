import { describe, expect, it } from "vitest";
import { toPlaceStatus, type WirePlaceStatus } from "./status";

const now = Date.parse("2026-12-16T01:00:00Z");
const at = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString();

describe("toPlaceStatus", () => {
  const wire: WirePlaceStatus = {
    place_slug: "yongpyong",
    slopes: [
      { id: "yongpyong.red", state: "open", observed_at: at(5) },
      { id: "yongpyong.pink", state: "closed", observed_at: at(10) },
      { id: "yongpyong.gold", state: "unknown", observed_at: at(5) },
      { id: "yongpyong.silver", state: "open", observed_at: at(90) },
      { id: "alpensia.a", state: "open", observed_at: at(1) },
    ],
    lifts: [{ id: "yongpyong.gondola", state: "open", observed_at: at(3) }],
  };

  it("keys items by open-ski-data id and keeps fresh open/closed only", () => {
    const s = toPlaceStatus(wire, now);
    expect([...s.slopes.keys()]).toEqual(["red", "pink"]);
    expect(s.slopes.get("pink")?.state).toBe("closed");
    expect(s.lifts.get("gondola")?.state).toBe("open");
  });

  it("reports the newest kept observation", () => {
    expect(toPlaceStatus(wire, now).observedAt?.toISOString()).toBe(at(3));
  });

  it("has no time when nothing is fresh", () => {
    const stale = toPlaceStatus({ place_slug: "jisan", slopes: [{ id: "jisan.a", state: "unknown", observed_at: at(1) }] }, now);
    expect(stale.slopes.size).toBe(0);
    expect(stale.observedAt).toBeUndefined();
  });
});
