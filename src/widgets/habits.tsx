"use client";
import { useToday } from "@/components/board";
import { useEditor } from "@/components/editor";
import { useLiving } from "@/components/living";
import { useToast } from "@/components/ui";
import { tapHabit } from "@/lib/actions";
import type { Habit } from "@/lib/board";
import { time } from "@/lib/day";
import { useSession } from "@/lib/session";
import { hours, toneOf } from "@/lib/trackers";
import { amount } from "./tracker";
export function Habits() {
  const t = useToday(), edit = useEditor();
  return <><div className="tilehead"><h2>Habits today</h2>{t.habits.some(h => h.standing.slots.some(s => s.state !== "open")) && <p className="soft num">{t.streak > 1 ? `${t.streak} days in a row, ` : ""}{Math.round(t.score * 100)}% steady</p>}</div>
    {t.habits.length ? <ul className="planks">{t.habits.map(h => <Plank key={h.tracker.id} h={h} />)}</ul> : t.trackers.some(x => !x.hidden) ? <p className="empty">No habits are due today.</p> : <div className="tile gap"><p className="soft">Start with one that takes less than five minutes, right after something you already do.</p><button className="btn solid self" onClick={() => edit({ t: "habit" })}>Add your first habit</button></div>}</>;
}
function Plank({ h }: { h: Habit }) {
  const edit = useEditor(), { store } = useSession(), { day, min } = useToday(), { stage } = useLiving(), say = useToast(), { tracker: t } = h, last = h.today[h.today.length - 1];
  const past = h.standing.slots.filter(s => s.state !== "open").slice(-12), kept = past.filter(s => s.state === "kept" || s.state === "tiny").length, tiny = t.tiny_label && !h.kept && h.level === 0;
  const ask = hours(t), much = h.today.reduce((a, e) => a + e.value, 0), goal = ask && much > 0 ? `${amount(t, much)}${h.kept && !h.tiny ? "" : ` of ${amount(t, t.goal ?? 0)}`}` : h.kept ? (h.tiny ? `${t.tiny_label || "Small version"}, ${time(last?.minute ?? min)}` : `Done ${time(last?.minute ?? min)}`) : h.level > 0 && t.kind === "ticks" ? `${t.parts.filter(p => h.today.some(e => e.part === p)).join(", ")} done` : t.goal_label;
  const tap = async (e: React.MouseEvent<HTMLElement>, small: boolean) => { const el = e.currentTarget, r = await tapHabit(store, t, h.today, day, min, small); if (r.on && r.act) stage?.flyFrom(el, r.act); else say(`${t.name} cleared.`, r.undo); };
  const face = <div className="face"><div className="words"><p className="pname">{t.name}</p><p className="pgoal">{goal}</p></div><div className="grain">{past.map(s => <i key={s.day} data-s={s.state} style={{ "--v": s.state === "tiny" ? 0.55 : Math.max(0.16, s.value) } as React.CSSProperties} />)}</div></div>;
  return <li className="plank" data-area={toneOf(t)} style={{ "--level": h.level, "--room-for-btn": tiny ? "118px" : "0px" } as React.CSSProperties}>
    <div className="fillup" /><div className="layer" aria-hidden="true">{face}</div><div className="layer over" aria-hidden="true">{face}</div>
    {ask ? <button className="hit" aria-haspopup="dialog" aria-label={`${t.name}${goal ? ", " + goal : ""}. Write down how long.${past.length ? ` Kept ${kept} of the last ${past.length}.` : ""}`} onClick={() => edit({ t: "log", row: t })} /> :
    <button className="hit" role="checkbox" aria-checked={h.kept ? true : h.level > 0 ? "mixed" : false} aria-label={`${t.name}${goal ? ", " + goal : ""}${past.length ? `. Kept ${kept} of the last ${past.length}.` : ""}`} onClick={e => tap(e, false)} />}
    {tiny && <button className="tinybtn" aria-label={`${t.name}, just ${t.tiny_label}`} onClick={e => tap(e, true)}>Just {t.tiny_label}</button>}</li>;
}
