import { HttpsError } from 'firebase-functions/v2/https';
import { eligibility, refuse, nationJSON, regionClosed } from './eligibility.js';
import { chatFilterWhy } from './chat-filter.js';
import { jvLineName } from './venture-rules.js';
import { rcSilence } from './regionchat.js';
import { GW, GW_KINDS, GW_ID, GW_DOC, WORLD_AT, gwPorts, gwAccess, gwMax, gwSide, gwFair, gwCargo, gwCrisis, gwState, gwRoll, gwCount, gwShut, gwRegs, gwLive, gwWaiting, gwHolds, cityName } from './gateway-rules.js';
import DATA from './civic-data.json' with { type: 'json' };

/* The links between nations of two regions (30 December 2026, docs/world-gateway.md), written only here (civic ops gw*;
   functions/gateway-rules.js says how a link and the state of the world are kept). The nation that asks pays in its own save,
   which lists the link (gwq: {id, k, to, rg, …}); gwOffer reads that saved record and files it, the other side answers, and
   the game works out what the link gives. An offer declined or run out, and a link that is over, stays until the other side's
   game has seen it, which gives back or tells what there is to tell, and then calls gwEnd.
   The Forbidden Reach is in no list of regions here, and has a database of its own: nothing links to it. */
const DAY = 86400000, REGIONS = new Map(DATA.regions.map(r => [r.id, r]));
const isUid = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-'), num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0, arr = v => Array.isArray(v) ? v : [];
const regOf = e => e.n.reg || e.saved.get('reg') || '', nameOf = n => (n && typeof n.name === 'string' && n.name.slice(0, 80)) || 'A nation';
const linkRef = (db, id) => db.doc('regionLinks/' + id), stateRef = db => db.doc('gatewayState/world'), fundRef = (db, reg) => db.doc('gatewayState/r-' + reg);
const bad = m => { throw new HttpsError('invalid-argument', m); }, regName = r => (REGIONS.get(r) || { name: 'That region' }).name;
const KIND = { twin: 'a twin city', fly: 'a flight', deal: 'a trade by air', cons: 'a consulate', fleet: 'a world airline', aid: 'an aid flight' };

/* what the game shows of a nation in another region: small numbers of its airline (the game's airlineClean reads them again) */
function airlineOf(n) {
  const v = n && n.aln, i = (x, m) => Number.isInteger(x) && x >= 0 && x < m; if (!v || typeof v !== 'object' || !i(v.c, 64) || !i(v.b, 64) || !i(v.p, 16)) return null;
  const nm = typeof v.n === 'string' ? jvLineName(v.n) : '', lg = v.lg && typeof v.lg === 'object' && typeof v.lg.m === 'string' && /^(c-)?[a-z0-9]{2,16}$/.test(v.lg.m) ? Object.fromEntries(Object.entries(v.lg).filter(([k, x]) => k === 'm' || /^[a-z]$/.test(k) && i(x, 64)).slice(0, 12)) : null;
  return { n: nm && !chatFilterWhy(nm) ? nm : '', c: v.c, b: v.b, p: v.p, ...(lg ? { lg } : {}) };
}
const tourOf = n => Math.min(100, Math.max(0, Math.round(num(n && n.s && n.s.tour))));
/* what one side tells the other, as its record stands */
const flagOf = n => { const f = n && n.flag; if (!f || typeof f !== 'object' || Array.isArray(f)) return null; const s = JSON.stringify(f); return s.length <= 3000 ? JSON.parse(s) : null; };
const side = (rec, now) => ({ al: airlineOf(rec), tr: tourOf(rec), g: gwPorts(rec, now).length ? 1 : 0, fl: flagOf(rec) });
const put = (V, id, s, now) => { V.fl = { ...(V.fl || {}), [id]: s.fl }; V.al = { ...(V.al || {}), [id]: s.al }; V.tr = { ...(V.tr || {}), [id]: s.tr }; V.g = { ...(V.g || {}), [id]: s.g }; V.sy = { ...(V.sy || {}), [id]: now }; };

/* the caller, its region (one of the world's) and its saved record */
async function caller(tx, who, E) {
  const e = await E(tx, who, { linked: false }), reg = regOf(e);
  if (!REGIONS.has(reg) || !WORLD_AT[reg]) refuse('gw_region', 'Nothing flies from this region to the others.');
  return { e, reg, n: e.n };
}
const mine = async (tx, db, id) => (await tx.get(db.collection('regionLinks').where('p', 'array-contains', id))).docs.map(s => ({ id: s.id, V: s.data() }));
/* a nation of another region, as saved, and whether its region is open */
async function other(tx, db, id, rg, reg) {
  if (!isUid(id)) bad('Choose a nation of another region.');
  const [s, c] = await tx.getAll(db.doc('nations/' + id), db.doc('regionStatus/' + (REGIONS.has(rg) ? rg : 'none'))), n = s.exists ? nationJSON(s) : null, r = n ? n.reg || s.get('reg') || '' : '';
  if (!n || r !== rg || !REGIONS.has(rg) || !WORLD_AT[rg]) refuse('gw_gone', 'That nation is no longer in that region.');
  if (rg === reg) refuse('gw_same', 'That nation is in your own region.');
  if (regionClosed(c, rg)) refuse('gw_shut', `${regName(rg)} is not open.`);
  return n;
}

/* files what the caller's saved record holds (gwq), or answers what became of it when it is filed already */
async function gwOffer(db, who, d, E) {
  const id = typeof d.id === 'string' && GW_ID.test(d.id) ? d.id : ''; if (!id) bad('Choose a link.');
  return db.runTransaction(async tx => {
    const { reg, n } = await caller(tx, who, E), now = Date.now(), lid = who.uid + '_' + id, ref = linkRef(db, lid), [have, st] = await tx.getAll(ref, stateRef(db));
    if (have.exists) return { ok: true, st: have.get('st'), lid };
    const P0 = arr(n.gwq).find(x => x && x.id === id); if (!P0) refuse('gw_unpaid', 'Your saved nation does not hold this link yet.');
    const k = GW_KINDS.includes(P0.k) ? P0.k : ''; if (!k) bad('Choose a link.');
    const S = gwRoll(gwState(st.data()), now), L = await mine(tx, db, who.uid), hostId = isUid(P0.v) ? P0.v : '';
    const hs = hostId ? await tx.get(db.doc('nations/' + hostId)) : null, host = hs && hs.exists ? nationJSON(hs) : null, hostOk = host && (host.reg || hs.get('reg')) === reg ? host : null;
    const acc = gwAccess(n, now, num(S.op[reg]) > 0, hostOk); if (!acc) refuse('gw_none', 'You need a World Gateway, or a tier II Airport and a Gateway in your region that you may fly through.');
    const V = { k, a: who.uid, an: nameOf(n), ra: reg, t: now, x: now + GW.offer, st: 'offered', ...(acc.w === 'lay' ? { v: hostId, vn: nameOf(host) } : {}) };
    if (k !== 'aid' && L.filter(o => gwHolds(o.V, who.uid, k, now)).length >= gwMax(k, acc)) refuse('gw_max', `You already have as many links of this kind as your nation may. End one first.`);
    if (k === 'fleet') {
      const nm = jvLineName(P0.nm), why = nm && chatFilterWhy(nm), ids = [...new Set(arr(P0.m).filter(x => isUid(x) && x !== who.uid))];
      if (!nm || why) refuse('gw_name', 'Choose another name for the airline.'); if (ids.length < GW.fleet.min - 1 || ids.length > GW.fleet.max - 1) refuse('gw_fleet', `A world airline has ${GW.fleet.min} to ${GW.fleet.max} members.`);
      const m = { [who.uid]: { nm: V.an, rg: reg, ok: 1, c: acc.A.c } }, regs = new Set([reg]);
      for (const x of ids) { const rg = String((P0.rgs && P0.rgs[x]) || ''), r = rg === reg ? null : await other(tx, db, x, rg, reg), P = r ? gwPorts(r, now)[0] : null; if (!r) refuse('gw_same', 'Every member but you is of another region.'); if (!P) refuse('gw_port', `${nameOf(r)} has no finished Airport.`);
        if (gwShut(S, reg, rg, now)) refuse('gw_lane', `The Council has closed the lane to ${regName(rg)} for now.`); m[x] = { nm: nameOf(r), rg, ok: 0, c: P.c }; regs.add(rg); }
      Object.assign(V, { nm, m, p: [who.uid, ...ids], r: [...regs] }); put(V, who.uid, side(n, now), now);
    } else {
      const to = P0.to, rg = typeof P0.rg === 'string' ? P0.rg : '', r = await other(tx, db, to, rg, reg), P = gwPorts(r, now)[0], L2 = await mine(tx, db, to);
      if (gwShut(S, reg, rg, now) && k !== 'aid') refuse('gw_lane', `The Council has closed the lane to ${regName(rg)} for now.`);
      Object.assign(V, { b: to, bn: nameOf(r), rb: rg, p: [who.uid, to], r: [reg, rg] }); put(V, who.uid, side(n, now), now); put(V, to, side(r, now), now);
      if (k === 'fly' || k === 'deal' || k === 'aid') { V.ca = acc.A.c; V.cn = acc.A.nm; if (P) { V.cb = P.c; V.dn = P.nm; } }
      if ((k === 'fly' || k === 'deal') && !P) refuse('gw_port', `${V.bn} has no finished Airport.`);
      if (k !== 'aid' && L.some(o => o.V.k === k && (o.V.a === to || o.V.b === to) && (gwLive(o.V) || gwWaiting(o.V, now)))) refuse('gw_twice', `You and ${V.bn} have ${KIND[k]} already, or an offer of one.`);
      if (k === 'twin') {
        const A = arr(n.cities).find(c => c && c.c === P0.ca), B = arr(r.cities).find(c => c && c.c === P0.cb); if (!A || !B) refuse('gw_city', 'One of those cities is gone.');
        if (L2.some(o => gwHolds(o.V, to, 'twin', now) && gwLive(o.V))) refuse('gw_max_them', `${V.bn} has a twin city already.`);
        Object.assign(V, { ca: A.c, cb: B.c, cn: cityName(n, A), dn: cityName(r, B) });
      }
      if (k === 'deal') { const ag = gwSide(P0.ag), bg = gwSide(P0.bg); if (!ag || !bg || ag[0] === bg[0]) refuse('gw_deal', `Offer ${GW.units[0]} to ${GW.units[1]} a day of one resource for another.`); if (!gwFair(ag, bg)) refuse('gw_fair', 'The two sides must be worth about the same.'); V.ag = ag; V.bg = bg; V.ln = acc.w === 'own' ? acc.A.ln : ''; }
      if (k === 'fly') V.ln = acc.w === 'own' ? acc.A.ln : '';
      if (k === 'aid') {
        const g = gwCargo(P0.g), H = S.help[to]; if (!g) refuse('gw_cargo', `An aid flight carries up to ${GW.aid.units} units.`); if (!H) refuse('gw_nohelp', `${V.bn} does not ask for help any more.`); if (num(H.n) >= GW.aid.per) refuse('gw_helped', `${V.bn} has had all the help it may get this time.`);
        const pr = db.doc('gatewayPace/' + who.uid), ps = await tx.get(pr); if (now - num(ps.get('aid')) < GW.aid.each) refuse('gw_wait', 'You sent an aid flight less than a week ago.');
        S.help[to] = { ...H, n: num(H.n) + 1 }; Object.assign(V, { cg: g, st: 'active', at: now }); tx.set(pr, { aid: now }, { merge: true }); tx.set(stateRef(db), S);
      }
    }
    tx.create(ref, V); return { ok: true, st: V.st, lid };
  });
}
async function load(tx, db, d) { const lid = typeof d.lid === 'string' && GW_DOC.test(d.lid) ? d.lid : ''; if (!lid) bad('Choose a link.'); const ref = linkRef(db, lid), [s, st] = await tx.getAll(ref, stateRef(db)); return { lid, ref, V: s.exists ? s.data() : null, S: gwState(st.data()) }; }
/* one that is asked for a world airline says no, or leaves it before it flies: it goes on while enough are left */
function outOf(tx, ref, V, uid, now) {
  const m = { ...V.m }; delete m[uid]; const left = Object.keys(m); if (left.length < GW.fleet.min && !gwLive(V)) { tx.update(ref, { st: 'declined', f: now }); return 'declined'; }
  tx.update(ref, { m, p: left, r: [...new Set(left.map(x => m[x].rg))] }); return V.st;
}
/* the one asked says yes or no */
async function gwAnswer(db, who, d, E) {
  if (typeof d.yes !== 'boolean') bad('Accept or decline.');
  return db.runTransaction(async tx => {
    const { reg, n } = await caller(tx, who, E), now = Date.now(), { ref, V, S } = await load(tx, db, d); gwRoll(S, now);
    const fleet = V && V.k === 'fleet', M = fleet ? V.m[who.uid] : null; if (!V || (fleet ? !M || V.a === who.uid : V.b !== who.uid)) refuse('gw_over', 'That offer is no longer there.');
    if (fleet ? M.ok : V.st === 'active') return { ok: true, st: V.st };
    if (!(gwWaiting(V, now) || fleet && gwLive(V) && now < V.x)) refuse('gw_over', 'That offer is no longer there.');
    if (!d.yes) {
      if (!fleet) { tx.update(ref, { st: 'declined', f: now }); return { ok: true, st: 'declined' }; }
      return { ok: true, st: outOf(tx, ref, V, who.uid, now) };
    }
    if (reg !== (fleet ? M.rg : V.rb)) refuse('gw_over', 'That offer was made to your nation in another region.');
    if (gwShut(S, reg, V.ra, now)) refuse('gw_lane', `The Council has closed the lane to ${regName(V.ra)} for now.`);
    if (V.k !== 'cons' && V.k !== 'twin' && !gwPorts(n, now).length) refuse('gw_port', 'You need a finished Airport for it to land.');
    if (V.k === 'twin' || fleet) { const L = await mine(tx, db, who.uid); if (L.some(o => gwLive(o.V) && gwHolds(o.V, who.uid, V.k, now))) refuse('gw_max', V.k === 'twin' ? 'You have a twin city already. End that first.' : 'You are in a world airline already. Leave that first.'); }
    if (V.k === 'deal') { const L = await mine(tx, db, who.uid); if (L.filter(o => o.V.k === 'deal' && gwLive(o.V)).length >= GW.trade) refuse('gw_max', `You have ${GW.trade} trades with other regions already. End one first.`); }
    put(V, who.uid, side(n, now), now);
    if (fleet) {
      const was = gwLive(V), regs = gwRegs(V); V.m[who.uid] = { ...M, ok: 1, nm: nameOf(n), c: (gwPorts(n, now)[0] || {}).c }; const on = Object.values(V.m).filter(m => m.ok).length;
      if (was) gwCount(S, regs, -1); if (on >= GW.fleet.min) { V.st = 'active'; if (!was) V.at = now; gwCount(S, gwRegs(V), 1); }
    } else { V.st = 'active'; V.at = now; gwCount(S, gwRegs(V), 1); }
    tx.set(ref, V); tx.set(stateRef(db), S); return { ok: true, st: V.st };
  });
}
/* takes back an offer (off: only if nobody has accepted it yet), ends a link, leaves a world airline, or clears away one that is over once this side has seen it */
async function gwEnd(db, who, d, E) {
  return db.runTransaction(async tx => {
    await E(tx, who, { linked: false, allowClosedRegion: true }); const now = Date.now(), { ref, V, S } = await load(tx, db, d); if (!V) return { ok: true, gone: true }; gwRoll(S, now);
    if (!(V.p || []).includes(who.uid)) refuse('gw_over', 'That link is not yours.');
    if (d.off && V.st === 'active' && (V.k !== 'fleet' || V.m[who.uid].ok)) refuse('gw_on', 'It was accepted in the meantime.');
    if (V.st === 'over') { if (V.ob !== who.uid || now - num(V.ot) > 14 * DAY) tx.delete(ref); return { ok: true }; }
    if (V.st !== 'active') { if (V.a === who.uid) tx.delete(ref); else if (V.k === 'fleet' && V.st === 'offered') outOf(tx, ref, V, who.uid, now); else tx.update(ref, { st: 'declined', f: now }); return { ok: true }; }
    if (V.k === 'fleet') {
      gwCount(S, gwRegs(V), -1); delete V.m[who.uid]; V.p = Object.keys(V.m); V.r = [...new Set(V.p.map(x => V.m[x].rg))]; const on = V.p.filter(x => V.m[x].ok);
      if (on.length < GW.fleet.min) { if (V.p.length) tx.set(ref, { ...V, st: 'over', ob: who.uid, ot: now }); else tx.delete(ref); } else { if (V.a === who.uid) V.a = on[0]; gwCount(S, gwRegs(V), 1); tx.set(ref, V); }
    } else { if (V.k !== 'aid') gwCount(S, gwRegs(V), -1); tx.update(ref, { st: 'over', ob: who.uid, ot: now }); }
    tx.set(stateRef(db), S); return { ok: true };
  });
}
/* tells the other side how this one stands: its Airport, its Tourism, its airline and what of a deal it can deliver. A link
   to a region this nation has left since is over */
async function gwSync(db, who, d, E) {
  const L0 = arr(d.L).filter(x => x && typeof x.id === 'string' && GW_DOC.test(x.id)).slice(0, 20); if (!L0.length) return { ok: true, n: 0 };
  return db.runTransaction(async tx => {
    const { reg, n } = await caller(tx, who, E), now = Date.now(), snaps = await tx.getAll(stateRef(db), ...L0.map(x => linkRef(db, x.id))), S = gwRoll(gwState(snaps[0].data()), now), was = JSON.stringify(gwState(snaps[0].data())), me = side(n, now); let c = 0;
    snaps.slice(1).forEach((s, i) => {
      const V = s.exists ? s.data() : null; if (!V || V.st !== 'active' || !(V.p || []).includes(who.uid)) return;
      const rg = V.k === 'fleet' ? V.m[who.uid].rg : V.a === who.uid ? V.ra : V.rb;
      if (rg !== reg) { if (V.k !== 'aid') gwCount(S, gwRegs(V), -1); tx.update(s.ref, { st: 'over', ob: who.uid, ot: now }); return; }
      put(V, who.uid, me, now); const up = { al: V.al, tr: V.tr, g: V.g, sy: V.sy, fl: V.fl }; if (V.k === 'fleet') { V.m[who.uid] = { ...V.m[who.uid], nm: nameOf(n) }; up.m = V.m; } else up[V.a === who.uid ? 'an' : 'bn'] = nameOf(n);
      const h = L0[i].sh; if (V.k === 'deal' && typeof h === 'number' && h >= 0 && h <= 1) up.sh = { ...(V.sh || {}), [who.uid]: Math.round(h * 100) / 100 };
      if (V.k === 'twin') { const C = arr(n.cities).find(q => q && q.c === (V.a === who.uid ? V.ca : V.cb)); if (!C) { gwCount(S, gwRegs(V), -1); tx.update(s.ref, { st: 'over', ob: who.uid, ot: now }); return; } up[V.a === who.uid ? 'cn' : 'dn'] = cityName(n, C); }
      tx.update(s.ref, up); c++;
    });
    if (JSON.stringify(S) !== was) tx.set(stateRef(db), S); return { ok: true, n: c };
  });
}
/* a line in the guest book of the nation at the other end; an empty one takes it out */
async function gwSign(db, who, d, E) {
  const x = typeof d.x === 'string' ? d.x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, GW.book) : '', why = x && chatFilterWhy(x);
  if (why) refuse('gw_words', why === 'link' ? 'The guest book takes no links.' : 'Choose other words for the guest book.');
  return db.runTransaction(async tx => {
    await caller(tx, who, E); const mute = await tx.get(db.doc('rcMute/' + who.uid)), { ref, V } = await load(tx, db, d);
    if (rcSilence(mute.exists ? mute.data() : null, Date.now())) refuse('gw_mute', 'You are silenced in the region chat, so you cannot write in guest books either.');
    if (!V || V.st !== 'active' || !(V.p || []).includes(who.uid)) refuse('gw_over', 'That link is over.');
    const gb = { ...(V.gb || {}) }; if (x) gb[who.uid] = { x, t: Date.now() }; else delete gb[who.uid]; tx.update(ref, { gb }); return { ok: true };
  });
}
/* materials for the region's own Gateway, which its Assembly voted for (regionIdentity gw): as much as is still wanted of
   what the saved record sets aside; the rest goes back */
async function gwFund(db, who, d, E) {
  const id = typeof d.id === 'string' && GW_ID.test(d.id) ? d.id : ''; if (!id) bad('Choose what to give.');
  return db.runTransaction(async tx => {
    const { reg, n } = await caller(tx, who, E), now = Date.now(), [fs, is, st] = await tx.getAll(fundRef(db, reg), db.doc('regionIdentity/' + reg), stateRef(db)), G = is.exists ? is.get('gw') : null; if (!G) refuse('gw_novote', 'The Assembly has not voted for a Regional Gateway.');
    const P0 = arr(n.gwq).find(x => x && x.id === id && x.k === 'fund'), F = fs.exists ? fs.data() : { got: {}, by: {}, ids: [], t: now }, again = (F.ids || []).find(x => x.id === id); if (again) return { ok: true, took: again.g, open: num(F.open) };
    if (!P0) refuse('gw_unpaid', 'Your saved nation does not hold this gift yet.'); const g = gwCargo(P0.g, 20000); if (!g) bad('Choose what to give.');
    const took = {}; let sum = 0; if (!F.open) for (const r in g) { const w = Math.max(0, num(GW.fund[r]) - num(F.got[r])), v = Math.min(w, g[r]); if (v > 0) { took[r] = v; F.got[r] = num(F.got[r]) + v; sum += v; } }
    if (sum) { const b = F.by[who.uid] || { n: 0 }; F.by = { ...F.by, [who.uid]: { nm: nameOf(n), n: num(b.n) + sum } }; }
    F.ids = [{ id, g: took }].concat(F.ids || []).slice(0, 200); F.reg = reg;
    if (!F.open && Object.keys(GW.fund).every(r => num(F.got[r]) >= GW.fund[r])) { F.open = now; const S = gwRoll(gwState(st.data()), now); S.op[reg] = now; tx.set(stateRef(db), S); }
    tx.set(fundRef(db, reg), F); return { ok: true, took, open: num(F.open) };
  });
}
/* a nation in a crisis asks the other regions for help, or takes that back */
async function gwCall(db, who, d, E) {
  if (typeof d.on !== 'boolean') bad('Ask for help, or not.');
  return db.runTransaction(async tx => {
    const { reg, n } = await caller(tx, who, E), now = Date.now(), st = await tx.get(stateRef(db)), S = gwRoll(gwState(st.data()), now);
    if (!d.on) delete S.help[who.uid]; else { if (S.help[who.uid]) return { ok: true }; if (!gwCrisis(n, now)) refuse('gw_nocrisis', 'You can ask for help during a crisis, and for three days after one.'); if (Object.keys(S.help).length >= 60) refuse('gw_busy', 'Too many nations ask for help just now. Try again later.');
      const pr = db.doc('gatewayPace/' + who.uid), ps = await tx.get(pr); if (now - num(ps.get('call')) < GW.aid.each) refuse('gw_wait', 'You asked for help less than a week ago.'); tx.set(pr, { call: now }, { merge: true }); S.help[who.uid] = { nm: nameOf(n), rg: reg, t: now, n: 0 }; }
    tx.set(stateRef(db), S); return { ok: true };
  });
}
/* an aid flight unloaded: its cargo is in the saved record (gwt), so the flight goes */
async function gwTook(db, who, d, E) {
  return db.runTransaction(async tx => { const { n } = await caller(tx, who, E), { ref, lid, V } = await load(tx, db, d); if (!V) return { ok: true }; if (V.k !== 'aid' || V.b !== who.uid) refuse('gw_over', 'That flight is not yours.');
    if (!arr(n.gwt).includes(lid)) refuse('gw_unpaid', 'Your saved nation does not hold its cargo yet.'); tx.delete(ref); return { ok: true }; });
}
/* the Council closes the lane between two regions, or opens it (functions/council.js, in its transaction, S already read) */
export function gwLane(tx, db, snap, ra, rb, close, now) { const S = gwRoll(gwState(snap.data()), now), k = ra < rb ? ra + '|' + rb : rb + '|' + ra; if (close) S.cl[k] = now + GW.lane; else delete S.cl[k]; tx.set(stateRef(db), S); }
export const gwStateRef = stateRef, gwRegion = r => REGIONS.has(r) && !!WORLD_AT[r];

/* a nation that is deleted is in no link: called outside any other transaction */
export async function gwDrop(db, uid) {
  try {
    const qs = await db.collection('regionLinks').where('p', 'array-contains', uid).get();
    await db.runTransaction(async tx => {
      const snaps = await tx.getAll(stateRef(db), ...qs.docs.map(s => s.ref)), S = gwRoll(gwState(snaps[0].data()), Date.now()), now = Date.now();
      for (const s of snaps.slice(1)) { if (!s.exists) continue; const V = s.data(), live = V.st === 'active' && V.k !== 'aid'; if (live) gwCount(S, gwRegs(V), -1);
        if (V.k === 'fleet') { delete V.m[uid]; V.p = Object.keys(V.m); V.r = [...new Set(V.p.map(x => V.m[x].rg))]; const on = V.p.filter(x => V.m[x].ok); if (on.length >= GW.fleet.min) { if (V.a === uid) V.a = on[0]; gwCount(S, gwRegs(V), 1); tx.set(s.ref, V); continue; } }
        tx.delete(s.ref); }
      delete S.help[uid]; tx.set(stateRef(db), S); tx.delete(db.doc('gatewayPace/' + uid));
    });
  } catch (e) { console.warn('gwDrop', uid, e && e.message); }
}

const OPS = { gwOffer, gwAnswer, gwEnd, gwSync, gwSign, gwFund, gwCall, gwTook };
export const isGatewayOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
/* deps: the check of who asks, which the tests replace */
export function gateway(db, who, d, deps = {}) { return OPS[d.op](db, who, d, deps.eligibility || eligibility); }
