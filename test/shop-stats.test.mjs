// The Shop statistics page's counting (functions/shop-stats.js), on hand-made billing records: no emulator needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { shopSummary, founderGiftSummary, xmasGiftSummary, grantSummary, parseEcb, DAY, mixSummary, clubCohorts, MIX } from '../functions/shop-stats.js';
import { gameSource } from '../game/source.mjs';

const NOW = Date.parse('2026-11-03T12:00:00Z');
const tx = (id, product, o = {}) => ({ id, product, uid: 'u-' + id, status: 'completed', ck: true, paid: NOW - DAY / 2, cur: 'EUR', total: 999, env: 'live', ...o });
function records() {
  return {
    txs: [
      tx('txn_a', 'founder'),
      tx('txn_b', 'idpack', { total: 6267, cur: 'MXN', paid: NOW - 10 * DAY }),
      tx('txn_c', 'idpack', { total: 299 }),                              // refunded
      tx('txn_d', 'vip', { total: 499, sub: 'sub_1', paid: NOW - 40 * DAY }),
      tx('txn_e', 'vip', { total: 499, sub: 'sub_1', ck: false, uid: 'u-txn_d' }), // its renewal
      tx('txn_f', 'founder', { gift: true, payer: 'u-txn_a', uid: 'u-friend' }),
      tx('txn_s', 'founder', { env: 'sandbox' })                          // a sandbox test on the live shop
    ],
    subs: [{ id: 'sub_1', uid: 'u-txn_d', status: 'active', firstTxn: 'txn_d', cancelAt: NOW + 5 * DAY }, { id: 'sub_2', uid: 'u-x', status: 'canceled' }],
    adjs: [{ txn: 'txn_c', action: 'refund', type: 'full', status: 'approved' }, { txn: 'txn_b', action: 'refund', type: 'full', status: 'pending_approval' }],
    cks: [{ id: 'txn_a', product: 'founder', at: NOW - DAY, env: 'live' }, { id: 'txn_x', product: 'founder', at: NOW - DAY, env: 'live' },
      { id: 'txn_y', product: 'vip', at: NOW - 40 * DAY, env: 'live' }]
  };
}

test('sales, refunds and takings per currency', () => {
  const s = shopSummary(records(), NOW, 'live');
  assert.equal(s.sold, 6);
  assert.equal(s.kept, 5);
  assert.equal(s.refunded, 1);
  assert.equal(s.pendingRefunds, 1);
  assert.equal(s.gifts, 1);
  assert.deepEqual(s.money, { EUR: 999 + 999 + 499 + 499, MXN: 6267 });
  assert.deepEqual(s.refundedMoney, { EUR: 299 });
  assert.equal(s.listKept, 999 + 249 + 499 + 499 + 999);
  assert.equal(s.sold1, 4);
  assert.equal(s.sold30, 5);
  assert.equal(s.buyers, 4); // a, b, c, d (the gift's payer is a)
});

test('products, Club and checkouts', () => {
  const s = shopSummary(records(), NOW, 'live');
  const by = Object.fromEntries(s.products.map(p => [p.k, p]));
  assert.equal(by.founder.sold, 2);
  assert.equal(by.founder.gifts, 1);
  assert.equal(by.idpack.refunded, 1);
  assert.equal(by.vip.kept, 2);
  assert.deepEqual(s.club, { members: 1, canceling: 1, monthlyList: 499, status: { active: 1, canceled: 1 } });
  assert.deepEqual(s.checkouts, { opened30: 2, paid30: 1 });
  assert.equal(s.days.length, 60);
  assert.equal(s.days.at(-1).n, 4);
  assert.equal(s.recent[0].refund, '');
  assert.equal(s.recent.find(r => r.id === 'txn_e').renewal, true);
  assert.equal(s.recent.find(r => r.id === 'txn_c').refund, 'refunded');
});

test('a basket counts as a sale of each product in it, each line refunded on its own', () => {
  const r = records();
  r.txs.push(tx('txn_bk', 'basket', { total: 897, products: ['orpack', 'sailpack', 'cbpack'], items: [{ i: 'txnitm_or1', p: 'orpack', tot: 299 }, { i: 'txnitm_sl1', p: 'sailpack', tot: 299 }, { i: 'txnitm_cb1', p: 'cbpack', tot: 299 }] }));
  r.adjs.push({ txn: 'txn_bk', action: 'refund', type: 'full', status: 'approved', all: false, full: ['txnitm_sl1'] });
  r.cks.push({ id: 'txn_bk', product: 'basket', products: ['orpack', 'sailpack', 'cbpack'], at: NOW - DAY, env: 'live' });
  const s = shopSummary(r, NOW, 'live'), by = Object.fromEntries(s.products.map(p => [p.k, p]));
  assert.equal(s.sold, 6 + 3); assert.equal(s.kept, 5 + 2); assert.equal(s.refunded, 1 + 1);
  assert.deepEqual(s.money, { EUR: 999 + 999 + 499 + 499 + 299 + 299, MXN: 6267 });
  assert.deepEqual(s.refundedMoney, { EUR: 299 + 299 });
  assert.equal(by.orpack.kept, 1); assert.equal(by.sailpack.refunded, 1); assert.deepEqual(by.cbpack.money, { EUR: 299 });
  assert.equal(by.sailpack.opened30, 1);
  const row = s.recent.find(x => x.id === 'txn_bk');
  assert.deepEqual(row.products, ['orpack', 'sailpack', 'cbpack']); assert.equal(row.refund, 'part refunded'); assert.equal(row.total, 897);
});

test('without an environment every record counts', () => {
  assert.equal(shopSummary(records(), NOW).sold, 7);
});

test('the founders’ thank-you gift: choices by pack, against the founders there are now', () => {
  const choices = [{ uid: 'f1', p: 'cbpack', at: NOW - DAY, fno: 1 }, { uid: 'f2', p: 'orpack', at: NOW - 2 * DAY, fno: 2 }, { uid: 'f3', p: 'cbpack', at: NOW - 3 * DAY, fno: 3 },
    { uid: 'gone', p: 'sailpack', at: NOW - 4 * DAY, fno: 4 }];
  const g = founderGiftSummary(choices, ['f1', 'f2', 'f3', 'f5', 'f6'], NOW);
  assert.deepEqual(g.packs.map(x => [x.k, x.n]), [['cbpack', 2], ['sailpack', 1], ['orpack', 1]], 'in the order the pop-up offers them');
  assert.equal(g.chosen, 4); assert.equal(g.founders, 5); assert.equal(g.waiting, 2, 'two founders have not chosen');
  assert.equal(g.open, true); assert.equal(g.until, Date.parse('2026-12-01T00:00:00Z'));
  assert.deepEqual(g.recent.map(r => r.uid), ['f1', 'f2', 'f3', 'gone'], 'newest first');
  assert.equal(g.recent.find(r => r.uid === 'gone').founder, false, 'a refunded founder keeps the choice on the list, marked');
  assert.equal(founderGiftSummary([], [], Date.parse('2026-12-01T00:00:00Z')).open, false, 'closed from 1 December');
});

test('the ECB’s reference rates: a day and each currency per euro, or nothing without a peso rate', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope><Cube><Cube time='2026-11-11'>
    <Cube currency='USD' rate='1.1127'/><Cube currency='JPY' rate='177.18'/><Cube currency='MXN' rate='20.7623'/><Cube currency='XXX' rate='0'/></Cube></Cube></gesmes:Envelope>`;
  assert.deepEqual(parseEcb(xml), { date: '2026-11-11', rates: { USD: 1.1127, JPY: 177.18, MXN: 20.7623 } }, 'a rate that is not positive is left out');
  assert.equal(parseEcb(xml.replace("<Cube currency='MXN' rate='20.7623'/>", '')), null);
  assert.equal(parseEcb('<html>Service unavailable</html>'), null);
  assert.equal(parseEcb(undefined), null);
});

/* the page's own money helpers (game/edictum.html), run on their own */
function pageMoney() {
  const src = gameSource();
  /* up to the page, which is a lazy page since 19 Dec 2026 (game/lazy/shopstats.js); the money helpers stay in the game */
  const a = src.indexOf('function shMoney('), b = src.indexOf('function adminShopView(){', a);
  assert.ok(a > 0 && b > a);
  const ctx = vm.createContext({ stN: v => String(v), Intl });
  vm.runInContext(src.slice(a, b) + ';this.T={shTo,shTwo,shSumTwo,shAsPaid,shOther};', ctx);
  return ctx.T;
}
test('every amount in euro and peso, converted at the ECB rate; what has no rate stays as paid', () => {
  const T = pageMoney(), fx = { date: '2026-11-11', rates: { MXN: 20, USD: 1.25, JPY: 160 } };
  assert.equal(T.shTo(999, 'EUR', 'MXN', fx), 19980);
  assert.equal(T.shTo(20939, 'MXN', 'EUR', fx), 1047, 'MX$209.39 is €10.47 (rounded to the cent)');
  assert.equal(T.shTo(1000, 'USD', 'MXN', fx), 16000, '$10 is €8, so MX$160');
  assert.equal(T.shTo(1600, 'JPY', 'EUR', fx), 1000, 'yen have no smaller unit');
  assert.equal(T.shTo(500, 'ARS', 'EUR', fx), null, 'no ECB rate');
  assert.equal(T.shTwo(999, 'EUR', fx), '€9.99 · MX$199.80');
  assert.equal(T.shTwo(999, 'EUR', fx, true), '€9.99<span class="adsh-alt">MX$199.80</span>');
  assert.equal(T.shTwo(999, 'EUR', null), '€9.99', 'no rates: euro only');
  assert.equal(T.shSumTwo({ EUR: 299, MXN: 20939, USD: 1000 }, fx), '€21.46 · MX$429.19', '2.99 + 10.47 + 8.00 euro; 59.80 + 209.39 + 160.00 peso');
  assert.match(T.shSumTwo({ EUR: 299, ARS: 50000 }, fx), /^€2\.99 · MX\$59\.80 \+ ARS.*500\.00 <span class="hint">\(no ECB rate\)<\/span>$/);
  assert.equal(T.shSumTwo({}, fx, 'none'), 'none');
  assert.equal(T.shSumTwo({ EUR: 299, MXN: 20939 }, null), 'MX$209.39 · €2.99', 'no rates: by currency, as before');
  assert.equal(T.shAsPaid({ MXN: 20939 }), '', 'one currency of the two says nothing more');
  assert.match(T.shAsPaid({ EUR: 299, MXN: 20939 }), /as paid: MX\$209\.39 · €2\.99/);
  assert.match(T.shAsPaid({ USD: 1000 }), /as paid: US\$10\.00/);
  assert.equal(T.shOther(299, 'EUR', fx), ' <span class="hint">≈ MX$59.80</span>');
  assert.equal(T.shOther(1000, 'USD', fx), ' <span class="hint">≈ €8.00 · MX$160.00</span>');
});

test('packs admins gave: counted per pack and per player, newest first, never anything that is not a pack', () => {
  const g = grantSummary([
    { uid: 'u1', p: { mayapack: { at: 300, by: 'adm1', why: 'Contest prize' }, cbpack: { at: 100, by: 'adm2', why: 'Tester' } } },
    { uid: 'u2', p: { mayapack: { at: 200, by: 'adm1', why: 'x'.repeat(400) }, founder: { at: 400 }, nope: { at: 500 } } },
    { uid: 'u3' }, null, { p: { orpack: { at: 1 } } }
  ]);
  assert.equal(g.total, 3); assert.equal(g.players, 2);
  assert.deepEqual(g.packs.map(p => [p.k, p.n]).sort(), [['cbpack', 1], ['mayapack', 2]]);
  assert.equal(g.packs.find(p => p.k === 'mayapack').name, 'Mayan Pack');
  assert.deepEqual(g.recent.map(r => [r.uid, r.p, r.at]), [['u1', 'mayapack', 300], ['u2', 'mayapack', 200], ['u1', 'cbpack', 100]]);
  assert.equal(g.recent[0].by, 'adm1'); assert.equal(g.recent[0].why, 'Contest prize'); assert.equal(g.recent[1].why.length, 200);
  assert.deepEqual(grantSummary([]), { total: 0, players: 0, packs: [], recent: [] });
});

test('where the money comes from: the purchases kept, at list price, in four parts that do not overlap', () => {
  const s = shopSummary(records(), NOW, 'live');
  assert.deepEqual(MIX, ['founder', 'club', 'packs', 'gifts']);
  /* founder: txn_a; Club: txn_d and its renewal txn_e; packs: txn_b (its refund only asked); a gift: txn_f.
     txn_c was refunded and the sandbox one is not this shop's */
  assert.deepEqual(s.mix.map(x => [x.k, x.n, x.list]), [['founder', 1, 999], ['club', 2, 998], ['packs', 1, 249], ['gifts', 1, 999]]);
  assert.equal(s.mix.reduce((a, x) => a + x.list, 0), s.listKept, 'the parts add up to what was taken at list price');
  /* a basket's kept lines are packs; its refunded line is not counted; a gifted Club month is a gift */
  const r = records();
  r.txs.push(tx('txn_bk', 'basket', { products: ['orpack', 'sailpack'], items: [{ i: 'i1', p: 'orpack', tot: 199 }, { i: 'i2', p: 'sailpack', tot: 299 }] }),
    tx('txn_gm', 'giftvip', { gift: true, payer: 'u-a', uid: 'u-b' }), tx('txn_open', 'founder', { status: 'billed' }));
  r.adjs.push({ txn: 'txn_bk', action: 'refund', type: 'full', status: 'approved', all: false, full: ['i2'] });
  const m = Object.fromEntries(mixSummary(r.txs.filter(t => t.env === 'live'), r.adjs).map(x => [x.k, x]));
  assert.deepEqual([m.packs.n, m.packs.list], [2, 249 + 199]);
  assert.deepEqual([m.gifts.n, m.gifts.list], [2, 999 + 499]);
  assert.deepEqual([m.founder.n], [1], 'a payment not completed is not counted');
});

test('the Club’s health: every subscription once, a booked cancellation before its status', () => {
  const s = shopSummary(records(), NOW, 'live');
  assert.deepEqual(s.clubHealth, { active: 0, canceling: 1, past_due: 0, paused: 0, ended: 1, other: 0 });
  const h = shopSummary({ subs: [{ status: 'active' }, { status: 'trialing' }, { status: 'past_due' }, { status: 'past_due', cancelAt: NOW + DAY },
    { status: 'paused' }, { status: 'canceled' }, { status: 'canceled', cancelAt: NOW + DAY }, { status: 'weird' }, {}] }, NOW).clubHealth;
  assert.deepEqual(h, { active: 2, canceling: 1, past_due: 1, paused: 1, ended: 2, other: 2 });
  assert.equal(Object.values(h).reduce((a, b) => a + b, 0), 9, 'each subscription counted once');
});

test('the Club by the month members joined: still paid in month 2, 3…, once each month has begun', () => {
  const at = iso => Date.parse(iso), sub = (id, s, paid, o = {}) => tx('txn_' + id + paid, o.p || 'vip', { sub: s, paid: at(paid), uid: 'u-' + s, ...o });
  const txs = [
    sub('a1', 'A', '2026-08-10T09:00:00Z'), sub('a2', 'A', '2026-09-10T09:00:00Z', { ck: false }), sub('a3', 'A', '2026-10-10T09:00:00Z', { ck: false }), // 3 months, the 4th not due
    sub('b1', 'B', '2026-08-20T09:00:00Z'),                                                    // one month, then gone
    sub('c1', 'C', '2026-08-05T09:00:00Z', { p: 'vipyear' }),                                   // a year paid
    sub('d1', 'D', '2026-10-25T09:00:00Z'),                                                    // refunded: no member
    sub('e1', 'E', '2026-11-03T06:00:00Z'),                                                    // joined today
    sub('f1', 'F', '2026-10-02T12:00:00Z'), sub('f2', 'F', '2026-11-02T13:00:00Z', { ck: false }), // renewed yesterday
    sub('g1', 'G', '2026-10-03T00:00:00Z'),                                                    // due today: a day's grace
    tx('txn_gift', 'giftvip', { gift: true }), tx('txn_x', 'vip', { sub: 'X', paid: at('2026-09-01T00:00:00Z'), status: 'billed' })
  ];
  const adjs = [{ txn: 'txn_d12026-10-25T09:00:00Z', action: 'refund', type: 'full', status: 'approved' }];
  assert.deepEqual(clubCohorts(txs, adjs, NOW).map(c => ({ ...c })), [
    { m: '2026-08', n: 3, of: [3, 3, 3], kept: [3, 2, 2] },
    { m: '2026-10', n: 2, of: [2, 1], kept: [2, 1] },
    { m: '2026-11', n: 1, of: [1], kept: [1] }
  ]);
  assert.equal(shopSummary({ txs }, NOW).cohorts.find(c => c.m === '2026-10').n, 3, 'the summary carries them; without its refund, D is an October member too');
});

test('the Christmas present: how many nations chose each pack, guests counted apart', () => {
  const at = Date.parse('2026-12-25T12:00:00Z'), g = xmasGiftSummary([{ uid: 'a', p: 'sagapack', at }, { uid: 'b', p: 'sagapack', at: at + 5, g: 1, own: [] }, { uid: 'c', p: 'idpack', at: at + 2, vip: 1, own: ['founder', 'orpack'] }, { uid: 'd', p: 'founder', at }, { p: 'idpack', at }, null], at);
  assert.equal(g.chosen, 3); assert.equal(g.guests, 1); assert.equal(g.open, true);
  assert.deepEqual(g.packs.map(p => [p.k, p.n, p.fresh, p.club, p.guests]), [['sagapack', 2, 2, 0, 1], ['idpack', 1, 0, 1, 0]], 'who chose what: new to the Shop, in the Club, a guest');
  assert.equal(g.fresh, 2); assert.equal(g.club, 1); assert.deepEqual(g.recent.map(r => r.own), [0, 2, 0]); assert.deepEqual(g.recent.map(r => r.uid), ['b', 'c', 'a']);
  assert.equal(xmasGiftSummary([], Date.parse('2027-01-09T00:00:00Z')).open, false);
});
