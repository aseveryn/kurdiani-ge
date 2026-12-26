// A flight round the church. It turns by itself; drag to look from any side, higher or lower, wheel or two fingers to come closer.
import * as THREE from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {unpack,columns} from './unpack.js';
import {U,solid,ground,glass,glow,dome} from './surfaces.js';
import {Plants} from './plants.js';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),A='assets/',calm=Q.has('calm')||matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches,phone=Q.has('lo')||(!Q.has('hi')&&(touch||(navigator.deviceMemory||8)<=4)),framed=window.parent!==window;
const T={day:['Day','День','დღე'],eve:['Evening','Вечер','საღამო'],tip:['Drag to look from any side','Крутите мышкой в любую сторону','გადაატრიალეთ ნებისმიერ მხარეს'],tipT:['Drag to look from any side','Крутите пальцем в любую сторону','გადაატრიალეთ ნებისმიერ მხარეს'],title:['The cathedral in 3D','Собор в 3D','ტაძარი 3D-ში'],load:['Loading the cathedral','Загружаем собор','ტაძარი იტვირთება'],fail:['The 3D view could not be loaded','Не удалось загрузить 3D-облёт','3D ხედი ვერ ჩაიტვირთა']};
const L=Math.max(0,['en','ru','ka'].indexOf(Q.get('lang'))),t=k=>T[k][L]; document.documentElement.lang=['en','ru','ka'][L]; document.title=t('title'); $('#day').textContent=t('day'); $('#eve').textContent=t('eve'); $('#load p').textContent=t('load'); $('canvas').setAttribute('aria-label',t('title'));
const cv=$('canvas'),gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}); gl.toneMapping=THREE.AgXToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,1.5,14000),maxDpr=Math.min(devicePixelRatio||1,2),{clamp,lerp}=THREE.MathUtils,io=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2; let dpr=maxDpr;
// ---- the view: yaw 0 = from the south, where the main portal is; tilt: how steeply one looks down
const S={yaw:-.42,tilt:.17,dist:60,go:60,eve:0,want:0,vy:0,vt:0,spin:0,rest:9},EV=[.3,.95],SPIN=.15,NEAR=30,FAR=70;
const low=d=>Math.asin(Math.max(-.98,(1.5-15)/d)),turn=(a,b)=>{ S.yaw+=a; S.tilt=clamp(S.tilt+b,low(S.dist)+.01,1.5); },zoom=k=>{ S.go=clamp(S.go*k,NEAR,FAR); S.rest=0; };
// ---- loading
const bar={n:0,all:1},tick=()=>{ bar.n++; $('#bar').style.scale=`${Math.min(1,bar.n/bar.all)} 1`; };
const get=async(f,k='json')=>{ for(let i=0;;i++)try{ const r=await fetch(A+f); if(!r.ok)throw Error(f+' '+r.status); const v=await r[k](); tick(); return v; }catch(e){ if(i>3)throw e; await new Promise(r=>setTimeout(r,400*2**i)); } };
async function tex(f,o={}){ const b=await createImageBitmap(await get(f,'blob'),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),x=new THREE.Texture(b); x.flipY=false; x.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; x.wrapS=o.rep||o.round?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; x.wrapT=o.rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; x.anisotropy=o.aniso||(phone?4:16); x.needsUpdate=true; x.onUpdate=()=>{b.close?.();x.onUpdate=null;}; gl.initTexture(x); return x; }
const set=phone?'lo/':'hi/',LIT=['b_shell','b_metal','b_inside','l_copper'],DAY={},DUSK={},K={}; for(const n of LIT){ DAY[n]={value:null}; DUSK[n]={value:null}; K[n]={value:new THREE.Vector2(1,1)}; }
let num=null,duskReady=false,duskWait=null; const time=async tag=>{ const e=tag==='eve',s=e?'E':'D',D=e?DUSK:DAY,[sky,near,mid,far,...l]=await Promise.all([tex(set+`sky_${tag}.webp`,{round:1,aniso:1}),tex(set+`near_${tag}.webp`),tex(set+`mid_${tag}.webp`),tex(set+`far_${tag}.webp`,{round:1}),...LIT.map(n=>tex(set+`${n}_${tag}.webp`))]); U['sky'+s].value=sky; U['near'+s].value=near; U['mid'+s].value=mid; U['far'+s].value=far; LIT.forEach((n,i)=>D[n].value=l[i]); for(const [u,n] of[[U.kSky,'sky'],[U.kNear,'near'],[U.kMid,'mid'],[U.kFar,'far'],...LIT.map(n=>[K[n],n])])u.value[e?'y':'x']=num[n+'_'+tag]; };
const dusk=()=>duskWait??=time('eve').then(()=>{ duskReady=true; $('#eve').classList.remove('wait'); }).catch(()=>{ duskWait=null; light(false); });          // the evening is loaded when somebody asks for it
async function load(){
  num=await get('numbers.json'); bar.all=17; const loader=new GLTFLoader(),glb=async f=>{ const g=await loader.parseAsync(await get(f,'arrayBuffer'),''); unpack(g.scene); return g; };
  const black=new THREE.DataTexture(new Uint8Array([40,38,48,255]),1,1); black.needsUpdate=true; for(const n of LIT)DUSK[n].value=black;
  const [J,buf,site,pl,TR,trees,leaves,leaves_a,shell,metal,inside]=await Promise.all([get('places.json'),get('places.glb','arrayBuffer'),glb('site.glb'),glb('plants.glb'),get('trees.json'),tex(set+'trees.webp',{pre:1}),tex('leaves.webp',{srgb:1}),tex('leaves_a.webp'),...['b_shell','b_metal','b_inside'].map(n=>tex(set+`A_${n}.webp`)),time('day')]);
  U.sun.value.set(...J.sun).normalize(); const of=(n,map,o)=>solid({map,lD:DAY[n],lE:DUSK[n],k:K[n],...o}),M={},mat=(root,m)=>M[root+m]??=root[0]==='g'?ground():root==='c_glass'?glass(/white/.test(m)?.92:.55):root==='c_glow'?glow([1,.62,.27],2.4,16):root==='b_copper'?of('l_copper',null,{plates:true,metal:.94,rough:.30}):root==='b_shell'?of(root,shell,{rough:.75,gloss:.3}):root==='b_inside'?of(root,inside,{rough:.6}):of(root,metal,/gold/.test(m)?{metal:.95,rough:.28}:/tracery/.test(m)?{rough:.75,gloss:.3}:/sheet/.test(m)?{metal:.6,rough:.45}:{metal:.55,rough:.40});
  const list=[]; site.scene.updateMatrixWorld(true); site.scene.traverse(o=>{ if(o.isMesh)list.push(o); }); for(const o of list){ let root=''; for(let q=o;q;q=q.parent)if(/^[bcg]_/.test(q.name))root=q.name; const m=new THREE.Mesh(o.geometry,mat(root,o.material.name)); m.name=root+'/'+o.material.name; m.renderOrder=root==='c_glass'?/white/.test(o.material.name)?1:2:0; m.matrixAutoUpdate=false; scene.add(m); }
  scene.add(dome()); const pd={},pv={};
  for(const k in J.plants){ const {n,lo,s,p,b}=J.plants[k],x=columns(new Uint16Array(buf,p,n*3),n,3),y=columns(new Uint8Array(buf,b,n*4),n,4),d=pd[k]=new Float32Array(n*5),v=pv[k]=new Uint8Array(n*2); for(let i=0;i<n;i++){ for(let c=0;c<3;c++)d[i*5+c]=x[i*3+c]*s[c]+lo[c]; d[i*5+3]=y[i*4]*s[3]+lo[3]; d[i*5+4]=y[i*4+1]*s[4]+lo[4]; v[i*2]=y[i*4+2]; v[i*2+1]=y[i*4+3]; } }
  plants=new Plants(pl,TR,{trees,leaves,leaves_a},pd,pv); scene.add(plants.group); }
let plants=null,ready=false;
// ---- day and evening
function light(on){ S.want=on?1:0; if(on&&!duskReady){ $('#eve').classList.add('wait'); dusk(); } $('#day').setAttribute('aria-pressed',!on); $('#eve').setAttribute('aria-pressed',!!on); }
$('#day').onclick=()=>light(false); $('#eve').onclick=()=>light(true); $('#eve').onpointerenter=()=>ready&&dusk();
// ---- mouse, fingers, keys
const P=new Map(); let pinch=0,movedAt=0,mine=!framed; const hint=on=>$('#hint').classList.toggle('on',on);
addEventListener('keydown',()=>document.body.classList.add('keys')); addEventListener('pointerdown',()=>document.body.classList.remove('keys'));
cv.addEventListener('pointerdown',e=>{ mine=true; cv.focus({preventScroll:true}); cv.setPointerCapture(e.pointerId); P.set(e.pointerId,[e.clientX,e.clientY]); pinch=0; S.rest=0; S.vy=S.vt=0; hint(false); });
cv.addEventListener('pointermove',e=>{ const p=P.get(e.pointerId); if(!p)return; const dx=e.clientX-p[0],dy=e.clientY-p[1]; P.set(e.pointerId,[e.clientX,e.clientY]); S.rest=0;
  if(P.size>1){ const [a,b]=[...P.values()],n=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pinch)zoom(pinch/n); pinch=n; return; } const a=-dx*.0050,b=dy*.0040,ms=clamp(performance.now()-movedAt,4,60); movedAt=performance.now(); S.vy=clamp(lerp(S.vy,a/ms*1000,.6),-2.2,2.2); S.vt=clamp(lerp(S.vt,b/ms*1000,.6),-1.2,1.2); turn(a,b); });          // it glides on a little after letting go
const up=e=>{ if(!P.delete(e.pointerId))return; pinch=0; if(performance.now()-movedAt>80)S.vy=S.vt=0; }; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerleave',e=>{ if(framed&&e.pointerType==='mouse'&&!P.size)mine=false; });          // inside the project page the wheel scrolls the page until one has taken hold of the church
addEventListener('wheel',e=>{ if(!mine&&!e.ctrlKey)return; e.preventDefault(); zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-120,120)*(e.ctrlKey?.008:.0016))); },{passive:false});
const KD=new Set(),KEYS={ArrowLeft:1,ArrowRight:1,ArrowUp:1,ArrowDown:1,'+':1,'=':1,'-':1}; addEventListener('keydown',e=>{ if(e.metaKey||e.ctrlKey||e.altKey||!ready||!KEYS[e.key])return; KD.add(e.key); S.rest=0; hint(false); e.preventDefault(); }); addEventListener('keyup',e=>KD.delete(e.key)); addEventListener('blur',()=>KD.clear());
// ---- one step in time
function advance(dt){ if(S.eve!==S.want&&(duskReady||!S.want))S.eve=S.want>S.eve?Math.min(1,S.eve+dt/(calm?.01:1.8)):Math.max(0,S.eve-dt/(calm?.01:1.8));
  const h=KD.has('ArrowLeft')-KD.has('ArrowRight'),v=KD.has('ArrowUp')-KD.has('ArrowDown'),z=KD.has('-')-(KD.has('+')||KD.has('=')); if(h||v){ turn(-h*dt*1.1,v*dt*.7); S.rest=0; } if(z)zoom(Math.exp(z*dt*.9));
  if(!P.size){ const q=Math.exp(-dt*4.5); S.vy*=q; S.vt*=q; if(Math.abs(S.vy)+Math.abs(S.vt)>1e-3)turn(S.vy*dt,S.vt*dt); }
  S.dist+=(S.go-S.dist)*(1-Math.exp(-dt*8)); S.tilt=Math.max(S.tilt,low(S.dist)+.01); S.rest+=dt; const on=!calm&&!P.size&&S.rest>2.5?SPIN:0; S.spin+=(on-S.spin)*Math.min(1,dt*(on?.9:9)); S.yaw+=S.spin*dt; }          // left alone, the church turns clockwise
function place(){ const asp=innerWidth/innerHeight,s=Math.max(0,S.tilt),y=lerp(15,8,Math.min(1,s/1.4)),v=clamp(Math.max(.43,.345/asp),.43,.80),fov=Math.atan(v)*360/Math.PI,c=Math.cos(S.tilt)*S.dist; cam.position.set(Math.sin(S.yaw)*c,Math.max(1.4,y+Math.sin(S.tilt)*S.dist),Math.cos(S.yaw)*c); cam.lookAt(0,y,0); if(Math.abs(cam.fov-fov)>.001||cam.aspect!==asp){ cam.fov=fov; cam.aspect=asp; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
function size(){ gl.setPixelRatio(dpr); gl.setSize(innerWidth,innerHeight,false); } addEventListener('resize',()=>{ size(); if(ready)draw(); });
function draw(){ U.eve.value=io(S.eve); gl.toneMappingExposure=2**lerp(EV[0],EV[1],U.eve.value); place(); gl.render(scene,cam); }
let prev=0,slow=0,fast=0,shown=true; new IntersectionObserver(l=>shown=l[l.length-1].isIntersecting).observe(cv);
function frame(now){ requestAnimationFrame(frame); if(document.hidden||!shown){prev=now;return;} const ms=now-prev,dt=Math.min(.05,ms/1000); prev=now; advance(dt); draw();
  if(ms<200&&!Q.has('fixed')){ if(ms>30){slow++;fast=0;}else if(ms<19){fast++;slow=Math.max(0,slow-1);} if(slow>24&&dpr>.8){dpr=Math.max(.8,dpr-.25);slow=fast=0;size();} if(fast>600&&dpr<maxDpr){dpr=Math.min(maxDpr,dpr+.25);fast=0;size();} } }          // a slow machine gets fewer pixels
size(); (async()=>{ try{ await load(); if(Q.has('eve')){ light(true); await dusk(); S.eve=1; } for(const k of['yaw','tilt','dist'])if(Q.has(k))S[k]=+Q.get(k); S.go=S.dist; draw(); ready=true; document.body.classList.add('ready'); prev=performance.now(); requestAnimationFrame(frame); $('#hint').textContent=t(touch?'tipT':'tip'); setTimeout(()=>S.rest>2&&hint(true),900); setTimeout(()=>hint(false),9000); }catch(e){ console.error(e); $('#load p').textContent=t('fail'); $('#load').classList.add('bad'); } })();
Object.assign(window,{__flight:{S,cam,scene,gl,U,K,draw,light,isReady:()=>ready,isDusk:()=>duskReady,dpr:()=>dpr,sim:s=>{ for(let i=0;i<s*60;i++)advance(1/60); draw(); }}});
