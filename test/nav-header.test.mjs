// The top of the side menu (18 December 2026, game/parts/js/2026-12-18-nav-header.js): what n.nav.f keeps (the plain
// flag), the dressed flag and when it stays plain, the epithet's button, the stamps (the alliance worn in chat, the
// Delegate's and the Council Chair's gavel), the nation's menu and its account items, the region's line, and where
// shell() puts them. The browser test (test/nav-header.mjs) covers the rest: the looks, the keys, the phone and French.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const part = readFileSync(new URL('../game/parts/js/2026-12-18-nav-header.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../game/parts/css/2026-12-18-nav-header.css', import.meta.url), 'utf8');
const game = gameSource();
const section = (a, b) => { const i = game.indexOf(a), e = game.indexOf(b, i); assert(i >= 0 && e > i, a); return game.slice(i, e); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function load({ nav, cz = { t: '', f: '', a: null }, mode = 'world', delegate = null, chair = false, alliance = null, nations = 3, online = 0, lang = 'en', els = {}, frIn = false } = {}) {
  const listeners = {};
  const document = { addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); }, querySelector: s => els[s] || null, querySelectorAll: () => [], getElementById: () => null };
  const S = { nation: { name: 'Eternia', pretitle: 'Empire', motto: 'Through the stars', flag: { k: 'tri' }, nav }, mode, view: 'nation' };
  const c = vm.createContext({
    S, document, window: {}, JSON, Object, Set, Array, WeakMap, Map, String, RegExp, Math, NORM_HOOKS: [], NAV_TABS: ['nation', 'issues', 'map', 'region'],
    esc, OBS: false, FR_IN: frIn, REGION: 'Meridian Reach', REG: { id: 'meridian', name: 'Meridian Reach' }, uiLang: () => lang, myId: () => 'me',
    navCur: () => 'nation', navIcon: v => `<i data-i="${v}"></i>`, navGroups: () => [], navLayout: d => d,
    SG_SCOPE: {}, SG_WORDS: {}, UX_SETTINGS: [], FR_UI: {},
    allNations: () => Array.from({ length: nations }, (_, i) => ({ id: 'n' + i, npc: i >= 2 })), rgcOnline: () => online,
    flagSVG: (f, l) => `<svg aria-label="${l}"></svg>`, cz: () => cz, CZ_FR: { 'f-double': [12, 12, 276] }, scrFor: () => null,
    czBanner: () => '<div class="cz-ban"><div class="czf czf-double"><svg></svg><div class="flag-frame"><svg></svg></div></div><div class="cz-harms"><svg></svg></div></div>',
    czTitle: () => cz.t ? 'of the Two Hundred' : '', unlockHow: () => 'A gift to the nations that were here when Edictum reached 200 nations.', unlockShow: () => true, czDefaultArms: () => ({}),
    czSide: () => cz.t ? '<span class="side-ep">of the Two Hundred</span>' : '',
    alWornOf: () => alliance, alTagHTML: (nm, tg) => `<span class="rgc-al">${tg || nm}</span>`,
    heroDelegate: () => delegate, heroChair: () => chair, wacGavelSVG: () => '<svg class="gavel"></svg>',
    go: v => { S.view = v; }, navEdit() {}, render() {}
  });
  /* navNorm and navPrefs as the game has them, then the navigation tab's model, pack, presets and line under its name */
  vm.runInContext(section('const NAV_LOCK=', 'function navLayout(') + `
    function navModel(){const P=navPrefs()||{s:'b',h:true,o:null,x:new Set(),t:null};return {s:P.s,h:P.h,x:new Set(P.x),t:P.t,g:[],lab:{}};}
    function navPack(M){const p={};if(M.s!=='b')p.s=M.s;if(!M.h)p.h=0;return navNorm(p);}
    function navPreset(M,k){if(k==='def'){M.s='b';M.h=true;}}
    function navSub(){const P=navPrefs();return P&&P.s==='i'?'Icons only':'The usual menu';}
    function navSettings(){return '<section class="sg-card" id="set-nav-style"></section><section class="sg-card" id="set-nav-presets"></section>';}
  ` + part, c);
  return { c, S, listeners };
}

test('the plain flag is kept with the nation as n.nav.f, and nothing else is', () => {
  const { c } = load();
  assert.equal(c.navNorm({ f: 'p' }).f, 'p');
  assert.equal(c.navNorm({ f: 'x' }), null, 'only the plain flag is a choice');
  assert.equal(c.navNorm({ f: 1 }), null);
  assert.deepEqual(JSON.parse(JSON.stringify(c.navNorm({ s: 'i', f: 'p' }))), { s: 'i', f: 'p' }, 'beside the menu’s own choices');
  /* read back, and the dress on by default */
  assert.equal(load().c.snhDeco(), true);
  assert.equal(load({ nav: { s: 'l' } }).c.snhDeco(), true);
  assert.equal(load({ nav: { f: 'p' } }).c.snhDeco(), false);
  /* the Navigation tab: its model carries it, its pack keeps it, Start over clears it */
  const P = load({ nav: { f: 'p' } }).c;
  const M = P.navModel(); assert.equal(M.f, 'p');
  assert.deepEqual(JSON.parse(JSON.stringify(P.navPack(M))), { f: 'p' });
  M.f = ''; assert.equal(P.navPack(M), null, 'the usual dress leaves nothing saved');
  M.f = 'p'; P.navPreset(M, 'def'); assert.equal(M.f, '');
  assert.equal(P.navSub(), 'A plain flag in the menu');
  assert.equal(load({ nav: { s: 'i', f: 'p' } }).c.navSub(), 'Icons only · a plain flag');
  assert.equal(load().c.navSub(), 'The usual menu');
});

test('the flag is dressed only where it has room, and with spans', () => {
  const dressed = { t: '', f: 'f-double', a: { on: 1 } };
  const { c } = load({ cz: dressed });
  const h = c.sideFlag(c.S ? c.S.nation : { name: 'Eternia' }, false);
  assert.match(h, /^<span class="side-flag snh-deco snh-arms">/);
  assert.doesNotMatch(h, /<div|<\/div>/, 'a button holds only phrasing content');
  assert.match(h, /<span class="czf czf-double">/);
  const n = { name: 'Eternia', flag: {} };
  assert.match(c.sideFlag(n, true), /^<span class="side-flag"><svg aria-label="Flag of Eternia">/, 'a phone: plain');
  assert.match(load({ cz: dressed, nav: { s: 'i' } }).c.sideFlag(n, false), /^<span class="side-flag">/, 'the icon rail: plain');
  assert.match(load({ cz: dressed, nav: { f: 'p' } }).c.sideFlag(n, false), /^<span class="side-flag">/, 'turned off: plain');
  assert.match(load().c.sideFlag(n, false), /^<span class="side-flag">/, 'nothing to wear: plain');
  assert.match(load({ cz: { t: '', f: 'f-double', a: null } }).c.sideFlag(n, false), /^<span class="side-flag snh-deco">/, 'a frame alone');
  /* drawn once for what it shows */
  let calls = 0; const L = load({ cz: dressed }); L.c.czBanner = (f => () => { calls++; return f(); })(L.c.czBanner);
  L.c.sideFlag(n, false); L.c.sideFlag(n, false); assert.equal(calls, 1);
  n.flag = { k: 'other' }; L.c.sideFlag(n, false); assert.equal(calls, 2);
});

test('the epithet is a button of its own: a medal, how it was earned, and a click that shows it', () => {
  const { c } = load({ cz: { t: 't-ducenti', f: '', a: null } });
  const h = c.czSide({ name: 'Eternia' });
  assert.match(h, /^<button type="button" class="side-ep snh-ep" data-act="snh-ep" data-id="t-ducenti"/);
  assert.match(h, /aria-label="Epithet: of the Two Hundred\. A gift to the nations that were here when Edictum reached 200 nations\. Show it in Customise\."/);
  assert.match(h, /title="A gift to the nations that were here when Edictum reached 200 nations\."/);
  assert.match(h, /<svg class="snh-medal"[^>]*aria-hidden="true"/);
  assert.match(h, /<span class="snh-ep-t">of the Two Hundred<\/span><\/button>$/);
  assert.equal(load().c.czSide({}), '', 'no epithet, nothing');
  assert.match(load({ cz: { t: 't-ducenti' }, lang: 'fr' }).c.czSide({}), /aria-label="Épithète : of the Two Hundred\./);
});

test('the stamps: the alliance worn in chat, and the Assembly’s gavel', () => {
  const n = { name: 'Eternia' }, A = { id: 'al1', name: 'Northern Compact', srv: true, ty: 'def', doc: { tg: 'NOC', col: '#3366cc' } };
  const al = load({ alliance: A }).c.snhStamps(n, 0);
  assert.match(al, /^<span class="snh-stamps"><button type="button" class="snh-al" data-act="al-page" data-id="al1" aria-label="Your alliance: Northern Compact"><span class="rgc-al">NOC<\/span><\/button><\/span>$/);
  assert.match(load({ alliance: { ...A, srv: false } }).c.snhStamps(n, 0), /<span class="snh-al"><span class="rgc-al">NOC/, 'an alliance without a page of its own is not a link');
  assert.equal(load({ alliance: { ...A, npc: true } }).c.snhStamps(n, 0), '', 'a computer nations’ pact is not worn');
  const del = load({ delegate: 'me' }).c.snhStamps(n, 0);
  assert.match(del, /<button type="button" class="snh-st" data-act="go" data-v="assembly" title="Delegate of Meridian Reach in the Assembly"[^>]*><svg class="gavel"><\/svg><span>Delegate<\/span><\/button>/);
  const ch = load({ delegate: 'me', chair: true }).c.snhStamps(n, 0);
  assert.match(ch, /class="snh-st snh-chair"[^>]*title="Chair of the World Assembly Council, as Delegate of Meridian Reach"[^>]*>.*<span>Council Chair<\/span>/);
  assert.equal(load({ delegate: 'someone-else' }).c.snhStamps(n, 0), '');
  assert.equal(load({ delegate: 'me', alliance: A, mode: 'local' }).c.snhStamps(n, 0), '', 'offline, none');
  const both = load({ delegate: 'me', alliance: A }).c.snhStamps(n, 0);
  assert.ok(both.indexOf('class="snh-al"') < both.indexOf('class="snh-st"'), 'the alliance first');
});

test('the nation’s menu: four pages, and the account panel’s own buttons where they are', () => {
  const ids = h => [...h.matchAll(/id="snh-i-(\w+)"/g)].map(m => m[1]);
  assert.deepEqual(ids(load().c.snhPop()), ['nation', 'customise', 'passport', 'settings']);
  const acct = { click() {} }, out = { hidden: false, click() {} };
  const h = load({ els: { '.ed-acct-b': acct, '.ed-out': out } }).c.snhPop();
  assert.deepEqual(ids(h), ['nation', 'customise', 'passport', 'settings', 'acct', 'out']);
  assert.match(h, /^<div class="snh-pop" id="snh-pop" role="menu" aria-labelledby="snh-menu">/);
  assert.equal((h.match(/role="menuitem"/g) || []).length, 6);
  assert.equal((h.match(/tabindex="-1"/g) || []).length, 6, 'the arrows move between them, not Tab');
  assert.match(h, /id="snh-i-nation"[^>]*class|class="snh-i cur" id="snh-i-nation"/, 'the page that is open is marked');
  assert.deepEqual(ids(load({ els: { '.ed-acct-b': acct, '.ed-out': { hidden: true } } }).c.snhPop()), ['nation', 'customise', 'passport', 'settings', 'acct'], 'nothing to sign out of');
  assert.deepEqual(ids(load({ frIn: true, els: { '.ed-acct-b': acct, '.ed-out': out } }).c.snhPop()), ['nation', 'customise', 'passport', 'settings'], 'a test session has no account of its own');
  /* the ▾ */
  const L = load();
  assert.match(L.c.snhMenuBtn(), /^<button type="button" class="snh-menu" id="snh-menu" data-act="snh-menu" aria-haspopup="menu" aria-expanded="false" aria-label="Nation menu" title="Nation menu">/);
  vm.runInContext('SNH.open=true', L.c);
  assert.match(L.c.snhMenuBtn(), /aria-expanded="true" aria-controls="snh-pop"[^>]*>.*<\/button><div class="snh-pop"/, 'drawn open while it is open');
  L.c.go('map'); assert.equal(vm.runInContext('SNH.open', L.c), false, 'leaving the page closes it');
});

test('the region’s line opens the Region page and counts the region on hover', () => {
  assert.equal(load({ nations: 84 }).c.sideRegion(), '<button type="button" class="brand-sub snh-reg" data-act="go" data-v="region" title="Meridian Reach · 84 nations, 2 of them players">Region of Meridian Reach</button>');
  assert.match(load({ nations: 84, online: 12 }).c.sideRegion(), /title="Meridian Reach · 84 nations, 2 of them players · 12 online now"/);
  assert.match(load({ nations: 84, online: 12, mode: 'local' }).c.sideRegion(), /title="Meridian Reach · 84 nations, 2 of them players"/, 'offline, no one is counted online');
  assert.match(load({ nations: 84, online: 12, lang: 'fr' }).c.sideRegion(), /title="Meridian Reach · 84 nations, dont 2 joueurs · 12 en ligne"/);
});

test('Settings › Navigation gets the flag’s card before the presets, and the search knows it', () => {
  const { c } = load({ cz: { t: '', f: 'f-double', a: { on: 1 } } });
  const h = c.navSettings();
  assert.ok(h.indexOf('id="set-nav-top"') > h.indexOf('id="set-nav-style"') && h.indexOf('id="set-nav-top"') < h.indexOf('id="set-nav-presets"'));
  assert.match(h, /<input type="checkbox" id="nv-flagdeco" checked>/);
  assert.match(h, /Your flag with its frame and its coat of arms, as on your Nation page\./);
  assert.match(load({ nav: { f: 'p' } }).c.navSettings(), /<input type="checkbox" id="nv-flagdeco">/);
  assert.match(load().c.navSettings(), /You have no frame or coat of arms yet\./);
  assert.equal(c.SG_SCOPE['set-nav-top'], 'nat');
  assert.ok(c.UX_SETTINGS.some(x => x.target === '#set-nav-top' && x.view === 'settings'));
  assert.equal(c.FR_UI['Nation menu'], 'Menu de la nation');
});

test('shell() draws them in their places, with the staff pill still straight after the nation’s button', () => {
  const sh = section('function shell(){', '\nfunction mainView(');
  assert.match(sh, /<span class="wordmark">Edictum<\/span>\$\{sideRegion\(\)\}<\/div>/);
  assert.match(sh, /<div class="side-who"><button class="side-nation" data-act="go" data-v="nation" aria-label="Your nation: \$\{esc\(fullName\(n\)\)\}"\$\{snhDesc\(n\)\}>/);
  assert.match(sh, /\$\{sideFlag\(n,nar\)\}/);
  assert.match(sh, /<span class="side-nm">\$\{esc\(n\.name\)\}<\/span><\/span>\$\{snhMotto\(n\)\}\n\s*<\/button>\$\{S\.isOwner/, 'the epithet left the button, the motto is inside it');
  assert.match(sh, /title="Open the Mentor Desk">Mentor<\/a>':''\}\$\{snhMenuBtn\(\)\}\$\{czSide\(n\)\}\$\{snhStamps\(n,now\)\}<\/div>`\}/);
  /* the start-up's kept pill goes after the nation's button unless a pill is drawn already */
  const su = section("/* the side bar's staff pill, the same way */", 'start=(f=>function(){bootNavWrap()');
  const c = vm.createContext({ bootHolding: () => true, BOOT_PILLS: { adm: '<a class="adm-pill">Admin</a>' }, BOOT: { keep: { p: 'adm' } } });
  for (const [mark, n] of [['', 1], ['<a class="adm-pill mod">Mod</a>', 1]]) {
    c.shell = () => `<div class="side-who"><button class="side-nation">X</button>${mark}<button type="button" class="snh-menu" id="snh-menu">v</button></div>`;
    vm.runInContext(su, c);
    const h = c.shell();
    assert.equal((h.match(/adm-pill/g) || []).length, n, h);
    assert.match(h, /<\/button><a class="adm-pill/, 'right after the nation’s button');
  }
});

test('the styles: phones keep their short header, the rail its flag, and the ▾ sits above the nation’s button', () => {
  assert.match(css, /@media \(max-width:959px\)\{\.snh-reg,\.snh-ep,\.snh-menu,\.snh-pop,\.snh-stamps,\.snh-motto,\.side-flag\.snh-deco \.cz-harms\{display:none\}\}/);
  assert.match(css, /\.nav-rail \.snh-menu,\.nav-rail \.snh-pop,\.nav-rail \.snh-stamps,\.nav-rail \.snh-motto,\.nav-rail \.side-ep\{display:none\}/);
  assert.match(css, /\.snh-menu\{position:relative;z-index:2;/, 'the nation’s button is positioned (for the motto), so the ▾ needs its own layer');
  assert.match(css, /\.side-who:not\(\.obs-who\)\{display:grid/, 'the observer’s header keeps its own layout');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
