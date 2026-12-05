// n.ppx holds two things: the designs that came with one answer to an edict (ids: the passport's inks and shapes, the
// flag's and arms' icons) and the people sent away from a razed, sacked or emptied city (records, read by the population
// hooks). Until 5 Dec 2026 the refugee hook rebuilt n.ppx from its records alone at every load, so a nation that had
// sent people away lost its designs (only those whose answer was still among its last 80 came back), and each new record
// cut the list to its last 60 entries, designs included. Each now keeps the other's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return html.slice(i, j + b.length); };
const fn = name => { const i = html.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = html.indexOf('{', i);
  for (; k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}' && !--d) break; } return html.slice(i, k + 1); };
const line = start => { const i = html.indexOf(start); assert.ok(i >= 0, start); return html.slice(i, html.indexOf('\n', i)); };

/* the designs' hooks as written, then the refugee hook as written (brace-matched from its first line) */
const designs = cut('/* designs that come with one answer to an edict', 'return notes;})(geoAfter);');
const refugees = (() => { const a = 'NORM_HOOKS.push((n,d)=>{\n  const T=v=>Number.isFinite(+v)&&+v>0?+v:0,P=v=>', i = html.indexOf(a); assert.ok(i >= 0, 'refugee hook');
  let d = 0, k = html.indexOf('{', i); for (; k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}' && !--d) break; } return html.slice(i, k + 3); })();

function game(reverse) {
  const ctx = vm.createContext({});
  vm.runInContext(`
    const ISSUE_BY_ID={'pp-uv-ink':{id:'pp-uv-ink',t:'Ink',o:[{e:{ppu:'pi-uv'}},{e:{}}]},'prv-flag-contest':{id:'prv-flag-contest',t:'Flag',o:[{e:{ul:['c-volcano','e-volcano']}}]}};
    const UNLOCKS={'pi-uv':{k:'ppink',n:'Ultraviolet ink',src:'edict',ed:'pp-uv-ink'},'ps-star':{k:'ppshape',n:'Starburst',src:'edict',ed:'pp-starburst'},
      'c-volcano':{k:'charge',n:'Volcano',src:'edict',ed:'prv-flag-contest'},'e-volcano':{k:'emblem',n:'Volcano',src:'edict',ed:'prv-flag-contest'}};
    const NORM_HOOKS=[],UNLOCK_SOURCES=[],PP_INK={};let geoAfter=()=>[];
    ${fn('achTwin')}${fn('achUnlockWords')}
    const PP_ANCHOR_MAX=40;
    ${line('const ppN=')}
    ${line('const ppIdOk=')}
    ${fn('ppxAdd')}
    ${designs}
    ${refugees}
    if(${!!reverse})NORM_HOOKS.reverse();
    /* as normalizeR2 runs them: n is built afresh, so a key a hook reads is not carried over by itself */
    function normalize(d){const n={name:d.name,answered:d.answered||[]};if(d.npc)n.npc=1;for(const h of NORM_HOOKS){h(n,d);}return n;}
    const earned=n=>[...new Set(UNLOCK_SOURCES.flatMap(s=>s.earned(n)||[]))].sort();
    this.G={normalize,ppxAdd,earned};`, ctx);
  const G = ctx.G; /* arrays made in the context are compared as plain ones */
  return { ...G, earned: n => J(G.earned(n)) };
}
const J = v => JSON.parse(JSON.stringify(v));
const rec = (i, k = 'raze') => ({ to: 'nation' + i, p: 1.5, t: 1796000000000 + i, k, c: 100 + i });

test('a save with designs and people sent away keeps both at load, whatever order the hooks run in', () => {
  for (const rev of [false, true]) {
    const G = game(rev);
    const d = { name: 'Both', answered: [], ppx: ['pi-uv', rec(1), 'c-volcano', rec(2, 'expel'), 'bogus', { to: 'bad id!', p: 1, t: 1 }] };
    const n = J(G.normalize(d));
    assert.deepEqual(n.ppx.filter(x => typeof x === 'string').sort(), ['c-volcano', 'pi-uv'], 'the designs stay (rev ' + rev + ')');
    assert.deepEqual(n.ppx.filter(x => typeof x === 'object'), [rec(1), rec(2, 'expel')], 'the records stay, cleaned (rev ' + rev + ')');
    assert.deepEqual(G.earned(n), ['c-volcano', 'pi-uv']);
  }
});

test('the case that lost them: designs whose answer has left the record, beside a raze', () => {
  const G = game();
  const n = J(G.normalize({ name: 'Razed', answered: [{ id: 'other', o: 0, t: 1 }], ppx: ['pi-uv', 'ps-star', rec(1)] }));
  assert.deepEqual(G.earned(n), ['pi-uv', 'ps-star']);
  assert.equal(n.ppx.filter(x => typeof x === 'object').length, 1);
  /* and loaded again, as the next save would hold it */
  assert.deepEqual(J(G.normalize({ name: 'Razed', answered: [], ppx: n.ppx })).ppx, n.ppx);
});

test('only records, only designs, or neither: as before', () => {
  const G = game();
  assert.deepEqual(J(G.normalize({ name: 'R', ppx: [rec(1)] })).ppx, [rec(1)]);
  assert.deepEqual(J(G.normalize({ name: 'D', ppx: ['pi-uv'] })).ppx, ['pi-uv']);
  assert.equal(G.normalize({ name: 'N', ppx: [] }).ppx, undefined);
  assert.equal(G.normalize({ name: 'N' }).ppx, undefined);
  /* an answer still on record brings its designs back, records or not */
  assert.deepEqual(G.earned(J(G.normalize({ name: 'A', answered: [{ id: 'prv-flag-contest', o: 0, t: 1 }], ppx: [rec(1)] }))), ['c-volcano', 'e-volcano']);
});

test('people sent away keep the last 60 records and never push a design out', () => {
  const G = game(), n = { ppx: ['pi-uv', 'ps-star', 'c-volcano'] };
  for (let i = 0; i < 75; i++) G.ppxAdd(n, rec(i));
  const s = n.ppx.filter(x => typeof x === 'string'), o = n.ppx.filter(x => typeof x === 'object');
  assert.deepEqual(J(s), ['pi-uv', 'ps-star', 'c-volcano']);
  assert.equal(o.length, 60);
  assert.deepEqual(J(o[0]), rec(15)); assert.deepEqual(J(o[59]), rec(74));
  const e = {}; G.ppxAdd(e, rec(1)); assert.deepEqual(J(e.ppx), [rec(1)], 'a first record on a nation with none');
});

test('every place that sends people away goes through ppxAdd', () => {
  assert.equal((html.match(/n\.ppx=\(Array\.isArray\(n\.ppx\)\?n\.ppx:\[\]\)\.concat\(/g) || []).length, 0, 'no writer cuts the list itself');
  assert.equal((html.match(/ppxAdd\(n,\{to:/g) || []).length, 3, 'the sack and emptying, the raze, the expulsion');
});
