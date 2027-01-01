/* The Chancery Club's pack a month, and the arms in its seal (docs/shop.md › A pack every paid month): which months bring a
   pack, what can be chosen, when it goes back; the seal's drawing for every nation. The server's step is in
   shop-backend.test.mjs and the pages in club-pack-e2e.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { entitlement, packPeriod, pickPeriod, clubPacks, CLUB_PACK_FROM, CATALOGUE, GRANTABLE, PICK_GRACE, PERKS, addMonths, sealHeld } from '../functions/shop-core.js';
import { gameSource } from '../game/source.mjs';
const H = 36e5, DAY = 864e5, T = Date.UTC(2027, 0, 10), MAY = 'functions/shop.js', shopJs = readFileSync(new URL('../' + MAY, import.meta.url), 'utf8');
const tx = (id, product, o = {}) => ({ id, product, ok: true, ck: true, status: 'completed', created: T, paid: T, period: null, sub: '', ...o });
const month = (id, s, o = {}) => tx(id, 'vip', { sub: 'sub_1', created: s, paid: s, period: { s, e: addMonths(s, 1) }, ...o });
const adj = (txn, action = 'refund', status = 'approved') => ({ txn, action, status, type: 'full' });
const subs = { sub_1: { status: 'active', firstTxn: 'txn_a' } };

test('what can be chosen: the packs on sale for good, and only those the shop has a price for', () => {
  const L = clubPacks(T);
  assert.ok(L.length >= 17, 'the packs: ' + L.length);
  for (const p of L) { const P = CATALOGUE.products[p]; assert.equal(P.kind, 'once'); assert.ok(!P.until && !P.giftOnly && !P.choose && GRANTABLE.includes(p), p); }
  for (const p of ['founder', 'signpack', 'winterpack', 'valpack', 'bfpack', 'giftvip', 'pppass', 'vip']) assert.ok(!clubPacks(Date.UTC(2027, 1, 10)).includes(p), p);
  assert.deepEqual(clubPacks(T, p => p === 'medpack'), ['medpack']);
});

test('every paid month brings one, called by its payment: a month, each month of a quarter and a year, a gifted month', () => {
  let e = entitlement({ txs: [month('txn_a', T)], subs, now: T + H });
  assert.deepEqual(e.vip.per, [{ s: T, e: addMonths(T, 1), k: 'txn_a' }]);
  assert.equal(packPeriod(e.vip, T + H).k, 'txn_a'); assert.equal(packPeriod(e.vip, T - 1), null, 'not begun');
  for (const [product, n] of [['vipq', 3], ['vipyear', 12]]) {
    const y = entitlement({ txs: [tx('txn_y', product, { sub: 'sub_1', period: { s: T, e: addMonths(T, n) } })], subs: { sub_1: { status: 'active', firstTxn: 'txn_y' } }, now: addMonths(T, n) - 1 });
    assert.equal(y.vip.per.at(-1).k, 'txn_y_' + (n - 1), product);
    assert.equal(new Set(y.vip.per.map(p => p.k)).size, y.vip.per.length, 'each of its own');
    const packs = {}; let got = 0; /* chosen for month by month */
    for (let i = 0; i < n; i++) { const at = addMonths(T, i) + H, v = entitlement({ txs: [tx('txn_y', product, { sub: 'sub_1', period: { s: T, e: addMonths(T, n) } })], subs: { sub_1: { status: 'active', firstTxn: 'txn_y' } }, now: at }).vip, o = packPeriod(v, at, packs); if (o) { packs[o.k] = { p: 'x', t: at }; got++; } assert.equal(packPeriod(v, at, packs), null, 'one a month'); }
    assert.equal(got, n, product + ': one for each of its months');
  }
  e = entitlement({ txs: [tx('txn_g', 'giftvip', { gift: true, payer: 'a' })], now: T + H });
  assert.equal(packPeriod(e.vip, T + H).k, 'txn_g');
});

test('free days bring none: a founder’s, a month won, a membership an admin gave', () => {
  for (const o of [{ comp: { at: T, until: T + 90 * DAY } }, { shortPrizes: [T] }, { prizes: [T] }]) {
    const e = entitlement({ now: T + H, ...o });
    assert.ok(e.vip, JSON.stringify(o)); assert.equal(packPeriod(e.vip, T + H), null, JSON.stringify(o)); assert.ok(e.vip.per.every(p => !('k' in p)));
  }
  const f = Date.UTC(2026, 11, 20), e = entitlement({ txs: [tx('txn_f', 'founder', { created: f, paid: f })], founderDays: { since: 1 }, now: T });
  assert.ok(e.owns.founder); assert.equal(packPeriod(e.vip, T), null);
});

test('the month under way when they began brings one, a month before it none; a choice stays open five weeks', () => {
  const s = CLUB_PACK_FROM - 5 * DAY, old = CLUB_PACK_FROM - 40 * DAY;
  const e = entitlement({ txs: [month('txn_o', old, { period: { s: old, e: s } }), month('txn_a', s)], subs, now: CLUB_PACK_FROM + H });
  assert.ok(e.vip.per.some(p => p.k === 'txn_o'), 'the month before is still in the list, for its piece');
  assert.equal(pickPeriod(e.vip, CLUB_PACK_FROM + H).k, 'txn_o'); assert.equal(packPeriod(e.vip, CLUB_PACK_FROM + H).k, 'txn_a');
  assert.equal(packPeriod(e.vip, CLUB_PACK_FROM + H, { txn_a: { p: 'medpack', t: 1 } }), null, 'one a month');
  const end = addMonths(s, 1); assert.ok(packPeriod(e.vip, end + PICK_GRACE - 1)); assert.equal(packPeriod(e.vip, end + PICK_GRACE), null);
});

test('owned for good while the month’s payment stands; a refund takes it back; a pack paid for twice is refunded', () => {
  const packs = { txn_a: { p: 'medpack', t: T + H } }, base = { txs: [month('txn_a', T)], subs, packs };
  let e = entitlement({ ...base, now: T + 2 * H }); assert.equal(e.owns.medpack, T + H); assert.deepEqual(e.refunds, []);
  /* left long ago */
  e = entitlement({ ...base, subs: { sub_1: { status: 'canceled', firstTxn: 'txn_a' } }, now: T + 300 * DAY }); assert.ok(e.owns.medpack); assert.ok(!sealHeld('csl-member', e.vip, T + 300 * DAY));
  for (const a of [adj('txn_a'), adj('txn_a', 'chargeback')]) assert.ok(!entitlement({ ...base, adjs: [a], now: T + 2 * H }).owns.medpack, a.action);
  assert.ok(entitlement({ ...base, adjs: [adj('txn_a', 'refund', 'rejected')], now: T + 2 * H }).owns.medpack, 'a refund turned down');
  /* months of one payment: each stands with it; a month this account never paid for stands for nothing */
  const y = { txs: [tx('txn_y', 'vipyear', { sub: 'sub_1', period: { s: T, e: addMonths(T, 12) } })], subs: { sub_1: { status: 'active', firstTxn: 'txn_y' } }, packs: { txn_y: { p: 'medpack', t: T }, txn_y_1: { p: 'orpack', t: T + 40 * DAY }, txn_z: { p: 'cbpack', t: T } }, now: T + 50 * DAY };
  e = entitlement(y); assert.deepEqual(Object.keys(e.owns).sort(), ['medpack', 'orpack']); assert.deepEqual(entitlement({ ...y, adjs: [adj('txn_y')] }).owns, {});
  /* the same pack bought later: that money goes back, the pack stays. Bought before: nothing changes */
  e = entitlement({ ...base, txs: [...base.txs, tx('txn_b', 'medpack', { paid: T + 3 * H })], now: T + 4 * H }); assert.ok(e.owns.medpack); assert.deepEqual(e.refunds.map(r => [r.txn, r.why]), [['txn_b', 'duplicate']]);
  e = entitlement({ ...base, txs: [...base.txs, tx('txn_b', 'medpack', { paid: T - H, created: T - H })], now: T + 4 * H }); assert.equal(e.owns.medpack, T - H); assert.deepEqual(e.refunds, []);
});

test('the step: priced packs on sale, never one owned, the same answer twice, counted as a use, copied at every settling', () => {
  const cut = shopJs.slice(shopJs.indexOf('async function clubPack('), shopJs.indexOf('/* the Chancery seal shown beside'));
  assert.match(cut, /clubPacks\(now, k => !!cfg\.prices\[k\]\)/); assert.match(cut, /runTransaction/); assert.match(cut, /includedIn\(p, owns\)/); assert.match(cut, /perkTx\(tx, uid, 'pack'/);
  assert.ok(PERKS.includes('pack')); assert.match(shopJs, /doc\.packs = packs/); assert.match(shopJs, /d\.step === 'cpack'/);
});

/* ── the seal, drawn by the game's own functions ── */
const src = gameSource(), fn = n => { const i = src.indexOf('\nfunction ' + n + '('); assert.ok(i > 0, n); const end = src.slice(i + 1).match(/\}\n(?=\S)/); let j = i + 1, line; const L = src.slice(i + 1).split('\n'), out = []; for (line of L) { out.push(line); if (line === '}' || out.length === 1 && /\}$/.test(line) && !/\{$/.test(line)) break; } assert.ok(end && j); return out.join('\n'); };
const ctx = vm.createContext({});
vm.runInContext('let czSeq=0;const UN={"c-lion":{n:"Lion"},"c-star":{n:"Star"}},czU=id=>!!UN[id],CZ_ORD={fess:"a fess",chief:"a chief"},LOOKS=new Map(),cz=n=>LOOKS.get(n)||{a:null};'
  + 'function czCharge(k,c,d,flat){return `<path class="ch-${k}" fill="${c}" stroke="${d}" data-flat="${flat}"/>`;}function czShieldPath(s){return "M0,0H100V120Z";}function czDivBody(d,b){return d==="plain"?"":`<path class="div-${d}" fill="${b}"/>`;}'
  + src.slice(src.indexOf('const SEAL_INFO='), src.indexOf('function clubSeals()')) + fn('clubSealArms') + '\n' + fn('clubSealDevice') + '\n' + fn('clubSealSVG')
  + '\nglobalThis.G={arms:(n,a,q)=>{LOOKS.set(n,{a});return clubSealArms(n,q);},svg:clubSealSVG};', ctx);
const { arms, svg } = ctx.G, A = (o = {}) => ({ s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-lion', ct: 'or', on: 1, ...o }), QUILL = 'M9.6,17C10.2,13.2';

test('the seal carries the arms a nation shows; the quill for one that shows none, or prefers it', () => {
  const n = {};
  assert.ok(arms(n, A())); assert.equal(arms(n, A({ on: 0 })), null, 'arms not shown'); assert.equal(arms(n, null), null); assert.equal(arms(n, A(), true), null, 'the quill chosen'); assert.equal(arms(null, A()), null);
  for (const id of ['csl-member', 'csl-brass', 'csl-silver', 'csl-gold', 'csl-grand']) {
    const q = svg(id, null), a = svg(id, arms(n, A()));
    assert.ok(q.includes(QUILL), id + ': the quill'); assert.ok(!a.includes(QUILL) && a.includes('ch-lion') && a.includes('data-flat="1"'), id + ': the charge, in one ink');
    assert.equal(/stroke-dasharray/.test(a), id === 'csl-grand', 'the Grand seal keeps its laurel');
  }
  /* no charge: the shield and how it is divided */
  const d = svg('csl-member', arms(n, A({ c: '', d: 'pale', or: 'fess' }))); assert.ok(d.includes('div-pale') && d.includes('div-fess') && d.includes('clip-path') && !d.includes(QUILL));
  /* no two drawings on a page share an id */
  const ids = [svg('csl-member', A({ c: '' })), svg('csl-member', A({ c: '' }))].flatMap(h => [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1])); assert.equal(new Set(ids).size, ids.length);
});

test('the quill’s choice is published with the seal, and read by every game', () => {
  assert.match(shopJs, /doc\.sealq \? \{ q: 1 \} : \{\}/); assert.match(shopJs, /typeof d\.q === 'boolean'/);
  assert.ok(src.includes('q:cl.q===1') && src.includes('clubSealArms(n,cl.q)') && src.includes('clubSealArms(n,d.sealq)'));
});

/* ── what a month holds, beside Join ── */
const part = readFileSync(new URL('../game/parts/js/2027-01-12-club-pack.js', import.meta.url), 'utf8');
function worth(o) {
  const c = vm.createContext({ console, SHOP_ORDER: ['medpack', 'orpack', 'sparpack'], NOTIF_SOURCES: [], document: { addEventListener() {} }, window: {}, esc: s => String(s), O: o });
  const c0 = { medpack: 199, orpack: 199, sparpack: 149, pppass: 249, vip: 499 };
  vm.runInContext(`const S={mode:'world'},C=${JSON.stringify(c0)},SHOP={cfg:{on:true},local:O.local||null,doc:{}},shopCat=()=>({currency:'EUR',products:Object.fromEntries(Object.entries(C).map(([k,a])=>[k,{kind:k.endsWith('pack')?'once':'x',amount:a}]))}),shopCatP=p=>shopCat().products[p],clubVipCat=()=>({packFrom:'2027-01-02T00:00:00Z'}),
    shopSells=p=>!(O.off||[]).includes(p),shopOwns=p=>(O.owns||[]).includes(p),shopIncl=()=>false,shopCut=(p,a)=>a,shopPay=p=>SHOP.local&&SHOP.local.p[p]||'€'+(C[p]/100).toFixed(2),shopMoney=(k,a)=>k+' '+(a/100).toFixed(2),sspSeasons=()=>[1],sspOn=()=>!!O.pass;`
    + part + '\nglobalThis.out=cpkWorth();', c);
  return c.out;
}
test('beside Join: what the pack and the Season Pass cost by themselves, the pass from the day it is sold, a sum only of known amounts', () => {
  const a = worth({}); assert.match(a, /A pack of your choice/); assert.match(a, /most are €1\.99 on their own/); assert.doesNotMatch(a, /Season Pass|Together/);
  const b = worth({ pass: true }); assert.match(b, /The Par Pari Season Pass<\/span> <span>€2\.49 on its own/); assert.match(b, /Together EUR 4\.48 on their own\. The Club is €4\.99 a month/);
  const k = worth({ pass: true, local: { cur: 'SEK', p: { medpack: '23 kr', orpack: '23 kr', sparpack: '17 kr', pppass: '29 kr', vip: '57 kr' }, a: { medpack: 2300, orpack: 2300, pppass: 2900 } } }); assert.match(k, /23 kr/); assert.match(k, /Together SEK 52\.00/);
  const u = worth({ pass: true, local: { cur: 'SEK', p: { medpack: '23 kr', orpack: '23 kr', sparpack: '17 kr', pppass: '29 kr', vip: '57 kr' } } }); assert.doesNotMatch(u, /Together|NaN/, 'amounts not known: no sum');
  assert.equal(worth({ owns: ['medpack', 'orpack', 'sparpack'] }), '', 'nothing left to choose'); assert.equal(worth({ off: ['vip'] }), '', 'the Club is not on sale');
});
