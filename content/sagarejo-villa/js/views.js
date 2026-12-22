// Viewpoints. eye/look are in plan metres: x along the entrance wall, y towards the terrace, z above that floor.
// ev is the exposure in the morning, ee after dark.
export const VIEWS = {
  kitchen:  {eye:[3.45,4.75,1.55], look:[1.45,9.4,1.12], ev:1.05, ee:0.7},
  living:   {eye:[4.75,9.0,1.5],   look:[6.75,3.9,1.12], ev:1.15, ee:0.7},
  hall:     {eye:[7.35,1.35,1.55], look:[2.2,1.9,1.35],  ev:1.35, ee:0.0},
  wc:       {eye:[2.55,1.0,1.5],   look:[.7,.6,.95],     ev:.8,   ee:-1.0},
  bedroom1: {eye:[8.5,2.3,1.5],    look:[10.8,5.35,1.0], ev:1.0,  ee:.35},
  bath1:    {eye:[10.05,1.7,1.6],  look:[11.4,.55,.85],  ev:.55,  ee:-0.9},
  landing:  {eye:[4.75,1.25,1.6],  look:[1.2,2.1,.75],   ev:.75,  ee:0.1},
  bedroom2: {eye:[3.45,6.95,1.5],  look:[.6,9.2,.9],     ev:.85,  ee:.35},
  bath2:    {eye:[1.95,5.6,1.6],   look:[3.5,4.6,.8],    ev:.55,  ee:-0.9},
  bedroom3: {eye:[7.35,4.3,1.5],   look:[4.7,7.4,.9],    ev:.85,  ee:.35},
  bath3:    {eye:[5.85,2.2,1.6],   look:[4.7,3.6,.85],   ev:.55,  ee:-0.9},
  bedroom4: {eye:[8.45,2.3,1.5],   look:[11.2,5.1,.85],  ev:.85,  ee:.35},
  bath4:    {eye:[9.8,1.75,1.6],   look:[11.4,.55,.85],  ev:.55,  ee:-0.9},
  terrace:  {eye:[2.4,16.1,1.75],  look:[6.7,8.6,2.2],   ev:-.15, ee:1.25, name:'Terrace', floor:0},
  exterior: {orbit:true, ev:-.1, ee:1.55, name:'Exterior'},
};
// Outside, the camera circles the house. from/at are absolute plan metres.
export const SIDES = {
  front:   {name:'Front',   from:[17.6,22.6,1.7], at:[5.7,8.6,2.75], fov:48},
  corner:  {name:'Corner',  from:[-2.9,20.8,1.45], at:[6.2,8.3,2.7], fov:56},
  terraces:{name:'Garden',  from:[7.4,29.5,2.1], at:[6,8,3.0], fov:33},
  arrival: {name:'Arrival', from:[7.2,-8.9,1.7], at:[2.7,1.5,2.75], fov:54, ev:.55},
  above:   {name:'Above',   from:[25,33,21],      at:[5.6,7.4,.6],  fov:38},
};
for (const k in SIDES) { const s=SIDES[k], [x,y,z]=s.from, [u,v,w]=s.at, d=Math.hypot(x-u,y-v,z-w); s.orbit={tx:u,ty:w,tz:v,az:Math.atan2(x-u,y-v),pol:Math.acos((z-w)/d),fov:s.fov,h:2*d*Math.tan(s.fov*Math.PI/360)}; }
export const NAV = ['exterior','terrace','|','kitchen','living','hall','bedroom1','|','landing','bedroom2','bedroom3','bedroom4'];
export const TOUR = [['exterior','front',0],['exterior','corner',0],['exterior','terraces',0],['exterior','arrival',0],['hall','',0],['kitchen','',0],['living','',0],['terrace','',0],['landing','',0],['bedroom2','',0],['bedroom4','',0],['living','',1],['terrace','',1],['exterior','corner',1],['exterior','front',1]];
