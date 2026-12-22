import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, as, makeDb } from "./server/pg";
import { schemas, TABLES, type Table } from "@/lib/schema";
import { newId } from "@/lib/id";

let db: PGlite, ann: string, ben: string; const made: Record<string, string> = {};
const refs: Partial<Record<Table, Record<string, Table>>> = { widgets: { page_id: "pages", tracker_id: "trackers" }, entries: { tracker_id: "trackers" }, sets: { workout_id: "workouts", exercise_id: "exercises" }, reading_sessions: { reading_item_id: "reading_items" }, test_scores: { test_id: "tests" }, goals: { tracker_id: "trackers" }, workouts: { routine_id: "routines" }, focus_sessions: { task_id: "tasks" }, revisions: { reading_item_id: "reading_items" }, notes: { reading_item_id: "reading_items" }, transactions: { jar_id: "jars" }, tasks: { parent_id: "tasks" } };
const need: Partial<Record<Table, object>> = { pages: { title: "x" }, trackers: { name: "x", started_on: "2026-01-01" }, jars: { name: "x" }, bills: { name: "x", amount_paise: 1, due_day: "2026-01-01" }, holdings: { name: "x", as_of: "2026-01-01" }, routines: { name: "x" }, exercises: { name: "x" }, reading_items: { title: "x" }, tests: { title: "x", day: "2026-01-01" }, tasks: { title: "x" }, events: { title: "x", day: "2026-01-01", start_min: 1, end_min: 2 }, goals: { title: "x" }, widgets: { type: "x" }, entries: { day: "2026-01-01" }, workouts: { day: "2026-01-01" }, focus_sessions: { day: "2026-01-01", started_at: "2026-01-01", ended_at: "2026-01-01", start_min: 1, seconds: 1 }, reading_sessions: { day: "2026-01-01" }, revisions: { day: "2026-01-01" }, journal_entries: { day: "2026-01-01", rev: newId(), body: "private" }, transactions: { day: "2026-01-01", amount_paise: 1 }, day_closes: { day: "2026-01-01" } };
const insert = (t: Table, row: Record<string, unknown>): [string, unknown[]] => { const k = Object.keys(row); return [`insert into public.${t} (${k.join(",")}) values (${k.map((_, i) => "$" + (i + 1)).join(",")})`, Object.values(row)]; };
const rowFor = (t: Table, uid: string, parents: Record<string, string>) => { const r: Record<string, unknown> = { id: newId(), user_id: uid, ...need[t] }; for (const [c, p] of Object.entries(refs[t] ?? {})) if (p !== t) r[c] = parents[p]; return r; };

beforeAll(async () => {
  db = await makeDb(); ann = await addUser(db, "ann@example.test"); ben = await addUser(db, "ben@example.test");
  await as(db, ann, async q => { for (const t of TABLES) { const r = rowFor(t, ann, made); made[t] = r.id as string; await q(...insert(t, r)); } });
});
it("the code and the database list the same tables and columns", async () => {
  const c = (await db.query("select table_name t, column_name c from information_schema.columns where table_schema = 'public'")).rows as { t: string; c: string }[], have: Record<string, string[]> = {};
  for (const x of c) (have[x.t] ??= []).push(x.c);
  expect(Object.keys(have).sort()).toEqual([...TABLES].sort()); for (const t of TABLES) expect(have[t].sort(), t).toEqual(Object.keys(schemas[t].shape).sort());
  expect((await db.query("select public.planner_tables() x")).rows[0]).toEqual({ x: TABLES });
});
it("every table has the rules switched on", async () => { const r = (await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not (relrowsecurity and relforcerowsecurity)")).rows; expect(r).toEqual([]); });
describe.each(TABLES)("%s", t => {
  it("owner reads it, nobody else does", async () => {
    expect(await as(db, ann, q => q(`select id from public.${t} where id = $1`, [made[t]]))).toHaveLength(1);
    expect(await as(db, ben, q => q(`select id from public.${t}`))).toHaveLength(0);
    await expect(as(db, null, q => q(`select id from public.${t}`))).rejects.toThrow(/permission denied/);
  });
  it("nobody else changes, deletes, forges or adopts it", async () => {
    expect(await as(db, ben, q => q(`update public.${t} set deleted_at = now() where id = $1 returning id`, [made[t]]))).toHaveLength(0);
    expect(await as(db, ben, q => q(`delete from public.${t} where id = $1 returning id`, [made[t]]))).toHaveLength(0);
    await expect(as(db, ben, q => q(...insert(t, rowFor(t, ann, made))))).rejects.toThrow(/row-level security/);
    await expect(as(db, ann, q => q(`update public.${t} set user_id = $1${t === "journal_entries" ? ", rev = gen_random_uuid()" : ""} where id = $2`, [ben, made[t]]))).rejects.toThrow(/row-level security/);
    expect(await as(db, ann, q => q(`select deleted_at from public.${t} where id = $1`, [made[t]]))).toEqual([{ deleted_at: null }]);
  });
  if (refs[t]) it("a child cannot hang from someone else's parent", async () => {
    for (const [c, p] of Object.entries(refs[t]!)) await expect(as(db, ben, async q => {
      const own: Record<string, string> = {}; for (const k of TABLES.slice(0, TABLES.indexOf(t))) { const r = rowFor(k, ben, own); own[k] = r.id as string; await q(...insert(k, r)); }   // every other parent is Ben's own and valid
      await q(...insert(t, { ...rowFor(t, ben, own), [c]: made[p] })); await q("set constraints all immediate");
    }), `${t}.${c}`).rejects.toThrow(/foreign key/);
  });
});
it("pull returns only your own rows", async () => {
  const p = (u: string) => as(db, u, q => q("select public.pull_changes('2000-01-01') x")).then(r => r[0].x as { t: string; r: { user_id: string } }[]);
  const a = await p(ann); expect(new Set(a.map(x => x.t))).toEqual(new Set(TABLES)); expect(a.every(x => x.r.user_id === ann)).toBe(true); expect(await p(ben)).toEqual([]);
  await expect(as(db, null, q => q("select public.pull_changes('2000-01-01')"))).rejects.toThrow(/permission denied/);
});
it("deleting an account removes that person's rows and nobody else's", async () => {
  await as(db, ben, q => q(...insert("notes", { id: newId(), user_id: ben, title: "ben" })));
  await expect(as(db, null, q => q("select public.delete_my_account()"))).rejects.toThrow(/permission denied/);
  await as(db, ann, q => q("select public.delete_my_account()"));
  for (const t of TABLES) expect((await db.query(`select 1 from public.${t} where user_id = $1`, [ann])).rows, t).toHaveLength(0);
  expect((await db.query("select title from public.notes")).rows).toEqual([{ title: "ben" }]);
});
