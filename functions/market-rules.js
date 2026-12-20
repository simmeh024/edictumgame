/* Pure rules for one-time nation-to-nation barter. Persistence and delivery are
   deliberately separate: the caller must apply transitions in a transaction. */
/* The five materials, then the rare goods (gold, 6 December 2026; more are to come). A rare good is reserved from and
   paid into the nation's own balance of it rather than its stockpile, and has no storage limit. */
export const MARKET_RESOURCES = Object.freeze(['food', 'timber', 'iron', 'oil', 'goods', 'gold']);
export const MARKET_LIFETIME = 7 * 24 * 60 * 60 * 1000;
/* No upper limit on an amount (19 December 2026; it was 300): an offer is bounded only by what the nation holds,
   and a material delivery by the recipient's stockpile room. Safe integers keep the arithmetic exact. */
const amountOk = n => Number.isSafeInteger(n) && n > 0;

export function marketTerms(terms) {
  if (!terms || typeof terms !== 'object' || Array.isArray(terms)) return null;
  const { giveResource, giveAmount, wantResource, wantAmount } = terms;
  if (!MARKET_RESOURCES.includes(giveResource) || !MARKET_RESOURCES.includes(wantResource) || giveResource === wantResource) return null;
  if (![giveAmount, wantAmount].every(amountOk)) return null;
  return { giveResource, giveAmount, wantResource, wantAmount };
}

export function marketOffer({ owner, region, terms, now }) {
  const valid = marketTerms(terms);
  if (!valid || typeof owner !== 'string' || !owner || typeof region !== 'string' || !region || !Number.isFinite(now)) return null;
  return { owner, region, ...valid, createdAt: now, expiresAt: now + MARKET_LIFETIME, status: 'open' };
}

/* Returns a transition or a stable refusal code. The accepted side must have
   reserved its payment and both nations must belong to this region. */
export function marketAccept(offer, { actor, region, now, atWar, reserved } = {}) {
  if (!offer || offer.status !== 'open' || !Number.isFinite(now) || now >= offer.expiresAt) return { error: 'gone' };
  if (typeof actor !== 'string' || !actor || actor === offer.owner || region !== offer.region) return { error: 'participant' };
  if (atWar) return { error: 'war' };
  if (!reserved || typeof reserved.id !== 'string' || !reserved.id || reserved.resource !== offer.wantResource || reserved.amount !== offer.wantAmount) return { error: 'payment' };
  return { status: 'accepted', acceptedBy: actor, acceptedReservation: reserved.id, acceptedAt: now };
}

export function marketWithdraw(offer, { actor, now } = {}) {
  if (!offer || offer.status !== 'open') return { error: 'gone' };
  if (offer.owner !== actor) return { error: 'participant' };
  if (!Number.isFinite(now)) return { error: 'time' };
  return { status: 'withdrawn', closedAt: now };
}

/* Run in the same transactional boundary as acceptance and withdrawal. */
export function marketExpire(offer, now) {
  if (!offer || offer.status !== 'open') return { error: 'gone' };
  if (!Number.isFinite(now) || !Number.isFinite(offer.expiresAt) || now < offer.expiresAt) return { error: 'early' };
  return { status: 'expired', closedAt: now };
}

/* The caller records the resolution alongside the stock change in the same
   durable nation save. A pending reservation must never be discarded just
   because a query failed or an offer has not yet been filed. */
export function marketResolution(offer, reservation, now) {
  if (!reservation || typeof reservation.id !== 'string' || !reservation.id || !['maker', 'taker'].includes(reservation.role) ||
      typeof reservation.actor !== 'string' || !reservation.actor ||
      !MARKET_RESOURCES.includes(reservation.resource) ||
      !amountOk(reservation.amount) || !Number.isFinite(now)) return null;
  if (!offer || !marketTerms(offer)) return { action: 'wait' };
  const maker = reservation.role === 'maker';
  const expectedResource = maker ? offer.giveResource : offer.wantResource;
  const expectedAmount = maker ? offer.giveAmount : offer.wantAmount;
  if (reservation.resource !== expectedResource || reservation.amount !== expectedAmount ||
      (maker && reservation.actor !== offer.owner)) return { action: 'wait' };
  if (offer.status === 'accepted') {
    if (maker || (offer.acceptedBy === reservation.actor && offer.acceptedReservation === reservation.id)) {
      return { action: 'credit', resource: maker ? offer.wantResource : offer.giveResource,
        amount: maker ? offer.wantAmount : offer.giveAmount };
    }
    return { action: 'refund', resource: reservation.resource, amount: reservation.amount };
  }
  /* Expiry must first be recorded by the server in the same transaction used
     for acceptance; a client's clock alone cannot safely release escrow. */
  if (offer.status === 'withdrawn' || offer.status === 'expired') {
    return { action: 'refund', resource: reservation.resource, amount: reservation.amount };
  }
  return { action: 'wait' };
}
