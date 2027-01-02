// Moving into and out of the roleplay region, The Crownlands [RP] (docs/roleplay-region.md): the owner's rules of
// 2 January 2027. A move either way is a reset: the nation is founded anew in the other region, and only what rpCarry
// lists comes along. Achievements, museum and passport pay half their land credits in the region (the game: rpLc).
//
// A move has two steps, so that a lost connection never costs a player what they keep:
//   1. rpMove (the player) or rpAct 'out' / 'ban' (staff): in one transaction the nation is filed in Recently dissolved
//      (functions/gone.js), what it keeps goes on a ticket, and its records are deleted. Its alliance, treaties, forces
//      and the rest are then cleared as for any nation that is gone (rpClear).
//   2. The player's game asks for the ticket (rpTicket), opens the founding page in the other region and founds the
//      nation with it. The save that founds it names the ticket (n.rp.k) and uses it up (rpGate, in functions/civic.js
//      settleSave). Until then the ticket waits, for as long as it takes.
//
// A new player founds there without a move, once the region is open (the owner, 2 January 2027): the founding page asks for
// the same promise, and the nation says so (n.rp.k RP_NEW). Not while the region is closed to them, or within 14 days of
// leaving it.
//
// rpTicket/{uid} {k, t, to, from, first, nm, by, why, z, na, used}   k its name, first when the nation was founded in the region
//                and has no region to go back to, by 'staff' when a moderator moved the player out,
//                z the carry as packed JSON, na the founding time the account's records go by, used when it founded a nation
// rpMember/{uid} {in, home, at, f, left, n, w, ws, ban}   in: lives in the region; home: the region it came from, none for a
//                nation founded in the region; at: when it last moved; f: when it was founded in the region; left: when it
//                last left; w: the staff's warnings [{t, by, x}] and ws up to when the player has read them;
//                ban {t, by, why}: may not come back. Server only, both (firestore.rules); deleted with the account.
// mod/{uid}.rp   the ticket's name: the sign for the player's own browsers, on any device, that a ticket waits
import { HttpsError } from 'firebase-functions/v2/https';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { refuse, regionClosed, regionMessage, DAY } from './eligibility.js';
import { nationText, deflateNation } from './nationtext.js';
import { goneRecord } from './gone.js';
import { RP_REG } from './roleplay.js';
import { moveHeld, quitForget } from './ca-quit-leave.js';
import { askForget } from './ca-ask-due.js';
import { ledgerForget } from './ca-ledger.js';
import { forcesForget } from './ca-forces.js';
import { wacForget } from './council.js';
import { alDrop } from './alliances.js';
import { trDrop } from './treaties.js';
import { bdDrop } from './borders.js';
import { jvDrop } from './ventures.js';
import { gwDrop } from './gateway.js';
import { pushTo } from './letters.js';

export const RP_MOVE_OPS = ['rpState', 'rpMove', 'rpTicket', 'rpSeen'];
export const isRpMoveOp = op => RP_MOVE_OPS.includes(op);
/* how long after leaving a player waits before moving in again; the most warnings kept; a used ticket still founds the
   same nation for this long (a founding whose save had to be tried again) */
export const RP_NEW = 'new', RP_WAIT = 14 * DAY, RP_WARNS = 20, RP_AGAIN = 10 * 60000;
/* the most a nation founded on a ticket may start with: it is a new nation (the game founds one with 5 million people; its first
   save can come later than its founding) */
export const RP_FRESH = { pop: 12, cities: 2 };
const PARTS = ['nations', 'nationx', 'nationp', 'summaries', 'space'];
const num = v => Number.isFinite(v) ? v : 0;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const line = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const isUid = v => typeof v === 'string' && /^[\w-]{6,128}$/.test(v);

/* ── what a nation keeps ──
   Everything not named here starts again. A field added to the nation later therefore resets, unless it is added here. */
export const RP_LOOK = ['name', 'pretitle', 'motto', 'capital', 'leader', 'currency', 'animal', 'demonym', 'flag'];
export const RP_KEEP = [
  /* achievements and the rank they make */
  'ach', 'rkv', 'rkh',
  /* the museum: artefacts, sets, pins, name, wings, and the finds of digs and seasons, which are never found twice */
  'coll', 'colS', 'colB', 'colPin', 'colNm', 'mw', 'digF', 'dgx', 'flS',
  /* the passport: its design and stamps, every stamp ever collected, the regions' stamps, the regions lived in */
  'pp', 'pph', 'ppn', 'ppr', 'psp', 'gwx', 'regs',
  /* the nation's look and words: Customise, currency, portraits, anthem, script, factbook, map colour, former names */
  'cz', 'cur', 'mapc', 'ptb', 'ruler', 'lang', 'faith', 'beliefOutlook', 'beliefGov', 'beliefWords', 'beliefOccasion', 'sport', 'dish', 'anthem', 'about', 'lore', 'nmH',
  'rpt', 'cpt', 'cdc', 'ptu', 'ptz', 'ptf', 'anth', 'anthL', 'anthP', 'anthD', 'anthR', 'anthRX', 'anthU', 'scr', 'scrV', 'scrH', 'scrT',
  'cuS', 'cuI', 'cuV', 'cuC', 'cuP', 'cuE', 'cuVo', 'cuSe',
  /* what was unlocked before an earlier move, and the pieces edicts brought */
  'rpu', 'ppx',
  /* Par Pari, which is the player's */
  'ppc', 'ppm', 'ppw', 'ppo', 'pprk', 'ppaw',
  /* letters and settings */
  'dm', 'seenDm', 'dmx', 'freq', 'topics', 'nav', 'ax', 'autoLand', 'frv',
  /* the record of gifts already received, so none is given twice: nation gifts, New Year, Christmas, Google sign-in,
     recruits, riddles, Supply Caches, news and polls read, days of presence */
  'm50', 'm100', 'm200', 'm300', 'm400', 'm500', 'm750', 'm1000', 'ny27', 'cz83', 'xm', 'glk', 'rcb', 'rcgp', 'rch', 'rcnu', 'rcp', 'rdo', 'rdp', 'sco',
  'nwr', 'nwvn', 'nwd', 'nwp', 'stk',
  /* and the halves of a mentor's gift box that were opened (functions/newcomers.js) */
  'nwb'
];
/* the nation's three records as one, as the game joins them (src/shim.js joinNation) */
export function rpWhole(pub, ext, own) {
  const a = isObj(pub) ? pub : {}, x = isObj(ext) ? ext : {}, o = isObj(own) ? own : {}, n = { ...x, ...o, ...a };
  if (isObj(x.pp) && isObj(a.pp)) n.pp = { ...x.pp, ...a.pp };
  return n;
}
export function rpCarry(n) {
  const c = {}, d = {};
  for (const k of RP_LOOK) if (n[k] !== undefined && n[k] !== null) d[k] = n[k];
  for (const k of RP_KEEP) if (n[k] !== undefined && n[k] !== null && n[k] !== '') c[k] = n[k];
  /* two fields hold something of the land besides, which stays behind: ppx (invasions beside the edicts' pieces) and ppr
     (population lost in wars beside the latest stamps) */
  for (const [k, ok] of [['ppx', v => typeof v === 'string'], ['ppr', Array.isArray]]) if (k in c) { c[k] = Array.isArray(c[k]) ? c[k].filter(ok) : []; if (!c[k].length) delete c[k]; }
  /* works of art lent to or by another nation go home */
  if (isObj(c.mw)) { c.mw = { ...c.mw }; delete c.mw.lo; }
  return { d, c };
}

const parse = t => { try { return typeof t === 'string' ? JSON.parse(t) : null; } catch { return null; } };
const refsOf = (db, uid) => ({ T: db.doc('rpTicket/' + uid), M: db.doc('rpMember/' + uid), mod: db.doc('mod/' + uid) });
const live = (T, now) => !!(T && T.exists && T.get('k') && (!T.get('used') || now - T.get('used') < RP_AGAIN));
const waitOf = (M, now) => Math.max(0, num(M && M.left) + RP_WAIT - now);

/* may this player go from one region to the other now? the one place that says so, for the move and for the page */
export function rpWhy({ from, to, M = {}, now, admin = false, promise = false }) {
  if (from === to) return ['rp_here', 'Your nation already lives there.'];
  if (to !== RP_REG && from !== RP_REG) return ['rp_plain', 'Use the move on the World page for that.'];
  if (to !== RP_REG) return null;
  if (M.ban) return ['rp_banned', 'You may not move into the roleplay region: a moderator has closed it to you.'];
  if (waitOf(M, now) > 0 && !admin) return ['rp_wait', 'You left the roleplay region less than 14 days ago.'];
  return promise === true ? null : ['rp_promise', 'Tick the promise first.'];
}

/* step 1, whoever starts it. o: {to, rev, promise, admin} from the player, {to, staff: uid, why, ban} from the staff */
async function leave(db, uid, o, now) {
  const R = refsOf(db, uid), docs = PARTS.map(c => db.doc(c + '/' + uid));
  const out = await db.runTransaction(async tx => {
    const snaps = await tx.getAll(...docs, R.T, R.M, R.mod, db.doc('bans/' + uid), db.doc('accountIdentity/' + uid));
    const [N, X, O] = snaps, [T, Ms, mod, ban, acct] = snaps.slice(PARTS.length), M = Ms.exists ? Ms.data() : {};
    if (ban.exists) refuse('banned', 'This account is banned. You can contact support.');
    /* asked again after an answer that was lost on the way: the ticket is there, and nothing is left to do */
    if (!N.exists) { if (live(T, now)) return { ok: true, again: true }; refuse('nation_required', 'Found and save a nation first.'); }
    const from = N.get('reg'), to = o.staff ? M.home || o.to : from === RP_REG && M.home ? o.to || M.home : o.to;
    if (o.staff) { if (from !== RP_REG) refuse('rp_gone', 'This nation no longer lives in the roleplay region.'); }
    else {
      const why = rpWhy({ from, to, M, now, admin: o.admin, promise: o.promise });
      if (why) refuse(...why);
      if ((N.get('rev') || 0) !== o.rev) refuse('save_conflict', 'Your nation was saved elsewhere just now. Try again in a moment.');
    }
    const states = await tx.getAll(...[...new Set([to, M.home || to])].map(r => db.doc('regionStatus/' + r))), state = new Map(states.map(s => [s.ref ? s.ref.path : s.path, s]));
    const closed = r => regionClosed(state.get('regionStatus/' + r) || { exists: false, get: () => undefined }, r);
    /* back means back: another region only while the original one is closed */
    if (!o.staff && from === RP_REG && M.home && to !== M.home && !closed(M.home)) refuse('rp_home', 'You can move back to your original region.');
    if (!o.staff && closed(to) && !o.admin) refuse('region_disabled', regionMessage(state.get('regionStatus/' + to) || { exists: false }));
    const pub = parse(nationText(N)) || {}, n = rpWhole(pub, parse(X.exists ? X.get('j') : ''), parse(O.exists ? O.get('j') : ''));
    /* a war, a casus belli or divisions away hold a nation that wants in, as they hold any move; the way back is free */
    if (to === RP_REG) { const held = await moveHeld(tx, db, { uid, reg: from, before: pub }); if (held) refuse(held.code, held.say, { ...(held.d ? { d: held.d } : {}), ...(held.away ? { n: held.away } : {}) }); }
    const born = N.createTime.toMillis(), k = 'rp' + now.toString(36) + '-' + uid.slice(0, 6), nm = line(N.get('name') || n.name, 80);
    const na = acct.exists && acct.get('nationGeneration') === born && acct.get('nationAt') ? acct.get('nationAt') : born;
    const [gid, gdoc] = goneRecord(uid, snaps.slice(0, PARTS.length), 'rp', now);
    tx.set(db.doc('gone/' + gid), gdoc);
    tx.set(R.T, { k, t: now, to, from, ...(from === RP_REG && !M.home ? { first: true } : {}), nm, na, z: deflateNation(JSON.stringify(rpCarry(n))), ...(o.staff ? { by: 'staff', why: line(o.why, 300) } : {}) });
    tx.set(R.M, { ...M, in: false, home: to === RP_REG ? from : M.home || to, nm, ...(from === RP_REG ? { left: now } : {}), ...(o.ban ? { ban: { t: now, by: o.staff, why: line(o.why, 300) } } : {}) });
    /* as a removed nation: every browser of this player drops its copy, and finds the ticket (rp) */
    tx.set(R.mod, { hidden: false, t: now, by: o.staff || uid, ...(mod.exists ? mod.data() : {}), removed: now, rp: k });
    for (const d of docs) tx.delete(d);
    return { ok: true, to, nm };
  });
  if (!out.again) await rpClear(db, uid);
  return out;
}
/* what a nation that is gone leaves with others: each on its own, so that one failure keeps none of the rest */
async function rpClear(db, uid) {
  const steps = [['wars', () => quitForget(db, uid)], ['asks', () => askForget(db, uid)], ['army', () => db.recursiveDelete(db.doc('armies/' + uid))], ['ledger', () => ledgerForget(db, uid)], ['forces', () => forcesForget(db, uid)],
    ['alliance', () => alDrop(db, uid)], ['treaties', () => trDrop(db, uid)], ['borders', () => bdDrop(db, uid)], ['ventures', () => jvDrop(db, uid)], ['gateway', () => gwDrop(db, uid)], ['council', () => wacForget(db, uid)],
    ['fading', () => Promise.all(['fadeHold/', 'fadeNote/'].map(c => db.doc(c + uid).delete()))]];
  for (const [k, f] of steps) try { await f(); } catch (e) { console.error('rp-clear', k, uid, String(e && e.message).slice(0, 200)); }
}

/* ── the player's ops, on the civic callable ──
   rpState  {}                     how this player stands with the region: {in, home, wait, ban, w: warnings not read yet, tk}
   rpMove   {to, rev, promise}     step 1; rev: the save the page holds, so that nothing newer is lost
   rpTicket {}                     the ticket that waits, with what the nation keeps: {tk: null | {k, to, from, nm, by, why, d, c}}
   rpSeen   {t}                    the warnings up to t are read */
export async function rpMover(db, who, d, now = Date.now()) {
  const R = refsOf(db, who.uid);
  if (d.op === 'rpMove') {
    if (typeof d.to !== 'string' && d.to !== undefined || !Number.isSafeInteger(d.rev)) throw new HttpsError('invalid-argument', 'Choose a region.');
    return leave(db, who.uid, { to: d.to, rev: d.rev, promise: d.promise === true, admin: who.admin === true }, now);
  }
  if (d.op === 'rpSeen') {
    const t = Math.min(now, num(d.t)), M = await R.M.get();
    if (M.exists && t > num(M.get('ws'))) await R.M.set({ ws: t }, { merge: true });
    return { ok: true };
  }
  const [T, Ms] = await db.getAll(R.T, R.M), M = Ms.exists ? Ms.data() : {}, on = live(T, now);
  if (d.op === 'rpState') return { ok: true, in: M.in === true, home: M.home || '', wait: waitOf(M, now), ban: M.ban ? { t: num(M.ban.t), why: line(M.ban.why, 300) } : null,
    w: (Array.isArray(M.w) ? M.w : []).filter(x => num(x.t) > num(M.ws)).map(x => ({ t: num(x.t), x: line(x.x, 300) })), tk: on && !T.get('used') };
  if (d.op !== 'rpTicket') throw new HttpsError('invalid-argument', 'Unknown roleplay step.');
  if (!on) return { ok: true, tk: null };
  const carry = parse(nationText({ z: T.get('z') })) || { d: {}, c: {} };
  return { ok: true, tk: { k: T.get('k'), t: num(T.get('t')), to: M.ban && T.get('to') === RP_REG ? T.get('from') : T.get('to'), from: T.get('from'), ...(T.get('first') ? { first: true } : {}), nm: T.get('nm'), by: T.get('by') || '', why: T.get('why') || '', d: carry.d, c: carry.c } };
}

/* ── step 2: the save that founds the nation (functions/civic.js settleSave) ──
   Called for a record that is new or changes its region, before anything is written. It refuses a border crossed any
   other way, and returns null, or {free: true when a ticket founds it, note(tx): what to write with the save}. */
export async function rpGate(tx, db, { uid, saved, from, to, n, pop, now, admin = false }) {
  if (saved) {
    if (from !== to && (from === RP_REG || to === RP_REG)) refuse('rp_move', 'The roleplay region has a move of its own, on the World page.');
    return null;
  }
  const R = refsOf(db, uid), [T, Ms, mod] = await tx.getAll(R.T, R.M, R.mod), M = Ms.exists ? Ms.data() : {};
  const k = isObj(n.rp) && typeof n.rp.k === 'string' ? n.rp.k : '', open = live(T, now), mine = open && k === T.get('k');
  if (open && !T.get('used') && !mine) refuse('rp_ticket', 'Your nation’s move is not finished yet. Load the page again to finish it.');
  if (mine && (pop > RP_FRESH.pop || (Array.isArray(n.cities) ? n.cities.length : 0) > RP_FRESH.cities)) refuse('rp_fresh', 'A nation that moves into or out of the roleplay region starts again.');
  const going = to === RP_REG;
  if (going && M.ban) refuse('rp_banned', 'A moderator has closed the roleplay region to you. Found your nation in another region.');
  if (going && mine && T.get('to') !== RP_REG) refuse('rp_found', 'This nation moves out of the roleplay region. Found it in another region.');
  /* a first nation there, or one brought along into another account of the same player: it says the promise was given */
  const fresh = going && !mine && !M.in;
  if (fresh && !admin && waitOf(M, now) > 0) refuse('rp_wait', 'You left the roleplay region less than 14 days ago. Found your nation in another region.');
  if (fresh && k !== RP_NEW && !/^rp[0-9a-z]/.test(k)) refuse('rp_promise', 'Tick the promise first.');
  if (!mine && !M.in && !fresh) return null;
  return { free: mine, na: mine ? num(T.get('na')) : 0, note(tx) {
    if (mine) tx.set(R.T, { used: now }, { merge: true });
    if (fresh) tx.set(R.M, { in: true, f: now }, { merge: true });
    else if (mine || !going) tx.set(R.M, { in: going, at: now, ...(mine && going ? { n: num(M.n) + 1 } : {}), ...(!mine ? { left: now } : {}) }, { merge: true });
    if (mod.exists && mod.get('rp')) { const { removed, rp, ...rest } = mod.data(); if (rest.hidden) tx.set(R.mod, rest); else tx.delete(R.mod); }
  } };
}
/* once the founding has landed: the account's own records go by the new nation's creation, with the old founding time, so a
   guest's recovery code still opens it and the Assembly does not wait a day again (as goneRestore does) */
export async function rpLanded(db, uid, na) {
  try { const s = await db.doc('nations/' + uid).get(); if (s.exists && na > 0) await db.doc('accountIdentity/' + uid).set({ nationGeneration: s.createTime.toMillis(), nationAt: na }, { merge: true }); }
  catch (e) { console.error('rp-landed', uid, String(e && e.message).slice(0, 200)); }
}
/* an admin put a nation back from Recently dissolved (functions/gone.js): no ticket waits any more */
export async function rpRestored(db, uid, reg, now = Date.now()) {
  const R = refsOf(db, uid), [T, Ms, mod] = await db.getAll(R.T, R.M, R.mod);
  if (T.exists && !T.get('used')) await R.T.set({ used: now - RP_AGAIN }, { merge: true });
  if (Ms.exists) await R.M.set({ in: reg === RP_REG, ...(reg === RP_REG ? { left: 0 } : {}) }, { merge: true });
  if (mod.exists && mod.get('rp')) { const { removed, rp, ...rest } = mod.data(); if (rest.hidden) await R.mod.set(rest); else await R.mod.delete(); }
}

/* ── the staff ──
   adminConsole {op: 'rpList'}: who lives in the region, with their warnings, and who is banned from it.
   adminConsole {op: 'rpAct', a: 'warn' | 'out' | 'ban' | 'unban', uid, why}: for admins and moderators alike. 'ban' closes this
   region to the player and moves them out; a ban from the whole game stays an admin's (functions/admin.js). */
export async function rpList(db, now = Date.now()) {
  const [sums, mem] = await Promise.all([db.collection('summaries').where('reg', '==', RP_REG).limit(1000).get(), db.collection('rpMember').limit(3000).get()]);
  const M = new Map(mem.docs.map(s => [s.id, s.data()])), S = new Map(sums.docs.map(s => [s.id, s]));
  const ids = [...new Set([...S.keys(), ...[...M].filter(([, v]) => v.ban).map(([u]) => u)])];
  return { ok: true, at: now, rows: ids.map(uid => { const s = S.get(uid), m = M.get(uid) || {};
    return { uid, nm: line(s ? s.get('name') : m.nm, 80), in: !!s, pop: s ? num(s.get('pop')) : 0, t: s ? num(s.get('t')) : 0, at: Math.max(num(m.at), num(m.f)), home: line(m.home, 40),
      w: (Array.isArray(m.w) ? m.w : []).map(x => ({ t: num(x.t), x: line(x.x, 300), r: num(x.t) <= num(m.ws) })), ban: m.ban ? { t: num(m.ban.t), why: line(m.ban.why, 300) } : null }; }) };
}
const WORD = { warn: ['A moderator has a word about roleplay', 'Open the game to read it.'], out: ['Your nation was moved out of the roleplay region', 'Open the game to found it again in your original region.'],
  ban: ['The roleplay region is closed to you', 'Open the game to read why.'] };
export async function rpAct(db, actor, d, role, now = Date.now()) {
  const a = d.a, uid = d.uid, why = line(d.why, 300);
  if (!['warn', 'out', 'ban', 'unban'].includes(a) || !isUid(uid)) throw new HttpsError('invalid-argument', 'Choose a player and what to do.');
  if (uid === actor) throw new HttpsError('failed-precondition', 'You cannot moderate your own account.');
  if (a !== 'unban' && why.length < 5) throw new HttpsError('invalid-argument', 'Say why, in at least five letters: the player reads it.');
  if (role !== 'admin') {
    const u = await getAuth().getUser(uid).catch(() => null);
    if (u && u.customClaims && u.customClaims.admin === true) throw new HttpsError('permission-denied', 'A moderator cannot do that to an admin.');
  }
  const R = refsOf(db, uid), [S, Ms] = await db.getAll(db.doc('summaries/' + uid), R.M), here = S.exists && S.get('reg') === RP_REG, M = Ms.exists ? Ms.data() : {}, nm = line(S.exists ? S.get('name') : M.nm, 80);
  if (a === 'unban') { if (!M.ban) throw new HttpsError('failed-precondition', 'The region is not closed to this player.'); await R.M.set({ ban: FieldValue.delete() }, { merge: true }); }
  else if (!here && !(a === 'ban' && Ms.exists)) throw new HttpsError('failed-precondition', 'This player has no nation in the roleplay region.');
  else if (a === 'warn') await R.M.set({ nm, w: [...(Array.isArray(M.w) ? M.w : []), { t: now, by: actor, x: why }].slice(-RP_WARNS) }, { merge: true });
  else if (here) await leave(db, uid, { staff: actor, why, ban: a === 'ban', to: M.home || d.to || 'meridian' }, now);
  else await R.M.set({ ban: { t: now, by: actor, why } }, { merge: true });
  await db.collection('adminAudit').add({ actor, action: 'rp_' + a, target: uid, name: nm, reason: why || 'Opened the roleplay region to this player again', outcome: 'completed', at: FieldValue.serverTimestamp() });
  if (WORD[a]) await pushTo(db, uid, { title: WORD[a][0], body: a === 'out' && !M.home ? 'Open the game to found it again in another region.' : WORD[a][1], tag: 'rp', url: '/' }, { ttl: 3 * 86400 }).catch(e => console.warn('rp push', uid, String(e && e.message).slice(0, 200)));
  return { ok: true };
}
