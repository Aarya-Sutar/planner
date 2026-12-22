"use client";
import { useSyncExternalStore } from "react";
import { useToday } from "@/components/board";
import { sizes, WIDGETS } from "./registry";
const q = "(max-width: 899px)", watch = (f: () => void) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
export const usePhone = () => useSyncExternalStore(watch, () => matchMedia(q).matches, () => false);
/** Lays out one page. Phone and laptop keep their own order and sizes. */
export function WidgetGrid({ pageId }: { pageId: string }) {
  const { widgets } = useToday(), phone = usePhone(), list = widgets.filter(w => w.page_id === pageId && !w.hidden).sort((a, b) => (phone ? a.phone_position - b.phone_position : a.position - b.position));
  if (!list.length) return <p className="empty">There is nothing on this page yet.</p>;
  return <div className="tiles">{list.map((w, i) => { const d = WIDGETS[w.type]; if (!d) return null; const s = sizes(d, w); return <section key={w.id} className={`tile ${d.tile}`} data-widget={w.type} data-depth={(0.15 + Math.min(0.6, i * 0.12)).toFixed(2)} style={{ "--lw": s.laptop.w, "--lh": s.laptop.h, "--pw": s.phone.w } as React.CSSProperties}><d.View widget={w} settings={d.settings.parse(w.settings)} /></section>; })}</div>;
}
