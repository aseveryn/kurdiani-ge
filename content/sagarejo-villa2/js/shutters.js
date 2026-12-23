// Shutters before the six south openings, let down but not shut. 1: roll-down curtain of clear polycarbonate, stopped above the floor. 2: aluminium slats that turn, half open.
// The sizes come from model/shutters.py, so the page hangs exactly what the pictures show.
import * as THREE from 'three';
const DIM=[1,.90,.84];            // how much of the stored daylight still reaches the rooms, measured from Blender pictures with and without them
export class Shutters {
  constructor(D,glass) { this.kind=0; this.D=D; this.root=new THREE.Group(); this.u={dim:{value:1}};
    this.metal=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(.055,.054,.052),roughness:.42,metalness:.35,side:THREE.DoubleSide,envMapIntensity:.62}); this.joint=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(.05,.05,.052),roughness:.4,metalness:.5,side:THREE.DoubleSide,envMapIntensity:.7});
    this.metal.shadowSide=this.joint.shadowSide=THREE.DoubleSide; this.mats=[this.metal,this.joint];
    this.pane=glass.clone(); this.pane.uniforms=glass.uniforms; this.pane.fragmentShader=glass.fragmentShader.replace('.05+f*.85','.13+f*.85'); }
  boxes(L) { const v=[],n=[],ix=[]; for (const [x0,y0,z0,x1,y1,z1] of L) for (const [a,b,c,d,m] of [[[x0,z0,y1],[x1,z0,y1],[x1,z1,y1],[x0,z1,y1],[0,0,1]],[[x1,z0,y0],[x0,z0,y0],[x0,z1,y0],[x1,z1,y0],[0,0,-1]],[[x0,z1,y1],[x1,z1,y1],[x1,z1,y0],[x0,z1,y0],[0,1,0]],[[x0,z0,y0],[x1,z0,y0],[x1,z0,y1],[x0,z0,y1],[0,-1,0]]]) { const k=v.length/3; v.push(...a,...b,...c,...d); n.push(...m,...m,...m,...m); ix.push(k,k+1,k+2,k,k+2,k+3); } return this.geo(v,n,ix); }
  geo(v,n,ix) { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setIndex(ix); return g; }
  make(kind) { const g=new THREE.Group(), add=(G,m,cast)=>{const o=new THREE.Mesh(G,m);o.castShadow=cast;o.receiveShadow=cast;g.add(o);return o;}, B=[];
    if (kind===2) { const v=[],n=[],ix=[],P=this.D.profile,N=P.length; for (const o of this.D.open) { const y=o.y+.006; for (const z of o.slats) { const k=v.length/3; for (const x of [o.x0,o.x1]) P.forEach(([p,q],i)=>{const [a,b]=P[Math.max(0,i-1)],[c,d]=P[Math.min(N-1,i+1)],l=Math.hypot(c-a,d-b);v.push(x,z+q,y+p);n.push(0,(c-a)/l,-(d-b)/l);}); for (let i=0;i<N-1;i++) ix.push(k+i,k+N+i,k+N+i+1,k+i,k+N+i+1,k+i+1); }
        const zb=o.slats.at(-1)-.064; B.push([o.x0,y-.03,zb-.02,o.x1,y+.03,zb]); for (let i=0;i<3;i++) { const x=o.x0+(o.x1-o.x0)*(.12+.38*i); for (const s of [-1,1]) B.push([x-.004,y+s*.036-.0006,zb,x+.004,y+s*.036+.0006,o.z1]); } }
      add(this.geo(v,n,ix),this.metal,true); add(this.boxes(B),this.metal,true); }
    else { const v=[],n=[],ix=[]; for (const o of this.D.open) { const y=o.y-.015; for (const [a,b] of o.panes) { const k=v.length/3; v.push(o.x0,a,y,o.x1,a,y,o.x1,b,y,o.x0,b,y); for(let i=0;i<4;i++)n.push(0,0,1); ix.push(k,k+1,k+2,k,k+2,k+3); B.push([o.x0,y-.012,a-.0175,o.x1,y+.012,a]); } const z=o.panes.at(-1)[0]-.0175; B.push([o.x0,y-.014,z-.10,o.x1,y+.014,z]); }
      const p=add(this.geo(v,n,ix),this.pane,false); p.renderOrder=11; this.panes=p; add(this.boxes(B),this.joint,true); }
    this.root.add(g); return g; }
  set(kind,eve) { this.kind=kind; if (kind) this['g'+kind]??=this.make(kind); for (const k of [1,2]) if (this['g'+k]) this['g'+k].visible=k===kind; this.light(eve); }
  light(eve) { this.u.dim.value=eve?1:DIM[this.kind]; }
  // nobody walks through a lowered shutter
  stops(x,y,f,J) { return !!this.kind&&this.D.open.some(o=>(o.z0>1)===!!f&&Math.abs(y-o.y)<.22&&x>o.x0-.1&&x<o.x1+.1); }
}
