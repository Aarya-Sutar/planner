"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Act, Past, Stage } from "@/living/stage";
import { isCalm } from "@/lib/device";
import { time } from "@/lib/day";
const Ctx = createContext<{ stage: Stage | null; broken: boolean; drawn: boolean }>({ stage: null, broken: false, drawn: false });
export const useLiving = () => useContext(Ctx);

/** The one canvas for the whole app. It loads after the page works, and a drawing stands in if it cannot. */
export function Living({ children }: { children: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null), fill = useRef<HTMLDivElement>(null), [stage, set] = useState<Stage | null>(null), [broken, fail] = useState(false), [drawn, seen] = useState(false);
  useEffect(() => {
    let gone = false, mine: Stage | undefined; const c = document.createElement("canvas"); c.className = "ringcv"; c.setAttribute("aria-hidden", "true"); host.current!.append(c);
    import("@/living/stage").then(m => { if (gone) return; mine = new m.Stage(c, fill.current!, isCalm); mine.onBroken = () => fail(true); mine.onDrawn = () => seen(true); set(mine); }, () => { if (!gone) fail(true); });
    return () => { gone = true; mine?.dispose(); c.remove(); set(null); };
  }, []);
  return <Ctx value={{ stage, broken, drawn }}><div ref={fill} className="fill" aria-hidden="true" />{children}<div ref={host} /></Ctx>;
}
const DYE: Record<string, string> = { health: "#0f8f6c", focus: "#5f8dff", reading: "#e2a012", journal: "#d15a9f", tasks: "#8b91bd", money: "#d9532f" };
const arc = (a: number, b: number, r: number) => { const p = (m: number) => { const t = ((m - 720) / 1440) * 2 * Math.PI; return `${(50 + Math.sin(t) * r).toFixed(2)} ${(50 - Math.cos(t) * r).toFixed(2)}`; }; return `M${p(a)}A${r} ${r} 0 ${b - a > 720 ? 1 : 0} 1 ${p(b)}`; };
/** The same ring as plain shapes: every closed day a circle, today's work on the open one. */
export function RingDrawing({ acts, history, share = null }: { acts: Pick<Act, "start" | "end" | "area">[]; history: Past[]; share?: number | null }) {
  const days = history.slice(-60), sum = days.reduce((a, d) => a + 0.35 + d.v, 0) || 1; let r = 0;
  const rings = days.map(d => { const w = ((0.35 + d.v) / sum) * 37; r += w; return { r, w, d }; });      // a fuller day is a wider ring
  return <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="48.500" fill="#4a3020" /><circle cx="50" cy="50" r="46.500" fill="#dcb985" /><circle cx="50" cy="50" r="38" fill="#d2a671" /><circle cx="50" cy="50" r="16" fill="#b57c4a" /><circle cx="50" cy="50" r="7" fill="#96603a" />
    {rings.map((x, i) => <g key={i} fill="none"><circle cx="50" cy="50" r={x.r} stroke="#7a4a26" strokeWidth={0.18 + x.d.v * 0.2} opacity=".7" />{x.d.acts.map(([a, b, c], k) => <path key={k} d={arc(a, Math.max(b, a + 26), x.r - x.w / 2)} stroke={DYE[c]} strokeWidth={x.w * 0.8} />)}</g>)}
    <circle cx="50" cy="50" r="41.500" fill="none" stroke="#f6e6c6" strokeWidth="6" />
    {acts.map((a, i) => <path key={i} d={arc(a.start, Math.max(a.end, a.start + 16), 41.5)} fill="none" stroke={DYE[a.area]} strokeWidth="6" />)}
    {share != null && share > 0 && <circle cx="50" cy="50" r="41.500" fill="none" stroke={DYE.focus} strokeWidth="6" pathLength="1" strokeDasharray={`${share} 1`} transform="rotate(-90 50 50)" />}
  </svg>;
}
/** Where the ring sits on this page. The ring itself travels here from wherever it was. */
export function RingSlot({ acts, history, label, hours = false, className = "" }: { acts: Act[]; history: Past[]; label: string; hours?: boolean; className?: string }) {
  const { stage, broken } = useLiving(), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { stage?.setSlot(ref.current); }, [stage]);
  return <div ref={ref} className={`ringslot ${className}`} role="img" aria-label={label}>
    {broken && <div data-depth="0"><RingDrawing acts={acts} history={history} /></div>}
    {hours && <div data-depth="0" className="ringhours num" aria-hidden="true">{[[360, "right"], [720, "top"], [1080, "left"], [1440, "bottom"]].map(([m]) => { const t = (((m as number) - 720) / 1440) * 2 * Math.PI, v = m === 720 || m === 1440; return <span key={m} style={{ left: `${50 + Math.sin(t) * 68}%`, top: `${50 - Math.cos(t) * (v ? 60 : 50)}%` }}>{m === 720 ? "noon" : m === 1440 ? "midnight" : time(m as number)}</span>; })}</div>}
  </div>;
}
