"use client";
/* Moving, sizing, hiding and adding tiles. Every change is saved as it is made, for this kind of screen only, and all of it can be undone at the end.
   A mouse, a finger, the buttons in the bar and the arrow keys all do the same things. */
import "./arrange.css";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useToday } from "@/components/board";
import { Icon } from "@/components/icons";
import { usePhone } from "@/components/tile";
import { useToast } from "@/components/ui";
import { saveUndo } from "@/lib/actions";
import { isCalm } from "@/lib/device";
import { newId } from "@/lib/id";
import { clampBox, moveTo, settle, under, type Box, type Spot } from "@/lib/layout";
import type { New, Row } from "@/lib/schema";
import { useSession } from "@/lib/session";
import { Gallery, VIEW_NAMES } from "./gallery";
import { Face, inOrder, spans } from "./grid";
import { sizes, WIDGETS } from "./registry";
import type { View } from "./tracker";
type W = Row<"widgets">;
interface Live { id: string; mode: "move" | "size"; x: number; y: number; ox: number; oy: number; ghost: HTMLElement | null; on: boolean; touch: boolean; last: string | null; hold?: ReturnType<typeof setTimeout>; box: Box }
const GAP = 14, ROW = 52, keep = ({ id, position, phone_position, laptop, phone, hidden, settings }: W) => ({ id, position, phone_position, laptop, phone, hidden, settings });
export default function Arrange({ pageId, pick, add = false, done }: { pageId: string; pick: string | null; add?: boolean; done: () => void }) {
  const t = useToday(), { store } = useSession(), phone = usePhone(), say = useToast(), dev = phone ? "phone" : "laptop", place = phone ? "phone_position" : "position";
  const all = t.widgets.filter(w => w.page_id === pageId && WIDGETS[w.type]), first = useRef(all), rows = inOrder(all.filter(w => !w.hidden), phone), by = new Map(all.map(w => [w.id, w]));
  const [held, hold] = useState<{ dev: string; ids: string[] } | null>(null), [boxes, resize] = useState<Record<string, Box>>({}), [sel, choose] = useState<string | null>(pick ?? rows[0]?.id ?? null), [lifted, lift] = useState<string | null>(null), [gallery, open] = useState(add), [told, tell] = useState("");
  const ids = settle(held?.dev === dev ? held.ids : null, rows.map(w => w.id)), at = sel ? ids.indexOf(sel) : -1, cur = at >= 0 ? by.get(sel!)! : null, nameOf = (w: W) => (w.type === "tracker" ? (t.trackers.find(x => x.id === w.tracker_id)?.name ?? "Tracker") : WIDGETS[w.type].name);
  const boxOf = (w: W): Box => boxes[`${dev}:${w.id}`] ?? sizes(WIDGETS[w.type], w)[dev], grid = useRef<HTMLDivElement>(null), live = useRef<Live | null>(null), rects = useRef(new Map<string, DOMRect>()), raf = useRef(0);
  const els = () => [...grid.current!.querySelectorAll<HTMLElement>("[data-id]")], el = (id: string) => grid.current?.querySelector<HTMLElement>(`[data-id="${id}"]`) ?? null;

  /* tiles slide to where they belong: remember where each one was, let the page lay itself out, then play the difference */
  const mark = () => { rects.current = new Map(els().map(e => [e.dataset.id!, e.getBoundingClientRect()])); };
  useLayoutEffect(() => {
    const old = rects.current; if (!old.size) return; rects.current = new Map(); if (isCalm()) return;
    for (const e of els()) { const o = old.get(e.dataset.id!); if (!o) continue; e.getAnimations().forEach(a => { if (a.id === "slide") a.cancel(); }); const n = e.getBoundingClientRect(), dx = o.left - n.left, dy = o.top - n.top; if (Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { id: "slide", duration: 340, easing: "cubic-bezier(.2,1.12,.32,1)" }); }
  });
  const commit = async (order: string[], sized: Record<string, Box> = boxes) => {
    const patches = order.flatMap((id, i) => { const w = by.get(id); if (!w) return []; const b = sized[`${dev}:${id}`], p: New<"widgets"> = { id }; if (w[place] !== i) p[place] = i; if (b && (b.w !== w[dev].w || b.h !== w[dev].h)) { p[dev] = b; if (!phone) p.settings = { ...w.settings, sized: true }; } return Object.keys(p).length > 1 ? [p] : []; });
    if (patches.length) await store.save("widgets", ...patches);
  };
  const move = (id: string, to: number) => { const next = moveTo(ids, id, to); if (next.join() === ids.join()) return; mark(); hold({ dev, ids: next }); tell(`${nameOf(by.get(id)!)}, place ${next.indexOf(id) + 1} of ${next.length}.`); void commit(next); };
  /* what is on screen can be wider than what is saved, so a step starts from what the eye sees */
  const cols = () => { const g = grid.current!; return (g.clientWidth - parseFloat(getComputedStyle(g).paddingLeft) * 2 + GAP) / (phone ? 2 : 12); }, seen = (w: W): Box => { const e = el(w.id), b = boxOf(w); return e ? { w: Math.max(1, Math.round((e.offsetWidth + GAP) / cols())), h: b.h } : b; };
  const size = (w: W, b: Box, save = true) => { const n = clampBox(b, WIDGETS[w.type][dev]), o = boxOf(w), next = { ...boxes, [`${dev}:${w.id}`]: n }; if (n.w === o.w && n.h === o.h && (phone || w.settings.sized || boxes[`${dev}:${w.id}`])) return; mark(); resize(next); if (save) { tell(phone ? `${nameOf(w)}, ${n.w === 2 ? "full" : "half"} width.` : `${nameOf(w)}, ${n.w} wide and ${n.h} tall.`); void commit(ids, next); } };
  const hide = async (w: W) => { mark(); const i = ids.indexOf(w.id), next = ids[i + 1] ?? ids[i - 1] ?? null, undo = await saveUndo(store, "widgets", { id: w.id, hidden: true }); choose(next); say(`${nameOf(w)} is off this page.`, undo); requestAnimationFrame(() => (next ? el(next)?.querySelector<HTMLElement>(".grab") : document.querySelector<HTMLElement>(".arrbar .addtile"))?.focus({ preventScroll: true })); };
  const finish = useCallback(async () => {
    const was = first.current, now = (await store.all("widgets")).filter(w => w.page_id === pageId), changed = JSON.stringify(was.map(keep).sort((a, b) => a.id.localeCompare(b.id))) !== JSON.stringify(now.filter(w => WIDGETS[w.type]).map(keep).sort((a, b) => a.id.localeCompare(b.id))), had = new Set(was.map(w => w.id));
    done(); if (changed) say("This page is saved.", () => store.save("widgets", ...was.map(w => ({ ...keep(w), deleted_at: null })), ...now.filter(w => !had.has(w.id) && WIDGETS[w.type]).map(w => ({ id: w.id, deleted_at: new Date().toISOString() }))));
  }, [store, pageId, done, say]);
  const put = async (w: New<"widgets">) => { const top = (k: "position" | "phone_position") => Math.max(-1, ...all.map(x => x[k])) + 1, id = w.id ?? newId(); mark(); await store.save("widgets", { ...w, id, page_id: pageId, hidden: false, position: top("position"), phone_position: top("phone_position") }); choose(id); open(false); setTimeout(() => { const e = el(id); e?.scrollIntoView({ block: "center", behavior: isCalm() ? "auto" : "smooth" }); e?.querySelector<HTMLElement>(".grab")?.focus({ preventScroll: true }); }, 60); };

  /* dragging: a copy follows the pointer and the real tile leaves a hole that moves through the page */
  const now = useRef({ ids, move, size, by, commit, boxes, seen, finish }); now.current = { ids, move, size, by, commit, boxes, seen, finish };      // read through here, so a save halfway through a drag never restarts it
  useEffect(() => {
    const spots = (): Spot[] => els().map(e => ({ id: e.dataset.id!, x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }));
    const step = () => {
      const l = live.current; if (!l?.on) return; if (l.y < 70) scrollBy(0, -10); else if (l.y > innerHeight - (phone ? 190 : 100)) scrollBy(0, 10);
      const g = grid.current!.getBoundingClientRect(), x = l.x - g.left, y = l.y - g.top, w = now.current.by.get(l.id)!;
      if (l.mode === "size") { const e = el(l.id)!, c = cols(); now.current.size(w, { w: (x - e.offsetLeft + GAP) / c, h: phone ? now.current.seen(w).h : (y - e.offsetTop + GAP) / (ROW + GAP) }, false); }
      else { if (l.ghost) l.ghost.style.translate = `${l.x - l.ox}px ${l.y - l.oy}px`; const over = under(spots(), x, y); if (over === l.id) l.last = null; else if (over && over !== l.last) { l.last = over; now.current.move(l.id, now.current.ids.indexOf(over)); } }
      raf.current = requestAnimationFrame(step);
    };
    const begin = (l: Live) => {
      l.on = true; if (l.touch) navigator.vibrate?.(8); document.documentElement.classList.add("dragging");
      if (l.mode === "move") { const e = el(l.id)!, r = e.getBoundingClientRect(), g = e.cloneNode(true) as HTMLElement; g.removeAttribute("data-id"); g.setAttribute("aria-hidden", "true"); g.inert = true; g.classList.add("ghosttile"); g.style.cssText += `;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.append(g); l.ghost = g; lift(l.id); }
      raf.current = requestAnimationFrame(step);
    };
    const end = () => {
      const l = live.current; if (!l) return; live.current = null; clearTimeout(l.hold); cancelAnimationFrame(raf.current); document.documentElement.classList.remove("dragging"); if (!l.on) return;
      if (l.mode === "size") return void now.current.commit(now.current.ids); const g = l.ghost!, e = el(l.id), gone = () => { g.remove(); lift(null); }; if (!e || isCalm()) return gone();
      const a = g.getBoundingClientRect(), r = e.getBoundingClientRect(), [tx, ty] = (g.style.translate || "0 0").split(" ").map(parseFloat); g.animate([{ translate: `${tx}px ${ty || 0}px` }, { translate: `${tx + r.left - a.left}px ${(ty || 0) + r.top - a.top}px`, scale: "1", rotate: "0deg" }], { duration: 200, easing: "cubic-bezier(.23,1,.32,1)", fill: "forwards" }).finished.then(gone, gone);
    };
    const go = (e: PointerEvent) => { const l = live.current; if (!l) return; const far = Math.hypot(e.clientX - l.x, e.clientY - l.y); if (!l.on) { if (l.touch) { if (far > 8) { clearTimeout(l.hold); live.current = null; } return; } if (far < 5) return; l.x = e.clientX; l.y = e.clientY; return begin(l); } l.x = e.clientX; l.y = e.clientY; };
    const press = (e: Event) => { const l = (e as CustomEvent<Live>).detail; if (l.mode === "size") begin(l); else if (l.touch) l.hold = setTimeout(() => { if (live.current === l) begin(l); }, 220); };
    const still = (e: TouchEvent) => { if (live.current?.on && e.cancelable) e.preventDefault(); }, key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) { e.preventDefault(); if (live.current) end(); else void now.current.finish(); } };
    addEventListener("planner:press", press); addEventListener("pointermove", go); addEventListener("pointerup", end); addEventListener("pointercancel", end); addEventListener("touchmove", still, { passive: false }); addEventListener("keydown", key);
    return () => { const l = live.current; live.current = null; l?.ghost?.remove(); cancelAnimationFrame(raf.current); document.documentElement.classList.remove("dragging"); removeEventListener("planner:press", press); removeEventListener("pointermove", go); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); removeEventListener("touchmove", still); removeEventListener("keydown", key); };
  }, [phone]);      // eslint-disable-line react-hooks/exhaustive-deps
  const press = (e: React.PointerEvent, id: string, mode: Live["mode"]) => { if (e.button || live.current) return; choose(id); const l: Live = { id, mode, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, ghost: null, on: false, touch: e.pointerType !== "mouse", last: null, box: { w: 1, h: 1 } }; live.current = l; dispatchEvent(new CustomEvent("planner:press", { detail: l })); };
  useEffect(() => { const e = sel ? el(sel)?.querySelector<HTMLElement>(".grab") : null; if (!add) e?.focus({ preventScroll: true }); document.documentElement.classList.add("arranging"); return () => document.documentElement.classList.remove("arranging"); }, []);      // eslint-disable-line react-hooks/exhaustive-deps
  const keys = (e: React.KeyboardEvent, w: W) => {
    const i = ids.indexOf(w.id), k = e.key; if (k === "Delete" || k === "Backspace") { e.preventDefault(); return void hide(w); } if (!k.startsWith("Arrow")) return; e.preventDefault(); const s = seen(w), up = k === "ArrowUp", left = k === "ArrowLeft";
    if (e.shiftKey) return size(w, left || k === "ArrowRight" ? { ...s, w: s.w + (left ? -1 : 1) } : phone ? s : { ...s, h: s.h + (up ? -1 : 1) }); move(w.id, i + (up || left ? -1 : 1));
  };
  useEffect(() => { if (sel && document.activeElement === document.body && !document.querySelector("dialog[open]")) el(sel)?.querySelector<HTMLElement>(".grab")?.focus({ preventScroll: true }); });      // a moved tile keeps the keyboard
  const lim = cur ? WIDGETS[cur.type][dev] : null, b = cur ? boxOf(cur) : null, act = (name: string, icon: string, off: boolean, go: () => void) => <button key={name} type="button" className="iconbtn" aria-label={name} title={name} disabled={off} onClick={go}><Icon name={icon} /></button>;
  return <><p className="sr" id="arrhow">Arrow keys move a tile. Shift and the arrow keys change its size. Delete takes it off the page. Escape finishes.</p><p className="sr" role="status">{told}</p>
    <div ref={grid} className="tiles loose" role="group" aria-label={`Arranging this page for a ${dev}`} aria-describedby="arrhow">{ids.map((id, i) => { const w = by.get(id)!, d = WIDGETS[w.type], s = sizes(d, w); return <section key={id} data-id={id} data-widget={w.type} data-sized={w.settings.sized || boxes[`laptop:${id}`] ? "" : undefined} className={`tile ${d.tile} ${sel === id ? "picked" : ""} ${lifted === id ? "hole" : ""}`} style={spans({ ...s, [dev]: boxOf(w) } as typeof s)}>
      <div className="stillface" inert><Face w={w} /></div><button type="button" className="grab" aria-pressed={sel === id} aria-label={`${nameOf(w)}, place ${i + 1} of ${ids.length}`} aria-describedby="arrhow" onPointerDown={e => press(e, id, "move")} onClick={() => choose(id)} onFocus={() => choose(id)} onKeyDown={e => keys(e, w)} onContextMenu={e => e.preventDefault()} />
      {sel === id && <span className="sizer" aria-hidden="true" onPointerDown={e => { e.preventDefault(); press(e, id, "size"); }} />}</section>; })}{!ids.length && <p className="empty">Nothing is on this page. Add a tile below.</p>}</div>
    <div className="arrbar" role="toolbar" aria-label="Arrange this page"><div className="arrtop"><p><b>{cur ? nameOf(cur) : "Arrange"}</b><span className="soft">{phone ? "On your phone" : "On your laptop"}</span></p><button type="button" className="btn plain addtile" onClick={() => open(true)}><Icon name="plus" size={18} />Add</button><button type="button" className="btn act" onClick={finish}>Done</button></div>
      {cur && b && lim && <div className="arrkeys">{act("Move earlier", "up", at === 0, () => move(cur.id, at - 1))}{act("Move later", "down", at === ids.length - 1, () => move(cur.id, at + 1))}{lim.min.w !== lim.max.w && <>{act("Narrower", "narrower", b.w <= lim.min.w, () => { const s = seen(cur); size(cur, { ...s, w: s.w - 1 }); })}{act("Wider", "wider", b.w >= lim.max.w, () => { const s = seen(cur); size(cur, { ...s, w: s.w + 1 }); })}</>}{!phone && <>{act("Shorter", "shorter", b.h <= lim.min.h, () => size(cur, { ...seen(cur), h: b.h - 1 }))}{act("Taller", "taller", b.h >= lim.max.h, () => size(cur, { ...seen(cur), h: b.h + 1 }))}</>}
        {cur.type === "tracker" && <select className="input" aria-label="Show as" value={String(cur.settings.view ?? "bars")} onChange={e => void store.save("widgets", { id: cur.id, settings: { ...cur.settings, view: e.target.value } })}>{(Object.entries(VIEW_NAMES) as [View, string][]).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>}<button type="button" className="btn plain hidebtn" onClick={() => hide(cur)}><Icon name="hide" size={18} />Hide</button></div>}</div>
    <Gallery open={gallery} shut={() => open(false)} here={all} put={put} nameOf={nameOf} drop={async w => say(`${nameOf(w)} removed from this page.`, await store.remove("widgets", w.id))} /></>;
}
