import { ratioGrid, volarena, type Horizon } from "@/src/content/bench/volarena";
import type { Dict } from "@/src/content";
import type { Lang } from "@/src/content/types";
import { fill, fmtDec, fmtInt } from "@/src/lib/format";

type T = Dict["figures"]["vol"];

/** Model names as their authors write them, the same in every language. */
const NAMES: Record<string, string> = {
  "chronos-2": "Chronos-2",
  "moirai-2": "Moirai 2",
  "timesfm-2.5": "TimesFM 2.5",
  tirex: "TiRex",
  ttm: "TTM",
};

// One fixed scale for every horizon, so dots compare across tables. Covers every ratio in results v1.
const LO = 0.7;
const HI = 1.25;
const pos = (v: number) => `${((Math.min(HI, Math.max(LO, v)) - LO) / (HI - LO)) * 100}%`;

/** Two decimals, or three when two would round a ratio onto the benchmark line. */
function ratioText(v: number, lang: Lang): string {
  const two = fmtDec(v, lang, 2);
  return v !== 1 && Math.round(v * 100) === 100 ? fmtDec(v, lang, 3) : two;
}

/**
 * VolArena's backtest as a table of dot plots: per model and asset, the ratio of its QLIKE loss to the benchmark (seasonal log-HAR at 1h, log-HAR at 1d and 1w)
 * benchmark's, on one shared scale with the benchmark at 1. Yellow only below 1. Every value is printed, so colour
 * is never the only cue. Static: no script.
 */
export default function VolRatios({ t, lang, horizons, id }: { t: T; lang: Lang; horizons: Horizon[]; id: string }) {
  const one = pos(1);
  return (
    <figure className="my-10" aria-labelledby={`${id}-caption`}>
      <p className="mb-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full border-2 border-ink bg-accent" />
          {t.lower}
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full border-2 border-ink bg-ground" />
          {t.higher}
        </span>
      </p>
      {horizons.map((h) => {
        const g = ratioGrid(h);
        const n = g.at(g.models[0], g.assets[0]).n;
        const title = fill(t.table, { horizon: t.horizons[h], n: fmtInt(n, lang) });
        return (
          <div key={h} className="scroll-x mt-6 overflow-x-auto first-of-type:mt-0" tabIndex={0} role="region" aria-label={title}>
            <table className="w-full min-w-[340px] table-fixed border-collapse text-left text-sm">
              <caption className="pb-2 text-left font-medium">{title}</caption>
              <thead>
                <tr className="border-b border-line-2">
                  <th className="w-[30%] py-2 pr-3 font-medium text-ink-2">{t.model}</th>
                  {g.assets.map((a) => (
                    <th key={a} className="px-2 py-2 font-medium text-ink-2">
                      {a}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.models.map((m) => (
                  <tr key={m} className="border-b border-line">
                    <th scope="row" className="py-2.5 pr-3 font-medium whitespace-nowrap">
                      {NAMES[m] ?? m}
                    </th>
                    {g.assets.map((a) => {
                      const r = g.at(m, a).ratio;
                      const below = r < 1;
                      return (
                        <td key={a} className="px-2 py-2.5 align-top">
                          <span className={`block font-mono text-[13px] tabular ${below ? "font-semibold text-ink" : "text-ink-2"}`}>{ratioText(r, lang)}</span>
                          <span aria-hidden className="relative mt-1.5 block h-3">
                            <span className="absolute inset-x-0 top-1/2 h-px bg-line-2" />
                            <span className="absolute top-0 h-3 w-0.5 -translate-x-1/2 bg-ink" style={{ left: one }} />
                            <span
                              className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink ${below ? "bg-accent" : "bg-ground"}`}
                              style={{ left: pos(r) }}
                            />
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <figcaption id={`${id}-caption`} className="mt-4 max-w-[46rem] text-sm text-muted">
        {fill(t.note, { from: volarena.window.from, to: volarena.window.to })}
      </figcaption>
    </figure>
  );
}
