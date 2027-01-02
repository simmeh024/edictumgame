/* The referee: Edictum's battles, rolled on the server (README.md, Fair play).

   A nation's record is written by its own player's browser, so a battle rolled there could be rolled again
   (reload the page before the save) or never rolled at all (a conquest typed into the record). Here the
   server rolls it: it keeps each army's readiness, rolls the dice, and seals every victory with a signature
   that every player's game checks before the conquest counts. The odds are the attacker's game's own, held
   to what the armies saved beside the two records allow.

   referee({op: 'battle', d, c, p, w, h})
     d  the nation attacked: a player's uid, or a computer nation's id (npc-…)
     c  the hex (its cell number); p the odds the attacker's game worked out; w the ally whose war it is
        ('' in a war of its own); h the allied nations joining the assault
     → {ok: true, win, t, s?, s2?, d, p, r, roll}: t the server's time (the conquest's), s and s2 the seals of a victory,
       d the defender they name, p the odds used, r the readiness left; or {ok: false, why, next?}: why 'ready'
       (next: ms until the next point; gt the time of the last master spy's gift credited, so the game can tell whether
       one it gave is still waiting for its save), 'nation' (no saved nation yet), 'army' (the attacker's record declares no
       army: nothing is fought or spent, and the game saves it again and asks once more), 'gone' (no such defender in the
       attacker's region), 'cease' (a ceasefire of Citadel Ares holds between the two, #845; next: ms until it is over),
       'banned', or 'hidden' (a moderator has hidden the attacker or the defender)
   referee({op: 'forget'}): a player deleting their account clears their army's record, once the nation is
     gone (before that, clearing it would refill the army)
   referee({op: 'siege', d, c}) (war, round two): lay siege to player d's capital, hex c, in a war of conquest
     -> {ok: true, t, id, doc, again?} or {ok: false, why}: why also 'war' (no war of conquest, or a peace offered),
       'grace' (d may not be attacked now); d is told at once (functions/letters.js, warWord)
   A battle with cap: 1 is the final assault on that capital: it needs this nation's siege of d, begun at least SIEGE_MS
     and at most SIEGE_MAX ago (siegeStands: a ceasefire holds it up, #845) on hex c, and the war still on ('siege', 'war',
     'surr', 'grace' otherwise). Won, the siege is marked fallen (st 'fell', ft, foes: the fallen nation's enemies), d is told, and the answer carries
     fell: true with the siege's id and doc. Every game then takes the fallen nation off its map (territory).
     Since 24 November 2026 a nation with another city does not fall with its capital: the government moves to its
     biggest city (functions/war-rules.js, successor; occ: the ids of d's cities the attacker's game sees held by
     another nation) and the war goes on. The siege is still marked fallen, with ni and nn (the new capital's city id and
     name), ci (the city id of the capital taken) and cb (its finished buildings, for the attacker who keeps it), no foes
     and no m; d is told the capital moved. Every game moves the capital (territory, the records as read).

   Storage (only this code writes it; see firestore.rules):
     referee/key            {priv, pub, at}: the signing key, made on first use; nobody else reads it
     referee/pub            {k, at}: its public half (SPKI, base64), which every game reads
     armies/{uid}           {r, at, n, w, last, gt?}: readiness r as of at (ms); battles n, won w, the last at last; gt the
                            time of the last master spy's report whose readiness point was credited (functions/war-rules.js spyGifts)
     armies/{uid}/log/{id}  {d, c, p, pe, cap, roll, win, t}: every battle, for the admins
     sieges/{a}_{d}_{t}     {reg, a, d, c, t, st: 'on'|'fell', an, dn, df, cn, ft?, foes?, m?}: a siege by a of d's capital
                            (an, dn the names, df d's founding, cn its capital's name; m, once it fell, what the nation
                            was, for its monument: functions/war-rules.js, memorial), read by every game of the region
   Since 28 November 2026 a battle that takes a player's hex also takes its people (game/edictum.html, "people of the
   place"): pp, the people the attacker's game counted there, held to what the defender's record allows
   (functions/people-rules.js, ppHeld) and sealed as s3 over "edictum-people-1|<uid>|<c>|<t>|<d>|<pp, four decimals>".
   referee({op: 'fc', k, ...}): free cities (functions/free-cities.js).
   The seals: ECDSA P-256 with SHA-256 (64 bytes, base64url) over "edictum-battle-1|<uid>|<c>|<t>|<w>" (s) and
   "edictum-battle-2|<uid>|<c>|<t>|<w>|<d>" (s2). The first names no defender, so the odds held to one nation's army
   could be spent on another's hex; since SEAL2_AT (game/edictum.html) a conquest counts only with s2, and only
   when the hex was d's. s stays for builds older than that, which check only it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { onCall } from './callable.js';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, FieldPath } from 'firebase-admin/firestore';
import { getFirestore, inCaller } from './db.js';
import { WARM } from './warm.js';
import crypto from 'node:crypto';
export { adminConsole } from './admin.js';
export { accounts } from './accounts.js';
export { civic } from './civic.js';
export { paddle } from './shop.js';
export { homeLive } from './home-live.js';
export {haaleshExileClock} from './haalesh-exile-clock.js';
export { trainBell } from './train-bell.js';
export { gamesSettle } from './games-settle.js';
export { caResolveTick } from './ca-tick.js';
import {EXILE_ID,refreshExileNPC} from './exile-npc.js';
/* The computer nations of the caller's world (functions/alliances.js; docs/forbidden-reach.md, part 0, PR 6): the real
   regions' for every real caller, the Forbidden Reach's own for one of its test accounts, whose battles are fought in
   that region's database. A real caller is never told of the Reach's. */
import { NPC, syncNPCTable } from './alliances.js';
import { pactHere } from './ca-pact.js';
import { condemners, npcCapital, npcDefence, npcFallPut, npcFallsOf, npcFallsRef, npcMemorial } from './npc-falls.js';
import { npcSweep } from './npc-sweep.js';
import { worldRegions, fadeHoldOf, callerMs } from './forbidden.js';
export { discordDispatch } from './discord-dispatch.js';
import { identity, eligibility, refuse, regionClosed } from './eligibility.js';
import { nationText } from './nationtext.js';
import DATA from './civic-data.json' with { type: 'json' };
import { pace, ipRule } from './pace.js';
import { trId, trLive, trVoid, trReadyMs, TR_FX, TR_RECORD } from './treaty-rules.js';
import { alRelLive } from './alliance-rules.js';
import { rcPactUntil } from './recruit-rules.js';
import { warWord, fadeWord } from './letters.js';
import { warOf, shielded, num, SIEGE_MS, siegeStands, milReady, milMs, memorial, successor, capitalsLost, capitalId, capitalName, builtKeys, spyGifts, conqCapOf, raidOf, CONQ_SLACK, CONQ_WIN, siegeDefence, siegeReady, csgMs, csgReady, csgLive, csgCityAt, CSG_MULTS, CSG_MAX_ON } from './war-rules.js';
import { undeclHold, undeclMark } from './ca-undeclared-hold.js';
import { wacForget } from './council.js';
import { symForget } from './region-symbols.js';
import { ppHeld, ppText } from './people-rules.js';
import { freeCity } from './free-cities.js';
import { FADE, fadeClock, fadeStage } from './fade-rules.js';
import { caGateOp } from './ca-gate.js';
import { caParts, caPause, caRegionOf } from './ca-gate.js';
import { capAttack, capTook } from './ca-cap.js';
import { ledgerForget } from './ca-ledger.js';
import { forcesForget } from './ca-forces.js';
import { quitForget } from './ca-quit-leave.js';
import { askForget } from './ca-ask-due.js';
import { dueAdd, dueDrop, resolveRegion } from './ca-resolver.js';
import { warBattle, warDone, warGone, warRead } from './ca-war-due.js';
import { peaceBy } from './ca-peace-core.js';
import { chanFought } from './ca-chan.js';
import { ceaseOn } from './ca-cease-core.js';
import { refereeKey, sealText, sealText2 } from './referee-key.js';

initializeApp();
/* each request reads and writes its caller's database (functions/db.js): a Forbidden Reach test account's is the Reach's
   own, anyone else's (default). So every function below asks getFirestore() for it */

const REGION = 'europe-west1';  // beside Firestore (eur3); src/shim.js calls it here
const P_MIN = 0.05, P_MAX = 0.95;      // the game's own bounds on the odds (battle() in game/edictum.html)
/* readiness as the game keeps it, plus one point of slack (it stood in for a master spy's gift until the referee credited
   the gifts themselves: spyGifts, functions/war-rules.js) */
const READY_BASE = 14, RESERVE = 4, SLACK = 1;   // 6 and 2 until 7 December 2026 (the game's READY_BASE, RESERVE_READY)
/* The most the game's own factors can tilt a battle beyond the two armies: borders held around the hex,
   distance from each capital, terrain, spies, policies, buildings. Claimed odds above that are cut to it. */
const TILT = 20;
const str = (v, k = 40) => typeof v === 'string' ? v.slice(0, k) : '';

/* the key and the seals: functions/referee-key.js, which the resolver's battles use too (#831) */
const signingKey = () => refereeKey(getFirestore());

const record = s => { try { const j = s && s.exists ? nationText(s) : null; return typeof j === 'string' ? JSON.parse(j) || {} : {}; } catch (e) { return {}; } };
const army = s => s && s.exists && typeof s.get('army') === 'number' ? s.get('army') : 0;
/* the alliance a record belongs to: its founder's id */
const allianceOf = (id, n) => n.alli && n.alli.name ? id : typeof n.allyOf === 'string' ? n.allyOf : '';
/* a nation's entry in allyOf/ (functions/alliances.js): its defence pact, whose members fight beside it (an entry from
   before names one alliance, of any type, in a); and every alliance it belongs to, for a pact between alliances */
const ixDef = s => { if (!s || !s.exists) return ''; const v = s.data() || {}; if (v.v !== 2) return typeof v.a === 'string' ? v.a : '';
  const a = (v.s && v.s.def) || (v.w && Array.isArray(v.w.def) && v.w.def[0]) || ''; return typeof a === 'string' ? a : ''; };
const ixAll = s => { if (!s || !s.exists) return []; const v = s.data() || {}; if (v.v !== 2) return typeof v.a === 'string' && v.a ? [v.a] : [];
  return [...new Set(Object.values(v.s || {}).filter(a => typeof a === 'string' && a))].slice(0, 4); };
const isId = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);

/* the game's readiness (readiness() and spendReady() in game/edictum.html): a point returns every 15
   minutes (10 with Rapid Mobilisation), 5% sooner for each pact of joint military training in force (drills; the game
   counts only those at work, so never more than here), up to 14 (18 with an Army Reserve); a Drill Ground, an Arsenal
   and veterans in the reserve as the record has them (milReady, functions/war-rules.js) */
function readiness(state, pol, now, drills, mil) {
  const m = mil || { cut: 0, extra: 0 };
  const max = READY_BASE + (pol.reservists ? RESERVE : 0) + m.extra + SLACK, ms = milMs(milMs(milMs(trReadyMs((pol.rapidMobilisation ? 10 : 15) * 60000, drills || 0), m.rcut || 0), m.cut), m.bcut || 0);
  if (!Number.isInteger(state.r) || typeof state.at !== 'number') return { r: max, max, ms, g: 0, at: now };
  const g = Math.max(0, Math.floor((now - state.at) / ms));
  return { r: Math.min(max, state.r + g), max, ms, g, at: state.at };
}

/* a war the nation began without a casus belli (Citadel Ares, #843; functions/ca-undeclared.js): until when its first attack
   has to wait, or 0. Asked only where its own record carries the mark, which only that part writes. them: d's record, where it
   is at hand */
const bareWait = (tx, db, uid, mine, d, now, them) => (undeclMark(mine, d) ? undeclHold(tx, db, uid, d, now, num(them && them.wars?.[uid]?.t)) : 0);
/* a ceasefire in Citadel Ares' war W (warRead) holds now (#845): the answer to an attack, a siege or a landing, or null */
const ceaseNo = (W, now) => { const cf = ceaseOn(W, now); return cf ? { ok: false, why: 'cease', next: cf.x - now } : null; };
/* the same while the wars of its region are paused (#846, functions/ca-pause.js) */
const pauseNo = async (db, reg, now) => { const p = await caPause(db, reg, now); return p ? { ok: false, why: 'pause', next: p.x - now } : null; };

async function battle(uid, data) {
  const db = getFirestore();
  const who = await identity(uid);
  const c = data.c, d = data.d, w = isId(data.w) ? data.w : '';
  if (!Number.isInteger(c) || c < 0 || c > 1e6 || !isId(d) || d === uid || typeof data.p !== 'number' || !isFinite(data.p))
    throw new HttpsError('invalid-argument', 'A battle needs a hex, a nation and the odds.');
  /* (the final assault on a computer nation: the others that may condemn it, the exiles of Haalesh among them) */
  if((d===EXILE_ID||(data.cap===1&&d.startsWith('npc-')))&&await refreshExileNPC())syncNPCTable();
  const npc = NPC.has(d);
  const help = [...new Set(Array.isArray(data.h) ? data.h.filter(isId) : [])].filter(id => id !== uid && id !== d && !id.startsWith('npc-')).slice(0, 8);
  /* k: the attack's own id (game/edictum.html, attack), its log entry's: asked again after the answer was lost on the way,
     the battle already fought is the answer, not another roll (bug report, 4 Dec 2026). Without one, a new entry as before */
  const k = typeof data.k === 'string' && /^[A-Za-z0-9_-]{12,40}$/.test(data.k) ? data.k : '';
  const meRef = db.doc('nations/' + uid), armyRef = db.doc('armies/' + uid), logRef = k ? armyRef.collection('log').doc(k) : armyRef.collection('log').doc();
  const key = await signingKey();
  return db.runTransaction(async tx => {
    const refs = [meRef, armyRef, db.doc('bans/' + uid)];
    if (!npc) refs.push(db.doc('nations/' + d));
    help.forEach(id => refs.push(db.doc('nations/' + id)));
    const [me, st, ban, ...rest] = await tx.getAll(...refs);
    /* the attacker's private half, for its spy reports: a master spy's gift (spyGifts below) */
    const px = await tx.get(db.doc('nationx/' + uid));
    /* the final assault on a capital: this nation's sieges of d */
    const sieges = data.cap === 1 ? await tx.get(db.collection('sieges').where('a', '==', uid).where('d', '==', d)) : null;
    /* and every siege of d by anyone: the capitals it lost before, which its next capital cannot be */
    const besieged = data.cap === 1 && !npc ? await tx.get(db.collection('sieges').where('d', '==', d)) : null;
    /* city sieges (functions/war-rules.js): a battle for a city but a capital (ct: 1, the game's word, or a city the
       defender's record lists on the hex) needs this nation's siege of it, ready and still standing */
    const ctHit = data.cap !== 1 && (data.ct === 1 || (!npc && !!rest[0] && csgCityAt(record(rest[0]), c)));
    const csq = ctHit ? await tx.get(db.collection('csieges').where('a', '==', uid).where('d', '==', d)) : null;
    const ixs = await tx.getAll(...[uid, ...help].map(id => db.doc('allyOf/' + id))), alliances = ixs.map(ixDef);
    /* a non-aggression pact or joint military training between the two (functions/treaties.js), and the defender's
       alliance (for a pact between the two alliances, functions/alliances.js) */
    const [nap, drill, dIx, rcU, rcD] = await tx.getAll(db.doc('treaties/' + trId('nap', uid, d)), db.doc('treaties/' + trId('drill', uid, d)), db.doc('allyOf/' + d),
      db.doc('recruits/' + uid), db.doc('recruits/' + (npc ? '-' : d)));
    /* the attacker's own pacts of joint training, which ready its army sooner */
    const mineTr = await tx.get(db.collection('treaties').where('p', 'array-contains', uid));
    /* the computer nations of the region that have fallen (functions/npc-falls.js) */
    const falls = npc ? npcFallsOf(await tx.get(npcFallsRef(db, NPC.get(d).reg))) : {};
    if (ban.exists) return { ok: false, why: 'banned' };
    if (!me.exists) return { ok: false, why: 'nation' };
    /* the same attack asked again (k): the battle its log holds, with no readiness spent and no dice rolled; its seals made
       again over its own time, and a capital that fell with it handed back with its siege. Only for the hex and the nation
       it was fought on, and within ten minutes */
    if (k) {
      const L = await tx.get(logRef);
      if (L.exists) {
        const x = L.data(), t = num(x.t), lw = typeof x.ally === 'string' ? x.ally : '';
        const sig = text => crypto.sign('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
        if (x.d !== d || x.c !== c || Date.now() - t > 600000) return { ok: false, why: 'again' };
        const out = { ok: true, again: true, win: x.win === true, t, w: lw, d, p: Math.round(num(x.pe) * 1e4) / 1e4, roll: Math.round(num(x.roll) * 1e4) / 1e4 };
        if (out.win) { out.s = sig(sealText(uid, c, t, lw)); out.s2 = sig(sealText2(uid, c, t, lw, d)); }
        if (out.win && num(x.pp) > 0) { out.pp = x.pp; out.s3 = sig(ppText(uid, c, t, d, x.pp)); }
        if (out.win && typeof x.sg === 'string') { const g = await tx.get(db.doc('sieges/' + x.sg)); if (g.exists && g.get('st') === 'fell') Object.assign(out, { fell: true, id: g.id, doc: g.data() }); }
        return out;
      }
    }
    /* a nation a moderator has hidden (mod/<uid> hidden) keeps its land and fights nobody, either way, until it is shown again */
    const [modMe, modFoe, holdFoe] = await tx.getAll(db.doc('mod/' + uid), db.doc('mod/' + (npc ? uid : d)), db.doc('fadeHold/' + (npc ? uid : d)));
    if (modMe.get('hidden') === true || (!npc && modFoe.get('hidden') === true)) return { ok: false, why: 'hidden' };
    const foe = npc ? null : rest.shift(), mine = record(me), now = Date.now();
    /* every stamp here is real time; what the Forbidden Reach shortens is the waiting (functions/forbidden.js, part 0
       PR 9a), so each span below is asked for in real milliseconds: a day of the region's own time, four times over in
       there. callerMs is the caller's own region: real time for every real caller. */
    /* the defender is a nation of the attacker's own region: one of its computer nations, or a player whose nation
       is saved there (an id made up, or one from elsewhere, would have no army to hold the odds to) */
    const myReg = me.get('reg') || 'meridian';
    if (npc ? NPC.get(d).reg !== myReg || falls[d] : !foe.exists || (foe.get('reg') || 'meridian') !== myReg)
      return { ok: false, why: 'gone' };
    /* a computer nation's capital goes in the final assault alone, whatever the page calls the hex */
    if (npc && data.cap !== 1 && c === npcCapital(d)) return { ok: false, why: 'siege' };
    const regions = [...new Set([me.get('reg'), foe?.get('reg')].filter(Boolean))];
    const availability = regions.length ? await tx.getAll(...regions.map(r => db.doc('regionStatus/' + r))) : [];
    const unavailable = availability.find(r => regionClosed(r, r.id));
    if (unavailable) return { ok: false, why: !unavailable.exists || unavailable.get('mode') === 'coming_soon' ? 'coming_soon' : 'maintenance' };
    /* nobody fights a nation that has not been played for FADE.neglect days (dormant decay): its wars are over */
    if (!npc && fadeOff(foe, holdFoe, now)) return { ok: false, why: 'fade' };
    await eligibility(tx, who, { linked: false });
    if (!npc && !who.registered && !(foe?.exists && record(foe).wars?.[uid]))
      refuse('registration_required', 'A Registered Nation is required for offensive wars against players.');
    /* where the server keeps the wars, nobody is at war for an ally, nor fights beside one by being one (#850; functions/ca-pact.js): a
       member that helps has joined with a war of its own, and its divisions have to be there. A computer nation still stands by an
       ally that was attacked */
    const apart = await pactHere(db, myReg);
    if (apart && w && w !== d && !(npc && num(mine.wars?.[w]?.t) > 0)) return { ok: false, why: 'war' };
    /* a war of Citadel Ares the server has ended (#844): nobody fights on, though the records may not say so yet. An ally's war
       (w) is another one */
    const cw = w ? null : await warRead(tx, db, myReg, uid, d);
    if (cw && warDone(cw, mine, uid, npc ? {} : record(foe), d, now)) return { ok: false, why: 'war' };
    const cwParts = cw && cw.st === 'war' ? await caParts(db) : null;
    /* a ceasefire of the two, or of the ally it fights for */
    const still = await pauseNo(db, myReg, now) || ceaseNo(w && w !== d ? await warRead(tx, db, myReg, w, d) : cw, now);
    if (still) return still;
    /* the nation itself, or the one it defends (w): its ally is no way round the wait */
    const wait = Math.max(npc ? 0 : await bareWait(tx, db, uid, mine, d, now, record(foe)), w && w !== d ? await bareWait(tx, db, uid, mine, w, now) : 0);
    if (wait) return { ok: false, why: 'wait', next: wait - now };
    let sg = null;
    if (data.cap === 1) {
      /* a computer nation has no record: the war stands in the attacker's own, and it has no grace */
      const them = npc ? {} : record(foe), w = warOf(mine, uid, them, d, now, npc ? undefined : { foe: fadeStageOf(foe, holdFoe, now) });
      if (!w) return { ok: false, why: 'war' };
      if (w.surr) return { ok: false, why: 'surr' };
      if (w.g !== 'c' || w.offA || peaceBy(cw, uid, now)) return { ok: false, why: 'war' };
      if (shielded(them, now)) return { ok: false, why: 'grace' };
      sg = sieges.docs.find(s => { const x = s.data(); return x.st === 'on' && x.c === c && num(x.df) === num(them.founded) && now >= siegeReady(x, callerMs) && siegeStands(x, now, callerMs); }) || null;
      if (!sg) return { ok: false, why: 'siege' };
    }
    /* a raid takes no land, so it needs no siege */
    let cs = null;
    if (ctHit && (npc || !raidOf(mine, uid, record(foe), d, now, { foe: fadeStageOf(foe, holdFoe, now) }))) {
      cs = csq.docs.find(s => { const x = s.data(); return x.c === c && csgLive(x, now, callerMs) && now >= csgReady(x, callerMs); }) || null;
      if (!cs) return { ok: false, why: 'csiege' };
    }
    const drills = mineTr.docs.filter(s => { const T = s.data(); return T.k === 'drill' && trLive(T, now) && !trVoid(T, { [uid]: mine }); }).length;
    const rd = readiness(st.exists ? st.data() : {}, mine.policies || {}, now, drills, milReady(mine, now)), prev = st.exists ? st.data() : {};
    /* the readiness points master spies gave since the last battle (functions/war-rules.js spyGifts), up to the most it holds */
    const gf = spyGifts(record(px).intel, prev.gt, now);
    if (gf.k) rd.r = Math.min(rd.max, rd.r + gf.k);
    if (rd.r < 1) return { ok: false, why: 'ready', next: rd.at + (rd.g + 1) * rd.ms - now, gt: num(prev.gt) };
    /* the General Staff (functions/war-rules.js conqCapOf): no more conquests in any CONQ_WIN (21 hours) than the
       attacker's record allows, counted from this log (q) with CONQ_SLACK to spare, never stricter than the game */
    const lim = conqCapOf(mine, now), day = await tx.get(armyRef.collection('log').where('t', '>=', now - CONQ_WIN));
    if (day.docs.filter(s => s.get('q') === 1).length >= lim + CONQ_SLACK) return { ok: false, why: 'cap', cap: lim };
    /* what the defender can lose in a day, to all its attackers together (functions/ca-cap.js, #849): nothing where Citadel Ares 1
       is off, nor for a raid, which takes no land */
    const land = !npc && raidOf(mine, uid, record(foe), d, now, { foe: fadeStageOf(foe, holdFoe, now) }) ? null : await capAttack(tx, db, { u: uid, o: d, c, reg: myReg, parts: cwParts, now });
    if (land && land.until) return { ok: false, why: 'full', next: land.until - now };
    /* the odds: the attacker's own, within the game's bounds, and no better than its army, with its allies'
       help, could make them against the defender's, both as their last saves declared */
    /* an alliance is the server's (allyOf/, functions/alliances.js); one not yet moved there, its founder's record's */
    const al = alliances[0] || allianceOf(uid, mine);
    /* no battle while a non-aggression pact binds the two, or a pact binds their alliances: a side that means to fight
       ends it with notice or breaks it first (a nation founded again since it signed is not bound) */
    const recs = { [uid]: mine, ...(npc ? {} : { [d]: record(foe) }) };
    for (const t of [nap, drill]) if (t.exists && trLive(t.data(), now) && !trVoid(t.data(), recs)) return { ok: false, why: 'pact' };
    /* the recruits' pact (functions/recruit-rules.js): a recruit and its recruiter fight no battle for a month */
    if (!npc && (rcPactUntil(rcU, d, now) || rcPactUntil(rcD, uid, now))) return { ok: false, why: 'rcpact' };
    /* a pact between any alliance of the attacker's and any of the defender's */
    const mineAl = ixAll(ixs[0]).length ? ixAll(ixs[0]) : al ? [al] : [], theirs = ixAll(dIx).filter(a => !mineAl.includes(a));
    if (mineAl.length && theirs.length) {
      for (const as of await tx.getAll(...mineAl.map(a => db.doc('alliances/' + a)))) {
        const rel = as.exists ? as.get('rel') : null;
        if (rel && typeof rel === 'object' && theirs.some(b => alRelLive(rel[b], now))) return { ok: false, why: 'pact' };
      }
    }
    let att = army(me);
    rest.forEach((s, i) => { if (!apart && al && (alliances[i + 1] || allianceOf(help[i], record(s))) === al) att += 0.5 * army(s); });
    /* joint training broken in the last month: the side that was let down fights the breaker 10% the stronger */
    let def = !npc ? army(foe) : sg ? npcDefence(d, now) : 0;
    const DB = drill.exists ? drill.data() : null;
    if (DB && DB.st === 'broken' && now - (Number(DB.bt) || 0) < TR_RECORD && !trVoid(DB, recs)) {
      if (DB.by === d) att *= 1 + TR_FX.drill.edge; else if (DB.by === uid) def *= 1 + TR_FX.drill.edge;
    }
    /* an attacker whose record declares no army is not fought at all. No nation's army is 0: its last save left the number
       out, and the battle was then lost at 0% with a readiness point spent (VIT-T9J6H, 25 Dec 2026). The game saves the
       nation again with its army, and asks once more (attack) */
    if (def > 0 && !(army(me) > 0)) return { ok: false, why: 'army' };
    /* held to the armies whenever the defender has one */
    const cap = def > 0 ? Math.min(P_MAX, TILT * att / (TILT * att + def)) : P_MAX;
    const p = Math.min(P_MAX, Math.max(P_MIN, data.p)), pe = Math.min(p, cap);
    const roll = crypto.randomInt(0, 1e6) / 1e6, win = roll < pe;
    /* roll: the dice, for the game's battle report (war, round three) */
    const out = { ok: true, win, t: now, w, d, p: Math.round(pe * 1e4) / 1e4, r: rd.r - 1, roll: Math.round(roll * 1e4) / 1e4 };
    const sign = text => crypto.sign('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
    if (win) { out.s = sign(sealText(uid, c, now, w)); out.s2 = sign(sealText2(uid, c, now, w, d)); }
    if (win && sg && npc) {
      /* a computer nation falls with its capital, for good (functions/npc-falls.js): its government goes nowhere. Each of the
         others in the region rolls the dice on whether to condemn it */
      const dn = str(NPC.get(d).name), cd = condemners(myReg, d, falls), doc = { ...sg.data(), st: 'fell', ft: now, foes: [uid], m: npcMemorial(d, now), cd };
      npcFallPut(tx, db, myReg, falls, d, { t: now, by: uid, an: str(mine.name), dn, id: sg.id, cd });
      tx.set(sg.ref, doc);
      Object.assign(out, { fell: true, id: sg.id, doc });
    } else if (win && sg) {
      const them = record(foe);
      /* the capitals it lost before (this nation as founded now), oldest first */
      const prior = capitalsLost(besieged.docs.map(s => s.data()), them);
      const occ = Array.isArray(data.occ) ? data.occ.filter(x => typeof x === 'string' && x.length <= 16).slice(0, 300) : [];
      const next = successor(them, { prior, occ, now });
      let doc;
      if (next) {
        /* the capital has fallen, and the government moves to its biggest city: the war goes on */
        const cs = Array.isArray(them.cities) ? them.cities : [], ci = capitalId(them, prior);
        doc = { ...sg.data(), st: 'fell', ft: now, ni: next.id.slice(0, 16), nn: str(next.nm), ci: String(ci).slice(0, 16), cb: builtKeys(cs.find(c => c && c.id === ci), now) };
        Object.assign(out, { fell: true, id: sg.id, doc, _word: { kind: 'moved', to: d, by: str(mine.name), nation: str(them.name), capital: str(sg.get('cn') || them.capital), nn: doc.nn } });
      } else {
        /* the capital has fallen, and with it the nation: the siege says so, with the fallen nation's enemies, whose
           conquests stay theirs, and what the nation was (m), for its monument */
        const foes = [...new Set([uid, ...Object.keys(them.wars || {}).filter(isId)])].slice(0, 40);
        doc = { ...sg.data(), st: 'fell', ft: now, foes, m: memorial(them) };
        Object.assign(out, { fell: true, id: sg.id, doc, _word: { to: d, by: str(mine.name), nation: str(them.name), capital: str(sg.get('cn') || them.capital) } });
      }
      tx.set(sg.ref, doc);
    }
    tx.set(armyRef, { r: rd.r - 1, at: rd.r >= rd.max ? now : rd.at + rd.g * rd.ms, n: (prev.n || 0) + 1, w: (prev.w || 0) + (win ? 1 : 0), last: now, ...(gf.gt ? { gt: gf.gt } : {}) });
    /* q: a battle won that took land (not a raid), for the day's count above */
    const took = win && (npc || !raidOf(mine, uid, recs[d], d, now, { foe: fadeStageOf(foe, holdFoe, now) }));
    if (took && land) capTook(tx, db, land, { u: uid, o: d, c, now });
    /* the city taken: its siege is over */
    if (took && cs) tx.set(cs.ref, { ...cs.data(), st: 'took', tt: now });
    /* people of the place (functions/people-rules.js): the people living on a player's hex go with it, as many as the
       attacker's game counted and the defender's record allows, sealed so every game subtracts the same */
    if (took && !npc && typeof data.pp === 'number') { const pp = ppHeld(recs[d], c, data.pp, now, !!sg); if (pp > 0) { out.pp = pp; out.s3 = sign(ppText(uid, c, now, d, pp)); } }
    /* sg: the siege that fell with it, for the same attack asked again (k, above) */
    tx.set(logRef, { d, c, p: data.p, pe, cap, roll, win, t: now, ...(out.pp ? { pp: out.pp } : {}), ...(w ? { ally: w } : {}), ...(took ? { q: 1 } : {}), ...(out.fell ? { sg: sg.id } : {}) });
    /* and on the score of their war (#844), which is over when the nation itself has fallen */
    if (cwParts) {
      const drop = x => dueDrop(tx, db, x);
      /* and a line in their war channel (#847), which closes when one of the two has fallen */
      chanFought(tx, db, cw, { u: uid, foe: d, c, win, took, gone: out.fell && !out.doc.ni, reg: myReg, parts: cwParts, now });
      if (out.fell && !out.doc.ni) warGone(tx, db, cw, now, e => dueAdd(tx, db, { reg: myReg, parts: cwParts, now, ...e }), drop);
      else warBattle(tx, db, cw, { u: win ? uid : d, t: now, c, took }, now, e => dueAdd(tx, db, { reg: myReg, parts: cwParts, now, ...e }), drop);
    }
    return out;
  });
}

/* lay siege to a capital (war, round two): see the top of this file. A computer nation's too since 31 December 2026
   (functions/npc-falls.js): it has no record, so the page names its capital, and nobody is told */
async function siege(uid, data) {
  const db = getFirestore();
  const who = await identity(uid);
  const d = data.d, c = data.c;
  if (d === EXILE_ID && await refreshExileNPC()) syncNPCTable();
  const npc = isId(d) && NPC.has(d), other = npc ? uid : d;
  if (!isId(d) || d === uid || (d.startsWith('npc-') && !npc) || !Number.isInteger(c) || c < 0 || c > 1e6)
    throw new HttpsError('invalid-argument', 'A siege needs a nation and its capital.');
  const r = await db.runTransaction(async tx => {
    const [me, foe, ban, modMe, modFoe, holdFoe] = await tx.getAll(db.doc('nations/' + uid), db.doc('nations/' + other), db.doc('bans/' + uid), db.doc('mod/' + uid), db.doc('mod/' + other), db.doc('fadeHold/' + other));
    /* every siege of d, by anyone: a fall that ended it, the capitals it moved to since, and this nation's own siege */
    const q = await tx.get(db.collection('sieges').where('d', '==', d));
    const falls = npc ? npcFallsOf(await tx.get(npcFallsRef(db, NPC.get(d).reg))) : {};
    if (ban.exists) return { ok: false, why: 'banned' };
    if (!me.exists) return { ok: false, why: 'nation' };
    if (modMe.get('hidden') === true || (!npc && modFoe.get('hidden') === true)) return { ok: false, why: 'hidden' };
    const myReg = me.get('reg') || 'meridian';
    if (npc ? NPC.get(d).reg !== myReg || falls[d] : !foe.exists || (foe.get('reg') || 'meridian') !== myReg) return { ok: false, why: 'gone' };
    if (npc && ![null, c].includes(npcCapital(d))) return { ok: false, why: 'capital' };
    const rs = await tx.get(db.doc('regionStatus/' + myReg));
    if (regionClosed(rs, myReg)) return { ok: false, why: !rs.exists || rs.get('mode') === 'coming_soon' ? 'coming_soon' : 'maintenance' };
    if (!npc && fadeOff(foe, holdFoe, Date.now())) return { ok: false, why: 'fade' };
    await eligibility(tx, who, { linked: false });
    const mine = record(me), them = npc ? {} : record(foe), now = Date.now(), w = warOf(mine, uid, them, d, now, npc ? undefined : { foe: fadeStageOf(foe, holdFoe, now) });
    /* the siege stands a day of its region's own time, which is six hours of the Forbidden Reach's (part 0, PR 9a) */
    if (!npc && !who.registered && !them.wars?.[uid]) refuse('registration_required', 'A Registered Nation is required for offensive wars against players.');
    const cw = await warRead(tx, db, myReg, uid, d);
    if (!w || w.surr || w.g !== 'c' || w.offA || peaceBy(cw, uid, now) || warDone(cw, mine, uid, them, d, now)) return { ok: false, why: 'war' };
    if (shielded(them, now)) return { ok: false, why: 'grace' };
    const still = await pauseNo(db, myReg, now) || ceaseNo(cw, now);
    if (still) return still;
    const wait = npc ? 0 : await bareWait(tx, db, uid, mine, d, now, them);
    if (wait) return { ok: false, why: 'wait', next: wait - now };
    const df = num(them.founded);
    for (const s of q.docs) {
      const x = s.data();
      if (num(x.df) !== df) continue;
      /* fallen with its last capital: gone; a capital it lost before (ni: where the government moved) is no bar */
      if (x.st === 'fell') { if (typeof x.ni !== 'string') return { ok: false, why: 'gone' }; continue; }
      /* this nation's siege of the same capital, still standing */
      if (x.a === uid && x.st === 'on' && x.c === c && siegeStands(x, now, callerMs)) return { ok: true, t: x.t, id: s.id, doc: x, again: true };
    }
    /* the capital's name: the city the government last moved to, while its record still names the old one */
    const cn = str(npc ? data.cn : capitalName(them, capitalsLost(q.docs.map(s => s.data()), them)));
    const id = `${uid}_${d}_${now}`, doc = { reg: myReg, a: uid, d, c, t: now, st: 'on', an: str(mine.name), dn: str(npc ? NPC.get(d).name : them.name), df, cn, ed: siegeDefence(them, c, now, callerMs) };
    tx.set(db.doc('sieges/' + id), doc);
    if (npc) return { ok: true, t: now, id, doc };
    return { ok: true, t: now, id, doc, _word: { to: d, by: doc.an, nation: doc.dn, capital: doc.cn, at: siegeReady(doc, callerMs) } };
  });
  if (r && r._word) { const w = r._word; delete r._word; try { await warWord(db, w.to, 'siege', w); } catch (e) { /* the game shows it anyway */ } }
  return r;
}

/* city sieges (7 December 2026; functions/war-rules.js): lay siege to a city of nation d (a player or a computer nation)
   on hex c, which holds p million people as the attacker's game counts them, in a war with d that is not a raid.
   -> {ok: true, id, doc, again?} or {ok: false, why}: 'war', 'raid', 'grace', 'many' (CSG_MAX_ON standing), and the
   battle's 'banned', 'nation', 'hidden', 'gone', 'fade', 'coming_soon', 'maintenance'. The same city's siege still
   standing is the answer (again). This nation's sieges more than three days old are cleared.
   csiegeAdj({id, m}): the forced edict's answer, once, before the siege is ready: m 0.5 hastens it, 1.5 draws it out
   -> {ok: true, id, doc, again?} or {ok: false, why: 'gone' | 'late'}.
   csieges/{a}_{d}_{c}_{t} {reg, a, d, c, t, ms, p, st: 'on'|'took', an, dn, cn, m?, mt?, tt?} */
async function csiege(uid, data) {
  const db = getFirestore();
  const who = await identity(uid);
  const d = data.d, c = data.c, p = data.p;
  if (!isId(d) || d === uid || !Number.isInteger(c) || c < 0 || c > 1e6 || typeof p !== 'number' || !isFinite(p) || p < 0 || p > 1e5)
    throw new HttpsError('invalid-argument', 'A siege needs a nation, a city and its people.');
  if (d === EXILE_ID && await refreshExileNPC()) syncNPCTable();
  const npc = NPC.has(d), other = npc ? uid : d;
  return db.runTransaction(async tx => {
    const [me, ban, modMe, foe, modFoe, holdFoe] = await tx.getAll(db.doc('nations/' + uid), db.doc('bans/' + uid), db.doc('mod/' + uid),
      db.doc('nations/' + other), db.doc('mod/' + other), db.doc('fadeHold/' + other));
    const q = await tx.get(db.collection('csieges').where('a', '==', uid));
    const falls = npc ? npcFallsOf(await tx.get(npcFallsRef(db, NPC.get(d).reg))) : {};
    if (ban.exists) return { ok: false, why: 'banned' };
    if (!me.exists) return { ok: false, why: 'nation' };
    if (modMe.get('hidden') === true || (!npc && modFoe.get('hidden') === true)) return { ok: false, why: 'hidden' };
    const myReg = me.get('reg') || 'meridian';
    if (npc ? NPC.get(d).reg !== myReg || falls[d] : !foe.exists || (foe.get('reg') || 'meridian') !== myReg)
      return { ok: false, why: 'gone' };
    const rs = await tx.get(db.doc('regionStatus/' + myReg));
    if (regionClosed(rs, myReg)) return { ok: false, why: !rs.exists || rs.get('mode') === 'coming_soon' ? 'coming_soon' : 'maintenance' };
    const now = Date.now();
    if (!npc && fadeOff(foe, holdFoe, now)) return { ok: false, why: 'fade' };
    await eligibility(tx, who, { linked: false });
    const mine = record(me), them = npc ? {} : record(foe), stages = npc ? undefined : { foe: fadeStageOf(foe, holdFoe, now) };
    if (!npc && !who.registered && !them.wars?.[uid]) refuse('registration_required', 'A Registered Nation is required for offensive wars against players.');
    const w = warOf(mine, uid, them, d, now, stages);
    const cw = await warRead(tx, db, myReg, uid, d), still = await pauseNo(db, myReg, now) || ceaseNo(cw, now);
    if (!w || w.surr || warDone(cw, mine, uid, them, d, now)) return { ok: false, why: 'war' };
    if (still) return still;
    if (!npc && raidOf(mine, uid, them, d, now, stages)) return { ok: false, why: 'raid' };
    if (!npc && shielded(them, now)) return { ok: false, why: 'grace' };
    const wait = npc ? 0 : await bareWait(tx, db, uid, mine, d, now, them);
    if (wait) return { ok: false, why: 'wait', next: wait - now };
    let on = 0;
    for (const s of q.docs) {
      const x = s.data();
      if (csgLive(x, now, callerMs)) { if (x.d === d && x.c === c) return { ok: true, id: s.id, doc: x, again: true }; on++; }
      else if (now - num(x.t) > callerMs(3 * 86400000)) tx.delete(s.ref);
    }
    if (on >= CSG_MAX_ON) return { ok: false, why: 'many' };
    const rc = Array.isArray(them.cities) ? them.cities.find(x => x && x.c === c) : null;
    const id = `${uid}_${d}_${c}_${now}`;
    /* ms is the siege's own length, a span of this region's time: the Reach waits a quarter of it (part 0, PR 9a) */
    const doc = { reg: myReg, a: uid, d, c, t: now, ms: csgMs(p), p: Math.round(p * 1e4) / 1e4, st: 'on', an: str(mine.name), dn: str(npc ? data.dn : them.name), cn: str(data.cn) || str(rc && rc.nm) };
    tx.set(db.doc('csieges/' + id), doc);
    return { ok: true, id, doc };
  });
}
async function csiegeAdj(uid, data) {
  const db = getFirestore();
  const id = data.id, m = data.m;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{3,200}$/.test(id) || !CSG_MULTS.includes(m)) throw new HttpsError('invalid-argument', 'A siege, and how to change it.');
  return db.runTransaction(async tx => {
    const s = await tx.get(db.doc('csieges/' + id));
    if (!s.exists || s.get('a') !== uid) return { ok: false, why: 'gone' };
    const x = s.data(), now = Date.now();
    if (CSG_MULTS.includes(x.m)) return { ok: true, id, doc: x, again: true };
    if (x.st !== 'on' || now >= csgReady(x, callerMs)) return { ok: false, why: 'late' };
    const doc = { ...x, m, mt: now };
    tx.set(s.ref, doc);
    return { ok: true, id, doc };
  });
}

/* landing parties (27 November 2026, game/edictum.html "landing parties and colonies"). A hostile landing is sent in a
   war of conquest: 'landing' checks that war, as a siege does, and tells the defender right away (a notification, and
   a war letter for a player who takes them), so it can dig in on the beaches before the boats come in at `at`, 12 to
   24 hours away. A peaceful landing may come ashore on the coast of a nation not played for LND_AWAY: 'abandon'
   checks the time of its last save and seals the hex as a conquest with w LND_AB, which the game's map accepts
   without a war (the server knows no map: the game checks that d held the hex, as it does for every sealed conquest) */
const LND_NOTICE_MIN = 12 * 3600000 - 120000, LND_NOTICE_MAX = 24 * 3600000 + 120000, LND_AWAY = 14 * 86400000, LND_AB = '~abandoned', LND_FADE = '~fade';
const lndLastSave = s => { const ts = s.get('ts'); return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : s.updateTime ? s.updateTime.toMillis() : Date.now(); };
/* dormant decay (functions/fade-rules.js): the fade clock of a nation from its saved record, the server's time of its last
   save and an admin's hold (fadeHold/{uid} {u}); fadeOff when it has been Neglected (FADE.neglect, 25 days) and is not yet asleep */
function fadeOf(snap, hold, now) { return snap && snap.exists ? fadeClock(record(snap), lndLastSave(snap), fadeHoldOf(hold), now) : null; }
function fadeOff(snap, hold, now) { const c = fadeOf(snap, hold, now); return !!c && !c.held && c.d >= FADE.neglect && now < c.dz; }
/* the stage a nation has faded to, for the wait on a peace offer it leaves unanswered (functions/war-rules.js
   peaceWaitMs). The nation asking counts as active: it is playing this very moment. */
function fadeStageOf(snap, hold, now) { return fadeStage(fadeOf(snap, hold, now), now); }
async function lndPair(uid, d) {
  const db = getFirestore();
  const [me, foe, ban, modMe, modFoe] = await db.getAll(db.doc('nations/' + uid), db.doc('nations/' + d), db.doc('bans/' + uid), db.doc('mod/' + uid), db.doc('mod/' + d));
  if (ban.exists) return { why: 'banned' };
  if (!me.exists) return { why: 'nation' };
  if (modMe.get('hidden') === true || modFoe.get('hidden') === true) return { why: 'hidden' };
  const myReg = me.get('reg') || 'meridian';
  if (!foe.exists || (foe.get('reg') || 'meridian') !== myReg) return { why: 'gone' };
  const rs = await db.doc('regionStatus/' + myReg).get();
  if (regionClosed(rs, myReg)) return { why: !rs.exists || rs.get('mode') === 'coming_soon' ? 'coming_soon' : 'maintenance' };
  return { me, foe };
}
async function landing(uid, data) {
  const db = getFirestore();
  const who = await identity(uid);
  const d = data.d, c = data.c, at = data.at;
  if (!isId(d) || d === uid || d.startsWith('npc-') || !Number.isInteger(c) || c < 0 || c > 1e6 || typeof at !== 'number' || !isFinite(at))
    throw new HttpsError('invalid-argument', 'A landing needs a nation, a hex and a time.');
  const P = await lndPair(uid, d);
  if (P.why) return { ok: false, why: P.why };
  const holdFoe = await db.doc('fadeHold/' + d).get();
  if (fadeOff(P.foe, holdFoe, Date.now())) return { ok: false, why: 'fade' };
  await db.runTransaction(tx => eligibility(tx, who, { linked: false }));
  const mine = record(P.me), them = record(P.foe), now = Date.now(), w = warOf(mine, uid, them, d, now, { foe: fadeStageOf(P.foe, holdFoe, now) });
  if (!who.registered && !them.wars?.[uid]) refuse('registration_required', 'A Registered Nation is required for offensive wars against players.');
  const cw = await warRead({ get: r => r.get() }, db, P.me.get('reg') || 'meridian', uid, d), still = await pauseNo(db, P.me.get('reg') || 'meridian', now) || ceaseNo(cw, now);
  if (!w || w.surr || w.g !== 'c' || w.offA || peaceBy(cw, uid, now) || warDone(cw, mine, uid, them, d, now)) return { ok: false, why: 'war' };
  if (shielded(them, now)) return { ok: false, why: 'grace' };
  if (still) return still;
  const wait = await bareWait(db, db, uid, mine, d, now, them);
  if (wait) return { ok: false, why: 'wait', next: wait - now };
  if (at - now < LND_NOTICE_MIN || at - now > LND_NOTICE_MAX) return { ok: false, why: 'time' };
  try { await warWord(db, d, 'landing', { by: str(mine.name), nation: str(them.name), capital: str(data.cn, 60), at }); } catch (e) { /* the game shows it anyway */ }
  return { ok: true, t: now };
}
async function abandon(uid, data) {
  const db = getFirestore();
  const who = await identity(uid);
  const d = data.d, c = data.c;
  if (!isId(d) || d === uid || d.startsWith('npc-') || !Number.isInteger(c) || c < 0 || c > 1e6)
    throw new HttpsError('invalid-argument', 'A landing needs a nation and a hex.');
  const key = await signingKey();
  const P = await lndPair(uid, d);
  if (P.why) return { ok: false, why: P.why };
  await db.runTransaction(tx => eligibility(tx, who, { linked: false }));
  const now = Date.now(), last = lndLastSave(P.foe), hold = await db.doc('fadeHold/' + d).get();
  /* k 'fade': a hex of a nation Neglected for FADE.neglect days, taken over beside the taker's land (dormant decay); the
     game checks the hex and the land beside it, as it checks every sealed conquest */
  const fade = data.k === 'fade', w = fade ? LND_FADE : LND_AB, F = fadeOf(P.foe, hold, now);
  if (F && F.held) return { ok: false, why: 'active' };
  if (fade ? !F || F.d < FADE.neglect || now >= F.dz : now - last < LND_AWAY) return { ok: false, why: 'active', ...(fade ? {} : { next: last + LND_AWAY - now }) };
  const sign = text => crypto.sign('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  if (fade) try { await fadeWord(db, d, { title: 'The neighbours are moving your fences', body: `Settlers from ${str(record(P.me).name, 60) || 'next door'} have taken over land on your border while nobody was minding it. One visit stops it.` }, 20 * 3600000); } catch (e) { /* the page says it anyway */ }
  return { ok: true, t: now, w, d, s: sign(sealText(uid, c, now, w)), s2: sign(sealText2(uid, c, now, w, d)) };
}

async function forget(uid) {
  const db = getFirestore();
  if ((await db.doc('nations/' + uid).get()).exists) return { ok: false, why: 'nation' };
  /* dormant decay: a hold on its clock and the time it was last told, for a nation that is gone */
  await Promise.all(['fadeHold/', 'fadeNote/'].map(c => db.doc(c + uid).delete().catch(() => {})));
  const ref = db.doc('armies/' + uid);
  await db.recursiveDelete(ref);
  /* its army ledger (functions/ca-ledger.js, #789) and its forces and public summary (functions/ca-forces.js, #790): a
     nation founded again starts with none */
  /* first the wars it leaves: they are over, and the divisions of the nations it fought go home (functions/ca-quit-leave.js, #851) */
  await quitForget(db, uid).catch(e => console.warn('ca-quit', String(e && e.message).slice(0, 200)));
  /* and what it asked of others, or others of it: an offer goes back to who made it (functions/ca-ask-due.js, #927) */
  await askForget(db, uid).catch(e => console.warn('ca-ask', String(e && e.message).slice(0, 200)));
  await ledgerForget(db, uid);
  await forcesForget(db, uid);
  const account = await db.doc('accountIdentity/' + uid).get();
  if (account.get('recoveryHash')) await db.doc('guestRecovery/' + account.get('recoveryHash')).delete();
  /* hw stays: the population a new record on this account may start from (functions/civic.js, createCap) */
  if (account.exists) await account.ref.set({ generation: account.get('generation') || '', recoveryIssued: !!(account.get('recoveryIssued') || account.get('recoveryHash')), ...(account.get('hw') ? { hw: account.get('hw') } : {}) });
  await db.recursiveDelete(db.doc('nationPermits/' + uid));
  const [proposals, votes] = await Promise.all(['proposals','votes'].map(c => db.collectionGroup(c).where('uid','==',uid).get()));
  /* the Book of Resolutions keeps each member's vote and reason (functions/civic.js, bookEntry): this account's go */
  const books = await Promise.all(worldRegions().map(r => db.collection('assemblyRegions/' + r.id + '/asmBook').where('vu', 'array-contains', uid).get()));
  const writer = db.bulkWriter();
  worldRegions().forEach(r => writer.delete(db.doc('assemblyRegions/' + r.id + '/actors/' + uid)));
  proposals.docs.concat(votes.docs).forEach(s => writer.delete(s.ref));
  for (const q of books) for (const s of q.docs) writer.update(s.ref, new FieldPath('vm', uid), FieldValue.delete(), new FieldPath('vx', uid), FieldValue.delete(), new FieldPath('vb', uid), FieldValue.delete(), 'vu', FieldValue.arrayRemove(uid));
  await writer.close();
  /* the World Assembly Council (functions/council.js): its seat record, its pacing, its name on the agenda */
  await wacForget(db, uid);
  /* the regions' symbols (functions/region-symbols.js): its suggestion and its vote */
  await symForget(db, uid, worldRegions().map(r => r.id));
  return { ok: true };
}

/* one vCPU serves up to 80 battles at once (a smaller share of one serves a single request); KEY, the only state
   kept between requests, is the same key for all of them in one database. Run in its caller's context (functions/db.js) */
export const referee = onCall({ region: REGION, minInstances: WARM, maxInstances: 20, cpu: 1, memory: '512MiB', concurrency: 80, timeoutSeconds: 20 }, inCaller(async req => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');
  const db = getFirestore(), data = req.data && typeof req.data === 'object' ? req.data : {};
  // the ship-dark gate (functions/ca-gate.js): an op of Operation Citadel Ares is refused outside the Forbidden Reach while
  // its part is off; any other op reads nothing here
  await caGateOp(db, req.auth, data.op);
  // functions/pace.js: battles are held back by readiness anyway; forgetting (many deletes and queries) is rare
  if (data.op === 'battle') {
    pace([['rb:' + uid, 60, 1], ...ipRule(req, 'ri', 300, 10)]);
    const r = await battle(uid, data);
    if (r && r._word) { const w = r._word; delete r._word; try { await warWord(db, w.to, w.kind || 'fell', w); } catch (e) { /* told in the game anyway */ } }
    /* a computer nation has just fallen: what was still running with it ends (functions/npc-sweep.js) */
    if (r && r.fell && !r.again && NPC.has(data.d)) await npcSweep(db, data.d);
    return r;
  }
  if (data.op === 'siege') { pace([['rs:' + uid, 10, 1 / 60]]); return siege(uid, data); }
  if (data.op === 'csiege') { pace([['rq:' + uid, 20, 1 / 20]]); return csiege(uid, data); }
  if (data.op === 'csiegeAdj') { pace([['rj:' + uid, 20, 1 / 20]]); return csiegeAdj(uid, data); }
  if (data.op === 'forget') { pace([['rf:' + uid, 3, 1 / 60]]); return forget(uid); }
  if (data.op === 'landing') { pace([['rl:' + uid, 6, 1 / 600]]); return landing(uid, data); }
  if (data.op === 'abandon') { pace([['ra:' + uid, 10, 1 / 60]]); return abandon(uid, data); }
  /* Citadel Ares (functions/ca-resolver.js, #792): a player's page asks for what has fallen due in its region, as the tick
     does; the gate above refuses it outside the Forbidden Reach while ca1 is off */
  if (data.op === 'caResolve') {
    pace([['rr:' + uid, 20, 1 / 5]]);
    const reg = await caRegionOf(db, req.auth);
    if (!reg) return { ok: false, why: 'nation' };
    const r = await resolveRegion(db, reg, { by: 'u:' + uid });
    /* a look at a march (#856) is not counted, nor a warning held back (#859): a nation that asks all the time must not learn
       that one is near, or that another nation was warned; nor an army on friendly land (#925), which is its host's to know,
       nor a passage that is over (#927), which two nations alone know of */
    return { ok: true, n: r.ev.filter(e => e.k !== 'warn' && e.k !== 'tell' && e.k !== 'pass' && e.k !== 'ask').length, runs: r.runs, more: r.more };
  }
  /* free cities (functions/free-cities.js) */
  if (data.op === 'fc') {
    pace([['rc:' + uid, 20, 1 / 30]]);
    const r = await freeCity(db, uid, data, { record, regOf: s => s.get('reg') || 'meridian' });
    /* a city of a fading nation broke away: its founder hears of it (dormant decay) */
    if (data.k === 'revolt' && r && r.ok && r.doc && r.doc.from) try { await fadeWord(db, r.doc.from, { title: `${r.doc.nm} has broken away`, body: `With no word from its government for weeks, ${r.doc.nm} has declared itself the ${r.doc.ti} ${r.doc.nm}. Come back before more cities follow.` }); } catch (e) { /* the game shows it anyway */ }
    return r;
  }
  throw new HttpsError('invalid-argument', 'Unknown request.');
}));
