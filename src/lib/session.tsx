"use client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { localNow, type Clock, type Day } from "./day";
import { isLocal, LS, ls } from "./device";
import { hasBackend } from "./config";
import { stableId } from "./id";
import { supabase, supabaseRemote } from "./remote";
import { defaults, type New, type Row, type Table } from "./schema";
import { Store } from "./store";

/** Goes up when the sample data changes, so an older copy on a device is replaced. */
export const DEMO_STAMP = "5:";
export const DEMO_UID = "00000000-0000-4000-8000-000000000001", OWN_UID = "00000000-0000-4000-8000-000000000002", OWN_DB = "planner-own";
/** demo: the sample. own: a real planner kept only in this browser. account: one that syncs. */
interface Session { store: Store; mode: "demo" | "own" | "account"; email: string }
const Ctx = createContext<Session | null>(null);
export const useSession = () => { const s = useContext(Ctx); if (!s) throw Error("no session"); return s; };

/** Opens this person's copy on this device. Returns null when nobody is signed in. */
async function open(): Promise<Session | null> {
  if (ls.get(LS.mode) === "own") { ls.set(LS.own, "1"); return { store: await Store.open(OWN_DB, OWN_UID, null), mode: "own", email: "" }; }
  if (ls.get(LS.mode) === "demo") { const store = await Store.open("planner-demo", DEMO_UID, null); const today = localNow(realNow(), { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, dayStartMin: 240 }).day; if ((await store.all("profiles"))[0]?.settings.demoDay !== DEMO_STAMP + today) { const { seedDemo } = await import("@/presets/demo"), fill = () => seedDemo(store, realNow()); await (navigator.locks ? navigator.locks.request("planner-demo", fill) : fill()); }      // two tabs opening at once must not both fill it
    return { store, mode: "demo", email: "" }; }
  if (!hasBackend) return null; const at = (u: { id: string; email: string }) => Store.open(`planner-${u.id}`, u.id, supabaseRemote(() => supabase()!)), known = ls.json<{ id: string; email: string }>(LS.user);
  if (known) { const store = await at(known); if ((await store.all("profiles")).length) return { store, mode: "account", email: known.email }; store.close(); }      // this device has their planner: open it now, check the sign-in after
  const u = await signedIn(known); if (!u) return null; ls.set(LS.user, JSON.stringify(u));
  const store = await at(u); await Promise.race([store.sync(), new Promise(r => setTimeout(r, 6000))]); return { store, mode: "account", email: u.email };
}
/** Who is signed in. Without a connection the answer is whoever was here last. */
async function signedIn(known: { id: string; email: string } | null) {
  if (!navigator.onLine && known) return known; const { data, error } = await (await supabase()!).auth.getSession(); if (data.session?.user) return { id: data.session.user.id, email: data.session.user.email ?? "" }; return error?.name === "AuthRetryableFetchError" ? known : null;
}
export function SessionProvider({ children, waiting, away }: { children: React.ReactNode; waiting: React.ReactNode; away: () => void }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, networkMode: "always", retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false } } })), [s, set] = useState<Session | null>(null), [error, fail] = useState(false);
  useEffect(() => {
    let gone = false, off = () => {}, mine: Store | undefined;
    open().then(x => { if (gone) return x?.store.close(); if (!x) return away(); mine = x.store; off = mine.onRows((t, rows) => {
        const key = [mine!.name, t]; if (!rows) return void client.invalidateQueries({ queryKey: key });
        client.setQueryData<Row<Table>[]>(key, old => { if (!old) return old; const by = new Map(rows.map(r => [r.id, r])), out = old.map(r => by.get(r.id) ?? r), had = new Set(old.map(r => r.id)); return [...out, ...rows.filter(r => !had.has(r.id))].filter(r => !r.deleted_at); });
      }); void mine.sync(); set(x); }, e => { console.error(e); if (!gone) fail(true); });
    let sub: { unsubscribe(): void } | undefined; const out = () => { if (!gone && !leaving && !isLocal()) { ls.set(LS.user, null); location.replace("/sign-in/"); } };
    if (hasBackend && !isLocal()) supabase()!.then(async sb => { if (gone) return; sub = sb.auth.onAuthStateChange(e => { if (e === "SIGNED_OUT") out(); }).data.subscription; const known = ls.json<{ id: string; email: string }>(LS.user); if (known && !(await signedIn(known))) out(); }).catch(() => {});      // signed out here or in another tab
    return () => { gone = true; off(); sub?.unsubscribe(); mine?.close(); };
  }, [client, away]);
  if (error) return <div role="alert" className="grid min-h-svh place-content-center gap-4 p-6 text-center"><h1 className="wide text-2xl">Your planner could not be opened</h1><p className="soft">This browser refused access to its storage. A private window can cause that.</p><button className="btn solid mx-auto" onClick={() => location.reload()}>Try again</button></div>;
  return s ? <Ctx value={s}><QueryClientProvider client={client}>{children}</QueryClientProvider></Ctx> : <>{waiting}</>;
}
export function useRows<T extends Table>(t: T): Row<T>[] | undefined { const { store } = useSession(); return useQuery({ queryKey: [store.name, t], queryFn: () => store.all(t) }).data; }
export function useSyncStatus() { const { store } = useSession(); return useSyncExternalStore(f => store.onStatus(f), () => store.status, () => store.status); }

export const profileId = (uid: string) => stableId("profile", uid);
export function useProfile() {
  const { store } = useSession(), rows = useRows("profiles"), row = rows?.find(r => r.id === profileId(store.uid)) ?? rows?.[0];
  const profile = useMemo(() => row ?? ({ ...defaults("profiles"), id: profileId(store.uid), user_id: store.uid, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } as Row<"profiles">), [row, store.uid]);
  return { profile, ready: rows !== undefined, isNew: rows !== undefined && !row, save: (p: New<"profiles">) => store.save("profiles", { ...(row ? {} : { timezone: profile.timezone }), ...p, id: profile.id }) };
}
/** In the demo, ?now=2026-12-22T17:35 sets the clock, which makes screenshots and tests repeatable. */
let shift: number | null = null;
export function realNow() { if (shift === null) { const q = typeof location !== "undefined" && ls.get(LS.mode) === "demo" ? new URLSearchParams(location.search).get("now") : null, t = q ? Date.parse(q) : NaN; shift = Number.isNaN(t) ? 0 : t - Date.now(); } return new Date(Date.now() + shift); }
export function useClock(): { day: Day; min: number; clock: Clock } {
  const { profile } = useProfile(), clock = useMemo(() => ({ timezone: profile.timezone, dayStartMin: profile.day_start_min }), [profile.timezone, profile.day_start_min]), [now, set] = useState(() => localNow(realNow(), clock));
  useEffect(() => { const go = () => set(o => { const n = localNow(realNow(), clock); return n.day === o.day && n.min === o.min ? o : n; }); go(); const i = setInterval(go, 5000); document.addEventListener("visibilitychange", go); return () => { clearInterval(i); document.removeEventListener("visibilitychange", go); }; }, [clock]);
  return { ...now, clock };
}

let leaving = false;
/** Leaves this device clean. Changes that never reached the server are lost, so the caller asks first when there are any. */
export async function leave(store: Store, kind: "demo" | "own" | "out" | "deleted") {
  leaving = true; store.close(); await Store.erase(store.name).catch(() => {}); ls.set(LS.focus, null); ls.set(LS.draft, null);
  if (kind === "own") ls.set(LS.own, null);
  if (kind === "demo" || kind === "own") ls.set(LS.mode, null); else { ls.set(LS.user, null); await (await supabase()?.catch(() => null))?.auth.signOut({ scope: "local" }); }
  location.replace("/");
}
