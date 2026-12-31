import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';
import { eligibility, refuse, nationJSON } from './eligibility.js';
import { NPC, npcAffinity } from './alliances.js';
import { npcFell } from './npc-falls.js';
import { JV_KINDS, JV_HOURS, JV_ANSWER, JV_NOTICE, JV_KEEP, JV_OLD, JV_NPC_MIN, JV_ID, JV_DOC, jvLive, jvWaiting, jvHolds, jvVoid, jvRoute, jvBores, JV_BORE, jvMaxOf, jvAirport, JV_LAND, jvLineName,
  JV_LV_MAX, JV_LV_AGE, JV_LINE, JV_WAY, JV_ANSWER_WIDE, jvMembers, jvIsLine, jvLevel, jvLevelSince, jvUpWaiting, jvBuildHours, jvNowLine, jvHoldsFor, jvWays,
  jvComplete, jvLineRoute, jvLeave, JV_CALL, jvCallOpen } from './venture-rules.js';
import { rcSilence, RC_KEEP } from './regionchat.js';
import { chatFilterWhy } from './chat-filter.js';

/* Joint ventures between two neighbouring nations (by land, or across the water for a sea tunnel), written only here (civic ops jv*; functions/venture-rules.js holds the
   data's shape and the rules). A nation proposes one to a nation of its region: a player accepts or declines
   it within two days, and a computer nation answers at once by its affinity. Each side's half is taken by its own save
   and listed in its record (jvp), where this reads it: jvOffer files what the proposer's saved record holds, and jvAnswer
   accepts only once the accepting nation's saved record holds its half. Either side may end one with notice; one that
   is declined, withdrawn or ended stays on record for a while, so both games settle what they paid. The game works out
   what a venture gives, and only while the two nations still hold its route and are at peace.
   Since 17 December 2026 (docs/region-ventures.md, part 2) a venture may be a regional line of three to six nations, may
   cross up to two player nations by right of way (jvGrant answers for one), grows through three levels (jvUp, jvUpAnswer),
   and may be built round a nation that withdrew its right of way (jvRound). venture-rules.js says how each is kept.
   Since 29 December 2026 a line may be a shared airline (docs/air-routes.md, part 3), and airName says whether a nation may
   call its own airline what it asks: the name itself is kept in the nation's record (n.aln). */
const isId = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
const isUid = v => isId(v) && !v.startsWith('npc-');
const regOf = e => e.n.reg || e.saved.get('reg') || '';
const founded = n => Number.isFinite(Number(n && n.founded)) && Number(n.founded) > 0 ? Number(n.founded) : 0;
const nameOf = n => (n && typeof n.name === 'string' && n.name.slice(0, 80)) || 'That nation';
const paid = n => Array.isArray(n && n.jvp) ? n.jvp.filter(x => x && typeof x === 'object') : [];
const num = v => Number(v) || 0;
/* at war: a war declared later than any peace either side made (the record keeps both, for players and computer nations) */
const atWar = (rec, id) => { const w = Number(rec?.wars?.[id]?.t) || 0, p = Number(rec?.peace?.[id]) || 0; return w > 0 && w > p; };
export const JV_WORD = { road: 'border road', rail: 'border railway', bridge: 'toll bridge', tunnel: 'sea tunnel', air: 'joint air route' };

/* every venture a nation is party to, read in the transaction */
async function partyTo(tx, db, id) {
  const qs = await tx.get(db.collection('ventures').where('p', 'array-contains', id));
  return qs.docs.map(s => ({ id: s.id, V: s.data() }));
}
/* a joint air route counts against a limit of its own (jvMaxOf), beside the others' */
function full(list, recs, now, skip, whose, id, k) {
  const air = k === 'air', max = jvMaxOf(k), what = air ? 'joint air routes and shared airlines' : 'joint ventures';
  const n = list.filter(x => x.id !== skip && (x.V.k === 'air') === air && (id ? jvHoldsFor(x.V, id, now) : jvHolds(x.V, now)) && !jvVoid(x.V, recs)).length;
  if (n >= max) refuse(whose ? 'jv_max_them' : 'jv_max', whose ? `${whose} already takes part in ${max} ${what}, the most a nation may.` : `You already take part in ${max} ${what}, the most a nation may. End one, or withdraw an offer, first.`);
}
async function loadVenture(tx, db, d) {
  const vid = typeof d.vid === 'string' && JV_DOC.test(d.vid) ? d.vid : '';
  if (!vid) throw new HttpsError('invalid-argument', 'Choose a joint venture.');
  const ref = db.doc('ventures/' + vid), s = await tx.get(ref);
  return { vid, ref, V: s.exists ? s.data() : null };
}
/* the saved records of these player nations, read in the transaction ({id: record}, null for one that is gone) */
async function recsOf(tx, db, ids) {
  const want = [...new Set(ids.filter(isUid))], snaps = await Promise.all(want.map(x => tx.get(db.doc('nations/' + x))));
  const recs = {}, regs = {};
  snaps.forEach((s, i) => { recs[want[i]] = s.exists ? nationJSON(s) : null; regs[want[i]] = s.exists ? s.get('reg') || '' : ''; });
  return { recs, regs };
}
const label = (recs, id) => NPC.get(id) ? NPC.get(id).name : nameOf(recs[id]);
/* the first two of these nations at war with each other (every two of the members, and each nation crossed with each member) */
function warOf(m, cr, recs) {
  const pairs = [];
  for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) pairs.push([m[i], m[j]]);
  for (const x of cr) for (const y of m) pairs.push([x, y]);
  return pairs.find(([x, y]) => (recs[x] && atWar(recs[x], y)) || (recs[y] && atWar(recs[y], x))) || null;
}
const DECLINE = (who, now) => ({ st: 'declined', by: who, dt: now, exp: Timestamp.fromMillis(now + JV_KEEP) });
const DAY = 86400000;
const text = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/* the venture board (part 3): a venture proposed from its nation's own call (cl, from the entry's cl flag) marks the call
   built once every member has paid. callOf reads the call before anything is written, as a transaction must */
const callRef = (db, uid) => db.doc('jvcalls/' + uid);
async function callOf(tx, db, uid) { return isUid(uid) ? tx.get(callRef(db, uid)) : null; }
function callBuilt(tx, cs, now, vid) { if (cs && cs.exists && jvCallOpen(cs.data(), now)) tx.update(cs.ref, { st: 'built', bt: now, bv: vid }); }

/* a proposal: the half and the route the proposer's saved record holds (jvp, w 'a', id), filed once; to a player it waits
   for an answer, a computer nation answers at once. A line lists its members in order (m, the proposer first) and a
   station of each (c); cr lists the player nations a road or railway crosses by right of way, each asked with it */
async function jvOffer(db, who, d) {
  const id = typeof d.id === 'string' && JV_ID.test(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose a joint venture to propose.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), reg = regOf(e), now = Date.now(), vid = who.uid + '_' + id, ref = db.doc('ventures/' + vid);
    const cur = await tx.get(ref);
    if (cur.exists) return { ok: true, dup: true, vid, st: cur.get('st') || '' };
    const c = paid(e.n).find(x => x.w === 'a' && x.id === id);
    if (!c) refuse('jv_none', 'That joint venture is not in your saved nation yet. It goes as soon as your nation is saved.');
    if (!Number.isFinite(c.t) || now - c.t > JV_OLD || c.t > now + 60000) refuse('jv_old', 'That proposal waited too long to be sent, so your half is back in your stockpile.');
    const k = JV_KINDS.includes(c.k) ? c.k : '', line = Array.isArray(c.m);
    const m = line ? c.m : [who.uid, c.to], cr = Array.isArray(c.cr) ? c.cr : [];
    if (line && (!JV_LINE.kinds.includes(k) || m.length < JV_LINE.min || m.length > JV_LINE.max || m[0] !== who.uid || !m.every(isId) || new Set(m).size !== m.length
      || !Array.isArray(c.c) || c.c.length !== m.length)) refuse('jv_bad', 'That regional line could not be read.');
    /* a shared airline's name is seen by the whole region, so it passes the chat filter */
    const fleet = line && k === 'air', nm = fleet ? jvLineName(c.nm) : '';
    if (fleet && !nm) refuse('jv_name', `An airline’s name has ${JV_LINE.nm[0]} to ${JV_LINE.nm[1]} characters.`);
    if (nm && chatFilterWhy(nm)) refuse('jv_name', chatFilterWhy(nm) === 'link' ? 'An airline’s name may not hold a link.' : 'Choose another name for the airline.');
    /* a sea tunnel may run JV_BORE hexes further when either nation holds a finished Tunnelling Works: the proposer's is
       checked here, the partner's (later) once its record is read */
    let path = !k ? null : line ? jvLineRoute(k, c.c, c.path) : jvRoute(k, c.ca, c.cb, c.path, k === 'tunnel' && jvBores(e.n, now) ? JV_BORE : 0);
    const later = !path && k === 'tunnel' && !line ? jvRoute(k, c.ca, c.cb, c.path, JV_BORE) : null;
    if (!path && !later) refuse('jv_bad', 'That joint venture’s route could not be read.');
    if (cr.length && (!JV_LAND.includes(k) || cr.length > JV_WAY || !cr.every(isUid) || new Set(cr).size !== cr.length || cr.some(x => m.includes(x))))
      refuse('jv_bad', 'That right of way could not be read.');
    const others = m.slice(1);
    if (others.some(x => !isId(x) || x === who.uid || (!NPC.get(x) && !isUid(x)))) refuse('jv_target', 'Choose a nation of your region.');
    const npcs = others.filter(x => NPC.get(x)), players = others.filter(x => !NPC.get(x));
    const { recs: R, regs } = await recsOf(tx, db, [...players, ...cr]), recs = { [who.uid]: e.n, ...R };
    for (const x of npcs) if (NPC.get(x).reg !== reg || await npcFell(tx, db, reg, x)) refuse('jv_target', 'That nation is not in your region.');
    for (const x of players) if (!recs[x] || regs[x] !== reg) refuse('jv_target', line ? `${label(recs, x)} is not a nation of your region.` : 'That nation is not in your region.');
    for (const x of cr) if (!recs[x] || regs[x] !== reg) refuse('jv_target', 'A nation the route crosses is not in your region.');
    if (!path) {
      if (recs[m[1]] && jvBores(recs[m[1]], now)) path = later;
      else refuse('jv_bad', 'That sea tunnel runs under more water than a joint venture may without a Tunnelling Works.');
    }
    /* an air route joins a finished Airport of each (a computer nation's capital always has one) */
    if (fleet) {
      if (!jvAirport(e.n, c.c[0], now)) refuse('jv_air', 'A shared airline has its hub at a finished Airport of yours, and your saved nation has none in that city.');
      m.forEach((x, i) => { if (i && recs[x] && !jvAirport(recs[x], c.c[i], now)) refuse('jv_air', `${label(recs, x)} has no finished Airport in that city.`); });
    } else if (k === 'air') {
      if (!jvAirport(e.n, c.ca, now)) refuse('jv_air', 'A joint air route starts at a finished Airport of yours, and your saved nation has none in that city.');
      if (recs[m[1]] && !jvAirport(recs[m[1]], c.cb, now)) refuse('jv_air', `${label(recs, m[1])} has no finished Airport in that city.`);
    }
    const war = warOf(m, cr, recs);
    if (war) refuse('jv_war', war.includes(who.uid) ? 'You are at war with that nation. Make peace first.' : `${label(recs, war[0])} and ${label(recs, war[1])} are at war. A joint venture needs them at peace.`);
    const lists = await Promise.all([who.uid, ...players].map(x => partyTo(tx, db, x)));
    [who.uid, ...players].forEach((x, i) => full(lists[i], recs, now, vid, x === who.uid ? '' : nameOf(recs[x]), x, k));
    const to = m[1];
    if (!line && lists[0].some(x => !jvIsLine(x.V) && x.V.k === k && Array.isArray(x.V.p) && x.V.p.includes(to) && jvHolds(x.V, now) && !jvVoid(x.V, recs)))
      refuse('jv_exists', `You already have a ${JV_WORD[k]} with that nation, built or offered.`);
    for (const x of npcs) { const af = npcAffinity(x, e.n); if (af < JV_NPC_MIN) refuse('jv_npc', `${NPC.get(x).name} declined: its affinity with you is ${af}, and a joint venture needs ${JV_NPC_MIN}.`); }
    const f = {}; for (const x of [who.uid, ...players]) if (founded(recs[x])) f[x] = founded(recs[x]);
    const cs = c.cl ? await callOf(tx, db, who.uid) : null;
    const base = line ? { k, reg, p: [...m].sort(), a: who.uid, m, c: c.c, ca: c.c[0], cb: c.c[c.c.length - 1], path, t: now, f, ...(nm ? { nm } : {}) }
      : { k, reg, p: [who.uid, to].sort(), a: who.uid, b: to, ca: c.ca, cb: c.cb, path, t: now, f };
    const doc = { ...base, ok: [who.uid, ...npcs], ...(cr.length ? { w: cr, wg: [] } : {}), ...(npcs.length ? { npc: true } : {}), ...(cs && cs.exists ? { cl: who.uid } : {}) };
    if (jvComplete(doc)) {
      const dd = now + jvBuildHours(k, m.length - 1, 1) * 3600000;
      tx.create(ref, { ...doc, st: 'active', at: now, d: dd });
      callBuilt(tx, cs, now, vid);
      return { ok: true, vid, st: 'active', d: dd };
    }
    const x = now + (line || cr.length ? JV_ANSWER_WIDE : JV_ANSWER);
    tx.create(ref, { ...doc, st: 'offered', x, exp: Timestamp.fromMillis(x + JV_KEEP) });
    return { ok: true, vid, st: 'offered', x };
  });
}

/* a member's answer: accepted (once its own saved record holds its half, jvp w 'b', v), it is paid for; once every member
   has paid and every nation crossed has granted, it is built. Declined, it is kept as declined, so every game gives its
   half back */
async function jvAnswer(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, hidden: !d.yes }), now = Date.now();
    const { vid, ref, V } = await loadVenture(tx, db, d), m = V ? jvMembers(V) : [];
    if (!V || V.a === who.uid || !m.includes(who.uid) || !jvWaiting(V, now)) refuse('jv_gone', 'That offer is no longer there.');
    const ok = Array.isArray(V.ok) ? V.ok : [V.a];
    if (!d.yes) { tx.update(ref, DECLINE(who.uid, now)); return { ok: true }; }
    if (ok.includes(who.uid)) return { ok: true, vid, st: 'offered', paid: true };
    const cs = V.cl ? await callOf(tx, db, V.cl) : null;
    const c = paid(e.n).find(x => x.w === 'b' && x.v === vid);
    if (!c || c.k !== V.k) refuse('jv_none', 'Your half is not in your saved nation yet. The answer goes as soon as your nation is saved.');
    if (!Number.isFinite(c.t) || now - c.t > JV_OLD || c.t > now + 60000) refuse('jv_old', 'That answer waited too long to be sent, so your half is back in your stockpile.');
    const cr = Array.isArray(V.w) ? V.w : [], { recs: R, regs } = await recsOf(tx, db, [...m.filter(x => x !== who.uid), ...cr]), recs = { ...R, [who.uid]: e.n };
    if (!recs[V.a] || regs[V.a] !== regOf(e) || jvVoid(V, recs)) {
      /* written, not refused, so it stays declined: every game gives its half back */
      tx.update(ref, DECLINE(who.uid, now));
      return { ok: false, why: 'gone' };
    }
    const war = warOf(m, cr, recs);
    if (war) refuse('jv_war', war.includes(who.uid) ? 'You are at war with a nation of that venture. Make peace first.' : `${label(recs, war[0])} and ${label(recs, war[1])} are at war. A joint venture needs them at peace.`);
    full(await partyTo(tx, db, who.uid), recs, now, vid, '', who.uid, V.k);
    const f = { ...(V.f || {}), ...(founded(e.n) ? { [who.uid]: founded(e.n) } : {}) }, nok = [...ok, who.uid];
    if (jvComplete({ ...V, ok: nok })) {
      const dd = now + jvBuildHours(V.k, m.length - 1, 1) * 3600000;
      tx.update(ref, { st: 'active', ok: nok, at: now, d: dd, f, x: FieldValue.delete(), exp: FieldValue.delete() });
      callBuilt(tx, cs, now, vid);
      return { ok: true, vid, st: 'active', d: dd };
    }
    tx.update(ref, { ok: nok, f });
    return { ok: true, vid, st: 'offered', x: V.x };
  });
}
/* a nation a road or railway would cross answers for its right of way: granted, and once every member has paid, it is
   built; refused, the venture is declined and every half comes back. It pays nothing */
async function jvGrant(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, hidden: !d.yes }), now = Date.now();
    const { vid, ref, V } = await loadVenture(tx, db, d);
    if (!V || !Array.isArray(V.w) || !V.w.includes(who.uid) || !jvWaiting(V, now)) refuse('jv_gone', 'That request is no longer there.');
    const wg = Array.isArray(V.wg) ? V.wg : [];
    if (!d.yes) { tx.update(ref, DECLINE(who.uid, now)); return { ok: true }; }
    if (wg.includes(who.uid)) return { ok: true, vid, st: 'offered' };
    const m = jvMembers(V), { recs: R } = await recsOf(tx, db, m), recs = { ...R, [who.uid]: e.n }, war = warOf(m, [who.uid], recs);
    if (war) refuse('jv_war', 'You are at war with a nation of that venture. Make peace first.');
    const nwg = [...wg, who.uid], cs = V.cl ? await callOf(tx, db, V.cl) : null;
    if (jvComplete({ ...V, wg: nwg })) {
      const dd = now + jvBuildHours(V.k, m.length - 1, 1) * 3600000;
      tx.update(ref, { st: 'active', wg: nwg, at: now, d: dd, x: FieldValue.delete(), exp: FieldValue.delete() });
      callBuilt(tx, cs, now, vid);
      return { ok: true, vid, st: 'active', d: dd };
    }
    tx.update(ref, { wg: nwg });
    return { ok: true, vid, st: 'offered' };
  });
}
/* an offer taken back before it is answered */
async function jvCancel(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false, hidden: true });
    const { ref, V } = await loadVenture(tx, db, d), now = Date.now();
    if (V && V.st === 'offered' && V.a === who.uid) tx.update(ref, { st: 'declined', by: who.uid, dt: now, exp: Timestamp.fromMillis(now + JV_KEEP) });
    return { ok: true };
  });
}
/* ending with notice: in force until it runs out, then kept on record a while. A station at either end of a line leaves
   instead (out), and the rest goes on; one in the middle ends the whole line. A nation crossed withdraws its right of
   way (wo), which cuts the venture until it is built round. The game takes the goodwill with the others (others) */
async function jvEnd(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false, hidden: true });
    const { ref, V } = await loadVenture(tx, db, d), now = Date.now();
    if (!V || !Array.isArray(V.p) || !jvLive(V, now)) refuse('jv_gone', 'That joint venture is not in force.');
    const L = jvNowLine(V, now);
    if (!L.m.includes(who.uid)) {
      if (!jvWays(V, now).includes(who.uid)) refuse('jv_gone', 'That joint venture is not in force.');
      const wo = { ...(V.wo || {}) };
      if (num(wo[who.uid]) > now) return { ok: true, end: wo[who.uid], way: true };
      wo[who.uid] = now + JV_NOTICE; tx.update(ref, { wo });
      return { ok: true, end: wo[who.uid], way: true, others: L.m };
    }
    if (V.st === 'ending') return { ok: true, end: V.end };
    const out = { ...(V.out || {}) }, others = L.m.filter(x => x !== who.uid);
    if (num(out[who.uid]) > now) return { ok: true, end: out[who.uid], leave: true };
    const going = L.m.filter(x => num(out[x]) > now).length;
    if (jvIsLine(V) && L.m.length - going - 1 >= 2 && jvLeave(V, who.uid, now)) {
      out[who.uid] = now + JV_NOTICE; tx.update(ref, { out });
      return { ok: true, end: out[who.uid], leave: true, other: others[0], others };
    }
    const end = now + JV_NOTICE;
    tx.update(ref, { st: 'ending', end, by: who.uid, exp: Timestamp.fromMillis(end + JV_KEEP) });
    return { ok: true, end, other: others[0], others };
  });
}

/* the next level: proposed by a member with its part paid (jvp {w:'u', v, id, lv}), once the venture has been open long
   enough at its level; the other members pay theirs (jvUpAnswer) within JV_ANSWER_WIDE, a computer nation at once */
async function jvUp(db, who, d) {
  const id = typeof d.id === 'string' && JV_ID.test(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose an upgrade to propose.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), now = Date.now();
    const { vid, ref, V } = await loadVenture(tx, db, d);
    if (!V || !jvLive(V, now) || V.st === 'ending' || now < num(V.d)) refuse('jv_gone', 'That joint venture is not open.');
    if (V.up && V.up.id === id) return { ok: true, dup: true, vid, st: V.up.st };
    const L = jvNowLine(V, now);
    if (!L.m.includes(who.uid)) refuse('jv_gone', 'That joint venture is not yours.');
    if (jvUpWaiting(V, now)) refuse('jv_up_wait', 'An upgrade of that venture is already waiting for its parts.');
    if (V.up && V.up.st === 'active' && now < num(V.up.d)) refuse('jv_up_wait', 'That venture is still being upgraded.');
    const lv = jvLevel(V, now), next = lv + 1;
    const c = paid(e.n).find(x => x.w === 'u' && x.v === vid && x.id === id);
    if (!c) refuse('jv_none', 'Your part is not in your saved nation yet. It goes as soon as your nation is saved.');
    if (!Number.isFinite(c.t) || now - c.t > JV_OLD || c.t > now + 60000) refuse('jv_old', 'That proposal waited too long to be sent, so your part is back in your stockpile.');
    if (next > JV_LV_MAX || c.lv !== next || c.k !== V.k) refuse('jv_up_max', next > JV_LV_MAX ? 'That joint venture is at its highest level.' : 'That joint venture has changed level since. Your part is back in your stockpile.');
    if (now - jvLevelSince(V, now) < JV_LV_AGE[next]) refuse('jv_up_soon', `Level ${next} can be proposed once the venture has been open ${JV_LV_AGE[next] / 86400000} days at level ${lv}.`);
    const { recs: R } = await recsOf(tx, db, L.m.filter(x => x !== who.uid)), recs = { ...R, [who.uid]: e.n };
    if (warOf(L.m, [], recs)) refuse('jv_war', 'Two nations of that venture are at war. It can be upgraded at peace.');
    const fold = V.up && V.up.st === 'active' && num(V.up.at) > 0 && now >= num(V.up.d) ? { lv: V.up.lv, lvd: V.up.d } : {};
    const up = { id, lv: next, by: who.uid, t: now, ok: [who.uid, ...L.m.filter(x => NPC.get(x))], st: 'offered', x: now + JV_ANSWER_WIDE };
    if (L.m.every(x => up.ok.includes(x))) { delete up.x; up.st = 'active'; up.at = now; up.d = now + jvBuildHours(V.k, L.m.length - 1, next) * 3600000; }
    tx.update(ref, { ...fold, up });
    return { ok: true, vid, st: up.st, ...(up.d ? { d: up.d } : { x: up.x }) };
  });
}
/* a member pays its part of an upgrade (jvp {w:'u', v, id: the upgrade's}), or declines it: then every part comes back */
async function jvUpAnswer(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, hidden: !d.yes }), now = Date.now();
    const { vid, ref, V } = await loadVenture(tx, db, d), L = V ? jvNowLine(V, now) : null;
    if (!V || !L.m.includes(who.uid) || !jvUpWaiting(V, now) || (d.id && d.id !== V.up.id)) refuse('jv_gone', 'That upgrade is no longer waiting.');
    const ok = Array.isArray(V.up.ok) ? V.up.ok : [];
    if (!d.yes) { tx.update(ref, { up: { ...V.up, st: 'declined', dby: who.uid, dt: now } }); return { ok: true }; }
    if (ok.includes(who.uid)) return { ok: true, vid, st: 'offered' };
    const c = paid(e.n).find(x => x.w === 'u' && x.v === vid && x.id === V.up.id);
    if (!c || c.lv !== V.up.lv) refuse('jv_none', 'Your part is not in your saved nation yet. The answer goes as soon as your nation is saved.');
    if (!Number.isFinite(c.t) || now - c.t > JV_OLD || c.t > now + 60000) refuse('jv_old', 'That answer waited too long to be sent, so your part is back in your stockpile.');
    const up = { ...V.up, ok: [...ok, who.uid] };
    if (L.m.every(x => up.ok.includes(x))) { delete up.x; up.st = 'active'; up.at = now; up.d = now + jvBuildHours(V.k, L.m.length - 1, up.lv) * 3600000; }
    tx.update(ref, { up });
    return { ok: true, vid, st: up.st, ...(up.d ? { d: up.d } : {}) };
  });
}
/* built round: a road's or railway's new path between the same stations (a line's as it stands now), through nations
   that still grant their right of way; it is cut until rd */
async function jvRound(db, who, d) {
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { ref, V } = await loadVenture(tx, db, d), now = Date.now();
    if (!V || !jvLive(V, now) || V.st === 'ending' || now < num(V.d) || !JV_LAND.includes(V.k)) refuse('jv_gone', 'That joint venture is not open.');
    const L = jvNowLine(V, now), ways = jvWays(V, now), cr = Array.isArray(d.cr) ? d.cr : [];
    if (!L.m.includes(who.uid)) refuse('jv_gone', 'That joint venture is not yours.');
    const path = L.c.length > 2 ? jvLineRoute(V.k, L.c, d.path) : jvRoute(V.k, L.c[0], L.c[1], d.path);
    if (!path) refuse('jv_bad', 'That route could not be read.');
    if (cr.length > JV_WAY || !cr.every(x => ways.includes(x))) refuse('jv_bad', 'That route crosses a nation that has not granted right of way.');
    const rd = now + (JV_HOURS[V.k] || 0) * 3600000;
    tx.update(ref, { path, rd, ...(jvIsLine(V) ? { m: L.m, c: L.c, ca: L.c[0], cb: L.c[L.c.length - 1] } : {}),
      ...(Array.isArray(V.w) ? { w: cr, wg: cr, wo: Object.fromEntries(Object.entries(V.wo || {}).filter(([x]) => cr.includes(x))) } : {}) });
    return { ok: true, rd };
  });
}

/* a nation that is deleted (its account, or by an admin) is party to nothing: a line it ends goes on without it, a venture
   that crosses it loses that right of way (one still asking for it is declined); called outside any other transaction */
export async function jvDrop(db, uid) {
  /* its call goes from the board, and its answers from everyone else's */
  try {
    const qa = await db.collection('jvcalls').where('au', 'array-contains', uid).get(), b = db.batch();
    b.delete(callRef(db, uid));
    for (const s of qa.docs) { const ans = (s.get('ans') || []).filter(x => x && x.u !== uid); b.update(s.ref, { ans, au: ans.map(x => x.u) }); }
    await b.commit();
  } catch (e) { console.warn('jvDrop calls', uid, e && e.message); }
  try {
    const [qs, qw] = await Promise.all([db.collection('ventures').where('p', 'array-contains', uid).get(), db.collection('ventures').where('w', 'array-contains', uid).get()]);
    if (qs.empty && qw.empty) return;
    const b = db.batch(), now = Date.now(), seen = new Set();
    for (const s of qs.docs) {
      seen.add(s.id); const V = s.data(), left = jvIsLine(V) && jvLive(V, now) ? jvLeave(V, uid, now) : null;
      if (left) b.update(s.ref, { m: left.m, c: left.c, path: left.path, ca: left.c[0], cb: left.c[left.c.length - 1], p: (V.p || []).filter(x => x !== uid) });
      else b.delete(s.ref);
    }
    for (const s of qw.docs) {
      if (seen.has(s.id)) continue; const V = s.data();
      if (V.st === 'offered') b.update(s.ref, DECLINE(uid, now));
      else b.update(s.ref, { w: (V.w || []).filter(x => x !== uid), wg: (V.wg || []).filter(x => x !== uid) });
    }
    await b.commit();
  } catch (e) { console.warn('jvDrop', uid, e && e.message); }
}

/* ── the venture board (part 3; venture-rules.js JV_CALL says how a call is kept) ── */
const KIND_WORD = { road: 'a border road', rail: 'a border railway', bridge: 'a toll bridge', tunnel: 'a sea tunnel', lroad: 'a regional road', lrail: 'a regional railway', air: 'a joint air route', lair: 'a shared airline' };
const DIR_WORD = { n: 'the north', e: 'the east', s: 'the south', w: 'the west' };
export const callText = C => `Partners wanted: ${KIND_WORD[C.k]} from ${C.cn}, toward ${C.to ? C.tn : C.dir ? 'anyone to ' + DIR_WORD[C.dir] : 'anyone'}.${C.x ? ` “${C.x}”` : ''}`;

/* a nation posts a call: one at a time, from one of its own cities (the name is its record's, the capital's
   when the city has none). It is announced in the region chat (sys 'jvcall'), unless the nation is silenced there */
async function jvCall(db, who, d) {
  const k = JV_CALL.kinds.includes(d.k) ? d.k : '', dir = JV_CALL.dirs.includes(d.dir) ? d.dir : '', c = Number.isInteger(d.c) && d.c >= 0 && d.c < 1e7 ? d.c : -1;
  const to = typeof d.to === 'string' ? d.to : '', x = text(d.x, JV_CALL.note);
  if (!k || c < 0) throw new HttpsError('invalid-argument', 'Choose what to build and the city it starts from.');
  if (to && (!isId(to) || to === who.uid)) throw new HttpsError('invalid-argument', 'Choose a nation of your region, or anyone.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), reg = regOf(e), now = Date.now(), ref = callRef(db, who.uid);
    const [cs, ms] = await tx.getAll(ref, db.doc('rcMute/' + who.uid));
    if (cs.exists && jvCallOpen(cs.data(), now)) refuse('jv_call_open', 'You already have a call on the board. Close it first.');
    if ((k === 'air' || k === 'lair') && !jvAirport(e.n, c, now)) refuse('jv_air', 'A call for partners by air starts at a finished Airport, and your saved nation has none in that city.');
    let tn = '';
    if (to && NPC.get(to)) { if (NPC.get(to).reg !== reg || await npcFell(tx, db, reg, to)) refuse('jv_target', 'That nation is not in your region.'); tn = NPC.get(to).name; }
    else if (to) { const { recs, regs } = await recsOf(tx, db, [to]); if (!recs[to] || regs[to] !== reg) refuse('jv_target', 'That nation is not in your region.'); tn = nameOf(recs[to]); }
    const own = (Array.isArray(e.n.cities) ? e.n.cities : []).find(q => q && q.c === c), cn = text((own && own.nm) || e.n.capital || '', 40) || 'its capital';
    const C = { a: who.uid, reg, nm: nameOf(e.n), k, c, cn, to, tn: text(tn, 80), dir: to ? '' : dir, x, t: now, ex: now + JV_CALL.days * DAY, ans: [], au: [], st: 'open' };
    tx.set(ref, C);
    if (!rcSilence(ms.exists ? ms.data() : null, now))
      tx.create(db.collection('rchat/' + reg + '/chat').doc(), { a: who.uid, nm: C.nm, x: callText(C), t: now, exp: Timestamp.fromMillis(now + RC_KEEP), sys: 'jvcall' });
    return { ok: true, ex: C.ex };
  });
}
/* "Count me in" (on) or not: free, and binding on no one. A call for one nation takes only that one's answer */
async function jvCallAnswer(db, who, d) {
  const id = isUid(d.id) ? d.id : '';
  if (!id || id === who.uid || typeof d.on !== 'boolean') throw new HttpsError('invalid-argument', 'Choose a call to answer.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), now = Date.now(), ref = callRef(db, id), s = await tx.get(ref), C = s.exists ? s.data() : null;
    if (!C || !jvCallOpen(C, now) || C.reg !== regOf(e)) refuse('jv_call_gone', 'That call is no longer on the board.');
    if (C.to && C.to !== who.uid) refuse('jv_call_to', `That call is for ${C.tn || 'another nation'}.`);
    const ans = (Array.isArray(C.ans) ? C.ans : []).filter(x => x && x.u !== who.uid);
    if (d.on) { if (ans.length >= JV_CALL.answers) refuse('jv_call_full', 'That call has all the answers it can take.'); ans.push({ u: who.uid, nm: nameOf(e.n), t: now }); }
    tx.update(ref, { ans, au: ans.map(x => x.u) });
    return { ok: true, n: ans.length };
  });
}
/* its nation closes a call, which takes it off the board; staff may take anyone's off, which the audit log keeps */
async function jvCallClose(db, who, d) {
  const id = d.id == null || d.id === who.uid ? who.uid : isUid(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose a call to close.');
  if (id !== who.uid && !who.admin && !who.mod) throw new HttpsError('permission-denied', 'Only the nation that posted a call can close it.');
  const ref = callRef(db, id), s = await ref.get();
  if (!s.exists) return { ok: true };
  const b = db.batch();
  b.delete(ref);
  if (id !== who.uid) b.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'jv_call_close', outcome: 'completed', at: FieldValue.serverTimestamp(),
    target: id, name: text(s.get('nm'), 80), reg: text(s.get('reg'), 40), x: text(s.get('x'), JV_CALL.note), reason: text(d.reason, 300) || 'Taken off the venture board' });
  await b.commit();
  return { ok: true };
}

/* may a nation call its own airline this: {ok, nm: the name as it is kept}. Nothing is written: the page keeps the name in
   the nation's record once the answer is yes */
async function airName(db, who, d) {
  const nm = jvLineName(d.nm), why = nm && chatFilterWhy(nm);
  if (!nm) refuse('jv_name', `An airline’s name has ${JV_LINE.nm[0]} to ${JV_LINE.nm[1]} characters.`);
  if (why) refuse('jv_name', why === 'link' ? 'An airline’s name may not hold a link.' : 'Choose another name for the airline.');
  return { ok: true, nm };
}

const OPS = { airName, jvOffer, jvAnswer, jvCancel, jvEnd, jvGrant, jvUp, jvUpAnswer, jvRound, jvCall, jvCallAnswer, jvCallClose };
export const isVentureOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export function venture(db, who, d) { return OPS[d.op](db, who, d); }
