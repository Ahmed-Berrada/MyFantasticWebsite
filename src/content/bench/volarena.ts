import findings from "./volarena-v1.json";
import { fmtDec } from "../../lib/format";
import type { Lang } from "../types";

/**
 * VolArena's frozen backtest findings: a byte-for-byte copy of `docs/findings.json` in
 * github.com/Ahmed-Berrada/volarena at commit ba580c7 (results v1). Descriptive, not confirmatory:
 * the confirmatory test is the live one, first look 2027-02-27.
 */
export const volarenaSource = {
  repo: "https://github.com/Ahmed-Berrada/volarena",
  results: "https://github.com/Ahmed-Berrada/volarena/blob/ba580c7/docs/results-v1.md",
  leaderboard: "https://ahmed-berrada.github.io/volarena/",
  commit: "ba580c7",
} as const;

export type Horizon = "1h" | "1d" | "1w";

export interface Ratio {
  horizon: Horizon;
  asset: string;
  model: string;
  n: number;
  /** Mean QLIKE of the model over the benchmark's (seasonal log-HAR at 1h, log-HAR at 1d and 1w): below 1 is a lower loss. */
  ratio: number;
  /** Share of windows where the model's loss was lower. */
  share_better: number;
}

export const volarena = findings as Omit<typeof findings, "ratios"> & { ratios: Ratio[] };

/** The ratios at one horizon, as rows (models, in file order) by columns (assets, in file order). */
export function ratioGrid(h: Horizon): { models: string[]; assets: string[]; at: (model: string, asset: string) => Ratio } {
  const rows = volarena.ratios.filter((r) => r.horizon === h);
  const models = [...new Set(rows.map((r) => r.model))];
  const assets = [...new Set(rows.map((r) => r.asset))];
  const at = (model: string, asset: string) => {
    const r = rows.find((x) => x.model === model && x.asset === asset);
    if (!r) throw new Error(`no ${h} ratio for ${model} on ${asset}`);
    return r;
  };
  return { models, assets, at };
}

/** The figure's scale, shared by every horizon so dots compare across tables. Covers every ratio in results v1. */
export const SCALE = { lo: 0.7, hi: 1.25 } as const;

/** Two decimals, or three when two would print a ratio that is not 1 as exactly 1 (0.999 must not read "1.00"). */
export function ratioText(v: number, lang: Lang): string {
  const two = fmtDec(v, lang, 2);
  return v !== 1 && two === fmtDec(1, lang, 2) ? fmtDec(v, lang, 3) : two;
}

/** Per asset, how many models have a lower mean loss than the benchmark at one horizon. */
export function belowOne(h: Horizon): { asset: string; k: number; n: number }[] {
  const g = ratioGrid(h);
  return g.assets.map((asset) => ({ asset, k: g.models.filter((m) => g.at(m, asset).ratio < 1).length, n: g.models.length }));
}
