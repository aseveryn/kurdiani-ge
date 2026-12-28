'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(v,a,b)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};

/* language: ?lang=ka, else what was chosen last, else English. On kurdiani.ge (root is set there) every language has an address of its own, and the address decides */
const root=document.documentElement.dataset.root||'';
let lang='en';
function speak(l,keep){
  if(!T.name[l])return;
  lang=l; document.documentElement.lang=l; document.title=T.title[l]; $('#lang').value=l;
  $$('[data-k]').forEach(n=>n.textContent=T[n.dataset.k][l]);
  $$('[data-l]').forEach(n=>n.setAttribute('aria-label',T[n.dataset.l][l]));
  $$('[data-alt]').forEach(n=>n.alt=T[n.dataset.alt][l]);
  if(keep)told();
  $$('[data-go]').forEach(a=>a.href=(l==='ka'?'/':`/${l}/`)+a.dataset.go);                    /* other projects on kurdiani.ge, in the same language */
  if(keep){
    if(root)return history.replaceState(null,'',(l==='ka'?'':'/'+l)+root+location.search+location.hash);
    try{localStorage.setItem('tornado-lang',l)}catch{}
    const u=new URL(location); u.searchParams.set('lang',l); history.replaceState(null,'',u);
  }
}
{
  let l=root?document.documentElement.lang:new URLSearchParams(location.search).get('lang');
  if(!l)try{l=localStorage.getItem('tornado-lang')}catch{}
  if(l&&l!=='en')speak(l);
}
function told(){$$('.frame3d iframe').forEach(f=>f.contentWindow?.postMessage({lang},location.origin))}
$('#lang').addEventListener('change',e=>speak(e.target.value,true));

/* every picture exists by day and in the evening from the same place; the second one is fetched when the picture comes into view */
const url=(n,t,w)=>`${root}pics/${n}-${t}-${w}.avif`;
const press=(s,t)=>$$('button',s).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
function other(f){
  if($$('picture',f).length>1||!$('.sw',f))return;                                              /* some places inside look the same by day and in the evening */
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
  $('.sw',f)?.addEventListener('click',e=>{const b=e.target.closest('button');if(b)turn(f,b.dataset.t)});
  $('.pic',f).addEventListener('click',()=>enlarge(i));
  const ch=f.closest('.ch'),c=ch&&$(`.cone[data-n=${f.dataset.n}]`,ch);
  if(!c)return;
  f.addEventListener('mouseenter',()=>{ch.classList.add('lookat');c.classList.add('hot')});
  f.addEventListener('mouseleave',()=>{ch.classList.remove('lookat');c.classList.remove('hot')});
});

/* the 3D flight: loaded only after the click, in the light in which the picture above it stands */
$('.fly .see').addEventListener('click',e=>{
  const b=e.currentTarget,f=document.createElement('iframe'),eve=$('#around .shot').dataset.t==='eve';
  f.src=root+b.dataset.flight+'?lang='+lang+(eve?'&eve':''); f.title=b.textContent; f.allow='fullscreen'; f.addEventListener('load',()=>{f.classList.add('on');f.focus()});
  b.remove(); $('.frame3d').append(f);
});

/* all pictures are fetched ahead on a computer (2 to 4 MB in all), so that a print or PDF made at any moment is complete */
const all=()=>$$('main img[loading=lazy]').forEach(i=>{i.fetchPriority='low';i.loading='eager'});
addEventListener('beforeprint',all);
if(innerWidth>1000&&!navigator.connection?.saveData){const go=()=>setTimeout(all,2500); document.readyState==='complete'?go():addEventListener('load',go,{once:true})}

/* the plan and the list point at each other: a building marks its row, a row its building; a click on either leads to the chapter */
const big=$('.side'),list=$('.prog ul');
function mark(r){
  $$('path',big).forEach(p=>p.classList.toggle('on',p.dataset.r===r));
  $$('a',list).forEach(a=>a.classList.toggle('hot',a.dataset.r===r)); list.classList.toggle('lit',!!r);
}
big.addEventListener('pointerover',e=>mark(e.target.dataset.r)); big.addEventListener('pointerleave',()=>mark());
big.addEventListener('click',e=>$(`a[data-r="${e.target.dataset.r}"]`,list)?.click());
$$('a',list).forEach(a=>{for(const [k,v] of[['mouseenter',1],['mouseleave',0],['focus',1],['blur',0]])a.addEventListener(k,()=>mark(v?a.dataset.r:undefined))});

/* one picture as large as the screen */
const V=$('.view'),im=$('.pan img'),pan=$('.pan'); let at=0,vt='day';
function whole(){pan.classList.remove('big');im.style.width=im.style.height=''}
function show(i,t){
  at=(i+shots.length)%shots.length; const f=shots[at],n=f.dataset.n; const two=!!$('.sw',f); vt=two&&t||f.dataset.t; press($('.sw',V),vt); $('.sw',V).hidden=!two; $('.cap p',V).textContent=im.alt=T['c_'+n][lang];
  im.onerror=()=>{im.onerror=null;im.src=`${root}pics/${n}-${vt}-1600.jpg`}; im.style.opacity=.35; im.src=url(n,vt,2720); im.decode().catch(()=>{}).then(()=>im.style.opacity=1);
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
