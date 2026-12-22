/* The gym runs as a queue, not a timetable: a missed day never breaks the plan, the next session just waits. */
import { addDays, type Day } from "./day";
import type { Row } from "./schema";
type W = Row<"workouts">; type S = Row<"sets">;
const latest = (a: W, b: W) => (a.day === b.day ? (a.started_at ?? "").localeCompare(b.started_at ?? "") : a.day < b.day ? -1 : 1);
export const gymDone = (w: W[]) => w.filter(x => x.kind === "gym" && x.ended_at).sort(latest);
export function nextRoutine(routines: Row<"routines">[], workouts: W[]): Row<"routines"> | null {
  const q = [...routines].sort((a, b) => a.position - b.position); if (!q.length) return null;
  const last = gymDone(workouts).filter(w => q.some(r => r.id === w.routine_id)).at(-1), i = last ? q.findIndex(r => r.id === last.routine_id) : -1; return q[(i + 1) % q.length];
}
/** The sets from the last time this exercise was done, so today starts from them. */
export function lastSets(exercise: string, workouts: W[], sets: S[], not = ""): { day: Day; sets: S[] } | null {
  const mine = new Map<string, S[]>(); for (const s of sets) if (s.exercise_id === exercise && s.workout_id !== not) (mine.get(s.workout_id) ?? mine.set(s.workout_id, []).get(s.workout_id)!).push(s);
  const w = workouts.filter(x => mine.has(x.id)).sort(latest).at(-1); return w ? { day: w.day, sets: mine.get(w.id)!.sort((a, b) => a.position - b.position) } : null;
}
/** Heavier than ever, or more reps than ever at the heaviest weight. The first time has nothing to beat. */
export function isBest(s: { weight_g: number; reps: number }, before: { weight_g: number; reps: number }[]): boolean {
  if (!before.length || s.reps < 1) return false; const top = Math.max(...before.map(x => x.weight_g)); return s.weight_g > top || (s.weight_g === top && s.reps > Math.max(...before.filter(x => x.weight_g === top).map(x => x.reps)));
}
/** Each point becomes the average of the entries in the seven days up to it. */
export const average7 = (p: { day: Day; v: number }[]) => p.map(x => { const from = addDays(x.day, -6), w = p.filter(q => q.day >= from && q.day <= x.day); return { day: x.day, v: w.reduce((a, q) => a + q.v, 0) / w.length }; });
export const kg = (g: number) => (g / 1000).toLocaleString("en-IN", { maximumFractionDigits: 2 });
