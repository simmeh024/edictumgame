/* The admin portal's Shop statistics page (adminConsole op 'shopStats'): the shop's own billing records — shopTx,
   shopSubs, shopAdj and shopCheckouts, which only functions/shop.js writes — boiled down to sales, refunds,
   subscriptions and checkouts. Pure: admin.js reads the records and hands them in, so the tests need no emulator.

   Money: Paddle charges in the buyer's local currency (shopTx.cur, total in that currency's lowest unit), so takings
   are kept apart per currency. "At list price" adds each sale's catalogue euro price instead, for one comparable sum.
   A basket counts as one sale per product in it, each with its own line's total and its own refunds (shop-core.js,
   txUnits); the latest sales list it once, with its products. */
import { CATALOGUE, FOUNDER_GIFT, GRANTABLE, XMAS_GIFT, refundState, voided, txUnits, addMonths, PLAN_MONTHS, PERKS } from './shop-core.js';

export const DAY = 86400000;
const dayKey = t => new Date(t).toISOString().slice(0, 10);
const add = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };

export function shopSummary({ txs = [], subs = [], adjs = [], cks = [] }, now = Date.now(), env = '') {
  /* the environment the shop runs in now: sandbox records left on a live shop are not sales */
  const mine = r => !env || !r.env || r.env === env;
  txs = txs.filter(mine); cks = cks.filter(mine);
  const P = CATALOGUE.products, list = k => P[k]?.amount || 0;
  const products = Object.fromEntries(Object.keys(P).map(k => [k, { sold: 0, kept: 0, refunded: 0, gifts: 0, list: 0, money: {}, opened30: 0, paid30: 0 }]));
  const money = {}, refundedMoney = {}, days = {}, buyers = new Set(), buyers30 = new Set();
  let sold = 0, kept = 0, refunded = 0, pendingRefunds = 0, chargebacks = 0, gifts = 0, listKept = 0, list30 = 0, sold30 = 0, sold7 = 0, sold1 = 0;
  for (let i = 59; i >= 0; i--) days[dayKey(now - i * DAY)] = { n: 0, list: 0 };
  const recent = [];
  for (const t of txs) {
    if (t.status && t.status !== 'completed') continue;
    const at = t.paid || 0, units = txUnits(t), states = [];
    if (t.payer || t.uid) buyers.add(t.payer || t.uid);
    if (at > now - 30 * DAY && (t.payer || t.uid)) buyers30.add(t.payer || t.uid);
    for (const u of units) {
      const p = products[u.p], gone = voided(t.id, adjs, u), rs = refundState(t.id, adjs, u), d = days[dayKey(at)];
      states.push(gone ? 'refunded' : rs === 'pending' ? 'pending' : rs === 'rejected' ? 'rejected' : '');
      sold++; if (p) p.sold++;
      if (t.gift) { gifts++; if (p) p.gifts++; }
      if (gone) {
        refunded++; if (p) p.refunded++;
        if (t.cur) add(refundedMoney, t.cur, u.tot);
      } else {
        kept++; listKept += list(u.p);
        if (p) { p.kept++; p.list += list(u.p); if (t.cur) add(p.money, t.cur, u.tot); }
        if (t.cur) add(money, t.cur, u.tot);
      }
      if (rs === 'pending') pendingRefunds++;
      if (at > now - 30 * DAY) { sold30++; if (!gone) list30 += list(u.p); if (p) p.paid30++; }
      if (at > now - 7 * DAY) sold7++;
      if (at > now - DAY) sold1++;
      if (d) { d.n++; if (!gone) d.list += list(u.p); }
    }
    /* a basket's lines refunded one by one: all of it, or part */
    const refund = states.every(x => x === 'refunded') ? 'refunded' : states.includes('pending') ? 'pending' : states.includes('refunded') ? 'part refunded' : states.includes('rejected') ? 'rejected' : '';
    recent.push({ id: t.id, uid: t.uid || '', payer: t.payer || '', gift: !!t.gift, product: t.product || '', ...(units.length > 1 ? { products: units.map(u => u.p) } : {}),
      paid: at, cur: t.cur || '', total: Number(t.total) || 0, refund, renewal: !!t.sub && !t.ck });
  }
  for (const a of adjs) if (a.action === 'chargeback' && a.status === 'approved') chargebacks++;
  recent.sort((a, b) => b.paid - a.paid);

  /* subscriptions: Paddle's status, and whether a cancellation is booked for the end of the paid period */
  const status = {}, clubNow = new Set();
  let canceling = 0, monthlyList = 0;
  for (const s of subs) {
    const st = s.status || 'unknown';
    add(status, st);
    if (['active', 'trialing', 'past_due'].includes(st)) {
      if (s.uid) clubNow.add(s.uid);
      if (s.cancelAt > now) canceling++;
      /* what the live subscriptions bring in a month at list price; a yearly one counts a twelfth, one every three months a third */
      const firstTx = txs.find(t => t.id === s.firstTxn) || txs.find(t => t.sub === s.id);
      const k = firstTx?.product || 'vip';
      monthlyList += Math.round(list(k) / (PLAN_MONTHS[P[k]?.kind] || 1));
    }
  }

  /* the same subscriptions as one split with no overlap, for the Club's health bar: a booked cancellation comes before
     the status it has now; a trial is a member like any other (no trial is offered) */
  const clubHealth = { active: 0, canceling: 0, past_due: 0, paused: 0, ended: 0, other: 0 };
  for (const s of subs) {
    const st = s.status || 'unknown', live = ['active', 'trialing', 'past_due'].includes(st);
    clubHealth[live && s.cancelAt > now ? 'canceling' : st === 'trialing' ? 'active' : st === 'canceled' ? 'ended' : Object.hasOwn(clubHealth, st) ? st : 'other']++;
  }

  /* checkouts opened in the last 30 days, and how many were paid */
  const paidIds = new Set(txs.map(t => t.id));
  let opened30 = 0, paid30 = 0;
  for (const c of cks) {
    if (!(c.at > now - 30 * DAY)) continue;
    opened30++; for (const k of [].concat(c.products || c.product)) if (products[k]) products[k].opened30++;
    if (paidIds.has(c.id)) paid30++;
  }

  return {
    at: now, env, currency: CATALOGUE.currency,
    sold, kept, refunded, pendingRefunds, chargebacks, gifts, buyers: buyers.size, buyers30: buyers30.size,
    sold1, sold7, sold30, listKept, list30, money, refundedMoney,
    club: { members: clubNow.size, canceling, monthlyList, status },
    clubHealth, mix: mixSummary(txs, adjs), cohorts: clubCohorts(txs, adjs, now),
    checkouts: { opened30, paid30 },
    products: Object.entries(products).map(([k, v]) => ({ k, name: P[k].name, kind: P[k].kind, amount: list(k), ...v })),
    days: Object.entries(days).map(([d, v]) => ({ d, ...v })),
    recent: recent.slice(0, 30)
  };
}

/* Where the money comes from (Shop statistics, 12 Dec 2026): the purchases kept, at list price, in four parts that do
   not overlap. A gift is any purchase for another nation (a pack, the Founder's Package or a gifted month); the rest are
   the buyer's own: the Founder's Package, the Chancery Club (monthly or yearly, renewals included) and the packs. */
export const MIX = ['founder', 'club', 'packs', 'gifts'];
export function mixPart(t, p) {
  if (t.gift) return 'gifts';
  if (p === 'founder') return 'founder';
  const k = CATALOGUE.products[p]?.kind;
  return PLAN_MONTHS[k] ? 'club' : k ? 'packs' : '';
}
export function mixSummary(txs = [], adjs = []) {
  const P = CATALOGUE.products, out = Object.fromEntries(MIX.map(k => [k, { n: 0, list: 0 }]));
  for (const t of txs) {
    if (t.status && t.status !== 'completed') continue;
    for (const u of txUnits(t)) {
      const part = mixPart(t, u.p);
      if (!part || voided(t.id, adjs, u)) continue;
      out[part].n++; out[part].list += P[u.p]?.amount || 0;
    }
  }
  return MIX.map(k => ({ k, ...out[k] }));
}

/* The Chancery Club by the month members joined (Shop statistics, 12 Dec 2026): of the subscriptions started in a month,
   how many were still paid in their 2nd, 3rd… month. A subscription is its payments (shopTx with the same sub), refunded
   ones left out; it starts at its first, and each paid month counts one (a paid year, twelve). Month k is counted for a
   subscription only once it has begun (the first at once, a later one with a day's grace for a renewal Paddle is still
   taking); up to twelve months.
   A gifted month and the Founder's Package's days are no subscription, so they are not here. */
export const COHORT_MONTHS = 12;
export function clubCohorts(txs = [], adjs = [], now = Date.now()) {
  const P = CATALOGUE.products, subs = new Map();
  for (const t of txs) {
    if (!t.sub || (t.status && t.status !== 'completed') || t.gift) continue;
    for (const u of txUnits(t)) {
      const kind = P[u.p]?.kind;
      if (!PLAN_MONTHS[kind] || voided(t.id, adjs, u)) continue;
      const s = subs.get(t.sub) || { start: Infinity, months: 0 };
      s.start = Math.min(s.start, Number(t.paid) || Infinity); s.months += PLAN_MONTHS[kind];
      subs.set(t.sub, s);
    }
  }
  const by = {};
  for (const s of subs.values()) {
    if (!Number.isFinite(s.start)) continue;
    const m = new Date(s.start).toISOString().slice(0, 7), c = by[m] || (by[m] = { m, n: 0, of: [], kept: [] });
    c.n++;
    for (let k = 1; k <= COHORT_MONTHS && (k === 1 || addMonths(s.start, k - 1) + DAY <= now); k++) {
      c.of[k - 1] = (c.of[k - 1] || 0) + 1;
      c.kept[k - 1] = (c.kept[k - 1] || 0) + (s.months >= k ? 1 : 0);
    }
  }
  return Object.values(by).sort((a, b) => a.m < b.m ? -1 : 1);
}

/* The shop's funnel (shop idea 22), over the last `span` days: players who opened the Shop, a product's drawer, a pack
   from another nation's page (shopFunnel/{day}: each player once a day per step, so a step's figure is player-days),
   checkouts opened and paid, and those left unpaid. A checkout opened in the last hour may still be paid, so it counts
   as neither paid nor left. Per product: drawers opened, checkouts, paid. And day by day, for the page's chart. */
export function funnelSummary({ days = [], cks = [], txs = [] }, now = Date.now(), env = '', span = 30) {
  const mine = r => !env || !r.env || r.env === env, from = now - span * DAY, first = dayKey(from + DAY);
  const paidIds = new Set(txs.filter(t => mine(t) && (!t.status || t.status === 'completed')).map(t => t.id));
  const P = CATALOGUE.products, per = Object.fromEntries(Object.keys(P).map(k => [k, { drawer: 0, spot: 0, opened: 0, paid: 0, left: 0 }]));
  const byDay = {};
  for (let i = span - 1; i >= 0; i--) byDay[dayKey(now - i * DAY)] = { view: 0, drawer: 0, opened: 0, paid: 0 };
  let view = 0, drawer = 0, spot = 0;
  for (const d of days) {
    if (!d || typeof d.d !== 'string' || d.d < first) continue;
    const v = Number(d.view) || 0, dr = Number(d.drawer) || 0;
    view += v; drawer += dr; spot += Number(d.spot) || 0;
    if (byDay[d.d]) { byDay[d.d].view += v; byDay[d.d].drawer += dr; }
    for (const [k, n] of Object.entries(d.drawerP || {})) if (per[k]) per[k].drawer += Number(n) || 0;
    for (const [k, n] of Object.entries(d.spotP || {})) if (per[k]) per[k].spot += Number(n) || 0;
  }
  let opened = 0, paid = 0, left = 0, waiting = 0;
  const openers = new Set(), payers = new Set();
  for (const c of cks) {
    if (!mine(c) || !(c.at > from)) continue;
    const ps = [].concat(c.products || c.product).filter(k => per[k]), done = paidIds.has(c.id), fresh = c.at > now - 3600000;
    opened++; if (c.uid) openers.add(c.uid);
    if (done) { paid++; if (c.uid) payers.add(c.uid); } else if (fresh) waiting++; else left++;
    for (const k of ps) { per[k].opened++; if (done) per[k].paid++; else if (!fresh) per[k].left++; }
    const b = byDay[dayKey(c.at)]; if (b) { b.opened++; if (done) b.paid++; }
  }
  return { span, view, drawer, spot, opened, paid, left, waiting, openers: openers.size, payers: payers.size,
    products: Object.entries(per).filter(([, v]) => v.drawer || v.spot || v.opened).map(([k, v]) => ({ k, name: P[k].name, ...v }))
      .sort((a, b) => b.drawer - a.drawer || b.opened - a.opened),
    days: Object.entries(byDay).map(([d, v]) => ({ d, ...v })) };
}

/* The euro's exchange rates, so the page can show every amount in euro and in Mexican peso: the European Central Bank's
   daily reference rates (eurofxref-daily.xml, published on working days about 16:00 CET), as units of each currency per
   euro. Null unless the file holds a day and a peso rate; a rate that is not a positive number is left out. */
export const ECB_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
export function parseEcb(xml) {
  const s = String(xml || ''), day = /time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(s), rates = {};
  for (const m of s.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9.]+)['"]/g)) { const v = Number(m[2]); if (v > 0 && Number.isFinite(v)) rates[m[1]] = v; }
  return day && rates.MXN ? { date: day[1], rates } : null;
}

/* The founders' thank-you gift: the pack each founder chose (shopFGift/{uid}: {p, at, fno}), against the founders there are
   now (founders/, the Founders' Wall's list, which a refunded package leaves). Those still to choose are the founders with
   no choice; once the offer has ended they are the ones who let it pass. */
export function founderGiftSummary(choices = [], founders = [], now = Date.now()) {
  const fs = new Set(founders), chose = new Set(), packs = Object.fromEntries(FOUNDER_GIFT.packs.map(k => [k, 0]));
  for (const c of choices) { if (!c || !c.uid) continue; chose.add(c.uid); if (Object.hasOwn(packs, c.p)) packs[c.p]++; }
  const recent = choices.filter(c => c && c.uid).sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0)).slice(0, 100)
    .map(c => ({ uid: c.uid, p: String(c.p || ''), at: Number(c.at) || 0, fno: Number(c.fno) || 0, founder: fs.has(c.uid) }));
  return { until: FOUNDER_GIFT.until, open: now < FOUNDER_GIFT.until, chosen: chose.size, founders: fs.size, waiting: [...fs].filter(u => !chose.has(u)).length,
    packs: FOUNDER_GIFT.packs.map(k => ({ k, name: CATALOGUE.products[k].name, n: packs[k] })), recent };
}

/* The Christmas present of 2026 (shopXGift/{uid}: {p, at, reg, own, vip, g}): how many nations chose each pack, and of
   those how many were guests (g), Club members (vip), and new to the Shop's packs (nothing in own) */
export function xmasGiftSummary(docs = [], now = Date.now()) {
  const list = docs.filter(d => d && d.uid && GRANTABLE.includes(d.p)), n = {};
  for (const d of list) { const r = n[d.p] || (n[d.p] = { n: 0, guests: 0, club: 0, fresh: 0 }); r.n++; if (d.g === 1) r.guests++; if (d.vip === 1) r.club++; if (!(Array.isArray(d.own) && d.own.length)) r.fresh++; }
  return { from: XMAS_GIFT.from, until: XMAS_GIFT.until, open: now >= XMAS_GIFT.from && now < XMAS_GIFT.until, chosen: list.length, guests: list.filter(d => d.g === 1).length,
    packs: Object.keys(n).map(k => ({ k, name: CATALOGUE.products[k].name, ...n[k] })).sort((a, b) => b.n - a.n || GRANTABLE.indexOf(a.k) - GRANTABLE.indexOf(b.k)),
    fresh: Object.values(n).reduce((a, r) => a + r.fresh, 0), club: Object.values(n).reduce((a, r) => a + r.club, 0),
    recent: list.map(d => ({ uid: d.uid, p: d.p, at: Number(d.at) || 0, own: Array.isArray(d.own) ? d.own.length : 0 })).sort((a, b) => b.at - a.at).slice(0, 50) };
}
/* The packs admins gave for free (shopGrant/{uid}: {p: {pack: {at, by, why}}}): how many of each, to how many players, and
   the latest, each with who gave it and why */
export function grantSummary(docs = []) {
  const packs = Object.fromEntries(GRANTABLE.map(k => [k, 0])), all = [];
  for (const d of docs) {
    if (!d || !d.uid || !d.p || typeof d.p !== 'object') continue;
    for (const [p, g] of Object.entries(d.p)) {
      if (!Object.hasOwn(packs, p)) continue;
      packs[p]++;
      all.push({ uid: d.uid, p, at: Number(g && g.at) || 0, by: String((g && g.by) || ''), why: String((g && g.why) || '').slice(0, 200) });
    }
  }
  return { total: all.length, players: new Set(all.map(r => r.uid)).size, packs: GRANTABLE.map(k => ({ k, name: CATALOGUE.products[k].name, n: packs[k] })).filter(p => p.n),
    recent: all.sort((a, b) => b.at - a.at).slice(0, 100) };
}

/* Which Club perks members use (Club idea 17, 20 December 2026): of the members now (shop vip.until after now), how many
   used each perk in the last 30 days (shopPerkUse/{uid}: when each was last used), how many member-days in those days
   (shopPerks/{day}), and how many players ever used it. The preview of the Club on the Shop page counts anyone. */
export function perkSummary({ uses = [], days = [], members = [] }, now = Date.now()) {
  const M = new Set(members), since = now - 30 * 864e5, from = new Date(since).toISOString().slice(0, 10);
  const rows = PERKS.map(k => ({ k, members: uses.filter(u => (k === 'preview' || M.has(u.uid)) && Number(u[k]) >= since).length,
    days: days.filter(d => String(d.d || '') >= from).reduce((s, d) => s + (Number(d[k]) || 0), 0), ever: uses.filter(u => Number(u[k]) > 0).length }));
  return { members: M.size, since, rows: rows.sort((a, b) => b.members - a.members || b.days - a.days || PERKS.indexOf(a.k) - PERKS.indexOf(b.k)) };
}
