// The laboratory, drawn (game/lazy/labart.js, docs/research.md › The laboratory, drawn): every building stage, level and
// mishap draws a sound picture, in colours both themes have; the works show a crane and a plan of what is to come, an
// open laboratory neither; and the page's side of it (js/1010 rsLabArt, js/2026-12-23-lab-art.js labCards).
//   node --test test/lab-art.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(f, 'utf8'), src = read('game/lazy/labart.js');
const FLAG = '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#b3302a"/></svg>';
function lab() { const window = {}; vm.runInNewContext(src, { window }); return window.EdictumLazy.labart({ flagSVG: f => f ? FLAG : '', redraw() {} }); }
const A = lab(), nat = { flag: { k: 1 }, name: '<b>Mischief</b>' };
const S = o => ({ plan: false, st: 5, f: 0, open: true, l: 0, xl: 0, xf: 0, works: false, nat, site: 0, ...o }), works = (st, f, o) => S({ st, f, open: false, works: true, ...o });
const ALL = [['plan', S({ plan: true, open: false, st: 0 })], ['ruin', S({ ruin: true, open: false, l: 3 })], ['fresh', S({ fresh: true })],
  ...[0, 1, 2, 3, 4].flatMap(st => [0, 0.2, 0.5, 0.75, 1].map(f => [`stage ${st + 1} at ${f}`, works(st, f, { site: st % 3 })])),
  ...[...Array(9)].flatMap((_, l) => [[`level ${l + 1}`, S({ l, site: l % 3 })], [`level ${l + 1}, held by an enemy`, S({ l, lost: true })]]),
  ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap(x => [0, 0.5, 0.99].map(f => [`level ${x + 1} rising at ${f}`, S({ l: x - 1, xl: x, xf: f, works: true })]))];

test('every state draws a sound picture: tags closed, numbers whole, its own ids, a view within the sheet, no heavier than agreed', () => {
  for (const [name, s] of ALL) {
    const h = A.scene(s, 'lab', 'The laboratory');
    assert.ok(!/NaN|undefined|Infinity|null/.test(h), name);
    const open = []; for (const m of h.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) { if (m[1]) assert.equal(open.pop(), m[2], name); else if (!m[4]) open.push(m[2]); } assert.deepEqual(open, [], name);
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, name + ': an id twice');
    for (const i of ids) assert.match(i, /^la-lab-/, name);
    for (const m of h.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), `${name}: ${m[1]} is not in the picture`);
    const [x, y, w, hh] = /viewBox="([^"]+)"/.exec(h)[1].split(' ').map(Number); assert.ok(x >= 0 && y >= 0 && x + w <= 960 && y + hh <= 460.1 && Math.abs(hh / w - 460 / 960) < 0.001, `${name}: ${x} ${y} ${w} ${hh}`);
    assert.ok(h.length < 90e3 && h.match(/<[a-z]/gi).length < 640, `${name}: ${h.length} bytes, ${h.match(/<[a-z]/gi).length} elements`);
    assert.ok(!/Mischief/.test(h), 'nothing a player writes is in it');
  }
});

test('two pictures on one page keep their paints apart', () => {
  const ids = k => [...A.scene(S({ l: 8 }), k, '').matchAll(/ id="([^"]+)"/g)].map(m => m[1]), a = ids('lab'), b = new Set(ids('ov'));
  assert.ok(a.length > 15 && a.every(i => !b.has(i)));
});

test('every colour used is there in the light and the dark, and both themes have the same ones', () => {
  const names = t => [...t.matchAll(/(--la-[a-z0-9]+):/g)].map(m => m[1]).sort(), L = names(A.LIGHT), D = names(A.DARK);
  assert.deepEqual(L, D); assert.equal(new Set(L).size, L.length);
  const used = new Set(); for (const [, s] of ALL) for (const m of A.scene(s, 'lab', '').matchAll(/var\((--la-[a-z0-9]+)\)/g)) used.add(m[1]);
  for (const u of used) assert.ok(L.includes(u), `${u} has no colour`);
  for (const n of L) assert.ok(used.has(n) || n === '--la-dark', `${n} is never used`);
});

test('the works have a crane and the plan of what is to come; an open laboratory has neither, but its flags and lit windows', () => {
  const has = (s, c) => new RegExp(`class="${c}["\\s]`).test(A.scene(s, 'lab', ''));
  for (let st = 0; st < 4; st++) { assert.ok(has(works(st, 0.5), 'la-crane') && has(works(st, 0.5), 'la-plan'), 'stage ' + (st + 1)); assert.ok(!has(works(st, 0.5), 'la-lit')); }
  assert.ok(!has(works(4, 0.5), 'la-crane') && !has(works(4, 0.5), 'la-plan'), 'none for the inauguration');
  for (let l = 0; l < 9; l++) assert.ok(!has(S({ l }), 'la-crane') && !has(S({ l }), 'la-plan') && has(S({ l }), 'la-flag') && has(S({ l }), 'la-lit'), 'level ' + (l + 1));
  for (let x = 1; x < 9; x++) assert.ok(has(S({ l: x - 1, xl: x, xf: 0.4 }), 'la-plan') && has(S({ l: x - 1, xl: x, xf: 0.4 }), 'la-crane') === (x < 8), 'level ' + (x + 1) + ' rising');
  assert.ok(/class="la busy"/.test(A.scene(works(1, 0.5), 'lab', '')) && !/class="la busy"/.test(A.scene(S({}), 'lab', '')));
});

test('each level adds to the picture; the nation’s own flag flies over it, and an enemy’s when it is held', () => {
  let was = ''; for (let l = 0; l < 9; l++) { const h = A.scene(S({ l }), 'lab', '').replace(/viewBox="[^"]*"/, ''); assert.notEqual(h, was); was = h; }
  assert.equal((A.scene(S({}), 'lab', '').match(/<image href="data:image\/svg\+xml/g) || []).length, 2);
  const held = A.scene(S({ lost: true }), 'lab', ''); assert.ok(/class="la-flag enemy"/.test(held) && /class="la-p la-foe"/.test(held)); assert.ok(!/<image|class="la-lit"/.test(held), 'no flag of its own, no light on');
});

test('the small pictures: one for each stage and institution, sound, and complete without the page', () => {
  for (const [k, n] of [['s', 5], ['i', 9]]) for (let j = 0; j < n; j++) { const h = A.small(k, j, nat, 1); assert.match(h, /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/); assert.doesNotMatch(h, /NaN|undefined/); const [x, y, w, hh] = /viewBox="([^"]+)"/.exec(h)[1].split(' ').map(Number); assert.ok(x >= 0 && y >= 0 && x + w <= 960 && y + hh <= 461, `${k}${j}: ${x} ${y} ${w} ${hh}`); }
});

test('nothing moves for a player who prefers reduced motion', () => {
  assert.match(A.CSS, /:root\[data-motion="reduce"\] \.la \*\{animation:none!important\}/); assert.match(A.CSS, /@media \(prefers-reduced-motion:reduce\)\{\.la \*\{animation:none!important\}\}/);
});

/* ── the page's side ── */
const p10 = read('game/parts/js/1010-player-survey.js'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

test('the picture is drawn anew only for a whole hundredth, and until its file is in the page keeps its place and its words', () => {
  const ctx = { mod: null, esc, Math, Object, rsInstName: () => 'the "Royal" <Academy>' }; ctx.lzMod = () => ctx.mod; vm.createContext(ctx);
  vm.runInContext(cut(p10, 'function rsLabArt(S,key){', '/* how far the works have got, in a bar'), ctx);
  assert.match(ctx.rsLabArt(works(2, 0.5), 'lab'), /^<div class="la-box"><svg class="la" viewBox="0 0 960 460" role="img" aria-label="The laboratory under construction, stage 3 of 5"><\/svg><\/div>$/);
  ctx.mod = A;
  assert.equal(ctx.rsLabArt(works(2, 0.501), 'lab'), ctx.rsLabArt(works(2, 0.504), 'lab')); assert.notEqual(ctx.rsLabArt(works(2, 0.5), 'lab'), ctx.rsLabArt(works(2, 0.6), 'lab'));
  assert.match(ctx.rsLabArt(S({ xl: 4, l: 3 }), 'lab'), /aria-label="The laboratory, with the &quot;Royal&quot; &lt;Academy&gt; rising beside it"/);
});

test('the cards: a picture, a number, the words escaped, a tag and how far it is; no picture until the file is in', () => {
  const ctx = { mod: null, esc, S: { view: '' }, LZ_API: {}, flagSVG: () => '', render() {}, rsOf: n => n.nrp }; ctx.lzMod = () => ctx.mod; vm.createContext(ctx);
  vm.runInContext(read('game/parts/js/2026-12-23-lab-art.js'), ctx);
  const rows = [['done', '✓', 'One', 'a <b>', 'Built', null], ['now', 2, 'Two', 'b', 'Under way', 0.256], ['later', 3, 'Three', 'c', '', null]];
  let h = ctx.labCards({ nrp: { o: 2 } }, 's', 'rs-steps', rows);
  assert.match(h, /^<ol class="rs-steps la-cards">/); assert.doesNotMatch(h, /<img/); assert.match(h, /a &lt;b&gt;/); assert.match(h, /<li class="now">.*<i style="width:25\.6%">/); assert.equal((h.match(/la-tag/g) || []).length, 2);
  const asked = []; ctx.mod = { pic: (k, j, n, site) => { asked.push([k, j, site]); return 'blob:x' + j; } }; h = ctx.labCards({ nrp: { o: 2 } }, 's', 'rs-steps', rows);
  assert.deepEqual(asked, [['s', 0, 2], ['s', 1, 2], ['s', 2, 2]]); assert.equal((h.match(/<img src="blob:x\d" alt=""/g) || []).length, 3);
});
