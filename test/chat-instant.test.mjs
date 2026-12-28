// The chat opens and sends at once (28 Dec 2026): the player's alliance chat is asked for with the others, from what this
// browser kept; alliance and diplomatic lines are kept on the device for that account and region alone, and go when the
// player leaves; a line shows the moment it is sent; and the drawer measures nothing before its new lines are in.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8'), game = gameSource();
const fast = read('../game/parts/js/2026-12-13-chat-load-fast.js'), part = read('../game/parts/js/2026-12-28-chat-instant.js');
const fn = name => { const m = new RegExp('(?:^|\\n)((?:async )?function ' + name + '\\()').exec(game); assert.ok(m, name); const i = m.index + m[0].length - m[1].length; let d = 0, j = game.indexOf('{', game.indexOf(')', i)); for (; j < game.length; j++) { if (game[j] === '{') d++; else if (game[j] === '}' && !--d) break; } return game.slice(i, j + 1); };
const line = name => { const m = new RegExp('(?:^|\\n)(const ' + name + '=[^\\n]*)').exec(game); assert.ok(m, name); return m[1]; };
const tick = () => new Promise(r => setImmediate(r));
const T0 = Date.now() - 1e6, say = (i, a = 'friend') => ({ id: 'l' + i, data: () => ({ a, nm: 'Ally', x: 'line ' + i, t: T0 + i * 1000 }) });
const DOC = (over = {}) => ({ ty: 'def', name: 'The Chat Pact', ld: 'friend', tg: 'TCP', mem: { me: { t: 5 }, friend: { t: 1 } }, ...over });

/* the two parts, and the functions of the game they work with, in a sandbox */
function kit({ idb, ctx: over } = {}) {
  const store = { v: idb }, feeds = [], timers = [], box = {};
  const q = path => { const o = { path, n: 0, orderBy: () => o, where: () => o, limit: n => { o.n = n; return o; }, as: k => { o.as = k; return o; }, onSnapshot: (next, fail) => { const L = { path, n: o.n, as: o.as, next, fail, stopped: false }; feeds.push(L); return () => { L.stopped = true; }; } }; return o; };
  const el = id => box[id] || null;
  const c = vm.createContext({ Map, Set, Promise, JSON, RegExp, Math, Date, Array, String, Number, Object, console, structuredClone,
    performance: { now: () => 1000 }, setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, clearTimeout() {}, requestIdleCallback: f => timers.push({ f, ms: 0 }), requestAnimationFrame: f => f(),
    document: { hidden: false, addEventListener() {}, getElementById: el, activeElement: null }, localStorage: { getItem: () => null, setItem() {} }, window: {},
    DAY: 864e5, PV: null, OBS: false, REG: { id: 'meridian' }, REG_BY_ID: { meridian: {} }, RGC_SHOW: 60, RGC_RETRY: 30000,
    RGC: { reg: 'meridian', list: [], pend: [], ready: true, open: true, tab: 'ally', adraft: {}, amsg: '', abusy: false }, RGS: [], CLK: {},
    S: { db: { collection: q }, uid: 'me', mode: 'world', nation: { founded: 2 }, view: 'nation' }, AL_TY_KEYS: ['def', 'trade', 'culture', 'research'],
    AL: { docs: new Map(), ready: false, ty: '', cty: '', draft: '', chat: { aid: '', list: [], kept: null, pend: [], ready: false, unsub: null, err: '', fails: 0, seen: 0 } },
    FA: { chat: { rid: '', list: [], kept: null, pend: [], ready: false, unsub: null, err: '', fails: 0 }, rels: new Map(), byAl: new Map(), priv: new Map(), draft: {}, f: {} }, FA_ID: /^[A-Za-z0-9]{20}$/, NVX: { ver: 0 },
    myId: () => 'me', gifOf: g => g || null, rgcCardOf: x => x, esc: s => String(s), gifHTML: () => '<gif>', sgSaverOn: () => false, dmBlocked: () => false,
    alMineAll: () => c.AL.ready ? [...c.AL.docs].map(([id, D]) => ({ id, srv: true, ty: D.ty, name: D.name, doc: D })) : [],
    alChatA: () => { const L = c.alMineAll(); return L.find(A => A.ty === c.AL.cty) || L[0] || null; }, alChatBgSync() {}, alChatSeen() {}, rgcBadge() {}, politics: () => ({ al: new Map() }), obsStaff: () => false,
    rgcOn: () => true, rgcPaint: () => { c.__painted++; }, rgcFoot() {}, rgcHead() {}, rgcTabsPaint() {}, rgcTab: () => c.RGC.tab, rgsOf: () => null, rgcTabs: () => [['region']], rgcConnect() {}, rgcRoam: () => false,
    rgcMnIds: () => [], rgcMnShow() {}, rgcGrow() {}, achPend: k => c.__ach.push(k), alErrText: e => e.message, faErr: e => e.message, toast: m => c.__toasts.push(m), alPaint: () => { c.__page++; }, render: () => { c.__page++; }, stickDown() {}, quietRender() {}, alTyping: () => false,
    alReq: d => new Promise((ok, no) => c.__sent.push({ d, ok, no })), faCall: d => new Promise((ok, no) => c.__sent.push({ d, ok, no })), faMnIds: () => [], rgwRank: () => 1, RK_MARK_VER: 2, faSeenSet() {}, faRepaint() {}, faChatShown: () => true, faChatWant: () => c.__want || '', faLineOf: d => ({ id: d.id, ...d.data() }), faMine: () => c.alMineAll(), faLive: R => R && R.st !== 'ended', rgcShake: id => c.__shook.push(id),
    rlfDB: () => Promise.resolve({ transaction: () => ({ objectStore: () => ({ get: () => { const r = {}; setImmediate(() => { r.result = store.v; r.onsuccess && r.onsuccess(); }); return r; }, put: v => { store.v = structuredClone(v); } }) }) }),
    __painted: 0, __page: 0, __ach: [], __sent: [], __toasts: [], __shook: [], ...over });
  vm.runInContext([fast, part, line('alChatLine'), ...['alChatConnect', 'alChatAsk', 'rgcAllyAll', 'rgcAllyOn', 'rgcAllyHeard', 'rgcAllySend', 'faChatSync', 'faChatAsk', 'faChatDraw', 'faDrawerSend'].map(fn)].join('\n'), c);
  const first = timers.shift().f;
  /* the timers waiting now, in turn */
  const flush = () => { for (const t of timers.splice(0)) t.f(); };
  return { c, box, feeds, timers, store, flush, read: async () => { first(); for (let i = 0; i < 4; i++) await tick(); }, run: s => vm.runInContext(s, c) };
}
const keptFor = (w = 'me|meridian', over = {}) => ({ v: 1, w, a: [['pact', DOC()]], m: [['al:pact', [1, 2, 3].map(i => ({ id: 'l' + i, a: 'friend', nm: 'Ally', x: 'line ' + i, t: T0 + i * 1000 }))]], ...over });
const ids = L => [...L].map(m => String(m.id));

test('asked for first: the alliances and the alliance’s chat go out beside the region’s, before its feeds', () => {
  const at = s => { const i = game.indexOf(s, game.indexOf('async function connect(){')); assert.ok(i > 0, s); return i; };
  assert.ok(at('try{rgcConnect();}catch(e){}') < at('try{alConnect();alChatConnect();}catch(e){}'));
  assert.ok(at('try{alConnect();alChatConnect();}catch(e){}') < at('const snap=await(early.me||'));
  assert.ok(at('try{alConnect();alChatConnect();}catch(e){}') < at(".as('region.nations')"));
  assert.match(fn('alTick'), /\|\|!AL\.ready\|\|!S\.ownIn\|\|/, 'and nothing is written over the nation before its own save has been read');
});

test('asked for first: before the server has given the alliances, the one this browser kept is shown and heard', async () => {
  const k = kit({ idb: keptFor() }); await k.read();
  const C = k.c.AL.chat;
  assert.equal(C.aid, 'pact'); assert.deepEqual(ids(C.list), ['l1', 'l2', 'l3'], 'its lines stand there at once');
  assert.equal(C.ready, false, 'they are not the server’s answer');
  assert.deepEqual(k.feeds.map(f => [f.path, f.as, f.n]), [['alliances/pact/chat', 'alliance.chat', 20]], 'and the chat is asked for');
  assert.equal(k.run('rgcAllyOn()').name, 'The Chat Pact'); assert.equal(k.run('rgcAllyAll()').length, 1, 'its tab is there, by its name');
  /* the server's list says the same: the listener that is already out stays */
  k.run("AL.docs=new Map([['pact',{ty:'def',name:'The Chat Pact',mem:{me:{t:5}}}]]);AL.ready=true;rgcAllyKeep();alChatConnect()");
  assert.equal(k.feeds.length, 1); assert.equal(k.feeds[0].stopped, false);
  k.feeds[0].next({ docs: [say(2), say(3), say(4)] });
  assert.equal(C.ready, true); assert.equal(C.err, ''); assert.equal(ids(C.list).at(-1), 'l4');
});

test('kept alliances: another account, another region, an observer, a nation founded since, or the server’s word: none', async () => {
  const got = async (idb, over, before = '') => { const k = kit({ idb, ctx: over }); if (before) k.run(before); await k.read(); return [k.run('rgcAllyKept()').length, k.feeds.length]; };
  assert.deepEqual(await got(keptFor()), [1, 1]);
  assert.deepEqual(await got(keptFor('someone|meridian')), [0, 0]);
  assert.deepEqual(await got(keptFor('me|mistral')), [0, 0]);
  assert.deepEqual(await got(keptFor(), { OBS: 'meridian' }), [0, 0]);
  assert.deepEqual(await got(keptFor(), { PV: { uid: 'me' } }), [0, 0]);
  assert.deepEqual(await got(keptFor(), {}, 'S.nation.founded=9e9'), [0, 0]);
  assert.deepEqual(await got(keptFor(), {}, "S.mode='readonly'"), [0, 0], 'nor before the game may write');
  assert.deepEqual(await got(keptFor(), {}, 'AL.ready=true'), [0, 0]);
  assert.deepEqual(await got({ v: 1, w: 'me|meridian', m: [] }), [0, 0], 'a copy from before this change holds none');
});

test('a player who has left: the refused channel shows nothing, and leaves the device', async () => {
  const k = kit({ idb: keptFor() }); await k.read();
  k.feeds[0].fail(new Error('permission-denied'));
  assert.deepEqual([k.c.AL.chat.aid, k.c.AL.chat.list.length, k.c.AL.chat.err], ['', 0, ''], 'no error either: the server’s list says what is theirs');
  assert.equal(k.run('rgcAllyOn()'), null);
  k.flush(); for (let i = 0; i < 3; i++) await tick();
  assert.equal(JSON.stringify(k.store.v).includes('line 1'), false);
  /* or the list comes first, without them in it */
  const j = kit({ idb: keptFor() }); await j.read();
  j.run('AL.ready=true;rgcAllyKeep();alChatConnect()');
  assert.equal(j.feeds[0].stopped, true); assert.equal(j.c.AL.chat.list.length, 0);
  j.flush(); for (let i = 0; i < 3; i++) await tick();
  assert.deepEqual([j.store.v.a.length, j.store.v.m.length], [0, 0]);
});

test('kept: the alliances, their channels and the diplomatic ones, on the device; those that ended go', async () => {
  const k = kit(); await k.read();
  k.c.AL.docs = new Map([['pact', DOC()]]); k.c.AL.ready = true; k.run('rgcAllyKeep()');
  const R1 = 'a'.repeat(20), R2 = 'b'.repeat(20);
  k.run(`rgcKeep('al:pact',[{id:'x1',x:'hi',t:Date.now()}]);rgcKeep('al:gone',[{id:'x2',x:'hi',t:1}]);rgcKeep('fa:${R1}',[{id:'x3',x:'hi',t:1}]);rgcKeep('fa:${R2}',[{id:'x4',x:'hi',t:1}]);rgcKeep('amb',[{id:'x5',x:'hi',t:1}])`);
  k.run('rgcAllyKeep()');
  k.c.FA.rels = new Map([[R1, { st: 'active' }], [R2, { st: 'ended' }]]); k.c.FA.byAl = new Map([['pact', new Set([R1, R2])]]); k.run('faKeptPrune()');
  k.flush(); for (let i = 0; i < 3; i++) await tick();
  assert.deepEqual(k.store.v.m.map(e => e[0]), ['al:pact', 'fa:' + R1]);
  assert.deepEqual([k.store.v.w, k.store.v.a.map(e => e[0] + '/' + e[1].name)], ['me|meridian', ['pact/The Chat Pact']]);
  assert.doesNotMatch(JSON.stringify(k.store.v), /x5/, 'the staff’s chats never are');
});

test('a channel that failed is asked for again, sooner first, and its lines stay', () => {
  const k = kit(); k.c.AL.docs = new Map([['pact', DOC()]]); k.c.AL.ready = true; k.run('alChatConnect()');
  k.feeds[0].next({ docs: [say(1), say(2)] }); k.timers.length = 0;
  k.feeds[0].fail(new Error('unavailable'));
  assert.equal(k.c.AL.chat.list.length, 2); assert.match(k.c.AL.chat.err, /could not be loaded/);
  assert.equal(k.timers.at(-1).ms, 3000); k.flush();
  assert.equal(k.feeds.length, 2); k.feeds[1].fail(new Error('unavailable')); assert.equal(k.timers.at(-1).ms, 6000);
  k.flush(); k.feeds[2].next({ docs: [say(1), say(2), say(3)] });
  assert.deepEqual([k.c.AL.chat.err, k.c.AL.chat.list.length], ['', 3]);
});

const writing = (k, id, value) => (k.box[id] = { id, value, focus() {} });
test('sent at once: an alliance line stands in its channel while it is on its way, and goes when the server’s comes', async () => {
  const k = kit(); k.c.AL.docs = new Map([['pact', DOC()]]); k.c.AL.ready = true; k.run('alChatConnect()'); k.feeds[0].next({ docs: [say(1)] });
  const ta = writing(k, 'rgc-ax', '  To the wall!  '), done = k.run('rgcAllySend()'), C = k.c.AL.chat;
  assert.deepEqual([C.pend.length, C.pend[0].x, ta.value, k.c.RGC.stick], [1, 'To the wall!', '', true], 'before the server has said a word');
  assert.deepEqual({ op: k.c.__sent[0].d.op, aid: k.c.__sent[0].d.aid, x: k.c.__sent[0].d.x }, { op: 'alPost', aid: 'pact', x: 'To the wall!' });
  /* the listener may bring it before the answer: by the same words, newer than what stood there */
  k.feeds[0].next({ docs: [say(1), { id: 'n1', data: () => ({ a: 'me', x: 'To the wall!', t: T0 + 9000 }) }] });
  assert.equal(C.pend.length, 0, 'never twice');
  k.c.__sent[0].ok({ ok: true, id: 'n1' }); await done;
  assert.deepEqual([C.pend.length, C.list.length, k.c.RGC.abusy], [0, 2, false]); assert.deepEqual(k.c.__ach, ['rch']);
  /* or the answer first: it waits for its id */
  ta.value = 'Again'; const two = k.run('rgcAllySend()'); k.c.__sent[1].ok({ ok: true, id: 'n2' }); await two;
  assert.equal(C.pend[0].id, 'n2');
  k.feeds[0].next({ docs: [say(1), { id: 'n2', data: () => ({ a: 'me', x: 'Again', t: T0 + 9900 }) }] });
  assert.equal(C.pend.length, 0);
});

test('refused: the line goes, its words come back to the box, and the reason is shown', async () => {
  const k = kit(); k.c.AL.docs = new Map([['pact', DOC()]]); k.c.AL.ready = true; k.run('alChatConnect()');
  const ta = writing(k, 'rgc-ax', 'Too fast'), done = k.run('rgcAllySend()');
  k.c.__sent[0].no(new Error('One message every few seconds.')); await done;
  assert.deepEqual([k.c.AL.chat.pend.length, ta.value, k.c.RGC.adraft.pact, k.c.RGC.amsg, k.c.RGC.abusy], [0, 'Too fast', 'Too fast', 'One message every few seconds.', false]);
  assert.deepEqual(k.c.__ach, []);
  /* words typed since are not written over */
  ta.value = 'Second'; k.c.RGC.adraft = {}; const two = k.run('rgcAllySend()'); ta.value = 'Third'; k.c.RGC.adraft.pact = 'Third';
  k.c.__sent[1].no(new Error('No.')); await two;
  assert.deepEqual([ta.value, k.c.RGC.adraft.pact], ['Third', 'Third']);
});

test('sent at once: the diplomatic channel, in the drawer and on the page, and the alliance’s page', async () => {
  const rid = 'c'.repeat(20), k = kit(); k.c.RGC.tab = 'fa-' + rid; k.c.__want = rid; k.c.FA.rels.set(rid, { id: rid, st: 'active' });
  k.run('faChatSync()'); assert.deepEqual(k.feeds.map(f => [f.path, f.n, f.as]), [['faRel/' + rid + '/chat', 20, 'relations.chat']]);
  k.feeds[0].next({ docs: [say(1)] });
  const ta = writing(k, 'rgc-fx', 'Greetings'), done = k.run('faDrawerSend()'), C = k.c.FA.chat;
  assert.deepEqual([C.pend[0].x, ta.value], ['Greetings', '']);
  k.c.__sent[0].no(new Error('Closed.')); await done;
  assert.deepEqual([C.pend.length, ta.value, k.c.FA.dmsg, k.c.__shook], [0, 'Greetings', 'Closed.', ['rgc-fform']]);
  k.c.FA.f.chat = 'From the page'; const p = k.run(`faPageSend('${rid}','From the page')`);
  assert.deepEqual([C.pend[0].x, k.c.FA.f.chat], ['From the page', '']); assert.match(k.run('faPendHTML(FA.chat)'), /class="fa-ln me pend"[\s\S]*From the page[\s\S]*Sending…/);
  k.c.__sent[1].ok({ ok: true, id: 'l1' }); await p; assert.equal(C.pend.length, 0, 'the listener had it already');
  k.c.AL.docs = new Map([['pact', DOC()]]); k.c.AL.ready = true; k.run('alChatConnect()');
  const a = k.run("alPageSend(alChatA(),'Muster')"); assert.match(k.run('alPendHTML(AL.chat)'), /class="al-msg me pend"[\s\S]*Muster/);
  k.c.__sent[2].no(new Error('No.')); await a;
  assert.deepEqual([k.c.AL.chat.pend.length, k.c.AL.draft, k.c.AL.busy, k.c.__toasts], [0, 'Muster', '', ['No.']]);
});

test('a channel opened again shows its kept lines at once; the empty words wait for the server', () => {
  const rid = 'd'.repeat(20), k = kit(); k.c.RGC.tab = 'fa-' + rid; k.c.__want = rid; k.c.FA.rels.set(rid, { id: rid, st: 'active' });
  k.run('faChatSync()'); k.feeds[0].next({ docs: [say(1), say(2)] }); k.c.__want = ''; k.run('faChatSync()');
  assert.equal(k.feeds[0].stopped, true); assert.equal(k.c.FA.chat.list.length, 0);
  k.c.__want = rid; k.run('faChatSync()');
  assert.deepEqual([ids(k.c.FA.chat.list), k.c.FA.chat.ready], [['l1', 'l2'], false]);
  assert.match(fn('rgcListHTML'), /tab==='ally'\?AL\.chat&&AL\.chat\.ready\?'No messages yet\. Say hello to your allies\.':'Opening the chat…'/);
  assert.match(fn('alChannelHTML'), /C\.ready\|\|C\.err\?'No messages yet/);
  assert.match(fn('rgcLookQuiet'), /C\.aid===A\.id&&!!C\.ready&&!C\.err/, 'no starters under a channel that is still opening');
});

test('drawn once: nothing is measured before the new lines are in, and the tab row is measured once a frame', () => {
  const p = fn('rgcPaint'), put = p.indexOf('rgcListPut(');
  assert.ok(put > 0);
  for (const m of p.matchAll(/scrollTop|scrollHeight|getBoundingClientRect|offset(Width|Height)/g)) if (m.index < put) assert.match(p.slice(p.lastIndexOf('const y=', m.index), m.index + 9), /const y=\(tab==='haps'\?!turned:!RGC\.stick&&!RGC\.goto\)\?body\.scrollTop/, 'only of a reader who has left the newest line');
  const t = fn('rgcTabsPaint'); assert.doesNotMatch(t, /rgcTabsArrows\(\)|rgcTabShow\(/);
  assert.match(fn('rgcTabsSoon'), /if\(rgcTabsF\)return;rgcTabsF=requestAnimationFrame/);
  assert.match(fn('rgcOpen'), /rgcViewport\(\);d\.hidden=false;[\s\S]*RGC\.same=!was;if\(!was\)rgcCut\(\);try\{rgcPaint\(\);\}finally\{RGC\.same=false;\}/);
});

test('the number on the Happenings tab never holds up the drawer', () => {
  const idle = []; let worked = 0, drawn = 0;
  const c = vm.createContext({ Date, String, Object, REG: { id: 'meridian' }, RGC: { open: true, hapMemo: { at: 0, k: '', list: [] } }, RGC_HAPS: 40, allNations: () => [1, 2], regionHaps: () => { worked++; return [{ t: 1 }]; }, rgcIdle: f => idle.push(f), rgcTabsPaint: () => { drawn++; }, rgcHapSoon: false });
  vm.runInContext(fn('rgcHaps'), c);
  assert.equal(c.rgcHaps(true).length, 0); assert.equal(c.rgcHaps(true).length, 0); assert.deepEqual([worked, idle.length], [0, 1], 'asked once, for an idle moment');
  idle.shift()(); assert.deepEqual([worked, drawn, c.rgcHaps(true).length], [1, 1, 1]);
  c.RGC.hapMemo.at = 1; assert.equal(c.rgcHaps(true).length, 1, 'the last list stands meanwhile'); assert.equal(c.rgcHaps().length, 1); assert.equal(worked, 2, 'the tab itself has a fresh one');
  c.REG.id = 'mistral'; assert.equal(c.rgcHaps(true).length, 0, 'never another region’s');
  assert.match(fn('rgcHapNew'), /rgcHaps\(true\)/); assert.match(fn('rgcHapsHTML'), /const L=rgcHaps\(\),/);
});

test('the newest first: the older lines wait out of the first picture, come in two steps, and move nothing the reader sees', () => {
  const make = (stick = true, over = {}) => {
    const k = kit(), on = new Set(), raf = [], idle = [], pins = [], b = { scrollTop: 500, get scrollHeight() { return on.has('rgc-cut1') ? 1000 : on.has('rgc-cut2') ? 2000 : 3000; } };
    const l = { classList: { add: x => on.add(x), remove: x => on.delete(x), contains: x => on.has(x) } }; b.querySelector = () => l;
    Object.assign(k.c, { requestAnimationFrame: f => raf.push(f), rgcIdle: f => idle.push(f), stickPin: x => pins.push(x) });
    Object.assign(k.c.RGC, { tab: 'region', stick, dock: { querySelector: q => q === '#rgc-body' ? b : l }, ...over }); k.run('rgcCut()');
    return { k, on, raf, idle, pins, b };
  };
  const a = make(); assert.deepEqual([[...a.on], a.raf.length, a.idle.length], [['rgc-cut1'], 1, 0], 'nothing more before the picture is on the screen');
  a.raf.shift()(); a.idle.shift()(); assert.deepEqual([[...a.on], a.pins.length], [['rgc-cut2'], 1]);
  a.idle.shift()(); assert.deepEqual([[...a.on], a.pins.length], [[], 2]); a.k.run('rgcUncut(true)'); assert.equal(a.pins.length, 2, 'nothing left to do');
  /* the reader scrolled up meanwhile: all of them at once, and the line under the eye stays where it was */
  const r = make(); r.k.c.RGC.stick = false; r.k.run('rgcUncut(true)'); assert.deepEqual([[...r.on], r.b.scrollTop, r.pins.length], [[], 2500, 0]);
  for (const over of [{ goto: 'l1' }, { full: true }, { tab: 'haps' }]) assert.equal(make(true, over).on.size, 0, JSON.stringify(over));
  assert.equal(make(false).on.size, 0, 'a reader who had left the newest line');
  const css = read('../game/parts/css/2026-12-28-chat-instant.css'); assert.match(css, /\.rgc-list\.rgc-cut1>li:nth-last-child\(n\+25\),\.rgc-list\.rgc-cut2>li:nth-last-child\(n\+45\)\{display:none\}/);
  assert.match(fn('rgcOpen'), /if\(!was\)rgcCut\(\);try\{rgcPaint\(\);/); assert.match(game, /set:v=>\{RGC\.stick=v;if\(!v\)rgcUncut\(true\);/);
  for (const f of ['rgcPaint', 'faRgcPaint']) assert.match(fn(f), /if\(RGC\.goto\)\{rgcUncut\(true\);const g=/, f + ': a line to be shown is in the picture');
});

test('drawn ahead: the shut drawer holds the lines it will open on, and forgets no choice of tab', () => {
  const k = kit(), list = { firstChild: 1 }, dock = { hidden: true, querySelector: () => list };
  Object.assign(k.c, { rgcDock: () => dock, rgcListHTML: tab => { k.c.__drew = tab; k.c.__mark = k.c.RGC.mark; return '<li>' + tab; }, rgcListPut: (l, h, same) => { l.h = h; l.same = same; }, rgcCh: () => k.c.RGC });
  Object.assign(k.c.RGC, { open: false, tab: 'fa-later', seen: 7, top: 9, mark: 0, markTop: 0 });
  k.run("rgcAhead('world')"); assert.equal(k.timers.length > 1, false, 'not a chat it would not open on');
  k.timers.length = 0; k.run("rgcAhead('region');rgcAhead('region')"); assert.equal(k.timers.length, 1);
  k.flush(); k.flush();
  assert.deepEqual([list.h, list.same, k.c.__mark, k.c.RGC.mark, k.c.RGC.tab], ['<li>region', true, 7, 0, 'fa-later'], 'the New divider where opening will put it; the tab chosen stays chosen');
  k.timers.length = 0; k.c.RGC.open = true; k.run("rgcAhead('region')"); assert.equal(k.timers.length, 0);
});
