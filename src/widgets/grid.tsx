"use client";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useToday } from "@/components/board";
import { Icon } from "@/components/icons";
import { usePhone } from "@/components/tile";
import type { Row } from "@/lib/schema";
import { sizes, WIDGETS } from "./registry";
type W = Row<"widgets">;
const Arrange = lazy(() => import("./arrange"));
/** Phone and laptop keep their own order. */
export const inOrder = (list: W[], phone: boolean) => [...list].sort((a, b) => (phone ? a.phone_position - b.phone_position : a.position - b.position));
export function Face({ w }: { w: W }) { const d = WIDGETS[w.type]; return <Suspense><d.View widget={w} settings={d.settings.parse(w.settings)} /></Suspense>; }
export const spans = (s: { laptop: { w: number; h: number }; phone: { w: number } }) => ({ "--lw": s.laptop.w, "--lh": s.laptop.h, "--pw": s.phone.w }) as React.CSSProperties;
const BUSY = "a,button,input,select,textarea,label,[role=button],[role=checkbox]";
/** Lays out one page. Holding a finger on an empty part of a tile, or the button at the end, opens arranging. */
export function WidgetGrid({ pageId }: { pageId: string }) {
  const { widgets } = useToday(), phone = usePhone(), list = inOrder(widgets.filter(w => w.page_id === pageId && !w.hidden && WIDGETS[w.type]), phone), [mode, set] = useState<{ pick: string | null; add?: boolean } | null>(null), hold = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null), button = useRef<HTMLButtonElement>(null), was = useRef(false);
  useEffect(() => { if (!mode && was.current) button.current?.focus({ preventScroll: true }); was.current = !!mode; }, [mode]);
  const drop = () => { if (hold.current) clearTimeout(hold.current.t); hold.current = null; };
  const plain = <><div className="tiles" onPointerDown={e => { drop(); const el = (e.target as HTMLElement).closest<HTMLElement>("[data-id]"); if (e.pointerType === "mouse" || !el || (e.target as HTMLElement).closest(BUSY)) return; hold.current = { x: e.clientX, y: e.clientY, t: setTimeout(() => { navigator.vibrate?.(8); set({ pick: el.dataset.id! }); }, 520) }; }} onPointerMove={e => { const h = hold.current; if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) drop(); }} onPointerUp={drop} onPointerCancel={drop}>
    {list.map((w, i) => <section key={w.id} data-id={w.id} className={`tile ${WIDGETS[w.type].tile}`} data-widget={w.type} data-sized={w.settings.sized ? "" : undefined} data-depth={(0.15 + Math.min(0.6, i * 0.12)).toFixed(2)} style={spans(sizes(WIDGETS[w.type], w))}><Face w={w} /></section>)}
    {!list.length && <section className="tile gap blank"><h2>This page is empty</h2><p className="soft">Put any habit, number or list on it, in the order you like.</p><button className="btn act self" onClick={() => set({ pick: null, add: true })}>Add the first tile</button></section>}</div>
    {list.length > 0 && <p className="arrangeline" data-depth=".8"><button ref={button} className="textlink" onClick={() => set({ pick: list[list.length - 1].id })}><Icon name="arrange" size={18} />Arrange this page</button></p>}</>;
  return mode ? <Suspense fallback={plain}><Arrange pageId={pageId} pick={mode.pick} add={mode.add} done={() => set(null)} /></Suspense> : plain;
}
