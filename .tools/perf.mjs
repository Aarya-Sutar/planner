// timing breakdown: launch, page ready, shader compile, GPU frame cost
import { chromium } from "playwright";
const k = process.argv[2], name = { a: "a-growth-rings", b: "b-instrument", c: "c-terrain", d: "d-growth-rings-2" }[k]; const t0 = Date.now(), L = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(1) + "s", ...x);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }); L("launched");
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on("pageerror", e => L("ERR", e.message.slice(0, 900)));
await p.goto(`file:///${process.cwd().replaceAll("\\", "/")}/studies/${name}.html?capture`); L("loaded"); await p.waitForFunction("window.__ready"); L("ready");
const run = async (label, pre) => L(label, await p.evaluate(async pre => { eval(pre); const px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); __step(16); fin(); const t = performance.now(); for (let i = 0; i < 12; i++) { wake(); __step(16); fin(); } return ((performance.now() - t) / 12).toFixed(1) + " ms per frame"; }, pre));
await run("empty (baseline)", "window.__d=STUDY.draw;STUDY.draw=()=>{}");await run("today", "STUDY.draw=window.__d"); await run("focus", "document.querySelector('#start').click();for(let i=0;i<70;i++){F.step(.02)}"); L("done");process.exit(0);
