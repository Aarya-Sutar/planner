/* C. Terrain. West to east is the hours of a day, south to north is the days going back. Doing something raises the ground at that hour. */
const STUDY = {
  key: "c", name: "Terrain", sealMs: 3600, nightMax: 0,
  mark: `<svg width="30" height="30" viewBox="0 0 30 30" fill="none"><path class="o1" d="M15 2.500c7.200-.4 12.700 4.700 12.300 12.100C27 22 21.800 27.600 14.600 27.300 7.500 27 2.300 21.600 2.700 14.400 3 7.600 8.200 2.900 15 2.500Z"/><path class="o2" d="M15.400 7.200c4.500-.2 7.700 3 7.400 7.600-.2 4.500-3.500 7.700-8 7.500-4.400-.2-7.400-3.500-7.200-7.900.2-4.200 3.500-7 7.800-7.200Z"/><path class="o3" d="M15.300 11.300c2-.1 3.600 1.400 3.500 3.600-.1 2.100-1.700 3.600-3.800 3.500-2-.1-3.500-1.700-3.400-3.700.1-1.900 1.700-3.300 3.700-3.400Z"/></svg>`,
  sealed(d, n) { return d / n >= .7 ? ["Tuesday is part of the range", `${d} of ${n} done. High ground, and tomorrow starts beside it.`] : ["Tuesday is part of the range", `${d} of ${n} done. Lower ground today, and valleys belong on the map too.`]; },
  focusNote: () => "The hill rises as you work.",
  peel(k, l) { // you descend: the sheet of paper slides away beneath you
    const e = k * k * (3 - 2 * k); return [`translate3d(0,${(l.y < H * .3 ? -1 : 1) * e * (90 + 120 * (1 - l.d))}px,0) scale(${1 + .05 * e})`, 1 - smooth(0, .75, k)];
  },
};
const TONES = ["#7fae6a", "#6f9fd8", "#dfae4e", "#c08ac0", "#c9c6bb"];
const DN = 64, C3 = { fly: [], sun: 0 };                                  // days shown
const GX = 512, GZ = 320;                                                  // mesh
const hourX = m => (((m - 240) % 1440 + 1440) % 1440) / 1440;             // 4 am is the west edge

/* pass 1: ground height from the day/hour table, plus the fine folding that makes it land */
C3.fsH = `out vec4 o;uniform sampler2D u_data;uniform vec2 u_sz;uniform float u_hill,u_hx,u_keep,u_taper;${NOISE}
float D(vec2 g){ivec2 i=ivec2(clamp(g,vec2(0),u_sz-1.));return texelFetch(u_data,i,0).r;}
float cub(vec2 uv){vec2 g=uv*u_sz-.5;vec2 i=floor(g),f=g-i;vec4 wx,wy;{float t=f.x;wx=vec4((1.-t)*(1.-t)*(1.-t),3.*t*t*t-6.*t*t+4.,-3.*t*t*t+3.*t*t+3.*t+1.,t*t*t)/6.;t=f.y;wy=vec4((1.-t)*(1.-t)*(1.-t),3.*t*t*t-6.*t*t+4.,-3.*t*t*t+3.*t*t+3.*t+1.,t*t*t)/6.;}
  float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=D(i+vec2(x-1,y-1))*wx[x]*wy[y];return s;}
float ridge(vec2 p){float a=.5,s=0.,w=1.;for(int i=0;i<5;i++){float n=1.-abs(vn(p)*2.-1.);n*=n*w;w=clamp(n*1.6,0.,1.);s+=n*a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
void main(){vec2 uv=gl_FragCoord.xy/vec2(${GX}.,${GZ}.);
  vec2 wp=vec2(uv.x*15.,uv.y*22.);vec2 warp=(vec2(fbm(wp*.7),fbm(wp*.7+9.))-.5);
  float h=cub(uv+warp*vec2(.030,.016));float r=ridge(wp*vec2(1.15,1.)+warp*1.2);
  h=h*(.62+.72*r)*u_keep+.05*r+.018*fbm(wp*5.);
  float hx=(uv.x-u_hx)*15.,hz=(uv.y-.085)*22.;float d=length(vec2(hx,hz)*vec2(.80,.92)+warp*1.1);h+=u_hill*exp(-pow(d,1.7)*.72)*(.70+.52*r);
  h*=mix(1.,smoothstep(-.004,.05,uv.y),u_taper);o=vec4(h,r,0,1);}`;
/* pass 2: slope and cast shadow */
C3.fsS = `out vec4 o;uniform sampler2D u_h;uniform vec3 u_sun;uniform float u_hs,u_zs;
void main(){vec2 px=1./vec2(${GX}.,${GZ}.),uv=gl_FragCoord.xy*px;float h=texture(u_h,uv).r;
  float dx=texture(u_h,uv+vec2(px.x,0)).r-texture(u_h,uv-vec2(px.x,0)).r,dz=texture(u_h,uv+vec2(0,px.y)).r-texture(u_h,uv-vec2(0,px.y)).r;
  vec3 n=normalize(vec3(-dx*u_hs/(2.*px.x*1.6),1.,-dz*u_hs/(2.*px.y/u_zs)));
  float sh=1.;vec2 d=normalize(u_sun.xz)*vec2(1./1.6,u_zs);float tn=u_sun.y/length(u_sun.xz);float t=.004;
  for(int i=0;i<34;i++){vec2 q=uv+d*t;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float k=(h*u_hs+t*tn-texture(u_h,q).r*u_hs)/(t*.10+.004);sh=min(sh,k);t*=1.105;}
  o=vec4(n.xz*.5+.5,clamp(sh,0.,1.),n.y);}`;
C3.vs = `layout(location=0) in vec2 g;uniform sampler2D u_h;uniform mat4 u_vp;uniform float u_hs,u_zs;out vec2 uv;out vec3 wpos;
void main(){uv=vec2(g.x,g.y*u_zs);float h=texture(u_h,uv).r;wpos=vec3((g.x-.5)*1.6,h*u_hs,g.y);gl_Position=u_vp*vec4(wpos,1);}`;
C3.fs = `in vec2 uv;in vec3 wpos;out vec4 o;uniform sampler2D u_h,u_s,u_col;uniform vec3 u_sun,u_sunc,u_amb,u_haze,u_eye;uniform float u_hs,u_flat,u_night,u_today,u_scan,u_fade,u_now,u_dayz,u_clipT,u_clipB,u_H,u_dpr,u_lineK,u_f,u_zs,u_step;${NOISE}
void main(){
  float h=texture(u_h,uv).r,r=texture(u_h,uv).g;vec4 s=texture(u_s,uv);vec3 n=normalize(vec3(s.x*2.-1.,s.w,s.y*2.-1.));
  vec4 c=texture(u_col,vec2(uv.x,uv.y));
  // Imhof's order: cool grey-green low ground, olive slopes, warm pale heights
  vec3 low=vec3(.255,.345,.375),mid=vec3(.47,.53,.40),hi=vec3(.90,.80,.655),top=vec3(.99,.955,.90);
  float e=h*1.02;vec3 col=mix(low,mid,smoothstep(.05,.34,e));col=mix(col,hi,smoothstep(.30,.72,e));col=mix(col,top,smoothstep(.74,1.10,e));
  col=mix(col,c.rgb/max(c.a,.02)*(.70+.5*e),clamp(c.a*1.05,0.,1.)*.50*smoothstep(.03,.16,h));
  col*=.90+.20*vn(uv*vec2(900.,560.));
  float dif=max(dot(n,normalize(u_sun)),0.);float sh=mix(1.,s.z,.88);vec3 lit=u_amb*(.62+.38*n.y)+u_sunc*dif*sh;
  col*=lit;
  // contours: a line every 0.05 of height, heavier every fifth
  float v=h*u_step,w=fwidth(v);float d=abs(fract(v-.5)-.5)/max(w,1e-4);float idx=1.-step(.5,abs(mod(floor(v+.5),5.)));float line=smoothstep(mix(1.0,1.55,idx)*u_dpr*.72,.15,d)*smoothstep(1.05,.45,w)*step(.6,v);
  vec3 lc=mix(vec3(.17,.12,.115),vec3(.70,.80,.98),u_night);col=mix(col,lc,line*mix(.46,.72,idx)*u_lineK);
  // the strip of ground that is today, and the hour it is now
  float ze=abs(uv.y-u_dayz);float ed=smoothstep(1.4,.4,ze/fwidth(uv.y));col=mix(col,vec3(1.,.93,.78),ed*.75*u_today);
  float nx=smoothstep(1.3*u_dpr,.5*u_dpr,abs(uv.x-u_now)/fwidth(uv.x))*step(uv.y,u_dayz);col=mix(col,vec3(1.,.95,.84),nx*u_today);
  if(u_scan>0.){float q=uv.x-u_scan*1.25;float b=exp(-q*q*900.)*step(uv.y,u_dayz)+.0;col+=vec3(1.,.72,.38)*b*.9;}
  float dist=length(wpos-u_eye);float hz=1.-exp(-max(dist-u_fade,0.)*mix(1.4,2.1,u_f));col=mix(col,u_haze,clamp(hz,0.,1.));
  float y=u_H-gl_FragCoord.y/u_dpr;float a=smoothstep(.0,.035,uv.x)*smoothstep(1.,.965,uv.x);a=mix(a,1.,u_f);a*=smoothstep(u_clipT,u_clipT+56.,y+u_f*200.)*smoothstep(1.,.80,uv.y/u_zs);if(y>u_clipB)a=0.;
  a*=mix(smoothstep(0.,.004,uv.y),1.,u_f);
  col=clamp(col,0.,1.);o=vec4(col*a,a);}`;
C3.bits = `void main(){float d=length(q);float k=smoothstep(1.,.1,d)*v.a;o=vec4(v.rgb*k,k);}`;

/* a small matrix kit */
const M4 = {
  mul: (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp: (l, r, b, t, n, f) => new Float32Array([2 * n / (r - l), 0, 0, 0, 0, 2 * n / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]),
  look: (e, t) => { const n = (v) => { const l = Math.hypot(...v); return v.map(x => x / l); }, x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const z = n([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = n(x3([0, 1, 0], z)), y = x3(z, x), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, e), -d(y, e), -d(z, e), 1]); },
};
STUDY.init = () => {
  gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"); gl.getExtension("OES_texture_float_linear");
  C3.X = 72; C3.data = new Float32Array(C3.X * (DN + 1)); C3.col = new Uint8Array(C3.X * 4 * (DN + 1) * 4); C3.base = new Float32Array(C3.X * (DN + 1));
  // days 1.. back in time; row 0 is today
  for (let d = 1; d <= DN; d++) { const H0 = HISTORY[DAYS_BEFORE - d]; for (const [m, dur] of H0.acts) C3.bump(C3.base, d, m, dur, .55 + .5 * H0.v); }
  const tone = TONES.map(hex); C3.w = C3.X * 4;
  for (let d = 1; d <= DN; d++) for (const [m, dur, a] of HISTORY[DAYS_BEFORE - d].acts) C3.paint(d, m, dur, tone[a], .8);
  C3.colBase = C3.col.slice();
  C3.tData = texture(C3.X, DN + 1, gl.R32F, gl.RED, gl.FLOAT, C3.data); C3.tCol = texture(C3.w, DN + 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, C3.col, gl.LINEAR);
  C3.tH = texture(GX, GZ, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR); C3.tS = texture(GX, GZ, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR);
  const fb = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  C3.fH = fb(C3.tH); C3.fS = fb(C3.tS); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  C3.pH = program(FULL, C3.fsH); C3.pS = program(FULL, C3.fsS); C3.p = program(C3.vs, C3.fs); setupBits(C3.bits);
  const nx = phone() ? 240 : 360, nz = phone() ? 160 : 220, v = new Float32Array(nx * nz * 2), ix = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let z = 0, i = 0; z < nz; z++) for (let x = 0; x < nx; x++) { v[i++] = x / (nx - 1); v[i++] = z / (nz - 1); }
  for (let z = nz - 2, i = 0; z >= 0; z--) for (let x = 0; x < nx - 1; x++) { const a = z * nx + x; ix.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], i); i += 6; }
  C3.vao = gl.createVertexArray(); gl.bindVertexArray(C3.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); C3.count = ix.length;
};
C3.bump = (arr, row, m, dur, k) => { const c = hourX(m) * C3.X, w = .9 + dur / 1440 * C3.X * .50, a = k * (.34 + .66 * Math.min(1, dur / 80)); for (let x = Math.max(0, Math.floor(c - w * 3)); x < Math.min(C3.X, c + w * 3); x++) { const d = (x + .5 - c) / w; arr[row * C3.X + x] = Math.max(arr[row * C3.X + x], 0) + a * Math.exp(-d * d); } };
C3.paint = (row, m, dur, t, k) => { const c = hourX(m) * C3.w, w = 3 + dur / 1440 * C3.w * .7; for (let x = Math.max(0, Math.floor(c - w * 1.6)); x < Math.min(C3.w, c + w * 1.6); x++) { const d = (x + .5 - c) / w, a = k * Math.exp(-d * d) * 255, i = (row * C3.w + x) * 4; if (a > C3.col[i + 3]) { for (let q = 0; q < 3; q++) C3.col[i + q] = t[q] * a; C3.col[i + 3] = a; } } };
/* today is drawn wider than past days: it takes the front of the map */
const ROWS_TODAY = 4;
STUDY.sync = () => { C3.stale = true; };
C3.refresh = f => {
  const X = C3.X; C3.data.set(C3.base); C3.col.set(C3.colBase); for (let x = 0; x < X; x++) C3.data[x] = 0;
  const tone = TONES.map(hex), keep = 1;
  for (const i of [...ITEMS, ...S.extra]) if (i.g.x > .002) { const a = i.drawAt ?? i.at, e = i.drawEnd ?? i.end, m = (a + e) / 2, dur = Math.max(e - a, 12); C3.bump(C3.data, 0, m, dur, 1.05 * i.g.x * keep); C3.paint(0, m, dur, tone[AREAS.indexOf(i.area)], clamp(i.g.x)); }
};
STUDY.flight = ({ x, y, item, land }) => { C3.fly.push({ x, y, t: 0, d: .50, c: hex(TONES[AREAS.indexOf(item.area)]), m: (item.drawAt + item.drawEnd) / 2, s: item.size < 1 ? .6 : 1, land }); tween(560, () => {}); };

C3.camera = () => {
  // the box the map fills on the page
  let box; if (phone()) { const k = scrollK(), h = heroH - k * (heroH - dockH); box = { x: 0, y: lerp(20, -30, k), w: W, h: h - lerp(66, 40, k) - lerp(20, -30, k), dock: k }; }
  else { if (!layers || !C3.slot) { const s = $(".slot").getBoundingClientRect(); C3.slot = { x: s.left, y: s.top, w: s.width, h: s.height, dock: 0 }; } box = C3.slot; }
  return box;
};
STUDY.draw = dt => {
  C3.slot = layers ? C3.slot : null; const f = F.x, c = C.x, z = SEAL.x, box = C3.camera(), late = clamp((S.clock - START) / 150);
  C3.refresh(f); gl.bindTexture(gl.TEXTURE_2D, C3.tData); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C3.X, DN + 1, gl.RED, gl.FLOAT, C3.data); gl.bindTexture(gl.TEXTURE_2D, C3.tCol); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C3.w, DN + 1, gl.RGBA, gl.UNSIGNED_BYTE, C3.col);
  // sun: low in the west at 5:35 pm; it goes down as the day is closed and the moon takes over
  if (focus.on) C3.sun += dt; const night = calm() ? (z > 0 ? 1 : 0) : smooth(.42, .74, z), sunEl = lerp(lerp(.50, .34, late), .05, smooth(.05, .5, z)), az = lerp(-.25, -.05, late) + (focus.on ? .0 : 0);
  const moon = [-.62, .60, -.42], sun0 = [Math.cos(az), sunEl, -Math.sin(az) - .35], sun = [0, 1, 2].map(i => lerp(sun0[i], moon[i], night)); if (night > .3 && night < .7) sun[0] = lerp(Math.cos(az), moon[0], night);
  // the west is the left edge of the map, so the evening sun shines from the right hand (late hours) side
  const warm = [1.42, 1.12, .80].map((v, i) => lerp(v, [1.55, .92, .54][i], Math.max(late * .75, smooth(.0, .4, z)))), sunc = warm.map((v, i) => lerp(v, [.86, 1.02, 1.36][i], night) * (1 - .55 * Math.sin(night * Math.PI)));
  const amb = [.44, .50, .68].map((v, i) => lerp(v * lerp(1, .88, late), [.25, .31, .50][i], night));
  const el = focus.on ? focus.elapsed() : 0, ses = focus.on ? el / focus.total : (focus.last || 0) * f; if (f > 0 && f < .02 && !focus.on) focus.last = 0;
  const zs = phone() ? .5 : 1, hs = (phone() ? .22 : .20) * (1 + .10 * f), hx = hourX(focus.on || f > 0 ? (focus.from ?? S.clock) + 8 : S.clock);
  // the ground and its shadows are only worked out again when something on the map has changed
  let sum = 0; for (let x = 0; x < C3.X; x++) sum += C3.data[x] * (x + 1); const hill = f * (.16 + .70 * Math.pow(ses, .8)), key = [sum.toFixed(3), hill.toFixed(3), hx.toFixed(4), f.toFixed(3), c.toFixed(3), z.toFixed(3), late.toFixed(2)].join();
  if (key !== C3.key) { C3.key = key;
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, C3.fH); gl.viewport(0, 0, GX, GZ); C3.pH.use({ u_data: C3.tData, u_sz: [C3.X, DN + 1], u_hill: hill, u_hx: hx, u_keep: 1 - .52 * f, u_taper: Math.max(f, .45 * smooth(0, .3, z) * c) }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, C3.fS); C3.pS.use({ u_h: C3.tH, u_sun: sun, u_hs: hs, u_zs: zs }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); }
  // camera: nearly overhead on the page, down among the hills in focus, high and far when the day is closed
  const ph = phone(), hwx = (hx - .5) * 1.6, breathe = focus.on && !calm() ? Math.sin(T * .22) * .03 : 0;
  const page = { e: [0, ph ? 1.62 : 1.12, ph ? -.42 : -.62], t: [0, 0, ph ? .40 : .205], v: ph ? 1.74 : 1.80 }, dck = { e: [0, .62, -.85], t: [0, 0, .25], v: 1.62 }, foc = { e: [hwx * .62 + breathe, .27, -.52], t: [hwx * .96, .085, .20], v: ph ? .56 : 1.02 }, cl = { e: [Math.sin(z * 1.2) * .10, lerp(.55, 1.02, smooth(.3, 1, z)), lerp(-.62, -1.0, smooth(.3, 1, z))], t: [0, .02, lerp(.16, .34, smooth(.3, 1, z))], v: ph ? .92 : 1.62 };
  const mixc = (a, b, k) => ({ e: a.e.map((v, i) => lerp(v, b.e[i], k)), t: a.t.map((v, i) => lerp(v, b.t[i], k)), v: lerp(a.v, b.v, k) }), cam = mixc(mixc(mixc(page, dck, box.dock), foc, f), cl, c);
  const full = Math.max(f, c), bx = lerp(box.x, 0, full), by = lerp(box.y, 0, full), bw = lerp(box.w, W, full), bh = lerp(box.h, H, full);
  // frustum whose centre and width match the box, written for the whole canvas
  const dist = Math.hypot(...cam.e.map((v, i) => v - cam.t[i])), n = .05, k = cam.v / dist * n / bw * lerp(1, 1, full), cx = bx + bw / 2, look = M4.look(cam.e, cam.t).map((v, i) => i % 4 === 0 ? -v : v), front = [1, 2].map(r => look[12 + r]);
  // on the page the front edge of the map rests on the bottom of its box; in the full scene the view is centred
  const cy = lerp(by + bh - 6 - (front[0] / front[1]) * n / k, by + bh * lerp(.56, .50, c), full);
  const P = M4.persp(-cx * k, (W - cx) * k, -(H - cy) * k, cy * k, n, 8), VP = M4.mul(P, look); C3.vp = VP; C3.hs = hs;
  const dayz = 1.25 / (DN + 1), tz = 1;
  gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(C3.vao);
  if (full < 1) scissor(bx, by, bw, bh);
  C3.p.use({ u_h: C3.tH, u_s: C3.tS, u_col: C3.tCol, u_vp: VP, u_hs: hs, u_sun: sun, u_sunc: sunc, u_amb: amb, u_haze: hex(STUDY.sky(night)), u_eye: cam.e, u_night: night, u_today: 1 - f, u_scan: z > .02 && z < .46 ? (z - .02) / .44 : 0, u_fade: lerp(lerp(1.42, .95, f), lerp(1.2, 1.5, z), c), u_now: hourX(S.clock), u_dayz: dayz, u_clipT: by - (full > 0 ? 60 * full : 0), u_clipB: by + bh, u_H: H, u_dpr: DPR, u_lineK: 1, u_zs: zs, u_step: ph ? lerp(10, 20, f) : 20, u_f: Math.max(f, c * .98) });
  gl.drawElements(gl.TRIANGLES, C3.count, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
  $("#night").style.opacity = 0; document.body.style.setProperty("--sky", STUDY.sky(night));
  const proj = (wx, wy, wz) => { const v = [0, 1, 3].map(r => VP[r] * wx + VP[4 + r] * wy + VP[8 + r] * wz + VP[12 + r]); return [(v[0] / v[2] * .5 + .5) * W, (.5 - v[1] / v[2] * .5) * H]; };
  // a tick lifts a closed contour off the button and lays it on the ground, where the hill comes up through it
  for (const p of C3.fly) {
    p.t += dt; const k = clamp(p.t / p.d), e = inOut(Math.pow(k, .8)), [tx, ty] = proj((hourX(p.m) - .5) * 1.6, .02, dayz * .5 / zs), up = Math.sin(k * Math.PI) * 70, X = lerp(p.x, tx, e), Y = lerp(p.y, ty, e) - up;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, w = 1 + .10 * Math.sin(a * 2 + 1 + r) + .06 * Math.sin(a * 3), R = lerp([12.5, 7.8, 3.7][r], [34, 21, 10][r] * (ph ? .7 : 1.25), e) * p.s * w, sq = lerp(1, .62, e); bits.n < BITS_MAX && bit(X + Math.cos(a) * R, Y + Math.sin(a) * R * sq - r * 5 * Math.sin(k * 3.14), lerp(2, 2.7, e), 0, p.c.map(v => lerp(v, 1, .28)), .98 * smooth(1, .86, k)); }
    if (k >= .84 && !p.done) { p.done = true; p.land(); }
  }
  C3.fly = C3.fly.filter(p => p.t < p.d); if (C3.fly.length) dirty = true; drawBits([0, 0, 1]);
  const o = clamp(1 - full * 2.4) * (ph ? clamp(1 - box.dock * 3) : 1), wr = ph ? [[360, "6 am"], [720, "noon"], [1080, "6 pm"], [1440, "12"]] : [[360, "6 am"], [540, "9"], [720, "noon"], [900, "3 pm"], [1080, "6"], [1260, "9"], [1440, "midnight"]];
  wr.forEach(([m, t], i) => { const [x, y] = proj((hourX(m) - .5) * 1.6, 0, 0); mark("h" + i, t, x, y + 15, o); });
  [[7, "a week back"], [30, "a month back"]].forEach(([d, t], i) => { const [x, y] = proj(-.8, 0, (d + .5) / (DN + 1)); mark("d" + i, t, Math.max(x - 58, 92), y, ph ? 0 : o); });
  document.documentElement.style.setProperty("--oy", (ph ? H * .20 : H * .19) + "px");
};
STUDY.sky = n => { const a = hex("#27304b"), b = hex("#121829"); return "#" + a.map((v, i) => Math.round(lerp(v, b[i], n) * 255).toString(16).padStart(2, "0")).join(""); };
