import test from 'node:test';
import assert from 'node:assert/strict';
import { market } from '../functions/market.js';

/* A serial transaction harness exercises the referee's reads and writes;
   Firestore emulator tests are still needed to verify deployed rules. */
function fixture() {
  const rows = new Map(); let chain = Promise.resolve();
  const ref = path => ({ path });
  const snap = path => {
    const x = rows.get(path);
    return { exists: !!x, createTime: { toMillis: () => x?.generation || 1 }, get: k => x?.data[k], data: () => x?.data };
  };
  const db = { doc: ref, runTransaction(fn) {
    const run = chain.then(async () => {
      const writes = [];
      const tx = { get: async r => snap(r.path), create: (r, d) => writes.push(() => rows.set(r.path, { data: structuredClone(d), generation: 1 })),
        update: (r, d) => writes.push(() => Object.assign(rows.get(r.path).data, structuredClone(d))) };
      const result = await fn(tx); writes.forEach(f => f()); return result;
    }); chain = run.catch(() => {}); return run;
  } };
  const check = async (_tx, who) => {
    const saved = snap('nations/' + who.uid);
    return { n: JSON.parse(saved.get('j')), saved, generation: saved.createTime.toMillis() };
  };
  const putNation = (uid, mkr, extra = {}) => rows.set('nations/' + uid, { generation: 1, data: { reg: 'meridian', j: JSON.stringify({ name: uid, reg: 'meridian', mkr, ...extra }) } });
  const call = (uid, d) => market(db, { uid, registered: true }, d, check);
  return { rows, putNation, call };
}
const terms = { giveResource: 'iron', giveAmount: 15, wantResource: 'goods', wantAmount: 20 };
const maker = () => ({ id: 'offer123', role: 'maker', terms, resource: 'iron', amount: 15, t: Date.now() });
const taker = (id, offer = 'a_offer123') => ({ id, role: 'taker', offer, resource: 'goods', amount: 20, t: Date.now() });

test('posting requires a saved matching reservation and is idempotent', async () => {
  const f = fixture(); f.putNation('a', [maker()]);
  assert.deepEqual(await f.call('a', { op: 'marketPost', id: 'offer123' }), { ok: true });
  assert.equal((await f.call('a', { op: 'marketPost', id: 'offer123' })).duplicate, true);
  f.putNation('b', [{ ...maker(), resource: 'food' }]);
  await assert.rejects(f.call('b', { op: 'marketPost', id: 'offer123' }), e => e.details?.code === 'market_reservation');
});

test('simultaneous acceptances have exactly one winner, and retrying that payment is idempotent', async () => {
  const f = fixture(); f.putNation('a', [maker()]); f.putNation('b', [taker('payment1')]); f.putNation('c', [taker('payment2')]);
  await f.call('a', { op: 'marketPost', id: 'offer123' });
  const req = (uid, id) => f.call(uid, { op: 'marketAccept', offer: 'a_offer123', id });
  const results = await Promise.allSettled([req('b', 'payment1'), req('c', 'payment2')]);
  assert.equal(results.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal(results.filter(x => x.status === 'rejected').length, 1);
  const o = f.rows.get('nationMarket/a_offer123').data;
  assert.equal((await req(o.acceptedBy, o.acceptedReservation)).duplicate, true);
});

test('war and a changed or missing maker reservation prevent acceptance', async () => {
  const f = fixture(); f.putNation('a', [maker()]); f.putNation('b', [taker('payment1')], { wars: { a: { t: 20 } } });
  await f.call('a', { op: 'marketPost', id: 'offer123' });
  await assert.rejects(f.call('b', { op: 'marketAccept', offer: 'a_offer123', id: 'payment1' }), e => e.details?.code === 'market_war');
  f.putNation('a', []); f.putNation('b', [taker('payment1')]);
  await assert.rejects(f.call('b', { op: 'marketAccept', offer: 'a_offer123', id: 'payment1' }), e => e.details?.code === 'market_owner');
});

test('release prevents a delayed acceptance, while a completed acceptance cannot be released', async () => {
  const f = fixture(); f.putNation('a', [maker()]); f.putNation('b', [taker('payment1'), taker('payment2')]);
  await f.call('a', { op: 'marketPost', id: 'offer123' });
  assert.equal((await f.call('b', { op: 'marketRelease', id: 'payment1' })).ok, true);
  await assert.rejects(f.call('b', { op: 'marketAccept', offer: 'a_offer123', id: 'payment1' }), e => e.details?.code === 'market_released');
  await f.call('b', { op: 'marketAccept', offer: 'a_offer123', id: 'payment2' });
  await assert.rejects(f.call('b', { op: 'marketRelease', id: 'payment2' }), e => e.details?.code === 'market_filed');
});
