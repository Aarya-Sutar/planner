"use client";
/* One habit, day by day: a year of squares, stronger when more was done, and the last month as columns with the real amounts. */
import { useMemo, useState } from "react";
import type { Habit } from "@/lib/board";
import { addDays, dayName, daysBetween, monthName, short, weekday, weekStart, type Day } from "@/lib/day";
import { useProfile } from "@/lib/session";
import { shade, shadesOf, shareShade } from "@/lib/shade";
import { adds, measure, toneOf } from "@/lib/trackers";
import { useToday } from "@/components/board";
import { Columns, useWidth } from "@/components/charts";
import { useEditor } from "@/components/editor";
import { Pick } from "@/components/form";
import { Icon } from "@/components/icons";
import { amount, dayValue } from "@/widgets/tracker";
import { shareOf } from "./share";
const ALL = "all";
export function DayCalendar({ habits, more, open }: { habits: Habit[]; more: Habit[]; open: (d: Day, id?: string) => void }) {
  const t = useToday(), edit = useEditor(), { profile, save } = useProfile(), [ref, w] = useWidth(), [back, turn] = useState(0), [hover, over] = useState<number | null>(null), [picked, pick] = useState<Day>(t.day);
  const list = [...habits, ...more], keys = [...(habits.length > 1 ? [ALL] : []), ...list.map(h => h.tracker.id)], kept = profile.settings.calendar as string | undefined, id = kept && keys.includes(kept) ? kept : (list.find(h => adds(h.tracker) && h.tracker.direction !== "at_most")?.tracker.id ?? keys[0]), one = list.find(h => h.tracker.id === id), x = one?.tracker, sums = !!x && adds(x);
  const phone = w > 0 && w < 640, weeks = phone ? 26 : 53, end = addDays(t.day, -back * weeks * 7), start = addDays(weekStart(end, t.profile.week_start), -(weeks - 1) * 7), n = Math.min(weeks * 7, daysBetween(start, t.day) + 1);
  const days = useMemo(() => Array.from({ length: n }, (_, i) => addDays(start, i)), [start, n]), all = useMemo(() => (one && sums ? new Map([...one.days].map(([d, e]) => [d, dayValue(one.tracker, e)])) : new Map<Day, number>()), [one, sums]), sh = useMemo(() => (x ? shadesOf(x, [...all.values()]) : null), [x, all]);
  const did = (d: Day): { color?: string; words: string } => {
    if (!one || !x) { const s = shareOf(habits, d); return s ? { color: shareShade(s.done / s.due), words: `${s.done} of ${s.due} done` } : { words: "Nothing due" }; }
    if (sums) { const v = all.get(d) ?? 0; return { color: shade(sh!, v), words: v > 0 ? amount(x, v) : "Nothing" }; }
    const m = measure(x, one.days.get(d) ?? []); return m.value > 0 && one.days.has(d) ? { color: shareShade(m.tiny ? 0.5 : m.value), words: m.tiny ? "Small version" : m.kept ? "Done" : "Part done" } : { words: "Not done" };
  };
  const looks = useMemo(() => days.map(did), [days, one, all, sh, habits]);      // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return null;
  const at = hover ?? days.indexOf(picked), i = at < 0 || at >= n ? n - 1 : at, d = days[i], now = looks[i], gut = 34, cell = Math.min(26, Math.max(0, w - gut) / weeks), gap = Math.max(1.5, cell * 0.12), H = cell * 7 + 24, had = days.filter((_, k) => looks[k].color), total = sums ? had.reduce((a, q) => a + all.get(q)!, 0) : 0, first = list.flatMap(h => [...h.days.keys()]).reduce((a, b) => (b < a ? b : a), t.day), last = days[n - 1];
  const find = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), k = Math.floor((e.clientX - r.left - gut) / cell) * 7 + Math.min(6, Math.max(0, Math.floor((e.clientY - r.top) / cell))); return e.clientX - r.left < gut || k >= n ? null : k; };
  const key = (e: React.KeyboardEvent) => { const by = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); over(null); pick(days[Math.max(0, Math.min(n - 1, i + by))]); } else if (e.key === "Home" || e.key === "End") { e.preventDefault(); over(null); pick(e.key === "Home" ? days[0] : last); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(d, x?.id); } };
  const when = (q: Day) => (q === t.day ? "today" : `${dayName(q).weekday} ${short(q)}${q.slice(0, 4) === t.day.slice(0, 4) ? "" : ` ${q.slice(0, 4)}`}`), chosen = days.includes(picked) ? picked : last, wrote = !!looks[days.indexOf(chosen)].color;
  const swatches: [string | undefined, string][] = sums ? [[undefined, "None"], [sh!.under, `Under ${amount(x!, sh!.steps[0].from)}`], ...sh!.steps.map((s, k, a): [string, string] => [s.color, `${amount(x!, s.from)}${k === a.length - 1 ? " or more" : ""}`])] : x ? [[undefined, "Not done"], ...(x.tiny_label ? [[shareShade(0.5), "Small version"] as [string | undefined, string]] : []), [shareShade(1), "Done"]] : [[undefined, "None"], [shareShade(0.1), "Some"], [shareShade(0.5), "Half"], [shareShade(0.75), "Most"], [shareShade(1), "All"]];
  const recent = sums ? Array.from({ length: phone ? 14 : 30 }, (_, k) => addDays(end, k - (phone ? 13 : 29))) : [], goal = x && x.direction !== "record" && x.schedule.type !== "week" ? (x.goal ?? undefined) : undefined;
  return <div className="daycal" data-area={x ? toneOf(x) : undefined}>
    <div className="toolbar"><h2 className="period num">{phone ? "Day by day" : "A year, day by day"}</h2><div className="stepper"><button className="iconbtn" aria-label="Earlier days" disabled={start <= first} onClick={() => turn(back + 1)}><Icon name="left" /></button><button className="iconbtn" aria-label="Later days" disabled={!back} onClick={() => turn(back - 1)}><Icon name="right" /></button></div>
      {keys.length > 1 && <div className="calpick"><Pick label="Show" value={id} set={v => void save({ settings: { ...profile.settings, calendar: v } })} options={keys.map(k => [k, k === ALL ? "All habits together" : list.find(h => h.tracker.id === k)!.tracker.name] as const)} /></div>}</div>
    <div className="calread num"><p><b>{now.words}</b> <span className="soft">{when(d)}</span></p><button className="btn plain" onClick={() => open(chosen, x?.id)} aria-label={`${wrote ? "Change" : "Write down"} ${x ? x.name : "habits"}, ${when(chosen)}`}>{wrote ? "Change" : "Write it down"}</button></div>
    <div className="chart" ref={ref}><div className="calplot" role="slider" tabIndex={0} aria-label={`${x ? x.name : "All habits"}, day by day. Arrow keys move, enter opens the day.`} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={i} aria-valuetext={`${when(d)}, ${now.words}`} style={{ height: H }} onKeyDown={key} onPointerDown={e => { const k = find(e); if (k != null) { pick(days[k]); over(null); } }} onPointerMove={e => { if (e.pointerType === "mouse") over(find(e)); }} onPointerLeave={() => over(null)}>
      {w > 0 && <svg width={w} height={H} aria-hidden="true">{[0, 2, 4].map(r => <text key={r} x="0" y={r * cell + cell * 0.72}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][weekday(days[r]) - 1]}</text>)}
        {days.map((q, k) => <rect key={q} x={gut + Math.floor(k / 7) * cell} y={(k % 7) * cell} width={cell - gap} height={cell - gap} rx={Math.min(4, cell * 0.2)} style={{ fill: looks[k].color ?? "var(--sunk)" }} />)}
        {days.map((q, k) => (q.endsWith("-01") && Math.floor(k / 7) < weeks - 1 ? <text key={q} x={gut + Math.floor(k / 7) * cell} y={H - 4}>{monthName(q)}</text> : null))}
        <rect x={gut + Math.floor(i / 7) * cell} y={(i % 7) * cell} width={cell - gap} height={cell - gap} rx={Math.min(4, cell * 0.2)} fill="none" stroke="var(--ink)" strokeWidth="2" /></svg>}</div></div>
    <div className="calfoot num"><ul className="calkey" aria-label="What the shades mean">{swatches.map(([c, name]) => <li key={name}><i style={{ background: c ?? "var(--sunk)" }} />{name}</li>)}</ul><p className="soft">{had.length === 0 ? "Nothing here yet. Each day you write down fills a square." : sums ? `${amount(x!, total)} over ${had.length} ${had.length === 1 ? "day" : "days"}, about ${amount(x!, Math.round(total / had.length))} each` : `${had.length} ${had.length === 1 ? "day" : "days"} with something done`}</p></div>
    {sums && had.length > 0 && <div className="calcols"><h3 className="lab">{phone ? "Two weeks" : "30 days"}{back ? ` to ${short(end)}` : ""}{goal ? `, the dotted line is ${x!.direction === "at_most" ? "the most" : "the goal"}` : ""}</h3><Columns key={`${id}${end}`} name={`${x!.name}, day by day`} height={170} cols={recent.map(q => ({ key: q, label: String(Number(q.slice(8))), long: when(q), v: [all.get(q) ?? null] }))} series={[{ name: x!.name, color: "var(--g3)" }]} show={v => amount(x!, v)} tint={v => shade(sh!, v)} goal={goal} axis={x!.kind === "duration" && Math.max(...recent.map(q => all.get(q) ?? 0), goal ?? 0) >= 60 ? 60 : x!.kind === "money" ? 100 : 1} /></div>}
    {more.some(h => h.tracker.id === id) && <button className="textlink self" onClick={() => edit({ t: "habit", row: x })}>Edit {x!.name}</button>}
  </div>;
}
