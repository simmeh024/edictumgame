// A nation that is gone leaves no city behind (31 December 2026, the owner: "once a nation is gone, remove any city as
// well"). Its cities used to stay as settlements, which landed on whoever claimed the hex or had won it in war. The referee
// writes none now and gives none out, also to a page from before; the game passes over those still on record.
// Run with the referee's own freeCity() and the page's own code, cut from its source. Run with: npm run test:fx
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { freeCity, goneCity } from '../functions/free-cities.js';
import { FADE, DAY } from '../functions/fade-rules.js';

const src = gameSource(), J = v => JSON.parse(JSON.stringify(v)), NOW = FADE.epoch + (FADE.dormant + 1) * DAY, LAST = FADE.epoch - DAY;
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const LEFT = (c, more = {}) => ({ reg: 'meridian', c, nm: 'Port Elm', n0: 'Port Elm', f: 'fen', fn: 'Old Fen', pop: 20, at: NOW - DAY, t: NOW - 9 * DAY, k: 'left', st: 'settle', by: '', bt: 0, gw: {}, gt: {}, rf: {}, from: 'fen', ...more });

function world(docs = {}) {
  const store = new Map(Object.entries({
    'nations/me': { ts: NOW, rec: { name: 'Mine', pop: 80, popAt: NOW, cv: 6, cities: [{ id: 'cap', c: 1 }, { id: 'b', c: 2 }], claims: [{ c: 777, t: 5 }], conq: [{ c: 778, t: 5, d: 'fen' }], log: [] } },
    'nations/fen': { ts: LAST, rec: { name: 'Old Fen', pop: 40, popAt: LAST, founded: LAST - 90 * DAY, updatedAt: LAST, cv: 6, s: { happy: 50, civil: 50 }, cities: [{ id: 'cap', c: 600 }, { id: 'x', c: 778, nm: 'Port Elm' }] } },
    ...docs }));
  const snap = p => { const v = store.get(p); return { exists: v !== undefined, id: p.split('/').pop(), get: k => k === 'ts' ? { toMillis: () => v.ts } : v && v[k], data: () => v && J(v) }; };
  const db = { doc: p => ({ path: p, id: p.split('/').pop(), get: async () => snap(p) }), getAll: async (...rs) => rs.map(r => snap(r.path)),
    collection: c => ({ where: (f, op, v) => ({ get: async () => ({ docs: [...store].filter(([k, x]) => k.startsWith(c + '/') && x[f] === v).map(([k]) => snap(k)) }) }) }),
    runTransaction: async f => f({ get: async r => snap(r.path), getAll: async (...rs) => rs.map(r => snap(r.path)), set: (r, v) => store.set(r.path, J(v)) }) };
  return { store, cities: () => [...store].filter(([k]) => k.startsWith('freeCities/')), ask: (data, now = NOW) => freeCity(db, 'me', data, { record: s => s.data().rec, regOf: () => 'meridian', now, rand: () => 0 }) };
}

test('a nation that falls asleep or is dissolved leaves nothing behind, whatever an older page asks', async () => {
  const w = world();
  assert.deepEqual(await w.ask({ k: 'sleep', d: 'fen' }), { ok: true, n: 0 });
  assert.deepEqual(await w.ask({ k: 'leave', cs: [{ c: 1, nm: 'Cap', p: 30 }, { c: 2, nm: 'B', p: 20 }] }), { ok: true, n: 0 });
  assert.deepEqual(w.cities(), []);
});

test('a settlement still on record is given to nobody, claimed or won in war, and never rises as a free city', async () => {
  const docs = { 'freeCities/meridian_777': LEFT(777), 'freeCities/meridian_778': LEFT(778, { sl: 1 }), 'freeCities/meridian_779': LEFT(779, { st: 'free', rt: NOW - DAY, gw: { me: 100 } }) }, w = world(docs);
  for (const id of ['meridian_777', 'meridian_778', 'meridian_779']) for (const k of ['claim', 'rise', 'court', 'buy', 'vote']) assert.deepEqual(await w.ask({ k, id }), { ok: false, why: 'gone' }, k + ' ' + id);
  assert.deepEqual(Object.fromEntries(w.cities()), docs, 'nothing written');
});

test('free cities are as they were: let go, courted and bought, also on a hex a settlement once stood on', async () => {
  const w = world({ 'freeCities/meridian_2': LEFT(2), 'freeCities/meridian_3': LEFT(3, { k: 'break', st: 'free', gw: { me: 40 } }) });
  const r = await w.ask({ k: 'free', c: 2, nm: 'B', pp: 5 }); assert.ok(r.ok); assert.equal(r.doc.k, 'break'); assert.equal(r.doc.st, 'free');
  assert.ok((await w.ask({ k: 'court', id: 'meridian_2' })).ok);
  const b = await w.ask({ k: 'buy', id: 'meridian_3' }); assert.ok(b.ok); assert.equal(b.doc.st, 'annexed'); assert.equal(b.doc.by, 'me');
  assert.equal(goneCity(LEFT(1)), true); assert.equal(goneCity(LEFT(1, { st: 'settled' })), true); assert.equal(goneCity(LEFT(1, { st: 'annexed' })), false, 'one that had risen and joined a nation is its city');
});

test('a fading nation’s city still breaks away, also where a settlement is on record', async () => {
  const w = world({ 'freeCities/meridian_778': LEFT(778) }), r = await w.ask({ k: 'revolt', d: 'fen', c: 778, pp: 4 }, FADE.epoch + (FADE.unrest + 1) * DAY);
  assert.ok(r.ok, r.why); assert.equal(r.doc.k, 'revolt'); assert.equal(r.doc.st, 'free');
});

test('the page passes over a settlement on record, asks for none, and keeps free and annexed cities', () => {
  const c = vm.createContext({ console, J, NOW, HAS: LEFT }), asked = [];
  c.asked = asked;
  vm.runInContext(`const Date={now:()=>NOW},DAY=${DAY},OBS=false,PV=null,timers=[],setInterval=f=>timers.push(f),num0=v=>Number(v)||0,clone=J,hash=s=>s.length,ppIdOk=v=>typeof v==='string'&&v.length>0,ppN=v=>v,passForget=()=>{},myId=()=>'me';
    const S={nation:{name:'Me',founded:1,claims:[{c:777,t:5}],conq:[{c:778,t:5,d:'fen'}],cities:[],log:[]},mode:'world',db:{}};let saveChecked=true,remoteDirty=false,remoteBusy=false,conflictPending=false,tabPassive=false;
    const T0={byId:{me:0},owner:new Proxy({},{get:()=>0})},territory=()=>T0,fcJoin=()=>{asked.push('join');return 1;},commit=()=>asked.push('commit'),toast=t=>asked.push(t),fcAsk=k=>{asked.push(k);},cpFmt=v=>v,updateMapPanel=()=>{},redrawMaps=()=>{};
    ${cut('const FC={docs:', 'function fcConnect(){')}
    ${cut('function fcAt(', '/* how near this nation')}
    ${cut('const FC_LOST_MS=', '/* on the map: free cities')}
    this.X={FC,fcPut,fcNorm,fcAt,fcOwed,tick:()=>timers.forEach(f=>f()),n:S.nation};`, c);
  const X = c.X, docs = [LEFT(777), LEFT(778, { sl: 1 }), LEFT(779, { st: 'free' }), LEFT(780, { st: 'settled', by: 'me', bt: NOW - 36e5 }), LEFT(778, { st: 'settled', by: 'me', bt: NOW - 36e5, tp: 3 })];
  docs.forEach((d, i) => X.fcPut('d' + i, d)); assert.equal(X.FC.docs.size, 0); assert.equal(X.fcAt(777), null); assert.equal(X.FC.free.size, 0, 'ordinary land');
  X.tick(); assert.deepEqual(asked, [], 'none is asked for or taken up');
  X.fcPut('b', LEFT(5, { k: 'break', st: 'free' })); X.fcPut('a', LEFT(6, { st: 'annexed', by: 'me', bt: NOW - 36e5 }));
  assert.deepEqual([...X.FC.docs.keys()], ['b', 'a']); assert.equal(X.fcAt(5).nm, 'Port Elm'); assert.equal(X.fcOwed(X.n, NOW).c, 6, 'a city that joined, its answer lost, is still taken up');
});

test('nothing in the game leaves, claims or draws a settlement, and what players read says so', () => {
  for (const s of ["fcAsk('sleep'", "k:'leave',cs", "fcAsk('claim'", "fcAsk('rise'", "st==='settle'", 'fcClaimNow', 'n.fcj=']) assert.ok(!src.includes(s), s);
  assert.ok(src.includes('it leaves the map, and its cities with it. Its land is open to anyone.')); assert.ok(src.includes('leaves no cities behind: only its land is left.'));
  assert.ok(!/free cit(y|ies), settlements? (or|and) tribes?/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'the limit on captured cities');
  assert.ok(readFileSync(new URL('../functions/mail-core.js', import.meta.url), 'utf8').includes('it leaves the map, and its cities with it.'));
  /* what a nation took in before stays in its history */
  for (const k of ['ppsettle', 'ppheld']) assert.ok(src.includes(`l.k==='${k}'`), k);
});
