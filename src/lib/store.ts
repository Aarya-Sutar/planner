/* The device's own copy of everything, and the engine that keeps it in step with the server.
   A change is saved here first and queued in the same step, so nothing is lost if the connection, tab or battery goes. */
import { deleteDB, openDB, type IDBPDatabase } from "idb";
import { newId } from "./id";
import type { Cursor, Remote } from "./remote";
import { defaults, schemas, TABLES, type New, type Row, type Table } from "./schema";
type Any = Row<Table> & Record<string, unknown>;
interface Queued { key: string; table: Table; id: string; edited_at: string; refused?: string }
export interface SyncStatus { state: "local" | "synced" | "syncing" | "offline" | "signin"; waiting: number; refused: number }
const NIL = "00000000-0000-0000-0000-000000000000", START: Cursor = { u: "1970-01-01T00:00:00Z", t: "", id: NIL }, PAGE = 500, ms = (s: string) => Date.parse(s);

export class Store {
  status: SyncStatus = { state: "local", waiting: 0, refused: 0 };
  /** True once a full exchange with the server has finished. It stays true, whatever later ones do. */
  caughtUp = false;
  private rowWatch = new Set<(t: Table, rows?: Row<Table>[]) => void>(); private statusWatch = new Set<() => void>();
  private running: Promise<void> | null = null; private again = false; private timer: ReturnType<typeof setTimeout> | undefined; private fails = 0; private shut = false; private channel: BroadcastChannel | null = null; private stopListening = () => {};
  private constructor(private db: IDBPDatabase, readonly name: string, readonly uid: string, private remote: Remote | null) { this.status.state = remote ? "syncing" : "local"; }

  static async open(name: string, uid: string, remote: Remote | null) {
    const db = await openDB(name, 1, { upgrade(d) { for (const t of TABLES) d.createObjectStore(t, { keyPath: "id" }); d.createObjectStore("outbox", { keyPath: "key" }); d.createObjectStore("meta"); } });
    const s = new Store(db, name, uid, remote);
    db.addEventListener("versionchange", () => db.close());
    if (typeof window !== "undefined") {
      s.channel = new BroadcastChannel(name); s.channel.onmessage = e => { (e.data as Table[]).forEach(t => s.tell(t, false)); };
      const go = () => { if (document.visibilityState === "visible") s.sync(); }, off = () => s.set({ state: remote ? "offline" : "local" });
      addEventListener("online", go); addEventListener("offline", off); document.addEventListener("visibilitychange", go); const every = setInterval(go, 60000);
      s.stopListening = () => { removeEventListener("online", go); removeEventListener("offline", off); document.removeEventListener("visibilitychange", go); clearInterval(every); };
    }
    await s.count(); return s;
  }
  close() { this.shut = true; clearTimeout(this.timer); this.stopListening(); this.channel?.close(); this.db.close(); }
  static erase = (name: string) => deleteDB(name);

  /** With rows: these changed and are on their way to disk. Without: read the table again. */
  onRows(f: (t: Table, rows?: Row<Table>[]) => void) { this.rowWatch.add(f); return () => { this.rowWatch.delete(f); }; }
  onStatus(f: () => void) { this.statusWatch.add(f); return () => { this.statusWatch.delete(f); }; }
  private tell(t: Table, others = true) { this.rowWatch.forEach(f => f(t)); if (others) this.channel?.postMessage([t]); }
  private set(p: Partial<SyncStatus>) { const n = { ...this.status, ...p }; if (n.state === this.status.state && n.waiting === this.status.waiting && n.refused === this.status.refused) return; this.status = n; this.statusWatch.forEach(f => f()); }
  private async count() { const q = (await this.db.getAll("outbox")) as Queued[]; this.set({ waiting: q.filter(x => !x.refused).length, refused: q.filter(x => x.refused).length }); }

  async all<T extends Table>(t: T): Promise<Row<T>[]> { return ((await this.db.getAll(t)) as Row<T>[]).filter(r => !r.deleted_at); }
  async get<T extends Table>(t: T, id: string) { return (await this.db.get(t, id)) as Row<T> | undefined; }

  /** Every row of a table, deleted ones too. */
  async raw<T extends Table>(t: T): Promise<Row<T>[]> { return (await this.db.getAll(t)) as Row<T>[]; }

  /** Saves one or more rows together. Give an id to change a row, leave it out to make one. */
  async save<T extends Table>(t: T, ...patches: New<T>[]): Promise<Row<T>[]> { return (await this.saveMany([[t, patches as New<Table>[]]]))[0] as Row<T>[]; }
  /** Saves rows of several tables in one step: either all of it is kept or none of it is. */
  async saveMany(list: [Table, New<Table>[]][]): Promise<Row<Table>[][]> {
    const names = [...new Set(list.map(([t]) => t))]; if (!names.length) return [];
    const tx = this.db.transaction([...names, "outbox"], "readwrite"), out: Row<Table>[][] = [], queue = tx.objectStore("outbox");
    // All reads go out together, then all writes. A big batch reads its tables whole, because every request costs time in some browsers.
    const puts: Promise<unknown>[] = [], put = (q: Promise<unknown>) => { q.catch(() => {}); puts.push(q); }, seen = new Map<string, Any>();
    try {
      const all = list.map(([t, patches]) => patches.map(p => ({ p, id: p.id ?? newId(), t }))), flat = all.flat(), whole = flat.length > 40 ? new Map((await Promise.all(names.map(t => tx.objectStore(t).getAll()))).flatMap((rows, i) => (rows as Any[]).map(x => [`${names[i]}:${x.id}`, x] as const))) : null, olds = whole ? flat.map(({ t, id }) => whole.get(`${t}:${id}`)) : await Promise.all(flat.map(({ t, p, id }) => (p.id ? tx.objectStore(t).get(id) : undefined))), waits = await Promise.all(flat.map(({ t, id }) => (t === "journal_entries" ? queue.get(`${t}:${id}`) : undefined))); let n = 0;
      for (const [i, [t]] of list.entries()) {
        const rows: Row<Table>[] = [];
        for (const { p, id } of all[i]) {
          const key = `${t}:${id}`, mine = seen.get(key), old = mine ?? (olds[n] as Any | undefined), q = mine && this.remote ? true : waits[n]; n++; const now = new Date(Math.max(Date.now(), old ? ms(old.edited_at) + 1 : 0)).toISOString();
          const row: Record<string, unknown> = { ...defaults(t), created_at: now, updated_at: now, deleted_at: null, ...old, ...p, id, user_id: this.uid, edited_at: now };
          if (t === "journal_entries") { row.base_rev = q ? old!.base_rev : (old?.rev ?? null); row.rev = newId(); }   // which version this edit started from
          const ok = schemas[t].parse(row) as Row<Table>;
          put(tx.objectStore(t).put(ok)); if (this.remote) put(queue.put({ key, table: t, id, edited_at: now } satisfies Queued)); seen.set(key, ok as Any); rows.push(ok);
        }
        out.push(rows);
      }
      list.forEach(([t], i) => this.rowWatch.forEach(f => f(t, out[i]))); await Promise.all(puts); await tx.done;
    } catch (e) { names.forEach(t => this.rowWatch.forEach(f => f(t))); try { tx.abort(); } catch { /* already over */ } await tx.done.catch(() => {}); throw e; }
    this.channel?.postMessage(names); await this.count(); this.soon(); return out;
  }
  /** Marks rows as deleted and hands back a way to undo it. */
  async remove<T extends Table>(t: T, ...ids: string[]) {
    const have = (await Promise.all(ids.map(i => this.get(t, i)))).filter(Boolean).map(r => r!.id); if (!have.length) return async () => {};
    await this.save(t, ...have.map(id => ({ id, deleted_at: new Date().toISOString() }) as New<T>));
    return async () => { await this.save(t, ...have.map(id => ({ id, deleted_at: null }) as New<T>)); };
  }

  /** Puts refused rows back in the queue, after the reason for the refusal has been dealt with. */
  async retry() { for (const q of (await this.db.getAll("outbox")) as Queued[]) if (q.refused) await this.db.put("outbox", { ...q, refused: undefined }); await this.count(); await this.sync(); }
  private soon(after = 400) { if (!this.remote || this.shut) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), after); }
  /** One sync at a time, in one tab at a time. A change made while it runs gets its own turn after. */
  sync(): Promise<void> {
    if (!this.remote || this.shut) return Promise.resolve();
    if (this.running) { this.again = true; return this.running; }
    const locks = typeof navigator !== "undefined" ? navigator.locks : undefined, work = () => this.exchange();
    this.running = (locks ? locks.request(`sync:${this.name}`, work) : work()).catch(e => { if (!this.shut) { console.error("sync", e); this.set({ state: "offline" }); } }).then(async () => { this.running = null; if (this.again) { this.again = false; await this.sync(); } }) as Promise<void>;
    return this.running;
  }
  private async exchange() {
    this.set({ state: "syncing" }); const why = (await this.push()) ?? (await this.pull()); if (this.shut) return; await this.count();
    if (!why) { this.fails = 0; this.caughtUp = true; this.set({ state: "synced" }); return; }
    this.set({ state: why === "signin" ? "signin" : "offline" }); if (why === "later") this.soon(Math.min(60000, 2000 * 2 ** this.fails++));
  }
  private async push(): Promise<"later" | "signin" | null> {
    const queue = ((await this.db.getAll("outbox")) as Queued[]).filter(q => !q.refused);
    for (const t of TABLES) {
      const mine = queue.filter(q => q.table === t), items = (await Promise.all(mine.map(async q => ({ q, row: (await this.db.get(t, q.id)) as Any })))).sort((a, b) => ms(a.row.created_at) - ms(b.row.created_at));
      for (let i = 0; i < items.length; i += 200) {
        const part = items.slice(i, i + 200), sent = await this.remote!.push(t, part.map(x => x.row));
        if (sent.ok) { await this.sentAll(part); continue; }
        if (sent.why !== "refused") return sent.why;
        for (const x of part) {                                       // find the row at fault, so one bad row never holds up the rest
          const r = await this.remote!.push(t, [x.row]); if (r.ok) await this.sentAll([x]); else if (r.why !== "refused") return r.why; else await this.db.put("outbox", { ...x.q, refused: r.message });
        }
      }
    }
    return null;
  }
  private async sentAll(items: { q: Queued; row: Any }[]) {
    const tx = this.db.transaction("outbox", "readwrite");
    for (const { q, row } of items) { const now = (await tx.store.get(q.key)) as Queued | undefined; if (now?.edited_at === row.edited_at) await tx.store.delete(q.key); }   // edited again meanwhile: keep it queued
    await tx.done;
  }
  private async pull(): Promise<"later" | "signin" | null> {
    const saved = ((await this.db.get("meta", "cursor")) as Cursor) ?? START; let cur: Cursor = saved === START ? START : { ...START, u: new Date(ms(saved.u) - 10000).toISOString() };   // look back a little for writes that were still landing
    for (;;) {
      const got = await this.remote!.pull(cur, PAGE); if (!got.ok) return got.why === "refused" ? "later" : got.why;
      const list = got.changes ?? []; if (!list.length) return null;
      const last = list[list.length - 1], touched = new Set<Table>(), known = [...new Set(list.map(c => c.t))].filter(t => TABLES.includes(t)), tx = this.db.transaction([...known, "outbox", "meta"], "readwrite");
      const mine = list.filter(c => TABLES.includes(c.t)), qs = await Promise.all(mine.map(c => tx.objectStore("outbox").get(`${c.t}:${c.r.id}`))), olds = await Promise.all(mine.map(c => tx.objectStore(c.t).get(c.r.id))), writes: Promise<unknown>[] = [];
      for (const [i, c] of mine.entries()) {
        const key = `${c.t}:${c.r.id}`, q = qs[i] as Queued | undefined, old = olds[i] as Any | undefined;
        if (q && (c.t === "journal_entries" || ms(q.edited_at) >= ms(c.r.edited_at))) continue;      // my waiting edit is newer, or the server must see both
        if (q) writes.push(tx.objectStore("outbox").delete(key));
        if (old && old.updated_at === c.r.updated_at) continue; writes.push(tx.objectStore(c.t).put(c.r)); touched.add(c.t);
      }
      await Promise.all(writes);
      cur = { u: last.u, t: last.t, id: last.id }; await tx.objectStore("meta").put(cur, "cursor"); await tx.done; touched.forEach(t => this.tell(t));
      if (list.length < PAGE) return null;
    }
  }
}
