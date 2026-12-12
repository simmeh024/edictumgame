// The Deployment Operations watcher's job (scripts/deploy-ops.mjs, docs/deploy-ops.md): reads GitHub with the workflow's
// own token and keeps the admin portal's deployOps/ records in Firestore. .github/workflows/deploy-ops.yml runs it when a
// Deploy or Preview run is asked for or ends; with --watch it stays while a Deploy run is going, looking every few
// seconds, so the page follows the train step by step. It shares the statistics job's packages (firebase-admin).
//
//   cd jobs/stats && npm ci
//   GH_TOKEN=… GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node deploy-ops.mjs --project <id> [--watch] [--budget 200]
//   GH_TOKEN=… node deploy-ops.mjs --dry out.json [--budget 900]     # no Firestore: what it would write, into a file
//
// Prints a JSON line per look. It exits 0 when another run wrote first (that run's records stand), and 1 only when
// GitHub or Firestore could not be read at all, which the next event puts right.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { syncOnce, ghClient, memoryStore, discordLine, P } from '../../scripts/deploy-ops.mjs';
import { slotsOf } from '../../functions/deploy-ops.js';
import { serverBuildOf } from '../../functions/build-id.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const env = process.env, dry = opt('--dry'), watch = args.includes('--watch'), budget = Number(opt('--budget')) || 200;
const site = (env.SITE_URL || 'https://edictumgame.com').replace(/\/$/, '');
const projectId = opt('--project') || env.GCLOUD_PROJECT || env.FIREBASE_PROJECT_ID;
if (!dry && !projectId) { console.error('deploy-ops.mjs: name the project with --project <id>, or use --dry <file>'); process.exit(2); }

/* this checkout: main's newest commit when the workflow started, its functions' build and its rules, for the live checks */
const own = { sha: /^[0-9a-f]{40}$/.test(env.GITHUB_SHA || '') ? env.GITHUB_SHA : '' };
try { own.fb = serverBuildOf(join(ROOT, 'functions')); own.rules = readFileSync(join(ROOT, 'firestore.rules'), 'utf8'); } catch (e) { /* not a full checkout */ }

let store, readRules = null, discordOn = !!env.STAFF_ALERT_WEBHOOK;
if (dry) store = memoryStore();
else {
  const { initializeApp, applicationDefault } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const emulated = !!env.FIRESTORE_EMULATOR_HOST;
  if (emulated) env.METADATA_SERVER_DETECTION = 'none';
  const app = initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
  const db = getFirestore(); db.settings({ ignoreUndefinedProperties: true }); /* the default app, so the (default) database: a job never names one (test/forbidden-tick.test.mjs) */
  store = {
    get: async p => { const s = await db.doc(p).get(); return s.exists ? s.data() : null; },
    create: async (p, d) => { try { await db.doc(p).create(d); return true; } catch (e) { if (e.code === 6 || /already exists/i.test(e.message)) return false; throw e; } },
    /* every record of one look in one transaction, refused when another look has written since this one read */
    commit: (writes, { rev }) => db.runTransaction(async tx => {
      const s = await tx.get(db.doc(P.state)), cur = s.exists ? +s.get('rev') || 0 : 0;
      if (cur !== rev) throw Object.assign(new Error('superseded: another sync wrote first'), { superseded: true });
      for (const w of writes) if (w.del) tx.delete(db.doc(w.path)); else tx.set(db.doc(w.path), w.data);
    }),
  };
  if (!emulated) readRules = async () => {
    const { getSecurityRules } = await import('firebase-admin/security-rules');
    const r = await getSecurityRules(app).getFirestoreRuleset();
    return { name: r.name, createTime: r.createTime, source: (r.source || []).map(f => f.content).join('\n') };
  };
  try { const c = (await db.doc('adminCfg/alerts').get()).data(); if (c && c.discord === false) discordOn = false; } catch (e) { /* default on */ }
}
const post = discordOn ? async (filed, at) => {
  const r = await fetch(env.STAFF_ALERT_WEBHOOK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: discordLine(filed, at), allowed_mentions: { parse: [] } }) });
  if (!r.ok) throw new Error('Discord answered ' + r.status);
} : null;
const fetchVersion = async () => {
  const r = await fetch(`${site}/version.json?ops=${Date.now()}`, { cache: 'no-store', headers: { 'user-agent': 'edictum-deploy-ops' } });
  if (!r.ok) throw new Error('version.json answered ' + r.status);
  return r.json();
};

const gh = ghClient({ token: env.GH_TOKEN || env.GITHUB_TOKEN || '' });
const slots = slotsOf(env.DEPLOY_SLOTS), sleep = t => new Promise(r => setTimeout(r, t));
/* the watch ends after 35 minutes whatever the train does (the workflow allows 45) */
let over = false; setTimeout(() => { over = true; }, 35 * 60e3).unref();
let last = null, queueAt = 0, code = 0;
for (let i = 0; ; i++) {
  const now = Date.now(), queue = i === 0 || now - queueAt > 2 * 60e3 || (last && last.active === false && last.was);
  try {
    const r = await syncOnce({ gh, store, now, slots, site, own, fetchVersion, readRules, budget: i ? 40 : budget, queue, runUrl: env.RUN_URL || '', post, log: m => console.log('  ' + m) });
    if (queue) queueAt = now;
    r.was = !!(last && last.active); last = r;
    console.log(JSON.stringify({ look: i + 1, ...r, left: gh.left }));
  } catch (e) {
    if (e && e.superseded) { console.log('Another look wrote first; its records stand.'); break; }
    console.error('deploy-ops: ' + (e && e.stack || e)); code = 1; break;
  }
  if (!watch || !last.pending || over) break;
  await sleep(last.active ? 12e3 : 20e3);
}
if (dry) writeFileSync(dry, JSON.stringify(Object.fromEntries(store.m), null, 1));
process.exit(code);
