// Portraits: ten more of everything (19 December 2026, game/parts/js/2026-12-19-portrait-ten.js, game/lazy/ptmore.js):
// the names, open to all, the lazy drawings' wiring, and the Office's leader wearing every piece in every ink
// (src/office/leader-*.json, scripts/office-leader-pieces.mjs). The browser suite (test/portraits.mjs) draws them.
// Run with: node --test test/portrait-ten.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const own = readFileSync(new URL('../game/parts/js/2026-12-19-portrait-ten.js', import.meta.url), 'utf8');
const lazy = readFileSync(new URL('../game/lazy/ptmore.js', import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
const lit = (src, name) => plain(vm.runInNewContext('(' + src.match(new RegExp(`const ${name}=(.+?);\\n`))[1] + ')'));
const PT10 = lit(own, 'PT10'), N = plain(vm.runInNewContext('(' + own.slice(own.indexOf('const PT10_N=') + 'const PT10_N='.length, own.indexOf('};', own.indexOf('const PT10_N=')) + 1) + ')'));
const office = p => JSON.parse(readFileSync(new URL('../src/office/' + p, import.meta.url), 'utf8'));

test('ten new names in each row, after every piece added before them, none a twin of an older one', () => {
  const i = source.indexOf('const PT_ROWS=['), rows = plain(vm.runInNewContext(source.slice(i + 'const PT_ROWS='.length, source.indexOf(';', i))));
  const by = Object.fromEntries(rows.map(r => [r[0], r[2]]));
  /* where each row starts: its first length and every piece pushed since (the paper crown, the ushanka, the Spartan
     Pack's two, the forget-me-not crown; the knitted scarf and the pinned cloak) */
  assert.deepEqual(PT10, { h: by.h.length, e: by.e.length, w: by.w.length + 5, d: by.d.length, x: by.x.length + 2, s: by.s.length, r: 11 });
  for (const k of ['h', 'e', 'w', 'd', 'x', 's']) {
    assert.equal(N[k].length, 10, k); assert.equal(new Set(N[k]).size, 10, k + ': all different');
    for (const nm of N[k]) assert.ok(!by[k].includes(nm), `${k}: ${nm} is new`);
  }
  assert.match(own, /const grow=\(k,at\)=>\{const R=PT_ROW_BY\[k\];if\(R&&Array\.isArray\(R\[2\]\)&&R\[2\]\.length===at\)/, 'a row grows only at the length it was');
  const SK = lit(own, 'PT10_SKIN'); assert.equal(SK.length, 10);
  for (const t of SK) assert.ok(t.length === 2 && t.every(c => /^#[0-9a-f]{6}$/.test(c)), 'a skin and its line colour: ' + t);
  assert.equal(lit(own, 'PT10_RINGS').length, 10); assert.equal(lit(own, 'PT10_HAT_S').length, 10);
});

test('all open to all: none sold in the Shop, none earned but the nicknames', () => {
  const shop = source.match(/const PT_SHOP=(\{[^}]+\});/)[1], a = source.indexOf('const PT_LOCK={'), lock = source.slice(a, source.indexOf('};', a));
  for (const [k, n] of [['h', 10], ['e', 10], ['w', 10], ['d', 10], ['x', 10], ['s', 10], ['r', 10]]) for (let v = PT10[k]; v < PT10[k] + n; v++) {
    const re = new RegExp(`\\b${k}${v}\\b`); assert.ok(!re.test(shop), `${k}${v} is not sold`); assert.ok(!re.test(lock), `${k}${v} is not locked`);
  }
  for (const i of lit(own, 'PT10_INKS').map(x => x[0])) { assert.ok(!new RegExp(`\\bi${i}\\b`).test(shop), i + ' is free'); assert.match(readFileSync(new URL('../game/parts/css/2026-12-19-portrait-ten.css', import.meta.url), 'utf8'), new RegExp(`--pti-${i}:#[0-9a-f]{6}`), i + ' has its colour'); }
});

test('the drawings are a lazy page, lent what they draw with, and asked for when a portrait wears a new piece', () => {
  assert.match(lazy, /^\(window\.EdictumLazy \|\| \(window\.EdictumLazy = \{\}\)\)\.ptmore = function \(G\) \{/m);
  const lent = own.match(/LZ_API\.ptmore=\(\)=>\(\{([^}]+)\}\)/)[1].split(',').sort(), used = lazy.match(/const \{ ([^}]+) \} = G;/)[1].split(', ').sort();
  assert.deepEqual(used, lent, 'the page takes what the game lends it');
  for (const k of ['h', 'e', 'w', 'd', 'x']) assert.ok(new RegExp(`X\\.${k === 'h' ? 'hair' : k === 'e' ? 'E' : k === 'w' ? 'H' : k.toUpperCase()} >= PT10\\.${k}`).test(lazy), k + ' is drawn from where its row starts');
  /* ptBust's hook at each layer, with what it knows of the bust */
  const bust = source.slice(source.indexOf('function ptBust('), source.indexOf('const o={lay:lay.join', source.indexOf('function ptBust(')));
  for (const st of ['h', 'e', 'd', 'x', 'w']) assert.ok(bust.includes(`if(px)ptHook('${st}',px);`), 'the hook at ' + st);
  assert.match(own, /ptBust=\(f=>function\(seed,look\)\{if\(!pt10On&&pt10Uses\(look\)\)pt10Mod\(\);/);
  assert.match(own, /PT_BUSTS\.clear\(\)/, 'every bust drawn again when the drawings arrive');
});

test('the Office: every new piece in the leader from above, the new inks with clothes of their own', () => {
  execFileSync(process.execPath, [new URL('../scripts/office-leader-pieces.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), '--check'], { stdio: 'pipe' });
  const a = source.indexOf('const OFC_INKS='), INKS = plain(vm.runInNewContext('(' + source.slice(a + 'const OFC_INKS='.length, source.indexOf(';', a)) + ')'));
  const NEW = lit(own, 'PT10_INKS').map(x => x[0]);
  assert.deepEqual(Object.keys(INKS).slice(10), NEW, 'the ten new inks after the older ten');
  const css = readFileSync(new URL('../game/parts/css/2026-12-19-portrait-ten.css', import.meta.url), 'utf8');
  for (const i of NEW) assert.equal(INKS[i], css.match(new RegExp(`:root\\{[^}]*--pti-${i}:(#[0-9a-f]{6})`))[1], i + ': the clothes are the ink');
  const core = office('leader-core.json');
  const look = source.slice(source.indexOf('function ofcLook(n){'), source.indexOf('\n}', source.indexOf('function ofcLook(n){')));
  const lim = Object.fromEntries([...look.matchAll(/(\w):num\(L\.\w,[^,]+,(\d+)\)/g)].map(m => [m[1], +m[2]]));
  assert.deepEqual(lim, { s: core.s.length, h: core.h.dark.length, e: core.e.dark.length, w: core.w.length, d: office('leader-gold.json').d.length, x: core.x.length }, 'ofcLook takes every piece there is a picture of');
  /* and round two of 31 December 2026: five hairstyles, twenty-two hats, nineteen kinds of dress, eighteen details */
  assert.deepEqual(lim, { s: PT10.s + 10, h: PT10.h + 10 + 5, e: PT10.e + 10, w: PT10.w + 10 + 9 /* the Stained Glass Pack's halo, the Club's three for Porphyry in Par Pari, the State Banquet Pack's chef's hat, the Retro Pack's headphones, the Medieval Pack's coif and oak-leaf crown, the Floating World Pack's sedge hat */ + 22 + 2 /* the Once Upon a Nation Pack's bonnet and hood */, d: PT10.d + 10 + 19, x: PT10.x + 10 + 6 /* the Stained Glass Pack's spectacles, the State Banquet Pack's napkin, the Floating World Pack's fox mask, the Saga Pack's wolf-fur cloak, the Retro Pack's sunglasses, the Nation Identity Card Pack's lanyard */ + 1 /* the Signature Set's pen in the pocket */ + 18 + 1 /* the Once Upon a Nation Pack's nose */ });
  assert.ok(+(source.match(/OFC_V='(\d+)'/) || [])[1] >= 4, 'a new version, so open games fetch the new pictures');
  const ids = s => new Set([...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
  const pics = [...core.s, ...core.w, ...core.x, ...Object.values(core.h).flat(), ...Object.values(core.e).flat()];
  for (const p of pics) assert.ok(!/NaN|undefined|Infinity/.test(p), 'a picture without holes');
  const coreIds = new Set(pics.flatMap(p => [...ids(p)]));
  for (const i of Object.keys(INKS)) {
    const f = 'leader-' + i + '.json'; assert.ok(existsSync(new URL('../src/office/' + f, import.meta.url)), f);
    const d = office(f).d; assert.equal(d.length, PT10.d + 10 + 19, f);
    for (const p of d) { assert.ok(!/NaN|undefined|Infinity/.test(p), f); for (const k of ids(p)) assert.ok(!coreIds.has(k), `${f}: ${k} is its own`); }
  }
  for (const k of ['w', 'x']) for (let v = 26; v < core[k].length; v++) if (k === 'w' || v >= 19) assert.ok(core[k][v].length > 40, `${k}${v} has a picture`);
});

test('the help page counts the kinds open without a Shop pack, and the older words it replaces are still there', () => {
  assert.match(source, /twenty-four kinds of hair and its colour/); assert.match(source, /nineteen kinds of dress, headwear/);
  const W = vm.runInNewContext('(' + own.match(/const pt10Words=(.+?);\n/)[1] + ')');
  assert.equal(W(36), 'thirty-six'); assert.equal(W(40), 'forty'); assert.equal(W(21), 'twenty-one');
  assert.match(own, /const pt10Open=k=>PT_ROW_BY\[k\]\[2\]\.length-Object\.keys\(PT_SHOP\)/, 'the open kinds: the row less what the Shop sells');
});
