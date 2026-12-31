// The Medieval Pack (25 December 2026): thirty-two pieces out of the margins of old books for €1.99, permanent, offered once
// its Paddle price is set. Its catalogue entry; each piece registered, drawn and put in its place; the back it brings to the
// Par Pari cards; the Scriptorium (src/office/decor.json); the mail coif and the oak-leaf crown; the wall round the land;
// and Danse Macabre, held to the nation's finery (src/anthem.js, functions/anthem-rules.js).
//   node --test test/medieval-pack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { AN as SV, anNorm, anNeed, anNeedsClub, anNeedsPiece, anPremium, anSettle } from '../functions/anthem-rules.js';
import { PP_PACK_BACKS, ppPackBackSvg } from '../functions/parpari-core.js';
import { gameSource } from '../game/source.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.medpack;
const mine = read('game/parts/js/2026-12-25-medieval-pack.js'), art = read('game/lazy/medart.js'), css = read('game/parts/css/2026-12-25-medieval-pack.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'sh-tracery': 'shield', 'c-oakcat': 'charge', 'e-drumcat': 'emblem', 'fp-mantling': 'fpat', 'f-abbey': 'frame', 'p-vinescroll': 'pattern', 'pn-keep': 'pin',
  'te-strips': 'territory', 'tb-castle': 'boundary', 'hx-lapis': 'mapcol', 'pl-mappa': 'poster', 't-besieged': 'title', 'cd-margin': 'card', 's-marketcross': 'stamp',
  'a-turnsole': 'accent', 'in-bearer': 'inscription', 'ps-tollgate': 'ppshape', 'm-initial': 'motto', 'lp-i-indenture': 'paper', 'ls-md-rider': 'seal', 'lg-md-mark': 'sign', 'lm-snailpost': 'postmark',
  'rp-coif': 'portrait', 'rp-oakcrown': 'portrait', 'cn-exchequer': 'cunote', 'cm-champleve': 'cumetal', 'cs-siege': 'cushape', 'np-scroll': 'plate', 'mo-cathedral': 'dome',
  'pb-drummer': 'ppback', 'of-scriptorium': 'office', 'an-macabre': 'anthem' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-jester', 'rp-tabard'];

test('the catalogue: €1.99 once, giftable, thirty-four pieces, no window of its own', () => {
  assert.equal(P.name, 'Medieval Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 199);
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set'); assert.ok(!P.from && !P.until, 'it stays in the Shop');
  assert.deepEqual([...P.grants].sort(), [...Object.keys(KINDS), ...LATER].sort()); assert.equal(P.grants.length, 34); assert.equal(new Set(Object.values(KINDS)).size, 31, 'a piece for every kind, and two for the portrait');
  for (const [p, Q] of Object.entries(C)) if (p !== 'medpack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, told about on the pack’s page, and the pack known everywhere', () => {
  const block = cut('/* the Medieval Pack (25 December', "add(id,k,n,'medpack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};');
  for (const id of Object.keys(KINDS).filter(id => !['e-drumcat', 't-besieged'].includes(id))) /* an emblem says its charge’s, an epithet its own */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  for (const w of ["if(shopOwns('medpack'))out.push(...SHOP_IDS.medpack);", "p==='medpack'?shopMdWorn(n,c):", "medpack:'the Medieval Pack'", "medpack:'Medieval Pack'"]) assert.ok(src.includes(w), w);
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'medpack'/); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'retropack','medpack',/, 'after every older product, so no index moves');
});

test('each piece is drawn: its hooks, its styles, and the painted pictures in a lazy page of their own', () => {
  for (const w of ["CZ_SHIELDS.tracery='Tracery'", 'CZ_CHB.oakcat', 'FG_PAT.mantling=', "CZ_FR['f-abbey']=", 'PATTERNS.mantling=', "CU_LOCK.pat.exchequer='cn-exchequer'", "CU_LOCK.met.champleve='cm-champleve'", "CU_LOCK.shape.siege='cs-siege'", 'PST_LOOKS.mappa={']) assert.ok(mine.includes(w), w);
  for (const w of ["case 'ps-tollgate':", "te==='te-strips'", "tb==='tb-castle'", "'pn-keep'"]) assert.ok(src.includes(w), w);
  for (const w of ['.hero.cd-margin{', '.shop-cm.cd-margin{', '.bub.lpx.lp-i-indenture{', '.dm-wax.ls-md-rider{', '.dm-pm.lm-snailpost', '.np-scroll', '[data-accent="turnsole"]', '.mf-initial::first-letter']) assert.ok(css.includes(w), w);
  /* the parade is a cell of the card's own grid, under the flag and the arms: never over the words, never beside them */
  assert.ok(css.includes('.hero.cd-margin .hero-in::after{content:"";aspect-ratio:734/304;') && css.includes('.hero.cd-margin .hero-in::after{grid-area:2/1;align-self:start}'), 'Margin Parade under the flag');
  assert.ok(!/\.cd-margin[^{,]*(?<!hero-in)::after\{/.test(css), 'and no longer placed over the card');
  assert.ok(read('game/parts/css/0030-achievements.css').includes('.hero.cz-wa .hero-in{grid-template-columns:clamp(190px,44%,350px) minmax(0,1fr)}'), 'the arms column narrows with the card');
  assert.ok(!/undefined|NaN/.test(css));
  assert.ok(/const \{ MDK \} = G;/.test(art)); assert.ok(mine.includes('LZ_API.medart=()=>({MDK})'), 'the game lends it its tools');
  assert.match(src, /const PK_MED=new Set\(\['scene:medpack','dome:mo-cathedral','pin:pn-keep','card:margin','wax:rider','post:snail'/);
  /* the long inscriptions come with the pictures: each path that waits for one names one the page has */
  const say = art.slice(art.indexOf('const SAYS = {'), art.indexOf('\n', art.indexOf('const SAYS = {'))), asked = [...mine.matchAll(/mdSay\('(\w+)'\)[^<]*?data-md="(\w+)"/g)];
  assert.deepEqual(asked.map(m => m[1]), ['cross', 'cried', 'L', 'bearer', 'mark']); for (const m of asked) { assert.equal(m[1], m[2]); assert.match(say, new RegExp(`\\b${m[1]}: '(M0,0)?m[\\d-]`)); }
  /* the part stays with the game, and says why: the cleaners of a save drop a piece they do not know */
  assert.match(mine, /^\/\*@eager: /);
});

test('a back for the Par Pari cards, the same upside down', () => {
  assert.equal(PP_PACK_BACKS.drummer, 'The Drummer'); assert.ok(src.includes("['pb-drummer','ppback','The Drummer']")); const b = ppPackBackSvg('drummer');
  /* drawn by the module the server shares, with no id in it (two may stand side by side) */
  assert.ok(b.length > 3000 && b.length < 24000 && !/undefined|NaN|\bid=/.test(b), String(b.length)); for (const t of ['g', 'svg']) assert.equal((b.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (b.match(new RegExp(`</${t}>`, 'g')) || []).length, t);
});

/* the wall round the land: the borders in any order come out as one line each, the ring clockwise or not, closed */
test('the castle wall follows the border: one closed line round the land, towers at every third corner', () => {
  const ctx = vm.createContext({ MDK: { q: v => String(Math.round(v * 10) / 10) } }), at = mine.indexOf('function mdLoops('), end = mine.indexOf('\n}\n', mine.indexOf('function mdWall(')) + 2; assert.ok(at > 0 && end > at);
  vm.runInContext(mine.slice(at, end), ctx);
  const hex = (x, y) => [...Array(6)].map((_, i) => { const p = k => [x + 10 * Math.cos((60 * k - 90) * Math.PI / 180), y + 10 * Math.sin((60 * k - 90) * Math.PI / 180)]; return [...p(i), ...p(i + 1)]; });
  const one = ctx.mdLoops(hex(0, 0)); assert.equal(one.length, 1); assert.equal(one[0].length, 6);
  /* two hexes side by side lose the side between them; an island apart has a wall of its own */
  const w = 10 * Math.sqrt(3), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .1, A = hex(0, 0), B = hex(w, 0), out = [...A, ...B].filter(s => ![...A, ...B].some(t => near([s[0], s[1]], [t[2], t[3]]) && near([s[2], s[3]], [t[0], t[1]])));
  assert.equal(out.length, 10); const two = ctx.mdLoops([...out].reverse()); assert.equal(two.length, 1); assert.equal(two[0].length, 10); assert.equal(ctx.mdLoops([...out, ...hex(200, 0)]).length, 2);
  const o = ctx.mdWall(out); for (const [k, v] of Object.entries(o)) if (typeof v === 'string') assert.ok(v.length > 20 && !/NaN|undefined/.test(v), k); assert.equal((o.mer.match(/Z/g) || []).length, 50, 'five merlons a side');
});

/* ── the Scriptorium ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8'));
const SET = { floor: 'scripttiles', paper: 'scriptvine', paint: 'scriptstone', carpet: 'c_scriptlaby', sofa: 's_scriptsettle', desk: 'd_scripttable', lamp: 'l_scriptwheel' }, SIG = 'm_scriptcat';
const MORE = ['m_scriptdesk', 'm_scriptpress', 'm_scriptlectern', 'm_scriptherse', 'm_scriptpaints', 'm_scripthearth'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Scriptorium in the catalogue: eight parts and six loose pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === 'scripthall'); assert.ok(s); assert.equal(s.name, 'The Scriptorium'); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined);
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.equal(s.sig[0], SIG); assert.equal(s.seats, undefined, 'the sofas stay'); assert.ok(s.alt.length >= 4 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === 'The Scriptorium' && o.lock === 'scripthall', o && o.id);
  const F = webp('floor_scripttiles.webp'), T = webp('th_floor_scripttiles.webp'); assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(F.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 2); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => /^[a-z]+_script/.test(k)); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), SIG, ...MORE].sort());
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.lock === 'scripthall' && c.set === 'The Scriptorium' && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_scripttable.lead, decor.cat.d_icedesk.lead, 'the leader sits where the other sets seat them');
  for (const id of ['l_scriptwheel', 'm_scripthearth']) assert.ok(decor.cat[id].glow.every(g => g.length === 6 && hex(g[3])), `${id} lights the room`);
  /* the Shop's four pictures of the hall and of the dance */
  for (const [f, w] of [['md_scriptorium', 1120], ['md_scriptorium_s', 320], ['md_macabre', 1120], ['md_macabre_s', 320]]) { const p = webp(f + '.webp'); assert.equal(p.w, w, f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the coif and the crown are pieces of the portrait, and the leader at the desk wears them too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8'));
  assert.ok(core.w.length >= 44); for (const p of [core.w[42], core.w[43]]) assert.ok(p.length > 400 && !/NaN|undefined/.test(p), 'its picture from above');
  assert.ok(+(src.match(/w:num\(L\.w,0,(\d+)\)/) || [])[1] >= 44, 'the office takes them'); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 7, 'and an open game fetches the picture'); assert.ok(+(src.match(/OFC_DV='(\d+)'/) || [])[1] >= 10);
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-scriptorium' && !!n.own && c === n.cz, shopSells: p => sells && p === 'medpack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true), ID = 'scripthall', mineIn = x => /"(._)?script/.test(JSON.stringify(x)); assert.equal(K('ofcHasSet')(nation('oval'), ID), false); assert.equal(K('ofcHasSet')(nation('oval', 1), ID), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, ID), false, 'never a computer nation’s');
  assert.equal(K('ofeEarn')(D.cat.d_scripttable), 'Part of the Medieval Pack in the Shop');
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
  assert.deepEqual(Object.entries(over).filter(([r, v]) => v > 12 && r !== 'circle') /* a corner of its rug may touch a leg in the small rooms; the Circle's round table fills its floor */, [], 'the cat sleeps on its own rug, and on nobody’s chair');
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) {
    assert.ok(!/script(tiles|vine|stone|laby|settle|table|wheel|desk|press|lectern|herse|paints|hearth|cat|hall)|Scriptorium/.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), /script/, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), /script/, `${t}: owned, whatever the Shop sells`);
  }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1));
  assert.match(a, /<b>The Scriptorium<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="scripthall">Try it on<\/button><button type="button" class="btn small" data-ofe="shop" data-v="scripthall">See the pack/);
  assert.ok(b.indexOf('The Scriptorium') < b.indexOf('Tea Pavilion'), 'first once it is the nation’s'); assert.match(b, /Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="scripthall">Furnish with it<\/button><\/div>/);
});

/* ── Danse Macabre ── */
const E = createRequire(import.meta.url)('../src/anthem.js'), SK = 'macabre', fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);
const rec = { s: 7, v: 2, st: SK, mo: 'playful', k: 2, sc: 'minor', bpm: 132, du: 45, ins: ['strings', 'kit', 'bassgtr', 'mandolin', 'harp'] }, recMaj = { s: 9, v: 2, st: SK, mo: 'dark', k: 7, sc: 'major', bpm: 120, du: 30, ins: ['flute', 'accord', 'organ', 'drums'] };

test('Danse Macabre is a style of the composer, the game and the server, of version 2, and never the Club’s', () => {
  assert.equal(E.STYLES[E.STYLES.indexOf(SK) - 1], 'rink', 'after every older style, so no index moves'); assert.deepEqual(SV.STYLES, E.STYLES);
  const sty = vm.runInNewContext(cut('const AN_STY=', ',AN_STY_C=').replace('const AN_STY=', '')); assert.deepEqual(J(sty), E.STYLES); assert.equal(E.NAMES[SK], 'Danse Macabre');
  assert.ok(E.V2_STY.includes(SK) && !E.CLUB_STYLES.includes(SK)); assert.equal(E.need({ ...rec, v: 1 }), 2); assert.equal(anNeed(anNorm(rec)), 2); assert.equal(anNorm({ ...rec, v: 1 }), null); assert.ok(!anPremium(anNorm(rec)));
  for (const w of ["['Medieval Pack',['macabre']]", "macabre:'Danse Macabre',", 'macabre:132', "macabre:['strings','kit','bassgtr','mandolin','harp']", "macabre:['an-macabre','medpack','Medieval Pack']", "comes with the ${AN_SHOP[st][2]} in the Shop`"]) assert.ok(src.includes(w), w);
});

test('it composes: a fiddle in three over the bones and the hand drum, a bell on the keynote, every bar filled, pinned', () => {
  const S = E._ST[SK], rh = E._RH[S.rh], BAR = 3 * E.TPB; assert.equal(S.dr, SK); assert.equal(S.kt, SK); assert.equal(S.bpb, 3);
  for (const k of ['m', 'f', 'h', 'e']) for (const r of rh[k]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), BAR, `${k} ${r}`);
  for (const pat of [E._DR[SK], E._KIT[SK]]) for (const k of ['g1', 'g2', 'f']) for (const [L, s] of Object.entries(pat[k])) assert.equal(s.replace(/ /g, '').length, 12, `${k} ${L}`);
  const a = E.compose(rec), b = E.compose(recMaj);
  assert.equal(a.lead, 'strings', 'the fiddle leads'); assert.equal(a.roles.bassgtr, 'bass'); assert.equal(a.roles.kit, 'rhythm'); assert.equal(a.bpb, 3);
  /* the bones on the light beats, and the bell: the keynote through the intro, at the head of each part and three times at the end */
  const bones = a.tracks.kit.filter(n => n[2] === 76), bell = a.tracks.kit.filter(n => n[2] >= 84); assert.ok(bones.length > 60 && bones.some(n => n[0] % BAR === E.TPB) && bones.some(n => n[0] % BAR === 2 * E.TPB), 'bones');
  assert.ok(bell.length >= 5 && bell[0][0] === 0 && bell[0][2] === 84 + rec.k && bell.every(n => n[2] < 96 && (n[0] % BAR === 0 || n[0] >= a.finT)), 'the bell'); assert.equal(bell.filter(n => n[0] >= a.finT).length, 3, 'three strokes to close');
  assert.ok(!b.tracks.kit && Object.values(b.tracks).every(t => t.length), 'without the kit: no bell, and the rest plays'); assert.ok(E.STYLES.every(x => x === SK || !E._ST[x].toll), 'no other style tolls');
  /* A and B end on the dominant; the refrain, its return and the codas on the tonic, as in every style */
  for (const [k, end] of [['A', /V7$/], ['B', /V7$/], ['C', /I$/], ['R', /I$/], ['E2', /I$/], ['E3', /I$/]]) for (const [p] of E._YPROG[SK][k]) assert.match(p, end, `${k}: ${p}`);
  for (const x of [a, b]) for (const [i, tr] of Object.entries(x.tracks)) { assert.ok(tr.length > 4, `${i} plays`); for (const n of tr) assert.ok(n.every(Number.isFinite) && n[1] > 0 && n[0] < x.endT + 1, `${i}: ${n}`); }
  assert.deepEqual(E.compose(J(rec)), a, 'the same recipe, the same notes');
  /* pinned like every style: a change here changes anthems nations have adopted */
  assert.equal(fp(a), '5b0d3a9249e09ae6'); assert.equal(fp(b), '95524cd36f7d66d0');
  for (const du of [15, 30, 45, 60, 75, 90]) for (const ts of [undefined, '6/8', '5/4', '7/8']) for (let s = 1; s < 6; s++) { const x = E.compose({ ...rec, s, du, ...(ts ? { ts } : {}), ins: [['strings', 'kit', 'bassgtr'], ['strings'], ['guitar', 'kit', 'bassgtr'], ['organ', 'flute', 'drums'], ['chip', 'claps', 'synpad']][s - 1] }); const secs = x.endT / E.TPB * 60 / x.bpm; assert.ok(Object.values(x.tracks).every(t => t.length) && secs > du * .4 && secs < du * 1.6, `${du} s in ${ts || 'its own'}: ${secs}`); }
});

test('the server saves new music in it only for a nation whose finery lists the piece, and keeps what was adopted', () => {
  assert.equal(SV.SHOP_STYLES.macabre, 'an-macabre'); assert.equal(KINDS[SV.SHOP_STYLES.macabre], 'anthem');
  const was = { anth: { s: 1, v: 1, st: 'folk', mo: 'peaceful', k: 0, sc: 'major', bpm: 96, du: 30, ins: ['flute'], nm: 'Old', at: 111 } }, now = 9000;
  let n = { anth: { ...rec, nm: 'A Dance for Everyone' } }; assert.equal(anNeedsPiece(n, was), 'an-macabre'); assert.ok(!anNeedsClub(n, was));
  assert.equal(anSettle(n, was, now, true, []), 'pack', 'the Club does not open it'); assert.equal(n.anth.nm, 'Old', 'the anthem before stays');
  n = { anth: { ...rec, nm: 'A Dance for Everyone' } }; assert.equal(anSettle(n, {}, now), 'pack'); assert.ok(!('anth' in n), 'none before: none saved');
  for (const own of [null, undefined, 'an-macabre', { 0: 'an-macabre' }]) { n = { anth: { ...rec, nm: 'x' } }; assert.equal(anSettle(n, was, now, false, own), 'pack', 'a list or nothing'); }
  n = { anth: { ...rec, nm: 'A Dance for Everyone' } }; assert.equal(anSettle(n, was, now, false, ['sh-tracery', 'an-macabre']), 'stamped'); assert.equal(n.anth.at, now);
  /* adopted, then the pack gone (a refund): kept, and it may be given another title, but no new music */
  const kept = { anth: { ...n.anth } }; let m = { anth: { ...rec, nm: 'A Dance for Everyone' } }; assert.equal(anNeedsPiece(m, kept), ''); assert.equal(anSettle(m, kept, now + 1), 'kept'); assert.equal(m.anth.at, now);
  m = { anth: { ...rec, nm: 'Another name' } }; assert.equal(anSettle(m, kept, now + 1), 'stamped'); m = { anth: { ...rec, s: 8, nm: 'x' } }; assert.equal(anSettle(m, kept, now + 1), 'pack');
  assert.equal(anNeedsPiece({ anth: { ...was.anth, s: 2 } }, was), '', 'any other style reads nothing more');
  const civic = read('functions/civic.js'); assert.match(civic, /if \(anNeedsPiece\(n, before\)\) \{ const fin = await read\('finery\/' \+ who\.uid\); own = fin\.exists \? fin\.get\('c'\) : \[\]; \}\s+const k = anSettle\(n, before, now, club, own\);/);
});
