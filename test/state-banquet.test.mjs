// The State Banquet Pack (29 December 2026): thirty-two pieces for the table and the kitchen for €1.99, permanent, offered once
// its Paddle price is set. Its catalogue entry; each piece registered, drawn and put in its place; the back it brings to the
// Par Pari cards; the Palace Kitchen (src/office/decor.json); the chef's hat and the napkin; the pie crust round the land;
// and Table Music, held to the nation's finery (src/anthem.js, functions/anthem-rules.js).
//   node --test test/state-banquet.test.mjs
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
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.banqpack;
const mine = read('game/parts/js/2026-12-29-state-banquet.js'), art = read('game/lazy/sqart.js'), css = read('game/parts/css/2026-12-29-state-banquet.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'sh-platter': 'shield', 'c-headcook': 'charge', 'e-cloche': 'emblem', 'fp-placeset': 'fpat', 'f-royalicing': 'frame', 'p-tablesilver': 'pattern', 'pn-statecake': 'pin',
  'te-waffle': 'territory', 'tb-piecrust': 'boundary', 'hx-pistachio': 'mapcol', 'pl-dish': 'poster', 't-secondhelping': 'title', 'cd-longtable': 'card', 's-gravy': 'stamp',
  'a-hotchoc': 'accent', 'in-sayno': 'inscription', 'ps-friedegg': 'ppshape', 'm-specials': 'motto', 'lp-i-fare': 'paper', 'ls-sq-tart': 'seal', 'lg-sq-crumbs': 'sign', 'lm-trolley': 'postmark',
  'rp-chefhat': 'portrait', 'rp-napkin': 'portrait', 'cn-pretzel': 'cunote', 'cm-chocfoil': 'cumetal', 'cs-bitten': 'cushape', 'np-eclair': 'plate', 'mo-cheesemine': 'dome',
  'pb-lobsterking': 'ppback', 'of-kitchen': 'office', 'an-tablemusic': 'anthem' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-chefwhites', 'rp-spoon'];

test('the catalogue: €1.99 once, giftable, thirty-four pieces, no window of its own', () => {
  assert.equal(P.name, 'State Banquet Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 199);
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set'); assert.ok(!P.from && !P.until, 'it stays in the Shop');
  assert.deepEqual([...P.grants].sort(), [...Object.keys(KINDS), ...LATER].sort()); assert.equal(P.grants.length, 34); assert.equal(new Set(Object.values(KINDS)).size, 31, 'a piece for every kind, and two for the portrait');
  for (const [p, Q] of Object.entries(C)) if (p !== 'banqpack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, told about on the pack’s page, and the pack known everywhere', () => {
  const block = cut('/* the State Banquet Pack (29 December', "add(id,k,n,'banqpack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};');
  for (const id of Object.keys(KINDS).filter(id => !['e-cloche', 't-secondhelping'].includes(id))) /* an emblem says its charge’s, an epithet its own */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  for (const w of ["if(shopOwns('banqpack'))out.push(...SHOP_IDS.banqpack);", "p==='banqpack'?shopSqWorn(n,c):", "banqpack:'the State Banquet Pack'", "banqpack:'State Banquet Pack'"]) assert.ok(src.includes(w), w);
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'banqpack'/); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'floatpack','banqpack',/, 'after every older product, so no index moves');
});

test('each piece is drawn: its hooks, its styles, and the painted pictures in a lazy page of their own', () => {
  for (const w of ["CZ_SHIELDS.platter='Dinner platter'", 'CZ_CHB.headcook', 'FG_PAT.placeset=', "CZ_FR['f-royalicing']=", "p!=='p-tablesilver'", "CU_LOCK.pat.pretzel='cn-pretzel'", "CU_LOCK.met.chocfoil='cm-chocfoil'", "CU_LOCK.shape.bitten='cs-bitten'", 'PST_LOOKS.dish={']) assert.ok(mine.includes(w), w);
  for (const w of ["case 'ps-friedegg':", "te==='te-waffle'", "tb==='tb-piecrust'", "'pn-statecake'"]) assert.ok(src.includes(w), w);
  for (const w of ['.hero.cd-longtable{', '.shop-cm.cd-longtable{', '.bub.lpx.lp-i-fare{', '.dm-wax.ls-sq-tart{', '.dm-pm.lm-trolley', '.np-eclair', '[data-a="hotchoc"]', '.mf-specials']) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css));
  assert.ok(/const \{[^}]*SQK[^}]*\} = G;/.test(art)); assert.ok(mine.includes('LZ_API.sqart=()=>({SQK'), 'the game lends it its tools');
  assert.match(src, /const PK_SQ=new Set\(\['scene:banqpack','dome:mo-cheesemine','pin:pn-statecake','card:table','wax:tart','post:trolley'/);
  /* the lettered words come with the pictures: each path that waits for one names one the page has */
  const asked = [...new Set([...mine.matchAll(/sq(?:Word|Say)\('(\w+)'/g)].map(m => m[1]))]; assert.ok(asked.includes('approved') && asked.includes('gravy') && asked.includes('yours') && asked.includes('crumbs'), asked.join());
  const says = Object.keys(vm.runInNewContext('(' + (art.match(/const SAY = (\{[^;]*\});/) || [])[1] + ')')); for (const k of [...asked, 'eaten', 'sayno', 'special', 'dish1', 'dish2']) assert.ok(says.includes(k), k);
  /* every picture the styles wait for is one the part hands over */
  const has = [...(mine.match(/el\.textContent=':root\{'\+\[.*?\.map\(\(\[v,k,id\]/) || [''])[0].matchAll(/'([a-z]+)'/g)].map(m => m[1]);
  for (const v of new Set([...css.matchAll(/var\(--sq-([a-z]+),/g)].map(m => m[1]))) assert.ok(has.includes(v), v);
  /* the part stays with the game, and says why: the cleaners of a save drop a piece they do not know */
  assert.match(mine, /^\/\*@eager: /);
});

test('a back for the Par Pari cards, the same upside down', () => {
  assert.equal(PP_PACK_BACKS.lobsterking, 'The Lobster King'); assert.ok(src.includes("['pb-lobsterking','ppback','The Lobster King']")); const b = ppPackBackSvg('lobsterking');
  /* drawn by the module the server shares, with no id in it (two may stand side by side) */
  assert.ok(b.length > 3000 && b.length < 24000 && !/undefined|NaN|\bid=/.test(b), String(b.length)); for (const t of ['g', 'svg']) assert.equal((b.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (b.match(new RegExp(`</${t}>`, 'g')) || []).length, t);
});

/* the crust round the land: one closed line round each part, as the castle wall is, pinched all the way round */
test('the crust follows the border: one closed line round the land, a pinch about every two and a half units', () => {
  const part = (f, a, b) => { const t = read('game/parts/js/' + f), i = t.indexOf(a), j = t.indexOf('\n}\n', t.indexOf(b)) + 2; assert.ok(i > 0 && j > i, a); return t.slice(i, j); };
  const ctx = vm.createContext({ MDK: { q: v => String(Math.round(v * 10) / 10) }, SQK: { q: v => String(Math.round(v * 10) / 10) } });
  vm.runInContext(part('2026-12-25-medieval-pack.js', 'function mdLoops(', 'function mdWall('), ctx); vm.runInContext(part('2026-12-29-state-banquet.js', 'function sqCrust(', 'function sqCrust('), ctx);
  const hex = (x, y) => [...Array(6)].map((_, i) => { const p = k => [x + 10 * Math.cos((60 * k - 90) * Math.PI / 180), y + 10 * Math.sin((60 * k - 90) * Math.PI / 180)]; return [...p(i), ...p(i + 1)]; });
  const w = 10 * Math.sqrt(3), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .1, A = hex(0, 0), B = hex(w, 0), out = [...A, ...B].filter(s => ![...A, ...B].some(t => near([s[0], s[1]], [t[2], t[3]]) && near([s[2], s[3]], [t[0], t[1]])));
  const n = (o, k) => (o[k].match(/M/g) || []).length, one = ctx.sqCrust(hex(0, 0)), two = ctx.sqCrust(out), three = ctx.sqCrust([...out, ...hex(200, 0)]);
  assert.deepEqual([n(one, 'pin'), n(two, 'pin'), n(three, 'pin')], [24, 40, 64], 'the pinches'); assert.deepEqual([one, two, three].map(o => (o.line.match(/Z/g) || []).length), [1, 1, 2]); assert.equal(n(two, 'lit'), 40, 'a light on each');
  for (const [k, v] of Object.entries(two)) assert.ok(typeof v === 'string' && v.length > 20 && !/NaN|undefined/.test(v), k);
});

/* ── the Palace Kitchen ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8'));
const SET = { floor: 'sqtiles', paper: 'sqcheck', paint: 'sqraspberry', carpet: 'c_sqrunner', sofa: 's_sqbench', desk: 'd_sqmarble', lamp: 'l_sqlamp' }, SIG = 'm_sqgoose';
const MORE = ['m_sqrange', 'm_sqsink', 'm_sqcake', 'm_sqlarder', 'm_sqtrolley', 'm_sqherbs'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Palace Kitchen in the catalogue: eight parts and six loose pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === 'statekitchen'); assert.ok(s); assert.equal(s.name, 'The Palace Kitchen'); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined);
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.equal(s.sig[0], SIG); assert.equal(s.seats, undefined, 'the sofas stay'); assert.ok(s.alt.length >= 4 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === 'The Palace Kitchen' && o.lock === 'statekitchen', o && o.id);
  const F = webp('floor_sqtiles.webp'), T = webp('th_floor_sqtiles.webp'); assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(F.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 1); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => /^[a-z]_sq/.test(k)); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), SIG, ...MORE].sort());
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.lock === 'statekitchen' && c.set === 'The Palace Kitchen' && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_sqmarble.lead, [0, -72, 0], 'the leader sits at the worktop, on the red chair');
  for (const id of ['l_sqlamp']) assert.ok(decor.cat[id].glow.every(g => g.length === 6 && hex(g[3])), `${id} lights the room`);
  /* the Shop's four pictures of the kitchen and of the waltz */
  for (const [f, w] of [['sq_kitchen', 1120], ['sq_kitchen_s', 320], ['sq_music', 1120], ['sq_music_s', 320]]) { const p = webp(f + '.webp'); assert.equal(p.w, w, f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the chef’s hat and the napkin are pieces of the portrait, and the leader at the desk wears them too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8'));
  assert.ok(core.w.length >= 46 && core.x.length >= 36); for (const p of [core.w[45], core.x[35]]) assert.ok(p.length > 400 && !/NaN|undefined/.test(p), 'its picture from above');
  assert.ok(+(src.match(/w:num\(L\.w,0,(\d+)\)/) || [])[1] >= 46 && +(src.match(/x:num\(L\.x,0,(\d+)\)/) || [])[1] >= 36, 'the office takes them'); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 9, 'and an open game fetches the picture'); assert.ok(+(src.match(/OFC_DV='(\d+)'/) || [])[1] >= 12);
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-kitchen' && !!n.own && c === n.cz, shopSells: p => sells && p === 'banqpack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true), ID = 'statekitchen', mineIn = x => /"(._)?sq(tiles|check|raspberry|runner|bench|marble|lamp|goose)/.test(JSON.stringify(x)); assert.equal(K('ofcHasSet')(nation('oval'), ID), false); assert.equal(K('ofcHasSet')(nation('oval', 1), ID), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, ID), false, 'never a computer nation’s');
  assert.equal(K('ofeEarn')(D.cat.d_sqmarble), 'Part of the State Banquet Pack in the Shop');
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
  assert.deepEqual(Object.entries(over).filter(([r, v]) => v > 12 && r !== 'circle') /* a wing may touch a leg in the small rooms; the Circle's round table fills its floor */, [], 'the cook stands on its own feet, and on nobody’s chair');
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) {
    assert.ok(!/sq(tiles|check|raspberry|runner|bench|marble|lamp|range|sink|cake|larder|trolley|herbs|goose)|statekitchen|Palace Kitchen/.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), /sq(tiles|check|runner|bench|marble|lamp|range)|statekitchen/, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), /sq(tiles|check|runner|bench|marble|lamp|range)|statekitchen/, `${t}: owned, whatever the Shop sells`);
  }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1));
  assert.match(a, /<b>The Palace Kitchen<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="statekitchen">Try it on<\/button><button type="button" class="btn small" data-ofe="shop" data-v="statekitchen">See the pack/);
  assert.ok(b.indexOf('The Palace Kitchen') < b.indexOf('Tea Pavilion'), 'first once it is the nation’s'); assert.match(b, /Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="statekitchen">Furnish with it<\/button><\/div>/);
});

/* ── Table Music ── */
const E = createRequire(import.meta.url)('../src/anthem.js'), SK = 'tablemusic', fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);
const rec = { s: 21, v: 2, st: SK, mo: 'playful', k: 2, sc: 'major', bpm: 156, du: 45, ins: ['harp', 'strings', 'marimba', 'bassgtr', 'flute', 'kit'] }, recMin = { s: 9, v: 2, st: SK, mo: 'solemn', k: 9, sc: 'minor', bpm: 120, du: 30, ins: ['strings', 'piano', 'organ', 'drums'] };

test('Table Music comes after every older style of the composer, the game and the server, of version 2, and never the Club’s', () => {
  assert.equal(E.STYLES.indexOf(SK), E.STYLES.indexOf('matsuri') + 1, 'after every older style, so no index moves'); assert.deepEqual(SV.STYLES, E.STYLES);
  const sty = vm.runInNewContext(cut('const AN_STY=', ',AN_STY_C=').replace('const AN_STY=', '')); assert.deepEqual(J(sty), E.STYLES); assert.equal(E.NAMES[SK], 'Table Music');
  assert.ok(E.V2_STY.includes(SK) && !E.CLUB_STYLES.includes(SK)); assert.equal(E.need({ ...rec, v: 1 }), 2); assert.equal(anNeed(anNorm(rec)), 2); assert.equal(anNorm({ ...rec, v: 1 }), null); assert.ok(!anPremium(anNorm(rec)));
  for (const w of ["['State Banquet Pack',['tablemusic']]", "tablemusic:'Table Music',", 'tablemusic:156', "tablemusic:['harp','strings','marimba','bassgtr','flute','kit']", "tablemusic:['an-tablemusic','banqpack','State Banquet Pack']", "comes with the ${AN_SHOP[st][2]} in the Shop`"]) assert.ok(src.includes(w), w);
  for (const i of rec.ins) assert.ok(E.CLUB_INSTS && !E.CLUB_INSTS.includes(i), `${i} is everybody’s`);
});

test('it composes: a waltz with its tune on tuned glasses, a pot on one, castanets on two and three, and a gong, every bar filled, pinned', () => {
  const S = E._ST[SK], rh = E._RH[S.rh], BAR = 3 * E.TPB; assert.equal(S.dr, SK); assert.equal(S.kt, SK); assert.equal(S.bpb, 3);
  for (const k of ['m', 'f', 'h', 'e']) for (const r of rh[k]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), BAR, `${k} ${r}`);
  for (const pat of [E._DR[SK], E._KIT[SK]]) for (const k of ['g1', 'g2', 'f']) for (const [L, s] of Object.entries(pat[k])) assert.equal(s.replace(/ /g, '').length, 12, `${k} ${L}`);
  const a = E.compose(rec), b = E.compose(recMin), of = (x, k) => x.tracks.kit.filter(n => n[2] === k), glass = x => x.tracks.kit.filter(n => n[2] >= 96);
  assert.equal(a.lead, 'harp'); assert.equal(a.roles.bassgtr, 'bass'); assert.equal(a.roles.strings, 'oompah'); assert.equal(a.roles.marimba, 'arp'); assert.equal(a.bpb, 3);
  /* the glasses: every note of the tune, the same note in the glasses' own range, two octaves up as a key */
  const tune = new Map(); for (const n of a.tracks.harp) if (!tune.has(n[0]) || tune.get(n[0]) < n[2]) tune.set(n[0], n[2]);
  assert.equal(glass(a).length, tune.size); for (const n of glass(a)) assert.ok(n[2] <= 127 && (n[2] - tune.get(n[0])) % 12 === 0, `a glass at ${n[0]}`);
  /* the pot on one, the castanets on two and three, and the gong for the choruses and the end, where another kit has its cymbal */
  assert.ok(of(a, 47).length > 20 && of(a, 47).filter(n => n[0] % BAR === 0).length > 15, 'the pot'); assert.ok(of(a, 75).some(n => n[0] % BAR === E.TPB) && of(a, 75).some(n => n[0] % BAR === 2 * E.TPB), 'the castanets');
  assert.ok(of(a, 52).length >= 2 && of(a, 52).some(n => n[0] === a.finT) && !of(a, 49).length, 'the gong');
  assert.ok(!b.tracks.kit && Object.values(b.tracks).every(t => t.length), 'without the kit: no glasses, and the rest plays'); assert.ok(E.STYLES.every(x => x === SK || !E._ST[x].glass), 'no other style plays on glasses');
  /* A and B end on the dominant; the refrain, its return and the codas on the tonic, as in every style */
  for (const [k, end] of [['A', /V7$/], ['B', /V7$/], ['C', /V7 I$/], ['R', /V7 I$/], ['E2', / I$/], ['E3', / I$/]]) for (const [p] of E._YPROG[SK][k]) assert.match(p, end, `${k}: ${p}`);
  for (const x of [a, b]) for (const [i, tr] of Object.entries(x.tracks)) { assert.ok(tr.length > 4, `${i} plays`); for (const n of tr) assert.ok(n.every(Number.isFinite) && n[1] > 0 && n[0] < x.endT + 1, `${i}: ${n}`); }
  assert.deepEqual(E.compose(J(rec)), a, 'the same recipe, the same notes');
  /* pinned like every style: a change here changes anthems nations have adopted */
  assert.equal(fp(a), 'b1a1a0f2f41f32c9'); assert.equal(fp(b), 'db33eb12e1555de4');
  for (const du of [15, 30, 45, 60, 75, 90]) for (const ts of [undefined, '6/8', '5/4', '7/8']) for (let s = 1; s < 6; s++) { const x = E.compose({ ...rec, s, du, ...(ts ? { ts } : {}), ins: [['harp', 'kit', 'bassgtr'], ['strings'], ['guitar', 'kit', 'bassgtr'], ['organ', 'flute', 'drums'], ['chip', 'claps', 'synpad']][s - 1] }); const secs = x.endT / E.TPB * 60 / x.bpm; assert.ok(Object.values(x.tracks).every(t => t.length) && secs > du * .4 && secs < du * 1.6, `${du} s in ${ts || 'its own'}: ${secs}`); }
});

test('the server saves new music in it only for a nation whose finery lists the piece, and keeps what was adopted', () => {
  assert.equal(SV.SHOP_STYLES.tablemusic, 'an-tablemusic'); assert.equal(KINDS[SV.SHOP_STYLES.tablemusic], 'anthem');
  const was = { anth: { s: 1, v: 1, st: 'folk', mo: 'peaceful', k: 0, sc: 'major', bpm: 96, du: 30, ins: ['flute'], nm: 'Old', at: 111 } }, now = 9000;
  let n = { anth: { ...rec, nm: 'Seconds for Everyone' } }; assert.equal(anNeedsPiece(n, was), 'an-tablemusic'); assert.ok(!anNeedsClub(n, was));
  assert.equal(anSettle(n, was, now, true, []), 'pack', 'the Club does not open it'); assert.equal(n.anth.nm, 'Old', 'the anthem before stays');
  n = { anth: { ...rec, nm: 'Seconds for Everyone' } }; assert.equal(anSettle(n, {}, now), 'pack'); assert.ok(!('anth' in n), 'none before: none saved');
  for (const own of [null, undefined, 'an-tablemusic', { 0: 'an-tablemusic' }]) { n = { anth: { ...rec, nm: 'x' } }; assert.equal(anSettle(n, was, now, false, own), 'pack', 'a list or nothing'); }
  n = { anth: { ...rec, nm: 'Seconds for Everyone' } }; assert.equal(anSettle(n, was, now, false, ['sh-platter', 'an-tablemusic']), 'stamped'); assert.equal(n.anth.at, now);
  /* adopted, then the pack gone (a refund): kept, and it may be given another title, but no new music */
  const kept = { anth: { ...n.anth } }; let m = { anth: { ...rec, nm: 'Seconds for Everyone' } }; assert.equal(anNeedsPiece(m, kept), ''); assert.equal(anSettle(m, kept, now + 1), 'kept'); assert.equal(m.anth.at, now);
  m = { anth: { ...rec, nm: 'Another name' } }; assert.equal(anSettle(m, kept, now + 1), 'stamped'); m = { anth: { ...rec, s: 8, nm: 'x' } }; assert.equal(anSettle(m, kept, now + 1), 'pack');
  assert.equal(anNeedsPiece({ anth: { ...was.anth, s: 2 } }, was), '', 'any other style reads nothing more');
  const civic = read('functions/civic.js'); assert.match(civic, /if \(anNeedsPiece\(n, before\)\) \{ const fin = await read\('finery\/' \+ who\.uid\); own = fin\.exists \? fin\.get\('c'\) : \[\]; \}\s+const k = anSettle\(n, before, now, club, own\);/);
});
