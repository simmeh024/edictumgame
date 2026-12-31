// The battle pop-up's page side (#834; docs/ca-battle-report.md): game/lazy/careport.js and its part of the game. What is in
// a report is test/ca-report.test.mjs's; a battle that opens it, in a real page, is test/ca-popup-e2e.mjs's.
//   node --test test/ca-popup.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const win = {};
for (const f of ['cakit', 'cadivcore', 'careport']) vm.runInNewContext(read(`game/lazy/${f}.js`), { window: win, document: { getElementById: () => ({}) }, console });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const flag = (a, b) => ({ c: [a, b, a] });
const N = { me: { name: 'Valoria', flag: flag('#1F5FA8', '#FFFFFF') }, foe: { name: 'Brask <b>', flag: flag('#B3312C', '#F0C23A') }, twin: { name: 'Twin', flag: flag('#2060A6', '#FFFFFF') } };
const mods = { cakit: win.EdictumLazy.cakit({}), cadivcore: win.EdictumLazy.cadivcore({}) };
const U = win.EdictumLazy.careport({
  S: { uid: 'me' }, CRP: { anim: () => true, quiet: () => false }, DIE_SVG: '<svg></svg>', esc, list: l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]), cap1: s => (s ? s[0].toUpperCase() + s.slice(1) : s),
  lzMod: m => mods[m], flagSVG: (f, l) => `<svg viewBox="0 0 300 200" role="img" aria-label="${l || 'Flag'}"><rect fill="${f && f.c[0]}"/></svg>`, nationColor: n => (n ? n.flag.c[0] : '#57A6DE'), findNation: id => (N[id] ? { id, n: N[id] } : null),
  casName: id => (N[id] ? N[id].name : 'A nation'), placePhrase: () => 'on the Isle of Marrow', fmtDate: () => '26 Dec 2026', peaceWhen: () => '20:41', safeColor: (c, d) => (/^#[0-9a-f]{6}$/i.test(c) ? c : d),
});
const R = { id: 'x', k: 'at', s: 'a', o: 'foe', c: 1, at: 1, w: true, p: 65, q: 41, g: { terrain: 'hills', forest: false }, ls: '',
  me: { d: 'd1', n: 3, ty: 'mechanised', u: [{ i: 0, m: 'mediumTank', mk: 4, c: 40, l: 6, sc: [1, 2, 0, 0, 0, 0] }, { i: 1, m: 'boltRifle', mk: 1, c: 120, l: 0 }], k: 31, w: 74, xg: 0.24, rd: { p: 2, m: 4 }, f: { su: 0.1, sl: -0.25, wy: ['sea', 'out'], mu: 1 } },
  him: { n: 7, ty: 'infantry', u: [{ b: 'infantry', m: ['subMachineGun', 'lightMachineGun'], lo: 25, hi: 49 }, { b: 'tanks', m: ['landship'], lo: 0, hi: 0 }] } };
const HG = { hg: true, u: [{ b: 'infantry', m: ['boltRifle'] }] };
/* every way a battle can end, for either side */
function* ends() {
  for (const s of ['a', 'd']) for (const w of [true, false]) for (const ls of (w === (s === 'a') ? ['', 'own', 'raid', 'border', 'cap', 'city', 'war', 'field', 'base'] : ['']))
    for (const [me, him] of [[R.me, R.him], ...(s === 'a' ? [[R.me, HG], ...(w ? [[R.me, { no: true }]] : [])] : [[{ hg: true, u: [{ i: 0, m: 'boltRifle', mk: 1, c: 50, l: 0 }], f: {} }, R.him], ...(w ? [] : [[{ no: true }, R.him]])])])
      for (const k of ls === 'base' ? ['at'] : ['at', 'storm']) yield { ...R, k, s, w, ls, me, him, ...(k === 'storm' || ls === 'base' ? { bs: 'Fort Secret' } : {}), q: w === (s === 'a') ? 41 : 80 };
}

test('every end of a battle is told in whole sentences, without a gap or a dash', () => {
  let n = 0;
  for (const r of ends()) {
    n++;
    const words = (U.headOf(r) + '. ' + U.endOf(r) + ' ' + U.titleOf(r) + ' ' + U.resultHTML(r) + ' ' + U.detailsHTML(r)).replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(words, /undefined|null|NaN|\[object|[–—]/, JSON.stringify([r.k, r.s, r.w, r.ls]) + ' ' + words);
    assert.match(U.endOf(r), /^[A-Z].*[.]$/);
    assert.match(U.resultHTML(r), r.w ? /Victory\./ : /Defeat\./);
  }
  assert.ok(n > 40, String(n));
});

test('the enemy: only ranges, by branch, and its models; its name is never markup', () => {
  const h = U.resultHTML(R);
  assert.match(h, /25 to 49 lost/); assert.match(h, /None lost/);
  assert.match(U.resultHTML({ ...R, him: { ...R.him, u: [{ b: 'tanks', m: ['landship'], lo: 1000, hi: null }] } }), /1,000 or more lost/);
  assert.match(h, /Brask &lt;b&gt;/);
  for (const x of [h, U.detailsHTML(R), U.listHTML([R]), U.scene(R)]) assert.ok(!x.includes('Brask <b>'));
});

test('its own: units by model and mark, soldiers, experience, the readiness left', () => {
  const t = U.resultHTML(R).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  assert.match(t, /Medium tank Mk 4 lost 6 of 40/); assert.match(t, /Bolt-action rifle Mk 1 none of 120 lost/);
  assert.match(t, /31 killed, 74 wounded/); assert.match(t, /\+24% of a band/); assert.match(t, /2 of 4 points/);
  const d = U.detailsHTML(R).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  assert.match(d, /Surprise .*\+10%/); assert.match(d, /Slowed down By the sea crossing and being out of supply\. −25%/); assert.match(d, /The match-up .* in your favour/);
});

test('the scene tells nothing the words do not: the same whatever the enemy lost', () => {
  const strip = h => h.replace(/crp\d+-/g, 'crp-');
  const a = strip(U.scene(R)), b = strip(U.scene({ ...R, him: { ...R.him, u: R.him.u.map(u => ({ ...u, lo: 500, hi: 999 })) } }));
  assert.equal(a, b);
  assert.equal(strip(U.scene({ ...R, me: { ...R.me, u: R.me.u.map(u => ({ ...u, c: 9000 })) } })), a);
});

test('each model is drawn once for a side, and pointed at after that; the attacker is on the left', () => {
  const h = U.scene(R), made = [...h.matchAll(/<g id="(crp\d+-\d+)"/g)].map(m => m[1]), used = [...h.matchAll(/<use href="#(crp\d+-\d+)"/g)].map(m => m[1]);
  assert.equal(new Set(made).size, made.length); assert.ok(used.length >= 3);
  for (const u of used) assert.ok(made.includes(u), u);
  const left = [...h.matchAll(/class="crp-u( r)?[^"]*?crp-(win|lose)[^"]*" style="left:(-?[\d.]+)%/g)].map(m => [!!m[1], m[2], +m[3]]);
  assert.ok(left.length >= 10);
  for (const [right, who, x] of left) { assert.equal(who, right ? 'lose' : 'win'); assert.ok(right ? x > 45 : x < 45, String(x)); }
  /* defended: the attacker is the enemy, and it is the one on the left */
  assert.match(U.scene({ ...R, s: 'd' }), /class="crp-u[^"]*crp-lose[^"]*" style="left:-?\d/);
  for (const r of ends()) assert.doesNotMatch(U.scene(r), /undefined|NaN/);
  assert.ok(h.length < 260000, String(h.length));
});

test('the picture is whole without the animation: it moves only under crp-go, by transform and opacity alone', () => {
  assert.match(U.scene(R), /class="crp-st crp-go"/); assert.match(U.scene(R, { still: true }), /class="crp-st"/); assert.match(U.scene(R, { quiet: true }), /crp-go crp-quiet/);
  const css = read('game/lazy/careport.js').match(/const CSS = `([\s\S]*?)`;\n/)[1];
  for (const line of css.split('\n')) if (/animation:(?!none)/.test(line)) for (const rule of line.split('}').filter(x => /animation:/.test(x))) assert.match(rule, /^\s*\.crp-go/, rule);
  const frames = css.split('\n').filter(l => l.startsWith('@keyframes'));
  assert.ok(frames.length >= 8);
  for (const f of frames) for (const [, p] of f.matchAll(/[{;]([a-z-]+):/g)) assert.ok(['transform', 'opacity', 'animation-timing-function'].includes(p), f);
  assert.equal(U.PLAY, 5000);
});

test('two nations of one colour do not wear one paint', () => {
  const light = s => +s.match(/--k-b:hsl\([\d.]+ [\d.]+% ([\d.]+)%/)[1];
  for (const [a, b] of [['#1F5FA8', '#2060A6'], ['#111111', '#222222'], ['#FFFFFF', '#F4F4F4'], ['#B3312C', '#B3312C'], ['nonsense', 'nonsense']]) {
    const [x, y] = U.paints(a, b); assert.ok(Math.abs(light(x) - light(y)) >= 12, `${a} ${b}: ${x} ${y}`);
  }
  const [x, y] = U.paints('#1F5FA8', '#B3312C'); assert.notEqual(x, y);
});

test('a division’s flag: its nation’s, the emblem of its type, its number; struck through once it is gone', () => {
  for (const ty of Object.keys(mods.cadivcore.DIV_TYPES)) assert.match(U.divFlag(N.me.flag, { ty, n: 12 }, 'A flag'), />12<\/text>/, ty);
  const all = Object.keys(mods.cadivcore.DIV_TYPES).map(ty => U.divFlag(N.me.flag, { ty, n: 1 }, 'x').match(/scale\(1\.24\)" d="([^"]+)"/)[1]);
  assert.equal(new Set(all).size, all.length, 'every type has an emblem of its own');
  assert.match(U.divFlag(N.me.flag, HG, 'x'), /scale\(1\.24\)/); assert.doesNotMatch(U.divFlag(N.me.flag, HG, 'x'), /<text/);
  assert.doesNotMatch(U.divFlag(N.me.flag, { no: true }, 'x'), /<circle/);
  assert.notEqual(U.divFlag(N.me.flag, { ty: 'mixed', n: 1, gone: true }, 'x'), U.divFlag(N.me.flag, { ty: 'mixed', n: 1 }, 'x'));
  assert.match(U.divFlag(N.me.flag, { ty: 'mixed', n: 1 }, 'a "b"'), /aria-label="a &quot;b&quot;"/);
});

/* ── the part: which battles open a pop-up ── */
function page() {
  const store = new Map(), shown = [], box = {};
  const g = { S: { nation: { name: 'Valoria' }, mode: 'world', uid: 'me', view: 'map' }, REG: { id: 'forbidden' }, MAP: { N: 100 }, on: true, LZ_API: {}, console, setInterval: f => { g.tick = f; }, Date, JSON,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { hidden: false, addEventListener() {}, getElementById: () => null, querySelector: () => g.modal || null }, window: {}, modal: null, OBS: false, PV: null, tabPassive: false, admHere: () => false, regBlocked: () => false, toast: t => shown.push('toast ' + t), render() {},
    CMR: {}, shell: () => '', cabCitiesHTML: () => '<section>bases</section>', axPane: () => '<section id="set-ax-motion">motion</section><section>next</section>', sgDefaults: () => [], lzWait: n => 'wait ' + n, lzLoad: () => Promise.resolve(), caHere: () => g.on };
  const ui = { box: () => g.up || null, now: () => g.up || null, open: (r, o) => { shown.push([r.id + '+' + o.more, ...o.rest.map(x => x.id)].join()); }, join: l => shown.push('join ' + l.map(x => x.id)), shut() {}, wait: n => shown.push('wait ' + n), listHTML: l => l.map(r => r.id).join() };
  g.lzMod = n => (n === 'careport' ? ui : {}); g.window.EDICTUM_PROBE = () => {}; Object.assign(g, box);
  vm.runInNewContext(read('game/parts/js/2026-12-26-ca-battle-popup.js') + ';this.x={CRP,crpTake,crpFollow,crpClose};this.cities=()=>cabCitiesHTML();this.pane=()=>axPane();', g);
  const docs = (...l) => l.map(([id, t, o]) => ({ id, data: () => ({ reg: 'forbidden', s: 'a', o: 'foe', c: 5, at: t, t, me: {}, him: {}, ...o }) }));
  return { g, shown, docs, ui, ...g.x };
}

test('what was fought before the page was open opens nothing; each new battle does, once, the nations one after the other', () => {
  const p = page();
  p.crpTake(p.docs(['a', 10]), true); p.g.tick();
  assert.equal(p.CRP.seen, null, 'this browser’s own copy is not the server’s word');
  p.crpTake(p.docs(['b', 20], ['a', 10]), false); p.g.tick();
  assert.deepEqual(p.shown, []);
  p.crpTake(p.docs(['d', 40, { o: 'twin' }], ['c', 30], ['b', 20], ['a', 10]), false); p.g.tick();
  assert.deepEqual(p.shown, ['c+1']);
  p.g.tick(); assert.deepEqual(p.shown, ['c+1', 'd+0']);
  assert.equal(p.g.CMR.told([{ t: 30 }]), true, 'its hex is told by the pop-up, not by a notice before it');
  assert.equal(p.g.CMR.told([{ t: 15 }, { t: 30 }]), false, 'one won before the page was open has only the notice');
  p.crpTake(p.docs(['d', 40, { o: 'twin' }], ['c', 30], ['b', 20], ['a', 10]), false); p.g.tick(); assert.equal(p.shown.length, 2);
  /* an old one that comes back in view, as one above it was deleted, is no news */
  p.crpTake(p.docs(['b', 20], ['0', 5]), false); p.g.tick(); assert.equal(p.shown.length, 2);
});

test('it waits: a hidden page, another dialog, a player who types, a tab that gave way; and only where Ares is on', () => {
  const p = page();
  p.crpTake(p.docs(), false); p.crpTake(p.docs(['a', 10]), false);
  for (const [k, on, off] of [['tabPassive', true, false], ['modal', {}, null], ['on', false, true]]) { p.g[k] = on; p.g.tick(); assert.equal(p.shown.length, 0, k); p.g[k] = off; }
  p.g.document.hidden = true; p.g.tick(); p.g.document.hidden = false;
  p.CRP.typed = Date.now(); p.g.tick(); assert.equal(p.shown.length, 0); p.CRP.typed = 0;
  p.g.tick(); assert.deepEqual(p.shown, ['a+0']);
});

test('closed with more behind it, those stay in the list; a report of another region or not whole is not shown', () => {
  const p = page();
  p.crpTake(p.docs(), false); p.crpTake(p.docs(['a', 10], ['b', 20, { o: 'twin' }], ['c', 30, { reg: 'meridian' }], ['d', 40, { him: null }], ['e', 50, { c: 100 }]), false);
  p.g.tick(); p.crpClose(p.ui); p.g.tick();
  assert.deepEqual(p.shown, ['a+1', 'toast 1 more battle is in the list on the Cities page.']);
  assert.match(p.g.cities(), /Your last battles<\/h3>b,a<\/section>$/);
});

test('battles against one nation that wait together are one pop-up, the latest first; one more joins it while it is open', () => {
  const p = page();
  p.crpTake(p.docs(), false); p.crpTake(p.docs(['a', 10], ['x', 15, { o: 'twin' }], ['b', 20], ['c', 30]), false); p.g.tick();
  assert.deepEqual(p.shown, ['c+1,b,a'], 'three against the one, and one of the other’s behind it'); assert.deepEqual([...p.CRP.queue], ['x']);
  p.g.up = { r: { o: 'foe' } }; p.crpTake(p.docs(['a', 10], ['x', 15, { o: 'twin' }], ['b', 20], ['c', 30], ['d', 40], ['y', 50, { o: 'twin' }]), false);
  assert.deepEqual(p.shown.slice(1), ['join d', 'wait 2']); p.g.up = null; p.g.tick(); assert.deepEqual(p.shown.slice(3), ['y+0,x'], 'each is shown once');
});

test('the pop-up of several: how they went together, and each to choose; one alone has no such list', () => {
  const els = {}, dlg = { firstElementChild: {}, contains: () => false, querySelector: () => null, remove() { delete els['crp-dlg']; } }; let html = '';
  const w = {}, doc = { activeElement: null, getElementById: id => els[id] || null, head: { appendChild() {} }, body: { appendChild: o => { els['crp-dlg'] = Object.assign(dlg, o); html = o.innerHTML; for (const id of ['crp-h', 'crp-rest', 'crp-live']) els[id] = { focus() {} }; } }, createElement: () => ({ dataset: {} }) };
  vm.runInNewContext(read('game/lazy/careport.js'), { window: w, document: doc, console, setTimeout, clearTimeout });
  const V = w.EdictumLazy.careport({ S: { uid: 'me' }, CRP: { anim: () => false, quiet: () => false }, DIE_SVG: '', esc, list: l => l.join(', '), cap1: x => x, lzMod: m => mods[m], flagSVG: () => '<svg></svg>', nationColor: () => '#57A6DE', findNation: id => (N[id] ? { id, n: N[id] } : null), casName: id => N[id].name, placePhrase: () => 'here', fmtDate: () => '', peaceWhen: t => 'T' + t, safeColor: c => c });
  const all = [R, { ...R, id: 'y', at: 2, w: false, me: { ...R.me, u: [{ m: 'landship', mk: 1, c: 9, l: 3 }] } }, { ...R, id: 'z', at: 3, me: { hg: true, u: [{ i: 0, m: 'boltRifle', mk: 1, c: 50, l: 4 }], f: {} } }], tx = () => els['crp-rest'].innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  V.open(all[2], { more: 1, rest: [all[1], all[0]] }); assert.ok(html); assert.match(tx(), /^ One of 3 battles against Brask &lt;b&gt; : 2 won, 1 lost\. See them all Result Details/); assert.match(tx(), /3 battles against Brask &lt;b&gt; 2 won, 1 lost\. They cost you 9 units in all\./); assert.deepEqual([...els['crp-rest'].innerHTML.matchAll(/data-crp="pick" data-id="(\w)"/g)].map(m => m[1]), ['y', 'x']); assert.match(tx(), /Next battle \(1 more\)/);
  assert.equal(V.on({ dataset: { crp: 'pick', id: 'x' } }), ''); assert.equal(V.now().r.id, 'x'); assert.deepEqual([...els['crp-rest'].innerHTML.matchAll(/data-crp="pick" data-id="(\w)"/g)].map(m => m[1]), ['z', 'y']); assert.match(tx(), /Next battle \(1 more\)/);
  V.open(R, {}); assert.doesNotMatch(els['crp-rest'].innerHTML, /battles against|data-crp="pick"/);
});

test('dark: nothing followed, listed or offered where Citadel Ares 1 is off', () => {
  const p = page(); p.g.on = false; let asked = 0;
  p.g.S.db = { collection: () => { asked++; } }; p.crpFollow();
  assert.equal(asked, 0); assert.equal(p.g.cities(), '<section>bases</section>'); assert.doesNotMatch(p.g.pane(), /ax-crp/);
  p.g.on = true; const h = p.g.pane();
  assert.match(h, /motion<div data-ca="ca1"><label class="tog"><input type="checkbox" id="ax-crp" data-crp="anim" checked>/); assert.match(h, /<section>next<\/section>$/);
});
