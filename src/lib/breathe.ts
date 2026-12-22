/* Breathing patterns. Where in a breath you are comes from the time alone, so it is right after a pause or a locked screen. */
export interface Pattern { key: string; name: string; about: string; steps: { say: string; s: number; to: number }[] }
const IN = "Breathe in", OUT = "Breathe out", HOLD = "Hold";
export const PATTERNS: Pattern[] = [
  { key: "slow", name: "Slow and even", about: "In for 5, out for 5.", steps: [{ say: IN, s: 5, to: 1 }, { say: OUT, s: 5, to: 0 }] },
  { key: "box", name: "Box", about: "In, hold, out, hold. 4 each.", steps: [{ say: IN, s: 4, to: 1 }, { say: HOLD, s: 4, to: 1 }, { say: OUT, s: 4, to: 0 }, { say: HOLD, s: 4, to: 0 }] },
  { key: "478", name: "4, 7, 8", about: "In for 4, hold for 7, out for 8.", steps: [{ say: IN, s: 4, to: 1 }, { say: HOLD, s: 7, to: 1 }, { say: OUT, s: 8, to: 0 }] },
  { key: "silent", name: "Silent", about: "Only the ring and the time.", steps: [] },
];
/** `full` runs from 0, lungs empty, to 1. */
export function breathAt(p: Pattern, ms: number): { say: string; left: number; full: number } {
  const all = p.steps.reduce((a, x) => a + x.s, 0); if (!all) return { say: "", left: 0, full: 0.5 }; let t = (ms / 1000) % all, was = p.steps[p.steps.length - 1].to;
  for (const x of p.steps) { if (t < x.s) { const k = t / x.s, e = k * k * (3 - 2 * k); return { say: x.say, left: Math.ceil(x.s - t), full: was + (x.to - was) * e }; } t -= x.s; was = x.to; }
  return { say: p.steps[0].say, left: p.steps[0].s, full: was };
}
