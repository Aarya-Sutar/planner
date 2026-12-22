import { addDays, daysBetween, type Day } from "./day";
import { stableId } from "./id";
import type { New, Row } from "./schema";
import type { Store } from "./store";
export const STEPS = [1, 3, 7, 21];
/** When a book ends at the pace of the last two weeks. Null until there is a pace to speak of. */
export function finishDay(b: Row<"reading_items">, sessions: Row<"reading_sessions">[], today: Day): { perDay: number; day: Day } | null {
  const mine = sessions.filter(s => s.reading_item_id === b.id && s.day > addDays(today, -14) && s.day <= today); if (!mine.length || b.total <= b.done) return null;
  const first = mine.reduce((a, s) => (s.day < a ? s.day : a), today), days = Math.max(3, daysBetween(first, today) + 1), n = mine.reduce((a, s) => a + Math.max(0, s.to_at - s.from_at), 0) / days; if (n <= 0) return null;
  return { perDay: n, day: addDays(today, Math.ceil((b.total - b.done) / n)) };
}
/** Remembered: come back after a longer gap. Not yet: start again tomorrow. After the last step it is finished. */
export function reviewed(r: Row<"revisions">, ok: boolean, today: Day): New<"revisions">[] {
  const step = ok ? r.step + 1 : 0, done = { id: r.id, done_day: today }; if (step >= STEPS.length) return [done];
  return [done, { id: stableId(r.id, "then"), title: r.title, reading_item_id: r.reading_item_id, step, day: addDays(today, STEPS[step]), done_day: null, deleted_at: null }];
}
/** Moves the bookmark, keeps the session, and counts toward the reading habit when pages are what it counts. */
export async function logReading(store: Store, b: Row<"reading_items">, to: number, day: Day, minute: number, habit: Row<"trackers"> | null, minutes: number | null = null) {
  const at = Math.max(0, b.total ? Math.min(b.total, to) : to), n = at - b.done, end = b.total > 0 && at >= b.total, undo: (() => Promise<unknown>)[] = [];
  await store.save("reading_items", { id: b.id, done: at, ...(end ? { status: "finished", finished_day: day } : {}) }); undo.push(() => store.save("reading_items", { id: b.id, done: b.done, status: b.status, finished_day: b.finished_day }));
  if (n > 0) {
    const [s] = await store.save("reading_sessions", { reading_item_id: b.id, day, from_at: b.done, to_at: at, minutes }); undo.push(() => store.remove("reading_sessions", s.id));
    if (habit && (habit.kind !== "count" || b.unit === "page")) { const [e] = await store.save("entries", { tracker_id: habit.id, day, value: habit.kind === "count" ? n : 1, minute, minutes: minutes ?? Math.max(5, Math.round(n * 1.5)) }); undo.push(() => store.remove("entries", e.id)); }
  }
  return { ended: end, undo: async () => { for (const f of undo.reverse()) await f(); } };
}
