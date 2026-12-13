// The chat loads faster (13 Dec 2026, the owner's options 2, 3, 4, 8 and 10): the chat asks for its lines as soon as the
// region is known, and again the moment a new nation's first save lands; its newest 20 lines come first, then 60; a line
// names its writer's flag by key and the flag is read once; flags and the nations list are kept between redraws; and
// two field traces time the chat on players' devices. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { rcFlagKey, rcFlagPut, rcFlagSeen, rcFlagOf } from '../functions/regionchat.js';

const part = readFileSync(new URL('../game/parts/js/2026-12-13-chat-load-fast.js', import.meta.url), 'utf8');
const game = gameSource(), shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const server = readFileSync(new URL('../functions/regionchat.js', import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };

/* the part, run in a sandbox with the little of the game it leans on */
function kit(over = {}) {
  const idle = [], traces = [], painted = [], idb = { v: over.idb };
  const ctx = vm.createContext({
    Map, Set, Promise, JSON, RegExp, Math, Date, Array, String, Number, Object, console,
    performance: { now: () => ctx.__now || 0 }, setTimeout: (f) => { ctx.__timers.push(f); return 1; }, requestIdleCallback: f => idle.push(f),
    requestAnimationFrame: f => f(), document: { hidden: false },
    window: { __edictum: { chatTrace: (...a) => traces.push(a) } },
    RGC_SHOW: 60, RGC: { reg: '', ready: false, unsub: null, retry: 0, fails: 0, open: false, list: [] }, RGS: [], OBS: false,
    S: { db: null, world: {}, nation: null }, NPC_NATIONS: [{ id: 'npc1' }], allNations: () => { ctx.__built++; return [{ id: 'a', n: {} }, { id: 'npc1', n: {}, npc: true }]; },
    rgcConnect: () => { ctx.__connects++; }, rgcPaint: () => painted.push(1), rgcTab: () => 'region', rgsOf: () => null, sgSaverOn: () => false,
    flagSVG: (f, l) => { ctx.__drawn++; return f && f.clip ? `<svg aria-label="${l}"><clipPath id="fgc${++ctx.__fid}"><path/></clipPath><g clip-path="url(#fgc${ctx.__fid})"></g></svg>` : `<svg aria-label="${l}"></svg>`; },
    rgwFlagOf: s => { try { return JSON.parse(s); } catch (e) { return null; } },
    rlfDB: () => Promise.resolve({ transaction: () => ({ objectStore: () => ({
      get: () => { const q = {}; setImmediate(() => { q.result = idb.v; q.onsuccess && q.onsuccess(); }); return q; },
      put: v => { idb.v = v; } }) }) }),
    __timers: [], __connects: 0, __built: 0, __drawn: 0, __fid: 0, __now: 0, ...over.ctx,
  });
  vm.runInContext(part, ctx);
  return { ctx, idle, traces, painted, idb, run: s => vm.runInContext(s, ctx) };
}
/* a listener as the shim gives one: a stop, and the answers sent to it by hand */
function feedOf() {
  const opened = [];
  const open = (n, next, fail) => { const L = { n, next, fail, stopped: false }; opened.push(L); return () => { L.stopped = true; }; };
  return { opened, open };
}
const qs = n => ({ docs: Array.from({ length: n }, (_, i) => ({ id: 'l' + i })) });

test('3: a chat asks for its newest 20 lines, then for all 60 once those are in and the browser has a moment', () => {
  const k = kit(), { opened, open } = feedOf(), heard = [];
  const stop = k.run('rgcFeed')(open, 'region', (q, wide) => heard.push([q.docs.length, wide]), () => heard.push('failed'));
  assert.deepEqual(opened.map(L => L.n), [20], 'the small read first');
  opened[0].next(qs(20));
  assert.deepEqual(heard, [[20, false]]);
  assert.equal(opened.length, 1, 'the full one waits for an idle moment');
  k.idle.shift()();
  assert.deepEqual(opened.map(L => L.n), [20, 60]);
  assert.equal(opened[0].stopped, false, 'the small one stays until the full one has answered: no line missed in between');
  opened[0].next(qs(20));
  opened[1].next(qs(60));
  assert.equal(opened[0].stopped, true, 'then it goes');
  assert.deepEqual(heard, [[20, false], [20, false], [60, true]]);
  opened[0].next(qs(20));
  assert.equal(heard.length, 3, 'an answer of the first one after it was closed is not taken');
  opened[1].next(qs(60));
  assert.deepEqual(heard.at(-1), [60, true]);
  assert.equal(k.idle.length, 0, 'asked once');
  stop();
  assert.equal(opened[1].stopped, true, 'the stop stops it');
  opened[1].next(qs(60));
  assert.equal(heard.length, 4, 'nothing after the stop');
});

test('3: either listener failing stops both and reports once, as the single listener did', () => {
  const k = kit(), { opened, open } = feedOf(), heard = [];
  k.run('rgcFeed')(open, 'region', () => heard.push('lines'), () => heard.push('failed'));
  opened[0].fail(new Error('refused'));
  assert.deepEqual(heard, ['failed']);
  const k2 = kit(), f2 = feedOf(), h2 = [];
  k2.run('rgcFeed')(f2.open, 'world', () => h2.push('lines'), () => h2.push('failed'));
  f2.opened[0].next(qs(5)); k2.idle.shift()();
  f2.opened[1].fail(new Error('lost'));
  assert.deepEqual(h2, ['lines', 'failed']);
  assert.ok(f2.opened.every(L => L.stopped), 'both stopped');
  f2.opened[0].fail(new Error('again'));
  assert.deepEqual(h2, ['lines', 'failed'], 'reported once');
});

test('10: the first answer of each chat is timed (chat_ready), with its lines and battery saver', () => {
  const k = kit(), { opened, open } = feedOf();
  k.ctx.__now = 1000;
  k.run('rgcFeed')(open, 'world', () => {}, () => {});
  k.ctx.__now = 1450;
  opened[0].next(qs(12)); opened[0].next(qs(13));
  assert.equal(k.traces.length, 1, 'its first answer only');
  const [what, chat, start, ms, m] = k.traces[0];
  assert.deepEqual([what, chat, start, ms, m.lines, m.since, m.saver], ['ready', 'world', 1000, 450, 12, 1450, false]);
  const h = kit({ ctx: { document: { hidden: true } } }), f = feedOf();
  h.run('rgcFeed')(f.open, 'region', () => {}, () => {});
  f.opened[0].next(qs(3));
  assert.equal(h.traces.length, 0, 'not from a tab in the background, whose timers wait');
});

test('3: the region, shared and alliance chats all come in two steps, and the full answer tells what was new', () => {
  assert.match(game, /RGC\.unsub=rgcFeed\(\(n,next,fail\)=>S\.db\.collection\('rchat\/'\+reg\+'\/chat'\)\.orderBy\('t','desc'\)\.limit\(n\)\.as\('chat\.region'\)\.onSnapshot\(next,fail\),'region',\(qs,wide\)=>rgcHear\(reg,qs,wide\)/);
  assert.match(game, /C\.unsub=rgcFeed\(\(n,next,fail\)=>S\.db\.collection\('rchat\/'\+k\+'\/chat'\)\.orderBy\('t','desc'\)\.limit\(n\)\.as\('chat\.tab'\)\.onSnapshot\(next,fail\),k,\(qs,wide\)=>rgwHear\(qs,C,wide\)/);
  assert.match(game, /C\.unsub=rgcFeed\(\(n,next,fail\)=>S\.db\.collection\('alliances\/'\+aid\+'\/chat'\)\.orderBy\('t','desc'\)\.limit\(n\)\.as\('alliance\.chat'\)\.onSnapshot\(next,fail\),'ally',/);
  assert.doesNotMatch(game, /\.limit\(RGC_SHOW\)\.as\('chat\.(region|tab)'\)/, 'no single 60-line listener left');
  /* the full answer's older lines of the last minutes, not in the first answer, are new as on a first answer */
  for (const [name, C] of [['rgcHear', 'RGC'], ['rgwHear', 'C']]) {
    const f = fn(game, name);
    assert.ok(f.includes(`const widened=!!wide&&!${C}.wide,had=widened?new Set(${C}.list.map(m=>m.id)):null;if(wide)${C}.wide=true;`), name);
    assert.match(f, /since=first\|\|widened\?Math\.max\([A-Z]+\.seen,last-RGC_FRESH\):top/, name);
    assert.ok(f.includes('&&!(had&&had.has(m.id))'), name + ': not told twice');
  }
  assert.match(game, /ready:false,wide:false,menu:''/, 'a new region starts over');
});

test('3: the full answer of the region chat announces only lines the first answer left out', () => {
  const hear = fn(game, 'rgcHear'), told = [];
  const ctx = vm.createContext({ RGC: { reg: 'r', list: [], top: 0, seen: 0, ready: false, wide: false, pend: [], open: false }, RGC_FRESH: 300000,
    myId: () => 'me', dmBlocked: () => false, rgcLineOf: d => ({ id: d.id, t: d.t, a: 'x' }), rgcNamed: f => told.push(f.map(m => m.id)), rgcCastNote: () => {}, rgcBadge: () => {}, rgcPaint: () => {}, rgcFkPre: () => {},
    rgcTab: () => 'region', document: { hidden: false } });
  vm.runInContext(hear, ctx);
  const now = 10_000_000, line = (i, ago) => ({ id: 'l' + i, t: now - ago });
  const all = Array.from({ length: 30 }, (_, i) => line(i, (30 - i) * 5000));
  vm.runInContext('rgcHear', ctx)('r', { docs: all.slice(10) }, false);
  assert.equal(told[0].length, 20, 'the first answer: its lines of the last minutes are new');
  vm.runInContext('rgcHear', ctx)('r', { docs: all }, true);
  assert.deepEqual(told[1], ['l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9'], 'the full answer: only the older lines it brought (all within the last minutes here)');
  vm.runInContext('rgcHear', ctx)('r', { docs: all }, true);
  assert.deepEqual(told[2], [], 'and nothing again after that');
});

test('2: the chat asks as soon as connect knows the region, and a refused chat asks again when a save lands', () => {
  const c = fn(game, 'connect');
  assert.match(c, /S\.mode=OBS\|\|PV\|\|can===false\?'readonly':'world';\n  publishSync\(\);\n[\s\S]{0,700}try\{rgcConnect\(\);\}catch\(e\)\{\}\n/, 'right after the mode is known');
  assert.ok(c.indexOf('try{rgcConnect();}catch(e){}') < c.indexOf("const snap=await(early.me||"), 'before the account’s own nation is read');
  assert.ok(c.indexOf('try{rgcConnect();}catch(e){}') < c.indexOf(".as('region.nations')"), 'and before the region’s feeds');
  assert.match(fn(game, 'writeRemote'), /const landed=result=>\{[\s\S]{0,400}try\{rgcLanded\(\);\}catch\(e\)\{\}\};/);
  const k = kit(); k.ctx.S.db = {};
  k.run("RGC.reg='r';RGC.ready=false;RGC.unsub=null;RGC.retry=99999;RGC.fails=3;RGS.push({on:'world',ready:false,unsub:null,retry:5000,fails:2},{on:'fr',ready:true,unsub:()=>{},retry:0,fails:0})");
  k.run('rgcLanded')();
  assert.deepEqual([k.ctx.RGC.retry, k.ctx.RGC.fails, k.ctx.RGS[0].retry, k.ctx.RGS[0].fails], [0, 0, 0, 0], 'the pause is over');
  assert.equal(k.ctx.__connects, 1, 'and it asks again');
  k.run("RGC.ready=true;RGC.retry=777");
  k.run('rgcLanded')();
  assert.equal(k.ctx.RGC.retry, 777, 'a chat that is in is left alone');
});

test('4: the server names a line’s flag by key and keeps the flag once, beside the line', async () => {
  const f = rcFlagOf({ flag: { c: ['#112233', '#445566'], p: 'h2' } });
  const k1 = rcFlagKey(f);
  assert.match(k1, /^[\w-]{16}$/);
  assert.equal(rcFlagKey(f), k1, 'the same flag, the same key');
  assert.notEqual(rcFlagKey(rcFlagOf({ flag: { c: ['#112233', '#445567'], p: 'h2' } })), k1, 'a changed flag, a new key');
  assert.equal(rcFlagKey(''), '');
  const sets = [], tx = { set: (ref, v) => sets.push([ref.path, v]) }, db = { doc: p => ({ path: p }) };
  const put = [];
  rcFlagPut(tx, db, f, put); rcFlagPut(tx, db, f, put);
  assert.deepEqual(sets, [['chatFlags/' + k1, { f }]], 'written once in a transaction');
  rcFlagSeen(put);
  const again = [];
  rcFlagPut(tx, db, f, again);
  assert.equal(sets.length, 1, 'and not again by this instance once that transaction is through');
  rcFlagPut(tx, db, '', again);
  assert.equal(sets.length, 1, 'no flag, nothing written');
  /* every chat line the server writes names the flag, never carries it */
  assert.doesNotMatch(server.slice(server.indexOf('async function rcPost('), server.indexOf('async function rcCast(')), /\{ fl \}|fl: flag/);
  assert.match(server, /marks = \{ rg: home, \.\.\.\(fk \? \{ fk \} : \{\}\),/);
  assert.match(server, /rcFlagSeen\(flagsPut\);\n  if \(hmTaken\) mtDeskStale\(\);/, 'remembered after the transaction');
  assert.match(server, /rcFlagPut\(tx, db, fl, flagsPut\);\n    tx\.create\(w, \{ a, nm, x, t: now, exp, rg: reg, \.\.\.\(fk \? \{ fk \} : \{\}\), q: true/, 'a question sent up to the world chat');
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(rules, /match \/chatFlags\/\{fk\} \{ allow read: if signedIn\(\); allow write: if false; \}/);
});

test('4: the page reads a line’s flag by key once, keeps it in this browser, and draws the chat again', async () => {
  const asked = [];
  const k = kit({ idb: { v: 1, m: [['kept00000000', '{"p":"plain"}']] } });
  k.ctx.S.db = { doc: p => ({ get: () => { asked.push(p); return Promise.resolve(p.endsWith('gone00000000') ? { exists: false } : { exists: true, data: () => ({ f: '{"p":"tri-v","k":"' + p.slice(10) + '"}' }) }); } }) };
  k.ctx.RGC.open = true;
  const rgcFl = k.run('rgcFl');
  assert.equal(rgcFl({ fl: '{"old":1}', fk: 'aaaaaaaaaaaa' }), '{"old":1}', 'a line that carries its flag keeps it');
  assert.equal(rgcFl({}), '');
  assert.equal(rgcFl({ fk: 'aaaaaaaaaaaa' }), '', 'not known yet');
  assert.equal(rgcFl({ fk: 'aaaaaaaaaaaa' }), '');
  assert.equal(rgcFl({ fk: 'kept00000000' }), '');
  assert.equal(rgcFl({ fk: 'gone00000000' }), '');
  assert.equal(rgcFl({ fk: 'bad key!' }), '');
  assert.equal(k.ctx.__timers.length, 1, 'one fetch for all a redraw found');
  await k.ctx.__timers.shift()();
  assert.deepEqual(asked.sort(), ['chatFlags/aaaaaaaaaaaa', 'chatFlags/gone00000000'], 'only the keys this browser did not keep, once each');
  assert.equal(rgcFl({ fk: 'aaaaaaaaaaaa' }), '{"p":"tri-v","k":"aaaaaaaaaaaa"}');
  assert.equal(rgcFl({ fk: 'kept00000000' }), '{"p":"plain"}', 'from this browser’s copy');
  assert.equal(rgcFl({ fk: 'gone00000000' }), '', 'none kept for that key: asked no more');
  assert.ok(k.painted.length >= 1, 'the chat is drawn again');
  assert.equal(k.ctx.__timers.length, 1, 'and the copy is saved a moment later');
  k.ctx.__timers.shift()();
  await new Promise(r => setImmediate(r));
  assert.deepEqual([...k.idb.v.m].map(e => String(e[0])), ['kept00000000', 'aaaaaaaaaaaa'], 'the keys with a flag, newest last');
  assert.match(fn(game, 'rgcLineOf'), /\.\.\.\(typeof v\.fk==='string'&&RGC_FK_ID\.test\(v\.fk\)\?\{fk:v\.fk\}:\{\}\),/);
  assert.doesNotMatch(game.slice(game.indexOf('function rgcLineOf('), game.indexOf('function rgwUnread(')), /[^.\w]m\.fl\?rgwFlag/, 'every line reads its flag through rgcFl');
});

test('4: a chat\u2019s flags are asked for as soon as its lines are heard, the chat still closed', () => {
  const k = kit();
  k.run('rgcFkPre')([{ fk: 'aaaaaaaaaaaa' }, { fl: '{}', fk: 'bbbbbbbbbbbb' }, { fk: 'aaaaaaaaaaaa' }, {}, null]);
  assert.deepEqual([...k.run('RGC_FK_WANT')].map(String), ['aaaaaaaaaaaa'], 'a key once; a line that carries its flag asks nothing');
  assert.equal(k.ctx.__timers.length, 1, 'one fetch');
  for (const name of ['rgcHear', 'rgwHear']) assert.match(fn(game, name), /\.sort\(\(a,b\)=>a\.t-b\.t\|\|\(a\.id<b\.id\?-1:1\)\);rgcFkPre\([A-Z]+\.list\);/, name);
});

test('8: a flag is drawn once and used again, each copy with ids of its own', () => {
  const k = kit(), draw = k.run('rgcFlagSVG');
  const a = draw({ p: 'h2' }, 'Flag of A');
  assert.equal(draw({ p: 'h2' }, 'Flag of A'), a);
  assert.equal(k.ctx.__drawn, 1, 'drawn once');
  draw({ p: 'h2' }, 'Flag of B');
  assert.equal(k.ctx.__drawn, 2, 'a label of its own');
  const c1 = draw({ clip: 1 }, 'Flag of C'), c2 = draw({ clip: 1 }, 'Flag of C'), c3 = draw({ clip: 1 }, 'Flag of C');
  assert.equal(k.ctx.__drawn, 3);
  const ids = s => [...s.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
  const refs = s => [...s.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1]);
  assert.equal(new Set([...ids(c1), ...ids(c2), ...ids(c3)]).size, 3, 'no two copies share an id');
  for (const s of [c1, c2, c3]) assert.deepEqual(refs(s), ids(s), 'and each copy points at its own');
  assert.equal(draw('{"p":"v2"}', 'Flag of D'), '<svg aria-label="Flag of D"></svg>', 'a line’s flag JSON too');
  for (const site of ["${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):wf}</span><span class=\"rgc-nc-t\">", "${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):wf}</span>`;", "${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):sf}</span>"])
    assert.ok(game.includes(site), site);
  assert.ok(game.includes("function rgwFlag(fl,nm){const f=rgwFlagOf(fl);if(!f)return '';try{return rgcFlagSVG(fl,'Flag of '+nm);}catch(e){return '';}}"));
});

test('8: a redraw looks writers up in a list built once, built again when the nations change', () => {
  const k = kit(), by = k.run('rgcNations');
  const m1 = by();
  assert.equal(by(), m1);
  assert.equal(k.ctx.__built, 1, 'built once');
  assert.equal(m1.get('npc1').npc, true);
  k.run('S.world={}');
  assert.notEqual(by(), m1, 'the region’s records changed');
  k.run("NPC_NATIONS.push({id:'npc2'})"); by();
  k.run('S.nation={}'); by();
  assert.equal(k.ctx.__built, 4);
  k.ctx.__now += 6000; by();
  assert.equal(k.ctx.__built, 5, 'and at least every few seconds');
  assert.match(fn(game, 'rgcPaint'), /const me=myId\(\),mod=rgcMod\(\),by=rgcNations\(\),/);
});

test('10: the drawer’s opening is timed until its lines are drawn (chat_open)', () => {
  const k = kit();
  k.run("RGC.open=true;RGC.ready=false;RGC.list=[1,2,3]");
  k.ctx.__now = 100; k.run('rgcTraceOpenStart')();
  k.ctx.__now = 180; k.run('rgcTraceOpenDrawn')();
  assert.equal(k.traces.length, 0, 'its lines are not in yet');
  k.run('RGC.ready=true'); k.ctx.__now = 900; k.run('rgcTraceOpenDrawn')();
  assert.deepEqual(k.traces[0].slice(0, 4).concat([k.traces[0][4].lines, k.traces[0][4].ready]), ['open', 'region', 100, 800, 3, false]);
  k.run('rgcTraceOpenDrawn')();
  assert.equal(k.traces.length, 1, 'once an opening');
  assert.match(game, /if\(!was\)\{rgcTraceOpenStart\(\);RGC\.mark=RGC\.seen;/);
  assert.match(fn(game, 'rgcPaint'), /if\(RGC\.openT\)rgcTraceOpenDrawn\(\);\n\}$/);
});

test('10: the shim sends the chat’s traces with fixed words only, once a chat and at most 10 openings a visit', () => {
  const code = shim.slice(shim.indexOf('  var CHATS = {'), shim.indexOf('  /* ───────── start-up ───────── */'));
  const sent = [], c = vm.createContext({ PF: {}, E: {}, perfTrace: (name, start, ms, m, a) => sent.push({ name, ms, m, a }) });
  vm.runInContext(code, c);
  const t = c.E.chatTrace;
  t('ready', 'region', 10, 500, { lines: 20, since: 3200, saver: false });
  t('ready', 'region', 10, 400, { lines: 20, since: 3300 });
  t('ready', 'world', 10, 600, { lines: 20, since: 3400, saver: true });
  t('ready', 'secret-room', 10, 600, { lines: 1, since: 1 });
  t('ready', 'world', 10, -1, { lines: 1 });
  assert.deepEqual(sent.map(s => [s.name, s.a.chat, s.a.saver, s.m.lines, s.m.since_start]), [['chat_ready', 'region', 'off', 20, 3200], ['chat_ready', 'world', 'on', 20, 3400]]);
  for (let i = 0; i < 12; i++) t('open', 'region', 0, 50, { lines: 60, ready: i % 2 === 0 });
  const opens = sent.filter(s => s.name === 'chat_open');
  assert.equal(opens.length, 10);
  assert.deepEqual(opens.slice(0, 2).map(s => ({ ...s.a })), [{ chat: 'region', lines: 'ready' }, { chat: 'region', lines: 'waited' }]);
});
