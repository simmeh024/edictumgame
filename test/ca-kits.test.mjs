// The kits of parts the Design Bureau's models are drawn from (#817 tanks, #818 small arms; docs/ca-kits.md;
// game/lazy/cakit.js and its place on the page, game/lazy/cabureau.js). These tests check:
//   - every model of tiers I to III of an office the Bureau opens has its drawing, and no other;
//   - each design phase draws something, and a level changes its own section's parts and nothing else, at every step;
//   - the drawings are sound: no missing number, every class styled in both looks, every shade there, every colour set for
//     light and dark;
//   - phases not done are dashed, the one under way marked, and only what changed moves; nothing with reduced motion;
//   - the page: a blueprint until the model is held, painted from then on, small ones on the cards, the finale, and a
//     sheet without the drawing while the kits have not arrived;
//   - the kits are a page of their own: the game's start carries one line of them, and the file keeps to its size.
// In a browser: test/ca-bureau-e2e.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const Mo = createRequire(import.meta.url)('../functions/ca-models.js');
const KIT = read('game/lazy/cakit.js'), PAGE = read('game/lazy/cabureau.js'), CORE = read('game/lazy/cabureaucore.js'), PART = read('game/parts/js/2026-12-20-ca-bureau.js');
const lazy = (src, name, G = {}, more = {}) => { const box = { window: {}, ...more }; vm.createContext(box); vm.runInContext(src, box); return box.window.EdictumLazy[name](G); };
let CSS = '', DEFS = '';
const kit = lazy(KIT, 'cakit', {}, { document: { getElementById: id => (id === 'cak-css' ? CSS : DEFS) || null, head: { insertAdjacentHTML: (_, h) => { CSS += h; } }, body: { insertAdjacentHTML: (_, h) => { DEFS += h; } } } });
const K = lazy(CORE, 'cabureaucore');
const ALL = Mo.DRAWN_OFFICES.flatMap(w => Mo.WORKSHOPS[w].tiers.flat().map(m => ({ w, id: m.id })));
const zero = () => [0, 0, 0, 0, 0, 0];
const byKey = (id, sec) => new Map(kit.parts(id, sec).map(p => [p.k, p]));

test('every tier I to III model of the Bureau’s offices is drawn, and nothing else', () => {
  assert.deepEqual(ALL.filter(m => m.w === 'tanks').map(m => m.id).sort(), Object.keys(kit.TANKS).sort());
  assert.deepEqual(ALL.filter(m => m.w === 'arms').map(m => m.id).sort(), Object.keys(kit.ARMS).sort());
  assert.equal(ALL.length, 12);
  for (const { id } of ALL) { assert.ok(kit.has(id), id); assert.ok(kit.parts(id, zero()).length >= 7, id + ' is put together from parts'); }
  assert.equal(new Set(ALL.map(m => kit.model(m.id, {}))).size, 12, 'no two alike');
  for (const no of ['fieldGun', 'toString', '__proto__', '', undefined]) { assert.equal(kit.has(no), false); assert.equal(kit.parts(no).length, 0); assert.equal(kit.model(no), ''); }
});

test('each design phase draws a part of every model, in the order of the office’s phases', () => {
  for (const { id } of ALL) {
    const P = kit.parts(id, zero());
    for (let p = 0; p < K.PHASES; p++) assert.ok(P.some(x => x.p === p), `${id}: phase ${p + 1} draws nothing`);
    assert.ok(P.every(x => Number.isInteger(x.p) && x.p >= 0 && x.p <= 5 && Number.isInteger(x.s) && x.s >= -1 && x.s <= 5), id);
    assert.equal(new Set(P.map(x => x.k)).size, P.length, id + ': every part has a name of its own');
  }
  /* the phases as the offices name them (functions/ca-models.json) */
  const at = (id, k) => byKey(id, [1, 1, 1, 1, 1, 1]).get(k).p, T = Mo.WORKSHOPS.tanks.phases, A = Mo.WORKSHOPS.arms.phases;
  assert.deepEqual([T[at('mediumTank', 'tub')], T[at('mediumTank', 'track')], T[at('mediumTank', 'motor')], T[at('mediumTank', 'hull')], T[at('mediumTank', 'cannon')]], [...T]);
  assert.deepEqual([A[at('boltRifle', 'barrel')], A[at('boltRifle', 'action')], A[at('boltRifle', 'stock')], A[at('boltRifle', 'sight')], A[at('boltRifle', 'magazine')]], [...A]);
});

test('a level changes the parts of its own section, at every step, and nothing else', () => {
  const S = { tanks: ['track', 'cannon', 'engine', 'plate', 'crew', 'shield'], arms: ['barrel', 'action', 'stock', 'sight', 'magazine', 'soldier'] };
  for (const { w, id } of ALL) for (const other of [0, 5]) for (let s = 0; s < 6; s++) for (let lv = 1; lv <= 5; lv++) {
    const a = zero().fill(other), b = [...a]; a[s] = lv - 1; b[s] = lv;
    const A = byKey(id, a), B = byKey(id, b), say = `${id}, section ${s}, level ${lv}`;
    const diff = [...new Set([...A.keys(), ...B.keys()])].filter(k => (A.get(k) || {}).svg !== (B.get(k) || {}).svg);
    assert.ok(diff.length, say + ' changes nothing');
    for (const k of diff) assert.equal((B.get(k) || A.get(k)).s, s, `${say} changes ${k}`);
  }
  for (const w of Object.keys(S)) S[w].forEach((k, s) => assert.equal(byKey(w === 'tanks' ? 'landship' : 'boltRifle', [1, 1, 1, 1, 1, 1]).get(k).s, s, k));
  /* the longer gun and barrel of idea 68, and levels out of range read as the nearest */
  for (const { id } of ALL) assert.ok(kit.muzzle(id, [5, 5, 0, 0, 0, 0])[0] > kit.muzzle(id, zero())[0] + 15, id);
  assert.equal(kit.muzzle('fieldGun'), null);
  assert.equal(kit.model('landship', { sec: [9, 9, 9, 9, 9, 9] }), kit.model('landship', { sec: [5, 5, 5, 5, 5, 5] }));
  assert.equal(kit.model('landship', { sec: [-3, 'x'] }), kit.model('landship', { sec: zero() }));
});

test('the drawings are sound: no missing number, inside the sheet, each class styled in both looks, each shade there', () => {
  const used = new Set(), shades = new Set([...DEFS.matchAll(/id="cak-([a-z0-9]+)"/g)].map(m => m[1]));
  const had = DEFS; DEFS = ''; kit.model('landship'); assert.equal(DEFS, had, 'the shades come back should they be gone'); kit.model('landship'); assert.equal(DEFS, had, 'and stand there once');
  assert.match(DEFS, /^<svg id="cak-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>/); assert.ok(shades.size > 15);
  for (const { id } of ALL) for (let lv = 0; lv <= 5; lv++) {
    const m = kit.model(id, { sec: zero().fill(lv) }), h = m + kit.back(id) + kit.paper(id);
    assert.doesNotMatch(h, /NaN|undefined|null|Infinity|\[object/, id);
    assert.equal((h.match(/<g/g) || []).length, (h.match(/<\/g>/g) || []).length, id);
    assert.ok(m.length < 72000, `${id} at ${lv}: ${m.length} characters`);
    /* a path: its material, then its tone (u lighter, d darker) and n for no line round it */
    assert.equal((m.match(/<path /g) || []).length, [...m.matchAll(/<path class="k-([a-z0-9]+)(?: n)?(?: [ud][1-6])?(?: n)?(?: [ud][1-6])?" d="M[\d.]+[ ,-][^"]*"\/>/g)].map(x => used.add(x[1])).length, id + ': a path of another make');
    for (const x of m.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) assert.ok(+x[1] > 4 && +x[1] < 316 && +x[2] > 22 && +x[2] < 180, `${id} at ${lv}: ${x[0]} is off the sheet`);
  }
  for (const c of used) for (const look of ['pt', 'bp']) assert.match(CSS, new RegExp(`\\.cak-${look}[^{}]*\\.k-${c}[,)\\s{]|\\.cak \\.k-${c}\\{`), `k-${c} has no style in ${look}`);
  assert.ok(used.size >= 30);
  for (const x of (CSS + ALL.map(m => kit.back(m.id) + kit.paper(m.id)).join('')).matchAll(/url\(#cak-([a-z0-9]+)\)/g)) assert.ok(shades.has(x[1]), 'no shade cak-' + x[1]);
  /* light from the upper left: a tank's deck is lighter than its side, its front darker than its deck */
  assert.match(byKey('mediumTank', zero()).get('hull').svg, /class="k-b n u4"/); assert.match(byKey('mediumTank', zero()).get('hull').svg, /class="k-b n u3"/);
});

test('light and dark: the same colours are set for both, and every one a rule reads is', () => {
  const vars = s => [...s.matchAll(/(--k-[a-z0-9]+):/g)].map(m => m[1]).sort();
  const light = vars(/:root\{([^}]*)\}/.exec(CSS)[1]), dark = vars(/:root\[data-theme="dark"\]\{([^}]*)\}/.exec(CSS)[1]), auto = vars(/:root:not\(\[data-theme="light"\]\)\{([^}]*)\}/.exec(CSS)[1]);
  assert.deepEqual(light, dark); assert.deepEqual(dark, auto);
  assert.notEqual(/--k-sky:([^;]*)/.exec(CSS)[1], /data-theme="dark"[^}]*--k-sky:([^;]*)/.exec(CSS)[1]);
  for (const m of (CSS + DEFS + PAGE + ALL.map(x => kit.back(x.id) + kit.model(x.id, { sec: [5, 5, 5, 5, 5, 5] })).join('')).matchAll(/var\((--k-[a-z0-9]+)\)/g)) assert.ok(light.includes(m[1]), m[1]);
});

const groups = h => [...h.matchAll(/<g class="cak-p ([a-z0-9 ]+)" data-k="([a-z]+)" data-p="(\d)"/g)].map(m => ({ c: m[1], k: m[2], p: +m[3] }));
test('phase by phase: what is drawn, what is under way, and what is still dashed', () => {
  for (const { id } of ALL) for (let done = 0; done <= 5; done++) {
    const G = groups(kit.model(id, { sec: zero(), done, held: false, now: done < 5 ? done : -1 }));
    assert.ok(G.length); assert.ok(G.every(g => g.p < 5), id + ': what comes with the model is not shown before it is held');
    for (const g of G) assert.equal(g.c, g.p < done ? 'done' : g.p === done ? 'todo now' : 'todo', `${id} ${g.k} at ${done}`);
  }
  assert.ok(groups(kit.model('boltRifle', {})).some(g => g.k === 'soldier'), 'the soldier stands beside a small arm once it is held');
  assert.ok(!groups(kit.model('boltRifle', { alone: true })).some(g => g.k === 'soldier'), 'and not in its small picture');
});

test('only what changed moves: an upgrade its own section’s parts, a phase its own', () => {
  const moving = h => groups(h).filter(g => / in\b/.test(g.c)).map(g => g.k), was = { sec: zero(), done: 5, held: true };
  assert.deepEqual(moving(kit.model('mediumTank', { sec: zero() })), [], 'nothing moves by itself');
  assert.deepEqual(moving(kit.model('mediumTank', { sec: zero(), was })), [], 'nor when nothing changed');
  const h = kit.model('mediumTank', { sec: [0, 1, 0, 0, 0, 0], was, n: 1 });
  assert.deepEqual(moving(h), ['cannon']);
  assert.equal((h.match(/class="out"/g) || []).length, 1, 'the old gun fades out behind the new one');
  assert.match(h, /class="cak-p done in n1" data-k="cannon" data-p="4" style="--dx:24px;--dy:0px"/, 'it slides in from the front');
  assert.match(kit.model('mediumTank', { sec: [0, 1, 0, 0, 0, 0], was, n: 2 }), /class="cak-p done in" data-k="cannon"/, 'a second change in a row starts its movement anew');
  for (const { id } of ALL) for (let s = 0; s < 6; s++) { const sec = zero(); sec[s] = 1; const now = byKey(id, sec); for (const k of moving(kit.model(id, { sec, was }))) assert.equal(now.get(k).s, s, id); }
  /* a phase sealed: its lines are drawn in, and the dashed ones behind them are not kept */
  const p = kit.model('mediumTank', { sec: zero(), done: 2, held: false, was: { sec: zero(), done: 1, held: false } });
  assert.deepEqual(moving(p), ['far', 'track', 'wheels']); assert.doesNotMatch(p, /class="out"/); assert.match(p, /<path pathLength="1" class="k-r/);
  assert.doesNotMatch(kit.model('mediumTank', { sec: zero(), done: 2, held: false }), /pathLength/);
});

test('reduced motion: every movement of the kits stops, by the player’s setting and by the device’s', () => {
  const bare = CSS.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '');
  const moves = [...bare.matchAll(/([^{}]+)\{([^{}]*animation[^{}]*)\}/g)];
  assert.ok(moves.length >= 8);
  for (const [, sel, rule] of moves) assert.match(sel, /\.cak/, 'all inside .cak: ' + sel + rule);
  assert.match(CSS, /:root\[data-motion="reduce"\] :is\(\.cak,\.cak \*\)\{animation:none!important\}/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{\.cak,\.cak \*\{animation:none!important\}\}/);
  /* without its movement a part is there at once, and the one it replaced is not */
  assert.match(CSS, /\.cak \.out\{opacity:0\}/); assert.match(CSS, /\.cak-flash\{opacity:0;/);
  assert.doesNotMatch(CSS.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, ''), /\.in[^{}]*\{[^}]*(?:opacity:0|transform:)/);
});

/* ── the page ── */
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function page(des = {}, bld = {}, withKit = true) {
  const CDB = { tab: 'tanks', sel: {}, des, bld, key: '', off: [], reads: 0, err: '' }, clock = { t: 1e12 };
  class Clock extends Date { static now() { return clock.t; } }
  const G = { S: { view: 'designbureau' }, CDB, CDB_TABS: ['tanks', 'arms'], esc, roman: n => ['', 'I', 'II', 'III', 'IV', 'V'][n], render() {}, cdbShow() {}, lzMod: n => (n === 'cabureaucore' ? K : n === 'cakit' && withKit ? kit : null) };
  return { ui: lazy(PAGE, 'cabureau', G, { Date: Clock }), CDB, clock };
}
const rec = (m, sec, mark, w = 'tanks') => ({ [m]: { ws: w, br: w, tier: 1, m, sec, mark, mk: {} } });
const fig = h => /<div class="rs-labfig cdb-fig">(<svg[\s\S]*?<\/svg>)/.exec(h)[1];
const cards = h => [...h.matchAll(/<svg class="cak cak-(pt|bp) cdb-th" viewBox="([^"]*)" aria-hidden="true" focusable="false">/g)].map(m => m[1]);

test('the page: painted once held, a blueprint until then, and a small one on every card', () => {
  const P = page(); let h = P.ui.view(), f = fig(h);
  assert.match(f, /^<svg class="cak cak-pt" viewBox="0 0 320 200" role="img" aria-label="Landship, Mk 1: 5 of 5 phases drawn">/);
  assert.match(f, /TANK DESIGN OFFICE.*LANDSHIP.*MK 1 · TIER I/s); assert.ok(f.includes(kit.model('landship', { sec: zero() })));
  assert.deepEqual(cards(h), ['pt', 'bp', 'bp', 'bp', 'bp', 'bp'], 'the Landship painted, the others blueprints');
  P.CDB.sel.tanks = 'cavalryTank'; h = P.ui.view(); f = fig(h);
  assert.match(f, /^<svg class="cak cak-bp"/); assert.match(f, /NOT YET DRAWN · TIER II/); assert.match(f, /id="cdb-grid"/);
  assert.equal((h.match(/id="cdb-grid"/g) || []).length, 1, 'an id once on the page');
  assert.ok(groups(f).every(g => g.c.startsWith('todo')));
  P.CDB.bld = { cavalryTank: { m: 'cavalryTank', ws: 'tanks', tier: 2, ph: [{ at: 1, end: 2, p: {}, done: 3 }, { at: 3, end: 9e12, p: {} }] } }; f = fig(P.ui.view());
  assert.match(f, /1 OF 5 PHASES · TIER II/); assert.deepEqual([...new Set(groups(f).filter(g => g.c.startsWith('done')).map(g => g.p))], [0]); assert.deepEqual([...new Set(groups(f).filter(g => g.c === 'todo now').map(g => g.p))], [1], 'the phase under way');
  P.CDB.tab = 'arms'; f = fig(P.ui.view());
  assert.match(f, /cak-pt.*data-k="soldier"/s);
});

test('the page moves what changed, for a moment: not the first drawing, nor another model', () => {
  const moving = P => groups(fig(P.ui.view())).filter(g => / in\b/.test(g.c)).map(g => g.k);
  const P = page(null);
  assert.deepEqual(moving(P), []);
  P.CDB.des = rec('landship', [0, 2, 0, 0, 0, 0], 3); assert.deepEqual(moving(P), [], 'the records arriving are no upgrade');
  P.CDB.des = rec('landship', [0, 3, 0, 0, 0, 0], 4); assert.deepEqual(moving(P), ['cannon']);
  P.clock.t += 900; assert.deepEqual(moving(P), ['cannon'], 'drawn again meanwhile, it goes on');
  P.clock.t += 900; assert.deepEqual(moving(P), [], 'and then it is done');
  P.CDB.sel.tanks = 'cavalryTank'; assert.deepEqual(moving(P), []); P.CDB.sel.tanks = 'landship'; assert.deepEqual(moving(P), []);
});

test('the finale: a tank rolls in painted, a small arm fires its test shot', () => {
  for (const [w, id, sign] of [['tanks', 'cavalryTank', 'cak-roll'], ['arms', 'subMachineGun', 'cak-flash']]) {
    const P = page({}, {}); P.CDB.tab = w; P.CDB.sel[w] = id;
    const b = { m: id, ws: w, tier: 2, ph: Array.from({ length: 5 }, () => ({ at: 1, end: 2, p: {}, done: 3 })) };
    P.CDB.bld = { [id]: b }; P.ui.view();
    P.CDB.des = rec(id, zero(), 1, w); const f = fig(P.ui.view());
    assert.match(f, /cak-pt/); assert.ok(f.includes(`class="${sign}"`), id + ' ' + sign);
    P.clock.t += 5000; assert.ok(!fig(P.ui.view()).includes(sign), 'once');
  }
});

test('a small picture is kept once on the page, and the card points at it', () => {
  /* a page of its own: the shades' box, and what is put in it */
  const at = {}, box = { insertAdjacentHTML: (_, h) => { at[/id="([^"]+)"/.exec(h)[1]] = { innerHTML: '', cls: '', n: 0, setAttribute(k, v) { this.cls = v; this.n++; } }; } };
  const doc = { getElementById: id => at[id] || null, querySelector: q => (q === '#cak-defs defs' ? box : null), head: { insertAdjacentHTML() {} }, body: { insertAdjacentHTML() {} } }, k2 = lazy(KIT, 'cakit', {}, { document: doc });
  assert.equal(k2.small('landship', { sec: zero(), done: 5, held: true }), '<use href="#cak-s-landship"/>');
  const g = at['cak-s-landship']; assert.equal(g.cls, 'cak cak-pt'); assert.ok(g.innerHTML.includes(k2.back('landship')) && g.innerHTML.includes(k2.model('landship', { sec: zero() })));
  k2.small('landship', { sec: zero(), done: 5, held: true }); assert.equal(g.n, 1, 'the same picture is not made again');
  k2.small('landship', { sec: [1, 0, 0, 0, 0, 0], done: 5, held: true }); assert.equal(g.n, 2, 'an upgrade makes a new one');
  k2.small('cavalryTank', { sec: zero(), done: 2, held: false, now: 2 }); assert.equal(at['cak-s-cavalryTank'].cls, 'cak cak-bp'); assert.ok(!at['cak-s-cavalryTank'].innerHTML.includes('<rect'));
  assert.doesNotMatch((k2.small('boltRifle', { sec: zero(), done: 5, held: true }), at['cak-s-boltRifle'].innerHTML), /data-k="soldier"/);
  assert.equal(kit.small('landship', { sec: zero(), done: 5, held: true }), kit.back('landship') + kit.model('landship', { sec: zero() }), 'without a page, the picture itself');
});

test('without the kits the page still works: an empty sheet with its words', () => {
  const h = page({}, {}, false).ui.view();
  assert.match(fig(h), /^<svg class="cak cak-bp"[^>]*aria-label="Landship, Mk 1: 5 of 5 phases drawn">/); assert.doesNotMatch(h, /cak-p /); assert.deepEqual(cards(h), []);
  assert.match(h, /data-m="cavalryTank"/);
});

test('its own lazy page: one line at the game’s start, and its size', () => {
  assert.equal((PART.match(/cakit/g) || []).length, 2, 'the loan, and the comment that names it');
  assert.match(PART, /LZ_API\.cakit=\(\)=>\(\{\}\);/);
  const n = brotliCompressSync(Buffer.from(KIT)).length;
  assert.ok(n < 30 * 1024, `${n} bytes compressed`);
  for (const s of ['#817', '#818', 'game/lazy/cakit.js', 'test/ca-kits.test.mjs', '#834']) assert.ok(read('docs/ca-kits.md').includes(s), 'docs/ca-kits.md names ' + s);
  assert.ok(read('docs/ca-bureau.md').includes('docs/ca-kits.md')); assert.ok(read('docs/game-source.md').includes('game/lazy/cakit.js'));
});
