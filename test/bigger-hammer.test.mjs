// The Bigger Hammer (6 Dec 2026; game/edictum.html): a story of five edicts, the first once a nation has decided 30
// edicts, each next one three hours after the last answer. A stone sits where a new road should go, and the foreman
// keeps getting a bigger hammer. Each edict brings a small piece for the nation's looks (a flag emblem, a charge for the
// arms, a stamp for edicts, an epithet, a marker beside the capital) and 3 land credits, and the whole story a bronze
// achievement. Checked with the game's own code, cut from its source, over stubs for the rest. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const H = 3600e3, DAY = 864e5, NOW = Date.UTC(2026, 11, 7, 9);
const HEAD = '/* ───────── The Bigger Hammer: a story in five edicts';
const SECTION = cut(HEAD, '/* ───────── The gold rush: one edict');
const TOAST = cut('/* the Bigger Hammer (its section is further down', '/* Bartholomew the snail (his section is further down)');
/* Bartholomew's own desk wrappers, which sit inside this story's: his entries take no room, and the count line names him */
const SNAIL_DESK = cut('/* like a crisis, a story edict takes none of the desk\'s room */', '/* {BLD}: the nation\'s first building, by name */');
const J = o => JSON.parse(JSON.stringify(o));

function load() {
  const toasts = [], store = new Map(), clicks = [];
  const ctx = vm.createContext({
    DAY, OBS: null, console,
    ISSUES: [], ISSUE_BY_ID: {}, NORM_HOOKS: [], COMMIT_HOOKS: [],
    clone: o => JSON.parse(JSON.stringify(o)), edictPriorNorm: p => p, awayOn: n => !!n.awayNow,
    fill: (t, n) => String(t).replace(/\{CAP\}/g, n.capital || 'the capital'),
    syncInbox: n => n, deskN: list => (list || []).filter(x => !(x && x.cr)).length,
    geoAfter: () => [], edictTopicBadge: () => '<b>topic</b>', edictRecap: () => '<p>recap</p>', cvDismissHint: () => 'the usual',
    resultView: () => '<article><p class="result-fx">By decree, it was done.</p><h2>Census changes</h2></article>',
    landEarned: () => 7, earnedAt: () => 7,
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    cap1: s => s ? s[0].toUpperCase() + s.slice(1) : s, fmtTime: t => 'T' + t, dayTail: () => '',
    flagSVG: (f, label) => `<svg class="flag" data-e="${f.e}" data-p="${f.p}" aria-label="${label}"></svg>`,
    czSil: parts => parts.map(p => `<path d="${p[0]}"${p[1] ? ` stroke-width="${p[1]}"` : ''}/>`).join(''),
    czCharge: () => '<other/>', CZ_CHB: {}, EMBLEMS: {}, CZ_EMBS: [], FG_EU: new Set(), czEmblemSVG: () => '<other/>',
    czStampArt: () => '<other/>', pnSVG: id => `<svg class="cz-pn" data-id="${id}"><circle/></svg>`,
    UNLOCKS: {}, UNLOCK_SOURCES: [], unlockHow: () => 'elsewhere', ACH: [], achDef(c, id, t, n, d, g, f, o) { const a = Object.assign({ c, id, t, n, d, g, f }, o || {}); ctx.ACH.push(a); return a; },
    MAP_LAYERS: [], redrawMaps() { ctx.redrawn = (ctx.redrawn || 0) + 1; }, cz: n => n.cz || {},
    Image: class { constructor() { ctx.img = this; } },
    tick: () => 'ticked', toast: m => toasts.push(m), setTimeout: f => f(),
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) },
    document: { addEventListener: (k, f) => clicks.push(f) }, window: {}, S: { nation: null, mode: 'world', result: null },
    unlockShow: () => true, fsOpen() {}, asOpen() {}, go() {},
    /* the plain desk view's count line, as issuesView writes it: every entry beyond the desk counted as a crisis */
    issuesView(v) { const dn = ctx.deskN(v.inbox), ex = v.inbox.length - dn; return `<div class="issue-meta"><span>${dn} of 5 on your desk${ex ? (ex === 1 ? ', and a crisis' : ', and ' + ex + ' crises') : ''}</span></div>`; },
  });
  vm.runInContext([
    cut('const clamp = ', '\n').replace(/^const /, 'var '),
    cut('function tallyOf(n,k){', '\n'), cut('function decisions(n){', '\n'),
    'var SN_N=3;', cut('const snStep=', '\n').replace(/^const /, 'var '), SNAIL_DESK,
    SECTION.replace(/^(const|let) /gm, 'var '),
    /* the arrival toast sits higher up, inside the scroll hold (scroll-speed.test.mjs) */
    TOAST.replace(/^(const|let) /gm, 'var '),
    cut('for(const is of BH_ISSUES){', '\n'),
  ].join('\n'), ctx);
  return { ctx, K: k => vm.runInContext(k, ctx), toasts, store, clicks };
}
const { ctx, K, toasts, store, clicks } = load();
const BH = K('BH_ISSUES');
/* thirty decisions on record, a day apart, the last a day ago; and a veto, which is not a decision */
const decided = (k = 30) => Array.from({ length: k }, (_, i) => ({ id: 'e' + i, o: i % 3, t: NOW - (k - i) * DAY })).concat([{ id: 'v', o: -1, t: NOW - 2 * H }]);
const nation = (more = {}) => Object.assign({ id: 'n1', name: 'Casavana', capital: 'Port Alder', seed: 's1', founded: 1, inbox: [], answered: decided() }, more);
const answer = (n, k, o, t) => {
  const is = ctx.ISSUE_BY_ID['bh-hammer-' + k];
  n.answered.push({ id: is.id, o, t, fx: o >= 0 ? is.o[o].fx : '' });
  n.inbox = n.inbox.filter(x => x.id !== is.id);
  return o >= 0 ? K('geoAfter')(n, is.o[o], { id: is.id }, t) : [];
};

test('five edicts, three answers each, written as every other edict is', () => {
  assert.equal(BH.length, 5);
  assert.deepEqual(J(BH.map(is => is.id)), ['bh-hammer-1', 'bh-hammer-2', 'bh-hammer-3', 'bh-hammer-4', 'bh-hammer-5']);
  assert.deepEqual(J(BH.map(is => is.t)), ['A Stone in the Road', 'A Bigger Hammer', 'An Even Bigger Hammer', 'The Biggest Hammer in the World', 'The Last Swing']);
  const PH = new Set(['N', 'D', 'CAP', 'L', 'Cs', 'INT', 'FIN', 'CUL', 'FOR', 'WRK', 'HEA', 'DEF']);
  const STATS = new Set(['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird']);
  for (const is of BH) {
    assert.ok(is.t && is.q && is.c, is.id);
    assert.ok(['econ', 'culture', 'world', 'nature', 'gov', 'society', 'weird', 'rights', 'tech', 'welfare'].includes(is.c), is.id + ': a topic the game has');
    assert.equal(is.o.length, 3, is.id + ': three answers');
    assert.equal(is.fo, 1, is.id + ': never dealt at random');
    assert.equal(is.nr, true, is.id + ': not an NPC\'s');
    assert.equal(is.nbx, false, is.id + ': needs no neighbour');
    for (const o of is.o) {
      assert.match(o.t, /^“[^”]+,?” (says|asks|writes|sighs|replies)/u, is.id + ': a speech, quoted, then who says it');
      assert.ok(o.e && typeof o.e === 'object' && !o.e.ul, is.id + ': effects, and no pieces of its own (the story gives them)');
      for (const k of Object.keys(o.e)) assert.ok(STATS.has(k), `${is.id}: ${k} is a stat`);
      assert.ok(!/^(The|A|An|It|This|They|He|She) /.test(o.fx), is.id + ': what happened reads on from “By decree of …,”: ' + o.fx);
      assert.ok(!/[.]$/.test(o.fx), is.id + ': and has no full stop of its own');
    }
    for (const s of [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])]) {
      for (const [, p] of s.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(PH.has(p), `${is.id}: {${p}} is a placeholder the game fills`);
      assert.ok(!s.includes("'"), is.id + ': typographic apostrophes only');
    }
  }
  assert.match(BH[0].q, /GET A BIGGER HAMMER/, 'the plan, from the start');
  assert.match(BH[2].q, /stamped AGAIN, HARDER/, 'the stamp the third edict gives');
  assert.match(BH[4].q, /split clean in two, like a walnut/, 'and at the end it breaks');
});

test('the people of the story are its own: no name is used anywhere else in the game', () => {
  const rest = src.replace(SECTION, '');
  const names = new Set();
  for (const is of BH) for (const s of [is.q, ...is.o.map(o => o.t + ' ' + o.fx)])
    for (const [m] of s.matchAll(/\b[A-Z][a-z]+-[A-Z][a-z]+\b/g)) names.add(m);
  assert.deepEqual([...names].sort(), ['Ashby-Fothergill', 'Partridge-Whelan', 'Quarrington-Hale', 'Thackeray-Plumb', 'Tregarthen-Moss']);
  for (const m of [...names, 'Old Stubborn']) assert.ok(!rest.replace(TOAST, '').includes(m), m + ' is the story’s alone');
});

test('the story comes after every older edict, so no edict number moves', () => {
  const code = src.slice(src.indexOf('<script>'), src.lastIndexOf('</script>'));
  const pushes = [...code.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-21), code.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'after Bartholomew the snail’s');
  assert.equal(pushes.at(-20), code.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then its own');
  assert.equal(pushes.at(-19), code.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CNL_ISSUES){is.fo=1;'.length, 'then the canal edict (canals.test.mjs)');
  assert.equal(pushes.at(-18), code.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes.at(-17), code.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes.at(-16), code.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-15), code.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes.at(-14), code.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes.at(-13), code.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes.at(-12), code.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes.at(-11), code.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes.at(-10), code.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes.at(-9), code.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes.at(-8), code.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes.at(-7), code.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes.at(-6), code.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), code.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), code.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), code.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), code.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), code.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
  assert.ok(src.indexOf(HEAD) < src.indexOf('/* ───────── the desk, caught up once'), 'the desk’s memo still wraps its syncInbox wrapper');
  assert.ok(src.indexOf('/* ───────── Bartholomew the snail') < src.indexOf(HEAD), 'after Bartholomew’s section, whose tests end at this one');
  assert.ok(src.indexOf('/* the Bigger Hammer (its section is further down') < src.indexOf('/* the tick waits while the reader scrolls'), 'the toast’s tick wrapper sits inside the scroll hold');
  assert.deepEqual(J(BH.map(is => is.bhk)), [1, 2, 3, 4, 5]);
  assert.deepEqual(J(BH.map(is => is.no)), [1, 2, 3, 4, 5], 'numbered in the order they are pushed');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'BH_ISSUES'/);
});

test('the first comes once 30 edicts are decided, a veto not counted, whenever the nation was founded', () => {
  const due = K('bhDue'), sync = K('syncInbox');
  assert.equal(due(nation({ answered: decided(29) }), NOW), null, 'not at 29 decisions and a veto');
  assert.deepEqual(J(due(nation(), NOW)), { id: 'bh-hammer-1', at: NOW }, 'at the thirtieth, straight away');
  assert.deepEqual(J(due(nation({ answered: [], dec: 30 }), NOW)), { id: 'bh-hammer-1', at: NOW }, 'the decisions counter, when the record kept fewer');
  assert.deepEqual(J(due(nation({ answered: [], tly: { iss: 31 } }), NOW)), { id: 'bh-hammer-1', at: NOW }, 'or the decisions tally');
  assert.equal(due(nation({ answered: [], tly: { dismiss: 40 } }), NOW), null, 'vetoes are not decisions');
  assert.equal(due(nation({ founded: Date.UTC(2026, 9, 1) }), NOW).id, 'bh-hammer-1', 'a nation from long before gets it too');
  assert.equal(due(nation({ founded: undefined }), NOW).id, 'bh-hammer-1', 'and one with no founding date');
  assert.equal(due(nation({ npc: 1 }), NOW), null, 'never to an NPC');
  assert.equal(due(nation({ name: '' }), NOW), null, 'nor to a nation not yet founded');
  const n = nation();
  const v = sync(n, NOW);
  assert.deepEqual(J(v.inbox), [{ id: 'bh-hammer-1', at: NOW }], 'straight onto the desk');
  assert.equal(n.inbox.length, 0, 'on a copy');
  assert.equal(due(v, NOW), null, 'not twice');
  assert.equal(sync(nation({ awayNow: 1 }), NOW).inbox.length, 0, 'holiday mode holds it, as it holds every edict');
  const full = nation({ inbox: [1, 2, 3, 4, 5].map(i => ({ id: 'e' + i, at: NOW })) });
  const fv = sync(full, NOW);
  assert.equal(fv.inbox.length, 6, 'a full desk still gets it');
  assert.equal(K('deskN')(fv.inbox), 5, 'and it takes none of the desk’s room, as a crisis takes none');
  assert.equal(K('deskN')([{ id: 'bh-hammer-2' }, { id: 'sn-snail-1' }, { id: 'x', cr: 1 }, { id: 'y' }]), 1, 'nor Bartholomew’s, beside it');
});

test('each next one three hours after the last answer; a veto puts it off three hours; five and done', () => {
  const due = K('bhDue'), n = nation();
  n.inbox = [{ id: 'bh-hammer-1', at: NOW }];
  answer(n, 1, -1, NOW + H);
  assert.equal(due(n, NOW + 4 * H - 1), null, 'a veto of the first sends the foreman away');
  assert.equal(due(n, NOW + 4 * H).id, 'bh-hammer-1', 'and three hours on he is back with the same stone');
  answer(n, 1, 2, NOW + 5 * H);
  assert.equal(due(n, NOW + 8 * H - 1), null, 'not before three hours');
  const e2 = due(n, NOW + 8 * H);
  assert.deepEqual([e2.id, e2.at, e2.ch, e2.prior.id], ['bh-hammer-2', NOW + 8 * H, 1, 'bh-hammer-1'], 'a follow-up that recalls the ruling before');
  assert.match(e2.prior.fx, /^a little fence stands round the stone/);
  answer(n, 2, -1, NOW + 9 * H);
  assert.equal(due(n, NOW + 12 * H - 1), null, 'a veto sends him off');
  assert.equal(due(n, NOW + 12 * H).id, 'bh-hammer-2');
  assert.equal(K('cvDismissHint')('bh-hammer-2'), 'A veto sends the foreman away for three hours. Then he is back, with the same stone.');
  assert.equal(K('cvDismissHint')('pp-queue'), 'the usual');
  answer(n, 2, 0, NOW + 12 * H);
  for (let k = 3; k <= 5; k++) { assert.equal(due(n, NOW + (3 * k + 6) * H).id, 'bh-hammer-' + k); answer(n, k, 1, NOW + (3 * k + 6) * H); }
  assert.equal(due(n, NOW + 400 * DAY), null, 'and the story ends at five');
});

test('each answer moves the story on and says what came with it, whatever the answer', () => {
  const n = nation(), said = {};
  for (let k = 1; k <= 5; k++) said[k] = answer(n, k, (k * 2) % 3, NOW + k * 3 * H);
  assert.deepEqual(J(n.bhr), { s: 5, t: NOW + 15 * H, o: '21021' });
  const titles = k => said[k].map(x => x[0]);
  assert.deepEqual([1, 2, 3, 4, 5].map(titles), [
    ['Flag makers', 'Land office', 'To be continued'], ['College of Arms', 'Land office', 'To be continued'],
    ['Stamp office', 'Land office', 'To be continued'], ['Heralds', 'Land office', 'To be continued'], ['Mapmakers', 'Land office', 'The end']]);
  assert.match(said[1][0][1], /Crossed Sledgehammers, an emblem\. Choose it in the Flag Studio/);
  assert.match(said[3][0][1], /the stamp “Again, Harder”/);
  assert.match(said[3][0][1], /Choose it in Customise, under Decrees\.$/);
  assert.match(said[5][0][1], /beside your capital\. Choose it in Customise, under Map\.$/);
  assert.match(said[1][2][1], /about 3 hours/);
  assert.match(said[5][1][1], /^3 land credits .*15 from the Bigger Hammer in all/);
  assert.match(said[5][2][1], /if it does not break the first time, get a bigger hammer\.$/);
  const before = J(n.bhr);
  K('geoAfter')(n, BH[1].o[0], { id: 'bh-hammer-2' }, NOW + 500 * DAY);
  assert.deepEqual(J(n.bhr), before, 'an answer to an edict already past moves nothing');
  const m = nation({ bhr: { s: 1, t: 5, o: '0' } });
  answer(m, 3, 2, NOW);
  assert.deepEqual(J(m.bhr), { s: 3, t: NOW, o: '0-2' }, 'an answer missing from the record is a dash');
});

test('gifts: a piece and 3 land credits an edict; nothing before the story', () => {
  const got = (bhr, more = {}) => J(K('UNLOCK_SOURCES')[0].earned(nation(Object.assign({ bhr }, more))));
  assert.deepEqual(got(undefined), []);
  assert.deepEqual(got({ s: 1, t: 1 }), ['e-sledge']);
  assert.deepEqual(got({ s: 3, t: 1 }), ['e-sledge', 'c-maul', 's-harder']);
  assert.deepEqual(got({ s: 5, t: 1 }), ['e-sledge', 'c-maul', 's-harder', 't-hammer', 'pn-maul']);
  assert.deepEqual(got({ s: 5 }, { npc: 1 }), [], 'an NPC has none');
  assert.deepEqual(got(undefined, { founded: 0, answered: decided(300) }), [], 'an older nation earns them like any other, from the story');
  const land = bhr => K('bhLand')(nation({ bhr }));
  assert.deepEqual([undefined, { s: 1 }, { s: 2 }, { s: 3 }, { s: 4 }, { s: 5 }].map(land), [0, 3, 6, 9, 12, 15]);
  assert.equal(K('landEarned')(nation({ bhr: { s: 2 } })), 13, 'on top of the rest');
  assert.equal(K('earnedAt')(nation({ bhr: { s: 5 } })), 22);
  const U = K('UNLOCKS');
  assert.deepEqual(J(['e-sledge', 'c-maul', 's-harder', 't-hammer', 'pn-maul'].map(id => [U[id].k, U[id].n, U[id].src, U[id].ed, U[id].bhk])),
    [['emblem', 'Crossed Sledgehammers', 'edict', 'bh-hammer-1', 1], ['charge', 'Great Hammer', 'edict', 'bh-hammer-2', 2], ['stamp', 'Again, Harder', 'edict', 'bh-hammer-3', 3],
      ['title', 'the Hammer', 'edict', 'bh-hammer-4', 4], ['pin', 'Biggest Hammer', 'edict', 'bh-hammer-5', 5]]);
  for (const id of ['e-sledge', 'c-maul', 's-harder', 't-hammer', 'pn-maul']) assert.ok(!new RegExp(`'${id}'\\s*:`).test(src.replace(SECTION, '')), id + ' is new');
  assert.match(K('unlockHow')('s-harder'), /^Comes with “An Even Bigger Hammer”, edict 3 of 5 in the story of the Bigger Hammer, whatever you decide\. The story begins once your nation has decided 30 edicts\.$/);
  assert.equal(K('unlockHow')('c-lion'), 'elsewhere');
  const [a] = ctx.ACH;
  assert.deepEqual(J([a.c, a.id, a.t, a.n, a.g, a.fm]), ['law', 'bh-bigger', 'b', 'A Bigger Hammer', 1, 'bool'], 'a bronze achievement');
  assert.deepEqual([a.f({ n: nation({ bhr: { s: 4 } }) }), a.f({ n: nation({ bhr: { s: 5 } }) }), a.f({})], [0, 1, 0]);
  assert.ok(!/'bh-bigger'/.test(src.replace(SECTION, '')), 'a new achievement id');
});

test('the save keeps n.bhr tidy, and the answers on record carry it forward', () => {
  const norm = ctx.NORM_HOOKS.at(-1), lift = ctx.COMMIT_HOOKS.at(-1);
  const n = {};
  norm(n, { bhr: { s: 9, t: 'x', o: '21<b>', g: 2 } });
  assert.deepEqual(J(n.bhr), { s: 5, t: 0 });
  norm(n, { bhr: { s: 2, t: 5, o: '210' } });
  assert.deepEqual(J(n.bhr), { s: 2, t: 5, o: '21' });
  norm(n, { bhr: { s: 0, o: '1' } });
  assert.equal(n.bhr, undefined, 'nothing kept for a story not begun');
  norm(n, { bhr: [] });
  assert.equal(n.bhr, undefined);
  const m = nation({ answered: [{ id: 'bh-hammer-1', o: 0, t: 10 }, { id: 'bh-hammer-2', o: -1, t: 20 }] });
  assert.deepEqual(J(lift(m)), []);
  assert.deepEqual(J(m.bhr), { s: 1, t: 10 }, 'a veto does not count');
  const p = nation({ bhr: { s: 2, t: 30, o: '01' }, answered: [{ id: 'bh-hammer-1', o: 0, t: 10 }] });
  lift(p);
  assert.deepEqual(J(p.bhr), { s: 2, t: 30, o: '01' }, 'and never moves the story back');
});

test('on the desk: the badge, and the gift shown before the answer', () => {
  assert.equal(K('edictTopicBadge')(BH[1]), '<b>topic</b><span class="edict-bh">Bigger Hammer · 2 of 5</span>');
  assert.equal(K('edictTopicBadge')({ id: 'x' }), '<b>topic</b>');
  const n = nation({ flag: { p: 'tri-v', e: 'e-star' } });
  const recap = (id, full = true) => K('edictRecap')(n, { id }, full);
  const r1 = recap('bh-hammer-1');
  assert.match(r1, /<span class="bh-gift-k">A gift from the foreman<\/span>Whatever you decide, this edict brings Crossed Sledgehammers for your flag, an emblem, and 3 land credits\. The foreman’s next edict comes about 3 hours after you answer\./);
  assert.match(r1, /<svg class="flag" data-e="e-sledge" data-p="tri-v"/, 'on the player’s own flag');
  assert.equal(n.flag.e, 'e-star', 'without touching it');
  assert.match(recap('bh-hammer-2'), /class="bh-gift-pic is-ch"><svg viewBox="0 0 100 100" role="img" aria-label="The Great Hammer, a charge for the arms">/);
  assert.match(recap('bh-hammer-3'), /class="bh-gift-pic is-st"><span class="cz-enx cz-enx-hrd">Again,<span>harder<\/span><\/span>/, 'the stamp itself');
  assert.match(recap('bh-hammer-4'), /class="bh-gift-pic is-tt"><span class="cz-tt">Casavana <i>the Hammer<\/i><\/span>/);
  const r5 = recap('bh-hammer-5');
  assert.match(r5, /class="bh-gift-pic is-pn"><svg class="cz-pn" data-id="pn-maul"><circle\/><path d="M47,46/, 'the marker, drawn beside a capital');
  assert.ok(!r5.includes('next edict'), 'the last says nothing of a next');
  assert.equal(recap('bh-hammer-1', false), '<p>recap</p>', 'only on the edict itself, not in a list');
  assert.equal(recap('pp-queue'), '<p>recap</p>');
});

test('the browser suites switch it off with Bartholomew: no edict, no toast (EDICTUM_NO_SNAIL, test/lib.mjs)', () => {
  ctx.window.EDICTUM_NO_SNAIL = true;
  try {
    assert.equal(K('syncInbox')(nation(), NOW).inbox.length, 0, 'no edict at the thirtieth decision');
    ctx.S.nation = nation({ answered: decided().map(a => Object.assign({}, a, { t: Date.now() - H })) });
    toasts.length = 0; K('tick')();
    assert.equal(toasts.length, 0, 'and no toast');
  } finally { delete ctx.window.EDICTUM_NO_SNAIL; ctx.S.nation = null; }
  assert.equal(K('syncInbox')(nation(), NOW).inbox.length, 1, 'back on without it');
  assert.match(readFileSync(new URL('./lib.mjs', import.meta.url), 'utf8'), /if \(!snail\) window\.EDICTUM_NO_SNAIL = true;/);
});

test('the desk count names the Bigger Hammer, not a crisis, beside Bartholomew', () => {
  const line = inbox => K('issuesView')({ inbox }).match(/<span>(.*?)<\/span>/)[1];
  assert.equal(line([{ id: 'a' }, { id: 'b' }, { id: 'bh-hammer-1' }]), '2 of 5 on your desk, and the Bigger Hammer');
  assert.equal(line([{ id: 'a' }, { id: 'bh-hammer-2' }, { id: 'c', cr: 1 }]), '1 of 5 on your desk, a crisis and the Bigger Hammer');
  assert.equal(line([{ id: 'bh-hammer-3' }, { id: 'c', cr: 1 }, { id: 'd', cr: 1 }]), '0 of 5 on your desk, 2 crises and the Bigger Hammer');
  assert.equal(line([{ id: 'a' }, { id: 'sn-snail-1' }, { id: 'bh-hammer-1' }]), '1 of 5 on your desk, Bartholomew the snail and the Bigger Hammer');
  assert.equal(line([{ id: 'sn-snail-2' }, { id: 'bh-hammer-4' }, { id: 'c', cr: 1 }]), '0 of 5 on your desk, a crisis, Bartholomew the snail and the Bigger Hammer');
  assert.equal(line([{ id: 'a' }, { id: 'sn-snail-1' }]), '1 of 5 on your desk, and Bartholomew the snail', 'Bartholomew alone is left to his own wrapper');
  assert.equal(line([{ id: 'a' }, { id: 'c', cr: 1 }]), '1 of 5 on your desk, and a crisis', 'a real crisis alone is left as it was');
  assert.equal(line([{ id: 'a' }]), '1 of 5 on your desk');
});

test('the result page: the gift, where to see it, and when the story goes on', () => {
  ctx.S.nation = nation();
  ctx.S.result = { id: 'bh-hammer-1', o: 1, t: NOW };
  const h = K('resultView')();
  assert.ok(h.indexOf('class="result-fx"') < h.indexOf('class="bh-gift bh-got"') && h.indexOf('bh-got') < h.indexOf('Census changes'), 'under what happened');
  assert.ok(h.includes(`A gift from the foreman, 1 of 5</span>Crossed Sledgehammers for your flag, an emblem, and 3 land credits. The foreman’s next edict reaches your desk at T${NOW + 3 * H}.`), 'three hours after the answer');
  assert.match(h, /data-bh="see" data-id="e-sledge">See it in the Flag Studio<\/button>/);
  ctx.S.result = { id: 'bh-hammer-3', o: 0, t: NOW };
  assert.match(K('resultView')(), /data-bh="see" data-id="s-harder">See it in Customise<\/button>/);
  ctx.S.result = { id: 'bh-hammer-5', o: 0, t: NOW };
  assert.match(K('resultView')(), /The last gift from the foreman<\/span>The Biggest Hammer beside your capital on the map, and 3 land credits\. That was the last of the story, and the achievement A Bigger Hammer is yours\./);
  ctx.S.result = { id: 'bh-hammer-2', o: -1, t: NOW };
  assert.ok(!K('resultView')().includes('bh-gift'), 'nothing after a veto');
  ctx.S.result = { id: 'x', o: 0, t: NOW };
  assert.ok(!K('resultView')().includes('bh-gift'));
  ctx.S.nation = null; ctx.S.result = null;
  /* the button opens where the piece is chosen */
  const shown = []; ctx.unlockShow = id => (shown.push(id), true); ctx.S.nation = nation();
  const btn = { dataset: { id: 'pn-maul' } }, ev = { target: { closest: q => q === '[data-bh="see"]' ? btn : null }, preventDefault() { ev.stopped = 1; } };
  for (const f of clicks) f(ev);
  assert.deepEqual([shown, ev.stopped], [['pn-maul'], 1]);
  ctx.S.nation = null;
});

test('while the game is open, a toast as each edict lands, once a device', () => {
  const t0 = Date.now();
  ctx.S.nation = nation({ answered: decided(29).map(a => Object.assign({}, a, { t: t0 - H })) });
  toasts.length = 0;
  K('tick')();
  assert.equal(toasts.length, 0, 'nothing before the thirtieth decision');
  ctx.S.nation = nation({ answered: decided(30).map(a => Object.assign({}, a, { t: t0 - H })) });
  K('tick')();
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].m, 'A road foreman has written to the government about a stone in the road. His postcard is on your desk.');
  assert.deepEqual(J([toasts[0].k, toasts[0].go]), ['bh', { v: 'issues', l: 'Open edicts' }]);
  K('tick')();
  assert.equal(toasts.length, 1, 'once');
  assert.deepEqual(JSON.parse(store.get('edictum.bht')), { s1: 1 });
  ctx.S.nation.answered.push({ id: 'bh-hammer-1', o: 0, t: t0 - 4 * H });
  K('tick')();
  assert.equal(toasts[1].m, 'Foreman Thackeray-Plumb is back on your desk with a bigger hammer: edict 2 of 5.');
  ctx.S.nation = null;
});

test('the Great Hammer, the crossed sledgehammers, the stamp and the marker are drawn', () => {
  const ch = K('czCharge')('maul', '#123', '#000', 1);
  assert.match(ch, /^<g transform="rotate\(32 50 52\)">/);
  assert.equal((ch.match(/<path d="M/g) || []).length, 5, 'a head, a handle and a collar, then the bands and the grip');
  assert.ok(!/NaN|undefined/.test(ch));
  assert.equal(K('czCharge')('hammer', '#123', '#000', 1), '<other/>', 'the small Hammer of the arms is left as it was');
  assert.equal(K('CZ_CHB').maul, 'a great hammer');
  assert.equal(K('EMBLEMS')['e-sledge'], 'Crossed Sledgehammers');
  assert.deepEqual(J(K('CZ_EMBS')), ['e-sledge']);
  assert.ok(K('FG_EU').has('e-sledge'), 'it flies only on the flags of nations that hold it');
  const em = K('czEmblemSVG')('e-sledge', 150, 124, 40, '#fff');
  assert.match(em, /^<g transform="translate\(100\.00,77\.00\) scale\(1\.0000\)"><g transform="rotate\(-38 50 58\)">/);
  assert.match(em, /<g transform="rotate\(38 50 58\)">/, 'two of them, crossed where the handles meet');
  assert.equal((em.match(/<path d="M33,14L36,11H64/g) || []).length, 2, 'slimmer than the Great Hammer of the arms');
  assert.ok(!em.includes('rotate(32 50 52)') && !/NaN|undefined/.test(em));
  assert.equal(K('czEmblemSVG')('e-star', 150, 124, 40, '#fff'), '<other/>');
  assert.equal(K('czStampArt')('s-harder'), '<span class="cz-enx cz-enx-hrd">Again,<span>harder</span></span>');
  assert.equal(K('czStampArt')('s-gold'), '<other/>');
  assert.match(K('pnSVG')('pn-maul'), /<circle\/><path d="M47,46[^]*<\/svg>$/);
  assert.equal(K('pnSVG')('pn-lamp'), '<svg class="cz-pn" data-id="pn-lamp"><circle/></svg>');
  assert.match(src, /\.edict-bh\{[^}]*background:var\(--bh-iron\)/);
  assert.match(src, /\.cz-enx\.cz-enx-hrd\{[^}]*border:3px solid #b3261e/);
});

test('on the map: the marker beside the capital, once its picture has loaded', () => {
  const [layer] = ctx.MAP_LAYERS;
  assert.deepEqual(J([layer.stage, layer.kinds]), ['top', ['main', 'visit']]);
  const drawn = [], g = { drawImage: (...a) => drawn.push(a) };
  const M = { g, s: 1, boxes: [], T: { list: [{ n: { cz: { pn: 'pn-maul' } }, cap: 7 }, { n: { cz: { pn: 'pn-lamp' } }, cap: 8 }, { npc: 1, n: { cz: { pn: 'pn-maul' } }, cap: 9 }], count: [1, 1, 1] },
    scr: c => [c * 10, c * 10], off: () => false };
  layer.draw(M);
  assert.equal(drawn.length, 0, 'not before the picture is ready');
  assert.match(decodeURIComponent(ctx.img.src), /^data:image\/svg\+xml;charset=utf-8,<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="44 4 38 44"/);
  ctx.img.onload();
  assert.equal(ctx.redrawn, 1, 'the map is drawn again once it is');
  layer.draw(M);
  assert.equal(drawn.length, 1, 'one marker: not for a nation with another, nor for an NPC');
  const [img, x, y, w, h] = drawn[0], u = 0.95, k = 0.56 * u;
  assert.equal(img, ctx.img);
  assert.deepEqual([x, y, w, h].map(v => +v.toFixed(3)), [70 + 12 * u - 4 * k, 70 + 9 * u - 42 * k, 38 * k, 44 * k].map(v => +v.toFixed(3)), 'lower right of the capital');
});
