/* Everything that belongs on a calendar, as one kind of thing: events, tasks, workouts, tests and bills. */
import { localNow, type Clock, type Day } from "@/lib/day";
import { occurrences } from "@/lib/repeat";
import type { AreaName, Row } from "@/lib/schema";
export const KINDS = [["event", "Events"], ["task", "Tasks"], ["workout", "Workouts"], ["test", "Tests"], ["bill", "Bills"]] as const; export type KindName = (typeof KINDS)[number][0];
export interface Item { key: string; kind: KindName; title: string; area: AreaName; day: Day; start: number | null; end: number; done: boolean; repeats: boolean; note: string; event?: Row<"events">; task?: Row<"tasks"> }
export interface Rows { events: Row<"events">[]; tasks: Row<"tasks">[]; workouts: Row<"workouts">[]; routines: Row<"routines">[]; tests: Row<"tests">[]; bills: Row<"bills">[] }
export const MOVES: Record<string, string> = { gym: "Gym", walk: "Walk", run: "Run", yoga: "Yoga", hiit: "HIIT", cycle: "Cycling", swim: "Swim", sport: "Sport", other: "Exercise" };
export function itemsBetween(r: Rows, from: Day, to: Day, clock: Clock, hide: KindName[] = []): Item[] {
  const out: Item[] = [], within = (d: Day | null): d is Day => !!d && d >= from && d <= to, on = (k: KindName) => !hide.includes(k);
  if (on("event")) for (const e of occurrences(r.events, from, to)) out.push({ key: `${e.id}|${e.day}`, kind: "event", title: e.title, area: e.area, day: e.day, start: e.all_day ? null : e.start_min, end: e.end_min, done: false, repeats: !!e.repeat, note: "", event: e });
  if (on("task")) for (const t of r.tasks) { const d = t.day ?? t.due_day; if (t.parent_id || !within(d)) continue; const s = t.day ? t.start_min : null; out.push({ key: t.id, kind: "task", title: t.title, area: t.area, day: d, start: s, end: (s ?? 0) + (t.estimate_min ?? 30), done: !!t.done_day, repeats: false, note: t.day ? "" : "due", task: t }); }
  if (on("workout")) for (const w of r.workouts) if (within(w.day) && w.ended_at) { const s = w.started_at ? localNow(new Date(w.started_at), clock) : null, m = w.minutes ?? 45, ok = s && s.day === w.day; out.push({ key: w.id, kind: "workout", title: w.kind === "gym" ? (r.routines.find(x => x.id === w.routine_id)?.name ?? "Gym") : (MOVES[w.kind] ?? w.kind), area: "health", day: w.day, start: ok ? s.min : null, end: ok ? s.min + m : 0, done: true, repeats: false, note: "workout" }); }
  if (on("test")) for (const x of r.tests) if (within(x.day)) out.push({ key: x.id, kind: "test", title: x.title, area: "focus", day: x.day, start: null, end: 0, done: false, repeats: false, note: "test" });
  if (on("bill")) for (const b of r.bills) if (within(b.due_day)) out.push({ key: b.id, kind: "bill", title: b.name, area: "money", day: b.due_day, start: null, end: 0, done: !!b.paid_day, repeats: !!b.repeat, note: "bill" });
  return out.sort((a, b) => a.day.localeCompare(b.day) || (a.start ?? -1) - (b.start ?? -1) || a.title.localeCompare(b.title));
}
/** Puts things that overlap side by side. Each gets a lane and the number of lanes in its cluster. */
export function lanes(items: Item[]): Map<string, { lane: number; of: number }> {
  const out = new Map<string, { lane: number; of: number }>(), list = items.filter(i => i.start != null).sort((a, b) => a.start! - b.start! || b.end - a.end); let group: { key: string; lane: number }[] = [], ends: number[] = [], until = -1;
  const flush = () => { group.forEach(g => out.set(g.key, { lane: g.lane, of: ends.length })); group = []; ends = []; };
  for (const i of list) { if (i.start! >= until) flush(); const end = Math.max(i.end, i.start! + 20); let l = ends.findIndex(e => e <= i.start!); if (l < 0) l = ends.push(0) - 1; ends[l] = end; until = Math.max(until, end); group.push({ key: i.key, lane: l }); } flush(); return out;
}
