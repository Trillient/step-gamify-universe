import { memo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import type { Period } from "@shared/challenge";
import { colourFor, type EveryonePoint, type Walker } from "@/lib/everyone";
import { fmtDay, fmtSteps } from "@/lib/format";
import { compactSteps } from "@/lib/progress";

interface Props {
  points: EveryonePoint[];
  walkers: Walker[];
  periods: readonly Period[];
  animate: boolean;
}

const MUTED = "hsl(var(--muted-foreground))";

const WeekTick = ({ x = 0, y = 0, payload, points }: { x?: number; y?: number; payload?: { value: number }; points: EveryonePoint[] }) => {
  const p = payload ? points.find((q) => q.week === payload.value) : undefined;
  if (!p) return null;
  return (
    <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fill={MUTED} fontWeight={p.state === "current" ? 600 : 400}>
      {p.week}
    </text>
  );
};

const ChartTooltip = ({
  active,
  payload,
  periods,
  walkers,
}: TooltipProps<number, string> & { periods: readonly Period[]; walkers: Walker[] }) => {
  const p = payload?.[0]?.payload as EveryonePoint | undefined;
  if (!active || !p) return null;
  const period = periods[p.week - 1];
  const rows = walkers
    .filter((w) => typeof p.values[w.id] === "number")
    .sort((a, b) => (p.values[b.id] ?? 0) - (p.values[a.id] ?? 0) || a.name.localeCompare(b.name));
  return (
    <div className="max-w-[16rem] rounded-xl border bg-popover px-2.5 py-1.5 text-xs shadow-sm">
      <div className="font-medium">
        Week {p.week}
        {p.state === "current" && <span className="font-normal text-muted-foreground"> · this week</span>}
      </div>
      <div className="text-muted-foreground">
        {fmtDay(period.start)} to {fmtDay(period.end)}
      </div>
      {rows.length === 0 ? (
        <div className="mt-0.5 text-muted-foreground">Nothing logged yet</div>
      ) : (
        <ul className="mt-1 space-y-0.5">
          {rows.map((w) => (
            <li key={w.id} className="flex items-center gap-1.5">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: colourFor(w) }} />
              <span className={w.isMe ? "truncate font-semibold" : "truncate"}>{w.isMe ? `${w.name} (you)` : w.name}</span>
              <span className="ml-auto pl-2 font-semibold tabular-nums">{fmtSteps(p.values[w.id] ?? 0)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** One line per walker, steps logged each week. Loaded lazily so recharts stays out of the first paint. */
const EveryoneChart = ({ points, walkers, periods, animate }: Props) => {
  // draw you last so your line sits on top
  const currentWeek = points.find((p) => p.state === "current")?.week ?? -1;
  const drawOrder = [...walkers.filter((w) => !w.isMe), ...walkers.filter((w) => w.isMe)];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="0" />
        <XAxis
          dataKey="week"
          tickLine={false}
          axisLine={{ stroke: "hsl(var(--border))" }}
          interval={0}
          tick={<WeekTick points={points} />}
          height={22}
          padding={{ left: 14, right: 14 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={38}
          tickCount={4}
          allowDecimals={false}
          tick={{ fill: MUTED, fontSize: 11 }}
          tickFormatter={compactSteps}
          domain={[0, "auto"]}
        />
        <Tooltip
          cursor={{ stroke: "hsl(var(--border))" }}
          content={<ChartTooltip periods={periods} walkers={walkers} />}
          // keep the tooltip on a week nobody has logged yet
          filterNull={false}
          isAnimationActive={false}
        />
        {drawOrder.flatMap((w) => {
          const colour = colourFor(w);
          const r = w.isMe ? 3.5 : 2.5;
          const activeDot = { r: 5, fill: colour, stroke: "hsl(var(--card))", strokeWidth: 2 };
          return [
            // finished weeks: solid
            <Line
              key={w.id}
              name={w.name}
              dataKey={(p: EveryonePoint) => (p.state === "current" ? null : p.values[w.id])}
              type="linear"
              stroke={colour}
              strokeWidth={w.isMe ? 3 : 2}
              connectNulls={false}
              dot={{ r, fill: colour, stroke: colour, strokeWidth: 0 }}
              activeDot={activeDot}
              isAnimationActive={animate}
              animationDuration={400}
            />,
            // the week still in progress: dashed from last week, so a part-logged week doesn't read as a slump
            <Line
              key={`${w.id}-live`}
              name={w.name}
              dataKey={(p: EveryonePoint) =>
                p.state === "current" || p.week === currentWeek - 1 ? p.values[w.id] : null
              }
              type="linear"
              stroke={colour}
              strokeWidth={w.isMe ? 3 : 2}
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              connectNulls={false}
              dot={(d: { key?: string; cx?: number; cy?: number; payload?: EveryonePoint }) =>
                d.payload?.state === "current" && d.cy != null ? (
                  <circle key={d.key} cx={d.cx} cy={d.cy} r={r} fill={colour} fillOpacity={0.7} />
                ) : (
                  <g key={d.key} />
                )
              }
              activeDot={activeDot}
              legendType="none"
              isAnimationActive={false}
            />,
          ];
        })}
      </LineChart>
    </ResponsiveContainer>
  );
};

// memo: Dashboard re-renders on every autosave tick; unchanged props must not re-animate the lines
export default memo(EveryoneChart);
