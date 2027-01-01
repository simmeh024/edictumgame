// Gerald, the cloud (5 Dec 2026; game/edictum.html): a story of ten edicts, twelve hours apart, that every nation gets
// once after its twelfth decision; what each answer keeps, the gifts with the third, sixth, ninth and tenth (the cloudlet
// in the office, flag and arms pieces, a passport stamp, a title) and the land with the fifth and the tenth.
// Checked with the game's own code, cut from its source, over stubs for the rest. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const DAY = 864e5, H = 3600e3, NOW = Date.UTC(2026, 11, 5, 12);
const SECTION = cut('/* ───────── Gerald, the cloud: a story in ten edicts', '/* ───────── the Anthem Studio: Hymnus Nationalis');
const J = o => JSON.parse(JSON.stringify(o));

/* the section over stubs: every wrapper it puts round the game's own functions wraps one that answers plainly */
function load() {
  const ctx = vm.createContext({
    DAY, OBS: null, EDICT_KEEP: 5, console,
    ISSUES: [], ISSUE_BY_ID: { 'odd-personal-raincloud': { id: 'odd-personal-raincloud', t: 'Under Its Own Cloud', o: [] } },
    NORM_HOOKS: [], COMMIT_HOOKS: [],
    clone: o => JSON.parse(JSON.stringify(o)), fill: s => s, edictPriorNorm: p => p,
    pickNb: n => n.nbFor || null, awayOn: () => false,
    syncInbox: n => n, geoAfter: () => [], edictTopicBadge: () => '<b>topic</b>', edictRecap: () => '<p>recap</p>',
    cvDismissHint: () => 'the usual', landEarned: () => 7, earnedAt: () => 7,
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    OFC_ROOMS: { oval: ['Oval Office'] }, ofcGo: r => r === 'oval' ? 'Oval Office' : r,
    UNLOCKS: {}, UNLOCK_SOURCES: [], unlockHow: () => 'elsewhere', UL_NOTE: {},
    FG_EU: new Set(), czCharge: () => '<other/>', czSil: parts => parts.map(p => `<path d="${p[0]}"/>`).join(''), CZ_CHB: {}, EMBLEMS: {}, CZ_EMBS: [], czEmblemSVG: () => '<other/>',
    FG_PAT: {}, PATTERNS: {}, FG_PU: {}, FG_PFB: {}, FG_UNDER: {},
    ppObsSVG: () => '<svg viewBox="0 0 300 420"><rect/></svg>', ppStampBody: s => `<g class="stamp" data-sh="${s.sh}" data-t1="${s.t1}" data-t2="${s.t2}"/>`, ppSeq: 0,
    OFC_DEC: { j: null }, ofcDecOf: () => null, ofcView: () => null, ofcLeadAt: () => -1, ofcPd: () => null,
    OFC_ART: { oval: { l: [640, 150] } }, OFC: { on: false }, OFE: { on: false }, ofcNat: () => null, ofcPaint: () => {},
    ofcPic: () => '<span class="ofc-pic"><img class="ofc-base"><img class="ofc-fx ofc-scr"></span>',
    document: { addEventListener() {}, querySelector() { return null; } }, window: {}, S: { nation: null }, commit() {}, render() {},
  });
  vm.runInContext([
    cut('const clamp = ', '\n').replace(/^const /, 'var '), cut('const PP_Q=', '\n').replace(/^const /, 'var '),
    fn('decisions'), fn('deskN'),
    SECTION.replace(/^(const|let) /gm, 'var '),
    cut('for(const is of GR_ISSUES){', '\n'),
  ].join('\n'), ctx);
  return { ctx, K: k => vm.runInContext(k, ctx) };
}
const { ctx, K } = load();
const GR = K('GR_ISSUES');
/* a nation that has made enough decisions, and the answers it gives */
const nation = (more = {}) => Object.assign({ id: 'n1', name: 'Casavana', capital: 'Port Alder', dec: 12, inbox: [], answered: [] }, more);
const answer = (n, k, o, t) => {
  const is = ctx.ISSUE_BY_ID['gr-cloud-' + k];
  n.answered.push({ id: is.id, o, t, fx: o >= 0 ? is.o[o].fx : '' });
  n.inbox = n.inbox.filter(x => x.id !== is.id);
  return o >= 0 ? K('geoAfter')(n, is.o[o], { id: is.id }, t) : [];
};

test('ten edicts, three answers each, written as every other edict is', () => {
  assert.equal(GR.length, 10);
  assert.deepEqual(J(GR.map(is => is.id)), Array.from({ length: 10 }, (_, i) => 'gr-cloud-' + (i + 1)));
  const PH = new Set(['N', 'D', 'CAP', 'L', 'Cs', 'NB', 'INT', 'FIN', 'CUL', 'FOR', 'WRK', 'HEA']);
  for (const is of GR) {
    assert.ok(is.t && is.q && is.c, is.id);
    assert.equal(is.o.length, 3, is.id + ': three answers');
    assert.equal(is.fo, 1, is.id + ': never dealt at random');
    assert.equal(is.nr, true, is.id + ': not an NPC\'s');
    for (const o of is.o) {
      assert.match(o.t, /^“[^”]+,?” (says|asks|writes|sighs|replies)/u, is.id + ': a speech, quoted, then who says it');
      assert.ok(o.e && typeof o.e === 'object', is.id + ': effects');
      assert.ok(!/^(The|A|An|It|This|They|He|She) /.test(o.fx), is.id + ': what happened reads on from “By decree of …,”: ' + o.fx);
      assert.ok(!/[.]$/.test(o.fx), is.id + ': and has no full stop of its own');
    }
    for (const s of [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])])
      for (const [, p] of s.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(PH.has(p), `${is.id}: {${p}} is a placeholder the game fills`);
  }
  assert.ok(GR[5].q.includes('{NB}'), 'the sixth names a neighbour');
});

test('the people and places of the story are its own: no name is used anywhere else in the game', () => {
  const rest = src.replace(SECTION, '');
  const names = new Set();
  for (const is of GR) for (const s of [is.q, ...is.o.map(o => o.t + ' ' + o.fx)])
    for (const [m] of s.matchAll(/\b[A-Z][a-z]+-[A-Z][a-z]+\b/g)) names.add(m);
  for (const m of ['Little Mizzlecombe', 'The Damp Postman']) names.add(m);
  assert.ok(names.size >= 10, [...names].join(', '));
  for (const m of names) assert.ok(!rest.includes(m), m + ' is Gerald’s alone');
});

test('the story comes after every older edict, so no edict number moves', () => {
  const code = src.slice(src.indexOf('<script>'), src.lastIndexOf('</script>'));
  const pushes = [...code.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes[pushes.length - 24], code.indexOf('for(const is of GR_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GR_ISSUES){is.fo=1;'.length);
  assert.equal(pushes[pushes.length - 23], code.indexOf('for(const is of AN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of AN_ISSUES){is.fo=1;'.length, 'then the Academy of Music’s (6 December, anthem.test.mjs)');
  assert.equal(pushes[pushes.length - 22], code.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of ASJ_ISSUES){is.fo=1;'.length, 'then the Assembly’s summons (assembly-summons.test.mjs)');
  assert.equal(pushes[pushes.length - 21], code.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'then Bartholomew the snail’s (snail.test.mjs)');
  assert.equal(pushes[pushes.length - 20], code.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
  assert.equal(pushes[pushes.length - 19], code.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CNL_ISSUES){is.fo=1;'.length, 'then the canal edict (canals.test.mjs)');
  assert.equal(pushes[pushes.length - 18], code.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes[pushes.length - 17], code.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes[pushes.length - 16], code.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes[pushes.length - 15], code.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes[pushes.length - 14], code.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes[pushes.length - 13], code.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes[pushes.length - 12], code.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes[pushes.length - 11], code.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes[pushes.length - 10], code.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes[pushes.length - 9], code.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes[pushes.length - 8], code.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes[pushes.length - 7], code.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes[pushes.length - 6], code.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), code.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), code.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), code.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), code.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), code.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
  assert.ok(src.indexOf('/* ───────── Gerald, the cloud') < src.indexOf('/* ───────── the desk, caught up once'), 'the desk’s memo still wraps every syncInbox wrapper');
  assert.deepEqual(J(GR.map(is => is.gr)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(J(GR.map(is => is.no)), J(GR.map((_, i) => i + 1)), 'numbered in the order they are pushed');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'GR_ISSUES'/);
});

test('the first comes after the twelfth decision, each next one twelve hours after the last answer', () => {
  const due = K('grDue'), sync = K('syncInbox');
  assert.equal(due(nation({ dec: 11 }), NOW), null, 'not before the twelfth decision');
  assert.equal(due(nation({ npc: 1 }), NOW), null, 'never to an NPC');
  const n = nation({ answered: [{ id: 'x-1', o: 0, t: NOW - 5 * H }] });
  assert.deepEqual(J(due(n, NOW)), { id: 'gr-cloud-1', at: NOW - 5 * H }, 'dated by the last answer, as the Office’s is');
  assert.deepEqual(J(sync(n, NOW).inbox), [{ id: 'gr-cloud-1', at: NOW - 5 * H }], 'straight onto the desk');
  assert.equal(n.inbox.length, 0, 'on a copy');
  n.inbox = [{ id: 'gr-cloud-1', at: NOW }];
  assert.equal(due(n, NOW), null, 'not twice');
  const full = nation({ inbox: [1, 2, 3, 4, 5].map(i => ({ id: 'e' + i, at: NOW })) });
  assert.equal(sync(full, NOW).inbox.length, 5, 'not onto a full desk');

  answer(n, 1, 2, NOW);
  assert.equal(due(n, NOW + 12 * H - 1), null, 'not before twelve hours');
  const e2 = due(n, NOW + 12 * H);
  assert.equal(e2.id, 'gr-cloud-2');
  assert.equal(e2.at, NOW + 12 * H);
  assert.equal(e2.ch, 1, 'a follow-up');
  assert.equal(e2.prior.id, 'gr-cloud-1', 'that recalls the ruling before');
  for (let k = 2; k <= 5; k++) { answer(n, k, 0, NOW + (k - 1) * 12 * H); }
  const e6 = due(nation(Object.assign(J(n), { nbFor: { id: 'n2', name: 'Marrowmere' } })), NOW + 5 * 12 * H);
  assert.deepEqual(J([e6.id, e6.nb, e6.nbn]), ['gr-cloud-6', 'n2', 'Marrowmere'], 'the sixth names a real neighbour');
  for (let k = 6; k <= 10; k++) answer(n, k, 1, NOW + (k - 1) * 12 * H);
  assert.equal(due(n, NOW + 400 * DAY), null, 'and the story ends at ten');
});

test('a veto sends Gerald away for three days, then the same edict comes back', () => {
  const due = K('grDue'), n = nation();
  answer(n, 1, 0, NOW);
  answer(n, 2, -1, NOW + 13 * H);
  assert.equal(due(n, NOW + 13 * H + 3 * DAY - 1), null);
  assert.equal(due(n, NOW + 13 * H + 3 * DAY).id, 'gr-cloud-2');
  assert.equal(K('cvDismissHint')('gr-cloud-4'), 'A veto sends Gerald away for three days. Then he is back, with the same matter.');
  assert.equal(K('cvDismissHint')('pp-queue'), 'the usual');
});

test('each answer moves the story on and says what came with it; the gifts come whatever the answer', () => {
  const n = nation({ ofc: { r: 'oval' } }), said = {};
  for (let k = 1; k <= 10; k++) said[k] = answer(n, k, (k * 7) % 3, NOW + k * 12 * H);
  assert.deepEqual(J(n.gr), { s: 10, t: NOW + 120 * H, o: '1201201201', p: NOW + 108 * H });
  const titles = k => said[k].map(x => x[0]);
  assert.deepEqual(titles(1), ['To be continued']);
  assert.deepEqual(titles(3), ['The Office', 'To be continued']);
  assert.match(said[3][0][1], /hangs over the desk in your Oval Office/);
  assert.deepEqual(titles(5), ['Land office', 'To be continued']);
  assert.match(said[5][0][1], /^5 land credits/);
  assert.deepEqual(titles(9), ['Passport office', 'To be continued']);
  assert.deepEqual(titles(10), ['Land office', 'The end']);
  assert.match(said[10][0][1], /^10 land credits/);
  assert.match(answer(nation(), 3, 0, NOW).find(x => x[0] === 'The Office')[1], /as soon as you have an office/);
  /* an answer to an edict already past moves nothing */
  const before = J(n.gr);
  K('geoAfter')(n, GR[2].o[0], { id: 'gr-cloud-3' }, NOW + 500 * DAY);
  assert.deepEqual(J(n.gr), before);
  /* the flag, arms, passport and title pieces ride on every answer */
  const UL = { 6: ['c-gerald', 'e-gerald', 'fp-rain'], 9: ['ps-cloud'], 10: ['t-cloudkeeper'] };
  GR.forEach((is, i) => { for (const o of is.o) assert.deepEqual(J(o.e.ul || null), UL[i + 1] || null, is.id); });
  const U = K('UNLOCKS');
  for (const [k, ids] of Object.entries(UL)) for (const id of ids) {
    assert.equal(U[id].src, 'edict', id);
    assert.equal(U[id].ed, 'gr-cloud-' + k, id);
    assert.match(K('unlockHow')(id), new RegExp(`edict ${k} of 10 in the story of Gerald`), id);
  }
  assert.deepEqual(J([U['c-gerald'].k, U['c-gerald'].tw, U['e-gerald'].k, U['fp-rain'].k, U['ps-cloud'].k, U['t-cloudkeeper'].k, U['t-cloudkeeper'].n]),
    ['charge', 'e-gerald', 'emblem', 'fpat', 'ppshape', 'title', 'the Cloudkeeper']);
  const earned = s => K('UNLOCK_SOURCES')[0].earned({ gr: { s } });
  assert.deepEqual(J([earned(5), earned(6), earned(9), earned(10).length]), [[], UL[6], [...UL[6], 'ps-cloud'], 5]);
  assert.deepEqual(J(Object.keys(K('GR_GIFT')).map(Number)), [3, 5, 6, 9, 10], 'each gift is told on the edict before it is answered');
});

test('land: 5 credits with the fifth, 10 more with the tenth', () => {
  const at = s => K('grLand')({ gr: { s } });
  assert.deepEqual([0, 4, 5, 9, 10].map(at), [0, 0, 5, 5, 15]);
  assert.equal(K('landEarned')({ gr: { s: 10 } }), 22, 'on top of the rest');
  assert.equal(K('earnedAt')({ gr: { s: 5 } }), 12);
});

test('the save keeps n.gr tidy, and the answers on record carry it forward', () => {
  const [norm] = ctx.NORM_HOOKS, [lift] = ctx.COMMIT_HOOKS;
  const n = {};
  norm(n, { gr: { s: 14, t: 'x', o: '2101<script>', p: -3, h: 2, z: 1 } });
  assert.deepEqual(J(n.gr), { s: 10, t: 0 });
  norm(n, { gr: { s: 9, t: 5, o: '210-012011', p: 9, h: 1 } });
  assert.deepEqual(J(n.gr), { s: 9, t: 5, o: '210-01201', p: 9, h: 1 });
  norm(n, { gr: [] });
  assert.equal(n.gr, undefined);
  const m = nation({ answered: [{ id: 'gr-cloud-1', o: 0, t: 10 }, { id: 'gr-cloud-2', o: -1, t: 20 }] });
  lift(m);
  assert.deepEqual(J(m.gr), { s: 1, t: 10 }, 'a veto does not count');
});

test('the older one-off about a family’s own cloud is not dealt to a nation in Gerald’s story', () => {
  const req = ctx.ISSUE_BY_ID['odd-personal-raincloud'].req;
  assert.equal(req(nation()), true);
  assert.equal(req(nation({ inbox: [{ id: 'gr-cloud-1' }] })), false);
  assert.equal(req(nation({ gr: { s: 4, t: 1 } })), false);
  assert.match(src, /\{id:'odd-personal-raincloud',c:'weird',t:'Under Its Own Cloud'/, 'the edict is still there');
});

test('the cloudlet hangs over the leader in the office from the third edict, until its owner hides it', () => {
  const pic = (gr, id = 'n1') => K('ofcPic')(nation({ gr }), id, 'oval', 'day', '');
  assert.ok(!pic({ s: 2, t: 1 }).includes('ofc-grc'), 'not before the third');
  const h = pic({ s: 3, t: 1 });
  assert.ok(h.indexOf('ofc-grc') < h.indexOf('<img class="ofc-fx'), 'under the light and the hour, over the room');
  assert.match(h, /style="left:42\.19%;top:2\.75%"/, 'centred over the leader’s seat, a little above it');
  assert.match(h, /aria-label="Gerald’s cloudlet, over the desk"/);
  assert.ok(!pic({ s: 10, t: 1, h: 1 }).includes('ofc-grc'), 'hidden');
  assert.ok(!pic({ s: 10, t: 1 }, null).includes('ofc-grc'), 'not in a picture of no nation');
  const a = K('grOfcSvg')('a'), b = K('grOfcSvg')('b');
  assert.ok(a.includes('id="ag"') && b.includes('id="bg"'), 'each picture its own gradients');
  assert.match(src, /\.ofc-grc\{position:absolute;[^}]*pointer-events:none/, 'it never takes a click meant for the room');
  assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{\.ofc-grc,\.ofc-grc \.grc-rain path\{animation:none\}\}/);
});

test('flag, arms and passport: the Cloudlet, the Rain pattern and the Cloud stamp are drawn', () => {
  const ch = K('czCharge')('gerald', '#123', '#000', 1);
  assert.equal((ch.match(/<path d="M[^"]*"\/>/g) || []).length, 4, 'a cloud and three drops, in one silhouette');
  assert.equal(K('czCharge')('lion', '#123', '#000', 1), '<other/>');
  assert.equal(K('CZ_CHB').gerald, 'a cloudlet');
  assert.equal(K('EMBLEMS')['e-gerald'], 'Cloudlet');
  assert.deepEqual(J(K('CZ_EMBS')), ['e-gerald']);
  assert.ok(K('FG_EU').has('e-gerald'), 'it flies only on the flags of nations that hold it');
  assert.match(K('czEmblemSVG')('e-gerald', 150, 124, 40, '#fff'), /^<g transform="translate\(100\.00,67\.00\) scale\(1\.0000\)">/);
  const [svg, ex, ey, sc] = K('FG_PAT').rain('#a', '#b', '#c', '#d', (x, y, w, h, f) => `<rect fill="${f}"/>`);
  assert.deepEqual([ex, ey, sc], [150, 124, 0.72]);
  assert.ok(svg.includes('stroke="#c"') && svg.includes('fill="#b"'));
  assert.deepEqual(J([K('PATTERNS').rain, K('FG_PU').rain]), [['Rain', 3], 'fp-rain']);
  assert.match(src, /case 'ps-cloud':outline=grBumpy\(9,8,113,59,6\);inner=grBumpy\(15,13,107,55,3\.4\);break;\n\s*default:/, 'the Cloud shape, in the stamp’s own switch');
  const d = K('grBumpy')(9, 8, 113, 59, 6);
  assert.equal((d.match(/A/g) || []).length, 14, 'five bumps top and bottom, two each side');
  assert.ok(!/NaN|undefined/.test(d + K('grCloudD')(10, 22, 80, 44) + svg + ch));
  /* Gerald's own stamp on the Observations page, from the ninth */
  assert.ok(!K('ppObsSVG')(nation({ gr: { s: 8, t: 1 } })).includes('stamp'));
  const obs = K('ppObsSVG')(nation({ gr: { s: 9, t: 1, p: NOW } }));
  assert.match(obs, /Seen and stamped for Gerald, a cloud of Casavana\./);
  assert.match(obs, /data-sh="ps-cloud" data-t1="GERALD" data-t2="NATIONAL CLOUD"/);
  assert.ok(obs.endsWith('</svg>'));
});

test('on the desk: Gerald’s badge, and the gift told before the answer', () => {
  assert.equal(K('edictTopicBadge')(GR[3]), '<b>topic</b><span class="edict-gr">Gerald · 4 of 10</span>');
  assert.equal(K('edictTopicBadge')({ id: 'x' }), '<b>topic</b>');
  const recap = (id, full = true) => K('edictRecap')(nation(), { id }, full);
  assert.match(recap('gr-cloud-6'), /<span class="gr-gift-k">A gift from Gerald<\/span>Whatever you decide, this edict brings Gerald for your flag/);
  assert.match(recap('gr-cloud-2'), /Gerald will be back about twelve hours later\.<\/p>$/);
  assert.equal(recap('gr-cloud-6', false), '<p>recap</p>', 'only on the edict itself, not in a list');
  assert.equal(recap('pp-queue'), '<p>recap</p>');
});
