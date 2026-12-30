// Letters between nations: how the player's own copy is kept (dmNorm, dmTrim) and their letter settings cleaned
// (dmxClean), evaluated from the game's own source. Run with: node --test test/letters.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const html = gameSource(), src = html.match(/<script>([\s\S]*)<\/script>\s*$/)[1];
const fn = name => { const i = src.indexOf('function ' + name + '('), j = src.indexOf('\n}\n', i); assert.ok(i >= 0 && j > i, name); return src.slice(i, j + 2); };
const line = start => { const i = src.indexOf(start), j = src.indexOf('\n', i); assert.ok(i >= 0, start); return src.slice(i, j); };
const ctx = vm.createContext({});
vm.runInContext(`${line('const DM_PEER_KEEP=')}
${line('const DM_LABELS=')}
${line('function dmImageOK(')}
${line('const dmUid=')}
${line('const esc = ')}
${line('const DM_B=')}
${line('const DM_BUL=')}
${line('function dmInline(')}
${line('function dmPlain(')}
function num0(v){return typeof v==='number'&&isFinite(v)?v:0;}
${fn('dmNorm')}${fn('dmxClean')}${fn('dmTrim')}${fn('dmRich')}
this.api={dmNorm,dmxClean,dmTrim,dmRich,dmPlain,DM_PEER_KEEP,DM_ALL_KEEP,DM_MAX,DM_CHARS};`, ctx);
const { dmNorm, dmxClean, dmTrim, dmRich, dmPlain, DM_PEER_KEEP, DM_ALL_KEEP, DM_MAX, DM_CHARS } = ctx.api;
const plain = o => JSON.parse(JSON.stringify(o));

test('a delivered computer-nation letter appears in its thread and respects blocks',()=>{
  const c=vm.createContext({Map,Set,Date,S:{uid:'reader',nation:{}},LT:{list:[{id:'letter',by:'npc-cloudspine-saaveri',t:100,x:'A letter'}],older:{},groups:{}},NPC_SET:new Set(['npc-cloudspine-saaveri']),DM_SOURCES:[],myId:()=> 'reader',dmx:n=>n.dmx||{},allNations:()=>[{id:'npc-cloudspine-saaveri',npc:true}],findNation:id=>id==='npc-cloudspine-saaveri'?{id,npc:true}:null,ltStart:()=>{},isOffice:()=>false,dmOff:()=>false,isStaff:()=>false,xnLoad:()=>{}});
  vm.runInContext(fn('dmThreads'),c);
  const messages=c.dmThreads(200).get('npc-cloudspine-saaveri');
  assert.equal(messages.length,1);assert.equal(messages[0].x,'A letter');assert.equal(messages[0].mine,false);
  c.S.nation.dmx={bl:['npc-cloudspine-saaveri']};assert.equal(c.dmThreads(200).size,0);
});

test('a letter from a player of another region is kept, whoever wrote it, and asked for by name', () => {
  /* the owner, 30 December 2026: "allow players to message anyone anywhere"; before, only staff's and mentors' */
  const asked = [], l = (id, by, o = {}) => ({ id, by, t: 100, x: 'From ' + by, ...o });
  const c = vm.createContext({ Map, Set, Date, S: { uid: 'me', nation: {}, mod: { hid: { hidden: true } } }, LT: { list: [l('1', 'near'), l('2', 'far'), l('3', 'hid'), l('4', 'npc-old-region'), l('5', 'far', { g: { id: 'gr:x-3', m: ['me', 'far', 'near'], nm: 'Three' } }), l('6', 'bad')], older: {}, groups: {} },
    NPC_SET: new Set(), DM_SOURCES: [], myId: () => 'me', dmx: n => n.dmx || {}, allNations: () => [{ id: 'near', n: {} }], findNation: id => id === 'near' ? { id, n: {} } : null, ltStart() {}, isOffice: () => false, dmOff: () => false, xnLoad: id => asked.push(id) });
  c.S.nation.dmx = { bl: ['bad'] }; vm.runInContext(fn('dmThreads'), c); const th = c.dmThreads(200);
  assert.deepEqual([...th.keys()].sort(), ['far', 'gr:x-3', 'near'], 'not one an admin hid, one blocked, or a computer nation left behind');
  assert.equal(th.get('gr:x-3')[0].from, 'far'); assert.deepEqual([...new Set(asked)], ['far']);
});

test('a player of any region is found by the first letters of the name', async () => {
  const names = { f1: ['Selenia', 'frostmarch'], f2: ['selby', 'coral'], f3: ['New Selwick', 'coral'], f4: ['Selhid', 'coral'], f5: ['Selblock', 'coral'], near: ['Selnear', 'meridian'], me: ['Selme', 'meridian'] }, asked = [];
  const query = w => ({ where: (f, op, v) => query({ ...w, [op]: v }), orderBy: () => query(w), limit: k => ({ get: async () => { asked.push(w['>=']); return { docs: Object.entries(names).filter(([, [n]]) => n >= w['>='] && n <= w['<=']).slice(0, k).map(([id, [name, reg]]) => ({ id, data: () => ({ name, reg }) })) }; } }) });
  const c = vm.createContext({ Map, Set, Date, Promise, setTimeout, clearTimeout, S: { mode: 'world', dmQ: '', mod: { f4: { hidden: true } }, db: { collection: n => { assert.equal(n, 'summaries'); return query({}); } } }, OBS: '', XN: new Map(), painted: 0, last: {},
    myId: () => 'me', findNation: id => id === 'near' ? { id, n: { name: 'Selnear' } } : null, dmBlocked: id => id === 'f5', dmOthers: () => [{ id: 'near', n: { name: 'Selnear' } }], dmLastTimes: () => c.last, onlSeen: () => false, dmPickPaint: () => { c.painted++; } });
  const at = src.indexOf('const XNS='), to = src.indexOf('function dmPickRows(){'); assert.ok(at > 0 && to > at);
  vm.runInContext(line('function xnKeep(') + '\n' + src.slice(at, to) + 'Object.assign(this,{XNS,xnWords,xnKnown,xnFetch,xnAsk,dmPickList});', c);
  assert.deepEqual(plain(c.xnWords('new selwick')), ['new selwick', 'New selwick', 'New Selwick', 'NEW SELWICK']); assert.deepEqual(plain(c.xnWords('Sel')), ['Sel', 'sel', 'SEL']);
  c.S.dmQ = 'sel'; assert.deepEqual(plain(c.dmPickList().map(o => o.y.id)), ['near'], 'the own region is there at once');
  await c.xnFetch('sel'); assert.deepEqual(plain(c.dmPickList().map(o => [o.y.id, o.g])), [['near', ''], ['f2', 'In every region'], ['f1', 'In every region']], 'then the others: not one blocked, one an admin hid, or this nation');
  const k = asked.length; assert.equal(k, 3); await c.xnFetch('seleni'); c.S.dmQ = 'seleni'; assert.deepEqual(plain(c.dmPickList().map(o => o.y.id)), ['f1']); assert.equal(asked.length, k, 'a longer word is answered from a whole answer');
  await c.xnFetch('new s'); c.S.dmQ = 'New S'; assert.deepEqual(plain(c.dmPickList().map(o => o.y.id)), ['f3']);
  c.last = { f1: 5 }; c.S.dmQ = ''; assert.deepEqual(plain(c.dmPickList().map(o => [o.y.id, o.g])), [['f1', 'Written to lately'], ['near', 'Player nations']], 'one written to lately is there without a search');
  c.S.dmQ = 'sel'; assert.deepEqual(plain(c.dmPickList().map(o => o.y.id)), ['near', 'f1', 'f2'], 'and once only in a search');
  c.S.mode = 'local'; const n = asked.length; await c.xnFetch('zed'); assert.equal(asked.length, n, 'nothing is asked without the online game');
});

test('the unread count holds only letters the list shows, so opening them always clears it',()=>{
  /* the owner, 6 December 2026: "it shows I have an unread message but I do not, all is read" */
  const th=new Map([
    ['bob',[{from:'bob',t:10,mine:false},{from:'bob',t:20,mine:false}]],
    ['muted',[{from:'muted',t:10,mine:false}]],
    ['shelved',[{from:'shelved',t:10,mine:false}]],
    ['gone',[{from:'gone',t:10,mine:false}]],
    ['npc-old-region',[{from:'npc-old-region',t:10,mine:false}]],
    ['office:treasury',[{from:'office:treasury',t:10,mine:false}]],
    ['gr:abc-3',[{from:'dan',t:10,mine:false},{from:'me',t:12,mine:true}]]]);
  const nations=new Set(['bob','muted','shelved']);
  const c=vm.createContext({S:{nation:{seenDm:{},dmx:{mu:{muted:1},arc:{shelved:15}}}},dmThreads:()=>th,dmx:n=>n.dmx||{},dmMuted:id=>!!(c.S.nation.dmx.mu||{})[id],
    dmFind:id=>nations.has(id)?{id}:null,isOffice:id=>id.startsWith('office:'),dmIsGroup:id=>id.startsWith('gr:')});
  vm.runInContext([line('function dmArchived('),line('function dmUnreadIn('),line('function dmListed('),line('function dmUnread(')].join('\n'),c);
  assert.equal(c.dmUnread(100),4,'bob’s two, the office’s and the group’s: not the muted, the archived, a nation since gone or a computer nation left behind');
  for(const id of ['gone','npc-old-region'])assert.equal(c.dmListed(id),false,id+' has no row in the list');
  for(const id of ['bob','office:treasury','gr:abc-3'])assert.equal(c.dmListed(id),true,id);
  /* reading what the list shows clears the count */
  c.S.nation.seenDm={bob:20,'office:treasury':10,'gr:abc-3':12};assert.equal(c.dmUnread(100),0);
  /* an archived conversation comes back, and counts, with its next letter */
  th.get('shelved').push({from:'shelved',t:30,mine:false});assert.equal(c.dmUnread(100),2);
  /* marked unread by hand: one, until read */
  c.S.nation.seenDm.shelved=30;c.S.nation.dmx.ur={bob:1};assert.equal(c.dmUnread(100),1);
  /* the list itself keeps to the same rule */
  assert.match(src,/const peers=\[\.\.\.th\.keys\(\)\]\.filter\(dmListed\)\.filter\(/);
});

test('the own copy keeps a letter’s note, answer, attachment and group, and nothing else', () => {
  const m = dmNorm({ w: 'bob', t: 5, x: 'Hello', q: 1, k: 'protest', r: { t: 2, x: 'Your letter', m: 1, junk: 1 }, a: { k: 'deal', id: 'd1', html: '<b>' }, evil: 1 });
  assert.deepEqual(plain(m), { w: 'bob', t: 5, x: 'Hello', q: 1, k: 'protest', r: { t: 2, x: 'Your letter', m: 1 }, a: { k: 'deal', id: 'd1' } });
  assert.equal(dmNorm({ w: 'bob', t: 1, x: 'x', k: 'insult' }).k, undefined);
  assert.equal(dmNorm({ w: 'bob', t: 1, x: 'x', a: { k: 'bomb' } }).a, undefined);
  const g = dmNorm({ w: 'gr:abc-3', t: 9, x: 'To all', q: 1, to: ['bob', 'dan', 'bad id!'], qd: ['bob'], g: { id: 'gr:abc-3', m: ['me', 'bob', 'dan'], nm: 'The Three' } });
  assert.deepEqual(plain(g.to), ['bob', 'dan']); assert.deepEqual(plain(g.qd), ['bob']); assert.equal(g.g.nm, 'The Three');
  assert.deepEqual(plain(dmNorm({ w: 'npc-x', t: 1, x: 'Hi', i: 1, q: 1, b: 1 })), { w: 'npc-x', t: 1, x: 'Hi', i: 1 });   // written to us: never queued
  assert.deepEqual(plain(dmNorm({ w: 'bob', t: 1, x: 'x', q: 1, h: 'day', hd: 20400 })), { w: 'bob', t: 1, x: 'x', q: 1, h: 'day', hd: 20400 });
  assert.equal(dmNorm({ w: 'bob', t: 1, x: 'x', h: 'whenever' }).h, undefined);
  assert.equal(DM_MAX, 2500);
  assert.equal(dmNorm({ w: 'bob', t: 1, x: 'z'.repeat(DM_MAX) }).x.length, DM_MAX);                     // a long letter is kept whole
});

test('subject and safe images survive normalization and count toward storage', () => {
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(15000);
  const m = dmNorm({w:'bob',t:1,x:'',sub:'A subject',img});
  assert.equal(m.sub,'A subject'); assert.equal(m.img,img);
  assert.equal(dmNorm({w:'bob',t:1,x:'x',img:'data:image/svg+xml;base64,AAA'}).img,undefined);
  assert.equal(dmNorm({w:'bob',t:1,x:'x',img:img+'A'.repeat(1000)}).img,undefined);
  const n={dm:Array.from({length:30},(_,i)=>({w:'bob',t:i,x:'',img}))};dmTrim(n);
  assert.ok(n.dm.reduce((sum,m)=>sum+m.img.length,0)<=DM_CHARS);
});

test('letter settings keep only what they should', () => {
  assert.equal(dmxClean(null), null);
  assert.equal(dmxClean({}), null);
  assert.equal(dmxClean({ rr: 1, nt: 1 }), null);                          // on is the default, so not kept
  assert.deepEqual(plain(dmxClean({ npc: 0 })), { npc: 0 });
  const x = dmxClean({ rr: 0, nt: 0, bl: ['bob', 'bob', 'bad id!'], mu: { 'gr:a-2': 1, bob: 2 }, arc: { bob: 5, dan: 'x' }, off: { 'office-gazette': 1 }, nl: 3, junk: 1 });
  assert.deepEqual(plain(x), { rr: 0, nt: 0, bl: ['bob'], mu: { 'gr:a-2': 1 }, off: { 'office-gazette': 1 }, arc: { bob: 5 }, nl: 3 });
});

test('the own copy keeps every letter not yet sent, the last of each conversation, and notes where it cut', () => {
  const dm = [];
  for (let i = 0; i < DM_PEER_KEEP + 5; i++) dm.push({ w: 'bob', t: 100 + i, x: 'b' + i });
  dm.push({ w: 'bob', t: 50, x: 'queued long ago', q: 1 });
  for (let i = 0; i < 4; i++) dm.push({ w: 'dan', t: 300 + i, x: 'd' + i });
  const n = { dm: dm.slice() };
  dmTrim(n);
  const bob = n.dm.filter(m => m.w === 'bob' && !m.q);
  assert.equal(bob.length, DM_PEER_KEEP);
  assert.equal(bob[0].t, 105);                                              // the oldest five went
  assert.ok(n.dm.some(m => m.q && m.x === 'queued long ago'));              // a letter not yet sent always stays
  assert.equal(n.dm.filter(m => m.w === 'dan').length, 4);
  assert.equal(n.dmx.cut.bob, 105);                                         // the other side's older letters hide too
  assert.equal(n.dmx.cut.dan, undefined);
  // and no more than DM_ALL_KEEP in all
  const many = { dm: [] };
  for (let p = 0; p < 12; p++) for (let i = 0; i < DM_PEER_KEEP; i++) many.dm.push({ w: 'p' + p, t: p * 1000 + i, x: 'x' });
  dmTrim(many);
  assert.equal(many.dm.length, DM_ALL_KEEP);
  assert.ok(Object.keys(many.dmx.cut).length >= 1);
  // and no more than DM_CHARS of text: long letters go oldest first, a letter not yet sent stays
  const long = { dm: [] };
  for (let p = 0; p < 10; p++) for (let i = 0; i < 20; i++) long.dm.push({ w: 'p' + p, t: i * 100 + p, x: 'w'.repeat(DM_MAX) });
  long.dm.push({ w: 'p0', t: 1, x: 'w'.repeat(DM_MAX), q: 1 });
  dmTrim(long);
  const chars = long.dm.reduce((s, m) => s + m.x.length, 0);
  assert.ok(chars <= DM_CHARS + DM_MAX, chars);
  assert.ok(long.dm.length < 201 && long.dm.some(m => m.q));
  assert.equal(Math.max(...long.dm.filter(m => !m.q).map(m => m.t)), 19 * 100 + 9);                       // the newest stay
  // nothing trimmed, nothing changed
  const few = { dm: [{ w: 'bob', t: 1, x: 'a' }] };
  dmTrim(few);
  assert.equal(few.dmx, undefined);
});

/* formatting (Messages ideas, 2026-11-14): **bold**, *italic* or _italic_, "- " and "1. " lists, blank lines between
   paragraphs. The words are escaped first, so nothing else becomes markup */
test('a letter’s marks become bold, italic, paragraphs and lists, and nothing else becomes markup', () => {
  assert.equal(dmRich('Hello'), '<p>Hello</p>');
  assert.equal(dmRich('**Grain** for *iron*, _now_.'), '<p><b>Grain</b> for <i>iron</i>, <i>now</i>.</p>');
  assert.equal(dmRich('<b>hi</b> & "you"'), '<p>&lt;b&gt;hi&lt;/b&gt; &amp; &quot;you&quot;</p>');
  assert.equal(dmRich('- <img src=x onerror=alert(1)>'), '<ul><li>&lt;img src=x onerror=alert(1)&gt;</li></ul>');
  assert.equal(dmRich('Dear friends,\nwe propose:\n\n- grain\n- **iron**\n\n1. first\n2. second\nYours'),
    '<p>Dear friends,\nwe propose:</p><ul><li>grain</li><li><b>iron</b></li></ul><ol><li>first</li><li>second</li></ol><p>Yours</p>');
  assert.equal(dmRich('3. third\n4) fourth'), '<ol start="3"><li>third</li><li>fourth</li></ol>');
  assert.equal(dmRich('* one\n• two'), '<ul><li>one</li><li>two</li></ul>');
  // not marks: sums, names with underscores, a lone star, spaces inside
  assert.equal(dmRich('2*3*4 = 24, snake_case_name, 5 * 3, ** not bold**, * not italic*'), '<p>2*3*4 = 24, snake_case_name, 5 * 3, ** not bold**, * not italic*</p>');
  assert.equal(dmRich('-5 degrees\n2024. A year'), '<p>-5 degrees\n2024. A year</p>');
  assert.equal(dmRich(''), '<p></p>');
});

test('the same letter without its marks, for the list of conversations, search and quotes', () => {
  assert.equal(dmPlain('**Grain** for *iron*, _now_.'), 'Grain for iron, now.');
  assert.equal(dmPlain('Terms:\n- grain\n* iron'), 'Terms:\n• grain\n• iron');
  assert.equal(dmPlain('2*3*4 and snake_case'), '2*3*4 and snake_case');
});

test('conversation labels are kept as known letters in a fixed order, for conversations of a sensible id', () => {
  const x = dmxClean({ lb: { bob: 'wtt', dan: 'zz', eve: '', 'gr:abc-3': 'ia', [ 'x'.repeat(91) ]: 't', fred: 7, gus: 'twafiTWAFI' } });
  assert.deepEqual(plain(x), { lb: { bob: 'tw', 'gr:abc-3': 'ai' } });
  assert.equal(dmxClean({ lb: { bob: 'q' } }), null);
  assert.equal(dmxClean({ lb: 'tw' }), null);
});
