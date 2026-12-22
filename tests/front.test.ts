import { describe, expect, it } from "vitest";
import { compare, DAYS, TODAY, yearWith } from "@/components/landing/sample";
import { facts, site } from "@/content/site";
import { PROMPTS } from "@/lib/prompts";
import { dayName } from "@/lib/day";
describe("the front page's own numbers", () => {
  it("shows the planner's real rule: two rest days, then the streak starts again and the score only dips", () => {
    expect(compare(new Set())).toMatchObject({ plain: 74, streak: 74, rests: 0 });
    expect(compare(new Set([9]))).toMatchObject({ plain: 4, streak: 73, rests: 1 });
    expect(compare(new Set([3, 9]))).toMatchObject({ plain: 4, streak: 72, rests: 2 });
    const three = compare(new Set([3, 6, 9])); expect(three.streak).toBeLessThan(20); expect(three.steady).toBeGreaterThan(80);
    expect(compare(new Set(Array.from({ length: DAYS }, (_, i) => i))).steady).toBeGreaterThan(40);      // even two whole weeks off never means zero
  });
  it("keeps a missed day as a thin ring, never a gap", () => { const y = yearWith(new Set([13])); expect(y).toHaveLength(365); expect(y[364]).toMatchObject({ acts: [] }); expect(y[364].v).toBeGreaterThan(0); });
  it("names the right number of questions and the right weekday", () => { expect(Object.values(PROMPTS).flat()).toHaveLength(186); expect(facts["186"]).toBeTruthy(); expect(JSON.stringify(site)).toContain("186"); expect(dayName(TODAY).weekday).toBe("Tuesday"); });
});
