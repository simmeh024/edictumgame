// The Office (4 Dec 2026; game/edictum.html): the crimson edict after the tenth decision, the five rooms each type of
// government is offered, when the edict comes (and comes back), what the answer keeps, and the pictures it needs.
// Checked with the game's own code, cut from its source. Run with: npm run test:fx
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const build = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const DAY = 864e5;

/* the Office's rules, over stubs for what they ask of the rest of the game */
const ctx = vm.createContext({
  DAY, OBS: null, EDICT_KEEP: 10, S: { nation: null }, cat: 'Inoffensive Centrist Democracy', applied: [],
  ISSUES: [], ISSUE_BY_ID: {}, NORM_HOOKS: [], ADME_EXTRA: {}, console,
  clone: o => JSON.parse(JSON.stringify(o)),
  fill: s => s, edictTopicBadge: () => '', syncInbox: n => n,
  applyEffects(n, e) { ctx.applied.push(e); return n; },
});
ctx.classify = () => ctx.cat;
vm.runInContext([
  cut('const CATS = [', '];') + '];',
  fn('pol'), fn('decisions'), fn('deskN'),
  cut('/* ── The Office (4 Dec 2026)', '\n/* ── the picture:').replace(/^const /gm, 'var '),
  cut('const OFC_ART=', '\nconst OFC_DEFS=').replace(/^const /gm, 'var '),
  cut('const OFC_INKS=', '\nconst OFC_LD=').replace(/^const /gm, 'var '),
  /* what the save keeps of a nation's own arrangement (Redecorate) */
  cut('const OFC_DV=', '\n/* the six achievement sets').replace(/^const /gm, 'var '), fn('ofcDecClean'),
  /* put in the archive further down, after the next wonders' edicts */
  cut('for(const is of OFC_ISSUES){', '\n'),
].join('\n').replace(/^const CATS/m, 'var CATS'), ctx);
const K = k => vm.runInContext(k, ctx);
const range = (cat, policies = {}) => { ctx.cat = cat; return [...K('ofcRange')({ s: {}, policies })]; };
const CATS = [...K('CATS')], ROOMS = Object.keys(K('OFC_ROOMS'));

test('every type of government is offered five rooms of its own kind, and every room is offered somewhere', () => {
  assert.equal(CATS.length, 27);
  assert.equal(ROOMS.length, 13);
  const R = K('OFC_RANGE'), seen = new Set();
  for (const c of CATS) {
    assert.ok(R[c], `${c} has its rooms`);
    const r = range(c);
    assert.equal(r.length, 5, `${c}: five rooms`);
    assert.equal(new Set(r).size, 5, `${c}: five different rooms`);
    for (const k of r) { assert.ok(ROOMS.includes(k), `${c}: ${k} is a room`); seen.add(k); }
    assert.ok(!r.includes('throne'), `${c}: no throne without the monarchy`);
  }
  for (const k of ROOMS.filter(k => k !== 'throne')) assert.ok(seen.has(k), `${k} is offered to some government`);
});

test('the range is closed: a corporate state never gets a bunker, nor an anarchy a throne', () => {
  assert.ok(!range('Corporate Bordello').includes('bunker'));
  assert.ok(range('Corporate Bordello').includes('board'));
  assert.ok(!range('Capitalist Paradise').includes('bunker'));
  assert.ok(!range('Anarchy').includes('throne'));
  assert.ok(!range('Anarchy').includes('gilded'));
  assert.ok(range('Psychotic Dictatorship').includes('bunker'));
  assert.ok(!range('Civil Rights Lovefest').includes('bunker'));
  assert.ok(!range('Left-wing Utopia').includes('board'));
});

test('the laws widen the choice: the monarchy a throne first, a state religion the Sanctum, direct democracy the Circle', () => {
  const m = range('Corporate Bordello', { monarchy: true });
  assert.equal(m[0], 'throne', 'the throne comes first under a monarchy');
  assert.equal(m.length, 5);
  const r = range('Capitalist Paradise', { stateReligion: true });
  assert.ok(r.includes('sanctum'));
  assert.equal(r.length, 5);
  const d = range('Corporate Police State', { directDemocracy: true });
  assert.ok(d.includes('circle'));
  assert.equal(d.length, 5);
  const all = range('Psychotic Dictatorship', { monarchy: true, stateReligion: true, directDemocracy: true });
  assert.equal(all.length, 5);
  for (const k of ['throne', 'sanctum', 'circle']) assert.ok(all.includes(k), `all three laws: ${k} stays`);
  assert.deepEqual(range('Moralistic Democracy', { stateReligion: true }), range('Moralistic Democracy'), 'a room already offered is not offered twice');
});

test('the edict: crimson, never drawn at random, never for a computer nation, five answers', () => {
  const is = K('ISSUE_BY_ID')['ofc-seat'];
  assert.ok(is, 'the edict is in the archive');
  assert.equal(is.fo, 1);
  assert.equal(is.nr, true);
  assert.equal(is.ofc, 1);
  assert.equal(is.o.length, 5);
  is.o.forEach((o, i) => assert.deepEqual({ ...o.e }, { ofc: i + 1 }));
  assert.match(K('edictTopicBadge')(is), /edict-ofc/);
  assert.match(src, /<span class="edict-ofc">Seat of power<\/span>/, 'its place is named on the edict');
  assert.match(src, /is\.ofc\?'office'/); assert.match(src, /\.tc-office\{--kl:#9b1b30;--kd:#e0607a\}/, 'the edict is printed in crimson');
  assert.match(src, /--ofc-red:#9b1b30/);
  const pushes = [...src.matchAll(/ISSUES\.push\(/g)].map(m => m.index), at = src.indexOf('for(const is of OFC_ISSUES){is.fo=1;ISSUES.push(is)');
  assert.equal(pushes.at(-26), at + 'for(const is of OFC_ISSUES){is.fo=1;'.length, 'numbered after every older edict');
  assert.equal(pushes.at(-25), src.indexOf('for(const is of TB_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of TB_ISSUES){is.fo=1;'.length, 'and only the lost tribes’ edicts of 4 December after it (south-reaches.test.mjs)');
  assert.equal(pushes.at(-24), src.indexOf('for(const is of GR_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GR_ISSUES){is.fo=1;'.length, 'then Gerald’s of 5 December (gerald.test.mjs)');
  assert.equal(pushes.at(-23), src.indexOf('for(const is of AN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of AN_ISSUES){is.fo=1;'.length, 'then the Academy of Music’s of 6 December (anthem.test.mjs)');
  assert.equal(pushes.at(-22), src.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of ASJ_ISSUES){is.fo=1;'.length, 'then the Assembly’s summons (assembly-summons.test.mjs)');
  assert.equal(pushes.at(-21), src.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'then Bartholomew the snail’s (snail.test.mjs)');
  assert.equal(pushes.at(-20), src.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
  assert.equal(pushes.at(-19), src.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CNL_ISSUES){is.fo=1;'.length, 'then the canal edict (canals.test.mjs)');
  assert.equal(pushes.at(-18), src.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes.at(-17), src.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes.at(-16), src.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-15), src.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes.at(-14), src.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes.at(-13), src.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes.at(-12), src.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes.at(-11), src.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes.at(-10), src.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes.at(-9), src.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes.at(-8), src.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes.at(-7), src.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes.at(-6), src.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), src.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), src.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), src.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), src.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), src.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
  assert.ok(at > src.indexOf('for(const is of GWS_ISSUES){'), 'the next wonders’ edicts of 3 December included');
});

test('its words follow the government: a throne room for a monarchy, an office otherwise, and the five rooms in order', () => {
  ctx.cat = 'Anarchy';
  const t = K('ofcText'), n = { s: {}, policies: {} }, m = { s: {}, policies: { monarchy: true } };
  assert.equal(t('T', n), 'The {L} Needs an Office');
  assert.equal(t('T', m), 'The {L} Needs a Throne Room');
  assert.match(t('Q', n), /each one fit for an Anarchy/);
  ctx.cat = 'Corporate Bordello';
  assert.match(t('Q', n), /each one fit for a Corporate Bordello/);
  const R = range('Corporate Bordello'), SAY = K('OFC_SAY');
  for (let k = 1; k <= 5; k++) {
    assert.equal(t(String(k), n), SAY[R[k - 1]][0]);
    assert.equal(t('X' + k, n), SAY[R[k - 1]][1]);
  }
  for (const k of ROOMS) assert.ok(SAY[k] && SAY[k][0] && SAY[k][1], `${k} has its speech and its outcome`);
  const who = k => /” says ([^.“]+?)\./.exec(SAY[k][0])[1];
  for (const c of CATS) for (const laws of [{}, { monarchy: true, stateReligion: true, directDemocracy: true }]) {
    const w = range(c, laws).map(who);
    assert.equal(new Set(w).size, 5, `${c}: five different speakers (${w.join('; ')})`);
  }
});

test('the answer keeps the room in its place among the five, and the government it was chosen as', () => {
  ctx.cat = 'Corporate Bordello';
  const n = { s: {}, policies: {} }, R = range('Corporate Bordello');
  ctx.applied.length = 0;
  K('applyEffects')(n, { ofc: 2, mood: 1 });
  assert.equal(n.ofc.r, R[1]);
  assert.equal(n.ofc.c, CATS.indexOf('Corporate Bordello'));
  assert.ok(n.ofc.t > 0);
  assert.deepEqual({ ...ctx.applied[0] }, { mood: 1 }, 'the rest of the answer is applied as ever');
  const npc = { s: {}, policies: {}, npc: true };
  K('applyEffects')(npc, { ofc: 1 });
  assert.equal(npc.ofc, undefined, 'a computer nation keeps no office');
  const other = { s: {}, policies: {} };
  K('applyEffects')(other, { mood: 2 });
  assert.equal(other.ofc, undefined, 'other answers leave it alone');
});

test('it comes after the tenth decision, once, and three days after a veto', () => {
  const due = (n, now) => K('ofcDue')(n, now), now = 100 * DAY;
  const ans = k => Array.from({ length: k }, (_, i) => ({ id: 'e' + i, o: 0, t: now - (k - i) * DAY }));
  assert.equal(due({ inbox: [], answered: ans(9) }, now), null, 'not before the tenth');
  const d = due({ inbox: [], answered: ans(10) }, now);
  assert.equal(d.id, 'ofc-seat');
  assert.equal(d.at, now - DAY, 'dated from the tenth decision');
  assert.equal(due({ inbox: [], answered: ans(9).concat({ id: 'x', o: -1, t: now }) }, now), null, 'a veto is not a decision');
  assert.equal(due({ inbox: [{ id: 'ofc-seat', at: now }], answered: ans(12) }, now), null, 'not twice on the desk');
  assert.equal(due({ inbox: [], answered: ans(12), ofc: { r: 'oval', t: 1 } }, now), null, 'not once there is an office');
  assert.equal(due({ inbox: [], answered: ans(12).concat({ id: 'ofc-seat', o: 2, t: now - 50 * DAY }) }, now), null, 'not once answered');
  assert.equal(due({ inbox: [], answered: ans(12), npc: true }, now), null, 'not for a computer nation');
  const veto = t => due({ inbox: [], answered: ans(12).concat({ id: 'ofc-seat', o: -1, t }) }, now);
  assert.equal(veto(now - 2 * DAY), null, 'set aside two days ago: not yet');
  assert.equal(veto(now - 4 * DAY).id, 'ofc-seat', 'set aside four days ago: back on the desk');
});

test('the desk gets it only with room on it, as a copy of the nation', () => {
  const now = 100 * DAY, ans = Array.from({ length: 10 }, (_, i) => ({ id: 'e' + i, o: 0, t: now - DAY }));
  const n = { inbox: [], answered: ans };
  const m = K('syncInbox')(n, now);
  assert.notEqual(m, n, 'the nation itself is not changed');
  assert.equal(n.inbox.length, 0);
  assert.equal(m.inbox.at(-1).id, 'ofc-seat');
  const full = { inbox: Array.from({ length: 10 }, (_, i) => ({ id: 'f' + i, at: now })), answered: ans };
  assert.equal(K('syncInbox')(full, now).inbox.length, 10, 'a full desk waits');
});

test('the save keeps a sound office and nothing else', () => {
  const hook = K('NORM_HOOKS').at(-1), norm = d => { const n = { ofc: 'stale' }; hook(n, d); return n.ofc; };
  assert.deepEqual({ ...norm({ ofc: { r: 'board', t: 5, c: 8 } }) }, { r: 'board', t: 5, c: 8 });
  assert.deepEqual({ ...norm({ ofc: { r: 'board', t: 5, c: 99 } }) }, { r: 'board', t: 5 }, 'an unknown government is dropped');
  assert.equal(norm({ ofc: { r: 'castle', t: 5 } }), undefined, 'an unknown room is no office');
  assert.equal(norm({ ofc: { r: 'oval', t: 0 } }), undefined);
  assert.equal(norm({ ofc: ['oval'] }), undefined);
  assert.equal(norm({}), undefined);
  assert.ok(!/NX_KEYS[^\n]*\bofc\b/.test(src), 'the office is shared, as visitors see it');
});

test('every room has its picture, its light and its places for the flags, the arms and the leader', () => {
  const ART = K('OFC_ART');
  assert.deepEqual(Object.keys(ART).sort(), [...ROOMS].sort());
  for (const k of ROOMS) {
    const A = ART[k];
    assert.ok(A.f.length >= 1 && A.l.length === 3, `${k}: flags and the leader's chair`);
    const p = new URL(`../src/office/${k}.webp`, import.meta.url);
    assert.ok(existsSync(p), `${k}.webp`);
    assert.ok(statSync(p).size < 300 * 1024, `${k}.webp stays small`);
    for (const fx of ['beams', 'dusk_beams', 'night', 'glow', 'dusk']) assert.ok(existsSync(new URL(`../src/office/fx_${k}_${fx}.svg`, import.meta.url)), `fx_${k}_${fx}.svg`);
  }
  const core = JSON.parse(readFileSync(new URL('../src/office/leader-core.json', import.meta.url), 'utf8'));
  /* every portrait piece up to the ten more of 19 December 2026 (scripts/office-leader-pieces.mjs, test/portrait-ten.test.mjs) */
  assert.deepEqual([core.s.length, core.w.length, core.x.length], [19, 74, 57], 'the leader\'s skin, headwear and details, the Once Upon a Nation Pack\'s bonnet, hood and nose the last (scripts/office-leader-pieces.mjs)');
  for (const hc of ['dark', 'early', 'grey']) { assert.equal(core.h[hc].length, 41, `hair in ${hc}`); assert.equal(core.e[hc].length, 20, `facial hair in ${hc}`); }
  assert.equal(Object.keys(K('OFC_INKS')).length, 20, 'twenty inks');
  for (const ink of Object.keys(K('OFC_INKS'))) {
    const j = JSON.parse(readFileSync(new URL(`../src/office/leader-${ink}.json`, import.meta.url), 'utf8'));
    assert.equal(j.d.length, 55, `the dress in ${ink}`);
  }
  assert.match(build, /os\.path\.join\(SRC, 'office'\)/, 'the build serves /office/');
});

test('on the nation page under the script, for the player and for visitors', () => {
  assert.match(src, /scrCard=\(f=>function\(x\)\{let o='';try\{o=ofcCard\(x\);\}/);
  assert.match(src, /\$\{scrCard\(x\)\}<\/article>[\s\S]*\$\{scrCard\(x\)\}<\/article>/, 'the own page and the visit both draw it');
});
