// Player statistics: how players use the game, for the admin portal's Statistics page (functions/admin.js, op
// 'stats') and the daily record of it (jobs/stats). Every nation's record and every sign-in account is boiled down
// to a few numbers per nation (nationRow, accountRow), and those to counts for the whole world or one region
// (summarize). Nation names leave here only for the admin portal (the nations list, the onboarding funnel, the most
// engaged players, the recruiters, the latest events and the play styles' leaders, and the Research tab's nations with a
// programme, nearest the petition and waiting), and they are public in the game anyway.
// Pure: it is handed a Firestore instance and a way to list accounts, so the job and the tests can use it as well.
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { nationText } from './nationtext.js';
import { isTestAccount } from './test-account.js';
import { rowMore } from './stats-more.js';
import { rowActs, actSummary, actDay } from './stats-acts.js';
import { rowResearch, researchSummary } from './stats-research.js';
import { rowSack, sackSummary } from './stats-sack.js';
import { rowBirths, birthsSummary } from './stats-births.js';
import { rowQueue, queueSummary } from './stats-queue.js';
import { playedDays, nightsOf } from './stats-gap.js';
import { morning } from './stats-morning.js';
import { rowFirst, firstDay } from './stats-first.js';
import { rowStock, stocks } from './stats-stock.js';
import { rowUse, useSummary } from './stats-use.js';
import { rowAir, airSummary, airNight } from './stats-air.js';
import { visitDays, VISIT_DAYS, VISIT_PARTS } from './visits-core.js';

export const DAY = 86400000;
const KEEP = 30 * DAY;   // rulings older than this are not kept per nation (a record holds its latest 80 at most)
const SPAN = 60;         // days on the daily charts
const LIST = 500;        // nations listed for one region, the most recently active first
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
const arr = v => Array.isArray(v) ? v : [];
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;
const ms = v => typeof v === 'number' ? v : v?.toMillis?.() || 0;
const parse = s => { try { return obj(JSON.parse(s)); } catch { return null; } };
/* a private half (nationx/) as src/shim.js joinNation reads it: without the update's fields (functions/ca-gate.js
   CA_FIELDS), which are the shared half's alone (#960). Kept here, not imported, so the stats job needs no Functions */
export const SHARED_ONLY = Object.freeze(['gv', 'ih', 'inm', 'dc', 'dct']);
export const privHalf = s => { const p = parse(s); if (p) for (const k of SHARED_ONLY) delete p[k]; return p; };
export const dayKey = t => new Date(t).toISOString().slice(0, 10);

/* what a nation uses now: each test reads the record as the game keeps it (game/edictum.html) */
export const FEATURES = {
  settled: r => !!obj(r.loc),
  land: r => arr(r.claims).length > 0,
  build: r => arr(r.cities).some(c => arr(c?.b).length > 0),
  cities: r => arr(r.cities).length >= 2,
  trade: r => arr(r.deals).length > 0,
  explore: r => arr(r.disc).length + arr(r.discArc).length > 0 || !!r.exp,
  alliance: r => !!obj(r.alli) || !!r.allyOf || !!r.alm,
  war: r => Object.keys(obj(r.wars) || {}).length > 0,
  letters: r => arr(r.dm).some(m => m && !m.i) || num(obj(r.tly)?.dm) > 0, // dm itself is in the own half (nationp), unread here
  assembly: r => { const a = obj(r.asm); return !!a && (arr(a.v).length + arr(a.e).length + arr(a.s).length > 0 || !!a.p); },
  games: r => arr(obj(r.games)?.en).some(e => e && e.f),
  covert: r => arr(r.cov).length > 0,
  desk: r => num(r.ddc) > 0,
  space: r => !!(obj(r.sp)?.moon || obj(r.sp)?.mars || obj(r.belt)),
  moved: r => num(r.mvN) > 0,
  holiday: (r, now) => { const w = obj(r.away); return !!w && num(w.a) <= now && num(w.b) > now; },
  access: r => axTags(r).length > 0,
};

/* Settings › Accessibility (13 December 2026): the settings a player changed there, as short tags such as ct:more or sr
   (n.ax, in the private half). The game writes them only for a player who allowed visit statistics, and the
   Statistics page shows only how many nations use each one. */
export const axTags = r => typeof r?.ax === 'string' ? r.ax.split(' ').filter(t => /^[a-z]{1,4}(:[a-z0-9]{1,5})?$/.test(t)).slice(0, 24) : [];

/* one nation, from its shared half (nations/) and private half (nationx/), joined as src/shim.js joins them */
export function nationRow(id, shared, priv, now) {
  const text = nationText(shared), own = text != null ? parse(text) : obj(shared); // a record saved before the JSON text is the document itself
  if (!own || typeof own.name !== 'string') return null;
  const r = Object.assign({}, privHalf(priv?.j) || {}, own), tut = obj(r.tut) || {}, ans = [], f = [];
  for (const a of arr(r.answered))
    if (a && typeof a.id === 'string' && num(a.t) > now - KEEP && num(a.t) <= now + 60000) ans.push([num(a.t), a.id.slice(0, 40), Number.isInteger(a.o) ? a.o : -1]);
  for (const [k, ok] of Object.entries(FEATURES)) { try { if (ok(r, now)) f.push(k); } catch { /* an odd record uses nothing */ } }
  /* the days of the last fortnight the nation was played: its history takes a point every few hours while the game
     is open (recordHistory in the game), and every ruling has its time */
  const days = new Set(), from = now - 14 * DAY;
  for (const h of arr(r.hist)) { const t = num(h?.t); if (t > from && t <= now + 60000) days.add(dayKey(t)); }
  for (const a of ans) if (a[0] > from) days.add(dayKey(a[0]));
  /* for the funnel (6 December 2026): the edicts decided after the founding one (fd-settle, where the capital stands),
     counting those the record no longer holds (it keeps its latest 80, and dec counts them all); whether the player
     came back a day later (a ruling or a point of history 20 hours after founding); the page they last left from (lpv) */
  const f0 = num(r.founded), backAt = f0 > 0 ? f0 + 20 * 3600000 : Infinity, late = t => num(t) >= backAt && num(t) <= now + 60000;
  let rdIn = 0, allIn = 0;
  for (const a of arr(r.answered)) if (a && a.o >= 0) { allIn++; if (a.id !== 'fd-settle') rdIn++; }
  const back = arr(r.answered).some(a => late(a?.t)) || arr(r.hist).some(h => late(h?.t));
  const row = {
    id, reg: String(shared.reg || r.reg || ''), name: String(shared.name || r.name || '').slice(0, 40), pop: num(shared.pop) || num(r.pop),
    t: num(shared.updatedAt) || num(r.updatedAt) || ms(shared.ts), founded: num(r.founded),
    dec: Math.max(Math.floor(num(r.dec)), arr(r.answered).filter(a => a && a.o >= 0).length), ans,
    inbox: arr(r.inbox).length, freq: num(r.freq) || 30, cities: arr(r.cities).length, claims: arr(r.claims).length,
    tut: arr(tut.lc).filter(k => typeof k === 'string').slice(0, 80), lists: typeof tut.ch === 'string' ? tut.ch : '', glk: r.glk === 1, f,
    d14: days.size, r14: ans.filter(a => a[2] >= 0 && a[0] > from).length,
  };
  row.rd = rdIn + Math.max(0, row.dec - allIn); row.back = back; row.lpv = typeof r.lpv === 'string' ? r.lpv.slice(0, 32) : ''; row.ax = axTags(r);
  row.eng = engagement(row);
  Object.assign(row, rowMore(r, now), rowActs(r, now), rowResearch(r, now), rowSack(r, now), rowQueue(r, now), rowBirths(r),
    rowFirst(r, now), rowStock(r, now), rowUse(r), rowAir(r, now));
  /* every day its record proves it was played, for the nights the nightly record missed (functions/stats-gap.js) */
  row.pd = playedDays([row.t, row.founded, ...arr(r.hist).map(h => num(h?.t)), ...arr(r.answered).map(a => num(a?.t)), ...row.acts.map(a => a[0])], now);
  return row;
}
/* How engaged a player is, 0 to 100, from four parts: the days of the last fortnight they played (40), the edicts they
   decided in it (25, full at 30), the parts of the game their nation uses now (15, full at 8 of USES) and how many of
   them involve other nations (20, full at 3 of SOCIAL). Kept as [score, days, rulings, uses, social]. */
export const SOCIAL = ['trade', 'alliance', 'war', 'letters', 'assembly', 'covert', 'games'];
export const USES = Object.keys(FEATURES).filter(k => k !== 'settled' && k !== 'holiday');
export function engagement(x) {
  const d = Math.min(14, x.d14 || 0), r = x.r14 || 0, u = x.f.filter(k => USES.includes(k)).length, c = x.f.filter(k => SOCIAL.includes(k)).length;
  return [Math.round(40 * d / 14 + 25 * Math.min(1, r / 30) + 15 * Math.min(1, u / 8) + 20 * Math.min(1, c / 3)), d, r, u, c];
}
/* The steps from founding to a nation that is settled in, in the order the game leads a newcomer through them: each a
   bit of the mask funnelMask() gives. A step is what the record shows now (land lost in a war no longer counts).
   Since 6 December 2026 (the first steps): the first edict decided comes right after settling (its result page offers
   the next), and the founding edict itself no longer counts as one (rd); then three and five decided, and back a day later. */
export const FUNNEL = ['settled', 'ruled', 'land', 'build', 'ruled3', 'ruled5', 'back', 'cities', 'charter', 'registered'];
export function funnelMask(x, registered) {
  const f = Array.isArray(x.f) ? x.f : [], rd = Number(x.rd ?? x.dec) || 0;
  const has = { settled: f.includes('settled'), ruled: rd > 0, land: f.includes('land'), build: f.includes('build'), ruled3: rd >= 3, ruled5: rd >= 5,
    back: !!x.back, cities: f.includes('cities'), charter: String(x.lists || '').includes('c'), registered: !!registered };
  return FUNNEL.reduce((m, k, i) => has[k] ? m | (1 << i) : m, 0);
}
/* the engagement scores of every nation, for Player search: written as ENG_PARTS documents statsEngage/<n>
   {at, m: {uid: [score, days, rulings, uses, social]}} whenever the statistics are counted (the admin portal, at most
   every ten minutes, and the nightly job) */
export const ENG_PARTS = 8;
export const engPart = uid => { let h = 0; for (const ch of String(uid)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % ENG_PARTS; };
export function engageParts(rows) {
  const parts = Array.from({ length: ENG_PARTS }, () => ({}));
  for (const x of rows) if (x.eng) parts[engPart(x.id)][x.id] = x.eng;
  return parts;
}
export async function saveEngage(db, g) {
  const b = db.batch();
  engageParts(g.rows).forEach((m, i) => b.set(db.doc('statsEngage/' + i), { at: g.at, m }));
  await b.commit();
}
export async function loadEngage(db) {
  const docs = await db.getAll(...Array.from({ length: ENG_PARTS }, (_, i) => db.doc('statsEngage/' + i)));
  const m = new Map(); let at = 0;
  for (const d of docs) if (d.exists) { at = Math.max(at, num(d.get('at'))); for (const [k, v] of Object.entries(obj(d.get('m')) || {})) if (Array.isArray(v)) m.set(k, v); }
  return { at, m };
}
/* the ledger of the newer features (functions/stats-use.js), deflated as functions/stats-kept.js keeps its figures; a
   damaged or missing one is null, and the next night begins another */
export const USE_DOC = 'statsEngage/use';
export async function loadUse(db) {
  try { const s = await db.doc(USE_DOC).get(), z = s.exists && s.get('z'); return z ? JSON.parse(inflateRawSync(Buffer.from(z)).toString('utf8')) : null; }
  catch (e) { console.warn(`${USE_DOC}: ${e?.message || e}`); return null; }
}
export const saveUse = (db, at, led) => db.doc(USE_DOC).set({ at, z: deflateRawSync(Buffer.from(JSON.stringify({ since: led.since, m: led.m }), 'utf8'), { level: 6 }) });
/* one sign-in account (a Firebase Auth user record). Registered as functions/eligibility.js registered() has it. */
export function accountRow(u) {
  const c = u.customClaims || {}, p = (u.providerData || []).map(x => x.providerId);
  return { id: u.uid, created: Date.parse(u.metadata?.creationTime || '') || 0, registered: !!c.dc || p.some(x => x !== 'password' || u.emailVerified),
    google: p.includes('google.com'), microsoft: p.includes('microsoft.com'), email: p.includes('password') && !!u.emailVerified, discord: !!c.dc };
}

/* Every nation as its row, in order of its id. The ids are Firebase's random ones (0-9, A-Z, a-z), so CUTS splits them
   into four about equal runs, read at the same time, each a page of `page` after the other: only 4 pages are in memory
   at once, whatever the number of nations. */
const CUTS = ['', 'F', 'V', 'k'];
async function nationRows(db, now, page) {
  const runs = await Promise.all(CUTS.map(async (from, i) => {
    const rows = [], to = CUTS[i + 1];
    let run = db.collection('nations').orderBy('__name__').limit(page);
    if (to) run = run.endBefore(to);
    for (let last = null; ;) {
      const qs = await (last ? run.startAfter(last) : from ? run.startAt(from) : run).get();
      if (!qs.size) break;
      const priv = await db.getAll(...qs.docs.map(d => db.doc('nationx/' + d.id)));
      qs.docs.forEach((d, k) => { const r = nationRow(d.id, d.data(), priv[k].exists ? priv[k].data() : null, now); if (r) rows.push(r); });
      if (qs.size < page) break;
      last = qs.docs.at(-1);
    }
    return rows;
  }));
  return runs.flat();
}
/* every account, a thousand at a time: Auth gives the next page's token only with the page before it */
async function accountRows(listUsers, maxAccounts) {
  const accts = [];
  let limited = false;
  for (let token; ;) {
    const res = await listUsers(1000, token);
    /* A Forbidden Reach test account is an Auth account like any other, and Auth is one for both databases, so it would
       be counted here with the world's players. It is left out: nothing of the Reach counts in anything real
       (docs/forbidden-reach.md; part 0, PR 8c). Its holder's own account is a real player's and counts. */
    for (const u of res.users) if (!isTestAccount(u)) accts.push(accountRow(u));
    token = res.pageToken;
    if (!token) break;
    if (accts.length >= maxAccounts) { limited = true; break; }
  }
  return { accts, limited };
}
/* everything the page counts, read once: every nation, every account, the devices that reported in the last day, board
   posts per region and the daily records, all at the same time (26 December 2026: one after the other before, so the
   page waited for the sum of them). listUsers(max, token) is Auth's listUsers. */
export async function gather(db, listUsers, { regions = [], now = Date.now(), page = 200, maxAccounts = 50000 } = {}) {
  const count = q => q.count().get().then(s => s.data().count, () => null), week = new Date(now - 7 * DAY);
  /* in a function of its own: a read that fails at once must fail the count, not leave the two beside it unwatched */
  const rest = async () => Promise.all([
    db.collection('saveHealth').where('t', '>', new Date(now - DAY)).select('uid', 'reg', 'device').limit(5000).get(),
    Promise.all(regions.map(reg => Promise.all([count(db.collection('boards/' + reg + '/posts')), count(db.collection('boards/' + reg + '/posts').where('t', '>', week))]))),
    db.collection('finery').select('reg').get(),
    db.collection('statsDays').orderBy('d', 'desc').limit(SPAN).get().catch(() => ({ docs: [] })),
    db.collection('recruits').select('r', 't', 'h', 'v').get().catch(() => ({ docs: [] })),
    db.collection('devnews').where('pub', '==', true).orderBy('t', 'desc').limit(80).get().catch(() => ({ docs: [] })),
    db.collection('recruitTrail').select('r', 'o', 'f', 'l', 'v').get().catch(() => ({ docs: [] })),
    /* a first visit step by step (functions/visits.js, a day's totals), and the ledger of the newer features (stats-use.js) */
    db.collection('visitDays').orderBy('d', 'desc').limit(VISIT_DAYS * VISIT_PARTS).get().catch(() => ({ docs: [] })),
    loadUse(db),
  ]);
  const [rows, { accts, limited }, [health, posts, finery, days, recruits, news, trail, visits, use]] = await Promise.all([nationRows(db, now, page), accountRows(listUsers, maxAccounts), rest()]);
  return { at: now, rows, accts, limited,
    devices: health.docs.map(d => ({ id: String(d.get('uid') || ''), reg: String(d.get('reg') || ''), device: String(d.get('device') || '') })),
    posts: Object.fromEntries(regions.map((reg, i) => [reg, { all: posts[i][0], week: posts[i][1] }])),
    finery: finery.docs.map(d => String(d.get('reg') || '')),
    days: days.docs.map(d => d.data()).reverse(),
    recruits: recruits.docs.map(d => ({ id: d.id, r: String(d.get('r') || ''), t: ms(d.get('t')) || num(d.get('t')), ...(d.get('h') ? { h: String(d.get('h')) } : {}), ...(d.get('v') ? { v: String(d.get('v')).slice(0, 8) } : {}) })).filter(x => x.r),
    /* the funnel's first steps (functions/accounts.js, recruitTrail): opened a recruiting link, founded a nation through it */
    trail: trail.docs.map(d => ({ id: d.id, r: String(d.get('r') || ''), o: ms(d.get('o')), f: ms(d.get('f')), ...(d.get('v') ? { v: String(d.get('v')).slice(0, 8) } : {}) })).filter(x => x.r),
    news: news.docs.map(d => ({ id: d.id, t: ms(d.get('t')) || num(d.get('t')), ti: String(d.get('ti') || '').slice(0, 120), tg: String(d.get('tg') || '').slice(0, 20) })).filter(x => x.t),
    visits: visitDays(visits.docs.map(d => d.data())).slice(-VISIT_DAYS), use };
}
/* Recruiting: of the nations recruited through another player's link (recruits/<uid> {r, t}), how many were still
   playing a week after founding, beside every other nation, and the same for each recruiter. R is the region's nations
   (or all); a recruiter may live elsewhere. The funnel for each recruiter: o, the accounts that opened their link; f,
   those that founded a nation through it (a guest's too, before it linked an account); n, those filed as recruits
   (a linked account); then kept and a7 as above. Opens are counted from the day the trail began (recruitTrail). */
export function recruiting(R, g, now) {
  const byId = new Map(g.rows.map(x => [x.id, x])), mine = new Set(R.map(x => x.id)), recruited = new Set(), per = new Map();
  const kept7 = x => x.founded && x.founded <= now - 7 * DAY ? (x.t - x.founded >= 7 * DAY ? 1 : 0) : null;
  const of_ = r => per.get(r) || (per.set(r, { r, o: 0, f: 0, n: 0, of: 0, kept: 0, a7: 0, last: 0 }), per.get(r));
  let of = 0, kept = 0, opens = 0, founded = 0;
  const filed = new Set((g.recruits || []).map(c => c.id));
  /* by channel (v, the share button the visitor's first open came through; '' a link from before channels, or copied
     by hand): o opened, f founded, n filed, of/kept as below */
  const chan = new Map(), ch = v => chan.get(v || '') || (chan.set(v || '', { v: v || '', o: 0, f: 0, n: 0, of: 0, kept: 0 }), chan.get(v || ''));
  const vOf = new Map((g.trail || []).filter(t => t.v).map(t => [t.id, t.v]));
  let held = 0;
  for (const t of g.trail || []) {
    /* a trail counts where its recruiter or its nation lives */
    if (!mine.has(t.r) && !mine.has(t.id)) continue;
    const p = of_(t.r);
    if (t.o) { p.o++; opens++; ch(t.v).o++; }
    if ((t.f || filed.has(t.id)) && byId.has(t.id)) { p.f++; founded++; ch(t.v).f++; }
  }
  for (const c of g.recruits || []) {
    const x = byId.get(c.id); if (!x || !mine.has(c.id)) continue;
    /* held for a staff check, or refused: not a recruit (yet) */
    if (c.h) { held += c.h === 'no' ? 0 : 1; continue; }
    recruited.add(c.id);
    { const q = ch(c.v || vOf.get(c.id)), k = kept7(x); q.n++; if (k != null) { q.of++; q.kept += k; } }
    const p = of_(c.r), k = kept7(x);
    p.n++; if (k != null) { p.of++; p.kept += k; of++; kept += k; }
    if (x.t > now - 7 * DAY) p.a7++;
    p.last = Math.max(p.last, c.t || 0);
    /* filed before the trail began: founded all the same */
    if (!(g.trail || []).some(t => t.id === c.id)) { p.f++; founded++; }
  }
  let oOf = 0, oKept = 0;
  for (const x of R) { if (recruited.has(x.id)) continue; const k = kept7(x); if (k != null) { oOf++; oKept += k; } }
  const list = [...per.values()].filter(p => p.n || p.f || p.o).map(p => ({ ...p, name: byId.get(p.r)?.name || '', reg: byId.get(p.r)?.reg || '' }))
    .sort((a, b) => b.n - a.n || b.f - a.f || b.o - a.o || b.kept - a.kept || b.last - a.last).slice(0, 100);
  const channels = [...chan.values()].filter(c => c.o || c.f || c.n).sort((a, b) => b.n - a.n || b.f - a.f || b.o - a.o);
  return { n: recruited.size, recruiters: per.size, of, kept, opens, founded, held, others: { of: oOf, kept: oKept }, list, channels };
}

const median = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const tally = (list, key) => { const o = {}; for (const x of list) for (const k of key(x)) o[k] = (o[k] || 0) + 1; return o; };
/* the headline figures of a set of nations: the daily record keeps these, and the page shows them per region */
function headline(R, now) {
  const since = d => now - d * DAY, n = f => R.reduce((k, x) => k + (f(x) ? 1 : 0), 0);
  let dec1 = 0;
  for (const x of R) for (const a of x.ans) if (a[2] >= 0 && a[0] > since(1)) dec1++;
  return { nations: R.length, a1: n(x => x.t > since(1)), a7: n(x => x.t > since(7)), a30: n(x => x.t > since(30)), new1: n(x => x.founded > since(1)),
    new7: n(x => x.founded > since(7)), new30: n(x => x.founded > since(30)), dec1, deciders1: n(x => x.ans.some(a => a[2] >= 0 && a[0] > since(1))) };
}
/* the Statistics page for the whole world (reg '') or one region */
export function summarize(g, reg = '', now = g.at) {
  const R = reg ? g.rows.filter(x => x.reg === reg) : g.rows, since = d => now - d * DAY, H = headline(R, now);
  const history = g.days.map(s => ({ d: s.d, ...(s.est ? { est: true } : {}), ...(reg ? (s.regs || {})[reg] || {} : s.all || {}) }));
  const mine = new Set(R.map(x => x.id)), A = reg ? g.accts.filter(a => mine.has(a.id)) : g.accts, nationIds = new Set(g.rows.map(x => x.id));
  /* day by day: nations founded, accounts opened, rulings and the nations that ruled; the last SPAN UTC days */
  const today = Date.parse(dayKey(now)), days = [];
  for (let i = SPAN - 1; i >= 0; i--) days.push({ d: dayKey(today - i * DAY), founded: 0, visitors: 0, rulings: 0, rulers: 0 });
  const at = Object.fromEntries(days.map((x, i) => [x.d, i])), slot = t => at[dayKey(t)];
  for (const x of R) {
    const i = slot(x.founded); if (i != null) days[i].founded++;
    const seen = new Set();
    for (const a of x.ans) if (a[2] >= 0) { const j = slot(a[0]); if (j == null) continue; days[j].rulings++; if (!seen.has(j)) { seen.add(j); days[j].rulers++; } }
  }
  if (!reg) for (const a of A) { const i = slot(a.created); if (i != null) days[i].visitors++; }
  /* when nations rule: each ruling of the last 30 days by UTC weekday (0 Sunday) and hour, weekday * 24 + hour */
  const hours = Array(168).fill(0);
  for (const x of R) for (const a of x.ans) if (a[2] >= 0) { const d = new Date(a[0]); hours[d.getUTCDay() * 24 + d.getUTCHours()]++; }
  /* how long nations keep playing: of those at least N days old, how many saved N days or more after founding */
  const lasting = [1, 3, 7, 14, 30].map(d => { const of = R.filter(x => x.founded && x.founded <= since(d)); return { d, of: of.length, kept: of.filter(x => x.t - x.founded >= d * DAY).length }; });
  /* the nations founded in each of the last eight weeks (from Monday, UTC), and how many came back */
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY, weeks = [];
  for (let w = 7; w >= 0; w--) {
    const a = monday - w * 7 * DAY, C = R.filter(x => x.founded >= a && x.founded < a + 7 * DAY), back = d => { const of = C.filter(x => x.founded <= since(d)); return { of: of.length, kept: of.filter(x => x.t - x.founded >= d * DAY).length }; };
    weeks.push({ w: a, n: C.length, d1: back(1), d7: back(7), a7: C.filter(x => x.t > since(7)).length });
  }
  /* the edicts ruled on in the last 30 days, with how often each option was chosen and how often it was set aside */
  const ed = new Map();
  for (const x of R) for (const [, id, o] of x.ans) { const e = ed.get(id) || { id, n: 0, skip: 0, o: {} }; if (o >= 0) { e.n++; e.o[o] = (e.o[o] || 0) + 1; } else e.skip++; ed.set(id, e); }
  const active30 = R.filter(x => x.t > since(30)), active7 = R.filter(x => x.t > since(7));
  const ruled1 = R.map(x => x.ans.filter(a => a[2] >= 0 && a[0] > since(1)).length).filter(Boolean);
  let skip7 = 0, dec7 = 0;
  for (const x of R) for (const a of x.ans) if (a[0] > since(7)) a[2] >= 0 ? dec7++ : skip7++;
  /* accounts: every one is a browser that opened the game (a guest account is made on the first visit) */
  const withNation = A.filter(a => nationIds.has(a.id)), fresh30 = A.filter(a => a.created > since(30));
  const devices = {}, devSeen = new Set();
  for (const s of g.devices) { if (reg && s.reg !== reg) continue; const k = s.id + ':' + s.device; if (devSeen.has(k)) continue; devSeen.add(k); devices[s.device] = (devices[s.device] || 0) + 1; }
  const regionsList = reg ? null : [...new Set(g.rows.map(x => x.reg).concat(Object.keys(g.posts)))].filter(Boolean).map(r => ({ reg: r, ...headline(g.rows.filter(x => x.reg === r), now), posts: g.posts[r] || null }));
  return {
    at: g.at, reg, ...H, now15: R.filter(x => x.t > now - 15 * 60000).length, dec7, skip7, medRuled1: median(ruled1),
    pop: { p50: median(R.map(x => x.pop)), p90: pct(R.map(x => x.pop), 0.9), max: R.reduce((m, x) => Math.max(m, x.pop), 0) },
    ageDays: median(active30.filter(x => x.founded).map(x => (now - x.founded) / DAY)),
    days, hours, lasting, weeks,
    edicts: { distinct: ed.size, top: [...ed.values()].sort((a, b) => b.n - a.n || b.skip - a.skip).slice(0, 12) },
    pace: tally(active30, x => [x.freq]),
    waiting: tally(active7, x => [x.inbox === 0 ? 'none' : x.inbox < 5 ? 'some' : 'full']), active7: active7.length,
    tut: tally(R, x => x.tut.concat(x.glk ? ['google'] : [])), lists: tally(R, x => [...x.lists]),
    features: tally(active30, x => x.f), access: tally(active30, x => x.ax || []), active30: active30.length,
    accounts: { total: A.length, withNation: withNation.length, registered: withNation.filter(a => a.registered).length,
      google: withNation.filter(a => a.google).length, microsoft: withNation.filter(a => a.microsoft).length, email: withNation.filter(a => a.email).length,
      discord: withNation.filter(a => a.discord).length,
      new1: reg ? null : A.filter(a => a.created > since(1)).length, new7: reg ? null : A.filter(a => a.created > since(7)).length,
      new30: reg ? null : fresh30.length, new30Founded: reg ? null : fresh30.filter(a => nationIds.has(a.id)).length, limited: g.limited },
    devices, finery: g.finery.filter(r => !reg || r === reg).length,
    posts: reg ? g.posts[reg] || null : Object.values(g.posts).reduce((s, p) => ({ all: s.all + (p.all || 0), week: s.week + (p.week || 0) }), { all: 0, week: 0 }),
    regions: regionsList,
    /* the nations, the most recently active first, with what each did lately (functions/stats-acts.js) */
    list: R.slice().sort((a, b) => b.t - a.t).slice(0, LIST).map(x => ({ id: x.id, name: x.name, reg: x.reg, pop: x.pop, founded: x.founded, t: x.t, dec: x.dec,
      ruled1: x.ans.filter(a => a[2] >= 0 && a[0] > since(1)).length, cities: x.cities, claims: x.claims, tut: x.tut.length,
      last: x.last, wk: x.wk, a7: x.a7, style: x.style, eng: x.eng ? x.eng[0] : 0, bld: (x.bld || []).length })),
    nationCount: R.length,
    history,
    /* what nations do: actions day by day and this week, the event log, buildings, play styles (functions/stats-acts.js) */
    act: actSummary(R, now, history, !reg),
    /* the nations founded in the last eight weeks with the steps each has taken (FUNNEL), for the onboarding funnel */
    funnel: funnelList(R, g, monday - 7 * 7 * DAY),
    /* development news published in the charts' span: the page marks those days as releases */
    releases: (g.news || []).filter(p => p.t > today - SPAN * DAY && p.t <= now + DAY).map(p => ({ t: p.t, ti: p.ti, tg: p.tg })),
    recruits: recruiting(R, g, now),
    eng: engageBands(active30),
    /* the National Research Programme: where nations stand on the way to the laboratory and in the research (functions/stats-research.js) */
    rs: researchSummary(R, now, !reg),
    /* sacking edicts: the fates players choose for the officials they sack (functions/stats-sack.js) */
    sk: sackSummary(R),
    bq: queueSummary(R),
    /* the nightly record itself: its last night, the estimates and the gaps (functions/stats-gap.js); the morning summary,
       for the whole world; a first visit step by step, likewise */
    nights: nightsOf(g.days, now), ...(reg ? {} : { mor: morning(g.days), visits: (g.visits || []).map(v => ({ d: v.d, c: v.c || {}, m: v.m || {} })) }),
    /* the first day against a week later, the storehouses, and the newer parts of the game */
    first: firstDay(R, now), stk: stocks(R, now), use: useSummary(active30, g.use, now),
    /* Airports, their routes and what these burn and bring (functions/stats-air.js) */
    air: airSummary(R, now),
    /* the echo of war: every births ledger added up, game year by game year (functions/stats-births.js) */
    bt: birthsSummary(R, now),
  };
}
const FUNNEL_MAX = 3000;
function funnelList(R, g, from) {
  const regd = new Set(g.accts.filter(a => a.registered).map(a => a.id)), L = R.filter(x => x.founded >= from).sort((a, b) => b.founded - a.founded);
  return { steps: FUNNEL, from, total: L.length, nations: L.slice(0, FUNNEL_MAX).map(x => [x.id, x.name, x.reg, x.founded, x.t, funnelMask(x, regd.has(x.id)), x.lpv || '']) };
}
/* this month's players by engagement score, in quarters, and the most engaged of them */
function engageBands(active30) {
  const bands = [0, 0, 0, 0];
  for (const x of active30) bands[Math.min(3, Math.floor((x.eng?.[0] || 0) / 25))]++;
  const top = active30.slice().sort((a, b) => (b.eng?.[0] || 0) - (a.eng?.[0] || 0) || b.t - a.t).slice(0, 10).map(x => ({ id: x.id, name: x.name, reg: x.reg, eng: x.eng }));
  return { bands, median: median(active30.map(x => x.eng?.[0] || 0)), top };
}
/* the day's record (jobs/stats writes it as statsDays/<date>): the headline figures, for the world and each region,
   and what this month's players use (act30 of them; feat counts each part of the game) for the feature history */
export function snapshot(g, now = g.at) {
  /* the day that ended, whatever the hour: GitHub may start the job half a day late, and a run after noon used to file
     the day still under way, whose night was then left out (until 27 December 2026) */
  const regs = {}, since = d => now - d * DAY, d = dayKey(now - DAY), A = actDay(g.rows, Date.parse(d));
  const use = rows => { const a = rows.filter(x => x.t > since(30)); return { act30: a.length, feat: tally(a, x => x.f), stk: stocks(rows, now), air: airNight(rows, now) }; };
  for (const r of new Set(g.rows.map(x => x.reg))) if (r) { const rows = g.rows.filter(x => x.reg === r); const { stk, ...u } = use(rows); regs[r] = { ...headline(rows, now), ...u, ...(stk.all ? { stk: { all: stk.all } } : {}), act: A.regs[r] || {} }; }
  /* act: the day's actions by kind (functions/stats-acts.js), counted just after it ended */
  return { d, at: now, all: { ...headline(g.rows, now), ...use(g.rows), act: A.all, accounts: g.accts.length, visitors1: g.accts.filter(a => a.created > since(1)).length,
    registered: g.accts.filter(a => a.registered).length }, regs };
}
