/* Product page layout (2026-11-24). Gives one model's own page (/<series>/<model>, which pg-series.js opens as "model view")
   a product-page design: breadcrumb, a hero (model code, name, tagline, key figures, applications, buttons) next to a
   picture card with previous / next arrows, then Key Features + a sticky Technical Specifications card, Related Models,
   and an enquiry form. Every word and number comes from the model's own card on the page (nothing is written here
   except labels like "Key Features"); the card itself is hidden, not removed.
   Opt-in: only the ids in ENABLED get this layout, every other model keeps the card view. To roll it out, add the id
   (the card's id, "model-xxxx") or set ALL = true. Styles: assets/css/pg-product.css. */
(function () {
  'use strict';
  var ENABLED = ['model-hvlp-06'], ALL = false;

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  ready(function () {
    var body = document.body;
    if (!body.classList.contains('pg-view-model')) return;
    var cur = document.querySelector('.pg-prod.is-shown');
    if (!cur || (!ALL && ENABLED.indexOf(cur.id) < 0)) return;
    var cards = [].slice.call(document.querySelectorAll('.pg-prod--desk[id]'));
    var idx = cards.indexOf(cur);
    if (idx < 0) return;

    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function txt(e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }

    /* ---- the card's own content ---- */
    function nameOf(sec) { return txt(sec.querySelector('h1')); }
    function subOf(sec) { var h = sec.querySelector('h1'), p = h && h.nextElementSibling; var t = p && p.tagName === 'P' ? txt(p) : ''; return t.length && t.length < 60 ? t : ''; }
    function imageOf(sec) {
      var col = sec.querySelector('.et_pb_row > .et_pb_column:nth-child(2)') || sec, mod = col.querySelector('.et_pb_image') || col;
      var bg = getComputedStyle(mod).backgroundImage, m = bg && bg.match(/url\(["']?(.*?)["']?\)/);
      if (m && !/^data:/.test(m[1])) return m[1];
      var img = col.querySelector('img'); if (!img) return '';
      return img.getAttribute('bv-data-src') || img.getAttribute('data-src') || img.getAttribute('src') || '';
    }
    function specsOf(sec) {
      var out = [];
      sec.querySelectorAll('table').forEach(function (t) {
        if (t.querySelector('img') || t.classList.contains('pg-wide')) return;
        t.querySelectorAll('tr').forEach(function (tr) { var td = tr.querySelectorAll('td'); if (td.length === 2 && txt(td[0]) && txt(td[1])) out.push([txt(td[0]), txt(td[1])]); });
      });
      return out;
    }
    function codeOf(sec) { var s = specsOf(sec); for (var i = 0; i < s.length; i++) if (/^(code|model)/i.test(s[i][0])) return s[i][1]; return ''; }
    function featuresOf(sec) { var out = []; sec.querySelectorAll('.et_pb_text_inner ul li').forEach(function (li) { var t = txt(li); if (t) out.push(t); }); return out; }
    function areasOf(sec) {
      var out = [], box = sec.querySelector('.pg-areas');
      if (box) box.querySelectorAll('td').forEach(function (td) { var im = td.querySelector('img'), t = txt(td); if (t) out.push({ t: t, img: im ? (im.getAttribute('bv-data-src') || im.getAttribute('src')) : '' }); });
      return out;
    }
    var name = nameOf(cur), sub = subOf(cur), specs = specsOf(cur), code = codeOf(cur), feats = featuresOf(cur), areas = areasOf(cur), pic = imageOf(cur);
    var cat = cur.querySelector('a.pg-cat'), enq = cur.querySelector('a.pg-buy__btn--enq');
    var catHref = cat ? cat.getAttribute('href') : '', enqHref = enq ? enq.getAttribute('href') : '/contact-us';
    var path = location.pathname.replace(/\/+$/, ''), seg = path.split('/').pop(), base = path.slice(0, path.length - seg.length - 1);
    function urlOf(sec) { return base + '/' + sec.id.replace(/^model-/, ''); }
    var seriesName = (function () { var m = document.title.match(/-\s*([^|]+?)\s*\|/); return m ? m[1] : 'Series'; })();

    /* "Cup capacity (litres)-" -> { name: "Cup capacity", unit: "litres" }; "... mm(inch) -" has no unit in this sense */
    function parseLabel(l) {
      var s = l.replace(/\s*[-–]\s*$/, ''), m = s.match(/\s\(([^)]{1,16})\)\s*$/);
      return m ? { name: s.slice(0, m.index).trim(), unit: m[1] } : { name: s, unit: '' };
    }
    function pick(re) { for (var i = 0; i < specs.length; i++) if (re.test(specs[i][0])) return specs[i]; return null; }
    var figs = [];
    [/capacity/i, /weight/i, /^required pressure|pressure/i, /pattern width|pattern/i].forEach(function (re) {
      var r = pick(re); if (r && figs.indexOf(r) < 0) figs.push(r);
    });
    for (var f = 0; figs.length < 4 && f < specs.length; f++) if (!/^(code|model)/i.test(specs[f][0]) && figs.indexOf(specs[f]) < 0) figs.push(specs[f]);

    /* ---- icons (24px line icons) ---- */
    var IC = {
      feather: '<path d="M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5z"/><path d="M16 8L2 22M17.5 15H9"/>',
      cup: '<path d="M5 3h14l-2 7H7z"/><path d="M9 10v3a3 3 0 0 0 6 0v-3M12 16v5"/>',
      wind: '<path d="M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2M17.7 7.7A2.5 2.5 0 1 1 19.5 12H2"/>',
      sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
      target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
      tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
      ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
      gauge: '<path d="M12 14l4-4"/><path d="M3.5 17a9 9 0 1 1 17 0"/>',
      drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
      arrows: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
      zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
      scale: '<path d="M12 3v18M5 21h14M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0zM6 7h12"/>',
      circle: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
      dl: '<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/>',
      clip: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
      go: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      back: '<path d="M15 6l-6 6 6 6"/>', fwd: '<path d="M9 6l6 6-6 6"/>',
      mail: '<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>', phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
      dot: '<circle cx="12" cy="12" r="3"/>'
    };
    function ic(k, cls) { return '<svg class="' + (cls || 'pgp-i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.dot) + '</svg>'; }
    function featIcon(t) {
      if (/light|ergonom|sleek/i.test(t)) return 'feather';
      if (/cup/i.test(t)) return 'cup';
      if (/air|cap|nozzle/i.test(t)) return 'wind';
      if (/control|spread|adjust|pattern/i.test(t)) return 'sliders';
      if (/efficien|transfer|wastage|accura|precis/i.test(t)) return 'target';
      return 'dot';
    }
    function specIcon(l) {
      if (/^(code|model)/i.test(l)) return 'tag';
      if (/weight/i.test(l)) return 'scale';
      if (/compressor/i.test(l)) return 'zap';
      if (/air consumption/i.test(l)) return 'wind';
      if (/capacity|cup/i.test(l)) return 'cup';
      if (/distance/i.test(l)) return 'ruler';
      if (/orifice|nozzle/i.test(l)) return 'circle';
      if (/pressure/i.test(l)) return 'gauge';
      if (/output|flow|material/i.test(l)) return 'drop';
      if (/width|pattern/i.test(l)) return 'arrows';
      if (/weight/i.test(l)) return 'scale';
      return 'dot';
    }

    /* ---- the page ---- */
    var prev = cards[idx - 1], next = cards[idx + 1];
    var rel = []; for (var k = 1; k < cards.length && rel.length < 3; k++) rel.push(cards[(idx + k) % cards.length]);
    var home = document.querySelector('#pi-nav a[href]');
    var h = '';
    h += '<nav class="pgp-crumb" aria-label="Breadcrumb"><a href="/">Home</a><i>/</i><a href="' + esc(base) + '">' + esc(seriesName) + '</a><i>/</i><span aria-current="page">' + esc(name) + '</span></nav>';

    h += '<section class="pgp-hero"><div class="pgp-hero__txt">';
    if (code) h += '<span class="pgp-chip">' + esc(code) + '</span>';
    h += '<h1 class="pgp-title">' + esc(name) + '</h1>';
    if (sub) h += '<p class="pgp-sub">' + esc(sub) + '</p>';
    if (figs.length) {
      h += '<ul class="pgp-figs">';
      figs.forEach(function (r) { var p = parseLabel(r[0]); h += '<li><b>' + esc(r[1]) + (p.unit ? '<small>' + esc(p.unit) + '</small>' : '') + '</b><span>' + esc(p.name) + '</span></li>'; });
      h += '</ul>';
    }
    if (areas.length) {
      h += '<div class="pgp-apps"><span class="pgp-label">Areas of application</span><ul>';
      areas.forEach(function (a) { h += '<li>' + (a.img ? '<img src="' + esc(a.img) + '" alt="" width="26" height="26" decoding="async">' : '') + esc(a.t) + '</li>'; });
      h += '</ul></div>';
    }
    h += '<div class="pgp-cta">';
    if (catHref) h += '<a class="pgp-btn pgp-btn--dark" href="' + esc(catHref) + '"><span class="pgp-btn__ic">' + ic('dl') + '</span>Download Catalogue<em>PDF</em></a>';
    h += '<a class="pgp-btn pgp-btn--line" href="' + esc(enqHref) + '">Enquire Now' + ic('go') + '</a></div>';
    h += '</div>';

    h += '<div class="pgp-hero__pic"><div class="pgp-card">';
    h += pic ? '<img src="' + esc(pic) + '" alt="' + esc(name) + '" decoding="async">' : '';
    if (prev) h += '<a class="pgp-arrow pgp-arrow--l" href="' + esc(urlOf(prev)) + '" aria-label="Previous model: ' + esc(nameOf(prev)) + '">' + ic('back') + '</a>';
    if (next) h += '<a class="pgp-arrow pgp-arrow--r" href="' + esc(urlOf(next)) + '" aria-label="Next model: ' + esc(nameOf(next)) + '">' + ic('fwd') + '</a>';
    h += '<span class="pgp-count">' + (idx + 1) + ' / ' + cards.length + '</span></div></div></section>';

    h += '<div class="pgp-body"><main class="pgp-main">';
    if (feats.length) {
      h += '<h2 class="pgp-h2">Features</h2><ul class="pgp-feats">';
      feats.forEach(function (t) { h += '<li><span class="pgp-feats__ic">' + ic(featIcon(t)) + '</span><span>' + esc(t) + '</span></li>'; });
      h += '</ul>';
    }
    if (areas.length) {
      h += '<h2 class="pgp-h2">Areas of application</h2><ul class="pgp-areas">';
      areas.forEach(function (a) { h += '<li>' + (a.img ? '<img src="' + esc(a.img) + '" alt="" width="64" height="64" decoding="async">' : '') + '<span>' + esc(a.t) + '</span></li>'; });
      h += '</ul>';
    }
    h += '</main><aside class="pgp-spec" aria-label="Technical data"><div class="pgp-spec__hd"><span class="pgp-spec__ic">' + ic('clip') + '</span><div><small>Spec sheet</small><b>Technical Data</b></div></div><dl>';
    specs.forEach(function (r) { h += '<div><dt>' + ic(specIcon(r[0]), 'pgp-i pgp-i--sm') + '<span>' + esc(r[0]) + '</span></dt><dd>' + esc(r[1]) + '</dd></div>'; });
    h += '</dl><div class="pgp-spec__ft">';
    if (catHref) h += '<a class="pgp-btn pgp-btn--dark" href="' + esc(catHref) + '"><span class="pgp-btn__ic">' + ic('dl') + '</span>Download Catalogue<em>PDF</em></a>';
    h += '<a class="pgp-btn pgp-btn--solid" href="' + esc(enqHref) + '">Enquire Now' + ic('go') + '</a></div></aside></div>';

    if (rel.length) {
      h += '<section class="pgp-rel"><h2 class="pgp-h2 pgp-h2--c">Related Models</h2><div class="pgp-rel__grid">';
      rel.forEach(function (c) {
        var im = imageOf(c), cd = codeOf(c), sb = subOf(c);
        h += '<a class="pgp-rel__card" href="' + esc(urlOf(c)) + '"><span class="pgp-rel__img">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy" decoding="async">' : '') + '</span>' +
          (cd ? '<span class="pgp-chip">' + esc(cd) + '</span>' : '') + '<b>' + esc(nameOf(c)) + '</b>' + (sb ? '<small>' + esc(sb) + '</small>' : '') + '</a>';
      });
      h += '</div></section>';
    }

    var priv = [].slice.call(document.querySelectorAll('footer a, .pi-foot a, a')).filter(function (a) { return /^privacy/i.test(txt(a)); })[0];
    h += '<section class="pgp-touch"><div class="pgp-touch__hd"><h2 class="pgp-h2 pgp-h2--c">Get in <span>Touch</span></h2><p>Tell us about ' + esc(name) + ' and what you need. We will get back to you.</p></div>' +
      '<form class="pgp-form" novalidate><div class="pgp-form__grid">' +
      '<label data-f="name"><span>Name <i>*</i></span><input name="name" autocomplete="name" required><em></em></label>' +
      '<label data-f="email"><span>Email <i>*</i></span><input name="email" type="email" autocomplete="email" required><em></em></label>' +
      '<label data-f="phone"><span>Phone <i>*</i></span><input name="phone" type="tel" autocomplete="tel" required><em></em></label>' +
      '<label data-f="company"><span>Company</span><input name="company" autocomplete="organization"><em></em></label>' +
      '<label data-f="country"><span>Country <i>*</i></span><input name="country" value="India" autocomplete="country-name" required><em></em></label>' +
      '<label data-f="product"><span>Interested in</span><input name="product" value="' + esc(name) + '" readonly></label>' +
      '<label class="is-wide" data-f="message"><span>Message or requirements <i>*</i></span><textarea name="message" rows="4" required>I would like to know more about ' + esc(name) + (sub ? ' ' + esc(sub) : '') + '.</textarea><em></em></label>' +
      '<input class="pgp-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '</div><label class="pgp-consent" data-f="consent"><input type="checkbox" name="consent"><span>I agree to the <a href="' + esc(priv ? priv.getAttribute('href') : '/privacy-policy') + '">Privacy Policy</a>.</span><em></em></label>' +
      '<button class="pgp-btn pgp-btn--solid pgp-send" type="submit">Send Enquiry' + ic('go') + '</button><p class="pgp-status" role="status"></p></form>' +
      '<div class="pgp-done" hidden><h3>Thank you.</h3><p>We have your enquiry about ' + esc(name) + ' and will reply soon.</p></div></section>';

    var page = document.createElement('div'); page.className = 'pgp'; page.innerHTML = h;
    cur.parentNode.insertBefore(page, cur);
    body.classList.add('pgp-on');
    document.title = name + (seriesName ? ' - ' + seriesName : '') + ' | Pilot India';

    /* ---- enquiry form: same endpoint and rules as the Contact page ---- */
    var form = page.querySelector('.pgp-form'), status = page.querySelector('.pgp-status'), done = page.querySelector('.pgp-done');
    function mark(k, msg) { var f = form.querySelector('[data-f="' + k + '"]'); if (!f) return; f.classList.toggle('is-bad', !!msg); var e = f.querySelector('em'); if (e) e.textContent = msg || ''; }
    form.addEventListener('input', function (e) { var f = e.target.closest('[data-f]'); if (f && f.classList.contains('is-bad')) mark(f.getAttribute('data-f'), ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.classList.contains('is-busy')) return;
      var el = form.elements, v = { topic: 'Spray Guns', name: el.name.value.trim(), company: el.company.value.trim(), email: el.email.value.trim(), phone: el.phone.value.trim(), country: el.country.value.trim(), message: el.message.value.trim(), consent: el.consent.checked, website: el.website.value, page: location.pathname };
      var digits = v.phone.replace(/\D/g, '');
      var errs = {
        name: v.name.length >= 2 ? '' : 'Please enter your name.',
        email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) ? '' : 'Please enter a valid email address.',
        phone: /^[+\d][\d\s()+-]*$/.test(v.phone) && digits.length >= 7 && digits.length <= 15 ? '' : 'Please enter a valid phone number.',
        country: v.country ? '' : 'Please enter your country.',
        message: v.message.length >= 10 ? '' : 'Please write a little more (at least 10 characters).',
        consent: v.consent ? '' : 'Please agree to the Privacy Policy to continue.'
      }, first = null;
      Object.keys(errs).forEach(function (k) { mark(k, errs[k]); if (errs[k] && !first) first = k; });
      status.classList.remove('is-bad'); status.textContent = '';
      if (first) { var fe = form.querySelector('[data-f="' + first + '"] input, [data-f="' + first + '"] textarea'); if (fe) fe.focus(); return; }
      form.classList.add('is-busy'); status.textContent = 'Sending...';
      fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v), credentials: 'same-origin' })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (d) { d.status = r.status; return d; }); })
        .then(function (d) {
          form.classList.remove('is-busy');
          if (d.ok) { form.hidden = true; done.hidden = false; status.textContent = ''; return; }
          if (d.errors) Object.keys(d.errors).forEach(function (k) { mark(k, d.errors[k]); });
          status.classList.add('is-bad'); status.textContent = d.status === 429 ? 'Too many tries - please wait a minute and send again.' : (d.error || 'Please check the highlighted fields.');
        })
        .catch(function () { form.classList.remove('is-busy'); status.classList.add('is-bad'); status.textContent = 'Could not send. Check your connection, or email info@pilotindia.com.'; });
    });
  });
})();
