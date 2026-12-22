// Pictures of the built app. node scripts/shots.mjs name:size:path[:dark][:full] ...   Saves to review/tmp.
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { serve } from "./serve.mjs";
export const launch = (extra = []) => chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", ...extra] });
const s = await serve(), b = await launch(); mkdirSync("review/tmp", { recursive: true });
await Promise.all(process.argv.slice(2).map(async a => {
  const [name, size, path, ...f] = a.split("|"), [w, h] = size.split("x").map(Number), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 900 ? 2 : 1, isMobile: w < 900, hasTouch: w < 900, colorScheme: f.includes("dark") ? "dark" : "light", timezoneId: "Asia/Kolkata", reducedMotion: f.includes("rm") ? "reduce" : "no-preference" });
  if (!f.includes("out")) await c.addInitScript(() => localStorage.setItem("planner:mode", "demo")); const p = await c.newPage(); p.on("pageerror", e => console.log(name, "ERR", e.message.slice(0, 400))); p.on("console", m => ["error", "warning"].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 300)));
  await p.goto(s.url + path + (path.includes("?") ? "&" : "?") + "now=2026-12-22T17:35:00%2B05:30"); await p.waitForTimeout(3500);
  for (const o of f.filter(x => x.includes("="))) { const i = o.indexOf("="), k = o.slice(0, i), v = o.slice(i + 1); if (k === "click") await p.locator(v).first().click(); if (k === "wait") await p.waitForTimeout(+v); if (k === "scroll") { await p.evaluate(y => scrollTo(0, y), +v); await p.waitForTimeout(400); } }
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) console.log(name, "sideways scroll", wide);
  await p.screenshot({ path: `review/tmp/${name}.png`, fullPage: f.includes("full") }); await c.close();
}));
await b.close(); await s.stop();
