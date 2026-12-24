'use strict';
/* opening: scrolling turns the plan into the place, then the evening comes */
const hero=$('.hero'),site=$('.site'),cv=$('canvas',site),plan=$('.plan',site),flat=$('.flat',site),lab=$('.lab',site),steps=$$('.step span'),head=$('.head'),go=$('.go');
const upright=matchMedia('(max-width:760px),(max-aspect-ratio:1/1)'); let gl,U,ready=0;                                                                    /* ready: 1 = the day picture is there, 2 = the evening too */
const load=s=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=s});
const VS='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}';
const FS=`precision highp float;uniform sampler2D D,E,O;uniform float p,q,f;varying vec2 v;
void main(){
  float t=texture2D(O,v).r,a=smoothstep(0.,1.,clamp((p*1.12-t)/.09,0.,1.));
  vec3 c=texture2D(D,v).rgb;
  if(q>0.)c=mix(c,texture2D(E,v).rgb,smoothstep(t*.5,t*.5+.5,q));
  c*=1.-.3*smoothstep(.3,.72,length((v-vec2(.505,.5))*vec2(1.,.72)));
  a*=mix(1.,smoothstep(0.,.17,1.-v.y)*smoothstep(0.,.12,v.y),f);
  gl_FragColor=vec4(c*a,a);
}`;
async function setup(){
  gl=!still&&cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false}); if(!gl)return;
  const w=innerWidth<760?1600:2720,pic=async t=>{try{return await load(url('top',t,w))}catch{return load(`pics/top-${t}-1600.jpg`)}};
  const [o,d]=await Promise.all([load('order.png'),pic('day')]),P=gl.createProgram();
  for(const [k,s] of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(P,x)}
  gl.bindAttribLocation(P,0,'a'); gl.linkProgram(P); if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error('shader'); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  U=Object.fromEntries(['p','q','f','D','E','O'].map(k=>[k,gl.getUniformLocation(P,k)]));
  const tex=(i,g,k)=>{
    gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,g);
    for(const m of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,m,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.uniform1i(U[k],i);
  };
  tex(0,d,'D'); tex(1,d,'E'); tex(2,o,'O');
  document.documentElement.classList.add('gl'); ready=1; size();
  pic('eve').then(e=>{tex(1,e,'E');ready=2;draw()});
}
function size(){
  if(!ready)return;
  const r=site.getBoundingClientRect(),k=Math.min(devicePixelRatio,2720/r.width);
  cv.width=r.width*k; cv.height=r.height*k; gl.viewport(0,0,cv.width,cv.height);
}
let last=scrollY,pos=0,run=0;
/* the button: plays the opening by scrolling for the reader, can be paused, and at the end leads on to the first chapter */
function say(){const k=pos>.965?'tour':run?'pause':pos>.02?'on':'go',x=$('span',go);if(go.dataset.s===k)return;go.dataset.s=k;x.dataset.k=k;x.textContent=T[k][lang]}
function halt(){if(run){cancelAnimationFrame(run);run=0;say()}}
function play(){
  const end=hero.offsetHeight-innerHeight; if(still)return scrollTo({top:end,behavior:'instant'});
  let y=scrollY,v=0,t0=performance.now();
  const step=t=>{
    if(Math.abs(scrollY-y)>60)return halt();                                                                /* moved by the scroll bar or a link */
    const d=Math.min(.05,Math.max(0,(t-t0)/1000)); t0=t; v=Math.min(1,v+d/.7); y=Math.min(end,y+v*d*end/9.5);        /* nine and a half seconds from the plan to the evening */
    scrollTo({top:y,behavior:'instant'}); if(y<end)run=requestAnimationFrame(step);else halt();
  };
  run=requestAnimationFrame(step); say();
}
go.addEventListener('click',()=>{const k=go.dataset.s;k==='tour'?$('#plan').scrollIntoView():k==='pause'?halt():play()});
for(const k of['wheel','touchstart','pointerdown','keydown'])addEventListener(k,e=>{if(!go.contains(e.target))halt()},{passive:true});              /* whoever scrolls takes over */
function draw(){
  const s=clamp(scrollY/(hero.offsetHeight-innerHeight)),small=upright.matches; let p=ease(s,.03,.5)*.35+clamp((s-.03)/.47)*.65,q=ready===2?clamp((s-.66)/.26):0; if(p>.999)p=1;
  if(ready){gl.uniform1f(U.p,p);gl.uniform1f(U.q,q);gl.uniform1f(U.f,small?1:0);gl.drawArrays(gl.TRIANGLES,0,3)}else flat.style.opacity=p;
  plan.style.visibility=p===1&&!small?'hidden':'';
  const k=small?0:ease(p,.16,.5); site.parentNode.style.setProperty('--shade',(k*(1-.5*q)).toFixed(3)); head.style.setProperty('--hc',[36,39,44].map((a,i)=>Math.round(a+([246,240,234][i]-a)*k)).join(' '));
  site.parentNode.classList.toggle('lit',k>.5); pos=s; say(); lab.classList.toggle('on',s>.5); const n=s<.27?0:q<.45?1:2; steps.forEach((x,i)=>x.classList.toggle('on',i===n));
}
const bar=$('.bar'); let raf=0;
addEventListener('scroll',()=>{
  if(Math.abs(scrollY-last)>6){bar.classList.toggle('off',scrollY>last&&scrollY>innerHeight*.4);last=scrollY}
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(scrollY<hero.offsetHeight)draw()});
},{passive:true});
addEventListener('resize',()=>{size();draw()});
draw(); setup().then(draw).catch(()=>{ready=0;gl=null;document.documentElement.classList.remove('gl');draw()});
