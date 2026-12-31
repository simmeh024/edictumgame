// The Nation Identity Card Pack grows (25 December 2026): twenty more pieces for whoever has the pack or the Founder's
// Package, and its price down to €2.49. The catalogue; each piece registered, told about and drawn; the lines a machine
// reads, with the check digits a real passport has; the strip on the banknotes; the lanyard; and the Visa Hall, an office
// to govern from (src/office/decor.json).
//   node --test test/idcard-pack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')).products, P = CAT.idpack, F = CAT.founder;
const mine = read('game/parts/js/2026-12-25-idcard-pack.js'), art = read('game/lazy/idcardart.js'), css = read('game/parts/css/2026-12-25-idcard-pack.css');
const cut = (a, b, s = src) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return s.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'cd-passport': 'card', 'cd-lamp': 'card', 'cd-boarding': 'card', 'cd-steel': 'card', 'c-finger': 'charge', 'e-finger': 'emblem', 'f-corners': 'frame', 'p-codelines': 'pattern', 'pn-frontier': 'pin', 'te-security': 'territory',
  'tb-perf': 'boundary', 'pl-datapage': 'poster', 't-documented': 'title', 's-certified': 'stamp', 'ps-visa': 'ppshape', 'ls-id-dry': 'seal', 'lg-id-triplicate': 'sign', 'rp-lanyard': 'portrait', 'cx-thread': 'custrip', 'of-visahall': 'office' };
const NEW = Object.keys(KINDS);

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-customscap', 'rp-passport'];

test('the catalogue: €2.49, the fourteen pieces it had, twenty more and two for the portrait, the Founder’s Package’s too, settled again for who has them', () => {
  assert.equal(P.amount, 249); assert.ok(P.giftable && P.kind === 'once' && !P.optional && !P.until);
  assert.equal(P.grants.length, 36); assert.deepEqual(P.grants.slice(14), [...NEW, ...LATER]); assert.ok(P.grants.slice(0, 14).every(id => !KINDS[id]) && P.grants.includes('cd-holo'), 'nothing taken out');
  for (const id of P.grants) assert.ok(F.grants.includes(id), `${id}: the Founder’s Package has it`); assert.equal(F.amount, 999); assert.deepEqual(F.includes, ['idpack']);
  const top = Math.max(...Object.values(CAT).map(p => p.grantsV || 1)); assert.equal(P.grantsV, top, 'accounts settled before are settled again'); assert.equal(F.grantsV, top);
  for (const [p, Q] of Object.entries(CAT)) if (p !== 'idpack' && p !== 'founder') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
});

test('every piece is registered with its kind and its name, and told about on the pack’s page', () => {
  const block = cut('/* the Nation Identity Card Pack grows (25 December', "add(id,k,n,'idpack');");
  for (const [id, k] of Object.entries(KINDS)) assert.ok(block.includes(`['${id}','${k}','`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};'); for (const id of NEW.filter(id => id !== 't-documented')) /* an epithet says itself */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  assert.ok(src.includes("p==='idpack'?shopIdWorn(n,c):"), 'what of it is worn'); assert.match(src, /idpack:\{bg:'#2b3947',say:'Eleven designs/);
});

test('each piece is drawn: its hooks, its styles, and the large pictures in a lazy page of their own', () => {
  for (const w of ["CZ_CHB.finger='", "EMBLEMS['e-finger']='Fingerprint'", "CZ_FR['f-corners']=", "CTG_TE.push('te-security')", "CTG_TB.push('tb-perf')", 'PST_LOOKS.datapage={', "sgPinLayer('pn-frontier',", "PT_SHOP['x'+IDC_X]='rp-lanyard'"]) assert.ok(mine.includes(w), w);
  for (const w of ["te==='te-security'", "tb==='tb-perf'", "id==='pl-datapage'?idcPosterMini(n)", "5:'cx-thread'"]) assert.ok(src.includes(w), w);
  for (const c of ['passport', 'lamp', 'boarding', 'steel']) for (const w of [`.hero.cd-${c}{`, `.shop-cm.cd-${c}{`]) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css + art)); assert.ok(/const \{ IDK \} = G;/.test(art) && mine.includes('LZ_API.idcardart=()=>({IDK})'), 'the game lends it its tools');
  assert.match(src, /const PK_IDC=new Set\(\['pin:pn-frontier',/); assert.match(mine, /^\/\*@eager: /, 'the part stays with the game, and says why');
  /* the lamp stands still for whoever wants that, by the device's own wish and by the game's two switches */
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.idc-win,\.idc-beam\{animation:none/); for (const w of [':root[data-motion="reduce"] .idc-cnt', ':root[data-noflash] .idc-cnt']) assert.ok(css.includes(w), w);
});

/* the kit, cut from the part, with the two small kits it takes its tools from */
const kit = (() => { const none = new Proxy({}, { get: () => () => '' }), ctx = vm.createContext({ SGK: none, RTK: none, idSerial: () => 'NR 0427 1936 K', ppCode: n => String(n && n.name || '').toUpperCase().replace(/[^A-Z]/g, '').padEnd(3, 'X').slice(0, 3) }); return vm.runInContext(cut('const IDK=', '\n/* the nation whose banner', mine).replace('const IDK=', 'var IDK=') + ';IDK', ctx); })();
/* ICAO 9303: A to Z are 10 to 35, a filler nothing, weighed 7, 3, 1 */
const digit = s => [...s].reduce((a, c, i) => a + (c === '<' ? 0 : c < 'A' ? +c : c.charCodeAt(0) - 55) * [7, 3, 1][i % 3], 0) % 10;

test('the lines a machine reads: forty-four to a line, capitals, figures and fillers, the dates with their check digits', () => {
  const t = Date.UTC(2026, 11, 23, 9);
  const N = [{ name: 'Norvheim', motto: 'Strength Through Paperwork', capital: 'Port Alder', pretitle: 'Republic', founded: t }, { name: 'Østrånd & Łódź', motto: '¿Qué? — sí', capital: 'Ålborg', founded: t }, { name: 'The Extraordinarily Long Confederation of Sovereign Isles', motto: 'x'.repeat(200), capital: '' , founded: 0 }, { name: '東京', motto: null }, {}, null];
  for (const n of N) { const m = kit.mrz(n); assert.equal(m.length, 3); for (const l of m) assert.match(l, /^[A-Z0-9<]{44}$/, JSON.stringify(n)); assert.equal(+m[1][19], digit(m[1].slice(13, 19)), 'born'); assert.equal(+m[1][27], digit(m[1].slice(21, 27)), 'expires'); }
  assert.equal(kit.mrz(N[0])[0], 'P<NORNORVHEIM<<STRENGTH<THROUGH<PAPERWORK<<<'); assert.match(kit.mrz(N[0])[1], /^NR04271936NOR2612236E3612222<{14}\d\d$/); assert.match(kit.mrz(N[1])[0], /^P<\w{3}OESTRAAND<LODZ<<QUE<SI</);
  assert.match(kit.mrz(N[2])[1], /0000000E0000000/, 'a nation without a date'); assert.match(kit.mrz(N[3])[0], /^P<\w{3}NATION<</, 'a name with no letter of the Latin alphabet');
});

test('nothing a player wrote goes into a drawing as it is', () => {
  /* the names on the cards come through up() (A to Z, 0 to 9 and spaces) or esc() */
  const evil = '<img src=x onerror=alert(1)>"&'; assert.match(kit.up(evil), /^[A-Z0-9 ]*$/); for (const l of kit.mrz({ name: evil, motto: evil, capital: evil })) assert.match(l, /^[A-Z0-9<]{44}$/);
  for (const w of ['esc(nm)', 'esc(sg)', 'esc(nice)']) assert.ok(mine.includes(w), w); assert.match(cut('function idcPosterMini(', '\n}', mine), /esc\(/, 'and what the poster is given');
});

test('the thread is a banknote’s fifth strip (the Stained Glass Pack’s is the sixth): named, locked to the piece, kept by the cleaner, drawn on both sides of both notes', () => {
  assert.match(src, /const CU_STRIPS=\{[^}]*5:'Hologram Thread'[,}]/); assert.match(src, /strip:\{2:'cx-holo',3:'cx-gold',4:'cx-window',5:'cx-thread'[,}]/); assert.ok(src.includes('[0,1,2,3,4,5,6].includes(r.strip)'));
  assert.equal((src.match(/strip=N\.strip>4\?/g) || []).length, 4, 'front and back, lying and standing'); assert.match(src, /strip:st\},\{\}\),big\?\{label:st===5\?'A banknote with a hologram thread'/);
});

/* ── the Visa Hall ── */
const dir = new URL('../src/office/', import.meta.url), decor = JSON.parse(fs.readFileSync(new URL('decor.json', dir), 'utf8')), HALL = 'The Visa Hall';
const SET = { floor: 'visaterrazzo', paper: 'visapanel', paint: 'visagreen', carpet: 'c_visarunner', sofa: 's_visabench', desk: 'd_visadesk', lamp: 'l_visalamp' };
const MORE = ['c_visaprint', 'm_visacounter', 'm_visaticket', 'm_visabooth', 'm_visasort', 'm_visaglobe', 'm_visatrolley'], hex = c => /^#[0-9a-f]{6}$/i.test(c);
function webp(f) {
  const b = fs.readFileSync(new URL(f, dir)), kind = b.toString('latin1', 12, 16);
  assert.ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP', `${f} is a webp`);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb: b.length / 1024 };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, kb: b.length / 1024 };
}

test('the Visa Hall in the catalogue: eight parts and seven more pieces, each with its pictures, all locked to the pack', () => {
  const s = decor.sets.find(x => x.id === 'visahall'); assert.ok(s); assert.equal(s.name, HALL); assert.equal(s.cat, 'Shop'); assert.equal(s.ach, undefined);
  assert.ok(hex(s.dot) && s.chip.length === 2 && s.chip.every(hex)); for (const [k, v] of Object.entries(SET)) assert.equal(s[k], v, k);
  assert.deepEqual(s.sig, ['m_visaropes', 640, 440, 0], 'the way to the desk'); assert.ok(s.alt.length >= 3 && s.alt.every(a => a.length === 3 && a.every(Number.isFinite)), 'and other places, for rooms where something stands there');
  const fl = decor.floors.find(f => f.id === SET.floor), pp = decor.papers.find(p => p.id === SET.paper), pt = decor.paints.find(p => p.id === SET.paint);
  for (const o of [fl, pp, pt]) assert.ok(o && o.label && o.set === HALL && o.lock === 'visahall', o && o.id);
  const Fl = webp('floor_visaterrazzo.webp'), T = webp('th_floor_visaterrazzo.webp'); assert.deepEqual([Fl.w, Fl.h, T.w, T.h], [1280, 800, 200, 125]); assert.ok(Math.abs(Fl.kb - fl.kb) < .1);
  assert.ok(hex(pp.bg) && hex(pt.c) && pp.tiles.length === 2); for (const t of pp.tiles) assert.ok(t.length > 100 && t.length < 4000 && /^<path /.test(t) && !/NaN|undefined/.test(t));
  const box = h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const all = Object.keys(decor.cat).filter(k => /_visa/.test(k)); assert.deepEqual(all.sort(), [...Object.values(SET).slice(3), 'm_visaropes', ...MORE].sort());
  for (const id of all) {
    const c = decor.cat[id], pic = webp(`p_${id}.webp`), th = webp(`th_p_${id}.webp`), [x0, y0, x1, y1] = box(c.hull);
    assert.ok(c.lock === 'visahall' && c.set === HALL && c.label, id); assert.deepEqual([pic.w, pic.h], [c.w, c.h], `${id}: its size`); assert.ok(Math.abs(pic.kb - c.kb) < .1, `${id}: its weight`);
    assert.ok(th.w <= 150 && th.h <= 110 && Math.abs(th.w / th.h - c.w / c.h) < .12 * c.w / c.h, `${id}: its thumbnail`);
    assert.ok(c.hull.length >= 3 && c.hull.length <= 16 && c.hull.every(p => p.every(Number.isInteger)), `${id}: its outline`);
    assert.ok(x0 >= c.ox && y0 >= c.oy && x1 <= c.ox + c.w && y1 <= c.oy + c.h && x0 < 0 && x1 > 0 && y0 < 0 && y1 > 0, `${id}: around its anchor, inside its picture`);
    let a = 0; for (let i = 0; i < c.hull.length; i++) { const p = c.hull[i], q = c.hull[(i + 1) % c.hull.length]; a += p[0] * q[1] - q[0] * p[1]; } assert.ok(a / 2 >= .4 * (x1 - x0) * (y1 - y0), `${id}: runs the way the others do`);
  }
  assert.deepEqual(decor.cat.d_visadesk.lead, decor.cat.d_icedesk.lead, 'the leader sits where the other sets seat them'); assert.ok(decor.cat.l_visalamp.glow.every(g => g.length === 6 && hex(g[3])), 'the lamp lights the room');
  for (const [f, w] of [['id_visahall', 1120], ['id_visahall_s', 320]]) { const p = webp(f + '.webp'); assert.equal(p.w, w, f); assert.ok(p.kb < 110, `${f}: ${p.kb.toFixed(0)} kB`); }
});

test('the lanyard is a piece of the portrait, and the leader at the desk wears it too', () => {
  const core = JSON.parse(fs.readFileSync(new URL('leader-core.json', dir), 'utf8')); assert.ok(core.x.length >= 34); assert.ok(core.x[33].length > 400 && !/NaN|undefined/.test(core.x[33]), 'its picture from above');
  assert.ok(+(src.match(/x:num\(L\.x,0,(\d+)\)/) || [])[1] >= 34, 'the office takes it'); assert.ok(+(src.match(/OFC_V='(\d+)'/) || [])[1] >= 6 && +(src.match(/OFC_DV='(\d+)'/) || [])[1] >= 9, 'and an open game fetches the new pictures'); assert.match(mine, /const IDC_X=33;/);
});

/* Redecorate's own code, cut from the game as test/office-willow.test.mjs does; own: the nation holds the piece */
function editor(sells) {
  const ctx = vm.createContext({ DAY: 864e5, console, S: { nation: null }, toasts: [], clone: J, myId: () => 'me', esc: s => String(s), safeColor: (c, d) => hex(c) ? c : d, toast(t) { ctx.toasts.push(t); }, commit(m) { ctx.S.nation = m; },
    ofcPaint() {}, ofcOpen() {}, ofcRefresh() {}, OFC_DIR: '/office/', ISSUE_BY_ID: {}, ofcPaperPat: id => `<pattern id="${id}"/>`, OFC: { on: false, id: null }, czHolds: (n, id, c) => id === 'of-visahall' && !!n.own && c === n.cz, shopSells: p => sells && p === 'idpack' });
  vm.runInContext([cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var '), 'var ofcGo=r=>OFC_ROOMS[r][1];', cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var '), cut('const ofcR1=', '\n').replace(/^const /gm, 'var '),
    cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var '), cut('/* ── the editor\'s page ──', '\nfunction ofeSelBox(').replace(/^const /gm, 'var ')].join('\n'), ctx);
  const K = k => vm.runInContext(k, ctx); K('OFC_DEC').j = K('ofcDecPrep')(J(decor)); return { ctx, K, J: K('OFC_DEC').j };
}
const nation = (r, own) => ({ name: 'Norvheim', ach: {}, ofc: { r, t: 1 }, cz: { x: 1 }, own: !!own });

test('locked until the pack is the nation’s, tried on and not saved, and it furnishes every room', () => {
  const { K, J: D } = editor(true); assert.equal(K('ofcHasSet')(nation('oval'), 'visahall'), false); assert.equal(K('ofcHasSet')(nation('oval', 1), 'visahall'), true);
  assert.equal(K('ofcHasSet')({ ...nation('oval', 1), npc: true }, 'visahall'), false, 'never a computer nation’s'); assert.equal(K('ofeEarn')(D.cat.d_visadesk), 'Part of the Nation Identity Card Pack in the Shop');
  const all = [...Object.values(SET).slice(3), 'm_visaropes'], over = {};
  for (const r of Object.keys(D.rooms)) {
    const { ctx, K: K2, J: D2 } = editor(true), edit = n => { ctx.S.nation = n; const O = K2('OFE'); Object.assign(O, { on: true, d: K2('ofeFrom')(K2('ofcDecOf')(n) || K2('ofcDefault')(D2, n.ofc.r)), sel: -1, hist: [], fut: [] }); O.saved = JSON.stringify(K2('ofeOut')(n).d || null); return O; };
    const m = nation(r, 1), O = edit(m); K2('ofeSet')('visahall'); assert.equal(O.hist.length, 1, `${r}: one step`);
    assert.deepEqual([O.d.f, O.d.wp, O.d.wc], [SET.floor, SET.paper, SET.paint], r); for (const k of all) assert.ok(O.d.p.some(q => q.k === k), `${r}: ${k}`);
    for (const q of O.d.p.filter(q => D2.cat[q.k] && !(r === 'circle' && q.k === 'c_visarunner'))) assert.ok(K2('ofeFits')(D2.rooms[r], D2.cat[q.k], q.x, q.y, q.a), `${r}: ${q.k} inside the walls`);
    { const h = O.d.p.find(q => q.k === 'm_visaropes'); over[r] = K2('ofeOver')(h, { p: O.d.p.filter(q => q !== h) }); }
    assert.equal(K2('ofeOut')(m).dropped, 0, `${r}: it all stays`);
    const n = nation(r), O2 = edit(n), was = JSON.stringify(K2('ofeOut')(n).d); K2('ofeSet')('visahall'); assert.ok(O2.d.p.some(q => q.k === 'm_visaropes')); assert.ok(!/"(._)?visa/.test(JSON.stringify(K2('ofeOut')(n).d || {})), `${r}: tried on, not saved`); assert.equal(JSON.stringify(K2('ofeOut')(n).d), was, `${r}: and the room is as it was`);
  }
  for (const r of ['oval', 'throne', 'gilded', 'atrium', 'parlour', 'patriarch', 'sanctum']) assert.equal(over[r], 0, `${r}: the ropes stand on nothing but the runner`); for (const r of Object.keys(over)) assert.ok(r === 'circle' || over[r] <= 90, `${r}: ${over[r]}`);
});

test('Redecorate names it once the Shop sells it, or once it is the nation’s, and not before', () => {
  const tab = (sells, n, t = 'sets') => { const { ctx, K } = editor(sells); ctx.S.nation = n; Object.assign(K('OFE'), { on: true, tab: t, d: K('ofeFrom')(K('ofcDefault')(K('OFC_DEC').j, n.ofc.r)), sel: -1, hist: [], fut: [] }); return K('ofeTabBody')(n); };
  for (const t of ['sets', 'floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) { assert.ok(!/visa/i.test(tab(false, nation('oval'), t)), `${t}: nothing of it before it is on sale`); assert.match(tab(true, nation('oval'), t), /visa/, `${t}: on sale`); assert.match(tab(false, nation('oval', 1), t), /visa/, `${t}: owned, whatever the Shop sells`); }
  const a = tab(true, nation('oval')), b = tab(false, nation('oval', 1)); assert.match(a, /<b>The Visa Hall<\/b><span class="ofe-tier ofe-tg">Shop<\/span>/); assert.match(a, /data-ofe="shop" data-v="visahall">See the pack/); assert.ok(b.indexOf(HALL) < b.indexOf('Tea Pavilion'), 'first once it is the nation’s');
});
