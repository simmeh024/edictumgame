// Bug VIT-RMI4B (12 Dec 2026): a player met the horse clans and the report said "the name is yours to give", but no name
// box came. A lost tribe keeps its own name ("the Habaar"): the referee knows it by it (functions/civic-data.json) and
// first contact uses it, so the box is left out for tribes on purpose. The report, the rumour list and the register
// now say so instead of promising a name or offering a Rename that does nothing.
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const section = (start, end) => {
  const a = source.indexOf(start);
  assert.ok(a >= 0, start + ' is found');
  const b = source.indexOf(end, a);
  assert.ok(b > a, end + ' is found after ' + start);
  return source.slice(a, b);
};
const code = section('const SITE_NAME_MAX=', 'function siteTerr(') +
  section('function cleanName(', '/* ───────── the Expeditions page') +
  section('const XP_STAMP=', '/* a stable element id');

const KINDS = {
  horse: {n: 'Horse clans', d: 'clans who live in felt tents and count their wealth in horses', dn: 'the {X}', tribe: 1},
  falls: {n: 'Waterfall', d: 'a waterfall taller than any tower', dn: 'the {X} Falls'}
};
function game() {
  const S = {nation: {name: 'Testland', ruler: 'Queen Ada', disc: [{s: 0, t: 1, o: 'great', nm: '', f: 1}, {s: 1, t: 1, o: 'found', nm: '', f: 1}]}, expShow: null, siteName: '', siteEdit: null};
  const ctx = vm.createContext({S, SITES: [{k: 'horse', x: 'Habaar', c: 5, tribe: 1}, {k: 'falls', x: 'Karrow', c: 9}], SITE_KINDS: KINDS, REGION: 'Greywater',
    esc: String, siteName: si => ['the Habaar', 'the Karrow Falls'][si], clone: structuredClone, commit: n => { S.nation = n; },
    discMemo: {}, render() {}, redrawMaps() {}, toasts: [], dieHTML: v => `<div class="die">${v}</div>`, xpFinds: () => [], xpPill: (t, c) => `<span class="pill ${c}">${t}</span>`,
    xpTrack: () => '', expRuns: () => [], XP_OUT: {}});
  ctx.toast = t => ctx.toasts.push(t);
  vm.runInContext(code + '\nthis.api={xpReportHTML,nameSite};', ctx);
  return {S, ctx, ...ctx.api};
}
const rep = (s, o) => ({s, r: 16, m: 10, dc: 15, g: 0, al: 0, o, first: true, by: '', notes: []});

test('a lost tribe\'s report keeps its own name and promises no name box', () => {
  const g = game();
  for (const o of ['found', 'great']) {
    g.S.expShow = rep(0, o);
    const html = g.xpReportHTML(g.S.expShow, false);
    assert.doesNotMatch(html, /yours to give/, o + ': no promise of a name');
    assert.doesNotMatch(html, /id="site-name"/, o + ': no name box');
    assert.match(html, /They call themselves the Habaar\. A people keeps its own name, so that is the name on every map in Greywater/, o);
    assert.doesNotMatch(html, /astonishing condition/, o + ': a people is not "in astonishing condition"');
  }
});

test('an ordinary first find still offers the name box it promises', () => {
  const g = game();
  g.S.expShow = rep(1, 'great');
  const html = g.xpReportHTML(g.S.expShow, false);
  assert.match(html, /the name is yours to give/);
  assert.match(html, /<input class="input" id="site-name"/);
  g.nameSite(1, 'Ada\'s Veil');
  assert.equal(g.S.nation.disc[1].nm, 'Ada\'s Veil');
});

test('naming a tribe is refused without a word, and leaves its name alone', () => {
  const g = game(), before = g.S.nation;
  g.nameSite(0, 'Something Else');
  assert.equal(g.S.nation, before, 'nothing committed');
  assert.equal(g.S.nation.disc[0].nm, '');
  assert.deepEqual(g.ctx.toasts, []);
});

test('the rumour list and the register do not offer a tribe\'s name either', () => {
  const rumour = section('function xpRumour(', '/* how the roll works');
  assert.match(rumour, /xpPill\(SITE_KINDS\[st\.k\]\.tribe\?'First contact':'You name it','seal'\)/, 'a tribe\'s rumour says First contact, not You name it');
  const register = section('function xpRegister(', '\n}\n');
  assert.match(register, /SITE_KINDS\[st\.k\]\.tribe\?xpPill\('First contact by you','seal'\):xpPill\('Named by you','seal'\)\+`<button[^`]*data-act="site-rename"/,
    'Rename comes only with Named by you, never for a tribe');
});
