import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWeather } from "./useWeather";

const obs = (slug: string) => ({
  place: { slug },
  observed_at: "2026-12-09T09:00:00+09:00",
  temp_c: -2,
  weather: "snow",
  precip_type: "snow",
});

afterEach(() => vi.unstubAllGlobals());

describe("fetchWeather now-batching", () => {
  it("sends simultaneous 'now' requests as one /weather call and remembers missing places", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const places = new URL(url).searchParams.get("places")!.split(",");
      const body = {
        places: Object.fromEntries(places.filter((p) => p !== "gone").map((p) => [p, obs(p)])),
        errors: places.includes("gone") ? { gone: { status: 404, detail: "no adapter for 'gone'" } } : {},
      };
      return new Response(JSON.stringify(body), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await Promise.allSettled([
      fetchWeather("alpha", "now", 5000),
      fetchWeather("beta", "now", 5000),
      fetchWeather("gone", "now", 5000),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.pathname.endsWith("/weather")).toBe(true);
    expect(url.searchParams.get("places")).toBe("alpha,beta,gone");
    expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled", "rejected"]);

    // Cached hits and the remembered 404 don't go back to the network.
    await fetchWeather("alpha", "now", 5000);
    await expect(fetchWeather("gone", "now", 5000)).rejects.toThrow("no adapter");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
