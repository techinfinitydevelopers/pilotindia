// Builds pilotindia-clone/assets/js/world-countries.json for the About Us globe (pi-globe.js).
// Source: Natural Earth 10m admin-0 countries, India point-of-view version (ne_10m_admin_0_countries_ind.geojson,
//   https://github.com/nvkelso/natural-earth-vector, public domain). Download it first, then:
//   node tools/build-globe-geo.mjs <path-to-ne_10m_admin_0_countries_ind.geojson>
// Output: {"c":[{"n":"India","r":[ring,...]},...]} where a ring is [x0,y0,dx,dy,dx,dy,...] in hundredths of a degree
// (first pair absolute, the rest deltas). Rings are simplified (Douglas-Peucker, TOL degrees) and tiny islands are dropped.
import fs from 'node:fs';

const src = process.argv[2];
if (!src) { console.error('usage: node tools/build-globe-geo.mjs <geojson>'); process.exit(1); }
const TOL = 0.2;            // degrees (~22 km; one pixel on the globe is ~0.3 degree, so this is invisible and keeps the frame cheap)
const TOL_INDIA = 0.03;     // India and its neighbours' shared borders stay finer
const MIN_AREA = 0.03;      // deg^2: smaller rings are dropped (except India's own)
const KEEP_ALL = new Set(['India']);

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  const t2 = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      let t = l2 ? ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / l2 : 0;
      t = Math.max(0, Math.min(1, t));
      const px = ax + t * dx - pts[i][0], py = ay + t * dy - pts[i][1];
      const d = px * px + py * py;
      if (d > max) { max = d; idx = i; }
    }
    if (max > t2 && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function area(r) { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(s) / 2; }

const gj = JSON.parse(fs.readFileSync(src, 'utf8'));
const out = [];
let pts = 0;
for (const f of gj.features) {
  const name = f.properties.ADMIN;
  const g = f.geometry; if (!g) continue;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const rings = [];
  for (const poly of polys) {
    // only outer rings: the globe draws land silhouettes and borders, lakes inside a country are not needed
    const outer = poly[0];
    if (!KEEP_ALL.has(name) && area(outer) < MIN_AREA) continue;
    let s = dp(outer, KEEP_ALL.has(name) ? TOL_INDIA : TOL);
    if (s.length < 4) continue;
    const q = s.map(p => [Math.round(p[0] * 100), Math.round(p[1] * 100)]);
    const flat = [q[0][0], q[0][1]];
    for (let i = 1; i < q.length; i++) flat.push(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    rings.push(flat); pts += q.length;
  }
  if (rings.length) out.push({ n: name, r: rings });
}
const file = 'pilotindia-clone/assets/js/world-countries.json';
fs.writeFileSync(file, JSON.stringify({ c: out }));
console.log(out.length + ' countries, ' + pts + ' points, ' + (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
