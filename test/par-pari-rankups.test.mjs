// Par Pari's reward at every rank-up (docs/par-pari.md › A reward at every rank-up): a rank for every hundred Seals, a
// reward for each of the preseason's twenty-one rank-ups, for the fourteen of Season I between its crates and for the
// twenty-one of Season II, whose crates open in the rank-up's own pop-up; a rank reached
// once counts for good, whatever is lost after it; the save keeps the rewards to what the ladder record has earned, never
// takes one back and puts one back that an old tab dropped; the Card Studio pieces, the wooden sword and the olive wreath; the game's
// copy of the lists is the server's, every piece named, described and in the registry; and the Par Pari page: the pop-up
// when a rank is reached, after the last card, and the road of rewards. The drawings: test/par-pari-rankups-e2e.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { PP, PP_RUNGS, PP_RUNG_TOP, PP_RUNG_IDS, ppRung, ppRungName, ppRungIds, ppRungNew, ppRungKeep, ppRecord, ppRoll, ppSettle, ppStudioLv, ppCd, ppCdCheck, ppFirstGate, ppSeasonStart } = P;
const S1 = ppSeasonStart(1), PRE = PP.S1 - 86400000 * 3;
const S2 = ppSeasonStart(2);
const PART = 'game/parts/js/2026-12-26-par-pari-rankups.js', OLY = 'game/parts/js/2026-12-27-par-pari-olympia.js';

/* the ranks that give something: all of them, Lapis' three too */
const GIVES = Array.from({ length: 21 }, (_, i) => i + 1);

test('a rank for every hundred Seals, Paper III to Porphyry, and a reward at every rank-up', () => {
  assert.equal(PP_RUNG_TOP, 21);
  assert.deepEqual([0, 99, 100, 299, 300, 899, 900, 1500, 1799, 1800, 2099, 2100, 5000].map(s => ppRung(s, 0)), [0, 0, 1, 2, 3, 8, 9, 15, 17, 18, 20, 21, 21]);
  assert.equal(ppRung(-5), 0); assert.equal(ppRung('x'), 0);
  assert.deepEqual([0, 1, 2, 3, 8, 15, 17, 18, 20, 21].map(ppRungName), ['Paper III', 'Paper II', 'Paper I', 'Parchment III', 'Vellum I', 'Lapis III', 'Lapis I', 'Gold III', 'Gold I', 'Porphyry']);
  const [pre, one, two] = PP_RUNGS;
  assert.deepEqual(pre.at.map(x => x.r), GIVES, 'the preseason: every one of the twenty-one');
  const crates = P.PP_CRATES.map(c => c.g * PP.DIVS);
  assert.deepEqual([...one.at.map(x => x.r), ...crates].sort((a, b) => a - b), GIVES, 'Season I: the crates’ ranks and the fourteen between them, none twice');
  assert.deepEqual(two.at.map(x => x.r), GIVES, 'Season II: every one of the twenty-one');
  assert.deepEqual(two.at.filter(x => x.cr).map(x => x.r), crates, 'its small crates at the first rank of each group');
  assert.ok(two.at.filter(x => x.cr).every(x => x.ids.length + (x.cds ? 1 : 0) >= 3) && two.at.filter(x => !x.cr).every(x => x.ids.length + (x.cd ? 1 : 0) === 1), 'three pieces or more in a crate, one anywhere else');
  assert.equal(two.at.flatMap(x => x.ids).length, 35);
  assert.ok([...pre.at, ...one.at, ...two.at].every(x => x.ids.length || x.cd), 'none empty');
  /* the modern games' word is a protected mark, and so are their rings: neither anywhere a player reads */
  for (const f of ['functions/parpari-core.js', 'game/lazy/parpari.js', PART, OLY, 'game/parts/css/2026-12-27-par-pari-olympia.css']) assert.ok(!/olympic|olympiad/i.test(read(f)), f);
  assert.equal(new Set(PP_RUNG_IDS).size, PP_RUNG_IDS.length, 'no piece twice');
  assert.ok(PP_RUNG_IDS.every(id => !P.PP_CRATE_IDS.includes(id)), 'nor one of a crate');
});

test('the ranks reached count for good: the highest Seals of the season, a rank skipped, a rank lost', () => {
  assert.deepEqual(ppRecord({}).rr, [0, 0, 0, 0]);
  assert.deepEqual(ppRecord({ s: 240, hi: 512, w: 9 }).rr, [5, 0, 0, 0], 'a record from before the rewards: its highest Seals');
  /* one match over the line, then losses: the rank goes, the reward stays */
  const up = ppSettle({ s: 95 }, { role: 'a', res: 'w', opp: 95, now: PRE });
  assert.ok(up.L.s >= 100 && up.L.s < 200); assert.deepEqual(up.L.rr, [1, 0, 0, 0]);
  let L = up.L; for (let i = 0; i < 12; i++) L = ppSettle(L, { role: 'a', res: 'l', opp: 0, now: PRE + i * 1000 }).L;
  assert.ok(ppRung(L.s, 0) === 0, 'back in Paper III: ' + L.s); assert.deepEqual(L.rr, [1, 0, 0, 0], 'and Paper II’s reward still counted');
  /* the next season: the preseason’s stay, Season I starts at the first match, the ranks below the placement with it */
  const roll = ppRoll({ ...L, s: 1800, hi: 1950, rr: [19, 0, 0, 0] }, 1);
  assert.deepEqual(roll.rr, [19, 0, 0, 0], 'a season begun and not played gives nothing');
  const s1 = ppSettle(roll, { role: 'a', res: 'l', opp: roll.s, now: S1 + 3600000 });
  assert.equal(s1.L.rr[0], 19); assert.equal(s1.L.rr[1], ppRung(Math.max(roll.s, s1.L.s), 1), 'played once: the ranks to where it stands');
  /* a record or a save from before Season II's list was known has two numbers: read as nothing yet in the third */
  assert.deepEqual(ppRecord({ s: 240, hi: 512, w: 9, rr: [5, 2] }).rr, [5, 2, 0, 0]);
  const s2 = ppSettle(ppRoll({ ...s1.L, s: 960, hi: 1050, rr: [19, 7, 0, 0] }, 2), { role: 'a', res: 'w', opp: 400, now: S2 + 3600000 });
  assert.deepEqual(s2.L.rr.slice(0, 2), [19, 7], 'the seasons before stay as they were'); assert.ok(s2.L.rr[2] >= ppRung(s2.L.s, 2) && s2.L.rr[2] > 0, 'and Season II counts from its first match');
  assert.deepEqual(ppRungIds([0, 0, 3]), ['t-pilgrim', 'ps-truce', 'lp-i-papyrus', 'a-olivegrey', 'lg-s-runner'], 'a crate’s pieces are the nation’s with the rank');
  assert.deepEqual(ppRungIds([2, 0, 0]), ['t-recruit', 'lp-i-tabula']);
  assert.deepEqual(ppRungIds([6, 0, 0]).slice(-2), ['c-rudis', 'e-rudis']);
  assert.deepEqual(ppRungIds([99, 99, 99]).length, PP_RUNG_IDS.length);
});

test('the save: held to the ladder record, never below what was saved, and put back when an old tab drops it', () => {
  const n = { pprk: [9, 0, 0], cz: { u: ['t-recruit', 'pn-palus', 'tb-palisade', 'ac-other'] } };
  assert.equal(ppRungNew(n, {}), true, 'new ranks: the ladder record is read');
  ppRungKeep(n, [4, 0, 0], {});
  assert.deepEqual(n.pprk, [4, 0, 0, 0], 'no more than earned'); assert.deepEqual(n.cz.u, ['t-recruit', 'ac-other'], 'and only their pieces; anything else left alone');
  assert.equal(ppRungNew({ pprk: [4, 0, 0], cz: { u: ['t-recruit'] } }, { pprk: [4, 0, 0], cz: { u: ['t-recruit'] } }), false, 'nothing new: no read');
  assert.equal(ppRungNew({ cz: { u: ['pn-palus'] } }, {}), true, 'a piece without its rank is looked at');
  const old = { cz: { u: [] } }, was = { pprk: [7, 2, 0], cz: { u: ['t-recruit'] } };
  assert.equal(ppRungNew(old, was), true, 'a save that lost them is looked at');
  ppRungKeep(old, [7, 2, 0], was); assert.deepEqual(old.pprk, [7, 2, 0, 0], 'and gets them back');
  const gone = { pprk: [7, 2, 0] }; ppRungKeep(gone, null, was); assert.deepEqual(gone.pprk, [7, 2, 0, 0], 'even when the ladder record is gone');
  const none = { cz: { u: ['t-recruit'] } }; ppRungKeep(none, [0, 0, 0], {}); assert.equal(none.pprk, undefined); assert.deepEqual(none.cz.u, []);
  const civic = read('functions/civic.js');
  assert.match(civic, /import \{[^}]*ppRungNew, ppRungKeep[^}]*\} from '\.\/parpari-core\.js';/);
  assert.match(civic, /ppR = ppRungNew\(n, before\);\s+if \([^)]*\|\| ppR\) \{[^\n]*if \(ppR\) ppRungKeep\(n, PR\.rr, before\);/, 'in the save’s own transaction');
});

test('the Card Studio pieces of the rank-ups, each by its own bit, the wooden sword and the olive wreath', () => {
  const lv = (top, rr) => ppStudioLv({ top, rr });
  assert.equal(lv(7, [21, 0, 0, 0]) & P.PP_LV_G, 7); assert.ok(lv(7, [21, 0, 0, 0]) & P.PP_GATE); assert.ok(!(lv(7, [20, 21, 0, 0]) & P.PP_GATE)); assert.ok(lv(2, [0, 8, 0, 0]) & P.PP_BRASS); assert.ok(!(lv(7, [21, 7, 0, 0]) & P.PP_BRASS));
  assert.deepEqual(ppCdCheck({ b: 'gate' }, 7), { code: 'pp_locked', need: P.PP_GATE });
  assert.deepEqual(ppCdCheck({ b: 'gate' }, 7 | P.PP_GATE), { code: '' });
  assert.deepEqual(ppCdCheck({ t: 'brass' }, 2), { code: 'pp_locked', need: P.PP_BRASS }); assert.deepEqual(ppCdCheck({ t: 'brass' }, 2 | P.PP_BRASS), { code: '' });
  assert.deepEqual(ppCdCheck({ b: 'arena' }, 7 | P.PP_GATE | P.PP_BRASS), { code: 'pp_locked', need: P.PP_VICTOR }, 'and the bits open nothing of the Victor’s');
  assert.equal(ppCd({ b: 'gate' }, 7).b, 'classic'); assert.equal(ppCd({ b: 'gate' }, P.PP_CD_ALL).b, 'gate');
  assert.ok(P.ppBackSvg({ b: 'gate' }, 'X') !== P.ppBackSvg({ b: 'classic' }, 'X'), 'drawn');
  assert.equal(ppFirstGate({ rr: [21, 0, 0, 0] }), true); assert.equal(ppFirstGate({ rr: [20, 21, 0, 0] }), false); assert.equal(ppFirstGate({ rr: [18, 0, 0] }), true, 'Porphyry before Lapis came'); assert.equal(ppFirstGate({ rr: [18, 0, 0, 0] }), false, 'Gold III since');
  /* Season II: the vase at Gold I, the Olive Crown's four at Porphyry */
  assert.ok(lv(7, [0, 0, 20, 0]) & P.PP_VASE); assert.ok(!(lv(7, [21, 21, 19, 0]) & P.PP_VASE)); assert.ok(!(lv(7, [21, 21, 20, 0]) & P.PP_OLIVE)); assert.ok(lv(7, [0, 0, 21, 0]) & P.PP_OLIVE);
  assert.deepEqual(P.ppUnlocksAt(P.PP_VASE).map(p => p.id), ['vase']); assert.equal(P.ppUnlocksAt(P.PP_OLIVE).length, 4);
  const two = PP_RUNGS[2].at, top = two[20];
  assert.deepEqual([...two[19].cd], ['b', 'vase']); assert.deepEqual(top.cds.map(c => [...c]), [['b', 'temple'], ['e', 'olive'], ['f', 'olive'], ['s', 'olive']]); assert.equal(top.mark, 2);
  for (const [k, id] of [two[19].cd, ...top.cds]) {
    const need = k === 'b' && id === 'vase' ? P.PP_VASE : P.PP_OLIVE;
    assert.deepEqual(ppCdCheck({ [k]: id }, P.PP_CD_ALL & ~need), { code: 'pp_locked', need }, id); assert.deepEqual(ppCdCheck({ [k]: id }, 2 | need), { code: '' }); assert.equal(ppCd({ [k]: id }, P.PP_CD_ALL)[k], id);
  }
  for (const [d, w] of [[{ b: 'vase' }, 'vase'], [{ b: 'temple' }, 'temple'], [{ e: 'olive' }, 'emblem']]) { const s = P.ppBackSvg(d, 'X'); assert.ok(s !== P.ppBackSvg({ b: 'classic' }, 'X') && !/NaN|undefined/.test(s), w); }
  assert.ok(P.ppSealSvg('olive', 40) !== P.ppSealSvg('red', 40));
  /* every bit has its words, and no bit is another's */
  const bits = [P.PP_GATE, P.PP_BRASS, P.PP_VASE, P.PP_OLIVE]; assert.equal(bits.reduce((a, b) => a | b, P.PP_VICTOR), P.PP_CD_ALL); assert.equal(bits.reduce((a, b) => a + b, P.PP_VICTOR), P.PP_CD_ALL);
  for (const b of bits) assert.match(P.ppWonBy(b), /^\S.* (is|are) won by reaching (Porphyry|Vellum I|Gold I) in (the preseason|Season I|Season II)\.$/); assert.equal(P.ppWonBy(3), '');
  assert.equal(P.ppOliveCrown({ rr: [0, 0, 21, 0] }), true); assert.equal(P.ppOliveCrown({ rr: [21, 21, 20, 0] }), false); assert.equal(P.ppOliveCrown({ rr: [18, 18] }), false); assert.equal(P.ppOliveCrown(null), false);
  /* the page's copy of the rules lends every name the page asks for */
  const page = read('game/lazy/parpari.js'), core = read('game/lazy/ppcore.js'), out = core.slice(core.lastIndexOf('return Object.freeze('));
  for (const w of new Set([...page.matchAll(/\bP\.((?:PP|pp)[A-Za-z0-9_]*)/g)].map(m => m[1]))) assert.match(out, new RegExp('\\b' + w + '\\b'), 'the page asks the rules for ' + w);
  const srv = read('functions/parpari.js');
  assert.match(srv, /rk: R\.rr, ck: R\.rc,/, 'the page is told the ranks, under names a page from before Lapis does not read'); assert.doesNotMatch(srv, /[{,] rr: R\.rr|[{,] rc: R\.rc/); assert.match(srv, /ppFirstGate\(R\) \? \{ pf: 1 \}/);
  assert.match(srv, /\.\.\.\(A\.pf \? \{ pf: 1 \} : \{\}\)/); assert.match(srv, /\.\.\.\(Bside\.pf \? \{ pf: 1 \} : \{\}\)/, 'and the chat line says it for both sides');
  assert.match(srv, /ppOliveCrown\(R\) \? \{ oc: 1 \}/); assert.match(srv, /\.\.\.\(A\.oc \? \{ oc: 1 \} : \{\}\)/); assert.match(srv, /\.\.\.\(Bside\.oc \? \{ oc: 1 \} : \{\}\)/);
  const chat = read('game/parts/js/2026-12-20-par-pari-chat.js');
  assert.match(chat, /oc:o\.oc===1/); assert.match(chat, /\$\{S\.oc\?`<span class="pro-ol"/); assert.match(page, /\(x && x\.oc \? gilt\(OLIVE\(\), 4, x, 'olive'\) : ''\)/);
  assert.match(chat, /pf:o\.pf===1/); assert.match(chat, /\$\{S\.pf\?`<span class="pru-sw"/);
});

test('the game keeps the same lists, with a name, a word and a source for every piece', () => {
  const js = read(PART), oly = read(OLY);
  for (const x of [js, oly]) assert.match(x, /^\s*\/\*@eager: /, 'loaded at start-up: the cleaners and the first save must know the pieces');
  const m = js.match(/const PRU_SEASONS=(\[[\s\S]*?\]\]\]\]);/); assert.ok(m, 'PRU_SEASONS');
  const game = JSON.parse(JSON.stringify(vm.runInNewContext(m[1])));
  assert.deepEqual(game.map(s => s[2]), PP_RUNGS.map(s => s.at.map(x => [x.r, [...x.ids]])), 'the same pieces at the same ranks');
  assert.deepEqual(game.map(s => s[0]), PP_RUNGS.map(s => s.n), 'under the same names');
  const txt = JSON.parse(JSON.stringify(vm.runInNewContext('(' + read('game/lazy/parpari.js').match(/const TXT = (\{[\s\S]*?\n  \});/)[1] + ')'))); /* on the page: not in the script that loads before play */
  assert.equal(vm.runInNewContext(js.match(/const PRU_WHEN=(\[[^\]]*\]);/)[1]).length, PP_RUNGS.length, 'when each season is played');
  assert.match(oly, /achDef\('pp','pp-olive','o','Crowned at Olympia',[^\n]*pruRanks\(x\.n\.pprk\)\[2\]>=PRU_TOP\),\n\s*\{fm:'bool',sec:'/, 'the secret Obsidian of its last rank');
  for (const id of PP_RUNG_IDS) { assert.ok((js + oly).includes(`U('${id}','`), id + ' in the registry'); assert.ok(typeof txt[id] === 'string' && txt[id].length > 15, id + ' described'); }
  assert.deepEqual(Object.keys(txt).sort(), [...P.PP_CRATE_IDS, ...PP_RUNG_IDS].sort(), 'and nothing described that is not given');
  /* ids of its own: no other part registers one of them */
  const dir = new URL('../game/parts/js/', import.meta.url), others = readdirSync(dir).filter(f => !PART.endsWith(f) && !OLY.endsWith(f)).map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  const taken = new Set([...others.matchAll(/UNLOCKS\['([\w-]+)'\]|'([\w-]+)':\{k:/g)].map(m => m[1] || m[2])); assert.ok(taken.size > 100, 'the other parts’ pieces found');
  assert.deepEqual(PP_RUNG_IDS.filter(id => taken.has(id)), [], 'no other part’s');
  assert.match(read('game/parts/js/2026-12-20-par-pari.js'), /rungs:typeof pruLend==='function'\?pruLend\(\):null/, 'lent to the page');
});

/* ── the page ── */
const tick = (ms = 8) => new Promise(r => setTimeout(r, ms));
function el(tag) {
  const e = { tagName: tag, id: '', className: '', innerHTML: '', style: { cssText: '' }, isConnected: true, addEventListener() {}, appendChild(c) { doc.kids.push(c); return c; },
    remove() { doc.kids = doc.kids.filter(x => x !== e); }, querySelector: () => null, focus() {} };
  return e;
}
const doc = { documentElement: { dataset: { motion: 'reduce' } }, kids: [], listeners: {}, addEventListener(t, f) { (doc.listeners[t] = doc.listeners[t] || []).push(f); },
  createElement: el, getElementById: id => doc.kids.find(c => c.id === id) || null, querySelectorAll: () => [], querySelector: () => null, get body() { return { appendChild(c) { doc.kids.push(c); return c; } }; } };
const dlg = () => { const d = doc.getElementById('prc-dlg'); return d ? d.innerHTML : ''; };
const st = (season, me) => ({  now: S1, w: 7, open: true, start: PP.START, s1: PP.S1, season, ends: ppSeasonStart(season + 1), next: S1 + PP.WEEK, day: 'legion', cup: 'court', offer: [],
  me: { s: 640, g: 2, gn: 'Vellum III', w: 4, l: 2, d: 0, st: 0, sh: 0, hi: 640, tickets: 6, toNext: 60, pl: 1, top: 2, c1: 0, cd: {}, rr: [6, 0, 0, 0], ...me }, def: { f: {} }, matches: [], unseen: 0, reg: true });
const pad = a => [0, 1, 2, 3].map(i => a[i] || 0); /* a list of ranks as the game keeps it: always four */
function page(answer, opt = {}) {
  for (const x of [answer, opt.st]) if (x) { x.me.rk = pad(x.me.rr); delete x.me.rr; } /* as the server sends it */
  doc.kids = []; doc.listeners = {};
  const win = { EdictumLazy: {}, matchMedia: () => ({ matches: false }), scrollTo() {}, localStorage: { getItem: () => null, setItem() {} } };
  const ctx = vm.createContext({ window: win, document: doc, setTimeout, clearTimeout, performance });
  vm.runInContext(read('game/lazy/ppcore.js'), ctx); vm.runInContext(read('game/lazy/parpari.js'), ctx);
  const core = win.EdictumLazy.ppcore({}), nation = { name: 'Aland', reg: 'meridian', s: {}, flag: {}, pprk: pad(opt.pprk || []), ppc: opt.ppc || 0 };
  const PRP = { st: opt.st || null, at: opt.st ? Date.now() : 0, err: '', loading: false, busy: '', msg: '', pick: [], match: null, mine: 'a', show: 0, tick: 0, dealt: -1, dealtAt: 0, peek: false, seen: false, past: '', th: '' };
  const synced = [], went = [], S = { nation, uid: 'u1', view: 'parpari', db: {} };
  /* the game's part, in short: keeps what is higher and says what is new (pruSync) */
  const rungs = { ranks: () => nation.pprk.slice(), fig: id => `<i data-fig="${id}"></i>`, name: id => 'Name ' + id, show: id => went.push(id), customise: () => went.push('customise'), olive: '<svg data-olive></svg>', medal: { 2: () => ({ n: 'Crowned at Olympia', d: 'the secret one' }) },
    sync: rr => { synced.push([...rr]); const up = [...rr].map((v, k) => ({ k, a: nation.pprk[k], b: v })).filter(x => x.b > x.a); nation.pprk = nation.pprk.map((v, i) => Math.max(v, rr[i])); return up; } };
  const crates = P.PP_CRATES.map(c => [c.g, P.PP_GROUPS[c.g], c.n, [...c.ids]]);
  const ppc = { crates, gn: Object.fromEntries(P.PP_GROUPS.map(k => [k, P.PP_GROUP_NAME[k]])), bits: () => nation.ppc, open: g => { nation.ppc |= 1 << (g - 1); return true; }, fig: () => '<i></i>', name: id => id, ach: () => ({}), customise() {} };
  const G = { S, PRP, REG: { id: 'meridian' }, UI_D: {}, lang: () => 'en', esc: v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ordinal: k => k + 'th', regName: () => 'Meridian', rel: () => 'now', fmtDate: () => 'today',
    render() {}, toast() {}, cbCall: async () => answer, alErrText: String, lzMod: n => n === 'ppcore' ? core : null, nations: () => [], findNation: () => null, obs: () => false, packBacks: () => [], packWins: () => [], flagOf: () => '<svg></svg>', flagOfKey: () => '', ppc, ...(opt.none ? {} : { rungs }) };
  let drawn = () => {}; G.render = () => drawn(); /* before the page takes it */
  const m = win.EdictumLazy.parpari(G);
  return { m, G, PRP, S, nation, synced, went, rungs, again: f => { drawn = f; }, click: (prp, data = {}) => m.on({ type: 'click', preventDefault() {} }, { dataset: { prp, ...data } }) };
}

test('a rank reached: the pop-up says which, shows the reward and that it is kept for good; one press puts it on', async () => {
  const p = page(st(0, { rr: [6, 0, 0] }), { pprk: [5, 0, 0] });
  p.m.view(); await tick(); await tick();
  assert.ok(p.synced.length && p.synced.every(rr => rr.join() === '6,0,0,0'), 'handed over, and offered again as the page is drawn'); assert.deepEqual(p.nation.pprk, [6, 0, 0, 0]);
  let h = dlg(); assert.ok(h, 'the pop-up is open');
  assert.match(h, /role="dialog" aria-modal="true"/); assert.match(h, /id="prc-h">Rank up: Vellum III</); assert.match(h, /Aland has reached Vellum III in the preseason, and these rewards are yours for good: dropping a rank never takes them back\./);
  assert.ok(h.includes('data-fig="c-rudis"') && h.includes('data-fig="e-rudis"') && h.includes('the sword of the training yard, as a charge for your arms')); assert.ok(!h.includes('t-recruit'), 'only what is new');
  assert.match(h, /Next: <b>Vellum II<\/b>, 60 Seals to go, for Name lg-s-training\./);
  p.click('rung-go', { id: 'c-rudis' }); assert.equal(dlg(), ''); assert.deepEqual(p.went, ['c-rudis'], 'to the piece in Customise');
  /* read again: nothing new, nothing shown */
  p.PRP.at = 0; p.m.view(); await tick(); await tick(); assert.equal(dlg(), '');
});

/* 23 Dec 2026, CI: a page left while saving never heard that the save had landed, so the next page began with an older copy
   of the nation. The Par Pari answer came before that page's first read of its own save: the ranks were put in the older
   copy, the pop-up said they were the nation's for good, and then the save read replaced the copy, without them. */
test('the ranks wait for the nation’s own save, come back should a newer save replace the page’s copy, and are told once', async () => {
  const js = read(PART), fn = js.match(/\nfunction pruSync\(rr\)\{[\s\S]*?\n\}/), rk = js.match(/\nconst pruRanks=[^\n]*/); assert.ok(fn && rk, 'pruSync and pruRanks');
  const p = page(st(0, { rr: [6, 0, 0], tr: { legion: [1, 0, 0] }, ho: { w: 4 } })), S = p.S, clone = o => JSON.parse(JSON.stringify(o)); let commits = 0, closed = false, draws = 0; const heard = [];
  const g = vm.createContext({ S, OBS: false, ULK: { ids: [] }, PRU_IDS: [], PRU_SEASONS: [1, 1, 1], PRU_TOP: 21, clone, clearTimeout, commit: n => { if (closed) return; commits++; S.nation = n; } });
  vm.runInContext(rk[0] + fn[0] + ';this.pruSync=pruSync;this.pruRanks=pruRanks;', g);
  Object.assign(p.rungs, { sync: rr => g.pruSync([...rr]), ranks: () => [...g.pruRanks(S.nation.pprk)] });
  p.G.themes = () => heard.push('themes'); p.G.honours = () => heard.push('honours');
  p.again(() => { draws++; p.m.view(); });
  const have = () => [...g.pruRanks(S.nation.pprk)].join();
  p.m.view(); await tick(30);
  assert.equal(have(), '0,0,0,0', 'the answer is in, the nation’s own save not yet: nothing is put in the older copy'); assert.equal(commits, 0); assert.equal(dlg(), '', 'and nothing is told');
  /* connect: the newer save replaces the copy, S.ownIn, and the page is drawn */
  S.nation = { ...p.nation, _rev: 8 }; S.ownIn = true; p.m.view(); await tick(30);
  assert.equal(have(), '6,0,0,0'); assert.match(dlg(), /7 rewards for your ranks/); assert.equal(S.nation._rev, 8, 'in the save that was read');
  assert.ok(heard.includes('themes') && heard.includes('honours'), 'the themes and the achievements’ figures are offered too');
  p.click('crate-x'); assert.equal(dlg(), '');
  /* another device's newer save, loaded over this page's copy later on: given again, without a second pop-up */
  S.nation = { ...p.nation, _rev: 9 }; const d0 = draws; p.m.view(); await tick(30);
  assert.equal(have(), '6,0,0,0'); assert.equal(S.nation._rev, 9); assert.equal(dlg(), '', 'told once a visit'); assert.equal(commits, 2);
  assert.equal(draws, d0 + 1, 'drawn once more, to show them as won'); p.m.view(); await tick(30); assert.equal(commits, 2, 'nothing new: nothing saved'); assert.equal(draws, d0 + 1, 'nor drawn again');
  /* a tab that let another play, or a closed region: nothing is taken, so nothing is told */
  closed = true; p.PRP.st.me.rr = [7, 0, 0, 0]; p.m.view(); await tick(30); assert.equal(have(), '6,0,0,0'); assert.equal(dlg(), '');
  closed = false; p.m.view(); await tick(30); assert.equal(have(), '7,0,0,0'); assert.match(dlg(), /Rank up: Vellum II</, 'only the new one');
  /* the page's first read sets S.ownIn once it has weighed the save, and draws after it */
  const c = read('game/parts/js/0440-quiet-tabs.js'), at = c.indexOf('S.nation=remote;saveLocal(remote)'), own = c.indexOf('\n  S.ownIn=true;'), draw = c.indexOf('\n  render();\n}', own);
  assert.ok(at > 0 && own > at && draw > own, 'connect: the save, then S.ownIn, then the drawing');
});

test('several ranks at once share a pop-up, none over a match still turning, and a rank lost shows nothing and takes nothing', async () => {
  const p = page(st(0, { s: 310, rr: [4, 0, 0] }));
  p.PRP.tick = 1; p.m.view(); await tick(); await tick(); assert.equal(dlg(), '', 'the cards are still turning');
  assert.equal(p.PRP.rk.length, 1, 'it waits');
  p.PRP.tick = 0; p.m.view(); await tick(160); assert.match(dlg(), /4 rewards for your ranks/, 'and comes when the page is next drawn');
  const q = page(st(0, { s: 310, rr: [4, 0, 0] })); q.m.view(); await tick(); await tick();
  const h = dlg(); assert.match(h, /id="prc-h">4 rewards for your ranks</);
  for (const id of ['t-recruit', 'lp-i-tabula', 'sh-wicker', 'pi-ochre']) assert.ok(h.includes(`data-fig="${id}"`), id);
  assert.match(h, /<span class="pru-rn">Paper II<\/span>/);
  doc.listeners.keydown.forEach(f => f({ key: 'Escape' })); assert.equal(dlg(), '', 'Escape puts it away');
  const r = page(st(0, { s: 80, rr: [4, 0, 0] }), { pprk: [4, 0, 0] }); r.m.view(); await tick(); await tick();
  assert.equal(dlg(), ''); assert.deepEqual(r.nation.pprk, [4, 0, 0, 0]);
  assert.equal((r.m.view().match(/class="pru-r pru-got/g) || []).length, 4, 'all four still shown as won, from Paper III');
});

test('Season I: a crate’s rank opens the crate, Vellum I the Card Studio colours, Porphyry in the preseason all three', async () => {
  const p = page(st(1, { s: 310, rr: [0, 3, 0], c1: 1 }), { pprk: [0, 2, 0] }); p.m.view(); await tick(); await tick();
  let h = dlg(); assert.match(h, /Rank up: Parchment III/); assert.match(h, /The Tessera, a crate/); assert.match(h, /data-prp="crate" data-g="1">Open the crate</);
  p.click('crate', { g: '1' }); assert.match(dlg(), /id="prc-h">The Tessera</, 'its own dialog'); assert.equal(p.nation.ppc, 1);
  const q = page(st(1, { s: 810, rr: [0, 8, 0], c1: 2 }), { pprk: [0, 7, 0] }); q.m.view(); await tick(); await tick();
  h = dlg(); assert.match(h, /Purple and brass/); assert.match(h, /data-prp="crate-studio">Open the Card Studio</);
  const r = page(st(0, { s: 2110, g: 7, gn: 'Porphyry', top: 7, rr: [21, 0, 0] }), { pprk: [20, 0, 0] }); r.m.view(); await tick(); await tick();
  h = dlg(); assert.match(h, /Rank up: Porphyry/); assert.ok(h.includes('data-fig="t-firstgate"')); assert.match(h, /Gate of Life/); assert.match(h, /A wooden sword/);
  assert.match(r.m.view(), /aria-label="Porphyry: Name t-firstgate, Gate of Life and a wooden sword, ✓ yours"/, 'on the road, all three in a line'); assert.ok(!/Next:/.test(h), 'nothing above it');
});

test('Lapis: its ranks are told like every other’s, one at a time or together, and what a nation had passed before they had rewards comes by itself', async () => {
  const at = async (me, had) => { const p = page(st(0, { g: 5, gn: 'Lapis III', top: 5, ...me }), { pprk: had }); p.m.view(); await tick(); await tick(); return [dlg(), p]; };
  let [h, p] = await at({ s: 1510, rr: [15] }, [14]);
  assert.match(h, /id="prc-h">Rank up: Lapis III</); assert.match(h, /Aland has reached Lapis III in the preseason, and this reward is yours for good/);
  assert.match(h, /data-fig="p-dolphins"/); assert.match(h, /Next: <b>Lapis II<\/b>, 90 Seals to go, for Name px-bathtiles\.</); assert.match(h, /data-prp="rung-go" data-id="p-dolphins"/); assert.deepEqual(p.nation.pprk, [15, 0, 0, 0]);
  h = p.m.view(); assert.match(h, /aria-label="Lapis III: Name p-dolphins, ✓ yours"/); assert.match(h, /<b>15 of 21<\/b> yours/);
  [h] = await at({ s: 1620, rr: [16] }, [14]); assert.match(h, /id="prc-h">2 rewards for your ranks</, 'two of them at once'); assert.match(h, /data-fig="p-dolphins"/); assert.match(h, /data-fig="px-bathtiles"/);
  [h] = await at({ s: 1810, g: 6, gn: 'Gold III', top: 6, rr: [18] }, [16]); assert.match(h, /id="prc-h">2 rewards for your ranks</); assert.match(h, /data-fig="te-bathfloor"/); assert.match(h, /data-fig="cd-scaffold"/);
  [h] = await at({ s: 1410, g: 4, gn: 'Marble I', top: 4, rr: [14] }, [13]); assert.match(h, /Next: <b>Lapis III<\/b>, 90 Seals to go, for Name p-dolphins\.</);
});

test('the road: every rank of the season with what it gives, won, next or still to win; each opens; a tab per season', () => {
  const p = page(null, { st: st(0, { s: 640, rr: [6, 0, 0] }), pprk: [6, 0, 0] });
  let h = p.m.view(); const row = x => [...x.matchAll(/class="pru-r pru-(got|next|not)/g)].map(m => m[1]);
  assert.deepEqual(row(h), [...Array(6).fill('got'), 'next', ...Array(14).fill('not')]);
  assert.match(h, /<b>6 of 21<\/b> yours/); assert.match(h, /aria-label="Vellum II: Name lg-s-training, 60 Seals to go"/); assert.match(h, /dropping a rank never takes one back/);
  p.click('road', { k: '1' }); h = p.m.view(); assert.deepEqual(row(h), Array(21).fill('not'), 'Season I has not begun'); assert.match(h, /<b>0 of 14<\/b> yours/); assert.match(h, /The Tessera, a crate/);
  p.click('rung', { k: '1', r: '19' }); assert.match(dlg(), /Reach Gold II in Season I to win this for Aland\. Once won it stays yours, even if you drop a rank later\./); assert.ok(!/rung-go/.test(dlg()), 'nothing to put on yet');
  p.click('crate-x'); assert.equal(dlg(), '');
  p.click('rung', { k: '0', r: '1' }); assert.match(dlg(), /id="prc-h">Paper II</); assert.match(dlg(), /data-prp="rung-go" data-id="t-recruit"/);
  /* a rank higher once and lost since: the next reward is the first not yet won */
  const q = page(null, { st: st(0, { s: 410, rr: [6, 0, 0] }), pprk: [6, 0, 0] }); assert.match(q.m.view(), /aria-label="Vellum II: Name lg-s-training, 290 Seals to go"/);
  const placed = page(null, { st: st(1, { s: 450, w: 0, l: 0, rr: [6, 0, 0] }), pprk: [6, 0, 0] }); assert.match(placed.m.view(), /aria-label="Paper II: Name t-earlyriser, With your first match"/, 'placed in Season I and not played yet');
  const over = page(null, { st: st(1, { s: 640, rr: [6, 0, 0] }), pprk: [6, 0, 0] }); over.click('road', { k: '0' }); assert.match(over.m.view(), /The preseason is over: the rewards you won are yours for good/);
  assert.ok(!/pru-road/.test(page(null, { st: st(0), none: true }).m.view()), 'none without the game’s part');
});

test('Season II: a crate opens in the rank-up’s own pop-up, with its name and all its pieces; Porphyry gives the Olive Crown', async () => {
  const p = page(st(2, { s: 460, g: 1, gn: 'Parchment III', top: 1, rr: [0, 0, 3] }), { pprk: [0, 0, 2] }); p.m.view(); await tick(); await tick();
  let h = dlg(); assert.match(h, /id="prc-h">Rank up: Parchment III<\/h2><p class="pro-bn">The Road to Olympia</); assert.match(h, /class="prc-big pro-box open"><svg class="prc-svg"/, 'the chest, open at once for whoever asked for less motion');
  assert.match(h, /Aland has reached Parchment III in Season II, and the crate opens: 3 rewards, yours for good\. Dropping a rank never takes them back\./);
  for (const id of ['lp-i-papyrus', 'a-olivegrey', 'lg-s-runner']) assert.ok(h.includes(`data-fig="${id}"`), id);
  assert.ok(!/data-prp="crate" /.test(h), 'no second crate to open'); assert.match(h, /Next: <b>Parchment II<\/b>, 140 Seals to go, for Name ls-s-olive\./); assert.equal(p.nation.ppc, 0, 'nothing kept but the rank');
  /* Paper I: the next reward is a crate, by its name */
  const c = page(st(2, { s: 310, g: 0, gn: 'Paper I', top: 0, rr: [0, 0, 2] }), { pprk: [0, 0, 1] }); c.m.view(); await tick(); await tick();
  assert.match(dlg(), /Next: <b>Parchment III<\/b>, 140 Seals to go, for The Road to Olympia, a crate\./);
  const g = page(st(2, { s: 3010, g: 6, gn: 'Gold I', top: 6, rr: [0, 0, 20] }), { pprk: [0, 0, 19] }); g.m.view(); await tick(); await tick();
  h = dlg(); assert.match(h, /Red-Figure Vase/); assert.match(h, /data-prp="crate-studio">Open the Card Studio</); assert.match(h, /class="prc-big pru-badge/);
  const r = page(st(2, { s: 3160, g: 7, gn: 'Porphyry', top: 7, rr: [0, 0, 21] }), { pprk: [0, 0, 20] }); r.m.view(); await tick(); await tick();
  h = dlg(); assert.match(h, /The Olive Crown</); for (const w of ['data-fig="pn-zeus"', 'data-fig="t-olivecrown"', 'The Temple, Olive crown, Olive branches, Olive and gold', 'An olive wreath', 'Crowned at Olympia', 'data-olive']) assert.ok(h.includes(w), w); assert.ok(!/Next:/.test(h));
  assert.match(h, /data-prp="crate-studio">Open the Card Studio</);
});

test('Season II on the road: its tab opens with Season I, a crate is one tile with its name, and the secret stays one until it is won', () => {
  assert.ok(!/data-prp="road" data-k="2"/.test(page(null, { st: st(0), pprk: [6, 0, 0] }).m.view()), 'not in the preseason: one season ahead is enough');
  const p = page(null, { st: st(1, { s: 640, rr: [6, 4, 0] }), pprk: [6, 4, 0] }); p.m.view(); p.click('road', { k: '2' }); const h = p.m.view();
  assert.match(h, /From <b>[^<]*28 February[^<]*<\/b>/); assert.match(h, /<b>0 of 21<\/b> yours/); assert.match(h, /aria-label="Parchment III: The Road to Olympia, a crate of 3/); assert.match(h, /aria-label="Lapis III: The Full Moon, a crate of 4/); assert.match(h, /aria-label="Porphyry: The Olive Crown, a crate of 4/);
  p.click('rung', { k: '2', r: '21' }); assert.match(dlg(), /Reach Porphyry in Season II to win/); assert.match(dlg(), /pro-box shut/); assert.ok(!/Crowned at Olympia/.test(dlg()), 'the achievement is not named before it is won'); assert.ok(!/rung-go/.test(dlg()));
});
