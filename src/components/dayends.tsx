"use client";
/* The two short routines: picking three things in the morning, and closing the day at night. Every step can be left empty. */
import { useMemo, useState } from "react";
import { saveUndo, setDay } from "@/lib/actions";
import { addDays, span, time } from "@/lib/day";
import type { Entry, New, Row, Tracker } from "@/lib/schema";
import { realNow, useProfile, useRows, useSession } from "@/lib/session";
import { taskDay, taskGroups, toggleTask } from "@/lib/tasks";
import { adds, dueToday, group } from "@/lib/trackers";
import { near } from "./add";
import { useToday } from "./board";
import { closeId } from "./closing";
import { number, Text } from "./form";
import { HowMuch, unitLabel } from "./howmuch";
import { Check } from "./icons";
import { Moods } from "@/widgets/evening";
import { useToast } from "./ui";
export function MorningForm({ onDone }: { onDone: () => void }) {
  const t = useToday(), { store } = useSession(), { profile, save } = useProfile(), tasks = useRows("tasks") ?? [], say = useToast(), g = useMemo(() => taskGroups(tasks, t.day), [tasks, t.day]), [picked, pick] = useState<string[]>(t.three.map(x => x.id)), [text, type] = useState(""), locked = t.three.filter(x => x.done_day).map(x => x.id);
  const soon = addDays(t.day, 3), list = [...t.three, ...[...g.today, ...g.earlier, ...g.later.filter(x => taskDay(x)! <= soon), ...g.someday].filter(x => !t.three.some(y => y.id === x.id))].slice(0, 12), full = picked.length >= 3;
  const add = async (e: React.FormEvent) => { e.preventDefault(); const title = text.trim(); if (!title || full) return; type(""); const [r] = await store.save("tasks", { title, day: t.day, position: Math.max(0, ...tasks.map(x => x.position)) + 1 }); pick([...picked, r.id]); };
  const done = async () => { const rows: New<"tasks">[] = [...t.three.filter(x => !picked.includes(x.id)).map(x => ({ id: x.id, top_day: null })), ...picked.map((id, i) => ({ id, top_day: t.day, position: i }))]; if (rows.length) await store.save("tasks", ...rows); await save({ settings: { ...profile.settings, opened: t.day } }); onDone(); say(picked.length ? "Your day is set." : "Left open for today."); };
  const events = t.events.filter(e => !e.all_day && e.end_min > t.min);
  return <div className="gap">{events.length > 0 ? <p className="num">{events.length === 1 ? "One thing" : `${events.length} things`} on the calendar{events[0].start_min > t.min ? <>, starting with <b>{events[0].title}</b> at {time(events[0].start_min)}.</> : <>. <b>{events[0].title}</b> is on now.</>}</p> : <p>Nothing on the calendar. The day is yours.</p>}
    <div><p className="lab" role="status">{picked.length} of 3 picked</p>{list.length > 0 && <ul className="rows">{list.map(x => { const on = picked.includes(x.id); return <li key={x.id}><button className="rowt" role="checkbox" data-area={x.area} aria-checked={on} disabled={(!on && full) || locked.includes(x.id)} onClick={() => pick(on ? picked.filter(i => i !== x.id) : [...picked, x.id])}><span className="box"><Check /></span><span><span className="pickname">{x.title}</span><span className="soft twhen num">{[x.due_day ? `due ${near(x.due_day, t.day)}` : "", x.estimate_min ? span(x.estimate_min) : ""].filter(Boolean).join(", ")}</span></span></button></li>; })}</ul>}</div>
    {!full && <form className="addrow" onSubmit={add}><label className="sr" htmlFor="add-morning">Something else</label><input id="add-morning" className="input" value={text} onChange={e => type(e.target.value)} placeholder={list.length ? "Something else" : "What would make today a good day?"} maxLength={200} autoComplete="off" /><button className="btn solid" disabled={!text.trim()}>Add</button></form>}
    <button className="btn act" onClick={done}>{picked.length ? "Start the day" : "Leave it open"}</button></div>;
}
/** What gets asked at the end of the day: every amount that is due today, and anything noted down about every day. */
export const asked = (t: Tracker, days: Map<string, Entry[]>, day: string, first: number) => !t.hidden && adds(t) && (t.direction === "record" ? t.schedule.type === "daily" : t.direction === "at_least" && dueToday(t, days, day, first));
type Fate = "tomorrow" | "someday" | "done";
export function EveningForm({ onSeal }: { onSeal: () => void }) {
  const t = useToday(), { store } = useSession(), tasks = useRows("tasks") ?? [], row = t.closes.find(c => c.day === t.day), [thanks, write] = useState(row?.gratitude ?? ""), [left] = useState(() => tasks.filter(x => !x.done_day && !x.parent_id && (x.top_day === t.day || (taskDay(x) ?? "9") <= t.day))), [fate, choose] = useState<Record<string, Fate>>(() => Object.fromEntries(left.map(x => [x.id, "tomorrow"]))), [busy, wait] = useState(false), [error, fail] = useState("");
  const [sums] = useState(() => [...t.trackers].sort((a, b) => a.position - b.position).map(x => ({ x, days: group(t.entries.filter(e => e.tracker_id === x.id)) as Map<string, Entry[]> })).filter(({ x, days }) => asked(x, days, t.day, t.profile.week_start)).map(({ x, days }) => { const v = (days.get(t.day) ?? []).reduce((a, e) => a + e.value, 0); return { x, was: v ? String(v) : "" }; })), [amounts, type] = useState<Record<string, string>>(() => Object.fromEntries(sums.map(s => [s.x.id, s.was])));
  const seal = async () => {
    const wrong = sums.find(s => amounts[s.x.id] && number(amounts[s.x.id]) == null); if (wrong) return fail(`Check the amount for ${wrong.x.name}.`); wait(true); for (const { x, was } of sums) { const v = amounts[x.id]; if (v !== "" && v !== was) await setDay(store, x, t.entries.filter(e => e.tracker_id === x.id && e.day === t.day), t.day, number(v)!, t.min); }
    const next = addDays(t.day, 1), at = realNow();
    for (const x of left as Row<"tasks">[]) { const f = fate[x.id]; if (f === "done") await toggleTask(store, x, t.day, t.min, at); else await store.save("tasks", { id: x.id, top_day: null, day: f === "tomorrow" ? next : null, start_min: null, ...(f === "someday" && x.due_day && x.due_day <= t.day ? { due_day: null, due_min: null } : {}) }); }
    await saveUndo(store, "day_closes", { id: closeId(t.day), day: t.day, gratitude: thanks.trim(), closed: false }); onSeal();
  };
  return <div className="gap"><Moods />
    {sums.length > 0 && <div className="dayamounts"><h3 className="lab">How much today</h3>{sums.map(({ x }) => <HowMuch key={x.id} t={x} label={`${x.name}${x.kind === "duration" ? "" : `, ${unitLabel(x).replace("How many ", "").toLowerCase()}`}`} value={amounts[x.id]} set={v => { type({ ...amounts, [x.id]: v }); fail(""); }} />)}{sums.some(s => s.x.kind === "duration") && <p className="soft small tight">The whole day in one number. Time from the timer is already in it.</p>}</div>}{error && <p role="alert">{error}</p>}
    <Text label="One good thing from today" value={thanks} set={write} placeholder="Small counts" />
    {left.length > 0 && <fieldset className="field"><legend>Not finished</legend><ul className="leftovers">{left.map(x => <li key={x.id}><p>{x.title}</p><div className="seggroup" role="group" aria-label={x.title}>{([["tomorrow", "Tomorrow"], ["someday", "No date"], ["done", "It is done"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={fate[x.id] === k} onClick={() => choose({ ...fate, [x.id]: k })}>{n}</button>)}</div></li>)}</ul></fieldset>}
    <button className="btn act" disabled={busy} onClick={seal}>Close the day</button></div>;
}
