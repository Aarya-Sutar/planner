// Runs after next build. Writes out/_headers, and gives each page a policy that allows only its own inline scripts, by hash.
import { createHash } from "node:crypto"; import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs"; import { join } from "node:path";
const env = existsSync(".env.local") ? Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).filter(l => /^\w+=/.test(l)).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")])) : {};
const raw = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL ?? "", origin = raw ? new URL(raw).origin : "", key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
let role = ""; try { role = JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString()).role; } catch { /* not that kind of key */ }
if (key.startsWith("sb_secret_") || role === "service_role") { console.error("STOP: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Replace it with the publishable key, and roll the secret one in Supabase."); process.exit(1); }
// On Windows, Next leaves the early-loading files in folders (__next.app\\habits\\...) while the browser asks for dots. On other systems there is nothing to do.
for (const d of readdirSync("out", { recursive: true }).map(String).filter(x => /(^|[\\/])__next\.[^\\/]+$/.test(x) && statSync(join("out", x)).isDirectory())) {
  for (const x of readdirSync(join("out", d), { recursive: true }).map(String)) if (statSync(join("out", d, x)).isFile()) renameSync(join("out", d, x), join("out", `${d}.${x.split(/[\\/]/).join(".")}`));
  rmSync(join("out", d), { recursive: true });
}
const files = readdirSync("out", { recursive: true }).map(String).filter(f => f.endsWith(".html"));
for (const f of files) {
  const p = join("out", f); let h = readFileSync(p, "utf8"); const hashes = [...new Set([...h.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`))];
  const csp = [`default-src 'none'`, `script-src 'self' ${hashes.join(" ")}`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'${origin ? " " + origin : ""}`, `manifest-src 'self'`, `base-uri 'none'`, `form-action 'self'`].join("; ");
  if (!h.includes('<meta charSet="utf-8"/>')) throw Error("No place for the policy in " + f); h = h.replace('<meta charSet="utf-8"/>', `<meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="${csp}"/>`); writeFileSync(p, h);
}
writeFileSync("out/_headers", `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'${origin ? " " + origin : ""}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Cross-Origin-Opener-Policy: same-origin

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
`);
console.log(`Policy written for ${files.length} pages${origin ? ", with the database allowed" : ", with no database"}.`);
