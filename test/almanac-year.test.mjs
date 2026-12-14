// The Almanac, round two, part 3 (15 Dec 2026; docs/almanac.md › Round two): a nation's Founding Day every year with its
// neighbours' greetings, holidays declared by edict, the nation's own month names, and the Past view of the last 30 days.
// These checks run the Founding Day's rules and the greeting on a stand-in for Firestore, the game's days, holidays,
// calendars and diary in a sandbox, the eight edicts' wording and laws, and keep the pieces wired. The greeting also runs
// on the emulator (test/civic.test.mjs, "Founding Day greetings").
//   node --test test/almanac-year.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { DAY, FD_GREET_MAX, fdAt, fdNear, fdGreetPut } from '../functions/almanac-core.js';
import { almEvents, isAlmEvOp } from '../functions/almanac-events.js';

const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
const F0 = Date.UTC(2026, 9, 20, 15, 30);   // founded 20 October 2026, 15:30 UTC

/* ── the server ── */
test('Founding Day: the day of the year it was founded, from its first birthday; 29 February keeps the 28th', () => {
  assert.equal(fdAt(F0, 2027), Date.UTC(2027, 9, 20));
  const leap = Date.UTC(2028, 1, 29, 9);
  assert.equal(fdAt(leap, 2029), Date.UTC(2029, 1, 28), 'a leap-day nation in an ordinary year');
  assert.equal(fdAt(leap, 2032), Date.UTC(2032, 1, 29));
  const day = Date.UTC(2027, 9, 20);
  assert.deepEqual(fdNear(F0, day + 6 * 3600000), { at: day, y: 1, yr: 2027 });
  assert.deepEqual(fdNear(F0, day - DAY / 2), { at: day, y: 1, yr: 2027 }, 'half a day early, for the time zones');
  assert.equal(fdNear(F0, day - DAY / 2 - 1), null);
  assert.deepEqual(fdNear(F0, day + DAY + DAY / 2 - 1), { at: day, y: 1, yr: 2027 }, 'and half a day late');
  assert.equal(fdNear(F0, day + DAY + DAY / 2), null);
  assert.equal(fdNear(F0, Date.UTC(2026, 9, 20, 18)), null, 'not on the day it was founded');
  assert.equal(fdNear(0, day), null); assert.equal(fdNear('x', day), null);
  assert.deepEqual(fdNear(Date.UTC(2026, 11, 31), Date.UTC(2028, 0, 1, 3)), { at: Date.UTC(2027, 11, 31), y: 1, yr: 2027 }, 'across New Year');
});

test('greetings: once from each nation each year, a new year starts afresh, at most 200', () => {
  let d = fdGreetPut(null, 2027, 'u1', '  Pavonia ', 5);
  assert.deepEqual(d, { y: 2027, g: [{ u: 'u1', nm: 'Pavonia', t: 5 }] });
  assert.match(fdGreetPut(d, 2027, 'u1', 'Pavonia', 6).err, /already/);
  d = fdGreetPut(d, 2027, 'u2', '', 7); assert.equal(d.g.length, 2); assert.equal(d.g[1].nm, 'A neighbour');
  assert.deepEqual(fdGreetPut(d, 2028, 'u1', 'Pavonia', 8).g, [{ u: 'u1', nm: 'Pavonia', t: 8 }], 'last year’s list is let go');
  const full = { y: 2027, g: Array.from({ length: FD_GREET_MAX }, (_, i) => ({ u: 'n' + i, nm: 'N', t: 1 })) };
  assert.match(fdGreetPut(full, 2027, 'u9', 'Late', 9).err, /full/);
});

function fakeDb() {
  const docs = new Map();
  const snap = path => ({ exists: docs.has(path), get: k => (docs.get(path) || {})[k], data: () => docs.get(path) });
  const tx = { get: async ref => snap(ref.path), set: (ref, v) => { docs.set(ref.path, plain(v)); } };
  return { docs, doc: path => ({ path }), runTransaction: fn => fn(tx) };
}
const refused = code => e => e && e.details && e.details.code === code;
test('the greeting: a nation of the same region, on its Founding Day, once; only that nation reads them', async () => {
  const db = fakeDb(), other = Date.now() - 100 * DAY;
  /* a year ago today (four years on a 29 February), so the test runs on any day */
  const d = new Date(), born = d.getUTCMonth() === 1 && d.getUTCDate() === 29 ? Date.UTC(d.getUTCFullYear() - 4, 1, 29, 12) : Date.UTC(d.getUTCFullYear() - 1, d.getUTCMonth(), d.getUTCDate(), 12);
  const nations = { a: { reg: 'meridian', name: 'Pavonia', founded: other }, b: { reg: 'meridian', name: 'Ostrel', founded: born }, c: { reg: 'meridian', name: 'Valdoria', founded: other }, far: { reg: 'saffron', name: 'Far', founded: other } };
  for (const [id, n] of Object.entries(nations)) db.docs.set('nations/' + id, n);
  const eligibility = async (tx, who) => ({ n: nations[who.uid] });
  const op = (uid, d) => almEvents(db, { uid }, d, { officersOf: async () => [], eligibility, nationOf: s => s.data() });
  assert.ok(isAlmEvOp('fdGreet'));
  const F = fdNear(born, Date.now());
  assert.ok(F, 'b was founded a year ago today');
  assert.deepEqual(await op('a', { op: 'fdGreet', to: 'bbbbbb' }).catch(e => e.details.code), 'alm_greet', 'no such nation');
  db.docs.set('nations/bbbbbb', nations.b);
  const r = await op('a', { op: 'fdGreet', to: 'bbbbbb' });
  assert.deepEqual(r, { ok: true, n: 1 });
  const kept = db.docs.get('almGreet/bbbbbb');
  assert.equal(kept.y, F.yr); assert.deepEqual(kept.g.map(x => [x.u, x.nm]), [['a', 'Pavonia']]);
  await assert.rejects(op('a', { op: 'fdGreet', to: 'bbbbbb' }), refused('alm_greet'), 'once a year');
  assert.equal((await op('c', { op: 'fdGreet', to: 'bbbbbb' })).n, 2);
  await assert.rejects(op('far', { op: 'fdGreet', to: 'bbbbbb' }), refused('alm_greet'), 'another region');
  db.docs.set('nations/cccccc', nations.c);
  await assert.rejects(op('a', { op: 'fdGreet', to: 'cccccc' }), refused('alm_greet'), 'not their Founding Day');
  db.docs.set('nations/aaaaaa', nations.a);
  await assert.rejects(op('aaaaaa', { op: 'fdGreet', to: 'aaaaaa' }), refused('alm_greet'), 'not oneself');
  await assert.rejects(op('a', { op: 'fdGreet', to: '<b>x</b>' }), refused('alm_greet'));
});

test('the server’s pieces are wired: the civic route, the rules', () => {
  const ev = src('functions/almanac-events.js');
  assert.match(ev, /const OPS = new Set\(\['rgEvent', 'rgEventGo', 'fdGreet'\]\);/, 'fdGreet goes where the region’s events go');
  assert.match(ev, /tx\.set\(ref, \{ y: r\.y, g: r\.g, t: now \}\);/);
  assert.match(src('functions/civic.js'), /if \(isAlmEvOp\(d\.op\)\) return almEvents\(/);
  const rules = src('firestore.rules');
  assert.match(rules, /match \/almGreet\/\{uid\} \{ allow read: if isSelf\(uid\); allow write: if false; \}/, 'only the nation greeted reads them');
  assert.match(src('firestore.forbidden.rules'), /almGreet/, 'the wall is made again from the rules');
});

/* ── the game ── */
const game = gameSource();
const PART = game.slice(game.indexOf('/* ───────── The Almanac, round two, part 3'), game.indexOf('/* ───────── eight edicts: six holidays and the calendar'));
const EDICTS = game.slice(game.indexOf('/* ───────── eight edicts: six holidays and the calendar'), game.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)'));
function fn(name, from = PART) {
  const start = from.indexOf('function ' + name + '('); assert.ok(start >= 0, name);
  let i = from.indexOf('{', start), depth = 0;
  for (; i < from.length; i++) { if (from[i] === '{') depth++; else if (from[i] === '}' && --depth === 0) break; }
  return from.slice(start, i + 1);
}
const line = re => { const m = re.exec(PART); assert.ok(m, String(re)); return m[0]; };
function sandbox(extra = '') {
  const ctx = vm.createContext({});
  vm.runInContext(`const DAY=86400000,ALM_MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
    const POLICIES={},POLICY_CONFLICTS=[],COMMIT_HOOKS=[],NORM_HOOKS=[];
    function list(a){a=a.filter(Boolean);if(a.length<2)return a[0]||'';if(a.length===2)return a[0]+' and '+a[1];return a.slice(0,-1).join(', ')+', and '+a[a.length-1];}
    function decisions(n){return n.dec||0;}function almDk(t){const d=new Date(t);return d.getFullYear()*10000+d.getMonth()*100+d.getDate();}
    ${line(/const FD_MOOD=[^\n]+/)}
    ${line(/const HOLIDAYS=\[[\s\S]+?\];/)}
    ${line(/const CAL_SETS=\{[\s\S]+?\n  calOwn:\[[^\n]+/)}
    ${line(/for\(const H of HOLIDAYS\)POLICIES\[H\.k\][^\n]+/)}
    ${line(/POLICIES\.calFasti=[^\n]+/)}${line(/POLICIES\.calFarm=[^\n]+/)}${line(/POLICIES\.calOwn=[^\n]+/)}
    ${line(/for\(const \[a,b\] of \[\['calFasti'[^\n]+/)}
    ${line(/const alyLeap=[^\n]+/)}
    ${fn('fdAt')}${fn('fdNext')}${fn('fdNear')}${fn('fdWin')}${fn('hlNext')}${fn('nhNext')}
    ${line(/const HL_MEMO=[^\n]+/)}${fn('hlToday')}
    ${fn('calOf')}${line(/const calClean=[^\n]+/)}${fn('calNames')}
    ${line(/COMMIT_HOOKS\.push\(\(n,old,now\)=>\{\n  if\(!n\|\|n\.npc\|\|!old\|\|old\.npc\)return \[\];\n  const e=Math\.max[\s\S]+?\n\}\);/)}
    ${line(/NORM_HOOKS\.push\(\(n,d\)=>\{const a=d&&Array\.isArray\(d\.ald\)[\s\S]+?\}\);/)}
    ${extra}
    this.G={FD_MOOD,HL_MOOD,HL_MOOD_MAX,HOLIDAYS,CAL_SETS,POLICIES,POLICY_CONFLICTS,COMMIT_HOOKS,NORM_HOOKS,fdAt,fdNext,fdNear,fdWin,hlNext,nhNext,hlToday,calOf,calNames,almDk,X:typeof X==='undefined'?null:X};`, ctx);
  return ctx.G;
}

test('the game reckons the Founding Day as the server does, every day of four years', () => {
  const G = sandbox();
  for (let t = Date.UTC(2026, 0, 1, 7); t < Date.UTC(2030, 0, 1); t += DAY) for (const y of [2027, 2028, 2029, 2031, 2032]) assert.equal(G.fdAt(t, y), fdAt(t, y));
  const day = Date.UTC(2027, 9, 20);
  for (const now of [day - DAY / 2, day, day + DAY + DAY / 2 - 1, day + DAY + DAY / 2, Date.UTC(2027, 3, 1)]) assert.deepEqual(plain(G.fdNear(F0, now)), plain(fdNear(F0, now)));
  assert.deepEqual(plain(G.fdNext(F0, Date.UTC(2026, 11, 15))), { at: day, y: 1, yr: 2027 }, 'before the first birthday: the first one');
  assert.deepEqual(plain(G.fdNext(F0, day + 5 * 3600000)), { at: day, y: 1, yr: 2027 }, 'on the day itself: today');
  assert.deepEqual(plain(G.fdNext(F0, day + DAY)), { at: Date.UTC(2028, 9, 20), y: 2, yr: 2028 });
  assert.equal(G.fdNext(0, day), null);
  assert.deepEqual(plain(G.fdWin(F0, day + 2 * DAY)), { at: day, yr: 2027 }, 'greetings are read up to three days after');
  assert.equal(G.fdWin(F0, day + 3 * DAY), null);
});

test('holidays: six laws on fixed days; the Founding Day gives 5, a holiday 3, at most 8 in a day', () => {
  const G = sandbox();
  assert.deepEqual(plain(G.HOLIDAYS.map(H => [H.k, H.n, H.m + 1, H.d])), [['holPaper', 'Paperwork Day', 3, 2], ['holKite', 'Kite Day', 4, 15], ['holMidsummer', 'Midsummer Day', 6, 21],
    ['holBridge', 'Bridge Day', 8, 12], ['holHarvest', 'Harvest Day', 9, 23], ['holLantern', 'Lantern Night', 12, 21]]);
  for (const H of G.HOLIDAYS) assert.match(G.POLICIES[H.k][1], new RegExp(`^A national holiday on ${H.d} [A-Z][a-z]+: the mood of every city is up 3`));
  assert.deepEqual([G.FD_MOOD, G.HL_MOOD, G.HL_MOOD_MAX], [5, 3, 8]);
  const n = { founded: Date.UTC(2025, 11, 21, 10), policies: { holLantern: true } };
  assert.deepEqual(plain(G.hlToday(n, Date.UTC(2026, 11, 21, 0, 1))), { v: 8, w: 'Founding Day and Lantern Night' }, 'both on one day, capped');
  assert.deepEqual(plain(G.hlToday({ founded: n.founded, policies: {} }, Date.UTC(2026, 11, 21, 23, 59))), { v: 5, w: 'Founding Day' });
  assert.equal(G.hlToday({ founded: n.founded, policies: {} }, Date.UTC(2026, 11, 22)), null, 'over at midnight UTC');
  assert.equal(G.hlToday({ founded: Date.UTC(2026, 11, 21, 3), policies: {} }, Date.UTC(2026, 11, 21, 12)), null, 'not on the day of its founding');
  assert.deepEqual(plain(G.hlToday({ founded: 0, policies: { holKite: true } }, Date.UTC(2027, 3, 15, 8))), { v: 3, w: 'Kite Day' });
  assert.equal(G.hlToday({ npc: true, founded: n.founded, policies: { holLantern: true } }, Date.UTC(2026, 11, 21, 8)), null, 'not for a computer nation');
  assert.equal(G.hlNext(G.HOLIDAYS[5], Date.UTC(2026, 11, 21, 23)), Date.UTC(2026, 11, 21), 'today’s holiday');
  assert.equal(G.hlNext(G.HOLIDAYS[5], Date.UTC(2026, 11, 22)), Date.UTC(2027, 11, 21));
  assert.equal(G.nhNext('02-29', Date.UTC(2027, 0, 5)), Date.UTC(2027, 1, 28), 'Customise’s holiday on the 29th, in an ordinary year');
  assert.equal(G.nhNext('bad', 1), 0);
});

test('a city’s mood: the day’s boost for each city the nation founded and holds, none for one it took, none for a computer’s', () => {
  const G = sandbox(`let cxMood=function(ct,now){return {v:60,parts:[[5,'Seat of government']]};};const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    ${line(/cxMood=\(f=>function\(ct,now\)\{[\s\S]+?\}\)\(cxMood\);/)}
    const X=cxMood;`);
  const n = { founded: Date.UTC(2025, 11, 21, 10), policies: { holLantern: true } }, day = Date.UTC(2026, 11, 21, 8);
  const T = (npc = false) => ({ owner: { 3: 0 }, list: [{ n, npc }, { n: {}, npc: false }], byId: { me: 0, other: 1 } });
  let m = G.X({ c: 3, fid: 'me', tT: T() }, day);
  assert.equal(m.v, 68); assert.deepEqual(plain(m.parts.at(-1)), [8, 'Founding Day and Lantern Night']);
  assert.equal(G.X({ c: 3, fid: 'other', tT: T() }, day).v, 60, 'a city taken from another nation');
  assert.equal(G.X({ c: 3, fid: 'npc-x', npc: true, tT: T() }, day).v, 68, 'a city of the land’s own people it holds');
  assert.equal(G.X({ c: 3, fid: 'me', tT: T(true) }, day).v, 60, 'not for a computer nation');
  assert.equal(G.X({ c: 3, fid: 'me', tT: T() }, day + 3 * DAY).v, 60, 'an ordinary day');
  assert.equal(G.X({ c: 3, fid: 'me' }, day).v, 60, 'a city with no map');
});

test('calendars: Roman, the farmers’, or the nation’s own names (the Roman name where a box is empty); one at a time', () => {
  const G = sandbox();
  assert.equal(G.calNames({ policies: {} }), null);
  assert.equal(G.calNames({ policies: { calFasti: true } })[0], 'Ianuarius');
  assert.equal(G.calNames({ policies: { calFarm: true } })[11], 'Hearthmonth');
  const mn = ['Snowfall', '', '<b>Mud</b>', 'x'.repeat(40), '', '', '', '', '', '', '', ''];
  const own = G.calNames({ policies: { calOwn: true }, cz: { sy: { mn } } });
  assert.deepEqual(plain(own.slice(0, 4)), ['Snowfall', 'Februarius', 'bMud/b', 'x'.repeat(16)]);
  assert.equal(G.calNames({ policies: { calOwn: true }, cz: { sy: { mn: ['too', 'few'] } } })[0], 'Ianuarius');
  assert.deepEqual(plain(G.POLICY_CONFLICTS), [['calFasti', 'calFarm'], ['calFasti', 'calOwn'], ['calFarm', 'calOwn']], 'enacting one calendar ends the other');
  for (const k of ['calFasti', 'calFarm', 'calOwn']) assert.ok(G.POLICIES[k][0] && G.POLICIES[k][1]);
});

test('the diary: each save counts the edicts and crises decided that day, the last 31 days kept, cleaned on load', () => {
  const G = sandbox(), hook = G.COMMIT_HOOKS[0], now = new Date(2026, 11, 15, 10).getTime(), k = G.almDk(now);
  const n = { dec: 12, crd: 3 };
  assert.deepEqual(plain(hook(n, { dec: 10, crd: 2 }, now)), []);
  assert.deepEqual(plain(n.ald), [[k, 2, 1]]);
  hook(n, { dec: 11, crd: 3 }, now + 3600000); assert.deepEqual(plain(n.ald), [[k, 3, 1]], 'the same day adds up');
  const m = { dec: 5, crd: 0, ald: Array.from({ length: 31 }, (_, i) => [20260900 + i, 1, 0]) };
  hook(m, { dec: 4, crd: 0 }, now); assert.equal(m.ald.length, 31); assert.deepEqual(plain(m.ald[0]), [k, 1, 0]);
  const q = { dec: 5 }; hook(q, { dec: 5 }, now); assert.equal(q.ald, undefined, 'a save that decides nothing writes nothing');
  hook({ npc: true, dec: 9 }, { dec: 1 }, now);
  const out = {}; G.NORM_HOOKS[0](out, { ald: [[k, 2, 1], [k, -1, 0], 'x', [1, 1, 1], [k, 2, 1, 4]] }); assert.deepEqual(plain(out.ald), [[k, 2, 1]]);
});

test('the eight edicts: unique ids, a law for each holiday, the calendar’s three, each offered while it is not in force', () => {
  const ctx = vm.createContext({});
  vm.runInContext(EDICTS.replace(/^\/\*[\s\S]*?\*\/\n/, '') + ';this.L=ALY_ISSUES;', ctx);
  const L = ctx.L, STAT = JSON.parse(game.match(/const STAT_KEYS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  assert.deepEqual(plain(L.map(is => is.id)), ['aly-paper', 'aly-kite', 'aly-midsummer', 'aly-bridge', 'aly-harvest', 'aly-lantern', 'aly-cal', 'aly-cal-back']);
  const keys = { 'aly-paper': 'holPaper', 'aly-kite': 'holKite', 'aly-midsummer': 'holMidsummer', 'aly-bridge': 'holBridge', 'aly-harvest': 'holHarvest', 'aly-lantern': 'holLantern' };
  for (const [id, k] of Object.entries(keys)) {
    const is = L.find(x => x.id === id);
    assert.deepEqual(plain(is.o.map(o => o.e.p || null)), [{ [k]: 1 }, { [k]: 1 }, null], id + ': two ways to have it, one not');
    assert.equal(is.req({ policies: {} }), true); assert.equal(is.req({ policies: { [k]: true } }), false, id + ' comes no more once in force');
  }
  const cal = L.find(x => x.id === 'aly-cal'), back = L.find(x => x.id === 'aly-cal-back');
  assert.deepEqual(plain(cal.o.map(o => o.e.p ? Object.keys(o.e.p)[0] : '')), ['calFasti', 'calFarm', 'calOwn', '']);
  assert.equal(cal.req({ policies: { calFarm: true } }), false); assert.equal(back.req({ policies: {} }), false); assert.equal(back.req({ policies: { calOwn: true } }), true);
  assert.deepEqual(plain(back.o[0].e.p), { calFasti: 0, calFarm: 0, calOwn: 0 });
  for (const is of L) {
    assert.ok(!is.fo && typeof is.req === 'function', is.id + ' is drawn at random, when it fits');
    assert.match(is.q, /^[A-Z]/); assert.ok(!/['"]/.test(is.q + is.t), is.id + ': typographic quotes');
    for (const o of is.o) {
      assert.match(o.t, /^“[^”]+,?” (says|suggests) [^.]+[.”]/, is.id + ': a speaker for every answer');
      assert.ok(!/['"]/.test(o.t + o.fx), is.id + ': typographic quotes'); assert.match(o.fx, /^[a-z0-9{]/, is.id + ': fx reads on from “Following new legislation,”');
      for (const [k, v] of Object.entries(o.e)) if (k !== 'p') { assert.ok(STAT.includes(k), is.id + ' ' + k); assert.ok(Math.abs(v) <= 2, is.id + ': small effects'); }
    }
  }
  assert.match(game, /for\(const is of ALY_ISSUES\)\{ISSUES\.push\(is\);is\.no=ISSUES\.length;ISSUE_BY_ID\[is\.id\]=is;is\.nbx=false;is\.nr=true;if\(!is\.fo\)ISSUES_RANDOM\.push\(is\);\}/, 'numbered after every older edict, and kept out of the computer nations’ replays');
  assert.match(src('scripts/split-content.mjs'), /'ALY_ISSUES'/, 'their texts go to the content file');
});

test('the game’s pieces are wired: the mood, the rows, the greeting, the calendar, the Past view, the private diary', () => {
  assert.match(PART, /cxMood=\(f=>function\(ct,now\)\{[\s\S]{0,300}if\(x&&!x\.npc&&\(ct\.npc\|\|T\.byId\[ct\.fid\]===hi\)\)H=hlToday\(x\.n,now\|\|Date\.now\(\)\);/, 'every city it founded and holds, as the parade');
  assert.match(PART, /ALM_KINDS\.push\(\['hol',[^\]]+,'nation',1\]\)/);
  assert.match(PART, /rgcCivic\(\{op:'fdGreet',to:id\}\)/);
  assert.match(PART, /S\.db\.doc\('almGreet\/'\+myId\(\)\)\.get\(\)/, 'read once, no listener');
  assert.ok(!/almGreet[^\n]*onSnapshot/.test(PART));
  assert.match(PART, /ev:1,fdn:\{/, 'a neighbour’s day stays out of the Next up cards, the strips and the calendar feed');
  assert.match(PART, /czCleanSym=\(f=>function\(s\)\{/, 'the own names are kept with the national symbols');
  assert.match(PART, /czSymDraft=\(f=>function\(\)\{/, 'and Customise’s own form does not drop them');
  const base = src('game/parts/js/2026-12-14-almanac.js');
  assert.match(base, /ALM\.v==='past'\?almPast\(n,now\):almAgenda\(vis,now\)/);
  assert.match(base, /data-v="past" aria-pressed="\$\{ALM\.v==='past'\}">Past<\/button>/);
  assert.match(base, /\$\{almMonOwn\(x\.at\)\}/, 'the own month beside a day');
  assert.match(src('src/shim.js'), /NX_KEYS\.ald = 1;/, 'the diary is the player’s own business');
  assert.match(PART, /\$\{d0>almDk\(from\)\?`<p class="hint alm-phint">/, 'the Past’s note on the diary goes once the diary covers all 30 days');
  assert.match(game, /2026-12-15-almanac-year|The Almanac, round two, part 3/);
});
