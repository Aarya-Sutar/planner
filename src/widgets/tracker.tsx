"use client";
import { useMemo } from "react";
import { useToday } from "@/components/board";
import { useEditor } from "@/components/editor";
import { useLiving } from "@/components/living";
import { useToast } from "@/components/ui";
import { tapHabit } from "@/lib/actions";
import { addDays, dayName, near, span, weekday, weekStart, type Day } from "@/lib/day";
import { money } from "@/lib/money";
import type { Entry, Tracker } from "@/lib/schema";
import { useSession } from "@/lib/session";
import { group, measure, reading, scheduledOn, scored, standing, toneOf } from "@/lib/trackers";
import type { WidgetProps } from "./registry";
export const VIEWS = ["tick", "ring", "bars", "line", "heat", "number", "grid"] as const; export type View = (typeof VIEWS)[number];
/** What a day comes to: the last reading for a weight or a rating, the sum for anything that adds up. */
export const dayValue = (t: Tracker, e: Entry[]) => (reading(t) ? ([...e].filter(x => x.value > 0).sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0) || a.created_at.localeCompare(b.created_at)).at(-1)?.value ?? 0) : e.reduce((a, x) => a + x.value, 0));
export function amount(t: Tracker, v: number) { if (t.kind === "duration") return span(v); if (t.kind === "money") return money(v); const n = v.toLocaleString("en-IN", { maximumFractionDigits: 1 }); if (t.kind === "rating") return `${n} of 5`; if (t.kind === "score") return t.goal ? `${n} of ${t.goal}` : n; return t.unit ? `${n} ${t.unit}` : n; }
/** The colour a value earns, when the tracker has colour bands. Under the first band it stays neutral. */
export const bandOf = (t: Tracker, v: number) => [...t.bands].sort((a, b) => b.from - a.from).find(b => v >= b.from);

export function TrackerView({ widget, settings }: WidgetProps) { const t = useToday().trackers.find(x => x.id === widget.tracker_id); return t ? <TrackerFace t={t} view={(settings.view as View) ?? "bars"} /> : <p className="soft">This tracker was removed.</p>; }
export function TrackerFace({ t, view, quiet = false }: { t: Tracker; view: View; quiet?: boolean }) {
  const { store } = useSession(), { entries, day, min, profile } = useToday(), { stage } = useLiving(), say = useToast(), edit = useEditor();
  const { days, s } = useMemo(() => { const d = group(entries.filter(e => e.tracker_id === t.id)) as Map<Day, Entry[]>; return { days: d, s: standing(t, d, day, profile.week_start) }; }, [entries, t, day, profile.week_start]);
  const today = days.get(day) ?? [], m = measure(t, today), v = dayValue(t, today), counted = t.kind === "count" || t.kind === "duration" || t.kind === "money" || reading(t), last = [...days.keys()].filter(d => days.get(d)!.some(e => e.value > 0)).sort().at(-1), tone = bandOf(t, v)?.color;
  const now = counted ? (t.direction === "record" ? (last ? amount(t, dayValue(t, days.get(last)!)) : "Nothing yet") : amount(t, v)) : m.kept ? "Done today" : "Not yet today";
  const back = (n: number) => Array.from({ length: n }, (_, i) => addDays(day, i - n + 1)), kept = s.slots.slice(-31).filter(x => x.state === "kept" || x.state === "tiny").length;
  const head = <div className="tilehead"><h2>{t.name}</h2><p className="soft num">{view === "number" && !(scored(t) && s.slots.length > 1) ? "" : scored(t) && s.slots.length > 1 ? `${s.streak > 1 ? `${s.streak} in a row, ` : ""}${Math.round(s.score * 100)}% steady` : now}</p></div>;
  const share = counted && t.goal ? Math.min(1, v / t.goal) : m.value;
  const cell = (d: Day) => { const e = days.get(d) ?? [], q = measure(t, e), x = dayValue(t, e), b = bandOf(t, x); return <i key={d} title={`${dayName(d).date}: ${counted ? amount(t, x) : q.kept ? "kept" : "not kept"}`} style={d > day || d < t.started_on ? { background: "transparent" } : e.length && (q.value > 0 || x > 0) ? { background: b?.color ?? (t.bands.length ? undefined : "var(--tone)"), opacity: t.bands.length ? 1 : q.tiny ? 0.55 : Math.max(0.35, q.value) } : undefined} />; };
  let body: React.ReactNode;
  if (view === "tick") body = <button className="rowt" role="checkbox" aria-checked={m.kept} onClick={async e => { const el = e.currentTarget, r = await tapHabit(store, t, today, day, min, false); if (r.on && r.act) stage?.flyFrom(el, r.act); else say(`${t.name} cleared.`, r.undo); }}><span className="box"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.500l3.300 3.200L13 4.800" /></svg></span><span className="tname">{t.goal_label || t.name}</span></button>;
  else if (view === "ring") body = <div className="tring" role="img" aria-label={`${now}, ${Math.round(share * 100)}% of the goal`}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--sunk)" strokeWidth="13" /><circle cx="50" cy="50" r="40" fill="none" stroke={tone ?? "var(--tone)"} strokeWidth="13" pathLength="1" strokeDasharray={`${share} 1`} transform="rotate(-90 50 50)" /></svg><span className="num">{now}</span></div>;
  else if (view === "number") body = <p className="wide big num push">{now}</p>;
  else if (view === "heat") { const weeks = 20, first = addDays(weekStart(day, profile.week_start), -7 * (weeks - 1)); body = <div className="heat" style={{ gridTemplateColumns: `repeat(${weeks},1fr)` }} role="img" aria-label={`Kept ${kept} of the last ${Math.min(31, s.slots.length)} times. ${now}.`}>{Array.from({ length: weeks * 7 }, (_, i) => cell(addDays(first, i)))}</div>; }
  else if (view === "grid") body = <div className="gridrow" role="img" aria-label={`The last 14 days of ${t.name}`}>{back(14).map(d => <span key={d}>{cell(d)}<small className={d === day ? "" : "soft"}>{"MTWTFSS"[weekday(d) - 1]}</small></span>)}</div>;
  else { const list = back(14), vals = list.map(d => (counted ? dayValue(t, days.get(d) ?? []) : measure(t, days.get(d) ?? []).value)), top = Math.max(t.direction === "record" ? 0 : (t.goal ?? 1), ...vals, 1e-9);
    if (view === "line") { const pts = list.map((d, i) => ({ i, v: vals[i], has: days.has(d) })).filter(p => p.has), lo = Math.min(...pts.map(p => p.v), t.direction === "record" ? Infinity : 0), hi = Math.max(...pts.map(p => p.v), lo + 1e-9), y = (q: number) => 92 - ((q - lo) / (hi - lo || 1)) * 78; body = pts.length > 1 ? <svg className="tline" viewBox="0 0 280 100" preserveAspectRatio="none" role="img" aria-label={`${t.name}, from ${amount(t, pts[0].v)} to ${amount(t, pts.at(-1)!.v)} over the last 14 days`}><polyline points={pts.map(p => `${10 + p.i * 20},${y(p.v)}`).join(" ")} fill="none" stroke="var(--tone)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg> : <p className="soft">Two entries make a line. There {pts.length === 1 ? "is one" : "are none"} in the last 14 days.</p>; }
    else body = <div className="bars" role="img" aria-label={`${t.name} over the last 14 days. Today: ${now}.`}>{list.map((d, i) => <span key={d}><b style={{ height: `${(vals[i] / top) * 100}%`, background: t.bands.length ? (bandOf(t, vals[i])?.color ?? "var(--line-strong)") : "var(--tone)" }} /><small className={d === day ? "" : "soft"}>{"MTWTFSS"[weekday(d) - 1]}</small></span>)}</div>; }
  const logs = !quiet && (view !== "tick" || !scored(t));
  return <div className="tface" data-area={toneOf(t)}>{head}{body}{logs && <div className="tfoot"><p className="soft num segtext">{scheduledOn(t, day) && counted && scored(t) && view !== "number" && view !== "ring" ? `${now} ${t.schedule.type === "week" ? "" : "today"}${t.goal_label ? `, goal ${t.goal_label}` : ""}`.replace(" ,", ",") : !scored(t) && last && view !== "number" ? `${now}, ${near(last, day)}` : !scored(t) && last ? near(last, day) : scored(t) && counted ? t.goal_label : ""}</p><button className="btn solid logbtn" aria-label={`Log ${t.name}`} onClick={() => edit({ t: "log", row: t })}>Log</button></div>}</div>;
}
