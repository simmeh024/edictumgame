import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const start = html.indexOf('/* Nation market: reservations');
/* the market block alone: it ends where the next section's banner begins, or at the tail of the game if it is still
   the last one. Blocks are added at the end of the game, so slicing all the way to the tail would sweep in whatever
   came after and run it in this bare context. */
const banner = html.indexOf('\n/* ─────────', start);
const tail = html.indexOf("if(hot&&typeof hot.snapshot", start);
const end = banner > start ? Math.min(banner, tail) : tail;
assert.ok(start > 0 && end > start);
const source = html.slice(start, end);
function game() {
  const c = vm.createContext({ NORM_HOOKS: [], COMMIT_HOOKS: [], HELP_EXT: [], RES: ['food','timber','iron','oil','goods'],
    clone: structuredClone, num0: x => Number(x) || 0, stockNow: n => ({ ...n.stock }), stockCap: () => 400,
    roundStock: x => x, connect: async () => {},
    /* the rare goods (gold): the game's own are in the gold section, test/gold.test.mjs; here they keep a tally */
    RARE: ['gold'], isRare: r => r === 'gold', rareNow: (n, r) => (n.au?.v || 0) + (n._rare?.[r] || 0),
    rareAdd: (n, r, by) => { n._rare = n._rare || {}; n._rare[r] = (n._rare[r] || 0) + by; }, window: { addEventListener() {} },
    document: { addEventListener() {}, activeElement: null }, setInterval() {}, Date, Map, Number, Math });
  vm.runInContext(source, c); return c;
}
const entry = { id:'offer123', role:'maker', resource:'iron', amount:15, t:1,
  terms:{ giveResource:'iron', giveAmount:15, wantResource:'goods', wantAmount:20 } };

test('the market code is valid JavaScript', () => {
  const code = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  assert.doesNotThrow(() => new vm.Script(code));
});
test('a reservation deducts once and survives normalization', () => {
  const c=game(), n={ stock:{ iron:30, goods:0 }, _mkReserve:structuredClone(entry) };
  c.COMMIT_HOOKS[0](n, null, 10);
  assert.equal(n.stock.iron,15); assert.equal(n.mkr.length,1);
  n._mkReserve=structuredClone(entry); c.COMMIT_HOOKS[0](n,null,11);
  assert.equal(n.stock.iron,15); assert.equal(n.mkr.length,1);
  const restored={}; c.NORM_HOOKS[0](restored,n); assert.equal(restored.mkr[0].id,'offer123');
});
test('settlement never drops a payment that cannot fit and cannot credit it twice', () => {
  const c=game(), n={ stock:{iron:15,goods:390},mkr:[structuredClone(entry)],_mkDone:{id:'offer123',resource:'goods',amount:20} };
  c.COMMIT_HOOKS[0](n,null,10); assert.equal(n.stock.goods,390); assert.equal(n.mkr.length,1);
  n.stock.goods=370; n._mkDone={id:'offer123',resource:'goods',amount:20}; c.COMMIT_HOOKS[0](n,null,11);
  assert.equal(n.stock.goods,390); assert.equal(n.mkr.length,0);
  n._mkDone={id:'offer123',resource:'goods',amount:20}; c.COMMIT_HOOKS[0](n,null,12); assert.equal(n.stock.goods,390);
});
const goldEntry = { id:'gold12345', role:'maker', resource:'gold', amount:4, t:1,
  terms:{ giveResource:'gold', giveAmount:4, wantResource:'food', wantAmount:200 } };
test('gold is reserved from the gold balance, never from the stockpile, and only when there is enough', () => {
  const c=game();
  assert.ok(vm.runInContext('mkTerms',c)(goldEntry.terms)); assert.ok(vm.runInContext('mkEntry',c)(goldEntry));
  assert.ok(!vm.runInContext('mkTerms',c)({ ...goldEntry.terms, giveResource:'silver' }));
  const poor={ stock:{ food:100 }, au:{ v:3, t:1 }, _mkReserve:structuredClone(goldEntry) };
  c.COMMIT_HOOKS[0](poor,null,10); assert.equal(poor.mkr, undefined); assert.equal(poor._rare, undefined);
  const n={ stock:{ food:100 }, au:{ v:6.5, t:1 }, _mkReserve:structuredClone(goldEntry) };
  c.COMMIT_HOOKS[0](n,null,10);
  assert.equal(n._rare.gold,-4); assert.equal(n.stock.food,100); assert.equal(n.mkr.length,1);
  const restored={}; c.NORM_HOOKS[0](restored,n); assert.equal(restored.mkr[0].resource,'gold');
});
test('the game has no upper limit on an amount either, only what the nation holds (19 Dec 2026; it was 300)', () => {
  const c=game(), terms={ giveResource:'gold', giveAmount:1200, wantResource:'food', wantAmount:90000 };
  assert.ok(vm.runInContext('mkTerms',c)(terms));
  assert.ok(!vm.runInContext('mkTerms',c)({ ...terms, giveAmount:2**53 }));
  const e={ id:'goldbig123', role:'maker', resource:'gold', amount:1200, t:1, terms };
  assert.ok(vm.runInContext('mkEntry',c)(e));
  const poor={ stock:{ food:100 }, au:{ v:1199, t:1 }, _mkReserve:structuredClone(e) };
  c.COMMIT_HOOKS[0](poor,null,10); assert.equal(poor.mkr, undefined); assert.equal(poor._rare, undefined);
  const rich={ stock:{ food:100 }, au:{ v:1500, t:1 }, _mkReserve:structuredClone(e) };
  c.COMMIT_HOOKS[0](rich,null,10); assert.equal(rich._rare.gold,-1200); assert.equal(rich.mkr.length,1);
  const restored={}; c.NORM_HOOKS[0](restored,rich); assert.equal(restored.mkr[0].amount,1200);
  const iron={ id:'ironbig123', role:'maker', resource:'iron', amount:350, t:1, terms:{ giveResource:'iron', giveAmount:350, wantResource:'gold', wantAmount:7 } };
  const n={ stock:{ iron:390 }, _mkReserve:structuredClone(iron) }; c.COMMIT_HOOKS[0](n,null,10);
  assert.equal(n.stock.iron,40); assert.equal(n.mkr.length,1);
  assert.doesNotMatch(vm.runInContext('mkView',c).toString(), /max="300"/);
  /* but never more of a material than the whole stockpile could hold, or the delivery would wait for ever (cap 400 here) */
  c.S={ nation:{ stock:{} } }; const big=vm.runInContext('mkTooBig',c);
  assert.equal(big('food',400),false); assert.equal(big('food',401),true); assert.equal(big('gold',90000),false);
});
test('gold delivered by the market needs no stockpile room and is credited once', () => {
  const c=game(), full={ stock:{ food:400 }, mkr:[{ id:'take12345', role:'taker', resource:'food', amount:200, t:1, offer:'someone_gold12345' }] };
  full._mkDone={ id:'take12345', resource:'gold', amount:4 }; c.COMMIT_HOOKS[0](full,null,10);
  assert.equal(full._rare.gold,4); assert.equal(full.mkr.length,0); assert.equal(full.stock.food,400);
  full._mkDone={ id:'take12345', resource:'gold', amount:4 }; c.COMMIT_HOOKS[0](full,null,11); assert.equal(full._rare.gold,4);
});
