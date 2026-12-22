/* Taking everything out and bringing it back in. Nothing is written until the person has seen what would change, and every import can be undone. */
import { stableId } from "./id";
import { schemas, TABLES, type Entry, type New, type Row, type Table, type Tracker } from "./schema";
import type { Store } from "./store";
export const FORMAT = "planner-backup", VERSION = 1;
type Any = Row<Table> & Record<string, unknown>;
export type Rows = { [T in Table]?: Row<T>[] };
export interface Saved { made: string; rows: Rows; count: number; /** rows that could not be read */ bad: number }

/** Which column points at which table. A child without the parent it needs cannot be kept. */
const PARENTS: [Table, string, Table, "needs" | "may"][] = [
  ["widgets", "page_id", "pages", "needs"], ["widgets", "tracker_id", "trackers", "may"], ["entries", "tracker_id", "trackers", "needs"], ["sets", "workout_id", "workouts", "needs"], ["sets", "exercise_id", "exercises", "needs"],
  ["reading_sessions", "reading_item_id", "reading_items", "needs"], ["test_scores", "test_id", "tests", "needs"], ["tasks", "parent_id", "tasks", "needs"], ["goals", "tracker_id", "trackers", "may"], ["workouts", "routine_id", "routines", "may"],
  ["focus_sessions", "task_id", "tasks", "may"], ["focus_sessions", "tracker_id", "trackers", "may"], ["focus_sessions", "reading_item_id", "reading_items", "may"], ["revisions", "reading_item_id", "reading_items", "may"], ["notes", "reading_item_id", "reading_items", "may"],
  ["transactions", "jar_id", "jars", "may"], ["transactions", "bill_id", "bills", "may"], ["journal_entries", "conflict_of", "journal_entries", "may"],
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, COLOUR = /^#[0-9a-f]{6}$/i, META = new Set(["user_id", "created_at", "updated_at", "edited_at", "deleted_at", "rev", "base_rev"]);

export async function pack(store: Store, at = new Date()): Promise<string> {
  const rows: Record<string, unknown[]> = {}; for (const t of TABLES) rows[t] = (await store.all(t)).map(({ user_id: _, ...r }) => r);      // who it belonged to is not part of the file
  return JSON.stringify({ format: FORMAT, version: VERSION, made: at.toISOString(), rows });
}
/** Reads a file without trusting it. Rows that do not fit are counted and left out. */
export function unpack(data: unknown): Saved | string {
  const d = data as { format?: string; version?: number; made?: string; rows?: Record<string, unknown> } | null; if (!d || typeof d !== "object" || d.format !== FORMAT || !d.rows || typeof d.rows !== "object") return "This is not a planner file.";
  if (typeof d.version !== "number" || d.version > VERSION) return "This file comes from a newer version of the planner. Update this one first.";
  const rows: Rows = {}, now = new Date().toISOString(), when = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : now); let count = 0, bad = 0;
  for (const t of TABLES) {
    const list = d.rows[t], seen = new Set<string>(), good: Row<Table>[] = []; if (!Array.isArray(list)) continue;
    for (const x of list) {
      const p = x && typeof x === "object" ? schemas[t].safeParse({ ...x, user_id: "", created_at: when(x.created_at), updated_at: when(x.updated_at), edited_at: when(x.edited_at), deleted_at: null }) : null;
      if (!p?.success || !UUID.test(p.data.id) || seen.has(p.data.id)) { bad++; continue; } const row = p.data as Any; seen.add(row.id);
      if (t === "trackers") row.bands = (row.bands as Tracker["bands"]).filter(b => COLOUR.test(b.color)); good.push(row); count++;
    }
    if (good.length) (rows as Record<string, unknown>)[t] = good;
  }
  return count ? { made: when(d.made), rows, count, bad } : "There is nothing in this file.";
}

export type How = "merge" | "replace";
export interface Tally { add: number; change: number; same: number; remove: number }
export interface Plan { how: How; writes: [Table, New<Table>[]][]; tally: Partial<Record<Table, Tally>>; add: number; change: number; same: number; remove: number; /** rows left out because what they belong to is missing */ lost: number }
const text = (r: Any) => JSON.stringify(Object.keys(r).filter(k => !META.has(k)).sort().map(k => [k, r[k]]));

/** Works out what bringing a file in would do. Merging never removes anything, and keeps the newer copy of each row. */
export async function plan(store: Store, file: Rows, how: How, profileId: string): Promise<Plan> {
  const have = new Map<Table, Map<string, Any>>(); for (const t of TABLES) have.set(t, new Map((await store.raw(t)).map(r => [r.id, r as Any])));
  const live = (t: Table) => [...have.get(t)!.values()].filter(r => !r.deleted_at), src = structuredClone(file) as Record<Table, Any[] | undefined>, out: Plan = { how, writes: [], tally: {}, add: 0, change: 0, same: 0, remove: 0, lost: 0 };

  // there is one profile, and its id follows the account
  const { demoDay: _, ...settings } = (src.profiles?.[0]?.settings ?? {}) as Record<string, unknown>; src.profiles = src.profiles?.length && (how === "replace" || !live("profiles").length) ? [{ ...src.profiles[0], id: profileId, settings } as Any] : [];
  // the nine built-in pages exist once each, so a file from another planner uses the ones already here
  const same = new Map<string, string>(), mine = new Map(live("pages").filter(p => p.kind === "builtin").map(p => [p.slug as string, p.id]));
  if (how === "merge") {
    src.pages = src.pages?.filter(p => { const here = p.kind === "builtin" ? mine.get(p.slug as string) : undefined; if (!here || here === p.id) return true; same.set(p.id, here); return false; });
    const laid = new Set(live("widgets").map(w => w.page_id as string)); src.widgets = src.widgets?.filter(w => !(same.has(w.page_id as string) && laid.has(same.get(w.page_id as string)!))).map(w => ({ ...w, page_id: same.get(w.page_id as string) ?? w.page_id }) as Any);
  }
  // parents come before children in TABLES, so what a dropped row takes with it is found in one pass
  const kept = new Map<Table, Set<string>>(), here = (t: Table, id: string) => kept.get(t)?.has(id) || (how === "merge" && !!have.get(t)!.get(id) && !have.get(t)!.get(id)!.deleted_at);
  for (const t of TABLES) {
    let rows = src[t] ?? []; const rules = PARENTS.filter(p => p[0] === t); kept.set(t, new Set(rows.map(r => r.id)));
    for (let again = true; again; ) {
      again = false; const next: Any[] = [];
      for (const r of rows) { const x = { ...r }; let ok = true; for (const [, col, parent, need] of rules) { const v = x[col] as string | null; if (v && !here(parent, v)) { if (need === "needs") ok = false; else (x as Record<string, unknown>)[col] = null; } } if (ok) next.push(x); else { out.lost++; kept.get(t)!.delete(r.id); again = t === "tasks"; } }
      rows = next;
    }
    const n: Tally = { add: 0, change: 0, same: 0, remove: 0 }, writes: New<Table>[] = [], old = have.get(t)!;
    for (const r of rows) {
      const h = old.get(r.id), put = { ...r, deleted_at: null } as New<Table>; if (!h || h.deleted_at) { n.add++; writes.push(put); continue; } if (text(h) === text(r)) { n.same++; continue; }
      if (how === "replace") { n.change++; writes.push(put); continue; }
      if (t === "journal_entries") { const id = stableId(r.id, "file", text(r)); if (old.get(id) && !old.get(id)!.deleted_at) n.same++; else { n.add++; writes.push({ ...put, id, conflict_of: r.id } as New<Table>); } continue; }      // writing is never replaced: both versions stay
      if (Date.parse(r.edited_at) > Date.parse(h.edited_at)) { n.change++; writes.push(put); } else n.same++;
    }
    if (how === "replace") for (const h of live(t)) if (!kept.get(t)!.has(h.id)) { n.remove++; writes.push({ id: h.id, deleted_at: new Date().toISOString() } as New<Table>); }
    if (n.add + n.change + n.same + n.remove) out.tally[t] = n; out.add += n.add; out.change += n.change; out.same += n.same; out.remove += n.remove; if (writes.length) out.writes.push([t, writes]);
  }
  return out;
}
/** Carries out a plan in one step and hands back a way to undo all of it. */
export async function carryOut(store: Store, p: Plan): Promise<() => Promise<unknown>> {
  const before: [Table, New<Table>[]][] = [];
  for (const [t, w] of p.writes) { const ids = new Set(w.map(x => x.id)), old = new Map((await store.raw(t)).filter(r => ids.has(r.id)).map(r => [r.id, r])); before.push([t, w.map(x => (old.get(x.id!) ?? { id: x.id, deleted_at: new Date().toISOString() }) as New<Table>)]); }
  await store.saveMany(p.writes); return () => store.saveMany(before);
}

/** One tracker as a table for a spreadsheet. A cell that starts like a formula gets a quote in front, so it stays text. */
export function toCsv(t: Tracker, entries: Entry[]): string {
  const cell = (v: string | number) => { const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v); return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }, two = (n: number) => String(n).padStart(2, "0");
  const rows = entries.filter(e => e.tracker_id === t.id && (e.value > 0 || e.note)).sort((a, b) => a.day.localeCompare(b.day) || (a.minute ?? 0) - (b.minute ?? 0)).map(e => [e.day, e.minute == null ? "" : `${two(Math.floor(e.minute / 60) % 24)}:${two(e.minute % 60)}`, t.kind === "money" ? e.value / 100 : e.value, t.kind === "money" ? "INR" : t.unit, e.part, e.tiny ? "yes" : "", e.note]);
  return "\ufeff" + [["Date", "Time", "Amount", "Unit", "Part", "Small version", "Note"], ...rows].map(r => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
export const fileName = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "tracker";
