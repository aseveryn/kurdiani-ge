// Plants. Close to the camera they are real geometry (from the villa's garden, model/plants.py there); further away a picture of the same plant that always
// faces the visitor. The pictures are taken here in the browser when the page starts: 8 sides, 3 heights of view.
import * as THREE from 'three';
import {U,COMMON} from './surfaces.js';
const AZ=8,EL=[0,.5,1.12];
// what stands for each plant of the resort: geometry, height in metres (at size 1), width against the geometry's own proportions, colour. far: always a picture; low: always geometry
const KIND={plane_b:['walnut',11.4,1.,[1,1,.95]],plane_c:['walnut',13.8,.98,[.95,1,.9]],lime_a:['ash',10.3,.95,[1.05,1.06,.9]],lime_b:['ash',9.2,.98,[1.08,1.08,.9]],maple_a:['walnut',8.,1.05,[1.14,1.02,.85]],maple_b:['orchard',7.,.95,[1.1,1.03,.85]],
  pine_a:['far_a',10.3,.72,[.55,.72,.62]],pine_b:['far_b',8.8,.80,[.55,.72,.60]],cypress_b:['cypress',8.6,1.,[1,1,1]],small:['orchard',4.5,.95,[1,1,.95]],old_a:['olive',5.,.95,[1,1.02,.92]],old_b:['olive',3.4,1.,[1.02,1.04,.92]],
  bush_a:['bush',2.6,1.05,[1.05,1.,.75]],bush_b:['bush',3.2,1.35,[1.,1.,.78]],bush_c:['bush',1.9,.95,[1.08,1.02,.76]],laurel_a:['bush',1.5,1.45,[.85,.95,.8]],laurel_b:['bush',1.1,1.5,[.85,.95,.8]],box_a:['ball',1.,1.25,[1,1,.9]],rose_a:['ball',.95,1.45,[1.5,1.06,1.02]],
  wood_a:['far_a',7.3,1.,[.52,.58,.34],1],wood_b:['far_b',5.9,1.05,[.58,.60,.36],1],wood_c:['far_a',9.1,.95,[.46,.54,.32],1],
  lavender_a:['lavender',.62,1.35,[1,1,1],2],feather_a:['feather',1.1,1.2,[1.08,1,.9],2],reed_a:['meadow',2.1,.62,[1,1,.9],2]};
const LIT=`vec3 leafLight(vec3 N,float ao,vec2 v){ float w=max(0.,dot(N,sun)*.62+.38); vec3 D=sunC*w*w*1.05*v.x*(.30+.70*ao)+ambD*(.25+.75*v.y)*(.35+.65*ao)*(.6+.4*N.y); vec3 E=(ambE*(.3+.7*v.y)*(.6+.4*N.y)+vec3(.030,.020,.009))*(.45+.55*ao)*1.35; return mix(D,E,eve); }`;
export class Plants{
  constructor(gltf,tex,data,vis,opt){ this.opt=opt; this.group=new THREE.Group(); this.geo={}; this.near=[]; this.cell=24; this.last=new THREE.Vector3(1e9,0,0); this.tex=tex;
    gltf.scene.traverse(o=>{ if(!o.isMesh)return; const [,k,p]=o.name.match(/^(.*)_(leaf|wood)$/)||[]; if(k)(this.geo[k]??={})[p]=o.geometry; });
    this.leaf=this.material(true); this.wood=this.material(false); this.atlas(opt.gl); this.place(data,vis); }
  material(leaf,shot=false){ return new THREE.ShaderMaterial({uniforms:{...U,map:{value:this.tex[leaf?'leaves':'bark']},mask:{value:this.tex.leaves_a}},defines:shot?{SHOT:''}:{},side:THREE.DoubleSide,alphaToCoverage:leaf&&!shot,
    vertexShader:`attribute vec4 color; attribute vec2 vis; varying vec2 vU,vV; varying vec3 vN,vW,vT; varying float vA; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vT=vec3(1.); vV=vec2(1.);
      #ifdef USE_INSTANCING
      p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vT=instanceColor; vV=vis;
      #endif
      vU=uv; vA=color.r; vN=normalize(n); vec4 w=modelMatrix*p; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:COMMON+LIT+`uniform sampler2D map,mask; varying vec2 vU,vV; varying vec3 vN,vW,vT; varying float vA; void main(){ ${leaf?`float a=texture2D(mask,vU).r; ${shot?'if(a<.42)discard; a=1.;':'a=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.); if(a<.05)discard;'}`:'float a=1.;'} vec3 c=texture2D(map,vU).rgb${leaf?'':'*.8'};
      #ifdef SHOT
      gl_FragColor=vec4(sqrt(c*(.42+.58*vA)),1.);
      #else
      done(c*${leaf?'vT*':''}leafLight(normalize(vN),vA,vV)*${leaf?'1.55':'1.'},a,distance(cameraPosition,vW));
      #endif
    }`}); }
  // the pictures of the plants
  atlas(gl){ const S=this.opt.phone?128:224, kinds=[...new Set(Object.values(KIND).filter(k=>k[4]!==2).map(k=>k[0]))]; this.row={}; const W=AZ*2,rows=Math.ceil(kinds.length*EL.length*AZ/W); const rt=new THREE.WebGLRenderTarget(W*S,rows*S,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.NoColorSpace}); rt.texture.anisotropy=4;
    const s=new THREE.Scene(),cam=new THREE.OrthographicCamera(),L=this.material(true,true),B=this.material(false,true),old=gl.toneMapping,ac=gl.autoClear; gl.toneMapping=THREE.NoToneMapping; gl.setRenderTarget(rt); gl.setClearColor(0x4a5530,0); gl.clear(); gl.autoClear=false; let n=0;
    for(const k of kinds){ const g=this.geo[k],b=new THREE.Box3(); for(const p in g){g[p].computeBoundingBox();b.union(g[p].boundingBox);} b.min.y=Math.max(b.min.y,-.05); const c=b.getCenter(new THREE.Vector3()),R=b.getSize(new THREE.Vector3()).length()/2*.94; this.row[k]={at:n,c,R,h:b.max.y}; const m=[]; if(g.leaf)m.push(new THREE.Mesh(g.leaf,L)); if(g.wood)m.push(new THREE.Mesh(g.wood,B)); m.forEach(q=>{q.frustumCulled=false;s.add(q);});
      cam.left=cam.bottom=-R; cam.right=cam.top=R; cam.near=.01; cam.far=R*4; cam.updateProjectionMatrix();
      for(const e of EL)for(let a=0;a<AZ;a++,n++){ const t=a/AZ*2*Math.PI; cam.position.set(c.x+Math.sin(t)*Math.cos(e)*R*2,c.y+Math.sin(e)*R*2,c.z+Math.cos(t)*Math.cos(e)*R*2); cam.lookAt(c); cam.updateMatrixWorld(); const x=n%W*S,y=Math.floor(n/W)*S; rt.viewport.set(x+1,y+1,S-2,S-2); rt.scissor.set(x+1,y+1,S-2,S-2); rt.scissorTest=true; gl.setRenderTarget(rt); gl.render(s,cam); }
      m.forEach(q=>s.remove(q)); }
    rt.scissorTest=false; gl.setRenderTarget(null); gl.autoClear=ac; gl.toneMapping=old; this.shots=rt.texture; this.grid=[W,rows]; }
  place(data,vis){ const N=[],low=[]; for(const k in data){ const d=KIND[k]; if(!d)continue; const [g,h,w,t,mode]=d, a=data[k], v=vis[k], G=this.row[g]; const gh=G?G.h:(()=>{const q=this.geo[g].leaf;q.computeBoundingBox();return q.boundingBox.max.y;})();
      if(mode===2){ low.push([k,g,a,v,h/gh,w,t]); continue; } const near={k,g,s:h/gh,w,t,cells:new Map(),mode,a,v}; const keep=mode===1&&this.opt.phone?.6:1;
      for(let i=0;i<a.length/5;i++){ const [x,y,z,s]=a.subarray(i*5,i*5+4); if(mode===1&&((i*7919)%1000)/1000>keep)continue; N.push([x,z,-y,s*h/gh,w,G,t,v?v[i*2]/255:1,v?v[i*2+1]/255:1,mode===1]); if(mode!==1){const c=Math.floor(x/this.cell)+','+Math.floor(-y/this.cell);(near.cells.get(c)||near.cells.set(c,[]).get(c)).push(i);} }
      if(mode!==1)this.near.push(near); }
    // everything as pictures, in one go; those close to the visitor fold away in the shader
    const q=new THREE.InstancedBufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); q.setIndex([0,1,2,0,2,3]); const n=N.length,P=new Float32Array(n*4),I=new Float32Array(n*4),K=new Float32Array(n*4); N.forEach((p,i)=>{const [x,y,z,s,w,G,t,a,b,f]=p; P.set([x,y+G.c.y*s,z,G.R*s],i*4); I.set([G.at,w,a,b],i*4); K.set([...t.map(c=>c*(.88+((i*37)%100)/100*.24)),f?0:1],i*4);});
    q.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4)); q.setAttribute('iI',new THREE.InstancedBufferAttribute(I,4)); q.setAttribute('iK',new THREE.InstancedBufferAttribute(K,4)); q.instanceCount=n; this.far=new THREE.ShaderMaterial({uniforms:{...U,map:{value:this.shots},reach:{value:0},grid:{value:new THREE.Vector2(...this.grid)}},alphaToCoverage:true,side:THREE.DoubleSide,
      vertexShader:`attribute vec4 iP,iI,iK; uniform float reach; uniform vec2 grid; varying vec2 vU,vQ,vV; varying vec3 vR,vO,vF,vT,vW; void main(){ vec3 d=cameraPosition-iP.xyz; float l=length(d); if(iK.w>.5&&l<reach*max(.35,min(1.,iP.w/3.5))){ gl_Position=vec4(2.,2.,2.,0.); return; } d/=l; float e=asin(clamp(d.y,-1.,1.)); float r=e<.25?0.:e<.81?1.:2.; float az=atan(d.x,d.z)/6.2831853*8.; float a=mod(floor(az+.5)+8.,8.); float n=iI.x+r*8.+a;
        vec2 t=vec2(mod(n,grid.x),floor(n/grid.x)); vU=(t+(position.xy*.985*.5+.5))/grid; vQ=position.xy; vec3 R=normalize(vec3(d.z,0.,-d.x)+vec3(1e-5,0.,0.)); vec3 O=normalize(cross(d,R)); vR=R;vO=O;vF=d; vT=iK.rgb; vV=iI.zw; vec3 w=iP.xyz+R*position.x*iP.w*iI.y+O*position.y*iP.w; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader:COMMON+LIT+`uniform sampler2D map; varying vec2 vU,vQ,vV; varying vec3 vR,vO,vF,vT,vW; void main(){ vec4 c=texture2D(map,vU); float a=clamp((c.a-.38)/max(fwidth(c.a),.06)+.5,0.,1.); if(a<.06)discard; c.rgb/=max(c.a,.25); float q=min(1.,dot(vQ,vQ)*1.3); vec3 N=normalize(vR*vQ.x+vO*vQ.y+vF*sqrt(1.-q)+vec3(0.,.25,0.)); done(c.rgb*c.rgb*vT*leafLight(N,.72,vV)*1.75,a,distance(cameraPosition,vW)); }`});
    this.cards=new THREE.Mesh(q,this.far); this.cards.frustumCulled=false; this.group.add(this.cards);
    for(const [k,g,a,v,s,w,t] of low){ const n=a.length/5,m=new THREE.InstancedMesh(this.geo[g].leaf.clone(),this.leaf,n); this.fill(m,{a,v,s,w,t},[...Array(n).keys()]); m.frustumCulled=false; this.group.add(m); }
    for(const o of this.near){ o.max=o.g==='bush'||o.g==='ball'?this.opt.phone?120:420:this.opt.phone?10:34; for(const p of['leaf','wood']){ if(!this.geo[o.g][p])continue; const m=new THREE.InstancedMesh(this.geo[o.g][p].clone(),this[p],o.max); m.count=0; m.frustumCulled=false; this.group.add(m); (o.m??=[]).push(m); this.fill(m,o,[]); } } }
  // where the trees stand: x, y, z, how high, how far their branches reach
  crowns(){ const l=[]; for(const o of this.near){ if(o.g==='bush'||o.g==='ball')continue; for(let i=0;i<o.a.length/5;i++){ const s=o.a[i*5+3]*o.s; l.push([o.a[i*5],o.a[i*5+2],-o.a[i*5+1],this.row[o.g].h*s,this.row[o.g].R*s*.5]); } } return l; }
  fill(m,o,ids){ const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color(); const n=m.instanceMatrix.count; if(!m.geometry.attributes.vis)m.geometry.setAttribute('vis',new THREE.InstancedBufferAttribute(new Float32Array(n*2),2)); const V=m.geometry.attributes.vis; m.count=ids.length;
    ids.forEach((i,j)=>{ const [x,y,z,s,r]=o.a.subarray(i*5,i*5+5),k=s*o.s; M.compose(new THREE.Vector3(x,z,-y),Q.setFromAxisAngle(Y,r),new THREE.Vector3(k*o.w,k,k*o.w)); m.setMatrixAt(j,M); const b=.88+((i*37)%100)/100*.24; m.setColorAt(j,c.setRGB(o.t[0]*b,o.t[1]*b,o.t[2]*b)); V.setXY(j,o.v?o.v[i*2]/255:1,o.v?o.v[i*2+1]/255:1); });
    if(!m.instanceColor)m.setColorAt(0,c.setRGB(1,1,1)); m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=V.needsUpdate=true; }
  update(eye){ if(this.last.distanceToSquared(eye)<9)return; this.last.copy(eye); const R=this.opt.phone?26:52; let reach=R;
    for(const o of this.near){ const r=R*Math.max(.35,Math.min(1,this.row[o.g].R*o.s/3.5)),l=[],c=this.cell,i0=Math.floor((eye.x-r)/c),i1=Math.floor((eye.x+r)/c),j0=Math.floor((eye.z-r)/c),j1=Math.floor((eye.z+r)/c); for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const n of o.cells.get(i+','+j)||[]){ const s=o.a[n*5+3]*o.s,d=Math.hypot(o.a[n*5]-eye.x,o.a[n*5+2]+this.row[o.g].c.y*s-eye.y,-o.a[n*5+1]-eye.z); if(d<R*Math.max(.35,Math.min(1,this.row[o.g].R*s/3.5)))l.push([d,n]); }
      l.sort((a,b)=>a[0]-b[0]); if(l.length>o.max){ reach=Math.min(reach,l[o.max][0]/Math.max(.35,Math.min(1,this.row[o.g].R*o.s/3.5))); } o.l=l; }
    for(const o of this.near){ const ids=o.l.filter(([d,n])=>d<reach*Math.max(.35,Math.min(1,this.row[o.g].R*o.a[n*5+3]*o.s/3.5))).slice(0,o.max).map(q=>q[1]); for(const m of o.m)this.fill(m,o,ids); } this.far.uniforms.reach.value=reach; }
}
