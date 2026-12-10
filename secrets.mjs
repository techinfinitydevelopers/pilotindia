// Signing secrets for the admin session cookie and the catalogue-access cookie (2026-12-10).
//
// Before this, both cookies were signed with a key built from ADMIN_PASSWORD when SESSION_SECRET / LEAD_SECRET were not set.
// The catalogue cookie is handed to anyone who fills the form, so a visitor could take that cookie and guess the admin password
// offline against its signature. Now each key is a random 32-byte value: from the environment when set, otherwise created once
// and kept (Postgres table app_secrets in production, data/secrets.json locally, which is git-ignored), so it survives restarts.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { dbPool } from './store.mjs';

const cache = new Map();
const ENV = { session: () => process.env.SESSION_SECRET, lead: () => process.env.LEAD_SECRET || process.env.SESSION_SECRET };

export async function initSecrets(repoRoot) {
  const pool = dbPool();
  const file = path.join(repoRoot, 'data', 'secrets.json');
  if (pool) await pool.query('create table if not exists app_secrets (name text primary key, value text not null)');
  let local = {};
  if (!pool) { try { local = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { local = {}; } }
  for (const name of Object.keys(ENV)) {
    const fromEnv = ENV[name]();
    if (fromEnv) { cache.set(name, fromEnv); continue; }
    if (pool) {
      await pool.query('insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing', [name, randomBytes(32).toString('hex')]);
      cache.set(name, (await pool.query('select value from app_secrets where name = $1', [name])).rows[0].value);
    } else {
      if (!local[name]) { local[name] = randomBytes(32).toString('hex'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(local), { mode: 0o600 }); }
      cache.set(name, local[name]);
    }
  }
}

// a random per-process value until initSecrets has run (never a guessable one)
const early = randomBytes(32).toString('hex');
export const secretFor = name => cache.get(name) || early + name;
