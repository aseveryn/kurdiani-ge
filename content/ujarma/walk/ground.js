// Where one can walk, how high the ground and the roofs are. The maps come from model/webglb.py.
export class Ground{
  constructor(buf,head){ const w=head.walk,[x,y,nx,ny,d]=w.box; Object.assign(this,{X:x,Y:y,nx,ny,d}); this.z=new Uint16Array(buf,w.at,nx*ny); this.e=new Uint8Array(buf,w.e,nx*ny);
    this.land=this.grid(buf,head.land); this.top=this.grid(buf,head.top); }
  grid(buf,h){ const [x,y,nx,ny,d]=h.box; return {x,y,nx,ny,d,v:new Float32Array(buf,h.at,nx*ny)}; }
  // height of the land or of the highest roof at a spot of the scene (x to the east, z to the south)
  at(g,x,z){ const u=Math.min(g.nx-1.001,Math.max(0,(x-g.x)/g.d)),v=Math.min(g.ny-1.001,Math.max(0,(-z-g.y)/g.d)),i=u|0,j=v|0,a=u-i,b=v-j,q=g.v,n=g.nx,k=j*n+i; return (q[k]*(1-a)+q[k+1]*a)*(1-b)+(q[k+n]*(1-a)+q[k+n+1]*a)*b; }
  roof(x,z){ const g=this.top,l=this.at(this.land,x,z); if(x<g.x||-z<g.y||x>g.x+g.nx*g.d||-z>g.y+g.ny*g.d)return l; const i=Math.min(g.nx-1,((x-g.x)/g.d)|0),j=Math.min(g.ny-1,((-z-g.y)/g.d)|0); return Math.max(l,g.v[j*g.nx+i]); }
  cell(x,z){ const i=Math.floor((x-this.X)/this.d),j=Math.floor((-z-this.Y)/this.d); return i<0||j<0||i>=this.nx||j>=this.ny?-1:j*this.nx+i; }
  floor(c){ return c<0||!this.z[c]?NaN:this.z[c]/100-60; }
  mid(c){ return [this.X+(c%this.nx+.5)*this.d,-(this.Y+((c/this.nx|0)+.5)*this.d)]; }
  step(c,a,b){ const n=this.nx,i=c%n,j=c/n|0; if(i+a<0||i+a>=n||j+b<0||j+b>=this.ny)return -1; const t=c+a+b*n; if(!this.z[t])return -1; if(a===1&&this.e[c]&1||a===-1&&this.e[t]&1||b===1&&this.e[c]&2||b===-1&&this.e[t]&2)return -1; return t; }
  height(x,z){ const c=this.cell(x,z),h=this.floor(c); if(isNaN(h))return h; let s=0,w=0; const r=this.d*.9; for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){ const q=this.cell(x+a*r*.7,z+b*r*.7),v=this.floor(q); if(isNaN(v)||Math.abs(v-h)>.45)continue; const k=a||b?.6:1; s+=v*k;w+=k; } return s/w; }
  // is the straight way free?
  free(x0,z0,x1,z1){ let c=this.cell(x0,z0); const e=this.cell(x1,z1); if(c<0||e<0||!this.z[c])return false; const dx=x1-x0,dy=-(z1-z0),sx=Math.sign(dx),sy=Math.sign(dy),ux=(x0-this.X)/this.d,uy=(-z0-this.Y)/this.d; let tx=dx?((sx>0?Math.floor(ux)+1-ux:ux-Math.floor(ux))*this.d)/Math.abs(dx):9,ty=dy?((sy>0?Math.floor(uy)+1-uy:uy-Math.floor(uy))*this.d)/Math.abs(dy):9; const ax=dx?this.d/Math.abs(dx):9,ay=dy?this.d/Math.abs(dy):9;
    for(let n=0;c!==e&&n<4000;n++){ if(tx<ty){if(tx>1)break;c=this.step(c,sx,0);tx+=ax;}else{if(ty>1)break;c=this.step(c,0,sy);ty+=ay;} if(c<0)return false; } return true; }
  move(p,dx,dz){ const go=(a,b)=>{ const l=Math.hypot(a,b); if(l<1e-6)return false; const k=1+.3/l; if(!this.free(p.x,p.z,p.x+a*k,p.z+b*k))return false; p.x+=a;p.z+=b; return true; }; return go(dx,dz)||(Math.abs(dx)>Math.abs(dz)?go(dx,0)||go(0,dz):go(0,dz)||go(dx,0)); }
  near(x,z,r=14){ const c=this.cell(x,z); if(c>=0&&this.z[c])return c; let best=-1,d=r*r; const n=Math.ceil(r/this.d); for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){ const q=(a*a+b*b)*this.d*this.d; if(q>=d)continue; const t=this.cell(x+a*this.d,z+b*this.d); if(t>=0&&this.z[t]&&this.room(t)){d=q;best=t;} } return best; }
  room(c){ return this.step(c,1,0)>=0&&this.step(c,-1,0)>=0&&this.step(c,0,1)>=0&&this.step(c,0,-1)>=0; }
  // the way round obstacles, as a few straight pieces
  path(x0,z0,x1,z1){ if(this.free(x0,z0,x1,z1))return [[x1,z1]]; const a=this.cell(x0,z0),b=this.cell(x1,z1); if(a<0||b<0||!this.z[a]||!this.z[b])return null; const from=new Int32Array(this.nx*this.ny).fill(-1),q=[a]; from[a]=a; const S=[[1,0],[-1,0],[0,1],[0,-1]];
    for(let i=0;i<q.length&&from[b]<0&&i<260000;i++){ const c=q[i]; for(const [u,v] of S){const t=this.step(c,u,v);if(t>=0&&from[t]<0){from[t]=c;q.push(t);}} for(const u of[1,-1])for(const v of[1,-1]){ const p=this.step(c,u,0),r=this.step(c,0,v); if(p<0||r<0)continue; const t=this.step(p,0,v); if(t>=0&&this.step(r,u,0)===t&&from[t]<0){from[t]=c;q.push(t);} } }
    if(from[b]<0)return null; const l=[[x1,z1]]; for(let c=from[b];c!==a;c=from[c])l.push(this.mid(c)); l.reverse(); const out=[]; let p=[x0,z0],i=0; while(i<l.length){ let k=Math.min(l.length-1,i+240); while(k>i&&!this.wide(...p,...l[k]))k=i+((k-i)>>1); out.push(l[k]); p=l[k]; i=k+1; } return out; }
  wide(x0,z0,x1,z1){ const l=Math.hypot(x1-x0,z1-z0)||1,a=(z1-z0)/l*.24,b=-(x1-x0)/l*.24; return this.free(x0,z0,x1,z1)&&this.free(x0+a,z0+b,x1+a,z1+b)&&this.free(x0-a,z0-b,x1-a,z1-b); }
  // where a look or a tap meets the ground (or a roof, from the air)
  hit(p,d,air){ const s=air?.6:.12,far=air?1400:140; for(let t=s;t<far;t+=air?Math.max(s,t*.004):s){ const x=p.x+d.x*t,y=p.y+d.y*t,z=p.z+d.z*t; if(air){ if(y<=this.roof(x,z))return {x,y,z}; } else { const h=this.floor(this.cell(x,z)); if(!isNaN(h)&&y<=h&&y>h-.7)return {x,y:h,z}; if(y<this.at(this.land,x,z)-2)return null; } } return null; }
}
