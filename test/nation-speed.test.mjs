// Players found the Nation page laggy (30 Nov 2026). Measured on a live nation with ten edicts waiting: a click on Nation
// took 0.65-0.8 s of script, two thirds of it catching the desk up (syncInbox: a copy of the nation and every edict in
// the game asked whether it may come) three times over, and the 10-second clock froze the page for 0.6-0.9 s each time,
// most of it the region's economy worked out again because a growing nation changed its key every 10 seconds, and the
// blockade's war checks building the alliances' key from every nation's record thousands of times. Now the desk is kept
// while nothing that decides it moves, the economy's key counts people by the minute, the alliances are looked up from
// the same records without the key, the clock runs in one pass, Honours keeps its standing, the script's key is drawn
// when opened, and the page is in six tabs of which only the open one is built. The game's own code runs here, cut from
// the file.
//   node --test test/nation-speed.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return src.slice(a, b + to.length); };
const line = re => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
const SI = cut(html, 'const SI_KEEP=new WeakMap(),SI_GONE={};', '})(syncInbox);');
const POL = cut(html, 'function polFast(){', 'function politics(){\n  if(polMemo.v&&polMemo.k&&polSame(polMemo.f))return polMemo.v;');
const EPOCH = cut(html, 'function cityEpochKey(now){', '  return String(h>>>0);\n}');
const ACH = cut(html, 'function achGoalSig(){', '})(achState);');
const NV = cut(html, "const NV_TABS=[['overview','Overview']", '  return nvTabBar(T,x,notes)+nvBody(T,v,now);\n}');

const MIN = 60000, FREQ = 30;
function desk(over = {}) {
  const ctx = { S: { world: {}, civic: {}, mode: 'world' }, VIP_RUNS: [], drawn: 0, Object, Math, isFinite, Array, String, Set, JSON, AL: { rev: 0 }, TY: { rev: 0 }, JV: { rev: 0 }, npcRev: 0,
    clone: o => JSON.parse(JSON.stringify(o)),
    passHid: () => ctx.HID, HID: {}, awayIn: () => 0, awayOn: () => false, ...over };
  /* the desk as the game draws it: a copy with an edict for each slot due, at most five; full, its clock restarts now */
  ctx.syncInbox = (n, now) => {
    ctx.drawn++; if (!n || !Array.isArray(n.inbox)) return n; const f = n.freq * MIN, k = Math.floor((now - n.issueClock) / f); if (k <= 0) return n;
    const m = JSON.parse(JSON.stringify(n)); let t = m.issueClock, lost = false;
    for (let i = 0; i < k; i++) { t += f; if (m.inbox.length < 5) { m.inbox.push({ id: 'e' + m.issueSeq, at: t }); m.issueSeq++; m.issueClock = t; lost = false; } else { lost = true; break; } }
    if (lost) m.issueClock = now; return m;
  };
  vm.createContext(ctx); vm.runInContext(SI, ctx);
  return ctx;
}
const T0 = Date.UTC(2026, 10, 30, 12, 0, 5);
const nation = (o = {}) => ({ freq: FREQ, issueClock: T0 - 2 * FREQ * MIN - 1000, issueSeq: 3, inbox: [], answered: [], chain: [], updatedAt: 1, ...o });

test('the desk is caught up once while nothing that decides it moves: three asks of a page and the clock, one draw', () => {
  const c = desk(), n = nation();
  const a = c.syncInbox(n, T0), b = c.syncInbox(n, T0 + 5), d = c.syncInbox(n, T0 + 9000);
  assert.equal(c.drawn, 1, 'drawn once');
  assert.equal(a.inbox.length, 2, 'two edicts due');
  assert.equal(JSON.stringify(b), JSON.stringify(a), 'the same answer'); assert.equal(JSON.stringify(d), JSON.stringify(a));
  assert.notEqual(b, a, 'each a copy of its own'); b.inbox.push({ id: 'mine' }); assert.equal(c.syncInbox(n, T0 + 10).inbox.length, 2, 'what one caller does to its copy reaches no other');
  assert.equal(n.inbox.length, 0, 'the record itself is left as it was');
});

test('the first computed desk cannot mutate the cached arrivals', () => {
  const c = desk(), n = nation();
  const first = c.syncInbox(n, T0);
  first.inbox.splice(0, 1);
  first.inbox[0].id = 'changed';
  const again = c.syncInbox(n, T0 + 1000);
  assert.equal(c.drawn, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(again.inbox)), [{ id: 'e3', at: T0 - FREQ * MIN - 1000 }, { id: 'e4', at: T0 - 1000 }]);
});

test('what the record holds now shows in a kept answer: a save’s revision stamped on it in place, the Assembly’s copy', () => {
  const c = desk(), n = nation({ _rev: 3, _dirty: true, asm: { v: 1 } });
  const a = c.syncInbox(n, T0); assert.equal(a._rev, 3);
  n._rev = 4; n._dirty = false; n.asm = { v: 2 };
  const b = c.syncInbox(n, T0 + 1000); assert.equal(c.drawn, 1, 'still kept');
  assert.equal(b._rev, 4, 'the revision the save left'); assert.equal(b._dirty, false); assert.deepEqual(b.asm, { v: 2 });
  assert.deepEqual(b.inbox, a.inbox, 'with the desk as it was caught up'); assert.equal(b.issueSeq, a.issueSeq); assert.equal(b.issueClock, a.issueClock);
  delete n.asm; assert.equal('asm' in c.syncInbox(n, T0 + 2000), false, 'a field taken off the record is off the answer');
});

test('the desk is drawn again when anything that decides it moves', () => {
  const c = desk(), n = nation();
  c.syncInbox(n, T0); assert.equal(c.drawn, 1);
  c.syncInbox(n, T0 + MIN); assert.equal(c.drawn, 2, 'the next minute');
  c.syncInbox(n, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 3, 'the next edict slot');
  const n2 = nation(); c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 4, 'a new record (a save)');
  c.S.world = {}; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 5, 'the region’s records');
  c.S.civic = {}; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 6, 'the Assembly’s');
  c.HID = {}; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 7, 'the hidden nations');
  n2.inbox.push({ id: 'x', at: 1 }); c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 8, 'an edict put on the desk in place');
  n2.answered.push({ id: 'y', t: 2 }); c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 9, 'an answer recorded in place');
  n2.issueClock -= 1; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 10, 'the clock moved');
  c.VIP_RUNS.push([0, 1]); c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 11, 'a paid month');
  c.AL.rev++; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 12, 'the alliances');
  c.TY.rev++; c.JV.rev++; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 13, 'treaties and ventures');
  c.npcRev++; c.syncInbox(n2, T0 + MIN + FREQ * MIN); assert.equal(c.drawn, 14, 'the computer nations');
  c.syncInbox(n2, T0 + MIN + FREQ * MIN + 30000); assert.equal(c.drawn, 14, 'and kept again while nothing moves');
});

test('a desk with nothing due is the record itself, and is not drawn twice either', () => {
  const c = desk(), n = nation({ issueClock: T0 - 1000 });
  assert.equal(c.syncInbox(n, T0), n); assert.equal(c.syncInbox(n, T0 + 10), n); assert.equal(c.drawn, 1);
});

test('a full desk restarts its clock at the moment asked, as before, from the kept answer', () => {
  const c = desk(), n = nation({ issueClock: T0 - 9 * FREQ * MIN, inbox: [1, 2, 3, 4].map(i => ({ id: 'o' + i, at: i })) });
  const a = c.syncInbox(n, T0); assert.equal(a.issueClock, T0); assert.equal(a.inbox.length, 5);
  const b = c.syncInbox(n, T0 + 20000); assert.equal(c.drawn, 1, 'kept');
  assert.equal(b.issueClock, T0 + 20000, 'the clock restarts at this moment'); assert.deepEqual(b.inbox, a.inbox, 'the same desk');
  assert.equal(a.issueClock, T0, 'the kept answer is not changed');
});

test('anything odd is passed straight through', () => {
  const c = desk();
  c.syncInbox(nation(), undefined); c.syncInbox(nation(), NaN); c.syncInbox(null, T0); c.syncInbox({ inbox: null }, T0);
  assert.equal(c.drawn, 4);
});

test('it wraps every other wrapper (it comes after the last), and the 10-second clock runs in one pass', () => {
  const at = html.indexOf('const SI_KEEP=new WeakMap(),SI_GONE={};'), after = html.slice(at);
  assert.ok(!/\nsyncInbox=\(f=>/.test(after.slice(after.indexOf('})(syncInbox);') + 14)), 'no syncInbox wrapper after it');
  assert.ok(html.lastIndexOf('\nsyncInbox=(f=>') < at || html.lastIndexOf('\nsyncInbox=(f=>') === at + SI.indexOf('\nsyncInbox=(f=>'));
  assert.match(after, /\ntick=\(f=>function\(\)\{return passRun\(f,this,arguments\);\}\)\(tick\);/);
  assert.ok(!/\ntick=\(f=>/.test(after.slice(after.indexOf('})(tick);') + 9)), 'no tick wrapper after it');
});

test('the alliances are looked up from the same records without building their key again', () => {
  const ctx = { S: { nation: { updatedAt: 5 }, world: {}, mode: 'world' }, AL: { docs: {}, rev: 1 }, TY: { rev: 1 }, JV: { rev: 1 }, npcRev: 0, TERR_AT: null, npcDown: () => ctx.down, down: new Set() };
  vm.createContext(ctx); vm.runInContext(POL.replace(/function politics\(\)\{[\s\S]*$/, ''), ctx);
  const f = ctx.polFast();
  assert.equal(ctx.polSame(f), true);
  for (const [what, change] of [['own record', () => { ctx.S.nation = { updatedAt: 5 }; }], ['own record saved in place', () => { ctx.S.nation.updatedAt = 6; }],
    ['region', () => { ctx.S.world = {}; }], ['a computer nation fell', () => { ctx.down = new Set(['npc-ost']); }], ['alliances', () => { ctx.AL.rev++; }], ['alliance docs', () => { ctx.AL.docs = {}; }], ['treaties', () => { ctx.TY.rev++; }],
    ['ventures', () => { ctx.JV.rev++; }], ['computer nations', () => { ctx.npcRev++; }], ['mode', () => { ctx.S.mode = 'local'; }]]) {
    const g = ctx.polFast(); change(); assert.equal(ctx.polSame(g), false, what);
  }
  assert.equal(ctx.polSame(null), false);
  /* politics() asks it first; both of its answers (kept and new) are stamped; polMemo.k='' still forgets */
  const P = html.slice(html.indexOf('function politics(){'), html.indexOf('function politics(){') + 6000);
  assert.match(P, /^function politics\(\)\{\n  if\(polMemo\.v&&polMemo\.k&&polSame\(polMemo\.f\)\)return polMemo\.v;/);
  assert.match(P, /if\(polMemo\.k===k&&polMemo\.v\)\{polMemo\.f=polFast\(\);return polMemo\.v;\}/);
  assert.match(P, /return \(polMemo=\{k,v:\{al,of,seat,wait\},f:polFast\(\)\}\)\.v;/);
});

test('the economy’s key counts each nation’s people as at the start of the minute, so the 10-second clock leaves it', () => {
  const nat = [{ id: 'a', npc: false, n: { updatedAt: 3, cities: [], pop: 1 } }, { id: 'b', npc: false, n: { updatedAt: 4, cities: [], pop: 2 } }];
  const ctx = { allNations: () => nat, ldrMix: h => h, hash: s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }, cityLabel: () => '',
    popNow: (n, t) => n.pop * (1 + (t - T0) / 1e7), Math, String, Array };
  vm.createContext(ctx); vm.runInContext(EPOCH, ctx);
  const t = Math.floor(T0 / MIN) * MIN, k = ctx.cityEpochKey(t + 1000);
  for (const s of [10, 20, 30, 40, 50]) assert.equal(ctx.cityEpochKey(t + s * 1000), k, s + ' s later, growing');
  assert.notEqual(ctx.cityEpochKey(t + MIN + 1000), k, 'the next minute');
  nat[0].n.updatedAt = 9; assert.notEqual(ctx.cityEpochKey(t + 1000), k, 'a saved record');
});

test('Honours keeps a nation’s standing while its record, the region, the Assembly, your own and the minute stay', () => {
  const ctx = { S: { world: {}, civic: {}, nation: {} }, Date, Math, String, made: 0, WeakMap, ACH: [{ g: 3 }, { g: 10 }] };
  ctx.achState = x => { ctx.made++; return { rows: [], x }; };
  vm.createContext(ctx); vm.runInContext(ACH, ctx);
  const n = { updatedAt: 1 }, x = { id: 'me', n, me: true };
  const a = ctx.achState(x); ctx.achState({ id: 'me', n, me: true }); assert.equal(ctx.made, 1);
  ctx.achState({ id: 'me', n, me: false }); assert.equal(ctx.made, 2, 'as a visitor sees it');
  ctx.S.world = {}; ctx.achState(x); assert.equal(ctx.made, 3, 'the region');
  ctx.S.civic = {}; ctx.achState(x); assert.equal(ctx.made, 4, 'the Assembly');
  ctx.S.nation = {}; ctx.achState(x); assert.equal(ctx.made, 5, 'your own record (what you hold yourself)');
  n.updatedAt = 2; ctx.achState(x); assert.equal(ctx.made, 6, 'saved in place');
  ctx.achState({ id: 'me', n: null }); assert.equal(ctx.made, 7, 'no record: passed through');
  ctx.achState(x); assert.equal(ctx.made, 7);
  ctx.ACH[1].g = 1; ctx.achState(x); assert.equal(ctx.made, 8, 'an achievement’s goal changed');
  assert.equal(a.x, x);
});

function tabs(over = {}) {
  const ran = {};
  const ctx = { S: { nation: { name: 'Eternia', s: {}, wrp: [] }, uid: 'me' }, ran, wars: [],
    nationNotes: () => over.notes ?? '<button class="notice">2 edicts</button>', firstStepsCard: () => '', hero: () => '<section class="hero"></section>', freedoms: () => '<section class="freedoms"></section>',
    describe: () => ['A nation.'], scrCard: () => '', vlFactbook: (x, h) => h, vlOverview: (x, ps) => ps, factbook: () => '<aside class="factbook"></aside>',
    territorySection: () => '<section class="section ter"></section>', nbSection: () => '<section class="section nb"></section>', citiesSection: () => '<section class="section cit"></section>',
    growthSection: () => '<section class="section gro"></section>', legislation: () => '<section class="section leg"></section>',
    runHooks: (L, x, now) => L.map(f => f(x, now)), nvArrange: B => B.map(b => b[1]).join(''), wrWarsOf: () => ctx.wars, myId: () => 'me', setTimeout: () => 0, nvHash: () => {}, NATION_SECTIONS: [], Array, String, Object };
  vm.createContext(ctx); vm.runInContext(NV.replace(/^const /gm, 'var '), ctx);
  const hook = (t, k) => ctx.NATION_SECTIONS.push(ctx.nvTag(t, () => { ran[k] = (ran[k] || 0) + 1; return `<section class="section ${k}"></section>`; }));
  hook('honours', 'mu'); hook('honours', 'ach'); hook('overview', 'fp'); hook('people', 'dorm'); hook('laws', 'asm'); hook('overview', 'dsp'); hook('land', 'sp'); hook('land', 'prv');
  hook('honours', 'cu'); hook('honours', 'pp'); hook('war', 'wars'); hook('people', 'ppc');
  ctx.NATION_SECTIONS.push(() => { ran.untagged = (ran.untagged || 0) + 1; return '<section class="section new"></section>'; });
  return ctx;
}
const view = (c, t) => { c.NV.tab = t; return c.nationView({ inbox: [1, 2] }, T0); };

test('only the open tab is built: its own sections and hooks, nothing of the others', () => {
  const c = tabs();
  const o = view(c, 'overview');
  assert.match(o, /class="hero"/); assert.match(o, /class="factbook"/); assert.match(o, /class="nv-notes"/); assert.match(o, /section fp/); assert.match(o, /section dsp/);
  assert.match(o, /section ter/, 'the territory and its map stay on the Overview (they ready the World map)');
  assert.match(o, /section new/, 'a section that names no tab is the Overview’s');
  assert.doesNotMatch(o, /section (nb|cit|gro|leg|mu|ach|asm|sp|prv|cu|pp|wars|ppc|dorm)"/);
  assert.deepEqual(Object.keys(c.ran).sort(), ['dsp', 'fp', 'untagged']);
  for (const k of Object.keys(c.ran)) delete c.ran[k];
  const L = view(c, 'land');
  assert.doesNotMatch(L, /section ter/); assert.match(L, /section nb/); assert.match(L, /section cit/); assert.match(L, /section sp/); assert.match(L, /section prv/);
  assert.doesNotMatch(L, /class="hero"|class="nv-notes"/);
  assert.deepEqual(Object.keys(c.ran).sort(), ['prv', 'sp']);
  for (const [t, want] of [['people', ['gro', 'dorm', 'ppc']], ['laws', ['leg', 'asm']], ['honours', ['mu', 'ach', 'cu', 'pp']]]) {
    const h = view(c, t); for (const k of want) assert.match(h, new RegExp('section ' + k + '"'), t + ': ' + k);
  }
});

test('the tab bar: six tabs, War only once there has been a war, a dot on Overview while something waits elsewhere', () => {
  const c = tabs();
  let h = view(c, 'overview');
  assert.deepEqual([...h.matchAll(/data-act="nv-tab" data-v="(\w+)"/g)].map(m => m[1]), ['overview', 'land', 'people', 'laws', 'honours']);
  assert.match(h, /id="nv-tab-overview" class="gv-tab nv-tab on"[^>]*aria-selected="true"/);
  assert.doesNotMatch(h, /gv-dot/, 'no dot on the tab being read');
  h = view(c, 'land'); assert.match(h, /data-v="overview"[^>]*>Overview<i class="gv-dot"/, 'something waits: a dot on Overview');
  c.S.nation.wrp = [{ id: 'x' }]; h = view(c, 'war');
  assert.match(h, /data-v="war"/); assert.match(h, /section wars/); assert.doesNotMatch(h, /nv-war-dot/, 'no war on: no red dot');
  c.wars.push({ id: 'y' }); assert.match(view(c, 'war'), /nv-war-dot/);
  c.S.nation.wrp = []; c.wars.length = 0;
  h = view(c, 'war'); assert.equal(c.NV.tab, 'overview', 'War without a war: back to the Overview'); assert.match(h, /class="hero"/);
});

test('a drawing that comes out the same again keeps last time’s markup, so the page’s patch keeps it', () => {
  const SD = cut(html, 'const SAME_DRAW=new Map(),SAME_RE=', '\n  return h;\n}');
  const PS = cut(html, 'const PASS={d:0,m:null,n:null,w:null,h:null};', 'const terrCache=new Map();');
  const ctx = { S: { nation: {}, world: {} }, HIDN: { w: {} }, Map, Set, String };
  vm.createContext(ctx); vm.runInContext((PS + '\n' + SD).replace(/^const /gm, 'var '), ctx);
  let seq = 0; const seal = (k = 'A') => `<svg><defs><linearGradient id="ids${++seq}"/></defs><path fill="url(#ids${seq})" d="${k}"/></svg>`;
  const inPass = f => ctx.passRun(f, null, []);
  const a = inPass(() => ctx.sameDraw('foil|X', seal()));
  const b = inPass(() => ctx.sameDraw('foil|X', seal()));
  assert.equal(b, a, 'the same drawing: last time’s markup, ids and all');
  const c = inPass(() => ctx.sameDraw('foil|X', seal('B')));
  assert.notEqual(c, a); assert.match(c, /d="B"/, 'a changed drawing is the new one');
  const [d, e] = inPass(() => [ctx.sameDraw('foil|X', seal('B')), ctx.sameDraw('foil|X', seal('B'))]);
  assert.equal(d, c, 'the first copy in a drawing keeps last time’s');
  assert.notEqual(e, d, 'a second copy in the same drawing has ids of its own'); assert.notEqual(e.match(/ids\d+/)[0], d.match(/ids\d+/)[0]);
  const f = ctx.sameDraw('foil|X', seal('B')); assert.match(f, new RegExp('ids' + seq + '"'), 'outside a page’s drawing: always a fresh one');
  assert.equal(inPass(() => ctx.sameDraw('fp|X', '')), ''); assert.equal(inPass(() => ctx.sameDraw('fp|X', null)), null);
  for (const w of ['idFoil', 'fingerprintSVG', 'ppCoverSVG']) assert.match(html, new RegExp('\\n' + w + '=\\(f=>function\\([^)]*\\)\\{[^\\n]*sameDraw\\('), w);
});

test('the wiring: hash, jumps, tutorial, no jump bar, the script key drawn when opened, every hook says its tab', () => {
  assert.match(html, /\nVIEW_HASH_FN\.nation=\(\)=>'nation'\+\(NV\.tab==='overview'\?'':'\/'\+NV\.tab\);/);
  assert.match(html, /\nuxJump=\(f=>function\(target\)\{if\(typeof target==='string'\)try\{nvFind\(target\);\}catch\(e\)\{\}return f\.apply\(this,arguments\);\}\)\(uxJump\);/);
  assert.match(html, /\ntutGo=\(f=>function\(v,b,to\)\{if\(v==='nation'&&to/);
  assert.match(html, /\nuxPrimarySections=\(f=>function\(rows,view\)\{return view==='nation'&&document\.getElementById\('nv-tabs'\)\?\[\]/);
  assert.match(html, /<summary>\$\{me\?'The key to our letters':'The key to their letters'\}<\/summary>\$\{S\.scrKey\?scrKey\(sp\):''\}<\/details>/);
  assert.match(html, /contains\('scr-keyd'\)\)\{S\.scrKey=d\.open;if\(d\.open&&!d\.querySelector\('\.scr-k'\)\)render\(\);\}/);
  const pushes = [...html.matchAll(/\nNATION_SECTIONS\.(?:push|unshift)\(([^\n]{0,40})/g)].map(m => m[1]);
  assert.equal(pushes.length, 23, 'the airline (2026-12-29-airline-studio.js) is the 23rd');
  for (const p of pushes) assert.match(p, /^nvTag\('(overview|land|people|laws|honours|war)',/, p);
});
