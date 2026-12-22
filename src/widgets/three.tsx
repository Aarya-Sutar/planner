"use client";
import { useState } from "react";
import { useToday } from "@/components/board";
import { useDayEnds } from "@/components/closing";
import { Check } from "@/components/icons";
import { useLiving } from "@/components/living";
import { useToast } from "@/components/ui";
import { time } from "@/lib/day";
import type { Row } from "@/lib/schema";
import { realNow, useSession } from "@/lib/session";
import { toggleTask } from "@/lib/tasks";
export function Three() {
  const { store } = useSession(), { three, day, min } = useToday(), { stage } = useLiving(), say = useToast(), [text, type] = useState(""), { plan } = useDayEnds();
  const tap = async (e: React.MouseEvent<HTMLElement>, t: Row<"tasks">) => {
    const el = e.currentTarget.querySelector<HTMLElement>(".box")!;
    const r = await toggleTask(store, t, day, min, realNow()); if (r.act) stage?.flyFrom(el, r.act); else say(`${t.title} is open again.`, r.undo);
  };
  const add = async (e: React.FormEvent) => { e.preventDefault(); const title = text.trim(); if (!title) return; type(""); await store.save("tasks", { title, top_day: day, position: Math.max(-1, ...three.map(t => t.position)) + 1 }); };
  const when = (t: Row<"tasks">) => [t.due_day === day && t.due_min != null ? `Due ${time(t.due_min)}` : "", t.estimate_min ? `${t.estimate_min} min` : ""].filter(Boolean).join(", ");
  return <><div className="tilehead"><h2>Top three</h2><button className="textlink tightlink" onClick={plan}>{three.length ? "Change them" : "Pick from your tasks"}</button></div><ul className="rows">{three.map(t => <li key={t.id}><button className="rowt" role="checkbox" aria-checked={!!t.done_day} data-area={t.area} onClick={e => tap(e, t)}><span className="box"><Check /></span><span><span className="tname">{t.title}</span>{!t.done_day && when(t) && <span className="soft twhen num">{when(t)}</span>}</span></button></li>)}</ul>
    {three.length < 3 && <form className="addrow" onSubmit={add}><label className="sr" htmlFor="add-three">Add one of today&apos;s three</label><input id="add-three" className="input" value={text} onChange={e => type(e.target.value)} maxLength={200} placeholder={three.length ? "Add another" : "What matters most today?"} autoComplete="off" enterKeyHint="done" /><button className="btn solid" disabled={!text.trim()}>Add</button></form>}</>;
}
