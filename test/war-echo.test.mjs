// The echo of war (7 Dec 2026; game/edictum.html, "the echo of war"): a war thins the births of its years, and a
// generation later the children of that thin year have fewer children of their own. Cohorts, the births ledger (n.bl),
// the peace boom, the hollow classes, the computer nations' old wars, the six edicts, the Demographer honours, the
// pyramid and births chart, the war report rows and the admin Births tab (functions/stats-births.js).
// Checked with the game's own code, cut from its source, over stubs for the rest. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rowBirths, birthsSummary, YEAR, SPAN } from '../functions/stats-births.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const H = 3600e3, DAY = 864e5, Y = 2 * DAY, NOW = Date.UTC(2026, 11, 7, 12);
const SECTION = cut('/* ───────── the echo of war (7 December 2026)', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.echo");
const J = o => JSON.parse(JSON.stringify(o));

function load(opts = {}) {
  const toasts = [], commits = [], clicks = [];
  const ctx = vm.createContext({
    DAY, YEAR_MS: Y, RATE_TOP: 0.29, NPC_EPOCH: Date.UTC(2026, 9, 25), OBS: null, console, Date: class extends Date { static now() { return ctx.NOW_; } },
    NOW_: NOW, NORM_HOOKS: [], COMMIT_HOOKS: [], ISSUES: [], ISSUE_BY_ID: {}, ACH: [], ST_TABS: [['overview', 'Overview'], ['research', 'Research'], ['regions', 'Regions'], ['ops', 'Operations']], ST_GLOSSARY: {},
    REG: { id: 'testreg' }, NPC_NATIONS: opts.npcs || [],
    window: opts.quiet ? { EDICTUM_NO_SNAIL: true } : {}, document: { addEventListener: (k, f) => clicks.push(f) },
    S: { nation: null, mode: 'world', isOwner: true }, ADMST: { reg: '', d: {} },
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), list: a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1),
    cap1: s => s ? s[0].toUpperCase() + s.slice(1) : s, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    fmtDate: t => new Date(t).toISOString().slice(0, 10), fmtPeople: m => (m * 1e3).toFixed(1) + ' thousand',
    hash: s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    nameOf: id => ({ 'p-cal': 'Calenland', 'p-bal': 'Balbosa' }[id] || 'a former nation'), myId: () => 'me',
    wrWarsOf: () => ctx.LIVE || [], pairWar: (a, b) => ({ war: true, since: (ctx.LIVE || []).find(w => w.id === b)?.since || 0 }),
    popNow: n => n.npc ? 40 : n.pop, growth: n => n.g ?? 0.05, rateOf: n => n.r ?? 0.1, npcPop: () => 40,
    popPyramid: () => '<svg class="pp-pyr"></svg>', pol: n => n.policies || {},
    clone: o => JSON.parse(JSON.stringify(o)), commit: n => { commits.push(n); ctx.S.nation = n; }, toast: m => toasts.push(m),
    achDef(c, id, t, n, d, g, f, o) { const a = Object.assign({ c, id, t, n, d, g, f }, o || {}); ctx.ACH.push(a); return a; },
    stSec: (t, h, b) => `<section><h2>${t}</h2>${b}</section>`, stCols: t => `<figure>${t}</figure>`, stN: v => String(v),
    wr3WarsSection: x => 'wars:' + ctx.wr3ReportHTML({ t0: NOW - 10 * DAY, t1: NOW - 8 * DAY }),
    wr3ReportHTML: r => `<li><dl><div><dt>People lost</dt><dd>x</dd></div></dl></li>`,
    wr3Close: (n, id, s, how, t1) => { const r = { id, nm: 'Calenland', t0: s.t, t1 }; n.wrp = (n.wrp || []).concat(r); return r; },
    growthSnap: n => { n.pr = 0.1; }, armyMult: n => (n.policies && n.policies.conscription) ? 1.15 : 1,
  });
  vm.runInContext([SECTION.replace(/^(const|let) /gm, 'var '), cut('for(const is of EC_ISSUES){', '\n')].join('\n'), ctx);
  return { ctx, K: k => vm.runInContext(k, ctx), toasts, commits, clicks };
}
const nation = (o = {}) => Object.assign({ name: 'Testland', pop: 100, g: 0.05, r: 0.1, pk: 400, founded: NOW - 120 * DAY, s: { health: 60 }, policies: {}, inbox: [], chain: [], hist: [] }, o);
/* a war report, as war, round three writes them */
const rep = (t0, t1, id = 'p-cal', nm = 'Calenland', p = 0) => ({ id, nm, t0, t1, p, how: 'peace', a: 3, w: 1, r: 0, tk: 0, ls: 0, m: {}, res: 'draw' });

test('a nation that never fought has an even history: every cohort 1, no notch, births as before', () => {
  const { K } = load(), x = { id: 'me', n: nation() };
  const v = K('ecCohorts')(x, NOW);
  assert.ok([...v.c].every(c => Math.abs(c - 1) < 1e-12));
  assert.equal(K('ecBirthFactor')(x, NOW), 1);
  assert.deepEqual(J(K('ecNotches')(x, NOW).list), []);
  const V = K('ecVital')(x, 100, 0.5, 0.05, NOW);
  assert.ok(Math.abs(V.births - V.deaths - 0.05) < 1e-12, 'the rows still add up');
  assert.ok(Math.abs(V.deaths - 0.5) < 1e-9, 'at peace the deaths are the usual deaths');
});

test('a war thins its years; a generation later the echo, and two generations later a fainter echo of the echo', () => {
  const { K } = load();
  /* a four-year war, 60 game years ago */
  const t0 = NOW - 60 * Y, n = nation({ founded: NOW - 200 * DAY, wrp: [rep(t0, t0 + 4 * Y)] }), x = { id: 'me', n };
  const v = K('ecCohorts')(x, NOW), C = s => K('ecC')(v, s), s0 = Math.floor(t0 / Y);
  assert.ok(C(s0 + 1) < 0.72 && C(s0 + 1) > 0.68, 'one war: 30% fewer births');
  let echo = 1, echo2 = 1;
  for (let s = s0 + 21; s <= s0 + 37; s++) echo = Math.min(echo, C(s));
  for (let s = s0 + 42; s <= s0 + 60; s++) echo2 = Math.min(echo2, C(s));
  assert.ok(echo < 0.95, `the echo dips (${echo})`);
  assert.ok(1 - echo < 0.3, 'the echo is smaller than the war');
  assert.ok(echo2 < 0.995 && 1 - echo2 < 1 - echo, `the echo of the echo is fainter still (${echo2})`);
  const N = K('ecNotches')(x, NOW), kinds = N.list.map(o => o.k);
  assert.ok(kinds.includes('war') && kinds.includes('echo'), kinds.join());
  const war = N.list.find(o => o.k === 'war');
  assert.equal(v.sN - war.hi, 57, 'the youngest of the war years is 57 now (the year it ended in was mostly peace)');
  assert.match(K('ecSay')(v, war), /Born during the war with Calenland, .*: 30% fewer than in peace\./);
});

test('the peace boom: more births after a war of 12 hours or more, and a faster growth rate under RATE_TOP', () => {
  const { K, ctx } = load();
  const n = nation({ wrp: [rep(NOW - 3 * DAY, NOW - 2 * H)] }), x = { id: 'me', n };
  assert.ok(K('ecBoomNow')(n, 'me', NOW) > 0.14, 'a boom just after peace');
  assert.ok(K('ecBirthFactor')(x, NOW) > 1.1);
  ctx.growthSnap(n); assert.ok(n.pr > 0.11 && n.pr < 0.12, `the rate rises with the boom (${n.pr})`);
  const fast = nation({ r: 0.28, wrp: n.wrp }); ctx.growthSnap(fast); assert.ok(fast.pr <= 0.29);
  const short = nation({ wrp: [rep(NOW - 8 * H, NOW - 2 * H)] });
  assert.equal(K('ecBoomNow')(short, 'me', NOW), 0, 'no boom after a skirmish of six hours');
  assert.equal(K('ecBoomNow')(n, 'me', NOW + 4 * DAY), 0, 'the boom is over after a game year and a half');
});

test('at war, fewer births and more deaths, and the rows add up', () => {
  const { K, ctx } = load();
  ctx.LIVE = [{ id: 'p-cal', since: NOW - 6 * H }];
  const x = { id: 'me', n: nation() };
  const V = K('ecVital')(x, 100, 0.5, 0.02, NOW);
  assert.ok(Math.abs(V.f - 0.7) < 1e-9, 'one war on: 30% fewer births now');
  assert.ok(Math.abs(V.births - V.deaths - 0.02) < 1e-12);
  ctx.LIVE = [];
});

test('the ledger: filled in from the war history, then counted; finished years keep their scar after the reports go', () => {
  const { K, ctx } = load();
  const t0 = NOW - 30 * DAY, n = nation({ founded: NOW - 50 * DAY, wrp: [rep(t0, t0 + 4 * DAY)], hist: [{ t: NOW - 10 * DAY, p: 80 }, { t: NOW - 2 * DAY, p: 95 }] });
  const L = K('ecRecord')(n, 'me', NOW);
  const sN = Math.floor(NOW / Y), s0 = Math.floor((NOW - 50 * DAY) / Y);
  assert.equal(L.s, s0); assert.equal(L.f.length, sN - s0 + 1); assert.equal(L.k, sN - s0, 'every year before this one filled in');
  assert.ok(L.b.every(b => b >= 0) && L.b.some(b => b > 0));
  const sw = Math.floor((t0 + DAY) / Y) - L.s;
  assert.ok(L.f[sw] < 800, `the war years are thin (${L.f[sw]})`);
  assert.deepEqual(J(L.w).map(w => [w.nm, w.id, w.b > 0]), [['Calenland', 'p-cal', true]]);
  /* three days on: two more years, counted; the births of the time between go in */
  ctx.NOW_ = NOW + 3 * DAY;
  const n2 = J(n); n2.bl = L;
  const L2 = K('ecRecord')(n2, 'me', NOW + 3 * DAY);
  assert.equal(L2.f.length, L.f.length + Math.floor((NOW + 3 * DAY) / Y) - sN); assert.equal(L2.k, L.k);
  assert.ok(L2.b[L.f.length - 1] > L.b[L.f.length - 1], 'the year that was under way got its births');
  /* the war reports are gone (WR3_KEEP), but the ledger remembers the war and its scar */
  const n3 = J(n2); n3.bl = L2; delete n3.wrp;
  const v = K('ecCohorts')({ id: 'me', n: n3 }, NOW + 3 * DAY);
  assert.ok(K('ecC')(v, L2.s + sw) < 0.8, 'the scar outlives the report');
  assert.equal(J(K('ecWarList')(n3, 'me', NOW + 3 * DAY)).length, 1, 'and so does the war');
  /* it never grows past EC_N years */
  ctx.NOW_ = NOW + 200 * DAY; const n4 = J(n3); n4.bl = L2;
  const L4 = K('ecRecord')(n4, 'me', NOW + 200 * DAY);
  assert.equal(L4.f.length, 80); assert.equal(L4.b.length, 80);
  ctx.NOW_ = NOW;
});

test('what a record may keep: the ledger, the honours and the edicts sent', () => {
  const { ctx } = load(), norm = d => { const n = {}; for (const h of ctx.NORM_HOOKS) h(n, d); return J(n); };
  const ok = { s: 100, f: [1000, 700], b: [1.5, 2], t: NOW, k: 1, w: [{ a: NOW - DAY, b: 0, nm: 'Calenland', id: 'p-cal' }] };
  assert.deepEqual(norm({ bl: ok }).bl, { s: 100, f: [1000, 700], b: [1.5, 2], t: NOW, k: 1, w: [{ a: NOW - DAY, b: 0, nm: 'Calenland', id: 'p-cal' }] });
  for (const bad of [{ ...ok, f: [1000] }, { ...ok, f: [1000, 3500] }, { ...ok, s: -1 }, { ...ok, b: [1, -2] }, { ...ok, f: Array(81).fill(1000), b: Array(81).fill(1) }, 'x'])
    assert.equal(norm({ bl: bad }).bl, undefined, JSON.stringify(bad).slice(0, 60));
  assert.deepEqual(norm({ dmg: { o: NOW, x: 'no', e: -1, z: 5 } }).dmg, { o: NOW });
  assert.deepEqual(norm({ ech: { k: ['ec-hollow:abc', 5], t: NOW } }).ech, { k: ['ec-hollow:abc'], t: NOW });
});

test('the computer nations remember two old wars: scars, an echo grown up, and an echo of the echo being born', () => {
  const npcs = [{ id: 'npc-a', name: 'Avel', npc: true }, { id: 'npc-b', name: 'Borr', npc: true }, { id: 'npc-c', name: 'Cind', npc: true }];
  const { K } = load({ npcs });
  const L = J(K('ecLore')());
  assert.equal(L.length, 2); assert.notEqual(L[0].nm, L[1].nm); assert.match(L[0].nm, /^the War of the /);
  for (const w of L) assert.ok(w.x !== w.y && w.b > w.a && w.b < Date.UTC(2026, 9, 25));
  const great = L[0], who = npcs.find(n => n.id === great.x), x = { id: who.id, n: who };
  const N = K('ecNotches')(x, NOW), k = N.list.map(o => o.k);
  assert.ok(k.includes('war') && k.includes('echo'), k.join());
  assert.ok(k.includes('echo2') || N.ahead.some(o => o.k === 'echo2'), 'the echo of the echo is in sight');
  assert.match(K('ecSay')(N.v, N.list.find(o => o.k === 'war')), /Born during the War of the .*, .* against .*: \d+% fewer/);
  assert.equal(K('ecArmy')(who), 1, 'computer armies are left alone');
});

test('the hollow classes: a small call-up generation weakens the army a little, more under conscription', () => {
  const { K, ctx } = load();
  const t0 = NOW - 20 * Y, war = [rep(t0, t0 + 2 * Y)];
  const con = nation({ wrp: war, policies: { conscription: true } }), pro = nation({ wrp: war });
  const a = K('ecArmy')(con), b = K('ecArmy')(pro);
  assert.ok(a < 1 && a >= 0.94, `conscription: ${a}`); assert.ok(b < 1 && b >= 0.97 && b > a, `a professional army: ${b}`);
  assert.equal(K('ecArmy')(nation()), 1, 'no war, no hollow class');
  assert.equal(K('ecArmy')(nation({ wrp: [rep(NOW - 5 * Y, NOW - 4 * Y)] })), 1, 'a war too recent to have grown up');
  assert.ok(Math.abs(ctx.armyMult(con) - 1.15 * a) < 1e-12, 'armyMult carries it');
  assert.ok(K('ecConscripts')(con) < 1);
});

test('the six edicts: written once each, set off by the ledger, a war at a time and twelve hours apart', () => {
  const { K, ctx } = load(), E = K('EC_ISSUES');
  assert.equal(E.length, 6);
  const KEYS = ['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird', 'b', 'p'];
  for (const is of E) {
    assert.equal(is.o.length, 3, is.id); assert.ok(is.fo && is.nr && ctx.ISSUE_BY_ID[is.id] === is, is.id);
    assert.match(is.q, /\{NB\}/, is.id + ' names the war');
    for (const o of is.o) { assert.ok(Object.keys(o.e).every(k => KEYS.includes(k)), is.id); assert.ok(o.fx.length > 20 && !/\.$/.test(o.fx)); }
  }
  /* a war of a day, over six hours ago: the boom babies */
  const n = nation({ wrp: [rep(NOW - 30 * H, NOW - 6 * H)] });
  assert.deepEqual(J(K('ecDue')(n, 'me', NOW)), { id: 'ec-boom-babies', key: Math.round((NOW - 30 * H) / 60000).toString(36), nb: 'p-cal', nbn: 'Calenland' });
  const out = ctx.COMMIT_HOOKS[0](n, null, NOW);
  assert.deepEqual(J(out), []);
  assert.deepEqual(J(n.chain).map(c => [c.id, c.nb, c.nbn]), [['ec-boom-babies', 'p-cal', 'Calenland']]);
  assert.equal(n.ech.k.length, 1); assert.ok(n.bl, 'the hook keeps the ledger too');
  assert.equal(K('ecDue')(n, 'me', NOW + H), null, 'twelve hours apart');
  n.chain = []; n.ech.t = NOW - 13 * H;
  assert.equal(K('ecDue')(n, 'me', NOW + H), null, 'and each once');
  /* a long war, the generation grown to school age, then to call-up age */
  const mid = t => t, t0 = NOW - 6.5 * Y - 1.5 * Y, long = nation({ wrp: [rep(t0, t0 + 3 * Y)] });
  assert.equal(K('ecDue')(long, 'me', NOW).id, 'ec-classrooms');
  const t1 = NOW - 18.5 * Y - 1.5 * Y, called = nation({ wrp: [rep(t1, t1 + 3 * Y)] });
  assert.equal(K('ecDue')(called, 'me', NOW).id, 'ec-hollow');
  const t2 = NOW - 16 * Y - 1.5 * Y, warned = nation({ wrp: [rep(t2, t2 + 3 * Y)] });
  assert.equal(K('ecDue')(warned, 'me', NOW).id, 'ec-warning');
  const t3 = NOW - 27 * Y, boomed = nation({ wrp: [rep(t3 - 2 * DAY, t3)] });
  assert.equal(K('ecDue')(boomed, 'me', NOW).id, 'ec-echo-boom');
  const big = nation({ pop: 100, wrp: [rep(NOW - 4 * DAY, NOW - 36 * H, 'p-cal', 'Calenland', 2)] });
  const sent = [];for (let i = 0; i < 3; i++) { const d = K('ecDue')(big, 'me', NOW); if (!d) break; sent.push(d.id); big.ech = { k: [...(big.ech?.k || []), d.id + ':' + d.key], t: 0 }; }
  assert.ok(sent.includes('ec-missing-men'), sent.join());
  const quiet = load({ quiet: true });
  assert.equal(quiet.K('ecDue')(nation({ wrp: n.wrp }), 'me', NOW), null, 'the browser suites keep them away');
});

test('the Demographer honours: spot an echo on your own pyramid, on another nation\'s, and an echo of an echo', () => {
  const { K, ctx, toasts, commits } = load();
  const A = ctx.ACH.filter(a => a.id.startsWith('soc-demog'));
  assert.deepEqual(A.map(a => [a.id, a.t, a.fm]), [['soc-demog', 'b', 'bool'], ['soc-demog-far', 's', 'bool'], ['soc-demog-two', 'g', 'bool']]);
  ctx.S.nation = nation();
  assert.equal(A[0].f({ n: ctx.S.nation }), 0);
  K('ecSpot')('me', 'echo');
  assert.equal(commits.length, 1); assert.ok(ctx.S.nation.dmg.o > 0); assert.equal(A[0].f({ n: ctx.S.nation }), 1);
  assert.match(toasts[0], /Honour earned: Demographer \(bronze\)/);
  K('ecSpot')('me', 'echo'); assert.equal(commits.length, 1, 'once');
  K('ecSpot')('npc-a', 'echo2');
  assert.ok(ctx.S.nation.dmg.x > 0 && ctx.S.nation.dmg.e > 0); assert.equal(A[2].f({ n: ctx.S.nation }), 1);
  assert.match(toasts[1], /Reading the Generations \(silver\)\. Honour earned: Grandchildren of the War \(gold\)/);
});

test('seen: the pyramid year by year with its numbered year groups, and births each year with the wars and the echo', () => {
  const { K } = load();
  const t0 = NOW - 60 * Y, n = nation({ founded: NOW - 200 * DAY, wrp: [rep(t0, t0 + 4 * Y), rep(NOW - 30 * DAY, NOW - 25 * DAY, 'p-bal', 'Balbosa')] }), x = { id: 'me', n };
  const html = K('ecPyramid')(x, { kids: 25, work: 60, old: 15 }, NOW);
  assert.match(html, /<svg class="ec-pyr"/); assert.match(html, /class="ec-base"/);
  const notes = [...html.matchAll(/<button type="button" class="ec-note k-(\w+)" data-ec-i="(\d+)"/g)];
  assert.ok(notes.length >= 3, notes.length); assert.deepEqual(notes.map(m => +m[2]), notes.map((m, i) => i));
  assert.equal([...html.matchAll(/class="ec-hit" data-ec-i=/g)].length, notes.length, 'every group can be tapped on the pyramid too');
  assert.match(html, /Coming: the echo of the war with Balbosa, from about /);
  const chart = K('ecBirthsChart')(x, NOW);
  assert.match(chart, /class="ec-war"/); assert.match(chart, /class="ec-echo"/); assert.match(chart, />echo</); assert.match(chart, /Births fell \d+% during the war with Balbosa\./);
  const plain = K('ecPyramid')({ id: 'me', n: nation() }, { kids: 25, work: 60, old: 15 }, NOW);
  assert.match(plain, /No war has marked this nation’s people yet\./);
});

test('the war report gives the births lost and the echo due, and keeps the births as the war closes', () => {
  const { K, ctx } = load();
  ctx.S.nation = nation();
  const html = ctx.wr3WarsSection({ id: 'me', n: nation() });
  assert.match(html, /<dt>Births lost<\/dt><dd>about [\d.]+ thousand<\/dd><\/div><div><dt>Echo<\/dt><dd>Due from about \d{4}-\d\d-\d\d, deepest about \d{4}-\d\d-\d\d<\/dd><\/div><\/dl><\/li>$/);
  const n = nation(), r = ctx.wr3Close(n, 'p-cal', { t: NOW - 3 * DAY }, 'peace', NOW);
  assert.ok(r.bl > 0 && n.wrp[0].bl === r.bl);
  const old = K('ecReportRows')({ t0: NOW - 50 * DAY, t1: NOW - 48 * DAY, bl: 1.5 }, null, NOW);
  assert.match(old, /about 1500\.0 thousand.*Under way, deepest about/);
});

test('the admin Births tab: every ledger added up, the nations at war, a table and a CSV', () => {
  const { K, ctx } = load();
  assert.deepEqual(J(ctx.ST_TABS).map(t => t[0]), ['overview', 'research', 'births', 'regions', 'ops']);
  assert.match(ctx.ST_GLOSSARY.births, /n\.bl/);
  const sN = Math.floor(NOW / YEAR);
  const a = rowBirths({ bl: { s: sN - 2, f: [1000, 700, 1000], b: [10, 7, 4], k: 1, w: [{ a: (sN - 1) * YEAR + 1, b: (sN - 1) * YEAR + DAY, nm: 'X' }] } });
  const b = rowBirths({ bl: { s: sN - 1, f: [1000, 1000], b: [5, 2], k: 0, w: [{ a: NOW - DAY, b: 0 }] } });
  assert.deepEqual(rowBirths({ bl: { s: 1, f: [1], b: [] } }), {}); assert.deepEqual(rowBirths({}), {});
  const S = birthsSummary([{ ...a }, { ...b }, {}], NOW);
  assert.equal(S.nations, 2); assert.equal(S.y, YEAR); assert.equal(S.s0, sN - SPAN + 1);
  const at = s => s - S.s0;
  assert.deepEqual([S.b[at(sN - 2)], S.b[at(sN - 1)], S.b[at(sN)]], [10, 12, 6]);
  assert.deepEqual([S.f[at(sN - 1)], S.n[at(sN - 1)], S.est[at(sN - 2)], S.est[at(sN - 1)]], [850, 2, 1, 0]);
  assert.deepEqual([S.war[at(sN - 2)], S.war[at(sN - 1)], S.war[at(sN)]], [0, 2, 1], 'a war still on counts up to now');
  const page = K('stBirths')({ bt: S });
  assert.match(page, /Births and the echo of war/); assert.match(page, /data-act="st-births-csv"/); assert.match(page, /<table class="tbl">/);
  assert.match(K('stBirths')({}), /Refresh to see the births/);
});

test('its edicts go after every other edict, and their text is cached with the rest', () => {
  const pushes = [...src.matchAll(/for\(const is of [A-Z_]+\)\{is\.fo=1;ISSUES\.push\(is\)/g)].map(m => m.index);
  assert.equal(pushes.at(-9), src.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)'), 'after every older edict');
  assert.equal(pushes.at(-8), src.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)'), 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes.at(-7), src.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)'), 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-6), src.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)'), 'then the colony union’s (colony-union.test.mjs)');
  assert.equal(pushes.at(-5), src.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)'), 'then the Christmas parcel (christmas-day.test.mjs)');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'EC_ISSUES'/);
  assert.match(readFileSync(new URL('../functions/stats.js', import.meta.url), 'utf8'), /bt: birthsSummary\(R, now\)/);
});
