// Turning aluminium slats outside the big glass, let down. 1: half open. 2: closed.
// The sizes come from model/shutters.py, so the page hangs exactly what the pictures show.
import * as THREE from 'three';
const DIM=[1,.88,.76], HOW=[,'open','closed'], GAIN=[2.1,.75];            // how much of the stored daylight still reaches the rooms, measured from Blender pictures with and without them
export class Shutters {
  constructor(D) { this.kind=0; this.D=D; this.root=new THREE.Group(); this.u={dim:{value:1}}; this.gain={value:1};
    this.metal=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(.38,.375,.36),roughness:.42,metalness:.35,side:THREE.DoubleSide,envMapIntensity:.62}); this.metal.shadowSide=THREE.DoubleSide;
    // the mirrored surroundings are caught from one point, open sky outside and lamps inside; a grey slat under the roof takes less of their colour, and gain matches its brightness to the Blender pictures
    this.metal.onBeforeCompile=s=>{s.uniforms.gain=this.gain;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float gain;').replace('#include <opaque_fragment>','outgoingLight+=(reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular)*(gain-1.);\noutgoingLight=mix(vec3(dot(outgoingLight,vec3(.2126,.7152,.0722))),outgoingLight,.35);\n#include <opaque_fragment>');};
    this.mats=[this.metal]; }
  make(kind) { const P=this.D.profile[HOW[kind]], N=P.length, v=[], n=[], ix=[];
    for (const o of this.D.open) {
      const s=o.k==='W'?-1:1, at=o.k==='S'?(u,p,h)=>[u,h,o.c+p]:(u,p,h)=>[o.c+s*p,h,u], dir=o.k==='S'?(u,p,h)=>[u,h,p]:(u,p,h)=>[s*p,h,u], turn=o.k==='E';          // along the glass, outwards, up -> the scene
      const tri=(a,b,c)=>turn?ix.push(a,c,b):ix.push(a,b,c);
      const box=(u0,p0,h0,u1,p1,h1)=>{ for (const [q,m] of [[[[u0,p1,h0],[u1,p1,h0],[u1,p1,h1],[u0,p1,h1]],[0,1,0]],[[[u1,p0,h0],[u0,p0,h0],[u0,p0,h1],[u1,p0,h1]],[0,-1,0]],[[[u0,p1,h1],[u1,p1,h1],[u1,p0,h1],[u0,p0,h1]],[0,0,1]],[[[u0,p0,h0],[u1,p0,h0],[u1,p1,h0],[u0,p1,h0]],[0,0,-1]]]) { const k=v.length/3; for (const c of q) { v.push(...at(...c)); n.push(...dir(...m)); } tri(k,k+1,k+2); tri(k,k+2,k+3); } };
      for (const z of o.slats) { const k=v.length/3;
        for (const u of [o.a,o.b]) P.forEach(([p,q],i)=>{ const [a,b]=P[Math.max(0,i-1)],[c,d]=P[Math.min(N-1,i+1)],l=Math.hypot(c-a,d-b); v.push(...at(u,p,z+q)); n.push(...dir(0,-(d-b)/l,(c-a)/l)); });
        for (let i=0;i<N-1;i++) { tri(k+i,k+N+i+1,k+N+i); tri(k+i,k+i+1,k+N+i+1); } }
      const zb=o.z0+.034, w=o.b-o.a; box(o.a,-.03,zb-.02,o.b,.03,zb);          // bottom rail, then the tapes that carry the slats
      for (const t of w>1.2?[.12,.5,.88]:[.2,.8]) for (const e of [-1,1]) box(o.a+w*t-.004,e*.036-.0006,zb,o.a+w*t+.004,e*.036+.0006,o.z1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setIndex(ix);
    const m=new THREE.Mesh(g,this.metal); m.castShadow=m.receiveShadow=true; this.root.add(m); return m; }
  set(kind,eve) { this.kind=kind; if (kind) this['g'+kind]??=this.make(kind); for (const k of [1,2]) if (this['g'+k]) this['g'+k].visible=k===kind; this.light(eve); }
  seen(outside,eve) { this.gain.value=outside?eve?1:GAIN[0]:GAIN[1]; }
  light(eve) { this.u.dim.value=eve?1:DIM[this.kind]; }
  // nobody walks through lowered slats
  stops(x,y,f) { return !!this.kind&&this.D.open.some(o=>o.k==='S'&&(o.z0>1)===!!f&&Math.abs(y-o.c)<.22&&x>o.a-.1&&x<o.b+.1); }
}
