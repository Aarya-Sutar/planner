/* Everything that can be drawn over time, as plain numbers by day. */
import type { useToday } from "@/components/board";
import { addDays, daysInMonth, monthStart, span, weekStart, type Day } from "@/lib/day";
import { flag, linked } from "@/lib/links";
import { patterns, type Amount, type Pattern } from "@/lib/patterns";
import type { AreaName, Row } from "@/lib/schema";
import { byWeek, group, measure, scored, slots } from "@/lib/trackers";
import { amount } from "@/widgets/tracker";
import { short } from "@/components/charts";
type Today = ReturnType<typeof useToday>;
export interface Measure { key: string; name: string; area: AreaName; at: Map<Day, number>; how: "sum" | "mean" | "share"; show: (v: number) => string; line?: boolean }
export interface Raw { focus: Row<"focus_sessions">[]; reads: Row<"reading_sessions">[]; books: Row<"reading_items">[]; moves: Row<"workouts">[]; spent: Row<"transactions">[]; closes: Row<"day_closes">[] }
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), percent = (v: number) => `${Math.round(v * 100)}%`;
const adds = (list: { day: Day; v: number }[], to: Day) => { const m = new Map<Day, number>(); for (const x of list) if (x.day <= to) m.set(x.day, (m.get(x.day) ?? 0) + x.v); return m; };
/** 1 for a day a habit was kept, 0 for a day it was due and was not. */
export function habitDays(t: Today, id: string): Map<Day, number> { const x = t.trackers.find(q => q.id === id)!, m = new Map<Day, number>(); for (const s of slots(x, group(t.entries.filter(e => e.tracker_id === id)), t.day, t.profile.week_start)) if (s.state !== "rest" && s.state !== "open") m.set(s.day, s.state === "kept" || s.state === "tiny" ? 1 : 0); return m; }
export function measuresOf(t: Today, r: Raw, show: (p: number) => string): Measure[] {
  const on = t.trackers.filter(x => !x.hidden).sort((a, b) => a.position - b.position), kept = new Map<Day, number[]>(), pages = new Set(r.books.filter(b => b.unit === "page").map(b => b.id)), out: Measure[] = []; for (const x of on.filter(x => scored(x) && !byWeek(x))) for (const [d, v] of habitDays(t, x.id)) if (d < t.day) { const a = kept.get(d); if (a) a.push(v); else kept.set(d, [v]); }
  out.push({ key: "habits", name: "Habits kept", area: "tasks", at: new Map([...kept].map(([d, v]) => [d, mean(v)])), how: "mean", show: percent }, { key: "mood", name: "Mood", area: "journal", at: new Map(r.closes.filter(c => c.mood != null).map(c => [c.day, c.mood! + 1])), how: "mean", show: v => `${v.toFixed(1)} of 5` },
    { key: "focus", name: "Focus", area: "focus", at: adds(r.focus.filter(s => s.kind !== "breathe").map(s => ({ day: s.day, v: s.seconds / 60 })), t.day), how: "sum", show: v => span(Math.round(v)) }, { key: "pages", name: "Pages read", area: "reading", at: adds(r.reads.filter(s => pages.has(s.reading_item_id)).map(s => ({ day: s.day, v: Math.max(0, s.to_at - s.from_at) })), t.day), how: "sum", show: v => `${Math.round(v)} ${Math.round(v) === 1 ? "page" : "pages"}` },
    { key: "moving", name: "Moving", area: "health", at: adds(r.moves.filter(w => w.kind !== "gym").map(w => ({ day: w.day, v: w.minutes ?? 0 })), t.day), how: "sum", show: v => span(Math.round(v)) }, { key: "spent", name: "Spent", area: "money", at: adds(r.spent.filter(x => x.direction === "out" && !x.jar_id).map(x => ({ day: x.day, v: x.amount_paise })), t.day), how: "sum", show: v => show(Math.round(v / 100) * 100) });
  for (const x of on) {
    const days = group(t.entries.filter(e => e.tracker_id === x.id && e.day <= t.day)), hide = flag(t.profile, "hideWeight") && x.id === linked("weight", t.trackers, t.profile)?.id, plain = x.kind === "tick" || x.kind === "ticks" || x.kind === "choice";
    if (plain && (byWeek(x) || !scored(x))) out.push({ key: x.id, name: x.name, area: x.area, at: new Map([...days].map(([d, e]) => [d, measure(x, e).kept ? 1 : 0])), how: "sum", show: v => (Math.round(v) === 1 ? "Once" : `${Math.round(v)} times`) });
    else if (plain) out.push({ key: x.id, name: x.name, area: x.area, at: habitDays(t, x.id), how: "share", show: percent });
    else { const line = x.kind === "number" || x.kind === "rating" || x.kind === "score"; out.push({ key: x.id, name: x.name, area: x.area, at: new Map([...days].map(([d, e]) => [d, line ? mean(e.map(q => q.value)) : e.reduce((a, q) => a + q.value, 0)] as const).filter(([, v]) => !line || v > 0)), how: line ? "mean" : "sum", line, show: v => (hide ? "Hidden" : amount(x, Math.round(v * 10) / 10)) }); }
  }
  return out;
}
export interface Span { key: string; label: string; long: string; from: Day; to: Day }
export const weeksBack = (day: Day, n: number, first: number): Span[] => { const w = weekStart(day, first); return Array.from({ length: n }, (_, i) => { const from = addDays(w, (i - n + 1) * 7); return { key: from, label: short(from), long: i === n - 1 ? "this week" : `week of ${short(from)}`, from, to: addDays(from, 6) }; }); };
export const monthsBack = (day: Day, n: number): Span[] => { const out: Span[] = []; let m = monthStart(day); for (let i = 0; i < n; i++) { const name = short(m).split(" ")[1]; out.unshift({ key: m, label: name, long: i ? `${name} ${m.slice(0, 4)}` : "this month", from: m, to: addDays(m, daysInMonth(m) - 1) }); m = monthStart(addDays(m, -1)); } return out; };
export function over(m: Measure, s: Span): number | null { const v: number[] = []; for (let d = s.from; d <= s.to; d = addDays(d, 1)) { const x = m.at.get(d); if (x !== undefined) v.push(x); } return v.length ? (m.how === "sum" ? v.reduce((a, b) => a + b, 0) : mean(v)) : null; }
/** What tends to happen on the same days. A day with nothing logged counts as nothing, once logging has begun. */
export function patternsOf(t: Today, all: Measure[]): Pattern[] {
  const read = linked("reading", t.trackers, t.profile)?.id, yes = t.trackers.filter(x => !x.hidden && scored(x) && x.schedule.type !== "week" && x.schedule.type !== "perWeek").map(x => ({ x, days: habitDays(t, x.id) })), verbs: Record<string, string> = { mood: "feel", focus: "focus", pages: "read", moving: "move", spent: "spend" }, out: Pattern[] = [];
  for (const [key, verb] of Object.entries(verbs)) {
    const m = all.find(x => x.key === key); if (!m?.at.size) continue; let at = m.at; if (m.how === "sum") { const first = [...m.at.keys()].reduce((a, b) => (b < a ? b : a)); at = new Map(); for (let d = first; d < t.day; d = addDays(d, 1)) at.set(d, m.at.get(d) ?? 0); }
    const a: Amount = { verb, at, show: key === "mood" ? v => v.toFixed(1) : m.show, mood: key === "mood" }; out.push(...patterns(yes.filter(h => !(key === "pages" && h.x.id === read)).map(h => ({ name: h.x.name, on: new Map([...h.days].filter(([d]) => d < t.day).map(([d, v]) => [d, v === 1])) })), [a]));
  }
  return out.sort((p, q) => q.gap - p.gap).slice(0, 6);
}
