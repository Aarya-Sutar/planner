/* Repeating things, kept as standard calendar rules (RRULE text) and worked out here for whole local days.
   Covers daily, weekly on chosen days, monthly and yearly, with an interval, an end day or a number of times. */
import { addDays, daysBetween, daysInMonth, weekday, weekStart, type Day } from "./day";
import type { New, Row } from "./schema";
const CODE = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"], NAME = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export interface Rule { freq: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY"; interval: number; days: number[]; until: Day | null; count: number | null }
export function parseRule(s: string): Rule | null {
  if (!s) return null; const p = Object.fromEntries(s.replace(/^RRULE:/i, "").split(";").map(x => x.toUpperCase().split("="))) as Record<string, string>;
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(p.FREQ)) return null;
  const u = p.UNTIL?.match(/^(\d{4})(\d{2})(\d{2})/);
  return { freq: p.FREQ as Rule["freq"], interval: Math.max(1, Number(p.INTERVAL) || 1), days: (p.BYDAY ?? "").split(",").map(d => CODE.indexOf(d) + 1).filter(Boolean).sort(), until: u ? `${u[1]}-${u[2]}-${u[3]}` : null, count: Number(p.COUNT) || null };
}
export const ruleText = (r: Partial<Rule> & { freq: Rule["freq"] }) => [`FREQ=${r.freq}`, (r.interval ?? 1) > 1 ? `INTERVAL=${r.interval}` : "", r.days?.length ? `BYDAY=${[...r.days].sort().map(d => CODE[d - 1]).join(",")}` : "", r.until ? `UNTIL=${r.until.replaceAll("-", "")}` : "", r.count ? `COUNT=${r.count}` : ""].filter(Boolean).join(";");
/** Rules this file cannot follow, such as "the second Tuesday". An import says so instead of guessing. */
export const canRepeat = (s: string) => !s || (!!parseRule(s) && !/BYSETPOS|BYMONTHDAY=[^;]*,|BYMONTHDAY=-|BYYEARDAY|BYWEEKNO|BYDAY=[^;]*\d|HOURLY|MINUTELY/i.test(s) && !(/FREQ=(MONTHLY|YEARLY)/i.test(s) && /BYDAY/i.test(s)));

const month = (d: Day) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)), dom = (d: Day) => Number(d.slice(8));
function hits(start: Day, r: Rule, d: Day): boolean {
  if (d < start || (r.until && d > r.until)) return false;
  if (r.freq === "DAILY") return daysBetween(start, d) % r.interval === 0 && (!r.days.length || r.days.includes(weekday(d)));
  if (r.freq === "WEEKLY") return (daysBetween(weekStart(start), weekStart(d)) / 7) % r.interval === 0 && (r.days.length ? r.days : [weekday(start)]).includes(weekday(d));
  const day = dom(d) === Math.min(dom(start), daysInMonth(d)), n = month(d) - month(start);       // the 31st falls on the last day of a shorter month
  return day && (r.freq === "MONTHLY" ? n % r.interval === 0 : n % (12 * r.interval) === 0);
}
export function between(start: Day, rule: string, from: Day, to: Day): Day[] {
  const r = parseRule(rule); if (!r) return start >= from && start <= to ? [start] : [];
  const out: Day[] = []; let n = 0;
  for (let d = r.count || start > from ? start : from; d <= to && (!r.until || d <= r.until); d = addDays(d, 1)) if (hits(start, r, d)) { if (r.count && ++n > r.count) break; if (d >= from) out.push(d); }
  return out;
}
export const nextAfter = (start: Day, rule: string, after: Day): Day | null => between(start, rule, addDays(after, 1), addDays(after, 366 * 4))[0] ?? null;
export function repeatWords(rule: string, start: Day): string {
  const r = parseRule(rule); if (!r) return ""; const n = r.interval, days = r.days.length ? r.days : [weekday(start)];
  const body = r.freq === "DAILY" ? (n > 1 ? `Every ${n} days` : "Every day") : r.freq === "WEEKLY" ? (n === 1 && days.join() === "1,2,3,4,5" ? "Every weekday" : `${n > 1 ? `Every ${n} weeks` : "Every week"} on ${days.map(d => NAME[d - 1]).join(", ")}`) : r.freq === "MONTHLY" ? (n > 1 ? `Every ${n} months` : "Every month") : "Every year";
  return body + (r.until ? `, until ${dom(r.until)} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(r.until.slice(5, 7)) - 1]}` : r.count ? `, ${r.count} times` : "");
}

type Ev = Row<"events">; type Patch = New<"events">;
/** Every time an event happens between two days, in order. */
export function occurrences(events: Ev[], from: Day, to: Day): Ev[] {
  const out: Ev[] = []; for (const e of events) { if (e.day > to || (!e.repeat && e.day < from)) continue; for (const day of between(e.day, e.repeat, from, to)) if (!e.skip_days.includes(day)) out.push(day === e.day ? e : { ...e, day }); }
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.start_min - b.start_min));
}
const fields = (e: Ev): Patch => ({ title: e.title, area: e.area, start_min: e.start_min, end_min: e.end_min, all_day: e.all_day, notes: e.notes });
/** Changes one time only: the series skips that day and a single event takes its place. */
export const changeOne = (e: Ev, day: Day, p: Patch): Patch[] => [{ id: e.id, skip_days: [...new Set([...e.skip_days, day])] }, { ...fields(e), day, series_id: e.id, ...p, repeat: "", skip_days: [] }];
export const dropOne = (e: Ev, day: Day): Patch[] => [{ id: e.id, skip_days: [...new Set([...e.skip_days, day])] }];
/** Ends a series the day before. Returns null when that leaves nothing, so the caller removes it. */
export const dropFollowing = (e: Ev, day: Day): Patch[] | null => { if (day <= e.day) return null; const r = parseRule(e.repeat)!; return [{ id: e.id, repeat: ruleText({ ...r, count: null, until: addDays(day, -1) }) }]; };
/** Changes this time and every later one: the old series ends and a new one begins. */
export function changeFollowing(e: Ev, day: Day, p: Patch): Patch[] {
  const to = p.day ?? day, r = parseRule(p.repeat ?? e.repeat); let repeat = p.repeat ?? e.repeat;
  if (r) {
    if (p.repeat === undefined && r.days.length && to !== day) r.days = [...new Set(r.days.map(d => (d === weekday(day) ? weekday(to) : d)))];
    if (p.repeat === undefined && r.count) r.count = Math.max(1, r.count - between(e.day, e.repeat, e.day, addDays(day, -1)).length);
    repeat = ruleText(r);
  }
  if (day <= e.day) return [{ id: e.id, ...p, day: to, repeat }];
  return [...dropFollowing(e, day)!, { ...fields(e), series_id: e.id, ...p, day: to, repeat, skip_days: e.skip_days.filter(d => d >= day) }];
}
