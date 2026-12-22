"use client";
/* What can go on a page, drawn with the person's own numbers rather than pictures of someone else's. */
import { useState } from "react";
import { useToday } from "@/components/board";
import { useEditor } from "@/components/editor";
import { Pick } from "@/components/form";
import { Icon } from "@/components/icons";
import { Sheet } from "@/components/ui";
import { defaults, type New, type Row, type Tracker } from "@/lib/schema";
import { Face } from "./grid";
import { WIDGETS } from "./registry";
import type { View } from "./tracker";
type W = Row<"widgets">;
export const VIEW_NAMES: Record<View, string> = { tick: "One tap", ring: "Ring", bars: "Bars", line: "Line", heat: "Heatmap", number: "Number", grid: "Two weeks" };
/** The views that say something for this kind of tracker. */
export const viewsFor = (t: Tracker): View[] => (t.kind === "number" || t.kind === "rating" || t.kind === "score" ? ["line", "number", "heat"] : t.direction === "record" ? ["bars", "number", "heat"] : t.kind === "count" || t.kind === "duration" || t.kind === "money" ? ["bars", "ring", "number", "heat", "grid"] : ["heat", "grid", "tick"]);
const fake = (type: string, tracker_id: string | null = null, settings = {}) => ({ ...defaults("widgets"), id: `preview-${type}`, page_id: "", type, tracker_id, settings }) as unknown as W;
export function Gallery({ open, shut, here, put, drop, nameOf }: { open: boolean; shut: () => void; here: W[]; put: (w: New<"widgets">) => void; drop: (w: W) => void; nameOf: (w: W) => string }) {
  const t = useToday(), edit = useEditor(), away = here.filter(w => w.hidden), on = new Set(here.map(w => w.type)), rest = Object.entries(WIDGETS).filter(([k, d]) => !d.needsTracker && !on.has(k)), list = t.trackers.filter(x => !x.hidden).sort((a, b) => a.position - b.position), [id, pick] = useState(""), one = list.find(x => x.id === id) ?? list[0], [view, show] = useState<View | null>(null), views = one ? viewsFor(one) : [], v = view && views.includes(view) ? view : views[0];
  return <Sheet open={open} onClose={shut} title="Add a tile" className="gallery"><div className="gap">
    {away.length > 0 && <section><h3 className="lab">Hidden on this page</h3><ul className="rows">{away.map(w => <li key={w.id} className="withbin"><span className="tname">{nameOf(w)}</span><button className="btn plain" onClick={() => put({ id: w.id })}>Put back</button><button className="iconbtn" aria-label={`Remove ${nameOf(w)} from this page`} onClick={() => drop(w)}><Icon name="bin" /></button></li>)}</ul></section>}
    {one ? <section className="gap tight2"><h3 className="lab">Something you track</h3><Pick label="Which one" value={one.id} set={pick} options={list.map(x => [x.id, x.name] as const)} /><div className="chips" role="group" aria-label="Show as">{views.map(x => <button key={x} type="button" className="chip" aria-pressed={x === v} onClick={() => show(x)}>{VIEW_NAMES[x]}</button>)}</div><div className="tile sample" inert><Face key={one.id + v} w={fake("tracker", one.id, { view: v })} /></div><button className="btn solid" onClick={() => put({ type: "tracker", tracker_id: one.id, settings: { view: v }, ...WIDGETS.tracker.start })}>Add {one.name}</button></section> : null}
    <button className="textlink self" onClick={() => { shut(); edit({ t: "habit" }); }}>Track something new</button>
    {rest.length > 0 && <section><h3 className="lab">Ready made</h3><ul className="samples">{rest.map(([k, d]) => <li key={k}><div className="samplehead"><p><b>{d.name}</b><span className="soft">{d.about}</span></p><button className="btn solid" aria-label={`Add ${d.name}`} onClick={() => put({ type: k, ...d.start })}>Add</button></div><div className={`tile sample ${d.tile}`} inert><Face w={fake(k)} /></div></li>)}</ul></section>}
  </div></Sheet>;
}
