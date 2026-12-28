// The hooks far and num (docs/server-pages.md, Hooks): the server’s rules, the game’s own part and the weekly list. All
// names here are invented.   node --test test/list-hooks.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../functions/server-steps-core.js';
import { tripPick } from '../functions/step-picks.js';
import { rankAll, rankDocs, writeRank } from '../jobs/stats/world-rank-core.mjs';
import { gameSource } from '../game/source.mjs';
import { STEPS } from './lib-server-pages.mjs';

const src = gameSource(), read = p => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), part = read('../game/parts/js/2026-12-27-list-hooks.js'), DAY = 864e5, plain = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a}`); return src.slice(i, j); };

/* ── the server ── */
const TRIP = { kind: 'trip', as: 'far', over: 2 * DAY, of: 4, dc: 8, up: 4, gain: { tour: 1 } };
const RULES = { ...STEPS, steps: { ...STEPS.steps, a1: { ...STEPS.steps.a1, fx: { far: 1 }, use: TRIP }, b3: { ...STEPS.steps.b3, fx: { num: 1 } } } };
const NEAR = { far: { w: { n: 'Odd things', c: { food: 15, oil: 8 }, of: 4, f: ['A spoon', 'A hat', 'A door', 'The last one'].map(n => ({ n, t: 'About ' + n, p: 'M1 1h2' })), all: { title: 'the Finder' } } }, num: { w: { n: 'Count {R}', e: 'A list', h: 'The highest' } } };
const T0 = Date.UTC(2029, 4, 1), state = d => ({ ...C.stClean(null, 1), f: 1, d }), dice = (...l) => () => l.shift();
const go = (st, t, ...d) => { const p = tripPick(RULES, st, 'a1', t, ms => ms, dice(...d)); if (p.why) return p.why; assert.equal(C.stUse(RULES, st, 'a1', p.p, t), ''); st.z.a1 = p.z; return st.c.far.b; };
test('the rules of a pack may have a voyage, and only a well-formed one', () => {
  assert.equal(C.stRulesErr(RULES), '');
  const bad = o => C.stRulesErr({ ...RULES, steps: { ...RULES.steps, a1: { ...RULES.steps.a1, use: { ...TRIP, ...o } } } });
  for (const o of [{ over: 0 }, { over: undefined }, { over: 31 * DAY }, { of: 1 }, { of: 25 }, { dc: 0 }, { dc: 21 }, { up: -1 }, { up: undefined }, { gain: { tour: 0 } }]) assert.match(bad(o), /wrong (voyage|time)/, JSON.stringify(o));
  assert.match(C.stRulesErr({ ...RULES, steps: { ...RULES.steps, a2: { ...RULES.steps.a2, use: { kind: 'flag', as: 'x', of: 4 } } } }), /wrong voyage/);
});
test('far: what a throw gives, none twice and the last one last', () => {
  const st = state({ a1: 5 }), at = [];
  /* a 6 is a miss; then a 3 with 4 more, a miss again; then a 1 with 8 more is enough */
  let t = go(st, T0, 6 - 1, 1); assert.equal(t, T0 + 2 * DAY); assert.equal(go(st, T0 + DAY), 'out', 'one at a time');
  C.stDue(RULES, st, t - 1); assert.ok(!st.c.far.w, 'not home yet'); C.stDue(RULES, st, t); assert.deepEqual(st.c.far, { a: T0, b: t, got: [], m: 1, w: 1, l: { t, r: 6, m: 0, i: -1 } }); assert.deepEqual(st.z, {});
  t = go(st, t, 3 - 1, 1); C.stDue(RULES, st, t); assert.equal(st.c.far.m, 2);
  t = go(st, t, 0, 1); C.stDue(RULES, st, t); assert.deepEqual([st.c.far.got, st.c.far.m, st.c.far.l], [[1], 0, { t, r: 1, m: 8, i: 1 }], 'a third try always brings one'); at.push(1);
  /* with three left the last of the list is not among them: the second of [0, 2] */
  t = go(st, t, 19, 1); C.stDue(RULES, st, t); assert.deepEqual(st.c.far.got, [1, 2]); assert.deepEqual(C.stOnce(RULES, st), {}, 'no gain before all are there');
  t = go(st, t, 19, 0); C.stDue(RULES, st, t); t = go(st, t, 19, 0); C.stDue(RULES, st, t); assert.deepEqual(st.c.far.got, [1, 2, 0, 3]);
  assert.equal(go(st, t), 'all'); assert.deepEqual(C.stOnce(RULES, st), { tour: 1 }, 'once, for all of them');
});
test('nothing says what was thrown before the voyage is home, and a state read again is the same', () => {
  const st = state({ a1: 5 }), t = go(st, T0, 19, 2), kept = C.stClean(plain(st), 1); assert.deepEqual(kept.z, { a1: [20, 2] }); assert.deepEqual(kept.c, st.c);
  for (const v of [C.stView(RULES, st, T0), C.stMark(RULES, st, NEAR)]) assert.doesNotMatch(JSON.stringify(v), /20,2|"z"/);
  /* a save works out the same without writing it down */
  const a = C.stClean(plain(st), 1), b = C.stClean(plain(st), 1); C.stDue(RULES, a, t); C.stDue(RULES, b, t + 9 * DAY); assert.deepEqual(a.c, b.c);
  for (let k = 0; k < 200; k++) { const s = state({ a1: 5 }); let n = 0, w = T0; for (; ; n++) { const p = tripPick(RULES, s, 'a1', w); if (p.why) break; C.stUse(RULES, s, 'a1', p.p, w); s.z.a1 = p.z; w = p.p.b; C.stDue(RULES, s, w); } assert.ok(n >= 4 && n <= 12 && s.c.far.got.length === 4 && s.c.far.got[3] === 3 && new Set(s.c.far.got).size === 4); }
});
test('the record carries the words of what was found alone, the title with the last, and a number that goes up', () => {
  const st = state({ a1: 5, b3: 6 }); st.n.b3 = 3; const m0 = C.stMark(RULES, st, NEAR); assert.deepEqual([m0.w.far.f, m0.w.far.title, m0.f.num], [[], undefined, 3]); assert.doesNotMatch(JSON.stringify(m0), /spoon|Finder|"all"/);
  let t = go(st, T0, 19, 1); C.stDue(RULES, st, t); const m1 = C.stMark(RULES, st, NEAR); assert.deepEqual(m1.w.far.f.map(x => x.n), ['A hat']); assert.doesNotMatch(JSON.stringify(m1), /spoon|Finder/);
  for (const i of [0, 0, 0]) { t = go(st, t, 19, i); C.stDue(RULES, st, t); } const m = C.stMark(RULES, st, NEAR); assert.deepEqual(m.w.far.f.map(x => x.n), ['A hat', 'A spoon', 'A door', 'The last one']); assert.equal(m.w.far.title, 'the Finder'); assert.deepEqual(m.o, { tour: 1 });
  assert.equal(C.stMark(RULES, { ...state({ b3: 6 }), n: {} }, NEAR).f.num, 1); assert.equal(NEAR.far.w.f.length, 4, 'the pack’s own words stay as they are');
});

/* ── the game ── */
function game() {
  const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, Promise, isFinite, console, Date, RegExp };
  vm.createContext(ctx);
  vm.runInContext(`
    var DAY=864e5,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num0=v=>+v||0,esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),fmtDur=ms=>Math.round(ms/36e5)+' h',roman=n=>['','I','II','III','IV'][n]||'R'+n,RES=['food','oil','goods'];
    var sxN=(n,h)=>n&&n.sx&&n.sx.f&&n.sx.f[h]||0,sxC=(n,h)=>n&&n.sx&&n.sx.c?n.sx.c[h]:undefined,sxW=(n,h)=>n&&n.sx&&n.sx.w&&n.sx.w[h]||{};
    var XP_TEAM_F=['','exp','exp2','exp3'],xpTeamOpen=n=>n.teams>1,xpTeam3Open=n=>n.teams>2,xpTeam2=(n,now,b,t)=>'TEAM'+(t||2),xpExpCard=()=>'<div><p class="eyebrow xp-eb-a">At base camp</p><h2 class="xp-h" id="xp-exp-h">Packed and ready</h2><p class="xp-lede">Best odds: <b>50%</b>.</p></div><div class="xp-acts"><button>Send</button></div><p>rest</p>';
    ${cut('function expFree(', '\n')}
    var COMMIT_HOOKS=[],NOTIF_SOURCES=[],VIEWS_EXT={world:()=>'<h1>World</h1><div class="wr-grid">'},muCollection=()=>'TOP<div class="col-filters">F</div>',hero=n=>'<h1 class="hero-name">'+esc(n.name)+'</h1><p>x</p>',stockNow=n=>({...n.stock}),roundStock=s=>s,lacking=(k,s)=>Object.keys(k).filter(r=>!(s[r]>=k[r]));
    var REG_BY_ID={meridian:{},saffron:{}},mkRegName=r=>'Region '+r,wrlFlag=v=>v?JSON.parse(v):null,flagSVG=(f,t)=>'<svg aria-label="'+esc(t)+'"></svg>',READS=[],DOC=null,drawn=0,quietRender=()=>{drawn++;},S={mode:'world',view:'world',db:{doc:p=>({get:async()=>{READS.push(p);return {exists:!!DOC,data:()=>DOC};}})}},window={};
    ${part.replace(/^const /gm, 'var ')}`, ctx);
  return ctx;
}
const G = game(), H = 36e5, out = (o = {}) => ({ a: Date.now() - 9 * H, b: Date.now() + 39 * H, got: [], m: 0, ...o }), nat = (far, o = {}) => ({ name: 'Ourland', teams: 3, stock: { food: 100, oil: 5, goods: 7 }, sx: { f: { far: 1 }, c: far ? { far } : {}, w: { far: { n: 'Odd <things>', d: 'Found.', o: 'is away', b: 'The voyage is home.', c: { food: 15, oil: 8 }, of: 4, f: [] } } }, ...o });
test('one team is away while a voyage is out: the last one with nothing to do', () => {
  assert.equal(G.expFree(nat(null)), 1); assert.equal(G.expFree(nat(out())), 1); assert.equal(G.expFree(nat(out(), { exp: {} })), 2); assert.equal(G.expFree(nat(out(), { exp: {}, exp2: {} })), 0); assert.equal(G.expFree(nat(out(), { teams: 1 })), 0);
  for (const c of [out({ w: 1 }), out({ b: Date.now() - 1 })]) assert.equal(G.expFree(nat(c, { teams: 1 })), 1, 'home again');
  assert.equal(G.xvTeam(nat(out(), { exp3: {} })), 2); assert.match(G.xpTeam2(nat(out()), 0, null, 3), /third team<\/b> is away, back in <b data-live="exp" data-t="\d+">39 h/); assert.equal(G.xpTeam2(nat(out()), 0, null, 2), 'TEAM2');
  const h = G.xpExpCard(nat(out(), { teams: 1 })); assert.match(h, /In the field.*id="xp-exp-h">Your explorers are away<\/h2>.*The team is away, back in/); assert.doesNotMatch(h, /base camp|xp-acts|50%/); assert.match(h, /<p>rest<\/p>/); assert.match(G.xpExpCard(nat(out())), /At base camp/);
  assert.match(src, /<p class="eyebrow xp-eb-a">At base camp<\/p><h2 class="xp-h" id="xp-exp-h">Your explorers are packed and ready<\/h2><p class="xp-lede">/, 'the card still reads as the hook expects');
});
test('what it takes along is paid once for each voyage, and never below nothing', () => {
  const n = nat(out()); for (let i = 0; i < 3; i++) for (const f of G.COMMIT_HOOKS) f(n, null, Date.now()); assert.deepEqual(plain(n.stock), { food: 85, oil: 0, goods: 7 }); assert.equal(n.xvp, n.sx.c.far.a); assert.equal(n._stockSet, true);
  const paid = n.xvp; n.sx.c.far = out({ a: paid + 5 }); G.COMMIT_HOOKS[0](n, null, Date.now()); assert.equal(n.stock.food, 70, 'the next voyage is paid too'); n.sx.c.far = out({ a: paid }); G.COMMIT_HOOKS[0](n, null, Date.now()); assert.deepEqual([n.stock.food, n.xvp], [70, paid + 5], 'an earlier one never again'); const m = nat(null); G.COMMIT_HOOKS[0](m); assert.equal(m.xvp, undefined); G.COMMIT_HOOKS[0]({ name: 'x' });
  assert.deepEqual(plain(G.xvApi().lack({ stock: { food: 20, oil: 5 } }, { food: 15, oil: 8 })), ['oil']); assert.equal(G.xvApi().free(nat(out(), { teams: 1 })), false);
  const L = G.NOTIF_SOURCES[0]; assert.equal(L(nat(out()), Date.now()).length, 0); assert.equal(L(nat(out({ b: Date.now() - H })), Date.now())[0].txt, 'The voyage is home.'); assert.equal(L(nat(out({ b: Date.now() - 15 * DAY })), Date.now()).length, 0); assert.equal(L({}, 5).length, 0);
});
test('the Museum shows what was found, to whoever is looking', () => {
  assert.equal(G.muCollection({ n: nat(out()) }), 'TOP<div class="col-filters">F</div>', 'nothing while nothing was found'); assert.equal(G.muCollection({ n: { name: 'Other' } }), 'TOP<div class="col-filters">F</div>');
  const n = nat(out()); n.sx.w.far.f = [{ n: 'A <hat>', t: 'Worn.', p: 'M1 1h2' }, { n: 'A door', t: 'Shut.', p: '"><script>' }, 7]; const h = G.muCollection({ n });
  assert.match(h, /^TOP<section class="col-set xvc".*<\/section><div class="col-filters">/s); assert.match(h, /Odd &lt;things>/); assert.match(h, /2 \/ 4/); assert.match(h, /<path d="M1 1h2"\/>/); assert.match(h, /A &lt;hat>/); assert.doesNotMatch(h, /<script/); assert.match(src, /<div class="col-filters">/);
});
test('num: on the Nation page, and its list once there is one', async () => {
  const n = { name: 'A & B', sx: { f: { num: 3 }, w: { num: { n: 'Count {R}' } } } }; assert.match(G.hero(n), /<h1 class="hero-name">A &amp; B <span class="xv-n"><span>Count III<\/span><\/span><\/h1><p>x/); assert.equal(G.hero({ name: 'C' }), '<h1 class="hero-name">C</h1><p>x</p>'); assert.equal(G.xvNum({ sx: { f: { num: 2 } } }), '', 'no words, no number');
  assert.equal(G.VIEWS_EXT.world(), '<h1>World</h1><div class="wr-grid">'); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(plain(G.READS), ['rankWorld/top']); assert.equal(G.drawn, 0); G.VIEWS_EXT.world(); assert.equal(G.READS.length, 1, 'once an hour at the most');
  G.DOC = { w: { n: 'Count {R}', e: 'A list', h: 'The <highest>' }, l: [{ n: 4, nm: 'D', rg: 'saffron', f: '{"a":1}' }, { n: 2, nm: 'E', rg: 'gone' }, { n: 1, nm: 'F', rg: 'meridian' }] }; G.XVL.at = 0; G.VIEWS_EXT.world(); await new Promise(r => setTimeout(r, 5)); assert.equal(G.drawn, 1);
  const h = G.VIEWS_EXT.world(); assert.match(h, /^<h1>World<\/h1><section.*The &lt;highest>.*Flag of D.*Region saffron.*Count IV.*>F<.*Count I<.*<\/section><div class="wr-grid">$/s); assert.equal((h.match(/<li>/g) || []).length, 2);
});

/* ── the count ── */
test('the weekly count: at most ten, equals by Potentia, in the words that came with them; nothing before the first', async () => {
  const row = (i, n) => ({ id: 'u' + i, nm: 'N' + i, p: 1000 - i, ...(n ? { u: { n, w: NEAR.num.w } } : {}) }), all = rankAll([{ reg: 'meridian', rows: Array.from({ length: 20 }, (_, i) => row(i, i % 2 ? 1 + i % 4 : 0)) }, { reg: 'saffron', rows: [row(99, 9)] }]);
  const top = rankDocs(all, { at: 5 }).top; assert.equal(top.l.length, 10); assert.deepEqual(top.l.slice(0, 3), [{ n: 9, nm: 'N99', rg: 'saffron' }, { n: 4, nm: 'N3', rg: 'meridian' }, { n: 4, nm: 'N7', rg: 'meridian' }]); assert.deepEqual(top.w, { n: 'Count {R}', e: 'A list', h: 'The highest' }); assert.doesNotMatch(JSON.stringify(top), /u99|"u3"/, 'no uid');
  assert.equal(rankDocs(rankAll([{ reg: 'meridian', rows: [row(1)] }]), { at: 5 }).top, null); assert.ok(!('u' in rankDocs(all, { at: 5 }).pages[0].rows[0]));
  const docs = new Map(), db = { doc: p => ({ path: p, set: async v => void docs.set(p, v), get: async () => ({ exists: docs.has(p) }), delete: async () => void docs.delete(p) }), batch: () => { const l = []; return { set: (r, v) => l.push([r.path, v]), delete: r => l.push([r.path]), commit: async () => l.forEach(([p, v]) => v ? docs.set(p, v) : docs.delete(p)) }; } };
  await writeRank(db, rankDocs(all, { at: 5 })); assert.equal(docs.get('rankWorld/top').l.length, 10); await writeRank(db, rankDocs([], { at: 6 })); assert.ok(!docs.has('rankWorld/top'));
  assert.match(src, /const u=raws\[x\.id\]&&raws\[x\.id\]\.sx,k=u&&u\.f&&\+u\.f\.num\|\|0;/, 'the game hands the number over');
});
