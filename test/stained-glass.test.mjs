// The Stained Glass Pack (30 December 2026): thirty-five pieces in glass and lead for €1.99, permanent, offered once its Paddle
// price is set. Its catalogue entry; each piece registered, drawn and put in its place; the three backs it brings to the
// Par Pari cards; the thread, the sitter, the metal and the shape on the nation's money; the Chapel of Records
// (src/office/decor.json); the halo and the spectacles; and the panes and the jewelled lead on the land.
//   node --test test/stained-glass.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { PP_PACK_BACKS, ppPackBackSvg } from '../functions/parpari-core.js';
import { gameSource } from '../game/source.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.glasspack;
const mine = read('game/parts/js/2026-12-30-stained-glass.js'), art = read('game/lazy/vtart.js'), css = read('game/parts/css/2026-12-30-stained-glass.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'sh-quatrelight': 'shield', 'c-saintpending': 'charge', 'e-windowmoth': 'emblem', 'fp-rosewindow': 'fpat', 'f-rubycobalt': 'frame', 'p-grisaille': 'pattern', 'pn-glassspire': 'pin',
  'te-panes': 'territory', 'tb-jewellead': 'boundary', 'hx-opaline': 'mapcol', 'pl-eastwindow': 'poster', 't-semitransparent': 'title', 'cd-nave': 'card', 's-clear': 'stamp',
  'a-amethyst': 'accent', 'in-heldup': 'inscription', 'ps-windowseat': 'ppshape', 'm-donor': 'motto', 'lp-i-afternoon': 'paper', 'ls-vt-bullseye': 'seal', 'lg-vt-goodlight': 'sign', 'lm-riverdawn': 'postmark',
  'rp-rosespecs': 'portrait', 'rp-halo': 'portrait', 'cn-rosace': 'cunote', 'cx-glassthread': 'custrip', 'cv-patron': 'cupor', 'cm-goldruby': 'cumetal', 'cs-lancet': 'cushape', 'np-leadlight': 'plate',
  'mo-earthlight': 'dome', 'pb-tortoisehare': 'ppback', 'pb-mothlamp': 'ppback', 'pb-peacock': 'ppback', 'of-chapel': 'office' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-glassmitre', 'rp-cope'];

test('the catalogue: €1.99 once, giftable, thirty-seven pieces, no window of its own', () => {
  assert.equal(P.name, 'Stained Glass Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 199);
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set'); assert.ok(!P.from && !P.until, 'it stays in the Shop');
  assert.deepEqual([...P.grants].sort(), [...Object.keys(KINDS), ...LATER].sort()); assert.equal(P.grants.length, 37); assert.equal(new Set(Object.values(KINDS)).size, 32, 'a piece for every kind but the anthem, two for the portrait and three backs');
  for (const [p, Q] of Object.entries(C)) if (p !== 'glasspack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, told about on the pack’s page, and the pack known everywhere', () => {
  const block = cut('/* the Stained Glass Pack (30 December', "add(id,k,n,'glasspack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};');
  for (const id of Object.keys(KINDS).filter(id => !['t-semitransparent'].includes(id))) /* an epithet says its own */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  for (const w of ["if(shopOwns('glasspack'))out.push(...SHOP_IDS.glasspack);", "p==='glasspack'?shopVtWorn(n,c):", "glasspack:'the Stained Glass Pack'", "glasspack:'Stained Glass Pack'"]) assert.ok(src.includes(w), w);
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'glasspack'/); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'banqpack','glasspack','signpack','pppass'\]/, 'a product joins at the end, so no index moves');
  /* a portrait for the banknotes and a second thread are sold for the first time: the Shop's page has a place, a word and a picture for them */
  assert.match(cut('const SHP_OF=', '};'), /cupor:'money'/); assert.match(cut('const SHP_KIND=', '};'), /cupor:'a portrait for your banknotes'/); assert.ok(src.includes("case 'cupor':return cuNoteSVG(") && src.includes("id==='cx-glassthread'?6:4"));
});

test('each piece is drawn: its hooks, its styles, and the painted pictures in a lazy page of their own', () => {
  for (const w of ["CZ_SHIELDS.quatrelight='Quatrefoil light'", 'CZ_CHB.saintpending', 'FG_PAT.rosewindow=', "CZ_FR['f-rubycobalt']=", "p!=='p-grisaille'", "CU_LOCK.pat.rosace='cn-rosace'", "CU_LOCK.met.goldruby='cm-goldruby'", "CU_LOCK.shape.lancet='cs-lancet'", "CU_LOCK.por.patron='cv-patron'", 'PST_LOOKS.eastwin={']) assert.ok(mine.includes(w), w);
  for (const w of ["case 'ps-windowseat':", "te==='te-panes'", "tb==='tb-jewellead'", "'pn-glassspire'"]) assert.ok(src.includes(w), w);
  for (const w of ['.hero.cd-nave{', '.shop-cm.cd-nave{', '.bub.lpx.lp-i-afternoon{', '.dm-wax.ls-vt-bullseye{', '.dm-pm.lm-riverdawn', '.np-leadlight', '[data-a="amethyst"]', '.mf-donor']) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css));
  assert.ok(/const \{[^}]*VTK[^}]*\} = G;/.test(art)); assert.ok(mine.includes('LZ_API.vtart=()=>({VTK'), 'the game lends it its tools');
  /* the poster, the entry stamp and the pane in the passport are drawn there too; the game keeps a hook that asks for them */
  for (const w of ['terrain(M) {', 'land(M, R) {', 'over(M, R) {', 'frame(g, W, H, L) {', 'wash(c, k) {', 'function seat(', 'heldn: () => held(', 'pst, seat, seatIn,']) assert.ok(art.includes(w), w);
  for (const w of ['p.frame(g,W,H,L)', 'p.wash(c,k)', 'm.seat(...a)', 'g[data-vts]']) assert.ok(mine.includes(w), w);
  assert.ok(!mine.includes('createLinearGradient'), 'no poster drawing in the game itself');
  assert.match(src, /const PK_VT=new Set\(\['scene:glasspack','dome:mo-earthlight','pin:pn-glassspire','card:nave','wax:bull','post:river'/);
  /* the lettered words come with the pictures: each path that waits for one names one the page has */
  const asked = [...new Set([...mine.matchAll(/vt(?:Word|Say)\('(\w+)'/g)].map(m => m[1]))]; assert.ok(['made', 'perfectly', 'clear', 'yours', 'good', 'held1', 'held2'].every(k => asked.includes(k)), asked.join());
  const says = Object.keys(vm.runInNewContext('(' + (art.match(/const SAY = (\{[^;]*\});/) || [])[1] + ')')); for (const k of [...asked, 'forty', 'saint', 'east']) assert.ok(says.includes(k), k);
  /* every picture the styles wait for is one the part hands over */
  const has = [...(mine.match(/el\.textContent=':root\{'\+\[.*?\.map\(\(\[v,k,id\]/) || [''])[0].matchAll(/'([a-z]+)'/g)].map(m => m[1]);
  for (const v of new Set([...css.matchAll(/var\(--vt-([a-z]+),/g)].map(m => m[1]))) assert.ok(has.includes(v), v);
  /* the part stays with the game, and says why: the cleaners of a save drop a piece they do not know */
  assert.match(mine, /^\/\*@eager: /);
});

test('three backs for the Par Pari cards, the same upside down', () => {
  for (const [k, nm] of [['tortoisehare', 'Tortoise and Hare'], ['mothlamp', 'The Moth and the Lamp'], ['peacock', 'The Peacock']]) {
    assert.equal(PP_PACK_BACKS[k], nm); assert.ok(src.includes(`['pb-${k}','ppback','${nm}']`), nm); const b = ppPackBackSvg(k);
    /* drawn by the module the server shares, with no id in it (two may stand side by side) */
    assert.ok(b.length > 3000 && b.length < 30000 && !/undefined|NaN|\bid=|url\(/.test(b), `${k}: ${b.length}`); for (const t of ['g', 'svg']) assert.equal((b.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (b.match(new RegExp(`</${t}>`, 'g')) || []).length, `${k} ${t}`);
  }
});

test('on the money: a thread of its own beside the hologram one, Saint Pending for a sitter, and both kept when a note is read back', () => {
  assert.match(src, /const CU_STRIPS=\{[^}]*6:'Glass Thread'\};/); assert.match(src, /strip:\{2:'cx-holo',3:'cx-gold',4:'cx-window',5:'cx-thread',6:'cx-glassthread'\}/); assert.ok(src.includes('if([0,1,2,3,4,5,6].includes(r.strip))'));
  const ctx = vm.createContext({ idcThread: (...a) => ['id', a.length], vtThread: (...a) => ['glass', ...a] }); vm.runInContext(cut('function cuThread(', '\n'), ctx);
  assert.deepEqual(J(ctx.cuThread(6, {}, 'i', 1, 13, 160, 0, 1)), ['glass', 1, 13, 160, 0]); assert.equal(ctx.cuThread(5, {}, 'i', 1, 13, 160, 0, 1)[0], 'id');
  assert.equal((src.match(/N\.strip>4\?(?:`<g transform="translate\(0 203\) rotate\(-90\)">\$\{)?cuThread\(N\.strip,/g) || []).length, 4, 'front, back, upright front and upright back'); assert.ok(!/N\.strip===5\?(?:`|idcThread)/.test(src), 'and none of them asks for 5 alone');
  assert.equal((src.match(/if\(sub\.k==='saint'\)\[art,ghost\]=vtPatron\(/g) || []).length, 2, 'the sitter on both ways up');
});

/* the glass on the land: a tile of irregular panes that meets itself on every side; the lead round it: one closed line round each part */
const part = (a, b) => { const i = mine.indexOf(a), j = mine.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return mine.slice(i, j); };
test('the panes repeat without a seam, and every pane is glass of one of five tones', () => {
  const ctx = vm.createContext({}); vm.runInContext('let czSeq=0;' + ['SGK', 'MDK', 'FWK'].map(k => { const t = gameSource(), i = t.indexOf(`const ${k}=(()=>{`), j = t.indexOf('\n})();', i); return t.slice(i, j + 6); }).join('\n') + '\n' + part('const VTK=(()=>{', 'LZ_API.vtart='), ctx);
  const f = vm.runInContext('(()=>{const {cells,scatter,area}=VTK,W=60,H=52,p=scatter(0,0,W,H,30,7,true);return {n:p.length,p:cells(0,0,W,H,p,[W,H])};})()', ctx); let a = 0;
  for (const c of f.p) { assert.ok(c.length >= 3); let s = 0; c.forEach((q, i) => { const r = c[(i + 1) % c.length]; s += q[0] * r[1] - r[0] * q[1]; }); a += Math.abs(s) / 2; }
  assert.ok(Math.abs(a - 60 * 52) < 1, `the panes fill the tile exactly once: ${a}`);
  const o = vm.runInContext(part('const vtPane=()=>', '\nconst VT_PL=') + '\nvtPane()', ctx); assert.deepEqual(Object.keys(o).sort(), ['d0', 'd1', 'ed', 'gl', 'l0', 'l1', 'l2']); for (const [k, v] of Object.entries(o)) assert.ok(v.length > 100 && !/NaN|undefined/.test(v), k);
});
test('the jewelled lead follows the border: one closed line round each part, its gems in whole turns of three', () => {
  const md = read('game/parts/js/2026-12-25-medieval-pack.js'), i = md.indexOf('function mdLoops('), j = md.indexOf('\n}\n', i) + 2, ctx = vm.createContext({ VTK: { q: v => Math.round(v * 100) / 100 } });
  vm.runInContext(md.slice(i, j), ctx); vm.runInContext(part('function vtLead(', '\n}\n') + '\n}', ctx);
  const hex = (x, y) => [...Array(6)].map((_, i) => { const p = k => [x + 10 * Math.cos((60 * k - 90) * Math.PI / 180), y + 10 * Math.sin((60 * k - 90) * Math.PI / 180)]; return [...p(i), ...p(i + 1)]; });
  const w = 10 * Math.sqrt(3), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .1, A = hex(0, 0), B = hex(w, 0), out = [...A, ...B].filter(s => ![...A, ...B].some(t => near([s[0], s[1]], [t[2], t[3]]) && near([s[2], s[3]], [t[0], t[1]])));
  const one = ctx.vtLead(hex(0, 0)), two = ctx.vtLead(out), three = ctx.vtLead([...out, ...hex(200, 0)]); assert.deepEqual([one, two, three].map(l => l.length), [1, 1, 2]);
  for (const l of [...one, ...two, ...three]) { assert.ok(l.d.endsWith('Z') && !/NaN|undefined/.test(l.d)); assert.equal(l.n % 6, 0); assert.ok(l.u > 3.5 && l.u < 11, `a gem about every five units: ${l.u}`); }
  assert.ok(two[0].n > one[0].n, 'a longer border, more gems');
});

/* ── the Chapel of Records ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8'));
const SET = { floor: 'vtflags', paper: 'vtlights', paint: 'vtstone', carpet: 'c_vtrunner', sofa: 's_vtstall', desk: 'd_vtglazier', lamp: 'l_vtcandle' }, SIG = 'm_vttort';
const MORE = ['c_vtrose', 'm_vtpew', 'm_vtfont', 'm_vtcandles', 'm_vtgrave', 'm_vtbroom'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Chapel of Records in the catalogue: eight parts and six loose pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === 'glasschapel'); assert.ok(s); assert.equal(s.name, 'The Chapel of Records'); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined);
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.equal(s.sig[0], SIG); assert.equal(s.seats, undefined, 'the sofas stay'); assert.ok(s.alt.length >= 4 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === 'The Chapel of Records' && o.lock === 'glasschapel', o && o.id);
  const F = webp('floor_vtflags.webp'), T = webp('th_floor_vtflags.webp'); assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(F.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 3); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => /^[a-z]_vt/.test(k)); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), SIG, ...MORE].sort());
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.lock === 'glasschapel' && c.set === 'The Chapel of Records' && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_vtglazier.lead, [0, -72, 0], 'the leader sits at the bench, in the stall');
  for (const id of ['l_vtcandle']) assert.ok(decor.cat[id].glow.every(g => g.length === 6 && hex(g[3])), `${id} lights the room`);
  /* the Shop's two pictures of the chapel */
  for (const [f, w] of [['vt_chapel', 1120], ['vt_chapel_s', 320]]) { const p = webp(f + '.webp'); assert.equal(p.w, w, f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the halo and the spectacles are pieces of the portrait, and the leader at the desk wears them too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8'));
  assert.ok(core.w.length >= 50 && core.x.length >= 37); for (const p of [core.w[49], core.x[36]]) assert.ok(p.length > 400 && !/NaN|undefined/.test(p), 'its picture from above');
  assert.ok(+(src.match(/w:num\(L\.w,0,(\d+)\)/) || [])[1] >= 50 && +(src.match(/x:num\(L\.x,0,(\d+)\)/) || [])[1] >= 37, 'the office takes them'); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 11, 'and an open game fetches the picture'); assert.ok(+(src.match(/OFC_DV='(\d+)'/) || [])[1] >= 13);
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-chapel' && !!n.own && c === n.cz, shopSells: p => sells && p === 'glasspack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true), ID = 'glasschapel', mineIn = x => /"(._)?vt(flags|lights|stone|runner|stall|glazier|candle|tort)/.test(JSON.stringify(x)); assert.equal(K('ofcHasSet')(nation('oval'), ID), false); assert.equal(K('ofcHasSet')(nation('oval', 1), ID), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, ID), false, 'never a computer nation’s');
  assert.equal(K('ofeEarn')(D.cat.d_vtglazier), 'Part of the Stained Glass Pack in the Shop');
  const all = [...Object.values(SET).slice(3), SIG], over = {};
  for (const r of Object.keys(D.rooms)) {
    const { ctx, K: K2, J: D2 } = editor(true), edit = n => { ctx.S.nation = n; const O = K2('OFE'); Object.assign(O, { on: true, d: K2('ofeFrom')(K2('ofcDecOf')(n) || K2('ofcDefault')(D2, n.ofc.r)), sel: -1, hist: [], fut: [] }); O.saved = JSON.stringify(K2('ofeOut')(n).d || null); return O; };
    const m = nation(r, 1), O = edit(m); K2('ofeSet')(ID); assert.equal(O.hist.length, 1, `${r}: one step`);
    assert.deepEqual([O.d.f, O.d.wp, O.d.wc], [SET.floor, SET.paper, SET.paint], r); for (const k of all) assert.ok(O.d.p.some(q => q.k === k), `${r}: ${k}`);
    for (const q of O.d.p.filter(q => D2.cat[q.k] && !(r === 'circle' && q.k === SET.carpet))) assert.ok(K2('ofeFits')(D2.rooms[r], D2.cat[q.k], q.x, q.y, q.a), `${r}: ${q.k} inside the walls`);
    { const h = O.d.p.find(q => q.k === SIG); over[r] = K2('ofeOver')(h, { p: O.d.p.filter(q => q !== h) }); }
    assert.equal(K2('ofeOut')(m).dropped, 0, `${r}: it all stays`);
    const n = nation(r), O2 = edit(n), was = JSON.stringify(K2('ofeOut')(n).d), first = JSON.stringify(O2.d); K2('ofeSet')(ID); assert.ok(!mineIn(K2('ofeOut')(n).d || {}), `${r}: tried on, not saved`);
    assert.equal(JSON.stringify(K2('ofeOut')(n).d), was, `${r}: and the room is as it was`);
    K2('ofeTakeOff')(); assert.equal(JSON.stringify(K2('ofeFrom')({ r, ...JSON.parse(first), p: O2.d.p.map(q => [q.k, q.x, q.y, q.a]) }).p), JSON.stringify(JSON.parse(first).p), `${r}: taken off, the same`);
  }
  assert.deepEqual(Object.entries(over).filter(([r, v]) => v > 12 && r !== 'circle') /* a foot may touch a leg in the small rooms; the Circle's round table fills its floor */, [], 'the tortoise walks on the floor, and over nobody’s chair');
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) {
    assert.ok(!/vt(flags|lights|stone|runner|stall|glazier|candle|rose|pew|font|grave|broom|tort)|glasschapel|Chapel of Records/.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), /vt(flags|lights|runner|stall|glazier|candle|pew)|glasschapel/, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), /vt(flags|lights|runner|stall|glazier|candle|pew)|glasschapel/, `${t}: owned, whatever the Shop sells`);
  }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1));
  assert.match(a, /<b>The Chapel of Records<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="glasschapel">Try it on<\/button><button type="button" class="btn small" data-ofe="shop" data-v="glasschapel">See the pack/);
  assert.ok(b.indexOf('The Chapel of Records') < b.indexOf('Tea Pavilion'), 'first once it is the nation’s'); assert.match(b, /Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="glasschapel">Furnish with it<\/button><\/div>/);
});
