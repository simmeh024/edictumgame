// Par Pari's records and its page in the staff portal (docs/par-pari.md › Records, › Par Pari in the staff portal): the
// bests a ladder record keeps for good (the day its longest run was reached, the most attacks won in a UTC day, the
// biggest upset), the day's counters each match adds to (ppDayStat, ppStatAdd), the staff page drawn from the server's
// answer (game/lazy/pphealth.js), and the game's part that puts it under Numbers. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';
import { gameSource } from '../game/source.mjs';

const { PP, ppSettle, ppRecord, ppToday, ppDay, ppDayStat, ppStatAdd } = P;
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const now = PP.START + 3 * PP.DAY + 3600000, day = ppDay(now);

test('a record keeps its bests for good; the attacks won today start again with the day', () => {
  const R = ppRecord({ dw: 4, dd: day, bsd: day - 2, bd: 9, bdd: day - 1, bu: 210, bux: { u: 'u9', n: 'Brimvik', t: now - 5 } });
  assert.deepEqual([R.dw, R.bsd, R.bd, R.bdd, R.bu], [4, day - 2, 9, day - 1, 210]);
  assert.deepEqual(R.bux, { u: 'u9', n: 'Brimvik', t: now - 5 });
  assert.equal(ppRecord({ bux: { u: 'x', n: 'Y', t: 1 } }).bux, null, 'no upset without its size');
  assert.equal(ppRecord({ bd: -3, bu: 'x' }).bd, 0);
  assert.equal(ppToday(R, now).dw, 4, 'the same day');
  assert.equal(ppToday(R, now + PP.DAY).dw, 0, 'a new day');
  assert.equal(ppToday(R, now + PP.DAY).bd, 9, 'the best day stays');
});

test('the attacks won today and the best day: attacks only, the day it was set kept', () => {
  let L = {};
  for (let i = 0; i < 3; i++) L = ppSettle(L, { role: 'a', res: 'w', opp: L.s || 0, now }).L;
  assert.deepEqual([L.dw, L.bd, L.bdd], [3, 3, day]);
  L = ppSettle(L, { role: 'b', res: 'w', opp: L.s, now }).L;
  assert.equal(L.dw, 3, 'a defence held is not an attack won');
  L = ppSettle(L, { role: 'a', res: 'l', opp: L.s, now }).L;
  assert.deepEqual([L.dw, L.bd], [3, 3], 'a loss takes nothing back');
  const next = ppSettle(L, { role: 'a', res: 'w', opp: L.s, now: now + PP.DAY }).L;
  assert.deepEqual([next.dw, next.bd, next.bdd], [1, 3, day], 'the next day starts again; the best day stays');
});

test('the longest run: the day it was reached, only when it grows', () => {
  let L = { bs: 2, bsd: day - 5 };
  L = ppSettle(L, { role: 'a', res: 'w', opp: 0, now }).L;
  L = ppSettle(L, { role: 'a', res: 'w', opp: L.s, now }).L;
  assert.deepEqual([L.st, L.bs, L.bsd], [2, 2, day - 5], 'level with the best: the old day');
  L = ppSettle(L, { role: 'a', res: 'w', opp: L.s, now: now + PP.DAY }).L;
  assert.deepEqual([L.st, L.bs, L.bsd], [3, 3, day + 1]);
});

test('the biggest upset: a win against a player’s nation the most Seals above, attacking or defending; never a computer nation', () => {
  const a = ppSettle({ s: 100 }, { role: 'a', res: 'w', opp: 340, foe: 'u2', fnm: 'Brimvik', now }).L;
  assert.equal(a.bu, 240); assert.deepEqual(a.bux, { u: 'u2', n: 'Brimvik', t: now });
  const small = ppSettle(a, { role: 'a', res: 'w', opp: a.s + 30, foe: 'u3', fnm: 'Small', now }).L;
  assert.equal(small.bux.n, 'Brimvik', 'a smaller one does not replace it');
  const held = ppSettle({ s: 50 }, { role: 'b', res: 'w', opp: 600, foe: 'u4', fnm: 'Giant', now }).L;
  assert.equal(held.bu, 550, 'a defence held against a nation far above counts');
  assert.equal(ppSettle({ s: 0 }, { role: 'a', res: 'w', opp: 900, npc: true, foe: 'npc-1', fnm: 'Bot', now }).L.bu, 0, 'never a computer nation');
  assert.equal(ppSettle({ s: 0 }, { role: 'a', res: 'l', opp: 900, foe: 'u5', fnm: 'X', now }).L.bu, 0, 'a loss is no upset');
  assert.equal(ppSettle({ s: 500 }, { role: 'a', res: 'w', opp: 200, foe: 'u6', fnm: 'Below', now }).L.bu, 0, 'beating a nation below is no upset');
});

test('the day’s counters of a match: results, Seals both ways, promotions, upsets, the theme, the attacker’s group, and the flags the match cannot say', () => {
  const m = { t: now, th: 'legion', win: 'a', ch: 1, A: { u: 'a', s: 290, d: 34, up: 1, fw: 1 }, B: { u: 'b', s: 520, d: -12 } };
  const c = ppDayStat(m, { p1: true, nw: false, cap: false, sw: true, si: false });
  assert.deepEqual(c, { m: 1, n: 0, ch: 1, rv: 0, aw: 1, bw: 0, dr: 0, ap: 34, am: 0, bp: 0, bm: 12, up: 1, fw: 1, us: 1, gk: { paper: 1 }, th: { legion: 1 }, tw: { legion: 1 }, p1: 1, nw: 0, cap: 0, sw: 1, si: 0 });
  const npc = ppDayStat({ t: now, th: 'forum', win: 'b', npc: 1, A: { u: 'a', s: 1300, d: -9 }, B: { u: 'npc-x', s: 1300, d: 0, npc: 1 } });
  assert.deepEqual([npc.n, npc.bw, npc.am, npc.bp, npc.bm, npc.us, npc.gk.marble, npc.tw.forum], [1, 1, 9, 0, 0, 0, 1, 0], 'a computer nation: only the attacker’s Seals; never an upset');
  const draw = ppDayStat({ t: now, win: null, A: { s: 0, d: 0 }, B: { s: 0, d: 0 } });
  assert.equal(draw.dr, 1); assert.equal(draw.th, undefined, 'no theme, no theme count');
  const sum = ppStatAdd(ppStatAdd({}, c), npc);
  assert.equal(sum.m, 2); assert.deepEqual(sum.th, { legion: 1, forum: 1 }); assert.deepEqual(sum.gk, { paper: 1, marble: 1 }); assert.equal(sum.am, 9);
  assert.deepEqual(ppStatAdd({ m: 1 }, null), { m: 1 });
});

/* the staff page, drawn from a stand-in answer */
function page(D, opt = {}) {
  const win = { EdictumLazy: {} }, listeners = [];
  const doc = { addEventListener: (k, f) => listeners.push([k, f]) };
  const ctx = vm.createContext({ window: win, document: doc, setTimeout, clearTimeout });
  vm.runInContext(read('game/lazy/pphealth.js'), ctx);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let loads = 0;
  const PPHA = { d: D, busy: false, err: opt.err || '' };
  const S = { view: 'admin-parpari', isOwner: true, db: {} };
  const m = win.EdictumLazy.pphealth({ S, PPHA, esc, render() {}, adminTime: t => 'T' + t, pphaLoad: () => { loads++; }, fmt0: v => Math.round(v).toLocaleString('en-US') });
  const click = act => { for (const [k, f] of listeners) if (k === 'click') f({ target: { closest: () => ({ getAttribute: () => act }) }, preventDefault() {} }); };
  return { m, PPHA, S, click, loads: () => loads };
}
const names = { g: ['Paper', 'Parchment', 'Vellum', 'Bronze', 'Marble', 'Lapis', 'Gold', 'Porphyry'], th: { legion: 'The Legion', forum: 'The Forum' } };
const answer = (c0, more = {}) => ({ now, day, k: 0, from: now - 5 * 3600000, bf: { n: 412, t: now }, tickets: 25, most: 50, attacks: 5, gs: 300, top: 2100, names,
  days: [{ d: day, c: c0 }, { d: day - 1, c: { m: 10, p1: 4, ap: 100, am: 20, bp: 5, bm: 30 } }, { d: day - 2, c: {} }],
  groups: [{ g: 0, n: 30, s: 120 }, { g: 1, n: 10, s: 410 }, { g: 2, n: null, s: null }, { g: 3, n: 0, s: 0 }, { g: 4, n: 0, s: 0 }, { g: 5, n: 0, s: 0 }, { g: 6, n: 0, s: 0 }, { g: 7, n: 2, s: 2200 }],
  nations: { all: 55, season: 42 }, ...more });

test('the staff page: today, the pace of the Seals with a warning when Porphyry comes sooner than a season, the days, the groups, the themes', () => {
  const c0 = { m: 40, p1: 8, nw: 3, n: 30, aw: 28, cap: 1, ch: 2, sw: 5, si: 1, dr: 1, ap: 520, am: 60, bp: 20, bm: 90, up: 2, us: 1,
    th: { legion: 30, forum: 10 }, tw: { legion: 24, forum: 5 }, g: { 0: 35, 1: 5 } };
  const P1 = page(answer(c0));
  const h = P1.m.view();
  assert.match(h, /<h1 class="display">Par Pari<\/h1>/);
  assert.match(h, /<b class="num">40<\/b><span>Matches<\/span>/);
  assert.match(h, /<b class="num">8<\/b><span>Nations playing<\/span>/);
  assert.match(h, /<b class="num">5\.0<\/b><span>Matches a nation<\/span>/);
  assert.match(h, /<b class="num">75%<\/b><span>Against computer nations<\/span>/);
  assert.match(h, /<b class="num">70%<\/b><span>Won by the attacker<\/span>/);
  assert.match(h, /<b class="num">1<\/b><span>Played all 25<\/span>/);
  /* the last seven days: (520 + 100 - 60 - 20) / 50 matches = +10.8 an attack; 50 a day (25, and 25 more at 12:00 UTC) = +540; 2,100 / 540 = 4 days */
  assert.match(h, /<b class="num">\+10\.8<\/b><span>Seals an attack, on average<\/span>/);
  assert.match(h, /<b class="num">\+540<\/b><span>A day of all 50 attacks<\/span>/);
  assert.match(h, /<b class="num">4 days<\/b><span>Paper to Porphyry at that pace<\/span>/);
  assert.match(h, /reaches Porphyry in 4 days, sooner than a season lasts/);
  assert.match(h, /the 412 matches before were counted once/);
  assert.match(h, /<td class="num">40<\/td><td class="num">8<\/td><td class="num">3<\/td><td class="num">30 <span class="hint">75%<\/span><\/td>/, 'a day’s row');
  assert.equal((h.match(/<tr class="pphe-today">/g) || []).length, 1);
  assert.match(h, /<td>Vellum<\/td><td class="num">–<\/td>/, 'a group that could not be counted');
  assert.match(h, /<td>Porphyry<\/td><td class="num">2<\/td><td class="num">5%<\/td><td class="num">2,200<\/td>/);
  assert.match(h, /42 nations on the ladder this season, 55 with a Par Pari record at all/);
  assert.match(h, /<tr class="pphe-odd"><td>The Legion<\/td><td class="num">30<\/td><td class="num">75%<\/td><td class="num">80% <span class="chip warn">look<\/span>/, 'a lopsided theme of 20 or more');
  assert.match(h, /<tr><td>The Forum<\/td><td class="num">10<\/td>/, 'under 20 matches: not marked');
  assert.match(h, /Paper 35 · Parchment 5 · Vellum 0/);
  P1.click('pphe-reload'); assert.equal(P1.loads(), 1, 'the portal’s one Refresh');
  /* the Pots cashed in: their Seals count in the pace, in the ladder's and in the day's row */
  const p = page(answer({ ...c0, pc: 3, ps: 50 })).m.view();
  assert.match(p, /<b class="num">\+11\.8<\/b><span>Seals an attack, on average<\/span>/, '50 Seals more over 50 matches');
  assert.match(p, /3 Pots were cashed in for 50 Seals more, counted in the pace/); assert.match(p, /<th class="num">Pots cashed in<\/th>/);
  assert.match(h, /0 Pots were cashed in for 0 Seals more/);
});

test('the staff page: a slow pace says no warning; no match says so; an error and the wait are shown', () => {
  const slow = page(answer({ m: 100, p1: 50, ap: 300, am: 260 })).m.view();
  assert.doesNotMatch(slow, /sooner than a season lasts/);
  const none = page(answer({}, { days: [{ d: day, c: {} }] })).m.view();
  assert.match(none, /No match in the last seven days yet/);
  assert.match(none, /No match in a theme in the last seven days yet/);
  assert.match(page(null, { err: 'Only Edictum admins can use the console.' }).m.view(), /role="alert">Only Edictum admins can use the console\./);
  assert.match(page(null).m.view(), /Counting Par Pari’s matches…/);
});

test('the game puts the page under Numbers, admins only, a lazy page with its icon', async () => {
  const src = await gameSource();
  assert.match(src, /\['admin-cacfg','Citadel Ares numbers'\],\n\s*\['admin-parpari','Par Pari'\]\]\}/, 'last of the numbers');
  assert.match(src, /'admin-parpari':'par pari [^']*seals[^']*'/, 'words for the search box');
  assert.match(src, /ADM_ICONS\['admin-parpari'\]=/);
  assert.match(src, /LZ_API\.pphealth=\(\)=>\(\{S,PPHA,esc,render,adminTime,pphaLoad,fmt0\}\);/);
  assert.match(src, /if\(S\.view==='admin-parpari'&&S\.isOwner\)return pphaView\(\);/, 'admins only');
  assert.match(src, /PPHA\.d=await adminRequest\(\{op:'ppHealth'\}\)/);
  const adm = read('functions/admin.js');
  assert.match(adm, /if \(d\.op === 'ppHealth'\) return ppHealth\(db\);/);
  assert.ok(!/'ppHealth'/.test(adm.slice(adm.indexOf('export const MOD_CONSOLE_OPS'), adm.indexOf('export async function staffConsole'))), 'not a moderator’s or an ambassador’s');
});
