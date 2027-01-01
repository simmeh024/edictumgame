/* The Bureau of National Finery: the shop's server (docs/shop.md has the owner's setup).

   Payments go through Paddle, the merchant of record: it takes the payment, charges and pays the sales taxes, and
   runs the subscription. The game never decides what a player owns. This code does, from what Paddle reports:
   its signed notifications to the paddle function below, and what this code asks Paddle's API itself when a player
   checks back (refresh). Returning from the checkout grants nothing.

   accounts({op: 'shop', step, …}) for a signed-in player (functions/accounts.js; inside that callable because a new
   public function needs its invoker set on Cloud Run, which the deploy's service account may not do):
     status                → {on, env, token, now, until, catalogue}: whether the shop is set up, Paddle's environment
                             and client-side token for its checkout, the server's clock and the Founder's cutoff
     checkout {product}    → {txn, env, token, auth?}: a Paddle transaction for that product, at the price this server keeps
                             (authConfig/paddle prices), bound to the caller; the page opens it in Paddle's checkout
                             (auth: a token for the buyer's Paddle customer, so a card saved before shows; authToken).
                             A Registered Nation (a linked sign-in) buys anything, and its purchases follow the account to any
                             device. A guest buys everything but the Chancery Club, and gives an email address first ({email};
                             guestMail, shopMail/{uid}), which the answer carries back for Paddle's checkout to fill in. The
                             Club renews by itself, so it still needs a linked sign-in. An open checkout for the same product is reused, so two tabs pay one bill.
     checkout {products}   → {txn, env, token, products}: a basket, several one-off products for the caller's own nation in
                             one transaction (one line each); each is checked as it would be on its own (basket below)
     refresh               asks Paddle about the caller's open checkouts and subscriptions, for anything its
                             notifications have not yet brought, and works out what the caller owns again
     portal                → {url, cancel, payment}: links into Paddle's customer portal (they expire; never stored)
     resume                takes back a cancellation or a pause the caller scheduled, while the paid month still runs, or
                             ends a pause under way (Paddle bills at once) → {done: 'kept' | 'unpaused' | 'back'}
     pause {months}        pauses the caller's paid membership from the end of the paid month for 1 or 2 months
                             (Club idea 2), taking back a cancellation set for then; Paddle bills again when it ends
     case {m, ch, o}       a Chancery Cases answer (Club idea 7): month m, chapter ch (in order, once open), answer 0–2,
                             while a member; a month decided in full keeps its epithet (shop-core.js, CASES)
     perk {k}              a member used a Club perk today (Club idea 17, PERKS), counted once a day each
     pick {key}            the Chancery Club's monthly pick: one cosmetic from its collection per paid month, from the
                             pieces released by then; a month's choice stays open until PICK_GRACE after it ends
     cpack {p}             the pack a paid month of the Club brings: one permanent pack on sale that the nation does not
                             own, for the earliest paid month with none chosen yet (shop-core.js, packPeriod)
     seal {q}              what stands in the wax of the nation's seal: its own arms (q false, as before any choice) or the
                             Chancery's quill (true)
     seal {id}             the Chancery seal the player shows beside the nation's name ('' for none, 'auto' for the
                             best held, as before any choice): the plain one while a member, the others after so many
                             months of membership (shop-core.js, SEALS)
     fgift {p}             the founders' thank-you gift: a holder of the Founder's Package chooses one pack, once, free,
                             before the offer ends (the catalogue's founderGift; shop-core.js, FOUNDER_GIFT)
     xgift {p, email?}     the Christmas present of 2026: every nation chooses one pack on sale, once, free (shop-core.js,
                             XMAS_GIFT); a guest gives an email address, as when buying
     prize {p, email?}     a free pack won in the game (first on Par Pari's Porphyry ladder when a season ends): the winner
                             chooses one pack on sale, whenever it likes; a guest gives an email address, as when buying
     spick {p: [pack, …]}  the packs that come with the Signature Set, chosen by the nation that holds it
     closing               cancels the caller's subscriptions before the account is deleted
     seen {what, p?}       the shop's funnel (shop idea 22): the player opened the Shop (view), a product's drawer (drawer,
                             p) or a pack from another nation's page (spot, p); counted once a day each, no answer needed
     purchases             → {list}: the caller's purchases, newest first: what they paid for themselves, gifts they gave and
                             gifts they were given, each with its products, amount, and any refund or chargeback (Settings)
     invoice {txn}         → {url}: Paddle's PDF invoice for a purchase the caller paid for (the link lasts about an hour;
                             never stored). A gift's invoice is its payer's, so its receiver gets none.

   Storage (only this code writes it; see firestore.rules):
     authConfig/paddle      {env, apiKey, webhookSecret, clientToken, prices: {founder, idpack, vip}}
                            (tools/admin/set-paddle.mjs). Nobody reads it but this code.
     shop/{uid}             what the player owns, which only they read: {owns: {founder?, idpack?}, vip?: {until,
                            from, runs, per, status, cancelAt, renews, n, m, f, pauseAt?, resumeAt?}, picks: {periodStart: id},
                            cases?: {'YYYY-MM': [answers]}, packs?: {month: {p, t}}, seal?, sealq?, sv, adbox?, fg?, xg?, pw?, ag?, agl?, set?, pass?, passb?, prc?, cr?, pend, notes, reg}
                            (set {n, p}: how many packs the Signature Set brings, and the ones chosen; pass {season: when
                            paid}: Par Pari Season Passes, passb: the ranks whose Club reward was open before each)
                            (seal: the player's own choice, '' for none, absent until chosen; sv: SEAL_V when worked out)
                            (packs: the pack chosen for each paid month of the Club (step cpack); sealq: true for the
                            quill in the seal's wax instead of the nation's arms)
                            (fg: the pack chosen as the founders' thank-you gift, whether or not it counts now; xg: the pack
                            chosen as the Christmas present; pw: how many free packs won in the game are still to be
                            chosen (step prize); ag {p: when}:
                            the packs an admin gave that count now, which the Shop calls a gift from the Edictum team;
                            agl [{p, on, t}]: each pack an admin gave (on) or took back, of which the Edictum Team writes
                            the player a letter in the game, oldest first)
     finery/{uid}           {c: [cosmetic ids], reg, cl?, bx?}: the shop cosmetics every other player's game checks before it
                            shows them (a nation's own record cannot vouch for them); cl {s, u, m, f, d?, q?}: the Chancery seal
                            shown (the one chosen, or with d the best held, unless none was chosen), and the membership's end
                            and months that decide it (q: the quill stands in it, not the arms);
                            bx, only once they box their newspaper advertisements (adbox): the membership's end
     shopMail/{uid}         {e, at}: the email address a guest gave to buy or to take the Christmas present, so the team can
                            find the purchase again if the guest nation is lost; deleted with the account
     shopCheckouts/{txn}    {uid, product, at, env, price, guest?: 1 when a guest opened it}: each checkout this server opened; a basket's: {uid, product:
                            'basket', products, prices, at, env}
     shopTx/{txn}           a completed transaction: {uid, product, products, ok, ck, created, paid, period, sub, ctm, …};
                            a basket's also items [{i: Paddle's line id, p, tot}] (product 'basket'), and refundItems
                            {line id: {at, why}} for the lines this server asked Paddle to refund
     shopSubs/{sub}         a subscription: {uid, status, period, cancelAt, next, firstTxn, occ, …}
     shopAdj/{adj}          a refund or chargeback: {txn, sub, action, type, status, occ}
     shopAcct/{uid}         {ctm}: the player's Paddle customer (never from a guest's checkout, see bindCustomer); shopCustomers/{ctm} {uids}: the reverse
     shopEvents/{evt}       notifications already handled (Firestore deletes them after 90 days: TTL on exp)
     shopLimits/{uid}       {n, at, r, s, l, i}: pacing of checkouts, refreshes, changes, purchase lists and invoices
     shopSeen/{uid}         {d: day (UTC), k: [what it saw that day]}: the shop's funnel counts each player once a day per
                            step (step seen); overwritten the next day, deleted with the account
     shopPerkUse/{uid}      {perk: when last used}: a member's Club perks (step perk; pick, seal, adbox and case counted
                            here), deleted with the account; shopPerks/{day} {d, perk: n}: members who used each that day
     shopFunnel/{day}       {d, view, drawer, spot, drawerP: {product: n}, spotP: {product: n}}: how many players that day
                            opened the Shop, a product's drawer, or a pack from another nation's page (admin Shop statistics)
     shopComp/{uid}         {at, until, by, why}: a Club membership an admin granted for free (functions/admin.js, setComp)
     shopPrize/{uid}        {m: {key: when}}: months of the Club won in the game (the flag competition of November 2026,
                            key 'fc-2026-11'; the competition and its grant are gone, the months won still count); d7, d5,
                            d3 {key: when}: seven, five or three days of it (grantPrizeDays); pk {key: {at, p?, t?}}: free packs
                            won (grantPrizePack), with the pack chosen and when (step prize)
     shopFGift/{uid}        {p, at, reg, fno}: the pack a founder chose as the thank-you gift (step fgift), counted in the
                            admin portal's Shop statistics
     shopXGift/{uid}        {p, at, reg, own: [what it owned before], vip?: 1 for a Club member, g?: 1 for a guest}: the pack
                            chosen as the Christmas present (step xgift), counted in the admin portal's Shop statistics
     shopSet/{uid}          {p: {pack: when}, reg}: the packs chosen with the Signature Set (step spick)
     shopGrant/{uid}        {p: {pack: {at, by, why}}, n: [{p, on, t}]}: packs an admin gave the player for free
                            (functions/admin.js, pack; setGrant below), listed in the admin portal's Shop statistics; n, the
                            last GRANT_NOTES gifts and takings back, which settle copies to shop/{uid}.agl for the letters
   Billing records stay when an account is deleted (accounting needs them); shop/ and finery/ go with it.

   In the emulators (FUNCTIONS_EMULATOR) authConfig/paddle may also carry api (a stand-in for Paddle's API that the
   tests run) and skew (ms added to the server's clock), and env 'fake', with which the page skips Paddle.js. */
import { onRequest, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getFirestore } from './db.js';
import { refuse, eligibility, identity, DAY } from './eligibility.js';
import { m1kIn, m1000Line } from './m1000.js';
import { nationText } from './nationtext.js';
import { joinPath, joinPage } from './join.js';
import { spIsPath, spServe } from './server-pages.js';
import { fuPath, fuServe } from './flagup.js';
import { almCalPath, almCalServe } from './almanac.js';
import { MAIL_IN_PATH, mailInHook } from './mail-in.js';
import { validEmail } from './mail-core.js';
import { ppRecord, ppLapisUp, ppRungs, ppClubIds, ppClubOld, ppClubRise, ppSeasonEnd } from './parpari-core.js';
import { CATALOGUE, PRODUCTS, CLUB, GIFTABLE, GRANTABLE, REQUIRED, FOUNDER_CUTOFF, FOUNDER_DAYS, RENEWING, FOUNDER_GIFT, XMAS_GIFT, xmasPacks, clubPacks, packPeriod, CLUB_IDS, SEALS, BASKET, BASKET_MAX, BASKETABLE, clubReleased, sealHeld, sealBest, SEAL_V, saleKey, saleDiscount, checkoutDiscount, verifySignature, txFacts, txUnits, subFacts, adjFacts, refundState, entitlement, pickPeriod, addMonths, CASES, caseOpens, caseCloses, caseAnswers, caseDone, PERKS, SET, setPicks, setPacks, PASS, passSeasons, passNext, passFrom, clubRuns } from './shop-core.js';
/* the version of what each product grants (the catalogue's grantsV): an account settled under an older one is settled again */
const P0until = p => { const u = CATALOGUE.products[p] && CATALOGUE.products[p].until; const t = u ? Date.parse(u) : NaN; return isFinite(t) ? t : 0; };
/* a product sold from a day on (the catalogue's from, as the Winter Pack from 1 December): no checkout opens before it */
const P0from = p => { const u = CATALOGUE.products[p] && CATALOGUE.products[p].from; const t = u ? Date.parse(u) : NaN; return isFinite(t) ? t : 0; };
const fromDay = p => new Date(P0from(p)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/* the gifts and takings back of packs that the player's letters keep (shopGrant n, shop agl) */
const GRANT_NOTES = 20;
const grantNotes = v => (Array.isArray(v) ? v : []).filter(x => x && GRANTABLE.includes(x.p) && Number(x.t) > 0).map(x => ({ p: x.p, on: x.on === true, t: Number(x.t) })).slice(-GRANT_NOTES);
const GRANTS_V = Math.max(1, ...Object.values(CATALOGUE.products).map(p => p.grantsV || 1));
/* a product another one the account owns already includes (the Founder's Package includes the Card Pack) */
const includedIn = (product, owns) => Object.entries(CATALOGUE.products).some(([k, p]) => owns[k] && Array.isArray(p.includes) && p.includes.includes(product));
/* the owned product that brings another with it, by name */
const includerOf = (product, owns) => { const k = Object.keys(CATALOGUE.products).find(k => owns[k] && (CATALOGUE.products[k].includes || []).includes(product)); return k ? CATALOGUE.products[k].name : 'pack'; };

const EMULATOR = process.env.FUNCTIONS_EMULATOR === 'true';
const LIVE_API = 'https://api.paddle.com', SANDBOX_API = 'https://sandbox-api.paddle.com';
const isId = (v, p) => typeof v === 'string' && new RegExp('^' + p + '_[a-z0-9]{8,64}$').test(v);
const REASON = {
  late: 'The Founder’s Package sale ended before this payment completed.',
  duplicate: 'This was a second payment for something already owned.',
  orphan: 'This purchase was not started from the game, so it could not be delivered.'
};

async function settings(need = true) {
  const s = await getFirestore().doc('authConfig/paddle').get(), d = s.exists ? s.data() : {};
  const env = d.env === 'live' ? 'live' : d.env === 'fake' && EMULATOR ? 'fake' : 'sandbox';
  const prices = d.prices && typeof d.prices === 'object' ? d.prices : {};
  /* a product's price, or a list whose first is sold now and whose others are older prices that renewals may still carry;
     the shop opens with the products it cannot do without, and offers an optional one (the yearly Club, a gifted month)
     once its price is set too */
  const priced = p => [].concat(prices[p] || []).length > 0 && [].concat(prices[p]).every(v => /^pri_[a-z0-9]{8,64}$/.test(v));
  const on = !!(d.apiKey && d.webhookSecret && d.clientToken && REQUIRED.every(priced));
  for (const p of PRODUCTS) if (!priced(p)) delete prices[p];
  if (need && !on) refuse('shop_off', 'The Bureau of National Finery is not open yet.');
  return { on, env, apiKey: d.apiKey || '', secret: d.webhookSecret || '', token: d.clientToken || '', prices,
    api: EMULATOR && typeof d.api === 'string' ? d.api : env === 'live' ? LIVE_API : SANDBOX_API,
    skew: EMULATOR && Number.isFinite(d.skew) ? d.skew : 0 };
}
const clock = cfg => Date.now() + cfg.skew;

async function api(cfg, method, path, body) {
  let r, b;
  try {
    r = await fetch(cfg.api + path, { method, headers: { authorization: 'Bearer ' + cfg.apiKey, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
    b = await r.json().catch(() => ({}));
  } catch (e) { throw Object.assign(new Error('Paddle could not be reached: ' + e.message), { paddle: 'unreachable' }); }
  if (!r.ok) throw Object.assign(new Error(`Paddle answered ${r.status}: ${b.error?.code || ''} ${b.error?.detail || ''}`.trim()), { paddle: b.error?.code || String(r.status) });
  return b.data;
}
/* for a player: Paddle's trouble, said once */
async function asked(fn) {
  try { return await fn(); } catch (e) {
    if (!e.paddle) throw e;
    console.error('paddle', e.message);
    refuse('shop_unavailable', 'The payment service did not answer. Nothing was charged. Try again in a minute.');
  }
}

/* ───────── what Paddle reports ───────── */
/* The Paddle customer decides whose saved cards and whose customer portal open (authToken, portal), and Paddle knows a
   customer by email address alone. A guest is nobody it can check, so a guest's checkout never binds one. */
async function bindCustomer(uid, ctm) {
  if (!uid || !isId(ctm, 'ctm')) return;
  const db = getFirestore();
  await Promise.all([db.doc('shopAcct/' + uid).set({ ctm }, { merge: true }), db.doc('shopCustomers/' + ctm).set({ uids: FieldValue.arrayUnion(uid) }, { merge: true })]);
}
async function ingestTx(cfg, d) {
  const db = getFirestore();
  if (!isId(d.id, 'txn')) return '';
  const f = txFacts(d, cfg.prices);
  if (f.status !== 'completed') return '';
  const [ck, prev] = await db.getAll(db.doc('shopCheckouts/' + f.id), db.doc('shopTx/' + f.id));
  /* a gift belongs to the nation it was given to; the Paddle customer stays the payer's */
  let uid = ck.exists ? ck.get('to') || ck.get('uid') : '';
  const payer = ck.exists ? ck.get('uid') : '', gift = !!(ck.exists && ck.get('to'));
  /* what was paid for is what the checkout was opened for: one product, or a basket's (in any order) */
  if (ck.exists && [].concat(ck.get('products') || ck.get('product')).sort().join(',') !== [...f.products].sort().join(',')) f.ok = false;
  if (!uid && isId(f.sub, 'sub')) uid = (await db.doc('shopSubs/' + f.sub).get()).get('uid') || '';
  if (!uid && prev.exists) uid = prev.get('uid') || '';
  await prev.ref.set({ uid, payer: payer || uid, gift, product: f.product, products: f.products, ok: f.ok, ck: ck.exists, created: ck.exists ? ck.get('at') : 0, paid: f.paid, period: f.period,
    sub: f.sub, ctm: f.ctm, origin: f.origin, cur: f.cur, total: f.total, price: f.price, status: 'completed', env: cfg.env, ...(f.items ? { items: f.items } : {}),
    /* a Season Pass: the season its checkout was opened for */
    ...(ck.exists && Number.isInteger(ck.get('season')) ? { season: ck.get('season') } : {}) }, { merge: true });
  if (uid && !(ck.exists && ck.get('guest'))) await bindCustomer(payer || uid, f.ctm);
  if (uid && ck.exists && isId(f.sub, 'sub')) await db.doc('shopSubs/' + f.sub).set({ uid, firstTxn: f.id }, { merge: true });
  /* a one-off purchase this server never opened (Paddle's checkout opened by hand with the price): nobody to deliver to */
  if (!uid && !f.sub && !prev.get('refundAsked')) {
    await api(cfg, 'POST', '/adjustments', { action: 'refund', type: 'full', transaction_id: f.id, reason: REASON.orphan });
    await prev.ref.update({ refundAsked: Date.now(), refundWhy: 'orphan' });
  }
  return uid;
}
async function ingestSub(cfg, d, occ) {
  const db = getFirestore();
  const f = subFacts(d);
  if (!isId(f.id, 'sub')) return '';
  const ref = db.doc('shopSubs/' + f.id), { id, ...facts } = f;
  /* an older notification arriving after a newer one changes nothing: read, compared and written in one transaction, so two
     arriving together cannot both pass the check and the older be written last */
  const { prev, uid } = await db.runTransaction(async tx => {
    const prev = await tx.get(ref);
    let uid = prev.get('uid') || '';
    if (!uid && isId(f.firstTxn, 'txn')) uid = (await tx.get(db.doc('shopCheckouts/' + f.firstTxn))).get('uid') || '';
    if (!(prev.get('occ') > occ)) tx.set(ref, { ...facts, firstTxn: prev.get('firstTxn') || f.firstTxn, uid, occ }, { merge: true });
    else if (uid && !prev.get('uid')) tx.update(ref, { uid });
    return { prev, uid };
  });
  if (uid) await bindCustomer(uid, f.ctm);
  /* a subscription started outside the game: end it and give the money back */
  if (!uid && isId(f.firstTxn, 'txn') && f.status !== 'canceled' && !prev.get('cancelAsked')) {
    await api(cfg, 'POST', '/subscriptions/' + f.id + '/cancel', { effective_from: 'immediately' });
    await ref.set({ cancelAsked: Date.now() }, { merge: true });
    for (const t of (await db.collection('shopTx').where('sub', '==', f.id).get()).docs) if (!t.get('refundAsked')) {
      await api(cfg, 'POST', '/adjustments', { action: 'refund', type: 'full', transaction_id: t.id, reason: REASON.orphan });
      await t.ref.update({ refundAsked: Date.now(), refundWhy: 'orphan' });
    }
  }
  return uid;
}
async function ingestAdj(cfg, d, occ) {
  const db = getFirestore();
  const f = adjFacts(d);
  if (!isId(f.id, 'adj') || !isId(f.txn, 'txn')) return '';
  const ref = db.doc('shopAdj/' + f.id), { id, ...facts } = f;
  await db.runTransaction(async tx => { const prev = await tx.get(ref); if (!(prev.get('occ') > occ)) tx.set(ref, { ...facts, occ }, { merge: true }); });
  const [t, ck] = await db.getAll(db.doc('shopTx/' + f.txn), db.doc('shopCheckouts/' + f.txn));
  let uid = t.get('uid') || ck.get('uid') || '';
  if (!uid && isId(f.sub, 'sub')) uid = (await db.doc('shopSubs/' + f.sub).get()).get('uid') || '';
  return uid;
}
async function ingest(cfg, ev) {
  const type = String(ev.event_type || ''), d = ev.data && typeof ev.data === 'object' ? ev.data : {}, occ = Date.parse(ev.occurred_at) || Date.now();
  let uid = '';
  if (type.startsWith('transaction.')) uid = d.status === 'completed' ? await ingestTx(cfg, d) : '';
  else if (type.startsWith('subscription.')) uid = await ingestSub(cfg, d, occ);
  else if (type.startsWith('adjustment.')) uid = await ingestAdj(cfg, d, occ);
  if (uid) await settle(cfg, uid);
}

/* ───────── what a player owns, worked out again ───────── */
async function settle(cfg, uid) {
  const db = getFirestore(), shopRef = db.doc('shop/' + uid), finRef = db.doc('finery/' + uid);
  /* everything it is worked out from is read inside the transaction: a notification stored meanwhile (two settling at once)
     makes it run again on the new facts. Read before it, the later of two could write what the earlier one saw, and a paid
     member was then no member until the next refresh. */
  const { e, txDocs, subMap } = await db.runTransaction(async tx => {
    const subs = (await tx.get(db.collection('shopSubs').where('uid', '==', uid))).docs;
    const txDocs = new Map((await tx.get(db.collection('shopTx').where('uid', '==', uid))).docs.map(s => [s.id, s]));
    const subIds = subs.map(s => s.id);
    for (let i = 0; i < subIds.length; i += 30)
      for (const s of (await tx.get(db.collection('shopTx').where('sub', 'in', subIds.slice(i, i + 30)))).docs) txDocs.set(s.id, s);
    const ids = [...txDocs.keys()], adjs = [];
    for (let i = 0; i < ids.length; i += 30) adjs.push(...(await tx.get(db.collection('shopAdj').where('txn', 'in', ids.slice(i, i + 30)))).docs.map(s => s.data()));
    const txs = [...txDocs.values()].map(s => ({ ...s.data(), id: s.id }));
    const subMap = Object.fromEntries(subs.map(s => [s.id, s.data()]));
    const [compDoc, shop, nation, prizeDoc, fgDoc, xgDoc, grantDoc, fdSwitch, ladder, setDoc] = await tx.getAll(db.doc('shopComp/' + uid), shopRef, db.doc('nations/' + uid), db.doc('shopPrize/' + uid), db.doc('shopFGift/' + uid), db.doc('shopXGift/' + uid), db.doc('shopGrant/' + uid), db.doc('shopMeta/fdays'), db.doc('ppLadder/' + uid), db.doc('shopSet/' + uid)), now0 = clock(cfg);
    /* the founder's number: given once from a counter (shopMeta/founders), so two numbers are never the same, and kept for
       good (a refund leaves a gap; a number never moves). The first time it is used, everyone who had paid for the package
       before numbers existed is numbered at once, in the order they paid (shopFounderNo/<uid> holds each number). */
    const fWrites = [];
    let fno = Number(shop.get('fno')) || 0;
    if (!fno && txs.some(t => t.status === 'completed' && txUnits(t).some(u => u.p === 'founder'))) {
      const [counter, mine] = await tx.getAll(db.doc('shopMeta/founders'), db.doc('shopFounderNo/' + uid));
      if (mine.exists) fno = Number(mine.get('n')) || 0;
      else {
        let last = counter.exists ? Number(counter.get('last')) || 0 : 0;
        if (!counter.exists) {
          const seen = new Set();
          /* paid for on its own, or in a basket */
          const paidF = [...(await tx.get(db.collection('shopTx').where('product', '==', 'founder').where('status', '==', 'completed').orderBy('paid'))).docs,
            ...(await tx.get(db.collection('shopTx').where('products', 'array-contains', 'founder'))).docs.filter(t => t.get('product') === BASKET && t.get('status') === 'completed')]
            .sort((a, b) => (a.get('paid') || 0) - (b.get('paid') || 0));
          for (const t of paidF) {
            const u = t.get('uid');if (!u || seen.has(u)) continue;seen.add(u);last++;
            if (u === uid) fno = last;else fWrites.push([db.doc('shopFounderNo/' + u), { n: last, at: now0 }]);
          }
        }
        if (!fno) fno = ++last;
        fWrites.push([db.doc('shopFounderNo/' + uid), { n: fno, at: now0 }], [db.doc('shopMeta/founders'), { last }]);
      }
    }
    const comp = compDoc.exists ? { at: compDoc.get('at'), until: compDoc.get('until') } : null;
    const prizes = prizeDoc.exists ? Object.values(prizeDoc.get('m') || {}).map(Number) : [];
    const shortPrizes = prizeDoc.exists ? Object.values(prizeDoc.get('d3') || {}).map(Number) : [];
    const weekPrizes = prizeDoc.exists ? Object.values(prizeDoc.get('d7') || {}).map(Number) : [];
    const fivePrizes = prizeDoc.exists ? Object.values(prizeDoc.get('d5') || {}).map(Number) : [];
    /* the free packs won: the ones chosen, and how many are still to be */
    const wonPacks = prizeDoc.exists ? Object.values(prizeDoc.get('pk') || {}).filter(x => x && Number(x.at) > 0) : [], won = Object.fromEntries(wonPacks.filter(x => x.p).map(x => [x.p, Number(x.t) || 0]));
    const fgift = fgDoc.exists ? { p: fgDoc.get('p'), at: Number(fgDoc.get('at')) || 0 } : null;
    const xgift = xgDoc.exists ? { p: xgDoc.get('p'), at: Number(xgDoc.get('at')) || 0 } : null;
    const grants = grantDoc.exists ? Object.fromEntries(Object.entries(grantDoc.get('p') || {}).map(([p, g]) => [p, Number(g && g.at) || 0])) : {};
    const set = setDoc.exists ? setDoc.get('p') || {} : {};
    const now = clock(cfg), picks = shop.get('picks') || {}, cases = shop.get('cases') || {}, packs = shop.get('packs') || {}, facts = { txs, adjs, subs: subMap, picks, packs, cases, now, comp, prizes, shortPrizes, fivePrizes, weekPrizes, fgift, xgift, set, grants, won };
    /* One Month at the Chancery: the Founder's Package's thirty days, given once per founder (shopPrize fd: when; fdr: 1 for
       a founder who bought before they were part of it) once an admin has switched them on (shopMeta/fdays on, Admin ›
       Shop: functions/admin.js founderDays, with its dry run). Kept by the key, so a webhook retried or a settle run twice
       gives nothing more; fdu: the founder chose to move their next payment instead (step fduse) */
    let fd = prizeDoc.exists ? Number(prizeDoc.get('fd')) || 0 : 0, fdr = prizeDoc.exists ? Number(prizeDoc.get('fdr')) || 0 : 0, fdNew = false;
    const fdu = prizeDoc.exists && prizeDoc.get('fdu') && typeof prizeDoc.get('fdu') === 'object' ? prizeDoc.get('fdu') : null;
    let e = entitlement({ ...facts, founderDays: fd ? { at: fd, use: fdu } : null });
    if (!fd && e.owns.founder && fdSwitch.exists && fdSwitch.get('on') === true) {
      fd = now; fdr = e.owns.founder < (Number(fdSwitch.get('at')) || now) ? 1 : 0; fdNew = true;
      e = entitlement({ ...facts, founderDays: { at: fd, use: fdu } });
    }
    /* who gave what: the giving nation's name, as it is now */
    const from = [...new Set(e.gifts.map(g => g.from))], names = from.length ? Object.fromEntries((await tx.getAll(...from.map(u => db.doc('nations/' + u)))).map(s => [s.id, String(s.get('name') || '').slice(0, 60)])) : {};
    const reg = (nation.exists && nation.get('reg')) || shop.get('reg') || '';
    /* a checkout opened in the last two hours and not yet paid: "awaiting confirmation" on every device */
    const pend = Object.fromEntries(Object.entries(shop.get('pend') || {}).filter(([p, t]) => now - t < 2 * 3600000 && !(CLUB.includes(p) ? e.vip && e.vip.until > now : passKey(p) ? e.pass[passKey(p)] : e.owns[p])));
    const doc = { v: 1, owns: e.owns, picks, pend, notes: e.notes.slice(-10), reg, at: now, gv: GRANTS_V };
    /* Chancery Cases decided (step case): kept like the picks */
    if (cases && typeof cases === 'object' && Object.keys(cases).length) doc.cases = cases;
    /* the packs chosen for paid months of the Club (step cpack) */
    if (packs && typeof packs === 'object' && Object.keys(packs).length) doc.packs = packs;
    /* the Club's rewards at Par Pari's rank-ups (docs/par-pari.md › Club rewards at every rank-up): prc the ranks opened, which
       only grow, a season at a time (joining opens every rank already reached), and cr when the account was a member who
       opens them. Their pieces are in the finery like a pack's */
    const rank = ladder.exists ? ppRecord(ppLapisUp(ladder.data())) : null, had = ppRungs(shop.get('prc'));
    /* a Season Pass opens them for its own season (pass {season: when paid}). passb: how many ranks were open before each
       pass; when a pass's money goes back, that season's rewards return to it, unless the Club opens them itself */
    const passb = { ...(shop.get('passb') || {}) }, back = Object.keys(passb).filter(k => !e.pass[k]).map(Number);
    for (const k of Object.keys(e.pass)) if (!Number.isInteger(passb[k])) passb[k] = Math.max(had[k], rank ? rank.rc[k] : 0);
    const prc = ppClubRise(rank ? rank.rr : [], had.map((v, i) => back.includes(i) ? Math.min(v, passb[i]) : Math.max(v, rank ? rank.rc[i] : 0)), clubRuns(e.cr, e.pass), now), worn = [...new Set([...e.cosmetics, ...ppClubIds(prc)])];
    if (prc.some(Boolean)) doc.prc = prc;
    if (e.vip) doc.cr = e.cr.slice(-6);
    for (const k of back) delete passb[k];
    if (Object.keys(e.pass).length) { doc.pass = e.pass; doc.passb = passb; }
    /* the Signature Set: how many packs it brings (n) and the ones chosen (p) */
    if (e.set) doc.set = e.set;
    if (fno) doc.fno = fno;
    if (fgift && FOUNDER_GIFT.packs.includes(fgift.p)) doc.fg = fgift.p;
    if (xgift && GRANTABLE.includes(xgift.p)) doc.xg = xgift.p;
    const toChoose = wonPacks.filter(x => !x.p).length;
    if (toChoose) doc.pw = toChoose;
    if (e.fdays) doc.fd = { ...e.fdays, ...(fdr ? { r: 1 } : {}) };
    if (Object.keys(e.granted).length) doc.ag = e.granted;
    const agl = grantDoc.exists ? grantNotes(grantDoc.get('n')) : [];
    if (agl.length) doc.agl = agl;
    const founder = !!e.owns.founder && fno > 0;
    if (e.gifts.length) doc.gifts = e.gifts.map(g => ({ p: g.p, name: names[g.from] || '', at: g.t, txn: g.txn }));
    if (e.vip) doc.vip = e.vip;
    /* the seal the player chose to show stays chosen, and so does none ('') once chosen; the games show it only while it
       is held (by cl's figures). One who has chosen nothing shows the best seal it holds (cl d: the games work the best
       out again as its months pass, so the wax seal becomes brass at three months without a notification) */
    const chosen = shop.get('seal'), picked = chosen === '' || (typeof chosen === 'string' && Object.hasOwn(SEALS, chosen));
    const seal = picked ? chosen : e.vip ? sealBest(e.vip, now) : '';
    if (picked) doc.seal = chosen;
    doc.sv = SEAL_V;
    /* the nation's own arms stand in the wax (the games draw them from its record), unless the player prefers the quill */
    if (shop.get('sealq') === true) doc.sealq = true;
    const cl = seal && e.vip ? { s: seal, u: e.vip.until, m: e.vip.m, f: e.vip.f, ...(picked ? {} : { d: 1 }), ...(doc.sealq ? { q: 1 } : {}) } : null;
    /* boxed classified advertisements in the region's newspaper, a Club perk: once the player chooses them (step adbox),
       finery bx says until when the membership runs, and the games box their advertisements placed before then */
    if (shop.get('adbox') === true) doc.adbox = true;
    const bx = doc.adbox && e.vip ? e.vip.until : 0;
    /* renewals reported before their subscription was known to be this player's */
    for (const s of txDocs.values()) if (s.get('uid') !== uid) tx.update(s.ref, { uid });
    for (const [ref, v] of fWrites) tx.set(ref, v);
    if (fdNew) tx.set(db.doc('shopPrize/' + uid), { fd, ...(fdr ? { fdr: 1 } : {}) }, { merge: true });
    tx.set(shopRef, doc);
    if (worn.length || cl || bx) tx.set(finRef, { c: worn, reg, ...(cl ? { cl } : {}), ...(bx ? { bx } : {}), ...(founder ? { fno } : {}) }); else tx.delete(finRef);
    /* a Par Pari card back, or a win's scene, that came with a pack or a Club reward no longer held (a refund): off its
       cards too; and the ranks whose Club reward is open, on the ladder record as well (its marks and the page read them there) */
    const cd = ladder.exists ? ladder.get('cd') || {} : {}, off = { ...(cd.w && !worn.includes('pb-' + cd.w) ? { 'cd.w': FieldValue.delete() } : {}), ...(cd.a && !worn.includes('pa-' + cd.a) ? { 'cd.a': FieldValue.delete() } : {}),
      ...(rank && prc.some((v, i) => v !== rank.rc[i]) ? { rc: prc } : {}) };
    if (Object.keys(off).length) tx.update(ladder.ref, off);
    /* the Founders' Wall in every museum: the founding nations, by number (the name as it was when last settled) */
    const wall = db.doc('founders/' + uid);
    if (founder) tx.set(wall, { no: fno, n: String((nation.exists && nation.get('name')) || '').slice(0, 60), reg, at: e.owns.founder });
    else tx.delete(wall);
    return { e, txDocs, subMap };
  });
  /* refunds and cancellations the rules call for, each asked once: a whole transaction, or a basket's lines, all of one
     transaction's in one request (Paddle takes no other refund on a transaction while one awaits its approval) */
  const byTxn = new Map();
  for (const r of e.refunds) byTxn.set(r.txn, [...(byTxn.get(r.txn) || []), r]);
  for (const [txn, rs] of byTxn) {
    const s = txDocs.get(txn);
    if (!s || s.get('refundAsked')) continue;
    const whole = rs.find(r => !r.item);
    if (whole) {
      await api(cfg, 'POST', '/adjustments', { action: 'refund', type: 'full', transaction_id: txn, reason: REASON[whole.why] || REASON.duplicate });
      await s.ref.update({ refundAsked: Date.now(), refundWhy: whole.why });
      continue;
    }
    const asked = s.get('refundItems') || {}, lines = rs.filter(r => /^txnitm_[a-z0-9]{8,64}$/.test(r.item) && !asked[r.item]);
    if (!lines.length) continue;
    await api(cfg, 'POST', '/adjustments', { action: 'refund', type: 'partial', transaction_id: txn, reason: REASON[lines[0].why] || REASON.duplicate,
      items: lines.map(r => ({ item_id: r.item, type: 'full' })) });
    await s.ref.update(Object.fromEntries(lines.map(r => ['refundItems.' + r.item, { at: Date.now(), why: r.why, p: r.p || '' }])));
  }
  for (const c of e.cancels) {
    if (subMap[c.sub]?.cancelAsked) continue;
    await api(cfg, 'POST', '/subscriptions/' + c.sub + '/cancel', { effective_from: 'immediately' });
    await db.doc('shopSubs/' + c.sub).update({ cancelAsked: Date.now(), dup: true });
  }
  return e;
}

/* Is a rank's Club reward still closed that this member, or holder of the season's pass, has reached (settle opens it)? */
async function clubBehind(db, uid, shop, now) {
  if (shop.get('vip') && !Array.isArray(shop.get('cr'))) return true;
  const s = await db.doc('ppLadder/' + uid).get(), had = ppRungs(shop.get('prc'));
  return s.exists && ppClubRise(ppRecord(ppLapisUp(s.data())).rr, had, clubRuns(shop.get('cr'), shop.get('pass')), now).some((v, i) => v !== had[i]);
}

/* ───────── the player's requests ───────── */
async function pace(uid, field, gap, max) {
  const db = getFirestore(), ref = db.doc('shopLimits/' + uid), now = Date.now();
  await db.runTransaction(async tx => {
    const s = await tx.get(ref), d = s.exists ? s.data() : {};
    if (field === 'r' || field === 's' || field === 'l' || field === 'i') {
      if (now - (d[field] || 0) < gap) throw new HttpsError('resource-exhausted', field === 's' ? 'Changed a moment ago. Try again in a few seconds.' : 'Checked a moment ago. Try again in a few seconds.');
      tx.set(ref, { [field]: now }, { merge: true });
    } else {
      const fresh = now - (d.at || 0) < 3600000, n = fresh ? d.n || 0 : 0;
      if (n >= max) throw new HttpsError('resource-exhausted', 'Too many checkouts opened this hour. Try again later.');
      tx.set(ref, { n: n + 1, at: fresh ? d.at : now }, { merge: true });
    }
  });
}
function liveSub(vip) { return vip && ['active', 'past_due', 'trialing', 'paused'].includes(vip.status); }

/* a gift: to another player's nation, a week old at least, that does not own it already (a gifted month of the Club:
   not while the nation pays for the Club itself) */
async function giftCheck(uid, to, product, now) {
  if (!/^[A-Za-z0-9]{10,64}$/.test(to)) throw new HttpsError('invalid-argument', 'Choose a nation to give it to.');
  if (to === uid) refuse('gift_self', 'A gift goes to another nation. To buy it for yourself, use the button above.');
  const db = getFirestore(), [nation, shop] = await db.getAll(db.doc('nations/' + to), db.doc('shop/' + to));
  if (!nation.exists) refuse('gift_unknown', 'That nation cannot receive gifts.');
  /* the record itself is kept as JSON beside a few headline fields (src/shim.js encode) */
  let rec = {};
  try { rec = JSON.parse(nationText(nation) || '{}') || {}; } catch { rec = {}; }
  const founded = Number(rec.founded) || 0;
  if (!founded || now - founded < 7 * DAY) refuse('gift_new', 'Gifts go to nations founded at least a week ago.');
  if (CATALOGUE.products[product].kind === 'once' && ((shop.get('owns') || {})[product] || includedIn(product, shop.get('owns') || {}))) refuse('gift_owned', 'That nation already owns it.');
  if (product === SET) { const o = shop.get('owns') || {}; if (setPacks(now).filter(p => !o[p] && !includedIn(p, o)).length < setPicks({ ...o, [SET]: 1 })) refuse('gift_owned', 'That nation already has nearly every pack in the Shop, so there are too few left to choose with it.'); }
  if (CATALOGUE.products[product].kind === 'giftmonth' && liveSub(shop.get('vip'))) refuse('gift_member', 'That nation already pays for The Chancery Club, so a gifted month would add nothing yet.');
}

/* saved payment methods (Paddle's "save my details for next time", on since 4 Dec 2026): a returning buyer's checkout opens
   with a token for their Paddle customer, so a card they saved shows ready to use. Paddle wants the transaction to be that
   customer's; any trouble getting one leaves the checkout as it always was. Tokens are short-lived and never stored. */
async function authToken(cfg, ctm, t) {
  if (!isId(ctm, 'ctm') || !t || t.customer_id !== ctm) return '';
  try {
    const r = await api(cfg, 'POST', '/customers/' + ctm + '/auth-token');
    const v = r && r.customer_auth_token;
    return typeof v === 'string' && v.length < 2000 && /^[\w.\-]+$/.test(v) ? v : '';
  } catch (e) { console.error('paddle auth token', e.message); return ''; }
}

/* A guest has no sign-in, so it gives an email address before it buys: Paddle's receipt goes there, and it is how the team
   finds the purchase again if the guest nation is lost. It is not checked and proves nothing: it never opens anything
   Paddle keeps for that address (bindCustomer). '' for a Registered Nation, whose sign-in does all this. */
function guestMail(who, d) {
  if (who.registered) return '';
  const e = typeof d.email === 'string' ? d.email.trim() : '';
  if (!e) refuse('email_required', 'Enter your email address to buy as a guest. Nothing was charged.');
  if (!validEmail(e)) refuse('email_invalid', 'That does not look like an email address. Check it and try again. Nothing was charged.');
  return e;
}
const keepMail = (uid, e, now) => e ? getFirestore().doc('shopMail/' + uid).set({ e, at: now }) : null;

/* the Par Pari Season Pass: a season's name; the product a "checkout was opened" key names (pppass1) as its season, or 0; the
   Club opens this season's rewards already, and will to its end; and why a season's pass cannot be bought now */
const seasonName = k => 'Season ' + (['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][k] || k);
const dayName = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const passKey = p => PASS && p.startsWith(PASS) ? Number(p.slice(PASS.length)) || 0 : 0;
function passCovered(shop, k, now) {
  const vip = shop.get('vip'), end = ppSeasonEnd(k) - 1, cr = Array.isArray(shop.get('cr')) ? shop.get('cr') : [];
  return cr.some(r => r.s <= end && r.e > end) || !!(vip && vip.renews > 0 && cr.some(r => r.s <= now && now < r.e));
}
function passClosed(k, now) {
  const next = passNext(now), on = passSeasons(now);
  if (Number.isInteger(k) && k > 0 && now >= ppSeasonEnd(k)) refuse('sale_ended', `${seasonName(k)} is over, so its pass is no longer on sale.`);
  if (Number.isInteger(k) && k > 0 && k === next) refuse('not_yet', `The pass for ${seasonName(k)} goes on sale on ${dayName(passFrom(k))}.`);
  if (on.length) throw new HttpsError('invalid-argument', 'Choose which season the pass is for.');
  refuse('not_yet', next ? `The pass for ${seasonName(next)} goes on sale on ${dayName(passFrom(next))}.` : 'No season’s pass is on sale at the moment.');
}

async function checkout(cfg, who, d) {
  const db = getFirestore(), uid = who.uid, product = d.product;
  if (!PRODUCTS.includes(product)) throw new HttpsError('invalid-argument', 'Unknown product.');
  if (!cfg.prices[product]) refuse('not_on_sale', 'That is not on sale yet.');
  const P = CATALOGUE.products[product], to = typeof d.to === 'string' ? d.to : '', club = CLUB.includes(product);
  if (P.giftOnly && !to) throw new HttpsError('invalid-argument', 'Choose a nation to give it to.');
  if (to && !GIFTABLE.includes(product)) throw new HttpsError('invalid-argument', 'That cannot be given as a gift.');
  /* a Season Pass is for one season, while its pass is on sale */
  const season = product === PASS ? d.season : 0;
  if (product === PASS && !passSeasons(clock(cfg)).includes(season)) passClosed(season, clock(cfg));
  /* a product sold for a while (the catalogue's until), as the Black Friday Pack: no checkout opens after its end */
  if (product !== 'founder' && P0until(product) && clock(cfg) >= P0until(product)) refuse('sale_ended', `${CATALOGUE.products[product].name} is no longer on sale.`);
  if (P0from(product) && clock(cfg) < P0from(product)) refuse('not_yet', `${CATALOGUE.products[product].name} goes on sale on ${fromDay(product)}.`);
  if (product === 'founder' && clock(cfg) >= FOUNDER_CUTOFF) refuse('sale_ended', 'The Founder’s Package is no longer on sale. The sale ended on 1 February 2027 at 23:59:59 UTC.');
  /* the Club renews every month: it needs a sign-in to manage it with */
  const mail = club ? '' : guestMail(who, d);
  await db.runTransaction(tx => eligibility(tx, who, { linked: club }));
  if (to) await giftCheck(uid, to, product, clock(cfg));
  const [shop, acct, open] = await Promise.all([db.doc('shop/' + uid).get(), db.doc('shopAcct/' + uid).get(), db.collection('shopCheckouts').where('uid', '==', uid).get()]);
  const owns = shop.get('owns') || {}, vip = shop.get('vip'), now = clock(cfg), sk = saleKey([product], now), ctm = who.registered ? acct.get('ctm') : '', guest = mail ? { email: mail } : {};
  /* "a checkout was opened" is kept by product, a pass's by its season too */
  const pk = season ? product + season : product;
  if (season && (shop.get('pass') || {})[season]) refuse('owned', `You already hold the pass for ${seasonName(season)}.`);
  /* a member whose Club opens the season's rewards anyway pays for nothing twice */
  if (season && passCovered(shop, season, now)) refuse('pass_member', `Your Chancery Club membership already opens the Club’s rewards of ${seasonName(season)}.`);
  if (product === SET && !to && setPacks(now, p => !!cfg.prices[p]).filter(p => !owns[p] && !includedIn(p, owns)).length < setPicks({ ...owns, [SET]: 1 })) refuse('set_few', 'You already have nearly every pack in the Shop, so there are too few left to choose with it.');
  if (!to) {
    if (!club && owns[product]) refuse('owned', 'You already own this.');
    if (!club && includedIn(product, owns)) refuse('owned', `Your ${includerOf(product, owns)} already includes it.`);
    if (club && liveSub(vip)) vip.status === 'past_due'
      ? refuse('vip_past_due', 'Your last membership payment did not go through. Update the payment method under Manage subscription to carry on.')
      : vip.status === 'paused' ? refuse('vip_paused', 'Your membership is paused. Come back from the Shop, under The Chancery Club, rather than joining again.')
      : refuse('vip_active', 'You are already a member of The Chancery Club. Manage your membership from the Shop.');
    /* the founder's days running (Club idea 1, Stay a member): joining now banks only the days left, which then move the
       next payment on (step fduse), so no day is paid for twice */
    if (club && vip && vip.until > now && vip.plan !== 'founder') refuse('vip_paid', 'Your membership is paid until ' + new Date(vip.until).toUTCString() + '. You can join again once it ends.');
  }
  /* the same checkout again (for the same nation), while Paddle still holds it open */
  const mine = open.docs.filter(s => s.get('product') === product && (s.get('to') || '') === to && (Number(s.get('season')) || 0) === season && s.get('env') === cfg.env && (s.get('sale') || '') === sk && now - s.get('at') < 20 * 3600000).sort((a, b) => b.get('at') - a.get('at'))[0];
  if (mine) {
    const t = await asked(() => api(cfg, 'GET', '/transactions/' + mine.id));
    if (t && (t.status === 'draft' || t.status === 'ready')) {
      if (!to) await db.doc('shop/' + uid).set({ pend: { [pk]: now } }, { merge: true });
      await keepMail(uid, mail, now);
      const auth = await authToken(cfg, ctm, t);
      return { txn: mine.id, env: cfg.env, token: cfg.token, gift: !!to, ...(auth ? { auth } : {}), ...guest };
    }
    if (t && t.status === 'completed') { const owner = await ingestTx(cfg, t); if (owner) await settle(cfg, owner); return { done: true, gift: !!to }; }
  }
  await pace(uid, 'n', 0, 12);
  const price = [].concat(cfg.prices[product])[0];
  const body = { items: [{ price_id: price, quantity: 1 }], custom_data: to ? { uid, product, to } : season ? { uid, product, season } : { uid, product }, collection_mode: 'automatic' };
  const disc = saleDiscount([product], [price], now);if (disc) body.discount = disc;
  if (isId(ctm, 'ctm')) body.customer_id = ctm;
  const t = await asked(() => api(cfg, 'POST', '/transactions', body));
  if (!t || !isId(t.id, 'txn')) refuse('shop_unavailable', 'The payment service did not answer. Nothing was charged. Try again in a minute.');
  await db.doc('shopCheckouts/' + t.id).set({ uid, product, at: now, env: cfg.env, price, ...(to ? { to } : {}), ...(season ? { season } : {}), ...(disc ? { sale: sk } : {}), ...(mail ? { guest: 1 } : {}) });
  await keepMail(uid, mail, now);
  /* "a checkout was opened" is for the buyer's own purchases; a gift shows as sent once paid */
  if (!to) await db.doc('shop/' + uid).set({ pend: { [pk]: now } }, { merge: true });
  const auth = await authToken(cfg, ctm, t);
  return { txn: t.id, env: cfg.env, token: cfg.token, gift: !!to, ...(auth ? { auth } : {}), ...guest };
}

/* a basket: several one-off products for the caller's own nation, paid together in one checkout. Each is checked as it
   would be bought on its own (on sale, not owned, not included in something owned); a gift and the Chancery Club are
   bought on their own. Paddle keeps one line per product, so a line can be refunded without the rest (settle). */
async function basket(cfg, who, d) {
  const db = getFirestore(), uid = who.uid, list = d.products;
  if (!list.length || list.length > BASKET_MAX || list.some(p => typeof p !== 'string' || !PRODUCTS.includes(p)) || new Set(list).size !== list.length)
    throw new HttpsError('invalid-argument', 'Unknown product.');
  if (typeof d.to === 'string' && d.to) throw new HttpsError('invalid-argument', 'A gift is paid for on its own, not in a basket.');
  /* one product is an ordinary checkout, which a second tab with the same product then shares */
  if (list.length === 1) return { ...await checkout(cfg, who, { product: list[0], email: d.email }), products: list };
  const products = [...list].sort((a, b) => PRODUCTS.indexOf(a) - PRODUCTS.indexOf(b)), name = p => CATALOGUE.products[p].name, now = clock(cfg);
  for (const p of products) {
    if (!BASKETABLE.includes(p)) refuse('basket_alone', `${name(p)} is bought on its own, not in a basket.`);
    if (!cfg.prices[p]) refuse('not_on_sale', `${name(p)} is not on sale yet. Take it out of your basket.`);
    if (p !== 'founder' && P0until(p) && now >= P0until(p)) refuse('sale_ended', `${name(p)} is no longer on sale. Take it out of your basket.`);
    if (P0from(p) && now < P0from(p)) refuse('not_yet', `${name(p)} goes on sale on ${fromDay(p)}. Take it out of your basket.`);
    if (p === 'founder' && now >= FOUNDER_CUTOFF) refuse('sale_ended', 'The Founder’s Package is no longer on sale. The sale ended on 1 February 2027 at 23:59:59 UTC.');
  }
  /* the Founder's Package includes the Card Pack: both in one basket would pay for the card pack twice */
  for (const p of products) for (const q of products) if (p !== q && (CATALOGUE.products[q].includes || []).includes(p))
    refuse('basket_included', `The ${name(q)} already includes the ${name(p)}. Take the ${name(p)} out of your basket.`);
  const mail = guestMail(who, d);
  await db.runTransaction(tx => eligibility(tx, who, { linked: false }));
  const [shop, acct, open] = await Promise.all([db.doc('shop/' + uid).get(), db.doc('shopAcct/' + uid).get(), db.collection('shopCheckouts').where('uid', '==', uid).get()]);
  const owns = shop.get('owns') || {}, ctm = who.registered ? acct.get('ctm') : '', guest = mail ? { email: mail } : {};
  for (const p of products) {
    if (owns[p]) refuse('owned', `You already own the ${name(p)}. Take it out of your basket.`);
    if (includedIn(p, owns)) refuse('owned', `Your ${includerOf(p, owns)} already includes the ${name(p)}. Take it out of your basket.`);
  }
  /* one discount: the sale's or the basket's, whichever takes more off (shop-core.js, checkoutDiscount) */
  const prices = products.map(p => [].concat(cfg.prices[p])[0]), { discount: disc, key: sk } = checkoutDiscount(products, prices, now);
  /* "a checkout was opened", for each product in it */
  const pend = Object.fromEntries(products.map(p => [p, now])), key = products.join(',');
  /* the same basket again, while Paddle still holds its checkout open */
  const mine = open.docs.filter(s => s.get('product') === BASKET && [].concat(s.get('products') || []).join(',') === key && s.get('env') === cfg.env && (s.get('sale') || '') === sk && now - s.get('at') < 20 * 3600000).sort((a, b) => b.get('at') - a.get('at'))[0];
  if (mine) {
    const t = await asked(() => api(cfg, 'GET', '/transactions/' + mine.id));
    if (t && (t.status === 'draft' || t.status === 'ready')) {
      await db.doc('shop/' + uid).set({ pend }, { merge: true });
      await keepMail(uid, mail, now);
      const auth = await authToken(cfg, ctm, t);
      return { txn: mine.id, env: cfg.env, token: cfg.token, products, ...(auth ? { auth } : {}), ...guest };
    }
    if (t && t.status === 'completed') { const owner = await ingestTx(cfg, t); if (owner) await settle(cfg, owner); return { done: true, products }; }
  }
  await pace(uid, 'n', 0, 12);
  const body = { items: prices.map(price_id => ({ price_id, quantity: 1 })), custom_data: { uid, product: BASKET, products }, collection_mode: 'automatic' };
  if (disc) body.discount = disc;
  if (isId(ctm, 'ctm')) body.customer_id = ctm;
  const t = await asked(() => api(cfg, 'POST', '/transactions', body));
  if (!t || !isId(t.id, 'txn')) refuse('shop_unavailable', 'The payment service did not answer. Nothing was charged. Try again in a minute.');
  await db.doc('shopCheckouts/' + t.id).set({ uid, product: BASKET, products, prices, at: now, env: cfg.env, ...(disc ? { sale: sk } : {}), ...(mail ? { guest: 1 } : {}) });
  await keepMail(uid, mail, now);
  await db.doc('shop/' + uid).set({ pend }, { merge: true });
  const auth = await authToken(cfg, ctm, t);
  return { txn: t.id, env: cfg.env, token: cfg.token, products, ...(auth ? { auth } : {}), ...guest };
}

async function refresh(cfg, uid) {
  const db = getFirestore();
  await pace(uid, 'r', 15000);
  const [cks, subs, done] = await Promise.all([
    db.collection('shopCheckouts').where('uid', '==', uid).get(), db.collection('shopSubs').where('uid', '==', uid).get(), db.collection('shopTx').where('uid', '==', uid).get()]);
  const have = new Set(done.docs.map(s => s.id)), now = clock(cfg), taken = new Set(), others = new Set();
  await asked(async () => {
    for (const s of cks.docs) if (!have.has(s.id) && s.get('env') === cfg.env && now - s.get('at') < 7 * DAY) {
      const t = await api(cfg, 'GET', '/transactions/' + s.id);
      if (t && t.status === 'completed') { const o = await ingestTx(cfg, t); have.add(s.id); if (o && o !== uid) others.add(o); }
      else if (t && ['paid', 'billed', 'past_due'].includes(t.status)) for (const p of [].concat(s.get('products') || s.get('product'))) taken.add(s.get('season') ? p + s.get('season') : p);
    }
    for (const s of subs.docs) {
      const sub = await api(cfg, 'GET', '/subscriptions/' + s.id);
      if (sub) await ingestSub(cfg, sub, Date.parse(sub.updated_at) || 0);
      for (const t of await api(cfg, 'GET', '/transactions?subscription_id=' + s.id + '&status=completed&per_page=50') || []) { await ingestTx(cfg, t); have.add(t.id); }
    }
    const ids = [...have].slice(-50);
    for (let i = 0; i < ids.length; i += 25)
      for (const a of await api(cfg, 'GET', '/adjustments?transaction_id=' + ids.slice(i, i + 25).join(',') + '&per_page=50') || [])
        await ingestAdj(cfg, a, Date.parse(a.updated_at) || 0);
  });
  /* a checkout closed without paying waits no longer, on any device: only a payment Paddle has taken and not yet
     completed keeps "a checkout was opened" up (a completed one becomes owned, which settle clears it for) */
  const ref = db.doc('shop/' + uid), drop = Object.keys((await ref.get()).get('pend') || {}).filter(p => !taken.has(p));
  if (drop.length) await ref.set({ pend: Object.fromEntries(drop.map(p => [p, FieldValue.delete()])) }, { merge: true });
  if (have.size || subs.size) await asked(() => settle(cfg, uid));
  for (const o of others) await asked(() => settle(cfg, o));
  return { ok: true };
}

async function portal(cfg, uid) {
  const db = getFirestore(), ctm = (await db.doc('shopAcct/' + uid).get()).get('ctm');
  if (!isId(ctm, 'ctm')) refuse('no_customer', 'There is nothing to manage yet.');
  const subs = (await db.collection('shopSubs').where('uid', '==', uid).get()).docs.filter(s => s.get('status') !== 'canceled').map(s => s.id).slice(0, 25);
  const r = await asked(() => api(cfg, 'POST', '/customers/' + ctm + '/portal-sessions', subs.length ? { subscription_ids: subs } : {}));
  const https = v => typeof v === 'string' && /^https:\/\//.test(v) ? v : '', sub = r?.urls?.subscriptions?.[0];
  return { url: https(r?.urls?.general?.overview), cancel: https(sub?.cancel_subscription), payment: https(sub?.update_subscription_payment_method) };
}

/* takes back what the member set for the end of the paid month: a cancellation or a pause (Club idea 2), or ends a pause
   under way, which Paddle bills at once (a new month begins). Each subscription is asked of Paddle first: a pause begins
   without a notification this server is sent (subscription.paused is not among its events), so the stored record may be
   behind. */
async function resume(cfg, uid) {
  const db = getFirestore(), now = clock(cfg);
  const docs = (await db.collection('shopSubs').where('uid', '==', uid).get()).docs.filter(s => s.get('status') !== 'canceled' && !s.get('dup')
    && (s.get('cancelAt') > now || s.get('pauseAt') || s.get('status') === 'paused'));
  if (!docs.length) refuse('nothing_to_resume', 'Your membership is not set to end or pause.');
  let done = '';
  await asked(async () => {
    for (const s of docs) {
      const fresh = await api(cfg, 'GET', '/subscriptions/' + s.id);
      if (fresh) await ingestSub(cfg, fresh, Date.now());
      const f = fresh ? subFacts(fresh) : null;
      if (!f || f.status === 'canceled') continue;
      if (f.status === 'paused') {
        const sub = await api(cfg, 'POST', '/subscriptions/' + s.id + '/resume', { effective_from: 'immediately' });
        if (sub) await ingestSub(cfg, sub, Date.now() + 1);
        done = 'back';
      } else if (f.cancelAt || f.pauseAt) {
        const sub = await api(cfg, 'PATCH', '/subscriptions/' + s.id, { scheduled_change: null });
        if (sub) await ingestSub(cfg, sub, Date.now() + 1);
        done = done || (f.cancelAt ? 'kept' : 'unpaused');
      }
    }
  });
  if (!done) refuse('nothing_to_resume', 'Your membership is not set to end or pause.');
  /* a pause ended: Paddle's payment arrives as transaction.completed, and refresh fetches it if it is late */
  await settle(cfg, uid);
  return { ok: true, done };
}

/* Pause instead of cancel (Club idea 2 of 20 December 2026): a member whose subscription renews by itself (or is set to
   end) asks Paddle to pause it from the end of the paid month for one or two months, after which Paddle bills again and
   the membership carries on. Nothing is charged meanwhile; the months already counted, the seals and the picks stay. A
   cancellation set for the same day is taken back first, and put back if Paddle refuses the pause. */
export const PAUSE_MONTHS = [1, 2];
async function pause(cfg, uid, d) {
  const months = PAUSE_MONTHS.includes(d.months) ? d.months : 0;
  if (!months) throw new HttpsError('invalid-argument', 'Choose a pause of one or two months.');
  await pace(uid, 's', 2000);
  const db = getFirestore(), now = clock(cfg);
  const s = (await db.collection('shopSubs').where('uid', '==', uid).get()).docs
    .filter(x => ['active', 'past_due'].includes(x.get('status') || 'active') && !x.get('dup') && !x.get('closed'))
    .sort((a, b) => (Number(b.get('next')) || Number(b.get('cancelAt')) || 0) - (Number(a.get('next')) || Number(a.get('cancelAt')) || 0))[0];
  if (!s) refuse('nothing_to_pause', 'You have no paid membership to pause.');
  if (s.get('status') === 'past_due') refuse('vip_past_due', 'Your last membership payment did not go through. Update the payment method under Manage subscription first.');
  if (s.get('pauseAt')) refuse('pause_set', 'Your membership is already set to pause.');
  const per = s.get('period'), end = per && per.e > now ? per.e : Number(s.get('next')) || Number(s.get('cancelAt')) || 0;
  if (!(end > now)) refuse('pause_wait', 'Paddle has not said yet when your paid month ends. Try again in a minute.');
  const back = addMonths(end, months), cancelled = Number(s.get('cancelAt')) > now;
  try {
    if (cancelled) { const u = await api(cfg, 'PATCH', '/subscriptions/' + s.id, { scheduled_change: null }); if (u) await ingestSub(cfg, u, Date.now()); }
    const sub = await api(cfg, 'POST', '/subscriptions/' + s.id + '/pause', { effective_from: 'next_billing_period', resume_at: new Date(back).toISOString() });
    if (sub) await ingestSub(cfg, sub, Date.now() + 1);
  } catch (e) {
    if (cancelled) await api(cfg, 'POST', '/subscriptions/' + s.id + '/cancel', { effective_from: 'next_billing_period' }).then(u => u && ingestSub(cfg, u, Date.now() + 2)).catch(x => console.error('paddle re-cancel', x.message));
    if (!e.paddle) throw e;
    console.error('paddle pause', e.message);
    refuse('shop_unavailable', 'The payment service did not set the pause, so nothing changed. Try again in a minute.');
  }
  await s.ref.set({ pauseAsked: now, pauseMonths: months }, { merge: true });
  const e = await settle(cfg, uid);
  return { ok: true, pauseAt: end, resumeAt: back, vip: e.vip };
}

async function pick(cfg, uid, d) {
  const db = getFirestore(), key = d.key;
  if (!CLUB_IDS.includes(key)) throw new HttpsError('invalid-argument', 'Choose one of the Chancery Club’s cosmetics.');
  const ref = db.doc('shop/' + uid), fin = db.doc('finery/' + uid), now = clock(cfg);
  if (!clubReleased(now).includes(key)) refuse('not_yet', 'That piece joins the collection later. Choose one from the collection as it is now.');
  return db.runTransaction(async tx => {
    const [s, f] = await tx.getAll(ref, fin), picks = { ...(s.get('picks') || {}) }, vip = s.get('vip'), per = pickPeriod(vip, now, picks);
    if (!per) {
      const current = (vip && Array.isArray(vip.per) ? vip.per : []).some(p => p.s <= now && now < p.e);
      if (current) refuse('picked', 'You have already chosen this month’s cosmetic. The next choice comes with your next paid month.');
      refuse('vip_required', 'The monthly pick is for members of The Chancery Club.');
    }
    if (Object.values(picks).includes(key)) refuse('held', 'You already hold that one. Choose another.');
    picks[per.s] = key;
    tx.update(ref, { picks, at: now });
    perkTx(tx, uid, 'pick', now);
    /* merged: the seal's figures (cl) stay as they are */
    tx.set(fin, { c: [...new Set([...(f.get('c') || []), key])], reg: s.get('reg') || '' }, { merge: true });
    return { ok: true, key, period: per };
  });
}

/* the pack a paid month of the Club brings (shop-core.js, packPeriod): one on sale for good that the nation does not own. A
   choice stands: the same pack sent again (its answer was lost on the way) is answered as before. */
async function clubPack(cfg, uid, d) {
  const p = typeof d.p === 'string' ? d.p : '', now = clock(cfg), name = k => (CATALOGUE.products[k] && CATALOGUE.products[k].name) || 'pack';
  if (!clubPacks(now, k => !!cfg.prices[k]).includes(p)) throw new HttpsError('invalid-argument', 'Choose one of the packs on sale.');
  await pace(uid, 's', 2000);
  const db = getFirestore(), ref = db.doc('shop/' + uid), first = await ref.get();
  /* a record from before paid months were named (vip.per k) is worked out again first */
  if (first.get('vip') && (Number(first.get('sv')) || 1) < SEAL_V) await settle(cfg, uid);
  const month = await db.runTransaction(async tx => {
    const [s, use] = await tx.getAll(ref, db.doc('shopPerkUse/' + uid)), packs = { ...((s.exists && s.get('packs')) || {}) }, vip = s.get('vip'), owns = (s.exists && s.get('owns')) || {}, per = packPeriod(vip, now, packs);
    const had = Object.keys(packs).find(k => packs[k] && packs[k].p === p);
    if (had && owns[p]) return had;
    if (!per) {
      const cur = (vip && Array.isArray(vip.per) ? vip.per : []).find(x => x.k && x.s <= now && now < x.e);
      if (cur && packs[cur.k]) refuse('cpack_chosen', `You have already chosen this month’s pack: the ${name(packs[cur.k].p)}. The next choice comes with your next paid month.`);
      if (vip && now < vip.until) refuse('cpack_paid', 'A pack comes with each paid month of The Chancery Club, not with free days of it.');
      refuse('vip_required', 'A pack each month is for members of The Chancery Club.');
    }
    if (owns[p] || includedIn(p, owns)) refuse('owned', `You already own the ${name(p)}. Choose another pack.`);
    packs[per.k] = { p, t: now };
    tx.update(ref, { packs, at: now });
    perkTx(tx, uid, 'pack', now, use.exists ? Number(use.get('pack')) || 0 : 0);
    return per.k;
  });
  await settle(cfg, uid);
  return { ok: true, p, month };
}

/* the Chancery seal shown beside the nation's name, or none (''), or 'auto': the best held, as before any choice.
   Choosing one needs it to be held now; the games then show it while it is held, by the figures settle() publishes with
   it (finery cl). */
async function seal(cfg, uid, d) {
  /* what stands in it: the nation's arms, or the quill */
  if (typeof d.q === 'boolean') {
    await pace(uid, 's', 2000);
    await getFirestore().doc('shop/' + uid).set({ sealq: d.q ? true : FieldValue.delete() }, { merge: true });
    await settle(cfg, uid);
    await perkUse(uid, 'seal').catch(() => {});
    return { ok: true, q: d.q };
  }
  const auto = d.id === 'auto', id = !auto && typeof d.id === 'string' ? d.id : '';
  if (id && !Object.hasOwn(SEALS, id)) throw new HttpsError('invalid-argument', 'Choose one of the Chancery seals.');
  await pace(uid, 's', 2000);
  const db = getFirestore(), ref = db.doc('shop/' + uid);
  if (id) {
    let vip = (await ref.get()).get('vip');
    /* a record from before months were counted (vip.m) is worked out again first */
    if (vip && vip.m == null) vip = (await settle(cfg, uid)).vip;
    if (!sealHeld(id, vip, clock(cfg))) refuse('seal_locked', SEALS[id] ? `That seal comes with ${SEALS[id]} months of membership of the Chancery Club.` : 'The Chancery seal is for members of the Club.');
  }
  await ref.set({ seal: auto ? FieldValue.delete() : id }, { merge: true });
  await settle(cfg, uid);
  await perkUse(uid, 'seal').catch(() => {});
  return { ok: true, seal: auto ? 'auto' : id };
}

/* boxed advertisements in the newspaper on or off (see settle, bx): showing them tells other players this one is a
   member, so it is the player's choice, made the first time they place a boxed advertisement */
async function adbox(cfg, uid, d) {
  if (typeof d.on !== 'boolean') throw new HttpsError('invalid-argument', 'Choose whether to box your advertisements.');
  await pace(uid, 's', 2000);
  await getFirestore().doc('shop/' + uid).set({ adbox: d.on }, { merge: true });
  const e = await settle(cfg, uid);
  if (d.on) await perkUse(uid, 'adbox').catch(() => {});
  return { ok: true, adbox: d.on, until: e.vip ? e.vip.until : 0 };
}

/* the founders' thank-you gift: one of FOUNDER_GIFT's packs, chosen once by a holder of the Founder's Package before the
   offer ends, and owned while the package is (entitlement, fgift). A pack already owned cannot be chosen. */
async function founderGift(cfg, uid, d) {
  const p = typeof d.p === 'string' ? d.p : '', name = k => (CATALOGUE.products[k] && CATALOGUE.products[k].name) || 'pack';
  if (!FOUNDER_GIFT.packs.includes(p)) throw new HttpsError('invalid-argument', 'Choose one of the packs.');
  const now = clock(cfg);
  if (now >= FOUNDER_GIFT.until) refuse('fgift_ended', 'The founders’ thank-you gift has ended.');
  await pace(uid, 's', 2000);
  const db = getFirestore(), ref = db.doc('shopFGift/' + uid), shopRef = db.doc('shop/' + uid);
  await db.runTransaction(async tx => {
    const [g, s] = await tx.getAll(ref, shopRef), owns = s.get('owns') || {};
    if (g.exists) refuse('fgift_chosen', `You have already chosen your thank-you gift: the ${name(g.get('p'))}.`);
    if (!owns.founder) refuse('fgift_founders', 'The thank-you gift is for holders of the Founder’s Package.');
    if (owns[p]) refuse('owned', `You already own the ${name(p)}. Choose another pack.`);
    tx.set(ref, { p, at: now, reg: s.get('reg') || '', fno: Number(s.get('fno')) || 0 });
  });
  await settle(cfg, uid);
  return { ok: true, p };
}

/* the packs that come with the Signature Set: chosen by the nation that holds it, together or one at a time, from the packs
   on sale it does not own, and owned while the set is (entitlement, set). A choice stands: the same one sent again (its
   answer was lost on the way) is answered as before. */
async function setPick(cfg, uid, d) {
  const now = clock(cfg), want = [...new Set((Array.isArray(d.p) ? d.p : [d.p]).filter(p => typeof p === 'string'))], ok = setPacks(now, p => !!cfg.prices[p]), name = k => (CATALOGUE.products[k] && CATALOGUE.products[k].name) || 'pack';
  if (!want.length || want.length > 5 || want.some(p => !ok.includes(p))) throw new HttpsError('invalid-argument', 'Choose from the packs on sale.');
  await pace(uid, 's', 2000);
  const db = getFirestore(), ref = db.doc('shopSet/' + uid), shopRef = db.doc('shop/' + uid);
  await db.runTransaction(async tx => {
    const [g, s] = await tx.getAll(ref, shopRef), owns = (s.exists && s.get('owns')) || {}, had = g.exists ? g.get('p') || {} : {}, set = s.get('set') || { n: setPicks(owns), p: [] };
    if (!owns[SET]) refuse('set_none', `These packs come with the ${name(SET)}.`);
    const fresh = want.filter(p => !(had[p] && set.p.includes(p)));
    for (const p of fresh) if (owns[p] || includedIn(p, owns)) refuse('owned', `You already own the ${name(p)}. Choose another pack.`);
    const left = Math.max(0, set.n - set.p.length);
    if (fresh.length > left) refuse('set_full', left ? `You can choose ${left} more.` : `You have chosen all the packs that come with the ${name(SET)}.`);
    if (fresh.length) tx.set(ref, { p: Object.fromEntries(fresh.map((p, i) => [p, now + i])), reg: s.get('reg') || '' }, { merge: true });
  });
  const e = await settle(cfg, uid);
  return { ok: true, set: e.set || null };
}

/* the Christmas present: one pack on sale, chosen once by any nation, a guest's too, while it is offered. The same choice
   sent again (its answer was lost on the way) is answered as before; another one is refused. */
async function xmasGift(cfg, who, d) {
  const uid = who.uid, p = typeof d.p === 'string' ? d.p : '', now = clock(cfg), name = k => (CATALOGUE.products[k] && CATALOGUE.products[k].name) || 'pack';
  if (now < XMAS_GIFT.from) refuse('xgift_early', 'The label says: do not open until the 25th.');
  if (now >= XMAS_GIFT.until) refuse('xgift_ended', 'The Christmas present could be chosen until 7 January.');
  if (!xmasPacks(now).includes(p)) throw new HttpsError('invalid-argument', 'Choose one of the packs on sale.');
  const mail = guestMail(who, d);
  await pace(uid, 's', 2000);
  const db = getFirestore(), ref = db.doc('shopXGift/' + uid), shopRef = db.doc('shop/' + uid);
  await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const [g, s, nat] = await tx.getAll(ref, shopRef, db.doc('nations/' + uid)), owns = (s.exists && s.get('owns')) || {};
    if (g.exists) { if (g.get('p') === p) return; refuse('xgift_chosen', `You have already chosen your Christmas present: the ${name(g.get('p'))}.`); }
    if (owns[p] || includedIn(p, owns)) refuse('owned', `You already own the ${name(p)}. Choose another pack.`);
    /* what it had already, for the team's count of who chooses what (admin portal, Shop statistics) */
    const v = s.exists && s.get('vip');
    tx.set(ref, { p, at: now, reg: (nat.exists && nat.get('reg')) || '', own: Object.keys(owns).sort(), ...(v && v.until > now ? { vip: 1 } : {}), ...(mail ? { g: 1 } : {}) });
    if (mail) tx.set(db.doc('shopMail/' + uid), { e: mail, at: now });
  });
  await settle(cfg, uid);
  return { ok: true, p };
}

/* a free pack won in the game (shopPrize/{uid} pk, grantPrizePack): the winner chooses one pack on sale it does not own.
   There is no last day for it: a nation that owns every pack waits for the next one. The same choice sent again (its answer
   was lost on the way) is answered as before. */
async function prizePack(cfg, who, d) {
  const uid = who.uid, p = typeof d.p === 'string' ? d.p : '', now = clock(cfg), name = k => (CATALOGUE.products[k] && CATALOGUE.products[k].name) || 'pack';
  if (!xmasPacks(now).includes(p)) throw new HttpsError('invalid-argument', 'Choose one of the packs on sale.');
  const mail = guestMail(who, d);
  await pace(uid, 's', 2000);
  const db = getFirestore(), ref = db.doc('shopPrize/' + uid), shopRef = db.doc('shop/' + uid);
  await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const [g, s] = await tx.getAll(ref, shopRef), owns = (s.exists && s.get('owns')) || {};
    const pk = Object.entries((g.exists && g.get('pk')) || {}).filter(([, x]) => x && Number(x.at) > 0).sort((a, b) => a[1].at - b[1].at), open = pk.find(([, x]) => !x.p);
    if (pk.some(([, x]) => x.p === p)) return;
    if (!open) refuse('prize_none', pk.length ? `You have already chosen your free pack: the ${name(pk[pk.length - 1][1].p)}.` : 'You have no free pack to choose.');
    if (owns[p] || includedIn(p, owns)) refuse('owned', `You already own the ${name(p)}. Choose another pack.`);
    tx.set(ref, { pk: { [open[0]]: { p, t: now } } }, { merge: true });
    if (mail) tx.set(db.doc('shopMail/' + uid), { e: mail, at: now });
  });
  await settle(cfg, uid);
  return { ok: true, p };
}

/* before the account is deleted (src/shim.js, doDelete): no subscription may go on billing an account that is gone */
async function closing(cfg, uid) {
  const db = getFirestore();
  for (const s of (await db.collection('shopSubs').where('uid', '==', uid).get()).docs)
    if (s.get('status') !== 'canceled' && !s.get('closed')) {
      await asked(() => api(cfg, 'POST', '/subscriptions/' + s.id + '/cancel', { effective_from: 'immediately' }));
      await s.ref.update({ closed: Date.now() });
    }
  return { ok: true };
}
/* with the account (functions/accounts.js, close) */
/* ───────── the shop's funnel (shop idea 22): who looked, once a day each ───────── */
export const SEEN = ['view', 'drawer', 'spot'];
const SEEN_MAX = 40;
async function seen(uid, d) {
  const what = SEEN.includes(d.what) ? d.what : '', p = typeof d.p === 'string' ? d.p : '';
  if (!what || (what === 'view' ? p : !PRODUCTS.includes(p))) throw new HttpsError('invalid-argument', 'Unknown step.');
  const db = getFirestore(), day = new Date().toISOString().slice(0, 10), key = what + (p ? '.' + p : '');
  const me = db.doc('shopSeen/' + uid), agg = db.doc('shopFunnel/' + day);
  await db.runTransaction(async tx => {
    const s = await tx.get(me), had = s.exists && s.get('d') === day && Array.isArray(s.get('k')) ? s.get('k') : [];
    if (had.includes(key) || had.length >= SEEN_MAX) return;
    tx.set(me, { d: day, k: [...had, key] });
    tx.set(agg, { d: day, [what]: FieldValue.increment(1), ...(p ? { [what + 'P']: { [p]: FieldValue.increment(1) } } : {}) }, { merge: true });
  });
  return { ok: true };
}

/* ───────── the player's purchases (Settings › Account, shop idea 20) ───────── */
const LIST_MAX = 60;
async function purchases(cfg, uid) {
  const db = getFirestore();
  await pace(uid, 'l', 5000);
  const [mine, paid] = await Promise.all([db.collection('shopTx').where('uid', '==', uid).get(), db.collection('shopTx').where('payer', '==', uid).get()]);
  const all = new Map();
  for (const s of [...mine.docs, ...paid.docs]) if (s.get('status') === 'completed' && (s.get('env') || cfg.env) === cfg.env) all.set(s.id, s);
  const ids = [...all.keys()], adjs = [];
  for (let i = 0; i < ids.length; i += 30) adjs.push(...(await db.collection('shopAdj').where('txn', 'in', ids.slice(i, i + 30)).get()).docs.map(s => s.data()));
  /* the other nation of a gift, by its name as it is now */
  const side = s => s.get('gift') ? (s.get('payer') === uid ? s.get('uid') : s.get('payer')) : '';
  const others = [...new Set([...all.values()].map(side).filter(u => typeof u === 'string' && u && u !== uid))].slice(0, 60);
  const names = others.length ? Object.fromEntries((await db.getAll(...others.map(u => db.doc('nations/' + u)))).map(s => [s.id, String(s.get('name') || '').slice(0, 60)])) : {};
  const list = [...all.values()].map(s => {
    const d = s.data(), gift = !!d.gift, gave = gift && d.payer === uid && d.uid !== uid, got = gift && d.uid === uid && d.payer !== uid;
    const lines = txUnits(d).filter(u => PRODUCTS.includes(u.p)).map(u => ({ p: u.p, r: refundState(s.id, adjs, u) }));
    const cb = adjs.some(a => a.txn === s.id && a.action === 'chargeback' && a.status !== 'rejected');
    return { txn: s.id, at: Number(d.paid) || Number(d.created) || 0, lines, ...(Number.isInteger(d.season) ? { season: d.season } : {}), sub: typeof d.sub === 'string' && !!d.sub, cb,
      ...(got ? {} : { cur: String(d.cur || '').slice(0, 3), total: Number(d.total) || 0 }),
      gift: gave ? 'to' : got ? 'from' : '', who: names[side(s)] || '', invoice: !got };
  }).filter(x => x.lines.length).sort((a, b) => b.at - a.at).slice(0, LIST_MAX);
  return { list, more: all.size > LIST_MAX };
}
async function invoice(cfg, uid, d) {
  const txn = d.txn;
  if (!isId(txn, 'txn')) throw new HttpsError('invalid-argument', 'Unknown purchase.');
  await pace(uid, 'i', 2000);
  const s = await getFirestore().doc('shopTx/' + txn).get();
  /* the invoice carries the payer's billing details: theirs alone */
  const payer = s.exists ? s.get('payer') || s.get('uid') : '';
  if (!s.exists || payer !== uid || s.get('status') !== 'completed' || (s.get('env') || cfg.env) !== cfg.env) refuse('not_yours', 'That is not a purchase you paid for.');
  let r;
  try { r = await api(cfg, 'GET', '/transactions/' + txn + '/invoice'); } catch (e) {
    if (!e.paddle) throw e;
    console.error('paddle invoice', e.message);
    refuse('no_invoice', 'Paddle could not give the invoice just now. Try again in a minute.');
  }
  const url = r && typeof r.url === 'string' && /^https:\/\//.test(r.url) ? r.url : '';
  if (!url) refuse('no_invoice', 'Paddle has no invoice for that purchase yet. Try again later.');
  return { url };
}

/* an account worked out again from its billing records, as a notification would: the rollback export's restore
   (functions/ca-export.js, #779) applies the purchases made since the export again this way */
export async function shopResettle(uid) {
  return settle(await settings(false), uid);
}
export async function forgetShop(uid) {
  const db = getFirestore();
  if ((await db.collection('shopSubs').where('uid', '==', uid).get()).docs.some(s => s.get('status') !== 'canceled' && !s.get('closed')))
    { const cfg = await settings(false); if (cfg.on) await closing(cfg, uid); }
  await Promise.all(['shop/', 'finery/', 'presets/', 'shopComp/', 'shopPrize/', 'shopFGift/', 'shopXGift/', 'shopSet/', 'shopMail/', 'shopGrant/', 'shopSeen/'].map(c => db.doc(c + uid).delete()));
  await db.doc('shopPerkUse/' + uid).delete();
  await db.recursiveDelete(db.doc('chron/' + uid));
}

/* an admin turns a free Club membership on (until a time) or off (until 0), and the player's shop is worked out again.
   A paid membership is Paddle's to end; switching the free one off leaves it alone. */
export async function setComp(uid, until, by, why) {
  const db = getFirestore(), cfg = await settings(false), now = clock(cfg), ref = db.doc('shopComp/' + uid);
  if (until > now) {
    const prev = await ref.get();
    await ref.set({ at: prev.exists && prev.get('until') > now ? prev.get('at') : now, until, by, why });
  } else await ref.delete();
  const e = await settle(cfg, uid);
  return { vip: e.vip, comp: until > now ? until : 0 };
}

/* an admin gives a player one of the packs for free (on), or takes back a pack an admin gave (off), and the player's shop is
   worked out again. A pack the player already owns (bought, the founders' gift, or inside the Founder's Package) is not
   given; a bought pack is Paddle's to refund. Works while the shop is closed. Each is noted (n, with the real time) for the
   player's letter from the Edictum Team; the record stays for those notes when the last given pack is taken back.
   → {packs: what the admin page shows} */
export async function setGrant(uid, p, on, by, why) {
  const db = getFirestore(), cfg = await settings(false), ref = db.doc('shopGrant/' + uid);
  if (!GRANTABLE.includes(p)) throw new HttpsError('invalid-argument', 'Choose a pack.');
  await db.runTransaction(async tx => {
    const [g, shop] = await tx.getAll(ref, db.doc('shop/' + uid)), given = g.exists ? g.get('p') || {} : {}, owns = shop.exists ? shop.get('owns') || {} : {};
    const note = () => grantNotes([...(g.exists ? grantNotes(g.get('n')) : []), { p, on: !!on, t: Date.now() }]);
    if (on) {
      if (given[p]) throw new HttpsError('failed-precondition', 'An admin has already given this player the ' + CATALOGUE.products[p].name + '.');
      if (owns[p] || includedIn(p, owns)) throw new HttpsError('failed-precondition', 'This player already owns the ' + CATALOGUE.products[p].name + '.');
      tx.set(ref, { p: { [p]: { at: clock(cfg), by, why } }, n: note() }, { merge: true });
    } else {
      if (!given[p]) throw new HttpsError('failed-precondition', 'No admin has given this player the ' + CATALOGUE.products[p].name + '.');
      tx.update(ref, { ['p.' + p]: FieldValue.delete(), n: note() });
    }
  });
  await settle(cfg, uid);
  return packState(...await db.getAll(db.doc('shop/' + uid), ref));
}
/* the packs as the admin portal's player page shows them: each that can be given, whether the player owns it, and how */
export function packState(shop, grant) {
  const owns = (shop.exists && shop.get('owns')) || {}, given = (grant.exists && grant.get('p')) || {}, fg = (shop.exists && shop.get('fg')) || '';
  return GRANTABLE.map(p => {
    const g = given[p];
    return { p, name: CATALOGUE.products[p].name, owned: Number(owns[p]) || 0, fg: fg === p && !!owns[p], incl: !owns[p] && includedIn(p, owns),
      given: g ? { at: Number(g.at) || 0, by: String(g.by || ''), why: String(g.why || '') } : null };
  });
}

/* a prize won in the game, kept in its field of shopPrize/{uid} by its key, so a close run twice gives nothing more; then
   the shop is settled, so it shows at once */
async function grantPrize(uid, field, key, v) {
  const db = getFirestore(), ref = db.doc('shopPrize/' + uid);
  if (typeof uid !== 'string' || !uid || !/^[a-z0-9-]{3,40}$/.test(String(key))) return { ok: false };
  const fresh = await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (s.exists && (s.get(field) || {})[key]) return false;
    tx.set(ref, { [field]: { [key]: v } }, { merge: true });
    return true;
  });
  const cfg = await settings(false), e = await settle(cfg, uid);
  return { ok: true, fresh, vip: e.vip };
}
/* days of the Club: 7 (functions/certamen.js, key ct-<edition>) or 5 (functions/parpari.js, key pp-<season>) */
export async function grantPrizeDays(uid, key, at, days) {
  if (days !== 7 && days !== 5) throw new Error('no such prize: ' + days + ' days');
  return grantPrize(uid, 'd' + days, key, at);
}
export const grantPrizeWeek = (uid, key, at) => grantPrizeDays(uid, key, at, 7);
/* a free pack, which the winner chooses in the Shop (step prize) */
export const grantPrizePack = (uid, key, at) => grantPrize(uid, 'pk', key, { at });

/* ───────── One Month at the Chancery: the Founder's Package's thirty days of Club membership ─────────
   Every founder gets them once (shopPrize/<uid>.fd, written by settle) once an admin switches them on: Admin › Shop runs a
   dry run first (who would get them, who has them, whose would wait banked behind a subscription), then a run that
   switches them on (shopMeta/fdays) and settles every founder who lacks them, a batch at a time, writing each outcome to
   shopFd/<uid> {at, ok, err, bank, by}. Founders are read from the purchases themselves (shopTx, single and in baskets)
   and the Founders' Wall; settle decides from the purchases whether each owns the package now. */
async function founderUids(db) {
  const [single, inBasket, wall] = await Promise.all([db.collection('shopTx').where('product', '==', 'founder').where('status', '==', 'completed').select('uid').get(),
    db.collection('shopTx').where('products', 'array-contains', 'founder').select('uid', 'status').get(), db.collection('founders').select('no', 'n').get()]);
  const u = new Set([...single.docs.map(d => d.get('uid')), ...inBasket.docs.filter(d => d.get('status') === 'completed').map(d => d.get('uid')), ...wall.docs.map(d => d.id)].filter(x => typeof x === 'string' && /^[\w-]{1,128}$/.test(x)));
  return { uids: [...u].sort(), wall: new Map(wall.docs.map(d => [d.id, { no: Number(d.get('no')) || 0, n: String(d.get('n') || '').slice(0, 60) }])) };
}
export async function founderDays(mode, by, max = 25) {
  const db = getFirestore(), cfg = await settings(false), now = clock(cfg), sw = await db.doc('shopMeta/fdays').get();
  const { uids, wall } = await founderUids(db);
  const get = async (col, mask) => { const out = []; for (let i = 0; i < uids.length; i += 200) out.push(...await db.getAll(...uids.slice(i, i + 200).map(u => db.doc(col + '/' + u)), ...(mask ? [{ fieldMask: mask }] : []))); return out; };
  const [prizes, shops, runs, nations] = uids.length ? await Promise.all([get('shopPrize', ['fd', 'fdr', 'fdu']), get('shop', ['vip', 'owns']), get('shopFd'), get('nations', ['name'])]) : [[], [], [], []];
  const rows = uids.map((uid, i) => {
    const p = prizes[i], sh = shops[i], r = runs[i], vip = sh.exists ? sh.get('vip') : null, w = wall.get(uid) || {};
    const fdu = p.exists ? p.get('fdu') : null;
    return { uid, no: w.no || 0, name: String((nations[i].exists && nations[i].get('name')) || w.n || '').slice(0, 60), owns: !!(sh.exists && (sh.get('owns') || {}).founder),
      fd: p.exists ? Number(p.get('fd')) || 0 : 0, retro: !!(p.exists && p.get('fdr')), used: !!(fdu && fdu.st === 'ok'), member: !!(vip && vip.until > now),
      renews: !!(vip && vip.renews > 0), bank: !!(vip && vip.fd && vip.fd.bank),
      /* paid for the Club after the thirty days ended: a founder the month won over */
      converted: !!(vip && vip.fd && vip.fd.e && vip.fd.e < now && (vip.plan === 'month' || vip.plan === 'quarter' || vip.plan === 'year') && vip.until > vip.fd.e), run: r.exists ? { at: Number(r.get('at')) || 0, ok: r.get('ok') === true, err: String(r.get('err') || '') } : null };
  });
  const sum = { founders: rows.filter(r => r.owns).length, granted: rows.filter(r => r.fd).length, banked: rows.filter(r => r.fd && r.bank).length, used: rows.filter(r => r.used).length,
    pending: rows.filter(r => r.owns && !r.fd).length, wouldBank: rows.filter(r => r.owns && !r.fd && r.renews).length, failed: rows.filter(r => !r.fd && r.run && !r.run.ok).length,
    retro: rows.filter(r => r.retro).length, ended: rows.filter(r => r.fd && !r.bank && r.member === false).length, converted: rows.filter(r => r.converted).length };
  const state = { on: sw.exists && sw.get('on') === true, at: sw.exists ? Number(sw.get('at')) || 0 : 0, by: sw.exists ? String(sw.get('by') || '') : '', rows, sum, days: FOUNDER_DAYS };
  if (mode !== 'run') return state;
  if (!state.on) await db.doc('shopMeta/fdays').set({ on: true, at: now, by: String(by || '').slice(0, 128) }, { merge: true });
  const todo = rows.filter(r => r.owns && !r.fd).slice(0, Math.max(1, Math.min(100, max)));
  for (const r of todo) {
    try {
      const e = await settle(cfg, r.uid);
      await db.doc('shopFd/' + r.uid).set(e.fdays ? { at: Date.now(), ok: true, bank: e.fdays.bank || 0, by } : { at: Date.now(), ok: false, err: e.owns.founder ? 'not_granted' : 'not_a_founder', by });
    } catch (x) { await db.doc('shopFd/' + r.uid).set({ at: Date.now(), ok: false, err: String(x.message || x).slice(0, 200), by }); }
  }
  return { ...(await founderDays('dry', by)), ran: todo.length };
}
/* A founder whose subscription goes on renewing keeps the thirty days banked; this uses them now instead: Paddle bills
   the next payment FOUNDER_DAYS later, with nothing charged for the time between (proration do_not_bill), and the days
   fill that time. The player asks for it; nothing else about the subscription changes. Asked once: shopPrize fdu
   {at, sub, from, to, st} is written as asked before Paddle is called and taken back if Paddle refuses. */
async function founderUse(cfg, uid) {
  const db = getFirestore(), ref = db.doc('shopPrize/' + uid), now = clock(cfg);
  const shop = await db.doc('shop/' + uid).get(), fd = shop.exists ? shop.get('fd') : null;
  if (!fd || !fd.bank) refuse('fd_none', 'You have no banked days at the Chancery to use.');
  const subs = (await db.collection('shopSubs').where('uid', '==', uid).get()).docs.filter(s => RENEWING.includes(s.get('status') || 'active') && !s.get('cancelAt') && !s.get('dup'));
  const sub = subs.sort((a, b) => (Number(b.get('next')) || 0) - (Number(a.get('next')) || 0))[0], next = sub ? Number(sub.get('next')) || 0 : 0;
  if (!sub) refuse('fd_nosub', 'Your membership does not renew by itself, so your thirty days begin when it ends. There is nothing to move.');
  if (!(next > now)) refuse('fd_next', 'Paddle has not said yet when your next payment is due. Try again in a minute.');
  const days = Math.max(1, Math.min(FOUNDER_DAYS, Number(fd.bank) || FOUNDER_DAYS)), to = next + days * DAY;
  await db.runTransaction(async tx => {
    const p = await tx.get(ref);
    if (!p.exists || !p.get('fd')) refuse('fd_none', 'You have no banked days at the Chancery to use.');
    const u = p.get('fdu');
    if (u && u.st === 'ok') refuse('fd_used', 'Your thirty days are already in use.');
    if (u && u.st === 'asked' && now - (Number(u.at) || 0) < 120000) refuse('fd_busy', 'Moving your next payment is under way. Check again in a minute.');
    tx.set(ref, { fdu: { at: now, sub: sub.id, from: next, to, st: 'asked' } }, { merge: true });
  });
  try { await api(cfg, 'PATCH', '/subscriptions/' + sub.id, { next_billed_at: new Date(to).toISOString(), proration_billing_mode: 'do_not_bill' }); }
  catch (e) {
    await ref.set({ fdu: FieldValue.delete() }, { merge: true });
    if (!e.paddle) throw e;
    console.error('paddle fduse', e.message);
    refuse('shop_unavailable', 'The payment service did not move your next payment, so nothing changed. Try again in a minute.');
  }
  await ref.set({ fdu: { at: now, sub: sub.id, from: next, to, st: 'ok' } }, { merge: true });
  /* until Paddle's own word arrives (subscription.updated) */
  await db.doc('shopSubs/' + sub.id).set({ next: to }, { merge: true });
  const e = await settle(cfg, uid);
  return { ok: true, vip: e.vip, from: next, to, days };
}

/* The first-month present is recorded before settlement, so a failed response is safe to retry. */
async function anniversaryClub(uid) {
  const db = getFirestore(), cfg = await settings(false), now = clock(cfg), who = await identity(uid);
  const ref = db.doc('shopPrize/' + uid), key = 'anniversary-2026';
  const at = await db.runTransaction(async tx => {
    const [prize] = await tx.getAll(ref);
    await eligibility(tx, who, { linked: false });
    const previous = Number((prize.get('d3') || {})[key]) || 0;
    if (previous) return previous;
    if (now < Date.UTC(2026, 10, 27) || now >= Date.UTC(2026, 11, 4))
      refuse('anniversary_closed', 'The anniversary gift is available from 27 November through 3 December UTC.');
    tx.set(ref, { d3: { [key]: now } }, { merge: true });
    return now;
  });
  const e = await settle(cfg, uid);
  return { ok: true, at, vip: e.vip };
}

/* ───────── which Club perks members use (Club idea 17 of 20 December 2026) ─────────
   A member's game says once a day which perk it used (step perk, PERKS); the server counts the picks, seals, boxed
   advertisements and Chancery Cases itself. shopPerkUse/{uid} {perk: when last used}: one document per member, deleted
   with the account, from which the admin portal's Shop statistics counts the members who used each perk in the last 30
   days; shopPerks/{day} {d, perk: n}: how many members used each perk that day. Only members are counted. */
const dayOf = t => new Date(t).toISOString().slice(0, 10);
function perkTx(tx, uid, k, now, had) {
  const db = getFirestore(), day = dayOf(now);
  if (had && dayOf(had) === day) return;
  tx.set(db.doc('shopPerkUse/' + uid), { [k]: now }, { merge: true });
  tx.set(db.doc('shopPerks/' + day), { d: day, [k]: FieldValue.increment(1) }, { merge: true });
}
async function perkUse(uid, k, now = Date.now()) {
  const db = getFirestore();
  await db.runTransaction(async tx => {
    const s = await tx.get(db.doc('shopPerkUse/' + uid)), had = s.exists ? Number(s.get(k)) || 0 : 0;
    if (had && dayOf(had) === dayOf(now)) return;
    perkTx(tx, uid, k, now);
  });
}
async function perk(cfg, uid, d) {
  const k = PERKS.includes(d.k) && !['pick', 'pack', 'seal', 'adbox', 'case'].includes(d.k) ? d.k : '';
  if (!k) throw new HttpsError('invalid-argument', 'Unknown perk.');
  const db = getFirestore(), now = clock(cfg), vip = (await db.doc('shop/' + uid).get()).get('vip');
  /* a preview of the Club (idea 15) is counted for anyone; the perks only for members */
  if (k !== 'preview' && !(vip && vip.until > now)) return { ok: true };
  await perkUse(uid, k, now);
  return { ok: true };
}

/* ───────── Chancery Cases (Club idea 7): one answer per chapter, in order, while a member ───────── */
async function chanceryCase(cfg, uid, d) {
  const c = CASES.find(x => x.m === d.m), ch = d.ch, o = d.o;
  if (!c || !Number.isInteger(ch) || ch < 0 || ch >= c.ch || ![0, 1, 2].includes(o)) throw new HttpsError('invalid-argument', 'Unknown chapter or answer.');
  const now = clock(cfg);
  if (now < caseOpens(c, ch)) refuse('not_yet', `That chapter opens on ${new Date(caseOpens(c, ch)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}.`);
  if (now >= caseCloses(c)) refuse('case_closed', 'That case is closed.');
  await pace(uid, 's', 1500);
  const db = getFirestore(), ref = db.doc('shop/' + uid);
  const r = await db.runTransaction(async tx => {
    const [s, use] = await tx.getAll(ref, db.doc('shopPerkUse/' + uid)), vip = s.get('vip');
    if (!(vip && vip.until > now)) refuse('vip_required', 'Chancery Cases are for members of The Chancery Club.');
    const cases = { ...(s.get('cases') || {}) }, a = caseAnswers(c, cases[c.m]);
    if (a.length > ch) refuse('answered', 'You have already decided that chapter.');
    if (a.length < ch) refuse('in_order', 'Decide the chapters in order: an earlier one is waiting.');
    a.push(o); cases[c.m] = a;
    tx.update(ref, { cases, at: now });
    perkTx(tx, uid, 'case', now, use.exists ? Number(use.get('case')) || 0 : 0);
    return { cases, done: caseDone(c, a) };
  });
  /* the month decided in full: its epithet joins the finery others see */
  if (r.done) await settle(cfg, uid);
  return { ok: true, m: c.m, ch, o, done: r.done, answers: r.cases[c.m] };
}

/* The 1,000-nation gift's Club box (functions/m1000.js): a week of the Club for each of the first thousand, once,
   queued after any membership the nation has (a d7 week, like a Certamen prize). Recorded before settlement, so a
   failed response is safe to retry; a second call only settles again. */
async function m1000Club(uid) {
  const db = getFirestore(), cfg = await settings(false), now = clock(cfg), who = await identity(uid);
  const ref = db.doc('shopPrize/' + uid), key = 'm1000';
  let at = Number(((await ref.get()).get('d7') || {})[key]) || 0;
  if (!at) {
    const e = await db.runTransaction(tx => eligibility(tx, who, { linked: false }));
    if (!(await m1kIn(db, uid, e.born))) refuse('m1000_not_eligible', 'This gift is for the first 1,000 nations of Edictum.');
    at = await db.runTransaction(async tx => {
      const [prize] = await tx.getAll(ref);
      await eligibility(tx, who, { linked: false });
      const previous = Number((prize.get('d7') || {})[key]) || 0;
      if (previous) return previous;
      tx.set(ref, { d7: { [key]: now } }, { merge: true });
      return now;
    });
  }
  const e = await settle(cfg, uid);
  return { ok: true, at, vip: e.vip };
}

export async function shopStep(uid, d) {
  const db = getFirestore();
  if (d.step === 'anniversary') return anniversaryClub(uid);
  /* the 1,000-nation gift (functions/m1000.js): its Club week and its time capsule line, shop or no shop */
  if (d.step === 'm1000club') return m1000Club(uid);
  if (d.step === 'm1000line') return m1000Line(uid, await identity(uid), d);
  if (d.step === 'status') {
    const cfg = await settings(false), [shop, nation] = await db.getAll(db.doc('shop/' + uid), db.doc('nations/' + uid));
    /* a nation founded in another region since: the projection follows it; a membership kept before its months were
       counted (vip.m, for the Chancery seals) is counted now, once */
    const moved = shop.exists && nation.exists && shop.get('reg') !== nation.get('reg'), uncounted = shop.exists && !!shop.get('vip') && shop.get('vip').m == null;
    /* a pack that has grown since this account's finery was worked out (the catalogue's grantsV): its new pieces, now */
    const grown = shop.exists && Object.keys(shop.get('owns') || {}).length > 0 && (shop.get('gv') || 1) < GRANTS_V;
    /* a membership worked out before members showed their best seal by default, or before its paid months
       were named for their packs (SEAL_V): worked out now, once */
    const sealOld = shop.exists && !!shop.get('vip') && (Number(shop.get('sv')) || 1) < SEAL_V;
    /* Club rewards of Gold or above kept before Lapis came between: the ones of Lapis' ranks come with them, once (ppClubOld),
       a member still or not */
    const lapis = shop.exists && ppClubOld(shop.get('prc'));
    /* a member with a rank reached whose Club reward is not open yet (ppClubRise): one who was a member before the rewards
       came, or whose last rank-up could not be written */
    const behind = !!cfg.on && shop.exists && !!(shop.get('vip') || shop.get('pass')) && !(moved || uncounted || grown || sealOld || lapis) && await clubBehind(db, uid, shop, clock(cfg));
    if (cfg.on && (moved || uncounted || grown || sealOld || lapis || behind)) await settle(cfg, uid).catch(e => console.error('shop settle', e.message));
    /* the prices on sale now (public: the page asks Paddle what they come to in the player's own currency) */
    const prices = cfg.on ? Object.fromEntries(PRODUCTS.filter(p => cfg.prices[p]).map(p => [p, [].concat(cfg.prices[p])[0]])) : {};
    return { on: cfg.on, env: cfg.on ? cfg.env : '', token: cfg.on ? cfg.token : '', prices, now: clock(cfg), until: FOUNDER_CUTOFF, catalogue: CATALOGUE };
  }
  const cfg = await settings(d.step !== 'closing');
  if (!cfg.on) return { ok: true };
  if (d.step === 'seen') return seen(uid, d);
  if (d.step === 'perk') return perk(cfg, uid, d);
  const who = await identity(uid);
  if (d.step === 'checkout') return Array.isArray(d.products) ? basket(cfg, who, d) : checkout(cfg, who, d);
  if (d.step === 'refresh') return refresh(cfg, uid);
  if (d.step === 'portal') return portal(cfg, uid);
  if (d.step === 'resume') return resume(cfg, uid);
  if (d.step === 'pause') return pause(cfg, uid, d);
  if (d.step === 'case') return chanceryCase(cfg, uid, d);
  if (d.step === 'pick') return pick(cfg, uid, d);
  if (d.step === 'cpack') return clubPack(cfg, uid, d);
  if (d.step === 'seal') return seal(cfg, uid, d);
  if (d.step === 'adbox') return adbox(cfg, uid, d);
  if (d.step === 'fgift') return founderGift(cfg, uid, d);
  if (d.step === 'xgift') return xmasGift(cfg, who, d);
  if (d.step === 'prize') return prizePack(cfg, who, d);
  if (d.step === 'spick') return setPick(cfg, uid, d);
  if (d.step === 'fduse') return founderUse(cfg, uid);
  if (d.step === 'closing') return closing(cfg, uid);
  if (d.step === 'purchases') return purchases(cfg, uid);
  if (d.step === 'invoice') return invoice(cfg, uid, d);
  throw new HttpsError('invalid-argument', 'Unknown shop step.');
}

/* Paddle's notifications. Answered within Paddle's five seconds in the ordinary run; a failure answers 500, so
   Paddle sends it again (live: for about two days), and a notification already handled is answered at once.
   The same function also answers GET /join/<slug>, the recruiting links Firebase Hosting rewrites here
   (functions/join.js): it is the project's one public HTTP function, and a new one could not be deployed. And POST
   /hooks/mail-in, Resend's word that an email came to support@ or privacy@ (functions/mail-in.js), signed its own way.
   And GET /fu/<id>, a picture a player uploaded for their flag in the Flag Studio (functions/flagup.js).
   And GET /cal/<key>.ics, a player's Almanac as a calendar feed (functions/almanac.js).
   And GET /sp/<ticket>.js, a page kept on the server, once (functions/server-pages.js). */
export const paddle = onRequest({ region: 'europe-west1', maxInstances: 5, memory: '256MiB', timeoutSeconds: 30, concurrency: 20 }, async (req, res) => {
  if ((req.method === 'GET' || req.method === 'HEAD') && joinPath(req.path)) { await joinPage(req, res); return; }
  if ((req.method === 'GET' || req.method === 'HEAD') && fuPath(req.path)) { await fuServe(req, res); return; }
  if (spIsPath(req.path)) { await spServe(req, res); return; }
  if ((req.method === 'GET' || req.method === 'HEAD') && almCalPath(req.path)) { await almCalServe(req, res, getFirestore()); return; }
  if (req.method === 'POST' && req.path === MAIL_IN_PATH) { await mailInHook(req, res); return; }
  if (req.method !== 'POST') { res.status(405).send(''); return; }
  const cfg = await settings(false).catch(() => null);
  if (!cfg || !cfg.secret || !verifySignature(req.rawBody, req.get('paddle-signature'), cfg.secret)) { res.status(401).send(''); return; }
  let ev;
  try { ev = JSON.parse(req.rawBody.toString('utf8')); } catch { res.status(400).send(''); return; }
  /* Paddle's notification simulator signs its sample data like the real thing: say it arrived, act on none of it */
  if (ev && /^ntfsimevt_[a-z0-9]{8,64}$/.test(String(ev.event_id))) { res.status(200).send('simulated'); return; }
  if (!ev || !/^evt_[a-z0-9]{8,64}$/.test(String(ev.event_id))) { res.status(400).send(''); return; }
  const seen = getFirestore().doc('shopEvents/' + ev.event_id);
  if ((await seen.get()).exists) { res.status(200).send('ok'); return; }
  try { await ingest(cfg, ev); } catch (e) { console.error('paddle event', ev.event_id, ev.event_type, e.message); res.status(500).send(''); return; }
  await seen.set({ t: String(ev.event_type || '').slice(0, 60), at: Date.now(), exp: Timestamp.fromMillis(Date.now() + 90 * DAY) });
  res.status(200).send('ok');
});
