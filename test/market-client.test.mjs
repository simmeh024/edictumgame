import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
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
    roundStock: x => x, connect: async () => {}, window: { addEventListener() {} },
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
