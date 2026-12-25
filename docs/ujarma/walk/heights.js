// How high the ground, the roofs and the crowns of the trees are, so that nobody flies through them. From model/webpack.py.
import {columns} from './unpack.js';
export class Heights{
  constructor(buf,head){ this.land=this.grid(buf,head.land); this.top=this.grid(buf,head.top); this.tall=this.top.v.slice(); }
  grid(buf,h){ const [x,y,nx,ny,d]=h.box,q=columns(new Uint16Array(buf,h.at,nx*ny),nx*ny,1),v=new Float32Array(nx*ny); for(let i=0;i<v.length;i++)v[i]=q[i]/100-100; return {x,y,nx,ny,d,v}; }
  // the ground at a spot of the scene (x to the east, z to the south)
  ground(x,z){ const g=this.land,u=Math.min(g.nx-1.001,Math.max(0,(x-g.x)/g.d)),v=Math.min(g.ny-1.001,Math.max(0,(-z-g.y)/g.d)),i=u|0,j=v|0,a=u-i,b=v-j,q=g.v,n=g.nx,k=j*n+i; return (q[k]*(1-a)+q[k+1]*a)*(1-b)+(q[k+n]*(1-a)+q[k+n+1]*a)*b; }
  cell(x,z){ const g=this.top,i=Math.floor((x-g.x)/g.d),j=Math.floor((-z-g.y)/g.d); return i<0||j<0||i>=g.nx||j>=g.ny?-1:j*g.nx+i; }
  roof(x,z){ const c=this.cell(x,z),l=this.ground(x,z); return c<0?l:Math.max(l,this.top.v[c]); }
  crown(x,z){ const c=this.cell(x,z),l=this.ground(x,z); return c<0?l+5:Math.max(l,this.tall[c]); }
  tree(x,z,h,r){ for(let a=-r;a<=r;a+=2)for(let b=-r;b<=r;b+=2){ const c=this.cell(x+a,z+b); if(c>=0)this.tall[c]=Math.max(this.tall[c],h); } }
  // how steeply one must look down on a point to see it over everything in between, from this side and distance
  over(at,yaw,dist,own){ const u=Math.sin(yaw),v=Math.cos(yaw); let a=.06; for(let s=own;s<dist+8;s+=4){ const x=at.x+u*s,z=at.z+v*s,h=(s>dist-16?this.crown(x,z)+4:this.roof(x,z)+2.5)-at.y; if(h>0)a=Math.max(a,Math.atan2(h,s)); } return Math.min(a,1.25); }
  // where a tap meets the ground or a roof
  hit(p,d){ for(let t=5;t<1500;t+=Math.max(.6,t*.004)){ const x=p.x+d.x*t,y=p.y+d.y*t,z=p.z+d.z*t; if(y<=this.roof(x,z))return {x,y,z}; } return null; }
}
