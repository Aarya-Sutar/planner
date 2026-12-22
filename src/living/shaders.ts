/* The ring, drawn. Closed days are baked once into a texture, so a year costs the same as a day. */
export const S0 = 0.82;   // closed days end here; today's open ring sits outside them, then bark
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float vp(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,n),b=mod(i.x+1.,n);return mix(mix(h1(vec2(a,i.y)),h1(vec2(b,i.y)),f.x),mix(h1(vec2(a,i.y+1.)),h1(vec2(b,i.y+1.)),f.x),f.y);}
float fp(vec2 p,float n){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vp(p,n);p=p*2.+vec2(0.,17.1);n*=2.;a*=.5;}return s;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
const SHAPE = `const float PI=3.14159265;const float S0=0.82;
float wob(float a,float s){return 1.+s*(.030*sin(a+.6)+.026*sin(2.*a+1.9)+.014*sin(3.*a+4.2)+.008*sin(5.*a+.7)+.004*sin(11.*a+s*7.));}
float toS(vec2 p){float a=atan(p.x,p.y),r=length(p),s=r;s=r/wob(a,s);vec2 q=p-vec2(.045,-.03)*(1.-min(s,1.));a=atan(q.x,q.y);r=length(q);s=r/wob(a,s);return r/wob(a,s);}`;
export const FULL = "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}";
export const BAKE = `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform float u_px,u_days,u_z;uniform sampler2D u_lut,u_day,u_stain;
${NOISE}${SHAPE}
int lutDay(float t){vec2 q=texture(u_lut,vec2(t,.5)).xy;return int(q.x*255.+.5)+int(q.y*255.+.5)*256;}
float ringT(float s,float tn){float t=s/S0;t+=(vp(vec2(tn*9.,t*9.),9.)-.5)*.022*t*(1.-smoothstep(.93,1.,t));return clamp(1.-(1.-t)*u_z,0.,.9999);}
float height(vec2 p){float s=toS(p),tn=atan(p.x,p.y)/(2.*PI);float t=ringT(s,tn);vec4 D=texelFetch(u_day,ivec2(lutDay(t),0),0);
  float fr=clamp((t-D.x)/max(D.y,1e-5),0.,1.);return vp(vec2(tn*700.,s*18.),700.)*.30+vp(vec2(tn*240.,s*60.),240.)*.30+.55*smoothstep(.5,.95,fr)*smoothstep(1.,.96,fr);}
void main(){vec2 p=(gl_FragCoord.xy/u_px*2.-1.)*.92;float s=toS(p),tn=atan(p.x,p.y)/(2.*PI),a=tn*2.*PI,t=ringT(s,tn);
  float fiber=vp(vec2(tn*900.,s*22.),900.),ray=smoothstep(.62,.95,vp(vec2(tn*520.,s*5.+3.),520.));
  vec4 D=texelFetch(u_day,ivec2(lutDay(t),0),0);
  float hb=smoothstep(.56,.50,D.x+.07*(vp(vec2(tn*6.,1.),6.)-.5)+.03*(vp(vec2(tn*31.,D.w*.4),31.)-.5));
  float yr=vp(vec2(D.w*.31,D.w*.7),999.);
  vec3 e0=mix(vec3(.79,.705,.575),mix(vec3(.45,.275,.195),vec3(.56,.36,.25),yr),hb),l0=mix(vec3(.46,.33,.225),vec3(.17,.095,.07),hb);
  float fr=clamp((t-D.x)/max(D.y,1e-5),0.,1.),px=D.y/u_z*S0*u_px*.54;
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
export const BARK = `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform float u_px,u_days;
${NOISE}
float H(vec2 u){float n=fp(vec2(u.x*46.,u.y*1.35),46.),f=vp(vec2(u.x*300.,u.y*5.),300.);float plate=smoothstep(.32,.62,n);return plate*sqrt(clamp(u.y*2.4,0.,1.))+.22*f;}
void main(){vec2 u=gl_FragCoord.xy/vec2(2048.,128.);float h=H(u);float li=smoothstep(.55,.72,fp(vec2(u.x*22.,u.y*1.8+9.),22.)),g=vp(vec2(u.x*900.,u.y*9.),900.);
  vec3 c=mix(vec3(.115,.095,.085),vec3(.40,.355,.315),smoothstep(.1,1.05,h));c=mix(c,vec3(.47,.53,.44),li*.65*smoothstep(.25,.6,u.y));c*=.82+.36*g;c=mix(vec3(.40,.235,.14),c,smoothstep(.05,.24,u.y));
  o0=vec4(c,1);o1=vec4(clamp(.5+vec2(h-H(u+vec2(1./2048.,0)),h-H(u+vec2(0,1./128.)))*1.4,0.,1.),h,1);}`;
export const RING = `out vec4 o;uniform vec2 u_res,u_c;uniform sampler2D u_fine,u_fineN;uniform float u_near,u_zoom,u_dpr,u_R,u_s1,u_sealW,u_seal,u_from,u_now,u_f,u_ses,u_wave,u_sh;uniform vec3 u_l,u_lc;uniform vec3 u_tone[6];
uniform sampler2D u_wood,u_woodN,u_bark,u_barkN,u_today;
${NOISE}${SHAPE}
float sealed(float tn){float d=fract(tn-u_from);return u_seal<=0.?0.:u_seal>=1.?1.:smoothstep(0.,.02,u_seal*1.03-d);}
void main(){
  vec2 fc=gl_FragCoord.xy/u_dpr;fc.y=u_res.y-fc.y;vec2 p=(fc-u_c)/u_R;p.y=-p.y;float r=length(p);if(r>1.34){o=vec4(0);return;}
  float s=toS(p),tn=atan(p.x,p.y)/(2.*PI),a=tn*2.*PI,m=sealed(tn),s1=mix(u_s1,S0+u_sealW,m);
  float edge=s1+.074+.010*(vp(vec2(tn*60.,2.),60.)-.5)+.006*(vp(vec2(tn*170.,4.),170.)-.5),aa=1.2/(u_R*u_dpr);float inside=smoothstep(edge+aa,edge-aa,s);
  vec2 off=-u_l.xy*.075;float sh=.40*smoothstep(edge+.17,edge-.10,length(p-off)/wob(a,1.))+.26*smoothstep(edge+.05,edge-.02,length(p-off*.35)/wob(a,1.));
  if(inside<=0.){o=vec4(vec3(.02,.03,.10)*sh,sh);return;}
  vec3 col;vec3 n=vec3(0,0,1);float fiber=vp(vec2(tn*900.,s*22.),900.);vec2 er=normalize(p),et=vec2(er.y,-er.x);
  float px=1./(u_R*u_dpr);
  if(s<S0-px){float t=s/S0,k=u_zoom<1.?(1.-(1.-t)*u_zoom)/max(t,.004):1.;vec2 uv=p*k/.92*.5+.5;/* zoomed in, only the newest rings fill the trunk */col=texture(u_wood,uv).rgb;vec4 N=texture(u_woodN,uv);if(u_near>0.){vec2 fv=p/.92*.5+.5;col=mix(col,texture(u_fine,fv).rgb,u_near);N=mix(N,texture(u_fineN,fv),u_near);}n=vec3((N.xy-.5)*2.2,1.);fiber=N.z;}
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
  col=clamp(col,0.,1.);o=vec4(col*inside+vec3(.02,.03,.10)*sh*(1.-inside),inside+sh*(1.-inside));
}`;
export const BITS_V = `layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in float c;uniform vec2 u_res;out vec2 q;out vec4 v;out float seed;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=k*1.6;v=b;seed=c;float s=sin(a.w),o=cos(a.w);vec2 p=a.xy+mat2(o,s,-s,o)*q*a.z;gl_Position=vec4(p/u_res*2.-1.,0,1);gl_Position.y*=-1.;}`;
export const BITS_F = `in vec2 q;in vec4 v;in float seed;out vec4 o;uniform vec3 u_l;${NOISE}
void main(){ // a curl of shaving: a crescent with a lit inner face; negative seed is dust
  if(seed<0.){float d=length(q);float k=smoothstep(1.,.2,d)*v.a;o=vec4(v.rgb*k,k);return;}
  float r=length(q),a=atan(q.y,q.x);float th=.30*(1.-pow(abs(a)/2.5,2.));float d=abs(r-.72)-th;float k=smoothstep(.10,-.04,d)*step(abs(a),2.5)*v.a;
  float sh=.62+.55*smoothstep(-.8,.9,sin(a+seed*6.))+.25*smoothstep(.0,.3,.72-r);float line=.9+.2*vn(vec2(a*2.,r*22.+seed*30.));
  o=vec4(v.rgb*sh*line*k,k);}`;
