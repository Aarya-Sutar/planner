import "fake-indexeddb/auto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startServer } from "./server/supabase";
import { newId, stableId } from "@/lib/id";
import { supabaseRemote, type Remote } from "@/lib/remote";
import { Store } from "@/lib/store";
let s: Awaited<ReturnType<typeof startServer>>; beforeAll(async () => { s = await startServer(); }); afterAll(() => s.stop());
const person = async (email: string, isNew = false) => { const c = createClient(s.url, "test-key", { auth: { persistSession: false, autoRefreshToken: false } }), a = { email, password: "correct horse battery" }; const { data, error } = isNew ? await c.auth.signUp(a) : await c.auth.signInWithPassword(a); if (error) throw error; return { c, uid: data.user!.id }; };
/** A device whose connection can be pulled out */
const device = async (p: Awaited<ReturnType<typeof person>>, name = newId()) => { const r = supabaseRemote(p.c), net = { on: true }, off = { ok: false, why: "later", message: "offline" } as const; const remote: Remote = { push: (t, x) => (net.on ? r.push(t, x) : Promise.resolve(off)), pull: (c, n) => (net.on ? r.pull(c, n) : Promise.resolve(off)) }; return { net, d: await Store.open(name, p.uid, remote) }; };
const T = { name: "Read", started_on: "2026-12-01" };

it("an entry made offline on one device appears on another after reconnecting", async () => {
  await person("a@example.test", true); const phone = await device(await person("a@example.test")), laptop = await device(await person("a@example.test"));
  const [t] = await phone.d.save("trackers", T); await phone.d.sync(); await laptop.d.sync(); expect(await laptop.d.all("trackers")).toMatchObject([{ id: t.id, name: "Read" }]);
  phone.net.on = false; const [e] = await phone.d.save("entries", { tracker_id: t.id, day: "2026-12-22", value: 15 }); await phone.d.sync();
  expect(phone.d.status).toMatchObject({ state: "offline", waiting: 1 }); await laptop.d.sync(); expect(await laptop.d.all("entries")).toHaveLength(0);
  phone.net.on = true; await phone.d.sync(); expect(phone.d.status).toMatchObject({ state: "synced", waiting: 0 }); await laptop.d.sync(); expect(await laptop.d.all("entries")).toMatchObject([{ id: e.id, value: 15, day: "2026-12-22" }]);
  phone.d.close(); laptop.d.close();
});
it("changes waiting when the tab closes are sent next time", async () => {
  const p = await person("b@example.test", true), name = newId(), a = await device(p, name); a.net.on = false; await a.d.save("notes", { title: "kept" }); await a.d.sync(); a.d.close();
  const b = await device(p, name); expect(b.d.status.waiting).toBe(1); await b.d.sync(); const c = await device(p); await c.d.sync(); expect(await c.d.all("notes")).toMatchObject([{ title: "kept" }]); b.d.close(); c.d.close();
});
it("the latest edit wins, whichever arrives last", async () => {
  const p = await person("c@example.test", true), a = await device(p), b = await device(p); const [n] = await a.d.save("notes", { title: "one" }); await a.d.sync(); await b.d.sync();
  a.net.on = b.net.on = false; await a.d.save("notes", { id: n.id, title: "older" }); await new Promise(r => setTimeout(r, 15)); await b.d.save("notes", { id: n.id, title: "newer" });
  b.net.on = true; await b.d.sync(); a.net.on = true; await a.d.sync(); await b.d.sync(); expect((await a.d.all("notes"))[0].title).toBe("newer"); expect((await b.d.all("notes"))[0].title).toBe("newer"); a.d.close(); b.d.close();
});
it("the journal keeps both versions, and an ordinary second edit makes no copy", async () => {
  const p = await person("d@example.test", true), a = await device(p), b = await device(p); const [j] = await a.d.save("journal_entries", { day: "2026-12-22", body: "start" }); await a.d.sync(); await a.d.save("journal_entries", { id: j.id, body: "start, more" }); await a.d.sync(); await b.d.sync(); expect(await b.d.all("journal_entries")).toHaveLength(1);
  a.net.on = b.net.on = false; await a.d.save("journal_entries", { id: j.id, body: "from the phone" }); await new Promise(r => setTimeout(r, 15)); await b.d.save("journal_entries", { id: j.id, body: "from the" }); await b.d.save("journal_entries", { id: j.id, body: "from the laptop" });
  a.net.on = b.net.on = true; await b.d.sync(); await a.d.sync(); await a.d.sync(); await b.d.sync();
  for (const x of [a, b]) { const all = await x.d.all("journal_entries"); expect(all.map(r => r.body).sort()).toEqual(["from the laptop", "from the phone"]); expect(all.find(r => r.id === j.id)!.body).toBe("from the laptop"); expect(all.find(r => r.id !== j.id)!.conflict_of).toBe(j.id); } a.d.close(); b.d.close();
});
it("ticking the same habit on two offline devices makes one entry", async () => {
  const p = await person("e@example.test", true), a = await device(p), b = await device(p); const [t] = await a.d.save("trackers", T); await a.d.sync(); await b.d.sync(); a.net.on = b.net.on = false; const id = stableId(t.id, "2026-12-22");
  for (const x of [a, b]) await x.d.save("entries", { id, tracker_id: t.id, day: "2026-12-22" }); a.net.on = b.net.on = true; await a.d.sync(); await b.d.sync(); await a.d.sync(); expect(await a.d.all("entries")).toHaveLength(1); expect(await b.d.all("entries")).toHaveLength(1); a.d.close(); b.d.close();
});
it("delete travels, and undo travels too", async () => {
  const p = await person("f@example.test", true), a = await device(p), b = await device(p); const [n] = await a.d.save("notes", { title: "x" }); await a.d.sync(); await b.d.sync(); const undo = await a.d.remove("notes", n.id); await a.d.sync(); await b.d.sync(); expect(await b.d.all("notes")).toHaveLength(0); await undo(); await a.d.sync(); await b.d.sync(); expect(await b.d.all("notes")).toHaveLength(1); a.d.close(); b.d.close();
});
it("one refused row never holds up the rest", async () => {
  const p = await person("g@example.test", true), a = await device(p); await a.d.save("entries", { tracker_id: newId(), day: "2026-12-22" }); const [t] = await a.d.save("trackers", T); await a.d.save("entries", { tracker_id: t.id, day: "2026-12-22" }); await a.d.sync(); expect(a.d.status).toMatchObject({ state: "synced", waiting: 0, refused: 1 }); const b = await device(p); await b.d.sync(); expect(await b.d.all("entries")).toHaveLength(1); a.d.close(); b.d.close();
});
it("a bad row is turned away before it is saved", async () => { const p = await person("h@example.test", true), a = await device(p); await expect(a.d.save("entries", { day: "22 December" })).rejects.toThrow(); expect(await a.d.all("entries")).toHaveLength(0); expect(a.d.status.waiting).toBe(0); a.d.close(); });
it("two people never see each other's rows through the app's own client", async () => {
  const x = await person("i@example.test", true), y = await person("j@example.test", true), a = await device(x), b = await device(y); const [n] = await a.d.save("notes", { title: "mine" }); await a.d.sync(); await b.d.sync(); expect(await b.d.all("notes")).toHaveLength(0);
  const { error } = await y.c.from("notes").upsert({ ...n, title: "taken" } as never, { onConflict: "user_id,id" }); expect(error).toBeTruthy(); await a.d.sync(); expect((await a.d.all("notes"))[0].title).toBe("mine"); a.d.close(); b.d.close();
});
it("two years of data arrives in full, in pages", async () => {
  const p = await person("k@example.test", true), a = await device(p); const [t] = await a.d.save("trackers", T); await a.d.save("entries", ...Array.from({ length: 6000 }, (_, i) => ({ tracker_id: t.id, day: `2025-0${1 + (i % 9)}-1${i % 10}`, value: i })));
  const t0 = Date.now(); await a.d.sync(); const up = Date.now() - t0, b = await device(p), t1 = Date.now(); await b.d.sync(); const down = Date.now() - t1; expect(await b.d.all("entries")).toHaveLength(6000); console.log(`6000 rows: up ${up} ms, down ${down} ms`); a.d.close(); b.d.close();
}, 60000);
