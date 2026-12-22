// Serves out/ the way the host will, headers included. node scripts/serve.mjs [port] [folder]
import { createServer } from "node:http"; import { existsSync, readFileSync, statSync } from "node:fs"; import { extname, join, normalize } from "node:path"; import { gzipSync } from "node:zlib";
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json" };
export function serve(port = 0, dir = "out") {
  const zip = new Map(), rules = []; for (const l of readFileSync(join(dir, "_headers"), "utf8").split("\n")) { if (/^\//.test(l)) rules.push([l.trim(), []]); else if (l.trim()) { const i = l.indexOf(":"); rules.at(-1)[1].push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); } }
  const s = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, "http://x").pathname); let f = join(dir, normalize(path)), code = 200; if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html"); if (!existsSync(f) || f.endsWith("_headers")) { f = join(dir, "404.html"); code = 404; }
    for (const [p, h] of rules) if (p.endsWith("*") ? path.startsWith(p.slice(0, -1)) : path === p) h.forEach(([k, v]) => r.setHeader(k, v)); r.removeHeader("Strict-Transport-Security");
    const type = T[extname(f)] ?? "application/octet-stream"; let body = readFileSync(f); r.setHeader("content-type", type); if (/text|javascript|json|svg/.test(type) && /gzip/.test(q.headers["accept-encoding"] ?? "")) { if (!zip.has(f)) zip.set(f, gzipSync(body)); body = zip.get(f); r.setHeader("content-encoding", "gzip"); } r.writeHead(code); r.end(body);
  });
  return new Promise(ok => s.listen(port, "127.0.0.1", () => ok({ url: `http://localhost:${s.address().port}`, stop: () => new Promise(d => { s.closeAllConnections(); s.close(d); }) })));
}
if (process.argv[1]?.endsWith("serve.mjs")) serve(Number(process.argv[2] ?? 4173), process.argv[3]).then(x => console.log(`Open ${x.url}`));
