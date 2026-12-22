/* The living object: one canvas for the whole app. It draws only when something changed, and never holds up a tap.
   The page tells it what happened (setDay, setHistory) and where to sit (setSlot); focus and closing are its two big moves. */
import { elapsed, type Timer } from "@/lib/timer";
import type { AreaName } from "@/lib/schema";
import { clamp, inOut, lerp, outQuint, smooth, Spring } from "./motion";
import { BAKE, BARK, BITS_F, BITS_V, FULL, RING, S0 } from "./shaders";

export interface Act { key: string; start: number; end: number; area: AreaName; size: number }
export interface Past { v: number; acts: [number, number, AreaName][] }
export interface FocusView { timer: Timer; area: AreaName; from: number }
const AREAS: AreaName[] = ["health", "focus", "reading", "journal", "tasks", "money"];
const DYES = ["#0f8f6c", "#2a5fd0", "#e2a012", "#b02f7b", "#3b3f63", "#d9532f"];
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const turn = (m: number) => ((((m - 720) / 1440) % 1) + 1.5) % 1 - 0.5, SEAL_MS = 3200, BITS = 160;
interface Spot { x: number; y: number; R: number }
interface Bit { x: number; y: number; m: number; g: number; t: number; d: number; s: number; r: number; w: number; b: number; c: number[]; seed: number; land?: () => void }
type G = WebGL2RenderingContext; type Prog = { use(v: Record<string, unknown>): void };

export class Stage {
  /** How full the lungs are, from 0 to 1, while someone follows a breathing pattern. The ring grows and settles with it. */
  breathe: (() => number) | null = null;
  broken = false; onBroken = () => {}; onDrawn: (() => void) | null = null;
  private gl: G | null = null; private W = 0; private H = 0; private dpr = 1; private raf = 0; private nap: ReturnType<typeof setTimeout> | undefined; private last = 0; private T = 0; private dirty = true; private dead = false; private drift = 0;
  private F = new Spring(0, 0.62); private C = new Spring(0, 0.7); private kick = new Spring(0, 0.42, 0.32); private move = new Spring(1, 0.5, 0.92); private zoom = new Spring(0, 0.8); private edges: number[] = []; private span: number | null = null; private near = new Spring(0, 0.4); private fineAt = 0; private data: { N: number; day: Float32Array; lut: Uint8Array; st: Uint8Array; M: number } | null = null;
  private slot: HTMLElement | null = null; private from: Spot | null = null; private at: Spot = { x: 0, y: 0, R: 0 };
  private acts = new Map<string, Act & { g: Spring; gone?: boolean }>(); private awaited = new Set<string>(); private fly: Bit[] = []; private now = 720; private share = 0;
  private sealX = 0; private sealAnim: { t: number; ms: number; from: number; to: number; done?: () => void } | null = null; private closed = false;
  private focus: FocusView | null = null; private lastFocus: FocusView | null = null; private lastSes = 0;
  private past: Past[] = []; private pastKey = ""; private bakeDue = false; private tex: Record<string, WebGLTexture> = {}; private prog!: Prog; private bitProg!: Prog; private woodProg!: Prog; private bitVao!: WebGLVertexArrayObject; private bitBuf!: WebGLBuffer; private bitData = new Float32Array(BITS * 9); private bitN = 0; private strip = new Uint8Array(2048 * 4);
  private layers: { e: HTMLElement; d: number; x: number; y: number }[] | null = null; private room: number[] | null = null; private undo: (() => void)[] = [];
  private frames = new Set<() => void>(); private eye = new ResizeObserver(() => this.relayout());      // text can settle after the ring is drawn, so it follows

  constructor(private canvas: HTMLCanvasElement, private fill: HTMLElement, private calm: () => boolean) {
    const on = (t: EventTarget, e: string, f: () => void) => { t.addEventListener(e, f, { passive: true }); this.undo.push(() => t.removeEventListener(e, f)); };
    on(window, "resize", () => this.resize()); on(window, "scroll", () => this.wake()); on(document, "visibilitychange", () => { if (!document.hidden) this.wake(); });
    this.resize();
    const start = () => { if (this.dead) return; try { this.init(); } catch (e) { console.warn("The ring falls back to a drawing:", e); this.fail(); } };
    const lost = (e: Event) => { e.preventDefault(); this.fail(); }; canvas.addEventListener("webglcontextlost", lost); this.undo.push(() => canvas.removeEventListener("webglcontextlost", lost));
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 600 }); else setTimeout(start, 60);     // the page is usable before the picture exists
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.nap); this.eye.disconnect(); this.undo.forEach(f => f()); this.gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
  private fail() { this.gl = null; this.broken = true; this.canvas.style.display = "none"; this.onBroken(); this.wake(); }

  /* ---- what the page tells it ---- */
  setSlot(e: HTMLElement | null, there = false) { if (e === this.slot) return; if (e) { this.from = this.at.R && !there ? { ...this.at } : null; if (this.from && !this.calm()) { this.move.jump(0); this.move.to = 1; } else this.move.jump(1); } this.slot = e; this.eye.disconnect(); for (const x of [this.wall(), document.body]) if (e && x) this.eye.observe(x); this.layers = null; this.wake(); }
  setDay(acts: Act[], now: number, share: number, closed: boolean) {
    const first = !this.acts.size && !this.T, seen = new Set<string>();
    for (const a of acts) { seen.add(a.key); const o = this.acts.get(a.key); if (o) { Object.assign(o, a); o.gone = false; if (!this.awaited.has(a.key)) this.aim(o.g, a.size); } else { const g = new Spring(first || this.calm() ? a.size : 0, 0.5, 0.62); this.acts.set(a.key, { ...a, g }); if (!this.awaited.has(a.key)) this.aim(g, a.size); } }
    for (const [k, o] of this.acts) if (!seen.has(k)) { o.gone = true; o.g.damping = 1; this.aim(o.g, 0); }
    this.now = now; this.share = share; if (closed !== this.closed && !this.sealAnim) { this.closed = closed; if (first || this.calm() || closed) this.sealX = closed ? 1 : 0; else this.sealAnim = { t: 0, ms: 520, from: this.sealX, to: 0 }; } this.wake();
  }
  setHistory(p: Past[]) { const k = p.length + ":" + p.reduce((a, d) => (a * 31 + Math.round(d.v * 100) + d.acts.length * 7 + (d.acts[0]?.[0] ?? 0)) % 1e9, 7); if (k === this.pastKey) return; this.pastKey = k; this.past = p; this.bakeDue = true; this.wake(); }
  /** How many of the newest days fill the trunk. Null shows them all. One steady zoom, from a week to a year. */
  setWindow(days: number | null, instant = false) { this.span = days; const e = this.edges, i = days == null ? 0 : e.length - days, to = Math.log(i > 0 ? Math.max(0.01, 1 - e[i]) : 1); if (instant || this.calm()) this.zoom.jump(to); else this.zoom.to = to; if (to !== this.fineAt) this.near.to = 0; this.wake(); }
  private aim(s: Spring, to: number) { if (this.calm()) s.jump(to); else s.to = to; }
  /** Material leaves the tick and lands in the ring. The tick itself is already done by the time this starts. */
  flyFrom(e: HTMLElement, a: Act) {
    if (this.calm() || !this.gl) return; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, c = hex(DYES[AREAS.indexOf(a.area)]), n = a.size < 1 ? 14 : 30; this.awaited.add(a.key); let landed = false;
    const land = () => { if (landed) return; landed = true; this.awaited.delete(a.key); const o = this.acts.get(a.key); if (o && !o.gone) { o.g.to = o.size; this.kick.v += 9 * a.size + 3; } };
    for (let i = 0; i < n; i++) this.fly.push({ x: x + (Math.random() - 0.5) * Math.min(60, r.width * 0.5), y: y + (Math.random() - 0.5) * 24, m: lerp(a.start, a.end, (i + 0.5) / n), g: Math.random() * a.size, t: -Math.random() * 0.11, d: 0.4 + Math.random() * 0.16, s: 4 + Math.random() * 6, r: Math.random() * 6.3, w: (Math.random() - 0.5) * 16, b: (Math.random() - 0.5) * 120 - 60, c: c.map(q => clamp(q * (0.95 + Math.random() * 0.5) + 0.06)), seed: Math.random(), land });
    this.wake();
  }
  setFocus(f: FocusView | null, instant = false) { if (f) this.lastFocus = f; this.focus = f; const to = f ? 1 : 0; if (instant || this.calm()) this.F.jump(to); else this.F.to = to; this.wake(); }
  /** Seals the day. Calls back when it is done, or at once if skipped. */
  seal(done: () => void) { this.closed = true; this.aim(this.C, 1); if (this.calm()) { this.sealX = 1; this.wake(); done(); return; } this.sealAnim = { t: 0, ms: SEAL_MS, from: 0, to: 1, done }; this.wake(); }
  skip() { const s = this.sealAnim; if (!s?.done) return; this.sealAnim = null; this.sealX = 1; this.C.jump(1); this.wake(); s.done(); }
  leaveSeal() { this.aim(this.C, 0); this.wake(); }
  onFrame(f: () => void) { this.frames.add(f); this.wake(); return () => { this.frames.delete(f); }; }
  get spot() { return this.at; } get peel() { return Math.max(this.F.x, this.C.x); }
  relayout() { this.layers = null; this.wake(); }

  /* ---- the clock: one loop, asleep when nothing moves ---- */
  wake() { this.dirty = true; clearTimeout(this.nap); if (!this.raf && !document.hidden && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  private loop = (t: number) => {
    this.raf = 0; const dt = clamp((t - this.last) / 1000, 0, 0.05); this.last = Math.max(this.last, t); this.T += dt; let live = false; this.dirty = false;
    for (const s of [this.F, this.C, this.kick, this.move, this.zoom, this.near]) live = s.step(dt) || live;
    for (const [k, a] of this.acts) { live = a.g.step(dt) || live; if (a.gone && a.g.x === 0) this.acts.delete(k); }
    const s = this.sealAnim; if (s) { s.t += dt * 1000; const k = clamp(s.t / s.ms); this.sealX = s.done ? k : lerp(s.from, s.to, inOut(k)); if (k >= 1) { this.sealAnim = null; s.done?.(); } live = true; }
    if (this.focus) this.drift += dt * 0.06; else if (this.F.x < 0.01) this.drift = 0;
    this.frame(dt); if (this.fly.length || this.breathe) live = true;
    if ((live || this.dirty) && !this.raf) this.raf = requestAnimationFrame(this.loop);
    else if (this.focus && !this.focus.timer.pausedAt && !this.raf) this.nap = setTimeout(() => this.wake(), 200);          // a long session redraws five times a second, not sixty
  };
  private resize() { this.dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.5 : 1.75); this.W = this.canvas.clientWidth; this.H = this.canvas.clientHeight; this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr); this.layers = null; this.wake(); }

  private place(): Spot {
    const { W, H } = this, ph = innerWidth < 900; let a: Spot = this.at; if (!this.slot && !a.R) return a;      // nothing to sit in yet, so nothing is drawn
    if (this.slot?.isConnected) {
      const r = this.slot.getBoundingClientRect(); a = { x: r.left + r.width / 2, y: r.top + r.height / 2, R: Math.min(r.width, r.height) / 2 };
      const dock = this.slot.closest<HTMLElement>("[data-dock]"); if (dock && ph) { const h = dock.offsetHeight, d = Number(dock.dataset.dock), k = smooth(0, 1, scrollY / Math.max(1, h - d)), b = dock.getBoundingClientRect(); a = { x: lerp(a.x, W - 44, k), y: lerp(a.y, b.bottom - d / 2, k), R: lerp(a.R, 27, k) }; }
      if (this.from && this.move.x < 1) a = mix(this.from, a, this.move.x);
    }
    const air = this.breathe && !this.calm() ? 0.72 + this.breathe() * 0.42 : 1, f = { x: W / 2, y: H * (ph ? 0.33 : 0.36), R: (ph ? Math.min(W * 0.27, H * 0.15) : H * 0.165) * air }, c = { x: W / 2, y: H * (ph ? 0.37 : 0.39), R: ph ? Math.min(W * 0.3, H * 0.17) : H * 0.2 };
    return mix(mix(a, f, this.F.x), c, this.C.x);
  }
  private wall() { return this.slot?.closest<HTMLElement>("[data-room]") ?? document.querySelector<HTMLElement>("[data-room]"); }
  /** The interface leaves nearest layer first, and the blue room grows to take its place */
  private peelAway(p: number) {
    if (!this.layers) { this.layers = [...document.querySelectorAll<HTMLElement>("[data-depth]")].map(e => { e.style.transform = ""; const r = e.getBoundingClientRect(); return { e, d: Number(e.dataset.depth), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); }
    const calm = this.calm();
    for (const l of this.layers) {
      const s = l.e.style; if (p <= 0) { s.transform = s.opacity = s.visibility = s.willChange = ""; continue; }
      const k = clamp((p - l.d * 0.42) / 0.58), e = k * k * (3 - 2 * k), dx = l.x - this.at.x, dy = l.y - this.at.y, d = Math.hypot(dx, dy) || 1; s.willChange = "transform,opacity"; s.visibility = k >= 1 && (this.F.to || this.C.to) ? "hidden" : "";
      s.opacity = String(calm ? 1 - k : 1 - smooth(0, 0.7, k)); if (!calm) s.transform = `translate3d(${(dx / d) * 56 * e}px,${(dy / d) * 56 * e}px,0)`;
    }
    const wall = this.wall(); if (wall) wall.style.backgroundColor = p > 0 ? "transparent" : "";      // the fill starts exactly where the room is
    const n = this.fill.style; if (p <= 0) { n.opacity = "0"; this.room = null; return; }
    if (!this.room) { const r = this.wall()?.getBoundingClientRect(); this.room = r ? [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map(v => Math.max(0, v)) : [innerHeight / 2, 0, innerHeight / 2, 0]; }
    const e = calm ? 1 : clamp(p * 1.03); n.opacity = String(calm ? p : 1); n.clipPath = `inset(${this.room.map(v => v * (1 - e) + "px").join(" ")} round ${(innerWidth < 900 ? 0 : 28) * (1 - e)}px)`; n.setProperty("--deep", `${Math.round(e * 100)}%`);
  }
  private frame(dt: number) { const p = clamp(this.peel); this.peelAway(p); this.at = this.place(); this.frames.forEach(f => f()); if (this.gl) this.draw(dt); }

  /* ---- WebGL ---- */
  private init() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false }); if (!gl) throw Error("no WebGL2");
    // Compiling takes a slow phone a while, so all four start together and the page carries on until they are ready.
    const all = [[FULL, RING], [BITS_V, BITS_F], [FULL, BARK], [FULL, BAKE]].map(([v, f]) => begin(gl, v, f)), par = gl.getExtension("KHR_parallel_shader_compile"), left = [...all], made: Prog[] = [];
    const wait = () => { if (this.dead || gl.isContextLost()) return; if (par && !gl.getProgramParameter(left[0].p, par.COMPLETION_STATUS_KHR)) { setTimeout(wait, 30); return; } try { made.push(finish(gl, left.shift()!)); if (left.length) setTimeout(wait); else this.ready(gl, made); } catch (e) { console.warn("The ring falls back to a drawing:", e); this.fail(); } }; wait();
  }
  private ready(gl: G, [ring, bits, bark, wood]: Prog[]) {
    this.gl = gl; this.woodProg = wood; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.prog = ring; this.bitProg = bits;
    this.bitVao = gl.createVertexArray()!; gl.bindVertexArray(this.bitVao); this.bitBuf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.bitBuf); gl.bufferData(gl.ARRAY_BUFFER, this.bitData.byteLength, gl.DYNAMIC_DRAW);
    ([[0, 4, 0], [1, 4, 16], [2, 1, 32]] as const).forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);
    this.tex.today = texture(gl, 2048, 1, this.strip, gl.NEAREST, gl.REPEAT);
    [this.tex.bark, this.tex.barkN] = this.bake(2048, 128, bark, { u_px: 1, u_days: 1 }, gl.REPEAT); this.bakeDue = true; this.wake();
  }
  private bake(w: number, h: number, prog: Prog, vals: Record<string, unknown>, wrap?: number) {
    const gl = this.gl!, t = [0, 1].map(() => texture(gl, w, h, null, gl.LINEAR, wrap)), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0));
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); prog.use(vals); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    t.forEach(x => { gl.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }); return t;
  }
  /** Bakes the closed days. Someone new sees plain heartwood, which is the time before they started. */
  private bakeDays() {
    const gl = this.gl!; this.bakeDue = false; const days = this.past.slice(-365), plain = lerp(0.8, 0, clamp(days.length / 90)), list: Past[] = [{ v: 0.5, acts: [] }, ...days], N = list.length;
    const w = days.map((d, i) => (0.22 + d.v) * (1 / (days.length - i + 7) + 0.017)), tot = w.reduce((a, b) => a + b, 0) || 1, day = new Float32Array(N * 4), lut = new Uint8Array(4096 * 4), start = days.length ? Math.max(plain, 0.012) : 1; let t = start; day.set([0, start, 0.5, 0], 0);
    w.forEach((x, i) => { const s = (x / tot) * (1 - start); day.set([t, s, days[i].v, i + 1], (i + 1) * 4); t += s; }); this.edges = days.map((_, i) => day[(i + 1) * 4]); if (this.span != null) this.setWindow(this.span, !this.T);
    for (let i = 0, d = 0; i < 4096; i++) { while (d < N - 1 && (i + 0.5) / 4096 > day[d * 4] + day[d * 4 + 1]) d++; lut.set([d & 255, d >> 8, 0, 255], i * 4); }
    const M = 288, st = new Uint8Array(M * N * 4), dye = DYES.map(hex); list.forEach((d, y) => d.acts.forEach(([a, b, area]) => { const c = (turn((a + b) / 2) + 0.5) * M, h = Math.max(1.2, ((b - a) / 1440) * M / 2), k = dye[Math.max(0, AREAS.indexOf(area))]; for (let x = Math.floor(c - h); x <= c + h; x++) { const i = (y * M + ((x + M) % M)) * 4; for (let q = 0; q < 3; q++) st[i + q] = k[q] * 235; st[i + 3] = 235; } }));
    this.data = { N, day, lut, st, M }; this.bakeWood("wood", 1); this.fineAt = 0; this.near.jump(0);
  }
  private bakeWood(name: "wood" | "fine", z: number) {
    const gl = this.gl!, { N, day, lut, st, M } = this.data!, old = [this.tex[name], this.tex[name + "N"]], tl = texture(gl, 4096, 1, lut), ts = texture(gl, M, N, st), td = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, td); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, day); filter(gl, gl.NEAREST, gl.CLAMP_TO_EDGE);
    const px = innerWidth < 900 ? 1024 : 1536; [this.tex[name], this.tex[name + "N"]] = this.bake(px, px, this.woodProg, { u_z: z, u_px: px, u_days: N, u_lut: tl, u_day: td, u_stain: ts }); [tl, ts, td, ...old].forEach(x => x && gl.deleteTexture(x));
  }
  private bit(x: number, y: number, s: number, r: number, c: number[], a = 1, seed = 0) { if (this.bitN < BITS) this.bitData.set([x, y, s, r, c[0], c[1], c[2], a, seed], this.bitN++ * 9); }
  private draw(dt: number) {
    const gl = this.gl!, g = this.at; if (this.bakeDue) this.bakeDays();
    if (Math.abs(this.zoom.x - this.zoom.to) < 0.04 && this.zoom.to < 0 && this.fineAt !== this.zoom.to) { this.bakeWood("fine", Math.exp(this.zoom.to)); this.fineAt = this.zoom.to; this.aim(this.near, 1); this.wake(); }      // the zoom has settled: draw the days in view again, sharp
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!g.R) return;
    const { x: F } = this.F, z = this.sealX, late = smooth(1055, 1205, this.now), la = -0.95 + late * 0.35 + this.drift + (this.sealAnim?.done ? smooth(0.22, 0.92, z) * 6.2832 : 0), el = lerp(lerp(0.95, 0.72, late), 0.62, smooth(0.3, 1, z)), L = [Math.sin(la) * 0.8, Math.cos(la) * 0.8, el];
    const lc = [0, 1, 2].map(i => lerp(lerp(1, [1.05, 0.975, 0.87][i], late), [0.95, 0.94, 0.95][i], z) * lerp(1.14, 1.04, F)), press = z > 0 && z < 1 ? Math.sin(clamp((z - 0.46) / 0.12) * Math.PI) * 0.018 : 0, R = g.R * (1 - press) * (1 + this.kick.x * 0.0035);
    const list: [number, number, number, number][] = [], keep = 1 - F; for (const a of this.acts.values()) { const k = a.g.x * keep; if (k > 0.004) list.push([turn((a.start + a.end) / 2), Math.max(a.end - a.start, 14) / 2880, clamp(k), AREAS.indexOf(a.area)]); }
    const f = this.focus ?? (F > 0 ? this.lastFocus : null); if (this.focus) this.lastSes = this.focus.timer.plannedMs ? elapsed(this.focus.timer, Date.now()) / this.focus.timer.plannedMs : (elapsed(this.focus.timer, Date.now()) / 3.6e6) % 1; const ses = f ? this.lastSes : 0, nt = turn(f && F > 0 ? f.from : this.now); if (ses > 0 && f && F > 0) list.push([nt + ses / 2, ses / 2, F, AREAS.indexOf(f.area)]);
    const st = this.strip; st.fill(0); for (let i = 1; i < st.length; i += 4) st[i] = 255;
    for (const [c, h, k, a] of list) { const x0 = Math.round((c - h + 0.5) * 2048), x1 = Math.max(x0 + 1, Math.round((c + h + 0.5) * 2048)); for (let x = x0; x < x1; x++) { const j = (((x % 2048) + 2048) % 2048) * 4, e = Math.min(1, (Math.min(x - x0, x1 - 1 - x) + 1) / 5), v = k * 255 * (0.55 + 0.45 * e); if (v > st[j]) { st[j] = v; st[j + 1] = a * 20; } } }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.today); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, 1, gl.RGBA, gl.UNSIGNED_BYTE, st);
    const q = R * 1.34, d = this.dpr; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor((g.x - q) * d)), Math.max(0, Math.floor((this.H - g.y - q) * d)), Math.max(0, Math.ceil(2 * q * d)), Math.max(0, Math.ceil(2 * q * d)));
    this.onDrawn?.(); this.onDrawn = null; this.prog.use({ u_zoom: Math.min(1, Math.exp(this.zoom.x)), u_res: [this.W, this.H], u_dpr: d, u_c: [g.x, g.y], u_R: R, u_s1: lerp(0.93, 0.935, F), u_sealW: 0.022 + 0.046 * this.share, u_seal: z <= 0 ? 0 : z >= 0.42 ? 1 : inOut(z / 0.42) * 0.98 + 0.02 * (z / 0.42), u_from: turn(this.now), u_now: nt, u_f: F, u_ses: ses, u_wave: z > 0.46 && z < 1 ? inOut(clamp((z - 0.46) / 0.34)) * 1.36 : 0, u_sh: 1 + 1.5 * Math.sin(clamp((z - 0.4) / 0.6) * Math.PI), u_l: L, u_lc: lc, u_tone: DYES.flatMap(hex), u_near: this.near.x, u_fine: this.tex.fine ?? this.tex.wood, u_fineN: this.tex.fineN ?? this.tex.woodN, u_wood: this.tex.wood, u_woodN: this.tex.woodN, u_bark: this.tex.bark, u_barkN: this.tex.barkN, u_today: this.tex.today });
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); this.bitN = 0;
    for (const p of this.fly) {
      p.t += dt; if (p.t < 0) continue; const k = clamp(p.t / p.d), e = k * k * (3 - 2 * k), an = turn(p.m) * 6.2832, rr = g.R * lerp(0.835, 0.925, p.g), tx = g.x + Math.sin(an) * rr, ty = g.y - Math.cos(an) * rr, mx = (p.x + tx) / 2, my = (p.y + ty) / 2 + p.b;
      const x = (1 - e) ** 2 * p.x + 2 * e * (1 - e) * mx + e * e * tx, y = (1 - e) ** 2 * p.y + 2 * e * (1 - e) * my + e * e * ty; this.bit(x + 2, y + 4, p.s * 1.1, 0, [0, 0, 0.05], 0.16 * (1 - k), -1); this.bit(x, y, p.s * lerp(1, 0.55, k) * clamp(k * 8), p.r + p.w * p.t, p.c, smooth(1, 0.88, k), p.seed); if (k > 0.72) p.land?.();
    }
    this.fly = this.fly.filter(p => p.t < p.d);
    if (this.sealAnim?.done && z < 0.56) for (let i = 0; i < 46; i++) { const h = i / 46, born = h * 0.42, age = (z - born) / 0.13; if (age < 0 || age > 1) continue; const an = (turn(this.now) + inOut(clamp(born / 0.42))) * 6.2832, rr = R * 0.955 * (1 + (Math.sin(i * 91.7) * 0.5 + 0.5) * 0.24 * outQuint(age)); this.bit(g.x + Math.sin(an + age * 0.05 * Math.sin(i * 7)) * rr, g.y - Math.cos(an) * rr + age * age * 16, 4 + 4 * (Math.sin(i * 33.3) * 0.5 + 0.5), i + age * 5, [0.86, 0.74, 0.55], 1 - age, h); }
    if (this.bitN) { gl.bindVertexArray(this.bitVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.bitBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.bitData.subarray(0, this.bitN * 9)); this.bitProg.use({ u_res: [this.W, this.H], u_l: L }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bitN); gl.bindVertexArray(null); }
  }
}
const mix = (p: Spot, q: Spot, k: number): Spot => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), R: p.R * (Math.max(q.R, 1) / Math.max(p.R, 1)) ** k });
function filter(gl: G, f: number, w: number) { for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, f); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, w); }
function texture(gl: G, w: number, h: number, data: Uint8Array | null, f: number = gl.NEAREST, wrap: number = gl.CLAMP_TO_EDGE) { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); filter(gl, f, wrap); return t; }
type Begun = { p: WebGLProgram; parts: WebGLShader[] };
function begin(gl: G, vs: string, fs: string): Begun {
  const parts: WebGLShader[] = [], p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const o = gl.createShader(t)!; gl.shaderSource(o, "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n" + s); gl.compileShader(o); gl.attachShader(p, o); parts.push(o); }
  gl.linkProgram(p); return { p, parts };
}
function finish(gl: G, { p, parts }: Begun): Prog {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(parts.map(o => gl.getShaderInfoLog(o)).join(" ") || (gl.getProgramInfoLog(p) ?? "link")); parts.forEach(o => gl.deleteShader(o));
  const u: Record<string, [WebGLUniformLocation, number, number]> = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i)!; u[a.name.replace("[0]", "")] = [gl.getUniformLocation(p, a.name)!, a.type, a.size]; }
  return { use(vals) { gl.useProgram(p); let unit = 0; for (const k in vals) { const e = u[k]; if (!e) continue; const [l, t] = e, v = vals[k] as never; if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); } else gl.uniform1i(l, v); } } };
}
