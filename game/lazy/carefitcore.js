// GENERATED from functions/ca-refit-core.js by tools/ca-refit-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-refit-lazy.mjs
// The rules of a refit at a base of Operation Citadel Ares as a lazy page (docs/ca-refits.md): the very module the server
// runs.
(window.EdictumLazy||(window.EdictumLazy={})).carefitcore=function(G){
'use strict';
const {} = G;
/* Refits at the base, the rules (#821; docs/ca-refits.md; ideas 130, 131, 133 and 483 in the private design document). No
   import: the server's ops, the resolver and the battles (functions/ca-refit.js, functions/ca-strength.js) run this
   module, and the game runs the very same code as a lazy page, game/lazy/carefitcore.js, written from it by node
   tools/ca-refit-lazy.mjs (a test fails while the copy is not current). So the price and the time a page shows are the
   ones the server charges and keeps.

   - A refit brings a battalion's units up to the mark their model has now. It happens at a base alone: for a division at
     home, or a battalion of the base's reserve, where the model's factory stands (RF_FAC).
   - The price of a unit is refit.step (1%) of its tier's price (price.<office>.*, as an order's) for each mark it is
     behind, and refit.share of that price besides (0 as it ships). The whole battalion's is rounded so that many small
     refits cost as much as one big one, and none is free (rfPrice).
   - The time is a battalion's, whatever its size: refit.minutes, and refit.perMark for each mark its oldest unit is behind
     (nothing while the config has no value for it), never more than refit.most; on the region's own clock.
   - A factory has as many refit bays as production lines (bb.lines, by its level), and they are not the lines: a refit
     holds up no order and an order no refit. A bay refits one battalion at a time; the others wait for the first that
     comes free, in the order they were placed. When one is called off, or the factory gets another line, those waiting
     move up: none is ever later than it was (rfDeal).
   - A battalion in refit, or waiting for a bay, stays where it is: its division cannot march or disband, and no unit is
     moved out of it or into it. While it is in a bay it defends at refit.weak less (rfSlow).
   - It makes a battalion's battered units whole too (#849, functions/ca-cap-core.js: bt), those of the current mark as well.
     Each costs refit.step more, as one mark does.
   - A refit that is done raises the units that are still there: those a battle took meanwhile are gone, and what was paid
     for them with them. One called off before it is done gives back what was paid for the units still there (rfBack).

   A refit stands on its battalion (rf, in the army record caForces/{uid}: a battalion of functions/ca-div-core.js):
     {id, to, u, bt?, n, s, ms, p, at, cv, due}
       id   its payment's id and its place in it: cf… _0, _1…
       to   the mark its units go to: the model's when it was placed
       u    {[mark]: count}: the units paid for, by the mark they had; bt: the battered units paid for
       n    its bay at that factory, from 0; s when it starts there, ms how long it takes (real time): it ends at s + ms
       p    the price paid for this battalion; at: when it was placed; cv: the config's version
       due  the due event that ends it */

/* the factory whose bays refit a design office's models: the base building that builds them (functions/ca-bld-core.js) */
const RF_FAC = Object.freeze({ tanks: 'motor', arms: 'armoury' });
/* the config's keys */
const RF_CFG = Object.freeze({ share: 'refit.share', step: 'refit.step', base: 'refit.minutes', per: 'refit.perMark', most: 'refit.most', weak: 'refit.weak' });
/* the keys a refit cannot do without: the op refuses (ca_cfg_unset) while one has no value. refit.perMark may have none */
const RF_KEYS = Object.freeze([RF_CFG.share, RF_CFG.step, RF_CFG.base, RF_CFG.most, RF_CFG.weak]);
/* a payment's id (in the saved record, n.cfe), which the page makes, so a request sent twice pays once; and a refit's */
const RF_PAY = /^cf[A-Za-z0-9]{10}$/, RF_ID = /^cf[A-Za-z0-9]{10}_[0-9]{1,2}$/;
const rfPayOf = id => String(id).slice(0, 12);
/* from this many marks behind a unit is warned about (functions/ca-div-core.js MARKS_BEHIND, on a division's card) */
const RF_WARN = 5;
/* the payments an army record remembers, so one sent again is answered and not refused; and the refits called off whose
   price may wait to be taken in at once */
const RF_PAID = 40, RF_BACK = 60;
/* why a refit is refused, by its code. The server sends the line; the page says the same before it asks */
const RF_WHY = Object.freeze({
  ca_rf_bad: 'That is not a refit.',
  ca_rf_nation: 'Found your nation first.',
  ca_rf_stale: 'Your divisions changed meanwhile. Look again, and try once more.',
  ca_rf_div: 'No such division of yours.',
  ca_rf_slot: 'No such battalion of yours.',
  ca_rf_base: 'No such base of yours.',
  ca_rf_away: 'That division is away on a march: units are refitted at their base alone.',
  ca_rf_new: 'Those units have the current mark already.',
  ca_rf_busy: 'Those units are in refit already.',
  ca_rf_model: 'Units of that model cannot be refitted.',
  ca_rf_motor: 'That base has no Motor Pool: tanks are refitted in one.',
  ca_rf_armoury: 'That base has no Armoury: small arms are refitted in one.',
  ca_rf_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_rf_unset: 'Refits are not ready yet.',
  ca_rf_none: 'Nothing is in refit there.',
  ca_rf_back: 'What earlier refits gave back is still on its way to your stock. Try again in a moment.',
  ca_rf_due: 'That refit is not due.',
});

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const own = (o, k) => plain(o) && Object.prototype.hasOwnProperty.call(o, k);
const pos = x => Number.isInteger(x) && x > 0;
/* a division's or a base's id. Its own name: a lazy page's names are its file's alone */
const rfIdOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) && v !== '__proto__';

/* ── the price ── */
/* the units of a battalion older than mark `to`: {[mark]: count}, {} for none */
function rfOld(sl, to) {
  const out = {};
  for (const [mk, c] of Object.entries(plain(sl && sl.u) ? sl.u : {})) if (pos(Number(mk)) && Number(mk) < to && pos(c)) out[mk] = c;
  return out;
}
/* how many marks a battalion's oldest unit is behind `to`: 0 when none is */
const rfBehind = (sl, to) => Object.keys(rfOld(sl, to)).reduce((t, mk) => Math.max(t, to - Number(mk)), 0);
/* how many of a battalion's units are battered (#849) */
const rfBat = sl => (plain(sl) && pos(sl.bt) ? Math.min(sl.bt, Object.values(plain(sl.u) ? sl.u : {}).reduce((t, c) => t + (pos(c) ? c : 0), 0)) : 0);
/* the share of its price a unit pays to be refitted from `behind` marks behind: null while the config has none */
function rfShare(vals, behind) {
  const share = vals[RF_CFG.share], step = vals[RF_CFG.step];
  return fin(share) && fin(step) && share >= 0 && step >= 0 ? share + step * behind : null;
}
/* the price of a battalion's refit to mark `to`: u {[mark]: count} all its units, unit {material: a unit's price}
   (functions/ca-order-core.js ordUnit), bt how many of them are battered, each a mark's price more; null while the config has none. For each material: what the marks above Mk 1 of all
   its units are worth after the refit, rounded up, less what they are worth before it, rounded up. So the same battalion
   pays as much for many small refits as for one big one, with nothing to remember between them. Of its main material (the
   one a unit takes most of) a refit always takes at least 1: none is free, unless the portal has both numbers at 0 */
function rfPrice(vals, u, to, unit, bt = 0) {
  if (!plain(unit) || rfShare(vals, 0) === null) return null;
  const share = vals[RF_CFG.share], step = vals[RF_CFG.step], up = x => Math.ceil(x - 1e-6), out = {};
  /* whole numbers: the marks above Mk 1 of all its units together, before and after, and the units raised */
  let was = 0, then = 0, c = 0;
  for (const [k, n] of Object.entries(plain(u) ? u : {})) {
    const mk = Number(k);
    if (!pos(mk) || !pos(n)) continue;
    was += n * (mk - 1); then += n * (Math.max(mk, to) - 1);
    if (mk < to) c += n;
  }
  if ((!c && !bt) || share + step <= 0) return out;
  const main = Object.keys(unit).reduce((a, r) => (a && unit[a] >= unit[r] ? a : r), '');
  for (const [r, x] of Object.entries(unit)) {
    const p = Math.max(up((then + bt) * x * step + c * x * share) - up(was * x * step), r === main ? 1 : 0);
    if (p > 0) out[r] = p;
  }
  return out;
}
/* several prices together */
function rfSum(list) {
  const out = {};
  for (const p of list) for (const [r, x] of Object.entries(p || {})) out[r] = (out[r] || 0) + x;
  return out;
}

/* ── the time ── */
/* a battalion's refit in minutes of the region's time, its oldest unit `behind` marks behind; null while the config has
   none */
function rfMinutes(vals, behind) {
  const base = vals[RF_CFG.base], per = vals[RF_CFG.per], most = vals[RF_CFG.most];
  if (!fin(base) || !fin(most) || !(base > 0) || !(most > 0)) return null;
  return Math.min(most, base + (fin(per) && per > 0 ? per : 0) * behind);
}
const rfEnd = r => r.s + r.ms;
/* where a refit stands at time t: 'wait' for a bay, 'on' in one, or 'done' (the next run of the resolver brings it) */
const rfState = (r, t) => (t < r.s ? 'wait' : t < rfEnd(r) ? 'on' : 'done');
/* the factor a battalion fights at while it is in a bay at time t (refit.weak less): 1 when it is not */
const rfSlow = (vals, r, t) => (plain(r) && fin(r.s) && fin(r.ms) && rfState(r, t) === 'on' && fin(vals[RF_CFG.weak]) ? Math.max(0.01, 1 - vals[RF_CFG.weak]) : 1);

/* ── the bays of a factory ── */
/* every refit at base b in the bays of factory f, from the layout (functions/ca-div-core.js layoutOf), the first to start
   first: [{at: the battalion's place, sl, r}]. ws: the design office of a model */
function rfAt(L, b, f, ws) {
  const out = [], see = (sl, at) => { if (sl.rf && own(RF_FAC, ws(sl.m)) && RF_FAC[ws(sl.m)] === f) out.push({ at, sl, r: sl.rf }); };
  for (const [d, D] of Object.entries(L.divs)) if (D.b === b) D.s.forEach((sl, i) => see(sl, { d, i }));
  (own(L.rs, b) ? L.rs[b] : []).forEach((sl, i) => see(sl, { b, i }));
  return out.sort((x, y) => x.r.s - y.r.s || x.r.at - y.r.at || (x.r.id < y.r.id ? -1 : 1));
}
/* the refits of a factory (rfAt's refits, in order) dealt to its bays at time now: one in a bay stays there; those waiting
   take, in their order, the bay that is free first. → {free: when each bay is free again, moved: [[the refit, its bay, its
   start]] those that change}. None is ever later for it */
function rfDeal(list, bays, now) {
  const free = Array.from({ length: Math.max(1, bays, ...list.map(r => (r.s <= now ? r.n + 1 : 0))) }, () => now), moved = [];
  for (const r of list) if (r.s <= now) free[r.n] = Math.max(free[r.n], rfEnd(r));
  for (const r of list) if (r.s > now) {
    const n = rfFirst(free);
    if (n !== r.n || free[n] !== r.s) moved.push([r, n, free[n]]);
    free[n] += r.ms;
  }
  return { free, moved };
}
/* the bay that is free first */
function rfFirst(free) { let n = 0; for (let i = 1; i < free.length; i++) if (free[i] < free[n]) n = i; return n; }

/* ── a refit asked for ── */
/* X, what the rules read: {vals: the config's values, L: the layout, bases: {id: its document}, of(m): a model as the
   nation holds it ({ws: its office, to: its mark now, u: a unit's price} or null), lines(base, factory): the factory's
   production lines, ms: a span of the region's time in real milliseconds} */
/* why battalion sl, at base b, cannot be refitted: '' or a code of RF_WHY */
function slWhy(X, sl, b) {
  const M = X.of(sl.m), f = M && own(RF_FAC, M.ws) ? RF_FAC[M.ws] : '', B = own(X.bases, b) ? X.bases[b] : null;
  if (!f) return 'ca_rf_model';
  if (sl.rf) return 'ca_rf_busy';
  if (!pos(M.to) || (!rfBehind(sl, M.to) && !rfBat(sl))) return 'ca_rf_new';
  return own(B.bb, f) && plain(B.bb[f]) && pos(B.bb[f].lv) ? '' : 'ca_rf_' + f;
}
/* the battalions a request names: at is {d} a whole division, {d, i} one battalion of it, or {b, i} one of a base's
   reserve. → {b: their base, list: [{at, sl}]} or {why} */
function rfNamed(L, at) {
  if (own(at, 'd')) {
    const D = own(L.divs, at.d) ? L.divs[at.d] : null;
    if (!D) return { why: 'ca_rf_div' };
    if (at.i === undefined) return { b: D.b, away: !!D.mr, list: D.s.map((sl, i) => ({ at: { d: at.d, i }, sl })) };
    return D.s[at.i] ? { b: D.b, away: !!D.mr, list: [{ at: { d: at.d, i: at.i }, sl: D.s[at.i] }] } : { why: 'ca_rf_slot' };
  }
  const l = own(L.rs, at.b) ? L.rs[at.b] : [];
  return l[at.i] ? { b: at.b, away: false, list: [{ at: { b: at.b, i: at.i }, sl: l[at.i] }] } : { why: 'ca_rf_slot' };
}
/* the refit of what `at` names, as it would be placed now: every battalion of it that is behind or battered, and can be refitted
   there. The page shows it, the server keeps and charges it. → {why: '' or a code, b, list: [{at, m, f, to, u, c: its units,
   bt: those battered, behind, p, n, s, ms}], left: [{at, m, why}] the battalions behind it leaves out, p: the price of all, end: when the last
   is done} */
function rfPlan(X, at, now) {
  const N = rfNamed(X.L, at), none = why => ({ why, b: N.b || '', list: [], left: [], p: {}, end: 0 });
  if (N.why) return none(N.why);
  if (N.away) return none('ca_rf_away');
  if (!own(X.bases, N.b)) return none('ca_rf_base');
  const left = [], list = [], free = {};
  for (const x of N.list) {
    const why = slWhy(X, x.sl, N.b);
    if (why) { left.push({ at: x.at, m: x.sl.m, why }); continue; }
    const M = X.of(x.sl.m), f = RF_FAC[M.ws], u = rfOld(x.sl, M.to), behind = rfBehind(x.sl, M.to), bt = rfBat(x.sl), p = rfPrice(X.vals, x.sl.u, M.to, M.u, bt), min = rfMinutes(X.vals, behind), bays = X.lines(X.bases[N.b], f);
    if (!p || min === null || !pos(bays)) return none('ca_rf_unset');
    if (!free[f]) free[f] = rfDeal(rfAt(X.L, N.b, f, m => (X.of(m) || {}).ws).map(y => y.r), bays, now).free;
    const n = rfFirst(free[f]), ms = Math.max(1, Math.round(X.ms(min * 60000))), s = free[f][n];
    free[f][n] += ms;
    list.push({ at: x.at, m: x.sl.m, f, to: M.to, u, c: Object.values(u).reduce((a, k) => a + k, 0), ...(bt ? { bt } : {}), behind, p, n, s, ms });
  }
  /* nothing to do: a missing factory says more than a battalion that is new already or in refit */
  if (!list.length) return { ...none((left.find(x => /_(motor|armoury)$/.test(x.why)) || left.find(x => x.why === 'ca_rf_busy') || left[0] || { why: 'ca_rf_new' }).why), left };
  return { why: '', b: N.b, list, left: left.filter(x => x.why !== 'ca_rf_new'), p: rfSum(list.map(x => x.p)), end: Math.max(...list.map(rfEnd)) };
}
/* the refit a planned battalion gets: its payment, its place in it, the config's version */
const rfMade = (x, i, { pay, now, cv, due }) => ({ id: pay + '_' + i, to: x.to, u: { ...x.u }, ...(x.bt ? { bt: x.bt } : {}), n: x.n, s: x.s, ms: x.ms, p: { ...x.p }, at: now, cv: pos(cv) ? cv : 0, due });

/* ── calling off, and the end ── */
/* what a refit called off gives back: what was paid for the units that are still there, as at its end (rfDone). Those a
   battle took are gone, and what was paid for them too. Each mark weighs as it did in the price, and what is not a whole
   material is not given back; with no unit lost it is the whole price. → {p, lost: how many units are gone} */
function rfBack(vals, sl) {
  const r = sl.rf;
  let all = 0, still = 0, lost = 0;
  for (const [mk, c] of Object.entries(r.u)) {
    const k = Math.min(c, own(sl.u, mk) ? sl.u[mk] : 0), w = rfShare(vals, Math.max(0, r.to - Number(mk))) || 1;
    all += c * w; still += k * w; lost += c - k;
  }
  /* the battered units weigh a mark each */
  if (r.bt) { const k = Math.min(r.bt, rfBat(sl)), w = vals[RF_CFG.step] || 1; all += r.bt * w; still += k * w; lost = Math.max(lost, r.bt - k); }
  if (!lost) return { p: { ...r.p }, lost };
  const p = {};
  for (const [m, x] of Object.entries(r.p)) { const y = Math.floor(x * still / all + 1e-6); if (y > 0) p[m] = y; }
  return { p, lost };
}
/* the refits of what `at` names that can be called off at time now: those not done. → {why, b, list: [{at, sl, r, p: what
   comes back for it}], p: what comes back for all, lost: the units gone from them} */
function rfOff(vals, L, at, now) {
  const N = rfNamed(L, at);
  if (N.why) return { why: N.why, b: '', list: [], p: {}, lost: 0 };
  const list = N.list.filter(x => x.sl.rf && rfState(x.sl.rf, now) !== 'done').map(x => ({ ...x, r: x.sl.rf, ...rfBack(vals, x.sl) }));
  return { why: list.length ? '' : 'ca_rf_none', b: N.b, list, p: rfSum(list.map(x => x.p)), lost: list.reduce((t, x) => t + x.lost, 0) };
}
/* a battalion whose refit is done: {sl: it with the units that are still there at their new mark, those paid for battered no more, and no refit; c: how many;
   entries: what the army ledger seals (kind refit, one a mark, r the refit)} */
function rfDone(sl) {
  const { rf, bt: _b, ...rest } = sl, u = { ...sl.u }, entries = [], bt = Math.max(0, rfBat(sl) - (rf.bt || 0));
  let c = 0;
  for (const [mk, paid] of Object.entries(rf.u)) {
    const k = Math.min(paid, u[mk] || 0);
    if (!(k > 0) || Number(mk) === rf.to) continue;
    u[mk] -= k; if (!u[mk]) delete u[mk];
    u[rf.to] = (u[rf.to] || 0) + k; c += k;
    entries.push({ k: 'refit', m: sl.m, mk: Number(mk), to: rf.to, c: k, r: rf.id });
  }
  return { sl: { ...rest, u, ...(bt ? { bt } : {}) }, c, entries };
}

/* ── Keep current (a division's kc) ── */
/* the next battalion Keep current would refit now: of the divisions that keep current and are at home, the first battalion
   behind whose factory has a bay free at this moment and whose price the stock pays (pays(price)), or null. The game asks,
   because the price is paid from its stock */
function rfKeep(X, now, pays = () => true) {
  for (const d of Object.keys(X.L.divs).sort()) {
    const D = X.L.divs[d];
    if (D.kc !== true || D.mr) continue;
    for (let i = 0; i < D.s.length; i++) { const P = rfPlan(X, { d, i }, now); if (!P.why && P.list[0].s <= now && pays(P.p)) return { d, i }; }
  }
  return null;
}

/* ── the requests ── */
function placeOf(at) {
  if (!plain(at) || own(at, 'd') === own(at, 'b')) return null;
  const i = at.i, iOk = Number.isInteger(i) && i >= 0 && i < 40;
  if (own(at, 'd')) return rfIdOk(at.d) && (i === undefined || i === null || iOk) ? { d: at.d, ...(iOk ? { i } : {}) } : null;
  return rfIdOk(at.b) && iOk ? { b: at.b, i } : null;
}
const rvOk = rv => Number.isInteger(rv) && rv >= 0 && rv <= 1e12;
/* a refit: {id: its payment, rv: the army record's revision the page drew from, at: what it refits}, or null */
function rfInput(d) {
  const at = plain(d) ? placeOf(d.at) : null;
  return at && typeof d.id === 'string' && RF_PAY.test(d.id) && rvOk(d.rv) ? { id: d.id, rv: d.rv, at } : null;
}
/* one called off: {rv, at} */
function rfOffInput(d) { const at = plain(d) ? placeOf(d.at) : null; return at && rvOk(d.rv) ? { rv: d.rv, at } : null; }
/* Keep current on or off: {rv, d, on} */
const rfKeepInput = d => (plain(d) && rfIdOk(d.d) && rvOk(d.rv) && typeof d.on === 'boolean' ? { rv: d.rv, d: d.d, on: d.on } : null);
return Object.freeze({RF_FAC, RF_CFG, RF_KEYS, RF_PAY, rfPayOf, RF_WARN, RF_PAID, RF_WHY, rfOld, rfBehind, rfBat, rfShare, rfPrice, rfSum, rfMinutes, rfEnd, rfState, rfSlow, rfAt, rfDeal, rfFirst, rfNamed, rfPlan, rfMade, rfBack, rfOff, rfDone, rfKeep, rfInput, rfOffInput, rfKeepInput, RF_ID, RF_BACK});
};
