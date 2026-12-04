/* "Why professionals trust Pilot" as a welding scene (Office products page, 2026-12-03). Styles: assets/css/pg-weld.css
   (+ the base pin / title / button rules of pg-count.css). Markup: section[data-pg-count] > .pg-count__pin > .pg-count__canvas
   with the title, an <ol class="pg-count__points"> (the four points, the single source of the words) and the button.
   A line-art welder (hard hat, goggles, coveralls, a gas torch) stands at a welding table. As you scroll, a steel plate lands
   on the table and he welds one point onto it: the bead runs left to right under the torch, glowing orange and throwing
   sparks, then cools; the finished plate flies into a list beside him. Four plates, then the button.
   ONE smoothed scroll value drives the plates, the bead and the arm (so it plays backwards too); the sparks and the glow are
   time-based and only run while the page is being scrolled during a weld.
   The arm is two-bone IK from the shoulder to the hand, the hand holds the torch at a fixed angle so its tip sits on the bead.
   Design canvas: 1100 x 650 (desktop) or 430 x 720 (phones), scaled to the screen. Reduced motion: the finished scene. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-pg-count]');
  if (!sec) return;
  var pin = sec.querySelector('.pg-count__pin'), cvs = sec.querySelector('.pg-count__canvas'), cta = sec.querySelector('.pg-count__cta');
  var texts = [].map.call(sec.querySelectorAll('.pg-count__points li'), function (li) { return li.textContent.replace(/\s+/g, ' ').trim(); }).slice(0, 4);
  if (!pin || !cvs || !cta || !texts.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  sec.classList.add('pg-weld');

  var N = texts.length, T0 = 0.04, CYC = 0.2, TAIL = 5;
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#111114', NAVY = '#1B365D', ACC = '#f58634';
  var DIR = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], TORCH = 170, L1 = 95, L2 = 95;
  var GY = 678, HAND_DX = 95;                                         // ground line; the hand stays this far in front of the shoulder
  // he stands behind the table and walks along it as he welds, so his arm keeps a comfortable bend and the plate stays in full view
  var BENCH = [605, 500, 300];                                        // the plate's place on the table: centre x, y and width

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---- the drawing (world units; on phones the whole group is scaled) ---- */
  var B = 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var body = '<g class="pgw-body">' +
    // back leg, front leg (each with its shoe; they swing about the hip as he walks)
    '<g class="pgw-leg1"><path d="M-44 -206 L-16 -206 L-22 -8 L-48 -8 Z" fill="' + NAVY + '" ' + B + '/>' +
    '<path d="M-58 0 Q-58 -12 -44 -12 L-22 -12 Q-18 -12 -18 -4 L-18 0 Z" fill="' + INK + '" ' + B + '/></g>' +
    '<g class="pgw-leg2"><path d="M-12 -206 L18 -206 L30 -8 L4 -8 Z" fill="' + NAVY + '" ' + B + '/>' +
    '<path d="M0 0 Q0 -12 14 -12 L38 -12 Q46 -12 46 -3 L46 0 Z" fill="' + INK + '" ' + B + '/></g>' +
    // back arm, hanging, with its glove
    '<path d="M-30 -316 C-46 -282 -50 -252 -46 -222" fill="none" stroke="' + INK + '" stroke-width="26" stroke-linecap="round"/>' +
    '<path d="M-30 -316 C-46 -282 -50 -252 -46 -222" fill="none" stroke="' + NAVY + '" stroke-width="19" stroke-linecap="round"/>' +
    '<circle cx="-46" cy="-212" r="12" fill="#fff" ' + B + '/>' +
    // coverall body with reflective strips, belt
    '<path d="M-50 -200 C-56 -260 -48 -312 -26 -330 L20 -330 C38 -312 44 -262 34 -200 Z" fill="' + NAVY + '" ' + B + '/>' +
    '<path d="M-31 -322 L-31 -210 M10 -322 L10 -210" stroke="#cfd5dc" stroke-width="8"/>' +
    '<path d="M-50 -206 L34 -206" ' + B + '/>' +
    // neck, collar, head, nose, goggles, hard hat
    '<rect x="-10" y="-346" width="18" height="18" fill="#fff" ' + B + '/>' +
    '<path d="M-14 -330 L-3 -316 L10 -330" fill="#fff" ' + B + '/>' +
    '<circle cx="0" cy="-368" r="26" fill="#fff" ' + B + '/>' +
    '<path d="M25 -366 L32 -357 L25 -355" fill="none" ' + B + '/>' +
    '<path d="M-26 -373 L22 -375" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="9" cy="-372" r="8" fill="' + INK + '"/><circle cx="21" cy="-373" r="9" fill="' + INK + '"/>' +
    '<circle cx="23" cy="-376" r="2.4" fill="#fff" opacity=".7"/>' +
    '<path d="M-30 -379 C-30 -413 26 -415 28 -381 Z" fill="' + ACC + '" ' + B + '/>' +
    '<path d="M-1 -412 L0 -381" stroke="' + INK + '" stroke-width="2"/>' +
    '<path d="M-36 -379 L42 -382" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
    '</g>';
  var ground = '<path d="M160 ' + GY + ' L860 ' + GY + '" ' + B + '/>';
  var table = '<path d="M470 540 L462 ' + GY + ' M745 540 L756 ' + GY + ' M470 600 L745 600" fill="none" ' + B + '/>' +
    '<rect x="440" y="531" width="340" height="11" rx="3" fill="#fff" ' + B + '/>';
  // a gas cylinder at the end of the table, its hose goes to the torch
  var cyl = '<rect x="790" y="470" width="44" height="208" rx="20" fill="#fff" ' + B + '/>' +
    '<rect x="798" y="452" width="28" height="20" rx="4" fill="' + ACC + '" ' + B + '/>' +
    '<path d="M790 520 L834 520 M790 530 L834 530" stroke="' + INK + '" stroke-width="2"/>';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'pgw-art'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<g class="pgw-world">' + ground + cyl + '<path class="pgw-hose" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' + body + table + '</g>';
  cvs.appendChild(svg);
  // the arm and torch go in front of the plate
  var svgF = document.createElementNS(NS, 'svg');
  svgF.setAttribute('class', 'pgw-art pgw-art--front'); svgF.setAttribute('aria-hidden', 'true');
  svgF.innerHTML = '<g class="pgw-world">' +
    '<g class="pgw-arm"><path class="pgw-arm__o" fill="none" stroke="' + INK + '" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path class="pgw-arm__i" fill="none" stroke="' + NAVY + '" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path class="pgw-torch" fill="none" stroke="' + INK + '" stroke-linecap="round"/>' +
    '<path class="pgw-torch2" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle class="pgw-hand" r="12" fill="#fff" ' + B + '/></g></g>';
  var worlds = [svg.querySelector('.pgw-world'), svgF.querySelector('.pgw-world')], armO = svgF.querySelector('.pgw-arm__o'), armI = svgF.querySelector('.pgw-arm__i');
  var torchA = svgF.querySelector('.pgw-torch'), torchB = svgF.querySelector('.pgw-torch2'), hand = svgF.querySelector('.pgw-hand'), hose = svg.querySelector('.pgw-hose');
  var bodyG = svg.querySelector('.pgw-body'), leg1 = svg.querySelector('.pgw-leg1'), leg2 = svg.querySelector('.pgw-leg2');

  /* ---- the plates (one per point), the spark layer ---- */
  var plates = texts.map(function (t, i) {
    var p = el('div', 'pgw-plate', '<i class="pgw-bolt"></i><i class="pgw-bolt"></i><i class="pgw-bolt"></i><i class="pgw-bolt"></i><b>0' + (i + 1) + '</b><span class="pgw-t"><span class="pgw-t__cold"></span><span class="pgw-t__hot" aria-hidden="true"></span></span>');
    p.setAttribute('aria-hidden', 'true');
    p.querySelector('.pgw-t__cold').textContent = t; p.querySelector('.pgw-t__hot').textContent = t;
    cvs.appendChild(p); return p;
  });
  var colds = plates.map(function (p) { return p.querySelector('.pgw-t__cold'); }), hots = plates.map(function (p) { return p.querySelector('.pgw-t__hot'); });
  cvs.appendChild(svgF);
  var fx = el('canvas', 'pgw-fx'); cvs.appendChild(fx);
  var ctx = fx.getContext('2d');

  /* ---- layout ---- */
  var G = null, S = 1, mobile = false, TW = [], dpr = Math.min(2, window.devicePixelRatio || 1);
  function geo(m) {
    var g = m
      ? { W: 430, H: 720, s: 0.62, ox: -132, oy: -66, lx: 215, lw: 380, lh: 56, ly0: 400, lgap: 66, ctaY: 676, ctaH: 66, titleY: 6, inset: 74, fs: 17 }
      : { W: 1100, H: 650, s: 1, ox: -200, oy: -150, lx: 790, lw: 300, lh: 62, ly0: 230, lgap: 80, ctaY: 586, ctaH: 80, titleY: 0, inset: 84, fs: 20 };
    g.bx = BENCH[0] * g.s + g.ox; g.by = BENCH[1] * g.s + g.oy; g.k = BENCH[2] * g.s / g.lw;   // the plate on the table, in canvas units
    return g;
  }
  function toWorld(x, y) { return [(x - G.ox) / G.s, (y - G.oy) / G.s]; }
  function layout() {
    var pw = pin.clientWidth, ph = pin.clientHeight;
    mobile = pw < 760; G = geo(mobile);
    cvs.style.width = G.W + 'px'; cvs.style.height = G.H + 'px';
    var inset = G.inset, avail = ph - inset - 14;
    if (reduce) { S = Math.min((pw - 16) / G.W, 1.1); inset = inset * 0.4; pin.style.height = Math.round(inset + G.H * S + 24) + 'px'; avail = G.H * S; }
    else { S = Math.max(0.2, Math.min((pw - 16) / G.W, avail / G.H)); sec.style.height = Math.round(ph * TAIL) + 'px'; }
    var x = (pw - G.W * S) / 2, y = inset + Math.max(0, (avail - G.H * S) / 2);
    cvs.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + S.toFixed(4) + ')';
    [svg, svgF].forEach(function (v) { v.setAttribute('width', G.W); v.setAttribute('height', G.H); v.setAttribute('viewBox', '0 0 ' + G.W + ' ' + G.H); });
    worlds.forEach(function (w) { w.setAttribute('transform', 'matrix(' + G.s + ' 0 0 ' + G.s + ' ' + G.ox + ' ' + G.oy + ')'); });
    plates.forEach(function (p, i) {
      p.style.width = G.lw + 'px'; p.style.height = G.lh + 'px';
      var c = colds[i], h = hots[i], fs = G.fs, room = G.lw - 54 - 16;
      c.style.fontSize = h.style.fontSize = fs + 'px';
      while (c.offsetWidth > room && fs > 10) { fs -= 0.5; c.style.fontSize = h.style.fontSize = fs + 'px'; }
      TW[i] = c.offsetWidth;
    });
    fx.width = Math.round(G.W * S * dpr); fx.height = Math.round(G.H * S * dpr); fx.style.width = G.W + 'px'; fx.style.height = G.H + 'px';
    ctx.setTransform(S * dpr, 0, 0, S * dpr, 0, 0);
    cta.style.left = G.lx + 'px'; cta.style.top = (G.ctaY - G.ctaH / 2) + 'px';
    var tt = cvs.querySelector('.pg-count__title'); tt.style.top = G.titleY + 'px'; tt.style.fontSize = mobile ? '32px' : '52px';
  }

  /* where the torch tip is (canvas units) for tag i at width w (0..1) of its weld */
  function tipAt(i, w, lift) {
    var left = G.bx - G.lw * G.k / 2;
    return [left + (54 + w * TW[i]) * G.k, G.by - lift * G.s];
  }

  /* ---- one frame ---- */
  var tip = [0, 0], welding = false;
  function render(p, run, now) {
    var i, a = clamp(Math.floor((p - T0) / CYC), 0, N - 1), u = (p - T0 - a * CYC) / CYC;
    // the arm's target
    if (p < T0) tip = tipAt(0, 0, 40);
    else if (u < 0.08) { var e0 = ease(clamp(u / 0.08, 0, 1)); tip = tipAt(a, 0, 40 * (1 - e0)); }
    else if (u < 0.66) tip = tipAt(a, (u - 0.08) / 0.58, 0);
    else if (u < 0.76) tip = tipAt(a, 1, 40 * ease((u - 0.66) / 0.1));
    else {
      var e1 = ease(clamp((u - 0.76) / 0.24, 0, 1)), from = tipAt(a, 1, 40), to = a < N - 1 ? tipAt(a + 1, 0, 40) : tipAt(a, 0.62, 6);
      tip = [lerp(from[0], to[0], e1), lerp(from[1], to[1], e1)];
    }
    welding = p >= T0 && u >= 0.08 && u < 0.66 && p < T0 + N * CYC;
    var jit = welding ? run : 0;
    tip = [tip[0] + Math.sin(now / 37) * jit * 0.8, tip[1] + Math.cos(now / 29) * jit * 0.6];
    drawArm(toWorld(tip[0], tip[1]));
    // the plates
    for (i = 0; i < N; i++) {
      var pl = plates[i], c = (p - (T0 + i * CYC)) / CYC, w, x = G.bx, y = G.by, k = G.k, rot = 0, op = 1, hot = 0;
      if (c < 0) { pl.style.opacity = '0'; pl.style.transform = 'translate(' + (x - G.lw / 2) + 'px,' + (y - G.lh / 2 - 30) + 'px) scale(' + k + ')'; colds[i].style.clipPath = 'inset(-10px 100% -10px -2px)'; hots[i].style.opacity = '0'; continue; }
      if (c < 0.08) { var e2 = easeOut(c / 0.08); y -= 30 * (1 - e2); op = e2; }
      w = clamp((c - 0.08) / 0.58, 0, 1);
      hot = c < 0.66 ? 1 : 1 - clamp((c - 0.66) / 0.12, 0, 1);
      if (c >= 0.76) {                                                   // fly to the list
        var t = ease(clamp((c - 0.76) / 0.24, 0, 1)), x2 = G.lx, y2 = G.ly0 + i * G.lgap;
        var cx1 = lerp(x, x2, 0.5), cy1 = Math.min(y, y2) - (mobile ? 60 : 120);
        x = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx1 + t * t * x2; y = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy1 + t * t * y2;
        k = lerp(G.k, 1, backOut(clamp((c - 0.76) / 0.24, 0, 1))); rot = Math.sin(t * Math.PI) * (i % 2 ? 4 : -4);
      }
      pl.style.opacity = op.toFixed(3);
      pl.style.transform = 'translate(' + (x - G.lw / 2).toFixed(1) + 'px,' + (y - G.lh / 2).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + k.toFixed(4) + ')';
      var cut = ((1 - w) * 100).toFixed(1);
      colds[i].style.clipPath = w >= 1 ? 'none' : 'inset(-10px ' + cut + '% -10px -2px)';
      var band = 0.14, l0 = Math.max(0, w - band);
      hots[i].style.clipPath = 'inset(-10px ' + cut + '% -10px ' + (l0 * 100).toFixed(1) + '%)';
      hots[i].style.opacity = (w > 0 ? hot : 0).toFixed(3);
      pl.classList.toggle('is-hot', welding && i === a);
    }
    // the button
    var q = easeOut(clamp((p - (T0 + N * CYC + 0.02)) / 0.08, 0, 1));
    cta.style.opacity = q.toFixed(3);
    cta.style.transform = 'translate(-50%,' + ((1 - q) * 24).toFixed(1) + 'px) scale(' + (0.94 + 0.06 * backOut(q)).toFixed(3) + ')';
    cta.style.pointerEvents = q > 0.6 ? 'auto' : 'none';
  }

  /* two-bone arm from the shoulder to the hand; the hand holds the torch at a fixed angle, its tip on the target */
  function drawArm(t) {
    var hx = t[0] - DIR[0] * TORCH, hy = t[1] - DIR[1] * TORCH;
    var x0 = hx - HAND_DX - 14, SH = [x0 + 14, GY - 318];
    bodyG.setAttribute('transform', 'translate(' + x0.toFixed(1) + ' ' + GY + ')');
    var sw = Math.sin(x0 / 15) * 11;                                       // a step every ~47 units walked
    leg1.setAttribute('transform', 'rotate(' + sw.toFixed(2) + ' -30 -206)'); leg2.setAttribute('transform', 'rotate(' + (-sw).toFixed(2) + ' 2 -206)');
    var dx = hx - SH[0], dy = hy - SH[1], d = clamp(Math.hypot(dx, dy), 30, L1 + L2 - 1);
    var th = Math.atan2(dy, dx), al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    var ex = SH[0] + L1 * Math.cos(th + al), ey = SH[1] + L1 * Math.sin(th + al);   // elbow down
    var hx2 = SH[0] + d * Math.cos(th), hy2 = SH[1] + d * Math.sin(th);        // where the hand really is (if the target was out of reach)
    var arm = 'M' + SH[0] + ' ' + SH[1] + 'L' + ex.toFixed(1) + ' ' + ey.toFixed(1) + 'L' + hx2.toFixed(1) + ' ' + hy2.toFixed(1);
    armO.setAttribute('d', arm); armI.setAttribute('d', arm);
    hand.setAttribute('cx', hx2.toFixed(1)); hand.setAttribute('cy', hy2.toFixed(1));
    var b0x = hx2 - DIR[0] * 18, b0y = hy2 - DIR[1] * 18, b1x = hx2 + DIR[0] * 30, b1y = hy2 + DIR[1] * 30;
    var tx = hx2 + DIR[0] * TORCH, ty = hy2 + DIR[1] * TORCH;
    torchA.setAttribute('d', 'M' + b0x.toFixed(1) + ' ' + b0y.toFixed(1) + 'L' + b1x.toFixed(1) + ' ' + b1y.toFixed(1));
    torchA.setAttribute('stroke-width', '10');
    torchB.setAttribute('d', 'M' + b1x.toFixed(1) + ' ' + b1y.toFixed(1) + 'L' + (tx - DIR[0] * 12).toFixed(1) + ' ' + (ty - DIR[1] * 12).toFixed(1) +
      'M' + (tx - DIR[0] * 14).toFixed(1) + ' ' + (ty - DIR[1] * 14).toFixed(1) + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1));
    torchB.setAttribute('stroke-width', '4');
    // hose: hangs from the torch, runs along the floor and up the far side of the cylinder to its valve
    var fx0 = Math.min(b0x + 70, 700);
    hose.setAttribute('d', 'M' + b0x.toFixed(1) + ' ' + b0y.toFixed(1) + 'C' + (b0x - 30).toFixed(1) + ' ' + (b0y + 160).toFixed(1) + ' ' + (b0x + 10).toFixed(1) + ' ' + (GY - 3) + ' ' + fx0.toFixed(1) + ' ' + (GY - 3) +
      'L760 ' + (GY - 3) + 'C856 ' + (GY - 3) + ' 856 470 812 470');
  }

  /* ---- sparks and the glow at the torch tip (canvas units), only while a weld is being scrolled ---- */
  var sparks = [], spawn = 0;
  function fxStep(dt, run) {
    var t = dt / 1000, active = welding && run > 0.05;
    spawn += t * 90 * (active ? run : 0);
    while (spawn >= 1) {
      spawn -= 1;
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, sp = 120 + Math.random() * 260;
      sparks.push({ x: tip[0], y: tip[1], vx: Math.cos(ang) * sp * (mobile ? 0.6 : 1), vy: Math.sin(ang) * sp * (mobile ? 0.6 : 1), life: 0.35 + Math.random() * 0.45, age: 0 });
    }
    ctx.clearRect(0, 0, G.W, G.H);
    if (active) {
      var r = (mobile ? 16 : 26) * (0.8 + Math.random() * 0.4) * run;
      var gr = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], r);
      gr.addColorStop(0, 'rgba(255,255,240,0.95)'); gr.addColorStop(0.3, 'rgba(255,190,90,0.7)'); gr.addColorStop(1, 'rgba(245,134,52,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(tip[0], tip[1], r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineCap = 'round';
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i]; s.age += t; if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.vy += 900 * t; var px = s.x, py = s.y; s.x += s.vx * t; s.y += s.vy * t;
      var a = 1 - s.age / s.life;
      ctx.strokeStyle = 'rgba(' + (255) + ',' + Math.round(150 + 90 * a) + ',' + Math.round(40 + 60 * a) + ',' + a.toFixed(2) + ')';
      ctx.lineWidth = mobile ? 1.4 : 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    return sparks.length > 0 || active;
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
    var step = (tg - prog) * (1 - Math.exp(-dt / 150)), cap = 0.012 * Math.min(dt, 20) / 16.7;
    prog += clamp(step, -cap, cap); if (Math.abs(tg - prog) < 0.0004) prog = tg;
    var want = clamp(Math.abs(prog - before) / dt * 2600, 0, 1);
    run += (want - run) * (1 - Math.exp(-dt / (want > run ? 60 : 240)));
    if (run < 0.003) run = 0;
    render(prog, run, now);
    var busy = fxStep(dt, run);
    if (prog !== tg || run > 0 || busy) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  sec.classList.add('is-on'); if (reduce) sec.classList.add('is-static');
  layout(); prog = target(); render(prog, 0, 0); fxStep(16, 0);
  if (!reduce) {
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', function () { layout(); prog = target(); kick(); });
    if (window.ResizeObserver) new ResizeObserver(function () { layout(); kick(); }).observe(pin);
  } else addEventListener('resize', function () { layout(); render(1, 0, 0); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); render(prog, 0, 0); kick(); });
})();
