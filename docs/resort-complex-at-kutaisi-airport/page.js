'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(v,a,b)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};

/* language: ?lang=ka, else what was chosen last, else English. On kurdiani.ge (root is set there) every language has an address of its own, and the address decides */
const root=document.documentElement.dataset.root||'',base=root?'':'https://kurdiani.ge',LAND={en:'?lang=en',ru:'ru/',ka:'ge/'};
let lang='en'; const heard=[];                       /* heard: what else changes with the language */
function speak(l,keep){
  if(!T.name[l])return;
  lang=l; document.documentElement.lang=l; document.title=T.title[l]; $('#lang').value=l;
  $$('[data-k]').forEach(n=>n.textContent=T[n.dataset.k][l]);
  $$('[data-l]').forEach(n=>n.setAttribute('aria-label',T[n.dataset.l][l]));
  $$('[data-alt]').forEach(n=>n.alt=T[n.dataset.alt][l]);
  $('[data-land]').href=base+'/kutaisi-project/'+LAND[l]; $('[data-all]').href=base+(l==='ka'?'':'/'+l)+'/projects/'; heard.forEach(f=>f());
  if(keep){
    if(root)return history.replaceState(null,'',(l==='ka'?'':'/'+l)+root+location.hash);
    try{localStorage.setItem('kutaisi-lang',l)}catch{}
    const u=new URL(location); u.searchParams.set('lang',l); history.replaceState(null,'',u);
  }
}
{
  let l=new URLSearchParams(location.search).get('lang');
  if(root)l=T.name[l]?l:document.documentElement.lang; else if(!l)try{l=localStorage.getItem('kutaisi-lang')}catch{}
  if(l&&l!=='en')speak(l);
}
$('#lang').addEventListener('change',e=>speak(e.target.value,true));

/* every picture exists by day and in the evening from the same place; the second one is fetched when the picture comes into view */
const url=(n,t,w)=>`/kutaisi-project/pics/${n}-${t}-${w}.avif`;
const press=(s,t)=>$$('button',s).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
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
const all_=$$('.shot'),shots=all_.filter(f=>$('button.pic',f)),io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;
  io.unobserve(e.target); const i=$('img',e.target),go=()=>other(e.target);
  if(i.complete)go(); else i.addEventListener('load',go,{once:true});
}),{threshold:.25});
all_.forEach(f=>{
  io.observe(f);
  $('.sw',f).addEventListener('click',e=>{const b=e.target.closest('button');if(b)turn(f,b.dataset.t)});
  $('button.pic',f)?.addEventListener('click',()=>enlarge(shots.indexOf(f)));
  const ch=f.closest('.ch'),c=ch&&$(`.cone[data-n=${f.dataset.n}]`,ch);
  if(!c)return;
  f.addEventListener('mouseenter',()=>{ch.classList.add('lookat');c.classList.add('hot')});
  f.addEventListener('mouseleave',()=>{ch.classList.remove('lookat');c.classList.remove('hot')});
});

/* all pictures are fetched ahead on a computer (2 to 4 MB in all), so that a print or PDF made at any moment is complete */
const all=()=>$$('main img[loading=lazy]').forEach(i=>{i.fetchPriority='low';i.loading='eager'});
addEventListener('beforeprint',all);
if(innerWidth>1000&&!navigator.connection?.saveData){const go=()=>setTimeout(all,2500); document.readyState==='complete'?go():addEventListener('load',go,{once:true})}

/* the picture from above and the list point at each other; a click on either leads to the chapter */
const big=$('.over'),list=$('.prog ul');
function mark(r){
  $$('g',big).forEach(p=>p.classList.toggle('on',p.dataset.r===r));
  $$('a',list).forEach(a=>a.classList.toggle('hot',a.dataset.r===r)); list.classList.toggle('lit',!!r);
}
big.addEventListener('pointerover',e=>mark(e.target.closest('g')?.dataset.r)); big.addEventListener('pointerleave',()=>mark());
big.addEventListener('click',e=>{const g=e.target.closest('g');if(g)$(`a[data-r="${g.dataset.r}"]`,list).click()});
$$('a',list).forEach(a=>{for(const [k,v] of[['mouseenter',1],['mouseleave',0],['focus',1],['blur',0]])a.addEventListener(k,()=>mark(v?a.dataset.r:undefined))});

/* flights: loaded shortly before they come into view, played once, then the last picture stays; the button plays again. With reduced motion: only the last picture */
const thrifty=navigator.connection?.saveData;
$$('.fly').forEach(f=>{
  const v=$('video',f),b=$('.pp',f),c=f.dataset.c; let on=false,held=false;
  const say=()=>{const s=v.ended?'again':v.paused?'play':'pause';b.dataset.s=s;const x=$('span',b);x.dataset.k=s;x.textContent=T[s][lang]};
  const load=()=>{if(v.poster)return;v.poster=`/kutaisi-project/clips/${c}${still?'-end':''}.jpg`;if(!still){v.src=`/kutaisi-project/clips/${c}-${innerWidth<760||thrifty?960:1600}.mp4`;v.preload='auto'}};
  new IntersectionObserver(([e],o)=>{if(e.isIntersecting){o.disconnect();load()}},{rootMargin:'120% 0px'}).observe(f);
  if(still){b.hidden=true;return}
  const run=()=>v.play().then(()=>f.classList.add('used')).catch(()=>{f.classList.add('used');say()});            /* autoplay refused: the first picture and a play button */
  new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on){load();if(!held&&!v.ended)run()}else v.pause()},{threshold:.45}).observe($('.frame',f));
  b.addEventListener('click',()=>{if(v.ended||v.paused){held=false;run()}else{held=true;v.pause()}});
  for(const k of['play','pause','ended'])v.addEventListener(k,say);
});

/* one picture as large as the screen */
const V=$('.view'),im=$('.pan img'),pan=$('.pan'); let at=0,vt='day';
function whole(){pan.classList.remove('big');im.style.width=im.style.height=''}
function show(i,t){
  at=(i+shots.length)%shots.length; const f=shots[at],n=f.dataset.n; vt=t||f.dataset.t; press($('.sw',V),vt); $('.cap p',V).textContent=im.alt=T['c_'+n][lang];
  im.onerror=()=>{im.onerror=null;im.src=`/kutaisi-project/pics/${n}-${vt}-1600.jpg`}; im.style.opacity=.35; im.src=url(n,vt,2720); im.decode().catch(()=>{}).then(()=>im.style.opacity=1);
  for(const d of[1,-1]){const g=shots[(at+d+shots.length)%shots.length];new Image().src=url(g.dataset.n,g.dataset.t,2720)}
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
  const tall=innerHeight>innerWidth?innerHeight:Math.max(1530/devicePixelRatio,innerHeight*1.6),wide=tall*16/9;
  pan.classList.add('big'); im.style.width=wide+'px'; im.style.height=tall+'px'; pan.scrollTo(wide*fx-innerWidth/2,tall*fy-innerHeight/2);
});
let sx=null;
pan.addEventListener('touchstart',e=>{sx=e.touches.length===1&&!pan.classList.contains('big')?e.touches[0].clientX:null},{passive:true});
pan.addEventListener('touchend',e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)step(d<0?1:-1)},{passive:true});

/* the bar makes room while the page is read downwards and comes back on the way up */
{let y0=scrollY; const bar=$('.bar'); addEventListener('scroll',()=>{const y=scrollY; if(Math.abs(y-y0)<8)return; bar.classList.toggle('off',y>y0&&y>innerHeight*.6); y0=y},{passive:true})}
