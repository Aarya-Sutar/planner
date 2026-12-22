"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { dayName, time } from "@/lib/day";
import { saveUndo } from "@/lib/actions";
import { measure } from "@/lib/trackers";
import { taskGroups } from "@/lib/tasks";
import { useRows, useSession } from "@/lib/session";
import { useToday } from "./board";
import { closeId, useDayEnds } from "./closing";
import { useFocus } from "./focus";
import { RingSlot, useLiving } from "./living";
import { useToast } from "./ui";
import type { Next } from "@/lib/next";
import { WidgetGrid } from "@/widgets/grid";
const A = 360, B = 1500, at = (m: number) => Math.min(100, Math.max(0, ((m - A) / (B - A)) * 100));      // 6 am to 1 am

export function TodayPage() {
  const t = useToday(), { store } = useSession(), { stage } = useLiving(), start = useFocus(), { close, plan: open } = useDayEnds(), say = useToast(), tasks = useRows("tasks"), [skip, swap] = useState(0), room = useRef<HTMLElement>(null), n = t.next[skip % Math.max(1, t.next.length)], name = dayName(t.day), page = t.pages.find(p => p.slug === "today");
  useEffect(() => { document.title = `${page?.title ?? "Today"} | ${APP_NAME}`; }, [page?.title]);
  useLayoutEffect(() => { const e = room.current!, o = new ResizeObserver(() => { e.style.setProperty("--roomh", `${e.offsetHeight}px`); stage?.relayout(); }); o.observe(e); return () => o.disconnect(); }, [stage]);
  const plan = n && !t.closed ? { from: n.kind === "event" ? t.min : t.min, len: n.minutes } : null;
  const back = t.away >= 3 && !t.closed, morning = !back && !t.three.length && t.min < 720 && t.profile.settings.opened !== t.day, small = t.habits.filter(h => !measure(h.tracker, h.today).kept).sort((a, b) => (a.tracker.minutes ?? 15) - (b.tracker.minutes ?? 15))[0]?.tracker, old = back && tasks ? taskGroups(tasks, t.day).earlier : [];
  const clear = async () => say(`${old.length === 1 ? "1 task is" : `${old.length} tasks are`} waiting without a date.`, await saveUndo(store, "tasks", ...old.map(x => ({ id: x.id, day: null, start_min: null, due_day: null, due_min: null, top_day: null }))));
  return <><section ref={room} className="room today" data-room data-dock="80">
      <header className="head" data-depth=".9"><h1>{name.weekday} <span className="soft">{name.date}</span></h1><p className="soft num">{time(t.min)}</p>{t.due > 0 && <p className="soft num" role="status">{t.done} of {t.due} done</p>}</header>
      <div className="next" data-depth="0">
        {t.closed ? <><h2 className="wide">{name.weekday} is closed</h2><p className="soft">Tomorrow starts fresh.</p><div className="btns"><button className="btn ghost" onClick={() => store.save("day_closes", { id: closeId(t.day), closed: false })}>Open it again</button></div></>
          : back ? <><h2 className="wide">Good to see you</h2><p className="soft">{small ? `Start with one small thing. ${small.name}${small.tiny_label ? `, just ${small.tiny_label},` : ""} is enough for today.` : "Start with one small thing."}</p><div className="btns">{small && <button className="btn act" onClick={() => start({ kind: "tracker", id: small.id, title: small.name, area: small.area, minutes: 5, why: "" } as Next)}>Start 5 min</button>}{old.length > 0 && <button className="btn ghost" onClick={clear}>Clear the old tasks</button>}</div></>
          : morning ? <><h2 className="wide">What are today&apos;s three?</h2><p className="soft">{t.events.length ? `${t.events.length === 1 ? "One thing is" : `${t.events.length} things are`} already on the calendar. ` : ""}Pick up to three more that matter.</p><div className="btns"><button className="btn act" onClick={open}>Plan the day</button>{n && n.kind !== "event" && <button className="btn ghost" onClick={() => start(n)}>Start {n.title}</button>}</div></>
          : n ? <><h2 className="wide">{n.title}</h2><p className="soft">{n.why}</p><div className="btns">{n.kind !== "event" && <button className="btn act" onClick={() => start(n)}>Start {n.minutes} min</button>}{t.next.length > 1 && <button className="btn ghost" onClick={() => swap(skip + 1)}>Something else</button>}</div></>
          : <><h2 className="wide">{t.due ? "That is everything for today" : "Nothing planned yet"}</h2><p className="soft">{t.due ? "The rest of the day is yours." : "Add one thing that would make today a good day."}</p>{t.due > 0 && <div className="btns"><button className="btn act" onClick={close}>Close the day</button></div>}</>}
      </div>
      <RingSlot hours acts={t.acts} history={t.history} label={`Today's ring. ${t.acts.length ? t.acts.length + " things laid down so far" : "Nothing laid down yet"}, on top of ${t.history.length} earlier days.`} />
      <Ruler plan={plan} />
    </section>
    {page ? <WidgetGrid pageId={page.id} /> : null}</>;
}
/** The day as a ruler: what is fixed above the line, what got done on it, the next thing dashed in coral, and now. */
function Ruler({ plan }: { plan: { from: number; len: number } | null }) {
  const t = useToday(), ref = useRef<HTMLDivElement>(null), [w, set] = useState(900), ends = [-1, -1], fixed = [...t.events.filter(e => !e.all_day), ...t.planned.filter(x => !x.done_day).map(x => ({ id: x.id, title: x.title, start_min: x.start_min!, end_min: x.start_min! + (x.estimate_min ?? 30) }))].sort((a, b) => a.start_min - b.start_min);
  useEffect(() => { const o = new ResizeObserver(([e]) => set(e.contentRect.width)); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return <div className="ruler num" data-depth=".5">
    <div ref={ref} className="rail" aria-hidden="true">
      {fixed.map((e, i) => { const x = at(e.start_min), up = i % 2, wide = ((e.title.length + 1 + time(e.start_min).length) * 8.2 * 100) / w, fits = x > ends[up] && x + wide < 103; if (fits) ends[up] = x + wide + 1; return <div key={e.id} className={`block ${up ? "up" : ""} ${e.end_min <= t.min ? "past" : ""}`} style={{ left: `${x}%`, width: `${Math.max(0.6, at(e.end_min) - x)}%` }}>{fits && <span><b>{e.title}</b> {time(e.start_min)}</span>}</div>; })}
      {plan && <div className="plan" style={{ left: `${at(plan.from)}%`, width: `${Math.max(0.8, at(plan.from + plan.len) - at(plan.from))}%` }} />}
      {t.acts.map(a => <i key={a.key} className="did" style={{ left: `${at(a.start)}%`, width: `${Math.max(0.5, at(a.end) - at(a.start))}%` }} />)}
      <div className="nowmark" style={{ left: `${at(t.min)}%` }} />
    </div>
    <div className="hours" aria-hidden="true">{[540, 720, 900, 1080, 1260].map(m => <span key={m} style={{ left: `${at(m)}%` }}>{m === 720 ? "noon" : time(m)}</span>)}</div>
    <ol className="sr" aria-label="On the calendar today">{t.events.filter(e => e.all_day).map(e => <li key={e.id}>{e.title}, all day</li>)}{fixed.map(e => <li key={e.id}>{e.title}, {time(e.start_min)} to {time(e.end_min)}</li>)}</ol></div>;
}
