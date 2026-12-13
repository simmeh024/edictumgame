// The menu dressed (13 December 2026): which shapes of an icon the open page fills, how a page's badges become one pill
// (the words for screen readers kept, one after another), the tint each page's row takes from its group, and how a
// badge's figure is read for the thunk. test/nav-dress.mjs sees it all in a browser.
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const j = v => JSON.parse(JSON.stringify(v)); /* arrays from the game's context, compared as plain ones */
const section = (start, end) => {
  const a = src.indexOf(start);
  assert.ok(a >= 0, start + ' is found');
  const b = src.indexOf(end, a);
  assert.ok(b > a, end + ' is found after ' + start);
  return src.slice(a, b);
};
const code = section('const navSr=', 'function navHTML(') + section('const NPT=', 'navAfter=(f=>');
function load(groups) {
  const NAV_ICONS = {
    nation: '<svg><path d="M5.5 21V3.5"/><path d="M5.5 4.5h12l-2.6 4 2.6 4h-12"/></svg>',
    issues: '<svg><path d="M14.5 3.5H7.2Z"/><path d="M14.5 3.5v4h4M9.5 12h6"/></svg>',
    stats: '<svg><path d="M3.5 20.5h17"/><rect x="5" y="13" width="3" height="7.5" rx=".5"/></svg>',
    help: '<svg><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="16.9" r=".9" fill="currentColor" stroke="none"/></svg>',
    museum: '<svg><path d="M9.5 3.5h5M10.5 3.5v2.7C7.7 7.5 6 10 6 13.1V3.5"/><path d="M6.3 11.3h11.4"/></svg>'};
  const ctx = vm.createContext({ NAV_ICONS, S: { nation: null }, esc: String, navIcon: v => NAV_ICONS[v] || '',
    navGroups: () => groups, navHTML: () => 'nav', navTabs: () => 'tabs', document: {}, Date, Object, Set, Map, Number, String, JSON });
  vm.runInContext(code + '\nthis.api={npTag,npTagAll,npOne,npNum,npTintMap,NPT,navBtn:(...a)=>navBtn(...a),navHTML:(...a)=>navHTML(...a)};', ctx);
  return { ...ctx.api, NAV_ICONS };
}
const G = [{ k: 'nation', items: [['nation', 'Nation'], ['issues', 'Edicts']] }, { k: 'mine', items: [['museum', 'Museum']] }, { k: 'opts', items: [['help', 'Help']] }];

test('the open page fills an icon’s closed shapes only, and the flag and the vase as well', () => {
  const g = load(G);
  g.npTagAll();
  const n = s => (s.match(/class="nic-f"/g) || []).length;
  assert.equal(n(g.NAV_ICONS.issues), 1, 'the page, a closed path, not the open lines on it');
  assert.equal(n(g.NAV_ICONS.stats), 1, 'the bar (a rect), not the ground line');
  assert.equal(n(g.NAV_ICONS.help), 1, 'the circle, not the dot that is filled already');
  assert.match(g.NAV_ICONS.nation, /<path d="M5.5 21V3.5"\/><path class="nic-f" d="M5.5 4.5h12/, 'the flag’s cloth, not its pole');
  assert.match(g.NAV_ICONS.museum, /<path class="nic-f" d="M9.5 3.5h5M10.5/, 'the vase');
  const once = g.NAV_ICONS.issues;g.npTagAll();
  assert.equal(g.NAV_ICONS.issues, once, 'marked once');
});

test('a page’s badges become one pill; a dot beside a figure goes; the words stay', () => {
  const { npOne } = load(G);
  const num = { h: '<span class="badge" aria-hidden="true">3</span>', t: '3 waiting' };
  const dd = { h: '<span class="badge badge-dd" aria-hidden="true">2</span>', t: '2 desk tasks left today' };
  const dot = { h: '<span class="badge dot" aria-hidden="true"></span>', t: 'new since your last visit' };
  const live = { h: '<span class="badge cc-live" aria-hidden="true">AMA OPEN</span>', t: 'the AMA is open' };
  let o = npOne([num, dd]);
  assert.equal(o.length, 2);
  assert.equal(o[0].h, `<span class="badge-set" aria-hidden="true">${num.h}${dd.h}</span>`);
  assert.deepEqual(j(o.map(x => x.t)), ['3 waiting', '2 desk tasks left today']);
  assert.equal(o[1].h, '');
  o = npOne([num, dot]);
  assert.deepEqual(j(o.map(x => x.h)), [num.h, ''], 'the dot says nothing more');
  assert.deepEqual(j(o.map(x => x.t)), ['3 waiting', 'new since your last visit']);
  o = npOne([live, dot]);
  assert.deepEqual(j(o.map(x => x.h)), [live.h, '']);
  assert.equal(npOne([dot]).length, 1);
  assert.equal(npOne([num])[0], num, 'one badge as it was');
  o = npOne([{ h: '<span class="badge land" aria-hidden="true">+4</span>', t: '4 land credits' }, { h: '<span class="badge" aria-hidden="true">!</span>', t: 'an expedition is back' }, num]);
  assert.equal((o[0].h.match(/class="badge[ "]/g) || []).length, 3, 'three badges in the one pill');
});

test('each row takes its group’s tint; a group the player made takes the next along; the badges come as one', () => {
  const g = load(G);
  g.navHTML({});
  assert.deepEqual(j(g.NPT.tint), { nation: 'nvt-nation', issues: 'nvt-nation', museum: 'nvt-c1', help: 'nvt-opts' });
  const b = { issues: [{ h: '<span class="badge" aria-hidden="true">3</span>', t: '3 waiting' }, { h: '<span class="badge badge-dd" aria-hidden="true">2</span>', t: '2 desk tasks left today' }] };
  const h = g.navBtn('issues', 'Edicts', b, 'issues', 'nav-btn', 'nav-');
  assert.match(h, /^<button class="nav-btn nvt-nation on"/);
  assert.match(h, /<span class="badge-set" aria-hidden="true"><span class="badge"[^>]*>3<\/span><span class="badge badge-dd"[^>]*>2<\/span><\/span><span class="u-sr">, 3 waiting<\/span><span class="u-sr">, 2 desk tasks left today<\/span><\/button>$/);
  assert.equal(b.issues.length, 2, 'the caller’s badges are left as they were');
});

test('a badge’s figure as the thunk reads it', () => {
  const { npNum } = load(G);
  assert.deepEqual(j(['3', '99+', '+4', '!', '', 'AMA OPEN'].map(npNum)), [3, 99, 4, 1, 0, 0]);
});
