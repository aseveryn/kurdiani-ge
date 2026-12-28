// All surfaces. Light is not computed here: Blender measured it (../model/webbake.py). x east, y up, -z north; the middle is the middle of the house, y = 0 the ground floor. The shore runs along z, the sea lies in the west.
import * as THREE from 'three';
const one=c=>{const t=new THREE.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t;},pic=()=>({value:one([128,128,128,255])});
// eve: 0 day, 1 evening; use: ribs, canopies, crest, pool, how strongly each is shown; k..: how bright the brightest point of a picture is, by day and in the evening
export const PICS=['sky','near','mid','out','inn']; const cap=n=>'k'+n[0].toUpperCase()+n.slice(1);
export const U={eve:{value:0},time:{value:0},use:{value:new THREE.Vector4()},sun:{value:new THREE.Vector3()}};
for(const n of PICS){ U[n+'D']=pic(); U[n+'E']=pic(); U[cap(n)]={value:new THREE.Vector2(1,1)}; }
export const COMMON=`
uniform float eve,time; uniform vec4 use; uniform sampler2D ${PICS.map(n=>n+'D,'+n+'E').join(',')}; uniform vec2 ${PICS.map(cap).join(',')}; uniform vec3 sun;
#define sunC (vec3(1.91,1.595,1.184)*(1.-eve))
#define ambD mix(vec3(.42,.50,.62),vec3(.105,.125,.20),eve)
vec3 two(sampler2D a,sampler2D b,vec2 u,vec2 k){ vec3 d=vec3(0.),e=d; if(eve<1.){ d=texture2D(a,u).rgb; d*=d*k.x; } if(eve>0.){ e=texture2D(b,u).rgb; e*=e*e*k.y; } return mix(d,e,eve); }          // squares by day, cubes in the evening, when lamps are a hundred times brighter than the rest
vec3 twoL(sampler2D a,sampler2D b,vec2 u,float l,vec2 k){ vec3 d=vec3(0.),e=d; if(eve<1.){ d=textureLod(a,u,l).rgb; d*=d*k.x; } if(eve>0.){ e=textureLod(b,u,l).rgb; e*=e*e*k.y; } return mix(d,e,eve); }
vec3 skyAt(vec3 d,float l){ vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,.004,1.))/3.1415927); return twoL(skyD,skyE,u,l,kSky); }
vec3 mist(vec3 d){ return skyAt(normalize(vec3(d.x,.035,d.z)),4.)*mix(.90,.80,eve); }          // what lies far away takes the colour of the sky just above it
vec3 env(vec3 d,float l){ vec3 low=mix(mix(vec3(.10,.125,.055),vec3(.05,.13,.17),smoothstep(.15,-.15,d.x)),mix(vec3(.020,.022,.020),vec3(.045,.055,.10),smoothstep(.15,-.15,d.x)),eve); return mix(low,skyAt(vec3(d.x,abs(d.y),d.z),l),smoothstep(-.10,.02,d.y)); }          // what glass mirrors: the sky, the sea to the west, trees to the east
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float shown(){ return max(max(use.x,use.y),max(use.z,use.w)); }
const vec3 AMBER=vec3(.90,.44,.055);
// what is not shown turns pale; on: how much this place belongs to what is shown; hue: how much of the colour it takes
vec3 mark(vec3 c,vec3 w,float on,float hue){ float a=shown(); if(a<=0.)return c; float l=dot(c,vec3(.3,.55,.15)); vec3 fog=mist(normalize(w-cameraPosition)); fog=mix(fog,dot(fog,vec3(.3,.5,.2))*vec3(.86,.92,1.16),.75*eve); vec3 off=mix(mix(vec3(l),c,.22),fog,mix(.30,.17,eve)); return mix(mix(c,off,a*(1.-on/max(a,.001))),AMBER*(l*1.45+mix(.10,.03,eve)),on*hue); }
vec3 far(vec3 c,vec3 w){ vec3 v=w-cameraPosition; return mix(c,mist(normalize(v)),1.-exp(-max(0.,length(v)-600.)/6500.)); }
bool hall(vec3 w){ return w.z<-34.1&&w.z>-50.6&&abs(w.x)<15.6&&w.y>-1.5&&w.y<14.; }          // the pool under the glass slope
float part(vec3 w,float k){ return max(k>.5?use.x:0.,hall(w)?use.w:0.); }
void done(vec3 c,float a){ gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 q=gl_FragColor.rgb; q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,1.06); q=clamp(q,0.,1.); q=mix(q,q*q*(3.-2.*q),.34); q*=1.-.17*(1.-.4*eve)*(1.-smoothstep(vec3(.2),vec3(.62),q)); gl_FragColor.rgb=q+(h21(gl_FragCoord.xy)-.5)/255.;          // the contrast of the pictures, and a grain nobody sees against stripes in the sky
}
vec2 nearU(vec2 p){ return (p+vec2(15.,0.))/300.+.5; } vec2 midU(vec2 p){ return (p+vec2(15.,0.))/2400.+.5; }          // the pictures from above are centred on the plot
vec2 midM(vec2 p){ vec2 m=midU(p),t=vec2(mod(m.x-.52,.92),mod(m.y,2.)); return clamp(vec2(m.x<.52?m.x:.52+min(t.x,.92-t.x),min(t.y,2.-t.y)),.004,.996); }          // beyond its edge the land goes on as its own mirror image
float edge(vec2 p){ vec2 q=abs(nearU(p)-.5); return smoothstep(.470,.498,max(q.x,q.y)); }
vec3 ground(vec2 p){ float a=edge(p); vec3 c=vec3(0.); if(a<1.)c+=(1.-a)*two(nearD,nearE,nearU(p),kNear); if(a>0.)c+=a*two(midD,midE,midM(p),kMid); return c; }
vec3 groundL(vec2 p,float l){ float a=edge(p); vec3 c=vec3(0.); if(a<1.)c+=(1.-a)*twoL(nearD,nearE,nearU(p),l,kNear); if(a>0.)c+=a*twoL(midD,midE,midM(p),max(0.,l-3.),kMid); return c; }`;
const VERT=`varying vec3 vW,vN; varying vec2 vU; varying float vK; attribute float k; void main(){ vU=uv; vK=k; vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const HEAD=COMMON+`varying vec3 vW,vN; varying vec2 vU; varying float vK;`;
const make=(frag,opt={})=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VERT,fragmentShader:HEAD+frag,...opt});
// ribs, floors, rooms: the measured light already holds the colour
export const lit=map=>make(`void main(){ vec3 c=two(${map}D,${map}E,vec2(vU.x,1.-vU.y),${cap(map)}); done(far(mark(c,vW,part(vW,vK),vK>.5?use.x*.88:0.),vW),1.); }`,{side:THREE.DoubleSide});
// the circle from which every rib is cut: it draws itself from the foot of the rib, up over the house and down again
export const rings=()=>make(`void main(){ if(vU.x>use.x*1.02||use.x<=0.)discard; vec3 V=normalize(cameraPosition-vW); done(mix(vec3(.95,.55,.13),vec3(.62,.30,.05),eve)*(.75+.25*abs(V.y)),1.); }`,{side:THREE.DoubleSide});
export const lamps=()=>make(`void main(){ vec3 c=vU.x<.5?vec3(1.,.66,.36)*mix(3.,9.,eve):vU.x<1.5?vec3(1.,.72,.44)*mix(3.,9.,eve):vU.x<2.5?vec3(1.,.76,.52)*mix(5.,12.,eve):vU.x<3.5?vec3(1.,.72,.44)*mix(1.5,8.,eve):vec3(1.,.80,.60)*mix(1.5,6.,eve); done(mark(c,vW,part(vW,0.),0.),1.); }`,{side:THREE.DoubleSide});
export const above=()=>make(`void main(){ done(far(mark(ground(vW.xz),vW,0.,0.),vW),1.); }`,{side:THREE.DoubleSide});
// a pane: first it colours and dims what lies behind it, then the sky is added. who: 0 windows, 1 canopies, 2 crest, 3 slope over the pool; joints: metres between the slim bars of a large glass skin
export function pane(tint,gain,who,joints){ const on=['0.','use.y','use.z','use.w'][who],bars=joints?`vec2 fw=fwidth(vU),q_=vU/vec2(${joints}),e_=abs(fract(q_+.5)-.5)*vec2(${joints}),w_=max(vec2(.024),fw*.6); vec2 b_=(1.-smoothstep(w_*.5,w_*1.5,e_))*pow(min(vec2(1.),vec2(.024)/(fw*.6)),vec2(1.35)); float bar=max(b_.x,b_.y)*(gl_FrontFacing?1.:.35)*(1.-.75*off);`:'float bar=0.;';
  const mir=`vec3 V=normalize(vW-cameraPosition),N=normalize(vN); float f=gl_FrontFacing?min(1.,(.045+.955*pow(1.-abs(dot(V,N)),5.))*${gain.toFixed(2)}):0.,on=${on}${who===2?'*step(abs(vW.z),34.1)':''},off=shown()*(1.-on); ${bars}`,o={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending};
  return [make(`void main(){ ${mir} vec3 t=vec3(${tint}); t=mix(t,vec3(dot(t,vec3(.3,.5,.2)))*.35+.62,off); ${who===3?'t=mix(t,vec3(.90,.95,.98),use.w*.75);':''} gl_FragColor=vec4(pow(t*(1.-f)*(1.-bar),vec3(.4545)),1.); }`,{...o,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor}),
    make(`void main(){ ${mir} vec2 q=floor(vU/vec2(1.66,3.44)); vec3 R=reflect(V,normalize(N+(vec3(h21(q),h21(q+7.),h21(q+13.))-.5)*.022)); vec3 c=env(R,1.)*f+sunC*pow(max(dot(R,sun),0.),900.)*6.*f; c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.94,.98,1.06),.8*off); c*=1.-.45*off${who===3?'-.5*use.w':''}; c+=bar*vec3(.55,.56,.55)*(sunC*max(dot(N*(gl_FrontFacing?1.:-1.),sun),0.)*.9+ambD*(.6+.4*abs(N.y))); done(c,1.); gl_FragColor.rgb=max(gl_FragColor.rgb-1./255.,0.); }`,{...o,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor})]; }
// waves: three sizes, each fading where it would become finer than a pixel
const WAVES=`vec2 wave(vec2 p,float s,float t){ p*=s; float e=.12; float a=ns(p+vec2(t,0.)),b=ns(p+vec2(t+e,0.)),c=ns(p+vec2(t,e)); return vec2(b-a,c-a)/e; }`;
export const sea=()=>make(WAVES+`void main(){ vec3 V=vW-cameraPosition; float d=length(V); V/=d; vec2 p=vW.xz; p=vec2(p.x*.993+p.y*.12,(p.y*.993-p.x*.12)*.38); float px=d*.0011/max(.06,-V.y); vec2 g=wave(p,.16,time*.10)*.10*clamp(2.-px*.22,0.,1.)+wave(p+7.,.55,time*.22)*.075*clamp(1.6-px*.55,0.,1.); if(px<1.5)g+=wave(p*1.3+3.,2.1,time*.6)*.05*clamp(1.5-px,0.,1.);
  vec3 N=normalize(vec3(-g.x,1.,-g.y*.6)); float x=vW.x+37.5,co=max(dot(-V,N),0.),f=.02+.80*pow(1.-min(1.,co+.05),5.); vec3 R=reflect(V,N); R.y=abs(R.y)+.06; float shore=smoothstep(-95.,-34.,x); vec3 c=mix(vec3(.012,.062,.085),vec3(.060,.125,.115),shore)*(sunC*.53+ambD)*(1.-f)+skyAt(normalize(R),3.)*f+sunC*pow(max(dot(normalize(R),sun),0.),90.)*.55;
  float w=x+ns(vec2(p.y*.35,time*.05))*3.2+1.9+sin(time*.45+p.y*.05)*.8; float fo=smoothstep(-32.5,-29.5,w)*smoothstep(.34,.62,ns(p*vec2(1.6,4.2)+vec2(time*.12,0.))*.45+ns(p*vec2(4.4,11.)-time*.1)*.33+ns(p*vec2(11.,29.)+time*.2)*.22+.10*smoothstep(-30.5,-28.5,w)); fo+=.5*smoothstep(.0,.8,1.-abs(w+38.)/1.6)*smoothstep(.5,.7,ns(p*vec2(1.2,2.6)+3.)); c=mix(c,vec3(.72,.74,.73)*(sunC*.53+ambD),min(1.,fo)*.8);
  done(far(mark(c,vW,0.,0.),vW),1.); }`);
export const water=()=>make(WAVES+`void main(){ vec3 V=normalize(vW-cameraPosition); vec2 g=wave(vW.xz,.9,time*.5)*.035+wave(vW.xz+5.,2.7,-time*.7)*.022; vec3 N=normalize(vec3(-g.x,1.,-g.y)); float f=.02+.98*pow(1.-max(dot(-V,N),0.),5.); vec3 R=reflect(V,N); R.y=abs(R.y); vec3 c=groundL(vW.xz+g*2.,.5); c=c*(1.-f)+env(R,1.)*f*.8; done(mark(c*(1.+.25*use.w),vW,use.w,0.),1.); }`);
export function dome(){ const m=new THREE.Mesh(new THREE.SphereGeometry(4000,48,32),new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,fragmentShader:COMMON+`varying vec3 vP; void main(){ vec3 d=normalize(vP); vec2 j=vec2(h21(gl_FragCoord.xy+3.1),h21(gl_FragCoord.yx+7.7))-.5; float a=j.x*.17; d=vec3(d.x*cos(a)-d.z*sin(a),d.y+j.y*.06*smoothstep(.0,.1,d.y),d.x*sin(a)+d.z*cos(a)); done(skyAt(normalize(d),0.),1.); }`,side:THREE.BackSide,depthWrite:false})); m.frustumCulled=false; m.renderOrder=-1; return m; }
// trees are pictures that turn to the viewer (../../church/model/webtrees.py: 8 sides, 3 heights of view, blended so that nothing jumps)
export function trees(T,map,D){ const n=D.n,P=new Float32Array(n*4),I=new Float32Array(n*4),B=new Float32Array(n); let i=0; for(const [k,c] of D.kinds){ const q=T.kinds[k]; for(let e=i+c;i<e;i++){ const [x,y,z,s,r,v,a]=D.data.subarray(i*7,i*7+7); P.set([x,y+q.h/2*s,z,q.R/.97*s],i*4); I.set([q.row,r,v,a],i*4); B[i]=.88+((i*37)%100)/100*.24; } }
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4)); g.setAttribute('iI',new THREE.InstancedBufferAttribute(I,4)); g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,1)); g.instanceCount=n;
  const m=new THREE.ShaderMaterial({uniforms:{...U,map:{value:map},grid:{value:new THREE.Vector2(T.cols,T.rows)}},alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,          // the canvas itself stays opaque, or the page shines through the edges
    vertexShader:`attribute vec4 iP,iI; attribute float iB; uniform vec2 grid; uniform vec4 use; varying vec2 vA,vB,vC,vD,vQ,vV,vM; varying vec3 vR,vO,vF,vW; varying float vT;
      void main(){ vec3 d=normalize(cameraPosition-iP.xyz); float e=clamp(asin(clamp(d.y,-1.,1.)),0.,1.12),r=e<.5?e/.5:1.+(e-.5)/.62; float a=mod((atan(d.x,d.z)-iI.y)/6.2831853*8.+16.,8.),a0=floor(a),a1=mod(a0+1.,8.),r0=min(floor(r),1.); vM=vec2(smoothstep(.2,.8,a-a0),smoothstep(.15,.85,r-r0));
        vec2 q=vec2(position.x,-position.y)*.985*.5+.5; q.y+=iI.x; vA=(q+vec2(r0*8.+a0,0.))/grid; vB=(q+vec2(r0*8.+a1,0.))/grid; vC=(q+vec2((r0+1.)*8.+a0,0.))/grid; vD=(q+vec2((r0+1.)*8.+a1,0.))/grid; vQ=position.xy;
        vec3 R=normalize(vec3(d.z,0.,-d.x)+vec3(1e-5,0.,0.)),O=normalize(cross(d,R)); vR=R; vO=O; vF=d; vV=iI.zw; vT=iB; vW=iP.xyz; float s=iP.w; if(abs(iP.x)>16.||abs(iP.z)>51.){ if(length(iP.xz-vec2(0.,-40.))<95.)s*=1.-use.w; if(iP.x<46.&&abs(iP.z)<80.)s*=1.-max(use.x,use.y); }          // they step aside where they would stand before what is shown
  gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+(R*position.x+O*position.y)*s,1.); }`,
    fragmentShader:COMMON+`uniform sampler2D map; varying vec2 vA,vB,vC,vD,vQ,vV,vM; varying vec3 vR,vO,vF,vW; varying float vT;
      void main(){ vec4 p=mix(mix(texture2D(map,vA),texture2D(map,vB),vM.x),mix(texture2D(map,vC),texture2D(map,vD),vM.x),vM.y); float a=clamp((p.a-.42)/max(fwidth(p.a),.06)+.5,0.,1.); if(a<.06)discard; float q=min(1.,dot(vQ,vQ)*1.5); vec3 N=normalize(vR*vQ.x+vO*vQ.y+vF*sqrt(1.-q)+vec3(0.,.25,0.)); float w=max(0.,dot(N,sun)*.62+.38);
        vec3 b=p.rgb*p.rgb; float in_=smoothstep(44.,56.,vW.x),low=smoothstep(-.95,.45,vQ.y); vec3 L=sunC*w*w*.95*vV.x*mix(1.,.22+.62*low,in_)+ambD*(.25+.75*vV.y)*(.6+.4*N.y)*mix(1.,.35+.5*low,in_); if(eve>0.){ L+=eve*groundL(vW.xz,3.)*vec3(1.5,1.35,1.)*(.75-.5*vQ.y); }          // in the evening the lit street shines up into the crowns
         done(far(mark(b*mix(vec3(.60,.645,.53),vec3(.74,.72,.66),eve)*vT*L,vW,0.,0.),vW),a); }`});
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; return o; }
// the garden lamps: a small bright head and a glow round it, only in the evening
export function posts(L){ const n=L.length/3,g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(L),3)); g.instanceCount=n;
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,vertexShader:`attribute vec3 iP; varying vec2 vQ; void main(){ vQ=position.xy; vec4 p=viewMatrix*vec4(iP,1.); p.xy+=position.xy*1.5; p.z+=.6; gl_Position=projectionMatrix*p; }`,fragmentShader:COMMON+`varying vec2 vQ; void main(){ float r=length(vQ); if(r>1.||eve<=0.)discard; float g=exp(-r*r*90.)*1.1+.16*pow(1.-r,3.); gl_FragColor=vec4(vec3(1.,.80,.52)*g*eve*(1.-.6*shown()),1.); }`})); o.frustumCulled=false; o.renderOrder=6; return o; }
