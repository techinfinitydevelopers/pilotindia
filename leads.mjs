// Catalogue downloads behind a short form (name, email, phone), and the record of who asked.
//
// Which files are catalogues: every PDF that a page links with "catalog" in the link text or in the file name. The list is
// built from the site's own pages when the server starts.
//
// The gate is enforced on the server, not only in the browser:
//   POST /api/leads       validates the form, stores the lead, and sets a signed cookie (pi_dl) good for 30 days
//   GET  <catalogue pdf>  without a valid pi_dl cookie returns the form page instead of the PDF
// A readable companion cookie (pi_dl_ok=1) only tells the page script not to show the form again.
//
// Storage: in database mode (DATABASE_URL, production) a Postgres table `leads`; locally a JSON-lines file in data/,
// which is git-ignored - visitors' personal details must never end up in the repository.
import fs from 'node:fs';
import path from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { dbPool } from './store.mjs';
import { clientIp, readLimited } from './security.mjs';
import { secretFor } from './secrets.mjs';

let REPO = '', ROOT = '';
const catalogues = new Set();          // site paths, lower case: /assets/media/x.pdf
const COOKIE = 'pi_dl', FLAG = 'pi_dl_ok';
const TTL = 30 * 24 * 3600 * 1000;
const LOCAL = () => path.join(REPO, 'data', 'leads.jsonl');
const secret = () => secretFor('lead');   // random, see secrets.mjs (it used to be derived from the admin password)

export async function initLeads(repoRoot, siteRoot) {
  REPO = repoRoot; ROOT = siteRoot;
  const pool = dbPool();
  if (pool) {
    await pool.query(`create table if not exists leads (
      id bigserial primary key,
      name text not null, email text not null, phone text not null,
      file text, page text, ip text, user_agent text,
      created_at timestamptz not null default now())`);
    await pool.query('alter table leads add column if not exists country text, add column if not exists company text');
    await pool.query('alter table leads add column if not exists topic text, add column if not exists message text');
  }
  scanCatalogues();
}

// ---- which PDFs are catalogues
export const isCatalogueLink = (href, text) => /\.pdf(\?|#|$)/i.test(href) && /catalog/i.test(String(text) + ' ' + href);
function scanCatalogues() {
  catalogues.clear();
  const walk = d => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (f.name !== 'assets') walk(p); continue; }
      if (!f.name.endsWith('.html')) continue;
      const html = fs.readFileSync(p, 'utf8');
      for (const m of html.matchAll(/<a\b[^>]*href="([^"]+\.pdf)(?:[?#][^"]*)?"[^>]*>([\s\S]*?)<\/a>/gi)) {
        if (/^(https?:)?\/\//i.test(m[1]) || !isCatalogueLink(m[1], m[2].replace(/<[^>]+>/g, ' '))) continue;
        const abs = path.resolve(path.dirname(p), decodeURI(m[1]));
        if (abs.startsWith(ROOT)) catalogues.add('/' + path.relative(ROOT, abs).split(path.sep).join('/').toLowerCase());
      }
    }
  };
  try { walk(ROOT); } catch (e) { console.warn('leads: catalogue scan failed: ' + e.message); }
  for (const c of QR_CATALOGUES) catalogues.add(c.url);
  // the older brochures are no longer linked from any page, but stay behind the form for anyone holding the old link
  for (const u of OLD_CATALOGUES) catalogues.add(u);
}
const OLD_CATALOGUES = [
  /* 2026-12-08: the per-model office PDFs are replaced by the December office catalogue on the pages; they stay behind the form */
  '/assets/media/pilot-08-mc.pdf', '/assets/media/pilot-12-cc.pdf', '/assets/media/pilot-15-cc.pdf', '/assets/media/pilot-16-cc.pdf', '/assets/media/pilot-16-sc.pdf', '/assets/media/pilot-22-cc.pdf',
  '/assets/media/pilot-26-sc.pdf', '/assets/media/pilot-28-cc.pdf', '/assets/media/pilot-35-sc.pdf', '/assets/media/c-10.pdf', '/assets/media/cbf-30.pdf', '/assets/media/cbt-30.pdf',
  '/assets/media/currency-sorter.pdf', '/assets/media/cv-70.pdf', '/assets/media/currency-sorter-12.pdf',
  '/assets/media/office-products-ctlg.pdf', '/assets/media/pilot-india-catalog-2025-e-catalog-new.pdf', '/assets/media/pilot-airless-catalog-july-2026-e-catalog.pdf',
  '/assets/media/electricseries-product-catalog-july-2026.pdf', '/assets/media/electro-hydraulic-series-product-catalogue-july-2026.pdf',
  '/assets/media/pneumatic-series-product-catalogue-july-2026.pdf'
];
export const isCatalogue = urlPath => catalogues.has(String(urlPath).toLowerCase());
export const catalogueCount = () => catalogues.size;
// every catalogue as { url, name, mb }, the main brochure first (the hidden QR page, catalogue-page.mjs)
// The hidden QR page (/get-catalogue) offers exactly these three, the main brochure first (2026-12-03). They are also
// added to the gated set, so a direct link to them needs the access cookie like every other catalogue.
const QR_CATALOGUES = [
  { url: '/assets/media/pilot-india-catalogue-october-2026.pdf', name: 'Pilot India Catalogue · October 2026' },
  { url: '/assets/media/pilot-airless-spray-systems-catalogue-october-2026.pdf', name: 'Airless Spray Systems Catalogue · October 2026' },
  { url: '/assets/media/pilot-office-products-catalogue-november-2026.pdf', name: 'Office Products Catalogue · November 2026' },
  { url: '/assets/media/pilot-office-products-catalogue-december-2026.pdf', name: 'Office Products Catalogue · December 2026 (Note Counting Machines & Paper Shredders)' }
];
export function catalogueList() {
  const out = [];
  for (const c of QR_CATALOGUES) {
    let size = 0; try { size = fs.statSync(path.join(ROOT, c.url)).size; } catch { continue; }
    out.push({ url: c.url, name: c.name, mb: Math.max(0.1, Math.round(size / 104857.6) / 10) });
  }
  return out;
}

// ---- the access cookie
const sign = exp => createHmac('sha256', secret()).update('pi-dl|' + exp).digest('hex');
function cookieOf(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) { try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return ''; } }
  }
  return '';
}
export function hasAccess(req) {
  const v = cookieOf(req, COOKIE);
  const [exp, mac] = v.split('.');
  if (!exp || !mac || +exp < Date.now()) return false;
  const a = Buffer.from(mac), b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---- the form submission
const INTERESTS = ['Product Enquiry', 'Dealership'], PRODUCTS = ['Spray Guns, Power Tools, Gas Welding Equipments', 'Airless Spray Systems', 'Office Products'];
// only the listed tick-box values are kept
const ticked = (v, allowed) => (Array.isArray(v) ? allowed.filter(a => v.includes(a)) : []);
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function validate(b) {
  const name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase(), phone = clean(b.phone, 24);
  const country = clean(b.country, 60), company = clean(b.company, 120);
  const errors = {};
  if (name.length < 2 || !/\p{L}/u.test(name)) errors.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Please enter a valid email address.';
  const digits = phone.replace(/\D/g, '');
  if (!/^[+\d][\d\s()+-]*$/.test(phone) || digits.length < 7 || digits.length > 15) errors.phone = 'Please enter a valid phone number.';
  if (!country) errors.country = 'Please choose your country.';
  if (b.consent !== true) errors.consent = 'Please agree to the Privacy Policy to continue.';
  return { name, email, phone, country, company, errors };
}
// 8 KB within 10 s: a slow or oversized post is cut off (security.mjs)
async function readJson(req) {
  const b = await readLimited(req, { limit: 8192, timeoutMs: 10000 });
  return JSON.parse(b.toString('utf8') || '{}');
}
const json = (res, code, obj, extra = {}) => res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra }).end(JSON.stringify(obj));

export async function handleLeadPost(req, res) {
  let b;
  try { b = await readJson(req); } catch { return json(res, 400, { ok: false, error: 'Bad request.' }); }
  // honeypot: a field people never see; bots fill it
  if (clean(b.website, 200)) return json(res, 200, { ok: true });
  const v = validate(b);
  if (Object.keys(v.errors).length) return json(res, 422, { ok: false, errors: v.errors });
  const interest = ticked(b.interest, INTERESTS), products = ticked(b.products, PRODUCTS);
  const missing = {};
  if (!interest.length) missing.interest = 'Please choose what you are interested in.';
  if (!products.length) missing.products = 'Please choose a product.';
  if (Object.keys(missing).length) return json(res, 422, { ok: false, errors: missing });
  const picks = [interest.length && 'Interested in: ' + interest.join(', '), products.length && 'Product: ' + products.join('; ')].filter(Boolean).join(' | ');
  const row = {
    name: v.name, email: v.email, phone: v.phone, country: v.country, company: v.company,
    file: clean(b.file, 300), page: clean(b.page, 300), message: picks || null,
    ip: clientIp(req), user_agent: clean(req.headers['user-agent'], 300),
    created_at: new Date().toISOString(),
  };
  try { await saveLead(row); } catch (e) { console.error('leads: save failed', e); return json(res, 500, { ok: false, error: 'Could not save your details. Please try again.' }); }
  const exp = String(Date.now() + TTL);
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  const age = Math.floor(TTL / 1000);
  return json(res, 200, { ok: true }, {
    'Set-Cookie': [
      `${COOKIE}=${exp}.${sign(exp)}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${secure}`,
      `${FLAG}=1; Path=/; Max-Age=${age}; SameSite=Lax${secure}`,
    ],
  });
}

// ---- the Contact page enquiry form (pages/contact-us.html, assets/js/pi-contact.js). Stored with the catalogue leads;
// file = "Enquiry: <topic>" so the admin's Leads screen and CSV show both kinds in one list. No cookie is set.
export const TOPICS = ['Spray Guns', 'Airless Spray Systems', 'Power Tools', 'Welding Equipments', 'Office Products', 'Customer service', 'Exports', 'Something else'];
export async function handleEnquiryPost(req, res) {
  let b;
  try { b = await readJson(req); } catch { return json(res, 400, { ok: false, error: 'Bad request.' }); }
  if (clean(b.website, 200)) return json(res, 200, { ok: true });
  const v = validate(b);
  const topic = TOPICS.includes(clean(b.topic, 60)) ? clean(b.topic, 60) : '';
  const message = String(b.message == null ? '' : b.message).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/\r\n?/g, '\n').trim().slice(0, 2000);
  if (!topic) v.errors.topic = 'Please choose what your enquiry is about.';
  if (message.length < 10) v.errors.message = 'Please write a little more (at least 10 characters).';
  if (Object.keys(v.errors).length) return json(res, 422, { ok: false, errors: v.errors });
  const row = {
    name: v.name, email: v.email, phone: v.phone, country: v.country, company: v.company,
    file: 'Enquiry: ' + topic, page: clean(b.page, 300), topic, message,
    ip: clientIp(req), user_agent: clean(req.headers['user-agent'], 300),
    created_at: new Date().toISOString(),
  };
  try { await saveLead(row); } catch (e) { console.error('leads: enquiry save failed', e); return json(res, 500, { ok: false, error: 'Could not send your enquiry. Please try again, or email info@pilotindia.com.' }); }
  return json(res, 200, { ok: true });
}

async function saveLead(row) {
  const pool = dbPool();
  if (pool) {
    await pool.query('insert into leads (name, email, phone, country, company, file, page, ip, user_agent, created_at, topic, message) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
      [row.name, row.email, row.phone, row.country, row.company, row.file, row.page, row.ip, row.user_agent, row.created_at, row.topic || null, row.message || null]);
    return;
  }
  fs.mkdirSync(path.dirname(LOCAL()), { recursive: true });
  fs.appendFileSync(LOCAL(), JSON.stringify(row) + '\n');
}

// ---- for the admin
export async function listLeads() {
  const pool = dbPool();
  if (pool) {
    const { rows } = await pool.query('select id, name, email, phone, country, company, file, page, ip, created_at, topic, message from leads order by created_at desc limit 5000');
    return rows.map(r => ({ ...r, created_at: new Date(r.created_at).toISOString() }));
  }
  if (!fs.existsSync(LOCAL())) return [];
  return fs.readFileSync(LOCAL(), 'utf8').split('\n').filter(Boolean)
    .map((l, i) => { try { return { id: i + 1, ...JSON.parse(l) }; } catch { return null; } })
    .filter(Boolean).reverse();
}
export async function leadsCsv() {
  const rows = await listLeads();
  const cell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) || /^[=+\-@\t\r]/.test(s) ? '"' + s.replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"' : s; };
  const head = ['Date', 'Time (UTC)', 'Name', 'Email', 'Phone', 'Country', 'Company', 'Catalogue / enquiry', 'Message', 'Page'];
  return [head.join(',')].concat(rows.map(r => {
    const d = new Date(r.created_at);
    return [d.toISOString().slice(0, 10), d.toISOString().slice(11, 19), r.name, r.email, r.phone, r.country, r.company, r.file, r.message, r.page].map(cell).join(',');
  })).join('\r\n') + '\r\n';
}

// ---- the page shown when a catalogue PDF is opened directly without access
export function gatePage(file) {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const name = esc(decodeURIComponent(file.split('/').pop()));
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Download catalogue - Pilot India</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="/theme/theme.css"><link rel="stylesheet" href="/assets/css/pi-lead.css?v=17">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f5f1;font-family:var(--pi-font-body,'Open Sans',system-ui,sans-serif);color:#111114}
.pi-gate-page{max-width:520px;padding:32px 20px;text-align:center}.pi-gate-page img{height:30px;margin-bottom:18px}.pi-gate-page p{color:#4d4f55}
.pi-gate-page a{color:#111114;font-weight:600}</style></head>
<body><main class="pi-gate-page"><img src="/assets/img/pilot-logo-1-1.png" alt="Pilot India"><p>Fill in a few details to download <b>${name}</b>.</p>
<p><a href="/">Back to pilotindia.com</a></p></main>
<script>window.__PI_GATE_FILE=${JSON.stringify(file)};</script><script src="/assets/js/pi-lead.js?v=15"></script></body></html>`;
}
