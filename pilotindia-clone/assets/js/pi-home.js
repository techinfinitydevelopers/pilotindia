/* Home page reveals. IntersectionObserver, not a scroll handler, so nothing runs
   per frame. Honours prefers-reduced-motion by simply showing everything. */
(function () {
  var items = document.querySelectorAll('.pi-reveal');
  if (!items.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    for (var i = 0; i < items.length; i++) items[i].classList.add('is-in');
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  items.forEach(function (el) { io.observe(el); });

  /* Figures band: each number counts up from 0 the first time its cell is revealed. The markup already holds the
     final number, so with no JS (or reduced motion, handled above) it simply reads as is. */
  var counters = document.querySelectorAll('.pi-stat__n[data-count], .pi-ind__num[data-count]');
  if (counters.length) {
    var run = function (el) {
      var to = parseInt(el.getAttribute('data-count'), 10);
      if (!isFinite(to)) return;
      var sfx = el.getAttribute('data-suffix') || '';
      var t0 = null, dur = 1500;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))) + sfx;     // ease-out quart
        if (p < 1) requestAnimationFrame(step); else el.textContent = to + sfx;
      };
      el.textContent = '0' + sfx;
      requestAnimationFrame(step);
    };
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        run(e.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { el.textContent = '0' + (el.getAttribute('data-suffix') || ''); cio.observe(el); });
  }

  /* "What sits behind the product" — Expand OnHover List component
     (Matches Framer Expand-OnHover-List component)
     - Desktop: Hovering any card activates/opens it with smooth spring swoop.
     - Mobile/Touch: Tapping any card activates/opens it (accordion behavior).
     - Keyboard: Tab focus activates the focused card.
  */
  var capList = document.querySelector('.pi-cap__list');
  var caps = document.querySelectorAll('.pi-cap__list .pi-cap');
  if (caps.length) {
    /* phones / touch (2026-12-18): closed accordion, no auto-open, no reserved height, tap toggles */
    var capTouch = window.matchMedia && window.matchMedia('(max-width: 760px), (hover: none)').matches;
    function setActiveCard(targetCard) {
      for (var i = 0; i < caps.length; i++) {
        if (caps[i] === targetCard) {
          caps[i].classList.add('is-open');
        } else {
          caps[i].classList.remove('is-open');
        }
      }
    }

    /* Layout-shift guard (2026-12-07): the list is as tall as its tallest "one row open" state from the start, so rows
       opening / closing (auto-reveal, hover, tap) never push the sections below. Measured with transitions off. */
    function reserveCapH() {
      if (capTouch) { capList.style.minHeight = ''; return; }
      var prev = capList.querySelector('.pi-cap.is-open'), max = 0, was = capList.classList.contains('is-touched');
      capList.style.minHeight = '';
      capList.classList.add('is-measuring');
      /* 2026-12-08: measure as "touched", so row 1's untouched-state open look (CSS :not(.is-touched)) is not counted on top of the
         row being measured. Before this, two rows were open in the measurement and the list reserved ~145 px of blank space. */
      capList.classList.add('is-touched');
      for (var i = 0; i < caps.length; i++) { setActiveCard(caps[i]); max = Math.max(max, capList.offsetHeight); }
      setActiveCard(prev);
      if (!was) capList.classList.remove('is-touched');
      capList.offsetHeight;
      capList.classList.remove('is-measuring');
      if (max) capList.style.minHeight = max + 'px';
    }
    reserveCapH();
    window.addEventListener('load', reserveCapH);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveCapH);
    window.addEventListener('resize', function () { clearTimeout(reserveCapH.t); reserveCapH.t = setTimeout(reserveCapH, 150); });

    /* Nothing is open when the page loads. The first item opens by itself the moment the list is reached, so the
       section "unfolds" for the visitor instead of sitting open off screen; after that, hover / tap / focus take over. */
    var reduceCaps = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var revealed = false;
    function revealFirst() {
      if (revealed || capTouch) return;
      revealed = true;
      // leave it alone if the visitor already hovered or focused an item
      if (!capList.querySelector('.pi-cap.is-open')) setActiveCard(caps[0]);
    }
    if ('IntersectionObserver' in window && !reduceCaps) {
      var capIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          capIo.disconnect();
          setTimeout(revealFirst, 280);
        });
      }, { threshold: 0.45 });
      capIo.observe(capList);
    } else {
      revealFirst();
    }

    // the open row closes when the pointer leaves the list, or on a click / focus anywhere outside it
    capList.addEventListener('mouseleave', function () { if (capTouch) return; capList.classList.add('is-touched'); setActiveCard(null); });
    document.addEventListener('click', function (e) {
      if (capTouch) return;
      if (!e.target.closest || !e.target.closest('.pi-cap__list')) setActiveCard(null);
    });
    capList.addEventListener('focusout', function (e) {
      if (capTouch) return;
      if (!e.relatedTarget || !capList.contains(e.relatedTarget)) setActiveCard(null);
    });

    caps.forEach(function (card) {
      card.addEventListener('mouseenter', function () {
        if (capTouch) return;
        capList.classList.add('is-touched');
        setActiveCard(card);
      });

      card.addEventListener('click', function () {
        capList.classList.add('is-touched');
        if (capTouch && card.classList.contains('is-open')) { setActiveCard(null); return; }
        setActiveCard(card);
      });

      card.addEventListener('focus', function () {
        if (capTouch) return;
        capList.classList.add('is-touched');
        setActiveCard(card);
      });
    });
  }
})();

/* Product range, phones / touch / narrow (2026-12-18): vertical accordion. A tap on a closed card opens it (the open one closes);
   only the arrow on the open card follows the link. The open height is measured, so the card grows to exactly its content. */
(function () {
  var cards = document.querySelectorAll('.pi-exp .pi-exp__card');
  if (!cards.length || !window.matchMedia) return;
  var mq = window.matchMedia('(hover: none), (max-width: 900px)');
  function close(c) { c.classList.remove('is-open'); c.style.height = ''; c.removeAttribute('aria-expanded'); }
  function open(c) { c.classList.add('is-open'); c.setAttribute('aria-expanded', 'true'); }
  /* 2026-12-18: the card never navigates on a tap. A tap opens it (the open one closes) or closes it again; only the
     "View range" arrow on an open card follows the link. Capture phase, so nothing else can beat it to the click. */
  document.addEventListener('click', function (e) {
    if (!mq.matches || !e.target.closest) return;
    var c = e.target.closest('.pi-exp .pi-exp__card');
    if (!c) return;
    if (c.classList.contains('is-open') && e.target.closest('.pi-exp__go')) return;   // the arrow: go to the page
    e.preventDefault();
    if (c.classList.contains('is-open')) { close(c); return; }
    Array.prototype.forEach.call(cards, function (o) { if (o !== c) close(o); });
    open(c);
  }, true);
  function refit() { if (!mq.matches) Array.prototype.forEach.call(cards, close); }
  window.addEventListener('resize', function () { clearTimeout(refit.t); refit.t = setTimeout(refit, 150); });
  if (mq.addEventListener) mq.addEventListener('change', refit);
  window.addEventListener('load', refit);
})();

/* Hero figure deck: deal the top card off every few seconds.
   order[0] is the face-up card; dealing moves it to the end of the array. While the
   dealt card flies (CSS .is-dealt), the rest step up one place; when it lands it jumps,
   without a transition, to the hidden back slot and fades in on the next deal. Pauses
   on hover/focus, when the hero is off screen, and when the tab is hidden. Under
   reduced motion it never auto-plays, but click / Enter still advance it. */
(function () {
  var deck = document.querySelector('.pi-deck');
  if (!deck) return;
  var order = Array.prototype.slice.call(deck.querySelectorAll('.pi-deck__card'));
  if (order.length < 2) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var busy = false, hovering = false, inView = true, timer = null;

  function place(card, depth) {
    card.setAttribute('data-depth', String(depth));
    if (depth === 0) card.removeAttribute('aria-hidden');
    else card.setAttribute('aria-hidden', 'true');
  }

  function deal() {
    if (busy) return;
    var top = order.shift();
    order.push(top);

    if (reduce) { order.forEach(place); return; }

    busy = true;
    top.classList.add('is-dealt');
    order.forEach(function (c, d) { if (c !== top) place(c, d); });

    var landed = false;
    function land() {
      if (landed) return;
      landed = true;
      top.removeEventListener('animationend', land);
      top.classList.add('is-reset');
      top.classList.remove('is-dealt');
      place(top, order.length - 1);
      void top.offsetWidth;            // commit the jump before transitions return
      top.classList.remove('is-reset');
      busy = false;
    }
    top.addEventListener('animationend', land);
    setTimeout(land, 1000);            // background tabs may never fire animationend
  }

  function tick() { if (!hovering && inView && !document.hidden) deal(); }
  function start() { if (!reduce) { clearInterval(timer); timer = setInterval(tick, 3200); } }

  deck.addEventListener('mouseenter', function () { hovering = true; });
  deck.addEventListener('mouseleave', function () { hovering = false; });
  deck.addEventListener('focusin', function () { hovering = true; });
  deck.addEventListener('focusout', function () { hovering = false; });
  deck.addEventListener('click', function () { deal(); start(); });
  deck.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); deal(); start(); }
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(deck);
  }
  start();
})();

/* Blog section: hovering (or focusing) a post in the list swaps the big card on the left to that post: image, date,
   title, summary and link. Wide screens with a pointer only; on touch and on narrow screens the card stays on the newest
   post and each row is a plain link. */
(function () {
  var grid = document.querySelector('.pi-ins__grid');
  if (!grid) return;
  var feat = grid.querySelector('.pi-ins__feat');
  var rows = grid.querySelectorAll('.pi-ins__row');
  if (!feat || rows.length < 2) return;

  var link = feat.querySelector('.pi-ins__feat-link');
  var imgs = feat.querySelectorAll('.pi-ins__img img');
  var chip = feat.querySelector('.pi-ins__chip');
  var date = feat.querySelector('.pi-ins__date');
  var title = feat.querySelector('.pi-ins__ft');
  var ex = feat.querySelector('.pi-ins__ex');
  var wide = window.matchMedia ? window.matchMedia('(hover: hover) and (min-width: 901px)') : { matches: false };
  var current = grid.querySelector('.pi-ins__row.is-active') || rows[0];
  var timer = null;

  // warm the images once the pointer is anywhere near the section, so a swap never waits on the network
  var warmed = false;
  function warm() {
    if (warmed) return;
    warmed = true;
    for (var i = 0; i < rows.length; i++) { var im = new Image(); im.decoding = 'async'; im.src = rows[i].getAttribute('data-img'); }
  }
  grid.addEventListener('pointerenter', warm, { once: true });

  function show(row) {
    if (!wide.matches || row === current) return;
    current = row;
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('is-active', rows[i] === row);

    // image: fade the hidden layer in over the visible one
    var src = row.getAttribute('data-img') || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    var on = feat.querySelector('.pi-ins__img img.is-on');
    var off = imgs[0] === on ? imgs[1] : imgs[0];
    off.src = src;
    off.alt = row.getAttribute('data-t') || '';
    off.removeAttribute('aria-hidden');
    on.setAttribute('aria-hidden', 'true'); on.alt = '';
    off.classList.add('is-on');
    on.classList.remove('is-on');

    // text: dip, change, come back
    feat.classList.add('is-swap');
    clearTimeout(timer);
    timer = setTimeout(function () {
      link.setAttribute('href', row.getAttribute('href'));
      chip.textContent = row.getAttribute('data-n');
      date.textContent = row.getAttribute('data-date');
      title.textContent = row.getAttribute('data-t');
      ex.textContent = row.getAttribute('data-ex');
      feat.classList.remove('is-swap');
    }, 150);
  }

  rows.forEach(function (row) {
    row.addEventListener('mouseenter', function () { show(row); });
    row.addEventListener('focus', function () { show(row); });
  });
})();


// blog feature picture: the same picture, blurred, fills the frame behind the whole picture (nothing is cropped)
(function () {
  document.querySelectorAll('.pi-ins__img').forEach(function (box) {
    function sync() { var im = box.querySelector('img.is-on') || box.querySelector('img'); if (im && im.getAttribute('src')) box.style.setProperty('--pic', 'url("' + im.getAttribute('src') + '")'); }
    sync();
    if (window.MutationObserver) new MutationObserver(sync).observe(box, { subtree: true, attributes: true, attributeFilter: ['class', 'src'] });
  });
})();

// ---- closing band: a dashed arrow from the pointer to "Download catalogue", and a light that runs along the card's
// edge nearest the pointer (2026-10-16). The arrow follows the mouse; when the mouse rests its tail draws in to the
// head and it fades. Mouse only (no touch), and nothing at all with reduced motion.
(function () {
  var band = document.querySelector('.pi-close');
  var btn = band && band.querySelector('.pi-close__cta a, .pi-close a.pi-btn');
  if (!band || !btn || !window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'pi-close__arrow');
  svg.setAttribute('aria-hidden', 'true');
  var line = document.createElementNS(NS, 'path'), head = document.createElementNS(NS, 'path');
  line.setAttribute('class', 'pi-close__arrow-line');
  head.setAttribute('class', 'pi-close__arrow-head');
  svg.appendChild(line); svg.appendChild(head);
  var edge = document.createElement('span');
  edge.className = 'pi-close__edge';
  edge.setAttribute('aria-hidden', 'true');
  band.appendChild(edge); band.appendChild(svg);

  var GAP = 30, PAD = 12, MIN = 46;   // px: from the pointer to the tail, around the button, shortest arrow drawn
  var curve = null, t0 = 0, alpha = 0, idle = null, raf = 0, retract = null;
  function pt(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
  function draw() {
    raf = 0;
    if (!curve || alpha <= 0.01) { svg.style.opacity = '0'; return; }
    var p0 = curve[0], p1 = curve[1], p2 = curve[2];
    // the part of the curve from t0 to 1 (the tail shortens toward the head)
    var a = pt(pt(p0, p1, t0), pt(p1, p2, t0), t0), b = pt(p1, p2, t0);
    line.setAttribute('d', 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + 'Q' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1));
    var dx = p2.x - p1.x, dy = p2.y - p1.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, L = 11, s = Math.sin(0.5), c = Math.cos(0.5);
    var w1 = { x: p2.x - L * (ux * c - uy * s), y: p2.y - L * (uy * c + ux * s) }, w2 = { x: p2.x - L * (ux * c + uy * s), y: p2.y - L * (uy * c - ux * s) };
    head.setAttribute('d', 'M' + w1.x.toFixed(1) + ' ' + w1.y.toFixed(1) + 'L' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1) + 'L' + w2.x.toFixed(1) + ' ' + w2.y.toFixed(1));
    svg.style.opacity = String(alpha);
  }
  function queue() { if (!raf) raf = requestAnimationFrame(draw); }
  function aim(e) {
    var r = band.getBoundingClientRect(), br = btn.getBoundingClientRect();
    var cx = e.clientX - r.left, cy = e.clientY - r.top;
    band.style.setProperty('--mx', cx + 'px'); band.style.setProperty('--my', cy + 'px');
    var minx = br.left - r.left - PAD, maxx = br.right - r.left + PAD, miny = br.top - r.top - PAD, maxy = br.bottom - r.top + PAD;
    var tx = (minx + maxx) / 2, ty = (miny + maxy) / 2, dx = tx - cx, dy = ty - cy, len = Math.hypot(dx, dy) || 1;
    var ux = dx / len, uy = dy / len;
    // where the line from the pointer to the button's centre meets the padded button box
    var ax = ux ? Math.min((minx - cx) / ux, (maxx - cx) / ux) : -Infinity, ay = uy ? Math.min((miny - cy) / uy, (maxy - cy) / uy) : -Infinity;
    var hit = Math.max(ax, ay);
    if (!(hit - GAP > MIN)) { curve = null; alpha = 0; queue(); return; }   // too close, or on the button
    var p0 = { x: cx + ux * GAP, y: cy + uy * GAP }, p2 = { x: cx + ux * hit, y: cy + uy * hit };
    // a hand-drawn arc: the bend sits toward the corner (button x, pointer y), so from above the arrow leaves sideways
    // and sweeps down into the button, from below it swings in and up, from the side it is nearly straight
    var mx = (p0.x + p2.x) / 2, my = (p0.y + p2.y) / 2, k = 0.62;
    var p1 = { x: mx + (p2.x - mx) * k, y: my + (p0.y - my) * k };
    curve = [p0, p1, p2];
    if (retract) { cancelAnimationFrame(retract); retract = null; }
    t0 = 0; alpha = 1; queue();
    clearTimeout(idle); idle = setTimeout(rest, 420);
  }
  // the pointer has stopped: the tail runs into the head, then the arrow fades
  function rest() {
    var start = performance.now(), D = 520;
    (function step(now) {
      var k = Math.min(1, (now - start) / D), e = k * k * (3 - 2 * k);
      t0 = e * 0.92; alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; queue();
      retract = k < 1 ? requestAnimationFrame(step) : null;
    })(start);
  }
  band.addEventListener('pointermove', aim, { passive: true });
  band.addEventListener('pointerenter', function () { band.classList.add('is-hot'); });
  band.addEventListener('pointerleave', function () { band.classList.remove('is-hot'); clearTimeout(idle); rest(); });
})();

/* Industries: ONE line pulled sideways by the page scroll, techinfinity.io style (2026-12-04).
   The section is made tall, its .pi-ind__pin sticks for the length of it, and the track moves left by progress * travel: the
   first piece starts at the page gutter and the last one stops at the right gutter. Each .fx-gl word waits hidden until it
   reaches ~88% of the width, then twists in (.is-gl, CSS) while its letters scramble and resolve; scrolling back past it
   re-arms it. No script / reduced motion = no pin, the pieces wrap. */
(function () {
  var sec = document.querySelector('.pi-ind');
  if (!sec) return;
  var pin = sec.querySelector('.pi-ind__pin'), track = sec.querySelector('.pi-ind__track'), bar = sec.querySelector('.pi-ind__bar i'), gear = sec.querySelector('.fx-gear');
  var wrap = document.querySelector('.pi-home__wrap');
  if (!pin || !track) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var RATE = 5;                                      // px the line moves per px scrolled: higher = shorter section, less dead scroll (2.5 until 2026-12-08: the pinned stretch is now half as long)
  var travel = 0, span = 1, cur = 0, goal = 0, raf = 0, vw = 0, topOff = 0, secTop = 0, lastT = 0, padTop = 0;
  var gls = Array.prototype.map.call(track.querySelectorAll('.fx-gl'), function (el) {
    return { el: el, x: 0, w: 0, on: false, txt: el.getAttribute('data-scr') !== null ? el.textContent : null, t: 0 };
  });
  var fxs = Array.prototype.map.call(track.querySelectorAll('[data-fx]'), function (el) {
    return { el: el, kind: el.getAttribute('data-fx'), x: 0, w: 0, k: -1 };
  });
  /* spray drips (2026-12-07): placed from the letters themselves. Each letter is drawn on a canvas in the live font; ink that
     reaches the baseline is where paint would pool, so a drip (flare, neck, bead: see .fx-dr) runs down from exactly there. */
  function buildDrips(el) {
    var host = el.querySelector('.fx-spray__drips'), src = el.querySelector('.fx-spray__paint');
    if (!host || !src || !src.firstChild || !el.offsetWidth) return;
    try {
      var S = 180, cs = getComputedStyle(src), fs = parseFloat(cs.fontSize), txt = src.firstChild.nodeValue;
      var cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), w, h;
      cv.width = w = Math.ceil(S * 1.6); cv.height = h = Math.ceil(S * 1.7);
      var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + S + 'px ' + cs.fontFamily;
      cx.font = font;
      var fd = cx.measureText('x').fontBoundingBoxDescent;
      if (!(fd > 0)) return;
      var R = el.getBoundingClientRect(), sc = R.width / el.offsetWidth || 1, W = R.width / sc / fs;
      var rg = document.createRange(), cand = [], X0 = S * 0.3, YB = Math.round(S * 1.1), i, x, y, r;
      for (i = 0; i < txt.length; i++) {
        var ch = txt.charAt(i);
        if (/s/.test(ch)) continue;
        rg.setStart(src.firstChild, i); rg.setEnd(src.firstChild, i + 1);
        var rc = rg.getBoundingClientRect();
        cx.clearRect(0, 0, w, h); cx.font = font; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#000'; cx.fillText(ch, X0, YB);
        var d = cx.getImageData(0, 0, w, h).data, low = -1;
        for (y = h - 1; y >= 0 && low < 0; y--) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 140) { low = y; break; }
        if (low < 0) continue;
        var row = low - Math.round(S * 0.03), runs = [], a = -1;
        for (x = 0; x <= w; x++) {
          var on = x < w && d[(row * w + x) * 4 + 3] > 140;
          if (on && a < 0) a = x; else if (!on && a >= 0) { runs.push([a, x - 1]); a = -1; }
        }
        var baseEm = (rc.bottom - R.top) / sc / fs - fd / S;
        for (r = 0; r < runs.length; r++) {
          var x0 = runs[r][0], x1 = runs[r][1], bot = row;
          for (y = h - 1; y > row; y--) { var hit = false; for (x = x0; x <= x1; x++) if (d[(y * w + x) * 4 + 3] > 140) { hit = true; break; } if (hit) { bot = y; break; } }
          cand.push({ x: (rc.left - R.left) / sc / fs + ((x0 + x1) / 2 - X0) / S, w: (x1 - x0) / S, y: baseEm + (bot - YB) / S - 0.012 });
        }
      }
      cand.sort(function (p, q) { return p.x - q.x; });
      var GAP = [0.85, 0.62, 0.98, 0.72], LEN = [0.62, 0.4, 0.86, 0.5, 0.72, 0.36], NECK = [1, 0.8, 0.95, 0.72, 0.9, 0.78];
      var out = '', last = -9, n = 0, c, best;
      for (i = 0; i < cand.length; i++) {
        c = cand[i];
        if (c.x < 0.3 || c.x > W - 0.3 || c.x < last + GAP[n % GAP.length]) continue;
        best = c;                                           // within the next 0.4em of letters, the narrowest stroke (a stem, not a bowl)
        for (var j = i + 1; j < cand.length && cand[j].x < c.x + 0.4; j++) if (cand[j].w < best.w) best = cand[j];
        var at = Math.min(0.78, (best.x / W + 0.15) / 1.12), wn = Math.min(0.072, Math.max(0.038, best.w * 0.48)) * NECK[n % NECK.length];
        out += '<i class="fx-dr" style="--x:' + best.x.toFixed(3) + 'em;--y:' + best.y.toFixed(3) + 'em;--at:' + at.toFixed(3) + ';--w:' + wn.toFixed(3) + 'em;--len:' + LEN[n % LEN.length] + 'em"><b></b></i>';
        last = best.x; n++;
      }
      host.innerHTML = out;
    } catch (e) { /* no drips rather than wrong ones */ }
  }
  var sprays = Array.prototype.filter.call(track.querySelectorAll('[data-fx="spray"]'), Boolean);
  function dripAll() { sprays.forEach(buildDrips); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dripAll); else dripAll();

  var GLYPHS = '#%&/\\<>_=+*?!$@{}[]01';

  function scramble(g) {
    if (!g.txt) return;
    var t0 = performance.now(), dur = 620, src = g.txt, my = ++g.t;
    // pin the word's width while its letters scramble, so neighbours do not jump (layout shift)
    g.el.style.width = g.el.offsetWidth + 'px'; g.el.style.whiteSpace = 'nowrap'; g.el.style.textAlign = 'left';
    (function tick(now) {
      if (my !== g.t) return;
      var k = Math.min(1, (now - t0) / dur), out = '';
      for (var i = 0; i < src.length; i++) {
        var c = src[i];
        out += (c === ' ' || i < k * src.length) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      g.el.textContent = out;
      if (k < 1) requestAnimationFrame(tick); else { g.el.textContent = src; g.el.style.width = g.el.style.whiteSpace = g.el.style.textAlign = ''; }
    })(t0);
  }

  function measure() {
    sec.classList.add('is-on');
    sec.style.height = ''; sec.style.paddingTop = '';
    track.style.transform = 'none';
    var gut = 24;
    if (wrap) { var cs = getComputedStyle(wrap), wr = wrap.getBoundingClientRect(); gut = Math.max(16, wr.left + (parseFloat(cs.paddingLeft) || 0)); }
    sec.style.setProperty('--ind-gut', gut + 'px');
    vw = pin.clientWidth;
    travel = Math.max(0, track.scrollWidth - vw);
    if (travel < 4) { sec.classList.remove('is-on'); gls.forEach(function (g) { g.el.classList.remove('is-wait', 'is-gl'); }); return; }
    var tr = track.getBoundingClientRect();
    gls.forEach(function (g) { var r = g.el.getBoundingClientRect(); g.x = r.left - tr.left; g.w = r.width; });
    fxs.forEach(function (o) { var r = o.el.getBoundingClientRect(); o.x = r.left - tr.left; o.w = r.width; o.k = -1; });
    span = travel / RATE;
    /* the band sits just below the centre of the viewport while it is pinned, so the screen is not empty above or below it */
    topOff = Math.max(0, (window.innerHeight - pin.offsetHeight) / 2 + Math.min(48, window.innerHeight * 0.055));   // 2026-12-18: a little below centre, clear of the nav pill
    pin.style.top = topOff + 'px';
    /* blue air above the band when the section arrives (2026-12-18): the band no longer starts flush with the top edge of the blue;
       it begins this far down and settles at its pinned height (topOff) as the page scrolls */
    padTop = Math.max(topOff, 64);
    sec.style.paddingTop = padTop + 'px';
    sec.style.height = (pin.offsetHeight + span + padTop) + 'px';
    secTop = sec.getBoundingClientRect().top + window.pageYOffset;   // cached so the scroll handler reads no layout
    update();
    paint();
  }

  function paint() {
    var dx = -cur * travel;
    track.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,0,0)';
    if (bar) bar.style.transform = 'scaleX(' + cur.toFixed(4) + ')';
    if (gear) gear.style.setProperty('--turn', (cur * 540).toFixed(1) + 'deg');   // the count's gear turns with the line
    // spray: painted while the word crosses from ~92% to ~35% of the width; shred: cut up from ~45% until its left edge leaves
    for (var q = 0; q < fxs.length; q++) {
      var o = fxs[q], l = o.x + dx, k;
      if (o.kind === 'spray') k = (vw * 0.92 - l) / Math.max(1, vw * 0.57);
      else k = (vw * 0.45 - l) / Math.max(1, vw * 0.45);
      k = Math.min(1, Math.max(0, k));
      if (Math.abs(k - o.k) > 0.001) { o.k = k; o.el.style.setProperty('--k', k.toFixed(4)); }
    }
    for (var i = 0; i < gls.length; i++) {
      var g = gls[i], left = g.x + dx;
      if (!g.on && left < vw * 0.88) {                // arrived: twist in + scramble
        g.on = true; g.el.classList.remove('is-wait'); g.el.classList.add('is-gl'); scramble(g);
      } else if (g.on && left > vw * 1.02) {          // scrolled back out to the right: re-arm
        g.on = false; g.t++; if (g.txt) { g.el.textContent = g.txt; g.el.style.width = g.el.style.whiteSpace = g.el.style.textAlign = ''; } g.el.classList.remove('is-gl'); g.el.classList.add('is-wait');
      } else if (!g.on && !g.el.classList.contains('is-wait')) g.el.classList.add('is-wait');
    }
  }

  function update() {
    if (!sec.classList.contains('is-on')) return;
    goal = Math.min(1, Math.max(0, (window.pageYOffset + topOff - secTop - padTop) / span));
    if (!raf) { lastT = 0; raf = requestAnimationFrame(step); }
  }

  function step(now) {
    raf = 0;
    var dt = lastT ? Math.min(64, now - lastT) : 16.7;   // frame-rate independent easing
    lastT = now;
    cur += (goal - cur) * (1 - Math.exp(-dt / 70));
    if (Math.abs(goal - cur) < 0.0004) cur = goal; else raf = requestAnimationFrame(step);
    paint();
  }

  measure();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', function () { clearTimeout(measure.t); measure.t = setTimeout(measure, 120); });
  window.addEventListener('load', measure);
  // late fonts / images above can change the page height: keep the cached section top honest
  if (window.ResizeObserver) new ResizeObserver(function () { var t = sec.getBoundingClientRect().top + window.pageYOffset; if (Math.abs(t - secTop) > 1) { secTop = t; update(); } }).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
})();
