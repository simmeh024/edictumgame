// Settling and claiming wait for the other nations' land (game/edictum.html, landWait), but never for good: online,
// after LAND_WAIT_MS they go ahead on what the page has (a feed that stalled kept a new capital waiting in the core suite,
// 13 Nov 2026). Offline on the live site they wait for a reload; a game with no server keeps its own map.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const i = src.indexOf("const LAND_LOCAL='there is no Firebase configuration'"), j = src.indexOf('function landWaitMsg(', i);
assert.ok(i > 0 && j > i, 'LAND_LOCAL … landWait sit together');
function kit({ host = 'edictumgame.com', mode = 'world', heard = 0, falls = true, E } = {}) {
  let now = 1e12;
  const warned = [];
  const ctx = vm.createContext({ OBS: null, PV: null, S: { mode }, worldHeardAt: heard, wrHeard: () => ctx.falls, falls, location: { hostname: host },
    window: { __edictum: E, EDICTUM_LAND_STRICT: false }, console: { warn: m => warned.push(m) }, Date: { now: () => now }, Number, Math });
  vm.runInContext(src.slice(i, j).replace(/\bconst (LAND_LOCAL|LAND_KICK_MS)/g, 'var $1').replace('let landKick', 'var landKick'), ctx);
  return { ctx, wait: () => ctx.landWait(), later: ms => { now += ms; }, warned };
}

test('online: waits until the region is in, then nothing', () => {
  const k = kit(); assert.equal(k.wait(), 'wait');
  k.ctx.worldHeardAt = 1; assert.equal(k.wait(), '');
});
/* 19 Dec 2026: the region's nations came seconds before its falls (the sieges), and meanwhile every nation whose capital
   fell stood on the map with its claims: Eternia's map offered 105 land credits where it had 18 */
test('online: the region\'s nations in but not its falls: still waits, and not for good', () => {
  const k = kit({ heard: 1, falls: false }); assert.equal(k.wait(), 'wait');
  k.ctx.falls = true; assert.equal(k.wait(), '');
  const b = kit({ heard: 1, falls: false }); assert.equal(b.wait(), 'wait');
  b.later(b.ctx.LAND_WAIT_MS); assert.equal(b.wait(), '', 'sieges that never come hold nobody up for good');
});
test('a capital is lifted off the map only once the falls are in', () => {
  const i = src.indexOf('function capLift('), g = src.slice(i, src.indexOf('\n', src.indexOf('\n', i) + 1));
  assert.match(g, /!worldHeardAt\|\|!wrHeard\(\)\|\|/, 'capLift waits for wrHeard: a fallen nation still standing would read as owning the land under a capital moved onto its old claims');
});
test('online: never for good — after LAND_WAIT_MS it goes ahead, once warned', () => {
  const k = kit(); assert.equal(k.wait(), 'wait');
  k.later(k.ctx.LAND_WAIT_MS - 1); assert.equal(k.wait(), 'wait');
  k.later(2); assert.equal(k.wait(), ''); assert.equal(k.wait(), '');
  assert.equal(k.warned.length, 1);
  assert.ok(k.ctx.LAND_KICK_MS < k.ctx.LAND_WAIT_MS, 'the region is read again before the wait ends');
});
test('offline on the live site: refused until a reload, however long', () => {
  const k = kit({ mode: 'local', E: { off: true, why: 'start-up took too long' } });
  assert.equal(k.wait(), 'off'); k.later(10 * k.ctx.LAND_WAIT_MS); assert.equal(k.wait(), 'off');
});
test('still starting up (or connecting after the sign-in): waits, but not for good', () => {
  for (const E of [{ state: 'wait', off: false }, { state: 'done', off: false }]) {
    const k = kit({ mode: 'local', E }); assert.equal(k.wait(), 'wait', JSON.stringify(E));
    k.later(k.ctx.LAND_WAIT_MS); assert.equal(k.wait(), '', JSON.stringify(E));
  }
});
test('no server at all, or this computer: its own map, as before', () => {
  assert.equal(kit({ mode: 'local', E: { off: true, why: 'there is no Firebase configuration' } }).wait(), '');
  assert.equal(kit({ mode: 'local', host: '127.0.0.1', E: { off: true, why: 'anonymous sign-in failed' } }).wait(), '');
  assert.equal(kit({ mode: 'local', E: undefined }).wait(), '');
  assert.equal(kit({ mode: 'readonly' }).wait(), '');
});

/* landQueued: the spot queued while the region loaded (13 Nov 2026: a founding-edict place drawn before the region
   was in turned out taken, and the capital never went up in the core suite) */
function queued({ taken = [], sites = [7, 8, 9], k = null, q = 5 } = {}) {
  const i = src.indexOf('function landQueued('), j = src.indexOf('\n}', i) + 2;
  const out = { settled: null, toast: '' };
  const S = { landQ: q, landQk: k, nation: { capital: 'Port Alder', loc: null }, mapMsg: '', mapPick: null };
  const ctx = vm.createContext({ S, landWait: () => '', cellOf: l => (l ? 1 : -1), territory: () => ({}),
    pickProblem: c => (taken.includes(c) ? 'Too close to Eastmere.' : ''), fdSites: () => sites,
    settle: () => { out.settled = S.mapPick; }, toast: m => { out.toast = m; }, render: () => {} });
  vm.runInContext(src.slice(i, j), ctx); ctx.landQueued();
  return { ...out, S };
}
test('a queued spot still free goes up where it was chosen', () => {
  assert.equal(queued({ k: 0 }).settled, 5);
});
test('a founding-edict place found taken: the advisors\' place of the same kind instead', () => {
  const r = queued({ taken: [5], k: 1 });
  assert.equal(r.settled, 8); assert.equal(r.toast, ''); assert.equal(r.S.landQk, null);
});
test('a spot picked by hand, or with no free place of its kind, is only told it is taken', () => {
  const a = queued({ taken: [5] }); assert.equal(a.settled, null); assert.match(a.toast, /could not go up where you chose/);
  const b = queued({ taken: [5, 8], k: 1 }); assert.equal(b.settled, null); assert.match(b.toast, /Too close to Eastmere/);
});

/* 5 Dec 2026: a page older than its region's records (mapPeerStale). The region's listener leaves a newer map's record out of
   this page's map, so its land looks free: Tela tyhate's land office spent 169 credits on The Wandering Isles' land that way
   on 4 Dec, the second after The Wandering Isles was first saved on map 6. */
test('a newer map\'s record in the region: no land while a newer build is out, or for a minute while that is asked', () => {
  let said = '';
  const k = kit({ heard: 1, E: { buildState: () => said } });
  assert.equal(k.wait(), '', 'no such record: nothing');
  k.ctx.mapPeerAhead = 1e12;
  assert.equal(k.wait(), 'stale', 'version.json not answered yet');
  k.later(k.ctx.MAP_PEER_ASK_MS - 1); assert.equal(k.wait(), 'stale');
  k.later(2); assert.equal(k.wait(), '', 'no answer within the minute: the record is not trusted further');
  said = 'new'; assert.equal(k.wait(), 'stale', 'a newer build is out');
  k.later(100 * k.ctx.LAND_WAIT_MS); assert.equal(k.wait(), 'stale', 'until the page reloads, however long');
  said = 'same'; assert.equal(k.wait(), '', 'this build is the latest: a high map version written into a record stops nobody');
  said = 'new'; k.ctx.mapPeerAhead = 0; assert.equal(k.wait(), '', 'the record gone from the region: nothing');
  const s = kit({ heard: 1, E: { buildState: () => 'new' } }); s.ctx.mapPeerAhead = 1e12; s.ctx.OBS = {};
  assert.equal(s.wait(), '', 'an observer claims nothing anyway');
  const q = kit({ heard: 1, E: {} }); q.ctx.mapPeerAhead = 1e12;
  assert.equal(q.wait(), '', 'an adapter that cannot say: as before');
});
test('every land refusal says why, the stale page too', () => {
  const a = src.indexOf('function landWaitMsg('), b = src.indexOf('\n', src.indexOf('function landMsg(', a));
  const ctx = vm.createContext({ REGION: 'Meridian Reach' });
  vm.runInContext(src.slice(a, b), ctx);
  assert.match(ctx.landMsg('stale'), /updated[^]*Reload the page/);
  assert.equal(ctx.landMsg('wait'), ctx.landWaitMsg()); assert.equal(ctx.landMsg('off'), ctx.landOffMsg());
  for (const m of [...src.matchAll(/w==='wait'\?landWaitMsg\(\):landOffMsg\(\)/g)]) assert.fail('a land refusal still maps stale to the offline message: ' + m[0]);
});
