/* A base siege ends (#832; docs/ca-sieges.md; the rules: functions/ca-siege-core.js; how it began and what lifts it before:
   functions/ca-siege-hold.js). The handler of the resolver's due events of kind siege (functions/ca-resolver.js RES_KINDS): u the
   besieger, x the base, d {c: its hex, o: its nation}. When the siege's hours are up:

     - nobody besieges it any more, or the war is over: the siege is lifted, and in a peace its divisions go home;
     - else the final storm. Of the besieger's divisions on the hex the one with the best chance storms, at no readiness point. It
       meets the last stand: the divisions of the base that are at home, dug in and behind the base's own defence (siege.fort),
       rested or not, or the Home Guard where that is stronger. For a nation in Unrest or worse only the Home Guard stands
       (#851, functions/ca-quit-core.js). It is a battle as any other (functions/ca-fight.js fightOut):
       losses, wounded, experience, merit, the casus belli and the war's score (functions/ca-march-due.js fightKeep);
     - the last stand holds: the siege is over, and every besieger on the hex goes home;
     - the storm wins: the base falls (baseFall). The land of its hex passes to the besieger where any hex won would
       (functions/ca-fight.js landStays: not in a raid, nor past the hexes a border war may take).
   In a ceasefire of the two the siege stands still (#845): functions/ca-halt-due.js moves its end, and this event with it.

   When a base falls (idea 471): its divisions, away or survivors of the last stand, go to the nearest base of their nation with
   room, or to the capital with no base; the battalions in its reserve fall with it, sealed as losses; its open orders and refits
   are called off and give back what they do; an upgrade or a building under way is lost; and it leaves a ruin
   (functions/ca-siege.js raises it again).

   Not here yet, and where it belongs: the support of allies on the hex (#930) in `cands` and `tries`; heavy artillery that shortens
   a siege (#874) in siegeBegin's mult.

   What a nation can lose in a day (#849, functions/ca-cap-core.js) holds here too: the last stand's losses and the reserve that falls
   count, and what is over reaches the nearest base battered; a base falls, but its hex stays its owner's while that nation has
   lost all the land a day may cost it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { regionMs } from './forbidden.js';
import { refereeKey, sealConquest } from './referee-key.js';
import { armyNow } from './ca-strength.js';
import { basePays, publicBase } from './ca-base-levels.js';
import { bldArmy, bldSubject } from './ca-bld-core.js';
import { casusLoad } from './ca-casus-due.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { divLimits } from './ca-divisions.js';
import { BASE_COL, DUG_READ_MAX, FIGHT_LATER, dice, fightCfg, fightOut, gridOf, groundAt, guardUnits, holdRef, landStays } from './ca-fight.js';
import { TITLE_CFG, forceRef, forcesRef, forcesSet, publicSet } from './ca-forces.js';
import { ledgerCounts, ledgerSeal } from './ca-ledger.js';
import { marchDist, marchHolds, marchSupply } from './ca-march-core.js';
import { MARCH_COL, NATION_FIELDS, armyKey, fightKeep, foeSaved, forcesFor, forcesNow, holdKey, keyOf, landGoes, landHeld, owed, savedOf, turnHome } from './ca-march-due.js';
import { ordersFall, ordersLoad } from './ca-order.js';
import { rfOff } from './ca-refit-core.js';
import { drBroken, drOn } from './ca-drill-core.js';
import { unitsLeft, unitsTold } from './ca-cap-core.js';
import { capHave, capLoad, capNow, capSet, capWin, weakOf } from './ca-cap.js';
import { alertBonus } from './ca-plan-core.js';
import { baseGone, nearFirst, ruinAdd, siegeFort, siegeRest } from './ca-siege-core.js';
import { basesNow, siegeBases, siegeClear, siegeLift, siegeSay, siegeWait } from './ca-siege-hold.js';
import { peaceLay } from './ca-war-core.js';
import { quitAt } from './ca-quit-core.js';
import { quitLoad } from './ca-quit.js';
import { ceaseOn } from './ca-cease-core.js';
import { armyNumber, npcRec } from './ca-npc-core.js';
import { warLoad, warNow, warOverNow } from './ca-war-due.js';
import { num, warOf } from './war-rules.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const uidOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(x);
const refuse = () => new HttpsError('failed-precondition', 'That siege is over.', { code: 'ca_sg_none' });
/* the most entries one seal of the ledger takes (functions/ca-ledger.js) */
const SEAL = 100;
/* a nation's bases in this region as the run has them now */
const basesOf = (ctx, o) => [...basesNow(ctx, o).bases].map(([id, x]) => ({ ...x, id })).filter(x => x.reg === ctx.reg);

/* base `id` of nation o falls to nation u at time `at`; r: the battle that took it. Its reads: load, below. away: the marches
   its divisions are away on. → {d: how many divisions had to move, cap: how many of them have no base now, fell: how many
   units of the reserve went with it, sv: how many of it were saved, od: orders called off, rf: refits called off} */
export function baseFall(tx, ctx, { u, o, id, at, r, away }) {
  const { db, reg, parts, now } = ctx, S = basesNow(ctx, o), b = S.bases.get(id), vals = ctx.state.get('cfg').vals, all = basesOf(ctx, o);
  const army = ctx.state.get(armyKey(o)) || {}, lim = divLimits(vals, all), L0 = divFit(layoutOf(ledgerCounts(S.L.head), army, all), lim), grid = gridOf(reg);
  /* the refits under way there: what was paid for the units still there comes back, as when their player calls them off */
  const at0 = [...Object.keys(L0.divs).filter(d => L0.divs[d].b === id).map(d => ({ d })), ...(L0.rs[id] || []).map((_, i) => ({ b: id, i }))];
  const refits = at0.flatMap(x => rfOff(vals, L0, x, now).list), rfo = [];
  for (const x of refits) {
    if (x.r.due) ctx.drop(tx, db, x.r.due);
    delete x.sl.rf;
    if (Object.keys(x.p).length) rfo.push({ id: x.r.id, r: x.p, t: now });
  }
  /* its divisions' drills are broken off, with nothing learned (#805) */
  for (const [x, d] of Object.entries(L0.divs)) if (d.b === id && drOn(d)) { ctx.drop(tx, db, d.dl.due); L0.divs[x] = drBroken(d); }
  const day = capNow(ctx, o), win = capWin(reg);
  const G = baseGone(L0, { left: unitsLeft(day, vals, { have: capHave(S.L.head), t: at, win }), b: id, near: nearFirst(all.filter(x => x.id !== id), b.c, grid ? grid.cols : 0), lim, at, rest: regionMs(reg, Math.round(siegeRest(vals) * 3600000)) });
  const fell = G.fell.reduce((t, x) => t + x.c, 0), orders = ordersFall(tx, ctx, o, id);
  if (fell) capSet(tx, ctx, o, unitsTold(day, { c: fell, t: at, win }));
  /* the army record, one revision up: the new layout, the refits' refunds, the ruin, and no morale of a base that is gone */
  const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv, bm, ...keep } = army, bm2 = plain(bm) ? Object.fromEntries(Object.entries(bm).filter(([x]) => x !== id)) : null;
  const data = { ...keep, ...layoutRecord(G.L), ...(bm2 ? { bm: bm2 } : {}), ...(rfo.length ? { rfo: [...(Array.isArray(army.rfo) ? army.rfo : []), ...rfo] } : {}),
    ru: ruinAdd(army.ru, id, b, { at, by: u, pays: basePays(b) }), rv: (Number.isInteger(rv) ? rv : 0) + 1 };
  forcesSet(tx, db, o, { reg, parts, data, now });
  ctx.state.set(armyKey(o), { ...data, v: 1, t: now, reg });
  /* a division away comes home to its new base, in the time its way takes */
  for (const mv of G.moved) {
    const m = away.map(x => ({ ...(ctx.state.get(keyOf(o, x.id)) || x), id: x.id })).find(x => x.id === L0.divs[mv.d].mr && x.div === mv.d);
    if (!m) continue;
    tx.update(forceRef(db, o, MARCH_COL, m.id), { b: mv.b, t: now });
    ctx.state.set(keyOf(o, m.id), { ...m, b: mv.b });
  }
  /* the ledger: the reserve's units lost, the orders off, the base and its buildings gone */
  const entries = [...G.fell.map(x => ({ k: 'lose', ...x, r })), ...orders.entries, ...Object.keys(plain(b.bb) ? b.bb : {}).map(k => ({ k: 'bld', x: bldSubject(id, k), v: 0 })), { k: 'base', x: id, v: 0 }];
  for (let i = 0; i < entries.length; i += SEAL) ledgerSeal(tx, S.L, { reg, parts, o: 'siege', entries: entries.slice(i, i + SEAL), now });
  tx.delete(forceRef(db, o, BASE_COL, id));
  S.bases.delete(id);
  publicSet(tx, db, o, { reg, parts, src: { ...S.kept, bases: [...S.bases].map(([x, y]) => publicBase(x, y)) }, titles: vals[TITLE_CFG], now });
  return { d: G.moved.length, cap: G.moved.filter(x => !x.b).length, fell, ...(G.saved ? { sv: G.saved } : {}), od: orders.n, rf: refits.length };
}

export const SIEGE_DUE = Object.freeze({
  n: 'a siege ends',
  async load(tx, ev, ctx) {
    const { db, reg } = ctx, u = ev.u, c = ev.d && ev.d.c, o = ev.d && ev.d.o;
    if (!uidOk(u) || !uidOk(o) || !idOk(ev.x) || !Number.isInteger(c)) throw refuse();
    const hs = await tx.get(holdRef(db, reg, c)), hold = hs.exists ? hs.data() : null;
    await siegeBases(tx, ctx, o, ev.x);
    const S = basesNow(ctx, o), b = S.bases.get(ev.x) || null, L = { hold, mine: [], away: [], own: [], war: false };
    if (!hold || hold.u !== u) return L;
    /* the besiegers first: a base that went with its nation still sends them home (run) */
    const list = async x => (await tx.get(forcesRef(db, x).collection(MARCH_COL).where('to', '==', c).limit(DUG_READ_MAX))).docs.map(s => ({ ...s.data(), id: s.id }));
    L.mine = await list(u);
    if (!b) return L;
    const [[a, d], W] = [await tx.getAll(db.doc('nations/' + u), db.doc('nations/' + o), { fieldMask: [...NATION_FIELDS, 'army', 'ts'] }), await warLoad(tx, ctx, u, o)];
    const rec = a.exists && a.get('reg') === reg ? savedOf(a) : null;
    if (rec && b.scn === true) {
      /* the scenario besieges a computer nation with no war (functions/ca-siege.js): it is over by a peace since it began */
      Object.assign(L, { war: !(Math.max(num(rec.peace?.[o]), num(rec.surr?.[o])) > num(plain(hold.sg) ? hold.sg.t : 0)), saved: rec, them: npcRec(o, reg, rec, u) });
    } else if (rec) {
      const { mine, them } = peaceLay(W, u, rec, o, foeSaved(d, o, reg, rec, u), ctx.now), w = them ? warOf(mine, u, them, o, ctx.now) : null;
      Object.assign(L, { war: !!w && !w.surr, saved: mine, them });
    }
    await forcesFor(tx, ctx, [u, o]);
    await capLoad(tx, ctx, [u, o]);
    await casusLoad(tx, ctx, u, o);
    await ordersLoad(tx, ctx, o);
    /* the marches the nation's divisions are away on: one that another base's fall in this run sends to this one is among them */
    const D = plain((ctx.state.get(armyKey(o)) || {}).div) ? ctx.state.get(armyKey(o)).div : {}, mr = [...new Set(Object.values(D).filter(x => plain(x) && idOk(x.mr)).map(x => x.mr))];
    if (mr.length) L.away = (await tx.getAll(...mr.map(x => forceRef(db, o, MARCH_COL, x)))).filter(s => s.exists).map(s => ({ ...s.data(), id: s.id }));
    const [own, key] = await Promise.all([tx.get(forcesRef(db, u).collection(BASE_COL)), ctx.key || refereeKey(db)]);
    return Object.assign(L, { own: own.docs.map(s => ({ ...s.data(), id: s.id })).filter(x => x.reg === reg), key, na: armyNumber(o, d, ctx.now), quit: await quitLoad(tx, ctx, o, d),
      mt: plain(L.saved && L.saved.policies) && L.saved.policies.mountainTroops === true });
  },
  run(tx, ev, L, ctx) {
    const { db, reg } = ctx, { c, o } = ev.d, at = ev.at, k = holdKey(c), H = ctx.state.has(k) ? ctx.state.get(k) : L.hold, b = basesNow(ctx, o).bases.get(ev.x) || null;
    if (!H || !plain(H.sg) || H.sg.due !== ev.id) {
      /* the hold went with the besieger's nation: the base is free */
      if (!(b && plain(b.sg) && b.sg.due === ev.id)) throw refuse();
      siegeClear(tx, ctx, o, ev.x, at);
      return { c, over: 'left' };
    }
    const u = H.u, put = h => { if (h) tx.set(holdRef(db, reg, c), h); else tx.delete(holdRef(db, reg, c)); ctx.state.set(k, h); };
    const tell = (x, up) => { tx.update(forceRef(db, u, MARCH_COL, x.id), { ...up, t: ctx.now }); ctx.state.set(keyOf(u, x.id), { ...(ctx.state.get(keyOf(u, x.id)) || x), ...up }); };
    const there = L.mine.map(x => ({ ...(ctx.state.get(keyOf(u, x.id)) || x), id: x.id })).filter(x => x.reg === reg && marchHolds(x, c));
    if (!there.length) { siegeLift(tx, ctx, H, { how: 'left', at }); put({ ...H, sg: null }); return { c, over: 'left' }; }
    if (!b || L.war !== true || warOverNow(ctx, u, o)) {
      const gone = turnHome(tx, ctx, u, there, c, at, siegeLift(tx, ctx, H, { how: 'peace', at }));
      put(null);
      return { c, over: 'peace', gone };
    }
    /* no storm in a ceasefire, should its due event not have been moved */
    const cf = ceaseOn(warNow(ctx, u, o), at);
    if (cf) { put({ ...H, sg: siegeWait(tx, ctx, H, cf.x) }); return { c, still: true }; }
    const conf = ctx.state.get('cfg'), C = fightCfg(conf.vals);
    /* a battle's numbers are not all set yet: the storm waits an hour, as an attack does */
    if (C.missing.length) { put({ ...H, sg: siegeWait(tx, ctx, H, ctx.now + FIGHT_LATER) }); return { c, off: true, miss: C.missing.slice(0, 5) }; }
    const FA = forcesNow(ctx, u), FD = forcesNow(ctx, o), weak = weakOf(conf.vals, at), A = armyNow(FA, C.str, weak), D = armyNow(FD, C.str, weak);
    const units = (X, id) => (X && plain(X.divs) && plain(X.divs[id]) && Array.isArray(X.divs[id].units) ? X.divs[id].units : []), strong = us => us.some(x => x.count > 0);
    /* the last stand: whoever is in the base, dug in; nobody of a nation in Unrest or worse */
    const rec = FD.army && plain(FD.army.div) ? FD.army.div : {}, cands = (quitAt(L.quit).guard ? [] : Object.keys(rec)).sort().filter(x => plain(rec[x]) && rec[x].b === ev.x && !rec[x].mr && strong(units(D, x))).map(x => ({ div: x, dug: true, out: false, hold: false }));
    /* the storm: whichever of the besieger's divisions there has the best chance. The scenario's base (functions/ca-siege.js
       siegeOfNpc) falls for sure, and its land stays */
    const sure = b.scn === true;
    const where = groundAt(reg, c), grid = gridOf(reg), cols = grid ? grid.cols : 0, roll = sure ? 0 : ctx.dice ? ctx.dice() : dice(), def = Object.fromEntries(cands.map(x => [x.div, owed(FD.army, x.div)]));
    const guard = sure ? [] : guardUnits(L.na, C.guard, C.str), fort = siegeFort(C.vals, b.lv), al = sure ? 0 : alertBonus(FD.army, c, at, cols, { marchDist }), homes = ctx.state.has('bases:' + u) ? basesOf(ctx, u) : L.own;
    const tries = there.filter(x => strong(units(A, x.div))).map(x => {
      const R = FA.army && plain(FA.army.div) ? FA.army.div[x.div] : null, hb = homes.find(y => R && y.id === R.b) || null;
      const out = !marchSupply(hb ? hb.c : null, c, units(A, x.div), cols, C.march).ok;
      return { x, hb, out, r: fightOut({ A, D, div: x.div, cands, out, guard, where, sea: false, mountainTroops: L.mt, C, fort, alert: al, staff: { att: bldArmy(C.vals, homes), def: bldArmy(C.vals, basesOf(ctx, o)) }, roll, carry: { att: owed(FA.army, x.div), def } }) };
    }).sort((p, q) => q.r.p - p.r.p || (p.x.id < q.x.id ? -1 : 1));
    /* nobody left there who can fight */
    if (!tries.length) { const gone = turnHome(tx, ctx, u, there, c, at, siegeLift(tx, ctx, H, { how: 'held', at })); put(null); return { c, over: 'held', gone }; }
    const { x, hb, out, r } = tries[0], ls = !r.win ? '' : sure ? 'field' : landStays({ mine: L.saved, them: L.them, uid: u, foe: o, to: c, cols, now: ctx.now }) || (landHeld(ctx, C.vals, { u, o, c, at }) ? 'full' : '');
    const { id, cost } = fightKeep(tx, ctx, { u, foe: o, div: x.div, x: x.id, to: c, at, r, C, conf, FA, FD, hb, bases: basesOf(ctx, o), mt: L.mt, sea: false, out, al, nd: cands.length, where, ls, mine: L.saved, them: L.them, bs: b.nm || '', more: { fs: ev.x } });
    const say = { bt: id, p: r.p, w: r.win, ...cost };
    if (!r.win) {
      const gone = turnHome(tx, ctx, u, there, c, at, siegeLift(tx, ctx, H, { how: 'held', at }));
      tell(x, say);
      put(null);
      return { c, over: 'held', bt: id, p: r.p, gone };
    }
    const fall = baseFall(tx, ctx, { u, o, id: ev.x, at, r: id, away: L.away }), over = { sg: null, se: { nm: H.sg.nm, t: at, how: 'fell' }, cs: false };
    siegeSay(tx, ctx, H, 'fell', at);
    for (const y of there) tell(y, y.id === x.id ? { ...over, ...say, ...(ls ? { ls } : { ls: null, cw: at, cq: sealConquest(L.key, { uid: u, c, t: at, d: o }) }) } : over);
    put({ reg, c, u, d: o, m: x.id, t: at, ps: !ls, sg: null });
    if (!ls) { landGoes(tx, ctx, { from: o, to: u, c, at }); ctx.add(tx, { k: 'ground', at: ctx.now, dep: at, d: { w: { [c]: u } } }); }
    return { c, over: 'fell', bt: id, p: r.p, land: ls || 'passed', ...fall };
  },
});
