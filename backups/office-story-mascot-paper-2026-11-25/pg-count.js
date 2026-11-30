/* "Why professionals trust Pilot" as a scroll story (Office products page, 2026-11-25). Styles: assets/css/pg-count.css.
   (File names say "count" from the first idea, a note counter.) Markup: section[data-pg-count] > .pg-count__pin > .pg-count__canvas holding
   the title, an <ol class="pg-count__points"> (the four points, the single source of the words) and the button.
   The story, driven by ONE smoothed scroll value (so it also plays backwards):
     1. the TYPE 59 S spray-gun mascot (same cut-out and face as on the spray-gun pages) writes the four points on a blank sheet, line by line;
     2. the sheet is crumpled into a ball;  3. the ball is thrown to the Pilot 28 CC shredder and dropped into its feed slot;
     4. the shredder works (shakes, screen lights up, scraps fall) and the pieces come out of the front flap into the tray,
        each one carrying one of the points;  5. the button appears below the tray.
   Time-based extras (the spray mist, the falling scraps, blinking) only run while the page is being scrolled.
   Design canvas: 1160 x 1030 (desktop) or 430 x 1065 (phones), scaled to fit the screen. Reduced motion: the finished scene, no pinning. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-pg-count]');
  if (!sec) return;
  var pin = sec.querySelector('.pg-count__pin'), cvs = sec.querySelector('.pg-count__canvas'), cta = sec.querySelector('.pg-count__cta');
  var texts = [].map.call(sec.querySelectorAll('.pg-count__points li'), function (li) { return li.textContent.replace(/\s+/g, ' ').trim(); }).slice(0, 4);
  if (!pin || !cvs || !cta || !texts.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript || document.querySelector('script[src*="pg-count.js"]');
  var ASSETS = ((me && me.src) || '').replace(/js\/pg-count\.js.*$/, '') + 'img/';

  var N = texts.length, TAIL = 5.2;
  var W0 = 0.03, WL = 0.075;                                          // writing: line i from W0 + i*WL
  var CR0 = W0 + N * WL + 0.015, CR1 = CR0 + 0.12;                    // crumple
  var FL0 = CR1, FL1 = FL0 + 0.1;                                     // flight to the shredder
  var FD0 = FL1, FD1 = FD0 + 0.07;                                    // dropped into the slot
  var SH0 = FD0 + 0.03, SH1 = 0.92;                                   // the shredder works
  var CH0 = FD1 + 0.01, CHL = (0.935 - CH0 - 0.07) / (N - 1), CHD = 0.07;   // chit i leaves the flap at CH0 + i*CHL for CHD
  var CT0 = 0.945;                                                    // the button
  var TILT = [-0.6, 0.5, -0.4, 0.4], SPIN = [-24, 20, -16, 24], DXT = [-6, 5, -4, 3];
  var BLOB = [1, 0.86, 0.97, 0.8, 1, 0.84, 0.95, 0.78, 1, 0.88, 0.96, 0.82, 1, 0.85, 0.93, 0.8];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var NS = 'http://www.w3.org/2000/svg';

  /* ---- the shredder photo, in its own 1000 x 1000 pixels: body x 324-676 / y 218-780, feed slot (486,238), screen 530-577 / 255-278,
     output flap (631,342) ---- */
  var SLOT = [486, 238], FLAP = [631, 342];
  var mach = el('div', 'pg-count__mach', '<img src="' + ASSETS + 'pilot-28-cc.png" alt="" decoding="async" draggable="false">' +
    '<svg viewBox="0 0 1000 1000" aria-hidden="true"><polygon class="pgc-lcd" points="530,256.7 575,255 576.7,276.7 530.7,278.3" fill="#9fb2ff" opacity="0"/></svg>');
  var lcd = mach.querySelector('.pgc-lcd');
  cvs.appendChild(mach);

  /* ---- the tray under the shredder, with the scraps that pile up in it ---- */
  var trayB = el('div', 'pgc-tray pgc-tray--b'), trayF = el('div', 'pgc-tray pgc-tray--f');
  cvs.appendChild(trayB); cvs.appendChild(trayF);
  var FILL = 34, scraps = [], seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var s = 0; s < FILL; s++) { var sc = el('i', 'pgc-scrap'); sc.style.opacity = '0'; trayB.appendChild(sc); scraps.push({ el: sc, x: 0.06 + rnd() * 0.88, y: 0.18 + rnd() * 0.55, r: Math.round(rnd() * 180 - 90), w: 14 + rnd() * 16, h: 4 + rnd() * 3 }); }

  /* ---- the sheet: four ruled lines, a crumple overlay; its wrapper clips it at the slot ---- */
  var wrap = el('div', 'pgc-wrap'), box = el('div', 'pgc-box'), sheet = el('div', 'pgc-sheet');
  var lines = texts.map(function (t, i) {
    var ln = el('div', 'pgc-ln', '<b>0' + (i + 1) + '</b><span class="pgc-t"></span>'); ln.querySelector('.pgc-t').textContent = t; sheet.appendChild(ln); return ln;
  });
  var ts = lines.map(function (l) { return l.querySelector('.pgc-t'); });
  var wr = '<svg class="pgc-wr" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="rgba(17,17,20,.34)" stroke-width="0.7" stroke-linejoin="round">';
  [[6, 14, 30, 26, 22, 44, 48, 52], [60, 8, 70, 30, 84, 28, 94, 52], [10, 60, 34, 70, 30, 88, 56, 96], [52, 40, 62, 56, 80, 54, 92, 78], [20, 30, 40, 44, 58, 36, 76, 60], [8, 80, 22, 66, 44, 72, 62, 64]].forEach(function (a) {
    var d = 'M' + a[0] + ' ' + a[1]; for (var q = 2; q < a.length; q += 2) d += 'L' + a[q] + ' ' + a[q + 1]; wr += '<path d="' + d + '"/>';
  });
  wr += '</svg>';
  sheet.insertAdjacentHTML('beforeend', wr + '<i class="pgc-facets"></i><i class="pgc-shade"></i>');
  var wrinkles = sheet.querySelector('.pgc-wr'), facets = sheet.querySelector('.pgc-facets'), shade = sheet.querySelector('.pgc-shade');
  box.appendChild(sheet); wrap.appendChild(box); cvs.appendChild(wrap);

  /* ---- the mascot: the TYPE 59 S cut-out with the same face as on the spray-gun pages (positions in the 300 x 500 picture) ---- */
  var GUN = '<img src="' + ASSETS + 'type-59-s.png" alt="" decoding="async" draggable="false">' +
    '<svg viewBox="0 0 300 500" aria-hidden="true"><circle class="cheek" cx="148" cy="146" r="6"/><circle class="cheek" cx="214" cy="135" r="6"/>' +
    '<g class="eyes"><circle class="eye-w" cx="160" cy="126" r="12"/><circle class="eye-w" cx="199" cy="118" r="12"/><g class="pupils"><circle class="eye-p" cx="160" cy="126" r="5.5"/><circle class="eye-s" cx="162" cy="124" r="1.8"/>' +
    '<circle class="eye-p" cx="199" cy="118" r="5.5"/><circle class="eye-s" cx="201" cy="116" r="1.8"/></g></g>' +
    '<path class="mouth" d="M171 148Q182 157 193 146"/><ellipse class="mouth-o" cx="182" cy="150" rx="5.5" ry="6.5"/></svg>';
  var gun = el('div', 'pgc-gun', GUN), jet = document.createElementNS(NS, 'svg');
  jet.setAttribute('class', 'pgc-jet'); jet.setAttribute('aria-hidden', 'true');
  jet.innerHTML = '<defs><linearGradient id="pgcJet" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#111114" stop-opacity=".5"/><stop offset="1" stop-color="#111114" stop-opacity=".05"/></linearGradient></defs><path class="pgc-cone" fill="url(#pgcJet)"/><g class="pgc-mist"></g>';
  cvs.appendChild(jet); cvs.appendChild(gun);
  var cone = jet.querySelector('.pgc-cone'), mist = jet.querySelector('.pgc-mist'), pupils = gun.querySelector('.pupils'), mouth = gun.querySelector('.mouth'), mouthO = gun.querySelector('.mouth-o');
  var dots = []; for (var m = 0; m < 14; m++) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('fill', '#111114'); c.setAttribute('opacity', '0'); mist.appendChild(c); dots.push(c); }

  /* ---- the four chits (pieces of the sheet) and a few scraps that fall into the tray ---- */
  var chits = texts.map(function (t, i) {
    var c = el('div', 'pg-count__chit', '<div class="pc"><b>0' + (i + 1) + '</b><span></span></div>'); c.setAttribute('aria-hidden', 'true'); c.querySelector('span').textContent = t; cvs.appendChild(c); return c;
  });
  var bits = []; for (var b = 0; b < 18; b++) { var e = el('i', 'pg-count__bit'); cvs.appendChild(e); bits.push({ el: e, live: false }); }

  /* ---- the design canvas ---- */
  var G = null, S = 1, mobile = false;
  function geo(m) {
    var g = m
      ? { W: 430, H: 1065, k: 0.55, mcx: 215, my: 345, px: 20, py: 105, pw: 270, ph: 300, lt0: 48, lstep: 58, lh: 28, numw: 32, padl: 20, padr: 18, gs: 0.26, bs: 62,
          tw: 400, th: 206, cols: 1, cw: 372, ch: 44, off: 36, cgap: 0, cpad: 22, ctaH: 62, ctaGap: 46, titleY: 6, inset: 74, fs: 15 }
      : { W: 1160, H: 1030, k: 0.85, mcx: 800, my: 60, px: 30, py: 150, pw: 440, ph: 520, lt0: 90, lstep: 110, lh: 36, numw: 44, padl: 34, padr: 30, gs: 0.46, bs: 96,
          tw: 700, th: 200, cols: 2, cw: 316, ch: 60, off: 72, cgap: 14, cpad: 24, ctaH: 80, ctaGap: 62, titleY: 0, inset: 84, fs: 24 };
    g.X = function (sx) { return g.mcx + (sx - 500) * g.k; };
    g.Y = function (sy) { return g.my + sy * g.k; };
    g.sx = g.X(SLOT[0]); g.sy = g.Y(SLOT[1]); g.fx = g.X(FLAP[0]); g.fy = g.Y(FLAP[1]);
    g.pcx = g.px + g.pw / 2; g.pcy = g.py + g.ph / 2;
    g.tcx = g.mcx; g.ttop = g.my + 772 * g.k;                              // the machine stands on the tray
    g.cpos = []; for (var i = 0; i < N; i++) g.cpos.push(g.cols === 2
      ? { x: g.tcx + (i % 2 ? 1 : -1) * (g.cw / 2 + g.cgap / 2), y: g.ttop + g.cpad + g.ch / 2 + Math.floor(i / 2) * g.off }
      : { x: g.tcx, y: g.ttop + g.cpad + g.ch / 2 + i * g.off });
    g.ctaY = g.ttop + g.th + g.ctaGap;
    g.R = g.bs / 2;
    return g;
  }
  var TX = [], TY = [], TW = [];                                       // where each line starts, its height centre, and its text width (canvas units)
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
    // sheet
    wrap.style.width = G.W + 'px'; wrap.style.height = G.H + 'px';
    sheet.style.width = G.pw + 'px'; sheet.style.height = G.ph + 'px'; sheet.style.left = -G.pw / 2 + 'px'; sheet.style.top = -G.ph / 2 + 'px';
    var avW = G.pw - G.padl - G.numw - G.padr;
    lines.forEach(function (ln, i) {
      ln.style.left = G.padl + 'px'; ln.style.top = (G.lt0 + i * G.lstep) + 'px'; ln.style.height = G.lh + 'px'; ln.style.right = G.padr + 'px';
      ln.firstChild.style.width = G.numw + 'px'; ln.firstChild.style.fontSize = (G.fs * 0.62) + 'px';
      var fs = G.fs; ts[i].style.fontSize = fs + 'px';
      while (ts[i].offsetWidth > avW && fs > 9) { fs -= 0.5; ts[i].style.fontSize = fs + 'px'; }
      TW[i] = ts[i].offsetWidth;
      TX[i] = G.px + G.padl + G.numw; TY[i] = G.py + G.lt0 + i * G.lstep + G.lh / 2;
    });
    // tray
    [trayB, trayF].forEach(function (t) { t.style.left = (G.tcx - G.tw / 2) + 'px'; t.style.top = G.ttop + 'px'; t.style.width = G.tw + 'px'; t.style.height = G.th + 'px'; });
    scraps.forEach(function (o) { o.el.style.left = (o.x * 100) + '%'; o.el.style.top = (o.y * 100) + '%'; o.el.style.width = o.w * (mobile ? 0.7 : 1) + 'px'; o.el.style.height = o.h * (mobile ? 0.7 : 1) + 'px'; o.el.style.transform = 'rotate(' + o.r + 'deg)'; });
    // gun
    var gw = 300 * G.gs; gun.style.width = gw + 'px'; gun.style.height = 500 * G.gs + 'px';
    jet.setAttribute('width', G.W); jet.setAttribute('height', G.H); jet.setAttribute('viewBox', '0 0 ' + G.W + ' ' + G.H);
    // chits and the button
    chits.forEach(function (c) {
      c.style.width = G.cw + 'px'; c.style.height = G.ch + 'px';
      var sp = c.querySelector('span'), fs = mobile ? 17 : 24; sp.style.fontSize = fs + 'px';
      while (sp.scrollWidth > sp.clientWidth + 1 && fs > 11) { fs -= 0.5; sp.style.fontSize = fs + 'px'; }
    });
    bits.forEach(function (o) { o.el.style.width = (mobile ? 4 : 7) + 'px'; o.el.style.height = (mobile ? 9 : 16) + 'px'; });
    cta.style.left = G.mcx + 'px'; cta.style.top = (G.ctaY - G.ctaH / 2) + 'px';
    var tt = cvs.querySelector('.pg-count__title'); tt.style.top = G.titleY + 'px'; tt.style.fontSize = mobile ? '32px' : '52px';
  }

  /* ---- one frame for progress p; run = how much the page is being scrolled right now (0..1) ---- */
  var look = { x: 0, y: 0 }, lastFill = -1, lastLcd = '';
  function bez(a, b, c, t) { return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c; }
  function render(p, run, now) {
    var i;
    /* -- 1. writing: line i is written from W0 + i*WL (80% writing, 20% moving to the next line) -- */
    var wi = clamp((p - W0) / WL, 0, N), li = Math.min(N - 1, Math.floor(wi)), u = wi >= N ? 1 : wi - li;
    for (i = 0; i < N; i++) {
      var w = i < li ? 1 : i > li ? 0 : (wi >= N ? 1 : clamp(u / 0.8, 0, 1));
      ts[i].style.clipPath = w >= 1 ? 'none' : 'inset(-12px ' + ((1 - w) * 100).toFixed(1) + '% -12px -2px)';
    }
    var writing = p > W0 && wi < N, spraying = writing && u < 0.8 && run > 0.04;
    var gs = G.gs, gap = 22 * gs / 0.4;
    var tgx = TX[li] + TW[li] * (wi >= N ? 1 : clamp(u / 0.8, 0, 1)), tgy = TY[li];
    var nx, ny;
    if (p <= W0) { nx = TX[0] + gap; ny = TY[0]; tgx = TX[0]; }
    else if (wi < N) {
      if (u < 0.8 || li === N - 1) { nx = tgx + gap; ny = tgy; }
      else { var cr = ease((u - 0.8) / 0.2); nx = lerp(TX[li] + TW[li], TX[li + 1], cr) + gap; ny = lerp(TY[li], TY[li + 1], cr); }
    } else { nx = TX[N - 1] + TW[N - 1] + gap; ny = TY[N - 1]; }
    var parkX = G.px + G.pw + (mobile ? 24 : 30), parkY = G.pcy + (mobile ? 40 : 60);
    var pk = smooth(W0 + N * WL, W0 + N * WL + 0.03, p);
    // after the crumple the gun steps aside to watch the machine
    nx = lerp(nx, parkX, pk); ny = lerp(ny, parkY, pk);
    var tilt = spraying ? Math.sin(now / 90) * 1.6 - 3 : -2 * (1 - pk);
    gun.style.transform = 'translate(' + (nx - 56 * gs).toFixed(1) + 'px,' + (ny - 240 * gs).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg)';
    gun.classList.toggle('is-spraying', spraying || (p > CR0 && p < CR1));
    // the spray: a thin cone to the writing point and a little mist around it
    var jo = spraying ? 1 : 0;
    if (jo) {
      var jx0 = nx - 2, jy0 = ny, jx1 = tgx, jy1 = tgy;
      cone.setAttribute('d', 'M' + jx0.toFixed(1) + ' ' + jy0.toFixed(1) + 'L' + jx1.toFixed(1) + ' ' + (jy1 - 11).toFixed(1) + 'L' + jx1.toFixed(1) + ' ' + (jy1 + 11).toFixed(1) + 'Z');
      cone.setAttribute('fill-opacity', (0.5 + Math.sin(now / 40) * 0.2).toFixed(2));
      for (i = 0; i < dots.length; i++) {
        var tt = Math.random(), sp = (1 - tt) * 2 + 4;
        dots[i].setAttribute('cx', (lerp(jx0, jx1, tt) + (Math.random() - 0.5) * sp * 3).toFixed(1));
        dots[i].setAttribute('cy', (lerp(jy0, jy1, tt) + (Math.random() - 0.5) * (4 + tt * 20)).toFixed(1));
        dots[i].setAttribute('r', (0.8 + Math.random() * 1.8).toFixed(1)); dots[i].setAttribute('opacity', (0.15 + Math.random() * 0.5).toFixed(2));
      }
    } else { cone.setAttribute('d', ''); for (i = 0; i < dots.length; i++) dots[i].setAttribute('opacity', '0'); }

    /* -- 2. crumple, 3. flight, 4. drop into the slot -- */
    var c = clamp((p - CR0) / (CR1 - CR0), 0, 1), e = ease(c), f = clamp((p - FL0) / (FL1 - FL0), 0, 1), ft = ease(f), d = clamp((p - FD0) / (FD1 - FD0), 0, 1), dt = ease(d);
    var s0x = G.sx, s0y = G.sy - G.R - 8;
    var bx = bez(G.pcx, (G.pcx + s0x) / 2, s0x, ft), by = bez(G.pcy, Math.min(G.pcy, s0y) - (mobile ? 90 : 210), s0y, ft);
    var wob = Math.sin(c * 12) * (1 - c) * 7 * Math.min(1, c * 6);
    bx += wob; by += Math.cos(c * 9) * (1 - c) * 5 * Math.min(1, c * 6) + dt * (G.R * 2 + 16);
    var rot = -16 * e + ft * 560 + dt * 40 + wob;
    var sx = lerp(1, G.bs / G.pw, e) * (1 - 0.18 * dt), sy = lerp(1, G.bs / G.ph, e) * (1 - 0.18 * dt);
    box.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    var pts = [], k, rect = [[0, 0], [25, 0], [50, 0], [75, 0], [100, 0], [100, 25], [100, 50], [100, 75], [100, 100], [75, 100], [50, 100], [25, 100], [0, 100], [0, 75], [0, 50], [0, 25]];
    for (k = 0; k < 16; k++) {
      var th = (-135 + k * 22.5) * Math.PI / 180, bxp = 50 + 50 * BLOB[k] * Math.cos(th), byp = 50 + 50 * BLOB[k] * Math.sin(th), jag = Math.sin(k * 2.7 + 1) * 6 * 4 * e * (1 - e);
      pts.push((lerp(rect[k][0], bxp, e) + jag).toFixed(1) + '% ' + (lerp(rect[k][1], byp, e) - jag * 0.7).toFixed(1) + '%');
    }
    sheet.style.clipPath = e > 0.001 ? 'polygon(' + pts.join(',') + ')' : 'none';
    var ink = 1 - clamp((e - 0.1) / 0.5, 0, 1);
    for (i = 0; i < N; i++) lines[i].style.opacity = ink.toFixed(3);
    wrinkles.style.opacity = (Math.sin(Math.PI * clamp(e * 1.15, 0, 1)) * 0.95).toFixed(3);
    facets.style.opacity = clamp((e - 0.25) / 0.55, 0, 1).toFixed(3);
    shade.style.opacity = clamp((e - 0.2) / 0.6, 0, 1).toFixed(3);
    wrap.style.clipPath = d > 0 ? 'inset(0 0 ' + (G.H - G.sy) + 'px 0)' : 'none';
    wrap.style.opacity = p >= FD1 ? '0' : '1';

    /* -- 5. the shredder works while the page is scrolled inside SH0..SH1 -- */
    var win = smooth(SH0, SH0 + 0.025, p) * (1 - smooth(SH1 - 0.02, SH1 + 0.02, p)), work = run * win;
    var mx = Math.sin(now / 26) * work * 0.9, my = Math.cos(now / 31) * work * 0.6;
    mach.style.transform = 'translate(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px)';
    var lg = (work * 0.6).toFixed(2); if (lg !== lastLcd) { lcd.setAttribute('opacity', lg); lastLcd = lg; }
    var fill = Math.floor(clamp((p - (SH0 + 0.02)) / (SH1 - SH0 - 0.05), 0, 1) * FILL);
    if (fill !== lastFill) { for (i = 0; i < FILL; i++) scraps[i].el.style.opacity = i < fill ? '1' : '0'; lastFill = fill; }

    /* -- the chits: out of the flap, down into the tray (the tray's front lip is above them) -- */
    for (i = 0; i < N; i++) {
      var ch = chits[i], q = clamp((p - (CH0 + i * CHL)) / CHD, 0, 1);
      if (q <= 0) { ch.style.opacity = '0'; ch.style.transform = 'translate(' + (G.fx - G.cw / 2) + 'px,' + (G.fy - G.ch / 2) + 'px) scale(.1)'; continue; }
      var t = ease(q), v = easeOut(q), vb = backOut(q);
      var x0 = G.fx, y0 = G.fy, x2 = G.cpos[i].x + DXT[i] * (mobile ? 0.5 : 1), y2 = G.cpos[i].y;
      var x1 = x0 + (mobile ? 36 : 96), y1 = lerp(y0, y2, 0.3);
      var x = bez(x0, x1, x2, t), y = bez(y0, y1, y2, t);
      var scl = lerp(0.1, 1, vb), rt = lerp(SPIN[i], TILT[i], v);
      ch.style.opacity = clamp(q * 14, 0, 1).toFixed(3);
      ch.style.transform = 'translate(' + (x - G.cw / 2).toFixed(1) + 'px,' + (y - G.ch / 2).toFixed(1) + 'px) rotate(' + rt.toFixed(2) + 'deg) scale(' + scl.toFixed(3) + ')';
    }

    /* -- the mascot's eyes follow what is going on -- */
    var lx, ly;
    if (p < CR0) { lx = writing ? tgx : TX[0]; ly = writing ? tgy : TY[0]; if (p >= W0 + N * WL) { lx = G.pcx; ly = G.pcy; } }
    else if (p < FL0) { lx = bx; ly = by; }
    else if (p < FD1) { lx = bx; ly = by; }
    else if (p < CT0) { lx = G.sx; ly = G.sy + 60; }
    else { lx = G.mcx; ly = G.ctaY; }
    var fcx = nx - 56 * gs + 180 * gs, fcy = ny - 240 * gs + 132 * gs, dx = lx - fcx, dy = ly - fcy, dl = Math.hypot(dx, dy) || 1, trv = 4.5;
    look.x += ((dx / dl) * trv - look.x) * 0.2; look.y += ((dy / dl) * trv - look.y) * 0.2;
    pupils.setAttribute('transform', 'translate(' + look.x.toFixed(2) + ' ' + look.y.toFixed(2) + ')');
    var surprised = (p > CR0 && p < FD1) || spraying;
    mouthO.setAttribute('opacity', surprised ? 1 : 0); mouth.setAttribute('opacity', surprised ? 0 : 1);

    /* -- the button -- */
    var qq = easeOut(clamp((p - CT0) / 0.055, 0, 1));
    cta.style.opacity = qq.toFixed(3);
    cta.style.transform = 'translate(-50%,' + ((1 - qq) * 24).toFixed(1) + 'px) scale(' + (0.94 + 0.06 * backOut(qq)).toFixed(3) + ')';
    cta.style.pointerEvents = qq > 0.6 ? 'auto' : 'none';
    return { spraying: spraying, win: win };
  }

  /* ---- scraps falling from the flap into the tray while the shredder works ---- */
  var spawnAcc = 0, alive = 0;
  function bitsStep(dt, work) {
    var t = dt / 1000;
    spawnAcc += t * 22 * work;
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      for (var j = 0; j < bits.length; j++) if (!bits[j].live) {
        var o = bits[j], k = G.k; o.live = true; alive++;
        o.x = G.fx + (Math.random() - 0.3) * 20 * k; o.y = G.fy - 4; o.vx = (20 + Math.random() * 110) * k; o.vy = -(40 + Math.random() * 90) * k; o.r = Math.random() * 360; o.vr = (Math.random() - 0.5) * 800;
        break;
      }
    }
    for (var i = 0; i < bits.length; i++) {
      var b = bits[i]; if (!b.live) continue;
      b.vy += 1500 * G.k * t; b.x += b.vx * t; b.y += b.vy * t; b.r += b.vr * t;
      if (b.y > G.ttop + 34) { b.live = false; alive--; b.el.style.opacity = '0'; continue; }
      b.el.style.opacity = '1';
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
    var want = clamp(Math.abs(prog - before) / dt * 2600, 0, 1);       // "working" only while the page is moving
    run += (want - run) * (1 - Math.exp(-dt / (want > run ? 60 : 240)));
    if (run < 0.003) run = 0;
    var st = render(prog, run, now);
    bitsStep(dt, run * st.win);
    if (prog !== tg || run > 0 || alive > 0 || Math.abs(look.x) > 0.02 && lookMoving()) raf = requestAnimationFrame(frame); else last = 0;
  }
  var lastLook = { x: 0, y: 0 };
  function lookMoving() { var mv = Math.abs(look.x - lastLook.x) + Math.abs(look.y - lastLook.y) > 0.01; lastLook.x = look.x; lastLook.y = look.y; return mv; }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  sec.classList.add('is-on'); if (reduce) sec.classList.add('is-static');
  layout(); prog = target(); run = 0; render(prog, 0, 0);
  if (!reduce) {
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', function () { layout(); prog = target(); kick(); });
    if (window.ResizeObserver) new ResizeObserver(function () { layout(); kick(); }).observe(pin);
  } else addEventListener('resize', function () { layout(); render(1, 0, 0); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); render(prog, 0, 0); kick(); });
})();
