/* A. Growth rings. The trunk: 142 closed days, today's open ring just under the bark, hours running round it. */
const STUDY = {
  key: "a", name: "Growth rings", sealMs: 3200, nightMax: 1,
  mark: `<svg width="30" height="30" viewBox="0 0 30 30"><circle class="hole" cx="15" cy="15" r="12.5"/><g class="plug"><circle cx="15" cy="15" r="12.5"/><path d="M6 11.5c5-2.4 12.500-2.6 18-.6M4.200 16.400c6.500-2 14.500-2 21.600-.2M7 21c4.600-1.500 11-1.700 16-.4" fill="none"/></g></svg>`,
  sealed(d, n) {
    const v = d / n;
    return v >= .7 ? ["Day 143 is part of the trunk", `${d} of ${n} done. A full, even ring.`]
      : ["Day 143 is part of the trunk", `${d} of ${n} done. A thinner ring, and the trunk is still one day wider.`];
  },
  focusNote: f => "One turn of the ring is the whole session.",
  peel(k, l) { // bark first: each layer lifts towards you and drifts off the trunk
    const e = k * k * (3 - 2 * k), cx = A.now.x, cy = A.now.y, dx = l.x - cx, dy = l.y - cy, d = Math.hypot(dx, dy) || 1, far = 60 + 60 * (1 - l.d);
    return [`translate3d(${dx / d * far * e}px,${dy / d * far * e}px,0) scale(${1 + .07 * e})`, 1 - smooth(0, .8, k)];
  },
};
const TONES = ["#5d8038", "#2f6191", "#c79512", "#86497f", "#33403c"].map(h => h);
const A = { now: { x: 0, y: 0, R: 100 }, fly: [], drift: 0 };
const turn = m => (((m - 720) / 1440) % 1 + 1.5) % 1 - .5;

const S0 = .82;                                        // closed days end here; today's open ring sits outside, then bark
A.shape = `const float PI=3.14159265;const float S0=${S0};
float wob(float a,float s){return 1.+s*(.030*sin(a+.6)+.026*sin(2.*a+1.9)+.014*sin(3.*a+4.2)+.008*sin(5.*a+.7)+.004*sin(11.*a+s*7.));}
float toS(vec2 p){float a=atan(p.x,p.y),r=length(p),s=r;s=r/wob(a,s);vec2 q=p-vec2(.045,-.03)*(1.-min(s,1.));a=atan(q.x,q.y);r=length(q);s=r/wob(a,s);return r/wob(a,s);}`;
/* baked once: the closed days, seen flat (x,y) */
A.bake = `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform float u_px,u_days;uniform sampler2D u_lut,u_day,u_stain;
${NOISE}${A.shape}
float ringT(float s,float tn){float t=s/S0;t+=(vp(vec2(tn*9.,t*9.),9.)-.5)*.022*t*(1.-smoothstep(.93,1.,t));return clamp(t,0.,.9999);}
float height(vec2 p){float s=toS(p),tn=atan(p.x,p.y)/(2.*PI);float t=ringT(s,tn);vec4 D=texelFetch(u_day,ivec2(int(texture(u_lut,vec2(t,.5)).x*255.+.5),0),0);
  float fr=clamp((t-D.x)/max(D.y,1e-5),0.,1.);return vp(vec2(tn*700.,s*18.),700.)*.30+vp(vec2(tn*240.,s*60.),240.)*.30+.55*smoothstep(.5,.95,fr)*smoothstep(1.,.96,fr);}
void main(){vec2 p=(gl_FragCoord.xy/u_px*2.-1.)*.92;float s=toS(p),tn=atan(p.x,p.y)/(2.*PI),a=tn*2.*PI,t=ringT(s,tn);
  float fiber=vp(vec2(tn*900.,s*22.),900.),ray=smoothstep(.62,.95,vp(vec2(tn*520.,s*5.+3.),520.));
  vec4 D=texelFetch(u_day,ivec2(int(texture(u_lut,vec2(t,.5)).x*255.+.5),0),0);
  float hb=smoothstep(.56,.50,D.x+.07*(vp(vec2(tn*6.,1.),6.)-.5)+.03*(vp(vec2(tn*31.,D.w*.4),31.)-.5));
  float yr=vp(vec2(D.w*.31,D.w*.7),999.);
  vec3 e0=mix(vec3(.79,.705,.575),mix(vec3(.45,.275,.195),vec3(.56,.36,.25),yr),hb),l0=mix(vec3(.46,.33,.225),vec3(.17,.095,.07),hb);
  float fr=clamp((t-D.x)/max(D.y,1e-5),0.,1.),px=D.y*S0*u_px*.54;
  float late=pow(smoothstep(.30,.97,fr),2.2);late=mix(.35,late,smoothstep(1.2,3.,px));
  vec3 col=mix(e0,l0,late*(.50+.42*D.z)*(.8+.4*fiber));
  float jt=(vp(vec2(tn*180.,D.w*3.),180.)-.5)*.012+(vp(vec2(tn*700.,s*40.),700.)-.5)*.007;vec4 st=texture(u_stain,vec2(fract(tn+.5+jt),(floor(D.w+.5)+.5)/u_days));
  vec3 dy=st.rgb/max(st.a,.01);vec3 dyed=mix(col*(dy*1.35+.10),dy*(.35+.75*dot(col,vec3(.4))),.45);
  col=mix(col,dyed,st.a*(.34+.52*smoothstep(.35,1.,t))*(.75+.4*fiber));
  float pore=smoothstep(.80,.93,vn(vec2(a*s*170.,fr*2.+D.w*7.)))*smoothstep(.45,.05,fr);col*=1.-.32*pore*smoothstep(4.,9.,px);
  float c1=abs(fract(tn-.33+.006*(vn(vec2(s*22.,1.))-.5)+.5)-.5)*6.283*s,c2=abs(fract(tn+.12+.008*(vn(vec2(s*26.,5.))-.5)+.5)-.5)*6.283*s;
  float w0=smoothstep(.0,.05,s)*.8+.2,w1=.0052*smoothstep(.50,.06,s)*w0,w2=.0034*smoothstep(.30,.04,s)*w0;float ck=max(smoothstep(w1,w1*.35,c1)*step(1e-4,w1),smoothstep(w2,w2*.35,c2)*step(1e-4,w2));col*=1.-.78*ck;
  col*=.90+.16*fiber;col+=ray*mix(.045,.03,hb);
  float e=1.6/u_px;float h=height(p);vec2 g=vec2(height(p+vec2(e,0))-h,height(p+vec2(0,e))-h);
  o0=vec4(col,1);o1=vec4(clamp(.5-g*.55,0.,1.),fiber,hb);}`;
/* baked once: bark, unrolled (angle, depth) */
A.bakeBark = `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform float u_px,u_days;
${NOISE}
float H(vec2 u){float n=fp(vec2(u.x*46.,u.y*1.35),46.),f=vp(vec2(u.x*300.,u.y*5.),300.);float plate=smoothstep(.32,.62,n);return plate*sqrt(clamp(u.y*2.4,0.,1.))+.22*f;}
void main(){vec2 u=gl_FragCoord.xy/vec2(2048.,128.);float h=H(u);float li=smoothstep(.55,.72,fp(vec2(u.x*22.,u.y*1.8+9.),22.)),g=vp(vec2(u.x*900.,u.y*9.),900.);
  vec3 c=mix(vec3(.115,.095,.085),vec3(.40,.355,.315),smoothstep(.1,1.05,h));c=mix(c,vec3(.47,.53,.44),li*.65*smoothstep(.25,.6,u.y));c*=.82+.36*g;c=mix(vec3(.40,.235,.14),c,smoothstep(.05,.24,u.y));
  o0=vec4(c,1);o1=vec4(clamp(.5+vec2(h-H(u+vec2(1./2048.,0)),h-H(u+vec2(0,1./128.)))*1.4,0.,1.),h,1);}`;

A.fs = `out vec4 o;uniform vec2 u_res,u_c;uniform float u_dpr,u_R,u_s1,u_sealW,u_seal,u_from,u_now,u_f,u_ses,u_wave,u_sh;uniform vec3 u_l,u_lc;uniform vec3 u_tone[5];
uniform sampler2D u_wood,u_woodN,u_bark,u_barkN,u_today;
${NOISE}${A.shape}
float sealed(float tn){float d=fract(tn-u_from);return u_seal<=0.?0.:u_seal>=1.?1.:smoothstep(0.,.02,u_seal*1.03-d);}
void main(){
  vec2 fc=gl_FragCoord.xy/u_dpr;fc.y=u_res.y-fc.y;vec2 p=(fc-u_c)/u_R;p.y=-p.y;float r=length(p);if(r>1.34){o=vec4(0);return;}
  float s=toS(p),tn=atan(p.x,p.y)/(2.*PI),a=tn*2.*PI,m=sealed(tn),s1=mix(u_s1,S0+u_sealW,m);
  float edge=s1+.074+.010*(vp(vec2(tn*60.,2.),60.)-.5)+.006*(vp(vec2(tn*170.,4.),170.)-.5),aa=1.2/(u_R*u_dpr);float inside=smoothstep(edge+aa,edge-aa,s);
  vec2 off=-u_l.xy*.075;float sh=.40*smoothstep(edge+.17,edge-.10,length(p-off)/wob(a,1.))+.26*smoothstep(edge+.05,edge-.02,length(p-off*.35)/wob(a,1.));
  if(inside<=0.){o=vec4(vec3(.03,.05,.045)*sh,sh);return;}
  vec3 col;vec3 n=vec3(0,0,1);float fiber=vp(vec2(tn*900.,s*22.),900.);vec2 er=normalize(p),et=vec2(er.y,-er.x);
  float px=1./(u_R*u_dpr);
  if(s<S0-px){vec2 uv=p/.92*.5+.5;col=texture(u_wood,uv).rgb;vec4 N=texture(u_woodN,uv);n=vec3((N.xy-.5)*2.2,1.);fiber=N.z;}
  else if(s<s1){
    float w=clamp((s-S0)/(s1-S0),0.,1.);float j=(vp(vec2(tn*170.,s*26.),170.)-.5)*.0026+(vp(vec2(tn*620.,s*18.),620.)-.5)*.0012;vec4 q=texture(u_today,vec2(fract(tn+.5+j),.5));
    float dep=q.x*(1.+.05*(fiber-.5));int ti=q.y>.99?-1:int(q.y*255./20.+.5);
    vec3 bed=mix(vec3(.80,.80,.70),vec3(.70,.70,.57),fiber)*(1.-.34*smoothstep(.34,0.,w)*(1.-m)-.10*smoothstep(.85,1.,w));
    vec3 body=mix(vec3(.82,.735,.60),vec3(.64,.50,.35),smoothstep(.3,1.,w)*m);
    float lit=smoothstep(dep+.05,dep-.03,w)*step(.012,dep);
    if(ti>=0){vec3 dye=u_tone[ti];vec3 dw=dye*(.66+.50*fiber)+.03;dw*=1.-.30*smoothstep(.78,1.,w/max(dep,.05));body=mix(body,dw,lit*.95);}
    float up=max(lit,m);col=mix(bed,body,up);
    col=mix(col,vec3(.20,.12,.085),m*smoothstep(.70,.96,w)*.88);                // latewood closes the ring
    float bump=mix(-1.9*smoothstep(.22,0.,w)+1.5*smoothstep(.80,1.,w),1.3*smoothstep(dep-.22,dep,w)*(1.-m),up);n=vec3(er*bump*.55+et*(fiber-.5)*.35,1.);
    float hA=fract(tn-u_now+.5)-.5,hp=6.2832*s/px;
    col=mix(col,vec3(.08,.12,.10),smoothstep(1.7*u_dpr,.8*u_dpr,abs(hA)*hp)*(1.-m)*(1.-u_f));
    if(u_f>0.){float hd=abs(fract(tn-u_now-u_ses+.5)-.5)*hp;col=mix(col,vec3(1.,.97,.86),smoothstep(2.6*u_dpr,1.*u_dpr,hd)*u_f*(1.-m));}
    if(u_seal>0.&&u_seal<1.){float sw=fract(tn-u_from)-u_seal*1.03;col+=vec3(.55,.42,.22)*smoothstep(.022,.0,abs(sw));}
  }else{float b=clamp((s-s1)/.082,0.,1.);vec2 uv=vec2(tn+.5,b);col=texture(u_bark,uv).rgb;vec4 N=texture(u_barkN,uv);n=vec3(et*(N.x-.5)*3.6+er*((N.y-.5)*3.6+1.1*b*b),1.);}
  n=normalize(n);float sheen=cos(2.*(a-atan(u_l.x,u_l.y))),wood=smoothstep(s1+.004,s1-.004,s);
  col*=1.+wood*sheen*(.085+.07*fiber)*u_sh;                                          // cut fibres catch the light in two opposite fans
  col*=(.34+.90*max(dot(n,normalize(u_l)),0.))*u_lc;
  col*=1.-.42*smoothstep(edge-.055,edge,s)*(.5-.5*dot(er,normalize(u_l.xy)));
  col*=mix(1.,mix(.80,.50,smoothstep(.66,.1,s)),u_f*step(s,S0));
  if(u_wave>0.){float q=s/(s1+.01);float bw=exp(-pow((q-u_wave)/.055,2.))+.35*exp(-max(u_wave-q,0.)/.16)*step(q,u_wave);col+=col*wood*bw*vec3(.95,.72,.42)*smoothstep(1.35,1.02,u_wave);}   // every closed day answers, ending in the new ring
  col=clamp(col,0.,1.);o=vec4(col*inside+vec3(.03,.05,.045)*sh*(1.-inside),inside+sh*(1.-inside));
}`;

A.bits = `void main(){ // a curl of shaving: a crescent with a lit inner face; negative seed is dust
  if(seed<0.){float d=length(q);float k=smoothstep(1.,.2,d)*v.a;o=vec4(v.rgb*k,k);return;}
  float r=length(q),a=atan(q.y,q.x);float th=.30*(1.-pow(abs(a)/2.5,2.));float d=abs(r-.72)-th;float k=smoothstep(.10,-.04,d)*step(abs(a),2.5)*v.a;
  float sh=.62+.55*smoothstep(-.8,.9,sin(a+seed*6.))+.25*smoothstep(.0,.3,.72-r);float line=.9+.2*vn(vec2(a*2.,r*22.+seed*30.));
  o=vec4(v.rgb*sh*line*k,k);}`;

STUDY.init = () => {
  const N = DAYS_BEFORE, w = HISTORY.map((d, i) => (.22 + d.v) * (1 / (N - i + 7) + .017)), tot = w.reduce((a, b) => a + b); let t = 0;
  const day = new Float32Array(N * 4), lut = new Uint8Array(4096 * 4); w.forEach((x, i) => { day.set([t, x / tot, HISTORY[i].v, i], i * 4); t += x / tot; });
  for (let i = 0, d = 0; i < 4096; i++) { while (d < N - 1 && (i + .5) / 4096 > day[d * 4] + day[d * 4 + 1]) d++; lut.set([d, 0, 0, 255], i * 4); }
  A.lut = texture(4096, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, lut); A.day = texture(N, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, day);
  const M = 288, st = new Uint8Array(M * N * 4), tone = TONES.map(hex);
  HISTORY.forEach((d, y) => d.acts.forEach(([m, dur, a]) => { const c = (turn(m) + .5) * M, h = Math.max(1.2, dur / 1440 * M / 2); for (let x = Math.floor(c - h); x <= c + h; x++) { const i = (y * M + (x + M) % M) * 4; for (let q = 0; q < 3; q++) st[i + q] = tone[a][q] * 235; st[i + 3] = 235; } }));
  A.stain = texture(M, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, st);
  A.strip = new Uint8Array(2048 * 4); A.today = texture(2048, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, A.strip, gl.NEAREST, gl.REPEAT);
  // bake the closed days and the bark; they only change when a day is closed
  const bake = (w, h, fs, vals, wrap) => {
    const mk = () => { const t = texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR, wrap); return t; }, t = [mk(), mk()], fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
    program(FULL, fs).use(vals); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    t.forEach(x => { gl.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }); return t;
  };
  const px = phone() ? 1024 : 2048;
  [A.wood, A.woodN] = bake(px, px, A.bake, { u_px: px, u_days: N, u_lut: A.lut, u_day: A.day, u_stain: A.stain });
  [A.bark, A.barkN] = bake(2048, 128, A.bakeBark, { u_px: 1, u_days: 1 }, gl.REPEAT);
  A.prog = program(FULL, A.fs); setupBits(A.bits);
};
/* where the trunk sits: on the page, in focus, and on the closing stage */
A.stage = () => {
  let a;
  if (phone()) { const k = smooth(0, 1, scrollK()), top = heroH - scrollK() * (heroH - dockH); a = { x: lerp(W - 122, W - 62, k), y: lerp(heroH * .5 + 28, top - dockH / 2, k), R: lerp(160, 45, k) }; }
  else { const s = $(".slot").getBoundingClientRect(); if (!layers || !A.slot) A.slot = { x: s.left + s.width / 2, y: s.top + s.height / 2 + scrollY * 0, R: Math.min(s.width, s.height) / 2 }; a = A.slot; }
  const f = { x: W / 2, y: H * (phone() ? .42 : .5), R: Math.min(W * .475, H * (phone() ? .36 : .43)) }, c = { x: W / 2, y: H * (phone() ? .40 : .43), R: Math.min(W * .44, H * .345) };
  const m = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), R: p.R * Math.pow(q.R / p.R, k) });
  return m(m(a, f, F.x), c, C.x);
};
A.landing = (m, g = .5) => { const s = A.now, an = turn(m) * 6.2832, r = s.R * lerp(.835, .925, g); return [s.x + Math.sin(an) * r, s.y - Math.cos(an) * r]; };
STUDY.flight = ({ x, y, item, land }) => {
  const c = hex(TONES[AREAS.indexOf(item.area)]), n = item.size < 1 ? 14 : 30; let landed = false;
  for (let i = 0; i < n; i++) A.fly.push({ x: x + (Math.random() - .5) * 16, y: y + (Math.random() - .5) * 16, m: lerp(item.drawAt, item.drawEnd, (i + .5) / n), g: Math.random() * item.size, t: -Math.random() * .11, d: .40 + Math.random() * .16, s: 4 + Math.random() * 6, r: Math.random() * 6.3, w: (Math.random() - .5) * 16, b: (Math.random() - .5) * 120 - 60, c: c.map(q => clamp(q * (.95 + Math.random() * .5) + .06)), seed: Math.random() });
  A.fly.at(-n).lead = () => { if (!landed) { landed = true; land(); } };
  tween(700, () => {});
};
STUDY.draw = dt => {
  A.slot = layers ? A.slot : null; const g = A.now = A.stage(), late = smooth(START, START + 150, S.clock), z = SEAL.x, seq = seal.playing || S.closed || z > 0;
  if (focus.on) A.drift += dt * .06; else if (F.x < .01) A.drift = 0;
  // raking light follows the clock, turns once round the trunk while the day is sealed, then settles low
  const la = -.95 + late * .35 + A.drift + smooth(.22, .92, z) * 6.2832, el = lerp(lerp(.95, .72, late), .62, smooth(.3, 1, z));
  const L = [Math.sin(la) * .8, Math.cos(la) * .8, el], lc = [1.0, 1.0, 1.0].map((v, i) => lerp(lerp(v, [1.05, .975, .87][i], late), [.93, .93, .96][i], z) * lerp(1.12, 1.02, F.x));
  const press = z > 0 && z < 1 ? Math.sin(clamp((z - .46) / .12) * Math.PI) * .018 : 0, R = g.R * (1 - press) * (1 + KICK.x * .0035);
  const dep = [], put = (at, end, k, a) => { if (k > .004) dep.push([turn((at + end) / 2), Math.max(end - at, 14) / 2880, clamp(k), AREAS.indexOf(a)]); };
  const keep = 1 - F.x;
  for (const i of ITEMS) put(i.drawAt ?? i.at ?? 0, i.drawEnd ?? i.end ?? 0, i.g.x * keep, i.area);
  for (const e of S.extra) put(e.at, e.end, e.g.x * keep, e.area);
  const ses = focus.on ? focus.elapsed() / focus.total : (focus.last || 0) * F.x;
  if (F.x > 0 && F.x < .02 && !focus.on) focus.last = 0;
  const nt = turn(focus.on || F.x > 0 ? focus.from ?? S.clock : S.clock); if (ses > 0 && F.x > 0) dep.push([nt + ses / 2, ses / 2, F.x, AREAS.indexOf(focus.area)]);
  const st = A.strip; st.fill(0); for (let i = 1; i < st.length; i += 4) st[i] = 255;
  for (const [c, h, k, a] of dep) { const x0 = Math.round((c - h + .5) * 2048), x1 = Math.max(x0 + 1, Math.round((c + h + .5) * 2048)); for (let x = x0; x < x1; x++) { const j = ((x % 2048) + 2048) % 2048 * 4, edge = Math.min(1, (Math.min(x - x0, x1 - 1 - x) + 1) / 5), v = k * 255 * (.55 + .45 * edge); if (v > st[j]) { st[j] = v; st[j + 1] = a * 20; } } }
  gl.bindTexture(gl.TEXTURE_2D, A.today); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, 1, gl.RGBA, gl.UNSIGNED_BYTE, st);
  const sweep = clamp(z / .42), val = doneCount() / ITEMS.length;
  scissor(g.x - R * 1.34, g.y - R * 1.34, R * 2.68, R * 2.68);
  A.prog.use({ u_res: [W, H], u_dpr: DPR, u_c: [g.x, g.y], u_R: R, u_s1: lerp(.93, .935, F.x), u_sealW: .022 + .046 * val, u_seal: z <= 0 ? 0 : z >= .42 ? 1 : inOut(sweep) * .98 + .02 * sweep, u_from: turn(S.clock), u_now: nt, u_f: F.x, u_ses: ses, u_wave: z > .46 && z < 1 ? inOut(clamp((z - .46) / .34)) * 1.36 : 0, u_sh: 1 + 1.5 * Math.sin(clamp((z - .4) / .6) * Math.PI), u_l: L, u_lc: lc, u_tone: TONES.flatMap(hex), u_wood: A.wood, u_woodN: A.woodN, u_bark: A.bark, u_barkN: A.barkN, u_today: A.today });
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  // shavings
  for (const p of A.fly) {
    p.t += dt; if (p.t < 0) continue; const k = clamp(p.t / p.d), e = k * k * (3 - 2 * k), [tx, ty] = A.landing(p.m, p.g), mx = (p.x + tx) / 2, my = (p.y + ty) / 2 + p.b;
    const x = (1 - e) ** 2 * p.x + 2 * e * (1 - e) * mx + e * e * tx, y = (1 - e) ** 2 * p.y + 2 * e * (1 - e) * my + e * e * ty;
    bit(x + 2, y + 4, p.s * 1.1, 0, [0, 0, 0], .16 * (1 - k), -1); bit(x, y, p.s * lerp(1, .55, k) * clamp(k * 8), p.r + p.w * p.t, p.c, smooth(1, .88, k), p.seed); if (k > .72) p.lead?.();
  }
  A.fly = A.fly.filter(p => p.t < p.d); if (A.fly.length) dirty = true;
  // dust thrown off the closing line
  if (z > 0 && z < .56 && !calm()) for (let i = 0; i < 46; i++) {
    const h = i / 46, born = h * .42, age = (z - born) / .13; if (age < 0 || age > 1) continue; const se = inOut(clamp(born / .42)), an = (turn(S.clock) + se) * 6.2832, sp = 1 + (Math.sin(i * 91.7) * .5 + .5) * .24 * outQuint(age), rr = R * .955 * sp;
    bit(g.x + Math.sin(an + age * .05 * Math.sin(i * 7)) * rr, g.y - Math.cos(an) * rr + age * age * 16, 4 + 4 * (Math.sin(i * 33.3) * .5 + .5), i + age * 5, [.86, .74, .55], 1 - age, h);
  }
  drawBits(L);
  // hours round the trunk
  const o = clamp(1 - Math.max(F.x, C.x) * 2.2) * (phone() ? clamp(1 - scrollK() * 4) : 1);
  [[360, "6 am"], [540, "9"], [720, "noon"], [900, "3"], [1080, "6 pm"], [1260, "9"], [1440, "midnight"], [180, "3 am"]].forEach(([m, t], i) => { const an = turn(m) * 6.2832, r = g.R * 1.085 + (phone() ? 6 : 12), x = g.x + Math.sin(an) * r * (i === 0 || i === 4 ? 1.03 : 1); mark(i, t, x, g.y - Math.cos(an) * r, x > W - 14 || (phone() && [0, 1, 6, 7].includes(i)) ? 0 : o); });
  document.documentElement.style.setProperty("--oy", g.y + "px");
};
