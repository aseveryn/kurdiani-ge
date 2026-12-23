import * as THREE from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {Drawing} from './drawing.js';
import {Rooms} from './rooms.js';
import {unpack} from './unpack.js';
import {VIEWS, NAV, SIDES, TOUR, ROOMS} from './views.js';
import {t, lang, setLang, num, m2} from './lang.js';
import {PARTS, render} from './story.js';
const $=s=>document.querySelector(s), A='assets', calm=/[?&]calm/.test(location.search)||matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('#gl'), gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}); gl.localClippingEnabled=true; gl.toneMapping=THREE.AgXToneMapping;
let W=1,H=1,dirty=true,photoDirty=true;
const [J,G,M,X]=await Promise.all(['house','garden','areas','amounts'].map(n=>fetch(`${A}/${n}.json`).then(r=>r.json())));
const area=p=>Math.abs(p.reduce((s,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*y;},0))/2; J.rooms.forEach(r=>Object.assign(r,M.rooms.find(m=>m.id===r.id),{poly:r.poly})); J.net=M.net; J.M=M;
const draw=new Drawing(J), rooms=new Rooms(J,G,gl), camD=new THREE.PerspectiveCamera(), room=id=>J.rooms.find(r=>r.id===id);
const floorOf=id=>VIEWS[id]?.floor??room(id)?.floor??0;
// ---- state
const S={cut:1.2,off:1,plan:1,night:0,sketch:0,site:0,photo:0,fade:1}, C={tx:0,ty:0,tz:0,az:0,pol:.0005,fov:1.5,h:30}, eye={x:0,y:0,z:1.55,yaw:0,pitch:0,floor:0,fov:58,vx:0,vy:0};
let side='front', eve=false, touched=false, drawing='plan', view=null, names=true, hoverId=null, orbit=null;
const layout=new THREE.Vector3(), off=()=>layout.clone().multiplyScalar(S.off);
// ---- tweens
const tw=new Set(); const io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function to(o,goal,d=1,delay=0,e=io){ if(calm){d=.01;delay=0;} for(const t of tw) if(t.o===o) for(const k in goal) delete t.g[k]; return new Promise(r=>tw.add({o,g:{...goal},s:null,d,t:-delay,e,r})); }
function step(dt){ for(const t of tw){ t.t+=dt; if(t.t<0) continue; t.s??=Object.fromEntries(Object.keys(t.g).map(k=>[k,t.o[k]])); const p=Math.min(1,t.t/t.d),q=t.e(p); for(const k in t.g) t.o[k]=k==='h'||k==='fov'?t.s[k]*Math.pow(t.g[k]/t.s[k],q):t.s[k]+(t.g[k]-t.s[k])*q; if(p===1){tw.delete(t);t.r();} dirty=true; if(t.o===eye||t.o===orbit) photoDirty=true; } }
// ---- cameras
const AXO=.8;
// frame a drawing: project its extents and fit them between the title and the room bar
function preset(m){ const V={plan:[0,.0005,1.5],axonometric:[-.52,.93,1.5],wireframe:[-.62,1.2,28],site:[0,.0005,1.5]}[m], [az,pol,fov]=V, tall=W/H<.95, pts=[], add=(ps,y,k=0)=>ps.forEach(([x,z])=>pts.push([x+layout.x*k,y,z+layout.z*k]));
  if(m==='site'){add([[-21,-15],[29,42]],0);} else if(m==='plan'){add([[-10.2,-3.7],[14.9,15.9]],0);add([[-4.4,-3.7],[14.2,13.2]],J.ff,1);} else if(m==='axonometric'){add(J.terrace,J.terr);add(J.outside[1].poly,2.4);add(J.foot[0],2.15);add(J.foot[0],-.3);add(J.foot[1],J.ff+2.15,AXO);add(J.outside[0].poly,J.ff-.3,AXO);} else {add(J.terrace,J.terr);add(J.outside[1].poly,2.9);add(J.foot[1],6.2);add(J.foot[0],-.3);}
  const c=Math.cos,n=Math.sin,R=[c(az),0,-n(az)],U=[-n(az)*c(pol),n(pol),-c(az)*c(pol)],D=[n(az)*n(pol),c(pol),c(az)*n(pol)],ext=v=>{const q=pts.map(p=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2]);return [Math.min(...q),Math.max(...q)];};
  const [x0,x1]=ext(R),[y0,y1]=ext(U),[d0,d1]=ext(D), small=W<760, top=m==='plan'||m==='site'?(small?104:98):(small?104:64), bot=small?132:98, side=small?10:26, k=fov>5?1.06:1;
  let h=Math.max((y1-y0)*H/(H-top-bot),(x1-x0)/(W-2*side)*H)*k, cx=(x0+x1)/2, cy=(y0+y1)/2+(top-bot)/2/H*h, cd=(d0+d1)/2;
  const t=[0,1,2].map(i=>R[i]*cx+U[i]*cy+D[i]*cd), dot=(p,v)=>(p[0]-t[0])*v[0]+(p[1]-t[1])*v[1]+(p[2]-t[2])*v[2];
  if(fov>5) for(let i=0;i<8;i++){ // perspective: near corners swell, so refit what is really on screen
    const d=h/2/Math.tan(fov*Math.PI/360), q=pts.map(p=>{const f=d/(d-dot(p,D))*H/h;return [dot(p,R)*f,dot(p,U)*f];}), X=q.map(a=>a[0]), Y=q.map(a=>a[1]), a0=Math.min(...X),a1=Math.max(...X),b0=Math.min(...Y),b1=Math.max(...Y);
    const mx=(a0+a1)/2*h/H, my=((b0+b1)/2-(bot-top)/2)*h/H; for(let j=0;j<3;j++) t[j]+=R[j]*mx+U[j]*my; h*=Math.max((b1-b0)/(H-top-bot),(a1-a0)/(W-2*side)); }
  return {tx:t[0],ty:t[1],tz:t[2],az,pol,fov,h}; }
function setLayout(){ W/H<.95?layout.set(0,0,20.5):layout.set(20.2,0,0); }
function applyD(){ const d=C.h/2/Math.tan(C.fov*Math.PI/360), s=Math.sin(C.pol); camD.fov=C.fov; camD.aspect=W/H; camD.near=Math.max(.04,d-90); camD.far=d+400; camD.position.set(C.tx+d*s*Math.sin(C.az),C.ty+d*Math.cos(C.pol),C.tz+d*s*Math.cos(C.az)); camD.lookAt(C.tx,C.ty,C.tz); camD.updateProjectionMatrix(); camD.updateMatrixWorld(); }
const dirOf=e=>new THREE.Vector3(Math.sin(e.yaw)*Math.cos(e.pitch),Math.sin(e.pitch),Math.cos(e.yaw)*Math.cos(e.pitch));
const base=()=>eye.floor?J.ff:0;
function poseD(){ // drawing-camera state equivalent to the current room camera
  if(orbit) return {tx:orbit.tx,ty:orbit.ty,tz:orbit.tz,az:orbit.az,pol:orbit.pol,fov:orbit.fov,h:orbit.h}; const d=dirOf(eye), o=eye.floor?off():new THREE.Vector3(), D=2.4;
  return {tx:eye.x+d.x*D+o.x,ty:base()+eye.z+d.y*D+o.y,tz:eye.y+d.z*D+o.z,az:Math.atan2(-d.x,-d.z),pol:Math.acos(-d.y),fov:eye.fov,h:2*D*Math.tan(eye.fov*Math.PI/360)}; }
// Outside, the camera never comes closer than this to the building: x0, z0, x1, z1, bottom, top of the terrace and ground floor, the upper floor, the carport and the store
const SOLID=[[-2.6,0,13,10.8,-1,3.3],[-2.7,-.5,13.1,8.5,3.1,6.4],[-8.6,-.5,-2.6,5.4,-1,3.3],[-8.6,-2.3,-2.6,-.5,-1,2.4]], GAP=.8;
function keepOut(o,p){ const s=Math.sin(o.pol), k=2*Math.tan(o.fov*Math.PI/360); let d=o.h/k; for(let i=0;i<200;i++){ p.set(o.tx+d*s*Math.sin(o.az),o.ty+d*Math.cos(o.pol),o.tz+d*s*Math.cos(o.az)); p.y=Math.max(p.y,rooms.garden.height(p.x,p.z)+1.15); if(!SOLID.some(([a,b,c,e,l,h])=>p.x>a-GAP&&p.x<c+GAP&&p.z>b-GAP&&p.z<e+GAP&&p.y>l&&p.y<h+GAP))break; d+=.15; } o.h=d*k; return p; }
const near=(a,b)=>b+Math.round((a-b)/(2*Math.PI))*2*Math.PI;
function applyS(){ const c=rooms.cam; c.aspect=W/H; rooms.glassM.uniforms.k.value=orbit||!inPoly(eye.x,eye.y,house)||(eye.floor&&eye.y>6.3)?1:eve?.8:.4; if(orbit){c.fov=orbit.fov;keepOut(orbit,c.position);c.lookAt(orbit.tx,orbit.ty,orbit.tz);rooms.clear({x:orbit.tx,y:orbit.ty,z:orbit.tz});} else {const d=dirOf(eye);c.fov=eye.fov;c.position.set(eye.x,base()+eye.z,eye.y);c.lookAt(c.position.clone().add(d));rooms.clear(null);} c.updateProjectionMatrix(); }
let at0=[0,0]; function setPose(id){ const v=VIEWS[id], a=W/H; if(v.eye)at0=v.eye; if(v.orbit){orbit={...SIDES[side].orbit}; if(a<1.42){const d=orbit.h/2/Math.tan(orbit.fov*Math.PI/360),wide=Math.min(2.45,1.42/a),d2=d*(1+Math.min(.3,(wide-1)*.2));orbit.fov=Math.min(82,Math.atan(orbit.h*wide/2/d2)*360/Math.PI);orbit.h=2*d2*Math.tan(orbit.fov*Math.PI/360);}} else {orbit=null;const [x,y,z]=v.eye,[u,w,t]=v.look; Object.assign(eye,{x,y,z:z+(id==='terrace'?J.terr:0),floor:floorOf(id),yaw:Math.atan2(u-x,w-y),pitch:Math.atan2(t-z,Math.hypot(u-x,w-y)),fov:a<.8?70:a<1.3?62:56,vx:0,vy:0});} photoDirty=true; }
// ---- navigation
let run=0;
async function enter(id,push=true){ if(!VIEWS[id]) return; if(!rooms.ready){wanted=id;hint(t(['Комнаты ещё загружаются…','Loading the rooms…','ოთახები იტვირთება…']),2500);return;} const me=++run, was=view; view=id; ui(); if(push) hash(id); draw.hover(null);
  const cen=()=>{const v=VIEWS[id];return v.orbit?new THREE.Vector3(...side==='arrival'?[-9.5,1.7,8.6]:[5.2,3.4,16.6]):new THREE.Vector3(eye.x,base()+1.5,eye.y);}, light=()=>{const o=!!VIEWS[id].orbit,u=VIEWS[id].out;rooms.reach(o||u);applyS();rooms.env(o&&side==='arrival'?'arrival':id,cen(),o||u);rooms.comp.uniforms.ea.value=expo(id);rooms.tone(inside(id));};
  if(was&&S.photo>.9){ rooms.swap(); setPose(id); light(); S.fade=0; to(S,{fade:1},.9); if(floorOf(id)!==floorOf(was)||VIEWS[id].orbit) S.cut=9; return tip(id); }
  setPose(id); light(); S.fade=1; const merge=!!VIEWS[id].orbit||!!VIEWS[id].out; const T=was?.5:1.9;
  if(merge) to(S,{off:0,cut:9},T*.75); else if(drawing!=='wireframe') to(S,{cut:3.4},T*.4,T*.6);
  to(S,{plan:0,sketch:0,site:0},T*.35); const g=(()=>{const k=S.off;if(merge)S.off=0;const p=poseD();S.off=k;return p;})(); g.az=near(C.az,g.az); to(C,g,T); await to(S,{photo:1},.9,T*.86); if(me===run) tip(id); }
async function leave(mode=drawing,push=true){ const me=++run, was=view; view=null; drawing=mode; ui(); if(push) hash(mode); if(was){ const p=poseD(); Object.assign(C,p); C.az=near(0,p.az); to(S,{photo:0},.55); }
  const p=preset(mode), T=was?1.9:1.5, d=was?.35:0; const D={plan:{cut:1.2,off:1,plan:1,night:0},axonometric:{cut:2.15,off:AXO,plan:0,night:0},wireframe:{cut:9,off:0,plan:0,night:1},site:{cut:9,off:0,plan:0,night:0}}[mode];
  p.az=near(C.az,p.az); to(C,p,T,d); to(S,{off:D.off,cut:D.cut},T*.7,d); to(S,{night:D.night},.7,d); to(S,{plan:D.plan,sketch:0,site:mode==='site'?1:0},.6,mode==='plan'?T+d-.5:0); }
let wanted=null;
const inside=id=>!VIEWS[id].orbit&&!VIEWS[id].out;
const expo=id=>Math.pow(2,eve?VIEWS[id].ee:VIEWS[id].ev+(id==='exterior'?SIDES[side].ev||0:0));
let want=false, asks=0;
async function dusk(on){ const me=++asks; want=on; ui(); if(on===eve){hint('',1);return;} if(on){hint(t(['Загружаю вечерний свет…','Waiting for the evening light…','საღამოს განათება იტვირთება…']),9000);try{await rooms.evening();}catch{if(me===asks){want=eve;ui();} return hint(t(['Вечерний свет не загрузился. Попробуйте ещё раз.','The evening pictures did not load. Try again.','საღამოს განათება ვერ ჩაიტვირთა. სცადეთ თავიდან.']));} if(me!==asks)return; hint('',1);} eve=on; if(view)rooms.swap(); rooms.mood(eve); if(view){const id=view,p={...eye},o=orbit&&{...orbit}; const v=VIEWS[id],c=v.orbit?new THREE.Vector3(...(side==='arrival'?[-9.5,1.7,8.6]:[5.2,3.4,16.6])):new THREE.Vector3(eye.x,base()+1.5,eye.y); rooms.env(v.orbit&&side==='arrival'?'arrival':id,c,v.orbit||v.out); rooms.comp.uniforms.ea.value=expo(id);rooms.tone(inside(id)); S.fade=0; photoDirty=true; to(S,{fade:1},1.4);} ui(); }
function look(k){ side=k; if(view==='exterior'){enter('exterior',false);} else enter('exterior'); }
// ---- tour: a slow walk through the best views; any touch hands the controls back
let tour=0; const nap=s=>new Promise(r=>setTimeout(r,s*1000));
async function play(){ if(tour){stop();return;} const me=tour=++tours; ui(); for(const [id,sd,ev] of TOUR){ if(!!ev!==want){await dusk(!!ev);await nap(1.6);} if(tour!==me)return; if(sd)side=sd; if(view!==id||sd)await enter(id); if(tour!==me)return; hint('',1); if(!calm){ if(orbit)to(orbit,{az:orbit.az+.16},6.5,.2,t=>t*t*(3-2*t)); else {const d=dirOf(eye);to(eye,{x:eye.x+d.x*.5,y:eye.y+d.z*.5,yaw:eye.yaw+.10},6,.2,t=>t*t*(3-2*t));} } await nap(6.6); if(tour!==me)return; } tour=0; ui(); }
let tours=0; function stop(){ if(!tour)return; tour=0; for(const t of tw)if(t.o===eye||t.o===orbit)tw.delete(t); ui(); }
function hash(h){ try{history.replaceState(null,'','#'+h);}catch{location.hash=h;} }
function route(){ const h=location.hash.slice(1); if(h==='about'){enter('exterior',false);open(true);return true;} if(VIEWS[h]) enter(h,false); else if(['plan','site','axonometric','wireframe'].includes(h)) leave(h,false); else return false; return true; }
addEventListener('hashchange',route);
// ---- interface
const nav=$('#rooms'), nm=id=>t(VIEWS[id]?.name||ROOMS[id]||'');
nav.append(btn('',()=>{stop();leave('plan');}),...NAV.map(id=>id==='|'?document.createElement('i'):btn(nm(id),()=>{stop();enter(id);},id)));
function btn(t,f,id=''){const b=document.createElement('button');b.textContent=t;b.dataset.id=id;b.onclick=f;return b;}
let ready=false;
const HOUSE=['Горизонт','Horizon','ჰორიზონტი'];
function ui(){ const n=$('#title'), T=t(HOUSE); n.textContent=view?nm(view):T; $('#sub').hidden=!!view; document.title=view?`${nm(view)} · ${T}`:T; document.body.className=(S.photo>.35?'photo':'')+(view&&view!=='exterior'?' inside':'')+(!view?(drawing==='wireframe'?' night':' paper'):'')+(book?' book':'');
  const r=view&&room(VIEWS[view]?.room||view); $('#facts').textContent=r?`${m2(r.area)}\n${t(['Потолок','Ceiling','ჭერი'])} ${num(r.height,2)} ${t(['м','m','მ'])}${r.glass?`\n${t(['Стекло','Glass','მინა'])} ${m2(r.glass)}`:''}`:view==='terrace'?`${m2(M.terrace,0)}, ${t(['из них','of it','აქედან'])} ${m2(M.covered,0)} ${t(['под крышей','under the roof','სახურავის ქვეშ'])}`:view==='upper'?m2(M.upper,0):view==='exterior'?(eve?t(['Сумерки','Dusk','შებინდება']):t(['Начало сентября, 9:50','Early September, 9:50','სექტემბრის დასაწყისი, 9:50'])):drawing==='site'?t([`Дом, навес, кладовая и терраса занимают ${Math.round(M.built/M.plot*100)} % участка`,`House, carport, store and terrace cover ${Math.round(M.built/M.plot*100)}% of the plot`,`სახლი, ფარდული, სათავსო და ტერასა ნაკვეთის ${Math.round(M.built/M.plot*100)} %-ს იკავებს`]):`${m2(M.ngf,0)} ${t(['внутри','inside','შიგნით'])}, ${m2(M.terrace+M.upper,0)} ${t(['террас','of terraces','ტერასები'])}`;
  nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.id===(view||'')&&(!!view||drawing==='plan');b.setAttribute('aria-current',on);if(on){const x=b.offsetLeft-nav.clientWidth/2+b.offsetWidth/2;nav.scrollTo({left:x,behavior:calm?'auto':'smooth'});}});
  $('#mood').hidden=!view; $('#mood').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.eve==='1')===want)); $('#sides').hidden=view!=='exterior'; $('#sides').querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.side===side)); $('#tour').textContent=tour?t(['Остановить','Stop tour','შეჩერება']):t(['Показать всё','Play tour','ყველაფრის ჩვენება']); document.body.classList.toggle('eve',eve&&!!view);
  if(ready)keymap(); $('#menu').hidden=!!view; $('#sheet').querySelectorAll('[data-draw]').forEach(b=>b.setAttribute('aria-current',b.dataset.draw===drawing)); dirty=true; }
$('#sides').prepend(...Object.keys(SIDES).map(k=>{const b=btn('',()=>{stop();look(k);});b.dataset.side=k;return b;})); $('#mood').onclick=e=>{const b=e.target.closest('button');if(b){stop();byBook=false;dusk(b.dataset.eve==='1');}}; $('#tour').onclick=play;
$('#toggle').onclick=()=>{const s=$('#sheet');s.hidden=!s.hidden;$('#toggle').setAttribute('aria-expanded',!s.hidden);};
$('#sheet').onclick=e=>{const b=e.target.closest('button');if(!b)return; if(b.dataset.draw) leave(b.dataset.draw); else {names=!names;b.setAttribute('aria-checked',names);words();dirty=true;}};
// ---- the brochure: a panel beside the house on wide screens, a page of its own on phones
const bk=$('#book'), pages=$('#pages'), wide=()=>innerWidth>=1100; let book=false, part=-1, pt, byBook=false;
function show(i){ const [id,sd,ev]=PARTS[i].go; stop(); touched=true; if(sd)side=sd; const mood=ev?true:byBook?false:want; byBook=mood&&(byBook||!want); if(mood!==want)dusk(mood); if(!VIEWS[id])leave(id); else if(view!==id||sd)enter(id); }          // the evening part turns the lights on and the next one off again, but an evening the visitor chose stays
function open(on,at){ if(on!==book){book=on; bk.hidden=!on; $('#about').setAttribute('aria-expanded',on); resize(); if(orbit&&!touched)setPose(view); ui();} if(on&&at!==undefined){const e=$('#s-'+at); if(e)pages.scrollTop=e.offsetTop-pages.offsetTop-12;} }
function words(){ document.documentElement.lang=lang(); draw.relabel(); pages.innerHTML=render(M,X); nav.firstElementChild.textContent=t(['План','Plan','გეგმა']); nav.querySelectorAll('[data-id]').forEach(b=>{if(b.dataset.id)b.textContent=nm(b.dataset.id);}); $('#sides').querySelectorAll('[data-side]').forEach(b=>b.textContent=t(SIDES[b.dataset.side].name));
  const W={'#about':innerWidth<560?['О доме','About','აღწერა']:['О доме','About the house','სახლის შესახებ'],'#sub':['Дом в Сагареджо','A house in Sagarejo','სახლი საგარეჯოში'],'[data-draw=plan]':['План','Plan','გეგმა'],'[data-draw=site]':['Участок','Site plan','ნაკვეთი'],'[data-draw=axonometric]':['По этажам','Floor by floor','სართულებად'],'[data-draw=wireframe]':['Каркас линий','Wireframe','ხაზოვანი კარკასი'],'[data-tog=names]':['Названия','Names','სახელები'],'#toggle b':['Чертёж','Drawing','ნახაზი'],'[data-eve="0"]':['Утро','Morning','დილა'],'[data-eve="1"]':['Вечер','Evening','საღამო'],'#bx':['Закрыть','Close','დახურვა'],'#title2':['О доме','About the house','სახლის შესახებ']};
  for(const k in W){const el=$(k); if(el)el.textContent=t(W[k]);} $('[data-tog=names]').append(Object.assign(document.createElement('span'),{textContent:names?t(['Вкл.','On','ჩართ.']):t(['Выкл.','Off','გამორთ.'])})); $('#lang b').textContent=lang().toUpperCase(); $('#lang select').value=lang(); $('#lang select').setAttribute('aria-label',t(['Язык','Language','ენა'])); km=''; part=-1; watch(); ui(); }
let eye2; function watch(){ eye2?.disconnect(); eye2=new IntersectionObserver(es=>{ for(const e of es) if(e.isIntersecting){ const i=+e.target.dataset.i; clearTimeout(pt); if(i===part||!wide()||!book)continue; pt=setTimeout(()=>{ if(part===-1&&i===0&&view==='exterior'){part=0;return;} part=i; if(rooms.ready)show(i); },260); } },{root:pages,rootMargin:'-20% 0px -79% 0px'}); pages.querySelectorAll('section[data-i]').forEach(x=>eye2.observe(x)); }
pages.onclick=e=>{ const g=e.target.closest('[data-go]'), q=e.target.closest('[data-room]'); if(g){part=+g.dataset.go; if(!wide())open(false); show(part);} else if(q){ if(!wide())open(false); stop(); enter(q.dataset.room);} };
$('#about').onclick=()=>open(!book); $('#bx').onclick=()=>open(false); $('#lang select').onchange=e=>{ const y=pages.scrollTop/pages.scrollHeight; setLang(e.target.value); words(); pages.scrollTop=y*pages.scrollHeight; };
let ht; function hint(t,ms=4200){const h=$('#hint');h.textContent=t;h.classList.add('on');clearTimeout(ht);ht=setTimeout(()=>h.classList.remove('on'),ms);}
let tipped=0; function tip(id){ if(id==='exterior'){if(!(tipped&1))hint(matchMedia('(pointer:coarse)').matches?t(['Поворачивайте пальцем, приближайте двумя','Drag to turn, pinch to zoom','მოატრიალეთ ერთი თითით, მიაახლოეთ ორით']):t(['Поворачивайте мышью, приближайте колесом','Drag to turn, scroll to zoom','მოატრიალეთ მაუსით, მიაახლოეთ გორგოლაჭით']));tipped|=1;} else if(!(tipped&2)){hint(matchMedia('(pointer:coarse)').matches?t(['Осматривайтесь пальцем. Нажмите на маленький план, чтобы перейти.','Drag to look round. Tap the small plan to move.','მიმოიხედეთ თითით. გადასასვლელად შეეხეთ პატარა გეგმას.']):t(['Осматривайтесь мышью или клавишами','Drag to look round, or use the keys','მიმოიხედეთ მაუსით ან კლავიშებით']),4200);tipped|=2;} }
// ---- pointer
const P=new Map(); let moved=0, pinch=0; const ray=new THREE.Raycaster(), inPoly=(x,y,p)=>{let c=false;p.forEach(([a,b],i)=>{const [u,v]=p[(i+1)%p.length];if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)c=!c;});return c;};
function pick(cx,cy){ applyD(); ray.setFromCamera(new THREE.Vector2(cx/W*2-1,1-cy/H*2),camD); for(const f of [1,0]){const y=f?J.ff:0,t=(y-ray.ray.origin.y)/ray.ray.direction.y,p=ray.ray.at(t,new THREE.Vector3());if(f)p.sub(off());const r=J.rooms.find(r=>r.floor===f&&inPoly(p.x,p.z,r.poly));if(r)return r.id;if(f&&inPoly(p.x,p.z,J.outside[0].poly))return 'upper'; if(!f&&inPoly(p.x,p.z,J.terrace))return 'terrace';} return null; }
cv.addEventListener('pointerdown',e=>{touched=true;stop();cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)moved=0;pinch=0;});
cv.addEventListener('pointermove',e=>{ const p=P.get(e.pointerId); if(!p){ if(!view&&e.pointerType==='mouse'){const h=pick(e.clientX,e.clientY);if(h!==hoverId){hoverId=h;draw.hover(h);document.body.classList.toggle('hover',!!h);dirty=true;}} return; }
  const dx=e.clientX-p[0],dy=e.clientY-p[1]; P.set(e.pointerId,[e.clientX,e.clientY]); moved+=Math.abs(dx)+Math.abs(dy); const pan=P.size>1||e.shiftKey||e.buttons===2;
  if(P.size>1){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;}
  if(view){ if(orbit){orbit.az-=dx*.005;orbit.pol=Math.min(1.62,Math.max(.25,orbit.pol-dy*.004));} else {const k=eye.fov/H*Math.PI/180*1.15;eye.yaw+=dx*k;eye.pitch=Math.max(-1.2,Math.min(1.2,eye.pitch+dy*k));} photoDirty=true; }
  else if(moved>4){ if(drawing==='plan'||drawing==='site'||pan){const k=C.h/H/(P.size||1),c=Math.cos(C.az),s=Math.sin(C.az),v=dy*k/Math.max(.35,Math.cos(C.pol));C.tx-=dx*k*c+v*s;C.tz-=-dx*k*s+v*c;} else {C.az-=dx*.005;C.pol=Math.min(1.5,Math.max(.15,C.pol-dy*.004));} for(const t of tw)if(t.o===C)tw.delete(t); }
  dirty=true; });
const up=e=>{ if(P.delete(e.pointerId)&&e.type==='pointerup'&&moved<6&&!view){const id=pick(e.clientX,e.clientY);if(id)enter(id);} pinch=0; }; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('contextmenu',e=>e.preventDefault());
function zoom(k,x=W/2,y=H/2){ if(view){ if(orbit)orbit.h=Math.min(30,Math.max(5,orbit.h*k)); else eye.fov=Math.min(82,Math.max(26,eye.fov*Math.sqrt(k))); photoDirty=true; } else { const h=Math.min(140,Math.max(4,C.h*k)); if(drawing==='plan'){const d=(C.h-h)/H;C.tx+=(x-W/2)*d;C.tz+=(y-H/2)*d;} C.h=h; for(const t of tw)if(t.o===C)tw.delete(t); } dirty=true; }
cv.addEventListener('wheel',e=>{e.preventDefault();touched=true;stop();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0032),e.clientX,e.clientY);},{passive:false});
// ---- walking
// Arrows or W A S D walk; Shift with the arrows (or Q and E) turns the head. Outside, the arrows circle the house.
const keys=new Set(), WALK=/^(Arrow(Up|Down|Left|Right)|Key[WASDQE])$/, ZOOM={'+':-1,'=':-1,'-':1}, on=c=>keys.has(c)?1:0, spin={a:0,v:0}; let shift=false, zk=0;
function press(e){ shift=e.shiftKey; lit(); }
function drop(){ keys.clear(); shift=false; zk=0; lit(); }
addEventListener('keydown',e=>{ if(e.metaKey||e.ctrlKey||e.altKey){drop();return;} if(e.key==='Escape'){stop();book?open(false):view?leave():$('#sheet').hidden||$('#toggle').click();return;}
  if(view&&WALK.test(e.code)){stop();touched=true;keys.add(e.code);e.preventDefault();} else if(view&&orbit&&ZOOM[e.key]){stop();touched=true;zk=ZOOM[e.key];keys.add('Zoom'+zk);e.preventDefault();} press(e); });
addEventListener('keyup',e=>{keys.delete(e.code);if(/^(Equal|Minus|NumpadAdd|NumpadSubtract|Slash|Digit1|BracketRight)$/.test(e.code)){zk=0;keys.delete('Zoom1');keys.delete('Zoom-1');}press(e);}); addEventListener('blur',drop);
function turn(dt){ const lr=on('ArrowRight')-on('ArrowLeft'), ud=on('ArrowUp')-on('ArrowDown'), a=orbit?lr+on('KeyD')-on('KeyA'):-(shift?lr:0)-on('KeyE')+on('KeyQ'), v=orbit?-ud-on('KeyW')+on('KeyS'):shift?ud:0, k=1-Math.exp(-dt*9), cl=n=>Math.max(-1,Math.min(1,n));
  spin.a+=(cl(a)*(orbit?.8:1.5)-spin.a)*k; spin.v+=(cl(v)*(orbit?.45:.8)-spin.v)*k; if(zk&&orbit)zoom(Math.exp(zk*dt*.9)); if(Math.hypot(spin.a,spin.v)<.004){spin.a=spin.v=0;return;}
  if(orbit){orbit.az+=spin.a*dt;orbit.pol=Math.min(1.62,Math.max(.25,orbit.pol+spin.v*dt));} else {eye.yaw+=spin.a*dt;eye.pitch=Math.max(-1.2,Math.min(1.2,eye.pitch+spin.v*dt));} photoDirty=dirty=true; }
// the key guide, only where there is a mouse and so most likely a keyboard
const desk=matchMedia('(hover:hover) and (pointer:fine)'), kb=(c,t,n)=>`<kbd data-k="${c}" aria-label="${n}">${t}</kbd>`, KL=kb('ArrowLeft','←','Left arrow'), KU=kb('ArrowUp','↑','Up arrow'), KD=kb('ArrowDown','↓','Down arrow'), KR=kb('ArrowRight','→','Right arrow'), KS=kb('Shift','Shift','Shift');
let guide=true, km=''; try{guide=localStorage.getItem('keys')!=='off';}catch{}
function keymap(){ const el=$('#keys'); el.hidden=!view||!desk.matches; if(el.hidden)return; const m=VIEWS[view].orbit?'out':'in'; if(m!==km){km=m; $('#keymap').innerHTML=(m==='in'?[[0,KL+KU+KD+KR,t(['Идти','Walk','სიარული'])],[1,KS+KL+KR,t(['Повернуться','Turn','მობრუნება'])],[1,KS+KU+KD,t(['Вверх и вниз','Look up or down','ზემოთ და ქვემოთ'])]]:[[0,KL+KR,t(['Вокруг дома','Go round the house','სახლის გარშემო'])],[0,KU+KD,t(['Выше и ниже','Higher or lower','მაღლა და დაბლა'])],[0,kb('Zoom-1','+','Plus')+kb('Zoom1','−','Minus'),t(['Ближе и дальше','Closer or further','ახლოს და შორს'])]]).map(([s,k,w])=>`<dt data-s="${s}">${k}</dt><dd>${w}</dd>`).join('')+(m==='in'?`<p>${t(['Ещё можно идти клавишами W A S D, поворачиваться Q и E','W A S D also walks, Q and E turn','სიარული W A S D კლავიშებითაც შეიძლება, მობრუნება Q და E კლავიშებით'])}</p>`:'');}
  $('#keymap').hidden=!guide; $('#kbtn').textContent=guide?t(['Скрыть клавиши','Hide keys','კლავიშების დამალვა']):t(['Клавиши','Show keys','კლავიშები']); $('#kbtn').setAttribute('aria-expanded',guide); el.classList.toggle('out',m==='out'); }
function lit(){ $('#keymap').querySelectorAll('dt').forEach(r=>r.querySelectorAll('kbd').forEach(b=>{const c=b.dataset.k;b.classList.toggle('on',km==='in'?(c==='Shift'?shift:on(c)&&(r.dataset.s==='1')===shift):!!on(c));})); }
$('#kbtn').onclick=()=>{guide=!guide;try{localStorage.setItem('keys',guide?'on':'off');}catch{} keymap();};
const house=[[-2.1,-.1],[12.5,-.1],[12.5,7.3],[-2.1,7.3]], deck=J.outside[0].poly, pit=[J.void[0][0]-.15,J.void[1][0]-.1,1.62];
function free(x,y,f){ const m=.2; for(const o of J.opens[f]){if(o[4]>.5)continue; const v=o[3]-o[1]>o[2]-o[0];if(x>o[0]-(v?.35:-.12)&&x<o[2]+(v?.35:-.12)&&y>o[1]-(v?-.12:.35)&&y<o[3]+(v?-.12:.35))return true;}
  for(const w of J.walls[f])if(x>w[0]-m&&x<w[2]+m&&y>w[1]-m&&y<w[3]+m)return false; for(const c of J.cols[f])if(x>c[0]-m&&x<c[2]+m&&y>c[1]-m&&y<c[3]+m)return false;
  if(x>pit[0]&&x<pit[1]&&y<pit[2]||!f&&x>J.car[0]-m&&x<J.car[2]+m&&y>J.car[1]-m&&y<J.car[3]+m)return false; if(f)return (inPoly(x,y,house)&&y<6.4)||(x>deck[0][0]+.25&&x<deck[1][0]-.25&&y>=6.3&&y<deck[2][1]-.25); return inPoly(x,y,house)||inPoly(x,y,J.terrace)||G.walk.some(p=>inPoly(x,y,p)); }
function walk(dt){ const n=shift?0:1,cl=v=>Math.max(-1,Math.min(1,v)),f=cl(on('KeyW')-on('KeyS')+n*(on('ArrowUp')-on('ArrowDown'))),r=cl(on('KeyD')-on('KeyA')+n*(on('ArrowRight')-on('ArrowLeft'))),s=Math.sin(eye.yaw),c=Math.cos(eye.yaw),k=1-Math.exp(-dt*9); eye.vx+=((s*f-c*r)*2.1-eye.vx)*k; eye.vy+=((c*f+s*r)*2.1-eye.vy)*k; if(Math.hypot(eye.vx,eye.vy)<.01)return;
  const x=eye.x+eye.vx*dt,y=eye.y+eye.vy*dt,stuck=!free(eye.x,eye.y,eye.floor); if(stuck||free(x,eye.y,eye.floor))eye.x=x; if(stuck||free(eye.x,y,eye.floor))eye.y=y;
  const g=eye.floor||inPoly(eye.x,eye.y,house)?0:inPoly(eye.x,eye.y,J.terrace)?J.terr:rooms.garden.height(eye.x,eye.y); eye.z+=(1.58+g-eye.z)*Math.min(1,dt*6); photoDirty=dirty=true; }
// ---- locator
const mc=$('#mini'), mx=mc.getContext('2d'), MS=17.2, MX=18+MS*2.7, MY=46; let mk='';
function mini(){ if(!view||orbit)return; const k=[eye.x,eye.y,eye.yaw,eye.floor].map(v=>v.toFixed(2)).join(); if(k===mk)return; mk=k; const f=eye.floor; mx.setTransform(1,0,0,1,0,0);mx.clearRect(0,0,320,380);mx.setTransform(MS,0,0,MS,MX,MY); const path=p=>{mx.beginPath();p.forEach(([x,y],i)=>i?mx.lineTo(x,y):mx.moveTo(x,y));mx.closePath();};
  mx.lineWidth=.08;mx.strokeStyle='rgba(255,255,255,.45)';path(f?deck:J.terrace);mx.stroke(); mx.fillStyle='rgba(255,255,255,.82)';for(const w of J.walls[f])mx.fillRect(w[0],w[1],w[2]-w[0],w[3]-w[1]);for(const p of J.polys[f]){path(p);mx.fill();} mx.fillStyle='#fff';for(const c of J.cols[f])mx.fillRect(c[0],c[1],c[2]-c[0],c[3]-c[1]);
  const a=Math.atan2(Math.cos(eye.yaw),Math.sin(eye.yaw)),w=Math.atan(Math.tan(eye.fov*Math.PI/360)*W/H),g=mx.createRadialGradient(eye.x,eye.y,0,eye.x,eye.y,5);g.addColorStop(0,'rgba(240,150,130,.85)');g.addColorStop(1,'rgba(240,150,130,0)');mx.fillStyle=g;mx.beginPath();mx.moveTo(eye.x,eye.y);mx.arc(eye.x,eye.y,5,a-w,a+w);mx.fill();mx.fillStyle='#fff';mx.beginPath();mx.arc(eye.x,eye.y,.34,0,7);mx.fill(); }
mc.addEventListener('pointerdown',e=>{const b=mc.getBoundingClientRect(),x=((e.clientX-b.left)/b.width*320-MX)/MS,y=((e.clientY-b.top)/b.height*380-MY)/MS;if(free(x,y,eye.floor)){to(eye,{x,y},.7);const r=J.rooms.find(r=>r.floor===eye.floor&&inPoly(x,y,r.poly))?.id||(eye.floor?(inPoly(x,y,deck)?'upper':null):inPoly(x,y,J.terrace)?'terrace':null);if(r&&r!==view){view=r;rooms.comp.uniforms.ea.value=expo(r);rooms.tone(inside(r));hash(r);ui();}}});
// exposure and name follow you from room to room
function follow(){ if(!view||orbit||S.photo<1)return; for(const t of tw)if(t.o===eye)return; const r=J.rooms.find(r=>r.floor===eye.floor&&inPoly(eye.x,eye.y,r.poly))?.id||(eye.floor?(eye.y>6.4?'upper':null):!inPoly(eye.x,eye.y,house)?'terrace':null); if(r&&r!==view&&Math.hypot(eye.x-at0[0],eye.y-at0[1])>.3){view=r;hash(r);ui();} const u=rooms.comp.uniforms.ea,g=expo(view); if(Math.abs(u.value-g)>.004){u.value+=(g-u.value)*.06;dirty=true;} rooms.tone(inside(view),.06); }
// ---- frame
// Rooms drop to a coarser render while the view moves on slow machines, and sharpen again once it rests.
let full=1, q=1, qMin=1, slow=0, rest=0;
function quality(n){ if(n===q)return; q=n; rooms.size(Math.round(W*full*q),Math.round(H*full*q)); photoDirty=true; }
function adapt(ms){ if(!view){return;} if(photoDirty){ rest=0; if(ms>5&&ms<150) slow+=(ms-slow)*.12; if(slow>23&&qMin>.5){qMin=Math.max(.5,qMin-.17);slow=17;} quality(qMin); } else if(q<1&&++rest>10) quality(1); }
function resize(){ const bw=book&&wide()?bk.offsetWidth:0; document.documentElement.style.setProperty('--pw',bw+'px'); W=innerWidth-bw;H=innerHeight; const d=Math.min(devicePixelRatio||1,2,Math.sqrt(5.2e6/(W*H))); gl.setPixelRatio(d);gl.setSize(W,H,false); full=d; q=1; rooms.size(Math.round(W*d),Math.round(H*d)); setLayout(); if(!view){for(const t of tw)if(t.o===C)tw.delete(t);Object.assign(C,preset(drawing));} dirty=photoDirty=true; }
addEventListener('resize',resize);
// a phone short of memory may take the graphics away: reload once, and if that does not help, say so
cv.addEventListener('webglcontextlost',e=>{e.preventDefault(); let n=0; try{n=+sessionStorage.getItem('lost')||0;sessionStorage.setItem('lost',n+1);}catch{n=1;} if(n<1)location.reload(); else hint(t(['3D-картинка остановилась. Обновите страницу.','The 3D view stopped. Reload the page.','3D გამოსახულება გაჩერდა. განაახლეთ გვერდი.']),60000);});
let drift=0, last=performance.now(); function frame(now){ const ms=now-last, dt=Math.min(.05,(now-last)/1000);last=now; step(dt); if(view)turn(dt); if(view&&!orbit){walk(dt);follow();} else if(orbit&&view&&!touched&&!tour&&!calm&&S.photo===1&&drift<45&&slow<24&&![...tw].some(t=>t.o===orbit)){drift+=dt;orbit.az+=dt*.011*Math.cos(drift*.21)*Math.min(1,drift/3);photoDirty=true;} adapt(ms); if(dirty||photoDirty){ const o=off(); if(S.photo<1||!rooms.ready){draw.update(S,o);applyD();gl.render(draw.scene,camD);} draw.place(camD,W,H,S,o,names&&!view&&drawing!=='wireframe'); document.body.classList.toggle('photo',S.photo>.35); if(S.photo>0){applyS();rooms.render(S.photo,S.fade,photoDirty);photoDirty=false;} mini(); dirty=false; } requestAnimationFrame(frame); }
ready=true; words(); resize(); requestAnimationFrame(frame); document.fonts?.ready.then(()=>{dirty=true;});
// ---- load the rest behind the plan
const facts=$('#facts'); let got=0,all=0; const bump=()=>{if(!view&&!rooms.ready)facts.textContent=`${t(['Загружаю дом','Loading the house','სახლი იტვირთება'])} ${Math.round(got/all*100)} %`;};
// pictures are decoded off the main thread, so the page stays responsive meanwhile
const again=async(f,n=3)=>{ for(;;) try{return await f();}catch(e){if(!--n)throw e; await new Promise(r=>setTimeout(r,700));} };   // a weak connection gets two more tries
const tl=new THREE.TextureLoader(), picture=async u=>{ if(!window.createImageBitmap)return (await tl.loadAsync(u)).image; const b=await again(async()=>{const r=await fetch(u); if(!r.ok)throw Error(u); return r.blob();}); try{return await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});}catch{return (await tl.loadAsync(u)).image;} };
const still=async()=>{ for(let i=0;i<25&&(P.size||keys.size||tw.size);i++) await new Promise(r=>setTimeout(r,120)); };
try { const load=u=>{all++;return picture(u).then(i=>{got++;bump();return new THREE.Texture(i);});};
  const glb=n=>{all++;return again(()=>new GLTFLoader().loadAsync(`${A}/${n}.glb`)).then(g=>{unpack(g.scene);got++;bump();return g;});}, [gltf,plants]=await Promise.all([glb('house'),glb('plants'),rooms.textures(load,A)]);
  const small=matchMedia('(pointer:coarse)').matches, net=navigator.connection, frugal=small||net?.saveData||/2g|3g/.test(net?.effectiveType||'');
  const strokes=rooms.build(gltf,plants,small); draw.addOccluders(rooms.nodes); draw.addSite(strokes); draw.addSitePlan(G,M.plot); gl.compile(rooms.scene,rooms.cam); ui(); if(wanted) enter(wanted); else if(!route()&&!touched&&!view&&drawing==='plan'&&$('#sheet').hidden) {if(wide()&&!/[?&]bare/.test(location.search))open(true); enter('exterior',false);}
  again(()=>new GLTFLoader().loadAsync(`${A}/car.glb`)).then(async g=>{unpack(g.scene);await still();rooms.park(g);photoDirty=dirty=true;}).catch(()=>console.warn('the car did not load'));
  await new Promise(r=>setTimeout(r,1500));
  // computers go on to the full pictures, then fetch the light evening set so the switch is instant; phones and slow lines stay light
  if(!frugal) rooms.sharpen(picture,still,()=>{photoDirty=dirty=true;}).then(()=>rooms.evening()).catch(()=>{});
} catch(e) { console.error(e); facts.textContent=t(['Комнаты не загрузились.\nОбновите страницу.','The room views could not load.\nReload the page to try again.','ოთახები ვერ ჩაიტვირთა.\nგანაახლეთ გვერდი.']); }
window.__house={S,C,eye,enter,leave,open,show,words,setLang,rooms,draw,free,look,dusk,play,SIDES,set:o=>{Object.assign(orbit||eye,o);photoDirty=true;},frame:()=>{dirty=photoDirty=true;}};
