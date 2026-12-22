/* Quick add: plain words in, one or more readings out. All rules, all on this device. The first reading is the likeliest,
   and `sure` says whether it may be the default. When it is not sure, the person picks with one tap. */
import { addDays, weekday, type Day } from "./day";
import type { AreaName, Tracker } from "./schema";
export type Guess =
  | { kind: "event"; title: string; day: Day; start: number; end: number; area: AreaName }
  | { kind: "task"; title: string; day: Day | null; due: number | null; estimate: number | null; area: AreaName }
  | { kind: "money"; paise: number; direction: "in" | "out"; category: string; note: string; day: Day }
  | { kind: "entry"; tracker: Tracker; value: number; note: string; day: Day };
export interface Read { guesses: Guess[]; sure: boolean }
export interface Ctx { day: Day; min: number; trackers: Tracker[] }
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"], MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SPEND: [string, RegExp][] = [
  ["Food", /\b(chai|tea|coffee|lunch|dinner|breakfast|snacks?|samosa|maggi|pizza|burger|biryani|juice|food|canteen|mess|swiggy|zomato|eating out|ice cream|dosa|thali)\b/i], ["Travel", /\b(auto|rickshaw|cab|taxi|uber|ola|rapido|bus|metro|train|flight|petrol|diesel|fuel|parking|toll|travel)\b/i],
  ["Groceries", /\b(grocer(y|ies)|vegetables?|fruits?|milk|eggs|bread|rice|blinkit|zepto)\b/i], ["Study", /\b(books?|notebooks?|pens?|stationery|print(out)?s?|xerox|course|fees?|exam form)\b/i], ["Health", /\b(medicines?|pharmacy|doctor|gym|protein|haircut|shampoo)\b/i],
  ["Bills", /\b(rent|electricity|wifi|internet|recharge|phone bill|subscription|netflix|spotify)\b/i], ["Fun", /\b(movies?|games?|concert|party|gifts?)\b/i],
];
export const CATEGORIES = ["Food", "Travel", "Groceries", "Study", "Health", "Fun", "Bills", "Other"], EARN = ["Salary", "Freelance", "Allowance", "Gift", "Other"];
export const categoryOf = (s: string) => SPEND.find(([, r]) => r.test(s))?.[0] ?? "Other";
const AREA: [AreaName, RegExp][] = [["health", /\b(gym|run|walk|yoga|workout|swim|doctor|dentist|football|cricket|badminton)\b/i], ["focus", /\b(study|class|lecture|lab|exam|test|revise|assignment|homework|problem set|project|tuition|meeting)\b/i], ["reading", /\bread(ing)?\b/i], ["money", /\b(pay|bill|rent|recharge|refund)\b/i], ["journal", /\b(journal|write)\b/i]];
export const areaOf = (s: string): AreaName => AREA.find(([, r]) => r.test(s))?.[0] ?? "tasks";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), num = (s: string) => Number(s.replace(/,/g, ""));
const CLOCK = String.raw`(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?`;

export function quick(input: string, c: Ctx): Read {
  let s = ` ${input.trim().replace(/\s+/g, " ")} `; if (!s.trim()) return { guesses: [], sure: false };
  const take = (r: RegExp) => { const m = s.match(r); if (m) s = `${s.slice(0, m.index)} ${s.slice(m.index! + m[0].length)}`.replace(/\s+/g, " "); return m; };

  // which day
  let day: Day | null = null, m = take(/\b(day after tomorrow|today|tonight|tomorrow|tmrw?|yesterday)\b/i); const tonight = /tonight/i.test(m?.[0] ?? "");
  if (m) day = addDays(c.day, /after/i.test(m[1]) ? 2 : /^t(om|m)/i.test(m[1]) ? 1 : /yes/i.test(m[1]) ? -1 : 0);
  else if ((m = take(/\bin (\d{1,2}) (day|week)s?\b/i))) day = addDays(c.day, Number(m[1]) * (/week/i.test(m[2]) ? 7 : 1));
  else if ((m = take(/\b(?:on )?(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i)) || (m = take(/\b(?:on )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?\b/i))) {
    const [n, mo] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]], at = (y: number) => `${y}-${String(MONTHS.indexOf(mo.toLowerCase()) + 1).padStart(2, "0")}-${n.padStart(2, "0")}`, y = Number(c.day.slice(0, 4)); day = at(y) < c.day ? at(y + 1) : at(y);
    if (Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) day = null;
  } else if ((m = take(/\b(?:on |this )?(next )?(mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?\b(?! ?\d+ ?(?:pages?|kg))/i))) { const w = DAYS.findIndex(d => d.startsWith(m![2].toLowerCase().slice(0, 3))) + 1, by = (w - weekday(c.day) + 7) % 7 || 7; day = addDays(c.day, by); }

  // at what time, and for how long
  let start: number | null = null, end: number | null = null, due = false;
  const to = (h: string, mi: string | undefined, ap: string | undefined, hint?: string): number | null => { let H = Number(h); const M = Number(mi ?? 0), a = (ap ?? hint)?.toLowerCase(); if (H > 23 || M > 59 || (ap && (H > 12 || !H))) return null; if (a) H = (H % 12) + (a === "pm" ? 12 : 0); else if (!mi && H >= 1 && H <= 7) H += 12; else if (tonight && H < 12) H += 12; return H * 60 + M; };
  if ((m = s.match(new RegExp(String.raw`\b(?:from )?${CLOCK}\s*(?:-|–|to|till|until)\s*${CLOCK}(?![\d%])`, "i"))) && (m[3] || m[6] || m[2] || m[5])) { const e = to(m[4], m[5], m[6]), b = to(m[1], m[2], m[3], m[6]); if (b != null && e != null) { take(new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))); start = b > e && !m[3] && b >= 720 ? b - 720 : b; end = e <= start ? e + 1440 : e; } }
  if (start == null && (m = take(/\b(by |due |before |at )?(noon|midnight)\b/i))) { start = /noon/i.test(m[2]) ? 720 : 1440; due = !!m[1] && !/at/i.test(m[1]); }
  if (start == null && (m = s.match(new RegExp(String.raw`\b(by|due|due at|due by|before|at|@)?\s*${CLOCK}(?![\d%/])\b`, "i")) ?? s.match(new RegExp(String.raw`(@)\s*${CLOCK}\b`, "i"))) && (m[4] || m[3]?.length === 2 && /:/.test(m[0]) || m[1] && !/₹|rs/i.test(m[0]))) { const t = to(m[2], m[3], m[4]); if (t != null) { start = t; due = !!m[1] && /by|due|before/i.test(m[1]); s = s.replace(m[0], " ").replace(/\s+/g, " "); } }
  let mins: number | null = null; if ((m = take(/\b(?:for )?(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)(?:\s*(\d{1,2})\s*(?:m|mins?|minutes?)?)?\b/i))) mins = Math.round(num(m[1]) * 60 + Number(m[2] ?? 0)); else if ((m = take(/\b(?:for )?(\d+)\s*(?:m|mins?|minutes?)\b/i))) mins = Number(m[1]);
  if (start != null && start < 240) start += 1440;

  // a price, said outright
  const rupees = take(/(?:₹|\brs\.?|\binr)\s*(\d[\d,]*(?:\.\d{1,2})?)(k)?\b/i) ?? take(/\b(\d[\d,]*(?:\.\d{1,2})?)(k)?\s*(?:₹|rs\b\.?|rupees\b|bucks\b)/i), earned = /\b(earned|earn|salary|stipend|received|got paid|allowance|freelance|refund)\b/i.test(s);
  const clean = (t: string) => cap(t.replace(/\s+(on|at|for|by|from|to|in|of|due)\s*$/i, "").replace(/^\s*(on|at|for|by|of)\s+/i, "").trim());
  const out: Guess[] = [], area = areaOf(s), when = day ?? c.day; let sure = true;
  const spend = (v: string, k: string | undefined, rest: string): Guess => { const note = clean(rest); return { kind: "money", paise: Math.round(num(v) * (k ? 1000 : 1) * 100), direction: earned ? "in" : "out", category: earned ? (/salary|stipend/i.test(rest) ? "Salary" : /freelance/i.test(rest) ? "Freelance" : /allowance/i.test(rest) ? "Allowance" : "Other") : categoryOf(rest), note, day: when }; };
  const task = (): Guess => ({ kind: "task", title: clean(s) || cap(input.trim()), day, due: start, estimate: mins, area });
  if (rupees && start == null && !/^\s*pay\b/i.test(s)) return { guesses: [spend(rupees[1], rupees[2], s), { ...task(), title: cap(input.trim()) } as Guess], sure: true };
  if (rupees) s = `${s.trim()}, ₹${rupees[1]}${rupees[2] ?? ""} `;

  // something already being tracked
  const words = s.trim().toLowerCase().split(/[^\p{L}]+/u).filter(Boolean), stem = (w: string) => w.replace(/(ing|s)$/, ""), hit = c.trackers.filter(t => !t.hidden).map(t => { const n = t.name.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean); return { t, n, k: n.every((w, i) => stem(words[i] ?? "") === stem(w)) ? 2 : words.length && stem(words[0]) === stem(n[n.length > 1 ? n.length - 1 : 0]) ? 1 : 0 }; }).filter(x => x.k).sort((a, b) => b.k - a.k || b.n.length - a.n.length)[0];
  if (hit && start == null && when <= c.day && !rupees) {
    const { t } = hit, rest = s.trim().split(" ").slice(hit.k === 2 ? hit.n.length : 1).join(" "), q = rest.match(/\d[\d,]*(?:\.\d+)?/), note = clean(rest.replace(/\d[\d,]*(?:\.\d+)?\s*(pages?|pgs?|kg|kgs|lbs?|km|steps?|times?|glasses?|reps?)?/i, "")), add = (value: number): void => { out.push({ kind: "entry", tracker: t, value, note, day: when }); };
    if (t.kind === "duration" && (mins || q)) add(mins ?? num(q![0])); else if (["count", "number", "money", "score", "rating"].includes(t.kind) && q) add(num(q[0])); else if ((t.kind === "tick" || t.kind === "choice" || t.kind === "ticks") && !q) { add(1); if (note) sure = false; } else if (t.kind === "count" && !q && !mins && t.unit !== "pages") add(1); else sure = false;
    if (out.length && (hit.k === 1 || (note && t.kind !== "duration"))) sure = hit.k === 2 && !!q;
    if (out.length) return { guesses: [...out, task()], sure };
  }
  if (start != null && !due) { out.push({ kind: "event", title: clean(s) || "Untitled", day: when, start, end: end ?? start + (mins ?? 60), area }); const e = out[0] as Extract<Guess, { kind: "event" }>; if (day == null && e.start < c.min) e.day = addDays(c.day, 1); return { guesses: [out[0], { ...task(), day: e.day } as Guess], sure: true }; }

  // "chai 20": a few words and a number at the end
  const tail = s.trim().match(/^(\D+?)\s+(\d[\d,]*(?:\.\d{1,2})?)(k)?$/i) ?? (earned ? s.trim().match(/^(\D+?)\s+(\d[\d,]*(?:\.\d{1,2})?)(k)?\b/i) : null);
  if (tail && mins == null && !due && !rupees) { const g = spend(tail[2], tail[3], earned ? s.replace(tail[2], " ").replace(/\b(earned|earn|received|got paid)\b/i, "") : tail[1]) as Extract<Guess, { kind: "money" }>, known = earned || g.category !== "Other"; if (num(tail[2]) > 0) { const plan = { ...task(), title: clean(s) } as Guess, looksDue = /\b(chapter|ch|unit|set|lecture|question|q|part|problem|page|exercise|section|room|class)\s*$/i.test(tail[1]); return looksDue ? { guesses: [plan, g], sure: true } : { guesses: [g, plan], sure: known }; } }
  if (due && day == null) day = c.day; return { guesses: [task()], sure: true };
}
