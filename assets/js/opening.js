/* The button of an opening, on the pages made elsewhere (cathedral, Sagarejo,
   Ujarma, Kutaisi). While the opening runs, the button skips it and fills as it
   goes, like "keep scrolling" on the home page; afterwards it leads on into the
   page. build.py (opening_button) puts it in, css/shell.css dresses it.
   Each page says in data-at how far it is, and ends its opening on 'skip'. */
(function () {
  'use strict';
  var sky = document.querySelector('.sky'), hero = sky || document.querySelector('.ctl').closest('[data-at]');
  var film = hero.querySelector('video'), onward = hero.querySelector('.skip, .go'), beside = hero.querySelector('.pass-go'), button = onward;
  // what comes before the film, and for how many seconds
  var way = sky ? [['stars', 4.8], ['between', 3.5], ['top', 2.6]] : [['plan', +hero.dataset.plan || 3.1]], tail = sky ? .45 : 0;
  var on = false, at = '', since = 0, last = 0, seen = 0, part = 0, gone = 0;

  function ahead(now) {            // seconds still to come
    var left = (film.duration || 7.5) - tail, n = way.map(function (w) { return w[0]; }).indexOf(at);
    if (n < 0) return Math.max(0, left - film.currentTime);
    way.forEach(function (w, i) { if (i > n) left += w[1]; });
    return left + Math.max(0, way[n][1] - (now - since) / 1000);
  }
  function over() { return hero.dataset.at === (sky ? 'church' : 'end'); }
  function tick(now) {
    if (over()) { on = false; button.classList.remove('skips'); return; }
    if (hero.dataset.at !== at) { at = hero.dataset.at; since = now; gone = film.currentTime; }   // seen again, the film still stands at its end
    // a film that waits or is paused does not count
    if (at === 'film') { seen += Math.max(0, film.currentTime - gone); gone = film.currentTime; }
    else seen += Math.min(.25, (now - last) / 1000);
    last = now;
    part = Math.max(part, seen / (seen + ahead(now) || 1));
    button.style.setProperty('--y', part.toFixed(4));
    requestAnimationFrame(tick);
  }
  function begin() {
    if (on || over()) return;
    // the land page: beside the pause, but on phones below the picture, in the
    // place of the button that leads on, if the screen is tall enough to show it
    if (beside) button = innerWidth <= 760 && onward.getBoundingClientRect().bottom + scrollY <= innerHeight + 10 ? onward : beside;
    on = true; at = ''; seen = part = 0; last = performance.now();
    button.style.setProperty('--y', 0); button.classList.add('skips');
    requestAnimationFrame(tick);
  }
  if (!sky) hero.addEventListener('click', function (e) {
    if (!on || !button.contains(e.target)) return;
    e.preventDefault(); part = 1; hero.dispatchEvent(new Event('skip'));
  });
  new MutationObserver(begin).observe(hero, { attributes: true, attributeFilter: ['data-at'] });
  begin();
})();
