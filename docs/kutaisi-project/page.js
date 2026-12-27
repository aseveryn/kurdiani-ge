'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(v,a,b)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const small=()=>innerWidth<760,thrifty=navigator.connection?.saveData;

/* language: ?lang=ka, else what was chosen last, else English. On kurdiani.ge (root is set there) every language has an address of its own, and the address decides */
const root=document.documentElement.dataset.root||'',HOME={en:'',ru:'ru/',ka:'ge/'};
let lang='en'; const heard=[];                       /* heard: what else changes with the language */
function speak(l,keep){
  if(!T.h1[l])return;
  lang=l; document.documentElement.lang=l; document.title=T.title[l]; $('#lang').value=l;
  $$('[data-k]').forEach(n=>n.textContent=T[n.dataset.k][l]);
  $$('[data-l]').forEach(n=>n.setAttribute('aria-label',T[n.dataset.l][l]));
  $$('[data-alt]').forEach(n=>n.alt=T[n.dataset.alt][l]);
  $$('[data-h]').forEach(n=>n.href=`${root}briefs/kutaisi-airport-${n.dataset.h}-${l}.pdf`);
  heard.forEach(f=>f());
  if(keep){
    if(root)return history.replaceState(null,'',root+HOME[l]+location.hash);
    try{localStorage.setItem('kutaisi-lang',l)}catch{}
    const u=new URL(location); u.searchParams.set('lang',l); history.replaceState(null,'',u);
  }
}
{
  let l=new URLSearchParams(location.search).get('lang');
  if(root)l=T.h1[l]?l:document.documentElement.lang; else if(!l)try{l=localStorage.getItem('kutaisi-lang')}catch{}
  if(l&&l!=='en')speak(l);
}
$('#lang').addEventListener('change',e=>speak(e.target.value,true));

/* every picture exists by day and in the evening from the same place; the second one is fetched when it is wanted */
const url=(n,t,w)=>`${root}pics/${n}-${t}-${w}.avif`;
const press=(s,t)=>$$('button',s).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
function other(f){
  const P=$$('picture',f); if(P.length>1)return P[1];
  const a=P[0],t=a.dataset.t==='day'?'eve':'day',b=a.cloneNode(true),re=s=>s.replaceAll(`-${a.dataset.t}-`,`-${t}-`),s=$('source',b),i=$('img',b);
  b.classList.remove('on'); b.dataset.t=t; s.srcset=re(s.srcset); i.src=re(i.getAttribute('src')); i.loading='eager'; i.alt=''; i.removeAttribute('data-alt'); a.after(b); return b;
}
async function show(f,t){
  f.dataset.t=t; other(f); const p=$(`picture[data-t=${t}]`,f);
  try{await $('img',p).decode()}catch{}
  if(f.dataset.t===t)$$('picture',f).forEach(x=>x.classList.toggle('on',x===p));
}
/* the opening picture */
const hero=$('.hero'); async function turn(f,t){if(f.dataset.t===t)return;press($('.sw',f),t);await show(f,t)}
$('.sw',hero).addEventListener('click',e=>{const b=e.target.closest('button');if(b)turn(hero,b.dataset.t)});

/* all other pictures turn together, and the page around them */
const gal=$('.gallery'),ph=$$('.ph',gal);
function light(t){
  if(gal.dataset.t===t)return; gal.dataset.t=t; press($('.sw',gal),t);
  ph.forEach((f,i)=>{const r=f.getBoundingClientRect(),near=r.bottom>-innerHeight&&r.top<2*innerHeight; setTimeout(()=>show(f,t),near?i%3*90:900)});
}
$('.sw',gal).addEventListener('click',e=>{const b=e.target.closest('button');if(b)light(b.dataset.t)});
new IntersectionObserver((es,o)=>es.forEach(e=>{if(!e.isIntersecting)return;o.disconnect();if(!thrifty)setTimeout(()=>ph.slice(0,3).forEach(other),1200)}),{rootMargin:'0px 0px -20% 0px'}).observe(gal);

/* a film or clip runs only while somebody can see it */
const seen=(n,f,t=.35)=>new IntersectionObserver(([e])=>f(e.isIntersecting),{threshold:t}).observe(n);
const clip=n=>`${root}clips/${n}-${small()||thrifty?960:1600}.mp4`;

/* the project: the clips follow each other; a click chooses one */
{
  const R=$('.reel'),tabs=$$('.tabs button',R),V=Object.fromEntries($$('.screen video',R).map(v=>[v.dataset.c,v])),btn=$('.screen .pp',R),strip=$('.tabs',R); let i=-1,j=0,held=still,on=false,timer=0,raf=0;
  const list=k=>tabs[k].dataset.clips.split(','),now=()=>V[list(i)[j]];
  function load(c){const v=V[c];if(!v.src){v.poster=`${root}clips/${c}${still?'-end':''}.jpg`;if(!still){v.src=clip(c);v.preload='auto'}}return v}
  function say(){const s=held?'play':'pause';btn.dataset.s=s;const x=$('span',btn);x.dataset.k=s;x.textContent=T[s][lang]}
  function tick(){raf=0;if(!on||held)return;const v=now(),n=list(i).length;tabs[i].style.setProperty('--p',((j+(v.duration?v.currentTime/v.duration:0))/n).toFixed(3));raf=requestAnimationFrame(tick)}
  function go(k,m=0){
    clearTimeout(timer); i=k; j=m; const v=load(list(i)[j]),r=tabs[i].dataset.r;
    Object.values(V).forEach(x=>{x.classList.toggle('on',x===v);if(x!==v)x.pause()});
    tabs.forEach((t,q)=>{t.setAttribute('aria-pressed',q===i);if(q!==i)t.style.setProperty('--p',0)}); $$('.kb',R).forEach(p=>p.classList.toggle('on',p.dataset.r===r));
    if(strip.scrollWidth>strip.clientWidth+4)strip.scrollTo({left:tabs[i].parentNode.offsetLeft-tabs[0].parentNode.offsetLeft,behavior:still?'auto':'smooth'});
    if(still){tabs[i].style.setProperty('--p',1);return}
    v.currentTime=0; if(on&&!held){v.play().catch(()=>{});if(!raf)tick()}
    const nx=j+1<list(i).length?list(i)[j+1]:list((i+1)%tabs.length)[0]; setTimeout(()=>load(nx),700);
  }
  const next=()=>j+1<list(i).length?go(i,j+1):go((i+1)%tabs.length);
  Object.values(V).forEach(v=>v.addEventListener('ended',()=>{if(v===now())timer=setTimeout(next,900)}));
  tabs.forEach((t,k)=>t.addEventListener('click',()=>{if(!still){held=false;say()}go(k)}));
  btn.addEventListener('click',()=>{held=!held;say();if(held){clearTimeout(timer);now().pause()}else{now().ended?next():now().play().catch(()=>{});tick()}});
  if(still)btn.hidden=true;
  seen($('.screen',R),v=>{on=v;if(v&&i<0)return go(0);if(i<0||held||still)return;if(v){now().ended?next():now().play().catch(()=>{});if(!raf)tick()}else{clearTimeout(timer);now().pause()}},.25);
  say(); heard.push(say);
}

/* the last flight over the place, in the evening */
{const v=$('.last video'); if(still)v.poster=root+'clips/night-end.jpg'; else seen(v,y=>{if(y){if(!v.src)v.src=clip('night');if(!v.ended)v.play().catch(()=>{})}else v.pause()},.3)}

/* the film */
{
  const F=$('.film'),v=$('video',F),bar=$('input',F),out=$('output',F),sub=$('.sub',F),snd=$('.k-snd',F),cc=$('.k-cc',F),pp=$('.k-pp',F); let hide=0,subs=null;
  const mm=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  function awake(){F.classList.add('show');clearTimeout(hide);hide=setTimeout(()=>F.classList.remove('show'),2400)}
  function begin(){if(!v.src)v.src=`${root}film/kutaisi-${innerWidth*Math.min(2,devicePixelRatio)>1100&&!small()&&!thrifty?1920:1280}.mp4`;F.classList.add('used');v.play().catch(()=>{});awake()}
  function write(){const c=subs&&[...v.textTracks].find(t=>t.language===lang)?.activeCues;sub.textContent=c?.length?c[0].text:''}
  function setSubs(y){subs=y;cc.setAttribute('aria-pressed',y);[...v.textTracks].forEach(t=>t.mode=y&&t.language===lang?'hidden':'disabled');write()}
  [...v.textTracks].forEach(t=>t.addEventListener('cuechange',write));
  const own=()=>setSubs(lang!=='en'); let chosen=false; own(); heard.push(()=>chosen?setSubs(subs):own());           /* the voice is English: other languages get subtitles by themselves */
  $('.start',F).addEventListener('click',begin);
  $$('[data-film]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();begin();F.scrollIntoView({behavior:still?'auto':'smooth',block:'center'});F.focus({preventScroll:true})}));
  const flip=()=>{v.paused?v.play().catch(()=>{}):v.pause();awake()};
  v.addEventListener('click',()=>{if(matchMedia('(hover:none)').matches&&!v.paused&&!F.classList.contains('show'))awake();else flip()}); pp.addEventListener('click',flip); F.addEventListener('pointermove',awake);
  for(const k of['play','pause','ended'])v.addEventListener(k,()=>{F.classList.toggle('halt',v.paused);const l=v.paused?'play':'pause';pp.dataset.l=l;pp.setAttribute('aria-label',T[l][lang])});
  v.addEventListener('timeupdate',()=>{const d=v.duration||49;out.textContent=mm(v.currentTime);bar.value=v.currentTime;bar.style.setProperty('--q',v.currentTime/d*100+'%');bar.setAttribute('aria-valuetext',mm(v.currentTime))});
  v.addEventListener('ended',()=>{if(document.fullscreenElement)document.exitFullscreen()});
  bar.addEventListener('input',()=>{v.currentTime=+bar.value;bar.style.setProperty('--q',bar.value/(v.duration||49)*100+'%');awake()});
  snd.addEventListener('click',()=>{v.muted=!v.muted;snd.setAttribute('aria-pressed',!v.muted)}); cc.addEventListener('click',()=>{chosen=true;setSubs(!subs)});
  $('.k-full',F).addEventListener('click',()=>{document.fullscreenElement?document.exitFullscreen():F.requestFullscreen?F.requestFullscreen().catch(()=>{}):v.webkitEnterFullscreen?.()});
  F.addEventListener('keydown',e=>{if(e.target.closest('button,input'))return;if(e.key===' '||e.key==='k'){e.preventDefault();F.classList.contains('used')?flip():begin()}if(e.key==='ArrowRight')v.currentTime+=5;if(e.key==='ArrowLeft')v.currentTime-=5});
  seen(F,y=>{if(!y&&!v.paused&&!document.fullscreenElement)v.pause()},.05);
}

/* the squares are counted once, when they come into view */
{const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('count');o.unobserve(e.target)}}),{threshold:.3}); $$('.bars').forEach(b=>o.observe(b))}

/* printed: everything unfolded, all pictures there */
addEventListener('beforeprint',()=>{$$('details').forEach(d=>d.open=true);$$('main img[loading=lazy]').forEach(i=>i.loading='eager')});

/* one picture as large as the screen */
const W_=$('.view'),im=$('.pan img'),pan=$('.pan'); let at_=0,vt='day';
function whole(){pan.classList.remove('big');im.style.width=im.style.height=''}
function put(i,t){
  at_=(i+ph.length)%ph.length; const n=ph[at_].dataset.n; vt=t||vt; press($('.sw',W_),vt); $('.cp p',W_).textContent=im.alt=T['c_'+n][lang];
  im.onerror=()=>{im.onerror=null;im.src=`${root}pics/${n}-${vt}-1600.jpg`}; im.style.opacity=.35; im.src=url(n,vt,2720); im.decode().catch(()=>{}).then(()=>im.style.opacity=1);
  for(const d of[1,-1])new Image().src=url(ph[(at_+d+ph.length)%ph.length].dataset.n,vt,2720);
}
const step=d=>{whole();put(at_+d)};
ph.forEach((f,i)=>f.addEventListener('click',()=>{whole();put(i,gal.dataset.t);W_.showModal()}));
$('.prev',W_).onclick=()=>step(-1); $('.next',W_).onclick=()=>step(1); $('.shut',W_).onclick=()=>W_.close();
$('.sw',W_).addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.t!==vt){put(at_,b.dataset.t);light(vt)}});
W_.addEventListener('keydown',e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});
W_.addEventListener('close',()=>{const f=ph[at_];f.scrollIntoView({block:'center',behavior:'instant'});f.focus({preventScroll:true})});
im.addEventListener('click',e=>{                                                     /* click or tap: closer at that spot, and back */
  if(pan.classList.contains('big'))return whole();
  const r=im.getBoundingClientRect(),k=Math.min(r.width/2720,r.height/1530),w=2720*k,h=1530*k,fx=clamp((e.clientX-r.left-(r.width-w)/2)/w),fy=clamp((e.clientY-r.top-(r.height-h)/2)/h);
  const tall=innerHeight>innerWidth?innerHeight:Math.max(1530/devicePixelRatio,innerHeight*1.6),wide=tall*16/9;
  pan.classList.add('big'); im.style.width=wide+'px'; im.style.height=tall+'px'; pan.scrollTo(wide*fx-innerWidth/2,tall*fy-innerHeight/2);
});
let sx=null;
pan.addEventListener('touchstart',e=>{sx=e.touches.length===1&&!pan.classList.contains('big')?e.touches[0].clientX:null},{passive:true});
pan.addEventListener('touchend',e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)step(d<0?1:-1)},{passive:true});

/* the bar makes room while the page is read downwards and comes back on the way up */
{let y0=scrollY; const bar=$('.bar'); addEventListener('scroll',()=>{const y=scrollY; if(Math.abs(y-y0)<8)return; bar.classList.toggle('off',y>y0&&y>innerHeight*.6); y0=y},{passive:true})}
