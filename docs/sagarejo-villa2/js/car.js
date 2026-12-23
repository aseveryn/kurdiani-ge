// The car under the carport. Its shape comes from model/car.py; paint, chrome and glass live from what they mirror, so it gets its own
// picture of the surroundings, taken from where it stands. The light on it was baked per point: morning in rgb, evening in alpha.
import * as THREE from 'three';
const LOOK={ // colour, roughness, metal, clear coat
  carpaint:[[.050,.100,.155],.30,.82,1], carglass:[[.010,.012,.013],.03,0,0], cartrim:[[.010,.010,.011],.18,0,0], cardark:[[.010,.010,.010],.65,0,0], caralloy:[[.62,.62,.62],.24,1,0], cartyre:[[.018,.018,.018],.9,0,0],
  carred:[[.42,.008,.012],.12,0,0], carlight:[[.75,.78,.80],.16,0,0], carsteel:[[.42,.42,.43],.28,1,0], carblue:[[.02,.10,.42],.3,0,0], carwhite:[[.72,.72,.70],.45,0,0] };
export class Car {
  constructor(gltf,J,shader) { this.box=J.car; this.mats=[]; this.u={ck:{value:1},ce:{value:0}}; this.at=new THREE.Vector3((J.car[0]+J.car[2])/2,1.0,(J.car[1]+J.car[3])/2); this.root=gltf.scene; this.root.name='car';
    this.root.traverse(o=>{ if(!o.isMesh)return; const [c,r,m,k]=LOOK[o.material.name], q=new (k?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({color:new THREE.Color().setRGB(...c),roughness:r,metalness:m,vertexColors:true,side:THREE.DoubleSide}); if(k){q.clearcoat=k;q.clearcoatRoughness=.03;} q.shadowSide=THREE.DoubleSide;
      q.onBeforeCompile=s=>{ shader(s); s.uniforms.ck=this.u.ck; s.uniforms.ce=this.u.ce; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float ck,ce;').replace('#include <color_fragment>','')
        .replace('#include <lights_fragment_end>',`{ vec4 lt=vColor*vColor; irradiance+=mix(lt.rgb,lt.a*vec3(1.2,.98,.72),ce)*ck; float shade=clamp(pow(mix(dot(lt.rgb,vec3(.3333)),lt.a,ce)*mix(45.,90.,ce),.5),.10,1.); radiance*=shade;
        #ifdef USE_CLEARCOAT
          clearcoatRadiance*=shade;
        #endif
        }\n#include <lights_fragment_end>`); };
      q.customProgramCacheKey=()=>'car'+k; o.material=q; o.castShadow=o.receiveShadow=true; this.mats.push(q); }); }
  mood(eve,k) { this.u.ck.value=k; this.u.ce.value=eve?1:0; }
  env(t) { for(const m of this.mats) if(m.envMap!==t){const had=!!m.envMap;m.envMap=t;if(!had)m.needsUpdate=true;} }
}
