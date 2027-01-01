// Bartholomew the snail (6 Dec 2026; game/edictum.html): a story of three edicts for a new nation, the first once its
// first building is finished, each next one three hours after the last answer; each brings a small piece for the
// nation's looks (a flag emblem, a charge for the arms, an epithet) and 3 land credits, and the whole story a bronze
// achievement. Nations founded before the story began have all of it at once.
// Checked with the game's own code, cut from its source, over stubs for the rest. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const H = 3600e3, DAY = 864e5, FROM = Date.UTC(2026, 11, 6, 12), NOW = Date.UTC(2026, 11, 7, 9);
const HEAD = '/* ───────── Bartholomew the snail: a story in three edicts';
const SECTION = cut(HEAD, '/* ───────── The Bigger Hammer');
const TOAST = cut('/* Bartholomew the snail (his section is further down)', '/* the tick waits while the reader scrolls');
const J = o => JSON.parse(JSON.stringify(o));

function load() {
  const toasts = [], store = new Map(), clicks = [];
  const ctx = vm.createContext({
    DAY, OBS: null, console,
    BUILDINGS: { farm: { n: 'Farm Estates' }, sawmill: { n: 'Sawmill' }, market: { n: 'Market Hall' } },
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
    czSil: parts => parts.map(p => `<path d="${p[0]}"${p[1] ? ` stroke-width="${p[1]}"` : ''}/>`).join(''), czCirc: (x, y, r) => `M${x - r},${y}A${r},${r} 0 1 0 ${x + r},${y}A${r},${r} 0 1 0 ${x - r},${y}Z`,
    czCharge: () => '<other/>', CZ_CHB: {}, EMBLEMS: {}, CZ_EMBS: [], FG_EU: new Set(), czEmblemSVG: () => '<other/>',
    UNLOCKS: {}, UNLOCK_SOURCES: [], unlockHow: () => 'elsewhere', ACH: [], achDef(c, id, t, n, d, g, f, o) { const a = Object.assign({ c, id, t, n, d, g, f }, o || {}); ctx.ACH.push(a); return a; },
    tick: () => 'ticked', toast: m => toasts.push(m), setTimeout: f => f(),
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) },
    document: { addEventListener: (k, f) => clicks.push(f) }, window: {}, S: { nation: null, mode: 'world', result: null },
    unlockShow: () => true, fsOpen() {}, asOpen() {}, go() {},
    /* the plain desk view's count line, as issuesView writes it: every entry beyond the desk counted as a crisis */
    issuesView(v) { const dn = ctx.deskN(v.inbox), ex = v.inbox.length - dn; return `<div class="issue-meta"><span>${dn} of 5 on your desk${ex ? (ex === 1 ? ', and a crisis' : ', and ' + ex + ' crises') : ''}</span></div>`; },
  });
  vm.runInContext([
    cut('const clamp = ', '\n').replace(/^const /, 'var '),
    SECTION.replace(/^(const|let) /gm, 'var '),
    /* the arrival toast sits higher up, inside the scroll hold (scroll-speed.test.mjs) */
    TOAST.replace(/^(const|let) /gm, 'var '),
    cut('for(const is of SN_ISSUES){', '\n'),
  ].join('\n'), ctx);
  return { ctx, K: k => vm.runInContext(k, ctx), toasts, store, clicks };
}
const { ctx, K, toasts, store } = load();
const SN = K('SN_ISSUES');
/* a nation founded after the story began, with its first building (a Sawmill) finished an hour ago */
const city = (b = [{ k: 'sawmill', s: NOW - 2 * H, d: NOW - H }]) => [{ id: 'cap', c: 10, b }];
const nation = (more = {}) => Object.assign({ id: 'n1', name: 'Casavana', capital: 'Port Alder', seed: 's1', founded: FROM + H, inbox: [], answered: [], cities: city() }, more);
const answer = (n, k, o, t) => {
  const is = ctx.ISSUE_BY_ID['sn-snail-' + k];
  n.answered.push({ id: is.id, o, t, fx: o >= 0 ? is.o[o].fx : '' });
  n.inbox = n.inbox.filter(x => x.id !== is.id);
  return o >= 0 ? K('geoAfter')(n, is.o[o], { id: is.id }, t) : [];
};

test('three edicts, three answers each, written as every other edict is', () => {
  assert.equal(SN.length, 3);
  assert.deepEqual(J(SN.map(is => is.id)), ['sn-snail-1', 'sn-snail-2', 'sn-snail-3']);
  const PH = new Set(['N', 'D', 'CAP', 'L', 'Cs', 'INT', 'FIN', 'CUL', 'FOR', 'WRK', 'HEA', 'BLD']);
  for (const is of SN) {
    assert.ok(is.t && is.q && is.c, is.id);
    assert.equal(is.o.length, 3, is.id + ': three answers');
    assert.equal(is.fo, 1, is.id + ': never dealt at random');
    assert.equal(is.nr, true, is.id + ': not an NPC\'s');
    for (const o of is.o) {
      assert.match(o.t, /^“[^”]+,?” (says|asks|writes|sighs|replies)/u, is.id + ': a speech, quoted, then who says it');
      assert.ok(o.e && typeof o.e === 'object' && !o.e.ul, is.id + ': effects, and no pieces of its own (the story gives them)');
      assert.ok(!/^(The|A|An|It|This|They|He|She) /.test(o.fx), is.id + ': what happened reads on from “By decree of …,”: ' + o.fx);
      assert.ok(!/[.]$/.test(o.fx), is.id + ': and has no full stop of its own');
    }
    for (const s of [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])])
      for (const [, p] of s.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(PH.has(p), `${is.id}: {${p}} is a placeholder the game fills`);
    assert.ok(!/\ban? \{BLD\}/.test(is.q + is.o.map(o => o.t + o.fx).join('')), is.id + ': never “a {BLD}” (a Farm Estates)');
  }
  assert.ok(SN[0].q.includes('{BLD}') && SN[1].q.includes('{BLD}') && SN[2].q.includes('{BLD}'), 'every edict names the first building');
});

test('the people of the story are its own: no name is used anywhere else in the game', () => {
  const rest = src.replace(SECTION, '');
  const names = new Set();
  for (const is of SN) for (const s of [is.q, ...is.o.map(o => o.t + ' ' + o.fx)])
    for (const [m] of s.matchAll(/\b[A-Z][a-z]+-[A-Z][a-z]+\b/g)) names.add(m);
  assert.deepEqual([...names].sort(), ['Oakridge-Bellamy', 'Ormerod-Bayne', 'Pellingham-Vose', 'Thrimble-Coates']);
  for (const m of names) assert.ok(!rest.includes(m), m + ' is Bartholomew’s alone');
});

test('the story comes after every older edict, so no edict number moves', () => {
  const code = src.slice(src.indexOf('<script>'), src.lastIndexOf('</script>'));
  const pushes = [...code.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-22), code.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of ASJ_ISSUES){is.fo=1;'.length, 'after the Assembly’s summons');
  assert.equal(pushes.at(-21), code.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'then his');
  assert.equal(pushes.at(-20), code.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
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
  assert.ok(src.indexOf('/* ───────── The Assembly\'s summons') < src.indexOf(HEAD), 'after the Assembly’s section, whose tests end at this one');
  assert.deepEqual(J(SN.map(is => is.snl)), [1, 2, 3]);
  assert.deepEqual(J(SN.map(is => is.no)), [1, 2, 3], 'numbered in the order they are pushed');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'SN_ISSUES'/);
});

test('the first comes once the first building is finished, dated when it finished, and names it', () => {
  const due = K('snDue'), sync = K('syncInbox');
  assert.equal(due(nation({ cities: city([]) }), NOW), null, 'not before a building');
  assert.equal(due(nation({ cities: city([{ k: 'farm', s: NOW - 60e3, d: NOW + 60e3 }]) }), NOW), null, 'not while the first is still going up');
  assert.equal(due(nation({ cities: [{ id: 'cq1', c: 4, cq: 'Elsewhere', b: [{ k: 'market', s: 1, d: 2 }] }] }), NOW), null, 'a building in a city taken in a war is not the nation’s own first');
  assert.equal(due(nation({ npc: 1 }), NOW), null, 'never to an NPC');
  assert.equal(due(nation({ founded: FROM - 1 }), NOW), null, 'never to a nation from before the story');
  assert.equal(due(nation({ founded: undefined }), NOW), null, 'nor to one with no founding date');
  const two = nation({ cities: [{ id: 'cap', c: 10, b: [{ k: 'market', s: NOW - 9 * H, d: NOW - 3 * H }, { k: 'farm', s: NOW - 9 * H, d: NOW - 5 * H }] }] });
  assert.deepEqual(J(due(two, NOW)), { id: 'sn-snail-1', at: NOW - 5 * H }, 'the earliest finished');
  const n = nation();
  const v = sync(n, NOW);
  assert.deepEqual(J(v.inbox), [{ id: 'sn-snail-1', at: NOW - H }], 'straight onto the desk');
  assert.deepEqual(J(v.snl), { b: 'sawmill' }, 'and the story keeps the building it came from');
  assert.equal(n.inbox.length, 0, 'on a copy');
  assert.equal(K('fill')('the new {BLD} in {CAP}', v), 'the new Sawmill in Port Alder');
  assert.equal(K('fill')('the {BLD}', nation({ cities: city([]) })), 'the Farm Estates', 'a story with no building on record still reads');
  assert.equal(due(v, NOW), null, 'not twice');
  assert.equal(sync(nation({ awayNow: 1 }), NOW).inbox.length, 0, 'holiday mode holds it, as it holds every edict');
  const full = nation({ inbox: [1, 2, 3, 4, 5].map(i => ({ id: 'e' + i, at: NOW })) });
  const fv = sync(full, NOW);
  assert.equal(fv.inbox.length, 6, 'a full desk still gets it');
  assert.equal(K('deskN')(fv.inbox), 5, 'and it takes none of the desk’s room, as a crisis takes none');
  assert.equal(K('deskN')([{ id: 'sn-snail-2' }, { id: 'x', cr: 1 }, { id: 'y' }]), 1);
});

test('each next one three hours after the last answer; a veto puts it off three hours; three and done', () => {
  const due = K('snDue'), n = nation();
  n.inbox = [{ id: 'sn-snail-1', at: NOW - H }];
  answer(n, 1, 2, NOW);
  assert.equal(due(n, NOW + 3 * H - 1), null, 'not before three hours');
  const e2 = due(n, NOW + 3 * H);
  assert.equal(e2.id, 'sn-snail-2');
  assert.equal(e2.at, NOW + 3 * H);
  assert.equal(e2.ch, 1, 'a follow-up');
  assert.equal(e2.prior.id, 'sn-snail-1', 'that recalls the ruling before');
  answer(n, 2, -1, NOW + 4 * H);
  assert.equal(due(n, NOW + 7 * H - 1), null, 'a veto sends him off');
  assert.equal(due(n, NOW + 7 * H).id, 'sn-snail-2', 'and three hours on he is back with the same matter');
  assert.equal(K('cvDismissHint')('sn-snail-2'), 'A veto sends Bartholomew off for three hours. Then he is back, with the same matter.');
  assert.equal(K('cvDismissHint')('pp-queue'), 'the usual');
  answer(n, 2, 0, NOW + 8 * H);
  assert.equal(due(n, NOW + 11 * H).id, 'sn-snail-3');
  answer(n, 3, 1, NOW + 11 * H);
  assert.equal(due(n, NOW + 400 * DAY), null, 'and the story ends at three');
});

test('each answer moves the story on and says what came with it, whatever the answer', () => {
  const n = nation(), said = {};
  for (let k = 1; k <= 3; k++) said[k] = answer(n, k, (k * 2) % 3, NOW + k * 3 * H);
  assert.deepEqual(J(n.snl), { s: 3, t: NOW + 9 * H, o: '210', b: 'sawmill' });
  const titles = k => said[k].map(x => x[0]);
  assert.deepEqual(titles(1), ['Flag makers', 'Land office', 'To be continued']);
  assert.deepEqual(titles(2), ['College of Arms', 'Land office', 'To be continued']);
  assert.deepEqual(titles(3), ['Heralds', 'Land office', 'The end']);
  assert.match(said[1][0][1], /the Snail, an emblem\. Choose it in the Flag Studio/);
  assert.match(said[1][2][1], /about 3 hours/);
  assert.match(said[3][1][1], /^3 land credits .*9 from Bartholomew in all/);
  const before = J(n.snl);
  K('geoAfter')(n, SN[1].o[0], { id: 'sn-snail-2' }, NOW + 500 * DAY);
  assert.deepEqual(J(n.snl), before, 'an answer to an edict already past moves nothing');
});

test('gifts: a piece and 3 land credits an edict for a new nation; all of it for a nation from before', () => {
  const got = (snl, more = {}) => J(K('UNLOCK_SOURCES')[0].earned(nation(Object.assign({ snl }, more))));
  assert.deepEqual(got(undefined), []);
  assert.deepEqual(got({ s: 1, t: 1 }), ['e-snail']);
  assert.deepEqual(got({ s: 2, t: 1 }), ['e-snail', 'c-snail']);
  assert.deepEqual(got({ s: 3, t: 1 }), ['e-snail', 'c-snail', 't-steady']);
  assert.deepEqual(got(undefined, { founded: FROM - 1 }), ['e-snail', 'c-snail', 't-steady'], 'a nation from before has them all');
  assert.deepEqual(got(undefined, { npc: 1, founded: 1 }), [], 'an NPC has none');
  const land = (snl, more = {}) => K('snLand')(nation(Object.assign({ snl }, more)));
  assert.deepEqual([undefined, { s: 1 }, { s: 2 }, { s: 3 }].map(x => land(x)), [0, 3, 6, 9]);
  assert.equal(land(undefined, { founded: FROM - DAY }), 9);
  assert.equal(land(undefined, { founded: 0 }), 9, 'a record with no founding date counts as from before');
  assert.equal(K('landEarned')(nation({ snl: { s: 2 } })), 13, 'on top of the rest');
  assert.equal(K('earnedAt')(nation({ founded: 1 })), 16);
  const U = K('UNLOCKS');
  assert.deepEqual(J(['e-snail', 'c-snail', 't-steady'].map(id => [U[id].k, U[id].n, U[id].ed, U[id].snl])),
    [['emblem', 'Snail', 'sn-snail-1', 1], ['charge', 'Snail', 'sn-snail-2', 2], ['title', 'the Steady', 'sn-snail-3', 3]]);
  assert.ok(!U['c-snail'].tw, 'the charge has no twin: the emblem comes on its own, one edict earlier');
  assert.match(K('unlockHow')('c-snail'), /^Comes with “Bartholomew Takes a Lift”, edict 2 of 3 in the story of Bartholomew the snail, whatever you decide\./);
  assert.equal(K('unlockHow')('c-lion'), 'elsewhere');
  const [a] = ctx.ACH;
  assert.deepEqual(J([a.c, a.id, a.t, a.n, a.g, a.fm]), ['found', 'sn-steady', 'b', 'Slow and Steady', 1, 'bool'], 'a bronze achievement');
  assert.deepEqual([a.f({ n: nation({ snl: { s: 2 } }) }), a.f({ n: nation({ snl: { s: 3 } }) }), a.f({ n: nation({ founded: 5 }) }), a.f({})], [0, 1, 1, 0]);
});

test('the save keeps n.snl tidy, the answers on record carry it forward, and an older nation is told once', () => {
  const [norm] = ctx.NORM_HOOKS, [lift, told] = ctx.COMMIT_HOOKS;
  const n = {};
  norm(n, { snl: { s: 7, t: 'x', o: '21<b>', b: 'palace', g: 2, z: 1 } });
  assert.deepEqual(J(n.snl), { s: 3, t: 0 });
  norm(n, { snl: { s: 2, t: 5, o: '210', b: 'market', g: 1 } });
  assert.deepEqual(J(n.snl), { s: 2, t: 5, o: '21', b: 'market', g: 1 });
  norm(n, { snl: { b: 'farm' } });
  assert.deepEqual(J(n.snl), { b: 'farm' });
  norm(n, { snl: [] });
  assert.equal(n.snl, undefined);
  const m = nation({ answered: [{ id: 'sn-snail-1', o: 0, t: 10 }, { id: 'sn-snail-2', o: -1, t: 20 }] });
  assert.deepEqual(J(lift(m)), []);
  assert.deepEqual(J(m.snl), { s: 1, t: 10 }, 'a veto does not count');
  const old = nation({ founded: FROM - DAY });
  const msg = told(old);
  assert.equal(msg.length, 1);
  assert.match(msg[0].m, /^Bartholomew the snail has come through Casavana .* 9 land credits, the Snail for your flag and your coat of arms, the epithet “the Steady” and the achievement Slow and Steady\.$/);
  assert.deepEqual(J([msg[0].k, msg[0].go]), ['sn', { v: 'customise', l: 'Open Customise' }]);
  assert.deepEqual(J(old.snl), { g: 1 });
  assert.deepEqual(J(told(old)), [], 'once');
  assert.deepEqual(J(told(nation())), [], 'a new nation hears it from the story itself');
  assert.equal(nation().snl, undefined);
});

test('on the desk: the badge, and the gift shown before the answer', () => {
  assert.equal(K('edictTopicBadge')(SN[1]), '<b>topic</b><span class="edict-sn">Bartholomew · 2 of 3</span>');
  assert.equal(K('edictTopicBadge')({ id: 'x' }), '<b>topic</b>');
  const n = nation({ flag: { p: 'tri-v', e: 'e-star' } });
  const recap = (id, full = true) => K('edictRecap')(n, { id }, full);
  const r1 = recap('sn-snail-1');
  assert.match(r1, /<span class="sn-gift-k">A gift from Bartholomew<\/span>Whatever you decide, this edict brings the Snail for your flag, an emblem, and 3 land credits\. His next edict comes about 3 hours after you answer\./);
  assert.match(r1, /<svg class="flag" data-e="e-snail" data-p="tri-v"/, 'on the player’s own flag');
  assert.equal(n.flag.e, 'e-star', 'without touching it');
  assert.match(recap('sn-snail-2'), /class="sn-gift-pic is-ch"><svg viewBox="0 0 100 100" role="img" aria-label="The Snail, a charge for the arms">/);
  const r3 = recap('sn-snail-3');
  assert.match(r3, /<span class="cz-tt">Casavana <i>the Steady<\/i><\/span>/);
  assert.ok(!r3.includes('next edict'), 'the last says nothing of a next');
  assert.equal(recap('sn-snail-1', false), '<p>recap</p>', 'only on the edict itself, not in a list');
  assert.equal(recap('pp-queue'), '<p>recap</p>');
});

test('the browser suites switch him off: no edict, no gift, no toast (EDICTUM_NO_SNAIL, test/lib.mjs)', () => {
  const [, told] = ctx.COMMIT_HOOKS;
  ctx.window.EDICTUM_NO_SNAIL = true;
  try {
    assert.equal(K('syncInbox')(nation(), NOW).inbox.length, 0, 'no edict after the first building');
    const old = nation({ founded: FROM - DAY });
    assert.deepEqual(J(told(old)), [], 'no gift toast for an older nation');
    assert.equal(old.snl, undefined);
    assert.equal(K('snLand')(old), 0, 'and no land credits');
    assert.equal(K('snGot')(old), 0);
  } finally { delete ctx.window.EDICTUM_NO_SNAIL; }
  assert.equal(K('syncInbox')(nation(), NOW).inbox.length, 1, 'back on without it');
  assert.equal(K('snGot')(nation({ founded: FROM - DAY })), 3);
});

test('the desk count names Bartholomew, not a crisis', () => {
  const line = inbox => K('issuesView')({ inbox }).match(/<span>(.*?)<\/span>/)[1];
  assert.equal(line([{ id: 'a' }, { id: 'b' }, { id: 'sn-snail-1' }]), '2 of 5 on your desk, and Bartholomew the snail');
  assert.equal(line([{ id: 'a' }, { id: 'sn-snail-2' }, { id: 'c', cr: 1 }]), '1 of 5 on your desk, a crisis and Bartholomew the snail');
  assert.equal(line([{ id: 'sn-snail-3' }, { id: 'c', cr: 1 }, { id: 'd', cr: 1 }]), '0 of 5 on your desk, 2 crises and Bartholomew the snail');
  assert.equal(line([{ id: 'a' }, { id: 'c', cr: 1 }]), '1 of 5 on your desk, and a crisis', 'a real crisis alone is left as it was');
  assert.equal(line([{ id: 'a' }]), '1 of 5 on your desk');
});

test('the result page: the gift, where to see it, and when the story goes on', () => {
  ctx.S.nation = nation();
  ctx.S.result = { id: 'sn-snail-1', o: 1, t: NOW };
  const h = K('resultView')();
  assert.ok(h.indexOf('class="result-fx"') < h.indexOf('class="sn-gift sn-got"') && h.indexOf('sn-got') < h.indexOf('Census changes'), 'under what happened');
  assert.ok(h.includes(`A gift from Bartholomew, 1 of 3</span>The Snail for your flag, an emblem, and 3 land credits. His next edict reaches your desk at T${NOW + 3 * H}.`), 'three hours after the answer');
  assert.match(h, /data-sn="see" data-id="e-snail">See it in the Flag Studio<\/button>/);
  ctx.S.result = { id: 'sn-snail-3', o: 0, t: NOW };
  assert.match(K('resultView')(), /The last gift from Bartholomew<\/span>The epithet “the Steady”, and 3 land credits\. That was the last of his story, and the achievement Slow and Steady is yours\./);
  ctx.S.result = { id: 'sn-snail-2', o: -1, t: NOW };
  assert.ok(!K('resultView')().includes('sn-gift'), 'nothing after a veto');
  ctx.S.result = { id: 'x', o: 0, t: NOW };
  assert.ok(!K('resultView')().includes('sn-gift'));
  ctx.S.nation = null; ctx.S.result = null;
});

test('while the game is open, a toast as each edict lands, once a device', () => {
  const t0 = Date.now();
  ctx.S.nation = nation({ cities: city([{ k: 'sawmill', s: t0 - 2 * H, d: t0 - H }]) });
  toasts.length = 0;
  K('tick')();
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].m, 'A snail has walked in through the door of your new Sawmill. His story is on your desk.');
  assert.deepEqual(J(toasts[0].go), { v: 'issues', l: 'Open edicts' });
  K('tick')();
  assert.equal(toasts.length, 1, 'once');
  assert.deepEqual(JSON.parse(store.get('edictum.snt')), { s1: 1 });
  ctx.S.nation = nation({ founded: FROM - DAY });
  K('tick')();
  assert.equal(toasts.length, 1, 'not to a nation from before');
  ctx.S.nation = null;
});

test('the Snail is drawn as a charge and a flag emblem', () => {
  const ch = K('czCharge')('snail', '#123', '#000', 1);
  assert.equal((ch.match(/<path d="M/g) || []).length, 8, 'a body, a shell, two stalks and their eyes, then the spiral and the foot');
  assert.ok(!/NaN|undefined/.test(ch));
  assert.match(ch, /stroke="#000"/);
  assert.equal(K('czCharge')('lion', '#123', '#000', 1), '<other/>');
  assert.equal(K('CZ_CHB').snail, 'a snail');
  assert.equal(K('EMBLEMS')['e-snail'], 'Snail');
  assert.deepEqual(J(K('CZ_EMBS')), ['e-snail']);
  assert.ok(K('FG_EU').has('e-snail'), 'it flies only on the flags of nations that hold it');
  assert.match(K('czEmblemSVG')('e-snail', 150, 124, 40, '#fff'), /^<g transform="translate\(97\.00,74\.00\) scale\(1\.0000\)">/);
  assert.equal(K('czEmblemSVG')('e-star', 150, 124, 40, '#fff'), '<other/>');
  assert.match(src, /\.edict-sn\{[^}]*background:var\(--sn-moss\)/);
});
