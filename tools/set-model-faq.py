"""Puts the product FAQs from the SEO worksheet ("product faq & 2liner" block) on each model's page.

Data: tools/product-faq-sheet.json (one row per sheet model: model, series page, card id, Q&A list;
card = null means the row is held: the site has no one-to-one card for it, see "hold").

Model pages are the series pages in model view (URL /<series>/<model>, card id model-<model>).
- Single-card series page (only one model): its FAQ section is replaced by the model's FAQ; it is always shown.
- Multi-card series page: one FAQ block per model is added before the series FAQ, class pi-faq--model.
  It shows only in model view on its own card (pi-accordion.css + pi-accordion.js sync .is-current).
  The series FAQ loses pi-faq--keep so model view hides it and the list view keeps it.

  python -X utf8 tools/set-model-faq.py [--dry]
"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', 'pilotindia-clone'))
DATA = os.path.join(HERE, 'product-faq-sheet.json')

CHEV = '<span class="pi-acc__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span>'


def items_html(qa, prefix):
    out = ''
    for i, (q, a) in enumerate(qa, 1):
        op = False   # every item starts closed (client rule, 2026-12-22)
        out += ('<div class="pi-acc__item" data-slot="accordion-item" data-state="%s"><h3 class="pi-acc__h"><button type="button" class="pi-acc__trigger" data-slot="accordion-trigger" id="%s-t%d" aria-expanded="%s" aria-controls="%s-p%d"><span class="pi-acc__n">%02d</span><span class="pi-acc__q">%s</span>%s</button></h3><div class="pi-acc__panel" data-slot="accordion-content" id="%s-p%d" role="region" aria-labelledby="%s-t%d"%s><div class="pi-acc__inner"><div class="pi-acc__a">%s</div></div></div></div>'
                % ('open' if op else 'closed', prefix, i, 'true' if op else 'false', prefix, i, i,
                   html.escape(q, quote=False), CHEV, prefix, i, prefix, i,
                   '' if op else ' inert',
                   ''.join('<p>%s</p>' % html.escape(x, quote=False) for x in a.split('\n') if x.strip())))
    return out


def model_section(card, qa, keep, n=0):
    prefix = 'pi-acc-' + card.replace('model-', '') + ('-%d' % n if n else '')
    if keep:   # single-card page: same markup as the other FAQ sections, always shown
        head = '<section class="pi-faq pi-faq--keep" id="faq">'
    else:
        head = '<section class="pi-faq pi-faq--model" data-model="%s" id="faq-%s">' % (card, card)
    return (head + '<div class="pi-faq__wrap"><div class="pi-faq__side"><h2 class="pi-faq__h">FAQs</h2></div>'
            '<div class="pi-acc" data-slot="accordion" data-type="single">' + items_html(qa, prefix) + '</div></div></section>')


def card_count(s):
    return len(set(re.findall(r'class="[^"]*\bpg-prod--desk\b[^"]*"[^>]*\bid="(model-[^"]+)"', s)))


BLOCK_RE = re.compile(r'<section class="pi-faq pi-faq--model".*?</section>\n*', re.S)


def apply_page(series, rows, dry):
    """Idempotent: earlier model blocks are removed first, then the blocks for `rows` go in their place."""
    p = os.path.join(ROOT, 'pages', series + '.html')
    s = open(p, encoding='utf8', newline='').read()
    n_cards = card_count(s)
    m = BLOCK_RE.search(s)
    pos = m.start() if m else None
    s = BLOCK_RE.sub('', s)
    i = s.find('<section class="pi-faq')
    by_card = {}   # one section per card: models sharing a card run on as one list (01, 02 ... 06 ...)
    for r in rows:
        by_card.setdefault(r['card'], []).extend(r['qa'])
    blocks = ''.join(model_section(card, qa, keep=False) + '\n' for card, qa in by_card.items())
    if n_cards == 1:
        # single model page: the series FAQ is replaced by the model blocks (the card is always on show)
        if pos is not None:
            start = end = pos
        else:
            assert i >= 0, 'no FAQ section in ' + p
            start, end = i, s.index('</section>', i) + len('</section>')
        s = s[:start] + blocks + s[end:]
        how = 'replaced series FAQ with %d block(s): %s' % (len(rows), ', '.join(sorted({r['card'] for r in rows})))
    else:
        assert i >= 0, 'no series FAQ section in ' + p
        head = s[i:s.index('>', i) + 1]
        new_head = head.replace(' pi-faq--keep', '', 1)   # model view hides the series FAQ (pg-product.css); list view shows it
        start = pos if pos is not None else i
        s = s[:start] + blocks + s[start:].replace(head, new_head, 1)
        how = 'model FAQ blocks: %d, series FAQ kept for list view' % len(rows)
    if not dry:
        open(p, 'w', encoding='utf8', newline='').write(s)
    print(series.ljust(28), how, '(dry)' if dry else '')


def bump_assets(dry):
    """Cache-bust the accordion css/js on every page that loads them (new sync + model rules)."""
    n = 0
    for dp, _, files in os.walk(ROOT):
        for f in files:
            if not f.endswith('.html'):
                continue
            fp = os.path.join(dp, f)
            t = open(fp, encoding='utf8', newline='').read()
            t2 = t.replace('assets/css/pi-accordion.css?v=2"', 'assets/css/pi-accordion.css?v=3"').replace(
                'assets/js/pi-accordion.js?v=1"', 'assets/js/pi-accordion.js?v=2"')
            if t2 != t:
                n += 1
                if not dry:
                    open(fp, 'w', encoding='utf8', newline='').write(t2)
    print('asset version bumped on', n, 'pages' + (' (dry)' if dry else ''))


CSS_ADD = ('\n/* product FAQ per model: shown only in model view on its own card (set-model-faq.py) */\n'
           '.pi-faq--model{display:none}\n'
           'body.pg-view-model .pi-faq--model.is-current{display:block}\n'
           '/* a model view with no product FAQ of its own keeps the series FAQ */\n'
           'body.pg-view-model #faq.pi-faq.pi-faq--fallback{display:block !important}\n')
JS_ADD = ('\n;(function () {\n'
          '  /* marks the product FAQ block of the model on show (.pg-prod.is-shown); no block -> series FAQ stays */\n'
          '  function syncModelFaq() {\n'
          '    var cur = document.querySelector(\'.pg-prod.is-shown\'), id = cur ? cur.id : \'\';\n'
          '    var blocks = document.querySelectorAll(\'.pi-faq--model\'), has = false;\n'
          '    for (var i = 0; i < blocks.length; i++) {\n'
          '      var on = !!id && blocks[i].getAttribute(\'data-model\') === id;\n'
          '      blocks[i].classList.toggle(\'is-current\', on);\n'
          '      if (on) has = true;\n'
          '    }\n'
          '    var faq = document.getElementById(\'faq\');\n'
          '    if (faq) faq.classList.toggle(\'pi-faq--fallback\', !!id && !has);\n'
          '  }\n'
          '  syncModelFaq();\n'
          '  if (window.MutationObserver) new MutationObserver(syncModelFaq).observe(document.body, { subtree: true, attributes: true, attributeFilter: [\'class\'] });\n'
          '})();\n')


def add_assets(dry):
    css = os.path.join(ROOT, 'assets', 'css', 'pi-accordion.css')
    js = os.path.join(ROOT, 'assets', 'js', 'pi-accordion.js')
    c = open(css, encoding='utf8', newline='').read()
    j = open(js, encoding='utf8', newline='').read()
    if '.pi-faq--model' not in c:
        c += CSS_ADD
    if 'syncModelFaq' not in j:
        j += JS_ADD
    if not dry:
        open(css, 'w', encoding='utf8', newline='').write(c)
        open(js, 'w', encoding='utf8', newline='').write(j)
    print('pi-accordion.css / .js updated' + (' (dry)' if dry else ''))


def main():
    dry = '--dry' in sys.argv
    rows = json.load(open(DATA, encoding='utf8'))
    placed = [r for r in rows if r['card']]
    by = {}
    for r in placed:
        by.setdefault(r['series'], []).append(r)
    add_assets(dry)
    for series in by:
        apply_page(series, by[series], dry)
    bump_assets(dry)
    held = [r['model'] for r in rows if not r['card']]
    print('placed', len(placed), '| held', len(held), ':', ', '.join(held))


if __name__ == '__main__':
    main()
