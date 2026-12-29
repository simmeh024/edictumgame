// The awards of Par Pari's Porphyry ladder (29 Dec 2026; docs/par-pari.md › The Porphyry awards): what each place wins and
// who wins it (functions/parpari-core.js), and the game's part (game/parts/js/2026-12-31-porphyry-awards.js), run with the
// game stood in for: the goods, iron and timber added once a season, also above the storage limit, told or kept quiet as
// Par Pari's notices are set; and the free pack, offered in the Shop until one is chosen.
// Run with: node --test test/porphyry-awards.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PP, PP_TOP, PP_AWARD, ppAward, ppAwardPlaces, ppAwardsOf, ppRecord, ppRoll, ppGroup, ppSeasonEnd } from '../functions/parpari-core.js';
import { CATALOGUE } from '../functions/shop-core.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-31-porphyry-awards.js');
const tick = () => new Promise(r => setTimeout(r, 5));

test('what each place wins: the owner’s table', () => {
  const T = [[250, 100], [100, 90], [50, 80], [25, 70], [10, 60], [0, 50], [0, 40], [0, 30], [0, 20], [0, 10]];
  T.forEach(([goods, more], i) => { const a = ppAward(i + 1); assert.equal(a.goods, goods); assert.equal(a.iron, more); assert.equal(a.timber, more); assert.equal(a.pack, i === 0 ? 1 : undefined); assert.equal(a.club, i === 1 ? 5 : undefined); });
  for (const p of [0, 11, -1, 1.5, '1', null, undefined, NaN]) assert.equal(ppAward(p), null, String(p));
  assert.equal(PP_AWARD.TOP, 10);
});

test('who wins: Porphyry only, by the season’s own ladder, level Seals sharing a place', () => {
  const at = k => { let s = 0; while (ppGroup(s, k).g < PP_TOP) s += 10; return s; }, s0 = at(0), s1 = at(1);
  assert.equal(s0, 2100); assert.equal(s1, 3150);
  const rows = (...a) => a.map((s, i) => ({ u: 'u' + i, s })), P = (r, k) => ppAwardPlaces(r, k).map(x => x.u + ':' + x.p).join();
  assert.equal(P(rows(3000, 2500, 2500, 2100, 2099), 0), 'u0:1,u1:2,u2:2,u3:4'); assert.equal(P(rows(3200, 3150, 3149, 2100), 1), 'u0:1,u1:2');
  assert.equal(P(rows(...Array.from({ length: 14 }, (_, i) => 4000 - i)), 1).split(',').length, 10);
  assert.equal(P(rows(...Array.from({ length: 14 }, (_, i) => i < 9 ? 4000 - i : 3900)), 1).split(',').length, 14, 'all level at the tenth place win it');
  for (const r of [[], null, undefined, [null], [{ s: 5000 }]]) assert.deepEqual(ppAwardPlaces(r, 0), []);
});

test('the place on the ladder record: cleaned, carried through a match and into a new season, absent when there is none', () => {
  assert.deepEqual(ppAwardsOf({ 0: 1, 1: 10, 2: 11, x: 1, 3: '1', 1000: 1 }), { 0: 1, 1: 10 });
  for (const v of [null, {}, [], 'x', { 0: 0 }]) assert.equal(ppAwardsOf(v), null);
  assert.deepEqual(ppRecord({ s: 5, aw: { 0: 2 } }).aw, { 0: 2 }); assert.ok(!('aw' in ppRecord({ s: 5 })));
  assert.deepEqual(ppRoll({ s: 2500, ss: 0, w: 3, aw: { 0: 2 } }, 1).aw, { 0: 2 });
});

/* the part, with stand-ins for what it wraps and asks */
function world({ ntf = 'on', cap = 300, nation = {}, doc = {}, linked = true } = {}) {
  const seen = { toast: [], req: [], reads: 0, html: [] }, win = { EdictumLazy: {} }, els = {};
  const core = {}; { const c = vm.createContext({ window: { EdictumLazy: {} } }); vm.runInContext(read('game/lazy/ppcore.js'), c); Object.assign(core, c.window.EdictumLazy.ppcore({})); }
  const ctx = vm.createContext({ console, window: win, seen, core, structuredClone,
    setTimeout, document: { addEventListener() {}, getElementById: id => els[id] || null, querySelector: () => null, body: { appendChild: e => { els[e.id] = e; seen.html.push(e.innerHTML); } }, createElement: () => ({ querySelector: () => ({ addEventListener() {} }), addEventListener() {}, remove() {} }) },
    S: { mode: 'world', uid: 'me', ownIn: true, view: 'issues', nation: { name: 'Novanna', founded: PP.START, st: { goods: 200, iron: 10, timber: 295, food: 5 }, log: [], ...nation }, db: { doc: () => ({ get: async () => { seen.reads++; return { exists: true, data: () => ({ aw: { 0: 1 } }) }; } }) } },
    OBS: false, PV: false, PRP: { tick: 0 }, PP_AWAY_EVERY: 600000, NORM_HOOKS: [], COMMIT_HOOKS: [], NOTIF_SOURCES: [], UI_D: {}, uiLang: () => 'en',
    SHOP: { doc, cached: false, gr: {} }, ppNtf: () => ntf, ppNtfQuiet: () => ntf !== 'on', ppAwayRead: () => 'read', lzLoad: async () => {}, lzMod: () => core,
    xsMax: () => 7, xsMark: (n, st) => { const over = Math.max(...['goods', 'iron', 'timber'].map(r => st[r] - cap)); if (over > 0) n.xs = over; }, stockNow: n => ({ ...n.st }), roundStock: s => s, num0: v => +v || 0,
    ctRoman: k => ['', 'I', 'II', 'III'][k], ordinal: k => k + (['th', 'st', 'nd', 'rd'][k] || 'th'), clone: o => structuredClone(o), render() {}, quietRender() {}, go() {}, esc: s => String(s),
    commit: n => { if (ctx.held) return; for (const h of ctx.COMMIT_HOOKS) seen.toast.push(...(h(n) || [])); n.st = n.stock || n.st; ctx.S.nation = n; },
    fgfBanner: () => 'B', shpCard: c => `<article>${c.p}</article>`, shopCta: p => 'buy ' + p, issuesView: () => '<header></header>', shopCatP: p => CATALOGUE.products[p], shopOwns: p => !!(ctx.SHOP.doc.owns || {})[p], shopPieces: () => 20, shopLinked: () => linked,
    xdOpenGift: () => !!ctx.xmas, xdPacks: () => ['sagapack', 'retropack'].filter(p => !ctx.shopOwns(p)), xdPackOk: p => ctx.xdPacks().includes(p), gmlField: id => `<input id="${id}">`, gmlRead: () => 'guest@example.test', shopReq: async d => { seen.req.push({ ...d }); if (ctx.fail) throw ctx.fail; } });
  vm.runInContext(PART + '\nthis.T={PPA,PPA_XS,ppaHear,ppaOpen,ppaAsk,ppaTake,ppaText};this.w=()=>({xsMax,ppAwayRead,fgfBanner,shpCard,shopCta,issuesView});', ctx);
  return { ctx, seen, T: ctx.T, w: ctx.w(), n: () => ctx.S.nation, hear: async aw => { ctx.T.ppaHear(aw); await tick(); } };
}

test('the goods, iron and timber: added once a season, above the storage limit too, logged, told in the bell and a pop-up', async () => {
  const W = world(); await W.hear({ 0: 1 });
  let n = W.n(); assert.deepEqual({ ...n.st }, { goods: 450, iron: 110, timber: 395, food: 5 }); assert.deepEqual([...n.ppaw], ['0/1']); assert.equal(n.xs, 150, 'what stands above the limit is allowed to');
  assert.equal(W.w.xsMax(n), 7 + 250); assert.equal(W.w.xsMax({}), 7); assert.ok(!('_ppaw' in n));
  const say = 'finished 1st on the Porphyry ladder in the preseason. Its award: 250 goods, 100 iron, 100 timber and a free pack from the Shop.';
  assert.deepEqual([...W.seen.toast], ['Par Pari: your nation ' + say]);
  const bell = W.ctx.NOTIF_SOURCES[0](n); assert.equal(bell.length, 1); assert.equal(bell[0].txt, 'Your nation ' + say); assert.equal(bell[0].k, 'parpari'); assert.equal(bell[0].go, 'shop');
  await W.hear({ 0: 1 }); assert.equal(W.n(), n, 'heard again: nothing');
  await W.hear({ 0: 1, 1: 7 }); n = W.n(); assert.equal(n.st.goods, 450); assert.equal(n.st.iron, 150); assert.deepEqual([...n.ppaw], ['0/1', '1/7']);
  assert.equal(W.ctx.NOTIF_SOURCES[0](n)[0].go, 'parpari');
  assert.equal(W.T.PPA_XS, Math.max(...Array.from({ length: 10 }, (_, i) => { const a = ppAward(i + 1); return Math.max(a.goods, a.iron, a.timber); })), 'the most one award gives of anything');
});

test('not for a nation founded after the season ended, nor before the nation’s own save is read, nor on another’s page; a load keeps the record', async () => {
  const late = world({ nation: { founded: ppSeasonEnd(0) + 1 } }); await late.hear({ 0: 1 }); assert.equal(late.n().ppaw, undefined); await late.hear({ 0: 1, 1: 3 }); assert.deepEqual([...late.n().ppaw], ['1/3']);
  for (const f of [c => { c.S.ownIn = false; }, c => { c.OBS = true; }, c => { c.PV = true; }, c => { c.S.nation.npc = 1; }]) { const W = world(); f(W.ctx); await W.hear({ 0: 1 }); assert.equal(W.n().ppaw, undefined); }
  for (const v of [null, {}, { 0: 11 }, 'x']) { const W = world(); await W.hear(v); assert.equal(W.n().ppaw, undefined); }
  const W = world(), load = d => { const n = { ppaw: 'old' }; W.ctx.NORM_HOOKS[0](n, d); return n.ppaw && [...n.ppaw]; };
  assert.deepEqual(load({ ppaw: ['0/1', '0/2', '1/10', '1/11', 'x', 5] }), ['0/1', '1/10']); for (const d of [null, {}, { ppaw: 'x' }, { ppaw: [] }]) assert.equal(load(d), undefined);
});

test('heard too early, or the change refused: kept, and added as soon as it can be, once', async () => {
  const W = world(), { ctx } = W, bell = async () => { ctx.NOTIF_SOURCES[0](W.n()); await tick(); await tick(); };
  ctx.S.ownIn = false; await W.hear({ 0: 1 }); await bell(); assert.equal(W.n().ppaw, undefined, 'not before the nation’s own save is read');
  ctx.S.ownIn = true; ctx.held = true; await bell(); assert.equal(W.n().ppaw, undefined, 'a tab at rest takes no change'); ctx.held = false;
  await bell(); assert.deepEqual([...W.n().ppaw], ['0/1']); assert.equal(W.n().st.goods, 450); assert.equal(W.T.PPA.aw, null);
  await bell(); await bell(); assert.equal(W.n().st.goods, 450, 'once');
  ctx.S.ownIn = false; await W.hear({ 0: 1, 1: 2 }); ctx.S.uid = 'other'; ctx.S.ownIn = true; await bell(); assert.deepEqual([...W.n().ppaw], ['0/1'], 'another account signed in: not its award');
});

test('Par Pari’s notices muted or off: added without a pop-up, and off the record is read for it all the same', async () => {
  const M = world({ ntf: 'mute' }); await M.hear({ 0: 2 }); assert.equal(M.n().st.goods, 300); assert.deepEqual(M.seen.toast, []);
  const O = world({ ntf: 'off' }); assert.equal(O.w.ppAwayRead(1e9), 'read'); await tick(); await tick(); assert.equal(O.seen.reads, 1); assert.deepEqual([...O.n().ppaw], ['0/1']); assert.deepEqual(O.seen.toast, []);
  O.w.ppAwayRead(1e9 + 1000); assert.equal(O.seen.reads, 1, 'every ten minutes'); const on = world(); on.w.ppAwayRead(1e9); assert.equal(on.seen.reads, 0, 'on: the bell’s own read does it');
});

test('the free pack: offered while the server says one is to be chosen, after the Christmas present, and gone once chosen', async () => {
  const W = world({ doc: { pw: 1 } }), { ctx, T, w, seen } = W;
  assert.equal(T.ppaOpen(), true); assert.match(w.fgfBanner(), /ppa-banner[\s\S]*Choose one pack, free[\s\S]*B$/); assert.match(w.shpCard({ p: 'sagapack' }), /data-act="ppa-take" data-p="sagapack"/); assert.doesNotMatch(w.shpCard({ p: 'founder' }), /ppa-take/); assert.doesNotMatch(w.shpCard({ p: 'sagapack', own: 1 }), /ppa-take/);
  assert.match(w.shopCta('retropack'), /ppa-take.*buy retropack$/s); assert.match(w.issuesView(), /Your award is waiting[\s\S]*ppa-shop/);
  ctx.xmas = true; assert.equal(T.ppaOpen(), false, 'the Christmas present first'); ctx.xmas = false;
  ctx.SHOP.cached = true; assert.equal(T.ppaOpen(), false); ctx.SHOP.cached = false; ctx.OBS = true; assert.equal(T.ppaOpen(), false); ctx.OBS = false;
  T.ppaAsk('founder'); assert.equal(seen.html.length, 0); T.ppaAsk('sagapack'); assert.match(seen.html[0], /Take the Saga Pack\?/); assert.doesNotMatch(seen.html[0], /<input/);
  ctx.fail = Object.assign(new Error('You already own the Saga Pack. Choose another pack.'), { code: 'owned' }); await T.ppaTake(); assert.equal(T.ppaOpen(), true, 'refused: still to be chosen'); ctx.fail = null;
  await T.ppaTake(); assert.deepEqual(seen.req.at(-1), { step: 'prize', p: 'sagapack' }); assert.equal(T.ppaOpen(), false, 'not offered while the Shop’s own word is on its way');
  ctx.SHOP.doc = { owns: { sagapack: 1 } }; assert.equal(T.ppaOpen(), false); ctx.SHOP.doc = { pw: 1, owns: { sagapack: 1 } }; assert.equal(T.ppaOpen(), true, 'first again: another');
  ctx.SHOP.doc = { pw: 1, owns: { sagapack: 1, retropack: 1 } }; assert.equal(T.ppaOpen(), false, 'every pack owned: it waits for the next one');
  const G = world({ doc: { pw: 1 }, linked: false }); G.T.ppaAsk('retropack'); assert.match(G.seen.html[0], /<input id="ppat-m">/); await G.T.ppaTake(); assert.deepEqual(G.seen.req[0], { step: 'prize', p: 'retropack', email: 'guest@example.test' });
});
