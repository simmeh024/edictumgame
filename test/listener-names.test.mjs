// The listener registry (Operation Initium Maxima, idea 10): every listener the game keeps open is named
// (.as('feature.purpose') before onSnapshot), each name is listed with its owner, purpose, start and stop in
// docs/initium-maxima/listeners.md, and the shim (src/shim.js, lstOpen) refuses a second live listener of the same name
// on the same target. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const doc = readFileSync(new URL('../docs/initium-maxima/listeners.md', import.meta.url), 'utf8');
const NAME = /^[a-z]+\.[a-z0-9-]+$/;
const MENTOR = ".as('mentor.'+k.replace(':','-')).onSnapshot(";
const table = new Map([...doc.matchAll(/^\| ([a-z]+\.[a-z0-9-]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)].map(m => [m[1], m.slice(2).map(s => s.trim())]));

test('every listener in the game is named', () => {
  const bare = [];
  for (const m of game.matchAll(/\.onSnapshot\(/g)) {
    const before = game.slice(Math.max(0, m.index - 80), m.index + 12);
    if (/\.as\('[a-z0-9.-]+'\)\.onSnapshot\($/.test(before) || before.endsWith(MENTOR)) continue;
    if (before.endsWith('function quietOn(s){s.off=s.q.onSnapshot(')) continue; /* the query comes named from listen, quietListen */
    bare.push(before.slice(-70));
  }
  assert.deepEqual(bare, [], 'onSnapshot without .as(name)');
  /* listen (connect) and quietListen: their query's name is in their first argument, before its callback */
  const calls = [...game.matchAll(/[^\w.](quietListen|listen)\((?!q,)/g)].filter(m => !/function\s*$|const\s*$/.test(game.slice(m.index - 12, m.index + 1)));
  assert.ok(calls.length >= 12, 'found the listen and quietListen calls');
  for (const m of calls) {
    const arg = game.slice(m.index, game.indexOf('=>', m.index));
    assert.match(arg, /\.as\('[a-z0-9.-]+'\),[\w(]*$/, 'a named query: ' + game.slice(m.index, m.index + 90));
  }
});

test('the names are unique, well formed, and listed with owner, purpose, start and stop', () => {
  const inGame = [...game.matchAll(/\.as\('([^']+)'\)/g)].map(m => m[1]);
  const mentor = [...new Set([...game.matchAll(/mtrSub\('([a-z]+):([a-z]+)'/g)].map(m => 'mentor.' + m[1] + '-' + m[2]))];
  assert.ok(game.includes(MENTOR), 'the Mentor Desk names its listeners by key');
  const inShim = [...shim.matchAll(/lstOpen\('([a-z.-]+)'/g)].map(m => m[1]);
  const all = [...inGame, ...mentor, ...inShim];
  for (const n of all) assert.match(n, NAME);
  const twice = inGame.filter((n, i) => inGame.indexOf(n) !== i);
  assert.deepEqual(twice, [], 'one call site a name');
  assert.ok(all.length >= 70, `${all.length} named listeners`);
  for (const n of all) {
    assert.ok(table.has(n), `${n} is listed in docs/initium-maxima/listeners.md`);
    const [owner, purpose, starts, stops] = table.get(n);
    assert.equal(owner, n.split('.')[0], `${n}: its owner is the name's first part`);
    assert.ok(purpose && starts && stops, `${n}: purpose, start and stop`);
  }
  for (const n of table.keys()) assert.ok(all.includes(n), `${n} in the table is still in the code`);
});

/* the registry itself, lifted out of the shim */
const fns = new Map();
(function walk(n) { if (!n || typeof n !== 'object') return; if (n.type === 'FunctionDeclaration') fns.set(n.id.name, shim.slice(n.start, n.end)); for (const [k, v] of Object.entries(n)) if (k !== 'start' && k !== 'end' && v && typeof v === 'object') walk(v); })(parse(shim, { ecmaVersion: 'latest' }));
function registry() {
  const c = vm.createContext({ Map, Date });
  vm.runInContext('var LST = { live: new Map(), made: 0, refused: 0, stopped: 0, unnamed: 0 };\n' + fns.get('lstOpen'), c);
  const open = [];
  /* a fake database listener: snap() delivers a snapshot, fail() an error (after which the database closes it) */
  const attach = () => { const l = { off: 0 }; open.push(l); return (seen, failed) => { l.snap = seen; l.fail = failed; return () => { l.off++; }; }; };
  return { c, open, attach, LST: () => c.LST };
}

test('a listener is registered under its name and target, counted, and freed when stopped', () => {
  const R = registry(), stop = R.c.lstOpen('chat.region', 'rchat/x/chat', R.attach());
  assert.equal(R.LST().live.size, 1);
  R.open[0].snap(); R.open[0].snap();
  const rec = R.LST().live.get('chat.region rchat/x/chat');
  assert.equal(rec.n, 2); assert.ok(rec.last > 0);
  stop(); stop();
  assert.equal(R.open[0].off, 1, 'stopped once, however often asked');
  assert.equal(R.LST().live.size, 0); assert.equal(R.LST().stopped, 1);
});

test('a second live listener of the same name on the same target is refused and gets the first one\'s stop', () => {
  const R = registry(), a = R.c.lstOpen('alliance.list', 'alliances reg==x', R.attach());
  const b = R.c.lstOpen('alliance.list', 'alliances reg==x', R.attach());
  assert.equal(b, a, 'the same stop'); assert.equal(R.LST().refused, 1);
  assert.equal(R.LST().live.get('alliance.list alliances reg==x').dup, 1);
  /* another name on the same target (the admin's Region chats page beside the chat dock), or another target: allowed */
  R.c.lstOpen('portal.regionchat', 'alliances reg==x', R.attach()); R.c.lstOpen('alliance.list', 'alliances reg==y', R.attach());
  assert.equal(R.LST().live.size, 3); assert.equal(R.LST().made, 3);
  b(); assert.equal(R.LST().live.size, 2);
});

test('a listener that fails frees its place, so a retry starts a new one', () => {
  const R = registry(); R.c.lstOpen('mentor.pub-duty', 'mentorDuty', R.attach());
  R.open[0].fail();
  assert.equal(R.LST().live.size, 0);
  R.c.lstOpen('mentor.pub-duty', 'mentorDuty', R.attach());
  assert.equal(R.LST().refused, 0); assert.equal(R.LST().made, 2);
});

test('an unnamed listener is counted', () => {
  const R = registry(); R.c.lstOpen('', 'x', R.attach());
  assert.equal(R.LST().unnamed, 1); assert.ok(R.LST().live.has('unnamed x'));
});
