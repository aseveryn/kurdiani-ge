// All surfaces. Light is not computed here: Blender measured it (../model/webbake.py). x east, y up, -z north; the middle lies between the two towers.
import * as THREE from 'three';
const one=c=>{const t=new THREE.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t;},pic=()=>({value:one([128,128,128,255])});
// eve: 0 day, 1 evening; use: parking, offices, homes, shops, how strongly each is shown; k..: how bright the brightest point of a picture is, by day and in the evening
export const PICS=['sky','near','mid','tops','tower','walls','base']; const cap=n=>'k'+n[0].toUpperCase()+n.slice(1);
export const U={eve:{value:0},use:{value:new THREE.Vector4()},sun:{value:new THREE.Vector3()},mistK:{value:new THREE.Vector2(330,850)}};
for(const n of PICS){ U[n+'D']=pic(); U[n+'E']=pic(); U[cap(n)]={value:new THREE.Vector2(1,1)}; }
export const COMMON=`
uniform float eve; uniform vec4 use; uniform sampler2D ${PICS.map(n=>n+'D,'+n+'E').join(',')}; uniform vec2 ${PICS.map(cap).join(',')}; uniform vec3 sun; uniform vec2 mistK;
#define sunC (vec3(1.91,1.595,1.184)*(1.-eve))
#define ambD mix(vec3(.42,.50,.62),vec3(.105,.125,.20),eve)
vec3 two(sampler2D a,sampler2D b,vec2 u,vec2 k){ vec3 d=vec3(0.),e=d; if(eve<1.){ d=texture2D(a,u).rgb; d*=d*k.x; } if(eve>0.){ e=texture2D(b,u).rgb; e*=e*e*k.y; } return mix(d,e,eve); }          // squares by day, cubes in the evening, when lamps are a hundred times brighter than the rest
vec3 twoL(sampler2D a,sampler2D b,vec2 u,float l,vec2 k){ vec3 d=vec3(0.),e=d; if(eve<1.){ d=textureLod(a,u,l).rgb; d*=d*k.x; } if(eve>0.){ e=textureLod(b,u,l).rgb; e*=e*e*k.y; } return mix(d,e,eve); }
vec3 skyAt(vec3 d,float l){ vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,.004,1.))/3.1415927); return twoL(skyD,skyE,u,l,kSky); }
vec3 mist(vec3 d){ vec3 a=skyAt(normalize(vec3(d.x,.06,d.z)),5.); return mix(a,vec3(dot(a,vec3(.3,.5,.2)))*vec3(1.04,1.,.94),.40*(1.-eve))*mix(.80,.62,eve); }          // the city ends in a pale haze, the same one that lies under the sky
vec3 skyMist(vec3 d,float l){ return mix(mist(d),skyAt(d,l),smoothstep(.0,.20,d.y)); }
vec3 env(vec3 d,float l){ return mix(mix(vec3(.30,.285,.26),vec3(.060,.055,.062),eve),skyMist(vec3(d.x,abs(d.y),d.z),l),smoothstep(-.16,.03,d.y)); }          // what glass mirrors: sky above, roofs and streets below
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float shown(){ return max(max(use.x,use.y),max(use.z,use.w)); }
const vec3 AMBER=vec3(.90,.44,.055);
// storeys as in the file: shops below 6 m, parking 2 to 6, offices 7 to 9, homes above. What is not shown turns pale; hue: how much of the colour a surface takes
vec3 mark(vec3 c,vec3 w,float hue){ float a=shown(); if(a<=0.)return c; float r=min(distance(w.xz,vec2(-18.437,4.918)),distance(w.xz,vec2(18.435,-4.961))),y=w.y,on=r<6.4&&y>90.?0.:y<5.97?use.w:y<22.47?use.x:y<32.37?use.y:use.z,l=dot(c,vec3(.3,.55,.15)); vec3 off=mix(mix(vec3(l),c,.25),mist(normalize(w-cameraPosition)),mix(.26,.20,eve)); return mix(mix(c,off,a*(1.-on/max(a,.001))),AMBER*(l*1.45+mix(.10,.03,eve)),on*hue); }
vec3 far(vec3 c,vec3 w){ vec3 v=w-cameraPosition; return mix(c,mist(normalize(v)),max(max(smoothstep(mistK.x,mistK.y,length(w.xz)),1.-exp(-length(v)/7000.)),shown()*.16)); }
void done(vec3 c,float a){ gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 q=gl_FragColor.rgb; q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,1.06); q=clamp(q,0.,1.); q=mix(q,q*q*(3.-2.*q),.34); gl_FragColor.rgb=q+(h21(gl_FragCoord.xy)-.5)/255.;          // the contrast of the pictures, and a grain nobody sees against stripes in the sky
}`;
// iL: a floor that repeats: how much higher it lies, how much further up on the light picture
const VERT=`varying vec3 vW,vN; varying vec2 vU,vV; attribute vec2 uv2;
#ifdef REPEAT
attribute vec2 iL;
#else
const vec2 iL=vec2(0.);
#endif
void main(){ vU=uv; vV=uv2+vec2(0.,iL.y);
#ifdef STRIP
  vU.y+=iL.y;
#endif
#ifdef PANE
  vU.y+=iL.x;
#endif
  vec4 w=vec4(position+vec3(0.,iL.x,0.),1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const HEAD=COMMON+`varying vec3 vW,vN; varying vec2 vU,vV;`;
const make=(frag,opt={})=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VERT,fragmentShader:HEAD+frag,...opt});
// windows of the houses around: only in the evening, a few of them, small and warm
const WINDOWS=`if(eve>0.){ vec3 T=normalize(cross(vec3(0.,1.,0.),N)); vec2 g=vec2(dot(vW,T)/3.3,vW.y/3.05),i=floor(g),f=abs(fract(g)-.5),w=fwidth(g); float s=floor(dot(vW,N)*.5),r=h21(i+vec2(s*7.3,s*3.1)),m=(1.-smoothstep(.17-w.x*.5,.17+w.x*.5,f.x))*(1.-smoothstep(.22-w.y*.5,.22+w.y*.5,f.y)),k=clamp(1.2-max(w.x,w.y)*1.3,0.,1.); c+=eve*mix(vec3(1.,.55,.24),vec3(1.,.76,.48),fract(r*37.))*.40*mix(.022,m*step(r,.15)*(.35+.65*fract(r*91.)),k); }`;
// painted panels, stone, plaster: the measured light already holds the colour
export const lit=(map,{gloss=0,tone='c',rep=false,own=false,win=false}={})=>make(`void main(){ vec3 c=two(${map}D,${map}E,vec2(vU.x,1.-vU.y),${cap(map)}); vec3 V=normalize(vW-cameraPosition),N=normalize(vN); float f=pow(1.-abs(dot(V,N)),5.); c=${tone}; c+=${gloss.toFixed(3)}*(.03+.5*f)*env(reflect(V,N),4.); ${win?WINDOWS:''} ${own?'c=mark(c,vW,.86);':'c=far(c,vW);'} done(c,1.); }`,{side:THREE.DoubleSide,defines:rep?{REPEAT:'',STRIP:''}:{}});
// ground, streets and roofs: pictures taken straight from above, fine near the towers, coarser further out
export const above=()=>make(`void main(){ float r=max(abs(vW.x),abs(vW.z)),a=smoothstep(104.,117.,r); vec3 c=vec3(0.); vec2 n=vW.xz/240.+.5,m=vW.xz/1800.+.5; if(a<1.)c+=(1.-a)*two(nearD,nearE,n,kNear); if(a>0.)c+=a*two(midD,midE,m,kMid); done(far(c*CITY,vW),1.); }`.replace('CITY','mix(vec3(1.),vec3(.60,.585,.565),smoothstep(38.,90.,length(vW.xz)))'),{side:THREE.DoubleSide});
// terraces under the glass roofs and the lids of the shafts
export const terrace=()=>make(`void main(){ done(mark(two(topsD,topsE,vW.xz/80.+.5,kTops),vW,0.),1.); }`,{side:THREE.DoubleSide});
export const bars=()=>make(`void main(){ vec3 N=normalize(vN); done(mark(vec3(.80,.81,.80)*(sunC*max(0.,dot(N,sun))*.8+ambD*(.55+.45*N.y)),vW,0.),1.); }`);
// a window: the sky in it, a room behind it. vU: metres along the wall and height; vV: the place on the light picture
export const pane=({rep=false,shop=false}={})=>make(`
  void main(){ vec3 V=normalize(vW-cameraPosition),N=normalize(vN); if(dot(V,N)>0.)N=-N; vec3 T=normalize(cross(vec3(0.,1.,0.),N)); float su=sign(dot(vec3(dFdx(vU.x),dFdy(vU.x),0.),vec3(dFdx(dot(vW,T)),dFdy(dot(vW,T)),0.))); T*=su==0.?1.:su;
    float H=${shop?'3.9':'2.7'},W=${shop?'9.6':'4.8'},D=${shop?'9.':'5.2'},z=${shop?'vU.y':'mod(vU.y,3.3)'},cell=floor(vU.x/W); vec2 id=vec2(cell,${shop?'1.':'floor(vU.y/3.3)'}); float r=h21(id+3.7),r2=h21(id*1.7+9.1);
    vec3 p=vec3(vU.x-cell*W,clamp(z,0.,H),0.),d=vec3(dot(V,T),V.y,max(-dot(V,N),.02)); vec3 t=(vec3(d.x>0.?W:0.,d.y>0.?H:0.,D)-p)/(d+vec3(1e-5)); float k=min(t.x,min(t.y,t.z)); vec3 q=p+d*k;
    vec3 L=${shop?'vec3(.55,.56,.56)*(1.-eve)':'vec3(0.)'},day=L,lamp=${shop?'vec3(1.5,1.02,.60)*eve':'vec3(0.)'}; ${shop?'':'vec2 at=vec2(vV.x,1.-vV.y); if(eve<1.){ L=texture2D(towerD,at).rgb; L*=L*kTower.x/.55; day=textureLod(towerD,at,4.).rgb; day*=day*kTower.x/.55; } if(eve>0.){ lamp=texture2D(towerE,at).rgb; lamp*=lamp*lamp*kTower.y/.55*eve; } L*=1.-eve; day*=1.-eve;'}          // lamp: how bright this window is in the evening, measured from outside
    vec3 wall=mix(vec3(.62,.60,.56),vec3(.50,.44,.38),r),c=k==t.y?(d.y>0.?vec3(.66):mix(vec3(.32,.27,.22),vec3(.46,.43,.39),r2)):k==t.z?wall*.9:wall; float open=exp(-q.z/3.1); c*=(day*.36+vec3(.025,.022,.018)*(1.-eve*.7))*(.10+.90*open)+lamp*vec3(3.5,2.75,1.95);
    c=mix(c,vec3(.10,.09,.08)*(1.-.6*eve+lamp),.6*step(k,t.z)*step(t.z,k)*step(q.y,.9)*step(.3,fract(q.x*.31+r))); ${shop?'c+=vec3(.10,.075,.045)*(1.-.6*step(q.y,2.6))*(1.+2.*eve);':`float x=p.x/W,cu=step(.45,r2)*max(smoothstep(.30*r+.02,.30*r,x),smoothstep(1.-.34*r2-.02,1.-.34*r2,x)); if(r>.86)cu=1.; c=mix(c,vec3(.66,.64,.60)*(.82+.18*sin(vU.x*24.))*(L*.62+.02*(1.-eve*.6)+lamp*vec3(1.65,1.28,.9)),cu*.9);          // curtains`}
    float w=fwidth(vU.x),m=abs(fract(vU.x/1.6+.5)-.5)*1.6,fr=1.-smoothstep(.035,.035+w,m); fr=max(fr*min(1.,.07/w),1.-smoothstep(.06,.06+fwidth(z),min(z,H-z)));
    float f=.055+.945*pow(1.-abs(dot(V,N)),5.); vec3 R=reflect(V,normalize(N+(vec3(ns(vU*.9),ns(vU*.8+7.),ns(vU*.7+3.))-.5)*.018)); float open2=${shop?'.6':'mix(clamp(dot(day,vec3(.5)),.30,1.),.8,eve)'}; c=c*(1.-f)*vec3(.80,.86,.86)+env(R,1.)*f*mix(.45,1.,open2)+sunC*pow(max(dot(R,sun),0.),900.)*8.*step(.6,dot(L,vec3(.33)));
    c=mix(c,vec3(.055)*(L+.2*(1.-.7*eve)+lamp*.6),fr*.9); done(mark(c,vW,.55),1.); }`,{side:THREE.DoubleSide,defines:{PANE:'',...(rep?{REPEAT:''}:{})}});
// the sloping blue glass
export const roof=()=>make(`void main(){ vec3 V=normalize(vW-cameraPosition),N=normalize(vN); if(dot(V,N)>0.)N=-N; float f=.10+.90*pow(1.-abs(dot(V,N)),5.); vec3 R=reflect(V,N),s=env(R,1.5)*f*vec3(.80,.94,1.08)+vec3(.09,.24,.44)*mix(.46,.045,eve)+sunC*pow(max(dot(R,sun),0.),700.)*6.; float a=clamp(f+mix(.42,.20,eve),0.,1.); done(mark(s/a,vW,0.),a); }`,{transparent:true,depthWrite:false,side:THREE.DoubleSide});
export function dome(){ const m=new THREE.Mesh(new THREE.SphereGeometry(4000,48,32),new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,fragmentShader:COMMON+`varying vec3 vP; void main(){ vec3 d=normalize(vP); vec2 j=vec2(h21(gl_FragCoord.xy+3.1),h21(gl_FragCoord.yx+7.7))-.5; float a=j.x*.17; d=vec3(d.x*cos(a)-d.z*sin(a),d.y+j.y*.06*smoothstep(.0,.1,d.y),d.x*sin(a)+d.z*cos(a)); done(skyMist(normalize(d),0.),1.); }`,side:THREE.BackSide,depthWrite:false})); m.frustumCulled=false; m.renderOrder=-1; return m; }
// trees are pictures that turn to the viewer (../../church/model/webtrees.py: 8 sides, 3 heights of view, blended so that nothing jumps); outside the garden they are paler, like the houses
export function trees(T,map,D){ const n=D.n,P=new Float32Array(n*4),I=new Float32Array(n*4),B=new Float32Array(n); let i=0; for(const [k,c] of D.kinds){ const q=T.kinds[k]; for(let e=i+c;i<e;i++){ const [x,y,z,s,r,v,a]=D.data.subarray(i*7,i*7+7); P.set([x,y+q.h/2*s,z,q.R/.97*s],i*4); I.set([q.row,r,v,a],i*4); B[i]=.88+((i*37)%100)/100*.24; } }
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4)); g.setAttribute('iI',new THREE.InstancedBufferAttribute(I,4)); g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,1)); g.instanceCount=n;
  const m=new THREE.ShaderMaterial({uniforms:{...U,map:{value:map},grid:{value:new THREE.Vector2(T.cols,T.rows)}},alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,          // the canvas itself stays opaque, or the page shines through the edges
    vertexShader:`attribute vec4 iP,iI; attribute float iB; uniform vec2 grid; varying vec2 vA,vB,vC,vD,vQ,vV,vM; varying vec3 vR,vO,vF,vW; varying float vT;
      void main(){ vec3 d=normalize(cameraPosition-iP.xyz); float e=clamp(asin(clamp(d.y,-1.,1.)),0.,1.12),r=e<.5?e/.5:1.+(e-.5)/.62; float a=mod((atan(d.x,d.z)-iI.y)/6.2831853*8.+16.,8.),a0=floor(a),a1=mod(a0+1.,8.),r0=min(floor(r),1.); vM=vec2(smoothstep(.2,.8,a-a0),smoothstep(.15,.85,r-r0));
        vec2 q=vec2(position.x,-position.y)*.985*.5+.5; q.y+=iI.x; vA=(q+vec2(r0*8.+a0,0.))/grid; vB=(q+vec2(r0*8.+a1,0.))/grid; vC=(q+vec2((r0+1.)*8.+a0,0.))/grid; vD=(q+vec2((r0+1.)*8.+a1,0.))/grid; vQ=position.xy;
        vec3 R=normalize(vec3(d.z,0.,-d.x)+vec3(1e-5,0.,0.)),O=normalize(cross(d,R)); vR=R; vO=O; vF=d; vV=iI.zw; vT=iB; vW=iP.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+(R*position.x+O*position.y)*iP.w,1.); }`,
    fragmentShader:COMMON+`uniform sampler2D map; varying vec2 vA,vB,vC,vD,vQ,vV,vM; varying vec3 vR,vO,vF,vW; varying float vT;
      void main(){ vec4 p=mix(mix(texture2D(map,vA),texture2D(map,vB),vM.x),mix(texture2D(map,vC),texture2D(map,vD),vM.x),vM.y); float a=clamp((p.a-.42)/max(fwidth(p.a),.06)+.5,0.,1.); if(a<.06)discard; float q=min(1.,dot(vQ,vQ)*1.5); vec3 N=normalize(vR*vQ.x+vO*vQ.y+vF*sqrt(1.-q)+vec3(0.,.25,0.)); float w=max(0.,dot(N,sun)*.62+.38);
        vec3 b=p.rgb*p.rgb; float pale=smoothstep(45.,85.,length(vW.xz)); b=mix(b,mix(vec3(dot(b,vec3(.3,.6,.1))),b,.62)*1.5+.018,pale); vec3 L=sunC*w*w*1.05*vV.x*.9+ambD*(.25+.75*vV.y)*(.6+.4*N.y); if(eve>0.){ float r=max(abs(vW.x),abs(vW.z)); L+=eve*(r<110.?twoL(nearD,nearE,vW.xz/240.+.5,3.,kNear):twoL(midD,midE,vW.xz/1800.+.5,2.,kMid))*vec3(1.5,1.35,1.)*(.75-.5*vQ.y); }          // in the evening the lit street shines up into the crowns
         done(far(b*vec3(.74,.72,.66)*vT*L,vW),a); }`});
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; return o; }
// the spiral ramp round each shaft and the two levels below ground: seen through the walls, like the drawing on the page. Their depth and one turn a storey are a scheme, the file has neither
export function ramp(outline){ const g=new THREE.Group(),A=[[-18.437,4.918,1],[18.435,-4.961,-1]],R=9.5,W=.62,N=64,P=[],K=[],I=[];
  for(const [cx,cz,s] of A){ const n=8*N,o=P.length/3; for(let i=0;i<=n;i++){ const t=-2+i/N,a=s*t*2*Math.PI+1.2,h=t*3.3+.3; for(const e of[-1,1]){ P.push(cx+Math.cos(a)*R,h+e*W,cz+Math.sin(a)*R); K.push(Math.cos(a),Math.sin(a),i/n,e); } if(i<n){ const b=o+i*2; I.push(b,b+1,b+2,b+1,b+3,b+2); } } }
  const b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); b.setAttribute('k',new THREE.Float32BufferAttribute(K,4)); b.setIndex(I); const opt={uniforms:U,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide};
  g.add(new THREE.Mesh(b,new THREE.ShaderMaterial({...opt,vertexShader:`attribute vec4 k; varying vec4 vK; varying float vF; void main(){ vK=k; vF=dot(normalize(cameraPosition.xz-position.xz),k.xy); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,fragmentShader:COMMON+`varying vec4 vK; varying float vF; void main(){ float a=smoothstep(vK.z-.02,vK.z+.02,use.x*1.04)*mix(.34,1.,smoothstep(-.35,.35,vF)); if(a<.01)discard; done(vec3(1.,.40,.03)*mix(1.35,1.,eve),a); }`})));
  const n=outline.length/2,F=[],E=[],J=[]; for(const d of[-3.3,-6.6]){ const o=F.length/3; for(let i=0;i<n;i++)for(const h of[.1,1.2]){ F.push(outline[i*2],d+h,outline[i*2+1]); E.push(1); } for(let i=0;i<n;i++){ const a=o+i*2,c=o+(i+1)%n*2; J.push(a,a+1,c,a+1,c+1,c); }
    const o2=F.length/3; for(let i=0;i<n;i++){ F.push(outline[i*2],d+.1,outline[i*2+1]); E.push(.24); } for(const t of THREE.ShapeUtils.triangulateShape(Array.from({length:n},(_,i)=>new THREE.Vector2(outline[i*2],outline[i*2+1])),[]))J.push(...t.map(v=>v+o2)); }
  const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute(F,3)); q.setAttribute('k',new THREE.Float32BufferAttribute(E,1)); q.setIndex(J); g.add(new THREE.Mesh(q,new THREE.ShaderMaterial({...opt,vertexShader:`attribute float k; varying float vK; void main(){ vK=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,fragmentShader:COMMON+`varying float vK; void main(){ done(vec3(1.,.40,.03)*mix(1.2,.8,eve),vK*.66*use.x); }`})));
  g.children.forEach((m,i)=>{ m.frustumCulled=false; m.renderOrder=6-i; }); g.name='ramp'; return g; }
