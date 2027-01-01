// The picture of every edict (docs/edict-pictures.md): the table and the file the page reads agree, every drawing it names
// is there in both themes, no two edicts on a desk share one, and an edict the table does not know has one of its topic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DIRS, OUT, current, drawn, table, wanted } from '../tools/edict-pics.mjs';

const root = new URL('../', import.meta.url), rows = table();
const W = {}; new Function('window', readFileSync(new URL(OUT, root), 'utf8'))(W);
const P = W.EdictumLazy.edpics({});

test('the file the page reads is made from the table as it is (node tools/edict-pics.mjs)', () => {
  assert.ok(readFileSync(new URL(OUT, root), 'utf8').replaceAll('\r', '') === current(), 'run: node tools/edict-pics.mjs');
});

test('every line of the table: an edict once, three different drawings, and each of them there, dark and light', () => {
  const has = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, drawn(d)])), ids = new Set();
  for (const r of rows) {
    assert.ok(!ids.has(r.id), r.id + ' twice'); ids.add(r.id);
    assert.equal(new Set(r.p).size, 3, r.id + ': three different drawings');
    for (const p of r.p) assert.ok(has[p[0]] && has[p[0]].has(p.slice(2)), `${r.id}: ${p} is not in src/${DIRS[p[0]]}, dark and light`);
  }
  assert.ok(ids.size > 3900);
});

test('a drawing still to be made is on the list, once, and an edict waits for it', () => {
  const W = wanted(), keys = W.map(x => x.key), want = new Set(rows.map(r => r.want).filter(Boolean));
  assert.equal(new Set(keys).size, keys.length);
  for (const k of want) assert.ok(keys.includes(k), k + ' is wanted, not listed in drawings.txt');
  for (const x of W) { assert.match(x.key, /^[a-z0-9-]+$/); assert.ok(x.title && x.n > 0 && (x.what || x.n === 1), x.key); }
});

test('a drawing made for the edicts is on the list and is the first choice of every edict that waited for it', () => {
  const own = drawn(DIRS.e), keys = new Set(wanted().map(x => x.key));
  assert.ok(own.size >= 62);
  for (const k of own) assert.ok(keys.has(k), k + ' is in src/edart, not in drawings.txt');
  for (const r of rows) if (own.has(r.want)) assert.equal(P.own(r.id)[0], 'e/' + r.want, r.id);
});

test('never the same picture twice on a desk, whatever is on it', () => {
  let seed = 11; const rnd = k => (seed = seed * 48271 % 2147483647) % k;
  for (let d = 0; d < 400; d++) {
    const from = rnd(rows.length), near = d % 2, desk = [...new Set(Array.from({ length: 10 }, (_, i) => near ? (from + i) % rows.length : rnd(rows.length)))].map(i => [rows[i].id, rows[i].c]);
    const m = P.desk(desk, {}, []);
    assert.equal(Object.keys(m).length, desk.length);
    assert.equal(new Set(Object.values(m)).size, desk.length, desk.map(x => x[0] + ' ' + m[x[0]]).join(', '));
  }
});

test('an edict keeps its picture while it waits, and one just seen does not come back', () => {
  const [a, b] = rows, m = P.desk([[a.id, a.c]], {}, []), m2 = P.desk([[b.id, b.c], [a.id, a.c]], m, []);
  assert.equal(m2[a.id], m[a.id]);
  const s = P.desk([[a.id, a.c]], {}, [m[a.id]]);
  assert.notEqual(s[a.id], m[a.id]);
});

test('an edict the table does not know has a drawing of its topic, always the same one', () => {
  for (const c of new Set(rows.map(r => r.c))) {
    const m = P.desk([['brand-new-edict', c]], {}, []), n = m['brand-new-edict'];
    assert.match(n, /^[bre]\/[a-z0-9-]+$/, c); assert.equal(P.desk([['brand-new-edict', c]], {}, [])['brand-new-edict'], n);
  }
});

test('the pictures can be put away, by anyone, and one function decides it everywhere', () => {
  const read = f => readFileSync(new URL('game/parts/js/' + f, root), 'utf8'), part = read('2026-12-31-edict-page.js');
  assert.equal(part.split('bldArtOff()').length - 1, 1, 'only edPicOff asks whether the browser saves data');
  assert.match(part, /function edPicOff\(\)\{return !edPicShown\(\)\|\|bldArtOff\(\);\}/);
  for (const s of ['const M=!edPicOff()&&v&&S.nation', "if(!nm||edPicOff())return '';", "const M=!edPicOff()&&lzMod('edpics')"]) assert.ok(part.includes(s), s);
  const card = /<input type="checkbox" id="set-edpic"[^>]*>/.exec(read('2026-12-20-club-comfort.js'))[0];
  assert.ok(!/disabled|mem/.test(card), 'not for the Club alone');
  assert.ok(read('0930-cities-page-redrawn.js').includes("x('#set-edpic',true)"), 'Reset this tab brings them back');
});

test('the build serves the edicts’ own drawings, and the page names all three folders', () => {
  assert.match(readFileSync(new URL('build.py', root), 'utf8'), /os\.path\.join\(out, 'edart', f\)/);
  const part = readFileSync(new URL('game/parts/js/2026-12-31-edict-page.js', root), 'utf8');
  for (const d of Object.values(DIRS)) assert.ok(part.includes(`'${d}'`), d);
  assert.ok(existsSync(new URL('tools/edict-pics/add-art.py', root)));
});
