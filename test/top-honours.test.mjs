// The top honours (game/parts/js/2026-12-23-top-honours.js, docs/top-honours.md): 20 Platinum, 23 Prismatic and
// 14 Obsidian for the top end, in the categories and on the counts the furthest nations had outrun. Each goal runs here
// against stand-ins that hand back the figure it should read: met at the goal, not met one short, nothing when new.
//   node --test test/top-honours.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const START = '/* ───────── the top honours:', LAST = "achDef('odd','obs-ach1000',";
const at = html.indexOf(START), end = html.indexOf('\n', html.indexOf(LAST));
assert.ok(at > 0 && end > at, 'the section');
const BLOCK = html.slice(at, end);
const TIER = { b: 10, s: 25, g: 50, p: 100, x: 200, o: 500 }, DAY = 864e5, NOW = Date.UTC(2027, 5, 1);
const num = re => +html.match(re)[1];
const PF = ['a', 'b', 'c', 'd', 'e', 'f', 'g'], TYPES = { nap: 6, trade: 6, research: 2 };
assert.equal([...html.match(/const PORTFOLIOS=\[([\s\S]*?)\n\];/)[1].matchAll(/^ {2}\['/gm)].length || 7, PF.length, 'seven ministers');

const A = {}, n = x => x.n;
const ctx = vm.createContext({
  Math, Object, Array, Set, Map, String, Infinity, DAY, OBS_HINT: 'the hint',
  achDef: (c, id, t, nm, d, g, f, o) => { assert.ok(!A[id], 'defined twice: ' + id); A[id] = { c, id, t, n: nm, d, g, f, o: o || {} }; },
  achParts: (c, id, t, nm, d, f, o) => { assert.ok(!A[id], 'defined twice: ' + id); A[id] = { c, id, t, n: nm, d, g: 0, parts: f, f: x => (f(x).every(p => p.ok) ? 1 : 0), o: o || {} }; },
  achP: (l, ok) => ({ l, ok: !!ok }), achPC: (x, k, min) => ({ l: k, ok: (n(x).cen || {})[k] >= min }), aCen: k => k, list: a => a.join(', '), achMoney: v => v + ' credits',
  aT: (x, k) => (n(x).tly && n(x).tly[k]) || 0, aTP: (x, k) => ((n(x).tly && n(x).tly[k]) || 0) + ((x.pend && x.pend[k]) || 0),
  aClaims: x => n(x).claims || 0, aHexes: x => n(x).hexes || 0, aTiN: (x, k) => (n(x).ti && n(x).ti[k]) || 0, prvPeak: m => 1 + (m.provs || 0),
  aTiers: x => Array(n(x).tier2 || 0).fill(1), aBldN: x => n(x).blds || 0, aCxLv: (x, l) => (l === 5 ? n(x).gold || 0 : 0),
  aIncome: x => n(x).inc || 0, aStock: x => n(x).hoard || 0, aGdp: x => n(x).gdp || 0, CATS: Array(27), aClasses: x => n(x).kinds || 0, aPolN: x => n(x).pols || 0,
  aParl: x => (n(x).seats ? { seats: n(x).seats } : null), aFirst: x => n(x).firsts || 0,
  achMoon: x => (n(x).moon ? { blds: n(x).moon } : null), SP_BLDS: { moon: { dome: {}, solar: {}, mine: {}, lab: {}, port: {}, ice: {}, plaque: { nu: 1 } } }, spLvAt: b => b.l || 1, SP_LV_MAX: 3,
  btCount: m => Object.keys(m || {}).length, BT_RS: Array(36), spMileHit: (m, w, i) => i === 2 && !!(m.miles || {})[w],
  aArmy: x => n(x).army || 0, WALL_TOP: 3, aWalls: x => n(x).walls || [], aTyLive: x => n(x).tys || [], aTyK: (x, k) => (n(x).tys || []).filter(T => T.k === k).length,
  TY_ACH: ['nap', 'trade', 'research'], TY_ALL: 14, TY_RULES: { max: TYPES }, emCorps: m => m.ems || 0, alLvOf: x => n(x).al || 0, ofcLastWar: x => n(x).war || 0,
  aCab: x => n(x).cab || [], PF_KEYS: PF, cuAlbOf: m => m.alb || {}, cuMembers: () => ctx.users, myId: () => 'me', CU_UN_MAX: 4, cuTop1: m => !!m.top1, cuTrust: (m, t) => (m.trust || 0) >= t,
  ppStats: m => ({ n: m.stamps || 0, reg: m.regs || 0 }), ppEndo: m => ({ trade: m.visas || 0, all: m.full || 0 }), PP_FIRST: 200,
  ctPlaces: x => n(x).ctp || [], CT_RULES: { CATS: ['sedes', 'scutum', 'vexillum', 'scriptura', 'moneta', 'persona', 'hymnus'] }, aAchN: x => n(x).achs || 0,
});
ctx.users = [];
vm.runInContext(BLOCK, ctx);
const val = (id, m, o) => +A[id].f(Object.assign({ n: m, me: true, now: NOW }, o || {})) || 0;
const times = (g, f) => Array.from({ length: g }, (_, i) => f(i)), keys = g => Object.fromEntries(times(g, i => ['n' + i, 1])), tly = k => g => ({ tly: { [k]: g } });
const moonKinds = ['dome', 'solar', 'mine', 'lab', 'port', 'ice'], team = (g, m, rest) => PF.map((_, i) => (i < g ? m : rest));

/* a counted goal: the nation that stands at g, and the highest achievement that counted the same thing before it */
const COUNTS = {
  'land-claim1000': [g => ({ claims: g }), 'land-claim150', 150], 'land-claim2500': [g => ({ claims: g }), 'land-claim150', 150],
  'land-city50': [g => ({ cities: times(g, () => ({})) }), 'land-city30', 30], 'land-wc25': [g => ({ ti: { 'World City': g } })],
  'prv-add40': [g => ({ provs: g })], 'obs-hex5000': [g => ({ hexes: g }), 'obs-land', 2500],
  'bld-tier50': [g => ({ tier2: g })], 'bld-tier200': [g => ({ tier2: g })], 'bld-sky400': [g => ({ blds: g }), 'bld-sky120', 120],
  'bld-ug-gold150': [g => ({ gold: g }), 'bld-ug-gold60', 60], 'obs-gold': [g => ({ gold: g }), 'bld-ug-gold60', 60],
  'eco-income200': [g => ({ inc: g })], 'eco-income1000': [g => ({ inc: g })], 'eco-hoard2500': [g => ({ hoard: g })], 'eco-hoard10000': [g => ({ hoard: g })],
  'eco-gdp1000': [g => ({ gdp: g })], 'obs-gdp': [g => ({ gdp: g })],
  'gov-cats12': [g => ({ kinds: g })], 'gov-cats20': [g => ({ kinds: g })], 'obs-cats': [g => ({ kinds: g })], 'pol-100': [g => ({ pols: g })], 'gv-seats1000': [g => ({ seats: g })],
  'soc-wb50': [tly('wlg')], 'exp-250': [tly('exp'), 'exp-100', 100], 'exp-first50': [g => ({ firsts: g }), 'exp-first25', 25],
  'sp-moon-top5': [g => ({ moon: times(g, i => ({ k: moonKinds[i], l: 3, d: 0 })) })], 'war-army1000': [g => ({ army: g }), 'war-army400', 400],
  'war-wall20': [g => ({ walls: [...times(g, () => 3), 2, 1] })], 'dip-tyold100': [g => ({ tys: [{ k: 'nap', at: NOW - g * DAY }] })], 'dip-tyold365': [g => ({ tys: [{ k: 'nap', at: NOW - g * DAY }] })],
  'cab-dynasty5': [tly('log:leader')], 'cab-loyal85': [g => ({ cab: team(g, { sk: 1, lo: 85 }, { sk: 5, lo: 84 }) })], 'cab-best': [g => ({ cab: team(g, { sk: 5, lo: 1 }, { sk: 4, lo: 99 }) })],
  'obs-cab': [g => ({ cab: team(g, { sk: 5, lo: 90 }, { sk: 5, lo: 89 }) })], 'cu-alb-50': [g => ({ alb: keys(g) })], 'cu-alb-150': [g => ({ alb: keys(g) })],
  'pass-reg10': [g => ({ regs: g })], 'pass-reg20': [g => ({ regs: g })], 'pass-visa25': [g => ({ visas: g })],
  'press-read100': [g => ({ dsp: { rb: g } })], 'press-read365': [g => ({ dsp: { rb: g } })], 'rdl-52': [tly('rdl')], 'obs-press': [tly('dsp:lead'), 'press-hold', 10],
  'ct-enter50': [tly('ctin')], 'ct-win7': [g => ({ ctp: [...times(g, i => i + '/1'), '90/2', '91/11'] })],
  'odd-ach600': [g => ({ achs: g }), 'obs-ach', 400], 'obs-ach800': [g => ({ achs: g }), 'obs-ach', 400], 'obs-ach1000': [g => ({ achs: g }), 'obs-ach', 400],
};
const OTHER = ['cur-union4', 'obs-cert', 'soc-six80', 'soc-six90', 'obs-day', 'obs-worlds', 'obs-concert', 'obs-coin', 'obs-pass'];

test('twenty Platinum, twenty-three Prismatic and fourteen Obsidian: 13,600 prestige', () => {
  assert.deepEqual(Object.keys(A).sort(), [...Object.keys(COUNTS), ...OTHER].sort());
  const k = t => Object.values(A).filter(a => a.t === t).length;
  assert.deepEqual([k('p'), k('x'), k('o')], [20, 23, 14]);
  assert.equal(Object.values(A).reduce((s, a) => s + TIER[a.t], 0), 13600);
  for (const a of Object.values(A)) assert.ok(a.d.length > 15 && /\.$/.test(a.d) && a.n.length > 3, a.id);
  /* every Obsidian is a secret until it is earned; the rest are not */
  for (const a of Object.values(A)) assert.equal(a.o.sec, a.t === 'o' ? 'the hint' : undefined, a.id);
  /* the categories that stopped at Gold, or a step above it, have an Obsidian of their own now */
  for (const c of ['cab', 'cur', 'pass', 'press', 'cert']) assert.equal(Object.values(A).filter(a => a.c === c && a.t === 'o').length, 1, c);
});

test('each id and each name is new: defined once in the whole game', () => {
  for (const a of Object.values(A)) {
    assert.equal(html.split(`'${a.id}','`).length - 1, 1, a.id);
    assert.equal(html.split(`','${a.n}',`).length - 1, 1, a.n);
  }
});

test('each count is met at its goal, not one short of it, and is nothing for a new nation', () => {
  for (const [id, [nation, lower, lowerGoal]] of Object.entries(COUNTS)) {
    const a = A[id];
    assert.equal(val(id, nation(a.g)), a.g, id + ' reads its count');
    /* (one short of 10 quadrillion is not a number a float can hold) */
    assert.ok(val(id, nation(a.g > 2 ** 53 ? a.g * 0.999 : a.g - 1)) < a.g, id + ' is not met one short');
    assert.equal(val(id, {}), 0, id + ' is nothing for a new nation');
    if (lower) { assert.ok(html.includes(`'${lower}','`), lower); assert.ok(a.g > lowerGoal, `${id}: ${a.g} above ${lower}'s ${lowerGoal}`); }
  }
});

test('within a count the tiers climb with the goal', () => {
  const order = [['land-claim1000', 'land-claim2500'], ['bld-tier50', 'bld-tier200'], ['bld-ug-gold150', 'obs-gold'], ['eco-income200', 'eco-income1000'], ['eco-hoard2500', 'eco-hoard10000'], ['eco-gdp1000', 'obs-gdp'],
    ['gov-cats12', 'gov-cats20', 'obs-cats'], ['dip-tyold100', 'dip-tyold365'], ['cu-alb-50', 'cu-alb-150'], ['pass-reg10', 'pass-reg20'], ['press-read100', 'press-read365'], ['odd-ach600', 'obs-ach800', 'obs-ach1000']];
  for (const l of order) for (let i = 1; i < l.length; i++) { assert.ok(A[l[i]].g > A[l[i - 1]].g, l[i]); assert.ok(TIER[A[l[i]].t] >= TIER[A[l[i - 1]].t], l[i]); }
});

test('no goal asks for more than the game can hold', () => {
  assert.ok(A['obs-hex5000'].g <= num(/HEX_MAX=(\d+)/) && A['land-claim2500'].g <= num(/CLAIM_MAX=(\d+)/), 'land');
  assert.ok(A['exp-first50'].g <= num(/SITE_MAX=(\d+)/), 'sites'); assert.equal(num(/CU_UN_MAX=(\d+)/), 4, 'a union'); assert.equal(num(/SP_LV_MAX=(\d+)/), 3, 'levels');
  assert.equal(num(/PP_BOOK=(\d+)/) * num(/PP_SLOTS=(\d+)/), 200, 'the passport'); assert.ok(num(/CU_ALB_MAX=(\d+)/) >= A['cu-alb-150'].g, 'the album');
  /* the register itself holds more than the last ribbon asks for */
  assert.ok([...html.matchAll(/'(b|s|g|p|x|o)','(?:[^'\\]|\\.)+'/g)].length > A['obs-ach1000'].g + 100);
});

test('the good figures count together: one short of the mark and it is not met', () => {
  const six = ['happy', 'health', 'edu', 'safety', 'equal', 'env'], nine = [...six, 'wealth', 'culture', 'sci'];
  for (const [id, ks, min] of [['soc-six80', six, 80], ['soc-six90', six, 90], ['obs-day', nine, 90]]) {
    const cen = Object.fromEntries(ks.map(k => [k, min]));
    assert.equal(val(id, { cen }), 1, id); assert.equal(A[id].parts({ n: { cen } }).length, ks.length);
    for (const k of ks) assert.equal(val(id, { cen: { ...cen, [k]: min - 1 } }), 0, id + ' without ' + k);
  }
});

test('a lunar building counts once a kind, only finished, at the top level, and of a kind that has levels', () => {
  const f = moon => val('sp-moon-top5', { moon });
  assert.equal(f([{ k: 'dome', l: 3, d: 0 }, { k: 'dome', l: 3, d: 0 }]), 1); assert.equal(f([{ k: 'dome', l: 2, d: 0 }]), 0);
  assert.equal(f([{ k: 'dome', l: 3, d: NOW + 1 }]), 0); assert.equal(f([{ k: 'plaque', l: 3, d: 0 }]), 0); assert.equal(f([{ k: 'gone', l: 3, d: 0 }]), 0);
});

test('Two Worlds and a Rock: the Moon, Mars and the whole of the belt’s research', () => {
  const full = { miles: { moon: 1, mars: 1 }, belt: { rd: keys(36) } };
  assert.equal(val('obs-worlds', full), 1); assert.equal(val('obs-worlds', { ...full, miles: { moon: 1 } }), 0); assert.equal(val('obs-worlds', { ...full, belt: { rd: keys(35) } }), 0);
  assert.equal(val('obs-worlds', full, { npc: true }), 0, 'never a computer nation');
});

test('The Concert of Nations: every place for treaties, embassies, an alliance and a hundred days of peace', () => {
  const tys = Object.entries(TYPES).flatMap(([k, m]) => times(m, () => ({ k, at: NOW }))), full = { tys, ems: 3, al: 10, war: NOW - 100 * DAY };
  assert.equal(tys.length, 14); assert.equal(val('obs-concert', full), 1);
  for (const less of [{ tys: tys.slice(1) }, { tys: [...tys.slice(1), { k: 'research', at: NOW }] }, { ems: 2 }, { al: 9 }, { war: NOW - 99 * DAY }, { war: Infinity }]) assert.equal(val('obs-concert', { ...full, ...less }), 0, JSON.stringify(Object.keys(less)));
});

test('the currency: a full union, and the most trusted coin of the region with it', () => {
  const full = { alb: keys(100), top1: 1, trust: 4 };
  ctx.users = ['a', 'b', 'c']; assert.equal(val('cur-union4', {}), 3); assert.equal(val('obs-coin', full), 0);
  ctx.users = ['a', 'b', 'c', 'd']; assert.equal(val('cur-union4', {}), A['cur-union4'].g); assert.equal(val('obs-coin', full), 1);
  assert.equal(val('cur-union4', {}, { me: false }), 0, 'read from another nation’s record, which does not say');
  for (const less of [{ alb: keys(99) }, { top1: 0 }, { trust: 3 }]) assert.equal(val('obs-coin', { ...full, ...less }), 0);
  ctx.users = [];
});

test('The Book of Everywhere: a full passport, twenty regions, ten full endorsements', () => {
  const full = { stamps: 200, regs: 20, full: 10 };
  assert.equal(val('obs-pass', full), 1); for (const k of Object.keys(full)) assert.equal(val('obs-pass', { ...full, [k]: full[k] - 1 }), 0, k);
});

test('Septem Coronae: a place counts for the category that edition was entered in, each category once', () => {
  const C = ctx.CT_RULES.CATS, cte = C.map((c, i) => i + ':' + c), ctp = C.map((_, i) => i + '/' + (1 + i % 3));
  assert.equal(val('obs-cert', { cte, ctp }), 7); assert.equal(val('obs-cert', { cte, ctp: ctp.slice(1) }), 6);
  assert.equal(val('obs-cert', { cte: cte.map(k => k.replace(/:.*/, ':sedes')), ctp }), 1, 'seven places in one category are one crown');
  assert.equal(val('obs-cert', { ctp }), 0, 'a place with no entry on record');
});

test('money is written with words up to the goals here', () => {
  const achMoney = Function('fmt0', html.match(/function achMoney\(x\)\{.*\}/)[0] + ';return achMoney;')(String);
  assert.deepEqual([1e12, 9.9e14, 1e15, 1.13e15, 1e16].map(achMoney), ['1 trillion', '990 trillion', '1 quadrillion', '1.13 quadrillion', '10 quadrillion']);
});
