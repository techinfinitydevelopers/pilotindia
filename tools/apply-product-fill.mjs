// Reads tools/product-photo-scan.json (node tools/scan-product-photos.mjs) and writes the FILL table into pg-product.js:
// real photographs (not cut-outs on white) that the product card should fill edge to edge instead of letterboxing.
// Airless studio shots are left alone (their grey backdrop is already blended into the card). Also makes sure every FILL photo
// has a CROPS entry. Run again after adding photos; it only rewrites the /*FILL*/ ... /*END*/ part.
import fs from 'node:fs';
const f = 'pilotindia-clone/assets/js/pg-product.js';
let s = fs.readFileSync(f, 'utf8');
const scan = JSON.parse(fs.readFileSync('tools/product-photo-scan.json', 'utf8'));
const fill = {};
for (const [p, r] of Object.entries(scan)) if (r.photo && !/-airless\//.test(p)) fill[p] = 1;
// make sure each has a crop entry
const m = s.match(/var CROPS = \/\*CROPS\*\/(\{.*?\})\/\*END\*\/;/);
if (!m) throw new Error('CROPS not found');
const crops = JSON.parse(m[1]);
let added = 0;
for (const p of Object.keys(fill)) if (!crops[p]) { const r = scan[p]; crops[p] = [0, 0, 1, 1, r.W, r.H]; added++; }
if (added) s = s.replace(m[0], () => 'var CROPS = /*CROPS*/' + JSON.stringify(crops) + '/*END*/;');
const line = 'var FILL = /*FILL*/' + JSON.stringify(fill) + '/*END*/;   /* real photographs: the card is filled with them (cover), see place() */';
if (/var FILL = \/\*FILL\*\/\{.*?\}\/\*END\*\/;[^\n]*/.test(s)) s = s.replace(/var FILL = \/\*FILL\*\/\{.*?\}\/\*END\*\/;[^\n]*/, () => line);
else s = s.replace(/(var CROPS = \/\*CROPS\*\/\{.*?\}\/\*END\*\/;[^\n]*\n)/, (all) => all + '    ' + line + '\n');
fs.writeFileSync(f, s);
console.log(Object.keys(fill).length + ' FILL photos, ' + added + ' crop entries added');
