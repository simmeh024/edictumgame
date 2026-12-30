// The World Gateway on the server (30 December 2026; docs/world-gateway.md; functions/gateway.js): a link is filed from the
// asker's saved record, answered by the other side, counted between the two regions, and ended by either. Here against the
// stand-in Firestore of test/ca-fake-db.mjs, with nations of six regions.
//   node --test test/gateway.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { gateway, gwLane } from '../functions/gateway.js';
import { GW, gwWeek, gwShut } from '../functions/gateway-rules.js';
import { nationJSON, refuse } from '../functions/eligibility.js';
import { fakeDb } from './ca-fake-db.mjs';

const H = 36e5, DAY = 24 * H, T0 = Date.UTC(2026, 11, 30, 12); let now = T0; Date.now = () => now;
const port = (t = 1, ln = '') => ({ k: 'airport', s: T0 - 9 * DAY, d: T0 - 8 * DAY, ...(t > 1 ? { tr: t, ln } : {}) });
const nation = (name, reg, t, ln, o = {}) => ({ name, capital: name + 'stad', reg, s: { tour: 40 }, flag: { p: 'bi-h', c: ['#112233', '#ffffff'] }, cities: [{ c: 11, b: t ? [port(t, ln)] : [] }, { c: 12, nm: name + ' Port', b: [] }], ...o });
const WHO = { ann: ['Annland', 'meridian', 4, 'hub'], abe: ['Abeland', 'meridian', 2, 'eng'], bob: ['Bobland', 'frostmarch', 1], cat: ['Catland', 'ashen', 1], dan: ['Danland', 'saffron', 1], eve: ['Eveland', 'frostmarch', 0], fay: ['Fayland', 'coralreach', 1], gus: ['Gusland', 'mistral', 1] };
function world(more = {}) {
  now = T0; const db = fakeDb(more), key = {}, rec = {}; for (const [u, a] of Object.entries(WHO)) { rec[u] = nation(...a); }
  const save = u => db.store.set('nations/' + u, { j: JSON.stringify(rec[u]), reg: rec[u].reg, name: rec[u].name }); Object.keys(rec).forEach(save);
  const deps = { eligibility: async (tx, who) => { const s = await tx.get(db.doc('nations/' + who.uid)); if (!s.exists) refuse('nation_required', 'none'); return { n: nationJSON(s), saved: s }; } };
  let seq = 0; const call = (u, op, d = {}) => gateway(db, { uid: u }, { op, ...d }, deps);
  /* what the game does: pays, saves, and asks the server to file it */
  const offer = async (u, k, d = {}) => { const id = 'link' + String(++seq).padStart(3, '0'); rec[u].gwq = (rec[u].gwq || []).concat({ id, k, t: now, p: {}, ...d }); save(u); key.last = u + '_' + id; const r = await call(u, 'gwOffer', { id }); return { ...r, id, lid: u + '_' + id }; };
  const link = lid => db.store.get('regionLinks/' + lid), st = () => db.store.get('gatewayState/world') || {};
  const yes = (u, lid) => call(u, 'gwAnswer', { lid, yes: true }), no = (u, lid) => call(u, 'gwAnswer', { lid, yes: false });
  return { db, rec, save, call, offer, link, st, yes, no };
}
const code = c => e => { assert.equal(e.details && e.details.code, c, e.message); return true; };
const to = (u, o = {}) => ({ to: u, rg: WHO[u][1], ...o }), DEAL = { ag: ['iron', 100], bg: ['oil', 80] };

test('a flight: asked, told to the other side, accepted, counted between the regions, and ended', async () => {
  const w = world(), r = await w.offer('ann', 'fly', to('bob')); assert.deepEqual([r.ok, r.st, r.lid], [true, 'offered', 'ann_link001']); const V = w.link(r.lid);
  assert.deepEqual([V.an, V.ra, V.bn, V.rb, V.ca, V.cb, V.ln], ['Annland', 'meridian', 'Bobland', 'frostmarch', 11, 11, 'hub']); assert.deepEqual(V.r, ['meridian', 'frostmarch']); assert.deepEqual(V.tr, { ann: 40, bob: 40 }); assert.equal(V.x, T0 + GW.offer); assert.deepEqual(V.fl.bob, w.rec.bob.flag); assert.ok(!('v' in V)); assert.deepEqual(w.st(), {});
  assert.equal((await w.call('ann', 'gwOffer', { id: r.id })).st, 'offered', 'asked twice, filed once'); await assert.rejects(w.yes('cat', r.lid), code('gw_over')); await assert.rejects(w.yes('ann', r.lid), code('gw_over'), 'not by the asker');
  assert.equal((await w.yes('bob', r.lid)).st, 'active'); assert.deepEqual(w.st().n, { 'frostmarch|meridian': 1 }); assert.equal((await w.yes('bob', r.lid)).st, 'active'); assert.deepEqual(w.st().n, { 'frostmarch|meridian': 1 }, 'counted once');
  await assert.rejects(w.call('cat', 'gwEnd', { lid: r.lid }), code('gw_over')); await assert.rejects(w.call('ann', 'gwEnd', { lid: r.lid, off: true }), code('gw_on'), 'an offer taken back too late');
  await w.call('bob', 'gwEnd', { lid: r.lid }); assert.deepEqual(w.st().n, {}); assert.equal(w.link(r.lid).st, 'over'); await w.call('bob', 'gwEnd', { lid: r.lid }); assert.ok(w.link(r.lid), 'it waits until the other side has seen it'); await w.call('ann', 'gwEnd', { lid: r.lid }); assert.ok(!w.link(r.lid)); assert.equal((await w.call('ann', 'gwEnd', { lid: r.lid })).gone, true);
});

test('an offer declined, taken back or run out', async () => {
  const w = world(); let r = await w.offer('ann', 'fly', to('bob')); await w.no('bob', r.lid); assert.equal(w.link(r.lid).st, 'declined'); await assert.rejects(w.yes('bob', r.lid), code('gw_over')); await w.call('ann', 'gwEnd', { lid: r.lid }); assert.ok(!w.link(r.lid));
  r = await w.offer('ann', 'fly', to('bob')); await w.call('ann', 'gwEnd', { lid: r.lid, off: true }); assert.ok(!w.link(r.lid)); r = await w.offer('ann', 'fly', to('bob')); now += GW.offer + 1; await assert.rejects(w.yes('bob', r.lid), code('gw_over')); assert.deepEqual(w.st(), {});
});

test('who may ask: a paid link, a way out, a nation of another open region, with an Airport', async () => {
  const w = world(); await assert.rejects(w.call('ann', 'gwOffer', { id: 'nothing1' }), code('gw_unpaid')); await assert.rejects(w.call('ann', 'gwOffer', { id: '../x' }), /Choose a link/);
  await assert.rejects(w.offer('bob', 'fly', to('ann')), code('gw_none'), 'tier I'); await assert.rejects(w.offer('abe', 'fly', to('bob')), code('gw_none'), 'tier II, no Gateway to fly through'); await assert.rejects(w.offer('ann', 'fly', to('abe')), code('gw_same')); await assert.rejects(w.offer('ann', 'fly', { to: 'bob', rg: 'ashen' }), code('gw_gone')); await assert.rejects(w.offer('ann', 'fly', { to: 'nobody', rg: 'ashen' }), code('gw_gone')); await assert.rejects(w.offer('ann', 'fly', { to: 'npc-frost', rg: 'frostmarch' }), /another region/);
  await assert.rejects(w.offer('ann', 'fly', to('eve')), code('gw_port')); assert.equal((await w.offer('ann', 'cons', to('eve'))).st, 'offered', 'a consulate needs no Airport over there'); w.db.store.set('regionStatus/ashen', { enabled: false }); await assert.rejects(w.offer('ann', 'fly', to('cat')), code('gw_shut'));
  w.rec.ann.reg = 'reach'; w.save('ann'); await assert.rejects(w.offer('ann', 'fly', to('bob')), code('gw_region'), 'no region of the world');
});

test('through a neighbour’s Gateway, or the region’s own', async () => {
  const w = world(), r = await w.offer('abe', 'fly', to('bob', { v: 'ann' })); assert.deepEqual([w.link(r.lid).v, w.link(r.lid).vn, w.link(r.lid).ln], ['ann', 'Annland', '']); await assert.rejects(w.offer('abe', 'fly', to('cat', { v: 'ann' })), code('gw_max'), 'a guest has one of each');
  w.rec.ann.gwno = 1; w.save('ann'); await assert.rejects(w.offer('abe', 'deal', to('cat', { v: 'ann', ...DEAL })), code('gw_none')); delete w.rec.ann.gwno; w.save('ann'); await assert.rejects(w.offer('abe', 'deal', to('cat', { v: 'bob', ...DEAL })), code('gw_none'), 'a host of the same region');
  w.db.store.set('gatewayState/world', { op: { meridian: T0 } }); const d = await w.offer('abe', 'deal', to('cat', { v: 'ann', ...DEAL })); assert.ok(!('v' in w.link(d.lid)), 'through the region’s: nobody takes a share');
});

test('how many: three flights, three trades for a Trade Gateway, one with each nation', async () => {
  const w = world(); await w.offer('ann', 'fly', to('bob')); await assert.rejects(w.offer('ann', 'fly', to('bob')), code('gw_twice')); await w.offer('ann', 'fly', to('cat')); await w.offer('ann', 'fly', to('dan')); await assert.rejects(w.offer('ann', 'fly', to('fay')), code('gw_max'));
  for (const u of ['bob', 'cat', 'dan']) await w.offer('ann', 'deal', to(u, DEAL)); await assert.rejects(w.offer('ann', 'deal', to('fay', DEAL)), code('gw_max')); w.rec.ann.cities[0].b[0].ln = 'grand'; w.save('ann');
  const g = world(); g.rec.ann.cities[0].b[0].ln = 'grand'; g.save('ann'); await g.offer('ann', 'deal', to('bob', DEAL)); await g.offer('ann', 'deal', to('cat', DEAL)); await assert.rejects(g.offer('ann', 'deal', to('dan', DEAL)), code('gw_max'), 'a Grand Gateway has two');
});

test('a trade: whole units, two resources, worth about the same', async () => {
  const w = world(), t = (o, c) => assert.rejects(w.offer('ann', 'deal', to('bob', o)), code(c)); await t({}, 'gw_deal'); await t({ ag: ['iron', 100], bg: ['iron', 100] }, 'gw_deal'); await t({ ag: ['iron', 600], bg: ['oil', 400] }, 'gw_deal'); await t({ ag: ['iron', 500], bg: ['oil', 25] }, 'gw_fair'); const r = await w.offer('ann', 'deal', to('bob', DEAL)); assert.deepEqual([w.link(r.lid).ag, w.link(r.lid).bg], [DEAL.ag, DEAL.bg]);
  await w.yes('bob', r.lid); await w.call('bob', 'gwSync', { L: [{ id: r.lid, sh: 0.254 }] }); assert.deepEqual(w.link(r.lid).sh, { bob: 0.25 }); await w.call('bob', 'gwSync', { L: [{ id: r.lid, sh: 7 }] }); assert.deepEqual(w.link(r.lid).sh, { bob: 0.25 });
});

test('twin cities: one each, and over when a city is gone', async () => {
  const w = world(); await assert.rejects(w.offer('ann', 'twin', to('eve', { ca: 11, cb: 99 })), code('gw_city')); const r = await w.offer('ann', 'twin', to('eve', { ca: 12, cb: 11 })); assert.deepEqual([w.link(r.lid).cn, w.link(r.lid).dn], ['Annland Port', 'Evelandstad']); await assert.rejects(w.offer('ann', 'twin', to('bob', { ca: 11, cb: 11 })), code('gw_max'));
  await w.yes('eve', r.lid); w.rec.abe.cities[0].b[0] = port(4, 'hub'); w.save('abe'); await assert.rejects(w.offer('abe', 'twin', to('eve', { ca: 11, cb: 12 })), code('gw_max_them')); w.rec.eve.cities[0].nm = 'New Eve'; w.save('eve'); await w.call('eve', 'gwSync', { L: [{ id: r.lid }] }); assert.equal(w.link(r.lid).dn, 'New Eve');
  w.rec.eve.cities.shift(); w.save('eve'); await w.call('eve', 'gwSync', { L: [{ id: r.lid }] }); assert.equal(w.link(r.lid).st, 'over'); assert.deepEqual(w.st().n, {});
});

test('a world airline flies with three, takes one more, and lives on without its founder', async () => {
  const w = world(), M = (...u) => ({ nm: 'Seven Seas Air', m: u, rgs: Object.fromEntries(u.map(x => [x, WHO[x][1]])) }); await assert.rejects(w.offer('ann', 'fleet', M('bob')), code('gw_fleet')); await assert.rejects(w.offer('ann', 'fleet', M('bob', 'abe')), code('gw_same')); await assert.rejects(w.offer('ann', 'fleet', M('bob', 'eve')), code('gw_port')); await assert.rejects(w.offer('ann', 'fleet', { ...M('bob', 'cat'), nm: '  ' }), code('gw_name'));
  const r = await w.offer('ann', 'fleet', M('bob', 'cat', 'dan', 'fay')); assert.equal((await w.yes('bob', r.lid)).st, 'offered'); assert.deepEqual(w.st().n || {}, {}); await w.no('dan', r.lid); assert.equal(w.link(r.lid).st, 'offered', 'one that declines stops nobody'); assert.ok(!w.link(r.lid).m.dan); assert.deepEqual(w.link(r.lid).p, ['ann', 'bob', 'cat', 'fay']);
  assert.equal((await w.yes('cat', r.lid)).st, 'active'); assert.equal(Object.keys(w.st().n).length, 3); now += DAY; await w.yes('fay', r.lid); assert.equal(Object.keys(w.st().n).length, 6, 'one that joins later links its region with every other'); await assert.rejects(w.offer('ann', 'fleet', M('bob', 'gus')), code('gw_max'));
  await w.call('ann', 'gwEnd', { lid: r.lid }); let V = w.link(r.lid); assert.deepEqual([V.st, V.a, V.p.length], ['active', 'bob', 3]); assert.ok(!('ann' in V.m)); assert.equal(Object.keys(w.st().n).length, 3); await w.call('cat', 'gwEnd', { lid: r.lid }); V = w.link(r.lid); assert.equal(V.st, 'over', 'two is no airline'); assert.deepEqual(w.st().n, {});
  /* before it flies: leaving is declining, and too few left ends it */
  const q = await w.offer('ann', 'fleet', M('bob', 'cat', 'gus')); await w.yes('bob', q.lid); await w.call('bob', 'gwEnd', { lid: q.lid }); assert.equal(w.link(q.lid).st, 'offered'); await w.no('cat', q.lid); assert.equal(w.link(q.lid).st, 'declined');
});

test('help after a disaster: asked for once a week, three flights at most, one a week from each', async () => {
  const w = world(); await assert.rejects(w.call('bob', 'gwCall', { on: true }), code('gw_nocrisis')); w.rec.bob.inbox = [{ id: 'flood', cr: 1 }]; w.save('bob'); await assert.rejects(w.offer('ann', 'aid', to('bob', { g: { food: 300 } })), code('gw_nohelp')); await w.call('bob', 'gwCall', { on: true }); assert.deepEqual(w.st().help.bob, { nm: 'Bobland', rg: 'frostmarch', t: T0, n: 0 });
  await assert.rejects(w.offer('ann', 'aid', to('bob', { g: { food: 501 } })), code('gw_cargo')); const r = await w.offer('ann', 'aid', to('bob', { g: { food: 300, oil: 100 } })); assert.deepEqual([r.st, w.link(r.lid).cg, w.st().help.bob.n], ['active', { food: 300, oil: 100 }, 1]); assert.deepEqual(w.st().n, {}, 'no link between the regions'); await assert.rejects(w.offer('ann', 'aid', to('bob', { g: { food: 1 } })), code('gw_wait'));
  await assert.rejects(w.call('bob', 'gwTook', { lid: r.lid }), code('gw_unpaid'), 'the cargo is saved first'); w.rec.bob.gwt = [r.lid]; w.save('bob'); await assert.rejects(w.call('cat', 'gwTook', { lid: r.lid }), code('gw_over')); await w.call('bob', 'gwTook', { lid: r.lid }); assert.ok(!w.link(r.lid));
  await w.call('bob', 'gwCall', { on: false }); assert.deepEqual(w.st().help, {}); await assert.rejects(w.call('bob', 'gwCall', { on: true }), code('gw_wait')); now += GW.aid.each; await w.call('bob', 'gwCall', { on: true }); const s = w.st(); s.help.bob.n = 3; w.db.store.set('gatewayState/world', s); await assert.rejects(w.offer('ann', 'aid', to('bob', { g: { food: 1 } })), code('gw_helped'));
});

test('the region’s own Gateway: voted, paid by everyone, never more than it needs, then open', async () => {
  const w = world(), give = (u, g) => Promise.resolve().then(async () => { const id = 'gift' + Math.random().toString(36).slice(2, 8); w.rec[u].gwq = [{ id, k: 'fund', t: now, p: g, g }]; w.save(u); return { id, r: await w.call(u, 'gwFund', { id }) }; });
  await assert.rejects(give('ann', { food: 100 }), code('gw_novote')); w.db.store.set('regionIdentity/meridian', { gw: { ti: 'Meridian Gateway' } }); const a = await give('ann', { food: 5900, iron: 2000 }); assert.deepEqual(a.r.took, { food: 5900, iron: 2000 }); assert.deepEqual((await w.call('ann', 'gwFund', { id: a.id })).took, { food: 5900, iron: 2000 }, 'asked twice, taken once');
  const b = await give('abe', { food: 1000, goods: 4000 }); assert.deepEqual(b.r.took, { food: 100, goods: 4000 }, 'the rest goes back'); assert.equal(b.r.open, 0); const c = await give('abe', { oil: 2500 }); assert.equal(c.r.open, T0); assert.equal(w.st().op.meridian, T0); const F = w.db.store.get('gatewayState/r-meridian'); assert.deepEqual([F.by.ann.n, F.by.abe.n], [7900, 6600]); const d = await give('ann', { food: 100 }); assert.deepEqual(d.r.took, {}, 'nothing more once it is open'); delete w.rec.abe.gwq; assert.equal((await w.offer('abe', 'fly', to('bob'))).st, 'offered');
});

test('the Council’s lane: no new links while it is shut, and what stands stays', async () => {
  const w = world(), r = await w.offer('ann', 'fly', to('bob')), snap = () => w.db.doc('gatewayState/world').get(), lane = close => w.db.runTransaction(async tx => gwLane(tx, w.db, await tx.get(w.db.doc('gatewayState/world')), 'meridian', 'frostmarch', close, now)); await lane(true); assert.equal(gwShut((await snap()).data(), 'frostmarch', 'meridian', now), true);
  await assert.rejects(w.yes('bob', r.lid), code('gw_lane')); await assert.rejects(w.offer('ann', 'cons', to('bob')), code('gw_lane')); assert.equal((await w.offer('ann', 'cons', to('cat'))).st, 'offered'); await lane(false); assert.equal((await w.yes('bob', r.lid)).st, 'active'); await lane(true); assert.equal(w.link(r.lid).st, 'active'); now += GW.lane + 1; assert.equal(gwShut((await snap()).data(), 'frostmarch', 'meridian', now), false);
});

test('the guest book, the week, and a nation that moves to another region', async () => {
  const w = world(), r = await w.offer('ann', 'fly', to('bob')); await assert.rejects(w.call('bob', 'gwSign', { lid: r.lid, x: 'Hello' }), code('gw_over'), 'not before it is accepted'); await w.yes('bob', r.lid); await w.call('bob', 'gwSign', { lid: r.lid, x: '  Lovely <b>coast</b>\n' + 'x'.repeat(200) }); const x = w.link(r.lid).gb.bob.x; assert.ok(x.startsWith('Lovely b coast /b x')); assert.equal(x.length, GW.book); await assert.rejects(w.call('bob', 'gwSign', { lid: r.lid, x: 'see www.example.com' }), code('gw_words'));
  await w.call('bob', 'gwSign', { lid: r.lid, x: '' }); assert.deepEqual(w.link(r.lid).gb, {}); w.db.store.set('rcMute/bob', { until: now + DAY }); await assert.rejects(w.call('bob', 'gwSign', { lid: r.lid, x: 'Hello' }), code('gw_mute')); w.db.store.delete('rcMute/bob');
  now = Date.UTC(2027, 0, 5); await w.call('ann', 'gwSync', { L: [{ id: r.lid }] }); assert.deepEqual([w.st().fair.rg, w.st().w, w.st().last.L.length], ['frostmarch', gwWeek(now), 2], 'a new week has its World Fair'); assert.equal(w.link(r.lid).sy.ann, now);
  w.rec.bob.reg = 'ashen'; w.save('bob'); await w.call('bob', 'gwSync', { L: [{ id: r.lid }] }); assert.equal(w.link(r.lid).st, 'over'); assert.deepEqual(w.st().n, {});
});
