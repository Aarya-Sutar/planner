/* The sums behind the graphs. A wrong number here would look right on the page, so each is worked out by hand. */
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { measuresOf, monthsBack, over, patternsOf, weeksBack, type Raw } from "@/areas/measures";
import { addDays } from "@/lib/day";
const day = "2026-12-22", none: Raw = { focus: [], reads: [], books: [], moves: [], spent: [], closes: [] };
const tracker = (p: object) => ({ id: "t", name: "Walk", kind: "tick", direction: "at_least", goal: 1, schedule: { type: "daily" }, parts: [], bands: [], tiny_goal: null, unit: "", area: "health", position: 0, hidden: false, started_on: "2026-12-14", ...p });
const board = (trackers: object[], entries: object[] = []) => ({ day, trackers, entries, profile: { week_start: 1, settings: {} } }) as never;
const raw = (p: object) => ({ ...none, ...p }) as Raw, week = weeksBack(day, 2, 1), get = (m: ReturnType<typeof measuresOf>, key: string) => m.find(x => x.key === key)!, rupees = (p: number) => `₹${p / 100}`;
describe("the graphs", () => {
  it("cuts time into whole weeks and months, across a new year", () => { expect(week.map(w => [w.from, w.to])).toEqual([["2026-12-14", "2026-12-20"], ["2026-12-21", "2026-12-27"]]); expect(monthsBack("2027-01-31", 3).map(m => [m.from, m.to])).toEqual([["2026-11-01", "2026-11-30"], ["2026-12-01", "2026-12-31"], ["2027-01-01", "2027-01-31"]]); });
  it("shows the share of days a habit was kept, and leaves an unfinished today out", () => {
    const m = measuresOf(board([tracker({})], ["14", "15", "16", "17", "21"].map(d => ({ tracker_id: "t", day: `2026-12-${d}`, value: 1 }))), none, rupees);
    expect(over(get(m, "t"), week[0])).toBeCloseTo(4 / 7); expect(over(get(m, "habits"), week[1])).toBe(1); expect(get(m, "habits").at.has(day)).toBe(false);
  });
  it("adds real amounts for counted habits and averages measured ones", () => {
    const m = measuresOf(board([tracker({ kind: "count", goal: 20, unit: "pages" }), tracker({ id: "w", name: "Weight", kind: "number", direction: "record", goal: null, unit: "kg" })], [{ tracker_id: "t", day: "2026-12-14", value: 12 }, { tracker_id: "t", day: "2026-12-14", value: 8 }, { tracker_id: "t", day: "2026-12-16", value: 5 }, { tracker_id: "w", day: "2026-12-14", value: 71 }, { tracker_id: "w", day: "2026-12-18", value: 72 }]), none, rupees);
    expect(over(get(m, "t"), week[0])).toBe(25); expect(over(get(m, "w"), week[0])).toBe(71.5); expect(over(get(m, "w"), week[1])).toBeNull();
  });
  it("counts spending without income or money moved to a jar", () => { const m = measuresOf(board([]), raw({ spent: [{ day, direction: "out", amount_paise: 5000, jar_id: null }, { day, direction: "out", amount_paise: 90000, jar_id: "j" }, { day, direction: "in", amount_paise: 70000, jar_id: null }] }), rupees); expect(over(get(m, "spent"), week[1])).toBe(5000); });
  it("leaves breathing out of focus, and only counts pages from things counted in pages", () => { const m = measuresOf(board([]), raw({ focus: [{ day, kind: "focus", seconds: 1500 }, { day, kind: "breathe", seconds: 600 }], books: [{ id: "a", unit: "page" }, { id: "b", unit: "chapter" }], reads: [{ day, reading_item_id: "a", from_at: 10, to_at: 24 }, { day, reading_item_id: "b", from_at: 1, to_at: 3 }] }), rupees); expect(over(get(m, "focus"), week[1])).toBe(25); expect(over(get(m, "pages"), week[1])).toBe(14); });
  it("never shows a hidden weight", () => { const b = board([tracker({ id: "w", name: "Weight", kind: "number", direction: "record", goal: null, unit: "kg" })], [{ tracker_id: "w", day, value: 71 }]) as { profile: { settings: object } }; b.profile.settings = { hideWeight: true }; expect(get(measuresOf(b as never, none, rupees), "w").show(71)).toBe("Hidden"); });
  it("says nothing about patterns until there are 21 days", () => {
    const made = (n: number) => { const from = addDays(day, -n), days = Array.from({ length: n }, (_, i) => addDays(from, i)), b = board([tracker({ started_on: from })], days.filter((_, i) => i % 2).map(d => ({ tracker_id: "t", day: d, value: 1 }))); return patternsOf(b, measuresOf(b, raw({ focus: days.map((d, i) => ({ day: d, kind: "focus", seconds: i % 2 ? 3600 : 600 })) }), rupees)); };
    expect(made(20)).toEqual([]); expect(made(30)[0].text).toBe("You focus more on days you kept Walk: 1 h against 10 min, over 30 days.");
  });
});
