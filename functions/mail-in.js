/* Email to support@edictumgame.com, privacy@edictumgame.com and management@edictumgame.com, as support tickets (the
   admin portal's Inbox page).

   Mail for the domain arrives at Resend (owner setup: docs/mail.md, Support inbox), which tells the game with a signed
   webhook, POST https://edictumgame.com/hooks/mail-in. Firebase Hosting sends that path to the paddle function
   (functions/shop.js), the project's one public HTTP function: CI cannot deploy a new one (the Cloud Run invoker IAM).
   The webhook carries no body, so the game fetches the email from Resend's API and files it:

     support/m<email id>  a new ticket: {src: 'mail', box: 'support' | 'privacy' | 'management', email, name, subj, topic,
                          x, t, lt, st, ref, eid, mids, att?, au?, sp?, pu?, pn?, due?, prev?, cut?, act?}, the same
                          conversation as a player's ticket (functions/support.js) but with no player (no `by`), so only
                          the team reads it: the admins, and the moderators too for an Act Now notice (act, below)
     an answer            joins the ticket it answers, found by the reference in the subject ("[#K7Q2MX]") or by the
                          message ids in its In-Reply-To and References headers, and only when it comes from the address
                          the ticket belongs to; an answer to a player's own ticket that gave an address joins it too,
                          and the player reads it on the Help page. A closed ticket opens again for REOPEN_DAYS; after
                          that, or when the ticket is full, the email opens a new ticket that names the old one (prev).

   The team answers on the Inbox page (or Help queries): functions/admin.js emails the reply (supportMail below) from the
   address that was written to, with the reference in the subject, then records it (functions/support.js).

   Not filed, only counted (mailInDay/<yyyy-mm-dd> {n, th, dr_<why>}): mail to any other address, automatic replies,
   bounces and mailing lists, senders an admin blocked (mailIn/b_<sha256 of the address> {e, t, by}), more than
   PER_SENDER new tickets a day from one address (mailIn/s_<sha256> {d, n}) or PER_DAY from everyone. management@ is for
   the notices services send the team, which are all automatic, so there only bounces and our own mail are left out.

   Act Now (17 December 2026): Google Cloud sends the security fixes the team must act on to the project's Security
   Essential Contacts, management@ among them, with "[Act Now]" in the subject. Such an email to management@ from a
   Google address, whose domain vouches for it (DMARC pass, as Resend's receiving server saw it), files a ticket with
   act: true. It skips the daily limits, and the admin portal shows it in red, with [!], to admins and moderators
   (game/parts/js/2026-12-17-act-now.js; firestore.rules lets moderators read these tickets and no others). Anyone can
   write [Act Now] in a subject: from another sender, or without DMARC's pass, it is an ordinary management@ ticket.

   Nothing needs setting when the Letters by post key (authConfig/mail) has full access, as edictumgame.com's does: it
   reads the received mail, and the webhook's signing secret comes from Resend's API (hookSecret). Otherwise
   authConfig/mailIn {key?, secret?, api?} holds a full-access key and/or the secret (whsec_…), set with
   tools/admin/set-mail.mjs --inbound. `api` replaces Resend's address in the emulators only (the tests' stand-in). */
import crypto from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getFirestore } from './db.js';
import { getAuth } from 'firebase-admin/auth';
import { SUPPORT, supportText, msOf, thread, opening } from './support.js';
import { mailConfig, sendOne, digest } from './mail-core.js';

const DAY = 86400000;
export const MAIL_IN_PATH = '/hooks/mail-in';
export const MAIL_DOMAIN = 'edictumgame.com';
export const BOX = Object.freeze({
  support: { addr: 'support@' + MAIL_DOMAIN, from: 'Edictum Support <support@' + MAIL_DOMAIN + '>' },
  privacy: { addr: 'privacy@' + MAIL_DOMAIN, from: 'Edictum Privacy <privacy@' + MAIL_DOMAIN + '>' },
  management: { addr: 'management@' + MAIL_DOMAIN, from: 'Edictum Management <management@' + MAIL_DOMAIN + '>' }
});
/* the subject mark and the senders of an Act Now notice (the comment at the top) */
export const ACT_NOW = Object.freeze({ mark: /\[\s*act\s+now\s*\]/i, from: Object.freeze(['google.com']) });
export const MAIL_IN = Object.freeze({ LEN: 8000, PER_SENDER: 5, PER_DAY: 150, ATT: 10, MIDS: 30, TOLERANCE: 300, PRIVACY_DAYS: 20 });
const REF_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SITE = 'https://' + MAIL_DOMAIN;
const emulated = () => process.env.FUNCTIONS_EMULATOR === 'true' || !!process.env.FIRESTORE_EMULATOR_HOST;
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/* ───────── the webhook's signature (Svix, as Resend signs) ─────────
   v1 = base64(HMAC-SHA256(base64-decoded secret after "whsec_", "<id>.<timestamp>.<raw body>")); the header may hold
   several, space-separated; a timestamp more than TOLERANCE seconds off is refused (replays). */
export function svixSign(secret, id, ts, raw) {
  const key = Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64');
  return 'v1,' + crypto.createHmac('sha256', key).update(`${id}.${ts}.`).update(Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), 'utf8')).digest('base64');
}
export function svixVerify(secret, { id, ts, sig } = {}, raw, now = Date.now()) {
  if (!secret || !id || !ts || !sig || raw == null) return false;
  const t = Number(ts);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > MAIL_IN.TOLERANCE) return false;
  const want = Buffer.from(svixSign(secret, id, ts, raw).slice(3), 'base64');
  return String(sig).split(/\s+/).some(p => {
    const [v, s] = p.split(',');
    if (v !== 'v1' || !s) return false;
    const got = Buffer.from(s, 'base64');
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
}

/* ───────── reading an email ───────── */
/* =?utf-8?B?…?= and =?utf-8?Q?…?= words in a header */
export function mimeWords(v) {
  return String(v ?? '').replace(/=\?([\w-]+)\?([BbQq])\?([^?]*)\?=(\s+(?==\?))?/g, (all, cs, enc, s) => {
    try {
      const bytes = /b/i.test(enc) ? Buffer.from(s, 'base64')
        : Buffer.from(s.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
      return new TextDecoder(/^(utf-?8|us-ascii)$/i.test(cs) ? 'utf-8' : cs.toLowerCase()).decode(bytes);
    } catch { return all; }
  });
}
/* the bare address in "Name <a@b>" or "a@b", lower case; '' when there is none */
export function addrOf(v) {
  const s = mimeWords(v), m = /<\s*([^<>\s@]+@[^<>\s@]+)\s*>/.exec(s) || /([^\s<>"',;:()[\]@]+@[^\s<>"',;:()[\]@]+\.[a-z]{2,})/i.exec(s);
  const a = m ? m[1].toLowerCase().replace(/^mailto:/, '') : '';
  return a.length <= 200 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(a) ? a : '';
}
/* the name in "Name <a@b>"; '' for a bare address */
export function nameOf(v) {
  const m = /^\s*"?(.*?)"?\s*<[^<>]*>\s*$/.exec(mimeWords(v));
  return m ? clip(m[1].replace(/\\(.)/g, '$1'), 120) : '';
}
/* every address in a list of recipients (strings, or "a, b" header values) */
export function addrsOf(list) {
  const out = [];
  for (const v of [].concat(list || [])) for (const part of String(v ?? '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)) { const a = addrOf(part); if (a && !out.includes(a)) out.push(a); }
  return out;
}
/* which of our boxes an email was sent to: privacy, then management, then support; '' for any other address.
   Forwarded mail (the owner's forwarding to Resend's own <id>.resend.app address) keeps the box's name before the @. */
export function boxOf(addrs) {
  let box = '';
  for (const a of addrsOf(addrs)) {
    const [local, dom] = a.split('@'), name = local.replace(/\+.*$/, '');
    if (dom !== MAIL_DOMAIN && !dom.endsWith('.resend.app')) continue;
    if (name === 'privacy') return 'privacy';
    if (name === 'management') box = 'management';
    else if (name === 'support' && !box) box = 'support';
  }
  return box;
}
/* an Act Now notice: to management@, "[Act Now]" in the subject, from a Google address whose domain vouches for it */
export function actNowOf(box, from, subject, auth) {
  const dom = String(from ?? '').split('@')[1] || '';
  return box === 'management' && ACT_NOW.mark.test(String(subject ?? '')) && ACT_NOW.from.some(d => dom === d || dom.endsWith('.' + d))
    && !!auth && auth.dmarc === 'pass';
}
export const lowerKeys = h => Object.fromEntries(Object.entries(h && typeof h === 'object' ? h : {}).map(([k, v]) => [k.toLowerCase(), Array.isArray(v) ? v.join(', ') : String(v ?? '')]));
/* why an email is automatic and gets no ticket: '' when a person wrote it */
export function autoWhy(h, from) {
  const H = lowerKeys(h), local = String(from).split('@')[0], dom = String(from).split('@')[1] || '';
  if (dom === MAIL_DOMAIN) return 'loop';
  if (/^(mailer-daemon|postmaster|no-?reply|do-?not-?reply|bounces?)$/i.test(local)) return 'bounce';
  if (/multipart\/report/i.test(H['content-type'] || '')) return 'bounce';
  if (H['auto-submitted'] && !/^\s*no\s*$/i.test(H['auto-submitted'])) return 'auto';
  if (H['x-autoreply'] || H['x-autorespond'] || /auto[-_ ]?reply/i.test(H['x-autoreply-from'] || '')) return 'auto';
  if (/^\s*(bulk|junk|list|auto_reply)\s*$/i.test(H.precedence || '')) return 'bulk';
  if (H['list-id'] || H['list-unsubscribe']) return 'bulk';
  return '';
}
/* the text of an HTML email, roughly as it reads */
export function htmlText(html) {
  const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
  return String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|head|title)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr|h[1-6]|blockquote|table|ul|ol)\s*>/gi, '\n').replace(/<li\b[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => e[0] === '#' ? (() => { try { return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)); } catch { return ''; } })() : ent[e.toLowerCase()] ?? m)
    .replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
/* an answer without the earlier messages it quotes; the whole text when the cut would leave nothing */
const QUOTE_HEADS = [/^On\b.{0,300}\bwrote:$/i, /^El\b.{0,300}\bescribi[oó]:$/i, /^Le\b.{0,300}\ba [ée]crit ?:$/i, /^Op\b.{0,300}\bschreef\b.{0,120}:$/i,
  /^Am\b.{0,300}\bschrieb\b.{0,120}:$/i, /^-{2,} ?(Original Message|Mensaje original|Oorspronkelijk bericht|Message d'origine) ?-{2,}/i];
export function stripQuoted(text) {
  const L = String(text ?? '').split('\n');
  let cut = -1;
  for (let i = 0; i < L.length && cut < 0; i++) {
    const a = L[i].trim(), two = (a + ' ' + (L[i + 1] || '').trim()).trim();
    if (QUOTE_HEADS.some(r => r.test(a))) cut = i;
    else if (QUOTE_HEADS.slice(0, 5).some(r => r.test(two)) && !/:$/.test(a)) cut = i;
    else if (/^_{8,}$/.test(a) && /^(From|De|Van|Von):/i.test((L[i + 1] || '').trim())) cut = i;
    else if (/^(From|De|Van|Von):\s/i.test(a) && /^(Sent|Enviado|Verzonden|Gesendet|Date|Fecha|Datum):\s/i.test((L[i + 1] || '').trim())) cut = i;
    else if (/^>/.test(a) && L.slice(i).every(l => !l.trim() || /^>/.test(l.trim()))) cut = i;
  }
  const kept = (cut < 0 ? L : L.slice(0, cut)).join('\n').trim();
  return kept || String(text ?? '').trim();
}
/* the words of an email: its text part, or its HTML read as text; an answer loses what it quotes */
export function bodyOf(em, answer) {
  let text = typeof em.text === 'string' && em.text.trim() ? em.text : '';
  if (!text) {
    let h = String(em.html || '');
    if (answer) { const at = h.search(/<div[^>]+class="?[^">]*gmail_quote|<blockquote\b|id="?appendonsend|id="?divRplyFwdMsg|class="?moz-cite-prefix/i); if (at > 0) h = h.slice(0, at); }
    text = htmlText(h);
  }
  text = String(text).replace(/\r\n?/g, '\n');
  if (answer) text = stripQuoted(text);
  const t = supportText(text, MAIL_IN.LEN + 1);
  return { x: t.slice(0, MAIL_IN.LEN), cut: t.length > MAIL_IN.LEN };
}
/* the ticket reference in a subject line, "[#K7Q2MX]" */
export const refOf = s => { const m = /\[#([A-HJ-NP-Z2-9]{6})\]/i.exec(String(s ?? '')); return m ? m[1].toUpperCase() : ''; };
export const newRef = () => Array.from(crypto.randomBytes(6), b => REF_ABC[b % 32]).join('');
/* the message ids an answer names (In-Reply-To, then References), newest last */
export function msgIds(h) {
  const H = lowerKeys(h), out = [];
  for (const v of [H.references, H['in-reply-to']]) for (const m of String(v || '').match(/<[^<>\s]{3,250}>/g) || []) if (!out.includes(m)) out.push(m);
  return out.slice(-20);
}
/* a subject without Re:/Fwd: and without our reference */
export const baseSubject = s => clip(mimeWords(s), 200).replace(/\s*\[#[A-HJ-NP-Z2-9]{6}\]\s*/gi, ' ').replace(/^\s*((re|aw|sv|rv|fw|fwd|wg|tr|antw)\s*(\[\d+\])?\s*:\s*)+/i, '').trim();
/* when a privacy request must be answered: 20 business days (Mexico's LFPDPPP; the privacy notice promises it) */
export function privacyDue(t, days = MAIL_IN.PRIVACY_DAYS) {
  const d = new Date(t);
  for (let n = 0; n < days;) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++; }
  return d.getTime();
}
const dayKey = t => new Date(t).toISOString().slice(0, 10);

/* ───────── Resend ───────── */
/* the inbound key, or else the Letters by post key (authConfig/mail), which also reads received mail when it has full
   access, as edictumgame.com's does */
export async function mailInConfig(db) {
  const [s, out] = await db.getAll(db.doc('authConfig/mailIn'), db.doc('authConfig/mail'));
  const own = s.exists ? s.get('key') || '' : '';
  return { key: own || (out.exists ? out.get('key') || '' : ''), shared: !own, secret: s.exists ? s.get('secret') || '' : '',
    api: emulated() && s.exists && s.get('api') || 'https://api.resend.com' };
}
async function resend(cfg, path) {
  if (!cfg.key) throw Object.assign(new Error('Receiving mail is not set up: there is no Resend API key in authConfig/mailIn or authConfig/mail.'), { code: 'mail_in_off' });
  const r = await fetch(cfg.api + path, { headers: { authorization: 'Bearer ' + cfg.key, 'user-agent': 'edictum-game' } });   // Resend refuses calls without a User-Agent
  if (!r.ok) throw Object.assign(new Error('Resend answered HTTP ' + r.status + ' for ' + path.split('?')[0] + ': ' + (await r.text()).slice(0, 200)), { code: 'mail_in_api', status: r.status });
  const b = await r.json();
  return b && b.object !== 'email' && b.data && !Array.isArray(b.data) ? b.data : b;
}
export const receivedEmail = (cfg, id) => resend(cfg, '/emails/receiving/' + encodeURIComponent(id));

/* the webhook's signing secret, when none is saved in authConfig/mailIn: read from Resend with the full-access key
   (GET /webhooks, then GET /webhooks/{id}, whose signing_secret only the account's own keys see), for the enabled
   webhook whose address ends in /hooks/mail-in. Kept in memory for 10 minutes; `fresh` asks again (a secret made new
   in Resend), at most once a minute, so unsigned requests cannot make the game call Resend over and over. */
const HOOK = { s: '', at: 0 };
export async function hookSecret(cfg, fresh = false) {
  if (!cfg.key) return '';
  const now = Date.now();
  if (HOOK.at && now - HOOK.at < (fresh ? 60000 : 10 * 60000)) return HOOK.s;
  HOOK.at = now;
  try {
    const list = await resend(cfg, '/webhooks?limit=100');
    const w = (Array.isArray(list.data) ? list.data : []).find(x => x && x.status !== 'disabled' && /\/hooks\/mail-in\/?$/.test(String(x.endpoint || '')));
    HOOK.s = w ? String((await resend(cfg, '/webhooks/' + encodeURIComponent(w.id))).signing_secret || '') : '';
  } catch (e) { console.error('mail-in: could not read the webhook secret from Resend: ' + (e && e.message)); }
  return HOOK.s;
}
/* the secret to check a request with: the saved one, or Resend's */
async function signedBy(cfg, h, raw) {
  if (cfg.secret) return svixVerify(cfg.secret, h, raw);
  const s = await hookSecret(cfg);
  if (s && svixVerify(s, h, raw)) return true;
  const s2 = await hookSecret(cfg, true);
  return !!s2 && s2 !== s && svixVerify(s2, h, raw);
}

/* ───────── filing an email ───────── */
const same = (d, from) => String(d.get('email') || '').toLowerCase() === from;
async function findTicket(db, from, subj, ids) {
  const ref = refOf(subj);
  if (ref) { const q = await db.collection('support').where('ref', '==', ref).limit(3).get(); const d = q.docs.find(x => same(x, from)); if (d) return d.ref; }
  if (ids.length) { const q = await db.collection('support').where('mids', 'array-contains-any', ids.slice(-10)).limit(10).get(); const d = q.docs.find(x => same(x, from)); if (d) return d.ref; }
  return null;
}
/* the player behind an address: a linked sign-in with it, or a confirmed address for Letters by post */
async function playerOf(db, from) {
  let uid = '';
  try { uid = (await getAuth().getUserByEmail(from)).uid; } catch { /* none */ }
  if (!uid) { const q = await db.collection('mailAccounts').where('e', '==', from).limit(3).get(); const d = q.docs.find(x => x.get('ok') === true); if (d) uid = d.id; }
  if (!uid) return null;
  const s = await db.doc('summaries/' + uid).get();
  return { pu: uid, pn: s.exists ? clip(s.get('name'), 80) : '' };
}
async function dropped(db, why, now) {
  await db.doc('mailInDay/' + dayKey(now)).set({ ['dr_' + why]: FieldValue.increment(1), last: now }, { merge: true });
  return { how: 'drop', why };
}
const attOf = list => (Array.isArray(list) ? list : []).slice(0, MAIL_IN.ATT).map(a => ({
  i: clip(a && a.id, 80), n: clip(a && a.filename, 120) || 'attachment', ...(a && a.content_type ? { ct: clip(a.content_type, 80) } : {}), ...(a && +a.size > 0 ? { s: Math.round(+a.size) } : {})
}));

/* em: the received email as Resend gives it (id, from, to, cc, received_for, subject, text, html, headers, message_id,
   attachments, authentication) → {how: 'new' | 'thread' | 'reopen' | 'dup' | 'drop', id?, why?} */
export async function fileEmail(db, em, now = Date.now()) {
  const eid = clip(em.id || em.email_id, 80), H = lowerKeys(em.headers);
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(eid)) return { how: 'drop', why: 'id' };
  const from = addrOf(H.from) || addrOf(em.from), name = nameOf(H.from || em.from);
  if (!from) return dropped(db, 'from', now);
  const box = boxOf([].concat(em.to || [], em.cc || [], em.received_for || [], H.to || [], H.cc || [], H['delivered-to'] || [], H['x-original-to'] || []));
  if (!box) return dropped(db, 'other', now);
  const auto = autoWhy(H, from);
  if (auto && !(box === 'management' && (auto === 'auto' || auto === 'bulk'))) return dropped(db, auto, now);
  const hash = digest(from);
  if ((await db.doc('mailIn/b_' + hash).get()).exists) return dropped(db, 'blocked', now);
  const subj = baseSubject(em.subject || H.subject), rawSubj = clip(mimeWords(em.subject || H.subject), 300), ids = msgIds(H);
  const mid = (/<[^<>\s]{3,250}>/.exec(String(em.message_id || H['message-id'] || '')) || [''])[0];
  const tref = await findTicket(db, from, rawSubj, ids);
  const att = attOf(em.attachments), au = em.authentication && typeof em.authentication === 'object' ? em.authentication : null;
  const auth = au ? Object.fromEntries(['spf', 'dkim', 'dmarc'].map(k => [k, clip(au[k], 20)]).filter(([, v]) => v)) : null;
  const suspect = !!auth && (auth.dmarc === 'fail' || (auth.spf === 'fail' && auth.dkim === 'fail'));
  const act = actNowOf(box, from, rawSubj, auth);
  const who = tref ? null : await playerOf(db, from).catch(() => null);
  const dayRef = db.doc('mailInDay/' + dayKey(now)), limRef = db.doc('mailIn/s_' + hash), d0 = Math.floor(now / DAY);
  return db.runTransaction(async tx => {
    let prev = '';
    if (tref) {
      const s = await tx.get(tref);
      if (s.exists) {
        const m = thread(s), open = s.get('st') === 'open';
        if (s.get('eid') === eid || m.some(x => x && x.eid === eid)) return { how: 'dup', id: s.id };
        if ((open || now - msOf(s.get('ct')) <= SUPPORT.REOPEN_DAYS * DAY) && m.length < SUPPORT.MAX_MSGS) {
          const { x, cut } = bodyOf(em, true), mids = Array.isArray(s.get('mids')) ? s.get('mids') : [];
          const msg = { a: 'p', x: x || (att.length ? '(attachments only)' : '(no text)'), t: now, eid, ...(att.length ? { att } : {}), ...(cut ? { cut: 1 } : {}), ...(suspect ? { sp: 1 } : {}) };
          tx.update(tref, { m: [...m, msg], pc: (Number(s.get('pc')) || 0) + 1, lt: FieldValue.serverTimestamp(), w: FieldValue.delete(),
            ...(mid && !mids.includes(mid) ? { mids: [...mids, mid].slice(-MAIL_IN.MIDS) } : {}), ...(open ? {} : opening()), ...(act ? { act: true } : {}) });
          tx.set(dayRef, { th: FieldValue.increment(1), last: now }, { merge: true });
          return { how: open ? 'thread' : 'reopen', id: s.id };
        }
        prev = s.id;
      }
    }
    const nref = db.doc('support/m' + eid.replace(/[^A-Za-z0-9]/g, '').slice(0, 60));
    const [ns, lim, day] = await tx.getAll(nref, limRef, dayRef);
    if (ns.exists) return { how: 'dup', id: nref.id };
    const mine = lim.exists && lim.get('d') === d0 ? Number(lim.get('n')) || 0 : 0, all = day.exists ? Number(day.get('n')) || 0 : 0;
    if (!act && (mine >= MAIL_IN.PER_SENDER || all >= MAIL_IN.PER_DAY)) {
      tx.set(dayRef, { dr_limit: FieldValue.increment(1), last: now }, { merge: true });
      return { how: 'drop', why: 'limit' };
    }
    const { x, cut } = bodyOf(em, false);
    tx.create(nref, {
      src: 'mail', box, email: from, ...(name ? { name } : {}), subj, topic: box === 'privacy' ? 'privacy' : box === 'management' ? 'management' : 'mail',
      x: x || (att.length ? '(attachments only)' : '(no text)'), t: Timestamp.fromMillis(now), lt: FieldValue.serverTimestamp(), st: 'open',
      ref: newRef(), eid, mids: mid ? [mid] : [], ...(att.length ? { att } : {}), ...(auth && Object.keys(auth).length ? { au: auth } : {}),
      ...(suspect ? { sp: true } : {}), ...(who ? who : {}), ...(box === 'privacy' ? { due: privacyDue(now) } : {}), ...(prev ? { prev } : {}), ...(cut ? { cut: true } : {}),
      ...(act ? { act: true } : {})
    });
    tx.set(limRef, { d: d0, n: mine + 1, exp: Timestamp.fromMillis(now + 2 * DAY) });
    tx.set(dayRef, { n: all + 1, last: now }, { merge: true });
    return { how: 'new', id: nref.id };
  });
}

/* POST /hooks/mail-in, from functions/shop.js: Resend's email.received event. A failure answers 500, and Resend tries
   again later (a filed email is never filed twice: its ticket is named after it). */
export async function mailInHook(req, res) {
  const db = getFirestore(), cfg = await mailInConfig(db);
  if (!cfg.key) { res.status(503).send('Receiving mail is not set up.'); return; }
  const raw = req.rawBody || Buffer.from('');
  if (!(await signedBy(cfg, { id: req.get('svix-id'), ts: req.get('svix-timestamp'), sig: req.get('svix-signature') }, raw))) { res.status(401).send(''); return; }
  let ev;
  try { ev = JSON.parse(raw.toString('utf8')); } catch { res.status(400).send(''); return; }
  const d = ev && ev.data && typeof ev.data === 'object' ? ev.data : {};
  if (!ev || ev.type !== 'email.received' || !d.email_id) { res.status(200).json({ ok: true, ignored: true }); return; }
  try {
    const full = await receivedEmail(cfg, String(d.email_id));
    const r = await fileEmail(db, { ...d, ...full, id: String(d.email_id) }, Date.now());
    res.status(200).json({ ok: true, ...r });
  } catch (e) {
    console.error('mail-in: could not file ' + d.email_id + ': ' + (e && e.message));
    res.status(500).send('');
  }
}

/* ───────── the team's reply, by email ───────── */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const when = t => new Date(t).toUTCString().replace(/:\d\d GMT$/, ' UTC');
/* {box, to, subj, ref, x, quote: {who, t, x}?, ids, game} → the email */
export function replyMail({ box, to, subj, ref, x, quote, ids = [], game = false }) {
  const B = BOX[box] || BOX.support, base = baseSubject(subj);
  const subject = (game ? 'Your Edictum support ticket' : 'Re: ' + (base || 'Your email to Edictum')) + ` [#${ref}]`;
  const how = `Reference #${ref}. Reply to this email to answer; your answer joins the same conversation.` + (game ? ' You can also read and answer it in the game, on the Help page.' : '');
  const q = quote && quote.x ? String(quote.x).slice(0, 3000) : '';
  const text = `${x}\n\nThe Edictum team\n${B.addr} · ${SITE}\n\n${how}${q ? `\n\nOn ${when(quote.t)}, ${quote.who} wrote:\n${q.split('\n').map(l => '> ' + l).join('\n')}` : ''}\n`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:16px;background:#ffffff">
<div style="font:15px/1.6 ${SANS};color:#1f2a28;max-width:640px;white-space:pre-wrap">${esc(x)}</div>
<p style="font:14px/1.5 ${SANS};color:#3d4b48;margin:20px 0 0">The Edictum team<br><a href="mailto:${B.addr}" style="color:#1d6b63">${B.addr}</a> &middot; <a href="${SITE}" style="color:#1d6b63">edictumgame.com</a></p>
<p style="font:12px/1.5 ${SANS};color:#7a8a86;margin:14px 0 0">${esc(how)}</p>
${q ? `<blockquote style="margin:18px 0 0;padding:0 0 0 12px;border-left:3px solid #dfe5e2;font:13px/1.5 ${SANS};color:#5d6f6b"><div>On ${esc(when(quote.t))}, ${esc(quote.who)} wrote:</div><div style="white-space:pre-wrap">${esc(q)}</div></blockquote>` : ''}
</body></html>`;
  const refs = ids.filter(Boolean).slice(-10);
  return { from: B.from, to, reply_to: B.addr, subject, text, html, ...(refs.length ? { headers: { 'In-Reply-To': refs[refs.length - 1], References: refs.join(' ') } } : {}) };
}

/* before functions/support.js records the team's reply: email it, for an emailed ticket always, for a player's ticket
   that gave an address unless the admin unticked it (mail false). → null (not emailed) or {ref}; throws when sending
   fails, so nothing is recorded and the draft stays in the box. */
export async function supportMail(db, target, reply, mail = true) {
  const s = await db.doc('support/' + target).get();
  if (!s.exists || s.get('st') !== 'open') return null;
  const x = supportText(reply, SUPPORT.TEAM_LEN), game = s.get('src') !== 'mail', to = addrOf(s.get('email'));
  if (!x || !to || (game && !mail)) return null;
  const m = thread(s), ref = refOf('[#' + (s.get('ref') || '') + ']') || newRef();
  const last = [...m].reverse().find(v => v && v.a === 'p'), who = s.get('name') ? `${clip(s.get('name'), 120)} <${to}>` : to;
  const quote = last ? { who, t: Number(last.t) || Date.now(), x: last.x } : { who, t: msOf(s.get('t')), x: s.get('x') };
  const box = BOX[s.get('box')] ? s.get('box') : 'support';
  const letter = replyMail({ box, to, subj: s.get('subj') || '', ref, x, quote, ids: Array.isArray(s.get('mids')) ? s.get('mids') : [], game });
  try {
    await sendOne(db, letter, `sup-${s.id}-${m.length}`, await mailConfig(db));
  } catch (e) {
    throw new HttpsError('unavailable', 'Your reply was not sent or saved: the email could not go out (' + ((e && e.message) || 'unknown error').slice(0, 200) + '). Try again in a moment.');
  }
  return { ref };
}

/* support_delete with block: the sender's later mail is not filed (counted as blocked) */
export async function supportBlock(db, actor, target) {
  const s = await db.doc('support/' + target).get(), e = s.exists ? addrOf(s.get('email')) : '';
  if (!e) return;
  await db.doc('mailIn/b_' + digest(e)).set({ e, t: Date.now(), by: actor });
}

/* the admin portal's Inbox page (functions/admin.js, op 'mailIn'): whether mail comes in, the last week's counts and
   the blocked senders; action 'unblock' {e} lets one write again */
export async function mailInAdmin(db, actor, d) {
  if (d.action === 'unblock') {
    const e = addrOf(d.e);
    if (!e) throw new HttpsError('invalid-argument', 'Choose an address.');
    await db.doc('mailIn/b_' + digest(e)).delete();
    await db.collection('adminAudit').add({ actor, action: 'mail_unblock', target: digest(e).slice(0, 20), reason: 'Let a blocked sender write to support again', outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { ok: true };
  }
  const cfg = await mailInConfig(db), now = Date.now(), days = [];
  const refs = Array.from({ length: 7 }, (_, i) => db.doc('mailInDay/' + dayKey(now - i * DAY)));
  for (const s of await db.getAll(...refs)) if (s.exists) days.push({ d: s.id, ...Object.fromEntries(Object.entries(s.data()).filter(([, v]) => typeof v === 'number')) });
  const bq = await db.collection('mailIn').where('e', '>', '').limit(100).get();
  const secret = !!cfg.secret || !!(await hookSecret(cfg));
  return { on: !!cfg.key && secret, key: !!cfg.key, shared: !!cfg.key && cfg.shared, secret, days,
    blocked: bq.docs.filter(x => x.id.startsWith('b_')).map(x => ({ e: x.get('e'), t: +x.get('t') || 0 })).sort((a, b) => b.t - a.t) };
}

/* the attachments of one email in a ticket (Resend keeps them, the game does not): fresh download links, each good for
   an hour */
export async function mailAttachments(db, d) {
  const s = await db.doc('support/' + clip(d.id, 64)).get(), eid = clip(d.eid, 80);
  if (!s.exists) throw new HttpsError('not-found', 'This ticket was deleted.');
  if (!eid || !(s.get('eid') === eid || thread(s).some(x => x && x.eid === eid))) throw new HttpsError('invalid-argument', 'That email is not part of this ticket.');
  try {
    const b = await resend(await mailInConfig(db), '/emails/receiving/' + encodeURIComponent(eid) + '/attachments?limit=100');
    return { files: (Array.isArray(b.data) ? b.data : []).map(a => ({ n: clip(a.filename, 120) || 'attachment', s: +a.size || 0, ct: clip(a.content_type, 80), url: String(a.download_url || ''), exp: String(a.expires_at || '') })).filter(a => /^https:\/\//.test(a.url) || emulated()) };
  } catch (e) {
    throw new HttpsError('unavailable', e && e.status === 404 ? 'Resend no longer has this email (it keeps received mail for 30 days on the free plan).' : 'The attachments could not be fetched: ' + ((e && e.message) || 'unknown error').slice(0, 200));
  }
}
