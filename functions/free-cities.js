/* Free cities and settlements (28 November 2026; game/edictum.html, "people of the place"): places whose people belong
   to no nation, kept here because no player's record can hold them for good.

   freeCities/{reg}_{c}  {reg, c, nm, n0, f, fn, pop, at, t, k, st, by, bt, gw, gt, rf, from}
     c the hex; nm its name, n0 the name it was founded with; f and fn the nation that founded it; pop its people (millions)
     as of at; t when it became free; k how: 'break' (it broke away, or its holder let it go) or 'left' (its nation was
     dissolved and left it behind); st 'free' (a free city: no nation holds the hex), 'settle' (a settlement: anyone may
     claim the hex and inherit its people), 'settled' or 'annexed' (by, at bt); gw each nation's goodwill there (0-100),
     gt when it last sent envoys, rf when it last held a referendum and lost; from the nation it broke away from.
   Written only here (firestore.rules: read by all, written by none). The game draws them, keeps the hex of a free city
   out of every nation's land, and gives an annexed one to its new holder. The server knows no map: the game checks
   that a nation is near enough to court a city, as it checks every claim.

   referee({op: 'fc', k, ...}) (functions/index.js):
     k 'free'  {c, nm, n0, f, fn, pp}: a city of this nation's goes its own way (it broke away, or was let go)
     k 'leave' {cs: [{c, nm, p}]}: this nation is about to be dissolved; its cities stay behind as settlements
     k 'claim' {id}: this nation claimed a settlement's hex, and inherits its people
     k 'court' {id}: envoys to a free city: +FC_COURT goodwill, once every FC_COURT_MS
     k 'buy'   {id}: buy a free city's freedom with goodwill of FC_BUY or more (the price is paid in the game)
     k 'vote'  {id}: a referendum on joining, with goodwill of FC_VOTE or more; lost, it costs FC_VOTE_LOSS goodwill and
               may not be held again for FC_VOTE_MS
     k 'rise'  {id}: a settlement left unclaimed for FC_RISE_MS rises as a free city
     k 'revolt' {d, c, nm, n0, f, fn, pp}: a city of nation d, unplayed long enough (functions/fade-rules.js), breaks away:
               any nation of its region may ask, once the next one is due; the capital (the record's first city) never
               does. It gets a title (ti), a flag from its old nation's (fl) and FADE.gw goodwill towards that nation.
     k 'sleep' {d}: nation d has fallen dormant: its cities (the capital among them) stay behind as settlements (sl 1)
   → {ok: true, doc, ...} or {ok: false, why} */
import { popOf, ppRound } from './people-rules.js';
import { FADE, DAY as FADE_DAY, fadeClock, revoltsDue, revoltTitle, revoltFlag } from './fade-rules.js';

export const FC_COURT = 10, FC_COURT_MS = 20 * 3600000, FC_BUY = 40, FC_VOTE = 60, FC_VOTE_MS = 3 * 86400000, FC_VOTE_LOSS = 25;
export const FC_RISE_MS = 7 * 86400000, FC_LEAVE_MAX = 12, FC_HARSH_MS = 30 * 86400000, FC_GROW = 0.01, FC_GROW_MAX = 1.5;
const DAY = 86400000;
const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
const str = (v, k = 40) => typeof v === 'string' ? v.slice(0, k) : '';
const isId = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
export const fcId = (reg, c) => `${reg}_${c}`;
/* a free city's people now: 1% more a day, half again at most (the game's fcPop) */
export function fcPop(doc, now) { const p = num(doc && doc.pop), d = Math.max(0, now - num(doc && doc.at)) / DAY; return ppRound(p * Math.min(FC_GROW_MAX, 1 + FC_GROW * d)); }
/* the chance a referendum goes this nation's way */
export const fcVoteChance = gw => Math.min(0.85, Math.max(0.35, 0.35 + (num(gw) - FC_VOTE) / 100));
/* a nation that razed or sacked a city in the last FC_HARSH_MS: no free city joins it */
export function fcHarsh(rec, now) {
  return (Array.isArray(rec && rec.log) ? rec.log : []).some(l => l && (l.k === 'czraze' || l.k === 'cloot') && now - num(l.t) < FC_HARSH_MS);
}
const holds = (rec, c) => ['cities', 'claims', 'conq'].some(k => Array.isArray(rec[k]) && rec[k].some(e => e && e.c === c && !e.n));

/* one request; record(snapshot) reads a nation's record, regOf(snapshot) its region */
export async function freeCity(db, uid, data, { record, regOf, now = Date.now(), rand = Math.random }) {
  const k = data.k, me = await db.doc('nations/' + uid).get();
  if (!me.exists) return { ok: false, why: 'nation' };
  const reg = regOf(me), rec = record(me);
  if (k === 'free') {
    const c = data.c;
    if (!Number.isInteger(c) || c < 0 || c > 1e6) return { ok: false, why: 'hex' };
    if (!holds(rec, c)) return { ok: false, why: 'held' };
    const ref = db.doc('freeCities/' + fcId(reg, c));
    return db.runTransaction(async tx => {
      const s = await tx.get(ref);
      if (s.exists && s.get('st') === 'free') return { ok: false, why: 'free' };
      const doc = { reg, c, nm: str(data.nm, 30) || 'Free city', n0: str(data.n0, 30) || str(data.nm, 30), f: isId(data.f) ? data.f : uid, fn: str(data.fn) || str(rec.name),
        pop: ppRound(Math.min(num(data.pp), 0.5 * popOf(rec, now))), at: now, t: now, k: 'break', st: 'free', by: '', bt: 0, gw: {}, gt: {}, rf: {}, from: uid };
      tx.set(ref, doc);
      return { ok: true, id: ref.id, doc };
    });
  }
  if (k === 'leave') {
    const cs = Array.isArray(data.cs) ? data.cs.filter(x => x && Number.isInteger(x.c) && x.c >= 0 && x.c <= 1e6 && holds(rec, x.c)).slice(0, FC_LEAVE_MAX) : [];
    if (!cs.length) return { ok: true, n: 0 };
    const most = 1.05 * popOf(rec, now), sum = cs.reduce((s, x) => s + Math.max(0, num(x.p)), 0), f = sum > most && sum > 0 ? most / sum : 1;
    const refs = cs.map(x => db.doc('freeCities/' + fcId(reg, x.c)));
    return db.runTransaction(async tx => {
      const ss = await tx.getAll(...refs);let n = 0;
      cs.forEach((x, i) => {
        if (ss[i].exists && ss[i].get('st') === 'free') return;
        tx.set(refs[i], { reg, c: x.c, nm: str(x.nm, 30) || 'A settlement', n0: str(x.nm, 30), f: uid, fn: str(rec.name), pop: ppRound(Math.max(0, num(x.p)) * f), at: now, t: now,
          k: 'left', st: 'settle', by: '', bt: 0, gw: {}, gt: {}, rf: {}, from: uid });
        n++;
      });
      return { ok: true, n };
    });
  }
  if (k === 'revolt' || k === 'sleep') return fadeCity(db, uid, data, reg, now, record, regOf);
  if (!['claim', 'court', 'buy', 'vote', 'rise'].includes(k) || typeof data.id !== 'string' || data.id.length > 160) return { ok: false, why: 'request' };
  const ref = db.doc('freeCities/' + data.id);
  return db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (!s.exists) return { ok: false, why: 'gone' };
    const d = s.data() || {};
    if (d.reg !== reg) return { ok: false, why: 'gone' };
    const gw = { ...(d.gw || {}) }, g = num(gw[uid]);
    if (k === 'claim') {
      if (d.st !== 'settle') return { ok: false, why: d.st || 'gone' };
      if (!holds(rec, d.c)) return { ok: false, why: 'held' };
      const doc = { ...d, st: 'settled', by: uid, bt: now, pop: fcPop(d, now), at: now };
      tx.set(ref, doc);return { ok: true, doc, pop: doc.pop };
    }
    if (k === 'rise') {
      if (d.st !== 'settle') return { ok: false, why: d.st || 'gone' };
      if (now - num(d.t) < FC_RISE_MS) return { ok: false, why: 'soon', next: num(d.t) + FC_RISE_MS - now };
      const doc = { ...d, st: 'free', pop: fcPop(d, now), at: now, rt: now };
      tx.set(ref, doc);return { ok: true, doc };
    }
    if (d.st !== 'free') return { ok: false, why: d.st || 'gone' };
    if (k === 'court') {
      const last = num((d.gt || {})[uid]);
      if (now - last < FC_COURT_MS) return { ok: false, why: 'soon', next: last + FC_COURT_MS - now };
      gw[uid] = Math.min(100, g + FC_COURT);
      const doc = { ...d, gw, gt: { ...(d.gt || {}), [uid]: now } };
      tx.set(ref, doc);return { ok: true, doc };
    }
    if (fcHarsh(rec, now)) return { ok: false, why: 'harsh' };
    if (k === 'buy') {
      if (g < FC_BUY) return { ok: false, why: 'goodwill' };
      const doc = { ...d, st: 'annexed', by: uid, bt: now, pop: fcPop(d, now), at: now };
      tx.set(ref, doc);return { ok: true, doc, pop: doc.pop };
    }
    /* vote */
    if (g < FC_VOTE) return { ok: false, why: 'goodwill' };
    const lost = num((d.rf || {})[uid]);
    if (now - lost < FC_VOTE_MS) return { ok: false, why: 'soon', next: lost + FC_VOTE_MS - now };
    const roll = rand(), win = roll < fcVoteChance(g);
    const doc = win ? { ...d, st: 'annexed', by: uid, bt: now, pop: fcPop(d, now), at: now }
      : { ...d, gw: { ...gw, [uid]: Math.max(0, g - FC_VOTE_LOSS) }, rf: { ...(d.rf || {}), [uid]: now } };
    tx.set(ref, doc);
    return { ok: true, win, roll: Math.round(roll * 1e4) / 1e4, doc, ...(win ? { pop: doc.pop } : {}) };
  });
}

/* dormant decay: a city of a fading nation breaks away, or a sleeper's cities stay behind */
const lastSave = s => { const ts = s.get('ts'); return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : s.updateTime ? s.updateTime.toMillis() : 0; };
async function fadeCity(db, uid, data, reg, now, record, regOf) {
  const d = data.d;
  if (!isId(d) || d === uid || d.startsWith('npc-')) return { ok: false, why: 'request' };
  const [foe, mod, hold] = await db.getAll(db.doc('nations/' + d), db.doc('mod/' + d), db.doc('fadeHold/' + d));
  if (!foe.exists || regOf(foe) !== reg) return { ok: false, why: 'gone' };
  if (mod.exists && mod.get('hidden') === true) return { ok: false, why: 'hidden' };
  const rec = record(foe), F = fadeClock(rec, lastSave(foe), hold.exists ? num(hold.get('u')) : 0, now);
  if (!F || F.held) return { ok: false, why: 'active' };
  /* a saved record keeps its capital as its first city (the game's normCities) */
  const cities = (Array.isArray(rec.cities) ? rec.cities : []).filter(x => x && Number.isInteger(x.c) && x.c >= 0 && x.c <= 1e6), cap = cities.length ? cities[0].c : -1;
  const prior = (await db.collection('freeCities').where('from', '==', d).get()).docs;
  if (data.k === 'revolt') {
    const c = data.c, due = revoltsDue(F, rec, now);
    if (!Number.isInteger(c) || c === cap) return { ok: false, why: 'hex' };
    const ct = cities.find(x => x.c === c);if (!ct) return { ok: false, why: 'held' };
    if (!due || prior.filter(s => s.get('k') === 'revolt' && num(s.get('t')) >= F.base).length >= due) return { ok: false, why: 'soon' };
    const ref = db.doc('freeCities/' + fcId(reg, c));
    return db.runTransaction(async tx => {
      const s = await tx.get(ref);
      if (s.exists && ['free', 'settle'].includes(s.get('st'))) return { ok: false, why: 'free' };
      const nm = str(ct.nm, 30).trim() || str(data.nm, 30).trim() || 'A city';
      const doc = { reg, c, nm, n0: str(data.n0, 30) || nm, f: isId(data.f) ? data.f : d, fn: str(data.fn) || str(rec.name), pop: ppRound(Math.min(Math.max(0, num(data.pp)), 0.4 * popOf(rec, now))),
        at: now, t: now, k: 'revolt', st: 'free', by: '', bt: 0, gw: { [d]: FADE.gw }, gt: {}, rf: {}, from: d, ti: revoltTitle(d + ':' + c) };
      const fl = revoltFlag(rec.flag);if (fl) doc.fl = fl;
      tx.set(ref, doc);
      return { ok: true, id: ref.id, doc };
    });
  }
  if (now < F.dz) return { ok: false, why: 'soon', next: F.dz - now };
  if (prior.some(s => s.get('k') === 'left' && num(s.get('t')) >= F.dz - FADE_DAY)) return { ok: true, n: 0 };
  const cs = cities.slice(0, FADE.settleMax);if (!cs.length) return { ok: true, n: 0 };
  const w = cs.map(x => x.c === cap ? 2 : 1), sum = w.reduce((a, b) => a + b, 0), P = 0.4 * popOf(rec, now);
  const refs = cs.map(x => db.doc('freeCities/' + fcId(reg, x.c)));
  return db.runTransaction(async tx => {
    const ss = await tx.getAll(...refs);let n = 0;
    cs.forEach((x, i) => {
      if (ss[i].exists && ['free', 'settle', 'annexed'].includes(ss[i].get('st'))) return;
      const nm = str(x.nm, 30).trim() || (x.c === cap ? str(rec.capital, 30) : '') || 'A settlement';
      tx.set(refs[i], { reg, c: x.c, nm, n0: nm, f: d, fn: str(rec.name), pop: ppRound(P * w[i] / sum), at: now, t: now, k: 'left', st: 'settle', by: '', bt: 0, gw: {}, gt: {}, rf: {}, from: d, sl: 1 });
      n++;
    });
    return { ok: true, n };
  });
}
