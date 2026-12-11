// The Games, round four (game/parts/js/2026-12-11-games-fun.js, GAMES_V4): skill drills, cheers, dirty tricks, the
// wooden spoon and the novelty event with the region's vote. The save's new fields are cleaned (no prototype keys, no odd
// ids, the caps); the results add drills, cheers (capped) and tricks (only once the Games are over, capped, one in three
// found out); the vote counts only votes cast before the week, a tie goes to the first drawn and no vote holds the first;
// the spoon needs four teams; nothing changes before GAMES_V4; and the hooks into the Games stay guarded.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function line(start) {
  const at = html.indexOf('\n' + start);
  assert.ok(at >= 0, start + ' is found');
  return html.slice(at + 1, html.indexOf('\n', at + 1));
}
function block(start) {
  const at = html.indexOf('\n' + start);
  assert.ok(at >= 0, start + ' is found');
  return html.slice(at + 1, html.indexOf('\n};', at) + 3);
}
const WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const EVS = ['national', 'song', 'chess', 'tug', 'fire', 'debate'];
const COMMON = `
  const GAMES_EPOCH=${EPOCH},GAMES_WEEK=${WEEK};
  const edOf=t=>Math.floor((t-GAMES_EPOCH)/GAMES_WEEK),edStart=e=>GAMES_EPOCH+e*GAMES_WEEK;
  const edEvents=e=>${JSON.stringify(EVS)};
  let NATS=[];const allNations=()=>NATS;
  ${fn('hash')}
  ${fn('rng')}
  ${line('const gevB=')}
  ${block('const GAME_EVENTS={')}
  ${line('const GAMES_V2=')}
  ${line('const GAMES_V3=')}
  ${line('const gmPool=')}
  ${line('const gmEvOk=')}
  ${line('const GAMES_V4=')}
  ${line('const G4_SK_MAX=')}
  ${line('const G4_CHEER_PTS=')}
  ${line('const G4_TRICK_PTS=')}
  ${block('const G4_TRICKS={')}
  ${line('const g4Deed=')}
  ${block('const G4_NV={')}
  ${line('const G4_NV_KEYS=')}
  ${block('const G4_DRILL={')}
  ${line('const g4Own=')}
  ${line('const g4EvKey=')}
  ${line('const g4Id=')}
  ${fn('g4SkClean')}
  ${fn('g4SnClean')}
  ${fn('g4ChClean')}
  ${fn('g4DtClean')}
  ${fn('g4VtClean')}
  ${fn('g4EnClean')}
  ${fn('g4GamesClean')}
  ${fn('g4Keep')}
  ${line('const g4SkPts=')}
  ${fn('g4Caught')}
  ${fn('g4Mods')}
  ${line('const g4ModOf=')}
  ${fn('g4Spoon')}
  ${fn('g4Spoons')}
  ${fn('g4NovShort')}
  ${fn('g4NovVotes')}
  ${fn('g4Novelty')}
`;
const EXPORT = 'GAMES_V3,GAMES_V4,GAME_EVENTS,G4_TRICKS,G4_NV,G4_NV_KEYS,G4_DRILL,G4_TRICK_PTS,G4_TRICK_CAP,G4_TRICK_FAIL,G4_CHEER_PTS,G4_CHEER_CAP,G4_SK_MAX,'
  + 'g4Deed,g4SkClean,g4SnClean,g4ChClean,g4DtClean,g4VtClean,g4EnClean,g4GamesClean,g4Keep,g4SkPts,g4Caught,g4Mods,g4ModOf,g4Spoon,g4Spoons,g4NovShort,g4NovVotes,g4Novelty,edStart,'
  + 'setNats:a=>{NATS=a;}';
function load() {
  const c = vm.createContext({});
  return vm.runInContext(COMMON + '\n;({' + EXPORT + '})', c);
}
const G = load();
const V4 = G.GAMES_V4;
const plain = v => JSON.parse(JSON.stringify(v));

test('GAMES_V4 starts with round three (the week of Mon 14 Dec 2026), and every event has its drill', () => {
  assert.equal(V4, 49);
  assert.ok(V4 >= G.GAMES_V3);
  assert.equal(new Date(G.edStart(V4)).toISOString().slice(0, 10), '2026-12-14');
  for (const k of Object.keys(G.GAME_EVENTS)) {
    const d = G.G4_DRILL[k];
    assert.ok(d && ['time', 'beat', 'pick', 'memo'].includes(d.m) && d.t && d.dh, k + ' has a drill');
    if (d.m === 'pick') assert.ok(d.good.length && d.bad.length, k + ' has good and bad words');
    if (d.m === 'memo') assert.equal(d.sym.length, 4, k + ' has four symbols');
  }
  for (const k of G.G4_NV_KEYS) {
    const N = G.G4_NV[k];
    assert.ok(!G.GAME_EVENTS[k], k + ' is not a medal event');
    assert.ok(N.n && N.h && typeof N.f === 'function' && ['time', 'beat', 'pick', 'memo'].includes(N.m), k + ' is complete');
    assert.ok(Number.isFinite(N.f({ cons: 50, crime: 50, tax: 50, happy: 50, health: 50, mil: 50, env: 50, weird: 50, tour: 50, edu: 50, corrupt: 50, econ: 50, culture: 50, civil: 50, safety: 50, wealth: 50, pol: 50 })), k + ' scores');
  }
});

test('the drill, cheer and trick fields are cleaned', () => {
  const proto = JSON.parse('{"__proto__":{"x":1},"national":150,"chess":-3,"bogus":50,"nv":40.4,"toString":9}');
  assert.deepEqual(plain(G.g4SkClean(proto)), { national: 100, nv: 40 });
  assert.equal(G.g4SkClean('x'), null);
  assert.equal(G.g4SkClean({ bogus: 1 }), null);
  assert.deepEqual(plain(G.g4SnClean({ national: 9, song: 1.7, chess: 0 })), { national: 3, song: 1 });
  assert.deepEqual(plain(G.g4ChClean([{ id: 'a', ev: 'national', t: 5 }, { id: '<x>', ev: 'national' }, { id: 'b', ev: 'bogus' }, { id: 'c', ev: 'song', t: 'soon' }, { id: 'd', ev: 'tug' }])),
    [{ id: 'a', ev: 'national', t: 5 }, { id: 'c', ev: 'song', t: 0 }], 'two at most, odd ids and events left out');
  assert.equal(G.g4ChClean({}), null);
  assert.deepEqual(plain(G.g4DtClean({ id: 'x', ev: 'song', k: 'toString', t: 3 })), { id: 'x', ev: 'song', k: 'band', t: 3 }, 'a prototype key is no trick');
  assert.deepEqual(plain(G.g4DtClean({ id: 'x', ev: 'song', k: 'map' })), { id: 'x', ev: 'song', k: 'map', t: 0 });
  assert.equal(G.g4DtClean({ id: 'x y', ev: 'song' }), null);
  assert.equal(G.g4DtClean({ id: 'x', ev: '__proto__' }), null);
  const k = G.G4_NV_KEYS;
  assert.deepEqual(plain(G.g4VtClean([{ e: 50, k: k[0], t: 1 }, { e: 50, k: k[1] }, { e: 51.5, k: k[0] }, { e: 52, k: 'constructor' }, { e: 53, k: k[2], t: 2 }])),
    [{ e: 50, k: k[0], t: 1 }, { e: 53, k: k[2], t: 2 }], 'one vote a week, real keys only');
  const many = Array.from({ length: 9 }, (_, i) => ({ e: 50 + i, k: k[0] }));
  assert.deepEqual(plain(G.g4VtClean(many).map(v => v.e)), [55, 56, 57, 58], 'the last four kept');
  assert.deepEqual(plain(G.g4GamesClean({ sp: 2.7, nw: -1, vt: [{ e: 50, k: k[0] }] }, {})), { sp: 2, vt: [{ e: 50, k: k[0], t: 0 }] });
  assert.deepEqual(plain(G.g4GamesClean({ sp: 'x', nw: Infinity }, {})), {});
  const o = G.g4EnClean({ sk: { national: 60 }, sn: { national: 2 }, ch: [{ id: 'a', ev: 'song' }], dt: { id: 'b', ev: 'tug', k: 'dinner' }, x: 1 }, { f: 'national' });
  assert.deepEqual(plain(o), { f: 'national', sk: { national: 60 }, sn: { national: 2 }, ch: [{ id: 'a', ev: 'song', t: 0 }], dt: { id: 'b', ev: 'tug', k: 'dinner', t: 0 } });
  const cur = { sk: { song: 80 }, ch: [{ id: 'a', ev: 'song', t: 0 }] }, en = { f: 'song' };
  G.g4Keep(cur, en);
  assert.deepEqual(plain(en), { f: 'song', sk: { song: 80 }, ch: [{ id: 'a', ev: 'song', t: 0 }] }, 'entering again keeps them');
  en.sk.song = 1;
  assert.equal(cur.sk.song, 80, 'as a copy');
  assert.equal(G.g4SkPts({ sk: { song: 75 } }, 'song'), 1.5);
  assert.equal(G.g4SkPts({ sk: { song: 100 } }, 'song'), G.G4_SK_MAX);
  assert.equal(G.g4SkPts(null, 'song'), 0);
});

test('a trick reads with the target’s name', () => {
  assert.equal(G.g4Deed('band', 'Oskaloo'), 'sent a brass band to play outside Oskaloo’s hotel at four in the morning');
  assert.equal(G.g4Deed('bags', 'Oskaloo'), 'arranged for Oskaloo’s luggage to go to the wrong country');
  for (const k of Object.keys(G.G4_TRICKS)) assert.ok(!/\btheir\b/.test(G.G4_TRICKS[k].p), k + ': the short phrase needs no owner');
});

const P = (id, en, npc) => ({ id, en, npc: !!npc, n: { name: id } });
test('drills and cheers add to the right team and event; cheers are capped; nothing before GAMES_V4', () => {
  const parts = [
    P('a', { t: 1, sk: { national: 100, chess: 50, athletics: 100 }, ch: [{ id: 'b', ev: 'song' }, { id: 'a', ev: 'song' }] }),
    P('b', { t: 2, ch: [{ id: 'f', ev: 'song' }, { id: 'zz', ev: 'song' }] }),
    P('c', { t: 3, ch: [{ id: 'f', ev: 'song' }, { id: 'b', ev: 'athletics' }] }),
    P('d', { t: 4, ch: [{ id: 'f', ev: 'song' }] }),
    P('e', { t: 5, ch: [{ id: 'f', ev: 'song' }] }),
    P('f', { t: 6 }),
    P('npc1', { sk: { national: 100 }, ch: [{ id: 'f', ev: 'national' }] }, true)
  ];
  assert.equal(G.g4Mods(V4 - 1, parts, parts[5], true), null);
  const X = G.g4Mods(V4, parts, parts[5], false);
  const a = G.g4ModOf(X, 'a', 'national');
  assert.equal(a.sk, 2);
  assert.equal(G.g4ModOf(X, 'a', 'chess').sk, 1);
  assert.equal(G.g4ModOf(X, 'a', 'athletics'), null, 'not this week’s event');
  assert.equal(G.g4ModOf(X, 'a', 'song'), null, 'nobody cheers for themselves');
  assert.equal(G.g4ModOf(X, 'b', 'song').ch, 1.5);
  assert.deepEqual(plain(G.g4ModOf(X, 'b', 'song').cf), ['a']);
  assert.equal(G.g4ModOf(X, 'b', 'athletics'), null);
  assert.equal(G.g4ModOf(X, 'zz', 'song'), null, 'a nation outside the Games gets nothing');
  const f = G.g4ModOf(X, 'f', 'song');
  assert.equal(f.ch, G.G4_CHEER_CAP, 'four cheers, capped at three points');
  assert.deepEqual(plain(f.cf), ['b', 'c', 'd', 'e']);
  assert.equal(f.v, 3);
  assert.equal(G.g4ModOf(X, 'f', 'national'), null, 'NPC records count for nothing');
  assert.equal(G.g4ModOf(X, 'npc1', 'national'), null);
});

test('dirty tricks count only once the Games are over; one in three is found out; they are capped', () => {
  const base = [P('t', { t: 100 }), P('h', { t: 1 })];
  /* trickster ids whose trick on t in the song works, and ones that are found out */
  const works = [], caught = [];
  for (let i = 0; i < 60 && (works.length < 3 || caught.length < 1); i++) {
    const id = 'x' + i, d = { id: 't', ev: 'song', k: 'band', t: 0 };
    (G.g4Caught(V4, id, d, base) ? caught : works).push(id);
  }
  assert.ok(works.length >= 3 && caught.length >= 1);
  let n = 0; for (let i = 0; i < 300; i++) if (G.g4Caught(V4, 'y' + i, { id: 't', ev: 'song', k: 'band' }, base)) n++;
  assert.ok(n > 60 && n < 140, `about one in three found out (${n} of 300)`);
  const one = [...base, P(works[0], { t: 7, dt: { id: 't', ev: 'song', k: 'band' } })];
  assert.equal(G.g4ModOf(G.g4Mods(V4, one, base[1], false), 't', 'song'), null, 'nobody sees a trick during the week');
  const done = G.g4Mods(V4, one, base[1], true), m = G.g4ModOf(done, 't', 'song');
  assert.equal(m.dt, -G.G4_TRICK_PTS);
  assert.deepEqual(plain(m.db), [{ id: works[0], k: 'band' }]);
  const three = [...base, ...works.slice(0, 3).map(id => P(id, { t: 7, dt: { id: 't', ev: 'song', k: 'map' } }))];
  assert.equal(G.g4ModOf(G.g4Mods(V4, three, base[1], true), 't', 'song').dt, -G.G4_TRICK_CAP, 'three tricks, capped at five points');
  const found = [...base, P(caught[0], { t: 7, dt: { id: 't', ev: 'song', k: 'band' } })];
  const F = G.g4Mods(V4, found, base[1], true);
  assert.equal(G.g4ModOf(F, 't', 'song'), null, 'a trick found out does the target no harm');
  assert.equal(G.g4ModOf(F, caught[0], 'song').cg, -G.G4_TRICK_FAIL, 'and costs the trickster');
  /* whether it is found out turns on the target's last entry */
  const later = [P('t', { t: 101 }), base[1]];
  const flips = Array.from({ length: 40 }, (_, i) => 'z' + i).some(id => G.g4Caught(V4, id, { id: 't', ev: 'song', k: 'band' }, base) !== G.g4Caught(V4, id, { id: 't', ev: 'song', k: 'band' }, later));
  assert.ok(flips, 'the target entering again changes the odds');
  const self = [...base, P('s', { t: 1, dt: { id: 's', ev: 'song', k: 'band' } }), P('o', { t: 1, dt: { id: 't', ev: 'athletics', k: 'band' } }), P('q', { t: 1, dt: { id: 'zz', ev: 'song', k: 'band' } })];
  const S = G.g4Mods(V4, self, base[1], true);
  assert.equal(G.g4ModOf(S, 's', 'song'), null, 'no trick on yourself');
  assert.equal(G.g4ModOf(S, 't', 'athletics'), null, 'nor in an event not held this week');
  assert.equal(G.g4ModOf(S, 'o', 'athletics'), null);
  assert.equal(G.g4ModOf(S, 'q', 'song'), null, 'nor on a nation outside the Games');
  assert.equal(G.g4ModOf(S, 't', 'song'), null);
});

test('the novelty: three drawn for each week, the vote cast before the week decides, a tie goes to the first', () => {
  const E = V4 + 1, sh = G.g4NovShort(E);
  assert.equal(sh.length, 3);
  assert.equal(new Set(sh).size, 3);
  assert.deepEqual(G.g4NovShort(E), sh, 'the same three every time');
  assert.ok(G.G4_NV_KEYS.some(k => !sh.includes(k)));
  const before = G.edStart(E) - 1000, vote = (id, k, t = before, npc = false) => ({ id, npc, n: { games: { vt: [{ e: E, k, t }] } } });
  G.setNats([]);
  assert.equal(G.g4Novelty(E), sh[0], 'no votes: the first drawn');
  assert.equal(G.g4Novelty(V4 - 1), null, 'none before GAMES_V4');
  G.setNats([vote('a', sh[2]), vote('b', sh[2]), vote('c', sh[1])]);
  assert.equal(G.g4Novelty(E), sh[2]);
  assert.deepEqual(plain(G.g4NovVotes(E).c), { [sh[0]]: 0, [sh[1]]: 1, [sh[2]]: 2 });
  G.setNats([vote('a', sh[2]), vote('c', sh[1])]);
  assert.equal(G.g4Novelty(E), sh[1], 'a tie goes to the first drawn');
  G.setNats([vote('a', sh[2], G.edStart(E)), vote('b', sh[2], G.edStart(E) + 5000), vote('n', sh[2], before, true), vote('c', sh[1])]);
  assert.equal(G.g4Novelty(E), sh[1], 'votes in the week itself and NPC votes do not count');
  const other = G.G4_NV_KEYS.find(k => !sh.includes(k));
  G.setNats([vote('a', other), vote('b', other)]);
  assert.equal(G.g4Novelty(E), sh[0], 'a vote for one not drawn does not count');
  G.setNats([]);
});

test('the wooden spoon: last of four or more, from GAMES_V4', () => {
  const rows = n => Array.from({ length: n }, (_, i) => ({ p: { id: 'n' + i }, v: 10 - i }));
  const R = { e: V4, evs: ['song', 'tug', 'chess'], res: { song: rows(4), tug: rows(3), chess: rows(6) } };
  assert.equal(G.g4Spoon(R, 'song').p.id, 'n3');
  assert.equal(G.g4Spoon(R, 'tug'), null, 'three teams: no spoon');
  assert.equal(G.g4Spoon(R, 'chess').p.id, 'n5');
  assert.equal(G.g4Spoon({ ...R, e: V4 - 1 }, 'song'), null);
  assert.deepEqual(plain(G.g4Spoons(R, 'n3')), ['song']);
  assert.deepEqual(plain(G.g4Spoons(R, 'n5')), ['chess']);
  assert.deepEqual(plain(G.g4Spoons(R, 'n0')), []);
});

const SRC = fs.readFileSync(new URL('../game/parts/js/2026-12-11-games-fun.js', import.meta.url), 'utf8');
const CSS = fs.readFileSync(new URL('../game/parts/css/2026-12-11-games-fun.css', import.meta.url), 'utf8');
test('the hooks into the Games are guarded, so the older code still runs alone', () => {
  assert.match(fn('gamesResults'), /typeof g4Mods==='function'\?g4Mods\(e,parts,host,past\):null/);
  assert.match(fn('gamesResults'), /typeof g4NovRes==='function'/);
  assert.match(fn('gamesEnter'), /typeof g4Keep==='function'/);
  assert.match(fn('claimGames'), /typeof g4Claim==='function'\)try\{g4Claim\(/);
  assert.match(fn('normGames'), /typeof g4EnClean==='function'/);
  assert.match(fn('normGames'), /typeof g4GamesClean==='function'/);
  assert.match(fn('gamesView'), /typeof g4SkillHTML==='function'/);
  assert.match(fn('gamesView'), /typeof g4NowHTML==='function'/);
  assert.match(fn('gamesCount'), /w==='sp'\|\|w==='nw'/);
  assert.match(SRC, /Improve your team’s skill<\/button>/, 'the button on every event');
  assert.match(SRC, /GAMES_KEEP\.push\(\['t-gallant','sp',3\],\['t-eccentric','nw',3\]\)/);
});

test('the drills look the part: a look for every event, the machine’s parts, and calm motion', () => {
  const look = vm.runInNewContext(SRC.slice(SRC.indexOf('const G4_LOOK='), SRC.indexOf('};', SRC.indexOf('const G4_LOOK=')) + 2) + ';G4_LOOK');
  const ico = SRC.slice(SRC.indexOf('const G4_ICO={'), SRC.indexOf('\n};', SRC.indexOf('const G4_ICO={')));
  for (const k of [...Object.keys(G.GAME_EVENTS), ...G.G4_NV_KEYS]) {
    assert.ok(look[k] && /^#[0-9A-F]{6}$/i.test(look[k][1]), k + ' has a colour');
    assert.ok(ico.includes('\n  ' + look[k][0] + ':'), k + ' has an icon (' + look[k][0] + ')');
  }
  const D = G.G4_DRILL.inventors;
  assert.equal(D.mach, 1, 'the Inventors’ Fair builds a machine');
  const partOf = vm.runInNewContext(line('const G4_PART_OF=') + ';G4_PART_OF');
  const parts = vm.runInNewContext(line('const G4_SLOTS=') + ';G4_SLOTS').map(s => s[0]);
  for (const w of [...D.good, ...D.bad]) assert.ok(partOf[w] && SRC.includes('\n  ' + partOf[w] + ':()=>'), w + ' is drawn');
  const want = {}; for (let i = 0; i < 10; i++) { const p = partOf[D.good[i % D.good.length]]; want[p] = (want[p] || 0) + 1; }
  const have = {}; for (const p of parts) have[p] = (have[p] || 0) + 1;
  assert.deepEqual(have, want, 'a place on the machine for every right part the run deals');
  assert.match(SRC, /const g4Calm=/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{[^}]*\.g4-ring-fg/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{[^}]*\.g4-slot\.on \.g4-sa/);
  assert.ok(!/\.g4-cw\{display:block/.test(CSS), 'the card word and the ceremony line keep their own classes');
});
