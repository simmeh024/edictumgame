// The nation's script (game/edictum.html, 18 November 2026): every nation writes in an alphabet of its own, 36 signs
// drawn from a seed in one of nineteen families (scrGlyphs), set in a row (scrLay) and drawn as SVG (scrSVG). It is a skin
// over the words: the record keeps them as typed, n.scr only says how they are drawn (scrClean). Letters mark words
// for the script with [[ and ]] (scrFmt puts the marks on and takes them off). The code runs here as written.
//   node --test test/nation-script.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const grab = re => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
const slice = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i > 0 && j > i, a); return html.slice(i, j); };

const ctx = vm.createContext({ Object, Array, Set, Map, Math, JSON, String, Number });
vm.runInContext([
  grab(/function hash\(str\)\{.*\}/), grab(/function rng\(seed\)\{.*\}/), grab(/const esc = .*;/),
  slice('const SCR_FAM={', '/* the script inside another drawing'),
  grab(/function scrFmt\(v,a,b\)\{[\s\S]*?\n\}/),
  grab(/const scrInk=.*;/),
  'this.X={scrPoint,scrInner,scrEdParse,scrEdCode,scrPaths,hash,SCR_FAM0,SCR_FAM,SCR_ABC,SCR_ON,SCR_B,scrClean,scrDef,scrOf,scrGlyphs,scrChars,scrLay,scrSVG,scrFmt,scrCodeOk,scrCustom,scrNode,scrSet,scrFamOf,scrMirror,scrAlike,scrDraw,scrInk,scrNum,SCR_NM,SCR_JN,SCR_FX};'
].join('\n'), ctx);
const X = ctx.X, plain = v => JSON.parse(JSON.stringify(v));

test('nineteen families, 36 different signs each, for any seed', () => {
  assert.deepEqual(Object.keys(X.SCR_FAM), ['ang', 'brush', 'wedge', 'loop', 'dot', 'knot', 'ink', 'stamp', 'mod', 'rom', 'chan', 'mos', 'star', 'blk', 'stn', 'spr', 'cord', 'seal', 'pict']);
  assert.equal(X.SCR_ABC.length, 36);
  for (const f of Object.keys(X.SCR_FAM)) for (const s of [0, 7, 4242, 99991, 4294967295]) {
    const G = X.scrGlyphs(s, f);
    assert.equal(G.length, 36);
    assert.equal(new Set(G.map(g => JSON.stringify([g.S, g.F, g.D, g.T]))).size, 36, `${f} ${s}`);
    for (const g of G) assert.ok(g.w >= 3 && g.w <= 13, `${f} ${s} width ${g.w}`);
  }
});

test('the same seed always draws the same letters; another seed, others', () => {
  const a = X.scrSVG({ s: 11, f: 'ang', w: 2 }, 'Saffron Coast'), b = X.scrSVG({ s: 11, f: 'ang', w: 2 }, 'Saffron Coast');
  assert.equal(a, b);
  assert.notEqual(a, X.scrSVG({ s: 12, f: 'ang', w: 2 }, 'Saffron Coast'));
  assert.notEqual(a, X.scrSVG({ s: 11, f: 'loop', w: 2 }, 'Saffron Coast'));
});

test('a nation without a choice writes in the script its seed gives it', () => {
  const n = { seed: 'abc', name: 'Lavyria' }, d = X.scrDef(n);
  assert.ok(Object.keys(X.SCR_FAM).includes(d.f));
  assert.deepEqual(plain(X.scrOf(n)), plain(d));
  assert.deepEqual(plain(X.scrOf({ ...n, scr: { f: 'dot', on: ['sign'] } })), { ...plain(d), f: 'dot', on: ['sign'] });
  assert.notEqual(X.scrDef({ seed: 'abd' }).s, d.s);
});

test('families added later never change the script of a nation that did not choose', () => {
  const six = ['ang', 'brush', 'wedge', 'loop', 'dot', 'knot'];
  assert.deepEqual([...X.SCR_FAM0], six);
  for (let i = 0; i < 300; i++) { const k = 'seed' + i; assert.equal(X.scrDef({ seed: k }).f, six[X.hash('scrf:' + k) % 6], k); }
});

// Stencil: every stroke stops short of every other (the bridge), so no two touch and no shape closes; a block stands
// clear of the strokes. Sprigs: a stalk from the foot of the line to the top, with at least one leaf.
test('the stencil keeps a bridge between every two strokes; a sprig is a stalk with leaves', () => {
  const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0; return Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]); };
  const dense = P => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1)); for (let j = 1; j <= n; j++) o.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return o; };
  const toLine = (q, P) => P.length === 1 ? Math.hypot(q[0] - P[0][0], q[1] - P[0][1]) : Math.min(...P.slice(1).map((b, i) => segD(q, P[i], b)));
  const apart = (A, B) => Math.min(...dense(A).map(q => toLine(q, B)), ...dense(B).map(q => toLine(q, A)));
  for (const s of [0, 7, 4242, 99991, 4294967295]) {
    const G = X.scrGlyphs(s, 'stn');
    for (const [i, g] of G.entries()) {
      assert.ok(g.br === 1 && g.S.length >= 1 && g.S.every(t => t.pf === 4 && !t.z && !t.sm && !t.br), `stn ${s} ${i}: even strokes, none closed`);
      for (let a = 0; a < g.S.length; a++) for (let b = a + 1; b < g.S.length; b++) assert.ok(apart(g.S[a].p, g.S[b].p) >= 2.2, `stn ${s} ${i}: strokes ${a} and ${b} touch`);
      for (const q of g.F || []) { const c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; assert.ok(g.S.every(t => toLine(c, t.p) >= 2.8), `stn ${s} ${i}: the block touches a stroke`); }
    }
    assert.ok(G.filter(g => (g.F || []).length).length >= 20, `stn ${s}: most signs carry a block of their own`);
    for (const [i, g] of X.scrGlyphs(s, 'spr').entries()) {
      const stalk = g.S[0], ys = stalk.p.map(q => q[1]);
      assert.ok(!g.br && stalk.sm && !stalk.br && ys[0] === 14 && Math.min(...ys) <= 1, `spr ${s} ${i}: a stalk from the foot to the top`);
      assert.ok(g.S.some(t => t.br && t.p.length === 3), `spr ${s} ${i}: at least one leaf`);
    }
  }
  assert.ok(!X.SCR_FAM0.includes('stn') && !X.SCR_FAM0.includes('spr'), 'a nation that never chose keeps its script');
  // a shuffle with sort and a random order draws a different number of times in each browser: the same nation would
  // get other letters in Firefox than in Chrome. The generators shuffle with the seed instead
  assert.doesNotMatch(slice('const SCR_GEN={', '/* a polyline of right angles'), /\.sort\(\(\)=>/);
});

test('the new families: brushed squares, stamped signs, one modern line', () => {
  const ink = X.scrGlyphs(11, 'ink'), stamp = X.scrGlyphs(11, 'stamp'), mod = X.scrGlyphs(11, 'mod');
  assert.ok(ink.every(g => g.br === 1 && g.S.length >= 1 && g.S.length <= 4 && g.S.every(t => [1, 2, 3].includes(t.pf))), 'ink: one to four brush strokes, each with its pressure');
  assert.ok(stamp.every(g => g.S.length >= 1 && !g.br), 'stamped: drawn with the pen');
  assert.ok(stamp.some(g => g.S.some(t => t.z)), 'stamped: closed shapes');
  for (const g of mod) {
    const ys = g.S[0].p.map(q => q[1]);
    assert.ok(Math.min(...ys) === 0 && Math.max(...ys) === 14, 'modern: the line reaches from the top to the foot');
    assert.ok(g.S[0].p.length >= 4);
  }
  for (const f of ['ink', 'stamp', 'mod']) assert.match(X.scrSVG({ s: 3, f, w: 2 }, 'Saffron Coast'), /<path d="M/);
});

test('the stored choice is cleaned: only what is understood is kept', () => {
  assert.deepEqual(plain(X.scrClean({ s: 12, f: 'knot', w: 3, sl: -6, tm: 'serif', ink: 'royal', on: ['arms', 'arms', 'x'], z: 1 })), { s: 12, f: 'knot', w: 3, sl: -6, tm: 'serif', ink: 'royal', on: ['arms'] });
  assert.equal(X.scrClean({ s: -1, f: 'runes', w: 4, sl: 30, tm: 'x', ink: '#12345', on: 'title', rd: 4, ct: -1, cp: 3, nm: 'x', jn: 'constructor', fx: 'toString', gp: 99, ht: 101, rr: { A: 0 }, pn: { A: 'x' } }), null);
  assert.equal(X.scrClean({ s: 1.5, sl: 0 }), null);
  assert.deepEqual(plain(X.scrClean({ dr: 'ttb', mx: 'loop', mp: 50, lf: { B: 'wedge', b: 'loop', AB: 'loop', C: 'runes' }, cg: { A: '0z,~4mD,2hf2,.c', Q: 'zz,', R: '.E' } })), { dr: 'ttb', mx: 'loop', mp: 50, lf: { B: 'wedge' }, cg: { A: '0z,~4mD,2hf2,.c' } });
  assert.equal(X.scrClean({ dr: 'ltr', mx: 'x', mp: 55, lf: [], cg: 'A' }), null);
  assert.equal(X.scrClean(null), null);
  assert.equal(X.scrClean([1]), null);
  assert.deepEqual(Object.keys(X.SCR_ON), ['title', 'arms', 'note', 'sign', 'val', 'coin', 'pass', 'map', 'city', 'air', 'edict']);
});

test('letters it has no sign for are left out; accents fall off', () => {
  assert.equal(X.scrChars('Ça va, Œuvre ß! 3 日本  ').join(''), 'CA VA, OEUVRE SS! 3');
  assert.equal(X.scrChars('  ').length, 0);
  assert.equal(X.scrSVG({ s: 1, f: 'ang', w: 2 }, '日本'), '');
  const L = X.scrLay({ s: 1, f: 'ang', w: 2 }, 'ab cd');
  assert.equal(L.items.length, 4);
  assert.equal(L.words.length, 2);
  assert.ok(L.w > 0);
});

test('the drawing carries the plain words, escaped, for screen readers and the tooltip', () => {
  const s = X.scrSVG({ s: 3, f: 'wedge', w: 1, sl: 10, tm: 'dot', ink: 'gold' }, 'a<b> "c"');
  assert.match(s, /role="img" aria-label="a&lt;b&gt; &quot;c&quot;"/);
  assert.match(s, /<title>a&lt;b&gt; &quot;c&quot;<\/title>/);
  assert.match(s, /skewX\(-10\)/);
  assert.ok(!/<script|onload/i.test(s));
  const quiet = X.scrSVG({ s: 3, f: 'dot', w: 2 }, 'abc', { label: '' });
  assert.match(quiet, /aria-hidden="true"/);
  assert.ok(!/<title>/.test(quiet));
});

test('the script button puts [[ ]] round the words, or takes them off', () => {
  assert.deepEqual(plain(X.scrFmt('one two\nthree', 2, 2)), ['[[one two]]\nthree', 0, 11]);
  assert.deepEqual(plain(X.scrFmt('[[one two]]', 0, 11)), ['one two', 0, 7]);
  assert.deepEqual(plain(X.scrFmt('a [[b c]] d', 4, 7)), ['a b c d', 2, 5]);
  assert.deepEqual(plain(X.scrFmt('say hello there', 4, 9)), ['say [[hello]] there', 4, 13]);
  assert.deepEqual(plain(X.scrFmt('one\n\ntwo', 0, 8)), ['[[one]]\n\n[[two]]', 0, 16]);
  assert.equal(X.scrFmt('   ', 1, 1), null);
});

test('a sign drawn by hand: strokes on a 5 × 8 grid, curves, closed shapes and dots, within limits', () => {
  assert.deepEqual(plain(X.scrNode(0)), [0, 0]);
  assert.deepEqual(plain(X.scrNode(39)), [10, 14]);
  assert.deepEqual(plain(X.scrNode(12)), [5, 4]);
  const g = X.scrCustom('0z,~4mD,2hf2,.c');
  assert.deepEqual(plain(g.S), [{ p: [[0, 0], [0, 14]], sm: 0 }, { p: [[10, 0], [5, 8], [10, 14]], sm: 1 }, { p: [[5, 0], [5, 6], [0, 6]], sm: 0, z: 1 }]);
  assert.deepEqual(plain(g.D), [[[5, 4], 1]]);
  assert.equal(g.x0, 0);
  assert.equal(g.w, 10);
  assert.ok(X.scrCodeOk('0z'));
  assert.ok(X.scrCodeOk('.0,.1,.2,.3'));
  assert.ok(X.scrCodeOk('.0,.1,.2,.3,.4,.5'), 'six dots');
  assert.equal(X.scrCodeOk('.0,.1,.2,.3,.4,.5,.6'), false, 'seven dots');
  assert.equal(X.scrCodeOk('01,02,03,04,05,06,07,08,09,0a,0b'), false, 'eleven strokes');
  assert.equal(X.scrCodeOk('0123456789ab'), false, 'twelve points');
  assert.equal(X.scrCodeOk('0'), false);
  assert.equal(X.scrCodeOk('0E'), false, 'no point beyond the grid');
  assert.equal(X.scrCodeOk(''), false);
});

test('a blend, a family for one letter, a sign drawn by hand: the alphabet as written', () => {
  const sp = { s: 4242, f: 'ang', mx: 'loop', mp: 50 }, i = c => X.SCR_ABC.indexOf(c);
  const fams = [...X.SCR_ABC].map(c => X.scrFamOf(sp, c)), loops = fams.filter(f => f === 'loop').length;
  assert.ok(loops >= 8 && loops <= 28, `half the letters or so from the blend, got ${loops}`);
  assert.ok(fams.every(f => f === 'ang' || f === 'loop'));
  assert.ok([...X.SCR_ABC].filter(c => X.scrFamOf({ ...sp, mp: 10 }, c) === 'loop').length < [...X.SCR_ABC].filter(c => X.scrFamOf({ ...sp, mp: 90 }, c) === 'loop').length);
  assert.ok([...X.SCR_ABC].every(c => X.scrFamOf({ ...sp, mx: 'ang' }, c) === 'ang'), 'blending the family into itself changes nothing');
  const G = X.scrSet(sp);
  for (const c of 'ABCXYZ09') assert.equal(G[i(c)], X.scrGlyphs(4242, X.scrFamOf(sp, c))[i(c)]);
  const own = X.scrSet({ ...sp, lf: { B: 'wedge' }, cg: { A: '0z', B: '' } });
  assert.equal(X.scrFamOf({ ...sp, lf: { B: 'wedge' }, cg: { A: '0z' } }, 'A'), 'own');
  assert.deepEqual(plain(own[i('A')].S), [{ p: [[0, 0], [0, 14]], sm: 0 }]);
  assert.equal(own[i('B')], X.scrGlyphs(4242, 'wedge')[i('B')]);
  assert.equal(X.scrSet(sp), G, 'the same choice is drawn once');
});

test('the words run left to right, right to left, in columns, or ox-turning', () => {
  const sp = { s: 77, f: 'wedge', w: 2 }, at = (L, c) => L.items.find(it => it.c === c);
  const ltr = X.scrLay(sp, 'AB CD'), rtl = X.scrLay({ ...sp, dr: 'rtl' }, 'AB CD');
  assert.ok(at(ltr, 'A').x < at(ltr, 'D').x);
  assert.ok(at(rtl, 'A').x > at(rtl, 'B').x && at(rtl, 'B').x > at(rtl, 'D').x);
  assert.equal(rtl.w, ltr.w);
  const col = X.scrLay({ ...sp, dr: 'ttb' }, 'AB CD', { v: 1 });
  assert.equal(col.v, 1);
  assert.ok(at(col, 'B').y > at(col, 'A').y && at(col, 'A').y === 0 && at(col, 'C').y === 0);
  assert.ok(at(col, 'A').x > at(col, 'C').x, 'the first word is the right-hand column');
  assert.ok(col.h > 28);
  const flat = X.scrLay({ ...sp, dr: 'ttb' }, 'AB CD');
  assert.equal(flat.v, 0, 'without room for columns it keeps a line');
  assert.ok(at(flat, 'A').x < at(flat, 'D').x);
  const ox = X.scrLay({ ...sp, dr: 'bou' }, 'AB CD'), G = X.scrSet(sp);
  assert.ok(at(ox, 'C').x > at(ox, 'D').x, 'the second word runs back');
  assert.equal(at(ox, 'A').g, G[0]);
  assert.equal(at(ox, 'C').g, X.scrMirror(G[2]), 'its letters mirrored');
  assert.equal(X.scrLay({ ...sp, dr: 'bou' }, 'CD', { wi: 1 }).items[0].g, X.scrMirror(G[3]), 'a line drawn a word at a time keeps count');
  assert.match(X.scrSVG({ ...sp, dr: 'ttb' }, 'AB', { v: 1 }), /style="--k:[0-9.]+"/);
});

test('the letter editor’s strokes: half units, straight or curved, a brush with its pressure and width, dots of three sizes', () => {
  const code = '@s02000s,@c23k0agks,@s12a0ac0ca0,:3a8', g = X.scrCustom(code);
  assert.ok(X.scrCodeOk(code));
  assert.deepEqual(plain(g.S), [
    { p: [[0, 0], [0, 14]], sm: 0 },
    { p: [[10, 0], [5, 8], [10, 14]], sm: 1, br: 1, pf: 0, wm: 1.6 },
    { p: [[5, 0], [5, 6], [0, 6]], sm: 0, z: 1, br: 1, pf: 4, wm: 1 }]);
  assert.deepEqual(plain(g.D), [[[5, 4], 1.5]]);
  assert.ok(g.x0 < 0 && g.w > 10, 'room either side for a thick brush');
  assert.ok(X.scrCodeOk('@c12' + '0a'.repeat(20)), 'twenty points');
  assert.equal(X.scrCodeOk('@c12' + '0a'.repeat(22)), false, 'not twenty-two');
  assert.equal(X.scrCodeOk('@c120l'), false, 'one point is not a stroke');
  assert.equal(X.scrCodeOk('@c12lo0a'), false, 'nothing right of the box (l is 10.5)');
  assert.equal(X.scrCodeOk('@c120t0a'), false, 'nothing below it (t is 14.5)');
  assert.equal(X.scrCodeOk('@x12000s'), false);
  assert.equal(X.scrCodeOk('@s62000s'), false, 'six brushes, 0 to 5');
  assert.equal(X.scrCodeOk(':4a8'), false, 'three dot sizes');
});

test('the editor reads a sign and writes it back; the old grid comes over as pen strokes', () => {
  const code = '@s02000s,@c23k0agks,@s12a0ac0ca0,:3a8', m = X.scrEdParse(code);
  assert.equal(m.st.length, 3);
  assert.deepEqual(plain(m.st[1]), { c: 'c', b: '2', w: '3', p: [[10, 0], [5, 8], [10, 14]] });
  assert.equal(X.scrEdCode(m), code);
  const old = X.scrEdParse('0z,~4mD,2hf2,.c');
  assert.deepEqual(plain(old.st.map(t => [t.c, t.b, t.p.length])), [['s', '0', 2], ['c', '0', 3], ['s', '0', 4]]);
  assert.deepEqual(plain(old.dt), [{ z: '2', p: [5, 4] }]);
  const back = X.scrEdCode(old);
  assert.equal(back, '@s02000s,@c02k0agks,@s02a0ac0ca0,:2a8');
  assert.deepEqual(plain(X.scrCustom(back).S.map(t => t.p)), plain(X.scrCustom('0z,~4mD,2hf2,.c').S.map(t => t.p)), 'the same shape on the finer grid');
  assert.equal(X.scrEdCode({ st: [{ c: 's', b: '1', w: '2', p: [[1, 1]] }], dt: [] }), '', 'a stroke of one point is dropped');
});

test('a brush stroke is filled: an even one ends round, the pen stays a line', () => {
  const sp = { w: 2, tm: 'round' }, even = X.scrPaths(X.scrCustom('@s12000s'), 0, sp), pen = X.scrPaths(X.scrCustom('@s02000s'), 0, sp);
  assert.equal(even.st, '');
  assert.match(even.fl, /^M[-0-9. L]+Z$/);
  const ys = even.fl.match(/-?[0-9.]+/g).map(Number).filter((v, i) => i % 2 === 1);
  assert.ok(Math.min(...ys) < 0 && Math.max(...ys) > 14, 'round ends reach past the first and last point');
  assert.equal(pen.fl, '');
  assert.match(pen.st, /^M0 0L0 14$/);
});

test('Roman, Chancery and Mosaic: a chisel, a joined hand, tiles', () => {
  const rom = X.scrGlyphs(7, 'rom'), chan = X.scrGlyphs(7, 'chan'), mos = X.scrGlyphs(7, 'mos');
  assert.ok(rom.every(g => g.br === 1 && g.nib > 0 && g.S.length >= 1), 'Roman: drawn with a chisel-edged brush');
  assert.ok(rom.filter(g => (g.D || []).length || g.S.some(t => t.p.every(q => q[1] < 0))).length >= 20, 'most Roman signs carry a mark of their own');
  assert.ok(chan.every(g => g.jn === 1 && g.x0 === 0 && g.w === 10 && g.nib > 0), 'Chancery: every sign joins at 0 and 10');
  assert.ok(chan.every(g => { const p = g.S[0].p; return p[0][0] === 0 && p[0][1] === 10 && p[p.length - 1][0] === 10 && p[p.length - 1][1] === 10; }), 'from the join on the left to the join on the right');
  const L = X.scrLay({ s: 7, f: 'chan', w: 2 }, 'ABC D'), at = c => L.items.find(it => it.c === c);
  assert.equal(at('B').x - at('A').x, 10, 'the signs of a word meet');
  assert.ok(at('D').x - at('C').x > 10, 'words keep their space');
  assert.ok(mos.every(g => g.T.length >= 3 && !g.S.length), 'Mosaic: tiles only');
  assert.ok(mos.every(g => { const ys = g.T.map(t => t[0][1]); return Math.max(...ys) - Math.min(...ys) >= 8; }), 'every Mosaic sign has some height');
  const tiles = X.scrPaths(mos[0], 0, { w: 2 });
  assert.equal((tiles.fl.match(/Z/g) || []).length, mos[0].T.length, 'a tile is a filled square');
  const rl = X.scrInner({ s: 7, f: 'rom', w: 2 }, X.scrLay({ s: 7, f: 'rom', w: 2 }, 'AB CD EF'));
  assert.equal((rl.match(/M[0-9.]+ 6\.23L[0-9.]+ 7L[0-9.]+ 7\.78L[0-9.]+ 7Z/g) || []).length, 2, 'a Roman line has a dot between each pair of words');
  assert.match(X.scrPoint(5, { w: 2 }), /^M5 [0-9.]+L[0-9.]+ 7L5 [0-9.]+L[0-9.]+ 7Z$/);
});

test('Constellations and Blackletter: stars on hairlines, a broad nib broken into diamonds', () => {
  for (const s of [7, 4242, 99991]) {
    const star = X.scrGlyphs(s, 'star'), blk = X.scrGlyphs(s, 'blk');
    for (const g of star) {
      assert.ok(g.br === 1 && !g.nib, 'Constellations: filled, no pen');
      assert.equal(g.F.length, 1, 'one four-pointed spark');
      assert.equal(g.F[0].length, 8);
      assert.ok(g.F.length + g.D.length >= 3, 'at least three stars');
      assert.ok(g.S.length >= 2 && g.S.every(t => t.p.length === 2 && t.pf === 4), 'two or more even hairlines');
      const stars = [g.F[0].reduce((a, q) => [a[0] + q[0] / 8, a[1] + q[1] / 8], [0, 0]), ...g.D.map(d => d[0])];
      for (const t of g.S) for (const q of t.p) assert.ok(Math.min(...stars.map(c => Math.hypot(c[0] - q[0], c[1] - q[1]))) > .4, 'a line stops short of its star');
      const ys = stars.map(c => c[1]);
      assert.ok(Math.max(...ys) - Math.min(...ys) >= 6, 'every constellation has some height');
      const cut = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
      for (let i = 0; i < g.S.length; i++) for (let j = i + 1; j < g.S.length; j++) assert.ok(!cut(...g.S[i].p, ...g.S[j].p), 'no two lines cross');
    }
    const p = X.scrPaths(star[0], 0, { w: 2 });
    assert.equal(p.st, '', 'everything is filled');
    assert.equal((p.fl.match(/Z/g) || []).length, star[0].S.length + star[0].F.length + star[0].D.length);
    for (const g of blk) {
      assert.ok(g.br === 1 && g.nib === .7 && g.S.length >= 2, 'Blackletter: a broad nib, a stem and a mark at least');
      assert.ok(g.w <= 12, `narrow (${g.w})`);
    }
    const ys = blk.flatMap(g => g.S.flatMap(t => t.p.map(q => q[1])));
    assert.ok(Math.min(...ys) < 1 && Math.max(...ys) > 13.5, 'some signs rise above the line, some fall below it');
    const one = blk.filter(g => g.S.filter(t => t.p.length >= 3 && Math.abs(t.p[t.p.length - 1][1] - t.p[0][1]) > 8).length === 1 && g.S.length === 1);
    assert.equal(one.length, 0, 'no sign is a bare stem');
  }
  // the same length of stroke: straight down it is broad, up to the right (along the nib) a hairline
  const area = d => { const f = X.scrPaths({ S: [{ p: d }], br: 1, nib: .7, nk: .72 }, 0, { w: 2 }).fl.match(/-?[0-9.]+/g).map(Number), P = []; for (let i = 0; i < f.length; i += 2) P.push([f[i], f[i + 1]]); let a = 0; for (let i = 0; i < P.length; i++) { const q = P[i], r = P[(i + 1) % P.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a) / 2; };
  assert.ok(area([[0, 0], [0, 10]]) > 3 * area([[0, 0], [7.65, -6.44]]), 'a downstroke is broad, a stroke along the nib a hairline');
  assert.deepEqual(plain(X.scrClean({ f: 'star', mx: 'blk', lf: { A: 'star', B: 'blk' } })), { f: 'star', mx: 'blk', lf: { A: 'star', B: 'blk' } });
  assert.ok(!X.SCR_FAM0.includes('star') && !X.SCR_FAM0.includes('blk'), 'a nation that never chose keeps its script');
  assert.notEqual(X.scrSVG({ s: 7, f: 'star', w: 2 }, 'Lavyria'), X.scrSVG({ s: 7, f: 'blk', w: 2 }, 'Lavyria'));
});

// 31 December 2026 (docs/script-studio.md): the finer pen, single letters drawn again or locked, no two letters alike.
test('no two letters of an alphabet look alike, in any family', () => {
  for (const f of Object.keys(X.SCR_FAM)) for (const s of [3, 5150, 888888]) {
    const G = X.scrGlyphs(s, f), twins = [];
    for (let i = 0; i < 36; i++) for (let j = i + 1; j < 36; j++) if (X.scrAlike(G[i], G[j])) twins.push(X.SCR_ABC[i] + X.SCR_ABC[j]);
    assert.deepEqual(twins, [], `${f} ${s}`);
  }
});

test('the finer pen is kept as chosen, within its limits', () => {
  const all = { s: 9, f: 'cord', ink: '#3a6b2f', gp: 4, rd: 2, ct: 3, cp: 2, ht: 115, nm: 'rods', jn: 'link', fx: 'gold', on: ['coin', 'map'], rr: { A: 2 }, pn: { B: '4.ang.0' } };
  assert.deepEqual(plain(X.scrClean(all)), all);
  assert.equal(X.scrInk(X.scrClean(all)), '#3a6b2f');
  assert.equal(X.scrInk({ ink: 'url(x)' }), '', 'nothing but a colour becomes an ink');
  assert.deepEqual(plain(X.scrClean({ s: 1, ink: '"><script>', pn: { A: '4.runes.0', B: '4.ang.0', AB: '4.ang.0' }, rr: { A: 1.5, B: 3 } })), { s: 1, pn: { B: '4.ang.0' }, rr: { B: 3 } });
});

test('one letter is drawn again, the other 35 stay; a locked letter outlives new letters and another family', () => {
  const sp = { ...plain(X.scrDef({ seed: 'abc' })), s: 4242, f: 'ang' }, i = c => X.SCR_ABC.indexOf(c), a = X.scrSet(sp), b = X.scrSet({ ...sp, rr: { K: 1 } }), sig = g => JSON.stringify([g.S, g.F, g.D, g.T]);
  assert.notEqual(sig(a[i('K')]), sig(b[i('K')]));
  for (const c of X.SCR_ABC) if (c !== 'K') assert.equal(sig(a[i(c)]), sig(b[i(c)]), c);
  const pin = { K: (4242).toString(36) + '.ang.0' }, d = X.scrSet({ ...sp, s: 77, f: 'loop', pn: pin });
  assert.equal(sig(d[i('K')]), sig(a[i('K')]), 'the locked letter is the one it was');
  assert.notEqual(sig(d[i('L')]), sig(a[i('L')]));
});

test('Cyrillic and Greek names are written with the letters they sound like', () => {
  for (const t of ['Светлана', 'Київ', 'Ελευθερία', 'Щука']) {
    const c = X.scrChars(t).join('');
    assert.match(c, /^[A-Z]+$/, t + ' ' + c); assert.ok(c.length >= 4);
  }
  assert.equal(X.scrChars('Москва').join(''), 'MOSKVA');
});

test('numerals, first letters, joins and ink effects each change the drawing and stay valid SVG', () => {
  const sp = { ...plain(X.scrDef({ seed: 'abc' })), s: 31, f: 'ang' }, t = 'Port Alder 1987', base = X.scrSVG(sp, t);
  const seen = new Set([base]);
  for (const o of [...Object.keys(X.SCR_NM).map(nm => ({ nm })), ...Object.keys(X.SCR_JN).map(jn => ({ jn })), ...Object.keys(X.SCR_FX).map(fx => ({ fx, ink: 'gold' })), { cp: 1 }, { cp: 2 }, { rd: 3 }, { ct: 3 }, { gp: 6 }, { ht: 120 }]) {
    const v = X.scrSVG({ ...sp, ...o }, t);
    assert.ok(!seen.has(v), JSON.stringify(o)); seen.add(v);
    assert.ok(!/NaN|undefined|Infinity/.test(v), JSON.stringify(o));
  }
});
