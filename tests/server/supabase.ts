/* A small stand-in for a Supabase project, for tests only: the same web addresses, answered by the same SQL and security rules in PGlite.
   Run alone with: npx tsx, or use startServer() from a test. Nothing here ships. */
import { createHmac, randomUUID, scryptSync } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { as, makeDb } from "./pg";
const SECRET = "test-only", b = (x: object | string) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url"), hash = (p: string) => scryptSync(p, "test", 32).toString("hex");
const sign = (p: object) => { const h = `${b({ alg: "HS256", typ: "JWT" })}.${b(p)}`; return `${h}.${createHmac("sha256", SECRET).update(h).digest("base64url")}`; };
const read = (h?: string) => { const [a, p, s] = (h ?? "").replace("Bearer ", "").split("."); if (!s || createHmac("sha256", SECRET).update(`${a}.${p}`).digest("base64url") !== s) return null; const c = JSON.parse(Buffer.from(p, "base64url").toString()); return c.exp * 1000 > Date.now() ? (c.sub as string) : null; };
const body = async (r: IncomingMessage) => { let s = ""; for await (const c of r) s += c; return s ? JSON.parse(s) : {}; };
export async function startServer(port = 0) {
  const db = await makeDb(), refresh = new Map<string, string>(); const log: string[] = []; const flags = { down: false };
  const user = (u: any) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, identities: [], created_at: new Date().toISOString() });
  const session = (u: any) => { const r = randomUUID(), exp = Math.floor(Date.now() / 1000) + 3600; refresh.set(r, u.id); return { access_token: sign({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", exp, session_id: randomUUID() }), token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: r, user: user(u) }; };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, "http://x"), send = (code: number, x?: unknown) => { res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" }); res.end(x === undefined ? "" : JSON.stringify(x)); };
    if (req.method === "OPTIONS") return send(204); if (flags.down) return req.socket.destroy(); log.push(`${req.method} ${url.pathname}`);
    try {
      const p = url.pathname, x = await body(req), uid = read(req.headers.authorization), one = async (q: string, v: unknown[]) => (await db.query(q, v as never)).rows[0] as any;
      if (p === "/auth/v1/signup") { if ((x.password ?? "").length < 8) return send(422, { code: "weak_password", msg: "Password should be at least 8 characters" }); if (await one("select 1 from auth.users where email = $1", [x.email])) return send(422, { code: "user_already_exists", msg: "User already registered" }); return send(200, session(await one("insert into auth.users (email, password) values ($1, $2) returning *", [x.email, hash(x.password)]))); }
      if (p === "/auth/v1/token") { const u = url.searchParams.get("grant_type") === "password" ? await one("select * from auth.users where email = $1 and password = $2", [x.email, hash(x.password ?? "")]) : await one("select * from auth.users where id = $1", [refresh.get(x.refresh_token) ?? null]); return u ? send(200, session(u)) : send(400, { code: "invalid_credentials", msg: "Invalid login credentials" }); }
      if (p === "/auth/v1/recover") return send(200, {}); if (p === "/auth/v1/logout") return send(204);
      if (p === "/auth/v1/user") { if (!uid) return send(401, { msg: "no session" }); if (req.method === "PUT") await db.query("update auth.users set password = $1 where id = $2", [hash(x.password), uid]); return send(200, user(await one("select * from auth.users where id = $1", [uid]))); }
      if (p.startsWith("/rest/v1/")) {
        if (req.headers.authorization && !uid && read(req.headers.authorization) === null && String(req.headers.authorization).split(".").length === 3) return send(401, { message: "JWT expired" });
        const rpc = p.match(/^\/rest\/v1\/rpc\/(\w+)$/), t = p.match(/^\/rest\/v1\/(\w+)$/)?.[1];
        if (rpc) { const k = Object.keys(x); return send(200, await as(db, uid, async q => (await q(`select public.${rpc[1]}(${k.map((n, i) => `${n} => $${i + 1}`).join(",")}) x`, Object.values(x)))[0].x)); }
        if (t && req.method === "POST") { const rows = Array.isArray(x) ? x : [x], c = Object.keys(rows[0]).map(k => `"${k.replace(/\W/g, "")}"`); await as(db, uid, q => q(`insert into public.${t} (${c}) select ${c} from jsonb_populate_recordset(null::public.${t}, $1::jsonb) on conflict (user_id, id) do update set ${c.map(k => `${k} = excluded.${k}`)}`, [JSON.stringify(rows)])); return send(201); }
        if (t && req.method === "GET") return send(200, await as(db, uid, q => q(`select * from public.${t}`)));
      }
      send(404, { message: "not in the test server" });
    } catch (e: any) { send(e.code === "42501" ? 403 : e.code?.startsWith("23") ? 409 : 400, { code: e.code, message: e.message }); }
  });
  await new Promise<void>(r => server.listen(port, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${(server.address() as { port: number }).port}`, db, log, flags, stop: () => new Promise<void>(r => { server.closeAllConnections(); server.close(() => r()); }) };
}
