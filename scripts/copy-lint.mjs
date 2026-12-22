// Checks the front page's words: every string in src/content/site.ts, and the built page in out/ if there is one.
// npm run copy:lint, or node scripts/copy-lint.mjs some-draft.json to score an older draft. Add words to copy-lint.rules.json.
import { stripTypeScriptTypes } from "node:module"; import { existsSync, readFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const R = JSON.parse(readFileSync(new URL("copy-lint.rules.json", import.meta.url), "utf8")), any = l => new RegExp(`(?<![\\w-])(?:${l.join("|")})(?:s|d|ed|ing|ly)?(?![\\w-])`, "i");
/** site.ts as data, once with accounts switched on and once without. */
export function site(backend, text = readFileSync("src/content/site.ts", "utf8")) { const js = stripTypeScriptTypes(text).replace(/^import .*$/m, "").replace(/^export const /gm, "const "); return new Function("hasBackend", js + "\nreturn { facts, site };")(backend); }
export const lines = (o, at = []) => typeof o === "string" ? (["slug", "key", "area"].includes(at.at(-1)) ? [] : [[at.join("."), o]]) : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => lines(v, [...at, k])) : [];
const allowed = (existsSync("src/content/site.ts") ? readFileSync("src/content/site.ts", "utf8") : "").split("\n").filter(l => l.includes("copy-lint-allow:")).join("\n");
const words = s => s.split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
export function score(list, { facts = null, hero = null, labels = [], total = null, asks = [] } = {}) {
  const hits = [[], [], [], [], []], put = (i, at, why, s) => { if (!allowed.includes(s)) hits[i].push(`${at}: ${why}: ${s.slice(0, 90)}`); }, w = any([...R.words, ...R.category]), sup = any(R.superlatives.map(x => x.replace("#", "#")));
  for (const [at, s] of list) {
    const a = s.match(w); if (a) put(0, at, `"${a[0]}"`, s);
    for (const [n, p] of R.shapes) if (new RegExp(p, "iu").test(s)) put(1, at, n, s);
    if (sup.test(s)) put(2, at, "claim without a source", s);
    if (facts) for (const n of s.match(/\d+/g) ?? []) if (!(n in facts)) put(2, at, `${n} is not in facts`, s);
  }
  for (const l of labels) if (R.labels.includes(l.trim().toLowerCase())) put(3, "button", "says nothing", l);
  for (const [n, k] of asks) if (k > 1) put(3, n, `${k} main buttons`, "");
  if (hero) { if (words(hero.title) > 10) put(4, "hero.title", `${words(hero.title)} words`, hero.title); if (words(hero.lead) > 15) put(4, "hero.lead", `${words(hero.lead)} words`, hero.lead); }
  if (total != null && total > 1000) put(4, "page", `${total} words`, "");
  return { points: hits.filter(h => !h.length).length, hits };
}
const strip = h => h.replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/g, " ").replace(/<source[^>]*>|<img[^>]*>/g, " "), plain = h => h.replace(/<[^>]+>/g, "\n").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").split("\n").map(x => x.trim()).filter(Boolean);
export const ofSite = ({ site: x, facts }) => score(lines(x), { facts, hero: x.hero, labels: Object.values(x.actions).concat(x.focus.action, x.night.action), total: lines(x).reduce((n, [, s]) => n + words(s), 0) });
if (import.meta.url === pathToFileURL(process.argv[1] ?? "x").href) {
  const out = [], names = ["words", "shapes", "facts", "one ask", "length"];
  if (process.argv[2]) out.push([process.argv[2], ofSite(JSON.parse(readFileSync(process.argv[2], "utf8")))]);
  else { out.push(["site.ts, no database", ofSite(site(false))], ["site.ts, with accounts", ofSite(site(true))]);
    if (existsSync("out/index.html")) { const h = strip(readFileSync("out/index.html", "utf8").split("<body>")[1]), t = plain(h), x = h.split(/<section/).slice(1); out.push([`out/index.html, ${words(t.join(" "))} words`, score(t.map(s => ["page", s]), { labels: [...h.matchAll(/<(?:button|a)[^>]*>([\s\S]*?)<\/(?:button|a)>/g)].map(m => plain(m[1]).join(" ")), total: words(t.join(" ")), asks: x.map((s, i) => [`section ${i + 1}`, (s.match(/class="btn act"/g) ?? []).length]) })]); } }
  for (const [n, r] of out) { console.log(`${n}: ${r.points}/5`); r.hits.forEach((h, i) => h.forEach(x => console.log(`  ${names[i]}  ${x}`))); }
  process.exit(out.every(([, r]) => r.points === 5) ? 0 : 1);
}
