/* The shop's rules, apart from Firestore and Paddle (functions/shop.js uses them; test/shop.test.mjs tests them).

   Everything a player owns is worked out again from the payment records each time one arrives: the transactions
   Paddle reported completed, the adjustments (refunds, chargebacks) made to them, and the subscriptions. So the
   order in which Paddle's notifications arrive, or how often the same one arrives, never changes the outcome.

   The Founder's Package rule (also in docs/shop.md and on the Shop page): it is delivered for a payment on a
   checkout that this server opened before FOUNDER_CUTOFF (2 February 2027 00:00 UTC: the sale runs to the end of
   1 February) and that completed no later than FOUNDER_GRACE after it. No checkout opens from the cutoff on. A
   payment that completes later still is refunded in full automatically; if Paddle turns that refund down, the
   package is delivered after all, so nobody is ever charged without receiving it. */
import crypto from 'node:crypto';
import CAT from './shop-catalogue.json' with { type: 'json' };
import { ppSeasonStart, ppSeasonEnd, PP_CLUB_RUNGS } from './parpari-core.js';

export const CATALOGUE = CAT;
export const PRODUCTS = Object.keys(CAT.products);
export const ONCE = PRODUCTS.filter(p => CAT.products[p].kind === 'once');
/* the Chancery Club, monthly or yearly; a month of it given as a gift; what can be given; what must be on sale for
   the shop to open (an optional product is offered only once its price is set) */
export const CLUB = PRODUCTS.filter(p => CAT.products[p].club);
export const GIFT_MONTH = PRODUCTS.filter(p => CAT.products[p].kind === 'giftmonth');
export const GIFTABLE = PRODUCTS.filter(p => CAT.products[p].giftable);
export const REQUIRED = PRODUCTS.filter(p => !CAT.products[p].optional);
export const FOUNDER_CUTOFF = Date.parse(CAT.products.founder.until);
export const FOUNDER_GRACE = CAT.products.founder.graceMinutes * 60000;
/* One Month at the Chancery: the Founder's Package's days of Club membership (founder.clubDays), given once per founder
   (shopPrize/<uid>.fd, functions/shop.js) and counted only while the package is owned */
export const FOUNDER_DAYS = CAT.products.founder.clubDays || 30;
/* from when a founder who subscribes while the thirty days run banks only the days left (entitlement, Club idea 1) */
export const FD_LEFT_FROM = Date.parse('2026-12-21T00:00:00Z');
/* the subscription statuses that go on billing by themselves */
export const RENEWING = ['active', 'trialing', 'past_due'];
export const VIP_COLLECTION = CAT.products.vip.collection;
/* The Club's collection grows: the pieces it opened with, and two more at the start of each month (the catalogue's
   drops, from 00:00 UTC on their day). A piece can be chosen once its month has begun, and one chosen is kept for good. */
export const CLUB_DROPS = (CAT.products.vip.drops || []).map(d => ({ from: Date.parse(d.from), ids: d.ids })).filter(d => Number.isFinite(d.from)).sort((a, b) => a.from - b.from);
export const CLUB_IDS = [...new Set([...VIP_COLLECTION, ...CLUB_DROPS.flatMap(d => d.ids)])];
export const clubReleased = now => [...VIP_COLLECTION, ...CLUB_DROPS.filter(d => d.from <= now).flatMap(d => d.ids)];
/* a paid month's choice stays open this long after the month ends: a month with nothing left to choose waits for the
   next pieces, and a member who missed a month can still choose for it */
export const PICK_GRACE = (CAT.products.vip.pickGraceDays || 35) * 86400000;
/* A pack every paid month (the owner, 1 January 2027): each month that was paid for (a monthly payment, a calendar month of
   a longer one, a month bought as a gift) brings its member one permanent pack of their choice, chosen like the monthly
   piece (packPeriod) and kept for good. Months that ended before packFrom bring none, and neither do free days of the Club:
   the Founder's thirty, days won in the game, a membership an admin gave. */
export const CLUB_PACK_FROM = Date.parse(CAT.products.vip.packFrom) || Infinity;
/* The Chancery seals a player may show beside the nation's name, by months of membership: the plain seal (0) while a
   member, and the others once that many months have begun, kept for good. Nothing is shown unless the player chooses. */
export const SEALS = CAT.products.vip.seals || {};
/* The Club's plans by how many months one payment covers: monthly, every three months (Club idea 13 of 20 December 2026,
   vipq) and yearly. A payment for more than a month is cut into calendar months for the picks and seals, as a year is. */
export const PLAN_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };
const PLAN_NAME = { 1: 'month', 3: 'quarter', 12: 'year' };
export const planOf = product => { const k = PLAN_MONTHS[CAT.products[product]?.kind] || 1; return { len: k, plan: PLAN_NAME[k] || 'month' }; };
/* Chancery Cases (Club idea 7 of 20 December 2026): each month a story in a few chapters for members, one chapter opening
   each week from the 1st (00:00 UTC), three answers each. The answers change words and looks only. A member who decides
   every chapter of a month keeps that month's epithet (keep) for good, shown to others like a monthly pick (finery c).
   A month's case stays open until PICK_GRACE after the month ends, so a member who joins late can still catch up. The
   text is the game's (game/parts/js/2026-12-20-chancery-cases.js); the server keeps the calendar and the keepsakes. */
export const CASES = (CAT.products.vip.cases || []).filter(c => c && /^\d{4}-\d{2}$/.test(c.m) && Number.isInteger(c.ch) && c.ch > 0 && c.ch <= 8 && typeof c.keep === 'string');
export const CASE_KEEPS = CASES.map(c => c.keep);
const caseStart = m => Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1);
export const caseOpens = (c, ch) => caseStart(c.m) + ch * 7 * 864e5;
export const caseCloses = c => Date.UTC(Number(c.m.slice(0, 4)), Number(c.m.slice(5, 7)), 1) + (CAT.products.vip.pickGraceDays || 35) * 864e5;
/* a month's answers, as far as they go in order (each 0–2), and whether every chapter is decided */
export const caseAnswers = (c, a) => { const out = []; for (const o of Array.isArray(a) ? a.slice(0, c.ch) : []) { if (![0, 1, 2].includes(o)) break; out.push(o); } return out; };
export const caseDone = (c, a) => caseAnswers(c, a).length === c.ch;
/* the Club perks counted when members use them (Club idea 17, functions/shop.js perk; the admin portal's Shop statistics):
   the monthly pick, the month's pack, the seal, presets, the Bureau's own dashboard, the Chronicle, a Club poster look, Club letter paper,
   an anthem draft past the free ones, the Chancery board, boxed advertisements, a desk holding more than five edicts, a
   construction queue holding more than five works (until 24 December 2026, when it became five for everyone), a Chancery Case, and (anyone) the Club's preview on the Shop page */
export const PERKS = ['pick', 'pack', 'seal', 'preset', 'bureau', 'chronicle', 'poster', 'paper', 'anthem', 'board', 'adbox', 'desk', 'queue', 'case', 'preview', 'letters', 'layout'];
/* the epithets a member's decided cases keep */
export const caseKeeps = cases => CASES.filter(c => cases && caseDone(c, cases[c.m])).map(c => c.keep);
/* The packs an admin may give a player for free (the admin portal's player page; functions/admin.js, pack): every one-off
   pack but the Founder's Package, whose founder number and place on the Founders' Wall come only with a payment */
export const GRANTABLE = ONCE.filter(p => p !== 'founder');
/* A sale (the catalogue's sale): pct off from its from until its until (not included), on every product of its kinds, or,
   where it names products, on those alone (the owner, 2026-12-03: half price on the Spartan Pack for its first week, the
   other packs at their usual price). The server takes it off each checkout opened in that time as a Paddle discount on
   those lines (Paddle keeps each line's own price, so delivery is unchanged), and the page shows the lower price. The
   Chancery Club's subscriptions and gifted months are not packs, so not in it. */
const SALE_RAW = CAT.sale || null;
export const SALE = SALE_RAW && Number.isFinite(Date.parse(SALE_RAW.from)) && Number.isFinite(Date.parse(SALE_RAW.until)) && SALE_RAW.pct > 0 && SALE_RAW.pct < 100
  ? { pct: SALE_RAW.pct, from: Date.parse(SALE_RAW.from), until: Date.parse(SALE_RAW.until), kinds: [].concat(SALE_RAW.kinds || []), products: [].concat(SALE_RAW.products || []), name: String(SALE_RAW.name || '') } : null;
export const saleOff = (p, now) => SALE && now >= SALE.from && now < SALE.until && CAT.products[p] && SALE.kinds.includes(CAT.products[p].kind)
  && (!SALE.products.length || SALE.products.includes(p)) ? SALE.pct : 0;
/* which sale a checkout was opened under ('' for none): an open checkout is reused only under the same one, so a full-price
   checkout from before the sale is not paid at full price during it, nor a sale one after it */
export const saleKey = (products, now) => products.some(p => saleOff(p, now)) ? SALE.pct + '@' + SALE.until : '';
/* the discount for a checkout of these products at these prices (in the same order), or null: one percentage off the
   lines on sale, nothing off the others */
export function saleDiscount(products, prices, now) {
  const on = products.map((p, i) => saleOff(p, now) && prices[i] ? prices[i] : '').filter(Boolean);
  if (!on.length) return null;
  const what = SALE.products.length === 1 ? (CAT.products[SALE.products[0]] || {}).name || SALE.products[0] : SALE.products.length ? SALE.products.map(p => (CAT.products[p] || {}).name || p).join(', ') : 'every pack';
  return { description: `Edictum sale: ${SALE.pct}% off ${what} until ${new Date(SALE.until - 1000).toISOString().slice(0, 10)}`, type: 'percentage', amount: String(SALE.pct), restrict_to: on };
}
/* The basket discount (the catalogue's bundle; the owner, 2026-12-04): a basket of two packs pays 15% less for them, three
   or more 25% (tiers [[least packs, pct], …]). Its packs are the one-off products but those in except (the Founder's
   Package, whose price is its own), counted and discounted alike. Paddle takes one discount per transaction, so a basket
   with a pack on sale gets whichever of the two takes more off at the catalogue's prices; the Shop shows the same. */
const BUNDLE_RAW = CAT.bundle || null;
export const BUNDLE = BUNDLE_RAW && Array.isArray(BUNDLE_RAW.tiers)
  ? { tiers: BUNDLE_RAW.tiers.filter(t => Array.isArray(t) && Number.isInteger(t[0]) && t[0] >= 2 && t[1] > 0 && t[1] < 100).map(([n, pct]) => [n, pct]).sort((a, b) => a[0] - b[0]),
    except: [].concat(BUNDLE_RAW.except || []) } : null;
/* the packs of a basket that count towards the basket discount, in its order */
export const bundleLines = products => BUNDLE ? products.filter(p => CAT.products[p] && CAT.products[p].kind === 'once' && !CAT.products[p].giftOnly && !BUNDLE.except.includes(p)) : [];
/* the basket discount's percentage for these products (0 for none) */
export function bundleOff(products) {
  const n = bundleLines(products).length;
  let pct = 0;
  for (const [m, v] of BUNDLE ? BUNDLE.tiers : []) if (n >= m) pct = v;
  return pct;
}
/* the one discount for a checkout of these products at these prices (in the same order), and its key: the sale's
   ('50@<until>') or the basket's ('b15'), '' for none. An open checkout is reused only under the same key. */
export function checkoutDiscount(products, prices, now) {
  const sale = saleDiscount(products, prices, now), bp = bundleOff(products), list = p => Number(CAT.products[p]?.amount) || 0;
  const saleSave = sale ? products.reduce((s, p) => s + list(p) * saleOff(p, now), 0) : 0;
  const lines = bundleLines(products), bundleSave = bp ? lines.reduce((s, p) => s + list(p) * bp, 0) : 0;
  if (bp && bundleSave > saleSave) {
    const on = products.map((p, i) => lines.includes(p) && prices[i] ? prices[i] : '').filter(Boolean);
    return { discount: { description: `Edictum basket: ${bp}% off ${lines.length} packs`, type: 'percentage', amount: String(bp), restrict_to: on }, key: 'b' + bp };
  }
  return sale ? { discount: sale, key: saleKey(products, now) } : { discount: null, key: '' };
}
/* The founders' thank-you gift (November 2026): every holder of the Founder's Package may choose one of these packs once,
   free, until `until` (the server's clock). The choice is kept in shopFGift/{uid} and owned while the package is. */
export const FOUNDER_GIFT = (() => {
  const g = CAT.founderGift || {}, until = Date.parse(g.until);
  return { until: Number.isFinite(until) ? until : 0, packs: (Array.isArray(g.packs) ? g.packs : []).filter(p => CAT.products[p] && CAT.products[p].kind === 'once' && p !== 'founder') };
})();
/* The Christmas present (25 December 2026): every nation, guests too, chooses one pack, free, once. The game offers it from
   the player's own 25 December until the end of their 7 January, so the server takes a choice from the moment the 25th
   begins anywhere (UTC+14) until the 7th has ended everywhere (UTC-12). Any one-off pack on sale at that moment, so never
   the Founder's Package or the Chancery Club. The choice is kept in shopXGift/{uid}. */
export const XMAS_GIFT = (() => {
  const g = CAT.xmasGift || {}, t = v => { const x = Date.parse(v); return Number.isFinite(x) ? x : 0; };
  return { from: t(g.from), until: t(g.until) };
})();
export const xmasPacks = now => GRANTABLE.filter(p => {
  const P = CAT.products[p], from = Date.parse(P.from), until = Date.parse(P.until);
  return !P.giftOnly && !P.choose && !(now < from) && !(now >= until);
});
/* the packs a paid month of the Club can bring: the ones on sale for good (never one that leaves the Shop again), which the
   shop has a price for (priced) */
export const clubPacks = (now, priced = () => true) => xmasPacks(now).filter(p => !CAT.products[p].until && priced(p));
/* The Signature Set (the owner, 27 December 2026: a premium starter set; on sale beside the Founder's Package since the 28th): its own
   pieces, the Card Pack (includes) and packs of the buyer's choice (choose), chosen after it is paid for (functions/shop.js,
   step spick; shopSet/{uid} {p: {pack: when}}) and owned while the set is. One who holds the Card Pack another way chooses
   one pack more, so nobody pays for it twice. */
export const SET = PRODUCTS.find(p => CAT.products[p].choose > 0 && CAT.products[p].kind === 'once') || '';
/* how many packs come with it, given what else is owned */
export const setPicks = owns => !SET ? 0 : CAT.products[SET].choose + ((CAT.products[SET].includes || []).some(q => owns[q] || Object.keys(owns).some(k => k !== SET && owns[k] && (CAT.products[k]?.includes || []).includes(q))) ? 1 : 0);
/* what can be chosen: every pack on sale at that moment but the ones inside the set. priced: what the shop has a price for */
export const setPacks = (now, priced = () => true) => !SET ? [] : xmasPacks(now).filter(p => p !== SET && !(CAT.products[SET].includes || []).includes(p) && priced(p));
/* The Par Pari Season Pass (the owner, 27 December 2026): one payment opens one season's Club rewards at its rank-ups, as a
   membership of The Chancery Club would, and nothing else: no match tickets, no Seals, no cards. Each season has its own,
   on sale from daysBefore days before it begins until it ends, so in a season's last days the next one's is on sale beside
   it. One price serves them all: which season a payment is for stands on the checkout this server opened (season). */
export const PASS = PRODUCTS.find(p => CAT.products[p].kind === 'season') || '';
/* the preseason had none; a season without Club rewards has none either */
const passOk = k => Number.isInteger(k) && k >= 1 && k < PP_CLUB_RUNGS.length;
export const passFrom = k => ppSeasonStart(k) - (Number(CAT.products[PASS]?.daysBefore) || 0) * 86400000;
export const passSeasons = now => !PASS ? [] : PP_CLUB_RUNGS.map((_, k) => k).filter(k => passOk(k) && passFrom(k) <= now && now < ppSeasonEnd(k));
/* the next season whose pass is not on sale yet, or 0 */
export const passNext = now => PP_CLUB_RUNGS.map((_, k) => k).find(k => passOk(k) && now < passFrom(k)) || 0;
/* the time a nation's passes open the Club's rewards in (ppClubRise runs): each its whole season */
export const passRuns = pass => Object.keys(pass && typeof pass === 'object' ? pass : {}).map(Number).filter(k => passOk(k) && pass[k] > 0).map(k => ({ s: ppSeasonStart(k), e: ppSeasonEnd(k) }));
/* when an account's rank-ups open the Club's rewards: its months in the Club (cr) and its passes' seasons (pass) */
export const clubRuns = (cr, pass) => [...(Array.isArray(cr) ? cr : []), ...passRuns(pass)];
/* Paddle's own libraries allow 5 seconds between signing and checking; a cold start can take longer than that, and a
   replayed notification changes nothing here (see above), so this allows five minutes */
export const SIG_TOLERANCE = 300;
const RUN_GAP = 36 * 3600000;  // two paid months closer than this make one unbroken membership

const ms = v => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : 0; };

/* Paddle-Signature: ts=<unix seconds>;h1=<hex HMAC-SHA256 of "<ts>:<raw body>"> (more than one h1 while a secret
   is being rotated) */
export function verifySignature(raw, header, secret, now = Date.now()) {
  if (!secret || typeof header !== 'string' || !Buffer.isBuffer(raw)) return false;
  let ts = '';
  const sigs = [];
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k === 'ts') ts = v; else if (k === 'h1') sigs.push(v);
  }
  if (!/^\d{1,12}$/.test(ts) || !sigs.length || Math.abs(now / 1000 - Number(ts)) > SIG_TOLERANCE) return false;
  const want = crypto.createHmac('sha256', secret).update(ts + ':').update(raw).digest();
  return sigs.some(h => /^[0-9a-f]{64}$/i.test(h) && crypto.timingSafeEqual(Buffer.from(h, 'hex'), want));
}
export function signature(raw, secret, ts = Math.floor(Date.now() / 1000)) {
  return 'ts=' + ts + ';h1=' + crypto.createHmac('sha256', secret).update(ts + ':').update(raw).digest('hex');
}

/* A basket: several one-off products for the player's own nation, paid together in one checkout (functions/shop.js,
   basket). Paddle keeps each as its own line with its own id (details.line_items[].id, txnitm_…), and a refund can give
   back one line in full without the others, so what a basket delivers is worked out line by line. */
export const BASKET = 'basket';
export const BASKET_MAX = 10;
export const BASKETABLE = ONCE.filter(p => !CAT.products[p].giftOnly);
/* the lines of a transaction as entitlement() counts them: a basket's own ({i: Paddle's line id, p: product, tot}), or
   the transaction itself as one line (i ''), as every transaction before baskets was */
export function txUnits(t) {
  return Array.isArray(t.items) && t.items.length
    ? t.items.map(x => ({ i: String(x && x.i || ''), p: String(x && x.p || ''), tot: Number(x && x.tot) || 0 }))
    : [{ i: '', p: String(t.product || ''), tot: Number(t.total) || 0 }];
}

/* the facts kept from Paddle's entities */
export function txFacts(d, prices) {
  const byPrice = Object.fromEntries(Object.entries(prices || {}).flatMap(([k, v]) => [].concat(v || []).map(id => [id, k])));
  const items = Array.isArray(d.items) ? d.items : [], one = items.length === 1 ? items[0] : null;
  const pay = (Array.isArray(d.payments) ? d.payments : []).find(p => p && ms(p.captured_at));
  const bp = d.billing_period;
  const out = {
    id: String(d.id || ''), status: String(d.status || ''), product: '', products: [], price: '', ok: false,
    paid: ms(pay?.captured_at) || ms(d.billed_at) || ms(d.updated_at),
    period: bp && ms(bp.starts_at) && ms(bp.ends_at) > ms(bp.starts_at) ? { s: ms(bp.starts_at), e: ms(bp.ends_at) } : null,
    sub: typeof d.subscription_id === 'string' ? d.subscription_id : '', ctm: typeof d.customer_id === 'string' ? d.customer_id : '',
    origin: String(d.origin || ''), cur: String(d.currency_code || ''), total: Number(d.details?.totals?.total) || 0
  };
  if (items.length > 1) {
    /* a basket: each line by its id, product and total; delivered only if every line is a different one-off product, one of
       each, and Paddle named every line */
    const lines = Array.isArray(d.details?.line_items) ? d.details.line_items : [];
    const units = lines.map(l => ({ i: typeof l?.id === 'string' ? l.id : '', p: byPrice[String(l?.price_id || l?.price?.id || '')] || '', q: l?.quantity, tot: Number(l?.totals?.total) || 0 }));
    out.product = BASKET; out.products = units.map(u => u.p);
    out.items = units.map(({ i, p, tot }) => ({ i, p, tot }));
    out.ok = units.length === items.length && units.every(u => /^txnitm_[a-z0-9]{8,64}$/.test(u.i) && BASKETABLE.includes(u.p) && (u.q == null || u.q === 1))
      && new Set(units.map(u => u.p)).size === units.length && new Set(units.map(u => u.i)).size === units.length;
    return out;
  }
  out.price = one ? String(one.price?.id || one.price_id || '') : '';
  out.product = byPrice[out.price] || '';
  out.products = out.product ? [out.product] : [];
  out.ok = !!out.product && !!one && (one.quantity == null || one.quantity === 1);
  return out;
}
export function subFacts(d) {
  const bp = d.current_billing_period, sc = d.scheduled_change;
  return {
    id: String(d.id || ''), status: String(d.status || ''),
    period: bp && ms(bp.starts_at) && ms(bp.ends_at) ? { s: ms(bp.starts_at), e: ms(bp.ends_at) } : null,
    cancelAt: sc && sc.action === 'cancel' ? ms(sc.effective_at) : 0,
    /* a pause (Club idea 2): set for the end of the paid month (scheduled pause, resume_at when it comes back), or under
       way (status paused, paused_at; the scheduled change is then the resume) */
    pauseAt: sc && sc.action === 'pause' ? ms(sc.effective_at) : d.status === 'paused' ? ms(d.paused_at) : 0,
    resumeAt: sc && sc.action === 'pause' ? ms(sc.resume_at) : sc && sc.action === 'resume' ? ms(sc.effective_at) : 0,
    next: ms(d.next_billed_at), canceledAt: ms(d.canceled_at),
    firstTxn: typeof d.transaction_id === 'string' ? d.transaction_id : '',
    ctm: typeof d.customer_id === 'string' ? d.customer_id : ''
  };
}
/* whole or not: a refund made in Paddle's dashboard comes as type 'partial' even when it gives back every item in full
   (a live €2.99 refund did), so for a transaction of one item an adjustment whose items are each refunded in full is the
   whole transaction (type). A basket has several lines, so the adjustment also keeps whether Paddle adjusted the whole
   transaction (all) and which lines it gave back in full (full: their ids) */
export function adjFacts(d) {
  const items = Array.isArray(d.items) ? d.items : [];
  const whole = d.type !== 'partial' || (items.length > 0 && items.every(i => i && i.type === 'full'));
  return { id: String(d.id || ''), txn: String(d.transaction_id || ''), sub: typeof d.subscription_id === 'string' ? d.subscription_id : '',
    action: String(d.action || ''), type: whole ? 'full' : 'partial', status: String(d.status || ''),
    all: d.type !== 'partial', full: items.filter(i => i && i.type === 'full' && typeof i.item_id === 'string').map(i => i.item_id).slice(0, 50) };
}

/* whether an adjustment reaches a line (txUnits): a transaction of one item by its type, as always; a basket's line when
   the whole transaction was adjusted, or that line was given back in full */
const reaches = (a, u) => !u || !u.i ? a.type === 'full'
  : a.all === true || (a.all == null && a.type === 'full') || (Array.isArray(a.full) && a.full.includes(u.i));
/* a refund of the whole transaction (or, given a basket's line, of that line), as it stands: '' (none), 'pending',
   'approved', 'rejected' */
export function refundState(txn, adjs, u) {
  const r = adjs.filter(a => a.txn === txn && a.action === 'refund' && reaches(a, u));
  return r.some(a => a.status === 'approved') ? 'approved' : r.some(a => a.status === 'pending_approval') ? 'pending'
    : r.some(a => a.status === 'rejected') ? 'rejected' : '';
}
/* the payment (or a basket's line) no longer counts: refunded in full, or charged back (and not won back): a chargeback
   takes back the whole transaction */
export function voided(txn, adjs, u) {
  if (refundState(txn, adjs, u) === 'approved') return true;
  const mine = adjs.filter(a => a.txn === txn);
  return mine.some(a => a.action === 'chargeback' && a.status === 'approved') && !mine.some(a => a.action === 'chargeback_reverse' && a.status === 'approved');
}
export const founderInTime = t => t.created > 0 && t.created < FOUNDER_CUTOFF && t.paid > 0 && t.paid < FOUNDER_CUTOFF + FOUNDER_GRACE;

/* k calendar months on, in UTC, counted from the same day (31 January → 28 or 29 February, and 31 March a month later) */
export function addMonths(t, k) {
  const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() + k, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
}
export const addMonth = t => addMonths(t, 1);

/* a paid period cut into calendar months, for the monthly pick (a year gives twelve). Each month is counted from the
   period's first day: stepping a month at a time from the last would lose the 29th–31st at February for good, and leave
   a year begun on those days a thirteenth month of a day or two. What is left after the last whole month, up to TAIL
   (a period that ends a day or two past its anniversary), belongs to that month and is no month of its own. */
const TAIL = 3 * 864e5;
export function months(p) {
  const out = [];
  for (let k = 1, a = p.s; a < p.e - 3600000; k++) {
    let b = Math.min(addMonths(p.s, k), p.e);
    if (p.e - b < TAIL) b = p.e;
    out.push({ ...p, s: a, e: b }); a = b;
  }
  return out;
}

/* What an account owns, from its records:
     txs   [{id, product, ok, ck, created, paid, period, sub, status, payer, gift, items?}]: its completed transactions (created:
           when this server opened the checkout; ck: it did; payer: who paid, when another account gave it as a gift;
           items: a basket's lines, each delivered, refunded and charged back on its own terms: txUnits)
     adjs  [{txn, action, type, status, all?, full?}]: adjustments to them
     subs  {id: {status, period, cancelAt, next, firstTxn, dup}}: its subscriptions
     picks {periodStart: cosmetic}: the Chancery Club's monthly picks
     packs {month: {p, t}}: the pack chosen for each paid month of the Club, and when; month is the payment's id, with _1,
           _2, … for the later months of a payment that covers several (out.vip.per[].k). Owned from then for good, for as
           long as the payment stands
     cases {'YYYY-MM': [answers]}: Chancery Cases decided (CASES): each month decided in full keeps its epithet
     now   the server's time: which paid months to keep for picking (without it, the last three)
     comp  {at, until}: a membership an admin granted for free (shopComp/{uid}), counted like a paid one
     prizes [when]: months of the Club won in the game (shopPrize/{uid} m: the flag competition of November 2026), each
           when it was won
     weekPrizes [when]: weeks of the Club won in Certamen (shopPrize/{uid} d7), each when it was won; fivePrizes the five
           days won on Par Pari's Porphyry ladder (d5), shortPrizes three days (d3)
     won {pack: at}: the packs chosen as a prize (shopPrize/{uid} pk: first on Par Pari's Porphyry ladder), each owned from
           when it was chosen, on the same terms as a pack an admin gave
     fgift {p, at}: the pack a founder chose as the thank-you gift (shopFGift/{uid}), owned from then while the Founder's
           Package is; a payment for the same pack made after the choice is a second payment, and refunded (in a basket,
           that line only)
     xgift {p, at}: the pack chosen as the Christmas present (shopXGift/{uid}), owned from then for good, on the same terms
           as a pack an admin gave
     set {pack: at}: the packs chosen with the Signature Set (shopSet/{uid}), owned from then while the set is, as many as it
           brings (setPicks), oldest first; one owned another way leaves its place for another choice
     grants {p: at}: packs an admin gave for free (shopGrant/{uid}; GRANTABLE), each owned from when it was given, on the
           same terms as the founders' gift
   → {owns: {founder?, idpack?: when paid}, fgift?: the pack the gift gave, xgift?: the pack the Christmas present gave, granted: {p: when given, for the packs a grant gave},
      set?: {n: how many packs the Signature Set brings, p: [the ones chosen]}, pass: {season: when paid}, vip: null | {until, from, runs: [{s, e}], per: [{s, e, k?: the paid month, for its pack}], status, plan, cancelAt, renews, n, m, f},
      gifts: [{p, from, t, txn}], refunds: [{txn, why, item?, p?}], cancels: [{sub, why}], notes: [{k, txn, t, st, p?}], cosmetics: [ids shown to other players],
      cr: [{s, e}], when it was a member, without the three days and the weeks that only show what the Club has}
   A month of the Club given as a gift begins when it is paid, or where the membership already paid for ends; a month
   won begins the same way, after whatever is paid, given or granted, so it is never spent on days already covered. */
export function entitlement({ txs = [], adjs = [], subs = {}, picks = {}, packs = {}, cases = {}, now, comp = null, prizes = [], shortPrizes = [], fivePrizes = [], weekPrizes = [], fgift = null, xgift = null, set = null, grants = {}, won = {}, founderDays = null }) {
  const out = { owns: {}, granted: {}, vip: null, gifts: [], refunds: [], cancels: [], notes: [], cosmetics: [], cr: [], pass: {} };
  /* a checkout this server opened, or a renewal of a subscription one of those started */
  const valid = txs.filter(t => t.status === 'completed' && t.ok && (t.ck || t.sub && subs[t.sub]));
  /* a refund the rules call for: of the whole transaction, or of one of a basket's lines (item: Paddle's line id), so the
     rest of the basket stays delivered */
  const refund = (t, why, u) => {
    const line = u && u.i ? { item: u.i, p: u.p } : null, st = refundState(t.id, adjs, u);
    if (!st) out.refunds.push({ txn: t.id, why, ...line });
    out.notes.push({ k: why, txn: t.id, t: t.paid, st: st || 'asked', ...(line ? { p: u.p } : {}) });
  };
  /* what delivered each product: the transaction and its line */
  const owners = {};
  for (const p of ONCE) {
    let owner = null;
    const lines = valid.filter(t => t.ck).flatMap(t => txUnits(t).filter(u => u.p === p && !voided(t.id, adjs, u)).map(u => ({ t, u }))).sort((a, b) => a.t.paid - b.t.paid);
    for (const { t, u } of lines) {
      const st = refundState(t.id, adjs, u), turnedDown = st === 'rejected';
      /* money on its way back delivers nothing (a membership's month counts until its refund is made) */
      if (st === 'pending') { out.notes.push({ k: 'refund', txn: t.id, t: t.paid, st: 'pending', ...(u.i ? { p } : {}) }); continue; }
      if (p === 'founder' && !founderInTime(t) && !turnedDown) { refund(t, 'late', u); continue; }
      if (!owner) owner = { t, u };
      else if (!turnedDown) refund(t, 'duplicate', u);
    }
    if (owner) { out.owns[p] = owner.t.paid; owners[p] = owner; }
  }
  /* the founders' thank-you gift: the chosen pack, while the Founder's Package is owned. Paid for before it was chosen
     (two tabs; the choice is refused otherwise), the gift adds nothing; paid for after, that payment is the second one
     (in a basket, only its line is refunded) */
  if (fgift && out.owns.founder && FOUNDER_GIFT.packs.includes(fgift.p) && Number.isFinite(fgift.at) && fgift.at > 0) {
    const o = owners[fgift.p], later = o && o.t.paid > fgift.at && refundState(o.t.id, adjs, o.u) !== 'rejected';
    if (later) refund(o.t, 'duplicate', o.u);
    if (!o || later) { out.owns[fgift.p] = fgift.at; out.fgift = fgift.p; }
  }
  /* the Christmas present: a payment for the pack made before it was chosen stands, and one made after is the second */
  if (xgift && GRANTABLE.includes(xgift.p) && Number.isFinite(xgift.at) && xgift.at > 0 && out.fgift !== xgift.p) {
    const o = owners[xgift.p], later = o && o.t.paid > xgift.at && refundState(o.t.id, adjs, o.u) !== 'rejected';
    if (later) refund(o.t, 'duplicate', o.u);
    if (!o || later) { out.owns[xgift.p] = xgift.at; out.xgift = xgift.p; }
  }
  /* packs won as a prize, and packs an admin gave for free: like the founders' gift, a payment for the pack made before it
     was given stands (the gift adds nothing), and one made after (a checkout left open) is the second payment, and refunded.
     A pack a gift before it already gave is owned through that. */
  const given = new Set([out.fgift, out.xgift]);
  /* the packs of the Club's paid months: each while the payment that brought it stands (a refund or a chargeback of the
     month takes its pack back; the end of the membership does not) */
  const stands = new Set(valid.filter(t => (CLUB.includes(t.product) && t.sub || GIFT_MONTH.includes(t.product) && t.ck) && !voided(t.id, adjs)).map(t => t.id));
  const monthly = Object.fromEntries(Object.entries(packs && typeof packs === 'object' ? packs : {}).filter(([k, x]) => x && (stands.has(k) || stands.has(k.replace(/_\d{1,2}$/, '')))).map(([, x]) => [x.p, Number(x.t) || 0]));
  for (const [list, free] of [[won, null], [monthly, null], [grants, out.granted]]) for (const [p, at] of Object.entries(list && typeof list === 'object' ? list : {})) {
    if (!GRANTABLE.includes(p) || !Number.isFinite(at) || at <= 0 || given.has(p)) continue;
    const o = owners[p], later = o && o.t.paid > at && refundState(o.t.id, adjs, o.u) !== 'rejected';
    if (later) refund(o.t, 'duplicate', o.u);
    if (!o || later) { out.owns[p] = at; given.add(p); if (free) free[p] = at; }
  }
  /* the packs chosen with the Signature Set: like the founders' gift, a payment for one made after it was chosen is the
     second payment, and refunded. One owned another way (paid for first, given) keeps its place free for another choice */
  if (SET && out.owns[SET]) {
    out.set = { n: setPicks(out.owns), p: [] };
    const chosen = Object.entries(set && typeof set === 'object' ? set : {}).filter(([p, at]) => GRANTABLE.includes(p) && p !== SET && Number.isFinite(at) && at > 0).sort((a, b) => a[1] - b[1] || PRODUCTS.indexOf(a[0]) - PRODUCTS.indexOf(b[0]));
    for (const [p, at] of chosen) {
      if (out.set.p.length >= out.set.n) break;
      const o = owners[p], later = o && out.owns[p] === o.t.paid && o.t.paid > at && refundState(o.t.id, adjs, o.u) !== 'rejected';
      if (later) refund(o.t, 'duplicate', o.u);
      if (!out.owns[p] || later) { out.owns[p] = at; out.set.p.push(p); }
    }
  }
  /* the Par Pari Season Pass: one a season, whichever was paid first; a second one for the same season is refunded */
  for (const t of PASS ? valid.filter(t => t.ck && t.product === PASS && passOk(t.season) && !voided(t.id, adjs)).sort((a, b) => a.paid - b.paid) : []) {
    const st = refundState(t.id, adjs);
    if (st === 'pending') { out.notes.push({ k: 'refund', txn: t.id, t: t.paid, st: 'pending' }); continue; }
    if (!out.pass[t.season]) out.pass[t.season] = t.paid;
    else if (st !== 'rejected') refund(t, 'duplicate');
  }
  /* the Chancery Club: every paid month that still counts. A second subscription whose first payment fell inside a
     month another live subscription had already paid for (two checkouts paid side by side) is cancelled and refunded */
  const vt = valid.filter(t => CLUB.includes(t.product) && t.sub && !voided(t.id, adjs));
  const bySub = new Map();
  for (const t of vt) {
    const { len, plan } = planOf(t.product), s = subs[t.sub] || {};
    const period = t.period || (s.firstTxn === t.id && s.period) || { s: t.paid, e: addMonths(t.paid, len) };
    if (!bySub.has(t.sub)) bySub.set(t.sub, []);
    bySub.get(t.sub).push({ ...period, sub: t.sub, txn: t, plan });
  }
  const order = [...bySub.entries()].map(([sub, ps]) => ({ sub, ps, first: Math.min(...ps.map(p => p.txn.paid)) })).sort((a, b) => a.first - b.first);
  const kept = [];
  for (const o of order) {
    const s = subs[o.sub] || {};
    const clash = s.dup || kept.some(p => p.sub !== o.sub && p.s <= o.first && o.first < p.e && (subs[p.sub]?.status || 'active') !== 'canceled');
    if (clash) {
      if ((s.status || 'active') !== 'canceled' && !s.cancelAsked) out.cancels.push({ sub: o.sub, why: 'duplicate' });
      for (const p of o.ps) if (refundState(p.txn.id, adjs) !== 'rejected') refund(p.txn, 'duplicate');
      continue;
    }
    kept.push(...o.ps);
  }
  /* months given as gifts, one after another from where the paid membership ends */
  const cover = kept.map(p => ({ s: p.s, e: p.e }));
  for (const t of valid.filter(t => GIFT_MONTH.includes(t.product) && t.ck && !voided(t.id, adjs)).sort((a, b) => a.paid - b.paid)) {
    if (refundState(t.id, adjs) === 'pending') { out.notes.push({ k: 'refund', txn: t.id, t: t.paid, st: 'pending' }); continue; }
    let s = t.paid, c;
    while ((c = cover.find(p => p.s <= s && s < p.e))) s = c.e;
    const g = { s, e: addMonth(s), sub: '', txn: t, plan: 'gift' };
    cover.push(g); kept.push(g);
  }
  /* a membership granted by an admin: from when it was granted to when it ends, alongside whatever is paid */
  if (comp && Number.isFinite(comp.at) && Number.isFinite(comp.until) && comp.until > comp.at) { kept.push({ s: comp.at, e: comp.until, sub: '', plan: 'comp' }); cover.push({ s: comp.at, e: comp.until }); }
  /* months won: like a gift, each begins where everything above ends (a member who pays keeps the month for later) */
  for (const t of (Array.isArray(prizes) ? prizes : []).filter(x => Number.isFinite(x) && x > 0).sort((a, b) => a - b)) {
    let s = t, c;
    while ((c = cover.find(p => p.s <= s && s < p.e))) s = c.e;
    const g = { s, e: addMonth(s), sub: '', plan: 'gift' };
    cover.push(g); kept.push(g);
  }
  /* days of the Club won in the game, queued like a won month: a week in Certamen (functions/certamen.js: every first place,
     shopPrize d7), five days on Par Pari's Porphyry ladder (functions/parpari.js: second place, d5), and three days of
     promotional access (d3) */
  for (const [list, days] of [[weekPrizes, 7], [fivePrizes, 5], [shortPrizes, 3]]) for (const t of (Array.isArray(list) ? list : []).filter(x => Number.isFinite(x) && x > 0).sort((a, b) => a - b)) {
    let s = t, c;
    while ((c = cover.find(p => p.s <= s && s < p.e))) s = c.e;
    const g = { s, e: s + days * 86400000, sub: '', plan: 'gift', trial: 1 };
    cover.push(g); kept.push(g);
  }
  /* the Founder's Package's thirty days at the Chancery, while the package is owned. Given at fd.at, they queue behind every
     other month like a won one. A member whose subscription goes on renewing would only pay for the same days again, so
     theirs wait, banked (out.fdays.bank), until the subscription stops, unless they chose to use them now: then Paddle bills
     the next payment FOUNDER_DAYS later (fd.use, st 'ok') and the days fill the time between the two dates */
  if (founderDays && out.owns.founder && Number.isFinite(founderDays.at) && founderDays.at > 0) {
    /* a subscription that renews by itself (one set to pause has stopped renewing once the pause begins: the days then
       fill the pause) */
    const live = Object.entries(subs || {}).filter(([id, s]) => s && kept.some(p => p.sub === id) && RENEWING.includes(s.status || 'active') && !s.cancelAt && !s.dup
      && !(s.pauseAt && (!now || s.pauseAt <= now))).map(([id]) => id);
    const use = founderDays.use, renewing = live.length > 0, D = FOUNDER_DAYS * 86400000;
    /* Since FD_LEFT_FROM (Club idea 1, "Stay a member"): a founder whose first subscription payment falls while the days
       run has spent the days before it; only those left count, banked while the subscription renews, or after it when it
       has stopped (a pause, a cancellation). Before then every such founder kept all thirty, and still does. */
    const subPer = kept.filter(p => p.sub && p.txn), firstPaid = subPer.length ? Math.min(...subPer.map(p => p.txn.paid)) : 0;
    let s0 = founderDays.at, c;
    const others = kept.filter(p => !p.sub);
    while ((c = others.find(p => p.s <= s0 && s0 < p.e))) s0 = c.e;
    const spent = firstPaid >= FD_LEFT_FROM && firstPaid > s0 && firstPaid < s0 + D ? { s: s0, e: firstPaid, sub: '', plan: 'founder' } : null;
    const left = spent ? Math.max(1, Math.round((s0 + D - firstPaid) / 86400000)) : FOUNDER_DAYS;
    let g = null;
    if (use && use.st === 'ok' && Number.isFinite(use.from) && Number.isFinite(use.to) && use.to > use.from) g = { s: use.from, e: use.to, sub: '', plan: 'founder' };
    else if (!renewing) { let s = spent ? firstPaid : founderDays.at; while ((c = cover.find(p => p.s <= s && s < p.e))) s = c.e; g = { s, e: s + left * 86400000, sub: '', plan: 'founder' }; }
    if (spent) { cover.push(spent); kept.push(spent); }
    if (g) { cover.push(g); kept.push(g); }
    out.fdays = { at: founderDays.at, bank: g ? 0 : left, ...(g ? { s: g.s, e: g.e } : {}), ...(use && use.st === 'ok' ? { used: 1 } : {}),
      ...(spent ? { ss: spent.s, se: spent.e } : {}) };
    /* how many days, where not the thirty (the page says so: a founder who subscribed while they ran) */
    const days = g ? Math.round((g.e - g.s) / 86400000) : left;
    if (days !== FOUNDER_DAYS) out.fdays.days = days;
  }
  if (kept.length) {
    /* a paid year in calendar months; a paid month stays as Paddle billed it (its end need not be a calendar month on) */
    /* k names a month that was paid for (its payment, and which of its months): what its pack is kept under */
    const per = kept.flatMap(p => { const q = { s: p.s, e: p.e, sub: p.sub, plan: p.plan }, k = p.txn ? p.txn.id : ''; return (p.plan === 'year' || p.plan === 'quarter' || p.plan === 'comp' ? months(q) : [q]).map((m, i) => k ? { ...m, k: i ? k + '_' + i : k } : m); }).sort((a, b) => a.s - b.s), runsOf = ps => { const o = []; for (const p of ps) { const r = o[o.length - 1]; if (r && p.s <= r[1] + RUN_GAP) r[1] = Math.max(r[1], p.e); else o.push([p.s, p.e]); } return o; }, runs = runsOf(per);
    /* the time that opens the Club's rewards in Par Pari (ppClubRise): all of it but the trials */
    out.cr = runsOf(kept.filter(p => !p.trial).sort((a, b) => a.s - b.s)).map(r => ({ s: r[0], e: r[1] }));
    const last = per.reduce((a, b) => b.e > a.e ? b : a), s = subs[last.sub] || {}, gift = last.plan === 'gift' || last.plan === 'comp' || last.plan === 'founder';
    const status = gift ? last.plan : s.status || 'active', until = runs[runs.length - 1][1];
    /* the months still to come (a paid year is picked from month by month without another word from Paddle), or the last three */
    const keep = now ? per.filter(p => p.e > now - PICK_GRACE) : [];
    /* months of membership, for the seals: each month counted once (free months an admin granted alongside paid ones add
       none), those begun by now (m), and when each of the rest begins (f: a paid year's months begin without another word
       from Paddle, so the games count them in as their day comes) */
    let m = 0, end = -Infinity;
    const f = [];
    for (const p of per) {
      if (p.s < end - 3600000) { end = Math.max(end, p.e); continue; }
      end = Math.max(end, p.e);
      if (!now || p.s <= now) m++; else f.push(p.s);
    }
    /* maps, not pairs: Firestore stores no arrays inside arrays */
    out.vip = { until, from: runs[runs.length - 1][0], runs: runs.slice(-4).map(r => ({ s: r[0], e: r[1] })), per: (keep.length ? keep.slice(0, 14) : per.slice(-3)).map(p => ({ s: p.s, e: p.e, ...(p.k ? { k: p.k } : {}) })),
      status, plan: last.plan, cancelAt: gift ? 0 : s.cancelAt || 0, renews: !gift && status === 'active' && !s.cancelAt && !s.pauseAt ? s.next || 0 : 0, n: per.length, m, f: f.slice(0, 13) };
    /* a pause set or under way (Club idea 2): when it begins and when Paddle bills again */
    if (!gift && s.pauseAt) { out.vip.pauseAt = s.pauseAt; if (s.resumeAt) out.vip.resumeAt = s.resumeAt; }
    if (out.fdays) out.vip.fd = out.fdays;
  }
  out.gifts = valid.filter(t => t.gift && t.payer && !voided(t.id, adjs)).sort((a, b) => a.paid - b.paid).slice(-10).map(t => ({ p: t.product, from: t.payer, t: t.paid, txn: t.id }));
  const grant = p => out.owns[p] ? [p, ...(CAT.products[p].includes || [])].flatMap(q => CAT.products[q].grants) : [];
  out.cosmetics = [...new Set([...ONCE.flatMap(p => grant(p)), ...Object.values(picks || {}).filter(k => CLUB_IDS.includes(k)), ...caseKeeps(cases)])];
  return out;
}

/* the paid month a pick is for: the earliest month begun by now with no choice made yet, while its choice is open (until
   PICK_GRACE after the month ends), or null */
export function pickPeriod(vip, now, picks = {}) {
  const per = vip && Array.isArray(vip.per) ? vip.per : [];
  return per.filter(p => p.s <= now && now < p.e + PICK_GRACE && !(picks && picks[p.s])).sort((a, b) => a.s - b.s)[0] || null;
}
/* the paid month a pack is for: the earliest one begun by now with no pack chosen yet, while its choice is open (as long as
   the monthly piece's), or null */
export function packPeriod(vip, now, packs = {}) {
  const per = vip && Array.isArray(vip.per) ? vip.per : [];
  return per.filter(p => p.k && p.e > CLUB_PACK_FROM && p.s <= now && now < p.e + PICK_GRACE && !(packs && packs[p.k])).sort((a, b) => a.s - b.s)[0] || null;
}
/* months of membership begun by now; a seal held now */
export function tenure(vip, now) {
  if (!vip || typeof vip !== 'object') return 0;
  return (Number(vip.m) || 0) + (Array.isArray(vip.f) ? vip.f.filter(s => s <= now).length : 0);
}
export function sealHeld(id, vip, now) {
  if (!Object.hasOwn(SEALS, id) || !vip) return false;
  return SEALS[id] ? tenure(vip, now) >= SEALS[id] : now < vip.until;
}
/* the seal shown by one who has chosen none of its own (shop.seal never set): the best it holds now, or none ('' chosen
   is none at all). SEAL_V: the version of that rule, so records worked out before it (shop sv) are worked out
   again. 3 (January 2027): the paid months of a membership carry the payment they came with (vip.per k), for their packs */
export const SEAL_V = 3;
export function sealBest(vip, now) {
  let best = '', most = -1;
  for (const [id, m] of Object.entries(SEALS)) if (m > most && sealHeld(id, vip, now)) { best = id; most = m; }
  return best;
}
