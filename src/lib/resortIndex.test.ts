import { describe, expect, it } from "vitest";
import { createResortIndex } from "./resortIndex";
import type { Resort } from "@/data/Util";

const resort = (over: Partial<Resort>): Resort => ({
  name: { ko: "루스츠 리조트", en: "Rusutsu Resort" },
  homepage: "",
  weather: "",
  lifts: [],
  slopes: [],
  streams: [],
  ...over,
});

describe("createResortIndex slugs", () => {
  it("uses the registry place_slug, and still resolves the old name-derived slug", () => {
    const r = resort({ placeSlug: "rusutsu", country: "jp" });
    const index = createResortIndex([r]);
    expect(index.getResortSlug(r)).toBe("rusutsu");
    expect(index.findResortBySlug("rusutsu")?.resort).toBe(r);
    expect(index.findResortBySlug("rusutsu-resort")?.resort).toBe(r);
  });

  it("keeps the manual map for bundled resorts without a place_slug", () => {
    const r = resort({ name: { ko: "용평", en: "Yongpyong Resort" }, homepage: "https://www.yongpyong.co.kr/kor/skiNboard/introduce.do" });
    expect(createResortIndex([r]).getResortSlug(r)).toBe("yongpyong");
  });
});
