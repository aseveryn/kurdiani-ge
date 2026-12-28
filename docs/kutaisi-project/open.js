'use strict';
/* the opening: the plan draws itself, a short flight brings the place to life, then the photo of the same view, by day and in the evening */
{
const film=$('video',hero),btn=$('.pp',hero); let held=false,done=false;
const sleep=ms=>new Promise(y=>setTimeout(y,ms)),at=v=>{if(v)fly(v);return hero.dataset.at};
/* the plan and the film lie in one frame that grows to the size of the screen. It grows as a finished layer (transform); with width and left the browser had to draw the whole plan again under the film in every frame, and the words above flickered */
const site=$('.site',hero);
function fly(at){
  const a=site.getBoundingClientRect(); site.getAnimations().forEach(x=>x.cancel()); hero.dataset.at=at; const b=site.getBoundingClientRect();
  if(still||!a.width||Math.abs(a.width-b.width)+Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<1)return;
  site.animate({transformOrigin:['0 0','0 0'],transform:[`translate(${a.x-b.x}px,${a.y-b.y}px) scale(${a.width/b.width})`,'translate(0px,0px) scale(1)']},{duration:innerWidth>760&&innerWidth<innerHeight?1600:4000,easing:'cubic-bezier(.5,0,.4,1)'});
}
/* the title twice, dark for the drawing and light for the picture: the light one is uncovered from left to right, so that no word ever changes at one blow */
if(!still){const w=document.createElement('div'),d=document.createElement('div'),h=$('.head',hero);w.className='words';d.append($('h1',h),$('p',h));const l=d.cloneNode(true);l.className='light';l.setAttribute('aria-hidden','true');w.append(d,l);h.prepend(w);hero.classList.add('two')}

function say(){const k=done?film.currentTime?'again':'play':held||film.paused?'play':'pause';btn.dataset.s=k;const s=$('span',btn);s.dataset.k=k;s.textContent=T[k][lang]} heard.push(say);      /* what the button does now */
const photo=()=>$('picture.on img',hero);
async function finish(){                                              /* the last frame of the film and the photo are the same view */
  if(done)return; done=true; say();
  try{await photo().decode()}catch{}
  at('end'); await sleep(still?0:2200);
  if(done&&!held&&!still)turn(hero,'eve');
}
function fetchFilm(){if(!film.src){film.src=`${root}film/opening-${innerWidth<760?1280:1920}.mp4`;film.load()}}
async function start(){
  done=held=false; fetchFilm(); const there=film.readyState>2;
  if(!there)btn.classList.add('wait');      /* not there yet: the photo stays until it plays */
  else if(at()==='end'){at('film');await sleep(400);if(done)return}         /* again: the photo leaves first, by day; skipped meanwhile, it stays the photo */
  if(there)turn(hero,'day');
  try{film.currentTime=0;await film.play();if(done)return film.pause();turn(hero,'day');at('film');say()}catch{finish()}                /* autoplay refused, as in a phone's low power mode: straight to the photo */
  btn.classList.remove('wait');
}
btn.addEventListener('click',()=>{
  if(done)return start();
  if(held||film.paused){held=false;film.play().catch(finish)}else{held=true;film.pause()}
  say();
});
$('.sw',hero).addEventListener('click',()=>{held=true});               /* the visitor has chosen the light */
const inked=Promise.race([Promise.all($$('.plan path',hero).flatMap(p=>p.getAnimations()).map(a=>a.finished)),sleep(5000)]).catch(()=>{}).then(()=>sleep(200));          /* the plan is always drawn to the end, also where the page starts slowly */
film.addEventListener('ended',finish); hero.addEventListener('skip',()=>{film.pause();finish()});      /* 'skip' comes from the button that kurdiani.ge adds */
film.addEventListener('error',()=>{if(at()==='film')finish()}); for(const k of['play','pause'])film.addEventListener(k,say);
if(still||scrollY>innerHeight*.6)finish();
else{      /* the photo is fetched first, then the film. A slow line: once the plan is drawn, the photo instead of a wait; the film stays behind the button */
  const come=photo().decode().catch(()=>{}).then(()=>new Promise(y=>{film.addEventListener('canplaythrough',()=>y(true),{once:true});film.addEventListener('error',()=>y(false),{once:true});fetchFilm()}));
  inked.then(()=>Promise.race([come,sleep(1200)])).then(ok=>done||(ok?start():finish()));
}
/* the film rests while nobody sees it */
new IntersectionObserver(([e])=>{if(done||held||at()!=='film')return;e.isIntersecting?film.play().catch(()=>{}):film.pause()},{threshold:.2}).observe(hero);
}
