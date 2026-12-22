/* The promise of phase 2, in real browsers: two people stay apart, and what one device does offline reaches the other. */
import { execSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startServer } from "../server/supabase";
import { serve } from "../../scripts/serve.mjs";
const PORT = 54329, DIR = "test-results/app"; let api: Awaited<ReturnType<typeof startServer>>, web: { url: string; stop(): Promise<void> }, b: Browser; const errors: string[] = [];
const PASS = "three quiet green chairs", device = async (phone = false) => { const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }, isMobile: phone, hasTouch: phone, timezoneId: "Asia/Kolkata" }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message)); p.on("console", m => { if (/Content Security|violates/i.test(m.text())) errors.push(m.text()); }); return { c, p }; };
const enter = async (p: Page, path: string, email: string, pass = PASS) => { await p.goto(web.url + path); await p.fill("#email", email); await p.fill("#password", pass); await p.locator("form button").click(); };
const habit = (p: Page, n: string) => p.getByRole("checkbox", { name: new RegExp("^" + n) }), rows = async (t: string) => Number(((await api.db.query(`select count(*) n from public.${t} where deleted_at is null`)).rows[0] as { n: number }).n);
beforeAll(async () => {
  api = await startServer(PORT); const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${PORT}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" };
  execSync("npm run build", { env, stdio: "pipe" }); rmSync(DIR, { recursive: true, force: true }); cpSync("out", DIR, { recursive: true }); rmSync("out", { recursive: true, force: true });      // a copy that points at the test database must never be the one that gets published
  web = await serve(0, DIR); b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
});
afterAll(async () => { await b?.close(); await web?.stop(); await api?.stop(); });

it("two devices, offline and back, and a second person who sees none of it", async () => {
  const phone = await device(true), laptop = await device(), other = await device();
  await enter(phone.p, "/sign-up/", "ann@example.test"); await phone.p.getByRole("button", { name: /^Student builder/ }).waitFor(); await phone.p.waitForTimeout(700); await phone.p.screenshot({ path: "review/tmp/start.png" }); await phone.p.getByRole("button", { name: /^Student builder/ }).click(); await phone.p.getByRole("button", { name: "Open my day" }).click();
  await habit(phone.p, "Morning walk").waitFor(); await expect.poll(() => rows("trackers"), { timeout: 15000 }).toBe(5);

  await enter(laptop.p, "/sign-in/", "ann@example.test", "wrong wrong wrong"); await laptop.p.getByText("That email and password do not match.").waitFor();
  await laptop.p.fill("#password", PASS); await laptop.p.locator("form button").click(); await habit(laptop.p, "Morning walk").waitFor(); expect(await habit(laptop.p, "Morning walk").getAttribute("aria-checked")).toBe("false");

  await phone.c.setOffline(true); await habit(phone.p, "Morning walk").click({ position: { x: 50, y: 30 } }); await phone.p.locator('[role=checkbox][aria-checked=true]').waitFor(); await phone.p.getByText("No connection. 1 change kept here.").first().waitFor({ state: "attached" });
  await laptop.p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await laptop.p.waitForTimeout(800); expect(await rows("entries")).toBe(0); expect(await habit(laptop.p, "Morning walk").getAttribute("aria-checked")).toBe("false");
  await phone.c.setOffline(false); await expect.poll(() => rows("entries"), { timeout: 15000 }).toBe(1);
  await laptop.p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await expect.poll(() => habit(laptop.p, "Morning walk").getAttribute("aria-checked"), { timeout: 15000 }).toBe("true");
  await laptop.p.reload(); await expect.poll(() => habit(laptop.p, "Morning walk").getAttribute("aria-checked").catch(() => null), { timeout: 15000 }).toBe("true");

  await enter(other.p, "/sign-up/", "ben@example.test"); await other.p.getByRole("button", { name: /^Blank/ }).click(); await other.p.getByRole("button", { name: "Open my day" }).click(); await other.p.getByText("No habits").or(other.p.getByText("Nothing planned yet")).first().waitFor(); expect(await other.p.getByText("Morning walk").count()).toBe(0);
  await other.p.fill("#add-three", "Only Ben sees this"); await other.p.keyboard.press("Enter"); await expect.poll(() => rows("tasks"), { timeout: 15000 }).toBe(1); await laptop.p.reload(); await habit(laptop.p, "Morning walk").waitFor(); await laptop.p.waitForTimeout(800); expect(await laptop.p.getByText("Only Ben sees this").count()).toBe(0);
  const stored = await other.p.evaluate(async () => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes("auth-token"))!)!); const r = await fetch("http://127.0.0.1:54329/rest/v1/entries", { headers: { authorization: "Bearer " + s.access_token } }); return r.json(); }); expect(stored).toEqual([]);

  // signing up again with a used address says nothing about it
  const third = await device(); await enter(third.p, "/sign-up/", "ann@example.test"); expect(await third.p.locator("form [role=alert]").textContent()).toMatch(/could not create an account with those details/);

  // signing out leaves nothing behind on the device
  await laptop.p.getByRole("link", { name: "Settings" }).first().click(); await laptop.p.getByRole("button", { name: "Sign out" }).click(); await laptop.p.waitForURL(web.url + "/"); expect((await laptop.p.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).filter(n => n?.startsWith("planner-"))).toEqual([]);

  // deleting an account deletes that person only
  await phone.p.goto(web.url + "/app/settings/"); await phone.p.getByRole("button", { name: "Delete my account" }).click(); await phone.p.fill("#sure", "delete"); await phone.p.getByRole("button", { name: "Delete everything" }).click(); await phone.p.waitForURL(web.url + "/");
  expect(await rows("trackers")).toBe(0); expect(await rows("entries")).toBe(0); expect(await rows("tasks")).toBe(1); expect(((await api.db.query("select email from auth.users")).rows)).toEqual([{ email: "ben@example.test" }]);
  expect(errors).toEqual([]);
});

/* Coming back to a tab starts a sync. That sync once took the setup screen down for a moment and the answers went with it. */
it("the setup answers stay when the tab is left and opened again, or the connection drops", async () => {
  const { c, p } = await device(), start = p.locator(".startpage"), marked = () => start.getAttribute("data-mark"), box = p.getByRole("checkbox", { name: /^Gym/ });
  await enter(p, "/sign-up/", "cara@example.test"); await p.getByRole("button", { name: /^Student builder/ }).click();
  await p.getByLabel("First").fill("Finish the lab report"); await p.getByLabel("Monthly budget in rupees").fill("12000"); await box.uncheck({ force: true }); await start.evaluate(e => e.setAttribute("data-mark", "same"));
  const synced = p.waitForResponse(r => r.url().endsWith("/rpc/pull_changes")); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await synced; await p.waitForTimeout(500);
  const kept = async () => expect([await marked(), await p.getByLabel("First").inputValue(), await p.getByLabel("Monthly budget in rupees").inputValue(), await box.isChecked()]).toEqual(["same", "Finish the lab report", "12000", false]);
  await kept(); await c.setOffline(true); await p.waitForTimeout(300); await kept(); await c.setOffline(false); await p.waitForTimeout(800); await kept();
  await p.getByRole("button", { name: "Open my day" }).click(); await habit(p, "Morning walk").waitFor(); expect(await p.getByText("Finish the lab report").count()).toBeGreaterThan(0); expect(await habit(p, "Gym").count()).toBe(0); expect(errors).toEqual([]);
});
