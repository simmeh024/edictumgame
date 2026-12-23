// The embassies, drawn (game/lazy/embart.js, docs/embassies.md › The missions, drawn): every level, stage and mishap draws
// a sound picture out of the laboratory's pieces (game/lazy/labart.js), a different street for each host; the flags to
// lay over it; one address for a picture until what it shows changes; and the page's side (js/2026-12-23-embassy-art.js).
//   node --test test/embassy-art.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(f, 'utf8'), FLAG = '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#b3302a"/></svg>';
function make(over = {}) {
  const window = {}, blobs = []; const ctx = { window, Blob: class { constructor(a) { this.t = a.join(''); } }, URL: { createObjectURL: b => { blobs.push(b.t); return 'blob:' + blobs.length; }, revokeObjectURL() {} }, setTimeout() {}, getComputedStyle: () => ({ getPropertyValue: k => k === '--la-dark' ? ctx.dark : '#2f8f78' }), document: { documentElement: null }, dark: '0' };
  vm.createContext(ctx); for (const f of ['labart', 'embart']) vm.runInContext(read(`game/lazy/${f}.js`), ctx);
  const lab = window.EdictumLazy.labart({ flagSVG: () => '', redraw() {} });
  return { A: window.EdictumLazy.embart({ flagSVG: f => f ? FLAG : '', redraw() {}, lab: () => lab, ...over }), lab, blobs, ctx };
}
const { A } = make(), S = o => ({ L: 1, done: true, st: 0, f: 0, state: 'open', mood: 0, site: 0, seed: 9, ...o });
const STAGES = { 1: 3, 2: 4, 3: 5 };
const ALL = [1, 2, 3].flatMap(L => [...[0, 1, 2].flatMap(site => [-1, 0, 1].map(mood => [`level ${L}, site ${site}, mood ${mood}`, S({ L, site, mood, seed: L * 91 + site * 8 })])),
  ...['war', 'expelled'].map(state => [`level ${L}, ${state}`, S({ L, state })]),
  ...Array.from({ length: STAGES[L] }, (_, st) => [0, 0.05, 0.5, 0.9, 1].map(f => [`level ${L}, stage ${st + 1} at ${f}`, S({ L, done: false, st, f, state: 'building', site: st % 3, seed: st * 37 })])).flat()]);

test('every state draws a sound picture: tags closed, numbers whole, its paints in it, no heavier than agreed', () => {
  for (const [name, s] of ALL) for (const dark of [false, true]) {
    const h = A.svg(s, dark, '#2f8f78'); assert.match(h, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/); assert.ok(!/NaN|undefined|Infinity|null/.test(h), name);
    const open = []; for (const m of h.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) { if (m[1]) assert.equal(open.pop(), m[2], name); else if (!m[4]) open.push(m[2]); } assert.deepEqual(open, [], name);
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, name + ': an id twice');
    for (const m of h.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), `${name}: ${m[1]} is not in the picture`);
    const [x, y, w, hh] = /viewBox="([^"]+)"/.exec(h)[1].split(' ').map(Number); assert.ok(x >= 0 && y >= 0 && x + w <= 960 && y + hh <= 460 && Math.abs(w / hh - 16 / 9) < 0.001, `${name}: ${x} ${y} ${w} ${hh}`);
    assert.ok(h.length < 90e3, `${name}: ${h.length} bytes`);
  }
});

test('every colour a picture uses is the laboratory’s, in the light and the dark', () => {
  const { lab } = make(); for (const t of [lab.LIGHT, lab.DARK]) { const have = new Set([...t.matchAll(/(--la-[a-z0-9]+):/g)].map(m => m[1]));
    for (const [name, s] of ALL) for (const m of A.svg(s, t === lab.DARK, '#000').matchAll(/var\((--la-[a-z0-9]+)\)/g)) assert.ok(have.has(m[1]), `${name}: ${m[1]}`);
    for (const T of A.STONE) for (const m of (T.l + T.d).matchAll(/(--la-[a-z0-9]+):/g)) assert.ok(have.has(m[1]), m[1]); }
});

test('each level, stage, host and mood is a picture of its own; the works show the plan of what is to come', () => {
  const of = o => A.svg(S(o), false, '#2f8f78'), seen = new Map();
  for (const [name, s] of ALL) { const h = A.svg(s, false, '#2f8f78'); if (seen.has(h)) assert.match(name + seen.get(h), / at 1.* at 0\.9| at 0\.9.* at 1/, `${name} is ${seen.get(h)}`); seen.set(h, name); }
  assert.notEqual(of({ seed: 9 }), of({ seed: 17 }), 'another host, another street');
  for (const L of [1, 2, 3]) { assert.doesNotMatch(of({ L }), /class="la-plan"/, 'nothing left to build'); assert.match(of({ L, done: false, st: 0, f: 0.5 }), /class="la-plan"/); assert.match(of({ L }), /class="la-lit"/); assert.doesNotMatch(of({ L, state: 'war' }), /class="la-lit"/, 'no light on in a war'); }
});

test('the flags: the mission’s own over it and its host’s before it; over the old building while a new one rises; none of its own when it is shut', () => {
  const who = (o, own = { k: 1 }, host = { k: 2 }) => [...A.flags('m:x', S(o), own, host)].map(f => f[4]);
  for (const L of [1, 2, 3]) { assert.deepEqual(who({ L }), ['own', 'host']); assert.deepEqual(who({ L, state: 'war' }), ['host']); assert.deepEqual(who({ L, state: 'expelled' }), ['host']); }
  assert.deepEqual(who({ L: 1, done: false }), ['host'], 'no mission yet'); assert.deepEqual(who({ L: 3, done: false }), ['own', 'host']);
  assert.deepEqual(who({}, { k: 1 }, null), ['own'], 'a street abroad, no host chosen');
  for (const L of [1, 2, 3]) for (const done of [true, false]) for (const [u, l, t, w] of A.flags('m:x', S({ L, done }), { k: 1 }, { k: 2 })) assert.ok(u.startsWith('blob:') && l > 0 && t > 0 && w > 1 && l + w < 100 && t + w * 16 / 9 / 1.5 < 100, `level ${L}: ${l} ${t} ${w}`);
});

test('a picture keeps its address until what it shows changes; the theme changes them all; none until the laboratory’s pieces are in', () => {
  const { A, blobs, ctx } = make(), a = A.pic('m:x', S({ done: false, f: 0.41 })), n = blobs.length;
  assert.equal(A.pic('m:x', S({ done: false, f: 0.42 })), a, 'less than a twentieth more'); assert.equal(blobs.length, n);
  assert.notEqual(A.pic('m:x', S({ done: false, f: 0.5 })), a); assert.notEqual(A.pic('m:y', S({})), a);
  const b = A.pic('m:y', S({})); ctx.dark = '1'; assert.notEqual(A.pic('m:y', S({})), b); assert.match(blobs.at(-1), /\.la-day\{display:none\}/);
  assert.equal(make({ lab: () => null }).A.pic('m:x', S({})), '');
});

test('the page’s side: the picture and its flags, escaped words, nothing asked for while another tab is shown', () => {
  const asked = []; const ctx = { S: { view: '' }, AL: { tab: 'relations' }, LZ_API: {}, flagSVG: () => '', render() {}, dpSetTab() {}, document: {}, esc: s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), hash: s => s.length, gwOf: () => -20, myId: () => 'me', territory: () => ({ byId: {}, list: [] }), isCoastal: () => false, MAP: { T: [], nbr: [] },
    lzMod: k => { asked.push(k); return { pic: (slot, D) => { ctx.D = D; return 'blob:1'; }, flags: () => [['blob:2', 10, 20, 5, 'own']] }; } };
  vm.createContext(ctx); vm.runInContext(read('game/parts/js/2026-12-23-embassy-art.js'), ctx);
  const x = { id: 'npc-a', npc: true, n: { flag: {} } }, P = { L: 2, done: true, st: 0, f: 0 };
  assert.match(ctx.emFig('m:a', P, 'open', {}, x, 'A "<b>" street', '<i></i>'), /^<figure class="em-fig" role="group" aria-label="A &#34;&#60;b&#62;&#34; street"><i><\/i><\/figure>$/); assert.deepEqual(asked, []);
  ctx.AL.tab = 'embassies'; const h = ctx.emFig('m:a', P, 'war', {}, x, '');
  assert.match(h, /^<span class="em-fig shut"><img class="em-pic" src="blob:1" alt=""[^>]*><img class="em-fl own" src="blob:2" alt="" style="left:10\.00%;top:20\.00%;width:5\.00%"><\/span>$/); assert.equal(ctx.D.mood, -1); assert.equal(ctx.D.state, 'war');
});
