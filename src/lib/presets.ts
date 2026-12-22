import { z } from "zod";
import { addDays, weekday, type Day } from "./day";
import { newId } from "./id";
import { PAGES } from "./pages";
import { Area, AREA_KEYS, Band, Kind, Schedule, type New, type Table } from "./schema";
import type { Store } from "./store";
const Box = z.object({ w: z.number(), h: z.number() }), clock = z.string().regex(/^\d{1,2}:\d{2}$/);
export const Preset = z.object({
  key: z.string(), name: z.string(), about: z.string().default(""),
  trackers: z.array(z.object({ key: z.string(), name: z.string(), kind: Kind, area: Area, schedule: Schedule, direction: z.enum(["at_least", "at_most", "record"]).default("at_least"), goal: z.number().nullable().default(1), goal_label: z.string().default(""), tiny_goal: z.number().nullable().default(null), tiny_label: z.string().default(""), unit: z.string().default(""), icon: z.string().default(""), accent: z.string().default(""), minutes: z.number().nullable().default(null), cue: z.string().default(""), parts: z.array(z.string()).default([]), bands: z.array(Band).default([]), counts_streak: z.boolean().default(true) })).default([]),
  routines: z.array(z.object({ name: z.string() })).default([]), jars: z.array(z.object({ name: z.string(), goal_paise: z.number().int().nullable().default(null) })).default([]),
  /** Things that happen every week at the same time. Days are 1 for Monday to 7 for Sunday. */
  events: z.array(z.object({ title: z.string(), area: z.enum(AREA_KEYS).default("tasks"), days: z.array(z.number().int().min(1).max(7)).min(1), from: clock, to: clock })).default([]),
  hidden: z.array(z.string()).default([]),
  today: z.array(z.object({ type: z.string(), tracker: z.string().optional(), settings: z.record(z.string(), z.unknown()).default({}), laptop: Box, phone: Box })).default([]),
});
export type Preset = z.infer<typeof Preset>;
const minutes = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, CODE = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
/** Creates the pages, trackers and widgets a preset describes in one step, and returns the ids it made. `more` is saved along with them. */
export async function applyPreset(store: Store, p: Preset, day: Day, o: { without?: string[]; more?: [Table, New<Table>[]][] } = {}) {
  const ids: Record<string, string> = {}, page: Record<string, string> = {}, off = new Set(o.without), list: [Table, New<Table>[]][] = [], put = <T extends Table>(t: T, rows: New<T>[]) => { if (rows.length) list.push([t, rows as New<Table>[]]); };
  put("pages", PAGES.map(([slug, title], i) => ({ id: (page[slug] = newId()), slug, title, icon: slug, kind: "builtin" as const, position: i, hidden: p.hidden.includes(slug) })));
  put("trackers", p.trackers.filter(t => !off.has(t.key)).map(({ key, ...t }, i) => ({ ...t, id: (ids[key] = newId()), started_on: day, position: i })));
  put("routines", p.routines.map((r, i) => ({ ...r, position: i }))); put("jars", p.jars.map((r, i) => ({ ...r, position: i })));
  put("events", p.events.map(e => { const a = minutes(e.from), b = minutes(e.to); let first = day; while (!e.days.includes(weekday(first))) first = addDays(first, 1); return { title: e.title, area: e.area, day: first, start_min: a, end_min: b <= a ? b + 1440 : b, repeat: `FREQ=WEEKLY;BYDAY=${[...e.days].sort().map(d => CODE[d - 1]).join(",")}` }; }));
  put("widgets", p.today.filter(w => !w.tracker || ids[w.tracker]).map((w, i) => ({ page_id: page.today, type: w.type, tracker_id: w.tracker ? ids[w.tracker] : null, settings: w.settings, laptop: w.laptop, phone: w.phone, position: i, phone_position: i })));
  await store.saveMany([...list, ...(o.more ?? [])]); return ids;
}
