/* Letters between players, told to their readers (src/shim.js, lettersApi.notify and push; game/edictum.html).

   It runs inside the accounts callable (functions/accounts.js), like mail.js: a brand-new public function cannot be
   deployed by CI (the invoker IAM on Cloud Run).
   accounts({op: 'letters', step: 'key'})               → {key}: the push service's public key ('' until set up)
   accounts({op: 'letters', step: 'add', sub})          → {ok: true}: keeps this device's push subscription (five a player)
   accounts({op: 'letters', step: 'remove', endpoint})  → {ok: true}
   accounts({op: 'letters', step: 'status', endpoint})  → {on}: whether that subscription is kept
   accounts({op: 'letters', step: 'edicts', on})        → {ok: true}: notifications of new edicts too, for ED_DAYS
       (pushSubs/<uid>.ed, the time they lapse; functions/edict-push.js sends them from homeLive)
   accounts({op: 'letters', step: 'alm' | 'cal', …})     → the Almanac's reminders and calendar link (functions/almanac.js)
   accounts({op: 'letters', step: 'news', post})        → {ok: true, n, players}: an admin's important development news
       post (devnews/<post> published with ip), told once by a notification on every device of every player who
       asked for notifications, unless they are in the game just now or turned news off in Settings › Letters (their
       own half, dmx.np = 0). devnewsStat/<post> keeps when (pt) and how many were sent (ps, to pn players), so a
       second call sends nothing.
   accounts({op: 'letters', step: 'notify', ids})       → {ok: true, n}: the caller's letters just delivered
       (letters/<id>, written by the caller in the last 15 minutes). Each reader who is not in the game just now hears
       of them, at most once per writer every 10 minutes, unless they blocked or muted the writer (their own half,
       nationp: dmx.bl, dmx.mu): a push notification on every device that asked for them, and a letter by post when
       they chose letters right away (mailAccounts p.msg and p.now). Neither carries the letter's words.

   Storage (server only; firestore.rules): pushSubs/<uid> {s: [{e, k: {p256dh, auth}, at}]}, lnote/<by>~<to> {t},
   mailAccounts/<uid>.nowN {d, n}: letters by post sent right away today. The keys are in authConfig/push {pub, priv,
   subject}, set by the owner with tools/admin/set-push.mjs. Without them nothing is pushed: in the emulators each
   notification is written to pushOutbox/<id> instead, so the tests can read it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { getFirestore, perDb } from './db.js';
import webpush from 'web-push';
import { mailConfig, send, nowLetter, warLetter, warnLetter } from './mail-core.js';
import { identity } from './eligibility.js';
import { almStep, almCalStep } from './almanac.js';

const NOTE_GAP = 10 * 60000, FRESH = 15 * 60000, ONLINE = 3 * 60000, SUBS_MAX = 5, NOW_DAY = 40, DAY = 86400000;
const emulated = () => process.env.FUNCTIONS_EMULATOR === 'true' || !!process.env.FIRESTORE_EMULATOR_HOST;
const ms = v => typeof v === 'number' ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : 0;
const isId = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
const LETTER_ID = /^([\w-]{1,128})~([\w-]{1,128})~(\d{1,16})$/;

/* the push keys, read at most every 5 minutes (for each database: functions/db.js) */
const keysIn = perDb(() => ({ keys: null, at: 0 }));
async function pushKeys(db) {
  const K = keysIn(db);
  if (K.keys && Date.now() - K.at < 300000) return K.keys;
  const s = await db.doc('authConfig/push').get();
  K.keys = s.exists && s.get('pub') && s.get('priv') ? { pub: s.get('pub'), priv: s.get('priv'), subject: s.get('subject') || 'mailto:herald@edictumgame.com' } : null;
  K.at = Date.now();
  return K.keys;
}
function cleanSub(sub) {
  if (!sub || typeof sub !== 'object') return null;
  const e = sub.endpoint, k = sub.keys || {};
  if (typeof e !== 'string' || e.length > 800 || !/^https:\/\/[^\s]+$/.test(e)) return null;
  if (typeof k.p256dh !== 'string' || k.p256dh.length > 200 || typeof k.auth !== 'string' || k.auth.length > 100) return null;
  return { e, k: { p256dh: k.p256dh, auth: k.auth }, at: Date.now() };
}
/* what a player chose about letters, from their own half (the game's dmx) */
async function choices(db, uid) {
  const s = await db.doc('nationp/' + uid).get();
  let o = null;
  try { o = s.exists && typeof s.get('j') === 'string' ? JSON.parse(s.get('j')) : null; } catch (e) { o = null; }
  const x = o && typeof o.dmx === 'object' && o.dmx ? o.dmx : {};
  return { bl: new Set(Array.isArray(x.bl) ? x.bl.filter(isId) : []), mu: x.mu && typeof x.mu === 'object' ? x.mu : {}, news: x.np !== 0, rc: x.rc, rcn: x.rcn, rw: x.rw, rf: x.rf, rs: x.rs, pp: x.pp, ppn: x.ppn };
}
/* a region chat line (or a line of a shared chat: the world chat, the French or Spanish chat, the Par Pari chat) that mentions or answers a player who
   is not in the game (functions/regionchat.js): a push notification, at most one every 10 minutes for each player
   (rcNote/{uid}, server-only), unless they blocked the writer or turned the chat, or its mention notices, off (dmx.rc,
   dmx.rcn; the World tab, dmx.rw, for a world chat line; the French tab, dmx.rf 0, for a French chat line; the Spanish tab, dmx.rs 0, for a Spanish one; the Par Pari tab, dmx.pp 0, or Par Pari's notices muted or off, dmx.ppn 1 or 0, for a Par Pari one). It never
   says what the line says. ch: the shared chat's id ('world', 'fr', 'es', 'pp', 'amb', 'wac'; true is the world chat), or nothing for a region's */
const CHAT_WHERE = { world: 'the world chat', fr: 'the French chat', es: 'the Spanish chat', pp: 'the Par Pari chat', amb: 'the ambassadors’ chat', wac: 'the Council chat', mentors: 'the mentors’ chat' };
export async function pushChatMention(db, to, by, name, reply, ch = '') {
  const chan = ch === true ? 'world' : CHAT_WHERE[ch] || /^(alliance|fa)\/[\w-]{1,128}$/.test(ch) ? ch : '';
  const now = Date.now(), ref = db.doc('rcNote/' + to), s = await ref.get();
  if (s.exists && now - (s.get('t') || 0) < NOTE_GAP) return 0;
  const pres = await db.doc('presence/' + to).get();
  if (pres.exists && now - ms(pres.get('t')) < ONLINE) return 0;
  const c = await choices(db, to);
  if (c.bl.has(by) || c.rc === 0 || c.rcn === 0 || (chan === 'world' && c.rw === 0) || (chan === 'fr' && c.rf === 0) || (chan === 'es' && c.rs === 0) || (chan === 'pp' && c.pp === 0) || (chan === 'pp' && (c.ppn === 0 || c.ppn === 1))) return 0;
  await ref.set({ t: now });
  const where = chan.startsWith('alliance/') ? 'the alliance chat' : chan.startsWith('fa/') ? 'a diplomatic channel' : CHAT_WHERE[chan] || 'the region chat';
  return pushTo(db, to, { title: reply ? `${name} answered you in ${where}` : `${name} mentioned you in ${where}`, body: 'Open the chat to read it.', tag: 'chat', url: chan ? '/#chat/' + chan : '/#chat' });
}
/* ttl: how many seconds the push service keeps it for a device that is off; urgency: 'high' wakes one that saves its battery */
export async function pushTo(db, uid, payload, { ttl = 6 * 3600, urgency = 'normal' } = {}) {
  const ref = db.doc('pushSubs/' + uid), s = await ref.get(), subs = s.exists && Array.isArray(s.get('s')) ? s.get('s') : [];
  if (!subs.length) return 0;
  const k = await pushKeys(db);
  if (!k) {
    if (!emulated()) return 0;
    await db.collection('pushOutbox').add({ to: uid, n: subs.length, payload, ttl, urgency, t: Date.now() });
    return subs.length;
  }
  webpush.setVapidDetails(k.subject, k.pub, k.priv);
  let sent = 0;
  const gone = [];
  for (const x of subs) {
    try { await webpush.sendNotification({ endpoint: x.e, keys: x.k }, JSON.stringify(payload), { TTL: ttl, urgency }); sent++; }
    catch (err) { if (err && (err.statusCode === 404 || err.statusCode === 410)) gone.push(x.e); }
  }
  if (gone.length) await ref.set({ s: subs.filter(x => !gone.includes(x.e)) }, { merge: true });
  return sent;
}

/* war, round two (functions/index.js, the referee): a player's capital besieged ('siege'), fallen with the nation
   ('fell'), or fallen while the government moves on to nn, its biggest city ('moved'); or a casus belli sent to its nation
   ('casus', functions/ca-casus.js: by whom, for what reason, with which demands, at: when a war may begin; away: how long
   its player has from when they open the game, before then; gone: no time at all, as nobody played it for 14 days): a
   notification, and a letter by post right away for a player who takes war letters (mailAccounts p.war) */
export async function warWord(db, to, kind, { by, nation, capital, at, nn, reason, demands, from, title, body, lead, away = 0, gone = false }) {
  const fell = kind === 'fell', moved = kind === 'moved', cap = capital || 'your capital';
  let pushed = 0, mailed = 0;
  /* how long until at, which both a casus belli and a landing name */
  const until = Number(at) - Date.now();
  /* landing parties (27 November 2026): a hostile landing on its way, capital the coast it makes for */
  if (kind === 'casus') {
    const long = ms => { const mins = Math.max(1, Math.round(ms / 60000)); return mins < 90 ? `${mins} minutes` : `${Math.round(mins / 30) / 2} hours`; }, left = long(until);
    const say = gone ? `It demands that you ${demands}. The war may begin at once.` : away ? `You have ${long(away)} from when you open the game, and ${left} at the most: ${demands}. After that the war may begin.` : `You have ${left}: ${demands}. After that the war may begin.`;
    try { pushed = await pushTo(db, to, { title: `${by} has sent you a casus belli`, body: say.slice(0, 300), tag: 'casus-' + to, url: '/#war' }); } catch (e) { pushed = 0; }
  } else if (kind === 'casans' || kind === 'undecl') {
    /* one answered (functions/ca-casus-settle.js): given in to, countered, or the counter-offer taken; a war the server ended
       (functions/ca-war-due.js warTell); or one begun without a casus belli (functions/ca-undeclared.js, #843), in their own words */
    try { pushed = await pushTo(db, to, { title: String(title).slice(0, 120), body: String(body).slice(0, 300), tag: 'casus-' + to, url: '/#war' }); } catch (e) { pushed = 0; }
  } else if (kind === 'landing') {
    const hrs = Math.max(1, Math.round(until / 3600000));
    try { pushed = await pushTo(db, to, { title: `${by} is sending a landing party`, body: `Its boats reach ${capital || 'your coast'} in about ${hrs} hours. Dig in on the beaches before they land.`, tag: 'landing-' + to, url: '/#map' }); } catch (e) { pushed = 0; }
  } else try { pushed = await pushTo(db, to, { title: fell || moved ? `${cap} has fallen` : `${by} has laid siege to ${cap}`, body: fell ? `${nation} has fallen to ${by}. Rise again, or start anew elsewhere.` : moved ? `${by} took ${cap}. Your government has moved to ${nn || 'your biggest city'}, and the war goes on.` : 'The final assault can come in a day. Surrender, or hold out and fight.', tag: 'siege-' + to, url: fell ? '/' : '/#map' }); } catch (e) { pushed = 0; }
  try {
    const acc = await db.doc('mailAccounts/' + to).get();
    if (acc.exists && acc.get('ok') && acc.get('e') && acc.get('p') && acc.get('p').war) {
      const cfg = await mailConfig(db);
      mailed = await send(db, [warLetter(cfg, { to: acc.get('e'), kind, by, nation, capital, at, nn, reason, demands, title, body, lead, away, gone, tok: acc.get('tok') })], cfg);
    }
  } catch (e) { mailed = 0; }
  return { pushed, mailed };
}
/* attacks seen coming (functions/ca-warn-tell.js, which decided that this letter goes, and to whom) */
export async function warnMail(db, letter) {
  const cfg = await mailConfig(db);
  return send(db, [warnLetter(cfg, letter)], cfg);
}
/* dormant decay (functions/fade-rules.js): the founder of a fading nation is told when a city breaks away, or when the
   neighbours take over its land (then at most once every gap ms: fadeNote/{uid} {t}, server-only) */
export async function fadeWord(db, to, { title, body, tag }, gap = 0) {
  if (gap) {
    const ref = db.doc('fadeNote/' + to), now = Date.now();
    const go = await db.runTransaction(async tx => { const s = await tx.get(ref); if (s.exists && now - (Number(s.get('t')) || 0) < gap) return false; tx.set(ref, { t: now }); return true; });
    if (!go) return 0;
  }
  try { return await pushTo(db, to, { title: String(title).slice(0, 120), body: String(body).slice(0, 300), tag: tag || 'fade-' + to, url: '/#map' }); } catch (e) { return 0; }
}
/* an important development news post, told by notification (see the top of this file) */
const NEWS_SUBS = 3000, NEWS_AT_ONCE = 12;
async function newsPush(db, uid, d, now) {
  const who = await identity(uid);
  if (!who.admin) throw new HttpsError('permission-denied', 'Only admins can announce development news.');
  const post = typeof d.post === 'string' && /^[A-Za-z0-9]{20}$/.test(d.post) ? d.post : '';
  if (!post) throw new HttpsError('invalid-argument', 'Choose a news post.');
  const p = await db.doc('devnews/' + post).get();
  if (!p.exists || p.get('pub') !== true || p.get('ip') !== true) throw new HttpsError('failed-precondition', 'Only a published post marked important is announced.');
  const st = db.doc('devnewsStat/' + post);
  /* claimed first, so two calls at once cannot both send */
  const fresh = await db.runTransaction(async tx => {
    const s = await tx.get(st);
    if (s.exists && typeof s.get('pt') === 'number') return false;
    tx.set(st, { pt: now }, { merge: true });
    return true;
  });
  if (!fresh) { const s = await st.get(); return { ok: true, again: true, n: s.get('ps') || 0, players: s.get('pn') || 0 }; }
  const ti = String(p.get('ti') || '').slice(0, 120), ex = String(p.get('ex') || '').replace(/\s+/g, ' ').trim();
  const payload = { title: 'Edictum news: ' + ti, body: ex.length > 140 ? ex.slice(0, 138) + '…' : ex || 'An important post from the Edictum team.', tag: 'news-' + post, url: '/#devnews/' + post };
  const subs = await db.collection('pushSubs').limit(NEWS_SUBS).get();
  let sent = 0, players = 0;
  const one = async id => {
    if (!isId(id)) return;
    const [pres, c] = await Promise.all([db.doc('presence/' + id).get(), choices(db, id)]);
    if (!c.news || (pres.exists && now - ms(pres.get('t')) < ONLINE)) return;
    const k = await pushTo(db, id, payload);
    if (k) { sent += k; players++; }
  };
  const ids = subs.docs.map(x => x.id);
  for (let i = 0; i < ids.length; i += NEWS_AT_ONCE) await Promise.all(ids.slice(i, i + NEWS_AT_ONCE).map(id => one(id).catch(() => {})));
  await st.set({ ps: sent, pn: players }, { merge: true });
  return { ok: true, n: sent, players };
}

export async function forgetLetters(uid) {
  const db = getFirestore();
  const q = await Promise.all([
    db.collection('lpair').where('by', '==', uid).get(), db.collection('lpair').where('to', '==', uid).get(),
    db.collection('lblock').where('b', '==', uid).get(), db.collection('lblock').where('x', '==', uid).get(),
    db.collection('lseen').where('r', '==', uid).get(), db.collection('lseen').where('w', '==', uid).get()
  ]);
  const refs = q.flatMap(r => r.docs.map(d => d.ref)).concat([db.doc('pushSubs/' + uid)]);
  for (let i = 0; i < refs.length; i += 400) { const b = db.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
}

export async function lettersStep(uid, d) {
  const db = getFirestore(), now = Date.now();
  if (d.step === 'key') { const k = await pushKeys(db); return { key: k ? k.pub : '' }; }
  if (d.step === 'add') {
    const x = cleanSub(d.sub);
    if (!x) throw new HttpsError('invalid-argument', 'That is not a push subscription.');
    const ref = db.doc('pushSubs/' + uid);
    await db.runTransaction(async tx => {
      const s = await tx.get(ref), subs = s.exists && Array.isArray(s.get('s')) ? s.get('s') : [];
      tx.set(ref, { s: subs.filter(o => o.e !== x.e).concat(x).slice(-SUBS_MAX) }, { merge: true });
    });
    return { ok: true };
  }
  if (d.step === 'remove' || d.step === 'status') {
    const e = typeof d.endpoint === 'string' ? d.endpoint : '', ref = db.doc('pushSubs/' + uid), s = await ref.get();
    const subs = s.exists && Array.isArray(s.get('s')) ? s.get('s') : [];
    if (d.step === 'status') return { on: !!e && subs.some(o => o.e === e) };
    if (subs.some(o => o.e === e)) await ref.set({ s: subs.filter(o => o.e !== e) }, { merge: true });
    return { ok: true };
  }
  if (d.step === 'news') return newsPush(db, uid, d, now);
  /* new edicts too, for the first days (the first steps' offer): kept with the subscriptions, read by edictPushTick */
  if (d.step === 'edicts') { await db.doc('pushSubs/' + uid).set({ ed: d.on === true ? now + 3 * DAY : 0 }, { merge: true }); return { ok: true }; }
  /* the Almanac's reminders and its calendar link (functions/almanac.js) */
  if (d.step === 'alm') return almStep(db, uid, d, now);
  if (d.step === 'cal') return almCalStep(db, uid, d);
  if (d.step !== 'notify') throw new HttpsError('invalid-argument', 'Unknown step.');
  const ids = Array.isArray(d.ids) ? [...new Set(d.ids.filter(x => typeof x === 'string'))].slice(0, 13) : [];
  const fresh = [];
  for (const id of ids) {
    const m = LETTER_ID.exec(id);
    if (!m || m[1] !== uid) continue;
    const s = await db.doc('letters/' + id).get();
    if (!s.exists || s.get('by') !== uid || now - ms(s.get('ts')) > FRESH) continue;
    fresh.push({ to: s.get('to'), g: s.get('g') && typeof s.get('g').id === 'string' ? s.get('g') : null });
  }
  if (!fresh.length) return { ok: true, n: 0 };
  const me = await db.doc('summaries/' + uid).get(), name = me.exists && typeof me.get('name') === 'string' ? me.get('name') : 'A nation';
  let told = 0, cfg = null;
  for (const f of fresh) {
    const to = f.to;
    if (!isId(to)) continue;
    const noteRef = db.doc('lnote/' + uid + '~' + to), note = await noteRef.get();
    if (note.exists && now - (note.get('t') || 0) < NOTE_GAP) continue;
    const pres = await db.doc('presence/' + to).get();
    if (pres.exists && now - ms(pres.get('t')) < ONLINE) continue;
    const c = await choices(db, to);
    if (c.bl.has(uid) || c.mu[uid] || (f.g && c.mu[f.g.id])) continue;
    await noteRef.set({ t: now });
    const group = f.g && typeof f.g.nm === 'string' && f.g.nm ? f.g.nm : '';
    const payload = { title: group ? `${name} wrote to ${group}` : `A letter from ${name}`, body: group ? 'A new letter in your group conversation.' : `${name} has written to you.`, tag: 'letter-' + (f.g ? f.g.id : uid), url: '/#messages' };
    const pushed = await pushTo(db, to, payload);
    /* a letter by post, right away, for a reader who asked for that */
    const acc = await db.doc('mailAccounts/' + to).get();
    let mailed = 0;
    if (acc.exists && acc.get('ok') && acc.get('e') && acc.get('p') && acc.get('p').msg && acc.get('p').now) {
      const day = Math.floor(now / DAY), nn = acc.get('nowN') || {}, count = nn.d === day ? nn.n || 0 : 0;
      if (count < NOW_DAY) {
        const them = await db.doc('summaries/' + to).get();
        cfg = cfg || await mailConfig(db);
        try {
          mailed = await send(db, [nowLetter(cfg, { to: acc.get('e'), nation: them.exists ? them.get('name') : '', from: name, group, tok: acc.get('tok') })], cfg);
          await acc.ref.update({ nowN: { d: day, n: count + 1 } });
        } catch (e) { mailed = 0; }
      }
    }
    if (pushed || mailed) told++;
  }
  return { ok: true, n: told };
}
