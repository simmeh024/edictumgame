// Christmas Day 2026 (23 Dec 2026; game/parts/js/2026-12-29-christmas-day.js, docs/shop.md › The Christmas present): on the
// player's own 25 December every nation that has decided an edict finds "Do Not Open Until the 25th" pinned on top of its
// desk, full or not, until it is answered or 7 January ends; it cannot be vetoed; its answer is kept in n.xd and brings
// the present: one pack from the Shop, free. A guest gives an email address, there and when buying
// (game/parts/js/2026-12-28-guest-checkout.js). These checks run the two parts' own rules with the game stood in for; the
// browser test (test/christmas-day.mjs) plays them.
// Run with: node --test test/christmas-day.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { CATALOGUE, XMAS_GIFT, xmasPacks, xgiftPacks } from '../functions/shop-core.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-29-christmas-day.js'), GUEST = read('game/parts/js/2026-12-28-guest-checkout.js'), CSS = read('game/parts/css/2026-12-29-christmas-day.css'), game = gameSource();

/* the part, run with stand-ins for what it wraps and asks: S, the inbox, the Shop */
function world({ webdriver = false, at } = {}) {
  const seen = { toast: [], commit: 0 }, win = { EDICTUM_XD: at };
  const ctx = vm.createContext({ console, window: win, navigator: { webdriver }, document: { addEventListener() {}, getElementById: () => null, querySelector: () => null, documentElement: { getAttribute: () => null }, activeElement: null, hidden: false },
    setInterval() {}, setTimeout() {}, matchMedia: () => ({ matches: false }), seen,
    S: { mode: 'world', nation: null, view: 'issues' }, OBS: false, PV: false, ISSUES: [{ id: 'old' }], ISSUE_BY_ID: {}, NORM_HOOKS: [], ADME_EXTRA: {}, SHOP: { doc: {}, cached: false },
    applyEffects: (n, e) => { seen.effects = e; return 'r'; }, edictTopicBadge: () => 'badge', dismiss: id => { seen.dismissed = id; }, issueView: () => '', issuesView: () => '<header></header>', resultView: () => '', answer: () => {},
    fgfBanner: () => '', shpCard: c => `<article>${c.p}</article>`, shopCta: p => `buy ${p}`, toast: t => seen.toast.push(t), clone: o => structuredClone(o), decisions: n => n.dec || 0, esc: s => String(s), cap1: s => s[0].toUpperCase() + s.slice(1), fill: s => s,
    SHOP_PRODUCTS: Object.keys(CATALOGUE.products), shopCat: () => CATALOGUE, shopCatP: p => CATALOGUE.products[p], shopNow: () => win.EDICTUM_XD, shopOwns: p => !!(ctx.SHOP.doc.owns || {})[p], shopIncl: () => false,
    shopWin: p => { const P = CATALOGUE.products[p], t = win.EDICTUM_XD; return !(t < Date.parse(P.from)) && !(t >= Date.parse(P.until)); }, structuredClone, Date, Math, Object, Array, Number, String });
  vm.runInContext(PART + '\nthis.T={XD_ISSUES,XD_FROM,XD_UNTIL,xdDay,xdWants,xdOpenGift,xdPacks,xdPackOk,XD};this.w=()=>({syncInbox:xdDesk,applyEffects,dismiss,edictTopicBadge,shpCard,shopCta,fgfBanner});', ctx);
  return { ctx, T: ctx.T, seen, w: ctx.w(), day: t => { win.EDICTUM_XD = t; } };
}
const L = (y, m, d, h = 0, mi = 0) => new Date(y, m, d, h, mi).getTime(), NOON = L(2026, 11, 25, 12);
const nat = x => ({ name: 'Novanna', dec: 4, inbox: [{ id: 'a', at: 1 }], ...x });

test('the edict: four answers, each a good one, with the parcel’s mark; numbered last, never dealt by chance', () => {
  const { T, ctx } = world({ at: NOON }), is = T.XD_ISSUES[0];
  assert.equal(T.XD_ISSUES.length, 1); assert.equal(is.t, 'Do Not Open Until the 25th'); assert.equal(is.o.length, 4);
  assert.deepEqual([...is.o].map(o => o.e.xd), [1, 2, 3, 4]);
  for (const o of is.o) { const { xd, ...rest } = o.e; for (const [k, v] of Object.entries(rest)) assert.ok(v > 0 && v <= 2, k); assert.ok(o.fx.length > 40 && !/[.!]$/.test(o.fx), 'a headline without its full stop'); assert.match(o.t, /^“/); }
  assert.equal(is.no, 2); assert.equal(is.nr, true, 'not among the random edicts'); assert.equal(is.nbx, false); assert.equal(ctx.ISSUES.at(-1), is);
  assert.match(game, /for\(const is of XD_ISSUES\)\{is\.fo=1;ISSUES\.push\(is\)/);
  const at = game.indexOf('for(const is of XD_ISSUES){'); const nu = game.indexOf('for(const is of NU_ISSUES){'); assert.equal(game.indexOf('ISSUES.push(', at + 60), nu + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'and only the letters from Nobody United are numbered after it'); const aln = game.indexOf('for(const is of ALN_ISSUES){'); assert.equal(game.indexOf('ISSUES.push(', nu + 60), game.indexOf('ISSUES.push(', aln), 'then only the airline edicts (airline-edicts.test.mjs)'); assert.equal(game.indexOf('ISSUES.push(', game.indexOf('ISSUES.push(', aln) + 5), game.indexOf('ISSUES.push(', game.indexOf('for(const is of MOF_ISSUES){')), 'and the Mountain of Faces’ (mountain-of-faces.test.mjs)'); const mof = game.indexOf('ISSUES.push(', game.indexOf('for(const is of MOF_ISSUES){')); assert.equal(game.indexOf('ISSUES.push(', mof + 5), game.indexOf('ISSUES.push(', game.indexOf('for(const is of RNO_ISSUES){')), 'and the Great Renovation’s (great-renovation.test.mjs)');
});

test('when: the player’s own 25 December to the end of 7 January, for a nation that has decided an edict', () => {
  const { T, w, day } = world({ at: NOON }), on = n => w.syncInbox(n, 99).inbox.map(x => x.id).join();
  assert.equal(on(nat()), 'xmas-parcel,a');
  for (const [t, yes] of [[L(2026, 11, 24, 23, 59), false], [L(2026, 11, 25), true], [L(2027, 0, 7, 23, 59), true], [L(2027, 0, 8), false]]) { day(t); assert.equal(T.xdWants(nat()), yes, new Date(t).toString()); }
  day(NOON);
  const full = nat({ inbox: Array.from({ length: 9 }, (_, i) => ({ id: 'e' + i, at: i })) }), was = JSON.stringify(full), m = w.syncInbox(full, 99);
  assert.equal(m.inbox.length, 10, 'a full desk too, and nothing on it is lost'); assert.equal(m.inbox[0].id, 'xmas-parcel'); assert.equal(m.inbox[0].pin, 1); assert.equal(JSON.stringify(full), was, 'the nation given is left alone');
  assert.match(game, /\nsyncInbox=\(f=>function\(n,now\)\{const v=f\.apply\(this,arguments\);try\{return xdDesk\(v,now\);\}catch\(e\)\{return v;\}\}\)\(syncInbox\);\n\/\* ───────── the desk, caught up once/, 'asked inside the desk’s memo');
  assert.equal(on(m), on(m), 'not twice'); assert.equal(w.syncInbox(m, 99).inbox.length, 10);
  assert.equal(on(nat({ dec: 0 })), 'a', 'not before the first edict'); assert.equal(on(nat({ npc: 1 })), 'a', 'no computer nation'); assert.equal(on(nat({ xd: { t: 1, k: 2 } })), 'a', 'not once answered');
});

test('nobody else’s page: not when looking at another nation, not offline, not in a test that has not asked for it', () => {
  for (const f of [c => { c.OBS = true; }, c => { c.PV = true; }, c => { c.S.mode = 'local'; }, c => { c.SHOP.doc = { fr: 1 }; }]) { const { ctx, T } = world({ at: NOON }); f(ctx); assert.equal(T.xdWants(nat()), false); }
  const bot = world({ webdriver: true }); assert.equal(bot.T.xdWants(nat()), false, 'a robot’s browser without a day set, whatever the date is');
  assert.equal(world({ webdriver: true, at: NOON }).T.xdWants(nat()), true);
});

test('the answer is kept in n.xd, and survives loading; a veto is refused', () => {
  const { ctx, w, seen } = world({ at: NOON }), n = nat();
  assert.equal(w.applyEffects(n, { xd: 3, happy: 2 }), 'r'); assert.equal(n.xd.k, 3); assert.ok(n.xd.t > 0 && !n.xd.o); assert.deepEqual({ ...seen.effects }, { happy: 2 }, 'the rest goes on as ever, without the mark');
  w.applyEffects(n, { xd: 1 }); assert.equal(n.xd.k, 3, 'the first answer stands');
  const npc = { npc: 1 }; w.applyEffects(npc, { xd: 1 }); assert.equal(npc.xd, undefined);
  const load = d => { const m = { xd: 'old' }; ctx.NORM_HOOKS[0](m, d); return m.xd && { ...m.xd }; };
  assert.deepEqual(load({ xd: { t: 5, k: 2, o: 9 } }), { t: 5, k: 2, o: 9 }); assert.deepEqual(load({ xd: { t: 5, k: 9, o: 'x', z: 1 } }), { t: 5, k: 1 });
  for (const d of [null, {}, { xd: 1 }, { xd: [] }, { xd: { k: 2 } }, { xd: { t: -1 } }]) assert.equal(load(d), undefined, JSON.stringify(d));
  w.dismiss('xmas-parcel'); assert.equal(seen.dismissed, undefined); assert.equal(seen.toast.length, 1); w.dismiss('a'); assert.equal(seen.dismissed, 'a');
  assert.ok(!('xd' in {}) && /ADME_EXTRA\.xd=/.test(PART), 'the edict editor knows the mark');
});

test('the free pack: the same packs as the server’s, only after the answer, until one is chosen', () => {
  const { ctx, T, w, day } = world({ at: NOON });
  assert.deepEqual([...T.xdPacks()].sort(), xgiftPacks(NOON).sort(), 'the page and the server offer the same');
  /* the Once Upon a Nation Pack went on sale on 2 January, while presents were still being chosen: for sale, not for free */
  { const at = Date.UTC(2027, 0, 3, 12), L = world({ at }); assert.deepEqual([...XMAS_GIFT.not], ['talepack']); assert.ok(xmasPacks(at).includes('talepack') && !xgiftPacks(at).includes('talepack') && !L.T.xdPackOk('talepack') && L.T.xdPackOk('glasspack')); assert.deepEqual([...L.T.xdPacks()].sort(), xgiftPacks(at).sort());
    L.ctx.S.nation = nat({ xd: { t: 1, k: 1 } }); assert.equal(L.T.xdOpenGift(), true); assert.equal(L.w.shopCta('talepack'), 'buy talepack'); assert.doesNotMatch(L.w.shpCard({ p: 'talepack' }), /xd-take/); }
  /* the Signature Set is on sale from the 28th: a set for €4.99 is no free pack, on the page as on the server */
  { const at = Date.UTC(2026, 11, 29, 12), L = world({ at }); assert.deepEqual([...L.T.xdPacks()].sort(), xgiftPacks(at).sort()); assert.ok(!L.T.xdPackOk('signpack') && L.T.xdPackOk('winterpack')); }
  ctx.S.nation = nat(); assert.equal(T.xdOpenGift(), false, 'not before the edict is answered');
  ctx.S.nation = nat({ xd: { t: 1, k: 1 } }); assert.equal(T.xdOpenGift(), true);
  assert.match(w.shpCard({ p: 'sagapack' }), /xd-take/); assert.doesNotMatch(w.shpCard({ p: 'founder' }), /xd-take/); assert.doesNotMatch(w.shpCard({ p: 'sagapack', own: true }), /xd-take/); assert.match(w.shopCta('sagapack'), /^<button[^>]*xd-take.*buy sagapack$/s); assert.equal(w.shopCta('vip'), 'buy vip');
  ctx.SHOP.doc = { owns: { sagapack: 1 } }; assert.ok(!T.xdPackOk('sagapack') && T.xdPackOk('retropack'), 'not one already owned');
  ctx.SHOP.doc = { xg: 'sagapack' }; assert.equal(T.xdOpenGift(), false, 'one pack only'); assert.equal(w.shopCta('retropack'), 'buy retropack');
  ctx.SHOP.doc = {}; ctx.SHOP.cached = true; assert.equal(T.xdOpenGift(), false, 'not on this browser’s old copy, which may not know the choice'); ctx.SHOP.cached = false;
  day(XMAS_GIFT.until - 1); assert.equal(T.xdOpenGift(), true); day(XMAS_GIFT.until); assert.equal(T.xdOpenGift(), false);
});

test('a guest’s address: what the page lets through, the server takes', async () => {
  const ctx = vm.createContext({ window: {}, document: {} }); vm.runInContext(GUEST + '\nthis.ok=gmlOk;', ctx);
  const { validEmail } = await import('../functions/mail-core.js');
  for (const e of ['pat@example.com', 'p.a+t@mail.example.co', 'x_y-1@sub.example.org']) { assert.ok(ctx.ok(e), e); assert.ok(validEmail(e), 'server: ' + e); }
  for (const e of ['', 'pat', 'pat@', '@example.com', 'pat@example', 'a b@example.com', 'a@b@example.com', 'x'.repeat(200) + '@example.com', null, 5]) assert.ok(!ctx.ok(e), String(e));
  assert.match(game, /if\(!shopLinked\(\)&&!shopClub\(p\)\)\{if\(!mail\)\{gmlOpen/, 'asked before the checkout, the Club aside');
  assert.match(read('src/shim.js'), /customer: \{ email: mail \}/, 'and filled in at Paddle’s checkout');
});

test('buying seconds after founding: the nation’s first save is sent, and the server asked once more', async () => {
  const src = /\nasync function shopReq\(d\)\{[\s\S]*?\n(?=function shopStatus)/.exec(game)[0], log = [];
  const run = (answers, nation) => { log.length = 0; const ctx = vm.createContext({ S: { nation }, flushNow: async () => { log.push('save'); },
    shopApiP: async () => ({ request: async d => { log.push(d.step); const a = answers.shift(); if (typeof a === 'string') throw Object.assign(new Error(a), { code: a }); return a; } }) });
    vm.runInContext(src + '\nthis.f=shopReq;', ctx); return ctx.f({ step: 'checkout' }); };
  assert.deepEqual(await run(['nation_required', { txn: 1 }], { name: 'A' }), { txn: 1 }); assert.deepEqual(log, ['checkout', 'save', 'checkout']);
  await assert.rejects(run(['nation_required', 'nation_required'], { name: 'A' }), { code: 'nation_required' }); assert.equal(log.length, 3, 'once more, not for ever');
  await assert.rejects(run(['owned'], { name: 'A' }), { code: 'owned' }); assert.deepEqual(log, ['checkout'], 'any other refusal stands');
  await assert.rejects(run(['nation_required'], null), { code: 'nation_required' }); assert.deepEqual(log, ['checkout'], 'nothing to save');
});

test('it moves for who wants it, stands still for who does not, and is switched off nowhere by accident', () => {
  assert.match(PART, /^\/\*@eager: /, 'there as the game loads: the edict is numbered then');
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)/); assert.match(CSS, /:root\[data-motion="reduce"\]/); assert.match(CSS, /:root\[data-noflash\]/);
  assert.match(PART, /aria-label="An edict has arrived, gift-wrapped\. Pull the bow to open it\."/); assert.match(PART, /role="dialog" aria-modal="true" aria-labelledby="xdp-h"/);
});
