/* The rules behind the area pages: the daily question, bills that come round, breathing, and filling in a day that was missed. */
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { fillDay } from "@/lib/actions";
import { breathAt, PATTERNS } from "@/lib/breathe";
import { addDays } from "@/lib/day";
import { nextDue, worth } from "@/lib/money";
import { PROMPTS, promptFor, THEMES } from "@/lib/prompts";
import type { Entry, Row, Tracker } from "@/lib/schema";
import { group, measure } from "@/lib/trackers";
describe("the daily question", () => {
  it("has at least 180, all different, with every theme covered", () => { expect(PROMPTS.length).toBeGreaterThanOrEqual(180); expect(new Set(PROMPTS.map(p => p.text)).size).toBe(PROMPTS.length); expect(new Set(PROMPTS.map(p => p.id)).size).toBe(PROMPTS.length); for (const k of Object.keys(THEMES)) expect(PROMPTS.filter(p => p.theme === k).length).toBeGreaterThan(20); });
  it("keeps to the copy rules", () => { for (const p of PROMPTS) expect(p.text, p.text).not.toMatch(/[\u2013\u2014\u00b7\u2192]| - /); });
  it("never repeats within 90 days, even when most days are swapped", () => {
    const seen: string[] = []; let d = "2026-03-01"; for (let i = 0; i < 400; i++, d = addDays(d, 1)) { const lately = new Set(seen.slice(-90)), p = promptFor(d, lately, i % 5 ? 0 : 1 + (i % 3)); expect(lately.has(p.id), `${d} ${p.id}`).toBe(false); seen.push(p.id); }
  });
  it("gives the same question all day, and another when swapped", () => { const a = promptFor("2026-12-22", new Set()); expect(promptFor("2026-12-22", new Set())).toBe(a); expect(promptFor("2026-12-22", new Set(), 1).id).not.toBe(a.id); expect(promptFor("2026-12-22", new Set(), 2).id).not.toBe(promptFor("2026-12-22", new Set(), 1).id); });
});
describe("bills that come round", () => {
  it("goes to the end of a short month and back to the 31st", () => { let b = { due_day: "2027-01-31", repeat: "FREQ=MONTHLY" }; const out: string[] = []; for (let i = 0; i < 3; i++) { const n = nextDue(b)!; out.push(n.day); b = { due_day: n.day, repeat: n.repeat }; } expect(out).toEqual(["2027-02-28", "2027-03-31", "2027-04-30"]); });
  it("handles weekly, yearly and once", () => { expect(nextDue({ due_day: "2026-12-28", repeat: "FREQ=WEEKLY" })?.day).toBe("2027-01-04"); expect(nextDue({ due_day: "2026-12-28", repeat: "FREQ=YEARLY" })?.day).toBe("2027-12-28"); expect(nextDue({ due_day: "2026-12-28", repeat: "" })).toBeNull(); });
  it("crosses the year", () => expect(nextDue({ due_day: "2026-12-05", repeat: "FREQ=MONTHLY" })?.day).toBe("2027-01-05"));
  it("adds up what investments are worth, carrying the last value on", () => { const h = (name: string, as_of: string, v: number) => ({ name, as_of, value_paise: v, invested_paise: 100 }) as Row<"holdings">; expect(worth([h("B", "2026-02-01", 50), h("A", "2026-01-01", 110), h("A", "2026-03-01", 130)])).toEqual([{ day: "2026-01-01", value: 110, invested: 100 }, { day: "2026-02-01", value: 160, invested: 200 }, { day: "2026-03-01", value: 180, invested: 200 }]); });
});
describe("breathing", () => {
  const box = PATTERNS.find(p => p.key === "box")!, long = PATTERNS.find(p => p.key === "478")!;
  it("knows where in the breath it is from the time alone", () => { expect(breathAt(box, 0)).toMatchObject({ say: "Breathe in", left: 4, full: 0 }); expect(breathAt(box, 5000)).toMatchObject({ say: "Hold", left: 3, full: 1 }); expect(breathAt(box, 16000 * 9 + 9000).say).toBe("Breathe out"); expect(breathAt(long, 11500)).toMatchObject({ say: "Breathe out", left: 8 }); });
  it("never jumps", () => { for (const p of PATTERNS) { let was = breathAt(p, 0).full; for (let ms = 20; ms < 40000; ms += 20) { const now = breathAt(p, ms).full; expect(Math.abs(now - was)).toBeLessThan(0.02); was = now; } } });
});
describe("filling in a day that was missed", () => {
  const t = (p: Partial<Tracker>) => ({ id: "t", kind: "tick", direction: "at_least", goal: 1, schedule: { type: "daily" }, parts: [], tiny_goal: null, area: "health", ...p }) as unknown as Tracker, kept = (x: Tracker) => measure(x, (group(fillDay(x, [], "2026-12-01", null) as unknown as Entry[]).get("2026-12-01") ?? []) as never).kept;
  it("counts as kept for every kind of habit, with no time of day made up", () => { for (const x of [t({}), t({ kind: "ticks", parts: ["Day", "Night"] }), t({ kind: "duration", goal: 30 }), t({ kind: "count", goal: 20 })]) { expect(kept(x), x.kind).toBe(true); expect(fillDay(x, [], "2026-12-01", null).every(e => e.minute == null)).toBe(true); } });
});
