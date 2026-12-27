'use strict';
/* opening of version 2: the plan draws itself, the film flies from it into the place, then the evening comes. One screen, nothing to scroll */
const hero=$('.hero'),stage=$('.stage'),film=$('video',hero),btn=$('.pp',hero),sw=$('.hero .sw'),born=performance.now(); let held=false,done=false,timer=0;
const sleep=ms=>new Promise(y=>setTimeout(y,ms));
/* say: what the button does now */
function say(){const k=done?'again':held||film.paused?'play':'pause';btn.dataset.s=k;const s=$('span',btn);s.dataset.k=k;s.textContent=T[k][lang]}
function light(t){stage.dataset.t=t;press(sw,t)}
const picture=t=>$(`.end[data-t=${t}] img`,stage);
async function finish(){                                              /* the last frame of the film and the finished picture are the same view */
  if(done)return; done=true; say(); clearTimeout(timer);
  try{await picture('day').decode()}catch{}
  light('day'); stage.dataset.at='end'; await sleep(still?0:1300);
  try{await picture('eve').decode()}catch{}
  if(done&&!held)light('eve');
}
async function start(){
  done=false; held=false; stage.dataset.at='plan';
  try{film.currentTime=0;await film.play();stage.dataset.at='film';say()}catch{finish()}                /* autoplay refused, as in a phone's low power mode: straight to the picture */
}
btn.addEventListener('click',()=>{
  if(done)return start();
  if(held||film.paused){held=false;film.play().catch(finish)}else{held=true;film.pause()}
  say();
});
sw.addEventListener('click',e=>{const b=e.target.closest('button');if(b){held=true;light(b.dataset.t)}});
const drawn=f=>setTimeout(f,Math.max(0,3300-(performance.now()-born)));                                    /* the plan needs three seconds to draw itself */
film.addEventListener('ended',finish); stage.addEventListener('skip',()=>{film.pause();finish()});      /* 'skip' comes from the button that kurdiani.ge adds */
 film.addEventListener('error',()=>drawn(finish)); for(const k of['play','pause'])film.addEventListener(k,say);
if(still)finish();
else{
  film.src=`film/opening-${innerWidth<760?1280:1920}.mp4`; film.load();
  const ok=()=>{clearTimeout(timer);drawn(()=>done||start())};
  film.addEventListener('canplaythrough',ok,{once:true}); timer=setTimeout(()=>{film.removeEventListener('canplaythrough',ok);finish()},9000);   /* a slow line: the picture instead of a wait */
}
/* the film rests while nobody sees it */
new IntersectionObserver(([e])=>{if(done||held||stage.dataset.at!=='film')return;e.isIntersecting?film.play().catch(()=>{}):film.pause()},{threshold:.2}).observe(hero);
const bar=$('.bar'); let last=scrollY;
addEventListener('scroll',()=>{if(Math.abs(scrollY-last)>6){bar.classList.toggle('off',!reel.paused||scrollY>last&&scrollY>innerHeight*.4);last=scrollY}},{passive:true});
/* the film with sound: nothing is fetched before somebody asks for it. The voice is English, so Russian and Georgian come with subtitles */
const stand=$('.screen'),see=$('.see'),reel=$('video',stand);
reel.controls=false; if(innerWidth<760)reel.src=reel.getAttribute('src').replace('-1280.','-960.');
const subs=()=>[...reel.textTracks].forEach(t=>t.mode=t.language===lang&&lang!=='en'?'showing':'disabled');
subs(); $('#lang').addEventListener('change',subs);
const rest=()=>{reel.controls=false;stand.classList.remove('on')};
see.addEventListener('click',async()=>{
  stand.classList.add('on'); reel.controls=true; bar.classList.add('off'); stand.scrollIntoView({block:'center',behavior:still?'auto':'smooth'});
  try{await reel.play();reel.focus({preventScroll:true})}catch{if(reel.paused)rest()}
});
reel.addEventListener('ended',()=>{if(document.fullscreenElement)document.exitFullscreen();if(reel.webkitDisplayingFullscreen)reel.webkitExitFullscreen();reel.load();rest()});                    /* back to the still picture and its button */
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&document.pictureInPictureElement!==reel&&!document.fullscreenElement)reel.pause()}).observe(stand);
/* the walk opens in the language of the page */
const door=()=>$('a.screen').href='walk/?lang='+lang; door(); $('#lang').addEventListener('change',door);
