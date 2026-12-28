'use strict';
/* the opening: the plan draws itself, the film flies from it into the place, then the evening comes. One screen, nothing to scroll */
const hero=$('.hero'),stage=$('.stage'),film=$('video',hero),btn=$('.pp',hero),sw=$('.hero .sw'),born=performance.now(); let held=false,done=false;
const sleep=ms=>new Promise(y=>setTimeout(y,ms));
/* say: what the button does now */
function say(){const k=done?film.currentTime?'again':'play':held||film.paused?'play':'pause';btn.dataset.s=k;const s=$('span',btn);s.dataset.k=k;s.textContent=T[k][lang]}
function light(t){stage.dataset.t=t;press(sw,t)}
/* the plan and the film lie in one frame that grows to the size of the screen. It grows as a finished layer (transform); with width and left the browser had to draw the whole plan again under the film in every frame, and the words above flickered */
const site=$('.site',stage);
function fly(at){
  const a=site.getBoundingClientRect(); site.getAnimations().forEach(x=>x.cancel()); stage.dataset.at=at; const b=site.getBoundingClientRect();
  if(still||!a.width||Math.abs(a.width-b.width)+Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<1)return;
  site.animate({transformOrigin:['0 0','0 0'],transform:[`translate(${a.x-b.x}px,${a.y-b.y}px) scale(${a.width/b.width})`,'translate(0px,0px) scale(1)']},{duration:4000,easing:'cubic-bezier(.5,0,.4,1)'});
}
/* the title twice, dark for the drawing and light for the picture: the light one is uncovered from left to right, so that no word ever changes at one blow */
if(!still){const h=$('.head',stage),l=h.cloneNode(true);l.classList.add('light');l.setAttribute('aria-hidden','true');h.after(l);stage.classList.add('two')}
const picture=t=>$(`.end[data-t=${t}] img`,stage);
/* the evening and the still of the long film leave the line to the first picture */
function others(){for(const k of['srcset','src','poster'])$$(`[data-${k}]`).forEach(e=>{e.setAttribute(k,e.dataset[k]);e.removeAttribute('data-'+k)})}
async function finish(){                                              /* the last frame of the film and the finished picture are the same view */
  if(done)return; done=true; say();
  try{await picture('day').decode()}catch{}
  others();
  light('day'); fly('end'); await sleep(still?0:1300);
  try{await picture('eve').decode()}catch{}
  if(done&&!held)light('eve');
}
function fetchFilm(){if(!film.src){film.src=`${root}film/opening-${innerWidth<760?1280:1920}.mp4`;film.load()}}
async function start(){
  done=held=false; fetchFilm();
  if(film.readyState>2)fly('plan');else btn.classList.add('wait');      /* not there yet: the picture stays until it plays */
  try{film.currentTime=0;await film.play();fly('film');say()}catch{finish()}                /* autoplay refused, as in a phone's low power mode: straight to the picture */
  btn.classList.remove('wait');
}
btn.addEventListener('click',()=>{
  if(done)return start();
  if(held||film.paused){held=false;film.play().catch(finish)}else{held=true;film.pause()}
  say();
});
sw.addEventListener('click',e=>{const b=e.target.closest('button');if(b){held=true;light(b.dataset.t)}});
const inked=sleep(Math.max(0,2400-(performance.now()-born)));                                    /* the plan needs so long to draw itself */
film.addEventListener('ended',finish); stage.addEventListener('skip',()=>{film.pause();finish()});      /* 'skip' comes from the button that kurdiani.ge adds */
film.addEventListener('error',()=>{if(stage.dataset.at==='film')finish()}); for(const k of['play','pause'])film.addEventListener(k,say);
if(still)finish();
else{      /* the picture is fetched first, then the film. A slow line: once the plan is drawn, the picture instead of a wait; the film stays behind the button */
  const come=picture('day').decode().catch(()=>{}).then(()=>new Promise(y=>{others();film.addEventListener('canplaythrough',()=>y(true),{once:true});film.addEventListener('error',()=>y(false),{once:true});fetchFilm()}));
  inked.then(()=>Promise.race([come,sleep(1200)])).then(ok=>done||(ok?start():finish()));
}
/* the film rests while nobody sees it */
new IntersectionObserver(([e])=>{if(done||held||stage.dataset.at!=='film')return;e.isIntersecting?film.play().catch(()=>{}):film.pause()},{threshold:.2}).observe(hero);
const bar=$('.bar'); let last=scrollY;
addEventListener('scroll',()=>{if(Math.abs(scrollY-last)>6){bar.classList.toggle('off',!$('.screen video').paused||scrollY>last&&scrollY>innerHeight*.4);last=scrollY}},{passive:true});
/* the long film: nothing is fetched before somebody asks for it */
const stand=$('.screen'),see=$('.see'),reel=$('video',stand);
reel.controls=false; const px=innerWidth*devicePixelRatio,size=innerWidth<760?960:px>1500?1920:1280; if(size!==1280)reel.src=reel.getAttribute('src').replace('-1280.','-'+size+'.');
const subs=()=>[...reel.textTracks].forEach(t=>t.mode=t.language===lang&&lang!=='en'?'showing':'disabled');          /* the voice is English */
subs(); $('#lang').addEventListener('change',subs); reel.addEventListener('loadedmetadata',subs);          /* Safari sometimes puts them out again while the page loads */
const rest=()=>{reel.controls=false;stand.classList.remove('on')};
see.addEventListener('click',async()=>{
  subs(); stand.classList.add('on'); reel.controls=true; bar.classList.add('off'); stand.scrollIntoView({block:'center',behavior:still?'auto':'smooth'});
  try{await reel.play();reel.focus({preventScroll:true})}catch{if(reel.paused)rest()}
});
reel.addEventListener('ended',()=>{if(document.fullscreenElement)document.exitFullscreen();if(reel.webkitDisplayingFullscreen)reel.webkitExitFullscreen();reel.load();rest()});                    /* back to the still picture and its button */
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&document.pictureInPictureElement!==reel&&!document.fullscreenElement)reel.pause()}).observe(stand);
