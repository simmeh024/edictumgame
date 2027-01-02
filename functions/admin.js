// Staff-only operations. Audit events use authenticated identities and server time; clients cannot edit them.
import { GIF_RATINGS, GIF_BASE, gifCfgReset } from './gifs.js';
import { HttpsError } from 'firebase-functions/v2/https';
import { onCall } from './callable.js';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getFirestore, inCaller, perDb } from './db.js';
import { getAuth } from 'firebase-admin/auth';
import { registered, banMarks, regionClosed } from './eligibility.js';
import { nationText } from './nationtext.js';
import { queueDetail } from './stats-queue.js';
import { gather, nationRow, saveEngage, loadEngage, privHalf } from './stats.js';
import { statsPage, keepPage, loadPage, keepFounded, loadFounded, foundedOf } from './stats-kept.js';
import { trend } from './trend.js';
import { nationDetail } from './stats-acts.js';
import { feed, SPANS, GROUP } from './feed.js';
import { alertConfig, ALERT_DEFAULTS } from './alerts.js';
import { efoAdmin } from './efo.js';
import { setComp, setGrant, packState, founderDays } from './shop.js';
import { cbDelete, rmbForget, cbForget } from './board.js';
import { rcForget, rcShared } from './regionchat.js';
import { alDrop, alForgetReactions } from './alliances.js';
import { faAdmin, faModDelete, faForget } from './diplomacy.js';
import { trDrop } from './treaties.js';
import { bdDrop } from './borders.js';
import { jvDrop } from './ventures.js';
import { gwDrop } from './gateway.js';
import { rdForget } from './riddles.js';
import { fcForget } from './flagcomp-forget.js';
import { ctForget } from './certamen.js';
import { ppForget, ppHealth } from './parpari.js';
import { flagUpAdmin, FU_ADMIN_OPS, fuStrike } from './flagup.js';
import { shopSummary, founderGiftSummary, xmasGiftSummary, grantSummary, funnelSummary, perkSummary, parseEcb, ECB_URL } from './shop-stats.js';
import { gatherMore, buyerTiming } from './stats-more.js';
import { supportAdmin, supportStaffList } from './support.js';
import { supportMail, supportBlock, mailInAdmin, mailAttachments } from './mail-in.js';
import { goneList, goneRestore } from './gone.js';
import { banOver } from './bans.js';
import { balanceOf } from './balance.js';
import { letterStats } from './letter-stats.js';
import { researchBrief } from './stats-research.js';
import { onceAdmin, onceStatus } from './once.js';
import { recruitHeld, recruitRule, recruitNoteClear, rcEventSet, recruitInfo } from './recruit.js';
import { m1000LineClear, dblSet, DBL_DOC } from './m1000.js';
import { councilAdmin, WAC_ADMIN_OPS } from './council.js';
import { mentorAdmin, mtLeftDesk, MT_ADMIN_OPS } from './mentors.js';
import { surveyAdmin } from './survey.js';
import { roleplayAdmin, RP_REG } from './roleplay.js';
import { rpList, rpAct } from './roleplay-move.js';
import { ADMIN_ONLINE_MS, onlineHistory, onlineRange } from './online-log.js';
import { FADE, DAY, fadeClock, fadeStage } from './fade-rules.js';
import { frAdmin, FR_ADMIN_OPS, fadeHoldOf } from './forbidden.js';
import { caGateOp } from './ca-gate.js';
import { caCfgAdmin, CACFG_ADMIN_OPS } from './ca-config.js';
import { deployOpsAdmin } from './deploy-ops-admin.js';
import { TRAIN_TOKEN } from './train-bell.js';
import { caGoAdmin, CA_GO_OPS } from './ca-golive.js';
import { musterAdmin, MUSTER_ADMIN_OPS } from './ca-muster-day.js';
import { caLvAdmin, CA_LV_OPS } from './ca-levers.js';
import { caPzAdmin, CA_PZ_OPS } from './ca-pause.js';
import { serverPagesAdmin, serverPagesFar, SP_ADMIN_OPS } from './server-pages.js';
import DATA from './civic-data.json' with { type: 'json' };
import { almWorldSave } from './almanac.js';
import { WARM } from './warm.js';

/* every region, from the same list the save permit checks (civic-data.json): a list of its own here missed Terra */
const REGIONS = new Set(DATA.regions.map(r => r.id));
export const MAINTENANCE = 'Current region is disabled and undergoing maintainance, check back soon.';
export const EFO_OPS = ['efo', 'efoCfg', 'efoAct', 'efoSim'];
const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const id = v => { const s = text(v); if (!s || s.includes('/')) throw new HttpsError('invalid-argument', 'A valid record ID is required.'); return s; };
const ms = v => v?.toMillis?.() || 0;
const key = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
/* the directory, who is online, the engagement scores and the Statistics page's count, kept for each database
   (functions/db.js), so the Forbidden Reach's never answer for the real world */
const kept = perDb(() => ({ directory: null, directoryAt: 0, onlineSet: null, onlineAt: 0, engaged: null, engagedAt: 0, counted: null, counting: null, marks: new Map(), names: new Map(), hist: null, histAt: 0, olDays: new Map() }));
/* Online now: a game tab in front reports its save health at least once a minute (src/shim.js, healthSoon), so a
   player with a report in the last ONLINE_MS has the game open. Cached briefly, like the directory. */
const ONLINE_MS = ADMIN_ONLINE_MS;
async function online(db, refresh) {
  const K = kept(db);
  if (!K.onlineSet || refresh || Date.now() - K.onlineAt > 20000) {
    const qs = await db.collection('saveHealth').where('t', '>', Timestamp.fromMillis(Date.now() - ONLINE_MS)).select('uid').get();
    K.onlineSet = new Set(qs.docs.map(d => d.get('uid')).filter(Boolean));
    K.onlineAt = Date.now();
  }
  return K.onlineSet;
}
/* last activity filters: within the last hour, day or week, or quiet for over a week or a month */
const ACT = { h1: t => t >= Date.now() - 3600000, d1: t => t >= Date.now() - 86400000, d7: t => t >= Date.now() - 7 * 86400000, old7: t => t < Date.now() - 7 * 86400000, old30: t => t < Date.now() - 30 * 86400000 };

/* engagement filters (functions/stats.js, engagement): high, middling, low, or not scored yet */
const ENG = { hi: e => !!e && e[0] >= 60, mid: e => !!e && e[0] >= 30 && e[0] < 60, lo: e => !!e && e[0] < 30, none: e => !e };
const SORTS = { eng: (a, b) => (b.eng?.[0] ?? -1) - (a.eng?.[0] ?? -1), act: (a, b) => tOf(b) - tOf(a), pop: (a, b) => (Number(b.pop) || 0) - (Number(a.pop) || 0) };
const tOf = p => typeof p.t === 'number' ? p.t : ms(p.t);
/* the engagement scores the statistics last wrote (statsEngage, eight small documents), kept a minute per instance
   like the directory, so a count made on another instance shows soon */
async function engagement(db, refresh) {
  const K = kept(db);
  if (!K.engaged || refresh || Date.now() - K.engagedAt > 60000) { K.engaged = await loadEngage(db).catch(() => ({ at: 0, m: new Map() })); K.engagedAt = Date.now(); }
  return K.engaged;
}
async function players(db, data) {
  // Read only the small public summaries, cached for a minute. Legacy nations need no migration.
  const K = kept(db);
  if (!K.directory || data.refresh === true || Date.now() - K.directoryAt > 60000) {
    const qs = await db.collection('summaries').select('name', 'reg', 'pop', 't').get();
    K.directory = qs.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    K.directoryAt = Date.now();
  }
  const q = key(text(data.q, 128)), reg = text(data.reg, 40), act = text(data.act, 8), en = text(data.eng, 8), sort = text(data.sort, 8);
  const [on, E] = await Promise.all([online(db, data.refresh === true), engagement(db, data.refresh === true)]);
  const eng = p => E.m.get(p.uid) || null;
  let matches = K.directory.filter(p => (!reg || p.reg === reg) && (!q || key(p.name).includes(q) || key(p.uid).includes(q))
    && (act !== 'online' || on.has(p.uid)) && (!ACT[act] || ACT[act](tOf(p))) && (!ENG[en] || ENG[en](eng(p))));
  if (q && !text(data.q).includes('/') && !matches.some(p => p.uid === text(data.q))) {
    const direct = await db.doc('summaries/' + text(data.q)).get();
    if (direct.exists && (!reg || direct.get('reg') === reg)) matches.unshift({ uid: direct.id, ...direct.data() });
  }
  if (SORTS[sort]) matches = matches.map(p => ({ ...p, eng: eng(p) })).sort((a, b) => SORTS[sort](a, b) || String(a.name).localeCompare(String(b.name)));
  const offset = Number.isSafeInteger(data.offset) && data.offset >= 0 ? data.offset : 0;
  const page = matches.slice(offset, offset + 50).map(p => ({ ...p, on: on.has(p.uid), eng: eng(p) }));
  return { players: page, total: matches.length, online: on.size, next: offset + 50 < matches.length ? offset + 50 : null, at: K.directoryAt, engAt: E.at };
}
// Who is behind a nation, from Firebase Authentication itself, never from the nation's shared record.
// Email link sign-in is Firebase's 'password' provider; Discord is a custom claim (functions/discord.js).
const SIGN_INS = { 'google.com': 'google', 'microsoft.com': 'microsoft', password: 'email' };
// Firebase keeps no IP address: the last one is recorded by functions/accounts.js ('seen') and expires on its own.
async function account(db, uid) {
  const [u, s] = await Promise.all([getAuth().getUser(uid).catch(e => { if (e.code === 'auth/user-not-found') return null; throw e; }), db.doc('accountSeen/' + uid).get()]);
  if (!u) return null;
  const at = t => Date.parse(t || '') || 0, claims = u.customClaims || {};
  const linked = u.providerData.map(p => p.providerId === 'password' && !u.emailVerified ? 'email_unverified' : SIGN_INS[p.providerId] || p.providerId);
  if (claims.dc) linked.push('discord');
  return { kind: registered(u) ? 'registered' : 'guest', linked, admin: claims.admin === true, fr: claims.fr === true, disabled: u.disabled, created: at(u.metadata.creationTime), lastSignIn: at(u.metadata.lastSignInTime), lastRefresh: at(u.metadata.lastRefreshTime), ip: s.get('ip') || '', ipAt: s.get('at') || 0 };
}
async function player(db, uid) {
  const [n, ban, mod, sessions, acct, notes, shop, comp, watch, grant] = await Promise.all([db.doc('nations/' + uid).get(), db.doc('bans/' + uid).get(), db.doc('mod/' + uid).get(), db.collection('saveHealth').where('uid', '==', uid).limit(30).get(), account(db, uid), db.doc('staffNotes/' + uid).get(), db.doc('shop/' + uid).get(), db.doc('shopComp/' + uid).get(), db.doc('watch/' + uid).get(), db.doc('shopGrant/' + uid).get()]);
  const d = n.data() || {}, more = await overview(db, uid, d, acct, shop);
  // the one-time sign-in link waiting for this player, if any (functions/once.js)
  const once = acct ? await onceStatus(db, uid, await getAuth().getUser(uid).catch(() => null)) : null;
  return { ...more, once, uid, exists: n.exists, name: d.name || ban.get('name') || mod.get('name') || uid, reg: d.reg || '', pop: d.pop ?? null, revision: d.rev || 0, savedAt: ms(d.ts), banned: ban.exists, banUntil: banUntil(ban), banOver: ban.exists && banOver(banUntil(ban)), hidden: mod.get('hidden') === true, rename: mod.get('rename') === true, removed: mod.get('removed') || 0, moving: !n.exists && !!mod.get('rp'), note: ban.get('note') || mod.get('note') || '', account: acct, staffNote: staffNote(notes), club: clubState(shop, comp), packs: packState(shop, grant), watch: watchState(watch), sessions: sessions.docs.map(s => { const { expiresAt, ...value } = s.data(); return { id: s.id, ...value, t: ms(s.get('t')) }; }) };
}
/* What a moderator sees when they look a player up from the report queue or a region's chat: the nation, how it has
   been moderated, the reports by and about it, the staff's case file and the admin actions already taken — enough to
   judge a report. Nothing of the account behind it: no sign-ins, no address, no other accounts seen from it, no
   purchases, no sign-in links, no session reports. Built from a list of its own, so nothing new leaks by accident. */
export const MOD_FIELDS = ['uid', 'exists', 'name', 'reg', 'pop', 'revision', 'savedAt', 'banned', 'banUntil', 'banOver',
  'hidden', 'rename', 'removed', 'moving', 'note', 'nation', 'reports', 'actions', 'staffNote', 'watch'];
async function modPlayer(db, uid) {
  const p = await player(db, uid), out = { mod: true };
  for (const k of MOD_FIELDS) if (k in p) out[k] = p[k];
  return { ...out, account: null, alts: [], purchases: null, sessions: [], once: null, club: null, packs: null };
}
/* An ambassador's look at a player (18 Dec 2026): the nation's side alone. The case file (reports, the staff's note,
   the watchlist, admin actions) stays a moderator's. Built from its own list, a subset of MOD_FIELDS */
export const AMB_FIELDS = ['uid', 'exists', 'name', 'reg', 'pop', 'savedAt', 'banned', 'banUntil', 'hidden', 'rename', 'removed', 'moving', 'nation'];
async function ambPlayer(db, uid) {
  const p = await modPlayer(db, uid), out = { mod: true, amb: true };
  for (const k of AMB_FIELDS) if (k in p) out[k] = p[k];
  if (out.nation) { const { inbox, eng, ...n } = out.nation; out.nation = n; }
  return { ...out, account: null, alts: [], purchases: null, sessions: [], once: null, club: null, packs: null, reports: null, actions: [], note: null, staffNote: null, watch: null };
}
/* The rest of a player's page: their nation at a glance, what they bought, other accounts seen from their address,
   reports and tickets by and about them, and the admin actions on them (the page builds its timeline from these) */
const when = v => typeof v === 'number' ? v : ms(v);
const few = (qs, map, n = 20) => qs.docs.map(map).sort((a, b) => b.t - a.t).slice(0, n);
async function overview(db, uid, shared, acct, shop) {
  const now = Date.now();
  const [priv, txs, ctm, paddle, against, by, tickets, bugs, acts, seen] = await Promise.all([
    db.doc('nationx/' + uid).get(), db.collection('shopTx').where('uid', '==', uid).limit(100).get(), db.doc('shopAcct/' + uid).get(), db.doc('authConfig/paddle').get(),
    db.collection('reports').where('target', '==', uid).limit(50).get(), db.collection('reports').where('by', '==', uid).limit(50).get(),
    db.collection('support').where('by', '==', uid).limit(50).get(), db.collection('bugs').where('by', '==', uid).limit(50).get(),
    db.collection('adminAudit').where('target', '==', uid).orderBy('at', 'desc').limit(30).get(),
    acct?.ip ? db.collection('accountSeen').where('ip', '==', acct.ip).limit(21).get() : null]);
  const r = shared && Object.keys(shared).length ? nationRow(uid, shared, priv.data(), now) : null;
  const nation = r && { name: r.name, pop: r.pop, founded: r.founded, t: r.t, dec: r.dec, cities: r.cities, claims: r.claims, tut: r.tut.length, lists: r.lists, features: r.f, inbox: r.inbox, eng: r.eng,
    rulings: r.ans.sort((a, b) => b[0] - a[0]).slice(0, 8).map(([t, id, o]) => ({ t, id, o })) };
  /* the construction queue: its counts (stats-queue.js rowQueue) and its works, to see one stuck or materials held by mistake */
  if (nation) { nation.bq = r.bq || null; try { const rec = JSON.parse(nationText(shared)); nation.queue = queueDetail(rec && typeof rec === 'object' ? rec : {}, now); } catch { nation.queue = []; } }
  const txIds = txs.docs.map(t => t.id), adjs = [];
  for (let i = 0; i < txIds.length; i += 30) adjs.push(...(await db.collection('shopAdj').where('txn', 'in', txIds.slice(i, i + 30)).get()).docs.map(a => a.data()));
  const purchases = {
    owns: shop.get('owns') || {}, ctm: ctm.get('ctm') || '', env: paddle.get('env') === 'live' ? 'live' : 'sandbox',
    /* a basket: its products, and the lines this server asked Paddle to refund (refundItems) */
    tx: few(txs, t => ({ id: t.id, product: t.get('product') || '', products: [].concat(t.get('products') || []), t: when(t.get('paid')) || when(t.get('created')), status: t.get('status') || '', ok: t.get('ok') === true, sub: t.get('sub') || '', gift: !!t.get('gift'), payer: t.get('payer') || '',
      refund: t.get('refundWhy') || Object.values(t.get('refundItems') || {}).map(x => (x.p ? x.p + ': ' : '') + (x.why || '')).join(', '),
      adj: adjs.filter(a => a.txn === t.id).map(a => ({ action: a.action || '', status: a.status || '' })) }), 100) };
  const others = seen ? seen.docs.map(s => s.id).filter(id => id !== uid) : [];
  const names = others.length ? await db.getAll(...others.map(id => db.doc('summaries/' + id)), { fieldMask: ['name', 'reg', 't'] }) : [];
  const alts = names.map(s => ({ uid: s.id, name: s.get('name') || '', reg: s.get('reg') || '', t: s.get('t') || 0, at: (seen.docs.find(d => d.id === s.id)?.get('at')) || 0 }));
  const rep = d => ({ id: d.id, t: when(d.get('t')), reason: text(d.get('reason'), 40), note: text(d.get('note'), 300), kind: d.get('kind') || '', name: text(d.get('name'), 80), by: d.get('by') || '', target: d.get('target') || '' });
  return { nation, purchases, alts, reports: { against: few(against, rep), by: few(by, rep),
    tickets: few(tickets, d => ({ id: d.id, t: when(d.get('t')), topic: d.get('topic') || '', x: text(d.get('x'), 300), st: d.get('st') || '', n: Array.isArray(d.get('m')) ? d.get('m').length : 0 })),
    bugs: few(bugs, d => ({ id: d.id, t: when(d.get('t')), ti: text(d.get('ti'), 120), st: d.get('st') || '' })) },
    actions: acts.docs.map(e => ({ t: ms(e.get('at')), action: e.get('action') || '', reason: text(e.get('reason'), 200), actor: e.get('actor') || '', outcome: e.get('outcome') || '' })) };
}
/* The player's Chancery Club: what the shop worked out (shop/{uid}.vip) and any free membership an admin granted */
const clubState = (shop, comp) => {
  const v = shop.get('vip') || null;
  return { until: v?.until || 0, status: v?.status || '', plan: v?.plan || '', renews: v?.renews || 0, comp: comp.exists ? { at: comp.get('at') || 0, until: comp.get('until') || 0, by: comp.get('by') || '', why: comp.get('why') || '' } : null };
};
const CLUB_DAYS = [7, 30, 90, 365, 3650];
async function club(db, actor, data) {
  const target = id(data.uid), days = data.days, reason = text(data.reason, 500);
  if (days !== 0 && !CLUB_DAYS.includes(days)) throw new HttpsError('invalid-argument', 'Choose how long the membership lasts.');
  if (!reason) throw new HttpsError('invalid-argument', 'A reason is required.');
  const name = text((await db.doc('nations/' + target).get()).get('name'), 80), event = db.collection('adminAudit').doc();
  const common = { actor, action: days ? 'club_granted' : 'club_revoked', target, reason: days ? days + ' days: ' + reason : reason, ...(name ? { name } : {}), operation: event.id };
  try {
    await setComp(target, days ? Date.now() + days * 86400000 : 0, actor, reason);
    await event.create({ ...common, outcome: 'completed', at: FieldValue.serverTimestamp() });
  } catch (e) {
    await event.create({ ...common, outcome: 'failed', error: text(e.code || 'unknown', 64), at: FieldValue.serverTimestamp() });
    throw e;
  }
  const [shop, comp] = await db.getAll(db.doc('shop/' + target), db.doc('shopComp/' + target));
  return { club: clubState(shop, comp) };
}
/* One Month at the Chancery for the founders (functions/shop.js, founderDays): a dry run lists who would get the thirty
   days; a run switches them on for good and gives them to a batch of founders who lack them, noted in the audit log */
async function founderDaysOp(db, actor, data) {
  if (data.mode !== 'run') return founderDays('dry', actor);
  const event = db.collection('adminAudit').doc(), reason = text(data.reason, 300) || 'One Month at the Chancery for the founders';
  const common = { actor, action: 'founder_days', target: 'founders', reason, operation: event.id };
  try {
    const r = await founderDays('run', actor, Number.isInteger(data.max) ? data.max : 25);
    await event.create({ ...common, reason: `${reason} (${r.ran} settled, ${r.sum.pending} left, ${r.sum.failed} failed)`.slice(0, 400), outcome: 'completed', at: FieldValue.serverTimestamp() });
    return r;
  } catch (e) {
    await event.create({ ...common, outcome: 'failed', error: text(e.code || e.message || 'unknown', 64), at: FieldValue.serverTimestamp() });
    throw e;
  }
}
/* A Shop pack given to a player for free, or taken back (functions/shop.js, setGrant): only a pack the player does not own
   yet, with a reason for the audit log. The player's Shop calls it a gift from the Edictum team. */
async function pack(db, actor, data) {
  const target = id(data.uid), p = text(data.p, 40), on = data.on === true, reason = text(data.reason, 500);
  if (!reason) throw new HttpsError('invalid-argument', 'A reason is required.');
  const name = text((await db.doc('nations/' + target).get()).get('name'), 80), event = db.collection('adminAudit').doc();
  const common = { actor, action: on ? 'pack_given' : 'pack_taken_back', target, pack: p, reason: p + ': ' + reason, ...(name ? { name } : {}), operation: event.id };
  try {
    const packs = await setGrant(target, p, on, actor, reason);
    await event.create({ ...common, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { packs };
  } catch (e) {
    await event.create({ ...common, outcome: 'failed', error: text(e.code || 'unknown', 64), at: FieldValue.serverTimestamp() });
    throw e;
  }
}
/* Land credits granted by the staff (24 November 2026: Tela tyhate spent three re-claiming land a bug had freed when
   Thalarara fell). lcGrant/{uid} {g: [{id, k, t, why}]}, the newest LCG_KEEP: only that player reads it, and the game
   adds each grant once to the nation's bonus credits (n.lcb, as far as its cap allows) and remembers it (n.lcgd), with a
   line in its record. Written only here, with the reason in the audit log. */
const LCG_MAX = 20, LCG_KEEP = 20;
async function landCredits(db, actor, data) {
  const target = id(data.uid), k = typeof data.k === 'number' ? data.k : NaN, reason = text(data.reason, 300);
  if (!Number.isInteger(k) || k < 1 || k > LCG_MAX) throw new HttpsError('invalid-argument', `Grant between 1 and ${LCG_MAX} land credits.`);
  if (!reason) throw new HttpsError('invalid-argument', 'A reason is required.');
  const nat = await db.doc('nations/' + target).get();
  if (!nat.exists) throw new HttpsError('not-found', 'That account has no nation to grant land credits to.');
  const name = text(nat.get('name'), 80), event = db.collection('adminAudit').doc(), ref = db.doc('lcGrant/' + target);
  const common = { actor, action: 'land_credits_given', target, reason: `${k} land credit${k === 1 ? '' : 's'}: ${reason}`, ...(name ? { name } : {}), operation: event.id };
  try {
    const g = await db.runTransaction(async tx => {
      const s = await tx.get(ref), was = s.exists && Array.isArray(s.get('g')) ? s.get('g') : [];
      const g = was.concat({ id: event.id, k, t: Date.now(), why: reason }).slice(-LCG_KEEP);
      tx.set(ref, { g });
      return g;
    });
    await event.create({ ...common, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { lcg: g };
  } catch (e) {
    await event.create({ ...common, outcome: 'failed', error: text(e.code || 'unknown', 64), at: FieldValue.serverTimestamp() });
    throw e;
  }
}
/* dormant decay (functions/fade-rules.js): every region's nations unplayed for FADE.warn[0] days or more, from their
   summaries (t the last save, e a holiday's end, f the founding), with the stage each has reached and any hold */
async function fadingList(db) {
  const now = Date.now(), qs = await db.collection('summaries').where('t', '<=', now - FADE.warn[0] * DAY).where('t', '>', now - FADE.old * DAY).orderBy('t', 'asc').limit(400).get();
  const ids = qs.docs.map(d => d.id), holds = ids.length ? await db.getAll(...ids.map(id => db.doc('fadeHold/' + id))) : [];
  const rows = qs.docs.map((d, i) => {
    const x = d.data() || {}, t = Number(x.t) || 0, e = Number(x.e) || 0, hold = fadeHoldOf(holds[i]);
    const c = fadeClock({ founded: Number(x.f) || 0, ...(e > t ? { away: { a: t, b: e } } : {}) }, t, hold, now);
    return c ? { uid: d.id, name: text(x.name, 80), reg: text(x.reg, 40), pop: Number(x.pop) || 0, t, real: c.real, d: c.d, dz: c.dz, drive: c.drive, hold, stage: fadeStage(c, now) } : null;
  }).filter(Boolean);
  return { at: now, rows };
}
/* a hold on a nation's fade clock (fadeHold/{uid} {u, reg, name, note, by, t}, read by every game): it counts as seen
   until u. days 0 releases it. */
async function fadeHoldSet(db, actor, data) {
  const target = id(data.uid), days = Number.isInteger(data.days) ? data.days : -1, reason = text(data.reason, 300) || 'Admin console action';
  if (!target || days < 0 || days > 365) throw new HttpsError('invalid-argument', 'Hold for 1 to 365 days, or 0 to release.');
  const nat = await db.doc('nations/' + target).get(), name = text(nat.get('name'), 80), event = db.collection('adminAudit').doc(), now = Date.now();
  const common = { actor, action: days ? 'fade_hold' : 'fade_release', target, reason: days ? `${days} days: ${reason}` : reason, ...(name ? { name } : {}), operation: event.id };
  try {
    if (days) await db.doc('fadeHold/' + target).set({ u: now + days * DAY, reg: text(nat.get('reg'), 40) || 'meridian', name, note: reason, by: actor, t: now });
    else await db.doc('fadeHold/' + target).delete();
    await event.create({ ...common, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { ok: true, u: days ? now + days * DAY : 0 };
  } catch (e) {
    await event.create({ ...common, outcome: 'failed', error: text(e.code || 'unknown', 64), at: FieldValue.serverTimestamp() });
    throw e;
  }
}
/* the land credits granted to a player, for the console's player page */
async function grantsOf(db, uid) { const s = await db.doc('lcGrant/' + uid).get(); return s.exists && Array.isArray(s.get('g')) ? s.get('g') : []; }
/* The staff's private notes on a player, in staffNotes/{uid}: read and written only here (the rules refuse every
   client) and never shown to the player. The audit log records each change, not the words, so a note is gone for
   good when it is deleted or the player deletes their account (functions/accounts.js). */
const NOTE_MAX = 4000, NOTES_KEEP = 60;
/* A case file, not one text: each note is an entry of its own {id, t, by, text}, so two admins reading the same player
   never write over each other, and what was said stays beside who said it and when. The newest is first; the oldest
   fall away past NOTES_KEEP. A note written before this release is read as a single entry, and is rewritten as one the
   next time anybody adds to the file. */
export const staffNote = s => {
  if (!s.exists) return { entries: [], at: 0, by: '' };
  const raw = Array.isArray(s.get('entries')) ? s.get('entries') : [];
  const entries = raw.filter(e => e && typeof e.text === 'string')
    .map(e => ({ id: text(e.id, 24), t: +e.t || 0, by: text(e.by, 128), text: String(e.text).slice(0, NOTE_MAX) }));
  const legacy = text(s.get('text'), NOTE_MAX);
  if (legacy && !entries.length) entries.push({ id: 'first', t: +s.get('at') || 0, by: text(s.get('by'), 128), text: legacy });
  entries.sort((a, b) => b.t - a.t);
  return { entries, at: +s.get('at') || 0, by: text(s.get('by'), 128) };
};
async function note(db, actor, data) {
  const target = id(data.uid), action = text(data.action, 8) || 'add';
  if (!['add', 'drop'].includes(action)) throw new HttpsError('invalid-argument', 'Unknown note action.');
  const body = typeof data.text === 'string' ? data.text.replace(/\r\n?/g, '\n').trim().slice(0, NOTE_MAX) : '';
  const drop = text(data.id, 24);
  if (action === 'add' && !body) throw new HttpsError('invalid-argument', 'Write a note first.');
  if (action === 'drop' && !drop) throw new HttpsError('invalid-argument', 'Name the note to delete.');
  const ref = db.doc('staffNotes/' + target), event = db.collection('adminAudit').doc(), now = Date.now();
  const name = text((await db.doc('nations/' + target).get()).get('name'), 80);
  let out = null;
  await db.runTransaction(async tx => {
    const cur = staffNote(await tx.get(ref)).entries;
    const entries = action === 'add'
      ? [{ id: event.id.slice(0, 24), t: now, by: actor, text: body }, ...cur].slice(0, NOTES_KEEP)
      : cur.filter(e => e.id !== drop);
    if (entries.length) tx.set(ref, { entries, at: now, by: actor }); else tx.delete(ref);
    /* the audit log keeps who changed the file and how much, never the words */
    tx.create(event, { actor, action: action === 'add' ? 'note_saved' : entries.length ? 'note_deleted' : 'note_cleared', target,
      reason: action === 'add' ? body.length + ' characters' : 'A note was deleted', ...(name ? { name } : {}), operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
    out = { entries, at: now, by: actor };
  });
  return { staffNote: out };
}
async function health(db) {
  const qs = await db.collection('saveHealth').where('t', '>', Timestamp.fromMillis(Date.now() - 86400000)).orderBy('t', 'desc').limit(250).get();
  const uids = [...new Set(qs.docs.map(d => d.get('uid')))];
  const ns = uids.length ? await db.getAll(...uids.map(uid => db.doc('nations/' + uid)), { fieldMask: ['name', 'reg', 'rev', 'ts'] }) : [];
  const nations = new Map(ns.map(n => [n.id, n.data() || {}]));
  return { at: Date.now(), limited: qs.size === 250, sessions: qs.docs.map(d => {
    const s = d.data(), n = nations.get(s.uid) || {};
    return { id: d.id, uid: s.uid, reg: n.reg || s.reg, name: n.name || s.uid, device: s.device, status: s.status, pending: s.pending, error: s.error, conflicts: s.conflicts, revision: s.revision, t: ms(s.t), savedAt: ms(n.ts), serverRevision: n.rev || 0 };
  }) };
}
/* Online players: every session that reported in the last ONLINE_MS, one row per player (their latest tab), with the
   page that tab is on (saveHealth.pg, newer game versions) and the nation's name, region and flag from its save.
   Beside them (12 Dec 2026) the Founder and Chancery Club marks from shop/<uid> (owns.founder, vip.until), as the
   boards show them: kept MARKS_MS per instance, so the page's 30-second refresh reads only the players new to the list.
   And what each is doing, as their tab reported it (src/shim.js, game/parts/js/2026-12-12-admin-online.js aonDoing): the
   page's tab (ps), the nation visited (pv, with its name, vn, kept as long), typing (ty), the dialog in front (dl),
   seconds since their last input (ix) and a tab in the background (bg). */
const MARKS_MS = 10 * 60000;
/* And the last day's online counts for the chart (13 Dec 2026, functions/online-log.js), counted every five minutes by
   the front page's tick: read once a minute per instance, a new count comes only every five */
const HIST_MS = process.env.FUNCTIONS_EMULATOR === 'true' ? 0 : 60000;
async function onlineHist(db, K, now) {
  if (K.hist && now - K.histAt < HIST_MS) return K.hist;
  try { K.hist = await onlineHistory(db, now); K.histAt = now; } catch { /* no chart is better than no list */ }
  return K.hist || { t: [], n: [], from: 0 };
}
/* The Overview's Online card and its charts (15 Dec 2026, functions/online-log.js onlineRange): the counts of any span,
   up to 62 days, and a span to compare with. A past day's record is read once per instance; the rest once a minute. */
async function onlineSpan(db, d) {
  const r = await onlineRange(db, { from: d.from, to: d.to, pf: d.pf, pt: d.pt }, Date.now(), kept(db).olDays, HIST_MS);
  if (!r) throw new HttpsError('invalid-argument', 'Choose a time span.');
  return r;
}
async function onlinePlayers(db) {
  const now = Date.now(), K = kept(db);
  const qs = await db.collection('saveHealth').where('t', '>', Timestamp.fromMillis(now - ONLINE_MS)).orderBy('t', 'desc').limit(1000).get();
  const latest = new Map(), tabs = new Map();
  for (const d of qs.docs) { const u = d.get('uid'); if (!u) continue; tabs.set(u, (tabs.get(u) || 0) + 1); if (!latest.has(u)) latest.set(u, d.data()); }
  const uids = [...latest.keys()];
  const need = uids.filter(u => { const m = K.marks.get(u); return !m || now - m.at > MARKS_MS; });
  const pvOf = u => { const v = latest.get(u).pv; return typeof v === 'string' && /^[\w-]{1,128}$/.test(v) ? v : ''; };
  const seen = [...new Set(uids.map(pvOf).filter(v => v && !latest.has(v) && !(K.names.has(v) && now - K.names.get(v).at <= MARKS_MS)))];
  const [ns, shops, vs, hist] = await Promise.all([
    uids.length ? db.getAll(...uids.map(u => db.doc('nations/' + u)), { fieldMask: ['name', 'reg', 'j', 'z'] }) : [],
    need.length ? db.getAll(...need.map(u => db.doc('shop/' + u)), { fieldMask: ['owns.founder', 'vip.until'] }) : [],
    seen.length ? db.getAll(...seen.map(u => db.doc('nations/' + u)), { fieldMask: ['name'] }) : [],
    onlineHist(db, K, now)]);
  for (const s of shops) K.marks.set(s.id, { fd: !!(s.exists && s.get('owns.founder')), until: s.exists ? Number(s.get('vip.until')) || 0 : 0, at: now });
  for (const v of vs) K.names.set(v.id, { n: v.exists ? text(v.get('name'), 80) : '', at: now });
  for (const M of [K.marks, K.names]) if (M.size > 5000) for (const [u, m] of M) if (now - m.at > MARKS_MS) M.delete(u);
  /* the flag lives inside the nation's JSON text (j), not as a field of its own */
  const flagOf = j => { try { const f = JSON.parse(j || '{}').flag; return f && typeof f === 'object' ? f : null; } catch { return null; } };
  const nations = new Map(ns.map(n => { const d = n.data() || {}; return [n.id, { name: d.name, reg: d.reg, flag: flagOf(nationText(d)) }]; }));
  return { at: now, limited: qs.size === 1000, hist, players: uids.map(u => {
    const s = latest.get(u), n = nations.get(u) || {}, m = K.marks.get(u) || {}, pv = pvOf(u);
    const vn = pv ? text(latest.has(pv) ? (nations.get(pv) || {}).name : (K.names.get(pv) || {}).n, 80) : '';
    return { uid: u, name: text(n.name, 80) || u, reg: n.reg || s.reg, flag: n.flag, pg: text(s.pg, 40), device: s.device, status: s.status, tabs: tabs.get(u), t: ms(s.t),
      ...(m.fd ? { fd: true } : {}), ...(m.until > now ? { cl: true } : {}),
      ...(text(s.ps, 40) ? { ps: text(s.ps, 40) } : {}), ...(pv ? { pv } : {}), ...(vn ? { vn } : {}), ...(s.ty === true ? { ty: true } : {}),
      ...(text(s.dl, 40) ? { dl: text(s.dl, 40) } : {}), ...(Number.isInteger(s.ix) && s.ix >= 0 ? { ix: Math.min(s.ix, 86400) } : {}), ...(s.bg === true ? { bg: true } : {}) };
  }) };
}
async function audit(db, data) {
  let q = db.collection('adminAudit');
  if (text(data.target)) q = q.where('target', '==', text(data.target));
  q = q.orderBy('at', 'desc').limit(50);
  if (text(data.after)) { const cursor = await db.doc('adminAudit/' + id(data.after)).get(); if (cursor.exists) q = q.startAfter(cursor); }
  const qs = await q.get();
  return { events: qs.docs.map(d => ({ id: d.id, ...d.data(), at: ms(d.get('at')) })), next: qs.size === 50 ? qs.docs.at(-1).id : null };
}
/* The Statistics page (functions/stats.js): every nation and account is read once and kept for ten minutes per
   instance, so moving between regions costs nothing; 'refresh' counts again. Two requests at once share one count. What
   it answers is kept in the database too (functions/stats-kept.js), so the page opens on the last count. */
async function count(db, K) {
  const now = Date.now();
  const [g, more] = await Promise.all([gather(db, (max, token) => getAuth().listUsers(max, token), { regions: [...REGIONS], now }), gatherMore(db, now)]);
  g.more = more; g.keptFor = new Set(); K.counted = g;
  await Promise.all([saveEngage(db, g).then(() => { K.engaged = null; }, () => {}), keepFounded(db, g).catch(e => console.warn('founded: ' + (e?.message || e)))]);
}
async function stats(db, data) {
  const reg = text(data.reg, 40), K = kept(db);
  if (reg && !REGIONS.has(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
  /* stale: a moderator's read (staffConsole) takes the count this instance has, however old, or the one kept in the last
     day; only none starts one */
  if (data.stale === true && !K.counted) { const last = await loadPage(db, reg); if (last && Date.now() - last.at < DAY) return last; }
  if (!K.counted || data.refresh === true || data.stale !== true && Date.now() - K.counted.at > 600000) {
    K.counting = K.counting || count(db, K).finally(() => { K.counting = null; });
    await K.counting;
  }
  const counted = K.counted, page = statsPage(counted, reg);
  /* once per count and region; the export asks for every region and keeps none */
  if (data.keep !== false && !counted.keptFor.has(reg)) { counted.keptFor.add(reg); await keepPage(db, reg, page).catch(e => console.warn('statsKept: ' + (e?.message || e))); }
  return page;
}
/* One nation in full for the Statistics page's Nations tab (functions/stats-acts.js, nationDetail): read fresh, both
   halves joined as functions/stats.js nationRow joins them. Never the own half (nationp): a player's letters stay theirs. */
async function statsNation(db, data) {
  const uid = id(data.uid);
  const [s, x] = await Promise.all([db.doc('nations/' + uid).get(), db.doc('nationx/' + uid).get()]);
  if (!s.exists) throw new HttpsError('not-found', 'That nation no longer exists.');
  const parse = t => { try { const v = JSON.parse(t); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };
  const shared = s.data(), txt = nationText(shared), own = txt != null ? parse(txt) : shared;
  if (!own) throw new HttpsError('failed-precondition', 'That nation’s record could not be read.');
  const r = Object.assign({}, privHalf(x.exists ? x.get('j') : null) || {}, own);
  if (!r.reg) r.reg = shared.reg; if (!r.name) r.name = shared.name; if (!r.updatedAt) r.updatedAt = shared.updatedAt;
  const now = Date.now(), row = nationRow(uid, shared, x.exists ? x.data() : null, now);
  return { ...nationDetail(uid, r, now), eng: row?.eng || null, style: row?.style || '', features: row ? row.f.concat(row.f2 || []) : [], research: researchBrief(row?.rs) };
}
/* Export everything (the Statistics page's Export button): the world and every region as the page counts them, every
   nation's row (no account details: no email, IP or sign-in), the shop, for a spreadsheet or an AI to read. */
async function statsExport(db) {
  const world = await stats(db, {});
  const regions = {};
  for (const r of REGIONS) regions[r] = await stats(db, { reg: r, keep: false });
  const shop = await shopStats(db), counted = kept(db).counted;
  const nations = counted.rows.map(x => ({ id: x.id, reg: x.reg, name: x.name, pop: x.pop, founded: x.founded, lastActive: x.t, decided: x.dec,
    decided14d: x.r14, daysPlayed14d: x.d14, cities: x.cities, claims: x.claims, edictPace: x.freq, inbox: x.inbox, engagement: x.eng?.[0] ?? null,
    tutorialSteps: x.tut.length, tutorialLists: x.lists, features: x.f.concat(x.f2 || []), edictsInForce: x.pol || [], achievements: x.ach || [],
    styleThisWeek: x.style, actionsThisWeek: x.a7, lastAction: x.last, buildings: x.bld, lifetime: x.life, research: researchBrief(x.rs) }));
  return { at: counted.at, world, regions, shop, nations };
}
/* What a removal or a ban would take with it, counted before the admin confirms it rather than described in prose.
   Counts only (aggregation queries): nothing is read in full and nothing is changed. */
async function impact(db, data) {
  const target = id(data.uid);
  const n = async q => { try { return (await q.count().get()).data().count; } catch { return null; } };
  const [nation, ban, posts, chat, reports, space] = await Promise.all([
    db.doc('nations/' + target).get(), db.doc('bans/' + target).get(),
    n(db.collectionGroup('posts').where('a', '==', target)),
    n(db.collectionGroup('chat').where('a', '==', target)),
    n(db.collection('reports').where('target', '==', target)),
    db.doc('space/' + target).get()]);
  const d = nation.data() || {};
  return { uid: target, at: Date.now(), exists: nation.exists, name: text(d.name, 80), reg: text(d.reg, 40),
    pop: +d.pop || 0, claims: +d.cl || 0, army: +d.army || 0, space: space.exists,
    posts, chat, reports, banned: ban.exists, banUntil: banUntil(ban) };
}
async function balance(db, data) {
  const reg = text(data.reg, 40);
  if (reg && !REGIONS.has(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
  await stats(db, { refresh: data.refresh === true });
  const counted = kept(db).counted;
  return { ...balanceOf(counted.rows.filter(r => !reg || r.reg === reg), counted.at), reg };
}
/* The buyers' nations for the Shop page's "when they first paid" (buyerTiming): when each was founded and how many edicts it
   has decided. From this instance's count or the last one kept (statsEngage/founded); a buyer in neither (a nation founded
   since, or none left) is read on its own. Until 26 December 2026 the page counted the whole world for it. */
async function buyerRows(db, txs) {
  const ids = [...new Set(txs.map(t => t.payer || t.uid).filter(Boolean))], K = kept(db);
  if (!ids.length) return [];
  const have = K.counted ? foundedOf(K.counted.rows) : await loadFounded(db), need = ids.filter(u => !Object.hasOwn(have, u));
  const rows = ids.filter(u => Object.hasOwn(have, u)).map(u => ({ id: u, founded: have[u][0], dec: have[u][1] }));
  if (need.length) {
    const [ns, xs] = await Promise.all([db.getAll(...need.map(u => db.doc('nations/' + u))), db.getAll(...need.map(u => db.doc('nationx/' + u)))]);
    ns.forEach((n, i) => { const r = n.exists ? nationRow(n.id, n.data(), xs[i].exists ? xs[i].data() : null, Date.now()) : null; if (r) rows.push({ id: r.id, founded: r.founded, dec: r.dec }); });
  }
  return rows;
}
/* The Shop statistics page (functions/shop-stats.js): the shop's billing records are few, so they are read whole
   each time, all at once; the latest sales name their nations. */
async function shopStats(db) {
  const since31 = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10);
  const [cfg, tx, sub, adj, ck, fg, fw, fx, gr, fn, xg, pu, pd, pm] = await Promise.all([db.doc('authConfig/paddle').get(), db.collection('shopTx').get(), db.collection('shopSubs').get(),
    db.collection('shopAdj').get(), db.collection('shopCheckouts').get(), db.collection('shopFGift').get(), db.collection('founders').select().get(), euroRates(db),
    db.collection('shopGrant').get(), db.collection('shopFunnel').where('d', '>=', since31).get(),
    /* which Club perks members use (Club idea 17): small collections, one document per member and per day */
    db.collection('shopXGift').get(), db.collection('shopPerkUse').get(), db.collection('shopPerks').where('d', '>=', since31).get(),
    db.collection('shop').where('vip.until', '>', Date.now()).select().get()]);
  const all = q => q.docs.map(d => ({ id: d.id, ...d.data() }));
  const env = cfg.exists ? (cfg.get('env') === 'live' ? 'live' : cfg.get('env') || 'sandbox') : '';
  const out = shopSummary({ txs: all(tx), subs: all(sub), adjs: all(adj), cks: all(ck) }, Date.now(), env);
  /* the founders' thank-you gift: which pack each founder chose */
  out.fgift = founderGiftSummary(fg.docs.map(d => ({ uid: d.id, ...d.data() })), fw.docs.map(d => d.id), Date.now());
  /* the Christmas present: which pack each nation chose */
  out.xgift = xmasGiftSummary(xg.docs.map(d => ({ uid: d.id, ...d.data() })), Date.now());
  /* the funnel: Shop, drawer, checkout, paid (shop idea 22) */
  out.funnel = funnelSummary({ days: fn.docs.map(d => d.data()), cks: all(ck), txs: all(tx) }, Date.now(), env);
  /* the packs admins gave for free */
  out.given = grantSummary(gr.docs.map(d => ({ uid: d.id, p: d.get('p') })));
  out.perks = perkSummary({ uses: pu.docs.map(d => ({ uid: d.id, ...d.data() })), days: pd.docs.map(d => d.data()), members: pm.docs.map(d => d.id) }, Date.now());
  const uids = [...new Set([...out.recent.flatMap(r => [r.uid, r.payer]), ...out.fgift.recent.map(r => r.uid), ...out.xgift.recent.map(r => r.uid), ...out.given.recent.map(r => r.uid)].filter(Boolean))];
  const names = {}, [named, buyers] = await Promise.all([uids.length ? db.getAll(...uids.map(u => db.doc('nations/' + u)), { fieldMask: ['name'] }) : [], buyerRows(db, all(tx))]);
  for (const n of named) if (n.exists) names[n.id] = text(n.get('name'), 80);
  return { ...out, on: cfg.exists, names, timing: buyerTiming(all(tx), buyers), fx };
}
/* The page shows money in euro and Mexican peso: the ECB's rates (functions/shop-stats.js, parseEcb), fetched at most every
   six hours and kept in shopMeta/ecb, so when the ECB cannot be reached the last rates still serve (marked stale). With rates
   to fall back on it gets a second and a half, not six: the page waits for it. Null when there have never been any. */
async function euroRates(db) {
  const ref = db.doc('shopMeta/ecb'), s = await ref.get(), have = s.exists ? s.data() : null, now = Date.now();
  const out = (v, stale) => ({ date: v.date, rates: v.rates, at: v.at, ...(stale ? { stale: true } : {}) });
  if (have && have.rates && now - (Number(have.at) || 0) < 6 * 3600000) return out(have);
  try {
    const r = await fetch(ECB_URL, { signal: AbortSignal.timeout(have && have.rates ? 1500 : 6000) }), got = r.ok ? parseEcb(await r.text()) : null;
    if (got) { const v = { ...got, at: now }; await ref.set(v); return out(v); }
    console.warn('ecb rates: the answer held no rates', r.status);
  } catch (e) { console.warn('ecb rates:', e.message); }
  return have && have.rates ? out(have, true) : null;
}
async function setRegion(db, actor, data) {
  const target = id(data.reg), reason = text(data.reason, 300);
  if (!REGIONS.has(target) || typeof data.enabled !== 'boolean' || !reason) throw new HttpsError('invalid-argument', 'Choose a region, availability and a reason.');
  const mode = data.enabled ? 'enabled' : data.mode ?? 'maintenance';
  if (!['enabled', 'maintenance', 'coming_soon'].includes(mode) || (!data.enabled && mode === 'enabled')) throw new HttpsError('invalid-argument', 'Choose Maintenance or Coming soon.');
  const ref = db.doc('regionStatus/' + target), event = db.collection('adminAudit').doc();
  await db.runTransaction(async tx => {
    const previous = await tx.get(ref), before = previous.get('enabled') !== false;
    const beforeMode = before ? 'enabled' : previous.get('mode') === 'coming_soon' ? 'coming_soon' : 'maintenance';
    // Public availability contains no staff notes or actor identity; those belong to the private audit. Merged, so the
    // region keeps its mark as the default for newcomers (def, regionDefault) through a change of status.
    tx.set(ref, { enabled: data.enabled, mode, at: FieldValue.serverTimestamp() }, { merge: true });
    tx.create(event, { actor, action: data.enabled ? 'region_enabled' : 'region_disabled', target, reason, before, after: data.enabled, beforeMode, mode, outcome: 'completed', at: FieldValue.serverTimestamp() });
  });
  return { ok: true };
}
/* The region newcomers are shown first on the front page (game/edictum.html, hmDef; functions/home.js copies it into
   home/live): one regionStatus/<id> marked def, which every visitor already reads. reg '' clears it, and newcomers get
   the game's own (FIRST_REG). Only an open region: a closed one, or one coming soon with no status of its own, is refused. */
async function setDefaultRegion(db, actor, data) {
  const target = text(data.reg, 40);
  if (target && !REGIONS.has(target)) throw new HttpsError('invalid-argument', 'Choose a region.');
  // new visitors start there, and nobody founds a nation in the roleplay region (functions/roleplay-move.js rpGate)
  if (target === RP_REG) throw new HttpsError('failed-precondition', 'New visitors cannot start in the roleplay region.');
  const event = db.collection('adminAudit').doc();
  await db.runTransaction(async tx => {
    const marked = await tx.get(db.collection('regionStatus').where('def', '==', true));
    const ref = target ? db.doc('regionStatus/' + target) : null, cur = ref ? await tx.get(ref) : null;
    if (ref && regionClosed(cur, target)) throw new HttpsError('failed-precondition', 'Open the region before making it the default.');
    const before = marked.docs.map(d => d.id).join(',');
    for (const d of marked.docs) if (d.id !== target) tx.update(d.ref, { def: FieldValue.delete() });
    // a region with no status of its own yet gets a whole one: the rules read enabled from any that exists (regionEnabled)
    if (ref) tx.set(ref, cur.exists ? { def: true } : { def: true, enabled: true, mode: 'enabled', at: FieldValue.serverTimestamp() }, { merge: true });
    tx.create(event, { actor, action: 'region_default', target: target || '-', before: before || '-', after: target || '-', outcome: 'completed', at: FieldValue.serverTimestamp() });
  });
  return { ok: true, reg: target };
}
const AD_KEEP = 12 * 86400000;
async function adOff(db, reg, key, now, field = 'x', keep = AD_KEEP) {
  const ref = db.doc('press/' + reg);
  await db.runTransaction(async tx => {
    const s = await tx.get(ref), x = { ...(s.get(field) || {}) };
    for (const k of Object.keys(x)) if (!(Number(x[k]) > now - keep)) delete x[k];
    x[key] = now;
    tx.set(ref, { [field]: x }, { mergeFields: [field] });
  });
}
// a removed Flock peep stays struck out this long: its author's game drops it from their record when it next reads
// the list, and a peep older than this only shows inside an old quote
const FLK_KEEP = 180 * 86400000;
/* what a moderator may do through op 'moderate': the report queue, and since 18 December 2026 the players' help queries
   (never an emailed one, which is the Inbox's); an ambassador answers a help query and leaves closing it to staff.
   A moderator may do everything an ambassador may (test/role-parity.test.mjs) */
export const MOD_ACTIONS = ['delete_post', 'close_report', 'support_reply', 'support_answer', 'support_close', 'support_reopen', 'support_delete'];
export const AMB_ACTIONS = ['support_reply'];
/* How long a ban lasts, in days; 0 is until an admin lifts it (functions/bans.js explains how one is lifted). */
export const BAN_DAYS = [1, 3, 7, 30, 90, 0];
const banUntil = b => +b.get('until') || 0;
/* the nations they welcomed go back on the Mentor Desk's list (functions/mentors.js); the role is gone whether that works or not */
const leftDesk = (db, uid) => mtLeftDesk(db, uid).catch(e => console.warn('admin: freeing the newcomers failed:', e.message));
/* an admin appoints a moderator, or stands one down: the custom claim mod (the player's game sees it at the next load) and
   staff/<uid> {t, m: true}, which shows the other players the green Mod pill at once. A moderator is no longer an
   ambassador (setAmb): the moderator's powers hold the ambassador's */
async function setMod(db, actor, data) {
  const uid = id(data.uid), on = data.on === true;
  if (!uid) throw new HttpsError('invalid-argument', 'Choose a player.');
  let u;
  try { u = await getAuth().getUser(uid); } catch (e) { throw new HttpsError('not-found', 'No such player.'); }
  const claims = { ...(u.customClaims || {}) };
  if (on && claims.admin === true) throw new HttpsError('failed-precondition', 'That player is already an admin.');
  const wasAmb = on && claims.amb === true;
  if (on) { claims.mod = true; delete claims.amb; } else { delete claims.mod; delete claims.desk; }
  await getAuth().setCustomUserClaims(uid, claims);
  if (on) await db.doc('staff/' + uid).set({ t: Date.now(), m: true });
  else if (claims.admin !== true) await db.doc('staff/' + uid).delete();
  if (!on) await Promise.all([db.doc('deskStaff/' + uid).delete(), db.doc('deskView/' + uid).delete()]);
  if (wasAmb) await db.doc('ambassadors/' + uid).delete();
  if (!on) await leftDesk(db, uid);
  const nation = await db.doc('nations/' + uid).get();
  await db.collection('adminAudit').doc().set({ actor, action: on ? 'mod_appointed' : 'mod_removed', target: uid, ...(nation.exists ? { name: text(nation.get('name'), 80) } : {}),
    reason: on ? 'Appointed as moderator' : 'No longer a moderator', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { uid, mod: on };
}
/* an admin gives a moderator the bug desk (docs/bug-desk.md, part 3), or takes it away: the custom claim desk beside
   mod (firestore.rules isDesk; their game sees it at the next load) and deskStaff/<uid> {t, by}, which lists them among
   the desk's staff (its owner picker). Standing down as a moderator takes the desk too (setMod). */
async function setDesk(db, actor, data) {
  const uid = id(data.uid), on = data.on === true;
  if (!uid) throw new HttpsError('invalid-argument', 'Choose a moderator.');
  let u;
  try { u = await getAuth().getUser(uid); } catch (e) { throw new HttpsError('not-found', 'No such player.'); }
  const claims = { ...(u.customClaims || {}) };
  if (on && claims.mod !== true) throw new HttpsError('failed-precondition', claims.admin === true ? 'Admins have the bug desk already.' : 'Only a moderator can be given the bug desk.');
  if (on) claims.desk = true; else delete claims.desk;
  await getAuth().setCustomUserClaims(uid, claims);
  if (on) await db.doc('deskStaff/' + uid).set({ t: Date.now(), by: actor });
  else await Promise.all([db.doc('deskStaff/' + uid).delete(), db.doc('deskView/' + uid).delete()]);
  const nation = await db.doc('nations/' + uid).get();
  await db.collection('adminAudit').doc().set({ actor, action: on ? 'desk_given' : 'desk_taken', target: uid, ...(nation.exists ? { name: text(nation.get('name'), 80) } : {}),
    reason: on ? 'Given the bug desk' : 'The bug desk taken away', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { uid, desk: on };
}
/* an admin appoints an Edictum Ambassador, or stands one down: the custom claim amb (their game sees it at the next load)
   and ambassadors/<uid> {t}, which shows every player the blue Ambassador pill at once. An ambassador may only silence
   players in the chats (functions/regionchat.js, rcMute): no portal, no console, no deleting. Staff are not appointed */
async function setAmb(db, actor, data) {
  const uid = id(data.uid), on = data.on === true;
  let u;
  try { u = await getAuth().getUser(uid); } catch (e) { throw new HttpsError('not-found', 'No such player.'); }
  const claims = { ...(u.customClaims || {}) };
  if (on && (claims.admin === true || claims.mod === true)) throw new HttpsError('failed-precondition', 'That player is already Edictum staff.');
  if (on) claims.amb = true; else delete claims.amb;
  await getAuth().setCustomUserClaims(uid, claims);
  if (on) await db.doc('ambassadors/' + uid).set({ t: Date.now() });
  else { await db.doc('ambassadors/' + uid).delete(); await leftDesk(db, uid); }
  const nation = await db.doc('nations/' + uid).get();
  await db.collection('adminAudit').doc().set({ actor, action: on ? 'amb_appointed' : 'amb_removed', target: uid, ...(nation.exists ? { name: text(nation.get('name'), 80) } : {}),
    reason: on ? 'Appointed as ambassador' : 'No longer an ambassador', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { uid, amb: on };
}
/* GIFs in the chats (functions/gifs.js): an admin pastes the GIPHY API key and chooses the rating (G, or PG) on the admin
   portal's Region chats page. The key is kept in authConfig/giphy, which only the server reads; whether GIFs are on goes
   to home/gifs, which every game reads. A new key is tried once on GIPHY before it is kept, so a mistyped one is caught
   here. Switching GIFs off keeps the key, so switching them on again needs no new one. Never returned: the page sees
   the key's last four characters. The audit log notes each change, without the key. */
async function gifCfgRead(db) {
  const s = await db.doc('authConfig/giphy').get(), d = s.exists ? s.data() : {}, key = typeof d.key === 'string' ? d.key : '';
  return { on: !!key && d.off !== true, has: !!key, tail: key ? key.slice(-4) : '', rating: GIF_RATINGS.includes(d.rating) ? d.rating : 'pg', at: Number(d.at) || 0 };
}
async function gifKeySet(db, actor, data) {
  const ref = db.doc('authConfig/giphy'), s = await ref.get(), was = s.exists ? s.data() : {}, now = Date.now();
  const old = typeof was.key === 'string' ? was.key : '', off = data.off === true;
  const rating = GIF_RATINGS.includes(data.rating) ? data.rating : GIF_RATINGS.includes(was.rating) ? was.rating : 'pg';
  const typed = !off && typeof data.key === 'string' ? data.key.trim() : '', key = typed || old;
  if (!off && !/^[A-Za-z0-9]{8,64}$/.test(key)) throw new HttpsError('invalid-argument', typed ? 'That does not look like a GIPHY API key: paste the key from your GIPHY dashboard (letters and numbers only).' : 'Paste the API key from your GIPHY dashboard first.');
  /* in the emulators only, the tests' stand-in for GIPHY: sent, or kept from before */
  const emu = process.env.FUNCTIONS_EMULATOR === 'true', isBase = v => typeof v === 'string' && /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(v);
  const base = emu && isBase(data.base) ? data.base : emu && isBase(was.base) ? was.base : '';
  if (typed) {
    let res = null;
    try { res = await fetch((base || GIF_BASE) + '/v1/gifs/trending?' + new URLSearchParams({ api_key: key, limit: '1', rating }), { signal: AbortSignal.timeout(8000) }); } catch (e) { res = null; }
    if (res && (res.status === 401 || res.status === 403)) throw new HttpsError('failed-precondition', 'GIPHY did not accept that key. Check it on your GIPHY dashboard and paste it again.', { code: 'gif_key' });
    if (!res || !res.ok && res.status !== 429) throw new HttpsError('unavailable', 'GIPHY could not be reached to check the key. Try again in a minute.', { code: 'gif_down' });
  }
  await ref.set({ key, rating, off, at: now, by: actor, ...(base ? { base } : {}) });
  await db.doc('home/gifs').set({ on: !!key && !off, at: now });
  /* this instance's copy of the settings (gifs.js); others read them again within a minute */
  gifCfgReset();
  const action = off ? 'gifs_off' : typed ? 'gifs_key' : was.off === true ? 'gifs_on' : 'gifs_rating';
  await db.collection('adminAudit').doc().set({ actor, action, target: 'giphy', reason: off ? 'GIFs switched off in the chats (the key is kept)' : (typed ? 'GIPHY key set (…' + key.slice(-4) + '), ' : action === 'gifs_on' ? 'GIFs switched on again, ' : '') + 'rating ' + rating.toUpperCase(), outcome: 'completed', at: FieldValue.serverTimestamp() });
  return gifCfgRead(db);
}
/* an admin names a Wiki Administrator, or stands one down (5 Dec 2026): a player who looks after the players' Edictum
   Wiki (edictum.fandom.com). It is a title and nothing more: no claim, no power in the game, so it goes with any other
   role (an admin, a moderator or an ambassador may be one too). wikiAdmins/<uid> {t} shows every player the silver
   Wiki Admin pill at once; with more than one role, the name takes the colour of the highest (admin, moderator, wiki
   administrator, ambassador) and every role's pill shows */
async function setWiki(db, actor, data) {
  const uid = id(data.uid), on = data.on === true;
  if (!uid) throw new HttpsError('invalid-argument', 'Choose a player.');
  try { await getAuth().getUser(uid); } catch (e) { throw new HttpsError('not-found', 'No such player.'); }
  if (on) await db.doc('wikiAdmins/' + uid).set({ t: Date.now() });
  else await db.doc('wikiAdmins/' + uid).delete();
  const nation = await db.doc('nations/' + uid).get();
  await db.collection('adminAudit').doc().set({ actor, action: on ? 'wiki_appointed' : 'wiki_removed', target: uid, ...(nation.exists ? { name: text(nation.get('name'), 80) } : {}),
    reason: on ? 'Appointed as wiki administrator' : 'No longer a wiki administrator', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { uid, wiki: on };
}
/* The ambassadors' notes (functions/ambassador.js, ambPass): what an ambassador saw and could not act on, waiting
   for a moderator ahead of the ordinary reports. Staff read them and say what became of each one; the ambassador
   reads that answer on their own desk. Nothing here acts on a player: a moderator still decides and acts as usual. */
const AMB_NOTE_STATES = ['read', 'done', 'dropped'];
async function ambNotesList(db) {
  const [open, recent] = await Promise.all([
    db.collection('ambNotes').where('state', '==', 'waiting').orderBy('t', 'asc').limit(60).get(),
    db.collection('ambNotes').orderBy('t', 'desc').limit(40).get()]);
  const row = d => ({ id: d.id, by: d.get('by') || '', nm: text(d.get('nm'), 80), kind: text(d.get('kind'), 20),
    x: text(d.get('x'), 600), target: d.get('target') || '', name: text(d.get('name'), 80), reg: text(d.get('reg'), 40),
    line: text(d.get('line'), 40), topic: text(d.get('topic'), 40), rep: text(d.get('rep'), 40), up: text(d.get('up'), 40), t: +d.get('t') || 0,
    state: text(d.get('state'), 20) || 'waiting', said: text(d.get('said'), 300), at: +d.get('at') || 0,
    /* a line an ambassador held (functions/regionchat.js rcHold): its words, and the rcHeld record a moderator releases */
    ...(d.get('held') ? { held: text(d.get('held'), 80), lx: text(d.get('lx'), 300) } : {}) });
  const seen = new Set(open.docs.map(d => d.id));
  return { at: Date.now(), waiting: open.docs.map(row), recent: recent.docs.filter(d => !seen.has(d.id)).map(row) };
}
async function ambNoteAct(db, actor, data) {
  const id = text(data.id, 40), state = AMB_NOTE_STATES.includes(data.state) ? data.state : '';
  const said = text(data.said, 300);
  if (!id || !state) throw new HttpsError('invalid-argument', 'Choose a note and what became of it.');
  const ref = db.doc('ambNotes/' + id), s = await ref.get();
  if (!s.exists) throw new HttpsError('not-found', 'That note is no longer there.');
  /* a held line is put back or deleted first (functions/regionchat.js rcRelease), which settles its note: settling the
     note alone would leave the line blank for good */
  if (s.get('kind') === 'held' && state !== 'read' && typeof s.get('held') === 'string' && (await db.doc('rcHeld/' + s.get('held')).get()).exists)
    throw new HttpsError('failed-precondition', 'Put the line back or delete it first: that settles the note.');
  const b = db.batch();
  b.set(ref, { state, at: Date.now(), by2: actor, ...(said ? { said } : {}) }, { merge: true });
  b.create(db.collection('adminAudit').doc(), { actor, action: 'amb_note_' + state, outcome: 'completed', at: FieldValue.serverTimestamp(),
    ...(s.get('target') ? { target: s.get('target'), name: text(s.get('name'), 80) } : {}), note: id,
    reason: said || 'An ambassador’s note was handled' });
  await b.commit();
  return { id, state };
}
async function modsList(db) {
  const [qs, desk] = await Promise.all([db.collection('staff').where('m', '==', true).get(), db.collection('deskStaff').get()]);
  const onDesk = new Set(desk.docs.map(d => d.id));
  const rows = await Promise.all(qs.docs.map(async d => { const n = await db.doc('nations/' + d.id).get(); return { uid: d.id, name: text(n.get('name'), 80), reg: text(n.get('reg'), 40), t: +d.get('t') || 0, desk: onDesk.has(d.id) }; }));
  return { mods: rows };
}
/* role: '' for an admin; 'mod' or 'amb' for staff below, whose help-query replies are marked as theirs */
async function mutate(db, actor, data, role = '') {
  const action = text(data.action, 40), target = id(data.target), reason = text(data.reason, 300) || 'Admin console action';
  const allowed = ['hide', 'rename', 'unhide', 'remove', 'ban', 'unban', 'delete_post', 'close_report', 'press_reset', 'support_reply', 'support_answer', 'support_close', 'support_reopen', 'support_delete'];
  if (!allowed.includes(action)) throw new HttpsError('invalid-argument', 'Unknown admin action.');
  if (['hide', 'rename', 'remove', 'ban'].includes(action) && target === actor) throw new HttpsError('failed-precondition', 'You cannot moderate your own account.');
  /* how long a ban lasts: a whole number of days from the list, or 0 for until an admin lifts it */
  const days = action === 'ban' && Number.isInteger(data.days) && BAN_DAYS.includes(data.days) ? data.days : 0;
  /* the term goes in a field of its own: `reason` stays the words the player was told, which the log is read for */
  const event = db.collection('adminAudit').doc();
  const common = { actor, action, target, reason, operation: event.id, ...(action === 'ban' ? { days } : {}) };
  // Record intent before a multi-document cleanup, and its outcome separately, so a partial failure is visible.
  await event.create({ ...common, outcome: 'started', at: FieldValue.serverTimestamp() });
  try {
    const nation = await db.doc('nations/' + target).get(), name = text(nation.get('name'), 80) || text(data.name, 80);
    const now = Date.now();
    if (action === 'hide') await db.doc('mod/' + target).set({ hidden: true, note: reason, name, t: now, by: actor });
    // A forced rename hides the nation until its player saves it under a name other than this one; the game asks
    // functions/civic.js ('renamed') to check that and show the nation again.
    if (action === 'rename') {
      if (!nation.exists) throw new HttpsError('failed-precondition', 'This player has no nation to rename.');
      await db.doc('mod/' + target).set({ hidden: true, rename: true, note: reason, name, t: now, by: actor });
    }
    if (action === 'unhide') await db.doc('mod/' + target).delete();
    if (action === 'unban') {
      await db.doc('bans/' + target).delete();
      const marks = await db.collection('banIds').where('u', '==', target).get();
      if (!marks.empty) { const b = db.batch(); marks.docs.forEach(d => b.delete(d.ref)); await b.commit(); }
    }
    if (action === 'remove' || action === 'ban') {
      // Publish the ban/tombstone together with removal; open browsers follow the tombstone.
      const b = db.batch();
      b.set(db.doc('mod/' + target), { hidden: false, removed: now, note: reason, name, t: now, by: actor });
      if (action === 'ban') {
        b.set(db.doc('bans/' + target), { note: reason, name, t: now, by: actor, ...(days ? { until: now + days * 86400000 } : {}) });
        // the sign-ins it uses (functions/eligibility.js, identityHashes), so a new account on them is banned too
        for (const h of await banMarks(target)) b.set(db.doc('banIds/' + h), { u: target, t: now });
      }
      // and the size it last saved at (functions/civic.js, createCap): a nation founded again starts afresh
      b.set(db.doc('accountIdentity/' + target), { hw: FieldValue.delete() }, { merge: true });
      ['nations', 'nationx', 'nationp', 'summaries', 'space'].forEach(c => b.delete(db.doc(c + '/' + target)));
      await b.commit();
      await alDrop(db, target);
      await trDrop(db, target);
      await bdDrop(db, target);
      await jvDrop(db, target);
      await gwDrop(db, target);
      await rdForget(db, target);
      const chat = await db.collectionGroup('chat').where('a', '==', target).get();
      if (!chat.empty) { const w = db.bulkWriter(); await Promise.all([Promise.all(chat.docs.map(d => w.delete(d.ref))), w.close()]); }
      const [posts, reports] = await Promise.all([db.collectionGroup('posts').where('a', '==', target).get(), db.collection('reports').where('target', '==', target).get()]);
      const writer = db.bulkWriter(), writes = posts.docs.concat(reports.docs).map(d => writer.delete(d.ref)); await Promise.all([Promise.all(writes), writer.close()]);
      await rmbForget(db, target, REGIONS);
      await cbForget(db, target);
      await alForgetReactions(db, target);
      await faForget(db, target);
    await rcForget(db, target, REGIONS);
      await fcForget(db, target);
      await ctForget(db, target).catch(() => {});
      await ppForget(db, target).catch(() => {});
      // the pictures it uploaded for its flag (functions/flagup.js): removed, so they cannot come back on another account
      await fuStrike(db, target, actor, reason).catch(e => console.error('flag uploads of', target, e.message));
    }
    // a reported comment on development news is news:<post>:<comment>; anything else is a region board post
    const news = action === 'delete_post' && /^news:([A-Za-z0-9]{20}):([A-Za-z0-9]{20})$/.exec(target);
    if (news) await db.doc('devnews/' + news[1] + '/posts/' + news[2]).delete();
    // and a Community Board post is cb:<region>:<topic>[:<reply>] (functions/board.js keeps the counts right)
    const cb = action === 'delete_post' && /^cb:([a-z]{2,40}):([A-Za-z0-9]{20})(?::([A-Za-z0-9]{20}))?$/.exec(target);
    if (cb) await cbDelete(db, { uid: actor, admin: true }, { reg: cb[1], topic: cb[2], ...(cb[3] ? { reply: cb[3] } : {}), reason }, new Set([cb[1]]));
    // a line of a region chat is rc:<region>:<line> (functions/regionchat.js), of a shared chat rc:world:<line> or
    // rc:fr:<line>, with the picture it may carry; the audit entry below keeps who removed it
    const rc = action === 'delete_post' && /^rc:([a-z]{2,40}):([A-Za-z0-9]{20})$/.exec(target);
    // a post of two alliances' diplomatic relations (functions/diplomacy.js): a line of their shared channel
    // fa:<relationship>:<line>, a forum topic fat:<relationship>:<topic>, a reply far:<relationship>:<topic>:<reply>, a
    // joint communique facq:<communique> (hidden from their pages, kept for the record)
    const fa = action === 'delete_post' && /^(fa|fat|far|facq):/.test(target);
    if (fa) await faModDelete(db, actor, target, reason, false);
    if (rc) {
      if (!REGIONS.has(rc[1]) && !rcShared(rc[1])) throw new HttpsError('invalid-argument', 'Choose a region.');
      const b = db.batch();
      b.delete(db.doc('rchat/' + rc[1] + '/chat/' + rc[2])); b.delete(db.doc('rcimg/' + rc[1] + '/chat/' + rc[2]));
      await b.commit();
    }
    // a classified advertisement in the region's newspaper is ad:<region>:<player>:<ad>. It lives in the player's own
    // record, which only their game writes, so it is struck out in press/<region>.x, which every reader of the paper
    // follows; entries older than the longest an advertisement is kept (12 days) go at the same time
    const ad = action === 'delete_post' && !cb && !news && !rc && /^ad:([a-z]{2,40}):([\w-]{1,128}):([a-z0-9]{1,12})$/.exec(target);
    // a leader's Flock peep is flk:<player>:<time>, also in the player's own record: struck out in press/<region>.fk
    const flk = action === 'delete_post' && !cb && !news && !rc && !ad && /^flk:([\w-]{1,128}):(\d{10,16})$/.exec(target);
    if (ad) {
      if (!REGIONS.has(ad[1])) throw new HttpsError('invalid-argument', 'Choose a region.');
      await adOff(db, ad[1], ad[2] + '_' + ad[3], now);
    } else if (flk) {
      if (!REGIONS.has(text(data.reg))) throw new HttpsError('invalid-argument', 'Choose a region.');
      await adOff(db, text(data.reg), flk[1] + '_' + flk[2], now, 'fk', FLK_KEEP);
    } else if (action === 'delete_post' && !news && !cb && !rc && !fa) { if (!REGIONS.has(text(data.reg))) throw new HttpsError('invalid-argument', 'Choose a region.'); await db.doc('boards/' + data.reg + '/posts/' + target).delete(); }
    if (action === 'close_report') await db.doc('reports/' + target).delete();
    // the newspaper's name and motto as a Delegate chose them (functions/civic.js, paper): back to the paper's own
    if (action === 'press_reset') {
      if (!REGIONS.has(target)) throw new HttpsError('invalid-argument', 'Choose a region.');
      await db.doc('press/' + target).set({ nm: '', mo: '', by: FieldValue.delete(), bn: FieldValue.delete(), t: now }, { merge: true });
    }
    // a reply keeps the ticket open (the player's turn); an answer closes it (functions/support.js). An emailed ticket's
    // reply, and one to a player who gave an address (unless mail is false), is emailed first (functions/mail-in.js);
    // deleting with block stops the sender's later mail
    if (action.startsWith('support_')) {
      const said = action === 'support_reply' || action === 'support_answer';
      if (action === 'support_delete' && data.block === true) await supportBlock(db, actor, target);
      const sent = said ? await supportMail(db, target, data.reply, data.mail !== false) : null;
      await supportAdmin(db, actor, action, target, data.reply, sent, role);
    }
    if (text(data.report)) await db.doc('reports/' + id(data.report)).delete();
    await db.collection('adminAudit').add({ ...common, name, outcome: 'completed', at: FieldValue.serverTimestamp() });
    kept(db).directoryAt = 0;
    return { ok: true };
  } catch (e) {
    await db.collection('adminAudit').add({ ...common, outcome: 'failed', error: text(e.code || 'unknown', 64), at: FieldValue.serverTimestamp() });
    throw e;
  }
}
/* The watchlist: players the staff follow, watch/{uid} {by, at, why, base}, base being their nation as it was when
   they were added, to compare with now. Read and written only here (the rules refuse every client), each change in the
   audit log, and deleted with the player's account (functions/accounts.js). The alerts job reports what they do. */
const watchState = s => s.exists ? { at: s.get('at') || 0, by: s.get('by') || '', why: s.get('why') || '' } : null;
const glance = r => r ? { name: r.name, reg: r.reg, pop: r.pop, cities: r.cities, claims: r.claims, dec: r.dec, t: r.t } : null;
async function watchOp(db, actor, data) {
  const action = text(data.action, 10), now = Date.now();
  if (action === 'add' || action === 'remove') {
    const target = id(data.uid), why = text(data.why, 200), ref = db.doc('watch/' + target), event = db.collection('adminAudit').doc();
    if (action === 'add' && !why) throw new HttpsError('invalid-argument', 'Say why you are watching this player.');
    const [n, x] = await db.getAll(db.doc('nations/' + target), db.doc('nationx/' + target));
    const r = n.exists ? nationRow(target, n.data(), x.exists ? x.data() : null, now) : null;
    await db.runTransaction(async tx => {
      if (action === 'add') tx.set(ref, { by: actor, at: now, why, base: glance(r) }); else tx.delete(ref);
      tx.create(event, { actor, action: action === 'add' ? 'watch_added' : 'watch_removed', target, reason: why || 'Taken off the watchlist', ...(r?.name ? { name: r.name } : {}),
        operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
    });
    return { watch: action === 'add' ? { at: now, by: actor, why } : null };
  }
  /* the list: each player now beside when they were added, their open reports, and what they did in the last week */
  const qs = await db.collection('watch').orderBy('at', 'desc').limit(200).get(), uids = qs.docs.map(d => d.id);
  const [on, halves, reports] = await Promise.all([online(db), uids.length ? db.getAll(...uids.flatMap(u => [db.doc('nations/' + u), db.doc('nationx/' + u)])) : [],
    Promise.all(uids.map(u => db.collection('reports').where('target', '==', u).count().get().then(s => s.data().count, () => null)))]);
  const rows = qs.docs.map((d, i) => {
    const n = halves[2 * i], x = halves[2 * i + 1], r = n.exists ? nationRow(d.id, n.data(), x.exists ? x.data() : null, now) : null;
    return { uid: d.id, why: d.get('why') || '', by: d.get('by') || '', at: d.get('at') || 0, base: d.get('base') || null, now: glance(r), eng: r?.eng || null, on: on.has(d.id), reports: reports[i] };
  });
  const recent = uids.length ? (await feed(db, { span: 'd7', uids })).events.slice(0, 150) : [];
  return { at: now, rows, recent };
}
/* Staff alerts (functions/alerts.js files them from the alerts job): the latest, how many are unseen, the thresholds
   (adminCfg/alerts) and how the job last ran (alertState/run). */
async function alertsOp(db, actor, data) {
  const action = text(data.action, 10) || 'list';
  const unseen = () => db.collection('adminAlerts').where('seen', '==', false).count().get().then(s => s.data().count, () => 0);
  if (action === 'count') return { unseen: await unseen() };
  if (action === 'seen') {
    const ids = Array.isArray(data.ids) ? data.ids.map(v => text(v, 300)).filter(v => v && !v.includes('/')).slice(0, 300) : null;
    const docs = ids ? (ids.length ? await db.getAll(...ids.map(i => db.doc('adminAlerts/' + i))) : []).filter(d => d.exists)
      : (await db.collection('adminAlerts').where('seen', '==', false).limit(450).get()).docs;
    for (let i = 0; i < docs.length; i += 450) { const b = db.batch(); docs.slice(i, i + 450).forEach(d => b.update(d.ref, { seen: true })); await b.commit(); }
    return { marked: docs.length, unseen: await unseen() };
  }
  const cfgRef = db.doc('adminCfg/alerts');
  if (action === 'cfg') {
    const before = await cfgRef.get(), cfg = alertConfig({ ...(before.exists ? before.data() : {}), ...(data.cfg && typeof data.cfg === 'object' ? data.cfg : {}) });
    const event = db.collection('adminAudit').doc();
    await db.runTransaction(async tx => {
      tx.set(cfgRef, cfg);
      tx.create(event, { actor, action: 'alerts_config', target: 'alerts', reason: Object.entries(cfg).map(([k, v]) => k + ' ' + v).join(', ').slice(0, 300), operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
    });
    return { cfg };
  }
  const [qs, cfg, st, n] = await Promise.all([db.collection('adminAlerts').orderBy('t', 'desc').limit(150).get(), cfgRef.get(), db.doc('alertState/run').get(), unseen()]);
  return { alerts: qs.docs.map(d => ({ id: d.id, ...d.data() })), unseen: n, cfg: alertConfig(cfg.exists ? cfg.data() : null), defaults: ALERT_DEFAULTS,
    run: st.exists ? { at: st.get('at') || 0, discord: st.get('discord') || '', filed: st.get('filed') || 0 } : null };
}
/* The Live feed (functions/feed.js) and how many play now */
async function feedOp(db, data) {
  const span = SPANS[text(data.span, 4)] ? text(data.span, 4) : 'h6', reg = text(data.reg, 40);
  if (reg && !REGIONS.has(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
  const known = new Set(Object.values(GROUP)), groups = Array.isArray(data.groups) ? data.groups.map(g => text(g, 12)).filter(g => known.has(g)) : null;
  const [d, on] = await Promise.all([feed(db, { span, reg, groups, refresh: data.refresh === true }), online(db, data.refresh === true)]);
  return { ...d, online: on.size };
}
/* Letters between players (letters/, written by the game, kept a year): who a player writes to, and one
   conversation in full. Every look is an adminAudit event; reading a conversation needs a stated reason, which the
   audit keeps. The player is not told. */
const LT_LIST = 1000, LT_THREAD = 300;
async function lettersOp(db, actor, data) {
  const uid = id(data.uid), other = data.with ? id(data.with) : '', event = db.collection('adminAudit').doc();
  const name = text((await db.doc('nations/' + uid).get()).get('name'), 80);
  if (!other) {
    const [out, inn] = await Promise.all([
      db.collection('letters').where('by', '==', uid).select('to', 't').limit(LT_LIST).get(),
      db.collection('letters').where('to', '==', uid).select('by', 't').limit(LT_LIST).get()]);
    const per = new Map(), add = (w, t, dir) => { const c = per.get(w) || { uid: w, sent: 0, got: 0, last: 0 }; c[dir]++; if (t > c.last) c.last = t; per.set(w, c); };
    for (const d of out.docs) add(d.get('to'), +d.get('t') || 0, 'sent');
    for (const d of inn.docs) add(d.get('by'), +d.get('t') || 0, 'got');
    const ids = [...per.keys()], ns = ids.length ? await db.getAll(...ids.map(u => db.doc('nations/' + u)), { fieldMask: ['name', 'reg'] }) : [];
    for (const n of ns) { const c = per.get(n.id); c.name = text(n.get('name'), 80) || ''; c.reg = text(n.get('reg'), 40) || ''; }
    await event.create({ actor, action: 'letters_listed', target: uid, reason: ids.length + ' correspondents', ...(name ? { name } : {}), operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { uid, limited: out.size === LT_LIST || inn.size === LT_LIST, people: [...per.values()].sort((a, b) => b.last - a.last) };
  }
  const reason = text(data.reason, 300);
  if (reason.length < 5) throw new HttpsError('invalid-argument', 'Say why you are reading this conversation (at least 5 characters). The reason is kept in the audit log.');
  const [a, b] = await Promise.all([
    db.collection('letters').where('by', '==', uid).where('to', '==', other).limit(LT_THREAD).get(),
    db.collection('letters').where('by', '==', other).where('to', '==', uid).limit(LT_THREAD).get()]);
  const letters = [...a.docs, ...b.docs].map(d => ({ id: d.id, by: d.get('by'), to: d.get('to'), x: text(d.get('x'), 2500), t: +d.get('t') || 0, ...(d.get('g') ? { g: true } : {}) }))
    .sort((p, q) => p.t - q.t).slice(-LT_THREAD);
  const otherName = text((await db.doc('nations/' + other).get()).get('name'), 80);
  await event.create({ actor, action: 'letters_read', target: uid, with: other, reason, ...(name ? { name } : {}), operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { uid, with: other, name, otherName, limited: a.size === LT_THREAD || b.size === LT_THREAD, letters };
}
/* Alliances page: every alliance in every region, and (op alChat) one alliance's members' channel, read by an admin
   and kept in the audit log */
async function alliancesList(db) {
  const qs = await db.collection('alliances').select('reg', 'name', 'mo', 'ty', 'acc', 't', 'ld', 'mem', 'npc', 'xp', 'rel').limit(2000).get();
  const uids = [...new Set(qs.docs.flatMap(d => Object.keys(d.get('mem') || {})))].filter(u => /^[\w-]{1,128}$/.test(u));
  const names = {};
  for (let i = 0; i < uids.length; i += 300) for (const n of await db.getAll(...uids.slice(i, i + 300).map(u => db.doc('nations/' + u)), { fieldMask: ['name'] })) if (n.exists) names[n.id] = text(n.get('name'), 80);
  const rows = qs.docs.map(d => {
    const mem = d.get('mem') || {}, rel = d.get('rel') || {};
    return { aid: d.id, reg: text(d.get('reg'), 40), name: text(d.get('name'), 80), mo: text(d.get('mo'), 120), ty: text(d.get('ty'), 24), acc: text(d.get('acc'), 24),
      t: +d.get('t') || 0, ld: d.get('ld') || '', xp: +d.get('xp') || 0, npc: Object.keys(d.get('npc') || {}).length,
      mem: Object.entries(mem).map(([u, m]) => ({ uid: u, name: names[u] || '', r: u === d.get('ld') ? 'ld' : m && m.r === 'o' ? 'o' : 'm', t: +(m && m.t) || 0 })),
      pacts: Object.values(rel).filter(r => r && r.k === 'pact' && (r.st === 'active' || r.st === 'ending')).length,
      rivals: Object.values(rel).filter(r => r && r.k === 'rival').length };
  });
  return { at: Date.now(), alliances: rows };
}
async function allianceChat(db, actor, data) {
  const aid = id(data.aid), A = await db.doc('alliances/' + aid).get();
  if (!A.exists) throw new HttpsError('not-found', 'That alliance no longer exists.');
  const qs = await db.collection('alliances/' + aid + '/chat').orderBy('t', 'desc').limit(300).get();
  const posts = qs.docs.map(d => ({ id: d.id, a: d.get('a') || '', nm: text(d.get('nm'), 80), x: text(d.get('x'), 1200), t: +d.get('t') || 0 })).reverse();
  await db.collection('adminAudit').doc().set({ actor, action: 'alliance_chat_read', target: aid, name: text(A.get('name'), 80), outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { aid, name: text(A.get('name'), 80), limited: qs.size === 300, posts };
}
/* ───────── the console below an admin (18 December 2026) ─────────
   AMB_CONSOLE_OPS: an ambassador's (the portal's Ambassador's desk pages are functions/ambassador.js's): help queries to
   answer without the player's address, their region's reports, a nation's public side, who is online, the fading and
   the dissolved, the Council and the flag uploads, all read-only but the help reply. MOD_CONSOLE_OPS: a moderator's,
   every ambassador op and more: the case file, the ambassadors' notes, clearing Council words, the flag uploads'
   verdicts, the statistics and the release train, read-only. CONSOLE_READS: what an admin's preview of either may run */
export const AMB_CONSOLE_OPS = ['moderate', 'helpList', 'ambReports', 'search', 'player', 'online', 'onlineRange', 'fading', 'gone', 'wacAdmin', 'flagUps'];
export const MOD_CONSOLE_OPS = [...AMB_CONSOLE_OPS, 'note', 'ambNotes', 'ambNote', 'wacMod', 'flagUp', 'stats', 'statsNation', 'deployOps', 'rpList', 'rpAct'];
export const CONSOLE_READS = ['helpList', 'ambReports', 'search', 'player', 'online', 'onlineRange', 'fading', 'gone', 'wacAdmin', 'flagUps', 'ambNotes', 'stats', 'statsNation', 'deployOps', 'rpList'];
export async function staffConsole(db, actor, d, role, preview) {
  const ops = role === 'mod' ? MOD_CONSOLE_OPS : AMB_CONSOLE_OPS;
  if (!ops.includes(d.op)) throw new HttpsError('permission-denied', role === 'amb' ? 'Ambassadors cannot do that in the portal.' : 'Only Edictum admins can do that.');
  if (preview && !CONSOLE_READS.includes(d.op)) throw new HttpsError('permission-denied', `The ${role === 'mod' ? 'moderator' : 'ambassador'} preview is read-only.`);
  switch (d.op) {
    case 'moderate': {
      const action = text(d.action, 40);
      if (!(role === 'mod' ? MOD_ACTIONS : AMB_ACTIONS).includes(action)) throw new HttpsError('permission-denied', role === 'amb' ? 'An ambassador answers a help query; a moderator closes it.' : 'Only Edictum admins can do that.');
      /* a help query by email is the Inbox's, with the sender's address on it: an admin's alone */
      if (action.startsWith('support_')) {
        const t = await db.doc('support/' + id(d.target)).get();
        if (t.exists && t.get('src') === 'mail') throw new HttpsError('permission-denied', 'An emailed ticket is answered by an admin from the Inbox.');
      }
      /* what rides along with an action is the role's too: a report closed with a removed post is a moderator's, and
         blocking a sender's address (support_delete with block) is the Inbox's, an admin's. An ambassador's reply is
         not emailed: the player reads it in the game */
      const { report, block, ...rest } = d;
      const data = { ...rest, ...(role === 'mod' && !action.startsWith('support_') && report ? { report } : {}), ...(role === 'amb' ? { mail: false } : {}) };
      return mutate(db, actor, data, role);
    }
    case 'helpList': return supportStaffList(db);
    case 'ambReports': return ambReports(db, actor, d, role);
    case 'search': { const r = await players(db, { ...d, refresh: false }); return role === 'amb' ? { ...r, players: (r.players || []).map(({ eng, ...p }) => p) } : r; }
    case 'player': return role === 'mod' ? modPlayer(db, id(d.uid)) : ambPlayer(db, id(d.uid));
    /* who is online, without what they bought (the Founder and Club marks are an admin's) */
    case 'online': { const o = await onlinePlayers(db); return { ...o, players: o.players.map(({ fd, cl, ...p }) => p) }; }
    case 'onlineRange': return onlineSpan(db, d);
    case 'fading': return fadingList(db);
    case 'rpList': return rpList(db);
    case 'rpAct': return rpAct(db, actor, d, role);
    case 'gone': return goneList(db);
    case 'wacAdmin': return councilAdmin(db, actor, d, role);
    case 'flagUps': return flagUpAdmin(db, actor, d);
    case 'note': if (text(d.action, 8) === 'drop') throw new HttpsError('permission-denied', 'Only Edictum admins can drop a note.'); return note(db, actor, d);
    case 'ambNotes': return ambNotesList(db);
    case 'ambNote': return ambNoteAct(db, actor, d);
    case 'wacMod': return councilAdmin(db, actor, d, 'mod');
    case 'flagUp': return flagUpAdmin(db, actor, d);
    /* the statistics, read-only: counting again from scratch is an admin's (it reads every account) */
    case 'stats': return stats(db, { ...d, refresh: false, stale: true });
    case 'statsNation': return statsNation(db, d);
    /* the release train, read-only: departing, suspending, resuming and syncing are an admin's */
    case 'deployOps': if (text(d.action, 20) !== 'status') throw new HttpsError('permission-denied', 'Only Edictum admins can run the release train.');
      return deployOpsAdmin(db, actor, d, { token: TRAIN_TOKEN ? TRAIN_TOKEN.value() : '' });
  }
  throw new HttpsError('permission-denied', 'Only Edictum admins can use the console.');
}
/* the reports filed in an ambassador's region (their nation's), newest first, to read and pass on with a note; a
   moderator's reach is every region (they read reports/ directly) */
async function ambReports(db, actor, d, role) {
  let reg = text(d.reg, 40);
  if (role === 'amb' || !REGIONS.has(reg)) { const n = await db.doc('summaries/' + actor).get(); reg = text(n.get('reg'), 40); }
  if (!REGIONS.has(reg)) return { reg: '', reports: [] };
  const qs = await db.collection('reports').where('reg', '==', reg).limit(100).get();
  return { reg, reports: qs.docs.map(r => ({ id: r.id, by: text(r.get('by'), 128), kind: text(r.get('kind'), 12), target: text(r.get('target'), 128), post: text(r.get('post'), 200),
    reg, reason: text(r.get('reason'), 20), note: text(r.get('note'), 300), name: text(r.get('name'), 160), x: text(r.get('x'), 2000), t: ms(r.get('t')) || Number(r.get('t')) || 0 }))
    .sort((a, b) => b.t - a.t) };
}
/* run in its caller's context (functions/db.js): a Forbidden Reach test account's call reads and writes the Reach's
   own database, anyone else's (default) */
/* secrets: the release train's GitHub token, for Deployment Operations' controls, only where the bell is on (train-bell.js) */
export const adminConsole = onCall({ region: 'europe-west1', minInstances: WARM, maxInstances: 5, cpu: 1, memory: '512MiB', timeoutSeconds: 300, secrets: TRAIN_TOKEN ? [TRAIN_TOKEN] : [] }, inCaller(async req => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const d = req.data || {}, db = getFirestore(), actor = req.auth.uid;
  // the ship-dark gate (functions/ca-gate.js): an op of Operation Citadel Ares is refused outside the Forbidden Reach while
  // its part is off (an admin's own test account is in the Reach); any other op reads nothing here
  await caGateOp(db, req.auth, d.op);
  if (d.previewRole && req.auth.token.admin !== true) throw new HttpsError('permission-denied', 'Only admins can use role previews.');
  /* an admin's role preview runs as that role, reading only (staffConsole) */
  if (d.previewRole) {
    const as = d.previewRole === 'moderator' ? 'mod' : d.previewRole === 'ambassador' ? 'amb' : '';
    if (!as) throw new HttpsError('invalid-argument', 'Choose the moderator or the ambassador preview.');
    return staffConsole(db, actor, d, as, true);
  }
  /* below an admin, the console is a table of ops by role (MOD_CONSOLE_OPS, AMB_CONSOLE_OPS): a moderator's, and since
     18 December 2026 an ambassador's, which a moderator's always holds (test/role-parity.test.mjs) */
  if (req.auth.token.admin !== true) {
    const role = req.auth.token.mod === true ? 'mod' : req.auth.token.amb === true ? 'amb' : '';
    if (!role) throw new HttpsError('permission-denied', 'Only Edictum admins can use the console.');
    return staffConsole(db, actor, d, role, false);
  }
  if (d.op === 'setMod') return setMod(db, actor, d);
  if (d.op === 'setDesk') return setDesk(db, actor, d);
  if (d.op === 'setAmb') return setAmb(db, actor, d);
  if (d.op === 'setWiki') return setWiki(db, actor, d);
  /* the Edictum team's dates in every player's Almanac (functions/almanac.js; the portal's Events › Almanac dates) */
  if (d.op === 'almWorld') return almWorldSave(db, actor, d);
  if (d.op === 'gifCfg') return gifCfgRead(db);
  if (d.op === 'gifKey') return gifKeySet(db, actor, d);
  /* Mentors (functions/mentors.js): the applications and the decision on each, appointing or removing a mentor
     directly (a mentors/{uid} record, no claim), and every mentor with their stats */
  if (MT_ADMIN_OPS.includes(d.op)) return mentorAdmin(db, actor, d);
  if (d.op === 'mods') return modsList(db);
  if (d.op === 'ambNotes') return ambNotesList(db);
  if (d.op === 'ambNote') return ambNoteAct(db, actor, d);
  if (WAC_ADMIN_OPS.includes(d.op)) return councilAdmin(db, actor, d, 'admin');
  if (FU_ADMIN_OPS.includes(d.op)) return flagUpAdmin(db, actor, d);
  /* Diplomatic Relations (functions/diplomacy.js): the dashboard, a relationship inspected, suspended, restored or ended,
     the audit, the consistency check and its repair, the analytics and the switch */
  if (d.op === 'faAdmin') return faAdmin(db, actor, d);
  if (d.op === 'search') return players(db, d);
  if (d.op === 'player') { const uid = id(d.uid), [p, lcg, rc] = await Promise.all([player(db, uid), grantsOf(db, uid), recruitInfo(db, uid).catch(() => null)]); return { ...p, lcg, rc }; }
  if (d.op === 'landCredits') return landCredits(db, actor, d);
  if (d.op === 'fading') return fadingList(db);
  if (d.op === 'fadeHold') return fadeHoldSet(db, actor, d);
  // recruiting (functions/recruit.js): claims held for a check, a recruiter's note, a double-rewards weekend
  if (d.op === 'recruitHeld') return recruitHeld(db);
  if (d.op === 'recruitRule') return recruitRule(db, actor, d);
  if (d.op === 'recruitNoteClear') return recruitNoteClear(db, actor, d);
  if (d.op === 'rcEvent') return rcEventSet(db, actor, d);
  // a line in the 1,000-nation time capsule (functions/m1000.js), taken out before the capsule opens
  if (d.op === 'capsuleClear') return m1000LineClear(db, actor, d);
  // the Double (functions/m1000.js): every gain twice over, for every nation, from now for so many hours, or ended now
  if (d.op === 'double') return dblSet(db, actor, d);
  if (d.op === 'doubleGet') { const s = await db.doc(DBL_DOC).get(), now = Date.now(), run = (s.exists ? s.get('w') || [] : []).find(x => x && x.s <= now && now < x.e); return { ev: run ? { s: run.s, e: run.e, k: run.k || '' } : null }; }
  if (d.op === 'health') return health(db);
  if (d.op === 'online') return onlinePlayers(db);
  if (d.op === 'onlineRange') return onlineSpan(db, d);
  if (d.op === 'alliances') return alliancesList(db);
  if (d.op === 'alChat') return allianceChat(db, actor, d);
  if (d.op === 'impact') return impact(db, d);
  if (d.op === 'balance') return balance(db, d);
  if (d.op === 'stats') return stats(db, d);
  // the lines on the Overview's cards: the last nights' figures (functions/trend.js)
  if (d.op === 'trend') return trend(db);
  if (d.op === 'shopStats') return shopStats(db);
  if (d.op === 'ppHealth') return ppHealth(db);
  if (d.op === 'statsExport') return statsExport(db);
  if (d.op === 'statsNation') return statsNation(db, d);
  // the player survey (functions/survey.js): its switch, its results, the note for those who answered
  if (d.op === 'survey') return surveyAdmin(db, actor, d);
  // who signed up for the roleplay region (functions/roleplay.js)
  if (d.op === 'rpSignups') return roleplayAdmin(db);
  // who lives in the region, and the staff's warning, moving out and ban from it (functions/roleplay-move.js)
  if (d.op === 'rpList') return rpList(db);
  if (d.op === 'rpAct') return rpAct(db, actor, d, 'admin');
  if (d.op === 'audit') return audit(db, d);
  if (d.op === 'region') return setRegion(db, actor, d);
  if (d.op === 'regionDefault') return setDefaultRegion(db, actor, d);
  // the Forbidden Reach role (functions/forbidden.js): give it to a player, take it away, list the holders
  if (FR_ADMIN_OPS.includes(d.op)) return frAdmin(actor, d);
  // the Citadel Ares numbers (functions/ca-config.js, #785): read them, change them, copy them into the Reach again
  if (CACFG_ADMIN_OPS.includes(d.op)) return caCfgAdmin(actor, d);
  // the go-live switch (functions/ca-golive.js): the dry run, a press now or at a time, the presses, a cancellation
  if (CA_GO_OPS.includes(d.op)) return caGoAdmin(actor, d);
  // Muster Day (functions/ca-muster-day.js, #807): the per-nation report (the Reach or the real regions), the Reach's muster
  if (MUSTER_ADMIN_OPS.includes(d.op)) return musterAdmin(actor, d);
  // the levers (functions/ca-levers.js, #794): a switch per feature group, beside the part switches; each change logged
  if (CA_LV_OPS.includes(d.op)) return caLvAdmin(actor, d);
  // the pauses (functions/ca-pause.js, #846): a region's wars paused, or its pause ended sooner or later; each change logged
  if (CA_PZ_OPS.includes(d.op)) return caPzAdmin(actor, d);
  // pages kept on the server (functions/server-pages.js): their versions, which one is handed out and the switch; and the
  // nations furthest into the Research Programme, from the Statistics page's last count
  if (SP_ADMIN_OPS.includes(d.op)) return serverPagesAdmin(actor, d);
  if (d.op === 'srvPgFar') return serverPagesFar(db, (await stats(db, { stale: true })).rs?.list);
  if (d.op === 'moderate') return mutate(db, actor, d);
  if (d.op === 'note') return note(db, actor, d);
  if (d.op === 'letters') return lettersOp(db, actor, d);
  // how players use letters, in counts (functions/letter-stats.js): never the words, never who writes to whom
  if (d.op === 'letterStats') return letterStats(db, d);
  if (d.op === 'club') return club(db, actor, d);
  if (d.op === 'founderDays') return founderDaysOp(db, actor, d);
  if (d.op === 'pack') return pack(db, actor, d);
  // a one-time sign-in link for a player who cannot get back in (functions/once.js)
  if (d.op === 'once') return onceAdmin(db, actor, id(d.uid), d);
  if (d.op === 'feed') return feedOp(db, d);
  if (d.op === 'watch') return watchOp(db, actor, d);
  // the Inbox page: email to support@ and privacy@ (functions/mail-in.js)
  if (d.op === 'mailIn') return mailInAdmin(db, actor, d);
  if (d.op === 'mailAtt') return mailAttachments(db, d);
  if (d.op === 'alerts') return alertsOp(db, actor, d);
  /* Deployment Operations (functions/deploy-ops-admin.js, docs/deploy-ops.md): depart, suspend, resume, sync, status */
  if (d.op === 'deployOps') return deployOpsAdmin(db, actor, d, { token: TRAIN_TOKEN ? TRAIN_TOKEN.value() : '' });
  // the Frontier Orchestrator (functions/efo.js): the dashboard, its settings, a manual action and the simulator
  if (EFO_OPS.includes(d.op)) return efoAdmin(db, actor, d);
  // Recently dissolved, and putting one back (functions/gone.js)
  if (d.op === 'gone') return goneList(db);
  if (d.op === 'restore') { const r = await goneRestore(db, actor, d); kept(db).directoryAt = 0; return r; }
  throw new HttpsError('invalid-argument', 'Unknown console request.');
}));
