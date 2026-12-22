import { describe, expect, it } from "vitest";
import { addDays, localNow, weekStart, weekday } from "@/lib/day";
import { money, safeToSpend } from "@/lib/money";
import { defaults, type Entry, type Tracker } from "@/lib/schema";
import { dueToday, group, overall, slots, standing } from "@/lib/trackers";
import { elapsed, finished, pause, resume, startTimer } from "@/lib/timer";
import { nextThings } from "@/lib/next";
import { stableId } from "@/lib/id";

const IST = { timezone: "Asia/Kolkata", dayStartMin: 240 };
const tr = (p: Partial<Tracker> = {}) => ({ ...defaults("trackers"), id: "t", started_on: "2026-01-01", ...p }) as Tracker;
const on = (from: string, pattern: string, value = 1) => group([...pattern].map((c, i) => ({ day: addDays(from, i), value: c === "0" ? 0 : value, tiny: c === "s", part: "" })).filter(e => e.value > 0) as Entry[]);
const end = (p: string) => addDays("2026-01-01", p.length);          // the day after the pattern, so nothing is open

describe("days", () => {
  it.each([["2026-12-22T18:29:00Z", "2026-12-22", 1439], ["2026-12-22T22:29:00Z", "2026-12-22", 1679], ["2026-12-22T22:31:00Z", "2026-12-23", 241]])("%s in India", (t, day, min) => expect(localNow(new Date(t), IST)).toEqual({ day, min }));
  it("early morning in India is not yesterday in UTC", () => expect(localNow(new Date("2026-12-22T00:30:00Z"), IST).day).toBe("2026-12-22"));
  it("follows a change of time zone", () => { const t = new Date("2026-12-22T20:00:00Z"); expect(localNow(t, IST).day).toBe("2026-12-22"); expect(localNow(t, { ...IST, timezone: "Asia/Tokyo" }).day).toBe("2026-12-23"); });
  it("weeks start on Monday", () => { expect(weekday("2026-12-22")).toBe(2); expect(weekStart("2026-12-27")).toBe("2026-12-21"); });
});
describe("scores and streaks", () => {
  it("a perfect month is about 80%", () => { const p = "1".repeat(30), s = standing(tr(), on("2026-01-01", p), end(p)); expect(s.score).toBeCloseTo(.798, 2); expect(s.streak).toBe(30); });
  it("one miss costs a few points, never everything", () => { const p = "1".repeat(60), a = standing(tr(), on("2026-01-01", p), end(p)).score, q = p + "0", b = standing(tr(), on("2026-01-01", q), end(q)).score; expect(a - b).toBeGreaterThan(.02); expect(a - b).toBeLessThan(.06); });
  it("uses two rest days in 30, then the streak ends and the best stays", () => {
    const two = "1111101111011111", s = standing(tr(), on("2026-01-01", two), end(two)); expect(s.streak).toBe(14); expect(s.slots.filter(x => x.state === "rest")).toHaveLength(2);
    const three = "11111011110110111", r = standing(tr(), on("2026-01-01", three), end(three)); expect(r.streak).toBe(3); expect(r.best).toBe(11);
  });
  it("rest days come back after 30 days", () => { const p = "1101011" + "1".repeat(30) + "0111", s = standing(tr(), on("2026-01-01", p), end(p)); expect(s.streak).toBe([...p].filter(c => c === "1").length); });
  it("Wed, Fri, Sun cannot break on a Tuesday", () => { const t = tr({ schedule: { type: "weekdays", days: [3, 5, 7] }, started_on: "2026-01-05" }), d = group(["2026-01-07", "2026-01-09", "2026-01-11"].map(day => ({ day, value: 1, tiny: false, part: "" }))); const s = standing(t, d, "2026-01-13"); expect(s.streak).toBe(3); expect(s.slots).toHaveLength(3); });
  it("the small version keeps the day", () => { const p = "1s1s", s = standing(tr(), on("2026-01-01", p), end(p)); expect(s.streak).toBe(4); expect(s.slots.slice(0, 4).map(x => x.state)).toEqual(["kept", "tiny", "kept", "tiny"]); });
  it("part of a goal counts partly", () => { const t = tr({ kind: "count", goal: 20, tiny_goal: 5 }); const v = (n: number) => slots(t, on("2026-01-01", "1", n), "2026-01-02")[0]; expect(v(3)).toMatchObject({ value: .15, state: "partial" }); expect(v(5).state).toBe("tiny"); expect(v(20).state).toBe("kept"); });
  it("day and night are two halves", () => { const t = tr({ kind: "ticks", parts: ["Day", "Night"] }), e = (part: string) => ({ day: "2026-01-01", value: 1, tiny: false, part }); expect(slots(t, group([e("Day")]), "2026-01-02")[0].value).toBe(.5); expect(slots(t, group([e("Day"), e("Night")]), "2026-01-02")[0].state).toBe("kept"); });
  it("at most 3 a week", () => { const t = tr({ kind: "count", direction: "at_most", goal: 3, schedule: { type: "week" }, started_on: "2026-01-05" }), e = (day: string, value: number) => ({ day, value, tiny: false, part: "" }); const s = slots(t, group([e("2026-01-06", 2), e("2026-01-13", 6)]), "2026-01-20"); expect(s.map(x => x.state)).toEqual(["kept", "partial", "open"]); expect(s[1].value).toBe(.5); });
  it("three times a week is due until it is done", () => { const t = tr({ schedule: { type: "perWeek", n: 3 }, started_on: "2026-01-05" }); expect(dueToday(t, on("2026-01-05", "11"), "2026-01-08")).toBe(true); expect(dueToday(t, on("2026-01-05", "111"), "2026-01-08")).toBe(false); expect(standing(t, on("2026-01-05", "1110000"), "2026-01-12").streak).toBe(1); });
  it("today never counts against anyone", () => { const p = "111", s = standing(tr(), on("2026-01-01", p), "2026-01-04"); expect(s.streak).toBe(3); expect(s.slots.at(-1)!.state).toBe("open"); });
  it("filling in a past day repairs the record", () => { const gap = "111000111", t = tr(); expect(standing(t, on("2026-01-01", gap), end(gap)).streak).toBe(3); const f = "111111111"; expect(standing(t, on("2026-01-01", f), end(f)).streak).toBe(9); });
  it("the whole day counts at 70%", () => { const a = [0, 1, 2].map(i => ({ tracker: tr({ id: "t" + i }), days: on("2026-01-01", i ? "111" : "101") })); expect(overall(a, "2026-01-04", .7).streak).toBe(1); expect(overall(a, "2026-01-04", .6).streak).toBe(3); });
});
describe("money", () => {
  it("shows Indian grouping", () => { expect(money(10000000)).toBe("₹1,00,000"); expect(money(1050)).toBe("₹10.50"); });
  it("on the 1st, the last day and when overspent", () => {
    expect(safeToSpend({ budget: 1200000, spent: 0, billsDue: 0, day: "2026-12-01" })).toMatchObject({ perDay: 38700, daysLeft: 31 });
    expect(safeToSpend({ budget: 1200000, spent: 1100000, billsDue: 20000, day: "2026-12-31" })).toMatchObject({ perDay: 80000, daysLeft: 1 });
    expect(safeToSpend({ budget: 1200000, spent: 1300000, billsDue: 0, day: "2026-12-10" })).toMatchObject({ perDay: 0, over: 100000 });
    expect(safeToSpend({ budget: 1200000, spent: 668000, billsDue: 120000, day: "2026-12-22" }).perDay).toBe(41200);
  });
});
describe("timer", () => {
  it("is right after ten minutes away and after a refresh", () => { const t = startTimer(1000, 25); expect(elapsed(t, 1000 + 600000)).toBe(600000); expect(elapsed(JSON.parse(JSON.stringify(t)), 1000 + 900000)).toBe(900000); expect(finished(t, 1000 + 25 * 60000)).toBe(true); expect(elapsed(t, 1e9)).toBe(1500000); });
  it("does not run while paused", () => { const t = resume(pause(startTimer(0, 25), 60000), 360000); expect(elapsed(t, 420000)).toBe(120000); });
});
it("picks the next thing in order", () => {
  const task = (id: string, p: object) => ({ ...defaults("tasks"), id, title: id, ...p }) as never, ev = { ...defaults("events"), id: "lab", title: "Lab", day: "2026-01-01", start_min: 600, end_min: 660 } as never;
  const n = nextThings({ day: "2026-01-01", min: 610, events: [ev], tasks: [task("top", { top_day: "2026-01-01" }), task("due", { due_day: "2026-01-01", due_min: 1260 }), task("gone", { top_day: "2026-01-01", done_day: "2026-01-01" })], habits: [{ tracker: tr({ id: "h", name: "h" }), done: false }] });
  expect(n.map(x => x.key)).toEqual(["lab", "due", "top", "h"]);
});
it("stable ids agree and look like ids", () => { expect(stableId("a", "2026-01-01")).toBe(stableId("a", "2026-01-01")); expect(stableId("a", "2026-01-01")).not.toBe(stableId("a", "2026-01-02")); expect(stableId("x")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/); const s = new Set<string>(); for (let i = 0; i < 50000; i++) s.add(stableId("tracker", String(i))); expect(s.size).toBe(50000); });

describe("two years of data", () => {
  it("works out the whole day quickly", async () => {
    const { buildBoard } = await import("@/lib/board"); const { addDays: add } = await import("@/lib/day"); const { defaults } = await import("@/lib/schema");
    const day = "2026-12-22", base = { user_id: "u", created_at: "", updated_at: "", edited_at: "", deleted_at: null }, trackers = Array.from({ length: 12 }, (_, i) => ({ ...defaults("trackers"), ...base, id: "t" + i, name: "T" + i, started_on: add(day, -730), position: i })) as never[];
    const entries = Array.from({ length: 730 * 12 }, (_, i) => ({ ...defaults("entries"), ...base, id: "e" + i, tracker_id: "t" + (i % 12), day: add(day, -Math.floor(i / 12) - 1), minute: 600, minutes: 10 })) as never[];
    const go = () => buildBoard({ trackers, entries, tasks: [], events: [], focus_sessions: [], transactions: [], bills: [], day_closes: [] }, day, 700, { timezone: "Asia/Kolkata", dayStartMin: 240 }, { ...defaults("profiles"), ...base, id: "p" } as never);
    go(); const t = performance.now(), b = go(), ms = performance.now() - t; console.log(`two years, 12 trackers: ${ms.toFixed(0)} ms`); expect(b.history).toHaveLength(365); expect(b.streak).toBe(730); expect(ms).toBeLessThan(250);
  });
});

it("every preset is valid, and Today only uses widgets and habits that exist", async () => {
  const { Preset } = await import("@/lib/presets"), names = ["habits", "three", "money", "reading", "evening", "tracker"];
  for (const f of ["student-builder", "exam-prep", "simple"]) { const p = Preset.parse((await import(`../src/presets/${f}.json`)).default), keys = p.trackers.map(t => t.key); for (const w of p.today) { expect(names).toContain(w.type); if (w.tracker) expect(keys).toContain(w.tracker); } expect(p.trackers.find(t => t.key === "weight")?.counts_streak ?? false).toBe(false); }
});
