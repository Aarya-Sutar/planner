import type { Act } from "@/living/stage";
import type { Day } from "./day";
import { stableId } from "./id";
import type { Entry, New, Row, Table, Tracker } from "./schema";
import type { Store } from "./store";
import { measure, toneOf } from "./trackers";
/** The row a tap on a habit would write. Its id is fixed by habit and day, so the same tap on two devices is one row. */
export function tapEntry(t: Tracker, today: Entry[], day: Day, minute: number, tiny: boolean): New<"entries"> & { id: string } {
  const have = today.reduce((a, e) => a + e.value, 0), big = t.goal ?? 1, full = t.minutes ?? 10, base = { tracker_id: t.id, day, minute, tiny, note: "", deleted_at: null };
  if (t.kind === "ticks") { const part = t.parts.find(p => !today.some(e => e.part === p && e.value > 0)) ?? t.parts[0] ?? ""; return { ...base, id: stableId(t.id, day, part), part, value: 1, minutes: full, tiny: false }; }
  if (t.kind === "count" || t.kind === "duration" || t.kind === "number" || t.kind === "money") { const v = tiny ? (t.tiny_goal ?? big / 4) : Math.max(0, big - have); return { ...base, id: stableId(t.id, day, "tap"), value: v, minutes: t.kind === "duration" ? v : Math.max(2, Math.round((full * v) / big)) }; }
  return { ...base, id: stableId(t.id, day), value: 1, minutes: tiny ? Math.max(2, Math.round(full / 4)) : full };
}
/** What filling one square in the habits grid writes. A past day has no time, since nobody remembers one. */
export function fillDay(t: Tracker, have: Entry[], day: Day, minute: number | null): (New<"entries"> & { id: string })[] {
  if (t.kind !== "ticks") return [{ ...tapEntry(t, have.filter(e => e.value > 0), day, minute ?? 720, false), minute }];
  return t.parts.filter(p => !have.some(e => e.part === p && e.value > 0)).map(part => ({ ...tapEntry(t, have, day, minute ?? 720, false), id: stableId(t.id, day, part), part, minute }));
}
export async function tapHabit(store: Store, t: Tracker, today: Entry[], day: Day, minute: number, tiny: boolean): Promise<{ on: boolean; act?: Act; undo: () => Promise<unknown> }> {
  if (measure(t, today).kept) { const undo = await store.remove("entries", ...today.filter(e => e.value > 0).map(e => e.id)); return { on: false, undo }; }
  const e = tapEntry(t, today, day, minute, tiny); await store.save("entries", e); return { on: true, act: actOf(t, e), undo: () => store.remove("entries", e.id) };
}
/** Writes an amount against a habit or record. Ticks have one row a day, so logging twice changes nothing. */
export async function logEntry(store: Store, t: Tracker, value: number, day: Day, minute: number, note = "") {
  const once = t.kind === "tick" || t.kind === "choice", part = t.kind === "choice" ? note : "";
  return saveUndo(store, "entries", { ...(once ? { id: stableId(t.id, day), deleted_at: null } : {}), tracker_id: t.id, day, value, note, part, minute, tiny: false, minutes: t.kind === "duration" ? Math.round(value) : (t.minutes ?? 10) });
}
/** Makes a day add up to `total`. What is there stays, such as time from the timer, and only the rest is written. A lower total replaces it all. */
export async function setDay(store: Store, t: Tracker, have: Entry[], day: Day, total: number, minute: number | null) {
  const real = have.filter(e => e.value > 0), now = real.reduce((a, e) => a + e.value, 0), more = Math.round((total - now) * 100) / 100, id = stableId(t.id, day, "sum"), mine = more > 0 ? real.find(e => e.id === id) : undefined; if (!more) return async () => {};
  const drop = more < 0 ? await store.remove("entries", ...real.map(e => e.id)) : async () => {}, value = more > 0 ? (mine?.value ?? 0) + more : total; if (value <= 0) return drop;
  const note = more > 0 ? (mine?.note ?? "") : (real.find(e => e.note)?.note ?? ""), add = await saveUndo(store, "entries", { id, tracker_id: t.id, day, value, minute, note, part: "", tiny: false, minutes: t.kind === "duration" ? Math.round(value) : (t.minutes ?? 10), deleted_at: null });
  return undoAll(drop, add);
}
/** Saves several rows at once and hands back one undo for all of them. */
export async function saveUndo<T extends Table>(store: Store, t: T, ...patches: New<T>[]) {
  const old = await Promise.all(patches.map(p => (p.id ? store.get(t, p.id) : undefined))), rows = await store.save(t, ...patches);
  return async () => { const back = old.filter(Boolean) as Row<T>[], made = rows.filter((_, i) => !old[i]).map(r => r.id); if (back.length) await store.save(t, ...(back as New<T>[])); if (made.length) await store.remove(t, ...made); };
}
/** Undoes several things together, the last one first. */
export const undoAll = (...f: (() => Promise<unknown>)[]) => async () => { for (const u of [...f].reverse()) await u(); };
export const actOf = (t: Tracker, e: New<"entries"> & { id: string }): Act => ({ key: e.id, start: (e.minute ?? 720) - (e.minutes ?? 10), end: e.minute ?? 720, area: toneOf(t), size: e.tiny ? 0.5 : 1 });
