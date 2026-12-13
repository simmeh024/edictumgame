// The computer nations' laws kept between visits (12 December 2026), the parts that run without a page: npcLive with
// what one page keeps and the next takes up (game/parts/js/2026-12-12-npc-laws-kept.js), cut from the game's source,
// run page after page over a stand-in for IndexedDB and the stub's early read. The nations' days here are a stand-in
// for npcStep that changes everything npcStep changes (figures, policies and their end days, laws, budget, the record of
// edicts, the history) and asks the world (the Great Statue's phase), so that a page that takes up kept days must come
// out exactly as a page that replays from day 0: the nations, npcRev and npcNext. test/npc-replay-page.mjs does the
// same with the game's own edicts in the browser.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = re => { const m = src.match(re); assert.ok(m, `source has ${re}`); return m[0]; };
const DAY = 864e5, EPOCH = Date.UTC(2026, 9, 25);

const CODE = sig => [
  line(/^function hash\(str\)\{[^\n]+/m), line(/^function rng\(seed\)\{[^\n]+/m),
  'const DAY=864e5,MAP_VER=7,ISSUES_RANDOM=Array.from({length:60},(_,i)=>({id:"is-"+i}));',
  line(/^const NPC_EPOCH=[^\n]+/m),
  line(/^let npcPool=null,npcRev=0,npcNext=0,npcBusy=false;/m), line(/^const NPCK=\{[^\n]+/m),
  cut('function npcPoolGet(){', '\nfunction npcPoolMake(){'),
  /* a pool made from every other edict, counted, so a page that takes up the kept one is seen not to make it */
  'let made=0;function npcPoolMake(){made++;return ISSUES_RANDOM.filter((_,i)=>i%2===0);}',
  line(/^function npcLawAt\(id,d\)\{[^\n]+/m),
  cut('function npcRun(x,now){', '\n/* a computer nation as it stood at time t'),
  cut('var NPC_SIG=', "\n/* the browser tests' window").replace("/*NPC_SIG*/''", JSON.stringify(sig)),
  /* the world's stand-ins, answering from W: the Great Statue's phase, the hemisphere, and the weeks this player hosts the
     Games (by the week of the law's own time, B1_AT, as gamesHosting does) */
  'var B1_AT=null;const GE=Date.UTC(2026,0,5),edOf=t=>Math.floor((t-GE)/(7*DAY)),edStart=e=>GE+e*7*DAY;',
  'const wndPhase=()=>W.phase,seaHemi=()=>W.hemi;function gamesHosting(n){return W.host.includes(edOf(B1_AT!=null?B1_AT:Date.now()));}',
  /* npcStep's stand-in: everything npcStep writes, by the day and the nation, and the world's answers */
  `function npcStep(x,d){
    const k0=B1_AT;B1_AT=npcLawAt(x.id,d);const host=gamesHosting(x);B1_AT=k0;
    const r=rng(hash(x.id+':law:'+d)),pool=npcPoolGet();x.extra=x.extra||{};
    for(const pk of Object.keys(x.extra))if(x.extra[pk]<=d){delete x.policies[pk];delete x.extra[pk];}
    if(r()<0.6){const is=pool[Math.floor(r()*pool.length)];x.laws=(x.laws||[]).concat({d,t:npcLawAt(x.id,d),id:is.id,fx:is.id+' in '+x.name}).slice(-4);}
    const pk='pol'+Math.floor(r()*6);if(r()<0.5){x.policies[pk]=true;x.extra[pk]=d+3;}else delete x.policies[pk];
    for(const k of Object.keys(x.s))x.s[k]=Math.round((x.s[k]+(r()-0.5)*6+(wndPhase()>=2?1:0)+(host?2:0)+(seaHemi()<0?0.5:0))*100)/100;
    if(r()<0.05)x.s.b=-0;
    x.budget={a:x.s.a/2,b:x.s.b};x.answered=[{id:'npc',fx:'founding'}].concat((x.laws||[]).map(l=>({id:l.id,fx:l.fx})));
    (x._hist=x._hist||[]).push({t:npcLawAt(x.id,d),s:{...x.s}});
  }`,
  'function npcSer(v){if(v===null)return "null";const t=typeof v;if(t==="number")return Object.is(v,-0)?"-0":String(v);if(t==="string")return JSON.stringify(v);if(Array.isArray(v))return "["+v.map(npcSer).join(",")+"]";if(t==="object")return "{"+Object.keys(v).map(k=>JSON.stringify(k)+":"+npcSer(v[k])).join(",")+"}";return t+":"+String(v);}',
  'return {NPCK,npcLive,npcKeyOf,npcWorldSig,upTo:npcUpTo,state:()=>npcSer(NPC_NATIONS),rev:()=>[npcRev,npcNext],made:()=>made,pool:()=>npcPool,nations:NPC_NATIONS,bump:()=>{npcRev++;}};'
].join('\n');

/* the browser: one stand-in IndexedDB (rlfDB's kv store) and localStorage, shared by the pages opened in it */
function browserKit() {
  const kv = new Map(), store = {}, idle = [], busy = { n: 0 };
  /* a put is kept at once and completes on a later turn, as IndexedDB's does; busy counts those still to complete */
  const db = { transaction: () => { const t = { objectStore: () => ({ put: (v, k) => { kv.set(k, structuredClone(v)); busy.n++; setTimeout(() => { busy.n--; if (t.oncomplete) t.oncomplete(); }, 0); } }) }; return t; } };
  return { kv, store, idle, db, busy };
}
/* a page in browser B at the world W ({phase, hemi, host: [weeks]}): the nations as the region makes them, and the
   stub's early read of what was kept (unless read is false: it came too late) */
function openPage(B, { sig = 'test-sig', region = 'meridian', world = {}, nations = 3, read = true, start } = {}) {
  const W = { phase: 0, hemi: 1, host: [], ...world };
  const win = { indexedDB: {}, __edictum: {}, requestIdleCallback: f => { B.idle.push(f); } };
  const reg = B.store['edictum.npc'];
  if (read && reg) { const v = B.kv.get('npc:' + reg); if (v) win.__edictum.npc = structuredClone(v); }
  const NPC = Array.from({ length: nations }, (_, i) => ({ id: 'npc-' + i, npc: true, name: 'Nation ' + i, s: { a: 40 + i, b: 50, c: 60 - i }, budget: { a: 1 }, policies: { base: true }, answered: [{ id: 'npc', fx: 'founding' }], ...(start ? start(i) : {}) }));
  const k = new Function('window', 'localStorage', 'rlfDB', 'structuredClone', 'REG', 'NPC_NATIONS', 'W', CODE(sig))(
    win, { getItem: x => Object.prototype.hasOwnProperty.call(B.store, x) ? B.store[x] : null, setItem: (x, v) => { B.store[x] = String(v); } },
    () => Promise.resolve(B.db), structuredClone, { id: region }, NPC, W);
  return { ...k, win, W };
}
/* run the page's quiet-time work (npcKeep), then let the stand-in's transactions complete: waited for, not timed, since
   on a busy runner the put's completion can come after a fixed few milliseconds (it did, 13 December 2026) */
async function quiet(B) {
  while (B.idle.length) B.idle.shift()();
  const tick = () => new Promise(r => setTimeout(r, 5));
  await tick();
  for (let i = 0; B.busy.n > 0 && i < 400; i++) await tick();
  assert.equal(B.busy.n, 0, 'the stand-in completed every put');
}
const at = d => EPOCH + d * DAY;

test('a page that takes up kept days holds the nations, npcRev and npcNext a replay from day 0 gives', async () => {
  const B = browserKit();
  let p = openPage(B); p.npcLive(at(4.5)); await quiet(B);
  assert.equal(p.NPCK.took, 0, 'nothing was kept yet');
  assert.ok(B.kv.get('npc:meridian'), 'the first page keeps what it worked out');
  assert.equal(B.store['edictum.npc'], 'meridian', 'and tells the stub which region to read');
  for (const day of [4.5, 4.9, 5.6, 9.2, 30.4, 120.7, 121.1]) {
    p = openPage(B); p.npcLive(at(day));
    const zero = openPage(browserKit()); zero.npcLive(at(day));
    assert.equal(p.state(), zero.state(), `day ${day}: the same nations`);
    assert.deepEqual(p.rev(), zero.rev(), `day ${day}: the same npcRev and npcNext`);
    assert.equal(p.NPCK.took, 3, `day ${day}: every nation took up the kept days`);
    assert.equal(p.made(), 0, `day ${day}: the kept pool is taken up, not made again`);
    /* a page that stepped on keeps its days, up to its latest law; one that had none to step keeps nothing new */
    const before = B.kv.get('npc:meridian').up; await quiet(B);
    assert.equal(B.kv.get('npc:meridian').up, Math.max(before, p.upTo()), `day ${day}: kept up to the latest law`);
    /* later calls in the same page step on as before */
    p.npcLive(at(day + 2.3)); zero.npcLive(at(day + 2.3));
    assert.equal(p.state(), zero.state(), `day ${day}, a later call: the same nations`);
    assert.deepEqual(p.rev(), zero.rev());
  }
});

test('kept days that are all there is to step count as a step: npcRev moves, as from day 0', async () => {
  const B = browserKit();
  openPage(B).npcLive(at(7.95)); await quiet(B);
  const p = openPage(B); p.npcLive(at(7.95));
  const zero = openPage(browserKit()); zero.npcLive(at(7.95));
  assert.equal(p.NPCK.took, 3);
  assert.deepEqual(p.rev(), zero.rev()); assert.equal(p.rev()[0], 1);
  assert.equal(p.state(), zero.state());
  const kept = B.kv.get('npc:meridian').at;await quiet(B);
  assert.equal(B.kv.get('npc:meridian').at, kept, 'a page with nothing new to step keeps nothing new');
});

test('kept days are taken up only where a replay from day 0 could not differ', async () => {
  const B = browserKit();
  openPage(B, { world: { phase: 1 } }).npcLive(at(10.5)); await quiet(B);
  const same = (o, took, label) => {
    const p = openPage(B, o); p.npcLive(at(o.day || 12.5));
    const zero = openPage(browserKit(), { ...o, read: false }); zero.npcLive(at(o.day || 12.5));
    assert.equal(p.NPCK.took, took, label + ': nations that took kept days');
    assert.equal(p.state(), zero.state(), label + ': the same nations'); assert.deepEqual(p.rev(), zero.rev(), label);
  };
  same({ world: { phase: 1 } }, 3, 'the same world');
  same({ world: { phase: 1, hemi: 1 } }, 3, 'the same world');
  same({ world: { phase: 2 } }, 0, 'the Great Statue in another phase');
  same({ world: { phase: 1, hemi: -1 } }, 0, 'another hemisphere');
  same({ world: { phase: 1 }, sig: 'other-build' }, 0, 'another build');
  same({ world: { phase: 1 }, nations: 4 }, 3, 'a nation that was not there');
  same({ world: { phase: 1 }, start: i => i === 1 ? { name: 'Renamed' } : {} }, 2, 'a nation that starts differently');
  same({ world: { phase: 1 }, day: 9.5 }, 0, 'a clock behind the kept days');
  same({ world: { phase: 1 }, read: false }, 0, 'a read that came too late');
});

test('the Games host counts week by week, up to the last day kept', async () => {
  const wk = d => Math.floor((at(d) - Date.UTC(2026, 0, 5)) / (7 * DAY));
  assert.equal(openPage(browserKit(), { world: { phase: 3, hemi: -1, host: [wk(2), wk(20)] } }).npcWorldSig(at(10)), `w3|h-1|g${wk(2)}`, 'the weeks up to the time given');
  const B = browserKit();
  openPage(B, { world: { host: [wk(3)] } }).npcLive(at(9.5)); await quiet(B);
  const same = (host, took, label) => {
    const p = openPage(B, { world: { host } }); p.npcLive(at(30.5));
    const zero = openPage(browserKit(), { world: { host } }); zero.npcLive(at(30.5));
    assert.equal(p.NPCK.took, took, label); assert.equal(p.state(), zero.state(), label + ': the same nations'); assert.deepEqual(p.rev(), zero.rev());
  };
  same([wk(3)], 3, 'the same week hosted');
  same([wk(3), wk(25)], 3, 'a week hosted after the kept days: taken up, and that week stepped as from day 0');
  same([], 0, 'the kept week no longer hosted');
  same([wk(3), wk(8)], 0, 'another week hosted within the kept days');
});

test('what is kept is the first call\'s own: not after a later step, nor when nothing was stepped', async () => {
  const B = browserKit();
  const p = openPage(B); p.npcLive(at(3.5)); p.npcLive(at(6.5));
  await quiet(B);
  assert.equal(B.kv.has('npc:meridian'), false, 'a later call stepped before the page was quiet: nothing kept');
  const q = openPage(B); q.npcLive(at(3.5)); await quiet(B);
  const v = B.kv.get('npc:meridian');
  assert.ok(v && v.up <= at(3.5) && v.n.every(e => e.ld === 3 || e.ld === 2), 'the first call\'s days');
  const u = openPage(B, { sig: '' }); u.npcLive(at(8.5)); await quiet(B);
  assert.equal(B.kv.get('npc:meridian').at, v.at, 'a page run unbuilt (no NPC_SIG) neither takes up nor keeps');
  assert.equal(u.NPCK.took, 0);
});

test('the stub\'s copy is let go of, and one that comes after the first call is not taken', () => {
  const B = browserKit(); openPage(B).npcLive(at(2.5));
  const p = openPage(B); p.npcLive(at(2.7));
  assert.equal(p.win.__edictum.npc, null); assert.equal(p.win.__edictum.npcDone, true);
});

test('build.py fills in the fingerprint once, and the stub reads what the game keeps', () => {
  const py = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
  assert.match(py, /NPC_MARK = "\/\*NPC_SIG\*\/''"/);
  assert.match(py, /script = script\.replace\(NPC_MARK, "'%s'" % hashlib\.sha256\(script\.encode\('utf-8'\)\)\.hexdigest\(\)\[:16\]\)/);
  assert.equal(src.split("/*NPC_SIG*/''").length, 2, 'the game marks it once');
  const stub = readFileSync(new URL('../src/stub.js', import.meta.url), 'utf8');
  assert.match(stub, /localStorage\.getItem\('edictum\.npc'\)/);
  assert.match(stub, /kv\.get\('npc:' \+ npcReg\)/);
  assert.match(stub, /!E\.npcDone\) E\.npc = h\.result/);
  assert.match(src, /localStorage\.setItem\('edictum\.npc',REG\.id\)/);
  assert.match(src, /put\(v,'npc:'\+REG\.id\)/);
});
