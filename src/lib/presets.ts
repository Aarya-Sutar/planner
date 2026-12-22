import { z } from "zod";
import type { Day } from "./day";
import { newId } from "./id";
import { Area, Band, Kind, Schedule } from "./schema";
import type { Store } from "./store";
const Box = z.object({ w: z.number(), h: z.number() });
export const Preset = z.object({
  key: z.string(), name: z.string(), about: z.string(),
  trackers: z.array(z.object({ key: z.string(), name: z.string(), kind: Kind, area: Area, schedule: Schedule, direction: z.enum(["at_least", "at_most", "record"]).default("at_least"), goal: z.number().nullable().default(1), goal_label: z.string().default(""), tiny_goal: z.number().nullable().default(null), tiny_label: z.string().default(""), unit: z.string().default(""), minutes: z.number().nullable().default(null), cue: z.string().default(""), parts: z.array(z.string()).default([]), bands: z.array(Band).default([]), counts_streak: z.boolean().default(true) })),
  routines: z.array(z.object({ name: z.string() })).default([]), jars: z.array(z.object({ name: z.string() })).default([]),
  hidden: z.array(z.string()).default([]),
  today: z.array(z.object({ type: z.string(), tracker: z.string().optional(), settings: z.record(z.string(), z.unknown()).default({}), laptop: Box, phone: Box })),
});
export type Preset = z.infer<typeof Preset>;
export const PAGES = [["today", "Today"], ["calendar", "Calendar"], ["habits", "Habits"], ["health", "Health"], ["focus", "Focus"], ["money", "Money"], ["reading", "Reading"], ["journal", "Journal"], ["insights", "Insights"]] as const;
/** Creates the pages, trackers and widgets a preset describes, and returns the ids it made. */
export async function applyPreset(store: Store, p: Preset, day: Day) {
  const ids: Record<string, string> = {}, page: Record<string, string> = {};
  await store.save("pages", ...PAGES.map(([slug, title], i) => ({ id: (page[slug] = newId()), slug, title, icon: slug, kind: "builtin" as const, position: i, hidden: p.hidden.includes(slug) })));
  if (p.trackers.length) await store.save("trackers", ...p.trackers.map(({ key, ...t }, i) => ({ ...t, id: (ids[key] = newId()), started_on: day, position: i })));
  if (p.routines.length) await store.save("routines", ...p.routines.map((r, i) => ({ ...r, position: i }))); if (p.jars.length) await store.save("jars", ...p.jars.map((r, i) => ({ ...r, position: i })));
  await store.save("widgets", ...p.today.map((w, i) => ({ page_id: page.today, type: w.type, tracker_id: w.tracker ? ids[w.tracker] : null, settings: w.settings, laptop: w.laptop, phone: w.phone, position: i, phone_position: i })));
  return ids;
}
