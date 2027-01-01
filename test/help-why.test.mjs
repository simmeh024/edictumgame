// How to play answers "Why can't I …?" from the reader's own nation (game/parts/js/2027-01-09-help-why.js): the list is
// whole, every name its checks ask exists in the game, a helper that fails never breaks an answer, and with a small
// stand-in for the game the conditions come out met and unmet as they should.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { parse } from 'acorn';
import { gameSource, PARTS_DIR } from '../game/source.mjs';

const src = gameSource(), file = readFileSync(join(PARTS_DIR, 'js/2027-01-09-help-why.js'), 'utf8').replace(/\r\n/g, '\n');
const A = '/*@lazy help*/\n', Z = '/*@lazy-end*/', code = file.slice(file.indexOf(A) + A.length, file.indexOf(Z));
const rest = src.replace(/\r\n/g, '\n').replace(code, ''), ast = parse(code, { ecmaVersion: 'latest', sourceType: 'script' });

/* every node of the file, with its parent and the key it hangs from */
function walk(node, see, up = null, key = '') {
  if (!node || typeof node.type !== 'string') return;
  see(node, up, key);
  for (const k of Object.keys(node)) { const v = node[k]; if (Array.isArray(v)) v.forEach(x => walk(x, see, node, k)); else if (v && typeof v === 'object' && k !== 'loc') walk(v, see, node, k); }
}
/* the names the file takes from the game: what it uses and does not declare itself */
const own = new Set(), used = new Set(), calls = [];
const bind = p => { if (!p) return; if (p.type === 'Identifier') own.add(p.name); else if (p.type === 'AssignmentPattern') bind(p.left); else if (p.type === 'RestElement') bind(p.argument); else if (p.type === 'ArrayPattern') p.elements.forEach(bind); else if (p.type === 'ObjectPattern') p.properties.forEach(q => bind(q.value || q.argument)); };
walk(ast, (x, up, key) => {
  if (x.type === 'VariableDeclarator') bind(x.id);
  if (/Function/.test(x.type)) { if (x.id) own.add(x.id.name); x.params.forEach(bind); }
  if (x.type === 'CatchClause') bind(x.param);
  if (x.type === 'CallExpression') calls.push(x);
  if (x.type === 'Identifier' && !(up.type === 'MemberExpression' && key === 'property' && !up.computed) && !(up.type === 'Property' && key === 'key' && !up.computed)) used.add(x.name);
});
const JS = new Set(['Array', 'Date', 'Infinity', 'Math', 'Number', 'Object', 'Set', 'undefined']);
const names = [...used].filter(x => !own.has(x) && !JS.has(x)).sort();
/* every name the rest of the game declares or sets, a simple scan */
const there = new Set(); for (const m of rest.matchAll(/function ([\w$]+)\(|(?<![\w$.])([\w$]+) ?=(?![=>])/g)) there.add(m[1] || m[2]);

/* the file in a context of its own: ctx's names, and for every other name of the game one that fails whatever is asked of it */
const broken = name => new Proxy(function () {}, { get() { throw new Error(name); }, apply() { throw new Error(name); }, has() { throw new Error(name); } });
function kit(ctx = {}) {
  const box = {}; for (const x of names) box[x] = x in ctx ? ctx[x] : broken(x);
  return vm.runInNewContext(code + ';({HWY_LIST,HWY_MAX,hwyCheck})', box);
}
const LIST = kit().HWY_LIST, KEYS = [...LIST].map(x => x.k);

test('every question is whole: a key and words of its own, ways to ask it, a topic and a page', () => {
  assert.ok(LIST.length >= 16 && LIST.length <= 20, LIST.length + ' questions');
  assert.equal(new Set(KEYS).size, LIST.length); assert.equal(new Set([...LIST].map(x => x.t)).size, LIST.length);
  const known = new Set(); for (const m of rest.matchAll(/HELP_EXT\.push\(\{k:'([a-z0-9-]+)'|^H\('([a-z0-9-]+)'|^ {2}'?([a-z0-9-]+)'?:\{s:\[/gm)) known.add(m[1] || m[2] || m[3]);
  const i = rest.indexOf('const HELP_SECS=['); for (const m of rest.slice(i, rest.indexOf('\n', i)).matchAll(/\['([a-z0-9-]+)','/g)) known.add(m[1]);
  const topic = k => known.has(k);
  const page = v => new RegExp(`VIEWS_EXT\\.${v}=|data-act="go" data-v="${v}"|\\bgo\\('${v}'`).test(rest);
  const asked = new Map();
  for (const x of LIST) {
    assert.match(x.k, /^[a-z]+$/); assert.match(x.t, /^[a-z].*[^.?]$/, x.k); assert.equal(typeof x.f, 'function');
    assert.ok(x.q.length >= 3, x.k + ' has too few ways to ask it');
    for (const q of x.q) { assert.match(q, /^[a-z0-9 ]+$/, q); assert.ok(!asked.has(q), `${q}: ${x.k} and ${asked.get(q)}`); asked.set(q, x.k); }
    assert.ok(topic(x.to), `${x.k}: no topic ${x.to}`); assert.ok(page(x.v), `${x.k}: no page ${x.v}`); assert.match(x.b, /^Open /);
  }
  /* the topics the rows name */
  for (const c of calls) if (/^hwy(Yes|No|Tip)$/.test(c.callee.name || '') && c.arguments.length === 3) {
    const l = []; walk(c.arguments[2], y => { if (y.type === 'Literal') l.push(y.value); });
    assert.ok(l.length, code.slice(c.start, c.end)); for (const k of l) assert.ok(topic(k), 'no topic ' + k);
  }
});

test('every name the checks take from the game is there', () => {
  assert.ok(names.length > 120, names.length + ' names');
  assert.deepEqual(names.filter(x => !there.has(x)), []);
  const mine = ast.body.flatMap(s => s.declarations ? s.declarations.map(d => d.id.name) : s.id ? [s.id.name] : []);
  assert.ok(mine.includes('hwyCheck') && mine.includes('HWY_LIST'));
  for (const x of mine) { assert.match(x, /^(hwy|HWY_)/); assert.ok(!there.has(x), x + ' is another part’s name too'); }
});

test('the words: no long dashes, no exclamation marks, nothing for staff', () => {
  const said = []; walk(ast, x => { if (x.type === 'Literal' && typeof x.value === 'string') said.push(x.value); if (x.type === 'TemplateElement') said.push(x.value.cooked); });
  for (const s of said) { assert.doesNotMatch(s, /[—–!]|\.\.\.|…/, s); assert.doesNotMatch(s, /\b(admin|tester|moderator tool|Ares|division|casus|secret)/i, s); }
});

test('an answer stands whatever fails beneath it', () => {
  const n = { name: 'Testland', loc: 'x', policies: { carFree: 1 }, cities: [] }, W = kit();
  assert.equal(W.hwyCheck('nothing of the kind', n), null);
  for (const k of KEYS) {
    const r = W.hwyCheck(k, n); assert.equal(r.item.k, k); assert.equal(r.ok, null, k); assert.ok([...r.rows].every(x => x.ok === null), k + ' ticks nothing off when all fails');
    assert.deepEqual([...W.hwyCheck(k, null).rows], [], k + ' without a nation');
  }
  W.HWY_LIST[0].f = () => { throw new Error('whole'); };
  const r = W.hwyCheck(KEYS[0], n); assert.deepEqual([...r.rows], []); assert.equal(r.ok, null);
});

/* ── a small stand-in for the game: a settled nation for which every answer is yes ── */
const NOW = Date.UTC(2027, 0, 1, 12), H = 3600000, DAY = 24 * H, RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const full = v => Object.fromEntries(RES.map(r => [r, v]));
const list = a => { a = a.filter(Boolean); return a.length < 2 ? a[0] || '' : a.length === 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1]; };
function world(over = {}) {
  const n = { name: 'Testland', loc: 'here', founded: NOW - 90 * DAY, freq: 60, policies: { carFree: 1 }, claims: [], cities: [{ id: 'cap', c: 5, b: [] }], air: [], stock: full(200), people: 30, ws: { e: 60 },
    mc: { a: { nm: 'Testland Space Agency' } }, rs: { c: 7, st: 5, i: 1, k: 'x', q: [] }, rpl: [], ...over.n };
  const foe = { id: 'foe', n: { name: 'Foe <b>' }, war: 0 }, pal = { id: 'pal', n: { name: 'Pal' } }, hall = { id: 'hall', srv: 1, name: 'The <i>Hall', ty: 'trade', members: ['pal'], invited: [], pending: [], doc: { acc: 'open' } };
  const ct = { id: 'cap', c: 5, nm: 'Cap & Co', active: true, done: [], prog: [], rec: { b: [{ k: 'farm', d: 1, u: 2 }] } }, T = { byId: { me: 0 }, owner: [], list: [{ id: 'me', n }] };
  const lacking = (c, st) => RES.filter(r => c[r] && st[r] < c[r]).map(r => c[r] - st[r] + ' ' + r), G = {
    S: { mode: 'world', nation: n, banned: false }, REG: { id: 'mer' }, RES, DAY, GB: { MKT_DAY: 220, MKT_HI: 0.7, MKT_LO: 0.4 },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), helpTxt: s => String(s), list, lacking, cap1: s => s.charAt(0).toUpperCase() + s.slice(1), num0: v => Number.isFinite(v) ? v : 0,
    fmt0: v => Math.round(v).toLocaleString('en-US'), fmtAmt: String, fmtStock: v => String(Math.floor(v)), fmtPop: p => p + ' million', fmtPopShort: p => p + 'M', fmtDur: ms => Math.round(ms / 60000) + ' min', fmtWait: ms => Math.round(ms / DAY) + ' days', fmtDate: () => '5 January', fmtTime: () => '13:00',
    myId: () => 'me', cellOf: l => l === 'here' ? 5 : -1, territory: () => T, cityList: x => x.cities, popNow: x => x.people, stockNow: x => x.stock, stockCap: () => 400, costText: c => RES.filter(r => c[r]).map(r => c[r] + ' ' + r).join(', '), resName: r => r, pol: x => x.policies, allNations: () => [{ id: 'me', me: true, n }, foe, pal], regMs: x => x,
    accountInfo: () => ({ kind: 'registered', reason: '' }), civicRegistered: () => true, iAmHidden: () => false, HID_WAR: 'Hidden.', dmx: () => ({}), featureAt: () => 5, canFeature: x => !('people' in x) || x.people >= 5,
    landWaitWhy: () => '', landMsg: w => 'land ' + w, lcPaused: () => false, lcStored: () => 9, landCredits: () => 3, nextCreditAt: () => 31, claimLimit: () => ({ room: 10, held: 40 }), HEX_MAX: 7000, claimShortWhy: () => 'Full.', claimFrontier: () => new Set([1, 2]), mpHarbourReach: () => 16, cityReach: () => 15, CAP_REACH: 68,
    cityLimitProblem: () => '', maxCities: () => 4, siteSpots: () => [1, 2, 3], CITY_MIN_DIST: 4, CITY_COST: { food: 30, goods: 20 },
    myCityStates: () => ({ mine: [ct] }), blkProblem: () => null, slotsOf: () => 6, blkUsed: () => 2, BUILDINGS: { farm: { n: 'Farm Estates' }, ghost: { n: 'Ghost', hid: 1 }, airport: { n: 'Airport', needB: ['rail', 'highways'] }, rail: { n: 'Rail Hub' }, highways: { n: 'Highways' } }, buildProblem: (x, c, k) => k === 'farm' ? { k: 'have', t: 'Built.' } : null, bCost: () => ({ goods: 5 }), bqRoomWhy: () => '',
    cxUps: b => b.u, cxUpgradable: () => true, CX_UG_MAX: 5, cxUpProblem: () => null, bTierNext: () => 2, bTierFrom: () => 5, cxTier: () => ({ t: 1 }), cxUpBusy: () => null,
    sameAlliance: () => false, warWith: id => id === 'foe' && foe.war ? foe.war : { war: false }, tyWarBlock: () => '', enemies: () => foe.war ? [foe] : [], frontier: () => new Map([[9, {}]]), OUT_OF_REACH: 'Out of reach.', readiness: () => ({ r: 2, max: 3, next: 0 }), conqCap: () => '', gsDay: () => ({ k: 1, cap: 28, w: 21 * H }), wrTakenIn: () => 0, BORDER_CAP: 12, wrSafeUntil: () => 0, peaceWhen: () => '18:00',
    dealSlots: () => 1, maxDeals: () => 4, economy: () => ({}), spareOf: (E, id, r) => r === 'iron' ? 2 : 0, sxEmb: () => false, gbSold: () => 20, gbClosed: () => 'Closed.',
    alSeatsHeld: () => 0, alSeatsFor: () => 2, alSeatsMsg: () => 'No free alliance slot.', AL_TY_KEYS: ['def', 'trade'], AL_TY_UI: { def: { n: 'Defence pact' }, trade: { n: 'Trade bloc' } }, alMine: () => null, alFull: () => false, politics: () => ({ al: new Map([['hall', hall]]) }),
    discoveries: () => new Map([[0, { id: 'me' }]]), SITES: [{}, {}, {}], xpSeen: i => i < 2, expPlan: (x, i) => ({ d: 10 * i, cost: { food: 11, oil: 5 }, owner: null }), expRange: () => 30, expFree: () => 1, expBack: () => false,
    agents: () => ({ r: 1, max: 3, next: 0 }), CV_NEW: 3 * DAY, cvNextAt: () => 0, buGapWords: () => '8 hours', cvProtected: () => false, CV_KEYS: ['s'], cvOpCost: () => ({ goods: 16 }),
    rsOf: x => x.rs, mcEdicts: x => x.ws.e, RS_AT: 40, RS_AGAIN: 5, RS_ID: 'rs-discovery', rsDue: () => false, rsPlaced: x => x.rs.c >= 0, rsActive: x => !!x.rs && x.rs.st >= 5, rsIdleWhy: () => '', rsNow: () => NOW, rsBitsOf: () => new Set([0]), rsHas: (b, i) => b.has(i), rsBal: () => 50, rsRate: () => 20, rsPrice: (x, i) => 10 * i, rsWhy: (x, i) => i > 2 ? ['Needs more.'] : [], rsMat: () => ({ iron: 5 }), RS_N: 5, RS: [0, 1, 2, 3, 4].map(i => ({ n: 'Idea ' + i })),
    airPorts: () => ({ at: new Map([[5, { c: 5 }], [9, { c: 9 }]]), of: new Map([[0, [{ c: 5, gates: 1 }]]]) }), airReach: () => 40, hexDist: () => 20, airPrice: () => ({ goods: 40 }), AIR_RULES: { max: 224 }, nationHas: () => false, nationBuilt: (x, k) => k === 'rail', bldUnlocked: () => true, bldUnlockAt: () => 20,
    mcOf: x => x.mc, mcCr: () => 2, spOpen: () => true, spPreAt: () => 25, SPX_ID: 'mc-pre', MC_CHAIN: ['a', 'hab'], LUNAR_MS: 'hab', mcDone: () => true, mcNextStep: () => ({ t: 'Next: a rover.' }), mcLunarBld: () => null, SP_LANDC: { moon: { iron: 150 } },
    mdOk: () => true, mdNow: () => 8, mdFmt: String, mdCap: () => 10, mdCost: (x, k) => k === 'repeal' ? 3 : 4, mdShort: () => 'Not enough mandate.', govApproval: () => 61, POLICIES: { carFree: ['Car-free Cities'] }, gvRecent: () => [], MD_RESTORE_MS: 7 * DAY,
    RCTRL: { ready: true }, regBlocked: () => false, regionMessage: () => 'Closed.', moveWait: () => 0, MOVE_CD: 14 * DAY, REGIONS: [{ id: 'mer' }, { id: 'two' }], regDisabled: () => false, regFull: () => false, movePlan: () => ({ lose: 7, left: [1, 2] }),
    rgcWrite: () => null, rgcGuest: () => false, rgcGuestTimes: () => [], RGC_GUEST: 20, RGC_TEXT: 300, RGC: { gw: 0 },
    syncInbox: x => ({ inbox: x.inbox || [], issueClock: NOW }), deskN: l => l.length, edictCapAt: () => 5, awayOn: () => false, awayWhen: () => 'Monday', awayAdd: (v, t, d) => t + d, freqLabel: () => 'One an hour', ...over.g };
  if (over.war) foe.war = { war: true, direct: true, byMe: true, since: 1, g: 'b', ...over.war };
  return { n, G, W: kit(G) };
}
const ask = (k, over) => { const w = world(over), r = w.W.hwyCheck(k, w.n, NOW); return { ok: r.ok, rows: [...r.rows], no: [...r.rows].filter(x => x.ok === false) }; };

test('a nation with everything in order may do everything, and hears what it has', () => {
  for (const k of KEYS) {
    const r = ask(k, k === 'attack' ? { war: {} } : {}), all = r.rows.map(x => x.t).join('\n');
    assert.equal(r.ok, true, k + ': ' + JSON.stringify(r)); assert.ok(r.rows.length >= 2 && r.rows.length <= 7, k + ' has ' + r.rows.length + ' rows');
    for (const x of r.rows) { assert.match(x.t, /^(?:[A-Z0-9]|&).*\.$/s, x.t); assert.doesNotMatch(x.t + (x.d || ''), /undefined|NaN|\[object|\$\{/, x.t); }
    const at = r.rows.map(x => x.ok === false ? 0 : x.ok ? 1 : 2); assert.deepEqual(at, at.slice().sort(), k + ': met before notes');
    assert.doesNotMatch(all, /<[bi]>|Cap & Co/, k + ' shows what players typed as they typed it');
  }
  assert.match(ask('claim').rows[0].t, /^You have 3 land credits; each hex costs one\.$/);
  assert.match(ask('attack', { war: {} }).rows[0].t, /Foe &lt;b>/);
});

test('not settled yet, or offline: the answer says that first', () => {
  for (const k of KEYS) { const r = ask(k, { n: { loc: '', cities: [] } }); assert.ok(r.rows.length, k); }
  for (const k of ['claim', 'city', 'build', 'upgrade', 'war', 'attack', 'deal', 'market', 'exp', 'air']) { const r = ask(k, { n: { loc: '' } }); assert.equal(r.ok, false); assert.match(r.no[0].t, /not on the map yet/, k); }
  const local = { g: { S: { mode: 'local' } } };
  for (const k of ['join', 'found', 'chat']) { const r = ask(k, local); assert.equal(r.ok, false, k); assert.match(r.no[0].t, /not connected/, k); }
  for (const k of KEYS) ask(k, local);
});

/* [question, what is different, the unmet condition, what to do about it] */
const CASES = [
  ['claim', { g: { landCredits: () => 0 } }, /^You have 0 land credits/, /next comes at 31 million people/],
  ['claim', { g: { lcPaused: () => true } }, /paused, with 9 in store/, /Settings, under Land/],
  ['claim', { g: { claimFrontier: () => new Set() } }, /No free land within your reach/, /16 hexes across water/],
  ['city', { g: { cityLimitProblem: () => 'At its size, A<b can have 1 city.' } }, /A&lt;b can have 1 city/, /More people/],
  ['city', { n: { stock: full(25) } }, /A new city costs 30 food, 20 goods\. You need 5 food more\./, /stockpile/],
  ['build', { g: { blkProblem: () => ({ k: 'room' }) } }, /Every block in your city is in use/, /demolish/],
  ['build', { g: { buildProblem: () => ({ k: 'cost', t: 'You need 9 goods more.' }) } }, /stores are too low for anything Cap &amp; Co/, /You need 9 goods more/],
  ['upgrade', { g: { cxUpProblem: () => 'You need 4 iron more.' } }, /stores are too low for the upgrades/, /Farm Estates in Cap &amp; Co: you need 4 iron more/],
  ['upgrade', { g: { cxUpProblem: () => 'The builders are upgrading something.', cxUpBusy: () => ({}) } }, /builders are busy in every city/, /queue/],
  ['war', { n: { people: 3 } }, /You have 3 million people; declaring war opens at 5M/, /Your people grow/],
  ['war', { n: { policies: { pacifistConstitution: 1 } } }, /pacifist constitution forbids/, /decree/],
  ['war', { g: { civicRegistered: () => false, accountInfo: () => ({ kind: 'guest' }) } }, /You play as a guest/, /account menu/],
  ['attack', {}, /not at war with anyone/, /Declare war/],
  ['attack', { war: {}, g: { readiness: () => ({ r: 0, max: 3, next: 600000 }) } }, /none of its 3 readiness left/, /in 10 min/],
  ['attack', { war: { iOffered: true } }, /holds its fire against Foe &lt;b>/, /Withdraw the offer/],
  ['attack', { war: {}, g: { wrTakenIn: () => 12 } }, /limit of 12 hexes/, /Make peace/],
  ['deal', { g: { dealSlots: () => 4 } }, /already have 4 deals and offers/, /End one/],
  ['market', { g: { gbSold: () => 220 } }, /^Closed\.$/, null],
  ['join', { g: { alSeatsHeld: () => 2 } }, /No free alliance slot/, null],
  ['join', { g: { politics: () => ({ al: new Map() }) } }, /No alliance of a type you lack/, /found one/],
  ['found', { n: { people: 4 } }, /founding an alliance opens at 5M/, /Your people grow/],
  ['exp', { n: { exp: { t1: NOW + 30 * 60000 } }, g: { expFree: () => 0 } }, /Every team of yours is out/, /home in 30 min/],
  ['exp', { g: { expRange: () => 5 } }, /within the 5 hexes/, /navy/],
  ['spy', { g: { agents: () => ({ r: 0, max: 3, next: 120000 }) } }, /None of your agents is free/, /back in 2 min/],
  ['lab', { n: { rs: null, ws: { e: 12 } } }, /You have enacted 12 edicts; your scientists petition the government at 40/, /veto does not/],
  ['lab', { n: { rs: null, inbox: [{ id: 'rs-discovery' }] } }, /petition for a laboratory is on your Edicts desk/, /grant it/],
  ['tech', { g: { rsBal: () => 4 } }, /You have 4 research credits; the cheapest, Idea 1, costs 10/, /makes 20 a day/],
  ['tech', { g: { rsWhy: () => ['No.'] } }, /No technology is open/, /Finish the tier/],
  ['tech', { n: { rs: null, ws: { e: 1 } } }, /laboratory is not at work/, /petition/],
  ['air', { g: { airPorts: () => ({ at: new Map(), of: new Map() }) } }, /no finished Airport/, /Build tab/],
  ['air', { n: { air: [{ a: 5 }] } }, /The one gate of your Airport is taken/, /Close a route/],
  ['moon', { g: { spOpen: () => false, mcCr: () => 0, mcEdicts: () => 10 } }, /You have enacted 10 edicts; the Space page opens with an edict that comes at 25/, /desk/],
  ['moon', { g: { mcCr: () => 0, mcDone: (n, k) => k === 'a' } }, /flown 1 of its 2 missions/, /Next: a rover/],
  ['law', { g: { mdOk: () => false } }, /Not enough mandate/, /61%/],
  ['move', { g: { moveWait: () => 3 * DAY } }, /14 days must pass/, /possible in 3 days/],
  ['chat', { g: { rgcWrite: () => ({ why: 'Silenced. Reason: <b>.' }) } }, /Silenced\. Reason: &lt;b>/, null],
  ['chat', { g: { rgcGuest: () => true, rgcGuestTimes: () => Array(20).fill(NOW - 1000) } }, /sent the 20 lines/, /again at 13:00/],
  ['edict', { n: { inbox: [1, 2, 3, 4, 5].map(i => ({ id: 'e' + i })) } }, /desk is full: 5 of 5/, /Vote on or veto/],
  ['edict', { n: { away: { b: NOW + DAY } }, g: { awayOn: () => true } }, /Holiday mode is on until Monday/, /Settings/]
];
test('each condition that fails is said first, with what to do about it', () => {
  for (const [k, over, t, d] of CASES) {
    const r = ask(k, over), x = r.no.find(y => t.test(y.t));
    assert.equal(r.ok, false, k + ' ' + t); assert.ok(x, `${k}: ${t} in ${JSON.stringify(r.rows)}`); assert.equal(r.rows[0].ok, false);
    if (d) assert.match(x.d || '', d, k); else assert.equal(x.d, undefined, k);
  }
  assert.deepEqual(KEYS.filter(k => !CASES.some(c => c[0] === k)), [], 'every question has a case');
});

test('one failing helper costs its own row at most, and the answer no longer says yes to all', () => {
  const r = ask('claim', { g: { claimLimit: broken('claimLimit') } });
  assert.equal(r.ok, null); assert.ok(r.rows.some(x => /3 land credits/.test(x.t))); assert.ok(!r.rows.some(x => /may hold/.test(x.t)));
  for (const x of names) { const w = world({ war: {}, g: { [x]: broken(x) } }); for (const k of KEYS) { const q = w.W.hwyCheck(k, w.n, NOW); assert.ok(q.rows.length <= 7 && q.item.k === k); } }
});
