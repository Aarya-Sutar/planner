"use client";
import "./areas.css";
import { useMemo, useState } from "react";
import { PATTERNS } from "@/lib/breathe";
import { addDays, dayName, span, time, weekday, weekStart } from "@/lib/day";
import type { AreaName } from "@/lib/schema";
import { useRows, useSession } from "@/lib/session";
import { taskGroups } from "@/lib/tasks";
import { near } from "@/components/add";
import { useToday } from "@/components/board";
import { Columns, Shares } from "@/components/charts";
import { useFocus } from "@/components/focus";
import { number, Pick, Seg, Text } from "@/components/form";
import { Icon } from "@/components/icons";
import { PageHead } from "@/components/pagehead";
import { SoundPick } from "@/components/sound";
import { Head, Tile } from "@/components/tile";
import { useToast } from "@/components/ui";
import { TrackerFace } from "@/widgets/tracker";
type Len = "25" | "50" | "own" | "open";
export function FocusPage() {
  const t = useToday(), { store } = useSession(), start = useFocus(), say = useToast(), sessions = useRows("focus_sessions"), tasks = useRows("tasks"), [len, setLen] = useState<Len>("25"), [own, setOwn] = useState("40"), [text, type] = useState(""), [link, setLink] = useState(""), [error, fail] = useState(""), [mins, setMins] = useState("5"), [all, more] = useState(false);
  const g = useMemo(() => taskGroups(tasks ?? [], t.day), [tasks, t.day]), open = [...g.today, ...g.earlier, ...g.someday, ...g.later].slice(0, 30), subjects = t.trackers.filter(x => !x.hidden && x.kind === "duration" && x.direction === "at_least"), books = t.books.filter(b => b.status === "now");
  const what = (): { title: string; area: AreaName; taskId?: string; trackerId?: string; readingId?: string } => { const [k, id] = link.split(":"), x = open.find(q => q.id === id), s = subjects.find(q => q.id === id), b = books.find(q => q.id === id), own = text.trim(); return k === "task" && x ? { title: own || x.title, area: x.area, taskId: x.id } : k === "habit" && s ? { title: own || s.name, area: s.area, trackerId: s.id } : k === "book" && b ? { title: own || b.title, area: "reading", readingId: b.id } : { title: own || "Focus", area: "focus" }; };
  const go = (e: React.FormEvent) => { e.preventDefault(); const m = len === "own" ? number(own) : Number(len); if (len === "own" && (!m || m > 600)) return fail("Type the minutes, up to 600."); fail(""); start({ ...what(), minutes: len === "open" ? null : m, brk: len === "25" ? 5 : len === "50" ? 10 : 0 }); };
  const work = (sessions ?? []).filter(s => s.kind !== "breathe"), from = weekStart(t.day, t.profile.week_start), week = Array.from({ length: 7 }, (_, i) => addDays(from, i)), on = (d: string) => Math.round(work.filter(s => s.day === d).reduce((a, s) => a + s.seconds, 0) / 60), total = week.reduce((a, d) => a + on(d), 0), before = Array.from({ length: 7 }, (_, i) => on(addDays(from, i - 7))).reduce((a, b) => a + b, 0), month = addDays(t.day, -29), by = new Map<string, number>(); for (const s of work) if (s.day >= month) by.set(s.label || "Focus", (by.get(s.label || "Focus") ?? 0) + s.seconds / 60);
  const rows = [...by].sort((a, b) => b[1] - a[1]), shares = rows.slice(0, 5).map(([name, v]) => ({ name, v })), rest = rows.slice(5).reduce((a, [, v]) => a + v, 0), recent = [...(sessions ?? [])].filter(s => s.day <= t.day).sort((a, b) => b.started_at.localeCompare(a.started_at)), faces = subjects.filter(x => x.area === "focus");
  return <><PageHead title="Focus" note={on(t.day) ? `${span(on(t.day))} so far today.` : "One thing at a time. The ring keeps the time."} />
    <div className="tiles"><Tile w={7} className="slabtile starttile"><form className="gap" onSubmit={go}><Text label="What will you work on?" value={text} set={type} placeholder={link ? what().title : "One line, in your own words"} maxLength={120} />
        <Pick label="Count it toward" value={link} set={setLink} options={[["", "Nothing in particular"], ...open.map(x => [`task:${x.id}`, `Task: ${x.title}`] as const), ...subjects.map(x => [`habit:${x.id}`, `Habit: ${x.name}`] as const), ...books.map(x => [`book:${x.id}`, `Reading: ${x.title}`] as const)]} />
        <Seg<Len> label="How long" shown value={len} set={setLen} options={[["25", "25 min"], ["50", "50 min"], ["own", "My own"], ["open", "Open"]]} />{len === "own" && <Text label="Minutes" value={own} set={setOwn} inputMode="numeric" />}{error && <p role="alert">{error}</p>}
        <p className="soft small tight">{len === "25" ? "Then a 5 minute break." : len === "50" ? "Then a 10 minute break." : len === "open" ? "Counts up until you stop." : "No break after it."}</p><button className="btn act bigbtn">Start</button></form></Tile>
      <Tile w={5} depth={0.35} area="health" className="gap"><Head title="Breathe" /><Seg label="How long" value={mins} set={setMins} options={[["2", "2 min"], ["5", "5 min"], ["10", "10 min"], ["20", "20 min"]]} /><ul className="rows breathlist">{PATTERNS.map(p => <li key={p.key}><button className="plainrow" onClick={() => start({ title: p.key === "silent" ? "Sit quietly" : p.name, area: "health", minutes: Number(mins), kind: "breathe", pattern: p.key })}><span>{p.name}<span className="soft twhen">{p.about}</span></span><span className="startword">Start</span></button></li>)}</ul></Tile>
      <Tile w={7} depth={0.45} area="focus"><Head title="This week"><p className="soft num">{before ? `${span(before)} the week before` : ""}</p></Head>{sessions ? <><p className="wide big num">{span(total)}</p><Columns name="Focus by day this week" height={170} cols={week.map(d => ({ key: d, label: "MTWTFSS"[weekday(d) - 1], long: d === t.day ? "today" : dayName(d).weekday, v: [on(d)] }))} start={week.indexOf(t.day)} series={[{ name: "Focus", color: "var(--tone)" }]} show={span} /></> : <p className="soft">Opening your sessions</p>}</Tile>
      <Tile w={5} depth={0.5} area="focus"><Head title="Where it went"><p className="soft">30 days</p></Head>{shares.length ? <Shares rows={rest ? [...shares, { name: "Everything else", v: rest, color: "var(--line-strong)" }] : shares} show={v => span(Math.round(v))} /> : <p className="soft">Name a session and it shows up here.</p>}</Tile>
      {faces.map(x => <Tile key={x.id} w={faces.length > 1 ? 6 : 12} depth={0.55} className="shortface"><TrackerFace t={x} view="bars" /></Tile>)}
      <Tile w={7} depth={0.6}><Head title="Past sessions" />{recent.length ? <ul className="loglist num">{recent.slice(0, all ? 40 : 6).map(s => <li key={s.id} data-area={s.area}><b>{s.label || "Focus"}</b><span className="soft">{near(s.day, t.day)} at {time(s.start_min)}, {span(Math.round(s.seconds / 60))}</span><button className="iconbtn" aria-label={`Remove ${s.label}, ${near(s.day, t.day)}`} onClick={async () => say("Session removed.", await store.remove("focus_sessions", s.id))}><Icon name="bin" size={20} /></button></li>)}</ul> : <p className="soft">Sessions of a minute or more are kept here.</p>}{recent.length > 6 && <button className="textlink self" onClick={() => more(!all)}>{all ? "Show fewer" : "Show more"}</button>}</Tile>
      <Tile w={5} depth={0.65}><Head title="Sound" /><SoundPick /><p className="soft small topgap">Made on this device, so it works offline. It starts with your next session once you pick one.</p></Tile>
    </div></>;
}
