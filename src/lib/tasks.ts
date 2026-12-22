import type { Act } from "@/living/stage";
import { addDays, daysBetween, type Day } from "./day";
import { stableId } from "./id";
import { nextAfter } from "./repeat";
import type { New, Row } from "./schema";
import type { Store } from "./store";
type Task = Row<"tasks">;
/** The day a task belongs to: when it is planned, else when it is due. */
export const taskDay = (t: Task) => t.day ?? t.due_day;
export const byPlace = (a: { position: number }, b: { position: number }) => a.position - b.position;
/** Finishing a repeating task makes the next one. Its id is fixed, so two devices make the same one. */
export function nextTask(t: Task, doneDay: Day): (New<"tasks"> & { id: string }) | null {
  if (!t.repeat) return null; const base = taskDay(t) ?? doneDay, next = nextAfter(base, t.repeat, base > doneDay ? base : doneDay); if (!next) return null; const by = daysBetween(base, next);
  return { id: stableId(t.id, "next", next), title: t.title, notes: t.notes, area: t.area, day: t.day && addDays(t.day, by), start_min: t.start_min, due_day: t.due_day ? addDays(t.due_day, by) : t.day ? null : next, due_min: t.due_min, estimate_min: t.estimate_min, repeat: t.repeat, position: t.position, parent_id: null, top_day: null, done_day: null, done_at: null, deleted_at: null };
}
export async function toggleTask(store: Store, t: Task, day: Day, min: number, at: Date): Promise<{ on: boolean; act?: Act; undo: () => Promise<unknown> }> {
  const n = nextTask(t, t.done_day ?? day), back = () => store.save("tasks", { id: t.id, done_day: t.done_day, done_at: t.done_at });
  if (t.done_day) { const old = n && (await store.get("tasks", n.id)); const undo = old && !old.done_day && !old.deleted_at ? await store.remove("tasks", old.id) : null; await store.save("tasks", { id: t.id, done_day: null, done_at: null }); return { on: false, undo: async () => { await undo?.(); await back(); } }; }
  await store.save("tasks", { id: t.id, done_day: day, done_at: at.toISOString() }, ...(n ? [n] : []));
  return { on: true, act: { key: t.id, start: min - (t.estimate_min ?? 10), end: min, area: t.area, size: 1 }, undo: async () => { if (n) await store.remove("tasks", n.id); await back(); } };
}
/** Open tasks, sorted into the few groups a person thinks in. Subtasks stay with their parent. */
export function taskGroups(tasks: Task[], day: Day) {
  const open = tasks.filter(t => !t.done_day && !t.parent_id).sort((a, b) => (taskDay(a) ?? "9").localeCompare(taskDay(b) ?? "9") || (a.start_min ?? a.due_min ?? 9999) - (b.start_min ?? b.due_min ?? 9999) || byPlace(a, b)), d = (t: Task) => taskDay(t);
  const now = open.filter(t => t.top_day === day || d(t) === day), rest = open.filter(t => !now.includes(t));
  return { earlier: rest.filter(t => d(t) != null && d(t)! < day), today: now, later: rest.filter(t => d(t) != null && d(t)! > day), someday: rest.filter(t => d(t) == null), done: tasks.filter(t => t.done_day === day && !t.parent_id) };
}
