/* "Why professionals trust Pilot" as a note-counting scene (Office products page, 2026-11-27). Styles: assets/css/pg-count.css.
   The machine is Pilot's own CV-70 mixed value counter (its transparent product photo, assets/img/cv-70-uv-mg-ir-mixed-value-counter.png),
   the notes are real Indian notes (RBI images, Government Open Data License India: assets/img/pg-inr-500/100/50/20.jpg). Four notes wait
   in a stack above the hopper; as you scroll, one note at a time is fed into the hopper, the machine's red display counts it, and it
   comes out of the front stacker, larger, with one of the four points on its paper band, and settles on a pile below; then the button.
   ONE smoothed scroll value drives it (so it also plays backwards). Markup: section[data-pg-count] > .pg-count__pin > .pg-count__canvas
   with the title, an <ol class="pg-count__points"> (the four points, the single source of the words) and the button.
   Design canvas: 1100 x 1010 (desktop) or 430 x 750 (phones), scaled to the screen. Reduced motion: the finished scene.
   Earlier versions of this section (shredder scenes) are kept in backups/. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-pg-count]');
  if (!sec) return;
  var pin = sec.querySelector('.pg-count__pin'), cvs = sec.querySelector('.pg-count__canvas'), cta = sec.querySelector('.pg-count__cta');
  var texts = [].map.call(sec.querySelectorAll('.pg-count__points li'), function (li) { return li.textContent.replace(/\s+/g, ' ').trim(); }).slice(0, 4);
  if (!pin || !cvs || !cta || !texts.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript || document.querySelector('script[src*="pg-count.js"]');
  var IMG = ((me && me.src) || '').replace(/js\/pg-count\.js.*$/, '') + 'img/';
  var NOTES = ['pg-inr-500.jpg', 'pg-inr-100.jpg', 'pg-inr-50.jpg', 'pg-inr-20.jpg'];

  var N = texts.length, T0 = 0.04, CYC = 0.21, TAIL = 5.2;           // the stack is in the hopper from the start; note i is fed from T0 + i*CYC
  // 2026-12-04 (c), how a real counter runs: the bundle stands in the top hopper; the feed roller pulls the front note down; it is
  // counted; the stacker wheels drop it into the front pocket. Then the note is taken out of the pocket and travels left or right
  // (alternately) to its corner, where it stops with its point on the band.
  var STK = [345, 524], STK_SKEW = 10, CAV_TOP = [275, 425, 480, 460]; // rest of a counted note in the front pocket; top edge of the stacker cavity
  var FRONT = '200,516 228,512 245,503 263,500 285,575 297,540 333,541 372,600 404,645 470,700 200,700';   // the pocket's front supports (drawn over the notes)
  var SLOPE = 18.4, TS = Math.tan(SLOPE * Math.PI / 180);             // the hopper's front lip runs down to the right at about 18 degrees (measured on the photo)
  var TILT = [-2.2, 1.8, 2.0, -1.6], EDGE = 530, TIP = 118;          // a counted note tips forward over the pocket edges (photo y EDGE) until it lies on them face down

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---- the counter photo, measured in its own 1000 x 1000 pixels: body x 218-782 / y 294-705; feed slot (620,382) along the hopper
     guide; front stacker (notes come out) about (400,470); red count digit of the side display about (705,470) ---- */
  var SLOT = [588, 350], OUTP = [400, 470];                          // SLOT: middle of the hopper's front lip, (496,319)-(673,378)
  var mach = el('div', 'pg-count__mach', '<img src="' + IMG + 'cv-70-uv-mg-ir-mixed-value-counter.png" alt="" decoding="async" draggable="false">' +
    '<svg viewBox="0 0 1000 1000" aria-hidden="true"><defs><filter id="pgcLed" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    '<rect x="690" y="453" width="32" height="33" rx="4" fill="#2a2a2b"/>' +
    '<g transform="translate(706 481) skewX(-7) translate(-706 -481)" font-family="\'Courier New\',monospace" font-size="31" font-weight="700" text-anchor="middle">' +
    '<text x="706" y="481" fill="#3a1d1d">8</text><text class="pgc-led" x="706" y="481" fill="#ff2b22" filter="url(#pgcLed)">0</text></g></svg>');
  var led = mach.querySelector('.pgc-led');
  cvs.appendChild(mach);
  var front = el('div', 'pg-count__front', '<img src="' + IMG + 'cv-70-uv-mg-ir-mixed-value-counter.png" alt="" decoding="async" draggable="false">');
  front.style.clipPath = 'polygon(' + FRONT.split(' ').map(function (pt) { var a = pt.split(','); return a[0] / 10 + '% ' + a[1] / 10 + '%'; }).join(',') + ')';
  cvs.appendChild(front);
  var notes = texts.map(function (t, i) {
    var n = el('div', 'pg-count__note', '<span class="band"><b>0' + (i + 1) + '</b><span class="tag"></span></span>');
    n.style.backgroundImage = 'url("' + IMG + NOTES[i % NOTES.length] + '")';
    n.setAttribute('aria-hidden', 'true'); n.querySelector('.tag').textContent = t;
    cvs.appendChild(n); return n;
  });

  /* ---- the design canvas ---- */
  var G = null, S = 1, mobile = false;
  function geo(m) {
    var g = m
      ? { W: 430, H: 750, k: 0.66, mcx: 215, my: -64, nw: 200, nh: 84, titleY: 6, ctaH: 62, ctaGap: 44, inset: 74, fs: 14,
          cols: [108, 322], rows: [457, 553], sa: 0.5 }                           // phones: the four notes in a 2 x 2 grid under the machine
      : { W: 1300, H: 700, k: 0.95, mcx: 650, my: -129, nw: 340, nh: 142, titleY: 0, ctaH: 80, ctaGap: 52, inset: 84, fs: 20,
          cols: [192, 1108], rows: [225, 470], sa: 0.47 };                         // desktop: the machine in the middle, notes at its four corners
    g.X = function (sx) { return g.mcx + (sx - 500) * g.k; };
    g.Y = function (sy) { return g.my + sy * g.k; };
    g.sx = g.X(SLOT[0]); g.sy = g.Y(SLOT[1]); g.ox = g.X(OUTP[0]); g.oy = g.Y(OUTP[1]);
    g.slotAt = function (x) { return g.sy + (x - g.sx) * TS; };        // the slot line at screen x
    g.stY = g.sy - g.nh * g.sa / 2 - 6;                                 // a note just clear of the slot
    g.inY = g.stY + g.nh * g.sa * 0.62;                                 // a note resting in the hopper: only its upper ~40% shows above the lip
    g.aEnd = g.sy + g.nh * g.sa / 2 + 8;                                // fully inside
    g.rx = g.X(STK[0]); g.ry = g.Y(STK[1]); g.edgeY = g.Y(EDGE);        // EDGE: top of the pocket's front edges, where a note tips over                             // a counted note at rest in the front pocket
    g.cavAt = function (x) { var a = g.X(CAV_TOP[0]), b = g.X(CAV_TOP[2]); return lerp(g.Y(CAV_TOP[1]), g.Y(CAV_TOP[3]), (x - a) / (b - a)); };
    // alternately left and right: 1 top-left, 2 top-right, 3 bottom-left, 4 bottom-right (centre of the note)
    g.land = [[0, 0], [1, 0], [0, 1], [1, 1]].map(function (cr) { return { x: g.cols[cr[0]], y: g.rows[cr[1]] }; });
    g.ctaY = Math.max(g.rows[1] + g.nh / 2, g.Y(705)) + g.ctaGap + g.ctaH / 2;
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
    [mach, front].forEach(function (m) { m.style.left = (G.mcx - 500 * G.k) + 'px'; m.style.top = G.my + 'px'; m.style.width = m.style.height = 1000 * G.k + 'px'; });
    notes.forEach(function (n) {
      n.style.width = G.nw + 'px'; n.style.height = G.nh + 'px';
      var tag = n.querySelector('.tag'), fs = G.fs; tag.style.fontSize = fs + 'px';
      while (tag.scrollWidth > tag.clientWidth + 1 && fs > (mobile ? 8 : 11)) { fs -= 0.5; tag.style.fontSize = fs + 'px'; }
    });
    cta.style.left = G.mcx + 'px'; cta.style.top = (G.ctaY - G.ctaH / 2) + 'px';
    var tt = cvs.querySelector('.pg-count__title'); tt.style.top = G.titleY + 'px'; tt.style.fontSize = mobile ? '32px' : '52px';
  }

  /* ---- one frame for progress p; run = how much the page is being scrolled right now (0..1) ---- */
  var lastLed = '';
  function render(p, run, now) {
    var i, counted = 0, gone = 0, busy = 0;
    for (i = 0; i < N; i++) {
      var n = notes[i], c = (p - (T0 + i * CYC)) / CYC, x, y, sc, rot = 0, skew = SLOPE, z, clipB = 0, clipT = 0, show = true, flip = 0, piv = 0;
      counted += clamp((c - 0.28) / 0.12, 0, 1);
      if (c > 0 && c < 1) busy = 1;
      // 2026-12-04: the waiting notes stand IN the upper hopper (the gap between the two black guide rails), their lower part
      // sunk below the hopper line and cut off there, drawn over the machine body so they are not hidden behind it
      if (c < 0) {                                                       // waiting in the hopper: the next note in front, the rest behind it
        var d = Math.max(0, i - gone);
        x = G.sx + d * 3; y = G.inY - d * (mobile ? 3.5 : 5); sc = G.sa; z = 35 - i;
        clipB = clamp((y + G.nh * sc / 2 - G.slotAt(x)) / sc, 0, G.nh);
      } else if (c < 0.42) {                                             // pulled down into the hopper slot
        var u = ease(c / 0.42);
        x = G.sx; y = lerp(G.inY, G.aEnd, u); sc = G.sa; z = 36;
        clipB = clamp((y + G.nh * sc / 2 - G.slotAt(x)) / sc, 0, G.nh);
        show = clipB < G.nh - 0.5;
      } else if (c < 0.59) {                                             // out of the stacker wheels into the front pocket
        // as in a real counter (reference video): the note leaves the feed path lying almost flat under the stacker wheels, and the
        // wheel blades swing it DOWN about its top edge so it slaps upright onto the pile in the front pocket (accelerating, small rebound)
        var f = clamp((c - 0.42) / 0.14, 0, 1), hh = G.nh * G.sa / 2;
        flip = f < 1 ? 84 * (1 - f * f) : 7 * Math.sin(clamp((c - 0.56) / 0.03, 0, 1) * Math.PI);
        var ty = lerp(G.oy - G.nh * G.sa * 0.4 - hh, G.ry - hh, easeOut(f));          // the note's top edge, held by the wheels
        x = lerp(G.ox, G.rx, easeOut(f)); y = ty + hh;
        sc = G.sa; skew = lerp(SLOPE, STK_SKEW, easeOut(f)); z = 40 + i;
        var cosF = Math.max(0.05, Math.cos(flip * Math.PI / 180));
        clipT = clamp((G.cavAt(x) - ty) / (sc * cosF), 0, G.nh);
        show = c > 0.43 && clipT < G.nh - 0.5;
      } else {
        // then it tips FORWARD and falls onto the front edges of the pocket (face to the front / ground), leaning toward the side it
        // will go; then it slides off those edges and is carried left or right to its corner, where it stops with its point
        var L = G.land[i % 4], dir = L.x < G.rx ? -1 : 1, hh2 = G.nh * G.sa / 2, P = clamp((G.edgeY - (G.ry - hh2)) / G.sa, 0, G.nh);
        var tt = clamp((c - 0.59) / 0.08, 0, 1), tip = -TIP * tt * tt + (c > 0.67 ? Math.sin(clamp((c - 0.67) / 0.03, 0, 1) * Math.PI) * 10 : 0);   // falls faster and faster, small bounce on the edges
        var m = clamp((c - 0.7) / 0.25, 0, 1), e = ease(m), out = easeOut(clamp(m / 0.35, 0, 1));   // out: slid clear of the edges
        var sx0 = G.rx, sy0 = G.ry - out * G.nh * G.sa * 0.45;
        x = lerp(sx0, L.x, e); y = lerp(sy0, L.y, e) - Math.sin(m * Math.PI) * (mobile ? 40 : 70);
        sc = lerp(G.sa, 1, backOut(m)); skew = lerp(STK_SKEW, 0, e); z = 60 + i;
        flip = m > 0 ? -TIP * (1 - easeOut(clamp(m / 0.45, 0, 1))) : tip;
        piv = P * (1 - out);
        clipB = (G.nh - P) * (1 - out);
        rot = dir * 6 * Math.sin(Math.min(1, tt + m * 2) * Math.PI / 2) * (1 - e) + TILT[i % 4] * e * 0.6;
      }
      gone += clamp(c / 0.25, 0, 1);
      n.style.zIndex = z;
      var hf = (piv * sc - G.nh * sc / 2).toFixed(1);                     // the flip axis: piv px below the note's top edge
      n.style.transform = 'translate(' + (x - G.nw / 2).toFixed(1) + 'px,' + (y - G.nh / 2).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) skewY(' + skew.toFixed(2) + 'deg)' +
        (Math.abs(flip) > 0.05 ? ' translateY(' + hf + 'px) perspective(700px) rotateX(' + flip.toFixed(2) + 'deg) translateY(' + (-hf) + 'px)' : '') + ' scale(' + sc.toFixed(3) + ')';
      var back = Math.abs(flip) > 90; if (back !== n._back) { n.classList.toggle('is-back', back); n._back = back; }   // face down: its back shows
      n.style.filter = back ? 'brightness(0.86)' : flip > 1 ? 'brightness(' + (1 - 0.35 * Math.sin(Math.min(flip, 84) * Math.PI / 180)).toFixed(3) + ')' : '';
      n.style.clipPath = clipB > 0.5 ? 'inset(-4px -4px ' + clipB.toFixed(1) + 'px -4px)' : clipT > 0.5 ? 'inset(' + clipT.toFixed(1) + 'px -4px -4px -4px)' : 'none';
      n.style.opacity = show ? '1' : '0';
    }
    var cnt = String(Math.round(counted)); if (cnt !== lastLed) { led.textContent = cnt; lastLed = cnt; }
    var work = run * busy, mx = Math.sin(now / 24) * work * 0.8, my = Math.cos(now / 29) * work * 0.5;
    mach.style.transform = front.style.transform = 'translate(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px)';
    var q = easeOut(clamp((p - (T0 + N * CYC)) / 0.08, 0, 1));
    cta.style.opacity = q.toFixed(3);
    cta.style.transform = 'translate(-50%,' + ((1 - q) * 24).toFixed(1) + 'px) scale(' + (0.94 + 0.06 * backOut(q)).toFixed(3) + ')';
    cta.style.pointerEvents = q > 0.6 ? 'auto' : 'none';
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
    var want = clamp(Math.abs(prog - before) / dt * 2600, 0, 1);
    run += (want - run) * (1 - Math.exp(-dt / (want > run ? 60 : 240)));
    if (run < 0.003) run = 0;
    render(prog, run, now);
    if (prog !== tg || run > 0) raf = requestAnimationFrame(frame); else last = 0;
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
