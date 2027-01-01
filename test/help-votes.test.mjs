// "Was this useful?" under each topic of How to play, and the guide searches that found nothing
// (game/parts/js/2027-01-09-help-votes.js): the player's side with stand-ins for the page and the database, what the admins'
// tab counts, and the record's place in the rules, the deletion of an account and the privacy notices.
//   node --test test/help-votes.test.mjs          (the rules themselves: npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { lazySplit } from '../scripts/lazy-split.mjs';
import { buildSource } from '../scripts/lazy-default.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const part = read('game/parts/js/2027-01-09-help-votes.js'), section = n => part.split(`/*@lazy ${n}*/`)[1].split('/*@lazy-end*/')[0];
const KEY = 'edictum.help.use', T0 = 1.8e12, plain = x => JSON.parse(JSON.stringify(x));
const tick = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

/* a browser: its storage, its clock, the record on the server. open() is a page in it (another tab, or the next visit) */
function browser({ store = {}, doc = null } = {}) {
  const B = { now: T0, store, doc, writes: [], reads: 0, refuse: false, full: false };
  B.open = (o = {}) => {
    const timers = new Map(), on = {}; let id = 0;
    const S = { mode: 'world', uid: 'u1', banned: null, ...o.S };
    S.db = 'db' in o ? o.db : { doc: path => ({
      get: async () => { B.reads++; assert.equal(path, 'helpUse/' + S.uid); return { exists: !!B.doc, data: () => plain(B.doc) }; },
      set: async d => { if (B.refuse) throw new Error('permission-denied'); B.doc = plain(d); B.writes.push({ at: B.now, ...plain(d) }); } }) };
    const ctx = vm.createContext({ S, OBS: o.OBS || '', PV: o.PV || null, FR_IN: !!o.FR_IN, console, navigator: { onLine: o.onLine !== false }, Date: { now: () => B.now },
      localStorage: { getItem: k => k in B.store ? B.store[k] : null, setItem: (k, v) => { if (B.full) throw new Error('quota'); B.store[k] = String(v); } },
      setTimeout: (f, ms) => { timers.set(++id, { f, at: B.now + ms }); return id; }, clearTimeout: i => timers.delete(i),
      document: { hidden: false, addEventListener: (k, f) => { on[k] = f; } }, window: { addEventListener: (k, f) => { on[k] = f; } } });
    vm.runInContext(section('help') + ';this.H={hvoOn,hvoOf,hvoSet,hvoMiss,hvoFlush,hvoClean,hvoAdd,HVO};', ctx);
    /* time passes: what is due runs in its order, and the promises with it */
    const wait = async ms => { const end = B.now + ms; for (;;) { const n = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!n) break; timers.delete(n[0]); B.now = Math.max(B.now, n[1].at); n[1].f(); await tick(); } B.now = end; await tick(); };
    return { ...ctx.H, S, ctx, on, wait, timers, kept: () => JSON.parse(B.store[KEY] || 'null') };
  };
  return B;
}

test('a vote shows and is kept at once, changes sides, and is taken back by the same answer', () => {
  const B = browser(), P = B.open();
  assert.equal(P.hvoOf('land'), 0);
  assert.equal(P.hvoSet('land', 1), 1); assert.equal(P.hvoOf('land'), 1); assert.equal(P.kept().v.land, 1, 'on this device at once');
  assert.equal(P.hvoSet('land', -1), -1); assert.equal(P.hvoOf('land'), -1);
  assert.equal(P.hvoSet('land', -1), 0); assert.equal(P.hvoOf('land'), 0); assert.equal('land' in P.kept().v, false);
  for (const [k, v] of [['Land!', 1], ['land', 2], ['land', 'yes'], ['x'.repeat(41), 1], ['', 1]]) assert.equal(P.hvoSet(k, v), 0, k + ' ' + v);
  P.hvoSet('war', 1); assert.equal(B.open().hvoOf('war'), 1, 'the next visit knows it');
  assert.equal(B.open({ S: { uid: 'u2' } }).hvoOf('war'), 0, 'another account on this device does not');
  assert.equal(P.hvoOf('constructor'), 0);
});

test('the record is written after the last change, and at most once a minute', async () => {
  const B = browser(), P = B.open();
  P.hvoSet('land', 1); await P.wait(3000); P.hvoSet('war', -1); await P.wait(3000);
  assert.equal(B.writes.length, 0, 'still changing'); await P.wait(3000);
  assert.deepEqual(B.doc, { v: { land: 1, war: -1 }, q: [] }); assert.equal(B.writes.length, 1);
  for (let i = 0; i < 10; i++) { P.hvoSet('t' + i, 1); await P.wait(5500); }
  await P.wait(70000);
  for (let i = 1; i < B.writes.length; i++) assert.ok(B.writes[i].at - B.writes[i - 1].at >= 60000, 'a minute between two writes');
  assert.equal(Object.keys(B.doc.v).length, 12); const n = B.writes.length;
  await P.wait(600000); assert.equal(B.writes.length, n, 'nothing new, nothing written'); assert.equal(P.timers.size, 0);
});

test('a vote from another device stays, and a vote taken back here goes', async () => {
  const B = browser({ doc: { v: { space: 1, land: -1 }, q: ['old search'] } }), P = B.open();
  P.hvoSet('war', 1); P.hvoSet('land', -1); P.hvoSet('land', -1); await P.wait(6000);
  assert.deepEqual(B.doc, { v: { space: 1, war: 1 }, q: ['old search'] }); assert.equal(P.hvoOf('space'), 1, 'and shows here from then on');
});

test('two tabs keep each other’s votes', async () => {
  const B = browser(), A = B.open(), C = B.open();
  A.hvoOf('land'); C.hvoOf('land'); A.hvoSet('land', 1); C.hvoSet('war', -1);
  assert.deepEqual(C.kept().v, { land: 1, war: -1 }); await C.wait(6000); assert.deepEqual(B.doc.v, { land: 1, war: -1 });
});

test('a refused write is not tried again and again; the next visit sends what was left', async () => {
  const B = browser(), P = B.open(); B.refuse = true;
  P.hvoSet('land', 1); await P.wait(600000); assert.equal(B.reads, 1, 'one try'); assert.equal(P.hvoOf('land'), 1);
  B.refuse = false; const Q = B.open(); assert.equal(Q.hvoOf('land'), 1); await Q.wait(61000); assert.deepEqual(B.doc.v, { land: 1 });
});

test('leaving the page sends what waits, unless the minute is not over', async () => {
  const B = browser(), P = B.open();
  P.hvoSet('land', 1); P.ctx.document.hidden = true; P.on.visibilitychange(); await tick(); assert.equal(B.writes.length, 1);
  P.hvoSet('war', 1); P.on.pagehide(); await tick(); assert.equal(B.writes.length, 1); assert.deepEqual(P.kept().c, { war: 1 }, 'kept for later');
  await P.wait(61000); assert.deepEqual(B.doc.v, { land: 1, war: 1 });
});

test('nothing is written without a connection, an account or a right to write; nothing at all in somebody else’s view', async () => {
  for (const o of [{ S: { mode: 'local' } }, { S: { uid: '' } }, { db: null }, { S: { banned: {}, mode: 'readonly' } }, { S: { mode: 'readonly' } }, { onLine: false }]) {
    const B = browser(), P = B.open(o); assert.equal(P.hvoOn(), true); assert.equal(P.hvoSet('land', 1), 1); P.hvoMiss('frigates'); await P.wait(200000); P.hvoFlush(); await tick();
    assert.equal(B.writes.length, 0, JSON.stringify(o)); assert.equal(P.hvoOf('land'), 1, 'the page still shows it');
  }
  for (const o of [{ OBS: 'mistral' }, { PV: { uid: 'u9' } }, { FR_IN: true }]) {
    const B = browser(), P = B.open(o); assert.equal(P.hvoOn(), false); assert.equal(P.hvoSet('land', 1), 0); P.hvoMiss('frigates'); await P.wait(200000);
    assert.equal(B.writes.length, 0); assert.deepEqual(B.store, {}, 'nor on the device');
  }
});

test('a full or broken storage never breaks the guide', async () => {
  const B = browser({ store: { [KEY]: '{"v":{"land":5,"war":1,"__proto__":1},"q":[7,"ok text"],"c":"x"' } }), P = B.open();
  assert.equal(P.hvoOf('war'), 0, 'not JSON'); B.full = true; assert.equal(P.hvoSet('war', 1), 1); assert.equal(P.hvoSet('land', 1), 1); assert.equal(P.hvoOf('war'), 1, 'kept in the tab');
  await P.wait(6000); assert.deepEqual(B.doc.v, { war: 1, land: 1 });
  const C = browser({ store: { [KEY]: JSON.stringify({ u: 'u1', v: { land: 5, war: 1 }, q: [7, 'ok text', 'a@b.cd'], c: [], m: 4, w: 'x' }) } }).open();
  assert.equal(C.hvoOf('land'), 0); assert.equal(C.hvoOf('war'), 1); assert.deepEqual(plain(C.HVO.L.q), ['ok text']);
});

test('a search that found nothing is kept once it has stood still, without doubles or its own beginnings', async () => {
  const B = browser(), P = B.open(), type = async (q, ms) => { P.hvoMiss(q); await P.wait(ms); };
  await type('frig', 400); await type('friga', 400); await type('Frigates  of', 400); await type('Frigates  of ', 3000);
  assert.deepEqual(P.kept().q, ['frigates of']);
  await type('zeppe', 3000); await type('zeppelin', 3000); assert.deepEqual(P.kept().q, ['frigates of', 'zeppelin'], 'the beginning goes when the whole comes');
  await type('tanks', 1000); await type('', 5000); assert.deepEqual(P.kept().q, ['frigates of', 'zeppelin'], 'something matched, or the box was cleared');
  P.hvoMiss('frigates of'); for (let i = 0; i < 5; i++) { await P.wait(1000); P.hvoMiss('frigates of'); } assert.deepEqual(P.kept().q, ['zeppelin', 'frigates of'], 'the page drawn again does not start the wait anew; asked again, it is the newest');
  for (let i = 10; i < 30; i++) await type('word ' + i + ' x', 2600);
  assert.equal(P.kept().q.length, 12); assert.equal(P.kept().q.at(-1), 'word 29 x'); await P.wait(70000); assert.deepEqual(B.doc.q, P.kept().q);
});

test('no search is kept that may hold personal details', () => {
  const { hvoClean } = browser().open();
  for (const q of ['bob@example.org', 'me @ home', 'https://example.org/x', 'www.example', 'see example.com now', 'example.co.uk', '06 1234 5678', '+31-6-12345678', 'code 123456', '2027.01.01.99', 'a', ' ', '', null, undefined]) assert.equal(hvoClean(q), '', String(q));
  for (const [q, x] of [['  How do I   SELL land?', 'how do i sell land?'], ['tier 3', 'tier 3'], ['12345', '12345'], ['U.S. style', 'u.s. style'], ['e.g. tax', 'e.g. tax'], ['café | bar', 'café bar'], ['a\u0000b\nc', 'a b c'], ['end. then', 'end. then']]) assert.equal(hvoClean(q), x);
  assert.equal([...hvoClean('é'.repeat(90))].length, 60); assert.equal([...hvoClean('😀'.repeat(90))].length, 60);
});

/* ── the admins' tab ── */
const agg = vm.runInNewContext(part.slice(part.indexOf('function hvaSum('), part.indexOf('function hvaDraw(')) + ';hvaSum', {});
test('the answers are counted by topic and by search', () => {
  const at = ms => ({ toMillis: () => T0 + ms }), r = plain(agg([
    { t: at(5), v: { land: -1, war: 1 }, q: ['Zeppelins', 'tax haven'] }, { t: at(9), v: { land: -1, war: -1 }, q: ['zeppelins', 'ZEPPELINS ', 'moon base'] },
    { t: at(1), v: { land: 1, cab: 1, odd: 3 }, q: [] }, { t: at(7), v: {}, q: ['ferry', 'tunnel'] }, { t: at(3), v: 'x', q: 'y' }, null, { t: at(4) }]));
  assert.deepEqual([r.n, r.m, r.from - T0, r.to - T0], [3, 3, 1, 9]);
  assert.deepEqual(r.no, [{ k: 'land', no: 2, yes: 1 }, { k: 'war', no: 1, yes: 1 }]);
  assert.deepEqual(r.yes, [{ k: 'cab', no: 0, yes: 1 }, { k: 'war', no: 1, yes: 1 }, { k: 'land', no: 2, yes: 1 }], 'as many Yes: the smaller share of No first');
  assert.deepEqual(r.q.map(x => [x.x, x.n]), [['zeppelins', 2], ['moon base', 1], ['tunnel', 1], ['ferry', 1], ['tax haven', 1]], 'by players, then the newest');
  assert.deepEqual(plain(agg([])), { n: 0, m: 0, from: 0, to: 0, no: [], yes: [], q: [] }); assert.equal(agg(null).n, 0);
});

function portal(role, docs, fail) {
  const on = {}, asked = [], S = { view: 'admin-help', isOwner: role === 'admin', db: { collection: c => { const q = { orderBy: (...a) => { asked.push([c, ...a]); return q; }, limit: n => { asked.push(n); return q; }, get: async () => { if (fail) throw new Error('no'); return { docs: docs.map(d => ({ data: () => d })) }; } }; return q; } } };
  const ctx = vm.createContext({ S, console, Date, ADMH: { seen: 0 }, portalRole: () => role, render: () => { ctx.out = ctx.adminHelpView(); }, document: { addEventListener: (k, f) => { on[k] = f; } },
    esc: s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), helpReady: () => true, helpTitle: k => ({ land: 'Claiming land', war: 'War &amp; peace' })[k] || '', helpTxt: h => String(h || '').replace(/&amp;/g, '&'), fmt0: v => String(v), adminTime: t => 'T' + t, rel: () => 'just now',
    admFreshHTML: o => `<p class="adm-fresh adm-rfl"><button data-act="${o.a}"></button></p>`, admShell: (v, b) => `<p class="adm-fresh adm-rfl stale"><button data-act="admh-refresh"></button></p>${b}` });
  vm.runInContext('var adminHelpView=function(){ADMH.seen=1;return admShell("admin-help","<h1 class=\\"display\\">Help queries</h1>TICKETS");};' + section('staff') + ';this.HVA=HVA;', ctx);
  const press = async (act, v = '') => { on.click({ target: { closest: () => ({ dataset: { act, v } }) } }); await tick(); return ctx.out; };
  ctx.render(); return { ctx, press, asked };
}
test('Help queries has a second tab for the admins, which loads as it opens and escapes what players typed', async () => {
  const P = portal('admin', [{ t: T0, v: { land: -1, war: 1, 'gone-topic': -1 }, q: ['<img src=x onerror=1>'] }]);
  assert.match(P.ctx.out, /TICKETS/); assert.match(P.ctx.out, /role="tablist"/); assert.deepEqual(P.asked, [], 'nothing is read until it is opened');
  const h = await P.press('hva-tab', 'guide');
  assert.deepEqual(P.asked, [['helpUse', 't', 'desc'], 400]); assert.doesNotMatch(h, /TICKETS|<img/); assert.match(h, /&#60;img src=x/);
  assert.match(h, /<td>Claiming land<\/td><td class="num">1<\/td><td class="num">0<\/td><td class="num">100%<\/td>/); assert.match(h, /<td>War &#38; peace<\/td>/); assert.match(h, /<td>gone-topic<\/td>/, 'a topic the guide no longer has');
  assert.match(h, /data-act="hva-load"/); assert.doesNotMatch(h, /admh-refresh/, 'one refresh, this tab’s own'); assert.match(h, />player answered</);
  await P.press('hva-load'); assert.equal(P.asked.length, 4); assert.match(await P.press('hva-tab', ''), /TICKETS/);
  await P.press('hva-tab', 'guide'); assert.equal(P.asked.length, 4, 'not read again'); P.ctx.ADMH.seen = 0; P.ctx.render(); assert.match(P.ctx.out, /TICKETS/, 'the page opened anew starts at the tickets');
  assert.match(await portal('admin', []).press('hva-tab', 'guide'), /Nobody has answered yet/); assert.match(await portal('admin', [], true).press('hva-tab', 'guide'), /could not be loaded/);
  for (const role of ['mod', 'amb']) { const M = portal(role, []); await M.press('hva-tab', 'guide'); assert.match(M.ctx.out, /TICKETS/); assert.doesNotMatch(M.ctx.out, /tablist/); assert.deepEqual(M.asked, []); }
});

/* ── everywhere a record of a player has to be ── */
test('what the game writes passes the rules’ own patterns', async () => {
  const rules = read('firestore.rules'), block = rules.slice(rules.indexOf('match /helpUse/{uid}'), rules.indexOf('match /mod/{uid}'));
  const [vk, qk] = [...block.matchAll(/\.join\('\|'\)\.matches\('([^']+)'\)/g)].map(m => new RegExp('^(?:' + m[1] + ')$', 'u')); assert.ok(vk && qk);
  const B = browser(), P = B.open();
  for (let i = 0; i < 230; i++) P.hvoSet('topic-' + i, i % 2 ? 1 : -1);
  for (const q of ['é'.repeat(90), 'a | b', 'how do i sell a city', '😀'.repeat(80), 'ok']) { P.hvoMiss(q); await P.wait(2600); }
  await P.wait(70000); const d = B.doc; assert.deepEqual(Object.keys(d).sort(), ['q', 'v'], 'and t, which the adapter adds');
  assert.equal(Object.keys(d.v).length, 200, '200 topics at most'); assert.ok('topic-229' in d.v); assert.match(Object.keys(d.v).join('|'), vk); assert.equal(d.q.length, 5); assert.match(d.q.join('|'), qk);
  assert.doesNotMatch('land|Land!', vk); assert.doesNotMatch('x'.repeat(41), vk); assert.doesNotMatch('ok|bob@example.org', qk); assert.doesNotMatch('x'.repeat(61), qk);
  assert.match(block, /d\.t == request\.time/); assert.match(block, /allow read: if isSelf\(uid\) \|\| isAdmin\(\);/); assert.doesNotMatch(block, /allow (?:delete|write)/);
  assert.match(read('firestore.forbidden.rules'), /match \/helpUse\/\{uid\}/);
});
test('the record goes with the account, its time is the server’s, and both privacy notices name it', () => {
  assert.match(read('functions/accounts.js'), /'helpUse\/',[^\n\]]*\]\.map\(c => db\.doc\(c \+ uid\)\.delete\(\)\)/);
  const shim = read('src/shim.js');
  assert.match(shim, /if \(col === 'papers' \|\| col === 'helpUse'\) return Object\.assign\([^\n]*\{ t: serverTime\(\) \}\);/);
  assert.ok(shim.includes(`L.set('${KEY}', null);`), 'and this browser’s copy with it'); assert.ok(part.includes(`HVO_KEY='${KEY}'`));
  assert.doesNotMatch(/OBS_WRITE = (\[[^\]]*\])/.exec(shim)[1], /helpUse/, 'never written while observing');
  for (const f of ['privacy.html', 'privacidad.html']) { const t = read('src/' + f); assert.match(t, /<li id="guide"><strong>/, f); assert.ok(t.indexOf('id="guide"') < t.indexOf('id="players"')); }
  assert.match(read('src/privacy.html'), /Your answers about the guide/); assert.match(read('src/privacidad.html'), /Tus respuestas sobre la guía/);
  assert.match(read('README.md'), /`helpUse\/<uid>`/);
});
test('nothing of it is in the script every page starts with', () => {
  const r = lazySplit(buildSource().match(/<script>([\s\S]*)<\/script>\s*$/)[1]);
  assert.doesNotMatch(r.code.replace(/\/\*[\s\S]*?\*\//g, ''), /\bH?(?:hvo|hva|HVO|HVA)[A-Z_]?\w*\s*[=(]/);
  for (const f of ['hvoOf', 'hvoSet', 'hvoMiss', 'hvoFlush', 'hvoOn']) assert.ok(r.modules.help.includes('function ' + f + '('), f);
  assert.ok(r.modules.staff.includes('function hvaView('));
});
