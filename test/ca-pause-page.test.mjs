// The page of a pause of a region's wars (#846; docs/ca-pause.md): game/parts/js/2027-01-11-ca-pause.js, its rules in
// 0190-regions-after-load.js and the portal's game/lazy/capause.js, on stand-ins. These tests check:
//   - the page and the server judge the same: whether a pause holds, until when, and where a march stands;
//   - while one holds nothing attacks and no war is declared, each with the reason; a computer nation does not strike; what is
//     under way, and peace, stays; without one every page is as it was; and nothing of it while the part is off;
//   - the word of it on the map, the War Room, the Armed Forces page, the first page, the bell and the region's news, and that the
//     pages are drawn again when it is over;
//   - the portal: a row a region, a confirmation that says what it does, what it sends, its log; admins alone.
// The server: test/ca-pause.test.mjs, test/ca-pause-due.test.mjs; in a browser: test/ca-pause-e2e.mjs.
//   node --test test/ca-pause-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/ca-pause-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const REGS = read('game/parts/js/0190-regions-after-load.js'), PART = read('game/parts/js/2027-01-11-ca-pause.js');
const a0 = REGS.indexOf('/* pause-rules:'), RULES = REGS.slice(a0, REGS.indexOf('\n', REGS.indexOf('function caPzSay(')));
assert.ok(a0 > 0 && /pause-rules end/.test(RULES));
const HOUR = 3600000, NOW = 1_800_000_000_000, J = x => JSON.parse(JSON.stringify(x)), Z = (o = {}) => ({ i: 'pz01', a: NOW - HOUR, x: NOW + 5 * HOUR, w: 'admin', ...o });
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();

function page({ pz = { forbidden: Z() }, on = true, view = 'nation', owner = true, answer } = {}) {
  const W = { clock: NOW, toasts: [], drawn: 0, maps: 0, timers: [], sent: [], ran: [], L: {} }, S = { view, nation: { name: 'Ardent' }, mode: 'world', isOwner: owner, confirmWar: 'foe' };
  const box = { S, REG: { id: 'forbidden' }, CA_DOC: '_ca', RCTRL: { states: { _ca: { pz } } }, caHas: (o, k) => Object.prototype.hasOwnProperty.call(o, k), caHere: () => on, LZ_API: { cadivs: () => ({ a: 1 }), casend: () => ({}), camarchmap: () => ({}) }, NOTIF_SOURCES: [], HAP_REGION_SOURCES: [], VIEWS_EXT: { army: () => '<header><h1>Armed Forces</h1></header><div class="cay"></div>' },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), peaceWhen: t => 'T+' + Math.round((t - NOW) / HOUR), fmtWait: ms => Math.round(ms / HOUR) + ' hours', adminTime: t => 'T+' + Math.round((t - NOW) / HOUR) + 'h', toast: t => W.toasts.push(t), render: () => { W.drawn++; }, redrawMaps: () => { W.maps++; }, updateMapPanel: () => { W.drawn++; },
    wrAttackWhy: () => 'as ever', npcCounter: () => ({ cell: 5 }), targetPanel: () => '<dl><dt>x</dt></dl><button class="btn danger solid" data-act="attack" data-c="5">Attack</button><button class="btn" data-act="map-close">Close</button>', warNotice: () => '<i>war</i>', go: () => {}, shell: () => 'shell', caAdmSection: () => '<section id="adm"></section>', lzWait: () => 'Loading',
    warControls: x => (x.peace ? '<button data-act="war-peace">Offer peace</button>' : '<div class="row"><button class="btn danger" data-act="war-ask" data-id="foe">Declare war…</button><button type="button" class="btn" data-cas="open" data-id="foe">Send a casus belli…</button><button data-cas="give">Accept</button></div>'), declareWar: id => { W.ran.push(['war', id]); }, casOpen: id => { W.ran.push(['cas', id]); },
    worldMapView: () => '<h1>Map</h1><div class="mpr map-layout"><b>map</b></div>', warOfficeView: () => '<header class="vh"><h1>The War Room</h1></header><div class="cwm"></div>', adminRequest: async q => { W.sent.push(J(q)); return answer ? answer(q) : W.page; },
    document: { addEventListener: (e, f) => (W.L[e] = W.L[e] || []).push(f), getElementById: id => (W.el || {})[id] || null }, window: { EDICTUM_PROBE: () => {} }, setTimeout: (f, ms) => { W.timers.push({ f, ms }); return W.timers.length; }, clearTimeout: () => {}, Number, Object, Array, Math, String, JSON, Infinity, console };
  box.Date = class extends Date { constructor(...x) { super(...(x.length ? x : [W.clock])); } static now() { return W.clock; } };
  let mod = null; box.lzMod = n => mod || (mod = (vm.runInContext(read(`game/lazy/${n}.js`), box), box.window.EdictumLazy[n](box.LZ_API[n]())));
  vm.createContext(box); vm.runInContext(RULES + '\n' + PART, box);
  return Object.assign(W, { S, box, X: box.window.EDICTUM_PROBE.caPause, run: c => vm.runInContext(c, box), fire: (type, target) => { for (const f of W.L[type] || []) f({ type, target }); },
    click: (act, data = {}) => { const b = { dataset: { act, ...data } }; b.closest = () => b; W.fire('click', b); }, settle: () => new Promise(r => setTimeout(r, 2)) });
}

test('the page judges as the server does, whatever the document holds', () => {
  const W = page(), all = [null, {}, { pz: null }, { pz: [] }, { pz: { forbidden: null } }, { pz: { forbidden: Z() } }, { pz: { forbidden: Z({ a: NOW }) } }, { pz: { forbidden: Z({ a: NOW + 1 }) } }, { pz: { forbidden: Z({ x: NOW }) } }, { pz: { forbidden: Z({ x: NOW + 1, w: 'live' }) } }, { pz: { forbidden: Z({ w: 'truce' }) } },
    { pz: { forbidden: Z({ w: 'constructor' }) } }, { pz: { forbidden: Z({ i: '!' }) } }, { pz: { forbidden: Z({ i: 'abc' }) } }, { pz: { forbidden: Z({ a: '5' }) } }, { pz: { forbidden: Z({ x: NaN }) } }, { pz: { forbidden: Z({ a: NOW, x: NOW - 1 }) } }, { pz: { meridian: Z() } }];
  for (const d of all) for (const r of ['forbidden', 'meridian', 'toString']) { const p = W.X.caPzOf(d, r, NOW), q = P.pauseOn(P.pausesOf(d), r, NOW); assert.deepEqual(p && J(p), q && J(q), JSON.stringify(d) + r); }
  const clock = W.run('caPzClock'); for (const pu of [null, undefined, {}, { f: 10, n: 5 }, { f: 10, n: 0 }, { f: 'x', n: 5 }]) for (const t of [9, 10, 14, 15, 16]) assert.equal(clock(pu, t), P.pauseClock(pu, t));
  assert.deepEqual(J(W.run('CA_PZ_WHY')), J(P.PAUSE_WHY));
});
test('while it holds nothing attacks and no war begins, each with the reason; peace and answers stay', () => {
  const W = page(), { X } = W, SAY = 'The wars of this region are paused until T+5. No march sets out, no war begins and no battle is fought before that is over.';
  assert.equal(X.wrAttackWhy({ id: 'foe' }), SAY); assert.equal(X.npcCounter({}, 0, NOW), null); assert.ok(X.npcCounter({}, 0, NOW - 2 * HOUR), 'a strike of before it began'); assert.ok(X.npcCounter({}, 0), 'nor is the panel’s own look');
  const t = X.targetPanel(); assert.match(t, /data-act="attack" data-c="5" disabled>/); assert.match(t, /data-act="map-close">/); assert.ok(t.includes(`<p class="mp-note cpz-tp">${SAY}</p>`));
  const w = X.warControls({ id: 'foe' }); assert.match(w, /^<p class="hint cpz-w"/); assert.match(w, /data-act="war-ask" data-id="foe" disabled>/); assert.match(w, /data-cas="open" data-id="foe" disabled>/); assert.match(w, /data-cas="give">/);
  assert.equal(X.warControls({ id: 'foe', peace: true }), '<button data-act="war-peace">Offer peace</button>'); assert.doesNotMatch(X.warControls({ id: 'me', me: true }), /cpz/);
  X.declareWar('foe'); W.run('casOpen("foe")'); assert.deepEqual([W.ran, W.toasts, W.S.confirmWar], [[], [SAY, SAY], null]);
  assert.deepEqual(Object.keys(W.run('LZ_API.cadivs()')).sort(), ['a', 'caPzClock', 'caPzOn', 'caPzSay']);
});
test('it is said on every page it matters on, and the pages are drawn again once it is over', () => {
  const W = page({ view: 'map' }); const b = text(W.X.cpzBox()); assert.match(b, /^The wars of this region are paused until T\+5\. 5 hours left\. Divisions on the march stay where they are/);
  assert.match(W.run('worldMapView()'), /^<h1>Map<\/h1><section class="cpz" data-ca="ca1"[\s\S]*<\/section><div class="mpr map-layout">/); assert.match(W.run('warOfficeView()'), /<\/header><section class="cpz"[\s\S]*<\/section><div class="cwm">/); assert.match(W.run('VIEWS_EXT.army()'), /<\/header><section class="cpz"[\s\S]*<div class="cay">/);
  assert.match(text(W.X.warNotice()), /^Pause The wars of this region are paused until T\+5\. Your divisions stay where they are\./); assert.match(W.X.warNotice(), /<i>war<\/i>$/);
  assert.deepEqual(J(W.box.NOTIF_SOURCES[0](W.S.nation, NOW)), [{ t: NOW - HOUR, k: 'war', kl: 'War office', txt: 'The wars of this region are paused until T+5.', go: 'war' }]); assert.equal(W.box.HAP_REGION_SOURCES[0]().length, 1);
  assert.equal(W.run('shell()'), 'shell'); const T = W.timers.at(-1); assert.equal(T.ms, 5 * HOUR + 300); W.clock = NOW + T.ms; T.f(); assert.deepEqual([W.drawn, W.maps], [1, 1]); assert.equal(W.X.cpzBox(), '');
});
test('without a pause, in another region’s, and where the part is off, every page is as it was', () => {
  for (const o of [{ pz: undefined }, { pz: { meridian: Z() } }, { pz: { forbidden: Z({ x: NOW }) } }, { on: false }]) {
    const W = page(o), { X } = W; if (o.pz === undefined && 'pz' in o) W.box.RCTRL.states._ca = {};
    assert.equal(X.wrAttackWhy({ id: 'foe' }), 'as ever'); assert.ok(X.npcCounter({}, 0, NOW)); assert.doesNotMatch(X.targetPanel() + X.warControls({ id: 'foe' }) + W.run('worldMapView()+warOfficeView()+VIEWS_EXT.army()') + X.warNotice(), /cpz|disabled/);
    X.declareWar('foe'); W.run('casOpen("foe")'); assert.equal(W.ran.length, 2); assert.equal(W.box.NOTIF_SOURCES[0](W.S.nation, NOW).length + W.box.HAP_REGION_SOURCES[0]().length, 0); W.run('shell()'); assert.equal(W.timers.length, 0);
  }
});
test('the portal: a region paused and a pause ended after one confirmation that says what it does; logged; admins alone', async () => {
  const regs = pz => [{ id: 'forbidden', n: 'The Forbidden Reach', on: true, pz }, { id: 'meridian', n: 'Meridian', on: false, pz: null }, { id: 'orient', n: 'Orient', on: false, pz: null }], D = (pz, more = {}) => ({ at: NOW, max: 720, regs: regs(pz), behind: false, log: [], names: {}, ...more });
  const W = page({ pz: {}, view: 'admin-forbidden', answer: q => (q.op === 'caPz' ? D(null) : { reg: q.reg, pz: Z({ x: NOW + q.h * HOUR }), page: D(q.h ? Z({ x: NOW + q.h * HOUR }) : Z({ x: NOW }), { log: [{ g: 'forbidden', i: 'pz01', a: q.h ? 0 : NOW + 24 * HOUR, b: NOW + q.h * HOUR, t: NOW, by: 'u1', note: q.note }], names: { u1: 'Ardent' } }) }) });
  const view = () => W.X.cpzSection(); assert.match(view(), /Fetching the pauses/); W.timers.find(t => t.ms === 0).f(); await W.settle();
  let h = view(); assert.match(text(h), /The Forbidden Reach Going on Pause/); assert.doesNotMatch(h, /Meridian/); assert.match(text(h), /2 regions have no new wars yet/); assert.match(h, /id="cpz-log-none"/);
  W.click('cpz-pick', { k: 'set', g: 'forbidden' }); h = view(); assert.match(text(h), /Pause the wars in The Forbidden Reach/); assert.match(text(h), /until T\+12h\. Marches on their way stay where they are/); assert.equal(W.sent.length, 1, 'nothing sent yet');
  W.fire('input', { dataset: { cpz: 'h' }, value: '0' }); assert.match(view(), /id="cpz-go"[^>]* disabled/); assert.match(text(view()), /Type a whole number of hours, 720 at the most/); W.click('cpz-go'); await W.settle(); assert.equal(W.sent.length, 1);
  W.fire('input', { dataset: { cpz: 'h' }, value: '24' }); W.fire('input', { dataset: { cpz: 'note' }, value: 'a fault' }); W.click('cpz-go'); await W.settle(); assert.deepEqual(W.sent.at(-1), { op: 'caPzSet', reg: 'forbidden', h: 24, note: 'a fault' });
  h = text(view()); assert.match(h, /Paused by an admin until T\+24h 24 hours left End it now Change the end/); assert.match(h, /T\+0h The Forbidden Reach Paused until T\+24h Ardent a fault/); assert.match(W.toasts.at(-1), /paused until T\+24h\. Logged/);
  W.click('cpz-pick', { k: 'end', g: 'forbidden' }); assert.match(text(view()), /End the pause in The Forbidden Reach now\? The pause ends now, and not T\+24h\./); W.click('cpz-go'); await W.settle(); assert.deepEqual(W.sent.at(-1), { op: 'caPzSet', reg: 'forbidden', h: 0, note: '' }); assert.match(text(view()), /Ended the pause/);
  W.X.CPZ.d = D(null, { behind: true }); assert.match(view(), /data-act="cpz-sync"/); W.click('cpz-sync'); await W.settle(); assert.equal(W.sent.at(-1).op, 'caPzSync');
  assert.equal(page({ owner: false, view: 'admin-forbidden' }).X.cpzSection(), '');
});
