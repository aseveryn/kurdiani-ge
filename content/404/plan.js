/* Someone walks through the house and looks into every room. Pointing at a room, on
   the plan or in the list, switches its light on and calls the visitor there.
   Without this script, or without motion, the plan stands finished with the way drawn in. */
(() => {
  const svg = document.querySelector('.plan svg'); if (!svg) return;
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const trail = svg.querySelector('.trail'), man = svg.querySelector('.man');
  const rooms = all('.room', svg), tags = all('.tag', svg), links = all('.rooms a');
  // the way as points, one every STEP; the trail grows by them (a mask would do, but Safari does not refresh it)
  const L = trail.getTotalLength(), N = Math.round(L / 8), STEP = L / N;
  const way = Array.from({ length: N + 1 }, (_, i) => trail.getPointAtLength(i * STEP)), text = way.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1));
  const point = s => { const i = Math.min(N - 1, Math.max(0, Math.floor(s / STEP))), t = s / STEP - i, a = way[i], b = way[i + 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
  const stops = man.dataset.stops.split(' ').map(s => s * L), doors = man.dataset.doors.split(' ').map(Number);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let at = still ? L : 0, far = at, goal = L, called = -1, turn = null, last = 0, running = false, awake = still;

  const light = i => [rooms, tags, links].forEach(set => set.forEach((el, k) => el.classList.toggle('lit', k === i)));
  const place = dir => {
    const p = point(at), a = point(Math.max(0, at - 9)), b = point(Math.min(L, at + 9));
    let to = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + (dir < 0 ? 180 : 0);
    if (turn === null) turn = to;
    turn += ((to - turn + 540) % 360 - 180) * .22;
    const size = Math.max(1, 7.5 / (18 * svg.getBoundingClientRect().width / svg.viewBox.baseVal.width));
    man.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${turn}) scale(${size})`);
    if (at === far) trail.setAttribute('d', 'M' + text.slice(0, Math.floor(at / STEP) + 1).join('L') + `L${p.x} ${p.y}`);
    // nobody is in the house until the threshold is crossed
    return at < stops[0] * .35 ? -1 : p.x < doors[0] ? 0 : p.x < doors[1] ? 1 : 2;
  };
  const step = now => {
    const dt = Math.min(.05, (now - last) / 1000 || 0), gap = goal - at; last = now;
    const v = called < 0 ? 560 : 1700;
    at = Math.abs(gap) <= v * dt ? goal : at + Math.sign(gap) * v * dt;
    far = Math.max(far, at);
    const here = place(gap);
    light(called < 0 ? here : called);
    if (at !== goal) requestAnimationFrame(step); else running = false;
  };
  const go = () => { if (awake && !still && !running) { running = true; last = performance.now(); requestAnimationFrame(step); } };
  const call = i => { called = i; light(i); goal = stops[i]; go(); };
  const leave = () => { called = -1; if (far < L) goal = L; if (still) light(-1); else go(); };

  [rooms, links].forEach(set => set.forEach((el, i) => {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') call(i); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') leave(); });
  }));
  links.forEach((a, i) => { a.addEventListener('focus', () => { if (a.matches(':focus-visible')) call(i); }); a.addEventListener('blur', leave); });
  rooms.forEach((r, i) => r.addEventListener('click', () => links[i].click()));
  if (still) return;
  place(1); man.style.opacity = 0;            // the visitor comes once the last line is drawn
  const drawn = svg.getAnimations ? svg.getAnimations({ subtree: true }).map(a => a.finished) : [];
  Promise.allSettled(drawn).then(() => { awake = true; man.style.opacity = ''; go(); });
})();
