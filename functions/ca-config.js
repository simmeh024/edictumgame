/* One server config for every Citadel Ares number (#785; docs/ca-config.md). Every balance number of Operation Citadel
   Ares, Pax Aeterna and Doctrina Imperii (prices, times, ratios, caps and rates) is an entry of functions/ca-config.json,
   and its value is read here and in the game, never written into code a second time. An admin changes values in the
   portal (Numbers › Citadel Ares numbers) without a deploy; every change is a new version, logged with who and when.

   Where it lives, in (default) whoever calls (it is the real world's: the Reach uses the same numbers):
     caCfgSrv/all      {v, h, over, t, by}  the admin's values (over, every entry, those players must not see too), the
                                            version v, and h, the entries' hash of the build that wrote it. Server only.
     caCfgVer/{v}      {v, h, vals, t, by}  every entry's value at version v, for checking a sealed entry later. Server only.
     caCfgLog/{id}     {v, from, t, by, kind, note, ch}  one per version: what changed, from what to what. Server only.
     caCfg/{part}      {v, t, over}         a part's values players may see, as set by the admin. The game adds them to the
                                            defaults it was built with (build.py), so it reads only what was changed.
   caCfg/{part} is copied into the Forbidden Reach's own database too, where the Reach's pages read; the rules let a page
   read a part's document only where the part is on (firestore.rules caOn): in the Reach, and in the real regions once
   the part's switch is on. The server-only collections have no rule at all, so no client reads or writes them.

   Versions. A version is a whole number that rises by one with every change. The numbers of a version are every entry's
   value given the admin's values and the entries of the build: so a deploy that changes functions/ca-config.json starts
   a new version too, at the first read after it (kind 'deploy', by nobody), dropping any admin value the new entries no
   longer allow. A battle or an order records the version it used (caSeal), and caCfgAt(v) gives those numbers back.

   For a builder:
     const cfg = await caCfgLoad();          the numbers, at most 30 seconds old on this instance
     caCfgGet(cfg, 'drill.minutes')          one of them; refuses (ca_cfg_unset) while it has no value yet
     caSeal(entry, cfg)                      the entry with the version it used, cv */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { CA_PARTS } from './ca-gate.js';
import { defaultDb, frDb } from './db.js';
import { ENTRIES, HASH, checkSchema, valueError, effective, pubParts, pubDoc } from './ca-config-core.js';
import { cfgFrom as battleCfg, cfgProblems as battleProblems } from './ca-battle.js';
import { musterCfg, musterProblems } from './ca-muster.js';
import { balanceProblems, problemKey } from './ca-balance.js';
import { phProblems } from './ca-phase-core.js';
import SCHEMA from './ca-config.json' with { type: 'json' };

export const CFG_SRV = 'caCfgSrv/all', CFG_VER = 'caCfgVer', CFG_LOG = 'caCfgLog', CFG_PUB = 'caCfg';
export const CACFG_ADMIN_OPS = ['caCfg', 'caCfgSet', 'caCfgSync'];
/* a wrong file stops the server from starting, rather than serving numbers nobody checked (CI checks it first) */
const BAD = checkSchema(SCHEMA, CA_PARTS);
if (BAD.length) throw new Error('functions/ca-config.json: ' + BAD.join('; '));

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const LOG_SHOWN = 25, CH_MAX = 200, SET_MAX = 50, TTL = 30e3;

/* the numbers as the server uses them, from caCfgSrv/all's data */
function cfgOf(d) {
  const over = d && d.over && typeof d.over === 'object' && !Array.isArray(d.over) ? d.over : {};
  return Object.freeze({ v: Number(d && d.v) || 0, h: String(d && d.h || ''), t: Number(d && d.t) || 0, by: String(d && d.by || ''), over: Object.freeze({ ...over }), vals: effective(ENTRIES, over) });
}
/* what changed between two versions' values, entry by entry (an entry no longer in the file: b undefined) */
function changes(a, b, over0 = {}, over1 = {}) {
  const ch = [];
  for (const k of [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].sort()) {
    const was = has(over0, k), is = has(over1, k);
    if (!same(a && a[k], b && b[k]) || was !== is) ch.push({ k, a: a && has(a, k) ? a[k] : null, b: b && has(b, k) ? b[k] : null, ...(was !== is ? { o: is ? 'set' : 'clear' } : {}), ...(b && !has(b, k) ? { gone: true } : {}) });
  }
  return ch.slice(0, CH_MAX);
}
/* the parts' documents players read, for one version */
const pubDocs = (over, v, t) => Object.fromEntries(pubParts().map(p => [p, pubDoc(ENTRIES, over, p, v, t)]));

/* the copies in the Forbidden Reach's database: its pages read theirs. Written after (default)'s, so a failure here leaves
   the real world's numbers right and the Reach's behind, which the portal shows and caCfgSync puts right */
async function mirror(docs) {
  const fr = frDb(), b = fr.batch();
  for (const [p, d] of Object.entries(docs)) b.set(fr.doc(CFG_PUB + '/' + p), d);
  await b.commit();
}
async function mirrored(docs) {
  try { await mirror(docs); return ''; } catch (e) { console.warn('ca-config: the Forbidden Reach copy was not written', e); return 'The Forbidden Reach’s copy could not be written: sync it from the portal.'; }
}

/* a first version, or a new one for a build whose entries changed: one transaction, so two instances make one version */
async function rebase(now) {
  const db = defaultDb(), ref = db.doc(CFG_SRV);
  const out = await db.runTransaction(async tx => {
    const s = await tx.get(ref), cur = s.exists ? s.data() : null;
    if (cur && cur.h === HASH) return { d: cur, docs: null };
    const v0 = cur && Number.isInteger(cur.v) ? cur.v : 0, old = cur && cur.over && typeof cur.over === 'object' ? cur.over : {};
    const before = v0 ? await tx.get(db.doc(CFG_VER + '/' + v0)) : null;
    const over = {}, dropped = [];
    for (const [k, x] of Object.entries(old)) { if (has(ENTRIES, k) && valueError(ENTRIES[k], x) === '') over[k] = x; else dropped.push(k); }
    const v = v0 + 1, vals = effective(ENTRIES, over), d = { v, h: HASH, over, t: now, by: '' }, docs = pubDocs(over, v, now);
    tx.set(ref, d);
    tx.set(db.doc(CFG_VER + '/' + v), { v, h: HASH, vals, t: now, by: '' });
    tx.set(db.collection(CFG_LOG).doc(), { v, from: v0, t: now, by: '', kind: cur ? 'deploy' : 'first', note: '', ch: changes(before && before.exists ? before.get('vals') : {}, vals), ...(dropped.length ? { dropped } : {}) });
    for (const [p, x] of Object.entries(docs)) tx.set(db.doc(CFG_PUB + '/' + p), x);
    return { d, docs };
  });
  if (out.docs) await mirrored(out.docs);
  return out.d;
}

let kept = null;
/* the numbers, read at most every 30 seconds by an instance: a change in the portal reaches every server within that */
export async function caCfgLoad(now = Date.now()) {
  if (kept && now - kept.at < TTL) return kept.cfg;
  const s = await defaultDb().doc(CFG_SRV).get();
  const d = s.exists && s.get('h') === HASH ? s.data() : await rebase(now);
  kept = { at: now, cfg: cfgOf(d) };
  return kept.cfg;
}
/* the numbers as caCfgLoad gives them, read only: where the file changed since the last load, what that load would make
   of the overrides kept (the version one up), without writing it. For the dry runs, which promise to write nothing
   (functions/ca-muster-day.js musterDry, in ca1's go-live plan) */
export async function caCfgPeek(now = Date.now()) {
  if (kept && now - kept.at < TTL) return kept.cfg;
  const s = await defaultDb().doc(CFG_SRV).get(), cur = s.exists ? s.data() : null;
  if (cur && cur.h === HASH) return cfgOf(cur);
  const old = cur && cur.over && typeof cur.over === 'object' ? cur.over : {}, over = {};
  for (const [k, x] of Object.entries(old)) if (has(ENTRIES, k) && valueError(ENTRIES[k], x) === '') over[k] = x;
  return cfgOf({ v: (cur && Number.isInteger(cur.v) ? cur.v : 0) + 1, h: HASH, over, t: now, by: '' });
}
/* for the tests, and after a change here: read them again next time */
export function caCfgForget() { kept = null; }

/* one number; a number with no value yet refuses what needs it, rather than guessing one */
export function caCfgGet(cfg, key) {
  if (!has(ENTRIES, key)) throw new Error('functions/ca-config.json has no entry ' + key);
  const v = cfg.vals[key];
  if (v === null) throw new HttpsError('failed-precondition', 'That is not ready yet.', { code: 'ca_cfg_unset', key });
  return v;
}
/* an entry sealed by the server records the version of the numbers it used */
export const caSeal = (entry, cfg) => ({ ...entry, cv: cfg.v });
/* the numbers of version v, as they were (null if there is no such version) */
export async function caCfgAt(v) {
  if (!Number.isInteger(v) || v < 1) return null;
  const s = await defaultDb().doc(CFG_VER + '/' + v).get();
  return s.exists ? Object.freeze({ ...s.get('vals') }) : null;
}

/* ── the admin portal's page (game/lazy/cacfg.js) ── */
const ADMIN_ENTRIES = () => Object.fromEntries(Object.entries(ENTRIES).map(([k, e]) => [k, { ...e, partName: CA_PARTS[e.part] || e.part }]));

async function pageOf(now) {
  caCfgForget(); /* the page always shows the stored numbers, never this instance's copy of up to 30 seconds ago */
  const db = defaultDb(), cfg = await caCfgLoad(now), fr = frDb(), parts = pubParts();
  const [logQ, copies] = await Promise.all([
    db.collection(CFG_LOG).orderBy('v', 'desc').limit(LOG_SHOWN).get(),
    parts.length ? fr.getAll(...parts.map(p => fr.doc(CFG_PUB + '/' + p))).catch(() => null) : [],
  ]);
  const log = logQ.docs.map(x => ({ v: x.get('v'), from: x.get('from'), t: x.get('t'), by: x.get('by') || '', kind: x.get('kind') || 'admin', note: x.get('note') || '', ch: x.get('ch') || [], dropped: x.get('dropped') || [] }));
  const uids = [...new Set([cfg.by, ...log.map(x => x.by)].filter(Boolean))];
  const named = uids.length ? await db.getAll(...uids.map(u => db.doc('nations/' + u)), { fieldMask: ['name'] }) : [];
  const names = Object.fromEntries(named.filter(x => x.exists).map(x => [x.id, text(x.get('name'), 80)]));
  const reach = copies === null ? null : Object.fromEntries(parts.map((p, i) => [p, copies[i] && copies[i].exists ? Number(copies[i].get('v')) || 0 : 0]));
  return { at: now, v: cfg.v, t: cfg.t, by: cfg.by, h: HASH, entries: ADMIN_ENTRIES(), over: cfg.over, vals: cfg.vals, parts, reach, log, names };
}

/* the admin's changes: {base, set: {key: value, or null to go back to the default}, note}. base is the version the page
   showed; if the numbers moved on since, nothing is written and the page fetches them again */
/* checks across numbers, beyond each one's range: a module whose numbers must hang together says, in words, what a whole
   set gets wrong (the battle formula's tier promise, functions/ca-battle.js; Muster Day's strength and readiness,
   functions/ca-muster.js; the balance simulation's 1,000 battles, functions/ca-balance.js; a whole design build in at
   most 24 hours, functions/ca-phase-core.js). A save is refused for a
   problem it would make; one the stored numbers already had (a deploy changed an entry) does not stop an unrelated
   change. A balance problem is the same problem whichever battle shows it (problemKey). */
const SET_CHECKS = [vals => battleProblems(battleCfg(k => vals[k]).cfg), vals => musterProblems(musterCfg(k => vals[k]).cfg), phProblems,
  vals => balanceProblems(k => vals[k])];
const setProblems = vals => SET_CHECKS.flatMap(f => f(vals));

async function setValues(actor, d, now) {
  const set = d && d.set && typeof d.set === 'object' && !Array.isArray(d.set) ? d.set : null, keys = set ? Object.keys(set) : [];
  if (!keys.length || keys.length > SET_MAX) throw new HttpsError('invalid-argument', `Change between 1 and ${SET_MAX} numbers at a time.`, { code: 'ca_cfg_bad' });
  for (const k of keys) {
    if (!has(ENTRIES, k)) throw new HttpsError('invalid-argument', 'There is no such number: ' + text(k, 60) + '.', { code: 'ca_cfg_bad', key: text(k, 60) });
    const m = set[k] === null ? '' : valueError(ENTRIES[k], set[k]);
    if (m) throw new HttpsError('invalid-argument', `${ENTRIES[k].label}: must be ${m}.`, { code: 'ca_cfg_bad', key: k });
  }
  const note = text(d.note, 300), base = d.base;
  await caCfgLoad(now); /* a build with new entries makes its version first */
  const db = defaultDb(), ref = db.doc(CFG_SRV);
  const out = await db.runTransaction(async tx => {
    const s = await tx.get(ref), cur = s.exists ? s.data() : null;
    if (!cur || cur.h !== HASH || cur.v !== base) throw new HttpsError('aborted', 'The numbers changed since this page fetched them. Fetch them again and make your change once more.', { code: 'ca_cfg_stale' });
    const old = cfgOf(cur), over = { ...old.over };
    for (const k of keys) { if (set[k] === null) delete over[k]; else over[k] = Array.isArray(set[k]) ? set[k].slice() : set[k]; }
    const vals = effective(ENTRIES, over), ch = changes(old.vals, vals, old.over, over);
    if (!ch.length) return { v: old.v, ch, docs: null };
    const had = new Set(setProblems(old.vals).map(problemKey)), bad = setProblems(vals).filter(x => !had.has(problemKey(x)));
    if (bad.length) throw new HttpsError('invalid-argument', bad[0] + (bad.length > 1 ? ` And ${bad.length - 1} more like it.` : ''), { code: 'ca_cfg_bad', problems: bad.slice(0, 10) });
    const v = old.v + 1, docs = pubDocs(over, v, now);
    tx.set(ref, { v, h: HASH, over, t: now, by: actor });
    tx.set(db.doc(CFG_VER + '/' + v), { v, h: HASH, vals, t: now, by: actor });
    tx.set(db.collection(CFG_LOG).doc(), { v, from: old.v, t: now, by: actor, kind: 'admin', note, ch });
    for (const [p, x] of Object.entries(docs)) tx.set(db.doc(CFG_PUB + '/' + p), x);
    tx.set(db.collection('adminAudit').doc(), { actor, action: 'ca_config', target: 'v' + v, reason: note || `${ch.length} ${ch.length === 1 ? 'number' : 'numbers'} changed`, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { v, ch, docs };
  });
  caCfgForget();
  const warn = out.docs ? await mirrored(out.docs) : '';
  return { v: out.v, ch: out.ch, unchanged: !out.docs, ...(warn ? { warn } : {}) };
}

/* the Forbidden Reach's copies written again from (default)'s numbers */
async function sync(actor, now) {
  caCfgForget(); /* the stored numbers, never this instance's copy: an older one would put the Reach further behind */
  const cfg = await caCfgLoad(now), docs = pubDocs(cfg.over, cfg.v, cfg.t);
  await mirror(docs);
  await defaultDb().collection('adminAudit').doc().set({ actor, action: 'ca_config_sync', target: 'v' + cfg.v, reason: 'Forbidden Reach copy written again', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { v: cfg.v, parts: Object.keys(docs) };
}

/* the admin console's ops (functions/admin.js): admins only, from their real account. Not ops of the update (CA_OPS):
   the numbers are set before the switch, so the console's gate lets them through */
export async function caCfgAdmin(actor, d, now = Date.now()) {
  if (d.op === 'caCfg') return pageOf(now);
  if (d.op === 'caCfgSet') { const r = await setValues(actor, d, now); return { ...r, page: await pageOf(now) }; }
  if (d.op === 'caCfgSync') { const r = await sync(actor, now); return { ...r, page: await pageOf(now) }; }
  throw new HttpsError('invalid-argument', 'Unknown action.');
}
