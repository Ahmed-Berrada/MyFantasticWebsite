import findings from "./volarena-v1.json";

/**
 * VolArena's frozen backtest findings: a byte-for-byte copy of `docs/findings.json` in
 * github.com/Ahmed-Berrada/volarena at commit ba580c7 (results v1). Descriptive, not confirmatory:
 * the confirmatory test is the live one, first look 2027-02-27.
 */
export const volarenaSource = {
  repo: "https://github.com/Ahmed-Berrada/volarena",
  results: "https://github.com/Ahmed-Berrada/volarena/blob/main/docs/results-v1.md",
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
