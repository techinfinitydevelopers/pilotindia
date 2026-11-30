// CLS audit: loads every page of the local site (from /sitemap.xml) in headless Chrome and reports Cumulative Layout Shift.
//   node tools/cls-audit.mjs [--mobile] [--scroll] [--only=substring] [--base=http://127.0.0.1:8080] [--json=out.json]
// CLS is computed the way Chrome does (largest session window: shifts less than 1 s apart, window at most 5 s), from load
// until 3 s after the load event; with --scroll the page is then scrolled to the bottom slowly and shifts during that are
// reported separately (lazy images, late fonts). For every page the biggest shifting elements are listed, so a fix can target them.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const BASE = args.base || 'http://127.0.0.1:8080';
const MOBILE = !!args.mobile, SCROLL = !!args.scroll;
const xml = await (await fetch(BASE + '/sitemap.xml')).text();
let urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(/^https?:\/\/[^/]+/, ''));
if (!urls.includes('/')) urls.unshift('/');
if (args.only) urls = urls.filter(u => u.includes(args.only));

const OBS = () => {
  window.__ls = [];
  const describe = n => { if (!n || !n.tagName) return '?'; let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : []; if (c.length) s += '.' + c.join('.'); return s; };
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__ls.push({ t: e.startTime, v: e.value, phase: window.__phase || 'load', src: (e.sources || []).map(s => ({ n: describe(s.node), dy: Math.round(s.currentRect.y - s.previousRect.y), dh: Math.round(s.currentRect.height - s.previousRect.height) })) });
    }
  }).observe({ type: 'layout-shift', buffered: true });
};
function sessionCls(list) {
  let best = 0, cur = 0, start = -1, last = -1;
  for (const e of list) {
    if (start < 0 || e.t - last > 1000 || e.t - start > 5000) { cur = 0; start = e.t; }
    cur += e.v; last = e.t; if (cur > best) best = cur;
  }
  return best;
}

const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
const results = [];
async function run(url) {
  const c = await b.newContext(MOBILE ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, r => r.abort());
  await c.addInitScript(OBS);
  const p = await c.newPage();
  try {
    await p.goto(BASE + url, { waitUntil: 'load', timeout: 90000 });
    await p.waitForTimeout(3000);
    if (SCROLL) {
      await p.evaluate(() => { window.__phase = 'scroll'; });
      await p.evaluate(async () => { const H = () => document.documentElement.scrollHeight; for (let y = 0; y < H(); y += innerHeight * 0.6) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } });
      await p.waitForTimeout(800);
    }
    const ls = await p.evaluate(() => window.__ls);
    const load = ls.filter(e => e.phase === 'load'), scr = ls.filter(e => e.phase === 'scroll');
    const agg = {};
    for (const e of load) for (const s of e.src) { agg[s.n] = (agg[s.n] || 0) + e.v / Math.max(1, e.src.length); }
    const top = Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, v]) => n + ' ' + v.toFixed(3));
    const shifts = load.map(e => ({ t: Math.round(e.t), v: +e.v.toFixed(4), src: e.src.slice(0, 3) }));
    results.push({ url, cls: +sessionCls(load).toFixed(4), scroll: +sessionCls(scr).toFixed(4), top, shifts });
  } catch (e) { results.push({ url, error: e.message.split('\n')[0] }); }
  await c.close();
}
const queue = urls.slice(); const N = +(args.par || 4);
await Promise.all(Array.from({ length: N }, async () => { while (queue.length) await run(queue.shift()); }));
await b.close();
results.sort((a, b) => (b.cls || 0) - (a.cls || 0));
for (const r of results) {
  if (r.error) { console.log('ERR ', r.url, r.error); continue; }
  if (r.cls >= (+args.min || 0)) console.log(r.cls.toFixed(3).padStart(6), SCROLL ? ('scroll ' + r.scroll.toFixed(3)).padEnd(13) : '', r.url.padEnd(60), r.top.join(' | '));
}
const bad = results.filter(r => r.cls > 0.1).length, mid = results.filter(r => r.cls > 0.05 && r.cls <= 0.1).length;
console.log('\npages', results.length, ' CLS > 0.1:', bad, ' 0.05-0.1:', mid, ' max', Math.max(...results.map(r => r.cls || 0)).toFixed(3));
if (args.json) fs.writeFileSync(args.json, JSON.stringify(results, null, 1));
process.exit(0);
