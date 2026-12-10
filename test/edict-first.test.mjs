// A new nation's fourth edict (the first timed one, after the founding edict and the two on the desk) arrives five
// minutes after founding and its fifth ten minutes after that; the clock then keeps the nation's own pace. Runs the
// game's own syncInbox on a nation founded the way found() founds it.
//   node --test test/edict-first.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const MIN = 60000, src = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const J = o => JSON.parse(JSON.stringify(o));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };

function game() {
  /* regMs: a span of the region's own time in real time, the span itself in a real region (part 0, PR 9b) */
  const ctx = vm.createContext({ regMs: ms => ms });
  const found = cut('  for(let i=0;i<2;i++){n.inbox.push({id:pickIssue(n),at:now});n.issueSeq++;}', '  /* Start over');
  vm.runInContext(`
    const CAP_BASE=5,CAP_VIP=10,EDICT_KEEP=CAP_VIP,DAY=864e5,window={},document={addEventListener(){}},NORM_HOOKS=[],S={};let VIP_RUNS=[];${src.match(/function edictCapAt\(t\) \{[^\n]*\}/)[0]}
    ${src.match(/const FREQS = [^\n]*/)[0]}
    ${src.match(/const EDICT_FIRST=\d+;/)[0]}
    const clone=o=>JSON.parse(JSON.stringify(o));function incomingShared(){return [];}function sharedInto(){}
    function b1Draw(m){return {id:'e'+m.issueSeq,at:m.issueClock};}
    let DRAWN=[];function pickIssue(n){DRAWN.push(n.issueClock);return 'start'+n.issueSeq;}
    ${cut('const AWAY_MIN=10*60000;', 'function foundStats(')}
    /* found(), from the moment the new nation exists up to the Start over carry */
    function found(now){const n={inbox:[],issueClock:now,issueSeq:0,freq:FREQ_DEF,founded:now};DRAWN=[];
${found}      return n;}
    this.G={syncInbox,found,FREQ_DEF,EDICT_FIRST,EDICT_NEXT,drawn:()=>DRAWN};`, ctx);
  return ctx.G;
}

test('founding: two edicts on the desk, drawn at the founding moment, and the clock set back a slot less five minutes', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9);
  assert.equal(G.EDICT_FIRST, 5);
  assert.equal(G.EDICT_NEXT, 10);
  assert.equal(G.FREQ_DEF, 30);
  const n = G.found(t0);
  assert.deepEqual(J(n.inbox.map(x => x.at)), [t0, t0]);
  assert.deepEqual(J(G.drawn()), [t0, t0], 'the starting edicts are drawn at the founding moment, not at the earlier clock');
  assert.equal(n.issueClock, t0 - 25 * MIN);
});

test('the fourth edict five minutes in, the fifth ten minutes later, then one every 30 minutes', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = G.found(t0), at = m => G.syncInbox(n, t0 + m * MIN);
  assert.equal(at(0).inbox.length, 2);
  assert.equal(at(4.9).inbox.length, 2, 'nothing before five minutes');
  const v = at(5);
  assert.equal(v.inbox.length, 3, 'five minutes after founding: one more');
  assert.equal(v.inbox[2].at, t0 + 5 * MIN, 'drawn at its own slot');
  assert.equal(v.issueSeq, 3);
  assert.equal(v.issueClock, t0 + 5 * MIN - 20 * MIN, 'the clock set back again, a slot less ten minutes');
  assert.equal(at(14.9).inbox.length, 3, 'the fifth waits ten minutes');
  const w = at(15);
  assert.equal(w.inbox.length, 4, 'fifteen minutes after founding: the fifth');
  assert.deepEqual(J(w.inbox.map(x => x.at)), [t0, t0, t0 + 5 * MIN, t0 + 15 * MIN]);
  assert.equal(w.issueClock, t0 + 15 * MIN, 'from the fifth on the clock runs from the last edict');
  assert.equal(at(44.9).inbox.length, 4, 'the sixth waits a whole 30 minutes');
  assert.equal(at(45).inbox.length, 5);
});

test('step by step as a player who keeps the page open: the same edicts at the same moments', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9);
  let n = G.found(t0);
  const seen = [];
  for (let m = 0; m <= 80; m += 0.5) { const v = G.syncInbox(n, t0 + m * MIN); if (v !== n) { seen.push(v.inbox[v.inbox.length - 1].at); n = { ...v, inbox: v.inbox.slice(-1) }; } }
  assert.deepEqual(seen, [5, 15, 45, 75].map(m => t0 + m * MIN));
});

test('a nation away for hours catches up: the fifth still at its own slot, and no more than the desk holds', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = G.found(t0);
  const v = G.syncInbox(n, t0 + 6 * 60 * MIN);
  assert.deepEqual(J(v.inbox.map(x => x.at)), [t0, t0, t0 + 5 * MIN, t0 + 15 * MIN, t0 + 45 * MIN], 'five on the desk (the cap)');
  assert.equal(v.issueClock, t0 + 6 * 60 * MIN, 'the desk is full: the clock restarts at now');
});

test('only a new nation: an older one drawing its fourth edict keeps its pace', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = { ...G.found(t0), founded: t0 - 3 * 864e5 };
  const v = G.syncInbox(n, t0 + 5 * MIN);
  assert.equal(v.issueClock, t0 + 5 * MIN, 'no head start');
  assert.equal(G.syncInbox(v, t0 + 34.9 * MIN).inbox.length, 3);
  assert.equal(G.syncInbox(v, t0 + 35 * MIN).inbox.length, 4);
});

test('a clock moved back past founding (a test, a repair) gets no head start', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = { ...G.found(t0), issueClock: t0 - 190 * MIN };
  const v = G.syncInbox(n, t0 - 160 * MIN + 1);
  assert.equal(v.inbox.length, 3);
  assert.equal(v.issueClock, t0 - 160 * MIN, 'the slot came before founding: no head start');
});

test('a nation that changes its pace before the fourth arrives keeps the head starts of 25 and 20 minutes', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = G.found(t0);
  const hourly = { ...n, freq: 60 };
  assert.equal(G.syncInbox(hourly, t0 + 34.9 * MIN).inbox.length, 2);
  const v = G.syncInbox(hourly, t0 + 35 * MIN);
  assert.equal(v.inbox.length, 3);
  assert.equal(G.syncInbox(v, t0 + 44.9 * MIN).inbox.length, 3);
  assert.equal(G.syncInbox(v, t0 + 45 * MIN).inbox.length, 4, 'the fifth ten minutes after the fourth');
  assert.equal(G.syncInbox(v, t0 + 104.9 * MIN).inbox.length, 4);
  assert.equal(G.syncInbox(v, t0 + 105 * MIN).inbox.length, 5, 'then the hourly pace');
});

/* "Tell me when the next edict arrives" (functions/edict-push.js): the server works the arrival times out from the saved
   record (functions/edict-arrivals.js); they must be the times the game's own syncInbox draws */
import { edictArrivals, edictNote, DESK } from '../functions/edict-arrivals.js';

test('the server sees the edicts arrive when the game draws them: 5 and 15 minutes, then the pace, up to a full desk', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = G.found(t0), end = t0 + 300 * MIN;
  const drawn = J(G.syncInbox(n, end).inbox.map(x => x.at)).slice(n.inbox.length);
  assert.deepEqual(drawn, [t0 + 5 * MIN, t0 + 15 * MIN, t0 + 45 * MIN], 'the game: three more, then the desk is full');
  assert.equal(DESK, 5);
  assert.deepEqual(edictArrivals(J(n), t0, end), drawn, 'the server: the same three');
  assert.deepEqual(edictArrivals(J(n), t0 + 5 * MIN, end), drawn.slice(1), 'only those after the last notification');
  assert.deepEqual(edictArrivals(J(n), t0, t0 + 14.9 * MIN), [t0 + 5 * MIN], 'none from the future');
});

test('the server agrees after an answer, at the hourly pace, and sends nothing on a full desk or on holiday', () => {
  const G = game(), t0 = Date.UTC(2026, 10, 15, 9), n = G.found(t0);
  const after = J(G.syncInbox(n, t0 + 15 * MIN));
  after.inbox.splice(0, 2);
  const end = t0 + 200 * MIN, d = J(G.syncInbox(after, end).inbox.map(x => x.at)).slice(after.inbox.length);
  assert.deepEqual(edictArrivals(after, t0 + 15 * MIN, end), d, 'two answered: the same arrivals as the game');
  assert.ok(d.length >= 3);
  const slow = J(n);
  slow.freq = 60;
  slow.issueClock = t0 - 55 * MIN;
  const ds = J(G.syncInbox(slow, end).inbox.map(x => x.at)).slice(slow.inbox.length);
  assert.deepEqual(edictArrivals(slow, t0, end), ds, 'hourly: the same as the game');
  const full = J(n);
  full.inbox = Array.from({ length: 5 }, (_, i) => ({ id: 'x' + i }));
  assert.deepEqual(edictArrivals(full, t0, end), []);
  const crisis = J(full);
  crisis.inbox[4].cr = 1;
  assert.equal(edictArrivals(crisis, t0, end).length, 1, 'a crisis takes no place on the desk');
  const away = J(n);
  away.away = { a: t0, b: t0 + 1440 * MIN };
  assert.deepEqual(edictArrivals(away, t0, end), []);
  const back = J(after);
  back.away = { a: t0 + 20 * MIN, b: t0 + 100 * MIN };
  const db = J(G.syncInbox(back, end).inbox.map(x => x.at)).slice(back.inbox.length);
  assert.deepEqual(edictArrivals(back, t0 + 15 * MIN, end), db, 'a holiday over: the slots moved on as the game moves them');
  assert.ok(db.length && db[0] > t0 + 100 * MIN);
  assert.deepEqual(edictArrivals(null, t0, end), []);
  assert.deepEqual(edictArrivals({ name: 'x' }, t0, end), []);
});

test('the notification names the nation and counts the edicts', () => {
  assert.deepEqual(edictNote('Corvana', 1), { title: 'A new edict is on your desk', body: 'Corvana awaits your decision.', tag: 'edict', url: '/#issues' });
  assert.equal(edictNote('Corvana', 3).title, '3 new edicts are on your desk');
  assert.equal(edictNote('', 1).body, 'Your nation awaits your decision.');
});
