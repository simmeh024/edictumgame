// The Once Upon a Nation Pack (2 January 2027): thirty-five pieces out of the old tales for €1.99, permanent, offered once its
// Paddle price is set. Its catalogue entry; each piece registered, drawn and put in its place; the three backs it brings to the
// Par Pari cards; the engraving, the metal and the shape on the nation's money; the Gingerbread Cabinet (src/office/decor.json);
// the Midnight Galop (src/anthem.js); the two hats and the nose; and the mushrooms and the briar on the land.
//   node --test test/once-upon.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { PP_PACK_BACKS, ppPackBackSvg } from '../functions/parpari-core.js';
import { AN as SV, anNorm, anNeed, anPremium } from '../functions/anthem-rules.js';
import { gameSource } from '../game/source.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.talepack;
const mine = read('game/parts/js/2027-01-09-once-upon.js'), art = read('game/lazy/ouart.js'), css = read('game/parts/css/2027-01-09-once-upon.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = {
  'sh-storybook': 'shield', 'c-frogprince': 'charge', 'e-glassslipper': 'emblem', 'fp-mattresses': 'fpat', 'f-mirrormirror': 'frame', 'p-breadcrumbs': 'pattern', 'pn-beanstalk': 'pin',
  'te-toadstool': 'territory', 'tb-briar': 'boundary', 'hx-fairyglass': 'mapcol', 'pl-popbook': 'poster', 't-everafter': 'title', 'cd-faraway': 'card', 's-happily': 'stamp',
  'a-witchbrew': 'accent', 'in-midnight': 'inscription', 'ps-pumpkin': 'ppshape', 'm-braid': 'motto', 'lp-i-chapter': 'paper', 'ls-ou-apple': 'seal', 'lg-ou-theend': 'sign',
  'lm-wolfpost': 'postmark', 'rp-bonnet': 'portrait', 'rp-redhood': 'portrait', 'rp-growingnose': 'portrait', 'cn-spinwheel': 'cunote', 'cm-strawgold': 'cumetal', 'cs-magicbean': 'cushape',
  'np-covers': 'plate', 'mo-cowcame': 'dome', 'pb-redwolf': 'ppback', 'pb-twelve': 'ppback', 'pb-threebears': 'ppback', 'of-gingerbread': 'office', 'an-galop': 'anthem' };

test('the catalogue: €1.99 once, giftable, thirty-five pieces, no window of its own', () => {
  assert.equal(P.name, 'Once Upon a Nation Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 199); assert.equal(P.added, '2027-01-02');
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set'); assert.ok(!P.from && !P.until, 'it stays in the Shop');
  assert.deepEqual([...P.grants].sort(), Object.keys(KINDS).sort()); assert.equal(P.grants.length, 35);
  for (const [p, Q] of Object.entries(C)) if (p !== 'talepack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, told about on the pack’s page, and the pack known everywhere', () => {
  const block = cut('/* the Once Upon a Nation Pack (', "add(id,k,n,'talepack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};');
  for (const id of Object.keys(KINDS).filter(id => KINDS[id] !== 'title')) /* an epithet says its own */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  for (const w of ["if(shopOwns('talepack'))out.push(...SHOP_IDS.talepack);", "p==='talepack'?shopOuWorn(n,c):", "talepack:'the Once Upon a Nation Pack'", "talepack:'Once Upon a Nation Pack'"]) assert.ok(src.includes(w), w);
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'talepack'/); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'signpack','pppass','talepack'\]/, 'a product joins at the end, so no index moves');
});

test('each piece is drawn: its hooks, its styles, and the painted pictures in a lazy page of their own', () => {
  for (const w of ["CZ_SHIELDS.storybook='Open storybook'", 'CZ_CHB.frogprince', 'FG_PAT.mattresses=', "CZ_FR['f-mirrormirror']=", "p!=='p-breadcrumbs'", "CU_LOCK.pat.spinwheel='cn-spinwheel'", "CU_LOCK.met.strawgold='cm-strawgold'", "CU_LOCK.shape.magicbean='cs-magicbean'", 'PST_LOOKS.popbook={', "te!=='te-toadstool'", "tb!=='tb-briar'"]) assert.ok(mine.includes(w), w);
  for (const w of ['.hero.cd-faraway', '.shop-cm.cd-faraway', '.lp-i-chapter', '.dm-wax.ls-ou-apple', '.dm-pm.lm-wolfpost', '.np-covers', '[data-a="witchbrew"]', '.mf-braid']) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css)); assert.match(mine, /^\/\*@eager: /, 'the part stays with the game, and says why'); assert.ok(mine.includes('LZ_API.ouart=()=>({OUK'), 'the game lends the page its tools');
  for (const w of ['frame, banner, finish, border, land, small, stamp, midnight, coach: stampCoach, theend, wheels, coin, draw, pst']) assert.ok(art.includes(w), w);
  for (const w of ['pstRender=(f=>async', "MAP_LAYERS.unshift(ouLay('land'));MAP_LAYERS.push(ouLay('over'));"]) assert.ok(mine.includes(w), w);
  /* a picture is only handed over when the list names it (pkUrl), and every picture the styles wait for is one the part sets */
  const pk = vm.runInNewContext('[...' + cut('const PK_OU=', ';\n').replace('const PK_OU=', '') + ']'), has = [...mine.slice(mine.indexOf('const ouSet='), mine.indexOf('function ouArt(')).matchAll(/'([a-z]+)'/g)].map(m => m[1]);
  for (const k of ['scene:talepack', 'dome:mo-cowcame', 'pin:pn-beanstalk', 'card:far', 'wax:apple', 'post:wolf', 'paper:moon', 'paper:tower', 'paper:plate']) assert.ok(pk.includes(k), k);
  for (const v of new Set([...css.matchAll(/var\(--ou-([a-z]{3,}),/g)].map(m => m[1]))) assert.ok(has.includes(v), v);
  for (const k of ['page', 'chap', 'wood', 'braid', 'night', 'tower', 'moon', 'plate']) assert.ok(has.includes(k) && pk.includes('paper:' + k), k);
});

test('three backs for the Par Pari cards', () => {
  for (const [k, nm] of [['redwolf', 'Red and the Wolf'], ['twelve', 'Twelve O’Clock'], ['threebears', 'The Three Bears']]) {
    assert.equal(PP_PACK_BACKS[k], nm); assert.ok(src.includes(`['pb-${k}','ppback','${nm}']`), nm); const b = ppPackBackSvg(k);
    /* drawn by the module the server shares, with no id in it (two may stand side by side) */
    assert.ok(b.length > 3000 && b.length < 30000 && !/undefined|NaN|\bid=|url\(/.test(b), `${k}: ${b.length}`); for (const t of ['g', 'svg']) assert.equal((b.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (b.match(new RegExp(`</${t}>`, 'g')) || []).length, `${k} ${t}`);
  }
});

/* ── the Gingerbread Cabinet ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8'));
const SET = { floor: 'outiles', paper: 'ouicing', paint: 'ouginger', carpet: 'c_oupep', sofa: 's_oubed', desk: 'd_ouchoc', lamp: 'l_oupump' }, SIG = 'm_oufrog', ROOM = 'The Gingerbread Cabinet', LOCK = 'gingercabinet';
const MORE = ['c_outrail', 'm_ouoven', 'm_ouwheel', 'm_oubears', 'm_oustalk', 'm_ouslip'];
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Gingerbread Cabinet in the catalogue: eight parts and six loose pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === LOCK); assert.ok(s); assert.equal(s.name, ROOM); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined); assert.equal(s, decor.sets.at(-1), 'the last of the sets');
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.equal(s.sig[0], SIG); assert.equal(s.seats, undefined, 'the sofas stay'); assert.ok(s.alt.length >= 4 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === ROOM && o.lock === LOCK, o && o.id);
  const F = webp('floor_outiles.webp'), T = webp('th_floor_outiles.webp'); assert.deepEqual([F.w, F.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(F.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 3); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => decor.cat[k].lock === LOCK); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), SIG, ...MORE].sort()); assert.ok(all.every(k => /^[a-z]_ou/.test(k)), 'names of the pack’s own');
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.set === ROOM && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    assert.ok(x0 - c.ox <= 16 && y0 - c.oy <= 16 && c.ox + c.w - x1 <= 32 && c.oy + c.h - y1 <= 32, `${id}: cut close`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_ouchoc.lead, [0, -72, 0], 'the leader sits on the mattresses, behind the chocolate');
  assert.ok(decor.cat.l_oupump.glow.every(g => g.length === 6 && hex(g[3])), 'the pumpkin lights the room');
  /* the Shop's pictures of the cabinet and of the music */
  for (const [f, w, h] of [['ou_gingerbread', 1120, 700], ['ou_gingerbread_s', 320, 200], ['ou_galop', 1120, 523], ['ou_galop_s', 320, 149]]) { const p = webp(f + '.webp'); assert.deepEqual([p.w, p.h], [w, h], f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the bonnet, the hood and the nose are pieces of the portrait, and the leader at the desk wears them too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8'));
  for (const p of [core.w[72], core.w[73], core.x[56]]) assert.ok(p.length > 300 && !/NaN|undefined/.test(p), 'its picture from above'); assert.match(mine, /const OU_W=72,OU_X=56;/, 'the same numbers as in scripts/office-leader-pieces.mjs');
  assert.ok(+(src.match(/w:num\(L\.w,0,(\d+)\)/) || [])[1] >= 74 && +(src.match(/x:num\(L\.x,0,(\d+)\)/) || [])[1] >= 57, 'the office takes them'); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 13, 'and an open game fetches the picture'); assert.ok(+(src.match(/OFC_DV='(\d+)'/) || [])[1] >= 14);
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-gingerbread' && !!n.own && c === n.cz, shopSells: p => sells && p === 'talepack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true), mineIn = x => /"(._)?ou(tiles|icing|ginger|pep|bed|choc|pump|frog)/.test(JSON.stringify(x)); assert.equal(K('ofcHasSet')(nation('oval'), LOCK), false); assert.equal(K('ofcHasSet')(nation('oval', 1), LOCK), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, LOCK), false, 'never a computer nation’s');
  assert.equal(K('ofeEarn')(D.cat.d_ouchoc), 'Part of the Once Upon a Nation Pack in the Shop');
  const all = [...Object.values(SET).slice(3), SIG], over = {};
  for (const r of Object.keys(D.rooms)) {
    const { ctx, K: K2, J: D2 } = editor(true), edit = n => { ctx.S.nation = n; const O = K2('OFE'); Object.assign(O, { on: true, d: K2('ofeFrom')(K2('ofcDecOf')(n) || K2('ofcDefault')(D2, n.ofc.r)), sel: -1, hist: [], fut: [] }); O.saved = JSON.stringify(K2('ofeOut')(n).d || null); return O; };
    const m = nation(r, 1), O = edit(m); K2('ofeSet')(LOCK); assert.equal(O.hist.length, 1, `${r}: one step`);
    assert.deepEqual([O.d.f, O.d.wp, O.d.wc], [SET.floor, SET.paper, SET.paint], r); for (const k of all) assert.ok(O.d.p.some(q => q.k === k), `${r}: ${k}`);
    for (const q of O.d.p.filter(q => D2.cat[q.k] && !(r === 'circle' && q.k === SET.carpet))) assert.ok(K2('ofeFits')(D2.rooms[r], D2.cat[q.k], q.x, q.y, q.a), `${r}: ${q.k} inside the walls`);
    { const h = O.d.p.find(q => q.k === SIG); over[r] = K2('ofeOver')(h, { p: O.d.p.filter(q => q !== h) }); }
    assert.equal(K2('ofeOut')(m).dropped, 0, `${r}: it all stays`);
    const n = nation(r), O2 = edit(n), was = JSON.stringify(K2('ofeOut')(n).d), first = JSON.stringify(O2.d); K2('ofeSet')(LOCK); assert.ok(!mineIn(K2('ofeOut')(n).d || {}), `${r}: tried on, not saved`);
    assert.equal(JSON.stringify(K2('ofeOut')(n).d), was, `${r}: and the room is as it was`);
    K2('ofeTakeOff')(); assert.equal(JSON.stringify(K2('ofeFrom')({ r, ...JSON.parse(first), p: O2.d.p.map(q => [q.k, q.x, q.y, q.a]) }).p), JSON.stringify(JSON.parse(first).p), `${r}: taken off, the same`);
  }
  assert.deepEqual(Object.entries(over).filter(([r, v]) => v > 12 && r !== 'circle') /* a foot may touch a leg in the small rooms; the Circle's round table fills its floor */, [], 'the frog waits on the floor, and on nobody’s chair');
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  const any = /_ou(pep|bed|choc|pump|frog|trail|oven|wheel|bears|stalk|slip)|ou(tiles|icing|ginger)|gingercabinet|Gingerbread Cabinet/;
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) { assert.ok(!any.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), any, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), any, `${t}: owned, whatever the Shop sells`); }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1));
  assert.match(a, /<b>The Gingerbread Cabinet<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /Not yours<\/span><button type="button" class="btn small ghost" data-ofe="set" data-v="gingercabinet">Try it on<\/button><button type="button" class="btn small" data-ofe="shop" data-v="gingercabinet">See the pack/);
  assert.ok(b.indexOf(ROOM) < b.indexOf('Tea Pavilion'), 'first once it is the nation’s'); assert.match(b, /Yours<\/span><button type="button" class="btn small" data-ofe="set" data-v="gingercabinet">Furnish with it<\/button><\/div>/);
});

/* ── the Midnight Galop ── */
const E = createRequire(import.meta.url)('../src/anthem.js'), SK = 'galop', fp = a => createHash('sha256').update(JSON.stringify(a.tracks)).digest('hex').slice(0, 16);
const rec = { s: 21, v: 2, st: SK, mo: 'playful', k: 2, sc: 'major', bpm: 152, du: 45, ins: ['harp', 'strings', 'harpsi', 'bassgtr', 'flute', 'kit'] }, recMin = { s: 9, v: 2, st: SK, mo: 'solemn', k: 9, sc: 'minor', bpm: 120, du: 30, ins: ['strings', 'piano', 'organ', 'drums'] };

test('the Midnight Galop is the last style of the composer, the game and the server, of version 2, and never the Club’s', () => {
  assert.equal(E.STYLES.at(-1), SK); assert.equal(E.STYLES.at(-2), 'tablemusic', 'after every older style, so no index moves'); assert.deepEqual(SV.STYLES, E.STYLES); assert.equal(E.NAMES[SK], 'Midnight Galop');
  const sty = vm.runInNewContext(cut('const AN_STY=', ',AN_STY_C=').replace('const AN_STY=', '')); assert.deepEqual(J(sty), E.STYLES); assert.equal(SV.SHOP_STYLES.galop, 'an-galop'); assert.equal(KINDS[SV.SHOP_STYLES.galop], 'anthem');
  assert.ok(E.V2_STY.includes(SK) && !E.CLUB_STYLES.includes(SK)); assert.equal(E.need({ ...rec, v: 1 }), 2); assert.equal(anNeed(anNorm(rec)), 2); assert.equal(anNorm({ ...rec, v: 1 }), null); assert.ok(!anPremium(anNorm(rec)));
  for (const w of ["['Once Upon a Nation Pack',['galop']]]", "galop:'Midnight Galop',", 'galop:152}', "galop:['harp','strings','harpsi','bassgtr','flute','kit']}", "galop:['an-galop','talepack','Once Upon a Nation Pack']"]) assert.ok(src.includes(w), w);
  for (const i of rec.ins) assert.ok(E.CLUB_INSTS && !E.CLUB_INSTS.includes(i), `${i} is everybody’s`);
});

test('it composes: the tune on a musical box, the chords plucked between the beats, hooves, and a clock that strikes twelve, pinned', () => {
  const S = E._ST[SK], rh = E._RH[S.rh], BAR = 4 * E.TPB; assert.equal(S.dr, SK); assert.equal(S.kt, SK); assert.equal(S.bpb, 4);
  for (const k of ['m', 'f', 'h', 'e']) for (const r of rh[k]) assert.equal(E._rhTicks(r, rh.u).reduce((a, b) => a + b, 0), BAR, `${k} ${r}`);
  for (const pat of [E._DR[SK], E._KIT[SK]]) for (const k of ['g1', 'g2', 'f']) for (const [L, s] of Object.entries(pat[k])) assert.equal(s.replace(/ /g, '').length, 16, `${k} ${L}`);
  const a = E.compose(rec), b = E.compose(recMin), keys = (x, lo, hi) => x.tracks.kit.filter(n => n[2] >= lo && n[2] <= hi);
  assert.equal(a.lead, 'harp'); assert.equal(a.roles.bassgtr, 'bass'); assert.equal(a.roles.strings, 'oompah'); assert.equal(a.bpb, 4);
  /* the musical box: every note of the tune, the same note on its own comb */
  const tune = new Map(); for (const n of a.tracks.harp) if (!tune.has(n[0]) || tune.get(n[0]) < n[2]) tune.set(n[0], n[2]);
  assert.equal(keys(a, 1, 32).length, tune.size); for (const n of keys(a, 1, 32)) assert.ok((n[2] + 71 - tune.get(n[0])) % 12 === 0, `a tooth at ${n[0]}`);
  /* the clock: twelve strokes of one note, evenly, the twelfth on the last chord; on every beat where the anthem is short */
  for (const [x, step] of [[a, 2 * E.TPB], [E.compose({ ...rec, du: 15 }), E.TPB]]) { const s = keys(x, 84, 95); assert.equal(s.length, 12); assert.equal(new Set(s.map(n => n[2])).size, 1); assert.equal(s.at(-1)[0], x.finT); assert.ok(s.every((n, i) => !i || n[0] - s[i - 1][0] === step), s.map(n => n[0]).join()); }
  /* the hooves: the near ones on one and three, the off ones on two and four; the plucked chords never on a beat, but for the last */
  assert.ok(keys(a, 77, 77).some(n => n[0] % BAR === 0) && keys(a, 78, 78).some(n => n[0] % BAR === E.TPB), 'the hooves'); const top = a.tracks.strings.filter(n => n[0] < a.finT && n[2] > 53 && n[4] === 2) /* not the bars in which the strings help the tune along */; assert.ok(top.length > 100 && top.every(n => n[0] % E.TPB === E.TPB / 2), 'plucked between the beats');
  assert.ok(!b.tracks.kit && Object.values(b.tracks).every(t => t.length), 'without the kit: no box, no clock, and the rest plays'); for (const f of ['box', 'twelve', 'hurry']) assert.ok(E.STYLES.every(x => x === SK || !E._ST[x][f]), `no other style has ${f}`);
  /* A and B end on the dominant; the refrain, its return and the codas on the tonic, as in every style */
  for (const [k, end] of [['A', /V7$/], ['B', /V7$/], ['C', /V7 I$/], ['R', /V7 I$/], ['E2', / I$/], ['E3', / I$/]]) for (const [p] of E._YPROG[SK][k]) assert.match(p, end, `${k}: ${p}`);
  for (const x of [a, b]) for (const [i, tr] of Object.entries(x.tracks)) { assert.ok(tr.length > 4, `${i} plays`); for (const n of tr) assert.ok(n.every(Number.isFinite) && n[1] > 0 && n[0] < x.endT + 1, `${i}: ${n}`); }
  assert.deepEqual(E.compose(J(rec)), a, 'the same recipe, the same notes');
  /* pinned like every style: a change here changes anthems nations have adopted */
  assert.equal(fp(a), 'e9c05b4656fef461'); assert.equal(fp(b), 'f048ccec3c173ec3');
  for (const du of [15, 30, 45, 60, 75, 90]) for (const ts of [undefined, '6/8', '5/4', '7/8']) for (let s = 1; s < 6; s++) { const x = E.compose({ ...rec, s, du, ...(ts ? { ts } : {}), ins: [['harp', 'kit', 'bassgtr'], ['strings'], ['guitar', 'kit', 'bassgtr'], ['organ', 'flute', 'drums'], ['chip', 'claps', 'synpad']][s - 1] }); const secs = x.endT / E.TPB * 60 / x.bpm; assert.ok(Object.values(x.tracks).every(t => t.length) && secs > du * .4 && secs < du * 1.6, `${du} s in ${ts || 'its own'}: ${secs}`); }
});
