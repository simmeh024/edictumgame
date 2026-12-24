// Par Pari's notices: on, muted or off (21 Dec 2026, docs/par-pari.md › Notices). Settings › Notifications › Par Pari
// keeps the choice with the nation (dmx.ppn: unset on, 1 muted, 0 off). Here the game's part
// (game/parts/js/2026-12-21-par-pari-notices.js) runs in a sandbox with stand-ins for what it wraps: the bell, the
// defence hand's report, the chat's counts, a mention's pop-up, the region chat's lines, the Settings card and its
// click; then dmxClean keeping the choice, and the server's phone notification (functions/letters.js) following it.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { pushChatMention } from '../functions/letters.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-21-par-pari-notices.js');
const html = gameSource();

/* the part in a sandbox: every function it wraps is a stand-in that records its calls */
function sandbox(ppn, { obs = false, lang = 'en' } = {}) {
  const calls = { away: 0, named: [], badge: 0, bell: 0 }, listeners = [];
  const RGW = { reg: 'world' }, RGPP = { reg: 'pp' }, RGF = { reg: 'fr' };
  const nation = { name: 'Testmark', dmx: ppn === undefined ? {} : { ppn } };
  const ctx = {
    S: { nation }, OBS: obs, RGW, RGPP, RGF, PP_AWAY: { ay: null, at: 123, busy: false },
    RGC: { open: false, seen: 100, list: [
      { id: 'a', a: 'u1', t: 150, x: 'hello' },
      { id: 'b', a: 'parpari', sys: 'pps', t: 160, x: 'Testmark moved up to Vellum in Par Pari.' },
      { id: 'c', a: 'u2', t: 170, x: 'hi' },
      { id: 'd', a: 'parpari', sys: 'pps', t: 90, x: 'an old one, already read' }] },
    dmx: n => (n && n.dmx) || {}, myId: () => 'me', dmBlocked: () => false,
    dmSet: fn => { const x = nation.dmx || (nation.dmx = {}); fn(x, nation); },
    rgcBadge: () => { calls.badge++; }, rgcPaint: () => {}, refreshBell: () => { calls.bell++; },
    SG_SCOPE: {}, SG_WORDS: {}, SG_GEAR: {}, UX_SETTINGS: [], UI_D: {}, uiLang: () => lang,
    document: { addEventListener: (ev, f) => listeners.push([ev, f]), getElementById: () => null },
    window: { EDICTUM_PROBE: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(`
    function notifItems(now){return {pin:[],ev:[{t:5,k:'parpari',go:'parpari',txt:'away'},{t:4,k:'mention',rc:'pp/AAAAAAAAAAAAAAAAAAAA',txt:'pp mention'},
      {t:3,k:'mention',rc:'world/AAAAAAAAAAAAAAAAAAAA',txt:'world mention'},{t:2,k:'build',txt:'built'}]};}
    function ppAwayRead(now){__calls.away++;}
    function rgwUnread(C){return C===RGPP?7:C===RGF?2:3;}
    function rgwNamedUnread(C){return C===RGPP?1:0;}
    function rgcUnread(){let k=0;for(const m of RGC.list)if(m.t>RGC.seen&&m.a!=='me')k++;return k;}
    function rgcNamed(fresh,w){__calls.named.push(w===undefined?'region':w);}
    function gmChatMix(list){return list.slice();}
    function ntfSection(){return '<section class="sg-card" id="set-notif"></section>';}
    function rgcSetPane(n){return '<section class="sg-card" id="set-chat-world"><p>w</p></section><section class="sg-card" id="set-chat-pp"><label>tab</label><p class="hint">counts</p></section>';}
    function sgDefaults(k){return k==='notif'?[{k:'click',sel:'#ntf-rw-auto'}]:[];}
  `, Object.assign(ctx, { __calls: calls }));
  vm.runInContext(PART, ctx);
  return { ctx, calls, listeners, nation, run: s => vm.runInContext(s, ctx) };
}

test('the choice: unset is on, 1 muted, 0 off; anything else, and an observer, on', () => {
  assert.equal(sandbox(undefined).run('ppNtf()'), 'on');
  assert.equal(sandbox(1).run('ppNtf()'), 'mute');
  assert.equal(sandbox(0).run('ppNtf()'), 'off');
  assert.equal(sandbox(2).run('ppNtf()'), 'on');
  assert.equal(sandbox('0').run('ppNtf()'), 'on');
  assert.equal(sandbox(0, { obs: true }).run('ppNtf()'), 'on', 'an observer reads another nation');
  assert.equal(sandbox(0).run('ppNtf({dmx:{ppn:1}})'), 'mute', 'a nation given');
});

test('the bell: muted, Par Pari’s report and its chat’s mentions are listed as read; off, they are gone', () => {
  const evs = v => JSON.parse(sandbox(v).run('JSON.stringify(notifItems(0).ev)'));
  const on = evs(undefined);
  assert.equal(on.length, 4);
  assert.ok(on.every(x => !x.read), 'on: as before');
  const mute = evs(1);
  assert.equal(mute.length, 4, 'muted: all still listed');
  assert.deepEqual(mute.filter(x => x.read).map(x => x.txt), ['away', 'pp mention'], 'only Par Pari’s, as read: not counted, not new');
  const off = evs(0);
  assert.deepEqual(off.map(x => x.txt), ['world mention', 'built'], 'off: Par Pari’s left out, the rest kept');
});

test('the defence hand’s report: not read at all when off', () => {
  for (const [v, n] of [[undefined, 1], [1, 1], [0, 0]]) {
    const b = sandbox(v); b.run('ppAwayRead(Date.now())');
    assert.equal(b.calls.away, n, String(v));
  }
});

test('the chat: the Par Pari tab and the Chat button count none of its lines; the region chat, which has none since 24 December 2026, is left alone', () => {
  const on = sandbox(undefined), mute = sandbox(1), off = sandbox(0);
  assert.equal(on.run('rgwUnread(RGPP)'), 7);
  assert.equal(on.run('rgwNamedUnread(RGPP)'), 1);
  for (const b of [mute, off]) {
    assert.equal(b.run('rgwUnread(RGPP)'), 0);
    assert.equal(b.run('rgwNamedUnread(RGPP)'), 0);
    assert.equal(b.run('rgwUnread(RGF)'), 2, 'another chat is untouched');
    assert.equal(b.run('rgwUnread()'), 3, 'the world chat (no chat given) is untouched');
  }
  /* a mention in the Par Pari chat: no pop-up, so no sound */
  for (const [b, want] of [[on, ['pp', 'world', 'region']], [mute, ['world', 'region']], [off, ['world', 'region']]]) {
    b.run("rgcNamed([],'pp');rgcNamed([],'world');rgcNamed([])");
    assert.deepEqual(b.calls.named, want);
  }
  assert.deepEqual(on.run('Object.keys(window.EDICTUM_PROBE.ppNtf||{}).join()'), 'ppNtf,ppNtfBell,ppNtfCard,PPN_SAY', 'what the browser suites read is all there');
  assert.doesNotMatch(PART, /\b(rgcUnread|gmChatMix|rgcHear) ?=/, 'nothing of the region chat is wrapped here');
  assert.doesNotMatch(PART.replace(/\/\*[\s\S]*?\*\//g, ''), /region chat|shout-out|discussion régionale|chat de tu región/, 'and the card no longer speaks of it');
});

test('Settings › Notifications: the Par Pari card, its three choices, the link to Chat, the gear, the search, Reset', () => {
  for (const [v, cur] of [[undefined, 'on'], [1, 'mute'], [0, 'off']]) {
    const b = sandbox(v), h = b.run('ntfSection()');
    assert.ok(h.startsWith('<section class="sg-card" id="set-notif">'), 'after the card it was');
    assert.match(h, /<section class="sg-card" id="set-notif-pp"><h3 class="sg-ch">Par Pari<\/h3>/);
    assert.match(h, /role="group" aria-labelledby="ntf-pp-l"/);
    for (const k of ['on', 'mute', 'off']) assert.match(h, new RegExp(`id="ntf-pp-${k}" class="seg-b${k === cur ? ' on' : ''}" data-act="ppn" data-v="${k}" aria-pressed="${k === cur}"`));
    assert.ok(h.includes(b.run('PPN_SAY')[cur]), 'says what the choice does');
    assert.match(h, /data-act="sg-jump" data-to="#set-chat-pp"/, 'the chat’s own switch');
  }
  const b = sandbox(undefined);
  const chat = b.run('rgcSetPane({})');
  assert.match(chat, /id="set-chat-pp"><label>tab<\/label><p class="hint">counts<\/p><p class="hint"><span>To mute Par Pari’s notices or turn them off:<\/span> <button type="button" class="linkish small" data-act="sg-jump" data-to="#set-notif-pp">Settings › Notifications<\/button><\/p><\/section>/, 'Settings › Chat’s Par Pari card links here');
  assert.equal((chat.match(/set-notif-pp/g) || []).length, 1, 'only in the Par Pari card');
  assert.equal(b.ctx.SG_SCOPE['set-notif-pp'], 'nat', 'kept on all your devices');
  assert.match(b.ctx.SG_WORDS['set-notif-pp'], /\bmute\b/);
  assert.deepEqual([...b.ctx.SG_GEAR.parpari], ['#set-notif-pp', 'Par Pari notifications'], 'a gear on the Par Pari page');
  assert.equal(b.ctx.UX_SETTINGS.length, 1); assert.equal(b.ctx.UX_SETTINGS[0].target, '#set-notif-pp');
  assert.deepEqual(JSON.parse(b.run("JSON.stringify(sgDefaults('notif'))")).map(x => x.sel), ['#ntf-rw-auto', '#ntf-pp-on'], 'Reset puts it back on');
  assert.deepEqual(JSON.parse(b.run("JSON.stringify(sgDefaults('chat'))")), []);
  /* the card sits in the Notifications tab, where a jump finds it */
  assert.match(html, /if\(\/\^\(set-notif\|ntf-\|set-mail\|ml-\)\/\.test\(id\)\)return 'notif';/, 'set-notif-pp and ntf-pp-* are the Notifications tab’s');
  assert.match(html, /const SG_GEAR=\{/); assert.match(html, /const SG_WORDS=\{/); assert.match(html, /const SG_SCOPE=\{/);
});

test('a press on a choice keeps it with the nation, and the counts are drawn again', () => {
  const b = sandbox(undefined), click = b.listeners.find(([ev]) => ev === 'click')[1];
  const press = v => click({ target: { closest: s => (s === '[data-act="ppn"]' ? { disabled: false, dataset: { v } } : null) } });
  press('mute'); assert.equal(b.nation.dmx.ppn, 1);
  assert.ok(b.calls.badge >= 1 && b.calls.bell >= 1);
  press('off'); assert.equal(b.nation.dmx.ppn, 0);
  b.ctx.PP_AWAY.at = 999;
  press('on'); assert.ok(!('ppn' in b.nation.dmx), 'on is no field at all');
  assert.equal(b.ctx.PP_AWAY.at, 0, 'back on, the report is read again at once');
  press('loud'); assert.ok(!('ppn' in b.nation.dmx), 'nothing else is kept');
  const o = sandbox(undefined, { obs: true }), oc = o.listeners.find(([ev]) => ev === 'click')[1];
  oc({ target: { closest: () => ({ disabled: false, dataset: { v: 'off' } }) } });
  assert.ok(!('ppn' in o.nation.dmx), 'an observer changes nothing');
});

test('the card’s words in French and Spanish, each different from the English', () => {
  for (const lang of ['fr', 'es']) {
    const b = sandbox(undefined, { lang }), D = b.ctx.UI_D, say = b.run('PPN_SAY');
    for (const k of ['Par Pari notifications', 'Muted', say.on, say.mute, say.off, 'The Par Pari chat has a switch of its own:', 'To mute Par Pari’s notices or turn them off:', 'Settings › Notifications', 'Settings › Chat']) {
      assert.ok(typeof D[k] === 'string' && D[k] && D[k] !== k, lang + ': ' + k);
    }
  }
  const en = sandbox(undefined, { lang: 'en' });
  assert.deepEqual(Object.keys(en.ctx.UI_D), [], 'English adds nothing');
  const kept = sandbox(undefined, { lang: 'fr' });
  assert.equal(kept.ctx.UI_D['Muted'], 'En sourdine');
});

test('dmxClean keeps the choice, 0 or 1 only, beside the chat’s others', () => {
  const line = html.split('\n').find(l => l.startsWith('dmxClean=(f=>function(x){') && l.includes('r.pp=0'));
  assert.ok(line, 'the chat’s dmxClean');
  const ctx = { dmxClean: () => null };
  vm.createContext(ctx); vm.runInContext(line, ctx);
  const j = x => JSON.stringify(ctx.dmxClean(x));
  assert.equal(j({ ppn: 1 }), '{"ppn":1}');
  assert.equal(j({ ppn: 0, pp: 0 }), '{"pp":0,"ppn":0}');
  assert.equal(ctx.dmxClean({ ppn: 2 }), null);
  assert.equal(ctx.dmxClean({ ppn: '1' }), null);
});

/* a stand-in database: the player's own half holds dmx; nobody online, no phone subscribed. A notification that may go
   is noted first (rcNote/<uid>), so the note says whether it would have gone */
function fakeDb(dmx) {
  const sets = [];
  return { sets, doc: p => ({
    get: async () => p.startsWith('nationp/') ? { exists: true, get: k => (k === 'j' ? JSON.stringify({ name: 'Testmark', dmx }) : undefined) } : { exists: false, get: () => undefined },
    set: async () => { sets.push(p); } }) };
}
test('the server: a mention in the Par Pari chat reaches the phone only while its notices are on', async () => {
  const goes = async (dmx, ch = 'pp') => { const db = fakeDb(dmx); await pushChatMention(db, 'u1', 'u2', 'Writer', false, ch); return db.sets.includes('rcNote/u1'); };
  assert.equal(await goes({}), true, 'on');
  assert.equal(await goes({ ppn: 1 }), false, 'muted');
  assert.equal(await goes({ ppn: 0 }), false, 'off');
  assert.equal(await goes({ pp: 0 }), false, 'the tab off, as before');
  assert.equal(await goes({ ppn: 0 }, 'world'), true, 'another chat is not Par Pari’s');
  assert.equal(await goes({ ppn: 1 }, ''), true, 'nor the region’s');
});

test('the server: no phone notification for a mention in the Par Pari chat when its notices are muted or off', () => {
  const L = read('functions/letters.js');
  assert.match(L, /rs: x\.rs, pp: x\.pp, ppn: x\.ppn \};/, 'choices reads it');
  assert.match(L, /\(chan === 'pp' && \(c\.ppn === 0 \|\| c\.ppn === 1\)\)\) return 0;/);
  assert.match(L, /\(chan === 'pp' && c\.pp === 0\)/, 'the tab’s own switch still counts');
});
