// The page of the war channel (#847; docs/ca-channel.md): game/parts/js/2026-12-31-ca-channel.js and game/lazy/cachan.js on
// stand-ins. These tests check:
//   - nobody can write in a channel: no box, no form, nothing that is sent, in the page's code or in what it draws;
//   - every kind of line the server writes is put into words, for each reader (You, your side, the other nation's name);
//   - what may hold a name a player chose is escaped;
//   - the line under the title: the time to the first possible attack, the war, a ceasefire, the end;
//   - a deal that stands is a card, and a line again once it does not; what the card's buttons are, for whom (#848);
//   - the drawer: a category of its own, a tab for each channel, what is new counted, the last day's alone;
//   - the war office and the war box; a player who has turned the chat off;
//   - dark: nothing at all where Citadel Ares 1 is off.
// What the server writes, and for whom: test/ca-channel.test.mjs; in a browser: test/ca-channel-e2e.mjs.
//   node --test test/ca-channel-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CHAN_CARDS, CHAN_LINES, CHAN_ENDS, CHAN_DAYS, chanLine } from '../functions/ca-chan-core.js';
import { SIEGE_ENDS } from '../functions/ca-siege-core.js';
import { casAnswerWhy } from '../functions/ca-casus-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-31-ca-channel.js'), LAZY = read('game/lazy/cachan.js'), HOUR = 3600000, DAY = 24 * HOUR, NOW = 1_800_000_000_000, C1 = 'cbAAAAAAAAAA';
const J = x => JSON.parse(JSON.stringify(x)), text = h => String(h).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,:])/g, '$1').trim();

function page({ on = true, chat = true, uid = 'me', h = '<header></header><div class="wo-grid"></div>' } = {}) {
  const P = { listens: [], gets: [], toasts: [], went: [], aside: [], painted: [], seen: [], drawn: 0, clicks: [] }, clock = { t: NOW };
  const names = { me: 'Ardent', foe: 'Brask & Co', c: 'Corvin' }, nations = Object.fromEntries(Object.entries(names).map(([id, name]) => [id, { id, n: { name, flag: {} } }]));
  const query = path => { const q = { path, w: [], n: '', where: (...a) => (q.w.push(a), q), orderBy: (...a) => (q.o = a, q), limit: n => (q.l = n, q), as: n => (q.n = n, q), onSnapshot: (ok, bad) => { q.ok = ok; q.bad = bad; q.live = true; P.listens.push(q); return () => { q.live = false; }; }, get: () => new Promise((ok, no) => P.gets.push({ q, ok, no })) }; return q; };
  const store = {}, L = {}, S = { db: { collection: query, doc: path => ({ get: () => new Promise((ok, no) => P.gets.push({ q: { path }, ok, no })) }) }, uid, nation: { name: names[uid] }, mode: 'world', view: 'nation' };
  const box = { S, REG: { id: 'forbidden' }, OBS: null, PV: null, DAY, MAP: { N: 100 }, NEAR_Z: 6, CCB: {}, CRP: { all: [], old: new Map() }, CWN: { all: new Map() }, LZ_API: {}, RGC: { open: true, tab: 'region', dock: null }, RGC_CATS: [['region', 'Region'], ['world', 'World'], ['dip', 'Diplomacy'], ['haps', 'Happenings']], casus: new Map(), wars: new Map(),
    CWR_ENDS: { held: 'Demands met', give: 'Demands accepted', idle: 'Peace with no gains', max: 'Peace of exhaustion', terms: 'Peace by agreement', surr: 'Surrender' },
    caHere: p => { assert.equal(p, 'ca1'); return on; }, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), list: l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1)), fmtDate: t => 'day ' + Math.floor((t - NOW) / DAY), fmtTime: t => 'T+' + Math.round((t - NOW) / 60000), peaceWhen: t => 'T+' + Math.round((t - NOW) / 60000), placePhrase: c => 'near town ' + c,
    casName: (id, was) => (nations[id] ? nations[id].n.name : was || 'A nation'), casLeft: t => Math.round((t - clock.t) / 60000) + ' min', casAll: () => box.casus, cwrOf: (a, b) => box.wars.get([a, b].sort().join('~')) || null, cwrCas: () => null, PCE: { busy: '' }, CCF: { busy: '', msg: '', id: '' }, NPC_SET: new Set(), hexWord: k => (k === 1 ? 'one hex' : k + ' hexes'), ccfMay: () => !!P.may, pceOffer: (W, t) => (W && W.po && t < (W.po.x || Infinity) ? W.po : null), pceAsks: po => !!(po.k && po.k.length), pceEnds: (W, po) => po.x || po.at + DAY, pceStake: () => P.stake || { g: [], k: [] }, pceHexes: o => (o.u === uid ? [(o.g || []).length, (o.k || []).length] : [(o.k || []).length, (o.g || []).length]), pceTerms: (a, b, nm) => `give ${a}, get ${b} from ${nm}.`, sxHas: () => false, ccfOn: (W, t) => (W && W.cf && t < W.cf.x ? W.cf : null), ccfOffer: (W, t) => (W && W.co && t < W.co.x ? W.co : null), findNation: id => nations[id] || null, flagSVG: () => '<svg></svg>',
    rgcDay: t => String(Math.floor(t / DAY)), rgcDayWords: t => 'Day ' + Math.floor((t - NOW) / DAY), rgcLS: (k, v) => { if (v === undefined) return store[k] ?? null; store[k] = String(v); return null; }, rgcTab: () => box.RGC.tab, rgcOn: () => chat, rgcBadge() {}, rgcPaintFor: k => P.painted.push(k), rgcOpen: (...a) => { box.RGC.open = a[0]; P.aside.push(a); }, rgcFull: v => P.aside.push(['full', v]), navNarrow: () => !!P.narrow, rgcListPut() {}, rgcTabsPaint() {}, stickPin() {}, rgcViewportSoon() {},
    rgcTabs: () => [['region', 'Region'], ['world', 'World'], ['haps', 'Happenings']], rgcCatOf: k => k, rgcTabNew: () => ({ region: 2 }), rgcCount: () => 2, rgcTabLabel: (k, l) => l, rgcSetTab: v => { box.RGC.tab = v; }, rgcPaint: () => P.painted.push('own'), rgcHead: () => P.painted.push('head'), rgcFoot: () => P.painted.push('foot'),
    shell: () => 'page', render: () => { P.drawn++; }, quietRender: () => { P.drawn++; }, go: v => { P.went.push(v); S.view = v; }, toast: t => P.toasts.push(t), centerMain: c => { P.at = c; }, updateMapPanel() {}, redrawMaps() {}, casDraw: () => 'cas', cwrDraw: () => 'war', lzWait: (n, l) => 'Loading ' + l, warOfficeView: () => h, warControls: x => (x.npc ? '' : '<div class="war-box"><p>At war</p></div>'),
    crpOf: id => box.CRP.all.find(r => r.id === id) || box.CRP.old.get(id) || null, crpWell: r => r.reg === 'forbidden' && !!r.me, crpSee: (id, el) => P.seen.push([id, el]), setInterval() {}, document: { hidden: false, addEventListener: (e, f) => (L[e] = L[e] || []).push(f) },
    CSS: { escape: s => s }, window: { EDICTUM_PROBE: function () {} }, Map, Set, Math, Number, Object, Array, JSON, String, Promise, console };
  box.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [clock.t])); } static now() { return clock.t; } };
  const mods = { cacasuscore: { casAnswerWhy, casList: (m, you) => m.map(d => (d.k === 'hex' ? `${you ? 'hand over' : 'hands over'} ${d.c.length} hexes` : 'apologise in public')).join(', and ') } };
  P.fetched = new Set(); box.lzMod = n => (P.lazyOff ? null : n !== 'cachan' && !mods[n] ? (P.fetched.add(n), null) : mods[n] || (mods[n] = (vm.runInContext(LAZY, box), box.window.EdictumLazy[n](box.LZ_API[n]()))));
  vm.createContext(box); vm.runInContext(PART + '\nthis.WCH=WCH;this.wchFollow=wchFollow;this.wchOpen=wchOpen;this.wchShown=wchShown;', box);
  const snap = (q, docs) => q.ok({ docs: docs.map(d => ({ id: d.id || d.c, data: () => J(d) })) }), listen = n => P.listens.filter(q => q.n === n && q.live).at(-1);
  P.heads = (...H) => { box.shell(); snap(listen('ca.channels'), H.map(x => ({ reg: 'forbidden', ...x }))); };
  let seq = 0; P.lines = (...ls) => snap(listen('ca.channel-lines'), ls.map(l => ({ id: 'l' + seq++, c: C1, reg: 'forbidden', at: NOW, t: NOW, ...l })));
  P.press = (wch, data = {}) => { const el = { dataset: { wch, ...data } }; el.closest = q => (q === '[data-wch]' ? el : null); for (const f of L.click) f({ target: el, preventDefault() {} }); return el; };
  return Object.assign(P, { box, S, clock, store, snap, listen, ui: () => box.lzMod('cachan'), WCH: box.WCH, probe: () => box.window.EDICTUM_PROBE.caChannel });
}
const settle = () => new Promise(r => setTimeout(r, 3));
const HEAD = { c: C1, a: 'me', an: 'Ardent', d: 'foe', dn: 'Brask & Co', s: 'a', at: NOW, w: NOW + 12 * HOUR, st: 'cas' }, WAR = { ...HEAD, st: 'war', wt: NOW + 13 * HOUR }, UNDER = { ...HEAD, a: 'foe', an: 'Brask & Co', d: 'me', dn: 'Ardent', s: 'd' };
/* the words of one line, as uid reads it in channel H */
const say = (P, H, k, src) => { P.WCH.lines.set(H.c, new Map([['x', { id: 'x', c: H.c, at: NOW, t: NOW, ...chanLine(k, src) }]])); const h = P.ui().list(H), m = h.match(/<li class="rgc-l[\s\S]*?<\/li>/); return m ? text(m[0].replace(/<time[\s\S]*?<\/time>/, '')) : ''; };

test('nobody writes in a channel: no box, no form and nothing that is sent, in the code or in what it draws', () => {
  for (const [n, s] of [['the part', PART], ['the lazy file', LAZY]]) {
    const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /<textarea|<input|<form|<select|contenteditable|contentEditable|execCommand/i, n + ' draws nothing to type in');
    assert.doesNotMatch(code, /\.request\(|\.use\(|\.set\(\s*\{|\.add\(\s*\{|\.update\(|\.delete\(\)|sendBeacon|fetch\(/, n + ' sends nothing');
  }
  const P = page(); P.heads(WAR); P.box.RGC.tab = 'war-' + C1;
  const foot = { set innerHTML(v) { P.foot = v; }, hidden: true }; P.box.RGC.dock = { hidden: false, querySelector: q => (q === '#rgc-foot' ? foot : null) }; P.box.rgcFoot();
  assert.equal(foot.hidden, false); assert.equal(text(P.foot), 'The game writes this channel. Nobody can type in it. Open the war office');
  const all = Object.keys(CHAN_LINES).map((k, i) => ({ ...chanLine(k, { by: 'foe', h: 5, as: 'a', w: k === 'end' ? 'held' : true, b: 'r1', g: 1, q: 2, m: 'm1', nm: 'Fort', how: 'fell', n: 2, x: NOW + DAY, who: 'c', s: 'a' }), at: NOW + i }));
  P.lines(...all); const drawn = P.foot + P.ui().list({ ...WAR, reg: 'forbidden' }) + P.box.warOfficeView() + P.box.warControls({ id: 'foe' }); assert.doesNotMatch(drawn, /<(textarea|input|form|select)|contenteditable/i);
  assert.equal((P.ui().list(WAR).match(/<li class="rgc-l /g) || []).length, all.length, 'every line is there');
});

test('every line the server can write has words, and an own picture', () => {
  const P = page(); P.heads(WAR);
  assert.deepEqual(J(P.ui().kinds()).sort(), Object.keys(CHAN_LINES).sort(), 'the same kinds as the server’s');
  for (const w of CHAN_ENDS) { assert.match(say(P, WAR, 'end', { w }), /over|There is no war|ended with a surrender/, w); assert.doesNotMatch(say(P, WAR, 'end', { w }), /undefined/); if (w !== 'void') assert.doesNotMatch(say(P, WAR, 'end', { w }), /without a peace/, w + ' has words of its own'); }
  for (const how of SIEGE_ENDS) assert.match(say(P, WAR, 'lift', { by: 'me', nm: 'Fort Brask', how, h: 3 }), /Fort Brask|^You gave up/, how);
  assert.equal(say(P, WAR, 'nothing-like-it' in CHAN_LINES ? '' : 'war', { by: 'me' }), 'You began the war.');
  P.WCH.lines.set(C1, new Map([['y', { id: 'y', c: C1, k: 'later', at: NOW, t: NOW }]])); assert.doesNotMatch(P.ui().list(WAR), /rgc-l /, 'a kind this page does not know yet is left out');
});

test('each reader has its own words', () => {
  const A = page(), B = page({ uid: 'foe' }), X = page({ uid: 'c' }); for (const P of [A, B, X]) P.heads(WAR);
  const both = (k, src, src2 = src) => [say(A, WAR, k, src), say(B, WAR, k, src2)];
  assert.deepEqual(both('open', { by: 'me' }), ['You sent Brask &amp; Co a casus belli.', 'Ardent sent you a casus belli.']);
  assert.deepEqual(both('open', { by: 'me', nd: true }), ['You declared war on Brask &amp; Co without a casus belli.', 'Ardent declared war on you without a casus belli.']);
  assert.deepEqual(both('war', { by: 'me' }), ['You began the war.', 'Ardent began the war.']); assert.deepEqual(both('hex', { by: 'me', h: 7 }), ['You took the hex near town 7. Show it on the map', 'Ardent took the hex near town 7. Show it on the map']);
  assert.deepEqual(both('siege', { by: 'me', h: 7, nm: 'Fort Brask' }), ['You laid siege to Fort Brask near town 7.', 'Ardent laid siege to Fort Brask near town 7.']);
  assert.deepEqual(both('battle', { b: 'r1', h: 7, as: 'a', w: true }, { b: 'r1', h: 7, as: 'd', w: false }), ['You attacked the hex near town 7 and won. See the battle', 'You lost the battle for the hex near town 7. See the battle']);
  assert.deepEqual(both('battle', { b: 'r1', h: 7, as: 'a', w: false }, { h: 7, as: 'd', w: true }), ['Your attack on the hex near town 7 was beaten off. See the battle', 'You held the hex near town 7 against an attack.'], 'without a report, no link to one');
  assert.equal(say(A, WAR, 'battle', { b: 'r1', h: 7, as: 'a', w: true, fs: true }), 'You won the final storm of the siege near town 7. See the battle');
  assert.deepEqual(both('cfo', { by: 'me', n: 1 }), ['You offered a ceasefire of one day.', 'Ardent offered a ceasefire of one day.']); assert.match(both('cf', { x: NOW + DAY })[0], /^A ceasefire began\. It was agreed until T\+1440\.$/);
  assert.deepEqual(both('cfe', { by: 'foe', x: NOW + HOUR }), ['Brask &amp; Co ended the ceasefire early. It still holds until T+60.', 'You ended the ceasefire early. It still holds until T+60.']);
  assert.deepEqual([say(A, WAR, 'join', { who: 'c', nm: 'Corvin', s: 'a' }), say(B, WAR, 'join', { who: 'c', nm: 'Corvin', s: 'a' }), say(X, { ...WAR, s: 'a' }, 'join', { who: 'c', nm: 'Corvin', s: 'a' })],
    ['Corvin joined the war on your side.', 'Corvin joined the war on the side of Ardent.', 'You joined this war on the side of Ardent. From now on you read here what the region may see of it.']);
  assert.equal(say(X, { ...WAR, s: 'a' }, 'hex', { by: 'foe', h: 7 }), 'Brask &amp; Co took the hex near town 7. Show it on the map');
  /* a march it has seen: the time of its arrival is the warning's, and stands there no longer than it */
  assert.equal(say(B, WAR, 'seen', { m: 'm1', h: 7, by: 'me' }), 'Your border patrols saw troops of Ardent on their way to your hex near town 7. Show it on the map'); assert.equal(say(B, WAR, 'seen', { m: 'm1' }), 'Your border patrols saw troops on their way to your land.', 'what its level of warning does not tell, the line does not');
  B.box.CWN.all.set('m1', { end: NOW + 5 * 60000 }); assert.match(say(B, WAR, 'seen', { m: 'm1', h: 7 }), /They arrive in 5 min, at T\+5\./); B.clock.t = NOW + 6 * 60000; assert.match(say(B, WAR, 'seen', { m: 'm1', h: 7 }), /They arrive any moment now\./);
  assert.match(text(A.ui().list(WAR)), /^Ardent You ⇄ Brask &amp; Co You read here what your own nation knows\. Brask &amp; Co reads its own lines, not yours\./); assert.match(text(X.ui().list({ ...WAR, s: 'a', j: { c: { nm: 'Corvin', s: 'a', t: NOW } } })), /^Ardent with Corvin ⇄ Brask &amp; Co You read here what the region may see of this war/);
  const vsNpc = B.ui().list({ ...UNDER, d: 'foe', a: 'npc-x', an: 'Abacus' }); assert.match(text(vsNpc), /^Abacus ⇄ .* You You read here what your own nation knows\. /); assert.doesNotMatch(vsNpc, /reads its own lines/, 'a computer nation reads nothing');
});

test('a name is never markup', () => {
  const P = page(), bad = '<img src=x onerror=1>', H = { ...WAR, d: 'gone', dn: bad, j: { also: { nm: bad, s: 'a', t: NOW } } }; P.heads(H);
  for (const [k, src] of [['war', { by: 'gone' }], ['siege', { by: 'gone', h: 3, nm: bad }], ['lift', { by: 'me', h: 3, nm: bad, how: 'held' }], ['join', { who: 'also', nm: bad, s: 'd' }], ['left', { who: 'also', nm: bad }], ['end', { w: 'give' }]]) { say(P, H, k, src); assert.doesNotMatch(P.ui().list(H), /<img/, k); }
  assert.doesNotMatch(P.box.warOfficeView() + P.box.rgcTabLabel('war-' + C1, P.box.rgcTabs()[2][1]), /<img/);
});

test('the line under the title: the time to the first possible attack, then the war, a ceasefire, and the end', () => {
  const P = page(); P.heads(HEAD); const st = H => text(P.ui().status(H)), c = { c: C1, u: 'me', d: 'foe', st: 'on', w: NOW + 12 * HOUR, x: NOW + 40 * HOUR, m: [{ k: 'sorry' }] };
  assert.equal(st(HEAD), 'First attack possible in 720 min', 'before its casus belli has loaded'); assert.match(P.ui().status(HEAD), /<b data-cas-t="1800043200000">/, 'the page keeps it going'); assert.equal(st({ ...HEAD, aw: true }), 'First attack possible in at most 720 min');
  P.box.casus.set(C1, { ...c, w: NOW + 6 * HOUR }); assert.equal(st({ ...HEAD, aw: true }), 'First attack possible in 360 min', 'its player opened the game: the casus belli knows');
  P.clock.t = NOW + 7 * HOUR; assert.equal(st(HEAD), 'The war may begin now, until T+2400'); P.clock.t = NOW + 41 * HOUR; assert.equal(st(HEAD), 'The casus belli has run out');
  assert.equal(st(WAR), 'At war since day 0'); P.clock.t = NOW + HOUR; assert.equal(st({ ...WAR, nd: true }), 'First attack possible in 660 min');
  P.box.wars.set('foe~me', { cf: { x: NOW + 3 * HOUR } }); assert.equal(st(WAR), 'Ceasefire for another 120 min');
  assert.equal(st({ ...WAR, st: 'end', ed: { t: NOW + DAY, w: 'held' } }), 'Demands met · day 1 · read only'); assert.equal(st({ ...WAR, st: 'end', ed: { t: NOW, w: 'gave' } }), 'Settled without a war · day 0 · read only'); assert.equal(st({ ...WAR, lf: NOW }), 'You left this war · day 0 · read only');
});

test('a deal that stands is a card where its line would be, and a line again once it does not', () => {
  const P = page({ uid: 'foe' }); P.heads(HEAD); const c = { u: 'me', d: 'foe', st: 'on', at: NOW, w: NOW + 12 * HOUR, x: NOW + 40 * HOUR, m: [{ k: 'hex', c: [1, 2] }, { k: 'sorry' }] };
  const L = [{ k: 'open', by: 'me' }, { k: 'offer', by: 'foe', at: NOW + 5 }], card = () => (P.ui().list(HEAD).match(/<li class="rgc-l rgc-sys wch-l wch-card"[\s\S]*?<\/li>/g) || []).map(x => text(x.replace(/<time[\s\S]*?<\/time>/, '')));
  P.lines(L[0]); assert.deepEqual(card(), [], 'nothing known of it yet: the line alone'); P.box.casus.set(C1, c);
  assert.deepEqual(card(), ['Demands Ardent demands that you hand over 2 hexes, and apologise in public. They can be met until the war begins. The casus belli runs out T+2400. See it in the war office']); assert.doesNotMatch(P.ui().list(HEAD), /sent you a casus belli/);
  P.lines(L[1]); P.box.casus.set(C1, { ...c, o: { at: NOW + 5, m: [{ k: 'sorry' }] } }); assert.deepEqual([card().length, card()[0].split(' ')[0], card()[1]], [2, 'Demands', 'Counter-offer You offer to apologise in public instead. It can be taken until T+2400. See it in the war office'], 'the demands stay beside it: they can still be met');
  P.box.casus.set(C1, { ...c, st: 'gave' }); assert.deepEqual(card(), []); assert.match(text(P.ui().list(HEAD)), /Ardent sent you a casus belli\..*You made a counter-offer\./);
  P.box.casus.clear(); P.box.wars.set('foe~me', { c: C1, st: 'war', m: c.m }); assert.match(card()[0], /They can still be met\. That ends the war\./);
  P.box.wars.set('foe~me', { c: C1, st: 'war', m: [], co: { u: 'me', at: NOW + 9, n: 3, x: NOW + HOUR } }); P.lines({ k: 'cfo', by: 'me', n: 3, at: NOW + 9 }, { k: 'cfo', by: 'me', n: 2, at: NOW + 7 }); assert.deepEqual(card(), ['Ceasefire Ardent offers a ceasefire of 3 days. It can be taken for another 60 min, until T+60. See it in the war office'], 'this offer, not the one before it');
  P.clock.t = NOW + 2 * HOUR; assert.deepEqual(card(), []);
});

test('the buttons on a card: the side that owes the answer has them, and the side that made an offer of its own can change it', () => {
  const HX = [{ k: 'hex', c: [1, 2] }, { k: 'sorry' }], c = { id: C1, u: 'me', d: 'foe', st: 'on', at: NOW, w: NOW + 12 * HOUR, x: NOW + 40 * HOUR, m: HX }, wars = { c: C1, a: 'me', d: 'foe', p: 'foe~me', st: 'war', x: NOW + 9 * DAY, m: HX };
  /* each button of the one card: what it is, and what it says */
  const see = (uid, line, { cas, war, may = true, busy, ...more } = {}) => { const P = page({ uid }); Object.assign(P, { may }, more); P.heads(war ? WAR : HEAD); if (cas !== null) P.box.casus.set(C1, { ...c, ...cas }); if (war) P.box.wars.set('foe~me', { ...wars, ...war }); if (busy) busy(P.box); P.lines(line); const h = (P.ui().list(war ? WAR : HEAD).match(/<li class="rgc-l rgc-sys wch-l wch-card"[\s\S]*?<\/li>/) || [''])[0];
    return { P, h, b: [...h.matchAll(/<button [^>]*data-(wch|cas|ccf|pce)="([\w-]+)"([^>]*)>([^<]+)</g)].map(m => [m[1] + ':' + m[2], m[4], ...(/ disabled/.test(m[3]) ? ['off'] : [])]) }; };
  const office = [['wch:office', 'See it in the war office']], open = { k: 'open', by: 'me' }, offer = { k: 'offer', by: 'foe', at: NOW + 5 }, o = { at: NOW + 5, m: [{ k: 'sorry' }] };
  /* the demands */
  let r = see('foe', open); assert.deepEqual(r.b, [['cas:give', 'Accept…'], ['cas:no', 'Refuse'], ['cas:counter', 'Make a counter-offer…']]); assert.match(r.h, new RegExp(`data-cas="give" data-id="${C1}"`)); assert.ok(r.P.fetched.has('cacasus'), 'the page that answers is on its way before the press');
  assert.deepEqual(see('me', open).b, office, 'who demands waits'); assert.deepEqual(see('foe', open, { may: false }).b, office, 'while its lever is shut, or the page cannot act');
  r = see('foe', open, { cas: { no: NOW + 1 } }); assert.deepEqual(r.b, [['cas:give', 'Accept…'], ['cas:counter', 'Make a counter-offer…']]); assert.match(text(r.h), /You refused them\. They can be met until the war begins/); assert.match(text(see('me', open, { cas: { no: NOW + 1 } }).h), /Brask &amp; Co refused them\./);
  assert.deepEqual(see('foe', open, { cas: { nw: true } }).b, [['cas:give', 'Accept…'], ['cas:no', 'Refuse']], 'no time to answer: no counter-offer');
  assert.deepEqual(see('foe', open, { cas: { st: 'war' }, war: {} }).b, [['cas:give', 'Accept…']], 'in the war they can still be met'); assert.deepEqual(see('me', open, { cas: { st: 'war' }, war: {} }).b, office);
  /* a counter-offer; once refused it is a line, and the demands stand alone */
  assert.deepEqual(see('me', offer, { cas: { o } }).b, [['cas:offer', 'Accept…'], ['cas:no', 'Refuse']]); assert.deepEqual(see('foe', offer, { cas: { o } }).b, office); assert.equal(see('me', offer, { cas: { o: { ...o, no: NOW + 9 } } }).h, '');
  assert.deepEqual(see('foe', open, { cas: { o } }).b, [['cas:give', 'Accept…'], ['cas:no', 'Refuse']], 'one counter-offer to a casus belli');
  /* a ceasefire: its buttons know the war they are about */
  const co = { co: { u: 'me', at: NOW + 9, n: 3, x: NOW + HOUR } }, cfo = { k: 'cfo', by: 'me', n: 3, at: NOW + 9 }; r = see('foe', cfo, { war: co }); assert.deepEqual(r.b, [['ccf:take', 'Accept'], ['ccf:off', 'Refuse'], ['ccf:ask-offer', 'Make another offer…']]); assert.match(r.h, /class="row wch-b" data-p="foe~me"/);
  assert.deepEqual(see('me', cfo, { war: co }).b, [['ccf:ask-offer', 'Change it…'], ['ccf:off', 'Take it back']]); assert.deepEqual(see('foe', cfo, { war: co, may: false }).b, office);
  r = see('foe', cfo, { war: co, busy: b => { b.CCF.busy = 'take'; b.CCF.msg = 'No <b>.'; b.CCF.id = 'foe~me'; } }); assert.deepEqual(r.b.map(x => x[1] + (x[2] ? ' ' + x[2] : '')), ['Sending… off', 'Refuse off', 'Make another offer… off']); assert.match(r.h, /role="alert">No &lt;b>\.</);
  /* peace */
  const po = (more = {}) => ({ po: { u: 'me', at: NOW + 7, ...more } }), pco = { k: 'pco', by: 'me', at: NOW + 7 }; r = see('foe', pco, { war: po() }); assert.deepEqual(r.b, [['pce:take', 'Accept'], ['pce:off', 'Refuse']]); assert.match(text(r.h), /^Peace Ardent offers peace\. give 0, get 0 from Ardent\. Left unanswered, it takes effect by itself in 1440 min, at T\+1440\./); assert.match(r.h, /data-pce="take" data-id="me"/);
  assert.match(text(see('me', pco, { war: po() }).h), /You offer peace\. .* Your army holds its fire\. Left unanswered/); assert.deepEqual(see('me', pco, { war: po() }).b, [['pce:off', 'Take it back']]);
  const land = { stake: { g: [3], k: [] } }; assert.deepEqual(see('foe', pco, { war: po(), ...land }).b.at(-1), ['pce:ask', 'Make another offer…']); assert.deepEqual(see('me', pco, { war: po(), ...land }).b[0], ['pce:ask', 'Change it…']);
  r = see('foe', pco, { war: po({ g: [3], k: [4, 5], x: NOW + HOUR }) }); assert.deepEqual(r.b[0], ['pce:take', 'Accept…'], 'land of its own is asked for: it reads that first'); assert.match(text(r.h), /give 2, get 1 from Ardent\. It can be taken for another 60 min, until T\+60\. Until then the war goes on\./);
  assert.equal(see('foe', { ...pco, at: NOW + 1 }, { war: po() }).h, '', 'an earlier offer is a line'); assert.equal(see('foe', pco, { war: {} }).h, '');
  /* nothing is sent from the channel's own code */
  assert.doesNotMatch(LAZY, /caPeace|caCease|caCasus'/);
});

test('a channel its defender has muted: cards count as new and nothing else, and its button stands where the words are', () => {
  const P = page({ uid: 'foe' }), { box } = P; vm.runInContext('wchMuteBtn=H=>`<button data-wcm="${H.mu?0:1}">m</button>`', box); const mine = mu => { P.heads({ ...WAR, mu }); return box.rgcTabNew('region')['war-' + C1]; };
  const ls = [{ k: 'war' }, { k: 'hex', h: 3 }, { k: 'open' }, { k: 'cfo', n: 1 }, { k: 'pco' }, { k: 'pcr' }]; P.heads(WAR); P.lines(...ls.map(l => ({ by: 'me', ...l }))); assert.deepEqual([mine(false), mine(true), mine(undefined)], [6, 3, 6]); mine(true); assert.deepEqual(J(vm.runInContext('WCH_CARDS', box)), [...CHAN_CARDS]);
  const foot = { set innerHTML(v) { P.foot = v; }, hidden: true }; box.RGC.tab = 'war-' + C1; box.RGC.dock = { hidden: false, querySelector: q => (q === '#rgc-foot' ? foot : null) }; box.rgcFoot(); assert.match(P.foot, /It is muted: only offers count as new\.<\/p><button data-wcm="0">/); P.heads({ ...WAR, mu: false }); box.rgcFoot(); assert.match(P.foot, /Nobody can type in it\.<\/p><button data-wcm="1">/, 'drawn anew when that changes');
  assert.match(box.warOfficeView(), /data-wcm="1"/);
});

test('the drawer: a category of its own, a tab for each channel, and what is new counted', () => {
  const P = page(), { box } = P; assert.deepEqual(J(box.RGC_CATS).map(c => c[0]), ['region', 'world', 'dip', 'war', 'haps']); assert.equal(box.rgcCatOf('war-x'), 'war'); assert.equal(box.rgcCatOf('world'), 'world');
  assert.deepEqual(J(box.rgcTabs()).length, 3, 'no channel, no tab'); P.heads(HEAD, { ...HEAD, c: 'old1', st: 'end', ed: { t: NOW - 2 * DAY, w: 'max' }, at: NOW - 9 * DAY }, { ...HEAD, c: 'old2', st: 'end', ed: { t: NOW - HOUR, w: 'max' }, at: NOW - 8 * DAY }, { ...HEAD, c: 'far', reg: 'atlantis' });
  assert.deepEqual(J(box.rgcTabs()).map(t => t[0]), ['region', 'world', 'war-' + C1, 'war-old2', 'haps'], 'over for less than a day still has its tab, another region’s none'); assert.equal(box.rgcTabs()[2][1], 'Ardent ⇄ Brask & Co');
  assert.equal(text(box.rgcTabLabel('war-' + C1, 'Ardent ⇄ Brask & Co')), '⇄ Brask &amp; Co Ardent ⇄ Brask &amp; Co, war channel'); assert.equal(box.rgcTabLabel('world', 'World'), 'World');
  P.lines({ k: 'open', by: 'me' }, { k: 'offer', by: 'foe' }, { k: 'war', by: 'foe', t: NOW - 2 * DAY }, { k: 'offer', by: 'foe', c: 'old1' });
  assert.equal(box.rgcCount(), 3, 'the other’s of today: not its own, nor what is older than a day'); assert.deepEqual(J(box.rgcTabNew('region')), { region: 2, ['war-' + C1]: 1, 'war-old2': 0 }); assert.equal(box.rgcTabNew('war-' + C1)['war-' + C1], 0, 'the tab being read has nothing new');
  /* opened: all of it is read once, from its own collection, and what it holds counts as read when it has been drawn */
  box.RGC.open = false; P.press('open', { id: C1 }); assert.deepEqual([box.RGC.tab, box.RGC.open, P.gets.length, P.gets[0].q.path, J(P.gets[0].q.w), P.gets[0].q.l], ['war-' + C1, true, 1, 'caForces/me/chl', [['c', '==', C1]], 200]); P.press('open', { id: C1 }); assert.equal(P.gets.length, 1);
  /* after a reload: the drawer asked for its tabs first and stands on Region; the channel it was left on comes back with them */
  const Q = page(); Q.store['edictum.rgc.tab'] = 'war-' + C1; Q.heads(HEAD); assert.deepEqual([Q.box.RGC.tab, Q.painted.length], ['war-' + C1, 1]); Q.box.RGC.tab = 'region'; Q.heads(HEAD); assert.equal(Q.box.RGC.tab, 'region', 'once');
  const Z = page(); Z.store['edictum.rgc.tab'] = 'war-gone'; Z.heads(HEAD); assert.equal(Z.box.RGC.tab, 'region'); const Y = page(); Y.store['edictum.rgc.tab'] = 'war-' + C1; Y.box.RGC.tab = 'world'; Y.heads(HEAD); assert.equal(Y.box.RGC.tab, 'world', 'a tab chosen meanwhile stays');
  P.press('open', { id: 'nope' }); assert.equal(box.RGC.tab, 'war-' + C1); box.rgcSetTab('war-old1'); assert.ok(J(box.rgcTabs()).some(t => t[0] === 'war-old1'), 'an earlier one has a tab while it is read'); assert.equal(P.gets.length, 2);
});

test('painted: the drawer’s own parts, with the lines of this channel, read once they are seen', async () => {
  const P = page(), { box } = P; P.heads(HEAD); P.lines({ k: 'offer', by: 'foe', t: NOW + 5 }); const el = () => ({ setAttribute(k, v) { this[k] = v; }, classList: { remove() {} }, contains: () => false, scrollTop: 7, textContent: '', innerHTML: '' }), parts = { '#rgc-body': el(), '#rgc-list': el(), '.rgc-ht .eyebrow': el(), '#rgc-h': el(), '#rgc-sub': el(), '#rgc-foot': el(), '.rgc-jump': el() };
  box.RGC.dock = { hidden: false, querySelector: q => parts[q] || null }; box.RGC.tab = 'war-' + C1; box.document.activeElement = null; box.rgcListPut = (l, h) => { l.innerHTML = h; }; box.rgcPaint();
  assert.deepEqual([parts['.rgc-ht .eyebrow'].textContent, parts['#rgc-h'].textContent, text(parts['#rgc-sub'].innerHTML), parts['#rgc-body']['aria-labelledby']], ['War channel', 'Ardent ⇄ Brask & Co', 'First attack possible in 720 min', 'rgc-tab-war-' + C1]); assert.match(parts['#rgc-list'].innerHTML, /made a counter-offer/); assert.equal(box.rgcCount(), 2, 'nothing of it is new any more'); assert.equal(P.store['edictum.rgc.war.' + C1], String(NOW + 5));
  P.gets[0].no(new Error('offline')); await settle(); box.rgcPaint(); assert.match(text(parts['#rgc-list'].innerHTML), /could not be read just now\. Try again/); const n = P.gets.length; assert.equal(n, 1, 'a paint does not ask again by itself'); P.press('again', { id: C1 }); assert.equal(P.gets.length, 2); assert.doesNotMatch(P.ui().list(HEAD), /could not be read/);
  P.lazyOff = true; box.rgcPaint(); assert.match(parts['#rgc-list'].innerHTML, /Loading the war channel/); box.RGC.tab = 'world'; box.rgcPaint(); box.rgcHead(); box.rgcFoot(); assert.deepEqual(P.painted.slice(-3), ['own', 'head', 'foot'], 'every other tab is as it was');
});

test('the listeners: the channels wherever Ares is on, their lines while one is open; none left behind', () => {
  const P = page(); P.box.shell(); assert.deepEqual(P.listens.map(q => [q.n, q.path, J(q.o), q.l]), [['ca.channels', 'caForces/me/chn', ['at', 'desc'], 20]]); P.heads(); assert.equal(P.listens.length, 1, 'no channel, no lines to follow');
  P.heads(HEAD); assert.deepEqual([P.listens[1].n, P.listens[1].path, J(P.listens[1].o), P.listens[1].l], ['ca.channel-lines', 'caForces/me/chl', ['t', 'desc'], 60]); P.heads(HEAD); assert.equal(P.listens.length, 2);
  P.heads({ ...HEAD, st: 'end', ed: { t: NOW - 3 * DAY, w: 'max' } }); assert.equal(P.listens[1].live, false, 'over: nothing more to hear'); P.S.nation = null; P.box.shell(); assert.equal(P.listens[0].live, false); assert.equal(P.WCH.heads.size, 0);
  assert.deepEqual(J(P.box.casDraw()), 'cas'); assert.deepEqual(J(P.box.cwrDraw()), 'war');
});

test('the war office lists them, and the war box leads there; without the chat they open in the page', () => {
  const P = page(), { box } = P; assert.equal(box.warOfficeView(), '<header></header><div class="wo-grid"></div>', 'no channel yet: as it was'); P.heads(WAR, { ...HEAD, c: 'old1', st: 'end', ed: { t: NOW - 2 * DAY, w: 'give' }, at: NOW - 9 * DAY });
  P.lines(...['open', 'war', 'hex', 'hex', 'cfo'].map((k, i) => ({ k, by: 'foe', h: 10 + i, n: 1, at: NOW + i }))); const h = box.warOfficeView(); assert.match(h, /<header><\/header><section class="section wch-office" data-ca="ca1"[\s\S]*<\/section><div class="wo-grid">/);
  assert.match(text(h), /^War channels Ardent ⇄ Brask &amp; Co 5 new At war since day 0 Brask &amp; Co took the hex near town 12\. .*near town 13\..*Brask &amp; Co offered a ceasefire of one day\. T\+0 Open the channel: Ardent ⇄ Brask &amp; Co Earlier channels Ardent ⇄ Brask &amp; Co Demands accepted · day -2 · read only Read it/); assert.equal((h.match(/<li class="rgc-l /g) || []).length, 3, 'the last three');
  const w = box.warControls({ id: 'foe' }); assert.match(w, /^<div class="war-box"><p>At war<\/p><div class="row wch-row" data-ca="ca1"><button type="button" class="btn ghost small" data-wch="open" data-id="cbAAAAAAAAAA">War channel <span class="wch-n">5 new<\/span><\/button><\/div><\/div>$/, 'inside its box'); assert.equal(box.warControls({ id: 'c' }), '<div class="war-box"><p>At war</p></div>', 'another nation’s is as it was');
  /* the chat turned off in Settings: all of it in the war office */
  const Q = page({ chat: false }); Q.heads(WAR); Q.lines(...[0, 1, 2, 3, 4].map(i => ({ k: 'hex', by: 'foe', h: 10 + i, at: NOW + i }))); Q.press('open', { id: C1 }); assert.deepEqual([Q.went, Q.box.RGC.tab], [['war'], 'region']); assert.equal((Q.box.warOfficeView().match(/<li class="rgc-l /g) || []).length, 5); assert.match(Q.box.warOfficeView(), />Show less</); Q.press('open', { id: C1 }); assert.equal((Q.box.warOfficeView().match(/<li class="rgc-l /g) || []).length, 3);
});

test('its buttons: the war office, the map, and a battle older than the page follows', async () => {
  const P = page(), { box } = P; P.heads(WAR); P.narrow = true; P.press('office'); assert.deepEqual([P.went, J(P.aside)], [['war'], [[false, true]]], 'on a phone the drawer steps aside'); box.RGC.open = true; P.press('map', { c: '12' }); assert.deepEqual([P.at, P.S.mapCell, P.S.view], [12, 12, 'map']); P.at = 0; P.press('map', { c: '1000' }); P.press('map', { c: 'x' }); assert.equal(P.at, 0);
  const el = {}; box.CRP.all.push({ id: 'r9' }); box.crpSee('r9', el); assert.deepEqual(P.seen, [['r9', el]]); assert.equal(P.gets.length, 0, 'one it follows needs no read');
  box.crpSee('r1', el); assert.equal(P.gets[0].q.path, 'caForces/me/rep/r1'); P.gets[0].ok({ exists: true, data: () => ({ reg: 'forbidden', me: {} }) }); await settle(); assert.deepEqual([P.seen.length, box.CRP.old.get('r1').id], [2, 'r1']);
  box.crpSee('r2', el); P.gets[1].ok({ exists: false }); await settle(); assert.deepEqual(P.toasts, ['The report of that battle is no longer kept.']); box.crpSee('r3', el); P.gets[2].no(new Error('x')); await settle(); assert.match(P.toasts[1], /could not be loaded/); assert.equal(P.seen.length, 2);
});

test('dark: where Citadel Ares 1 is off there is no channel, no listener and no part of it on any page', () => {
  const P = page({ on: false }), { box } = P; box.shell(); assert.equal(P.listens.length, 0); box.WCH.heads.set(C1, HEAD); assert.equal(box.rgcTabs().length, 3); assert.equal(box.rgcCount(), 2); assert.deepEqual(J(box.rgcTabNew('')), { region: 2 }); assert.doesNotMatch(box.warOfficeView() + box.warControls({ id: 'foe' }), /wch/); box.WCH.heads.clear();
  P.press('open', { id: C1 }); P.press('office'); P.press('map', { c: '1' }); box.crpSee('r1', null); assert.deepEqual([P.went, P.gets.length, P.seen.length], [[], 0, 1]);
  for (const s of [PART, LAZY]) assert.match(s, /data-ca="ca1"/, 'what it adds to a page is marked as Ares’'); assert.match(PART, /caHere\('ca1'\)/); assert.match(LAZY, /90|earlier/i); assert.equal(CHAN_DAYS, 90, 'the foot says 90 days');
  assert.match(PART, /for 90 days after its end/);
});
