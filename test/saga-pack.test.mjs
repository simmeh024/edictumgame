// The Saga Pack (23 December 2026): thirty pieces after the Norse north for €1.99, permanent, offered once its Paddle
// price is set. Its catalogue entry; each piece registered, drawn and put in its place; the Mead Hall, the first complete
// office the Shop sells (src/office/decor.json, OFC_GIFT_SETS.meadhall); and Skald's Hall, the first anthem style it
// sells (src/anthem.js, the Studio, and functions/anthem-rules.js, which holds it to the nation's finery).
//   node --test test/saga-pack.test.mjs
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
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.sagapack;
const mine = read('game/parts/js/2026-12-23-saga-pack.js'), art = read('game/lazy/sagaart.js'), css = read('game/parts/css/2026-12-23-saga-pack.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'sh-linden': 'shield', 'c-raven': 'charge', 'e-raven': 'emblem', 'fp-ravenbanner': 'fpat', 'f-stave': 'frame', 'p-knotwork': 'pattern', 'pn-stave': 'pin',
  'te-birch': 'territory', 'tb-shields': 'boundary', 'hx-ember': 'mapcol', 'pl-runestone': 'poster', 't-fartravelled': 'title', 'cd-longship': 'card', 's-thing': 'stamp',
  'a-lichen': 'accent', 'in-saga': 'inscription', 'ps-longship': 'ppshape', 'lp-i-saga': 'paper', 'ls-sg-raven': 'seal', 'lg-sg-witness': 'sign', 'lm-longship': 'postmark',
  'rp-wolf': 'portrait', 'cn-interlace': 'cunote', 'cm-hacksilver': 'cumetal', 'cs-halfcut': 'cushape', 'np-runestone': 'plate', 'mo-worldtree': 'dome', 'pb-ravens': 'ppback',
  'of-meadhall': 'office', 'an-skald': 'anthem' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-eyeguard', 'rp-raven'];

test('the catalogue: €1.99 once, giftable, thirty pieces of thirty kinds and two more for the portrait, no window of its own', () => {
  assert.equal(P.name, 'Saga Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 199);
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set'); assert.ok(!P.from && !P.until, 'it stays in the Shop');
  assert.deepEqual(P.grants, [...Object.keys(KINDS), ...LATER]); assert.equal(new Set(Object.values(KINDS)).size, 30, 'one piece for each kind');
  for (const [p, Q] of Object.entries(C)) if (p !== 'sagapack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, told about on the pack’s page, and the pack known everywhere', () => {
  const block = cut('/* the Saga Pack (23 December', "add(id,k,n,'sagapack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};');
  for (const id of Object.keys(KINDS).filter(id => !['e-raven', 't-fartravelled'].includes(id))) /* an emblem says its charge’s, an epithet its own */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  for (const w of ["if(shopOwns('sagapack'))out.push(...SHOP_IDS.sagapack);", "p==='sagapack'?shopSgWorn(n,c):", "sagapack:'the Saga Pack'", "sagapack:'Saga Pack'"]) assert.ok(src.includes(w), w);
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'sagapack'/); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'vipq','sagapack',/, 'after every older product, so no index moves');
});

test('each piece is drawn: its hooks, its styles, and the painted pictures in a lazy page of their own', () => {
  for (const w of ["CZ_SHIELDS.linden='Lindenwood'", 'FG_PAT.ravenbanner=', "CZ_FR['f-stave']=", 'PATTERNS.ravenbanner=', "CU_LOCK.pat.interlace='cn-interlace'", 'PST_LOOKS.runestone={']) assert.ok(mine.includes(w), w);
  for (const w of ["case 'ps-longship':outline=", "te==='te-birch'", "tb==='tb-shields'", "'pn-stave'"]) assert.ok(src.includes(w), w);
  for (const w of ['.hero.cd-longship{', '.shop-cm.cd-longship{', '.bub.lpx.lp-i-saga{', '.dm-wax.ls-sg-raven{', '.dm-pm.lm-longship', '.np-runestone', '[data-accent="lichen"]', '.sg-pic']) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css));
  assert.match(art, /const \{SGK\} = G;/); assert.ok(mine.includes('LZ_API.sagaart=()=>({SGK})'), 'the game lends it its tools');
  assert.match(src, /const PK_SAGA=new Set\(\['scene:sagapack','dome:mo-worldtree','pin:pn-stave','card:longship','wax:raven','post:longship'\]\)/);
  /* the card back: drawn by the module the server shares, with no id in it (two may stand side by side) */
  assert.equal(PP_PACK_BACKS.ravens, 'Two Ravens'); const b = ppPackBackSvg('ravens');
  assert.ok(b.length > 4000 && b.length < 24000 && !/undefined|NaN|\bid=/.test(b), String(b.length));
});

test('the runes: strokes, not a font, and nothing of the signs hate groups use', () => {
  for (const f of [mine, art]) assert.ok(!/[\u16A0-\u16FF]/.test(f), 'no runic letters');
  for (const f of [mine, art]) assert.ok(!/const (valknut|othala|algiz|sowilo|sunwheel)/i.test(f));
  assert.match(read('docs/shop.md'), /valknut, the othala, algiz and sowilo runes/, 'said where the next pack’s maker reads it');
});

/* ── the Mead Hall ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8'));
const SET = { floor: 'meadpine', paper: 'meadplait', paint: 'meadlog', carpet: 'c_meadraven', sofa: 's_meadbench', desk: 'd_meadseat', lamp: 'l_meadfire' };
const MORE = ['m_meadtable', 'm_meadshields', 'm_meadcasks', 'm_meadtafl', 'm_meadlyre'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Mead Hall in the catalogue: eight parts and five loose pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === 'meadhall'); assert.equal(decor.sets.indexOf(s), 9, 'after the nine older sets'); assert.equal(s.name, 'The Mead Hall'); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined);
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.deepEqual(s.sig, ['m_meadhearth', 640, 440, 90], 'down the middle, a bench on either side'); assert.ok(s.alt.length === 4 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === 'The Mead Hall' && o.lock === 'meadhall', o && o.id);
  const F = webp('floor_meadpine.webp'), T = webp('th_floor_meadpine.webp'); assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(F.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 2); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => /_mead/.test(k)); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), 'm_meadhearth', ...MORE].sort());
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.lock === 'meadhall' && c.set === 'The Mead Hall' && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_meadseat.lead, decor.cat.d_icedesk.lead, 'the leader sits where the other sets seat them');
  for (const id of ['l_meadfire', 'm_meadhearth']) assert.ok(decor.cat[id].glow.every(g => g.length === 6 && hex(g[3])), `${id} lights the room`);
  /* the Shop's four pictures of the hall and of the skald in it */
  for (const [f, w] of [['sg_meadhall', 1120], ['sg_meadhall_s', 320], ['sg_skald', 1120], ['sg_skald_s', 320]]) { const p = webp(f + '.webp'); assert.equal(p.w, w, f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the wolf-fur cloak is a detail of the portrait, and the leader at the desk wears it too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8'));
  assert.ok(core.x.length >= 32); assert.ok(core.x[31].length > 400 && !/NaN|undefined/.test(core.x[31]), 'its picture from above');
  assert.ok(+(src.match(/x:num\(L\.x,0,(\d+)\)/) || [])[1] >= 32, 'the office takes it'); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 4, 'and an open game fetches the picture');
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-meadhall' && !!n.own && c === n.cz, shopSells: p => sells && p === 'sagapack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true); assert.equal(K('ofcHasSet')(nation('oval'), 'meadhall'), false); assert.equal(K('ofcHasSet')(nation('oval', 1), 'meadhall'), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, 'meadhall'), false, 'never a computer nation’s');
  assert.equal(K('ofeEarn')(D.cat.d_meadseat), 'Part of the Saga Pack in the Shop');
  const all = [...Object.values(SET).slice(3), 'm_meadhearth'];
  /* the long hearth lies clear of every other piece where the room leaves it the space; in the others it covers the least
     it can (the marble rings of the Circle are its floor) */
  const CLEAR = ['oval', 'throne', 'glass', 'gilded', 'atrium', 'parlour', 'patriarch'], over = {};
  for (const r of Object.keys(D.rooms)) {
    const { ctx, K: K2, J: D2 } = editor(true), edit = n => { ctx.S.nation = n; const O = K2('OFE'); Object.assign(O, { on: true, d: K2('ofeFrom')(K2('ofcDecOf')(n) || K2('ofcDefault')(D2, n.ofc.r)), sel: -1, hist: [], fut: [] }); O.saved = JSON.stringify(K2('ofeOut')(n).d || null); return O; };
    const m = nation(r, 1), O = edit(m); K2('ofeSet')('meadhall'); assert.equal(O.hist.length, 1, `${r}: one step`);
    assert.deepEqual([O.d.f, O.d.wp, O.d.wc], [SET.floor, SET.paper, SET.paint], r); for (const k of all) assert.ok(O.d.p.some(q => q.k === k), `${r}: ${k}`);
    for (const q of O.d.p.filter(q => D2.cat[q.k] && !(r === 'circle' && q.k === 'c_meadraven'))) assert.ok(K2('ofeFits')(D2.rooms[r], D2.cat[q.k], q.x, q.y, q.a), `${r}: ${q.k} inside the walls`);
    { const h = O.d.p.find(q => q.k === 'm_meadhearth'); over[r] = K2('ofeOver')(h, { p: O.d.p.filter(q => q !== h) }); }
    assert.equal(K2('ofeOut')(m).dropped, 0, `${r}: it all stays`);
    const n = nation(r); edit(n); K2('ofeSet')('meadhall'); assert.ok(!/mead/.test(JSON.stringify(K2('ofeOut')(n).d || {})), `${r}: tried on, not saved`);
  }
  for (const r of CLEAR) assert.equal(over[r], 0, `${r}: the hearth lies on nothing but the carpet`);
  for (const r of Object.keys(over)) assert.ok(r === 'circle' || over[r] <= 60, `${r}: ${over[r]}`);
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) {
    assert.ok(!/mead/i.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), /mead/, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), /mead/, `${t}: owned, whatever the Shop sells`);
  }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1));
  assert.match(a, /^<p class="hint ofe-hint">Ten complete offices: six the reward of an achievement, two gifts, one the reward of a story, one from the Shop\./, 'the Shop’s that it sells, and no other');
  assert.match(a, /<b>The Mead Hall<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="meadhall">Try it on<\/button><button type="button" class="btn small" data-ofe="shop" data-v="meadhall">See the pack/);
  assert.ok(b.indexOf('The Mead Hall') < b.indexOf('Tea Pavilion'), 'first once it is the nation’s'); assert.match(b, /Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="meadhall">Furnish with it<\/button><\/div>/);
});

/* ── Skald's Hall ── */
const E = createRequire(import.meta.url)('../src/anthem.js'), SK = 'skald', fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);
const rec = { s: 7, v: 2, st: SK, mo: 'solemn', k: 9, sc: 'minor', bpm: 72, du: 30, ins: ['harp', 'choir', 'taiko'] }, recMaj = { s: 9, v: 2, st: SK, mo: 'heroic', k: 0, sc: 'major', bpm: 76, du: 45, ins: ['flute', 'harp', 'choir', 'drums'] };

test('Skald’s Hall comes after every older style of the composer, the game and the server, of version 2, and never the Club’s', () => {
  assert.equal(E.STYLES[29], SK); assert.equal(E.STYLES[28], 'musichall', 'after every older style, so no index moves'); assert.deepEqual(SV.STYLES, E.STYLES);
  const sty = vm.runInNewContext(cut('const AN_STY=', ',AN_STY_C=').replace('const AN_STY=', '')); assert.deepEqual(J(sty), E.STYLES); assert.equal(E.NAMES[SK], 'Skald’s Hall');
  assert.ok(E.V2_STY.includes(SK) && !E.CLUB_STYLES.includes(SK)); assert.equal(E.need({ ...rec, v: 1 }), 2); assert.equal(anNeed(anNorm(rec)), 2); assert.equal(anNorm({ ...rec, v: 1 }), null); assert.ok(!anPremium(anNorm(rec)));
  for (const w of ["['Saga Pack',['skald']]", "skald:'Skald’s Hall',", 'skald:72,', "skald:['harp','choir','taiko'],", "skald:['an-skald','sagapack','Saga Pack']", "comes with the ${AN_SHOP[st][2]} in the Shop`"]) assert.ok(src.includes(w), w);
});

test('it composes: a lyre’s tune over low voices and a slow drum, every bar filled, pinned', () => {
  const S = E._ST[SK], rh = E._RH[S.rh]; assert.equal(S.dr, SK); assert.equal(S.kt, SK);
  for (const k of ['m', 'f', 'h', 'e']) for (const r of rh[k]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), 4 * E.TPB, `${k} ${r}`);
  for (const pat of [E._DR[SK], E._KIT[SK]]) for (const k of ['g1', 'g2', 'f']) for (const [L, s] of Object.entries(pat[k])) assert.equal(s.replace(/ /g, '').length, 16, `${k} ${L}`);
  const a = E.compose(rec), b = E.compose(recMaj);
  assert.equal(a.lead, 'harp', 'the lyre leads'); assert.equal(a.roles.choir, 'drone', 'the voices hold their note under it'); assert.equal(a.roles.taiko, 'rhythm'); assert.equal(a.bpb, 4);
  for (const x of [a, b]) for (const [i, tr] of Object.entries(x.tracks)) { assert.ok(tr.length > 4, `${i} plays`); for (const n of tr) assert.ok(n.every(Number.isFinite) && n[1] > 0 && n[0] + n[1] <= x.endT + 1, `${i}: ${n}`); }
  assert.deepEqual(E.compose(J(rec)), a, 'the same recipe, the same notes');
  /* pinned like every style: a change here changes anthems nations have adopted */
  assert.equal(fp(a), '0524daac6c45c4c1'); assert.equal(fp(b), '09f3fc23d72fdadf');
  for (const du of [15, 30, 45, 60, 75, 90]) for (const ts of [undefined, '6/8', '5/4', '7/8']) for (let s = 1; s < 6; s++) { const x = E.compose({ ...rec, s, du, ...(ts ? { ts } : {}), ins: [['harp', 'choir', 'taiko'], ['strings'], ['guitar', 'kit', 'bassgtr'], ['organ', 'flute', 'drums'], ['chip', 'claps', 'synpad']][s - 1] }); const secs = x.endT / E.TPB * 60 / x.bpm; assert.ok(Object.values(x.tracks).every(t => t.length) && secs > du * .4 && secs < du * 1.6, `${du} s in ${ts || 'its own'}: ${secs}`); }
});

test('the server saves new music in it only for a nation whose finery lists the piece, and keeps what was adopted', () => {
  assert.equal(SV.SHOP_STYLES.skald, 'an-skald'); assert.equal(KINDS[SV.SHOP_STYLES.skald], 'anthem');
  const was = { anth: { s: 1, v: 1, st: 'folk', mo: 'peaceful', k: 0, sc: 'major', bpm: 96, du: 30, ins: ['flute'], nm: 'Old', at: 111 } }, now = 9000;
  let n = { anth: { ...rec, nm: 'The Long Ship' } }; assert.equal(anNeedsPiece(n, was), 'an-skald'); assert.ok(!anNeedsClub(n, was));
  assert.equal(anSettle(n, was, now, true, []), 'pack', 'the Club does not open it'); assert.equal(n.anth.nm, 'Old', 'the anthem before stays');
  n = { anth: { ...rec, nm: 'The Long Ship' } }; assert.equal(anSettle(n, {}, now), 'pack'); assert.ok(!('anth' in n), 'none before: none saved');
  for (const own of [null, undefined, 'an-skald', { 0: 'an-skald' }]) { n = { anth: { ...rec, nm: 'x' } }; assert.equal(anSettle(n, was, now, false, own), 'pack', 'a list or nothing'); }
  n = { anth: { ...rec, nm: 'The Long Ship' } }; assert.equal(anSettle(n, was, now, false, ['sh-linden', 'an-skald']), 'stamped'); assert.equal(n.anth.at, now);
  /* adopted, then the pack gone (a refund): kept, and it may be given another title, but no new music */
  const kept = { anth: { ...n.anth } }; let m = { anth: { ...rec, nm: 'The Long Ship' } }; assert.equal(anNeedsPiece(m, kept), ''); assert.equal(anSettle(m, kept, now + 1), 'kept'); assert.equal(m.anth.at, now);
  m = { anth: { ...rec, nm: 'Another name' } }; assert.equal(anSettle(m, kept, now + 1), 'stamped'); m = { anth: { ...rec, s: 8, nm: 'x' } }; assert.equal(anSettle(m, kept, now + 1), 'pack');
  assert.equal(anNeedsPiece({ anth: { ...was.anth, s: 2 } }, was), '', 'any other style reads nothing more');
  const civic = read('functions/civic.js'); assert.match(civic, /if \(anNeedsPiece\(n, before\)\) \{ const fin = await read\('finery\/' \+ who\.uid\); own = fin\.exists \? fin\.get\('c'\) : \[\]; \}\s+const k = anSettle\(n, before, now, club, own\);/);
});
