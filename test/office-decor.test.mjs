// Redecorate (4 Dec 2026; game/edictum.html, after The Office): every room taken apart into its ground, floor, walls and
// furniture (src/office/decor.json and the pictures beside it); what the save keeps of a nation's arrangement; what
// others see of it; the editor's swaps, sets, try-on and the walls that hold the pieces in; and the six achievements
// that open the six complete offices. Checked with the game's own code, cut from its source. Run with: npm run test:fx
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const dir = new URL('../src/office/', import.meta.url);
const J0 = JSON.parse(readFileSync(new URL('decor.json', dir), 'utf8'));
const has = f => existsSync(new URL(f, dir));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const DAY = 864e5;

const ctx = vm.createContext({
  DAY, console, S: { nation: null }, toasts: [], saved: [],
  clone: o => JSON.parse(JSON.stringify(o)), myId: () => 'me', esc: s => String(s),
  toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.saved.push(m); ctx.S.nation = m; },
  ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC: { on: false, id: null },
});
vm.runInContext([
  cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '),
  'var ofcGo=r=>OFC_ROOMS[r][1];',
  cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '),
  cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
  cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '),
].join('\n'), ctx);
const K = k => vm.runInContext(k, ctx);
K('OFC_DEC').j = K('ofcDecPrep')(JSON.parse(JSON.stringify(J0)));
const J = K('OFC_DEC').j, ROOMS = Object.keys(K('OFC_ROOMS'));
const nation = (r, ach = {}) => ({ name: 'Selenia', ach, ofc: { r, t: 1 } });
/* the editor on a nation's room, as Redecorate opens it */
function edit(n) {
  ctx.S.nation = n; const O = K('OFE');
  Object.assign(O, { on: true, d: K('ofeFrom')(K('ofcDecOf')(n) || K('ofcDefault')(J, n.ofc.r)), sel: -1, hist: [], fut: [] });
  O.saved = JSON.stringify(K('ofeOut')(n).d || null); return O;
}

test('every room comes apart: its ground, floor, fixed things, walls with their paint, the light and every piece', () => {
  assert.deepEqual(Object.keys(J0.rooms).sort(), [...ROOMS].sort(), 'all thirteen rooms');
  for (const [r, R] of Object.entries(J0.rooms)) {
    for (const k of ['under', 'floor', 'low', 'high', 'wall'].concat(R.top ? ['top'] : [])) assert.ok(has(`${r}_${k}.webp`), `${r}_${k}.webp`);
    assert.ok(has(`fx_${r}_glow0.svg`), `${r}: the night light without the lamps that move`);
    assert.ok(R.ip.length >= 3 && R.clip && R.wall.length === 4 && R.leader.length === 3, `${r}: inside, clip, wall box, the leader's chair`);
    let a = 0; for (let i = 0; i < R.ip.length; i++) { const p = R.ip[i], q = R.ip[(i + 1) % R.ip.length]; a += p[0] * q[1] - q[0] * p[1]; }
    assert.ok(a > 0, `${r}: the inside runs the way the paper band expects`);
    assert.ok(R.pieces.some(p => p.role === 'desk'), `${r} has a desk`);
    for (const p of R.pieces) {
      assert.match(p.id, /^[a-z][a-z0-9_]{0,23}$/, p.id);
      assert.ok(p.label, `${p.id} has a name`);
      if (p.w) assert.ok(has(`p_${p.id}.webp`), `p_${p.id}.webp`);
      else assert.equal(p.role, 'flag', `${p.id}: only a flag is drawn by the game alone`);
      assert.ok(p.hull && p.hull.length >= 3, `${p.id} has an outline`);
    }
    assert.ok(R.pieces.filter(p => p.role === 'flag').length >= 1, `${r} keeps the nation's flags`);
  }
});

test('the catalogue: carpets, sofas, desks, lamps and more, each with its picture and its thumbnail', () => {
  const by = {}; for (const [k, c] of Object.entries(J0.cat)) (by[c.role] = by[c.role] || []).push(k);
  /* with one desk, one sofa, one lamp and twenty-two more pieces that come with edicts (test/office-edicts.test.mjs), and a
     carpet and four more in the 400-nation gift's office pack (test/milestone-400.test.mjs), and the Winter Lodge, the
     500-nation gift's complete office (test/milestone-500.test.mjs), and the New Year's Eve Gala, the New Year gift's
     (test/new-year-gift.test.mjs), and Willow Street, the reward of the story (test/office-willow.test.mjs), and the Mead
     Hall, the Saga Pack's, with five loose pieces beside its hearth (test/saga-pack.test.mjs), and the Sunken
     Lounge, the Retro Pack's, with five more (test/retro-pack.test.mjs), and the Visa Hall, the Nation Identity
     Card Pack's, with a second carpet and six more (test/idcard-pack.test.mjs), and the Scriptorium, the Tea House, the
     Palace Kitchen, the Chapel of Records and the Gingerbread Cabinet, the Medieval, the Floating World, the State Banquet, the Stained Glass and the Once Upon a Nation Pack's, with six more each (test/medieval-pack.test.mjs,
     test/floating-world.test.mjs, test/state-banquet.test.mjs, test/stained-glass.test.mjs, test/once-upon.test.mjs) */
  assert.equal(by.carpet.length, 32); assert.equal(by.sofa.length, 29); assert.equal(by.desk.length, 23); assert.equal(by.lamp.length, 23);
  assert.equal(Object.keys(J0.cat).filter(k => k.startsWith('m_')).length, 107);
  for (const [k, c] of Object.entries(J0.cat)) {
    assert.match(k, /^[a-z][a-z0-9_]{0,23}$/); assert.ok(c.label && c.w && c.h, k);
    assert.ok(has(`p_${k}.webp`) && has(`th_p_${k}.webp`), `${k}: picture and thumbnail`);
    if (c.role === 'desk') assert.ok(c.lead, `${k}: the leader sits at it`);
  }
  for (const f of J0.floors) assert.ok(has(`floor_${f.id}.webp`) && has(`th_floor_${f.id}.webp`), f.id);
  assert.equal(J0.floors.length, 27); assert.equal(J0.paints.length, 26); assert.equal(J0.papers.length, 27);
  for (const p of J0.papers) assert.ok(/^#[0-9a-f]{6}$/i.test(p.bg) && Array.isArray(p.tiles), p.id);
  for (const p of J0.paints) assert.ok(/^#[0-9a-f]{6}$/i.test(p.c), p.id);
});

test('six complete offices, each locked to its achievement, every piece of them in the catalogue', () => {
  const SETS = K('OFC_SETS'), GIFT = K('OFC_GIFT_SETS');
  /* and the sets that come with a gift instead (the Winter Lodge, test/milestone-500.test.mjs; the New Year's Eve Gala,
     test/new-year-gift.test.mjs), or with the end of a story (Willow Street, test/office-willow.test.mjs),
     or from the Shop (the Mead Hall, test/saga-pack.test.mjs; the Sunken Lounge, test/retro-pack.test.mjs;
     the Visa Hall, test/idcard-pack.test.mjs) */
  assert.deepEqual(J0.sets.filter(s => !GIFT[s.id]).map(s => s.id), Object.keys(SETS));
  assert.deepEqual(J0.sets.filter(s => GIFT[s.id]).map(s => s.id), ['winter', 'newyear', 'willow', 'meadhall', 'lounge', 'visahall', 'scripthall', 'teahouse', 'statekitchen', 'glasschapel', 'gingercabinet']);
  for (const s of J0.sets) {
    if (GIFT[s.id]) continue;
    assert.equal(s.ach.id, SETS[s.id], `${s.id}: its achievement`);
    assert.ok(new RegExp(`achParts\\('\\w+','${s.ach.id}','${s.tier}','${s.ach.name}','${s.ach.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`).test(src), `${s.ach.id} is defined as the editor names it`);
    const fl = J.floor[s.floor], pp = J.paper[s.paper], pt = J.paint[s.paint];
    assert.ok(fl && pp && pt, `${s.id}: floor, paper and paint`);
    assert.equal(fl.lock, s.id); assert.equal(pp.lock, s.id);
    for (const k of ['carpet', 'sofa', 'desk', 'lamp']) { const c = J0.cat[s[k]]; assert.ok(c && c.role === k && c.lock === s.id, `${s.id}: ${k} ${s[k]}`); }
    assert.ok(J0.cat[s.sig[0]] && J0.cat[s.sig[0]].lock === s.id, `${s.id}: its signature piece`);
  }
});

test('the save keeps a sound arrangement for the room it was made for, and nothing else', () => {
  const C = K('ofcDecClean');
  assert.equal(C(null, 'oval'), null);
  assert.equal(C({ r: 'throne', p: [] }, 'oval'), null, 'made for another room');
  assert.equal(C([], 'oval'), null);
  const v = C({ r: 'oval', f: 'tatami', wc: 'NAVY', wp: 'shoji', x: 1, p: [['ov_desk', 640.04, 300, 405], ['bad key!', 1, 1, 0], ['s_velvet', -50, 9000, -45], 'junk', ['c_raked', 'x', 1, 0], ['l_arc', 10, 10]] }, 'oval');
  assert.deepEqual(JSON.parse(JSON.stringify(v)), { r: 'oval', f: 'tatami', wp: 'shoji', p: [['ov_desk', 640, 300, 45], ['s_velvet', 0, 800, 315], ['l_arc', 10, 10, 0]] });
  const many = C({ r: 'oval', p: Array.from({ length: 80 }, (_, i) => ['m_globe', i, i, 0]) }, 'oval');
  assert.equal(many.p.length, K('OFC_PMAX'));
  assert.ok(/const dd=ofcDecClean\(o\.d,o\.r\);if\(dd\)v\.d=dd;/.test(src), 'the office hook keeps it');
});

test('what others see: pieces of a set not yet earned, and anything unknown, left out', () => {
  const d = { r: 'oval', f: 'tatami', wc: 'navy', wp: 'damask', p: [['ov_desk', 640, 300, 0], ['d_lacquer', 600, 300, 0], ['nope', 1, 1, 0], ['m_globe', 500, 500, 0]] };
  const v = K('ofcView')(nation('oval'), J, d);
  assert.deepEqual(JSON.parse(JSON.stringify(v)), { r: 'oval', f: '', wc: 'navy', wp: 'damask', p: [['ov_desk', 640, 300, 0], ['m_globe', 500, 500, 0]] });
  const w = K('ofcView')(nation('oval', { 'dip-pax': 1 }), J, d);
  assert.equal(w.f, 'tatami'); assert.ok(w.p.some(q => q[0] === 'd_lacquer'));
  assert.equal(K('ofcDecOf')({ ofc: { r: 'oval', t: 1, d: { r: 'throne', p: [] } } }), null, 'an arrangement for another room is not shown');
});

test('a room left as it was built keeps no arrangement; a swap keeps every piece where it stood', () => {
  const n = nation('oval'), O = edit(n);
  assert.equal(K('ofeOut')(n).d, null, 'the room as built');
  const sofas = O.d.p.filter(q => J.rooms.oval.by[q.k] && J.rooms.oval.by[q.k].role === 'sofa').map(q => ({ ...q }));
  K('ofeSwap')('sofa', 's_velvet');
  const now = O.d.p.filter(q => q.k === 's_velvet');
  assert.equal(now.length, sofas.length, 'every sofa swapped');
  for (const q of now) {
    const was = sofas.find(s => s.k === q.w);
    assert.ok(was, 'it remembers what it replaced');
    assert.equal(q.a, ((J.rooms.oval.by[was.k].a || 0) + 360) % 360, 'turned to face the way the room’s own did');
    assert.ok(K('ofeFits')(J.rooms.oval, J.cat.s_velvet, q.x, q.y, q.a), 'inside the walls');
  }
  assert.equal(O.hist.length, 1, 'one step to undo');
  const out = K('ofeOut')(n);
  assert.ok(out.d && out.d.p.filter(q => q[0] === 's_velvet').length === sofas.length && out.dropped === 0);
  K('ofeSwap')('sofa', '');
  assert.equal(K('ofeOut')(n).d, null, 'the room’s own sofas back where they stood');
  K('ofeSwap')('carpet', 'c_persian');
  assert.equal(J.cat[O.d.p[0].k].role, 'carpet', 'carpets lie under everything else');
});

test('a set tried on before it is earned: one step to undo, saved without its pieces, taken off again', () => {
  const n = nation('oval'), O = edit(n);
  K('ofeSet')('tea');
  assert.equal(O.hist.length, 1, 'the whole set is one step');
  assert.equal(O.d.f, 'tatami'); assert.equal(O.d.wp, 'shoji'); assert.equal(O.d.wc, 'cedar');
  for (const k of ['c_raked', 's_zabuton', 'd_lacquer', 'l_andon', 'm_bonsai']) assert.ok(O.d.p.some(q => q.k === k), k);
  const R = J.rooms.oval;
  for (const q of O.d.p.filter(q => J.cat[q.k])) assert.ok(K('ofeFits')(R, J.cat[q.k], q.x, q.y, q.a), `${q.k} inside the walls`);
  const out = K('ofeOut')(n);
  assert.ok(out.dropped >= 8, 'the locked pieces counted');
  const keep = out.d ? out.d.p.map(q => q[0]) : [];
  assert.ok(!keep.some(k => J.cat[k] && J.cat[k].lock), 'nothing locked saved');
  assert.ok(!out.d || (!out.d.f && !out.d.wp), 'nor its floor or paper');
  K('ofeTakeOff')();
  assert.ok(!O.d.p.some(q => J.cat[q.k] && J.cat[q.k].lock) && !O.d.f && !O.d.wp && O.d.wc !== 'cedar', 'taken off');
  assert.ok(O.d.p.some(q => q.k === 'ov_desk'), 'the room’s own desk is back');
  const m = nation('oval', { 'dip-pax': Date.now() }), P = edit(m);
  K('ofeSet')('tea');
  const o2 = K('ofeOut')(m);
  assert.equal(o2.dropped, 0); assert.equal(o2.d.f, 'tatami'); assert.ok(o2.d.p.some(q => q[0] === 'm_bonsai'), 'earned: it all stays');
  assert.equal(P.on, true);
});

test('the walls hold the pieces in: a piece dragged out comes back inside', () => {
  for (const r of ROOMS) {
    const R = J.rooms[r], n = nation(r); edit(n);
    for (const k of ['s_velvet', 'd_partners', 'm_piano']) {
      const f = K('ofeClamp')(k, -400, 1400, 45);
      assert.ok(f.hit && K('ofeFits')(R, J.cat[k], f.x, f.y, 45), `${r}: ${k} pulled back inside`);
    }
    const d = R.pieces.find(p => p.role === 'desk'), c = K('ofeClamp')(d.id, d.x, d.y, 0);
    assert.ok(Math.hypot(c.x - d.x, c.y - d.y) < 200, `${r}: its own desk stays near its place`);
  }
});

test('the editor saves through the nation, and says when locked pieces stay behind', () => {
  ctx.saved.length = 0; ctx.toasts.length = 0;
  const n = nation('board'), O = edit(n);
  K('ofeSwap')('desk', 'd_oak'); K('ofeSet')('bank');
  K('ofeSave')();
  const m = ctx.saved.at(-1);
  assert.ok(m && m.ofc.d && m.ofc.d.r === 'board', 'saved as the nation’s own');
  assert.ok(m.ofc.d.p.some(q => q[0] === 'd_oak'), 'the banker’s desk not earned: the oak desk it replaced is kept');
  assert.ok(!m.ofc.d.p.some(q => J.cat[q[0]] && J.cat[q[0]].lock));
  assert.match(ctx.toasts.at(-1), /^Saved, without the \d+ locked pieces\.$/);
  assert.equal(O.saved, JSON.stringify(m.ofc.d));
});

/* the six achievements: their conditions, over stubs for what they read */
test('the six achievements ask for a run of play in one part of the game each', () => {
  const now = Date.now(), A = {}, W = { ty: [], wars: {}, peace: {}, del: 0, mine: 0, h6: 0 };
  const c2 = vm.createContext({
    DAY, Infinity, S: { nation: null }, esc: s => String(s), myId: () => 'me', OFC_ROOMS: K('OFC_ROOMS'), ofcGo: r => 'office',
    achP: (l, ok) => [l, !!ok], achM: (x, k, f) => f(), achParts(c, id, t, n, d, parts, o) { A[id] = { c, t, parts, o }; },
    achCard: q => `<article><div class="ach-main"><h3>${q.a.id}</h3></div></article>`,
    aTyLive: () => W.ty, allNations: () => [{ id: 'me' }, { id: 'b' }],
    pairWar: (a, b) => W.wars[b] ? { war: true } : W.peace[b] ? { war: false, peaceAt: W.peace[b] } : { war: false },
    aT: (x, k) => ({ 'asm:del': W.del, 'asm:mine': W.mine, 'ds:h6': W.h6, 'ds:h7': 0 })[k] || 0,
    achMc: () => ({}), mcReveal: () => Array.from({ length: 160 }, (_, i) => (i < 85 ? 2 : 0)),
    spMileHit: (n, w, i) => !!(n.sp && n.sp[w] && n.sp[w].ml && n.sp[w].ml[i]),
    aInfra: () => 1, jvList: () => [], jvLive: () => false,
    mwOnShow: () => new Array(12), collSetsDone: () => 10, aMw: () => ({ yr: 29 }),
    cuMembers: () => ['a', 'b', 'c'], aDeals: () => 8, cuAlbOf: () => Object.fromEntries(Array.from({ length: 15 }, (_, i) => ['n' + i, 1])),
  });
  vm.runInContext(cut('/* ── the six offices earned', "\nfor(const [k,v] of Object.entries({'Redecorate'").replace(/^const /gm, 'var '), c2);
  assert.deepEqual(Object.keys(A).sort(), Object.values(K('OFC_SETS')).sort());
  for (const [id, a] of Object.entries(A)) assert.ok(a.o.ofs && K('OFC_SETS')[a.o.ofs] === id, `${id} opens its set`);
  assert.equal(A['sp-two'].t, 'x', 'Two Worlds is Prismatic'); assert.ok(['dip-pax', 'ds-seas', 'asm-senate', 'mus-wonder', 'eco-hard'].every(k => A[k].t === 'p'));
  const x = (n = {}) => ({ id: 'me', me: true, now, n: Object.assign({ cities: [] }, n) }), ok = (id, X) => Array.from(A[id].parts(X), p => p[1]);
  W.ty = [{ at: now - 90 * DAY }, { at: now - 70 * DAY }, { at: now - 61 * DAY }];
  assert.deepEqual(ok('dip-pax', x()), [true, true]);
  assert.match(A['dip-pax'].parts(x())[0][0], /now 61 days/);
  W.ty[2].at = now - 20 * DAY; assert.deepEqual(ok('dip-pax', x()), [false, true], 'the third treaty is too new');
  W.ty[2].at = now - 61 * DAY; W.peace.b = now - 30 * DAY; assert.deepEqual(ok('dip-pax', x()), [true, false], 'a war ended a month ago');
  W.peace = {}; W.wars.b = 1; assert.deepEqual(ok('dip-pax', x()), [true, false], 'a war going on');
  W.wars = {}; assert.deepEqual(ok('dip-pax', x({ wrp: [{ t1: now - 10 * DAY }] })), [true, false], 'a war report ten days old');
  assert.deepEqual(ok('sp-two', x({ sp: { moon: { ml: [1, 1] }, mars: { ml: [1] } } })), [true, false, true], 'Mars has a million, not ten');
  const city = k => ({ b: k ? [{ k, d: now - 1 }] : [] });
  assert.deepEqual(ok('ds-seas', x({ cities: [...Array(8)].map(() => city('harbour')) })), [true, true, false], 'no haul from a Grand Port yet');
  W.h6 = 1; assert.deepEqual(ok('ds-seas', x({ cities: [...Array(7)].map(() => city('harbour')).concat([city('farm')]) })), [false, true, true], 'seven Harbours');
  W.del = 1; W.mine = 9; assert.deepEqual(ok('asm-senate', x()), [true, false]); W.mine = 10; assert.deepEqual(ok('asm-senate', x()), [true, true]);
  assert.deepEqual(ok('mus-wonder', x()), [true, true, false], '29 days first');
  assert.deepEqual(ok('eco-hard', x()), [true, true, true]);
  const card = vm.runInContext('achCard', c2)({ a: { id: 'eco-hard', ofs: 'bank' }, on: false }, { me: false });
  assert.match(card, /<p class="ach-rw">Unlocks: The Banking Hall, a complete office to furnish in Redecorate\.<\/p><\/div><\/article>$/);
});
