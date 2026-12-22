// The line drawing: hidden-line geometry cut at a movable height, poché, plan symbols, grid and dimensions.
import * as THREE from 'three';
import {LineSegments2} from '../vendor/lines/LineSegments2.js';
import {LineSegmentsGeometry} from '../vendor/lines/LineSegmentsGeometry.js';
import {LineMaterial} from '../vendor/lines/LineMaterial.js';
const INK=new THREE.Color('#24272c'), BONE=new THREE.Color('#eee4dc'), PAPER=new THREE.Color('#eff0ed'), NIGHT=new THREE.Color('#1c0d13'), WINE=new THREE.Color('#8a1c37'), INFILL=new THREE.Color('#9a9b9c');
const LABEL={kitchen:[2.45,5.2],living:[6.1,4.72],hall:[6.0,1.42],wc:[1.55,1.02],bedroom1:[10.3,4.42],bath1:[10.75,1.22],landing:[2.75,2.8],bedroom2:[2.8,7.1],bath2:[2.62,5.12],bedroom3:[6.5,5.02],bath3:[5.1,3.05],bedroom4:[10.15,4.08],bath4:[10.35,1.22]};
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
      const o=new LineSegments2(segs(p),mk(W[w],O[w],{clippingPlanes:[this.planes[Math.min(f,1)]]})); o.renderOrder=5; o.frustumCulled=false; if (f===3) {this.path=o;this.site.add(o);} else this.floors[Math.min(f,1)].add(o); }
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
      g.add(flat([...J.walls[f].map(rect),...J.polys[f]],this.fill.wall,.002,6),flat(J.cols[f].map(([x,y])=>rect([x-.2,y-.2,x+.2,y+.2])),this.fill.col,.004,7));
      if (caps.length) g.add(flat(caps,this.fill.paper,0,4));
      for (const [k,m] of [['cut',heavy],['leaf',leaf],['thin',thin],['dash',dash]]) if (S[k].length) { const o=new LineSegments2(segs(S[k].map((v,i)=>i%3===1?.006:v)),m); if (k==='dash') o.computeLineDistances(); o.renderOrder=8; o.frustumCulled=false; g.add(o); }
      this.floors[f].add(g); return g; });
    // stair as seen from above on the upper plan, and the direction arrows from the sketches
    { const up=[]; for (const [k,...p] of J.sym[1]) if (k==='stairup') up.push(p[0][0],J.ff,p[0][1],p[1][0],J.ff,p[1][1]);
      const arc=(r,a0,a1,y,out)=>{const P=a=>[2-Math.sin(a)*r,y,2+Math.cos(a)*r],n=26; for(let i=0;i<n;i++) out.push(...P(a0+(a1-a0)*i/n),...P(a0+(a1-a0)*(i+1)/n)); const e=P(a1),t=a1-.16; for (const q of [r+.13,r-.13]) out.push(...e,2-Math.sin(t)*q,y,2+Math.cos(t)*q);};
      const a0=[], a1=[]; arc(1.15,-.25,1.45,1.19,a0); arc(1.15,.85,3.75,J.ff+.01,a1);
      this.stairM=thin; this.arrow=leaf; const o=new LineSegments2(segs(up),mk(.9,.9)), u0=new LineSegments2(segs(a0),mk(1.6,1)), u1=new LineSegments2(segs(a1),mk(1.6,1)); this.planOnly=[o,u0,u1]; [o,u0,u1].forEach(q=>{q.renderOrder=9;q.frustumCulled=false;}); u0.material.depthTest=false; this.floors[0].add(u0); this.floors[1].add(o,u1); }
    // grid, dimensions
    this.gridM=mk(.8,.4,{dashed:true,dashSize:.5,gapSize:.12}); this.dimM=mk(.9,.9); this.dimG=[];
    const xs=[0,4,8,12], ys=[0,6,8,10,12];
    [0,1].forEach(f=>{ const y=f?J.ff:0, G=[], D=[], tick=(x,z)=>D.push(x-.16,y,z+.16,x+.16,y,z-.16), lab=(cls,text,x,z,rot)=>this.labels.push({cls,text,p:new THREE.Vector3(x,y,z),f,rot,plan:true}), fmt=n=>(n*1000).toLocaleString('en-US');
      const end=f?13.4:19;
      xs.forEach((x,i)=>{G.push(x,y,-3.2,x,y,end);lab('axis','ABCD'[i],x,-3.6);}); ys.forEach((z,i)=>{G.push(-3.4,y,z,14.4,y,z);lab('axis',i+1+'',-3.85,z);});
      const H=(z,t)=>{D.push(t[0]-.3,y,z,t.at(-1)+.3,y,z);t.forEach((x,i)=>{tick(x,z);if(i)lab('dim',fmt(x-t[i-1]),(x+t[i-1])/2,z-.3);});}, V=(x,t)=>{D.push(x,y,t[0]-.3,x,y,t.at(-1)+.3);t.forEach((z,i)=>{tick(x,z);if(i)lab('dim',fmt(z-t[i-1]),x-.3,(z+t[i-1])/2,true);});};
      H(-2.55,[0,12]);H(-1.55,[0,4,8,12]);V(-2.65,[0,12]);
      if (f) {V(-1.65,[0,4,6,10,12]);V(13.35,[0,2,6]);V(14.2,[0,6]);} else {V(-1.65,[0,6,10,12]);V(13.6,[0,6,12]);}
      lab('floor',f?'Upper floor +3.30':'Ground floor ±0',6,f?14.3:20.0); this.labels.at(-1).small=`${J.net[f].toFixed(1)} m² inside`;
      if (f) { // north arrow, in the clear corner beside the balconies
        const b=J.facing*Math.PI/180, n=[Math.sin(b),Math.cos(b)], X=9.9, Z=9.15, R=.7, at=(k,s)=>[X+n[0]*k-n[1]*s,y,Z+n[1]*k+n[0]*s];
        for(let i=0;i<40;i++) D.push(X+R*Math.cos(i*Math.PI/20),y,Z+R*Math.sin(i*Math.PI/20),X+R*Math.cos((i+1)*Math.PI/20),y,Z+R*Math.sin((i+1)*Math.PI/20));
        D.push(...at(-R,0),...at(R,0),...at(R,0),...at(-.1,.26),...at(R,0),...at(-.1,-.26),...at(-.1,.26),...at(-.1,-.26)); lab('dim','N',X+n[0]*1.05,Z+n[1]*1.05); }
      const g=new LineSegments2(segs(G),this.gridM), d=new LineSegments2(segs(D),this.dimM); g.computeLineDistances(); g.renderOrder=2; d.renderOrder=3; g.frustumCulled=d.frustumCulled=false; this.floors[f].add(g,d); this.dimG.push(g,d); });
    // rooms: names and hover fields
    this.hl=new THREE.MeshBasicMaterial({color:WINE,transparent:true,opacity:0,depthTest:false,toneMapped:false,side:2}); this.rooms={};
    for (const r of J.rooms) { const y=r.floor?J.ff:0, m=flat([r.poly],this.hl,y+.02,4.5); m.visible=false; this.floors[r.floor].add(m); this.rooms[r.id]=m; const [x,z]=LABEL[r.id]; this.labels.push({cls:'room',text:r.name,small:r.area.toFixed(1)+' m²',p:new THREE.Vector3(x,y+.1,z),f:r.floor}); }
    { const m=flat([J.terrace],this.hl,J.terr+.02,4.5); m.visible=false; this.floors[0].add(m); this.rooms.terrace=m; this.labels.push({cls:'room',text:'Terrace',small:'75 m²',p:new THREE.Vector3(5.2,J.terr,13.1),f:0}); }
    const el=document.getElementById('labels'); for (const l of this.labels) { l.el=document.createElement('span'); l.el.className=l.cls; l.el.style.opacity=0; l.el.append(l.text); if (l.small) { const s=document.createElement('small'); s.textContent=l.small; l.el.append(s);} el.append(l.el); }
  }
  addSitePlan(G,area) { const mk=(w,o,c=INK,x={})=>{const m=new LineMaterial({color:c,linewidth:w,transparent:true,opacity:0,depthWrite:false,depthTest:false,toneMapped:false,...x}); m.userData={k:o}; return m;}, y=-.2, P=[],D=[],H=[],N=[], line=(o,a,b)=>o.push(a[0],y,a[1],b[0],y,b[1]), pl=G.plot;
    pl.forEach((a,i)=>line(P,a,pl[(i+1)%pl.length])); for (const [x,z,w,l,t] of G.hood) { const c=Math.cos(t*Math.PI/180)*.42,s=Math.sin(t*Math.PI/180)*.42,q=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([a,b])=>[x+a*c-b*s,z+a*s+b*c]); q.forEach((a,i)=>line(H,a,q[(i+1)%4])); line(H,q[0],q[2]); line(H,q[1],q[3]); }
    for (const s of [-1.9,1.9]) G.lane.forEach((a,i)=>{const b=G.lane[i+1]; if(!b)return; const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/d*s,(b[0]-a[0])/d*s]; line(H,[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]]);});
    const lab=(cls,text,x,z)=>{const l={cls,text,p:new THREE.Vector3(x,y,z),f:0,site:true,el:document.createElement('span')}; l.el.className=cls+' onsite'; l.el.style.opacity=0; l.el.append(text); document.getElementById('labels').append(l.el); this.labels.push(l);};
    // free space from the building to the boundary, straight out on each side
    for (const [p,d,at] of [[[-.2,5.2],[-1,0]],[[12.2,-.2],[.896,-.443],[17.6,-2.6]],[[1,-.2],[0,-1]],[[4.8,15.6],[0,1]]]) { let t=1e9; pl.forEach((a,i)=>{const b=pl[(i+1)%pl.length],e=[b[0]-a[0],b[1]-a[1]],q=d[0]*e[1]-d[1]*e[0]; if(Math.abs(q)<1e-9)return; const w=[a[0]-p[0],a[1]-p[1]],u=(w[0]*e[1]-w[1]*e[0])/q,v=(w[0]*d[1]-w[1]*d[0])/q; if(u>0&&v>=0&&v<=1)t=Math.min(t,u);}); const e=[p[0]+d[0]*t,p[1]+d[1]*t]; line(D,p,e); for(const c of [p,e])line(D,[c[0]-.35,c[1]+.35],[c[0]+.35,c[1]-.35]); lab('dim',`about ${t<3?t.toFixed(1):Math.round(t)} m`,...(at||[(p[0]+e[0])/2+(d[0]?0:2.9),(p[1]+e[1])/2-(d[0]?.9:0)])); }
    { const b=this.J.facing*Math.PI/180,n=[Math.sin(b),Math.cos(b)],X=24.5,Z=-9,R=2,at=(k,s)=>[X+n[0]*k-n[1]*s,Z+n[1]*k+n[0]*s]; for(let i=0;i<40;i++) line(N,[X+R*Math.cos(i*Math.PI/20),Z+R*Math.sin(i*Math.PI/20)],[X+R*Math.cos((i+1)*Math.PI/20),Z+R*Math.sin((i+1)*Math.PI/20)]); line(N,at(-R,0),at(R,0)); line(N,at(R,0),at(-.3,.75)); line(N,at(R,0),at(-.3,-.75)); line(N,at(-.3,.75),at(-.3,-.75)); lab('dim','N',X+n[0]*3,Z+n[1]*3); }
    lab('room',`Plot, about ${area.toLocaleString('en-US')} m²`,14.2,23.6); lab('dim','Lane',6.2,42.5); lab('dim','Hill',5,-12.5); lab('dim','View to the plain',22,33);
    this.siteG=[[P,mk(2.4,1,WINE)],[H,mk(.9,.55)],[D,mk(.9,.9)],[N,mk(1,.9)]].map(([a,m])=>{const o=new LineSegments2(segs(a),m);o.frustumCulled=false;o.renderOrder=12;o.visible=false;this.site.add(o);return o;}); }
  addSite(strokes) { const m=new LineMaterial({color:INK,linewidth:.7,transparent:true,opacity:.5,depthWrite:false,toneMapped:false}); m.userData={o:.5}; this.lines.push(m); this.siteM=m; const o=new LineSegments2(segs(strokes),m); o.frustumCulled=false; o.renderOrder=5; this.site.add(o); }
  addOccluders(nodes) { for (const f of [0,1]) for (const n of nodes[f]) { const g=new THREE.BufferGeometry(); g.setAttribute('position',n.geometry.attributes.position); g.index=n.geometry.index; const m=new THREE.Mesh(g,this.occ[f]); m.matrixAutoUpdate=false; m.matrix.copy(n.matrixWorld); m.renderOrder=1; m.frustumCulled=false; this.floors[f].add(m); (this.occM??=[]).push(m); } }
  addSketch(t0,t1) { this.sk=[[t0,0,20],[t1,1,14]].map(([t,f,h])=>{ const g=new THREE.PlaneGeometry(14,h); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.MultiplyBlending,premultipliedAlpha:true,depthTest:false,depthWrite:false,toneMapped:false})); m.position.set(6,f?this.J.ff:0,h/2-1); m.renderOrder=30; m.visible=false; this.floors[f].add(m); return m; }); }
  update(s,off) {  // s: cut, off, plan, night, sketch
    this.floors[1].position.copy(off); const n=s.night, k=s.sketch*s.plan, ink=INK.clone().lerp(BONE,n).lerp(WINE,k), pap=PAPER.clone().lerp(NIGHT,n);
    this.scene.background.copy(pap); this.occ.forEach(m=>m.color.copy(pap)); this.fill.paper.color.copy(pap); this.fill.col.color.copy(ink); this.fill.wall.color.copy(INFILL).lerp(ink,k);
    this.fill.col.opacity=1-.55*k; this.fill.wall.opacity=1-.8*k; for (const m of this.lines) { m.color.copy(ink); m.opacity=m.userData.o*(n>.5?.8:1)*(1-.35*k); }
    this.planes[0].constant=s.cut; this.planes[1].constant=this.J.ff+s.cut+off.y; const cutOn=s.cut<2.6&&n<.5; this.cutG.forEach((g,f)=>{g.visible=cutOn;g.position.y=(f?this.J.ff:0)+s.cut;}); this.planOnly.forEach(o=>o.visible=cutOn);
    this.gridM.opacity=.42*Math.max(s.plan,n*.4); this.dimM.opacity=.9*s.plan; this.dimG.forEach((o,i)=>o.visible=i%2?s.plan>.01:s.plan>.01||n>.5); (this.occM||[]).forEach(o=>o.visible=n<.5); this.fill.paper.visible=n<.5;
    this.siteG?.forEach(o=>{o.visible=s.site>.01;o.material.opacity=o.material.userData.k*s.site;});
    if (this.path) this.path.visible=s.off<.6; if (this.siteM) this.siteM.opacity=.5*Math.max(0,1-s.off*2.5); this.sk?.forEach(m=>{m.visible=k>.01;m.material.opacity=k;});
  }
  hover(id) { for (const r in this.rooms) this.rooms[r].visible=r===id; this.hl.opacity=id?.16:0; }
  place(cam,w,h,s,off,show) { const v=new THREE.Vector3(); for (const l of this.labels) { const o=l.site?s.site*(1-s.photo):l.plan?s.plan*(1-s.photo)*(l.cls==='floor'?1:1-s.sketch*.0):(show?1-s.photo:0)*(1-s.site)*(1-s.sketch*s.plan); if (o<.02) { if (l.on!==0) {l.el.style.opacity=0;l.on=0;} continue; }
      v.copy(l.p); if (l.f) v.add(off); v.project(cam); const vis=v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1; l.el.style.opacity=vis?o:0; l.on=1; l.el.style.transform=`translate(${((v.x+1)/2*w).toFixed(1)}px,${((1-v.y)/2*h).toFixed(1)}px) translate(-50%,-50%)${l.rot?' rotate(-90deg)':''}`; } }
}
