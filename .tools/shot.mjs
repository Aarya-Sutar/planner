// node .tools/shot.mjs <a|b|c> <outPrefix> <w>x<h> <script...>  ; script tokens: step:ms, click:sel, shot:name, eval:js, scroll:y
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
const [k, out, size, ...ops] = process.argv.slice(2); const [w, h] = size.split("x").map(Number);
const name = { a: "a-growth-rings", b: "b-instrument", c: "c-terrain", d: "d-growth-rings-2" }[k];
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.DPR || (w < 900 ? 2 : 1)), isMobile: w < 900, hasTouch: w < 900, reducedMotion: process.env.RM ? "reduce" : "no-preference" });
p.on("pageerror", e => console.log("ERR", e.message.slice(0, 1500))); p.on("console", m => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
await p.goto(`file:///${process.cwd().replaceAll("\\", "/")}/studies/${name}.html?capture`); await p.waitForFunction("window.__ready", null, { timeout: 6000 }).catch(async () => { console.log("not ready"); await b.close(); process.exit(1); });
const step = async ms => { await p.evaluate(ms => { for (let t = 0; t < ms; t += 25) __step(25); }, ms); };
await step(100);
for (const op of ops) { const i = op.indexOf(":"), c = op.slice(0, i), a = op.slice(i + 1);
  if (c === "step") await step(+a); else if (c === "click") await p.evaluate(s => document.querySelector(s).click(), a); else if (c === "eval") console.log(JSON.stringify(await p.evaluate(a))); else if (c === "scroll") { await p.evaluate(y => scrollTo(0, y), +a); await p.waitForTimeout(50); await step(50); }
  else if (c === "strip") { // strip:name,durationMs,frames,cols : a contact sheet of a moment
    const [n, d, f, cols] = a.split(","), dir = `${out}-${n}-f`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    for (let q = 0; q < +f; q++) { await p.screenshot({ path: `${dir}/${String(q).padStart(3, "0")}.jpg`, type: "jpeg", quality: 85 }); await step(+d / +f); }
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/%03d.jpg`, "-vf", `scale=${w < 900 ? 300 : 640}:-1,tile=${cols}x${Math.ceil(f / cols)}:padding=6`, "-frames:v", "1", "-update", "1", `${out}-${n}.jpg`]); rmSync(dir, { recursive: true, force: true }); }
  else if (c === "shot") await p.screenshot({ path: `${out}-${a}.png` }); else if (c === "full") await p.screenshot({ path: `${out}-${a}.png`, fullPage: true }); }
process.exit(0);
