// Willow Street (14 Dec 2026), the complete office for Redecorate that comes with the end of the citizens' story
// "Letters from Willow Street": the cobbled lane, willow leaf paper, Lamplight walls, the rug of old envelopes, Mara
// Bell's kitchen settle, Mr Rook's night-shift sorting desk, the street lamp that started it all and the sack from
// number nine (src/office/decor.json set 'willow', its pictures beside it). Locked like the gift sets until the nation has
// finished all three acts (OFC_GIFT_SETS.willow, read through wsAct3Done), and its card says Story instead of Gift.
// Checked with the game's own code, cut from its source. Run with: node --test test/office-willow.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game = gameSource();
const dir = new URL('../src/office/', import.meta.url);
const decor = JSON.parse(readFileSync(new URL('decor.json', dir), 'utf8'));
const pic = f => existsSync(new URL(f, dir));
const WS = { floor: 'cobbles', paper: 'willowleaf', paint: 'lamplight', carpet: 'c_letters', sofa: 's_settle', desk: 'd_sorting', lamp: 'l_streetlamp', sig: 'm_postsack' };
const PARTS = ['carpet', 'sofa', 'desk', 'lamp'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
/* a webp's own size, from its header (lossy, lossless or extended) */
function webp(f) {
  const b = readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('Willow Street in the catalogue: all eight parts, each with its pictures, every one locked to the story', () => {
  const s = decor.sets.find(x => x.id === 'willow');
  assert.ok(s, 'the set');
  assert.equal(s.name, 'Willow Street'); assert.equal(s.tier, 'g'); assert.equal(s.gift, 'ws3'); assert.equal(s.cat, 'Story');
  assert.equal(s.ach, undefined, 'not an achievement’s');
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex), 'its colours');
  for (const k of ['floor', 'paper', 'paint', ...PARTS]) assert.equal(s[k], WS[k], k);
  assert.deepEqual(s.sig, [WS.sig, 930, 575, 0], 'its signature piece where the other gift sets put theirs');
  assert.deepEqual(decor.sets.map(x => x.id).slice(-10), ['newyear', 'willow', 'meadhall', 'lounge', 'visahall', 'scripthall', 'teahouse', 'statekitchen', 'glasschapel', 'gingercabinet'], 'after the gift sets, before the Shop’s');

  const fl = decor.floors.find(f => f.id === WS.floor), pp = decor.papers.find(p => p.id === WS.paper), pt = decor.paints.find(p => p.id === WS.paint);
  assert.ok(fl && pp && pt, 'floor, paper and paint');
  for (const [o, label] of [[fl, 'Cobbled lane'], [pp, 'Willow leaf paper'], [pt, 'Lamplight']]) {
    assert.equal(o.label, label); assert.equal(o.set, 'Willow Street', `${o.id}: its set`); assert.equal(o.lock, 'willow', `${o.id}: locked`);
  }
  const F = webp(`floor_${fl.id}.webp`), T = webp(`th_floor_${fl.id}.webp`);
  assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125], 'the floor and its thumbnail at the size of the others');
  assert.ok(Math.abs(F.kb - fl.kb) < .1 && F.kb < 130, `the floor's weight noted (${F.kb.toFixed(1)} kB)`);
  assert.ok(hex(pp.bg) && pp.tiles.length >= 2, 'the wallpaper: a ground and its tiles');
  for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined|Infinity/.test(t), 'each tile drawn');
  assert.ok(hex(pt.c), 'the paint');

  for (const role of [...PARTS, 'sig']) {
    const id = role === 'sig' ? s.sig[0] : s[role], c = decor.cat[id];
    assert.ok(c, `${role}: ${id}`);
    assert.equal(c.role, role === 'sig' ? 'item' : role, `${id}: its role`);
    assert.equal(c.set, 'Willow Street', `${id}: its set`); assert.equal(c.lock, 'willow', `${id}: locked`);
    const P = webp(`p_${id}.webp`), Th = webp(`th_p_${id}.webp`);
    assert.deepEqual([P.w, P.h], [c.w, c.h], `${id}: the picture is the size decor.json says`);
    assert.ok(Math.abs(P.kb - c.kb) < .1, `${id}: its weight noted`);
    assert.ok(Th.w <= 150 && Th.h <= 110 && (Th.w === 150 || Th.h === 110 || (Th.w === c.w && Th.h === c.h)), `${id}: thumbnail fitted as the others are`);
    assert.ok(Math.abs(Th.w / Th.h - c.w / c.h) < .05, `${id}: thumbnail not stretched`);
  }
  assert.deepEqual(decor.cat.d_sorting.lead, decor.cat.d_icedesk.lead, 'the leader sits at the desk where the gift sets’ desks seat him');
  const g = decor.cat.l_streetlamp.glow;
  assert.ok(g && g.length && g.every(x => x.length === 6 && hex(x[3]) && x[2] >= 100 && x[4] > 0 && x[4] <= 1), 'the lamp lights the room at night');
});

test('its outlines and sizes: sound, and like the Winter Lodge’s and the Gala’s', () => {
  const sets = ['winter', 'newyear', 'willow'].map(id => decor.sets.find(x => x.id === id));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  for (const s of sets) for (const role of [...PARTS, 'sig']) {
    const id = role === 'sig' ? s.sig[0] : s[role], c = decor.cat[id], [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.length === 2 && p.every(Number.isInteger)), `${id}: 3 to 16 whole points`);
    for (const [x, y] of c.hull) assert.ok(x >= c.ox && x <= c.ox + c.w && y >= c.oy && y <= c.oy + c.h, `${id}: ${x},${y} inside its picture`);
    assert.ok(x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor`);
    /* the picture holds the piece and its shadow, which falls down and to the right */
    assert.ok(c.ox + c.w - x1 >= x0 - c.ox && c.oy + c.h - y1 >= y0 - c.oy, `${id}: its shadow down and to the right`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close to the piece`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; }
    assert.ok(a > 0, `${id}: the outline runs the way the others do`);
    assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: an outline, not a scatter of points`);
  }
  /* Willow Street's pieces take about the room the gift sets' do */
  const [W, G, S] = sets;
  for (const role of [...PARTS, 'sig']) {
    const k = s => role === 'sig' ? s.sig[0] : s[role], area = s => { const [x0, y0, x1, y1] = box(decor.cat[k(s)].hull); return (x1 - x0) * (y1 - y0); };
    const ref = (area(W) + area(G)) / 2, kb = Math.max(decor.cat[k(W)].kb, decor.cat[k(G)].kb);
    assert.ok(area(S) > ref * .6 && area(S) < ref * 1.5, `${k(S)}: ${area(S)} square units against ${ref}`);
    assert.ok(decor.cat[k(S)].kb <= kb * 2.5, `${k(S)}: ${decor.cat[k(S)].kb} kB, not much heavier than ${kb}`);
  }
});

/* the gift sets as the game has them, with wsAct3Done (the story's own, in another part) stubbed */
const cut = (a, b) => { const i = game.indexOf(a), j = game.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return game.slice(i, j); };
function gifts(stub) {
  const ctx = vm.createContext(stub ? { wsAct3Done: stub } : {});
  vm.runInContext(cut('const OFC_GIFT_SETS={', '\nconst ofcHasSet=') + '\nthis.G=OFC_GIFT_SETS;', ctx);
  return ctx.G;
}

test('OFC_GIFT_SETS.willow follows wsAct3Done: the nation’s own, never a computer nation’s', () => {
  const seen = [], G = gifts(n => { seen.push(n); return n.done === true; });
  assert.deepEqual(Object.keys(G), ['winter', 'newyear', 'willow', 'meadhall', 'lounge', 'visahall', 'scripthall', 'teahouse', 'statekitchen', 'glasschapel', 'gingercabinet'], 'after the two gifts, which are kept, and before the Shop’s');
  const W = G.willow;
  assert.equal(W.how, 'Finish Letters from Willow Street');
  assert.equal(W.text, 'The office of the street that wrote to its government: earned by finishing all three acts of Letters from Willow Street.');
  assert.equal(W.tier, 'Story', 'its card says Story');
  assert.equal(G.winter.tier, undefined); assert.equal(G.newyear.tier, undefined);
  const n = { name: 'Selenia', done: true };
  assert.equal(W.has(n), true, 'finished'); assert.equal(seen.at(-1), n, 'asked about the nation itself');
  assert.equal(W.has({ name: 'Selenia', done: false }), false, 'not finished');
  assert.equal(W.has({ name: 'Selenia' }), false, 'never begun');
  assert.equal(W.has(null), false); assert.equal(W.has(undefined), false);
  const k = seen.length; assert.equal(W.has({ npc: true, done: true }), false, 'never a computer nation'); assert.equal(seen.length, k, 'nor asked about one');
  assert.equal(gifts(null).willow.has({ done: true }), false, 'locked while the story code is not there');
  assert.ok(gifts(() => 1).willow.has({}), 'whatever true value the story gives');
});

/* the office editor's own code, cut from the game as test/new-year-gift.test.mjs does */
function editor() {
  const ctx = vm.createContext({
    DAY: 864e5, console, S: { nation: null }, toasts: [], saved: [],
    clone: o => JSON.parse(JSON.stringify(o)), myId: () => 'me', esc: s => String(s), safeColor: (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d,
    toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.saved.push(m); ctx.S.nation = m; }, ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC: { on: false, id: null },
    wsAct3Done: n => !!(n && n.wsDone),
  });
  vm.runInContext([
    cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '),
    'var ofcGo=r=>OFC_ROOMS[r][1];',
    cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '),
    cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '),
    cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var '),
  ].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx);
  K('OFC_DEC').j = K('ofcDecPrep')(JSON.parse(JSON.stringify(decor)));
  return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, done) => Object.assign({ name: 'Selenia', ach: {}, ofc: { r, t: 1 } }, done ? { wsDone: true } : {});

test('locked until the story is finished, as others see it too, and it furnishes every room', () => {
  const { K, J } = editor();
  assert.equal(K('ofcHasSet')(nation('oval'), 'willow'), false); assert.equal(K('ofcHasSet')(nation('oval', 1), 'willow'), true);
  assert.equal(K('ofcHasSet')(Object.assign(nation('oval', 1), { npc: true }), 'willow'), false);
  for (const k of Object.values(WS)) {
    const o = J.cat[k] || J.floor[k] || J.paper[k] || J.paint[k];
    assert.equal(K('ofcLk')(nation('oval'), o), true, `${k} locked`); assert.equal(K('ofcLk')(nation('oval', 1), o), false, `${k} opened by the story`);
  }
  assert.equal(K('ofcLk')(nation('oval', 1), J.cat.d_gala), true, 'the story opens Willow Street, not the gifts');
  assert.equal(K('ofeEarn')(J.cat.d_sorting), 'Finish Letters from Willow Street', 'what the locked swatch says');
  const d = { r: 'oval', f: 'cobbles', wc: 'lamplight', wp: 'willowleaf', p: [['ov_desk', 640, 300, 0], ['m_postsack', 900, 560, 0]] };
  const v0 = K('ofcView')(nation('oval'), J, d), v1 = K('ofcView')(nation('oval', 1), J, d);
  assert.deepEqual(JSON.parse(JSON.stringify(v0)), { r: 'oval', f: '', wc: '', wp: '', p: [['ov_desk', 640, 300, 0]] }, 'others do not see it before');
  assert.equal(v1.f, 'cobbles'); assert.equal(v1.wp, 'willowleaf'); assert.equal(v1.wc, 'lamplight'); assert.ok(v1.p.some(q => q[0] === 'm_postsack'), 'and see it after');
  for (const r of Object.keys(J.rooms)) {
    const { ctx, K: K2, J: J2 } = editor();
    const edit = n => { ctx.S.nation = n; const O = K2('OFE'); Object.assign(O, { on: true, d: K2('ofeFrom')(K2('ofcDecOf')(n) || K2('ofcDefault')(J2, n.ofc.r)), sel: -1, hist: [], fut: [] }); O.saved = JSON.stringify(K2('ofeOut')(n).d || null); return O; };
    const m = nation(r, 1), O = edit(m); K2('ofeSet')('willow');
    assert.equal(O.hist.length, 1, `${r}: the whole set is one step`);
    assert.equal(O.d.f, 'cobbles', r); assert.equal(O.d.wp, 'willowleaf', r); assert.equal(O.d.wc, 'lamplight', r);
    for (const k of ['c_letters', 's_settle', 'd_sorting', 'l_streetlamp', 'm_postsack']) assert.ok(O.d.p.some(q => q.k === k), `${r}: ${k}`);
    /* the round room's floor takes no set's great carpet (nor the Gala's, the Winter Lodge's or the Banking Hall's) */
    for (const q of O.d.p.filter(q => J2.cat[q.k] && !(r === 'circle' && q.k === 'c_letters'))) assert.ok(K2('ofeFits')(J2.rooms[r], J2.cat[q.k], q.x, q.y, q.a), `${r}: ${q.k} inside the walls`);
    assert.equal(K2('ofeOut')(m).dropped, 0, `${r}: it all stays`);
    const n = nation(r); edit(n); K2('ofeSet')('willow'); const out = K2('ofeOut')(n);
    assert.ok(!(out.d && out.d.p.some(q => J2.cat[q[0]] && J2.cat[q[0]].lock === 'willow')), `${r}: tried on, not saved`);
    assert.ok(!out.d || (!out.d.f && !out.d.wp && !out.d.wc), `${r}: nor its floor, paper or paint`);
  }
});

test('the Sets tab: Willow Street marked Story, the gifts still Gift, first once it is the nation’s', () => {
  const tab = n => { const { ctx, K } = editor(); ctx.S.nation = n; const O = K('OFE'); Object.assign(O, { on: true, tab: 'sets', d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  const a = tab(nation('oval')), b = tab(nation('oval', 1));
  assert.match(a, /^<p class="hint ofe-hint">Nine complete offices: six the reward of an achievement, two gifts, one the reward of a story\./);
  assert.match(a, /<b>Willow Street<\/b><span class="ofe-tier ofe-tg">Story<\/span>/);
  assert.match(a, /Story · Finish Letters from Willow Street/);
  assert.match(a, /Not yet earned<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="willow">Try it on/);
  assert.match(a, /<b>Winter Lodge<\/b><span class="ofe-tier ofe-tg">Gift<\/span>/, 'the gifts look as before');
  assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="newyear">Try it on/);
  assert.ok(a.indexOf('Willow Street') > a.indexOf('Banking Hall'), 'after the achievements’ sets while not yet the nation’s');
  assert.ok(b.indexOf('Willow Street') < b.indexOf('Tea Pavilion'), 'first once it is');
  assert.match(b, /Earned<\/span><button type="button" class="btn small" data-ofe="set" data-v="willow">Furnish with it/);
});
