// The hotel "Wave" (wave.svg, drawn by schemes.py): its ribs roll in as water
// first and then stand up as the house. Two buttons lead there and back.
(function () {
  'use strict';
  var svg = document.querySelector('svg[data-wave]');
  if (!svg) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var all = function (s) { return Array.prototype.slice.call(svg.querySelectorAll(s)); };
  var soft = function (x, a, b) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  var read = function (el) { return el.getAttribute('d').slice(1).split('L').map(function (p) { return p.split(' ').map(Number); }); };
  var ribs = all('.rib'), crest = svg.querySelector('.crest'), late = all('.late'), shades = all('.shade');
  var house = ribs.map(read), roof = read(crest), N = house.length, K = house[0].length, SEA = 453;
  // the section of a breaking wave from the trough to the lip: back and up
  var LIP = [[0, 0], [.25, .01], [.48, .035], [.67, .10], [.81, .21], [.91, .36], [.955, .53], [.94, .70], [.86, .84], [.73, .94], [.58, .99], [.43, 1], [.29, .965], [.17, .89], [.08, .79]];
  var sea = [0, 1, 2].map(function () {
    var el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('class', 't'); svg.insertBefore(el, svg.firstChild); return el;
  });
  var water = function (i, t, rise) {
    var q = i / (N - 1), at = 1.25 - .80 * rise, wide = .17 + .13 * rise;
    var big = Math.exp(-Math.pow((q - at) / (q < at ? wide * .92 : wide * 1.25), 2)) * (.25 + .75 * rise);
    var curl = soft(big, .22, .80), x0 = 150 + 985 * q, out = [];
    for (var k = 0; k < K; k++) {
      var s = k / (K - 1), d = LIP[k][0] * curl + s * (1 - curl), h = LIP[k][1] * curl + Math.sin(s * 1.5) * (1 - curl);
      out.push([x0 - d * (70 + 150 * big) + 5 * Math.sin(t * 1.3 + q * 9 + s * 2) * (1 - .6 * curl),
        SEA - h * (12 + 272 * big) - 3 * Math.sin(t * 2.1 + q * 14 + s * 3) * s]);
    }
    return out;
  };
  var write = function (pts) {      // a soft line through the middles
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1), k = 1;
    for (; k < pts.length - 1; k++) d += 'Q' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1) + ' ' + ((pts[k][0] + pts[k + 1][0]) / 2).toFixed(1) + ' ' + ((pts[k][1] + pts[k + 1][1]) / 2).toFixed(1);
    return d + 'L' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1);
  };
  // p: 0 the sea, 1 the wave at its height, 2 the house
  var draw = svg.show = function (p, t) {
    var rise = soft(p, 0, 1), top = [], i, k;
    for (i = 0; i < N; i++) {
      var e = soft(p, 1.05 + .35 * i / N, 1.45 + .35 * i / N), w = water(i, t, rise), pts = [], hi = null;
      for (k = 0; k < K; k++) {
        var x = w[k][0] + (house[i][k][0] - w[k][0]) * e, y = w[k][1] + (house[i][k][1] - w[k][1]) * e;
        pts.push([x, y]); if (!hi || y < hi[1]) hi = [x, y];
      }
      ribs[i].setAttribute('d', write(pts)); if (i !== 10 && i !== 11) top.push(hi);
    }
    var a = soft(p, 1.05, 1.5), z = soft(p, 1.4, 1.85), end = roof.length - 1;
    top.unshift([60 + (roof[0][0] - 60) * a, SEA + (roof[0][1] - SEA) * a]);
    top.push([1190 + (roof[end][0] - 1190) * z, SEA + (roof[end][1] - SEA) * z]);
    crest.setAttribute('d', write(top)); crest.style.opacity = Math.max(soft(p, 1.35, 1.75), 1 - soft(p, .2, .5));
    sea.forEach(function (el, n) {
      var d = '', flat = 1 - soft(p, 1.2, 1.9);
      for (var x = 0; x <= 1200; x += 40) d += (d ? 'L' : 'M') + x + ' ' + (SEA + 8 + 8 * n + 3 * flat * Math.sin(t * 1.4 + x / (58 + 9 * n) + n * 2)).toFixed(1);
      el.setAttribute('d', d); el.style.opacity = .55 * flat;
    });
    late.forEach(function (el) { el.style.opacity = soft(p, 1.72, 1.92) * (el.classList.contains('t') ? .55 : 1); });
    shades.forEach(function (el, n) { el.style.opacity = soft(p, 1.70 + .25 * n / shades.length, 1.76 + .25 * n / shades.length); });
  };
  var box = svg.closest('.schemes'), words = (box.dataset.words || '').split('|'), pill, p = calm ? 2 : 0, goal = p, last = 0, t = 0, run = 0, hold = 0;
  if (words.length === 2) {
    pill = document.createElement('div'); pill.className = 'pill';
    words.forEach(function (w, n) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = w; b.setAttribute('aria-pressed', n === (calm ? 1 : 0));
      b.addEventListener('click', function () { go(n ? 2 : 1); }); pill.appendChild(b);
    });
    svg.after(pill);
  }
  function press() {                // the button follows what is on the sheet
    if (pill) Array.prototype.forEach.call(pill.children, function (b, n) { b.setAttribute('aria-pressed', n === (p > 1.3 ? 1 : 0)); });
  }
  function go(to) {
    goal = to;
    if (calm) { p = goal; draw(p, 0); press(); return; }
    if (!run) { last = 0; run = requestAnimationFrame(step); }
  }
  var near = true;
  function step(now) {
    var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt;
    if (p === 1 && goal === 2 && (hold += dt) < 1.1) goal = 2;      // a moment to look at the wave
    else {
      var to = goal === 2 && p < 1 ? 1 : goal;
      p += Math.sign(to - p) * Math.min(Math.abs(to - p), dt / (p < 1 ? 2.8 : 3.4)); if (p !== 1) hold = 0;
    }
    draw(p, t); press();
    // the house stands still; the wave keeps moving while it is looked at
    run = near && !(goal === 2 && p === 2) ? requestAnimationFrame(step) : 0;
  }
  if (calm) return;
  draw(0, 0);
  var begun = false;
  new IntersectionObserver(function (es) {
    near = es[es.length - 1].isIntersecting;
    if (near && !begun) { begun = true; go(2); }
    else if (near && !run && p !== 2) go(goal);
  }, { threshold: .45 }).observe(svg);
})();
