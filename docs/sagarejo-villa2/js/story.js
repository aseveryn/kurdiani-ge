// The brochure. Each part names the view that belongs to it; texts are [Russian, English]. {numbers} are filled in from areas.json.
import {t, num, m2} from './lang.js';
import {ROOMS} from './views.js';
export const PARTS = [
 {id:'intro', go:['exterior','front'], pic:'front',
  h:['Горизонт','Horizon'],
  lead:['Дом на склоне в Сагареджо: два этажа, четыре спальни и 171 м² террас.','A house on the slope in Sagarejo: two floors, four bedrooms and 171 m² of terraces.'],
  p:[['Дом нарисован двумя длинными белыми линиями, и обе повторяют линию горизонта. Нижняя служит крышей над террасой, а на ней лежит вторая терраса. Верхняя накрывает весь дом. Между ними только дерево и стекло.','Two long white lines shape the house, and both follow the line of the horizon. The lower one is a roof over the terrace and carries a second terrace on top. The upper one shelters the whole house. Between them there is only wood and glass.'],
     ['Дом стоит спиной к холму. По бокам террасы нет ни одной стены, поэтому долина видна от края до края.','The house turns its back to the hill. No wall stands beside the terrace, so the plain is in view from edge to edge.']],
  facts:[['194 м²','194 m²',['по наружным стенам','measured to the outer walls']],['{ngf}','{ngf}',['внутри, на двух этажах','inside, on two floors']],['4','4',['спальни и три ванные комнаты','bedrooms, three bathrooms']],['2','2',['машины под навесом','cars under cover']]]},
 {id:'corner', go:['living'], pic:'living',
  h:['Стекло уходит за угол','Glass that turns the corner'],
  p:[['Гостиная, кухня и столовая составляют одну комнату в 53 м². На террасу выходят две раздвижные стеклянные стены по 4,65 м, а у обеденного стола стекло поворачивает за угол ещё на 2,4 м. Поэтому из-за стола видно и долину, и сад сбоку.','Living room, kitchen and dining table share one room of 53 m². Two sliding glass walls of 4.65 m each open to the terrace, and at the dining table the glass runs on round the corner for another 2.4 m. From the table you see both the plain and the garden to the side.'],
     ['Порогов нет: пол внутри и плитка снаружи лежат почти на одном уровне.','There is no step: the floor inside and the tiles outside are almost level.']]},
 {id:'shade', go:['terrace'], pic:'terrace',
  h:['Нижняя крыша даёт тень','The lower roof gives shade'],
  p:[['Крыша выступает перед стеклом на 3,6 м. С конца марта до конца сентября стекло первого этажа в полдень полностью в тени. В декабре солнце стоит низко, проходит под крышей и освещает около 40 % стекла.','The roof reaches 3.6 m beyond the glass. From late March to late September the ground-floor glass is in full shade at noon. In December the sun stands low, passes under the roof and reaches about 40% of the glass.'],
     ['Под крышей помещаются диван и стол на восемь человек. Дальше терраса открыта: там шезлонги и чаша для огня.','A sofa and a table for eight stand under the roof. Beyond it the terrace is open to the sky, with loungers and a fire bowl.']],
  facts:[['{terrace}','{terrace}',['терраса у сада','terrace by the garden']],['{covered}','{covered}',['из них под крышей','of it under cover']]]},
 {id:'upper', go:['upper'], pic:'upper',
  h:['Вторая терраса у каждой спальни','A second terrace for every bedroom'],
  p:[['Верхний этаж отступает на 90 см, и нижняя крыша становится террасой во всю длину дома. На неё выходят все три спальни. Перила из стекла, стоек наверху нет.','The upper floor steps back by 90 cm, and the lower roof becomes a terrace along the whole house. All three bedrooms open onto it. The guard is glass and there are no posts up here.'],
     ['Крыша выступает над окнами на 2,2 м. Летом в полдень спальни в тени, а в декабре солнце освещает больше половины стекла.','The roof reaches 2.2 m beyond the windows. In summer the bedrooms are shaded at noon, and in December the sun reaches more than half of the glass.']],
  facts:[['{upper}','{upper}',['верхняя терраса','upper terrace']],['3 × 3,6 м','3 × 3.6 m',['одинаковые окна спален','identical bedroom windows']]]},
 {id:'arrival', go:['exterior','arrival'], pic:'arrival',
  h:['К дому приезжают под крышу','You arrive under a roof'],
  p:[['Навес продолжает нижнюю крышу. Из машины до двери вы идёте под крышей, вдоль стены из тёплого дерева. С проезда вход прикрыт короткой решёткой.','The carport is part of the lower roof. From the car to the door you walk under a roof, along a wall of warm wood. A short screen of slats hides the entrance from the drive.'],
     ['В прихожей сразу шкаф для курток, скамья и душевая. Отсюда идёт лестница на второй этаж, а раздвижная стеклянная дверь ведёт в гостиную.','The hall has a coat cupboard, a bench and a shower room next to it. The stair starts here, and a sliding glass door leads to the living room.']]},
 {id:'plan', go:['plan'], pic:'plan',
  h:['Родители внизу, остальные наверху','Parents below, everyone else upstairs'],
  p:[['На первом этаже отдельная комната родителей с душевой рядом, без лестниц. Её шкаф стоит у стены гостиной и глушит звук.','The ground floor has a room for parents with a shower room close by and no stairs to climb. Its wardrobe stands against the living-room wall and dampens the sound.'],
     ['Наверху три спальни по 15–16 м². У главной свои гардероб и ванная. Вдоль лестницы идёт светлый коридор с письменным столом на двоих.','Upstairs are three bedrooms of 15 to 16 m². The main one has its own dressing room and bathroom. A bright passage runs along the stair, with a desk for two.'],
     ['Почти 19 метров встроенных шкафов спрятаны в стенах. Стирка, бак с водой и техника стоят в котельной под лестницей.','Almost 19 metres of built-in cupboards are set into the walls. Laundry, hot-water tank and equipment are in the utility room under the stair.']]},
 {id:'main', go:['main'], pic:'main',
  h:['Спальня с видом на долину','A bedroom facing the plain'],
  p:[['Окно шириной 3,6 м занимает почти всю южную стену. Узкое окно сбоку пускает утренний свет, а летней ночью через него дом проветривается насквозь.','A 3.6 m wide window fills most of the south wall. A narrow one at the side lets in the morning sun and, on summer nights, a cross breeze.']]},
 {id:'climate', go:['exterior','above'], pic:'above',
  h:['Рассчитан на погоду Сагареджо','Made for the weather in Sagarejo'],
  p:[['Лето здесь жаркое, но ночи прохладные. Днём обе крыши дают тень, ночью открытые окна охлаждают бетон. В самые жаркие дни помогает тепловой насос, который зимой греет полы.','Summers are hot here, but the nights are cool. By day both roofs give shade, by night open windows cool the concrete. On the hottest days the heat pump helps; in winter it warms the floors.'],
     ['Северная стена почти глухая и прикрывает террасу от ветра с холма. Большие окна стоят в глубине под крышами, поэтому дождь и град достают до них реже.','The north wall is almost closed and shelters the terrace from the wind off the hill. The large windows sit back under the roofs, so rain and hail reach them less often.'],
     ['На крыше 14 солнечных панелей, с земли их почти не видно. По предварительному расчёту за год они дают больше электричества, чем нужно дому, но зимой часть придётся брать из сети.','Fourteen solar panels lie on the roof, barely visible from the ground. By a first estimate they give more electricity over a year than the house uses, though in winter some comes from the grid.']],
  facts:[['7 400 кВт·ч','7,400 kWh',['дают панели за год','a year from the panels']],['5 400 кВт·ч','5,400 kWh',['расходует дом, в нём всё электрическое','a year used by the all-electric house']],['25 кВт·ч/м²','25 kWh/m²',['тепла на отопление в год','of heat a year for heating']]]},
 {id:'build', go:['axonometric'], pic:'garden',
  h:['Просто строить','Simple to build'],
  p:[['Колонны обоих этажей стоят точно друг над другом с одним шагом 4,8 м. Обе крыши плоские, стены прямые, лестница в один марш. Опалубку для трёх пролётов можно ставить одну и ту же.','The columns of both floors stand exactly above each other, always 4.8 m apart. Both roofs are flat, the walls are straight and the stair is a single flight. The same formwork can serve all three bays.'],
     ['Ванная второго этажа стоит над душевой, вторая ванная над кухней, поэтому трубы короткие. Большие окна всего трёх видов: одинаковые двери внизу, одинаковые окна спален и углы.','The upstairs bathrooms sit above the shower room and the kitchen, so pipes are short. The large windows come in just three kinds: identical doors below, identical bedroom windows, and the corners.'],
     ['Ориентир по цене: чёрный каркас 700–900 лари за м², дом под ключ 1 500–1 900 лари за м² (блог строителей 10xhome, декабрь 2025). Для 194 м² это примерно 136–175 и 291–369 тысяч лари. Навесы, террасы и большие раздвижные окна стоят сверх этой суммы.','A guide to cost: a black frame is 700 to 900 GEL per m² and a finished house 1,500 to 1,900 GEL per m² (blog of the builders 10xhome, December 2025). For 194 m² that is roughly 136,000–175,000 and 291,000–369,000 GEL. The overhanging roofs, terraces and large sliding windows come on top.']],
  facts:[['4,8 м','4.8 m',['один шаг колонн на весь дом','one column spacing throughout']],['{concrete} м³','{concrete} m³',['бетона: фундамент, колонны и плиты','of concrete: foundation, columns, slabs']],['{sizes}','{sizes}',['размеров окон на весь дом','window sizes in the whole house']]]},
 {id:'evening', go:['exterior','corner',1], pic:'evening',
  h:['Вечером','In the evening'],
  p:[['Свет встроен в дерево под крышами. Он освещает террасу сверху, и вечером дом светится изнутри.','The lamps are set into the wood under the roofs. They light the terrace from above, and the house glows from within.']]},
 {id:'open', go:['site'], pic:'corner',
  h:['Что ещё нужно проверить','What still has to be checked'],
  p:[['Это проект для выбора дома, а не рабочие чертежи. Толщину плит, колонны и защиту от землетрясений должен рассчитать инженер. Перед этим нужны съёмка участка и проба грунта.','This is a design to help choose a house, not a set of building drawings. An engineer has to size the slabs and columns and check them for earthquakes. A land survey and a soil test come first.'],
     ['Две машины заезжают под навес передом. Полностью развернуться у дома негде: выезжать придётся задним ходом, если после съёмки не найдётся место для разворота ниже по проезду.','Two cars drive in forwards. There is no room at the house to turn round completely: you leave in reverse unless the survey shows a turning place further down the drive.'],
     ['Все площади измерены по модели. Энергия и цены посчитаны предварительно.','All areas are measured from the model. Energy and prices are first estimates.']]},
];
export function render(M,X) {
  const vals={ngf:m2(M.ngf,0),terrace:m2(M.terrace,0),covered:m2(M.covered,0),upper:m2(M.upper,0),concrete:X.concrete,sizes:X.sizes}, fill=s=>s.replace(/\{(\w+)\}/g,(_,k)=>vals[k]);
  const part=(s,i)=>`<section id="s-${s.id}" data-i="${i}">${i?`<h2>${t(s.h)}</h2>`:`<h1>${t(s.h)}</h1><p class="lead">${t(s.lead)}</p>`}<button class="pic" data-go="${i}" aria-label="${t(['Открыть этот вид в 3D','Open this view in 3D'])}"><img src="pics/${s.pic}.webp" alt="" loading="lazy" width="1200" height="675"><span>${t(['Открыть в 3D','Open in 3D'])}</span></button>${s.p.map(p=>`<p>${t(p)}</p>`).join('')}${s.facts?`<dl class="facts">${s.facts.map(f=>`<div><dt>${fill(t([f[0],f[1]]))}</dt><dd>${t(f[2])}</dd></div>`).join('')}</dl>`:''}</section>`;
  const max=Math.max(...M.rooms.map(r=>r.area)), rows=f=>M.rooms.filter(r=>r.floor===f).sort((a,b)=>b.area-a.area).map(r=>`<button data-room="${r.id}"><b>${t(ROOMS[r.id])}</b><i style="width:${r.area/max*100}%"></i><span>${num(r.area)}</span></button>`).join('')+`<p class="sum"><b>${t(['Всего с дверными проёмами','Total with doorways'])}</b><span>${num(M.net[f])}</span></p>`;
  const out=[[t(['Терраса у сада','Garden terrace']),M.terrace],[t(['Верхняя терраса','Upper terrace']),M.upper],[t(['Навес для машин','Carport']),M.carport]];
  return PARTS.map(part).join('')+`<section id="s-areas"><h2>${t(['Площади','Areas'])}</h2>${[0,1].map(f=>`<h3>${f?t(['Второй этаж','Upper floor']):t(['Первый этаж','Ground floor'])}<span>${t(['м²','m²'])}</span></h3><div class="rows">${rows(f)}</div>`).join('')}<h3>${t(['Снаружи','Outside'])}<span>${t(['м²','m²'])}</span></h3><div class="rows">${out.map(o=>`<p><b>${o[0]}</b><span>${num(o[1])}</span></p>`).join('')}</div><p class="note">${t(['Измерено между готовыми стенами. Встроенные шкафы входят в площадь комнат, проём лестницы наверху не входит.','Measured between finished walls. Built-in cupboards count as part of their room; the open stairwell upstairs does not count.'])}</p></section>`;
}
