// The line drawing: hidden-line geometry cut at a movable height, poché, plan symbols, grid and dimensions.
import * as THREE from 'three';
import {LineSegments2} from '../vendor/lines/LineSegments2.js';
import {LineSegmentsGeometry} from '../vendor/lines/LineSegmentsGeometry.js';
import {LineMaterial} from '../vendor/lines/LineMaterial.js';
import {t, m2, num} from './lang.js';
import {ROOMS} from './views.js';
const INK=new THREE.Color('#24272c'), BONE=new THREE.Color('#eee4dc'), PAPER=new THREE.Color('#eff0ed'), NIGHT=new THREE.Color('#14171a'), WINE=new THREE.Color('#a4562a'), INFILL=new THREE.Color('#9a9b9c');
const SHORT={parents:['Родители','Parents','მშობლები'],kitchen:['Кухня','Kitchen','სამზარეულო'],bedroom1:['Западная','West','დასავლეთის'],bedroom2:['Средняя','Middle','შუა'],main:['Главная','Main','მთავარი']};      // for phones
const LABEL={hall:[.55,3.55],shower:[-.45,1.5],parents:[1.45,6.3],living:[4.75,2.55],kitchen:[9.6,4.35],utility:[7.2,1.5],pantry:[10.25,1.3],landing:[5.2,2.02],bath:[-.2,1.75],bedroom1:[.2,3.72],bedroom2:[5.2,3.72],main:[9.9,3.72],dressing:[9.35,.82],ensuite:[11.2,2.0]};
const segs=(pts)=>{const g=new LineSegmentsGeometry(); g.setPositions(pts); return g;};
const shape=(poly)=>new THREE.Shape(poly.map(([x,y])=>new THREE.Vector2(x,-y)));
const flat=(polys,mat,y,order)=>{const g=new THREE.ShapeGeometry(polys.map(shape)); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,mat); m.position.y=y; m.renderOrder=order; return m;};
const rect=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]];
export class Drawing {
  constructor(J) {
    this.J=J; this.scene=new THREE.Scene(); this.scene.background=PAPER.clone(); this.lines=[]; this.labels=[];
    this.floors=[new THREE.Group(),new THREE.Group()]; this.site=new THREE.Group(); this.scene.add(...this.floors,this.site);
    this.planes=[new THREE.Plane(new THREE.Vector3(0,-1,0),1.2),new THREE.Plane(new THREE.Vector3(0,-1,0),J.ff+1.2)];
    this.occ=[0,1].map(i=>new THREE.MeshBasicMaterial({color:PAPER,side:THREE.DoubleSide,clippingPlanes:[this.planes[i]],polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2,toneMapped:false}));
    const mk=(w,o,extra={})=>{const m=new LineMaterial({color:INK,linewidth:w,transparent:true,opacity:o,depthWrite:false,toneMapped:false,...extra}); m.userData={o}; this.lines.push(m); return m;};
    const W=[.7,1,1.35], O=[.5,.85,1];
    for (const key in J.lines) { const [f,w]=key.split('-').map(Number), a=J.lines[key], p=new Float32Array(a.length);
      for (let i=0;i<a.length;i+=3) {p[i]=a[i]/1000;p[i+1]=a[i+2]/1000;p[i+2]=-a[i+1]/1000;}
      const o=new LineSegments2(segs(p),mk(W[w],O[w],{clippingPlanes:[this.planes[Math.min(f,1)]]})); o.renderOrder=5; o.frustumCulled=false; if (f>2) {(this.paths??=[]).push(o);this.site.add(o);} else this.floors[Math.min(f,1)].add(o); }
    // things that live on the cutting plane
    this.fill={wall:new THREE.MeshBasicMaterial({color:INFILL,transparent:true,toneMapped:false,side:2}),col:new THREE.MeshBasicMaterial({color:INK,transparent:true,toneMapped:false,side:2}),paper:new THREE.MeshBasicMaterial({color:PAPER,toneMapped:false,side:2})};
    const heavy=mk(1.7,1), thin=mk(.9,.9), leaf=mk(2,1), dash=mk(.9,.75,{dashed:true,dashSize:.16,gapSize:.1});
    this.cutG=[0,1].map(f=>{ const g=new THREE.Group(), S={cut:[],leaf:[],thin:[],dash:[]}, caps=[], add=(b,p,q)=>S[b].push(p[0],0,p[1],q[0],0,q[1]);
      for (const [k,...p] of J.sym[f]) {
        if (k==='cut') add('cut',p[0],p[1]); else if (k==='leaf') add('leaf',p[0],p[1]); else if (k==='glass') add('thin',p[0],p[1]);
        else if (k==='tall') { caps.push(p); p.forEach((a,i)=>add('thin',a,p[(i+1)%4])); add('thin',p[0],p[2]); }
        else if (k==='tri') { caps.push(p); p.forEach((a,i)=>add('thin',a,p[(i+1)%3])); }
        else if (k==='beam'||k==='stairhid') add('dash',p[0],p[1]); }
      for (const q of J.polys[f]) q.forEach((a,i)=>add('cut',a,q[(i+1)%4]));
      g.add(flat([...J.walls[f].map(rect),...J.polys[f]],this.fill.wall,.002,6),flat(J.cols[f].map(rect),this.fill.col,.004,7));
      if (caps.length) g.add(flat(caps,this.fill.paper,0,4));
      for (const [k,m] of [['cut',heavy],['leaf',leaf],['thin',thin],['dash',dash]]) if (S[k].length) { const o=new LineSegments2(segs(S[k].map((v,i)=>i%3===1?.006:v)),m); if (k==='dash') o.computeLineDistances(); o.renderOrder=8; o.frustumCulled=false; g.add(o); }
      this.floors[f].add(g); return g; });
    // stair as seen from above on the upper plan, and the direction arrows from the sketches
    { const up=[]; for (const [k,...p] of J.sym[1]) if (k==='stairup') up.push(p[0][0],J.ff,p[0][1],p[1][0],J.ff,p[1][1]);
      const go=(a,b,y)=>{const o=[a,y,.88,b,y,.88],d=Math.sign(a-b)*.22; o.push(b,y,.88,b+d,y,.76,b,y,.88,b+d,y,1.0); return o;}, a0=go(3.0,5.6,1.19), a1=go(7.3,3.2,J.ff+.01);
      this.stairM=thin; this.arrow=leaf; const o=new LineSegments2(segs(up),mk(.9,.9)), u0=new LineSegments2(segs(a0),mk(1.6,1)), u1=new LineSegments2(segs(a1),mk(1.6,1)); this.planOnly=[o,u0,u1]; [o,u0,u1].forEach(q=>{q.renderOrder=9;q.frustumCulled=false;}); u0.material.depthTest=false; this.floors[0].add(u0); this.floors[1].add(o,u1); }
    // grid, dimensions
    this.gridM=mk(.8,.4,{dashed:true,dashSize:.5,gapSize:.12}); this.dimM=mk(.9,.9); this.dimG=[];
    const xs=[-2,2.8,7.6,12.4], ys=[0,6.12,11.42];
    [0,1].forEach(f=>{ const y=f?J.ff:0, G=[], D=[], tick=(x,z)=>D.push(x-.16,y,z+.16,x+.16,y,z-.16), lab=(cls,text,x,z,rot)=>this.labels.push({cls,text,p:new THREE.Vector3(x,y,z),f,rot,plan:true}), fmt=n=>Math.round(n*1000).toLocaleString('en-US').replace(',','\u2009');
      const end=f?12.8:15.4;
      xs.forEach((x,i)=>{G.push(x,y,-2.9,x,y,end);lab('axis','ABCD'[i],x,-3.3);}); ys.forEach((z,i)=>{if(f){G.push(-3.6,y,z,13.6,y,z);lab('axis',i+1+'',-4.05,z);}else{G.push(-9.4,y,z,14.4,y,z);lab('axis',i+1+'',-9.85,z);}});
      const H=(z,t)=>{D.push(t[0]-.3,y,z,t.at(-1)+.3,y,z);t.forEach((x,i)=>{tick(x,z);if(i)lab('dim',fmt(x-t[i-1]),(x+t[i-1])/2,z-.3);});}, V=(x,t)=>{D.push(x,y,t[0]-.3,x,y,t.at(-1)+.3);t.forEach((z,i)=>{tick(x,z);if(i)lab('dim',fmt(z-t[i-1]),x-.3,(z+t[i-1])/2,true);});};
      H(-2.3,[-2,12.4]);H(-1.35,[-2,2.8,7.6,12.4]);
      if(f){V(-3.3,[0,6.3,11.8]);V(13.9,[0,11.8]);} else {H(15.05,[-2.6,13.7]);V(-9.25,[-.5,5.4]);V(14.6,[0,9,14.4]);H(6.35,[-8.6,-2.6]);}
      lab('floor',()=>f?t(['Второй этаж +3,20','Upper floor +3.20','მეორე სართული +3,20']):t(['Первый этаж ±0','Ground floor ±0','პირველი სართული ±0']),5.2,f?13.6:16.2); this.labels.at(-1).small=()=>`${m2(J.net[f])} ${t(['внутри','inside','შიგნით'])}`;
      if (f) { // north arrow, in the clear corner beside the plan
        const b=J.facing*Math.PI/180, n=[Math.sin(b),Math.cos(b)], X=-2.9, Z=-2.1, R=.62, at=(k,s)=>[X+n[0]*k-n[1]*s,y,Z+n[1]*k+n[0]*s];
        for(let i=0;i<40;i++) D.push(X+R*Math.cos(i*Math.PI/20),y,Z+R*Math.sin(i*Math.PI/20),X+R*Math.cos((i+1)*Math.PI/20),y,Z+R*Math.sin((i+1)*Math.PI/20));
        D.push(...at(-R,0),...at(R,0),...at(R,0),...at(-.1,.26),...at(R,0),...at(-.1,-.26),...at(-.1,.26),...at(-.1,-.26)); lab('dim','N',X+n[0]*1.05,Z+n[1]*1.05); }
      const g=new LineSegments2(segs(G),this.gridM), d=new LineSegments2(segs(D),this.dimM); g.computeLineDistances(); g.renderOrder=2; d.renderOrder=3; g.frustumCulled=d.frustumCulled=false; this.floors[f].add(g,d); this.dimG.push(g,d); });
    // rooms: names and hover fields
    this.hl=new THREE.MeshBasicMaterial({color:WINE,transparent:true,opacity:0,depthTest:false,toneMapped:false,side:2}); this.rooms={};
    for (const r of J.rooms) { const y=r.floor?J.ff:0, m=flat([r.poly],this.hl,y+.02,4.5); m.visible=false; this.floors[r.floor].add(m); this.rooms[r.id]=m; const [x,z]=LABEL[r.id]; this.labels.push({cls:'room',text:()=>t(innerWidth<700&&SHORT[r.id]||(r.id==='ensuite'?['Ванная','Main bath','აბაზანა']:ROOMS[r.id])),area:r.area,small:()=>m2(r.area),p:new THREE.Vector3(x,y+.1,z),f:r.floor}); }
    { const m=flat([J.terrace],this.hl,J.terr+.02,4.5); m.visible=false; this.floors[0].add(m); this.rooms.terrace=m; this.labels.push({cls:'room',text:()=>t(['Терраса','Terrace','ტერასა']),small:()=>m2(J.M.terrace,0),p:new THREE.Vector3(5.4,J.terr,13.75),f:0}); const u=J.outside.find(o=>o.id==='upper'), k=flat([u.poly],this.hl,J.ff+.02,4.5); k.visible=false; this.floors[1].add(k); this.rooms.upper=k; this.labels.push({cls:'room',text:()=>t(['Верхняя терраса','Upper terrace','ზედა ტერასა']),small:()=>m2(J.M.upper,0),p:new THREE.Vector3(5.2,J.ff+.1,10.3),f:1},{cls:'room',text:()=>t(innerWidth<700?['Навес','Carport','ფარდული']:['Навес на две машины','Carport for two','ფარდული ორ მანქანაზე']),small:()=>m2(J.M.carport,0),p:new THREE.Vector3(innerWidth<700?-5.6:-4.55,.1,4.45),f:0},{cls:'room',text:()=>t(['Хозблок','Store','სათავსო']),small:()=>m2(J.M.store),p:new THREE.Vector3(-5.6,.1,-1.38),f:0}); }
    const el=document.getElementById('labels'); for (const l of this.labels) { l.el=document.createElement('span'); l.el.className=l.cls; l.el.style.opacity=0; el.append(l.el); } this.relabel();
  }
  relabel() { const v=x=>typeof x==='function'?x():x; for (const l of this.labels) { l.el.textContent=v(l.text); if (l.small) { const s=document.createElement('small'); s.textContent=v(l.small); l.el.append(s); } } }
  addSitePlan(G,area) { const mk=(w,o,c=INK,x={})=>{const m=new LineMaterial({color:c,linewidth:w,transparent:true,opacity:0,depthWrite:false,depthTest:false,toneMapped:false,...x}); m.userData={k:o}; return m;}, y=-.2, P=[],D=[],H=[],N=[], line=(o,a,b)=>o.push(a[0],y,a[1],b[0],y,b[1]), pl=G.plot;
    pl.forEach((a,i)=>line(P,a,pl[(i+1)%pl.length])); for (const [x,z,w,l,t] of G.hood) { const c=Math.cos(t*Math.PI/180)*.42,s=Math.sin(t*Math.PI/180)*.42,q=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([a,b])=>[x+a*c-b*s,z+a*s+b*c]); q.forEach((a,i)=>line(H,a,q[(i+1)%4])); line(H,q[0],q[2]); line(H,q[1],q[3]); }
    for (const s of [-1.9,1.9]) G.lane.forEach((a,i)=>{const b=G.lane[i+1]; if(!b)return; const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/d*s,(b[0]-a[0])/d*s]; line(H,[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]]);});
    const lab=(cls,text,x,z)=>{const l={cls,text,p:new THREE.Vector3(x,y,z),f:0,site:true,el:document.createElement('span')}; l.el.className=cls+' onsite'; l.el.style.opacity=0; document.getElementById('labels').append(l.el); this.labels.push(l);};
    // free space from the building to the boundary, straight out on each side
    for (const [p,d,at] of [[[-8.45,-2.1],[-1,0],[-10.5,-.9]],[[12.4,3.2],[1,0]],[[5.2,0],[0,-1]],[[5.2,14.4],[0,1]]]) { let q0=1e9; pl.forEach((a,i)=>{const b=pl[(i+1)%pl.length],e=[b[0]-a[0],b[1]-a[1]],q=d[0]*e[1]-d[1]*e[0]; if(Math.abs(q)<1e-9)return; const w=[a[0]-p[0],a[1]-p[1]],u=(w[0]*e[1]-w[1]*e[0])/q,v=(w[0]*d[1]-w[1]*d[0])/q; if(u>0&&v>=0&&v<=1)q0=Math.min(q0,u);}); const e=[p[0]+d[0]*q0,p[1]+d[1]*q0]; line(D,p,e); for(const c of [p,e])line(D,[c[0]-.35,c[1]+.35],[c[0]+.35,c[1]-.35]); lab('dim',()=>`${t(['около','about','დაახლ.'])} ${q0<9?num(q0):Math.round(q0)} ${t(['м','m','მ'])}`,...(at||[(p[0]+e[0])/2+(d[0]?0:2.9),(p[1]+e[1])/2-(d[0]?.9:0)])); }
    { const b=this.J.facing*Math.PI/180,n=[Math.sin(b),Math.cos(b)],X=24.5,Z=-9,R=2,at=(k,s)=>[X+n[0]*k-n[1]*s,Z+n[1]*k+n[0]*s]; for(let i=0;i<40;i++) line(N,[X+R*Math.cos(i*Math.PI/20),Z+R*Math.sin(i*Math.PI/20)],[X+R*Math.cos((i+1)*Math.PI/20),Z+R*Math.sin((i+1)*Math.PI/20)]); line(N,at(-R,0),at(R,0)); line(N,at(R,0),at(-.3,.75)); line(N,at(R,0),at(-.3,-.75)); line(N,at(-.3,.75),at(-.3,-.75)); lab('dim','N',X+n[0]*3,Z+n[1]*3); }
    { const q=(a,o=N)=>a.forEach((p,i)=>line(o,p,a[(i+1)%a.length])); G.beds.forEach(b=>q(b)); q(G.deck); G.slabs.concat(G.boxes).forEach(b=>q(rect([...b[0],...b[1]]))); const [a,b,c,d,n]=G.steps; for (let i=0;i<n;i++) line(N,[a,b+(d-b)*i/(n-1)],[c,b+(d-b)*i/(n-1)]); q(rect(this.J.sauna.body),D); const L=G.leisure, ch=(o,p)=>p.forEach((a,i)=>p[i+1]&&line(o,a,p[i+1])), ring=(o,x,z,r,n=32)=>q(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]),o);
      q(L.arbour,D); q(L.table); ring(D,...L.fire); ring(N,L.fire[0],L.fire[1],.5,16); q(L.pocket); ch(D,L.wall); ch(D,L.gate); L.fence.forEach(f=>ch(N,f)); L.seats.forEach(s=>ch(N,s)); q(L.path,H); L.hammocks.forEach(h=>ch(D,h)); ring(H,...L.shade); { const [a,b,c,d,n]=L.stair2; for (let i=0;i<n;i++) line(N,[a,b+(d-b)*i/(n-1)],[c,b+(d-b)*i/(n-1)]); }
      lab('room',()=>t(['Стол','Table','სუფრა']),12.75,29.85); lab('room',()=>t(['Огонь','Fire','ცეცხლი']),19.3,27.75); lab('room',()=>t(['Разворот','Turning','მობრუნება']),4.0,28.0); lab('dim',()=>t(['Ворота','Gate','ჭიშკარი']),2.6,35.9); lab('room',()=>t(['Сауна','Sauna','საუნა']),19.3,21.05); }
    lab('room',()=>`${t(['Участок, около','Plot, about','ნაკვეთი, დაახლ.'])} ${m2(area,0)}`,5.2,21.9); lab('dim',()=>t(['Улица','Lane','ქუჩა']),6.2,42.5); lab('dim',()=>t(['Холм','Hill','ბორცვი']),5,-12.5); lab('dim',()=>t(['Вид на долину','View to the plain','ხედი ველზე']),22,33); this.relabel();
    this.siteG=[[P,mk(2.4,1,WINE)],[H,mk(.9,.55)],[D,mk(.9,.9)],[N,mk(1,.9)]].map(([a,m])=>{const o=new LineSegments2(segs(a),m);o.frustumCulled=false;o.renderOrder=12;o.visible=false;this.site.add(o);return o;}); }
  addSite(strokes) { const m=new LineMaterial({color:INK,linewidth:.7,transparent:true,opacity:.5,depthWrite:false,toneMapped:false}); m.userData={o:.5}; this.lines.push(m); this.siteM=m; const o=new LineSegments2(segs(strokes),m); o.frustumCulled=false; o.renderOrder=5; this.site.add(o); }
  addOccluders(nodes) { for (const f of [0,1]) for (const n of nodes[f]) { const g=new THREE.BufferGeometry(); g.setAttribute('position',n.geometry.attributes.position); g.index=n.geometry.index; const m=new THREE.Mesh(g,this.occ[f]); m.matrixAutoUpdate=false; m.matrix.copy(n.matrixWorld); m.renderOrder=1; m.frustumCulled=false; this.floors[f].add(m); (this.occM??=[]).push(m); } }
  update(s,off) {  // s: cut, off, plan, night, sketch
    this.floors[1].position.copy(off); const n=s.night, k=s.sketch*s.plan, ink=INK.clone().lerp(BONE,n).lerp(WINE,k), pap=PAPER.clone().lerp(NIGHT,n);
    this.scene.background.copy(pap); this.occ.forEach(m=>m.color.copy(pap)); this.fill.paper.color.copy(pap); this.fill.col.color.copy(ink); this.fill.wall.color.copy(INFILL).lerp(ink,k);
    this.fill.col.opacity=1-.55*k; this.fill.wall.opacity=1-.8*k; for (const m of this.lines) { m.color.copy(ink); m.opacity=m.userData.o*(n>.5?.8:1)*(1-.35*k); }
    this.planes[0].constant=s.cut; this.planes[1].constant=this.J.ff+s.cut+off.y; const cutOn=s.cut<2.6&&n<.5; this.cutG.forEach((g,f)=>{g.visible=cutOn;g.position.y=(f?this.J.ff:0)+s.cut;}); this.planOnly.forEach(o=>o.visible=cutOn);
    this.gridM.opacity=.42*Math.max(s.plan,n*.4); this.dimM.opacity=.9*s.plan; this.dimG.forEach((o,i)=>o.visible=i%2?s.plan>.01:s.plan>.01||n>.5); (this.occM||[]).forEach(o=>o.visible=n<.5); this.fill.paper.visible=n<.5;
    this.siteG?.forEach(o=>{o.visible=s.site>.01;o.material.opacity=o.material.userData.k*s.site;});
    this.paths?.forEach(o=>o.visible=s.off<.6); if (this.siteM) this.siteM.opacity=.5*Math.max(0,1-s.off*2.5); this.sk?.forEach(m=>{m.visible=k>.01;m.material.opacity=k;});
  }
  hover(id) { for (const r in this.rooms) this.rooms[r].visible=r===id; this.hl.opacity=id?.16:0; }
  place(cam,w,h,s,off,show) { const v=new THREE.Vector3(); for (const l of this.labels) { const o=l.site?s.site*(1-s.photo):l.plan?s.plan*(1-s.photo)*(l.cls==='floor'?1:1-s.sketch*.0):(show?1-s.photo:0)*(1-s.site)*(1-s.sketch*s.plan); if (o<.02) { if (l.on!==0) {l.el.style.opacity=0;l.on=0;} continue; }
      v.copy(l.p); if (l.f) v.add(off); v.project(cam); const vis=!(show&&w<1000&&l.area<10)&&v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1; l.el.style.opacity=vis?o:0; l.on=1; l.el.style.transform=`translate(${((v.x+1)/2*w).toFixed(1)}px,${((1-v.y)/2*h).toFixed(1)}px) translate(-50%,-50%)${l.rot?' rotate(-90deg)':''}`; } }
}
