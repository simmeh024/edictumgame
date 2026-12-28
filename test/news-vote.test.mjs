// A vote, a reaction or an upvote on a development news post, given while the page still reads what the player chose
// before (game/parts/js/0560-founding-edict.js: nwExtras, nwTally, nwUpvote).
// The read's answer was sent before the vote, so when it came in after it, it took the vote off the page again: the vote
// counted, but the poll asked once more, and a second click was told "already voted". It showed as the browser check "the
// guest's vote is counted" (test/devnews-e2e.mjs) failing now and then. The action now waits for the reads under way.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function fn(name, kw = 'function ') {
  const at = html.indexOf('\n' + kw + name + '(');
  if (at < 0) throw new Error('no function ' + name);
  let i = html.indexOf('{', html.indexOf(')', at)), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const turn = async () => { for (let i = 0; i < 30; i++) await null; };

/* one post, a database whose reads wait until the test answers them, and a server that keeps the player's own document
   {e, v, u} and the totals, as functions/civic.js does */
function page(own = {}, totals = { v: [0, 1, 0], vn: 1 }) {
  const srv = { own: { ...own }, tot: { r: {}, vr: {}, ...totals } }, reads = [], asked = [], toasts = [];
  const doc = path => ({ get: () => { const d = structuredClone(path.includes('/me/') ? srv.own : srv.tot); return new Promise((ok, no) => reads.push({ path, answer: () => ok({ exists: true, data: () => d }), fail: no })); } });
  const request = async o => {
    asked.push(o);
    if (o.op === 'newsUpvote') { const u = srv.own.u || [], on = !u.includes(o.comment); srv.own.u = on ? [...u, o.comment] : u.filter(x => x !== o.comment); return { u: on ? 1 : 0, on }; }
    if (o.op === 'newsVote') { if (Number.isInteger(srv.own.v)) throw Object.assign(new Error('Your nation has already voted in this poll.'), { code: 'poll_voted' }); srv.own.v = o.o; srv.tot.v[o.o]++; srv.tot.vn++; }
    else { const was = srv.own.e; if (was) srv.tot.r[was]--; if (was === o.e) delete srv.own.e; else { srv.own.e = o.e; srv.tot.r[o.e] = (srv.tot.r[o.e] || 0) + 1; } }
    return structuredClone({ ...srv.tot, e: srv.own.e || '', o: srv.own.v ?? -1 });
  };
  const ctx = vm.createContext({ console, window: { claude: { use: async () => ({ request }) } }, toast: m => toasts.push(m), achFlag() {}, nwCountVote() {}, breaks: 0,
    S: { db: { doc, count: async () => 0 }, uid: 'u1', view: 'devnews' }, com: { id: 'c1', a: 'other', u: 0 } });
  vm.runInContext(`const NW={cnt:{},stat:{},me:{},rd:{},pick:{},voting:'',upv:''},nwFind=()=>com;
    const render=()=>{if(breaks>0){breaks--;throw new Error('a drawing that fails');}};
    ${html.match(/const NW_RX=\[.*\];/)[0]}
    ${['nwMe', 'nwStat', 'nwExtras'].map(k => fn(k)).join('\n')}
    ${['nwTally', 'nwUpvote'].map(k => fn(k, 'async function ')).join('\n')}
    Object.assign(this,{NW,nwExtras,nwTally,nwUpvote});`, ctx);
  return { ctx, NW: ctx.NW, srv, reads, asked, toasts, answer: async (k = 'answer') => { reads.splice(0).forEach(r => r[k](new Error('offline'))); await turn(); } };
}

test('a vote given before the page knows the player’s own choice stays on the page, and is sent once', async () => {
  const P = page(); P.ctx.nwExtras([{ id: 'p' }]); assert.equal(P.reads.length, 2);
  P.ctx.nwTally('p', 'newsVote', '1'); await turn();
  assert.equal(P.NW.voting, 'p', 'the page says it is voting'); assert.equal(P.asked.length, 0, 'and waits for the reads');
  P.ctx.nwTally('p', 'newsVote', '2'); await P.answer();
  assert.equal(P.NW.me.p.o, 1); assert.deepEqual([...P.NW.stat.p.v], [0, 2, 0]); assert.equal(P.asked.length, 1); assert.equal(P.NW.voting, ''); assert.deepEqual(P.toasts, []);
  assert.deepEqual(Object.keys(P.NW.rd), [], 'nothing is left to wait for');
});

test('a second read under way is waited for too', async () => {
  const P = page(); P.ctx.nwExtras([{ id: 'p' }]); P.ctx.nwExtras([{ id: 'p' }]); assert.equal(P.reads.length, 4);
  const late = P.reads.splice(2); P.ctx.nwTally('p', 'newsVote', '0'); await P.answer(); assert.equal(P.asked.length, 0);
  late.forEach(r => r.answer()); await turn(); assert.equal(P.NW.me.p.o, 0); assert.deepEqual([...P.NW.stat.p.v], [1, 1, 0]);
});

test('a reaction and an upvote given early keep what the player chose before', async () => {
  const P = page({ v: 2, e: 'up', u: ['c9'] }, { v: [0, 0, 1], vn: 1, r: { up: 1 } }); P.ctx.nwExtras([{ id: 'p' }]);
  P.ctx.nwTally('p', 'newsReact', 'heart'); P.ctx.nwUpvote('p', 'c1'); await P.answer();
  const me = P.NW.me.p; assert.equal(me.e, 'heart'); assert.equal(me.o, 2, 'the vote cast before'); assert.deepEqual([...me.u].sort(), ['c1', 'c9']);
  assert.equal(P.NW.stat.p.r.up, 0); assert.equal(P.NW.stat.p.r.heart, 1); assert.equal(P.NW.upv, ''); assert.equal(P.ctx.com.u, 1);
});

test('with nothing under way a reaction still shows at once', async () => {
  const P = page(); P.ctx.nwExtras([{ id: 'p' }]); await P.answer();
  P.ctx.nwTally('p', 'newsReact', 'up'); assert.equal(P.NW.me.p.e, 'up'); assert.equal(P.NW.stat.p.r.up, 1); await turn(); assert.equal(P.NW.me.p.e, 'up');
});

test('reads that fail, or a drawing that fails on their answer, hold no vote up', async () => {
  const P = page(); P.ctx.nwExtras([{ id: 'p' }]); P.ctx.nwTally('p', 'newsVote', '1'); await P.answer('fail');
  assert.equal(P.NW.me.p.o, 1); assert.equal(P.NW.voting, '');
  const Q = page(); Q.ctx.nwExtras([{ id: 'p' }]); Q.ctx.nwTally('p', 'newsVote', '1'); await turn(); Q.ctx.breaks = 1; await Q.answer(); assert.equal(Q.ctx.breaks, 0);
  assert.equal(Q.NW.me.p.o, 1); assert.equal(Q.NW.voting, '');
});
