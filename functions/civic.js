import { HttpsError } from 'firebase-functions/v2/https';
import { onCall } from './callable.js';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getFirestore, inCaller, perDb, dbName, FR_DB, inFr } from './db.js';
import { WARM } from './warm.js';
import { getAuth } from 'firebase-admin/auth';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { conqSave } from './conq-keep.js';
import { deflateNation, sizeMark, NATION_PACKED, NATION_CHARS, HALF_CHARS } from './nationtext.js';
import { identity, eligibility, nationJSON, refuse, registered, regionMessage, regionClosed, refuseBannedIdentity, DAY } from './eligibility.js';
import { rcPactUntil } from './recruit-rules.js';
import { cabinetAffinity } from './affinity.js';
import { assemblyEngine } from './assembly-engine.js';
import { DH_ASM_EVENT, DH_ASM_TARGET, dhaluunClosingReply } from './dhaluun-assembly.js';
import {prepareExileOutcome,writeExileOutcome} from './haalesh-exile.js';
import {EXILE_ID,refreshExileNPC} from './exile-npc.js';
import { chatDelegates, keptChair } from './chat-delegates.js';
import { council, isCouncilOp, wacNote } from './council.js';
import DATA from './civic-data.json' with { type: 'json' };
import { cbTopic, cbReply, cbEdit, cbDelete, cbMod, cbPost, cbFollow, cbReact, cbSig, cbSeen, cbVote, cbSupport, cbAnswer, cbDeal, TEAM_OK, asTeam, teamMark, rmbParent, rmbReact, cbCounted } from './board.js';
import { alliance, isAllianceOp, syncNPCTable } from './alliances.js';
import { almEvents, isAlmEvOp } from './almanac-events.js';
import { foreign, isFaOp } from './diplomacy.js';
import { treaty, isTreatyOp } from './treaties.js';
import { frScenario, isFrScenarioOp } from './fr-scenario.js';
import { border, isBorderOp } from './borders.js';
import { certamenOp, isCertamenOp } from './certamen.js';
import { isSymOp, regionSymbols } from './region-symbols.js';
import { parPariOp, isParPariOp } from './parpari.js';
import { ppCrateNew, ppCrateKeep, ppRecord, ppLapisUp, ppThemeNew, ppThemeKeep, ppHonoursNew, ppHonoursKeep, ppRungNew, ppRungKeep } from './parpari-core.js';
import { flagUpOp, isFlagUpOp } from './flagup.js';
import { pace, ipRule, ipOf } from './pace.js';
import { spaceKeep, spaceText } from './space-keep.js';
import { cityKeep, cityKept } from './city-keep.js';
import { emSettle } from './embassy-rules.js';
import { regionOnline } from './presence.js';
import { regionChat, isRegionChatOp } from './regionchat.js';
import { gifs, isGifOp } from './gifs.js';
import { ambassador, isAmbOp } from './ambassador.js';
import { mentors, isMtOp } from './mentors.js';
import { looks, isLookOp } from './looks.js';
import { newcomers, isNwOp } from './newcomers.js';
import { roleplay, isRoleplayOp } from './roleplay.js';
import { rpMover, isRpMoveOp, rpGate, rpLanded } from './roleplay-move.js';
import { supply, isSupplyOp } from './supply.js';
import { land, isLandOp } from './land.js';
import { venture, isVentureOp } from './ventures.js';
import { gateway, isGatewayOp } from './gateway.js';
import { caBaseOp, caBaseUpOp, isBaseOp } from './ca-bases.js';
import { caBldOp } from './ca-base-bld.js';
import { caDivOp, isDivOp } from './ca-divisions.js';
import { caReadyOp, isReadyOp } from './ca-ready.js';
import { caBaseMoveOp, isMusterOp } from './ca-muster-day.js';
import { caStandOp, isStandOp } from './ca-stand.js';
import { caLeaveOp, isLeaveOp, leaveSave } from './ca-leave.js';
import { caCmdOp, isCmdOp } from './ca-cmd.js';
import { caMarchOp, isMarchOp } from './ca-march.js';
import { caOddsOp, isOddsOp } from './ca-odds.js';
import { caSpyOp, isSpyOp, spyNote, spySaves } from './ca-spy.js';
import { caWarnMeOp, isWarnMeOp } from './ca-warn-tell.js';
import { caPlanAny, isPlanOp } from './ca-plan.js';
import { caPhaseAny, isPhaseOp } from './ca-phase.js';
import { caSectionOp, isSectionOp } from './ca-section.js';
import { caPowerOp, grownNote, grownRead, isPowerOp } from './ca-power.js';
import { CASUS_SEE, begunTell, caCasusOp, casusWarNote, casusWars, isCasusOp } from './ca-casus.js';
import { pauseSave } from './ca-pause.js';
import { caCeaseOp, isCeaseOp } from './ca-cease.js';
import { caPeaceOp, isPeaceOp } from './ca-peace.js';
import { caAskOp, isAskOp } from './ca-ask.js';
import { caMuteOp, isMuteOp } from './ca-chan-mute.js';
import { warSaves, warSavesNote } from './ca-war.js';
import { moveHeld } from './ca-quit-leave.js';
import { caOrderAny, isOrderOp } from './ca-order.js';
import { caRefitAny, isRefitOp } from './ca-refit.js';
import { caDrillOp, isDrillOp } from './ca-drill.js';
import { caSiegeOp, isSiegeOp } from './ca-siege.js';
import { market, isMarketOp } from './market.js';
import { riddle, isRiddleOp } from './riddles.js';
import { isServerPageOp, serverPageOp, spRules } from './server-pages.js';
import { isMarkOp, markOp } from './region-marks.js';
import { isServerStepOp, serverStepOp, soonOf, stepsSave } from './server-steps.js';
import { colloquium, isColloquiumOp } from './colloquium.js';
import { xmSettle, xmNowMs } from './xmas-rules.js';
import { rsSettle } from './research-rules.js';
import { bqSettle, bqClubAt, BQ_BASE } from './build-rules.js';
import { anSettle, anNeedsClub, anNeedsPiece, anRecSettle } from './anthem-rules.js';
import { efoCfg, efoRoom, efoFound, efoRefuseFull, efoSalt } from './efo.js';
import { caGateOp, caHoldSave, caParts } from './ca-gate.js';
import { fallList, npcFallsRef } from './npc-falls.js';
import { frCredit, callerNow, callerMs } from './forbidden.js';
import { frGiven } from './forbidden-tools.js';

const regions = new Set(DATA.regions.map(r => r.id));
/* The region a save may name (docs/forbidden-reach.md; part 0, PR 5). The real world's regions for a real caller; the
   Forbidden Reach alone for one of its test accounts, whose every call reads and writes the forbidden database
   (functions/db.js: isTestCaller picks it from the caller's verified token, never from what the request sends). So a
   real account's save naming forbidden is refused, and a test account's save naming a real region is refused. The
   rules say the same thing in each database: region() in firestore.rules lists every real region and never
   forbidden, and firestore.forbidden.rules lists forbidden alone. */
const FR_REG = (DATA.hidden && DATA.hidden.id) || '';
// Chat must validate against the caller's own world, without adding the private region to the real world's list.
const reachRegions = new Set(FR_REG ? [FR_REG] : []);
const saveRegion = (db, reg) => dbName(db) === FR_DB ? !!FR_REG && reg === FR_REG : regions.has(reg);
/* The region a call may name, from the caller's own world (part 0, PR 8c): the real ones for a real caller, the
   Forbidden Reach alone for one of its test accounts, whose every call reads and writes that region's database. The
   same rule as saveRegion above, which has a database in hand to tell by rather than the call's own context. */
const ownRegion = reg => inFr() ? !!FR_REG && reg === FR_REG : regions.has(reg);
const statKeys = Object.keys(DATA.regions[0].npcs[0].s);
const savedStats = n => Object.fromEntries(statKeys.map(k=>[k,Number.isFinite(n.s?.[k])?Math.max(0,Math.min(100,n.s[k])):50]));
/* The computer nations of the caller's world (part 0, PR 6). Two tables, as functions/alliances.js has: the real
   regions', which every real call sees, and the Forbidden Reach's own. A test account of the Reach reads and writes that
   region's database (functions/db.js, inFr), and only such a caller is ever told of its computer nations. add() is the
   exiles of Haalesh, settled in Cloudspine while the server runs (refreshExileNPC): the real world's alone. */
const FR_NPCS = DATA.hidden && DATA.hidden.id === FR_REG ? DATA.hidden.npcs : [];
const NPC_IDS = { real: new Set(DATA.regions.flatMap(r => r.npcs.map(n => n.id))), fr: new Set(FR_NPCS.map(n => n.id)) };
const npcIds = { has: id => (inFr() ? NPC_IDS.fr : NPC_IDS.real).has(id), add: id => NPC_IDS.real.add(id) };
/* the region as the server's data has it, the Forbidden Reach included (by name, never in a list) */
const regData = reg => DATA.regions.find(r => r.id === reg) || (reg && reg === FR_REG ? DATA.hidden : null);
const text = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
const politicalKeys = new Set(['r','e','s','v','p','a','m','o','j','ox','pw']);
export const politicalPart = a => Object.fromEntries(Object.entries(a || {}).filter(([k]) => politicalKeys.has(k)));
const isId = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);

/* The population a nation's record may start with. firestore.rules (grows) holds every update to x1.35 a day plus
   3 million a day since the last save, but a create has no last save: a record deleted and saved again, or one saved
   from a fresh account, could start at any size, and army and land are bounded by it. So a create is held here to
   the most of: a new nation (FOUND_POP, 5 million in the game) grown since the account began; this account's last
   save (accountIdentity/<uid>.hw, kept by every save below); and, for a guest's nation carried into an account on
   signing in (src/shim.js, doSwitch), that guest account's last save, once (d.from; the guest's record is gone by
   then, or is a guest's of the same name). A carry needs the guest's carry key (d.fk): a secret only that guest's
   browser holds, whose hash its own saves note beside hw (d.ck, hw.k), so nobody can start a nation from another
   player's population by naming their account. Never from a banned account. */
const FOUND_POP = 20, HW_STEP = 1.05, HW_EVERY = 6 * 3600000, CARRY_MS = 7 * DAY;
/* the days that have passed are its region's own: four for each real one in the Forbidden Reach, where the game's
   growth runs as fast (docs/forbidden-reach.md, part 0 PR 9b; callerNow is the caller's own region) */
const grown = (pop, at, now) => { const days = Math.max(0, (callerNow(now) - callerNow(at)) / DAY); return pop * Math.pow(1.35, days) + 3 * days; };
/* An update's headline population, for a client that asks (d.cap): held to what the rules (grows) will allow by the
   server's clock since the last save, which only grows by the time the save lands. The game counts growth by the
   device's clock: one running ahead of the last device's sends a population "from the future". And a nation can
   honestly outgrow the rules: its natural growth stays under them (RATE_TOP), but the people it is counting in from new
   land (n.ppr) and its migrants come on top. Until 31 Dec 2026 a population past what a clock an hour ahead explains was
   left as it was, for the save to be refused as a forged jump: during a Double (natural growth at its top for everyone)
   such a nation, a few hours away, had every save refused for a day or two. Now it is held however far beyond it is.
   Nobody gains by it: a page may always declare the most the rules allow, and more than that is never kept. */
export const SKEW_MS = 3600000;
export function heldPop(pop, saved, at, now) {
  if (!(pop > grown(saved, at, now) + 1e-4)) return pop;
  return Math.max(saved, Math.floor(grown(saved, at, now) * 1e4) / 1e4);
}
/* Within that hour the record (j) keeps the game's number, and every game holds it to the headline (auditNation). Beyond
   it a game would list the nation as one whose record claims more than its save declared: the record then says the
   held number too, as of this moment. The player's own page keeps its number, and is held again until the limit has
   caught up with it. */
export const pastSkew = (pop, saved, at, now) => pop > grown(saved, at, now + SKEW_MS) + 1e-4;
/* The moment a save's population counts from, for the next save's allowance. A save can land long after its page worked
   the population out (a computer asleep with the save on its way; seen on 25 Dec 2026, 11 hours and more).
   Counted from when it landed, the next save, which brings all of those hours' growth, was refused as a forged jump,
   and so was every save after it for nine hours: a young nation grows nearly as fast as the rules allow. So it counts
   from the moment the page names (the record's popAt), and nobody gains by naming an old one: never from before the
   moment the last save's counted from, never from before that one could have grown to this, and at most LATE_MS back.
   saved, at: the last save's population and its moment. Kept beside the record as pf, only where it is not the save's
   own time (serverSave); firestore.rules (grows) and a permit count from ts as ever. */
export const LATE_MS = 3 * DAY, LATE_MIN = 60000;
export function popFrom(pop, popAt, saved, at, now) {
  if (!(popAt > 0) || !(at > 0) || popAt >= now || pop > grown(saved, at, now)) return now;
  let from = Math.max(popAt, at, now - LATE_MS);
  if (from >= now) return now;
  if (pop > grown(saved, at, from)) {
    let to = now;
    for (let i = 0; i < 40 && to - from > 1; i++) { const mid = (from + to) / 2; if (pop > grown(saved, at, mid)) from = mid; else to = mid; }
    from = to;
  }
  return Math.ceil(from);
}
/* that moment as a saved record says it: its ts, or its pf where that is earlier */
export const countsFrom = (pf, ts) => pf > 0 && pf < ts ? Math.max(pf, ts - LATE_MS) : ts;
const hwOf = s => { const h = s && s.exists ? s.get('hw') : null; return h && Number.isFinite(h.pop) && Number.isFinite(h.at) ? h : null; };
/* a carry key as the server keeps it: never the key itself */
export const carryHash = k => typeof k === 'string' && /^[0-9a-f]{32,64}$/.test(k) ? createHash('sha256').update('carry:' + k).digest('hex') : '';
async function createCap(tx, db, who, e, p, from, fk, now) {
  let cap = grown(FOUND_POP, Date.parse(who.generation) || now, now);
  const hw = hwOf(e.account);
  if (hw) cap = Math.max(cap, grown(hw.pop * HW_STEP, hw.at, now));
  if (p.pop <= cap + 1e-4 || !isId(from) || from === who.uid || !fk) return { cap };
  const [fa, fn, fb] = await tx.getAll(db.doc('accountIdentity/' + from), db.doc('nations/' + from), db.doc('bans/' + from)), fh = hwOf(fa);
  if (!fh || now - fh.at > CARRY_MS || (fh.to && fh.to !== who.uid) || fh.k !== fk || fb.exists) return { cap };
  if (fn.exists) {
    if (fn.get('name') !== p.name) return { cap };
    let guest = true;
    try { guest = !registered(await getAuth().getUser(from)); } catch { /* the guest account is gone */ }
    if (!guest) return { cap };
  }
  return { cap: Math.max(cap, grown(fh.pop * HW_STEP, fh.at, now)), carry: fa.ref, fh };
}

/* the races this save may stamp (stamps/<reg>/<key>/<uid>, firestore.rules): the claims (c<cell>) and finds (s<site>)
   it carries that the saved record did not, so no stamp can be written ahead of its claim (src/shim.js raceKeys) */
function raceKeys(n, before) {
  const had = new Set((Array.isArray(before.claims) ? before.claims : []).map(e => e && e.c));
  const found = e => e && (e.o === 'found' || e.o === 'great') && Number.isInteger(e.s) && e.s >= 0 && e.s < 1e6;
  const sites = new Set((Array.isArray(before.disc) ? before.disc : []).filter(found).map(e => e.s)), out = new Set();
  for (const e of Array.isArray(n.claims) ? n.claims : []) if (e && Number.isInteger(e.c) && e.c >= 0 && e.c < 1e6 && !had.has(e.c)) out.add('c' + e.c);
  for (const e of Array.isArray(n.disc) ? n.disc : []) if (found(e) && !sites.has(e.s)) out.add('s' + e.s);
  return [...out].slice(0, 200);
}

/* the map the game is on: its MAP_VER, which tools/build-civic.mjs copies into civic-data.json from the page it builds */
export const MAP_NOW = Number.isInteger(DATA.mapVer) && DATA.mapVer > 0 ? DATA.mapVer : 0;
/* a save from a page of an older map than the server's (5 Dec 2026). That page leaves the records the new build saved out
   of its map (the game's mapAhead), so their land looks free there: on 4 Dec a tab of Tela tyhate still on map 5 claimed
   169 hexes of The Wandering Isles that way, the second after The Wandering Isles was first saved on map 6. newer_map stops
   the page and reloads it for the new build (src/shim.js, newerMap), as every build since 19 Nov 2026 does, and the new
   build sets aside what it left unsaved (the game's localOld). Every page since 19 Nov 2026 names its map (mv, src/shim.js
   encode; the map-5 build sends 5); a save that names none (a tool, a test) is not judged here. */
export function mapBehind(p, now = MAP_NOW) {
  const mv = Number.isInteger(p && p.mv) && p.mv >= 1 && p.mv <= 999 ? p.mv : 0;
  return now > 0 && mv > 0 && mv < now;
}
/* what this server's page must know to save a nation whole: its SAVE_BV (game/parts/js/0190-regions-after-load.js) */
export const SAVE_NOW = Number.isInteger(DATA.saveBv) && DATA.saveBv > 0 ? DATA.saveBv : 0;
/* a save from a page of an older build than the one that saved the record before (25 Dec 2026, VIT-AK0JE and VIT-VFSAG;
   docs/old-pages.md). A tab keeps the build it loaded, for weeks on a phone, and leaves out of a nation what that build
   did not know: the page of 5 Dec that saved Nilfgaard on 24 Dec, on the right revision, took 49 buildings and 33 claims
   off it. The record says which page wrote it (n.bv). An older page has no number, or keeps the one it read among the
   fields it does not know, which go to the private half (src/shim.js, splitNation), so the shared half it sends has none.
   newer_map stops it and loads the new build, as every build since 19 Nov 2026 does. A page as new as this server is
   never refused: a change taken back would otherwise shut out everyone who had played on it. */
const buildOf = n => Number.isInteger(n && n.bv) && n.bv > 0 && n.bv < 1e4 ? n.bv : 0;
export const buildBehind = (n, before, now = SAVE_NOW) => buildOf(n) < buildOf(before) && buildOf(n) < now;
/* a nation past its room (functions/nationtext.js): said as such, so the game tells its player and keeps the change in the
   browser (handleWriteError), rather than as a save that is not sound */
const tooLarge = (what, n, max) => refuse('too_large', `This nation is too large to save (${what} ${n} of ${max}).`);
/* the packed text a save would store, held to what the database takes; without packing (no page since 13 Nov 2026) the text */
function packed(j, zip = true) {
  const z = zip ? deflateNation(j) : null, n = z ? z.length : j.length;
  if (n > NATION_PACKED) tooLarge(z ? 'packed' : 'text', n, NATION_PACKED);
  return z;
}
/* a nation past half, 70% or 85% of the room of one of its three documents, once each as it grows: an error in the log, which
   mails the owner (Cloud Monitoring) months before a save would be refused */
function sizeTell(uid, reg, parts) {
  for (const [what, was, now, max] of parts) { const m = sizeMark(was, now, max); if (m) console.error(`nation-size: ${what} of ${uid} (${reg}) is past ${Math.round(m * 100)}% of its room: ${now} of ${max}. See docs/nation-size.md.`); }
}
/* a save's record as the game sends it (authorizeSave and save), checked before any transaction. who: the account, or
   (serverSave) the promise of it, looked up meanwhile; only a new record waits for it here */
async function saveInput(db, who, d) {
  const p = d.record;
  if (p && typeof p.j === 'string' && p.j.length > NATION_CHARS) tooLarge('text', p.j.length, NATION_CHARS);
  if (!p || typeof p.j !== 'string' || typeof p.name !== 'string' || p.name.length > 80 || !['pop','army','cl','updatedAt'].every(k=>Number.isFinite(p[k])) || !saveRegion(db, p.reg) || !Number.isSafeInteger(d.rev) || d.rev < 0)
    throw new HttpsError('invalid-argument', 'Invalid nation save.');
  let n;
  try { n = JSON.parse(p.j); } catch { throw new HttpsError('invalid-argument', 'Invalid nation JSON.'); }
  if (!n || Array.isArray(n) || typeof n !== 'object' || n.reg !== p.reg || n.name !== p.name || own(n, 'asm'))
    throw new HttpsError('invalid-argument', 'Political records must be changed through the protected Assembly service.');
  if (mapBehind(p)) refuse('newer_map', 'Edictum was updated: this page saves nothing more and loads the new version.');
  /* the rules take a save's time no more than a day ahead of the server's (a record dated later would never fall dormant) */
  /* a new record: not from a sign-in a banned account used (functions/eligibility.js, identityHashes) */
  if (d.rev === 0) await refuseBannedIdentity(db, await who);
  if (p.updatedAt > Date.now() + DAY) refuse('clock_ahead', 'This device’s clock is more than a day ahead, so the nation cannot be saved. Set the date and time right, and it saves again.');
  return { p, n };
}

/* the permit for a save the game writes itself, under firestore.rules (permitted): a build from before the server's
   own save (serverSave), or a page the server sent back to it (save_v1) */
async function permit(db, who, d, ctx = {}) {
  const { p, n } = await saveInput(db, who, d);
  let bare = [];
  const out = await db.runTransaction(async tx => {
    const { e, result, sk, spKept, cqKept, xmKept, rsKept, bqKept, founded, pvp, room, caBare } = await settleSave(tx, db, who, d, p, n);
    bare = caBare;
    /* a permit for a new nation is a reservation (functions/efo.js): the region's room is held until the nation is
       seen written, so an abandoned permit leaves the region briefly pessimistic and never briefly overfull. The next
       evaluation's recount clears it. */
    if (room) efoFound(tx, db, room, { reg: p.reg, reserve: true, now: Date.now() });
    const ref = db.collection('nationPermits/' + who.uid + '/requests').doc();
    /* the text deflated as well (z): a client that asks (zip) saves that instead of j, and the rules compare it with
       this permit's z; a build from before saves j as it always did */
    const z = packed(result.j);
    tx.create(ref, { ...result, z, sk, exp: Timestamp.fromMillis(Date.now() + 120000), authGeneration: who.generation, sensitive: !!(founded || pvp.length), nationGeneration: e.generation });
    const bq = { ...(bqKept && bqKept.ok === false ? { bq: bqKept } : {}), ...(spKept.length ? { sp: n.sp } : {}), ...(cqKept ? { cq: cqKept } : {}) };
    if (d.zip === 1) { const { j, ...rest } = result; return { ...rest, z: z.toString('base64'), sk, permit: ref.id, xm: xmKept, rs: rsKept, ...bq }; }
    return { ...result, sk, permit: ref.id, xm: xmKept, rs: rsKept, ...bq };
  });
  if (bare.length) await begunTell(db, bare);
  return out;
}

/* What every save settles in its transaction, whoever writes it: the account and its bans, the revision, the region,
   new wars and alliances, the Assembly record, the Christmas answers, research, the population and the old letters.
   pre(e), when given, runs once the account and the saved record are read and before anything is checked or written
   (serverSave reads the rest of the nation there, and refuses a newer map's record first, as the game's own
   transaction did); it may name the revision this save follows ({rev}), which is otherwise d.rev. early: documents
   already read in this transaction, by path (serverSave reads them all at once), which are not read again. */
async function settleSave(tx, db, who, d, p, n, pre, early = null) {
  const read = path => early && early.has(path) ? early.get(path) : tx.get(db.doc(path));
  const e = await eligibility(tx, who, { linked: false, hidden: true, nation: false, allowClosedRegion: true }, early);
  const extra = pre ? await pre(e) : null, follows = extra && Number.isSafeInteger(extra.rev) ? extra.rev : d.rev;
  if (e.saved.exists && buildBehind(n, e.n)) { console.warn('old-page', who.uid, p.reg, buildOf(n), buildOf(e.n)); refuse('newer_map', 'Edictum was updated: this page saves nothing more and loads the new version.'); }
  if ((e.saved.get('rev') || 0) !== follows) refuse('save_conflict', 'Another device saved this nation.');
  const control = await read('regionStatus/' + p.reg);
  if (regionClosed(control, p.reg) && !who.admin) refuse('region_disabled', regionMessage(control));
  /* the border of the roleplay region (functions/roleplay-move.js): a nation crosses it only by the region's own move, which
     founds it anew. Read only for a record that is new or changes its region */
  const rpx = !inFr() && (!e.saved.exists || (e.n && e.n.reg !== p.reg)) ? await rpGate(tx, db, { uid: who.uid, saved: e.saved.exists, from: e.n && e.n.reg, to: p.reg, n, pop: p.pop, now: Date.now(), admin: who.admin === true }) : null;
  /* The room the region has (functions/efo.js, the Frontier Orchestrator). Read only when the record is new, so an
     ordinary save reads nothing more than it did; read here, inside this transaction, so the check and the count that
     follows it are one atomic step with the create and two players racing for the last place cannot both have it.
     `enforce` off counts foundings and refuses nothing, which is how this ships. */
  let room = null;
  if (!e.saved.exists) {
    const cfg = await efoCfg(db);
    if (cfg.monitor || cfg.enforce) {
      room = { ...(await efoRoom(tx, db, p.reg, cfg, read)), cfg };
      if (cfg.enforce && room.full && !who.admin && !(rpx && rpx.free)) efoRefuseFull(p.reg, room.cap);
    }
  }
  const actor = await read('assemblyRegions/' + p.reg + '/actors/' + who.uid);
  const before = e.n;
  /* the update ships dark (functions/ca-gate.js, caHold): a field a part adds to the record (Doctrina's gv, dc, dct, ih
     and inm) is saved only where its part is on, and stays as the saved record had it elsewhere. The switches are read
     only when this save touches such a field, and never in the Forbidden Reach */
  const caHeld = await caHoldSave(db, n, before, p.reg);
  if (caHeld.length) console.warn('ca-fields', who.uid, p.reg, caHeld.join());
  /* a settled colony the page left out stays as the saved record had it (functions/space-keep.js, VIT-LPG31) */
  const spKept = e.saved.exists ? spaceKeep(n, before, Date.now()) : [];
  if (spKept.length) console.warn('space-kept', who.uid, p.reg, spKept.join());
  /* and so do the captured cities and the Hall of Keys an older page cannot see (functions/city-keep.js) */
  const cqKept = e.saved.exists ? cityKeep(n, before) : null;
  if (cqKept) console.warn('cities-kept', who.uid, p.reg, cityKept(cqKept));
  /* a captured hex is checked once and kept without its signatures (functions/conq-keep.js) */
  const cqs = await conqSave(db, n, before, who.uid, Date.now(), buildOf(n), id => npcIds.has(id));
  if (cqs.checked || cqs.bad) console.log('conq-keep', who.uid, p.reg, 'checked', cqs.checked, 'bad', cqs.bad);
  /* wherever Citadel Ares 1 is on, a nation does not leave its region in the middle of a war, under a casus belli or with
     divisions away from their bases (#851, functions/ca-quit-leave.js). Read only for a save that moves it */
  if (e.saved.exists && before && typeof before.reg === 'string' && before.reg !== p.reg) {
    const held = await moveHeld(tx, db, { uid: who.uid, reg: before.reg, before });
    if (held) refuse(held.code, held.say, { ...(held.d ? { d: held.d } : {}), ...(held.away ? { n: held.away } : {}) });
  }
  /* wherever Citadel Ares 1 is on, a holiday is leave, which the server gives, and a nation on leave begins no war (#852,
     functions/ca-leave.js). Read only for a save that changes its holiday or its wars */
  const lvKept = e.saved.exists ? await leaveSave(tx, db, { uid: who.uid, reg: p.reg, before, n, ids: Object.keys(n.wars || {}) }) : null;
  if (lvKept) console.warn('leave-kept', who.uid, p.reg);
  // Validate changes, not the continued presence of old data.
  const founded = n.alli && (!before.alli || JSON.stringify(n.alli) !== JSON.stringify(before.alli));
  const attacks = Object.keys(n.wars || {}).filter(id => JSON.stringify(n.wars[id]) !== JSON.stringify(before.wars?.[id]));
  const pvp = attacks.filter(id => !npcIds.has(id));
  /* in a pause of the region's wars none begins (#846) */
  await pauseSave(db, { reg: p.reg, before, n, ids: attacks, npc: id => npcIds.has(id) });
  // A guest may be in an alliance, and found one; a new war with a player needs a linked sign-in.
  if (founded || pvp.length) await eligibility(tx, who, { linked: pvp.length > 0 }, early);
  /* a war refused names its nation (d), so that the page takes it back and its next save goes through (cpwRefused); until
     28 December 2026 these three were refused at every save from then on, and all the player did with them */
  if (pvp.length > 10) refuse('war_many', 'No more than ten wars can be declared in one save: the latest was taken back.', { d: pvp.slice().sort((a, b) => (Number(n.wars[b]?.t) || 0) - (Number(n.wars[a]?.t) || 0))[0] });
  for (const id of pvp) {
    if (!/^[\w-]{1,128}$/.test(id) || id === who.uid) throw new HttpsError('invalid-argument', 'Invalid opponent.');
    const target = await tx.get(db.doc('nations/' + id));
    if (!target.exists || target.get('reg') !== p.reg) refuse('invalid_opponent', 'That nation is no longer in your region, so there is no war with it.', { d: id });
    /* the recruits' pact (functions/recruit-rules.js): no new war between a recruit and its recruiter for a month (a war
       from before the pact, should there be one, may change and end as any other) */
    const [theirs, mine] = before.wars?.[id] ? [null, null] : await tx.getAll(db.doc('recruits/' + id), db.doc('recruits/' + who.uid));
    const bound = Math.max(rcPactUntil(theirs, who.uid), rcPactUntil(mine, id));
    if (bound) refuse('rc_pact', `The recruits’ pact between you and ${String(target.get('name') || 'this nation').slice(0, 80)} holds until ${new Date(bound).toISOString().slice(0, 10)}: neither of you may declare war on the other before then.`, { d: id });
  }
  /* wherever Citadel Ares 1 is on, a war with a player begins with a casus belli whose time to answer has passed (#840,
     functions/ca-casus.js), and a nation too small to attack, or new, is sent none (#839, functions/ca-power.js); a war let
     through is noted with this save */
  const caWar = await casusWars(tx, db, { uid: who.uid, reg: p.reg, before, n, ids: pvp });
  /* the wars it begins are kept, with their goal and score, and one it asks an end for is looked at (#844) */
  const caWars = await warSaves(tx, db, { uid: who.uid, reg: p.reg, before, n, cas: caWar.begun });
  /* its new hostile spy missions: so many a week against one nation, none against one too small (#853, functions/ca-spy.js).
     Nothing but the switches, kept for 30 seconds, is read for a save without one */
  const caSpies = e.saved.exists ? await spySaves(tx, db, { uid: who.uid, reg: p.reg, before, n, half: extra && extra.half, npc: id => npcIds.has(id), last: millisOf(e.saved.get('ts')) }) : null;
  // Invalid NPC-looking strings must not evade registration requirements.
  if (actor.exists && actor.get('generation') === e.generation) n.asm = actor.get('record');
  else n.asm = { r: p.reg, e: [], s: [], v: [] };
  /* the population: a create held to createCap; an update noted at no more than the rules will let it save, and, for
     a client that asks (cap), saved at no more (heldPop) */
  /* the Christmas answers (functions/xmas-rules.js): each new one held to its letter's date and order by this clock */
  const xmKept = xmSettle(n, before, xmNowMs());
  /* Par Pari's Season I crates (functions/parpari-core.js): a crate opened (n.ppc), or a crate's piece held (cz.u), that
     the saved record did not have is held to the crates the nation's ladder record has earned; and a theme won (n.ppw)
     or mastered (n.ppm) to the themes' results on it (tr); and the figures the achievements read (n.ppo) to what it
     says (ppHonoursKeep); and the rewards of its rank-ups (n.pprk, and their pieces in cz.u) to the ranks it has stood at
     (rr), never less than the saved record already had. Read only then */
  const ppC = ppCrateNew(n, before), ppT = ppThemeNew(n, before), ppH = ppHonoursNew(n, before), ppR = ppRungNew(n, before);
  if (ppC || ppT || ppH || ppR) { const L = await read('ppLadder/' + who.uid), PR = ppRecord(L && L.exists ? ppLapisUp(L.data()) : {}); if (ppC) ppCrateKeep(n, PR.c1); if (ppT) ppThemeKeep(n, PR.tr); if (ppH) ppHonoursKeep(n, PR); if (ppR) ppRungKeep(n, PR.rr, before); }
  const now = Date.now();
  /* a Forbidden Reach tester's grants (functions/forbidden-tools.js; part 0, PR 12): what an admin's research era grant
     gives is let in. Read for a test account alone, and only when its research has changed */
  let given = null;
  if (inFr() && n.nrp && typeof n.nrp === 'object' && (!before || !before.nrp || n.nrp.k !== before.nrp.k || n.nrp.k2 !== before.nrp.k2 || n.nrp.l !== before.nrp.l)) {
    const g = await read('frGrant/' + who.uid);
    given = frGiven(g.exists ? g.get('g') : [], n.founded, n.frrs);
  }
  /* the Forbidden Reach Veteran badge (functions/fr-reset.js; part 0, PR 18; #780): worn only by an account the server
     made one (the claim frv), and never in the Reach */
  if (own(n, 'frv') && !(n.frv === 1 && who.frv === true && !inFr())) delete n.frv;
  /* the National Research Programme (functions/research-rules.js): research held to the rules and this clock */
  /* the steps the server keeps for a nation that has reached them (functions/server-steps.js): what they give it is
     written into the record here (n.sx), and what they cost is spent. Nothing more is read for any other nation */
  const sxWas = JSON.stringify(n.sx || null), owed = await stepsSave(read, who.uid, before, n, now);
  const rsKept = rsSettle(n, before, now, e.saved.exists && e.saved.get('ts')?.toMillis ? e.saved.get('ts').toMillis() : 0, callerMs, callerNow, given, owed.sp, owed.g);
  if (rsKept && JSON.stringify(n.sx || null) !== sxWas) rsKept.sx = n.sx || null;
  /* the construction queue (functions/build-rules.js): its room, five works for every nation, and its works' times,
     by this clock */
  let bqKept = { ok: true }, shopDoc = null;
  const shopRead = async () => shopDoc || (shopDoc = await read('shop/' + who.uid));
  if (e.saved.exists) {
    /* a record these rules cannot read is saved as it came: the queue's checks never stand between a player and a save */
    const was = JSON.stringify({ c: n.cities, s: n.stock });
    try { bqKept = bqSettle(n, before, now, e.saved.get('ts')?.toMillis ? e.saved.get('ts').toMillis() : 0, BQ_BASE, callerMs); }
    catch (x) { console.error('build-rules', who.uid, x && x.message); const w = JSON.parse(was); n.cities = w.c; if (w.s === undefined) delete n.stock; else n.stock = w.s; bqKept = { ok: true }; }
  }
  /* the adopted anthem (functions/anthem-rules.js): adopted at this clock, and new Chancery Club music only in the Club,
     which is read only for such music */
  try {
    let club = false;
    if (anNeedsClub(n, before)) { const shop = await shopRead(); club = bqClubAt(shop.exists ? shop.get('vip') : null, now); }
    /* a style sold in the Shop: new music in it only for a nation whose finery lists its piece, read only then */
    let own = [];
    if (anNeedsPiece(n, before)) { const fin = await read('finery/' + who.uid); own = fin.exists ? fin.get('c') : []; }
    const k = anSettle(n, before, now, club, own);
    if (k === 'club' || k === 'pack' || k === 'refused') console.warn('anthem-rules', who.uid, k);
    /* a recorded anthem: an admin's alone, or the one nation's it was made for */
    if (anRecSettle(n, before, now, who.admin === true, who.uid) === 'refused') console.warn('anthem-rules', who.uid, 'recording refused');
  } catch (x) {
    console.error('anthem-rules', who.uid, x && x.message); if (before && before.anth) n.anth = before.anth; else delete n.anth;
    if (before && before.anthR) n.anthR = before.anthR; else delete n.anthR;
  }
  /* from: the moment this population counts from (popFrom), for the server's own save alone: extra.at is the last
     save's, and a permit's save is held by the rules, which know only ts */
  let most = Infinity, pop = p.pop, carry = null, from = now;
  if (!e.saved.exists) {
    const c = await createCap(tx, db, who, e, p, d.from, carryHash(d.fk), now);
    if (p.pop > c.cap + 1e-4) refuse('population_limit', 'This nation is larger than a new record can start. Sign in to the account that held it.');
    carry = c.carry ? c : null;
    if (extra) from = popFrom(pop, Number(n.popAt), FOUND_POP, Date.parse(who.generation) || 0, now);
  } else if (typeof e.saved.get('pop') === 'number' && e.saved.get('ts')?.toMillis) {
    const sp = e.saved.get('pop'), st = extra && extra.at || e.saved.get('ts').toMillis();
    most = grown(sp, st, now) + 1e-4;
    if (d.cap === 1) {
      pop = heldPop(p.pop, sp, st, now);
      if (pastSkew(p.pop, sp, st, now)) { n.pop = pop; n.popAt = now; console.warn('pop-held', who.uid, p.reg, p.pop, pop); }
    }
    if (extra) from = popFrom(pop, Number(n.popAt), sp, st, now);
  }
  /* the missions kept with other players (functions/embassy-rules.js): no further than their age by this clock allows, since
     they bring their hosts goods and a rank. A record these rules cannot read keeps the missions the saved one had */
  try {
    const cut = emSettle(n, e.saved.exists ? before : {}, now, id => npcIds.has(id), callerMs, !!carry, e.saved.exists && e.saved.get('ts')?.toMillis ? e.saved.get('ts').toMillis() : 0, soonOf(n));
    if (cut.length) console.warn('embassy-rules', who.uid, p.reg, cut.length);
  } catch (x) { console.error('embassy-rules', who.uid, x && x.message); if (before && before.ems) n.ems = before.ems; else delete n.ems; }
  /* a name no other nation in the region has, asked when the record is new or its name or region changes (its reads
     come before this save's first write) */
  const nameRef = !e.saved.exists || before.name !== p.name || before.reg !== p.reg ? await nameFree(tx, db, who, p, d) : null;
  /* the save that takes a nation past 10 million people: how long it is still a new one (#839, functions/ca-power.js) */
  const caGrown = e.saved.exists ? await grownRead(tx, db, { uid: who.uid, reg: p.reg, was: e.saved.get('pop') * 1e6, pop: Math.min(pop, most) * 1e6, now }) : null;
  let caBare = [];
  if (caGrown || caWar.list.length) {
    const parts = await caParts(db);
    if (caGrown) grownNote(tx, db, who.uid, { reg: p.reg, parts, G: caGrown, now });
    /* the wars it begins without a casus belli (#843, functions/ca-undeclared.js): told once the save has landed */
    if (caWar.list.length) caBare = casusWarNote(tx, db, who.uid, { reg: p.reg, parts, ...caWar, sf: caGrown ? caGrown.sf : 0, now });
  }
  if (rpx) rpx.note(tx);
  if (caWars) warSavesNote(tx, db, caWars);
  if (caSpies) spyNote(tx, db, caSpies);
  if (carry) tx.set(carry.carry, { hw: { ...carry.fh, to: who.uid } }, { mergeFields: ['hw'] });
  if (nameRef) tx.set(nameRef, { u: who.uid, reg: p.reg, t: now });
  /* a guest's carry key (src/shim.js, carryKey), noted with its last save so only its own browser can carry it */
  const hw = hwOf(e.account), noted = Math.min(pop, most), ck = who.registered ? '' : carryHash(d.ck), k = ck || (hw && typeof hw.k === 'string' ? hw.k : '');
  if (!hw || noted > hw.pop * HW_STEP || now - hw.at > HW_EVERY || hw.to || (ck && hw.k !== ck)) tx.set(db.doc('accountIdentity/' + who.uid), { hw: { pop: noted, at: from, ...(k ? { k } : {}) } }, { mergeFields: ['hw'] });
  /* letters a game from before letters were private left in the shared record (dm, now in the own half: src/shim.js):
     when the record is first saved without them, those to players become letters/ documents, so their readers
     keep them. The same id as the game's own, so a save tried again writes them again, not twice. A save may only
     keep that old list as it was or drop it, never add to it or change it: a list of its own would turn into letters
     written here, past the blocks and limits firestore.rules hold every letter to. They expire like any other. */
  if (own(n, 'dm') && JSON.stringify(n.dm) !== JSON.stringify(before.dm)) { if (Array.isArray(before.dm)) n.dm = before.dm; else delete n.dm; }
  if (Array.isArray(before.dm) && !own(n, 'dm')) for (const m of before.dm.slice(-80))
    if (m && !m.i && isId(m.w) && m.w !== who.uid && !npcIds.has(m.w) && !/^(npc|office)-/.test(m.w) && typeof m.x === 'string' && m.x.trim() && Number.isSafeInteger(m.t) && m.t > 0)
      tx.set(db.doc('letters/' + who.uid + '~' + m.w + '~' + m.t), { by: who.uid, to: m.w, x: m.x.slice(0, 500), t: m.t, ts: FieldValue.serverTimestamp(), exp: Timestamp.fromMillis(now + 365 * DAY) });
  const result = { j: JSON.stringify(n), reg: p.reg, name: p.name, pop, army: p.army, cl: p.cl, updatedAt: p.updatedAt, rev: follows + 1 };
  return { e, extra, before, result, sk: raceKeys(n, before), spKept, cqKept, xmKept, rsKept, bqKept, founded, pvp, most, now, from, room, caBare, rpNa: rpx && rpx.free ? rpx.na : 0 };
}

/* ── the save in one trip (src/shim.js, saveNation) ──
   The game used to ask here for a permit and then write the nation itself, in a transaction that read five documents
   one after another, each a trip to Europe and back: eight trips a save in all, which took players far from Europe
   five seconds and more (Firebase Performance, 28 Nov 2026: Mexico 5.8 s, Syria 7.6 s at the 75th percentile). Now it
   sends the save here and the server writes it, beside the database: the permit's checks and settlement above, then
   everything the game's transaction wrote, with the checks firestore.rules made of it (validNation, headline, grows,
   nextRevision, paced, summarised, validPrivate, validSpace, stampable). authorizeSave and those rules stay for builds
   from before, and for a page this sends back to them: EDICTUM_SERVER_SAVE=off (functions/.env) answers save_v1. */
const PRIVATE_MAX = HALF_CHARS, SPACE_MAX = 60000, SPACE_MIN = 12000, SPACE_BEAT = 12 * 3600000, ACTIVE_MAX = 2764800000;
/* src/shim.js spaceLayout: a space record without the running figures its owner re-stamps at every save, keys sorted */
const SPACE_RUN = { sp: ['p', 'pa', 'e'], belt: ['hw', 'rp', 'ra'] };
const isPlain = v => !!v && typeof v === 'object' && !Array.isArray(v);
const sortedKeys = v => Array.isArray(v) ? v.map(sortedKeys) : isPlain(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortedKeys(v[k])])) : v;
export function spaceLayout(j) {
  let s = null;
  try { s = typeof j === 'string' ? JSON.parse(j) : null; } catch { s = null; }
  if (!isPlain(s)) return '';
  if (isPlain(s.sp)) for (const b of ['moon', 'mars']) if (isPlain(s.sp[b])) for (const k of SPACE_RUN.sp) delete s.sp[b][k];
  if (isPlain(s.belt)) for (const k of SPACE_RUN.belt) delete s.belt[k];
  return JSON.stringify(sortedKeys(s));
}
/* the bounds firestore.rules (headline) puts on the numbers beside the record */
export const headlineOk = (pop, army, cl) => pop >= 0 && pop <= 1e9 && army >= 0 && army <= 60 * Math.sqrt(pop + 0.1) + 1
  && Number.isInteger(cl) && cl >= 0 && cl <= 7000 + 6 * Math.sqrt(pop) + pop / 100;
/* The army a save declares. No nation's is 0 (the game's armyPower): a 0 is a page that sent the nation without working it
   out, as a page before 25 Dec 2026 did for changes an earlier visit had left unsent (the game's apwSet; VIT-T9J6H), and
   the referee gave such a nation's attacks no chance. The army on record stands then, within what the population allows. */
export const armyKept = (army, had, pop) => army > 0 || !(had > 0) ? army : Math.min(had, 60 * Math.sqrt(pop + 0.1) + 1);
/* what the space record should do at this save (src/shim.js, as the game's transaction decided it): 'set', 'delete' or '' */
export function spaceStep(sj, space, reg, name, now) {
  if (typeof sj !== 'string' || !sj) return space ? 'delete' : '';
  if (sj.length > SPACE_MAX) return '';
  const changed = !space || space.reg !== reg || space.name !== name || spaceLayout(space.j) !== spaceLayout(sj);
  const elapsed = space && space.ts ? now - space.ts : Infinity;
  return (changed && elapsed >= SPACE_MIN) || elapsed > SPACE_BEAT ? 'set' : '';
}
const millisOf = t => t && typeof t.toMillis === 'function' ? t.toMillis() : 0;
/* ── a lighter upload ──
   A save sent its text as it is: 450 KB for a large nation (the shared half 250 KB, each private half about 80 KB),
   which took 0.6 s to upload from Mexico before the server could start (28 Nov 2026; the server's own part was 0.45 s).
   A page this server has answered (up: 1) sends the text deflated (jz, xz, oz: raw deflate, base64) and, for a private
   half unchanged since its last save landed, only the fingerprint of the text it keeps (xh, oh: SHA-256): what is
   stored stays when the fingerprint matches, and save_full asks for the text when it does not. */
const B64 = /^[A-Za-z0-9+/]*={0,2}$/;
export function unzipText(b64, max) {
  if (typeof b64 !== 'string' || b64.length > Math.ceil(max * 1.4) + 64 || !B64.test(b64)) return null;
  try { const t = inflateRawSync(Buffer.from(b64, 'base64'), { maxOutputLength: max * 3 }).toString('utf8'); return t.length <= max ? t : null; } catch { return null; }
}
export const textHash = t => createHash('sha256').update(t, 'utf8').digest('hex');
/* a private half as sent: its text {t}, or the fingerprint {h} of the text the server keeps; null if neither is sound */
function sentHalf(d, k) {
  if (typeof d[k] === 'string') return { t: d[k] };
  if (d[k + 'z'] !== undefined) { const t = unzipText(d[k + 'z'], PRIVATE_MAX); return t === null ? null : { t }; }
  return typeof d[k + 'h'] === 'string' && /^[0-9a-f]{64}$/.test(d[k + 'h']) ? { h: d[k + 'h'] } : null;
}
/* Everything a save reads, asked at once in one trip: eligibility's four documents, the region's status and the
   player's Assembly record (settleSave), the private halves and the space record. They were five reads one after
   another, after the account's lookup and before the commit, each a wait on the database (most of the server's
   0.45 s a save, 28 Nov 2026). A save that moves the nation to another region still reads the old region's status on
   its own. */
export const saveReads = (uid, reg) => ['nations/', 'bans/', 'mod/', 'accountIdentity/'].map(c => c + uid)
  .concat(['regionStatus/' + reg, 'assemblyRegions/' + reg + '/actors/' + uid, 'nationx/' + uid, 'nationp/' + uid, 'space/' + uid]);
/* the exiled nation of Haalesh's world event (functions/exile-npc.js), once it has passed: a computer nation for a
   request that names it, or a record that mentions it */
async function exileSync(db, d) {
  if ([d.id, d.to, d.d].includes(EXILE_ID) || (typeof d.record?.j === 'string' && d.record.j.includes(EXILE_ID))) { const n = await refreshExileNPC(); if (n) { syncNPCTable(); npcIds.add(EXILE_ID); } }
}
/* whoP: the account (identity), looked up while the documents are read */
export async function serverSave(db, whoP, uid, d, ctx = {}) {
  if (process.env.EDICTUM_SERVER_SAVE === 'off') refuse('save_v1', 'This save goes through the game’s own transaction.');
  if (isPlain(d.record) && d.record.j === undefined && d.record.jz !== undefined) {
    const j = unzipText(d.record.jz, NATION_CHARS);
    if (j === null) throw new HttpsError('invalid-argument', 'Invalid nation save.');
    d.record.j = j; delete d.record.jz;
    await exileSync(db, d); /* the dispatcher could not see the text yet */
  }
  const xs = sentHalf(d, 'x'), os = sentHalf(d, 'o'), unsound = h => !h || (h.t !== undefined && (h.t.length < 2 || h.t.length > PRIVATE_MAX));
  if (unsound(xs) || unsound(os)) throw new HttpsError('invalid-argument', 'Invalid nation save.');
  const { p, n } = await saveInput(db, whoP, d);
  const mv = Number.isInteger(p.mv) && p.mv >= 1 && p.mv <= 999 ? p.mv : 0;
  /* the page's name for this save: the same until it is known to have landed, so a save whose answer was lost on the
     way back is followed, not taken for another device's */
  const sid = typeof d.sid === 'string' && /^[\w-]{8,40}$/.test(d.sid) ? 'sv-' + d.sid : '';
  const refs = { n: db.doc('nations/' + uid), x: db.doc('nationx/' + uid), o: db.doc('nationp/' + uid), s: db.doc('space/' + uid), sum: db.doc('summaries/' + uid) };
  const paths = saveReads(uid, p.reg);
  /* the salt the founding ledger groups by (functions/efo.js): read once an instance, and only for a founding */
  const salt = d.rev === 0 ? await efoSalt(db).catch(() => '') : '';
  let bare = [], sizes = [], rpNa = 0;
  const out = await db.runTransaction(async tx => {
    const [got, who] = await Promise.all([tx.getAll(...paths.map(path => db.doc(path))), whoP]);
    const early = new Map(paths.map((path, i) => [path, got[i]]));
    const x = early.get(refs.x.path), o = early.get(refs.o.path), sp = early.get(refs.s.path);
    const s = await settleSave(tx, db, who, d, p, n, async e => {
      const saved = e.saved, have = saved.get('rev') || 0;
      /* a newer map's page saved the record (its mv; no mv was map 5 or older): nothing of this page's goes over it, and
         the page reloads for the new build (src/shim.js, newerMap) */
      if (saved.exists && (mv || 5) < (saved.get('mv') || 0)) refuse('newer_map', 'Your nation was saved by a newer version of Edictum.');
      /* half: the private half before and after, when this save brings a new one (its military spy missions, #853) */
      return { rev: sid && saved.exists && have === d.rev + 1 && saved.get('permit') === sid ? have : d.rev, at: countsFrom(Number(saved.get('pf')), millisOf(saved.get('ts'))), ...(xs.t !== undefined && x.exists ? { half: { was: x.get('j'), now: xs.t } } : {}) };
    }, early);
    const { e, result, now } = s, saved = e.saved;
    bare = s.caBare; rpNa = s.rpNa;
    /* a private half sent as a fingerprint keeps the text stored, which must be the text the page last saved (another
       device's, or none at all, is not): otherwise the page sends the text */
    const xNow = x.exists ? x.get('j') : null, oNow = o.exists ? o.get('j') : '{}';
    if ((xs.h && (typeof xNow !== 'string' || textHash(xNow) !== xs.h)) || (os.h && (typeof oNow !== 'string' || textHash(oNow) !== os.h)))
      refuse('save_full', 'This save needs the whole nation.');
    /* the rules' one save a second (paced): the game tries once more after a moment, without the space record */
    if (saved.exists && now - millisOf(saved.get('ts')) < 1000) throw new HttpsError('permission-denied', 'This nation was saved less than a second ago.', { code: 'permission-denied' });
    /* the numbers beside the record, held as the rules hold them: bounded by the population, which grows no faster
       than the game can make it since the last save */
    const army = armyKept(p.army, saved.get('army'), result.pop);
    if (!headlineOk(result.pop, army, p.cl) || result.pop > s.most) throw new HttpsError('permission-denied', 'The nation’s population, army or land is out of bounds.', { code: 'permission-denied' });
    const ts = FieldValue.serverTimestamp(), zip = d.zip === 1, z = packed(result.j, zip);
    const doc = { v: zip ? 2 : 1, ...(zip ? { z } : { j: result.j }), reg: p.reg, name: p.name, updatedAt: p.updatedAt, ts, pop: result.pop, army, cl: p.cl, rev: result.rev,
      permit: sid || 'sv-' + db.collection('nations').doc().id };
    if (mv) doc.mv = mv;
    /* a population worked out well before this save landed: the next save's allowance counts from then (popFrom) */
    if (now - s.from > LATE_MIN) doc.pf = s.from;
    /* which save of each private half this record goes with (the half's t, 0 for none): a page reads its own three
       documents at once outside a transaction and keeps them only when these agree (src/shim.js ownRead) */
    const xNew = xs.t !== undefined && xNow !== xs.t, oNew = os.t !== undefined && oNow !== os.t;
    doc.xt = xNew ? p.updatedAt : x.exists ? Number(x.get('t')) || 0 : 0;
    doc.pt = oNew ? p.updatedAt : o.exists ? Number(o.get('t')) || 0 : 0;
    /* once there, these stay (the rules): expanded storage, and a desk that has held more than five edicts */
    if (p.storageV === 1 || saved.get('storageV') === 1) doc.storageV = 1;
    if (p.iq === 1 || saved.get('iq') === 1) doc.iq = 1;
    tx.set(refs.n, doc);
    const len = v => v && v.length || 0;
    sizes = [['the shared half', len(saved.get('z')) || len(saved.get('j')), z ? z.length : result.j.length, NATION_PACKED],
      ...(xNew ? [['the private half', len(xNow), xs.t.length, PRIVATE_MAX]] : []), ...(oNew ? [['the own half', len(oNow), os.t.length, PRIVATE_MAX]] : [])];
    if (xNew) tx.set(refs.x, { j: xs.t, t: p.updatedAt, ts });
    if (oNew) tx.set(refs.o, { j: os.t, t: p.updatedAt, ts });
    /* the summary, which says the same as the record; e (holiday mode) at most 32 days past t, f the founding time */
    const sm = isPlain(d.sum) ? d.sum : {}, sum = { reg: p.reg, name: p.name, pop: result.pop, t: p.updatedAt };
    if (Number.isFinite(sm.e) && sm.e > sum.t && sm.e <= sum.t + ACTIVE_MAX) sum.e = sm.e;
    if (Number.isFinite(sm.f) && sm.f > 0 && sm.f <= sum.t + 60000) sum.f = Math.floor(sm.f);
    tx.set(refs.sum, sum);
    /* the races this save carries first (src/shim.js raceKeys), stamped with the server's time: only those the record
       did not carry before (sk) */
    /* the founding counted and filed (functions/efo.js): the region's count up, and one ledger document whose time is
       the database's own. Nothing a player sends reaches either, and no address or account is stored in it. */
    if (s.room) efoFound(tx, db, s.room, { reg: p.reg, salt, rg: who.registered ? 1 : 0, via: d.from, ip: ctx.ip, ac: uid, now });
    const rk = Array.isArray(d.rk) ? [...new Set(d.rk)].filter(k => typeof k === 'string' && /^[cs][0-9]{1,6}$/.test(k) && s.sk.includes(k)).slice(0, 200) : [];
    for (const k of rk) tx.set(db.doc('stamps/' + p.reg + '/' + k + '/' + uid), { t: ts });
    if (d.ns !== 1) {
      const space = sp.exists ? { reg: sp.get('reg'), name: sp.get('name'), j: sp.get('j'), ts: millisOf(sp.get('ts')) } : null;
      /* with a colony the page had left out, the space record is made from the nation as it is saved */
      const sj = s.spKept.length ? spaceText(n) : d.s, step = spaceStep(sj, space, p.reg, p.name, now);
      if (step === 'set') tx.set(refs.s, { reg: p.reg, name: p.name, t: p.updatedAt, j: sj, ts });
      else if (step === 'delete') tx.delete(refs.s);
    }
    /* up: this server takes the lighter upload (deflated text, fingerprints of unchanged halves) */
    return { rev: result.rev, pop: result.pop, xm: s.xmKept, rs: s.rsKept, ...(s.bqKept && s.bqKept.ok === false ? { bq: s.bqKept } : {}), ...(s.spKept.length ? { sp: n.sp } : {}), ...(s.cqKept ? { cq: s.cqKept } : {}), sv: 1, up: 1 };
  });
  if (bare.length) await begunTell(db, bare);
  sizeTell(uid, p.reg, sizes);
  if (rpNa) await rpLanded(db, uid, rpNa);
  return out;
}

/* A test nation's save keeps its player's own nation awake (functions/forbidden.js frCredit, part 0, PR 8b):
   whichever way the page saves, once the save itself has landed and never in its way. It is at most one write an hour
   for a tester and nothing at all for every other caller, and a failure here is logged and no more: a credit missed
   is a day on a clock that runs in days. */
async function frKept(out, req) {
  try { await frCredit(req && req.auth); }
  catch (e) { console.error('forbidden: the fade credit was not written: ' + ((e && e.message) || 'unknown')); }
  return out;
}

/* a guest's carry key, noted before it switches to another account (src/shim.js, otherAccount), should none of its saves
   have sent it yet: only beside a last save it already has, and only for a guest */
async function noteCarryKey(db, who, d) {
  const ck = carryHash(d.ck), ref = db.doc('accountIdentity/' + who.uid);
  if (who.registered || !ck) return { ok: false };
  return db.runTransaction(async tx => {
    const hw = hwOf(await tx.get(ref));
    if (!hw || hw.to) return { ok: false };
    if (hw.k !== ck) tx.set(ref, { hw: { ...hw, k: ck } }, { mergeFields: ['hw'] });
    return { ok: true };
  });
}

/* A moderator's forced rename (functions/admin.js, 'rename') hides the nation until its player saves it under a new
   name. The game asks here once that save is in: a saved name other than the one the moderator objected to (ignoring
   case, accents and spacing) shows the nation again, and the audit log records it. */
const fold = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
/* One name to a nation in each region (asked 2026-11-03; the game's nameTaken in game/edictum.html, folded the same way,
   so case, accents and spacing do not matter). The game checks before it founds or renames a nation, but only against
   the nations it has heard of, so two players choosing a name at once could both have it (gap audit, 28 Nov 2026).
   Here a save that founds a nation, renames it or moves it to another region is refused (name_taken) when the
   region's computer-run nations or another nation's summary already have the name. The summaries are read outside
   the transaction (a region's worth, and only on those saves), and names/<region>~<hash> {u, reg, t}, read and
   written inside it, holds the name for NAME_HOLD, so of two such saves at once the second sees the first. The
   account's own records and the guest a save carries a nation from (d.from) are no clash. Nations that already
   share a name keep it: only a change is asked about. */
const NAME_HOLD = 10 * 60000;
/* no nation may take a computer nation's name in its own region: the caller's world again (PR 6) */
const NAME_SETS = { real: new Map(DATA.regions.map(r => [r.id, new Set(r.npcs.map(x => fold(x.name)))])), fr: new Map(FR_NPCS.length ? [[FR_REG, new Set(FR_NPCS.map(x => fold(x.name)))]] : []) };
const npcNameSets = { get: reg => (inFr() ? NAME_SETS.fr : NAME_SETS.real).get(reg) };
export const nameKey = (reg, name) => reg + '~' + createHash('sha1').update(fold(name)).digest('hex');
async function nameFree(tx, db, who, p, d) {
  const f = fold(p.name);
  if (!f) return null;
  const mine = new Set([who.uid, typeof d.from === 'string' ? d.from : '']);
  const taken = () => refuse('name_taken', 'Another nation in your region already has this name. Choose another.');
  if (npcNameSets.get(p.reg)?.has(f)) taken();
  const ref = db.doc('names/' + nameKey(p.reg, p.name)), held = await tx.get(ref);
  if (held.exists && !mine.has(held.get('u')) && Date.now() - (held.get('t') || 0) < NAME_HOLD) taken();
  const qs = await db.collection('summaries').where('reg', '==', p.reg).select('name').get();
  for (const x of qs.docs) if (!mine.has(x.id) && fold(x.get('name')) === f) taken();
  return ref;
}
async function renamed(db, who) {
  const ref = db.doc('mod/' + who.uid), event = db.collection('adminAudit').doc();
  return db.runTransaction(async tx => {
    const [m, n] = await Promise.all([tx.get(ref), tx.get(db.doc('nations/' + who.uid))]);
    if (m.get('rename') !== true) return { ok: true };
    const name = text(n.get('name'), 80), before = String(m.get('name') || '');
    if (!n.exists || name.length < 2 || fold(name) === fold(before)) return { ok: false, why: 'unchanged' };
    tx.delete(ref);
    tx.create(event, { actor: who.uid, action: 'renamed', target: who.uid, name, reason: 'New name chosen after a forced rename; it was ' + text(before, 80), operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { ok: true };
  });
}

/* a nation's holiday (n.away {a, b}, game/edictum.html holiday mode): a member on holiday abstains when nothing else
   votes for its seat (asmSeatVote) */
const awayOf = n => { const w = n && n.away; return w && Number.isFinite(w.a) && Number.isFinite(w.b) && w.b > w.a ? { away: { a: w.a, b: w.b } } : {}; };
/* A Guest Nation's seat (5 Dec 2026): after its sixth edict a nation is summoned to the Assembly (game/edictum.html,
   ASJ: the edict asj-summons), and its answer, n.asj {t, k}, saved with the nation, gives a guest a seat as any member
   has, from the later of its answer and its first day. Not the chair: a guest cannot be Delegate, hold a post in the
   cabinet or be endorsed (gu on the record; game/edictum.html asmDelegateAt, asmCabinetAt). The time is the page's own,
   so it is held to the server's time of the save that carried it (lastSave) */
export function asjAt(n, lastSave) {
  const j = n && n.asj, t = j && typeof j === 'object' && !Array.isArray(j) && Number.isFinite(j.t) && j.t > 0 ? j.t : 0;
  return t && lastSave > 0 ? Math.min(t, lastSave) : t;
}
/* the bureau's tier III (2026-12-16, game/parts/js/2026-12-16-bureau-tier-three.js), as a sway reads it: the Consular
   Service's Honorary Consuls blocks (0-5, a job whose time is up counting) and whether it has a Station Chief. Kept beside
   the Assembly record (sx), not in it, so the engine never sees it */
export function swayBureau(n, now) {
  const L = n && typeof n.bl3 === 'object' && n.bl3 ? n.bl3 : {}, B = n && typeof n.bu3 === 'object' && n.bu3 ? n.bu3 : {}, w = n && n.buw;
  const due = !!(w && typeof w === 'object' && w.x === 3 && Number(w.d) <= now);
  const consul = L.cover === 'consul' || (due && w.k === 'cover' && w.u === 0 && w.ln === 'consul');
  let c = consul && Number.isInteger(B.cover) ? B.cover : 0, chief = B.chief === 1;
  if (due && consul && w.k === 'cover' && Number.isInteger(w.u)) c = Math.max(c, w.u);
  if (due && w.k === 'chief') chief = true;
  return { c: Math.max(0, Math.min(5, c)), chief };
}
/* what a sway may take from it: 2 more on the bonus's cap a block of Honorary Consuls and 4 for a Station Chief, and a
   third computer nation at gold III */
export function swayExtra(sx) {
  const c = sx && Number.isInteger(sx.c) ? Math.max(0, Math.min(5, sx.c)) : 0;
  return { b: 2 * c + (sx && sx.chief ? 4 : 0), k: c >= 5 ? 3 : 2 };
}
/* one nation's Assembly record. standing: an account that is not banned, disabled, hidden or removed; linked: a
   Registered Nation (a linked sign-in). A member is a Registered Nation in good standing, or a guest in good standing
   that has answered the Assembly's summons (asjAt) */
/* a nation's own script (n.scr, docs/script-studio.md) as the region may take it over; the page cleans what it draws */
const SCRIPT_MAX = 12000;
/* with k, what the numbers a nation never chose follow from (scrDef in the game: its seed, else its name) */
export const scriptOf = n => { const s = n && n.scr; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length || JSON.stringify(s).length > SCRIPT_MAX) return null; return { ...s, k: text(s.k || n.seed || n.name, 80) }; };
/* the page has every nation's script already (its own record), so the answer leaves it out */
const noScript = r => { if (!r.n.scr) return r; const { scr, ...n } = r.n; return { ...r, n }; };
function civicRecord(reg, saved, account, actor, standing, hidden, linked) {
  const generation = saved.createTime.toMillis(), born = account.get('nationGeneration') === generation ? account.get('nationAt') : generation;
  const a = actor?.get('generation') === generation ? actor.get('record') : { r: reg, e: [], s: [], v: [] };
  const n = nationJSON(saved), ts = saved.get('ts'), lastSave = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : saved.updateTime ? saved.updateTime.toMillis() : 0;
  const joined = linked ? 0 : asjAt(n, lastSave), valid = !!standing && (!!linked || joined > 0);
  // Never import political decisions from a legacy, player-writable JSON record. lastSave, the server's time of its
  // last save, tells an absent member (game/edictum.html asmAbsentAt). hal, the nation's gifts to the region's Hall of
  // Edicts, only tells the engine whether the hall is open (one more resolution in the rulebook, asmBookMax)
  return { id: saved.id, sx: swayBureau(n, Date.now()), n: { name: saved.get('name'), reg, founded: born, s: savedStats(n), flag: n.flag || {}, ...(scriptOf(n) ? { scr: scriptOf(n) } : {}), civicAffinity: cabinetAffinity(n), gw: n.gw || {}, civicAt: valid ? Math.max(born + DAY, joined) : 0, ...(valid && !linked ? { gu: 1 } : {}), lastSave, asm: a, ...(n.hal && typeof n.hal === 'object' ? { hal: n.hal } : {}), ...awayOf(n) }, generation, hidden };
}

/* the region's records as stored: every nation in it (dormant ones too: their endorsements and the computer
   nations' backing still count) with its ban, moderation, account and sign-in, and the Assembly's actors and
   last twelve cycles. tx: an action's transaction, or a read-only one (regionBase) */
async function regionRecords(tx, db, reg) {
  const root = db.doc('assemblyRegions/' + reg);
  const [meta, nations, actors, cycles, fell] = await Promise.all([
    tx.get(root), tx.get(db.collection('nations').where('reg', '==', reg)),
    tx.get(root.collection('actors')), tx.get(root.collection('cycles').orderBy('c', 'desc').limit(12)),
    tx.get(npcFallsRef(db, reg))
  ]);
  // Fresh provider data prevents an unlinked/disabled identity retaining political power through a cache: actions
  // and the closing of a cycle read it here, in their transaction; only the read-only view (regionBase) is kept.
  const users = [];
  for (let i = 0; i < nations.docs.length; i += 100) users.push(...(await getAuth().getUsers(nations.docs.slice(i, i + 100).map(s => ({ uid: s.id })))).users);
  const auth = new Map(users.map(u => [u.uid, u]));
  const records = [], byId = new Map(actors.docs.map(s => [s.id, s]));
  const checks = nations.empty ? [] : await tx.getAll(...nations.docs.flatMap(s => ['bans/','mod/','accountIdentity/'].map(p => db.doc(p+s.id))));
  for (const [index,saved] of nations.docs.entries()) {
    const [ban, mod, account] = checks.slice(index*3,index*3+3), generation = saved.createTime.toMillis();
    const u = auth.get(saved.id), standing = !!(u && !u.disabled && !ban.exists && !mod.get('hidden') && !(mod.get('removed') >= generation));
    records.push(civicRecord(reg, saved, account, byId.get(saved.id), standing, !!mod.get('hidden'), !!u && registered(u)));
  }
  return { root, meta, records, actors: byId, locks: cycles.docs.map(s => s.data()), worldNations: nations.docs, haalesh: reg === 'cloudspine' ? meta.get('haalesh') || null : null, falls: fallList(fell) };
}

async function regionState(tx, db, reg, now) {
  const base = await regionRecords(tx, db, reg);
  return { ...base, dh: base.meta.get('dh'), ...regionDue(reg, base.root, base.records, base.locks, now, base.haalesh, base.meta.get('dh'), base.falls) };
}

/* what the Assembly owes at `now`: cycles past their close to finalise and cycles to lock, as writes (pending),
   also added to locks. Cycles close in order, each keeping the rulebook as it leaves it (bk, bx) and its page in the
   Book of Resolutions (book: asmBook/{c}); the cycle locked now opens its debate on the Community Board (debate) */
function regionDue(reg, root, records, locks, now, haalesh, dh, falls) {
  const opts = { dh: Array.isArray(dh) ? dh : [], falls: falls || [] }, engine = assemblyEngine(reg, records, locks, haalesh, opts), c = engine.cycle(now);
  const pending = [], book = [], ident = {};
  let debate = null;
  const close = (L, eng) => {
    const at = eng.t0(L.c + 1) - 1, D = eng.delegate(records, at).D, V = eng.tally(L, L.c, records, at, D);
    /* the cycle's emergency session, closed a day after the Delegate called it: kept on the lock, so what it passed
       enters the rulebook with the cycle (game/edictum.html asmBookStep) */
    const E = eng.emergency(L.c);
    if (E) {
      const ED = eng.delegate(records, E.et1 - 1).D, EV = eng.emTally(E, L.c, records, E.et1 - 1, ED);
      L.em = [{ ...E, y: EV.y, n: EV.n, ok: EV.ok ? 1 : 0, f: now, ...(EV.vt ? { ve: EV.vt } : {}), ...(EV.cv ? { cv: EV.cv } : {}) }];
    }
    Object.assign(L, { y: V.y, n: V.n, ok: V.ok ? 1 : 0, f: now, r: reg, ...(V.vt ? { ve: V.vt } : {}), ...(V.cv ? { cv: V.cv } : {}) });
    const step = eng.bookStep(eng.book(L.c), L);
    L.bk = step.bk; if (step.bx.length) L.bx = step.bx; else delete L.bx;
    book.push([root.collection('asmBook').doc(String(L.c)), bookEntry(L, V, D)]);
    const id = L.ok ? identityOf(L, eng) : null;
    if (id) Object.assign(ident, id);
  };
  // Cut over at the current cycle; only protected cycles can become binding results.
  for (const L of locks.filter(L => L.c < c && !L.f).sort((a, b) => a.c - b.c)) {
    close(L, engine);
    pending.push([root.collection('cycles').doc(String(L.c)), L]);
  }
  const last = locks.length ? Math.max(...locks.map(L=>L.c)) : c-1;
  for(let next=Math.max(last+1,c-6);next<=c;next++){
    const currentEngine=assemblyEngine(reg,records,locks,haalesh,opts),L=currentEngine.pick(next,new Set(locks.map(x=>x.k)));
    if(L){
      L.lt=now;
      if(next<c)close(L,currentEngine);
      else{L.dt=debateId(next);debate=L;}
      locks.push(L);pending.push([root.collection('cycles').doc(String(next)),L]);
    }
  }
  return { pending, book, debate, c, ident: Object.keys(ident).length ? ident : null, engine: assemblyEngine(reg, records, locks, haalesh, opts) };
}

/* A passed decision for the region (Assembly round three, 29 Nov 2026) sets part of its identity:
   regionIdentity/<region> {mo: {x, c, by, bn, t}, fl: {id, nm, flag, c, by, bn, t}, dy: {m, d, ti, c, by, bn, t},
   sc: {id, nm, scr, c, by, bn, t} (a nation's script, as it was),
   tl: {a, b, na, nb, ti, c, by, bn, t}}, public to read, written only here. The banner keeps the flag as it was when the count closed. */
export function identityOf(L, eng) {
  const C = eng.cats[L.cat], rd = C && C.rd, at = eng.t0(L.c + 1), who = { c: L.c, by: text(L.by, 128), bn: text(L.bn, 40), t: at };
  if (rd === 'mo') { const x = text(L.ti, 60); return x ? { mo: { x, ...who } } : null; }
  if (rd === 'fl') {
    const t = typeof L.bf === 'string' ? eng.target(L.bf) : null;
    const flag = t && t.n && t.n.flag && typeof t.n.flag === 'object' ? JSON.parse(JSON.stringify(t.n.flag)) : null;
    return t && flag ? { fl: { id: L.bf, nm: text(t.n.name || L.bfn, 40), flag, ...who } } : null;
  }
  if (rd === 'sc') {
    const t = typeof L.bf === 'string' ? eng.target(L.bf) : null, scr = t && scriptOf(t.n);
    return scr ? { sc: { id: L.bf, nm: text(t.n.name || L.bfn, 40), scr: JSON.parse(JSON.stringify(scr)), ...who } } : null;
  }
  if (rd === 'dy') { const m = L.dy && L.dy.m, d = L.dy && L.dy.d; return Number.isInteger(m) && Number.isInteger(d) ? { dy: { m, d, ti: text(L.ti, 60), ...who } } : null; }
  /* the region's own World Gateway (30 Dec 2026, docs/world-gateway.md): its name; every nation pays in (gateway.js, gwFund) */
  if (rd === 'gw') { const ti = text(L.ti, 60); return ti ? { gw: { ti, ...who } } : null; }
  /* the region's trunk line (part 3 of the region's ventures, docs/region-ventures.md): the two nations at its ends, by
     id and by name as they were, and its name (the title); the game charts and follows it */
  if (rd === 'tl') {
    const ok = id => typeof id === 'string' && id.length > 0 && id.length <= 128;
    return ok(L.ta) && ok(L.tb) && L.ta !== L.tb ? { tl: { a: L.ta, b: L.tb, na: text(L.tan, 40), nb: text(L.tbn, 40), ti: text(L.ti, 60), ...who } } : null;
  }
  return null;
}

/* A finished cycle in the Book of Resolutions (assemblyRegions/{reg}/asmBook/{c}): the resolution and its count, with
   how each player member voted (vm), the reasons they gave (vx), the computer nations' votes (nv), the player members
   at the close (vu: also how an account's deletion finds its votes, functions/index.js), the Delegate's weight (dl) and
   how a seat whose member did not vote itself was counted (vb: 'p' lent, 's' standing instruction, 'h' on holiday) */
function bookEntry(L, V, D) {
  const vm = {}, vx = {}, nv = {}, vu = [], vb = {};
  for (const r of V.rows) {
    if (r.npc) { if (r.v !== null) nv[r.id] = r.v; continue; }
    vu.push(r.id);
    if (!r.t) continue;
    vm[r.id] = r.v; if (r.x) vx[r.id] = r.x; if (r.vb) vb[r.id] = r.vb;
  }
  const { bk, ...rest } = L;
  return { ...rest, vm, vx, nv, vu, ...(Object.keys(vb).length ? { vb } : {}), ...(D ? { dl: { id: D.id, w: V.rows.find(r => r.id === D.id)?.w || 1 } } : {}) };
}

/* The debate of the resolution at the vote: a topic on its region's Community Board, opened by the Assembly's clerk
   (functions/board.js; as: it shows as the Assembly, not as a nation or the Edictum team). Its id follows from the
   cycle, so the lock names it (dt) and a second try writes the same topic. */
export const debateId = c => 'AsmDebate' + String(c).padStart(11, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DECIDE = {
  reggate: L => `It would have the region build a Gateway of its own, “${L.ti}”: every nation may give materials for it, and once it opens, any nation with a tier II Airport or better can fly to other regions from it.`,
  regmotto: L => `It would make “${L.ti}” the region’s motto.`,
  regbanner: L => `It would make the flag of ${L.bfn || 'a nation of the region'} the region’s banner.`,
  regscript: L => `It would have the region write its name and its motto in the script of ${L.bfn || 'a nation of the region'}.`,
  regday: L => L.dy && MONTHS[L.dy.m - 1] ? `It would make ${L.dy.d} ${MONTHS[L.dy.m - 1]} the region’s day, a holiday in every member nation.` : '',
  regtrunk: L => `It would charter the region’s trunk line, a railway from ${L.tan || 'one nation'} to ${L.tbn || 'another'}, built stretch by stretch by the nations along it. Once it runs from end to end, every station city on it works 5% more, and every nation of the region trades 2% more with every other.`
};
function debateTopic(reg, L, t1, now) {
  const R = regData(reg), name = 'The ' + (R ? R.name : reg) + ' Assembly';
  const when = new Date(t1).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const how = L.w === 'd' ? ', at the Delegate’s choosing' : L.w === 's' ? ', as the proposal with the most support' : '';
  const first = L.w === 'n' ? `No member tabled a proposal in time, so ${L.bn} has put one of its own to the vote: “${L.ti}”.` : `${L.bn} has put “${L.ti}” to the vote${how}.`;
  const tn = L.tn || 'a nation of the region';
  const named = !L.tg ? '' : L.cat === 'condemn' ? `It would condemn ${tn} for a week, and ${tn} may answer it here. A condemnation passes only with two votes for every one against.` : L.cat === 'sanction' ? `It would put ${tn} under sanctions for a fortnight: every member's trade with ${tn} would deliver a quarter less, and ${tn} may answer it here. Sanctions pass only with two votes for every one against.` : `It would commend ${tn} for a week.`;
  const rd = DECIDE[L.cat] ? DECIDE[L.cat](L) : '';
  const x = [first, L.rp ? `It would repeal “${L.rt || 'a resolution in force'}” and lift its effects from every member.` : '', named, rd, L.tx ? `“${L.tx}”` : '',
    `The count closes at 00:00 UTC on ${when}. Cast your vote on the Assembly page, and make your case here.`].filter(Boolean).join('\n\n');
  return { a: 'assembly', nm: name, rg: reg, as: true, rl: 'Clerk of the Assembly', ti: text(`Resolution No. ${L.c + 1}: ${L.ti}`, 120), x, tg: 'assembly', t: now, la: now, rc: 0 };
}

/* The region's Delegates, one after another (dh on assemblyRegions/<reg>: [{u, t}], u '' for an empty chair; gap
   audit, 28 Nov 2026). A Delegate's terms were kept only in its own record's local part (game/edictum.html, asm.d),
   which no other player reads, so the Dispatch, the Flock, the banner's "in the chair since" and a nation's honours
   never told anyone else of them. Noted when an action, a cycle closed or locked, or a view that finds the chair
   changed writes the root document. The first entry (f) is the chair as the list began, empty or held, a held one's
   start unknown; so the first Delegate after an empty chair is news. delegateNext gives the new list, or null when the
   chair is as the list ends. */
const DH_MAX = 40;
const dhList = dh => Array.isArray(dh) ? dh.filter(x => x && typeof x.u === 'string' && Number.isFinite(x.t)) : [];
export function delegateNext(dh, id, now) {
  const list = dhList(dh), last = list[list.length - 1];
  if (last && last.u === id) return null;
  return [...list, { u: id, t: now, ...(last ? {} : { f: 1 }) }].slice(-DH_MAX);
}
/* what the account may do in the Assembly: a Registered Nation from its first day; a guest once it has answered the
   summons (joined), from the later of that and its first day (its record's civicAt, readyAt); neither while moderated */
function accountOf(ctx, uid, now, e) {
  if (e.kind !== 'guest') return { kind: e.kind, readyAt: e.readyAt, eligible: e.kind === 'registered' && now >= e.readyAt && !e.moderated, reason: e.moderated ? 'moderated' : '' };
  const r = ctx.records.find(x => x.id === uid), joined = asjAt(e.n, 0) > 0, readyAt = r && r.n.civicAt ? r.n.civicAt : e.readyAt;
  return { kind: 'guest', readyAt, eligible: joined && !!(r && r.n.civicAt) && now >= readyAt && !e.moderated, reason: e.moderated ? 'moderated' : '', ...(joined ? { joined: 1 } : {}) };
}
function output(ctx, uid, now, e) {
  const st = ctx.engine.state(now);
  const simpleD = D => D ? { id: D.id, k: D.k, by: D.by, np: D.np } : null;
  // the rulebook travels with the latest finished cycle only: the game folds the rest in as the server does
  const lastF = ctx.locks.reduce((m, L) => L.f && L.c > m ? L.c : m, -Infinity);
  const locks = ctx.locks.map(L => { if (L.c === lastF || !L.bk) return L; const { bk, ...rest } = L; return rest; });
  /* the emergency session of the cycle and its count, the order of the day, the cabinet and whether the Delegate is away
     (game/edictum.html asmEmOf, asmOrderAt, asmCabinetAt, asmDelAway) */
  return { c: st.c, t0: st.t0, t1: st.t1, now, reg: e.n.reg, cur: st.cur, D: simpleD(st.D),
    recs: ctx.records.filter(r=>!r.hidden||r.id===uid).map(noScript), locks, V: st.V ? { ...st.V, rows: st.V.rows.map(({ n, ...row }) => row) } : null,
    E: st.E || null, EV: st.EV ? { ...st.EV, rows: st.EV.rows.map(({ n, ...row }) => row) } : null, od: st.od || null, cab: st.cab, away: st.away ? 1 : 0,
    info: [...st.DD.info].map(([id, v]) => [id, { k: v.k, by: v.by, np: v.np, reach: v.reach, ...(v.ab ? { ab: 1 } : {}) }]),
    npc: st.DD.npc.map(b => ({ id: b.x.id, player: b.r?.id || '', a: b.a })),
    account: accountOf(ctx, uid, now, e),
    own: ctx.records.find(r => r.id === uid)?.n.asm || { r: e.n.reg, e: [], s: [], v: [] }, dh: dhList(ctx.dh) };
}

/* Every player's game asks for the Assembly ('state') while it is open, so the region-wide part is kept here,
   per region, for a minute (REGION_TTL), and read again at once when the region's root document changes:
   every action and every cycle closed or locked writes it in the same transaction. Other nations' saves,
   registrations and moderation reach the view within that minute; the caller's own record and account are
   read on every call. Nothing binding uses it: actions and the closing of a cycle run in a transaction on
   fresh records, as before. Shared by concurrent requests, so nothing here changes a cached record. Kept for each
   database (functions/db.js), so the Forbidden Reach's never answer a real request, nor the other way round. */
const REGION_TTL = 60000, regionCaches = perDb(() => new Map()), closings = perDb(() => new Map()), chairs = perDb(() => new Map());
const rootKey = meta => meta.exists ? String(meta.updateTime.valueOf()) : '';
function regionBase(db, reg, key) {
  const regionCache = regionCaches(db), hit = regionCache.get(reg);
  if (hit && hit.key === key && Date.now() - hit.at < REGION_TTL) return hit.p;
  const entry = { key, at: Date.now() };
  // read-only: one consistent snapshot of the region, without the locks a transaction holds against saves
  entry.p = db.runTransaction(tx => regionRecords(tx, db, reg), { readOnly: true });
  entry.p.then(base => { entry.key = rootKey(base.meta); }, () => { if (regionCache.get(reg) === entry) regionCache.delete(reg); });
  regionCache.set(reg, entry);
  return entry.p;
}

/* a region's Delegate as the Assembly has it now, for a seat acting at the World Assembly Council (council.js): the same
   kept region view as the Assembly page's (one read of its root within the minute) */
async function councilDelegate(db, reg) {
  const meta = await db.doc('assemblyRegions/' + reg).get(), base = await regionBase(db, reg, rootKey(meta));
  const now = Date.now(), eng = assemblyEngine(reg, base.records, base.locks, base.haalesh, { dh: meta.get('dh') || [], falls: base.falls }), D = eng.delegate(base.records, now).D;
  if (!D) return null;
  const r = base.records.find(x => x.id === D.id), ev = eng.cabinet(now, D).e, er = ev && base.records.find(x => x.id === ev);
  return { id: D.id, nm: r ? text(r.n.name, 80) : '', k: D.k || 0, env: er ? { id: er.id, nm: text(er.n.name, 80) } : null };
}
/* who takes part in the vote on a region's symbols (region-symbols.js): the members with a seat in its Assembly now, its
   Delegate, and the Vice-Delegate standing in for one who is away; from the same kept region view. The clock asks too */
export async function regionSeats(db, reg) {
  const meta = await db.doc('assemblyRegions/' + reg).get(), base = await regionBase(db, reg, rootKey(meta));
  const now = Date.now(), eng = assemblyEngine(reg, base.records, base.locks, base.haalesh, { dh: meta.get('dh') || [], falls: base.falls }), D = eng.delegate(base.records, now).D;
  const seat = n => !!n.civicAt && n.civicAt <= now && (!n.asm.o || n.asm.j > n.asm.o), nm = r => text(r.n.name, 80) || 'A nation';
  const v = D && eng.away(D, now) ? (eng.cabinet(now, D) || {}).v || '' : '';
  return { D: D ? { id: D.id, nm: nm(D.r) } : null, stand: v, members: base.records.filter(x => seat(x.n)).map(x => ({ id: x.id, nm: nm(x) })) };
}
/* who may post a region's events in the Almanac (almanac-events.js): its Delegate and cabinet (the Vice-Delegate, the
   Envoy, the Herald) as the Assembly has them now, from the same kept region view */
async function regionOfficers(db, reg) {
  const meta = await db.doc('assemblyRegions/' + reg).get(), base = await regionBase(db, reg, rootKey(meta));
  const now = Date.now(), eng = assemblyEngine(reg, base.records, base.locks, base.haalesh, { dh: meta.get('dh') || [], falls: base.falls }), D = eng.delegate(base.records, now).D;
  if (!D) return [];
  const c = eng.cabinet(now, D) || {};
  return [D.id, c.v, c.e, c.h].filter(x => typeof x === 'string' && x);
}
/* the seats' flags, for the Council's page: read from their saved nations, kept ten minutes in this instance (for each
   database) */
const flagMemos = perDb(() => new Map());
async function councilFlags(db, ids) {
  const flagMemo = flagMemos(db), now = Date.now(), want = [...new Set(ids)].filter(id => typeof id === 'string' && /^[\w-]{1,128}$/.test(id)), out = {};
  const miss = want.filter(id => { const m = flagMemo.get(id); if (m && now - m.t < 600000) { out[id] = m.f; return false; } return true; });
  if (miss.length) for (const s of await db.getAll(...miss.map(id => db.doc('nations/' + id)))) {
    const n = nationJSON(s), f = n.flag && typeof n.flag === 'object' ? n.flag : null;
    flagMemo.set(s.id, { t: now, f }); out[s.id] = f;
  }
  return out;
}

/* op 'state' from the kept region; null when the transactional path must answer instead */
async function regionView(db, who, waited) {
  const now = Date.now();
  const { e, meta } = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, hidden: true });
    return { e, meta: regions.has(e.n.reg) ? await tx.get(db.doc('assemblyRegions/' + e.n.reg)) : null };
  }, { readOnly: true });
  const reg = e.n.reg, uid = who.uid;
  // the region's query would not find this nation: the transactional path answers, as it always has
  if (!meta || e.saved.get('reg') !== reg) return null;
  const base = await regionBase(db, reg, rootKey(meta));
  const mine = civicRecord(reg, e.saved, e.account, base.actors.get(uid), !e.moderated, !!e.mod.get('hidden'), who.registered);
  const records = base.records.filter(r => r.id !== uid), at = records.findIndex(r => r.id > uid);
  records.splice(at < 0 ? records.length : at, 0, mine);  // in the query's order, by document id
  const locks = base.locks.map(L => ({ ...L })), due = regionDue(reg, base.root, records, locks, now, base.haalesh, meta.get('dh'), base.falls);
  const chair = delegateNext(meta.get('dh'), due.engine.state(now).D?.id || '', now);
  if (!due.pending.length && !chair) return output({ records, locks, engine: due.engine, dh: meta.get('dh') }, uid, now, e);
  // a cycle to close or lock: one transaction per region at a time here, and the rest read what it wrote
  const closing = closings(db), busy = closing.get(reg);
  if (busy && !waited) { await busy.catch(() => {}); return regionView(db, who, true); }
  /* fresh: the chair this cached view saw change is read again after, whether or not the transaction found it so */
  const run = assemblyTx(db, who, { op: 'state' }, undefined, !due.pending.length);
  closing.set(reg, run);
  try { return await run; } finally { if (closing.get(reg) === run) closing.delete(reg); }
}

/* A player visiting another region, or an admin observing one (the game's observer mode, OBS), reads its Assembly as a
   player there sees it, without a seat: the same cached region view, with no record of their own, and nothing closed or
   locked on their account. A player needs a saved nation and no ban (as for reading their own region's); an admin
   needs neither. */
async function mayObserve(db, who) {
  if (who.admin) return;
  await db.runTransaction(tx => eligibility(tx, who, { linked: false, hidden: true }), { readOnly: true });
}
async function observeView(db, who, reg) {
  if (!regions.has(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
  await mayObserve(db, who);
  const now = Date.now(), meta = await db.doc('assemblyRegions/' + reg).get();
  const base = await regionBase(db, reg, rootKey(meta));
  const records = base.records.slice(), locks = base.locks.map(L => ({ ...L })), due = regionDue(reg, base.root, records, locks, now, base.haalesh, meta.get('dh'), base.falls);
  return output({ records, locks, engine: due.engine, dh: meta.get('dh') }, '', now, { n: { reg }, kind: 'observer', readyAt: 0, moderated: false });
}

/* The Book of Resolutions: a region's finished cycles, newest first, a page at a time (before: the cycle to start
   below), each with its count and how the members voted. Any nation reads its own region's, and the one it visits;
   an admin observing reads the one it observes. A cycle closed before the Book was kept (no asmBook/{c}) is written
   up once from its lock and its votes, so the reads that takes happen only the first time. */
export const BOOK_PAGE = 12;
async function bookRead(db, who, d) {
  let reg = '';
  if (typeof d.obs === 'string' && d.obs) {
    if (!regions.has(d.obs)) throw new HttpsError('invalid-argument', 'Choose a region.');
    await mayObserve(db, who);
    reg = d.obs;
  } else reg = (await db.runTransaction(tx => eligibility(tx, who, { linked: false, hidden: true }), { readOnly: true })).n.reg;
  if (!regions.has(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
  const root = db.doc('assemblyRegions/' + reg), before = Number.isSafeInteger(d.before) ? d.before : null;
  let q = root.collection('cycles').orderBy('c', 'desc');
  if (before !== null) q = q.where('c', '<', before);
  const cycles = (await q.limit(BOOK_PAGE + 1).get()).docs.map(s => s.data()).filter(L => Number.isInteger(L.c));
  const more = cycles.length > BOOK_PAGE, locks = cycles.slice(0, BOOK_PAGE).filter(L => L.f);
  const kept = locks.length ? await db.getAll(...locks.map(L => root.collection('asmBook').doc(String(L.c)))) : [];
  const out = [], late = [];
  for (const [i, L] of locks.entries()) {
    if (kept[i].exists) { out.push(kept[i].data()); continue; }
    const vs = await root.collection('cycles').doc(String(L.c)).collection('votes').get(), vm = {}, vx = {};
    for (const v of vs.docs) { const x = v.data(); if (x.key !== L.k || ![-1, 0, 1].includes(x.value)) continue; vm[v.id] = x.value; if (typeof x.why === 'string' && x.why) vx[v.id] = text(x.why, 100); }
    const { bk, ...rest } = L, entry = { ...rest, vm, vx, nv: {}, vu: Object.keys(vm) };
    out.push(entry); late.push([root.collection('asmBook').doc(String(L.c)), entry]);
  }
  if (late.length) { const b = db.batch(); for (const [ref, entry] of late) b.set(ref, entry); await b.commit().catch(() => {}); }
  return { reg, list: out, more, next: cycles.length ? cycles[Math.min(cycles.length, BOOK_PAGE) - 1].c : null };
}

async function assembly(db, who, d) {
  let out;
  if (d.op === 'state' && typeof d.obs === 'string' && d.obs) out = await observeView(db, who, d.obs);
  else if (d.op === 'state') out = await regionView(db, who) || await assemblyTx(db, who, d);
  else out = await assemblyTx(db, who, d);
  await noteSeat(db, out);
  return out;
}
/* the region's seat at the World Assembly Council (council.js, wacNote): its Delegate as this answer has it, noted when it
   changed or now and then, never at the cost of the answer */
async function noteSeat(db, out) {
  try {
    if (!out || !regions.has(out.reg)) return;
    const D = out.D, r = D && (out.recs || []).find(x => x.id === D.id), ev = out.cab && out.cab.e, er = ev && (out.recs || []).find(x => x.id === ev);
    await wacNote(db, regions, out.reg, D && D.id ? { id: D.id, nm: r ? text(r.n.name, 80) : '', k: D.k || 0, env: er ? { id: er.id, nm: text(er.n.name, 80) } : null } : null);
  } catch (e) { console.warn('council: seat not noted', e.message); }
}

/* The Delegate names the region's newspaper (the game's Daily Dispatch) and gives it a motto: press/<region> {nm, mo,
   by, bn, t}, which every player of the region reads. Empty fields put the paper back to its own name. The same
   Delegate may change them once every six hours; a new Delegate may at once. Moderators reset them (functions/admin.js,
   press_reset), and the advertisements they remove share the document (x). */
const PAPER_NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’&.,-]*$/u, PAPER_MOTTO = /^[\p{L}\p{N} '’&.,;:!?()“”"-]*$/u;
async function paperName(tx, db, reg, who, mine, d, now) {
  const nm = text(d.name, 40), mo = text(d.motto, 90), ref = db.doc('press/' + reg);
  if (nm && (nm.length < 3 || !PAPER_NAME.test(nm) || !/\p{L}/u.test(nm))) throw new HttpsError('invalid-argument', 'A name for the paper has 3 to 40 letters, numbers, spaces and simple punctuation.');
  if (mo && (!PAPER_MOTTO.test(mo) || !/\p{L}/u.test(mo))) throw new HttpsError('invalid-argument', 'A motto has up to 90 letters, numbers, spaces and simple punctuation.');
  if (mo && !nm) throw new HttpsError('invalid-argument', 'Give the paper a name before its motto.');
  const s = await tx.get(ref);
  if (s.get('by') === who.uid && now - (Number(s.get('t')) || 0) < 6 * 3600000) refuse('paper_cooldown', 'The Delegate can rename the paper once every six hours.');
  return { ref, doc: { nm, mo, by: who.uid, bn: text(mine?.n?.name, 40), t: now } };
}
export async function settleAssemblyRegion(db,reg,now=Date.now()){
  if(!regions.has(reg))throw new Error('Unknown Assembly region.');
  return assemblyTx(db,{system:true,uid:''},{op:'state',reg},now);
}
async function assemblyTx(db, who, d, systemNow, fresh) {
  const action = d.op !== 'state';
  let written = '', paper = null, seen = '';
  const out = await db.runTransaction(async tx => {
    const now = who.system ? systemNow : Date.now();
    if(who.system&&d.op!=='state')throw new Error('The server clock cannot take player actions.');
    const e = who.system ? {n:{reg:d.reg},kind:'system',readyAt:0,moderated:false} : await eligibility(tx, who, { linked: false, hidden: !action });
    /* a Guest Nation acts once it has answered the Assembly's summons (asjAt); every nation from its first day */
    if (action && !who.registered && !asjAt(e.n, 0)) refuse('summons_required', 'A Guest Nation takes its seat in the Assembly by answering the Assembly’s summons, which comes after its sixth edict. A linked sign-in gives a seat as well.');
    if (action && now < e.readyAt) throw new HttpsError('failed-precondition', 'Assembly participation unlocks 24 hours after your nation was founded.', { code: 'nation_too_young', readyAt: e.readyAt });
    const reg = e.n.reg, ctx = await regionState(tx, db, reg, now), mine = ctx.records.find(r => r.id === who.uid);
    if (action && !who.registered && !(mine && mine.n.civicAt && mine.n.civicAt <= now)) refuse('summons_required', 'Your seat in the Assembly is not ready yet. Refresh the Assembly in a moment.');
    const st = ctx.engine.state(now), a = mine ? structuredClone(mine.n.asm) : {r:reg,e:[],s:[],v:[]}, previousProposal = a.p, op = d.op;
    if (action && a.o && (!a.j || a.j <= a.o) && op !== 'rejoin') refuse('resigned', 'Rejoin the Assembly before taking political actions.');
    const queue = ctx.records.filter(r => r.n.asm.p).map(r => ({ r, p: r.n.asm.p, k: ctx.engine.key(r.id, r.n.asm.p) }));
    const emKeys = ctx.engine.emKeys();
    const queued = k => queue.find(x => x.k === k && ctx.engine.cycle(x.p.t) >= ctx.c - 2 && !ctx.locks.some(L => L.k === k) && !emKeys.has(k));
    /* the Delegate and its cabinet (game/edictum.html asmCabinetAt): the Vice-Delegate uses the Delegate's powers at home
       while the Delegate is away (no save for three days), the Herald speaks for it (the message and the paper). What
       they set that the Delegate's record holds (the agenda, the message) goes in the Delegate's record (dRec) */
    const isD = !!st.D && st.D.id === who.uid, cab = ctx.engine.cabinet(now, st.D), away = ctx.engine.away(st.D, now);
    const standIn = !isD && !!st.D && cab.v === who.uid && away, herald = !isD && !!st.D && cab.h === who.uid;
    const dMine = st.D && ctx.records.find(r => r.id === st.D.id);
    let dRec = null;
    const delegateRecord = () => { if (isD) return a; if (!dRec) dRec = structuredClone(dMine.n.asm); return dRec; };
    const E = st.E, atVote = k => (st.cur && st.cur.k === k && now < st.t1) ? st.cur : (E && E.k === k && now < E.et1) ? E : null;
    if (op === 'vote') {
      /* the cycle's resolution, or its emergency session while that is open */
      const L = d.cycle === ctx.c ? atVote(d.key) : null;
      if (![-1,0,1].includes(d.vote) || !L) refuse('vote_closed', 'This vote has closed or changed. Refresh the Assembly.');
      /* the reason a member gives for its vote, shown beside it (up to 100 characters) */
      const why = text(d.why, 100);
      a.v = [...(a.v || []).filter(v => v.c >= ctx.c - 3 && !(v.c === ctx.c && v.k === L.k)), { c: ctx.c, k: L.k, v: d.vote, t: now, ...(why ? { x: why } : {}) }];
    } else if (op === 'propose') {
      const ti = text(d.title, 60), body = text(d.body, 280);
      /* a repeal names a resolution in the rulebook, and takes its category and strength from it */
      let category = d.category, strength = d.strength, repeal = null, named = null;
      if (!d.edit && typeof d.repeal === 'string' && d.repeal) {
        repeal = ctx.engine.book(ctx.c).find(x => x.k === d.repeal);
        if (!repeal) refuse('repeal_gone', 'That resolution is no longer in the rulebook.');
        category = repeal.cat; strength = repeal.g ? 1 : 0;
      }
      if (ti.length < 4 || body.length < 10 || !own(ctx.engine.cats, category) || ctx.engine.cats[category].story || ![0,1].includes(strength)) throw new HttpsError('invalid-argument', 'Choose a category, title and proposal text.');
      /* a decision for the region: its motto (the title), its banner (a nation of the region whose flag it flies) or its day */
      const rd = repeal ? '' : ctx.engine.cats[category].rd || '';
      const current = a.p && queued(ctx.engine.key(who.uid, a.p));
      if (d.edit) {
        if (!current) refuse('proposal_locked', 'This proposal can no longer be edited.');
        Object.assign(a.p, { ti, tx: body, ed: now });
      } else {
        if (current || (a.p && st.cur?.k === ctx.engine.key(who.uid,a.p))) refuse('proposal_exists', 'You already have a proposal before the Assembly.');
        if (a.pw && now - a.pw < 6 * 3600000) refuse('proposal_cooldown', 'Wait six hours after withdrawing a proposal.');
        /* a commendation or a condemnation names one nation of the region (game/edictum.html asmTgWhy), always mild */
        const mark = repeal ? '' : ctx.engine.mark(category);
        if (mark) {
          const target = typeof d.target === 'string' ? d.target : '', why = ctx.engine.named(target, mark, now, who.uid);
          if (why) refuse('invalid_target', why);
          named = { tg: target, tn: text(ctx.engine.target(target).n.name, 40) }; strength = 0;
        }
        let decided = null;
        if (rd === 'fl') {
          const target = typeof d.banner === 'string' ? d.banner : '', t = target ? ctx.engine.target(target) : null;
          if (!t || !t.n || !t.n.flag) refuse('invalid_target', 'Choose a nation of the region whose flag the region should fly.');
          decided = { bf: target, bfn: text(t.n.name, 40) };
        } else if (rd === 'sc') {
          const target = typeof d.banner === 'string' ? d.banner : '', t = target ? ctx.engine.target(target) : null;
          if (!t || !t.n || !scriptOf(t.n)) refuse('invalid_target', 'Choose a nation of the region that has designed its own script.');
          decided = { bf: target, bfn: text(t.n.name, 40) };
        } else if (rd === 'tl') {
          /* the trunk line: two different nations of the region at its ends. How far apart their capitals lie, and
             whether the last one is open yet, the game checks: the server has no map */
          const ends = Array.isArray(d.ends) ? d.ends : [], ta = typeof ends[0] === 'string' ? ends[0] : '', tb = typeof ends[1] === 'string' ? ends[1] : '';
          const A = ta ? ctx.engine.target(ta) : null, B = tb ? ctx.engine.target(tb) : null;
          if (!A || !B || !A.n || !B.n || ta === tb) refuse('invalid_target', 'Choose two different nations of the region for the trunk line’s ends.');
          decided = { ta, tb, tan: text(A.n.name, 40), tbn: text(B.n.name, 40) };
        } else if (rd === 'dy') {
          const m = d.month, day = d.day;
          if (!Number.isInteger(m) || !Number.isInteger(day) || m < 1 || m > 12 || day < 1 || new Date(Date.UTC(2027, m - 1, day)).getUTCMonth() !== m - 1) throw new HttpsError('invalid-argument', 'Choose a day of the year for the region.');
          decided = { dy: { m, d: day } };
        }
        if (rd) strength = 0;
        a.p = { t: now, ti, tx: body, c: category, g: strength, ...(repeal ? { rp: repeal.k, rt: text(repeal.ti, 60) } : {}), ...(named || {}), ...(decided || {}) };
      }
    } else if (op === 'withdraw') {
      if (!a.p || st.cur?.k === ctx.engine.key(who.uid, a.p) || (E && E.k === ctx.engine.key(who.uid, a.p) && now < E.et1)) refuse('proposal_locked', 'A proposal at the vote cannot be withdrawn.');
      a.pw = now; delete a.p;
    } else if (op === 'endorse' || op === 'support') {
      const endorse = op === 'endorse', key = endorse ? 'i' : 'k', target = endorse ? d.target : d.key;
      const valid = endorse ? ctx.records.find(r => r.id === target && r.id !== who.uid && r.n.civicAt && r.n.civicAt <= now && (!r.n.asm.o || r.n.asm.j > r.n.asm.o)) : queued(target);
      if (typeof d.on !== 'boolean') throw new HttpsError('invalid-argument', 'Choose whether to support or withdraw.');
      /* an endorsement is a vote for the chair, which a Guest Nation cannot hold (civicRecord, gu) */
      if (d.on && endorse && valid && valid.n.gu) refuse('guest_chair', 'A Guest Nation cannot stand for Delegate, so it cannot be endorsed. Once it links a sign-in, it can.');
      if (d.on && (!valid || (!endorse && valid.r.id === who.uid))) refuse('invalid_target', 'That nation or proposal is not eligible.');
      const field = endorse ? 'e' : 's', entries = a[field] || [], active = entries.find(x => x[key] === target && !x.w);
      if (d.on === true && !active) {
        if (entries.filter(x => !x.w).length >= (endorse ? 24 : 12)) refuse('limit', 'You have reached the active support limit.');
        if (endorse && entries.some(x => x.i === target && now - x.w < DAY)) refuse('endorsement_cooldown', 'Wait 24 hours before endorsing that nation again.');
        entries.push({ [key]: target, t: now });
      } else if (d.on === false && active) active.w = now;
      a[field] = entries.filter(x => !x.w || now - x.w < 4 * DAY);
    } else if (op === 'endorseMany') {
      /* endorse several members at once (the Members tab: an alliance's members, or neighbours): the same rules as one at a
         time, skipping any that cannot be endorsed now; at most the active limit in all */
      const ids = Array.isArray(d.targets) ? [...new Set(d.targets.filter(x => typeof x === 'string' && x && x.length <= 128))].slice(0, 24) : [];
      if (!ids.length) throw new HttpsError('invalid-argument', 'Choose the members to endorse.');
      const entries = a.e || [];
      let added = 0;
      for (const target of ids) {
        if (target === who.uid || entries.some(x => x.i === target && !x.w)) continue;
        const valid = ctx.records.find(r => r.id === target && r.n.civicAt && r.n.civicAt <= now && !r.n.gu && (!r.n.asm.o || r.n.asm.j > r.n.asm.o));
        if (!valid || entries.some(x => x.i === target && now - x.w < DAY)) continue;
        if (entries.filter(x => !x.w).length >= 24) break;
        entries.push({ i: target, t: now }); added++;
      }
      if (!added) refuse('invalid_target', 'Every one of them is endorsed already, or cannot be endorsed just now.');
      a.e = entries.filter(x => !x.w || now - x.w < 4 * DAY);
    } else if (op === 'standing') {
      /* standing instructions: how the seat votes, by subject, when the member has not voted itself (asmSeatVote) */
      const si = d.si && typeof d.si === 'object' && !Array.isArray(d.si) ? d.si : null;
      if (!si) throw new HttpsError('invalid-argument', 'Choose how your seat should vote.');
      const out = {};
      for (const [k, v] of Object.entries(si)) { if (!own(ctx.engine.cats, k) || ctx.engine.cats[k].story) continue; if ([1, 0, -1].includes(v)) out[k] = v; }
      if (Object.keys(out).length) { a.si = out; a.sit = now; } else { delete a.si; delete a.sit; }
    } else if (op === 'proxy') {
      /* lending the vote: the seat votes as another player member does, when the member has not voted itself */
      const target = typeof d.target === 'string' ? d.target : '';
      if (!target) delete a.px;
      else {
        const valid = target !== who.uid && ctx.records.find(r => r.id === target && r.n.civicAt && r.n.civicAt <= now && (!r.n.asm.o || r.n.asm.j > r.n.asm.o));
        if (!valid) refuse('invalid_target', 'Choose another member of the Assembly to follow.');
        a.px = { u: target, t: now };
      }
    } else if (op === 'agenda' || op === 'message' || op === 'paper') {
      const may = isD || standIn || (herald && op !== 'agenda');
      if (!may) refuse('delegate_required', op === 'agenda' ? 'Only the current Delegate, or its Vice-Delegate while it is away, can do that.' : 'Only the current Delegate, its Herald, or its Vice-Delegate while it is away, can do that.');
      if (op === 'paper') paper = await paperName(tx, db, reg, who, mine, d, now);
      else if (op === 'agenda') {
        if (ctx.locks.some(L => L.c === ctx.c + 1)) refuse('agenda_scheduled', 'The next vote is already scheduled. These proposals remain queued for later cycles.');
        if (!queued(d.key)) refuse('invalid_target', 'Choose a queued proposal.');
        const dr = delegateRecord();
        if (dr.a?.k === d.key && dr.a.c === ctx.c + 1) delete dr.a;
        else dr.a = { c: ctx.c + 1, k: d.key, t: now, ...(isD ? {} : { by: who.uid }) };
      } else {
        const x = text(d.message, 100), dr = delegateRecord();
        if (dr.m && now - dr.m.t < 3600000 && dr.m.x !== x) refuse('message_cooldown', 'The Delegate’s message can change once an hour.');
        dr.m = { x, t: now, ...(isD ? {} : { by: who.uid, bp: standIn ? 'v' : 'h' }) };
      }
    } else if (op === 'veto') {
      /* the Delegate's veto: the resolution at the vote (or at the emergency vote) then passes only with two votes for
         every one against (game/edictum.html asmTally). Once in four cycles; not on its own proposal */
      if (!isD) refuse('delegate_required', 'Only the current Delegate can veto.');
      const L = d.cycle === ctx.c ? atVote(d.key) : null;
      if (!L) refuse('vote_closed', 'This vote has closed or changed. Refresh the Assembly.');
      if (L.by === who.uid) refuse('veto_own', 'The Delegate cannot veto its own proposal.');
      if (ctx.engine.cats[L.cat]?.story) refuse('veto_story', 'This vote cannot be vetoed.');
      if (ctx.engine.veto(L, ctx.c)) refuse('veto_done', 'This resolution has been vetoed already.');
      if (a.vt && Number.isInteger(a.vt.c) && ctx.c - a.vt.c < VETO_GAP) refuse('veto_cooldown', 'The Delegate may veto once in four votes. The next veto is ready from Resolution No. ' + (a.vt.c + VETO_GAP + 1) + '.');
      a.vt = { c: ctx.c, k: L.k, t: now };
    } else if (op === 'emergency') {
      /* an emergency session: a queued proposal goes to a vote of one day beside the cycle's own, once a week in the region,
         closing before the cycle does (game/edictum.html asmEmOf; regionDue keeps its count on the cycle's lock) */
      if (!isD) refuse('delegate_required', 'Only the current Delegate can call an emergency session.');
      const x = queued(d.key);
      if (!x) refuse('invalid_target', 'Choose a queued proposal.');
      if (ctx.engine.mark(x.p.c) || ctx.engine.cats[x.p.c]?.rd || ctx.engine.cats[x.p.c]?.story) refuse('em_kind', 'An emergency session takes resolutions and repeals only: commendations, condemnations and region decisions wait for an ordinary vote.');
      const last = ctx.records.reduce((m, r) => Math.max(m, Number(r.n.asm?.em?.t0) || 0), 0);
      if (now - last < 7 * DAY) refuse('em_cooldown', 'The Assembly may hold one emergency session a week. The next can be called after ' + new Date(last + 7 * DAY).toUTCString().slice(5, 22) + ' UTC.');
      if (now + DAY > st.t1) refuse('em_late', 'An emergency session lasts a day and must close before this vote does. Call it earlier in the next cycle.');
      a.em = { c: ctx.c, k: x.k, t0: now, t1: now + DAY, ti: text(x.p.ti, 60), tx: text(x.p.tx, 280), cat: x.p.c, g: x.p.g ? 1 : 0, by: x.r.id, bn: text(x.r.n.name, 40), ...(x.p.rp ? { rp: x.p.rp, rt: text(x.p.rt, 60) } : {}) };
    } else if (op === 'order') {
      /* the order of the day: one boost for every member for the rest of the cycle (game/edictum.html ASM_ORDERS), once a
         cycle in the region, by the Delegate or its Vice-Delegate standing in */
      if (!isD && !standIn) refuse('delegate_required', 'Only the current Delegate, or its Vice-Delegate while it is away, can give the order of the day.');
      if (!own(ctx.engine.orders, d.order)) throw new HttpsError('invalid-argument', 'Choose an order from the list.');
      if (ctx.engine.order(now)) refuse('order_given', 'The order of the day has been given for this cycle. The next can be given when the next vote opens.');
      a.od = { c: ctx.c, o: d.order, t: now };
    } else if (op === 'cabinet') {
      /* the Delegate fills (or empties) a post of its cabinet: a member present, one post each, a post changed at most once
         in six hours */
      if (!isD) refuse('delegate_required', 'Only the current Delegate can appoint its cabinet.');
      const post = d.post, target = typeof d.target === 'string' ? d.target : '';
      if (!own(ctx.engine.posts, post)) throw new HttpsError('invalid-argument', 'Choose a post.');
      const cb = a.cb && typeof a.cb === 'object' ? { ...a.cb } : {};
      if (target) {
        const r = ctx.records.find(x => x.id === target);
        if (!r || target === who.uid || r.hidden || !r.n.civicAt || r.n.civicAt > now || (r.n.asm?.o && !(r.n.asm.j > r.n.asm.o)) || ctx.engine.absent(r.n, now)) refuse('invalid_target', 'Appoint a member of the Assembly who has been seen this fortnight.');
        /* the Vice-Delegate stands in for the Delegate, the Envoy at the Council and the Herald speaks for the chair: posts of
           the chair, which a Guest Nation cannot hold */
        if (r.n.gu) refuse('guest_chair', 'Posts in the cabinet need a Registered Nation: that member has not linked a sign-in.');
        if (Object.keys(ctx.engine.posts).some(p => p !== post && cb[p] === target)) refuse('post_taken', 'That member already holds another post.');
        if (cb[post] && cb[post] !== target && now - (Number(cb[post + 't']) || 0) < 6 * 3600000) refuse('post_cooldown', 'A post can change hands once every six hours.');
      }
      if (target) { cb[post] = target; cb[post + 't'] = now; } else { delete cb[post]; delete cb[post + 't']; }
      a.cb = cb;
    } else if (op === 'quitpost') {
      /* a member gives up its post: it leaves the Delegate's record */
      const post = Object.keys(ctx.engine.posts).find(p => cab[p] === who.uid);
      if (!post) refuse('no_post', 'You hold no post in the Delegate’s cabinet.');
      const dr = delegateRecord(), cb = { ...(dr.cb || {}) };
      delete cb[post]; delete cb[post + 't']; dr.cb = cb;
    } else if (op === 'sway') {
      /* a member's agents lean on up to two computer nations that have not voted yet (the Intelligence page). The roll is
         made here: 45% to succeed, plus the agent's bonus (at most 14); 40% to be exposed, less diplomatic cover (at most 10).
         The result stays in the member's record (a.w), which the count reads; one sway a member a vote */
      if (![-1, 1].includes(d.vote) || d.cycle !== ctx.c || !st.cur || d.key !== st.cur.k) refuse('vote_closed', 'This vote has closed or changed. Refresh the Assembly.');
      if (a.w && a.w.c === ctx.c && a.w.k === st.cur.k) refuse('sway_used', 'Your agents have already leaned on this vote.');
      /* the bureau's tier III (swayExtra): Honorary Consuls and a Station Chief raise the bonus's cap, and Honorary Consuls
         at gold III reach a third computer nation */
      const sx = swayExtra(mine && mine.sx);
      const np = ctx.engine.swayPick(st.cur, ctx.c, now, d.vote, sx.k);
      if (!np.length) refuse('sway_none', 'Every computer nation has voted already, or already means to vote your way.');
      const bonus = Number.isInteger(d.bonus) ? Math.max(0, Math.min(14 + sx.b, d.bonus)) : 0, cover = Number.isInteger(d.cover) ? Math.max(0, Math.min(10, d.cover)) : 0;
      const ok = Math.random() < (45 + bonus) / 100, ex = Math.random() < (40 - cover) / 100;
      a.w = { c: ctx.c, k: st.cur.k, v: d.vote, t: now, ok: ok ? 1 : 0, ex: ex ? 1 : 0, np: ok ? np : [] };
    } else if (op === 'resign') { a.o = now; a.ox = text(d.reason, 100); delete a.a;
    } else if (op === 'rejoin') {
      if (!a.o || now - a.o < 3 * DAY) refuse('rejoin_cooldown', 'Wait three days after resigning before rejoining.');
      a.j = now;
    } else if (op !== 'state') throw new HttpsError('invalid-argument', 'Unknown political action.');
    // All reads precede writes. The region revision serializes boundary finalization, votes and elections.
    const closingMotion = ctx.pending.map(([, L]) => L).find(L => dhaluunClosingReply(L, now));
    const responseRef = db.doc('rchat/' + reg + '/chat/' + DH_ASM_EVENT + '-reply');
    const response = closingMotion ? await tx.get(responseRef) : null;
    const replyTopic = closingMotion && !response.exists ? await tx.get(db.doc('cb/' + reg + '/posts/' + closingMotion.dt)) : null;
    const replyOnBoard = replyTopic?.exists && !replyTopic.get('hd') && !replyTopic.get('lk');
    const exileOutcome = who.system ? await prepareExileOutcome(tx,db,ctx,now) : null;
    const cbMeta = ctx.debate || replyOnBoard || exileOutcome?.replyOnBoard ? await tx.get(db.doc('cb/' + reg)) : null;
    /* the debate topics of the votes this action closes: each says how its vote ended (ps, docs/community-board.md) */
    const closedNow = ctx.pending.map(([, L]) => L).filter(L => L.f && typeof L.dt === 'string' && /^[A-Za-z0-9]{20}$/.test(L.dt));
    const closedTopics = closedNow.length ? await tx.getAll(...closedNow.map(L => db.doc('cb/' + reg + '/posts/' + L.dt))) : [];
    for (const [ref, L] of ctx.pending) tx.set(ref, L);
    closedTopics.forEach((s, i) => { if (s.exists && !s.get('ps')) tx.update(s.ref, { ps: closedNow[i].ok ? 'p' : 'f' }); });
    for (const [ref, entry] of ctx.book) tx.set(ref, entry);
    if (ctx.ident) tx.set(db.doc('regionIdentity/' + reg), { ...ctx.ident, at: now }, { merge: true });
    if (ctx.debate) {
      tx.set(db.doc('cb/' + reg + '/posts/' + ctx.debate.dt), debateTopic(reg, ctx.debate, ctx.engine.t0(ctx.debate.c + 1), now));
    }
    if (closingMotion && !response.exists) {
      const x = dhaluunClosingReply(closingMotion, now), message = { a: DH_ASM_TARGET, nm: 'Dhaluun', x, t: now };
      tx.create(responseRef, { ...message, exp: Timestamp.fromMillis(now + 30 * DAY) });
      if (replyOnBoard) {
        tx.create(replyTopic.ref.collection('posts').doc('DhaluunReply000000001'), { ...message, rg: reg });
        tx.update(replyTopic.ref, { rc: (replyTopic.get('rc') || 0) + 1, la: now, lr: 'Dhaluun' });
      }
      tx.set(db.doc('worldEvents/' + DH_ASM_EVENT), { respondedAt: now, passed: !!closingMotion.ok }, { merge: true });
      tx.create(db.doc('adminAudit/' + DH_ASM_EVENT + '-reply'), { action: 'dhaluun_condemnation_reply', actor: 'assembly', outcome: 'completed', at: FieldValue.serverTimestamp(), cycle: closingMotion.c, passed: !!closingMotion.ok });
    }
    if(exileOutcome){writeExileOutcome(tx,db,ctx,exileOutcome,now);ctx.engine=assemblyEngine(reg,ctx.records,ctx.locks,ctx.haalesh,{dh:ctx.dh||[],falls:ctx.falls});}
    if (cbMeta) tx.set(cbMeta.ref, cbCounted(cbMeta, now, { n: ctx.debate ? 1 : 0, r: (replyOnBoard ? 1 : 0)+(exileOutcome?.replyOnBoard ? 1 : 0) }));
    if (paper) tx.set(paper.ref, paper.doc, { merge: true });
    if (action && dRec && dMine) {
      dMine.n.asm = dRec;
      tx.set(ctx.root.collection('actors').doc(dMine.id), { generation: dMine.generation, record: dRec, at: now });
    }
    if (action) {
      mine.n.asm = a;
      tx.set(ctx.root.collection('actors').doc(who.uid), { generation: e.generation, record: a, at: now });
      /* the cycle's own count keeps a vote record a member (cycles/<c>/votes); an emergency vote stays in the member's record */
      if (op === 'vote' && st.cur && a.v[a.v.length - 1].k === st.cur.k) { const v = a.v[a.v.length - 1]; tx.set(ctx.root.collection('cycles').doc(String(ctx.c)).collection('votes').doc(who.uid), { uid: who.uid, cycle: ctx.c, key: st.cur.k, value: d.vote, at: now, ...(v.x ? { why: v.x } : {}) }); }
      if (op === 'propose' || op === 'withdraw') {
        const p = a.p || previousProposal;
        if (p) tx.set(ctx.root.collection('proposals').doc(ctx.engine.key(who.uid,p)), { uid: who.uid, ...p, status: op === 'withdraw' ? 'withdrawn' : 'queued', at: now });
      }
      ctx.engine = assemblyEngine(reg, ctx.records, ctx.locks, ctx.haalesh, { dh: ctx.dh || [], falls: ctx.falls });
    }
    // Avoid a write on every read when nothing changed; boundary creation still owns a revision.
    const D = ctx.engine.state(now).D, dh = delegateNext(ctx.meta.get('dh'), D?.id || '', now), writes = action || ctx.pending.length || exileOutcome || dh;
    if (writes) tx.set(ctx.root.collection('leadership').doc('current'), { id: D?.id || '', endorsements: D?.k || 0, at: now });
    if (op === 'vote' && Date.now() >= st.t1) refuse('vote_closed', 'This vote has closed. Refresh the Assembly.');
    if (writes) tx.set(ctx.root, { rev: (ctx.meta.get('rev') || 0) + 1, startCycle: ctx.meta.get('startCycle') ?? ctx.c, at: now, ...(exileOutcome?.nation?{haalesh:ctx.haalesh}:{}), ...(dh ? { dh } : {}) }, { merge: true });
    written = writes ? reg : ''; seen = reg;
    return output({ ...ctx, dh: dh || ctx.meta.get('dh') }, who.uid, now, e);
  });
  // other instances see the root document change; this one need not wait for the read
  if (written || fresh && seen) regionCaches(db).delete(written || seen);
  return out;
}

/* Development news comments: devnews/<post>/posts/<id>, written here so the board's checks apply (a
   nation, no ban or moderation, one post every 20 seconds across boards and news). The comment keeps the
   nation's name, region and flag as they were, since readers in other regions do not load that nation. */
const newsId = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
const commentText = x => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1000) : '';
async function newsComment(db, who, d) {
  const post = newsId(d.post), x = commentText(d.text), re = newsId(d.re);
  if (!post) throw new HttpsError('invalid-argument', 'Choose a news post.');
  if (!x) throw new HttpsError('invalid-argument', 'Write a comment first.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), limit = db.doc('limits/' + who.uid);
    const [s, p, parent] = await Promise.all([tx.get(limit), tx.get(db.doc('devnews/' + post)), re ? tx.get(db.doc('devnews/' + post + '/posts/' + re)) : null]);
    if (!p.exists || p.get('pub') !== true) refuse('news_missing', 'This post is no longer published.');
    // a reply answers a comment, not another reply: the thread stays one level deep
    if (re && (!parent.exists || parent.get('re'))) refuse('news_reply_missing', 'That comment is no longer there to reply to.');
    if (p.get('lk') === true) refuse('news_locked', 'Comments on this post are closed.');
    if (s.exists && Date.now() - s.get('p').toMillis() < 20000) throw new HttpsError('resource-exhausted', 'Wait 20 seconds between community posts.');
    const flag = e.n.flag && typeof e.n.flag === 'object' ? JSON.stringify(e.n.flag) : '';
    const ref = db.collection('devnews/' + post + '/posts').doc();
    tx.create(ref, { a: who.uid, t: FieldValue.serverTimestamp(), x, nm: text(e.saved.get('name'), 80) || 'A nation', rg: e.n.reg || e.saved.get('reg'),
      ...(flag && flag.length <= 4000 ? { fl: flag } : {}), ...(who.admin ? { st: 'admin' } : who.mod ? { st: 'mod' } : {}), ...(re ? { re } : {}) });
    tx.set(limit, { p: FieldValue.serverTimestamp() });
    return { id: ref.id };
  });
}
/* an admin or moderator removes a comment; the audit log keeps what it said */
async function newsModerate(db, who, d) {
  if (!who.admin && !who.mod) throw new HttpsError('permission-denied', 'Only Edictum moderators can remove comments.');
  const post = newsId(d.post), id = newsId(d.comment), reason = text(d.reason, 300) || 'Removed from development news';
  if (!post || !id) throw new HttpsError('invalid-argument', 'Choose a comment.');
  const ref = db.doc('devnews/' + post + '/posts/' + id), c = await ref.get();
  if (!c.exists) return { ok: true };
  const report = typeof d.report === 'string' && /^[\w-]{1,128}$/.test(d.report) ? d.report : '';
  const b = db.batch();
  b.delete(ref);
  if (report) b.delete(db.doc('reports/' + report));
  b.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'news_comment_remove', target: text(c.get('a'), 128), name: text(c.get('nm'), 80), post, comment: id,
    x: text(c.get('x'), 1000), reason, outcome: 'completed', at: FieldValue.serverTimestamp() });
  await b.commit();
  return { ok: true };
}

/* Reactions and poll votes on a post: the player's own choice is devnews/<post>/me/<uid> {e?, v?}, which only
   they read, and the totals are devnewsStat/<post> {r: {kind: n}, v: [n, ...], vn, vr, n?: reads}, which everyone reads.
   Both are written here, in one transaction, so a total always matches the choices behind it. A poll may let a voter
   pick up to pl.m answers: their v is then a list, v counts each answer picked, vn the voters and vr each region's
   votes ({reg: [n, ...]}, counted from 2026-11-11; earlier votes are only in v). */
const NEWS_REACT = ['up', 'heart', 'party', 'think'];
const pollVoted = v => Number.isInteger(v) || Array.isArray(v);
async function newsTally(db, who, d, kind) {
  const post = newsId(d.post);
  if (!post) throw new HttpsError('invalid-argument', 'Choose a news post.');
  return db.runTransaction(async tx => {
    // anyone with a nation reacts and votes, a guest too
    const e = await eligibility(tx, who, { linked: false });
    const me = db.doc('devnews/' + post + '/me/' + who.uid), st = db.doc('devnewsStat/' + post);
    const [p, m, s] = await Promise.all([tx.get(db.doc('devnews/' + post)), tx.get(me), tx.get(st)]);
    if (!p.exists || p.get('pub') !== true) refuse('news_missing', 'This post is no longer published.');
    const mine = m.exists ? m.data() : {}, tot = s.exists ? s.data() : {}, r = { ...(tot.r || {}) }, v = Array.isArray(tot.v) ? tot.v.slice() : [];
    let vn = Number.isInteger(tot.vn) ? tot.vn : v.reduce((a, b) => a + (Number(b) || 0), 0);
    const vr = tot.vr && typeof tot.vr === 'object' ? { ...tot.vr } : {};
    if (kind === 'e') {
      const pick = NEWS_REACT.includes(d.e) && d.e !== mine.e ? d.e : '';
      if (mine.e) r[mine.e] = Math.max(0, (r[mine.e] || 0) - 1);
      if (pick) r[pick] = (r[pick] || 0) + 1;
      mine.e = pick; if (!pick) delete mine.e;
    } else {
      const pl = p.get('pl'), n = pl && Array.isArray(pl.o) ? pl.o.length : 0, most = pl && Number.isInteger(pl.m) ? Math.max(1, Math.min(n, pl.m)) : 1;
      if (!n) refuse('poll_missing', 'This post has no poll.');
      if (pl.end && Date.now() > pl.end) refuse('poll_closed', 'This poll has closed.');
      if (pollVoted(mine.v)) refuse('poll_voted', 'Your nation has already voted in this poll.');
      const picks = most > 1 && Array.isArray(d.o) ? [...new Set(d.o.map(Number))] : [Number(d.o)];
      if (!picks.length || picks.length > most || picks.some(o => !Number.isInteger(o) || o < 0 || o >= n))
        throw new HttpsError('invalid-argument', most > 1 ? 'Choose one to ' + most + ' of the answers.' : 'Choose one of the answers.');
      while (v.length < n) v.push(0);
      const reg = typeof e.n.reg === 'string' && /^[a-z]{2,40}$/.test(e.n.reg) ? e.n.reg : '', rv = reg && Array.isArray(vr[reg]) ? vr[reg].slice() : [];
      while (rv.length < n) rv.push(0);
      for (const o of picks) { v[o]++; rv[o]++; }
      if (reg) vr[reg] = rv;
      vn++;
      mine.v = most > 1 ? picks.sort((a, b) => a - b) : picks[0];
    }
    // merged: the read count (n) beside them is written by the readers' browsers (see firestore.rules)
    tx.set(st, kind === 'e' ? { r } : { r, v, vn, vr }, { merge: true });
    if (Object.keys(mine).length) tx.set(me, mine); else tx.delete(me);
    return { r, v, vn, vr, e: mine.e || '', o: pollVoted(mine.v) ? mine.v : -1 };
  });
}
/* A game link in a post ("Open the Trade page") was followed: counted once per player, post and page in
   devnewsStat/<post>.g {page: n}, with the pages a player has followed in their me document (g). Admins' clicks
   are not counted, as their reads are not. */
async function newsClick(db, who, d) {
  const post = newsId(d.post), go = typeof d.go === 'string' && /^[a-z][a-z0-9-]{1,30}$/.test(d.go) ? d.go : '';
  if (!post || !go) throw new HttpsError('invalid-argument', 'Choose a link in a news post.');
  if (who.admin) return { ok: true, counted: false };
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false, hidden: true });
    const me = db.doc('devnews/' + post + '/me/' + who.uid), st = db.doc('devnewsStat/' + post);
    const [p, m] = await Promise.all([tx.get(db.doc('devnews/' + post)), tx.get(me)]);
    if (!p.exists || p.get('pub') !== true) refuse('news_missing', 'This post is no longer published.');
    const mine = m.exists ? m.data() : {}, g = Array.isArray(mine.g) ? mine.g.filter(x => typeof x === 'string') : [];
    if (g.includes(go) || g.length >= 40) return { ok: true, counted: false };
    tx.set(me, { ...mine, g: g.concat(go) });
    tx.set(st, { g: { [go]: FieldValue.increment(1) } }, { merge: true });
    return { ok: true, counted: true };
  });
}
/* An upvote on a comment, or taking it back: the count is the comment's u, the comments a player upvoted are their
   me document's u (the latest 300). Not on one's own comment. */
async function newsUpvote(db, who, d) {
  const post = newsId(d.post), id = newsId(d.comment);
  if (!post || !id) throw new HttpsError('invalid-argument', 'Choose a comment.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const me = db.doc('devnews/' + post + '/me/' + who.uid), ref = db.doc('devnews/' + post + '/posts/' + id);
    const [p, c, m] = await Promise.all([tx.get(db.doc('devnews/' + post)), tx.get(ref), tx.get(me)]);
    if (!p.exists || p.get('pub') !== true) refuse('news_missing', 'This post is no longer published.');
    if (!c.exists) refuse('news_comment_missing', 'That comment is no longer there.');
    if (c.get('a') === who.uid) refuse('news_own', 'You cannot upvote your own comment.');
    const mine = m.exists ? m.data() : {}, u = Array.isArray(mine.u) ? mine.u.filter(x => typeof x === 'string') : [], on = !u.includes(id);
    const next = on ? u.concat(id).slice(-300) : u.filter(x => x !== id), count = Math.max(0, (Number(c.get('u')) || 0) + (on ? 1 : -1));
    tx.update(ref, { u: count });
    const out = { ...mine, u: next };
    if (!next.length) delete out.u;
    if (Object.keys(out).length) tx.set(me, out); else tx.delete(me);
    return { u: count, on };
  });
}

/* The Hall of Anthems (game/edictum.html, anHall): a nation stands for another nation's adopted anthem in its own region,
   or sits down again. The counts are anHall/<region> s.<uid>: [the adoption they count for (anth.at), the count], so an
   anthem adopted anew starts again from nothing; the anthems a player stood for are their anHallMe document's k
   ('<uid>@<at>', the latest 300). Not for one's own anthem, nor one of another region. */
async function anStand(db, who, d) {
  const to = typeof d.to === 'string' && /^[\w-]{1,128}$/.test(d.to) ? d.to : '';
  if (!to) throw new HttpsError('invalid-argument', 'Choose an anthem.');
  if (to === who.uid) refuse('an_own', 'You cannot stand for your own anthem.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), reg = e.n.reg;
    if (!reg) refuse('an_region', 'Found your nation in a region first.');
    const hallRef = db.doc('anHall/' + reg), meRef = db.doc('anHallMe/' + who.uid);
    const [t, h, m] = await Promise.all([tx.get(db.doc('nations/' + to)), tx.get(hallRef), tx.get(meRef)]);
    const x = nationJSON(t), a = x && x.anth;
    if (!t.exists || !a || typeof a !== 'object' || !(Number(a.at) > 0)) refuse('an_missing', 'That nation has no anthem now.');
    if (x.reg !== reg) refuse('an_region', 'Stand for the anthems of your own region.');
    const at = Number(a.at), key = to + '@' + at;
    const mine = m.exists && Array.isArray(m.get('k')) ? m.get('k').filter(v => typeof v === 'string') : [], on = !mine.includes(key);
    const was = h.exists && h.get('s') && Array.isArray(h.get('s')[to]) ? h.get('s')[to] : null;
    const n0 = was && was[0] === at ? Math.max(0, Number(was[1]) || 0) : 0, count = Math.max(0, n0 + (on ? 1 : -1));
    tx.set(hallRef, { s: { [to]: [at, count] } }, { merge: true });
    const next = on ? mine.filter(v => !v.startsWith(to + '@')).concat(key).slice(-300) : mine.filter(v => v !== key);
    if (next.length) tx.set(meRef, { k: next }); else tx.delete(meRef);
    return { n: count, on, at };
  });
}

/* what civic answers: anything else is refused before it reads a thing. An Assembly action reads every nation of the
   region in its transaction (only a Registered Nation a day old gets that far), so it is paced more closely (functions/pace.js) */
const ASSEMBLY_ACTS = new Set(['vote', 'propose', 'withdraw', 'endorse', 'endorseMany', 'standing', 'proxy', 'support', 'agenda', 'message', 'paper', 'resign', 'rejoin', 'sway', 'veto', 'emergency', 'order', 'cabinet', 'quitpost']);
const VETO_GAP = 4;
const CIVIC_OPS = new Set(['authorizeSave', 'save', 'carryKey', 'newsComment', 'newsModerate', 'newsReact', 'newsVote', 'newsClick', 'newsUpvote', 'renamed',
  'cbTopic', 'cbReply', 'cbEdit', 'cbDelete', 'cbMod', 'cbPost', 'cbFollow', 'cbReact', 'cbSig', 'cbSeen', 'cbVote', 'cbSupport', 'cbAnswer', 'cbDeal', 'topic', 'topicReact', 'state', 'book', 'online', 'chatDelegates', 'xmClock', 'anStand', ...ASSEMBLY_ACTS]);

/* One vCPU serves up to 80 requests at once; a smaller share of one serves a single request, and every nation
   save asks here for its permit. maxInstances still caps the bill. Run in its caller's context (functions/db.js): a
   Forbidden Reach test account's call reads and writes the Reach's own database, anyone else's (default). */
export const civic = onCall({ region: 'europe-west1', minInstances: WARM, maxInstances: 10, cpu: 1, memory: '512MiB', concurrency: 80, timeoutSeconds: 60 }, inCaller(async req => {
  /* when the request came in: an answer to a deal card counts from here, however long the rest takes (#848) */
  const came = Date.now();
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const d = req.data && typeof req.data === 'object' ? req.data : {}, uid = req.auth.uid, op = typeof d.op === 'string' ? d.op : '';
  if (!CIVIC_OPS.has(op) && !isRoleplayOp(op) && !isRpMoveOp(op) && !isCouncilOp(op) && !isAllianceOp(op) && !isAlmEvOp(op) && !isTreatyOp(op) && !isBorderOp(op) && !isRegionChatOp(op) && !isGifOp(op) && !isMarchOp(op) && !isOddsOp(op) && !isSpyOp(op) && !isPowerOp(op) && !isCasusOp(op) && !isAskOp(op) && !isCeaseOp(op) && !isPeaceOp(op) && !isMuteOp(op) && !isWarnMeOp(op) && !isPlanOp(op) && !isSiegeOp(op) && !isAmbOp(op) && !isMtOp(op) && !isLookOp(op) && !isNwOp(op) && !isSupplyOp(op) && !isLandOp(op) && !isVentureOp(op) && !isGatewayOp(op) && !isMarketOp(op) && !isRiddleOp(op) && !isServerPageOp(op) && !isMarkOp(op) && !isServerStepOp(op) && !isColloquiumOp(op) && !isCertamenOp(op) && !isSymOp(op) && !isParPariOp(op) && !isFlagUpOp(op) && !isFaOp(op) && !isBaseOp(op) && !isDivOp(op) && !isReadyOp(op) && !isMusterOp(op) && !isStandOp(op) && !isLeaveOp(op) && !isCmdOp(op) && !isPhaseOp(op) && !isSectionOp(op) && !isOrderOp(op) && !isRefitOp(op) && !isDrillOp(op) && !isFrScenarioOp(op)) throw new HttpsError('invalid-argument', 'Unknown request.');
  // the ship-dark gate (functions/ca-gate.js): an op of Operation Citadel Ares is refused outside the Forbidden Reach while
  // its part is off; any other op reads nothing here
  await caGateOp(getFirestore(), req.auth, op);
  // a nation saves at most once a second (firestore.rules), so 30 at once and one a second is more than any game sends
  // a reaction rewrites a message every reader of the region's board listens to: 20 at once, then one every 4 seconds
  pace([['c:' + uid, 30, 1], ...ipRule(req, 'ci', 300, 15), ...(ASSEMBLY_ACTS.has(op) ? [['ca:' + uid, 20, 1 / 3]] : []), ...(op === 'topicReact' || op === 'cbReact' || op === 'newsUpvote' || op === 'cbVote' || op === 'cbSupport' ? [['cr:' + uid, 20, 1 / 4]] : []), ...(op === 'cbSeen' ? [['cv:' + uid, 30, 1 / 2]] : []),
    // a game link followed in a news post: counted once per page, so a few at a time is plenty
    ...(op === 'newsClick' ? [['nk:' + uid, 10, 1 / 3]] : []),
    // a picture uploaded in the Flag Studio (flagup.js): the transaction paces it exactly; this stops a flood before it reads
    ...(isFlagUpOp(op) ? [['fu:' + uid, 4, 1 / 15]] : []),
    // Certamen (certamen.js): the page asks for its state when opened, a ballot is saved a vote at a time as entries are
    // chosen, entering is a press or two; reports are rarer still
    ...(isCertamenOp(op) ? [['ct:' + uid, 20, 1 / 2]] : []), ...(op === 'ctReport' ? [['ctp:' + uid, 5, 1 / 10]] : []),
    // a region's symbols (region-symbols.js): the page asks once a minute at most while its vote shows; a suggestion or a
    // vote is a press or two: twenty at once, then one every three seconds
    ...(isSymOp(op) ? [['sy:' + uid, 20, 1 / 3]] : []),
    // Par Pari (parpari.js): the page asks for its state when opened, a defence hand is a press or two; a match reads a
    // group of the ladder, so ten at once and then one every three seconds (the day holds 50, and ten friendly ones)
    ...(isParPariOp(op) ? [['pp:' + uid, 20, 1 / 2]] : []), ...(op === 'ppPlay' || op === 'ppFriendly' ? [['ppp:' + uid, 10, 1 / 3]] : []),
    // a page of the Book of Resolutions: ten at once, then one every five seconds
    ...(op === 'book' ? [['cbk:' + uid, 10, 1 / 5]] : []),
    // a line in the region chat: the transaction paces it exactly (regionchat.js); this only stops a flood before it reads
    // a GIF search (gifs.js): the player's hour is counted exactly there; this stops a flood of key presses before it reads
    ...(isGifOp(op) ? [['gf:' + uid, 8, 1 / 2]] : []),
    ...(isRegionChatOp(op) ? [['rc:' + uid, 15, 1]] : []), ...(op === 'rcReact' ? [['rcr:' + uid, 20, 1 / 2]] : []), ...(op === 'rcAskUp' ? [['rcq:' + uid, 8, 1 / 20]] : []),
    // the Ambassador's Desk (ambassador.js): the round is read on every page and kept a minute, the rest are a few
    // presses an hour, so ten at once and then one every two seconds is far more than a person can use
    ...(isAmbOp(op) ? [['ab:' + uid, 10, 1 / 2]] : []),
    // the Mentor Desk and Get help (mentors.js): the desk is read every minute or so while open, the rest are presses; a
    // new request is one a minute (the transaction checks it exactly), an answer or a reply a few a minute
    // observing a nation with its player's permission (looks.js): a few presses, and one look every few minutes
    ...(isLookOp(op) ? [['lk:' + uid, 10, 1 / 5]] : []),
    // welcoming a new nation (newcomers.js): the list every minute or two while open, the rest are presses
    ...(isNwOp(op) ? [['nw:' + uid, 15, 1 / 3]] : []),
    // signing up for the roleplay region (roleplay.js): asked for twice a day at most, and a press or two
    ...(isRoleplayOp(op) ? [['rp:' + uid, 10, 1 / 5]] : []),
    // and its move (roleplay-move.js): asked at a page's start, and a move files and clears a whole nation
    ...(isRpMoveOp(op) ? [['rpm:' + uid, 12, 1 / 5], ...(op === 'rpMove' ? [['rpgo:' + uid, 4, 1 / 60]] : [])] : []),
    ...(isMtOp(op) ? [['mt:' + uid, 20, 1 / 2]] : []), ...(op === 'mtAsk' ? [['mta:' + uid, 5, 1 / 60]] : []),
    ...(op === 'mtReply' || op === 'mtAnswer' ? [['mtr:' + uid, 8, 1 / 10]] : []), ...(op === 'mtApply' || op === 'mtReport' ? [['mtp:' + uid, 3, 1 / 300]] : []),
    // the World Assembly Council (council.js): the page asks every minute while open; a vote, a reply or a motion is a
    // few presses at a time, so twenty at once, then one every three seconds
    ...(isCouncilOp(op) ? [['wc:' + uid, 20, 1 / 3]] : []),
    // a Supply Cache sent or opened (supply.js): three are sent a day, the game asks again for one not yet filed, and a
    // nation may open a pile of them in a row: twenty at once, then one every three seconds
    ...(isSupplyOp(op) ? [['sc:' + uid, 20, 1 / 3]] : []),
    // a land deal offered, answered, bid on or handed over (land.js): the game asks again for a step not yet taken every
    // 20 seconds or slower, and a bidding war is quick, so thirty at once, then one every two seconds
    ...(isLandOp(op) ? [['ld:' + uid, 30, 1 / 2]] : []),
    // a joint venture proposed, answered or ended (ventures.js): a nation takes part in five at most and the game asks
    // again for one not yet filed every 20 seconds or slower, so thirty at once, then one every three seconds
    ...(isVentureOp(op) ? [['jv:' + uid, 30, 1 / 3]] : []), // a link with another region asked for, answered or told (gateway.js): the same pace
    ...(isGatewayOp(op) ? [['gw:' + uid, 30, 1 / 3]] : []), ...(isMarketOp(op) ? [['mk:' + uid, 30, 1 / 3]] : []),
    // a guess at the riddle of the week (riddles.js): three count a week (a hex guessed again, or a solved riddle, is
    // answered without counting), so ten at once and then one every five seconds
    ...(isRiddleOp(op) ? [['rd:' + uid, 10, 1 / 5]] : []),
    // a page kept on the server (server-pages.js): three parts as it opens, again after a lost connection: twelve at once,
    // then one every ten seconds
    ...(isServerPageOp(op) ? [['sp:' + uid, 12, 1 / 10]] : []),
    // a step kept there (server-steps.js): its page reads, hands in, starts and uses: twenty at once, then one every three seconds
    ...(isServerStepOp(op) ? [['sd:' + uid, 20, 1 / 3]] : []),
    // a mark's book is read page by page, and one line is added to it a mark (functions/region-marks.js)
    ...(isMarkOp(op) ? [['mk:' + uid, 20, 1 / 3]] : []),
    // Colloquium Conditorum (colloquium.js): a vote, a reading or a visit counted, a nudge when a session's time passes,
    // and the developer's few presses: twenty at once, then one every three seconds
    ...(isColloquiumOp(op) ? [['cc:' + uid, 20, 1 / 3]] : []),
    // who of a region is online (presence.js): the Region page asks every two minutes; six at once, then one in 20 s
    ...(op === 'online' ? [['con:' + uid, 6, 1 / 20]] : []),
    // the Christmas calendar's clock: asked when the page opens, then every half hour at most
    ...(op === 'xmClock' ? [['xc:' + uid, 6, 1 / 30]] : []),
    // standing for an anthem in the Hall of Anthems: a row of them at once, then one every three seconds
    ...(op === 'anStand' ? [['as:' + uid, 20, 1 / 3]] : []),
    // Diplomatic Relations (diplomacy.js): a line, a post, a reaction or a request is paced exactly in its transaction;
    // this stops a flood before it reads. The directory reads every alliance (cached a few minutes): rarer still
    ...(isFaOp(op) ? [['fa:' + uid, 20, 1 / 2]] : []), ...(op === 'faDir' ? [['fad:' + uid, 6, 1 / 20]] : []),
    // a Forbidden Reach scenario (fr-scenario.js): a tester trying them out presses a dozen in a row, then one every five seconds
    ...(isFrScenarioOp(op) ? [['fs:' + uid, 12, 1 / 5]] : []),
    // founding a military base (ca-bases.js, #797): a press now and then; ten at once, then one every five seconds
    ...(isBaseOp(op) || isSiegeOp(op) ? [['cab:' + uid, 10, 1 / 5]] : []),
    // a change to divisions (ca-divisions.js, #800): a player sorting battalions presses often; twenty at once, then one a second
    ...(isDivOp(op) ? [['cdv:' + uid, 20, 1]] : []),
    // a division raised a readiness grade (ca-ready.js, #802): a paid press now and then; ten at once, then one every five seconds
    ...(isReadyOp(op) ? [['crd:' + uid, 10, 1 / 5]] : []),
    // Muster Day's base moved, free, once (ca-muster-day.js, #807): five at once, then one every five seconds
    ...(isMusterOp(op) ? [['cmv:' + uid, 5, 1 / 5]] : []),
    // Muster Day's army kept or stood down (ca-stand.js, #809): looked at and answered once; ten at once, then one every five seconds
    ...(isStandOp(op) ? [['csd:' + uid, 10, 1 / 5]] : []),
    ...(isLeaveOp(op) ? [['lve:' + uid, 10, 1 / 5]] : []),
    // a division's commander promoted (ca-cmd.js, #801): a press now and then; ten at once, then one every five seconds
    ...(isCmdOp(op) ? [['ccm:' + uid, 10, 1 / 5]] : []),
    // a march set out or called back (ca-march.js, #827): ten at once, then one every five seconds
    ...(isMarchOp(op) ? [['cmr:' + uid, 10, 1 / 5]] : []),
    // the odds of an attack on a hex (ca-odds.js, #826): asked for each hex a player looks at; thirty at once, then one every two seconds
    ...(isOddsOp(op) ? [['cod:' + uid, 30, 1 / 2]] : []),
    // what a spy brought home (ca-spy.js, #853): asked once a mission; ten at once, then one every ten seconds
    ...(isSpyOp(op) ? [['csp:' + uid, 10, 1 / 10]] : []),
    // a design phase started, or a model named at its finale (ca-phase.js, #814): ten at once, then one every five seconds
    ...(isPhaseOp(op) ? [['cph:' + uid, 10, 1 / 5]] : []),
    // a design's section upgraded (ca-section.js, #815): 30 levels a model, bought one press each; thirty at once, then one every three seconds
    ...(isSectionOp(op) ? [['cse:' + uid, 30, 1 / 3]] : []),
    ...(isPowerOp(op) ? [['cpw:' + uid, 30, 1 / 3]] : []),
    // a casus belli sent (ca-casus.js), or answered (ca-casus-settle.js): three stand at once, so six at once, then one every twenty seconds
    // and one looked at by its page, which asks by itself: twelve, then one every five seconds
    ...(op === CASUS_SEE ? [['ccs:' + uid, 12, 1 / 5]] : isCasusOp(op) ? [['ccb:' + uid, 6, 1 / 20]] : []),
    // a ceasefire offered, taken, refused or ended (ca-cease.js, #845): eight at once, then one every fifteen seconds
    ...(isCeaseOp(op) ? [['ccf:' + uid, 8, 1 / 15]] : []),
    // peace offered, taken or refused (ca-peace.js, #848): the same; the three cards an hour are the op's own (ca-card-core.js)
    ...(isPeaceOp(op) ? [['cpe:' + uid, 8, 1 / 15]] : []),
    // passage asked for, answered, told of or called off (ca-ask.js, #927): eight at once, then one every ten seconds
    ...(isAskOp(op) ? [['cak:' + uid, 8, 1 / 10]] : []),
    // a war channel muted, or told again (ca-chan-mute.js, #848): eight at once, then one every ten seconds
    ...(isMuteOp(op) ? [['cmu:' + uid, 8, 1 / 10]] : []),
    // how warnings reach the player, read or changed in Settings (ca-warn-tell.js, #859): twelve at once, then one every five seconds
    ...(isWarnMeOp(op) ? [['cwm:' + uid, 12, 1 / 5]] : []),
    // a standing order given, or the alert raised (ca-plan.js, #860): a row of bases set at once; twelve, then one every five seconds
    ...(isPlanOp(op) ? [['cdp:' + uid, 12, 1 / 5]] : []),
    // units ordered, or an order called off (ca-order.js, #819): a row of bases served at once; twenty, then one every three seconds
    ...(isOrderOp(op) ? [['cor:' + uid, 20, 1 / 3]] : []),
    // battalions refitted, a refit called off, or Keep current set (ca-refit.js, #821): twenty at once, then one every three seconds
    ...(isRefitOp(op) ? [['crf:' + uid, 20, 1 / 3]] : []),
    // a division's drill begun (ca-drill.js, #805): one press for each division; twelve at once, then one every five seconds
    ...(isDrillOp(op) ? [['cdr:' + uid, 12, 1 / 5]] : [])]);
  /* the server's time, for the Christmas calendar's countdown and its answers (game/edictum.html, xmSync) */
  if (op === 'xmClock') return { now: xmNowMs() };
  /* read-only and public (the green dot on the Region page), so asked before the account is looked up */
  if (op === 'online') {
    if (typeof d.reg !== 'string' || !ownRegion(d.reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
    try { return await regionOnline(getFirestore(), d.reg); }
    catch { throw new HttpsError('unavailable', 'Who is online cannot be told just now.'); }
  }
  /* the account (Firebase Auth) is looked up while a save reads its documents (serverSave): one trip less. Awaited
     below; the catch only keeps a refusal that comes before then from counting as unhandled */
  const db = getFirestore(), whoP = identity(uid);
  whoP.catch(() => {});
  await exileSync(db, d);
  if (d.op === 'save') return frKept(await serverSave(db, whoP, uid, d, { ip: ipOf(req) }), req);
  const who = await whoP;
  if (d.op === 'chatDelegates') {
    await mayObserve(db, who);
    return chatDelegates(db, d.ids, regions, region => keptChair(chairs(db), region, async reg => {
      const now = Date.now(), meta = await db.doc('assemblyRegions/' + reg).get();
      const base = await regionBase(db, reg, rootKey(meta));
      return assemblyEngine(reg, base.records, base.locks, base.haalesh, { dh: meta.get('dh') || [], falls: base.falls }).delegate(base.records, now).D?.id || '';
    }));
  }
  if (d.op === 'authorizeSave') return frKept(await permit(db, who, d, { ip: ipOf(req) }), req);
  if (d.op === 'carryKey') return noteCarryKey(db, who, d);
  if (d.op === 'newsComment') return newsComment(db, who, d);
  if (d.op === 'newsModerate') return newsModerate(db, who, d);
  if (d.op === 'newsReact') return newsTally(db, who, d, 'e');
  if (d.op === 'newsVote') return newsTally(db, who, d, 'v');
  if (d.op === 'newsClick') return newsClick(db, who, d);
  if (d.op === 'newsUpvote') return newsUpvote(db, who, d);
  if (d.op === 'anStand') return anStand(db, who, d);
  if (d.op === 'renamed') return renamed(db, who);
  if (d.op === 'cbTopic') return cbTopic(db, who, d, regions);
  if (d.op === 'cbReply') return cbReply(db, who, d, regions);
  if (d.op === 'cbEdit') return cbEdit(db, who, d, regions);
  if (d.op === 'cbDelete') return cbDelete(db, who, d, regions);
  if (d.op === 'cbMod') return cbMod(db, who, d, regions);
  if (d.op === 'cbPost') return cbPost(db, who, d, regions);
  if (d.op === 'cbFollow') return cbFollow(db, who, d, regions);
  if (d.op === 'cbReact') return cbReact(db, who, d, regions);
  if (d.op === 'cbSig') return cbSig(db, who, d);
  if (d.op === 'cbSeen') return cbSeen(db, who, d, regions);
  if (d.op === 'cbVote') return cbVote(db, who, d, regions);
  if (d.op === 'cbSupport') return cbSupport(db, who, d, regions);
  if (d.op === 'cbAnswer') return cbAnswer(db, who, d, regions);
  if (d.op === 'cbDeal') return cbDeal(db, who, d, regions);
  if (d.op === 'topicReact') return rmbReact(db, who, d);
  if (d.op === 'book') return bookRead(db, who, d);
  if (isAllianceOp(d.op)) return alliance(db, who, d);
  if (isAlmEvOp(d.op)) return almEvents(db, who, d, { officersOf: reg => regionOfficers(db, reg), eligibility });
  if (isFaOp(d.op)) return foreign(db, who, d);
  if (isTreatyOp(d.op)) return treaty(db, who, d);
  if (isFrScenarioOp(d.op)) return frScenario(db, uid, d);
  /* Citadel Ares: a military base founded (ca-bases.js, #797); the gate above refuses it outside the Forbidden Reach
     while ca1 is off */
  if (isBaseOp(d.op)) return d.op === 'caBld' ? caBldOp(db, req.auth, d) : d.op === 'caBaseUp' ? caBaseUpOp(db, req.auth, d) : caBaseOp(db, req.auth, d);
  /* Citadel Ares: a division formed, its units moved or the division disbanded (ca-divisions.js, #800), gated the same */
  if (isDivOp(d.op)) return caDivOp(db, req.auth, d.op, d);
  /* Citadel Ares: a division raised a readiness grade (ca-ready.js, #802), gated the same */
  if (isReadyOp(d.op)) return caReadyOp(db, req.auth, d);
  /* Citadel Ares: Muster Day's base moved, free, once (ca-muster-day.js, #807), gated the same */
  if (isMusterOp(d.op)) return caBaseMoveOp(db, req.auth, d);
  /* Citadel Ares: Muster Day's army kept or stood down, asked once (ca-stand.js, #809), gated the same */
  if (isStandOp(d.op)) return caStandOp(db, req.auth, d);
  if (isLeaveOp(d.op)) return caLeaveOp(db, req.auth, d);
  /* Citadel Ares: a division's commander promoted (ca-cmd.js, #801), gated the same */
  if (isCmdOp(d.op)) return caCmdOp(db, req.auth, d);
  /* Citadel Ares: a march set out, or called back (ca-march.js, #827), gated the same */
  if (isMarchOp(d.op)) return caMarchOp(db, req.auth, d);
  /* Citadel Ares: the odds of an attack before it sets out (ca-odds.js, #826), gated the same */
  if (isOddsOp(d.op)) return caOddsOp(db, req.auth, d);
  /* Citadel Ares: a spy's file on another nation's forces (ca-spy.js, #853), gated the same */
  if (isSpyOp(d.op)) return caSpyOp(db, req.auth, d);
  /* Citadel Ares: how warnings of an attack reach the player (ca-warn-tell.js, #859), gated the same */
  if (isWarnMeOp(d.op)) return caWarnMeOp(db, req.auth, d);
  /* Citadel Ares: a base's standing order, or the alert (ca-plan.js, #860), gated the same */
  if (isPlanOp(d.op)) return caPlanAny(db, req.auth, d);
  /* Citadel Ares: a design phase started, or a model named at its finale (ca-phase.js, #814), gated the same */
  if (isPhaseOp(d.op)) return caPhaseAny(db, req.auth, d);
  /* Citadel Ares: a section of a design upgraded (ca-section.js, #815), gated the same */
  if (isSectionOp(d.op)) return caSectionOp(db, req.auth, d);
  if (isPowerOp(d.op)) return caPowerOp(db, req.auth, d);
  if (isCasusOp(d.op)) return caCasusOp(db, req.auth, d, (tx, o) => eligibility(tx, who, o), came);
  if (isCeaseOp(d.op)) return caCeaseOp(db, req.auth, d, (tx, o) => eligibility(tx, who, o), came);
  /* Citadel Ares: passage asked of a nation that is no friend, answered, told of or called off (ca-ask.js, #927), gated the same */
  if (isAskOp(d.op)) return caAskOp(db, req.auth, d, (tx, o) => eligibility(tx, who, o), came);
  /* Citadel Ares: peace offered and answered by a card (ca-peace.js, #848), and a war channel muted (ca-chan-mute.js), gated the same */
  if (isPeaceOp(d.op)) return caPeaceOp(db, req.auth, d, (tx, o) => eligibility(tx, who, o), came);
  if (isMuteOp(d.op)) return caMuteOp(db, req.auth, d, (tx, o) => eligibility(tx, who, o));
  /* Citadel Ares: units ordered at a base's factory, or an order called off (ca-order.js, #819), gated the same */
  if (isOrderOp(d.op)) return caOrderAny(db, req.auth, d);
  /* Citadel Ares: battalions refitted at their base, a refit called off, Keep current (ca-refit.js, #821), gated the same */
  if (isRefitOp(d.op)) return caRefitAny(db, req.auth, d);
  /* Citadel Ares: a division's drill begun (ca-drill.js, #805), gated the same */
  if (isDrillOp(d.op)) return caDrillOp(db, req.auth, d);
  /* Citadel Ares: a fallen base's ruin raised again (ca-siege.js, #832), gated the same */
  if (isSiegeOp(d.op)) return caSiegeOp(db, req.auth, d);
  if (isBorderOp(d.op)) return border(db, who, d);
  if (isCertamenOp(d.op)) return certamenOp(db, who, d);
  if (isSymOp(d.op)) return regionSymbols(db, who, d, { isRegion: ownRegion, eligibility, seatsOf: reg => regionSeats(db, reg), mayObserve: w => mayObserve(db, w) });
  if (isParPariOp(d.op)) return parPariOp(db, who, d);
  if (isFlagUpOp(d.op)) return flagUpOp(db, who, d);
  if (isRegionChatOp(d.op)) return regionChat(db, who, d, dbName(db) === FR_DB ? reachRegions : regions, { delegateOf: reg => councilDelegate(db, reg) });
  if (isGifOp(d.op)) return gifs(db, who, d);
  if (isAmbOp(d.op)) return ambassador(db, who, d, regions);
  if (isMtOp(d.op)) return mentors(db, who, d, regions);
  if (isLookOp(d.op)) return looks(db, who, d);
  if (isNwOp(d.op)) return newcomers(db, who, d);
  if (isRoleplayOp(d.op)) return roleplay(db, who, d);
  if (isRpMoveOp(d.op)) return rpMover(db, who, d);
  if (isCouncilOp(d.op)) return council(db, who, d, { regions, eligibility, delegateOf: reg => councilDelegate(db, reg), flagsOf: ids => councilFlags(db, ids) });
  if (isSupplyOp(d.op)) return supply(db, who, d);
  if (isLandOp(d.op)) return land(db, who, d);
  if (isVentureOp(d.op)) return venture(db, who, d);
  if (isGatewayOp(d.op)) return gateway(db, who, d);
  if (isMarketOp(d.op)) return market(db, who, d);
  if (isRiddleOp(d.op)) return riddle(db, who, d);
  /* an address for a page kept on the server (functions/server-pages.js) */
  if (isServerPageOp(d.op)) return serverPageOp(db, who, req.auth, d);
  if (isServerStepOp(d.op)) return serverStepOp(db, who, req.auth, d);
  if (isMarkOp(d.op)) return markOp(db, who, d, () => spRules());
  if (isColloquiumOp(d.op)) return colloquium(db, who, d, regions);
  /* a message on a region's board: a nation on its own region's, or an admin, as the Edictum team (board.js teamMark),
     on any region's (from its region page, observing it or not), unpaced. With re, it replies to a message on the same
     board that is not itself a reply (board.js rmbParent) */
  if (d.op === 'topic') return db.runTransaction(async tx => {
    const team = asTeam(who, d), e = await eligibility(tx, who, team ? TEAM_OK : { linked: false }), limit = db.doc('limits/' + who.uid), s = await tx.get(limit);
    const reg = team ? (typeof d.reg === 'string' && regions.has(d.reg) ? d.reg : '') : e.n.reg;
    if (team && !reg) throw new HttpsError('invalid-argument', 'Choose a region.');
    if (!team && d.reg && d.reg !== e.n.reg) throw new HttpsError('permission-denied', 'Post to your own region.');
    const x = text(d.text, 400), now = Date.now();
    if (!x) throw new HttpsError('invalid-argument', 'Write a message first.');
    if (!team && s.exists && now - s.get('p').toMillis() < 20000) throw new HttpsError('resource-exhausted', 'Wait 20 seconds between community posts.');
    const re = d.re ? await rmbParent(tx, db, reg, d.re) : '';
    const ref = db.collection('boards/' + reg + '/posts').doc();
    tx.create(ref, { a: who.uid, t: FieldValue.serverTimestamp(), x, ...(re ? { re } : {}), ...(team ? teamMark(d) : {}) });
    tx.set(limit, { p: FieldValue.serverTimestamp() });
    return { id: ref.id };
  });
  return assembly(db, who, d);
}));
