"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Act, Past } from "@/living/stage";
import { RingDrawing, useLiving } from "../living";
type Slot = { el: HTMLElement; days: number | null };
const Ctx = createContext<{ here: string; put: (id: string, s: Slot | null) => void; look: (id: string, days: number | null) => void; hold: (on: boolean) => void }>({ here: "", put() {}, look() {}, hold() {} });
export const useTravel = () => useContext(Ctx);
/** One ring for the whole page. It goes to whichever place is nearest the middle of the screen. */
export function Travel({ children }: { children: React.ReactNode }) {
  const { stage, drawn } = useLiving(), slots = useRef(new Map<string, Slot>()), held = useRef(false), at = useRef(""), [here, set] = useState("");
  /* It travels only between two places you can see, never across the words in between. */
  const settle = useCallback(() => {
    if (!stage || held.current) return; let best = "", near = Infinity;
    for (const [id, s] of slots.current) { const r = s.el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight / 2) - (id === at.current ? 60 : 0); if (d < near) { near = d; best = id; } }
    if (!best || best === at.current) return; const seen = (e?: HTMLElement) => { const q = e?.getBoundingClientRect(); return !!q && q.bottom > 0 && q.top < innerHeight; }, first = !at.current, s = slots.current.get(best)!, both = seen(slots.current.get(at.current)?.el) && seen(s.el); at.current = best; stage.setSlot(s.el, !both); stage.setWindow(s.days, first); set(best);
  }, [stage]);
  useEffect(() => { let due = 0; const on = () => { due ||= requestAnimationFrame(() => { due = 0; settle(); }); }; settle(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); return () => { cancelAnimationFrame(due); removeEventListener("scroll", on); removeEventListener("resize", on); }; }, [settle]);
  useEffect(() => { if (drawn) document.documentElement.classList.add("ringing"); return () => document.documentElement.classList.remove("ringing"); }, [drawn]);
  const value = useMemo(() => ({ here, put: (id: string, s: Slot | null) => { if (s) slots.current.set(id, s); else slots.current.delete(id); }, look: (id: string, days: number | null) => { const s = slots.current.get(id); if (s) s.days = days; if (at.current === id) stage?.setWindow(days); }, hold: (on: boolean) => { held.current = on; if (!on) settle(); } }), [here, stage, settle]);
  return <Ctx value={value}>{children}</Ctx>;
}
/** A place the ring can sit. While it is elsewhere, a chalk circle keeps the place. */
export function RingPlace({ id, days = null, label, acts, history, hours = false }: { id: string; days?: number | null; label: string; acts: Act[]; history: Past[]; hours?: boolean }) {
  const { broken } = useLiving(), { put, look, here } = useTravel(), ref = useRef<HTMLDivElement>(null), start = useRef(days);
  useEffect(() => { put(id, { el: ref.current!, days: start.current }); return () => put(id, null); }, [id, put]); useEffect(() => { look(id, days); }, [id, days, look]);
  return <div ref={ref} className={`place ${broken ? "flat" : ""}`} data-here={here === id || undefined} role="img" aria-label={label}><div data-depth="0" className="placed"><RingDrawing acts={acts} history={days ? history.slice(-Math.min(days, 60)) : history} /></div>
    {hours && <div data-depth="0" className="placehours" aria-hidden="true"><span>noon</span><span>6 pm</span><span>midnight</span><span>6 am</span></div>}</div>;
}
