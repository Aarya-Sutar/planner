import type { Habit } from "@/lib/board";
import type { Day } from "@/lib/day";
import { byWeek, measure, scheduledOn } from "@/lib/trackers";
/** How many of the habits due on a day were kept, or nothing when none were due. */
export const shareOf = (habits: Habit[], d: Day) => { const due = habits.filter(h => h.tracker.counts_streak && h.tracker.direction === "at_least" && !byWeek(h.tracker) && scheduledOn(h.tracker, d)); return due.length ? { done: due.filter(h => measure(h.tracker, h.days.get(d) ?? []).kept).length, due: due.length } : null; };
