// All surfaces of the walkthrough. Light is not computed here: it comes from Blender (model/webbake.py), once for the day and once for the evening.
import * as THREE from 'three';
const one=(c)=>{const t=new THREE.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t;};
// shared by every surface; `eve` runs from 0 (day) to 1 (evening)
export const U={eve:{value:0},time:{value:0},skyD:{value:one([90,110,130,255])},skyE:{value:one([50,50,70,255])},sun:{value:new THREE.Vector3(-.828,.4226,.3687)},hazeD:{value:new THREE.Color(.347,.434,.546)},hazeE:{value:new THREE.Color(.151,.160,.231)},
  sunC:{value:new THREE.Color(1.91,1.595,1.184)},ambD:{value:new THREE.Color(.42,.50,.62)},ambE:{value:new THREE.Color(.125,.135,.195)},boost:{value:1}};
const COMMON=`
uniform float eve,time,boost; uniform sampler2D skyD,skyE; uniform vec3 sun,hazeD,hazeE,sunC,ambD,ambE;
vec3 sky(vec3 d){ vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,.004,1.))/3.1415927); vec3 a=textureLod(skyD,u,0.).rgb,b=textureLod(skyE,u,0.).rgb; return mix(a*a,b*b,eve)*4.; }
vec3 haze(vec3 c,float d){ return mix(mix(hazeD,hazeE,eve),c,exp(-max(d-700.,0.)/9000.)); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.5+ns(p*2.03+7.1)*.3+ns(p*4.1+3.7)*.2; }
void done(vec3 c,float a,float d){ gl_FragColor=vec4(haze(c,d),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 q=gl_FragColor.rgb; q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,1.12); q=clamp(q,0.,1.); q=mix(q,q*q*(3.-2.*q),.34); gl_FragColor.rgb=q;          // a little more contrast, like the look of the pictures
}`;
const VERT=`
varying vec3 vW,vN; varying vec2 vU,vL; varying vec3 vD,vE; varying vec3 vC; varying float vG;
#ifdef CORNER
attribute vec3 _day,_dusk;
#endif
#ifdef THING
attribute vec3 col; attribute vec2 paint; attribute vec2 vis; varying vec2 vV;
#endif
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vU=vec2(uv.x,1.-uv.y); vL=uv; vC=vec3(1.); vG=0.; vD=vE=vec3(0.);
#ifdef USE_UV1
  vL=uv1;
#endif
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
#ifdef CORNER
  vD=_day*_day*4.; vE=_dusk*_dusk*4.;
#endif
#ifdef THING
  vC=mix(col,instanceColor,paint.x); vG=paint.y; vV=vis;
#endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w;
#ifdef FARONLY
  if(distance(cameraPosition,instanceMatrix[3].xyz)<FARONLY)gl_Position=vec4(2.,2.,2.,0.);
#endif
}`;
const HEAD=COMMON+`varying vec3 vW,vN; varying vec2 vU,vL; varying vec3 vD,vE; varying vec3 vC; varying float vG;`;
const make=(frag,uni={},defs={},opt={})=>new THREE.ShaderMaterial({uniforms:{...U,...uni},defines:defs,vertexShader:VERT,fragmentShader:HEAD+frag,...opt});
const LIGHT=`uniform sampler2D lD,lE; vec3 light(vec2 u){ vec3 a=texture2D(lD,u).rgb,b=texture2D(lE,u).rgb; return mix(a*a,b*b,eve)*4.; }`;
// a building surface: its colour or pattern, times the stored light. gloss: how much sky it mirrors
export function solid(o){ const {color=[.6,.6,.6],map,size=[1,1],lD,lE,gloss=0,corner=false}=o;
  return make(`${corner?'':LIGHT} uniform vec3 color; uniform vec2 size; uniform float gloss; ${map?'uniform sampler2D map;':''}
  void main(){ vec3 a=${map?'texture2D(map,vec2(vU.x/size.x,1.-vU.y/size.y)).rgb':'color'}; float d=distance(cameraPosition,vW); vec3 L=${corner?'mix(vD,vE,eve)':'light(vL)'}; vec3 c=a*L*mix(1.,boost,eve);
    if(gloss>0.){ vec3 V=normalize(vW-cameraPosition),N=normalize(vN); if(dot(V,N)>0.)N=-N; float f=gloss*(.04+.96*pow(1.-abs(dot(V,N)),5.)); c=mix(c,sky(reflect(V,N))*min(1.,dot(L,vec3(.8))),f); } done(c,1.,d); }`,
  {color:{value:new THREE.Color(...color)},size:{value:new THREE.Vector2(...size)},gloss:{value:gloss},...(map?{map:{value:map}}:{}),...(corner?{}:{lD,lE})},corner?{CORNER:''}:{USE_UV1:''},{side:THREE.DoubleSide}); }
// the ground: painted map near the resort (map), colour and light in one picture further out
export function ground(o){ const {map,lD,lE,grass,stone}=o;
  return make(`${LIGHT} uniform sampler2D map,grass,stone; uniform vec3 mg,ms;
  void main(){ float d=distance(cameraPosition,vW); vec3 c=${map?'texture2D(map,vL).rgb*light(vL)':'light(vL)'}; float k=exp(-d/26.), f=exp(-d/130.);
    ${map?`vec3 a=texture2D(map,vL).rgb; float green=smoothstep(1.02,1.22,a.g/max(a.r,.001)); vec3 g=texture2D(grass,vW.xz*.45).rgb/mg, s=texture2D(stone,vW.xz*.55).rgb/ms; c*=mix(vec3(1.),mix(mix(vec3(1.),s,.35),g,green),k*.85);`:''}
    c*=1.+(fbm(vW.xz*1.3)-.5)*.5*f+(fbm(vW.xz*.11)-.5)*.22*(1.-f)*exp(-d/900.); done(c,1.,d); }`,
  {map:{value:map||null},grass:{value:grass||null},stone:{value:stone||null},mg:{value:o.mg||new THREE.Color(1,1,1)},ms:{value:o.ms||new THREE.Color(1,1,1)},lD,lE},{}); }
// a window: the sky in it, the room behind it
export const glass=(tint,back,bars=0)=>make(`uniform vec3 tint; uniform float back;
  void main(){ vec3 V=normalize(vW-cameraPosition),N=normalize(vN); if(dot(V,N)>0.)N=-N; vec2 pn=floor(vU/vec2(1.66,3.44)); N=normalize(N+(vec3(h21(pn),h21(pn+3.),h21(pn+7.))-.5)*.022); vec3 R=reflect(V,N); float f=.05+.95*pow(1.-abs(dot(V,N)),5.); vec3 s=sky(vec3(R.x,abs(R.y),R.z))*(R.y<0.?.32:1.); float d=distance(cameraPosition,vW);
    float a=clamp(f+back,0.,1.); vec3 c=(s*f+tint*mix(ambD,ambE,eve)*back)/a;
    ${bars?'vec2 b=vec2(vW.x*.93-vW.z*.37,-vW.x*.37-vW.z*.93)/2.2; float w=max(fwidth(b.x),fwidth(b.y)); vec2 e=abs(fract(b)-.5); float r=smoothstep(.484-w,.484+w,max(e.x,e.y)); c=mix(c,vec3(.7)*mix(ambD*1.6,ambE*1.6,eve),r); a=mix(a,1.,r);':''}
    done(c,a,d); }`,{tint:{value:new THREE.Color(...tint)},back:{value:back}},{},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
// pools and lake: moving waves, the sky on top, by day a net of light on the bottom, in the evening the pool lamps
export const water=(lake)=>make(`
  float hgt(vec2 p){ return fbm(p*${lake?'.55':'1.1'}+time*vec2(.10,.07))+.45*ns(p*${lake?'2.1':'4.2'}-time*vec2(.42,.3)); }
  void main(){ vec3 V=normalize(vW-cameraPosition); float d=distance(cameraPosition,vW); vec2 p=vW.xz; float e=.06+d*.0035,m=${lake?'.035':'.10'}/(1.+d*.02); float h=hgt(p); vec3 N=normalize(vec3((h-hgt(p+vec2(e,0)))/e*m,1.,(h-hgt(p+vec2(0,e)))/e*m)); if(abs(vN.y)<.5){N=normalize(vN);}
    float f=.02+.98*pow(1.-max(0.,dot(-V,N)),5.); vec3 R=reflect(V,N); R.y=abs(R.y); vec3 s=sky(R); ${lake?'s=mix(vec3(.045,.062,.030)*mix(sunC*.30+ambD,ambE*1.6,eve),s,smoothstep(.10,.34,R.y+.05*ns(p*.35)));      // the far bank and its trees\n    ':''}vec2 q=p+N.xz*1.6-V.xz/max(.2,-V.y)*${lake?'0.':'1.1'};
    ${lake?'vec3 c=vec3(.021,.042,.030)*mix(sunC*.42+ambD,ambE*1.6,eve);':`float n=abs(fbm(q*1.5+time*.16)-fbm(q*1.5+9.-time*.13)); float net=pow(1.-smoothstep(0.,.16,n),2.)*exp(-d/55.); vec2 t=abs(fract(q)-.5); float w=fwidth(q.x)+.004; float tile=max(smoothstep(.48-w,.48+w,t.x),smoothstep(.48-w,.48+w,t.y))*exp(-d/22.);
    vec3 b=mix(vec3(.035,.38,.46),vec3(.42,.80,.80),net*.24); b=mix(b,vec3(.02,.24,.32),tile*.16); vec3 c=b*mix(sunC*.40+ambD*.85,vec3(.27,.34,.40),eve);`}
    float gl=pow(max(0.,dot(R,sun)),${lake?'900.':'1400.'})*14.*(1.-eve); done(mix(c,s,f*${lake?'.92':'.58'})+sunC*gl,1.,d); }`,{},{},{side:THREE.DoubleSide});
// the falls: sheets of water that leave the edge slowly and fall faster and faster
export const fall=()=>make(`
  void main(){ float d=distance(cameraPosition,vW); float drop=max(0.,vU.y), u=vU.x; float T=(sqrt(.56+19.62*drop)-.75)/9.81, t=time-T; float a=fbm(vec2(u*7.,t*3.1)), b=ns(vec2(u*26.+a*2.,t*7.)), k=clamp(drop/2.2,0.,1.);
    float s=smoothstep(.36-.05*k,.70,a*.62+b*.5); float foam=smoothstep(.72,1.,k)*(.45+.55*ns(vec2(u*9.,time*5.))); float al=clamp(.16+.72*s+foam*.7,0.,.95); vec3 c=vec3(.80,.88,.90)*mix(sunC*.30+ambD*1.05,ambE*2.4+vec3(.10,.09,.06),eve)*(.62+.5*s+.3*foam); done(c,al,d); }`,{},{},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
export const glow=(c,day,eve)=>make(`uniform vec3 c0; uniform vec2 g; void main(){ done(c0*mix(g.x,g.y,eve),1.,distance(cameraPosition,vW)); }`,{c0:{value:new THREE.Color(...c)},g:{value:new THREE.Vector2(day,eve)}},{},{side:THREE.DoubleSide});
export const veil=(c,k)=>make(`uniform vec3 c0; uniform float k; void main(){ done(c0*mix(sunC*.45+ambD,ambE*2.,eve),k,distance(cameraPosition,vW)); }`,{c0:{value:new THREE.Color(...c)},k:{value:k}},{},{transparent:true,depthWrite:false,side:THREE.DoubleSide});
export const canvas=(c)=>make(`uniform vec3 c0; void main(){ vec3 N=normalize(vN); float n=abs(dot(N,sun)); done(c0*mix(sunC*(.25+.5*n)+ambD,ambE*1.6,eve),1.,distance(cameraPosition,vW)); }`,{c0:{value:new THREE.Color(...c)}},{},{side:THREE.DoubleSide});
// chairs, cars, people: vis tells whether the sun and how much of the sky reaches them
export const thing=(far=0)=>make(`varying vec2 vV; void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; float d=distance(cameraPosition,vW),up=.5+.5*N.y; vec3 D=sunC*max(0.,dot(N,sun))*vV.x+ambD*(.25+.75*vV.y)*(.45+.55*up), E=ambE*(.3+.7*vV.y)*(.5+.5*up)+vec3(.30,.19,.09)*(1.-vV.y*.75)*.8; vec3 c=vC*mix(D,E*1.05,eve); vec3 V=normalize(vW-cameraPosition); float f=.05*pow(1.-abs(dot(V,N)),3.); done(mix(c,sky(reflect(V,N)),f)+vG*vec3(1.,.66,.34)*mix(.6,9.,eve),1.,d); }`,{},{THING:'',...(far?{FARONLY:far.toFixed(1)}:{})},{side:THREE.DoubleSide});
export function dome(){ const m=new THREE.Mesh(new THREE.SphereGeometry(30000,48,32),new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,fragmentShader:COMMON+`varying vec3 vP; void main(){ vec3 d=normalize(vP); vec3 c=sky(d); c=mix(mix(hazeD,hazeE,eve),c,smoothstep(-.012,.004,d.y)); done(c,1.,0.); }`,side:THREE.BackSide,depthWrite:false,depthTest:true})); m.frustumCulled=false; m.renderOrder=-1; return m; }
export {COMMON};
