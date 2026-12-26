'use strict';
/* two scenes that move with the page: from the Black Sea to the plot, and from 1,277 plots to one.
   P runs from 0 to the number of texts; text i belongs to P between i and i+1. Nothing holds the scroll back: the picture only follows it. */
{
const SM=(v,a,b)=>ease(v,a,b),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,tall=()=>innerHeight>innerWidth;
if(still)document.documentElement.classList.add('calm');
class Scene{
  constructor(id,draw,pace){
    this.s=$('#'+id); this.st=$('.stage',this.s); this.c=$('canvas',this.s); this.x=this.c.getContext('2d'); this.caps=$$('.cap',this.s); this.way=$('.way',this.s); this.draw=draw; this.pace=pace; this.p=null; this.on=false; this.raf=0;
    new ResizeObserver(()=>this.size()).observe(this.c); new IntersectionObserver(([e])=>{this.on=e.isIntersecting;if(this.on)this.run()},{rootMargin:'20% 0px'}).observe(this.s);
    addEventListener('scroll',()=>this.on&&this.run(),{passive:true}); heard.push(()=>this.run()); document.fonts?.ready.then(()=>this.run());
  }
  size(){const k=Math.min(2,devicePixelRatio||1),r=this.c.getBoundingClientRect();this.w=r.width;this.h=r.height;if(!this.w)return;this.c.width=Math.round(r.width*k);this.c.height=Math.round(r.height*k);this.k=k;this.run()}
  /* how far the page has come: a little before 0 while the scene is still moving up */
  want(){const r=this.s.getBoundingClientRect(),n=this.caps.length; return still?n:clamp(-r.top/(r.height-innerHeight),-.25,1)*n}
  run(){if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
  frame(t){
    this.raf=0; if(!this.w)return; const v=this.want(); const dt=Math.min(.5,(t-(this.t0||t-16))/1000); this.t0=this.on?t:0; this.p=this.p===null||still||Math.abs(v-this.p)>1.6?v:this.p+(v-this.p)*(1-Math.exp(-dt*10));
    const x=this.x; x.setTransform(this.k,0,0,this.k,0,0); x.globalAlpha=1; this.draw(x,this.w,this.h,this.p,t/1000);
    if(!still){this.caps.forEach((c,i)=>{const[a,b]=this.pace[i],o=i===this.caps.length-1?SM(this.p,a,a+.14):SM(this.p,a,a+.14)*(1-SM(this.p,b-.1,b)); c.style.opacity=o; c.style.visibility=o<.01?'hidden':'visible'; c.style.translate=`0 ${(1-SM(this.p,a,a+.2))*18}px`}); this.way.style.scale=`1 ${clamp(this.p/this.caps.length)}`}
    if(this.on&&!still)this.run();
  }
}
const say=(k)=>T[k][lang],font=(s,w=480)=>`${w} ${s}px Archivo,"Inter Cyrillic","Noto Sans Georgian",sans-serif`;
function label(x,t,px,py,s,a,al='left',col='255,251,246'){if(a<.01)return;x.font=font(s);const m=x.measureText(t).width,W=innerWidth,g=W<760?12:18; if(px>-m&&px<W+m)px=al==='center'?clamp(px,m/2+g,W-m/2-g):al==='right'?Math.max(px,m+g):Math.min(px,W-m-g); x.textAlign=al;x.textBaseline='middle';x.shadowColor='rgba(27,17,22,.9)';x.shadowBlur=9;x.fillStyle=`rgba(${col},${a})`;x.fillText(t,px,py);x.fillText(t,px,py);x.shadowBlur=0}
const pairs=q=>{const r=[];for(let i=0;i<q.length;i+=2)r.push([q[i],q[i+1]]);return r};

/* ---- the map */
const AIR=[[285,.2,.95],[293,-.16,1.1],[301,.12,.8],[309,-.1,1],[318,.16,.9],[331,-.2,.85],[352,.14,.7],[62,-.18,.95],[88,.2,.8],[168,.16,.85],[204,-.2,.9]].map(([b,c,l],i)=>({b:b*Math.PI/180,c,l,o:i*.37%1}));        /* directions of arrival, not a timetable: compass, bend, length */
const G={coast:pairs(GEO.coast),rivers:GEO.rivers.map(pairs),road:pairs(GEO.road),rail:pairs(GEO.rail),near:GEO.near.map(pairs),nearRail:pairs(GEO.nearRail),plot:pairs(GEO.plot),term:pairs(GEO.term)},A=GEO.at,[PX,PY]=A.port,ground=new Image(); ground.src=root+'night.avif'; ground.onerror=()=>{ground.onerror=null;ground.src=root+'night.jpg'};
const run=q=>{const l=[0];for(let i=1;i<q.length;i++)l.push(l[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));return l},LR=run(G.road),LL=run(G.rail),LN=run(G.nearRail);
const upto=(q,l,e)=>{e*=l.at(-1);const r=[];for(let i=0;i<q.length;i++){if(l[i]<=e)r.push(q[i]);else{const k=(e-l[i-1])/(l[i]-l[i-1]);r.push([mix(q[i-1][0],q[i][0],k),mix(q[i-1][1],q[i][1],k)]);break}}return r};
/* views: middle and the metres that must fit into the free part of the picture */
const VIEW=[[PX+2000,PY-4000,46000,34000],[(PX+4000)/2,PY/2+3500,-PX+20000,48000],[-900,-470,2350,1150],[-60,-190,2750,1250]];
function camera(w,h,P){
  const b=tall()&&!still?[.05*w,.95*w,.13*h,.53*h]:still?[.06*w,.94*w,.1*h,.9*h]:[.37*w,.965*w,.13*h,.87*h],S=v=>Math.min((b[1]-b[0])/v[2],(b[3]-b[2])/v[3]);
  const T_=[[.74,1.16],[1.76,2.22],[2.78,3.12]]; let i=0; while(i<2&&P>=T_[i+1][0])i++;
  const u=VIEW[i],v=VIEW[i+1],k=SM(P,...T_[i]),s0=S(u),s1=S(v),s=Math.exp(mix(Math.log(s0),Math.log(s1),k)),f=(1/s-1/s1)/(1/s0-1/s1),cx=v[0]+(u[0]-v[0])*f,cy=v[1]+(u[1]-v[1])*f,mx=(b[0]+b[1])/2,my=(b[2]+b[3])/2;
  return{s,to:([x,y])=>[mx+(x-cx)*s,my-(y-cy)*s],across:w/s}
}
function path(x,q,to){x.beginPath();q.forEach((p,i)=>{const[a,b]=to(p);i?x.lineTo(a,b):x.moveTo(a,b)})}
function ties(x,q,to,gap,half){                                             /* the little cross lines of a railway */
  let rest=gap/2; x.beginPath();
  for(let i=1;i<q.length;i++){const a=to(q[i-1]),b=to(q[i]),d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!d)continue;const u=(b[0]-a[0])/d,v=(b[1]-a[1])/d;let s=rest;for(;s<d;s+=gap){const m=a[0]+u*s,n=a[1]+v*s;x.moveTo(m+v*half,n-u*half);x.lineTo(m-v*half,n+u*half)}rest=s-d}
  x.stroke();
}
const km=$('#location .cap[data-i="1"] .num');
function map(x,w,h,P,t){
  const c=camera(w,h,P),to=c.to,z=clamp(w/1440,.62,1.25),far=1-SM(-c.across,-60000,-16000),near=SM(-c.across,-24000,-9000);
  x.fillStyle='#0d1319'; x.fillRect(0,0,w,h); x.lineJoin=x.lineCap='round';
  if(c.across>9000||still){                                                 /* sea, coast, rivers */
    path(x,G.coast,to); for(let i=0;i<22;i++){x.lineWidth=(190*(1-i/22)**1.6+3)*z;x.strokeStyle='rgba(96,164,190,.021)';x.stroke()}
    const e=to([500000,G.coast.at(-1)[1]-90000]),f=to([500000,G.coast[0][1]+90000]),g=to([G.coast[0][0],G.coast[0][1]+90000]),l=to([G.coast.at(-1)[0],G.coast.at(-1)[1]-90000]); x.lineTo(...l);x.lineTo(...e);x.lineTo(...f);x.lineTo(...g);x.closePath();x.fillStyle='#2b1a20';x.fill();
    path(x,G.coast,to);x.lineWidth=2*z;x.strokeStyle='rgba(222,206,196,.62)';x.stroke();
    x.lineWidth=1.6*z;x.strokeStyle=`rgba(120,170,196,${.38*far})`;if(far>.01)G.rivers.forEach(q=>{path(x,q,to);x.stroke()});
  }else{x.fillStyle='#2b1a20';x.fillRect(0,0,w,h)}
  if(near>.01&&ground.complete&&ground.naturalWidth){const[x0,x1,y0,H]=GEO.map,[a,b]=to([x0,y0+H]);x.globalAlpha=near;x.drawImage(ground,a,b,(x1-x0)*c.s,H*c.s);x.globalAlpha=1}
  /* road and railway from the port */
  const go=SM(P,1.06,1.62),gl=SM(P,1.12,1.68); km.textContent=Math.round(107*(still?1:go));
  if(far>.01&&go>0){
    x.globalAlpha=far; const r=upto(G.rail,LL,gl); if(r.length>1){x.strokeStyle='#d6cec8';path(x,r,to);x.lineWidth=2.2*z;x.stroke();x.lineWidth=1.8*z;ties(x,r,to,12*z,4.2*z)}
    path(x,upto(G.road,LR,go),to);x.lineWidth=5.5*z;x.strokeStyle='#e8b878';x.stroke();x.globalAlpha=1;
  }
  /* the port */
  const a=SM(P,-.12,.1)*far; if(a>.01){const[px,py]=to(A.port);for(const v of[0,.5]){const q=still?.4+v/2:(t*.45+v)%1;x.beginPath();x.arc(px,py,(12+q*74)*z,0,TAU);x.lineWidth=2*z;x.strokeStyle=`rgba(150,214,232,${.7*(1-q)*a})`;x.stroke()}x.beginPath();x.arc(px,py,10*z,0,TAU);x.fillStyle=`rgba(196,234,244,${a})`;x.fill();
    const s=Math.max(17,22*z),left=tall();label(x,say('l_port'),px+(left?4:-20)*z,py+(left?38:0)*z,s,a,left?'left':'right')}
  const o=far*SM(P,.9,1.2),m=Math.max(12,14*z),lb=(k,p,dx,dy,al,g=.62)=>{const[q,r]=to(p);label(x,say(k),q+dx*z,r+dy*z,m,o*g,al)}; if(o>.01){lb('l_zug',A.zugdidi,0,-22,'center');lb('l_poti',A.poti,14,0,'left');lb('l_kut',A.kutaisi,12,0,'left');if(!tall())lb('l_sea',A.sea,-20,60,'center',.5)}
  /* near the plot: airport, railway, highway, and the plot */
  const T1=SM(P,1.52,1.66),n2=SM(P,2.06,2.3),L=v=>SM(P,...v);
  if(near>.01){
    const rl=L([2.92,3.3]),rd=L([3.02,3.42]); x.globalAlpha=near;
    if(rl>0){x.strokeStyle='#d6cec8';const r=upto(G.nearRail,LN,rl);path(x,r,to);x.lineWidth=2.4*z;x.stroke();x.lineWidth=2*z;ties(x,r,to,12*z,4.6*z)}
    if(rd>0){x.save();x.beginPath();x.rect(0,0,w*rd,h);x.clip();x.strokeStyle='#e8b878';x.lineWidth=Math.max(5*z,17*c.s);G.near.forEach(q=>{path(x,q,to);x.stroke()});x.restore()}
    path(x,G.term,to);x.closePath();x.fillStyle='#fffbf6';x.fill(); x.globalAlpha=1;
    const[tx,ty]=to(A.terminal),ph_=still?0:n2*(1-L([2.74,2.96]));
    if(ph_>.01){const R=Math.hypot(w,h)*.62;for(const f of AIR){const ex=tx+Math.sin(f.b)*R*f.l,ey=ty-Math.cos(f.b)*R*f.l,qx=(tx+ex)/2+(ey-ty)*f.c,qy=(ty+ey)/2-(ex-tx)*f.c,B=u=>[(1-u)*(1-u)*ex+2*u*(1-u)*qx+u*u*tx,(1-u)*(1-u)*ey+2*u*(1-u)*qy+u*u*ty];
      const g=x.createRadialGradient(tx,ty,0,tx,ty,R*.8);g.addColorStop(0,`rgba(255,251,246,${.42*ph_})`);g.addColorStop(1,'rgba(255,251,246,0)');x.beginPath();x.moveTo(ex,ey);x.quadraticCurveTo(qx,qy,tx,ty);x.lineWidth=1.2*z;x.strokeStyle=g;x.stroke();
      for(let i=0;i<3;i++){const u=(t*.085+f.o+i/3)%1,[a,b]=B(u),e=(3.4+1.6*u)*z;x.fillStyle=`rgba(255,251,246,${ph_*Math.min(1,u*2.4)*Math.min(1,(1-u)*14)})`;x.fillRect(a-e,b-e,2*e,2*e)}}}
    label(x,say('l_air'),tx,ty+30*z,Math.max(16,21*z),n2,'center');
    const g=L([3.18,3.4]),q=Math.max(14,17*z); let p=to(A.station); x.beginPath();x.arc(p[0],p[1],6*z*g,0,TAU);x.fillStyle='#fffbf6';x.fill();label(x,say('l_sta'),p[0]+(tall()?14*z:0),p[1]+(tall()?-40:26)*z,q,g,tall()?'right':'center');
    p=to([-900,120]);label(x,say('l_rail'),p[0],p[1]-22*z,q,g*.85,'center'); p=to([-520,-300]);label(x,say('l_road'),p[0]+20*z,p[1]+30*z,q,g*.85,'left');
  }
  if(!tall()&&!still&&near>.01){const q=x.createLinearGradient(0,0,w*.4,0);q.addColorStop(0,'rgba(43,26,32,1)');q.addColorStop(.62,'rgba(43,26,32,.9)');q.addColorStop(1,'rgba(43,26,32,0)');x.globalAlpha=near;x.fillStyle=q;x.fillRect(0,0,w*.4,h);x.globalAlpha=1}      /* room for the words */
  const o2=L([3.3,3.5]),dot=Math.max(T1*(1-SM(P,2.9,3.1)),0);
  if(dot>.01&&far>.01){const[q,r]=to([0,0]);const e=11*z*dot;x.fillStyle='#c42c48';x.strokeStyle='#fffbf6';x.lineWidth=2*z;x.fillRect(q-e,r-e,2*e,2*e);x.strokeRect(q-e,r-e,2*e,2*e);label(x,say('l_air'),q,r+34*z,Math.max(16,21*z),T1*far*(1-n2),tall()?'right':'center')}
  if(o2>0){const k=1+.5*(1-o2),q=G.plot.map(([a,b])=>to([a*k,b*k]));x.beginPath();q.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.globalAlpha=o2;x.fillStyle='#c42c48';x.fill();x.lineWidth=2.4*z;x.strokeStyle='#fffbf6';x.stroke();x.globalAlpha=1;
    const[cx,cy]=to([10,0]);if(!still)for(const v of[0,.5]){const u=(t*.45+v)%1;x.beginPath();x.arc(cx,cy,(40+u*110)*z,0,TAU);x.lineWidth=2*z;x.strokeStyle=`rgba(255,214,200,${.6*(1-u)*o2})`;x.stroke()}
    const r=to(tall()?[110,-150]:[-150,60]);label(x,say('l_plot'),r[0]-6*z,r[1]+(tall()?6:0),Math.max(18,24*z),o2,tall()?'left':'right')}
}

/* ---- 1,277 plots, 27, 8, 1. The squares stand for the plots, their place means nothing: the outlines of other people's plots are not ours to show */
const N=1277,rnd=(s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296))(29),off=Float32Array.from({length:N},rnd),num=$$('#one .num'),top_=new Image(); let grid=null,asked=false;
function lay(w,h){
  if(grid&&grid.w===w&&grid.h===h)return grid; const b=still?[.04*w,(w>700?.47:.96)*w,.06*h,.94*h]:tall()?[.05*w,.95*w,.1*h,.56*h]:[.385*w,.965*w,.07*h,.93*h],bw=b[1]-b[0],bh=b[3]-b[2]; let c=Math.floor(Math.sqrt(N*bw/bh)),s=0,B=0;
  for(let k=Math.max(8,c-8);k<c+9;k++){const q=Math.min(bw/k,bh/Math.ceil(N/k));if(q>s){s=q;B=k}} const R=Math.ceil(N/B),x0=b[0]+(bw-B*s)/2+(tall()||still?0:(bw-B*s)/2),y0=b[2]+(bh-R*s)/2,at=i=>[x0+(i%B+.5)*s,y0+(Math.floor(i/B)+.5)*s];
  const r=(v=>()=>(v=v*16807%2147483647)/2147483647)(77),pick=[]; for(let q=0;q<9000&&pick.length<27;q++){const i=Math.floor(r()*N),[a,d]=[i%B,Math.floor(i/B)];if(a<1||a>B-2||d<1||d>R-3)continue;if(pick.every(j=>Math.hypot(j%B-a,Math.floor(j/B)-d)>Math.sqrt(N/27)*.62))pick.push(i)}
  const mid=[(B-1)*.56,(R-1)*.42]; pick.sort((i,j)=>Math.hypot(i%B-mid[0],Math.floor(i/B)-mid[1])-Math.hypot(j%B-mid[0],Math.floor(j/B)-mid[1])); const one=pick[0],rest=pick.slice(1); const seven=rest.filter((_,i)=>i%4===1).slice(0,7),kind=new Uint8Array(N); rest.forEach(i=>kind[i]=1); seven.forEach(i=>kind[i]=2); kind[one]=3;
  return grid={w,h,B,R,s,at,kind,one,x0,y0}
}
const rgb=(a,b,k)=>`rgb(${a.map((v,i)=>Math.round(mix(v,b[i],k)))})`,GREY=[150,124,128],GOLD=[232,184,120],RED=[196,44,72],nice=v=>lang==='ru'?String(v).replace(/(\d)(\d{3})$/,'$1 $2'):v.toLocaleString('en');
function count(x,w,h,P,t){
  if(!asked&&(P>-.24||still)){asked=true;top_.src=url('top','day',small()?1600:2720);top_.onerror=()=>{top_.onerror=null;top_.src=root+'pics/top-day-1600.jpg'}}
  const wide=still&&w>700; if(still)P=3.45; const g=lay(w,h),s=g.s,open=SM(P,3.62,4.22); x.fillStyle='#1b1116';x.fillRect(0,0,w,h);
  const f1=v=>SM(P,.86+v*.5,1.02+v*.5),gold=SM(P,.95,1.25),f2=v=>SM(P,1.84+v*.26,1.96+v*.26),f3=v=>SM(P,2.8+v*.24,2.92+v*.24),red=SM(P,3.02,3.2);
  if(open<1)for(let i=0;i<N;i++){
    const v=off[i],a=still?1:SM(P,-.24+((i%g.B)/g.B*.5+Math.floor(i/g.B)/g.R*.5)*.26+v*.1,-.16+((i%g.B)/g.B*.5+Math.floor(i/g.B)/g.R*.5)*.26+v*.1); if(a<.01)continue; const[cx,cy]=g.at(i),k=g.kind[i]; let o,c,r=s*.37;
    if(k===0){o=mix(.92,.13,f1(v));c=rgb(GREY,GREY,0)}else{c=rgb(GREY,GOLD,gold);r+=s*.09*gold;o=.95;if(k===1)o=mix(.95,.2,f2(v));if(k===2)o=mix(.95,.2,f3(v));if(k===3){c=rgb(gold<1?[+mix(150,232,gold),+mix(124,184,gold),+mix(128,120,gold)]:GOLD,RED,red);r+=s*.22*red}}
    x.globalAlpha=o*a;x.fillStyle=c;x.fillRect(cx-r,cy-r,2*r,2*r);
  }
  x.globalAlpha=1; const[ox,oy]=g.at(g.one),r1=s*.7;
  if(red>0&&open<1){x.lineWidth=2.2;x.strokeStyle=`rgba(255,251,246,${red})`;x.strokeRect(ox-r1,oy-r1,2*r1,2*r1);if(!still)for(const v of[0,.5]){const u=(t*.45+v)%1;x.beginPath();x.arc(ox,oy,r1+u*s*3.6,0,TAU);x.strokeStyle=`rgba(255,214,200,${.65*(1-u)*red*(1-SM(P,3.6,3.7))})`;x.stroke()}}
  if(open>0||still){                                                        /* the one square opens: the place from above, then its outline is drawn */
    const up=tall()&&!still,S1=up?w/356:Math.max(w/540,h/303.75),fy=up?.1*h:0,fh=up?303.75*S1:h,o=still?+wide:open; if(o>0){
    const X=wide?w*.5:mix(ox-r1,0,o),Y=wide?0:mix(oy-r1,fy,o),Wd=wide?w*.5:mix(2*r1,w,o),Hd=wide?h:mix(2*r1,fh,o),k=Math.max(Wd/540,Hd/303.75),mx=X+Wd/2,my=Y+Hd/2,pt=([a,b])=>[mx+(a-14)*k,my-(b-4)*k];
    x.save();x.beginPath();x.rect(X,Y,Wd,Hd);x.clip(); if(top_.complete&&top_.naturalWidth)x.drawImage(top_,mx-270*k,my-151.875*k,540*k,303.75*k);else{x.fillStyle='#31402a';x.fillRect(X,Y,Wd,Hd)}
    const d=wide?1:SM(P,4.14,4.44),l=wide?1:SM(P,4.12,4.52); if(d>0){x.beginPath();x.rect(X,Y,Wd,Hd);G.plot.forEach((p,i)=>{const q=pt(p);i?x.lineTo(...q):x.moveTo(...q)});x.closePath();x.fillStyle=`rgba(20,12,14,${.6*d})`;x.fill('evenodd')}
    if(up){const q=x.createLinearGradient(0,Y+Hd*.8,0,Y+Hd);q.addColorStop(0,'rgba(27,17,22,0)');q.addColorStop(1,'rgba(27,17,22,1)');x.globalAlpha=o;x.fillStyle=q;x.fillRect(X,Y+Hd*.8,Wd,Hd*.2+1);const q2=x.createLinearGradient(0,Y,0,Y+Hd*.18);q2.addColorStop(0,'rgba(27,17,22,1)');q2.addColorStop(1,'rgba(27,17,22,0)');x.fillStyle=q2;x.fillRect(X,Y,Wd,Hd*.18);x.globalAlpha=1}
    if(l>0){const q=[...G.plot,G.plot[0]].map(pt);let len=0;q.forEach((p,i)=>{if(i)len+=Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1])});x.beginPath();q.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.setLineDash([len*l,len]);x.lineWidth=up?2.4:3.4;x.lineJoin='miter';x.strokeStyle='#fffbf6';x.stroke();x.setLineDash([])}
    x.restore(); if(o<1){x.lineWidth=2.2;x.strokeStyle=`rgba(255,251,246,${1-o})`;x.strokeRect(X,Y,Wd,Hd)}}
  }
  if(still){num[0].textContent=nice(1277);num[1].textContent=27;num[2].textContent=8;num[3].textContent=1;return}
  num[0].textContent=nice(Math.max(1,Math.round(P<.6?1277*SM(P,-.24,.12):1277))); num[1].textContent=nice(Math.round(27*Math.pow(1277/27,1-SM(P,.96,1.42)))); num[2].textContent=Math.round(mix(27,8,SM(P,1.94,2.16))); num[3].textContent=Math.round(mix(8,1,SM(P,2.9,3.12)));
}
const M_=new Scene('location',map,[[-.1,.84],[1.04,1.84],[2.1,2.84],[3.1,9]]);
const C_=new Scene('one',count,[[-.16,.88],[.96,1.86],[1.94,2.82],[2.9,3.68],[4.2,9]]);
ground.addEventListener('load',()=>M_.run()); top_.addEventListener('load',()=>C_.run());
}
