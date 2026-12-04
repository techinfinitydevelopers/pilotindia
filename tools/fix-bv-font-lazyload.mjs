// 2026-12-04: Airlift's "bv-font-style-lazyload" script appends <link rel=stylesheet href=bv_font_url> on load.
// On 45 mirrored pages the mirror rewrote that URL to (../)index.html, which 301s to "/" and returns HTML, so the
// console shows "Refused to apply style from '<origin>/' ... MIME type ('text/html')". Those script elements are
// removed (pages whose URL points at a real .css are left alone). Idempotent.
import fs from 'fs'; import path from 'path';
const root = 'pilotindia-clone';
const re = /<script id="bv-font-style-lazyload"[^>]*>var bv_font_url="(?:\.\.\/)*index\.html";[\s\S]*?<\/script>\n?/g;
let n = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(node_modules|\.git)$/.test(e.name)) walk(p); continue; }
    if (!e.name.endsWith('.html')) continue;
    const s = fs.readFileSync(p, 'utf8'); if (!s.includes('bv-font-style-lazyload')) continue;
    const o = s.replace(re, ''); if (o !== s) { fs.writeFileSync(p, o); n++; }
  }
})(root);
console.log('pages fixed:', n);
