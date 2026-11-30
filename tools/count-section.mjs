// Replaces the "Why professionals trust Pilot" box (aside.pg-why__trust) of a product page with the note-counting scene
// (assets/css/pg-count.css + assets/js/pg-count.js): the title kept, the long paragraph removed, the four points and the button
// carried over word for word. Office products only for now (the counter belongs there). Idempotent.
//   node tools/count-section.mjs [--dry] [office]      (2026-11-24)
import fs from 'node:fs';
import path from 'node:path';
const SITE = path.resolve('pilotindia-clone'), dry = process.argv.includes('--dry');
const PAGES = { office: 'office/index.html' };
const want = process.argv.slice(2).filter(a => !a.startsWith('--'));
const text = s => s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
for (const name of want.length ? want : Object.keys(PAGES)) {
  const file = path.join(SITE, PAGES[name]);
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('data-pg-count')) { console.log(name + ': already converted'); continue; }
  const a = html.indexOf('<aside class="pg-why__trust">'), b = html.indexOf('</aside>', a) + 8;
  if (a < 0 || b < 8) throw new Error(name + ': trust box not found');
  const box = html.slice(a, b);
  const h3 = (box.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1];
  const items = [...box.matchAll(/<li>[\s\S]*?<span>([\s\S]*?)<\/span><\/li>/g)].map(m => text(m[1]));
  const cta = box.match(/<a class="pg-why__cta" href="([^"]+)">([\s\S]*?)<svg/);
  if (!h3 || items.length !== 4 || !cta) throw new Error(name + ': unexpected trust box (' + items.length + ' points)');
  const title = text(h3.replace(/<span>/g, '\u0001').replace(/<\/span>/g, '\u0002')).replace('\u0001', '<span>').replace('\u0002', '</span>');
  const section = `<section class="pg-count" id="pg-count" aria-labelledby="pg-count-title" data-pg-count>
  <div class="pg-count__pin">
    <div class="pg-count__canvas">
      <h2 class="pg-count__title" id="pg-count-title">${title}</h2>
      <ol class="pg-count__points">
${items.map(t => '        <li>' + t + '</li>').join('\n')}
      </ol>
      <a class="pg-count__cta" href="${cta[1]}"><span>${text(cta[2])}</span><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i></a>
    </div>
  </div>
</section>`;
  html = html.slice(0, a) + html.slice(b);                         // the old box goes
  const end = html.indexOf('</section>', html.indexOf('<section class="pg-why"')) + '</section>'.length;   // the new scene follows the "Why choose" section
  html = html.slice(0, end) + '\n' + section + html.slice(end);
  if (!html.includes('pg-count.css')) html = html.replace(/(<link rel="stylesheet" href="\.\.\/assets\/css\/pg-why\.css[^>]*>)/, '$1\n<link rel="stylesheet" href="../assets/css/pg-count.css?v=1" />');
  if (!html.includes('pg-count.js')) html = html.replace(/(<script src="\.\.\/assets\/js\/pg-spray\.js[^>]*><\/script>)/, '$1\n<script src="../assets/js/pg-count.js?v=1" defer></script>');
  console.log(name + ': title "' + text(title) + '" | ' + items.join(' | ') + ' | ' + text(cta[2]));
  if (!dry) fs.writeFileSync(file, html);
}
