// The summit honours (game/parts/js/2027-01-09-summit-honours.js, docs/top-honours.md): 9 Prismatic and 13 Obsidian that
// make the ten ranks above The Ledger Itself reachable. Each goal runs here against stand-ins that hand back the figure it
// should read: met at the goal, not met one short, nothing when new.
//   node --test test/summit-honours.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const LAST = "achDef('odd','obs-obs12',", at = html.indexOf('/* ───────── the summit honours:'), end = html.indexOf('\n', html.indexOf(LAST));
assert.ok(at > 0 && end > at, 'the section');
const TIER = { b: 10, s: 25, g: 50, p: 100, x: 200, o: 500 }, DAY = 864e5, NOW = Date.UTC(2028, 5, 1), num = re => +html.match(re)[1];
const CATS = ['sedes', 'scutum', 'vexillum', 'scriptura', 'moneta', 'persona', 'hymnus'], A = {}, n = x => x.n;
const ctx = vm.createContext({
  Math, Object, Array, Set, Map, String, OBS_HINT: 'the hint', HEX_MAX: num(/HEX_MAX=(\d+)/), WALL_TOP: 3, CT_RULES: { CATS }, BUILDINGS: { farm: 1, market: 1 }, ACH_BY_ID: {}, fmt0: v => v.toLocaleString('en-US'),
  achDef: (c, id, t, nm, d, g, f, o) => { assert.ok(!A[id], 'defined twice: ' + id); A[id] = { c, id, t, n: nm, d, g, f, o: o || {} }; },
  achParts: (c, id, t, nm, d, f, o) => { assert.ok(!A[id], 'defined twice: ' + id); A[id] = { c, id, t, n: nm, d, g: 0, parts: f, f: x => (f(x).every(p => p.ok) ? 1 : 0), o: o || {} }; },
  achP: (l, ok) => ({ l, ok: !!ok }), achM: (x, k, f) => f(), aT: (x, k) => (n(x).tly && n(x).tly[k]) || 0, aKeys: (x, pre) => Object.keys(n(x).tly || {}).filter(k => k.startsWith(pre)).length,
  aClaims: x => n(x).claims || 0, aHexes: x => n(x).hexes || 0, prvPeak: m => 1 + (m.provs || 0), aBldN: x => n(x).blds || 0, aStock: x => n(x).hoard || 0, aWalls: x => n(x).walls || [],
  cxTier: (b, now) => { if (b.bad) throw Error('unread'); return { t: b.tu && b.tu.d <= now ? b.tu.l : b.tr || 1 }; },
  airStreak: (m, now) => (m.airs0 ? Math.floor((now - m.airs0) / DAY) : 0), airUp: m => m.air || [], AIR_REGS: () => 38, wgStamps: x => Object.keys(n(x).psp || {}).length, ctPlaces: x => n(x).ctp || [],
});
vm.runInContext(html.slice(at, end), ctx);
const val = (id, m) => +A[id].f({ n: m, me: true, now: NOW }) || 0, times = (g, f) => Array.from({ length: g }, (_, i) => f(i)), keys = (g, pre = 'k') => Object.fromEntries(times(g, i => [pre + i, 1]));
const tly = k => g => ({ tly: { [k]: g } }), city = b => ({ c: 1, b }), four = g => ({ cities: [city(times(g, () => ({ k: 'farm', d: 0, tr: 4 })))] });
/* achievements held, by tier: a stand-in register with plenty of each */
for (const t of ['p', 'x', 'o']) for (let i = 0; i < 150; i++) ctx.ACH_BY_ID[t + i] = { t };

/* a counted goal: the nation that stands at g, and the highest achievement that counted the same thing before it */
const COUNTS = {
  'land-claim5000': [g => ({ claims: g }), 'land-claim2500', 2500], 'obs-hexmax': [g => ({ hexes: g }), 'obs-hex5000', 5000], 'obs-city100': [g => ({ cities: times(g, () => city([])) }), 'land-city50', 50],
  'obs-prv80': [g => ({ provs: g }), 'prv-add40', 40], 'bld-sky1000': [g => ({ blds: g }), 'bld-sky400', 400], 'obs-sky2000': [g => ({ blds: g }), 'bld-sky400', 400], 'bld-top25': [four], 'obs-top100': [four],
  'eco-hoard50000': [g => ({ hoard: g }), 'eco-hoard10000', 10000], 'obs-hoard': [g => ({ hoard: g }), 'eco-hoard10000', 10000], 'obs-trade1000': [tly('log:trade'), 'eco-trade300', 300],
  'exp-500': [tly('exp'), 'exp-250', 250], 'obs-exp1000': [tly('exp'), 'exp-250', 250], 'war-wall50': [g => ({ walls: [...times(g, () => 3), 2, 1] }), 'war-wall20', 20], 'cab-dynasty10': [tly('log:leader'), 'cab-dynasty5', 5],
  'air-days365': [g => ({ airs0: NOW - g * DAY }), 'air-days100', 100], 'obs-stamps30': [g => ({ psp: keys(g) }), 'gwy-ten', 10],
  'obs-ctall': [g => ({ cte: CATS.map((c, i) => `${i}:${c}`), ctp: times(g, i => i + '/1') }), 'obs-cert'],
  'odd-plat100': [g => ({ ach: keys(g, 'p') })], 'obs-prism40': [g => ({ ach: keys(g, 'x') })], 'obs-obs12': [g => ({ ach: keys(g, 'o') })],
};

test('nine Prismatic and thirteen Obsidian: 8,300 prestige', () => {
  assert.deepEqual(Object.keys(A).sort(), [...Object.keys(COUNTS), 'obs-air'].sort());
  const k = t => Object.values(A).filter(a => a.t === t).length;
  assert.deepEqual([k('x'), k('o'), Object.keys(A).length], [9, 13, 22]); assert.equal(Object.values(A).reduce((s, a) => s + TIER[a.t], 0), 8300);
  for (const a of Object.values(A)) { assert.ok(a.d.length > 15 && /\.$/.test(a.d) && a.n.length > 3, a.id); assert.equal(a.o.sec, a.t === 'o' ? 'the hint' : undefined, a.id + ': every Obsidian is a secret until it is earned'); }
});

test('each id and each name is new: defined once in the whole game', () => {
  for (const a of Object.values(A)) { assert.equal(html.split(`'${a.id}','`).length - 1, 1, a.id); assert.equal(html.split(`','${a.n}',`).length - 1, 1, a.n); }
});

test('each count is met at its goal, not one short of it, and is nothing for a new nation', () => {
  for (const [id, [nation, lower, lowerGoal]] of Object.entries(COUNTS)) {
    const a = A[id]; assert.equal(val(id, nation(a.g)), a.g, id + ' reads its count'); assert.ok(val(id, nation(a.g - 1)) < a.g, id + ' is not met one short'); assert.equal(val(id, {}), 0, id + ' is nothing for a new nation');
    if (lower) assert.ok(html.includes(`'${lower}','`), lower); if (lowerGoal) assert.ok(a.g > lowerGoal, `${id}: ${a.g} above ${lower}'s ${lowerGoal}`);
  }
  for (const [x, o] of [['land-claim5000', 'obs-hexmax'], ['bld-sky1000', 'obs-sky2000'], ['bld-top25', 'obs-top100'], ['eco-hoard50000', 'obs-hoard'], ['exp-500', 'obs-exp1000']]) assert.ok(A[o].g > A[x].g, o);
});

test('no goal asks for more than the game can hold', () => {
  assert.equal(A['obs-hexmax'].g, num(/HEX_MAX=(\d+)/)); assert.ok(A['land-claim5000'].g <= num(/CLAIM_MAX=(\d+)/)); assert.ok(A['obs-prv80'].g < num(/PRV_MAXL=(\d+)/), 'the first province is not added');
  assert.ok(html.match(/AIR_RULES=\{[^\n]*?max:(\d+)/)[1] >= 100, 'routes'); assert.ok(A['obs-hoard'].g < num(/WH_RECORD_MAX=(\d+)/), 'the stores');
  assert.ok((html.match(/WORLD_AT=\{([\s\S]*?)\n?\};/)[1].match(/:\[/g) || []).length > A['obs-stamps30'].g + 5, 'regions to have a stamp of');
  /* cities: those a nation may found, and the captured ones every nation has room for */
  const at = html.match(/const CITY_POP_AT=\[([\s\S]*?)\];/)[0], own = vm.runInNewContext(at + 'CITY_POP_AT.length') + 1 + 21 + num(/COL_CITIES=(\d+)/); assert.ok(own + num(/CQ_MAX=(\d+)/) >= A['obs-city100'].g, String(own));
  /* and there are more of each tier to hold than these ask for */
  const held = t => [...html.matchAll(new RegExp(`'${t}','(?:[^'\\\\]|\\\\.)+'`, 'g'))].length; for (const [id, t] of [['odd-plat100', 'p'], ['obs-prism40', 'x'], ['obs-obs12', 'o']]) assert.ok(held(t) > A[id].g * 1.3, id + ' ' + held(t));
});

test('a building counts at tier IV: finished, of a kind there is, its retool done', () => {
  const f = b => val('bld-top25', { cities: [city([b]), {}] });
  assert.equal(f({ k: 'farm', d: 0, tr: 4 }), 1); assert.equal(f({ k: 'farm', d: 0, tr: 3, tu: { l: 4, d: NOW } }), 1);
  for (const b of [{ k: 'farm', d: 0, tr: 3 }, { k: 'farm', d: NOW + 1, tr: 4 }, { k: 'gone', d: 0, tr: 4 }, { k: 'farm', d: 0, tr: 3, tu: { l: 4, d: NOW + 1 } }, { k: 'farm', d: 0, tr: 4, bad: 1 }]) assert.equal(f(b), 0, JSON.stringify(b));
});

test('The Sky, by Timetable: a hundred routes, a year without a cancelled flight and every open region', () => {
  const full = { air: times(100, () => ({})), airs0: NOW - 365 * DAY, tly: keys(38, 'airreg:') };
  assert.equal(val('obs-air', full), 1); assert.equal(val('obs-air', {}), 0); assert.equal(A['obs-air'].parts({ n: full, now: NOW }).length, 3);
  for (const less of [{ air: full.air.slice(1) }, { airs0: NOW - 364 * DAY }, { tly: keys(37, 'airreg:') }]) assert.equal(val('obs-air', { ...full, ...less }), 0, Object.keys(less)[0]);
});

test('Summa Cum Laude: a first place counts once a category, and a second place not at all', () => {
  const f = (cte, ctp) => val('obs-ctall', { cte, ctp });
  assert.equal(f(['1:sedes', '2:sedes'], ['1/1', '2/1']), 1); assert.equal(f(['1:sedes', '2:scutum'], ['1/1', '2/2']), 1); assert.equal(f(['1:else'], ['1/1']), 0); assert.equal(f([], ['1/1']), 0);
});
