// The first steps (game/edictum.html, "the first steps"; 6 December 2026, retention): what each motion mainly moves
// (ntrChips), the motion that fits the player's goal (ntrFit), short speeches (ntrSplit), the starter edicts and the
// kind of site a capital chosen anywhere on the founding edict's map counts as (fdOwnKind). Evaluated from the game's
// own source.   node --test test/first-steps.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const fn = name => { const i = src.indexOf('\nfunction ' + name + '('), j = src.indexOf('\n}\n', i); assert.ok(i >= 0 && j > i, name); return src.slice(i + 1, j + 2); };
const line = start => { const i = src.indexOf('\n' + start), j = src.indexOf('\n', i + 1); assert.ok(i >= 0, start); return src.slice(i + 1, j); };
const J = o => JSON.parse(JSON.stringify(o));

function game() {
  const ctx = vm.createContext({});
  vm.runInContext(`
    const STATS={wealth:{n:'Wealth',g:1},econ:{n:'Economy',g:1},civil:{n:'Civil rights',g:1},env:{n:'Environment',g:1},crime:{n:'Crime',g:-1},mil:{n:'Military',g:0}};
    const STAT_KEYS=['wealth','econ','civil','env','crime','mil','nope'];
    const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
    const MAP={T:[0,1,3,4,1]},COAST=new Set([0]),isCoastal=c=>COAST.has(c);
    ${line('const NTR_KEY=')}
    ${line('const NTR_STARTERS=')}
    ${line('const NTR_GOALS=')}
    ${fn('ntrChips')}
    ${fn('ntrChipsHTML')}
    ${fn('ntrFit')}
    ${line('const NTR_ABBR=')}
    ${fn('ntrSplit')}
    ${line('function fdOwnKind(')}
    this.G={ntrChips,ntrChipsHTML,ntrFit,ntrSplit,fdOwnKind,NTR_STARTERS,NTR_GOALS,NTR_FIRST,NTR_DAYS};`, ctx);
  return ctx.G;
}

test('chips: the three figures a motion moves most, a point or more, and whether that is good', () => {
  const G = game();
  assert.deepEqual(J(G.ntrChips({ e: { wealth: 3, civil: -0.5, env: -6, mil: 2, crime: 1, nope: 9 } })), [{ k: 'env', v: -6 }, { k: 'wealth', v: 3 }, { k: 'mil', v: 2 }]);
  assert.deepEqual(J(G.ntrChips({ e: { civil: 0.9 } })), [], 'nothing under a point');
  assert.deepEqual(J(G.ntrChips(null)), []);
  const h = G.ntrChipsHTML({ e: { crime: 4, wealth: -2, mil: 1 } });
  assert.match(h, /aria-label="Mainly moves: Crime up, Wealth down, Military up"/);
  assert.match(h, /class="ntr-chip down" aria-hidden="true">▲ Crime/, 'more crime is bad news');
  assert.match(h, /class="ntr-chip down" aria-hidden="true">▼ Wealth/);
  assert.match(h, /class="ntr-chip" aria-hidden="true">▲ Military/, 'a figure that is neither good nor bad');
  assert.equal(G.ntrChipsHTML({ e: {} }), '');
});

test('the goal marks the motion that raises its two figures most, and none when no motion raises them', () => {
  const G = game(), rich = G.NTR_GOALS.find(g => g[0] === 'rich');
  assert.deepEqual(J(G.NTR_GOALS.map(g => g[0])), ['rich', 'free', 'green', 'strong']);
  assert.deepEqual([rich[2], rich[3]], ['wealth', 'econ']);
  assert.equal(G.ntrFit({ o: [{ e: { wealth: 1, econ: 1 } }, { e: { wealth: 5, econ: -1 } }, { e: { wealth: -3 } }] }, rich), 1);
  assert.equal(G.ntrFit({ o: [{ e: { wealth: -1 } }, { e: { civil: 4 } }] }, rich), -1, 'nothing for a rich nation here');
  assert.equal(G.ntrFit({ o: [{ e: { wealth: 1 } }] }, null), -1, 'no goal chosen');
  assert.equal(G.ntrFit(null, rich), -1);
});

test('short speeches: the first sentence, past a title, and the whole speech when the rest is short', () => {
  const G = game();
  const s = '“Taxes are theft. Pure and simple,” says Ms. Vale. “Abolish them all and let the market provide what the state cannot.”';
  assert.deepEqual(J(G.ntrSplit(s)), ['“Taxes are theft. Pure and simple,” says Ms. Vale.', '“Abolish them all and let the market provide what the state cannot.”']);
  const t = 'Dr. Okafor of the national academy is certain. The plan will cut the waiting lists by half within the year, and save money.';
  assert.deepEqual(J(G.ntrSplit(t)), ['Dr. Okafor of the national academy is certain.', 'The plan will cut the waiting lists by half within the year, and save money.']);
  const q = 'The workers have spoken, loud and clear! “We want our peanuts in cash, and we want them paid on time every single week,” they cry.';
  assert.equal(G.ntrSplit(q)[0], 'The workers have spoken, loud and clear!');
  const short = 'Build the bridge, says the engineer. It is only fair.';
  assert.deepEqual(J(G.ntrSplit(short)), [short, ''], 'a rest under 40 characters stays');
  assert.deepEqual(J(G.ntrSplit('One long sentence without a full stop')), ['One long sentence without a full stop', '']);
  assert.deepEqual(J(G.ntrSplit('')), ['', '']);
});

test('the starter edicts: 15 plain ones, each defined once and without requirements; guided for the first five', () => {
  const G = game();
  assert.equal(G.NTR_STARTERS.length, 15);
  assert.equal(new Set(G.NTR_STARTERS).size, 15);
  for (const id of G.NTR_STARTERS) {
    const at = src.split(`{id:'${id}',`).length - 1;
    assert.equal(at, 1, id + ' is an edict');
    const head = src.slice(src.indexOf(`{id:'${id}',`)).split('\n')[0];
    assert.ok(!/\breq:/.test(head), id + ' asks nothing of the nation');
  }
  assert.equal(G.NTR_FIRST, 5);
  assert.equal(G.NTR_DAYS, 3);
  assert.match(src, /pickIssue=\(f=>function\(n\)\{\n  try\{if\(n&&!n\.npc&&\(n\.issueSeq\|0\)<4&&/, 'the starters for the four edicts after the founding one');
});

test('a capital chosen anywhere on the founding map: coast, hills or plains, as the advisors’ three pins', () => {
  const G = game();
  assert.equal(G.fdOwnKind(0), 0, 'on the coast');
  assert.equal(G.fdOwnKind(1), 1, 'inland, low');
  assert.equal(G.fdOwnKind(2), 2, 'hills');
  assert.equal(G.fdOwnKind(3), 2, 'higher still');
  assert.equal(G.fdOwnKind(4), 1);
});
