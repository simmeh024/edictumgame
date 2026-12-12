// The admin portal's Online players page, round two (game/parts/js/2026-12-12-admin-online.js, 12 Dec 2026): zebra
// rows, a click on a row opens Inspect, the header in view, a compact view, a dot for how recently each player was
// seen, columns that sort, a search box, the role and badge pills, and the online count over the last hour. Here: the
// sorting and the search, the dot, the hour's samples and the chart's line, the pills and the page as drawn. The page
// in a real portal, with the server's Founder and Club marks, is test/admin-online-e2e.mjs.
//   node --test test/admin-online.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const part = readFileSync(new URL('../game/parts/js/2026-12-12-admin-online.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../game/parts/css/2026-12-12-admin-online.css', import.meta.url), 'utf8');
const MIN = 60000, T0 = Date.parse('2026-12-12T12:00:00Z');

/* the part on its own, with what it leans on stubbed */
function load(store = new Map(), dom = {}) {
  const listeners = {};
  const ctx = vm.createContext({
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) },
    document: { addEventListener() {}, activeElement: null, hidden: false, querySelectorAll: () => [], getElementById: () => null, ...dom.document },
    window: { addEventListener: (k, f) => { listeners[k] = f; }, __edictum: {} }, location: { hash: '' , ...dom.location },
    Date, JSON, Math, String, Number, Array, Map, Set,
    NAV_LABELS: { map: 'Map', 'admin-online': 'Online players', trade: 'Board of Trade', issues: 'Edicts' }, NAV_ICONS: { map: '<svg class="i-map"></svg>', issues: '<svg class="i-ed"></svg>', region: '<svg class="i-rg"></svg>' }, HASH_VIEW: { edicts: 'issues' }, NAV_PARENT: { visit: 'region' }, ADM_NAV_HOME: new Map([['admin-online', ['admin-online', 'Online players']]]),
    findNation: id => id === 'npc-1' ? { n: { name: 'Old Harbour' } } : null,
    regName: r => ({ meridian: 'Meridian', saffron: 'Saffron Coast' }[r] || r),
    esc: v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    rolePills: id => id === 'a' ? ['<span class="staff-pill">Admin</span>'] : id === 'c' ? ['<span class="staff-pill mentor">Edictum Mentor</span>'] : [],
    SHOP_BRASS: '<svg></svg>', flagSVG: (f, l) => `<svg aria-label="${l}"></svg>`, adminTime: t => 'at ' + t,
    S: { view: 'admin-online' }, ADMX: { online: null, busy: false }, render() {},
  });
  vm.runInContext(part + '\nthis.T={AON,AON_COLS,AON_ACT,aonRows,aonAge,aonAgo,aonFresh,aonLogRead,aonLogAdd,aonNote,aonSpark,aonChart,aonMarks,admOnlineBody,aonPageName,aonWhere,aonDoingOf,aonDoing};', ctx);
  return { ...ctx.T, ctx, store, listeners };
}
const P = [
  { uid: 'a', name: 'Adminland', reg: 'saffron', pg: 'admin-online', device: 'Desktop', t: T0 - 5000, tabs: 1 },
  { uid: 'b', name: 'Bramblemark', reg: 'meridian', pg: '', device: 'Mobile', t: T0 - 2 * MIN, tabs: 2, fd: true, cl: true },
  { uid: 'c', name: 'Caldera Ríos', reg: 'meridian', pg: 'map', device: 'Desktop', t: T0 - 40000, tabs: 1 },
  { uid: 'd', name: 'abbey', reg: 'saffron', pg: 'map', device: '', t: T0 - 70000, tabs: 1 },
];
const names = rows => rows.map(p => p.name).join();

test('the rows sort by each column, both ways, a blank last and ties by name', () => {
  const { aonRows } = load();
  assert.equal(names(aonRows(P, { sort: 'name', dir: 1 }, T0)), 'abbey,Adminland,Bramblemark,Caldera Ríos', 'by name, capitals ignored');
  assert.equal(names(aonRows(P, { sort: 'name', dir: -1 }, T0)), 'Caldera Ríos,Bramblemark,Adminland,abbey');
  assert.equal(names(aonRows(P, { sort: 'seen', dir: 1 }, T0)), 'Adminland,Caldera Ríos,abbey,Bramblemark', 'seen: the most recent first');
  assert.equal(names(aonRows(P, { sort: 'seen', dir: -1 }, T0)), 'Bramblemark,abbey,Caldera Ríos,Adminland');
  assert.equal(names(aonRows(P, { sort: 'reg', dir: 1 }, T0)), 'Bramblemark,Caldera Ríos,abbey,Adminland', 'Meridian before Saffron Coast, by name within');
  assert.equal(names(aonRows(P, { sort: 'reg', dir: -1 }, T0)), 'abbey,Adminland,Bramblemark,Caldera Ríos', 'a tie keeps the names in order');
  assert.equal(names(aonRows(P, { sort: 'pg', dir: 1 }, T0)), 'abbey,Caldera Ríos,Adminland,Bramblemark', 'the page by its label; not reported goes last');
  assert.equal(names(aonRows(P, { sort: 'pg', dir: -1 }, T0)), 'Adminland,abbey,Caldera Ríos,Bramblemark', 'and last the other way too');
  assert.equal(names(aonRows(P, { sort: 'device', dir: 1 }, T0)), 'Adminland,Caldera Ríos,Bramblemark,abbey');
  assert.equal(names(aonRows(P, { sort: 'nonsense', dir: 1 }, T0)), 'abbey,Adminland,Bramblemark,Caldera Ríos', 'an unknown column sorts by name');
  assert.equal(names(aonRows(null, { sort: 'name' }, T0)), '');
});

test('the search finds a nation by its name, accents and capitals ignored, or by its whole player ID', () => {
  const { aonRows } = load();
  const q = s => names(aonRows(P, { q: s, sort: 'name', dir: 1 }, T0));
  assert.equal(q('BRAM'), 'Bramblemark');
  assert.equal(q('caldera rios'), 'Caldera Ríos');
  assert.equal(q('  ab '), 'abbey', 'spaces around it do not count');
  assert.equal(q('a'), 'abbey,Adminland,Bramblemark,Caldera Ríos');
  assert.equal(q('b'), 'abbey,Bramblemark', 'a whole ID finds its player; a single letter still searches names');
  assert.equal(q('zzz'), '');
  assert.equal(q(''), 'abbey,Adminland,Bramblemark,Caldera Ríos');
});

test('the dot: green under a minute, amber after; the age by the server clock', () => {
  const { aonAge, aonAgo, aonFresh } = load();
  assert.equal(aonAge({ t: T0 - 5000 }, T0, 0), 5000);
  assert.equal(aonAge({ t: T0 - 5000 }, T0, 20000), 25000, 'plus the time since the answer came');
  assert.equal(aonAge({ t: T0 + 900 }, T0, 0), 0, 'a report a moment after the check is now, not the future');
  assert.equal(aonFresh(59999), 'now'); assert.equal(aonFresh(60000), 'fading'); assert.equal(aonFresh(170000), 'fading');
  assert.equal(aonAgo(4000), 'just now'); assert.equal(aonAgo(42000), '42 s ago'); assert.equal(aonAgo(125000), '2 min ago');
});

test('the hour\'s samples: one per check, an hour kept, junk dropped', () => {
  const { aonLogAdd, aonLogRead, aonNote, store } = load();
  let log = aonLogAdd([], T0, 5);
  log = aonLogAdd(log, T0 + 30000, 7);
  log = aonLogAdd(log, T0 + 30000, 8);
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [[T0, 5], [T0 + 30000, 8]], 'the same check twice is one sample, the newer count');
  log = aonLogAdd(log, T0 + 61 * MIN, 9);
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [[T0 + 61 * MIN, 9]], 'older than an hour is dropped');
  let many = [];
  for (let i = 0; i < 500; i++) many = aonLogAdd(many, T0 + i * 1000, i);
  assert.equal(many.length, 400, 'at most 400 kept');
  store.set('ed.admOnline.log', '{"not":"a list"}'); assert.deepEqual([...aonLogRead()], []);
  store.set('ed.admOnline.log', JSON.stringify([[T0, 3], ['x', 1], [T0 + 1, -2], [T0 + 2]])); assert.deepEqual(JSON.parse(JSON.stringify(aonLogRead())), [[T0, 3]]);
  store.set('ed.admOnline.log', 'not json'); assert.deepEqual([...aonLogRead()], []);
  aonNote(T0, 4); aonNote(T0 + 30000, 6);
  assert.deepEqual(JSON.parse(store.get('ed.admOnline.log')), [[T0, 4], [T0 + 30000, 6]], 'kept in localStorage');
});

test('the chart\'s line breaks where the page was closed; peak, low and now', () => {
  const { aonSpark, aonChart } = load();
  const end = T0 + 60 * MIN;
  const log = [[T0 - MIN, 99], [T0 + 10 * MIN, 4], [T0 + 10.5 * MIN, 6], [T0 + 11 * MIN, 5], [T0 + 40 * MIN, 3], [T0 + 50 * MIN, 8], [T0 + 50.5 * MIN, 7]];
  const s = aonSpark(log, end, 600, 64);
  assert.equal(s.n, 6, 'a sample from before the hour is left out');
  assert.equal(s.peak[1], 8); assert.equal(s.low[1], 3); assert.equal(s.now[1], 7);
  assert.equal((s.d.match(/M/g) || []).length, 3, 'three runs: two checks apart by over 2½ minutes break the line');
  assert.match(s.d, /h3/, 'a lone check is a short tick');
  assert.equal((s.area.match(/Z/g) || []).length, 2, 'the shaded area under the two longer runs');
  assert.ok(s.d.startsWith('M100 '), 'ten minutes into the hour is a sixth of the way across: ' + s.d.slice(0, 12));
  assert.equal(aonSpark([], end, 600, 64).n, 0);
  assert.match(aonChart([[end, 3]], end), /fills in while this page is open/, 'one check is not a line yet');
  const html = aonChart(log, end);
  assert.match(html, /role="img" aria-label="Online over the last hour: 7 now, peak 8 at [^"]+, low 3\."/);
  assert.match(html, /now <b>7<\/b>/); assert.match(html, /peak <b>8<\/b>/);
});

test('the pills: the team\'s roles first, then Founder and Club', () => {
  const { aonMarks } = load();
  assert.equal(aonMarks(P[0]), '<span class="aon-mk"><span class="staff-pill">Admin</span></span>');
  assert.match(aonMarks(P[1]), /^<span class="aon-mk"><span class="founder-pill aon-fd"[^>]*><svg><\/svg>Founder<\/span><span class="cb-club"[^>]*>Club<\/span><\/span>$/);
  assert.equal(aonMarks(P[3]), '', 'nothing to show: no empty box');
});

test('the page: sortable headers, zebra rows, the search\'s count, compact, the chart after two checks', () => {
  const T = load(), { ctx, AON } = T;
  ctx.ADMX.online = { at: T0, players: P };
  let html = T.admOnlineBody();
  assert.match(html, /<table class="tbl adm-otbl">/);
  assert.deepEqual([...html.matchAll(/<th class="aon-th-(\w+)"( aria-sort="(\w+)")?/g)].map(m => m[1] + ':' + (m[3] || '')), ['flag:', 'name:ascending', 'seen:none', 'reg:none', 'pg:none', 'doing:none', 'device:none']);
  assert.equal((html.match(/<tr class="aon-r"/g) || []).length, 4);
  assert.match(html, /4 online · checked at /);
  assert.match(html, /data-uid="b"[\s\S]*?<span class="aon-dot fading"[^>]*><\/span>2 min ago/, 'Bramblemark drifting off');
  assert.match(html, /data-uid="a"[\s\S]*?<span class="aon-dot now"[^>]*><\/span>just now/);
  assert.match(html, /data-uid="b"[\s\S]*?<td class="aon-where"><span class="hint">Not reported<\/span><\/td><td class="aon-doing"><span class="hint">Not reported<\/span>[\s\S]*?2 tabs/, 'an older game reports neither');
  assert.match(html, /fills in while this page is open/, 'one check so far');
  assert.equal(T.aonLogRead().length, 1);
  T.admOnlineBody();
  assert.equal(T.aonLogRead().length, 1, 'drawing again is not another check');
  ctx.ADMX.online = { at: T0 + 30000, players: P.slice(1) };
  html = T.admOnlineBody();
  assert.match(html, /<svg class="aon-svg"/, 'two checks draw the line');
  assert.match(html, /3 now, peak 4/);
  AON.q = 'cal'; AON.compact = true; AON.sort = 'seen'; AON.dir = -1;
  html = T.admOnlineBody();
  assert.match(html, /3 online · <b>1<\/b> match for “cal”/);
  assert.match(html, /adm-otbl aon-compact/);
  assert.match(html, /aria-sort="descending"><button type="button" class="aon-sort on" data-act="aon-sort" data-k="seen">Seen/);
  assert.match(html, /value="cal"/);
  AON.q = 'CALDE'; html = T.admOnlineBody();
  assert.match(html, /<b>1<\/b> match for “CALDE”/, "capitals in the search are ignored too");
  AON.q = 'zz'; html = T.admOnlineBody();
  assert.match(html, /No nation online matches “zz”/); assert.match(html, /data-act="aon-clear"/); assert.doesNotMatch(html, /<table/);
  AON.q = ''; ctx.ADMX.online = { at: T0 + 60000, players: [] };
  assert.match(T.admOnlineBody(), /Nobody is online right now/);
  ctx.ADMX.online = null;
  assert.doesNotMatch(T.admOnlineBody(), /aon-chart|<table/, 'nothing drawn before the first answer');
});

test('where they are: the page with its icon, the tab within it, or the nation visited', () => {
  const { aonWhere } = load();
  assert.equal(aonWhere({ pg: '' }), '<span class="hint">Not reported</span>');
  assert.equal(aonWhere({ pg: 'map' }), '<span class="aon-pg"><span class="aon-pg-i" aria-hidden="true"><svg class="i-map"></svg></span><span class="aon-pg-t"><b>Map</b></span></span>');
  assert.match(aonWhere({ pg: 'edicts' }), /<svg class="i-ed"><\/svg><\/span><span class="aon-pg-t"><b>Edicts<\/b>/, 'the address\'s edicts is the view issues, with its icon');
  assert.match(aonWhere({ pg: 'trade', ps: 'deals' }), /<b>Board of Trade<\/b> <span class="aon-pg-s">› Deals<\/span>/);
  assert.match(aonWhere({ pg: 'nation', ps: 'gold-rush' }), /<b>Nation<\/b> <span class="aon-pg-s">› Gold rush<\/span>/, 'a page without a label, and a tab, in words');
  assert.match(aonWhere({ pg: 'visit', pv: 'u2', vn: 'Caldera <Ríos>' }), /<b>Visiting<\/b> <span class="aon-pg-s">Caldera &lt;Ríos&gt;<\/span>/, 'the server\'s name, escaped');
  assert.match(aonWhere({ pg: 'admin-online' }), /<b>Online players<\/b>/, 'an admin page by the admin menu\'s name');
  assert.match(aonWhere({ pg: 'visit', pv: 'u2', vn: 'X' }), /<svg class="i-rg">/, 'a visit wears the Region page\'s icon');
  assert.match(aonWhere({ pg: 'visit', pv: 'npc-1' }), /<b>Visiting<\/b> <span class="aon-pg-s">Old Harbour<\/span>/, 'a computer nation by the admin\'s own game');
  assert.match(aonWhere({ pg: 'visit', pv: 'gone' }), /<b>Visiting<\/b> <span class="aon-pg-s">a nation<\/span>/);
});

test('what they are doing: typing, a dialog, active, idle, in the background; not reported by older games', () => {
  const { aonDoingOf, aonRows } = load();
  const txt = p => aonDoingOf(p).h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(txt({}), 'Not reported');
  assert.equal(txt({ ix: 5 }), 'Active');
  assert.equal(txt({ ix: 119 }), 'Active');
  assert.equal(txt({ ix: 120 }), 'Idle 2 min');
  assert.equal(txt({ ix: 900, dl: 'Flag Studio' }), 'Idle 15 min In “Flag Studio”');
  assert.equal(txt({ ix: 3, ty: true }), '✎ Typing');
  assert.equal(txt({ ix: 3, ty: true, dl: 'Write a letter' }), '✎ Typing In “Write a letter”');
  assert.equal(txt({ ix: 3, bg: true }), 'Tab in the background');
  assert.match(aonDoingOf({ ix: 1, dl: '<b>x</b>' }).h, /In “&lt;b&gt;x&lt;\/b&gt;”/, 'a dialog\'s title is escaped');
  const P2 = [{ uid: 'n', name: 'Nought' }, { uid: 'i', name: 'Idler', ix: 600 }, { uid: 'j', name: 'Idlest', ix: 1200 }, { uid: 'b', name: 'Behind', ix: 1, bg: true },
    { uid: 'a', name: 'Active', ix: 30 }, { uid: 'z', name: 'Zippy', ix: 2 }, { uid: 'd', name: 'Dialog', ix: 40, dl: 'Customise' }, { uid: 't', name: 'Typist', ix: 1, ty: true }];
  assert.equal(names(aonRows(P2, { sort: 'doing', dir: 1 }, T0)), 'Typist,Dialog,Zippy,Active,Idler,Idlest,Behind,Nought', 'the busiest first; among the active, the most recent input first');
  assert.equal(names(aonRows(P2, { sort: 'doing', dir: -1 }, T0)), 'Nought,Behind,Idlest,Idler,Active,Zippy,Dialog,Typist');
});

test('the tab reports what it is doing: the tab, the visit, typing only after a key, the dialog, idle, hidden', () => {
  const el = (tag, at, more = {}) => ({ tagName: tag, hidden: false, open: tag === 'DIALOG', getAttribute: k => at[k] ?? null, hasAttribute: k => k in at, getClientRects: () => [1], querySelector: () => null, ...more });
  const box = { tagName: 'TEXTAREA' }, dialog = el('DIV', { role: 'dialog', 'aria-labelledby': 'dlg-h' });
  const hiddenDialog = el('DIV', { role: 'dialog', 'aria-label': 'Old' }, { hidden: true, getClientRects: () => [] });
  const shut = el('DIALOG', { 'aria-label': 'Shut' }, { open: false });
  const menu = el('DIALOG', { role: 'complementary', 'aria-label': 'Admin navigation' });
  const T = load(new Map(), { document: { activeElement: box, querySelectorAll: () => [hiddenDialog, dialog, shut, menu], getElementById: id => id === 'dlg-h' ? { textContent: '  Flag\n  Studio ' } : null }, location: { hash: '#trade/deals' } });
  const now = T.AON_ACT.t + 45000;
  let d = T.aonDoing(now);
  assert.deepEqual({ ...d }, { ps: 'deals', pv: '', ty: false, dl: 'Flag Studio', ix: 45, bg: false }, 'a text box in focus is not typing until a key is pressed');
  assert.equal(typeof T.ctx.window.__edictum.doing, 'function', 'src/shim.js finds it on window.__edictum');
  T.listeners.keydown(); d = T.aonDoing(Date.now() + 1000);
  assert.equal(d.ty, true, 'a key pressed in the box: typing'); assert.equal(d.ix, 1);
  assert.equal(T.aonDoing(Date.now() + 31000).ty, false, 'thirty seconds after the last key, no longer');
  T.ctx.location.hash = '#visit/AbC123_-x'; assert.deepEqual([T.aonDoing().ps, T.aonDoing().pv], ['', 'AbC123_-x'], 'a visit names the nation, its ID as it is');
  T.ctx.location.hash = '#admin-players/AbCdEf123'; assert.equal(T.aonDoing().ps, '', 'an ID is not a tab');
  T.ctx.location.hash = '#nation'; assert.equal(T.aonDoing().ps, '');
  T.ctx.document.querySelectorAll = () => [menu, shut]; assert.equal(T.aonDoing().dl, '', 'the admin menu beside the page is no dialog, nor a shut one');
  T.ctx.document.querySelectorAll = () => [menu, el('DIALOG', {}, { querySelector: () => ({ textContent: 'Rename the city' }) })];
  assert.equal(T.aonDoing().dl, 'Rename the city', 'an open <dialog> by its heading');
  T.ctx.document.querySelectorAll = () => [el('DIV', { role: 'dialog' })]; assert.equal(T.aonDoing().dl, 'a dialog', 'one without a title');
  T.ctx.document.querySelectorAll = () => []; assert.equal(T.aonDoing().dl, '', 'no dialog');
  T.ctx.document.hidden = true; assert.equal(T.aonDoing().bg, true);
});

test('the portal draws the page from here; the stripes, the header and the chart are styled', () => {
  const game = gameSource();
  assert.match(game, /if\(v==='admin-online'\)body=admOnlineBody\(\);/);
  assert.doesNotMatch(game, /const page=pg=>!pg\?'<span class="hint">Not reported<\/span>'/, 'the old table is gone');
  assert.match(game, /function admOnlineBody\(\)/);
  assert.match(game, /mtrRepaint\(\[[^\]]*'admin-online'/, 'the mentor pills come in when the mentor list does');
  assert.match(css, /\.adm-otbl tbody tr:nth-child\(even\) td\{background:/, 'zebra stripes');
  assert.match(css, /\.adm-otbl thead th\{position:sticky;top:0/, 'the header stays in view');
  assert.match(css, /\.aon-wrap\{max-height:/, 'inside its own scrolling box');
  assert.match(css, /\.adm-otbl\.aon-compact td\{/);
});

test('the server sends the Founder and Club marks, read once in ten minutes', () => {
  const src = readFileSync(new URL('../functions/admin.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('async function onlinePlayers('), src.indexOf('async function audit('));
  assert.match(fn, /db\.doc\('shop\/' \+ u\)\), \{ fieldMask: \['owns\.founder', 'vip\.until'\] \}/, 'only the two fields');
  assert.match(fn, /now - m\.at > MARKS_MS/, 'only players not read lately');
  assert.match(fn, /\.\.\.\(m\.fd \? \{ fd: true \} : \{\}\), \.\.\.\(m\.until > now \? \{ cl: true \} : \{\}\)/, 'Club only while paid up');
  assert.match(src, /const MARKS_MS = 10 \* 60000;/);
  assert.match(fn, /seen\.map\(u => db\.doc\('nations\/' \+ u\)\), \{ fieldMask: \['name'\] \}/, 'a visited nation\'s name, nothing more');
  for (const k of ['ps', 'pv', 'vn', 'ty', 'dl', 'ix', 'bg']) assert.match(fn, new RegExp(`\\{ ${k}(: [^}]+)? \\}`), k + ' is passed on');
  const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
  assert.match(shim, /dg = typeof E\.doing === 'function' \? E\.doing\(\) : null/, 'the report carries it');
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(rules, /'pg', 'ho', 'ps', 'pv', 'ty', 'dl', 'ix', 'bg'\]\)/, 'and the rules let it');
});
