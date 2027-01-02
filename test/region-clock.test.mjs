// The Forbidden Reach, part 0 PR 9a (docs/forbidden-reach.md > "9. The region clock"): the clock itself.
//
//   - a region's rate is read from its own id and from nothing else, so every one of the 45 real regions keeps real
//     time whatever the gate's switch says, and only the Reach runs at FR_SPEED;
//   - four times as fast: a week of the Reach passes in 42 hours, a siege of a day in six, a building of eight hours
//     in two, and the two helpers are each other's inverse;
//   - every stamp stays real time: what a region changes is the waiting, so a span is asked for in real milliseconds
//     (regionMs, callerMs on the server, regMs in the game) before it is compared with the clock;
//   - the game's own copy of the clock (game/edictum.html, the Reach's section) answers exactly as the server's;
//   - the waits the referee keeps for a siege are spans of the region's own time (functions/index.js);
//   - test/region-clock.json lists every raw read of the wall clock still feeding a timer, by file, and the list can
//     only shrink: PRs 9b and 9c take the game's timers over.
//
// PR 9b adds the game's own three: a work's length, the edict desk's pace and the days growth counts.
// PR 9c adds research, the Moon programme with its outposts, and the gold towns.
//
// The Reach's sieges are run through the referee on the emulators in test/forbidden-clock.test.mjs, and the desk's
// pace in a real test session in test/forbidden-enter-e2e.mjs.
// Run with: node --test test/region-clock.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FR_SPEED, FR_CLOCK, FR_REGION, regionSpeed, regionNow, regionMs, callerMs, callerNow } from '../functions/forbidden.js';
import { SIEGE_MS, siegeReady, csgReady, csgLive, CSG_HOLD } from '../functions/war-rules.js';
import { bqMinMs, BQ_QUICK_MS } from '../functions/build-rules.js';
import { rsSettle, rsHours, rsEnc, rsRateMax } from '../functions/research-rules.js';
import { asCaller } from '../functions/db.js';
import { gameSource } from '../game/source.mjs';

/* test/region-clock.json names the game as game/edictum.html: it is joined from its parts (game/source.mjs) */
const read = p => (p === 'game/edictum.html' ? gameSource() : readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const game = gameSource();
const REAL = JSON.parse(read('test/region-ids.json')).regions;
const LIST = JSON.parse(read('test/region-clock.json'));
const HOUR = 3600000, DAY = 86400000, T = Date.UTC(2027, 2, 14, 9, 30);

test('a region keeps real time unless it is the Forbidden Reach, whatever the gate says', () => {
  assert.equal(REAL.length, 45, 'the real world has 45 regions');
  assert.ok(!REAL.includes(FR_REGION), 'and the Reach is none of them');
  for (const reg of REAL) {
    assert.equal(regionSpeed(reg), 1, reg + ' runs at real time');
    assert.equal(regionNow(reg, T), T, reg + ' reads the real clock');
    assert.equal(regionMs(reg, 8 * HOUR), 8 * HOUR, 'eight hours in ' + reg + ' take eight hours');
  }
  /* an id of no region at all, and one that merely begins like the Reach's, are real time too */
  for (const reg of ['', 'forbidden2', 'Forbidden', 'meridian2', undefined, null]) assert.equal(regionNow(reg, T), T, String(reg));
  /* the gate's switch (the Reach open to everyone, functions/ca-gate.js) cannot move a clock: the rate is read from
     the region's id, and the three helpers name nothing else */
  const src = read('functions/forbidden.js');
  const clock = src.slice(src.indexOf('export const FR_SPEED'), src.indexOf('export const callerMs'));
  assert.ok(clock.length > 100 && clock.length < 1200, 'the clock is these few lines');
  for (const word of ['caOpen', 'caParts', 'regionStatus', 'frShut', 'FR_SHUT', 'getFirestore', 'await'])
    assert.ok(!clock.includes(word), 'the clock reads no ' + word);
});

test('the Forbidden Reach runs four times as fast: a week of it passes in 42 hours', () => {
  assert.equal(FR_SPEED, 4);
  assert.equal(regionSpeed(FR_REGION), 4);
  assert.equal(regionMs(FR_REGION, 7 * DAY), 42 * HOUR, 'a week in 42 hours');
  assert.equal(regionMs(FR_REGION, DAY) / HOUR, 6, 'a siege of a day in six hours');
  assert.equal(regionMs(FR_REGION, 8 * HOUR) / HOUR, 2, 'a building of eight hours in two');
  /* the clock left real time at FR_CLOCK and has run four times as fast since */
  assert.equal(regionNow(FR_REGION, FR_CLOCK), FR_CLOCK, 'at FR_CLOCK the two clocks agree');
  assert.equal(regionNow(FR_REGION, FR_CLOCK + DAY) - FR_CLOCK, 4 * DAY, 'a real day is four of the Reach\'s');
  assert.ok(regionNow(FR_REGION) - Date.now() > 2 * DAY, 'and by now it is days ahead of real time');
  /* each helper undoes the other: a span of the region's own time is what passes in the real time it takes */
  for (const span of [60000, 30 * 60000, 2.5 * HOUR, 8 * HOUR, DAY, 7 * DAY])
    assert.equal(regionNow(FR_REGION, T + regionMs(FR_REGION, span)) - regionNow(FR_REGION, T), span, span + 'ms');
});

test('the server\'s own timers take their spans from the caller\'s world', async () => {
  const test1 = { uid: 'u1', token: { frt: 'holder1' } }, real = { uid: 'u2', token: {} };
  assert.equal(await asCaller(real, () => callerMs(DAY)), DAY, 'a real caller waits a real day');
  assert.equal(await asCaller(test1, () => callerMs(DAY)), 6 * HOUR, 'a test account six hours');
  assert.equal(callerMs(DAY), DAY, 'and a call with no caller at all is real time');
  assert.equal(await asCaller(real, () => callerNow(T)), T, 'the clock likewise');
  assert.equal(await asCaller(test1, () => callerNow(T)), regionNow(FR_REGION, T), 'a test account keeps the Reach\'s');
  /* the war rules take the span, and leave every stamp alone: a siege stamped now stands ready a quarter as soon */
  const span = ms => regionMs(FR_REGION, ms), siege = { t: T, st: 'on', ms: 30 * 60000 };
  assert.equal(siegeReady(siege) - T, SIEGE_MS, 'a real region: a day');
  assert.equal(siegeReady(siege, span) - T, 6 * HOUR, 'the Reach: six hours');
  assert.equal(csgReady(siege) - T, 30 * 60000, 'a city siege of half an hour');
  assert.equal(csgReady(siege, span) - T, 7.5 * 60000, 'seven and a half minutes in the Reach');
  assert.equal(csgLive(siege, T + 30 * 60000 + CSG_HOLD, span), false, 'and its hold is a quarter too');
  assert.equal(csgLive(siege, T + 30 * 60000 + CSG_HOLD), true);
  /* and the build queue's floor, the least a new waiting work may take, is a span of that same world's time, so the
     game's own quarter lengths are not held short of it (part 0, PR 9b) */
  const work = { w: 'b', k: 'market' };
  assert.equal(bqMinMs(work, false, span) * FR_SPEED, bqMinMs(work, false), 'a quarter of the floor in the Reach');
  assert.equal(await asCaller(test1, () => bqMinMs(work, false, callerMs)), bqMinMs(work, false) / FR_SPEED, 'asked as a test account');
  assert.equal(await asCaller(real, () => bqMinMs(work, false, callerMs)), bqMinMs(work, false), 'and whole for a real one');
  assert.equal(bqMinMs(work, true, span), Math.round(BQ_QUICK_MS / FR_SPEED), 'one of the first three buildings with it');
  assert.match(read('functions/civic.js'), /BQ_BASE, callerMs\)/, 'the save asks the queue with the caller\'s own span');
});

test('the game keeps the server\'s clock, to the number', () => {
  const at = game.indexOf('const FR_SPEED=');
  assert.ok(at > 0, 'the game has the clock');
  const line = game.slice(at, game.indexOf('\n', at));
  assert.equal(line, 'const FR_SPEED=' + FR_SPEED + ',FR_CLOCK=Date.UTC(2026,11,8);', 'the same two numbers: ' + line);
  assert.equal(FR_CLOCK, Date.UTC(2026, 11, 8));
  /* the game's three, run as the page runs them, against the server's */
  const cut = name => {
    const i = game.indexOf('\nfunction ' + name + '(');
    assert.ok(i > 0, name + ' is in the game');
    let j = game.indexOf('{', i), depth = 0;
    for (; j < game.length; j++) { const ch = game[j]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
    return game.slice(i + 1, j + 1);
  };
  const made = new Function('REGION_FR', 'FR_SPEED', 'FR_CLOCK',
    cut('regionSpeed') + cut('regionNow') + cut('regionMs') + 'return {regionSpeed,regionNow,regionMs};')({ id: FR_REGION }, FR_SPEED, FR_CLOCK);
  for (const reg of [...REAL, FR_REGION, '', 'forbidden2']) {
    assert.equal(made.regionSpeed(reg), regionSpeed(reg), 'regionSpeed ' + reg);
    assert.equal(made.regionNow(reg, T), regionNow(reg, T), 'regionNow ' + reg);
    for (const ms of [60000, 2.5 * HOUR, DAY]) assert.equal(made.regionMs(reg, ms), regionMs(reg, ms), 'regionMs ' + reg);
  }
});

test('the waits the referee keeps are spans of the region\'s own time', () => {
  const src = read('functions/index.js');
  assert.match(src, /import \{ worldRegions, fadeHoldOf, callerMs \} from '\.\/forbidden\.js';/);
  assert.equal(src.match(/callerMs/g).length, 12, 'the import, and every wait a siege keeps');
  /* the stamps stay real time, as every stamp in both databases is */
  assert.match(src, /const id = `\$\{uid\}_\$\{d\}_\$\{now\}`, doc = \{ reg: myReg, a: uid, d, c, t: now,/, 'a siege');
  assert.match(src, /const doc = \{ reg: myReg, a: uid, d, c, t: now, ms: csgMs\(p\),/, 'a city siege');
  assert.doesNotMatch(src, /t: rnow|callerNow/, 'nothing is stamped on a region clock');
  /* and every wait read against them is asked for in real milliseconds */
  assert.match(src, /now >= siegeReady\(x, callerMs\) && siegeStands\(x, now, callerMs\)/, 'the final assault');
  assert.match(src, /csgLive\(x, now, callerMs\) && now >= csgReady\(x, callerMs\)/, 'the assault on a city');
  assert.match(src, /ed: siegeDefence\(them, c, now, callerMs\)/, 'the economic defence built in the region\'s own hours');
  /* the fade is the real world's own clock, and nothing in the Reach fades at all (PR 8b) */
  assert.match(src, /if \(!npc && fadeOff\(foe, holdFoe, Date\.now\(\)\)\) return \{ ok: false, why: 'fade' \};/);
  /* the game reads the same sieges and scales the same waits, through its own region (regMs) */
  assert.match(game, /function wrSiegeReady\(s\)\{return Math\.max\(\(s\.t\|\|0\)\+regMs\(SIEGE_MS/);
  assert.match(game, /function csgDone\(s\)\{return \(\+\(s&&s\.t\)\|\|0\)\+regMs\(/); assert.match(game, /function csgReady\(s\)\{return Math\.max\(csgDone\(s\),/);
  assert.match(game, /function csgLive\(s,now\)\{return !!s&&s\.st==='on'&&now<=csgDone\(s\)\+regMs\(CSG_HOLD\);\}/);
  assert.match(game, /function regMs\(ms\)\{return regionMs\(REG&&REG\.id,ms\);\}/, 'the tab\'s own region');
});

/* ── PR 9b: the game's own three ── */
test('the game\'s growth counts the region\'s own days: six real hours are a day in the Reach', () => {
  /* the clock, and the two lines the growth clock is kept by, run as the page runs them */
  const cut = (a, b) => { const i = game.indexOf(a); assert.ok(i > 0, a); const j = game.indexOf(b, i); assert.ok(j > i, b); return game.slice(i, j); };
  const code = cut('const FR_SPEED=', '/* the region this tab') + cut('function regMs(ms)', '/* the page each side')
    + cut('function gcFrom(n)', 'function pdNow')
    + 'return {gcDays,gcFrom,regMs,regNow,setReg:r=>{REG={id:r};}};';
  const made = new Function('REGION_FR', 'DAY', 'GC_EPOCH', 'let REG={id:"meridian"};' + code)({ id: FR_REGION }, DAY, Date.UTC(2026, 9, 1));
  const founded = T - 6 * HOUR, n = { founded };
  assert.equal(made.gcDays(n, T), 0.25, 'a real region: six hours are a quarter of a day');
  made.setReg(FR_REGION);
  assert.equal(made.gcDays(n, T), 1, 'the Reach: six hours of growing are a day of it');
  assert.equal(made.gcDays({ founded, gcAt: T - 3 * HOUR }, T), 0.5, 'and it counts from where the clock was left');
  assert.equal(made.gcDays({ npc: 1 }, T), (T - Date.UTC(2026, 9, 1)) / DAY, 'a computer nation grows with the world, whose age is real');
  /* and a span of the region's own time, which is what every work's length is */
  assert.equal(made.regMs(8 * HOUR), 2 * HOUR, 'a building of eight hours takes two');
  made.setReg('meridian');
  assert.equal(made.regMs(8 * HOUR), 8 * HOUR, 'and eight anywhere real');
});

test('the game\'s works, desk and roads ask their region for every length', () => {
  /* each site that writes a length: PR 9b's work, listed so it cannot quietly go back to the wall clock */
  for (const re of [
    /c\.b\.push\(\{k:key,s:now,d:now\+regMs\(ms\),p:cost,\.\.\.\(gold\?/,                       // a city building
    /c\.b\.push\(\{k:key,s,d:s\+regMs\(ms\),p:cost\}\)/,                           // and one joining the queue
    /n\.buw=\{k,u:L\+1,s:now,d:now\+regMs\(h\*3600e3\),p:cost\}/,                     // the bureau
    /n\.xuw=\{k,u:L\+1,s:now,d:now\+regMs\(h\*3600e3\),p:cost\}/,                     // the outfitters
    /b\.wu=\{l:to,s:now,d:now\+regMs\(q\.hours\*3600000\),c:q\.cost\}/,              // a wall
    /b\.eu=\{l:to,s:now,d:now\+regMs\(q\.hours\*3600e3\),p:q\.cost\}/,               // economic defence
    /cxUgPut\(b,\{ug:to-1,uu:\{u:to,s:now,d:now\+regMs\(q\.hours\*3600e3\),p:q\.cost,/, // an upgrade
    /c\[k\+'Work'\]=\{l:lv\+1,s:now,d:now\+regMs\(CX_PROTECT_HOURS\[lv\+1\]\*3600000\)\}/,  // protection
    /\.concat\(\{c,r:REG\.id,s:now,d:now\+regMs\(ms\)\}\)/,                          // a bridge
    /q=cxUpQuote\(n,ct,k,u,tier\),ms=regMs\(q\.hours\*3600e3\)/,                        // the queue's own blocks
    /q=cxWallQuote\(n,ct,l\),ms=regMs\(q\.hours\*3600e3\)/,
    /const f=regMs\(n\.freq\*60000\),away=awayOn\(n,now\)/,                             // the desk's pace
    /Math\.max\(0,f-regMs\(EDICT_NEXT\*60000\)\)/,                                      // and its head start
    /awayAdd\(v,v\.issueClock,regMs\(\(v\.freq\|\|FREQ_DEF\)\*60000\)\)/,          // what the page says is coming
    /L\.push\(\{k,nm,c,t:now,d:now\+regMs\(EDW_OPEN\)\}\)/,                           // a works an edict opened
  ]) assert.match(game, re, String(re));
  assert.equal((game.match(/d:now\+regMs\(p\.ms\)/g) || []).length, 6, 'every road, rail and crossing laid or planned');
  /* the save permit's own allowance follows the same clock, so a test session's growth is not refused */
  assert.match(read('functions/civic.js'), /const days = Math\.max\(0, \(callerNow\(now\) - callerNow\(at\)\) \/ DAY\);/);
  assert.match(read('functions/civic.js'), /import \{ frCredit, callerNow, callerMs \} from '\.\/forbidden\.js';/);
});

/* ── PR 9c: research, the Moon and gold ── */
test('the server\'s research permit measures a study and its credits in the caller\'s own region', async () => {
  const T0 = Date.UTC(2026, 10, 22, 12), IX = 40, full = rsHours(IX) * 3600000, bits = new Uint8Array(45);
  assert.ok(full > 0, 'a technology with a study to it');
  const rec = (q, o = {}) => ({ founded: T0 - 30 * DAY, s: { sci: 50 }, nrp: { v: 1, a: T0 - 9 * DAY, i: T0 - 8 * DAY, ra: T0 - DAY, re: 200, rs: 90, l: 9, st: 5, k: rsEnc(bits), q, ap: [], gr: 'f', ...o } });
  const at = T0 - 1000, held = [[IX, at, at + full, 90, 0]], asked = () => rec([[IX, at, at + Math.round(full / FR_SPEED), 90, 0]]);
  const fr = { uid: 'u1', token: { frt: 'holder1' } }, now = T0;
  /* a study in hand, asked to finish in a quarter of its hours: too quick for a real region */
  const real = asked();
  const k1 = rsSettle(real, rec(held), now, T0 - DAY);
  assert.equal(k1.ok, false, 'a real region holds a study to half its hours at least');
  assert.equal(real.nrp.q[0][2], at + full * 0.5, 'and puts its end back');
  /* the same save from a test session in the Reach, where those hours are the region's own */
  const inFr = asked();
  const k2 = await asCaller(fr, () => rsSettle(inFr, rec(held), now, T0 - DAY, callerMs, callerNow));
  assert.equal(k2.ok, true, 'the Reach takes it as it is');
  assert.equal(inFr.nrp.q[0][2], at + Math.round(full / FR_SPEED), 'its end is not moved');
  /* the credits: a day's worth counted in six hours, which is a day of the Reach's own time */
  const cap = rsRateMax(50, 9, 0), before = rec([], { re: 200, ra: T0 - DAY });
  const earned = () => rec([], { re: 200 + cap * 0.9, ra: T0 - DAY + 6 * HOUR });
  const fast = earned();
  assert.equal(rsSettle(fast, before, now, T0 - DAY).ok, false, 'six real hours are a quarter of a day outside');
  const fastFr = earned();
  const k3 = await asCaller(fr, () => rsSettle(fastFr, before, now, T0 - DAY, callerMs, callerNow));
  assert.equal(k3.ok, true, 'and a whole day of the Reach\'s own');
  assert.ok(Math.abs(fastFr.nrp.re - (200 + cap * 0.9)) < 0.01, fastFr.nrp.re);
});

test('the game\'s research, Moon and gold ask their region for every length', () => {
  for (const re of [
    /return regMs\(S0\.v\?Math\.round\(clamp\(ms\*\(1-S0\.v\),full\*RS_RULES\.qMin,full\*RS_RULES\.qMax\)\):ms\);/, // a study
    /function rsWorksMs\(n,h\)\{return regMs\(Math\.round\(h\*3600e3\*\(1-rsFxN\(n\)\.build\)\)\);\}/,              // its works
    /e\[1\]\+regMs\(RS\[e\[0\]\]\.h\*3600e3\*RS_RULES\.qMin\)/,                                   // emergency funding's floor
    /rsRate\(n,b\)\*\(regNow\(b\)-regNow\(a\)\)\/DAY/,                                               // the credits a day
    /u:t0\+regMs\(days\*DAY\)/,                                                                           // a research effect's window
    /const o=\{s,d:s\+regMs\(Math\.round\(mcHours\(n0,k,v\)\*3600e3\)\)\}/,                          // a Moon mission
    /n\.mc\.dh=\{s:now,d:now\+regMs\(MC_DISH\.h\*3600e3\)\}/,                                         // the second dish
    /s:t\+regMs\(sm\*SP_MIN\),d:t\+regMs\(\(sm\+dm\)\*SP_MIN\)/,                                    // an outpost's works, in its own minutes
    /Math\.floor\(\(regNow\(now\)-regNow\(o\.t\)\)\/SP_MIN\)/,                                      // and when they were ordered
    /return regMs\(Math\.round\(gtRoad\(k\)\*f\)\);/,                                                   // a gold town's road
    /\*sh\*\(regNow\(f\)-regNow\(s\)\)\/DAY/,                                                         // the bars a day it digs
    /a:now\+regMs\(GT_SETUP\)/,                                                                            // setting it up
    /d:now\+regMs\(GT_UP\[i\]\.h\*3600e3\)/,                                                            // growing it
    /const z=t\.ls\+regMs\(GT_FLEE\);/,                                                                   // fleeing land it lost
    /regMs\(GT_PICK\)/,                                                                                     // making up its mind
    /now-l\.z<regMs\(GT_GHOST\)/,                                                                          // the tents it leaves
    /see=regMs\(gtSees\(n,now\)\)/,                                                                         // the prospectors' hunch
    /d\.e-now<=regMs\(GT_LAST\)/,                                                                         // a town's last days
  ]) assert.match(game, re, String(re));
  /* what a wait is said to be is the real one, so the Reach never promises a wait it does not keep */
  assert.match(game, /ready in \$\{fmtDur\(regMs\(MC_DISH\.h\*3600e3\)\)\}/);
  assert.match(game, /ready in \$\{gtDur\(regMs\(GT_UP\[i\]\.h\*3600e3\)\)\}/);
  assert.equal((game.match(/Ready in \$\{fmtDur\(regMs\(spHours/g) || []).length, 2, 'both outposts');
  /* and the server's permit takes the caller's own span and clock */
  /* (and, since the tester tools, a test nation's research era grants: functions/forbidden-tools.js frGiven) */
  assert.match(read('functions/research-rules.js'), /export function rsSettle\(n, before, now, savedAt, span = ms => ms, clock = t => t, given = null(?:, \w+ = 0)*\) \{/);
  assert.match(read('functions/civic.js'), /rsSettle\(n, before, now, .*, callerMs, callerNow, given(?:, \w[\w.]*)*\);/);
});

test('the list of raw clock reads left in the timers only shrinks', () => {
  const SHAPE = /(?:[<>]=?\s*Date\.now\(\)|Date\.now\(\)\s*(?:[<>]=?|-)|-\s*Date\.now\(\))/g;
  const scan = [
    ...readdirSync(new URL('../functions/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => 'functions/' + f),
    ...readdirSync(new URL('../jobs/', import.meta.url), { withFileTypes: true }).filter(d => d.isDirectory())
      .flatMap(d => readdirSync(new URL('../jobs/' + d.name + '/', import.meta.url)).filter(f => f.endsWith('.mjs')).map(f => 'jobs/' + d.name + '/' + f)),
    'game/edictum.html',
  ];
  const held = { ...LIST.files };
  for (const f of scan) {
    const n = (read(f).match(SHAPE) || []).length, was = held[f] || 0;
    delete held[f];
    assert.ok(n <= was, `${f} reads the wall clock in ${n} timers, ${was} in test/region-clock.json. A timer of a region's own `
      + 'time reads regionNow(reg) (functions/forbidden.js, or the Reach\'s section of the game). If this read is not a timer, '
      + 'put the new figure in test/region-clock.json with a word about why.');
    if (n < was) assert.fail(`${f} is down to ${n} raw reads from ${was}: take the figure down in test/region-clock.json.`);
  }
  assert.deepEqual(held, {}, 'every file in the list is scanned');
  /* 299 since 19 Dec 2026: two reads of the pause before a lazy region's file is asked for again (regxLoad), pacing and
     not a timer of a region's time. 300 since 24 Dec 2026: the 30 days a kept chat line may still be shown (rgcKeptShow),
     which is how long the server keeps it, in real time. 301 since 25 Dec 2026: the same pause for the file with every
     region's nations in brief (regnLoad). 300 again that day: the portal's two refresh lines are one. 305
     since 26 Dec 2026: how old the admin portal's kept figures are (stKept, stOld, admKept, admin.js stats, jobs/stats),
     a cache's age. 306 the same day: how long ago the player typed, which a battle pop-up waits for (CRP.typed), pacing. 317 the same day: what the pages kept on the server say of the marks, the desk and a team that is away: the server's own moments, and pacing. 319
     since 28 Dec 2026: the minute before a read of the region marks that failed is tried again (MK_AGAIN), pacing. 326 since 30 Dec
     2026: the pauses before the nations of another region, one of them or the links of the world are read again (World Gateway,
     the Great Map), and the ten minutes a search for a nation by its name is kept (Messages), pacing. 327 the same day: the map
     drawn again as an alert ends (#860), a moment the server set in the region's own time (functions/ca-plan.js alertSet).
     326 since 31 Dec 2026: the dates of the sample visas went with the passport's designer to game/lazy/ppstudio.js. 327
     the same day: the half minute before the server is asked again what a returning nation lost (fadeServer), pacing. 330 since 1 Jan
     2027: until when Muster Day's question stands (#809), a moment the server set in the region's own time (functions/ca-stand.js),
     and before it is asked the pause for a player who types and the minute after a failure, pacing. 331 the same
     day: until a pause of the wars is over (#846), which runs on the real calendar in every region alike, and 332 whether a
     leave is still to end (#852), a moment the server set in the region's own time (functions/ca-leave.js); 336 since 2 Jan 2027: three that pace the questions about the roleplay region, and the day it opens (RPS_OPEN) */
  assert.equal(Object.values(LIST.files).reduce((a, b) => a + b, 0), 336, 'the whole list, which PR 9c takes down further');
  /* the families already across keep their scaler, and the list of those still waiting only shrinks */
  for (const [family, proofs] of Object.entries(LIST.done))
    for (const [file, needle] of proofs)
      assert.ok(read(file).includes(needle), `${family} is marked done in test/region-clock.json, but ${file} no longer has ${needle}`);
  assert.ok(Object.keys(LIST.left).length <= 4, 'nothing is added to what is left: ' + Object.keys(LIST.left));
});
