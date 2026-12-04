"""Measures the tight bounding box of every product photo used on model pages and writes it into
pilotindia-clone/assets/js/pg-product.js between /*CROPS*/ and /*END*/. Image files are never touched:
the product page crops at display time (2026-12-03). Usage: python tools/product-crops.py <imgs.json>
imgs.json = { page: [[cardId, "/assets/img/x.jpg"], ...] } (collect it from the rendered pages)."""
import sys, json, re, os, glob
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', 'pilotindia-clone')
urls = set()
for rows in json.load(open(sys.argv[1], encoding='utf8')).values():
    for _id, u in rows:
        if u: urls.add(u)
for folder in ('evolution', 'legacy', 'airbrush', 'electric', 'service', 'tanks', 'powertools', 'welding', 'electric-airless', 'pneumatic-airless', 'electro-hydraulic-airless', 'shredders', 'currency', 'products'):            # photo sets supplied per model (GALLERY in pg-product.js, or the products/ drop folder)
    for f in glob.glob(os.path.join(ROOT, 'assets', 'img', folder, '*.jpg')):
        urls.add('/assets/img/' + folder + '/' + os.path.basename(f))

def studio_box(path):
    """Grey studio backdrop: the product is the dark/chrome part (luminance < 205). Rows and columns with at least 2% dark
    pixels bound it, plus a 3% pad. Works on a 400px copy; the file itself is never touched. (2026-12-04)"""
    im = Image.open(path).convert('L'); W0, H0 = im.size
    s = im.copy(); s.thumbnail((400, 400)); a = np.asarray(s).astype(float); h, w = a.shape
    m = a < 205
    r = np.where(m.sum(axis=1) >= 0.02 * w)[0]; c = np.where(m.sum(axis=0) >= 0.02 * h)[0]
    if not len(r) or not len(c): return None
    x0, y0, x1, y1 = c[0] / w, r[0] / h, (c[-1] + 1) / w, (r[-1] + 1) / h
    pad = 0.03
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(1, x1 + pad), min(1, y1 + pad)
    return [round(x0, 4), round(y0, 4), round(x1 - x0, 4), round(y1 - y0, 4), W0, H0]

def box(path):
    im = Image.open(path).convert('RGBA'); a = np.asarray(im).astype(int); h, w = a.shape[:2]
    bd = np.concatenate([a[0, :, :3], a[-1, :, :3], a[:, 0, :3], a[:, -1, :3]])
    if os.path.basename(os.path.dirname(path)).endswith('-airless'): return studio_box(path)   # grey studio backdrop, not white
    rgb, al = a[..., :3], a[..., 3]
    lum = rgb.mean(axis=2)
    m = 0
    edge = np.concatenate([lum[0, :], lum[-1, :], lum[:, 0], lum[:, -1]])
    if edge.mean() < 215: m = 8                       # a dark frame is baked into the edge: skip it
    bg = (al < 24) | (rgb.min(axis=2) >= 238)
    c = ~bg
    if m: c[:m, :] = False; c[-m:, :] = False; c[:, :m] = False; c[:, -m:] = False
    rows = np.where(c.sum(axis=1) >= 2)[0]; cols = np.where(c.sum(axis=0) >= 2)[0]
    if not len(rows) or not len(cols): return None
    y0, y1, x0, x1 = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
    pad = int(round(0.025 * max(w, h)))
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)
    if m: x0, y0, x1, y1 = max(x0, m), max(y0, m), min(x1, w - m), min(y1, h - m)
    return [round(x0 / w, 4), round(y0 / h, 4), round((x1 - x0) / w, 4), round((y1 - y0) / h, 4), w, h]

crops = {}
for u in sorted(urls):
    p = os.path.join(ROOT, u.lstrip('/'))
    if not os.path.exists(p): print('missing', u); continue
    b = box(p)
    if b: crops[u] = b
js = os.path.join(ROOT, 'assets', 'js', 'pg-product.js')
s = open(js, encoding='utf8').read()
new = '/*CROPS*/' + json.dumps(crops, separators=(',', ':')) + '/*END*/'
s2, n = re.subn(r'/\*CROPS\*/.*?/\*END\*/', lambda _m: new, s, flags=re.S)
if not n: sys.exit('markers not found in pg-product.js')
open(js, 'w', encoding='utf8', newline='').write(s2)
for u, b in list(crops.items())[:6]: print(u, b)
print(len(crops), 'crops written')
