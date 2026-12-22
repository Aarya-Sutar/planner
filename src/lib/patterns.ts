/* Plain sentences about what tends to happen together. Never says one thing causes the other, and always says how many days. */
import type { Day } from "./day";
export interface YesNo { name: string; on: Map<Day, boolean> }
export interface Amount { verb: string; at: Map<Day, number>; show: (v: number) => string; mood?: boolean }
export const NEED = 21; const EACH = 6;
export interface Pattern { text: string; days: number; gap: number }
export function patterns(habits: YesNo[], amounts: Amount[]): Pattern[] {
  const out: Pattern[] = [];
  for (const h of habits) for (const a of amounts) {
    const yes: number[] = [], no: number[] = []; for (const [d, on] of h.on) { const v = a.at.get(d); if (v !== undefined) (on ? yes : no).push(v); }
    const n = yes.length + no.length; if (n < NEED || yes.length < EACH || no.length < EACH) continue;
    const mean = (x: number[]) => x.reduce((p, q) => p + q, 0) / x.length, y = mean(yes), z = mean(no), all = [...yes, ...no], m = mean(all), sd = Math.sqrt(all.reduce((p, q) => p + (q - m) ** 2, 0) / n); if (!sd) continue;
    const gap = Math.abs(y - z) / sd; if (gap < 0.45 || a.show(y) === a.show(z)) continue;                    // too small to mention
    out.push({ days: n, gap, text: a.mood ? `Your mood is ${y > z ? "higher" : "lower"} on days you kept ${h.name}: ${a.show(y)} against ${a.show(z)} out of 5, over ${n} days.` : `You ${a.verb} ${y > z ? "more" : "less"} on days you kept ${h.name}: ${a.show(y)} against ${a.show(z)}, over ${n} days.` });
  }
  return out.sort((p, q) => q.gap - p.gap);
}
