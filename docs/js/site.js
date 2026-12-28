// kurdiani.ge — buildings that start as drawings, plus menu, filter, lightbox
(function () {
  'use strict';

  var T = window.__i18n || {
    lightbox: 'Image viewer', prev: 'Previous image',
    next: 'Next image', close: 'Close'
  };
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var ramp = function (x, a, b) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // ===== the press ==========================================================
  // One shader turns a drawing into its photograph. `line` lays the ink down,
  // `build` washes colour in from the ground up and then resolves it into the
  // photo; height and tone say what gets built when. The paper is never blank:
  // a fifth of every line is there from the start, like pencil under the ink.
  var VS = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FS = [
    '#version 300 es', 'precision highp float;',
    'in vec2 v;out vec4 c;uniform sampler2D P,L;uniform vec4 m;uniform vec2 t;uniform float asp,pen;',
    'const vec3 paper=vec3(.937,.941,.929),ink=vec3(.141,.153,.173);',
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'void main(){',
    ' vec2 u=v*m.xy+m.zw;vec3 photo=texture(P,u).rgb;',
    ' if(t.y>=1.){c=vec4(photo,1.);return;}',
    ' vec2 q=u*vec2(asp,1.);float g=n(q*7.)*.55+n(q*19.)*.3+n(q*47.)*.15;',
    ' vec3 soft=textureLod(P,u,4.5).rgb;',
    ' float o=.70*(1.-u.y)+.30*dot(textureLod(P,u,5.5).rgb,vec3(.33));',
    ' o=clamp(o*.90+(g-.5)*.16+.05,0.,1.);',
    ' float b=t.y*1.42,w=smoothstep(o,o+.12,b),s=smoothstep(o+.20,o+.42,b);',
    ' float r=.55*u.x+.25*(1.-u.y)+.2*g,l=(1.-texture(L,u).r)*max(.2,smoothstep(r,r+.22,t.x*1.22));l=min(1.,l*mix(1.,pen,smoothstep(.05,.28,l)));',
    // watercolour: thin pigment, pooled where the front has just passed
    ' vec3 wash=mix(paper,soft,.62)*(1.-.10*g);wash=mix(wash,wash*soft*1.1,.35*w*(1.-w)*4.);',
    ' vec3 k=mix(paper,wash,w);k=mix(k,ink,l*(1.-.35*s));',
    ' c=vec4(mix(k,photo,s),1.);}'
  ].join('\n');

  function Press(canvas) {
    var gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw Error('no webgl2');
    var pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
      var sh = gl.createShader(s[0]);
      gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr, sh);
    });
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var at = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['P', 'L', 'm', 't', 'asp', 'pen'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    ['P', 'L'].forEach(function (n, i) { gl.uniform1i(U[n], i); });
    this.gl = gl; this.U = U; this.canvas = canvas; this.lost = false;
    var self = this;
    canvas.addEventListener('webglcontextlost', function () { self.lost = true; if (self.onlost) self.onlost(); });
  }
  Press.prototype.texture = function (src, grey) {
    var gl = this.gl, tx = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
    if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tx;
  };
  // tex: {P,L}; box [w,h] in device pixels; fit: photo aspect and focus point
  Press.prototype.draw = function (tex, box, fit, line, build) {
    var gl = this.gl, U = this.U, a = box[0] / box[1], r = fit.ar, sx = 1, sy = 1;
    if (a > r) sy = r / a; else sx = a / r;
    gl.viewport(0, this.canvas.height - box[1], box[0], box[1]);
    ['P', 'L'].forEach(function (n, i) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n] || tex.L);
    });
    gl.uniform4f(U.m, sx, sy, (1 - sx) * fit.x, (1 - sy) * fit.y);
    gl.uniform2f(U.t, line, build);
    gl.uniform1f(U.asp, r); gl.uniform1f(U.pen, fit.pen || 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  function picture(url) {
    return new Promise(function (ok, no) {
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = url;
    }).then(function (im) { return im.decode ? im.decode().then(function () { return im; }, function () { return im; }) : im; });
  }
  function settled(img) {   // an <img> that is really there, whatever its loading attribute
    img.loading = 'eager';
    var p = img.complete && img.naturalWidth ? Promise.resolve()
      : new Promise(function (ok, no) { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', no, { once: true }); });
    return p.then(function () { return img.decode ? img.decode().catch(function () {}) : 0; }).then(function () { return img; });
  }
  function fitOf(img, like) {   // framing from the <img>, proportions from the drawing
    var p = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
    return { ar: like.naturalWidth / like.naturalHeight, x: (isNaN(p[0]) ? 50 : p[0]) / 100, y: (isNaN(p[1]) ? 50 : p[1]) / 100 };
  }

  // ===== one clock ==========================================================
  var live = new Set(), ticking = false, last = 0;
  function wake() { if (!ticking && live.size) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    live.forEach(function (f) { if (f(dt) === false) live.delete(f); });
    ticking = false; if (live.size) { ticking = true; requestAnimationFrame(tick); }
  }

  // ===== plates: a project's drawing, then the project ======================
  // On the projects page a row of sheets still being drawn looks like a row of
  // broken cards. There the drawing is finished at once, and only the building waits.
  var plates = [], DRAWN = .36;
  function startPlates() {
    var els = $$('.plate[data-ink]');
    if (!els.length) return;
    var press;
    try { press = new Press(document.createElement('canvas')); } catch (e) { root.classList.remove('draws'); return; }

    function Plate(el) {
      this.el = el; this.img = $('img', el); this.mode = el.dataset.rise || 'view';
      this.p = this.rest = this.mode === 'view' ? DRAWN : 0; this.goal = 0; this.speed = 0; this.near = false; this.tex = null; this.cv = null;
    }
    Plate.prototype.load = function () {
      var me = this;
      if (me.loading) return me.loading;
      // the drawing is the light file and goes first; the photo joins when it lands
      var photo = settled(me.img); photo.catch(function () {});
      return me.loading = picture(me.el.dataset.ink).then(function (im) {
        if (press.lost) throw Error('lost');
        var tex = me.tex = { L: press.texture(im, true) };
        me.fit = fitOf(me.img, im);
        photo.then(function (ph) {
          if (me.tex !== tex) return;
          tex.P = press.texture(ph); if (me.run) live.add(me.run); wake();
        }, function () { me.fail(); });
        var cv = me.cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
        me.ctx = cv.getContext('2d', { alpha: false }); me.size(); me.paint();
        me.img.closest('picture').after(cv); me.el.classList.add('inked');
      });
    };
    Plate.prototype.size = function () {
      var b = this.el.getBoundingClientRect(); if (!b.width) b = { width: 2, height: 2 };
      this.fit.pen = clamp(2 - b.width / 900, 1, 1.7);   // small sheets need a firmer pen
      var k = Math.min(devicePixelRatio || 1, 2, 1800 / b.width);
      this.box = [Math.max(2, Math.round(b.width * k)), Math.max(2, Math.round(b.height * k))];
      this.cv.width = this.box[0]; this.cv.height = this.box[1];
      var g = press.canvas;
      if (g.width < this.box[0]) g.width = this.box[0];
      if (g.height < this.box[1]) g.height = this.box[1];
    };
    Plate.prototype.paint = function () {
      var p = this.p;
      press.draw(this.tex, this.box, this.fit, clamp(p / .42, 0, 1), clamp((p - .30) / .70, 0, 1));
      this.ctx.drawImage(press.canvas, 0, 0, this.box[0], this.box[1], 0, 0, this.box[0], this.box[1]);
    };
    // no colour before there is a photo to take it from
    Plate.prototype.reach = function () { return this.tex.P ? this.goal : Math.min(this.goal, Math.max(this.rest, .30)); };
    Plate.prototype.finish = function () {   // the photo itself takes over again
      this.el.classList.add('built'); this.el.classList.remove('inked');
      if (this.cv) this.cv.remove();
      if (this.tex) { if (this.tex.P) press.gl.deleteTexture(this.tex.P); press.gl.deleteTexture(this.tex.L); }
      this.cv = this.tex = this.loading = null; this.p = 1;
    };
    Plate.prototype.fail = function () { this.dead = true; this.finish(); };
    // timed: draw (goal DRAWN), build (goal 1), or back again
    Plate.prototype.to = function (goal, secs, delay) {
      var me = this;
      if (me.dead || (me.goal === goal && !me.tex && me.p === goal)) return;
      me.goal = goal; me.wait = delay || 0;
      me.el.classList.toggle('built', false);
      me.load().then(function () {
        me.speed = Math.abs(goal - me.p) / secs;
        me.run = me.run || function (dt) {
          if (!me.tex) return false;
          if ((me.wait -= dt) > 0) return;
          var goal = me.reach(), d = goal - me.p, s = me.speed * dt;
          me.p = Math.abs(d) <= s ? goal : me.p + Math.sign(d) * s;
          if (me.p >= 1) { me.finish(); return false; }
          me.paint();
          if (me.p === goal) return false;   // done, or waiting for the photo
        };
        live.add(me.run); wake();
      }, function () { me.fail(); });
    };
    // scrubbed: the page's own scroll builds it, and it stays built
    Plate.prototype.scrub = function () {
      var me = this;
      me.load().then(function () {
        live.add(function (dt) {
          if (!me.tex) return false;
          var b = me.el.getBoundingClientRect(), vh = innerHeight;
          var t = clamp((vh * .94 - b.top) / Math.min(vh * .78, b.height * .55 + vh * .30), 0, 1);
          me.goal = Math.max(me.goal, t);
          var was = me.p; me.p += (me.reach() - me.p) * (1 - Math.exp(-dt * 7));
          if (me.goal >= 1 && me.p > .985) { me.finish(); return false; }
          if (Math.abs(me.p - was) > .0004) me.paint();
          if (!me.near && me.goal < 1) { me.idle = true; return false; }
        }); wake();
      }, function () { me.fail(); });
    };

    plates = els.map(function (el) { return new Plate(el); });
    var of = new Map(plates.map(function (p) { return [p.el, p]; }));
    // fetch a screen ahead, act when really in sight
    var ahead = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var p = of.get(e.target); p.near = e.isIntersecting;
        if (!p.near || p.dead || p.el.classList.contains('built')) return;
        if (p.mode === 'scroll') { if (!p.begun || p.idle) { p.begun = true; p.idle = false; p.scrub(); } }
        else p.load().catch(function () { p.fail(); });
      });
    }, { rootMargin: '70% 0px' });
    var row = 0, rowT = 0;
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var p = of.get(e.target); seen.unobserve(p.el);
        if (performance.now() - rowT > 260 || row > 8) row = 0;
        rowT = performance.now();
        p.to(1, p.mode === 'load' ? 3.2 : 1.6, row++ * .11);
      });
    }, { threshold: .22 });
    plates.forEach(function (p) {
      ahead.observe(p.el);
      if (p.mode === 'view' || p.mode === 'load') seen.observe(p.el);
      if (p.mode === 'hover') {   // the next project waits as a drawing
        var host = p.el.closest('a') || p.el, fine = matchMedia('(hover: hover)').matches;
        new IntersectionObserver(function (es, io) {
          if (es[0].isIntersecting) { io.disconnect(); p.to(fine ? DRAWN : 1, fine ? 1.2 : 2.6); }
        }, { threshold: .3 }).observe(p.el);
        if (fine) {
          host.addEventListener('pointerenter', function () { p.to(1, 1.3); });
          host.addEventListener('pointerleave', function () { p.to(DRAWN, 1.1); });
          host.addEventListener('focus', function () { p.to(1, 1.3); });
        }
      }
    });
    press.onlost = function () { plates.forEach(function (p) { if (!p.el.classList.contains('built')) p.fail(); }); };
    // a plate can load while the filter hides it, so watch the box, not the window
    var boxes = new ResizeObserver(function (es) {
      es.forEach(function (e) { var p = of.get(e.target); if (p.tex && e.contentRect.width) { p.size(); p.paint(); } });
    });
    els.forEach(function (el) { boxes.observe(el); });
  }
  function press1(group, b) {
    $$('button', group).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
  }

  // ===== the opening scene ==================================================
  // The plan of a resort draws itself (the picture does that alone), the camera
  // flies from it into the place, the photograph takes over from the last frame,
  // then the evening comes. All of it by itself and on one screen: nothing holds
  // the scroll. The button skips it and fills on the way, afterwards it leads on.
  // Whoever has seen it, skipped it or scrolled past it finds the photograph for
  // the rest of the visit, and a button that shows the opening again. There are two
  // films, a and b, and they take turns from visit to visit; the button shows the
  // other one after a film that was seen to its end. The script in the head
  // (choose_reel() in build.py) decides what comes first: a, b or the photograph.
  function startScene() {
    var sc = $('.scene'); if (!sc) return;
    var film = $('video', sc), bar = $('.scene-times', sc), onward = $('.onward', sc), emblem = $('.logo'), dusk = $('.scene-dusk', sc), names = $$('.scene-names a', sc);
    var tall = matchMedia('(max-aspect-ratio: 4/5), (max-width: 559px) and (max-aspect-ratio: 1/1)'), films = JSON.parse(sc.dataset.films);
    var PLAN = 2.4, shown = null, inked = 0, waited = 0, ready = false, evening = 0, again = 0, whole = false;
    var reel = root.dataset.reel || (had() === 'a' ? 'b' : 'a');
    function had() { try { return localStorage.getItem('opening'); } catch (e) { return null; } }

    // the project in sight has its name in the corner, and the name leads to it
    function name(t) {
      var on = null; names.forEach(function (n) { if (t >= +n.dataset[reel]) on = n; });   // undefined: not in this film
      if (on === shown) return; shown = on;
      names.forEach(function (n) { n.classList.toggle('on', n === on); });
    }
    function light(time) {
      clearTimeout(evening); press1(bar, $('[data-time=' + time + ']', bar)); sc.dataset.want = time;
      // bone words only once the evening is really there
      if (time === 'day') sc.dataset.time = time;
      else night().then(function () { if (sc.dataset.want === time) sc.dataset.time = time; }, function () {});
    }
    function night() {
      $$('[data-srcset]', dusk).forEach(function (e) { e.srcset = e.dataset.srcset; e.removeAttribute('data-srcset'); });
      return settled($('img', dusk));
    }
    function fetchFilm() {
      var kind = tall.matches ? 'tall' : 'wide', big = kind === 'tall' ? innerWidth > 500 : innerWidth * Math.min(2, devicePixelRatio || 1) > 1400;
      var src = films[reel][kind][big ? 1 : 0]; if (film.getAttribute('src') === src) return;
      ready = false; film.src = src; film.load();
    }
    film.addEventListener('canplaythrough', function () { ready = true; });

    function start() {
      clearTimeout(evening); light('day'); name(0); inked = waited = 0;
      sc.dataset.at = 'plan'; sc.classList.remove('clear');
      film.pause(); fetchFilm(); if (film.readyState) film.currentTime = 0;
      live.add(frame); wake();
    }
    function finish(quiet) {
      if (sc.dataset.at === 'end') return;
      sc.dataset.at = 'end'; film.pause(); name(1e9); emblem.style.setProperty('--built', 1);
      try { sessionStorage.setItem('opening', '1'); } catch (e) {}
      if (!quiet) night().then(function () { evening = setTimeout(function () { light('evening'); }, 2200); }, function () {});
    }
    function fly() {
      sc.dataset.at = 'film'; whole = false;
      try { localStorage.setItem('opening', reel); } catch (e) {}
      film.play().then(null, function () { if (sc.dataset.at === 'film') finish(); });   // a phone in low power mode does not play
    }
    function frame(dt) {
      var at = sc.dataset.at; if (at === 'end') return false;
      if (at === 'plan') {
        inked = Math.min(PLAN, inked + dt);
        // a slow line: a moment more, then the photograph instead of a wait
        if (inked >= PLAN) { if (ready) fly(); else if ((waited += dt) > (again ? 6 : 1.6) || film.error) return finish(), false; }
      }
      var t = at === 'film' ? film.currentTime : 0, y = (inked + t) / (PLAN + films[reel].lasts);
      name(t);
      if (t > films[reel].clear) sc.classList.add('clear');   // the sky comes into sight: the paper behind the words can go
      onward.style.setProperty('--y', y.toFixed(4));
      emblem.style.setProperty('--built', ramp(y, .25, .8).toFixed(3));
    }
    film.addEventListener('ended', function () { whole = true; finish(); });
    film.addEventListener('error', function () { if (sc.dataset.at === 'film') finish(); });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && sc.dataset.at === 'film' && film.paused) film.play().catch(function () { finish(); });
    });
    // half out of sight it waits, scrolled past it is over
    new IntersectionObserver(function (es) {
      var r = es[es.length - 1].intersectionRatio, at = sc.dataset.at;
      if (r < .08) return finish(true);
      if (at === 'film') { if (r < .4) film.pause(); else if (film.paused) film.play().catch(function () { finish(); }); }
    }, { threshold: [0, .08, .4, .6] }).observe(sc);
    tall.addEventListener('change', function () { finish(true); });   // the phone is turned: the film has the other shape

    $('a', onward).addEventListener('click', function (e) {
      e.preventDefault();
      if (sc.dataset.at !== 'end') return finish();
      scrollTo({ top: $('#after-scene').getBoundingClientRect().top + scrollY, behavior: calm ? 'auto' : 'smooth' });
    });
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) light(b.dataset.time); });
    $('.scene-again', sc).addEventListener('click', function () {
      if (whole) reel = reel === 'a' ? 'b' : 'a';
      root.dataset.reel = reel;
      // another address, or the browser shows the plan as it was left: finished
      again++; $$('.scene-plan [data-' + reel + ']', sc).forEach(function (e) { e.srcset = e.dataset[reel] + '&r=' + again; });
      scrollTo({ top: 0, behavior: 'smooth' }); start();
    });

    if (sc.dataset.at === 'plan') {
      live.add(frame); wake();
      // the photograph is what stays, so it comes first, then the film
      settled($('.scene-photo img', sc)).then(fetchFilm, fetchFilm);
    }
  }

  if (root.classList.contains('draws') && calm) root.classList.remove('draws');
  startScene();
  if (root.classList.contains('draws')) startPlates();

  // ===== the people in a story's drawings climb up once they are in view ====
  $$('.schemes').forEach(function (el) {
    if (!root.classList.contains('draws')) return;
    new IntersectionObserver(function (es, io) {
      if (es[es.length - 1].isIntersecting) { io.disconnect(); el.classList.add('seen'); }
    }, { threshold: .35 }).observe(el);
  });

  // ===== how we work: the house on the sheet keeps up with the step one reads =
  var sheet = $('.sheet svg');
  if (sheet) {
    var way = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) sheet.dataset.step = 1 + $$('.way li').indexOf(e.target); });
    }, { rootMargin: '-46% 0px -53% 0px' });
    $$('.way li').forEach(function (el) { way.observe(el); });
  }

  // ===== project filter =====================================================
  var filter = $('[data-filter]');
  if (filter) {
    filter.hidden = false;
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; press1(filter, b);
      var k = b.dataset.cat;
      $$('.tile').forEach(function (t) { t.hidden = !!k && t.dataset.cat !== k; });
    });
  }

  // ===== the header steps aside while one reads down, and is back on the way up
  var nav = $('.site-nav'), from = scrollY;
  if (nav) addEventListener('scroll', function () {
    var y = Math.max(0, scrollY), sc = $('.scene');
    if (Math.abs(y - from) < 6) return;
    // over the opening it stays for the first third, then it is gone well before the first words
    nav.classList.toggle('off', y > from && y > (sc ? sc.offsetHeight / 3 : 60)); from = y;
  }, { passive: true });

  // ===== menu ===============================================================
  var burger = $('.menu-open'), menu = $('#menu');
  if (burger && menu) {
    var openMenu = function () { menu.showModal(); burger.setAttribute('aria-expanded', 'true'); };
    burger.addEventListener('click', openMenu);
    $('.menu-close', menu).addEventListener('click', function () { menu.close(); });
    menu.addEventListener('close', function () { burger.setAttribute('aria-expanded', 'false'); burger.focus(); });
  }

  // ===== two pictures of one view, with an edge to pull ======================
  $$('.both').forEach(function (box) {
    var knob = $('input', box), held = false, from = null;
    function cut(v) {
      v = Math.min(100, Math.max(0, v)); knob.value = v; box.style.setProperty('--cut', v + '%');
      box.classList.toggle('far-left', v < 22); box.classList.toggle('far-right', v > 78);
    }
    function pull(e) { var r = box.getBoundingClientRect(); cut((e.clientX - r.left) / r.width * 100); }
    knob.addEventListener('input', function () { cut(+knob.value); });
    box.addEventListener('pointerdown', function (e) { if (e.button) return; held = true; from = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); if (!from) pull(e); });
    box.addEventListener('pointermove', function (e) {
      if (!held) return;
      if (from) {                                      // a finger may only be scrolling past
        var dx = Math.abs(e.clientX - from[0]);
        if (dx < 6 || dx < Math.abs(e.clientY - from[1])) return;
        from = null;
      }
      pull(e);
    });
    ['pointerup', 'pointercancel'].forEach(function (k) { box.addEventListener(k, function (e) { if (held && k === 'pointerup') pull(e); held = false; }); });
  });

  // ===== lightbox ===========================================================
  // the film of a story ends on a photograph the page already shows: it counts once
  var shown = $$('[data-lightbox]'), slides = [], place = {};
  if (!shown.length) return;
  shown.forEach(function (el) { var u = el.getAttribute('data-lightbox'); if (!(u in place)) place[u] = slides.push(el) - 1; });
  var lb = document.createElement('div');
  lb.className = 'lightbox'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', T.lightbox);
  lb.innerHTML = '<img alt=""><p class="lb-count" aria-live="polite"></p><div class="pill lb-bar">' +
    '<button type="button" class="lb-prev" aria-label="' + T.prev + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7"/></svg></button>' +
    '<button type="button" class="lb-next" aria-label="' + T.next + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg></button>' +
    '<button type="button" class="lb-close" aria-label="' + T.close + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
  document.body.appendChild(lb);
  var lbImg = $('img', lb), count = $('.lb-count', lb), btns = $$('button', lb), idx = -1, lastFocus = null;
  function show(i) {
    idx = (i + slides.length) % slides.length;
    lbImg.src = slides[idx].getAttribute('data-lightbox');
    lbImg.alt = slides[idx].getAttribute('alt') || '';
    count.textContent = (idx + 1) + ' / ' + slides.length;
  }
  function open(i) {
    lastFocus = document.activeElement; show(i); lb.hidden = false;
    root.classList.add('locked'); btns[2].focus();
  }
  function hide() {
    lb.hidden = true; root.classList.remove('locked'); idx = -1;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  shown.forEach(function (el) {
    var i = place[el.getAttribute('data-lightbox')];
    el.addEventListener('click', function () { open(i); });
    // the triggers are <img role="button" tabindex="0">, so they need the
    // keyboard activation a real button would give for free
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
    });
  });
  btns[0].addEventListener('click', function () { show(idx - 1); });
  btns[1].addEventListener('click', function () { show(idx + 1); });
  btns[2].addEventListener('click', hide);
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbImg) hide(); });
  document.addEventListener('keydown', function (e) {
    if (idx < 0) return;
    if (e.key === 'Escape') hide();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'Tab') {   // keep Tab inside the dialog while it is open
      e.preventDefault();
      btns[(btns.indexOf(document.activeElement) + (e.shiftKey ? 2 : 1)) % 3].focus();
    }
  });
  var tx = null, ty = null;
  lb.addEventListener('touchstart', function (e) {
    if (e.changedTouches.length !== 1) return;
    tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx === null || idx < 0) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    tx = ty = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
    show(dx < 0 ? idx + 1 : idx - 1);
  }, { passive: true });
})();
