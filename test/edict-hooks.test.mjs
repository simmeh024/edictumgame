// What steps kept on the server do to the desk (docs/server-pages.md, Hooks): the edicts a nation may choose from are drawn
// once and kept, and the one it chose comes next.   node --test test/edict-hooks.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../functions/server-steps-core.js';
import { gameSource } from '../game/source.mjs';
import { STEPS } from './lib-server-pages.mjs';

const src = gameSource(), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const part = readFileSync(new URL('../game/parts/js/2026-12-27-edict-hooks.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), D = 864e5, T0 = Date.UTC(2029, 4, 1), plain = x => JSON.parse(JSON.stringify(x)), same = (a, b, m) => assert.deepEqual(plain(a), b, m);

test('the server notes which edict was chosen, and when', () => {
  const R = { ...STEPS, steps: { ...STEPS.steps, a1: { ...STEPS.steps.a1, fx: { pick: 3 }, use: { every: 7 * D, kind: 'job', as: 'pick' } } } }, st = { ...C.stClean(null, 1), f: 1, d: { a1: 5 } };
  assert.equal(C.stRulesErr(R), ''); assert.equal(C.stUse(R, st, 'a1', { k: 'ed', id: 'e4', t: T0 }, T0), ''); assert.deepEqual(C.stMark(R, st, {}).c, { pick: { k: 'ed', id: 'e4', t: T0 } });
  assert.equal(C.stUse(R, st, 'a1', { k: 'ed', id: 'e5', t: T0 + 6 * D }, T0 + 6 * D), 'wait'); assert.equal(C.stUse(R, st, 'a1', { k: 'ed', id: 'e5', t: T0 + 7 * D }, T0 + 7 * D), '');
});

/* forty edicts: e0 to e39, some of which may never be among the drawn */
function game() {
  const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, isFinite, console, Date, setTimeout: f => { ctx.later = f; return 1; } };
  vm.createContext(ctx);
  vm.runInContext(`
    var clone=x=>JSON.parse(JSON.stringify(x)),hash=s=>{let h=0;for(const c of String(s))h=Math.imul(h,31)+c.charCodeAt(0)|0;return h>>>0;},rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    var answer=()=>{},dismiss=()=>{},issueView=()=>'',actDiff=()=>{},actApply=()=>{},setInterval=()=>{},OBS=false,PV=false,S={nation:null},drawn=0,saved=0,render=()=>{drawn++;},commit=n=>{saved++;S.nation=n;},NORM_HOOKS=[],window={EDICTUM_PROBE(){}};
    var sxN=(n,h)=>n&&n.sx&&n.sx.f&&n.sx.f[h]||0,sxC=(n,h)=>n&&n.sx&&n.sx.c?n.sx.c[h]:undefined;
    var ISSUES=Array.from({length:40},(_,i)=>({id:'e'+i,t:'Edict '+i,c:i%2?'tech':'culture',o:[{t:'a',e:{sci:1}},{t:'b',e:{sci:-1}}]}));
    ISSUES[0].fo=1;ISSUES[1].crs=1;ISSUES[2].o[0].nx='e0';ISSUES[3].o[1].nr='e0';ISSUES[4].mx='in';ISSUES[5].nbx=true;ISSUES[5].t='Trouble with {NB}';ISSUES[6].req=()=>false;ISSUES[7].req=()=>{throw new Error('x');};ISSUES[8].far=1;
    var ISSUE_BY_ID=Object.fromEntries(ISSUES.map(i=>[i.id,i])),ISSUES_RANDOM=ISSUES.filter(i=>!i.fo),ISSUE_TOPICS=[['tech','Technology'],['culture','Culture']],edictTopic=is=>ISSUE_TOPICS.find(t=>t[0]===is.c);
    var regionIssueOk=i=>!i.far,TOPIC_MULT={0:1},succW=()=>1,SUCC_IDS=new Set(),ISSUE_HOT=new Set(),HOT_W=1,issPool=(n,ok)=>({pool:ISSUES_RANDOM.filter(ok)}),pickNb=n=>n.nb||null,findNation=()=>null,edictPriorNorm=()=>null;
    var fill=(t,n,x)=>t.replace('{NB}',x&&x.nbn||'the neighbours');
    ${cut('function pickIssue(n)', '/* ───────── holiday mode')}
    ${cut('function safeReq(is,n)', '/* issues other players sent')}
    ${part.replace(/^const /gm, 'var ')}`, ctx);
  return ctx;
}
const nation = o => ({ name: 'Farland', seed: 's1', issueSeq: 12, issueClock: T0, inbox: [{ id: 'e9', at: 1 }], chain: [], sx: { f: { pick: 3 } }, ...o }), chosen = (id, t) => ({ f: { pick: 3 }, c: { pick: { k: 'ed', id, t } } });

test('three are drawn, all different, and none that belongs to a story, a crisis or another nation', () => {
  const g = game(), seen = new Set();
  for (let i = 0; i < 200; i++) { const q = plain(g.edkDraw(nation({ issueSeq: i, chain: [{ id: 'e10', at: T0 }] }), [])); assert.equal(new Set(q.map(x => x[0])).size, 3); for (const [id] of q) seen.add(id); }
  for (const id of ['e0', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10']) assert.ok(!seen.has(id), id + ' is never drawn here'); assert.equal(seen.size, 29, 'and every other comes up');
  same(g.edkDraw(nation(), []), plain(g.edkDraw(nation(), [])), 'the same nation at the same moment draws the same'); same(g.edkDraw(nation(), [['e20']])[0], ['e20'], 'what was drawn before stays');
  let nb = 0; for (let i = 0; i < 200 && !nb; i++) nb = plain(g.edkDraw(nation({ issueSeq: i, nb: { id: 'u2', name: 'Lucanto' } }), [])).find(x => x[0] === 'e5'); assert.deepEqual(nb, ['e5', 'u2', 'Lucanto'], 'a neighbour in it is settled when it is drawn');
});

test('they are saved a moment after the page asks, once, and drawn again only when one can no longer come', () => {
  const g = game(); g.S.nation = nation({ sx: { f: {} } }); assert.equal(g.edkPicks(), null, 'nothing without the hook');
  g.S.nation = nation(); same(g.edkPicks(), { c: '', l: [] }); assert.equal(g.saved, 0, 'nothing is saved while a page is drawn'); g.later(); assert.equal(g.saved, 1); assert.equal(g.drawn, 1);
  const q = plain(g.S.nation.edk.q), p = plain(g.edkPicks()); assert.deepEqual(p.l.map(x => x.id), q.map(x => x[0])); assert.match(p.l[0].t, /^Edict \d+$/); assert.match(p.l[0].s, /^(Technology|Culture)$/); g.edkFill(); assert.equal(g.saved, 1, 'the page opened again draws no others');
  g.S.nation.inbox.push({ id: q[1][0], at: T0 }); g.edkFill(); const r = plain(g.S.nation.edk.q); assert.equal(r.length, 3); assert.ok(r.some(x => x[0] === q[0][0]) && r.some(x => x[0] === q[2][0]) && !r.some(x => x[0] === q[1][0]), 'one that came by itself makes room for another');
  g.S.nation.sx = chosen(r[0][0], T0); g.edkPicks(); const k = g.saved; g.edkFill(); assert.equal(g.saved, k, 'and none is drawn while a choice waits'); assert.equal(plain(g.edkPicks()).c, r[0][0]);
});

test('the one chosen is the next to be drawn, once; what was on its way goes first', () => {
  const g = game(), m = nation({ sx: chosen('e20', T0 + 5), edk: { q: [['e20'], ['e21'], ['e22']] }, chain: [{ id: 'e30', at: T0 - 1 }] });
  assert.equal(g.nextEntry(m).id, 'e30', 'a chapter that is due'); same(g.nextEntry(m), { id: 'e20', at: T0 }); same(m.edk, { p: T0 + 5 }, 'followed, and the drawn three are gone'); m.inbox.push({ id: 'e20', at: T0 });
  for (let i = 0; i < 30; i++) { m.issueSeq++; assert.notEqual(g.nextEntry(m).id, 'e20'); }
  const w = nation({ sx: chosen('e9', T0 + 5) }); assert.notEqual(g.nextEntry(w).id, 'e9'); assert.equal(w.edk, undefined, 'one that lies on the desk already is waited for'); w.inbox = []; assert.equal(g.nextEntry(w).id, 'e9');
  for (const c of [{ k: 'b', id: 'e20', t: T0 + 5 }, { k: 'ed', id: 'e2', t: T0 + 5 }, { k: 'ed', id: 'zz', t: T0 + 5 }]) assert.equal(g.edkNext(nation({ sx: { f: { pick: 3 }, c: { pick: c } } })), null, JSON.stringify(c)); assert.equal(g.edkNext(nation({ sx: { f: {}, c: chosen('e20', 5).c } })), null);
  const n5 = nation({ sx: chosen('e5', T0 + 5), edk: { q: [['e5', 'u2', 'Lucanto']] } }); same(g.nextEntry(n5), { id: 'e5', at: T0, nb: 'u2', nbn: 'Lucanto' });
});

test('what a save carries of it is taken only as it should be', () => {
  const g = game(), norm = edk => { const n = {}; g.NORM_HOOKS[0](n, { edk }); return n.edk && plain(n.edk); };
  assert.deepEqual(norm({ q: [['e20'], ['e5', 'u2', 'Lucanto'], ['zz'], ['constructor'], 'e21', [5]], p: 7, x: 1 }), { q: [['e20'], ['e5', 'u2', 'Lucanto']], p: 7 }); for (const v of [undefined, null, [], 'x', {}, { q: 'e20', p: -1 }, { p: 'x' }]) assert.equal(norm(v), undefined);
  assert.match(readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), /NX_KEYS\.edk = 1/, 'and only its own player reads it');
});
