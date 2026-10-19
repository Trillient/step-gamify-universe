/**
 * Pure helpers for the "everyone's weeks" chart. Built only from the
 * leaderboard response, so it can never show more than the server already
 * chose to return (privacy stays server-side).
 */
// relative so the strict node tsconfig (which typechecks tests/) resolves it too
import type { Period } from "../../shared/challenge";
import { weekState, type WeekState } from "./steps";

export interface BoardLikeRow {
  id: string;
  name: string;
  isMe: boolean;
  weeks: Record<string, number>;
  total: number;
}

export interface Walker {
  id: string;
  name: string;
  isMe: boolean;
  total: number;
  /** Index into the chart's palette for other walkers; -1 for you. Ordered by id, so it holds while ranks change (it can shift when someone joins or leaves the board). */
  colour: number;
}

export interface EveryonePoint {
  week: number;
  state: WeekState;
  /** Steps logged that week per walker id; null when not logged. */
  values: Record<string, number | null>;
}

export interface EveryoneSeries {
  /** Highest total first, name breaks ties (matches the leaderboard). */
  walkers: Walker[];
  /** One point per started week; weeks that have not started are left off. */
  points: EveryonePoint[];
}

export function everyoneSeries(
  periods: readonly Period[],
  today: string,
  rows: readonly BoardLikeRow[],
): EveryoneSeries {
  const started = periods.filter((p) => p.start <= today);
  const logged = rows.filter((r) => started.some((p) => typeof r.weeks[String(p.week)] === "number"));
  const otherIds = logged
    .filter((r) => !r.isMe)
    .map((r) => r.id)
    .sort();
  const walkers = logged
    .map((r) => ({
      id: r.id,
      name: r.name,
      isMe: r.isMe,
      total: r.total,
      colour: r.isMe ? -1 : otherIds.indexOf(r.id),
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const points = started.map((p) => ({
    week: p.week,
    state: weekState(p, today),
    values: Object.fromEntries(logged.map((r) => [r.id, r.weeks[String(p.week)] ?? null])),
  }));
  return { walkers, points };
}

/** Other walkers' line colours. Readable on light and dark cards, kept clear of the rose "you" colour. */
export const WALKER_COLOURS = [
  "#0ea5e9",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#14b8a6",
  "#d946ef",
  "#f97316",
  "#6366f1",
  "#84cc16",
  "#64748b",
] as const;

export const colourFor = (w: Pick<Walker, "isMe" | "colour">): string =>
  w.isMe ? "hsl(var(--primary))" : WALKER_COLOURS[w.colour % WALKER_COLOURS.length];
