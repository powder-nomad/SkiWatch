import { describe, expect, it } from "vitest";
import { buildIdMap, isListedSlope, transformSlope } from "./transforms";
import type { RawSlope } from "./types";

const run = (over: Partial<RawSlope>): RawSlope => ({ id: "a", type: "run", name: "Red", ...over });

describe("isListedSlope", () => {
  it("keeps runs and entries without a type", () => {
    expect(isListedSlope(run({}))).toBe(true);
    expect(isListedSlope({ id: "b", name: "Old" })).toBe(true);
  });

  it("drops access routes", () => {
    expect(isListedSlope(run({ type: "access_route" }))).toBe(false);
  });
});

describe("transformSlope name", () => {
  const empty = new Map<string, number>();

  it("shows an unnamed OSM piece as an unnamed run, not its id", () => {
    const s = transformSlope(run({ name: "unnamed-533199663", name_i18n: {} }), 0, empty, empty);
    expect(s.name).toEqual({ ko: "이름 없는 코스", en: "Unnamed run", ja: "名称未設定のコース" });
  });

  it("uses translations when the registry has them", () => {
    const s = transformSlope(run({ name_i18n: { ko: "레드", en: "Red", ja: "レッド" } }), 0, empty, empty);
    expect(s.name.ko).toBe("레드");
  });
});

describe("filtered slope graph", () => {
  it("drops links to access routes once they are filtered out", () => {
    const raw = [run({ id: "a", connected_slope_ids: ["link", "b"] }), run({ id: "link", type: "access_route" }), run({ id: "b" })];
    const listed = raw.filter(isListedSlope);
    const ids = buildIdMap(listed);
    expect(transformSlope(listed[0], 0, ids, new Map()).connectedSlopeIds).toEqual([1]);
  });
});

describe("source ids", () => {
  it("keeps the open-ski-data id on slopes and lifts for status lookups", async () => {
    const { transformLift } = await import("./transforms");
    const empty = new Map<string, number>();
    expect(transformSlope(run({ id: "red" }), 0, empty, empty).sourceId).toBe("red");
    expect(transformLift({ id: "gondola", name: "Gondola" } as never, 0, empty, empty).sourceId).toBe("gondola");
  });
});
