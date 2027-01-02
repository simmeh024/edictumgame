/* Marches in the resolver (#825, #827, #831; docs/ca-marches.md; ideas 435 and 470 in the private design document): the handlers
   of two kinds of due event (functions/ca-resolver.js RES_KINDS).
     arrive  a march arrives where it was going:
               - a move arrives (st 'in', ar: when);
               - an attack whose target is now the nation's becomes a move: arrived, its place in the conquest cap
                 released and its readiness point back;
               - an attack whose target passed to a nation it is not at war with (the war over, or the hex another's)
                 stops on the last hex it holds (st 'stop', sc), its place released and its point back; so does one for
                 land whose owner has lost all a day may cost it (#849; fu: until when);
               - any other attack fights its battle there and then (#828, functions/ca-fight.js), against the defender's
                 best division in range or dug in, or its Home Guard where that is stronger (#829): won, it holds the hex
                 (st 'in', w and hd true) and its land passes, sealed as a conquest (cq; it counts in the cap for 21
                 hours, cw) unless landStays says why not (ls); lost, it turns home the whole way (st 'back', w false),
                 its place in the cap released. Both sides' losses are sealed at once, the defender's while offline too,
                 their crews wounded or killed, their battalions wiser (#830, functions/ca-loss-core.js), and the battle
                 kept (caBattles/{id}). A battle whose numbers are not all
                 set yet is put off an hour;
               - a hex a division holds in the field (#831, functions/ca-fight.js HOLD_COL) is fought over with that
                 division's nation, whoever's land the map shows: an attack there meets it, and a move that finds an
                 enemy division on its hex stops on the last hex it holds. An attack that finds a division of its own
                 there joins it. When the hex is lost, every division that stood on it turns home;
               - an attack that wins the hex its enemy's base stands on besieges the base (#832, functions/ca-siege-hold.js):
                 the land waits for the siege's end (ls 'base', the march's sg), and so does its place in the cap. An attack
                 that drives a besieger off the hex ends the siege;
               - a march on its way home is home (st 'home'), and its division with it: the army record's mr cleared.
     ground  the ground changed on some hexes of the region (a post, a crater, a flood, a hex changing hands: their features
             add it, functions/ca-march.js groundAdd). Every march on its way through them has the time left worked out
             again (functions/ca-march-core.js marchAgain), and its arrival moved to the new time. A hex that changed
             hands (d.w) is seen from each march's own side: its own land or another's, and an attack's target's nation
             (fo) follows it. The warnings follow both (#856, functions/ca-warnings.js).
   Kept apart from functions/ca-march.js, which adds the events through the resolver (dueAdd), because the resolver imports
   these handlers: neither module may import the other while it is being read.

   The ground's event finds the marches it touches by their routes: an arrival's event carries its march's route (d.h),
   and one query asks for the region's events whose route holds any of the changed hexes (MARCH_INDEX,
   firestore.indexes.json). It reads at most MARCH_READ_MAX of them, then each one's march.

   In one run (functions/ca-resolver.js resolveRun), loads come before writes:
     - an arrival due in the same run is not timed again: it arrives as it was timed, in its turn;
     - an arrival worked out again lands no earlier than the run's own time, so the run never meets an event earlier than
       one it has handled;
     - what one handler changed, a later one sees (ctx.state, by march), so two changes in one run both count. */
import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { forceRef, forcesRef, forcesSet } from './ca-forces.js';
import { GROUND_MAX, groundChange, groundOwners, marchAgain, marchAt, marchClear, marchDist, marchHolds, marchHome, marchOwned, marchStopAt, marchSupply, MARCH_WHY } from './ca-march-core.js';
import { heldMarch, pauseAt, pauseClock } from './ca-pause-core.js';
import { armyNow, forcesLoad, lossesSeal } from './ca-strength.js';
import { batteredSlow, landFull, landOf, landPass, lossSplit, unitsLeft, unitsTold } from './ca-cap-core.js';
import { capHave, capLoad, capNow, capSet, capWin, weakOf } from './ca-cap.js';
import { ledgerShare } from './ca-ledger.js';
import { caCfgLoad } from './ca-config.js';
import { BASE_COL, BATTLE_COL, DEF_REST, DUG_READ_MAX, FIGHT_LATER, SEA_SLOW, defendersOf, dice, fightCfg, fightOut, gridOf, groundAt, guardUnits, holdRef, landStays, surprised, victory } from './ca-fight.js';
import { quitAt } from './ca-quit-core.js';
import { quitLoad } from './ca-quit.js';
import { divAfter, healMs, refillMs, tollOf } from './ca-loss-core.js';
import { deadAdd } from './ca-crew-core.js';
import { bldArmy, bldEffects } from './ca-bld-core.js';
import { rdFast, rdMax, rdNow, rdOf, rdStep } from './ca-ready-core.js';
import { rdModsOf } from './ca-ready-mods.js';
import { REPORT_DAYS, REPORT_KIND, reportOf } from './ca-report-core.js';
import { refereeKey, sealConquest } from './referee-key.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { casusFought, casusLoad } from './ca-casus-due.js';
import { warFight, warLoad, warNow, warOverNow } from './ca-war-due.js';
import { chanRun } from './ca-chan.js';
import { peaceLay } from './ca-war-core.js';
import { ceaseOn } from './ca-cease-core.js';
import { undeclHold } from './ca-undeclared-hold.js';
import { siegeFort } from './ca-siege-core.js';
import { moFelt } from './ca-upkeep-core.js';
import { alertBonus } from './ca-plan-core.js';
import { basesNow, siegeBases, siegeBegin, siegeLift, siegeTag } from './ca-siege-hold.js';
import { warnNow, warnOver, warnSet, warnShift } from './ca-warnings.js';
import { num, warOf } from './war-rules.js';
import { armyNumber, isNpc, npcRec } from './ca-npc-core.js';

/* the collection of a nation's marches under caForces/{uid} (functions/ca-forces.js FORCE_KINDS) */
export const MARCH_COL = 'mar';
/* the due events' collection: functions/ca-resolver.js CA_DUE (that module imports this one, test/ca-march.test.mjs) */
const DUE = 'caDue';
/* the arrivals one change of the ground reads at most */
export const MARCH_READ_MAX = 200;
/* the index the ground's question needs: the region's due events by the hexes of their routes */
export const MARCH_INDEX = Object.freeze({ collectionGroup: DUE, queryScope: 'COLLECTION', fields: Object.freeze([
  Object.freeze({ fieldPath: 'd.h', arrayConfig: 'CONTAINS' }), Object.freeze({ fieldPath: 'reg', order: 'ASCENDING' })]) });
export const MARCH_DUE_WHY = Object.freeze({ ...MARCH_WHY, ca_mar_gone: 'That march is not on its way any more.' });

const refuse = code => new HttpsError('failed-precondition', MARCH_DUE_WHY[code], { code });
export const keyOf = (u, x) => 'mar:' + u + '/' + x;
export const marchRefOf = (db, u, x) => forceRef(db, u, MARCH_COL, x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
/* the fields of nations/{uid} read for a nation's saved record: its region, and the record itself */
export const NATION_FIELDS = Object.freeze(['reg', 'j', 'z']);
/* a nation's saved record from its document ({} for none) */
export function savedOf(snap) {
  try { const t = snap && snap.exists ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return plain(n) ? n : {}; } catch { return {}; }
}
/* the saved record of nation id, as another nation (uid, its own record mine) meets it: a player's from its document (snap), a
   computer nation's from its founding papers (functions/ca-npc-core.js npcRec, #810); null for one that is not in the region */
export const foeSaved = (snap, id, reg, mine, uid) => (isNpc(id) ? npcRec(id, reg, mine, uid) : snap && snap.exists && snap.get('reg') === reg ? savedOf(snap) : null);
/* a nation's army record, read once in a run and kept for every event of it (ctx.state): whatever changes it in a run
   (a battle here, units built: functions/ca-order.js) reads and keeps it under this key */
export const armyKey = u => 'army:' + u;
export async function armyLoad(tx, ctx, u) {
  if (!ctx.state.has(armyKey(u))) { const s = await tx.get(forcesRef(ctx.db, u)); ctx.state.set(armyKey(u), s.exists ? s.data() : null); }
}
/* a change to one division of a nation's army record, written whole, its revision one up; nothing when it has no such
   division. more: a change to the record itself with it (the soldiers killed, kd: #830) */
function armyChange(tx, ctx, u, div, f, more = {}) {
  const A = ctx.state.get(armyKey(u)), D = A && plain(A.div) && plain(A.div[div]) ? A.div[div] : null;
  if (!D) return;
  const { v: _v, t: _t, reg: _r, rv: _rv, ...keep } = A, next = { ...keep, ...more, div: { ...A.div, [div]: f(D) }, rv: (Number.isInteger(A.rv) ? A.rv : 0) + 1 };
  forcesSet(tx, ctx.db, u, { reg: ctx.reg, parts: ctx.parts, data: next, now: ctx.now });
  ctx.state.set(armyKey(u), { ...next, v: 1, t: ctx.now, reg: ctx.reg });
}
/* a nation's ledger, army record and designs for a battle (functions/ca-strength.js forcesLoad), read once in a run and
   kept for every battle of it, so a second battle meets the first one's losses. Its ledger head is the one the whole run
   shares (functions/ca-ledger.js ledgerOfRun): a base raised or a batch of units built in the same run seals after a
   battle's losses, never over them */
export const forcesKey = u => 'forces:' + u;
export async function forcesFor(tx, ctx, uids) {
  const want = uids.filter(u => !ctx.state.has(forcesKey(u)));
  /* a battle changes both armies: their Military Power titles are worked out again after the run (#839) */
  if (ctx.pw) for (const u of uids) ctx.pw.add(u);
  if (want.length) for (const [u, F] of await forcesLoad(tx, ctx.db, want)) { ledgerShare(ctx, u, F); ctx.state.set(forcesKey(u), F); }
  for (const u of uids) await armyLoad(tx, ctx, u);
}
/* a loaded nation as it stands now in the run: its army record the latest one written */
export function forcesNow(ctx, u) {
  const F = ctx.state.get(forcesKey(u)), A = ctx.state.get(armyKey(u));
  if (A !== undefined) F.army = A;
  return F;
}
/* readiness points back to a division: kept from the time it counts from, so a full division stays full */
const giveBack = n => D => {
  const r = plain(D.rd) && Number.isInteger(D.rd.gr) ? D.rd : { gr: 1, p: 0, t: Number(D.at) || 0 };
  return { ...D, rd: { gr: r.gr, p: Math.min(40, (Number.isInteger(r.p) ? r.p : 0) + n), t: r.t } };
};
const homeFrom = x => D => { if (D.mr !== x) return D; const { mr: _, ...rest } = D; return rest; };

/* who holds a hex in the field (#831): the last to take it, as this run left it (ctx.state), else as it was loaded; and the
   marches with which that nation's divisions stand there now, the march x left out. → {H, there} */
export const holdKey = c => 'hold:' + c;
export function holdNow(ctx, L, to, x) {
  const H = ctx.state.has(holdKey(to)) ? ctx.state.get(holdKey(to)) : L.hold || null;
  if (!H) return { H: null, there: [] };
  const list = L.hold && L.hold.u === H.u ? L.there : [{ id: H.m }];
  return { H, there: list.map(y => ({ ...(ctx.state.get(keyOf(H.u, y.id)) || y), id: y.id })).filter(y => y.id !== x && y.reg === ctx.reg && marchHolds(y, to)) };
}
/* a march put off to the next run: what it meets changed in this one. What was seen of it goes with it (#856) */
function putOff(tx, ev, m, ctx, at, why) {
  const to = m.h[m.h.length - 1], W = warnNow(ctx, ev.u, ev.x, ev.d);
  warnSet(tx, ctx.db, { reg: ctx.reg, parts: ctx.parts, W, x: ev.x, c: to, end: at, f: ev.u, now: ctx.now });
  return { next: { due: ctx.add(tx, { k: 'arrive', at, dep: Number(m.at && m.at[0]) || ev.dep, u: ev.u, x: ev.x, ...(W.u ? { d: { wn: W } } : {}) }) }, out: { to, k: m.k, later: why } };
}
/* whom a march meets at its target (#831): who holds it in the field, that nation's marches there, and whom an attack would be
   fought with: that nation where a division of its holds the hex, or the land's. Read before a run's writes */
export async function aimOf(tx, ctx, ev, m) {
  const to = m.h[m.h.length - 1], hs = await tx.get(holdRef(ctx.db, ctx.reg, to)), hold = hs.exists && typeof hs.get('u') === 'string' ? hs.data() : null;
  const A = { hold, there: hold ? await marchesTo(tx, ctx, hold.u, to) : [], foe: '' };
  A.foe = hold && hold.u !== ev.u && holdNow(ctx, A, to, ev.x).there.length ? hold.u : m.k === 'at' && typeof m.fo === 'string' ? m.fo : '';
  return A;
}
/* the same as this run left it, for the march on its way (L.m, or as it is now). mine: a division of its own holds the target;
   own: an attack that is a move by now, its target its own land or held by its own */
export function aimNow(ctx, L, ev) {
  const m = ctx.state.get(keyOf(ev.u, ev.x)) || L.m, { H, there } = m.st === 'go' ? holdNow(ctx, L, m.h[m.h.length - 1], ev.x) : { H: null, there: [] };
  const mine = there.length > 0 && H.u === ev.u, foeThere = there.length > 0 && H.u !== ev.u;
  return { m, H, mine, foeThere, foe: foeThere ? H.u : m.fo, own: mine || (!foeThere && (m.fo === ev.u || m.ow === true)) };
}
const marchesTo = async (tx, ctx, u, to) => (await tx.get(forcesRef(ctx.db, u).collection(MARCH_COL).where('to', '==', to).limit(DUG_READ_MAX))).docs.map(x => ({ ...x.data(), id: x.id }));
/* are an attack's two nations at war, as its battle needs it? A war the server has ended is over, whatever the two records still
   say (#844); nor in a war it began without a casus belli, before its first attack may set out (#843); an enemy on its own land
   is always fought, as at the march's start. Nor in a ceasefire of the two at that moment (#845), which called the march back.
   → {a, b: the two documents, mine, them: the two records, war} */
export async function warAt(tx, ctx, ev, m, foe) {
  const [a, b] = await tx.getAll(ctx.db.doc('nations/' + ev.u), ctx.db.doc('nations/' + foe), { fieldMask: [...NATION_FIELDS, 'army', 'ts'] });
  const rec = savedOf(a), W = await warLoad(tx, ctx, ev.u, foe), { mine, them } = peaceLay(W, ev.u, rec, foe, foeSaved(b, foe, ctx.reg, rec, ev.u), ctx.now), w = them ? warOf(mine, ev.u, them, foe, ctx.now) : null;
  return { a, b, mine, them, war: !!w && !w.surr && !ceaseOn(W, ev.at) && (m.ow === true || !await undeclHold(tx, ctx.db, ev.u, foe, ctx.now, num(them.wars?.[ev.u]?.t))) };
}

/* the part of a unit a division still owes from its last battle (#830: losses are whole units) */
export const owed = (army, id) => (army && plain(army.div) && plain(army.div[id]) ? army.div[id].lc : undefined);
/* the readiness points division D has at time `at`, of how many: {p, m}, or null while the numbers are not set (base: its
   base; rec: its nation's saved record) */
function pointsAt(vals, reg, D, base, rec, at) {
  if (!plain(D)) return null;
  const cur = rdOf(D), mods = rdModsOf(rec, at), m = rdMax(vals, cur.gr, mods);
  return m === null ? null : { p: rdNow(cur, m, regionMs(reg, rdStep(vals, cur.gr, mods, rdFast(vals, base)) || 0), at).p, m };
}
/* a nation the game plays has nobody to tell */
const plays = u => !u.startsWith('npc-');
/* a battle's outcome, written down (#828 to #831): both sides' losses sealed, what it cost and taught the divisions that fought,
   the battle kept, and its casus belli and war told. An attack's at arrival, and the final storm of a siege (#832,
   functions/ca-siege-due.js). r: fightOut's; u, div, x: the attacker, its division and its march; ls: why the land stays the
   other's when won ('' when it passes); hb: the attacking division's base; bases: the defender's; mine, them: the two saved
   records; bs: the name of the defender's base on the hex, if any; al: what its alert added (#860); more: what else the battle's document says.
   Each player's nation gets its own report of it too (#834, functions/ca-report-core.js): what the pop-up shows it.
   → {id, cost: what the attacker's page says of it} */
export function fightKeep(tx, ctx, { u, foe, div, x, to, at, r, C, conf, FA, FD, hb, bases, mt, sea, out, su = 0, al = 0, nd, where, ls = '', mine = null, them = null, bs = '', more = {} }) {
  const who = r.who, dd = who && !who.hg ? who.div : '';
  const id = ctx.db.collection(BATTLE_COL).doc().id, seal = (n, Fx, lost) => {
    if (!lost.length) return [];
    const gone = lossesSeal(tx, Fx, { reg: ctx.reg, parts: ctx.parts, o: 'resolver', r: id, lost, now: ctx.now }).lost;
    ctx.state.set(armyKey(n), Fx.army);
    return gone;
  };
  /* the losses, sealed at once on both sides: the defender's whether it is online or not (the Home Guard loses none) */
  /* the defender loses no more of its units than a day may cost it: those beyond that are battered (#849) */
  const day = capNow(ctx, foe), win = capWin(ctx.reg), S = lossSplit(r.lost.def, dd ? unitsLeft(day, C.vals, { have: capHave(FD.L.head), t: at, win }) : 0);
  const ld = seal(foe, FD, S.gone), la = seal(u, FA, r.lost.att), lost = ld.reduce((t, x) => t + x.c, 0);
  if (lost) capSet(tx, ctx, foe, unitsTold(day, { c: lost, t: at, win }));
  /* what it cost and taught the divisions that fought (#830): their crews wounded or killed, fewer dead with a Field Hospital
     at the division's base; experience; and the part of a unit each still owes */
  const LC = C.loss, heal = regionMs(ctx.reg, healMs(LC)), refill = regionMs(ctx.reg, refillMs(LC)), AB = FD.army && plain(FD.army.div) && dd ? FD.army.div[dd] : null;
  const ta = tollOf(r.units.att, r.lost.att, { vals: C.vals, L: LC, save: bldEffects(C.vals, hb).save });
  const td = dd ? tollOf(r.units.def, S.gone, { vals: C.vals, L: LC, save: bldEffects(C.vals, bases.find(b => AB && b.id === AB.b)).save }) : { by: {}, c: 0, k: 0, w: 0 };
  for (const x of S.bat) if (td.by[x.i]) td.by[x.i].b = (td.by[x.i].b || 0) + x.c;
  const fought = (T, lc, gain) => D0 => divAfter(D0, T, { lc, gain, at, heal }), dead = (n, k) => (k ? { kd: deadAdd((ctx.state.get(armyKey(n)) || {}).kd, k, at, refill) } : {});
  /* a victory or a defeat is felt at the base of the division that fought it (#804). A computer nation's bases have no morale of
     their own to win back day by day, so they feel none */
  const felt = (n, d, won) => (plays(n) ? moFelt(C.vals, ctx.state.get(armyKey(n)), d, won) : {});
  /* each army record one revision up; the winner's commander banks the victory's merit; the defending division has fought
     its battle of this tick (df) */
  const after = (f, won, id) => D0 => (won ? victory(conf.vals, id)(f(D0)) : f(D0));
  armyChange(tx, ctx, u, div, after(fought(ta, r.lc.att, r.xp.att), r.win, div), { ...dead(u, ta.k), ...felt(u, div, r.win) });
  if (dd) armyChange(tx, ctx, foe, dd, D0 => ({ ...after(fought(td, r.lc.def, r.xp.def), !r.win, dd)(D0), df: at }), { ...dead(foe, td.k), ...felt(foe, dd, !r.win) });
  FA.army = ctx.state.get(armyKey(u)); FD.army = ctx.state.get(armyKey(foe));
  /* what the attacker's page says of it: units lost, soldiers killed and wounded, experience gained, and the surprise */
  const cost = { lu: ta.c, lk: ta.k, lw: ta.w, xg: r.xp.att, ...(su ? { su } : {}) };
  const brief = us => us.map(u => ({ m: u.m, mk: u.mk, c: u.count }));
  tx.create(ctx.db.collection(BATTLE_COL).doc(id), {
    reg: ctx.reg, t: at, at: ctx.now, by: ctx.by, c: to, a: u, d: foe, x, ad: div, dd, dug: !!(who && who.dug), hg: !!(who && who.hg),
    gp: r.gp, nd, p: r.p, roll: r.roll, win: r.win, sa: r.att, sd: r.def, g: where, sea: sea === true, mt: mt === true, cv: conf.v ?? null,
    ua: brief(r.units.att), ud: brief(r.units.def), lost: { a: la, d: ld }, men: { a: { k: ta.k, w: ta.w }, d: { k: td.k, w: td.w } }, xp: { a: r.xp.att, d: r.xp.def }, oa: out, od: !!(who && who.out), ...(su ? { su } : {}), ...(al ? { al } : {}), ...(S.n ? { bat: S.n } : {}), ...(r.win ? { ls } : {}), ...more,
  });
  /* what each side may know of it, in a document of its own */
  const divOf = (F, d) => (d && F.army && plain(F.army.div) && plain(F.army.div[d]) ? F.army.div[d] : null), DA = divOf(FA, div), DD = divOf(FD, dd), num1 = D => (D && Number.isInteger(D.n) ? D.n : 0);
  const B = { c: to, at, win: r.win, p: r.p, roll: r.roll, where, sea, ls, storm: !!more.fs, bs, terrain: r.terrain, tierBase: C.str.tierBase, slows: { sea: SEA_SLOW, out: 1 - C.cfg.supply, bat: (bt, n) => batteredSlow(C.vals, bt, n) },
    a: { div, n: num1(DA), g: !!(DA && DA.g === true), hg: false, dug: false, out, units: r.units.att, lost: la, k: ta.k, w: ta.w, xg: r.xp.att, rd: pointsAt(C.vals, ctx.reg, DA, hb, mine, at), S: r.sides.att, designs: FA.designs },
    d: { div: dd, n: num1(DD), g: !!(DD && DD.g === true), hg: !!(who && who.hg), dug: !!(who && who.dug), al: al > 0, out: !!(who && who.out), units: r.units.def, lost: ld, bat: S.bat, k: td.k, w: td.w, xg: r.xp.def, rd: pointsAt(C.vals, ctx.reg, DD, bases.find(b => DD && b.id === DD.b), them, at), S: r.sides.def, designs: FD.designs } };
  for (const [s, me, o] of [['a', u, foe], ['d', foe, u]])
    if (plays(me)) forcesSet(tx, ctx.db, me, { reg: ctx.reg, parts: ctx.parts, kind: REPORT_KIND, id, data: { ...reportOf(s, o, B), exp: Timestamp.fromMillis(at + REPORT_DAYS * 86400000) }, now: ctx.now });
  /* a line in their war channel, as each side may know the battle, and the hex when its land passes (#847) */
  const W = warNow(ctx, u, foe), fs = !!more.fs;
  chanRun(tx, ctx, W, 'battle', { [u]: { b: id, h: to, as: 'a', w: r.win, fs }, [foe]: { b: id, h: to, as: 'd', w: !r.win, fs } }, at);
  if (r.win && !ls) chanRun(tx, ctx, W, 'hex', { h: to, by: u }, at);
  /* the first battle of a casus belli between the two (functions/ca-casus-due.js, #840) */
  casusFought(tx, ctx, u, foe, id, at);
  /* and their war's score (functions/ca-war-due.js, #844): who won, and whether the land passed */
  warFight(tx, ctx, u, foe, { u: r.win ? u : foe, t: at, c: to, took: r.win && (!ls || ls === 'own') });
  return { id, cost };
}
/* every division of nation u on hex `to` turns home, the way it came. list: its marches; more: what else they say. → how many */
export function turnHome(tx, ctx, u, list, to, at, more = {}) {
  let n = 0;
  for (const x of list) {
    if (marchAt(x) !== to) continue;
    const home = marchHome(x, at);
    if (home === null) continue;
    /* in a pause of the region's wars it sets out once that is over (#846) */
    const P = pauseAt(ctx.pz, ctx.now), bk = P.pu ? P.t : at, hm = bk + home, due = ctx.add(tx, { k: 'arrive', at: hm, dep: at, u, x: x.id }), up = { st: 'back', bk, hm, due, hd: false, lh: at, ...(P.pu ? { pu: P.pu } : {}), ...more };
    tx.update(marchRefOf(ctx.db, u, x.id), { ...up, t: ctx.now });
    ctx.state.set(keyOf(u, x.id), { ...x, ...up });
    n++;
  }
  return n;
}
/* march m of nation u, on its way, is called back at `at`: a ceasefire, a peace or a war whose other nation is gone (why: 'cease',
   'peace', 'gone'; functions/ca-halt-due.js, #845, #851). It turns round where it is, and its readiness point and its place in the conquest cap come back whole. Whoever was warned
   of it is warned no more, and it is not looked at again (#856); d: what its arrival's due event says */
export function callBack(tx, ctx, u, m0, at, why, d) {
  /* in a pause of the region's wars it waits where it is, and turns round once that is over (#846) */
  const P = pauseAt(ctx.pz, ctx.now), m = (P.pu && heldMarch(m0, ctx.pz)) || m0, bk = P.pu ? P.t : pauseClock(m.pu, at);
  const pt = Number.isInteger(m.pt) && m.pt > 0 ? m.pt : 0, hm = bk + marchHome(m, bk), due = ctx.add(tx, { k: 'arrive', at: hm, dep: at, u, x: m.id });
  const up = { st: 'back', bk, hm, due, cs: false, hd: false, gv: pt, cb: why, ...(m !== m0 ? { at: m.at, end: m.end } : {}), ...(P.pu ? { pu: P.pu } : {}) };
  if (m.due) ctx.drop(tx, ctx.db, m.due);
  if (m.k === 'at') warnOver(tx, ctx.db, warnNow(ctx, u, m.id, d), m.id, ctx.drop, ctx.run);
  tx.update(marchRefOf(ctx.db, u, m.id), { ...up, t: ctx.now });
  ctx.state.set(keyOf(u, m.id), { ...m, ...up });
  if (pt) armyChange(tx, ctx, u, m.div, giveBack(pt));
}
/* the passage march m of nation u goes by is over at `at` (#927, functions/ca-ask-due.js; gr: the request, d: what its arrival's due
   event says). Not there yet, it turns round and comes home, as one called back. On that land, it clears it by the shortest way,
   and fights nothing: on to the first hex of its way it may stand on, or back to the last one behind it (sb: that hex on its way),
   where it stands until it is ordered on. Its readiness point and its place in the conquest cap come back whole. → {do, x: until
   when it is on that land} */
export function passClear(tx, ctx, u, m, at, gr, d) {
  const T = pauseClock(m.pu, at), C = marchClear(m, T, gr), r = (m.fr || []).find(r => r.gr === gr && m.at[r.i] <= T && T < m.at[r.j + 1]), x = r ? (C.do === 'back' ? 2 * T - m.at[r.i - 1] : m.at[r.j + 1]) : 0;
  if (C.do === 'go') return { do: 'go', x };
  if (C.do === 'home' || (C.do === 'back' && C.b === 0 && !(m.hb > 0))) { callBack(tx, ctx, u, m, at, 'pass', d); return { do: 'home', x }; }
  const pt = Number.isInteger(m.pt) && m.pt > 0 ? m.pt : 0, n = C.s + 1, on = C.do === 'on', hm = on ? m.at[C.s] : 2 * T - m.at[C.b];
  const due = ctx.add(tx, { k: 'arrive', at: hm, dep: at, u, x: m.id, ...(on ? { d: { h: m.h.slice(0, n) } } : {}) });
  const up = { due, cs: false, gv: pt, cb: 'pass', ...(on ? { h: m.h.slice(0, n), g: m.g.slice(0, n), at: m.at.slice(0, n), end: hm, to: m.h[C.s], k: 'mv', fo: '', pt: 0, ow: false, sea: m.g.slice(0, n).includes('s'), fr: m.fr.filter(q => q.j < C.s) } : { st: 'back', bk: T, hm, sb: C.b, hd: false }) };
  if (m.due) ctx.drop(tx, ctx.db, m.due);
  if (m.k === 'at') warnOver(tx, ctx.db, warnNow(ctx, u, m.id, d), m.id, ctx.drop, ctx.run);
  tx.update(marchRefOf(ctx.db, u, m.id), { ...up, t: ctx.now });
  ctx.state.set(keyOf(u, m.id), { ...m, ...up });
  if (pt) armyChange(tx, ctx, u, m.div, giveBack(pt));
  return { do: C.do, x };
}
/* hex c passes from one nation to another with a battle at `at`: counted against what the loser may lose in a day, unless the winner
   wins back what it had just lost (#849, functions/ca-cap-core.js) */
export function landGoes(tx, ctx, { from, to, c, at }) {
  const P = landPass(capNow(ctx, from), capNow(ctx, to), { c, t: at, u: to }, at);
  if (P.back) capSet(tx, ctx, to, P.to); else capSet(tx, ctx, from, P.from);
}
/* may hex c pass to u from o at all, with what the day took of o already? → 0, or until when it may not. What u lost itself in that
   time it may always win back */
export const landHeld = (ctx, vals, { u, o, c, at }) => (Object.prototype.hasOwnProperty.call(landOf(capNow(ctx, u), at), c) ? 0 : landFull(capNow(ctx, o), vals, at));
/* an attack that would take land its owner cannot lose any more now: until when (0: it may be fought). Only where a win would pass
   the land: not on a hex held in the field or besieged, nor in a raid */
function landShut(ctx, L, ev, m, foe, H) {
  const F = L.fight, to = m.h[m.h.length - 1], land = H && H.ps === true ? foe : m.ow === true ? ev.u : m.fo, grid = gridOf(ctx.reg);
  if (land !== foe || F.bases.some(b => b.c === to)) return 0;
  const until = landHeld(ctx, F.conf.vals, { u: ev.u, o: foe, c: to, at: ev.at });
  return until && !landStays({ mine: F.mine, them: F.them, uid: ev.u, foe, to, cols: grid ? grid.cols : 0, now: ctx.now }) ? until : 0;
}
/* a battle at arrival (#828; functions/ca-fight.js): fought, its losses sealed on both sides, kept, and the march told.
   foe: whom it is fought with, the nation whose division holds the hex or whose land it is; H: who held it in the field.
   → {next: the march's change, out: what the run reports} */
function fightAt(tx, ev, m, L, ctx, foe, H) {
  const to = m.h[m.h.length - 1], F = L.fight, C = fightCfg(F.conf.vals);
  /* its numbers are not all set yet: put off an hour, beyond the ground's reach (no route on the event) */
  if (C.missing.length) return putOff(tx, ev, m, ctx, ctx.now + FIGHT_LATER, C.missing);
  const FA = forcesNow(ctx, ev.u), FD = forcesNow(ctx, foe), weak = weakOf(F.conf.vals, ev.at), A = armyNow(FA, C.str, weak), D = armyNow(FD, C.str, weak);
  const moves = F.moves.map(x => ({ ...(ctx.state.get(keyOf(foe, x.id)) || x), id: x.id })).filter(x => x.reg === ctx.reg), where = groundAt(ctx.reg, to);
  /* who may defend (#829): its divisions in range or dug in, rested; and its Home Guard */
  const grid = gridOf(ctx.reg), cols = grid ? grid.cols : 0, able = defendersOf({ D, army: FD.army, bases: F.bases, to, cols, atk: { h: m.h, end: ev.at }, moves,
    at: ev.at, rest: regionMs(ctx.reg, DEF_REST), mcfg: C.march });
  /* from Unrest on they fight for nobody: only its Home Guard defends (#851). They are there all the same, so nobody is surprised */
  const cands = quitAt(F.quit).guard ? [] : able;
  /* the attacker's supply (#831): beyond its range from its base, once */
  const AD = A && plain(A.divs) ? A.divs[m.div] : null, out = !marchSupply(F.base, to, AD ? AD.units : [], cols, C.march).ok;
  /* nobody saw it coming (#843): its first battle has the surprise. The nation it is fought with saw it, or nobody did (#856) */
  const W = warnNow(ctx, ev.u, ev.x, ev.d), sn = W.u === foe ? W.sn : undefined, su = surprised(sn ? { ...m, sn } : m, { cands: able, there: moves.some(x => marchAt(x) === to), at: ev.at }, C);
  /* the base its enemy has on the hex, as this run left it, adds its own defence (#832) */
  const BS = basesNow(ctx, foe), fort = F.bases.map(b => (BS && BS.bases.has(b.id) ? { ...BS.bases.get(b.id), id: b.id } : BS ? null : b)).find(b => b && b.c === to) || null;
  /* and an alert its enemy raised near the hex (#860) */
  const al = alertBonus(FD.army, to, ev.at, cols, { marchDist });
  const r = fightOut({ A, D, div: m.div, cands, out, surprise: su, guard: guardUnits(F.na, C.guard, C.str), where, sea: m.sea === true, mountainTroops: F.mt, C, fort: fort ? siegeFort(C.vals, fort.lv) : 0, alert: al, staff: { att: F.staff, def: bldArmy(C.vals, F.bases) },
    roll: ctx.dice ? ctx.dice() : dice(), carry: { att: owed(FA.army, m.div), def: Object.fromEntries(cands.map(c => [c.div, owed(FD.army, c.div)])) } });
  /* won: whose land it was, and whether it passes (#831). A division that held the hex in the field gives way to the
     winner's; the land follows only when it was that nation's: passed to it, or its own all along. A hex its owner's base
     stands on passes only when the base falls (#832): a siege of it begins, with all its hours, whoever besieged it before */
  const old = H && H.u === foe && plain(H.sg) ? H.sg : null, siege = fort ? { o: foe, b: fort.id } : old && F.also && basesNow(ctx, old.o).bases.has(old.b) && !warOverNow(ctx, ev.u, old.o) ? { o: old.o, b: old.b } : null;
  let ls = '', lo = '';
  if (r.win) {
    const field = !!(H && H.u === foe), land = field && H.ps === true ? foe : m.ow === true ? ev.u : m.fo;
    /* land of a third nation, which the hold names: the one it is given up to at a peace (#845) */
    if (land !== ev.u && land !== foe) lo = land;
    ls = land === ev.u ? 'own' : land !== foe ? (siege ? 'base' : 'field') : fort ? 'base' : landStays({ mine: F.mine, them: F.them, uid: ev.u, foe, to, cols, now: ctx.now });
  }
  const { id, cost } = fightKeep(tx, ctx, { u: ev.u, foe, div: m.div, x: ev.x, to, at: ev.at, r, C, conf: F.conf, FA, FD, hb: F.hb, bases: F.bases, mt: F.mt, sea: m.sea, out, su, al, nd: cands.length, where, ls, mine: F.mine, them: F.them, bs: fort && fort.nm ? fort.nm : '', more: sn ? { sn } : {} });
  if (r.win) {
    /* a siege the loser had there is over (#832): the winner drove it off the hex. Then every division of the loser on the hex
       turns home, the way it came */
    const over = old ? siegeLift(tx, ctx, H, { how: 'relief', at: ev.at }) : null;
    const gone = turnHome(tx, ctx, foe, moves, to, ev.at, over || {});
    /* the winner holds the hex; its land passes with the referee's seal, and the marches on their way see it change hands. A
       base on it is besieged from now on, and the attack keeps its place in the conquest cap until the siege ends */
    const sg = ls === 'base' ? siegeBegin(tx, ctx, { u: ev.u, ...siege, c: to, m: ev.x, at: ev.at, vals: C.vals }) : null;
    const hold = { reg: ctx.reg, c: to, u: ev.u, d: foe, m: ev.x, t: ev.at, ps: !ls || ls === 'own', ...(lo ? { lo } : {}), ...(sg ? { sg } : {}) };
    tx.set(holdRef(ctx.db, ctx.reg, to), hold);
    ctx.state.set(holdKey(to), hold);
    if (!ls) { landGoes(tx, ctx, { from: foe, to: ev.u, c: to, at: ev.at }); ctx.add(tx, { k: 'ground', at: ctx.now, dep: ev.at, d: { w: { [to]: ev.u } } }); }
    return { next: { st: 'in', ar: ev.at, bt: id, w: true, p: r.p, ...cost, cs: !!sg && m.cs === true, hd: true, ...(sg ? { sg: siegeTag(sg) } : {}), ...(ls ? { ls } : { cw: ev.at, cq: sealConquest(F.key, { uid: ev.u, c: to, t: ev.at, d: foe }) }) },
      out: { to, k: 'at', bt: id, win: true, p: r.p, land: ls || 'passed', ...(gone ? { gone } : {}), ...(sg ? { siege: sg.end } : {}), ...(over ? { relief: true } : {}) } };
  }
  /* lost: home the whole way, in the time it took (functions/ca-march-core.js marchHome); away until then */
  const hm = ev.at + marchHome({ ...m, st: 'in' }, ev.at), due = ctx.add(tx, { k: 'arrive', at: hm, dep: ev.at, u: ev.u, x: ev.x });
  return { next: { st: 'back', ar: ev.at, bk: ev.at, hm, due, bt: id, w: false, p: r.p, ...cost, cs: false, gv: 0 }, out: { to, k: 'at', bt: id, win: false, p: r.p } };
}

/* is nation u, whose saved record is rec, at war with nation o now? As an attack's war is read, below */
async function atWar(tx, ctx, u, rec, o) {
  const s = (await tx.getAll(ctx.db.doc('nations/' + o), { fieldMask: NATION_FIELDS }))[0], W = await warLoad(tx, ctx, u, o);
  const { mine, them } = peaceLay(W, u, rec, o, foeSaved(s, o, ctx.reg, rec, u), ctx.now), w = them ? warOf(mine, u, them, o, ctx.now) : null;
  return !!w && !w.surr && !ceaseOn(W, ctx.now);
}

/* a march arrives (above) */
export const MARCH_ARRIVE_DUE = Object.freeze({
  n: 'a march arrives',
  async load(tx, ev, ctx) {
    if (!ev.u || !ev.x) throw refuse('ca_mar_gone');
    const s = await tx.get(marchRefOf(ctx.db, ev.u, ev.x)), m = s.exists ? s.data() : null;
    await armyLoad(tx, ctx, ev.u);
    if (!m || m.st !== 'go' || !Array.isArray(m.h) || m.h.length < 2) return { m };
    /* who holds the target in the field (#831), and its divisions there */
    const to = m.h[m.h.length - 1], L = { m, ...(await aimOf(tx, ctx, ev, m)), war: null, fight: null }, { hold, there } = L;
    /* an attack's two nations, for the war between them; at war, what its battle reads */
    if (m.k === 'at' && L.foe && L.foe !== ev.u) {
      const foe = L.foe, { a, b, mine, them, war } = await warAt(tx, ctx, ev, m, foe);
      L.war = war;
      if (L.war) {
        const conf = ctx.conf || await caCfgLoad(ctx.now);
        await forcesFor(tx, ctx, [ev.u, foe]);
        await capLoad(tx, ctx, [ev.u, foe]);
        await casusLoad(tx, ctx, ev.u, foe);
        /* the attacker's base is its division's now: another one than it set out from when that fell (#832), or none */
        const A = ctx.state.get(armyKey(ev.u)), AD = A && plain(A.div) && plain(A.div[m.div]) ? A.div[m.div] : null, hb = AD && typeof AD.b === 'string' ? AD.b : m.b;
        const [moves, bq, oq, key] = await Promise.all([hold && foe === hold.u ? there : marchesTo(tx, ctx, foe, to), tx.get(forcesRef(ctx.db, foe).collection(BASE_COL)),
          tx.get(forcesRef(ctx.db, ev.u).collection(BASE_COL)), ctx.key || refereeKey(ctx.db)]);
        const own = oq.docs.find(x => x.id === hb) || { exists: false }, onHex = bq.docs.find(x => x.get('reg') === ctx.reg && x.get('c') === to);
        /* a base on the hex, and one besieged there: its nation's bases as the whole run shares them (#832) */
        if (onHex) await siegeBases(tx, ctx, foe, onHex.id);
        /* and whether the attacker is at war with that nation too: driving the besieger off, it besieges the base itself */
        const S = hold && plain(hold.sg) ? hold.sg : null;
        if (S) await siegeBases(tx, ctx, S.o, S.b);
        /* the war of the siege there, whose channel hears of its end */
        if (S) await warLoad(tx, ctx, hold.u, S.o);
        const also = !!S && S.o !== ev.u && S.o !== foe && await atWar(tx, ctx, ev.u, savedOf(a), S.o);
        /* the defender's army number for its Home Guard, and its bases in this region for who is in range (#829); the
           attacker's base, for its supply, and the key a conquest is sealed with (#831) */
        L.fight = { conf, also, mt: plain(mine.policies) && mine.policies.mountainTroops === true, moves, mine, them, key,
          na: armyNumber(foe, b, ctx.now), quit: await quitLoad(tx, ctx, foe, b), bases: bq.docs.map(x => ({ ...x.data(), id: x.id })).filter(x => x.reg === ctx.reg),
          base: own.exists && own.get('reg') === ctx.reg && Number.isInteger(own.get('c')) ? own.get('c') : null,
          /* and the base itself, for its Field Hospital (#830) */
          hb: own.exists && own.get('reg') === ctx.reg ? own.data() : null,
          /* and what its Staff HQ adds to its divisions (#808) */
          staff: bldArmy(conf.vals, oq.docs.map(x => x.data()).filter(x => x.reg === ctx.reg)) };
      }
    }
    return L;
  },
  run(tx, ev, L, ctx) {
    const k = keyOf(ev.u, ev.x), m = ctx.state.get(k) || L.m;
    if (!m || m.due !== ev.id || (m.st !== 'go' && m.st !== 'back')) {
      /* a march gone with its nation: nobody is warned of it any more */
      if (!m) warnOver(tx, ctx.db, warnNow(ctx, ev.u, ev.x, ev.d), ev.x, ctx.drop, ctx.run);
      throw refuse('ca_mar_gone');
    }
    const to = m.h[m.h.length - 1], pt = Number.isInteger(m.pt) && m.pt > 0 ? m.pt : 0;
    let next, out, shut = 0;
    /* whose division stands on the hex now (#831), and with whom an attack is fought: that nation, or the land's */
    const { H, mine, foeThere, foe, own } = aimNow(ctx, L, ev), joins = mine ? { hd: true, ...(H.sg ? { sg: siegeTag(H.sg) } : {}) } : {};
    const stop = () => {
      const sc = marchStopAt(m);
      next = { st: 'stop', ar: ev.at, sc, cs: false, ...(pt ? { gv: pt } : {}) };
      if (pt) armyChange(tx, ctx, ev.u, m.div, giveBack(pt));
      out = { to: m.h[sc], stop: true };
    };
    if (m.st === 'back' && Number.isInteger(m.sb)) {
      /* it has cleared land it was let over (#927): it stands on the last hex behind that land */
      next = { st: 'stop', ar: ev.at, sc: m.sb };
      out = { to: m.h[m.sb], clear: true };
    } else if (m.st === 'back') {
      next = { st: 'home', hm: ev.at };
      armyChange(tx, ctx, ev.u, m.div, homeFrom(ev.x));
      out = { home: m.b };
    } else if (m.k !== 'at') {
      /* a move: onto a hex of its own, or beside a division of its own that holds it. An enemy division there, or a hex
         held in the field that nobody holds any more, stops it on the last hex it holds */
      if (foeThere || (m.g[m.g.length - 1] === 'h' && !mine && !(H && H.u === ev.u && H.ps === true))) stop();
      else {
        next = { st: 'in', ar: ev.at, ...joins };
        out = { to, k: 'mv' };
      }
    } else if (own) {
      /* its target is the nation's own now, or a division of its own holds it: a move */
      next = { st: 'in', ar: ev.at, k: 'mv', cs: false, ...joins, ...(pt ? { gv: pt } : {}) };
      if (pt) armyChange(tx, ctx, ev.u, m.div, giveBack(pt));
      out = { to, k: 'mv', was: 'at' };
    } else if (foe !== L.foe) {
      /* another nation took the hex, or left it, in this very run: the next run reads what it meets there */
      ({ next, out } = putOff(tx, ev, m, ctx, ctx.now, ['hold']));
    } else if (L.war !== true || warOverNow(ctx, ev.u, foe)) {
      /* its target passed to a nation it is not at war with: it stops on the last hex it holds */
      stop();
    } else if (L.fight && (shut = landShut(ctx, L, ev, m, foe, foeThere ? H : null))) {
      /* its owner has lost all the land a day may cost it (#849): no battle, and the attack costs nothing */
      stop();
      next.fu = shut; out.full = true;
    } else if (L.fight) {
      /* at war: the battle */
      ({ next, out } = fightAt(tx, ev, m, L, ctx, foe, foeThere ? H : null));
    } else {
      next = { st: 'in', ar: ev.at };
      out = { to, k: 'at' };
    }
    /* it is there, whatever came of it: the warning of it has done its work (#856) */
    if (m.st === 'go' && !out.later) warnOver(tx, ctx.db, warnNow(ctx, ev.u, ev.x, ev.d), ev.x, ctx.drop, ctx.run);
    tx.update(marchRefOf(ctx.db, ev.u, ev.x), { ...next, t: ctx.now });
    ctx.state.set(k, { ...m, ...next });
    return out;
  },
});

/* the ground changed: every march on its way through the hexes has the time left worked out again */
export const MARCH_GROUND_DUE = Object.freeze({
  n: 'the ground changes',
  async load(tx, ev, ctx) {
    const d = ev.d || {}, G = d.g === undefined ? {} : groundChange(d.g), W = d.w === undefined ? {} : groundOwners(d.w);
    const hexes = G && W ? [...new Set([...Object.keys(G), ...Object.keys(W)])].map(Number) : [];
    if (!G || !W || !hexes.length || hexes.length > GROUND_MAX) throw refuse('ca_mar_ground');
    const q = await tx.get(ctx.db.collection(DUE).where('reg', '==', ctx.reg).where('d.h', 'array-contains-any', hexes).limit(MARCH_READ_MAX));
    const evs = q.docs.map(s => ({ id: s.id, ...s.data() })).filter(e => e.k === 'arrive' && e.u && e.x);
    const snaps = evs.length ? await tx.getAll(...evs.map(e => marchRefOf(ctx.db, e.u, e.x))) : [];
    return { G, W, list: evs.map((e, i) => ({ e, m: snaps[i] && snaps[i].exists ? snaps[i].data() : null })) };
  },
  run(tx, ev, L, ctx) {
    let n = 0;
    for (const { e, m: m0 } of L.list) {
      /* it arrives in this very run, as it was timed */
      if (ctx.run && ctx.run.has(e.id)) continue;
      const k = keyOf(e.u, e.x), m = ctx.state.get(k) || m0;
      if (!m || m.st !== 'go' || m.due !== e.id) continue;
      /* the hexes that changed hands, seen from this march's side */
      const own = marchOwned(m, e.u, L.W), fo = m.k === 'at' && own.fo !== undefined && own.fo !== m.fo ? own.fo : undefined;
      const R = marchAgain(m, pauseClock(m.pu, ev.at), { ...L.G, ...own.change }, ms => regionMs(ctx.reg, ms));
      if (!R && fo === undefined) continue;
      const rt = R ? (Number(m.rt) || 0) + 1 : m.rt, up = { ...(R ? { g: R.g, at: R.at, end: R.end, rt } : {}), ...(fo !== undefined ? { fo } : {}) }, m2 = { ...m, ...up };
      /* whoever is warned of it hears the new time, and it is looked at again when its target, or the hex it steps from, changed
         hands (#856) */
      const wn = m.k === 'at' ? warnShift(tx, ctx, { u: e.u, x: e.x, d: e.d, m: m2, look: fo !== undefined || (!!R && R.g[R.g.length - 2] !== m.g[m.g.length - 2]) }) : null;
      tx.update(marchRefOf(ctx.db, e.u, e.x), { ...up, t: ctx.now });
      if (R || wn) tx.update(ctx.db.doc(DUE + '/' + e.id), { ...(R ? { at: Math.max(R.end, ctx.now) } : {}), ...(wn ? { d: { ...(plain(e.d) ? e.d : {}), wn } } : {}) });
      ctx.state.set(k, m2);
      n++;
    }
    return { n };
  },
});
