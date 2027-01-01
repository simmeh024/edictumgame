// The game page of a casus belli and the war it leads to on stand-ins, for test/ca-casus.test.mjs, test/ca-casus-settle.test.mjs
// test/ca-wars-page.test.mjs, test/ca-cease-page.test.mjs and test/ca-cards-page.test.mjs: the real parts (game/parts/js/2026-12-23-ca-casus.js, 2026-12-24-ca-wars.js, 2026-12-27-ca-cease.js, 2027-01-03-ca-cards.js, and pairWar of
// 0050-war-alliances-and-spies.js) and the real lazy files (game/lazy/cacasuscore.js, cacasus.js, cawar.js, cacease.js, cacards.js) on a small map of
// two nations. Not a test itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as C from '../functions/ca-casus-core.js';
import * as W from '../functions/ca-war-core.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const REG = 'forbidden', DAY = 24 * 3600000, NOW = 1_800_000_000_000, ID = 'cbAAAAAAAAAA';
/* two made-up numbers of a ceasefire: the game's own are the portal's */
export const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'cease.max': 5, 'cease.offer': 20 };
const fr = ms => regionMs(REG, ms);

const PART = read('game/parts/js/2026-12-23-ca-casus.js'), WARS = read('game/parts/js/2026-12-24-ca-wars.js'), CEASE = read('game/parts/js/2026-12-27-ca-cease.js'), CARDS = read('game/parts/js/2027-01-03-ca-cards.js'), HELP = read('game/parts/js/0040-helpers.js');
/* the game's own rules of a war between two records, and of a truce */
const PAIR = (() => { const s = read('game/parts/js/0050-war-alliances-and-spies.js'), i = s.indexOf('function truceMs('), j = s.indexOf('function atWar('); assert.ok(i > 0 && j > i); return s.slice(i, j); })();
/* who stands beside a nation, in words (2027-01-12-ca-pacts.js, #850) */
const BESIDE = (() => { const s = read('game/parts/js/2027-01-12-ca-pacts.js'), i = s.indexOf('function cptBeside('), j = s.indexOf('/* what an answer that waits'); assert.ok(i > 0 && j > i); return s.slice(i, j); })();
const helper = n => { const i = HELP.indexOf('\nfunction ' + n + '('); assert.ok(i >= 0, n); return HELP.slice(i + 1, HELP.indexOf('\n', i + 1)); };
/* a map of 16 by 10 hexes: ours to the left, theirs to the right, their capital and another city in it */
export const COLS = 16, ROWS = 10, at = (r, c) => r * COLS + c;
export function page({ on = true, lever = true, npc = false, vsOut = { why: '' }, answer, nation = {}, h, war = false, stock = {}, aside = true, see = () => { throw new Error('offline'); }, fade = 'active', days = 0, bases = 1, old = false, allies = [], theirs = {} } = {}) {
  const P = { asked: [], seen: [], toasts: [], drawn: 0, declared: [], went: [], timers: [], subs: {}, cpw: 0, set: [], back: [], steps: 0, saved: [] }, N = COLS * ROWS, clock = { t: NOW };
  const MAP = { N, COLS, cx: [], cy: [], T: new Array(N).fill(2), nbr: new Int32Array(N * 6).fill(-1) };
  for (let i = 0; i < N; i++) { const r = Math.floor(i / COLS), c = i % COLS; MAP.cx[i] = c * 17.32 + (r & 1 ? 8.66 : 0); MAP.cy[i] = r * 15;
    (r & 1 ? [[0, 1], [0, -1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, 1], [0, -1], [-1, -1], [-1, 0], [1, -1], [1, 0]]).forEach(([a, b], k) => { if (r + a >= 0 && r + a < ROWS && c + b >= 0 && c + b < COLS) MAP.nbr[i * 6 + k] = at(r + a, c + b); }); }
  const id = npc ? 'npc-forbidden-x' : 'foe', foe = { id, npc, cap: at(4, 12), n: { name: 'Brask & Co', ...theirs } }, me = { id: 'me', me: true, cap: at(4, 3), n: { name: 'Ardent' } };
  const S = { db: null, uid: 'me', mode: 'world', ownIn: true, view: 'visit', nation: { name: 'Ardent', ...nation }, confirmWar: null };
  const T = { list: [me, foe], byId: { me: 0, [id]: 1 }, owner: Array.from({ length: N }, (_, i) => (i % COLS < 7 ? 0 : i % COLS < 15 ? 1 : -1)), count: [70, 80], isCap: Array.from({ length: N }, (_, i) => i === me.cap || i === foe.cap) };
  let dlg = null; const L = {}, el = i => ({ id: i, focus() { P.focus = i; }, disabled: false });
  const document = { hidden: false, activeElement: null, querySelector: q => (dlg && /aria-modal/.test(q) ? dlg : null), querySelectorAll: () => [], addEventListener: (e, f) => (L[e] = L[e] || []).push(f), body: { appendChild: o => { dlg = o; } },
    createElement: () => ({ dataset: {}, remove() { dlg = null; } }), getElementById: i => (i === 'cas-dlg' ? dlg : !dlg ? null : i === 'cas-body' ? { set innerHTML(v) { P.body = v; } } : el(i)) };
  const box = { S, MAP, HEX_R: 10, HEX_W: 17.32, REG: { id: REG, name: 'The Reach' }, CA_REG: REG, OBS: null, PV: null, tabPassive: false, regBlocked: () => false, admHere: () => /^admin/.test(String(S.view || '')), NPC_SET: new Set(npc ? [id] : []), LZ_API: {}, CAB: { sum: new Map() }, NOTIF_SOURCES: [], HAP_REGION_SOURCES: [], DISPATCH_SOURCES: [], MAP_LAYERS: [], MAP_LEGEND: [],
    caPzOn: () => P.pause || null, caHere: () => on, caLvHere: g => g === 'cb' && lever, caCfg: k => VALS[k], regMs: ms => regionMs(REG, ms), esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), list: l => l.join(', '), cap1: s => s[0].toUpperCase() + s.slice(1),
    fmtWait: ms => Math.round(ms / 60000) + ' min', fmtDate: t => 'day ' + Math.round((t - NOW) / DAY), fmtTime: t => 'T+' + Math.round((t - NOW) / 60000), peaceWhen: t => 'T+' + Math.round((t - NOW) / 60000), placePhrase: c => 'at ' + c, nameOf: i => i, myId: () => 'me',
    /* how long nobody has played the other nation (0190-regions-after-load.js), this one's bases and allies, and the way to a
       section of a page */
    fadeStage: () => fade, fadeClock: () => ({ real: days + 0.4 }), cabMine: () => Array.from({ length: bases }, () => ({})), crfOld: () => old, crfGo: () => P.went.push('refit'), alliesOf: i => (i === id ? allies : []), tutGo: (v, b, to) => { P.went.push(v + '#' + to); S.view = v; },
    findNation: i => (i === id ? foe : i === 'me' ? me : i === 'npc-1' ? { id: i, npc: true, n: { name: 'Computer' } } : null), warWith: () => { const r = box.pairWar('me', id); return war ? { war: true, direct: true } : r.war ? { ...r, direct: true, iOffered: r.offA, theyOffered: r.offB } : r; }, territory: () => T, cityState: () => ({ all: [{ fid: id, c: foe.cap }, { fid: id, c: at(5, 8) }] }),
    cityList: () => [{ c: foe.cap, nm: 'Seat' }, { c: at(5, 8), nm: 'Porto' }], cityLabel: (n, c) => c.nm, alliancesOf: () => [{ id: 'al1', name: 'The Pact', srv: true }, { id: 'b', name: 'Computers', npc: true }], cpwVs: () => { P.cpw++; return { out: vsOut, in: { why: '' } }; },
    toast: t => P.toasts.push(t), render: () => { P.drawn++; }, quietRender: () => { P.drawn++; }, updateMapPanel() {}, redrawMaps() {}, centerMain: c => { P.at = c; }, go: v => { P.went.push(v); S.view = v; }, NEAR_Z: 6, shell: () => '', lzWait: () => 'Loading', factbook: () => '<div class="cpw-fb" data-ca="ca1"><dt>Military power</dt><dd>Militia</dd></div>', DAY, fmt0: String,
    /* what pairWar and the peace's own part read (2026-12-24-ca-wars.js) */
    TRUCE_MS: 72 * 3600000, SURR_TRUCE: 14 * DAY, WAR_GOALS: { b: {}, c: {}, r: {} }, docOf: i => (i === 'me' ? S.nation : i === id ? foe.n : null), wakeFence: () => 0, wrFellOf: () => null, peaceWaitMs: () => DAY, npcPeaceWait: () => 9 * DAY, clone: J, flagSVG: (f, t) => `<svg aria-label="${t}"></svg>`, ST_LOG: {},
    logLine: l => 'log ' + l.k, applyEffects: (n, e) => { n.joy = (n.joy || 0) + e.happy; }, commit: n => { S.nation = n; P.saved.push(J(n)); },
    /* what a ceasefire keeps from happening (2026-12-27-ca-cease.js), and the first page's notices of war */
    wrAttackWhy: () => '', PANEL: '', targetPanel: () => box.PANEL, npcCounter: () => ({ cell: 5 }), warNotice: () => '<i>none</i>',
    /* the land deals' own (0850-land-deals.js): the stock, and what is set aside of it under a deal's id */
    MAP_NUM: 7, stockNow: () => ({ ...(P.stock || stock) }), ldEscOf: () => P.set0 || [], ldTotal: r => Object.values(r || {}).reduce((s, v) => s + v, 0), ldPayWords: r => Object.entries(r).map(([k, v]) => v + ' ' + k).join(', '), ldNetPay: r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v - Math.floor(v / 10)])),
    ldSetAside: async (i, r) => { P.set.push([i, J(r)]); if (P.grow) { P.stock = { ...(P.stock || stock) }; for (const k in P.grow) P.stock[k] = (P.stock[k] || 0) + P.grow[k]; P.grow = null; } return aside; }, ldGiveBack: l => { P.back.push(...l); }, ldStep: () => { P.steps++; },
    warControls: x => (h !== undefined ? h : S.confirmWar === x.id ? '<div class="war-box"><div class="row"><button class="btn danger solid" data-act="war-declare" data-id="foe">Declare war</button></div></div>' : `<div class="row" style="margin-top:16px"><button class="btn danger" data-act="war-ask" data-id="${id}">Declare war…</button></div>`),
    /* what a deal card needs (2027-01-03-ca-cards.js): the buttons and presses of a peace from before it, the land taken in war
       (P.occ: a hex to whom it was taken from), the sanctions, and the war channel's own names */
    offerPeace: (i, t) => { P.old = [...(P.old || []), ['offer', i, t]]; }, withdrawPeace: i => { P.old = [...(P.old || []), ['off', i]]; }, peaceButtons: () => '<i>as before</i>', hexWord: k => (k === 1 ? 'one hex' : k + ' hexes'), truceWord: () => '7 days', sxHas: () => !!P.sanctions, saveSoon: () => { P.soon = (P.soon || 0) + 1; }, GW_MAX: 40, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    occupiedFrom: (t, a, b) => Object.entries(P.occ || {}).filter(([c, from]) => t.owner[c] === a && t.byId[from] === b).map(([c]) => Number(c)), WCH: { heads: new Map() }, RGC: {}, wchOver: H => H.st === 'end', wchHere: () => on, wchDraw: () => { P.chan = (P.chan || 0) + 1; }, wchMuteBtn: () => '',
    warOfficeView: () => '<header></header><div class="wo-grid"></div>', declareWar: i => { P.declared.push(i); }, localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } },
    crypto: { getRandomValues: a => a.map((_, i) => i * 7 + 3) }, document, Map, Set, Math, Number, Object, Array, Uint8Array, JSON, String, Promise, Infinity, console, clearTimeout() {}, setTimeout: (f, ms) => { P.timers.push({ f, ms }); return 1; }, setInterval: f => { if (!P.pop) P.pop = f; else P.seal = f; },
    window: { EDICTUM_PROBE: function () {}, claude: { use: async w => (w === 'referee' ? { caResolve: () => { P.resolves = (P.resolves || 0) + 1; return Promise.resolve(); } } : { request: async q => { if (q.op === 'caCasusSee') { P.seen.push(q.id); return see(q); } P.asked.push(J(q)); return answer(q); } }) } } };
  box.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [clock.t])); } static now() { return clock.t; } };
  const mods = {}; box.lzMod = n => mods[n] || (P.lazyOff ? null : (mods[n] = (vm.runInContext(read('game/lazy/' + n + '.js'), box), box.window.EdictumLazy[n](box.LZ_API[n]())))); box.lzLoad = async n => box.lzMod(n);
  vm.createContext(box); vm.runInContext(helper('hexDist') + PAIR + BESIDE + 'const cptGoing=id=>this.JOIN===id;' + PART + WARS + CEASE + CARDS + '\nthis.CCB=CCB;this.casBluff=casBluff;this.casOpen=casOpen;this.CWR=CWR;this.logLine=logLine;', box);
  const X = box.window.EDICTUM_PROBE.caCasus, XW = box.window.EDICTUM_PROBE.caWars, XC = box.window.EDICTUM_PROBE.caCease, XP = box.window.EDICTUM_PROBE.caCards;
  /* a casus belli between the two, as the server keeps it */
  P.put = (more = {}, mine = true) => { const t = C.casTimes(VALS, NOW, fr), c = { id: ID, reg: REG, p: C.casPair('me', id), u: mine ? 'me' : id, un: 'A', d: mine ? id : 'me', dn: 'B', r: 'land', m: [{ k: 'hex', c: [at(2, 8), at(2, 9)] }, { k: 'sorry' }], at: NOW, ...t, st: 'on', live: true, open: true, ...more }; (mine ? box.CCB.out : box.CCB.in).set(c.id, c); if (c.live) box.CCB.live.set(c.id, c); return c; };
  /* the war it led to, as the server keeps it */
  P.war = (more = {}, mine = true) => { const T = W.warSpans(VALS, fr), w = W.warSum({ ...W.warNew({ id: ID, reg: REG, p: C.casPair('me', id), u: mine ? 'me' : id, un: 'A', d: mine ? id : 'me', dn: 'B', m: [{ k: 'hex', c: [at(2, 8), at(2, 9)] }, { k: 'sorry' }], r: 'land', a: C.casTimes(VALS, NOW, fr).a }, [at(2, 8), at(2, 9)], NOW, T), ...more }); (mine ? box.CWR.a : box.CWR.d).set(w.p, w); if (w.live) box.CWR.live.set(w.p, w); return w; };
  P.fire = (type, target, more = {}) => { for (const f of L[type] || []) f({ type, target, preventDefault() {}, stopPropagation() {}, ...more }); };
  P.press = (cas, data = {}) => { const b = { dataset: { cas, ...data } }; b.closest = q => (q.includes('data-cas') ? b : null); P.fire('click', b); };
  P.edit = t => { t = { dataset: {}, ...t }; t.closest = q => (q === '#cas-dlg' ? dlg : null); P.fire('change', t); };
  return Object.assign(P, { S, box, foe, me, X, XW, XC, XP, clock, T, box2: () => X.warControls(foe), dlg: () => dlg });
}
export const settle = () => new Promise(r => setTimeout(r, 5));
