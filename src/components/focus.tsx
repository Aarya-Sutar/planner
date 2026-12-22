"use client";
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { tapEntry } from "@/lib/actions";
import { breathAt, PATTERNS } from "@/lib/breathe";
import { span, time, type Day } from "@/lib/day";
import { LS, ls } from "@/lib/device";
import { linked } from "@/lib/links";
import type { Next } from "@/lib/next";
import type { AreaName } from "@/lib/schema";
import { realNow, useSession } from "@/lib/session";
import { clockText, elapsed, finished, pause, resume, startTimer, type Timer } from "@/lib/timer";
import { useToday } from "./board";
import { RingDrawing, useLiving } from "./living";
import { useToast } from "./ui";
const Sound = lazy(() => import("./sound").then(m => ({ default: m.SoundPick })));
/** Anything the timer can run for. No minutes means it counts up until you stop. */
export interface Job { title: string; area: AreaName; minutes: number | null; kind?: "focus" | "breathe" | "break"; taskId?: string | null; trackerId?: string | null; readingId?: string | null; pattern?: string; brk?: number }
interface Live { who: string; timer: Timer; title: string; area: AreaName; from: number; day: Day; taskId: string | null; trackerId: string | null; readingId?: string | null; kind?: Job["kind"]; pattern?: string; brk?: number; again?: Job }
const Ctx = createContext<(n: Next | Job) => void>(() => {});
export const useFocus = () => useContext(Ctx);
const jobOf = (n: Next | Job): Job => ("why" in n ? { title: n.title, area: n.area, minutes: n.minutes, taskId: n.kind === "task" ? n.id : null, trackerId: n.kind === "tracker" ? n.id : null } : n);

/** The interface peels away and the ring becomes the timer. The session is kept on the device, so a refresh or a locked phone loses nothing. */
export function FocusProvider({ children }: { children: React.ReactNode }) {
  const { store } = useSession(), { stage, broken } = useLiving(), t = useToday(), say = useToast(), [live, set] = useState<Live | null>(null), [now, tick] = useState(0), [page, setPage] = useState(""), face = useRef<HTMLDivElement>(null), first = useRef<HTMLButtonElement>(null), back = useRef<HTMLElement | null>(null), restored = useRef(false), rung = useRef(false);
  const keep = useCallback((l: Live | null) => { ls.set(LS.focus, l ? JSON.stringify(l) : null); set(l); tick(Date.now()); }, []);
  useEffect(() => { if (!stage || restored.current) return; restored.current = true; const l = ls.json<Live>(LS.focus); if (l?.who === store.uid) { rung.current = finished(l.timer, Date.now()); keep(l); stage.setFocus({ timer: l.timer, area: l.area, from: l.from }, true); } }, [stage, store.uid, keep]);
  const start = useCallback((n: Next | Job, again?: Job) => {
    const j = jobOf(n); if (!document.querySelector(".scene.on")) back.current = document.activeElement as HTMLElement; rung.current = false; setPage("");
    const l: Live = { who: store.uid, timer: startTimer(Date.now(), j.minutes), title: j.title, area: j.area, from: t.min, day: t.day, taskId: j.taskId ?? null, trackerId: j.trackerId ?? null, readingId: j.readingId ?? null, kind: j.kind ?? "focus", pattern: j.pattern, brk: j.brk, again }; keep(l); stage?.setFocus({ timer: l.timer, area: l.area, from: l.from });
    if (ls.get(LS.sound)) void import("@/lib/sound").then(s => { const p = s.soundPrefs(); if (p.noise && !s.nowPlaying()) s.play(p.noise); if (p.bell && l.kind === "breathe") s.bell(); });
  }, [store.uid, t.min, t.day, stage, keep]);
  const change = (timer: Timer) => { const l = { ...live!, timer }; keep(l); stage?.setFocus({ timer, area: l.area, from: l.from }); };
  /** Writes down what was done. `done` also ticks the task or habit it was for. */
  const record = async (l: Live, done: boolean) => {
    const ms = elapsed(l.timer, Date.now()), min = Math.max(1, Math.round(ms / 60000)), at = realNow(), text = done ? `${l.title} is done.` : ms >= 60000 ? `${span(min)} saved.` : "Stopped. Nothing was saved."; if (l.kind === "break") return "";
    if (ms >= 60000) await store.save("focus_sessions", { day: l.day, label: l.title, kind: l.kind ?? "focus", area: l.area, task_id: l.taskId, tracker_id: l.trackerId, reading_item_id: l.readingId ?? null, started_at: new Date(at.getTime() - (Date.now() - l.timer.startedAt)).toISOString(), ended_at: at.toISOString(), start_min: l.from, seconds: Math.round(ms / 1000), planned_min: l.timer.plannedMs ? Math.round(l.timer.plannedMs / 60000) : null });
    const tr = t.trackers.find(x => x.id === l.trackerId), today = t.entries.filter(e => e.tracker_id === l.trackerId && e.day === l.day);
    if (done && l.taskId) { const task = await store.get("tasks", l.taskId); if (task && !task.done_day) await (await import("@/lib/tasks")).toggleTask(store, task, l.day, t.min, at); }
    if (tr?.kind === "duration" && !(done && (tr.goal ?? 0) <= 60)) { if (ms >= 60000) await store.save("entries", { tracker_id: tr.id, day: l.day, value: min, minute: t.min, minutes: min }); }
    else if (tr && done) await store.save("entries", { ...tapEntry(tr, today, l.day, t.min, false), minutes: min });
    const book = l.readingId ? t.books.find(b => b.id === l.readingId) : null, to = Number(page); if (book && page.trim() && to > book.done) await (await import("@/lib/reading")).logReading(store, book, to, l.day, t.min, linked("reading", t.trackers, t.profile), min);
    return text;
  };
  const end = async (done: boolean) => { const l = live!; keep(null); stage?.setFocus(null); requestAnimationFrame(() => back.current?.focus({ preventScroll: true })); if (ls.get(LS.sound)) void import("@/lib/sound").then(s => s.hush()); const text = await record(l, done); if (text) say(text); };
  const rest = async () => { const l = live!, again: Job = { title: l.title, area: l.area, minutes: l.timer.plannedMs ? l.timer.plannedMs / 60000 : null, taskId: l.taskId, trackerId: l.trackerId, readingId: l.readingId, brk: l.brk }; const p = record(l, false); start({ title: "Take a break", area: "tasks", minutes: l.brk || 5, kind: "break" }, again); await p; };
  const stop = useRef(end); stop.current = end;
  const on = !!live, paused = live?.timer.pausedAt != null, over = live ? finished(live.timer, now) : false, open = live?.timer.plannedMs == null, ran = live ? elapsed(live.timer, now) : 0, left = live?.timer.plannedMs ? live.timer.plannedMs - ran : ran, shown = clockText(open ? Math.floor(ran / 1000) * 1000 : left), pattern = live?.kind === "breathe" ? PATTERNS.find(p => p.key === live.pattern) : undefined, breath = pattern?.steps.length && live ? breathAt(pattern, ran) : null, book = live?.readingId ? t.books.find(b => b.id === live.readingId) : null;
  useEffect(() => {
    if (!on) return; const i = setInterval(() => tick(Date.now()), 250), key = (e: KeyboardEvent) => { if (e.key === "Escape") void stop.current(false); }; addEventListener("keydown", key); first.current?.focus({ preventScroll: true });
    return () => { clearInterval(i); removeEventListener("keydown", key); };
  }, [on]);
  useEffect(() => { // keeps the screen on while the timer runs, where the browser allows it
    if (!on || paused) return; let lock: { release(): Promise<void> } | null = null, gone = false; const get = () => { if (!document.hidden) navigator.wakeLock?.request("screen").then(l => { if (gone) void l.release(); else lock = l; }, () => {}); }; get(); document.addEventListener("visibilitychange", get);
    return () => { gone = true; document.removeEventListener("visibilitychange", get); void lock?.release().catch(() => {}); };
  }, [on, paused]);
  useEffect(() => { if (!stage) return; const x = live?.timer; stage.breathe = pattern?.steps.length && x && !over ? () => breathAt(pattern, elapsed(x, Date.now())).full : null; if (stage.breathe) stage.wake(); return () => { stage.breathe = null; }; }, [stage, pattern, live, over]);
  useEffect(() => { if (over && !rung.current) { rung.current = true; navigator.vibrate?.([12, 90, 12]); if (ls.get(LS.sound)) void import("@/lib/sound").then(s => { if (s.soundPrefs().bell) s.bell(); }); } }, [over]);
  useEffect(() => stage?.onFrame(() => { const f = face.current; if (!f) return; const { x, y, R } = stage.spot; f.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.style.opacity = String(Math.max(0, stage.peel * 2 - 1)); f.style.setProperty("--r", `${R}px`); }), [stage, on]);
  useEffect(() => { if (!live) return; const was = document.title; document.title = over ? `Time is up: ${live.title}` : `${shown} ${live.title}`; return () => { document.title = was; }; }, [live, over, shown]);
  const value = useMemo(() => (n: Next | Job) => start(n), [start]), job = live?.kind ?? "focus", more = () => change({ ...live!.timer, plannedMs: live!.timer.plannedMs! + 600000, startedAt: Date.now() - live!.timer.plannedMs!, pausedMs: 0, pausedAt: null });
  const line = over ? (job === "break" ? "Break over." : job === "breathe" ? "That is the end. Stay a moment if you like." : "Time is up.") : paused ? "Paused." : breath ? `${breath.left}` : open ? "Counting up. Stop whenever you like." : `Until ${time(t.min + left / 60000)}. The ring fills once round${job === "focus" ? " as you work" : ""}.`;
  return <Ctx value={value}><div inert={on} style={{ display: "contents" }}>{children}</div>
    <div className={`scene ${on ? "on" : ""} ${job}`} role="dialog" aria-modal="true" aria-label={live ? (job === "focus" ? `Working on ${live.title}` : live.title) : "Focus"} hidden={!on}>{live && <>
      <div ref={face} className="ftime num" role="timer" aria-label={open ? `${Math.floor(ran / 60000)} minutes so far` : `${Math.ceil(left / 60000)} minutes left`}>{broken && <div className="fdraw"><RingDrawing acts={[]} history={t.history} share={live.timer.plannedMs ? 1 - left / live.timer.plannedMs : 0} /></div>}<span className="digits" aria-hidden="true">{[...shown].map((c, i) => <i key={i} data-c={c}>{c}</i>)}</span></div>
      <div className="fbody"><h2 className="wide" aria-live={breath ? "off" : undefined}>{breath && !over && !paused ? breath.say : live.title}</h2><p className={breath && !over && !paused ? "count num" : ""}>{line}</p>
        {book && <p className="pageask num"><label htmlFor="now-on">{book.unit === "percent" ? "Now at" : `Now on ${book.unit}`}</label><input id="now-on" className="input" inputMode="numeric" value={page} placeholder={String(book.done)} onChange={e => setPage(e.target.value)} autoComplete="off" /></p>}
        <div className="fbtns">{job === "focus" && <button className="btn act" onClick={() => end(true)}>Mark it done</button>}{job === "break" ? <button ref={first} className="btn act" onClick={() => start(live.again!)}>Back to it</button> : job === "breathe" && over ? <button ref={first} className="btn act" onClick={() => end(false)}>Finish</button> : over ? <>{live.brk ? <button className="btn" onClick={rest}>{live.brk} min break</button> : null}<button ref={first} className="btn" onClick={more}>10 more minutes</button></> : <button ref={first} className="btn" onClick={() => change(paused ? resume(live.timer, Date.now()) : pause(live.timer, Date.now()))}>{paused ? "Carry on" : "Pause"}</button>}{!(job === "breathe" && over) && <button className="btn" onClick={() => end(false)}>Stop here</button>}</div>
        <Suspense><Sound scene /></Suspense></div></>}
    </div></Ctx>;
}
