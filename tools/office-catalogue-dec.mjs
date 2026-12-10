// 2026-12-08: the Office Products catalogue (December 2026) replaces the per-model PDFs behind the "Download Catalogue" buttons
// of the three office product pages, and the November footer link on every office page. node tools/office-catalogue-dec.mjs [--dry]
import fs from 'node:fs';
const DRY = process.argv.includes('--dry'), NEW = 'pilot-office-products-catalogue-december-2026.pdf', OLD = 'pilot-office-products-catalogue-november-2026.pdf';
const ROOT = 'pilotindia-clone/', MODEL = ['pages/paper-shredders.html', 'pages/currency-counters.html', 'pages/currency-sorters.html'];
const ALL = [...MODEL, 'office/index.html', 'category/pilot-office-products.html', 'category/pilot-office-products-page-2.html', 'category/pilot-office-products-page-3.html', 'category/pilot-office-products-page-4.html'];
for (const rel of ALL) {
  let s = fs.readFileSync(ROOT + rel, 'utf8'), n = 0, o = s;
  s = s.split(OLD).join(NEW);
  if (MODEL.includes(rel)) s = s.replace(/(href="(?:\.\.\/)?assets\/media\/)(?!pilot-office-products-catalogue)[a-z0-9-]+\.pdf"/gi, (m, a) => { n++; return a + NEW + '"'; });
  if (s !== o) { console.log(rel, 'model links:', n); if (!DRY) { fs.copyFileSync(ROOT + rel, 'backups/office-cat-2026-12-08/' + rel.replace(/\//g, '__')); fs.writeFileSync(ROOT + rel, s); } }
}
