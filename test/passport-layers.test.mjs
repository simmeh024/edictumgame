// The passport a nation lays out itself (31 December 2026, game/parts/js/2026-12-31-passport-layers.js, docs/customise.md):
// the pieces of a cover and of a stamp, the security print, the colours and the versions. Other players' records are read
// through the same code, so what is not a piece, a colour or a print must come to nothing, and what a nation does not hold
// must not show.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const line = name => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); return src.slice(i, src.indexOf('\n', i)); };
const KINDS = { 'pf-gold': 'ppfoil', 'pf-silver': 'ppfoil', 'pf-blind': 'ppfoil', 'pi-violet': 'ppink', 'pi-red': 'ppink', 'pi-black': 'ppink', 'ps-circle': 'ppshape', 'ps-rect': 'ppshape', 'ps-longship': 'ppshape', 'pb-single': 'ppbord',
  'pe-arms': 'ppemb', 'c-star': 'charge', 'c-lion': 'charge', 'pk-globe': 'ppicon', 'pc-navy': 'ppcol', 'pt-cream': 'pptint', 'pt-night': 'pptint', 'px-leather': 'pptex', 'pg-waves': 'pppat', 'pfn-plex': 'ppfont' };

/* the part itself, with the stamp's own drawing and plain stand-ins for what it borrows; held: what the nation holds */
function world(held = Object.keys(KINDS)) {
  const S = { nation: null }, commits = [];
  const ctx = vm.createContext({ console, S, held, commits, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), clone: x => JSON.parse(JSON.stringify(x)), commit: m => { S.nation = m; commits.push(m); }, DAY: 864e5,
    UNLOCKS: Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, { k, v: k === 'ppcol' ? '#1b2a4a' : undefined }])), PP_INK: { 'pi-violet': '#5b2a86', 'pi-red': '#b0262b', 'pi-black': '#262626' },
    achUnlockWords: u => u, rng: () => { let x = 7; return () => ((x = (x * 48271) % 2147483647) % 1000) / 1000; }, hash: s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), ppTitle: s => s, ppFont: () => ({ f: 'monospace', ls: 1, sz: 1, uc: 1 }), ppDevice: (id, c) => `<circle data-device="${id}" fill="${c}"/>`,
    czArt: () => 'art', tutArt: () => 'art', ppEmblem: (e, n, p, x, y, s) => `<g data-emblem="${e}" data-size="${s}"/>`, ppChip: () => '<g data-chip="1"/>', ppNameLines: n => ['THE KINGDOM OF', n.name.toUpperCase()],
    czHolds: (n, id) => n === 'x' || ctx.held.includes(id) || (n && n.cz && n.cz.u || []).includes(id) });
  vm.runInContext(`const cuHex=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v.toUpperCase():'';const PP_Q=v=>(+v).toFixed(1);let ppSeq=0;
    const czU=id=>UNLOCKS[id];const ppU=(id,k)=>{const u=czU(id);return !!u&&u.k===k;};const ppIcon=id=>typeof id==='string'&&!!czU(id)&&/^(charge|ppicon)$/.test(UNLOCKS[id].k);const ppEmb=id=>typeof id==='string'&&!!czU(id)&&/^(ppemb|charge|ppicon)$/.test(UNLOCKS[id].k);
    ${['czText', 'czEll', 'czCirc', 'czStarPts', 'ppMix', 'cuContrast'].map(line).join('\n')}
    ${cut('function ppFoil(f,id){', '/* the cover\'s material')}
    ${cut('function ppStampDate', '/* one stamp on its own')}
    let ppClean=d=>{if(!d||typeof d!=='object')return null;const o={};for(const k of ['c','g','s'])if(d[k])o[k]={col:'',lay:''};if(Number.isInteger(d.hs))o.hs=d.hs;const v={};for(const id of Object.keys(d.v||{}))v[id]=d.v[id].slice(0,10);o.v=v;return o;};
    let ppSnap=e=>({sh:e[3],bd:e[4],ink:e[5],ic:e[6],t1:e[7],t2:e[8],nm:e[0],fn:e[9]||''});
    let ppDefault=()=>({c:{col:'pc-navy',foil:'pf-gold',emb:'pe-arms'},g:{tint:'pt-cream',pat:'pg-waves'},s:{sh:'ps-circle',bd:'pb-single',ink:'pi-violet',ic:'c-star'}});
    let ppDesign=n=>{const d={c:{col:'pc-navy',foil:'pf-gold',emb:'pe-arms'},g:{tint:(n.pp&&n.pp.g&&n.pp.g.tint)||'pt-cream'},s:{sh:'ps-circle',ink:'pi-violet',ic:'c-star'}};return d;};
    ${cut('/* ───────── the passport a nation draws itself', '\n/* keep this design among the versions')}
    ${cut('function ppVersions(fn)', '\n')}
    this.T={PPL,pplFix,pplRead,pplText,pplFrom,pplDraw,pplCover,ppStampBody,ppMk,ppMkOf,ppEntry,ppMakes,ppGp,ppOwnPrint,ppTintOf,ppInkIs,ppClear,ppFoil,ppFoilTone,ppRgb,ppVersions,cuContrast,clean:d=>ppClean(d),snap:e=>ppSnap(e),design:n=>ppDesign(n),def:()=>ppDefault({})};`, ctx);
  return { T: ctx.T, S, ctx };
}
const { T } = world(), plain = x => JSON.parse(JSON.stringify(x));

test('pieces are written as text and read back the same', () => {
  const s = 'n150,122.5,30,0,0,,|e150,214,122,-15,0,pf-silver,c-star|t60,300,14,90,-40,,PER ASPERA, AD ASTRA|o150,210,190,0,110,own,14|l150,330,160,0,14,,';
  assert.equal(T.pplText(T.pplRead(s, 'c')), s);
  const st = 'n61,11,7.4,0,68,,|d61,38,7.2,0,0,2,1|e61,22,24,0,0,,c-lion|w61,60,6,0,-60,2,';
  assert.equal(T.pplText(T.pplRead(st, 's')), st);
});

test('what is no piece comes to nothing, and what is too much is cut off', () => {
  for (const bad of [null, 5, {}, [], '', 'x', 'n', 'n1,2', 'z150,122,30,0,0,,', 'nNaN,1,1,0,0,,', '<script>', 'x'.repeat(5000), 'c61,33,20,0,0,,']) assert.deepEqual(plain(T.pplRead(bad, 's')), [], String(bad).slice(0, 20));
  const L = T.pplRead('n-900,9999,9999,999,999,pf-nope,x|t10,10,14,0,0,,<b onclick=x>|e1,1,50,0,0,pi-red,ps-circle', 'c');
  assert.deepEqual(plain(L[0]), { k: 'n', x: 0, y: 420, s: 90, r: 180, b: 100, f: '', v: '' }, 'within the cover, no foil that is none');
  assert.equal(L[1].v, 'b onclick=x', 'no angle brackets'); assert.equal(L[2].v, '', 'a shape is no emblem: the cover’s own is there'); assert.equal(L[2].f, '');
  assert.equal(T.pplRead(Array(40).fill('l150,20,60,0,10,,').join('|'), 'c').length, 12, 'a dozen on a cover');
  assert.equal(T.pplRead(Array(40).fill('l60,20,60,0,10,,').join('|'), 's').length, 9, 'nine on a stamp');
  assert.equal(T.pplRead(Array(9).fill('e60,20,20,0,0,,c-star').join('|'), 's').length, 3, 'three symbols on a stamp');
  assert.equal(T.pplRead('n1,1,9,0,0,,|n2,2,9,0,0,,|d1,1,5,0,0,,|d2,2,5,0,0,,', 's').length, 2, 'the name and the date once');
});

test('a full stamp stays small in the passport of who collects it', () => {
  const full = T.pplText(T.pplRead(Array(3).fill('t100.5,60.5,12.5,-170,-100,2,ABCDEFGHIJKLMNOPQRSTUVWX').concat(Array(3).fill('e100.5,60.5,12.5,-170,0,2,pk-globe'), ['n1.5,1.5,9.5,-100,-100,2,', 'w1.5,1.5,9.5,-100,-100,2,', 'd1.5,1.5,9.5,-100,-100,2,1']).join('|'), 's'));
  assert.equal(full.split('|').length, 9); assert.ok(full.length < 420, `${full.length} characters`);
});

test('a ready layout becomes pieces that stand where they stood', () => {
  const n = { name: 'Vel' }, by = L => Object.fromEntries(L.map(l => [l.k, l]));
  for (const lay of ['classic', 'low', 'framed']) { const L = T.pplFrom('c', n, { lay, chip: 1 }), t = T.pplText(L); assert.equal(T.pplText(T.pplRead(t, 'c')), t, lay); for (const k of 'npwec') assert.ok(by(L)[k], `${lay}: ${k}`); }
  assert.equal(by(T.pplFrom('c', n, { lay: 'classic', chip: 1 })).e.y, 214); assert.equal(by(T.pplFrom('c', n, { lay: 'low', chip: 0 })).c, undefined, 'no chip, no piece for it');
  const r = by(T.pplFrom('s', n, { sh: 'ps-circle', bd: 'pb-single', ink: 'pi-violet', ic: 'c-star', nm: 'Vel' })), q = by(T.pplFrom('s', n, { sh: 'ps-rect', bd: 'pb-single', ink: 'pi-violet', ic: 'none', nm: 'Vel' }));
  assert.ok(r.n.b > 0 && r.w.b < 0, 'round a round stamp'); assert.equal(q.n.b, 0, 'straight on a square one'); assert.equal(q.e, undefined); assert.ok(r.d && q.d, 'with the date');
});

test('a stamp of the nation’s own: its words, devices and lines, two inks, its date in three ways, its wear', () => {
  const s = { sh: 'ps-circle', bd: 'pb-single', ink: 'pi-violet', i2: 'pi-red', nm: 'Vel', t2: 'ADMITTED', ic: 'c-star', L: 'n61,11,7,0,68,,|t61,45,6,0,0,2,VIA NORTH|d61,33,7,0,0,,1|e61,22,20,0,0,2,c-lion' }, t = Date.UTC(2026, 10, 11, 12);
  const h = T.ppStampBody(s, t, 'a', false);
  assert.doesNotMatch(h, /NaN|undefined|Infinity/); assert.match(h, /VEL/); assert.match(h, /VIA NORTH/); assert.match(h, />11\.11\.26</); assert.match(h, /data-device="c-lion" fill="#b0262b"/); assert.doesNotMatch(h, /ADMITTED/, 'only what was laid on it');
  assert.match(T.ppStampBody({ ...s, L: 'd61,33,7,0,0,,2' }, t, 'a', false), /NOV 2026/); assert.match(T.ppStampBody({ ...s, L: '' }, t, 'a', false), /ADMITTED/, 'none of its own: as before');
  const W = ['0', '', '2', '3'].map(wr => T.ppStampBody({ ...s, wr }, t, 'a', false)); assert.equal(new Set(W).size, 4, 'four kinds of wear');
  assert.equal(T.ppStampBody({ ...s, wr: '9' }, t, 'a', false), W[1], 'another is the everyday one');
  const ship = { ...s, sh: 'ps-longship' }; assert.equal(T.ppMakes('ps-longship'), false); assert.match(T.ppStampBody(ship, t, 'a', false), /ADMITTED/, 'a drawing keeps its own words');
});

test('a collected stamp keeps what was new about it, and a doctored one does not', () => {
  const s = { sh: 'ps-circle', bd: 'pb-single', ink: 'pi-violet', ic: 'c-star', t1: '', t2: 'ENTRY', fn: '', kc: '#123456', i2: 'pi-red', wr: '2', L: 'n61,11,7,0,68,2,' };
  const e = T.ppEntry('Vel', 'meridian', 1, s); assert.equal(e.length, 13); assert.equal(e[12], '#123456~pi-red~2~n61,11,7,0,68,2,');
  const o = T.clean({ v: { a: plain(e) } }); assert.deepEqual(plain(o.v.a), plain(e)); const q = T.snap(o.v.a); assert.deepEqual([q.kc, q.i2, q.wr, q.L], ['#123456', 'pi-red', '2', 'n61,11,7,0,68,2,']);
  assert.equal(T.ppEntry('Vel', '', 1, { sh: 'ps-circle', ink: 'pi-violet' }).length, 10, 'nothing new: as before');
  assert.equal(T.ppEntry('Vel', '', 1, { sh: 'ps-longship', ink: 'pi-violet', L: s.L }).length, 10, 'no pieces on a drawing');
  for (const bad of ['"><script>', '#12~x~9~zzz', { a: 1 }, 'red~url(x)~~', 'x'.repeat(4000)]) assert.equal(T.clean({ v: { a: [...plain(e).slice(0, 12), bad] } }).v.a.length, 10, String(bad).slice(0, 20));
  assert.equal(T.snap(['Vel', '', 1, 'ps-circle', 'pb-single', 'pi-red', '', '', '', '']).L, undefined);
});

test('own colours are drawn only when they are colours, and only for who earned them', () => {
  const pp = { c: { cc: '#ABCDEF', fc: '#445566' }, g: { tc: '#aabbcc', tint: 'pt-night' }, s: { kc: '#112233', i2: '#445566' } }, n = { cz: { u: ['pp-mix'] }, pp };
  const d = T.design(n); assert.deepEqual([d.c.cc, d.c.fc, d.g.tc, d.s.kc, d.s.i2], ['#abcdef', '#445566', '#aabbcc', '#112233', '#445566']); assert.equal(d.g.tint, 'pt-cream', 'own paper is never a night page');
  const x = T.design({ cz: { u: [] }, pp }); assert.deepEqual([x.c.cc, x.c.fc, x.g.tc, x.s.kc, x.s.i2], ['', '', '', '', '']); assert.equal(x.g.tint, 'pt-night');
  const c = T.clean({ c: { cc: 'red"/>', fc: 'url(#x)' }, g: { tc: '#12345' }, s: { kc: 7, i2: 'ps-circle' } }); assert.deepEqual([c.c.cc, c.c.fc, c.g.tc, c.s.kc, c.s.i2], [undefined, undefined, undefined, undefined, undefined]);
});

test('a piece whose foil or emblem the nation does not hold wears the cover’s', () => {
  const { T: U } = world(['c-star']), d = U.design({ cz: { u: [] }, pp: { c: { L: 'e150,214,100,0,0,pf-silver,c-lion|e150,100,50,0,0,,c-star|l150,20,90,0,10,own,', fc: '#445566' }, s: { L: 'e61,33,20,0,0,,c-lion' } } });
  assert.equal(d.c.L, 'e150,214,100,0,0,,|e150,100,50,0,0,,c-star|l150,20,90,0,10,,'); assert.equal(d.s.L, 'e61,33,20,0,0,,');
});

test('whatever is picked, what is printed can be read', () => {
  for (let i = 0; i < 64; i++) {
    const h = '#' + [i & 3, i >> 2 & 3, i >> 4 & 3].map(x => (x * 85).toString(16).padStart(2, '0')).join(''), [bg, ink] = T.ppTintOf(h);
    assert.match(bg, /^#[0-9a-f]{6}$/); assert.match(ink, /^#[0-9a-f]{6}$/); assert.ok(T.cuContrast(bg, '#4d4a40') >= 4.5, `text on paper ${h}`);
    assert.ok(T.cuContrast(T.ppInkIs(h, false), '#f6f0df') >= 2.9, `ink ${h} on a light page`); assert.ok(T.cuContrast(T.ppInkIs(h, true), '#1d2433') >= 3.3, `ink ${h} on a night page`);
  }
  assert.equal(T.ppTintOf('#e6f2ea')[0], '#e6f2ea', 'a light paper is left as it is'); assert.equal(T.ppInkIs('#5b2a86', false), '#5b2a86');
  assert.match(T.ppFoil('#336699', 'x')[0], /#336699/); assert.equal(T.ppFoilTone('pf-blind'), ''); assert.match(T.ppFoilTone('pf-gold'), /^#[0-9a-f]{6}$/);
});

test('the pages’ own print: five numbers within their bounds, drawn without a flaw', () => {
  assert.deepEqual(plain(T.ppGp('7,.6,3,.6,0')), [7, .6, 3, .6, 0]); assert.deepEqual(plain(T.ppGp('99,9,99,9,9')), [18, 1, 8, 1.6, 2]);
  for (const bad of ['', null, 7, '7,.6,3', '7,.6,3,.6,0,1', '7,x,3,.6,0', '1.2.3,1,1,1,1', '"><b>']) assert.equal(T.ppGp(bad), null, String(bad));
  for (const g of ['3,.1,1,.2,0', '18,1,8,1.6,1', '9,.5,4,.7,2']) { const h = T.ppOwnPrint(g, '#94bfa3'); assert.doesNotMatch(h, /NaN|undefined|Infinity/); assert.equal((h.match(/<path/g) || []).length, 1, 'drawn once, used often'); assert.ok(h.length < 60000, `${g}: ${h.length}`); }
  assert.equal(T.ppOwnPrint('nonsense', '#000'), '');
});

test('versions: six are kept, by name, each cleaned as a design; and six that were issued before', () => {
  const v = i => ({ nm: `V<${i}>`, t: i, c: { cc: '#112233', bad: 1 }, g: {}, s: {}, junk: 'x' }), o = T.clean({ dv: Array.from({ length: 9 }, (_, i) => v(i)).concat([null, 5, { nm: 'no design' }]), dh: Array.from({ length: 9 }, (_, i) => v(i)) });
  assert.equal(o.dv.length, 6); assert.equal(o.dv[5].nm, 'V8'); assert.equal(o.dv[0].c.cc, '#112233'); assert.equal(o.dv[0].junk, undefined); assert.equal(o.dh.length, 6); assert.equal(o.dh[0].nm, undefined);
  assert.equal(T.clean({ dv: 'x', dh: {} }).dv, undefined);
  const W = world(); W.S.nation = { name: 'Vel', pp: {} }; W.T.ppVersions(L => L.concat({ nm: 'One', t: 1, c: {}, g: {}, s: {} })); assert.equal(W.S.nation.pp.dv.length, 1); W.T.ppVersions(() => []); assert.equal(W.S.nation.pp.dv, undefined);
});

test('nobody else reads the versions, and an older page cannot drop any of it', () => {
  const shim = cutFile('src/shim.js'); assert.match(shim, /NX_PP = \{ v: 1, p: 1, l: 1, dv: 1, dh: 1 \}/); assert.ok(Number(src.match(/\nconst SAVE_BV=(\d+);/)[1]) >= 12);
});
import fs from 'node:fs';
function cutFile(f) { return fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'); }
