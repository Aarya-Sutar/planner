/* The made-up year behind the front page. The same every time, and it never touches anyone's planner. */
import { addDays, dayName, type Day } from "@/lib/day";
import type { AreaName, Tracker } from "@/lib/schema";
import { standing } from "@/lib/trackers";
import type { Act, Past } from "@/living/stage";
export const TODAY: Day = "2026-12-22", NOW = 1290, DAYS = 14, BEFORE = 60;
const rand = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const USUAL: [number, number, AreaName][] = [[435, 470, "health"], [500, 520, "focus"], [600, 720, "focus"], [840, 915, "focus"], [960, 1015, "health"], [1110, 1150, "tasks"], [1180, 1200, "money"], [1290, 1335, "reading"], [1350, 1365, "journal"]];
/** A year of days, oldest first, with one hard week 18 to 24 days ago. */
const YEAR: Past[] = Array.from({ length: 365 }, (_, i) => {
  const ago = 365 - i, hard = ago >= 18 && ago <= 24, v = hard ? 0.04 + rand(i) * 0.08 : 0.5 + 0.5 * rand(i + 40);
  return { v, acts: USUAL.filter((_, k) => rand(i * 9 + k) < (hard ? 0.12 : v * 0.8)).map(([a, b, area], k) => { const s = Math.round((rand(i * 5 + k) - 0.5) * 60); return [a + s, b + s, area]; }) };
});
/** The year again, with the last two weeks as the visitor left them. A missed day is thin. It is never taken out. */
export const yearWith = (missed: ReadonlySet<number>): Past[] => YEAR.map((d, i) => { const k = i - (365 - DAYS); return k >= 0 && missed.has(k) ? { v: 0.03, acts: [] } : d; });

export interface SampleHabit { key: string; name: string; goal: string; area: AreaName; start: number; end: number; bars: number[] }
const bars = (n: number) => Array.from({ length: 12 }, (_, i) => (rand(n * 31 + i) < 0.1 ? 0 : 0.55 + 0.45 * rand(n * 17 + i)));
export const HABITS: SampleHabit[] = ([["walk", "Morning walk", "25 min", "health", 435, 470], ["speak", "Speaking practice", "10 min", "focus", 640, 700], ["gym", "Gym", "55 min", "health", 960, 1015], ["read", "Read", "20 pages", "reading", 1215, 1260], ["journal", "Journal", "One question", "journal", 1268, 1286]] as const).map(([key, name, goal, area, start, end], i) => ({ key, name, goal, area, start, end, bars: bars(i + 1) }));
export const CLASSES: Act = { key: "classes", start: 520, end: 620, area: "tasks", size: 1 };

const from = addDays(TODAY, -(BEFORE + DAYS)), habit = { direction: "at_least", schedule: { type: "daily" }, kind: "tick", goal: 1, tiny_goal: null, parts: [], started_on: from } as unknown as Tracker;
export const lastDays = Array.from({ length: DAYS }, (_, i) => { const day = addDays(TODAY, i - DAYS), n = dayName(day); return { day, weekday: n.weekday, date: n.date }; });
/** The planner's own streak and score, beside a counter that starts again after every miss. */
export function compare(missed: ReadonlySet<number>) {
  const days = new Map(Array.from({ length: BEFORE + DAYS }, (_, i) => i).filter(i => !missed.has(i - BEFORE)).map(i => { const day = addDays(from, i); return [day, [{ day, value: 1, tiny: false, part: "" }]]; }));
  const s = standing(habit, days, TODAY); let plain = 0; for (let i = DAYS - 1; i >= 0 && !missed.has(i); i--) plain++;
  return { plain: missed.size ? plain : BEFORE + DAYS, steady: Math.round(s.score * 100), streak: s.streak, best: s.best, rests: s.slots.filter(x => x.state === "rest").length };
}
