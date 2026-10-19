import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import type { ChallengeInfo, Leaderboard as LeaderboardData } from "@/lib/api";
import { colourFor, everyoneSeries } from "@/lib/everyone";
import { fmtSteps } from "@/lib/format";

// recharts is only needed once there is something to draw
const EveryoneChart = lazy(() => import("./EveryoneChart"));

interface Props {
  challenge: ChallengeInfo;
  board: LeaderboardData | undefined;
}

function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * Everyone's steps per week, from the leaderboard response only. Shown only
 * when the server returned at least one other walker, so it disappears on
 * its own during the hidden final weeks.
 */
const EveryoneWeeks = ({ challenge: c, board }: Props) => {
  const reducedMotion = usePrefersReducedMotion();
  // memoised so typing a step total on Home doesn't restart the chart's animation
  const rows = board?.rows;
  const series = useMemo(() => (rows ? everyoneSeries(c.periods, c.today, rows) : null), [c.periods, c.today, rows]);
  if (!board || !series || board.othersHidden || (c.phase !== "open" && c.phase !== "ended")) return null;

  const { walkers, points } = series;
  if (!walkers.some((w) => !w.isMe) || points.length === 0) return null;

  return (
    <section className="surface p-6" aria-labelledby="everyone-heading">
      <h2 id="everyone-heading" className="text-xl font-bold tracking-tight">
        Everyone's weeks
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Steps each walker logged, week by week.
        {c.currentWeek !== null && points.some((p) => p.week === c.currentWeek) && (
          <> Week {c.currentWeek} is still going, so its line is dashed.</>
        )}
      </p>

      <div className="mt-4 h-56 sm:h-64">
        <Suspense fallback={<div className="h-full rounded-2xl bg-muted/50" aria-hidden />}>
          <EveryoneChart points={points} walkers={walkers} periods={c.periods} animate={!reducedMotion} />
        </Suspense>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold" aria-label="Walkers">
        {walkers.map((w) => (
          <li key={w.id} className="flex min-w-0 items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colourFor(w) }} />
            <span className="max-w-[9rem] truncate">{w.name}</span>
            {w.isMe && <span className="text-muted-foreground">(you)</span>}
          </li>
        ))}
      </ul>

      <details className="group mt-2 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Show as a table
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-1.5 pr-3 font-medium">Walker</th>
                {points.map((p) => (
                  <th key={p.week} scope="col" className="whitespace-nowrap py-1.5 pr-3 text-right font-medium">
                    Wk {p.week}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {walkers.map((w) => (
                <tr key={w.id} className="border-b last:border-0">
                  <th scope="row" className="max-w-[8rem] truncate py-1.5 pr-3 font-normal">
                    {w.name}
                    {w.isMe && <span className="text-muted-foreground"> (you)</span>}
                  </th>
                  {points.map((p) => {
                    const v = p.values[w.id];
                    return (
                      <td key={p.week} className="py-1.5 pr-3 text-right">
                        {typeof v === "number" ? fmtSteps(v) : "–"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
};

export default EveryoneWeeks;
