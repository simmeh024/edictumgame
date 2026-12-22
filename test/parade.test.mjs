// Order a parade (3 Dec 2026; game/edictum.html): what it takes from the stores, the weariness it lifts, the week
// between parades and the mood it leaves behind. Checked with the game's own code, cut from its source.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const DAY = 864e5;

/* the game's own parade functions, over stubs for the few things they ask the rest of the game for */
const ctx = vm.createContext({
  /* no research, unless a test gives some */
  rsFxN: n => ({ pm: n && n.rsch ? 3 : 0 }),
  DAY, WW_OR_EXTRA: 20, RES: ['food', 'timber', 'iron', 'oil', 'goods'],
  clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
  myId: () => 'me', resName: r => r,
  weary: 0, prod: null, stock: { food: 1e4, timber: 1e4, iron: 1e4, oil: 1e4, goods: 1e4 }, mandate: true,
  wrWeary: () => ctx.weary, wwState: () => ({ v: ctx.weary, or: ctx.weary > 100 }),
  stockNow: () => ctx.stock, mdOk: () => ctx.mandate, mdCost: () => 3,
  lacking: (cost, st) => ctx.RES.filter(r => cost[r] && st[r] + 1e-6 < cost[r]).map(r => Math.ceil(cost[r] - st[r]) + ' ' + r),
  economy: () => { if (!ctx.prod) throw new Error('no economy yet'); return { byDoc: new Map(), T: { byId: { me: 0 } }, prod: ctx.prod }; },
});
vm.runInContext([
  cut('const PD_GAP=', '\n/* a third of what').replace(/^const /gm, 'var '),
  fn('pdCost'), fn('pdWait'), fn('pdWwCut'), fn('pdPlan'), fn('pdBoon'),
].join('\n'), ctx);
const K = k => vm.runInContext(k, ctx);
const cost = (n, t) => ({ ...vm.runInContext('pdCost', ctx)(n, t) });
const wait = (n, t) => vm.runInContext('pdWait', ctx)(n, t);
const lift = (n, t) => vm.runInContext('pdWwCut', ctx)(n, t);
const plan = (n, t) => vm.runInContext('pdPlan', ctx)(n, t);
const boon = (n, t) => vm.runInContext('pdBoon', ctx)(n, t);
const makes = (food, oil, goods) => { ctx.prod = { food: [food], oil: [oil], goods: [goods], timber: [0], iron: [0] }; };

test('the price is a third of a day’s food, oil and goods', () => {
  assert.equal(K('PD_SHARE'), 0.3);
  makes(1000, 300, 500);
  assert.deepEqual(cost({}, 0), { food: 300, oil: 90, goods: 150 });
  makes(3000, 900, 1500);
  assert.deepEqual(cost({}, 0), { food: 900, oil: 270, goods: 450 }, 'three times the nation, three times the bill');
});

test('a nation that makes almost nothing still pays the floor', () => {
  makes(1, 0, 0);
  assert.deepEqual(cost({}, 0), { ...K('PD_MIN') }, 'the floor stands in for the share');
  ctx.prod = null;
  assert.deepEqual(cost({}, 0), { ...K('PD_MIN') }, 'and so it does when the economy cannot be read at all');
});

test('the parade lifts 40 points of weariness, and one more for every point past 100', () => {
  const cases = [[100, 40], [105, 45], [110, 50], [115, 55], [120, 60]];
  for (const [v, want] of cases) { ctx.weary = v; assert.equal(lift({}, 0), want, `at ${v}`); }
  ctx.weary = 110.9;
  assert.equal(lift({}, 0), 50, 'the points are counted off whole, rounded down');
});

test('below 100 it is the flat 40, and never more than the nation carries', () => {
  ctx.weary = 99;
  assert.equal(lift({}, 0), 40);
  ctx.weary = 40;
  assert.equal(lift({}, 0), 40);
  ctx.weary = 25.8;
  assert.equal(lift({}, 0), 25, 'it cannot take off more than there is');
  ctx.weary = 0;
  assert.equal(lift({}, 0), 0, 'and a nation at ease has nothing to lift');
});

test('one parade a week', () => {
  assert.equal(K('PD_GAP'), 7 * DAY);
  const t = 30 * DAY;
  assert.equal(wait({}, t), 0, 'a nation that has never held one may hold one now');
  assert.equal(wait({ pdk: t }, t), 7 * DAY);
  assert.equal(wait({ pdk: t }, t + 5 * DAY), 2 * DAY);
  assert.equal(wait({ pdk: t }, t + 7 * DAY), 0);
  assert.equal(wait({ pdk: t }, t + 40 * DAY), 0, 'and it does not go negative');
});

test('the plan refuses a parade the stores, the clock or the mandate will not have', () => {
  makes(1000, 300, 500); ctx.weary = 60; ctx.mandate = true;
  const t = 50 * DAY;
  assert.equal(plan({}, t).ok, true);
  assert.equal(plan({}, t).ww, 40, 'and it says what it would lift');
  assert.equal(plan({ pdk: t - DAY }, t).ok, false, 'not twice in a week');
  ctx.stock = { food: 10, timber: 0, iron: 0, oil: 90, goods: 150 };
  const P = plan({}, t);
  assert.equal(P.ok, false);
  assert.deepEqual([...P.short], ['290 food'], 'and it names what the stores are short of');
  ctx.stock = { food: 1e4, timber: 1e4, iron: 1e4, oil: 1e4, goods: 1e4 };
  ctx.mandate = false;
  assert.equal(plan({}, t).ok, false, 'and not without the mandate for it');
  ctx.mandate = true;
});

test('the mood it leaves runs out by itself', () => {
  const t = 60 * DAY, u = t + 3 * DAY;
  assert.equal(K('PD_MOOD'), 8);
  assert.equal(K('PD_DAYS'), 3);
  assert.equal(boon({ pdb: { v: 8, u } }, t), 8);
  assert.equal(boon({ pdb: { v: 8, u } }, u - 1), 8);
  assert.equal(boon({ pdb: { v: 8, u } }, u), 0, 'the day it ends it is gone');
  assert.equal(boon({}, t), 0);
  assert.equal(boon({ pdb: { v: 400, u } }, t), 8, 'a forged record cannot ask for more than a parade gives');
  assert.equal(boon({ rsch: 1, pdb: { v: 400, u } }, t), 11, 'three more with every Culture technology for parades (22 December 2026)');
});

test('it is wired in as a decree, with a card and a story of its own', () => {
  assert.match(src, /MD_COST=\{[^}]*parade:2\}/, 'the Mandate card prices it with the other decrees, at 2');
  assert.match(src, /const GV_TABS=\[.*\['laws','Laws'\],\['actions','Government Actions'\]\];/, 'Government Actions is a tab of its own, next to Laws');
  assert.match(src, /laws:gvLaws,actions:gvActions\}/, 'and the page draws it');
  assert.match(src, /\.gv\[data-tab="actions"\]>#gv-p-actions\{display:block\}/, 'and shows it when it is picked');
  assert.match(src, /parade:\['Order a parade','actions'\]/, 'the Mandate card sends a reader to that tab');
  assert.ok(fn('gvActions').includes('pdCard(n,now)'), 'the card is drawn there');
  const figs = fn('gvActFigs');
  assert.ok(fn('gvActions').includes('gvActFigs(n,now)'), 'under figures at the top of the tab');
  assert.ok(/'Mandate'|>Mandate</.test(figs) && /War weariness/.test(figs) && /wwMeter\(W\)/.test(figs) && /Next parade/.test(figs),
    'the mandate, war weariness with its meter, and the week’s clock');
  assert.ok(/c3Strip\(n,now,\{compact:true,need:P\.cost/.test(figs), 'and the stores of every material, set against what a parade costs');
  assert.ok(!fn('gvOverview').includes('pdCard'), 'and no longer on the Overview');
  assert.match(src, /\n  parade:\{sec:'society',w:6,kick:'Decree'/, 'the Dispatch has a story for it');
  assert.match(src, /data-act="pd-ask"|data-act="pd-order"/, 'and the page has its buttons');
  assert.ok(/n\.pdb=\{v:pdMoodOf\(n\),u:now\+PD_DAYS\*DAY\};n\.pdk=now;/.test(src), 'ordering one sets the boon and the week’s clock');
  assert.ok(/delete n\.wwo;/.test(cut('function pdOrder', '\n/* the mood a parade')), 'and hands back the room an overrule borrowed');
  assert.ok(!/n\.wwyAt=/.test(cut('function pdOrder', '\n/* the mood a parade')),
    'and leaves the weariness clock alone, so the save still counts the climb or fall since the last one');
  assert.match(shim, /NX_KEYS\.pdk = 1;/, 'the week’s clock is the player’s own, as the tax clocks are');
  assert.ok(!/NX_KEYS\.pdb/.test(shim), 'and the mood stays shared, since the region works out the mood of its cities');
});
