/* "Why professionals trust Pilot" as a note-counting scene (Office products page, 2026-11-27). Styles: assets/css/pg-count.css.
   The machine is Pilot's own C-10 counter, front view (assets/img/c10-front-counter.jpg, silhouette mask c10-front-mask.png; was the tilted CV-70 until 2026-12-08),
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
  var NOTES = ['pg-inr-500.jpg', 'pg-inr-200.png', 'pg-inr-50.jpg', 'pg-inr-100-new.png'];   // 2026-12-16: current Mahatma Gandhi (New) series (RBI images). Corners: 1 top-left = 500, 2 top-right = 200, 3 bottom-left = 50, 4 bottom-right = 100 (order set by the user)
  var ASP = [2.386, 2.339, 2.358, 2.358];                              // width / height of each note image: every note is shown whole, never cropped (2026-12-04, v24)

  var N = texts.length, T0 = 0.04, CYC = 0.21, TAIL = 6.6;           // the stack is in the hopper from the start; note i is fed from T0 + i*CYC
  // 2026-12-04 (c), how a real counter runs: the bundle stands in the top hopper; the feed roller pulls the front note down; it is
  // counted; the stacker wheels drop it into the front pocket. Then the note is taken out of the pocket and travels left or right
  // (alternately) to its corner, where it stops with its point on the band.
  var STK = [498, 816], STK_SKEW = 0, REST_SKEW = 0, RIGHT_UP = 0, CAV_TOP = [352, 555, 649, 555]; // rest of a counted note in the front pocket; top edge of the stacker cavity
  var FRONT = '0,968 0,882 254,882 322,760 423,757 455,882 543,882 568,758 679,757 744,882 1000,882 1000,968';   // the pocket's front supports (drawn over the notes)
  var SLOPE = 0, TS = Math.tan(SLOPE * Math.PI / 180);             // the hopper's front lip runs down to the right at about 18 degrees (measured on the photo)
  var TILT = [-2.2, 1.8, 2.0, -1.6], EDGE = 856, LEAN = 16, BEND = 10, K = 8;   // v24: only a slight lean (LEAN deg) and a slight curl (BEND deg at each end, K strips)          // a counted note leans forward LEAN degrees against the pocket's front edges (photo y EDGE)

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function smooth(t) { return t * t * t * (t * (t * 6 - 15) + 10); }   // smootherstep: no jolt at either end
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---- the counter photo, measured in its own 1000 x 1000 pixels: body x 218-782 / y 294-705; feed slot (620,382) along the hopper
     guide; front stacker (notes come out) about (400,470); red count digit of the side display about (705,470) ---- */
  var SLOT = [498, 205], OUTP = [498, 600];                          // SLOT: middle of the hopper's front lip, (496,319)-(673,378)
  /* 2026-12-08: the FRONT view of Pilot's C-10 counter (photo assets/img/c10-front-counter.jpg, untouched; its silhouette is the mask c10-front-mask.png,
     see pg-count.css). Frame = 1000 units wide; the photo is 2306 x 2160 so it sits 31.65 units down. Notes go into the hopper at the top, come out
     under the two stacker wheels into the front pocket; the count shows on the machine's own LCD. */
  var mach = el('div', 'pg-count__mach', '<img src="' + IMG + 'c10-front-counter.jpg" alt="" decoding="async" draggable="false">' +
    '<svg viewBox="0 0 1000 1000" aria-hidden="true"><g font-family="Courier New, monospace" font-weight="700" text-anchor="end">' +
        '<text class="pgc-led" x="474" y="372" font-size="76" fill="#243322" opacity=".92">0</text></g></svg>');
  var led = mach.querySelector('.pgc-led');
  cvs.appendChild(mach);
  var front = el('div', 'pg-count__front', '<img src="' + IMG + 'c10-front-counter.jpg" alt="" decoding="async" draggable="false">');
  front.style.clipPath = 'polygon(' + FRONT.split(' ').map(function (pt) { var a = pt.split(','); return a[0] / 10 + '% ' + a[1] / 10 + '%'; }).join(',') + ')';
  cvs.appendChild(front);
  var notes = texts.map(function (t, i) {
    var n = el('div', 'pg-count__note', '<span class="bend"></span>'), url = 'url("' + IMG + NOTES[i % NOTES.length] + '")';
    n.style.backgroundImage = url; n.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < K; k++) { var st = el('i', 's'); st.style.backgroundImage = url; n.firstChild.appendChild(st); }
    n._s = [].slice.call(n.querySelectorAll('.s')); n._bent = 0;
    cvs.appendChild(n); return n;
  });
  // the bend: a displacement map that pushes the note's right end down in proportion to x squared (scale set per frame)
  var SVGNS = 'http://www.w3.org/2000/svg';
  var bendSvg = document.createElementNS(SVGNS, 'svg');
  bendSvg.setAttribute('width', '0'); bendSvg.setAttribute('height', '0'); bendSvg.setAttribute('aria-hidden', 'true'); bendSvg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  var MAPURI = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="10" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="rgb(128,0,0)"/><stop offset=".25" stop-color="rgb(120,0,0)"/><stop offset=".5" stop-color="rgb(96,0,0)"/><stop offset=".75" stop-color="rgb(56,0,0)"/><stop offset="1" stop-color="rgb(0,0,0)"/></linearGradient></defs><rect width="100" height="10" fill="url(#g)"/></svg>');
  bendSvg.innerHTML = '<filter id="pgBend" filterUnits="userSpaceOnUse" x="0" y="-90" width="340" height="420" color-interpolation-filters="sRGB"><feImage href="' + MAPURI + '" x="0" y="-90" width="340" height="420" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="0" xChannelSelector="G" yChannelSelector="R"/></filter>';
  cvs.appendChild(bendSvg);
  var bendMap = bendSvg.querySelector('feDisplacementMap');
  var tags = texts.map(function (t, i) {                              // the four points: a label above each landed note, never over it
    var g = el('div', 'pg-count__tag', '<b>0' + (i + 1) + '</b><span class="tag"></span>');
    g.setAttribute('aria-hidden', 'true'); g.querySelector('.tag').textContent = t;
    cvs.appendChild(g); return g;
  });

  /* ---- the design canvas ---- */
  var G = null, S = 1, mobile = false;
  function geo(m) {
    var g = m
      ? { W: 430, H: 860, k: 0.37, mcx: 215, my: 90, nw: 200, nh: 100, titleY: 6, ctaH: 62, ctaGap: 44, inset: 74, fs: 14,
          cols: [108, 322], rows: [548, 700], sa: 0.5, tagH: 38, tagGap: 8 }                           // phones: the four notes in a 2 x 2 grid under the machine (2026-12-16: machine up 20, grid down 18: the top notes' labels overlapped the machine's lower edge)
      : { W: 1300, H: 716, k: 0.5, mcx: 650, my: 94, nw: 340, nh: 170, titleY: 0, ctaH: 80, ctaGap: 52, inset: 84, fs: 20,
          cols: [192, 1108], rows: [232, 482], sa: 0.47, tagH: 40, tagGap: 12 };                         // desktop: the machine in the middle, notes at its four corners
    g.X = function (sx) { return g.mcx + (sx - 500) * g.k; };
    g.Y = function (sy) { return g.my + sy * g.k; };
    g.sx = g.X(SLOT[0]); g.sy = g.Y(SLOT[1]); g.ox = g.X(OUTP[0]); g.oy = g.Y(OUTP[1]);
    g.slotAt = function (x) { return g.sy + (x - g.sx) * TS; };        // the slot line at screen x
    g.inY = function (h) { return g.sy - h * g.sa / 2 - 6 + h * g.sa * 0.62; };   // a note resting in the hopper: only its upper ~40% shows above the lip
    g.aEnd = function (h) { return g.sy + h * g.sa / 2 + 8; };                    // fully inside (h = that note's height)
    g.rx = g.X(STK[0]); g.ry = g.Y(STK[1]); g.edgeY = g.Y(EDGE);        // EDGE: top of the pocket's front edges, where a note tips over                             // a counted note at rest in the front pocket
    g.cavAt = function (x) { var a = g.X(CAV_TOP[0]), b = g.X(CAV_TOP[2]); return lerp(g.Y(CAV_TOP[1]), g.Y(CAV_TOP[3]), (x - a) / (b - a)); };
    // alternately left and right: 1 top-left, 2 top-right, 3 bottom-left, 4 bottom-right (centre of the note)
    g.land = [[0, 0], [1, 0], [0, 1], [1, 1]].map(function (cr) { return { x: g.cols[cr[0]], y: g.rows[cr[1]] }; });
    g.ctaY = Math.max(g.rows[1] + g.nh / 2 + 4, g.Y(968)) + g.ctaGap + g.ctaH / 2;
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
    notes.forEach(function (n, i) {
      var h = Math.round(G.nw / ASP[i % ASP.length]), sh = h / K;
      n._h = h; n.style.width = G.nw + 'px'; n.style.height = h + 'px';
      n._s.forEach(function (st, k) {
        st.style.width = G.nw + 'px'; st.style.height = (sh + (k < K - 1 ? 1 : 0)).toFixed(2) + 'px';
        st.style.backgroundSize = G.nw + 'px ' + h + 'px'; st.style.backgroundPosition = '0 ' + (-k * sh).toFixed(2) + 'px';
      });
      var g = tags[i], tag = g.querySelector('.tag'), fs = G.fs;
      g.style.width = G.nw + 'px'; g.style.height = G.tagH + 'px'; tag.style.fontSize = fs + 'px'; g.style.transformOrigin = '50% ' + (G.tagH + h / 2) + 'px';
      if (mobile) {                                                       // phones: a long point may take two lines (2026-12-08)
        tag.style.whiteSpace = 'normal'; tag.style.lineHeight = '1.05'; tag.style.fontSize = (fs = 12.5) + 'px';
        while (tag.scrollHeight > tag.clientHeight + 1 && fs > 9) { fs -= 0.5; tag.style.fontSize = fs + 'px'; }
      } else {
        tag.style.whiteSpace = ''; tag.style.lineHeight = '';
        while (tag.scrollWidth > tag.clientWidth + 1 && fs > 11) { fs -= 0.5; tag.style.fontSize = fs + 'px'; }
      }
    });
    cta.style.left = G.mcx + 'px'; cta.style.top = (G.ctaY - G.ctaH / 2) + 'px';
    var tt = cvs.querySelector('.pg-count__title'); tt.style.top = G.titleY + 'px'; tt.style.fontSize = mobile ? '32px' : '52px';
  }

  /* ---- one frame for progress p; run = how much the page is being scrolled right now (0..1) ---- */
  var lastLed = '';
  function render(p, run, now) {
    var i, counted = 0, gone = 0, busy = 0;
    for (i = 0; i < N; i++) {
      var n = notes[i], NH = n._h, c = (p - (T0 + i * CYC)) / CYC, x, y, sc, rot = 0, skew = SLOPE, z, clipB = 0, clipT = 0, show = true, swing = 0, lean = 0, piv = 0, bend = 0, tagA = 0, droop = 0;
      counted += clamp((c - 0.28) / 0.12, 0, 1);
      if (c > 0 && c < 1) busy = 1;
      // 2026-12-04: the waiting notes stand IN the upper hopper (the gap between the two black guide rails), their lower part
      // sunk below the hopper line and cut off there, drawn over the machine body so they are not hidden behind it
      if (c < 0) {                                                       // waiting in the hopper: the next note in front, the rest behind it
        var d = Math.max(0, i - gone);
        x = G.sx + d * 3; y = G.inY(NH) - d * (mobile ? 3.5 : 5); sc = G.sa; z = 35 - i;
        clipB = clamp((y + NH * sc / 2 - G.slotAt(x)) / sc, 0, NH);
      } else if (c < 0.42) {                                             // pulled down into the hopper slot
        var u = ease(c / 0.42);
        x = G.sx; y = lerp(G.inY(NH), G.aEnd(NH), u); sc = G.sa; z = 36;
        clipB = clamp((y + NH * sc / 2 - G.slotAt(x)) / sc, 0, NH);
        show = clipB < NH - 0.5;
      } else {
        // ONE continuous flow (2026-12-04, v23): the stacker wheels swing the note down out of the machine (reference video), it comes
        // out already leaning toward the pocket's front edge and rests against it for a moment, then glides on a curve, left or right,
        // to its corner, turning face-on and growing as it goes. No pauses, no flips, no bounces.
        var u = clamp((c - 0.42) / 0.54, 0, 1), hh = NH * G.sa / 2;
        var L = G.land[i % 4], dir = L.x < G.rx ? -1 : 1;
        var ax = smooth(clamp(u / 0.36, 0, 1));                           // out of the wheels into the pocket
        var bx = clamp((u - 0.38) / 0.62, 0, 1), e = smooth(bx);          // the glide to the corner
        var P = clamp((G.edgeY - (G.ry - hh)) / G.sa, 0, NH);            // the front edge, in note px from its top
        swing = 80 * (1 - ax);
        lean = -LEAN * smooth(clamp((u - 0.16) / 0.24, 0, 1)) * (1 - smooth(clamp((bx - 0.05) / 0.55, 0, 1)));
        piv = P; bend = Math.max(-lean / LEAN, 0.75 * Math.sin(Math.PI * clamp(u / 0.36, 0, 1)));   // 2026-12-08: level left to right; a symmetric bow (top to bottom) while it falls, like paper
        droop = 0;                 // 2026-12-07: the note visibly bends (right end drooping) as it comes down out of the wheels
        // position: wheels -> pocket, then a quadratic curve that rises clear of the edge and comes down at the corner
        var px = lerp(G.ox, G.rx, ax), py = lerp(G.oy - NH * G.sa * 0.4, G.ry, ax);
        var cx = lerp(G.rx, L.x, 0.88), cy = Math.min(G.ry, L.y + (mobile ? 40 : 70));   // 2026-12-08: slides out sideways at the pocket's height first, then lifts to the corner (no arc over the display)
        var q0 = (1 - e) * (1 - e), q1 = 2 * (1 - e) * e, q2 = e * e;
        x = bx > 0 ? q0 * px + q1 * cx + q2 * L.x : px; y = bx > 0 ? q0 * py + q1 * cy + q2 * L.y : py;
        sc = lerp(G.sa, 1, e); skew = bx > 0 ? lerp(REST_SKEW, 0, e) : lerp(lerp(SLOPE, STK_SKEW, clamp(ax * 3, 0, 1)), REST_SKEW, smooth(clamp((ax - 0.4) / 0.5, 0, 1)));   // v27: slanted like the cavity rim only while it is still being cut by it, then almost parallel to the screen
        rot = dir * 7 * Math.sin(Math.PI * e) + TILT[i % 4] * e * 0.6 - RIGHT_UP * (1 - smooth(clamp(u / 0.7, 0, 1)));   // 2026-12-07: RIGHT_UP < 0 = the LEFT end is raised and the right end leads (pulled out from the right), easing level
        if (bx > 0) { z = 60 + i; clipB = (NH - P) * (1 - smooth(clamp(bx / 0.3, 0, 1))); tagA = smooth(clamp((bx - 0.1) / 0.3, 0, 1)); }   // in front now; the part behind the edge slides up into view
        else {
          z = 40 + i;
          var ty = y - hh, cosS = Math.max(0.05, Math.cos(swing * Math.PI / 180));
          clipT = clamp((G.cavAt(x) - ty) / (G.sa * cosS), 0, G.nh);
          show = c > 0.43 && (NH - clipT) * sc > 3;
        }
      }
      gone += clamp(c / 0.25, 0, 1);
      n.style.zIndex = z;
      var H2 = NH * sc / 2, ef = (piv * sc - H2).toFixed(1);           // swing about the top edge, lean about the front edge
      var tf = ' rotate(' + rot.toFixed(2) + 'deg) skewY(' + skew.toFixed(2) + 'deg)' +
        (swing > 0.05 ? ' translateY(' + (-H2).toFixed(1) + 'px) perspective(700px) rotateX(' + swing.toFixed(2) + 'deg) translateY(' + H2.toFixed(1) + 'px)' : '') +
        (lean < -0.05 ? ' translateY(' + ef + 'px) perspective(520px) rotateX(' + lean.toFixed(2) + 'deg) translateY(' + (-ef) + 'px)' : '') + ' scale(' + sc.toFixed(3) + ')';
      var nx = (x - G.nw / 2).toFixed(1), ny = y - NH / 2;
      n.style.transform = 'translate(' + nx + 'px,' + ny.toFixed(1) + 'px)' + tf;
      var fl = swing > 1 ? 'brightness(' + (1 - 0.35 * Math.sin(swing * Math.PI / 180)).toFixed(3) + ')' : lean < -1 ? 'brightness(' + (1 + 0.06 * Math.sin(-lean * Math.PI / 180)).toFixed(3) + ')' : '';
      if (bend > 0.03) {                                                // a slight curl: the note is drawn as K thin strips, each tipped a little more than the last
        var B = BEND * bend, hs = NH / K, acc = 0, ys = [], as = [], k, a;
        for (k = 0; k < K; k++) { a = B * (2 * k / (K - 1) - 1); as.push(a); ys.push(acc); acc += hs * Math.cos(a * Math.PI / 180); }
        var off = (NH - acc) / 2;
        for (k = 0; k < K; k++) {
          n._s[k].style.transform = 'translateY(' + (ys[k] + off).toFixed(2) + 'px) perspective(700px) rotateX(' + as[k].toFixed(2) + 'deg)';
          n._s[k].style.filter = 'brightness(' + (1 - 0.1 * Math.sin(as[k] * Math.PI / 180)).toFixed(3) + ')';
        }
        if (!n._bent) { n.classList.add('is-bend'); n._bent = 1; }
        fl += ' drop-shadow(0 12px 10px rgba(17,17,20,0.28))';
      } else if (n._bent) { n.classList.remove('is-bend'); n._bent = 0; }
      if (droop > 0.02) { fl = 'url(#pgBend) ' + fl; bendMap.setAttribute('scale', (74 * droop).toFixed(1)); }   // SVG warp: right end sags, left end stays up
      n.style.filter = fl;
      n.style.clipPath = clipB > 0.5 ? 'inset(-4px -4px ' + clipB.toFixed(1) + 'px -4px)' : clipT > 0.5 ? 'inset(' + clipT.toFixed(1) + 'px -4px -4px -4px)' : 'none';
      n.style.opacity = show ? '1' : '0';
      var tg = tags[i];                                                   // the point sits on top of its note (never over it), fading in as the note arrives
      tg.style.opacity = tagA.toFixed(3);
      if (tagA > 0.001) tg.style.transform = 'translate(' + nx + 'px,' + (ny - G.tagH).toFixed(1) + 'px)' + tf;   // same chain and pivot as the note: it stays stuck to the note's top edge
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
    var step = (tg - prog) * (1 - Math.exp(-dt / 210)), cap = 0.0065 * Math.min(dt, 20) / 16.7;   // a small step a frame at most
    prog += clamp(step, -cap, cap); if (Math.abs(tg - prog) < 0.0004) prog = tg;
    var want = clamp(Math.abs(prog - before) / dt * 3400, 0, 1);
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
