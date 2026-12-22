import type { SupabaseClient } from "@supabase/supabase-js";
import { hasBackend, SUPABASE_KEY, SUPABASE_URL } from "./config";
import type { Table } from "./schema";
export interface Change { t: Table; u: string; id: string; r: Record<string, unknown> & { id: string; edited_at: string } }
export interface Cursor { u: string; t: string; id: string }
/** later: no connection or the server is busy, so try again. signin: the session ended. refused: this row will never be accepted as it is. */
export type Outcome = { ok: true } | { ok: false; why: "later" | "signin" | "refused"; message: string };
export interface Remote { push(t: Table, rows: object[]): Promise<Outcome>; pull(c: Cursor, n: number): Promise<Outcome & { changes?: Change[] }> }

let one: Promise<SupabaseClient> | null = null;
/** Loaded only when it is needed, so the planner opens from this device first. */
export const supabase = () => (hasBackend ? (one ??= import("@supabase/supabase-js").then(m => m.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })).catch(e => { one = null; throw e; })) : null);
const judge = (status: number, message: string): Outcome => ({ ok: false, message, why: status === 401 ? "signin" : status >= 400 && status < 500 && status !== 408 && status !== 429 ? "refused" : "later" });
export function supabaseRemote(from: SupabaseClient | (() => Promise<SupabaseClient>)): Remote {
  const get = async () => { try { return typeof from === "function" ? await from() : from; } catch { return null; } }, away: Outcome = { ok: false, why: "later", message: "offline" };
  return {
    async push(t, rows) { const c = await get(); if (!c) return away; const { error, status } = await c.from(t).upsert(rows as never, { onConflict: "user_id,id" }); return error ? judge(status, error.message) : { ok: true }; },
    async pull(cur, n) { const c = await get(); if (!c) return away; const { data, error, status } = await c.rpc("pull_changes", { since: cur.u, after_table: cur.t, after_id: cur.id, page: n }); return error ? judge(status, error.message) : { ok: true, changes: data as Change[] }; },
  };
}
