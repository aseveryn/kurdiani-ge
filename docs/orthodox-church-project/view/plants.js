// Trees are pictures that turn to the viewer (../model/webtrees.py: 8 sides, 3 heights of view, blended so that nothing jumps); lavender and feather grass are real leaves.
import * as THREE from 'three';
import {U,COMMON} from './surfaces.js';
const LIT=`vec3 leafLight(vec3 N,float ao,vec2 v){ float w=max(0.,dot(N,sun)*.62+.38); vec3 D=sunC*w*w*1.05*v.x*(.30+.70*ao)+ambD*(.25+.75*v.y)*(.35+.65*ao)*(.6+.4*N.y); vec3 E=(ambE*(.3+.7*v.y)*(.6+.4*N.y)+vec3(.030,.020,.009))*(.45+.55*ao)*.85; return mix(D,E,eve); }`;
const LOW={lavender_a:['lavender',.52,1.35,[.42,.36,.52]],feather_a:['feather',1.08,1.2,[.42,.36,.25]]},TREE=[.74,.72,.66];
export class Plants{
  // T: trees.json, tex: trees (picture), leaves, leaves_a; data: x y z size turn; vis: how much sun and sky reaches each one
  constructor(gltf,T,tex,data,vis){ this.group=new THREE.Group(); this.trees(T,tex.trees,data,vis); this.low(gltf,tex,data,vis); }
  trees(T,map,data,vis){ const L=[]; for(const k in T.kinds){ const a=data[k],v=vis[k],q=T.kinds[k]; for(let i=0;i<a.length/5;i++)L.push([a[i*5],a[i*5+2]+q.h/2*a[i*5+3],-a[i*5+1],q.R/.97*a[i*5+3],q.row,a[i*5+4],v[i*2]/255,v[i*2+1]/255,.86+((i*37)%100)/100*.28]); }
    const n=L.length,P=new Float32Array(n*4),I=new Float32Array(n*4),B=new Float32Array(n); L.forEach((p,i)=>{ P.set(p.slice(0,4),i*4); I.set(p.slice(4,8),i*4); B[i]=p[8]; });
    const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4)); g.setAttribute('iI',new THREE.InstancedBufferAttribute(I,4)); g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,1)); g.instanceCount=n;
    const m=new THREE.ShaderMaterial({uniforms:{...U,map:{value:map},grid:{value:new THREE.Vector2(T.cols,T.rows)},tone:{value:new THREE.Vector3(...TREE)}},alphaToCoverage:true,side:THREE.DoubleSide,
      vertexShader:`attribute vec4 iP,iI; attribute float iB; uniform vec2 grid; varying vec2 vA,vB,vC,vD,vQ,vV,vM; varying vec3 vR,vO,vF; varying float vT;
        void main(){ vec3 d=normalize(cameraPosition-iP.xyz); float e=clamp(asin(clamp(d.y,-1.,1.)),0.,1.12),r=e<.5?e/.5:1.+(e-.5)/.62; float a=mod((atan(d.x,d.z)-iI.y)/6.2831853*8.+16.,8.),a0=floor(a),a1=mod(a0+1.,8.),r0=min(floor(r),1.); vM=vec2(smoothstep(.2,.8,a-a0),smoothstep(.15,.85,r-r0));
          vec2 q=vec2(position.x,-position.y)*.985*.5+.5; q.y+=iI.x; vA=(q+vec2(r0*8.+a0,0.))/grid; vB=(q+vec2(r0*8.+a1,0.))/grid; vC=(q+vec2((r0+1.)*8.+a0,0.))/grid; vD=(q+vec2((r0+1.)*8.+a1,0.))/grid; vQ=position.xy;
          vec3 R=normalize(vec3(d.z,0.,-d.x)+vec3(1e-5,0.,0.)),O=normalize(cross(d,R)); vR=R; vO=O; vF=d; vV=iI.zw; vT=iB; gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+(R*position.x+O*position.y)*iP.w,1.); }`,
      fragmentShader:COMMON+LIT+`uniform sampler2D map; uniform vec3 tone; varying vec2 vA,vB,vC,vD,vQ,vV,vM; varying vec3 vR,vO,vF; varying float vT;
        void main(){ vec4 p=mix(mix(texture2D(map,vA),texture2D(map,vB),vM.x),mix(texture2D(map,vC),texture2D(map,vD),vM.x),vM.y); float a=clamp((p.a-.42)/max(fwidth(p.a),.06)+.5,0.,1.); if(a<.06)discard; float q=min(1.,dot(vQ,vQ)*1.5); vec3 N=normalize(vR*vQ.x+vO*vQ.y+vF*sqrt(1.-q)+vec3(0.,.25,0.)); done(p.rgb*p.rgb*tone*vT*leafLight(N,.85,vV),a,0.); }`});
    const o=new THREE.Mesh(g,m); o.frustumCulled=false; this.group.add(o); this.cards=o; }
  low(gltf,tex,data,vis){ const mat=new THREE.ShaderMaterial({uniforms:{...U,map:{value:tex.leaves},mask:{value:tex.leaves_a}},side:THREE.DoubleSide,alphaToCoverage:true,
      vertexShader:`attribute vec4 color; attribute vec2 vis; varying vec2 vU,vV; varying vec3 vN,vT; varying float vA; void main(){ vU=uv; vA=color.r; vV=vis; vT=instanceColor; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader:COMMON+LIT+`uniform sampler2D map,mask; varying vec2 vU,vV; varying vec3 vN,vT; varying float vA; void main(){ float a=texture2D(mask,vU).r; a=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.); if(a<.05)discard; done(texture2D(map,vU).rgb*vT*leafLight(normalize(vN),vA,vV)*1.55,a,0.); }`});
    const geo={}; gltf.scene.traverse(o=>{ if(o.isMesh)geo[o.name.replace('_leaf','')]=o.geometry; }); const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color();
    for(const k in LOW){ if(!data[k])continue; const [g,h,w,t]=LOW[k],a=data[k],v=vis[k],n=a.length/5,q=geo[g].clone(); q.computeBoundingBox(); const s0=h/q.boundingBox.max.y,V=new Float32Array(n*2),m=new THREE.InstancedMesh(q,mat,n);
      for(let i=0;i<n;i++){ const [x,y,z,s,r]=a.subarray(i*5,i*5+5),b=s*s0,l=.88+((i*37)%100)/100*.24; M.compose(new THREE.Vector3(x,z,-y),Q.setFromAxisAngle(Y,r),new THREE.Vector3(b*w,b,b*w)); m.setMatrixAt(i,M); m.setColorAt(i,c.setRGB(t[0]*l,t[1]*l,t[2]*l)); V[i*2]=v[i*2]/255; V[i*2+1]=v[i*2+1]/255; }
      q.setAttribute('vis',new THREE.InstancedBufferAttribute(V,2)); m.frustumCulled=false; this.group.add(m); } }
}
