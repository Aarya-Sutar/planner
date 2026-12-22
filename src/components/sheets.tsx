"use client";
import { useState } from "react";
import { saveUndo, undoAll } from "@/lib/actions";
import { time, weekday, type Day } from "@/lib/day";
import { changeFollowing, changeOne, dropFollowing, dropOne, parseRule, repeatWords, ruleText } from "@/lib/repeat";
import type { AreaName, New, Row, Tracker } from "@/lib/schema";
import { realNow, useRows, useSession } from "@/lib/session";
import { byPlace, toggleTask } from "@/lib/tasks";
import { Finder } from "./add";
import { useToday } from "./board";
import { Builder } from "./builder";
import type { Target } from "./editor";
import { AREAS, Area, DayPick, Field, fromTime, number, Pick, Seg, Text, Toggle, toTime } from "./form";
import { Check, Icon } from "./icons";
import { LogForm } from "./log";
import { PageForm } from "./pageform";
import { Sheet, useToast } from "./ui";
export default function Sheets({ target: x, n, open, onClose }: { target: Target; n: number; open: boolean; onClose: () => void }) {
  if (x.t === "add") return <Sheet open={open} onClose={onClose} title="Add or find" bare className="finder"><Finder key={n} text={x.text} onClose={onClose} /></Sheet>;
  const title = x.t === "task" ? (x.row ? "Task" : "New task") : x.t === "event" ? (x.row ? "Event" : "New event") : x.t === "log" ? x.row.name : x.t === "page" ? (x.row ? x.row.title : "New page") : x.row ? x.row.name : "Something to track";
  return <Sheet open={open} onClose={onClose} title={title}>{x.t === "task" ? <TaskForm key={n} row={x.row} draft={x.draft} done={onClose} /> : x.t === "event" ? <EventForm key={n} row={x.row} on={x.day} draft={x.draft} done={onClose} /> : x.t === "log" ? <LogForm key={n} row={x.row} done={onClose} /> : x.t === "page" ? <PageForm key={n} row={x.row} done={onClose} /> : <Builder key={n} row={x.row} draft={x.draft} done={onClose} />}</Sheet>;
}
type Rep = "" | "DAILY" | "WEEKDAYS" | "WEEKLY" | "2WEEKLY" | "MONTHLY" | "YEARLY";
/** Turns a rule into a plain choice and back. */
function Repeat({ value, set, day }: { value: string; set: (v: string) => void; day: Day }) {
  const r = parseRule(value), kind: Rep = !r ? "" : r.freq === "WEEKLY" ? (r.interval === 2 ? "2WEEKLY" : r.interval === 1 && r.days.join() === "1,2,3,4,5" ? "WEEKDAYS" : "WEEKLY") : r.freq, tail = r ? { until: r.until, count: r.count } : {};
  const pick = (k: Rep) => set(!k ? "" : k === "WEEKDAYS" ? ruleText({ freq: "WEEKLY", days: [1, 2, 3, 4, 5], ...tail }) : k === "WEEKLY" || k === "2WEEKLY" ? ruleText({ freq: "WEEKLY", interval: k === "2WEEKLY" ? 2 : 1, days: [weekday(day)], ...tail }) : ruleText({ freq: k, ...tail }));
  return <><Pick<Rep> label="Repeat" value={kind} set={pick} options={[["", "Does not repeat"], ["DAILY", "Every day"], ["WEEKDAYS", "Every weekday"], ["WEEKLY", "Every week"], ["2WEEKLY", "Every two weeks"], ["MONTHLY", "Every month"], ["YEARLY", "Every year"]]} hint={r && ((r.interval > 1 && kind !== "2WEEKLY") || r.count) ? repeatWords(value, day) : undefined} />
    {r && (kind === "WEEKLY" || kind === "2WEEKLY") && <DayPick value={r.days.length ? r.days : [weekday(day)]} set={d => d.length && set(ruleText({ ...r, days: d }))} />}
    {r && <Field label="Until" hint="Leave empty to keep going.">{id => <input id={id} type="date" className="input" min={day} value={r.until ?? ""} onChange={e => set(ruleText({ ...r, count: null, until: e.target.value || null }))} />}</Field>}</>;
}
function EventForm({ row, on, draft, done }: { row?: Row<"events">; on?: Day; draft?: New<"events">; done: () => void }) {
  const { store } = useSession(), t = useToday(), say = useToast(), from = { ...row, ...draft }, was = on ?? row?.day ?? from.day ?? t.day, ds = t.clock.dayStartMin, first = Math.min(1380, Math.ceil((t.min + 1) / 60) * 60);
  const [title, setTitle] = useState(from.title ?? ""), [area, setArea] = useState<AreaName>(from.area ?? "tasks"), [day, setDay] = useState(was), [a, setA] = useState(toTime(from.start_min ?? first)), [b, setB] = useState(toTime(from.end_min ?? (from.start_min ?? first) + 60)), [all, setAll] = useState(from.all_day ?? false), [repeat, setRepeat] = useState(from.repeat ?? ""), [notes, setNotes] = useState(from.notes ?? ""), [ask, setAsk] = useState<"" | "save" | "remove">(""), [error, fail] = useState("");
  const finish = async (undo: () => Promise<unknown>, text: string) => { done(); say(text, undo); };
  const patch = (): New<"events"> => { const s = all ? 0 : fromTime(a, ds)!, e = all ? 0 : fromTime(b, ds)!; return { title: title.trim(), area, day, start_min: s, end_min: all ? 0 : e <= s ? e + 1440 : e, all_day: all, repeat, notes }; };
  const save = async (scope?: "one" | "rest") => {
    if (!title.trim()) return fail("Give it a name."); if (!day || (!all && (!a || !b))) return fail("Pick a day and both times."); fail(""); const p = patch();
    if (row?.repeat && !scope) return setAsk("save");
    const same = row && p.repeat === row.repeat, rows = !row ? [p] : scope === "one" ? changeOne(row, was, p) : scope === "rest" ? changeFollowing(row, was, same ? { ...p, repeat: undefined } : p).map(q => (q.repeat === undefined ? { ...q, repeat: row.repeat } : q)) : [{ ...p, id: row.id }]; await finish(await saveUndo(store, "events", ...rows), row ? "Saved." : `${p.title} added.`);
  };
  const remove = async (scope?: "one" | "rest") => { if (row!.repeat && !scope) return setAsk("remove"); const rows = scope === "one" ? dropOne(row!, was) : scope === "rest" ? dropFollowing(row!, was) : null; await finish(rows ? await saveUndo(store, "events", ...rows) : await store.remove("events", row!.id), `${row!.title} removed.`); };
  if (ask) return <div className="gap"><p>{row!.title} repeats: {repeatWords(row!.repeat, row!.day).toLowerCase()}.</p><button className="btn solid" onClick={() => (ask === "save" ? save("one") : remove("one"))}>{ask === "save" ? "Change only this one" : "Remove only this one"}</button><button className="btn solid" onClick={() => (ask === "save" ? save("rest") : remove("rest"))}>{ask === "save" ? "Change this and all following" : "Remove this and all following"}</button><button className="btn plain" onClick={() => setAsk("")}>Go back</button></div>;
  return <form className="gap" onSubmit={e => { e.preventDefault(); void save(); }}><Text label="Name" value={title} set={setTitle} autoFocus={!row} aria-invalid={!!error && !title.trim()} />
    <Field label="Day">{id => <input id={id} type="date" className="input" value={day} onChange={e => setDay(e.target.value)} />}</Field><Toggle label="All day" on={all} set={setAll} />
    {!all && <div className="pair"><Field label="From">{id => <input id={id} type="time" className="input" value={a} onChange={e => { const len = (fromTime(b, ds) ?? 60) - (fromTime(a, ds) ?? 0), s = fromTime(e.target.value, ds); setA(e.target.value); if (s != null) setB(toTime(s + (len > 0 ? len : 60))); }} />}</Field><Field label="To">{id => <input id={id} type="time" className="input" value={b} onChange={e => setB(e.target.value)} />}</Field></div>}
    <Repeat value={repeat} set={setRepeat} day={day || was} /><Pick label="Area" value={area} set={setArea} options={AREAS} /><Area label="Notes" value={notes} set={setNotes} />{error && <p role="alert">{error}</p>}
    <div className="formend"><button className="btn act">{row ? "Save" : "Add it"}</button>{row && <button type="button" className="btn plain" onClick={() => remove()}>Remove</button>}</div></form>;
}
const LENGTHS: [string, string][] = [["", "Not sure"], ["5", "5 min"], ["10", "10 min"], ["15", "15 min"], ["25", "25 min"], ["30", "30 min"], ["45", "45 min"], ["50", "50 min"], ["60", "1 hour"], ["90", "1 h 30 min"], ["120", "2 hours"], ["180", "3 hours"]];
function TaskForm({ row, draft, done }: { row?: Row<"tasks">; draft?: New<"tasks">; done: () => void }) {
  const { store } = useSession(), t = useToday(), tasks = useRows("tasks") ?? [], say = useToast(), from = { ...row, ...draft }, ds = t.clock.dayStartMin, [title, setTitle] = useState(from.title ?? ""), [area, setArea] = useState<AreaName>(from.area ?? "tasks"), [day, setDay] = useState(from.day ?? ""), [at, setAt] = useState(toTime(from.start_min ?? null)), [due, setDue] = useState(from.due_day ?? ""), [by, setBy] = useState(toTime(from.due_min ?? null)), [len, setLen] = useState(from.estimate_min ? String(from.estimate_min) : ""), [top, setTop] = useState(from.top_day === t.day), [repeat, setRepeat] = useState(from.repeat ?? ""), [notes, setNotes] = useState(from.notes ?? ""), [sub, setSub] = useState(""), [fresh, setFresh] = useState<string[]>([]), [error, fail] = useState("");
  const subs = row ? tasks.filter(x => x.parent_id === row.id).sort(byPlace) : [], others = t.three.filter(x => x.id !== row?.id).length;
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!title.trim()) return fail("Give it a name."); const extra = [...fresh, ...(sub.trim() ? [sub.trim()] : [])];
    const p: New<"tasks"> = { title: title.trim(), area, day: day || null, start_min: day ? fromTime(at, ds) : null, due_day: due || null, due_min: due ? fromTime(by, ds) : null, estimate_min: len ? Number(len) : null, top_day: top ? t.day : row?.top_day === t.day ? null : (row?.top_day ?? null), repeat, notes };
    const id = row?.id ?? crypto.randomUUID(), undo = await saveUndo(store, "tasks", { position: Math.max(0, ...tasks.map(x => x.position)) + 1, ...(row ? { position: row.position } : {}), ...p, id }, ...extra.map((s, i): New<"tasks"> => ({ title: s, parent_id: id, area, position: subs.length + i }))); done(); say(row ? "Saved." : `${p.title} added.`, undo);
  };
  const addSub = () => { if (sub.trim()) { setFresh([...fresh, sub.trim()]); setSub(""); } }, lens = len && !LENGTHS.some(([v]) => v === len) ? [...LENGTHS, [len, `${len} min`] as [string, string]] : LENGTHS;
  return <form className="gap" onSubmit={save}><Text label="Name" value={title} set={setTitle} autoFocus={!row} aria-invalid={!!error} />{error && <p role="alert">{error}</p>}
    {(!top || others < 3 || row?.top_day === t.day) && <Toggle label="One of today's three" on={top} set={setTop} hint={others >= 3 && !top ? "Today already has three. One will have to wait." : undefined} />}
    <div className="pair"><Field label="Do it on">{id => <input id={id} type="date" className="input" value={day} onChange={e => setDay(e.target.value)} />}</Field><Field label="At">{id => <input id={id} type="time" className="input" value={at} disabled={!day} onChange={e => setAt(e.target.value)} />}</Field></div>
    <div className="pair"><Field label="Due on">{id => <input id={id} type="date" className="input" value={due} onChange={e => setDue(e.target.value)} />}</Field><Field label="By">{id => <input id={id} type="time" className="input" value={by} disabled={!due} onChange={e => setBy(e.target.value)} />}</Field></div>
    <Pick label="How long it takes" value={len} set={setLen} options={lens} />
    <fieldset className="field"><legend>Smaller steps</legend>{subs.length > 0 && <ul className="rows">{subs.map(s => <li key={s.id} className="withbin"><button type="button" className="rowt" role="checkbox" aria-checked={!!s.done_day} data-area={area} onClick={() => toggleTask(store, s, t.day, t.min, realNow())}><span className="box"><Check /></span><span className="tname">{s.title}</span></button><button type="button" className="iconbtn" aria-label={`Remove ${s.title}`} onClick={async () => say(`${s.title} removed.`, await store.remove("tasks", s.id))}><Icon name="bin" /></button></li>)}</ul>}
      {fresh.map((s, i) => <p key={i} className="withbin"><span>{s}</span><button type="button" className="iconbtn" aria-label={`Remove ${s}`} onClick={() => setFresh(fresh.filter((_, k) => k !== i))}><Icon name="bin" /></button></p>)}
      <div className="addrow"><input className="input" aria-label="Add a step" placeholder="Add a step" value={sub} maxLength={200} onChange={e => setSub(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSub(); } }} /><button type="button" className="btn solid" disabled={!sub.trim()} onClick={addSub}>Add</button></div></fieldset>
    <Repeat value={repeat} set={setRepeat} day={day || due || t.day} /><Pick label="Area" value={area} set={setArea} options={AREAS} /><Area label="Notes" value={notes} set={setNotes} />
    <div className="formend"><button className="btn act">{row ? "Save" : "Add it"}</button>{row && <button type="button" className="btn plain" onClick={async () => { const undo = await store.remove("tasks", row.id, ...subs.map(s => s.id)); done(); say(`${row.title} removed.`, undo); }}>Remove</button>}</div></form>;
}
export const timeRange = (a: number, b: number) => `${time(a)} to ${time(b)}`;
