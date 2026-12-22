/* One next thing: the calendar block happening now, then what is due by a time, then today's top three, then habits. */
import { time, type Day } from "./day";
import type { AreaName, Row, Tracker } from "./schema";
export interface Next { key: string; kind: "event" | "task" | "tracker"; id: string; title: string; why: string; minutes: number; tiny?: { label: string; minutes: number }; area: AreaName }
export function nextThings(p: { day: Day; min: number; events: Row<"events">[]; tasks: Row<"tasks">[]; habits: { tracker: Tracker; done: boolean }[]; worked?: Map<string, number> }): Next[] {
  const out: Next[] = [], seen = new Set<string>(), add = (n: Next) => { if (!seen.has(n.key)) { seen.add(n.key); out.push(n); } };
  const coming = p.events.filter(e => !e.all_day && e.start_min > p.min).sort((a, b) => a.start_min - b.start_min)[0];
  for (const e of p.events) if (!e.all_day && e.start_min <= p.min && p.min < e.end_min) add({ key: e.id, kind: "event", id: e.id, title: e.title, why: `On now, until ${time(e.end_min)}.`, minutes: e.end_min - p.min, area: e.area });
  const fits = (m: number) => (coming && coming.start_min - p.min >= m ? ` There is time before ${coming.title.charAt(0).toLowerCase() + coming.title.slice(1)}.` : "");
  const task = (t: Row<"tasks">, why: string) => { const spent = Math.floor(p.worked?.get(t.id) ?? 0), m = Math.max(5, (t.estimate_min ?? 25) - (t.estimate_min ? spent : 0)); add({ key: t.id, kind: "task", id: t.id, title: t.title, why: why + (t.estimate_min ? (spent ? ` About ${m} minutes are left.` : ` It takes about ${m} minutes.`) : "") + fits(m), minutes: m, area: t.area }); };
  const open = p.tasks.filter(t => !t.done_day && !t.parent_id);
  for (const t of open.filter(t => t.day === p.day && t.start_min != null && t.start_min <= p.min && p.min < t.start_min + (t.estimate_min ?? 30))) task(t, "Planned for now.");
  for (const t of open.filter(t => t.due_day === p.day && t.due_min != null).sort((a, b) => a.due_min! - b.due_min!)) task(t, `Due at ${time(t.due_min!)}.`);
  for (const t of open.filter(t => t.top_day === p.day).sort((a, b) => a.position - b.position)) task(t, "One of today's three.");
  for (const t of open.filter(t => t.day === p.day || t.due_day === p.day)) task(t, t.start_min != null && t.start_min > p.min ? `Planned for ${time(t.start_min)}.` : t.due_day === p.day ? "Due today." : "Planned for today.");
  for (const { tracker: t, done } of p.habits) if (!done) { const m = t.minutes ?? 15; add({ key: t.id, kind: "tracker", id: t.id, title: t.name, why: [t.cue, t.goal_label].filter(Boolean).join(". ") + (t.goal_label || t.cue ? "." : "One of today's habits."), minutes: m, area: t.area }); }
  return out;
}
