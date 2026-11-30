/* Shredder mascot for "Why professionals trust Pilot" (Office products page, 2026-11-24). Styles: assets/css/pg-count.css.
   (File names say "count" from the first idea, a note counter.) Mascot = Pilot 22 CC, its own transparent product photo
   (assets/img/pilot-22-cc.png; shown from the crisper crop pg-mascot-22cc.png) with a face drawn on the black front panel, like the spray-gun mascot.
   Markup: section[data-pg-count] > .pg-count__pin > .pg-count__canvas holding the title, an <ol class="pg-count__points"> (the four
   points, the single source of the words), and the button.
   As you scroll through the pinned section a blank A4 sheet standing in the feed slot is pulled in (drawn in the slot's own
   perspective); while it moves the shredder works: it shakes a little, a panel light comes on, the mouth chews, and cut paper
   falls inside the bin, filling it, seen through the front window. At each quarter of the sheet one cut strip comes out from
   under the cutting head on the side, carrying the next point, hangs, tears off and flutters down into a list; then the button.
   ONE smoothed scroll value drives the sheet, the bin level and the four strips (so it plays backwards too); the falling bits
   in the window and the chewing are time-based and only run while the sheet moves. Reduced motion: the finished scene. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-pg-count]');
  if (!sec) return;
  var pin = sec.querySelector('.pg-count__pin'), cvs = sec.querySelector('.pg-count__canvas'), cta = sec.querySelector('.pg-count__cta');
  var texts = [].map.call(sec.querySelectorAll('.pg-count__points li'), function (li) { return li.textContent.replace(/\s+/g, ' ').trim(); }).slice(0, 4);
  if (!pin || !cvs || !cta || !texts.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript || document.querySelector('script[src*="pg-count.js"]');
  var IMG = ((me && me.src) || '').replace(/js\/pg-count\.js.*$/, '') + 'img/pg-mascot-22cc.png';   // pilot-22-cc.png cropped to the machine (294-707 x 206-794), 2x, lightly sharpened

  var N = texts.length, T0 = 0.04, FEED = 0.8, TAIL = 4.6;          // the sheet goes in between 4% and 84% of the scroll
  var TILT = [-1.2, 1.0, -0.6, 0.8];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  /* ---- the photo, measured in its own 1000 x 1000 pixels ---- */
  var SLOT = [424, 264, 501, 286];                                   // feed slot, left end -> right end (parallel to the front face)
  var SLOPE = Math.atan2(SLOT[3] - SLOT[1], SLOT[2] - SLOT[0]) * 180 / Math.PI;   // ~15.7 degrees
  var WIN = { x: 457, y: 448, w: 26, h: 212 };                       // front window of the bin
  function seamY(x) { return 390 - (x - 512) * 0.519; }              // lower edge of the cutting head on the side face
  var OUT_X = 585, OUT_Y = seamY(OUT_X) + 2;                         // where the strips come out
  var EYES = [[352, 428], [403, 440]], ER = 15, PR = 7;              // on the black front panel

  var FACE = '<g class="face">' +
    '<circle class="cheek" cx="334" cy="463" r="8"/><circle class="cheek" cx="417" cy="477" r="8"/>' +
    '<g class="eyes"><circle class="eye-w" cx="' + EYES[0][0] + '" cy="' + EYES[0][1] + '" r="' + ER + '"/><circle class="eye-w" cx="' + EYES[1][0] + '" cy="' + EYES[1][1] + '" r="' + ER + '"/>' +
    '<g class="pupils"><circle class="eye-p" cx="' + EYES[0][0] + '" cy="' + EYES[0][1] + '" r="' + PR + '"/><circle class="eye-s" cx="' + (EYES[0][0] + 2.5) + '" cy="' + (EYES[0][1] - 2.5) + '" r="2.2"/>' +
    '<circle class="eye-p" cx="' + EYES[1][0] + '" cy="' + EYES[1][1] + '" r="' + PR + '"/><circle class="eye-s" cx="' + (EYES[1][0] + 2.5) + '" cy="' + (EYES[1][1] - 2.5) + '" r="2.2"/></g></g>' +
    '<path class="mouth" d="M361 476Q379 497 398 482"/><ellipse class="mouth-o" cx="380" cy="485" rx="8" ry="1"/></g>';
  var jag = 'M' + WIN.x + ' 0'; for (var q = 0; q <= 13; q++) jag += 'L' + (WIN.x + q * 2).toFixed(1) + ' ' + (q % 2 ? -3 : 1.5) + (q % 3 === 0 ? ' l1 -2' : '');
  jag += 'V400H' + WIN.x + 'Z';
  var SVG = '<svg viewBox="0 0 1000 1000" aria-hidden="true"><defs><clipPath id="pgcWin"><rect x="' + WIN.x + '" y="' + WIN.y + '" width="' + WIN.w + '" height="' + WIN.h + '" rx="13"/></clipPath>' +
    '<pattern id="pgcBits" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="#ebe8e1"/><rect x="0.5" y="0.6" width="3.2" height="1.3" fill="#fff"/><rect x="3" y="3" width="2.6" height="1.2" fill="#d9d5cc"/></pattern></defs>' +
    '<g clip-path="url(#pgcWin)"><rect x="' + WIN.x + '" y="' + WIN.y + '" width="' + WIN.w + '" height="' + WIN.h + '" fill="#3a3c40"/>' +
    '<g class="pgc-pile"><path d="' + jag + '" fill="url(#pgcBits)"/></g><g class="pgc-fall"></g>' +
    '<rect x="' + WIN.x + '" y="' + WIN.y + '" width="' + WIN.w + '" height="' + WIN.h + '" fill="#15161a" opacity=".32"/>' +
    '<rect x="' + (WIN.x + 3) + '" y="' + WIN.y + '" width="5" height="' + WIN.h + '" fill="#fff" opacity=".12"/></g>' +
    '<circle class="pgc-led" cx="445" cy="323" r="4.5" fill="#6dff9b" opacity="0"/>' + FACE + '</svg>';

  var mach = document.createElement('div'); mach.className = 'pg-count__mach';
  mach.innerHTML = '<img src="' + IMG + '" alt="" decoding="async" draggable="false" style="left:29.4%;top:20.6%;width:41.3%;height:58.8%">' + SVG;
  cvs.appendChild(mach);
  var svg = mach.querySelector('svg'), pile = svg.querySelector('.pgc-pile'), fall = svg.querySelector('.pgc-fall'), led = svg.querySelector('.pgc-led');
  var pupils = svg.querySelector('.pupils'), mouth = svg.querySelector('.mouth'), mouthO = svg.querySelector('.mouth-o');
  var paper = document.createElement('div'); paper.className = 'pg-count__paper'; paper.setAttribute('aria-hidden', 'true');
  cvs.appendChild(paper);
  var chits = texts.map(function (t, i) {
    var c = document.createElement('div'); c.className = 'pg-count__chit'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<div class="pc"><b>0' + (i + 1) + '</b><span></span></div>';
    c.querySelector('span').textContent = t;
    cvs.appendChild(c); return c;
  });
  var NS = 'http://www.w3.org/2000/svg', bits = [];                 // cut paper falling inside the bin (window), re-used
  for (var b = 0; b < 14; b++) { var r = document.createElementNS(NS, 'rect'); r.setAttribute('width', 3.4); r.setAttribute('height', 1.4); r.setAttribute('fill', '#f4f2ec'); r.setAttribute('opacity', '0'); fall.appendChild(r); bits.push({ el: r, live: false }); }

  /* ---- the design canvas: photo pixels map to canvas units with X()/Y() ---- */
  var G = null, S = 1, mobile = false;
  function geo(m) {
    var g = m
      ? { W: 430, H: 870, k: 0.62, mcx: 205, my: 40, cx: 215, cw: 380, ch: 54, gap: 12, cy0: 560, titleY: 6, ctaH: 54, inset: 74 }
      : { W: 1100, H: 880, k: 1.12, mcx: 330, my: -20, cx: 815, cw: 450, ch: 66, gap: 22, cy0: 300, titleY: 0, ctaH: 60, inset: 84 };
    g.X = function (sx) { return g.mcx + (sx - 500) * g.k; };
    g.Y = function (sy) { return g.my + sy * g.k; };
    var len = Math.hypot(SLOT[2] - SLOT[0], SLOT[3] - SLOT[1]);
    g.pw = (len - 4) * g.k; g.ph = 214 * g.k;                         // an A4 sheet as it looks in this view
    g.px = g.X(SLOT[0] + 2); g.py = g.Y(SLOT[1] + 0.6);                // its lower left corner, at the slot
    g.d0 = 30 * g.k;                                                  // already pulled in a little at the start
    g.ox = g.X(OUT_X); g.oy = g.Y(OUT_Y);
    g.hs = 0.55; g.hl = g.cw * g.hs;                                  // a hanging strip: the chit turned upright at 55%
    g.cyt = []; for (var i = 0; i < N; i++) g.cyt.push(g.cy0 + i * (g.ch + g.gap));
    g.ctaY = g.cyt[N - 1] + g.ch / 2 + (m ? 46 : 60);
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
    mach.style.left = (G.mcx - 500 * G.k) + 'px'; mach.style.top = G.my + 'px'; mach.style.width = mach.style.height = 1000 * G.k + 'px';
    paper.style.width = G.pw + 'px'; paper.style.height = G.ph + 'px'; paper.style.left = G.px + 'px'; paper.style.top = (G.py - G.ph) + 'px';
    chits.forEach(function (c) {
      c.style.width = G.cw + 'px'; c.style.height = G.ch + 'px';
      var sp = c.querySelector('span'), fs = mobile ? 17 : 24; sp.style.fontSize = fs + 'px';
      while (sp.scrollWidth > sp.clientWidth + 1 && fs > 11) { fs -= 0.5; sp.style.fontSize = fs + 'px'; }
    });
    cta.style.left = G.cx + 'px'; cta.style.top = (G.ctaY - G.ctaH / 2) + 'px';
    var tt = cvs.querySelector('.pg-count__title'); tt.style.top = G.titleY + 'px'; tt.style.fontSize = mobile ? '32px' : '46px';
  }

  /* ---- one frame: p = smoothed progress, run = how hard the shredder is working (0..1) ---- */
  var look = { x: 0, y: 0 }, lookT = { x: 0, y: 0 }, lastPile = '';
  function render(p, run, now) {
    var s = clamp((p - T0) / FEED, 0, 1), seg = FEED / N;
    // the sheet: pulled down into the slot; what is below the slot line is inside the machine
    var d = G.d0 + s * (G.ph - G.d0 + 4);
    var jx = Math.sin(now / 19) * run * 0.7, jy = Math.cos(now / 23) * run * 0.5;
    paper.style.transform = 'translate(' + jx.toFixed(2) + 'px,' + (d + jy).toFixed(1) + 'px) skewY(' + SLOPE.toFixed(2) + 'deg)';
    paper.style.clipPath = 'inset(-20px -20px ' + Math.min(G.ph, d).toFixed(1) + 'px -20px)';
    paper.style.opacity = d >= G.ph - 0.5 ? '0' : '1';
    // the machine shakes a little while it works; the panel light; the bin fills up
    var mx = Math.sin(now / 26) * run * 0.7, my = Math.cos(now / 31) * run * 0.45;
    mach.style.transform = 'translate(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px)';
    led.setAttribute('opacity', (run * 0.9).toFixed(2));
    var lv = (WIN.y + WIN.h - 4 - s * 0.58 * WIN.h).toFixed(1);
    if (lv !== lastPile) { pile.setAttribute('transform', 'translate(0 ' + lv + ')'); lastPile = lv; }
    G.level = +lv;
    // the strips: out from under the head (end first), hang, tear off, flutter down into the list
    lookT.x = 470; lookT.y = 240;                                       // by default the eyes watch the sheet
    for (var i = 0; i < N; i++) {
      var c = chits[i], e0 = T0 + seg * i;
      var a = clamp((p - e0 - 0.2 * seg) / (0.5 * seg), 0, 1), f = clamp((p - e0 - 0.72 * seg) / (0.36 * seg), 0, 1);
      if (a <= 0) { c.style.opacity = '0'; c.style.clipPath = ''; continue; }
      c.style.opacity = '1';
      var hx = G.ox, hy = G.oy + G.hl / 2, x, y, rot, sc;
      if (f <= 0) {                                                     // coming out and hanging
        var vis = G.hl * ease(a), hidden = (G.hl - vis) / G.hs;         // hidden length in the strip's own units
        var sway = Math.sin(now / 260 + i) * (a >= 1 ? 1.2 : 0.3);
        x = hx; y = G.oy + vis - G.hl / 2; rot = 90 + sway * (1 - 0.6 * (1 - a)); sc = G.hs;
        c.style.clipPath = hidden > 0.5 ? 'inset(-30px -30px -30px ' + hidden.toFixed(1) + 'px)' : 'none';
        lookT.x = OUT_X; lookT.y = OUT_Y + 60;
      } else {                                                          // torn off: falls, swings like paper, settles
        c.style.clipPath = 'none';
        var t = ease(f), v = easeOut(f), w = Math.sin(f * Math.PI * 2.4) * (1 - f);
        var x2 = G.cx, y2 = G.cyt[i];
        var x1 = lerp(hx, x2, 0.25), y1 = Math.max(hy, y2) + (mobile ? 40 : 70);
        x = (1 - t) * (1 - t) * hx + 2 * (1 - t) * t * x1 + t * t * x2 + w * (mobile ? 18 : 34);
        y = (1 - t) * (1 - t) * hy + 2 * (1 - t) * t * y1 + t * t * y2;
        rot = lerp(90, TILT[i], v) + w * 14; sc = lerp(G.hs, 1, backOut(f));
        if (f < 1) { lookT.x = 500 + (x - G.mcx) / G.k; lookT.y = (y - G.my) / G.k; }
      }
      c.style.transform = 'translate(' + (x - G.cw / 2).toFixed(1) + 'px,' + (y - G.ch / 2).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
    }
    if (s >= 1 && p > T0 + FEED + 0.04) { lookT.x = 500 + (G.cx - G.mcx) / G.k; lookT.y = (G.ctaY - G.my) / G.k; }   // then at the button
    // eyes and mouth
    var cxE = (EYES[0][0] + EYES[1][0]) / 2, cyE = (EYES[0][1] + EYES[1][1]) / 2, dx = lookT.x - cxE, dy = lookT.y - cyE, dl = Math.hypot(dx, dy) || 1;
    look.x += ((dx / dl) * (ER - PR - 1.5) - look.x) * 0.18; look.y += ((dy / dl) * (ER - PR - 1.5) - look.y) * 0.18;
    pupils.setAttribute('transform', 'translate(' + look.x.toFixed(2) + ' ' + look.y.toFixed(2) + ')');
    var chew = run * (0.35 + 0.65 * Math.abs(Math.sin(now / 85)));
    mouthO.setAttribute('ry', (1 + chew * 9).toFixed(2)); mouthO.setAttribute('opacity', run > 0.05 ? 1 : 0);
    mouth.setAttribute('opacity', run > 0.05 ? 0 : 1);
    // the button
    var qq = easeOut(clamp((p - (T0 + FEED + 0.04)) / 0.09, 0, 1));
    cta.style.opacity = qq.toFixed(3);
    cta.style.transform = 'translate(-50%,' + ((1 - qq) * 24).toFixed(1) + 'px) scale(' + (0.94 + 0.06 * backOut(qq)).toFixed(3) + ')';
    cta.style.pointerEvents = qq > 0.6 ? 'auto' : 'none';
  }

  /* ---- cut paper falling inside the bin, seen through the window ---- */
  var spawnAcc = 0, alive = 0;
  function bitsStep(dt, run) {
    var t = dt / 1000;
    spawnAcc += t * 30 * run;
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      for (var j = 0; j < bits.length; j++) if (!bits[j].live) {
        var o = bits[j]; o.live = true; alive++;
        o.x = WIN.x + 2 + Math.random() * (WIN.w - 6); o.y = WIN.y - 4; o.vy = 60 + Math.random() * 60; o.vx = (Math.random() - 0.5) * 18; o.r = Math.random() * 180; o.vr = (Math.random() - 0.5) * 600;
        break;
      }
    }
    for (var i = 0; i < bits.length; i++) {
      var b = bits[i]; if (!b.live) continue;
      b.vy += 380 * t; b.x += b.vx * t; b.y += b.vy * t; b.r += b.vr * t;
      if (b.y >= (G.level || WIN.y + WIN.h) - 1) { b.live = false; alive--; b.el.setAttribute('opacity', '0'); continue; }
      b.el.setAttribute('opacity', '1');
      b.el.setAttribute('transform', 'translate(' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + ') rotate(' + b.r.toFixed(0) + ')');
    }
  }

  /* ---- scroll -> progress -> frame ---- */
  var prog = 0, raf = 0, last = 0, run = 0;
  function target() {
    if (reduce) return 1;
    var rr = sec.getBoundingClientRect(), range = sec.offsetHeight - pin.offsetHeight;
    return range > 0 ? clamp(-rr.top / range, 0, 1) : 0;
  }
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(60, now - last) : 16.7; last = now;
    var tg = target(), before = prog;
    var step = (tg - prog) * (1 - Math.exp(-dt / 150)), cap = 0.012 * Math.min(dt, 20) / 16.7;   // a small step a frame at most
    prog += clamp(step, -cap, cap); if (Math.abs(tg - prog) < 0.0004) prog = tg;
    var s0 = clamp((before - T0) / FEED, 0, 1), s1 = clamp((prog - T0) / FEED, 0, 1);
    var want = clamp(Math.abs(s1 - s0) / dt * 2200, 0, 1);              // working only while the sheet is moving
    run += (want - run) * (1 - Math.exp(-dt / (want > run ? 60 : 240)));
    if (run < 0.003) run = 0;
    render(prog, run, now);
    bitsStep(dt, run);
    var settling = Math.abs(look.x) + Math.abs(look.y) > 0 && (Math.abs(look.x - lastLook.x) + Math.abs(look.y - lastLook.y) > 0.01);
    lastLook.x = look.x; lastLook.y = look.y;
    if (prog !== tg || run > 0 || alive > 0 || settling || hanging()) raf = requestAnimationFrame(frame); else last = 0;
  }
  var lastLook = { x: 0, y: 0 };
  function hanging() {                                                 // a strip hangs and sways: keep animating while it is on screen
    var seg = FEED / N;
    for (var i = 0; i < N; i++) { var e0 = T0 + seg * i; if (prog > e0 + 0.2 * seg && prog < e0 + 0.72 * seg && sec.getBoundingClientRect().top < innerHeight && sec.getBoundingClientRect().bottom > 0) return true; }
    return false;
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
