"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { tapEntry } from "@/lib/actions";
import { time, type Day } from "@/lib/day";
import { LS, ls } from "@/lib/device";
import type { Next } from "@/lib/next";
import type { AreaName } from "@/lib/schema";
import { realNow, useSession } from "@/lib/session";
import { clockText, elapsed, finished, pause, resume, startTimer, type Timer } from "@/lib/timer";
import { useToday } from "./board";
import { RingDrawing, useLiving } from "./living";
import { useToast } from "./ui";
interface Live { who: string; timer: Timer; title: string; area: AreaName; from: number; day: Day; taskId: string | null; trackerId: string | null }
const Ctx = createContext<(n: Next) => void>(() => {});
export const useFocus = () => useContext(Ctx);

/** The interface peels away and the ring becomes the timer. The session is kept on the device, so a refresh or a locked phone loses nothing. */
export function FocusProvider({ children }: { children: React.ReactNode }) {
  const { store } = useSession(), { stage, broken } = useLiving(), t = useToday(), say = useToast(), [live, set] = useState<Live | null>(null), [now, tick] = useState(0), face = useRef<HTMLDivElement>(null), first = useRef<HTMLButtonElement>(null), back = useRef<HTMLElement | null>(null), restored = useRef(false);
  const keep = useCallback((l: Live | null) => { ls.set(LS.focus, l ? JSON.stringify(l) : null); set(l); tick(Date.now()); }, []);
  useEffect(() => { if (!stage || restored.current) return; restored.current = true; const l = ls.json<Live>(LS.focus); if (l?.who === store.uid) { keep(l); stage.setFocus({ timer: l.timer, area: l.area, from: l.from }, true); } }, [stage, store.uid, keep]);
  const start = useCallback((n: Next) => { back.current = document.activeElement as HTMLElement; const l: Live = { who: store.uid, timer: startTimer(Date.now(), n.minutes), title: n.title, area: n.area, from: t.min, day: t.day, taskId: n.kind === "task" ? n.id : null, trackerId: n.kind === "tracker" ? n.id : null }; keep(l); stage?.setFocus({ timer: l.timer, area: l.area, from: l.from }); }, [store.uid, t.min, t.day, stage, keep]);
  const change = (timer: Timer) => { const l = { ...live!, timer }; keep(l); stage?.setFocus({ timer, area: l.area, from: l.from }); };
  const end = async (done: boolean) => {
    const l = live!, ms = elapsed(l.timer, Date.now()), min = Math.max(1, Math.round(ms / 60000)), at = realNow(); keep(null); stage?.setFocus(null); requestAnimationFrame(() => back.current?.focus({ preventScroll: true }));
    if (ms >= 60000) await store.save("focus_sessions", { day: l.day, label: l.title, area: l.area, task_id: l.taskId, tracker_id: l.trackerId, started_at: new Date(at.getTime() - (Date.now() - l.timer.startedAt)).toISOString(), ended_at: at.toISOString(), start_min: l.from, seconds: Math.round(ms / 1000), planned_min: l.timer.plannedMs ? Math.round(l.timer.plannedMs / 60000) : null });
    const tr = t.trackers.find(x => x.id === l.trackerId), today = t.entries.filter(e => e.tracker_id === l.trackerId && e.day === l.day);
    if (done && l.taskId) await store.save("tasks", { id: l.taskId, done_day: l.day, done_at: at.toISOString() });
    if (tr && done) await store.save("entries", { ...tapEntry(tr, today, l.day, t.min, false), minutes: min });
    else if (tr?.kind === "duration" && ms >= 60000) await store.save("entries", { tracker_id: tr.id, day: l.day, value: min, minute: t.min, minutes: min });
    say(done ? `${l.title} is done.` : ms >= 60000 ? `${min} min saved.` : "Stopped. Nothing was saved.");
  };
  const stop = useRef(end); stop.current = end;
  const on = !!live;
  useEffect(() => {
    if (!on) return; const i = setInterval(() => tick(Date.now()), 250), key = (e: KeyboardEvent) => { if (e.key === "Escape") void stop.current(false); }; addEventListener("keydown", key); first.current?.focus({ preventScroll: true });
    return () => { clearInterval(i); removeEventListener("keydown", key); };
  }, [on]);
  useEffect(() => stage?.onFrame(() => { const f = face.current; if (!f) return; const { x, y, R } = stage.spot; f.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.style.opacity = String(Math.max(0, stage.peel * 2 - 1)); f.style.setProperty("--r", `${R}px`); }), [stage, on]);
  const over = live ? finished(live.timer, now) : false, left = live?.timer.plannedMs ? live.timer.plannedMs - elapsed(live.timer, now) : 0, paused = live?.timer.pausedAt != null;
  useEffect(() => { if (!live) return; const was = document.title; document.title = over ? `Time is up: ${live.title}` : `${clockText(left)} ${live.title}`; return () => { document.title = was; }; }, [live, over, left]);
  const value = useMemo(() => start, [start]);
  return <Ctx value={value}><div inert={on} style={{ display: "contents" }}>{children}</div>
    <div className={`scene ${on ? "on" : ""}`} role="dialog" aria-modal="true" aria-label={live ? `Working on ${live.title}` : "Focus"} hidden={!on}>{live && <>
      <div ref={face} className="ftime num" role="timer" aria-label={`${Math.ceil(left / 60000)} minutes left`}>{broken && <div className="fdraw"><RingDrawing acts={[]} history={t.history} share={live.timer.plannedMs ? 1 - left / live.timer.plannedMs : 0} /></div>}<span className="digits" aria-hidden="true">{[...clockText(left)].map((c, i) => <i key={i} data-c={c}>{c}</i>)}</span></div>
      <div className="fbody"><h2 className="wide">{live.title}</h2><p>{over ? "Time is up." : paused ? "Paused." : `Until ${time(t.min + left / 60000)}. The ring fills once round as you work.`}</p>
        <div className="fbtns"><button className="btn act" onClick={() => end(true)}>Mark it done</button>{over ? <button ref={first} className="btn" onClick={() => change({ ...live.timer, plannedMs: live.timer.plannedMs! + 600000, startedAt: Date.now() - live.timer.plannedMs!, pausedMs: 0, pausedAt: null })}>10 more minutes</button> : <button ref={first} className="btn" onClick={() => change(paused ? resume(live.timer, Date.now()) : pause(live.timer, Date.now()))}>{paused ? "Carry on" : "Pause"}</button>}<button className="btn" onClick={() => end(false)}>Stop here</button></div></div></>}
    </div></Ctx>;
}
