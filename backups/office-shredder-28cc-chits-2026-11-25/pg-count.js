/* Shredder scene for "Why professionals trust Pilot" (Office products page, 2026-11-24). Styles: assets/css/pg-count.css.
   (File names say "count" from the first idea, a note counter; the scene is now Pilot's own 28 CC cross-cut shredder.)
   Markup: section[data-pg-count] > .pg-count__pin > .pg-count__canvas holding the title, an <ol class="pg-count__points"> (the four
   points, the single source of the words), and the button. The script adds the real product photo (assets/img/pilot-28-cc.png, a
   transparent cut-out), a blank A4 sheet standing in its feed slot, and four paper chits. As you scroll through the pinned section
   the sheet is fed into the slot; while it moves the shredder hums (a small shake, the screen lights up) and sprays small blank
   chits; at each quarter of the sheet one big chit comes out of the recessed flap on the front (not the slot) carrying the next point and settles in a list; then the button.
   ONE smoothed scroll value drives the sheet and the four chits (so it plays backwards too); the small chits are time-based
   and only fly while the sheet is moving. Design canvas: 1100 x 985 (desktop) or 430 x 900 (phones), scaled to the screen.
   Reduced motion: the finished scene, no pinning.
   (A later 22 CC version with a face is kept in backups/office-shredder-22cc-2026-11-24/.) */
(function () {
  'use strict';
  var sec = document.querySelector('[data-pg-count]');
  if (!sec) return;
  var pin = sec.querySelector('.pg-count__pin'), cvs = sec.querySelector('.pg-count__canvas'), cta = sec.querySelector('.pg-count__cta');
  var texts = [].map.call(sec.querySelectorAll('.pg-count__points li'), function (li) { return li.textContent.replace(/\s+/g, ' ').trim(); }).slice(0, 4);
  if (!pin || !cvs || !cta || !texts.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript || document.querySelector('script[src*="pg-count.js"]');
  var IMG = ((me && me.src) || '').replace(/js\/pg-count\.js.*$/, '') + 'img/pilot-28-cc.png';

  var N = texts.length, T0 = 0.04, FEED = 0.8, TAIL = 4.4;          // the sheet goes in between 4% and 84% of the scroll
  var TILT = [-0.6, 0.5, -0.4, 0.4], SPIN = [-22, 18, -16, 22];      // the cards end almost straight, all lined up

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  /* ---- the photo, measured in its own 1000 x 1000 pixels: body x 324-676 / y 218-780, feed opening x 400-572 at y 238,
     blue screen 530-577 / 255-278 ---- */
  var SLOT_X = 486, SLOT_Y = 238;
  var OUT = [631, 342];                                              // the recessed output flap on the front (x 606-655, y 322-362): the chits come out of here
  var mach = document.createElement('div'); mach.className = 'pg-count__mach';
  mach.innerHTML = '<img src="' + IMG + '" alt="" decoding="async" draggable="false">' +
    '<svg viewBox="0 0 1000 1000" aria-hidden="true"><polygon class="pgc-lcd" points="530,256.7 575,255 576.7,276.7 530.7,278.3" fill="#9fb2ff" opacity="0"/></svg>';
  var lcd = mach.querySelector('.pgc-lcd');
  cvs.appendChild(mach);
  var paper = document.createElement('div'); paper.className = 'pg-count__paper'; paper.setAttribute('aria-hidden', 'true');
  cvs.appendChild(paper);
  var chits = texts.map(function (t, i) {
    var c = document.createElement('div'); c.className = 'pg-count__chit'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<div class="pc"><b>0' + (i + 1) + '</b><span></span></div>';
    c.querySelector('span').textContent = t;
    cvs.appendChild(c); return c;
  });
  var bits = [];                                                     // small blank chits, re-used
  for (var b = 0; b < 36; b++) { var e = document.createElement('i'); e.className = 'pg-count__bit'; cvs.appendChild(e); bits.push({ el: e, live: false }); }

  /* ---- the design canvas ---- */
  var G = null, S = 1, mobile = false;
  function geo(m) {
    var g = m
      ? { W: 430, H: 900, k: 0.6, mcx: 215, my: 80, cx: 215, cw: 380, ch: 54, gap: 12, cy0: 600, titleY: 6, ctaH: 62, inset: 74 }
      : { W: 1100, H: 985, k: 1.2, mcx: 255, my: 36, cx: 805, cw: 500, ch: 74, gap: 22, cy0: 439, titleY: 0, ctaH: 76, inset: 84 };
    g.X = function (sx) { return g.mcx + (sx - 500) * g.k; };
    g.Y = function (sy) { return g.my + sy * g.k; };
    g.sx = g.X(SLOT_X); g.sy = g.Y(SLOT_Y); g.floor = g.Y(780); g.ox = g.X(OUT[0]); g.oy = g.Y(OUT[1]);
    g.pw = 150 * g.k; g.ph = 212 * g.k; g.top0 = g.sy - g.ph + 8 * g.k;   // the sheet stands in the slot, its foot just inside
    g.cyt = []; for (var i = 0; i < N; i++) g.cyt.push(g.cy0 + i * (g.ch + g.gap));
    g.ctaY = g.cyt[N - 1] + g.ch / 2 + (m ? 48 : 66);
    return g;
  }
  function layout() {
    var pw = pin.clientWidth, ph = pin.clientHeight;
    mobile = pw < 760; G = geo(mobile);
    cvs.style.width = G.W + 'px'; cvs.style.height = G.H + 'px';
    var inset = G.inset, avail = ph - inset - 14;
    if (reduce) { S = Math.min((pw - 16) / G.W, 1.1); inset = inset * 0.4; pin.style.height = Math.round(inset + G.H * S + 24) + 'px'; avail = G.H * S; }
    else { S = Math.max(0.2, Math.min((pw - 16) / G.W, avail / G.H)); sec.style.height = Math.round(ph * TAIL) + 'px'; }
    var x = (pw - G.W * S) / 2, y = inset + Math.max(0, (avail - G.H * S) / 2);
    cvs.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + S.toFixed(4) + ')';
    var size = 1000 * G.k;
    mach.style.left = (G.mcx - 500 * G.k) + 'px'; mach.style.top = G.my + 'px'; mach.style.width = mach.style.height = size + 'px';
    paper.style.width = G.pw + 'px'; paper.style.height = G.ph + 'px';
    chits.forEach(function (c) {
      c.style.width = G.cw + 'px'; c.style.height = G.ch + 'px';
      var sp = c.querySelector('span'), fs = mobile ? 17 : 27; sp.style.fontSize = fs + 'px';
      while (sp.scrollWidth > sp.clientWidth + 1 && fs > 11) { fs -= 0.5; sp.style.fontSize = fs + 'px'; }
    });
    bits.forEach(function (o) { o.el.style.width = (mobile ? 5 : 8) + 'px'; o.el.style.height = (mobile ? 12 : 20) + 'px'; });
    cta.style.left = G.cx + 'px'; cta.style.top = (G.ctaY - G.ctaH / 2) + 'px';
    var tt = cvs.querySelector('.pg-count__title'); tt.style.top = G.titleY + 'px'; tt.style.fontSize = mobile ? '32px' : '52px';
  }

  /* ---- one frame: p = smoothed progress, run = how hard the shredder is working (0..1) ---- */
  var lastLcd = '';
  function render(p, run, now) {
    var s = clamp((p - T0) / FEED, 0, 1);
    // the sheet: slides down into the slot; the part below the slot line is inside the machine
    var top = G.top0 + s * (G.ph + 6), hid = clamp(top + G.ph - G.sy, 0, G.ph);
    var jx = Math.sin(now / 21) * run * 0.9, jy = Math.cos(now / 17) * run * 0.6;
    paper.style.transform = 'translate(' + (G.sx - G.pw / 2 + jx).toFixed(1) + 'px,' + (top + jy).toFixed(1) + 'px)';
    paper.style.clipPath = 'inset(-20px -20px ' + hid.toFixed(1) + 'px -20px)';
    paper.style.opacity = hid >= G.ph - 0.5 ? '0' : '1';
    // the machine: a small shake and the screen lights up while it works
    var mx = Math.sin(now / 26) * run * 0.8, my = Math.cos(now / 31) * run * 0.5;
    mach.style.transform = 'translate(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px)';
    var l = (run * 0.55).toFixed(2); if (l !== lastLcd) { lcd.setAttribute('opacity', l); lastLcd = l; }
    // the four big chits: each comes out of the slot at its quarter of the sheet and settles in the list
    for (var i = 0; i < N; i++) {
      var c = chits[i], e0 = T0 + FEED * (i + 0.55) / N, u = clamp((p - e0) / 0.1, 0, 1);
      if (u <= 0) { c.style.opacity = '0'; c.style.transform = 'translate(' + (G.ox - G.cw / 2) + 'px,' + (G.oy - G.ch / 2) + 'px) scale(.1)'; continue; }
      var t = ease(u), v = easeOut(u), vb = backOut(u);
      var x0 = G.ox, y0 = G.oy, x2 = G.cx, y2 = G.cyt[i];
      var x1 = lerp(x0, x2, mobile ? 0.85 : 0.4), y1 = lerp(y0, y2, 0.15) - (mobile ? 30 : 46);        // out of the flap, a gentle arc to its place
      var x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
      var sc = lerp(0.1, 1, vb), rot = lerp(SPIN[i], TILT[i], v);
      c.style.opacity = clamp(u * 14, 0, 1).toFixed(3);
      c.style.transform = 'translate(' + (x - G.cw / 2).toFixed(1) + 'px,' + (y - G.ch / 2).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
    }
    // the button
    var q = easeOut(clamp((p - (T0 + FEED + 0.03)) / 0.09, 0, 1));
    cta.style.opacity = q.toFixed(3);
    cta.style.transform = 'translate(-50%,' + ((1 - q) * 24).toFixed(1) + 'px) scale(' + (0.94 + 0.06 * backOut(q)).toFixed(3) + ')';
    cta.style.pointerEvents = q > 0.6 ? 'auto' : 'none';
  }

  /* ---- small blank chits: sprayed from the slot while the sheet moves, then fall and fade ---- */
  var spawnAcc = 0, alive = 0;
  function bitsStep(dt, run) {
    var sec2 = dt / 1000;
    spawnAcc += sec2 * 26 * run;
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      for (var j = 0; j < bits.length; j++) if (!bits[j].live) {
        var o = bits[j], k = G.k;
        o.live = true; o.age = 0; o.life = 0.9 + Math.random() * 0.5;
        o.x = G.sx + (Math.random() - 0.5) * 150 * k; o.y = G.sy - 4;
        o.vx = (Math.random() - 0.5) * 340 * k; o.vy = -(160 + Math.random() * 220) * k; o.r = Math.random() * 360; o.vr = (Math.random() - 0.5) * 900;
        alive++; break;
      }
    }
    for (var i = 0; i < bits.length; i++) {
      var b = bits[i]; if (!b.live) continue;
      b.age += sec2; b.vy += 1300 * G.k * sec2; b.x += b.vx * sec2; b.y += b.vy * sec2; b.r += b.vr * sec2;
      if (b.age >= b.life || b.y > G.floor) { b.live = false; alive--; b.el.style.opacity = '0'; continue; }
      var a = Math.min(1, b.age / 0.08, (b.life - b.age) / 0.3);
      b.el.style.opacity = a.toFixed(2);
      b.el.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px) rotate(' + b.r.toFixed(0) + 'deg)';
    }
  }

  /* ---- scroll -> progress -> frame ---- */
  var prog = 0, raf = 0, last = 0, run = 0;
  function target() {
    if (reduce) return 1;
    var r = sec.getBoundingClientRect(), range = sec.offsetHeight - pin.offsetHeight;
    return range > 0 ? clamp(-r.top / range, 0, 1) : 0;
  }
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(60, now - last) : 16.7; last = now;
    var tg = target(), before = prog;
    var step = (tg - prog) * (1 - Math.exp(-dt / 150)), cap = 0.012 * Math.min(dt, 20) / 16.7;   // a small step a frame at most
    prog += clamp(step, -cap, cap); if (Math.abs(tg - prog) < 0.0004) prog = tg;
    var s0 = clamp((before - T0) / FEED, 0, 1), s1 = clamp((prog - T0) / FEED, 0, 1);
    var want = clamp(Math.abs(s1 - s0) / dt * 2200, 0, 1);              // working only while the sheet is moving
    run += (want - run) * (1 - Math.exp(-dt / (want > run ? 60 : 220)));
    if (run < 0.003) run = 0;
    render(prog, run, now);
    bitsStep(dt, run);
    if (prog !== tg || run > 0 || alive > 0) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  sec.classList.add('is-on'); if (reduce) sec.classList.add('is-static');
  layout(); prog = target(); render(prog, 0, 0);
  if (!reduce) {
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', function () { layout(); prog = target(); kick(); });
    if (window.ResizeObserver) new ResizeObserver(function () { layout(); kick(); }).observe(pin);
  } else addEventListener('resize', function () { layout(); render(1, 0, 0); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); render(prog, 0, 0); kick(); });
})();
