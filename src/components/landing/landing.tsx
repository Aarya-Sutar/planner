"use client";
import "./landing.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { site } from "@/content/site";
import { APP_NAME, hasBackend } from "@/lib/config";
import { applyDevice, isLocal, LS, ls } from "@/lib/device";
import { clockText, elapsed, finished, startTimer, type Timer } from "@/lib/timer";
import exam from "@/presets/exam-prep.json";
import simple from "@/presets/simple.json";
import student from "@/presets/student-builder.json";
import type { Act } from "@/living/stage";
import { Living, RingDrawing, useLiving } from "../living";
import { RingPlace, Travel, useTravel } from "./ring";
import { CLASSES, compare, DAYS, HABITS, lastDays, NOW, yearWith, type SampleHabit } from "./sample";
const go = (to: string) => location.assign(to), enter = (m: "demo" | "own") => { ls.set(LS.mode, m); go("/app/"); };

export function Landing() { useEffect(applyDevice, []); return <Living><Travel><Page /></Travel></Living>; }
/** Someone who already has a planner here goes straight back to it. Everyone else can start one or look at the sample. */
function Actions({ both = false }: { both?: boolean }) {
  const [has, set] = useState(""), a = site.actions; useEffect(() => { set(ls.get(LS.own) ? "own" : isLocal() || ls.get(LS.user) ? "in" : ""); }, []);
  return <div className="btns">{has ? <button className="btn act" onClick={() => (has === "own" && !ls.get(LS.user) ? enter("own") : go("/app/"))}>{a.open}</button> : hasBackend ? <Link className="btn act" href="/sign-up/">{a.main}</Link> : <button className="btn act" onClick={() => enter("own")}>{a.main}</button>}{both && has !== "in" && <button className="btn ghostly" onClick={() => enter("demo")}>{a.look}</button>}</div>;
}
type Scene = "" | "focus" | "closing" | "closed";
function Page() {
  const { stage } = useLiving(), { hold } = useTravel(), [done, tick] = useState<string[]>(["walk"]), [missed, miss] = useState<ReadonlySet<number>>(() => new Set([9])), [scene, play] = useState<Scene>(""), [closed, close] = useState(false), back = useRef<HTMLElement | null>(null);
  const acts = useMemo<Act[]>(() => [CLASSES, ...HABITS.filter(h => done.includes(h.key)).map(h => ({ key: h.key, start: h.start, end: h.end, area: h.area, size: 1 }))], [done]), year = useMemo(() => yearWith(missed), [missed]);
  useEffect(() => { stage?.setDay(acts, NOW, acts.length / (HABITS.length + 1), closed); }, [stage, acts, closed]); useEffect(() => { stage?.setHistory(year); }, [stage, year]);
  const tap = (h: SampleHabit, e: React.MouseEvent<HTMLElement>) => { const on = !done.includes(h.key); tick(on ? [...done, h.key] : done.filter(k => k !== h.key)); if (on) stage?.flyFrom(e.currentTarget, { key: h.key, start: h.start, end: h.end, area: h.area, size: 1 }); };
  const toggle = (i: number) => { const n = new Set(missed); if (!n.delete(i)) n.add(i); miss(n); };
  const begin = (s: Scene, e: React.MouseEvent<HTMLElement>) => { back.current = e.currentTarget; hold(true); play(s); }, end = () => { play(""); hold(false); requestAnimationFrame(() => back.current?.focus({ preventScroll: true })); };
  const seal = (e: React.MouseEvent<HTMLElement>) => { begin("closing", e); const over = () => { close(true); play("closed"); }; if (stage) stage.seal(over); else over(); };
  const ring = { acts, history: year };
  return <><div className="land" inert={scene !== ""}><a className="skip" href="#main">Skip to the page</a>
    <header className="bar" data-depth=".9"><div className="wrap"><Link className="brand wide" href="/">{APP_NAME}</Link><nav aria-label="Account">{hasBackend ? <Link className="textlink" href="/sign-in/">{site.actions.signIn}</Link> : <button className="textlink" onClick={() => enter("demo")}>See the sample</button>}</nav></div></header>
    <main id="main" tabIndex={-1}><Hero {...ring} done={done} tap={tap} /><Skip {...ring} missed={missed} toggle={toggle} /><Work {...ring} start={e => begin("focus", e)} /><Pages /><Yours /><Know /><Night {...ring} closed={closed} seal={seal} open={() => close(false)} />
      <section className="ask"><div className="wrap"><h2 className="wide">{site.ask.title}</h2><p className="lead">{site.ask.lead}</p><Actions /></div></section></main>
    <footer className="landfoot"><div className="wrap"><p className="brand wide">{APP_NAME}</p>{hasBackend && <Link className="textlink" href="/sign-in/">{site.actions.signIn}</Link>}</div></footer></div>
    {scene === "focus" && <FocusScene onEnd={end} />}{(scene === "closing" || scene === "closed") && <ClosedScene done={scene === "closed"} count={acts.length} onEnd={() => { stage?.leaveSeal(); end(); }} />}</>;
}
type Ring = { acts: Act[]; history: ReturnType<typeof yearWith> };
function Hero({ acts, history, done, tap }: Ring & { done: string[]; tap: (h: SampleHabit, e: React.MouseEvent<HTMLElement>) => void }) {
  const h = site.hero;
  return <section className="hero blue"><div className="wrap"><div className="say"><h1 className="wide">{h.title}</h1><p className="lead">{h.lead}</p><Actions both /></div>
    <RingPlace id="hero" hours acts={acts} history={history} label={`A sample day drawn as a tree ring, on top of a year of earlier days. ${acts.length} things laid down so far, each at the hour it was done.`} />
    <div className="trying"><h2>{h.try}</h2><p className="soft">{h.note} <span className="num" role="status">{done.length} of {HABITS.length} done.</span></p></div>
    <ul className="planks">{HABITS.map(x => { const on = done.includes(x.key), face = <div className="face"><div className="words"><p className="pname">{x.name}</p><p className="pgoal">{on ? "Done" : x.goal}</p></div><div className="grain">{x.bars.map((v, i) => <i key={i} data-s={v ? "kept" : "missed"} style={{ "--v": v } as React.CSSProperties} />)}</div></div>;
      return <li key={x.key} className="plank" data-area={x.area} style={{ "--level": on ? 1 : 0 } as React.CSSProperties}><div className="fillup" /><div className="layer" aria-hidden="true">{face}</div><div className="layer over" aria-hidden="true">{face}</div><button className="hit" role="checkbox" aria-checked={on} aria-label={`${x.name}, ${x.goal}`} onClick={e => tap(x, e)} /></li>; })}</ul></div></section>;
}
function Skip({ acts, history, missed, toggle }: Ring & { missed: ReadonlySet<number>; toggle: (i: number) => void }) {
  const c = compare(missed), s = site.skip, days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`, after = !missed.size ? `${c.streak} days in a row` : c.streak === 0 || c.streak < c.best ? `${days(c.streak)} in a row, best ${c.best}` : `${c.streak} days in a row, ${c.rests} rest ${c.rests === 1 ? "day" : "days"} used`;
  return <section className="cost"><div className="wrap"><div className="say"><h2 className="wide">{s.title}</h2><p className="lead">{s.lead}</p></div>
    <RingPlace id="skip" days={DAYS} acts={acts} history={history} label={`The last 14 days as rings. ${missed.size ? `${days(missed.size)} missed, drawn thin.` : "None missed."}`} />
    <ul className="fort">{lastDays.map((d, i) => { const off = missed.has(i); return <li key={d.day}><button role="checkbox" aria-checked={!off} aria-label={`${d.weekday} ${d.date}`} onClick={() => toggle(i)}><b>{d.weekday.slice(0, 3)}</b><span className="num">{Number(d.day.slice(8))}</span><i aria-hidden="true" /></button></li>; })}</ul>
    <dl className="versus num" aria-live="polite"><div><dt>{s.plain}</dt><dd><span className="fig">{c.plain}</span> <span>{c.plain === 1 ? "day" : "days"} in a row</span></dd></div><div className="us"><dt>{s.ours}</dt><dd><span className="fig wide">{c.steady}%</span> <span>steady</span><span className="also">{after}</span></dd></div></dl><p className="why">{s.why}</p></div></section>;
}
function Work({ acts, history, start }: Ring & { start: (e: React.MouseEvent<HTMLElement>) => void }) {
  const f = site.focus; return <section className="work blue" data-room><div className="wrap"><RingPlace id="focus" acts={acts} history={history} label="The ring, ready to become a timer." /><div className="say" data-depth=".3"><h2 className="wide">{f.title}</h2><p className="lead">{f.lead}</p><div className="btns"><button className="btn paper" onClick={start}>{f.action}</button></div></div></div></section>;
}
function Pages() {
  const p = site.pages, [at, set] = useState(0), now = p.list[at], [seen, see] = useState<number[]>([0]), pick = (i: number) => { set(i); see(s => (s.includes(i) ? s : [...s, i])); };
  return <section className="inside"><div className="wrap"><h2 className="wide">{p.title}</h2>
    <ul className="stack">{p.list.map((x, i) => <li key={x.slug} data-area={x.area || undefined}><button aria-pressed={i === at} onClick={() => pick(i)}><b className="wide">{x.name}</b><span className="sr">{x.line}</span></button></li>)}</ul>
    <figure>{seen.map(i => { const x = p.list[i]; return <picture key={x.slug} hidden={i !== at}><source media="(max-width:899px)" srcSet={`/shots/${x.slug}-phone.webp`} width={780} height={1040} /><img src={`/shots/${x.slug}-laptop.webp`} width={1440} height={960} loading="lazy" decoding="async" alt={`The ${x.name} page with sample data. ${x.line}`} /></picture>; })}<figcaption aria-hidden="true">{now.line}</figcaption></figure></div></section>;
}
const when = (s: { type: string; days?: number[]; n?: number }) => (s.type === "weekdays" ? s.days!.map(d => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d - 1]).join(", ") : s.type === "perWeek" ? `${s.n} times a week` : s.type === "week" ? "Counted by the week" : s.type === "any" ? "Any time" : "Every day");
const SETS = [student, exam, simple].map(p => ({ name: p.name, about: p.about, habits: p.trackers.map(t => ({ name: t.name, area: t.area, when: when(t.schedule) })) })).concat({ ...site.yours.blank, habits: [] });
function Yours() {
  const y = site.yours, [at, set] = useState(0), s = SETS[at];
  return <section className="yours"><div className="wrap"><div className="say"><h2 className="wide">{y.title}</h2><p className="lead">{y.lead}</p></div>
    <div className="sets" role="group" aria-label="Starting sets">{SETS.map((x, i) => <button key={x.name} aria-pressed={i === at} onClick={() => set(i)}>{x.name}</button>)}</div>
    <div className="setbody" aria-live="polite"><p className="about">{s.about}</p><ul>{s.habits.map(h => <li key={h.name} data-area={h.area}><b>{h.name}</b><span>{h.when}</span></li>)}{!s.habits.length && <li className="none"><b>Your first habit</b><span>You decide</span></li>}</ul></div><p className="after">{y.after}</p></div></section>;
}
const Know = () => <section className="know"><div className="wrap"><h2 className="wide">{site.know.title}</h2><dl>{site.know.list.map(x => <div key={x.q}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}</dl></div></section>;
function Night({ acts, history, closed, seal, open }: Ring & { closed: boolean; seal: (e: React.MouseEvent<HTMLElement>) => void; open: () => void }) {
  const n = site.night, [key, set] = useState("month"), s = n.spans.find(x => x.key === key)!;
  return <section className="night blue" data-room><div className="wrap"><div className="say" data-depth=".3"><h2 className="wide">{n.title}</h2><p className="lead">{n.lead}</p><div className="btns">{closed ? <button className="btn ghostly" onClick={open}>{n.reopen}</button> : <button className="btn paper" onClick={seal}>{n.action}</button>}</div></div>
    <div className="years"><RingPlace id="night" days={s.days} acts={acts} history={history} label={`${s.label}: ${s.says}`} /><div className="spans" data-depth=".5"><div className="seggroup" role="group" aria-label="How far back to look">{n.spans.map(x => <button key={x.key} aria-pressed={x.key === key} onClick={() => set(x.key)}>{x.label}</button>)}</div><p aria-live="polite">{s.says}</p></div></div></div></section>;
}
/** Nothing behind a full-screen moment may scroll or take a key. */
const useStill = (leave: () => void) => { const f = useRef(leave); f.current = leave; useEffect(() => { const no = (e: Event) => e.preventDefault(), key = (e: KeyboardEvent) => { if (e.key === "Escape") f.current(); else if ([" ", "PageDown", "PageUp", "Home", "End", "ArrowDown", "ArrowUp"].includes(e.key) && !(e.target as HTMLElement).closest?.("button")) e.preventDefault(); }; addEventListener("wheel", no, { passive: false }); addEventListener("touchmove", no, { passive: false }); addEventListener("keydown", key); return () => { removeEventListener("wheel", no); removeEventListener("touchmove", no); removeEventListener("keydown", key); }; }, []); };
function FocusScene({ onEnd }: { onEnd: () => void }) {
  const { stage, broken } = useLiving(), face = useRef<HTMLDivElement>(null), stop = useRef<HTMLButtonElement>(null), [timer] = useState<Timer>(() => startTimer(Date.now(), 25)), [now, tick] = useState(() => Date.now()), leave = () => { stage?.setFocus(null); onEnd(); }; useStill(leave);
  useEffect(() => { stop.current?.focus({ preventScroll: true }); const i = setInterval(() => tick(Date.now()), 250); return () => clearInterval(i); }, []);
  useEffect(() => { stage?.setFocus({ timer, area: "focus", from: NOW }); return stage?.onFrame(() => { const f = face.current; if (!f) return; const { x, y, R } = stage.spot; f.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.style.opacity = String(Math.max(0, stage.peel * 2 - 1)); f.style.setProperty("--r", `${R}px`); }); }, [stage, timer]);
  const over = finished(timer, now), left = timer.plannedMs! - elapsed(timer, now), shown = clockText(left);
  return <div className="scene on focus" role="dialog" aria-modal="true" aria-label={`Working on ${site.focus.task}`}><div ref={face} className="ftime num" role="timer" aria-label={`${Math.ceil(left / 60000)} minutes left`}>{broken && <div className="fdraw"><RingDrawing acts={[]} history={[]} share={1 - left / timer.plannedMs!} /></div>}<span className="digits" aria-hidden="true">{[...shown].map((c, i) => <i key={i} data-c={c}>{c}</i>)}</span></div>
    <div className="fbody"><h2 className="wide">{site.focus.task}</h2><p>{over ? "Time is up." : "The ring fills once round as you work."}</p><div className="fbtns"><button ref={stop} className="btn" onClick={leave}>Stop here</button></div></div></div>;
}
function ClosedScene({ done, count, onEnd }: { done: boolean; count: number; onEnd: () => void }) {
  const { stage } = useLiving(), btn = useRef<HTMLButtonElement>(null); useStill(() => (done ? onEnd() : stage?.skip())); useEffect(() => { if (done) btn.current?.focus({ preventScroll: true }); }, [done]);
  return <div className={`scene seal on ${done ? "shown" : ""}`} role="dialog" aria-modal="true" aria-label="The day is closed" onClick={() => { if (!done) stage?.skip(); }}>{done && <><h2 className="wide">Tuesday is closed</h2><p>{count === 1 ? "One thing" : `${count} things`} laid down. That makes a year and a day in this ring.</p><button ref={btn} className="btn act" onClick={onEnd}>Good night</button></>}</div>;
}
