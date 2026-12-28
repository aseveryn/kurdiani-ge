'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

/* old links to the 3D model (#kitchen, #plan ...) still open it, on a computer */
{const h=location.hash.slice(1),old=['exterior','terrace','kitchen','living','hall','wc','bedroom1','bedroom2','bedroom3','bedroom4','bath1','bath2','bath3','bath4','landing','plan','site','axonometric','wireframe'];
 if(old.includes(h)&&matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)').matches)location.replace((document.documentElement.dataset.root||'')+'walk/#'+h)}

/* language: ?lang=ka, else what was chosen last, else English. On kurdiani.ge (root is set there) every language has an address of its own, and the address decides */
const root=document.documentElement.dataset.root||'';
let lang='en';
function speak(l,keep){
  if(!T.name[l])return;
  lang=l; document.documentElement.lang=l; document.title=T.title[l]; $('#lang').value=l;
  $$('[data-k]').forEach(n=>n.textContent=T[n.dataset.k][l]);
  $$('[data-l]').forEach(n=>n.setAttribute('aria-label',T[n.dataset.l][l]));
  $$('[data-n]:not(.shot)').forEach(n=>n.textContent=(l==='en'?n.dataset.n:n.dataset.n.replace(',','\u00a0').replace('.',','))+'\u00a0'+{en:'m²',ru:'м²',ka:'მ²'}[l]);
  $$('[data-alt]').forEach(n=>n.alt=T[n.dataset.alt][l]);
  if(keep){
    if(root)return history.replaceState(null,'',(l==='ka'?'':'/'+l)+root+location.search+location.hash);
    try{localStorage.setItem('villa-lang',l)}catch{}
    const u=new URL(location); u.searchParams.set('lang',l); history.replaceState(null,'',u);
  }
}
{
  let l=root?document.documentElement.lang:new URLSearchParams(location.search).get('lang');
  if(!l)try{l=localStorage.getItem('villa-lang')}catch{}
  if(l&&l!=='en')speak(l);
}
$('#lang').addEventListener('change',e=>speak(e.target.value,true));

/* opening: the drawing, the film that starts exactly on it, then the finished picture by day and in the evening */
const stage=$('.stage'),film=$('video',stage),btn=$('.pp',stage),sw=$('.sw',stage),born=performance.now(),tall=matchMedia('(max-aspect-ratio:1/1)'); let held=false,done=false;
const sleep=ms=>new Promise(y=>setTimeout(y,ms)),press=(s,t)=>$$('button',s).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
const picture=t=>$(`.end[data-t=${t}] img`,stage);
function say(){const k=done?film.currentTime?'again':'play':held||film.paused?'play':'pause';btn.dataset.s=k;const s=$('span',btn);s.dataset.k=k;s.textContent=T[k][lang]}
/* the title twice, dark for the drawing and light for the picture: the light one is uncovered from left to right, so that no word ever changes at one blow */
if(!still){const h=$('.head',stage),l=h.cloneNode(true);l.classList.add('light');l.setAttribute('aria-hidden','true');h.after(l);stage.classList.add('two')}
function light(t){stage.dataset.t=t;press(sw,t)}
/* the evening leaves the line to the first picture */
function others(){for(const k of['srcset','src'])$$(`[data-${k}]`,stage).forEach(e=>{e.setAttribute(k,e.dataset[k]);e.removeAttribute('data-'+k)})}
async function finish(){
  if(done)return; done=true; say();
  try{await picture('day').decode()}catch{}
  others(); light('day'); stage.dataset.at='end'; await sleep(still?0:2600);
  try{await picture('eve').decode()}catch{}
  if(done&&!held&&!still)light('eve');
}
function load(){film.src=`${root}film/opening-${tall.matches?'tall':'wide'}.mp4`;film.load()}
async function start(){
  done=held=false; if(!film.src)load();
  if(film.readyState>2)stage.dataset.at='plan';else btn.classList.add('wait');      /* not there yet: the picture stays until it plays */
  try{film.currentTime=0;await film.play();stage.dataset.at='film';say()}catch{finish()}      /* autoplay refused, as in a phone's low power mode: straight to the picture */
  btn.classList.remove('wait');
}
btn.addEventListener('click',()=>{
  if(done)return start();
  if(held||film.paused){held=false;film.play().catch(finish)}else{held=true;film.pause()}
  say();
});
sw.addEventListener('click',e=>{const b=e.target.closest('button');if(b){held=true;light(b.dataset.t)}});
const inked=sleep(Math.max(0,2200-(performance.now()-born)));                          /* the drawing needs so long to appear */
film.addEventListener('ended',finish); stage.addEventListener('skip',()=>{film.pause();finish()});      /* 'skip' comes from the button that kurdiani.ge adds */
film.addEventListener('error',()=>{if(stage.dataset.at==='film')finish()}); for(const k of['play','pause'])film.addEventListener(k,say);
if(still)finish();
else{      /* the picture is fetched first, then the film. A slow line: once the drawing is there, the picture instead of a wait; the film stays behind the button */
  const come=picture('day').decode().catch(()=>{}).then(()=>new Promise(y=>{others();film.addEventListener('canplaythrough',()=>y(true),{once:true});film.addEventListener('error',()=>y(false),{once:true});if(!film.src)load()}));
  inked.then(()=>Promise.race([come,sleep(1200)])).then(ok=>done||(ok?start():finish()));
}
tall.addEventListener('change',()=>{if(film.src)load();if(!done)finish()});
new IntersectionObserver(([e])=>{if(done||held||stage.dataset.at!=='film')return;e.isIntersecting?film.play().catch(()=>{}):film.pause()},{threshold:.2}).observe(stage);
const bar=$('.bar'); let last=scrollY;
addEventListener('scroll',()=>{if(Math.abs(scrollY-last)>6){bar.classList.toggle('off',scrollY>last&&scrollY>innerHeight*.4);last=scrollY}},{passive:true});

/* plan and list point at each other */
function mark(r){$$('.floor .r').forEach(p=>p.classList.toggle('on',p.dataset.r===r));$$('.storey').forEach(s=>{let hit=false;$$('li a',s).forEach(a=>{const h=a.dataset.r===r;a.classList.toggle('hot',h);hit=hit||h});$('ul',s).classList.toggle('lit',hit)})}
$$('.floor').forEach(f=>{f.addEventListener('pointerover',e=>mark(e.target.dataset.r));f.addEventListener('pointerleave',()=>mark());f.addEventListener('click',e=>{const r=e.target.dataset.r;if(r&&matchMedia('(hover:hover)').matches)$(`li a[data-r="${r}"]`)?.click()})});
$$('.storey li a').forEach(a=>{for(const [k,v] of[['mouseenter',1],['mouseleave',0],['focus',1],['blur',0]])a.addEventListener(k,()=>mark(v?a.dataset.r:undefined))});

/* every picture exists by day and in the evening from the same place; the second one is fetched when the picture comes into view */
const url=(n,t,w)=>`${root}pics/${n}-${t}-${w}.avif`;
function other(f){
  if($$('picture',f).length>1)return;
  const a=$('picture',f),t=a.dataset.t==='day'?'eve':'day',b=a.cloneNode(true),re=s=>s.replaceAll(`-${a.dataset.t}-`,`-${t}-`),s=$('source',b),i=$('img',b);
  b.classList.remove('on'); b.dataset.t=t; s.srcset=re(s.srcset); i.src=re(i.getAttribute('src')); i.loading='eager'; i.fetchPriority='low'; i.alt=''; i.removeAttribute('data-alt'); a.after(b);
}
async function turn(f,t){
  if(f.dataset.t===t)return;
  other(f); f.dataset.t=t; press($('.sw',f),t);
  const p=$(`picture[data-t=${t}]`,f);
  try{await $('img',p).decode()}catch{}
  if(f.dataset.t===t)$$('picture',f).forEach(x=>x.classList.toggle('on',x===p));
}
const shots=$$('.shot'),io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;
  io.unobserve(e.target); const i=$('img',e.target),go=()=>other(e.target);
  if(i.complete)go(); else i.addEventListener('load',go,{once:true});
}),{threshold:.25});
shots.forEach((f,i)=>{
  io.observe(f);
  $('.sw',f).addEventListener('click',e=>{const b=e.target.closest('button');if(b)turn(f,b.dataset.t)});
  $('.pic',f).addEventListener('click',()=>enlarge(i));
});
addEventListener('beforeprint',()=>$$('main img[loading=lazy]').forEach(i=>i.loading='eager'));

/* one picture as large as the screen */
const V=$('.view'),im=$('.pan img'),pan=$('.pan'); let at=0,vt='day';
function whole(){pan.classList.remove('big');im.style.width=im.style.height=''}
function show(i,t){
  at=(i+shots.length)%shots.length; const f=shots[at],n=f.dataset.n,w=innerWidth*devicePixelRatio>1700?2720:1600; vt=t||f.dataset.t; press($('.sw',V),vt); $('.cap p',V).textContent=im.alt=T['c_'+n][lang];
  im.onerror=()=>{im.onerror=null;im.src=`${root}pics/${n}-${vt}-1600.jpg`}; im.style.opacity=.35; im.src=url(n,vt,w); im.decode().catch(()=>{}).then(()=>im.style.opacity=1);
  for(const d of[1,-1]){const g=shots[(at+d+shots.length)%shots.length];new Image().src=url(g.dataset.n,g.dataset.t,w)}
}
const step=d=>{whole();show(at+d)};
function enlarge(i){whole();show(i);V.showModal()}
$('.prev',V).onclick=()=>step(-1); $('.next',V).onclick=()=>step(1); $('.shut',V).onclick=()=>V.close();
$('.sw',V).addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.t!==vt){show(at,b.dataset.t);turn(shots[at],vt)}});
V.addEventListener('keydown',e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});
V.addEventListener('close',()=>{const f=shots[at];f.scrollIntoView({block:'center',behavior:'instant'});$('.pic',f).focus({preventScroll:true})});
im.addEventListener('click',e=>{                                                     /* click or tap: closer at that spot, and back */
  if(pan.classList.contains('big'))return whole();
  const r=im.getBoundingClientRect(),k=Math.min(r.width/2720,r.height/1530),w=2720*k,h=1530*k,fx=clamp((e.clientX-r.left-(r.width-w)/2)/w),fy=clamp((e.clientY-r.top-(r.height-h)/2)/h);
  const hi=innerHeight>innerWidth?innerHeight:Math.max(1530/devicePixelRatio,innerHeight*1.6),wide=hi*16/9;
  pan.classList.add('big'); im.style.width=wide+'px'; im.style.height=hi+'px'; pan.scrollTo(wide*fx-innerWidth/2,hi*fy-innerHeight/2);
});
let sx=null;
pan.addEventListener('touchstart',e=>{sx=e.touches.length===1&&!pan.classList.contains('big')?e.touches[0].clientX:null},{passive:true});
pan.addEventListener('touchend',e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)step(d<0?1:-1)},{passive:true});
