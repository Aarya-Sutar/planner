import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { asked } from "@/components/dayends";
import { fillDay, setDay } from "@/lib/actions";
import type { Entry, Tracker } from "@/lib/schema";
import { GREENS, shade, shadesOf, shareShade, stepsFor } from "@/lib/shade";
import { Store } from "@/lib/store";
import { group, hours } from "@/lib/trackers";
const DAY = "2026-12-22", tr = (p: Partial<Tracker>) => ({ id: "00000000-0000-4000-8000-000000000001", name: "X", kind: "duration", goal: 360, direction: "at_least", schedule: { type: "daily" }, bands: [], parts: [], tiny_goal: null, minutes: null, unit: "min", hidden: false, started_on: "2026-01-01", ...p }) as unknown as Tracker;
const [pale, light, middle, strong] = GREENS.map(g => g[1]);
describe("shades by amount", () => {
  it("shows time as 1, 2 and 4 hours", () => { const s = shadesOf(tr({})), at = (h: number) => shade(s, h * 60); expect([0, 0.5, 1, 1.9, 2, 3.9, 4, 9].map(at)).toEqual([undefined, pale, light, light, middle, middle, strong, strong]); });
  it("does the same for time with no goal, or a goal for the week", () => { expect(stepsFor(tr({ goal: null, direction: "record" }))).toEqual([60, 120, 240]); expect(stepsFor(tr({ goal: 600, schedule: { type: "week" } }))).toEqual([60, 120, 240]); });
  it("follows a smaller goal by quarter, half and whole", () => { expect(stepsFor(tr({ goal: 120 }))).toEqual([30, 60, 120]); expect(stepsFor(tr({ kind: "count", goal: 20 }))).toEqual([5, 10, 20]); expect(stepsFor(tr({ kind: "count", goal: 1 }))).toEqual([1]); expect(stepsFor(tr({ kind: "count", goal: 2.5 }))).toEqual([1, 2.5]); });
  it("reads a full day from the past when there is no goal", () => expect(stepsFor(tr({ kind: "count", goal: null, direction: "record" }), [4, 8, 12, 40, 40, 40, 40, 40, 40, 40])).toEqual([10, 20, 40]));
  it("always gives reaching the goal the strongest shade", () => { for (const goal of [1, 2, 3, 8, 20]) expect(shade(shadesOf(tr({ kind: "count", goal })), goal)).toBe(strong); });
  it("lets picked colours win, and leaves less than the first one neutral", () => { const s = shadesOf(tr({ bands: [{ from: 300, color: "#23803b", label: "" }, { from: 240, color: "#d23f31", label: "" }] })); expect([60, 240, 480].map(v => shade(s, v))).toEqual(["var(--line-strong)", "#d23f31", "#23803b"]); expect(shade(shadesOf(tr({ bands: [{ from: 90, color: GREENS[1][0], label: "" }] })), 30)).toBe(pale); });
  it("does not praise what should stay low", () => expect(shade(shadesOf(tr({ kind: "count", goal: 3, direction: "at_most" })), 9)).toContain("var(--tone)"));
  it("shades a share of habits", () => expect([0, 0.2, 0.5, 0.8, 1].map(shareShade)).toEqual([undefined, pale, light, middle, strong]));
  it("asks how long only for time counted in hours", () => { expect(hours(tr({}))).toBe(true); expect(hours(tr({ goal: 10 }))).toBe(false); expect(hours(tr({ kind: "count", goal: 80 }))).toBe(false); });
});
describe("the whole day in one number", () => {
  const start = async () => { const s = await Store.open(`t-${crypto.randomUUID()}`, "00000000-0000-4000-8000-0000000000aa", null), [t] = await s.save("trackers", { name: "Study", kind: "duration", goal: 360, unit: "min", area: "focus", started_on: "2026-01-01" }), have = async () => (await s.all("entries")).filter(e => e.tracker_id === t.id), total = async () => (await have()).reduce((a, e) => a + e.value, 0); return { s, t, have, total }; };
  it("adds only what the timer has not counted, and can be put right", async () => {
    const { s, t, have, total } = await start(); await s.save("entries", { tracker_id: t.id, day: DAY, value: 50, minute: 600, minutes: 50 });
    const undo = await setDay(s, t, await have(), DAY, 300, 1300); expect(await total()).toBe(300); expect((await have()).map(e => e.value).sort()).toEqual([250, 50]); await setDay(s, t, await have(), DAY, 330, 1310); expect(await total()).toBe(330); expect(await have()).toHaveLength(2);
    await setDay(s, t, await have(), DAY, 120, 1320); expect(await total()).toBe(120); expect(await have()).toHaveLength(1); await setDay(s, t, await have(), DAY, 0, 1320); expect(await total()).toBe(0); await setDay(s, t, await have(), DAY, 90, 1330); expect(await total()).toBe(90); expect(undo).toBeTypeOf("function");
  });
  it("undoes a lower total and keeps the day's note", async () => { const { s, t, have, total } = await start(); await s.save("entries", { tracker_id: t.id, day: DAY, value: 200, minute: 600, minutes: 200, note: "optics" }); const undo = await setDay(s, t, await have(), DAY, 60, 1300); expect((await have())[0].note).toBe("optics"); await undo(); expect(await total()).toBe(200); });
  it("changes nothing when the number is the same", async () => { const { s, t, have } = await start(); await s.save("entries", fillDay(t, [], DAY, 600)[0]); await setDay(s, t, await have(), DAY, 360, 1300); expect(await have()).toHaveLength(1); });
  it("asks at night about amounts that are due, and not about ticks or limits", () => { const no = group([] as Entry[]) as Map<string, Entry[]>, on = (p: Partial<Tracker>) => asked(tr(p), no, DAY, 1); expect([{}, { kind: "count" as const }, { direction: "record" as const, goal: null }].map(on)).toEqual([true, true, true]); expect([{ kind: "tick" as const }, { direction: "at_most" as const }, { hidden: true }, { schedule: { type: "weekdays" as const, days: [1] } }, { direction: "record" as const, schedule: { type: "any" as const } }].map(on)).toEqual([false, false, false, false, false]); });
});
