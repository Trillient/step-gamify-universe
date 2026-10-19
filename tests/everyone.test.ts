import { describe, expect, it } from "vitest";
import { PERIODS } from "../shared/challenge";
import { colourFor, everyoneSeries, WALKER_COLOURS } from "../src/lib/everyone";

const row = (id: string, name: string, weeks: Record<string, number>, isMe = false) => ({
  id,
  name,
  isMe,
  weeks,
  total: Object.values(weeks).reduce((a, b) => a + b, 0),
});

describe("everyoneSeries", () => {
  it("has one point per started week and null for weeks a walker did not log", () => {
    // 2026-10-19 is in week 3
    const s = everyoneSeries(PERIODS, "2026-10-19", [
      row("b", "Bea", { "1": 50000, "2": 40000 }),
      row("a", "Al", { "1": 30000, "3": 9000 }, true),
    ]);
    expect(s.points.map((p) => [p.week, p.state])).toEqual([
      [1, "past"],
      [2, "past"],
      [3, "current"],
    ]);
    expect(s.points.map((p) => p.values)).toEqual([
      { b: 50000, a: 30000 },
      { b: 40000, a: null },
      { b: null, a: 9000 },
    ]);
  });

  it("keeps a logged zero as a value, not a gap", () => {
    const s = everyoneSeries(PERIODS, "2026-10-19", [row("a", "Al", { "1": 0, "2": 5000 })]);
    expect(s.points[0].values.a).toBe(0);
  });

  it("orders walkers by total then name, and keeps colours stable by id", () => {
    const rows = [row("zz", "Zed", { "1": 100 }), row("aa", "Amy", { "1": 900 }), row("me", "Me", { "1": 500 }, true)];
    const s = everyoneSeries(PERIODS, "2026-10-19", rows);
    expect(s.walkers.map((w) => [w.name, w.colour])).toEqual([
      ["Amy", 0],
      ["Me", -1],
      ["Zed", 1],
    ]);
    // Zed overtaking Amy changes order but not colour
    const later = everyoneSeries(PERIODS, "2026-10-19", [row("zz", "Zed", { "1": 5000 }), rows[1], rows[2]]);
    expect(later.walkers.find((w) => w.id === "zz")?.colour).toBe(1);
  });

  it("drops walkers with nothing in a started week and returns no points before the start", () => {
    expect(everyoneSeries(PERIODS, "2026-10-19", [row("x", "X", {})]).walkers).toEqual([]);
    expect(everyoneSeries(PERIODS, "2026-09-30", [row("x", "X", { "1": 10 })]).points).toEqual([]);
  });

  it("wraps the palette and gives you the brand colour", () => {
    expect(colourFor({ isMe: true, colour: -1 })).toBe("hsl(var(--primary))");
    expect(colourFor({ isMe: false, colour: WALKER_COLOURS.length })).toBe(WALKER_COLOURS[0]);
  });
});
