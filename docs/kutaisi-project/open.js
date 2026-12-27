'use strict';
/* the opening: the plan draws itself, a short flight brings the place to life, then the photo of the same view, by day and in the evening */
{
const film=$('video',hero),btn=$('.pp',hero); let held=false,done=false,timer=0;
const sleep=ms=>new Promise(y=>setTimeout(y,ms)),at=v=>{if(v)hero.dataset.at=v;return hero.dataset.at};
function say(){const k=done?'again':held||film.paused?'play':'pause';btn.dataset.s=k;const s=$('span',btn);s.dataset.k=k;s.textContent=T[k][lang]} heard.push(say);      /* what the button does now */
const photo=()=>$('picture.on img',hero);
async function finish(){                                              /* the last frame of the film and the photo are the same view */
  if(done)return; done=true; say(); clearTimeout(timer);
  try{await photo().decode()}catch{}
  at('end'); await sleep(still?0:2200);
  if(done&&!held&&!still)turn(hero,'eve');
}
async function start(){
  done=held=false;
  if(at()==='end'){at('film');await sleep(400);if(done)return}         /* again: the photo leaves first, by day; skipped meanwhile, it stays the photo */
  turn(hero,'day');
  try{film.currentTime=0;await film.play();if(done)return film.pause();at('film');say()}catch{finish()}                /* autoplay refused, as in a phone's low power mode: straight to the photo */
}
btn.addEventListener('click',()=>{
  if(done)return start();
  if(held||film.paused){held=false;film.play().catch(finish)}else{held=true;film.pause()}
  say();
});
$('.sw',hero).addEventListener('click',()=>{held=true});               /* the visitor has chosen the light */
const inked=Promise.race([Promise.all($$('.plan path',hero).flatMap(p=>p.getAnimations()).map(a=>a.finished)),sleep(6000)]).catch(()=>{}).then(()=>sleep(250)),drawn=f=>inked.then(f);          /* the plan is always drawn to the end, also where the page starts slowly */
film.addEventListener('ended',finish); hero.addEventListener('skip',()=>{film.pause();finish()});      /* 'skip' comes from the button that kurdiani.ge adds */
 film.addEventListener('error',()=>drawn(finish)); for(const k of['play','pause'])film.addEventListener(k,say);
if(still||scrollY>innerHeight*.6)finish();
else{
  film.src=`${root}film/opening-${innerWidth<760?1280:1920}.mp4`; film.load();
  const ok=()=>{clearTimeout(timer);drawn(()=>done||start())};
  film.addEventListener('canplaythrough',ok,{once:true}); timer=setTimeout(()=>{film.removeEventListener('canplaythrough',ok);finish()},9000);      /* a slow line: the photo instead of a wait */
}
/* the film rests while nobody sees it */
new IntersectionObserver(([e])=>{if(done||held||at()!=='film')return;e.isIntersecting?film.play().catch(()=>{}):film.pause()},{threshold:.2}).observe(hero);
}
