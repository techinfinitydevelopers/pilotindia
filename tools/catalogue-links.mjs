// Points the site's catalogue links at the 2026 catalogues (2026-12-03).
//   - footer "2025 catalogue" link (and the home page button): the catalogue of the page's own section
//       airless section -> Airless Spray Systems (Oct 2026), office section -> Office Products (Dec 2026), everything else -> Pilot India (Oct 2026)
//   - the airless series pages' own July 2026 series catalogues -> Airless Spray Systems (Oct 2026)
// Edits the working copy AND, with --stage, stages only this change (built from the HEAD version of each file), so other
// uncommitted edits in the same file are not swept into the commit.
//   node tools/catalogue-links.mjs [--stage] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const STAGE = process.argv.includes('--stage'), DRY = process.argv.includes('--dry');
const REPO = process.cwd(), ROOT = path.join(REPO, 'pilotindia-clone');
export const FILE = {
  india: 'pilot-india-catalogue-october-2026.pdf',
  airless: 'pilot-airless-spray-systems-catalogue-october-2026.pdf',
  office: 'pilot-office-products-catalogue-december-2026.pdf'
};
export const LABEL = { india: '2026 catalogue', airless: 'Airless catalogue 2026', office: 'Office catalogue 2026' };

export function sectionOf(rel) {
  if (rel === 'airless/index.html' || /^pages\/(electric-series|electro-hydraulic-series|pneumatic-series)\.html$/.test(rel) || /^category\/airless-spray-systems(-page-\d+)?\.html$/.test(rel)) return 'airless';
  if (rel === 'office/index.html' || /^pages\/(paper-shredders|currency-counters|currency-sorters)\.html$/.test(rel) || /^category\/pilot-office-products(-page-\d+)?\.html$/.test(rel)) return 'office';
  return 'india';
}

export function rewrite(text, rel) {
  const sec = sectionOf(rel);
  let out = text;
  // footer list link: new file + new label
  out = out.replace(/(<a href="(?:\.\.\/)*assets\/media\/)pilot-india-catalog-2025-e-catalog-new\.pdf("[^>]*>)2025 catalogue(<\/a>)/g, (m, a, b, c) => a + FILE[sec] + b + LABEL[sec] + c);
  // any other link to the 2025 brochure (home page button, old footer button)
  out = out.replace(/assets\/media\/pilot-india-catalog-2025-e-catalog-new\.pdf/g, 'assets/media/' + FILE[sec]);
  out = out.replace('The full 2025 range, with technical data for every series, in one catalogue.', 'The full 2026 range, with technical data for every series, in one catalogue.');
  // the airless series pages' own series catalogues
  out = out.replace(/assets\/media\/(?:electro-hydraulic-series-product-catalogue-july-2026|pneumatic-series-product-catalogue-july-2026|electricseries-product-catalog-july-2026)\.pdf/g, 'assets/media/' + FILE.airless);
  return out;
}

if (import.meta.url === new URL('file:///' + process.argv[1].replace(/\\/g, '/')).href) {
  const files = [];
  (function walk(d) {
    for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = d ? d + '/' + f.name : f.name;
      if (f.isDirectory()) { if (!/^(assets|theme)$/.test(f.name)) walk(rel); }
      else if (f.name.endsWith('.html')) files.push(rel);
    }
  })('');
  // another git process (the desktop app's status polling) can hold index.lock for a moment: wait and retry
  const git = (args, input) => {
    for (let i = 0; ; i++) {
      try { return execFileSync('git', args, { cwd: REPO, input, maxBuffer: 1 << 28, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }); }
      catch (e) { if (i >= 40 || !/index\.lock|Permission denied|unable to write/.test(String(e.stderr))) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400); }  // OneDrive can also hold a file for a moment
    }
  };
  const tracked = new Set(git(['ls-files', '-z', '--', 'pilotindia-clone']).split('\0').filter(Boolean));
  let changed = 0, staged = 0; const per = { india: 0, airless: 0, office: 0 };
  for (const rel of files) {
    const fp = path.join(ROOT, rel), cur = fs.readFileSync(fp, 'utf8'), next = rewrite(cur, rel);
    if (next !== cur) {
      changed++; per[sectionOf(rel)]++;
      if (!DRY) for (let i = 0; ; i++) { try { fs.writeFileSync(fp, next); break; } catch (e) { if (i >= 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400); } }
    }
    if (STAGE && !DRY && tracked.has('pilotindia-clone/' + rel)) {
      let head; try { head = execFileSync('git', ['show', 'HEAD:pilotindia-clone/' + rel], { cwd: REPO, maxBuffer: 1 << 28, encoding: 'utf8' }); } catch { continue; }
      const hn = rewrite(head, rel);
      if (hn !== head) {
        const sha = git(['hash-object', '-w', '--stdin'], hn).trim();
        git(['update-index', '--cacheinfo', '100644,' + sha + ',pilotindia-clone/' + rel]); staged++;
      }
    }
  }
  console.log((DRY ? 'would change ' : 'changed ') + changed + ' files', per, STAGE ? 'staged ' + staged : '');
}
