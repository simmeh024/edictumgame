// Page changes on a large nation (28 Nov 2026): on a nation with 2,000 claimed hexes in a region of 76, a page change took
// 0.3-1.1 s of drawing on a laptop, more than half of it copying every Assembly member's record again for each nation's
// happenings (asmRecs). Now the members, the menu's groups (navGroups) are worked out once a pass (passGet), escaping
// text with nothing to escape returns it as it is, and the shim reports page changes to Firebase Performance
// (pageTrace, page_switch). The game's and the shim's own code runs here, cut from the files.
//   node --test test/snappy-pages.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return src.slice(a, b + to.length); };
const PASS = cut(html, 'const PASS={d:0,m:null,n:null,w:null,h:null};', 'const terrCache=new Map();');
const ASM = cut(html, 'asmRecs=function(){', '.slice();\n};');
const NAV = cut(html, 'function navGroups(){return passGet(', 'return navLayout(out).filter(g=>g.items.length);\n}');
const ESC = (html.match(/\nconst esc = v => [^\n]*/) || [''])[0];

/* the members as the server's Assembly has them, and Object.assign counted: each member copied is one call */
function assembly(n = 76) {
  const recs = [], world = {};
  for (let i = 0; i < n; i++) { const id = 'p' + i; recs.push({ id, n: { civicAt: 1, founded: i } }); if (i) world[id] = { name: 'Land ' + i, claims: [i] }; }
  const S = { uid: 'p0', nation: { name: 'Mine', claims: Array.from({ length: 2000 }, (_, i) => i) }, world, civic: { reg: 'meridian', recs } };
  const ctx = vm.createContext({ S, REG: { id: 'meridian' }, HIDN: { w: {} }, Map, copies: 0 });
  vm.runInContext('const OA=Object.assign;Object.assign=function(){copies++;return OA.apply(this,arguments);};var asmRecs;\n' + PASS + '\n' + ASM, ctx);
  return ctx;
}

test('the Assembly\'s members are copied once while a page is drawn, not once for each nation that asks', () => {
  const c = assembly(), page = () => { const seen = []; for (let i = 0; i < 76; i++) seen.push(c.asmRecs()); return seen; };
  const lists = c.passRun(page, null, []);
  assert.equal(c.copies, 76, 'every member once');
  assert.equal(lists[0].length, 76); assert.notEqual(lists[0], lists[1], 'each asker its own list');
  assert.equal(lists[0][3], lists[40][3], 'the same records within the pass');
  const r = lists[0].find(x => x.id === 'p0'), o = lists[0].find(x => x.id === 'p5');
  assert.equal(r.me, true); assert.equal(r.n.name, 'Mine'); assert.equal(r.n.claims.length, 2000); assert.equal(r.n._civicId, 'p0');
  assert.deepEqual({ ...o.n }, { name: 'Land 5', claims: [5], civicAt: 1, founded: 5, _civicId: 'p5' });
});

test('a new record during the pass, a new pass, or no pass at all: worked out again', () => {
  const c = assembly(10);
  c.passRun(() => { c.asmRecs(); c.S.world = { ...c.S.world, p3: { name: 'Renamed' } }; assert.equal(c.asmRecs().find(x => x.id === 'p3').n.name, 'Renamed'); }, null, []);
  assert.equal(c.copies, 20);
  c.passRun(() => c.asmRecs(), null, []); assert.equal(c.copies, 30);
  c.asmRecs(); c.asmRecs(); assert.equal(c.copies, 50, 'outside a pass, as before');
  c.S.civic = { reg: 'elsewhere', recs: [] }; assert.deepEqual([...c.asmRecs()], []);
});

test('the menu\'s groups are worked out once a pass, and every asker may filter its own copy', () => {
  let made = 0;
  const ctx = vm.createContext({ S: { nation: {}, world: {} }, HIDN: { w: {} }, Map, Set, Object,
    NAV: [['nation', 'Nation'], ['region', 'Region'], ['map', 'Map']], EXT_PAGES: ['museum'], NAV_LABELS: { museum: 'Museum' }, NAV_WHEN: [['war', 'War Room', () => ctx.on]], on: false,
    NAV_GROUPS: [{ k: 'you', l: 'Your nation', v: ['nation'] }, { k: 'abroad', l: 'Abroad', v: ['region', 'war', 'map'] }, { k: 'other', l: 'Other', v: [] }],
    navSoc: () => null, navLayout: g => { made++; return g; } });
  vm.runInContext(PASS + '\n' + NAV, ctx);
  const [a, b] = ctx.passRun(() => [ctx.navGroups(), ctx.navGroups()], null, []);
  assert.equal(made, 1);
  a[1].items = a[1].items.filter(([v]) => v !== 'map'); a[0].items.push(['x', 'X']);
  assert.deepEqual(JSON.parse(JSON.stringify(b.map(g => g.items.map(([v]) => v)))), [['nation'], ['region', 'map'], ['museum']]);
  ctx.navGroups(); ctx.navGroups(); assert.equal(made, 3, 'outside a pass, each time');
  /* a page with a test of its own (NAV_WHEN, the War Room #861) is in its place only while the test holds */
  ctx.on = true; assert.deepEqual(JSON.parse(JSON.stringify(ctx.navGroups()[1].items)), [['region', 'Region'], ['war', 'War Room'], ['map', 'Map']]);
});

test('escaping is the same as before, text with nothing to escape coming back as it is', () => {
  const ctx = vm.createContext({});
  vm.runInContext(ESC + "\nthis.old=v=>String(v==null?'':v).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));this.esc=esc;", ctx);
  for (const v of [null, undefined, 0, 12.5, '', 'Plain text', '<b>"Fish" & \'chips\'</b>', '&&<<>>', 'Ünïcödé — “quotes”', 'a\'b', true, { toString: () => '<x>' }])
    assert.equal(ctx.esc(v), ctx.old(v), String(v));
  assert.equal(ctx.esc('<a>'), '&lt;a&gt;'); assert.equal(ctx.esc('<a>'), '&lt;a&gt;', 'again: the test regex keeps no position');
});

test('the shim sends a page change with fixed words only, at most 30 a visit', () => {
  const sent = [], ctx = vm.createContext({ E: {}, PF: {}, perfTrace: (...a) => sent.push(a) });
  vm.runInContext(cut(shim, 'var PAGE_SIZES =', 'perfTrace(\'page_switch\', start, ms, {}, { page: page, size: PAGE_SIZES[size] ? size : \'small\' });\n  };'), ctx);
  ctx.E.pageTrace('region', 100, 420.5, 'large');
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0])), ['page_switch', 100, 420.5, {}, { page: 'region', size: 'large' }]);
  for (const [p, ms, size] of [['Region', 5], ['visit/abc123', 5], ['a'.repeat(40), 5], ['region', -1], ['region', 70000], [7, 5]]) ctx.E.pageTrace(p, 1, ms, size);
  assert.equal(sent.length, 1, 'names, ids and odd times are not sent');
  ctx.E.pageTrace('map', 1, 5, 'huge'); assert.equal(sent[1][4].size, 'small');
  for (let i = 0; i < 40; i++) ctx.E.pageTrace('nation', 1, 5, 'small');
  assert.equal(sent.length, 30);
});
