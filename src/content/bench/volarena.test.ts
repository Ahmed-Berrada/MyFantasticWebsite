import { describe, expect, it } from "vitest";
import { ratioGrid, volarena } from "./volarena";

describe("volarena findings", () => {
  it("has a full grid of five models by three assets at every horizon", () => {
    for (const h of ["1h", "1d", "1w"] as const) {
      const g = ratioGrid(h);
      expect(g.models).toHaveLength(5);
      expect(g.assets).toEqual(["BTC", "ETH", "SOL"]);
      for (const m of g.models) for (const a of g.assets) expect(g.at(m, a).ratio).toBeGreaterThan(0);
    }
  });

  it("keeps the numbers the site quotes", () => {
    const g = ratioGrid("1h");
    expect(volarena.n_1h).toBe(1331);
    expect(g.at("chronos-2", "BTC").ratio).toBe(0.759);
    expect(volarena.window).toEqual({ from: "2025-11-04", to: "2026-11-28" });
    expect(volarena.crash).toMatchObject({ ratio_with: 1.215, ratio_without: 0.842 });
    expect(volarena.placebo_1d).toEqual({ fails: 7, series: 15 });
    // at one week no model has a lower mean loss than the benchmark
    expect(volarena.ratios.filter((r) => r.horizon === "1w").every((r) => r.ratio > 1)).toBe(true);
  });
});
