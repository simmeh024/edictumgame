// The four Wealth buildings of 21 December 2026 (game/parts/js/2026-12-21-wealth-buildings.js): the Customs House, the
// Counting House, the Assay Office and the Savings Bank, each with two tier II lines, unlocked at 75 million people.
// The part runs here in a sandbox, over stand-ins for what it wraps, and its wiring into the real game is read from the
// source: the economy asks rsEcon after the cities' upkeep is counted, rateOf reads ct2TaxFree, and so on.
//   node --test test/wealth-buildings.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8');
const PART = '2026-12-21-wealth-buildings.js', SRC = read(PART);
const KEYS = ['customs', 'counting', 'assay', 'savings'];
/* the part asks the clock where no time is handed to it, so the buildings are dated from it */
const NOW = Date.now(), DAY = 864e5;
const copy = v => JSON.parse(JSON.stringify(v));

/* the part in a sandbox: o overrides the stand-ins */
function load(o = {}) {
  const c = {
    window: { EDICTUM_PROBE() {} }, Date, Math, JSON, Object, Array, Map, Set, String, Number, console,
    BUILDINGS: { market: { n: 'Market Hall' }, goldmine: { n: 'Gold Mine' }, housing: { n: 'Housing Estates' } }, BTIER: {},
    MILESTONES: [{ p: 50, c: 8, city: 1, b: ['spaceport'] }, { p: 75, c: 8, city: 1 }, { p: 100, c: 10, city: 1, b: ['lunar'] }],
    DC_GLYPH: {}, BLD_ICO: {}, CX_UG_MAX: 5, CX_LV: [1, 1.1, 1.25, 1.45, 1.7, 2], TX_GROW: 50,
    RES: ['food', 'timber', 'iron', 'oil', 'goods'], S: { nation: null },
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), fmtAmt: v => String(Math.round(v * 10) / 10),
    cxTier: b => ({ t: b.tr || 1, ln: b.ln || '' }), cxUps: b => b.ug || 0,
    bTierLineKey(k, t, ln) { const L = c.BTIER[k][2].lines; return Object.hasOwn(L, ln) ? ln : Object.keys(L)[0]; },
    cityList: n => n.cities || [],
    rsEcon() {}, gdState: () => ({ st: 'dig', r: 2 }), gdDug: () => 10, gdMines: () => [],
    cvOdds: () => ({ p: 60, x: 30, ps: [['your science', 0]], px: [] }),
    CV_KINDS: { s: { base: 60 }, b: { base: 50 }, d: { base: 50 }, c: { base: 60 }, r: { base: 55 } },
    buT3Def: () => [], ct2TaxFree: () => 0, capacityOf: () => 100, maxDeals: () => 12, nbUgLine: () => '', bldEffectsX: () => [],
    economy() {}, territory() {}, bldAggOf() {}, rateOf() {}, myId: () => 'me',
    collectDeals: () => ({ active: [] }), atWar: () => false, cityState: () => ({ agg: [] }),
    ...o
  };
  vm.createContext(c);
  vm.runInContext(SRC, c, { filename: PART });
  /* the part's constants, which a script's const keeps off the context, through its test probe */
  const P = c.window.EDICTUM_PROBE.WL();
  for (const k of ['WL_CUS', 'WL_CNT', 'WL_AU', 'WL_VAULT', 'WL_GOLDX', 'WL_TAX', 'WL_BS', 'WL_KEYS']) c[k] = P[k];
  return c;
}
const bld = (k, o = {}) => Object.assign({ k, s: NOW - 2 * DAY, d: NOW - DAY }, o);
const t2 = (k, ln, ug, o = {}) => bld(k, Object.assign({ tr: 2, ln }, ug ? { ug } : {}, o));
const nation = (cities, o = {}) => Object.assign({ name: 'Ledgermark', s: {}, cities: cities.map((b, i) => ({ id: 'c' + i, c: 10 * i, nm: 'City ' + i, b })) }, o);

test('the four are Wealth buildings, one per nation, drawn, with two tier II lines each, unlocked at 75 million', () => {
  const c = load();
  const STATS = ['happy', 'corrupt'];
  for (const k of KEYS) {
    const B = c.BUILDINGS[k];
    assert.ok(B && B.n && B.d && B.q && B.h > 0, k + ' has a name, a description, a line of colour and a build time');
    assert.equal(B.c, 'wealth', k + ' is in the Wealth group');
    assert.equal(B.one, 1, k + ' is one per nation');
    assert.ok(Object.keys(B.cost).every(r => c.RES.includes(r)), k + ' costs only resources');
    assert.deepEqual(copy(B.up), { goods: 1 }, k + ' uses 1 goods a day');
    assert.ok(c.BLD_ICO[B.icon] && c.DC_GLYPH[B.icon] && typeof c.DC_GLYPH[B.icon].f === 'function', k + ' has an icon and a drawing');
    assert.ok(B.ugx || B.growth, k + ' can be upgraded (cxUpgradable: its upgrades do their own thing, or it grows the population)');
    const T = c.BTIER[k] && c.BTIER[k][2];
    assert.ok(T && T.n && T.h === 24 && T.ug === 2 && T.uh === 1.5, k + ' retools to tier II like the Treasury');
    const L = Object.entries(T.lines);
    assert.equal(L.length, 2, k + ' has two lines');
    for (const [ln, l] of L) {
      assert.ok(l.n && l.s && l.d, `${k} ${ln} has a name, a summary and a description`);
      assert.deepEqual(copy(l.up), { goods: 2 }, `${k} ${ln} uses 2 goods a day`);
      for (const s of Object.keys(l.once || {})) assert.ok(STATS.includes(s), `${k} ${ln} changes only census scales`);
    }
    for (const s of Object.keys(B.once || {})) assert.ok(STATS.includes(s), k + ' changes only census scales');
  }
  assert.deepEqual(copy(c.MILESTONES.find(m => m.p === 75).b), KEYS, 'all four unlock at 75 million people');
  assert.deepEqual(copy(c.BUILDINGS.customs.needB), ['market'], 'the Customs House needs a Market Hall');
  assert.deepEqual(copy(c.BUILDINGS.assay.needB), ['goldmine'], 'the Assay Office needs a Gold Mine');
  assert.deepEqual(copy(c.BUILDINGS.savings.once), { happy: 1 }, 'the Savings Bank: Happiness +1 when it opens');
  assert.equal(c.BUILDINGS.savings.growth, 0.03, 'the Savings Bank: population growth +3%');
  assert.deepEqual(copy(c.BTIER.counting[2].lines.guild.once), { corrupt: -4 }, 'the Guild of Accountants: Corruption −4 when it opens');
  assert.equal(c.BTIER.savings[2].lines.postal.mig, 0.04, 'the Postal Savings Bank: immigration +4%');
  assert.deepEqual(Object.keys(c.BTIER.customs[2].lines), ['bonded', 'tariff']);
  assert.deepEqual(Object.keys(c.BTIER.counting[2].lines), ['clearing', 'guild']);
  assert.deepEqual(Object.keys(c.BTIER.assay[2].lines), ['vault', 'goldx']);
  assert.deepEqual(Object.keys(c.BTIER.savings[2].lines), ['postal', 'society']);
  assert.match(read('0090-growth-milestones.js'), /\{p:75,/, 'the game has a 75 million milestone');
});

test('what each does at its tier, line and upgrades', () => {
  const c = load(), at = (tb, l, ln, u) => c.wlAmt(c[tb], { l, ln, u });
  assert.equal(at('WL_CUS', 1, '', 0), 2); assert.equal(at('WL_CUS', 1, '', 5), 3);
  assert.equal(at('WL_CUS', 2, 'bonded', 0), 3); assert.equal(at('WL_CUS', 2, 'bonded', 5), 4);
  assert.equal(at('WL_CUS', 2, 'tariff', 0), 4.5); assert.equal(at('WL_CUS', 2, 'tariff', 5), 5.5);
  assert.equal(at('WL_CNT', 1, '', 0), 0.15); assert.equal(at('WL_CNT', 1, '', 5), 0.2);
  assert.equal(at('WL_CNT', 2, 'clearing', 0), 0.3); assert.equal(at('WL_CNT', 2, 'guild', 5), 0.25);
  assert.equal(at('WL_AU', 1, '', 0), 0.5); assert.equal(at('WL_AU', 1, '', 5), 0.75);
  assert.equal(at('WL_AU', 2, 'vault', 0), 0.75); assert.equal(at('WL_AU', 2, 'goldx', 5), 1);
  assert.equal(at('WL_CUS', 1, '', 9), 3, 'no more than five blocks count');
  assert.match(c.BUILDINGS.customs.d, /Goods \+2 a day for each trade deal in force.*up to \+3 with all five upgrades/);
  assert.match(c.BUILDINGS.counting.d, /is 15% less, up to 20% with all five upgrades/);
  assert.match(c.BUILDINGS.assay.d, /dig 50% more, up to 75% with all five upgrades/);
  assert.match(c.BTIER.customs[2].lines.tariff.s, /goods \+4\.5 a day for each trade deal, rising to \+5\.5 at gold II/);
});

test('the best finished one counts, in the cities the nation holds', () => {
  const c = load();
  const n = nation([[bld('customs', { ug: 5 })], [t2('customs', 'tariff', 1)], [t2('customs', 'bonded', 5, { d: NOW + DAY })]]);
  assert.deepEqual(copy(c.wlOf(n, 'customs', NOW)), { l: 2, ln: 'tariff', u: 1, d: NOW - DAY, s: 21 }, 'tier II beats tier I; one not yet built does not count');
  const T = { owner: { 0: 0, 10: 1, 20: 0 } };
  assert.equal(c.wlOf(n, 'customs', NOW, T, 0).l, 1, 'a city taken by another nation does not count');
  assert.equal(c.wlOf(Object.assign(n, { npc: 1 }), 'customs', NOW), null, 'computer nations have none');
  assert.equal(c.wlOf(nation([[bld('farm')]]), 'customs', NOW), null);
});

/* a map of three nations for the economy: me (0), a partner (1), an enemy (2) */
function world(n, opts = {}) {
  const T = { list: [{ id: 'me', n }, { id: 'pa', n: nation([]) }, { id: 'en', n: nation([]) }], byId: { me: 0, pa: 1, en: 2 }, owner: { 0: 0, 10: 0 } };
  const agg = [{ up: { food: 4, timber: 0, iron: 0, oil: 2, goods: 10 } }, { up: { food: 0, timber: 0, iron: 0, oil: 0, goods: 0 } }, { up: { food: 0, timber: 0, iron: 0, oil: 0, goods: 0 } }];
  const mk = () => Object.fromEntries(['food', 'timber', 'iron', 'oil', 'goods'].map(r => [r, new Float64Array(3)]));
  const prod = mk(), dem = mk();
  dem.goods[0] = 30; dem.food[0] = 20; dem.oil[0] = 5;
  const deals = [{ a: 'me', b: 'pa' }, { a: 'pa', b: 'me' }, { a: 'me', b: 'en' }, { a: 'me', b: 'gone' }];
  const c = load(Object.assign({ cityState: () => ({ agg }), collectDeals: () => ({ active: deals }), atWar: (a, b) => [a, b].includes('en') }, opts));
  return { c, T, agg, prod, dem };
}

test('in the economy: customs duties on deals in force, the upkeep the Counting House saves, gold traded for goods', () => {
  const mine = { c: 0, b: { k: 'goldmine', d: NOW - DAY } };
  const n = nation([[bld('customs'), bld('counting', { ug: 5 }), t2('assay', 'goldx', 0)]]);
  const { c, T, agg, prod, dem } = world(n, { gdMines: () => [[mine.c, mine.b]], gdState: () => ({ st: 'dig', r: 2 }) });
  c.rsEcon(T, prod, dem);
  assert.deepEqual(copy(agg[0].wlCus), { c: 2, g: 4 }, 'two deals in force: one with the enemy at war and one with a nation off the map do not count');
  assert.equal(Math.round(dem.goods[0] * 100) / 100, 28, 'gold Counting House: 20% of the 10 goods of upkeep saved');
  assert.equal(Math.round(dem.food[0] * 100) / 100, 19.2);
  assert.equal(Math.round(dem.oil[0] * 100) / 100, 4.6);
  assert.deepEqual(copy(agg[0].wlUp), { food: 0.8, oil: 0.4, goods: 2 });
  assert.deepEqual(copy(agg[0].wlAu), { bars: 3.5, g: 17.5 }, 'the Gold Exchange: 2 bars a day, 75% more from the Exchange, 5 goods each');
  assert.equal(Math.round(prod.goods[0] * 100) / 100, 21.5, 'goods from deals and gold go into output');
  assert.equal(prod.goods[1], 0, 'other nations without the buildings are untouched');
  assert.deepEqual(c.bldEffectsX(agg[0]), ['customs duties: goods +4 a day from 2 trade deals', 'the Counting House saves 0.8 food, 0.4 oil, 2 goods a day of upkeep', 'the Gold Exchange: goods +17.5 a day']);
  /* without them, nothing changes */
  const w = world(nation([[bld('farm')]]));
  w.c.rsEcon(w.T, w.prod, w.dem);
  assert.equal(w.dem.goods[0], 30); assert.equal(w.prod.goods[0], 0);
  assert.equal(w.agg[0].wlCus, null); assert.equal(w.agg[0].wlUp, null);
});

test('the Assay Office: Gold Mines dig more, for the time it stood', () => {
  const n = nation([[bld('assay', { d: NOW - 5 * DAY })]]);
  const T = { list: [{ id: 'me', n }], byId: { me: 0 }, owner: { 0: 0 } };
  const c = load();
  assert.equal(c.gdState({}, {}, NOW, T, 0).r, 3, 'a bar a day... 2 here, half as much again');
  assert.equal(c.gdState({}, {}, NOW, { list: [{ id: 'x', n: nation([]) }], byId: {}, owner: {} }, 0).r, 2, 'without one, as before');
  assert.equal(c.gdDug(n, NOW - 2 * DAY, NOW, T, 0), 15, 'dug while it stood: 10 bars, half as much again');
  assert.equal(c.gdDug(n, NOW - 10 * DAY, NOW, T, 0), 12.5, 'built halfway through: half of it counts');
  c.S.nation = n;
  assert.equal(c.gdState(n.cities[0], {}, NOW, null).r, 3, 'the player’s own mine, when the map is not given');
  const g = load({ gdState: () => ({ st: 'out' }) });
  assert.equal(g.gdState({}, {}, NOW, T, 0).st, 'out', 'a spent mine stays spent');
});

test('the Bullion Vault: foreign operations against the nation’s money are 20 points less likely to succeed', () => {
  const n = nation([[t2('assay', 'vault', 0)]]), x = { id: 'zz', n, npc: false };
  const c = load({ cvOdds: (me, x, k) => ({ p: k === 'r' ? 25 : 60, x: 30, ps: [['their safety', k === 'r' ? -30 : 0]], px: [] }) });
  for (const k of ['c', 'd']) { const r = c.cvOdds({}, x, k); assert.equal(r.p, c.CV_KINDS[k].base - 20, k); assert.deepEqual(copy(r.ps.at(-1)), ['their Bullion Vault', -20]); }
  assert.equal(c.cvOdds({}, x, 'r').p, 10, 'the floor of 10% holds');
  assert.equal(c.cvOdds({}, x, 's').p, 60, 'a scandal is not about money');
  assert.equal(c.cvOdds({}, x, 'b').p, 60, 'nor are stolen blueprints');
  assert.equal(c.cvOdds({}, { id: 'zz', n: nation([[bld('assay')]]) }, 'c').p, 60, 'the Assay Office alone does not guard');
  assert.deepEqual(copy(c.buT3Def(n, NOW)), [['Bullion Vault', '−20 success against counterfeits, credit downgrades and trade sabotage']]);
});

test('the Savings Bank: tax above 50% slows growth half as much; the Building Society: more room for people', () => {
  const c = load();
  const n = t => nation([[bld('savings')]], { s: { tax: t } });
  assert.equal(c.ct2TaxFree(n(80), NOW), 15, '30 points over the line count as 15');
  assert.equal(c.ct2TaxFree(n(45), NOW), 0, 'under the line nothing to free');
  assert.equal(c.ct2TaxFree(nation([[bld('farm')]], { s: { tax: 80 } }), NOW), 0, 'without one, as before');
  const co = load({ ct2TaxFree: () => 5 });
  assert.equal(co.ct2TaxFree(n(80), NOW), 17.5, 'with a Housing Co-operative’s 5 points: half of the 25 left');
  assert.match(read('0120-migration.js'), /s\.tax-50-\(typeof ct2TaxFree==='function'\?ct2TaxFree\(n,now\):0\)/, 'rateOf slows growth by the tax over 50 less ct2TaxFree');
  /* the Building Society: half of two cities have Housing Estates */
  const bs = u => nation([[t2('savings', 'society', u), bld('housing')], [bld('farm')]]);
  assert.equal(c.capacityOf('me', bs(0)), 102.5, '5% × half the cities');
  assert.equal(c.capacityOf('me', bs(5)), 105, 'gold II: 10% × half');
  assert.equal(c.capacityOf('me', nation([[t2('savings', 'postal', 5), bld('housing')]])), 100, 'the Postal Savings Bank gives no room');
});

test('the Bonded Warehouse’s trade deal slot, and the upgrade panel’s words', () => {
  const c = load();
  c.S.nation = nation([[bld('farm')]]);
  assert.equal(c.maxDeals(), 12);
  c.S.nation = nation([[t2('customs', 'bonded', 0)]]);
  assert.equal(c.maxDeals(), 13);
  c.S.nation = nation([[t2('customs', 'tariff', 0)]]);
  assert.equal(c.maxDeals(), 12);
  c.S.nation = nation([[bld('customs', { ug: 2 })]]);
  assert.equal(c.nbUgLine('customs', 3), 'goods +2.6 a day for each trade deal');
  c.S.nation = nation([[t2('counting', 'clearing', 0)]]);
  assert.equal(c.nbUgLine('counting', 5), 'building upkeep 35% less');
  c.S.nation = nation([[bld('assay')]]);
  assert.equal(c.nbUgLine('assay', 1), 'Gold Mines dig 55% more');
  assert.equal(c.nbUgLine('savings', 1), '', 'the Savings Bank grows like any building');
  assert.match(read('0060-trade.js'), /wlSlots\(\)\)src\.push\('1 from your Bonded Warehouse'\)/, 'the trade page says where the slot comes from');
});

test('the real game calls what the part wraps, where it expects', () => {
  const def = (f, name) => assert.match(read(f), new RegExp('^function ' + name + '\\(', 'm'), `${name} is a function of ${f}`);
  def('1010-player-survey.js', 'rsEcon'); def('1210-admin-portal-diplomatic-relations-page.js', 'gdState');
  def('1210-admin-portal-diplomatic-relations-page.js', 'gdDug'); def('0220-round-9.js', 'cvOdds'); def('0220-round-9.js', 'buT3Def');
  def('1210-admin-portal-diplomatic-relations-page.js', 'ct2TaxFree'); def('0120-migration.js', 'capacityOf');
  def('0820-badge-on-every-page-that-needs.js', 'maxDeals'); def('0560-founding-edict.js', 'nbUgLine'); def('0270-round-10.js', 'bldEffectsX');
  const e = read('0060-trade.js'), up = e.indexOf('dem[r][i]+=a.up[r]'), rs = e.indexOf('rsEcon(T,prod,dem)'), dl = e.indexOf('const dl=collectDeals()');
  assert.ok(up > 0 && rs > up && dl > rs, 'economy() asks rsEcon after the cities’ output and upkeep, before the deals flow');
  assert.ok(SRC.startsWith('/*@eager:'), 'the part loads with the game: saved buildings need their definitions');
  const eager = fs.readFileSync(new URL('../game/eager-parts.txt', import.meta.url), 'utf8');
  for (const f of ['0060', '0120', '0220', '0270', '0560', '0820', '1010', '1210']) assert.match(eager, new RegExp('^' + f + '-', 'm'), f + ' loads with the game, before this part');
  const { BQ_B } = { BQ_B: JSON.parse(/export const BQ_B = (\{.*\});/.exec(fs.readFileSync(new URL('../functions/build-rules.js', import.meta.url), 'utf8'))[1]) };
  const c = load();
  for (const k of KEYS) assert.equal(BQ_B[k], c.BUILDINGS[k].h, k + '’s hours are on the server');
});
