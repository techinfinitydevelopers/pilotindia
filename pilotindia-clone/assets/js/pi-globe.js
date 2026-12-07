/* About Us: export globe. Dotted orthographic globe on <canvas>, India at the centre to start with, animated arcs to every export
   country. The globe REVOLVES a full 360 degrees about its own axis: it turns by itself, slowly and for ever, and you can grab
   it with the mouse (or a finger) and spin it either way; let go and it keeps turning with the momentum you gave it, then
   settles back into its slow turn. Dragging up or down tilts it a little (mouse only; on a phone vertical drags still scroll
   the page) and it eases back to its resting tilt. Land and borders come from world-countries.json (Natural Earth 10m countries, India point-of-view, built by tools/build-globe-geo.mjs); India is filled gold. Without JS /
   canvas the pills inside .pa-globe stay visible. Reduced motion: no automatic turning (dragging still works). */
(function () {
  var box = document.querySelector('.pa-globe');
  if (!box) return;
  var cv = box.querySelector('canvas');
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D2R = Math.PI / 180;
  var INDIA = { n: 'India', lon: 78.0, lat: 21.0 };
  var DEST = [
    { n: 'Africa', lon: 36.8, lat: -1.3, a: 'r' },
    { n: 'South Africa', lon: 28.0, lat: -26.2, a: 'r' },
    { n: 'Australia', lon: 151.2, lat: -33.9, a: 'r' },
    { n: 'Bangladesh', lon: 90.4, lat: 23.8, a: 'r' },
    { n: 'Cyprus', lon: 33.4, lat: 35.1, a: 'l' },
    { n: 'Israel', lon: 35.2, lat: 31.8, a: 'l' },
    { n: 'New Zealand', lon: 174.8, lat: -36.8, a: 'r' },
    { n: 'Philippines', lon: 121.0, lat: 14.6, a: 'r' },
    { n: 'Srilanka', lon: 79.9, lat: 6.9, a: 'r' },
    { n: 'Turkey', lon: 32.9, lat: 39.9, a: 'l' },
    { n: 'United Arab Emirates', lon: 55.3, lat: 25.2, a: 'l' }
  ];

  var acc = (getComputedStyle(box).getPropertyValue('--pa-acc') || '').trim() || '#F58634';
  var land = [];            // rings of points: [cos lat, sin lat, cos lon, sin lon]
  var W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
  var running = false, t0 = performance.now(), raf = 0, lastT = 0;

  /* ---------- the turning: Lc = the longitude facing us, P0 = the tilt (latitude at the centre) ---------- */
  var SPIN = 2 * Math.PI / 42;                 // automatic turn: one revolution in 42 s (eastward: the surface moves left to right)
  var P_REST = 18 * D2R, P_MAX = 62 * D2R;
  var Lc = INDIA.lon * D2R, P0 = P_REST;       // start with India in the middle
  var vL = 0, vP = 0;                          // momentum after a drag, radians per second
  var drag = null, idleAt = 0, hint = 1, cL = 1, sL = 0, cP = 1, sP = 0;

  /* ---------- compact country rings -> {pts, ind, c, r} (c = unit vector of the middle, r = cos of its widest reach) ---------- */
  function decodeCountries(data) {
    var out = [];
    data.c.forEach(function (c) {
      c.r.forEach(function (flat) {
        var pts = [], x = 0, y = 0, sx = 0, sy = 0, sz = 0;
        for (var i = 0; i < flat.length; i += 2) {
          x += flat[i]; y += flat[i + 1];
          var g = geo(x / 100, y / 100); pts.push(g);
          sx += g[0] * g[2]; sy += g[1]; sz += g[0] * g[3];
        }
        var m = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1, ex = sx / m, ey = sy / m, ez = sz / m, minDot = 1;
        for (var k = 0; k < pts.length; k++) { var g2 = pts[k]; var d = g2[0] * g2[2] * ex + g2[1] * ey + g2[0] * g2[3] * ez; if (d < minDot) minDot = d; }
        var cg = geo(Math.atan2(ez, ex) / D2R, Math.asin(Math.max(-1, Math.min(1, ey))) / D2R);
        out.push({ pts: pts, ind: c.n === 'India', g: cg, sr: minDot < 0.05 ? 2 : Math.sin(Math.acos(Math.min(1, minDot))) });
      });
    });
    return out;
  }

  /* (older topojson reader, unused now) */
  function decode(topo) {
    var sc = topo.transform.scale, tr = topo.transform.translate;
    var arcs = topo.arcs.map(function (a) {
      var x = 0, y = 0;
      return a.map(function (p) { x += p[0]; y += p[1]; return [x * sc[0] + tr[0], y * sc[1] + tr[1]]; });
    });
    function ring(idx) {
      var out = [];
      idx.forEach(function (i) {
        var a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
        for (var k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]);
      });
      return out;
    }
    var polys = [];
    topo.objects.land.geometries.forEach(function (g) {
      var list = g.type === 'Polygon' ? [g.arcs] : g.arcs;
      list.forEach(function (rings) { polys.push(rings.map(ring)); });
    });
    return polys;
  }

  /* ---------- projection (orthographic, about the globe's own axis) ---------- */
  function trig() { cL = Math.cos(Lc); sL = Math.sin(Lc); cP = Math.cos(P0); sP = Math.sin(P0); }
  function geo(lon, lat) { var l = lon * D2R, p = lat * D2R; return [Math.cos(p), Math.sin(p), Math.cos(l), Math.sin(l)]; }
  // screen-space unit vector of a geo point for the current turn and tilt
  function vecG(g) {
    var cdl = g[2] * cL + g[3] * sL, sdl = g[3] * cL - g[2] * sL;
    return [g[0] * sdl, cP * g[1] - sP * g[0] * cdl, sP * g[1] + cP * g[0] * cdl];
  }
  function vec(lon, lat) { return vecG(geo(lon, lat)); }
  function proj(v, r) { return [cx + v[0] * R * r, cy - v[1] * R * r, v[2]]; }
  function slerp(a, b, t) {
    var d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), om = Math.acos(d), so = Math.sin(om);
    if (so < 1e-5) return a;
    var f = Math.sin((1 - t) * om) / so, g = Math.sin(t * om) / so;
    return [a[0] * f + b[0] * g, a[1] * f + b[1] * g, a[2] * f + b[2] * g];
  }

  var gIndia = geo(INDIA.lon, INDIA.lat);
  DEST.forEach(function (d, i) {
    d.g = geo(d.lon, d.lat); d.ph = i * 0.13;
    d.om = Math.acos(Math.max(-1, Math.min(1, gIndia[0] * d.g[0] * (d.g[2] * gIndia[2] + d.g[3] * gIndia[3]) + gIndia[1] * d.g[1])));
  });

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.clientWidth; H = box.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    R = Math.min(W * 0.42, H * 0.43); cx = W / 2; cy = H / 2;
  }

  function label(text, dotX, dotY, side, alpha, tagY, tagW) {
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    var w = tagW || (ctx.measureText(text).width + 16), h = 22;
    var y = tagY !== undefined ? tagY : dotY;
    var lx = side === 'l' ? dotX - 10 - w : dotX + 10, ly = y - h / 2;

    // Leader line if tag is displaced vertically from its map dot
    if (Math.abs(y - dotY) > 3) {
      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = 'rgba(244,180,0,.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      var tagEdgeX = side === 'l' ? lx + w : lx;
      ctx.moveTo(dotX + (side === 'l' ? -5 : 5), dotY);
      ctx.lineTo(tagEdgeX, y);
      ctx.stroke();
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(45,45,45,.94)';
    ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(lx, ly, w, h, 11) : ctx.rect(lx, ly, w, h)); ctx.fill();
    ctx.strokeStyle = 'rgba(250,247,242,.28)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#FAF7F2'; ctx.textBaseline = 'middle'; ctx.fillText(text, lx + 8, y + 0.5);
    ctx.globalAlpha = 1;
  }

  function strokeLine(fn, n) {
    var open = false;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var p = proj(fn(i / n), 1);
      if (p[2] > 0) { open ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); open = true; } else open = false;
    }
    ctx.stroke();
  }

  // advance the turning by dt seconds: drag > momentum > automatic turn; the tilt eases back to its rest
  function step(dt) {
    if (drag) return;
    var now = performance.now();
    Lc += vL * dt; P0 += vP * dt;
    var k = Math.exp(-dt * 2.6); vL *= k; vP *= k;                        // the momentum dies away
    if (Math.abs(vL) < 0.01) vL = 0;
    if (!reduce && now > idleAt) Lc -= SPIN * dt * Math.min(1, (now - idleAt) / 900);   // then the slow turn takes over, easing in
    P0 += (P_REST - P0) * (1 - Math.exp(-dt * 1.4));
  }

  var lastDraw = 0;
  function frame(now) {
    // the real map is ~25k points: draw at ~30 fps while it turns by itself (invisible at 8 deg/s), full rate while dragged
    if (!drag && lastDraw && now - lastDraw < 30) { if (running) raf = requestAnimationFrame(frame); return; }
    lastDraw = now;
    var t = (now - t0) / 1000, dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    step(dt);
    trig();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // sphere
    var g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    g.addColorStop(0, '#1B365D'); g.addColorStop(1, '#1B365D');   // flat site navy, no gradients
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
    var lit = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);   // off-white sheen top left, charcoal shade at the limb
    lit.addColorStop(0, 'rgba(250,247,242,.07)'); lit.addColorStop(1, 'rgba(250,247,242,.07)');   // one flat off-white tint so the sphere reads against the section
    ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(250,247,242,.28)'; ctx.lineWidth = 1.2; ctx.stroke();
    var halo = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16);
    halo.addColorStop(0, 'rgba(250,247,242,0)'); halo.addColorStop(1, 'rgba(250,247,242,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.16, 0, 6.2832); ctx.fill();

    // graticule (every 15 deg)
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(250,247,242,.11)';
    // (the lat / long grid lines were removed on request)

    // countries: filled land + a border line round every country (coasts and land borders alike); India filled gold.
    // One path per pass (a single fill + stroke each) keeps the frame cheap; far-side points are pinned to the rim.
    for (var pass = 0; pass < 2; pass++) {              // pass 0: everything but India, pass 1: India on top
      ctx.beginPath();
      for (var i = 0; i < land.length; i++) {
        var cn = land[i];
        if ((pass === 1) !== cn.ind) continue;
        if (vecG(cn.g)[2] < -cn.sr - 0.01) continue;     // wholly on the far side
        var ring = cn.pts;
        for (var j = 0; j < ring.length; j++) {
          var pg = ring[j], cdl = pg[2] * cL + pg[3] * sL, sdl = pg[3] * cL - pg[2] * sL;
          var px = pg[0] * sdl, py = cP * pg[1] - sP * pg[0] * cdl, z = sP * pg[1] + cP * pg[0] * cdl;
          if (z < 0) { var ll = Math.sqrt(px * px + py * py) || 1; px /= ll; py /= ll; }
          var X = cx + px * R, Y = cy - py * R;
          j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        }
        ctx.closePath();
      }
      ctx.fillStyle = pass ? 'rgba(244,180,0,.92)' : 'rgba(250,247,242,.15)';
      ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = pass ? 1.3 : 0.8;
      ctx.strokeStyle = pass ? 'rgba(250,247,242,.95)' : 'rgba(250,247,242,.5)';
      ctx.stroke();
    }

    // arcs (from India, wherever it is on the turning globe, to every export country)
    var vIndia = vecG(gIndia), labels = [];
    for (var k = 0; k < DEST.length; k++) {
      var d = DEST[k], vd = vecG(d.g), lift = 0.1 + 0.2 * (d.om / Math.PI), N = 56, prev = null;
      var head = reduce ? 1 : ((t * 0.32 + d.ph) % 1.6);
      ctx.lineWidth = 1.2;
      for (var s = 0; s <= N; s++) {
        var u = s / N, v = slerp(vIndia, vd, u), rr = 1 + lift * Math.sin(Math.PI * u);
        var q = proj(v, rr);
        if (prev && prev[2] > 0 && q[2] > 0) {
          var fade = Math.max(0, 1 - Math.abs(head - u) * 3.2);
          ctx.strokeStyle = 'rgba(245,134,52,' + (0.14 + 0.8 * fade).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
        prev = q;
      }
      // travelling spark
      if (head <= 1) {
        var sp = proj(slerp(vIndia, vd, head), 1 + lift * Math.sin(Math.PI * head));
        if (sp[2] > 0) { ctx.fillStyle = '#FAF7F2'; ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.2, 0, 6.2832); ctx.fill(); }
      }
      var dp = proj(vd, 1);
      if (dp[2] > 0.08) {
        ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(dp[0], dp[1], 3.4, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(245,134,52,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(dp[0], dp[1], 7, 0, 6.2832); ctx.stroke();
        labels.push([d.n, dp[0], dp[1], d.a, Math.min(1, (dp[2] - 0.08) * 4)]);
      }
    }

    // India (it travels round with the globe, its tag only while it faces us)
    var ip = proj(vIndia, 1), pulse = reduce ? 0.5 : (t * 0.9) % 1;
    if (ip[2] > 0) {
      ctx.strokeStyle = 'rgba(245,134,52,' + (0.6 * (1 - pulse)).toFixed(3) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ip[0], ip[1], 6 + pulse * 22, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(ip[0], ip[1], 6, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#FAF7F2'; ctx.lineWidth = 2; ctx.stroke();
      // the tag sits in the Arabian Sea with a short line back to the dot, so the country itself stays clear
      var lp = proj(vec(INDIA.lon - 15, INDIA.lat - 9), 1);
      if (lp[2] > 0.1) {
        ctx.strokeStyle = 'rgba(245,134,52,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ip[0], ip[1]); ctx.lineTo(lp[0], lp[1]); ctx.stroke();
        labels.push(['India', lp[0], lp[1], 'c', Math.min(1, lp[2] * 4)]);
      }
    }

    var regularLabels = [];
    labels.forEach(function (l) {
      if (l[3] === 'c') {
        ctx.font = '700 13px Inter, system-ui, sans-serif';
        var w = ctx.measureText(l[0]).width + 20;
        ctx.globalAlpha = l[4];
        ctx.fillStyle = acc;
        ctx.beginPath();
        (ctx.roundRect ? ctx.roundRect(l[1] - w / 2, l[2] - 12, w, 24, 12) : ctx.rect(l[1] - w / 2, l[2] - 12, w, 24));
        ctx.fill();
        ctx.fillStyle = '#2D2D2D';
        ctx.textBaseline = 'middle';
        ctx.fillText(l[0], l[1] - w / 2 + 10, l[2] + 0.5);
        ctx.globalAlpha = 1;
      } else {
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        var w2 = ctx.measureText(l[0]).width + 16;
        var lx = l[3] === 'l' ? l[1] - 10 - w2 : l[1] + 10;
        regularLabels.push({
          text: l[0],
          dotX: l[1],
          dotY: l[2],
          side: l[3],
          alpha: l[4],
          w: w2,
          h: 22,
          lx: lx,
          rx: lx + w2,
          y: l[2]
        });
      }
    });

    // Space out overlapping tags vertically so they never collide
    var minGap = 8;
    var minDist = 22 + minGap;
    for (var iter = 0; iter < 18; iter++) {
      for (var a1 = 0; a1 < regularLabels.length; a1++) {
        for (var b1 = a1 + 1; b1 < regularLabels.length; b1++) {
          var a = regularLabels[a1], b = regularLabels[b1];
          if (a.lx < b.rx + 6 && b.lx < a.rx + 6) {
            var dy = b.y - a.y;
            if (Math.abs(dy) < minDist) {
              if (Math.abs(dy) < 0.1) dy = b.dotY >= a.dotY ? 0.1 : -0.1;
              var sign = dy >= 0 ? 1 : -1;
              var push = (minDist - Math.abs(dy)) * 0.55;
              a.y -= sign * push;
              b.y += sign * push;
            }
          }
        }
      }
      for (var k2 = 0; k2 < regularLabels.length; k2++) {
        regularLabels[k2].y += (regularLabels[k2].dotY - regularLabels[k2].y) * 0.05;
      }
    }

    regularLabels.forEach(function (item) {
      label(item.text, item.dotX, item.dotY, item.side, item.alpha, item.y, item.w);
    });

    // (the "drag to spin" caption was removed on request; dragging and arrow keys still work)

    if (running) raf = requestAnimationFrame(frame);
  }

  function start() { if (running) return; running = true; lastT = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function redraw() { if (!running) frame(performance.now()); }   // when the loop is not running (reduced motion / off screen), a drag still shows

  /* ---------- dragging: mouse, pen or finger ---------- */
  var HOLD = 1400;                                       // ms of stillness before the automatic turn takes over again
  function onDown(e) {
    if (e.button && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType === 'touch', moved: false };
    vL = vP = 0; hint = Math.min(hint, 0.001);
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
    box.classList.add('is-drag');
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dt = Math.max(0.008, (now - drag.t) / 1000);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now; drag.moved = true;
    var dL = -dx / R, dP = drag.touch ? 0 : dy / R;      // a finger only turns it sideways: up and down still scrolls the page
    Lc += dL; P0 = Math.max(-P_MAX, Math.min(P_MAX, P0 + dP));
    vL = vL * 0.6 + (dL / dt) * 0.4; vP = vP * 0.6 + (dP / dt) * 0.4;      // remember the speed for the let-go
    redraw();
  }
  function onUp(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var now = performance.now();
    if (now - drag.t > 90) vL = vP = 0;                  // held still before letting go: no fling
    vL = Math.max(-6, Math.min(6, vL)); vP = Math.max(-2, Math.min(2, vP));
    drag = null; idleAt = now + HOLD; box.classList.remove('is-drag');
    redraw();
  }
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('lostpointercapture', function () { onUp(null); });
  // keyboard: arrow keys turn it a step (the canvas is focusable)
  cv.setAttribute('tabindex', '0');
  cv.addEventListener('keydown', function (e) {
    var k = e.key; if (k !== 'ArrowLeft' && k !== 'ArrowRight') return;
    Lc += (k === 'ArrowLeft' ? 1 : -1) * 12 * D2R; idleAt = performance.now() + HOLD; hint = 0; redraw(); e.preventDefault();
  });

  fetch(box.getAttribute('data-src')).then(function (r) { return r.json(); }).then(function (data) {
    land = decodeCountries(data);
    box.classList.add('pa-globe--on');
    size();
    idleAt = 0;
    frame(performance.now());
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }, { threshold: 0.05 }).observe(box);
    } else start();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); redraw(); }, 120); });
  }).catch(function () { /* pills stay visible */ });
})();
