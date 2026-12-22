"use client";
/* The smaller tiles from the gallery. They load only on a page that has one. */
import "@/areas/areas.css";
import Link from "next/link";
import { lazy, Suspense, useState } from "react";
import { useToday } from "@/components/board";
import { useFocus } from "@/components/focus";
import { useMoney } from "@/components/money";
import { Sheet } from "@/components/ui";
import { near, span, time } from "@/lib/day";
import { jarTotal } from "@/lib/money";
import type { Row } from "@/lib/schema";
import { useRows } from "@/lib/session";
const MoveForm = lazy(() => import("@/areas/money").then(m => ({ default: m.MoveForm }))), JarForm = lazy(() => import("@/areas/money").then(m => ({ default: m.JarForm })));
export function FocusStart() {
  const t = useToday(), start = useFocus(), rows = useRows("focus_sessions") ?? [], done = rows.filter(s => s.day === t.day && s.kind !== "breathe").reduce((a, s) => a + s.seconds, 0) / 60, [len, set] = useState(25);
  return <><div className="tilehead"><h2>Focus</h2><p className="soft num">{done >= 1 ? `${span(Math.round(done))} today` : "None yet today"}</p></div><div className="seggroup push fill3" role="group" aria-label="How long">{[15, 25, 50].map(m => <button key={m} type="button" className="num" aria-pressed={m === len} onClick={() => set(m)}>{m} min</button>)}</div><button className="btn solid topgap" onClick={() => start({ title: "Focus", area: "focus", minutes: len })}>Start {len} min</button></>;
}
export function Agenda() {
  const t = useToday(), list = [...t.events.filter(e => !e.all_day).map(e => ({ id: e.id, title: e.title, from: e.start_min, to: e.end_min, area: e.area })), ...t.planned.filter(x => !x.done_day).map(x => ({ id: x.id, title: x.title, from: x.start_min!, to: x.start_min! + (x.estimate_min ?? 30), area: x.area }))].filter(x => x.to > t.min).sort((a, b) => a.from - b.from);
  return <><div className="tilehead"><h2>Coming up</h2><Link className="textlink tightlink" href="/app/calendar/" prefetch={false}>Calendar</Link></div>{list.length ? <ul className="agenda">{list.slice(0, 4).map(e => <li key={e.id} data-area={e.area}><i aria-hidden="true" /><span>{e.title}</span><span className="soft num">{e.from <= t.min ? `until ${time(e.to)}` : time(e.from)}</span></li>)}</ul> : <p className="soft push">Nothing else on the calendar today.</p>}{list.length > 4 && <p className="soft small topgap">{list.length - 4} more after that.</p>}</>;
}
export function Jars() {
  const { show, hidden } = useMoney(), jars = useRows("jars"), tx = useRows("transactions") ?? [], [open, set] = useState<{ jar: Row<"jars"> | null } | null>(null), list = [...(jars ?? [])].sort((a, b) => a.position - b.position);
  return <><h2>Put aside</h2>{list.length ? <ul className="jars num topgap">{list.slice(0, 4).map(j => { const has = jarTotal(j.id, tx), k = j.goal_paise ? Math.min(1, Math.max(0, has / j.goal_paise)) : 0; return <li key={j.id}><div className="billname"><b>{j.name}</b><span className="soft">{show(has)}{j.goal_paise && !hidden ? ` of ${show(j.goal_paise)}` : ""}</span></div><button className="btn solid" onClick={() => set({ jar: j })} aria-label={`Add to or take from ${j.name}`}>Move</button>{j.goal_paise ? <div className="track" aria-hidden="true"><i style={{ transform: `scaleX(${k})` }} /></div> : null}</li>; })}</ul> : jars && <><p className="soft push">A jar holds money for one thing, like a trip or a phone.</p><button className="btn solid self topgap" onClick={() => set({ jar: null })}>Make a jar</button></>}
    <Sheet open={!!open} onClose={() => set(null)} title={open?.jar?.name ?? "New jar"}>{open && <Suspense>{open.jar ? <MoveForm jar={open.jar} has={jarTotal(open.jar.id, tx)} done={() => set(null)} /> : <JarForm row={null} at={0} done={() => set(null)} />}</Suspense>}</Sheet></>;
}
export function Marks() {
  const { day } = useToday(), tests = useRows("tests"), scores = useRows("test_scores") ?? [], had = (tests ?? []).filter(x => x.day <= day && scores.some(s => s.test_id === x.id && s.out_of > 0)).sort((a, b) => b.day.localeCompare(a.day)), of = (id: string) => scores.filter(s => s.test_id === id && s.out_of > 0), share = (id: string) => { const l = of(id); return Math.round((l.reduce((a, s) => a + s.marks, 0) / l.reduce((a, s) => a + s.out_of, 0)) * 100); };
  if (!tests) return <h2>Latest marks</h2>; const x = had[0];
  return x ? <><div className="tilehead"><h2>{x.title}</h2><p className="soft num">{near(x.day, day)}</p></div><p className="wide big num push">{share(x.id)}%</p><p className="soft num segtext">{had[1] ? `${had[1].title} was ${share(had[1].id)}%.` : "The next one will have this to stand beside."}</p><ul className="shares num topgap">{of(x.id).sort((a, b) => a.subject.localeCompare(b.subject)).map(s => <li key={s.id} data-area="focus"><span>{s.subject}</span><b>{s.marks} of {s.out_of}</b><i><i style={{ background: "var(--tone)", transform: `scaleX(${Math.min(1, s.marks / s.out_of)})` }} /></i></li>)}</ul></> : <><h2>Latest marks</h2><p className="soft push">Write down a test and its marks show here.</p><Link className="btn solid self topgap" href="/app/insights/" prefetch={false}>Add a test</Link></>;
}
