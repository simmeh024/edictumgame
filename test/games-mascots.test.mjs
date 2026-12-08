// The Games mascots, round three (game/edictum.html, "the Games, round two"): seventeen more shapes (five of them
// unhinged) and sixteen more names for the host's mascot. They come after the old ones, and the default mascot (no choice on the bid) draws from them
// only from GM_MASC_V, so every past week keeps the mascot it had.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function line(start) {
  const at = html.indexOf('\n' + start);
  assert.ok(at >= 0, start + ' is found');
  return html.slice(at + 1, html.indexOf('\n', at + 1));
}
const WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const OLD_SHAPES = ['blob', 'star', 'ball', 'drop', 'sun', 'flame', 'cloud', 'box', 'bowl'];
const OLD_NAMES = ['Champ', 'Momentum', 'Pip', 'Dash', 'Bolt', 'Medley', 'Hopper', 'Laurel', 'Goldie', 'Sprint', 'Ziggy', 'Pebble', 'Rally', 'Tempo', 'Nimbus', 'Biscuit'];
const NEW_SHAPES = ['bear', 'cat', 'rabbit', 'owl', 'medal', 'trophy', 'planet', 'heart', 'acorn', 'mushroom', 'teapot', 'cactus', 'stamp', 'pigeon', 'duck', 'cabinet', 'pothole'];
const COMMON = `
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const REG={the:'the Meridian Reach'},REGION='Meridian Reach';
  const gamesBids=()=>[];
  ${fn('hash')}
  ${line('const GM_MASC=')}
  ${line('const gmMsOk=')}
  ${line('const GM_NAMES=')}
  ${line('const GM_MASC_V=')}
  ${line('const gmMsPool=')}
  ${line('const gmMnPool=')}
  ${fn('gmDish')}
  ${fn('gmMascOf')}
  ${fn('gmStar')}
  ${fn('gmMascotSVG')}
  const gmCols=()=>['#3366AA','#F2C94C'];
  ${fn('gmPickHTML')}
  this.X={GM_MASC,GM_NAMES,GM_MASC_V,gmMsOk,gmMascOf,gmMascotSVG,gmPickHTML,hash};
`;
const X = (() => { const c = vm.createContext({}); vm.runInContext(COMMON, c); return c.X; })();

test('the new shapes and names come after the old ones, and the new default starts with the Games of Mon 14 Dec 2026', () => {
  const ks = Object.keys(X.GM_MASC);
  assert.deepEqual(ks.slice(0, 9), OLD_SHAPES, 'the first nine shapes stay where they were');
  assert.deepEqual([...X.GM_NAMES].slice(0, 16), OLD_NAMES, 'the first sixteen names stay where they were');
  assert.deepEqual(ks.slice(9), NEW_SHAPES);
  assert.equal(X.GM_NAMES.length, 32);
  assert.equal(new Set(X.GM_NAMES).size, X.GM_NAMES.length, 'no name twice');
  assert.equal(new Set(ks.map(k => X.GM_MASC[k].n)).size, ks.length, 'no shape name twice');
  for (const v of X.GM_NAMES) assert.match(v, /^[A-Z][a-z]+$/, 'a name is one plain word (it goes into the page as it is)');
  for (const v of ['Bob', 'Eve']) assert.ok(!X.GM_NAMES.includes(v), v + ' stays unknown (the round-two test uses it)');
  assert.ok(!X.GM_MASC.robot, 'robot stays unknown (the round-two test uses it)');
  assert.equal(EPOCH + X.GM_MASC_V * WEEK, Date.UTC(2026, 11, 14));
});

test('a past week\'s default mascot is the one it always was', () => {
  const hosts = ['', 'npc-3', 'npc-17', 'u8Kq2', 'zz9', 'h1'];
  let n = 0;
  for (let e = 0; e < X.GM_MASC_V; e++) for (const id of hosts) {
    const h = X.hash(id + ':masc:' + e), k = OLD_SHAPES[h % 9], nm = OLD_NAMES[Math.floor(h / 9) % 16];
    const M = X.gmMascOf(e, { id, player: false, n: {} });
    assert.deepEqual([M.k, M.nm], [k, nm], `week ${e}, host ${id}`); n++;
  }
  assert.ok(n > 250);
});

test('from GM_MASC_V the default draws every shape and name, and a host may choose any of them', () => {
  const ks = {}, ns = {};
  for (let e = X.GM_MASC_V; e < X.GM_MASC_V + 300; e++) for (const id of ['npc-1', 'npc-2', 'npc-3', 'u1', 'u2']) {
    const M = X.gmMascOf(e, { id, player: false, n: {} }); ks[M.k] = (ks[M.k] || 0) + 1; ns[M.nm] = (ns[M.nm] || 0) + 1;
  }
  assert.equal(Object.keys(ks).length, 26, 'every shape turns up');
  assert.equal(Object.keys(ns).length, 32, 'every name turns up');
  for (const k of NEW_SHAPES) assert.ok(ks[k] > 15, `${k} turns up often enough (${ks[k]} of 1500)`);
  const M = X.gmMascOf(48, { id: 'h1', player: true, n: {} }, { ms: 'owl', mn: 'Waffle' });
  assert.deepEqual([M.k, M.nm, M.label], ['owl', 'Waffle', 'Waffle the Owl'], 'a choice counts in any week, this one too');
  for (const k of NEW_SHAPES) assert.ok(X.gmMsOk(k), k + ' is kept on the save');
  for (const k of ['robot', 'constructor', '__proto__', 'toString', '']) assert.ok(!X.gmMsOk(k), JSON.stringify(k) + ' is not');
});

test('every shape is drawn: a whole picture, its own, with the face on it', () => {
  const seen = new Set();
  for (const k of Object.keys(X.GM_MASC)) {
    const svg = X.gmMascotSVG(k, '#3366AA', '#F2C94C', 'Pip the ' + X.GM_MASC[k].n);
    assert.ok(!/undefined|NaN/.test(svg), k + ' has no holes');
    const stack = [];
    for (const t of svg.match(/<\/?[a-z]+[^>]*>/g)) {
      if (t.startsWith('</')) assert.equal(stack.pop(), t.slice(2, -1), k + ' closes what it opens');
      else if (!t.endsWith('/>')) stack.push(t.match(/^<([a-z]+)/)[1]);
    }
    assert.equal(stack.length, 0, k + ' closes every tag');
    assert.equal((svg.match(/fill="#FF7A7A"/g) || []).length, 2, k + ' wears the face');
    const smile = /<path d="M40 [\d.]+Q50 /.test(svg);
    assert.equal(smile, !['pigeon', 'duck', 'pothole'].includes(k), k + (smile ? ' smiles' : ' has a mouth of its own'));
    assert.ok(svg.includes('#3366AA'), k + ' is drawn in the host\'s colour');
    const body = svg.slice(0, svg.indexOf('<ellipse cx="37"'));
    assert.ok(!seen.has(body), k + ' is a drawing of its own'); seen.add(body);
  }
  assert.equal(seen.size, 26);
});

test('the picker lists every shape and every name, in alphabetical order', () => {
  const h = X.gmPickHTML(49, { ms: 'cactus', mn: 'Hurrah' }, { id: 'h1', player: true, n: {} });
  const sel = id => { const i = h.indexOf(`id="${id}"`), j = h.indexOf('</select>', i); return [...h.slice(i, j).matchAll(/<option value="([^"]+)"( selected)?>([^<]+)</g)]; };
  const ms = sel('gm-ms-49'), mn = sel('gm-mn-49');
  assert.equal(ms.length, 26); assert.equal(mn.length, 32);
  const shown = ms.map(o => o[3]);
  assert.deepEqual(shown, [...shown].sort((a, b) => a.localeCompare(b)), 'shapes in alphabetical order');
  assert.deepEqual(mn.map(o => o[1]), [...X.GM_NAMES].sort(), 'names in alphabetical order');
  assert.deepEqual(ms.filter(o => o[2]).map(o => o[1]), ['cactus'], 'the chosen shape is selected');
  assert.deepEqual(mn.filter(o => o[2]).map(o => o[1]), ['Hurrah'], 'the chosen name is selected');
  assert.ok(h.includes('Hurrah the Cactus'));
});

test('the new shapes have French names', () => {
  for (const k of NEW_SHAPES) {
    const n = X.GM_MASC[k].n;
    if (n === 'Cactus') continue; // the same word in French
    assert.match(html, new RegExp('\\n"' + n + '":"[^"]+",\\n'), n + ' is in French');
  }
});
