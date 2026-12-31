// The Retro Pack (24 December 2026): thirty-five pieces of the seventies for €1.99, permanent, offered once its Paddle
// price is set. Its catalogue entry; each piece registered, drawn and put in its place; the four backs it brings to the
// Par Pari cards; the Sunken Lounge, whose ring of seats takes the place of the sofas (src/office/decor.json); the
// headphones and the sunglasses; and Roller Rink, held to the nation's finery (src/anthem.js, functions/anthem-rules.js).
//   node --test test/retro-pack.test.mjs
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
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.retropack;
const mine = read('game/parts/js/2026-12-24-retro-pack.js'), art = read('game/lazy/retroart.js'), css = read('game/parts/css/2026-12-24-retro-pack.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'sh-plectrum': 'shield', 'c-skate': 'charge', 'e-skate': 'emblem', 'fp-ribbon': 'fpat', 'f-tvset': 'frame', 'p-lounge': 'pattern', 'pn-tvtower': 'pin',
  'te-shag': 'territory', 'tb-cord': 'boundary', 'hx-cola': 'mapcol', 'pl-testcard': 'poster', 't-groovy': 'title', 'cd-coastroad': 'card', 's-astv': 'stamp',
  'a-disco': 'accent', 'in-standby': 'inscription', 'ps-cassette': 'ppshape', 'm-splitflap': 'motto', 'lp-i-fanfold': 'paper', 'ls-rt-disc': 'seal', 'lg-rt-tuned': 'sign', 'lm-caravan': 'postmark',
  'rp-headphones': 'portrait', 'rp-shades': 'portrait', 'cn-opart': 'cunote', 'cm-chrome': 'cumetal', 'cs-daisy': 'cushape', 'np-tape': 'plate', 'mo-jukebox': 'dome',
  'of-lounge': 'office', 'an-rink': 'anthem', 'pb-album': 'ppback', 'pb-mirror': 'ppback', 'pb-flower': 'ppback', 'pb-lava': 'ppback' };
const BACKS = { album: 'Double Album', mirror: 'Mirror Ball', flower: 'Flower Power', lava: 'Lava Lamp' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-sweatband', 'rp-butterfly'];

test('the catalogue: €1.99 once, giftable, thirty-seven pieces, no window of its own', () => {
  assert.equal(P.name, 'Retro Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 199);
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set'); assert.ok(!P.from && !P.until, 'it stays in the Shop');
  assert.deepEqual(P.grants, [...Object.keys(KINDS), ...LATER]); assert.equal(P.grants.length, 37); assert.equal(new Set(Object.values(KINDS)).size, 31, 'a piece for every kind, two for the portrait and four for the cards');
  for (const [p, Q] of Object.entries(C)) if (p !== 'retropack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, told about on the pack’s page, and the pack known everywhere', () => {
  const block = cut('/* the Retro Pack (24 December', "add(id,k,n,'retropack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};');
  for (const id of Object.keys(KINDS).filter(id => !['e-skate', 't-groovy'].includes(id))) /* an emblem says its charge’s, an epithet its own */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  for (const w of ["if(shopOwns('retropack'))out.push(...SHOP_IDS.retropack);", "p==='retropack'?shopRtWorn(n,c):", "retropack:'the Retro Pack'", "retropack:'Retro Pack'"]) assert.ok(src.includes(w), w);
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'retropack'/); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'sagapack','retropack',/, 'after every older product, so no index moves');
});

test('each piece is drawn: its hooks, its styles, and the painted pictures in a lazy page of their own', () => {
  for (const w of ["CZ_SHIELDS.plectrum='Plectrum'", 'FG_PAT.ribbon=', "CZ_FR['f-tvset']=", 'PATTERNS.ribbon=', "CU_LOCK.pat.opart='cn-opart'", "CU_LOCK.met.chrome='cm-chrome'", "CU_LOCK.shape.daisy='cs-daisy'", 'PST_LOOKS.testcard={']) assert.ok(mine.includes(w), w);
  for (const w of ["case 'ps-cassette':outline=", "te==='te-shag'", "tb==='tb-cord'", "sgPinLayer('pn-tvtower',"]) assert.ok(src.includes(w), w);
  for (const w of ['.hero.cd-coastroad{', '.shop-cm.cd-coastroad{', '.bub.lpx.lp-i-fanfold{', '.dm-wax.ls-rt-disc{', '.dm-pm.lm-caravan', '.np-tape', '[data-accent="disco"]', '.mf-splitflap::after{']) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css));
  assert.ok(/const \{RTK\} = G;/.test(art)); assert.ok(mine.includes('LZ_API.retroart=()=>({RTK})'), 'the game lends it its tools');
  assert.match(src, /const PK_RETRO=new Set\(\['scene:retropack','dome:mo-jukebox','pin:pn-tvtower','card:coastroad','wax:disc','post:caravan'\]\)/);
  /* a paper's pictures keep their places over the bubble's own ground (a shorthand there would put both rows of holes at the left) */
  assert.match(css, /\.bub\.lpx\.lp-i-fanfold\{[^}]*background-position:0 0,100% 0,24px 0/);
  /* the part stays with the game, and says why: the cleaners of a save drop a piece they do not know */
  assert.match(mine, /^\/\*@eager: /);
});

test('four backs for the Par Pari cards, each its own picture, the same upside down', () => {
  const all = [];
  for (const [k, n] of Object.entries(BACKS)) {
    assert.equal(PP_PACK_BACKS[k], n); assert.ok(src.includes(`['pb-${k}','ppback','${n}']`), k); const b = ppPackBackSvg(k); all.push(b);
    /* drawn by the module the server shares, with no id in it (two may stand side by side) */
    assert.ok(b.length > 3000 && b.length < 24000 && !/undefined|NaN|\bid=/.test(b), `${k}: ${b.length}`); assert.equal((b.match(/<g[ >]/g) || []).length, (b.match(/<\/g>/g) || []).length, k);
  }
  assert.equal(new Set(all).size, 4);
});

/* ── the Sunken Lounge ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8'));
const SET = { floor: 'loungeteak', paper: 'loungestripe', paint: 'loungecream', carpet: 'c_loungerug', sofa: 's_loungesofa', desk: 'd_loungekidney', lamp: 'l_loungelava' };
const MORE = ['m_loungehifi', 'm_loungebar', 'm_loungetv', 'm_loungebean', 'm_loungecrate'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Sunken Lounge in the catalogue: eight parts and five loose pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === 'lounge'); assert.ok(s); assert.equal(s.name, 'The Sunken Lounge'); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined);
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.deepEqual(s.sig, ['m_loungepit', 640, 440, 0], 'in the middle'); assert.equal(s.seats, 1, 'with seats of its own'); assert.ok(s.alt.length >= 4 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === 'The Sunken Lounge' && o.lock === 'lounge', o && o.id);
  const F = webp('floor_loungeteak.webp'), T = webp('th_floor_loungeteak.webp'); assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(F.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 2); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => /_lounge/.test(k)); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), 'm_loungepit', ...MORE].sort());
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.lock === 'lounge' && c.set === 'The Sunken Lounge' && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_loungekidney.lead, decor.cat.d_icedesk.lead, 'the leader sits where the other sets seat them');
  for (const id of ['l_loungelava', 'm_loungepit']) assert.ok(decor.cat[id].glow.every(g => g.length === 6 && hex(g[3])), `${id} lights the room`);
  /* the Shop's four pictures of the lounge and of the rink */
  for (const [f, w] of [['rt_lounge', 1120], ['rt_lounge_s', 320], ['rt_rink', 1120], ['rt_rink_s', 320]]) { const p = webp(f + '.webp'); assert.equal(p.w, w, f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the headphones and the sunglasses are pieces of the portrait, and the leader at the desk wears them too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8'));
  assert.ok(core.w.length >= 42); assert.ok(core.x.length >= 33); for (const p of [core.w[41], core.x[32]]) assert.ok(p.length > 400 && !/NaN|undefined/.test(p), 'its picture from above');
  assert.ok(+(src.match(/w:num\(L\.w,0,(\d+)\)/) || [])[1] >= 42, 'the office takes them'); assert.ok(+(src.match(/x:num\(L\.x,0,(\d+)\)/) || [])[1] >= 33); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 5, 'and an open game fetches the picture');
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-lounge' && !!n.own && c === n.cz, shopSells: p => sells && p === 'retropack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true); assert.equal(K('ofcHasSet')(nation('oval'), 'lounge'), false); assert.equal(K('ofcHasSet')(nation('oval', 1), 'lounge'), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, 'lounge'), false, 'never a computer nation’s');
  assert.equal(K('ofeEarn')(D.cat.d_loungekidney), 'Part of the Retro Pack in the Shop');
  const all = [...Object.values(SET).slice(3), 'm_loungepit'];
  /* the ring of seats lies clear of every other piece where the room leaves it the space; in the others it covers the least
     it can. The sofas it would lie on make way for it, and the lamps beside them step aside */
  const CLEAR = ['oval', 'throne', 'glass', 'board', 'gilded', 'atrium', 'patriarch', 'sanctum'], over = {};
  for (const r of Object.keys(D.rooms)) {
    const { ctx, K: K2, J: D2 } = editor(true), edit = n => { ctx.S.nation = n; const O = K2('OFE'); Object.assign(O, { on: true, d: K2('ofeFrom')(K2('ofcDecOf')(n) || K2('ofcDefault')(D2, n.ofc.r)), sel: -1, hist: [], fut: [] }); O.saved = JSON.stringify(K2('ofeOut')(n).d || null); return O; };
    const m = nation(r, 1), O = edit(m); K2('ofeSet')('lounge'); assert.equal(O.hist.length, 1, `${r}: one step`);
    assert.deepEqual([O.d.f, O.d.wp, O.d.wc], [SET.floor, SET.paper, SET.paint], r); for (const k of all) if (k !== SET.sofa) assert.ok(O.d.p.some(q => q.k === k), `${r}: ${k}`);
    { const h = O.d.p.find(q => q.k === 'm_loungepit'), under = role => O.d.p.filter(q => K2('ofeRole')(q.k) === role && K2('ofeOver')(h, { p: [q] })).length; assert.equal(under('sofa'), 0, `${r}: no sofa under the seats`);
      if (CLEAR.includes(r)) assert.equal(under('lamp'), 0, `${r}: the lamps stepped aside`); }
    for (const q of O.d.p.filter(q => D2.cat[q.k] && !(r === 'circle' && q.k === 'c_loungerug'))) assert.ok(K2('ofeFits')(D2.rooms[r], D2.cat[q.k], q.x, q.y, q.a), `${r}: ${q.k} inside the walls`);
    { const h = O.d.p.find(q => q.k === 'm_loungepit'); over[r] = K2('ofeOver')(h, { p: O.d.p.filter(q => q !== h) }); }
    assert.equal(K2('ofeOut')(m).dropped, 0, `${r}: it all stays`);
    const n = nation(r), O2 = edit(n), was = JSON.stringify(K2('ofeOut')(n).d), first = JSON.stringify(O2.d); K2('ofeSet')('lounge'); assert.ok(!/"(._)?lounge./.test(JSON.stringify(K2('ofeOut')(n).d || {})), `${r}: tried on, not saved`); /* bd_lounge is the Board Room's own */
    assert.equal(JSON.stringify(K2('ofeOut')(n).d), was, `${r}: and the room is as it was, its own sofas and lamps where they stood`);
    K2('ofeTakeOff')(); assert.equal(JSON.stringify(K2('ofeFrom')({ r, ...JSON.parse(first), p: O2.d.p.map(q => [q.k, q.x, q.y, q.a]) }).p), JSON.stringify(JSON.parse(first).p), `${r}: taken off, the same`);
  }
  for (const r of CLEAR) assert.equal(over[r], 0, `${r}: the seats lie on nothing but the carpet`);
  for (const r of Object.keys(over)) assert.ok(r === 'circle' || over[r] <= (r === 'bunker' ? 110 : 80) /* its map table fills the room */, `${r}: ${over[r]}`);
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) {
    assert.ok(!/lounge(teak|stripe|cream|rug|sofa|kidney|lava|pit|hifi|bar|tv|bean|crate)|Sunken/i.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), /lounge/, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), /lounge/, `${t}: owned, whatever the Shop sells`);
  }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1));
  assert.match(a, /^<p class="hint ofe-hint">Ten complete offices: six the reward of an achievement, two gifts, one the reward of a story, one from the Shop\./, 'the Shop’s that it sells, and no other');
  assert.match(a, /<b>The Sunken Lounge<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="lounge">Try it on<\/button><button type="button" class="btn small" data-ofe="shop" data-v="lounge">See the pack/);
  assert.ok(b.indexOf('The Sunken Lounge') < b.indexOf('Tea Pavilion'), 'first once it is the nation’s'); assert.match(b, /Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="lounge">Furnish with it<\/button><\/div>/);
});

/* ── Roller Rink ── */
const E = createRequire(import.meta.url)('../src/anthem.js'), SK = 'rink', fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);
const rec = { s: 7, v: 2, st: SK, mo: 'energetic', k: 5, sc: 'major', bpm: 118, du: 45, ins: ['strings', 'kit', 'bassgtr', 'guitar', 'claps'] }, recMin = { s: 9, v: 2, st: SK, mo: 'playful', k: 2, sc: 'minor', bpm: 122, du: 30, ins: ['trumpet', 'brass', 'bassgtr', 'drums'] };

test('Roller Rink is a style of the composer, the game and the server, of version 2, and never the Club’s', () => {
  assert.equal(E.STYLES[E.STYLES.indexOf(SK) - 1], 'skald', 'after every older style, so no index moves'); assert.deepEqual(SV.STYLES, E.STYLES);
  const sty = vm.runInNewContext(cut('const AN_STY=', ',AN_STY_C=').replace('const AN_STY=', '')); assert.deepEqual(J(sty), E.STYLES); assert.equal(E.NAMES[SK], 'Roller Rink');
  assert.ok(E.V2_STY.includes(SK) && !E.CLUB_STYLES.includes(SK)); assert.equal(E.need({ ...rec, v: 1 }), 2); assert.equal(anNeed(anNorm(rec)), 2); assert.equal(anNorm({ ...rec, v: 1 }), null); assert.ok(!anPremium(anNorm(rec)));
  for (const w of ["['Retro Pack',['rink']]", "rink:'Roller Rink',", 'rink:118', "rink:['strings','kit','bassgtr','guitar','claps']", "rink:['an-rink','retropack','Retro Pack']", "comes with the ${AN_SHOP[st][2]} in the Shop`"]) assert.ok(src.includes(w), w);
});

test('it composes: high strings over a bass in octaves and four to the floor, every bar filled, pinned', () => {
  const S = E._ST[SK], rh = E._RH[S.rh]; assert.equal(S.dr, SK); assert.equal(S.kt, SK);
  for (const k of ['m', 'f', 'h', 'e']) for (const r of rh[k]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), 4 * E.TPB, `${k} ${r}`);
  for (const pat of [E._DR[SK], E._KIT[SK]]) for (const k of ['g1', 'g2', 'f']) for (const [L, s] of Object.entries(pat[k])) assert.equal(s.replace(/ /g, '').length, 16, `${k} ${L}`);
  const a = E.compose(rec), b = E.compose(recMin);
  assert.equal(a.lead, 'strings', 'the strings lead'); assert.equal(a.roles.bassgtr, 'bass'); assert.equal(a.roles.kit, 'rhythm'); assert.equal(a.bpb, 4);
  /* four to the floor: in a full bar the bass drum falls on every beat, and the bass jumps an octave between its notes */
  const BAR = 4 * E.TPB, kick = new Set(a.tracks.kit.filter(n => n[2] === 35).map(n => n[0])), bars = Math.floor(a.finT / BAR);
  assert.ok([...Array(bars).keys()].filter(i => [0, 1, 2, 3].every(k => kick.has(i * BAR + k * E.TPB))).length >= bars * .6, 'a kick on every beat');
  assert.ok(a.tracks.bassgtr.filter((n, i, t) => i && n[2] - t[i - 1][2] === 12).length > 40, 'octaves');
  /* A and B end on the dominant; the refrain, its return and the codas on the tonic, as in every style */
  for (const [k, end] of [['A', /V7$/], ['B', /V7$/], ['C', /I$/], ['R', /I$/], ['E2', /I$/], ['E3', /I$/]]) for (const [p] of E._YPROG?.[SK]?.[k] || []) assert.match(p, end, `${k}: ${p}`);
  for (const x of [a, b]) for (const [i, tr] of Object.entries(x.tracks)) { assert.ok(tr.length > 4, `${i} plays`); for (const n of tr) assert.ok(n.every(Number.isFinite) && n[1] > 0 && n[0] + n[1] <= x.endT + 1, `${i}: ${n}`); }
  assert.deepEqual(E.compose(J(rec)), a, 'the same recipe, the same notes');
  /* pinned like every style: a change here changes anthems nations have adopted */
  assert.equal(fp(a), '2fdd05b6ba99582e'); assert.equal(fp(b), '24aa2d051671bf30');
  for (const du of [15, 30, 45, 60, 75, 90]) for (const ts of [undefined, '6/8', '5/4', '7/8']) for (let s = 1; s < 6; s++) { const x = E.compose({ ...rec, s, du, ...(ts ? { ts } : {}), ins: [['strings', 'kit', 'bassgtr'], ['strings'], ['guitar', 'kit', 'bassgtr'], ['organ', 'flute', 'drums'], ['chip', 'claps', 'synpad']][s - 1] }); const secs = x.endT / E.TPB * 60 / x.bpm; assert.ok(Object.values(x.tracks).every(t => t.length) && secs > du * .4 && secs < du * 1.6, `${du} s in ${ts || 'its own'}: ${secs}`); }
});

test('the server saves new music in it only for a nation whose finery lists the piece, and keeps what was adopted', () => {
  assert.equal(SV.SHOP_STYLES.rink, 'an-rink'); assert.equal(KINDS[SV.SHOP_STYLES.rink], 'anthem');
  const was = { anth: { s: 1, v: 1, st: 'folk', mo: 'peaceful', k: 0, sc: 'major', bpm: 96, du: 30, ins: ['flute'], nm: 'Old', at: 111 } }, now = 9000;
  let n = { anth: { ...rec, nm: 'Friday at the Rink' } }; assert.equal(anNeedsPiece(n, was), 'an-rink'); assert.ok(!anNeedsClub(n, was));
  assert.equal(anSettle(n, was, now, true, []), 'pack', 'the Club does not open it'); assert.equal(n.anth.nm, 'Old', 'the anthem before stays');
  n = { anth: { ...rec, nm: 'Friday at the Rink' } }; assert.equal(anSettle(n, {}, now), 'pack'); assert.ok(!('anth' in n), 'none before: none saved');
  for (const own of [null, undefined, 'an-rink', { 0: 'an-rink' }]) { n = { anth: { ...rec, nm: 'x' } }; assert.equal(anSettle(n, was, now, false, own), 'pack', 'a list or nothing'); }
  n = { anth: { ...rec, nm: 'Friday at the Rink' } }; assert.equal(anSettle(n, was, now, false, ['sh-plectrum', 'an-rink']), 'stamped'); assert.equal(n.anth.at, now);
  /* adopted, then the pack gone (a refund): kept, and it may be given another title, but no new music */
  const kept = { anth: { ...n.anth } }; let m = { anth: { ...rec, nm: 'Friday at the Rink' } }; assert.equal(anNeedsPiece(m, kept), ''); assert.equal(anSettle(m, kept, now + 1), 'kept'); assert.equal(m.anth.at, now);
  m = { anth: { ...rec, nm: 'Another name' } }; assert.equal(anSettle(m, kept, now + 1), 'stamped'); m = { anth: { ...rec, s: 8, nm: 'x' } }; assert.equal(anSettle(m, kept, now + 1), 'pack');
  assert.equal(anNeedsPiece({ anth: { ...was.anth, s: 2 } }, was), '', 'any other style reads nothing more');
  const civic = read('functions/civic.js'); assert.match(civic, /if \(anNeedsPiece\(n, before\)\) \{ const fin = await read\('finery\/' \+ who\.uid\); own = fin\.exists \? fin\.get\('c'\) : \[\]; \}\s+const k = anSettle\(n, before, now, club, own\);/);
});
