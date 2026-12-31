// Customise without the long lists (31 December 2026, docs/customise.md): a grid of a section becomes one row, its tiles
// the picker's; a locked piece in the picker is one of the four closest, the Shop's stand apart; every kind has a name in
// the Collection; and every new word has its French and Spanish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), part = fs.readFileSync(new URL('../game/parts/js/2026-12-31-customise-shorter.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = part.indexOf(a); assert.ok(i >= 0, a + ' is in the part'); const j = part.indexOf(b, i); assert.ok(j > i, b + ' follows'); return part.slice(i, j); };

function page() {
  const U = {}; for (let i = 0; i < 12; i++) U['f-' + i] = { k: 'frame', n: 'frame ' + i }; for (let i = 0; i < 3; i++) U['f-s' + i] = { k: 'frame', n: 'pack frame ' + i, shop: 1 };
  const ctx = vm.createContext({ CZ: { kg: new Map(), sec: 'b', pk: '', pkAt: '', pkQ: '', pkF: '', hov: null }, SHOP: { tryOn: null }, UNLOCKS: U, CZ_KIND: { f: 'frame' }, CZ_KW: { frame: 'Flag frame' }, CZ_LOCK: '<svg class="lk"/>', CZ_TICK: '', CZ_GCTX: {},
    esc: String, cap1: s => s[0].toUpperCase() + s.slice(1), cz: () => ({ f: 'f-1' }), shopIs: id => !!(U[id] || {}).shop, unlockHow: id => 'How to earn ' + id, uxUnlockInfo: () => ({ label: 'View' }), czProgMap: () => new Map([['f-9', { f: .5 }], ['f-7', { f: .2 }]]),
    czSecSpan: h => [0, h.length], czLiveBody: () => 'LIVE', document: { getElementById: () => null }, render() {}, drawn: [], VIEWS_EXT: { customise() {} }, extView() {} });
  vm.runInContext(cut('const czTileOf=czTile;', '/* opened from a row').replace('const czTileOf=czTile;', 'const czTileOf=(k,id)=>`[tile ${k} ${id}]`;let czTile=()=>"";') + '\nglobalThis.G={czShort,czPkList,czTile:(...a)=>czTile(...a)};', ctx);
  const tiles = kit => { ctx.CZ.kit = kit; const own = id => id === '' || +id.slice(2) < 3; const h = ['', ...Object.keys(U)].map(id => ctx.G.czTile('f', id, 'f-1', own(id), false, () => { ctx.drawn.push(id); return '<b/>'; }, id ? U[id].n : 'None')).join(''); ctx.CZ.kit = null; return h; };
  return { ctx, tiles };
}

test('a kind’s grid becomes one row with what is on now, and nothing else is drawn', () => {
  const { ctx, tiles } = page(), kit = [], h = `<section><h3 class="sub-h">Frame</h3><p class="hint">Round the flag.</p><div class="cz-grid cz-g-f">${tiles(kit)}</div><p>after</p></section>`;
  const out = ctx.G.czShort(h, {}, kit);
  assert.equal((out.match(/class="cz-kr"/g) || []).length, 1); assert.match(out, /id="cz-kr-f"/); assert.match(out, /frame 1</i); assert.match(out, /3 of 15 held/); assert.match(out, /<p>after<\/p>/);
  assert.ok(!/data-n=/.test(out) && !/Round the flag/.test(out), 'no marks left, and the hint moves to the picker');
  assert.deepEqual([...ctx.drawn], ['f-1'], 'only what is on is drawn');
});
test('marks outside a grid stay the tiles they were', () => {
  const { ctx, tiles } = page(), kit = []; tiles(kit);
  assert.match(ctx.G.czShort('<section><p>One of a kind: <i data-n="2"></i></p></section>', {}, kit), /\[tile f f-1\]/);
});
test('the picker: what is held, the four locked closest first, the Shop’s apart, the rest in the Collection', () => {
  const { ctx, tiles } = page(), kit = []; ctx.G.czShort(`<section><h3 class="sub-h">Frame</h3><div class="cz-grid cz-g-f">${tiles(kit)}</div></section>`, {}, kit);
  const G = ctx.CZ.kg.get('f'), ids = h => [...h.matchAll(/data-id="([^"]*)"/g)].map(m => m[1]), h = ctx.G.czPkList(G, {}, { f: 'f-1' });
  assert.deepEqual(ids(h), ['', 'f-0', 'f-1', 'f-2', 'f-9', 'f-7', 'f-3', 'f-4', 'f-s0', 'f-s1', 'f-s2']);
  assert.match(h, /50%/); assert.match(h, /In the Shop/); assert.match(h, /5 more in the Collection/); assert.equal((h.match(/aria-pressed="true"/g) || []).length, 1);
  ctx.CZ.pkAt = 'f-11'; assert.ok(ids(ctx.G.czPkList(G, {}, { f: 'f-1' })).includes('f-11'), 'a piece a link asked for is always shown');
  ctx.CZ.pkQ = 'pack'; assert.deepEqual(ids(ctx.G.czPkList(G, {}, { f: 'f-1' })), ['f-s0', 'f-s1', 'f-s2']);
  ctx.CZ.pkQ = 'zebra'; assert.match(ctx.G.czPkList(G, {}, { f: 'f-1' }), /Nothing here matches/);
});
test('every kind of cosmetic has a name in the Collection', () => {
  const names = vm.runInNewContext('(' + /const CZ_KNS=(\{[\s\S]*?\});/.exec(part)[1] + ')'), kinds = new Set([...src.matchAll(/'[a-z]+-[\w-]+':\{k:'(\w+)',/g), ...src.matchAll(/UNLOCKS\[[^\]]+\]=\{k:'(\w+)'/g)].map(m => m[1])), words = vm.runInNewContext('(' + /const CZ_KW=(\{[^}]*\})/.exec(src)[1] + ')');
  assert.ok(kinds.size > 20, 'the kinds are found in the source: ' + kinds.size);
  assert.deepEqual([...new Set([...kinds, ...Object.keys(words), 'anthem', 'ppwin'])].filter(k => !names[k]), []);
});
test('the passport is designed in its Studio only, and its lazy file asks for nothing the game does not lend', () => {
  assert.ok(!/data-act="pp-dtab"|a==='pp-set'|data-act="pp-holder"/.test(src), 'the old designer is gone');
  const lazy = fs.readFileSync(new URL('../game/lazy/ppstudio.js', import.meta.url), 'utf8'), want = /const \{([\s\S]*?)\} = G;/.exec(lazy)[1].split(',').map(s => s.trim()).concat([...lazy.matchAll(/\bG\.(\w+)/g)].map(m => m[1]));
  const lent = /LZ_API\.ppstudio=\(\)=>\(\{([\s\S]*?)\}\);/.exec(src)[1]; assert.deepEqual([...new Set(want)].filter(k => !new RegExp('(^|[,\\s])' + k + '[,:\\s}]|(^|[,\\s])' + k + '$').test(lent)), []);
});
test('the new words are translated', () => {
  const dict = (f, m) => { const s = fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8'), a = s.indexOf('const ' + m + '='), e = s.indexOf('/*' + m + '_END*/'); return vm.runInNewContext('(' + s.slice(a + 7 + m.length, e).replace(/;\s*$/, '') + ')'); };
  for (const [f, m] of [['0360-round-11-l.js', 'FR_MORE'], ['0365-spanish.js', 'ES_MORE']]) { const D = dict(f, m), P = new Set(D.p.map(p => p[0]));
    for (const w of ['Everything', 'Yours', 'To unlock', 'In the Shop', 'Search this kind', 'Passport Studio', 'Open the Passport Studio', 'Open the Arms Studio', 'All kinds', 'Entry stamp', 'Everything your nation can wear, held or not, and how to earn it. None of it adds power.']) assert.ok(D.d[w], `${m}: ${w}`);
    for (const p of ['{n} more in the Collection', 'Page {n1} of {n2}', 'How {x} presents itself to {x2}. What you choose here is saved at once.']) assert.ok(P.has(p), `${m}: ${p}`); }
});
