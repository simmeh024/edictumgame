// Start-up truth (Operation Initium Maxima, idea 8; game/parts/js/1225-start-up-truth.js): until connect has read the
// saved nation, the figures only the server settles are dimmed (html.ed-syncing), the side bar says Syncing, and the
// menu and staff pill keep what the last visit showed, so nothing pops in. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const part = readFileSync(new URL('../game/parts/js/1225-start-up-truth.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../game/parts/css/0160-start-up-truth.css', import.meta.url), 'utf8');
const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const game = gameSource();

function page({ local = true, uid = 'u1', keep = null, obs = false, nav = [['home', 'Home', [['nation', 'Nation'], ['issues', 'Issues']]]], pills = '' } = {}) {
  const store = new Map(), timers = [], events = [], cls = new Set(), html = { dataset: {}, classList: { toggle: (c, on) => on ? cls.add(c) : cls.delete(c) } };
  if (local) store.set('statehood.nation.v1', '{}');
  if (uid) store.set('edictum.uid', uid);
  if (keep) store.set('edictum.navKeep', JSON.stringify(keep));
  let renders = 0, now = 1000;
  const c = vm.createContext({
    LS_SUF: '', LS_KEY: 'statehood.nation.v1', OBS: obs, PV: false, NAVP: { raw: 0 }, S: { mode: 'local', uid: '', isOwner: false, isMod: false, isAmb: false },
    window: { claude: { use() {} }, __edictum: {}, dispatchEvent: e => events.push(e.detail) }, document: { documentElement: html },
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) },
    performance: { now: () => now }, Date: { now: () => now }, setTimeout: (f, ms) => timers.push({ f, at: now + ms }), CustomEvent: class { constructor(t, o) { this.detail = o.detail; } },
    isMentorId: () => false, myId: () => 'u1', quietRender: () => { renders++; }, JSON, Array, String, Set, Map,
    /* the land credits while the region loads (test/land-at-start.test.mjs) wrap it here */
    landCredits: () => 0,
    navGroups: () => JSON.parse(JSON.stringify(nav)).map(([k, l, items]) => ({ k, l, items })),
    shell: () => `<aside><div class="side-who"><button class="side-nation">The Land</button>${pills}</div></aside>`,
    start: () => 'started'
  });
  vm.runInContext(part, c);
  const run = ms => { now += ms; for (const t of timers.splice(0).sort((a, b) => a.at - b.at)) if (t.at <= now) t.f(); else timers.push(t); };
  return { c, cls, html, events, store, run, renders: () => renders, set nav(v) { nav = v; }, set pills(v) { pills = v; } };
}
const ids = g => g.map(x => x.k + ':' + x.items.map(i => i[0]).join(','));

test('painted from this browser\'s copy, the figures are dimmed until connect has read the saved nation', () => {
  const P = page();
  assert.equal(P.c.start(), 'started');
  assert.equal(P.c.BOOT.st, 'local'); assert.ok(P.cls.has('ed-syncing')); assert.equal(P.html.dataset.boot, 'local');
  assert.equal(P.c.window.__edictum.boot, 'local');
  P.run(1200); P.c.bootDone('ready');
  assert.equal(P.c.BOOT.st, 'ready'); assert.ok(!P.cls.has('ed-syncing'));
  assert.equal(P.c.window.__edictum.bootMs, 1200, 'how long the figures were dimmed');
  assert.deepEqual(P.events, ['local', 'ready']);
  P.c.bootDone('none'); assert.equal(P.c.BOOT.st, 'ready', 'settled once');
});

test('no copy here, observing, or no answer for 15 seconds: the figures are drawn plainly', () => {
  for (const o of [{ local: false }, { uid: '' }, { uid: '-' }, { obs: true }]) { const P = page(o); P.c.start(); assert.equal(P.c.BOOT.st, 'none', JSON.stringify(o)); assert.ok(!P.cls.has('ed-syncing')); }
  const P = page(); P.c.start(); P.run(14999); assert.equal(P.c.BOOT.st, 'local');
  P.run(2); assert.equal(P.c.BOOT.st, 'late'); assert.ok(!P.cls.has('ed-syncing'));
  P.c.bootDone('ready'); assert.equal(P.c.BOOT.st, 'ready', 'a late answer still settles it');
  const Q = page(); Q.c.start(); Q.c.bootDone('none'); assert.equal(Q.c.BOOT.st, 'none', 'connect gave up: browser-only');
});

test('the menu keeps the pages the last visit showed, in their places, until the roles have had time to arrive', () => {
  const keep = { u: 'u1', p: 'mod', g: [['home', 'Home', [['nation', 'Nation'], ['council', 'Council'], ['issues', 'Issues']]], ['staff', 'Staff', [['mentors', 'Mentor Desk']]]] };
  const P = page({ keep }); P.c.start();
  assert.deepEqual(ids(P.c.navGroups()), ['home:nation,council,issues', 'staff:mentors']);
  assert.match(P.c.shell(), /side-nation">The Land<\/button><a class="adm-pill mod"[^>]*>Mod<\/a><\/div>/, 'the staff pill too');
  P.c.bootDone('ready');
  assert.deepEqual(ids(P.c.navGroups()), ['home:nation,council,issues', 'staff:mentors'], 'still held just after the read');
  P.run(8100);
  assert.equal(P.renders(), 1, 'redrawn once the hold ends');
  assert.deepEqual(ids(P.c.navGroups()), ['home:nation,issues'], 'then the menu is the account\'s own');
  assert.doesNotMatch(P.c.shell(), /adm-pill/);
  /* another account's kept menu is not used */
  const Q = page({ keep: { ...keep, u: 'u2' } }); Q.c.start();
  assert.deepEqual(ids(Q.c.navGroups()), ['home:nation,issues']);
  /* connect gave up (browser-only): the kept pages go at once */
  const B = page({ keep }); B.c.start(); B.c.bootDone('none');
  assert.deepEqual(ids(B.c.navGroups()), ['home:nation,issues']);
});

test('once settled, the menu is kept again whenever it changes, with the staff pill', () => {
  const P = page(); P.c.start(); P.c.S.uid = 'u1'; P.c.S.mode = 'world'; P.c.bootDone('ready');
  P.c.navGroups();
  assert.deepEqual(JSON.parse(P.store.get('edictum.navKeep')), { u: 'u1', p: '', g: [['home', 'Home', [['nation', 'Nation'], ['issues', 'Issues']]]] });
  P.store.delete('edictum.navKeep'); P.c.navGroups(); assert.equal(P.store.has('edictum.navKeep'), false, 'written only on a change');
  P.c.S.isOwner = true; P.c.navGroups(); assert.equal(JSON.parse(P.store.get('edictum.navKeep')).p, 'adm');
  P.c.NAVP.raw = 1; P.store.delete('edictum.navKeep'); P.nav = [['all', 'All', [['x', 'X']]]]; P.c.navGroups(); assert.equal(P.store.has('edictum.navKeep'), false, 'the unfiltered list (Navigation settings) is not the menu');
});

test('a pill already drawn is left alone', () => {
  const P = page({ keep: { u: 'u1', p: 'adm', g: [] }, pills: '<a class="adm-pill mentor">Mentor</a>' }); P.c.start();
  assert.equal((P.c.shell().match(/adm-pill/g) || []).length, 1);
});

test('the figures dimmed, the status, and connect\'s two hooks', () => {
  for (const sel of ['.badge', '.bell-n', '.lc-v', '[data-live="pop"]', '[data-live="stk3"]', '.factbook dd', '.gv-figs .fig-v', '.nav-dot', '.tab-dot']) assert.ok(css.includes(sel), sel);
  assert.match(css, /html\.ed-syncing :is\([^)]*\)\{opacity:\.42\}/);
  assert.match(shim, /if \(state === 'saving' && \(E\.boot === 'local' \|\| E\.boot === 'late'\)\) state = 'syncing';/);
  assert.match(shim, /syncing: 'Syncing'/);
  assert.match(game, /const quit=\(\)=>\{ownWaitEnd\(\);bootDone\('none'\);/);
  assert.match(game, /\*\/bootDone\('ready'\);\n {2}S\.ownIn=true;/);
  /* the menu wrapper goes on as the game starts, round every part's own (the page's last line calls start) */
  assert.match(part, /start=\(f=>function\(\)\{bootNavWrap\(\);bootBegin\(\);/);
  assert.ok(game.indexOf('start=(f=>function(){bootNavWrap();') < game.indexOf('\nif(hot&&typeof hot.snapshot==='), 'ahead of the script\'s last section (map-speed)');
});
