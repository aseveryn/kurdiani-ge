// Viewpoints. eye/look are in plan metres: x along the house to the east, y towards the terrace and the view, z above that floor.
// ev is the exposure in the morning, ee after dark. Names are [Russian, English, Georgian].
export const VIEWS = {
  living:   {eye:[3.5,2.75,1.55],  look:[9.0,9.6,1.2],   ev:.75,  ee:.1},
  stove:    {eye:[6.55,3.05,1.5],  look:[2.9,5.15,1.0],  ev:.85,  ee:-.35, room:'living', name:['У печки','By the stove','ღუმელთან'], floor:0},
  kitchen:  {eye:[7.75,4.25,1.55], look:[10.6,1.3,1.05], ev:1.0,  ee:-.25},
  hall:     {eye:[-1.3,2.72,1.55], look:[4.6,2.72,1.3],  ev:1.35, ee:-.65},
  parents:  {eye:[2.0,4.75,1.5],   look:[-1.5,5.9,1.0],  ev:.85,  ee:-.1},
  shower:   {eye:[.36,1.72,1.6],   look:[-1.5,.75,1.15],  ev:.7,   ee:-.9},
  utility:  {eye:[6.75,1.7,1.6],   look:[8.1,.5,.85],    ev:.9,   ee:-.6},
  landing:  {eye:[8.2,2.1,1.6],    look:[1.4,1.0,1.1],   ev:.9,   ee:-.45},
  main:     {eye:[11.5,3.3,1.5],   look:[8.2,5.7,.95],   ev:.85,  ee:-.1},
  dressing: {eye:[9.7,2.95,1.55],  look:[9.4,.5,1.1],    ev:.9,   ee:-.3},
  ensuite:  {eye:[10.55,2.25,1.6], look:[11.8,.9,.95],   ev:.6,   ee:-.9},
  bedroom1: {eye:[1.8,3.4,1.5],    look:[-1.2,5.9,.95],  ev:.85,  ee:-.1},
  bedroom2: {eye:[3.6,3.45,1.5],   look:[6.9,5.7,.95],   ev:.85,  ee:-.1},
  bath:     {eye:[.36,2.2,1.6],    look:[-1.4,.65,.85],  ev:.6,   ee:-.9},
  terrace:  {eye:[13.0,12.7,1.65], look:[2.4,8.2,1.75],  ev:-.1,  ee:1.15, name:['Терраса','Terrace','ტერასა'], floor:0, out:1},
  upper:    {eye:[8.9,9.95,1.6],   look:[-1.0,7.7,1.25],ev:-.1,  ee:1.15, name:['Верхняя терраса','Upper terrace','ზედა ტერასა'], floor:1, out:1},
  // low: down in the garden, where heights are measured from the ground floor and not from the ground under the feet
  garden:   {eye:[6.6,25.2,.03],   look:[11.3,14.6,.75],  ev:-.1,  ee:1.3,  name:['Сад','Garden','ბაღი'], floor:0, out:1, low:1},
  sauna:    {eye:[10.5,25.6,.03],  look:[17.6,20.6,-.35], ev:-.1,  ee:1.0,  name:['Сауна','Sauna','საუნა'], floor:0, out:1, low:1},
  steam:    {eye:[20.95,20.25,.28], look:[18.9,22.2,-.42], ev:.55,  ee:-.3,  name:['Парная','Hot room','საორთქლე'], floor:0, low:1},
  exterior: {orbit:true, ev:-.1, ee:1.5, name:['Снаружи','Exterior','გარედან']},
};
// Outside, the camera circles the house. from/at are absolute plan metres.
export const SIDES = {
  front:   {name:['Главный вид','Front','მთავარი ხედი'],   from:[9.4,28.0,1.8],  at:[5.2,7.2,2.1],  fov:49},
  corner:  {name:['Угол','Corner','კუთხე'],         from:[-4.7,22.6,1.8], at:[5.2,7.2,2.75], fov:58},
  garden:  {name:['Из сада','Garden','ბაღიდან'],      from:[5.2,30.0,2.0],  at:[5.2,8,3.0],    fov:38},
  arrival: {name:['Въезд','Arrival','შემოსასვლელი'],       from:[-9.6,13.2,1.75],at:[-4.6,1.5,2.0], fov:58, ev:.5},
  above:   {name:['Сверху','Above','ზემოდან'],        from:[24,36.5,17],    at:[8.2,12.2,-1.0], fov:43},
};
for (const k in SIDES) { const s=SIDES[k], [x,y,z]=s.from, [u,v,w]=s.at, d=Math.hypot(x-u,y-v,z-w); s.orbit={tx:u,ty:w,tz:v,az:Math.atan2(x-u,y-v),pol:Math.acos((z-w)/d),fov:s.fov,h:2*d*Math.tan(s.fov*Math.PI/360)}; }
export const NAV = ['exterior','terrace','upper','garden','sauna','steam','|','living','stove','kitchen','hall','parents','|','landing','main','bedroom1','bedroom2'];
export const TOUR = [['exterior','front',0],['exterior','corner',0],['exterior','arrival',0],['hall','',0],['living','',0],['kitchen','',0],['terrace','',0],['landing','',0],['main','',0],['upper','',0],['garden','',0],['sauna','',0],['steam','',0],['terrace','',1],['living','',1],['stove','',1],['sauna','',1],['exterior','corner',1],['exterior','front',1]];
export const ROOMS = {hall:['Прихожая','Hall','შესასვლელი'],shower:['Душевая','Shower room','საშხაპე'],parents:['Комната родителей','Parents’ room','მშობლების ოთახი'],living:['Гостиная','Living room','მისაღები'],kitchen:['Кухня и столовая','Kitchen and dining','სამზარეულო და სასადილო'],utility:['Котельная','Utility room','საქვაბე'],landing:['Холл','Landing','ჰოლი'],bath:['Ванная','Family bathroom','აბაზანა'],bedroom1:['Западная спальня','West bedroom','დასავლეთის საძინებელი'],bedroom2:['Средняя спальня','Middle bedroom','შუა საძინებელი'],main:['Главная спальня','Main bedroom','მთავარი საძინებელი'],dressing:['Гардероб','Dressing room','გარდერობი'],ensuite:['Ванная при спальне','Main bathroom','აბაზანა საძინებელთან']};
