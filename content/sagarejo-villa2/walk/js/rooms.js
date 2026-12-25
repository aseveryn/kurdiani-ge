// The lit house. Indirect light was baked in Blender, once for the morning and once for dusk; the sun is live so its edges stay crisp.
import * as THREE from 'three';
import {Garden} from './garden.js';
import {Car} from './car.js';
import {Shutters} from './shutters.js';
const LMAP=THREE.ShaderChunk.lights_fragment_maps, GROUPS=['shell0','shell1','furn0','furn1','terr','roof','site','yard','sauna','glade'];
const DUSK={value:0}, DIM={value:1}, STEP='vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;'; if(!LMAP.includes(STEP)) console.error('light map shader changed');
// the stored light knows nothing of weave and grain, so the room's own reflection tells which side of each thread is lit
const RELIEF=`#if defined( USE_NORMALMAP_TANGENTSPACE ) && defined( USE_ENVMAP )
  { float a=dot(getIBLIrradiance(normal),vec3(.3333)), b=dot(getIBLIrradiance(nonPerturbedNormal),vec3(.3333)); vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); lightMapTexel.rgb*=clamp(pow((a+.02)/(b+.02),1.4)*(1.+.35*(dot(normal,up)-dot(nonPerturbedNormal,up))),.45,1.7); }
#endif
`;
// lowered slats take part of the stored daylight away, in the southern rooms only: vP is the place in the house
const SHADE='{ float r=step(-1.9,vP.x)*step(vP.x,12.3)*step(vP.z,vP.y>2.95?6.2:7.12)*step(-.05,vP.y)*step(vP.y,5.95); lightMapTexel.rgb*=mix(1.,dim,r*smoothstep(.8,3.4,vP.z)); }\n';
const noDiffuseEnv=s=>{s.uniforms.dusk=DUSK;s.uniforms.dim=DIM;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float dusk,dim; varying vec3 vP;').replace('#include <lights_fragment_maps>',LMAP.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','').replace(STEP,'lightMapTexel.rgb*=mix(vec3(1.),lightMapTexel.rgb,dusk);\n'+SHADE+RELIEF+STEP));};
export class Rooms {
  constructor(J,G,renderer) { this.J=J; this.r=renderer; this.scene=new THREE.Scene(); this.cam=new THREE.PerspectiveCamera(60,1,.04,3000); this.envs={}; this.cubes={}; this.mats=[]; this.eve=false; this.garden=new Garden(G,J); this.leafU={k:{value:1},e:{value:0}};
    const [x,y,z]=J.sun; this.sunDir=new THREE.Vector3(x,z,y).normalize();
    const o={type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}; this.rt=[new THREE.WebGLRenderTarget(4,4,o),new THREE.WebGLRenderTarget(4,4,o)]; this.i=0;
    this.comp=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:null},f:{value:1},o:{value:0},ea:{value:1},eb:{value:1},ba:{value:.055},bb:{value:.055},wa:{value:new THREE.Vector4(1,1,1,1.24)},wb:{value:new THREE.Vector4(1,1,1,1.24)}},
      vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 u;uniform sampler2D a,b;uniform float f,o,ea,eb,ba,bb;uniform vec4 wa,wb;
      vec3 g(sampler2D t,float e,float bl,vec4 w){vec3 c=texture2D(t,u).rgb;vec3 l=(textureLod(t,u,3.).rgb+textureLod(t,u,4.5).rgb+textureLod(t,u,6.).rgb)/3.;c=mix(c,l,bl);c*=e*w.rgb;float y=dot(c,vec3(.2126,.7152,.0722));return max(mix(vec3(y),c,w.w),0.);}
      void main(){vec3 c=f>=1.?g(a,ea,ba,wa):mix(g(b,eb,bb,wb),g(a,ea,ba,wa),f);vec2 q=u-.5;c*=1.-dot(q,q)*.38;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*gl_FragColor.rgb*(3.-2.*gl_FragColor.rgb),.42);gl_FragColor.a=o;}`});
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.comp); this.quad.frustumCulled=false; this.qs=new THREE.Scene(); this.qs.add(this.quad); this.qc=new THREE.Camera();
  }
  // Everything opens with the half-size set in assets/lite; sharpen() then swaps in the full pictures one by one.
  async textures(load,A) { const J=this.J, T=this.T={}, jobs=[]; this.more=[]; this.moreEve=[]; this.get=(k,file,srgb,kind)=>{ const lite=kind!=='far'&&!/_(occ|glow)/.test(file); if(lite)(k.startsWith('le_')?this.moreEve:this.more).push([k,`${A}/${file}`]);
      return load(`${A}/${lite?'lite/':''}${file}`).then(t=>{t.flipY=false;t.wrapS=t.wrapT=kind==='tile'?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=kind==='far'?1:8;if(kind==='far'){t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}if(kind==='light')t.channel=1;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;T[k]=t;}); }; const get=(...a)=>jobs.push(this.get(...a));
    for (const n in J.mats) { const m=J.mats[n]; if (m.tex&&n!=='grass') {get(n,`tex/${m.tex}.webp`,true,'tile'); if (m.nrm) get(n+'_n',`tex/${m.tex}_n.webp`,false,'tile'); if (m.rgh) get(n+'_r',`tex/${m.tex}_r.webp`,false,'tile');} }
    get('bark','tex/bark.webp',true,'tile'); get('bark_n','tex/bark_n.webp',false,'tile'); get('leaves','tex/leaves.webp',true,'clamp'); get('leaves_a','tex/leaves_a.webp',false,'clamp'); get('occ','lm_occ.webp',true,'clamp'); get('glow','lm_glow.webp',true,'clamp'); get('pano_day','pano_day.webp',true,'far'); get('sky_day','sky_day.webp',true,'far');
    for (const g of GROUPS) get('lm_'+g,`lm_${g}.webp`,true,'light'); await Promise.all(jobs); }
  evening() { const {get}=this; return this.dusk??=Promise.all([...GROUPS.map(g=>get('le_'+g,`le_${g}.webp`,true,'light')),get('pano_eve','pano_eve.webp',true,'far'),get('sky_eve','sky_eve.webp',true,'far'),get('flame','flame.webp',true,'far')]).catch(e=>{this.dusk=null;throw e;}); }
  async sharpen(picture,still,shown) { this.sharp=[picture,still,shown]; if (this.busy) return; this.busy=true; // what the garden view shows most of comes first
    const rank=([k])=>k.startsWith(this.eve?'le_':'lm_')?0:/^(leaves|lawn|brick|concrete|terrace|larch|drystone|render)/.test(k)?1:2;
    const one=async([k,url])=>{ try { const im=await picture(url); await still(); const t=this.T[k]; t.dispose(); t.image=im; t.needsUpdate=true; this.r.initTexture(t); shown(); } catch(e) { console.warn('kept the light version of',k); } };
    const lane=async()=>{ while(this.more.length){ this.more.sort((a,b)=>rank(a)-rank(b)); await one(this.more.shift()); } };
    await Promise.all([lane(),lane(),lane()]); this.busy=false; }
  build(gltf,plants,small) { this.small=small; const J=this.J, T=this.T, K=Math.PI*J.maxl, S=this.scene, cache={}, gd=this.garden; gd.u.occ.value=T.occ; gd.u.glow.value=T.glow; this.lk={value:K};
    const mat=(n,g)=>cache[n+g]??=(()=>{ const d=J.mats[n], o={roughness:d.rough,metalness:d.metal,side:THREE.DoubleSide}; if (g==='hood') {const m=gd.hoodMat(d,T,n);this.mats.push(m);return m;}
      if (n==='lamp') return new THREE.MeshBasicMaterial({color:new THREE.Color(5.5,4.2,2.8)});
      if (n==='coals') return this.coals=new THREE.MeshBasicMaterial({color:new THREE.Color(.02,.018,.016)});
      if (n==='opal') return new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.6,1.22)});
      if (d.tex) {o.map=T[n]; if (d.nrm) {o.normalMap=T[n+'_n'];o.normalScale=new THREE.Vector2(d.nrm,d.nrm);} if (d.rgh) {o.roughnessMap=T[n+'_r'];o.roughness=Math.min(1,d.rough/.7);}} else o.color=new THREE.Color().setRGB(...d.col);
      const leaf=g.startsWith('leaf'); if (leaf) o.vertexColors=true; else {o.lightMap=T['lm_'+g];o.lightMapIntensity=K;} const m=new THREE.MeshStandardMaterial(o); m.shadowSide=THREE.DoubleSide; m.userData={g,lk:this.lk};
      if (g==='site') {gd.ground(m); m.envMapIntensity=0; this.mats.push(m); return m;}
      m.onBeforeCompile=leaf?s=>{noDiffuseEnv(s);s.uniforms.lk=this.leafU.k;s.uniforms.le=this.leafU.e;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float lk,le;').replace('#include <color_fragment>','').replace('irradiance += lightMapIrradiance;','').replace('#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )',`irradiance += mix(vColor.rgb,vColor.a*vec3(1.2,.98,.72),le)*lk;\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )`);}:noDiffuseEnv;
      m.customProgramCacheKey=()=>leaf?'leaf':'std'; this.mats.push(m); return m; })();
    // glass: the real surroundings mirrored in it, stronger at a glancing angle
    this.glassM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{k:{value:1},cube:{value:null}},vertexShader:'varying vec3 n,w;void main(){vec4 p=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:'varying vec3 n,w;uniform float k;uniform samplerCube cube;void main(){vec3 v=normalize(w-cameraPosition),N=normalize(n);if(dot(N,v)>0.)N=-N;float c=-dot(N,v),f=(.06+.94*pow(1.-c,5.))*k;vec3 r=reflect(v,N);vec3 e=textureLod(cube,vec3(-r.x,r.yz),0.).rgb;gl_FragColor=vec4(min(e,vec3(6.))*f*1.35,.05+f*.85);}'});
    this.nodes=[[],[]]; this.glass=[]; gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o=>{ if (!o.isMesh) return; const g=(o.parent.isGroup&&o.parent.name&&o.parent!==gltf.scene?o.parent.name:o.name).replace(/_\d+$/,''), n=o.material.name;
      if (n==='ember') {o.material=this.fire(T);o.renderOrder=9;o.visible=false;this.flame=o;return;}
      if (g.startsWith('glass')) {o.material=this.glassM;o.renderOrder=10;this.glass.push(o);return;} o.material=mat(n,g); o.castShadow=g!=='site'&&n!=='lamp'&&n!=='opal'; o.receiveShadow=true;
      if (!['site','hood','yard','sauna','glade'].includes(g)&&!g.startsWith('leaf')) this.nodes[/1$|roof/.test(g)?1:0].push(o); });
    S.add(gltf.scene); this.shut=new Shutters(J.shut); this.shut.u.dim=DIM; this.mats.push(...this.shut.mats); S.add(this.shut.root);
    const L=this.sun=new THREE.DirectionalLight(new THREE.Color().setRGB(1,.90,.76),5.2); L.position.copy(this.sunDir).multiplyScalar(110).add(new THREE.Vector3(6,0,9)); L.target.position.set(6,0,9); L.castShadow=true; L.shadow.mapSize.set(4096,4096); const c=L.shadow.camera; c.near=20;c.far=220; L.shadow.radius=1.6; S.add(L,L.target); this.reach(false);
    this.plants=gd.plants(plants,T,small); this.dome=gd.dome(T); gd.sky.uniforms.sun.value.copy(this.sunDir); S.add(this.plants,this.dome); this.mats.push(...gd.mats); this.lit=[...new Set(this.mats)].filter(m=>m.lightMap);
    this.r.shadowMap.enabled=true; this.r.shadowMap.type=THREE.PCFShadowMap; this.r.shadowMap.autoUpdate=false; this.r.shadowMap.needsUpdate=true; gd.mood(false,T); this.ready=true; return gd.strokes(); }
  // the fire in the stove, only after dark: a picture (model/flame.py) added to what is behind it, 0.30 x 0.40 m
  fire(T) { const y=this.J.stove[1]; return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:null},c:{value:new THREE.Vector2(y+.15,.458)}},vertexShader:'uniform vec2 c;varying vec2 q;void main(){vec4 p=modelMatrix*vec4(position,1.);q=vec2((c.x-p.z)/.30,1.-(p.y-c.y)/.40);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform sampler2D t;varying vec2 q;void main(){if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;gl_FragColor=vec4(texture2D(t,q).rgb*4.5,1.);}'}); }
  reach(out) { const s=this.sun.shadow, k=out?44:19; if (this.out===out) return; this.out=out; const c=s.camera; c.left=c.bottom=-k;c.right=c.top=k;c.updateProjectionMatrix(); s.bias=out?-.0006:-.0004; s.normalBias=out?.03:.012; this.r.shadowMap.needsUpdate=true; }
  mood(eve) { this.eve=eve; if (eve&&this.sharp&&this.moreEve.length) {this.more.push(...this.moreEve.splice(0));this.sharpen(...this.sharp);} DUSK.value=eve?1:0; const K=Math.PI*(eve?this.J.maxe:this.J.maxl), T=this.T; for (const m of this.lit) {m.lightMap=T[(eve?'le_':'lm_')+m.userData.g];m.lightMapIntensity=K;} this.lk.value=K; this.leafU.k.value=K; this.leafU.e.value=eve?1:0; this.coals?.color.setRGB(...(eve?[2.4,.5,.09]:[.02,.018,.016])); this.car?.mood(eve,K); if (this.flame) {this.flame.visible=eve;if(eve)this.flame.material.uniforms.t.value=T.flame;} this.sun.intensity=eve?0:5.2; this.garden.mood(eve,T); this.shut.light(eve); if (this.small) for (const k of [...GROUPS.map(g=>(eve?'lm_':'le_')+g),eve?'pano_day':'pano_eve',eve?'sky_day':'sky_eve']) T[k]?.dispose(); }
  // a picture of the surroundings from one point, for everything that mirrors
  capture(id,pos,size,hide) { const crt=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}), cc=new THREE.CubeCamera(.05,2500,crt); cc.position.copy(pos); this.scene.add(cc); this.mats.forEach(m=>m.envMap=null); const seen=this.glass.map(g=>g.visible); this.glass.forEach(g=>g.visible=false); if(hide)hide.visible=false; const cl=this.garden.u.clearB.value.w; this.garden.u.clearB.value.w=0; const tm=this.r.toneMapping; this.r.toneMapping=THREE.NoToneMapping; cc.update(this.r,this.scene); this.r.toneMapping=tm; this.garden.u.clearB.value.w=cl; this.glass.forEach((g,i)=>g.visible=seen[i]); if(hide)hide.visible=true; this.scene.remove(cc); this.pm??=new THREE.PMREMGenerator(this.r); this.envs[id]=this.pm.fromCubemap(crt.texture).texture; return crt; }
  env(name,pos,big) { const e=(this.eve?'*':'')+['','=','#'][this.shut.kind], id=name+e; this.last=[name,pos,big]; this.shut.seen(!!big,this.eve);
    if (this.car&&big&&!this.envs['car'+e]) this.capture('car'+e,this.car.at,this.small?256:512,this.car.root).dispose();
    if (!this.envs[id]) this.cubes[id]=this.capture(id,pos,big?(this.small?512:1024):256).texture;
    this.car?.env(this.envs['car'+e]||this.envs[id]); this.glassM.uniforms.cube.value=this.cubes[id]; for (const m of this.mats) if (m.envMap!==this.envs[id]) {const had=!!m.envMap;m.envMap=this.envs[id];if(!had)m.needsUpdate=true;} }
  // 0 raised, 1 half open, 2 closed
  lower(kind) { this.shut.set(kind,this.eve); this.r.shadowMap.needsUpdate=true; if (this.last) this.env(...this.last); }
  // the car arrives after the house, so nobody waits for it
  park(gltf) { this.car=new Car(gltf,this.J,noDiffuseEnv); this.car.mood(this.eve,this.lk.value); this.scene.add(this.car.root); this.r.shadowMap.needsUpdate=true; if (this.last) this.env(...this.last); }
  // hide trees that stand between an orbiting camera and the house
  clear(t) { const u=this.garden.u, c=this.cam.position; u.clearA.value.set(c.x,c.y,c.z,this.cam.aspect<.95?1.9:1);          /* a phone held upright stands further back, so more trees step aside */ if (t) u.clearB.value.set(t.x,t.y,t.z,1); else u.clearB.value.w=0; }
  size(w,h) { for (const t of this.rt) t.setSize(w,h); }
  swap() { this.i^=1; const u=this.comp.uniforms; u.eb.value=u.ea.value; u.bb.value=u.ba.value; u.wb.value.copy(u.wa.value); }
  // white balance and strength of colour: indoors the warm sun on cream walls would turn everything yellow
  tone(inside,k=1) { const e=this.eve; this.goal??=new THREE.Vector4(); if(!inside) this.goal.set(1,1,1,1.24); else if(e) this.goal.set(.97,1,1.07,1.18); else this.goal.set(.955,1,1.115,1.14); this.comp.uniforms.wa.value.lerp(this.goal,k); }
  render(o,f,dirty) { const r=this.r,u=this.comp.uniforms; u.ba.value=this.eve?.10:.055; if (dirty) {r.setRenderTarget(this.rt[this.i]);r.clear();r.render(this.scene,this.cam);r.setRenderTarget(null);} u.a.value=this.rt[this.i].texture;u.b.value=this.rt[this.i^1].texture;u.f.value=f;u.o.value=o; const ac=r.autoClear; r.autoClear=false; r.render(this.qs,this.qc); r.autoClear=ac; }
}
