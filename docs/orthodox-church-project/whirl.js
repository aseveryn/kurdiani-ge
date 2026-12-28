'use strict';
/* Sunflower, dance, cathedral: one scene that plays by itself for 19 seconds once it is in sight. Seeds are laid one by one by the golden angle, the disc rises in the middle and opens as the skirt of a turning dancer,
   its eight folds stop and are the ribs of the cathedral, then the photograph lies on the same spot, in the evening and in the morning. Points from ../page/whirl.py. It never holds the page: the button skips it, whoever scrolls past has seen it,
   and for the rest of the visit the photograph stands there with a button that shows it again. WHIRL.go(p) in the console shows the place p (0 to 1). */
(()=>{
const box=document.querySelector('.whirl');if(!box||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const cv=box.querySelector('canvas'),gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return;
const TAU=Math.PI*2,GA=Math.PI*(3-5**.5),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},span=(p,a,b)=>clamp((p-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t,wrap=a=>a-TAU*Math.round(a/TAU);
/* --- points */
function read(s){const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),v=new DataView(b.buffer),L=[];for(let o=0;o<b.length;o+=10)L.push({x:v.getInt16(o,true)*.002,y:v.getInt16(o+2,true)*.002,z:v.getInt16(o+4,true)*.002,a:v.getInt8(o+6)/127,b:v.getInt8(o+7)/127,c:v.getInt8(o+8)/127,k:b[o+9]});return L}
const polar=(q,d=0)=>{const r=Math.hypot(q.x,q.y),t=Math.atan2(q.y,q.x),c=Math.cos(t),s=Math.sin(t);return{r,t:t+d,z:q.z,nr:q.a*c+q.b*s,nt:-q.a*s+q.b*c,nz:q.c,k:q.k}};
const church=[],plain=read(WHIRL.plain),main=read(WHIRL.main);                                         /* the plain bay is number 1, the bay with the portal number 0 */
for(let i=0;i<8;i++){const m=WHIRL.bays.includes(i);(m?main:plain).forEach(q=>{if(q.k!==5)church.push(polar(q,(m?i:i-1)*TAU/8))})}read(WHIRL.mid).forEach(q=>{if(q.k!==5)church.push(polar(q))});
const body=read(WHIRL.body).map(q=>polar(q)),N=church.length,NB=body.length,NP=144,ALL=N+NP,F=20,A=new Float32Array(ALL*F);
const pair=(L,key,size)=>{                                                                              /* every seed gets a point of L: from the top down in rings, inside a ring by direction */
  L.sort((p,q)=>key(p)-key(q));const out=new Array(L.length);for(let i=0;i<L.length;){const n=Math.min(L.length-i,size(i)),I=[...Array(n).keys()].map(j=>i+j).sort((p,q)=>(((p*GA)%TAU+TAU)%TAU)-(((q*GA)%TAU+TAU)%TAU)),P=L.slice(i,i+n).sort((p,q)=>((p.t%TAU+TAU)%TAU)-((q.t%TAU+TAU)%TAU));I.forEach((j,k)=>out[j]=P[k]);i+=n}return out};
const C=pair(church,q=>-q.z+q.r*.75,i=>i<200?50:i<1500?130:260),B=pair(body,q=>-q.z,()=>34);
const NS=2600,G=new Map(),key=(x,y)=>Math.floor(x*18)*1000+Math.floor(y*18);for(let j=0;j<NS;j++){const r=Math.sqrt((j+.35)/NS),x=r*Math.cos(j*GA),y=r*Math.sin(j*GA),k=key(x,y);(G.get(k)||G.set(k,[]).get(k)).push([x,y,j])}
const near=i=>{const r=Math.sqrt((i+.35)/N),x=r*Math.cos(i*GA),y=r*Math.sin(i*GA);let b=0,m=9;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of G.get(key(x+a/18,y+c/18))||[]){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<m){m=d;b=q[2]}}return b};      /* the flower shows 2600 seeds; each is a small pack of plates that part when the skirt opens */
let seed=3;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let i=0;i<N;i++){const j=near(i),t=(j*GA)%TAU,c=C[i],b=B[i]||{r:0,t:i*GA,z:0,nr:0,nt:0,nz:0,k:9},td=t+wrap(b.t-t);A.set([i,t,R(),i<NB?1:0,b.r,td,b.z,b.k, b.nr,b.nt,b.nz,j, c.r,td+wrap(c.t-td),c.z,c.k, c.nr,c.nt,c.nz,(j*.7548777)%1],i*F)}
for(let j=0;j<NP;j++){                                                                                   /* ray florets of the sunflower: later the gold hem of the skirt, at last the cross and its ball */
  const i=N+j,t=(j*GA+.3)%TAU,q=j/NP;let x=0,z,rr=.05,nz=0;const e=R();
  if(q<.30){z=34.55+1.9*(q/.30)}else if(q<.52){const s=q<.41?-1:1,f=((q-.30)%.11)/.11;x=s*.575*f;z=36-.35*f}else{const f=(q-.52)/.48,h=Math.acos(1-2*f),a=j*GA;x=.36*Math.sin(h)*Math.cos(a);rr=.36*Math.sin(h)*Math.sin(a);z=34.19+.36*Math.cos(h);nz=Math.cos(h)}
  const c=polar({x,y:rr,z,a:0,b:-1,c:0,k:5});A.set([i,t,R(),2,q,t,0,j%2,0,0,0,0,c.r,t+wrap(c.t-t),z,5,.8,0,nz,0],i*F)}
/* --- one small plate: a middle and 16 corners, seed or shingle */
const M=40,V=new Float32Array((M+2)*4);for(let k=0;k<=M;k++){const a=k/M*TAU,c=Math.cos(a),s=Math.sin(a),m=Math.max(Math.abs(c),Math.abs(s));V.set([c,s*(.62+.38*c),c/m,s/m],(k+1)*4)}
const vs=`#version 300 es
precision highp float;layout(location=0)in vec4 v;layout(location=1)in vec4 q;layout(location=2)in vec4 d;layout(location=3)in vec4 dn;layout(location=4)in vec4 h;layout(location=5)in vec4 hn;
uniform vec4 uS,uT,uC,uP,uV;uniform vec3 uE;uniform float uF[12];out vec3 vN;out vec3 vC;out float vG;out vec4 vX;
const float TAU=6.2831853;float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float fold(float r){float x=clamp((r-5.),0.,10.99);int i=int(x);return mix(uF[i],uF[i+1],fract(x));}
float wave(float r,float t){return cos(8.*(t-fold(r))+uT.w);}
vec3 skirt(float u,float t){float o=uT.z,r=1.9+u*(9.2+4.1*o)*(.80+.20*u),z=21.4-19.4*(u*mix(1.,.62,o)+mix(0.,.30,o)*u*u*u),w=wave(r,t),k=u*sqrt(u);
 r+=k*(1.35*w-.35*w*w)*mix(.5,1.,o);z+=k*(o*(1.1+2.1*w)+.35*sin(3.*t+uT.w*2.));return vec3(r*cos(t),r*sin(t),z);}
vec3 cyl(vec3 n,float t){float c=cos(t),s=sin(t);return vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);}
void main(){float i=q.x,f=i/${N}.,rnd=q.z;bool pet=q.w>1.5,bod=q.w>.5&&!pet;
 float a=ease(uT.x*1.55-.55*(pet?1.:f)),b=ease(uT.y*1.7-.7*(pet?.25*d.x:f)+.04*(rnd-.5));
 // seed
 float show=uS.x,c=uS.y,g=pet?ease(uS.z*1.5-.5*d.x):clamp((show-dn.w)/(1.+show*.05),0.,1.);
 float rs=pet?uS.w+(d.w>.5?2.0:2.75)*g:c*sqrt(dn.w+.35),R=uS.w;vec3 ps=vec3(rs,q.y,1.3*(1.-min(1.,rs*rs/(R*R)))*uS.z+(pet?-.25-.2*d.w:0.)),ns=normalize(vec3(.16*rs/R*uS.z+(pet?.12:0.),pet?.25*sin(i*7.):0.,1.)),ts=vec3(1.,0.,pet?-.10:0.);vec2 ss=pet?vec2(3.1,.88)*g:vec2(1.12,mix(.66,.80,smoothstep(60.,700.,show)))*c*g;
 // dancer
 vec3 pd,nd,td;vec2 sd;float w=0.,u=0.;
 if(bod){pd=d.xyz;nd=dn.xyz;td=vec3(0.,0.,-1.);sd=vec2(.33,.20)*(d.w>.5&&d.w<2.5?.72:d.w>2.5?1.28:1.);}
 else{float ff=pet?1.:(i-${NB}.)/${N-NB}.;u=pet?1.:(-1.9+sqrt(3.61+227.4*ff))/13.3;u=min(u,1.);float t=d.y;vec3 p0=skirt(u,t),pu=skirt(u+.02,t)-p0,pt=skirt(u,t+.02)-p0,n=normalize(cross(pu,pt));if(n.z<0.&&u<.2)n=-n;float ct=cos(t),st=sin(t);
  pd=vec3(length(p0.xy),t,p0.z);nd=vec3(n.x*ct+n.y*st,-n.x*st+n.y*ct,n.z);vec3 e=normalize(pu);td=vec3(e.x*ct+e.y*st,-e.x*st+e.y*ct,e.z);w=wave(1.9+u*13.3,t);sd=pet?vec2(.55,.40):vec2(.38,.21)*(.72+.45*u);if(pet)pd.z-=.25;}
 // cathedral
 vec3 ph=h.xyz,nh=hn.xyz,th=vec3(0.,0.,-1.);if(abs(nh.z)>.97)th=vec3(1.,0.,0.);vec2 sh=pet?vec2(.17,.15):h.w<.5?vec2(.40,.31):h.w<1.5?vec2(.33,.25):vec2(.28,.22);
 vec3 p=mix(mix(ps,pd,a),ph,b),n=normalize(mix(mix(ns,nd,a),nh,b)+vec3(1e-4)),t=mix(mix(ts,td,a),th,b);vec2 s=mix(mix(ss,sd,a),sh,b);
 float go=sin(3.14159*b);p.x+=go*(.5+1.3*rnd)*(pet?2.2:1.);p.y-=go*(.10+.12*rnd);p.z+=sin(3.14159*a)*(rnd-.3)*1.4;s*=(1.-.30*go)*(1.+.30*sin(3.14159*a));
 float ang=p.y+uP.w;vec3 P=cyl(vec3(p.x,0.,p.z),ang),n3=cyl(n,ang),t3=cyl(t,ang);t3=normalize(t3-n3*dot(n3,t3)+vec3(1e-5));vec3 b3=cross(n3,t3);
 float tile=mix(a*(bod?.5:.30),.50,b);t3=normalize(t3+n3*(pet?0.:.10*a*(1.-b)+.05*b));b3=normalize(cross(n3,t3));vec2 o=mix(pet?vec2(-v.x,v.y):v.xy,v.zw,tile);if(v.x==0.&&v.y==0.)o=vec2(0.);
 P+=t3*o.x*s.x+b3*o.y*s.y;float puff=mix(mix(pet?.35:.95,.28,a),.10,b);vec3 nn=normalize(n3+puff*(t3*o.x+b3*o.y));
 // camera
 float el=uC.x,az=uC.y;vec3 bk=vec3(cos(el)*cos(az),cos(el)*sin(az),sin(el)),rt=vec3(-sin(az),cos(az),0.),up=cross(bk,rt),D=P-vec3(0.,0.,uC.z);float dist=uP.x,K=uP.y,z=dist-dot(D,bk);vec2 at=vec2(dot(D,rt),dot(D,up))/(z*2.*K)*uP.z;
 vec2 px=vec2(uV.x*uV.z+at.x,uV.y*uV.w-at.y);gl_Position=vec4((px.x/uV.z*2.-1.)*z,(1.-px.y/uV.w*2.)*z,(z*(400.+5.)-2.*400.*5.)/395.,z);
 vN=vec3(dot(nn,rt),dot(nn,up),dot(nn,bk));if(dot(n3,bk*dist-D)<0.)vN=-vN;vX=vec4(o,(1.-a)*(pet?0.:smoothstep(5.,13.,uP.z/(uP.x*2.*uP.y)*c)),hn.w);
 // colour
 float j=dn.w,arm=mod(j,8.)<.5&&j>7.&&!pet?uE.x:0.,rs1=pet?rnd:hn.w;vec3 cs=pet?mix(vec3(1.,.60,.07),vec3(1.,.76,.20),rnd):mix(vec3(.115,.100,.088),mix(mix(vec3(.42,.44,.14),vec3(.33,.15,.06),smoothstep(.03,.20,rs/R)),vec3(.86,.45,.09),smoothstep(.50,.98,rs/R)),uS.z)*(.72+.56*rs1);cs=mix(cs,vec3(.62,.54,.42),arm*.4);
 vec3 cream=vec3(.86,.79,.69),cop=vec3(.56,.21,.12),cd=bod?(d.w<.5?(pd.z<22.6?vec3(.85,.52,.20):cream):d.w<1.5?vec3(.78,.60,.46):d.w<2.5?vec3(.60,.24,.13):vec3(.93,.89,.83)):pet?vec3(.95,.62,.22):mix(cop,cream,smoothstep(-.35,.75,w+.25-.5*smoothstep(.25,0.,u)*-1.));cd*=.86+.28*rnd;
 vec3 ch=h.w<.5?vec3(.66,.63,.60):h.w<1.5?mix(vec3(.42,.17,.12),vec3(.58,.27,.17),rnd):h.w<2.5?vec3(.20,.12,.08):h.w<3.5?vec3(1.,.66,.28):h.w<4.5?vec3(.95,.50,.18):vec3(1.,.76,.32);ch*=.90+.2*rnd;
 vC=mix(mix(cs,cd,a),ch,b);vG=h.w>2.5?b*(h.w>4.5?.35:.95):0.;if(!pet&&!bod)vC*=1.-a*(1.-b)*.30*(1.-smoothstep(-1.,.4,w));if(g<=.001)gl_Position=vec4(2.,2.,2.,1.);}`;
const fs=`#version 300 es
precision highp float;in vec3 vN;in vec3 vC;in float vG;in vec4 vX;uniform vec3 uE;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 n=normalize(vN),l1=normalize(vec3(-.55,.62,.56)),l2=normalize(vec3(.85,.05,.25));float d=max(dot(n,l1),0.),r=max(dot(n,l2),0.),s=pow(max(dot(n,normalize(l1+vec3(0.,0.,1.))),0.),28.);
 vec3 warm=mix(vec3(1.22,1.06,.88),vec3(.70,.72,.80),uE.y),amb=mix(vec3(.20,.15,.14),vec3(.21,.23,.29),uE.y);float X=clamp(vX.x,-.995,.995),v=vX.y/(.62+.38*X)/sqrt(1.-X*X),q=vX.w*91.;
 float edge=smoothstep(.74,.90,abs(v)+.10*(no(vec2(X*5.,q))-.5)),st=smoothstep(.60,.70,no(vec2(v*4.2+q,X*1.5+q*1.7))+.16*(no(vec2(v*19.+q,X*7.))-.5)),fine=no(vec2(v*24.+q,X*2.4));
 float pale=max(edge*.85,st*.80)*(.62+.6*fine);vec3 hull=vC*(.60+.85*fine);hull=mix(hull,vec3(.74,.64,.48),clamp(pale,0.,1.));hull=mix(hull,vec3(.50,.40,.28),smoothstep(-.86,-.98,X)*.7);
 vec3 vD=mix(vC,hull,vX.z),c=vD*(amb+warm*d+vec3(.18,.22,.34)*r)+s*.16*(1.-vX.z*.55)*(1.-uE.y*.7)*vec3(1.,.9,.75);c=mix(c,vC*1.05,vG);o=vec4(pow(c,vec3(.92)),1.);}`;
const make=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q},pr=gl.createProgram();
try{gl.attachShader(pr,make(gl.VERTEX_SHADER,vs));gl.attachShader(pr,make(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))}catch(e){console.warn(e);return}
gl.useProgram(pr);const buf=(D,L)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,D,gl.STATIC_DRAW);L.forEach(([l,st,o,div])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,st*4,o*4);gl.vertexAttribDivisor(l,div)})};
buf(V,[[0,4,0,0]]);buf(A,[1,2,3,4,5].map((l,j)=>[l,F,j*4,1]));const U=n=>gl.getUniformLocation(pr,n),u={};['uS','uT','uC','uP','uV','uE'].forEach(n=>u[n]=U(n));gl.uniform1fv(U('uF'),new Float32Array(WHIRL.fold));gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
/* --- the course of the scene, p from 0 to 1 */
const TALL=matchMedia('(max-aspect-ratio:6/5)'),steps=[...box.querySelectorAll('.step')],when=[[.03,.245],[.30,.555],[.62,.80],[.845,2]],eve=box.querySelector('.shot.eve'),day=box.querySelector('.shot.day'),way=box.querySelector('.way'),END=WHIRL.view,rad=Math.PI/180,TURNS=4;
/* second -> place: the flower grows, opens, the dancer turns, stops, evening, morning. Smooth through all of them */
const CUES=[[0,0],[4.6,.225],[7.6,.44],[10.2,.545],[14.4,.80],[16.4,.88],[19,1]],LONG=19;
function course(t){let i=0;while(i<CUES.length-2&&t>CUES[i+1][0])i++;const k=j=>(CUES[j+1][1]-CUES[j][1])/(CUES[j+1][0]-CUES[j][0]),m=j=>j===0?k(0)*.7:j===CUES.length-1?0:2*k(j-1)*k(j)/(k(j-1)+k(j)),[a,p]=CUES[i],[b,q]=CUES[i+1],h=b-a,x=clamp((t-a)/h),y=x*x;return clamp((2*y*x-3*y+1)*p+(y*x-2*y+x)*h*m(i)+(3*y-2*y*x)*q+(y*x-y)*h*m(i+1))}
let idle=0,last=0;
function draw(p,dt){
  const t=TALL.matches,e=END[t?'tall':'wide'],w=cv.clientWidth,h=cv.clientHeight,D=Math.min(devicePixelRatio||1,2),X=Math.round(w*D),Y=Math.round(h*D);if(cv.width!==X||cv.height!==Y){cv.width=X;cv.height=Y}gl.viewport(0,0,X,Y);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const grow=span(p,.0,.215),n=Math.exp(mix(Math.log(2.2),Math.log(NS*1.07),grow**.92)),Rd=mix(t?6.5:6.2,15,ease(grow)),a=span(p,.255,.455),b=span(p,.555,.765),bloom=ease(span(p,.15,.245)),dance=ease(span(p,.30,.42))*(1-ease(span(p,.56,.70)));
  idle-=dt*.42*dance;if(idle<-TAU)idle+=TAU;const free=idle*dance+(-TAU)*(1-dance)*(idle?1:0),turn=-TAU*TURNS*ease(span(p,.02,.775))+free;            /* left alone the dancer turns on slowly, and always comes round to the front */
  const c=ease(span(p,.25,.42)),c2=ease(span(p,.52,.775)),el=mix(mix(90,13,c),END.el,c2)*rad,az=(END.az+mix(-62,0,ease(span(p,.2,.77))))*rad,H=mix(mix(mix(t?44:26,t?96:54,ease(span(p,.02,.17))),t?82:52,c),e.H,c2),K=mix(mix(.16,.30,c),e.K,c2),cy=mix(mix(t?.36:.5,t?.60:.84,c),e.cy,c2),z=mix(0,END.z,c);
  const FH=Math.max(h,t?w*16/9:w*9/16);
  gl.uniform4f(u.uS,n,Rd/Math.sqrt(Math.max(n,1)),bloom,Rd);gl.uniform4f(u.uT,a,b,ease(span(p,.32,.47)),Math.sin(last*.0011)*.35*dance);gl.uniform4f(u.uC,el,az,z,0);gl.uniform4f(u.uP,H/2/K,K,FH,turn);gl.uniform4f(u.uV,e.cx,cy,w,h);gl.uniform3f(u.uE,ease(span(p,.05,.10))*(1-ease(span(p,.17,.23))),ease(span(p,.60,.76)),0);
  gl.drawArraysInstanced(gl.TRIANGLE_FAN,0,M+2,ALL);
}
let time=0,run=0,on=false;const seen=()=>{try{return sessionStorage.getItem('whirl')}catch{}};
function dress(p){
  steps.forEach((s,i)=>s.classList.toggle('on',p>=when[i][0]&&p<when[i][1]));const f=ease(span(p,.775,.835));cv.style.opacity=1-ease(span(p,.80,.85));eve.style.opacity=f;day.style.opacity=ease(span(p,.885,.965));
  const tone=p<.27?'seed':p<.60?'dance':p<.92?'night':'day';if(box.dataset.tone!==tone){box.dataset.tone=tone;const r=box.getBoundingClientRect();if(r.top<innerHeight*.5&&r.bottom>innerHeight*.5)document.body.dataset.tone=tone}box.classList.toggle('lit',p>.79);
}
function show(p,dt){if(p<.86)draw(p,dt);dress(p);way.style.setProperty('--y',(time/LONG).toFixed(4))}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000||0);last=now;time=Math.min(LONG,time+dt);show(course(time),dt);
  if(time>=LONG)finish();else run=on?requestAnimationFrame(frame):0;
}
const wake=()=>{if(!run&&on&&box.dataset.at==='run'){last=performance.now();run=requestAnimationFrame(frame)}};
function finish(){cancelAnimationFrame(run);run=0;time=LONG;box.dataset.at='end';dress(1);try{sessionStorage.setItem('whirl','1')}catch{}}
function start(){time=0;idle=0;box.dataset.at='run';show(0,0);wake()}
box.classList.add('live');if(seen())dress(1);else{box.dataset.at='wait';box.dataset.tone='seed';show(0,0)}
way.addEventListener('click',()=>{if(box.dataset.at==='end'){box.scrollIntoView({behavior:'smooth'});start()}else finish()});
/* it begins when most of it is in sight, waits while it is not, and is over for whoever has scrolled past */
new IntersectionObserver(([e])=>{const r=e.intersectionRatio,at=box.dataset.at;on=r>=.5;
  if(r>0)box.querySelectorAll('img[loading]').forEach(i=>i.loading='eager');
  if(on&&at==='wait')box.dataset.at='run';if(on)wake();
  if(at==='run'&&r<.04)finish();
},{threshold:[0,.04,.5,.75]}).observe(box);
addEventListener('resize',()=>{if(box.dataset.at!=='end')show(course(time),0)});
Object.assign(WHIRL,{go(x){cancelAnimationFrame(run);run=1;x=clamp(x);last=performance.now();draw(x,0);dress(x)},at:()=>course(time),N,NB});
})();
