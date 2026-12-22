import type { Act } from "@/living/stage";
import type { Day } from "./day";
import { stableId } from "./id";
import type { Entry, New, Tracker } from "./schema";
import type { Store } from "./store";
import { measure } from "./trackers";
/** The row a tap on a habit would write. Its id is fixed by habit and day, so the same tap on two devices is one row. */
export function tapEntry(t: Tracker, today: Entry[], day: Day, minute: number, tiny: boolean): New<"entries"> & { id: string } {
  const have = today.reduce((a, e) => a + e.value, 0), big = t.goal ?? 1, full = t.minutes ?? 10, base = { tracker_id: t.id, day, minute, tiny, note: "", deleted_at: null };
  if (t.kind === "ticks") { const part = t.parts.find(p => !today.some(e => e.part === p && e.value > 0)) ?? t.parts[0] ?? ""; return { ...base, id: stableId(t.id, day, part), part, value: 1, minutes: full, tiny: false }; }
  if (t.kind === "count" || t.kind === "duration" || t.kind === "number" || t.kind === "money") { const v = tiny ? (t.tiny_goal ?? big / 4) : Math.max(0, big - have); return { ...base, id: stableId(t.id, day, "tap"), value: v, minutes: t.kind === "duration" ? v : Math.max(2, Math.round((full * v) / big)) }; }
  return { ...base, id: stableId(t.id, day), value: 1, minutes: tiny ? Math.max(2, Math.round(full / 4)) : full };
}
export async function tapHabit(store: Store, t: Tracker, today: Entry[], day: Day, minute: number, tiny: boolean): Promise<{ on: boolean; act?: Act; undo: () => Promise<unknown> }> {
  if (measure(t, today).kept) { const undo = await store.remove("entries", ...today.map(e => e.id)); return { on: false, undo }; }
  const e = tapEntry(t, today, day, minute, tiny); await store.save("entries", e); return { on: true, act: actOf(t, e), undo: () => store.remove("entries", e.id) };
}
export const actOf = (t: Tracker, e: New<"entries"> & { id: string }): Act => ({ key: e.id, start: (e.minute ?? 720) - (e.minutes ?? 10), end: e.minute ?? 720, area: t.area, size: e.tiny ? 0.5 : 1 });
