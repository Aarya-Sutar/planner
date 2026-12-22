/* The tracker engine: is it due, was it kept, how consistent, how long a streak. Pure functions, no dates from the system clock. */
import { addDays, daysBetween, weekStart, weekday, type Day } from "./day";
import { AREA_KEYS } from "./areas";
import type { AreaName, Entry, Tracker } from "./schema";

const M = 0.5 ** (1 / 13);            // a perfect daily habit reaches about 80% in a month
const RESTS = 2, REST_WINDOW = 30;    // two rest days per 30 days, used automatically
export type State = "kept" | "tiny" | "partial" | "missed" | "rest" | "open";
export interface Slot { day: Day; value: number; state: State }
type E = Pick<Entry, "day" | "value" | "tiny" | "part">;
const sum = (e: E[]) => e.reduce((a, x) => a + x.value, 0);

/** The dye a tracker uses: the one picked for it, or its area's. */
export const toneOf = (t: Pick<Tracker, "accent" | "area">): AreaName => (AREA_KEYS.includes(t.accent as AreaName) ? (t.accent as AreaName) : t.area);
/** Kinds where a day holds one reading, such as a weight, rather than an amount that adds up. */
export const reading = (t: Pick<Tracker, "kind">) => t.kind === "number" || t.kind === "rating" || t.kind === "score";
/** Kinds where a day's entries add up to an amount. */
export const adds = (t: Pick<Tracker, "kind">) => t.kind === "duration" || t.kind === "count" || t.kind === "money";
/** Time that is counted in hours. One tap should not claim a whole day of it, so it asks how long instead. */
export const hours = (t: Pick<Tracker, "kind" | "goal" | "direction">) => t.kind === "duration" && t.direction !== "at_most" && (t.goal ?? 240) >= 60;
export const scored = (t: Tracker) => t.direction !== "record" && t.schedule.type !== "any";
export const byWeek = (t: Tracker) => t.schedule.type === "perWeek" || t.schedule.type === "week";
export function scheduledOn(t: Tracker, d: Day): boolean {
  if (d < t.started_on) return false;
  return t.schedule.type === "weekdays" ? t.schedule.days.includes(weekday(d)) : t.schedule.type !== "any";
}
/** How much of the goal these entries amount to, from 0 to 1, and whether that counts as kept. */
export function measure(t: Tracker, e: E[]): { value: number; kept: boolean; tiny: boolean } {
  if (t.direction === "at_most") { const s = sum(e), g = t.goal ?? 0; return s <= g ? { value: 1, kept: true, tiny: false } : { value: g / s, kept: false, tiny: false }; }
  if (!e.length) return { value: 0, kept: false, tiny: false };
  if (t.kind === "ticks") { const n = Math.max(1, t.parts.length), v = new Set(e.filter(x => x.value > 0).map(x => x.part)).size / n; return { value: Math.min(1, v), kept: v >= 1, tiny: false }; }
  if (t.kind === "tick" || t.kind === "rating" || t.kind === "choice" || t.kind === "score") { const on = e.some(x => x.value > 0), tiny = on && e.every(x => x.tiny || x.value <= 0); return { value: on ? 1 : 0, kept: on, tiny }; }
  const s = sum(e), g = t.goal ?? 0;
  if (s <= 0) return { value: 0, kept: false, tiny: false };
  if (s >= g) return { value: 1, kept: true, tiny: false };
  if ((t.tiny_goal != null && s >= t.tiny_goal) || e.some(x => x.tiny)) return { value: 1, kept: true, tiny: true };   // the small version is a kept day
  return { value: s / g, kept: false, tiny: false };
}
export function group(entries: readonly E[]): Map<Day, E[]> { const m = new Map<Day, E[]>(); for (const e of entries) { const a = m.get(e.day); if (a) a.push(e); else m.set(e.day, [e]); } return m; }

/** One slot per scheduled day, or per week for weekly goals, from the start until today. */
export function slots(t: Tracker, days: Map<Day, E[]>, today: Day, firstDay = 1): Slot[] {
  if (!scored(t) || today < t.started_on) return [];
  const out: Slot[] = [];
  const judge = (day: Day, m: ReturnType<typeof measure>, open: boolean) => out.push({ day, value: m.value, state: m.kept && !(open && t.direction === "at_most") ? (m.tiny ? "tiny" : "kept") : open ? "open" : m.value > 0 ? "partial" : "missed" });
  if (byWeek(t)) {
    for (let w = weekStart(t.started_on, firstDay); w <= today; w = addDays(w, 7)) {
      const all: E[][] = []; for (let i = 0; i < 7; i++) { const e = days.get(addDays(w, i)); if (e) all.push(e); }
      const open = addDays(w, 6) >= today;
      if (t.schedule.type === "week") judge(w, measure(t, all.flat()), open);
      else {
        const span = w < t.started_on ? 7 - daysBetween(w, t.started_on) : 7, n = Math.min((t.schedule as { n: number }).n, span), k = all.map(e => measure(t, e)).filter(m => m.kept).length;
        judge(w, { value: Math.min(1, k / n), kept: k >= n, tiny: false }, open);
      }
    }
    return out;
  }
  for (let d = t.started_on; d <= today; d = addDays(d, 1)) if (scheduledOn(t, d)) judge(d, measure(t, days.get(d) ?? []), d === today);
  return out;
}
export interface Standing { slots: Slot[]; score: number; streak: number; best: number }
/** Score dips after a miss and never resets. Streaks count scheduled slots only and use rest days by themselves. */
export function standing(t: Tracker, days: Map<Day, E[]>, today: Day, firstDay = 1): Standing {
  const s = slots(t, days, today, firstDay); let score = 0, streak = 0, best = 0; const rests: Day[] = [];
  const m = t.schedule.type === "week" ? M ** 7 : t.schedule.type === "perWeek" ? M ** t.schedule.n : M;
  for (const x of s) {
    if (x.state === "open") continue;                       // today is not over, so it cannot count against anyone
    score = score * m + x.value * (1 - m);
    if (x.state === "kept" || x.state === "tiny") { streak++; best = Math.max(best, streak); continue; }
    while (rests.length && daysBetween(rests[0], x.day) >= REST_WINDOW) rests.shift();
    if (!byWeek(t) && streak > 0 && rests.length < RESTS) { rests.push(x.day); x.state = "rest"; } else streak = 0;
  }
  return { slots: s, score, streak, best };
}
/** Is there anything to do for it today? A weekly habit rests once its week is full. */
export function dueToday(t: Tracker, days: Map<Day, E[]>, today: Day, firstDay = 1): boolean {
  if (t.hidden || !scheduledOn(t, today)) return false;
  if (t.schedule.type !== "perWeek") return true;
  if (days.get(today)?.length) return true;
  const w = weekStart(today, firstDay); let k = 0; for (let d = w; d < today; d = addDays(d, 1)) if (measure(t, days.get(d) ?? []).kept) k++;
  return k < t.schedule.n;
}
/** A day counts when enough of what was scheduled got done. Days with nothing scheduled are passed over. */
export function overall(list: { tracker: Tracker; days: Map<Day, E[]> }[], today: Day, goal = 0.7): { streak: number; best: number; share: number } {
  const use = list.filter(x => x.tracker.counts_streak && scored(x.tracker) && !byWeek(x.tracker) && x.tracker.direction === "at_least");
  const share = (d: Day) => { const due = use.filter(x => scheduledOn(x.tracker, d)); return due.length ? due.filter(x => measure(x.tracker, x.days.get(d) ?? []).kept).length / due.length : null; };
  const first = use.reduce((a, x) => (x.tracker.started_on < a ? x.tracker.started_on : a), today); let streak = 0, best = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) { const s = share(d); if (s == null) continue; if (s >= goal) best = Math.max(best, ++streak); else if (d !== today) streak = 0; }
  return { streak, best, share: share(today) ?? 0 };
}
