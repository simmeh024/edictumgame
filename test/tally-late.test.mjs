// What the save hooks write counts too (VIT-E37OH, 29 December 2026). commit() scans the tally and then runs the hooks:
// the Assembly's outcomes (n.asm.h) and several log entries are written by a hook, so at the next save they were already
// in the record before it and never counted. Every asm: count stood at 0, and with it "Commended by the Assembly" in the
// civic honours. Also the wonders' phases and the dam's, which the honours read from the nation's own gifts.
// Run with: node --test test/tally-late.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
/* a whole top-level const, over as many lines as it takes */
function konst(name) {
  const at = html.indexOf('\nconst ' + name + '=');
  assert.ok(at >= 0, 'const ' + name + ' is found');
  for (let e = html.indexOf('\n', at + 1), k = 0; k < 200; k++, e = html.indexOf('\n', e + 1)) {
    const s = html.slice(at + 1, e);
    try { new vm.Script(s); return s.replace(/^const /, 'var '); } catch (err) { /* it goes on */ }
  }
  assert.fail('const ' + name + ' does not end');
}
const J = v => JSON.parse(JSON.stringify(v));
const DAY = 864e5, NOW = Date.UTC(2026, 11, 29, 12);

/* the tally's part of commit(), as it stands in the game: from the scan up to the unlocks */
const STEP = (() => { const a = html.indexOf('tallyScan(n,S.nation,now);const tm='), b = html.indexOf('unlockQueue(', a); assert.ok(a > 0 && b > a, 'commit scans, runs the hooks and counts what they added'); return html.slice(a, b); })();
function game(hooks) {
  const ctx = vm.createContext({ S: { nation: null }, COMMIT_HOOKS: hooks, runHooks: (L, ...a) => L.flatMap(f => f(...a) || []), lcPauseMsg: (n, t) => t,
    TALLY_MAX: 900, TALLY_TARGET_KINDS: new Set(['peace']), ISSUE_BY_ID: {}, SITES: {}, BUILDINGS: {}, crsTally: () => {}, nbIssue: () => false,
    asmTg: c => ({ commend: 'c', condemn: 'x' })[c], milesReached: () => [], MILESTONES: [], STAT_KEYS: [], fmtPopShort: String, myId: () => 'me',
    gamesResults: () => null, medalsIn: () => ({ list: [] }), edStart: () => 0 });
  vm.runInContext(['tallyOf', 'tallyNews', 'tallyMark', 'tallyLate', 'tallyCaught', 'tallyScan', 'gbBump'].map(fn).join('\n')
    + `\nthis.commit=(n,now)=>{${STEP}n.updatedAt=now;S.nation=n;};`, ctx);
  return { S: ctx.S, save: (now, f) => { const n = J(ctx.S.nation); if (f) f(n); ctx.commit(n, now); return ctx.S.nation; } };
}
const rec = o => ({ name: 'Meland', s: {}, log: [], tly: { 'fix:nb': 1, 'fix:hk': 1 }, tlf: {}, tlx: {}, ...o });
const out = (c, o) => ({ r: 'meridian', c, cat: 'env', by: 'other', ok: 1, f: NOW - (120 - c) * 3 * DAY, ...o });

test('an outcome the Assembly\'s hook records counts at that save, once', () => {
  let add = [out(118, { cat: 'commend', tg: 'me', mv: 1 })];
  const G = game([n => { n.asm = n.asm || { h: [], d: [] }; for (const h of add) n.asm.h.push(h); add = []; return []; }]);
  G.S.nation = rec({ asm: { h: [out(117, { mv: 1 })], d: [] } });
  const a = G.save(NOW);
  assert.equal(a.tly['asm:lau'], 1, 'commended');
  assert.equal(a.tly['asm:res'], 1); assert.equal(a.tly['asm:vote'], 1);
  assert.equal(a.tlf['asm:lau'], out(118).f, 'first at the close of the count');
  G.save(NOW + 1000); const b = G.save(NOW + 2000);
  assert.equal(b.tly['asm:lau'], 1, 'and not again at the next saves'); assert.equal(b.tly['asm:res'], 1);
  add = [out(119, { cat: 'condemn', tg: 'npc-x', by: 'me' })];
  const c = G.save(NOW + 3000);
  assert.equal(c.tly['asm:reb'], 1); assert.equal(c.tly['asm:mine'], 1); assert.equal(c.tly['asm:lau'], 1);
});

test('a log entry counts once, whether the player\'s act or a hook wrote it', () => {
  let hook = [{ t: NOW + 1, k: 'sxpeace', a: 'npc-x' }];
  const G = game([n => { n.log.unshift(...hook); hook = []; return []; }]);
  G.S.nation = rec({});
  const a = G.save(NOW, n => n.log.unshift({ t: NOW, k: 'peace', a: 'npc-x' }));
  assert.deepEqual([a.tly['log:peace'], a.tly['peace:npc-x'], a.tly['log:sxpeace']], [1, 1, 1]);
  const b = G.save(NOW + 1000);
  assert.deepEqual([b.tly['log:peace'], b.tly['peace:npc-x'], b.tly['log:sxpeace']], [1, 1, 1]);
});

test('once, the counts are raised to what the record still shows, never added to', () => {
  let add = [out(119, { cat: 'commend', tg: 'me' })];
  const G = game([n => { n.asm.h.push(...add); add = []; return []; }]);
  G.S.nation = rec({ tly: { 'fix:nb': 1, 'log:peace': 7, 'log:war': 1 }, log: [{ t: NOW - DAY, k: 'peace', a: 'x' }, { t: NOW - 2 * DAY, k: 'war', a: 'x' }],
    asm: { h: [out(110, { cat: 'commend', tg: 'me' }), out(111, { cat: 'commend', tg: 'me', ok: 0 }), out(112, { cat: 'commend', tg: 'else' })], d: [{ t: NOW - 9 * DAY, r: 'meridian', on: 1 }] } });
  const a = G.save(NOW);
  assert.equal(a.tly['asm:lau'], 2, 'the one on record and the one of this save');
  assert.equal(a.tly['asm:res'], 4); assert.equal(a.tly['asm:del'], 1);
  assert.equal(a.tly['log:peace'], 7, 'a count that says more stays'); assert.equal(a.tly['log:war'], 1);
  assert.equal(a.tly['fix:hk'], 1);
  const b = G.save(NOW + 1000);
  assert.equal(b.tly['asm:lau'], 2); assert.equal(b.tly['asm:res'], 4);
});

test('a first save without a tally counts the record once', () => {
  const G = game([() => []]);
  G.S.nation = { name: 'Meland', s: {}, log: [], asm: { h: [out(118, { cat: 'commend', tg: 'me' })] } };
  assert.equal(G.save(NOW).tly['asm:lau'], 1);
  assert.equal(G.save(NOW + 1000).tly['asm:lau'], 1);
});

/* ── the wonders in the civic honours, by the game's own rules of what a nation's gifts earned ── */
const W = vm.createContext({});
vm.runInContext(['RES', 'num0', 'WND_LAND', 'wndRewarded', 'LTH_PH', 'LTH_N', 'lthTot', 'lthShareOf', 'lthGave', 'lthRewarded', 'DAM_PH', 'DAM_N', 'damGave',
  'HAL_PH', 'HAL_RES', 'halAmt', 'halTot', 'halGave', 'HAL_LAND', 'halCapOf', 'halRewarded', 'GWS_IDS', 'GWS_PH', 'GWS_N', 'GWS_LAND', 'gwsAmt', 'gwsPlace', 'gwsCostMemo', 'gwsCost', 'gwsTot', 'gwsGave',
  'gwsCapOf', 'gwsRecPlace', 'gwsRewarded', 'chLeft'].map(konst).concat(fn('gwsCosts'), fn('chWonders'), fn('chDam')).join('\n'), W);

test('wonder phases: every wonder\'s finished phases the nation gave its share to, not the statue\'s last gifts alone', () => {
  assert.equal(W.chWonders({}), 0); assert.equal(W.chDam({}), 0);
  assert.equal(W.chWonders({ wnd: { ph: 4, g: [0, 1, 3, 4] } }), 3, 'the statue: phase 5 is not finished yet');
  const big = { food: 9000 }, wee = { food: 1 };
  assert.equal(W.chWonders({ lth: { ph: 3, p: { 0: big, 1: wee, 2: big, 3: big } } }), 2, 'the lighthouse: less than a share does not count, nor an unfinished phase');
  assert.equal(W.chWonders({ hal: { ph: 2, p: { 0: big, 1: big } } }), 2, 'the Hall of Edicts');
  assert.equal(W.chWonders({ gws: { w: { arena: { s: 1, ph: 1, p: { 0: big } }, mint: { s: 2, ph: 2, p: { 0: big, 1: big, 2: big } } } } }), 3, 'the voted wonders');
  assert.equal(W.chWonders({ wnd: { ph: 4, g: [0, 1] }, lth: { ph: 1, p: { 0: big } }, hal: { ph: 1, p: { 0: big } } }), 4, 'together');
});

test('wonder phases of a region the nation left are known from the land credits it kept', () => {
  assert.equal(W.chWonders({ wnx: { u: [0, 1, 2], l: 6 }, lthx: { l: 8, k: 1 } }), 5, 'three at the statue, two at the lighthouse');
  assert.equal(W.chWonders({ halx: { l: 26, k: 1 }, gwsx: { l: 19, k: { mint: 2 } } }), 5, 'less what the places among the biggest givers paid (20 and 15)');
});

test('the dam: its finished phases the nation gave to, any amount', () => {
  assert.equal(W.chDam({ dam: { ph: 3, p: { 0: { food: 5 }, 2: { oil: 900 }, 3: { oil: 5 } } } }), 2);
  assert.equal(W.chDam({ damx: { l: 4 } }), 1, 'of a dam in another region only the one share is known');
});

test('the honours read them so, each with a line of its own', () => {
  assert.match(html, /\['wndr','Wonder phases you helped finish',3,60,chWonders\]/);
  assert.match(html, /\['damr','Great Dam phases you helped finish',2,20,chDam\]/);
  assert.equal(W.DAM_N, 20, 'as many as the line counts');
});
