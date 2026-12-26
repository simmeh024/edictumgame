// A joint venture is counted for the nation that proposed it, however long the answer took (VIT-KYJNY, 22 Dec 2026).
// A nation proposed a border road and paid its half. While that waited for the answer, the page was opened where the list of
// ventures was behind (the database's copy on that device, from before the offer): it took its own for gone and gave the
// half back. The neighbour then accepted, the road was built, and nothing was left to count: no Common Ground, and the ambition
// Build a joint venture stayed open. Seven nations of 49 were short that day, all of them proposers.
// The game's own jvTick and commit hook run here (game/parts/js/0860-joint-ventures.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, 'not found: ' + a.slice(0, 60)); const j = html.indexOf(b, i + 1); assert.ok(j > i, 'no end: ' + b.slice(0, 60)); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x));
const MIN = 60e3, DAY = 86400000, NOW = Date.UTC(2026, 11, 21, 9), VID = 'me_wait0001';

/* the game around the ventures: a nation, its stockpile, and a server whose answer each test sets */
function world({ entry = {}, list = [], server = [], down = false, tly = {}, founded = NOW - 30 * DAY } = {}) {
  let now = NOW;
  const log = { asked: 0, toasts: [], commits: 0 };
  const ctx = vm.createContext({
    console, Promise, DAY, OBS: '', PV: false, tabPassive: false, remoteDirty: false, remoteBusy: false, saveFailed: false,
    COMMIT_HOOKS: [], NORM_HOOKS: [], RES: ['food', 'timber', 'iron', 'oil', 'goods'], GW_MAX: 100,
    Date: class extends Date { static now() { return now; } }, myId: () => 'me', clone: plain, setTimeout: () => 0, setInterval: () => 0,
    num0: v => typeof v === 'number' && isFinite(v) ? v : 0, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), cap1: s => s, nameOf: x => x, fmtDur: () => '', list: a => a.join(', '),
    stockNow: n => ({ food: 0, timber: 0, iron: 0, oil: 0, goods: 0, ...(n.stock || {}) }), stockLimit: (n, r, v) => v, roundStock: st => st,
    tallyOf: (n, k) => (n && n.tly && n.tly[k]) || 0, gbBump: (n, k, by) => { n.tly = { ...(n.tly || {}), [k]: ((n.tly || {})[k] || 0) + by }; },
    localStorage: { getItem: () => null, setItem: () => {} }, territory: () => ({}), jvState: () => 'building', jvName: () => 'the border road', jvNorm: (id, d) => d.bad ? null : { id, ...d },
    jvVoid: () => false, jvIn: () => true, jvMembers: V => V.m || V.p, jvIsLine: V => Array.isArray(V.m), jvOther: (V, me) => V.p.find(x => x !== me), jvNowLine: V => ({ m: V.p }),
    toast: t => log.toasts.push(t), alReq: async () => ({ ok: true, st: 'offered' }),
  });
  ctx.S = { mode: 'world', nation: { name: 'Askland', founded, stock: { food: 100 }, tly }, db: { doc: path => ({ server: async () => {
    log.asked++; log.q = path; if (down) throw new Error('offline');
    const d = server.find(x => 'ventures/' + x.id === path); return { id: path.split('/')[1], exists: !!d, data: () => d }; } }) } };
  ctx.commit = n => { log.commits++; for (const h of ctx.COMMIT_HOOKS) h(n, ctx.S.nation, now); ctx.S.nation = n; };
  vm.runInContext([cut('const JV_RULES={', '\nconst JV='), 'const JV={docs:new Map(),ready:true,busy:"",tick:"",ask:{},tries:{}};', cut('const JV_K={', '\nfunction jvGives('),
    cut('function jvList(id)', '\n'), cut('function jvCostAt(', '\nfunction jvBuildHours('), cut('function jvEntries(n)', '/* why this nation cannot propose'), cut('COMMIT_HOOKS.push((n,old,now)=>{\n  if(!n||n.npc||!n.name)return [];now=now||Date.now();\n  const p=n._jv,', "\nNORM_HOOKS.push((n,d)=>{\n  const cell="),
    'function jvRecount(){}', cut('function jvGiveBack(k)', '\nfunction jvToast('), 'function jvToast(){}\nasync function jvFile(){return "wait";}', cut('const JV_SRV={', '\nsetInterval(()=>{try{jvTick();'), 'this.JV=JV;this.jvTick=jvTick;'].join('\n'), ctx);
  if (entry) ctx.S.nation.jvp = [{ id: 'wait0001', w: 'a', k: 'road', to: 'them', ca: 1, cb: 2, path: [1, 2], t: NOW - 40 * MIN, f: 1, pl: 1, ...entry }];
  ctx.JV.docs = new Map(list.map(d => [d.id, d]));
  return { ctx, log, n: () => ctx.S.nation, pass: ms => { now += ms; }, tick: async () => { ctx.jvTick(); for (let i = 0; i < 8; i++) await Promise.resolve(); await new Promise(r => setImmediate(r)); } };
}
const V = (o = {}) => ({ id: VID, k: 'road', p: ['me', 'them'], a: 'me', b: 'them', st: 'offered', t: NOW - 40 * MIN, x: NOW + 2 * DAY, at: 0, d: 0, up: null, ok: ['me'], ...o });
const active = (o = {}) => V({ st: 'active', x: 0, at: NOW - MIN, d: NOW + 6 * 3600e3, ok: ['me', 'them'], ...o });

test('an offer missing from the list keeps its half, and is counted once the neighbour accepts', async () => {
  const w = world({ list: [], server: [V()] });
  await w.tick();
  assert.equal(w.log.q, 'ventures/' + VID, 'the server is asked for that venture');
  assert.equal(w.n().jvp.length, 1, 'the entry stays'); assert.equal(w.n().stock.food, 100, 'nothing given back'); assert.deepEqual(w.log.toasts, []);
  w.ctx.JV.docs = new Map([[VID, active()]]);
  await w.tick();
  assert.equal(w.n().jvp, undefined, 'spent');
  assert.deepEqual(plain(w.n().tly), { jvj: 1, 'jvk:road': 1, jvpl: 1 });
});

test('accepted meanwhile, it is counted from the server’s answer alone', async () => {
  const w = world({ list: [], server: [active()] });
  await w.tick();
  assert.equal(w.n().jvp, undefined); assert.equal(w.n().tly.jvj, 1); assert.equal(w.n().stock.food, 100, 'the half stays paid');
});

test('no answer from the server is no word that it is gone', async () => {
  const w = world({ list: [], down: true });
  for (let i = 0; i < 30; i++) { await w.tick(); w.pass(10e3); }
  assert.equal(w.n().jvp.length, 1); assert.equal(w.n().stock.food, 100);
  assert.ok(w.log.asked >= 5 && w.log.asked <= 11, 'asked again every half minute at the most: ' + w.log.asked);
});

test('the server is asked past this device’s copy of the database, whatever the copy says of itself', async () => {
  const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), from = shim.indexOf('async function serverDoc('), to = shim.indexOf('/* Straight from the server over REST', from);
  assert.ok(from > 0 && to > from);
  const calls = [], ctx = vm.createContext({ encodeURIComponent, isObj: v => !!v && typeof v === 'object', within: p => p, mapError: e => Object.assign(new Error(e.message), e),
    A: { rest: 'https://fs/v1', projectId: 'p1', dbPath: '(default)', auth: { currentUser: { getIdToken: async () => 'tok' } } }, fetch: async (u, o) => { calls.push([u, o]); return ctx.reply; } });
  vm.runInContext(shim.slice(from, to) + '\nthis.serverDoc=serverDoc;', ctx);
  const f = { k: { stringValue: 'road' }, at: { integerValue: '1797843573708' }, fx: { doubleValue: 0.5 }, npc: { booleanValue: false }, path: { arrayValue: { values: [{ integerValue: '7' }, { integerValue: '8' }] } }, none: { arrayValue: {} }, f: { mapValue: { fields: { me: { integerValue: '5' } } } }, exp: { timestampValue: '2027-01-01T00:00:00Z' } };
  ctx.reply = { ok: true, status: 200, json: async () => ({ name: 'x', fields: f }) };
  const d = await ctx.serverDoc(['ventures', VID]);
  assert.equal(calls[0][0], 'https://fs/v1/projects/p1/databases/(default)/documents/ventures/' + VID); assert.equal(calls[0][1].cache, 'no-store'); assert.equal(calls[0][1].headers.authorization, 'Bearer tok');
  assert.equal(d.exists, true); assert.deepEqual(plain(d.data()), { k: 'road', at: 1797843573708, fx: 0.5, npc: false, path: [7, 8], none: [], f: { me: 5 }, exp: null });
  ctx.reply = { ok: false, status: 404 }; assert.equal((await ctx.serverDoc(['ventures', VID])).exists, false);
  ctx.reply = { ok: false, status: 503 }; await assert.rejects(ctx.serverDoc(['ventures', VID]), /HTTP 503/);
});

test('gone from the server too, the half comes back; so does one that lapsed or was declined', async () => {
  const gone = world({ list: [], server: [] });
  await gone.tick();
  assert.equal(gone.n().jvp, undefined); assert.equal(gone.n().stock.food, 350); assert.match(gone.log.toasts[0], /is gone\. Your half is back/); assert.equal(gone.n().tly.jvj, undefined);
  const late = V({ x: NOW - 20 * MIN }), lapsed = world({ entry: { t: NOW - 3 * DAY }, list: [late], server: [late] });
  await lapsed.tick();
  assert.equal(lapsed.n().stock.food, 350); assert.match(lapsed.log.toasts[0], /the offer lapsed\. Your half is back/);
  const no = V({ st: 'declined', by: 'them' }), declined = world({ list: [no] });
  await declined.tick();
  assert.equal(declined.n().stock.food, 350); assert.equal(declined.log.asked, 0, 'a refusal is the server’s own word already');
});

test('a list from before the computer slept: the offer looks lapsed, but it was accepted', async () => {
  const w = world({ entry: { t: NOW - 3 * DAY }, list: [V({ x: NOW - 20 * MIN })], server: [active()] });
  await w.tick();
  assert.equal(w.n().tly.jvj, 1); assert.equal(w.n().stock.food, 100); assert.deepEqual(w.log.toasts, []);
});

test('one that cannot be read is not gone, and a paid upgrade waits for the server’s word as well', async () => {
  const bad = world({ list: [], server: [{ id: VID, bad: true }] });
  await bad.tick(); assert.equal(bad.n().jvp.length, 1);
  const up = { id: 'up000001', lv: 2, by: 'me', t: NOW - 40 * MIN, x: NOW + 3 * DAY, ok: ['me'], st: 'offered', at: 0, d: 0 }, e = { w: 'u', v: VID, id: 'up000001', lv: 2, o: 1 };
  const old = active({ at: NOW - 9 * DAY, d: NOW - 8 * DAY }), T = { jvj: 1, 'jvk:road': 1, jvpl: 1 };
  const w = world({ entry: e, list: [old], server: [{ ...old, up }], tly: T });
  await w.tick(); assert.equal(w.n().jvp.length, 1, 'the upgrade is waiting: the list was behind');
  const x = world({ entry: e, list: [old], server: [old], tly: T });
  await x.tick(); assert.equal(x.n().jvp, undefined, 'gone for good, its part comes back'); assert.ok(x.n().stock.food > 100);
});

test('a nation that lost its count gets it: the ventures it takes part in are counted after all, once', async () => {
  const old = active({ at: NOW - DAY, d: NOW - DAY / 2 }), rail = active({ id: 'them_rail0001', k: 'rail', a: 'them', at: NOW - DAY });
  const w = world({ entry: null, list: [old, rail], tly: { jvj: 1, 'jvk:rail': 1, jvpl: 1 } });
  await w.tick();
  assert.deepEqual(plain(w.n().tly), { jvj: 2, 'jvk:rail': 1, jvpl: 2, 'jvk:road': 1 });
  const c = w.log.commits; await w.tick(); await w.tick();
  assert.equal(w.log.commits, c, 'and no more saves'); assert.equal(w.n().stock.food, 100, 'no half is taken or given');
  /* a computer nation is no player; more counted than stand (ended ones) is left alone */
  const npc = world({ entry: null, list: [active({ p: ['me', 'npc-x'], b: 'npc-x', at: NOW - DAY })] });
  await npc.tick(); assert.deepEqual(plain(npc.n().tly), { jvj: 1, 'jvk:road': 1 });
  const many = world({ entry: null, list: [old], tly: { jvj: 4, 'jvk:road': 3, jvpl: 2 } });
  await many.tick(); assert.equal(many.log.commits, 0);
});

test('not counted twice: just accepted, still listed, built before the nation was founded, or a full tally', async () => {
  const fresh = world({ entry: null, list: [active()] });
  await fresh.tick(); assert.equal(fresh.log.commits, 0, 'accepted a minute ago: another device may be counting it');
  const old = active({ at: NOW - DAY }), listed = world({ list: [old] });
  await listed.tick(); assert.equal(listed.n().tly.jvj, 1); await listed.tick(); assert.equal(listed.n().tly.jvj, 1, 'spent once, not mended on top');
  const later = world({ entry: null, list: [old], founded: NOW - 3600e3 });
  await later.tick(); assert.equal(later.log.commits, 0);
  const full = world({ entry: null, list: [old] }); full.ctx.gbBump = () => {};
  await full.tick(); await full.tick(); await full.tick(); assert.equal(full.log.commits, 1, 'tried once');
  const saving = world({ entry: null, list: [old] }); saving.ctx.remoteDirty = true;
  await saving.tick(); assert.equal(saving.log.commits, 0, 'not while a save is on its way');
});

test('Build a joint venture reads that count', () => {
  assert.match(html, /\{k:'jv',sec:'p',nu:1,t:'Build a joint venture'[\s\S]{0,400}?f:n=>tutTly\(n,'jvj'\)\|\|tutAch\(n,'dip-jv1'\)\}/);
});
