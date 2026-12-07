// Scans every product-page photo (main card + gallery thumbs, all models, all 16 pages) and writes tools/product-photo-scan.json:
//   { path: { W, H, crop:[x,y,w,h] (fractions of the file), photo: bool, ... } }
// "crop" = the content box once the flat white / grey bars baked into the file are removed.
// "photo" = after cropping, the picture runs to the edges (a real photograph, not a cut-out on white): pg-product.js fills the
// card with it instead of letterboxing it. Needs the site running on localhost:8080 and playwright-core + Chrome.
//   node tools/scan-product-photos.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'pilotindia-clone';
const pages = fs.readdirSync(path.join(ROOT, 'pages')).filter(f => f.endsWith('.html'))
  .filter(f => fs.readFileSync(path.join(ROOT, 'pages', f), 'utf8').includes('pg-product.css'));
const targets = [];
for (const f of pages) {
  const html = fs.readFileSync(path.join(ROOT, 'pages', f), 'utf8');
  const base = '/' + f.replace(/\.html$/, '');
  const ids = [...new Set([...html.matchAll(/id="model-([a-z0-9-]+)"/g)].map(m => m[1]))];
  for (const id of ids) targets.push(base + '/' + id);
}
const ONLY = process.argv.includes('--analyze-only') && fs.existsSync('tools/product-photo-scan.json');   // reuse the photo list from the last full scan
console.log(pages.length + ' pages, ' + targets.length + ' model pages');

const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-gpu'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const imgs = new Map();   // path -> [pages]
if (ONLY) Object.keys(JSON.parse(fs.readFileSync('tools/product-photo-scan.json', 'utf8'))).forEach(p => imgs.set(p, ['cached']));
for (let i = 0; i < (ONLY ? 0 : targets.length); i++) {
  const t = targets[i];
  const pg = await ctx.newPage();
  await pg.addInitScript(() => { try { sessionStorage.setItem('pi_lead_t0', String(Date.now() + 1e9)); } catch (e) {} });
  try {
    await pg.goto('http://localhost:8080' + t + '?nopreloader=1', { waitUntil: 'commit' });
    await pg.waitForSelector('.pgp-card', { timeout: 15000 });
    await pg.waitForTimeout(900);
    const list = await pg.evaluate(() => {
      const out = [];
      const m = document.querySelector('.pgp-card img'); if (m) out.push(m.getAttribute('src'));
      document.querySelectorAll('.pgp-thumb').forEach(t => out.push(t.getAttribute('data-src')));
      return out;
    });
    list.forEach(u => { if (!u) return; const p = u.replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, ''); if (!imgs.has(p)) imgs.set(p, []); imgs.get(p).push(t); });
  } catch (e) { console.log('skip', t, e.message.split('\n')[0]); }
  await pg.close();
  if (i % 10 === 9) console.log(' ...' + (i + 1));
}
console.log(imgs.size + ' distinct photos');

const pg = await ctx.newPage();
await pg.goto('http://localhost:8080/about-us?nopreloader=1', { waitUntil: 'commit' });
await pg.waitForTimeout(1500);
const res = {};
for (const p of imgs.keys()) {
  res[p] = await pg.evaluate(async (p) => {
    const img = new Image(); img.src = p;
    try { await img.decode(); } catch (e) { return { err: 'decode' }; }
    const W = img.naturalWidth, H = img.naturalHeight;
    const sc = Math.min(1, 360 / Math.max(W, H));
    const w = Math.max(8, Math.round(W * sc)), h = Math.max(8, Math.round(H * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);   // transparent PNGs are judged on white, like the card
    const d = x.getImageData(0, 0, w, h).data;
    const px = (i, j) => { const k = (j * w + i) * 4; return [d[k], d[k + 1], d[k + 2], d[k + 3]]; };
    // background = the most common colour among the border pixels; flat bars are within a small distance of it
    const ring = [];
    for (let i = 0; i < w; i++) { ring.push(px(i, 0), px(i, h - 1)); }
    for (let j = 0; j < h; j++) { ring.push(px(0, j), px(w - 1, j)); }
    const key = v => (v[0] >> 4) + ',' + (v[1] >> 4) + ',' + (v[2] >> 4) + ',' + (v[3] >> 6);
    const cnt = {}; ring.forEach(v => { const k = key(v); cnt[k] = (cnt[k] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    const bgv = ring.find(v => key(v) === top[0]);
    const near = v => v[3] < 24 || (Math.abs(v[0] - bgv[0]) < 14 && Math.abs(v[1] - bgv[1]) < 14 && Math.abs(v[2] - bgv[2]) < 14);
    const rowHit = new Array(h).fill(0), colHit = new Array(w).fill(0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!near(px(i, j))) { rowHit[j]++; colHit[i]++; }
    const rT = Math.max(2, w * 0.012), cT = Math.max(2, h * 0.012);
    let y0 = 0; while (y0 < h && rowHit[y0] < rT) y0++;
    let y1 = h - 1; while (y1 > y0 && rowHit[y1] < rT) y1--;
    let x0 = 0; while (x0 < w && colHit[x0] < cT) x0++;
    let x1 = w - 1; while (x1 > x0 && colHit[x1] < cT) x1--;
    // how much of the cropped box's outer edge is NOT background: high = a photograph that runs to its edges
    let edge = 0, tot = 0;
    for (let i = x0; i <= x1; i++) for (const j of [y0, y1]) { tot++; if (!near(px(i, j))) edge++; }
    for (let j = y0; j <= y1; j++) for (const i of [x0, x1]) { tot++; if (!near(px(i, j))) edge++; }
    // median luminance of a 2px band just inside the cropped box: ~white = the picture melts into the white card, lower = a visible rectangle
    const bl = [];
    for (let k = 0; k < 2; k++) {
      for (let i = x0; i <= x1; i++) { for (const j of [y0 + k, y1 - k]) { const v = px(i, j); bl.push(0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]); } }
      for (let j = y0; j <= y1; j++) { for (const i of [x0 + k, x1 - k]) { const v = px(i, j); bl.push(0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]); } }
    }
    bl.sort((a, b) => a - b); const med = bl[bl.length >> 1];
    const cw = (x1 - x0 + 1) / w, ch = (y1 - y0 + 1) / h;
    return { W, H, crop: [+(x0 / w).toFixed(4), +(y0 / h).toFixed(4), +cw.toFixed(4), +ch.toFixed(4)], bg: bgv.slice(0, 3), edge: +(edge / tot).toFixed(3), ringMed: Math.round(med), bgShare: +(top[1] / ring.length).toFixed(2) };
  }, p);
}
await b.close();
for (const [p, r] of Object.entries(res)) { r.pages = (imgs.get(p) || []).length; r.photo = !r.err && r.ringMed < 238; }
fs.writeFileSync('tools/product-photo-scan.json', JSON.stringify(res, null, 1));
const photos = Object.entries(res).filter(([, r]) => r.photo);
console.log('photos (fill):', photos.length, ' with bars to crop:', Object.values(res).filter(r => !r.err && (r.crop[2] < 0.97 || r.crop[3] < 0.97)).length);
