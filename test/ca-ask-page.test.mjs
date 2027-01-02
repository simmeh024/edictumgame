// The page of a passage that is asked for (#927; docs/ca-passage.md): game/parts/js/2027-01-15-ca-ask.js and its room
// game/lazy/caask.js, on stand-ins and with the rules the server runs (game/lazy/caaskcore.js). These tests check:
//   - what is followed, and nothing where Citadel Ares 1 is off; whom a nation may ask, and what stands in the way; the land it was let over;
//   - the request: hexes, hours, offer, promise and target; what it offers is set aside first and dropped once paid, given back when refused;
//   - the room of each of the two as it stands: waiting, let, called off, refused, over; the answer, the telling of allies, the notice;
//   - the War Room's list, the word on the first page, the notices, the war box; a nation told in confidence sees its line and no more;
//   - what comes back or comes in goes into the stock once, food and timber too, and never before the requests have been read.
// The rules and the server: test/ca-ask.test.mjs; the march planner: test/ca-send.test.mjs; in a browser: test/ca-ask-e2e.mjs.
//   node --test test/ca-ask-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const PART = read('game/parts/js/2027-01-15-ca-ask.js'), ORD = read('game/parts/js/2026-12-22-ca-orders.js'), REF = read('game/parts/js/2026-12-23-ca-refits.js');
const MIN = 6e4, HOUR = 36e5, DAY = 24 * HOUR, NOW = 1_800_000_000_000, HX = [41, 42, 43];
const text = h => String(h).replace(/<option[\s\S]*?<\/option>/g, '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([,.:’])/g, '$1').trim();
const NAMES = { nA: 'Ardent', nB: 'Brask', nC: 'Corvin', nD: 'Dorn', nE: 'Esk', 'npc-x': 'Vellmark' };
/* this nation's copies */
const mine = (st, more = {}) => ({ reg: 'forbidden', i: 'req0000000000000001', s: 'u', o: 'nC', on: 'Corvin', hx: HX, n: 24, at: NOW - HOUR, st, x: NOW + 5 * HOUR, ...more });
const theirs = (st, more = {}) => ({ ...mine(st), s: 'h', o: 'nB', on: 'Br<sk', tt: NOW + 9 * DAY, ...more });

function page({ on = true, lever = true, docs = null, nation = {}, answer = null, wars = [], allies = ['nD', 'nE'], rfo = [], view = 'war', left = null, paid = true } = {}) {
  const W = { clock: NOW, sent: [], toasts: [], listens: [], L: {}, looks: [], pay: [], resolves: 0, drawn: 0, timers: [] };
  const S = { view, uid: 'nA', mode: 'world', ownIn: true, mpMode: '', nation: { name: 'Ardent', stock: { food: 900, timber: 900, iron: 900, goods: 900, oil: 900 }, au: { v: 9, t: 0 }, ...nation } };
  S.db = { collection: path => { const q = { path, as: n => { q.n = n; return q; }, onSnapshot: (f, bad) => { q.f = f; q.bad = bad; W.listens.push(q); return () => { q.off = true; }; } }; return q; } };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), nat = id => (NAMES[id] ? { id, n: { name: NAMES[id] }, me: id === 'nA', npc: id.startsWith('npc-'), hid: id === W.hid } : undefined);
  const el = {}, room = { html: '', open: false };
  /* the window, as far as the room needs it: its body, its buttons and its fields by what the HTML says */
  const doc = { addEventListener: (e, f) => (W.L[e] = W.L[e] || []).push(f), activeElement: null,
    getElementById: id => (id === 'cas-dlg' ? (room.open ? {} : null) : !room.open ? null : id === 'cas-body' ? body : id === 'cas-h' ? { focus() {} } : room.html.includes(`id="${id}"`) ? (el[id] = el[id] || { id, textContent: '', hidden: true, disabled: false, classList: { toggle(k, on) { this[k] = on; } }, set innerHTML(v) { this.html = v; } }) : null),
    querySelector: q => (q === '[aria-modal="true"]' ? (room.open ? {} : null) : q === '#cas-dlg .cak' ? (room.open && /class="cak"/.test(room.html) ? {} : null) : null), querySelectorAll: () => [] };
  const body = { get innerHTML() { return room.html; }, set innerHTML(v) { room.html = v; for (const k in el) delete el[k]; }, contains: () => false, querySelector: () => null };
  const box = { S, DAY, OBS: false, PV: false, REG: { id: 'forbidden' }, CA_REG: 'forbidden', NPC_SET: new Set(['npc-x']), MAP: { N: 999, cx: [], cy: [] }, HEX_R: 1, HEX_W: 1, NEAR_Z: 3, hexFill() {}, edgeList() {}, CAB: { mine: [], busy: false }, CDV: { army: { div: {}, rfo }, key: 'k', reads: 1 }, CCB: { opener: null }, CMR: { all: new Map() },
    LZ_API: {}, MAP_LAYERS: [], MAP_PANEL: [], NOTIF_SOURCES: [], COMMIT_HOOKS: [], NORM_HOOKS: [], CAS_READY: [], UX_SETTINGS: [], RES: ['food', 'timber', 'iron', 'oil', 'goods'],
    caHere: () => on, casHere: () => on && lever, regMs: x => x, esc, list: a => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]), hexWord: k => (k === 1 ? 'one hex' : k + ' hexes'), peaceWhen: t => 'T' + Math.round((t - NOW) / HOUR), casLeft: t => Math.round((t - (t > NOW / 2 ? W.clock : 0)) / HOUR) + ' h', casName: (id, was) => NAMES[id] && !W.gone ? NAMES[id] : was || 'a nation',
    findNation: nat, alSame: (a, b) => allies.includes(b), warWith: id => ({ war: wars.includes(id) }), enemies: () => wars.map(nat), alliancesOf: () => [{ srv: true, members: ['nA', ...allies, 'npc-x'] }, { srv: false, members: ['nC'] }], num0: v => (Number.isFinite(v) ? v : 0), clone: J, GD_MAX_V: 1e6, WH_RECORD_MAX: 1e6,
    stockNow: n => ({ ...n.stock }), roundStock: s => s, stockCap: () => 5000, rareNow: () => S.nation.au.v, costText: P => ['food', 'timber', 'iron', 'oil', 'goods'].filter(k => P[k]).map(k => `${P[k]} ${k}`).join(', '), cabCost: P => [box.costText(P), P.gold ? `${P.gold} gold bar${P.gold === 1 ? '' : 's'}` : ''].filter(Boolean).join(', '), cabHave: () => ({ ...S.nation.stock, gold: S.nation.au.v }), cabActs: () => true, cabMine: () => [],
    cabSettle: () => W.pay.push('settle'), cabLeft: () => left, cabPayDo: (k, id) => W.pay.push(k + ':' + id),
    /* the payment as the bases' part makes it: set aside, sent with its id, dropped or given back (test/ca-drills.test.mjs) */
    cabPaid: async (price, ask, say, fail) => { W.pay.push(['aside', J(price)]); if (!paid) { box.CAB.busy = false; say('The price could not be set aside just now.'); return null; } let r = null; try { r = await ask(d => box.window.claude.use('civic').then(a => a.request({ ...d, pay: 'cbAAAAAAAAAA' }))); } catch (e) { box.CAB.busy = false; W.pay.push(e.details && e.details.code ? 'rel' : 'kept'); say(e.message || fail); return null; } box.CAB.busy = false; W.pay.push('drop'); return r; },
    toast: t => W.toasts.push(t), render: () => { W.drawn++; }, quietRender: () => { W.drawn++; }, updateMapPanel: () => { W.drawn++; }, redrawMaps() {}, refreshBell() {}, notifItems: () => ({ ev: [] }), shell: () => 'shell', go: v => { S.view = v; }, centerMain: c => W.looks.push(c), csnCell: () => W.cell ?? null, lzWait: (n, l) => `<p data-lz="${n}">${l}</p>`, caCfg: () => 0, commit: n => { for (const f of box.COMMIT_HOOKS) f(n, S.nation, W.clock); S.nation = n; },
    warControls: () => '<div class="war-box calm"><p>Peace.</p></div>', warOfficeView: () => '<h1>War Room</h1><section class="cwm-old"></section>', warNotice: () => 'REST', citiesView: () => '',
    casUI: () => ({ dialog: (cls, eye, t, b) => { Object.assign(room, { open: true, cls, eye, t }); body.innerHTML = b; } }), casGone: () => { room.open = false; }, document: doc, setTimeout: (f, ms) => { W.timers.push(ms); return 1; }, clearTimeout() {}, console, caHas: () => true, fmtWait: x => x, cdvFollow() {}, cabLoad() {} };
  box.Date = class extends Date { constructor(...x) { super(...(x.length ? x : [W.clock])); } static now() { return W.clock; } };
  box.window = { claude: { use: async k => (k === 'referee' ? { caResolve: () => { W.resolves++; return Promise.resolve(); } } : { request: async q => { W.sent.push(J(q)); return answer ? answer(q) : { ok: true }; } }) } };
  const mods = {}; box.lzMod = n => { if (mods[n]) return mods[n]; if (!['caaskcore', 'caask'].includes(n) || W.noLazy) return null; vm.runInContext(read(`game/lazy/${n}.js`), box); return (mods[n] = box.window.EdictumLazy[n](box.LZ_API[n]())); };
  box.lzLoad = async n => box.lzMod(n) || {};
  /* the purse of the orders and the refits: their own code, as far as it goes without their pages */
  const cut = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i); assert.ok(i >= 0 && k > i, a); return src.slice(i, k); };
  vm.createContext(box);
  vm.runInContext(cut(ORD, 'const corCost=', 'LZ_API.caorders') + cut(ORD, 'const COR_ID=', "corPurse('_co'") + cut(REF, 'const CRF={', 'LZ_API.carefitcore') + cut(REF, "corPurse('_cf'", '/* every refit of the army record */') + '\n' + PART + '\n;this.X={CAK,cakMay,cakAct,cakAsk,cakLets,cakRoom,cakTick,crfTake,CRF_BACKS,warNotice:()=>warNotice(),office:()=>warOfficeView(),box:id=>warControls(findNation(id)),shell:()=>shell()};', box);
  const X = box.X, give = d => { W.listens[W.listens.length - 1].f({ docs: Object.entries(d).map(([id, x]) => ({ id, data: () => x })) }); };
  X.shell(); if (docs && W.listens.length) give(docs);
  const btn = (k, more = {}) => { const b = { dataset: { cak: k, ...more }, textContent: k, disabled: false, isConnected: true }; b.closest = q => (q === '[data-cak]' ? b : null); return b; };
  return Object.assign(W, { S, X, box, room, give, el, txt: () => text(room.html), settle: () => new Promise(r => setTimeout(r, 4)), open: async (id, o) => { room.open = false; await X.cakRoom(id, null, o); return text(room.html); },
    press: (k, more) => { const b = btn(k, more); for (const f of W.L.click) f({ target: b, preventDefault() {} }); return b; }, type: (id, value, more = {}) => { const t = { id, value, checked: !!value, dataset: {}, closest: q => (q === '.cak' ? {} : null), ...more }; for (const f of W.L.input) f({ target: t }); }, notes: t => J(box.NOTIF_SOURCES[0](S.nation, t || W.clock)).map(x => x.txt) });
}

test('one listener, on its own copies alone; nothing where Citadel Ares 1 is off, and off again when it goes', async () => {
  const W = page({ docs: { nC: mine('yes'), _: { reg: 'forbidden', sn: [NOW - HOUR] }, nB: theirs('ask', { reg: 'meridian' }), 't-q1': { reg: 'forbidden', s: 't', i: 'q1', h: 'nD', hn: 'Dorn', o: 'nB', on: 'Brask', hx: [7], n: 3, at: NOW } } });
  assert.deepEqual(W.listens.map(q => [q.path, q.n]), [['caForces/nA/ask', 'ca.asks']]); W.X.shell(); assert.equal(W.listens.length, 1);
  assert.deepEqual([[...W.X.CAK.all.keys()], [...W.X.CAK.tips.keys()], J(W.X.CAK.sn)], [['nC'], ['t-q1'], [NOW - HOUR]], 'another region’s is not of here');
  const off = page({ on: false }); assert.deepEqual([off.listens.length, off.X.cakMay('nC').k, off.notes(), off.X.warNotice(), off.X.office(), off.X.box('nC')], [0, '', [], 'REST', '<h1>War Room</h1><section class="cwm-old"></section>', '<div class="war-box calm"><p>Peace.</p></div>']);
  off.press('room', { id: 'nC' }); assert.equal(off.room.open, false);
  assert.deepEqual([await off.X.cakAct('nC', { a: 'yes', i: 'q1' }), await off.X.cakAsk('nC', { hx: [1], n: 3 }), off.sent.length], ['There is no asking for passage here yet.', 'There is no asking for passage here yet.', 0], 'and nothing is sent');
  W.box.caHere = () => false; W.X.shell(); assert.equal(W.listens[0].off, true); assert.deepEqual([W.X.CAK.all.size, W.X.CAK.tips.size], [0, 0]);
});

test('whom it may ask: no ally, no enemy, none that is hidden; and what stands in the way, until when', () => {
  const may = (o, id = 'nC', h) => { const W = page(o); W.hid = h; return J(W.X.cakMay(id)); };
  assert.deepEqual(may({ docs: {} }), { k: 'ask' }); assert.deepEqual(may({}), { k: '' }, 'not before its requests are read');
  for (const [o, id, h] of [[{ docs: {} }, 'nD'], [{ docs: {}, wars: ['nC'] }], [{ docs: {}, lever: false }], [{ docs: {} }, 'nA'], [{ docs: {} }, 'nobody'], [{ docs: {} }, 'nC', 'nC']]) assert.equal(may(o, id, h).k, '', id);
  assert.equal(may({ docs: {} }, 'npc-x').k, 'ask'); const R = page({ docs: {} }); R.box.REG.id = 'meridian'; assert.equal(R.X.cakMay('npc-x').k, '', 'a computer nation answers in the Reach alone');
  assert.deepEqual(may({ docs: { nC: mine('ask') } }), { k: 'wait', t: NOW + 5 * HOUR }); assert.deepEqual(may({ docs: { nB: theirs('ask') } }, 'nB'), { k: 'mine', t: NOW + 5 * HOUR }); assert.deepEqual(may({ docs: { nC: mine('yes') } }), { k: 'on', t: NOW + 5 * HOUR, s: 'u' });
  assert.deepEqual(may({ docs: { nC: mine('no', { ag: NOW + DAY }) } }), { k: 'no', t: NOW + DAY }); assert.equal(may({ docs: { nC: mine('no', { ag: NOW - 1 }) } }).k, 'ask');
  assert.deepEqual(may({ docs: { _: { reg: 'forbidden', sn: [NOW - 3 * HOUR, NOW - 2 * HOUR, NOW - HOUR] } } }), { k: 'day', t: NOW + 21 * HOUR });
  /* the land open to it: what it was let over, and not what it lets others over */
  const W = page({ docs: { nC: mine('yes'), nB: theirs('yes') } }), L = W.X.cakLets(NOW); assert.deepEqual([[...L.keys()], [...L.get('nC').hx], L.get('nC').x], [['nC'], HX, NOW + 5 * HOUR]); assert.equal(W.X.cakLets(NOW + 6 * HOUR).size, 0);
});

test('the request: what it says before it is sent, an offer set aside first, and what the server is asked', async () => {
  const yes = { ok: true, ask: mine('ask', { at: NOW, x: NOW + DAY, r: { iron: 500, gold: 2 } }) }, W = page({ docs: {}, wars: ['nB'], answer: () => yes });
  const t = await W.open('nC', { hx: HX, ms: 20 * HOUR, tg: 'nB' }); assert.deepEqual([W.room.eye, W.room.t], ['Private room', 'Passage: you and Corvin']);
  assert.match(t, /Only Corvin sees this request\. It lets your armies through, or refuses\. Whatever it answers, it may tell its allies\. Your way crosses 3 hexes of its land\./); assert.match(W.room.html, /<option value="36" selected>36 hours/, 'time enough for the whole way'); assert.match(W.room.html, /<option value="nB" selected>Brask/);
  assert.match(t, /Corvin can answer until T24\. You offer nothing for it\./); W.type('cak-vow', 'peace'); assert.match(W.el['cak-sum'].html, /You offer nothing for it but your promise\./);
  W.type('cak-r-iron', '500', { dataset: { r: 'iron' } }); W.type('cak-r-gold', '2', { dataset: { r: 'gold' } }); W.type('cak-n', '12'); assert.match(W.el['cak-sum'].html, /Corvin gets 450 iron, 2 gold bars once the passage has run its time\. You have it back if it refuses, does not answer or calls it off\./);
  /* what it has not, or is no whole amount, stops it */
  for (const [k, v, re] of [['iron', '901', /You do not have 901 iron\./], ['iron', '5001', /up to 5,000 of each material/], ['gold', '51', /up to 50 gold bars/], ['iron', '1.5', /whole numbers/]]) { W.type('x', v, { dataset: { r: k } }); assert.match(W.el['cak-sum'].html, re); assert.deepEqual([W.el['cak-go'].disabled, W.el['cak-sum'].classList['cak-no']], [true, true]); W.press('send'); W.type('x', k === 'gold' ? '2' : '500', { dataset: { r: k } }); }
  await W.settle(); assert.equal(W.sent.length, 0); W.press('send'); W.press('send'); await W.settle();
  assert.deepEqual(W.sent, [{ op: 'caAsk', a: 'ask', d: 'nC', hx: HX, n: 12, r: { iron: 500, gold: 2 }, vow: 'peace', tg: 'nB', pay: 'cbAAAAAAAAAA' }], 'once'); assert.deepEqual(J(W.pay), ['settle', ['aside', { iron: 500, gold: 2 }], 'drop']);
  assert.match(W.toasts[0], /^Corvin has your request\. It can answer until T24\.$/); assert.match(W.txt(), /^You asked Corvin to let your armies over its land\. It can answer for another 24 h, until T24\. 3 hexes of their land, for 24 hours\. Show on the map You offer 500 iron, 2 gold bars\. It is set aside\. Corvin gets 450 iron, 2 gold bars once the passage has run its time\./);
  /* none offered: nothing is set aside. A computer nation lets it through at once */
  const N = page({ docs: {}, answer: () => ({ ok: true, ask: mine('yes', { o: 'npc-x', on: 'Vellmark', x: NOW + DAY }) }) }); await N.open('npc-x', { hx: HX }); assert.match(N.room.html, /value="24" selected/); N.press('send'); await N.settle(); assert.deepEqual([N.pay, N.sent[0].r, 'pay' in N.sent[0], N.toasts], [[], {}, false, ['Vellmark lets your armies through until T24.']]); assert.equal(N.X.cakLets(NOW).size, 1);
});

test('refused by the server: it says why in the window, and what was set aside goes back', async () => {
  const no = () => { throw Object.assign(new Error('You have asked for passage as often as you can in a day.'), { code: 'failed-precondition', details: { code: 'ca_ask_day', until: NOW + 3 * HOUR } }); };
  const W = page({ docs: {}, answer: no }); await W.open('nC', { hx: HX }); W.type('x', '5', { dataset: { r: 'food' } }); const b = W.press('send'); await W.settle(); assert.deepEqual(J(W.pay), ['settle', ['aside', { food: 5 }], 'rel']);
  assert.equal(W.el['cak-err'].textContent, 'You have asked for passage as often as you can in a day. It can be done again at T3.'); assert.deepEqual([W.el['cak-err'].hidden, b.disabled, b.textContent, W.X.CAK.busy], [false, false, 'send', '']);
  const off = page({ docs: {}, answer: () => { throw Object.assign(new Error('internal'), { code: 'internal' }); } }); await off.open('nC', { hx: HX }); off.type('x', '5', { dataset: { r: 'food' } }); off.press('send'); await off.settle(); assert.match(off.el['cak-err'].textContent, /^The server could not be reached/); assert.equal(off.pay[2], 'kept', 'it may have paid');
  /* one set aside before, for something else, goes back first; the same one is used again */
  const L = page({ docs: {}, left: { id: 'cbOLD', r: { iron: 9 } } }); await L.open('nC', { hx: HX }); L.type('x', '5', { dataset: { r: 'food' } }); L.press('send'); await L.settle(); assert.equal(L.pay[1], 'rel:cbOLD'); const E = page({ docs: {}, left: { id: 'cbOLD', r: { food: 5 } } }); await E.open('nC', { hx: HX }); E.type('x', '5', { dataset: { r: 'food' } }); E.press('send'); await E.settle(); assert.ok(!E.pay.includes('rel:cbOLD'));
  const un = page({ docs: {}, paid: false }); await un.open('nC', { hx: HX }); un.type('x', '5', { dataset: { r: 'food' } }); un.press('send'); await un.settle(); assert.match(un.el['cak-err'].textContent, /could not be set aside/); assert.equal(un.sent.length, 0);
});

test('the host’s room: who asks, for what and against whom; let through, refused, told to allies, called off with notice', async () => {
  const c = theirs('ask', { r: { food: 100, gold: 1 }, vow: 'help', tg: { u: 'nE', n: 'Esk' } }), W = page({ docs: { nB: c }, answer: q => ({ ok: true, n: q.to && q.to.length, ask: q.a === 'yes' ? { ...c, st: 'yes', oa: NOW, x: NOW + DAY } : q.a === 'end' ? { ...c, st: 'yes', oa: NOW, rv: NOW, x: NOW + 6 * HOUR } : q.a === 'tell' ? { ...c, tl: Object.fromEntries(q.to.map(u => [u, { t: NOW }])) } : { ...c, st: 'no', ed: NOW } }) });
  let t = await W.open('nB'); assert.match(t, /^Brask asks to let its armies over your land\. You can answer for another 5 h, until T5\. 3 hexes of your land, for 24 hours\./);
  for (const s of [/Against Esk\./, /Brask offers 100 food, 1 gold bar, which is set aside\. You get 90 food, 1 gold bar once the passage has run its time: a tenth of the materials goes in stamp duty\./, /It promises: “We will stand by you when you are attacked\.” The game does not hold anyone to it\./, /You can call it off with 6 hours’ notice\. You are then not paid\./]) assert.match(t, s);
  /* telling comes apart from answering */
  W.press('tell'); t = W.txt(); assert.match(t, /The allies you choose learn that Brask asked, for which hexes, and against Esk\. They do not learn what you answer, and Brask does not learn that you told them\. All of them Dorn Esk/); assert.match(W.room.html, /id="cak-go" disabled/);
  W.type('', true, { dataset: { to: 'nD' } }); W.press('tellNow'); await W.settle(); assert.deepEqual(W.sent[0], { op: 'caAsk', d: 'nB', a: 'tell', i: c.i, to: ['nD'] }); assert.equal(W.toasts[0], 'One ally knows of it now.'); assert.match(W.txt(), /You told Dorn\. Brask does not know that\./); W.press('tell'); assert.match(W.txt(), /Dorn Knows it already Esk/);
  W.press('room0'); W.press('yes'); await W.settle(); assert.deepEqual(W.sent[1], { op: 'caAsk', d: 'nB', a: 'yes', i: c.i }); assert.match(W.txt(), /^You let the armies of Brask through for another 24 h, until T24\./); assert.equal(W.toasts[1], 'Brask may cross your land until T24.');
  W.press('end'); assert.match(W.txt(), /^Your land closes to the armies of Brask T6, instead of T24\. It is told at once\. What it offered goes back to it: you are not paid\./); W.press('room0'); assert.equal(W.sent.length, 2, 'nothing yet'); W.press('end'); W.press('endNow'); await W.settle(); assert.match(W.txt(), /You called it off: the land closes T6\./); assert.doesNotMatch(W.room.html, /data-cak="end"/, 'once');
  const N = page({ docs: { nB: theirs('ask') }, answer: () => ({ ok: true, ask: theirs('no', { ed: NOW }) }), allies: [] }); t = await N.open('nB'); assert.match(t, /It does not say against whom\. It offers nothing for it\./); N.press('tell'); assert.match(N.txt(), /nobody to tell/); N.press('room0'); N.press('no'); await N.settle(); assert.match(N.txt(), /^You refused Brask, T0\./);
});

test('the guest’s room: waiting, let through, called off, refused, over; and news draws an open window again', async () => {
  const W = page({ docs: { nC: mine('ask') }, answer: () => ({ ok: true, ask: mine('off', { ed: NOW }) }) }); assert.match(await W.open('nC'), /It can answer for another 5 h/);
  W.give({ nC: mine('yes', { oa: NOW }) }); assert.match(W.txt(), /^Corvin lets your armies through for another 5 h, until T5\..*A division has to be off that land in time, or it cannot set out\. One that is still there at the end goes to the nearest hex it may stand on\. It fights nobody on the way\./);
  W.give({ nC: mine('yes', { oa: NOW, rv: NOW, x: NOW + 2 * HOUR }) }); assert.match(W.txt(), /Corvin called it off: the land closes T2\./); W.clock = NOW + 3 * HOUR; W.X.cakTick(); await W.settle(); assert.ok(W.resolves >= 1, 'the server is asked to end it'); W.box.lzMod('caask').again(); assert.match(W.txt(), /^Its time is up\. What is still on their land is being moved off it now\./);
  const B = page({ docs: { nC: mine('ask') }, answer: () => ({ ok: true, ask: mine('off', { ed: NOW }) }) }); await B.open('nC'); B.press('back'); await B.settle(); assert.deepEqual(B.sent[0], { op: 'caAsk', d: 'nC', a: 'back', i: mine('ask').i }); assert.match(B.txt(), /^You took your request back, T0\. To ask for passage, choose on the map where a division has to go\./); B.press('go'); assert.deepEqual([B.S.view, B.room.open], ['map', false]);
  const say = async (st, more) => (await page({ docs: { nC: mine(st, { ed: NOW, ...more }) } }).open('nC'));
  assert.match(await say('no', { ag: NOW + 7 * DAY, r: { iron: 5 } }), /^Corvin refused, T0\. What you offered is back in your stock\. You can ask Corvin again T168\./); assert.match(await say('late'), /^Corvin did not answer your request in time\./);
  assert.match(await say('end', { w: 'time', r: { iron: 5 } }), /was over T0\. Corvin has been paid\./); assert.match(await say('end', { w: 'rv', r: { iron: 5 } }), /was over T0: Corvin called it off\. What you offered is back in your stock\./); assert.match(await say('end', { w: 'war' }), /was over T0, as the two of you went to war\./);
});

test('the War Room, the first page, the war box, the map and the notices; an ally that was told has its line and no more', () => {
  const tip = { reg: 'forbidden', i: 'q1', s: 't', h: 'nD', hn: 'Dorn', o: 'nE', on: 'Esk', hx: [7, 8], n: 3, at: NOW, tg: { u: 'nB', n: 'Brask' } }, W = page({ docs: { nC: mine('yes', { oa: NOW - MIN }), nB: theirs('ask'), 't-q1': tip } });
  const o = W.X.office(), t = text(o); assert.ok(o.indexOf('id="cak-sec"') < o.indexOf('cwm-old') && o.indexOf('id="cak-sec"') > 0); assert.match(t, /Passage Between you and each of these nations\. Nobody else sees it\./); assert.match(t, /Corvin Open Your armies may cross 3 hexes of its land until T5\. Open the room/); assert.match(t, /Brask Waits for your answer It asks to cross 3 hexes of your land\. You can answer until T5\. Answer it/);
  assert.match(t, /Told in confidence Dorn told you, T0 Esk asked to march over 2 hexes of its land, for 3 hours, against Brask\. Show on the map/); assert.equal((o.match(/data-cak="room"/g) || []).length, 2, 'a tip has no room');
  assert.match(W.X.warNotice(), /^<button class="notice war" data-ca="ca1" data-cak="room" data-id="nB">[\s\S]*Brask asks to cross 3 hexes of your land\. Only the two of you know\. You can answer until T5\.[\s\S]*REST$/);
  assert.deepEqual(W.notes().sort(), ['Brask asks to let its armies over 3 hexes of your land. You can answer until T5.', 'Corvin let your armies over 3 hexes of its land.', 'Dorn tells you in confidence: Esk asked to march over 2 hexes of its land, against Brask.']);
  assert.match(text(W.X.box('nB')), /They ask for passage$/); assert.match(text(W.X.box('nC')), /Passage$/); assert.equal(W.X.box('nD').includes('data-cak'), false, 'an ally is not asked'); assert.match(page({ docs: {} }).X.box('nC'), /data-cak="room" data-id="nC">Passage…<\/button><\/div><\/div>$/);
  /* under the map: of the hex chosen */
  const under = c => { W.cell = c; return text(W.box.MAP_PANEL[0]({})); }; assert.match(under(42), /Your armies may go over this hex until T5\. Open the room Brask asks to let its armies over this hex\./); assert.equal(under(9), ''); assert.equal(under(7), '', 'a tip is outlined once it is looked at'); W.press('map', { k: 't-q1', c: '8' }); assert.deepEqual([W.looks, W.S.view], [[8], 'map']); assert.equal(under(7), 'Esk asked Dorn to let its armies over this hex.');
  const Z = page({ docs: {} }); assert.deepEqual([Z.X.office(), Z.X.warNotice(), Z.notes()], ['<h1>War Room</h1><section class="cwm-old"></section>', 'REST', []], 'nothing to say, nothing said');
  const X = page({ docs: { nB: theirs('ask', { on: '<b>x' }) } }); X.gone = true; for (const h of [X.X.office(), X.X.warNotice(), X.X.box('nB')]) assert.ok(!h.includes('<b>x'), 'names are written as text');
});

test('what comes back or comes in goes into the stock once, food and timber too, and the refits’ own beside it', () => {
  const py = (id, r, w) => ({ id, r, t: NOW, w }), W = page({ docs: { nC: mine('no', { ed: NOW, py: [py('cfreq0000000_0', { food: 10, timber: 20, gold: 2 }, 'back')] }), nB: theirs('end', { ed: NOW, w: 'time', py: [py('cfreq0000001_0', { iron: 90 }, 'in')] }) }, rfo: [{ id: 'cfAAAAAAAAAA_0', r: { iron: 5, oil: 7 } }] });
  const s = W.S.nation; assert.deepEqual(J(s.stock), { food: 910, timber: 920, iron: 995, goods: 900, oil: 907 }); assert.equal(s.au.v, 11); assert.deepEqual(J(s.cfb), ['cfAAAAAAAAAA_0', 'cfreq0000000_0', 'cfreq0000001_0']);
  assert.deepEqual(W.toasts, ['What you offered Corvin is back in your stock: 10 food, 20 timber, 2 gold bars.', 'Brask paid for its passage: 90 iron.', 'Back in your stock: 5 iron, 7 oil.']);
  W.clock += 9000; W.X.crfTake(); W.X.shell(); assert.equal(W.S.nation.stock.food, 910, 'once');
  /* not before the requests have been read: an id nobody names would be forgotten, and paid twice */
  const B = page({ rfo: [{ id: 'cfAAAAAAAAAA_0', r: { iron: 5 } }] }); assert.equal(B.X.crfTake(), null); assert.equal(B.S.nation.stock.iron, 900); B.give({}); assert.equal(B.S.nation.stock.iron, 905);
  const E = page({ rfo: [{ id: 'cfAAAAAAAAAA_0', r: { iron: 5 } }] }); E.listens[0].bad(); E.X.crfTake(); assert.equal(E.S.nation.stock.iron, 905, 'nor is a refit kept waiting by requests that cannot be read');
  /* moved to another region: the offer follows its nation, and the request itself is not of here */
  const V = page({ docs: { nC: mine('late', { reg: 'meridian', ed: NOW, py: [py('cfreq0000002_0', { iron: 40 }, 'back')] }) } }); assert.deepEqual([V.S.nation.stock.iron, V.X.CAK.all.size, V.toasts], [940, 0, ['What you offered Corvin is back in your stock: 40 iron.']]); V.X.crfTake(); assert.equal(V.S.nation.stock.iron, 940, 'once');
});
