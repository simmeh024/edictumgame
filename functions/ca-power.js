/* The Military Power Index, its title, and who is too small to attack (#839; docs/ca-power.md; ideas 452, 20, 274 and 491).

   The index is the server's sum of a nation's armed forces: the strength of its divisions, wherever they stand (at a base,
   on a march, on a hex in the field, abroad or lent out: they stay in its own ledger and army record), of its units in
   reserve, and of its Home Guard. Strength is functions/ca-strength.js's, worked out from the ledger, so a number typed
   into a record changes nothing but the Home Guard's (today's army number, as in a battle: functions/ca-fight.js).
   Nobody but the nation itself is ever told the index: other nations read its title (functions/ca-forces.js CA_TITLES,
   by the thresholds power.titles) in the public summary, caPublic/{uid}.title.

   The title is written again when the index may have changed:
     - after a resolver run that touched the nation's ledger (a battle, units delivered: resolveRegion calls powerTitles);
     - on Muster Day (functions/ca-muster-day.js);
     - when its own page asks (caPower, below), which it does as the Nation page opens and when its army changes.

   Too small to attack (protectWhy). A nation may not declare war on a player's nation, nor march on it in a war the server
   did not let start:
     open, openMe   either has fewer people than its first military base needs (bases.popFor's first value, 10 million);
     new, newMe     either is new: until protect.base days after it founded its first base, and at the latest
                    protect.size days after it reached those people (sf in its public summary; Muster Day's gift is no
                    founding);
     people, power  the other one has protect.people times its people, or protect.power times its index, or more (3 and 3).
                    Not for a nation that has quit: from Quiet (14 days without a save, functions/fade-rules.js) it may be
                    attacked whatever the gap;
     peopleAll, powerAll  the same of the other one together with every player's nation that attacks this one already
                    (attackersOf, #849). Those it attacked itself do not count: attacking first gives up the protection.
   The last four do not hold for a nation that has joined a war beside an ally of its defence pact bigger than itself, towards the
   other side of that war (besideAlly, #850; functions/ca-pact-core.js besideOf): that is asked only where they would refuse, and
   judged once, at the declaration. A member that joined nothing keeps its protection, however big its allies are.
   Where it is asked:
     - at the declaration: when a casus belli is sent (functions/ca-casus.js, #840), and where that is switched off at
       every save that starts a war with a player (functions/civic.js settleSave, warDeclared). A war let through is noted for the attacker, caForces/{uid}/dec/{foe} {w, ho?}: w the declaration's own time (t is when
       the document was written, as in every one of them);
     - at every march's departure (functions/ca-march.js marchDepart, marchBarred): a war noted so was legal when it
       started, so it carries on whatever the two become; so does one the other nation declared, for attacking first gives
       up the protection, in that war and towards that nation alone. Any other war (one from before the part went live)
       is judged as the march sets out.
   While a number of the index is not set yet, only the people are compared.

     civic({op: 'caPower', d?}) → {ok, power, title, sf, vs?}
     power: the nation's own index; title: its title ('' with no thresholds); sf: when its own protection as a new nation
     ends (0: over, or never noted). d, another player's nation of the region: vs {out, in}, why this nation may not start
     a war with it and why it may not start one with this one, each {why: '' or a code of PROTECT_WHY, say?, until?, bes?}; bes: the
     ally beside whom the smaller one fights, when that alone is why it may
   It is a ca1 op (functions/ca-gate.js CA_OPS): refused (ca_off) outside the Forbidden Reach while Citadel Ares 1 is off,
   as every write here is. */
import { HttpsError } from 'firebase-functions/v2/https';
import { SPY_SMALL } from './ca-spy-core.js';
import { caOn, caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { armyNow, expOf, forcesLoad, moraleOf, specOf, strCfg, unitStrength } from './ca-strength.js';
import { fightCfg, guardUnits } from './ca-fight.js';
import { CA_TITLES, TITLE_CFG, forceRef, forcesGate, forcesSet, publicKeep, publicRef, publicSet, titleOf } from './ca-forces.js';
import { NATION_FIELDS, savedOf } from './ca-march-due.js';
import { isNpc, npcArmy, npcOf } from './ca-npc-core.js';
import { BASE_POP_SLACK, LEVEL_CFG } from './ca-base-levels.js';
import { fadeHoldOf, regionMs } from './forbidden.js';
import { DAY, fadeClock, fadeStage } from './fade-rules.js';
import { popOf } from './people-rules.js';
import { WAR_COL } from './ca-war-core.js';
import { warMine, warOf } from './war-rules.js';
import { lvUntil, lvWar } from './ca-leave-core.js';
import { besideOf, besidePairs, bigger } from './ca-pact-core.js';
import { warsOf } from './ca-pact.js';

export const POWER_PART = 'ca1';
export const POWER_OP = 'caPower';
export const isPowerOp = op => op === POWER_OP;
/* the declarations the server let through, under caForces/{uid} (functions/ca-forces.js FORCE_KINDS) */
export const DEC_COL = 'dec';
export const PROTECT_CFG = Object.freeze({ people: 'protect.people', power: 'protect.power', base: 'protect.base', size: 'protect.size' });
/* why no war may start, by code, as the nation that would start it reads it: nm the other one's name, N the numbers in
   words (protectWords). The page shows these very sentences: it has none of its own */
export const PROTECT_WHY = Object.freeze({
  openMe: (nm, N) => `Wars with players open at ${N.open} people. Until then nobody can declare war on you either.`,
  newMe: (nm, N) => `Your nation is new: it stays out of wars with players until its first military base has stood for ${N.base}, or ${N.size} after it reached ${N.open} people.`,
  open: (nm, N) => `${nm} has fewer than ${N.open} people: it is protected from war.`,
  new: nm => `${nm} is a new nation: it stays out of wars with players for now.`,
  people: (nm, N) => `${nm} is too small to attack: you have ${N.people} times its people, or more.`,
  power: (nm, N) => `${nm} is too small to attack: your armed forces are ${N.power} times as strong as its own, or more.`,
  peopleAll: (nm, N) => `${nm} is under attack already: with you, its attackers would have ${N.people} times its people together, or more.`,
  powerAll: (nm, N) => `${nm} is under attack already: with yours, the armed forces against it would be ${N.power} times as strong as its own, or more.`,
});
/* and as the other one reads it: nm is the nation that cannot attack it */
export const PROTECT_THEM = Object.freeze({
  openMe: (nm, N) => `${nm} cannot attack you: it has fewer than ${N.open} people.`,
  newMe: nm => `${nm} cannot attack you: it is a new nation.`,
  open: (nm, N) => `${nm} cannot attack you: your nation has fewer than ${N.open} people.`,
  new: nm => `${nm} cannot attack you: your nation is new.`,
  people: (nm, N) => `${nm} cannot attack you: it has ${N.people} times your people, or more.`,
  power: (nm, N) => `${nm} cannot attack you: its armed forces are ${N.power} times as strong as yours, or more.`,
  peopleAll: (nm, N) => `${nm} cannot attack you now: with it, your attackers would have ${N.people} times your people together, or more.`,
  powerAll: (nm, N) => `${nm} cannot attack you now: with its own, the armed forces against you would be ${N.power} times as strong as yours, or more.`,
});
/* the codes a refused declaration answers with, by those (the page undoes the war: game/parts/js/0410-state-storage.js) */
export const DECLARE_CODE = Object.freeze({ openMe: 'ca_war_new', newMe: 'ca_war_new', open: 'ca_war_new', new: 'ca_war_new', people: 'ca_war_small', power: 'ca_war_small', peopleAll: 'ca_war_small', powerAll: 'ca_war_small', leaveMe: 'ca_cas_away', leave: 'ca_cas_away' });

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const r1 = x => Math.round(x * 10) / 10;

/* ── the index ── */

/* the units in reserve: what no division holds (rest: armyOf's reserve, {model: {mark: count}}), at the experience and
   base morale of the battalions the army record keeps them in (rs, by base), each held to what is left; any unit beyond
   those is Green, at a new base's morale */
function reserveStrength(rest, army, designs, cfg) {
  const left = new Map(), rs = army && plain(army.rs) ? army.rs : {}, bm = army && plain(army.bm) ? army.bm : {};
  for (const [m, marks] of Object.entries(rest || {})) for (const [mk, c] of Object.entries(marks)) if (c > 0) left.set(m + '\n' + mk, c);
  let s = 0;
  const add = (m, mk, count, exp, morale) => {
    const sp = specOf(designs, m, mk);
    if (!sp.why && count > 0) s += unitStrength({ branch: sp.branch, tier: sp.tier, count, sections: sp.sections, exp, morale }, cfg);
  };
  for (const b of Object.keys(rs).sort()) for (const sl of Array.isArray(rs[b]) ? rs[b] : []) {
    if (!plain(sl) || !plain(sl.u)) continue;
    for (const [mk, want] of Object.entries(sl.u)) {
      const k = sl.m + '\n' + mk, c = Math.min(left.get(k) || 0, Number.isInteger(want) && want > 0 ? want : 0);
      if (!c) continue;
      left.set(k, left.get(k) - c);
      add(sl.m, Number(mk), c, expOf(sl.x, cfg), moraleOf(bm[b], cfg));
    }
  }
  for (const [k, c] of left) { const [m, mk] = k.split('\n'); add(m, Number(mk), c, expOf(0, cfg), moraleOf(undefined, cfg)); }
  return s;
}
/* a nation's Military Power Index: F what forcesLoad gives with {all: true} ({L: {head}, army, designs}); na its army
   number (nations/{uid}.army), for the Home Guard; vals the config's numbers.
   → {power, divs, reserve, guard}, to one decimal, or null while a number strength needs is not set */
export function powerOf(F, na, vals) {
  const C = strCfg(k => (vals ? vals[k] : undefined));
  if (C.missing.length || !F) return null;
  const A = armyNow(F, C.cfg), guard = guardUnits(na, fightCfg(vals).guard, C.cfg).reduce((t, u) => t + unitStrength(u, C.cfg), 0);
  const reserve = reserveStrength(A.reserve, F.army, F.designs, C.cfg);
  return { power: r1(A.total + reserve + guard), divs: r1(A.total), reserve: r1(reserve), guard: r1(guard) };
}

/* ── who may not be attacked ── */

/* the numbers, from the config's values: the ratios, the people a military career starts at, and the two spans in ms of
   the region's own time. A ratio with no value protects nobody */
export function protectCfg(vals) {
  const v = k => (vals && fin(vals[k]) ? vals[k] : null), open = vals && Array.isArray(vals[LEVEL_CFG.popFor]) ? vals[LEVEL_CFG.popFor][0] : null;
  return { people: v(PROTECT_CFG.people) ?? Infinity, power: v(PROTECT_CFG.power) ?? Infinity, base: (v(PROTECT_CFG.base) ?? 0) * DAY, size: (v(PROTECT_CFG.size) ?? 0) * DAY, open: fin(open) ? open : 0 };
}
/* the numbers in words, for the sentences: 3 days, 14 days, 10 million */
export function protectWords(vals) {
  const C = protectCfg(vals), days = ms => { const d = r1(ms / DAY); return `${d} day${d === 1 ? '' : 's'}`; };
  return { people: String(C.people), power: String(C.power), base: days(C.base), size: days(C.size), open: `${r1(C.open / 1e6)} million` };
}
/* people enough for a first base, as the founding counts them (functions/ca-base-levels.js: a little to spare) */
const opened = (pop, C) => pop * (1 + BASE_POP_SLACK) >= C.open;
const times = (a, b, k) => fin(a) && fin(b) && a >= k * Math.max(b, 1e-9) - 1e-9;
/* why nation a may not start a war with nation b: each {pop (people), power (its index, or null), sf, stage}; C
   protectCfg's. → '' or a code of PROTECT_WHY */
export function protectWhy(a, b, C, now) {
  if (!opened(a.pop, C)) return 'openMe';
  if (a.sf > now) return 'newMe';
  if (!opened(b.pop, C)) return 'open';
  if (b.sf > now) return 'new';
  return gapWhy(a, b, C);
}
/* the same with the nations that attack b already (list: their sides), each added to a (#849): '' or a code of PROTECT_WHY */
export function protectAll(a, b, list, C, now) {
  const why = protectWhy(a, b, C, now);
  if (why || !list.length) return why;
  const all = [a, ...list], sum = k => (all.some(x => !fin(x[k])) ? null : all.reduce((t, x) => t + x[k], 0)), w = gapWhy({ pop: sum('pop'), power: sum('power') }, b, C);
  return w && w + 'All';
}
/* the power gap alone: is nation b too small for a. One that has quit is not. A spy's hostile missions follow it too
   (functions/ca-spy.js, #853). → '', 'people' or 'power' */
export function gapWhy(a, b, C) {
  if (b.stage && b.stage !== 'active') return '';
  if (times(a.pop, b.pop, C.people)) return 'people';
  return times(a.power, b.power, C.power) ? 'power' : '';
}
/* the same as an answer: {why, until?} (until when a new nation is protected), and say, the sentence for it */
const GAPS = Object.freeze(['people', 'power', 'peopleAll', 'powerAll']);
const until = (why, a, b) => (why === 'new' ? { until: b.sf } : why === 'newMe' ? { until: a.sf } : {});
/* a nation on leave begins no war, and nobody begins one with it: its public summary says until when (functions/ca-leave.js, #852).
   it: the other way round, b at a, told to a's player */
export const leaveOf = (x, now) => lvUntil(x && x.pub && x.pub.exists ? x.pub.get('lv') : 0, now);
const leaveHolds = (a, b, now, it = false) => lvWar({ mine: leaveOf(a, now), theirs: leaveOf(b, now), nm: b.nm, it });
const verdict = (why, a, b, say, nm, vals) => ({ why, ...until(why, a, b), ...(why ? { say: say[why](nm, protectWords(vals)) } : {}) });

/* nations' facts for it, read in the caller's transaction: their saved records, summaries and fade holds.
   → Map uid → {uid, nm, rec, pop, na, sf, stage, pub, power: null}, or null for one that is not in the region */
const SIDE_FIELDS = Object.freeze([...NATION_FIELDS, 'name', 'army', 'ts']);
export async function sidesRead(tx, db, uids, { reg, now }) {
  const n = uids.length;
  const [snaps, more] = await Promise.all([tx.getAll(...uids.map(u => db.doc('nations/' + u)), { fieldMask: SIDE_FIELDS }),
    tx.getAll(...uids.map(u => publicRef(db, u)), ...uids.map(u => db.doc('fadeHold/' + u)))]);
  return new Map(uids.map((uid, i) => {
    const s = snaps[i], pub = more[i];
    if (!s || !s.exists || s.get('reg') !== reg) return [uid, null];
    const rec = savedOf(s), ts = s.get('ts'), last = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : s.updateTime ? s.updateTime.toMillis() : now;
    const sf = pub.exists && fin(pub.get('sf')) ? pub.get('sf') : 0;
    return [uid, { uid, nm: String(s.get('name') || rec.name || 'That nation').slice(0, 80), rec, pop: Math.round(popOf(rec, now) * 1e6), na: s.get('army'), sf,
      stage: fadeStage(fadeClock(rec, last, fadeHoldOf(more[n + i]), now), now), pub, power: null }];
  }));
}
/* a computer nation's side, for its title alone (#810): nobody is kept from a war with one */
async function npcSide(tx, db, uid, { reg, now }) {
  const x = npcOf(uid, reg);
  return new Map([[uid, x ? { uid, nm: x.name, na: npcArmy(x, now), pub: await tx.get(publicRef(db, uid)), power: null } : null]]);
}
/* their indexes too, read only when they decide */
export async function sidesPower(tx, db, S, vals) {
  const list = [...S.values()].filter(Boolean), M = await forcesLoad(tx, db, list.map(x => x.uid), { all: true });
  for (const x of list) { const P = powerOf(M.get(x.uid), x.na, vals); x.power = P ? P.power : null; }
  return S;
}
/* the players' nations that attack nation d now: the attackers of its wars the server keeps (functions/ca-war.js), without `not`;
   ATTACKERS_MAX of them at most. A war it began itself is none of these */
export const ATTACKERS_MAX = 12;
export async function attackersOf(tx, db, { d, not, reg, now }) {
  const qs = await tx.get(db.collection(WAR_COL).where('d', '==', d).where('st', '==', 'war').limit(ATTACKERS_MAX));
  return [...new Set(qs.docs.map(s => s.data()).filter(W => W.reg === reg && W.npc !== true && W.x > now && W.a !== not && !isNpc(W.a)).map(W => W.a))].sort();
}
/* why uid may not start a war with d, reading the indexes only when the answer needs them. S: their sides, when they are
   read already. → {why, until?, say?} ('' when it may) */
export async function judged(tx, db, { uid, d, reg, vals, now, S }) {
  const M = S || await sidesRead(tx, db, [uid, d], { reg, now }), a = M.get(uid), b = M.get(d), C = protectCfg(vals);
  if (!a || !b) return { why: '' };
  /* either of the two on leave (#852) */
  const L = leaveHolds(a, b, now);
  if (L) return L;
  let why = protectWhy(a, b, C, now);
  /* and whoever attacks it already, together with this one */
  const more = why || b.stage !== 'active' ? [] : await attackersOf(tx, db, { d, not: uid, reg, now }), them = more.length ? [...(await sidesRead(tx, db, more, { reg, now })).values()].filter(Boolean) : [];
  why = why || protectAll(a, b, them, C, now);
  if (!why && b.stage === 'active' && C.power < Infinity) { await sidesPower(tx, db, new Map([a, b, ...them].map(x => [x.uid, x])), vals); why = protectAll(a, b, them, C, now); }
  return (GAPS.includes(why) && await besideAlly(tx, db, { a, b, reg, now, vals })) || verdict(why, a, b, PROTECT_WHY, b.nm, vals);
}
/* may a attack b although b is so much smaller: b joined a war beside an ally bigger than itself, and a is on the other side of it
   (#850). a, b: their sides (sidesRead). → {why: '', bes: the ally's name}, or null */
async function besideAlly(tx, db, { a, b, reg, now, vals }) {
  const wb = await warsOf(tx, db, b.uid, { reg, now }), pairs = besidePairs(b.uid, wb, now);
  if (!pairs.length) return null;
  const [wa, ...of] = await Promise.all([warsOf(tx, db, a.uid, { reg, now }), ...pairs.map(p => tx.get(db.doc(WAR_COL + '/' + p)))]), docs = of.filter(s => s.exists && s.get('reg') === reg).map(s => s.data());
  const ids = [...new Set([a.uid, b.uid, ...docs.flatMap(W => [W.a, W.d])])].filter(u => !isNpc(u)), seats = await tx.getAll(...ids.map(u => db.doc('allyOf/' + u)));
  const pact = Object.fromEntries(ids.map((u, i) => { const s = seats[i].exists ? seats[i].get('s') : null; return [u, plain(s) && typeof s.def === 'string' ? s.def : '']; }));
  const Z = besideOf({ a: a.uid, b: b.uid, wars: { a: wa, b: wb }, of: Object.fromEntries(docs.map(W => [W.p, W])), pact, now });
  if (!Z.length) return null;
  const S = [...(await sidesRead(tx, db, Z, { reg, now })).values()].filter(Boolean);
  let z = S.find(x => bigger(x, { pop: b.pop }));
  if (!z) { await sidesPower(tx, db, new Map([b, ...S].map(x => [x.uid, x])), vals); z = S.find(x => bigger(x, b)); }
  return z ? { why: '', bes: z.nm } : null;
}

/* ── at the declaration ── */

/* a save that starts wars with players (functions/civic.js settleSave), in its transaction and before its writes. uid,
   reg: whose, where; before, n: the saved record and the new one; ids: the players' nations whose war entry it changes.
   A war already on (the other side declared it, or an entry changed while it lasts) starts nothing. Refused with
   DECLARE_CODE and {d} for the first nation it may not attack. → the wars let through, for warNote: [{d, t}].
   Reads nothing where the part is off. vals, parts: the tests hand them in; read otherwise */
export async function warDeclared(tx, db, { uid, reg, before, n, ids, now = Date.now(), vals: V, parts }) {
  if (!ids.length || !(await onHere(db, reg, parts))) return [];
  const vals = V || (await caCfgLoad()).vals, out = [], S = await sidesRead(tx, db, [uid, ...ids], { reg, now });
  for (const d of ids) {
    const them = S.get(d);
    const on = them && warOf(before || {}, uid, them.rec, d, now);
    /* one a surrender ended is over: a new one is judged */
    if (!them || (on && !on.surr)) continue;
    const t = n.wars && plain(n.wars[d]) ? n.wars[d].t : 0, J = await judged(tx, db, { uid, d, reg, vals, now, S });
    if (J.why) throw new HttpsError('failed-precondition', J.say, { code: DECLARE_CODE[J.why], d, by: J.why, ...(J.until ? { until: J.until } : {}) });
    if (fin(t) && t > 0) out.push({ d, t });
  }
  return out;
}
/* then, with its writes: each noted for the attacker; one begun without a casus belli with ho, until when its attacker may
   attack nothing there (functions/ca-undeclared.js, #843) */
export function warNote(w, db, uid, { reg, parts, list, now = Date.now() }) {
  for (const { d, t, ho } of list) if (/^[A-Za-z0-9_-]{1,40}$/.test(d)) forcesSet(w, db, uid, { reg, parts, kind: DEC_COL, id: d, data: { w: t, ...(ho ? { ho } : {}) }, now });
}

/* ── at a march's departure ── */

/* why uid may not march on the nations it is at war with (foes: [[uid, saved record]…]), in the march's transaction and
   before its writes: a war it started that no declaration of the server's let through is judged now. mine: its saved
   record. → null, or {d, why, say, until?} for the first */
export async function marchBarred(tx, db, { uid, reg, vals, mine, foes, now = Date.now() }) {
  const own = foes.filter(([d, them]) => warMine(mine, uid, them, d));
  if (!own.length) return null;
  const seals = await tx.getAll(...own.map(([d]) => forceRef(db, uid, DEC_COL, d)));
  for (let i = 0; i < own.length; i++) {
    const d = own[i][0];
    if (seals[i].exists && seals[i].get('reg') === reg && seals[i].get('w') === mine.wars[d].t) continue;
    const J = await judged(tx, db, { uid, d, reg, vals, now });
    if (J.why) return { d, ...J };
  }
  return null;
}

/* ── a new nation ── */

/* the end of a new nation's protection as it founds its first base (functions/ca-bases.js): protect.base days from now,
   never later than it was to end. One whose reaching 10 million was never noted (sf 0) is new only while its last save
   (was, in people) had not reached them */
export function foundedSf({ sf, was, vals, reg, now }) {
  const C = protectCfg(vals), end = now + regionMs(reg, C.base);
  if (fin(sf) && sf > 0) return Math.min(sf, end);
  return fin(was) && was < C.open ? end : 0;
}
/* a save that takes a nation past the people a military career starts at, for the first time (functions/civic.js
   settleSave; was and pop in people): protect.size days from now, noted in its public summary. In the save's transaction
   and before its writes; an ordinary save, which passes no whole million, reads nothing here. → what to write with
   grownNote, or null */
export async function grownRead(tx, db, { uid, reg, was, pop, now = Date.now(), vals: V, parts }) {
  if (!fin(was) || !fin(pop) || !(Math.floor(pop / 1e6) > Math.floor(was / 1e6)) || !(await onHere(db, reg, parts))) return null;
  const vals = V || (await caCfgLoad()).vals, C = protectCfg(vals);
  if (!(C.open > 0) || was >= C.open || pop < C.open || !(C.size > 0)) return null;
  const s = await tx.get(publicRef(db, uid));
  if (s.exists && fin(s.get('sf')) && s.get('sf') > 0) return null;
  return { snap: s, sf: now + regionMs(reg, C.size), titles: vals[TITLE_CFG] };
}
export function grownNote(w, db, uid, { reg, parts, G, now = Date.now() }) {
  const s = G.snap;
  publicSet(w, db, uid, { reg, parts, src: { ...publicKeep(s), bases: s.exists ? s.get('bases') : [], sf: G.sf }, titles: G.titles, now });
}

/* is the part on in the region (the switches are read, cached 30 seconds, only outside the Forbidden Reach) */
const onHere = async (db, reg, parts) => caOn(reg, POWER_PART, parts || null) || (!parts && caOn(reg, POWER_PART, await caParts(db)));

/* ── the title, kept up ── */

/* a summary written again with the title the index gives, when it is another. A nation with no summary yet (no base) is a
   Militia to every page, so one is written for it only when it is more than that. x: its side (sidesRead), with its
   index. → its title */
function titleKeep(tx, db, x, { reg, parts, vals, now }) {
  const was = x.pub.exists ? x.pub.get('title') || '' : '', t = x.power === null ? was : titleOf(x.power, vals[TITLE_CFG]);
  if (t !== was && (x.pub.exists || t !== CA_TITLES[0].k)) publicSet(tx, db, x.uid, { reg, parts, src: { ...publicKeep(x.pub), title: t || undefined, bases: x.pub.exists ? x.pub.get('bases') : [] }, titles: vals[TITLE_CFG], now });
  return t;
}
/* the titles of nations whose armies changed, each in its own transaction: after a resolver run (functions/ca-resolver.js).
   A title that cannot be written now is written the next time: it never stops what called it. → the titles by nation */
export async function powerTitles(db, uids, { reg, parts, vals, now = Date.now() }) {
  forcesGate(reg, parts);
  const out = {}, V = vals || (await caCfgLoad()).vals;
  for (const uid of uids) {
    try {
      const t = await db.runTransaction(async tx => {
        const S = isNpc(uid) ? await npcSide(tx, db, uid, { reg, now }) : await sidesRead(tx, db, [uid], { reg, now }), x = S.get(uid);
        if (!x) return null;
        await sidesPower(tx, db, S, V);
        return titleKeep(tx, db, x, { reg, parts, vals: V, now });
      });
      if (t !== null) out[uid] = t;
    } catch (e) { console.warn('ca-power title', uid, String(e && e.message).slice(0, 200)); }
  }
  return out;
}

/* what caPower answers, in its transaction (above): foe the other nation, or undefined */
export async function powerAnswer(tx, db, { uid, foe, reg, parts, vals, now = Date.now() }) {
  forcesGate(reg, parts);
  const S = await sidesRead(tx, db, foe ? [uid, foe] : [uid], { reg, now }), a = S.get(uid), b = foe ? S.get(foe) : null;
  if (!a) throw new HttpsError('failed-precondition', 'Found your nation first.', { code: 'ca_pow_nation' });
  if (foe && !b) throw new HttpsError('failed-precondition', 'That nation is not in your region.', { code: 'ca_pow_gone' });
  /* each side's attackers now, the other one left out (#849) */
  const list = async (d, not) => { const L = b ? await attackersOf(tx, db, { d, not, reg, now }) : []; return L.length ? [...(await sidesRead(tx, db, L, { reg, now })).values()].filter(Boolean) : []; };
  const [onB, onA] = b ? await Promise.all([list(foe, uid), list(uid, foe)]) : [[], []];
  await sidesPower(tx, db, new Map([...S.values(), ...onB, ...onA].filter(Boolean).map(x => [x.uid, x])), vals);
  for (const x of [...onB, ...onA]) if (x.uid === uid || x.uid === foe) x.power = S.get(x.uid).power;
  const C = protectCfg(vals), small = b ? gapWhy(a, b, C) : '', out = b ? protectAll(a, b, onB, C, now) : '', into = b ? protectAll(b, a, onA, C, now) : '';
  /* the smaller one of the two beside a bigger ally (#850): read before the title is written */
  const [besB, besA] = [GAPS.includes(out) ? await besideAlly(tx, db, { a, b, reg, now, vals }) : null, GAPS.includes(into) ? await besideAlly(tx, db, { a: b, b: a, reg, now, vals }) : null];
  const title = titleKeep(tx, db, a, { reg, parts, vals, now });
  return { ok: true, power: a.power, title, sf: a.sf > now ? a.sf : 0,
    ...(b ? { vs: { out: leaveHolds(a, b, now) || besB || verdict(out, a, b, PROTECT_WHY, b.nm, vals), in: leaveHolds(a, b, now, true) || besA || verdict(into, b, a, PROTECT_THEM, b.nm, vals), spy: verdict(small, a, b, SPY_SMALL, b.nm, vals) } } : {}) };
}
/* civic({op: 'caPower', d?}) (above). auth is the caller's (a test account's region is the Reach) */
export async function caPowerOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const foe = d && d.d;
  if (foe !== undefined && (!uidOk(foe) || foe === uid || foe.startsWith('npc-'))) throw new HttpsError('invalid-argument', 'That is not a player’s nation.', { code: 'ca_pow_bad' });
  const reg = await caRegionOf(db, auth);
  if (!reg) throw new HttpsError('failed-precondition', 'Found your nation first.', { code: 'ca_pow_nation' });
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const { vals } = await caCfgLoad();
  return db.runTransaction(tx => powerAnswer(tx, db, { uid, foe, reg, parts, vals, now }));
}
