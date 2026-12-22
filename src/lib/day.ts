/* A "day" is the person's own local date, as YYYY-MM-DD, and it ends at 4 am by default, so a late night
   still belongs to the day it started. Never derive a day from a UTC timestamp. */
export type Day = string;
export interface Clock { timezone: string; dayStartMin: number }
const cache = new Map<string, Intl.DateTimeFormat>();
const fmt = (tz: string) => {
  let f = cache.get(tz);
  if (!f) { f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); cache.set(tz, f); }
  return f;
};
const utc = (d: Day) => { const [y, m, n] = d.split("-").map(Number); return Date.UTC(y, m - 1, n); };
const iso = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

const after = new Map<Day, Day>();       // stepping one day at a time is by far the most common, so remember it
export const addDays = (d: Day, n: number): Day => { if (n !== 1) return iso(utc(d) + n * 864e5); let x = after.get(d); if (!x) { x = iso(utc(d) + 864e5); after.set(d, x); } return x; };
export const daysBetween = (a: Day, b: Day) => Math.round((utc(b) - utc(a)) / 864e5);
/** 1 is Monday, 7 is Sunday */
export const weekday = (d: Day) => ((new Date(utc(d)).getUTCDay() + 6) % 7) + 1;
export const weekStart = (d: Day, first = 1): Day => addDays(d, -((weekday(d) - first + 7) % 7));
export const monthStart = (d: Day): Day => d.slice(0, 8) + "01";
export const daysInMonth = (d: Day) => { const [y, m] = d.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

/** The person's day and the minute within it. 1 am on the 23rd is minute 1500 of the 22nd. */
export function localNow(at: Date, c: Clock): { day: Day; min: number } {
  const p = Object.fromEntries(fmt(c.timezone).formatToParts(at).map(x => [x.type, x.value]));
  const min = Number(p.hour) * 60 + Number(p.minute), day = `${p.year}-${p.month}-${p.day}`;
  return min < c.dayStartMin ? { day: addDays(day, -1), min: min + 1440 } : { day, min };
}
export const time = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440, h = Math.floor(m / 60), r = m % 60; return `${h % 12 || 12}${r ? ":" + String(r).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}`; };
const long = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
export const dayName = (d: Day) => { const p = Object.fromEntries(long.formatToParts(utc(d)).map(x => [x.type, x.value])); return { weekday: p.weekday, date: `${p.day} ${p.month}` }; };
export const span = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`; };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const short = (d: Day) => `${Number(d.slice(8))} ${MON[Number(d.slice(5, 7)) - 1]}`; export const monthName = (d: Day) => MON[Number(d.slice(5, 7)) - 1];
/** A day in a few words, seen from today. */
export const near = (d: Day, today: Day) => (d === today ? "today" : d === addDays(today, 1) ? "tomorrow" : d === addDays(today, -1) ? "yesterday" : d > today && d < addDays(today, 7) ? dayName(d).weekday : short(d));
