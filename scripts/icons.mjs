// Draws the PNG icons from public/icon.svg. Run once after changing it: node scripts/icons.mjs
import { chromium } from "playwright"; import { readFileSync } from "node:fs";
const svg = readFileSync("public/icon.svg", "utf8"), b = await chromium.launch({ channel: "chrome" }), p = await b.newPage();
for (const [name, size, mask] of [["icon-180", 180, 1], ["icon-192", 192, 0], ["icon-512", 512, 0], ["icon-mask", 512, 1]]) { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}body{background:${mask ? "#2438c8" : "transparent"}}svg{display:block;width:${size}px;height:${size}px;${mask ? "transform:scale(.86)" : ""}}</style>${svg}`); await p.screenshot({ path: `public/${name}.png`, omitBackground: !mask }); }
await b.close();
