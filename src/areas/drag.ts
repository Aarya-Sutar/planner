"use client";
/* Dragging on the calendar. The finger or mouse moves a copy, and the page shows where it would land, snapped to quarter hours.
   On touch it starts after a short hold, so scrolling still works. Everything it does can also be done from a sheet or the arrow keys. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Day } from "@/lib/day";
import { isCalm } from "@/lib/device";
export const SNAP = 15;
export interface Drop { day: Day; start: number | null; end: number }
export interface Lift { key: string; mode: "move" | "size" | "make"; len: number; start: number | null; day: Day | null; grab: number; el: HTMLElement | null }
interface Live extends Lift { x: number; y: number; px: number; lean: number; ghost: HTMLElement | null; on: boolean; touch: boolean; hold?: ReturnType<typeof setTimeout>; dx: number; dy: number; at: Drop | null }
/** `[data-day]` marks a place to drop. One with `data-from` and `data-px` is a time column; without them it is a whole day. */
export function useDrag(done: (l: Lift, d: Drop) => void, tapped?: (l: Lift, d: Drop) => void) {
  const live = useRef<Live | null>(null), [view, set] = useState<{ key: string; mode: Lift["mode"]; at: Drop | null } | null>(null), fin = useRef(done), tap = useRef(tapped), raf = useRef(0), just = useRef(0); fin.current = done; tap.current = tapped;
  const where = (l: Live): Drop | null => {
    const spot = document.elementsFromPoint(l.x, l.y).map(e => (e as HTMLElement).closest<HTMLElement>("[data-day]")).find(Boolean); if (!spot) return l.mode === "move" ? null : l.at; const day = spot.dataset.day!; if (spot.dataset.px == null) return l.mode === "move" ? { day, start: l.start, end: (l.start ?? 0) + l.len } : l.at;
    const r = spot.getBoundingClientRect(), from = Number(spot.dataset.from), min = from + (l.y - r.top) / Number(spot.dataset.px), snap = (v: number) => Math.round(v / SNAP) * SNAP;
    if (l.mode === "move") { const s = Math.max(from, snap(min - l.grab)); return { day, start: s, end: s + l.len }; }
    if (l.mode === "size") return { day: l.day!, start: l.start, end: Math.max(l.start! + SNAP, snap(min)) };
    const a = l.start!, b = snap(min); return { day: l.day!, start: Math.min(a, b), end: Math.max(a + SNAP, b) };
  };
  const show = (l: Live) => { const at = where(l), o = l.at; if (at?.day !== o?.day || at?.start !== o?.start || at?.end !== o?.end || !l.on) { l.at = at; set({ key: l.key, mode: l.mode, at }); } };
  const begin = (l: Live) => {
    if (l.mode === "move" && l.el) { const r = l.el.getBoundingClientRect(), g = l.el.cloneNode(true) as HTMLElement; g.removeAttribute("id"); g.setAttribute("aria-hidden", "true"); g.className += " ghostcard"; g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${Math.min(r.width, 280)}px;height:${Math.min(r.height, 120)}px`; l.dx = l.x - r.left; l.dy = l.y - r.top; if (r.width > 280) l.dx = Math.min(l.dx, 140); document.body.append(g); l.ghost = g; }
    show(l); l.on = true; document.documentElement.classList.add("dragging"); if (l.touch) navigator.vibrate?.(8);
  };
  const end = useCallback((keep: boolean) => {
    const l = live.current; if (!l) return; live.current = null; clearTimeout(l.hold); cancelAnimationFrame(raf.current); l.ghost?.remove(); document.documentElement.classList.remove("dragging"); set(null);
    if (l.on) { just.current = Date.now(); if (keep && l.at) fin.current(l, l.at); } else if (keep && l.mode === "make") tap.current?.(l, { day: l.day!, start: l.start, end: l.start! + l.len });
  }, []);
  useEffect(() => {
    const step = () => { const l = live.current; if (!l?.on) return; l.lean += ((l.x - l.px) * 0.35 - l.lean) * 0.2; l.px += (l.x - l.px) * 0.35; if (l.ghost) l.ghost.style.transform = `translate(${l.x - l.dx - parseFloat(l.ghost.style.left)}px,${l.y - l.dy - parseFloat(l.ghost.style.top)}px) rotate(${isCalm() ? 0 : Math.max(-7, Math.min(7, l.lean))}deg)`; const h = innerHeight; if (l.y < 70) scrollBy(0, -9); else if (l.y > h - (innerWidth < 900 ? 120 : 60)) scrollBy(0, 9); show(l); raf.current = requestAnimationFrame(step); };
    const move = (e: PointerEvent) => { const l = live.current; if (!l) return; const far = Math.hypot(e.clientX - l.x, e.clientY - l.y); if (!l.on) { if (l.touch) { if (far > 8) end(false); return; } if (far < 5) return; l.x = e.clientX; l.y = e.clientY; l.px = l.x; begin(l); raf.current = requestAnimationFrame(step); return; } l.x = e.clientX; l.y = e.clientY; };
    const up = () => end(true), stop = () => end(false), key = (e: KeyboardEvent) => { if (e.key === "Escape" && live.current?.on) { e.preventDefault(); end(false); } }, touch = (e: TouchEvent) => { if (live.current?.on && e.cancelable) e.preventDefault(); }, click = (e: MouseEvent) => { if (Date.now() - just.current < 60) { e.preventDefault(); e.stopPropagation(); } };
    const kick = () => { raf.current = requestAnimationFrame(step); }; addEventListener("planner:lift", kick);
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", stop); addEventListener("keydown", key); addEventListener("touchmove", touch, { passive: false }); addEventListener("click", click, true);
    return () => { end(false); removeEventListener("planner:lift", kick); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", stop); removeEventListener("keydown", key); removeEventListener("touchmove", touch); removeEventListener("click", click, true); };
  }, [end]);      // eslint-disable-line react-hooks/exhaustive-deps
  const lift = (e: React.PointerEvent, l: Lift) => {
    if (e.button || live.current) return; e.stopPropagation(); const touch = e.pointerType !== "mouse"; if (!touch) e.preventDefault();
    const x: Live = { ...l, x: e.clientX, y: e.clientY, px: e.clientX, lean: 0, ghost: null, on: false, touch, dx: 0, dy: 0, at: null }; live.current = x;
    if (touch) x.hold = setTimeout(() => { if (live.current === x) { begin(x); dispatchEvent(new Event("planner:lift")); } }, 300);
  };
  return { drag: view, lift };
}
