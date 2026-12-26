// All surfaces. Light is not computed here: Blender measured it (../model/webbake.py), once for the day and once for the evening.
import * as THREE from 'three';
const one=c=>{const t=new THREE.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t;};
const pair=()=>({value:one([128,128,128,255])}),k=()=>({value:new THREE.Vector2(1,1)});
// shared by every surface; `eve` runs from 0 (day) to 1 (evening); k..: how bright the brightest point of a picture is, by day and in the evening
export const U={eve:{value:0},skyD:pair(),skyE:pair(),kSky:k(),nearD:pair(),nearE:pair(),kNear:k(),midD:pair(),midE:pair(),kMid:k(),farD:pair(),farE:pair(),kFar:k(),sun:{value:new THREE.Vector3(-.702,.454,.5486)},
  sunC:{value:new THREE.Color(1.91,1.595,1.184)},ambD:{value:new THREE.Color(.42,.50,.62)},ambE:{value:new THREE.Color(.125,.135,.195)}};
const COMMON=`
uniform float eve; uniform sampler2D skyD,skyE,nearD,nearE,midD,midE,farD,farE; uniform vec2 kSky,kNear,kMid,kFar; uniform vec3 sun,sunC,ambD,ambE;
vec3 two(vec3 a,vec3 b,vec2 k){ return mix(a*a*k.x,b*b*k.y,eve); }
vec3 skyAt(vec3 d,float l){ vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,.004,1.))/3.1415927); return two(textureLod(skyD,u,l).rgb,textureLod(skyE,u,l).rgb,kSky); }
vec3 sky(vec3 d){ return skyAt(d,1.); }
vec3 env(vec3 d,float l){ vec3 g=two(textureLod(midD,vec2(.5),7.).rgb,textureLod(midE,vec2(.5),7.).rgb,kMid); return mix(g,skyAt(vec3(d.x,abs(d.y),d.z),l),smoothstep(-.10,.08,d.y)); }          // what a surface mirrors: sky above, meadow below
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void done(vec3 c,float a,float d){ gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 q=gl_FragColor.rgb; q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,1.06); q=clamp(q,0.,1.); q=mix(q,q*q*(3.-2.*q),.34); gl_FragColor.rgb=q;          // the contrast of the pictures
}`;
const VERT=`varying vec3 vW,vN,vC; varying vec2 vU;
#ifdef PLATES
attribute vec3 _col;
#endif
void main(){ vU=uv; vC=vec3(1.);
#ifdef PLATES
  vC=_col*_col;
#endif
  vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const HEAD=COMMON+`varying vec3 vW,vN,vC; varying vec2 vU;`;
const make=(frag,uni={},opt={})=>new THREE.ShaderMaterial({uniforms:{...U,...uni},vertexShader:VERT,fragmentShader:HEAD+frag,...opt});
// a surface of the church: its colour (map, or the tone of each copper plate) times the stored light. metal: how much of it is mirror; rough: how soft the mirror is
export function solid({map,lD,lE,k,metal=0,rough=.6,gloss=.25,plates=false}){
  return make(`uniform sampler2D map,lD,lE; uniform vec2 kL; uniform float metal,rough,gloss;
  void main(){ vec3 a=${plates?'vC*vec3(1.06,.95,.84)':'pow(texture2D(map,vU).rgb,vec3(2.2))'}; vec3 e=texture2D(lE,vU).rgb, L=two(texture2D(lD,vU).rgb,e*sqrt(e),kL), V=normalize(vW-cameraPosition), N=normalize(vN); if(dot(V,N)>0.)N=-N; vec3 R=reflect(V,N); float nv=abs(dot(V,N));
    float open=clamp(dot(L,vec3(.33))/mix(.62,.20,eve),0.,1.), lit=(1.-eve)*smoothstep(.85,1.7,dot(L,vec3(.36,.36,.28))), f=pow(1.-nv,5.);          // open: how much of the sky reaches this spot, lit: whether the sun does
    vec3 H=normalize(sun-V); float r2=rough*rough, nh=max(dot(N,H),0.), dd=nh*nh*(r2*r2-1.)+1., S=min(r2*r2/(dd*dd)*.25/max(.25,nv*max(dot(N,sun),.1))*max(dot(N,sun),0.),9.);
    vec3 E=mix(L*.5,env(R,2.+rough*13.),open*.76);          // where the sky does not reach, the metal mirrors its lit neighbours
    vec3 c=a*L*(1.-metal)+metal*(a+(1.-a)*f)*(E*.92+L*.05)+(1.-metal)*gloss*(.04+.6*f)*E+sunC*S*lit*mix(vec3(.04*gloss),a,metal);
    done(c,1.,0.); }`,{map:{value:map||null},lD,lE,kL:k,metal:{value:metal},rough:{value:rough},gloss:{value:gloss}},{side:THREE.DoubleSide,defines:plates?{PLATES:''}:{}}); }
// meadow, paving and floor: seen straight from above in Blender, fine near the church, coarser further out; beyond that the picture taken all round from 30 m above the church
export const FAR={up:13,down:18,eye:30};
export const ground=()=>make(`
  void main(){ float r=length(vW.xz), d=distance(cameraPosition,vW); vec2 n=vW.xz/92.+.5, m=vW.xz/660.+.5; vec3 g=normalize(cross(dFdx(vW),dFdy(vW))); float up=1.;
    if(r<23.6&&abs(g.y)<.4){ if(dot(g,vW-cameraPosition)>0.)g=-g; n=vW.xz*.982/92.+.5; up=mix(clamp((max(0.,dot(g,sun))+.30)/.75,.55,1.2),.72,eve); }          // the front of a step takes the stone of the step itself
    float a=smoothstep(41.,45.5,r), b=smoothstep(296.,326.,r), s=1.; vec3 c=vec3(0.);
    if(a<1.)c+=up*(1.-a)*two(texture2D(nearD,n).rgb,texture2D(nearE,n).rgb,kNear);
    if(a>0.&&b<1.){ vec3 q=two(texture2D(midD,m).rgb,texture2D(midE,m).rgb,kMid); float w=exp(-d/90.); q*=1.+w*((ns(vW.xz*3.1)-.5)*.42+(ns(vW.xz*9.7)-.5)*.36); c+=a*(1.-b)*q; }
    if(b>0.){ vec3 e=normalize(vW-vec3(0.,${FAR.eye}.,0.)); vec2 u=vec2(.5+atan(e.x,-e.z)/6.2831853,(${FAR.up}.-degrees(asin(e.y)))/${FAR.up+FAR.down}.); vec2 x=dFdx(u),y=dFdy(u); x.x-=round(x.x); y.x-=round(y.x); vec4 t=textureGrad(farD,u,x,y); if(b>=1.){ s=clamp((t.a-.5)/max(fwidth(t.a),.08)+.5,0.,1.); if(s<.06)discard; } c+=b*two(t.rgb,textureGrad(farE,u,x,y).rgb,kFar); }
    done(c,s,d); }`,{},{side:THREE.DoubleSide,alphaToCoverage:true});
// a pane: the sky in it, the room behind it. clear: how much light goes through
export const glass=clear=>make(`uniform float clear;
  void main(){ vec3 V=normalize(vW-cameraPosition),N=normalize(vN); if(dot(V,N)>0.)N=-N; N=normalize(N+(vec3(ns(vW.xy*.7),ns(vW.yz*.7+5.),ns(vW.zx*.7+9.))-.5)*.02); float f=.05+.95*pow(1.-abs(dot(V,N)),5.); vec3 s=env(reflect(V,N),1.); float a=1.-(1.-f)*clear; done(s*f/a,a,0.); }`,{clear:{value:clear}},{transparent:true,depthWrite:false,side:THREE.FrontSide});
export const glow=(c,day,eve)=>make(`uniform vec3 c0; uniform vec2 g; void main(){ done(c0*mix(g.x,g.y,eve),1.,0.); }`,{c0:{value:new THREE.Color(...c)},g:{value:new THREE.Vector2(day,eve)}},{side:THREE.DoubleSide});
export function dome(){ const m=new THREE.Mesh(new THREE.SphereGeometry(9000,48,32),new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,fragmentShader:COMMON+`varying vec3 vP; void main(){ done(skyAt(normalize(vP),0.),1.,0.); }`,side:THREE.BackSide,depthWrite:false})); m.frustumCulled=false; m.renderOrder=-1; return m; }
export {COMMON};
