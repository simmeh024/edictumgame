// Six money stories of five edicts each (14 Dec 2026): a stone in the harbour, the Thistle that loses value, the tally
// stick of 1611, the goat bank, phone credit as money and the last tiddler. Each answer to a story's fifth edict gives its
// own design for the Note Studio, eighteen in all: six vignettes, six engravings, three metals and three coin shapes.
// Run with: node --test test/money-stories.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const fn = name => { const i = source.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = source.indexOf('{', i);
  for (; k < source.length; k++) { if (source[k] === '{') d++; else if (source[k] === '}' && !--d) break; } return source.slice(i, k + 1); };
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return source.slice(i, j + b.length); };
const line = re => { const m = re.exec(source); assert.ok(m, String(re)); return m[0]; };
const START = '/* ───────── six money stories', MNY = (() => { const a = source.indexOf(START); assert.ok(a >= 0, 'the section is in the game');
  /* up to the next section, or the game's start at the end of the script */
  const b = [source.indexOf('\n/* ───────── ', a + START.length), source.indexOf('\nif(hot&&typeof hot.ready', a)].filter(x => x > a);
  assert.ok(b.length, 'the section ends'); return source.slice(a, Math.min(...b)); })();
const STAT_KEYS = JSON.parse(source.match(/const STAT_KEYS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const BUDGET_KEYS = [...source.slice(source.indexOf('const BUDGET = ['), source.indexOf('];', source.indexOf('const BUDGET = ['))).matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const MINISTERS = /\{(FIN|INT|FOR|DEF|CUL|WRK|HEA)\}/, OLDER = 3000;
const STORIES = ['stone', 'thistle', 'tally', 'goat', 'phone', 'tiddler'];

/* the eighteen: story, answer, unlock, kind, Studio field, key */
const DESIGNS = [
  ['stone', 0, 'cv-wheel', 'cupor', 'por', 'wheel'], ['stone', 1, 'cn-ripple', 'cunote', 'pat', 'ripple'], ['stone', 2, 'cm-stone', 'cumetal', 'met', 'stone'],
  ['thistle', 0, 'cn-stamps', 'cunote', 'pat', 'stamps'], ['thistle', 1, 'cv-thistle', 'cupor', 'por', 'thistle'], ['thistle', 2, 'cm-niobium', 'cumetal', 'met', 'niobium'],
  ['tally', 0, 'cv-tally', 'cupor', 'por', 'tally'], ['tally', 1, 'cn-notches', 'cunote', 'pat', 'notches'], ['tally', 2, 'cs-baker', 'cushape', 'shape', 'baker'],
  ['goat', 0, 'cv-goat', 'cupor', 'por', 'goat'], ['goat', 1, 'cn-hooves', 'cunote', 'pat', 'hooves'], ['goat', 2, 'cs-bell', 'cushape', 'shape', 'bell'],
  ['phone', 0, 'cn-qr', 'cunote', 'pat', 'qr'], ['phone', 1, 'cv-mast', 'cupor', 'por', 'mast'], ['phone', 2, 'cs-sim', 'cushape', 'shape', 'sim'],
  ['tiddler', 0, 'cm-zinc', 'cumetal', 'met', 'zinc'], ['tiddler', 1, 'cv-jar', 'cupor', 'por', 'jar'], ['tiddler', 2, 'cn-change', 'cunote', 'pat', 'change'],
];

/* the section on its own, over stand-ins for what it adds to, with the game's own note for an edict's design */
function game() {
  const ctx = vm.createContext({});
  vm.runInContext(`
    const ISSUES=new Array(${OLDER}).fill(null).map((x,i)=>({id:'old'+i})),ISSUE_BY_ID={},ISSUES_RANDOM=[];
    const UNLOCKS={'cv-cat':{k:'cupor',n:'Cat',src:'edict',ed:'counterfeit'}};
    const CU_POR={leader:'The leader',cat:'A cat'},CU_PATS={guilloche:'Guilloche rosette'},CU_METALS={gold:['Gold','#E8C25A','#8A6414']},CU_SHAPES={round:'Round'};
    const CU_LOCK={pat:{},met:{},shape:{},strip:{},por:{cat:'cv-cat'}};
    const NORM_HOOKS=[],UNLOCK_SOURCES=[],COMMIT_HOOKS=[],PP_INK={};let geoAfter=()=>[];
    function cuScene(k){return k==='cat'?{d:'M0 0Z',w:''}:null;}
    function cuPattern(pat,id){return 'old:'+pat;}
    function cuShapePath(sh){return 'old:'+sh;}
    const cuClean=c=>JSON.parse(JSON.stringify(c)),czU=id=>UNLOCKS[id];
    ${fn('hash')}${fn('rng')}
    ${fn('achTwin')}${fn('achUnlockWords')}
    ${line(/achUnlockWords=\(f=>u=>\{const U=UNLOCKS\[u\];if\(!U\)return '';const w=\{cunote:[^\n]*/)}
    ${line(/achUnlockWords=\(f=>u=>\{const U=UNLOCKS\[u\];if\(!U\)return '';return U\.k==='motto'[^\n]*/)}
    ${cut('/* designs that come with one answer to an edict', 'return notes;})(geoAfter);')}
    function unlocksOf(n){const o=new Set();for(const s of UNLOCK_SOURCES)for(const id of s.earned(n)||[])o.add(id);return o;}
    function normalize(d){const n=JSON.parse(JSON.stringify(d));for(const h of NORM_HOOKS)h(n,d);return n;}
    ${MNY}
    this.G={ISSUES,ISSUE_BY_ID,ISSUES_RANDOM,MNY_ISSUES,UNLOCKS,UNLOCK_SOURCES,UL_NOTE,CU_POR,CU_PATS,CU_METALS,CU_SHAPES,CU_LOCK,COMMIT_HOOKS,
      geoAfter,unlocksOf,normalize,cuScene:k=>cuScene(k),cuPattern:(...a)=>cuPattern(...a),cuShapePath:(...a)=>cuShapePath(...a)};`, ctx);
  return ctx.G;
}
const J = x => JSON.parse(JSON.stringify(x));
const story = id => id.match(/^mny-([a-z]+)-([1-5])$/);

test('thirty edicts in six stories of five, numbered after every older edict, and kept out of the computer nations’ laws', () => {
  const G = game(), X = G.MNY_ISSUES;
  assert.equal(X.length, 30);
  assert.deepEqual(J(X.map(x => x.no)), Array.from({ length: 30 }, (x, i) => OLDER + 1 + i));
  const got = {};
  for (const is of X) { const m = story(is.id); assert.ok(m, is.id); (got[m[1]] = got[m[1]] || []).push(+m[2]); assert.equal(is.c, 'econ', is.id);
    assert.equal(G.ISSUE_BY_ID[is.id], is); assert.equal(is.nr, true, is.id + ' not in the computer nations’ pool'); assert.equal(is.nbx, false); }
  assert.deepEqual(J(Object.keys(got)), STORIES);
  for (const [k, steps] of Object.entries(got)) assert.deepEqual(steps, [1, 2, 3, 4, 5], k + ' in order');
  assert.ok(/'MNY_ISSUES'/.test(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8')), 'the content split carries them');
  assert.ok(source.indexOf(START) > source.indexOf('const UL_NOTE='), 'after the note for an edict’s design');
  const pushes = [...source.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-14), source.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'pushed after every other edict, so no edict number moves');
  assert.equal(pushes.at(-13), source.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes.at(-12), source.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes.at(-11), source.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes.at(-10), source.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes.at(-9), source.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes.at(-8), source.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes.at(-7), source.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes.at(-6), source.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), source.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), source.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), source.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), source.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), source.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
});

test('only the first of each story is drawn at random; every answer of steps one to four leads on, the fifth ends it', () => {
  const G = game();
  for (const is of G.MNY_ISSUES) {
    const step = +story(is.id)[2], next = is.id.replace(/\d$/, String(step + 1));
    if (step === 1) assert.ok(G.ISSUES_RANDOM.includes(is) && !is.fo && is.w === 2.5 && !is.req, is.id + ' is a starter');
    else assert.ok(!G.ISSUES_RANDOM.includes(is) && is.fo === 1 && is.w == null && !is.req, is.id + ' comes only as a follow-up');
    assert.equal(is.o.length, 3, is.id);
    for (const o of is.o) {
      if (step < 5) { assert.equal(o.nx, next, is.id + ' leads on'); assert.ok(o.nxh >= 3 && o.nxh <= 10, is.id + ' within the day'); }
      else assert.equal(o.nx, undefined, is.id + ' ends the story');
    }
  }
  assert.equal(G.ISSUES_RANDOM.length, 6);
});

test('effects use the game’s own keys, in the house sizes', () => {
  const G = game();
  for (const is of G.MNY_ISSUES) for (const o of is.o) for (const [k, v] of Object.entries(o.e)) {
    if (k === 'ul') continue;
    if (k === 'b') for (const [bk, bv] of Object.entries(v)) assert.ok(BUDGET_KEYS.includes(bk) && bv !== 0 && Math.abs(bv) <= 2, is.id + ' budget ' + bk);
    else assert.ok(STAT_KEYS.includes(k) && Number.isInteger(v) && v !== 0 && Math.abs(v) <= 4, is.id + ' ' + k);
  }
});

test('wording: unique ids and titles, known placeholders, typographic quotes, a speaker for every answer, ministers in about one in six', () => {
  const G = game(), PH = new Set(['N', 'D', 'C', 'Cs', 'CAP', 'A', 'FIN', 'INT', 'FOR', 'DEF', 'CUL', 'WRK', 'HEA']);
  for (const is of G.MNY_ISSUES) {
    assert.equal(source.split(`{id:'${is.id}',`).length, 2, is.id);
    assert.equal(source.split(`t:'${is.t}'`).length, 2, is.t);
    for (const t of [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])]) {
      for (const m of t.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(PH.has(m[1]), is.id + ' {' + m[1] + '}');
      assert.ok(!/["']/.test(t), is.id + ' typographic quotes');
    }
    for (const o of is.o) assert.ok(/^“/.test(o.t) && / (says|suggests) /.test(o.t), is.id + ' a speaker for every answer');
  }
  const opts = G.MNY_ISSUES.flatMap(is => is.o), share = opts.filter(o => MINISTERS.test(o.t)).length / opts.length;
  assert.ok(share > 0.1 && share < 0.2, 'ministers speak in ' + Math.round(share * 100) + '% of answers');
});

test('each answer to a fifth edict gives its own design, eighteen in all, and nothing else in the stories gives one', () => {
  const G = game();
  for (const is of G.MNY_ISSUES) if (!is.id.endsWith('-5')) for (const o of is.o) assert.equal(o.e.ul, undefined, is.id);
  const seen = new Set();
  for (const [s, o, u, kind, field, key] of DESIGNS) {
    const is = G.ISSUE_BY_ID[`mny-${s}-5`], opt = is.o[o];
    assert.deepEqual(J(opt.e.ul), [u], is.id + ' answer ' + (o + 1));
    assert.ok(!seen.has(u), u + ' once'); seen.add(u);
    assert.deepEqual(J(G.UNLOCKS[u]), { k: kind, n: G.UNLOCKS[u].n, src: 'edict', ed: is.id }, u);
    assert.equal(G.CU_LOCK[field][key], u, u + ' is locked in the Studio until earned');
    const list = { por: G.CU_POR, pat: G.CU_PATS, met: G.CU_METALS, shape: G.CU_SHAPES }[field];
    assert.ok(list[key], key + ' is offered in the Studio');
    if (field === 'met') { assert.equal(list[key].length, 3); for (const c of list[key].slice(1)) assert.match(c, /^#[0-9A-F]{6}$/); }
    else assert.equal(typeof list[key], 'string');
  }
  assert.equal(seen.size, 18);
  for (const s of STORIES) assert.equal(new Set(G.ISSUE_BY_ID[`mny-${s}-5`].o.map(o => G.UNLOCKS[o.e.ul[0]].k)).size, 3, s + ': three kinds of design');
  assert.equal(G.CU_LOCK.por.cat, 'cv-cat', 'the forgers’ cat is untouched');
  assert.equal(G.CU_POR.leader, 'The leader');
});

test('the answer gives its design once, with word from the Central Bank, and a nation that gave it before gets it on load', () => {
  const G = game();
  for (const k of ['cupor', 'cunote', 'cumetal', 'cushape']) assert.deepEqual(J(G.UL_NOTE[k]), ['Central Bank', 'the Note Studio'], k);
  const words = [];
  for (const [s, o, u] of DESIGNS) {
    const id = `mny-${s}-5`, n = { name: 'Testoria', answered: [] };
    const notes = J(G.geoAfter(n, G.ISSUE_BY_ID[id].o[o], { id }, Date.now()));
    assert.equal(notes.length, 1, u); assert.equal(notes[0][0], 'Central Bank', u);
    assert.match(notes[0][1], /^New for your nation: .+\. Choose it in the Note Studio\.$/, u);
    words.push(notes[0][1]);
    assert.deepEqual(J(n.ppx), [u]);
    assert.ok(G.unlocksOf(n).has(u));
    assert.equal(G.geoAfter(n, G.ISSUE_BY_ID[id].o[o], { id }, Date.now()).length, 0, 'no second note');
  }
  assert.ok(words.includes('New for your nation: the Goat vignette for your banknotes. Choose it in the Note Studio.'), words.join('\n'));
  const old = G.normalize({ name: 'Old', answered: DESIGNS.map(([s, o]) => ({ id: `mny-${s}-5`, o, t: 1 })) });
  assert.deepEqual([...old.ppx].sort(), DESIGNS.map(d => d[2]).sort());
  assert.equal(G.UNLOCK_SOURCES[0].how('cs-bell'), 'Comes with one answer to the edict “The Goat Standard”.');
});

/* path → points: straight lines, curves sampled, arcs taken as their chord (inside a convex edge, so stricter) */
function points(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g), out = []; let i = 0, x = 0, y = 0, sx = 0, sy = 0, c = '', qx = null, qy = null;
  const num = () => +t[i++];
  const quad = (cx, cy, ex, ey) => { for (let s = 1; s <= 8; s++) { const u = s / 8, v = 1 - u; out.push([v * v * x + 2 * v * u * cx + u * u * ex, v * v * y + 2 * v * u * cy + u * u * ey]); }
    qx = cx; qy = cy; x = ex; y = ey; };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) c = t[i++];
    const rel = c === c.toLowerCase(), C = c.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C !== 'Q' && C !== 'T') qx = qy = null;
    if (C === 'Z') { x = sx; y = sy; continue; }
    if (C === 'Q') { const a = num() + ox, b = num() + oy, e = num() + ox, f = num() + oy; quad(a, b, e, f); continue; }
    if (C === 'T') { const e = num() + ox, f = num() + oy; quad(qx == null ? x : 2 * x - qx, qy == null ? y : 2 * y - qy, e, f); continue; }
    if (C === 'M' || C === 'L') { const a = num(), b = num(); x = rel ? x + a : a; y = rel ? y + b : b; if (C === 'M') { sx = x; sy = y; c = rel ? 'l' : 'L'; } }
    else if (C === 'H') { const a = num(); x = rel ? x + a : a; }
    else if (C === 'V') { const a = num(); y = rel ? y + a : a; }
    else if (C === 'A') { i += 5; const a = num(), b = num(); x = rel ? x + a : a; y = rel ? y + b : b; }
    else if (C === 'C') { const p = [num(), num(), num(), num(), num(), num()], o = rel ? [x, y, x, y, x, y] : [0, 0, 0, 0, 0, 0], q = p.map((v, k) => v + o[k]);
      for (let s = 1; s <= 12; s++) { const u = s / 12, v = 1 - u; out.push([v * v * v * x + 3 * v * v * u * q[0] + 3 * v * u * u * q[2] + u * u * u * q[4], v * v * v * y + 3 * v * v * u * q[1] + 3 * v * u * u * q[3] + u * u * u * q[5]]); }
      x = q[4]; y = q[5]; continue; }
    else throw new Error('command ' + c);
    out.push([x, y]);
  }
  return out;
}
const inside = (P, [px, py]) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j];
  if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) k = !k; } return k; };

test('the three coin shapes hold the coin’s round rim and stay on its face; other shapes are drawn as before', () => {
  const G = game();
  for (const sh of ['baker', 'bell', 'sim']) {
    const P = points(G.cuShapePath(sh));
    for (const [x, y] of P) assert.ok(x >= 0 && x <= 120 && y >= 0 && y <= 120, sh + ' on the face');
    for (let a = 0; a < 360; a += 3) { const r = a * Math.PI / 180, p = [60 + 48.5 * Math.cos(r), 60 + 48.5 * Math.sin(r)];
      assert.ok(inside(P, p), sh + ' holds the rim at ' + a + '°'); }
  }
  assert.equal(points(G.cuShapePath('baker')).length, 13, 'thirteen sides');
  assert.equal(G.cuShapePath('round'), 'old:round');
});

test('the six vignettes and six engravings are drawn, and the older ones as before', () => {
  const G = game(), PATH = /^M[MmLlHhVvCcQqTtSsAaZz0-9 .,\-]+$/;
  for (const k of ['wheel', 'thistle', 'tally', 'goat', 'mast', 'jar']) {
    const s = G.cuScene(k); assert.ok(s && PATH.test(s.d) && PATH.test(s.w), k);
    for (const [x, y] of points(s.d)) assert.ok(x >= -1 && x <= 101 && y >= -1 && y <= 81, k + ' in the 100 × 80 box');
  }
  assert.deepEqual(J(G.cuScene('cat')), { d: 'M0 0Z', w: '' });
  for (const p of ['ripple', 'stamps', 'notches', 'hooves', 'qr', 'change']) {
    const s = G.cuPattern(p, 'pid' + p, '#123456', {});
    assert.match(s, new RegExp(`^<pattern id="pid${p}" width="\\d+" height="\\d+" patternUnits="userSpaceOnUse">.+</pattern>$`), p);
    assert.ok(s.includes('#123456'), p + ' in the note’s ink');
  }
  assert.equal(G.cuPattern('qr', 'a', '#000', {}), G.cuPattern('qr', 'a', '#000', {}), 'the payment code is the same on every note');
  assert.equal(G.cuPattern('guilloche', 'x', '#000', {}), 'old:guilloche');
});

test('a note or coin showing an earned design anywhere tells other players the nation holds it', () => {
  const G = game(), hook = G.COMMIT_HOOKS[G.COMMIT_HOOKS.length - 1];
  const n = { name: 'Testoria', ppx: ['cv-goat', 'cs-bell', 'cv-cat'], cur: { note: { por: 'leader' }, coin: { shape: 'round' } } };
  hook(n); assert.equal(n.cz, undefined, 'nothing earned on show: nothing written');
  for (const cur of [{ note: { por: 'goat' } }, { note: { ov: { 2: { por: 'cat' } } } }, { coin: { cv: { 1: 'bell' } } }, { coin: { ring: 'zinc' } }]) {
    const m = { ...J(n), cur }; hook(m);
    assert.deepEqual(J(m.cz.u), ['cs-bell', 'cv-cat', 'cv-goat'], JSON.stringify(cur));
  }
  const npc = { ...J(n), npc: 1, cur: { note: { por: 'goat' } } }; hook(npc); assert.equal(npc.cz, undefined);
});
