// Seven drawings that move, each in its story (schemes.py makes the sheets):
// a whirlwind that becomes the hotel "Tornado", the sun over Aleksidze street,
// the winged bull one can walk round, the glass dome that comes down on a box,
// the containers that open into a hotel, the polyclinic that bridges a shelter,
// and the roofs of the Yezidi house, which fill with people.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, PI = Math.PI, rad = PI / 180;
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var soft = function (x, a, b) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  var mix = function (a, b, k) { return a + (b - a) * k; };
  var line = function (pts, end) { return pts.length ? 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + (end || '') : ''; };
  var bend = function (pts, end) {                 // a soft line through the points
    var d = '', n = pts.length, at = function (i) { return end ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]; };
    for (var i = 0; i < (end ? n : n - 1); i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += (i ? '' : 'M' + b[0].toFixed(1) + ' ' + b[1].toFixed(1)) + 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(function (v) { return v.toFixed(1); }).join(' ');
    }
    return d + (end ? 'Z' : '');
  };

  function sheet(svg) {
    var box = svg.closest('.schemes'), tools = document.createElement('div'), S = { words: (box.dataset.words || '').split('|') };
    tools.className = 'knobs';
    if (box.querySelectorAll('figure').length > 1) box.appendChild(tools); else svg.after(tools);     // one slider for a pair
    S.add = function (cls, tag) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag || 'path'); e.setAttribute('class', cls); svg.appendChild(e); return e; };
    S.person = function (x, y, h) {                // the same figure as in schemes.py
      var X = function (k) { return (x + h * k).toFixed(1) + ' '; }, Y = function (k) { return (y - h * k).toFixed(1); }, e = S.add('f');
      e.setAttribute('d', 'M' + X(-.15) + Y(.70) + 'Q' + X(-.14) + Y(.82) + ' ' + X(-.05) + Y(.825) + 'L' + X(.05) + Y(.825) + 'Q' + X(.14) + Y(.82) + ' ' + X(.15) + Y(.70) + 'L' + X(.115) + Y(.45) + 'L' + X(.1) + Y(0) + 'L' + X(.02) + Y(0) + 'L' + X(0) + Y(.4) + 'L' + X(-.02) + Y(0) + 'L' + X(-.1) + Y(0) + 'L' + X(-.115) + Y(.45) + 'Z' +
        'M' + X(-.082) + Y(.915) + 'a' + h * .082 + ' ' + h * .082 + ' 0 1 0 ' + h * .164 + ' 0a' + h * .082 + ' ' + h * .082 + ' 0 1 0 ' + -h * .164 + ' 0');
      return e;
    };
    S.buttons = function (words, click) {
      var pill = document.createElement('div'); pill.className = 'pill';
      words.forEach(function (w, n) { var b = document.createElement('button'); b.type = 'button'; b.textContent = w; b.addEventListener('click', function () { click(n); }); pill.appendChild(b); });
      tools.appendChild(pill);
      return function (n) { Array.prototype.forEach.call(pill.children, function (b, i) { b.setAttribute('aria-pressed', i === n); }); };
    };
    // a slider under the drawing; the drawing itself can be pulled as well
    S.slider = function (from, to, value, moved) {
      var row = document.createElement('label'), a = document.createElement('span'), r = document.createElement('input'), b = document.createElement('span'), hold = null;
      row.className = 'slide'; a.textContent = from; b.textContent = to; r.type = 'range'; r.min = 0; r.max = 100; r.step = .5; r.value = value; r.setAttribute('aria-label', from + ' – ' + to);
      row.append(a, r, b); tools.appendChild(row);
      r.addEventListener('input', function () { moved(+r.value); });
      svg.style.touchAction = 'pan-y'; svg.style.cursor = 'ew-resize';
      svg.addEventListener('pointerdown', function (e) { hold = [e.clientX, +r.value]; svg.setPointerCapture(e.pointerId); });
      svg.addEventListener('pointermove', function (e) { if (hold) { r.value = hold[1] + (e.clientX - hold[0]) / Math.min(svg.parentNode.clientWidth, 760) * 100; moved(+r.value); } });
      ['pointerup', 'pointercancel'].forEach(function (k) { svg.addEventListener(k, function () { hold = null; }); });
      return r;
    };
    // tick(seconds) draws and says whether there is more to come
    S.run = function (tick) {
      var id = 0, last = 0, near = false, begun = false;
      function step(now) { var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; id = tick(dt) && near ? requestAnimationFrame(step) : 0; }
      S.go = function () { if (calm) tick(0); else if (!id && near) { last = 0; id = requestAnimationFrame(step); } };
      tick(0);
      if (!calm) new IntersectionObserver(function (es) {
        near = es[es.length - 1].isIntersecting;
        if (near && !begun) { begun = true; if (S.begin) S.begin(); }
        if (near) S.go();
      }, { threshold: .4 }).observe(svg);
    };
    // one slider from the first state to the last; the first look plays it once
    S.play = function (seconds, draw) {
      var v = calm ? 100 : 0, trip = -1, t = 0, knob = S.slider(S.words[0], S.words[1], v, function (x) { v = x; trip = -1; S.go(); });
      S.begin = function () { trip = 0; };
      S.run(function (dt) {
        if (trip >= 0) { t += dt; v = 100 * clamp((t - 1) / seconds, 0, 1); knob.value = v; if (v === 100) trip = -1; }
        draw(v); return trip >= 0;
      });
    };
    return S;
  }

  var DRAW = {};

  // The whirlwind comes in from the sea, slows down and is the tower. Four walls
  // wind round both; the lines between them are the wind, later the balconies.
  DRAW.tornado = function (svg) {
    var S = sheet(svg), G = 396, FOOT = 370, H = 300, R = 93, TURN = -19, SPEED = 210, LAST = 4.4;
    var sea = [0, 1, 2].map(function () { return S.add('t'); }), land = S.add('g');
    var back = S.add('t'), rings = S.add('t'), sides = S.add('l'), walls = [0, 1, 2, 3].map(function () { return S.add('f'); }), glass = S.add('hole'), roof = S.add('l'), folds = S.add('paper'), creases = S.add('t');
    var FOLDS = [[-173, 0], [-134, -34], [-101, -9], [-62, -44], [-23, -12], [18, -47], [57, -12], [98, -39], [132, -9], [173, 0]];
    var p = calm ? 2 : 0, goal = p, t = 0, turn = TURN, plan = null, hold = 0;
    var press = S.buttons(S.words, function (n) { goal = n ? 2 : 1; plan = null; if (calm) p = goal; S.go(); });
    function draw() {
      var rise = soft(p, 0, 1), done = soft(p, 1.2, 1.95), X = mix(300, 600, soft(p, 0, 1.5));
      var e = function (h) { return soft(p, 1.05 + .42 * h, 1.45 + .42 * h); };       // it settles from the ground up
      var r = function (h) { return mix((7 + 190 * Math.pow(h, 1.75)) * (.15 + .85 * rise), R * (.94 + .10 * Math.sin(PI * (.15 + .75 * h))), e(h)); };
      var x = function (h) { return X + (1 - e(h)) * (26 * Math.sin(t * .9 + h * 2.4) * (.35 + h) + 34 * (h - .5)); };
      var y = function (h) { return mix(G - 2 - 352 * rise * h, FOOT - H * h, done); };
      var flat = function (h) { return r(h) * .17 * (1 - e(h)); };
      var at = function (h, a) { return [x(h) + r(h) * Math.sin(a * rad), y(h) + flat(h) * Math.cos(a * rad)]; };
      // a wall ends at an upright edge; the four edges are 90 degrees apart
      var wide = function (h) { return mix(clamp(120 * (h - .22), 0, 81), 18 + 24 * h, 1 - e(h)); };
      var from = function (h) { return turn - wide(h) + (1 - e(h)) * 520 * Math.pow(1 - h, 1.3); };
      var d = '', b = '', n, k, s;
      for (n = 1; n < 20; n++) {                                                     // what the walls leave free
        var h = n / 20, a0 = from(h), w = wide(h), run = [];
        for (k = -90; k <= 270; k += 6) {
          var free = ((k - a0) % 90 + 90) % 90 >= w, front = k <= 90;
          if (front) { if (free) run.push(at(h, k)); if ((!free || k === 90) && run.length) { if (run.length > 1) d += line(run); run = []; } }
        }
        run = []; for (k = 90; k <= 270; k += 12) run.push(at(h, k)); b += line(run);
      }
      rings.setAttribute('d', d); back.setAttribute('d', b); back.style.opacity = .28 * rise * (1 - done);
      for (s = 0; s < 4; s++) {
        d = '';
        for (var side = -5; side <= 5; side++) {
          var left = [], right = [];
          for (k = 0; k <= 96; k++) {
            h = 1.035 - k / 96 * 1.035; var top = Math.min(h, 1), lo = from(h) + 90 * s + 360 * side, hi = lo + wide(h);
            if (wide(h) > 0 && Math.min(hi, 90) > Math.max(lo, -90)) {
              var A = at(top, Math.max(lo, -90)), B = at(top, Math.min(hi, 90)), up = (h - top) * H;
              left.push([A[0], A[1] - up]); right.push([B[0], B[1] - up]);
            } else if (left.length) { d += line(left.concat(right.reverse()), 'Z'); left = []; right = []; }     // it went behind
          }
          if (left.length) d += line(left.concat(right.reverse()), 'Z');
        }
        walls[s].setAttribute('d', d); walls[s].style.opacity = soft(p, .05, .5);
      }
      d = '';                                                                        // glass, deep between the edges of a wall
      if (p > 1.6) for (s = 0; s < 3; s++) {
        var g0 = [], g1 = [];
        for (k = 0; k <= 60; k++) {
          h = .99 - k / 60 * .77; var wd = wide(h), end = (turn % 90 + 90) % 90 - 90 + 90 * s, q0 = r(h), x0 = q0 * Math.sin(clamp(end - wd, -90, 90) * rad), x1 = q0 * Math.sin(clamp(end, -90, 90) * rad), deep = q0 * (1 - .42 * wd / 81);
          var in0 = clamp(deep * Math.sin(clamp(end - .80 * wd, -90, 90) * rad), x0, x1), in1 = clamp(deep * Math.sin(clamp(end - .38 * wd, -90, 90) * rad), x0, x1);
          if (in1 - in0 > .4) { g0.push([x(h) + in0, y(h)]); g1.push([x(h) + in1, y(h)]); }
        }
        if (g0.length > 2) d += line(g0.concat(g1.reverse()), 'Z');
      }
      glass.setAttribute('d', d); glass.style.opacity = soft(p, 1.75, 1.95);
      var L = [], Q = []; for (k = 0; k <= 24; k++) { L.push([x(k / 24) - r(k / 24), y(k / 24)]); Q.push([x(k / 24) + r(k / 24), y(k / 24)]); }
      sides.setAttribute('d', line(L) + line(Q)); sides.style.opacity = soft(p, 1.3, 1.9);
      var late = soft(p, 1.8, 1.98), fold = soft(p, 1.45, 1.85);
      roof.setAttribute('d', 'M561 70V54M639 70V54M543 54H657'); roof.style.opacity = late;
      folds.setAttribute('d', line(FOLDS.map(function (f) { return [600 + f[0], G + f[1] * fold]; }), 'Z')); folds.style.opacity = fold;
      creases.setAttribute('d', [1, 3, 5, 7].map(function (i, j) { return line([[600 + FOLDS[i][0], G + FOLDS[i][1] * fold], [600 + FOLDS[i][0] + [13, 10, -10, -13][j], G]]); }).join('')); creases.style.opacity = .55 * fold;
      sea.forEach(function (el, i) { var pts = []; for (var q = -400; q <= 372 - 16 * i; q += 22) pts.push([q, G + 7 * i - 2 + 2.6 * Math.sin(t * 1.5 + q / (30 + 5 * i) + 2 * i)]); el.setAttribute('d', bend(pts)); });
      land.setAttribute('d', 'M372 ' + G + 'H1600');
      press(p > 1.3 ? 1 : 0);
    }
    S.begin = function () { goal = 2; };
    S.run(function (dt) {
      t += dt;
      if (goal === 2 && p >= 1 && (p > 1 || (hold += dt) > 1.2)) {
        if (!plan) {                                   // so that it comes to rest facing us
          var way = SPEED * LAST * Math.pow(2 - p, 2) / 2;
          plan = { p: p, turn: turn, way: way + ((TURN - turn - way) % 90 + 90) % 90 };
        }
        p = Math.min(2, p + dt / LAST); turn = plan.turn + plan.way * (1 - Math.pow((2 - p) / (2 - plan.p || 1), 2)); hold = 0;
        if (calm) turn = TURN;
      } else {
        var to = p < 1 ? Math.min(1, goal) : goal === 1 ? 1 : p;
        p += clamp(to - p, -dt / 3, dt / 3.2); turn = (turn + SPEED * dt * (p > 1 ? 2 - p : 1)) % 360;
      }
      draw(); return !(goal === 2 && p === 2);
    });
  };

  // Aleksidze street in section. What the sun touches is wine: the ground, the
  // walls and the people. In the morning it stands behind the house.
  DRAW.sun = function (svg) {
    var S = sheet(svg), G = 372, F = 22, TAN = 1.75, X0 = 680, X1 = 830, A = 390, B = 520, TOP = G - 12 * F, KNEE = G - 5 * F;
    var shade = S.add('sh'), rays = S.add('w thin'), ghost = S.add('t dash'), other = S.add('l paper'), ours = S.add('l paper'), floors = S.add('t'), lit = S.add('w b'), ground = S.add('g'), disc = S.add('f', 'circle');
    disc.setAttribute('r', 15);
    var folk = [534, 546, 575, 604, 641, 662].map(function (x) { var e = S.person(x, G, 16); e.at = x; return e; });
    var cut = calm ? 1 : 0, want = cut, v = 32.4, trip = -1, t = 0;
    var press = S.buttons(S.words.slice(0, 2), function (n) { want = n; trip = -1; if (calm) cut = n; S.go(); });
    var knob = S.slider(S.words[2], S.words[3], v, function (x) { v = x; trip = -1; S.go(); });
    var opposite = [[A, G], [A, G - 9 * F], [B, G - 9 * F], [B, G]];
    function hull(pts) {
      pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      var half = function (list) { var o = []; list.forEach(function (p) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); }); o.pop(); return o; };
      return half(pts).concat(half(pts.slice().reverse()));
    }
    function hit(p, d, poly) {                         // how far to the first wall, if any
      var best = Infinity;
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], det = d[0] * ey - d[1] * ex;
        if (Math.abs(det) < 1e-9) continue;
        var k = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / det, u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / det;
        if (k > .5 && u >= 0 && u <= 1 && k < best) best = k;
      }
      return best;
    }
    function draw() {
      var c = cut * cut * (3 - 2 * cut), knee = mix(TOP, KNEE, c), ridge = X0 + (knee - TOP) / TAN, drop = TOP + 40 * c;
      var house = [[X0, G], [X0, knee], [ridge, TOP], [X1, drop], [X1, G]], both = [house, opposite];
      var q = (12 + 1.56 * v) * rad, sun = [600 + 380 * Math.cos(q), G - 345 * Math.sin(q)], len = Math.hypot(600 - sun[0], G - sun[1]), d = [(600 - sun[0]) / len, (G - sun[1]) / len], up = [-d[0], -d[1]];
      disc.setAttribute('cx', sun[0]); disc.setAttribute('cy', sun[1]);
      shade.setAttribute('d', both.map(function (poly) { return line(hull(poly.concat(poly.map(function (p) { return [p[0] + d[0] * (G - p[1]) / d[1], G]; }))), 'Z'); }).join(''));
      ours.setAttribute('d', line(house)); other.setAttribute('d', line(opposite));
      var f = ''; for (var n = 1; n < 12; n++) { var y = G - F * n; f += line([[y >= knee ? X0 : X0 + (knee - y) / TAN, y], [y >= drop ? X1 : ridge + (y - TOP) * (X1 - ridge) / (drop - TOP || 1), y]]); if (n < 9) f += line([[A, y], [B, y]]); }
      floors.setAttribute('d', f);
      ghost.setAttribute('d', line([[X0, KNEE], [X0, TOP], [X0 + (KNEE - TOP) / TAN, TOP]])); ghost.style.opacity = .6 * c;
      // rays side by side, from the far pavement to the top of the house
      var across = [-d[1], d[0]], off = function (p) { return (p[0] - sun[0]) * across[0] + (p[1] - sun[1]) * across[1]; };
      var ends = [off([B + 6, G]), off([X0, G]), off([X0, TOP]), off([X0 + 50, TOP])], lo = Math.min.apply(0, ends), hi = Math.max.apply(0, ends), many = Math.max(3, Math.round((hi - lo) / 24)), out = '';
      for (n = 0; n <= many; n++) {
        var s = lo + (hi - lo) * n / many, p = [sun[0] + across[0] * s + d[0] * 26, sun[1] + across[1] * s + d[1] * 26];
        var far = Math.min(hit(p, d, house), hit(p, d, opposite), (G - p[1]) / d[1]) - 2;
        if (far < 12) continue;
        var tip = [p[0] + d[0] * far, p[1] + d[1] * far], g = Math.atan2(d[1], d[0]);
        out += line([p, tip]) + line([[tip[0] - 8 * Math.cos(g - .45), tip[1] - 8 * Math.sin(g - .45)], tip, [tip[0] - 8 * Math.cos(g + .45), tip[1] - 8 * Math.sin(g + .45)]]);
      }
      rays.setAttribute('d', out);
      var free = function (p) { return Math.min(hit(p, up, house), hit(p, up, opposite)) === Infinity; };
      out = '';
      [[[B, G], [X0, G], 0, -1], [[X0, G], [X0, knee], -1, 0], [[X0, knee], [ridge, TOP], -1, -.4], [[B, G], [B, G - 9 * F], 1, 0]].forEach(function (w) {
        var run = [], m = Math.ceil(Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]) / 3);
        for (var i = 0; i <= m; i++) {
          var p = [mix(w[0][0], w[1][0], i / m), mix(w[0][1], w[1][1], i / m)], on = d[0] * w[2] + d[1] * w[3] < 0 && free([p[0] + w[2], p[1] + w[3]]);
          if (on) run.push(p);
          if ((!on || i === m) && run.length) { if (run.length > 1) out += line([run[0], run[run.length - 1]]); run = []; }
        }
      });
      lit.setAttribute('d', out);
      folk.forEach(function (e) { e.classList.toggle('dim', !free([e.at, G - 8])); });
      ground.setAttribute('d', 'M-400 ' + G + 'H1600');
      press(want);
    }
    S.begin = function () { trip = 0; };
    S.run(function (dt) {
      if (trip >= 0) {                                 // the first look: the corner goes, then the sun does
        t += dt; if (t > 1.6) want = 1;
        if (t > 4.4) { v = 32.4 + 51.5 * soft(t, 4.4, 9.4); knob.value = v; }
        if (t > 9.4) trip = -1;
      }
      cut += clamp(want - cut, -dt / 1.3, dt / 1.3);
      draw(); return trip >= 0 || cut !== want;
    });
  };

  // The winged bull: a block of stone carved on two faces, so each face is a
  // flat drawing and only the head is round. l runs from the tail to the front,
  // w across the front, z up. a: 0 from the front, 90 from the side.
  DRAW.bull = function (svg) {
    var S = sheet(svg), G = 372, L = 290, W = 100, a, X, sa, ca;
    var K = 1.08, side = function (p) { return [X + K * p[0] * sa, G - K * p[1]]; }, front = function (p) { return [X + K * (L * sa + p[0] * ca), G - K * p[1]]; };
    var ground = S.add('g'), slab = S.add('t'), bodyS = S.add('l paper'), bodyF = S.add('l paper'), legs = S.add('f'), legsF = S.add('f'), wing = S.add('l paper'), fine = S.add('t'), base = S.add('l'), far = S.add('l paper'), head = S.add('l paper'), curls = S.add('t'), face = S.add('l'), near = S.add('l paper'), swirl = S.add('t');
    var said = document.createElement('p'); said.className = 'count'; said.setAttribute('aria-live', 'polite');
    var LEGS = [
      [[6, 14], [37, 14], [34, 24], [26, 31], [28, 50], [38, 72], [43, 82], [58, 96], [78, 112], [92, 134], [34, 140], [27, 116], [25, 94], [23, 82], [15, 63], [11, 44], [10, 28]],
      [[84, 14], [117, 14], [113, 25], [103, 32], [102, 52], [105, 73], [109, 86], [108, 102], [114, 126], [78, 136], [80, 106], [87, 89], [86, 74], [88, 52], [89, 32], [85, 23]],
      [[176, 14], [208, 14], [205, 25], [196, 32], [199, 49], [208, 67], [215, 78], [226, 94], [242, 118], [212, 126], [205, 101], [196, 85], [191, 73], [186, 51], [184, 33], [178, 24]]];
    // the leg at the corner belongs to both faces; seen square on, its edge is carved too
    var edge = function (z) { return z < 30 ? 1 : z < 60 ? 7 : z < 90 ? 4 : z < 110 ? 6 : 2; };
    var inner = [[0, 14], [-3, 25], [-10, 33], [-11, 52], [-6, 70], [-8, 86], [-7, 104], [0, 128]];
    var rise = [14, 26, 34, 52, 70, 86, 104, 128];
    var wingS = function (k) { return [mix(238, 252, k), mix(220, 130, k)]; };
    var wingE = function (k) { return k < .3 ? [5, mix(226, 180, k / .3)] : [mix(5, 224, Math.pow((k - .3) / .7, .9)), 180 - 56 * Math.pow((k - .3) / .7, 1.6)]; };
    function feather(k) { var s = wingS(k), e = wingE(k), o = []; for (var i = 0; i <= 10; i++) { var q = i / 10; o.push([mix(s[0], e[0], q), mix(s[1], e[1], q) + Math.sin(PI * q) * mix(10, 16, k) * (1 - .3 * k)]); } return o; }
    function draw(v) {
      a = v * .9; sa = Math.sin(a * rad); ca = Math.cos(a * rad); X = 600 - K * (L * sa + W * ca) / 2;
      var sq = soft(a, 62, 90), fr = 1 - soft(a, 0, 28), d = '', i, k, q;
      var onS = function (list) { return list.map(side); }, onF = function (list) { return list.map(front); };
      ground.setAttribute('d', 'M-400 ' + G + 'H1600');
      slab.setAttribute('d', sa < .02 ? '' : line(onS([[0, 14], [0, 236], [246, 236]])));
      base.setAttribute('d', line(onS([[0, 0], [0, 14], [L, 14], [L, 0]])) + line(onF([[0, 14], [W, 14], [W, 0]])));
      // the body: rump, belly and chest, then the front
      bodyS.setAttribute('d', sa < .02 ? '' : bend(onS([[34, 140], [25, 150], [30, 163], [46, 170], [74, 170], [110, 160], [150, 146], [240, 126]])) + bend(onS([[92, 134], [112, 120], [150, 111], [190, 113], [212, 124], [246, 126]])) + line(onS([[L - 3 * sq, 128], [L + 5 * sq, 150], [L + 4 * sq, 176], [L - 6 * sq, 204], [L - 14, 212]])));
      bodyF.setAttribute('d', ca < .02 ? '' : bend(onF([[3 * fr, 128], [-3 * fr, 150], [-2 * fr, 176], [4 * fr, 204], [16, 214], [84, 214], [W - 4 * fr, 204], [W + 2 * fr, 176], [W + 3 * fr, 150], [W - 3 * fr, 128], [62, 122], [50, 114], [38, 122]], 1)));
      // legs, the only thing in colour
      LEGS.forEach(function (g) { if (sa > .02) d += bend(onS(g), 1); });
      var cS = inner.map(function (p, i) { return [L - 34 + p[0] * -1 - 4, rise[i]]; }), cF = inner.map(function (p, i) { return [38 + p[0], rise[i]]; });
      if (sa > .02) d += line(onS(cS)) + line(onS(rise.slice().reverse().map(function (z) { return [L + .6 - edge(z) * sq, z]; })), 'Z').replace('M', 'L');
      legs.setAttribute('d', d); d = '';               // apart, so that no seam shows at the corner
      if (ca > .02) {
        d += line(onF(cF)) + line(onF(rise.slice().reverse().map(function (z) { return [edge(z) * fr, z]; })), 'Z').replace('M', 'L');
        d += line(onF(cF.map(function (p) { return [W - p[0], p[1]]; }))) + line(onF(rise.slice().reverse().map(function (z) { return [W - edge(z) * fr, z]; })), 'Z').replace('M', 'L');
      }
      legsF.setAttribute('d', d);
      // the wing: feathers in a fan, their tips in scallops
      d = ''; var w = '';
      if (sa > .02) {
        var tips = []; for (i = 0; i <= 17; i++) { var e0 = wingE(i / 17); tips.push(e0); if (i < 17) { var e1 = wingE((i + .5) / 17); tips.push([e1[0] - 5, e1[1] - 3]); } }
        w = bend(onS([[262, 200], [250, 214], [238, 220]].concat(feather(0).slice(1), tips.slice(1), [[238, 122], [252, 128], [260, 150], [264, 176]])), 1);
        for (i = 1; i < 17; i++) d += bend(onS(feather(i / 17)));
        for (q = 0; q < 2; q++) { var row = []; for (k = 0; k <= 12; k++) row.push(feather(k / 12)[q ? 5 : 2]); d += bend(onS(row)); }
        for (i = 0; i < 4; i++) d += bend(onS([[258 + 8 * i, 200 - i], [262 + 7 * i, 168], [258 + 8 * i, 134]]));
        d += bend(onS([[104, 134], [122, 128], [152, 121], [190, 123], [210, 132]])) + bend(onS([[30, 163], [21, 152], [16, 126], [14, 100], [9, 84], [17, 78], [20, 96], [22, 124], [26, 140]]));
      }
      if (ca > .02) for (i = 0; i < 7; i++) { var z = 134 + 11 * i, o = []; for (k = 0; k <= 10; k++) o.push([4 + 9.2 * k, z + (k % 2 ? -3 : 1) - 5 * Math.sin(PI * k / 10)]); d += bend(onF(o)); }
      fine.setAttribute('d', d); wing.setAttribute('d', w);
      // the head, round: g is the angle from the nose, seen while it faces us
      var hx = X + K * ((L - 24) * sa + W / 2 * ca), P = function (r, g, z) { return [hx + K * r * Math.sin((g + a) * rad), G - K * z]; }, seen = function (g) { return Math.cos((g + a) * rad) > .06; };
      var arc = function (r, g0, g1, z, lift) { var o = [], runs = ''; for (var i = 0; i <= 24; i++) { var g = mix(g0, g1, i / 24); if (seen(g)) o.push(P(r, g, z + (lift ? lift(i / 24) : 0))); else { if (o.length > 1) runs += line(o); o = []; } } return runs + (o.length > 1 ? line(o) : ''); };
      var NOSE = [[186, 27], [206, 29], [226, 30], [233, 28], [237, 29.5], [240, 28], [243, 29.5], [246, 29], [248, 35], [252, 34], [262, 28], [268, 29.5], [271, 29]], R0 = 25;
      var rim = [], lim = [];
      NOSE.forEach(function (n) { rim.push([hx + K * Math.max(R0, n[1] * sa), G - K * n[0]]); lim.push([hx - K * (R0 + 3 * soft(n[0], 215, 190) * 0), G - K * n[0]]); });
      var HAT = [[271, 30], [286, 32], [304, 33], [314, 30], [321, 20], [324, 8]];
      var out = rim.concat(HAT.map(function (h) { return [hx + K * h[1], G - K * h[0]]; }), HAT.slice().reverse().map(function (h) { return [hx - K * h[1], G - K * h[0]]; }), lim.slice().reverse());
      head.setAttribute('d', line(out, 'Z'));
      d = arc(30, -180, 180, 271); var t = '';
      [-1, 1].forEach(function (s) {
        for (i = 0; i < 3; i++) d += arc(32.5, s * 130, s * 5, 276 + 8 * i, function (q) { return 9 * q * q * q; });
        d += arc(26, s * 7, s * 54, 264, function (q) { return 3.5 * Math.sin(PI * q * .8); });       // brow
        d += arc(26, s * 14, s * 46, 257, function (q) { return 3 * Math.sin(PI * q); }) + arc(26, s * 14, s * 46, 257, function (q) { return -2.4 * Math.sin(PI * q); });
        d += arc(25, s * 76, s * 78, 270, function (q) { return -28 * q; }) + arc(26, s * 78, s * 10, 241, function (q) { return -5 * Math.sin(PI * q * .6); });
        if (seen(s * 4)) d += line([P(28, s * 4, 262), P(33, s * 6, 249), P(29, s * 9, 247)]);
      });
      d += arc(28, -8, 8, 235.5);
      for (i = 0; i < 5; i++) t += arc(26, -78, 78, 230 - 9 * i);
      for (i = -6; i <= 6; i++) if (seen(i * 13)) t += line([P(26, i * 13, 230), P(26, i * 13, 187)]);
      t += arc(33, -180, 180, 308);
      for (i = 0; i < 9; i++) [-1, 1].forEach(function (s) { t += arc(25, s * 80, s * 180, 264 - 8 * i, function (q) { return 1.6 * Math.sin(q * 26); }); });   // hair
      face.setAttribute('d', d); curls.setAttribute('d', t);
      // the knots of hair on the shoulders
      var knot = function (s) { var c = P(33, s * 112, 212), r = K * 15; return ['M' + (c[0] - r) + ' ' + c[1] + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0', [-8, -3, 3, 8].map(function (y) { var h = Math.sqrt(225 - y * y) * K; return line([[c[0] - h, c[1] + y * K], [c[0] + h, c[1] + y * K]]); }).join('')]; };
      var l = knot(-1), m = knot(1), show = Math.cos((-112 + a) * rad) > 0;
      far.setAttribute('d', (show ? '' : l[0]) + (Math.cos((112 + a) * rad) > -.75 ? m[0] : '')); near.setAttribute('d', show ? l[0] : ''); swirl.setAttribute('d', show ? l[1] : '');
      var words = S.words[a < 9 ? 2 : a > 81 ? 4 : 3]; if (said.textContent !== words) said.textContent = words;
    }
    var v = 50, trip = -1, t = 0, knob = S.slider(S.words[0], S.words[1], v, function (x) { v = x; trip = -1; S.go(); });
    knob.closest('.knobs').prepend(said);
    S.begin = function () { trip = 0; };
    S.run(function (dt) {
      if (trip >= 0) {                                 // the first walk: front, side and back to the corner
        t += dt; v = t < 2.2 ? 50 * (1 - soft(t, .3, 1.9)) : t < 6.2 ? 100 * soft(t, 3, 5.6) : 100 - 50 * soft(t, 6.6, 8.2); knob.value = v;
        if (t > 8.2) trip = -1;
      }
      draw(v); return trip >= 0;
    });
  };

  // The office of CGC: a round shell comes down over a square frame, and the
  // corners of the frame stay outside and become windows. v: 0 box, 100 dome.
  DRAW.dome = function (svg) {
    var S = sheet(svg), G = 330, X = 600, K = 1.15, HALF = 162 * K, Y = G - 78 * K, TOP = Y - 66 * K, REST = Y + 16, LIFT = 118;
    var SHELL = [[206, 0], [174, 15], [152, 33], [133, 54], [116, 77], [101, 99], [86, 119], [67, 136], [42, 148], [17, 153], [0, 154]].map(function (p) { return [p[0] * K, p[1] * K]; });   // half width, height; as in schemes.py
    var rim = S.add('t'), frame = S.add('w'), box = S.add('l paper'), panes = S.add('t'), cellar = S.add('t'), shell = S.add('l paper'), net = S.add('t'), beam = S.add('t'), corners = S.add('f'), holes = S.add('hole');
    [[330, 40], [372, 38], [858, 40]].forEach(function (p) { S.person(p[0], G, p[1]); });
    var wide = function (h) { for (var i = 1; i < SHELL.length; i++) if (h <= SHELL[i][1]) return mix(SHELL[i - 1][0], SHELL[i][0], (h - SHELL[i - 1][1]) / (SHELL[i][1] - SHELL[i - 1][1])); return 0; };
    var d = line([[X - HALF, G], [X - HALF, Y], [X + HALF, Y], [X + HALF, G]]);
    d += line([[X - 22, G - 12], [X - 22, G - 65], [X + 22, G - 65], [X + 22, G - 12]]) + line([[X - 70, G], [X - 70, G - 6], [X + 70, G - 6], [X + 70, G]]) + line([[X - 56, G - 6], [X - 56, G - 12], [X + 56, G - 12], [X + 56, G - 6]]);
    box.setAttribute('d', d);
    panes.setAttribute('d', [-146, -96, 66, 116].map(function (x) { return line([[X + x, G - 60], [X + x + 30, G - 60], [X + x + 30, G - 26], [X + x, G - 26]], 'Z'); }).join(''));
    cellar.setAttribute('stroke-dasharray', '5 5'); cellar.setAttribute('d', line([[X - HALF, G], [X - HALF, G + 40], [X + HALF, G + 40], [X + HALF, G]]));
    d = line([[X - HALF, TOP], [X + HALF, TOP], [X + HALF, TOP + 10], [X - HALF, TOP + 10]], 'Z');
    [-HALF, -HALF / 3 - 5, HALF / 3 - 5, HALF - 10].forEach(function (x) { d += line([[X + x, Y], [X + x, TOP + 10]]) + line([[X + x + 10, Y], [X + x + 10, TOP + 10]]); });
    frame.setAttribute('d', d);
    beam.setAttribute('stroke-dasharray', '4 4'); beam.setAttribute('d', line([[X - HALF, TOP], [X + HALF, TOP]]));
    // what stays outside once the dome has landed
    var foot = 0, up = REST - TOP; while (wide(foot) > HALF) foot += .25;
    d = ''; var g = '';
    [-1, 1].forEach(function (s) {
      var pts = [[X + s * HALF, TOP], [X + s * HALF, REST - foot]];
      for (var h = foot; h < up; h += 3) pts.push([X + s * wide(h), REST - h]);
      pts.push([X + s * wide(up), TOP]); d += line(pts, 'Z');
      g += line([[X + s * (HALF - 8), TOP + 9], [X + s * (HALF - 36), TOP + 9], [X + s * (HALF - 8), TOP + 43]], 'Z');
    });
    corners.setAttribute('d', d); holes.setAttribute('d', g);
    function draw(v) {
      var p = soft(v, 4, 92), up = LIFT * (1 - p), lo = REST - up, turn = 48 * (1 - p), see = soft(v, 2, 20), i, a;
      var bow = function (h) { return wide(h) * (.055 + .0004 * up); }, at = function (a, h) { return [X + wide(h) * Math.sin(a * rad), lo - h - bow(h) * Math.cos(a * rad)]; };
      var left = SHELL.map(function (q) { return [X - q[0], lo - q[1]]; }), right = SHELL.map(function (q) { return [X + q[0], lo - q[1]]; }).reverse(), front = [], back = [];
      for (a = 90; a >= -90; a -= 6) { front.push(at(a, 0)); back.push([X + wide(0) * Math.sin(a * rad), lo + bow(0) * Math.cos(a * rad)]); }
      shell.setAttribute('d', line(left.concat(right, front), 'Z')); rim.setAttribute('d', line(back));
      d = '';
      for (a = -90 + turn % 15; a < 90; a += 15) if (a > -89) d += line(SHELL.slice(0, -1).map(function (q) { return at(a, q[1]); }));
      for (i = 2; i < SHELL.length - 2; i++) { var ring = []; for (a = -90; a <= 90; a += 10) ring.push(at(a, SHELL[i][1])); d += line(ring); }
      net.setAttribute('d', d);
      shell.style.opacity = see; rim.style.opacity = net.style.opacity = .55 * see;
      beam.style.opacity = .55 * soft(v, 82, 94); corners.style.opacity = holes.style.opacity = soft(v, 90, 100);
    }
    S.play(4, draw);
  };

  // Twelve containers and the hotel in one scale, 8 units a metre. They open
  // from the top of the stack: posts first, then the roof, then its windows.
  // Only the floors, in ink from the start, are poured on the spot.
  DRAW.kit = function (svg) {
    var S = sheet(svg), G = 226, A = 232, B = 492, C = 708, E = 968, M = (A + B) / 2, N = (C + E) / 2, EAVE = G - 46, TOP = G - 168;
    var box = function (l, t, r, b) { return [[l, b], [l, t], [r, t], [r, b]]; };
    var hills = S.add('t'), slabs = S.add('l'), i, x, q;
    hills.setAttribute('d', line([[-400, 150], [-120, 60], [40, 128], [150, 52], [250, 110], [330, 74], [480, 140], [640, 96], [800, 132], [905, 78], [1010, 124], [1090, 44], [1210, 118], [1330, 70], [1600, 150]]));
    var built = ['t', 't', 't', 'l paper', 'l paper', 'l paper', 'l paper', 'l paper', 'l paper', 'l', 'l', 'l'].map(function (c) { return S.add(c); });
    var posts = function (l, r) { var d = ''; for (var k = 0; k <= 12; k++) d += line([[mix(l, r, k / 12), G], [mix(l, r, k / 12), EAVE]]); return d; };
    var tri = function (x, y, s) { return line([[x - s, y], [x, y - 1.15 * s], [x + s, y]], 'Z'); };
    var left = [], right = [], middle = [];
    [58, 94, 130].forEach(function (up, row) { for (q = 0; q < 6; q++) { left.push([A + 44 + 38 * q - 8 * (row % 2), G - up]); right.push([E - 44 - 38 * q + 8 * (row % 2), G - up]); } });
    for (x = B + 26; x < C - 10; x += 41) middle.push([x, G - 58]);
    var gate = [[B + 50, G], [B + 80, G - 60], [B + 110, G], [B + 140, G - 60], [B + 170, G]];
    var all = function (list) { return list.map(function (p) { return tri(p[0], p[1], 11); }).join(''); };
    built[0].setAttribute('d', posts(A + 16, B)); built[1].setAttribute('d', posts(B, C)); built[2].setAttribute('d', posts(C, E - 16));
    built[3].setAttribute('d', line([[B - 2, EAVE], [B - 2, G - 104], [C + 2, G - 104], [C + 2, EAVE]], 'Z'));
    built[4].setAttribute('d', line(box(B - 3, G - 118, C + 3, G - 104), 'Z') + line([[B - 3, G - 118], [B + 10, G - 132], [C - 10, G - 132], [C + 3, G - 118]], 'Z'));
    built[5].setAttribute('d', line([[M, EAVE], [A, EAVE], [A + 14, TOP], [M, TOP]])); built[6].setAttribute('d', line([[M, TOP], [B - 6, TOP], [B, EAVE], [M, EAVE]]));
    built[7].setAttribute('d', line([[N, EAVE], [C, EAVE], [C + 6, TOP], [N, TOP]])); built[8].setAttribute('d', line([[N, TOP], [E - 14, TOP], [E, EAVE], [N, EAVE]]));
    built[9].setAttribute('d', all(left)); built[10].setAttribute('d', all(right)); built[11].setAttribute('d', all(middle) + line(gate));
    // what each container becomes: a sheet with four corners, or small parts
    var KIT = [
      { to: box(A + 16, EAVE, B, G), is: 0, open: 1 }, { to: box(B, EAVE, C, G), is: 1, open: 1 }, { to: box(C, EAVE, E - 16, G), is: 2, open: 1 },
      { to: [[A, EAVE], [A + 14, TOP], [M, TOP], [M, EAVE]], is: 5 }, { to: [[B - 2, EAVE], [B - 2, G - 104], [C + 2, G - 104], [C + 2, EAVE]], is: 3 }, { to: [[N, EAVE], [N, TOP], [E - 14, TOP], [E, EAVE]], is: 8 },
      { to: [[M, EAVE], [M, TOP], [B - 6, TOP], [B, EAVE]], is: 6 }, { to: [[B - 3, G - 104], [B + 4, G - 132], [C - 4, G - 132], [C + 3, G - 104]], is: 4 }, { to: [[C, EAVE], [C + 6, TOP], [N, TOP], [N, EAVE]], is: 7 },
      { bits: left, is: 9 }, { bits: middle, gate: gate, is: 11 }, { bits: right, is: 10 }];
    KIT.forEach(function (k, n) { k.x = 600 - 151 + 101 * (n % 3); k.y = G - 21.5 * (4 - Math.floor(n / 3)); k.from = box(k.x, k.y, k.x + 98, k.y + 20.5); k.at = .05 + .058 * n; });
    for (i = KIT.length - 1; i >= 0; i--) { KIT[i].side = S.add('w paper'); KIT[i].ribs = S.add('t'); KIT[i].part = S.add('w'); }        // the top row lies on top
    [[112, 14], [124, 13], [213, 14], [564, 14], [577, 13], [618, 14], [653, 14], [986, 14], [1064, 14]].forEach(function (p) { S.person(p[0], G, p[1]); });
    S.add('g').setAttribute('d', 'M-400 ' + G + 'H1600');
    function draw(v) {
      var T = v / 100, d = '', done = [];
      [[A + 8, E - 8, G - 20, 0], [A + 8, E - 8, G - 28, .05], [A, E, EAVE, .16]].forEach(function (s) { var k = soft(T, s[3], s[3] + .2); if (k) d += line([[600 - (600 - s[0]) * k, s[2]], [600 + (s[1] - 600) * k, s[2]]]); });
      slabs.setAttribute('d', d);
      KIT.forEach(function (c, n) {
        var k = soft(T, c.at, c.at + .27), up = 58 * Math.sin(PI * k), land = soft(k, .93, 1), away = 1 - land;
        done[c.is] = land;
        if (c.to) {
          var p = c.from.map(function (f, j) { return [mix(f[0], c.to[j][0], k), mix(f[1], c.to[j][1], k) - up]; }), on = function (a, b, w) { return [mix(p[a][0], p[b][0], w), mix(p[a][1], p[b][1], w)]; }, inset = .2 * (1 - k);
          c.side.setAttribute('d', line(p, 'Z')); c.side.style.fillOpacity = c.open ? 1 - k : 1; c.side.style.opacity = c.open ? Math.min(away, 1.15 - k) : away;
          d = ''; for (var r = 0; r <= 12; r++) { var w = mix((r + 1) / 14, r / 12, k), lo = on(0, 3, w), hi = on(1, 2, w); d += line([[mix(lo[0], hi[0], inset), mix(lo[1], hi[1], inset)], [mix(hi[0], lo[0], inset), mix(hi[1], lo[1], inset)]]); }
          c.ribs.setAttribute('d', d); c.ribs.style.opacity = .55 * away * (c.open ? 1 : 1 - .75 * k);
        } else {
          c.side.setAttribute('d', line(c.from, 'Z')); c.side.style.opacity = 1 - soft(k, .1, .6);
          d = ''; for (r = 0; r < 13; r++) d += line([[c.x + 7 * (r + 1), c.y + 4], [c.x + 7 * (r + 1), c.y + 16.5]]);
          c.ribs.setAttribute('d', d); c.ribs.style.opacity = .55 * (1 - soft(k, .1, .6));
          d = ''; c.bits.forEach(function (b, j) { var m = soft(T, c.at + .004 * j, c.at + .2 + .0038 * j), g = c.bits.length > 6 ? 9 : c.bits.length; d += tri(mix(c.x + 98 * (j % g + .5) / g, b[0], m), mix(c.y + (c.bits.length > 6 && j < 9 ? 8 : 17), b[1], m) - 58 * Math.sin(PI * m), mix(3, 11, m)); });
          if (c.gate) d += line(c.gate.map(function (g, j) { return [mix(c.x + 14 + 17 * j, g[0], k), mix(c.y + (j % 2 ? 5 : 17), g[1], k) - .5 * up]; }));
          c.part.setAttribute('d', d); c.part.style.opacity = away * soft(k, .02, .15);
        }
      });
      built.forEach(function (b, n) { b.style.opacity = (n < 3 ? .55 : 1) * done[n]; });
    }
    S.play(8, draw);
  };

  // The polyclinic in section, 15 units a metre: pylons of 8 m, beams 3 m high
  // that meet over the shelter, two storeys and the place for a third.
  DRAW.bridge = function (svg) {
    var S = sheet(svg), G = 330, K = 1.25, X = function (x) { return 600 + (x - 380) * K; }, Y = function (up) { return G - up * K; };
    var ground = S.add('g'), shelter = S.add('l'), inside = S.add('t'), slab = S.add('l'), feet = S.add('t'), pylons = S.add('l paper'), beams = S.add('f'), storeys = [1, 2].map(function () { return [S.add('t'), S.add('l')]; }), next = S.add('t');
    ground.setAttribute('d', 'M-400 ' + G + 'H' + X(248) + 'M' + X(512) + ' ' + G + 'H1600');
    shelter.setAttribute('d', 'M' + X(248) + ' ' + Y(-32) + 'V' + Y(2) + 'Q600 ' + Y(26) + ' ' + X(512) + ' ' + Y(2) + 'V' + Y(-32) + 'Z');
    inside.setAttribute('d', 'M' + X(256) + ' ' + Y(-25) + 'V' + Y(-4) + 'Q600 ' + Y(18) + ' ' + X(504) + ' ' + Y(-4) + 'V' + Y(-25) + 'Z');
    next.setAttribute('stroke-dasharray', '6 6'); next.setAttribute('d', line([[X(170), Y(180)], [X(170), Y(222)], [X(590), Y(222)], [X(590), Y(180)]]));
    [[96, 21], [110, 20], [664, 21]].forEach(function (p) { S.person(X(p[0]), G, p[1] * K); });
    var folk = [];
    [238, 250, 330, 402, 414, 500].forEach(function (x) { folk.push([x, 18]); });
    [0, 1].forEach(function (f) { [192, 256, 310, 372, 436, 478, 552].forEach(function (x) { folk.push([x + 8 * f, 96 + 42 * f]); }); });
    folk = folk.map(function (p, n) { return [S.person(X(p[0]), Y(p[1]), 21 * K), .70 + .012 * n]; });
    function draw(v) {
      var T = v / 100, down = soft(T, .02, .12), rise = 60 * soft(T, .08, .28), arm = 196 * soft(T, .26, .56), floor = soft(T, .30, .5), d = '';
      feet.setAttribute('d', [184, 560].map(function (x) { return down ? line([[X(x), G], [X(x), Y(-36 * down)], [X(x + 16), Y(-36 * down)], [X(x + 16), G]]) : ''; }).join(''));
      pylons.setAttribute('d', rise ? [184, 560].map(function (x) { return line([[X(x), G], [X(x), Y(rise)], [X(x + 16), Y(rise)], [X(x + 16), G]]); }).join('') : '');
      beams.setAttribute('d', arm ? [[184, 184 + arm], [575.6 - arm, 576]].map(function (s) { return line([[X(s[0]), Y(60)], [X(s[0]), Y(96)], [X(s[1]), Y(96)], [X(s[1]), Y(60)]], 'Z'); }).join('') : '');
      slab.setAttribute('d', floor ? line([[X(200), Y(18)], [X(200 + 180 * floor), Y(18)]]) + line([[X(560 - 180 * floor), Y(18)], [X(560), Y(18)]]) : '');
      storeys.forEach(function (s, k) {
        var up = 42 * soft(T, .54 + .11 * k, .68 + .11 * k), lo = 96 + 42 * k; d = '';
        for (var n = 1; n < 7; n++) d += line([[X(170 + 60 * n), Y(lo)], [X(170 + 60 * n), Y(lo + up)]]);
        s[0].setAttribute('d', up ? d : ''); s[1].setAttribute('d', up ? line([[X(170), Y(lo)], [X(170), Y(lo + up)], [X(590), Y(lo + up)], [X(590), Y(lo)]], 'Z') : '');
      });
      next.style.opacity = .55 * soft(T, .9, 1);
      folk.forEach(function (p) { var k = soft(T, p[1], p[1] + .06); p[0].style.opacity = k; p[0].style.transform = 'translateY(' + (10 * (1 - k)).toFixed(1) + 'px)'; });
    }
    S.play(7, draw);
  };

  // The feast: people cross the courtyard, climb the outer stairs and spread
  // over the roofs. The top one is reached through a door on the middle one.
  // On the ziggurat next to it one priest goes up.
  DRAW.roofs = function (svg) {
    var S = sheet(svg), G = 330, MID = 206, LOW = 254, first = svg.closest('.schemes').querySelector('svg:not([data-moves]) .p');
    var folk = Array.prototype.map.call(svg.querySelectorAll('.p'), function (el, n) {
      var c = el.querySelector('circle'), x = +c.getAttribute('cx'), h = c.getAttribute('r') / .082, y = +c.getAttribute('cy') + .915 * h, lane = 9 * (n % 3 - 1), way = [[x, y]], door = -1;
      [132, MID, LOW, G].forEach(function (f) { if (Math.abs(y - f) < 3) y = f; });
      if (y < G - 1) {
        var stair = y < LOW - 4 && x < 520 ? 362 : x > 500 && x < 605 ? 552 : x >= 605 ? 658 : 362, flat = [132, MID, LOW].indexOf(y) >= 0;
        way = flat ? [[750, G], [stair + lane, G], [stair + lane, y === LOW ? LOW : MID]] : [[750, G], [x, G]];
        if (y === 132) { way.push([322, MID], [clamp(x, 150, 312), 150]); door = 4; }
        way.push([x, y]);
      }
      for (var len = [0], i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
      el.style.transition = 'none';
      return { el: el, x: x, y: y, way: way, len: len, door: door, all: len[len.length - 1], far: y === 132 ? 0 : y === MID ? 1 : y === LOW ? 2 : 3 };
    });
    // those who go furthest come first; families stay together
    var most = 0, queue = folk.filter(function (f) { most = Math.max(most, f.all); return f.all; }).sort(function (a, b) { return a.far - b.far || a.x - b.x; });
    queue.forEach(function (f, n) { var m = (n * 7) % queue.length; f.at = .54 * (.6 * n + .4 * m) / queue.length; });
    if (first) first.style.transition = 'none';
    function draw(v) {
      var T = v / 100;
      folk.forEach(function (f) {
        if (!f.all) return;
        var s = clamp((T - f.at) / .44 * most, 0, f.all), i = 1; while (i < f.way.length - 1 && s > f.len[i]) i++;
        var k = (s - f.len[i - 1]) / (f.len[i] - f.len[i - 1] || 1), x = mix(f.way[i - 1][0], f.way[i][0], k), y = mix(f.way[i - 1][1], f.way[i][1], k), hid = f.door === i ;
        f.el.style.transform = 'translate(' + (x - f.x).toFixed(1) + 'px,' + (y - f.y - (s < f.all ? 1.6 * Math.abs(Math.sin(s / 7)) : 0)).toFixed(1) + 'px)';
        f.el.style.opacity = hid ? 0 : f.door > 0 && i > f.door ? soft(k, 0, .6) : soft(s, 0, 16);
      });
      if (first) first.style.transform = 'translateY(' + (158 - 202 * T - (T < 1 ? 1.4 * Math.abs(Math.sin(T * 40)) : 0)).toFixed(1) + 'px)';
    }
    S.play(12, draw);
  };

  document.querySelectorAll('svg[data-moves]').forEach(function (svg) { DRAW[svg.dataset.moves](svg); });
})();
