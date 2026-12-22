/* B. Instrument. One dial in an enamelled faceplate: a ball race for the hours, a blued needle for how much of the day is done. */
const STUDY = {
  key: "b", name: "Instrument", sealMs: 3400, nightMax: 1,
  mark: `<span class="sw"><i></i></span>`,
  sealed(d, n) { return d / n >= .7 ? ["Tuesday is stamped", `${d} of ${n} done. Its mark sits beside the other 21 days of December.`] : ["Tuesday is stamped", `${d} of ${n} done. A shorter mark beside the other 21 days of December, and a mark all the same.`]; },
  focusNote: f => "The needle runs down to zero.",
  peel(k, l, e) { // panels slide off along their own rails, heaviest last
    const q = inOut(k), side = phone() ? 0 : Math.sign(l.x - W / 2) * (Math.abs(l.x - W / 2) > 120), up = !side;
    return [side ? `translate3d(${side * q * (W * .42)}px,0,0)` : `translate3d(0,${(l.y < H * .5 && !phone() ? -1 : 1) * q * H * .6}px,0)`, 1 - smooth(.75, 1, k)];
  },
};
const TONES = ["#3f7d5c", "#2f62b0", "#e0a51b", "#7d4a93", "#5b6266"];
const B = { now: { x: 0, y: 0, R: 100 }, fly: [], ndl: null, small: null, bez: null, wob: 0 };
const turn = m => (((m - 720) / 1440) % 1 + 1.5) % 1 - .5;

B.fs = `out vec4 o;uniform vec2 u_res,u_c;uniform float u_dpr,u_R,u_needle,u_small,u_f,u_bez,u_race,u_iris,u_stamp,u_glint,u_now,u_val;uniform vec3 u_l,u_lc;
uniform float u_mon[31];uniform vec4 u_ball[12];uniform vec3 u_ballc[12];uniform int u_n;uniform sampler2D u_face,u_seal;
${NOISE}
const float PI=3.14159265,T=6.2831853;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float px;
float LOD;float cov(float d){return smoothstep(px,-px,d);}
// turned metal: the light smears across the cut lines into two opposite fans
vec3 turned(vec2 p,vec3 base,float rough,float seed){float a=atan(p.x,p.y),r=length(p);float la=atan(u_l.x,u_l.y);float g=vn(vec2(r*260.+seed,3.))*.6+vn(vec2(r*760.+seed,9.))*.4;
  float c=abs(cos(a-la+(g-.5)*rough));float c2=abs(cos(a-la-1.05+(g-.5)*rough));return base*(.72+.38*pow(c,10.)+.13*pow(c2,22.)+.05*(g-.5)+.12*dot(normalize(p),normalize(u_l.xy)));}
vec3 ball(vec2 q,vec3 c){float r2=dot(q,q);vec3 n=vec3(q,sqrt(max(0.,1.-r2)));vec3 L=normalize(u_l);float d=max(dot(n,L),0.);vec3 h=normalize(L+vec3(0,0,1));float s=pow(max(dot(n,h),0.),60.);
  float hz=n.y*.8+n.x*.1;vec3 env=mix(vec3(.10,.11,.12),vec3(.85,.88,.88),smoothstep(-.15,.75,hz));env=mix(env,vec3(.16),smoothstep(.02,.0,abs(hz+.08))*.5);
  return c*(.22+.75*d)+c*env*.55+vec3(1.)*s*.95+env*.10*pow(1.-n.z,2.);}
vec4 needle(vec2 p,float ang,float L,float w,float tail){p=rot(-ang)*p;float t=clamp((p.y+tail)/(L+tail),0.,1.);float hw=mix(w,w*.16,smoothstep(.12,1.,t));if(p.y<0.)hw=w*.72;float d=max(abs(p.x)-hw,max(p.y-L,-p.y-tail));return vec4(d,p.x/max(hw,1e-4),t,0);}
void main(){
  vec2 fc=gl_FragCoord.xy/u_dpr;fc.y=u_res.y-fc.y;vec2 p=(fc-u_c)/u_R;p.y=-p.y;float r=length(p);px=.75/(u_R*u_dpr);LOD=max(0.,log2(px*.8333*float(textureSize(u_face,0).y)));
  if(r>1.36){o=vec4(0);return;}
  vec2 l2=normalize(u_l.xy);float sh=.42*smoothstep(1.17,.94,length(p+l2*.085))+.30*smoothstep(1.03,.98,length(p+l2*.02));
  float al=cov(r-1.);if(al<=0.){o=vec4(vec3(.02,.03,.025)*sh,sh);return;}
  float a=atan(p.x,p.y);vec2 er=p/max(r,1e-4);float dirL=dot(er,l2);vec3 col;
  vec3 steel=vec3(.835,.845,.815);
  if(r>.905){                                                                // knurled bezel, turns when you set a session
    float w=(r-.905)/.095;float k=a+u_bez;float teeth=abs(fract(k/T*150.)-.5)*2.;float prof=sin(w*PI);
    float nx=(teeth>.5?1.:-1.);float kn=smoothstep(.10,.22,w)*smoothstep(.90,.78,w);
    vec2 tn=vec2(er.y,-er.x);float d=dirL*cos(w*PI)*.75+dot(tn,l2)*(fract(k/T*150.)<.5?1.:-1.)*.55*kn;
    col=vec3(.41,.425,.415)*(.72+.75*d+.25*prof);col*=1.-.42*kn*smoothstep(.72,1.,teeth);
    col+=.30*pow(max(dirL,0.),6.)*smoothstep(.10,.0,abs(w-.94))+.18*pow(max(-dirL,0.),4.)*smoothstep(.10,0.,abs(w-.06));
    float ix=abs(mod(k+PI,T)-PI)*r;col=mix(col,vec3(.93,.92,.86),cov(ix-.0075)*step(.18,w)*step(w,.82));
  }else if(r>.765){                                                          // the ball race: one pocket for every half hour
    float w=(r-.835)/.07;vec3 g=vec3(.150,.158,.152);col=g*(.95+.42*(-dirL)*w+.25*(1.-w*w));col+=.05*vn(vec2(r*900.,1.));
    float ang=a+u_race;float id=floor(ang/T*48.+.5);float ca=(ang/T*48.-id)/48.*T*r;vec2 q=vec2(ca,r-.835)/.026;float pd=length(q);
    float maj=1.-step(.5,abs(mod(id+48.,12.)));vec2 lq=vec2(dot(l2,vec2(er.y,-er.x)),dirL);
    if(pd<1.25){float inP=smoothstep(1.06,.98,pd);vec3 hole=vec3(.045,.05,.048)*(1.+1.6*max(dot(q,-lq),0.));vec3 lip=g+.22*max(dot(q,-lq),0.)*smoothstep(1.25,1.,pd);col=mix(lip,hole,inP);}
    float past=step(fract((id/48.)-(-1./3.)),fract(u_now+1./3.));
    col*=1.-.55*smoothstep(.72,1.,w)*(.5+.5*dirL)-.55*smoothstep(-.72,-1.,w)*(.5-.5*dirL);
    for(int i=0;i<u_n;i++){vec4 b=u_ball[i];if(b.w<=.001)continue;float an=b.x-u_race;vec2 c=vec2(sin(an),cos(an))*.835;float br=.0335*b.z;vec2 qq=(p-c)/br;float s=length(p-c+l2*br*.55)/br;col*=1.-.55*smoothstep(1.25,.7,s)*b.w;
      if(length(qq)<1.1)col=mix(col,ball(min(1.,.999/max(length(qq),1e-4))*qq,u_ballc[i]),smoothstep(1.+px/br,1.-px/br,length(qq))*b.w);}
  }else{                                                                     // the plate
    vec3 base=steel;col=turned(p,base,.22,0.);
    float edge=smoothstep(.735,.765,r);col*=1.-.40*edge*(.5+.5*dirL);col+=.12*edge*max(-dirL,0.);
    // re-tooling: twelve sectors flip over, one after another, from the day scale to the minute scale
    if(r>.21&&!(length(p-vec2(0.,-.375))<.19&&u_f<=0.)){float sec=(a+PI)/T*12.,id=floor(sec),x=(fract(sec)-.5)*2.;float od=mod(id+6.,12.);float k=clamp(u_f*1.9-od*.075,0.,1.);k=k*k*(3.-2.*k);float ph=k*PI,c=cos(ph),ac=max(abs(c),.001);
      bool face=c>=0.;float xx=x/ac;float inb=smoothstep(.745,.735,r)*smoothstep(.215,.225,r);vec3 under=vec3(.06,.065,.062);
      if(k>0.&&k<1.){if(abs(xx)>1.)col=mix(col,under,inb);else col*=mix(1.,.45+.75*ac+.35*sin(ph)*x,inb);}
      float an=(id+.5+clamp(xx,-1.,1.)*.5)/12.*T-PI;vec2 pp=vec2(sin(an),cos(an))*r;vec2 uv=pp*.5/.80+.5;uv.x=uv.x*.5+(face?0.:.5);float show=(k>0.&&k<1.&&abs(xx)>1.)?0.:1.;
      vec4 t=textureLod(u_face,uv,LOD);vec4 tl=textureLod(u_face,uv-vec2(l2.x*.5,l2.y)*.0016,LOD);col=mix(col,t.rgb,t.a*show);col+=.20*(tl.a-t.a)*show*step(t.a,.5);
      float seam=abs(fract(sec)-.5);col*=1.-.07*smoothstep(.5-.0035/r*2.,.5,seam)*inb;
    }
    // small register: consistency
    {vec2 q=p-vec2(0.,-.375);float rq=length(q);float rs=.178;if(rq<rs+.012){vec3 sc=turned(q,steel*1.02,.25,40.);float w=smoothstep(rs-.012,rs,rq);float dq=dot(q/max(rq,1e-4),l2);sc*=1.-.5*w*(.5+.5*dq);col=mix(col,sc*(1.),cov(rq-rs)*(1.-u_f));
        col+=.25*max(-dq,0.)*smoothstep(.006,0.,abs(rq-rs-.004))*(1.-u_f);
        vec2 uv=(p*.5/.80+.5);uv.x*=.5;vec4 t=textureLod(u_face,uv,LOD);col=mix(col,t.rgb,t.a*(1.-u_f)*step(rq,rs));
        vec4 n=needle(q+l2*.012,u_small,.112,.009,.03);col*=1.-.35*smoothstep(.012,-.004,n.x)*(1.-u_f);n=needle(q,u_small,.112,.009,.03);vec3 nc=mix(vec3(.10,.15,.33),vec3(.36,.47,.80),smoothstep(-.6,.2,n.y*l2.x*1.));col=mix(col,nc,cov(n.x)*(1.-u_f));if(rq<.021)col=mix(col,ball(q/.0212,vec3(.55,.56,.55)),cov(rq-.02)*(1.-u_f));}}
    // main needle: blued steel, standing clear of the plate
    {float L=.585,w=.0175,tl=.15;vec4 n=needle(p+l2*.030,u_needle,L,w,tl);col*=1.-.38*smoothstep(.022,-.010,n.x);n=needle(p,u_needle,L,w,tl);vec2 nd=vec2(cos(u_needle),-sin(u_needle));float s=dot(nd,l2);float f=n.y*s;
      vec3 blue=mix(vec3(.055,.085,.22),vec3(.25,.37,.74),smoothstep(-.35,.45,f));blue+=vec3(.30,.36,.45)*smoothstep(.12,.0,abs(n.y-.05*s))*.8;col=mix(col,blue,cov(n.x));
      float hr=length(p);col*=1.-.35*smoothstep(.095,.06,length(p+l2*.02))*step(.062,hr);vec3 cap=turned(p,vec3(.80,.66,.40),.5,9.);cap*=.9+.5*smoothstep(.045,.062,hr)*(-dot(er,l2));float slot=cov(abs(dot(p,vec2(.5,.866)))-.0065)*cov(abs(dot(p,vec2(.866,-.5)))-.047);cap=mix(cap,vec3(.12,.09,.05),slot);col=mix(col,cap,cov(hr-.062));}
  }
  // the shutter: nine blades swing in over the plate
  if(u_iris>0.&&r<.905){float ap=mix(.93,0.,u_iris),N=9.,sw=(1.-u_iris)*1.5+.2,shd=0.;float hit=0.;vec3 bc=vec3(0);
    for(float i=0.;i<9.;i++){float an=i/N*T+sw,a2=(i+1.)/N*T+sw;vec2 nn=vec2(sin(an),cos(an));float d=dot(p,nn)-ap,d2=dot(p,vec2(sin(a2),cos(a2)))-ap;
      if(d<=0.)shd=max(shd,smoothstep(-.06,0.,d));
      if(d>0.&&d2<=0.){hit=1.;float along=dot(p,vec2(nn.y,-nn.x)),g=vn(vec2(along*26.+i*9.,d*420.+i*31.));   // a blade shows where the next one does not cover it
        bc=vec3(.43,.485,.44)*(.84+.12*(g-.5)+.34*dot(nn,l2)*.6);bc+=.30*smoothstep(3.*px,0.,d);bc*=1.-.46*smoothstep(-.05,0.,d2);}}
    col*=1.-.5*shd*(1.-hit);
    if(hit>0.){
      float da=(a<0.?a+T:a)/T*31.,di=floor(da),v=u_mon[int(di)],ax=(fract(da)-.5)/31.*T*r,ro=.835;              // the month: one mark for each day, as long as the day was full
      float len=.030+.135*abs(v);float w=.0165;if(v!=0.){float dd=max(abs(ax)-w,abs(r-(ro-len*.5))-len*.5);float hl=max(abs(ax+l2.x*er.y*.004)-w,abs(r+dirL*.004-(ro-len*.5))-len*.5);bc+=.22*(cov(hl)-cov(dd))*step(cov(dd),.5);
          vec3 fill=di==21.?vec3(.93,.91,.83):vec3(.085,.105,.09);bc=mix(bc,fill*(di==21.?.92+.1*dirL:1.),cov(dd));}
      else{float pd=length(vec2(ax,r-(ro-.015)))-.0075;bc=mix(bc,vec3(.13,.16,.14),cov(pd));}
      if(u_stamp>0.){vec2 uv=p*.5/.80+.5;vec4 t=textureLod(u_seal,uv,LOD);float e=.0024;float gx=textureLod(u_seal,uv+vec2(e,0),LOD).a-textureLod(u_seal,uv-vec2(e,0),LOD).a,gy=textureLod(u_seal,uv+vec2(0,e),LOD).a-textureLod(u_seal,uv-vec2(0,e),LOD).a;bc*=1.-.76*t.a*u_stamp;bc+=.34*(gx*l2.x+gy*l2.y)*u_stamp;}
      col=bc;}
    col*=1.-.35*smoothstep(.875,.905,r);
  }
  // domed glass: one soft window reflection that slides with the light
  {float gl=smoothstep(.0,.55,dot(p,l2)-.18+.10*u_glint)*smoothstep(.885,.80,length(p-l2*.06));float cut=smoothstep(.86,.90,length(p+l2*.52));if(r<.765)col+=vec3(.045)*gl*cut*(1.-.4*u_f);
   if(u_glint>0.&&u_glint<1.){float x=dot(p,normalize(vec2(.8,-.6)))-mix(-1.5,1.5,u_glint);col+=col*vec3(.85,.88,.80)*exp(-x*x/.03)*step(r,.905);}}
  col=clamp(col*u_lc,0.,1.);o=vec4(col*al+vec3(.02,.03,.025)*sh*(1.-al),al+sh*(1.-al));
}`;
B.bits = `void main(){float d=length(q);if(seed<0.){float k=smoothstep(1.5,.3,d)*v.a;o=vec4(v.rgb*k,k);return;}
  if(d>1.05){o=vec4(0);return;}vec3 n=vec3(q.x,-q.y,sqrt(max(0.,1.-d*d)));vec3 L=normalize(u_l);float s=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),60.);float hz=n.y*.8+n.x*.1;vec3 env=mix(vec3(.10,.11,.12),vec3(.85,.88,.88),smoothstep(-.15,.75,hz));
  vec3 c=v.rgb*(.22+.75*max(dot(n,L),0.))+v.rgb*env*.55+s*.95;float k=smoothstep(1.04,.96,d)*v.a;o=vec4(clamp(c,0.,1.)*k,k);}`;

const SW = 270, percentAngle = v => (-135 + SW * v) * Math.PI / 180, minuteAngle = m => (-150 + 300 * m / 60) * Math.PI / 180;
B.engrave = () => {
  const s = phone() ? 768 : 1280, c = document.createElement("canvas"); c.width = s * 2; c.height = s; const g = c.getContext("2d");
  const ink = "#171b19", R = s / 2 / .80, at = (cx, a, r) => [cx + Math.sin(a) * r * R, s / 2 - Math.cos(a) * r * R];
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineCap = "butt";
  const line = (cx, a, r0, r1, w, col = ink) => { g.strokeStyle = col; g.lineWidth = w * R; g.beginPath(); g.moveTo(...at(cx, a, r0)); g.lineTo(...at(cx, a, r1)); g.stroke(); };
  const text = (cx, a, r, t, size, wgt = 700) => { g.fillStyle = ink; g.font = `${wgt} ${size * R}px B612`; g.fillText(t, ...at(cx, a, r)); };
  // the day scale: things done out of the eight planned
  const n = ITEMS.length; g.strokeStyle = "#3f7d5c"; g.lineWidth = .016 * R; g.beginPath(); g.arc(s / 2, s / 2, .612 * R, percentAngle(.7) - Math.PI / 2, percentAngle(1) - Math.PI / 2); g.stroke();
  for (let i = 0; i <= n * 5; i++) line(s / 2, percentAngle(i / n / 5), i % 5 ? .568 : .535, .597, i % 5 ? .0035 : .009);
  for (let i = 0; i <= n; i++) text(s / 2, percentAngle(i / n), .678, i, .084);
  // small register: 0 to 100 consistency
  const q = (a, r) => [s / 2 + Math.sin(a) * r * R, s / 2 + .375 * R - Math.cos(a) * r * R];
  for (let i = 0; i <= 10; i++) { const a = percentAngle(i / 10); g.strokeStyle = ink; g.lineWidth = (i % 5 ? .0032 : .0065) * R; g.beginPath(); g.moveTo(...q(a, i % 5 ? .132 : .122)); g.lineTo(...q(a, .150)); g.stroke(); }
  g.font = `700 ${.042 * R}px B612`; g.fillStyle = ink; [[0, "0"], [.5, "50"], [1, "100"]].forEach(([v, t]) => g.fillText(t, ...q(percentAngle(v) * (v === 1 ? .93 : 1), .094)));
  // the minute scale
  const X = s * 1.5; for (let i = 0; i <= 60; i++) line(X, minuteAngle(i), i % 5 ? .568 : .530, .600, i % 5 ? .004 : .010); for (let i = 0; i <= 60; i += 10) text(X, minuteAngle(i), .676, i, .086);
  g.fillStyle = ink; g.font = `400 ${.046 * R}px B612`; g.fillText("minutes left", X, s / 2 + .665 * R); g.fillText("done today", s / 2, s / 2 - .27 * R);
  const t = texture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); B.face = t;
  // the stamp
  const d = document.createElement("canvas"); d.width = d.height = 1024; const h = d.getContext("2d"), Q = 512 / .80; h.textAlign = "center"; h.textBaseline = "middle"; h.fillStyle = "#000"; h.font = `700 ${.46 * Q}px B612`; h.fillText("22", 512, 494); h.font = `700 ${.085 * Q}px B612`; h.fillText("December", 512, 512 + .315 * Q);
  const t2 = texture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); B.stamp = t2; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
};
STUDY.fonts = () => gl && B.engrave();
STUDY.init = () => {
  B.ndl = spring(percentAngle(doneCount() / ITEMS.length), .62, .36); B.small = spring(percentAngle(.78), .5, .4); B.bez = spring(0, .8, 1);
  B.engrave(); B.prog = program(FULL, B.fs); setupBits(B.bits);
  // on load the needle comes up from zero, like switching the thing on
  if (!calm()) { const to = B.ndl.to; B.ndl.x = percentAngle(0); B.ndl.set(to); B.small.x = percentAngle(0); B.small.set(percentAngle(.78)); }
};
STUDY.sync = () => { if (!B.ndl) return; if (!focus.on) B.pending = percentAngle(doneCount() / ITEMS.length); };
B.stage = () => {
  let a;
  if (phone()) { const k = smooth(0, 1, scrollK()), top = heroH - scrollK() * (heroH - dockH); a = { x: lerp(W / 2, W - 66, k), y: lerp(240, top - dockH / 2, k), R: lerp(152, 48, k) }; }
  else { const s = $(".slot").getBoundingClientRect(); if (!layers || !B.slot) B.slot = { x: s.left + s.width / 2, y: s.top + s.height / 2, R: Math.min(s.width, s.height) / 2 }; a = B.slot; }
  const f = { x: W / 2, y: H * (phone() ? .42 : .5), R: Math.min(W * .475, H * (phone() ? .36 : .45)) }, c = { x: W / 2, y: H * (phone() ? .40 : .42), R: Math.min(W * .44, H * .345) };
  const m = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), R: p.R * Math.pow(q.R / p.R, k) });
  return m(m(a, f, F.x), c, C.x);
};
const pocket = i => Math.round(turn((i.drawEnd ?? i.end)) * 48) / 48 * 6.2832;
B.spread = () => { // two things finished in the same half hour take neighbouring pockets
  const used = new Set(); for (const i of [...ITEMS, ...S.extra]) { if (!(i.end || i.drawEnd)) continue; let k = Math.round(turn(i.drawEnd ?? i.end) * 48); if (i.g.x > .001 || i.at != null) { while (used.has(k)) k++; used.add(k); } i.pk = k / 48 * 6.2832; }
};
STUDY.flight = ({ x, y, item, land }) => { B.spread(); B.fly.push({ x, y, i: item, t: 0, d: .46, c: hex(TONES[AREAS.indexOf(item.area)]), s: item.size < 1 ? .62 : 1, land: () => { land(); } }); tween(520, () => {}); };
STUDY.draw = dt => {
  B.slot = layers ? B.slot : null; const g = B.now = B.stage(), z = SEAL.x, late = smooth(START, START + 150, S.clock); B.spread();
  // needle: things done, or minutes left when it is a timer
  if (focus.on) { const left = (focus.total - focus.elapsed()) / 60, a = minuteAngle(Math.min(60, left)); if (!B.wound) { B.ndl.r = .75; B.ndl.d = .55; B.ndl.set(a); B.bez.set(-(focus.total / 60) / 60 * 5.24); if (F.x > .985 && Math.abs(B.ndl.x - a) < .012) B.wound = true; } else B.ndl.jump(a); if (calm()) B.ndl.jump(a); }
  else { if (B.wound !== undefined && F.to === 0 && B.wound !== null) { B.wound = null; B.ndl.r = .62; B.ndl.d = .36; B.bez.set(0); } if (B.pending != null && !B.fly.length) { if (B.ndl.to !== B.pending) B.ndl.set(B.pending); } }
  if (focus.on && B.wound === null) B.wound = false; if (B.wound === undefined) B.wound = null;
  const zi = calm() ? (z > 0 ? 1 : 0) : inOut(clamp((z - .20) / .27)), spinK = clamp(z / .46), race = z > 0 && z < 1 ? inOut(spinK) * 6.2832 * 2 : 0, hit = clamp((z - .72) / .03), stamp = z >= 1 ? 1 : hit;
  const thump = z > .735 && z < .90 ? Math.exp(-(z - .735) * 55) * Math.cos((z - .735) * 240) : 0, R = g.R * (1 - .022 * thump) * (1 + KICK.x * .002);
  const la = -.72 + late * .25 + KICK.x * .02 + (focus.on ? .10 * Math.sin(T * .25) : 0), L = [Math.sin(la) * .72, Math.cos(la) * .72, .78];
  const bl = [], bc = []; for (const i of [...ITEMS, ...S.extra]) { if (i.g.x > .01 && bl.length < 48) { bl.push(i.pk, 0, lerp(1.25, 1, clamp(i.g.x)) * ((i.size ?? 1) < 1 ? .66 : 1), clamp(i.g.x * (1 / (i.size ?? 1)) * 1.4)); bc.push(...hex(TONES[AREAS.indexOf(i.area)])); } }
  const n = bl.length / 4; while (bl.length < 48) { bl.push(0, 0, 0, 0); bc.push(0, 0, 0); }
  const val = doneCount() / ITEMS.length, mon = Array.from({ length: 31 }, (_, i) => { if (i > 21) return 0; if (i === 21) return stamp * Math.max(.12, val); const k = z >= 1 ? 1 : outQuint(clamp((z - .45 - i * .0095) / .06)); return k * HISTORY[DAYS_BEFORE - 21 + i].v; });
  const x0 = thump * 2;
  scissor(g.x - R * 1.38, g.y - R * 1.38, R * 2.76, R * 2.76);
  B.prog.use({ u_res: [W, H], u_dpr: DPR, u_c: [g.x + x0, g.y], u_R: R, u_needle: B.ndl.x, u_small: B.small.x, u_f: F.x, u_bez: B.bez.x, u_race: race, u_iris: zi, u_stamp: stamp, u_glint: z >= 1 || z < .76 ? 0 : (z - .76) / .24, u_now: turn(S.clock), u_mon: mon, u_l: L, u_lc: [1, 1, 1].map((v, i) => lerp(v, [1.03, .985, .92][i], late)), u_ball: bl, u_ballc: bc, u_n: n, u_face: B.face, u_seal: B.stamp });
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  // the ball leaves the switch, arcs over the panel and drops into its pocket
  for (const p of B.fly) {
    p.t += dt; const k = clamp(p.t / p.d), e = 1 - Math.pow(1 - k, 2.2), a = p.i.pk, tx = g.x + Math.sin(a) * g.R * .835, ty = g.y - Math.cos(a) * g.R * .835, up = Math.sin(k * Math.PI);
    const x = lerp(p.x, tx, e), y = lerp(p.y, ty, e) - up * 46, r1 = Math.max(4, .0335 * g.R) * p.s, s = lerp(9 * p.s, r1, k) * (1 + .75 * up);
    if (k < 1) { bit(x + 4 + up * 10, y + 8 + up * 46, s * (1 + up * .4), 0, [0, 0, 0], .30 * (1 - .55 * up), -1); bit(x, y, s, 0, p.c, 1, .5); } else if (!p.done) { p.done = true; p.i.g.jump(0); p.land(); p.i.g.jump(p.i.size); }
  }
  B.fly = B.fly.filter(p => !p.done); if (B.fly.length) dirty = true; drawBits([L[0], L[1], L[2]]);
  const o = clamp(1 - Math.max(F.x, C.x) * 2.4) * (phone() ? clamp(1 - scrollK() * 4) : 1);
  [[360, "6 am"], [720, "Noon"], [1080, "6 pm"], [1440, "Midnight"]].forEach(([m, t], i) => { const an = turn(m) * 6.2832, r = g.R + (i % 2 ? (phone() ? 14 : 20) : phone() ? 0 : 34); mark(i, t, g.x + Math.sin(an) * r, g.y - Math.cos(an) * r, phone() ? (i === 1 ? o : 0) : o); });
  document.documentElement.style.setProperty("--oy", g.y + "px");
};
