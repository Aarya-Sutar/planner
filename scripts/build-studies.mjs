// Joins studies/src into one self-contained HTML file per direction. Run: node scripts/build-studies.mjs
import { readFileSync as r, writeFileSync as w } from "node:fs";
const S = new URL("../studies/", import.meta.url), src = f => r(new URL("src/" + f, S), "utf8");
const b64 = f => r(new URL("src/fonts/" + f + ".woff2", S)).toString("base64");
const face = (fam, file, weight = "400", extra = "") => `@font-face{font-family:"${fam}";src:url(data:font/woff2;base64,${b64(file)}) format("woff2");font-weight:${weight};font-display:block;${extra}}`;
const script = k => (k === "d" ? src("a.js") + "\n" : "") + src(k + ".js"); // d is the second pass on Growth rings and reuses its ring
const RS = "unicode-range:U+20B9;";
const sets = {
  a: ["a-growth-rings", [["Piazzolla", "piazzolla-latin-standard-normal", "100 900"], ["Piazzolla", "piazzolla-rupee", "100 900", RS], ["Alegreya Sans", "alegreya-sans-latin-400-normal"], ["Alegreya Sans", "alegreya-sans-latin-500-normal", "500"], ["Alegreya Sans", "alegreya-sans-latin-700-normal", "700"], ["Alegreya Sans", "alegreya-sans-rupee", "100 900", RS]]],
  b: ["b-instrument", [["B612", "b612-latin-400-normal"], ["B612", "b612-latin-700-normal", "700"], ["B612 Mono", "b612-mono-latin-700-normal", "700"], ["B612", "georama-rupee", "100 900", RS], ["B612 Mono", "georama-rupee", "100 900", RS]]],
  d: ["d-growth-rings-2", [["Schibsted Grotesk", "schibsted-latin", "400 900"], ["Schibsted Grotesk", "schibsted-rupee", "400 900", RS], ["Schibsted Grotesk", "schibsted-points", "400 900", "unicode-range:U+3A,U+2C,U+2E;"]]],
  c: ["c-terrain", [["Georama", "georama-latin-wdth-normal", "100 900", "font-stretch:62.5% 150%;"], ["Georama", "georama-rupee", "100 900", "font-stretch:62.5% 150%;" + RS]]],
};
for (const k of process.argv[2] ? [process.argv[2]] : Object.keys(sets)) {
  const [name, fonts] = sets[k];
  new Function(`${src("glsl.js")}\n${script(k)}\n${src("core.js")}\nboot();`); // stops the build if the script does not parse
  w(new URL(name + ".html", S), `<!DOCTYPE html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${name}</title>
<style>${fonts.map(f => face(...f)).join("\n")}\n${src("core.css")}\n${src(k + ".css")}</style></head><body>
<script>${src("glsl.js")}\n${script(k)}\n${src("core.js")}\nboot();</script></body></html>\n`);
  console.log("studies/" + name + ".html");
}
