import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';
import { refuse } from './eligibility.js';
import { perDb } from './db.js';

/* GIFs in the chats (7 December 2026: the owner asked "can we add giphy to the chat somehow?", then chose "GIPHY,
   cached"). A player searches GIPHY through this server, never from their own browser, so the API key stays here and
   every search is shared:
     authConfig/giphy        {key, rating, off, at, by}: the GIPHY API key, the rating searched (g or pg) and whether an
                             admin switched GIFs off (the key stays, for switching them on again), set in the admin
                             portal (functions/admin.js, gifKey); server-only
     home/gifs               {on, at}: whether GIFs are switched on, which every game reads (firestore.rules: home/ is public)
     gifs/cache/chat/{hash}  {k, r, more, t, exp}: one search's results (r [{id, w, h, t}], t its title on GIPHY, which
                             the picker reads out) for GIF_KEEP (trending: GIF_TREND),
                             under a 'chat' collection so the existing time-to-live policy (group chat, field exp) deletes
                             it; no 'a' field, so the account and moderation clean-ups (collectionGroup('chat').where('a'))
                             never see it
     gifPace/{uid}           {p, s}: the times of the player's searches in the last hour (at most GIF_HOUR) and the GIF ids
                             the server has shown them lately (at most GIF_SEEN); server-only
   A free GIPHY key allows about 100 searches an hour for the whole game, so the cache matters: the same words, rating and
   page within a day ask GIPHY nothing. When GIPHY refuses (its hourly limit), an older copy of the same search is used if
   there is one; else the player is asked to try again in a few minutes.
   A line carries a GIF as gf {id, w, h} (rcPost in regionchat.js, alPost in alliances.js). The game draws it from GIPHY's
   servers by its id (https://media.giphy.com/media/<id>/200w.webp). A line may carry only a GIF this server showed its
   writer (gifPace s), so nobody can post a GIF the rating filter would not have shown them. GIPHY's terms ask for
   "Powered by GIPHY" where its search is shown: the game's picker has it. */
export const GIF_OPS = ['gifFind'];
export const isGifOp = op => GIF_OPS.includes(op);
export const GIF_LIMIT = 24, GIF_PAGES = 3, GIF_Q = 50, GIF_KEEP = 86400000, GIF_TREND = 3600000, GIF_HOUR = 60, GIF_SEEN = 300;
export const GIF_RATINGS = ['g', 'pg'], GIF_BASE = 'https://api.giphy.com';
const GIF_ID = /^[A-Za-z0-9]{5,40}$/;

/* the words searched, as the cache keys them */
export const gifQ = q => typeof q === 'string' ? q.normalize('NFKC').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, GIF_Q) : '';
/* the GIF a line carries, as the page sends it: {id, w, h}, or a refusal */
export function gifIn(g) {
  const w = g && Number(g.w), h = g && Number(g.h);
  if (!g || typeof g !== 'object' || Array.isArray(g) || typeof g.id !== 'string' || !GIF_ID.test(g.id) || !Number.isInteger(w) || !Number.isInteger(h) || w < 1 || w > 1000 || h < 1 || h > 1000)
    throw new HttpsError('invalid-argument', 'That GIF cannot be posted. Choose one from the GIF search.', { code: 'gif_bad' });
  return { id: g.id, w, h };
}
/* GIPHY's answer, kept small: each GIF's id, its 200-pixel-wide size and its title (for the picker's labels, without
   GIPHY's "GIF by ..." ending); nothing above the rating asked */
export const gifTitle = t => typeof t === 'string' ? t.normalize('NFKC').replace(/[\u0000-\u001f\u007f\u2028\u2029<>]/g, ' ').replace(/\s+GIF(\s+by\s+.*)?$/i, '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
export function gifTrim(body, rating) {
  const ok = GIF_RATINGS.slice(0, GIF_RATINGS.indexOf(rating) + 1);
  const data = body && Array.isArray(body.data) ? body.data : [];
  const r = [];
  for (const g of data) {
    if (!g || typeof g.id !== 'string' || !GIF_ID.test(g.id) || !ok.includes(String(g.rating || '').toLowerCase())) continue;
    const f = g.images && g.images.fixed_width, w = Math.round(Number(f && f.width)), h = Math.round(Number(f && f.height));
    if (!(w >= 1 && w <= 1000 && h >= 1 && h <= 1000) || r.some(x => x.id === g.id)) continue;
    r.push({ id: g.id, w, h, t: gifTitle(g.title) });
  }
  const pg = body && body.pagination, total = pg && Number(pg.total_count), off = pg && Number(pg.offset) || 0, count = pg && Number(pg.count) || data.length;
  return { r, more: Number.isFinite(total) ? off + count < total : data.length >= GIF_LIMIT };
}
/* the cache's key for a search: its rating, words (none: trending) and page */
export const gifKey = (rating, q, page) => (q ? 'q' : 'trend') + ':' + rating + ':' + page + ':' + q;
const hashOf = k => createHash('sha256').update(k).digest('hex').slice(0, 40);

/* the GIPHY settings, read once a minute at most (for each database: functions/db.js) */
const cfgs = perDb(() => ({ memo: null, at: 0 }));
export function gifCfgReset() { cfgs.clear(); }
async function gifCfg(db) {
  const C = cfgs(db);
  if (C.memo && Date.now() - C.at < 60000) return C.memo;
  const s = await db.doc('authConfig/giphy').get(), d = s.exists ? s.data() : {};
  const key = typeof d.key === 'string' && /^[A-Za-z0-9]{8,64}$/.test(d.key) ? d.key : '';
  /* another address for GIPHY only in the emulators (the tests' stand-in) */
  const base = process.env.FUNCTIONS_EMULATOR === 'true' && typeof d.base === 'string' && /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(d.base) ? d.base : GIF_BASE;
  C.memo = { on: !!key && d.off !== true, key, rating: GIF_RATINGS.includes(d.rating) ? d.rating : 'pg', base };
  C.at = Date.now();
  return C.memo;
}

/* the player's searches in the last hour, and the GIFs they have been shown */
const paceOf = (s, now) => ({
  p: (s && s.exists && Array.isArray(s.get('p')) ? s.get('p') : []).map(Number).filter(t => t > now - 3600000 && t <= now),
  s: s && s.exists && Array.isArray(s.get('s')) ? s.get('s').filter(x => typeof x === 'string' && GIF_ID.test(x)) : [],
});
export const gifSeenNext = (seen, ids) => seen.filter(x => !ids.includes(x)).concat(ids).slice(-GIF_SEEN);

/* gifFind {q?, page?}: a page of GIFs for the words (none: trending). Returns {on, r: [{id, w, h, t}], more} */
async function gifFind(db, who, d, fetchFn = globalThis.fetch) {
  const cfg = await gifCfg(db);
  if (!cfg.on) return { ok: true, on: false, r: [], more: false };
  const q = gifQ(d.q), page = Number.isInteger(d.page) && d.page >= 0 && d.page < GIF_PAGES ? d.page : 0;
  const [ns, ps] = await db.getAll(db.doc('nations/' + who.uid), db.doc('gifPace/' + who.uid));
  if (!ns.exists) refuse('gif_nation', 'Found a nation first.');
  const now = Date.now(), pace = paceOf(ps, now);
  if (pace.p.length >= GIF_HOUR) {
    const m = Math.max(1, Math.ceil((pace.p[pace.p.length - GIF_HOUR] + 3600000 - now) / 60000));
    refuse('gif_paced', `You have searched for GIFs ${GIF_HOUR} times this hour. Search again in ${m} ${m === 1 ? 'minute' : 'minutes'}.`);
  }
  const k = gifKey(cfg.rating, q, page), ref = db.doc('gifs/cache/chat/' + hashOf(k)), cs = await ref.get();
  const keep = q ? GIF_KEEP : GIF_TREND, old = cs.exists && cs.get('k') === k && Array.isArray(cs.get('r')) ? { r: cs.get('r'), more: cs.get('more') === true, t: Number(cs.get('t')) || 0 } : null;
  let got = old && now - old.t < keep ? old : null, from = got ? 'cache' : '';
  if (!got) {
    const u = new URL(cfg.base + '/v1/gifs/' + (q ? 'search' : 'trending'));
    u.search = new URLSearchParams({ api_key: cfg.key, limit: String(GIF_LIMIT), offset: String(page * GIF_LIMIT), rating: cfg.rating, bundle: 'messaging_non_clips', ...(q ? { q, lang: 'en' } : {}) }).toString();
    try {
      const res = await fetchFn(u.toString(), { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error('giphy ' + res.status);
      const t = gifTrim(await res.json(), cfg.rating);
      got = { ...t, t: now };from = 'giphy';
      await ref.set({ k, r: t.r, more: t.more, t: now, exp: Timestamp.fromMillis(now + Math.max(keep, GIF_KEEP)) });
    } catch (e) {
      console.warn('gifs', k.slice(0, 80), e && e.message);
      if (old) { got = old; from = 'stale'; }
      else refuse('gif_busy', 'The GIF search is resting for a moment. Try again in a few minutes.');
    }
  }
  const r = got.r.filter(x => x && typeof x.id === 'string' && GIF_ID.test(x.id)).map(x => ({ id: x.id, w: Number(x.w) || 200, h: Number(x.h) || 200, t: gifTitle(x.t) }));
  await db.doc('gifPace/' + who.uid).set({ p: pace.p.concat(now).slice(-GIF_HOUR), s: gifSeenNext(pace.s, r.map(x => x.id)) });
  return { ok: true, on: true, r, more: !!got.more && page + 1 < GIF_PAGES, from };
}

/* in a post's transaction: the GIF was shown to its writer by this server (read before the transaction writes) */
export async function gifShown(tx, db, uid, gf) {
  const s = await tx.get(db.doc('gifPace/' + uid));
  const seen = s.exists && Array.isArray(s.get('s')) ? s.get('s') : [];
  if (!seen.includes(gf.id)) refuse('gif_unknown', 'Choose a GIF from the GIF search.');
}

export async function gifs(db, who, d, fetchFn) {
  if (d.op === 'gifFind') return gifFind(db, who, d, fetchFn);
  throw new HttpsError('invalid-argument', 'Unknown GIF request.');
}
