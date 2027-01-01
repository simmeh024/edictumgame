/* The go-live pause (#846; docs/ca-pause.md): the last step of Citadel Ares 1's go-live (functions/ca-golive.js STEPS.ca1), just
   before its switch. Muster Day has given every nation its units by then, and nobody has had a look at them yet.

   Every real region is paused for PAUSE_LIVE_HOURS (functions/ca-pause-core.js), by the one rule every pause follows. And the wars
   between players that are on at that moment count as declared. Each gets its document (functions/ca-war-core.js), so that it has a
   score and an end like any other; it demands no land, as nobody said what it is about. It is not one begun without a casus belli
   (#843): its attacker waits no hours of its own, is worn down no faster, and owes nobody an answer (nd is not on it, lg is). Its
   clocks run from the switch, which is from the end of the pause.

   Safe to run again: a war that has such a document from a run before gets a new one in its place, and so does the pause. Nothing
   here is read by anybody while the switch is off. The step does not write the switches' document itself: it hands the go-live what
   belongs on it (ca: {pz}), written together with the switch. */
import { musterRegions, MUSTER_PARTS } from './ca-muster-day.js';
import { caCfgLoad, caCfgPeek } from './ca-config.js';
import { casPair } from './ca-casus-core.js';
import { nationText } from './nationtext.js';
import { PAUSE_LIVE_HOURS, heldWar, pauseNew } from './ca-pause-core.js';
import { pauseId, pausePut } from './ca-pause.js';
import { dueAdd, dueDrop, resRef } from './ca-resolver.js';
import { WAR_CFG, warNew, warSpans, warSum } from './ca-war-core.js';
import { warDue, warRef, warSet } from './ca-war-due.js';
import { regionMs } from './forbidden.js';
import { warMine, warOf } from './war-rules.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const isNpc = id => id.startsWith('npc-');
const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const recordOf = s => { try { const n = JSON.parse(nationText(s) || 'null'); return plain(n) ? n : null; } catch { return null; } };
/* regions worked on at once */
const LANES = 6;

/* the wars between two players of a region that are on at now: [{a, an, d, dn}], who declared it first. list: [{uid, name, rec}] */
export function warsOn(list, now) {
  const by = new Map(list.map(n => [n.uid, n])), seen = new Set(), out = [];
  for (const n of list) for (const d of Object.keys(plain(n.rec.wars) ? n.rec.wars : {})) {
    const o = by.get(d);
    if (!o || d === n.uid || isNpc(d) || seen.has(casPair(n.uid, d))) continue;
    seen.add(casPair(n.uid, d));
    const w = warOf(n.rec, n.uid, o.rec, d, now);
    if (!w || w.surr) continue;
    const [a, b] = warMine(n.rec, n.uid, o.rec, d) ? [n, o] : [o, n];
    out.push({ a: a.uid, an: a.name, d: b.uid, dn: b.name });
  }
  return out;
}
async function regionWars(db, reg, now) {
  const q = await db.collection('nations').where('reg', '==', reg).select('reg', 'name', 'j', 'z').get();
  return warsOn(q.docs.map(s => ({ uid: s.id, name: text(s.get('name')), rec: recordOf(s) })).filter(n => n.rec).map(n => ({ ...n, name: n.name || text(n.rec.name) })), now);
}
/* the numbers a war needs that are not set yet */
const missing = vals => Object.values(WAR_CFG).filter(k => !(plain(vals) && Number.isFinite(vals[k])));
/* every region, a few at a time: f(reg) → what it gives, by region */
async function each(f) {
  const regs = musterRegions('world'), out = {};
  let i = 0;
  await Promise.all(Array.from({ length: LANES }, async () => { while (i < regs.length) { const reg = regs[i++]; out[reg] = await f(reg); } }));
  return out;
}

/* one war as it stands from the switch on, in the caller's transaction. W0: the document of the pair there is already, or null */
function warCounts(tx, db, { reg, x, W0, p, T, now }) {
  const c = { id: '', reg, p: casPair(x.a, x.d), u: x.a, un: x.an, d: x.d, dn: x.dn, m: [], r: '', at: now, a: now };
  const H = heldWar({ ...warNew(c, [], now, T), lg: true }, p, now), W = warSum(H.W);
  if (W0 && W0.due) dueDrop(tx, db, W0.due);
  warSet(tx, db, warDue({ ...W, due: '' }, W.x, now, e => dueAdd(tx, db, { reg, parts: MUSTER_PARTS, now, ...e }), () => {}), now);
}

const wars = n => `${n} war${n === 1 ? '' : 's'} between players`;
/* the step itself, with the config's numbers */
export async function pauseLiveRun(db, vals, now = Date.now()) {
  const no = missing(vals), pz = {};
  if (no.length) throw new Error(`these numbers are not set yet: ${no.join(', ')}`);
  const n = await each(async reg => {
    const list = await regionWars(db, reg, now), T = warSpans(vals, ms => regionMs(reg, ms)), p = pauseNew(pauseId(), PAUSE_LIVE_HOURS, now, 'live');
    for (const x of list) await db.runTransaction(async tx => { const s = await tx.get(warRef(db, x.a, x.d)); warCounts(tx, db, { reg, x, W0: s.exists ? s.data() : null, p, T, now }); });
    await db.runTransaction(async tx => { await tx.get(resRef(db, reg)); pausePut(tx, db, { reg, parts: MUSTER_PARTS, p, now }); });
    pz[reg] = p;
    return list.length;
  });
  const all = Object.values(n).reduce((t, x) => t + x, 0);
  return { lines: [`${wars(all)} count${all === 1 ? 's' : ''} as declared.`, `Every real region is paused until ${new Date(now + PAUSE_LIVE_HOURS * 3600000).toISOString().slice(0, 16).replace('T', ' ')} UTC.`], ca: { pz } };
}
export const PAUSE_STEP = Object.freeze({
  id: 'pause',
  label: `The wars that are on count as declared, and stand still for ${PAUSE_LIVE_HOURS} hours`,
  /* read only: caCfgPeek, as a dry run promises to write nothing */
  dry: async ctx => {
    const no = missing((await caCfgPeek()).vals), W = await each(reg => regionWars(ctx.db, reg, ctx.now)), on = Object.entries(W).filter(([, l]) => l.length), n = on.reduce((t, [, l]) => t + l.length, 0);
    return { ok: !no.length, lines: [
      `${wars(n)} would count as declared${on.length ? ': ' + on.map(([r, l]) => `${l.length} in ${r}`).join(', ') : ''}.`,
      `Every real region would be paused for ${PAUSE_LIVE_HOURS} hours from the switch.`,
      ...(no.length ? [`These numbers are not set yet: ${no.join(', ')}.`] : [])] };
  },
  run: async ctx => pauseLiveRun(ctx.db, (await caCfgLoad()).vals),
});
