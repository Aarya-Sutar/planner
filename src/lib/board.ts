/* Everything Today needs, worked out from the rows in one place. Pure, so it can be tested without a screen. */
import type { Act, Past } from "@/living/stage";
import { addDays, daysBetween, localNow, monthStart, type Clock, type Day } from "./day";
import { safeToSpend, type SafeToSpend } from "./money";
import { nextThings, type Next } from "./next";
import { occurrences } from "./repeat";
import type { Entry, Row, Tracker } from "./schema";
import { dueToday, group, measure, overall, scheduledOn, scored, standing, toneOf, type Standing } from "./trackers";
export interface Data { trackers: Tracker[]; entries: Entry[]; tasks: Row<"tasks">[]; events: Row<"events">[]; focus_sessions: Row<"focus_sessions">[]; transactions: Row<"transactions">[]; bills: Row<"bills">[]; day_closes: Row<"day_closes">[] }
export interface Habit { tracker: Tracker; days: Map<Day, Entry[]>; today: Entry[]; kept: boolean; tiny: boolean; level: number; standing: Standing }
export interface Board { habits: Habit[]; three: Row<"tasks">[]; events: Row<"events">[]; planned: Row<"tasks">[]; away: number; next: Next[]; acts: Act[]; history: Past[]; done: number; due: number; score: number; streak: number; money: SafeToSpend | null; spent: number; bills: number; closed: Row<"day_closes"> | null; mood: number | null; dayNumber: number }
const byDay = <T extends { day: Day }>(rows: T[]) => { const m = new Map<Day, T[]>(); for (const r of rows) (m.get(r.day) ?? m.set(r.day, []).get(r.day)!).push(r); return m; };
/* Closed days rarely change, so they are worked out once and kept until a row in them does. */
let kept: { key: string; value: Past[] } | null = null;
const remember = (key: string, make: () => Past[]) => (kept?.key === key ? kept : (kept = { key, value: make() })).value;
const mark = (rows: { edited_at: string; id: string }[]) => { let last = "", h = 0; for (const r of rows) { if (r.edited_at > last) last = r.edited_at; h = (Math.imul(h, 31) + r.id.charCodeAt(0) + r.id.charCodeAt(r.id.length - 1)) | 0; } return `${rows.length}:${last}:${h}`; };
const place = (a: { position: number }, b: { position: number }) => a.position - b.position;

export function habitBoard(trackers: Tracker[], entries: Entry[], day: Day, weekFirst = 1): Habit[] {
  const mine = new Map<string, Entry[]>(); for (const e of entries) (mine.get(e.tracker_id) ?? mine.set(e.tracker_id, []).get(e.tracker_id)!).push(e);
  return [...trackers].sort(place).map(tracker => {
    const days = group(mine.get(tracker.id) ?? []) as Map<Day, Entry[]>, today = days.get(day) ?? [], m = measure(tracker, today);
    return { tracker, days, today, kept: m.kept, tiny: m.tiny, level: m.tiny ? 0.5 : m.value, standing: standing(tracker, days, day, weekFirst) };
  });
}
export function buildBoard(d: Data, day: Day, min: number, clock: Clock, profile: Row<"profiles">): Board {
  const habits = habitBoard(d.trackers, d.entries, day, profile.week_start), due = habits.filter(h => dueToday(h.tracker, h.days, day, profile.week_start) && scored(h.tracker) && h.tracker.direction === "at_least");
  const three = d.tasks.filter(t => t.top_day === day).sort(place).slice(0, 3), events = occurrences(d.events, day, day), planned = d.tasks.filter(t => t.day === day && t.start_min != null && !t.parent_id).sort((a, b) => a.start_min! - b.start_min!), area = new Map(d.trackers.map(t => [t.id, toneOf(t)]));
  const actsOf = (e: Entry[], t: Row<"tasks">[], f: Row<"focus_sessions">[]): Act[] => [
    ...e.filter(x => x.value > 0 && area.has(x.tracker_id)).map(x => { const end = x.minute ?? 720; return { key: x.id, start: end - (x.minutes ?? 10), end, area: area.get(x.tracker_id)!, size: x.tiny ? 0.5 : 1 }; }),
    ...t.map(x => { const end = x.done_at ? localNow(new Date(x.done_at), clock).min : 720; return { key: x.id, start: end - (x.estimate_min ?? 10), end, area: x.area, size: 1 }; }),
    ...f.filter(x => !(x.tracker_id && e.some(y => y.tracker_id === x.tracker_id))).map(x => ({ key: x.id, start: x.start_min, end: x.start_min + x.seconds / 60, area: x.area, size: 1 }))];
  const live = habits.filter(h => h.tracker.counts_streak && scored(h.tracker) && h.tracker.direction === "at_least"), first = d.entries.reduce((a, e) => (e.day < a ? e.day : a), d.trackers.reduce((a, t) => (t.started_on < a ? t.started_on : a), day)), n = Math.max(0, daysBetween(first, day));
  const done = d.tasks.filter(t => t.done_day), on = (x: Day) => actsOf(d.entries.filter(e => e.day === x), done.filter(t => t.done_day === x), d.focus_sessions.filter(f => f.day === x));
  const history = remember([day, clock.timezone, clock.dayStartMin, first, mark(d.trackers), mark(d.entries.filter(e => e.day < day)), mark(done.filter(t => t.done_day! < day)), mark(d.focus_sessions.filter(f => f.day < day))].join("|"), () => {
    const eDay = byDay(d.entries), fDay = byDay(d.focus_sessions), tDay = byDay(done.map(t => ({ ...t, day: t.done_day! }))), out: Past[] = [];
    for (let i = Math.max(0, n - 365), x = addDays(first, i); i < n; i++, x = addDays(x, 1)) { const due = live.filter(h => scheduledOn(h.tracker, x)); out.push({ v: due.length ? due.filter(h => measure(h.tracker, h.days.get(x) ?? []).kept).length / due.length : 0.3, acts: actsOf(eDay.get(x) ?? [], tDay.get(x) ?? [], fDay.get(x) ?? []).map(a => [a.start, a.end, a.area]) }); }
    return out;
  });
  const month = monthStart(day), spent = d.transactions.filter(t => t.direction === "out" && !t.jar_id && t.day >= month && t.day <= day).reduce((a, t) => a + t.amount_paise, 0), bills = d.bills.filter(b => !b.paid_day && b.due_day.slice(0, 7) <= day.slice(0, 7)).reduce((a, b) => a + b.amount_paise, 0);
  const track = live.filter(h => h.standing.slots.length > 1);
  const acts = on(day); let away = 0; if (!acts.length && history.some(h => h.acts.length)) while (history[history.length - 1 - away] && !history[history.length - 1 - away].acts.length) away++;      // days in a row with nothing recorded
  return { habits: due, three, events, planned, away, acts, history, next: nextThings({ day, min, events, tasks: d.tasks, worked: new Map(d.focus_sessions.filter(f => f.task_id).reduce((m, f) => m.set(f.task_id!, (m.get(f.task_id!) ?? 0) + f.seconds / 60), new Map<string, number>())), habits: due.map(h => ({ tracker: h.tracker, done: h.kept })) }), done: due.filter(h => h.kept).length + three.filter(t => t.done_day).length, due: due.length + three.length,
    score: track.length ? track.reduce((a, h) => a + h.standing.score, 0) / track.length : 0, streak: overall(habits, day, profile.day_goal).streak, money: profile.budget_paise == null ? null : safeToSpend({ budget: profile.budget_paise, spent, billsDue: bills, day }), spent, bills, closed: d.day_closes.find(c => c.day === day && c.closed) ?? null, mood: d.day_closes.find(c => c.day === day)?.mood ?? null, dayNumber: n + 1 };
}
