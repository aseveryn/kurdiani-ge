import * as THREE from 'three';
// Restores the packed geometry written by model/pack.py to ordinary arrays.
const NAME={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color'};
function columns(src,count,size){ // bytes apart and differenced, column by column
  const T=src.constructor, w=T.BYTES_PER_ELEMENT, b=new Uint8Array(src.buffer,src.byteOffset,src.byteLength), n=count*size, out=new T(n);
  for(let c=0,k=0;c<size;c++){let v=0;for(let i=0;i<count;i++,k++){v+=w===2?b[k]|b[k+n]<<8:b[k];out[i*size+c]=v;v=out[i*size+c];}} return out; }
export function unpack(scene){ const done=new Map(), geos=new Set(); scene.traverse(o=>{if(o.isMesh)geos.add(o.geometry);});
  const fix=(a,q)=>{ if(done.has(a))return done.get(a); const s=a.itemSize,x=columns(a.array,a.count,s); let r; if(q[0]==='f'){r=new Float32Array(x.length);for(let i=0;i<x.length;i++)r[i]=x[i]*q[1+s+i%s]+q[1+i%s];r=new THREE.BufferAttribute(r,s);} else if(q[0]==='n'){r=new Float32Array(x.length);for(let i=0;i<x.length;i++)r[i]=x[i]/127;r=new THREE.BufferAttribute(r,s);} else r=new THREE.BufferAttribute(x,s,a.normalized); done.set(a,r); return r; };
  for(const g of geos){const q=g.userData.q;if(!q)continue;for(const k in NAME)if(q[k])g.setAttribute(NAME[k],fix(g.attributes[NAME[k]],q[k]));g.setIndex(fix(g.index,q.INDEX));delete g.userData.q;} return scene; }
