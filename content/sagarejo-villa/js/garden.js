// Everything outside the walls: sky and hills (pictures), planting (modelled), the ground between.
import * as THREE from 'three';
const V3=(a,k=1)=>new THREE.Vector3(a[0]*k,a[1]*k,a[2]*k), PI=Math.PI;
export const FIELD='(vW.xz-vec2(-26.,-24.))/64.';      // the 64 m square covered by the ground light maps
const FADE=`uniform vec4 clearA,clearB; float clearing(vec2 p,float r){ if(clearB.w<.5) return 1.; vec2 a=clearA.xz,d=clearB.xz-a; float t=clamp(dot(p-a,d)/dot(d,d),-.15,1.); return t>.74?1.:smoothstep(r,r*1.2,length(p-a-d*t)); }
  float bayer(vec2 p){ ivec2 q=ivec2(p)&3; int i=q.x+q.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i])+.5)/16.; }`;
export class Garden {
  constructor(G,J) { this.G=G; this.J=J; this.u={hemiS:{value:new THREE.Vector3()},hemiG:{value:new THREE.Vector3()},occ:{value:null},glow:{value:null},glowK:{value:0},eve:{value:0},through:{value:1},clearA:{value:new THREE.Vector4()},clearB:{value:new THREE.Vector4()},sunC:{value:1}}; }
  height(x,y) { const g=this.G.grid, u=Math.min(g.n-1.001,Math.max(0,x-g.x0)), v=Math.min(g.n-1.001,Math.max(0,y-g.y0)), i=u|0,j=v|0,a=u-i,b=v-j,h=g.h,n=g.n; return (h[j*n+i]*(1-a)+h[j*n+i+1]*a)*(1-b)+(h[(j+1)*n+i]*(1-a)+h[(j+1)*n+i+1]*a)*b; }
  ambient(s) { Object.assign(s.uniforms,this.u); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'); s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW; uniform vec3 hemiS,hemiG; uniform sampler2D occ,glow; uniform float glowK,eve,through;\n${FADE}`); }
  leafMat(T,cut=.5) { const m=new THREE.MeshStandardMaterial({map:T.leaves,alphaMap:T.leaves_a,alphaTest:cut,alphaToCoverage:true,side:THREE.DoubleSide,roughness:.95,metalness:0,envMapIntensity:0,vertexColors:true}); m.shadowSide=THREE.DoubleSide;
    m.onBeforeCompile=s=>{ this.ambient(s);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 tint; varying vec3 vT; varying float vF,vH;\n'+FADE)
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wp=modelMatrix*instanceMatrix*vec4(position,1.); vW=wp.xyz; vT=tint.rgb; vec3 o=instanceMatrix[3].xyz; vH=wp.y-o.y; vF=tint.w>.5?clearing(o.xz,4.6):1.;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT; varying float vF,vH;')
        .replace('#include <map_fragment>','#include <map_fragment>\nif(vF<1.&&vF<bayer(gl_FragCoord.xy)) discard; diffuseColor.rgb*=vT;')
        .replace('#include <color_fragment>','')
        .replace('#include <alphamap_fragment>','vec2 tx=vAlphaMapUv*vec2(2048.,1024.),gx=dFdx(tx),gy=dFdy(tx); float lod=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy)))); diffuseColor.a*=texture2D(alphaMap,vAlphaMapUv).g*(1.+lod*.28);')
        .replace('#include <normal_fragment_begin>','float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
        .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
          { float ao=vColor.r; reflectedLight.directDiffuse*=mix(.45,1.,ao); vec3 L=directLight.direction; float b=dot(normal,L),v=max(dot(-geometryViewDir,L),0.); reflectedLight.directDiffuse+=directLight.color*through*BRDF_Lambert(diffuseColor.rgb*vec3(1.25,1.3,.55))*(smoothstep(1.,-.6,b)*.34+pow(v,5.)*.38)*mix(.35,1.,ao); }`)
        .replace('#include <lights_fragment_maps>',`{ float ao=vColor.r; vec3 w=inverseTransformDirection(normal,viewMatrix); vec2 q=${FIELD}; vec2 e=smoothstep(vec2(0.),vec2(.05),q)*smoothstep(vec2(1.),vec2(.95),q); float k=e.x*e.y, low=exp(-max(vH-.3,0.)*.55)*k; float oc=mix(1.,texture2D(occ,q).g,low*.75);
          irradiance+=mix(hemiG,hemiS,w.y*.5+.5)*ao*oc+pow(texture2D(glow,q).rgb,vec3(2.))*glowK*exp(-max(vH-.5,0.)*.45)*k*mix(.4,1.,ao); }`); };
    m.customProgramCacheKey=()=>'foliage'; return m; }
  barkMat(T) { const m=new THREE.MeshStandardMaterial({map:T.bark,normalMap:T.bark_n,roughness:.95,envMapIntensity:0,vertexColors:true});
    m.onBeforeCompile=s=>{ this.ambient(s); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 tint; varying float vF,vH;\n'+FADE).replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wp=modelMatrix*instanceMatrix*vec4(position,1.); vW=wp.xyz; vec3 o=instanceMatrix[3].xyz; vH=wp.y-o.y; vF=clearing(o.xz,4.6);');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vF,vH;').replace('#include <map_fragment>','#include <map_fragment>\nif(vF<1.&&vF<bayer(gl_FragCoord.xy)) discard;').replace('#include <color_fragment>','')
        .replace('#include <lights_fragment_maps>',`{ vec3 w=inverseTransformDirection(normal,viewMatrix); irradiance+=mix(hemiG,hemiS,w.y*.5+.5)*vColor.r+pow(texture2D(glow,${FIELD}).rgb,vec3(2.))*glowK*exp(-vH*.4); }`); }; m.customProgramCacheKey=()=>'bark'; return m; }
  // neighbours' houses and the lane: plain surfaces, a few lit windows after dark
  hoodMat(d,T,name) { const m=new THREE.MeshStandardMaterial({roughness:d.rough,metalness:0,side:THREE.DoubleSide,envMapIntensity:name==='winglass'?1:0}); if(d.tex)m.map=T[name]; else m.color.setRGB(...d.col); const glassy=name==='winglass';
    m.onBeforeCompile=s=>{ this.ambient(s); s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat cf=min(clearing(vW.xz,8.5),smoothstep(5.,8.,distance(vW,cameraPosition))); if(cf<1.&&cf<bayer(gl_FragCoord.xy)) discard;')
        .replace('#include <lights_fragment_maps>','{ vec3 w=inverseTransformDirection(normal,viewMatrix); irradiance+=mix(hemiG,hemiS,w.y*.5+.5)*.85; }');
      if(glassy) s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{ float h=fract(sin(dot(floor(vW.xz/3.1),vec2(12.99,78.23)))*43758.5); outgoingLight+=eve*step(.62,h)*vec3(.95,.52,.22)*.55; }\n#include <opaque_fragment>'); };
    m.customProgramCacheKey=()=>'hood'+glassy; return m; }
  // the ground: mown lawn inside the walls, rougher grass outside, melting into the picture of the hills
  ground(m) { m.alphaToCoverage=true; const J=this.J; m.onBeforeCompile=s=>{ this.ambient(s); s.uniforms.lk=m.userData.lk; s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform float lk; float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>',`#include <map_fragment>
          { vec2 p=vW.xz; vec4 t2=texture2D(map,mat2(.8,.6,-.6,.8)*vMapUv*.37); diffuseColor.rgb=mix(diffuseColor.rgb,t2.rgb,.45); float n=ns(p*.22)*.6+ns(p*.9)*.4; vec2 lo=step(vec2(-3.4,-9.2),p)*step(p,vec2(17.6,21.6)); float lawn=lo.x*lo.y;
            vec3 wild=mix(vec3(1.0,.98,.8),vec3(1.7,1.32,.95),smoothstep(.35,.75,n)); diffuseColor.rgb*=mix(wild,vec3(1.02,.93,.98)*(.92+.16*n),lawn); float r=distance(p,vec2(6.,8.)); diffuseColor.a=1.-smoothstep(112.,140.,r+9.*n); if(diffuseColor.a<.02) discard; }`)
        .replace('#include <lights_fragment_maps>',`{ vec2 q=${FIELD}; vec2 e=smoothstep(vec2(0.),vec2(.10),q)*smoothstep(vec2(1.),vec2(.90),q); irradiance+=mix(hemiS*.8,pow(texture2D(lightMap,q).rgb,vec3(1.+eve))*lk,e.x*e.y); }`); };
    m.customProgramCacheKey=()=>'ground'; return m; }
  plants(gltf,T,small) { const g=new THREE.Group(), geo={}, leaf=this.leafMat(T), bark=this.barkMat(T); this.mats=[leaf,bark]; gltf.scene.traverse(o=>{if(o.isMesh)geo[o.name]=o.geometry;});
    let s=7; const r=()=>((s=Math.imul(s^(s>>>15),2246822519)+0x9e3779b9|0)>>>0)/4294967296, m=new THREE.Matrix4(), q=new THREE.Quaternion(), Y=new THREE.Vector3(0,1,0);
    const lawn=this.G.lawnTint, P={...this.G.plants}, blades=[]; const inB=(x,y,a,b,c,d)=>x>a&&x<c&&y>b&&y<d;
    for (let i=0,n=small?9000:24000;i<n;i++) { const x=-3.1+r()*20.4,y=-8.9+r()*30.2; if (inB(x,y,-.45,-.45,12.45,6.4)||(x>-.45&&x<12.45&&y>0&&y<18.35-x/2)||(x<9.75&&y<-2.35)||inB(x,y,-1.55,-.2,-.1,12.6)||inB(x,y,12.1,-.4,13.45,6.1)||inB(x,y,-.2,-1.85,12.3,0)||inB(x,y,11.1,-7.7,15.7,-3.3)||(x>16.15&&y<12.6)||(y>20.25&&x>-.5&&x<16.1)) continue;
      const d=(y-18.1+x/2)*.894; if (d<1.35&&d>-.1&&x<12.6) continue; if (inB(x,y,-2.8,-.7,-1.8,11.1)&&((y+.6)%1.3)<1) continue; if (inB(x,y,13.95,-2.7,14.95,6.4)&&((y+2.6)%1.15)<.9) continue; blades.push([x,y,-.215,.75+r()*.6,r()*6.28]); }
    P.lawn=blades; this.count={};
    for (const k in P) for (const part of ['leaf','wood']) { const G=geo[`${k}_${part}`]; if (!G) continue; const L=small&&/meadow|far|bush/.test(k)?P[k].filter((_,i)=>i%2):P[k], b=G.clone(), t=new Float32Array(L.length*4), o=new THREE.InstancedMesh(b,part==='leaf'?leaf:bark,L.length);
      L.forEach(([x,y,z,c,a],i)=>{ m.compose(new THREE.Vector3(x,z,y),q.setFromAxisAngle(Y,-a),new THREE.Vector3(c,c,c)); o.setMatrixAt(i,m); const v=.82+r()*.36, w=(r()-.5)*.16, low=k==='lawn'; const far=k.startsWith('far'); t[i*4]=(low?lawn[0]:far?1.0:1.12)*v*(1+w); t[i*4+1]=(low?lawn[1]:far?.95:1.05)*v; t[i*4+2]=(low?lawn[2]:far?.95:1)*v*(1-w); t[i*4+3]=/walnut|ash|orchard|cypress|far|bush/.test(k)?1:0; });
      b.setAttribute('tint',new THREE.InstancedBufferAttribute(t,4)); o.castShadow=k!=='lawn'&&k!=='meadow'; o.receiveShadow=true; o.frustumCulled=false; o.name=k; g.add(o); this.count[k]=L.length; }
    return g; }
  // sky dome and hills share one shell so that they shift a little as you move, like far things do
  dome(T) { this.sky=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{pano:{value:null},sky:{value:null},mx:{value:1},sun:{value:new THREE.Vector3()},sk:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 d;uniform sampler2D pano,sky;uniform float mx,sk;uniform vec3 sun;void main(){vec3 v=normalize(d);float la=degrees(asin(clamp(v.y,-1.,1.))),u=atan(v.x,-v.z)/6.2831853+.5;vec3 c=textureLod(sky,vec2(u,(90.-max(la,-4.))/95.),0.).rgb;if(la<22.){vec3 p=textureLod(pano,vec2(u,clamp((22.-la)/38.,.001,.999)),0.).rgb;c=mix(p,c,smoothstep(18.,22.,la));}
        c*=mx;float m=max(dot(v,sun),0.);c+=sk*vec3(1.,.86,.62)*(pow(m,3000.)*30.+pow(m,60.)*.10);gl_FragColor=vec4(c,1.);}`}); const o=new THREE.Mesh(new THREE.SphereGeometry(900,64,32),this.sky); o.position.set(6,6,8); o.frustumCulled=false; o.renderOrder=-10; return o; }
  // the same garden as pencil strokes for the drawings
  strokes() { const o=[], G=this.G, h=(x,y)=>this.height(x,y), seg=(a,b,z=0)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let i=0;i<n;i++){const p=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],q=[a[0]+(b[0]-a[0])*(i+1)/n,a[1]+(b[1]-a[1])*(i+1)/n];o.push(p[0],h(...p)+z,p[1],q[0],h(...q)+z,q[1]);}};
    for (const [x0,y0,x1,y1] of [[-3.62,.6,-3.62,21.8],[-3.18,.6,-3.18,21.4],[-3.62,21.8,17.8,21.8],[-3.18,21.4,17.4,21.4],[17.4,21.4,17.4,-9],[17.8,21.8,17.8,-9.4],[-6.6,-9.4,17.8,-9.4],[-6.6,-9,17.4,-9],[-6.6,-9.4,-6.6,19.2]]) seg([x0,y0],[x1,y1],.2);
    let s=3; const r=()=>((s=Math.imul(s^(s>>>15),2246822519)+0x9e3779b9|0)>>>0)/4294967296; const crown=([x,y,z,k],R,H,n)=>{ for(let i=0;i<n;i++){const a=r()*2*PI,b=Math.acos(1.7*r()-.7),R1=R*k*(.8+.25*r()),X=x+Math.cos(a)*Math.sin(b)*R1,Y=y+Math.sin(a)*Math.sin(b)*R1,Z=z+H*k*(.62+.36*Math.cos(b)),t=a+1.57+(r()-.5),l=.12+r()*.28;o.push(X,Z,Y,X+Math.cos(t)*l,Z+(r()-.5)*.25,Y+Math.sin(t)*l);} o.push(x,z,y,x,z+H*k*.4,y); };
    const near=k=>(G.plants[k]||[]).filter(p=>p[0]>-8&&p[0]<18&&p[1]>-14&&p[1]<27); near('walnut').forEach(p=>crown(p,3.4,8,420)); near('ash').forEach(p=>crown(p,2.4,7,320)); near('orchard').forEach(p=>crown(p,1.7,4,200)); near('cypress').forEach(p=>{for(let i=0;i<150;i++){const t=r(),a=r()*2*PI,w=.6*Math.min(1,t*7+.3)*(1-t*t)*p[3],X=p[0]+Math.cos(a)*w,Y=p[1]+Math.sin(a)*w,Z=p[2]+.2+t*9*p[3];o.push(X,Z,Y,X+(r()-.5)*.08,Z+.3,Y+(r()-.5)*.08);}});
    for (const k of ['lavender','feather']) near(k).forEach(([x,y,z,c])=>{for(let i=0;i<4;i++){const a=r()*2*PI,l=.2+r()*.14;o.push(x,z,y,x+Math.cos(a)*l,z+(.35+r()*.3)*c,y+Math.sin(a)*l);}}); return o; }
  mood(eve,T) { const u=this.u, a=this.J.amb[eve?'eve':'day']; {const g=(a[0]+a[1]+a[2])/3,k=eve?.25:.5;u.hemiS.value=V3(a.map(c=>c+(g-c)*k),PI*(eve?1.15:1.65));} u.hemiG.value=eve?new THREE.Vector3(.016,.015,.018):new THREE.Vector3(.50,.47,.30); u.eve.value=eve?1:0; u.glowK.value=eve?PI*this.J.maxe*.5:0; this.sky.uniforms.pano.value=T[eve?'pano_eve':'pano_day']; this.sky.uniforms.sky.value=T[eve?'sky_eve':'sky_day']; this.sky.uniforms.mx.value=eve?1:2.2; this.sky.uniforms.sk.value=eve?0:1; }
}
