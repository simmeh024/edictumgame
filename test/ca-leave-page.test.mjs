// The page of leave (#852; docs/ca-leave.md): game/parts/js/2027-01-11-ca-leave.js and its card game/lazy/caleave.js, on stand-ins and
// with the rules the server runs (game/lazy/caleavecore.js). These tests check:
//   - the card: what leave does, the days there are, when it begins; asked for, on, called off, ended, each after a question;
//   - what is sent, and that the saved record's holiday follows: asked for, called off, ended sooner, and healed by the army record;
//   - holiday mode where the part is off, and a holiday from before it until it ends;
//   - a word on the first page, the War Room, the Armed Forces page and the factbook; "Going away?" for a nation with divisions, put away
//     for a month;
//   - what the army costs: the reserve's share on leave, and a stock that grew across its beginning and its end.
// The server: test/ca-leave.test.mjs; in a browser: test/ca-leave-e2e.mjs.
//   node --test test/ca-leave-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const HELP = read('game/parts/js/0040-helpers.js'), h0 = HELP.indexOf('/* ───────── holiday mode ───────── */') >= 0 ? HELP.indexOf('/* ───────── holiday mode ───────── */') : HELP.indexOf('/* ───────── holiday mode ─────────');
const AWAY = HELP.slice(h0, HELP.indexOf('/* Pure: what the inbox holds at `now`.')), TRADE = /document\.addEventListener\('input',e=>\{const t=e\.target;if\(!t\|\|t\.id!=='tb-q'\)return;[\s\S]*?z\.hidden=!q\|\|any;\}\);\n/;
assert.ok(h0 > 0 && /function awayNotice/.test(AWAY));
const WH = read('game/parts/js/0540-stamps-that-mean-something-the-reach.js'), w0 = WH.indexOf('function whAccrue('), ACC = WH.slice(w0, WH.indexOf('\n}', w0) + 2), UP = read('game/parts/js/2027-01-07-ca-upkeep.js'), PART = read('game/parts/js/2027-01-11-ca-leave.js');
const HOUR = 36e5, DAY = 24 * HOUR, NOW = 1_800_000_000_000, LV = { 'leave.most': 14, 'leave.total': 21, 'leave.over': 60, 'leave.wait': 24 };
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();

function page({ army = { div: { D1: {} } }, on = true, nation = {}, view = 'nation', answer = () => ({ ok: true }), bill = { food: 10, oil: 4, iron: 1 }, rest = { food: 2, oil: 1, iron: 0.2 }, store = {}, sum = [] } = {}) {
  const W = { clock: NOW, sent: [], toasts: [], drawn: 0, commits: [], timers: [], L: {}, store }, S = { view, uid: 'u1', mode: 'world', ownIn: true, nation: { name: 'Ardent', seed: 5, issueClock: NOW - HOUR, stock: { food: 100, oil: 100, iron: 100 }, stockAt: NOW, ...nation } };
  const box = { S, DAY, RES: ['food', 'oil', 'iron'], num0: v => (Number.isFinite(v) ? v : 0), clamp: (v, a, b) => Math.min(b, Math.max(a, v)), esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), clone: J, regMs: x => x, caHere: () => on, caCfg: k => LV[k], OBS: null, PV: null, tabPassive: false, REG: { id: 'forbidden' }, regBlocked: () => false,
    CPW: { vs: new Map([['foe', {}]]) }, CDV: { army, head: { u: {} }, key: 'k', reads: 1 }, CAB: { mine: [], ver: 1, sum: new Map(sum) }, LZ_API: {}, VIEWS_EXT: { army: () => '<header><h1>Armed Forces</h1></header><main></main>' }, NORM_HOOKS: [], COMMIT_HOOKS: [], STOCK_ADDS: [], NOTIF_SOURCES: [], RL: {}, cabMine: () => [], fmtAmt: String, fmtDate: String, fmtTime: t => 'T+' + Math.round((t - NOW) / HOUR) + 'h', fmtWait: ms => Math.round(ms / HOUR) + ' hours', fmtDur: ms => ms + 'ms', freqLabel: () => 'Daily', pol: () => false, cellOf: () => 1,
    rbdParts: () => null, cabCardHTML: () => '', citiesView: () => '', warOfficeView: () => '<header><h1>War Room</h1></header>', factbook: () => '<dl><div class="cpw-fb" data-ca="ca1"><dt>Military power</dt><dd>Militia</dd></div></dl>', lzWait: (n, l) => `<p data-lz="${n}">Fetching ${l}</p>`, whEntries: () => [], whCapFrom: () => 1e6, syncInbox: n => n,
    shell: () => 'shell', render: () => { W.drawn++; }, toast: t => W.toasts.push(t), saveSoon: () => { W.saved = (W.saved || 0) + 1; }, localStorage: { getItem: k => W.store[k] ?? null, setItem: (k, v) => { W.store[k] = v; } },
    document: { addEventListener: (e, f) => (W.L[e] = W.L[e] || []).push(f), getElementById: id => (W.el || {})[id] || null }, setTimeout: (f, ms) => { W.timers.push({ f, ms }); return W.timers.length; }, clearTimeout: () => {}, console };
  box.window = { EDICTUM_PROBE: () => {}, claude: { use: async () => ({ request: async q => { W.sent.push(J(q)); return answer(q); } }) } };
  box.Date = class extends Date { constructor(...x) { super(...(x.length ? x : [W.clock])); } static now() { return W.clock; } };
  box.stockRates = n => { const o = { food: 20, oil: 20, iron: 20 }; for (const g of box.STOCK_ADDS) { const d = g(n); for (const r in d || {}) o[r] = Math.max(0, o[r] + d[r]); } return o; };
  const mods = { caupkeepcore: { cupOf: c => ({ food: c.food, oil: c.oil, iron: c.iron, q: Math.min(1, c.q) }) }, caupkeep: { ready: () => true, bill: all => (bill ? { ...(all ? rest : bill), units: 9 } : null), section: () => '', baseLine: () => '' } };
  box.lzMod = n => { if (mods[n]) return mods[n]; if (!['caleavecore', 'caleave'].includes(n) || W.noLazy) return null; vm.runInContext(read(`game/lazy/${n}.js`), box); return (mods[n] = box.window.EdictumLazy[n](box.LZ_API[n]())); };
  box.commit = n => { for (const f of box.COMMIT_HOOKS) f(n); S.nation = n; W.commits.push(J(n)); };
  vm.createContext(box); vm.runInContext(AWAY.replace(TRADE, '') + '\n' + ACC + '\n' + UP + '\n' + PART, box);
  const fire = (type, target) => { const e = { type, target, preventDefault() {}, stopPropagation() {} }; for (const f of W.L[type] || []) f(e); };
  return Object.assign(W, { S, box, run: c => vm.runInContext(c, box), card: () => vm.runInContext('awayBox(S.nation,Date.now())', box), first: () => vm.runInContext('awayNotice(S.nation,Date.now())', box),
    press: a => { const b = { dataset: { lve: a } }; b.closest = q => (q === '[data-lve]' ? b : null); fire('click', b); }, change: (id, value) => fire('change', { id, value, dataset: {}, closest: () => null }), settle: () => new Promise(r => setTimeout(r, 5)), norm: d => { const n = {}; for (const f of box.NORM_HOOKS) f(n, d); return J(n); } });
}
const A = NOW + DAY, B = NOW + 8 * DAY;

test('the card: what leave does, as many days as there are, and when it begins; one press asks for it', async () => {
  const W = page({ answer: q => ({ ok: true, lv: { q: NOW, a: A, b: NOW + DAY + q.n * DAY, due: 'd1' }, away: { a: A, b: NOW + DAY + q.n * DAY } }) }); let t = text(W.card());
  assert.match(t, /^Leave Going away\? Ask for leave, for 14 days at the most, and no more than 21 days in any 60\./); for (const s of [/Nobody can begin a war with you/, /divisions come home/, /costs what units in reserve cost/, /does not count towards Ardent going dormant/, /in 24 hours/]) assert.match(t, s);
  assert.equal((W.card().match(/<option/g) || []).length, 14); assert.match(W.card(), /value="7" selected/); W.change('lve-n', '3'); assert.match(W.card(), /value="3" selected/); assert.match(text(W.card()), /ends .*T\+96h/);
  W.press('ask'); assert.match(W.card(), /data-lve="ask" disabled[^>]*>One moment…/); W.press('ask'); await W.settle(); assert.deepEqual(W.sent, [{ op: 'caLeave', a: 'ask', n: 3 }], 'sent once');
  assert.deepEqual(J(W.S.nation.away), { a: A, b: NOW + 4 * DAY }); assert.equal(W.saved, 1); assert.match(W.toasts[0], /^Your leave begins /); t = text(W.card()); assert.match(t, /^Leave Your leave begins .*T\+24h, in 24 hours, and ends .*T\+96h\./); assert.match(t, /you can be attacked as ever/); assert.match(text(W.first()), /^Leave Your leave begins /);
  const few = page({ army: { lv: { l: [{ a: A - 20 * DAY, b: A - 10 * DAY }] } } }); assert.equal((few.card().match(/<option/g) || []).length, 11); assert.match(text(few.card()), /You have had leave lately, so 11 days are what is left now/); const none = page({ army: { lv: { l: [{ a: A - 30 * DAY, b: A - 16 * DAY }, { a: A - 10 * DAY, b: A - 3 * DAY }] } } }); assert.match(text(none.card()), /too much leave lately/); assert.doesNotMatch(none.card(), /data-lve="ask"/);
  const wait = page(); wait.noLazy = true; assert.match(wait.card(), /data-lz="caleavecore"/);
});
test('a refusal is said on the card, and nothing is changed', async () => {
  const W = page({ answer: () => { throw Object.assign(new Error('A nation at war cannot go on leave. End the war with Brask first.'), { code: 'ca_lv_war' }); } }); W.press('ask'); await W.settle(); assert.match(W.card(), /<p class="err" role="alert">A nation at war cannot go on leave\. End the war with Brask first\.<\/p>/); assert.equal(W.commits.length, 0); assert.doesNotMatch(W.card(), / disabled/);
});
test('called off before it begins, and ended while it is on, each after a question; the record follows', async () => {
  const W = page({ army: { lv: { q: 1, a: A, b: B, due: 'd' } }, nation: { away: { a: A, b: B } }, answer: () => ({ ok: true, lv: { no: { w: 'off', t: NOW } } }) }); assert.doesNotMatch(W.card(), /data-lve="end"/); W.press('sure'); assert.match(text(W.card()), /Call it off\?/); W.press('no'); assert.doesNotMatch(W.card(), /data-lve="end"/); W.press('sure'); W.press('end'); await W.settle();
  assert.deepEqual(W.sent, [{ op: 'caLeave', a: 'end' }]); assert.equal(W.S.nation.away, undefined); assert.deepEqual(W.toasts, ['Your leave is called off.']);
  /* the army's own word before the answer */
  const early = page({ army: { lv: { q: 1, a: A, b: B, due: 'd' } }, nation: { away: { a: A, b: B } }, answer: () => { early.box.CDV.army = { lv: { no: { w: 'off', t: NOW } } }; return { ok: true, lv: { no: { w: 'off', t: NOW } } }; } }); early.press('sure'); early.press('end'); await early.settle(); assert.equal(early.S.nation.away, undefined, 'the holiday goes with it');
  const on = page({ army: { lv: { q: 1, a: NOW - 2 * DAY, b: B, on: true, due: 'd' } }, nation: { away: { a: NOW - 2 * DAY, b: B } }, answer: () => ({ ok: true, lv: { l: [{ a: NOW - 2 * DAY, b: NOW }] }, away: { a: NOW - 2 * DAY, b: NOW } }) }); assert.match(text(on.card()), /^Leave On leave until .*for another 192 hours/); on.press('sure'); assert.match(text(on.card()), /You can be attacked again at once/); on.press('end'); await on.settle(); assert.deepEqual(J(on.S.nation.away), { a: NOW - 2 * DAY, b: NOW }); assert.match(on.toasts[0], /Welcome back/);
});
test('the saved record follows the army record, once, whatever page asked for it', () => {
  const heal = (lv, away) => { const W = page({ army: { lv }, nation: away ? { away } : {} }); W.run('shell();shell()'); const t = W.timers.filter(x => x.ms === 1200); for (const x of t) x.f(); W.run('shell()'); for (const x of W.timers.filter(x => x.ms === 1200).slice(t.length)) x.f(); return [W.commits.length, J(W.S.nation.away || null)]; }, w = { a: A, b: B };
  assert.deepEqual(heal({ a: A, b: B, due: 'd' }), [1, w]); assert.deepEqual(heal({ a: A, b: B, due: 'd' }, w), [0, w]); assert.deepEqual(heal({ l: [{ a: NOW - 3 * DAY, b: NOW - DAY }] }, { a: NOW - 3 * DAY, b: B }), [1, { a: NOW - 3 * DAY, b: NOW - DAY }], 'ended on another device');
  assert.deepEqual(heal({ no: { w: 'off', t: NOW } }, w), [1, null], 'called off on another device'); assert.deepEqual(heal({ no: { w: 'war', t: A } }, w), [0, w], 'one that did not begin still keeps edicts away'); assert.deepEqual(heal(undefined, w), [0, w], 'a holiday from before');
  const sleep = page({ on: false, army: { lv: { a: A, b: B } } }); sleep.run('shell()'); assert.equal(sleep.timers.length, 0);
});
test('holiday mode where the part is off, and one from before until it ends', () => {
  const off = page({ on: false }); assert.match(off.card(), /data-act="away-start"/); assert.equal(off.first(), ''); assert.equal(off.run('VIEWS_EXT.army()+warOfficeView()+factbook({},0,0,"x")').includes('lve'), false); off.press('ask'); assert.equal(off.sent.length, 0);
  const old = page({ nation: { away: { a: NOW - DAY, b: NOW + DAY } } }); assert.match(old.card(), /data-act="away-end"/); assert.match(text(old.first()), /^Holiday mode/); old.clock = NOW + DAY; assert.match(text(old.card()), /^Leave Going away/);
});
test('a word where it matters; a leave that did not begin; and the question before going away, put away for a month', () => {
  const W = page({ army: { div: { D1: {} }, lv: { a: NOW - DAY, b: B, on: true } }, nation: { away: { a: NOW - DAY, b: B } }, sum: [['x', { lv: B }], ['y', { lv: NOW }]] }); for (const h of [W.first(), W.run('VIEWS_EXT.army()'), W.run('warOfficeView()')]) assert.match(text(h), /On leave Nobody can begin a war with you until/); assert.match(W.run('VIEWS_EXT.army()'), /<\/header><button class="notice lve-n"/);
  assert.match(text(W.run('factbook({},0,0,"x")')), /Military power Militia On leave until/);
  /* what the server said about a war is asked again once the leave is over, and not before */
  W.run('shell();shell()'); assert.equal(W.box.CPW.vs.size, 1); W.box.CDV.army = { lv: { l: [{ a: NOW - DAY, b: NOW }] } }; W.run('shell()'); assert.equal(W.box.CPW.vs.size, 0); W.box.CDV.army = { div: { D1: {} }, lv: { a: NOW - DAY, b: B, on: true } }; assert.doesNotMatch(W.run('factbook({},0,0,"y")'), /On leave/);
  const no = page({ army: { div: { D1: {} }, lv: { no: { w: 'casus', t: NOW - HOUR } } }, nation: { away: { a: NOW - HOUR, b: B } } }); assert.match(text(no.first()), /^Leave Your leave did not begin: a casus belli was open\. You can be attacked\./); assert.match(text(no.card()), /did not begin.*because a casus belli was open.*I am here: let edicts come.*Going away\?/);
  const go = page(); assert.match(text(go.first()), /^Going away\? Ask for leave a day ahead\./); go.press('later'); assert.equal(go.first(), ''); assert.equal(page({ store: go.store }).first(), ''); go.clock = NOW + 31 * DAY; assert.match(go.first(), /lve-go/); assert.equal(page({ army: {} }).first(), '', 'not for a nation with no divisions'); assert.equal(page({ army: null }).first(), '');
});
test('the army costs the reserve’s share on leave, and a stock that grew across it is counted in its parts', () => {
  const cup = { food: 10, oil: 4, iron: 1, q: 1 }, lv = { a: NOW - 6 * DAY, b: NOW - 2 * DAY, food: 2, oil: 1, iron: 0.2 }, grow = (o, from, to) => { const W = page({ nation: { cup: { ...cup, lv } }, ...o }); return J(W.run(`whAccrue(S.nation,{food:0,oil:0,iron:0},${from},${to},stockRates(S.nation))`)); };
  const sum = (d, l) => ({ food: +(d * 10 + l * 18).toFixed(6), oil: +(d * 16 + l * 19).toFixed(6), iron: +(d * 19 + l * 19.8).toFixed(6) }), near = (x, y) => { for (const r of ['food', 'oil', 'iron']) assert.ok(Math.abs(x[r] - y[r]) < 1e-6, `${r}: ${x[r]} ${y[r]}`); };
  const l = [{ a: lv.a, b: lv.b }]; near(grow({ army: { lv: { l } } }, NOW - 10 * DAY, NOW), sum(6, 4)); near(grow({ army: null }, NOW - 10 * DAY, NOW), sum(6, 4)); near(grow({ army: { lv: { l } } }, NOW - 5 * DAY, NOW - 3 * DAY), sum(0, 2)); near(grow({ army: { lv: { l } } }, NOW - 3 * DAY, NOW), sum(2, 1));
  near(grow({ army: { lv: { no: { w: 'war', t: lv.a } } } }, NOW - 10 * DAY, NOW), sum(10, 0)); near(grow({ army: { lv: { l } }, on: false }, NOW - 10 * DAY, NOW), { food: 200, oil: 200, iron: 200 });
  const on = page({ army: { lv: { a: NOW - DAY, b: B, on: true } }, nation: { cup: { ...cup, lv: { ...lv, a: NOW - DAY, b: B } } } }); assert.deepEqual([on.run('stockRates(S.nation).food'), on.run('LZ_API.caupkeep().onLeave()')], [18, true]); on.clock = B; assert.deepEqual([on.run('stockRates(S.nation).food'), on.run('LZ_API.caupkeep().onLeave()')], [10, false]);
  /* what a save holds: both bills while one is asked for or on, and what a load lets through */
  const W = page({ army: { div: { D1: {} }, lv: { a: A, b: B } } }); W.run('commit(clone(S.nation))'); assert.deepEqual(J(W.S.nation.cup), { food: 10, oil: 4, iron: 1, q: 1, lv: { a: A, b: B, food: 2, oil: 1, iron: 0.2 } }); W.box.CDV.army = { div: { D1: {} } }; W.run('commit(clone(S.nation))'); assert.equal(W.S.nation.cup.lv, undefined);
  assert.deepEqual(W.norm({ cup: { ...cup, lv } }).cup.lv, lv); for (const x of [5, {}, { a: 5, b: 1 }, { a: 1, b: 90 * DAY }]) assert.equal(W.norm({ cup: { ...cup, lv: x } }).cup.lv, undefined); assert.equal(W.norm({ cup: { ...cup, lv: { ...lv, food: 99 } } }).cup.lv.food, 10, 'never more than the whole bill');
});
