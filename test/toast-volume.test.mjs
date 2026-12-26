// How many pop-ups (25 December 2026): Settings › Notifications › How many pop-ups, and Automatic, which shows fewer as a
// nation grows. The game's own toast engine (the queue, toast, the quieter notices) runs here with the volume part
// (game/parts/js/2026-12-25-toast-volume.js) on top, over a stand-in page. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const PART = readFileSync(new URL('../game/parts/js/2026-12-25-toast-volume.js', import.meta.url), 'utf8');
const src = gameSource();
const cut = (a, b) => { const s = src.indexOf(a), e = src.indexOf(b, s); assert.ok(s > 0 && e > s, 'section ' + a); return src.slice(s, e); };
const ENGINE = cut('const TOASTQ=', '/* The bell:') + '\n' + cut('function toast(msg){', '/* the address shows');
const QUIET = cut("const NTF_KEY='statehood.notif';", '/* the bell: muted kinds are left out');

/* the game's own way of writing a population, so the card is read as a player reads it */
const FMT = /\nfunction fmtPop\([\s\S]*?\n(?=(?:function|const|let|\/\*) ?)/.exec(src)[0];

function game({ notif, pop = 6, founded = 0, lang = 'en', obs = null } = {}) {
  const store = new Map(notif ? [['statehood.notif', JSON.stringify(notif)]] : []);
  const el = { hidden: true, innerHTML: '', matches: () => false, contains: () => false, classList: { remove() {}, toggle() {} } };
  const ctx = vm.createContext({ console, queueMicrotask, OBS: obs, S: { nation: { name: 'Bigland', pop, founded } }, SGX: { tw: null },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { getElementById: () => el, activeElement: null }, setTimeout: () => 1, clearTimeout: () => {},
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), esc: s => String(s), num0: v => +v || 0, rewardLinksHTML: () => '',
    uiLang: () => lang,
    SG_SCOPE: {}, SG_WORDS: {}, UX_SETTINGS: [], UI_D: {}, window: { EDICTUM_PROBE: () => {} } });
  vm.runInContext(`${ENGINE}\n${QUIET}
    ${FMT}
    function commit(n){S.nation=n;}
    function ngCard(){return '<section id="set-ntf-grid"></section>';}
    function sgDefaults(k){return k==='notif'?[{k:'click',sel:'#ntf-rw-auto'}]:[];}
    ${PART}
    this.api={toast:m=>toast(m),toastNews:m=>toastNews(m),toastFirst:m=>toastFirst(m),commit:n=>commit(n),TOASTQ,NTF,tvClass,tvLevel,tvAuto,tvCard,ngCard,sgDefaults,TV_SAY};`, ctx);
  const g = ctx.api, all = () => [g.TOASTQ.cur, ...g.TOASTQ.q].filter(Boolean).map(x => x.m);
  /* one message by itself: does it show? */
  g.shows = (m, how = 'toast') => { g.TOASTQ.cur = null; g.TOASTQ.q = []; g[how](m); return all().length > 0; };
  g.order = m => { g.commit({ ...ctx.S.nation }); g.toast(m); };
  g.all = all; g.el = el; g.ctx = ctx;
  return g;
}
const tick = () => new Promise(r => setImmediate(r));
const SMALL = ['Milestone: 100 million people, Superpower. Unlocked: the Lunar Base.', 'Completed: Farm in Ostra and Mine in Vell.', 'Desk task done: seal an edict. +5 timber.',
  'The Library in Ostra reaches economy level 4: your economy +2% from it.', 'The walls of Vell reach level 3.', 'The Farm in Ostra is now an Estate, tier II: more food. Its five upgrades start again.',
  'The Mine in Vell gains its second upgrade, 2 of 5.', 'While you were away, the crews finished 12 works: a, b, c and more.', 'Warehouse tier 3 completed in Ostra: +50 storage per resource.'];

test('without a choice the volume goes by population, at the Superpower and World Power milestones', () => {
  const at = p => game({ pop: p }).tvLevel();
  assert.deepEqual([0, 6, 99.9, 100, 999, 1000, 250000].map(at), ['all', 'all', 'all', 'few', 'few', 'min', 'min']);
  const miles = [...src.matchAll(/\{p:(\d+),t:'(Superpower|World Power)'/g)].map(m => m[2] + ' ' + m[1]);
  assert.deepEqual(miles, ['Superpower 100', 'World Power 1000'], 'the words on the card match the milestones');
  assert.equal(game({ pop: 5000, obs: { id: 'x' } }).tvLevel(), 'all', 'an observer has no nation of its own');
});

test('a choice beats the size, both ways, and a stored word that means nothing is Automatic', () => {
  assert.equal(game({ pop: 5000, notif: { vol: 'all' } }).tvLevel(), 'all');
  assert.equal(game({ pop: 6, notif: { vol: 'off' } }).tvLevel(), 'off');
  assert.equal(game({ pop: 100, notif: { vol: 'loud' } }).tvLevel(), 'few');
  assert.equal(game({ pop: 100, notif: { rw: 'off' } }).NTF.rw, 'off', 'older choices are kept');
});

test('all: everything shows, as before', () => {
  const g = game({ notif: { vol: 'all' }, founded: 0 });
  for (const m of SMALL) assert.ok(g.shows(m), m);
  assert.ok(g.shows({ m: 'Achievement earned: Builder.', links: [{ kind: 'achievement', id: 'a' }] }));
  g.TOASTQ.cur = null; g.TOASTQ.q = [];
  g.order('Work has started on a Farm in Ostra.'); g.order('Work has started on a Mine in Vell.');
  assert.equal(g.all().length, 2, 'both orders are confirmed');
});

test('fewer: routine news stays in the bell, however it is raised', () => {
  const g = game({ notif: { vol: 'few' } });
  for (const m of SMALL) { assert.ok(!g.shows(m), m); assert.ok(!g.shows(m, 'toastNews'), 'from a save: ' + m); }
  assert.ok(!g.shows({ m: 'A land credit has arrived. Bigland has 1 to spend.', k: 'land', go: { v: 'map', l: 'Open the map' } }));
  assert.ok(!g.shows({ m: 'Achievement earned: Builder.', links: [{ kind: 'achievement', id: 'a' }] }));
  assert.ok(!g.shows('Step done: seal an edict. +1 land credit.'));
});

test('fewer: of several orders in a row only the newest is confirmed, and it does not push out anything else', async () => {
  const g = game({ notif: { vol: 'few' } });
  g.toast('Request sent to The Pact.');
  for (let i = 1; i <= 8; i++) g.order(`Work has started on farm ${i}.`);
  assert.deepEqual([...g.all()], ['Request sent to The Pact.', 'Work has started on farm 8.']);
  await tick();
  const h = game({ notif: { vol: 'few' } });
  h.order('Work has started on farm 1.'); h.order('Work has started on farm 2.');
  assert.deepEqual([...h.all()], ['Work has started on farm 2.']); assert.match(h.el.innerHTML, /farm 2/, 'on screen at once');
});

test('very few: orders carried out are not confirmed; news, letters and answers still show', async () => {
  const g = game({ notif: { vol: 'min' } });
  g.order('Work has started on a Farm in Ostra.'); assert.deepEqual([...g.all()], []);
  await tick();
  assert.ok(g.shows('Request sent to The Pact.'), 'after the save’s own moment an answer is an answer again');
  assert.ok(g.shows('The war with Vell has ended quietly.', 'toastNews'));
  assert.ok(g.shows({ m: 'A letter from Vell.', links: [{ kind: 'letter', id: 'u1' }] }));
  assert.ok(g.shows({ m: 'Reminder: the vote, in an hour.', k: 'alm' }));
});

test('muted: no news and no confirmations', () => {
  const g = game({ notif: { vol: 'off', rw: 'on' } });
  for (const m of SMALL) assert.ok(!g.shows(m), m);
  assert.ok(!g.shows('The war with Vell has ended quietly.', 'toastNews'));
  assert.ok(!g.shows({ m: 'A letter from Vell.', links: [{ kind: 'letter', id: 'u1' }] }));
  assert.ok(!g.shows({ m: 'System · To every region: hello', k: 'cast' }));
  assert.ok(!g.shows({ m: 'Achievement earned: Builder.', links: [{ kind: 'achievement', id: 'a' }] }), 'also when rewards are set to Always');
  g.TOASTQ.cur = null; g.TOASTQ.q = []; g.order('War declared on Vell.'); assert.deepEqual([...g.all()], []);
});

test('at every level: a refusal, a failure (also right after a save or among the news) and Undo', () => {
  for (const vol of ['all', 'few', 'min', 'off']) {
    const g = game({ notif: { vol } }), clear = () => { g.TOASTQ.cur = null; g.TOASTQ.q = []; };
    assert.ok(g.shows('Your pacifist constitution forbids declaring war.'), vol);
    assert.ok(g.shows('Locked. Reach 50 million people.'), vol);
    assert.ok(g.shows('That change could not reach the region. It is saved in this browser.'), vol);
    assert.ok(g.shows('You need 40 iron to give, and have less.', 'toastNews'), vol);
    assert.ok(g.shows({ m: 'Clock: 14:05.', act: { a: 'sg-undo', l: 'Undo' } }), vol);
    assert.ok(g.shows('Bigland is no longer saved: it was dissolved on another device.', 'toastFirst'), vol);
    clear(); g.order('3 upgrades ordered. 2 could not: the queue is full.'); assert.equal(g.all().length, 1, vol);
    clear(); g.order('Vell held the line. Your attack was repelled.'); assert.equal(g.all().length, 1, vol);
    clear(); g.order({ m: 'Claimed 4 hexes.', act: { a: 'pick-undo', l: 'Undo' } }); assert.equal(g.all().length, 1, vol);
  }
});

test('achievements set to Always show at fewer and very few too', () => {
  const m = { m: 'Achievement earned: Builder.', links: [{ kind: 'achievement', id: 'a' }] };
  for (const vol of ['few', 'min']) { assert.ok(game({ notif: { vol, rw: 'on' } }).shows(m), vol); assert.ok(!game({ notif: { vol } }).shows(m), vol); }
  assert.ok(!game({ notif: { vol: 'few', rw: 'on' } }).shows(SMALL[1]), 'finished works are not achievements');
});

test('a hidden letter still plays its sound, and a hidden order does not stand in for Settings’ own Undo', () => {
  const g = game({ notif: { vol: 'off' } }), w = g.ctx.SGX.tw = { hit: false };
  g.order('Work has started on a Farm in Ostra.'); assert.equal(w.hit, false);
  g.toast({ m: 'A letter from Vell.', links: [{ kind: 'letter', id: 'u1' }] }); assert.equal(w.hit, true);
});

test('Settings: the card comes first, marks the choice, says what Automatic does now, and Reset puts it back', () => {
  const g = game({ pop: 1200 }), n = g.ctx.S.nation, h = g.ngCard(n);
  assert.ok(h.indexOf('id="set-notif-vol"') < h.indexOf('id="set-ntf-grid"'));
  assert.match(h, /id="ntf-vol-auto" class="seg-b on"[^>]*aria-pressed="true"/); assert.equal((h.match(/aria-pressed="true"/g) || []).length, 1);
  const now = p => game({ pop: p }).tvCard({ name: 'Bigland', pop: p }).match(/ntf-vol-now">([^<]*)/)[1];
  assert.match(now(1499.9999996643518), /^Bigland has 1\.50? billion people, so right now: very few\.$/, 'a population as it is stored, between two saves');
  assert.match(now(150), /^Bigland has 150(\.0)? million people, so right now: fewer\.$/);
  assert.ok(!/id="ntf-vol-now"/.test(game({ notif: { vol: 'off' } }).tvCard(n)), 'only Automatic has a now');
  assert.ok(g.sgDefaults('notif').some(x => x.sel === '#ntf-vol-auto')); assert.equal(g.sgDefaults('map').length, 0);
  assert.equal(g.ctx.SG_SCOPE['set-notif-vol'], 'dev'); assert.ok(g.ctx.UX_SETTINGS.some(x => x.target === '#set-notif-vol' && /toast/.test(x.words) && /mute/.test(x.words)));
});

test('the card’s words are there in French and Spanish', () => {
  for (const lang of ['fr', 'es']) {
    const g = game({ lang, pop: 1200 }), D = g.ctx.UI_D;
    for (const k of ['How many pop-ups', 'Show pop-ups', 'Fewer', 'Very few', 'Muted', ...Object.values(g.TV_SAY)]) assert.ok(D[k] && D[k] !== k, lang + ': ' + k);
    assert.ok(!/people/.test(g.tvCard(g.ctx.S.nation).match(/ntf-vol-now">([^<]*)/)[1]), lang);
  }
});
