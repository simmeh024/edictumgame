// A nation's divisions kept while its own land is as it was (prvState, prvKeep; game/parts/js/0380, 29 December 2026). Any
// change of land in the region makes a new land map, and every nation's divisions, borders and sea links were then worked
// out again: 0.4 s in a region of a hundred nations, seconds on a phone. Here hundreds of changes are made to a small
// region, and what is kept must be what is worked out from nothing. And one tap on the World map asks each question once.
//   node --test test/province-keep.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); const j = html.indexOf(b, i + a.length); assert.ok(j > i, 'missing ' + b); return html.slice(i, j); };
const line = a => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); return html.slice(i, html.indexOf('\n', i)); };
const SRC = [line('function hexDist(a,b)'), cut('function landPatches(T,j)', '/* the hexes held for a trip'), html.match(/const PRV_CREDITS=3;\n[^\n]*\n[^\n]*\n[^\n]*/)[0], line('const PRV_MAXL='), line('function prvOnRec('), line('const prvMax='),
  cut('/* ── sea links: a short crossing counts as touching ──', '/* ── people: each city')].join('\n');

/* 60 × 30 hexes: two islands and a channel between them, six nations */
const COLS = 60, ROWS = 30, N = COLS * ROWS, at = (r, c) => r * COLS + c;
function region(seed) {
  let s = seed; const rnd = k => (s = s * 48271 % 2147483647) % k;
  const nbr = new Int32Array(N * 6).fill(-1), T = new Uint8Array(N), cx = new Float32Array(N), cy = new Float32Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = at(r, c), o = r & 1; [[0, 1], [1, o], [1, o - 1], [0, -1], [-1, o - 1], [-1, o]].forEach(([dr, dc], j) => { const rr = r + dr; if (rr >= 0 && rr < ROWS) nbr[k * 6 + j] = at(rr, (c + dc + COLS) % COLS); });
    cx[k] = c * 10 + (o ? 5 : 0); cy[k] = r * 8.66; T[k] = r > 2 && r < 27 && (c > 2 && c < 27 || c > 30 && c < 56) ? 2 : 0; }
  const own = new Int32Array(N).fill(-1), ids = [...'abcdef'], built = [];
  const nat = (id, r, c) => ({ id, cap: at(r, c), n: { infra: [], prov: { on: 1, l: [{ id: 1, s: at(r, c), nm: id + '1' }, { id: 2, s: at(r + 2, c + 2), nm: id + '2' }] } } });
  let list = [nat('a', 6, 8), nat('b', 6, 20), nat('c', 20, 8), nat('d', 20, 20), nat('e', 8, 40), nat('f', 20, 48)]; list[5].npc = true; delete list[5].n.prov;
  const owner = new Map(); list.forEach(x => { const r = Math.floor(x.cap / COLS), c = x.cap % COLS; for (let a = -4; a <= 4; a++) for (let b = -5; b <= 5; b++) if (T[at(r + a, c + b)] >= 2) owner.set(at(r + a, c + b), x.id); });
  const ctx = vm.createContext({ MAP: { N, COLS, ROWS, W: COLS * 10, H: ROWS * 8.66, nbr, T, cx, cy }, DAY: 864e5, REG: { id: 'r1' }, RECL: { sig: '' }, HCX: [1, 0, -1, -1, 0, 1], HCY: [0, 1, 1, 0, -1, -1], HEX_R: 5, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), cityList: () => [], territory: () => null, myId: () => 'a', PRV: { memo: { T: null, k: '', v: null }, side: new Map() }, Date, console });
  vm.runInContext(SRC + '\nprvBuild=(f=>function(T,i){BUILT.push(T.list[i].id);return f.apply(this,arguments);})(prvBuild);\nthis.X={prvState,prvAnyOn};', Object.assign(ctx, { BUILT: built }));
  /* a land map as territory() makes one: new after every change */
  const land = () => { const o = new Int32Array(N).fill(-1), at = new Map(list.map((x, i) => [x.id, i])); for (const [c, id] of owner) if (at.has(id)) o[c] = at.get(id); return { owner: o, list, byId: Object.fromEntries(at) }; };
  const see = st => JSON.stringify([[...st.pv], st.all.map(p => [p.o, p.gi, p.id, p.nm, p.seat, p.src, p.cells, p.dorm, p.cap, p.adj, p.tint, p.label, p.q.nm]), [...st.nats].map(([i, x]) => [i, x.i, x.id, x.base, x.held, x.max, x.cells, [...x.seg], x.prov.map(p => p.gi), [...x.byId].map(([k, p]) => [k, p.gi]), x.act.map(p => p.gi), x.capP && x.capP.gi, x.P === list[i].n.prov, x.pv === st.pv, x.prov.every(p => st.all[p.gi] === p && x.byId.get(p.id) === p)])]);
  return { rnd, ctx, X: ctx.X, built, land, see, owner, T, ids, get list() { return list; }, set list(v) { list = v; } };
}
const fresh = (R, T) => { const PRV = R.ctx.PRV, m = PRV.memo; PRV.memo = { T: null, k: '', v: null }; const v = R.see(R.X.prvState(T)); PRV.memo = m; return v; };

test('after hundreds of changes to the land, the records and the list of nations, what is kept is what is worked out anew', () => {
  for (const seed of [11, 4242, 90210]) {
    const R = region(seed), { rnd } = R; R.X.prvState(R.land()); let kept = 0, all = 0; const clone = x => JSON.parse(JSON.stringify(x));
    for (let k = 0; k < 160; k++) {
      const x = R.list[rnd(R.list.length)], cells = [...R.owner].filter(e => e[1] === x.id).map(e => e[0]), c = cells[rnd(cells.length)], edit = f => { R.list = R.list.map(y => y === x ? (y = { ...y, n: clone(y.n) }, f(y), y) : y); };
      const what = rnd(12);
      if (what < 4) { const v = R.ctx.MAP.nbr[c * 6 + rnd(6)]; if (v >= 0 && R.T[v] >= 2 && !R.list.some(y => y.cap === v)) R.owner.set(v, x.id); }
      else if (what === 4) { if (cells.length > 30 && c !== x.cap) R.owner.delete(c); }
      else if (what === 5 && !x.npc) edit(y => { y.n.prov.l.push({ id: 10 + k, s: c, nm: 'new ' + k }); });
      else if (what === 6 && !x.npc) edit(y => { if (y.n.prov.l.length > 1) y.n.prov.l.pop(); });
      else if (what === 7 && !x.npc) edit(y => { (y.n.prov.x = y.n.prov.x || {})[c] = y.n.prov.l[0].id; });
      else if (what === 8 && !x.npc) edit(y => { y.n.prov.l[0].nm = 'renamed ' + k; });
      else if (what === 9) { if (R.T[c] >= 2) edit(y => { y.cap = c; }); }
      else if (what === 10) { if (rnd(3) === 0) { const y = R.list[0]; R.list = R.list.slice(1).concat(y); } else edit(y => { y.n.infra.push({ k: 'tunnel', reg: 'r1', d: 1, a: c, b: cells[rnd(cells.length)] }); }); }
      else { const w = at(3 + rnd(24), 27 + rnd(4)); R.T[w] = 2; R.ctx.RECL.sig += w + ';'; R.owner.set(w, x.id); }
      const T = R.land(); R.built.length = 0; const st = R.X.prvState(T), n = st.nats.size, b = R.built.length; assert.equal(R.see(st), fresh(R, T), `seed ${seed}, step ${k}, change ${what}`); all += n; kept += n - b;
      if (what < 5) assert.ok(b <= 2, 'one hex changes hands: at most its two nations, not ' + b);
    }
    assert.ok(kept > all * 0.6, `${kept} of ${all} kept`);
  }
});

test('the same number of hexes is not the same land, and a tunnel or land won from a strait changes who are neighbours', () => {
  /* nation a: three divisions in a row on the west island and a fourth across the channel */
  const start = () => { const R = region(3), x = R.list[0]; R.owner.clear(); for (let r = 5; r < 9; r++) { for (let c = 6; c < 27; c++) R.owner.set(at(r, c), 'a'); for (let c = 31; c < 34; c++) R.owner.set(at(r, c), 'a'); }
    x.n.prov.l = [[1, 6, 8], [2, 6, 16], [3, 6, 24], [4, 6, 32]].map(([id, r, c]) => ({ id, s: at(r, c), nm: 'a' + id })); R.list = [x]; const T = R.land(); return { R, T, st: R.X.prvState(T) }; };
  const after = (R, st, why) => { const T = R.land(), was = R.see(st), b = R.X.prvState(T); assert.equal(R.see(b), fresh(R, T), why); assert.notEqual(R.see(b), was, why + ': it does change something'); return b.all.map(p => p.adj.map(j => b.all[j].id)); };
  { const { R, st } = start(); assert.deepEqual(JSON.parse(JSON.stringify(st.all.map(p => p.adj.map(j => st.all[j].id)))), [[2], [1, 3], [2, 4], [3]], 'a row, the last across the water'); R.owner.delete(at(5, 6)); R.owner.set(at(9, 20), 'a'); after(R, st, 'one hex for another'); }
  { const { R, st } = start(); R.list = [{ ...R.list[0], n: { ...R.list[0].n, infra: [{ k: 'tunnel', reg: 'r1', d: 1, a: at(7, 7), b: at(7, 32) }] } }]; assert.ok(after(R, st, 'a tunnel')[0].includes(4)); }
  { const { R, st } = start(); for (let r = 0; r < ROWS; r++) for (const c of [28, 29]) R.T[at(r, c)] = 2; R.ctx.RECL.sig = 'won'; assert.ok(!after(R, st, 'land won from the strait')[2].includes(4)); }
});

test('the state before is left as it was, and a new name shows without new borders', () => {
  const R = region(7), T1 = R.land(), a = R.X.prvState(T1), was = R.see(a); R.owner.delete([...R.owner.keys()].find(c => !R.list.some(x => x.cap === c)));
  R.list = R.list.slice(1).concat({ ...R.list[0], n: JSON.parse(JSON.stringify(R.list[0].n)) }); R.list.at(-1).n.prov.l[1].nm = 'Highmoor'; const l = R.list; R.built.length = 0;
  const b = R.X.prvState(R.land()); assert.ok(b.all.some(p => p.nm === 'Highmoor' && p.q.nm === 'Highmoor')); assert.ok(R.built.length <= 1, String(R.built)); R.list = T1.list; assert.equal(R.see(a), was, 'someone may still hold it'); R.list = l; assert.notEqual(a.pv, b.pv);
  assert.equal(R.X.prvState(b.T), b, 'and the same land gives the same answer');
});

test('made ahead in idle moments, a nation at a time, the divisions are those worked out at once, also when the land changes on the way', () => {
  for (const seed of [21, 777, 5150]) {
    const R = region(seed), { ctx, built } = R; let T = R.land(), t = 0; ctx.territory = () => T; ctx.performance = { now: () => (t += 10) };
    /* 10 ms go by at every look at the clock, so 6 ms are over after the first nation */
    let steps = 0; while (!ctx.prvAheadStep(6)) steps++; assert.deepEqual([steps, built.length], [4, 5], 'five nations have divisions, each made in a step of its own'); built.length = 0;
    /* a hex changes hands before anyone asks: that nation is made again, the others are taken over */
    const x = R.list[1], c = [...R.owner].find(([k, id]) => id === x.id && k !== x.cap && !x.n.prov.l.some(q => q.s === k))[0]; R.owner.delete(c); T = R.land();
    if (seed === 777) { assert.equal(ctx.prvAheadStep(6), true); assert.deepEqual(built.splice(0), [x.id], 'looked over again: only that one'); }
    const st = R.X.prvState(T); assert.deepEqual(built.splice(0), seed === 777 ? [] : [x.id]); assert.equal(R.see(st), fresh(R, T)); assert.equal(ctx.PRV.ahead, null, 'and nothing is kept twice');
    built.length = 0; assert.equal(ctx.prvAheadStep(6), true); assert.equal(built.length, 0, 'once a map has asked, there is nothing to do ahead');
  }
});

test('nothing is worked out for a map that shows no provinces', () => {
  const R = region(5), T = R.land(); assert.equal(R.X.prvAnyOn(T), true); assert.equal(R.built.length, 0); assert.equal(R.X.prvAnyOn({ list: T.list.filter(x => x.npc) }), false);
  const key = line("MAP_LEGEND.push(()=>{try{return lensKey()!=='prov'"); assert.match(key, /prvAnyOn\(territory\(\)\)/); assert.doesNotMatch(key, /prvState/);
  /* the two layers of the World map look at the zoom first */
  const part = cut('const PRV_ZB=', "/* the Provinces lens:"), asked = [], layers = [], ctx = vm.createContext({ MAP_LAYERS: layers, MAP_LEGEND: [], lensKey: () => ctx.lens || '', prvState: () => { asked.push(1); return { nats: new Map() }; }, HEX_W: 10 }); vm.runInContext(part, ctx);
  const draw = (stage, kind, s) => { asked.length = 0; layers.find(L => L.stage === stage).draw({ kind, s, g: {}, T: {}, col: {} }); return asked.length; };
  assert.deepEqual([draw('land', 'main', 0.5), draw('top', 'main', 0.5), draw('top', 'main', 1.1)], [0, 0, 0]); assert.deepEqual([draw('land', 'main', 0.8), draw('top', 'main', 1.3), draw('land', 'prov', 0.1), draw('top', 'prov', 0.1)], [1, 1, 1, 1]);
  ctx.lens = 'prov'; assert.equal(draw('land', 'main', 0.1), 1, 'the Provinces lens has them at every zoom');
});

test('a tap on the World map is one pass: each question once; on the founding map, which moves the draft, none is kept', () => {
  const i = html.lastIndexOf('mapClick=(f=>function(cv'), wrap = html.slice(i, html.indexOf('\n', i)); assert.match(wrap, /passRun/, 'the last wrapper, round all the others');
  const ctx = vm.createContext({ S: { nation: {}, world: {} }, HIDN: { w: {} } }); let made = 0; ctx.ask = () => { made++; return made; };
  vm.runInContext(cut('const PASS={d:0', 'const terrCache=') + '\nvar mapClick=function(cv,cell,ev){return [passGet("terr","",ask),passGet("terr","",ask),this===undefined||!!this,cell,ev];};\n' + wrap + '\nthis.X={mapClick,passRun,PASS};', ctx);
  const tap = kind => { made = 0; return [ctx.X.mapClick(kind ? { dataset: { map: kind } } : null, 7, 'ev').slice(3), made]; };
  assert.deepEqual(JSON.parse(JSON.stringify([tap('main'), tap('found'), tap('visit'), tap(null)])), [[[7, 'ev'], 1], [[7, 'ev'], 2], [[7, 'ev'], 2], [[7, 'ev'], 2]]); assert.equal(ctx.X.PASS.m, null, 'and nothing is kept after it');
});
