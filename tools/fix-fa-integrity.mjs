// 2026-12-04: the mirrored Font Awesome link keeps the CDN's integrity hash, but the local assets/css/all.css was rewritten
// (local font URLs), so Chrome blocks it: "Failed to find a valid digest in the 'integrity' attribute ... all.css".
// Drop integrity/crossorigin from links to all.css only (v4-shims.css still matches its hash). Idempotent.
import fs from 'fs'; import path from 'path';
const re = /(<link\b[^>]*href=['"][^'"]*assets\/css\/all\.css['"][^>]*?)\s+integrity="[^"]*"(\s+crossorigin="[^"]*")?/g;
let n = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(node_modules|\.git)$/.test(e.name)) walk(p); continue; }
    if (!e.name.endsWith('.html')) continue;
    const s = fs.readFileSync(p, 'utf8'); if (!s.includes('all.css')) continue;
    const o = s.replace(re, '$1'); if (o !== s) { fs.writeFileSync(p, o); n++; }
  }
})('pilotindia-clone');
console.log('pages fixed:', n);
