"use client";
import "./areas.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fillDay, saveUndo, setDay, undoAll } from "@/lib/actions";
import { habitBoard, type Habit } from "@/lib/board";
import { addDays, dayName, daysInMonth, monthStart, weekday, weekStart, type Day } from "@/lib/day";
import { stableId } from "@/lib/id";
import { linked } from "@/lib/links";
import type { Entry } from "@/lib/schema";
import { useSession } from "@/lib/session";
import { shade, shadesOf, stepped } from "@/lib/shade";
import { adds, byWeek, hours, measure, scheduledOn, toneOf } from "@/lib/trackers";
import { useToday } from "@/components/board";
import { monthName, short } from "@/components/charts";
import { useEditor } from "@/components/editor";
import { Area, number, Seg } from "@/components/form";
import { HowMuch } from "@/components/howmuch";
import { Check, Icon } from "@/components/icons";
import { useLiving } from "@/components/living";
import { PageHead } from "@/components/pagehead";
import { Head, Tile, usePhone } from "@/components/tile";
import { Sheet, useToast } from "@/components/ui";
import { amount, TrackerFace } from "@/widgets/tracker";
import { DayCalendar } from "./daycal";
import { shareOf } from "./share";
type View = "week" | "month" | "year";
const sum = (e: Entry[]) => e.reduce((a, x) => a + x.value, 0), LETTER = "MTWTFSS";
/** A square can be filled with one tap when the goal belongs to a single day and is not hours, which nobody should claim by accident. */
const direct = (h: Habit) => h.tracker.direction === "at_least" && h.tracker.schedule.type !== "week" && !hours(h.tracker);

export function HabitsPage() {
  const t = useToday(), edit = useEditor(), phone = usePhone(), [view, setView] = useState<View>(phone ? "week" : "month"), [at, go] = useState(t.day), [open, show] = useState<{ day: Day; id?: string } | null>(null), ws = t.profile.week_start;
  const list = t.trackers.filter(x => !x.hidden && x.direction !== "record" && x.schedule.type !== "any"), habits = useMemo(() => habitBoard(list, t.entries, t.day, ws), [t.trackers, t.entries, t.day, ws]);      // eslint-disable-line react-hooks/exhaustive-deps
  const weight = linked("weight", t.trackers, t.profile), noted = t.trackers.filter(x => !x.hidden && (x.direction === "record" || x.schedule.type === "any") && x.id !== weight?.id), records = noted.filter(x => !adds(x)), sums = useMemo(() => habitBoard(noted.filter(adds), t.entries, t.day, ws), [t.trackers, t.entries, t.day, ws]), hidden = t.trackers.filter(x => x.hidden), alone = open?.id ? sums.filter(h => h.tracker.id === open.id) : [];      // eslint-disable-line react-hooks/exhaustive-deps
  const from = view === "week" ? addDays(at, -6) : view === "month" ? monthStart(at) : at.slice(0, 4) + "-01-01", n = view === "week" ? 7 : view === "month" ? daysInMonth(at) : 53, days = useMemo(() => Array.from({ length: n }, (_, i) => addDays(from, i)), [from, n]);
  const move = (d: number) => go(view === "week" ? (addDays(at, 7 * d) > t.day ? t.day : addDays(at, 7 * d)) : view === "month" ? monthStart(addDays(monthStart(at), d > 0 ? 32 : -1)) : `${Number(at.slice(0, 4)) + d}-${d < 0 ? "12-31" : "01-01"}`), last = view === "week" ? addDays(from, 6) : view === "month" ? addDays(from, n - 1) : at.slice(0, 4) + "-12-31", now = t.day >= from && t.day <= last;
  const name = view === "week" ? `${short(from)} to ${short(last)}` : view === "month" ? `${dayName(from).date.split(" ")[1]} ${from.slice(0, 4)}` : from.slice(0, 4);
  return <><PageHead title="Habits" note={habits.length ? `${t.streak > 1 ? `${t.streak} days in a row, and ` : ""}${Math.round(t.score * 100)}% steady overall.` : undefined}><div className="btns"><button className="btn act" onClick={() => edit({ t: "habit" })}><Icon name="plus" />Add a habit</button></div></PageHead>
    <div className="tiles">
      {habits.length ? <Tile className="gridtile">
        <div className="toolbar"><h2 className="period num" aria-live="polite">{name}</h2><div className="stepper"><button className="iconbtn" aria-label={`Previous ${view}`} onClick={() => move(-1)}><Icon name="left" /></button>{!now && <button className="btn plain" onClick={() => go(t.day)}>Today</button>}<button className="iconbtn" aria-label={`Next ${view}`} disabled={last >= t.day} onClick={() => move(1)}><Icon name="right" /></button></div><Seg<View> label="Show a" value={view} set={v => { setView(v); if (at > t.day) go(t.day); }} options={[["week", "Week"], ["month", "Month"], ["year", "Year"]]} /></div>
        {view === "year" ? <Year habits={habits} from={weekStart(from, ws)} year={from.slice(0, 4)} pick={d => { go(d); setView("month"); }} /> : <Grid key={view} habits={habits} days={days} view={view} open={(day, id) => show({ day, id })} />}
        {view !== "year" && <p className="soft small hintline">{!habits.some(direct) ? "Tap a square to write down how much." : view === "week" || !phone ? "Tap a square to fill it, or swipe across several." : "Tap a square to fill it. Hold and swipe to fill several."} Tap a date for amounts and notes.</p>}
      </Tile> : <Tile className="gap"><h2>No habits yet</h2><p className="soft">Start with one that takes less than five minutes, right after something you already do.</p><button className="btn solid self" onClick={() => edit({ t: "habit" })}>Add your first habit</button></Tile>}
      {habits.length + sums.length > 0 && <Tile><DayCalendar habits={habits} more={sums} open={(day, id) => show({ day, id })} /></Tile>}
      {records.map(r => <Tile key={r.id} w={records.length > 1 ? 6 : 12} area={toneOf(r)}><TrackerFace t={r} view="line" /><button className="textlink self" onClick={() => edit({ t: "habit", row: r })}>Edit {r.name}</button></Tile>)}
      {hidden.length > 0 && <Tile w={records.length % 2 ? 6 : 12}><Head title="Hidden" /><ul className="rows">{hidden.map(x => <li key={x.id}><button className="plainrow" onClick={() => edit({ t: "habit", row: x })}>{x.name}<span className="soft">Edit or show again</span></button></li>)}</ul></Tile>}
    </div>
    <Sheet open={!!open} onClose={() => show(null)} title={open ? (open.day === t.day ? "Today" : `${dayName(open.day).weekday} ${short(open.day)}`) : ""}>{open && <DaySheet key={open.day} day={open.day} first={open.id} habits={alone.length ? alone : habits} />}</Sheet></>;
}
/** The line above the squares. It shares their columns, so a dip sits right over the day that caused it. `goal` is a height from 0 to 1. */
function Line({ points, goal }: { points: (number | null)[]; goal?: number }) {
  const p = points.map((v, i) => (v == null ? null : [i + 0.5, 94 - v * 86] as const)).filter(x => !!x), d = p.length ? "M" + p.map(([x, y]) => `${x} ${y.toFixed(1)}`).join("L") : "M0 0", base = p.length ? `${d}L${p.at(-1)![0]} 100L${p[0][0]} 100Z` : "M0 0";
  return <svg className="gline" viewBox={`0 0 ${points.length} 100`} preserveAspectRatio="none" aria-hidden="true">{goal != null && <path className="goal" d={`M0 ${94 - goal * 86}H${points.length}`} vectorEffect="non-scaling-stroke" />}<path className="under" d={base} style={{ d: `path("${base}")` } as React.CSSProperties} /><path className="over" d={d} style={{ d: `path("${d}")` } as React.CSSProperties} vectorEffect="non-scaling-stroke" /></svg>;
}
interface Paint { on: boolean; cells: Map<string, HTMLElement>; live: boolean; x: number; y: number; el: HTMLElement; hold?: ReturnType<typeof setTimeout> }
function Grid({ habits, days, view, open }: { habits: Habit[]; days: Day[]; view: View; open: (d: Day, id?: string) => void }) {
  const t = useToday(), { store } = useSession(), { stage } = useLiving(), say = useToast(), edit = useEditor(), box = useRef<HTMLDivElement>(null), paint = useRef<Paint | null>(null), [over, hover] = useState<Day | null>(null), by = new Map(habits.map(h => [h.tracker.id, h]));
  const today = days.includes(t.day) ? t.day : null, read = over && over <= t.day ? over : (today ?? days[days.length - 1]), s = shareOf(habits, read), solo = habits.length === 1 && adds(habits[0].tracker) ? habits[0] : null, daily = solo && solo.tracker.schedule.type !== "week" ? (solo.tracker.goal ?? 0) : 0, of = (d: Day) => sum(solo!.days.get(d) ?? []), top = solo ? Math.max(daily, ...days.map(of)) || 1 : 1, points = days.map(d => { if (solo) return d > t.day || d < solo.tracker.started_on ? (of(d) ? of(d) / top : null) : of(d) || (d < t.day && scheduledOn(solo.tracker, d)) ? of(d) / top : null; const x = d <= t.day ? shareOf(habits, d) : null; return x ? x.done / x.due : null; });
  useLayoutEffect(() => { const b = box.current!, c = today && b.querySelector<HTMLElement>(`[data-head="${today}"]`); if (c) b.scrollLeft = c.offsetLeft - b.clientWidth + c.offsetWidth * 1.5; }, [today, view]);
  useEffect(() => { const b = box.current!, f = (e: TouchEvent) => { if (paint.current?.live && e.cancelable) e.preventDefault(); }; b.addEventListener("touchmove", f, { passive: false }); return () => b.removeEventListener("touchmove", f); }, []);
  const cellAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-c]") ?? null;
  const add = (el: HTMLElement | null) => { const p = paint.current, k = el?.dataset.c; if (!p || !el || !k || p.cells.has(k) || el.dataset.direct !== "1" || el.getAttribute("aria-disabled") === "true") return; if ((el.getAttribute("aria-selected") === "true") === p.on) return; p.cells.set(k, el); el.dataset.paint = p.on ? "on" : "off"; };
  const begin = (el: HTMLElement) => { const p = paint.current!; p.live = true; add(el); };
  const down = (e: React.PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-c]"); if (!el || e.button || el.dataset.direct !== "1" || el.getAttribute("aria-disabled") === "true") return;
    paint.current = { on: el.getAttribute("aria-selected") !== "true", cells: new Map(), live: false, x: e.clientX, y: e.clientY, el }; if (e.pointerType === "mouse") begin(el); else if (view === "month") paint.current.hold = setTimeout(() => { if (paint.current) { begin(el); navigator.vibrate?.(8); } }, 260);
  };
  const moved = (e: React.PointerEvent) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>("[data-c],[data-head]"), d = c?.dataset.head ?? c?.dataset.c?.split("|")[1]; if (e.pointerType === "mouse" && d && d !== over) hover(d);
    const p = paint.current; if (!p) return; const dx = Math.abs(e.clientX - p.x), dy = Math.abs(e.clientY - p.y); if (!p.live) { if (view === "week" && dx > 8 && dx > dy) begin(p.el); else if (dx > 10 || dy > 10) { clearTimeout(p.hold); paint.current = null; } return; } add(cellAt(e.clientX, e.clientY));
  };
  const drop = () => { const p = paint.current; if (!p) return; clearTimeout(p.hold); p.cells.forEach(el => delete el.dataset.paint); paint.current = null; };
  const commit = async (p: Paint) => {
    const cells = [...p.cells.keys()].map(k => { const [id, day] = k.split("|"), h = by.get(id)!; return { h, day, have: h.days.get(day) ?? [] }; }); if (!cells.length) return; const plural = cells.length > 1 ? `${cells.length} squares` : cells[0].h.tracker.name;
    if (p.on) { const rows = cells.flatMap(c => fillDay(c.h.tracker, c.have, c.day, c.day === t.day ? t.min : null)), undo = await saveUndo(store, "entries", ...rows), mine = cells.find(c => c.day === t.day); if (mine) { const r = rows.find(x => x.tracker_id === mine.h.tracker.id && x.day === t.day)!, el = p.cells.get(`${mine.h.tracker.id}|${t.day}`)!; stage?.flyFrom(el, { key: r.id, start: t.min - (r.minutes ?? 10), end: t.min, area: toneOf(mine.h.tracker), size: 1 }); } if (cells.length > 1) say(`${plural} filled.`, undo); }
    else say(`${plural} cleared.`, await store.remove("entries", ...cells.flatMap(c => c.have.filter(e => e.value > 0).map(e => e.id))));
    p.cells.forEach(el => delete el.dataset.paint);
  };
  const up = () => { const p = paint.current; if (!p) return; clearTimeout(p.hold); if (!p.live) begin(p.el); paint.current = null; void commit(p); };
  const key = (e: React.KeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-c]"); if (!el) return; const [id, day] = el.dataset.c!.split("|"), r = habits.findIndex(h => h.tracker.id === id), c = days.indexOf(day), to = (a: number, b: number) => { e.preventDefault(); const q = box.current!.querySelector<HTMLElement>(`[data-c="${habits[Math.max(0, Math.min(habits.length - 1, a))].tracker.id}|${days[Math.max(0, Math.min(days.length - 1, b))]}"]`); q?.focus(); q?.scrollIntoView({ block: "nearest", inline: "nearest" }); hover(q?.dataset.c?.split("|")[1] ?? null); };
    if (e.key === "ArrowRight") to(r, c + 1); else if (e.key === "ArrowLeft") to(r, c - 1); else if (e.key === "ArrowDown") to(r + 1, c); else if (e.key === "ArrowUp") to(r - 1, c); else if (e.key === "Home") to(r, 0); else if (e.key === "End") to(r, days.length - 1);
    else if ((e.key === " " || e.key === "Enter") && el.getAttribute("aria-disabled") !== "true") { e.preventDefault(); if (e.key === "Enter" || el.dataset.direct !== "1") open(day, id); else { paint.current = { on: el.getAttribute("aria-selected") !== "true", cells: new Map(), live: true, x: 0, y: 0, el }; add(el); up(); } }
  };
  const stop = today ?? days[0];
  return <div ref={box} className={`hgrid ${view}`} style={{ "--n": days.length } as React.CSSProperties} role="grid" aria-label="Habits by day. Arrow keys move, space fills a square, enter opens the day." onPointerDown={down} onPointerMove={moved} onPointerUp={up} onPointerCancel={drop} onPointerLeave={e => { hover(null); if (e.pointerType === "mouse" && paint.current) up(); }} onKeyDown={key}>
    <div className="gname gread num" role="presentation"><b className={`wide ${solo ? "amt" : ""}`}>{solo ? amount(solo.tracker, of(read)) : s ? `${Math.round((s.done / s.due) * 100)}%` : "0%"}</b><span className="soft">{solo ? `${read === t.day ? "Today" : short(read)}${daily ? `, goal ${amount(solo.tracker, daily)}` : ""}` : s ? `${s.done} of ${s.due}, ${read === t.day ? "today" : short(read)}` : "Nothing due"}</span></div><Line points={points} goal={daily ? daily / top : undefined} />
    <div role="row" className="grow"><div role="columnheader" className="gname gcorner"><span className="sr">Habit</span></div>{days.map(d => <div key={d} role="columnheader" className="gheadcell"><button data-head={d} className={`ghead num ${d === t.day ? "now" : ""} ${d === over ? "over" : ""}`} disabled={d > t.day} aria-label={`${dayName(d).weekday} ${short(d)}, amounts and notes`} onClick={() => open(d)}><span>{LETTER[weekday(d) - 1]}</span><b>{Number(d.slice(8))}</b></button></div>)}</div>
    {habits.map((h, r) => { const { tracker: x, standing: st } = h, state = new Map(st.slots.map(q => [q.day, q.state])), ok = direct(h), sh = stepped(x) ? shadesOf(x) : null; return <div key={x.id} role="row" className="grow" data-area={toneOf(x)}>
      <div role="rowheader" className="gname"><button onClick={() => edit({ t: "habit", row: x })} aria-label={`${x.name}, edit`}><span className="gtitle">{x.name}</span><span className="soft num">{x.direction === "at_most" ? x.goal_label : `${st.streak > 1 ? `${st.streak} ${byWeek(x) ? "weeks " : ""}in a row, ` : ""}${Math.round(st.score * 100)}%`}</span></button></div>
      {days.map(d => { const e = h.days.get(d) ?? [], m = measure(x, e), later = d > t.day, off = !byWeek(x) && !scheduledOn(x, d), most = x.direction === "at_most", v = sum(e), lv = later ? 0 : most ? (v ? Math.min(1, v / (x.goal || 1)) : 0) : x.schedule.type === "week" ? (v ? Math.max(0.2, Math.min(1, v / (x.goal || 1))) : 0) : m.tiny ? 0.5 : m.value, note = e.some(q => q.note), rest = state.get(d) === "rest" && !byWeek(x);
        return <div key={d} role="gridcell" tabIndex={r === 0 && d === stop ? 0 : -1} data-c={`${x.id}|${d}`} data-direct={ok ? "1" : "0"} className={`gcell ${off ? "off" : ""} ${later ? "later" : ""}`} aria-selected={!later && !most && (m.kept || (x.schedule.type === "week" && v > 0))} aria-disabled={later || undefined} aria-label={`${x.name}, ${short(d)}, ${later ? "not yet" : sh && v ? amount(x, v) : most || x.schedule.type === "week" ? amount(x, v) : m.tiny ? "small version" : m.kept ? "done" : m.value > 0 ? "part done" : rest ? "rest day" : off ? "not planned" : "not done"}${note ? ", has a note" : ""}`} onClick={() => { if (!ok && !later) open(d, x.id); }}><i className={rest ? "rest" : ""}><b style={{ "--v": sh && lv ? 1 : lv, ...(sh && lv ? { background: shade(sh, v) } : {}) } as React.CSSProperties} /></i>{most && v > 0 && <span className="num">{v}</span>}{note && <em />}</div>; })}</div>; })}
  </div>;
}
/** A year at a glance: one square a week, darker when more of that week was kept. */
function Year({ habits, from, year, pick }: { habits: Habit[]; from: Day; year: string; pick: (d: Day) => void }) {
  const t = useToday(), weeks = Array.from({ length: 53 }, (_, i) => addDays(from, i * 7)), months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}-01`), start = (d: Day) => weeks.filter(w => addDays(w, 6) < d).length + 2;
  const shares = weeks.map(w => { let a = 0, b = 0; for (let i = 0; i < 7; i++) { const d = addDays(w, i); if (d > t.day) break; const x = shareOf(habits, d); if (x) { a += x.done; b += x.due; } } return b ? a / b : null; });
  return <div className="hgrid year" style={{ "--n": 53 } as React.CSSProperties} role="group" aria-label={`${year}, one square a week`}><div className="gname gread" /><Line points={shares} /><div className="gname gcorner" />
    <div className="gmonths" style={{ gridColumn: "2 / -1" }}>{months.map(m => <button key={m} className="num" disabled={m > t.day} style={{ gridColumnStart: start(m) - 1 }} onClick={() => pick(m)} aria-label={`Open ${dayName(m).date.split(" ")[1]}`}>{monthName(m)}</button>)}</div>
    {habits.map(({ tracker: x, days, standing: st }) => { const cells = weeks.map(w => { let k = 0, n = 0, any = false; for (let i = 0; i < 7; i++) { const d = addDays(w, i), e = days.get(d); if (d > t.day) break; if (e?.length) any = true; if (byWeek(x) || scheduledOn(x, d)) { n++; if (measure(x, e ?? []).kept && (e?.length || x.direction !== "at_most")) k++; } } const need = x.schedule.type === "perWeek" ? x.schedule.n : x.schedule.type === "week" ? 1 : n; return addDays(w, 6) < x.started_on || w > t.day ? null : x.schedule.type === "week" ? (any ? 1 : 0) : need ? Math.min(1, k / need) : 0; }), had = cells.filter(c => c != null) as number[];
      return <div key={x.id} className="grow" data-area={toneOf(x)}><div className="gname"><span className="gtitle">{x.name}</span><span className="soft num">{Math.round(st.score * 100)}%, best {st.best}</span></div><div className="gyear" role="img" aria-label={`${x.name}: ${had.length ? Math.round((had.reduce((a, b) => a + b, 0) / had.length) * 100) : 0}% kept over ${had.length} weeks of ${year}`}>{cells.map((c, i) => <i key={i} className={c == null ? "none" : ""}><b style={{ opacity: c ? 0.25 + c * 0.75 : 0 }} /></i>)}</div></div>; })}</div>;
}
/** One day in full: amounts, the small version, and a note for each habit. */
function DaySheet({ day, first, habits }: { day: Day; first?: string; habits: Habit[] }) {
  const t = useToday(), { store } = useSession(), say = useToast(), [open, show] = useState(first ?? ""), list = habits.filter(h => byWeek(h.tracker) || scheduledOn(h.tracker, day) || h.days.get(day)?.length || h.tracker.id === first);
  const toggle = async (h: Habit) => { const have = h.days.get(day) ?? []; if (measure(h.tracker, have).kept && have.some(e => e.value > 0)) say(`${h.tracker.name} cleared.`, await store.remove("entries", ...have.filter(e => e.value > 0).map(e => e.id))); else await store.save("entries", ...fillDay(h.tracker, have, day, day === t.day ? t.min : null)); };
  if (!list.length) return <p className="soft">No habit had started yet on this day.</p>;
  return <ul className="rows">{list.map(h => { const x = h.tracker, have = h.days.get(day) ?? [], m = measure(x, have), v = sum(have), counted = adds(x); return <li key={x.id} data-area={toneOf(x)}><div className="withbin">
    {direct(h) ? <button className="rowt" role="checkbox" aria-checked={m.kept ? true : m.value > 0 ? "mixed" : false} onClick={() => toggle(h)}><span className="box"><Check /></span><span><span className="tname">{x.name}</span>{(v > 0 && counted) || m.tiny ? <span className="soft twhen num">{counted ? amount(x, v) : ""}{m.tiny ? `${counted ? ", s" : "S"}mall version` : ""}</span> : null}</span></button> : <p className="rowt" style={{ gridTemplateColumns: "1fr" }}><span><span className="tname">{x.name}</span><span className="soft twhen num">{amount(x, v)}</span></span></p>}
    <button className="iconbtn" aria-expanded={open === x.id} aria-label={`Amount and note for ${x.name}`} onClick={() => show(open === x.id ? "" : x.id)}><Icon name={open === x.id ? "up" : "down"} /></button></div>{open === x.id && <Detail key={v} h={h} day={day} />}</li>; })}</ul>;
}
function Detail({ h, day }: { h: Habit; day: Day }) {
  const t = useToday(), { store } = useSession(), say = useToast(), x = h.tracker, have = h.days.get(day) ?? [], real = have.filter(e => e.value > 0), noted = have.find(e => e.note), counted = adds(x) || x.direction === "at_most" || x.schedule.type === "week", [v, setV] = useState(real.length ? String(sum(have)) : ""), [note, setNote] = useState(noted?.note ?? ""), [error, fail] = useState(""), minute = day === t.day ? t.min : null, tiny = x.direction === "at_least" && x.schedule.type !== "week" && (x.tiny_goal != null || x.tiny_label);
  const write = async (value: number, small: boolean) => { const drop = await store.remove("entries", ...real.map(e => e.id)), base = { ...fillDay(x, [], day, minute)[0], value, tiny: small, minutes: x.kind === "duration" ? value : (x.minutes ?? 10) }; const add = value > 0 ? await saveUndo(store, "entries", base) : async () => {}; say("Saved.", undoAll(drop, add)); };
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (counted) { const n = v.trim() ? number(v) : 0; if (n == null) return fail("Type a number."); if (n !== sum(have)) say("Saved.", await setDay(store, x, have, day, n, minute)); } if (note !== (noted?.note ?? "")) { const undo = await saveUndo(store, "entries", noted ? { id: noted.id, note } : { id: stableId(x.id, day, "note"), tracker_id: x.id, day, value: 0, note, deleted_at: null }); say(note ? "Note saved." : "Note removed.", undo); } fail(""); };
  return <form className="gap detail" onSubmit={save}>{counted && <HowMuch t={x} value={v} set={setV} />}{error && <p role="alert">{error}</p>}
    {tiny && !h.days.get(day)?.some(e => e.tiny) && <button type="button" className="btn plain self" onClick={() => write(x.tiny_goal ?? 1, true)}>Only the small version{x.tiny_label ? `, ${x.tiny_label}` : ""}</button>}<Area label="Note" value={note} set={setNote} rows={2} /><button className="btn solid self">Save</button></form>;
}
