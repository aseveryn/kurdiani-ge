// Where the visitor can go. eye and look are the architect's drawing coordinates, taken from model/views.py; a height given as text is
// metres above the floor there. day and eve are the brightness of the picture (in stops). Names: English, Russian, Georgian, as on the Ujarma page.
export const PLACES = [
  {id:'air',       fly:1, eye:[1590,-905,8],         look:[1699,-834,-25], fov:58, day:.5,  eve:1.38, name:['Overview','Общий вид','საერთო ხედი']},
  {id:'south',     fly:1, eye:[1694,-1022,18],       look:[1727,-812,-33], fov:56, day:.5,  eve:1.40, name:['From the south','С юга','სამხრეთიდან']},
  {id:'northwest', fly:1, eye:[1522,-592,88],        look:[1720,-832,-33], fov:52, day:.5,  eve:1.60, name:['From above','Сверху','ზემოდან']},
  {id:'canopy',    eye:[1686,-840,'1.7'],            look:[1718,-816,-24.6], fov:78, day:.55, eve:.95,  name:['Square under glass','Площадь под стеклом','მოედანი მინის ქვეშ']},
  {id:'terrace',   eye:[1705.5,-836.5,'2.0'],        look:[1654,-862,-34], fov:68, day:.45, eve:.90,  name:['Pool terrace','Терраса у бассейна','აუზის ტერასა']},
  {id:'plaza',     eye:[1644,-868,'1.8'],            look:[1700,-826,-28], fov:70, day:.5,  eve:.85,  name:['Hotels and pool','Отели и бассейн','სასტუმროები და აუზი']},
  {id:'aqua',      eye:[1575,-781,'3.2'],            look:[1625,-795,-26], fov:68, day:.5,  eve:.95,  name:['Water park','Аквапарк','აკვაპარკი']},
  {id:'falls',     eye:[1650,-830,'1.7'],            look:[1630,-802,-33.2], fov:72, day:.5,  eve:.95,  name:['Waterfalls','Водопады','ჩანჩქერები']},
  {id:'lake',      eye:[1772,-926,'1.9'],            look:[1716,-862,-26], fov:64, day:.6,  eve:1.05, name:['Garden and lake','Сад и озеро','ბაღი და ტბა']},
  {id:'row',       eye:[1806,-868,'1.8'],            look:[1829,-838,-18], fov:70, day:.55, eve:1.35, name:['Villas','Виллы','ვილები']},
  {id:'gardens',   eye:[1778,-884,'1.8'],            look:[1797,-826,-20], fov:68, day:.55, eve:1.45, name:['Villa gardens','Сады вилл','ვილების ბაღები']},
  {id:'cottages',  fly:1, eye:[1770,-960,8],         look:[1815,-860,-18], fov:54, day:.5,  eve:1.60, name:['Villas from above','Виллы сверху','ვილები ზემოდან']},
  {id:'restaurant',eye:[1665,-731.5,'1.7'],          look:[1691,-711,-25], fov:70, day:.5,  eve:1.25, name:['Restaurant','Ресторан','რესტორანი']},
  {id:'concert',   eye:[1719.5,-752.5,'1.7'],        look:[1746,-716,-20], fov:72, day:.5,  eve:1.45, name:['Concert hall','Концертный зал','საკონცერტო დარბაზი']},
  {id:'culture',   eye:[1866,-962,'1.7'],            look:[1875,-930,-10], fov:72, day:.5,  eve:1.20, name:['Cultural centre','Культурный центр','კულტურის ცენტრი']},
  {id:'mall',      eye:[1587,-655,'1.9'],            look:[1562,-688,-18], fov:74, day:.5,  eve:1.25, name:['Shopping centre','Торговый центр','სავაჭრო ცენტრი']},
  {id:'courts',    fly:1, eye:[1612,-732,-14],       look:[1645,-690,-30], fov:62, day:.5,  eve:1.40, name:['Sports courts','Спортплощадки','სპორტული მოედნები']},
];
// the guided tour: place, evening
export const TOUR = [['air',0],['plaza',0],['canopy',0],['falls',0],['aqua',0],['lake',0],['row',0],['restaurant',0],['concert',0],['culture',0],['northwest',1],['canopy',1],['plaza',1],['concert',1],['air',1]];
export const T = {
  back:['Back to the Ujarma page','Назад на страницу Уджармы','უჯარმის გვერდზე დაბრუნება'],
  title:['Ujarma','Уджарма','უჯარმა'], sub:['Walk through the resort','Прогулка по курорту','გასეირნება კურორტზე'],
  day:['Day','День','დღე'], eve:['Evening','Вечер','საღამო'], tour:['Guided tour','Экскурсия','ტური'], stop:['Stop the tour','Остановить','შეჩერება'],
  up:['Fly up','Взлететь','აფრენა'], down:['Walk here','Пройтись здесь','აქ გასეირნება'], places:['Places','Места','ადგილები'], map:['Map of the resort: choose where to go','План курорта: выберите, куда пойти','კურორტის გეგმა: აირჩიეთ, სად წახვიდეთ'],
  plan:['Map','План','გეგმა'],
  load:['Loading the resort','Загружаю курорт','კურორტი იტვირთება'], light:['Waiting for the evening light','Загружаю вечерний свет','საღამოს განათება იტვირთება'],
  walkM:['Drag to look round, arrow keys to walk, Shift to go faster','Смотрите мышью, идите стрелками, Shift ускоряет шаг','მიმოიხედეთ მაუსით, იარეთ ისრებით, Shift აჩქარებს'], walkT:['Drag to look round, tap the ground to walk there','Ведите пальцем, чтобы осмотреться; коснитесь земли, чтобы пойти туда','გაუსვით თითი მიმოსახედად, შეეხეთ მიწას იქ მისასვლელად'],
  flyM:['Drag to turn, scroll to come closer, right button to move','Поворачивайте мышью, приближайте колесом, правой кнопкой сдвигайте','მოატრიალეთ მაუსით, მიუახლოვდით გორგოლაჭით, გადაიტანეთ მარჯვენა ღილაკით'], flyT:['Drag to turn, pinch to come closer','Поворачивайте пальцем, приближайте двумя','მოატრიალეთ თითით, მიუახლოვდით ორით'],
  note:['Preliminary design. Plants, furniture and surfaces are examples.','Предварительный проект. Растения, мебель и отделка показаны для примера.','წინასწარი პროექტი. მცენარეები, ავეჯი და მოპირკეთება ნაჩვენებია მაგალითად.'],
  fail:['The 3D model could not load. Reload the page to try again.','3D-модель не загрузилась. Обновите страницу.','3D მოდელი ვერ ჩაიტვირთა. განაახლეთ გვერდი.'],
};
