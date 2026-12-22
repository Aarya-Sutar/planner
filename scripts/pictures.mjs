// Takes the front page's pictures of the real app with sample data, and the card shown when the page is shared.
// npm run build first, then npm run pictures, then build once more so they land in out/.
import sharp from "sharp"; import { mkdirSync } from "node:fs"; import { serve } from "./serve.mjs"; import { chromium } from "playwright";
const NOW = "now=2026-12-22T17:35:00%2B05:30", s = await serve(), b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }), pages = ["today", "calendar", "habits", "health", "focus", "money", "reading", "journal", "insights"]; mkdirSync("public/shots", { recursive: true });
const shoot = async (kind, w, h, d, out, pages) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, isMobile: w < 900, hasTouch: w < 900, colorScheme: "light", timezoneId: "Asia/Kolkata" }); await c.addInitScript(() => localStorage.setItem("planner:mode", "demo")); const p = await c.newPage();
  for (const n of pages) { await p.goto(`${s.url}/app/${n === "today" ? "" : n + "/"}?${NOW}`); await p.locator("main h1").first().waitFor(); await p.locator(".waiting").waitFor({ state: "detached" }); await p.locator("canvas.ringcv").waitFor({ state: "attached" }); await p.waitForTimeout(1500); await sharp(await p.screenshot()).resize(out).webp({ quality: 80 }).toFile(`public/shots/${n}-${kind}.webp`); } await c.close();
};
const half = k => pages.filter((_, i) => i % 2 === k);
await Promise.all([0, 1].flatMap(k => [shoot("laptop", 1200, 800, 1.5, 1440, half(k)), shoot("phone", 390, 520, 2, 780, half(k))]));
const c = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: "light" }), p = await c.newPage(); await p.goto(s.url); await p.addStyleTag({ content: ".bar nav,.hero .btns,.trying,.hero .planks,.hero .placehours{display:none!important}.land .hero{min-height:630px!important;padding-block:72px 40px!important}.hero .place{--ring:330px!important;margin-right:40px!important}.hero h1{font-size:84px!important}" }); await p.evaluate(() => dispatchEvent(new Event("resize"))); await p.waitForTimeout(2500); await p.screenshot({ path: "public/og.jpg", type: "jpeg", quality: 86 });
console.log("Saved 18 pictures and the sharing card."); process.exit(0);
