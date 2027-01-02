// A player who comes back after a long absence (1 January 2027). The page opens on this browser's own copy of the region,
// and that one was 24 days old:
//   - the land credits spent automatically went on 240 hexes that had been free in it, all of them other nations' since;
//   - the days without new attacks never came, as none of the 101 hexes lost was on that map;
//   - war weariness took every day away for a day of war, and a point for every hex, and went from 0 to 100 in one save: the
//     government offered peace by itself in the same second, in a war 31 hours old.
// Checked with the game's own code, cut from its source. Run with: node --test test/return-old-map.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), J = x => JSON.parse(JSON.stringify(x));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const vars = s => s.replace(/^(const|let) /gm, 'var ');
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', src.indexOf(')', at)), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const H = 3600e3, DAY = 864e5, NOW = Date.UTC(2027, 0, 1, 17, 29);

/* the page: its clock, when the server last gave it the region (regionHeardAt) and when that list went on the map (sure) */
function page({ n = {}, wars = [], lost = [], mode = 'world' } = {}) {
  const T = { now: NOW }, kicks = [], saves = [], hooks = [];
  const box = vm.createContext({ Math, Set, Map, Object, DAY, Date: { now: () => T.now }, S: { mode, view: 'nation', nation: { name: 'Westholm', loc: 1, log: [], ...n } }, OBS: null, PV: null, COMMIT_HOOKS: hooks,
    QUIET: { off: false, subs: [] }, quietOn() {}, WR: { ready: true, err: '', rev: 0 }, wrHeard: () => box.falls, falls: true, worldHeardAt: 1, regionHeardAt: 0, landKick: () => kicks.push(T.now),
    cellOf: l => l ? 5 : -1, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), clone: J, myId: () => 'me', NPC_SET: new Set(), nameOf: x => x, render() {}, hexWord: k => k + ' hexes', fmtTime: () => '', dayTail: () => '',
    politics() {}, polMemo: { k: '' }, sameAlliance: () => false, pairWar: (a, b) => { const w = wars.find(w => w.id === (a === 'me' ? b : a)); return w ? { war: true, since: w.t, g: w.g || 'c' } : { war: false }; },
    /* the land as this page has it: nothing is lost on the old copy */
    territory: () => { const on = box.worldSureAt > 0 || mode !== 'world' ? lost : []; return { byId: { me: 0 }, lost: [on.length], occ: on.map(() => 1), orig: on.map(() => 0), tk: on }; }, MAP: { N: lost.length },
    landWait: () => '', landCredits: () => box.credits, credits: 240, claimRoom: () => 7000, landMsg: w => 'msg:' + w, autoNoneWhy: () => '', autoPlan: (T, k) => Array.from({ length: k }, (_, i) => i), writeClaims: c => { box.claimed.push(c.length); return true; }, claimed: [] });
  vm.runInContext([vars(cut('const SIEGE_MS=', '\n/* the region')), vars(cut('const WW_OR_TOP=', '\n')), vars(cut('const WAR_GOALS={', '\nconst NPC_BLOCS')), vars(cut('const SINCE_WAIT=', '/* What ends something for good')), vars(cut('let worldSureAt=0', 'async function ownCheck(){')),
    'var wrWarMemo={k:null,m:null},autoLandMiss=null,returnAskAt=0;', ...['wrWarMap', 'wrWarsOf', 'wrWarWeight', 'wrWeary', 'wwCeil', 'wwCarry', 'quietWake', 'claimAuto', 'autoLandTry', 'returnTick'].map(fn),
    cut("COMMIT_HOOKS.push((n,old,now)=>{\n  const out=[];if(!n||n.npc||OBS||S.mode==='readonly'||cellOf(n.loc)<0||!landSure())return out;", '/* the people a nation at war loses')].join('\n'), box);
  box.S.world = {};box.S.nation.wars = Object.fromEntries(wars.map(w => [w.id, { t: w.t }]));
  const save = n => { const m = J(n), out = []; for (const h of hooks) out.push(...(h(m, box.S.nation, T.now) || [])); box.S.nation = m; saves.push(T.now); return out; };
  box.commit = save;
  return { box, T, kicks, saves, n: () => box.S.nation, save: () => save(box.S.nation), heard: () => { box.regionHeardAt = T.now; box.worldSureAt = T.now; }, pass: ms => { T.now += ms; } };
}
const LEFT = NOW - 24 * DAY, WARS = [{ id: 'a', t: NOW - 31 * H }, { id: 'b', t: NOW - 31 * H }], LOST = Array.from({ length: 101 }, (_, i) => NOW - 30 * H + i * 1000);
const away = (o = {}) => page({ n: { wwyAt: LEFT, gck: LEFT, popAt: LEFT, autoLand: true, ...o.n }, wars: o.wars || WARS, lost: o.lost || LOST });

test('on this browser’s own copy of the region no land credit is spent automatically, however long it takes', () => {
  const P = away(); for (let i = 0; i < 200; i++) { assert.equal(P.box.autoLandTry(P.T.now), false); P.pass(1000); }
  assert.deepEqual(P.box.claimed, []); assert.equal(P.box.claimAuto(false), false, 'nor when the player asks for it'); assert.equal(P.box.S.mapMsg, 'msg:wait', 'who is told why');
  assert.ok(P.kicks.length >= 2 && P.kicks.length <= 4, 'the region is read again after ten seconds, and once a minute: ' + P.kicks.length); assert.equal(P.kicks[0] - NOW, 10000);
});
test('once the server’s list is on the map they are spent at once', () => {
  const P = away(); assert.equal(P.box.autoLandTry(P.T.now), false); P.pass(800); P.box.regionHeardAt = P.T.now; assert.equal(P.box.autoLandTry(P.T.now), false, 'heard, and not on the map yet');
  P.heard(); P.box.falls = false; assert.equal(P.box.autoLandTry(P.T.now), false, 'the falls are not in'); P.box.falls = true; assert.equal(P.box.autoLandTry(P.T.now), true); assert.deepEqual(P.box.claimed, [240]); assert.deepEqual(P.kicks, []);
});
test('a tab back from a quiet spell waits for the server again, and one on its own map waits for nothing', () => {
  const P = away(); P.heard(); assert.ok(P.box.landSure()); P.box.QUIET.off = true; P.pass(9 * H); assert.ok(!P.box.landSure(), 'its listeners are let go');
  P.box.quietWake(); assert.ok(!P.box.landSure(), 'the list is from before'); P.pass(300); P.heard(); assert.ok(P.box.landSure());
  assert.ok(page({ mode: 'local' }).box.landSure(), 'a game with no server');
});
test('the sieges that cannot be read hold nobody up', () => { const P = away(); P.heard(); P.box.falls = false; assert.ok(!P.box.landSure()); P.box.WR.err = 'x'; assert.ok(P.box.landSure()); });

test('back after 24 days, 31 hours into two wars and 101 hexes down: weariness stops at 75 and no peace is offered', () => {
  const P = away(); P.save(); assert.equal(P.n().wwy, undefined, 'nothing on the old copy'); assert.equal(P.n().wwyAt, LEFT); assert.equal(P.n().gck, LEFT, 'and the absence is still to be looked at');
  P.pass(2000); P.heard(); const out = P.save(); assert.equal(P.n().wwy, 75); assert.equal(P.n().wwL, 101); assert.equal(P.n().peace, undefined); assert.ok(!out.some(x => /broken the nation/.test(x)));
  assert.equal(P.n().grc.k, 101, 'the days without new attacks come'); assert.equal(P.n().grc.u, P.T.now + 3 * DAY);
  P.pass(60e3); P.save(); assert.ok(P.n().wwy > 75 && P.n().wwy < 75.1, 'and from there it goes on as ever'); assert.equal(P.n().peace, undefined);
});
test('the days of war count from the start of each war, and the days before it are peace', () => {
  const one = (o, gap) => { const P = page({ n: { wwyAt: NOW - gap, gck: NOW - gap, popAt: NOW - gap, ...o.n }, wars: o.wars }); P.heard(); P.save(); return P.n().wwy || 0; }, near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.02, `${m || ''} ${a} ≈ ${b}`);
  const c = 4 * Math.pow(1.5, 1.3), cc = 4 * Math.pow(3, 1.3);
  near(one({ wars: [{ id: 'a', t: NOW - 2 * DAY }] }, 10 * DAY), 2 * c, 'two days of one war');
  near(one({ wars: [{ id: 'a', t: NOW - 3 * DAY }, { id: 'b', t: NOW - DAY }] }, 10 * DAY), 2 * c + cc, 'two days of one and a day of both');
  near(one({ n: { wwy: 30 }, wars: [{ id: 'a', t: NOW - DAY }] }, 3 * DAY), 10 + c, 'two days of peace first: 20 off');
  near(one({ n: { wwy: 20 }, wars: [{ id: 'a', t: NOW - 40 * DAY }] }, 2 * H), 20 + c / 12, 'a war from before the last save: as it was');
  near(one({ n: { wwy: 44 }, wars: [] }, 2 * DAY), 24, 'at peace: 10 a day off');
});
test('the cap is for an absence, and not for a nation that was there already: a player who looks in once a day still tires', () => {
  const P = page({ n: { wwyAt: NOW - 11 * H, wwy: 60, popAt: NOW - 11 * H }, wars: WARS, lost: LOST.slice(0, 40) }); P.heard(); P.save(); assert.equal(P.n().wwy, 100, 'eleven hours is no absence'); assert.ok(P.n().peace.a && P.n().peace.b);
  const Q = page({ n: { wwyAt: NOW, gck: NOW, popAt: NOW }, wars: WARS }); Q.heard(); let d = 0; const seen = [];
  for (; d < 20 && !Q.n().peace; d++) { Q.pass(DAY); Q.heard(); Q.save(); seen.push(Math.round(Q.n().wwy)); }
  assert.ok(seen.includes(75) && Q.n().peace, 'the mark first, then on: ' + seen.join()); assert.ok(d <= 11, d + ' days');
});
test('a player back after half a day or more: one save as soon as the map is in, for a nation that stands', () => {
  const P = away(); for (let i = 0; i < 5; i++) { assert.equal(P.box.returnTick(P.T.now), false); P.pass(1000); } assert.equal(P.saves.length, 0);
  P.heard(); assert.equal(P.box.returnTick(P.T.now), true); assert.equal(P.saves.length, 1); assert.ok(P.n().grc); P.pass(1000); assert.equal(P.box.returnTick(P.T.now), false); assert.equal(P.saves.length, 1);
  const Q = away({ n: { loc: null } }); Q.heard(); assert.equal(Q.box.returnTick(Q.T.now), false); const R = away({ n: { gck: NOW - 2 * H } }); R.heard(); assert.equal(R.box.returnTick(R.T.now), false);
  assert.match(fn('tick'), /if\(returnTick\(now\)\)return;\n  if\(S\.nation\.autoLand/, 'before any credit is spent');
});
test('the region’s list counts as the server’s only when it is', () => {
  assert.match(src, /if\(regQS!==none&&!regQS\.fromCache\)worldSureAt=Date\.now\(\);/); const i = src.indexOf('if(regQS!==none&&!regQS.fromCache)worldSureAt'); assert.ok(src.lastIndexOf('S.world=rcSame(w,S.world)', i) > src.lastIndexOf('const sharedNow=', i), 'after it went on the map');
});

test('beside an offer of peace: that the war goes on until it takes effect, and the truce that accepting brings', () => {
  const box = vm.createContext({ truceWord: () => '72 hours' }); vm.runInContext(fn('peaceOpen'), box);
  assert.equal(box.peaceOpen('a', { ends: 5 }), ' You need not answer: the war goes on until then, and your army may still attack. Accepting ends it at once, with a truce of 72 hours.');
  assert.match(box.peaceOpen('npc-1', { ends: 0 }), /until you do/, 'a computer nation’s offer never takes effect by itself');
  assert.equal(src.split('peaceOpen(').length - 1, 4, 'on the nation’s page, the War page and in its letter');
});
