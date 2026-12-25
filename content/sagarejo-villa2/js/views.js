// Viewpoints. eye/look are in plan metres: x along the house to the east, y towards the terrace and the view, z above that floor.
// ev is the exposure in the morning, ee after dark. Names are [Russian, English, Georgian].
export const VIEWS = {
  living:   {eye:[3.5,2.85,1.55],  look:[9.0,10.6,1.2],   ev:.75,  ee:.1},
  stove:    {eye:[6.65,3.0,1.5],  look:[2.9,5.4,1.0],  ev:.85,  ee:-.35, room:'living', name:['У печки','By the stove','ღუმელთან'], floor:0},
  kitchen:  {eye:[7.95,5.05,1.55], look:[11.7,2.9,1.1], ev:.9,  ee:-.25},
  pantry:   {eye:[8.8,1.50,1.6], look:[12.0,.86,1.24], ev:1.0,  ee:-.5},
  hall:     {eye:[2.4,2.6,1.55], look:[-1.5,3.7,1.1],  ev:1.35, ee:-.65},
  parents:  {eye:[2.0,6.0,1.5],   look:[-1.5,7.3,1.0],  ev:.85,  ee:-.1},
  shower:   {eye:[.36,2.0,1.6],   look:[-1.5,.8,1.15],  ev:.7,   ee:-.9},
  utility:  {eye:[6.75,1.7,1.6],   look:[8.1,.5,.85],    ev:.9,   ee:-.6},
  landing:  {eye:[8.2,2.1,1.6],    look:[1.4,1.0,1.1],   ev:.9,   ee:-.45},
  main:     {eye:[11.5,3.3,1.5],   look:[8.2,5.7,.95],   ev:.85,  ee:-.1},
  dressing: {eye:[9.7,2.95,1.55],  look:[9.4,.5,1.1],    ev:.9,   ee:-.3},
  ensuite:  {eye:[10.55,2.25,1.6], look:[11.8,.9,.95],   ev:.6,   ee:-.9},
  bedroom1: {eye:[1.8,3.4,1.5],    look:[-1.2,5.9,.95],  ev:.85,  ee:-.1},
  bedroom2: {eye:[3.6,3.45,1.5],   look:[6.9,5.7,.95],   ev:.85,  ee:-.1},
  bath:     {eye:[.36,2.2,1.6],    look:[-1.4,.65,.85],  ev:.6,   ee:-.9},
  terrace:  {eye:[13.0,13.7,1.65], look:[2.4,9.2,1.75],  ev:-.1,  ee:1.15, name:['Терраса','Terrace','ტერასა'], floor:0, out:1},
  upper:    {eye:[8.9,10.6,1.6],   look:[-1.0,8.0,1.25],ev:-.1,  ee:1.15, name:['Верхняя терраса','Upper terrace','ზედა ტერასა'], floor:1, out:1},
  // low: down in the garden, where heights are measured from the ground floor and not from the ground under the feet
  garden:   {eye:[6.6,24.6,.03],   look:[11.3,14.6,.75],  ev:-.1,  ee:1.3,  name:['Сад','Garden','ბაღი'], floor:0, out:1, low:1},
  sauna:    {eye:[10.5,25.1,.03],  look:[17.6,20.6,-.35], ev:-.1,  ee:1.0,  name:['Сауна','Sauna','საუნა'], floor:0, out:1, low:1},
  steam:    {eye:[20.95,20.25,.28], look:[18.9,22.2,-.42], ev:.55,  ee:-.3,  name:['Парная','Hot room','საორთქლე'], floor:0, low:1},
  vines:    {eye:[15.5,31.15,-1.27], look:[10.6,28.6,-1.95], ev:-.1, ee:.75, name:['Стол под виноградом','Table under the vines','სუფრა ვაზის ქვეშ'], floor:0, out:1, low:1},
  fire:     {eye:[17.2,29.85,-.90], look:[20.6,26.7,-1.75], ev:-.1, ee:.75, name:['Круг у огня','Fire circle','ცეცხლთან'], floor:0, out:1, low:1},
  grove:    {eye:[18.0,13.6,.95],  look:[19.6,10.2,.15],  ev:.85,  ee:1.4,  name:['Гамаки','Hammocks','ჰამაკები'], floor:0, out:1, low:1},
  gate:     {eye:[4.1,42.6,-3.02], look:[3.9,30.0,-1.55], ev:-.1,  ee:1.3,  name:['Ворота','Gate','ჭიშკარი'], floor:0, out:1, low:1},
  exterior: {orbit:true, ev:-.1, ee:1.5, name:['Снаружи','Exterior','გარედან']},
};
// Outside, the camera circles the house. from/at are absolute plan metres.
export const SIDES = {
  front:   {name:['Главный вид','Front','მთავარი ხედი'],   from:[9.4,28.0,1.8],  at:[5.2,7.2,2.1],  fov:49},
  corner:  {name:['Угол','Corner','კუთხე'],         from:[-4.7,22.6,1.8], at:[5.2,7.2,2.75], fov:58},
  garden:  {name:['Из сада','Garden','ბაღიდან'],      from:[5.2,30.0,2.0],  at:[5.2,8,3.0],    fov:38},
  arrival: {name:['Въезд','Arrival','შემოსასვლელი'],       from:[-9.6,13.2,1.75],at:[-4.6,1.5,2.0], fov:58, ev:.5},
  above:   {name:['Сверху','Above','ზემოდან'],        from:[25,49,24],      at:[8.0,20.5,-2.4], fov:45},
};
for (const k in SIDES) { const s=SIDES[k], [x,y,z]=s.from, [u,v,w]=s.at, d=Math.hypot(x-u,y-v,z-w); s.orbit={tx:u,ty:w,tz:v,az:Math.atan2(x-u,y-v),pol:Math.acos((z-w)/d),fov:s.fov,h:2*d*Math.tan(s.fov*Math.PI/360)}; }
export const NAV = ['exterior','gate','terrace','upper','garden','vines','fire','grove','sauna','steam','|','living','stove','kitchen','pantry','hall','parents','|','landing','main','bedroom1','bedroom2'];
export const TOUR = [['exterior','front',0],['exterior','corner',0],['exterior','arrival',0],['hall','',0],['living','',0],['kitchen','',0],['pantry','',0],['terrace','',0],['landing','',0],['main','',0],['upper','',0],['garden','',0],['vines','',0],['sauna','',0],['steam','',0],['terrace','',1],['vines','',1],['fire','',1],['living','',1],['stove','',1],['sauna','',1],['exterior','corner',1],['exterior','front',1]];
export const ROOMS = {hall:['Прихожая','Hall','შესასვლელი'],shower:['Душевая','Shower room','საშხაპე'],parents:['Комната родителей','Parents’ room','მშობლების ოთახი'],living:['Гостиная','Living room','მისაღები'],kitchen:['Кухня и столовая','Kitchen and dining','სამზარეულო და სასადილო'],utility:['Котельная','Utility room','საქვაბე'],pantry:['Кладовая','Pantry','საკუჭნაო'],landing:['Холл','Landing','ჰოლი'],bath:['Ванная','Family bathroom','აბაზანა'],bedroom1:['Западная спальня','West bedroom','დასავლეთის საძინებელი'],bedroom2:['Средняя спальня','Middle bedroom','შუა საძინებელი'],main:['Главная спальня','Main bedroom','მთავარი საძინებელი'],dressing:['Гардероб','Dressing room','გარდერობი'],ensuite:['Ванная при спальне','Main bathroom','აბაზანა საძინებელთან']};
