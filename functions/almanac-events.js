/* ───────── The Almanac, round two, part 2: a region's events (15 December 2026; docs/almanac.md › Round two) ─────────
   The region's Delegate and cabinet (the Vice-Delegate, the Envoy and the Herald, as the Assembly has them now) post
   events for their region: words, a time, a note. Every nation of the region sees them in its Almanac under the region
   and may answer "I'll be there"; the count shows on the row. Kept in almRegion/{reg} {e:[{i, t, l?, at, by, nm, ed?,
   p:{uid: t}}], t}, which anyone reads and only this file writes (civic ops rgEvent, rgEventGo). An alliance's events
   are functions/alliances.js alEvent and alEventGo, in alliances/{aid}/priv/events.
   Part 3 (fdGreet): a nation greets another of its region on that nation's Founding Day, once a year, kept in
   almGreet/{uid} {y, g: [{u, nm, t}], t}, which only the nation greeted reads (almanac-core.js fdNear, fdGreetPut). */
import { refuse, nationJSON } from './eligibility.js';
import { almEvPut, almEvGo, fdNear, fdGreetPut } from './almanac-core.js';

const OPS = new Set(['rgEvent', 'rgEventGo', 'fdGreet']);
export const isAlmEvOp = op => OPS.has(op);
const nameOf = n => (n && typeof n.name === 'string' ? n.name : '').slice(0, 80);

/* officersOf(reg): the ids of the region's Delegate and cabinet now (functions/civic.js regionOfficers); eligibility as
   functions/eligibility.js has it (passed in, as council.js has it, so the checks run on a stand-in too); nationOf reads a
   saved nation (eligibility.js nationJSON unless a stand-in gives its own) */
export async function almEvents(db, who, d, { officersOf, eligibility, nationOf = nationJSON }) {
  if (d.op === 'rgEvent') return db.runTransaction(async tx => {
    const e = await eligibility(tx, who), reg = typeof e.n.reg === 'string' ? e.n.reg : '';
    if (!reg) refuse('alm_no_region', 'Your nation is in no region.');
    const ofc = await officersOf(reg);
    if (!ofc.includes(who.uid)) refuse('alm_not_officer', 'Only the region’s Delegate and cabinet post its events.');
    const ref = db.doc('almRegion/' + reg), s = await tx.get(ref), now = Date.now();
    const r = almEvPut(s.exists ? s.get('e') : [], d, who.uid, nameOf(e.n), now);
    if (r.err) refuse('alm_event', r.err);
    tx.set(ref, { e: r.e, t: now });
    return { ok: true, reg, i: r.i || '', e: r.e };
  });
  if (d.op === 'rgEventGo') return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), reg = typeof e.n.reg === 'string' ? e.n.reg : '';
    const ref = db.doc('almRegion/' + (reg || '-')), s = await tx.get(ref), now = Date.now();
    if (!reg || !s.exists) refuse('alm_event', 'That event is over or gone.');
    const r = almEvGo(s.get('e'), d.i, who.uid, d.on === true, now);
    if (r.err) refuse('alm_event', r.err);
    tx.set(ref, { e: r.e, t: now });
    return { ok: true, reg, n: r.n, e: r.e };
  });
  if (d.op === 'fdGreet') return db.runTransaction(async tx => {
    const to = typeof d.to === 'string' && /^[A-Za-z0-9_-]{6,128}$/.test(d.to) ? d.to : '';
    if (!to || to === who.uid) refuse('alm_greet', 'Choose a nation to greet.');
    const e = await eligibility(tx, who, { linked: false }), reg = typeof e.n.reg === 'string' ? e.n.reg : '';
    const t = await tx.get(db.doc('nations/' + to)), ref = db.doc('almGreet/' + to), s = await tx.get(ref), now = Date.now();
    const n = t.exists ? nationOf(t) : null, treg = n && typeof n.reg === 'string' ? n.reg : '';
    if (!n || !reg || treg !== reg) refuse('alm_greet', 'You can greet only a nation of your own region.');
    const F = fdNear(n.founded, now);
    if (!F) refuse('alm_greet', 'It is not their Founding Day.');
    const r = fdGreetPut(s.exists ? s.data() : null, F.yr, who.uid, typeof e.n.name === 'string' ? e.n.name : '', now);
    if (r.err) refuse('alm_greet', r.err);
    tx.set(ref, { y: r.y, g: r.g, t: now });
    return { ok: true, n: r.g.length };
  });
  refuse('alm_op', 'Unknown request.');
}
