// Banknotes, round four (2026-11-29): the parts that need no page. The new fields a currency keeps (cuNoteClean,
// cuCoinClean), the coin set (cuCoinAt, cuCoinScale), each value's own back (cuBkAt), the drawn sign's code (cuSgnOk),
// locked designs falling back in cuOf; then, cut from the game's section with stand-ins, the sign's code both ways,
// the album's sources, Spot the Forgery's puzzles (each reader's own, every forgery a real change) and its payment.
// Run with: node --test test/currency-showcase.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const GAME = gameSource();
const plain = v => JSON.parse(JSON.stringify(v));
const DAY = 864e5, NOW = Date.UTC(2026, 10, 29, 12);
function gameFn(name) {
  const a = GAME.indexOf('function ' + name + '(');
  assert.ok(a >= 0, 'the game has function ' + name);
  let i = GAME.indexOf('{', a), depth = 0;
  for (; i < GAME.length; i++) { const c = GAME[i]; if (c === '{') depth++; else if (c === '}' && --depth === 0) break; }
  return GAME.slice(a, i + 1);
}
const cut = (from, to) => { const a = GAME.indexOf(from), b = GAME.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from}`); return GAME.slice(a, b); };
/* the pure currency block, as test/fx.test.mjs evaluates it */
const PURE = cut('/* ── currency: pure helpers', '/* ── currency: end of pure helpers ── */');
function pure() {
  const ctx = vm.createContext({ clamp: (v, a, b) => Math.max(a, Math.min(b, v)), plural: w => w + 's' });
  vm.runInContext(PURE + '\nthis.C={cuNoteClean,cuCoinClean,cuClean,cuOf,cuCoinAt,cuCoinScale,cuBkAt,cuSgnOk,cuDenInk,CU_COINS,CU_DENOMS,CU_ROS,CU_LOCK,CU_SCTS,setHolds:f=>{CU_HOLDS=f;}};', ctx);
  return ctx.C;
}
const C = pure();

test('a value of the series keeps its own subject and back, and nothing unknown', () => {
  const o = plain(C.cuNoteClean({ ov: { 10: { por: 'harbour', bk: 'map', x: 1 }, 20: { por: 'dragon', bk: 'moon' }, 50: { c1: '#112233', por: 'capital' }, 3: { por: 'leader' } } }));
  assert.deepEqual(o, { ov: { 10: { por: 'harbour', bk: 'map' }, 50: { c1: '#112233', por: 'capital' } } });
  assert.equal(C.cuBkAt({ bk: 'arms', ov: { 10: { bk: 'map' } } }, 10), undefined, 'a value may ask for the map against the series');
  assert.equal(C.cuBkAt({ bk: 'arms', ov: { 10: { bk: 'harbour' } } }, 10), 'harbour');
  assert.equal(C.cuBkAt({ bk: 'arms', ov: { 10: { c1: '#112233' } } }, 10), 'arms', 'its own colours alone leave the series’ back');
  assert.equal(C.cuBkAt({}, 100), undefined);
});

test('the sign, the secret and the bank’s paper are kept only when valid', () => {
  const ok = '@c02h6b3494jbphm,@s02b0bs,@s024aga,:2aa';
  assert.ok(C.cuSgnOk(ok));
  for (const bad of ['', 'x', '@s02', '@s024a', '@x024aga', '@s094aga', '@s02zzzz', ':4aa', '@s024aga,', ',@s024aga', 'A,B', 12, null,
    Array.from({ length: 11 }, () => '@s024aga').join(','), Array.from({ length: 7 }, () => ':2aa').join(','), '@s02' + '4a'.repeat(22)]) assert.ok(!C.cuSgnOk(bad), JSON.stringify(bad));
  const o = plain(C.cuNoteClean({ sgn: ok, sct: '  Look   closer, traveller, there is more here than meets the eye ', scs: 'key', pcs: 'm', pbc: 8, ptk: 'n' }));
  assert.deepEqual(o, { sgn: ok, sct: 'Look closer, traveller, there is more he', scs: 'key', pcs: 'm', pbc: 8, ptk: 'n' });
  assert.equal(o.sct.length <= 40, true);
  assert.deepEqual(plain(C.cuNoteClean({ sgn: 'x', sct: '<b>', scs: 'dragon', pcs: 'c', pbc: 6, ptk: 's' })), { sct: 'b' });
  assert.equal(C.cuNoteClean({ pbc: '4' }), null, 'a number of coupons is a number');
  assert.deepEqual(Object.keys(C.CU_SCTS), ['eye', 'key', 'star', 'moon', 'fish', 'crown']);
});

test('the coin set: each value in the metal its place gives it, the largest bimetallic, any shape of its own', () => {
  assert.deepEqual(plain(C.cuCoinClean({ st: 1, lm: 'copper', hm: 'bi', tb: 0, ss: 's', cv: { 50: 'flower', 3: 'round', 10: 'nope' } })), { st: 1, lm: 'copper', tb: 0, ss: 's', cv: { 50: 'flower' } });
  assert.equal(C.cuCoinClean({ st: 2, tb: 1, ss: 'x' }), null);
  const c = { coin: { met: 'gold', shape: 'round', den: 1, st: 1, lm: 'patina', hm: 'platinum', cv: { 20: 'flower' } } };
  const at = d => C.cuCoinAt(c, d).coin;
  assert.deepEqual([1, 2, 5, 10, 20].map(d => at(d).met), ['patina', 'patina', 'patina', 'platinum', 'platinum']);
  assert.deepEqual([at(50).met, at(50).ring, at(50).core], ['bi', 'gold', 'platinum'], 'the 50 is bimetallic, its core the larger values’ metal');
  assert.equal(at(20).shape, 'flower');assert.equal(at(10).shape, 'round');assert.equal(at(10).den, 10);
  const t = { coin: Object.assign({}, c.coin, { tb: 0, ring: 'copper' }) };
  assert.equal(C.cuCoinAt(t, 50).coin.met, 'platinum');assert.equal(C.cuCoinAt(t, 50).coin.ring, undefined, 'a plain 50 has no ring');
  const d = { coin: { st: 1 } };assert.deepEqual([1, 10, 50].map(v => C.cuCoinAt(d, v).coin.met), ['copper', 'silver', 'bi']);
  const one = { coin: { met: 'gold', den: 5 } };assert.equal(C.cuCoinAt(one, 50), one, 'no set: the coin as designed');
  const g = C.CU_COINS.map(v => C.cuCoinScale({}, v)), s = C.CU_COINS.map(v => C.cuCoinScale({ ss: 's' }, v));
  for (let i = 1; i < g.length; i++) { assert.ok(g[i] > g[i - 1] && s[i] > s[i - 1]); }
  assert.ok(s[s.length - 1] - s[0] > g[g.length - 1] - g[0], 'steeper steps spread wider');
});

test('designs a nation does not hold fall back, a value’s subject and the set’s metals and shapes too', () => {
  C.setHolds(() => false);
  try {
    const n = { name: 'Testland', currency: 'crown', cur: { note: { por: 'cat', ov: { 10: { por: 'cat', c1: '#112233' }, 20: { por: 'harbour' } } }, coin: { st: 1, lm: 'rose', hm: 'silver', cv: { 10: 'octo', 20: 'flower' } } } };
    const o = C.cuOf(n);
    assert.equal(o.note.por, 'leader');assert.deepEqual(plain(o.note.ov), { 10: { c1: '#112233' }, 20: { por: 'harbour' } });
    assert.equal(o.coin.lm, undefined);assert.equal(o.coin.hm, 'silver');assert.deepEqual(plain(o.coin.cv), { 20: 'flower' });
    assert.equal(n.cur.note.ov[10].por, 'cat', 'the record itself is left alone');
  } finally { C.setHolds(null); }
});

/* the section's code, with stand-ins for the page */
function section(extra) {
  const ctx = vm.createContext({ clamp: (v, a, b) => Math.max(a, Math.min(b, v)), plural: w => w + 's', DAY, RES: ['food', 'timber', 'iron', 'oil', 'goods'], document: { addEventListener() {} }, console, ...extra });
  vm.runInContext(PURE + '\n' + gameFn('hash') + '\n' + gameFn('rng') + '\n' + extra.code + '\nthis.X={' + extra.out + '};', ctx);
  return ctx.X;
}
test('the sign’s code both ways: what is drawn is what is kept', () => {
  const X = section({ code: cut('const CU_SGN_W=', 'function cuSgnInner('), out: 'cuSgnParse,cuSgnCode,cuSgnPath,cuSgnOk' });
  let s = 11;const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, pt = () => [Math.round(r() * 20) / 2, Math.round(r() * 28) / 2];
  for (let i = 0; i < 300; i++) {
    const m = { st: Array.from({ length: 1 + Math.floor(r() * 10) }, () => ({ c: r() < .5 ? 'c' : 's', w: String(1 + Math.floor(r() * 3)), p: Array.from({ length: 2 + Math.floor(r() * 20) }, pt) })),
      dt: Array.from({ length: Math.floor(r() * 7) }, () => ({ z: String(1 + Math.floor(r() * 3)), p: pt() })) };
    const code = X.cuSgnCode(m);assert.ok(X.cuSgnOk(code), code);assert.deepEqual(plain(X.cuSgnParse(code)), m);
  }
  assert.equal(X.cuSgnPath({ c: 's', p: [[0, 0], [10, 0], [0, 0]] }), 'M0 0L10 0L0 0', 'two points and back to the start is a line, not a shape');
  assert.match(X.cuSgnPath({ c: 's', p: [[0, 0], [10, 0], [5, 8], [0, 0]] }), /Z$/, 'a stroke that ends where it began is closed');
  assert.match(X.cuSgnPath({ c: 'c', p: [[0, 0], [5, 5], [10, 0]] }), /^M0 0C/, 'a curved stroke is smooth');
});

test('the album collects from trades, gifts sent and answered, embassies at work and pages visited', () => {
  const X = section({ code: gameFn('cuAlbOf') + '\n' + gameFn('cuAlbFrom'), out: 'cuAlbFrom' });
  const n = { deals: [{ w: 'a' }, null, { x: 1 }], gft: [{ to: 'b' }], gfr: [{ f: 'c' }], ems: { d: { l: 1 }, e: { l: 0 } }, pp: { v: { f: [1], g: [2] } } };
  assert.deepEqual(plain(X.cuAlbFrom(n)), [['a', 't'], ['b', 'g'], ['c', 'g'], ['d', 'e'], ['f', 'v'], ['g', 'v']]);
  assert.deepEqual(plain(X.cuAlbFrom({})), []);
});

/* Spot the Forgery: puzzles and the commit hook, with the region as stand-ins */
function forgery(nations, me = 'me', cb = false) {
  const hooks = [], C2 = pure();
  const X = section({ axCb: () => cb, cuEraOf: (n, e) => e || 'classic', cuFonts: () => ({}), myId: () => me, allNations: () => nations, cuOf: n => C2.cuOf(n), ddAmt: (n, r, base, share) => Math.max(base, Math.round((n.rate || 0) * share)),
    stockNow: n => Object.assign({}, n.stock), stockLimit: (n, r, v) => Math.min(1000, v), roundStock: s => s, num0: v => +v || 0,
    gbBump: (n, k, by) => { n.tly = n.tly || {};n.tly[k] = (n.tly[k] || 0) + by; }, COMMIT_HOOKS: { unshift: f => hooks.push(f) }, NORM_HOOKS: { push() {} },
    S: { nation: null }, OBS: false, code: gameFn('cuMix') + '\n' + gameFn('cuTok') + '\n' + cut('const CU_FG_BASE=', 'NORM_HOOKS.push((n,d)=>{'),
    out: 'cuFgPuzzle,cuFgAmt,cuFgStreak,cuFgDay,cuFgFar,cuFgDetails,cuTok,cuOf,CU_FG_DIFF,CU_FG_BY,CU_FG_RES,CU_FG_SEE' });
  return { X, hook: hooks[0] };
}
const region = () => ['k1', 'k2', 'k3', 'k4', 'k5'].map((id, i) => ({ id, n: { name: 'Land ' + i, seed: id, currency: ['crown', 'mark', 'florin', 'dollar', 'peso'][i], flag: { c: ['#203070', '#C03030'] } } }));
test('every reader has their own puzzle each day, and the forged note differs in its one detail', () => {
  const { X } = forgery(region()), keys = new Set();
  const p1 = X.cuFgPuzzle(NOW), p2 = X.cuFgPuzzle(NOW + 3600e3);
  assert.equal(p1.x.id, p2.x.id);assert.equal(p1.k, p2.k);assert.equal(p1.d.k, p2.d.k);assert.equal(p1.res, p2.res);
  const days = new Set(), readers = new Set();
  for (let i = 0; i < 40; i++) { const p = X.cuFgPuzzle(NOW + i * DAY);days.add(p.x.id + p.k + p.d.k);keys.add(p.d.k);assert.ok(p.k >= 0 && p.k < 3);assert.ok(X.CU_FG_RES.includes(p.res)); }
  for (const who of ['ann', 'bob', 'cy', 'dee', 'eve', 'fay']) { const { X: Y } = forgery(region(), who), p = Y.cuFgPuzzle(NOW);readers.add(p.x.id + p.k + p.d.k); }
  assert.ok(days.size > 20, 'a new puzzle most days');assert.ok(readers.size >= 4, 'readers do not share one puzzle');assert.ok(keys.size >= 8, 'many kinds of forgery come up');
  for (let i = 0; i < 60; i++) {
    const p = X.cuFgPuzzle(NOW + i * DAY), a = p.c.note, b = p.fake.note;
    const diff = Object.keys(Object.assign({}, a, b)).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    assert.ok(diff.length >= 1, `${p.d.k} changes something`);
    assert.ok(diff.every(k => k === p.d.k || k === 'ov'), `${p.d.k} changes only its own detail: ${diff}`);
  }
  assert.equal(forgery([]).X.cuFgPuzzle(NOW), null, 'nothing to seize in an empty region');
});
/* VIT-1G6G3: a black note's forged "main colour" was the same black */
test('a forged colour can be seen on every note: black, white, greys and the colours close to them too', () => {
  const { X } = forgery(region());
  assert.ok(X.cuFgFar('#000000', '#000000') === 0 && Math.abs(X.cuFgFar('#000000', '#FFFFFF') - 100) < .1, 'the distance runs from 0 to 100, black to white');
  const inks = ['#000000', '#0A0A0C', '#16161A', '#2B2B2B', '#808080', '#C0C0C0', '#F6F1E2', '#FFFFFF', '#1A1F2B', '#203070', '#C03030', '#F0C020', '#1D6A5C'];
  let s = 5;const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (const c1 of inks) for (const c2 of ['#FFFFFF', '#777777']) for (const era of ['classic', 'antique', 'deco', 'polymer', 'future']) for (const strip of [0, 1, 3]) {
    /* the value's own colours (the series sheet) on the notes without a strip */
    const note = strip === 0 ? { c1: '#203070', c2: '#C03030', ov: { 100: { c1, c2 } } } : { c1, c2 }, n = { name: 'Yarrowdel', seed: 'y', cur: { note: { ...note, era, strip } } }, c = X.cuOf(n), t = X.cuTok(n, c, 100, 100);
    for (const d of X.CU_FG_DIFF.filter(d => d.k === 'c1' || d.k === 'c2')) {
      if (!X.cuFgDetails(c.note, n).includes(d)) { assert.ok(d.k === 'c2' && (era === 'future' || era === 'deco' && strip !== 1), `${d.k} is left out only where it is not printed`);continue; }
      const f = X.cuTok(n, { ...c, note: { ...c.note, ...d.fx(c.note, r, n, c) } }, 100, 100), at = `${d.k} of ${c1}/${c2}, ${era}, strip ${strip}`;
      const far = d.k === 'c1' ? X.cuFgFar(t.c1, f.c1) : Math.max(X.cuFgFar(t.rule, f.rule), strip === 1 ? .6 * X.cuFgFar(t.c2, f.c2) : 0);
      assert.ok(far >= X.CU_FG_SEE[d.k], `${at}: ${far.toFixed(1)}`);
      assert.equal(d.k === 'c1' ? f.c2 : f.c1, d.k === 'c1' ? t.c2 : t.c1, `${at}: the other colour is left alone`);
    }
  }
  assert.equal(X.CU_FG_BY.c1.fx(X.cuOf({ cur: { note: { c1: '#1D6A5C' } } }).note, r, {}, X.cuOf({})).c1, '#1D4A6A', 'a colour with a hue is still turned round the wheel');
});
test('a detail that would not show on the note is never the forged one', () => {
  const { X } = forgery(region()), keys = (note, n = {}) => { const m = { name: 'A', seed: 'a', cur: { note }, ...n };return Array.from(X.cuFgDetails(X.cuOf(m).note, m), d => d.k); };
  assert.equal(keys({}).length, X.CU_FG_DIFF.length, 'a plain note can have any of them');
  assert.deepEqual(keys({ c1: '#6B5B3A', c2: '#2D4A2B' }), keys({}).filter(k => k !== 'ros' && k !== 'bd'), 'a line as dark as the ground hides the border and the corners');
  const green = { cur: { note: { c1: '#1D6A5C', c2: '#7A2E2E' } } }, both = Y => Array.from(Y.cuFgDetails(Y.cuOf(green).note, green), d => d.k).filter(k => k === 'ros' || k === 'bd').length;
  assert.deepEqual([both(X), both(forgery(region(), 'me', true).X)], [2, 0], 'red on green is told by its colour alone, so not for a colour-blind reader');
  assert.ok(!keys({ lop: { frame: 0 } }).some(k => ['ros', 'bd'].includes(k)));assert.ok(!keys({ lop: { security: .1 } }).includes('strip'));
  assert.ok(!keys({ fx: { text: 'uv' } }).some(k => ['cs', 'ink'].includes(k)), 'printed for UV light only');
  assert.ok(!keys({ fx: { paper: 'foil' } }).includes('c1') && keys({ fx: { paper: 'foil' } }).includes('pat'), 'gold foil hides the colour, not the engraving');
  assert.ok(!keys({ den: 50 }, { cuF: { o: 1 } }).includes('por'), 'the Face Value edict decides the picture on the 50');
  assert.ok(keys({ lay: 'minimal', lop: { paper: 0, security: 0, frame: 0, vignette: 0, emblem: 0, text: 0 } }).length > 0, 'there is always something to forge');
});
test('with Colour blindness set no colour is the clue, and nothing else about the puzzle moves', () => {
  const { X } = forgery(region()), { X: Y } = forgery(region(), 'me', true);let col = 0;
  for (let i = 0; i < 200; i++) {
    const p = X.cuFgPuzzle(NOW + i * DAY), q = Y.cuFgPuzzle(NOW + i * DAY);if (p.d.col) col++;
    assert.ok(!q.d.col, q.d.k);assert.deepEqual([q.x.id, q.k, q.res], [p.x.id, p.k, p.res]);
    /* answered before the setting was changed: the notes shown are the ones that were judged */
    const a = Y.cuFgPuzzle(NOW + i * DAY, '', p.d.k);assert.equal(a.d.k, p.d.k);assert.deepEqual(plain(a.fake.note), plain(p.fake.note));
  }
  assert.ok(col > 20, 'without it colours do come up');
  assert.match(GAME, /function axCb\(\)\{return !!\(AX&&AX\.cb!=='off'\);\}/);
  assert.match(GAME, /done=H\.find\(e=>e\.d===cuFgDay\(now\)\),P=cuFgPuzzle\(now,'',done&&done\.dk\)/);
});
test('a guess is kept once a day; a right one pays its share, never past a quarter more, and counts', () => {
  const { X, hook } = forgery(region()), day = X.cuFgDay(NOW);
  const n = { rate: 400, stock: { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 } };
  assert.equal(X.cuFgAmt(n, 'iron'), 200);assert.equal(X.cuFgAmt({ rate: 0 }, 'iron'), 15, 'a small nation is paid the floor');
  n._cuFg = { d: day, ok: 1, r: 'iron', a: 9999, x: 'k1', f: 2, p: 2, dk: 'ros' };hook(n, null, NOW);
  assert.equal(n._cuFg, undefined);assert.equal(n.stock.iron, 10 + 250, 'capped at a quarter above the share');assert.equal(n.tly.cufg, 1);
  assert.deepEqual(plain(n.cuFh), [{ d: day, ok: 1, r: 'iron', a: 250, x: 'k1', f: 2, p: 2, dk: 'ros' }]);
  n._cuFg = { d: day, ok: 1, r: 'iron', a: 100, x: 'k1', f: 2, p: 2, dk: 'ros' };hook(n, null, NOW);
  assert.equal(n.stock.iron, 260);assert.equal(n.cuFh.length, 1, 'one guess a day');
  const w = { rate: 0, stock: { food: 5 } };w._cuFg = { d: day, ok: 0, r: 'food', a: 30, x: 'k1', f: 1, p: 0, dk: 'c2' };hook(w, null, NOW);
  assert.equal(w.stock.food, 5);assert.equal(w.cuFh[0].a, 0);assert.equal(w.tly, undefined, 'a wrong guess pays nothing');
  const y = { rate: 0, stock: { goods: 0 } };y._cuFg = { d: X.cuFgDay(NOW - DAY), ok: 1, r: 'goods', a: 15, x: 'k2', f: 0, p: 0, dk: 'fl' };hook(y, null, NOW);
  assert.equal(y.stock.goods, 15, 'yesterday’s guess, sent at midnight, still counts');
  const old = { rate: 0, stock: { goods: 0 } };old._cuFg = { d: X.cuFgDay(NOW - 3 * DAY), ok: 1, r: 'goods', a: 15 };hook(old, null, NOW);
  assert.equal(old.stock.goods, 0);assert.equal(old.cuFh, undefined);
  const s = { cuFh: [X.cuFgDay(NOW), X.cuFgDay(NOW - DAY), X.cuFgDay(NOW - 2 * DAY), X.cuFgDay(NOW - 4 * DAY)].map(d => ({ d, ok: 1 })) };
  assert.equal(X.cuFgStreak(s, NOW), 3);assert.equal(X.cuFgStreak({ cuFh: [{ d: X.cuFgDay(NOW - DAY), ok: 1 }] }, NOW), 1, 'before today’s guess, yesterday’s run still stands');
});
test('the Dispatch prints the box beside the riddle, and the museum has the two halls', () => {
  assert.match(GAME, /\['view','riddle','forge','dw','wx','figs','stars','fix'\]\.includes\(S\.dspSide\)/);
  assert.match(GAME, /fh=cuFgBox\(now\);\}catch\(e\)\{\}if\(fh\)boxes\.splice\(boxes\.findIndex\(b=>b\[0\]==='riddle'\)\+1\|\|1,0,\['forge','Forgery'/);
  assert.match(GAME, /MU_HALLS\.splice\(MU_HALLS\.length-1,0,\['money','Currency gallery'\],\['album','Banknote album'\]\);/);
  assert.match(GAME, /GF_KINDS\.chq=\['A cheque','a cheque on the Bank of \{N\}'\];/);
  for (const id of ['lp-cu', 'ls-cu', 's-cu']) assert.match(GAME, new RegExp(`'${id}':\\{k:'(paper|seal|stamp)',n:'[^']+',src:'free'\\}`));
});
