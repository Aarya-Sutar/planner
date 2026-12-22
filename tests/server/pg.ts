/* A real Postgres (PGlite) with the parts of Supabase our SQL leans on: roles, auth.users and auth.uid().
   The migrations run here exactly as they will be pasted into Supabase. */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
export async function makeDb() {
  const db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated; alter default privileges in schema public grant all on tables to anon, authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, password text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync("supabase/migrations/" + f, "utf8"));
  return db;
}
/** Runs as a signed-in person, or as a visitor when uid is null, under the same rules PostgREST applies. */
export function as<T>(db: PGlite, uid: string | null, fn: (q: (sql: string, p?: unknown[]) => Promise<any[]>) => Promise<T>): Promise<T> {
  return db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]); await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
    return fn(async (sql, p) => (await tx.query(sql, p as never)).rows as any[]);
  }) as Promise<T>;
}
export const addUser = async (db: PGlite, email: string) => ((await db.query("insert into auth.users (email) values ($1) returning id", [email])).rows[0] as { id: string }).id;
