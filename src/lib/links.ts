/* Which habit a page fills in by itself: finishing a workout ticks the gym habit, writing ticks the journal habit.
   A choice in settings wins. Otherwise it is the first habit that clearly fits, and nothing if none does. */
import type { Row, Tracker } from "./schema";
export type Link = "gym" | "reading" | "journal" | "weight";
const fits: Record<Link, (t: Tracker) => boolean> = {
  gym: t => t.area === "health" && t.direction !== "record" && /\b(gym|workout|lift|training)\b/i.test(t.name), reading: t => t.area === "reading" && t.direction === "at_least",
  journal: t => t.area === "journal" && t.direction === "at_least", weight: t => t.kind === "number" && t.direction === "record" && /^(kg|lb)s?$/i.test(t.unit),
};
export function linked(k: Link, trackers: Tracker[], profile: Row<"profiles">): Tracker | null {
  const chosen = (profile.settings.links as Partial<Record<Link, string>> | undefined)?.[k]; if (chosen === "none") return null;
  return trackers.find(t => t.id === chosen) ?? [...trackers].sort((a, b) => a.position - b.position).find(t => !t.hidden && fits[k](t)) ?? null;
}
export const flag = (p: Row<"profiles">, k: string) => p.settings[k] === true;
