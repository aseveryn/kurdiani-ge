'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* language: ?lang=en, else what was chosen last, else Russian. On kurdiani.ge (root is set there) every language has an address of its own, and the address decides */
const root=document.documentElement.dataset.root||'';
function speak(l,keep){
  if(!T.name[l])return;
  document.documentElement.lang=l;document.title=T.title[l];$('#lang').value=l;
  $$('[data-k]').forEach(n=>n.textContent=T[n.dataset.k][l]);$$('[data-l]').forEach(n=>n.setAttribute('aria-label',T[n.dataset.l][l]));$$('[data-alt]').forEach(n=>n.alt=T[n.dataset.alt][l]);
  if(root)return history.replaceState(null,'',(l==='ka'?'':'/'+l)+root+location.hash);
  if(keep){try{localStorage.setItem('church-lang',l)}catch{}const u=new URL(location);u.searchParams.set('lang',l);history.replaceState(null,'',u)}
}
{let l=new URLSearchParams(location.search).get('lang');if(!l&&!root)try{l=localStorage.getItem('church-lang')}catch{}if(l&&l!==document.documentElement.lang)speak(l)}
$('#lang').addEventListener('change',e=>speak(e.target.value,true));

/* the opening: a galaxy tips towards us, its stars turn on and draw the cathedral from above, the first picture of the flight lies exactly on them, the camera comes down, the photograph and the title stay */
const sky=$('.sky'),cv=$('canvas',sky),disc=$('.disc',sky),film=$('video',sky),tall=matchMedia('(max-aspect-ratio:6/5)');let wait=0,held=false,dusk=0,hand=false;const evening=$('.end.eve img',sky);
function rest(){clearTimeout(wait);if(sky.dataset.at==='church')return;sky.dataset.at='church';if(!still&&!hand)dusk=setTimeout(async()=>{try{await evening.decode()}catch{}if(!hand&&sky.dataset.at==='church')sky.dataset.light='eve'},3600)}      /* the photograph by day, then the evening comes, unless somebody has chosen the light */
function crown(){sky.dataset.at='top';clearTimeout(wait);wait=setTimeout(fly,2700)}                      /* the picture needs 2.4 s to appear on the stars */
async function fly(){
  if(film.readyState<3&&!film.error){                                                                  /* a slow line: four more seconds, then the photograph */
    const ok=await new Promise(y=>{const t=setTimeout(()=>y(false),4000);film.addEventListener('canplay',()=>{clearTimeout(t);y(true)},{once:true})});if(sky.dataset.at!=='top')return;if(!ok)return rest()}
  try{film.currentTime=0;await film.play();if(sky.dataset.at==='top')sky.dataset.at='film';else film.pause()}catch{if(sky.dataset.at==='top')rest()}      /* a phone in low power mode does not play */
}
film.addEventListener('timeupdate',()=>{if(sky.dataset.at==='film'&&film.duration-film.currentTime<.45)rest()});film.addEventListener('ended',()=>{if(sky.dataset.at==='film')rest()});
new IntersectionObserver(([e])=>{if(sky.dataset.at!=='film')return;if(e.isIntersecting){if(held){held=false;film.play().catch(rest)}}else{held=true;film.pause()}},{threshold:.15}).observe(sky);
function load(){film.src=`${root}film/open-${tall.matches?'tall':innerWidth*devicePixelRatio>1400?'wide':'wide-1280'}.mp4`;film.load()}
function galaxy(){
  const gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl)return null;
  const N=STARS.n,M=2600,Q=620,raw=Uint8Array.from(atob(STARS.d),c=>c.charCodeAt(0)),P=new Uint16Array(raw.buffer,0,N*2),C=raw.subarray(N*4);
  let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,G=()=>Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.28318*R());
  const A=new Float32Array((N+M+Q)*10),pitch=Math.tan(17*Math.PI/180);                                   // from,to: radius and angle; colour; size, delay, kind
  for(let i=0;i<N+M+Q;i++){
    const far=i>=N&&i<N+M,haze=i>=N+M,x=far||haze?0:P[i*2]/32767.5-1,y=far||haze?0:P[i*2+1]/32767.5-1,o=i*10;let r,a;
    if(far){r=.25+2.6*Math.sqrt(R());a=6.28318*R()}
    else if(R()<(haze?.3:.17)){r=Math.abs(G())*.17+.004;a=6.28318*R()}
    else{r=Math.min(.12+-Math.log(1-R()*.985)*.36,1.5);const arm=Math.floor(R()*2)*Math.PI+(R()<.28?Math.PI/2:0),w=(.11+.07/(r+.25))*G()*(R()<.2?3.2:1);a=Math.log(r/.12)/pitch+arm+w}
    const warm=Math.exp(-r*3.2),b=far?.35+.4*R():.5+.5*R();
    if(haze){const k=Math.exp(-r*3),z=.030+.05*k;A.set([r,a,r*.45,a-2,z*(.62+.5*k),z*(.70+.12*k),z*(1.05-.45*k),26+60*R(),0,2],o);continue}
    A.set([r,a,Math.hypot(x,y),Math.atan2(y,x),far?b*.9:C[i*3]/255,far?b*.95:C[i*3+1]/255,far?b:C[i*3+2]/255,far?.7+1.2*R()*R():.75+1.5*Math.pow(R(),5),far?0:.10+.9*Math.min(1,Math.hypot(x,y)/.7)*.55+.35*R(),far?1:0],o);
  }
  const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q};
  const p=gl.createProgram();
  gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec4 q;attribute vec3 c;attribute vec3 s;uniform vec4 v;uniform vec3 k;uniform float px;varying vec4 col;
  float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
  void main(){float w=.16/(q.x+.32),t0=k.z,now=min(k.x,t0)+max(0.,k.x-t0)*.35,a=ease((k.y*2.-s.y)/1.);if(s.z>.5&&s.z<1.5)a=0.;
   float th=q.y-now*w,t1=q.y-t0*w,to=t1-mod(t1-q.w,6.2831853),g=mix(th,to-(now-t0)*0.,a),r=mix(q.x,q.z,a)*(1.-.12*sin(a*3.14159));
   float tip=mix(.42,1.,ease(k.y*1.5)),rot=mix(-.42,0.,ease(k.y*1.5));vec2 u=vec2(r*cos(g),r*sin(g)*(s.z>.5&&s.z<1.5?1.:tip));if(s.z<.5||s.z>1.5)u=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*u;
   gl_Position=vec4(v.xy+u*v.zw,0.,1.);float warm=exp(-q.x*3.4);vec3 gal=mix(vec3(.66,.76,1.),vec3(1.,.80,.56),warm);col=vec4(s.z>.5?c:mix(gal*(.62+.5*s.x),c*1.25,a),s.z>1.5?1.-ease(k.y*1.7):1.);gl_PointSize=px*(s.z>1.5?s.x:s.x*mix(1.5,1.7,a)+1.2);}`));
  gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec4 col;uniform float fade;uniform float amb;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(col.rgb*a*a*col.a*fade,1.);}`));
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null;gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,A,gl.STATIC_DRAW);
  [['q',4,0],['c',3,4],['s',3,7]].forEach(([n,k,o])=>{const l=gl.getAttribLocation(p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,40,o*4)});
  const U=n=>gl.getUniformLocation(p,n),uv=U('v'),uk=U('k'),up=U('px'),uf=U('fade');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(10/255,12/255,19/255,1);
  return(t,prog,fade)=>{
    const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio||1,2),W=Math.round(w*d),H=Math.round(h*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const b=disc.getBoundingClientRect(),s=sky.getBoundingClientRect(),cx=b.left-s.left+b.width/2,cy=b.top-s.top+b.height/2;gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(uv,cx/w*2-1,1-cy/h*2,b.width/w,b.height/h);gl.uniform3f(uk,t,prog,WAIT);gl.uniform1f(up,d*Math.min(1,Math.max(.6,b.width/1150)));
    gl.uniform1f(uf,1);gl.drawArrays(gl.POINTS,N,M);if(fade>0){gl.uniform1f(uf,fade);gl.drawArrays(gl.POINTS,0,N);if(prog<.6)gl.drawArrays(gl.POINTS,N+M,Q)}
  };
}
const WAIT=4.2,TURN=4.6,CROSS=WAIT+TURN-.5;let draw=null,run=0,born=0,shown=false;
function frame(now){
  const t=(now-born)/1000,g=Math.min(1,Math.max(0,(t-WAIT)/TURN)),f=1-Math.min(1,Math.max(0,(t-CROSS-.7)/2.2));draw(t,g,f*Math.min(1,t/1.2));
  if(t>WAIT+.6&&!shown){shown=true;sky.dataset.at='between'}if(t>CROSS&&sky.dataset.at==='between')crown();
  if(t<CROSS+3)run=requestAnimationFrame(frame);else run=0;
}
function play(){cancelAnimationFrame(run);clearTimeout(wait);clearTimeout(dusk);hand=false;sky.dataset.light='day';film.pause();shown=false;sky.dataset.at='stars';born=performance.now();run=requestAnimationFrame(frame)}
try{draw=still?null:galaxy()}catch(e){console.warn(e)}
$('.light',sky).addEventListener('click',()=>{hand=true;clearTimeout(dusk);sky.dataset.light=sky.dataset.light==='eve'?'day':'eve'});
if(still){rest();$('.again',sky).remove()}
else{
  load();tall.addEventListener('change',()=>{if(sky.dataset.at==='film'||sky.dataset.at==='top')rest();load()});
  $('.again',sky).addEventListener('click',()=>{if(draw)return play();clearTimeout(dusk);hand=false;sky.dataset.light='day';crown()});$('.skip',sky).addEventListener('click',()=>{cancelAnimationFrame(run);run=0;film.pause();rest()});
  if(draw){play();addEventListener('resize',()=>{if(!run)draw(CROSS+3,1,0)});addEventListener('visibilitychange',()=>{if(!document.hidden&&run===0&&'stars between'.includes(sky.dataset.at))play()})}
  else crown();
}

/* the light of the page follows the story: night, day, dusk, night */
const tones=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting)document.body.dataset.tone=e.target.dataset.tone}),{rootMargin:'-50% 0px -49% 0px'});$$('[data-tone]').forEach(n=>tones.observe(n));
new IntersectionObserver(([e])=>{if(e.isIntersecting)document.body.dataset.tone='night'},{rootMargin:'-50% 0px -49% 0px'}).observe(sky);
const seen=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');seen.unobserve(e.target)}}),{threshold:.3});$$('.dr').forEach(n=>seen.observe(n));
$('.frame .btn').addEventListener('click',e=>{const f=document.createElement('iframe');f.src=e.target.dataset.src+'?lang='+document.documentElement.lang;f.title=e.target.textContent;e.target.remove();$('.frame').append(f);f.focus()});
/* the film: nothing is loaded before the click; another language goes on at the same second; it stops when it is scrolled out of sight */
{const F=$('.cinema'),B=$$('[data-film]',F);let v=null,tongue='';
B.forEach(b=>b.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();const l=b.dataset.film;if(l===tongue)return void v.play().catch(()=>{});
  const at=v?v.currentTime:0,big=!navigator.connection?.saveData&&innerWidth*Math.min(2,devicePixelRatio||1)>1400,track=document.createElement('track');
  if(!v){v=document.createElement('video');v.controls=v.playsInline=true;v.addEventListener('ended',()=>{v.currentTime=0});$('.screen',F).append(v);F.classList.add('on');
    new IntersectionObserver(([x])=>{if(!x.isIntersecting&&!document.fullscreenElement&&document.pictureInPictureElement!==v)v.pause()},{threshold:0}).observe($('.screen',F))}
  tongue=l;B.forEach(x=>x===b?x.setAttribute('aria-current','true'):x.removeAttribute('aria-current'));Object.assign(track,{kind:'captions',srclang:l,label:{ru:'Русский',en:'English',ka:'ქართული'}[l],src:`${root}film/spiral-${l}.vtt`});
  v.replaceChildren(track);v.lang=l;v.src=`${root}film/spiral-${l}-${big?1920:1280}.mp4`;if(at>.5&&at<90)v.addEventListener('loadedmetadata',()=>{v.currentTime=at},{once:true});
  v.play().catch(()=>{});v.focus({preventScroll:true});v.scrollIntoView({behavior:still?'auto':'smooth',block:'center'})}))}
