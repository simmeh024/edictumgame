import { HttpsError } from 'firebase-functions/v2/https';
import { eligibility, nationJSON, refuse } from './eligibility.js';
import { marketTerms, marketOffer, marketAccept, marketWithdraw, marketExpire } from './market-rules.js';

/* Each reservation is first saved with its owner's stock deduction. Only the
   referee creates or changes offers; the same document serializes acceptance,
   withdrawal and expiry. Closed documents must remain available for recovery. */
const ID = /^[a-z0-9]{6,24}$/;
const DOC = /^[\w-]{1,128}_[a-z0-9]{6,24}$/;
const idArg = id => { if (typeof id !== 'string' || !ID.test(id)) throw new HttpsError('invalid-argument', 'Choose a market reservation.'); return id; };
const docArg = id => { if (typeof id !== 'string' || !DOC.test(id)) throw new HttpsError('invalid-argument', 'Choose a market offer.'); return id; };
const entries = n => Array.isArray(n?.mkr) ? n.mkr : [];
const region = e => e.n.reg || e.saved.get('reg') || '';
const atWar = (n, id) => (Number(n?.wars?.[id]?.t) || 0) > (Number(n?.peace?.[id]) || 0);
const generation = snap => snap?.createTime?.toMillis?.() || 0;
const name = n => typeof n?.name === 'string' ? n.name.slice(0, 80) : 'A nation';

async function post(db, who, d, check = eligibility) {
  const id = idArg(d.id), ref = db.doc('nationMarket/' + who.uid + '_' + id);
  return db.runTransaction(async tx => {
    const e = await check(tx, who, { linked: false }), now = Date.now(), current = await tx.get(ref), released = await tx.get(db.doc('marketReleases/' + who.uid + '_' + id));
    if (current.exists) {
      if (current.get('ownerGeneration') !== e.generation) refuse('market_owner', 'That offer belongs to an earlier nation.');
      return { ok: true, duplicate: true };
    }
    if (released.exists) refuse('market_released', 'This reservation was released.');
    const p = entries(e.n).find(x => x && x.id === id && x.role === 'maker');
    const terms = marketTerms(p?.terms);
    if (!terms || p.resource !== terms.giveResource || p.amount !== terms.giveAmount) refuse('market_reservation', 'The reserved resources are not in your saved nation.');
    if (!Number.isFinite(p.t) || p.t > now + 60000 || now - p.t > 7 * 86400000) refuse('market_old', 'The reservation is too old to post.');
    const offer = marketOffer({ owner: who.uid, region: region(e), terms, now });
    if (!offer) refuse('market_offer', 'The offer could not be read.');
    tx.create(ref, { ...offer, makerReservation: id, ownerGeneration: e.generation, ownerName: name(e.n), kind: p.kind === 'sell' ? 'sell' : 'buy' });
    return { ok: true };
  });
}

async function accept(db, who, d, check = eligibility) {
  const id = idArg(d.id), offerId = docArg(d.offer), ref = db.doc('nationMarket/' + offerId);
  return db.runTransaction(async tx => {
    const e = await check(tx, who, { linked: false }), now = Date.now(), s = await tx.get(ref), released = await tx.get(db.doc('marketReleases/' + who.uid + '_' + id));
    if (!s.exists) refuse('market_gone', 'That offer is no longer available.');
    const offer = s.data();
    if (offer.status === 'accepted' && offer.acceptedBy === who.uid && offer.acceptedReservation === id && offer.acceptedGeneration === e.generation) return { ok: true, duplicate: true };
    if (released.exists) refuse('market_released', 'This reservation was released.');
    const p = entries(e.n).find(x => x && x.id === id && x.role === 'taker' && x.offer === offerId);
    const ownerSnap = await tx.get(db.doc('nations/' + offer.owner));
    const owner = nationJSON(ownerSnap), maker = entries(owner).find(x => x && x.id === offer.makerReservation && x.role === 'maker');
    if (!ownerSnap.exists || generation(ownerSnap) !== offer.ownerGeneration || (owner.reg || ownerSnap.get('reg')) !== offer.region || !maker || maker.resource !== offer.giveResource || maker.amount !== offer.giveAmount) refuse('market_owner', 'That nation or its reservation is no longer available.');
    const out = marketAccept(offer, { actor: who.uid, region: region(e), now, atWar: atWar(e.n, offer.owner) || atWar(owner, who.uid), reserved: p });
    if (out.error) refuse('market_' + out.error, 'That exchange can no longer be accepted.');
    tx.update(ref, { ...out, acceptedGeneration: e.generation, acceptedName: name(e.n) });
    return { ok: true };
  });
}

async function close(db, who, d, expiry, check = eligibility) {
  const offerId = docArg(d.offer), ref = db.doc('nationMarket/' + offerId);
  return db.runTransaction(async tx => {
    const e = await check(tx, who, { linked: false, hidden: true }), s = await tx.get(ref), now = Date.now();
    if (!s.exists) refuse('market_gone', 'That offer is no longer available.');
    const offer = s.data();
    if (region(e) !== offer.region && !(offer.owner === who.uid && offer.ownerGeneration === e.generation)) refuse('market_region', 'That offer is in another region.');
    if (!expiry && offer.status === 'withdrawn' && offer.owner === who.uid && offer.ownerGeneration === e.generation) return { ok: true, duplicate: true };
    if (expiry && offer.status === 'expired') return { ok: true, duplicate: true };
    if (!expiry && offer.ownerGeneration !== e.generation) refuse('market_owner', 'That offer belongs to an earlier nation.');
    const out = expiry ? marketExpire(offer, now) : marketWithdraw(offer, { actor: who.uid, now });
    if (out.error) refuse('market_' + out.error, 'That offer cannot be closed.');
    tx.update(ref, out); return { ok: true };
  });
}

/* Releasing an unfiled reservation races safely with posting/acceptance because
   each operation reads this same server-only release document in its transaction. */
async function release(db, who, d, check = eligibility) {
  const id = idArg(d.id), releaseRef = db.doc('marketReleases/' + who.uid + '_' + id);
  return db.runTransaction(async tx => {
    const e = await check(tx, who, { linked: false, hidden: true }), p = entries(e.n).find(x => x?.id === id);
    if (!p || !['maker', 'taker'].includes(p.role)) refuse('market_reservation', 'That reservation is not in your saved nation.');
    const offerId = p.role === 'maker' ? who.uid + '_' + id : docArg(p.offer);
    const [r, s] = await Promise.all([tx.get(releaseRef), tx.get(db.doc('nationMarket/' + offerId))]);
    if (r.exists) {
      if (r.get('generation') !== e.generation) refuse('market_owner', 'That reservation belongs to an earlier nation.');
      return { ok: true, duplicate: true };
    }
    const o = s.exists ? s.data() : null;
    if (p.role === 'maker' && o) refuse('market_filed', 'The offer is already on the market. Withdraw it instead.');
    if (p.role === 'taker' && o?.status === 'accepted' && o.acceptedBy === who.uid && o.acceptedReservation === id && o.acceptedGeneration === e.generation)
      refuse('market_filed', 'This reservation completed the exchange.');
    tx.create(releaseRef, { owner: who.uid, generation: e.generation, id, t: Date.now() });
    return { ok: true };
  });
}

const OPS = { marketPost: post, marketAccept: accept, marketWithdraw: (db, who, d, check) => close(db, who, d, false, check), marketExpire: (db, who, d, check) => close(db, who, d, true, check), marketRelease: release };
export const isMarketOp = op => Object.hasOwn(OPS, op);
export const market = (db, who, d, check = eligibility) => OPS[d.op](db, who, d, check);
