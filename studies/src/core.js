/* Shared by all three studies: sample data, behaviour, timing and the WebGL plumbing.
   Each study supplies its own look through window.STUDY (see a.js, b.js, c.js). */
const APP_NAME = "Planner"; // TODO: name
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const outQuint = k => 1 - Math.pow(1 - k, 5), inOut = k => k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2;
const CAPTURE = /[?&]capture/.test(location.search);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- sample day ---------- */
const START = 17 * 60 + 35;                       // the study's clock, 5:35 pm
const AREAS = ["health", "focus", "reading", "journal", "tasks"];
const ITEMS = [
  { id: "walk", kind: "habit", name: "Morning walk", full: "25 min", tiny: "10 min", dur: 25, tdur: 10, area: "health", score: 84, at: 7 * 60 + 5, size: 1 },
  { id: "speak", kind: "habit", name: "Speaking practice", full: "10 min", tiny: "2 min", dur: 10, tdur: 2, area: "focus", score: 71, at: 8 * 60 + 20, size: .5 },
  { id: "gym", kind: "habit", name: "Gym, pull day", full: "55 min", tiny: "10 min", dur: 55, tdur: 10, area: "health", score: 76, at: null },
  { id: "read", kind: "habit", name: "Read", full: "20 pages", tiny: "5 pages", dur: 30, tdur: 8, area: "reading", score: 81, at: null },
  { id: "journal", kind: "habit", name: "Journal", full: "One prompt", tiny: "One line", dur: 15, tdur: 3, area: "journal", score: 68, at: null },
  { id: "pset", kind: "task", name: "Finish problem set 6", full: "Due 9 pm, about 50 min", dur: 50, area: "focus", at: null },
  { id: "lab", kind: "task", name: "Email the lab about Thursday", full: "5 min", dur: 5, area: "tasks", at: 13 * 60 + 5, size: 1 },
  { id: "bill", kind: "task", name: "Pay the phone bill, ₹299", full: "5 min", dur: 5, area: "tasks", at: null },
];
const EVENTS = [[540, 690, "Lectures"], [760, 800, "Lunch with Meera"], [840, 915, "Lab"], [1110, 1170, "Gym"], [1185, 1215, "Dinner"], [1245, 1275, "Call home"]];
const NEXTS = [
  { id: "pset", title: "Finish problem set 6", why: "Due at 9 pm. It takes about 50 minutes, so it fits before gym.", min: 50 },
  { id: "gym", title: "Gym, pull day", why: "Planned for 6:30 pm. 55 minutes, or 10 if today is heavy.", min: 55 },
  { id: "read", title: "Read 20 pages", why: "You are on page 142. It takes about 30 minutes.", min: 30 },
];
const MOODS = ["Rough", "Low", "Okay", "Good", "Great"];
const DAYS_BEFORE = 142;
/* 142 sample days: weekday rhythm, a slow improvement and one hard fortnight */
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(20261222);
const HISTORY = Array.from({ length: DAYS_BEFORE }, (_, i) => {
  const wd = (i + 1) % 7, hard = i > 78 && i < 92, base = hard ? .22 : .52 + .28 * i / DAYS_BEFORE;
  const v = clamp(base + (wd > 4 ? -.12 : .06) + (rnd() - .5) * .42, .06, 1), acts = [];
  const add = (p, h, d, a) => { if (rnd() < p * (.35 + v)) acts.push([h * 60 + (rnd() - .5) * 70, d * (.6 + rnd() * .8), a]); };
  add(.8, 7.2, 30, 0); add(.6, 8.5, 14, 1); add(.7, 11, 90, 1); add(.45, 13.2, 20, 4); add(.75, 15.5, 80, 1);
  add(wd > 4 ? .2 : .85, 18.2, 60, 0); add(.7, 21.3, 40, 2); add(.65, 22.6, 18, 3); add(.4, 23.6, 30, 2);
  return { v, acts };
});

const S = { clock: START, closed: false, mood: null, next: 0, extra: [], moved: {} };
const byId = id => ITEMS.find(i => i.id === id);
const doneCount = () => ITEMS.filter(i => i.at != null).length;
const time = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), n = m % 60; return `${h % 12 || 12}${n ? ":" + String(n).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}`; };

/* ---------- springs, tweens, one clock ---------- */
class Spring {
  constructor(x, response = .45, damping = 1) { this.x = this.to = x; this.v = 0; this.r = response; this.d = damping; }
  set(to) { this.to = to; if (calm()) { this.x = to; this.v = 0; } wake(); }
  jump(x) { this.x = this.to = x; this.v = 0; wake(); }
  step(dt) {
    if (this.x === this.to && !this.v) return false;
    const w = 6.2832 / this.r, n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-w * w * (this.x - this.to) - 2 * this.d * w * this.v) * h; this.x += this.v * h; }
    if (Math.abs(this.x - this.to) < 4e-4 && Math.abs(this.v) < 4e-3) { this.x = this.to; this.v = 0; }
    return true;
  }
}
const springs = new Set(), tweens = new Set();
const spring = (...a) => { const s = new Spring(...a); springs.add(s); return s; };
const tween = (ms, fn, end) => { const t = { t: 0, ms, fn, end }; tweens.add(t); wake(); return t; };
let raf = 0, last = 0, vt = 0, T = 0, dirty = true;
const WALL0 = Date.now(), wall = () => CAPTURE ? WALL0 + vt : Date.now();
function wake() { dirty = true; if (!CAPTURE && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function advance(dt) {
  T += dt; let live = dirty; dirty = false;
  for (const s of springs) live = s.step(dt) || live;
  for (const t of [...tweens]) { t.t += dt * 1000; const k = clamp(t.t / t.ms); t.fn(k); if (k >= 1) { tweens.delete(t); t.end && t.end(); } live = true; }
  if (focus.on || seal.playing) live = true;
  if (live) frame(dt);
  return live;
}
// drawing may itself call wake(), so check before asking for a frame: never run two loops
function loop(now) { raf = 0; const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);   // a frame can carry a stamp from before wake()
  if ((advance(dt) || dirty) && !raf) raf = requestAnimationFrame(loop); }
document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });

const F = spring(0, .62), C = spring(0, .7), SEAL = { x: 0 };     // focus, closing stage, the seal itself (0 to 1)
const KICK = spring(0, .42, .32);                                  // small physical reaction when something lands
ITEMS.forEach(i => { i.g = spring(i.at != null ? i.size : 0, .5, .62); if (i.at != null) i.end = i.at + (i.size < 1 ? i.tdur : i.dur); });

/* ---------- page ---------- */
const rowHTML = i => `<li class="row" data-id="${i.id}">
  <button class="tick" role="checkbox" aria-checked="false" aria-label="${i.name}"><span class="mark" aria-hidden="true">${STUDY.mark}</span></button>
  <div class="what"><span class="name">${i.name}</span><span class="detail num"></span></div>
  ${i.kind === "habit" ? `<div class="end"><button class="small-btn">Just ${i.tiny.toLowerCase()}</button><span class="score num" title="Consistency over the last month">${i.score}%</span></div>` : "<span></span>"}</li>`;
const link = (f, t, k) => `<a href="${f}"${STUDY.key === k ? ' aria-current="page"' : ""}>${t}</a>`;
document.title = `${STUDY.name}: motion study`;
document.body.dataset.study = STUDY.key;
const pageHTML = () => `
<a class="skip" href="#main">Skip to today</a>
<div id="app">
  <nav class="nav" aria-label="Areas" data-depth="1"><ul>
    ${["Today", "Calendar", "Habits", "Health", "Focus", "Money", "Reading", "Journal", "Insights"].map(n => `<li class="${["Today", "Calendar", "Habits", "Focus"].includes(n) ? "" : "wide"}"><button${n === "Today" ? ' aria-current="page"' : ""}>${n}</button></li>`).join("")}
    <li class="phone"><button>More</button></li></ul></nav>
  <main id="main">
    <div class="band"><header class="head" data-depth=".9"><h1>Tuesday <span>22 December</span></h1><p class="clock num"></p></header>
      <div class="slot" aria-hidden="true"></div>
      <p class="status num" role="status" data-depth=".8"></p></div>
    <div class="col1"><section class="next" data-depth="0" aria-labelledby="h-next"><h2 id="h-next"></h2><p class="why"></p>
      <div class="acts"><button class="btn primary" id="start"></button><button class="btn quiet" id="swap">Something else</button></div></section>
    <section class="habits" data-depth=".2" aria-labelledby="h-hab"><h2 id="h-hab">Habits today</h2><ul>${ITEMS.filter(i => i.kind === "habit").map(rowHTML).join("")}</ul></section>
    <section class="three" data-depth=".35" aria-labelledby="h-three"><h2 id="h-three">Top three</h2><ul>${ITEMS.filter(i => i.kind === "task").map(rowHTML).join("")}</ul></section>
    </div><div class="col2"><section class="day" data-depth=".5" aria-labelledby="h-day"><h2 id="h-day">The day</h2><ol>${EVENTS.map(([a, b, n]) => `<li style="--a:${a};--b:${b}" data-a="${a}" data-b="${b}"><span class="ev">${n}</span><span class="when num">${time(a)}</span></li>`).join("")}</ol></section>
    <section class="money" data-depth=".6" aria-labelledby="h-mon"><h2 id="h-mon">Safe to spend today</h2><p class="big num" aria-label="₹412">${STUDY.key === "b" ? [..."₹412"].map(c => `<span>${c}</span>`).join("") : "₹412"}</p>
      <details><summary>How is this worked out?</summary><p class="num">₹12,000 budget, less ₹6,680 spent and ₹1,200 in bills still due, over the 10 days left.</p></details></section>
    <section class="book" data-depth=".65" aria-labelledby="h-book"><h2 id="h-book">Reading now</h2><p class="title">The Design of Everyday Things</p><p class="pages num"></p><div class="prog" aria-hidden="true"><i></i></div></section>
    <section class="mood" data-depth=".7"><fieldset><legend>How is today going?</legend><div class="mood-set">${MOODS.map((m, i) => `<label><input type="radio" name="mood" value="${i}"><span>${m}</span></label>`).join("")}</div></fieldset></section>
    <section class="closing" data-depth=".4"><button class="btn close" id="close">Close the day</button></section></div>
  </main>
  <footer class="tools" data-depth=".9"><span>Motion study with sample data.</span>${link("a-growth-rings.html", "Growth rings", "a")}${link("b-instrument.html", "Instrument", "b")}${link("c-terrain.html", "Terrain", "c")}<button id="reset">Start the day again</button></footer>
</div>
`;
const scenes = `
<div id="night"></div><canvas id="gl" aria-hidden="true"></canvas><div id="marks" aria-hidden="true"></div>
<section class="scene" id="focus" role="dialog" aria-modal="true" aria-label="Focus"><p class="intent"></p><p class="left num" role="timer"></p><p class="note num"></p>
  <div class="acts"><button class="btn" id="end">End focus</button><button class="btn" id="pause">Pause</button></div><button id="fast" aria-pressed="false">Study tool: run 60 times faster</button></section>
<section class="scene" id="sealed" role="dialog" aria-modal="true" aria-labelledby="h-seal"><h2 id="h-seal"></h2><p class="num"></p><button class="btn" id="back">Back to today</button></section>
<p id="say" role="status"></p>
<dialog id="closer" aria-labelledby="h-close"><form method="dialog">
  <h2 id="h-close" tabindex="-1" autofocus>Close Tuesday</h2><p class="sum num"></p>
  <fieldset><legend>How was it?</legend><div class="mood-set">${MOODS.map((m, i) => `<label><input type="radio" name="mood2" value="${i}"><span>${m}</span></label>`).join("")}</div></fieldset>
  <fieldset><label class="lab" for="good">One good thing</label><input id="good" type="text" autocomplete="off" placeholder="Meera saved me a seat at lunch"></fieldset>
  <fieldset class="left"><legend>What to do with the rest</legend><ul></ul></fieldset>
  <div class="acts"><button class="btn quiet" value="cancel">Not yet</button><button class="btn primary" value="seal">Close the day</button></div></form></dialog>`;
document.body.innerHTML = (STUDY.html || pageHTML)() + scenes;

const say = (t, id) => { const e = $("#say"); e.textContent = t; e.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove("on"), 2600); };
function sync() {
  $(".clock").textContent = S.closed ? "Closed" : time(S.clock);
  const d = doneCount();
  $(".status").innerHTML = `<b>${d} of ${ITEMS.length} done</b> <span>78% consistent this month</span>`;
  for (const i of ITEMS) {
    const r = $(`.row[data-id=${i.id}]`), on = i.at != null;
    r.classList.toggle("done", on); r.classList.toggle("tiny", on && i.size < 1); r.dataset.area = i.area;
    $(".tick", r).setAttribute("aria-checked", on);
    $(".detail", r).textContent = on ? `${i.size < 1 ? i.tiny : i.kind === "task" ? "Done" : i.full}, ${time(i.end)}` : i.logged ? `${i.logged} min in, ${i.full.toLowerCase()}` : i.full;
    const s = $(".small-btn", r); if (s) s.hidden = on;
  }
  $$(".day li").forEach(li => li.classList.toggle("past", +li.dataset.b <= S.clock));
  const n = NEXTS.map((x, k) => NEXTS[(S.next + k) % NEXTS.length]).find(x => byId(x.id).at == null);
  $(".next").classList.toggle("all", !n);
  $("#h-next").textContent = n ? n.title : "Nothing left that can't wait";
  $(".why").textContent = n ? n.why : "The rest of the evening is yours.";
  $("#start").textContent = n ? `Start, ${n.min} min` : "Close the day"; $("#start").dataset.id = n ? n.id : ""; $("#swap").hidden = !n;
  const rd = byId("read"), pg = 142 + (rd.at != null ? (rd.size < 1 ? 5 : 20) : 0);
  $(".pages").textContent = `Page ${pg} of 368. At 18 pages a day you finish around 3 January.`; $(".prog i").style.transform = `scaleX(${pg / 368})`;
  $("#close").textContent = S.closed ? "Open the day again" : "Close the day";
  $$(".tick,.small-btn").forEach(b => b.disabled = S.closed);
  STUDY.page && STUDY.page(); glReady && STUDY.sync && STUDY.sync(); wake();
}

/* ---------- 1. tick ---------- */
function reclock() { S.clock = Math.max(START, ...ITEMS.map(i => i.end || 0), ...S.extra.map(e => e.end)); }
function tick(id, tiny, from, quiet) {
  const i = byId(id);
  if (i.at != null) { i.at = null; i.end = 0; i.g.d = 1; i.g.set(0); reclock(); sync(); return; }
  i.at = S.clock; i.size = tiny ? .5 : 1; i.end = i.at + (tiny ? i.tdur : i.dur); i.drawAt = i.at; i.drawEnd = i.end; S.clock = i.end;
  sync(); i.g.d = .62;
  const land = () => { if (i.at == null) return; i.g.set(i.size); if (!calm()) { KICK.v += 9 * i.size + 3; } wake(); };
  if (quiet || calm()) return land();
  const b = $(".mark", from).getBoundingClientRect();
  STUDY.flight({ x: b.left + b.width / 2, y: b.top + b.height / 2, item: i, land });
}
document.addEventListener("click", e => {
  const t = e.target.closest(".tick,.small-btn"); if (!t) return;
  const r = t.closest(".row"); tick(r.dataset.id, t.matches(".small-btn"), r);
  if (t.matches(".small-btn")) $(".tick", r).focus({ preventScroll: true });
});
$("#swap").onclick = () => { S.next = (NEXTS.findIndex(x => x.id === $("#start").dataset.id) + 1) % NEXTS.length; sync(); };
$$(".nav button").forEach(b => b.onclick = () => b.textContent !== "Today" && say(`${b.textContent} is not part of this study. Only Today is built.`));
$$("input[name=mood],input[name=mood2]").forEach(r => r.onchange = () => { S.mood = +r.value; $$(`input[type=radio][value="${r.value}"]`).forEach(x => x.checked = true); });
$("#reset").onclick = () => { location.reload(); scrollTo(0, 0); };

/* ---------- 2. focus: computed from timestamps, never counted ---------- */
const focus = { on: false, total: 0, carry: 0, since: 0, speed: 1, paused: false, id: null };
focus.elapsed = () => focus.id ? Math.min(focus.total, focus.carry + (focus.paused ? 0 : (wall() - focus.since) / 1000 * focus.speed)) : 0;
const hold = () => { focus.carry = focus.elapsed(); focus.since = wall(); };
let wl = null;
$("#start").onclick = () => {
  const n = NEXTS.find(x => x.id === $("#start").dataset.id); if (!n) return openCloser();
  Object.assign(focus, { on: true, id: n.id, total: n.min * 60, carry: 0, since: wall(), speed: 1, paused: false, from: S.clock, area: byId(n.id).area });
  $("#fast").setAttribute("aria-pressed", "false"); $("#pause").textContent = "Pause"; $("#pause").hidden = false; $("#end").textContent = "End focus";
  $("#focus .intent").textContent = n.title; F.set(1); $("#app").inert = true; $("#focus").classList.add("on"); $("#end").focus({ preventScroll: true });
  navigator.wakeLock?.request("screen").then(l => wl = l).catch(() => {});
};
$("#pause").onclick = () => { hold(); focus.paused = !focus.paused; $("#pause").textContent = focus.paused ? "Carry on" : "Pause"; };
$("#fast").onclick = () => { hold(); focus.speed = focus.speed > 1 ? 1 : 60; $("#fast").setAttribute("aria-pressed", focus.speed > 1); };
const reveal = () => layers?.forEach(l => l.e.style.visibility = "");        // hidden things cannot take the keyboard focus back
const later = t => tween(650, () => {}, () => say(t));                          // once the focus buttons are gone
function leave() {
  if (!focus.on) return; const sec = focus.elapsed(), min = Math.floor(sec / 60), full = sec >= focus.total, i = byId(focus.id);
  focus.on = false; focus.last = sec / focus.total; wl?.release?.(); wl = null; $("#app").inert = false; F.set(0); $("#focus").classList.remove("on");
  if (full) tick(i.id, false, null, true);
  else if (min) { const g = spring(0, .5, .62); S.extra.push({ at: S.clock, end: S.clock + min, area: i.area, g }); g.set(1); S.clock += min; i.logged = (i.logged || 0) + min; sync(); later(`${min} min logged on “${i.name}”`); }
  else later("Under a minute, so nothing was logged");
  reveal(); $("#start").focus({ preventScroll: true }); wake();
}
$("#end").onclick = leave;

/* ---------- 3. close the day ---------- */
const seal = { playing: false };
function openCloser() {
  const left = ITEMS.filter(i => i.at == null); $(".sum").textContent = `${doneCount()} of ${ITEMS.length} done.`; $("#closer .left").hidden = !left.length;
  $("#closer .left ul").innerHTML = left.map(i => `<li><span>${i.name}</span><button type="button" data-k="0" aria-label="${i.name}: move to tomorrow. Change">Move to tomorrow</button></li>`).join("");
  $$("#closer .left button").forEach(b => b.onclick = () => { const o = ["Move to tomorrow", "Let it go"], k = 1 - b.dataset.k; b.dataset.k = k; b.textContent = o[k]; b.setAttribute("aria-label", `${b.closest("li").firstChild.textContent}: ${o[k].toLowerCase()}. Change`); });
  $("#closer").returnValue = ""; $("#closer").showModal();
}
$("#close").onclick = () => { if (!S.closed) return openCloser(); S.closed = false; const a = SEAL.x; tween(calm() ? 1 : 520, k => SEAL.x = a * (1 - inOut(k))); sync(); };
$("#closer").addEventListener("close", () => { if ($("#closer").returnValue === "seal") play(); });
function play() {
  S.closed = true; $("#say").classList.remove("on"); sync(); $("#app").inert = true; C.set(1); seal.playing = true; $("#h-seal").textContent = ""; 
  const d = doneCount(), [h, p] = STUDY.sealed(d, ITEMS.length);
  const done = () => { if (!seal.playing) return; seal.playing = false; SEAL.x = 1; const s = $("#sealed"); $("#h-seal").textContent = h; $("p", s).textContent = p; s.classList.add("on"); s.dataset.t = T; $("#back").focus({ preventScroll: true }); wake(); };
  seal.skip = () => { tweens.delete(seal.tw); C.jump(1); done(); };
  if (calm()) return done();
  seal.tw = tween(STUDY.sealMs, k => { SEAL.x = k; }, done);
}
const skip = e => { if (seal.playing && T - (seal.t0 ?? T) >= 0) { e.preventDefault(); seal.skip(); } };
addEventListener("pointerdown", skip, true);
addEventListener("keydown", e => { if (seal.playing) return skip(e); if (e.key === "Escape" && focus.on) leave(); }, true);
$("#back").onclick = () => { C.set(0); $("#app").inert = false; $("#sealed").classList.remove("on"); reveal(); $("#close").focus({ preventScroll: true }); };

/* ---------- WebGL plumbing: one canvas, drawn only when something changed ---------- */
const cv = $("#gl"), gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: CAPTURE });
let W = 0, H = 0, DPR = 1;
const phone = () => innerWidth < 900;
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t); gl.shaderSource(o, "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n" + s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o) + "\n" + s.split("\n").map((l, i) => i + 3 + " " + l).join("\n").slice(0, 200)); gl.attachShader(p, o);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace("[0]", ""); u[k] = [gl.getUniformLocation(p, a.name), a.type, a.size]; }
  return { p, use(vals) {
    gl.useProgram(p); let unit = 0;
    for (const k in vals) { const e = u[k]; if (!e) continue; const [l, t, s] = e, v = vals[k];
      if (t === gl.FLOAT) s > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v);
      else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); } else gl.uniform1i(l, v); }
  } };
}
const FULL = "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}";
function texture(w, h, ifmt, fmt, type, data, filter, wrap) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
  for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, filter || gl.NEAREST);
  for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, wrap || gl.CLAMP_TO_EDGE); return t;
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/* loose pieces (shavings, balls, dust): one instanced draw */
const BITS_MAX = 160, bits = { n: 0, a: new Float32Array(BITS_MAX * 9), list: [] };
let bitProg, bitVao, bitBuf;
function setupBits(fs) {
  bitProg = program(`layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in float c;uniform vec2 u_res;out vec2 q;out vec4 v;out float seed;
    void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=k*1.6;v=b;seed=c;float s=sin(a.w),o=cos(a.w);vec2 p=a.xy+mat2(o,s,-s,o)*q*a.z;gl_Position=vec4(p/u_res*2.-1.,0,1);gl_Position.y*=-1.;}`,
    `in vec2 q;in vec4 v;in float seed;out vec4 o;uniform vec3 u_l;${NOISE}\n${fs}`);
  bitVao = gl.createVertexArray(); gl.bindVertexArray(bitVao); bitBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bitBuf); gl.bufferData(gl.ARRAY_BUFFER, bits.a.byteLength, gl.DYNAMIC_DRAW);
  [[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);
}
const bit = (x, y, size, rot, c, a = 1, seed = 0) => { if (bits.n >= BITS_MAX) return; bits.a.set([x, y, size, rot, c[0], c[1], c[2], a, seed], bits.n++ * 9); };
function drawBits(light) {
  if (!bits.n) return; gl.bindVertexArray(bitVao); gl.bindBuffer(gl.ARRAY_BUFFER, bitBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bits.a.subarray(0, bits.n * 9));
  bitProg.use({ u_res: [W, H], u_l: light }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bits.n); gl.bindVertexArray(null);
}
/* hour marks and other words that belong to the object */
const marks = {};
function mark(id, text, x, y, o = 1, sc = 1) {
  let e = marks[id]; if (!e) { e = marks[id] = document.createElement("span"); e.dataset.m = id; $("#marks").append(e); }
  if (e._t !== text) e.textContent = e._t = text; e.style.opacity = o; e.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${sc})`;
}
function resize() { DPR = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 1.75); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); layers = null; wake(); }

/* the interface leaves nearest layer first */
let layers = null, lastP = -1, glReady = false;
function peel(p) {
  if (p === lastP && layers) return; lastP = p;
  if (!layers) { layers = $$("[data-depth]").map(e => { e.style.transform = ""; const r = e.getBoundingClientRect(); return { e, d: +e.dataset.depth, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); }
  for (const l of layers) {
    if (p <= 0) { l.e.style.cssText = l.e.style.cssText.replace(/(transform|opacity|visibility|will-change):[^;]+;?/g, ""); continue; }
    const k = clamp((p - l.d * .42) / .58); l.e.style.willChange = "transform,opacity"; l.e.style.visibility = k >= 1 && (F.to || C.to) ? "hidden" : "";
    if (calm()) { l.e.style.opacity = 1 - k; continue; }
    const [t, o] = STUDY.peel(k, l, l.e); l.e.style.transform = t; l.e.style.opacity = o;
  }
}
const mmss = s => { s = Math.ceil(s); const h = Math.floor(s / 60); return `${h}:${String(s % 60).padStart(2, "0")}`; };
function frame(dt) {
  const p = Math.max(F.x, C.x);
  peel(clamp(p)); STUDY.night ? STUDY.night(clamp(p)) : $("#night").style.opacity = clamp(p * (STUDY.nightMax ?? 1));
  if (focus.on) {
    const e = focus.elapsed(), l = $("#focus .left"), t = mmss(focus.total - e); if (l.textContent !== t) l.textContent = t;
    const n = e >= focus.total ? "That is the whole session." : `Ends at ${time(START + (S.clock - START) + focus.total / 60)}. ${STUDY.focusNote(focus)}`; const ne = $("#focus .note"); if (ne.textContent !== n) ne.textContent = n;
    if (e >= focus.total && !$("#pause").hidden) { $("#pause").hidden = true; $("#end").textContent = "Finish and tick it off"; }
  }
  const fs = $("#focus"), fo = smooth(.45, 1, F.x); fs.style.opacity = fo; if (!focus.on) fs.style.visibility = fo > .01 ? "visible" : "hidden"; else fs.style.visibility = "";
  const ss = $("#sealed"); if (ss.classList.contains("on")) { const a = smooth(0, .5, T - ss.dataset.t); ss.style.opacity = a * smooth(.3, .9, C.x); if (a < 1) dirty = true; } 
  if (!glReady) return;
  bits.n = 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  STUDY.draw(dt);
}
const scissor = (x, y, w, h) => { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor(x * DPR)), Math.max(0, Math.floor((H - y - h) * DPR)), Math.max(0, Math.ceil(w * DPR)), Math.max(0, Math.ceil(h * DPR))); };
const scrollK = () => phone() ? clamp(scrollY / (heroH - dockH)) : 0;
let heroH = 1, dockH = 0;
function boot() {
  const cs = getComputedStyle(document.documentElement); heroH = parseFloat(cs.getPropertyValue("--hero")) || 1; dockH = parseFloat(cs.getPropertyValue("--dock")) || 0;
  if (!gl) { document.body.classList.add("nogl"); say("This browser has no WebGL, so the study shows text only."); }
  sync(); resize();
  addEventListener("resize", resize); addEventListener("scroll", wake, { passive: true });
  // the words and buttons are on screen and working before the picture is built
  requestAnimationFrame(() => setTimeout(async () => { await document.fonts.ready; if (gl) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); STUDY.init(); glReady = true; } resize(); layers = null; STUDY.fonts && STUDY.fonts(); sync(); wake(); window.__ready = true; }));
  /* deterministic stepping, for recording frame by frame */
  window.__step = ms => { for (const a of document.getAnimations()) { if (!a.__v) { a.pause(); a.__v = 1; } a.currentTime = (a.currentTime || 0) + ms; const e = a.effect.getComputedTiming().endTime; if (a.currentTime >= e) a.finish(); } vt += ms; advance(ms / 1000); };
}
