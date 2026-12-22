/* How strong a square is, from how much was done. Any habit that adds up gets this: hours, pages, glasses, rupees.
   Its own colour steps win. Without them the greens start at a quarter, a half and all of the goal, and time counts in 1, 2 and 4 hours. */
import type { Tracker } from "./schema";
import { adds, hours } from "./trackers";
/** Light to strong. The hex is what gets saved with a habit; the variable follows the light or dark theme. */
export const GREENS = [["#7cc49e", "var(--g1)", "Pale green"], ["#4cab7a", "var(--g2)", "Light green"], ["#1c7f50", "var(--g3)", "Middle green"], ["#0a4a30", "var(--g4)", "Strong green"]] as const;
const OWN = [34, 56, 78, 100].map(n => `color-mix(in oklab,var(--tone) ${n}%,var(--sunk))`), G = GREENS.map(g => g[1]);
export const paint = (hex: string) => GREENS.find(g => g[0] === hex.toLowerCase())?.[1] ?? hex;
export interface Shades { steps: { from: number; color: string }[]; under: string }
const tidy = (t: Pick<Tracker, "kind">, v: number) => (t.kind === "duration" ? Math.max(5, Math.round(v / 5) * 5) : t.kind === "money" ? Math.max(100, Math.round(v / 100) * 100) : Math.max(1, Math.round(v)));
/** The amounts where a stronger shade begins. With no goal for a single day, they come from what a full day has looked like so far. */
export function stepsFor(t: Pick<Tracker, "kind" | "goal" | "schedule" | "direction">, values: readonly number[] = []): number[] {
  const goal = t.direction !== "record" && t.schedule.type !== "week" && t.goal ? t.goal : null; if (t.kind === "duration" && (goal == null || goal >= 240)) return [60, 120, 240];
  const some = values.filter(v => v > 0).sort((a, b) => a - b), top = goal ?? tidy(t, some[Math.floor(some.length * 0.9)] ?? 4);
  return [...new Set([tidy(t, top / 4), tidy(t, top / 2), top])].filter(v => v <= top).sort((a, b) => a - b);
}
export function shadesOf(t: Tracker, values: readonly number[] = []): Shades {
  if (t.bands.length) { const own = [...t.bands].sort((a, b) => a.from - b.from).map(b => ({ from: b.from, color: paint(b.color) })); return { steps: own, under: own.every(s => (G as string[]).includes(s.color)) ? G[0] : "var(--line-strong)" }; }
  const ramp = t.direction === "at_most" ? OWN : G, at = stepsFor(t, values); return { steps: at.map((from, i) => ({ from, color: ramp[Math.round(((i + 1) * 3) / at.length)] })), under: ramp[0] };
}
/** The colour an amount earns, or nothing when nothing was done. */
export const shade = (s: Shades, v: number): string | undefined => (v > 0 ? ([...s.steps].reverse().find(x => v >= x.from)?.color ?? s.under) : undefined);
/** For a share of things done, from 0 to 1. */
export const shareShade = (v: number): string | undefined => (v <= 0 ? undefined : v >= 1 ? G[3] : v >= 0.75 ? G[2] : v >= 0.5 ? G[1] : G[0]);
/** Whether its tiles use the steps too: when someone picked colours, and for time counted in hours. */
export const stepped = (t: Tracker) => t.bands.length > 0 || (adds(t) && hours(t));
