/* Product page layout (2026-11-24). Gives one model's own page (/<series>/<model>, which pg-series.js opens as "model view")
   a product-page design: breadcrumb, a hero (model code, name, tagline, key figures, applications, buttons) next to a
   picture card with previous / next arrows, then Key Features + a sticky Technical Specifications card, Related Models,
   and an enquiry form. Every word and number comes from the model's own card on the page (nothing is written here
   except labels like "Key Features"); the card itself is hidden, not removed.
   Opt-in: only the ids in ENABLED get this layout, every other model keeps the card view. To roll it out, add the id
   (the card's id, "model-xxxx") or set ALL = true. Styles: assets/css/pg-product.css. */
(function () {
  'use strict';
  var ENABLED = ['model-hvlp-06'], ALL = true;            // 2026-12-03: rolled out to every model page
  // enquiry topic by series page (must be one of leads.mjs TOPICS)
  var TOPIC = (function (p) {
    if (/electric-series|electro-hydraulic|pneumatic-series/.test(p)) return 'Airless Spray Systems';
    if (/gas-|welding/.test(p)) return 'Welding Equipments';
    if (/currency-|paper-shredder/.test(p)) return 'Office Products';
    if (/power-tools/.test(p)) return 'Power Tools';
    return 'Spray Guns';
  })(location.pathname);

  // The mirrored pages' Airlift loader fakes document.readyState = 'loading' and holds DOMContentLoaded until the visitor
  // moves the mouse, so don't wait for it: this script is deferred, so the page is already parsed when it runs.
  function ready(fn) { if (document.querySelector('.pg-prod--desk') || document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var body = document.body;
    // a series page with only one model is that model's page: show it the same way (pg-series.js has no model view for it)
    var only = document.querySelectorAll('.pg-prod--desk[id]'), single = false;
    if (ALL && !body.classList.contains('pg-view-model') && only.length === 1) { single = true; body.classList.add('pg-view-model'); only[0].classList.add('is-shown'); }
    if (!body.classList.contains('pg-view-model')) return;
    var cur = document.querySelector('.pg-prod.is-shown');
    if (!cur || (!ALL && ENABLED.indexOf(cur.id) < 0)) return;
    var cards = [].slice.call(document.querySelectorAll('.pg-prod--desk[id]'));
    var idx = cards.indexOf(cur);
    if (idx < 0) return;

    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function txt(e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }

    /* ---- the card's own content ---- */
    function nameOf(sec) { return txt(sec.querySelector('h1')).replace(/\s*\(copy\)\s*$/i, ''); }   /* a CMS duplicate card is titled "... (copy)"; show the plain name */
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
    /* 2026-12-04: every data table in a card that is not the 2-column spec sheet (that one goes to the Technical Data panel)
       and not an image table (areas of application): multi-model specs, pressure / weight / capacity grids, nozzle charts */
    function tablesOf(sec) {
      var out = [];
      sec.querySelectorAll('table').forEach(function (t) {
        if (t.querySelector('img')) return;
        var rows = [].slice.call(t.querySelectorAll('tr')).map(function (tr) { return [].slice.call(tr.children).map(txt); });
        if (rows.length < 2) return;
        var n = Math.max.apply(null, rows.map(function (r) { return r.length; }));
        if (n < 3 && rows.every(function (r) { return r.length === 2; })) return;   // 2-column spec sheet: handled by specsOf
        rows = rows.map(function (r) { var o = r.slice(); while (o.length < n) o.push(''); return o; }).filter(function (r) { return r.some(Boolean); });
        if (rows.length >= 2) out.push({ cols: n, rows: rows });
      });
      return out;
    }
    function codeOf(sec) { var s = specsOf(sec); for (var i = 0; i < s.length; i++) if (/^(code|model)/i.test(s[i][0])) return s[i][1]; return ''; }
    function featuresOf(sec) { var out = []; sec.querySelectorAll('.et_pb_text_inner ul li').forEach(function (li) { var t = txt(li); if (t) out.push(t); }); return out; }
    /* 2026-12-07: application tiles that pointed at a cut-down thumbnail use the full-size original of the same photo (files untouched) */
    var AREA_HD = { 'artistry-300x300.png': 'artistry.png', 'electrical-equipment-300x300.png': 'electrical-equipment.png', 'exterior-painting-300x300.png': 'exterior-painting.png',
      'handicrafts-300x300.png': 'handicrafts.png', 'laboratory-300x300.png': 'laboratory.png', 'structural-fabrication-300x300.png': 'structural-fabrication.png',
      'industrial-painting-300x300.png': 'industrial-painting-04.png', 'service-stations-v3.png': 'service-stations.png' };
    /* AI-upscaled copies (Real-ESRGAN x4, assets/img/hd/<name>.jpg) of the soft 90-400 px application photos; originals untouched */
    var AREA_AI = '2,3,4,artistry,automobile,automobiles,beverages,brazing,carpet-industry,chemicals,cutting,design-fashion-studios,disinfection-sanitization,electrical-equipment,fabrication,flooring-and-roof-coatings,food-decoration,furniture-1,furniture,garages-v2,garages,glass-industry,grouting-chemicals,handicrafts,heating,hg-25-1,hg-25-2,hg-25-3,hg-25-4,industrial-painting,industrial,infrastructure,insecticides,laboratory,laundry-dry-cleaners,makeup-body-art-tanning,marine-v2,marine,paint-protective-coatings,peb-industrial-structural-fabrication,pharmaceuticals-300x300,photo-studio,photographers,pipe-other-protective-coating,preservatives,process-control,purging,putty-airless-plasters,railway,railways,road-marking-and-curb-coatings,sculpture-1,sculpture-2,ship-building,ship-painting,sports,textile,walls,water-proofing-materials,welding,wood-ceramic-leather,wrought-iron-furniture'.split(',');
    /* 2026-12-17: Office products: a short "View description" dropdown under the model name. Two lines per model, written from the October 2026
       Office Products catalogue in our own words (22 CC / 26 / 35 are not in the catalogue: written from each page's own technical data and phrased against the sibling model). */
    var MODEL_DESC = {
      'pilot-08-mc': 'Micro-cut shredder that turns 8 sheets into fine particles for high-security disposal, with overload and overheat protection.',
      'pilot-12-cc': 'Cross-cut shredder for 12 sheets at a time, with automatic start and stop. A neat fit for homes and small offices.',
      'pilot-15-cc': 'Cross-cut shredder for 15 sheets at a time, with overload protection and bin-full and overheat alerts. Built for everyday office use.',
      'pilot-16-cc': 'Cross-cut shredder for 16 sheets with a power-saving sleep mode, overload protection and bin-full and overheat warnings.',
      'pilot-16': 'Strip-cut version of the 16 CC: 16 sheets, a power-saving sleep mode and built-in safety alerts for everyday office shredding.',
      'pilot-22-cc': 'Cross-cut shredder for 22 sheets with a dust-proof, anti-static build and a 32.7 L bin. Stops automatically when the bin door is open.',
      'pilot-26': 'Strip-cut counterpart of the 22 CC for 26 sheets, with the same dust-proof build, 32.7 L bin and bin-door safety stop.',
      'pilot-28-cc': 'Heavy-duty cross-cut shredder for 28 sheets with a large 80 L bin. Dust-proof and anti-static, with a bin-door safety stop.',
      'pilot-8211-35': 'Heavy-duty strip-cut shredder for 35 sheets at once, with a wide 310 mm feed and 80 L bin. Dust-proof, with a bin-door safety stop.',
      'c-10-uv-mg': 'Compact note counter with auto start/stop and batching. IR, UV and magnetic sensors flag fake, double and half notes.',
      'cv-70': 'Mixed-value note counter with a front colour screen and side LED display. IR, UV and magnetic sensors flag fake, double and half notes.',
      'cbt-30': 'Table-top bundle counter with an LED display and feather-touch keypad. Voltage cut-off and dust removal keep counts steady.',
      'cbf-30': 'Floor-standing twin of the CBT-30 with the same LED display, feather-touch keypad, voltage cut-off and dust removal.',
      'pilot-2101': 'Multi-sensor currency sorter for up to 50,000 notes an hour, checking image, UV, infrared and magnetic features.'
      ,'hvlp-03': 'Lightweight HVLP gravity gun with a 0.57 L cup and built-in air and spreader control. High transfer efficiency, minimal wastage.'
      ,'hvlp-06': 'Compact HVLP gravity gun with a 0.34 L cup and a spreader control for round and fan patterns. Efficient, with minimal wastage.'
      ,'hvlp-08': 'HVLP suction-feed gun with a 1 L cup for large-surface coverage. Pressure feed tank compatible, with little material wasted.'
      ,'hvlp-08-without-cup': 'The HVLP 08 without a cup, for pressure feed tanks. Covers large surfaces with high transfer efficiency and minimal wastage.'
      ,'hp-59-n': 'High-performance gravity gun with a 0.57 L cup and built-in air control, made for fast, high-speed production work.'
      ,'hp-64-n': 'Lightweight high-performance gravity gun with a 0.34 L cup. Ideal for small to medium surfaces, with round and fan patterns.'
      ,'hp-68-n': 'Fine-detail gravity gun with a 0.14 L cup and air control for precise work, shading and blending in art, pottery and fabrics.'
      ,'hp-p-70': 'High-performance suction-feed gun with a 1 L cup for large surfaces and high-speed production. Pressure feed tank compatible.'
      ,'hp-p-70-w-o-cup': 'Cup-free version of the HP P-70 for pressure feed tanks, covering large surfaces at high production speed.'
      ,'type-59-n': 'Classic gravity gun with a 0.57 L cup, air control and a balanced handle. Spreader control gives round and fan patterns.'
      ,'type-59-s': 'Iconic Type 59 gravity gun with a 0.57 L cup, air control and a balanced handle for a firm grip. Round and fan patterns.'
      ,'type-64-n': 'Lightweight gravity gun with a 0.34 L cup and needle adjustment for better paint flow. Less operator fatigue, round and fan patterns.'
      ,'type-64-s': 'Type 64 gravity gun with a 0.34 L cup and needle adjustment for better paint flow. Light in the hand, with round and fan patterns.'
      ,'type-68-n': 'Precision gravity gun with a 0.14 L cup and air control for exquisite shading and blending. Popular for pottery, art and fabrics.'
      ,'type-p-70-with-cup': 'Large-area suction-feed gun with a 1 L cup, fluid flow control knobs and spreader control for round and fan patterns.'
      ,'type-p-70-without-cup': 'Cup-free Type P-70 for use with pressure feed tanks, built for large surfaces and high-speed production.'
      ,'type-p-80': 'Large-area gravity gun with a 0.75 L cup and 400 cc/min material output, for high-speed production.'
      ,'ab-10': 'Dual-action airbrush with a 5 ml cup and a precision stainless steel needle and nozzle, for fine free-hand and stencil work.'
      ,'ab-12': 'Dual-action airbrush with a 10 ml cup and a precision stainless steel needle and nozzle, for fine free-hand and stencil work.'
      ,'ab-15': 'Dual-action airbrush with a 15 ml cup and a precision stainless steel needle and nozzle, for fine free-hand and stencil work.'
      ,'ab-10-pro': 'Pro dual-action airbrush with a 5 ml cup and built-in air control for finer adjustment, plus a stainless steel needle and nozzle.'
      ,'ab-12-pro': 'Pro dual-action airbrush with a 10 ml cup and built-in air control for finer adjustment, plus a stainless steel needle and nozzle.'
      ,'ab-15-pro': 'Pro dual-action airbrush with a 15 ml cup and built-in air control for finer adjustment, plus a stainless steel needle and nozzle.'
      ,'ab-16-pro': 'Professional gravity airbrush in 30 ml and 60 ml cup sizes, with air control and a balanced, comfortable grip for detailed artwork.'
      ,'ag-03': 'Air blow gun with a comfortable pistol grip and smooth trigger, with 4, 12 or 18 inch extended nozzles for hard-to-reach areas.'
      ,'fg-17': 'Foam gun with an 800 ml cup for cleaning cars, glass and upholstery with low water use. Easy to operate and clean.'
      ,'fg-03': 'Triple-action foundry gun that blows air, sprays and agitates, with a fine adjustable spray worked by finger and thumb.'
      ,'pcg-01': 'Compact pressure cleaning gun with a control knob for low and high pressure, for kitchens, farms, cement plants and vehicles.'
      ,'og-03': 'Oil gun with internal atomisation, adjustable spray density and interchangeable straight and bent nozzles for service work.'
      ,'sbg-03-g': 'Gravity-feed sand blasting gun with a hardened nozzle, for quickly stripping old paint, rust and corrosion, and for etching.'
      ,'sbg-03-s': 'Suction-type sand blasting gun for large-scale work: removes paint, rust and corrosion and etches metal, stone, wood and glass.'
      ,'ubg-03': 'Under-body coating gun for anti-rust bases and soundproofing compounds, in durable all-metal construction.'
      ,'e-88': 'Plug-in electric spray gun with an 800 ml cup and no compressor needed. Reliable pump and valve design for good atomisation.'
      ,'tex-90': 'Plug-in stain removing gun with an 800 ml cup and a quick-change nozzle head, no compressor needed. For textiles and laundry.'
      ,'hg-25': 'Dual-speed 1800 W heat gun (220 to 650 degrees C) with overheat protection, for shrink packaging and paint stripping.'
      ,'bl-25': '600 W blower and vacuum with 120 CFM airflow and 16,000 rpm, for workshop, household and industrial cleaning.'
      ,'bl-26vs': 'Variable-speed blower and vacuum with 120 CFM airflow, 16,000 rpm and a copper armature, for workshop and household cleaning.'
      ,'gct-07': 'Lightweight gas cutting torch with nylon-sealed valves and non-return hose connectors, for fabrication and demolition work.'
      ,'gt-18-detachable': 'Detachable-nozzle oxy-acetylene torch for welding and brazing 0.5 to 3 mm plate, with back-fire protection and 1 and 1.2 mm tips.'
      ,'gas-torches-standard-detachable-and-swage': 'Sturdy brass-bodied welding torch in detachable or swage nozzle types, with nylon-sealed valves and non-return hose connectors.'
      ,'single-stage-regulator': 'Single-stage gas regulator for oxygen, acetylene, CO2 and argon, with a fine mesh filter, accurate gauge and leak-proof assembly.'
      ,'single-stage-regulator-2': 'Single-stage gas regulator for oxygen, acetylene, CO2 and argon, with a fine mesh filter, accurate gauge and leak-proof assembly.'
      ,'pressure-feed-tanks': 'Pressure feed tanks in 10 L and 20 L sizes that keep paint flowing to the gun, cutting refills, spills and gun weight.'
      ,'ag-16': 'Ultra-light air blow gun at just 88 g, with a comfortable pistol grip and smooth trigger. Under half the weight of the AG-03.'
      ,'gas-torches-premium-detachable-and-swage': 'Premium version of the standard gas torches: the same sturdy brass body and nylon-sealed valves, plus an in-built mixer.'
      ,'electric-airless': 'Electric airless sprayer with a 1500 W brushless motor, 3.9 L/min flow and 230 bar pressure, and dry-run, voltage and current protection.'
      ,'pneumatic-airless': 'Air-driven airless sprayer with stall-free, icing-free operation and less pulsation. Handles high-solids and solvent-free coatings.'
      ,'electro-hydraulic': 'Electro-hydraulic airless sprayer for contractors on single-phase 230 V. Sprays cement putty with a stainless steel pump.'
      ,'electro-hydraulic-copy': 'Electro-hydraulic airless sprayer for contractors on single-phase 230 V. Sprays cement putty with a stainless steel pump.'
    };
    var AREA_GEN = ['paper', 'credit-card', 'cds', 'staples', 'u-pins', 'corporate-commercial-offices', 'banking-financial-institutions', 'government-financial-institutions', 'religious-establishments', 'transport-logistics'];
    function hdArea(u) {
      var n = u.split('/').pop(), dir = u.slice(0, u.length - n.length), stem = n.replace(/.[^.]+$/, '');
      if (AREA_HD[n]) return dir + AREA_HD[n];
      /* 2026-12-11: the flat gold-circle icons (paper shredders, currency counters / sorters) are replaced by photo-style pictures in assets/img/areas/,
         generated to match the other application photos; the "-12" copies use the same picture */
      var gen = stem.replace(/-12$/, '');
      if (AREA_GEN.indexOf(gen) > -1) return dir + 'areas/' + gen + '.png?v=3';   // v3 = realistic set (2026-12-11)
      return AREA_AI.indexOf(stem) > -1 ? dir + 'hd/' + stem + '.jpg' : u;
    }
    function areasOf(sec) {
      var out = [], box = sec.querySelector('.pg-areas');
      if (box) box.querySelectorAll('td').forEach(function (td) { var im = td.querySelector('img'), c = td.cloneNode(true), t; [].forEach.call(c.querySelectorAll('br'), function (br) { br.replaceWith(' '); }); t = txt(c); if (t) out.push({ t: t, img: im ? hdArea(im.getAttribute('bv-data-src') || im.getAttribute('src')) : '' }); });
      return out;
    }
    var name = nameOf(cur), sub = subOf(cur), specs = specsOf(cur), code = codeOf(cur), feats = featuresOf(cur), areas = areasOf(cur), pic = imageOf(cur);
    var cat = cur.querySelector('a.pg-cat'), enq = cur.querySelector('a.pg-buy__btn--enq');
    var catHref = cat ? cat.getAttribute('href') : '', enqHref = enq ? enq.getAttribute('href') : '/contact-us';
    /* Buy Now + "Available on amazon" (only products with an Amazon link have them) and the product video(s):
       both live in the hidden card, so they are carried over here (2026-12-03) */
    var buyA = cur.querySelector('a.pg-buy__btn--buy'), onA = cur.querySelector('.pg-buy__on a');
    var buyHref = buyA ? buyA.getAttribute('href') : '';
    var vids = [].slice.call(cur.querySelectorAll('.pg-video'));
    /* product photos sent by the client (assets/img/evolution/<model>-1..3.jpg); first one is the hero picture */
    var GALLERY = {};
    [['evolution', 3, ['hvlp-03', 'hvlp-06', 'hvlp-08', 'hvlp-08-without-cup', 'hp-59-n', 'hp-64-n', 'hp-68-n']],
     ['legacy', 3, ['type-59-n', 'type-59-s', 'type-64-n', 'type-64-s', 'type-p-70-with-cup', 'type-p-70-without-cup', 'type-p-80']],
     ['legacy', 6, ['type-68-n']],   /* TYPE 68 N and 68 S share one card: photos 1-3 are the N, 4-6 the S */
     ['airbrush', 2, ['ab-10', 'ab-10-pro', 'ab-12', 'ab-12-pro', 'ab-15', 'ab-15-pro', 'ab-16-pro']],
     ['electric', 2, ['e-88', 'tex-90']],
     ['service', 3, ['ag-03', 'ag-16', 'fg-03', 'fg-17', 'pcg-01', 'og-03']],
     ['service', 2, ['ubg-03', 'sbg-03-g', 'sbg-03-s']],
     ['tanks', 2, ['pressure-feed-tanks']],
     ['powertools', 3, ['hg-25', 'bl-25', 'bl-26vs']],
     ['currency', 7, ['c-10-uv-mg']],   /* C-10 UV/MG */
     ['welding', 3, ['gct-07']],   /* GCT-07 */
     ['welding', 2, ['gt-18-detachable', 'single-stage-regulator', 'single-stage-regulator-2']],   /* GT 18; regulators: -1 oxygen (GRO), -2 acetylene (GRA) */
     ['welding', 4, ['gas-torches-premium-detachable-and-swage', 'gas-torches-standard-detachable-and-swage']],   /* photos 1-2 GTD, 3-4 GTS: each card covers detachable and swage */
     ['electric-airless', 6, ['electric-airless']],   /* PE-051 airless: 3 stand-version, 2 trolley-version, 1 spray gun */
     ['pneumatic-airless', 3, ['pneumatic-airless']],   /* PP 38/48/63, PP 68/79, spray gun */
     ['electro-hydraulic-airless', 3, ['electro-hydraulic']],   /* PEH 2261/2243/3071/3034 family: 2 photos + spray gun */
     ['shredders', 7, ['pilot-12-cc']],
     ['shredders', 7, ['pilot-15-cc']],
     ['shredders', 4, ['pilot-08-mc']],
     ['shredders', 8, ['pilot-16-cc']],
     ['shredders', 8, ['pilot-16']],
     ['shredders', 8, ['pilot-22-cc']],
     ['shredders', 7, ['pilot-26']],
     ['shredders', 1, ['pilot-28-cc']],
     ['shredders', 1, ['pilot-8211-35']]
    ].forEach(function (g) {
      g[2].forEach(function (s) {
        GALLERY['model-' + s] = []; for (var n = 1; n <= g[1]; n++) GALLERY['model-' + s].push('/assets/img/' + g[0] + '/' + s + '-' + n + '.jpg');
      });
    });
    GALLERY['model-electro-hydraulic-copy'] = GALLERY['model-electro-hydraulic'];   /* the page's second electro-hydraulic card shows the same photos */
    var shots = GALLERY[cur.id] || (pic ? [pic] : []);
    /* Tight crop of every product photo, measured by tools/product-crops.py: [x, y, w, h (fractions), natural w, h].
       The photos have a lot of white around the product (and some a dark edge frame); the files stay untouched and are
       cropped at display time by fitImg()/place() below, so the product fills its frame. */
    var CROPS = /*CROPS*/{"/assets/img/ab-10-pro.jpg":[0.0,0.1611,1.0,0.6769,1080,1080],"/assets/img/ab-10.jpg":[0.0,0.1435,1.0,0.7111,1080,1080],"/assets/img/ab-12-pro.jpg":[0.0,0.1546,1.0,0.6917,1080,1080],"/assets/img/ab-12.jpg":[0.0,0.1528,1.0,0.6954,1080,1080],"/assets/img/ab-15-pro.jpg":[0.0,0.1194,1.0,0.7611,1080,1080],"/assets/img/ab-15.jpg":[0.0,0.1185,1.0,0.762,1080,1080],"/assets/img/ab-16-pro.jpg":[0.125,0.0,0.75,1.0,1080,1080],"/assets/img/ag-03-image-scaled-11.jpg":[0.0396,0.057,0.9263,0.9137,2170,2560],"/assets/img/ag-16-image-11.jpg":[0.0242,0.0081,0.954,0.979,1738,2100],"/assets/img/airbrush/ab-10-1.jpg":[0.122,0.235,0.756,0.529,1000,1000],"/assets/img/airbrush/ab-10-2.jpg":[0.124,0.235,0.752,0.529,1000,1000],"/assets/img/airbrush/ab-10-pro-1.jpg":[0.108,0.238,0.784,0.524,1000,1000],"/assets/img/airbrush/ab-10-pro-2.jpg":[0.094,0.229,0.811,0.541,1000,1000],"/assets/img/airbrush/ab-12-1.jpg":[0.094,0.222,0.812,0.556,1000,1000],"/assets/img/airbrush/ab-12-2.jpg":[0.094,0.222,0.812,0.556,1000,1000],"/assets/img/airbrush/ab-12-pro-1.jpg":[0.093,0.222,0.814,0.556,1000,1000],"/assets/img/airbrush/ab-12-pro-2.jpg":[0.078,0.216,0.843,0.575,1000,1000],"/assets/img/airbrush/ab-15-1.jpg":[0.068,0.177,0.863,0.645,1000,1000],"/assets/img/airbrush/ab-15-2.jpg":[0.072,0.18,0.856,0.64,1000,1000],"/assets/img/airbrush/ab-15-pro-1.jpg":[0.088,0.192,0.825,0.617,1000,1000],"/assets/img/airbrush/ab-15-pro-2.jpg":[0.087,0.191,0.826,0.617,1000,1000],"/assets/img/airbrush/ab-16-pro-1.jpg":[0.175,0.128,0.65,0.744,1000,1000],"/assets/img/airbrush/ab-16-pro-2.jpg":[0.201,0.157,0.6,0.688,1000,1000],"/assets/img/bl-25.jpg":[0.026,0.255,0.974,0.496,1000,1000],"/assets/img/bl-25vs.png":[0.0133,0.2517,0.9733,0.4883,600,600],"/assets/img/c-10-manual-value-counter.png":[0.25,0.287,0.499,0.424,1000,1000],"/assets/img/cbf-30-bundle-counter.png":[0.248,0.128,0.479,0.73,1000,1000],"/assets/img/cbt-30-bundle-counter.png":[0.235,0.269,0.528,0.457,1000,1000],"/assets/img/currency/c-10-uv-mg-1.jpg":[0.0163,0.0179,0.9796,0.979,4175,3520],"/assets/img/currency/c-10-uv-mg-2.jpg":[0.0078,0.0021,0.9908,0.9962,4466,4228],"/assets/img/currency/c-10-uv-mg-3.jpg":[0.0326,0.0,0.9261,0.9952,1042,1042],"/assets/img/currency/c-10-uv-mg-4.jpg":[0.0199,0.0102,0.9631,0.9773,2306,2160],"/assets/img/currency/c-10-uv-mg-5.jpg":[0.0047,0.008,0.9876,0.983,1290,1000],"/assets/img/currency/c-10-uv-mg-6.jpg":[0.0,0.006,1.0,0.981,1395,1000],"/assets/img/currency/c-10-uv-mg-7.jpg":[0.0243,0.0,0.9587,0.979,1356,1000],"/assets/img/cv-70-uv-mg-ir-mixed-value-counter.png":[0.193,0.269,0.614,0.458,1000,1000],"/assets/img/e-88-image-scaled-09.jpg":[0.0313,0.0238,0.937,0.9516,2207,2560],"/assets/img/electric-airless/electric-airless-1.jpg":[0.0487,0.4575,0.9252,0.5425,3648,5472],"/assets/img/electric-airless/electric-airless-2.jpg":[0.0149,0.3125,0.9739,0.6825,3648,5472],"/assets/img/electric-airless/electric-airless-3.jpg":[0.0449,0.4,0.8765,0.6,3648,5472],"/assets/img/electric-airless/electric-airless-4.jpg":[0,0.2275,0.9925,0.7475,3648,5472],"/assets/img/electric-airless/electric-airless-5.jpg":[0.0786,0.1475,0.7866,0.8525,3648,5472],"/assets/img/electric-airless/electric-airless-6.jpg":[0,0.0625,0.9588,0.9375,3648,5472],"/assets/img/electric/e-88-1.jpg":[0.184,0.11,0.632,0.772,1000,1000],"/assets/img/electric/e-88-2.jpg":[0.183,0.104,0.633,0.766,1000,1000],"/assets/img/electric/tex-90-1.jpg":[0.165,0.151,0.669,0.722,1000,1000],"/assets/img/electric/tex-90-2.jpg":[0.155,0.141,0.69,0.738,1000,1000],"/assets/img/electro-hydraulic-airless/electro-hydraulic-1.jpg":[0,0.2325,1,0.725,3648,5472],"/assets/img/electro-hydraulic-airless/electro-hydraulic-2.jpg":[0,0.2875,0.9925,0.625,3648,5472],"/assets/img/electro-hydraulic-airless/electro-hydraulic-3.jpg":[0,0.0625,0.9588,0.9375,3648,5472],"/assets/img/evolution/hp-59-n-1.jpg":[0.3373,0.0259,0.4132,0.9491,1002,1002],"/assets/img/evolution/hp-59-n-2.jpg":[0.3004,0.016,0.3982,0.9671,1002,1002],"/assets/img/evolution/hp-59-n-3.jpg":[0.2555,0.008,0.487,0.983,1002,1002],"/assets/img/evolution/hp-64-n-1.jpg":[0.2827,0.008,0.4326,0.984,1001,1002],"/assets/img/evolution/hp-64-n-2.jpg":[0.2997,0.01,0.4006,0.981,1001,1002],"/assets/img/evolution/hp-64-n-3.jpg":[0.2577,0.008,0.4835,0.984,1001,1002],"/assets/img/evolution/hp-68-n-1.jpg":[0.2997,0.008,0.3996,0.984,1001,1001],"/assets/img/evolution/hp-68-n-2.jpg":[0.3247,0.008,0.3506,0.984,1001,1001],"/assets/img/evolution/hp-68-n-3.jpg":[0.2627,0.008,0.4705,0.984,1001,1001],"/assets/img/evolution/hvlp-03-1.jpg":[0.308,0.008,0.384,0.984,1000,1000],"/assets/img/evolution/hvlp-03-2.jpg":[0.299,0.008,0.402,0.984,1000,1000],"/assets/img/evolution/hvlp-03-3.jpg":[0.2038,0.008,0.4975,0.984,1001,1002],"/assets/img/evolution/hvlp-06-1.jpg":[0.296,0.008,0.408,0.984,1000,1000],"/assets/img/evolution/hvlp-06-2.jpg":[0.2944,0.008,0.4102,0.984,1002,1002],"/assets/img/evolution/hvlp-06-3.jpg":[0.2595,0.008,0.48,0.984,1002,1002],"/assets/img/evolution/hvlp-08-1.jpg":[0.253,0.039,0.493,0.923,1000,1000],"/assets/img/evolution/hvlp-08-2.jpg":[0.2016,0.0439,0.5978,0.9222,1002,1002],"/assets/img/evolution/hvlp-08-3.jpg":[0.2555,0.0389,0.489,0.9222,1002,1002],"/assets/img/evolution/hvlp-08-without-cup-1.jpg":[0.2255,0.0399,0.5489,0.9192,1002,1002],"/assets/img/evolution/hvlp-08-without-cup-2.jpg":[0.095,0.032,0.762,0.921,1000,1000],"/assets/img/evolution/hvlp-08-without-cup-3.jpg":[0.208,0.04,0.584,0.92,1000,1000],"/assets/img/fg-03-image-11.jpg":[0.0206,0.0107,0.9521,0.9663,1650,1867],"/assets/img/fg-17-image-scaled-11.jpg":[0.0125,0.0067,0.9809,0.9883,2560,2389],"/assets/img/gas-regulator-acetylene-1.png":[0.135,0.107,0.73,0.788,1000,1000],"/assets/img/gas-regulator-oxygen-1-01.png":[0.145,0.107,0.71,0.788,1000,1000],"/assets/img/gas-torch-detachable-1-01.png":[0.3,0.072,0.347,0.88,1000,1000],"/assets/img/gct-01.png":[0.285,0.02,0.422,0.957,1000,1000],"/assets/img/gt-18-01.png":[0.199,0.003,0.588,0.992,1000,1000],"/assets/img/hg-25.jpg":[0.043,0.058,0.915,0.942,1000,1000],"/assets/img/hp-59-n.jpg":[0.2574,0.0037,0.487,0.9963,1080,1080],"/assets/img/hp-64-n.jpg":[0.2639,0.0009,0.4722,0.9991,1080,1080],"/assets/img/hp-68-n.png":[0.262,0.0,0.476,1.0,1000,1000],"/assets/img/hp-p70-wc.jpg":[0.1241,0.0,0.7509,1.0,1080,1080],"/assets/img/hp-p70.jpg":[0.1852,0.0,0.6296,1.0,1080,1080],"/assets/img/hvlp-03.png":[0.295,0.031,0.467,0.951,1000,1000],"/assets/img/hvlp-06.jpg":[0.2639,0.0009,0.4722,0.9991,1080,1080],"/assets/img/hvlp-08-wc.jpg":[0.1046,0.0,0.7898,1.0,1080,1080],"/assets/img/hvlp-08.jpg":[0.1917,0.0,0.6157,1.0,1080,1080],"/assets/img/legacy/type-59-n-1.jpg":[0.2725,0.008,0.512,0.984,1002,1002],"/assets/img/legacy/type-59-n-2.jpg":[0.2495,0.008,0.5,0.984,1002,1002],"/assets/img/legacy/type-59-n-3.jpg":[0.2226,0.008,0.5529,0.983,1002,1002],"/assets/img/legacy/type-59-s-1.jpg":[0.2558,0.0053,0.4884,0.989,3006,3006],"/assets/img/legacy/type-59-s-2.jpg":[0.2532,0.0057,0.493,0.9877,3006,3006],"/assets/img/legacy/type-59-s-3.jpg":[0.2472,0.0063,0.5226,0.9897,3006,3006],"/assets/img/legacy/type-64-n-1.jpg":[0.263,0.008,0.473,0.984,1000,1000],"/assets/img/legacy/type-64-n-2.jpg":[0.25,0.008,0.45,0.984,1000,1000],"/assets/img/legacy/type-64-n-3.jpg":[0.249,0.008,0.502,0.984,1000,1000],"/assets/img/legacy/type-64-s-1.jpg":[0.263,0.008,0.472,0.984,1000,1000],"/assets/img/legacy/type-64-s-2.jpg":[0.275,0.008,0.451,0.984,1000,1000],"/assets/img/legacy/type-64-s-3.jpg":[0.247,0.008,0.506,0.984,1000,1000],"/assets/img/legacy/type-68-n-1.jpg":[0.2635,0.008,0.4511,0.984,1002,1002],"/assets/img/legacy/type-68-n-2.jpg":[0.276,0.008,0.404,0.984,1000,1000],"/assets/img/legacy/type-68-n-3.jpg":[0.247,0.008,0.503,0.984,1000,1000],"/assets/img/legacy/type-68-n-4.jpg":[0.278,0.008,0.445,0.984,1000,1000],"/assets/img/legacy/type-68-n-5.jpg":[0.296,0.008,0.403,0.984,1000,1000],"/assets/img/legacy/type-68-n-6.jpg":[0.263,0.008,0.474,0.984,1000,1000],"/assets/img/legacy/type-p-70-with-cup-1.jpg":[0.225,0.008,0.551,0.984,1000,1000],"/assets/img/legacy/type-p-70-with-cup-2.jpg":[0.238,0.008,0.523,0.984,1000,1000],"/assets/img/legacy/type-p-70-with-cup-3.jpg":[0.1727,0.008,0.6537,0.984,1002,1002],"/assets/img/legacy/type-p-70-without-cup-1.jpg":[0.2116,0.0259,0.5798,0.9441,1002,1002],"/assets/img/legacy/type-p-70-without-cup-2.jpg":[0.1996,0.0299,0.5978,0.9401,1002,1002],"/assets/img/legacy/type-p-70-without-cup-3.jpg":[0.1068,0.0299,0.7864,0.9401,1002,1002],"/assets/img/legacy/type-p-80-1.jpg":[0.273,0.008,0.453,0.984,1000,1000],"/assets/img/legacy/type-p-80-2.jpg":[0.286,0.008,0.429,0.984,1000,1000],"/assets/img/legacy/type-p-80-3.jpg":[0.216,0.008,0.568,0.984,1000,1000],"/assets/img/og-03-image.jpg":[0.029,0.1968,0.9421,0.6064,1001,1001],"/assets/img/pcg-01-image-scaled-11.jpg":[0.0,0.0,1.0,1.0,1557,2560],"/assets/img/pe051-stand-version-09.jpg":[0.0709,0.0735,0.8862,0.8792,2285,2028],"/assets/img/peh2239-peh2261-single-phase-09.jpg":[0.0181,0.021,0.956,0.9516,2160,2188],"/assets/img/pilot-08-mc.png":[0.28,0.175,0.44,0.647,1000,1000],"/assets/img/pilot-12-cc.png":[0.259,0.123,0.482,0.75,1000,1000],"/assets/img/pilot-15-cc.png":[0.247,0.179,0.506,0.636,1000,1000],"/assets/img/pilot-16-sc.png":[0.294,0.21,0.411,0.577,1000,1000],"/assets/img/pilot-2101-currency-sorter-12.png":[0.25,0.213,0.501,0.574,1000,1000],"/assets/img/pilot-2101-currency-sorter.png":[0.25,0.213,0.501,0.574,1000,1000],"/assets/img/pilot-22-cc.png":[0.277,0.189,0.447,0.611,1000,1000],"/assets/img/pilot-26-sc.png":[0.27,0.179,0.46,0.629,1000,1000],"/assets/img/pilot-28-cc.png":[0.299,0.193,0.402,0.601,1000,1000],"/assets/img/pilot-35-sc.png":[0.299,0.193,0.402,0.601,1000,1000],"/assets/img/pneumatic-airless/pneumatic-airless-1.jpg":[0.0674,0.215,0.9252,0.75,3648,5472],"/assets/img/pneumatic-airless/pneumatic-airless-2.jpg":[0.0187,0.2325,0.9364,0.7425,3648,5472],"/assets/img/pneumatic-airless/pneumatic-airless-3.jpg":[0,0.0625,0.9588,0.9375,3648,5472],"/assets/img/powertools/bl-25-1.jpg":[0.008,0.2378,0.984,0.4885,1001,1001],"/assets/img/powertools/bl-25-2.jpg":[0.022,0.1049,0.97,0.7952,1001,1001],"/assets/img/powertools/bl-25-3.jpg":[0.04,0.0899,0.9421,0.8092,1001,1001],"/assets/img/powertools/bl-26vs-1.jpg":[0.01,0.2567,0.982,0.4775,1001,1001],"/assets/img/powertools/bl-26vs-2.jpg":[0.008,0.1528,0.984,0.7642,1001,1001],"/assets/img/powertools/bl-26vs-3.jpg":[0.008,0.3057,0.984,0.5105,1001,1001],"/assets/img/powertools/hg-25-1.jpg":[0.034,0.038,0.9341,0.954,1001,1001],"/assets/img/powertools/hg-25-2.jpg":[0.054,0.223,0.916,0.769,1000,1000],"/assets/img/powertools/hg-25-3.jpg":[0.008,0.054,0.77,0.916,1000,1000],"/assets/img/pp-38-pp-48-pp-63-1-09.jpg":[0.042,0.0347,0.9098,0.9407,2073,2362],"/assets/img/pressure-feed-tank-05.png":[0.255,0.0,0.491,1.0,1000,1000],"/assets/img/sbg-03-g-image-scaled.jpg":[0.0021,0.0,0.9916,1.0,1425,2560],"/assets/img/sbg-03-s-image-scaled-11.jpg":[0.0,0.0074,1.0,0.9855,1843,2560],"/assets/img/service/ag-03-1.jpg":[0.138,0.059,0.764,0.933,1000,1000],"/assets/img/service/ag-03-2.jpg":[0.083,0.059,0.88,0.921,1000,1000],"/assets/img/service/ag-03-3.jpg":[0.1139,0.0589,0.7712,0.9331,1001,1001],"/assets/img/service/ag-16-1.jpg":[0.1299,0.04,0.7413,0.9191,1001,1001],"/assets/img/service/ag-16-2.jpg":[0.1179,0.04,0.7642,0.9201,1001,1001],"/assets/img/service/ag-16-3.jpg":[0.129,0.039,0.743,0.922,1000,1000],"/assets/img/service/fg-03-1.jpg":[0.1269,0.0709,0.7473,0.8581,1001,1001],"/assets/img/service/fg-03-2.jpg":[0.0749,0.0539,0.8501,0.8911,1001,1001],"/assets/img/service/fg-03-3.jpg":[0.0989,0.038,0.8032,0.9221,1001,1001],"/assets/img/service/fg-17-1.jpg":[0.0779,0.1009,0.8452,0.7972,1001,1001],"/assets/img/service/fg-17-2.jpg":[0.039,0.1369,0.9221,0.7383,1001,1001],"/assets/img/service/fg-17-3.jpg":[0.0799,0.0909,0.8402,0.8252,1001,1001],"/assets/img/service/og-03-1.jpg":[0.029,0.1968,0.9421,0.6064,1001,1001],"/assets/img/service/og-03-2.jpg":[0.016,0.2767,0.968,0.4545,1001,1001],"/assets/img/service/og-03-3.jpg":[0.022,0.246,0.955,0.603,1000,1000],"/assets/img/service/pcg-01-1.jpg":[0.256,0.048,0.488,0.904,1000,1000],"/assets/img/service/pcg-01-2.jpg":[0.2305,0.0549,0.5399,0.8901,1002,1001],"/assets/img/service/pcg-01-3.jpg":[0.233,0.06,0.534,0.88,1000,1000],"/assets/img/service/sbg-03-g-1.jpg":[0.2388,0.023,0.5235,0.955,1001,1001],"/assets/img/service/sbg-03-g-2.jpg":[0.2388,0.023,0.5235,0.955,1001,1001],"/assets/img/service/sbg-03-s-1.jpg":[0.1638,0.043,0.6723,0.9151,1001,1001],"/assets/img/service/sbg-03-s-2.jpg":[0.1638,0.043,0.6723,0.9151,1001,1001],"/assets/img/service/ubg-03-1.jpg":[0.044,0.0799,0.9231,0.8641,1001,1001],"/assets/img/service/ubg-03-2.jpg":[0.044,0.0799,0.9231,0.8631,1001,1001],"/assets/img/shredders/pilot-08-mc-1.jpg":[0.1189,0.034,0.7602,0.958,1001,1001],"/assets/img/shredders/pilot-08-mc-2.jpg":[0.138,0.037,0.703,0.942,1000,1000],"/assets/img/shredders/pilot-08-mc-3.jpg":[0.1489,0.043,0.7423,0.9351,1001,1001],"/assets/img/shredders/pilot-08-mc-4.jpg":[0.1878,0.0639,0.6394,0.8881,1001,1001],"/assets/img/shredders/pilot-12-cc-1.jpg":[0.0043,0.0003,0.9685,0.9997,2098,3135],"/assets/img/shredders/pilot-12-cc-2.jpg":[0.0,0.0,1.0,1.0,2500,3040],"/assets/img/shredders/pilot-12-cc-3.jpg":[0.0153,0.005,0.974,0.9811,1500,1006],"/assets/img/shredders/pilot-12-cc-4.jpg":[0.0271,0.0116,0.9516,0.9884,1364,1816],"/assets/img/shredders/pilot-12-cc-5.jpg":[0.0,0.0202,0.9686,0.9798,1241,1682],"/assets/img/shredders/pilot-12-cc-6.jpg":[0.0148,0.0066,0.9852,0.99,1015,1809],"/assets/img/shredders/pilot-12-cc-7.jpg":[0.0,0.0023,0.994,0.9977,1329,1760],"/assets/img/shredders/pilot-15-cc-1.jpg":[0.0464,0.0327,0.9168,0.9272,2391,2993],"/assets/img/shredders/pilot-15-cc-2.jpg":[0.0187,0.0064,0.9626,0.9863,2780,3282],"/assets/img/shredders/pilot-15-cc-3.jpg":[0.0169,0.0091,0.9705,0.9868,2372,3181],"/assets/img/shredders/pilot-15-cc-4.jpg":[0.0327,0.0,0.9673,1.0,2113,3510],"/assets/img/shredders/pilot-15-cc-5.jpg":[0.0115,0.0111,0.973,0.9852,2444,3253],"/assets/img/shredders/pilot-15-cc-6.jpg":[0.0,0.0,0.983,0.9958,2055,3338],"/assets/img/shredders/pilot-15-cc-7.jpg":[0.0038,0.0,0.9927,0.9988,3425,2485],"/assets/img/shredders/pilot-16-1.jpg":[0.0,0.0038,1.0,0.9853,2099,3135],"/assets/img/shredders/pilot-16-2.jpg":[0.0208,0.0155,0.9666,0.9762,2452,3235],"/assets/img/shredders/pilot-16-3.jpg":[0.015,0.0056,0.9703,0.9818,3267,2309],"/assets/img/shredders/pilot-16-4.jpg":[0.0,0.0,1.0,1.0,2500,3504],"/assets/img/shredders/pilot-16-5.jpg":[0.0,0.0,1.0,1.0,2500,3021],"/assets/img/shredders/pilot-16-6.jpg":[0.0,0.0,1.0,1.0,2500,4040],"/assets/img/shredders/pilot-16-7.jpg":[0.0032,0.0022,0.9936,0.9956,2500,3613],"/assets/img/shredders/pilot-16-8.jpg":[0.0025,0.0037,0.9951,0.9926,3240,2160],"/assets/img/shredders/pilot-16-cc-1.jpg":[0.0,0.0035,1.0,0.9863,2099,3135],"/assets/img/shredders/pilot-16-cc-2.jpg":[0.0042,0.0,0.9949,1.0,2368,3266],"/assets/img/shredders/pilot-16-cc-3.jpg":[0.0106,0.0082,0.9769,0.9675,3207,2308],"/assets/img/shredders/pilot-16-cc-4.jpg":[0.0,0.0,1.0,1.0,2500,3504],"/assets/img/shredders/pilot-16-cc-5.jpg":[0.0,0.0,1.0,1.0,2500,4040],"/assets/img/shredders/pilot-16-cc-6.jpg":[0.0,0.0,1.0,1.0,2500,3021],"/assets/img/shredders/pilot-16-cc-7.jpg":[0.0032,0.0022,0.9936,0.9956,2500,3613],"/assets/img/shredders/pilot-16-cc-8.jpg":[0.0025,0.0037,0.9951,0.9926,3240,2160],"/assets/img/shredders/pilot-22-cc-1.jpg":[0.0,0.0,1.0,1.0,1605,2160],"/assets/img/shredders/pilot-22-cc-2.jpg":[0.0064,0.0047,0.9873,0.9905,1257,1693],"/assets/img/shredders/pilot-22-cc-3.jpg":[0.007,0.0039,0.986,0.9923,1143,2077],"/assets/img/shredders/pilot-22-cc-4.jpg":[0.007,0.004,0.986,0.992,1143,2008],"/assets/img/shredders/pilot-22-cc-5.jpg":[0.0045,0.0041,0.9911,0.9917,1794,1933],"/assets/img/shredders/pilot-22-cc-6.jpg":[0.0044,0.0073,0.9911,0.9854,1800,1099],"/assets/img/shredders/pilot-22-cc-7.jpg":[0.0055,0.0051,0.9889,0.9898,1444,1565],"/assets/img/shredders/pilot-22-cc-8.jpg":[0.0041,0.0,0.9959,0.9953,1452,637],"/assets/img/shredders/pilot-26-1.jpg":[0.0,0.0,1.0,1.0,1605,2160],"/assets/img/shredders/pilot-26-2.jpg":[0.0064,0.0047,0.9873,0.9905,1257,1693],"/assets/img/shredders/pilot-26-3.jpg":[0.007,0.0039,0.986,0.9923,1143,2077],"/assets/img/shredders/pilot-26-4.jpg":[0.007,0.004,0.986,0.992,1143,2008],"/assets/img/shredders/pilot-26-5.jpg":[0.0045,0.0041,0.9911,0.9917,1794,1933],"/assets/img/shredders/pilot-26-6.jpg":[0.0044,0.0073,0.9911,0.9854,1800,1099],"/assets/img/shredders/pilot-26-7.jpg":[0.0055,0.0051,0.9889,0.9898,1444,1565],"/assets/img/shredders/pilot-28-cc-1.jpg":[0.0,0.0,1.0,1.0,982,1383],"/assets/img/shredders/pilot-8211-35-1.jpg":[0.0,0.0,1.0,1.0,974,1372],"/assets/img/tanks/pressure-feed-tanks-1.jpg":[0.2777,0.0349,0.4446,0.9311,1001,1002],"/assets/img/tanks/pressure-feed-tanks-2.jpg":[0.1009,0.0559,0.7982,0.9361,1001,1002],"/assets/img/tex-90-image-scaled-09.jpg":[0.0245,0.0242,0.951,0.9516,2451,2560],"/assets/img/type-59n-image-scaled-09.jpg":[0.0,0.0,1.0,1.0,1304,2560],"/assets/img/type-59s-image-scaled-09.jpg":[0.0,0.0,1.0,1.0,1255,2560],"/assets/img/type-64n-image-scaled-09.jpg":[0.0,0.0,0.9992,1.0,1221,2560],"/assets/img/type-64s-image-scaled-09.jpg":[0.0041,0.0,0.9862,0.9953,1231,2560],"/assets/img/type-68n-image-scaled-09.jpg":[0.0,0.0,0.9991,1.0,1155,2560],"/assets/img/type-p-70-w-o-cup-image-scaled-09.jpg":[0.0,0.0145,1.0,0.9707,1517,2560],"/assets/img/type-p-70-with-cup-image-scaled-09.jpg":[0.0,0.0098,1.0,0.9887,1382,2560],"/assets/img/type-p-80-image-scaled-09.jpg":[0.0,0.0,1.0,1.0,1126,2560],"/assets/img/ubg-03-image-scaled.jpg":[0.0,0.0,1.0,1.0,2560,2409],"/assets/img/welding/gas-torches-premium-detachable-and-swage-1.jpg":[0.2188,0.0569,0.4885,0.8901,1001,1001],"/assets/img/welding/gas-torches-premium-detachable-and-swage-2.jpg":[0.2837,0.0809,0.5075,0.8811,1001,1001],"/assets/img/welding/gas-torches-premium-detachable-and-swage-3.jpg":[0.257,0.034,0.448,0.92,1000,1000],"/assets/img/welding/gas-torches-premium-detachable-and-swage-4.jpg":[0.2857,0.0599,0.4685,0.9072,1001,1002],"/assets/img/welding/gas-torches-standard-detachable-and-swage-1.jpg":[0.2188,0.0569,0.4885,0.8901,1001,1001],"/assets/img/welding/gas-torches-standard-detachable-and-swage-2.jpg":[0.2837,0.0809,0.5075,0.8811,1001,1001],"/assets/img/welding/gas-torches-standard-detachable-and-swage-3.jpg":[0.257,0.034,0.448,0.92,1000,1000],"/assets/img/welding/gas-torches-standard-detachable-and-swage-4.jpg":[0.2857,0.0599,0.4685,0.9072,1001,1002],"/assets/img/welding/gct-07-1.jpg":[0.246,0.025,0.504,0.919,1000,1000],"/assets/img/welding/gct-07-2.jpg":[0.3916,0.008,0.2168,0.982,1001,1001],"/assets/img/welding/gct-07-3.jpg":[0.2478,0.027,0.5095,0.9171,1001,1001],"/assets/img/welding/gt-18-detachable-1.jpg":[0.2268,0.0509,0.6004,0.9011,1001,1001],"/assets/img/welding/gt-18-detachable-2.jpg":[0.2088,0.0589,0.6074,0.8871,1001,1001],"/assets/img/welding/single-stage-regulator-1.jpg":[0.049,0.032,0.9021,0.9361,1001,1001],"/assets/img/welding/single-stage-regulator-2-1.jpg":[0.0519,0.0309,0.8961,0.9361,1001,1002],"/assets/img/welding/single-stage-regulator-2-2.jpg":[0.0869,0.0319,0.8272,0.9351,1001,1002],"/assets/img/welding/single-stage-regulator-2.jpg":[0.0849,0.032,0.8312,0.9351,1001,1001]}/*END*/;
    function pathOf(u) { return String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, ''); }
    function fitImg(src, cls, attrs) {
      var c = CROPS[pathOf(src)];
      var img = '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(src) + '" ' + (attrs || '') + '>';
      var studio = /-airless\//.test(src) ? ' pgp-studio' : '';   /* grey studio backdrop: brightened in CSS so it blends into the card */
      return c ? '<span class="pgp-fit' + studio + '" data-fit="' + esc(pathOf(src)) + '">' + img + '</span>' : img;
    }
    function place(wrap) {
      var img = wrap.firstElementChild, c = CROPS[wrap.getAttribute('data-fit')], par = wrap.parentNode;
      if (!img || !c || !par) return;
      var cs = getComputedStyle(par);
      var W = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = par.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (W <= 0 || H <= 0) return;
      var cw = c[2] * c[4], ch = c[3] * c[5], s = Math.min(W / cw, H / ch);
      wrap.style.width = Math.round(cw * s) + 'px'; wrap.style.height = Math.round(ch * s) + 'px';
      img.style.width = (c[4] * s) + 'px'; img.style.height = (c[5] * s) + 'px';
      img.style.left = (-c[0] * c[4] * s) + 'px'; img.style.top = (-c[1] * c[5] * s) + 'px';
    }
    function placeAll(root) { [].slice.call(root.querySelectorAll('.pgp-fit')).forEach(place); }
    /* 2026-12-10: every product page shows Buy Now + "Available on amazon"; with no Amazon link they open the "Coming soon" popup instead */
    var AMZ = '<svg class="pg-buy__logo" viewBox="0 0 64 21" role="img" aria-label="Amazon"><text x="0.5" y="13" textLength="62" lengthAdjust="spacingAndGlyphs" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="16" fill="#111">amazon</text><path d="M7 15.6c11 5 25 5.2 38.5 0" fill="none" stroke="#f90" stroke-width="2.2" stroke-linecap="round"/><path d="M41.6 13.6l4.4 1.9-2.6 3.9" fill="none" stroke="#f90" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    function buyPill(cls) { if (!buyHref) return '<a class="pgp-btn pgp-btn--buy pgp-soon-open ' + (cls || '') + '" href="#coming-soon" role="button" aria-haspopup="dialog">Buy Now<span aria-hidden="true">&#8599;</span></a>'; return buyHref ? '<a class="pgp-btn pgp-btn--buy ' + (cls || '') + '" href="' + esc(buyHref) + '" target="_blank" rel="noopener nofollow sponsored">Buy Now<span aria-hidden="true">&#8599;</span></a>' : ''; }
    function onAmazon() { if (!buyHref) return '<p class="pgp-on">Available on <a class="pgp-soon-open" href="#coming-soon" role="button" aria-haspopup="dialog">' + AMZ + '</a></p>'; return buyHref && onA ? '<p class="pgp-on">Available on <a href="' + esc(buyHref) + '" target="_blank" rel="noopener nofollow sponsored">' + onA.innerHTML + '</a></p>' : ''; }
    var path = location.pathname.replace(/\/+$/, ''), seg = path.split('/').pop(), base = single ? path : path.slice(0, path.length - seg.length - 1);
    /* 2026-12-04: layout first built on TYPE 59 N, now on all product pages: no figure tiles in the hero (they repeat the spec panel); the hero shows the Download / Enquire /
       Buy Now buttons (ONCE, hero only) and the Areas of application; the Features sit below in the main column */
    var GROUPED = false;                                                  // 2026-12-04 trial: Technical Data as grouped cards on TYPE 59 N only; switched off 2026-12-08 so the page matches every other model (set seg === 'type-59-n' to bring it back)
    var LEAN = true;                                                      // 2026-12-04: the TYPE 59 N layout is now the layout of every product page
    function urlOf(sec) { return base + '/' + sec.id.replace(/^model-/, ''); }
    var seriesName = (function () {
      // same source as pg-series.js: the page's own name, else the current item of the series menu, else the title
      var own = body.getAttribute('data-pg-series'); if (own) return own;
      var a = document.querySelector('.pg-nav li.current-menu-item > a, .pg-nav li.current_page_item > a');
      var t = a ? txt(a) : document.title.split(/\s[-|–]\s|&#045;/)[0].replace(/^(Buy\s+)?(Pilot\s+)?/i, '').trim();
      return t ? t.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }) : 'Series';
    })();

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
      star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
      hand: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L2.6 15a1.5 1.5 0 0 1 2.5-1.6L8 17"/>',
      dot: '<circle cx="12" cy="12" r="3"/>'
    };
    function ic(k, cls) { return '<svg class="' + (cls || 'pgp-i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.dot) + '</svg>'; }
    function featIcon(t) {
      if (/light|ergonom|sleek/i.test(t)) return 'feather';
      if (/cup/i.test(t)) return 'cup';
      if (/air|cap|nozzle/i.test(t)) return 'wind';
      if (/control|spread|adjust|pattern/i.test(t)) return 'sliders';
      if (/efficien|transfer|wastage|accura|precis/i.test(t)) return 'target';
      if (LEAN && /handle|grip|balanc|comfort/i.test(t)) return 'hand';
      if (LEAN && /iconic|design|perform|quality|durable|robust/i.test(t)) return 'star';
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

    /* ---- 2026-12-11: Technical Data tiles + Features cards share one two-tone icon set (48 x 48): .m outline, .a orange accent, .f soft fill ---- */
    var DUO = {
  tag: '<path class="f" d="M8 8h14l18 18-14 14L8 22z"/><path class="m" d="M8 8h14l18 18-14 14L8 22z"/><circle class="a" cx="15" cy="15" r="3"/>',
  weight: '<path class="f" d="M10 41h28l-4.5-22h-19z"/><path class="m" d="M10 41h28l-4.5-22h-19z"/><path class="m" d="M19 19a5 5 0 0 1 10 0"/><path class="a" d="M18 31a6 6 0 0 1 12 0"/><path class="a" d="M24 31l2.5-3.5"/>',
  box: '<path class="f" d="M24 6l16 8-16 8-16-8z"/><path class="m" d="M24 6l16 8v19l-16 9-16-9V14z"/><path class="m" d="M8 14l16 8 16-8"/><path class="a" d="M24 22v20"/>',
  bolt: '<path class="f" d="M27 5L10 27h12l-2 16 18-23H26z"/><path class="m" d="M27 5L10 27h12l-2 16 18-23H26z"/><path class="a" d="M38 9l3-3M41 17h4M7 13H3"/>',
  plug: '<path class="f" d="M11 17h26v7a13 13 0 0 1-26 0z"/><path class="m" d="M11 17h26v7a13 13 0 0 1-26 0z"/><path class="m" d="M18 6v11M30 6v11"/><path class="a" d="M24 37v7"/>',
  wave: '<path class="m" d="M6 8v32h36"/><path class="a" d="M10 28c3-13 7-13 10 0s7 13 10 0 5-9 8-5"/>',
  shield: '<path class="f" d="M24 5l16 5.5V23c0 10-7 17-16 21C15 40 8 33 8 23V10.5z"/><path class="m" d="M24 5l16 5.5V23c0 10-7 17-16 21C15 40 8 33 8 23V10.5z"/><path class="a" d="M16.5 24l5.5 5.5 10-11"/>',
  lock: '<path class="f" d="M11 21h26v19H11z"/><rect class="m" x="11" y="21" width="26" height="19" rx="4"/><path class="m" d="M17 21v-5a7 7 0 0 1 14 0v5"/><path class="a" d="M24 28v6"/>',
  speaker: '<path class="f" d="M7 18h8l11-9v30l-11-9H7z"/><path class="m" d="M7 18h8l11-9v30l-11-9H7z"/><path class="a" d="M32 18a9 9 0 0 1 0 12M37 12a17 17 0 0 1 0 24"/>',
  speed: '<path class="f" d="M6 35a18 18 0 1 1 36 0z"/><path class="m" d="M6 35a18 18 0 1 1 36 0"/><path class="m" d="M12 22l3 2M24 12v4M36 22l-3 2"/><path class="a" d="M24 35l9-12"/><circle class="a" cx="24" cy="35" r="2.5"/>',
  gauge: '<circle class="f" cx="24" cy="22" r="16"/><circle class="m" cx="24" cy="22" r="16"/><path class="m" d="M12 22h3M33 22h3M24 10v3M15.5 13.5l2 2M32.5 13.5l-2 2"/><path class="a" d="M24 22l8-8"/><circle class="a" cx="24" cy="22" r="2.2"/><path class="m" d="M24 38v6M19 44h10"/>',
  thermo: '<path class="f" d="M20 29V10a4 4 0 0 1 8 0v19a8 8 0 1 1-8 0z"/><path class="m" d="M20 29V10a4 4 0 0 1 8 0v19a8 8 0 1 1-8 0z"/><path class="a" d="M24 16v17"/><circle class="a" cx="24" cy="35" r="2.6"/>',
  cup: '<path class="f" d="M8 8h32l-4.5 19h-23z"/><path class="m" d="M8 8h32l-4.5 19h-23z"/><path class="m" d="M24 27v6"/><path class="a" d="M11 17h26"/><path class="a" d="M24 36c-2 2.6-3 4-3 5.4a3 3 0 0 0 6 0c0-1.4-1-2.8-3-5.4z"/>',
  jar: '<path class="f" d="M12 26h24v10a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z"/><path class="m" d="M12 12a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z"/><path class="a" d="M12 26c4-3 8 3 12 0s8 3 12 0"/><path class="m" d="M17 8v4h14V8"/>',
  wind: '<path class="m" d="M6 16h22a5 5 0 1 0-5-5"/><path class="m" d="M6 33h25a5 5 0 1 1-5 5"/><path class="a" d="M6 24.5h31a4.5 4.5 0 1 0-4.5-4.5"/><circle class="f" cx="39" cy="31" r="2.5"/>',
  nozzle: '<path class="f" d="M6 17h9l8 5v4l-8 5H6z"/><path class="m" d="M6 17h9l8 5v4l-8 5H6z"/><path class="m" d="M11 17v14"/><path class="a" d="M28 24h14M28 19l12-7M28 29l12 7"/>',
  fan: '<path class="f" d="M10 24L40 9v30z"/><path class="m" d="M5 24h5"/><path class="a" d="M10 24L40 9M10 24l30 15M10 24h30"/><path class="m" d="M44 6v36M41 9l3-3 3 3M41 39l3 3 3-3"/>',
  distance: '<path class="f" d="M5 15h9v18H5z"/><path class="m" d="M5 15h9v18H5z"/><path class="m" d="M41 9v30"/><path class="a" d="M19 24h17M23 20l-4 4 4 4M32 20l4 4-4 4"/>',
  drop: '<path class="f" d="M24 5c7.5 9 11.5 14.5 11.5 21a11.5 11.5 0 0 1-23 0C12.5 19.500 16.500 14 24 5z"/><path class="m" d="M24 5c7.5 9 11.5 14.5 11.5 21a11.5 11.5 0 0 1-23 0C12.5 19.500 16.500 14 24 5z"/><path class="a" d="M17.500 28a6.500 6.500 0 0 0 6.500 6.500"/>',
  compressor: '<path class="f" d="M7 25h34a0 0 0 0 1 0 0v7a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z"/><rect class="m" x="6" y="23" width="36" height="15" rx="7.500"/><path class="m" d="M14 38v5M34 38v5M15 23v-6h11v6"/><circle class="a" cx="35" cy="15" r="4.500"/><path class="a" d="M35 15l2-2"/>',
  slot: '<path class="f" d="M5 28h38v10H5z"/><rect class="m" x="5" y="28" width="38" height="10" rx="3"/><path class="a" d="M16 6h16v22H16z"/><path class="m" d="M10 33h28"/>',
  sheets: '<path class="f" d="M14 10h22v30H14z"/><path class="m" d="M14 10h22v30H14z"/><path class="a" d="M9 15v27h22"/><path class="m" d="M20 19h10M20 25h10M20 31h6"/>',
  eye: '<path class="f" d="M4 24c6-10 12-15 20-15s14 5 20 15c-6 10-12 15-20 15S10 34 4 24z"/><path class="m" d="M4 24c6-10 12-15 20-15s14 5 20 15c-6 10-12 15-20 15S10 34 4 24z"/><circle class="a" cx="24" cy="24" r="6"/><circle class="m" cx="24" cy="24" r="1.500"/>',
  clock: '<circle class="f" cx="24" cy="24" r="17"/><circle class="m" cx="24" cy="24" r="17"/><path class="a" d="M24 13v11l7 4"/><path class="m" d="M24 7v2M41 24h-2M24 41v-2M7 24h2"/>',
  screen: '<path class="f" d="M6 9h36v24H6z"/><rect class="m" x="6" y="9" width="36" height="24" rx="3.500"/><path class="m" d="M17 41h14M24 33v8"/><path class="a" d="M12 27l6-7 5 4 8-9"/>',
  note: '<path class="f" d="M5 13h38v22H5z"/><rect class="m" x="5" y="13" width="38" height="22" rx="3"/><circle class="a" cx="24" cy="24" r="5.500"/><path class="m" d="M10 19h4M34 29h4"/>',
  hash: '<path class="m" d="M20 8l-4 32M33 8l-4 32"/><path class="a" d="M7 19h35M6 30h35"/>',
  chip: '<path class="f" d="M14 14h20v20H14z"/><rect class="m" x="14" y="14" width="20" height="20" rx="3"/><path class="m" d="M20 7v7M28 7v7M20 34v7M28 34v7M7 20h7M7 28h7M34 20h7M34 28h7"/><rect class="a" x="20" y="20" width="8" height="8" rx="1.500"/>',
  sliders: '<path class="m" d="M7 13h34M7 24h34M7 35h34"/><circle class="f" cx="16" cy="13" r="4.500"/><circle class="a" cx="16" cy="13" r="4.500"/><circle class="f" cx="31" cy="24" r="4.500"/><circle class="a" cx="31" cy="24" r="4.500"/><circle class="f" cx="20" cy="35" r="4.500"/><circle class="a" cx="20" cy="35" r="4.500"/>',
  /* features only */
  feather: '<path class="f" d="M38 7C25 7 12 15 12 30l-5 11 6-2c15 0 23-12 25-32z"/><path class="m" d="M38 7C25 7 12 15 12 30l-5 11 6-2c15 0 23-12 25-32z"/><path class="a" d="M7 41L30 17M20 27h10"/>',
  hand: '<path class="f" d="M17 24V12a3 3 0 0 1 6 0v11l1-13a3 3 0 0 1 6 0v14l1-9a3 3 0 0 1 6 0v14c0 10-5 17-14 17-6 0-10-3-13-8l-4-8a3 3 0 0 1 5-3l4 5z"/><path class="m" d="M17 24V12a3 3 0 0 1 6 0v11M24 10a3 3 0 0 1 6 0v14M31 15a3 3 0 0 1 6 0v14c0 10-5 17-14 17-6 0-10-3-13-8l-4-8a3 3 0 0 1 5-3l4 5"/>',
  dial: '<circle class="f" cx="24" cy="24" r="16"/><circle class="m" cx="24" cy="24" r="16"/><path class="m" d="M10 30l3-1.500M10 18l3 1.500M16 9l1.500 3M32 9l-1.500 3M38 18l-3 1.500"/><path class="a" d="M24 24l7-8"/><circle class="a" cx="24" cy="24" r="2.800"/>',
  target: '<circle class="f" cx="22" cy="26" r="16"/><circle class="m" cx="22" cy="26" r="16"/><circle class="m" cx="22" cy="26" r="8.500"/><circle class="a" cx="22" cy="26" r="2.500"/><path class="a" d="M23 25l15-15M32 8h8v8"/>',
  hex: '<path class="f" d="M24 5l16 9v20l-16 9-16-9V14z"/><path class="m" d="M24 5l16 9v20l-16 9-16-9V14z"/><circle class="a" cx="24" cy="24" r="6.500"/>',
  filter: '<path class="f" d="M6 9h36L28 26v13l-8 4V26z"/><path class="m" d="M6 9h36L28 26v13l-8 4V26z"/><path class="a" d="M15 16h18"/>',
  expand: '<path class="f" d="M13 13h22v22H13z"/><rect class="m" x="13" y="13" width="22" height="22" rx="2"/><path class="a" d="M6 17V6h11M42 17V6H31M6 31v11h11M42 31v11H31"/>',
  link: '<path class="f" d="M20 28a8 8 0 0 1 0-12l5-5a8 8 0 0 1 12 12l-3 3z"/><path class="m" d="M20 28a8 8 0 0 1 0-12l5-5a8 8 0 0 1 12 12l-3 3"/><path class="a" d="M28 20a8 8 0 0 1 0 12l-5 5a8 8 0 0 1-12-12l3-3"/>',
  gear: '<circle class="m" cx="24" cy="24" r="15.500" stroke-width="5" stroke-dasharray="4.870 4.870"/><circle class="f" cx="24" cy="24" r="13"/><circle class="m" cx="24" cy="24" r="13"/><circle class="a" cx="24" cy="24" r="5"/>',
  bell: '<path class="f" d="M24 6a10 10 0 0 0-10 10v8l-4 6h28l-4-6v-8A10 10 0 0 0 24 6z"/><path class="m" d="M24 6a10 10 0 0 0-10 10v8l-4 6h28l-4-6v-8A10 10 0 0 0 24 6z"/><path class="a" d="M19 37a5 5 0 0 0 10 0"/>',
  scan: '<path class="f" d="M12 14h24v20H12z"/><path class="m" d="M6 16V6h10M32 6h10v10M42 32v10H32M16 42H6V32"/><path class="a" d="M10 24h28"/>',
  sparkle: '<path class="f" d="M21 7l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path class="m" d="M21 7l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path class="a" d="M38 6v8M34 10h8M37 32v6M34 35h6"/>',
  cart: '<path class="f" d="M13 14h30l-4 16H17z"/><path class="m" d="M5 7h6l5 25h24"/><path class="m" d="M13 14h30l-4 16"/><circle class="a" cx="19" cy="39" r="3"/><circle class="a" cx="35" cy="39" r="3"/>',
  seal: '<path class="f" d="M24 5c7.500 9 11.500 14.500 11.500 21a11.500 11.500 0 0 1-23 0C12.500 19.500 16.500 14 24 5z"/><path class="m" d="M24 5c7.500 9 11.500 14.500 11.500 21a11.500 11.500 0 0 1-23 0C12.500 19.500 16.500 14 24 5z"/><path class="a" d="M18 26l5 5 8-9"/>',
  brush: '<path class="f" d="M34 5l9 9-19 19-9-9z"/><path class="m" d="M34 5l9 9-19 19-9-9z"/><path class="a" d="M15 24c-6 0-8 4-8 8a8 8 0 0 0 10 9c5 0 8-4 7-9"/>',
  star: '<path class="f" d="M24 5l5.500 12 13 1.500-9.700 9 2.700 12.800L24 33l-11.500 7.300 2.700-12.800-9.700-9 13-1.500z"/><path class="m" d="M24 5l5.500 12 13 1.500-9.700 9 2.700 12.800L24 33l-11.500 7.300 2.700-12.800-9.700-9 13-1.500z"/><circle class="a" cx="24" cy="24" r="2.500"/>',
  check: '<circle class="f" cx="24" cy="24" r="17"/><circle class="m" cx="24" cy="24" r="17"/><path class="a" d="M15.500 24.500l6 6 11-12"/>'
};
    function duo(k) { return '<svg class="pgp-duo" viewBox="0 0 48 48" aria-hidden="true">' + (DUO[k] || DUO.sliders) + '</svg>'; }
    var SPEC_KEYS = [
      [/^(code|model)/, 'tag'], [/sheet|document/, 'sheets'], [/dimension|height|depth/, 'box'], [/weight|\bkg\b|gms/, 'weight'],
      [/compressor/, 'compressor'], [/air consumption|air flow|air output/, 'wind'], [/pressure|\bbar\b/, 'gauge'],
      [/nozzle|orifice|^for (oils|thin|primers|general|medium)|\btips?\b/, 'nozzle'], [/pattern/, 'fan'], [/distance/, 'distance'],
      [/rating/, 'clock'], [/speed|rpm/, 'speed'], [/cup/, 'cup'], [/capacity|hopper|pocket|volume|tank|litre/, 'jar'],
      [/output|flow|delivery|discharge|material/, 'drop'], [/sound|noise|\bdb\b/, 'speaker'], [/temperature|heat/, 'thermo'],
      [/connection|supply|source/, 'plug'], [/voltage|\bvolts?\b|power|watt|motor|\bkw\b|electrical/, 'bolt'], [/frequency|\bhz\b/, 'wave'],
      [/security/, 'lock'], [/warranty/, 'shield'], [/photocell|sensor/, 'eye'], [/display|\bled\b|lcd|screen/, 'screen'],
      [/mechanism|interface|switch/, 'chip'], [/currency|notes?\b|\bbill/, 'note'], [/count/, 'hash'], [/feed|shred|opening|width/, 'slot']
    ];
    function specKey(l) { l = String(l).toLowerCase(); for (var i = 0; i < SPEC_KEYS.length; i++) if (SPEC_KEYS[i][0].test(l)) return SPEC_KEYS[i][1]; return 'sliders'; }
    var FEAT_KEYS = [
      [/gauge/, 'gauge'], [/sound|speaker/, 'speaker'], [/alarm|notification|voice|alert/, 'bell'], [/grip|handle|comfort|balanc|trigger/, 'hand'],
      [/light|sleek/, 'feather'], [/shading|blending|artistic|stencil|colou?r|\bink|dye|paint/, 'brush'], [/compatib|adapt/, 'link'], [/\bcup\b|tank/, 'cup'],
      [/control|adjust|spread|needle|setting|potentiometer/, 'dial'], [/\bair\b|\bcap\b|nozzle|blower|cfm|airflow/, 'wind'], [/speed|rpm|production|\bfast\b/, 'speed'],
      [/pump|motor|hydraulic|piston/, 'gear'], [/\bcart\b|transport|trolley|wheel/, 'cart'], [/plug|power supply|230v|\bport\b|connect/, 'plug'],
      [/protection|overheat|safety/, 'shield'], [/temperature|°c/, 'thermo'], [/voltage|\d+w\b|current|watt/, 'bolt'], [/leak|seal/, 'seal'], [/filter|mesh/, 'filter'], [/screen|display|lcd|tft|\bled\b/, 'screen'], [/detect|sensor|\buv\b|infrared|fake/, 'scan'],
      [/steel|brass|forged|metal|durable|construction|tungsten|valve|pin\b|bonn?et|body|diaphragm|spring|sturdy|robust|machined|component/, 'hex'],
      [/surface|coverage|large|area/, 'expand'], [/efficien|transfer|wastage|accura|precis|atomiz/, 'target'], [/clean|easy|maintenance|quick|software|updat|rust/, 'sparkle'],
      [/iconic|design|perform|quality/, 'star'], [/count|value|mix|denomination/, 'hash']
    ];
    function featKey(t) { t = String(t).toLowerCase(); for (var i = 0; i < FEAT_KEYS.length; i++) if (FEAT_KEYS[i][0].test(t)) return FEAT_KEYS[i][1]; return 'check'; }
    /* columns: the count that leaves the fewest empty tiles in the last row (5, 4 or 3 across; 2 and 1 for tiny lists) */
    function tdCols(n, max) {
      if (n < 3) return Math.max(1, n);
      var best = 3, gap = 99;
      [5, 4, 3].forEach(function (c) { if (c > (max || 5) || n < c) return; var g = (c - n % c) % c; if (g < gap) { gap = g; best = c; } });
      return best;
    }
    /* "Fluid nozzle orifice dia. (mm)" -> title "Fluid nozzle orifice dia.", value "1.0 mm" */
    function specParts(label, val) {
      var s = String(label).replace(/(?:\s*[-–*])+\s*$/, '').replace(/\s+/g, ' ').trim(), unit = '', m;
      if ((m = s.match(/^(.*?)\s*mm\s*\(inch\)?$/i))) { s = m[1]; unit = 'mm (inch)'; }
      else if ((m = s.match(/^(.*?)\s*\(([^()]{1,24})\)$/))) { s = m[1].trim(); unit = m[2].trim(); }
      var v = String(val == null ? '' : val).trim();
      if (unit === 'mm (inch)' && (m = v.match(/^(\d+(?:\.\d+)?)\s*\(\s*(\d+(?:\.\d+)?)\s*\)$/))) { v = m[1] + ' mm (' + m[2] + ' in)'; unit = ''; }   // "200(8)" -> "200 mm (8 in)"
      if (unit && v && v.toLowerCase().indexOf(unit.toLowerCase()) < 0) v += ' ' + unit;
      return { name: s, value: v };
    }

    /* ---- the page ---- */
    var prev = cards[idx - 1], next = cards[idx + 1];
    var rel = []; for (var k = 1; k < cards.length && rel.length < 3; k++) rel.push(cards[(idx + k) % cards.length]);
    var home = document.querySelector('#pi-nav a[href]');
    var h = '';
    h += '<nav class="pgp-crumb" aria-label="Breadcrumb"><a href="/">Home</a><i>/</i><a href="' + esc(base) + '">' + esc(seriesName) + '</a><i>/</i><span aria-current="page">' + esc(name) + '</span></nav>';

    h += '<section class="pgp-hero"><div class="pgp-hero__txt">';
    if (code) h += '<span class="pgp-chip">' + esc(code) + '</span>';
    h += '<h1 class="pgp-title' + (name.length > 26 ? ' pgp-title--long' : '') + '">' + esc(name) + '</h1>';
    if (sub) h += '<p class="pgp-sub">' + esc(sub) + '</p>';
    var mslug = String(cur.id || '').replace(/^model-/, ''), mdesc = MODEL_DESC[mslug];
    if (mdesc) h += '<div class="pgp-desc"><button type="button" class="pgp-desc__btn" id="pgp-desc-btn" aria-expanded="false" aria-controls="pgp-desc-panel">' +
      '<span class="pgp-desc__tx">View description</span>' +
      '<svg class="pgp-desc__ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<div class="pgp-desc__panel" id="pgp-desc-panel" role="region" aria-labelledby="pgp-desc-btn" aria-hidden="true"><p>' + esc(mdesc) + '</p></div></div>';
    if (!LEAN && figs.length) {
      h += '<ul class="pgp-figs">';
      figs.forEach(function (r) { var p = parseLabel(r[0]); h += '<li><b>' + esc(r[1]) + (p.unit ? '<small>' + esc(p.unit) + '</small>' : '') + '</b><span>' + esc(p.name) + '</span></li>'; });
      h += '</ul>';
    }
    if (areas.length && !LEAN) {
      h += '<div class="pgp-apps"><span class="pgp-label">Areas of application</span><ul>';
      areas.forEach(function (a) { h += '<li>' + (a.img ? '<img src="' + esc(a.img) + '" alt="" width="26" height="26" decoding="async">' : '') + esc(a.t) + '</li>'; });
      h += '</ul></div>';
    }
    h += '<div class="pgp-cta">';
    if (catHref) h += '<a class="pgp-btn pgp-btn--dark" href="' + esc(catHref) + '"><span class="pgp-btn__ic">' + ic('dl') + '</span>Download Catalogue<em>PDF</em></a>';
    // all product pages: "Available on amazon" always sits directly under the Buy Now button (both in one wrapper, at every width)
    h += '<a class="pgp-btn pgp-btn--line" href="' + esc(enqHref) + '">Enquire Now' + ic('go') + '</a>' + '<div class="pgp-buywrap">' + buyPill() + onAmazon() + '</div></div>';
    if (LEAN && areas.length) {                                           // TYPE 59 N: buttons, then the application cards, in the hero
      /* circular artwork (currency counters, sorters, paper shredders): shown as plain circles, no rectangular tile around them */
      var ROUNDIMG = /\/(paper|credit-card|cds|staples|u-pins|corporate-commercial-offices|banking-financial-institutions|government-financial-institutions|religious-establishments|transport-logistics)(-12)?\.png/;
      var roundAreas = false && areas.every(function (a) { return a.img && ROUNDIMG.test(a.img); });   // 2026-12-11: those icons are photos now (AREA_GEN), shown in the same rectangle tiles as every other page
      /* 2026-12-07: display-only sharpening for the soft 400px application photos (files untouched) */
      h += '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="pgpSharp" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" kernelMatrix="0 -0.45 0 -0.45 2.8 -0.45 0 -0.45 0" divisor="1" edgeMode="duplicate" preserveAlpha="true"/></filter></svg>';
      h += '<div class="pgp-heroareas"><span class="pgp-label">Areas of application</span><ul class="pgp-areas' + (roundAreas ? ' pgp-areas--round' : '') + (areas.some(function (a) { return String(a.t).length > 18; }) ? ' pgp-areas--long' : '') + '">';
      areas.forEach(function (a) { h += '<li>' + (a.img ? '<img src="' + esc(a.img) + '" alt="" width="64" height="64" decoding="async">' : '') + '<span>' + esc(a.t) + '</span></li>'; });
      h += '</ul></div>';
    }
    h += '</div>';

    h += '<div class="pgp-hero__pic"><div class="pgp-card">';
    h += shots.length ? fitImg(shots[0], 'pgp-main', 'alt="' + esc(name) + '" decoding="async" fetchpriority="high"') : '';
    // the arrows step through this model's own photos (not to other models); none when there is only one photo
    function arrowsHtml(list) {
      return '<button type="button" class="pgp-arrow pgp-arrow--l" data-step="-1" aria-label="Previous photo">' + ic('back') + '</button>' +
        '<button type="button" class="pgp-arrow pgp-arrow--r" data-step="1" aria-label="Next photo">' + ic('fwd') + '</button>' +
        '<span class="pgp-count">1 / ' + list.length + '</span>';
    }
    function thumbsHtml(list) {
      var t = '<div class="pgp-thumbs" role="tablist" aria-label="Product photos">';
      list.forEach(function (s, i) { t += '<button type="button" class="pgp-thumb' + (i ? '' : ' is-on') + '" role="tab" aria-selected="' + (i ? 'false' : 'true') + '" data-src="' + esc(s) + '" aria-label="Photo ' + (i + 1) + ' of ' + list.length + '">' + fitImg(s, '', 'alt="" decoding="async" fetchpriority="low"') + '</button>'; });
      return t + '</div>';
    }
    if (shots.length > 1) h += arrowsHtml(shots);
    h += '</div>';
    if (shots.length > 1) h += thumbsHtml(shots);
    h += '</div></section>';

    // no spec sheet -> no side panel (the buttons are in the hero); no features/video -> no main column (the spec sheet runs full width)
    var mainHas = !!(feats.length || vids.length), solo = true;           // 2026-12-11: the spec card is no longer a side column, so the body is always one column
    var mxs = GROUPED ? [] : tablesOf(cur);
    /* 2026-12-11: Technical Data as a full-width card of icon tiles, right under the hero (the old right-hand "Spec sheet" panel is gone) */
    if (specs.length && !GROUPED) {
      h += '<section class="pgp-td" aria-label="Technical data"><fieldset class="pgp-td__card"><legend class="pgp-td__title">Technical Data</legend><ul class="pgp-td__grid pgp-td__grid--c' + tdCols(specs.length) + '">';
      specs.forEach(function (r) {
        var sp = specParts(r[0], r[1]);
        h += '<li class="pgp-td__tile"><span class="pgp-td__ic">' + duo(specKey(r[0])) + '</span><b>' + esc(sp.name) + '</b><span class="pgp-td__v">' + esc(sp.value) + '</span></li>';
      });
      h += '</ul></fieldset></section>';
    }
    if (GROUPED && specs.length) {
      var GR = [['Size & capacity', 'scale', /capacity|weight|dimension|size|volume|height|length|tank|cup/i], ['Performance', 'target', /output|speed|flow|pattern|orifice|nozzle|distance|sheet|cut|mechanism|display|type/i], ['Power & air', 'zap', /pressure|air|compressor|power|volt|consum|source|hp|watt|motor/i]];
      var buckets = GR.map(function () { return []; }), more = [], idRows = [];
      specs.forEach(function (r) {
        if (/^(code|model)/i.test(r[0])) { idRows.push(r); return; }
        var air = /pressure|air|compressor|power|volt|consum|source|motor|\bhp\b|watt/i.test(r[0]);        // air / power first, so "air consumption" never lands in size
        if (air) { buckets[2].push(r); return; }
        for (var g = 0; g < 2; g++) if (GR[g][2].test(r[0])) { buckets[g].push(r); return; }
        more.push(r);
      });
      var groups = GR.map(function (g, i) { return { t: g[0], i: g[1], rows: buckets[i] }; }).filter(function (g) { return g.rows.length; });
      if (more.length) groups.push({ t: 'More details', i: 'clip', rows: more });
      h += '<section class="pgp-tech"><div class="pgp-tech__hd"><h2 class="pgp-h2">Technical Data</h2>' + (idRows.length ? '<span class="pgp-tech__id">' + esc(idRows[0][0].replace(/\s*[-–]\s*$/, '')) + ' <b>' + esc(idRows[0][1]) + '</b></span>' : '') + '</div><div class="pgp-tech__grid pgp-tech__grid--' + groups.length + '">';
      groups.forEach(function (g) {
        h += '<div class="pgp-tech__card"><div class="pgp-tech__ct"><span>' + ic(g.i) + '</span><b>' + esc(g.t) + '</b></div><dl>';
        g.rows.forEach(function (r) { var p = parseLabel(r[0]), mm = p.name.match(/^(.*)\s(mm|cm)$/i); if (mm && /^inch$/i.test(p.unit)) { p.name = mm[1]; p.unit = mm[2] + ' (inch)'; }   // "Gun distance ... mm (inch)" -> unit "mm (inch)"
        h += '<div><dt>' + esc(p.name) + '</dt><dd>' + esc(r[1]) + (p.unit ? '<small>' + esc(p.unit) + '</small>' : '') + '</dd></div>'; });
        h += '</dl></div>';
      });
      h += '</div></section>';
    }
    h += '<div class="pgp-body' + (solo ? ' pgp-body--solo' : '') + '">' + (mainHas ? '<main class="pgp-main">' : '');
    if (feats.length) {
      var fc = feats.length <= 5 ? tdCols(feats.length) : tdCols(feats.length, 4);
      h += '<h2 class="pgp-h2">Features</h2><ul class="pgp-fe pgp-fe--c' + fc + '">';
      feats.forEach(function (t, i) { h += '<li><span class="pgp-fe__ic">' + duo(featKey(t)) + '</span><span class="pgp-fe__tx">' + esc(t) + '</span><span class="pgp-fe__n">' + (i < 9 ? '0' : '') + (i + 1) + '</span></li>'; });
      h += '</ul>';
    }
    if (areas.length && !LEAN) {
      h += '<h2 class="pgp-h2">Areas of application</h2><ul class="pgp-areas">';
      areas.forEach(function (a) { h += '<li>' + (a.img ? '<img src="' + esc(a.img) + '" alt="" width="64" height="64" decoding="async">' : '') + '<span>' + esc(a.t) + '</span></li>'; });
      h += '</ul>';
    }
    /* the video sits in the left column under the features, which fills the space beside the tall spec panel */
    mxs.forEach(function (tb, k) {
      var head = k === 0 ? 'Technical Data' : 'Data';
      var first = tb.rows[0], thead = first.every(Boolean) || /^$/.test(first[0]);
      h += '<section class="pgp-tech pgp-tech--mx"><div class="pgp-tech__hd"><h2 class="pgp-h2">' + head + '</h2></div><div class="pgp-mx-wrap"><table class="pgp-mx' + (tb.cols >= 5 ? ' pgp-mx--wide' : '') + '">';
      var body = tb.rows;
      if (thead) { h += '<thead><tr>' + first.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead>'; body = tb.rows.slice(1); }
      h += '<tbody>';
      body.forEach(function (r) { h += '<tr>' + r.map(function (c, i) { return i === 0 ? '<th scope="row">' + esc(c.replace(/\s*[-–]\s*$/, '')) + '</th>' : '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; });
      h += '</tbody></table></div></section>';
    });
    if (vids.length) h += '<section class="pgp-vid"><h2 class="pgp-h2">Product Video</h2><div class="pgp-vid__box"></div></section>';
    if (mainHas) h += '</main>';
    /* 2026-12-11: old side "Spec sheet" aside removed; see the .pgp-td section above */
    if (!LEAN) {
      h += '<div class="pgp-spec__ft">';
      if (catHref) h += '<a class="pgp-btn pgp-btn--dark" href="' + esc(catHref) + '"><span class="pgp-btn__ic">' + ic('dl') + '</span>Download Catalogue<em>PDF</em></a>';
      h += '<a class="pgp-btn pgp-btn--solid" href="' + esc(enqHref) + '">Enquire Now' + ic('go') + '</a>' + buyPill('pgp-btn--wide') + onAmazon() + '</div>';
    }
    h += '</div>';


    if (rel.length) {
      h += '<section class="pgp-rel"><h2 class="pgp-h2 pgp-h2--c">Related Models</h2><div class="pgp-rel__grid pgp-rel__grid--' + rel.length + '">';
      rel.forEach(function (c) {
        var im = GALLERY[c.id] ? GALLERY[c.id][0] : imageOf(c), cd = codeOf(c), sb = subOf(c);
        h += '<a class="pgp-rel__card" href="' + esc(urlOf(c)) + '"><span class="pgp-rel__img">' + (im ? fitImg(im, '', 'alt="" decoding="async"') : '') + '</span>' +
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

    var page = document.createElement('div'); page.className = 'pgp' + (LEAN ? ' pgp--lean' : ''); page.innerHTML = h;
    cur.parentNode.insertBefore(page, cur);
    body.classList.add('pgp-on');
    /* "View description" dropdown (Office models): click toggles; Esc, a click elsewhere or a tap on another control closes it */
    (function () {
      var wrap = page.querySelector('.pgp-desc'); if (!wrap) return;
      var btn = wrap.querySelector('.pgp-desc__btn'), panel = wrap.querySelector('.pgp-desc__panel');
      function set(open) { wrap.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); panel.setAttribute('aria-hidden', open ? 'false' : 'true'); }
      btn.addEventListener('click', function () { set(!wrap.classList.contains('is-open')); });
      document.addEventListener('click', function (e) { if (wrap.classList.contains('is-open') && !wrap.contains(e.target)) set(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('is-open')) { set(false); btn.focus(); } });
    })();
    /* "Coming soon" popup for Buy Now / Available on amazon when this product has no Amazon link yet */
    (function () {
      var opener = null, box = null;
      function build() {
        box = document.createElement('div'); box.className = 'pgp-soon'; box.hidden = true;
        box.innerHTML = '<div class="pgp-soon__card" role="dialog" aria-modal="true" aria-labelledby="pgp-soon-t">' +
          '<button class="pgp-soon__x" type="button" aria-label="Close">&times;</button>' +
          '<div class="pgp-soon__logo">' + AMZ + '</div>' +
          '<h3 id="pgp-soon-t" class="pgp-soon__t">Coming <span>soon</span></h3>' +
          '<p class="pgp-soon__p"><b>' + esc(name) + '</b> will be on Amazon shortly. Until then, our team can quote and ship it to you directly.</p>' +
          '<div class="pgp-soon__btns"><a class="pgp-btn pgp-btn--solid" href="' + esc(enqHref) + '">Enquire Now' + ic('go') + '</a><button class="pgp-btn pgp-btn--line pgp-soon__ok" type="button">Close</button></div></div>';
        page.appendChild(box);
        box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.pgp-soon__x, .pgp-soon__ok')) close(); });
      }
      function open(from) { if (!box) build(); opener = from; box.hidden = false; void box.offsetWidth; box.classList.add('is-on'); document.documentElement.classList.add('pgp-soon-lock'); box.querySelector('.pgp-soon__ok').focus(); }
      function close() { if (!box || box.hidden) return; box.classList.remove('is-on'); document.documentElement.classList.remove('pgp-soon-lock'); setTimeout(function () { box.hidden = true; }, 220); if (opener) opener.focus(); }
      page.addEventListener('click', function (e) { var a = e.target.closest('.pgp-soon-open'); if (a) { e.preventDefault(); open(a); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    })();
    /* the card's own video block moves into the new page, so its click-to-play poster keeps working */
    var vbox = page.querySelector('.pgp-vid__box');
    if (vbox) vids.forEach(function (v) { vbox.appendChild(v); });
    /* photo thumbnails switch the big picture */
    var mainImg = page.querySelector('img.pgp-main'), thumbs = [].slice.call(page.querySelectorAll('.pgp-thumb')), shot = 0, countEl = page.querySelector('.pgp-count');
    function showShot(i) {
      if (!mainImg || !shots.length) return;
      shot = (i + shots.length) % shots.length;
      mainImg.src = shots[shot];
      if (mainImg.parentNode.classList.contains('pgp-fit')) { mainImg.parentNode.setAttribute('data-fit', pathOf(shots[shot])); place(mainImg.parentNode); }
      thumbs.forEach(function (o, k) { var on = k === shot; o.classList.toggle('is-on', on); o.setAttribute('aria-selected', on ? 'true' : 'false'); });
      if (countEl) countEl.textContent = (shot + 1) + ' / ' + shots.length;
    }
    function wireGallery() {
      thumbs = [].slice.call(page.querySelectorAll('.pgp-thumb')); countEl = page.querySelector('.pgp-count');
      thumbs.forEach(function (t, k) { t.addEventListener('click', function () { showShot(k); }); });
      page.querySelectorAll('.pgp-arrow[data-step]').forEach(function (b) {
        b.addEventListener('click', function () { showShot(shot + Number(b.getAttribute('data-step'))); });
      });
    }
    wireGallery();
    /* Photos for any model: drop /assets/img/products/<model>-1.jpg, -2.jpg, ... (model = the last part of its address,
       e.g. type-59-n-1.jpg). If <model>-1.jpg exists they replace the single card picture and the arrows + thumbnails appear. */
    if (!GALLERY[cur.id] && window.fetch) {
      var slug = cur.id.replace(/^model-/, ''), found = [];
      (function probe(n) {
        var u = '/assets/img/products/' + slug + '-' + n + '.jpg';
        if (n > 12) return done();
        fetch(u, { method: 'HEAD' }).then(function (r) { if (r.ok && /image/.test(r.headers.get('content-type') || '')) { found.push(u); probe(n + 1); } else done(); }, done);
      })(1);
      function done() {
        if (!found.length) return;
        shots = found;
        var card = page.querySelector('.pgp-card');
        if (!mainImg && card) { card.insertAdjacentHTML('afterbegin', fitImg(shots[0], 'pgp-main', 'alt="' + esc(name) + '" decoding="async" fetchpriority="high"')); mainImg = page.querySelector('img.pgp-main'); }
        if (shots.length > 1 && card) { card.insertAdjacentHTML('beforeend', arrowsHtml(shots)); card.insertAdjacentHTML('afterend', thumbsHtml(shots)); wireGallery(); }
        showShot(0); placeAll(page);
      }
    }
    placeAll(page);
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { placeAll(page); }); [].slice.call(page.querySelectorAll('.pgp-fit')).forEach(function (w) { ro.observe(w.parentNode); }); }
    else window.addEventListener('resize', function () { placeAll(page); });
    document.title = name + (seriesName ? ' - ' + seriesName : '') + ' | Pilot India';

    /* ---- enquiry form: same endpoint and rules as the Contact page ---- */
    var form = page.querySelector('.pgp-form'), status = page.querySelector('.pgp-status'), done = page.querySelector('.pgp-done');
    function mark(k, msg) { var f = form.querySelector('[data-f="' + k + '"]'); if (!f) return; f.classList.toggle('is-bad', !!msg); var e = f.querySelector('em'); if (e) e.textContent = msg || ''; }
    form.addEventListener('input', function (e) { var f = e.target.closest('[data-f]'); if (f && f.classList.contains('is-bad')) mark(f.getAttribute('data-f'), ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.classList.contains('is-busy')) return;
      var el = form.elements, v = { topic: TOPIC, name: el.name.value.trim(), company: el.company.value.trim(), email: el.email.value.trim(), phone: el.phone.value.trim(), country: el.country.value.trim(), message: el.message.value.trim(), consent: el.consent.checked, website: el.website.value, page: location.pathname };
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
