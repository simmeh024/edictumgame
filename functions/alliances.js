import { HttpsError } from 'firebase-functions/v2/https';
import { gifIn, gifShown } from './gifs.js';
import { FieldValue, FieldPath } from 'firebase-admin/firestore';
import { randomBytes } from 'node:crypto';
import { pushChatMention } from './letters.js';
import { eligibility, refuse, nationJSON, DAY } from './eligibility.js';
import { nwFair } from './newcomers.js';
/* Settings › Privacy › Who can reach me: a nation that takes none of a kind (rch[k] 'n') is kept to here too */
const closed = (N, k) => !!(N && N.rch && typeof N.rch === 'object' && N.rch[k] === 'n');
import { cabinetAffinity } from './affinity.js';
import { RS_AL_PROJ, RS_AL_SCALE, rsAlNeed, rsAlCost } from './research-rules.js';
import DATA from './civic-data.json' with { type: 'json' };
import { inFr } from './db.js';
import { faTypeRead, faTypeApply, faGone, faOfficer } from './diplomacy.js';
import { FR_DATA, fadeHoldOf } from './forbidden.js';
import { FADE, fadeClock } from './fade-rules.js';
import { npcFell } from './npc-falls.js';
import { AL_TYPES, AL_ACCESS, AL_RES, AL_PROJECTS, AL_LEVELS, AL_XP, AL_ALLY_MIN, AL_FOUND_POP, AL_REL_MAX, AL_REL_NOTICE, alLevel, alPlaces, alRelLive,
  AL_TY_PJ, alSeats, AL_SEAT_POP, AL_CLASH, AL_VOTE, AL_TYPE_WAIT, AL_XP_TY, AL_STUDIES, AL_STUDY_DAYS, AL_CT_LEVELS,
  AL_OFFICES, alOfficeSeats, AL_DUTY, AL_TY_DUTY, AL_SECOND_ACTS, AL_OFFICE_NAME, alRank, AL_GRANT, AL_GRANT_KINDS, AL_ASK_WHY,
  AL_RESERVE, AL_PINS, AL_PLAN, AL_MOTW_XP, AL_MERGE_SHARE, AL_GOLD, AL_GILD } from './alliance-rules.js';
import { Timestamp } from 'firebase-admin/firestore';
import { SC_KEEP, SC_AL_MAX, SC_MSG, scDay, scContents, scTotal } from './supply-rules.js';
import { almCardIn, almEvPut, almEvGo } from './almanac-core.js';
import { caParts } from './ca-gate.js';
import { PACT_KIND, pactAtWar, pactHere, pactWars, waitDoc, waitSet } from './ca-pact.js';
import { PACT_WHY, isPact, waitList, waitOf, waitOrder, waitPut } from './ca-pact-core.js';

/* Alliances, written only here (civic ops al*), so that an alliance outlives the nation that founded it.
     alliances/{aid}        {v, reg, name, tg?, mo, em, col, ac?, ar?, ty, acc, t, fd, ld, tyAt, mem, npc, iv, rq, xp, tt, tr, dn, pj, log}
                            tg its short code (2 to 4 capitals or digits, one per region), which the leader sets in
                            the charter; without it the game shows the name's initials
                            ac its second colour (beside col; without it the game takes one from the banner) and ar its
                            coat of arms {s, d, t: [field, second], c, ct} (without it the game draws arms from the
                            banner); the game keeps only the shields, divisions, tinctures and charges it knows
                            fj? the banner as the Flag Studio designs it (a flag's JSON, at most AL_FJ characters; em
                            stays the simple banner it stands for, for the arms and the second colour); the game keeps
                            only the patterns and emblems the alliance's level opens
                            mem {uid: {t: joined, r?: an office (AL_OFFICES) or 'o' an officer from before}}; ld the
                            leader (a member); fd who founded it
                            npc {id: t} computer members; iv {uid: t} invitations, ivb {uid: inviter} who sent each (for
                            mem by, who let a member in: join); rq {uid: {t, x}} requests with a note
                            xp renown and tt its last daily tally; tr the treasury and dn {uid: {res totals, lt, xd, xq}}
                            the donations credited from each member's pledges (alp in their record); pj {project: level}
                            log the last 40 events [{t, k, a, b?, x?}]
                            rel {aid: …} its relations with other alliances: a pact {k:'pact', st, t, at?, end?, by}
                            (st 'offered' by this one, 'asked' of it, 'active', 'ending' until end) or a rivalry
                            {k:'rival', me (this one named the other), them (the other named this one), t}
     alliances/{aid}/chat/{id}   the members' channel {a, nm, x, t}, which only members read (firestore.rules); not
                            'posts', which every player may read (the rule for deleting one's own posts)
                            cl {uid: until} members whose seat of this type another alliance holds (the type changed
                            under them): each leaves one of the two by then, or leaves this one; tv a vote on a new type
                            {ty, t, end, by, y {uid: t}, n {uid: t}}; sd a research accord's study {k, t, end, by}; ct a
                            trade bloc's common tariff (true), ctl its level in percent (AL_CT_LEVELS; none: 20)
     allyOf/{id}            {v: 2, reg, t, s {ty: aid}, w {ty: [aid]}, a, npc?}: the alliances a nation (or a computer
                            nation) belongs to, one of each type (s, its seats; the referee counts the defence pact's
                            members as allies in war), those waiting for a seat it already holds (w), and the one whose
                            code it wears in chat and on the board (a). A record from before (no v) names one alliance
                            (a), whose type is read from the alliance itself.
     alPace/{uid}           {p}: the times of a member's channel posts in the last hour, server-only
   Alliances founded before this kept their founder's id as their own (alMigrate), so a legacy record's allyOf and the
   referee's allyOf/ agree while a region moves over. Every member of an alliance defends the others; its type adds a
   bonus, and its renown (xp) levels, member places and projects follow functions/alliance-rules.js.
   Alliance roles (4 December 2026) add to the alliance's document:
                            ot {office: name} the leader's own names for its offices; gl the grants ledger (the last
                            AL_GRANT.keep [{t, by, to, r, q, k, id, w?, lf?}]); gr {uid: {res totals, n, t}} what each
                            member has received; gd {d, cap, used} the day's grants against its budget; pb the budget in
                            percent; tf {res: q} the floor the Purse leaves in the treasury; pz the purse frozen (only the
                            leader gives); ln {uid: {o, q, due, t}} a trade bloc's loans (o still owed); hp the month whose
                            Host's Purse is given; fh {m, id} the festival host the Master of Revels chose for month m;
                            sr {uid: {r, why, t, no?}} members' requests for supplies (no: declined then); bar {uid: until}
                            members who left with supplies, barred from joining again; rs {uid: since} the reserve;
                            pin [line ids] pinned orders; mw {w, id, t} this week's member and mwh {uid: weeks};
                            mg {o, keep, st, t, by, end?, y?, n?} a merger with alliance o ('offered', 'asked', 'vote')
                            wt {uid: {k, t, by?, g?}}, wtl [uid] in a defence pact, who joins ('in') or leaves ('out') it once at
                            peace, where Citadel Ares keeps the wars (#850, functions/ca-pact-core.js)
     alliances/{aid}/priv/plan  a defence pact's war planner {tg, tn, at, end, by, t, nt, p {uid: t}}, read by members
     alMarks/{uid}          {l: [{aid, an, t, q}]}: the alliances a nation left within AL_GRANT.left of a grant, read by
                            all (the Gate sees it on a request to join) */
/* The computer nations of the caller's world (docs/forbidden-reach.md; part 0, PR 6). There are two tables: the real
   regions', which every real call sees, and the Forbidden Reach's own (civic-data.json keeps the region apart, as
   hidden, so DATA.regions is exactly the real world's). NPC answers from the caller's: a Forbidden Reach test account
   reads and writes that region's database (functions/db.js), and only such a caller is ever told of its computer
   nations; a real caller never learns them, from here or anywhere else. Nothing else changes: every use below asks
   NPC.get or NPC.has, as it always did. */
const REAL_NPC = new Map(DATA.regions.flatMap(r => r.npcs.map(n => [n.id, { ...n, reg: r.id }])));
const FR_NPC = new Map(FR_DATA ? FR_DATA.npcs.map(n => [n.id, { ...n, reg: FR_DATA.id }]) : []);
const npcTable = () => inFr() ? FR_NPC : REAL_NPC;
export const NPC = Object.freeze({
  get: id => npcTable().get(id),
  has: id => npcTable().has(id),
  /* for the tests and the jobs: the caller's table as it stands */
  table: npcTable
});
/* the exiles of Haalesh, settled as a computer nation of Cloudspine while the server runs (functions/exile-npc.js):
   the real world's table alone, which is the only one DATA.regions makes */
export function syncNPCTable(){for(const r of DATA.regions)for(const n of r.npcs)if(!REAL_NPC.has(n.id))REAL_NPC.set(n.id,{...n,reg:r.id});}
/* the computer nations' own alliances (NPC_BLOCS in the game): their members cannot be invited */
const BLOC = new Set(['npc-vellmark', 'npc-karvesk', 'npc-lucanto', 'npc-ilsund', 'npc-marrowmere']);
const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const body = (x, max) => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const fold = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
const isUid = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-');
const isAid = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
const COL = v => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : '';
const KEY = v => typeof v === 'string' && /^[a-z0-9-]{1,24}$/.test(v) ? v : '';
const day = t => new Date(t).toISOString().slice(0, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const AL_FJ = 6000;
export const AL_NAME = 40, AL_TAG = 4, AL_MOTTO = 80, AL_NOTE = 200, AL_POST = 1000, AL_GAP = 8000, AL_HOUR = 40;
const AWAY = 7 * DAY, TALLY_EVERY = 20 * 3600000, TALLY_WINDOW = 2 * DAY, PEACE_WAIT = 3 * DAY;
const ROLE = { m: 1, o: 2, s: 2, p: 2, g: 2, w: 2, x: 2, ld: 3 };

function emblem(e) {
  if (!e || typeof e !== 'object') return null;
  const c = Array.isArray(e.c) ? e.c.slice(0, 3).map(COL) : [];
  const p = KEY(e.p);
  if (!p || c.length !== 3 || c.some(x => !x)) return null;
  return { p, c, e: KEY(e.e) || 'none', ec: COL(e.ec) || '#F2C230' };
}
/* the banner as the Flag Studio designs it: a flag's JSON (an object with a pattern and colours), no longer than
   AL_FJ and with no markup; the game draws it through its own flag code, which keeps only what it knows */
function flagJSON(x) {
  if (typeof x !== 'string' || x.length < 2 || x.length > AL_FJ || /[<>]/.test(x)) return null;
  let o; try { o = JSON.parse(x); } catch (e) { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.p !== 'string' || !Array.isArray(o.c)) return null;
  return x;
}
/* an alliance's coat of arms: a shield, a division, two tinctures, a charge (or none) and its tincture, each a key the
   game knows (it shows the banner's arms in place of one it does not) */
function armsOf(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const s = KEY(x.s), d = KEY(x.d), t = Array.isArray(x.t) ? x.t.slice(0, 2).map(KEY) : [], c = x.c === '' || x.c == null ? '' : KEY(x.c) || null, ct = KEY(x.ct);
  if (!s || !d || t.length !== 2 || t.some(v => !v) || c === null || !ct) return null;
  return { s, d, t, c, ct };
}
/* the short code as given: capitals and digits only, 2 to 4 of them, or '' for none (the initials) */
function tagOf(x) {
  const t = typeof x === 'string' ? x.trim().toUpperCase() : '';
  if (t && !new RegExp('^[A-Z0-9]{2,' + AL_TAG + '}$').test(t)) throw new HttpsError('invalid-argument', 'A short code is 2 to 4 letters (A to Z) or numbers.');
  return t;
}
const tagTaken = (same, tg, aid) => !!tg && same.docs.some(s => s.id !== aid && s.get('tg') === tg);
const DEF_EM = { p: 'bi-h', c: ['#1C4D9E', '#F2C230', '#FFFFFF'], e: 'star', ec: '#FFFFFF' };
/* a member's role: 'ld' the leader, an office (AL_OFFICES), 'o' an officer from before, or 'm' */
const officeOf = m => m && (AL_OFFICES.includes(m.r) || m.r === 'o') ? m.r : '';
function roleOf(A, uid) { if (!A.mem || !A.mem[uid]) return ''; if (A.ld === uid) return 'ld'; return officeOf(A.mem[uid]) || 'm'; }
function need(A, uid, min) {
  const r = roleOf(A, uid);
  if (!r) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  if (ROLE[r] < ROLE[min]) throw new HttpsError('permission-denied', min === 'ld' ? 'Only the alliance’s leader can do that.' : 'Only the alliance’s leader and officers can do that.');
  return r;
}
/* each type's titles: its leader, the Second, each office, and an officer from before; the leader may name the offices
   (ot), as the game shows them (AL_TY_UI) */
const TITLES = {
  def: { ld: 'Marshal', s: 'Lieutenant Marshal', p: 'Quartermaster', g: 'Recruiting Sergeant', w: 'Master of Fortifications', x: 'Herald of War', d: 'Legate', o: 'Commander' },
  trade: { ld: 'Steward', s: 'Deputy Steward', p: 'Treasurer', g: 'Registrar', w: 'Master Builder', x: 'Customs Master', d: 'Consul', o: 'Factor' },
  culture: { ld: 'Patron', s: 'Vice-Patron', p: 'Almoner', g: 'Envoy', w: 'Architect', x: 'Master of Revels', d: 'Emissary', o: 'Curator' },
  research: { ld: 'Chancellor', s: 'Vice-Chancellor', p: 'Bursar', g: 'Provost', w: 'Clerk of Works', x: 'Dean of Studies', d: 'Attaché', o: 'Fellow' }
};
export const titleOf = (A, r) => (A.ot && typeof A.ot === 'object' && typeof A.ot[r] === 'string' && A.ot[r]) || (TITLES[seatTy(A.ty)] || TITLES.def)[r] || '';
/* the offices that hold a duty in an alliance of this type: those AL_DUTY names, the type office only for the duty its
   type gives it (and pinning orders, which every type office does) */
function dutyRoles(A, duty) {
  const ty = seatTy(A.ty);
  return (AL_DUTY[duty] || []).filter(k => k !== 'x' || duty === 'pin' || AL_TY_DUTY[ty] === duty);
}
/* whether a member holds a duty: the leader holds every one */
function holds(A, uid, duty) { const r = roleOf(A, uid); return !!r && (r === 'ld' || dutyRoles(A, duty).includes(r)); }
function mayDo(A, uid, duty) {
  const r = roleOf(A, uid);
  if (!r) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  if (holds(A, uid, duty)) return r;
  const who = ['ld', ...dutyRoles(A, duty)].map(k => titleOf(A, k)).filter(Boolean);
  throw new HttpsError('permission-denied', `Only the ${who.slice(0, -1).join(', ')}${who.length > 1 ? ' or the ' : ''}${who[who.length - 1]} can do that.`);
}
/* the leader, or the Second while the leader has not played for AL_SECOND_ACTS (read from the leader's nation) */
async function leadOrSecond(tx, db, A, uid, now) {
  const r = roleOf(A, uid);
  if (r === 'ld') return 'ld';
  if (r === 's') {
    const L = await tx.get(db.doc('nations/' + A.ld)), at = L.exists ? Number(L.get('updatedAt')) || 0 : 0;
    if (!L.exists || now - at >= AL_SECOND_ACTS) return 's';
    throw new HttpsError('permission-denied', `Only the ${titleOf(A, 'ld')} can do that. The ${titleOf(A, 's')} acts for a leader away ${Math.round(AL_SECOND_ACTS / DAY)} days.`);
  }
  if (!r) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  throw new HttpsError('permission-denied', 'Only the alliance’s leader can do that.');
}
/* a member's service rank (AL_RANKS): 'r' a recruit, 'm', 'v' a veteran, 'e' an elder */
const rankOf = (A, uid, now) => A.mem && A.mem[uid] ? alRank(A.mem[uid].t, now) : '';
/* the reserve: members away AL_RESERVE, who take no place and no vote until they play again */
const reserveOf = A => A.rs && typeof A.rs === 'object' && !Array.isArray(A.rs) ? A.rs : {};
/* a vote counts a member who is not in the reserve, and not a recruit (unless the alliance itself is that young) */
const voter = (A, id, now) => !!A.mem[id] && !reserveOf(A)[id] && (A.ld === id || rankOf(A, id, now) !== 'r' || now - (Number(A.t) || 0) < AL_GRANT.age);
const logged = (A, e) => { A.log = [{ t: Date.now(), ...e }, ...(Array.isArray(A.log) ? A.log : [])].slice(0, 40); };
const count = A => Object.keys(A.mem || {}).filter(id => !reserveOf(A)[id]).length + Object.keys(A.npc || {}).length;
function roomFor(A) { if (count(A) >= alPlaces(A.xp, A.pj)) refuse('al_full', `This alliance has no place left: ${alPlaces(A.xp, A.pj)} at its level. More places come with renown and an Alliance Hall.`); }
const regOf = e => e.n.reg || e.saved.get('reg') || '';
/* members who left with supplies, or because a casus belli asked it of them, barred from joining again until then */
const barOf = A => A.bar && typeof A.bar === 'object' && !Array.isArray(A.bar) ? A.bar : {};
function barred(A, id, now, self) {
  const u = Number(barOf(A)[id]) || 0;
  if (u > now) refuse('al_barred', `${self ? 'You' : 'That nation'} left ${line(A.name, AL_NAME)} and may not join again until ${new Date(u).toISOString().slice(0, 10)}.`);
}
/* members' requests for supplies */
const srOf = A => A.sr && typeof A.sr === 'object' && !Array.isArray(A.sr) ? A.sr : {};
/* how a computer nation regards a player, as the game's affinity(): political distance, the cabinet, goodwill */
export function npcAffinity(id, rec) {
  const npc = NPC.get(id); if (!npc) return 0;
  const s = npc.s || {}, b = rec.s || {}, d = ['civil', 'econ', 'pol'].reduce((v, k) => v + Math.abs((s[k] ?? 50) - (b[k] ?? 50)), 0) / 3;
  return Math.round(clamp(100 - d + cabinetAffinity(rec) + clamp(Number(rec.gw?.[id]) || 0, -20, 20), 0, 100));
}
/* a war between a record and a computer nation: declared later than any peace either side made */
/* a computer nation that fell (functions/npc-falls.js) leaves every alliance it had joined */
export async function alNpcGone(db, id, now = Date.now()) {
  return db.runTransaction(async tx => {
    const S = await seats(tx, db, id);
    for (const aid of held(S)) {
      const A = S.docs.get(aid);
      if (!A || !A.npc || !A.npc[id]) continue;
      const B = { ...A, npc: { ...A.npc } }; delete B.npc[id];
      logged(B, { k: 'npcleft', a: id, b: NPC.get(id)?.name || id, x: 'fell', t: now });
      tx.update(db.doc('alliances/' + aid), { npc: B.npc, log: B.log });
    }
    if (S.had) tx.delete(S.ref);
  });
}
export function warWithNpc(rec, id) { const w = rec.wars?.[id]?.t || 0, p = rec.peace?.[id] || 0; return w > 0 && w > p; }

/* the alliance being acted on, read in the action's transaction */
async function load(tx, db, d) {
  const aid = isAid(d.aid) ? d.aid : '';
  if (!aid) throw new HttpsError('invalid-argument', 'Choose an alliance.');
  const ref = db.doc('alliances/' + aid), s = await tx.get(ref);
  if (!s.exists) refuse('al_missing', 'This alliance no longer exists.');
  const A = s.data();
  for (const k of ['mem', 'npc', 'iv', 'rq', 'tr', 'dn', 'pj', 'rel', 'gd']) if (!A[k] || typeof A[k] !== 'object') A[k] = {};
  return { aid, ref, A };
}
/* ── seats: the alliances a nation belongs to, one of each type (allyOf/{id}), each checked against the alliance it
   names. Read for several nations at once (two reads in all: their entries, then every alliance they name), and kept
   as {id, ref, had, s {ty: aid}, w {ty: [aid]}, a, npc, reg, docs}: docs holds the alliances read, shared by all of them,
   so that a change to one (a member leaving a clash) is written once with every other. ── */
const ix = (db, id) => db.doc('allyOf/' + id);
const seatTy = ty => AL_TYPES.includes(ty) ? ty : 'def';
const TY_WORD = { def: 'defence pact', trade: 'trade bloc', culture: 'cultural union', research: 'research accord' };
const held = S => [...AL_TYPES.map(t => S.s[t]).filter(Boolean), ...AL_TYPES.flatMap(t => S.w[t] || [])];
async function seatsMany(tx, db, ids, docs = new Map()) {
  ids = [...new Set(ids)];
  const snaps = ids.length ? await tx.getAll(...ids.map(id => ix(db, id))) : [];
  const want = snaps.map(s => {
    const raw = s.exists ? s.data() : null, out = [];
    if (raw && raw.v === 2) for (const ty of AL_TYPES) {
      if (raw.s && isAid(raw.s[ty])) out.push([raw.s[ty], 0]);
      for (const aid of raw.w && Array.isArray(raw.w[ty]) ? raw.w[ty] : []) if (isAid(aid)) out.push([aid, 1]);
    } else if (raw && isAid(raw.a)) out.push([raw.a, 0]);
    return { raw, out };
  });
  const need = [...new Set(want.flatMap(x => x.out.map(o => o[0])))].filter(aid => !docs.has(aid));
  if (need.length) (await tx.getAll(...need.map(aid => db.doc('alliances/' + aid)))).forEach((s, i) => docs.set(need[i], s.exists ? s.data() : null));
  return ids.map((id, i) => {
    const { raw, out } = want[i], snap = snaps[i];
    const S = { id, ref: snap.ref, had: snap.exists, s: {}, w: {}, a: '', npc: !!(raw && raw.npc), reg: (raw && raw.reg) || '', docs, old: !!raw && raw.v !== 2 };
    for (const [aid, wait] of out) {
      const A = docs.get(aid);
      if (!A || !((A.mem && A.mem[id]) || (A.npc && A.npc[id]))) { S.old = true; continue; }
      /* the alliance's type now: an entry from before names one alliance, and a type can move under an entry */
      const ty = seatTy(A.ty);
      if (!wait && !S.s[ty]) S.s[ty] = aid;
      else if (S.s[ty] !== aid && !(S.w[ty] || []).includes(aid)) (S.w[ty] = S.w[ty] || []).push(aid);
    }
    /* a seat left free goes to the first alliance waiting for it */
    for (const ty of AL_TYPES) if (!S.s[ty] && S.w[ty] && S.w[ty].length) { S.s[ty] = S.w[ty].shift(); S.old = true; }
    const all = held(S);
    S.a = raw && isAid(raw.a) && all.includes(raw.a) ? raw.a : S.s.def || all[0] || '';
    return S;
  });
}
async function seats(tx, db, id, docs) { return (await seatsMany(tx, db, [id], docs))[0]; }
function putSeats(tx, S, reg, now) {
  const all = held(S);
  if (!all.length) { if (S.had) tx.delete(S.ref); S.had = false; return; }
  if (!all.includes(S.a)) S.a = S.s.def || all[0];
  const s = {}, w = {};
  for (const t of AL_TYPES) { if (S.s[t]) s[t] = S.s[t]; if (S.w[t] && S.w[t].length) w[t] = S.w[t].slice(); }
  tx.set(S.ref, { v: 2, reg: reg || S.reg, t: now, s, w, a: S.a, ...(S.npc ? { npc: true } : {}) });
  S.had = true;
}
/* a nation's place in alliance aid given up: its seat, or its place waiting for one; a seat left free goes to the next
   alliance waiting for it, whose list of clashes forgets the nation */
function unseat(tx, db, S, aid) {
  for (const t of AL_TYPES) {
    if (S.w[t]) S.w[t] = S.w[t].filter(x => x !== aid);
    if (S.s[t] !== aid) continue;
    delete S.s[t];
    if (S.w[t] && S.w[t].length) {
      const y = S.w[t].shift(), Y = S.docs.get(y);
      S.s[t] = y;
      if (Y && Y.cl && Y.cl[S.id]) { delete Y.cl[S.id]; tx.update(db.doc('alliances/' + y), { cl: Y.cl }); }
    }
  }
}
/* a seat of alliance A's type for nation S: free (or A's own), and within what its people allow (pop, when given) */
function seatFor(S, A, aid, pop, self) {
  const ty = seatTy(A.ty), have = S.s[ty];
  if (have && have !== aid) {
    const B = S.docs.get(have), nm = B ? line(B.name, AL_NAME) : 'another';
    refuse('al_member', `${self ? 'You are' : 'That nation is'} already in a ${TY_WORD[ty]}, ${nm}. A nation belongs to one alliance of each type: ${self ? 'leave it first, or join an alliance of another type' : 'it would have to leave that one first'}.`);
  }
  if (pop != null && held(S).filter(x => x !== aid).length >= alSeats(pop)) {
    const next = AL_SEAT_POP[alSeats(pop)];
    refuse('al_seats', `${self ? 'Your nation has' : 'That nation has'} no free alliance slot. ${next ? `The next slot opens at ${next} million people. Grow your population or leave an alliance first.` : 'Leave an alliance first.'}`);
  }
}
/* by: the member who let the nation in (who approved its request, or who sent the invitation it accepted), kept on the
   membership (mem.by) and in the log (x, as 'remove' names its remover), so that member's game counts the admission
   (game/edictum.html, alAdmitSync): an inviter's game never sees its invitation accepted */
function join(tx, db, aid, A, S, nm, now, how, g, by) {
  const id = S.id;
  A.mem[id] = { t: now, ...(Number.isFinite(g) ? { g } : {}), ...(isUid(by) ? { by } : {}) }; delete A.iv[id]; delete A.rq[id]; waitPut(A, id);
  A.xp = (A.xp || 0) + AL_XP.join;
  logged(A, { k: how || 'join', a: id, b: nm, ...(isUid(by) ? { x: by } : {}) });
  S.s[seatTy(A.ty)] = aid; if (!S.a) S.a = aid;
  putSeats(tx, S, A.reg, now);
}
/* who leads next: the Second, then the longest-serving holder of an office, then the longest-serving member; given a
   test, the first who passes it */
const heirRank = m => m.r === 's' ? 2 : officeOf(m) ? 1 : 0;
function successor(A, ok) {
  const list = Object.entries(A.mem).filter(([id]) => id !== A.ld).sort((a, b) => heirRank(b[1]) - heirRank(a[1]) || a[1].t - b[1].t).map(([id]) => id);
  return (ok ? list.find(ok) : null) || (ok ? null : list[0]) || null;
}
/* every member goes, each keeping its seats in other alliances (list: their seats, read before any write); the
   channel's posts are deleted after the transaction (dropPosts) */
const everyone = A => [...Object.keys(A.mem || {}), ...Object.keys(A.npc || {})];
function dissolve(tx, db, ref, A, list) {
  const aid = ref.id, now = Date.now();
  for (const S of list) { unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now); }
  tx.delete(ref);
}
async function dropPosts(db, aid) {
  for (;;) {
    const qs = await db.collection('alliances/' + aid + '/chat').limit(400).get();
    if (qs.empty) break;
    const b = db.batch(); qs.docs.forEach(r => b.delete(r.ref)); await b.commit();
  }
}
const nameOf = s => (s && s.exists && line(s.get('name'), 80)) || 'A nation';

/* ── founding and the charter ── */
async function alFound(db, who, d) {
  const name = line(d.name, AL_NAME), mo = line(d.mo, AL_MOTTO), em = emblem(d.em) || DEF_EM, col = COL(d.col) || '#3A8FD1', ac = COL(d.ac);
  const ty = AL_TYPES.includes(d.ty) ? d.ty : 'def', acc = AL_ACCESS.includes(d.acc) ? d.acc : 'apply', tg = tagOf(d.tg);
  if (name.length < 3) throw new HttpsError('invalid-argument', 'Give the alliance a name of at least three characters.');
  let aid = '';
  await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), reg = regOf(e);
    if ((Number(e.saved.get('pop')) || 0) < AL_FOUND_POP - 1e-6) refuse('al_small', `Founding an alliance unlocks at ${AL_FOUND_POP} million people. You can still join one.`);
    const [S, same] = await Promise.all([seats(tx, db, who.uid), tx.get(db.collection('alliances').where('reg', '==', reg))]);
    seatFor(S, { ty }, '', Number(e.saved.get('pop')) || 0, true);
    if (same.docs.some(s => fold(s.get('name')) === fold(name))) refuse('al_name', 'Another alliance in this region already has that name.');
    if (tagTaken(same, tg, '')) refuse('al_tag', 'Another alliance in this region already uses that short code.');
    const now = Date.now(), ref = db.collection('alliances').doc(); aid = ref.id;
    const A = { v: 1, reg, name, ...(tg ? { tg } : {}), mo, em, col, ...(ac ? { ac } : {}), ty, acc, t: now, fd: who.uid, ld: who.uid, mem: { [who.uid]: { t: now, g: e.generation } }, npc: {}, iv: {}, rq: {}, xp: 0, tt: now, tr: {}, dn: {}, pj: {}, log: [] };
    logged(A, { k: 'found', a: who.uid, b: nameOf(e.saved), x: name });
    tx.create(ref, A);
    S.s[ty] = aid; if (!S.a) S.a = aid;
    putSeats(tx, S, reg, now);
  });
  return { ok: true, aid };
}
async function alEdit(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d);
    const ch = {}, now = Date.now();
    /* the common tariff alone is the Customs Master's too; everything else the leader's, or the Second's for a leader
       away (never a new type) */
    const asked = Object.keys(d).filter(k => !['op', 'aid'].includes(k) && d[k] !== undefined);
    if (!(asked.length && asked.every(k => k === 'ct' || k === 'ctl') && holds(A, who.uid, 'tariff'))) {
      const r = await leadOrSecond(tx, db, A, who.uid, now);
      if (r === 's' && d.ty !== undefined && d.ty !== A.ty) throw new HttpsError('permission-denied', `Only the ${titleOf(A, 'ld')} proposes a new type.`);
    }
    /* the offices' own names ('' gives back the type's), the purse's daily budget, its floor and its freeze */
    if (d.ot !== undefined) {
      if (!d.ot || typeof d.ot !== 'object' || Array.isArray(d.ot)) throw new HttpsError('invalid-argument', 'Name the offices.');
      const ot = { ...(A.ot && typeof A.ot === 'object' ? A.ot : {}) };
      for (const [k, v] of Object.entries(d.ot)) {
        if (!AL_OFFICES.includes(k)) throw new HttpsError('invalid-argument', 'That is not an office.');
        const nm = line(v, AL_OFFICE_NAME + 1);
        if (!nm) { delete ot[k]; continue; }
        if (nm.length < 3 || nm.length > AL_OFFICE_NAME || !/^\p{L}[\p{L} '’-]*$/u.test(nm)) throw new HttpsError('invalid-argument', `An office’s name is 3 to ${AL_OFFICE_NAME} letters, with spaces, apostrophes or hyphens.`);
        ot[k] = nm;
      }
      ch.ot = ot;
    }
    if (d.pb !== undefined) {
      if (!Number.isInteger(d.pb) || d.pb < AL_GRANT.lo || d.pb > AL_GRANT.hi) throw new HttpsError('invalid-argument', `The day’s budget is ${AL_GRANT.lo} to ${AL_GRANT.hi} percent of the treasury.`);
      ch.pb = d.pb;
    }
    if (d.tf !== undefined) {
      if (!d.tf || typeof d.tf !== 'object' || Array.isArray(d.tf)) throw new HttpsError('invalid-argument', 'Set a floor for each material.');
      const tf = {};
      for (const [k, v] of Object.entries(d.tf)) {
        if (!AL_RES.includes(k) || !Number.isInteger(v) || v < 0 || v > 100000) throw new HttpsError('invalid-argument', 'A floor is a whole number of a material.');
        if (v) tf[k] = v;
      }
      ch.tf = tf;
    }
    if (d.pz !== undefined) ch.pz = !!d.pz;
    /* the region's alliances, read once, when a new name or short code must be its own */
    let regionDocs = null;
    const region = async () => regionDocs || (regionDocs = await tx.get(db.collection('alliances').where('reg', '==', A.reg)));
    if (d.name !== undefined) {
      const name = line(d.name, AL_NAME);
      if (name.length < 3) throw new HttpsError('invalid-argument', 'Give the alliance a name of at least three characters.');
      if (fold(name) !== fold(A.name)) {
        const same = await region();
        if (same.docs.some(s => s.id !== ref.id && fold(s.get('name')) === fold(name))) refuse('al_name', 'Another alliance in this region already has that name.');
      }
      ch.name = name;
    }
    if (d.tg !== undefined) {
      const tg = tagOf(d.tg);
      if (tg !== (A.tg || '') && tagTaken(await region(), tg, ref.id)) refuse('al_tag', 'Another alliance in this region already uses that short code.');
      ch.tg = tg;
    }
    if (d.mo !== undefined) ch.mo = line(d.mo, AL_MOTTO);
    if (d.em !== undefined) { const em = emblem(d.em); if (!em) throw new HttpsError('invalid-argument', 'That banner cannot be used.'); ch.em = em; }
    /* the Flag Studio's design of the banner (null goes back to the simple banner) */
    if (d.fj !== undefined) { const fj = d.fj === null ? null : flagJSON(d.fj); if (fj === null && d.fj !== null) throw new HttpsError('invalid-argument', 'That banner cannot be used.'); ch.fj = fj; }
    if (d.col !== undefined) { const c = COL(d.col); if (!c) throw new HttpsError('invalid-argument', 'Choose a colour.'); ch.col = c; }
    /* the second colour ('' goes back to the banner's), and the coat of arms (null goes back to the banner's) */
    if (d.ac !== undefined) { const c = d.ac === '' ? '' : COL(d.ac); if (c === '' && d.ac !== '') throw new HttpsError('invalid-argument', 'Choose a second colour.'); ch.ac = c; }
    if (d.ar !== undefined) { const ar = d.ar === null ? null : armsOf(d.ar); if (ar === null && d.ar !== null) throw new HttpsError('invalid-argument', 'Those arms cannot be used.'); ch.ar = ar; }
    if (d.acc !== undefined) { if (!AL_ACCESS.includes(d.acc)) throw new HttpsError('invalid-argument', 'Choose who may join.'); ch.acc = d.acc; }
    /* a trade bloc's common tariff on goods from outside it */
    if (d.ct !== undefined) {
      if (seatTy(A.ty) !== 'trade') refuse('al_not_trade', 'Only a trade bloc sets a common tariff.');
      ch.ct = !!d.ct;
    }
    if (d.ctl !== undefined) {
      if (seatTy(A.ty) !== 'trade') refuse('al_not_trade', 'Only a trade bloc sets a common tariff.');
      if (!AL_CT_LEVELS.includes(d.ctl)) throw new HttpsError('invalid-argument', 'Choose a level for the common tariff.');
      ch.ctl = d.ctl; if (d.ct === undefined) ch.ct = true;
    }
    /* a new type: at once in an alliance of one player, otherwise put to the members' vote */
    let want = '';
    if (d.ty !== undefined && d.ty !== A.ty) {
      if (!AL_TYPES.includes(d.ty)) throw new HttpsError('invalid-argument', 'Choose a type of alliance.');
      if (A.tyAt && now - A.tyAt < AL_TYPE_WAIT) refuse('al_type_wait', 'The alliance changed its type in the last 7 days. It can change again ' + new Date(A.tyAt + AL_TYPE_WAIT).toISOString().slice(0, 10) + '.');
      if (A.tv && typeof A.tv === 'object' && now < (Number(A.tv.end) || 0)) refuse('al_vote_open', 'The members are already voting on a new type.');
      want = d.ty;
    }
    if (!Object.keys(ch).length && !want) return { ok: true };
    const list = want && Object.keys(A.mem).length <= 1 ? await seatsMany(tx, db, everyone(A)) : null;
    if (list && isPact(A.ty) !== isPact(want) && (await pactAtWar(tx, db, { A, now })).length) refuse('al_war_type', PACT_WHY.al_war_type);
    /* diplomatic relations with alliances of the old type end with the change (functions/diplomacy.js) */
    const fp = list ? await faTypeRead(tx, db, ref.id, ref, A) : null;
    Object.assign(A, ch);
    if (Object.keys(ch).length) logged(A, { k: 'edit', a: who.uid, x: '' });
    let out = { ok: true };
    if (list) {
      const clash = applyType(tx, db, ref.id, A, want, list, who.uid, now);
      const ended = faTypeApply(tx, db, fp, A, A.ty, now);
      Object.assign(ch, { ty: A.ty, tyAt: A.tyAt, cl: A.cl, npc: A.npc, tv: null, dp: A.dp || {} });
      out = { ok: true, ty: A.ty, clash, ...(ended ? { faEnded: ended } : {}) };
    } else if (want) {
      ch.tv = A.tv = { ty: want, t: now, end: now + AL_VOTE, by: who.uid, y: { [who.uid]: now }, n: {} };
      logged(A, { k: 'vote', a: who.uid, x: want });
      out = { ok: true, vote: true };
    }
    tx.update(ref, { ...ch, log: A.log });
    return out;
  });
}
/* the alliance takes type ty (list: every member's seats, read before any write). Each member's seat moves with it; a
   member that already holds a seat of that type in another alliance keeps it there and waits here (cl) for a week,
   to leave one of the two; a computer nation in that case leaves this one at once. */
function applyType(tx, db, aid, A, ty, list, uid, now) {
  A.cl = A.cl && typeof A.cl === 'object' ? A.cl : {}; A.npc = A.npc || {};
  let clash = 0;
  for (const S of list) {
    unseat(tx, db, S, aid);
    if (S.s[ty] && S.s[ty] !== aid) {
      if (A.npc[S.id]) { delete A.npc[S.id]; logged(A, { k: 'npcleft', a: S.id, b: NPC.get(S.id)?.name || S.id, x: 'type' }); }
      else if (A.mem[S.id]) { (S.w[ty] = S.w[ty] || []).push(aid); A.cl[S.id] = now + AL_CLASH; clash++; }
    } else if (A.mem[S.id] || A.npc[S.id]) { S.s[ty] = aid; delete A.cl[S.id]; }
    putSeats(tx, S, A.reg, now);
  }
  A.ty = ty; A.tyAt = now; A.tv = null;
  logged(A, { k: 'type', a: uid, x: ty, ...(clash ? { b: String(clash) } : {}) });
  return clash;
}
/* a vote on a new type: passed once more than half the members say yes, lost once half say no, and otherwise decided
   when it closes by the votes cast ('' while it runs) */
function voteOutcome(A, V, now) {
  const ok = id => voter(A, id, now), p = Object.keys(A.mem).filter(ok).length, c = o => Object.keys(o && typeof o === 'object' ? o : {}).filter(ok).length, y = c(V.y), n = c(V.n);
  if (2 * y > p) return 'pass';
  if (2 * n >= p) return 'fail';
  if (now >= (Number(V.end) || 0)) return y > n ? 'pass' : 'fail';
  return '';
}
async function alVote(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const now = Date.now(), V = A.tv && typeof A.tv === 'object' ? A.tv : null;
    if (!V || !AL_TYPES.includes(V.ty)) refuse('al_no_vote', 'The members are not voting on a new type.');
    if (d.cancel) {
      await leadOrSecond(tx, db, A, who.uid, now);
      logged(A, { k: 'votex', a: who.uid, x: V.ty }); tx.update(ref, { tv: null, log: A.log });
      return { ok: true, cancelled: true };
    }
    V.y = V.y && typeof V.y === 'object' ? V.y : {}; V.n = V.n && typeof V.n === 'object' ? V.n : {};
    if (typeof d.yes === 'boolean' && now < (Number(V.end) || 0)) {
      if (!voter(A, who.uid, now)) refuse('al_no_voter', reserveOf(A)[who.uid] ? 'Members in the reserve do not vote. Play a day to come back.' : 'Recruits vote once they have served three days.');
      delete V.y[who.uid]; delete V.n[who.uid]; (d.yes ? V.y : V.n)[who.uid] = now;
    }
    const out = voteOutcome(A, V, now);
    /* to or from a defence pact with a member at war: what the members chose comes at peace (#850), counted again then */
    if (out === 'pass' && isPact(A.ty) !== isPact(V.ty) && (await pactAtWar(tx, db, { A, now })).length) { tx.update(ref, { tv: V }); return { ok: true, waits: true }; }
    if (out === 'pass') {
      const list = await seatsMany(tx, db, everyone(A));
      const fp = await faTypeRead(tx, db, aid, ref, A);
      const clash = applyType(tx, db, aid, A, V.ty, list, V.by || who.uid, now);
      const ended = faTypeApply(tx, db, fp, A, A.ty, now);
      tx.update(ref, { ty: A.ty, tyAt: A.tyAt, cl: A.cl, npc: A.npc, tv: null, log: A.log, dp: A.dp || {} });
      return { ok: true, passed: true, ty: A.ty, clash, ...(ended ? { faEnded: ended } : {}) };
    }
    if (out === 'fail') { logged(A, { k: 'votefail', a: who.uid, x: V.ty }); tx.update(ref, { tv: null, log: A.log }); return { ok: true, failed: true }; }
    tx.update(ref, { tv: V });
    return { ok: true };
  });
}
/* the code a member wears beside its name in chat and on the board: one of its alliances, or its first */
async function alWear(db, who, d) {
  const aid = isAid(d.aid) ? d.aid : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const S = await seats(tx, db, who.uid);
    if (aid && !held(S).includes(aid)) refuse('al_no_member', 'You are not a member of that alliance.');
    if (!held(S).length) return { ok: true };
    S.a = aid || S.s.def || held(S)[0];
    putSeats(tx, S, S.reg, Date.now());
    return { ok: true, a: S.a };
  });
}
/* a research accord's joint study: chosen by its leader or an officer, paid from the treasury, one at a time */
async function alStudy(db, who, d) {
  const St = AL_STUDIES[d.k];
  if (!St) throw new HttpsError('invalid-argument', 'Choose a study.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d);
    if (seatTy(A.ty) !== 'research') refuse('al_not_research', 'Only a research accord runs joint studies.');
    mayDo(A, who.uid, 'study');
    const now = Date.now();
    if (A.sd && typeof A.sd === 'object' && now < (Number(A.sd.end) || 0)) refuse('al_study_on', 'A study is already under way. It ends ' + new Date(A.sd.end).toISOString().slice(0, 10) + '.');
    const short = AL_RES.filter(k => (Number(A.tr[k]) || 0) + 1e-9 < (St.cost[k] || 0));
    if (short.length) refuse('al_treasury', 'The treasury is short of ' + short.map(k => Math.ceil((St.cost[k] || 0) - (Number(A.tr[k]) || 0)) + ' ' + k).join(', ') + '.');
    for (const k of AL_RES) if (St.cost[k]) A.tr[k] = Math.round(((Number(A.tr[k]) || 0) - St.cost[k]) * 100) / 100;
    const days = AL_STUDY_DAYS + 2 * clamp(Number(A.pj.observatory) || 0, 0, AL_PROJECTS.observatory.max);
    A.sd = { k: d.k, t: now, end: now + days * DAY, by: who.uid };
    A.xp = (A.xp || 0) + AL_XP.study;
    logged(A, { k: 'study', a: who.uid, x: d.k });
    tx.update(ref, { tr: A.tr, sd: A.sd, xp: A.xp, log: A.log });
    return { ok: true, end: A.sd.end };
  });
}

/* ── national research (functions/research-rules.js): an alliance's research project, one at a time. Its leader or an
   officer begins one of the alliance's type (k 'p', or 'g' its Grand Challenge from alliance level 4), paid from the
   treasury; members give Research Credits by pledging them in their own record (nrp.ap [{t, a, q}], spent there, and
   held by the save permit), and alRsGive credits the pledges the saved record holds that are newer than the last one
   credited, at most a member's cap. Once the credits are gathered the members who gave have its discount for its days. */
const rpOf = A => A.rp && typeof A.rp === 'object' && !Array.isArray(A.rp) ? A.rp : null;
async function alRsStart(db, who, d) {
  const k = d.k === 'g' ? 'g' : 'p';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d);
    if (!holds(A, who.uid, 'study')) mayDo(A, who.uid, 'works');
    const ty = seatTy(A.ty), P = RS_AL_PROJ[ty], S = RS_AL_SCALE[k], now = Date.now(), cur = rpOf(A);
    if (!P) refuse('al_rs_type', 'This alliance has no research project of its type.');
    if (alLevel(A.xp) < S.lv) refuse('al_rs_level', 'Its Grand Challenge needs alliance level ' + S.lv + '.');
    if (cur && (!cur.done || now < (Number(cur.end) || 0))) refuse('al_rs_on', cur.done ? 'The last project’s discount still runs.' : 'A research project is already under way.');
    const cost = rsAlCost(ty, k), short = AL_RES.filter(r => (Number(A.tr[r]) || 0) + 1e-9 < (cost[r] || 0));
    if (short.length) refuse('al_treasury', 'The treasury is short of ' + short.map(r => Math.ceil((cost[r] || 0) - (Number(A.tr[r]) || 0)) + ' ' + r).join(', ') + '.');
    for (const r of AL_RES) if (cost[r]) A.tr[r] = Math.round(((Number(A.tr[r]) || 0) - cost[r]) * 100) / 100;
    const members = Object.keys(A.mem).length;
    A.rp = { k, ty, t: now, by: who.uid, need: rsAlNeed(k, members), got: 0, c: {}, w: {}, done: 0, end: 0 };
    logged(A, { k: 'rsproj', a: who.uid, x: P[k].n });
    tx.update(ref, { tr: A.tr, rp: A.rp, log: A.log });
    return { ok: true, need: A.rp.need };
  });
}
async function alRsGive(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const R = rpOf(A), now = Date.now();
    if (!R || R.done) return { ok: true, credited: 0 };
    const S = RS_AL_SCALE[R.k === 'g' ? 'g' : 'p'], w = { ...(R.w || {}) }, c = { ...(R.c || {}) }, lt = Number(w[who.uid]) || 0;
    let top = lt, add = 0;
    const ap = e.n && e.n.nrp && Array.isArray(e.n.nrp.ap) ? e.n.nrp.ap : [];
    for (const p of ap) {
      if (!p || p.a !== aid || !Number.isFinite(p.t) || p.t <= lt || p.t > now + 60000) continue;
      add += Math.max(0, Math.min(1000, Number(p.q) || 0)); top = Math.max(top, p.t);
    }
    const room = Math.max(0, S.cap - (Number(c[who.uid]) || 0)), q = Math.round(Math.min(add, room, Math.max(0, R.need - (Number(R.got) || 0))) * 100) / 100;
    w[who.uid] = top;
    if (q > 0) c[who.uid] = Math.round(((Number(c[who.uid]) || 0) + q) * 100) / 100;
    const got = Math.round(((Number(R.got) || 0) + q) * 100) / 100, fin = got + 1e-6 >= R.need;
    A.rp = { ...R, w, c, got, ...(fin ? { done: now, end: now + S.days * DAY } : {}) };
    if (fin) { A.xp = (A.xp || 0) + S.xp; logged(A, { k: 'rsdone', a: who.uid, x: (RS_AL_PROJ[R.ty] || {})[R.k] ? RS_AL_PROJ[R.ty][R.k].n : '' }); }
    tx.update(ref, { rp: A.rp, ...(fin ? { xp: A.xp, log: A.log } : {}) });
    return { ok: true, credited: q, done: fin };
  });
}

/* ── members: invitations, requests, admissions, departures and roles ── */
async function alInvite(db, who, d) {
  const id = typeof d.id === 'string' ? d.id : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'gate');
    const now = Date.now();
    if (NPC.has(id)) {
      const npc = NPC.get(id);
      if (npc.reg !== A.reg) refuse('al_region', 'That nation is in another region.');
      if (await npcFell(tx, db, npc.reg, id)) refuse('al_gone', 'That nation has fallen.');
      if (BLOC.has(id)) refuse('al_bloc', 'That computer nation belongs to an alliance of its own.');
      if (id === 'npc-cloudspine-haalesh') {
        const story = await tx.get(db.doc('assemblyRegions/cloudspine')), h = story.get('haalesh');
        if (h?.v === 1 && Number.isFinite(h.t) && now >= h.t) refuse('al_bloc', 'Haalesh belongs to The Pact of Eternal Snows.');
      }
      const [S, leader] = await Promise.all([seats(tx, db, id), tx.get(db.doc('nations/' + A.ld))]);
      const L = nationJSON(leader), ty = seatTy(A.ty), have = S.s[ty];
      if (held(S).includes(aid)) return { ok: true };
      if (have) {
        /* a computer nation whose values have drifted from its alliance's leader has left it in every game, so it is free */
        const OA = S.docs.get(have), ol = await tx.get(db.doc('nations/' + OA.ld));
        if (npcAffinity(id, nationJSON(ol)) >= AL_ALLY_MIN - 10) refuse('al_taken', `That computer nation is already in another ${TY_WORD[ty]}.`);
        const nn = { ...OA.npc }; delete nn[id];
        tx.update(db.doc('alliances/' + have), { npc: nn });
        unseat(tx, db, S, have);
      }
      if (warWithNpc(L, id)) refuse('al_war', 'Your leader is at war with that nation. Make peace first.');
      const pz = Number(L.peace?.[id]) || 0;
      if (pz && now - pz < PEACE_WAIT) refuse('al_peace_wait', 'That nation made peace with your leader less than 3 days ago and will not join yet.');
      const af = npcAffinity(id, L);
      if (af < AL_ALLY_MIN) refuse('al_affinity', `It declined: its values are too far from your leader’s (affinity ${af} of the ${AL_ALLY_MIN} needed).`);
      roomFor(A);
      A.npc[id] = now; A.xp = (A.xp || 0) + AL_XP.join;
      logged(A, { k: 'npc', a: id, b: npc.name || id });
      tx.update(ref, { npc: A.npc, xp: A.xp, log: A.log });
      S.npc = true; S.s[ty] = aid; putSeats(tx, S, A.reg, now);
      return { ok: true, joined: true };
    }
    if (!isUid(id) || id === who.uid) throw new HttpsError('invalid-argument', 'Choose a nation to invite.');
    barred(A, id, now, false);
    const [target, S] = await Promise.all([tx.get(db.doc('nations/' + id)), seats(tx, db, id)]);
    if (!target.exists || (target.get('reg') || '') !== A.reg) refuse('al_region', 'That nation is not in this region.');
    if (closed(nationJSON(target), 'a')) refuse('al_closed', 'That nation takes no alliance invitations.');
    if (held(S).includes(aid)) refuse('al_taken', 'That nation is already a member.');
    if (S.s[seatTy(A.ty)]) refuse('al_taken', `That nation is already in another ${TY_WORD[seatTy(A.ty)]}.`);
    if (waitOf(A, id)) return { ok: true, waits: true };
    if (A.rq[id]) {
      roomFor(A);
      seatFor(S, A, aid, Number(target.get('pop')) || 0, false);
      const g = target.createTime.toMillis(), wars = await pactWars(tx, db, { A, uid: id, now });
      if (wars.length) return waitIn(tx, db, { ref, A, uid: id, by: who.uid, g, wars, now });
      join(tx, db, aid, A, S, nameOf(target), now, 'admit', g, who.uid);
      tx.update(ref, { mem: A.mem, iv: A.iv, rq: A.rq, xp: A.xp, log: A.log, ...waitDoc(A) });
      return { ok: true, joined: true };
    }
    /* a mentor recruits no nation they welcomed this week (functions/newcomers.js); one that asked to join is let in above */
    await nwFair(tx, db, who.uid, id, now);
    /* who sent each invitation still open, so that the one who sent it is credited when it is accepted (alRequest) */
    A.iv[id] = now;
    const ivb = Object.fromEntries(Object.entries(A.ivb && typeof A.ivb === 'object' ? A.ivb : {}).filter(([k]) => A.iv[k]));
    ivb[id] = who.uid;
    tx.update(ref, { iv: A.iv, ivb });
    return { ok: true };
  });
}
async function alUninvite(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'gate');
    if (typeof d.id === 'string') { delete A.iv[d.id]; if ((waitOf(A, d.id) || {}).k === 'in') waitPut(A, d.id); }
    tx.update(ref, { iv: A.iv, ...waitDoc(A) });
    return { ok: true };
  });
}
/* a nation let into a defence pact while it is at war joins it at peace (#850; functions/ca-pact.js): g, which nation of the account
   it is; by, who let it in */
function waitIn(tx, db, { ref, A, uid, by, g, wars, now }) {
  delete A.iv[uid]; delete A.rq[uid];
  waitSet(tx, db, { ref, A, uid, e: { k: 'in', g, ...(isUid(by) ? { by } : {}) }, wars, more: { iv: A.iv, rq: A.rq }, now });
  return { ok: true, waits: true };
}
/* asking to join: an invited nation, or one asking an open alliance, joins at once; others wait for an officer */
async function alRequest(db, who, d) {
  const x = line(d.x, AL_NOTE);
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d);
    if (regOf(e) !== A.reg) refuse('al_region', 'That alliance is in another region.');
    const S = await seats(tx, db, who.uid);
    if (held(S).includes(aid)) refuse('al_member', 'You are already a member.');
    seatFor(S, A, aid, Number(e.saved.get('pop')) || 0, true);
    const now = Date.now();
    barred(A, who.uid, now, true);
    const wait = waitOf(A, who.uid);
    if (A.iv[who.uid] || A.acc === 'open' || (wait && wait.k === 'in')) {
      roomFor(A);
      /* an invitation accepted is an admission by the member who sent it (ivb; one sent before ivb, the leader's) */
      const by = A.iv[who.uid] ? (A.ivb && isUid(A.ivb[who.uid]) ? A.ivb[who.uid] : A.ld) : wait ? wait.by : '', wars = await pactWars(tx, db, { A, uid: who.uid, now });
      if (wars.length) return waitIn(tx, db, { ref, A, uid: who.uid, by, g: e.generation, wars, now });
      join(tx, db, aid, A, S, nameOf(e.saved), now, by ? 'admit' : '', e.generation, by);
      tx.update(ref, { mem: A.mem, iv: A.iv, rq: A.rq, xp: A.xp, log: A.log, ...waitDoc(A) });
      return { ok: true, joined: true };
    }
    if (A.acc === 'invite') refuse('al_closed', 'This alliance admits only the nations it invites.');
    A.rq[who.uid] = { t: now, ...(x ? { x } : {}) };
    tx.update(ref, { rq: A.rq });
    return { ok: true };
  });
}
async function alCancel(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false, hidden: true });
    const { ref, A } = await load(tx, db, d);
    /* and its place among those who wait for peace (#850): to join, or to leave of its own accord (stay). One that was removed has no say */
    const w = waitOf(A, who.uid), off = !!w && (w.k === 'in' ? !d.stay : !!d.stay && !w.by);
    const had = !!A.rq[who.uid] || !!A.iv[who.uid] || off;
    if (!d.stay) { delete A.rq[who.uid]; if (d.decline) delete A.iv[who.uid]; }
    if (off) waitPut(A, who.uid);
    if (had) tx.update(ref, { rq: A.rq, iv: A.iv, ...waitDoc(A) });
    return { ok: true };
  });
}
async function alAnswer(db, who, d) {
  const id = isUid(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose a request.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'gate');
    if (!A.rq[id]) refuse('al_no_request', 'That request is no longer there.');
    if (!d.yes) { delete A.rq[id]; tx.update(ref, { rq: A.rq }); return { ok: true }; }
    if (barOf(A)[id] > Date.now()) { delete A.rq[id]; tx.update(ref, { rq: A.rq }); return { ok: false, why: 'barred' }; }
    const [target, S] = await Promise.all([tx.get(db.doc('nations/' + id)), seats(tx, db, id)]);
    const ty = seatTy(A.ty), full = held(S).filter(x => x !== aid).length >= alSeats(Number(target.get('pop')) || 0);
    if (!target.exists || (target.get('reg') || '') !== A.reg || (S.s[ty] && S.s[ty] !== aid) || full) {
      delete A.rq[id]; tx.update(ref, { rq: A.rq });
      return { ok: false, why: target.exists && full && !(S.s[ty] && S.s[ty] !== aid) ? 'seats' : 'gone' };
    }
    roomFor(A);
    const now = Date.now(), g = target.createTime.toMillis(), wars = await pactWars(tx, db, { A, uid: id, now });
    if (wars.length) return waitIn(tx, db, { ref, A, uid: id, by: who.uid, g, wars, now });
    join(tx, db, aid, A, S, nameOf(target), now, 'admit', g, who.uid);
    tx.update(ref, { mem: A.mem, iv: A.iv, rq: A.rq, xp: A.xp, log: A.log, ...waitDoc(A) });
    return { ok: true, joined: true };
  });
}
/* a member leaves alliance aid, in two halves, so another transaction can have a nation leave too (a casus belli it gave in
   to: functions/ca-casus-settle.js): the reads first, then the writes. leaveRead → what leaveWrite needs, or null when uid
   is no member of it. disband: its leader ends the alliance with it */
export async function leaveRead(tx, db, uid, d, now = Date.now(), disband = false) {
  const { aid, ref, A } = await load(tx, db, d);
  if (!A.mem[uid]) return null;
  const wasLeader = A.ld === uid, ends = disband && wasLeader;
  /* supplies taken in the last AL_GRANT.left, or a loan still owed: the ledger, the nation's marks and a bar */
  const gl = Array.isArray(A.gl) ? A.gl : [], recent = gl.filter(g => g && g.to === uid && !g.lf && now - (Number(g.t) || 0) < AL_GRANT.left);
  const owed = A.ln && A.ln[uid] && (Number(A.ln[uid].o) || 0) > 0 ? Number(A.ln[uid].o) : 0;
  const took = recent.reduce((s, g) => s + (Number(g.q) || 0), 0), marked = !!(recent.length || owed) && Object.keys(A.mem).length > 1 && !ends;
  const mk = marked ? await tx.get(db.doc('alMarks/' + uid)) : null;
  delete A.mem[uid]; if (A.cl && typeof A.cl === 'object') delete A.cl[uid];
  const S = await seats(tx, db, uid), over = !Object.keys(A.mem).length || ends;
  return { aid, ref, A, S, wasLeader, gl, recent, took: took + owed, marked, mk, over, list: over ? await seatsMany(tx, db, everyone(A), S.docs) : null };
}
/* nm: its name; bar: until when it may not join this alliance again, whatever it owes. → {gone: the alliance, dissolved with
   its last member, or ''; marked}. Once the transaction is through, leaveAfter clears what a dissolved one leaves behind. entry: what
   the alliance's log says of it, when it is not simply that it left */
export function leaveWrite(tx, db, uid, { aid, ref, A, S, wasLeader, gl, recent, took, marked, mk, over, list }, { nm, now = Date.now(), bar = 0, entry } = {}) {
  unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now);
  if (over) { dissolve(tx, db, ref, A, list); return { gone: aid, marked: false }; }
  logged(A, { k: 'leave', a: uid, b: nm, ...(entry || {}) });
  const extra = waitPut(A, uid) ? waitDoc(A) : {}, until = Math.max(marked ? now + AL_GRANT.bar : 0, bar);
  if (until > now) { A.bar = { ...barOf(A), [uid]: Math.max(until, Number(barOf(A)[uid]) || 0) }; extra.bar = A.bar; }
  if (marked) {
    for (const g of recent) g.lf = now;
    logged(A, { k: 'leftsup', a: uid, b: nm, x: String(Math.round(took)) });
    const L = mk && mk.exists && Array.isArray(mk.get('l')) ? mk.get('l') : [];
    tx.set(db.doc('alMarks/' + uid), { l: L.concat({ aid, an: line(A.name, AL_NAME), t: now, q: Math.round(took) }).slice(-5) });
    extra.gl = gl;
  }
  for (const k of ['sr', 'rs']) if (A[k] && typeof A[k] === 'object' && A[k][uid]) { delete A[k][uid]; extra[k] = A[k]; }
  if (wasLeader) { A.ld = successor(A); if (A.mem[A.ld]) delete A.mem[A.ld].r; logged(A, { k: 'leader', a: A.ld, x: 'left' }); }
  tx.update(ref, { mem: A.mem, ld: A.ld, log: A.log, ...extra, ...(A.cl && typeof A.cl === 'object' ? { cl: A.cl } : {}) });
  return { gone: '', marked };
}
export async function leaveAfter(db, gone) { if (gone) { await dropPosts(db, gone); await faGone(db, gone, 'disband'); } }
/* does a member at war wait for peace to leave its defence pact (#850; functions/ca-pact.js)? Its last one goes at any time, and so does a
   nation that has moved to another region. Its leader ends it (disband) only while nobody in it is at war. → the answer, when it does */
async function leaveWaits(tx, db, e, uid, d, now) {
  const { ref, A } = await load(tx, db, d);
  if (!A.mem[uid] || Object.keys(A.mem).length < 2 || regOf(e) !== A.reg || !isPact(A.ty)) return null;
  if (d.disband && A.ld === uid) { if ((await pactAtWar(tx, db, { A, now })).length) refuse('al_war_end', PACT_WHY.al_war_end); return null; }
  const wars = await pactWars(tx, db, { A, uid, now });
  if (!wars.length) return null;
  waitSet(tx, db, { ref, A, uid, e: { k: 'out' }, wars, now });
  return { ok: true, waits: true };
}
async function alLeave(db, who, d) {
  let gone = '';
  const r = await db.runTransaction(async tx => {
    gone = '';
    const e = await eligibility(tx, who, { linked: false, hidden: true }), now = Date.now();
    const held = await leaveWaits(tx, db, e, who.uid, d, now);
    if (held) return held;
    const L = await leaveRead(tx, db, who.uid, d, now, !!d.disband);
    if (!L) return { ok: true };
    const w = leaveWrite(tx, db, who.uid, L, { nm: nameOf(e.saved), now });
    gone = w.gone;
    return gone ? { ok: true, dissolved: true } : { ok: true, ...(w.marked ? { marked: true } : {}) };
  });
  await leaveAfter(db, gone);
  return r;
}
async function alRemove(db, who, d) {
  const id = typeof d.id === 'string' ? d.id : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); const me = mayDo(A, who.uid, 'gate');
    const now = Date.now();
    if (A.npc[id]) {
      const S = await seats(tx, db, id);
      delete A.npc[id]; unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now);
      logged(A, { k: 'remove', a: id, b: NPC.get(id)?.name || id, x: who.uid }); tx.update(ref, { npc: A.npc, log: A.log }); return { ok: true };
    }
    if (!A.mem[id] || id === who.uid) refuse('al_no_member', 'That nation is not a member.');
    /* the gate removes plain members; the leader anyone, the Second any holder of an office */
    const them = roleOf(A, id);
    if (them === 'ld') throw new HttpsError('permission-denied', 'Nobody removes the leader.');
    if (me !== 'ld' && them !== 'm' && !(me === 's' && them !== 's')) throw new HttpsError('permission-denied', 'Only the leader can remove the holder of an office.');
    const [s, S] = await Promise.all([tx.get(db.doc('nations/' + id)), seats(tx, db, id)]);
    /* at war, it goes at peace (#850) */
    const wars = s.exists && (s.get('reg') || '') === A.reg ? await pactWars(tx, db, { A, uid: id, now }) : [];
    if (wars.length) { waitSet(tx, db, { ref, A, uid: id, e: { k: 'out', by: who.uid }, wars, now }); return { ok: true, waits: true }; }
    delete A.mem[id]; if (A.cl && typeof A.cl === 'object') delete A.cl[id];
    const off = waitPut(A, id);
    unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now);
    logged(A, { k: 'remove', a: id, b: nameOf(s), x: who.uid });
    tx.update(ref, { mem: A.mem, log: A.log, ...(off ? waitDoc(A) : {}), ...(A.cl && typeof A.cl === 'object' ? { cl: A.cl } : {}) });
    return { ok: true };
  });
}
/* what nation uid waits for, now that a war of its is over (functions/ca-pact-due.js): read before any write, then done. → null when it
   waits for nothing; else {aid, e: its entry, rest: how many more wait behind it, …}, for waitWrite */
export async function waitRead(tx, db, uid, now) {
  const q = await tx.get(db.collection('alliances').where('wtl', 'array-contains', uid).limit(10));
  const [one, ...rest] = waitOrder(q.docs.map(s => ({ aid: s.id, e: waitOf(s.data(), uid) })));
  if (!one) return null;
  const nat = await tx.get(db.doc('nations/' + uid)), { ref, A } = await load(tx, db, { aid: one.aid }), L = one.e.k === 'out' ? await leaveRead(tx, db, uid, { aid: one.aid }, now) : null;
  return { ...one, rest: rest.length, nat, ref, A, L, S: L ? null : await seats(tx, db, uid) };
}
/* it leaves, or it joins as it would in peacetime: the account's same nation, in the alliance's region, not barred, with a seat free.
   One that fits no more in the alliance has its invitation instead. → {k: 'out', 'in', 'asked' again, or '' for nothing, gone: the
   alliance dissolved with its last member, for leaveAfter} */
export function waitWrite(tx, db, uid, { aid, e, nat, ref, A, L, S }, now) {
  const nm = nameOf(nat), drop = (k = '', more = {}) => { waitPut(A, uid); tx.update(ref, { ...more, ...waitDoc(A) }); return { k, gone: '' }; };
  if (e.k === 'out') {
    /* gone already, or made its leader since somebody removed it */
    if (!L || (e.by && L.wasLeader)) return drop();
    if (e.by) L.marked = false;
    const { gone } = leaveWrite(tx, db, uid, L, { nm, now, entry: e.by ? { k: 'remove', x: e.by } : { x: 'peace' } });
    return { k: 'out', gone };
  }
  if (!nat.exists || (nat.get('reg') || '') !== A.reg || (e.g !== null && nat.createTime.toMillis() !== e.g) || Number(barOf(A)[uid]) > now || !isPact(A.ty)
    || A.mem[uid] || held(S).includes(aid) || S.s[seatTy(A.ty)] || held(S).length >= alSeats(Number(nat.get('pop')) || 0)) return drop();
  if (count(A) >= alPlaces(A.xp, A.pj)) {
    const ivb = Object.fromEntries(Object.entries(A.ivb && typeof A.ivb === 'object' ? A.ivb : {}).filter(([k]) => A.iv[k]));
    A.iv[uid] = now; ivb[uid] = e.by || A.ld;
    return drop('asked', { iv: A.iv, ivb });
  }
  join(tx, db, aid, A, S, nm, now, e.by ? 'admit' : '', e.g === null ? undefined : e.g, e.by);
  tx.update(ref, { mem: A.mem, iv: A.iv, rq: A.rq, xp: A.xp, log: A.log, ...waitDoc(A) });
  return { k: 'in', gone: '' };
}
/* the leader gives an office (AL_OFFICES, within the seats its level allows), takes it back ('m'), or hands over the
   leadership ('ld': the leader who hands over becomes the Second when that office is free). Officers from before ('o')
   keep their duties until given an office; no new one is made. */
async function alRole(db, who, d) {
  if (d.r === 'o') refuse('al_office', 'Officers now hold offices: choose one for this member.');
  const id = isUid(d.id) ? d.id : '', r = ['m', 'ld', ...AL_OFFICES].includes(d.r) ? d.r : '';
  if (!id || !r) throw new HttpsError('invalid-argument', 'Choose a member and a role.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); need(A, who.uid, 'ld');
    if (!A.mem[id] || id === who.uid) refuse('al_no_member', 'That nation is not a member.');
    /* a new Diplomatic Officer goes into the alliance's diplomatic history (functions/diplomacy.js) */
    const dpo = r === 'd' && A.mem[id].r !== 'd' ? await tx.get(db.doc('nations/' + id)) : null;
    if (r === 'ld') {
      delete A.mem[id].r; A.ld = id;
      if (Object.entries(A.mem).some(([k, m]) => k !== who.uid && m.r === 's')) delete A.mem[who.uid].r; else A.mem[who.uid].r = 's';
      logged(A, { k: 'leader', a: id, x: 'chosen' });
    } else if (r === 'm') { delete A.mem[id].r; logged(A, { k: 'role', a: id, x: 'm' }); }
    else if (A.mem[id].r !== r) {
      const max = alOfficeSeats(r, A.xp), taken = Object.entries(A.mem).filter(([k, m]) => k !== id && k !== A.ld && m.r === r).length;
      if (taken >= max) refuse('al_office_full', `The alliance has ${max === 1 ? 'one seat' : max + ' seats'} for its ${titleOf(A, r)} at level ${alLevel(A.xp)}, and ${max === 1 ? 'it is' : 'all are'} taken.${max < alOfficeSeats(r, AL_LEVELS[AL_LEVELS.length - 1]) ? ' More open as it gains renown.' : ''}`);
      A.mem[id].r = r; logged(A, { k: 'role', a: id, x: r });
      if (dpo) faOfficer(tx, db, ref.id, A, nameOf(dpo), Date.now());
    }
    tx.update(ref, { mem: A.mem, ld: A.ld, log: A.log });
    return { ok: true };
  });
}

/* ── the treasury and its projects ──
   A member pledges resources in their own record (alp: [{t, k, q, a}], taken from their stock in the same save), and
   this credits the pledges the saved record holds that are newer than the last one credited, so nothing is counted
   twice and nothing is given that was not taken. */
async function alDonate(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d);need(A, who.uid, 'm');
    const now = Date.now(), mine = { ...(A.dn[who.uid] || {}) }, lt = Number(mine.lt) || 0, add = {};
    let top = lt, gold = 0;
    for (const p of Array.isArray(e.n.alp) ? e.n.alp : []) {
      if (!p || p.a !== aid || !Number.isFinite(p.t) || p.t <= lt || p.t > now + 60000) continue;
      /* gold bars for the vault: whole bars, AL_GOLD.give at most in one pledge */
      if (p.k === 'gold') { const q = Math.floor(clamp(Number(p.q) || 0, 0, AL_GOLD.give)); if (q) { gold += q; top = Math.max(top, p.t); } continue; }
      if (!AL_RES.includes(p.k)) continue;
      const q = Math.round(clamp(Number(p.q) || 0, 0, 1000) * 100) / 100; if (!q) continue;
      add[p.k] = (add[p.k] || 0) + q; top = Math.max(top, p.t);
    }
    const total = Object.values(add).reduce((s, v) => s + v, 0);
    if (!total && !gold) return { ok: true, credited: {} };
    for (const [k, q] of Object.entries(add)) { A.tr[k] = Math.round(((Number(A.tr[k]) || 0) + q) * 100) / 100; mine[k] = Math.round(((Number(mine[k]) || 0) + q) * 100) / 100; }
    if (gold) { A.au = Math.max(0, Math.floor(Number(A.au) || 0)) + gold; mine.au = Math.max(0, Math.floor(Number(mine.au) || 0)) + gold; }
    const today = day(now), xq = mine.xd === today ? Number(mine.xq) || 0 : 0, gain = Math.max(0, Math.min(AL_XP.donateDay - xq, Math.floor((total + gold * AL_GOLD.unit) / AL_XP.donatePer)));
    Object.assign(mine, { lt: top, xd: today, xq: xq + gain });
    A.dn[who.uid] = mine; A.xp = (A.xp || 0) + gain;
    logged(A, { k: 'donate', a: who.uid, b: nameOf(e.saved), x: [...AL_RES.filter(k => add[k]).map(k => Math.round(add[k] * 10) / 10 + ' ' + k), ...(gold ? [gold + ' gold ' + (gold === 1 ? 'bar' : 'bars')] : [])].join(', ') });
    /* a trade bloc's loan is paid back from the member's pledges first (materials: the vault's gold pays no loan) */
    const L = A.ln && typeof A.ln === 'object' ? A.ln[who.uid] : null, extra = {};
    if (L && (Number(L.o) || 0) > 0 && total > 0) {
      L.o = Math.max(0, Math.round(((Number(L.o) || 0) - total) * 100) / 100);
      if (!L.o) { delete A.ln[who.uid]; logged(A, { k: 'loanpaid', a: who.uid, b: nameOf(e.saved) }); }
      extra.ln = A.ln;
    }
    tx.update(ref, { tr: A.tr, dn: A.dn, xp: A.xp, log: A.log, ...(gold ? { au: A.au } : {}), ...extra });
    return { ok: true, credited: gold ? { ...add, gold } : add, xp: gain };
  });
}
/* gilding from the gold vault (AL_GILD): the works officers spend the vault's bars, one level at a time */
async function alGild(db, who, d) {
  const G = typeof d.g === 'string' && Object.prototype.hasOwnProperty.call(AL_GILD, d.g) ? AL_GILD[d.g] : null;
  if (!G) throw new HttpsError('invalid-argument', 'Choose what to gild.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'works');
    const at = Math.max(0, Math.floor(Number(A.gd[d.g]) || 0));
    if (at >= G.max) refuse('al_gilded', 'That is gilded already.');
    const cost = G.cost[at], have = Math.max(0, Math.floor(Number(A.au) || 0));
    if (have < cost) refuse('al_vault', `The vault is short of ${cost - have} gold ${cost - have === 1 ? 'bar' : 'bars'}.`);
    A.au = have - cost; A.gd[d.g] = at + 1;
    logged(A, { k: 'gild', a: who.uid, x: d.g + ':' + (at + 1) });
    tx.update(ref, { au: A.au, gd: A.gd, log: A.log });
    return { ok: true, level: at + 1, vault: A.au };
  });
}
async function alBuild(db, who, d) {
  const P = AL_PROJECTS[d.p];
  if (!P) throw new HttpsError('invalid-argument', 'Choose a project.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'works');
    const at = Number(A.pj[d.p]) || 0;
    if (AL_TY_PJ[d.p] && AL_TY_PJ[d.p] !== seatTy(A.ty)) refuse('al_pj_type', `That project belongs to a ${TY_WORD[AL_TY_PJ[d.p]]}.`);
    if (at >= P.max) refuse('al_built', 'That project is complete.');
    if (alLevel(A.xp) < P.lv[at]) refuse('al_level', `That needs an alliance of level ${P.lv[at]}.`);
    const cost = P.cost[at], short = AL_RES.filter(k => (Number(A.tr[k]) || 0) + 1e-9 < (cost[k] || 0));
    if (short.length) refuse('al_treasury', 'The treasury is short of ' + short.map(k => Math.ceil((cost[k] || 0) - (Number(A.tr[k]) || 0)) + ' ' + k).join(', ') + '.');
    for (const k of AL_RES) if (cost[k]) A.tr[k] = Math.round(((Number(A.tr[k]) || 0) - cost[k]) * 100) / 100;
    A.pj[d.p] = at + 1;
    logged(A, { k: 'build', a: who.uid, x: d.p + ':' + (at + 1) });
    tx.update(ref, { tr: A.tr, pj: A.pj, log: A.log });
    return { ok: true, level: at + 1 };
  });
}

/* ── the members' channel ── */
async function alPost(db, who, d) {
  /* words, a GIF from the GIF search (functions/gifs.js), or both; or a date shared from the Almanac (almCardIn) */
  const x = body(d.x, AL_POST), gf = d.gf != null ? gifIn(d.gf) : null, cd = d.cd != null ? almCardIn(d.cd, Date.now()) : null;
  if (d.cd != null && !cd) throw new HttpsError('invalid-argument', 'That card cannot be shown.');
  if (!x && !gf && !cd) throw new HttpsError('invalid-argument', 'Write something first.');
  let tell = [], channel = '';
  const result = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const { aid, A } = await load(tx, db, d);need(A, who.uid, 'm');
    channel = aid;
    if (gf) await gifShown(tx, db, who.uid, gf);
    const asked = [...new Set(Array.isArray(d.mn) ? d.mn.filter(u => isUid(u) && u !== who.uid && A.mem[u]) : [])].slice(0, 5);
    const got = asked.length ? await tx.getAll(...asked.flatMap(u => [db.doc('nations/' + u), db.doc('lblock/' + u + '~' + who.uid)])) : [];
    const mn = {};
    asked.forEach((u, i) => { const n = got[2*i], nm = n.exists ? line(n.get('name'), 80) : ''; if (nm && !got[2*i+1].exists) { const low = x.toLowerCase(), at = '@' + nm.toLowerCase(); let j = low.indexOf(at); while (j >= 0) { const next = low.charAt(j + at.length); if (!next || !/[\p{L}\p{N}]/u.test(next)) { mn[u] = nm; break; } j = low.indexOf(at, j + 1); } } });
    const pace = db.doc('alPace/' + who.uid), ps = await tx.get(pace), now = Date.now();
    const p = (ps.exists && Array.isArray(ps.get('p')) ? ps.get('p') : []).filter(t => typeof t === 'number' && t <= now && now - t < 3600000);
    const wait = Math.max(p.length ? Math.max(...p) + AL_GAP - now : 0, p.length >= AL_HOUR ? Math.min(...p.slice(-AL_HOUR)) + 3600000 - now : 0);
    if (wait > 0) throw new HttpsError('failed-precondition', `Slow down a little. You can write again in ${Math.ceil(wait / 1000)} seconds.`, { code: 'al_paced', wait });
    const ref = db.collection('alliances/' + aid + '/chat').doc();
    tx.set(pace, { p: p.concat(now).slice(-AL_HOUR) });
    const me = nameOf(e.saved);
    tx.create(ref, { a: who.uid, nm: me, x, t: now, ...(Object.keys(mn).length ? { mn } : {}), ...(gf ? { gf } : {}), ...(cd ? { cd } : {}) });
    for (const u of Object.keys(mn)) tx.create(db.collection('mentions/' + u + '/m').doc(), { k: 'allianceChat', by: who.uid, nm: me, aid, rc: ref.id, x: line(x, 160) || 'A GIF', t: now });
    tell = Object.keys(mn).map(u => ({ u, me }));
    return { ok: true, id: ref.id };
  });
  await Promise.all(tell.map(t => pushChatMention(db, t.u, who.uid, t.me, false, 'alliance/' + channel).catch(() => 0)));
  return result;
}
const AL_REACT = ['hear', 'ha', 'bravo', 'shame', 'fire', 'love', 'wow', 'hmm'];
async function alReact(db, who, d) {
  const id = typeof d.id === 'string' && /^[A-Za-z0-9]{20}$/.test(d.id) ? d.id : '';
  if (!id || !AL_REACT.includes(d.k)) throw new HttpsError('invalid-argument', 'Choose a line and a reaction.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const ref = db.doc('alliances/' + aid + '/chat/' + id), s = await tx.get(ref);
    if (!s.exists) refuse('al_gone', 'That line is no longer in the channel.');
    const rv = s.get('rv') && typeof s.get('rv') === 'object' ? s.get('rv') : {}, had = rv[who.uid] || '', pick = had === d.k ? '' : d.k;
    if (pick && !had && Object.keys(rv).length >= 300) refuse('al_full', 'This line has all the reactions it can hold.');
    tx.update(ref, new FieldPath('rv', who.uid), pick || FieldValue.delete());
    const own = db.doc('alReactions/' + who.uid + '/items/' + id);
    if (pick) tx.set(own, { aid }); else tx.delete(own);
    return { ok: true, k: pick };
  });
}
/* The per-player index lets account deletion remove reactions even after leaving an alliance. */
export async function alForgetReactions(db, uid) {
  const rows = await db.collection('alReactions/' + uid + '/items').get();
  if (rows.empty) return;
  /* a line of an alliance's channel (aid), or of a diplomatic channel two alliances share (rid, functions/diplomacy.js) */
  const lines = await Promise.all(rows.docs.map(row => { const aid = row.get('aid'), rid = row.get('rid'); return isAid(aid) ? db.doc('alliances/' + aid + '/chat/' + row.id).get() : typeof rid === 'string' && /^[A-Za-z0-9]{20}$/.test(rid) ? db.doc('faRel/' + rid + '/chat/' + row.id).get() : null; }));
  const w = db.bulkWriter(), writes = [];
  rows.docs.forEach((row, i) => { if (lines[i] && lines[i].exists) writes.push(w.update(lines[i].ref, new FieldPath('rv', uid), FieldValue.delete())); writes.push(w.delete(row.ref)); });
  await Promise.all([Promise.all(writes), w.close()]);
}
async function alPostDel(db, who, d) {
  const pid = typeof d.pid === 'string' && /^[A-Za-z0-9]{20}$/.test(d.pid) ? d.pid : '';
  if (!pid) throw new HttpsError('invalid-argument', 'Choose a message.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref: aref, A } = await load(tx, db, d);
    const ref = db.doc('alliances/' + aid + '/chat/' + pid), s = await tx.get(ref);
    if (!s.exists) return { ok: true };
    if (s.get('a') !== who.uid) mayDo(A, who.uid, 'mod');
    tx.delete(ref);
    if (Array.isArray(A.pin) && A.pin.includes(pid)) tx.update(aref, { pin: A.pin.filter(x => x !== pid) });
    return { ok: true };
  });
}

/* ── the daily tally: renown for what the members did together, and the alliance kept tidy ──
   Asked by any member's game once the last tally is 20 hours old. It reads every member's saved record: renown for each
   member who played, each trade deal between members, each gift between members, each battle fought in an ally's war
   and each call to arms answered since the last tally (at most two days back). Members whose nations are gone leave,
   computer nations whose values have drifted from the leader's leave, and a leader away for 7 days hands over to the
   longest-serving officer or member who has played in that time. A Hall of Chronicles adds a tenth a level. */
async function alTally(db, who, d) {
  const { dueAdd } = await import('./ca-resolver.js');
  const r = await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d);need(A, who.uid, 'm');
    const now = Date.now();
    if (now - (A.tt || 0) < TALLY_EVERY) return { ok: true, skipped: true };
    /* whoever waits for peace to join or leave it (#850): is anyone at war, where that counts */
    const apart = (A.wtl && A.wtl.length) || (A.tv && typeof A.tv === 'object' && isPact(A.ty) !== isPact(A.tv.ty)) ? await pactHere(db, A.reg) : false, caSw = apart ? await caParts(db) : null;
    const atWar = apart && A.tv ? (await pactAtWar(tx, db, { A, now })).length > 0 : false;
    const ids = Object.keys(A.mem), snaps = ids.length ? await tx.getAll(...ids.map(id => db.doc('nations/' + id))) : [];
    const recs = new Map(), at = new Map();
    /* a nation founded again since it joined (the same account, a new nation) is not the member that joined */
    snaps.forEach((s, i) => { const g = A.mem[ids[i]].g; if (s.exists && !(g && s.createTime.toMillis() !== g)) { recs.set(ids[i], nationJSON(s)); at.set(ids[i], Number(s.get('updatedAt')) || 0); } });
    /* the admins' holds on members' fade clocks (dormant decay: a member unplayed for FADE.neglect days leaves) */
    const holds = ids.length ? await tx.getAll(...ids.map(id => db.doc('fadeHold/' + id))) : [];
    /* the members of its rivals (named by it, or naming it): battles against them earn renown */
    const rv = Object.keys(A.rel).filter(id => isAid(id) && A.rel[id] && A.rel[id].k === 'rival' && (A.rel[id].me || A.rel[id].them)).slice(0, 8);
    const foes = new Set();
    if (rv.length) (await tx.getAll(...rv.map(id => db.doc('alliances/' + id)))).forEach(s => { if (s.exists) Object.keys(s.get('mem') || {}).forEach(id => foes.add(id)); });
    /* every member's seats, read before any write: members who are gone, computer nations that walk out and members
       still holding the same type elsewhere a week after the type changed give theirs up here */
    const list = await seatsMany(tx, db, everyone(A)), byId = new Map(list.map(S => [S.id, S]));
    /* a vote on the type that closed: what it would end in diplomacy, read before any write (functions/diplomacy.js) */
    const V0 = A.tv && typeof A.tv === 'object' ? A.tv : null;
    const fp = V0 && AL_TYPES.includes(V0.ty) && now >= (Number(V0.end) || 0) ? await faTypeRead(tx, db, aid, ref, A) : null;
    const out = id => { const S = byId.get(id); if (S) { unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now); byId.delete(id); } };
    const w0 = Math.max(A.tt || A.t || 0, now - TALLY_WINDOW), inWin = t => Number.isFinite(t) && t > w0 && t <= now;
    const mem = new Set(recs.keys()), all = new Set([...mem, ...Object.keys(A.npc)]);
    /* each type counts its own kind of shared activity this many times over (AL_XP_TY) */
    const M = AL_XP_TY[seatTy(A.ty)] || {}, m = k => M[k] || 1;
    let xp = 0;
    const parts = { active: 0, deals: 0, gifts: 0, battles: 0, calls: 0 };
    for (const [id, n] of recs) {
      if (inWin(at.get(id)) || now - at.get(id) < DAY) { xp += AL_XP.active * m('active'); parts.active++; }
      for (const x of Array.isArray(n.deals) ? n.deals : []) {
        if (!x || x.a || !mem.has(x.w)) continue;
        const pd = recs.get(x.w);
        if (pd && (pd.deals || []).some(y => y && y.id === x.id && y.a && y.w === id)) { xp += AL_XP.deal * m('deal'); parts.deals++; }
      }
      const g = (Array.isArray(n.gft) ? n.gft : []).filter(x => x && all.has(x.to) && x.to !== id && inWin(x.t)).length;
      const b = (Array.isArray(n.conq) ? n.conq : []).filter(x => x && all.has(x.w) && inWin(x.t)).length;
      const c = (Array.isArray(n.cta) ? n.cta : []).filter(x => x && all.has(x.w) && inWin(x.t)).length;
      xp += Math.min(g, AL_XP.giftCap) * AL_XP.gift * m('gift') + Math.min(b, AL_XP.battleCap) * AL_XP.battle * m('battle') + Math.min(c, AL_XP.callCap) * AL_XP.call * m('call');
      parts.gifts += g; parts.battles += b; parts.calls += c;
      const rb = foes.size ? (Array.isArray(n.conq) ? n.conq : []).filter(x => x && foes.has(x.d) && inWin(x.t)).length : 0;
      if (rb) { xp += Math.min(rb, AL_XP.rivalCap) * AL_XP.rival; parts.rival = (parts.rival || 0) + rb; }
    }
    for (const id of ids) if (!recs.has(id)) { delete A.mem[id]; out(id); logged(A, { k: 'leave', a: id, x: 'gone' }); }
    ids.forEach((id, i) => {
      if (!recs.has(id) || id === who.uid || !A.mem[id]) return;
      const s = snaps[i], ts = s.get('ts'), last = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : at.get(id) || 0;
      const F = fadeClock(recs.get(id), last, fadeHoldOf(holds[i]), now);
      if (F && !F.held && F.d >= FADE.neglect) { delete A.mem[id]; out(id); logged(A, { k: 'leave', a: id, x: 'quiet' }); }
    });
    /* a clash: settled once the member holds this alliance's seat (it left the other one), or ended by the member
       leaving this one when the week is up */
    A.cl = A.cl && typeof A.cl === 'object' ? A.cl : {};
    for (const [id, until] of Object.entries(A.cl)) {
      const S = byId.get(id);
      if (!A.mem[id] || !S) { delete A.cl[id]; continue; }
      if (S.s[seatTy(A.ty)] === aid) { delete A.cl[id]; continue; }
      if (now >= (Number(until) || 0)) { delete A.mem[id]; delete A.cl[id]; out(id); logged(A, { k: 'clashleft', a: id, b: (snaps[ids.indexOf(id)] && nameOf(snaps[ids.indexOf(id)])) || '' }); }
    }
    if (!Object.keys(A.mem).length) { dissolve(tx, db, ref, A, [...byId.values()]); return { ok: true, dissolved: true }; }
    if (!A.mem[A.ld] || now - (at.get(A.ld) || 0) > AWAY) {
      const next = successor(A, id => now - (at.get(id) || 0) <= AWAY);
      if (next) { delete A.mem[next].r; logged(A, { k: 'leader', a: next, x: A.mem[A.ld] ? 'away' : 'gone' }); A.ld = next; }
      else if (!A.mem[A.ld]) { A.ld = successor(A); if (A.ld) delete A.mem[A.ld].r; }
    }
    const L = recs.get(A.ld);
    if (L) for (const id of Object.keys(A.npc)) if (npcAffinity(id, L) < AL_ALLY_MIN - 10) { delete A.npc[id]; out(id); logged(A, { k: 'npcleft', a: id, b: NPC.get(id)?.name || id }); }
    /* a vote on the type that has run its two days */
    const V = A.tv && typeof A.tv === 'object' ? A.tv : null;
    let voted = '';
    if (V && AL_TYPES.includes(V.ty) && now >= (Number(V.end) || 0)) {
      voted = voteOutcome(A, V, now);
      /* to or from a defence pact with a member at war: at peace (#850) */
      if (voted === 'pass' && atWar && isPact(A.ty) !== isPact(V.ty)) voted = '';
      else if (voted === 'pass') { applyType(tx, db, aid, A, V.ty, [...byId.values()], V.by || '', now); faTypeApply(tx, db, fp, A, A.ty, now); }
      else { A.tv = null; logged(A, { k: 'votefail', x: V.ty }); }
    }
    /* entries from before: written again in the new shape */
    for (const S of byId.values()) if (S.old) putSeats(tx, S, A.reg, now);
    /* alliance roles: members away AL_RESERVE stand in the reserve (the leader never does), until they play again; bars
       run out; requests for supplies from nations gone, or declined three days ago, are cleared */
    const rs = { ...reserveOf(A) };
    for (const id of Object.keys(rs)) if (!A.mem[id] || id === A.ld) delete rs[id];
    for (const id of Object.keys(A.mem)) if (id !== A.ld && at.has(id)) { if (now - at.get(id) > AL_RESERVE) rs[id] = rs[id] || now; else delete rs[id]; }
    const bar = { ...barOf(A) }; for (const [id, u] of Object.entries(bar)) if (!(Number(u) > now)) delete bar[id];
    const sr = { ...srOf(A) }; for (const [id, q] of Object.entries(sr)) if (!A.mem[id] || (q && q.no && now - q.no > 3 * DAY)) delete sr[id];
    A.rs = rs; A.bar = bar; A.sr = sr;
    /* the Hall of Chronicles: a tenth more a level, rounded */
    const chron = Math.round(xp * AL_XP.chron * clamp(Number(A.pj.chronicle) || 0, 0, AL_PROJECTS.chronicle.max));
    if (chron > 0) { xp += chron; parts.chron = chron; }
    A.xp = (A.xp || 0) + xp; A.tt = now;
    if (xp) logged(A, { k: 'tally', x: String(xp), b: JSON.stringify(parts) });
    /* each of them is looked at once a day, should the end of its war have been missed; where the wars are not kept any more, nobody
       waits. One that has left meanwhile does not wait to leave */
    const waits = waitList(A);
    for (const x of waits) { if (!apart || (x.k === 'out' && !A.mem[x.id])) waitPut(A, x.id); else dueAdd(tx, db, { reg: A.reg, parts: caSw, k: PACT_KIND, at: now, u: x.id, now }); }
    tx.update(ref, { ...(waits.length ? waitDoc(A) : {}), mem: A.mem, npc: A.npc, ld: A.ld, xp: A.xp, tt: A.tt, log: A.log, cl: A.cl, rs: A.rs, bar: A.bar, sr: A.sr, ...(voted ? { tv: null, ty: A.ty, tyAt: A.tyAt || 0 } : {}), ...(fp ? { dp: A.dp || {} } : {}) });
    return { ok: true, xp, parts, ...(voted ? { voted } : {}) };
  });
  if (r.dissolved) await faGone(db, d.aid, 'disband');
  return r;
}

/* ── relations between alliances ──
   A pact: one leader offers it (rel[to] {k:'pact', st:'offered'} here, rel[aid] {st:'asked'} there) and the other's
   leader accepts. While it is in force no member of either may attack a member of the other (the game refuses the
   declaration, and the referee the battle). It ends with notice, or at once at a cost in renown. A rivalry: one leader
   names another alliance (me here, them there); battles against a rival's members earn renown in the daily tally,
   whichever side named the other. A pact and a rivalry between the same two cannot stand together. */
const relOf = (A, id, now) => { const r = A.rel[id]; if (!r || typeof r !== 'object') return null; if (r.k === 'pact' && r.st === 'ending' && now >= (Number(r.end) || 0)) return null; return r; };
async function loadPair(tx, db, d, uid) {
  const L = await load(tx, db, d); await leadOrSecond(tx, db, L.A, uid, Date.now());
  const to = isAid(d.to) ? d.to : '';
  if (!to || to === L.aid) throw new HttpsError('invalid-argument', 'Choose another alliance.');
  const oref = db.doc('alliances/' + to), os = await tx.get(oref);
  if (!os.exists) refuse('al_missing', 'That alliance no longer exists.');
  const B = os.data(); if (!B.rel || typeof B.rel !== 'object') B.rel = {};
  if (B.reg !== L.A.reg) refuse('al_region', 'That alliance is in another region.');
  return { ...L, to, oref, B };
}
/* pacts in force or offered by it, and rivals it named */
const pactsOf = (A, now) => Object.keys(A.rel).filter(id => { const r = relOf(A, id, now); return r && r.k === 'pact' && r.st !== 'asked'; }).length;
const rivalsOf = A => Object.values(A.rel).filter(r => r && r.k === 'rival' && r.me).length;
function relWrite(tx, P) {
  tx.update(P.ref, { rel: P.A.rel, log: P.A.log, xp: P.A.xp || 0 });
  tx.update(P.oref, { rel: P.B.rel, log: Array.isArray(P.B.log) ? P.B.log : [] });
}
function signPact(P, r, uid, now) {
  const { A, B, aid, to } = P, s = { k: 'pact', st: 'active', t: Number(r.t) || now, at: now, by: r.by || '' };
  A.rel[to] = { ...s }; B.rel[aid] = { ...s };
  logged(A, { k: 'pact', a: uid, b: B.name, x: to }); logged(B, { k: 'pact', a: uid, b: A.name, x: aid });
}
async function alPact(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const P = await loadPair(tx, db, d, who.uid), { A, B, aid, to } = P, now = Date.now();
    const r = relOf(A, to, now), q = relOf(B, aid, now);
    if ((r && r.k === 'rival') || (q && q.k === 'rival')) refuse('al_rival', 'The two alliances are rivals. The rivalry must be withdrawn before a pact.');
    if (alRelLive(r, now)) refuse('al_pact_exists', 'The two alliances already have a pact.');
    if (r && r.k === 'pact' && r.st === 'offered') return { ok: true, signed: false };
    if (pactsOf(A, now) >= AL_REL_MAX.pact) refuse('al_pacts', `An alliance holds at most ${AL_REL_MAX.pact} pacts, in force or offered.`);
    /* they had offered one: proposing it is accepting theirs */
    if (r && r.k === 'pact' && r.st === 'asked') { signPact(P, r, who.uid, now); relWrite(tx, P); return { ok: true, signed: true }; }
    if (pactsOf(B, now) >= AL_REL_MAX.pact) refuse('al_pacts_them', `${line(B.name, AL_NAME)} already holds ${AL_REL_MAX.pact} pacts.`);
    A.rel[to] = { k: 'pact', st: 'offered', t: now, by: who.uid }; B.rel[aid] = { k: 'pact', st: 'asked', t: now, by: who.uid };
    logged(A, { k: 'pactoffer', a: who.uid, b: B.name, x: to }); logged(B, { k: 'pactask', a: who.uid, b: A.name, x: aid });
    relWrite(tx, P);
    return { ok: true, signed: false };
  });
}
/* the answer to an offer (yes signs it, no declines it), or the offer taken back (no, from the side that made it) */
async function alPactAnswer(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const P = await loadPair(tx, db, d, who.uid), { A, B, aid, to } = P, now = Date.now(), r = relOf(A, to, now);
    if (!r || r.k !== 'pact' || (r.st !== 'asked' && r.st !== 'offered')) refuse('al_no_offer', 'That offer is no longer there.');
    if (d.yes) {
      if (r.st !== 'asked') refuse('al_no_offer', 'Only the other alliance can accept your offer.');
      if (pactsOf(A, now) >= AL_REL_MAX.pact) refuse('al_pacts', `An alliance holds at most ${AL_REL_MAX.pact} pacts, in force or offered.`);
      signPact(P, r, who.uid, now); relWrite(tx, P);
      return { ok: true, signed: true };
    }
    delete A.rel[to]; if (B.rel[aid] && B.rel[aid].k === 'pact') delete B.rel[aid];
    relWrite(tx, P);
    return { ok: true };
  });
}
/* a pact ended with notice (in force until it runs out), or broken at once, which costs the breaker renown */
async function alPactEnd(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const P = await loadPair(tx, db, d, who.uid), { A, B, aid, to } = P, now = Date.now(), r = relOf(A, to, now);
    if (!alRelLive(r, now)) refuse('al_no_pact', 'The two alliances have no pact in force.');
    if (d.now) {
      delete A.rel[to]; if (B.rel[aid] && B.rel[aid].k === 'pact') delete B.rel[aid];
      A.xp = Math.max(0, (A.xp || 0) - AL_XP.pactBreak);
      logged(A, { k: 'pactbrk', a: who.uid, b: B.name, x: to }); logged(B, { k: 'pactbrk', a: who.uid, b: A.name, x: aid });
      relWrite(tx, P);
      return { ok: true, broken: true, xp: AL_XP.pactBreak };
    }
    if (r.st === 'ending') return { ok: true, end: r.end };
    const end = now + AL_REL_NOTICE;
    A.rel[to] = { ...r, st: 'ending', end }; B.rel[aid] = { ...(B.rel[aid] && B.rel[aid].k === 'pact' ? B.rel[aid] : r), st: 'ending', end };
    logged(A, { k: 'pactend', a: who.uid, b: B.name, x: to }); logged(B, { k: 'pactend', a: who.uid, b: A.name, x: aid });
    relWrite(tx, P);
    return { ok: true, end };
  });
}
/* naming another alliance a rival (on), or withdrawing it */
async function alRival(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const P = await loadPair(tx, db, d, who.uid), { A, B, aid, to } = P, now = Date.now(), r = relOf(A, to, now), q = relOf(B, aid, now);
    if (d.on) {
      if ((r && r.k === 'pact') || (q && q.k === 'pact')) refuse('al_pact', 'The two alliances have a pact, or one is offered. It must end before they can be rivals.');
      if (r && r.k === 'rival' && r.me) return { ok: true };
      if (rivalsOf(A) >= AL_REL_MAX.rival) refuse('al_rivals', `An alliance names at most ${AL_REL_MAX.rival} rivals.`);
      A.rel[to] = { k: 'rival', me: true, them: !!(r && r.k === 'rival' && r.them), t: now };
      B.rel[aid] = { k: 'rival', me: !!(q && q.k === 'rival' && q.me), them: true, t: now };
      logged(A, { k: 'rival', a: who.uid, b: B.name, x: to }); logged(B, { k: 'rivaled', a: who.uid, b: A.name, x: aid });
    } else {
      if (!r || r.k !== 'rival' || !r.me) return { ok: true };
      if (r.them) A.rel[to] = { ...r, me: false }; else delete A.rel[to];
      if (q && q.k === 'rival') { if (q.me) B.rel[aid] = { ...q, them: false }; else delete B.rel[aid]; }
      logged(A, { k: 'rivalx', a: who.uid, b: B.name, x: to });
    }
    relWrite(tx, P);
    return { ok: true };
  });
}

/* ── an alliance from before: kept in its founder's record (alli {name, t, inv}) with each member's allyOf naming the
   founder, moved here under the founder's id by the founder or any of its members ── */
async function alMigrate(db, who, d) {
  const f = isUid(d.f) ? d.f : '';
  if (!f) throw new HttpsError('invalid-argument', 'Choose an alliance.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const ref = db.doc('alliances/' + f), [have, fs] = await Promise.all([tx.get(ref), tx.get(db.doc('nations/' + f))]);
    if (have.exists) return { ok: true, aid: f };
    const F = nationJSON(fs), al = F.alli;
    if (!fs.exists || !al || typeof al !== 'object' || !line(al.name, AL_NAME)) refuse('al_missing', 'This alliance no longer exists.');
    const reg = F.reg || fs.get('reg') || '', inv = (Array.isArray(al.inv) ? al.inv : []).filter(e => e && typeof e.id === 'string' && Number.isFinite(e.t)).slice(-30);
    const players = inv.filter(e => isUid(e.id) && e.id !== f), npcs = inv.filter(e => NPC.has(e.id));
    const [ps, pix, nix, fix] = await Promise.all([
      players.length ? tx.getAll(...players.map(e => db.doc('nations/' + e.id))) : [],
      players.length ? tx.getAll(...players.map(e => ix(db, e.id))) : [],
      npcs.length ? tx.getAll(...npcs.map(e => ix(db, e.id))) : [],
      tx.get(ix(db, f))]);
    const now = Date.now(), A = { v: 1, reg, name: line(al.name, AL_NAME), mo: '', em: DEF_EM, col: '#3A8FD1', ty: 'def', acc: 'apply', t: Number(al.t) || now, fd: f, ld: f,
      mem: { [f]: { t: Number(al.t) || now, g: fs.createTime ? fs.createTime.toMillis() : 0 } }, npc: {}, iv: {}, rq: {}, xp: 0, tt: now, tr: {}, dn: {}, pj: {}, log: [] };
    if (fix.exists && fix.get('a') !== f) refuse('al_member', 'The founder belongs to another alliance now.');
    players.forEach((e, i) => {
      const s = ps[i], n = nationJSON(s);
      if (!s.exists || (s.get('reg') || '') !== reg || pix[i].exists) return;
      if (n.allyOf === f && e.t > (Number(n.alLeft) || 0)) A.mem[e.id] = { t: e.t, g: s.createTime.toMillis() };
      else if (!(Number(n.alLeft) > e.t)) A.iv[e.id] = e.t;
    });
    npcs.forEach((e, i) => { if (!nix[i].exists && NPC.get(e.id).reg === reg && !BLOC.has(e.id) && npcAffinity(e.id, F) >= AL_ALLY_MIN - 10 && !warWithNpc(F, e.id)) A.npc[e.id] = e.t; });
    /* a head start in renown for the time it has stood: 5 a day, at most 500 */
    A.xp = Math.min(500, Math.floor(Math.max(0, now - A.t) / DAY) * 5);
    logged(A, { k: 'found', a: f, b: nameOf(fs), x: A.name });
    tx.create(ref, A);
    for (const id of Object.keys(A.mem)) tx.set(ix(db, id), { a: f, reg, t: now });
    for (const id of Object.keys(A.npc)) tx.set(ix(db, id), { a: f, reg, t: now, npc: true });
    return { ok: true, aid: f };
  });
}

/* a nation that is deleted (its account, or by an admin) leaves its alliance; called outside any other transaction */
export async function alDrop(db, uid) {
  try {
    const s = await db.doc('allyOf/' + uid).get();
    if (!s.exists) return;
    const raw = s.data() || {};
    const aids = raw.v === 2 ? [...AL_TYPES.map(t => raw.s && raw.s[t]), ...AL_TYPES.flatMap(t => raw.w && Array.isArray(raw.w[t]) ? raw.w[t] : [])] : [raw.a];
    for (const aid of [...new Set(aids.filter(isAid))]) {
      let gone = '';
      await db.runTransaction(async tx => {
        const ref = db.doc('alliances/' + aid), a = await tx.get(ref), S = await seats(tx, db, uid), now = Date.now();
        const A = a.exists ? a.data() : null;
        if (!A || !A.mem || !A.mem[uid]) { unseat(tx, db, S, aid); putSeats(tx, S, '', now); return; }
        A.npc = A.npc || {};
        delete A.mem[uid]; if (A.cl && typeof A.cl === 'object') delete A.cl[uid];
        if (!Object.keys(A.mem).length) {
          const list = await seatsMany(tx, db, everyone(A), S.docs);
          unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now);
          dissolve(tx, db, ref, A, list); gone = aid; return;
        }
        unseat(tx, db, S, aid); putSeats(tx, S, A.reg, now);
        logged(A, { k: 'leave', a: uid, x: 'gone' });
        const off = waitPut(A, uid);
        if (A.ld === uid) { A.ld = successor(A); if (A.mem[A.ld]) delete A.mem[A.ld].r; }
        tx.update(ref, { mem: A.mem, ld: A.ld, log: A.log, ...(off ? waitDoc(A) : {}), ...(A.cl && typeof A.cl === 'object' ? { cl: A.cl } : {}) });
      });
      if (gone) { await dropPosts(db, gone); await faGone(db, gone, 'disband'); }
    }
    await db.doc('allyOf/' + uid).delete();
  } catch (e) { console.warn('alDrop', uid, e && e.message); }
}

/* ── alliance roles (4 December 2026): grants from the treasury, members' requests for supplies, pinned orders, a
   defence pact's war planner, the member of the week, a cultural union's festival host, the reserve and mergers ── */
const scId = () => { const a = 'abcdefghijklmnopqrstuvwxyz0123456789', b = randomBytes(12); let s = ''; for (const x of b) s += a[x % 36]; return s; };
const ymOf = t => new Date(t).toISOString().slice(0, 7);
/* a cultural union's festival this month (as the game's alFest): the first AL_FEST_DAYS days, hosted by each player
   member in turn in the order they joined, unless the Master of Revels chose this month's host (fh) */
const AL_FEST_DAYS = 7;
function festHost(A, now) {
  const d = new Date(now), y = d.getUTCFullYear(), m = d.getUTCMonth(), start = Date.UTC(y, m, 1), ym = ymOf(now), cl = A.cl && typeof A.cl === 'object' ? A.cl : {};
  const L = Object.entries(A.mem).filter(([id]) => !cl[id]).sort((a, b) => (Number(a[1].t) || 0) - (Number(b[1].t) || 0) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([id]) => id);
  let host = L.length ? L[(y * 12 + m) % L.length] : '';
  if (A.fh && typeof A.fh === 'object' && A.fh.m === ym && A.mem[A.fh.id] && !cl[A.fh.id]) host = A.fh.id;
  return { on: now >= start && now < start + AL_FEST_DAYS * DAY, host, ym };
}
/* a war between a member (record T) and nation w: a computer nation's in the member's own record, a player's in
   either record, declared later than both sides' peace and any surrender (as the game's pairWar) */
function atWarWith(T, to, w, E) {
  if (NPC.has(w)) return warWithNpc(T, w);
  if (!E) return false;
  const dA = Number(T.wars?.[w]?.t) || 0, dB = Number(E.wars?.[to]?.t) || 0, decl = Math.max(dA, dB);
  if (!decl) return false;
  const pA = Number(T.peace?.[w]) || 0, pB = Number(E.peace?.[to]) || 0, sv = Math.max(Number(T.surr?.[w]) || 0, Number(E.surr?.[to]) || 0);
  return !(pA > decl && pB > decl) && !(sv > decl);
}
const shortText = (A, need) => AL_RES.filter(k => (Number(A.tr[k]) || 0) + 1e-9 < (need[k] || 0)).map(k => Math.ceil((need[k] || 0) - (Number(A.tr[k]) || 0)) + ' ' + k).join(', ');
/* a grant: materials from the treasury to a member, sent as a sealed Alliance Supply Cache (supply/{aid}_{id}, which
   functions/supply.js opens like any other). Given by the leader, the Second or the Purse; never to oneself; to a
   member of AL_GRANT.age who played within AL_GRANT.played; AL_GRANT.day a UTC day; within the day's budget and above
   the treasury's floor (both the leader's to set, and the leader's to pass). Each type has its own kind (k): a defence
   pact's War Chest (w, the nation it is at war with) and a cultural union's Host's Purse hold twice as much; a trade
   bloc's loan is owed back with AL_GRANT.loan more from the member's next pledges; a research accord's scholarship
   costs the treasury AL_GRANT.scholar of what it gives. */
async function alGrant(db, who, d) {
  const k = Object.prototype.hasOwnProperty.call(AL_GRANT_KINDS, d.k) ? d.k : 'g', to = isUid(d.to) ? d.to : '';
  const mult = k === 'w' || k === 'h' ? 2 : 1, max = AL_GRANT.max * mult, r = scContents(d.r, max), m = body(d.m, SC_MSG);
  const w = k === 'w' && typeof d.w === 'string' && /^[\w-]{1,128}$/.test(d.w) ? d.w : '';
  if (!to) throw new HttpsError('invalid-argument', 'Choose a member to give to.');
  if (!r) throw new HttpsError('invalid-argument', `A grant holds 1 to ${max} materials, in whole numbers.`);
  if (k === 'w' && !w) throw new HttpsError('invalid-argument', 'Name the nation the member is at war with.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); const me = mayDo(A, who.uid, 'purse');
    const now = Date.now(), ty = seatTy(A.ty);
    if (AL_GRANT_KINDS[k] && AL_GRANT_KINDS[k] !== ty) refuse('al_grant_kind', `That kind of grant belongs to a ${TY_WORD[AL_GRANT_KINDS[k]]}.`);
    if (to === who.uid) refuse('al_grant_self', `Nobody gives supplies to themselves: the ${titleOf(A, 'ld')} or another holder of the purse can.`);
    if (A.pz && me !== 'ld') refuse('al_grant_frozen', `The ${titleOf(A, 'ld')} has frozen the purse.`);
    if (!A.mem[to]) refuse('al_no_member', 'That nation is not a member.');
    if (now - (Number(A.mem[to].t) || 0) < AL_GRANT.age) refuse('al_grant_recruit', `Recruits receive supplies once they have served ${Math.round(AL_GRANT.age / DAY)} days.`);
    if (A.cl && typeof A.cl === 'object' && A.cl[to]) refuse('al_grant_clash', 'That member has yet to choose between this alliance and another of its type.');
    const [ts, ws] = await tx.getAll(db.doc('nations/' + to), ...(w && !NPC.has(w) ? [db.doc('nations/' + w)] : []));
    if (!ts.exists || (ts.get('reg') || '') !== A.reg) refuse('al_no_member', 'That nation is no longer in the region.');
    const tn = nameOf(ts);
    if (now - (Number(ts.get('updatedAt')) || 0) > AL_GRANT.played) refuse('al_grant_away', `${tn} has not played this week. Supplies go to members who play.`);
    if (k === 'w' && !atWarWith(nationJSON(ts), to, w, ws && ws.exists ? nationJSON(ws) : null)) refuse('al_grant_war', `${tn} is not at war with that nation.`);
    const gl = Array.isArray(A.gl) ? A.gl.filter(g => g && typeof g === 'object') : [], today = scDay(now);
    if (gl.filter(g => g.to === to && scDay(Number(g.t) || 0) === today).length >= AL_GRANT.day * (k === 'w' ? 2 : 1)) refuse('al_grant_day', `${tn} has had its supplies for today. More after midnight UTC.`);
    const ln = A.ln && typeof A.ln === 'object' && !Array.isArray(A.ln) ? { ...A.ln } : {}, L = ln[to], owes = L ? Number(L.o) || 0 : 0;
    if (owes > 0 && now > (Number(L.due) || 0)) refuse('al_grant_owed', `${tn} still owes ${Math.ceil(owes)} on a loan that fell due, and receives nothing until it is paid.`);
    if (k === 'l' && owes > 0) refuse('al_grant_loan', `${tn} is still paying back a loan.`);
    if (k === 's' && gl.some(g => g.to === to && g.k === 's' && now - (Number(g.t) || 0) < AL_GRANT.scholarGap)) refuse('al_grant_scholar', 'A member receives one scholarship a week.');
    let F = null;
    if (k === 'h') {
      F = festHost(A, now);
      if (!F.on || F.host !== to) refuse('al_grant_host', 'The Host’s Purse goes to the festival’s host, during its week.');
      if (A.hp === F.ym) refuse('al_grant_host_given', 'This festival’s Host’s Purse has been given.');
    }
    /* what the treasury pays (a scholarship less), within its stock, the floor and the day's budget */
    const cost = {};
    for (const [x, q] of Object.entries(r)) cost[x] = k === 's' ? Math.ceil(q * AL_GRANT.scholar) : q;
    const short = shortText(A, cost);
    if (short) refuse('al_treasury', 'The treasury is short of ' + short + '.');
    const tf = A.tf && typeof A.tf === 'object' ? A.tf : {};
    const low = me === 'ld' ? [] : AL_RES.filter(x => cost[x] && (Number(A.tr[x]) || 0) - cost[x] < (Number(tf[x]) || 0) - 1e-9);
    if (low.length) refuse('al_grant_floor', `The ${titleOf(A, 'ld')} keeps ${low.map(x => (Number(tf[x]) || 0) + ' ' + x).join(', ')} in the treasury.`);
    const dk = new Date(now).toISOString().slice(0, 10), pct = Number.isInteger(A.pb) ? A.pb : AL_GRANT.budget;
    const gd = A.gd && typeof A.gd === 'object' && A.gd.d === dk ? { d: dk, cap: Number(A.gd.cap) || 0, used: Number(A.gd.used) || 0 }
      : { d: dk, cap: Math.floor(AL_RES.reduce((s, x) => s + (Number(A.tr[x]) || 0), 0) * pct / 100), used: 0 };
    const spend = scTotal(cost);
    if (me !== 'ld' && gd.used + spend > gd.cap) refuse('al_grant_budget', `Today’s budget is ${gd.cap} materials (${pct}% of the treasury), and ${gd.used} have gone. More after midnight UTC.`);
    gd.used += spend;
    for (const [x, q] of Object.entries(cost)) A.tr[x] = Math.round(((Number(A.tr[x]) || 0) - q) * 100) / 100;
    const id = scId(), q = scTotal(r), until = now + SC_KEEP;
    tx.create(db.doc('supply/' + aid + '_' + id), { f: aid, fn: line(A.name, AL_NAME), to, tn, reg: A.reg, r, q, m, t: now, d: today, x: until, exp: Timestamp.fromMillis(until), o: 0, al: { aid, by: who.uid, k } });
    A.gl = [{ t: now, by: who.uid, to, r, q, k, id, ...(w ? { w } : {}) }, ...gl].slice(0, AL_GRANT.keep);
    const gr = A.gr && typeof A.gr === 'object' && !Array.isArray(A.gr) ? { ...A.gr } : {}, R = { ...(gr[to] || {}) };
    for (const [x, v] of Object.entries(r)) R[x] = (Number(R[x]) || 0) + v;
    R.n = (Number(R.n) || 0) + 1; R.t = now; gr[to] = R;
    const up = { tr: A.tr, gl: A.gl, gr, gd };
    if (k === 'l') { ln[to] = { o: Math.ceil(q * (1 + AL_GRANT.loan)), q, due: now + AL_GRANT.loanDays * DAY, t: now }; up.ln = ln; }
    if (k === 'h') up.hp = F.ym;
    const sr = { ...srOf(A) }; if (sr[to]) { delete sr[to]; up.sr = sr; }
    logged(A, { k: 'grant', a: who.uid, b: tn, x: k + ':' + q }); up.log = A.log;
    tx.update(ref, up);
    return { ok: true, id: aid + '_' + id, q, k };
  });
}
/* a member asks the purse for supplies (one request at a time, a reason from AL_ASK_WHY), or takes its request back */
async function alAsk(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const now = Date.now(), sr = { ...srOf(A) };
    if (d.cancel) { if (sr[who.uid]) { delete sr[who.uid]; tx.update(ref, { sr }); } return { ok: true }; }
    const r = scContents(d.r, AL_GRANT.max * 2), why = AL_ASK_WHY.includes(d.why) ? d.why : '';
    if (!r) throw new HttpsError('invalid-argument', `Ask for 1 to ${AL_GRANT.max * 2} materials, in whole numbers.`);
    if (!why) throw new HttpsError('invalid-argument', 'Say what the supplies are for.');
    if (now - (Number(A.mem[who.uid].t) || 0) < AL_GRANT.age) refuse('al_grant_recruit', `Recruits ask for supplies once they have served ${Math.round(AL_GRANT.age / DAY)} days.`);
    sr[who.uid] = { r, why, t: now };
    tx.update(ref, { sr });
    return { ok: true };
  });
}
/* the purse declines a request (it stays, marked, for three days, so the member sees the answer) */
async function alAskNo(db, who, d) {
  const id = isUid(d.id) ? d.id : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'purse');
    const sr = { ...srOf(A) };
    if (!sr[id] || sr[id].no) return { ok: true };
    sr[id] = { ...sr[id], no: Date.now(), by: who.uid };
    tx.update(ref, { sr });
    return { ok: true };
  });
}
/* pinned orders: up to AL_PINS lines of the channel at its top, pinned by the leader, the Second or the type office */
async function alPin(db, who, d) {
  const pid = typeof d.pid === 'string' && /^[A-Za-z0-9]{20}$/.test(d.pid) ? d.pid : '';
  if (!pid) throw new HttpsError('invalid-argument', 'Choose a message.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); mayDo(A, who.uid, 'pin');
    const pin = (Array.isArray(A.pin) ? A.pin : []).filter(x => typeof x === 'string' && x !== pid);
    if (d.on) {
      const s = await tx.get(db.doc('alliances/' + aid + '/chat/' + pid));
      if (!s.exists) refuse('al_gone', 'That line is no longer in the channel.');
      if (pin.length >= AL_PINS) refuse('al_pins', `At most ${AL_PINS} orders are pinned. Unpin one first.`);
      pin.unshift(pid);
    }
    tx.update(ref, { pin });
    return { ok: true, pin };
  });
}
/* a defence pact's war planner (alliances/{aid}/priv/plan, which only members read): the leader, the Second or the
   Herald of War names a target and a march of 1 to AL_PLAN.hours hours within AL_PLAN.ahead; members pledge to march */
async function alPlan(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, A } = await load(tx, db, d);
    if (seatTy(A.ty) !== 'def') refuse('al_not_def', 'Only a defence pact plans wars together.');
    mayDo(A, who.uid, 'plan');
    const pref = db.doc('alliances/' + aid + '/priv/plan'), now = Date.now();
    if (d.clear) { tx.delete(pref); return { ok: true }; }
    const tg = typeof d.tg === 'string' && /^[\w-]{1,128}$/.test(d.tg) ? d.tg : '', at = Math.round(Number(d.at) || 0), h = Number(d.h);
    if (!tg || A.mem[tg] || A.npc[tg]) throw new HttpsError('invalid-argument', 'Choose a nation outside the pact.');
    if (!(at >= now - 3600000 && at <= now + AL_PLAN.ahead)) throw new HttpsError('invalid-argument', `The march starts within ${Math.round(AL_PLAN.ahead / DAY)} days.`);
    if (!Number.isInteger(h) || h < 1 || h > AL_PLAN.hours) throw new HttpsError('invalid-argument', `The march lasts 1 to ${AL_PLAN.hours} hours.`);
    const [cur, ts] = await Promise.all([tx.get(pref), NPC.has(tg) ? null : tx.get(db.doc('nations/' + tg))]);
    let tn = '';
    if (NPC.has(tg)) { if (NPC.get(tg).reg !== A.reg || await npcFell(tx, db, A.reg, tg)) refuse('al_region', 'That nation is not in this region.'); tn = NPC.get(tg).name || tg; }
    else { if (!ts.exists || (ts.get('reg') || '') !== A.reg) refuse('al_region', 'That nation is not in this region.'); tn = nameOf(ts); }
    const keep = cur.exists && cur.get('tg') === tg && cur.get('p') && typeof cur.get('p') === 'object' ? cur.get('p') : {};
    tx.set(pref, { tg, tn, at, end: at + h * 3600000, by: who.uid, t: now, nt: line(d.nt, AL_PLAN.note), p: keep });
    return { ok: true };
  });
}
async function alPlanJoin(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const pref = db.doc('alliances/' + aid + '/priv/plan'), s = await tx.get(pref), now = Date.now();
    if (!s.exists || now >= (Number(s.get('end')) || 0)) refuse('al_no_plan', 'There is no march to join.');
    tx.update(pref, new FieldPath('p', who.uid), d.on ? now : FieldValue.delete());
    return { ok: true };
  });
}
/* the alliance's events in the Almanac (round two; alliances/{aid}/priv/events {e, t}, which only members read): those
   who pin the channel's orders (the leader, the Second, the Herald) post, change and remove them; any member answers "I'll be there" (almanac-core.js almEvPut,
   almEvGo) */
async function alEvent(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const { aid, A } = await load(tx, db, d); mayDo(A, who.uid, 'pin');
    const ref = db.doc('alliances/' + aid + '/priv/events'), s = await tx.get(ref), now = Date.now();
    const r = almEvPut(s.exists ? s.get('e') : [], d, who.uid, nameOf(e.saved), now);
    if (r.err) refuse('al_event', r.err);
    tx.set(ref, { e: r.e, t: now });
    return { ok: true, i: r.i || '', e: r.e };
  });
}
async function alEventGo(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const ref = db.doc('alliances/' + aid + '/priv/events'), s = await tx.get(ref), now = Date.now();
    if (!s.exists) refuse('al_event', 'That event is over or gone.');
    const r = almEvGo(s.get('e'), d.i, who.uid, d.on === true, now);
    if (r.err) refuse('al_event', r.err);
    tx.set(ref, { e: r.e, t: now });
    return { ok: true, n: r.n, e: r.e };
  });
}
/* the member of the week: named by the leader (or the Second for one away), once a week (Monday to Sunday, UTC); the
   first naming of a week earns the alliance AL_MOTW_XP renown, a change within it moves the week to the new member */
const weekOf = t => Math.floor((t - 4 * DAY) / (7 * DAY));
async function alMotw(db, who, d) {
  const id = isUid(d.id) ? d.id : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); const now = Date.now();
    await leadOrSecond(tx, db, A, who.uid, now);
    if (!A.mem[id]) refuse('al_no_member', 'That nation is not a member.');
    if (id === who.uid) refuse('al_motw_self', 'Name another member.');
    const wk = weekOf(now), cur = A.mw && typeof A.mw === 'object' && A.mw.w === wk ? A.mw : null, mwh = A.mwh && typeof A.mwh === 'object' ? { ...A.mwh } : {};
    if (cur && cur.id === id) return { ok: true };
    if (cur && mwh[cur.id]) { mwh[cur.id] = Math.max(0, mwh[cur.id] - 1); if (!mwh[cur.id]) delete mwh[cur.id]; }
    mwh[id] = (Number(mwh[id]) || 0) + 1;
    if (!cur) A.xp = (A.xp || 0) + AL_MOTW_XP;
    logged(A, { k: 'motw', a: id, x: who.uid });
    tx.update(ref, { mw: { w: wk, id, t: now }, mwh, xp: A.xp || 0, log: A.log });
    return { ok: true };
  });
}
/* a cultural union's Master of Revels (or the leader, or the Second) chooses who hosts next month's festival */
async function alRevels(db, who, d) {
  const id = isUid(d.id) ? d.id : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d);
    if (seatTy(A.ty) !== 'culture') refuse('al_not_culture', 'Only a cultural union holds festivals.');
    mayDo(A, who.uid, 'revels');
    if (!A.mem[id] || (A.cl && A.cl[id])) refuse('al_no_member', 'That nation is not a member.');
    const n = new Date(Date.now()), m = ymOf(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1));
    logged(A, { k: 'revels', a: id, x: who.uid });
    tx.update(ref, { fh: { m, id }, log: A.log });
    return { ok: true, m };
  });
}
/* a member back from the reserve: it plays, so it counts again (the daily tally would see it too) */
async function alBack(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const rs = { ...reserveOf(A) };
    if (!rs[who.uid]) return { ok: true };
    delete rs[who.uid];
    logged(A, { k: 'back', a: who.uid });
    tx.update(ref, { rs, log: A.log });
    return { ok: true, back: true };
  });
}

/* ── mergers: two alliances of a type become one. One leader offers (mg st 'offered' on its own, 'asked' on the other's,
   keep naming the one that stays), the other accepts, and both alliances' members vote for AL_VOTE; once both pass, the
   kept alliance takes in the other's members, treasury, ledgers and best projects, its larger renown and a quarter of
   the smaller, and the other is gone. An offer stands for a week. ── */
const MERGE_OFFER = 7 * DAY;
function mgOf(A, now) {
  const M = A.mg && typeof A.mg === 'object' && isAid(A.mg.o) ? A.mg : null;
  if (!M) return null;
  if ((M.st === 'offered' || M.st === 'asked') && now - (Number(M.t) || 0) > MERGE_OFFER) return null;
  return M;
}
const mergedXp = (a, b) => Math.max(a || 0, b || 0) + Math.floor(Math.min(a || 0, b || 0) * AL_MERGE_SHARE);
const mergedPj = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b || {})) o[k] = Math.max(Number(o[k]) || 0, Number(v) || 0); return o; };
async function loadOther(tx, db, A, aid, to) {
  if (!isAid(to) || to === aid) throw new HttpsError('invalid-argument', 'Choose another alliance.');
  const oref = db.doc('alliances/' + to), os = await tx.get(oref);
  if (!os.exists) refuse('al_missing', 'That alliance no longer exists.');
  const B = os.data();
  for (const k of ['mem', 'npc', 'iv', 'rq', 'tr', 'dn', 'pj', 'rel']) if (!B[k] || typeof B[k] !== 'object') B[k] = {};
  if (B.reg !== A.reg) refuse('al_region', 'That alliance is in another region.');
  return { oref, B };
}
async function alMerge(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); need(A, who.uid, 'ld');
    const now = Date.now(), M = mgOf(A, now);
    if (d.cancel) {
      if (!M) { if (A.mg) tx.update(ref, { mg: null }); return { ok: true }; }
      const { oref, B } = await loadOther(tx, db, A, aid, M.o);
      logged(A, { k: 'mergex', a: who.uid, b: B.name, x: M.o }); logged(B, { k: 'mergex', a: who.uid, b: A.name, x: aid });
      tx.update(ref, { mg: null, log: A.log });
      if (B.mg && B.mg.o === aid) tx.update(oref, { mg: null, log: B.log || [] });
      return { ok: true };
    }
    const to = typeof d.to === 'string' ? d.to : '', { oref, B } = await loadOther(tx, db, A, aid, to);
    if (M) refuse('al_merge_open', 'A merger is already under way. Withdraw it first.');
    if (mgOf(B, now)) refuse('al_merge_open', `${line(B.name, AL_NAME)} is already in talks to merge.`);
    if (seatTy(A.ty) !== seatTy(B.ty)) refuse('al_merge_type', `Only two alliances of one type merge: ${line(B.name, AL_NAME)} is a ${TY_WORD[seatTy(B.ty)]}.`);
    const keep = d.keep === 'them' ? to : aid, room = alPlaces(mergedXp(A.xp, B.xp), mergedPj(A.pj, B.pj)), both = count(A) + count(B);
    if (both > room) refuse('al_merge_full', `Together the two would have ${both} members, and the merged alliance holds ${room}.`);
    A.mg = { o: to, keep, st: 'offered', t: now, by: who.uid }; B.mg = { o: aid, keep, st: 'asked', t: now, by: who.uid };
    logged(A, { k: 'mergeoffer', a: who.uid, b: B.name, x: to }); logged(B, { k: 'mergeask', a: who.uid, b: A.name, x: aid });
    tx.update(ref, { mg: A.mg, log: A.log }); tx.update(oref, { mg: B.mg, log: B.log || [] });
    return { ok: true };
  });
}
/* the other leader's answer: yes opens both alliances' votes, no ends the talks */
async function alMergeAnswer(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); need(A, who.uid, 'ld');
    const now = Date.now(), M = mgOf(A, now);
    if (!M || M.st !== 'asked') refuse('al_no_offer', 'That offer is no longer there.');
    const { oref, B } = await loadOther(tx, db, A, aid, M.o), N = mgOf(B, now);
    if (!N || N.o !== aid || N.st !== 'offered' || seatTy(A.ty) !== seatTy(B.ty)) {
      tx.update(ref, { mg: null }); refuse('al_no_offer', 'That offer is no longer there.');
    }
    if (!d.yes) {
      logged(A, { k: 'mergeno', a: who.uid, b: B.name, x: M.o }); logged(B, { k: 'mergeno', a: who.uid, b: A.name, x: aid });
      tx.update(ref, { mg: null, log: A.log }); tx.update(oref, { mg: null, log: B.log || [] });
      return { ok: true };
    }
    const end = now + AL_VOTE;
    A.mg = { ...M, st: 'vote', end, y: {}, n: {} }; B.mg = { ...N, st: 'vote', end, y: {}, n: {} };
    logged(A, { k: 'mergevote', a: who.uid, b: B.name, x: M.o }); logged(B, { k: 'mergevote', a: who.uid, b: A.name, x: aid });
    tx.update(ref, { mg: A.mg, log: A.log }); tx.update(oref, { mg: B.mg, log: B.log || [] });
    return { ok: true, vote: true, end };
  });
}
/* a member's vote on the merger (yes true or false), or a count once it closes (no yes); the merger goes through once
   both alliances have passed it, and ends once either has lost it */
async function alMergeVote(db, who, d) {
  let gone = '';
  const out = await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { aid, ref, A } = await load(tx, db, d); need(A, who.uid, 'm');
    const now = Date.now(), M = mgOf(A, now);
    if (!M || M.st !== 'vote') refuse('al_no_vote', 'The members are not voting on a merger.');
    const { oref, B } = await loadOther(tx, db, A, aid, M.o), N = mgOf(B, now);
    if (!N || N.o !== aid || N.st !== 'vote' || seatTy(A.ty) !== seatTy(B.ty)) { tx.update(ref, { mg: null }); return { ok: true, failed: true }; }
    M.y = M.y && typeof M.y === 'object' ? M.y : {}; M.n = M.n && typeof M.n === 'object' ? M.n : {};
    if (typeof d.yes === 'boolean' && now < (Number(M.end) || 0)) {
      if (!voter(A, who.uid, now)) refuse('al_no_voter', reserveOf(A)[who.uid] ? 'Members in the reserve do not vote. Play a day to come back.' : 'Recruits vote once they have served three days.');
      delete M.y[who.uid]; delete M.n[who.uid]; (d.yes ? M.y : M.n)[who.uid] = now;
    }
    const a = voteOutcome(A, M, now), b = voteOutcome(B, N, now);
    if (a === 'fail' || b === 'fail') {
      logged(A, { k: 'mergefail', b: B.name, x: M.o }); logged(B, { k: 'mergefail', b: A.name, x: aid });
      tx.update(ref, { mg: null, log: A.log }); tx.update(oref, { mg: null, log: B.log || [] });
      return { ok: true, failed: true };
    }
    if (a !== 'pass' || b !== 'pass') { tx.update(ref, { mg: M }); return { ok: true }; }
    /* two defence pacts with a member at war become one at peace (#850), counted again then */
    if (isPact(A.ty) && (await pactAtWar(tx, db, { A: { reg: A.reg, mem: { ...A.mem, ...B.mem } }, now })).length) { tx.update(ref, { mg: M }); return { ok: true, waits: true }; }
    const keepA = M.keep === aid, K = keepA ? { aid, ref, A } : { aid: M.o, ref: oref, A: B }, G = keepA ? { aid: M.o, ref: oref, A: B } : { aid, ref, A };
    await mergeInto(tx, db, K, G, now);
    gone = G.aid;
    return { ok: true, merged: true, aid: K.aid };
  });
  if (gone) { await dropPosts(db, gone); await db.doc('alliances/' + gone + '/priv/plan').delete().catch(() => 0); await faGone(db, gone, 'merge'); }
  return out;
}
async function mergeInto(tx, db, K, G, now) {
  const KA = K.A, GA = G.A, ty = seatTy(KA.ty);
  const list = await seatsMany(tx, db, everyone(GA), new Map([[K.aid, KA], [G.aid, GA]]));
  KA.cl = KA.cl && typeof KA.cl === 'object' ? KA.cl : {};
  const rs = { ...reserveOf(KA) }, grs = reserveOf(GA);
  for (const S of list) {
    unseat(tx, db, S, G.aid);
    if (GA.npc[S.id]) { if (!S.s[ty]) { S.s[ty] = K.aid; KA.npc[S.id] = Number(GA.npc[S.id]) || now; } }
    else if (GA.mem[S.id] && !KA.mem[S.id] && (!S.s[ty] || S.s[ty] === K.aid)) {
      S.s[ty] = K.aid; const gm = GA.mem[S.id];
      KA.mem[S.id] = { t: Number(gm.t) || now, ...(Number.isFinite(gm.g) ? { g: gm.g } : {}) };
      if (grs[S.id]) rs[S.id] = grs[S.id];
    }
    if (KA.mem[S.id] && S.s[ty] === K.aid) delete KA.cl[S.id];
    putSeats(tx, S, KA.reg, now);
  }
  /* the other's leader becomes the Second when that office is free */
  if (GA.ld && KA.mem[GA.ld] && GA.ld !== KA.ld && !Object.values(KA.mem).some(m => m.r === 's')) KA.mem[GA.ld].r = 's';
  const tr = { ...KA.tr }; for (const k of AL_RES) tr[k] = Math.round(((Number(tr[k]) || 0) + (Number(GA.tr[k]) || 0)) * 100) / 100;
  const dn = { ...KA.dn };
  for (const [id, v] of Object.entries(GA.dn || {})) { const o = { ...(dn[id] || {}) }; for (const k of [...AL_RES, 'au']) if (v && v[k]) o[k] = (Number(o[k]) || 0) + Number(v[k]); o.lt = Math.max(Number(o.lt) || 0, Number(v && v.lt) || 0); dn[id] = o; }
  const gr = { ...(KA.gr || {}) };
  for (const [id, v] of Object.entries(GA.gr || {})) { const o = { ...(gr[id] || {}) }; for (const k of [...AL_RES, 'n']) if (v && v[k]) o[k] = (Number(o[k]) || 0) + Number(v[k]); o.t = Math.max(Number(o.t) || 0, Number(v && v.t) || 0); gr[id] = o; }
  const mwh = { ...(KA.mwh || {}) }; for (const [id, v] of Object.entries(GA.mwh || {})) mwh[id] = (Number(mwh[id]) || 0) + (Number(v) || 0);
  const gl = [...(Array.isArray(KA.gl) ? KA.gl : []), ...(Array.isArray(GA.gl) ? GA.gl : [])].filter(g => g && typeof g === 'object').sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, AL_GRANT.keep);
  const ln = { ...(KA.ln || {}), ...(GA.ln || {}) };
  /* who waited for peace to join the other joins this one (#850) */
  for (const x of waitList(GA)) if (x.k === 'in' && !KA.mem[x.id] && !waitOf(KA, x.id)) waitPut(KA, x.id, x);
  KA.xp = mergedXp(KA.xp, GA.xp); KA.pj = mergedPj(KA.pj, GA.pj); KA.rs = rs; KA.mg = null;
  /* the gold vault: both vaults' bars, and each gilding at the higher of the two levels */
  const au = Math.max(0, Math.floor(Number(KA.au) || 0)) + Math.max(0, Math.floor(Number(GA.au) || 0)), gd = { ...(KA.gd && typeof KA.gd === 'object' ? KA.gd : {}) };
  for (const [k, v] of Object.entries(GA.gd && typeof GA.gd === 'object' ? GA.gd : {})) if (Object.prototype.hasOwnProperty.call(AL_GILD, k)) gd[k] = Math.min(AL_GILD[k].max, Math.max(Number(gd[k]) || 0, Number(v) || 0));
  logged(KA, { k: 'merged', b: line(GA.name, AL_NAME), x: G.aid });
  tx.update(K.ref, { mem: KA.mem, npc: KA.npc, cl: KA.cl, rs, tr, dn, gr, mwh, gl, ln, xp: KA.xp, pj: KA.pj, au, gd, mg: null, log: KA.log, ...waitDoc(KA) });
  tx.delete(G.ref);
}

const OPS = { alFound, alEdit, alInvite, alUninvite, alRequest, alCancel, alAnswer, alLeave, alRemove, alRole, alDonate, alBuild, alGild, alPost, alReact, alPostDel, alTally, alMigrate, alPact, alPactAnswer, alPactEnd, alRival, alVote, alWear, alStudy, alRsStart, alRsGive,
  alGrant, alAsk, alAskNo, alPin, alPlan, alPlanJoin, alEvent, alEventGo, alMotw, alRevels, alBack, alMerge, alMergeAnswer, alMergeVote };
export const isAllianceOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export function alliance(db, who, d) { return OPS[d.op](db, who, d); }
