/* D. Growth rings, second pass. The ring is now a small emblem of the day; the day itself leads the page.
   Everything about how the ring is drawn comes from a.js. */
Object.assign(STUDY, { key: "d", name: "Growth rings, second pass", focusNote: () => "The ring fills once round as you work." });
const DAY0 = 360, DAY1 = 1500, at = m => (m - DAY0) / (DAY1 - DAY0) * 100;                      // 6 am to 1 am along the strip
/* the last two weeks of each habit: 1 kept, .5 the small version, 0 missed */
const WEEKS = { walk: "11011110111111", speak: "1s01101s110s11", gym: "10110111011011", read: "11101111s11011", journal: "1s0110s0110111" };
const kept = v => v === "1" ? 1 : v === "s" ? .5 : 0;

STUDY.html = () => {
  const row = i => `<li class="row" data-id="${i.id}"><button class="tick" role="checkbox" aria-checked="false" aria-label="${i.name}"><span class="mark" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 28 28"><circle class="hole" cx="14" cy="14" r="12"/><circle class="plug" cx="14" cy="14" r="13"/><path class="chk" d="M8.500 14.500l3.700 3.600 7.300-8"/></svg></span></button>
    <div class="what"><span class="name">${i.name}</span><span class="detail num"></span></div>
    ${i.kind === "habit" ? `<button class="small-btn">Just ${i.tiny.toLowerCase()}</button><div class="weeks" role="img" aria-label="${[...WEEKS[i.id]].filter(v => v !== "0").length} of the last 14 days kept">${[...WEEKS[i.id]].map(v => `<i style="--v:${kept(v)}"${v === "0" ? ' class="off"' : ""}></i>`).join("")}<i class="now"></i></div>` : ""}</li>`;
  const ev = EVENTS.map(([a, b, n], k) => `<div class="ev${k % 2 ? " up" : ""}" data-b="${b}" style="left:${at(a)}%;width:${at(b) - at(a)}%"><span><b>${n}</b> ${time(a)}</span></div>`).join("");
  return `<a class="skip" href="#main">Skip to today</a><div id="app">
  <nav class="nav" aria-label="Areas" data-depth="1"><ul>${["Today", "Calendar", "Habits", "Health", "Focus", "Money", "Reading", "Journal", "Insights"].map(n => `<li class="${["Today", "Calendar", "Habits", "Focus"].includes(n) ? "" : "wide"}"><button${n === "Today" ? ' aria-current="page"' : ""}>${n}</button></li>`).join("")}<li class="phone"><button>More</button></li></ul></nav>
  <main id="main">
    <div class="band">
      <header class="head" data-depth=".9"><h1>Tuesday <span>22 December</span></h1><p class="clock num"></p><p class="status num" role="status"></p></header>
      <section class="next" data-depth="0" aria-labelledby="h-next"><h2 id="h-next"></h2><p class="why"></p><div class="acts"><button class="btn primary" id="start"></button><button class="btn quiet" id="swap">Something else</button></div></section>
      <div class="slot" aria-hidden="true"></div>
      <div class="strip num" aria-hidden="true" data-depth=".5"><div class="track">${ev}<div class="plan"></div><div class="did"></div><div class="nowline"></div></div><div class="hours">${[[360, "6 am"], [540, "9"], [720, "noon"], [900, "3 pm"], [1080, "6"], [1260, "9"], [1440, "midnight"]].map(([m, t]) => `<span style="left:${at(m)}%">${t}</span>`).join("")}</div></div>
    </div>
    <section class="habits" data-depth=".2" aria-labelledby="h-hab"><h2 id="h-hab">Habits today</h2><ul>${ITEMS.filter(i => i.kind === "habit").map(row).join("")}</ul></section>
    <div class="mid"><section class="three" data-depth=".35" aria-labelledby="h-three"><h2 id="h-three">Top three</h2><ul>${ITEMS.filter(i => i.kind === "task").map(row).join("")}</ul></section>
      <section class="day" data-depth=".5" aria-labelledby="h-day"><h2 id="h-day">The day</h2><ol>${EVENTS.map(([a, b, n]) => `<li data-b="${b}"><span>${n}</span><span class="when num">${time(a)}</span></li>`).join("")}</ol></section>
      <section class="mood" data-depth=".7"><fieldset><legend>How is today going?</legend><div class="mood-set">${MOODS.map((m, i) => `<label><input type="radio" name="mood" value="${i}"><span>${m}</span></label>`).join("")}</div></fieldset></section></div>
    <div class="side"><section class="money" data-depth=".6" aria-labelledby="h-mon"><h2 id="h-mon">Safe to spend today</h2><p class="big num">₹412</p><div class="split" role="img" aria-label="₹6,680 spent and ₹1,200 in bills, out of ₹12,000"><i style="flex:6680"></i><i style="flex:1200"></i><i style="flex:4120"></i></div>
        <details><summary>How is this worked out?</summary><p class="num">₹12,000 budget, less ₹6,680 spent and ₹1,200 in bills still due, over the 10 days left.</p></details></section>
      <section class="book" data-depth=".65" aria-labelledby="h-book"><h2 id="h-book">Reading now</h2><p class="title">The Design of Everyday Things</p><div class="prog" aria-hidden="true"><i></i></div><p class="pages num"></p></section>
    <section class="closing" data-depth=".4"><button class="btn close" id="close">Close the day</button></section></div>
  </main>
  <footer class="tools" data-depth=".9"><span>Motion study with sample data.</span>${link("d-growth-rings-2.html", "Second pass", "d")}${link("a-growth-rings.html", "First pass", "a")}<button id="reset">Start the day again</button></footer></div>`;
};
/* the strip shows what is planned, what was done and where now is */
STUDY.page = () => {
  $(".nowline").style.left = at(S.clock) + "%";
  $$(".ev").forEach(e => e.classList.toggle("past", +e.dataset.b <= S.clock));
  const n = NEXTS.find(x => x.id === $("#start").dataset.id), p = $(".plan"); p.hidden = !n || S.closed; if (n) { p.style.left = at(S.clock) + "%"; p.style.width = at(S.clock + n.min) - at(S.clock) + "%"; }
  if (n && n.id === "pset" && (byId("gym").at != null || S.clock + n.min > 1110)) $(".why").textContent = "Due at 9 pm. It takes about 50 minutes.";
  $(".next .acts").hidden = S.closed; if (S.closed) { $("#h-next").textContent = "Tuesday is closed"; $(".why").textContent = "Tomorrow starts fresh."; }
  const did = $(".did"), live = new Set(); for (const [id, a, e, area] of [...ITEMS.filter(i => i.at != null).map(i => [i.id, i.drawAt ?? i.at, i.drawEnd ?? i.end, i.area]), ...S.extra.map((x, k) => ["x" + k, x.at, x.end, x.area])]) {
    live.add(id); let q = $(`[data-k=${id}]`, did); if (!q) { q = document.createElement("i"); q.dataset.k = id; q.dataset.area = area; did.append(q); } q.style.left = at(a) + "%"; q.style.width = Math.max(.55, at(e) - at(a)) + "%"; }
  $$("i", did).forEach(q => live.has(q.dataset.k) || q.remove());
  ITEMS.forEach(i => { const w = $(`.row[data-id=${i.id}] .weeks .now`); if (w) { w.style.setProperty("--v", i.at != null ? i.size : 0); w.classList.toggle("on", i.at != null); } });
};
/* the green panel is the room: it grows to fill the screen and shrinks back to where it was */
let room = null;
STUDY.night = p => {
  const n = $("#night"); if (!p) { n.style.opacity = 0; room = null; return; }
  if (!room) { const r = $(".band").getBoundingClientRect(); room = [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map(v => Math.max(0, v)); }
  n.style.opacity = calm() ? p : 1; const e = calm() ? 1 : clamp(p * 1.03); n.style.clipPath = `inset(${room.map(v => v * (1 - e) + "px").join(" ")} round ${(phone() ? 0 : 24) * (1 - e)}px)`;
};
STUDY.peel = (k, l) => { const e = k * k * (3 - 2 * k), dx = l.x - A.now.x, dy = l.y - A.now.y, d = Math.hypot(dx, dy) || 1; return [`translate3d(${dx / d * 56 * e}px,${dy / d * 56 * e}px,0)`, 1 - smooth(0, .7, k)]; };
A.stage = () => {
  let a;
  if (phone()) { const k = smooth(0, 1, scrollK()), bottom = heroH - scrollK() * (heroH - dockH); a = { x: lerp(W - 82, W - 48, k), y: lerp(92, bottom - 42, k), R: lerp(62, 29, k) }; }
  else { if (!layers || !A.slot) { const s = $(".slot").getBoundingClientRect(); A.slot = { x: s.left + s.width / 2, y: s.top + s.height / 2, R: Math.min(s.width, s.height) / 2 }; } a = A.slot; }
  const f = { x: W / 2, y: H * (phone() ? .33 : .36), R: phone() ? Math.min(W * .27, H * .15) : H * .165 }, c = { x: W / 2, y: H * (phone() ? .37 : .39), R: phone() ? Math.min(W * .30, H * .17) : H * .2 };
  const m = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), R: p.R * Math.pow(q.R / p.R, k) });
  return m(m(a, f, F.x), c, C.x);
};
{ const draw = STUDY.draw; STUDY.draw = dt => { draw(dt); $(".band").classList.toggle("docked", scrollK() > .25); document.documentElement.style.setProperty("--or", A.now.R + "px"); document.documentElement.style.setProperty("--ox", A.now.x - W / 2 + "px");
  // at this size four hours are enough, and none on a phone
  const o = phone() ? 0 : clamp(1 - Math.max(F.x, C.x) * 2.2), g = A.now; for (const k in marks) marks[k].style.opacity = 0;
  [[360, "6 am", 0], [720, "noon", 2], [1080, "6 pm", 4], [1440, "midnight", 6]].forEach(([m, t, i]) => { const an = turn(m) * 6.2832, r = g.R * 1.09, v = i === 2 || i === 6; mark(i, t, g.x + Math.sin(an) * (r + 26), g.y - Math.cos(an) * (r + (v ? 11 : 0)), o); }); }; }
