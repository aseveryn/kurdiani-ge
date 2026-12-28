// The buildings one flies round. at: the point in the middle (metres east and north of the architect's 1700/-800, height), own: its radius, dist and tilt: how far
// away and how steep the circle is, from: the side where it begins (0 = from the south, turning to the east), day and eve: brightness of the picture (stops).
export const PLACES = [
  {id:'air',       at:[8,0,-24],     own:170, dist:245, tilt:.42, from:-.80, day:.5, eve:1.45, name:['Overview','Общий вид','საერთო ხედი']},
  {id:'hotels',    at:[1,-36,-22],   own:64,  dist:150, tilt:.30, from:-1.0, day:.5, eve:1.40, name:['Hotels','Отели','სასტუმროები']},
  {id:'aqua',      at:[-94,16,-30],  own:36,  dist:90,  tilt:.38, from:-.25, day:.5, eve:1.35, name:['Water park','Аквапарк','აკვაპარკი']},
  {id:'villas',    at:[112,-36,-17], own:62,  dist:140, tilt:.34, from:-.45, day:.5, eve:1.55, name:['Villas','Виллы','ვილები']},
  {id:'restaurant',at:[-7,92,-26],   own:24,  dist:66,  tilt:.34, from:-.87, day:.5, eve:1.40, name:['Restaurant','Ресторан','რესტორანი']},
  {id:'concert',   at:[54,96,-20],   own:32,  dist:86,  tilt:.32, from:-.62, day:.5, eve:1.45, name:['Concert hall','Концертный зал','საკონცერტო დარბაზი']},
  {id:'culture',   at:[175,-130,-10],own:24,  dist:66,  tilt:.30, from:-.30, day:.5, eve:1.40, name:['Cultural centre','Культурный центр','კულტურის ცენტრი']},
  {id:'mall',      at:[-143,115,-20],own:38,  dist:96,  tilt:.34, from:2.36, day:.5, eve:1.40, name:['Shopping centre','Торговый центр','სავაჭრო ცენტრი']},
  {id:'courts',    at:[-57,117,-29], own:24,  dist:70,  tilt:.42, from:-.56, day:.5, eve:1.40, name:['Sports courts','Спортплощадки','სპორტული მოედნები']},
];
// the guided tour: place, evening
export const TOUR = [['air',0],['hotels',0],['aqua',0],['restaurant',0],['concert',0],['culture',0],['villas',0],['villas',1],['hotels',1],['air',1]];
export const T = {
  back:['Back to the Ujarma page','Назад на страницу Уджармы','უჯარმის გვერდზე დაბრუნება'],
  title:['Ujarma','Уджарма','უჯარმა'], sub:['The resort in 3D','Курорт в 3D','კურორტი 3D-ში'],
  day:['Day','День','დღე'], eve:['Evening','Вечер','საღამო'], tour:['Guided tour','Экскурсия','ტური'], stop:['Stop the tour','Остановить','შეჩერება'], places:['Buildings','Здания','შენობები'],
  load:['Loading the resort','Загружаю курорт','კურორტი იტვირთება'], light:['Waiting for the evening light','Загружаю вечерний свет','საღამოს განათება იტვირთება'],
  tipM:['Drag to fly round, scroll to come closer, click a building to go there','Ведите мышью, чтобы облететь; колесо приближает; щёлкните по зданию, чтобы перелететь к нему','გადაათრიეთ მაუსი გარშემო საფრენად, გორგოლაჭით მიუახლოვდით, დააწკაპუნეთ შენობას მასთან გადასაფრენად'],
  tipT:['Drag to fly round, pinch to come closer, tap a building to go there','Ведите пальцем, чтобы облететь; двумя приблизьте; коснитесь здания, чтобы перелететь к нему','გაუსვით თითი გარშემო საფრენად, ორი თითით მიუახლოვდით, შეეხეთ შენობას მასთან გადასაფრენად'],
  note:['Preliminary design. Plants, furniture and surfaces are examples.','Предварительный проект. Растения, мебель и отделка показаны для примера.','წინასწარი პროექტი. მცენარეები, ავეჯი და მოპირკეთება ნაჩვენებია საილუსტრაციოდ.'],
  fail:['The 3D model could not load. Reload the page to try again.','3D-модель не загрузилась. Обновите страницу.','3D მოდელი ვერ ჩაიტვირთა. განაახლეთ გვერდი.'],
};
