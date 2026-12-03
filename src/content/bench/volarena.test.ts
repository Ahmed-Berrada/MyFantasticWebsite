import { describe, expect, it } from "vitest";
import { SCALE, belowOne, ratioGrid, ratioText, volarena } from "./volarena";
import { casesEn } from "../work.en";
import { casesFr } from "../work.fr";

const H = ["1h", "1d", "1w"] as const;

describe("volarena findings", () => {
  it("has a full grid of five models by three assets at every horizon, with one n per horizon", () => {
    for (const h of H) {
      const g = ratioGrid(h);
      expect(g.models).toHaveLength(5);
      expect(g.assets).toEqual(["BTC", "ETH", "SOL"]);
      const ns = new Set(volarena.ratios.filter((r) => r.horizon === h).map((r) => r.n));
      expect(ns.size).toBe(1);
    }
    for (const r of volarena.ratios) expect(H).toContain(r.horizon);
  });

  it("fits every ratio inside the figure's scale", () => {
    for (const r of volarena.ratios) {
      expect(r.ratio).toBeGreaterThan(SCALE.lo);
      expect(r.ratio).toBeLessThan(SCALE.hi);
    }
  });

  it("keeps the numbers the site quotes", () => {
    expect(volarena.n_1h).toBe(1331);
    expect(volarena.window).toEqual({ from: "2025-11-04", to: "2026-11-28" });
    expect(volarena.crash).toMatchObject({ ratio_with: 1.215, ratio_without: 0.842 });
    expect(volarena.placebo_1d).toEqual({ fails: 7, series: 15 });
    // 1h, the four probabilistic models on BTC and SOL: ratios 0.76 to 0.92, lower loss in 56 to 60% of hours
    const prob = volarena.ratios.filter((r) => r.horizon === "1h" && r.model !== "ttm" && r.asset !== "ETH");
    expect(Math.min(...prob.map((r) => r.ratio)).toFixed(2)).toBe("0.76");
    expect(Math.max(...prob.map((r) => r.ratio)).toFixed(2)).toBe("0.92");
    expect(Math.round(Math.min(...prob.map((r) => r.share_better)) * 100)).toBe(56);
    expect(Math.round(Math.max(...prob.map((r) => r.share_better)) * 100)).toBe(60);
    // dropping seasonality raises the benchmark's loss by 10 to 20%
    const s = volarena.seasonality.no_season_vs_seasonal.map((x) => x.ratio);
    expect(Math.round((Math.min(...s) - 1) * 100)).toBe(10);
    expect(Math.round((Math.max(...s) - 1) * 100)).toBe(20);
    // one hour ahead: every model below 1 on BTC and SOL, only Chronos-2 on ETH; one week ahead, none
    expect(belowOne("1h")).toEqual([
      { asset: "BTC", k: 5, n: 5 },
      { asset: "ETH", k: 1, n: 5 },
      { asset: "SOL", k: 5, n: 5 },
    ]);
    expect(ratioGrid("1h").at("chronos-2", "ETH").ratio).toBeLessThan(1);
    expect(volarena.ratios.filter((r) => r.horizon === "1w").every((r) => r.ratio > 1)).toBe(true);
  });

  it("quotes those ranges in both case studies", () => {
    const text = (cs: typeof casesEn) => JSON.stringify(cs.find((c) => c.slug === "volarena"));
    expect(text(casesEn)).toMatch(/0\.76 to 0\.92.*56 to 60%/);
    expect(text(casesFr)).toMatch(/0,76 à 0,92.*56 à 60 %/);
  });
});

describe("ratioText", () => {
  it("never prints a ratio that is not 1 as 1", () => {
    expect(ratioText(0.999, "en")).toBe("0.999");
    expect(ratioText(0.995, "en")).toBe("0.995");
    expect(ratioText(1.004, "en")).toBe("1.004");
    expect(ratioText(1, "en")).toBe("1.00");
    expect(ratioText(0.759, "en")).toBe("0.76");
    expect(ratioText(0.999, "fr")).toBe("0,999");
  });
});
