// The Par Pari chat (20 Dec 2026, docs/par-pari.md › The Par Pari chat, docs/region-chat.md): the chat of Par Pari for
// every player of every region (functions/regionchat.js, RC_PP, rchat/pp/chat), shown on its own tab, Par Pari, right
// after World, unless the player turned it off in Settings › Chat (dmx.pp 0). The server writes every ranked match there
// (sys 'pp'); game/parts/js/2026-12-20-par-pari-chat.js draws it as a card. Here: the server's constants, the game's
// wiring of the tab, and the card, drawn from a stand-in line. The flows, with the emulators and a browser, are
// test/par-pari-chat-e2e.mjs; the rules, test/rules.test.mjs; the ops, test/civic.test.mjs.
// Run with: node --test test/par-pari-chat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { RC_SHARED, RC_PP, RC_ES, RC_AMB, rcShared, rcMayUse } from '../functions/regionchat.js';
import { MT_CHAT_SHARED } from '../functions/mentors.js';
import { ccChats } from '../functions/colloquium.js';
import * as CORE from '../functions/parpari-core.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };
const { ppCard, ppLineId } = CORE;
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a + ' is in the game'); return html.slice(i, j); };
const PART = 'game/parts/js/2026-12-20-par-pari-chat.js';

test('the server: a shared chat named pp, after the Spanish one, open to every player, help questions and its own pacing, but no proclamations', () => {
  assert.equal(RC_PP, 'pp');
  assert.ok(rcShared('pp'));
  assert.equal(RC_SHARED.indexOf(RC_PP), RC_SHARED.indexOf(RC_ES) + 1);
  assert.ok(RC_SHARED.indexOf(RC_PP) < RC_SHARED.indexOf(RC_AMB), 'before the closed chats');
  assert.equal(rcMayUse('pp', { uid: 'p' }), true, 'every player’s');
  assert.ok(MT_CHAT_SHARED.includes('pp'), 'the Mentor Desk lists its help questions');
  assert.ok(!ccChats(new Set(['meridian'])).includes('pp'), 'no Colloquium proclamation: it keeps to its matches');
  const rc = read('functions/regionchat.js');
  assert.match(rc, /\[RC_PP\]: \['pp', 'pph'\]/, 'paced on its own (p is already the hour’s lines)');
  assert.match(rc, /\[RC_PP\]: 'the Par Pari chat'/, 'named in messages and the audit log');
  assert.match(rc, /const ppR = rs\.get\('sys'\) === 'pp' && rs\.get\('a'\) === 'parpari'/, 'an answer knows a result');
  assert.match(rc, /nm: ppR \? 'Par Pari' :/, 'and quotes it as Par Pari');
  assert.match(rc, /!r\.tm && !r\.pp && r\.a !== who\.uid/, 'and tells no one of the answer');
  const L = read('functions/letters.js');
  assert.match(L, /pp: 'the Par Pari chat'/);
  assert.match(L, /\(chan === 'pp' && c\.pp === 0\)/, 'no push for a player who turned the Par Pari tab off');
  assert.match(L, /rs: x\.rs, pp: x\.pp[, }]/);
  assert.equal(ppLineId('A1b2C3d4E5f6G7h8I9J0').length, 20, 'a result’s line id is a chat line id');
});

/* the shared chats and whether the Par Pari tab is wanted, run with stand-ins for the game */
function tabs(lang = 'en', obs = false) {
  const ctx = vm.createContext({ OBS: obs, uiLang: () => lang, dmx: n => (n && n.dmx) || {} });
  vm.runInContext(between('const RGW={', '/* the Edictum team') + '\n' + between('function rgppWant(', 'function rgppOn(') + ';this.out={RGW,RGPP,RGS,rgsOf,rgppWant};', ctx);
  return ctx.out;
}

test('the Par Pari tab is on for everyone, as the World tab is, until the player turns it off', () => {
  const g = tabs();
  assert.equal(g.rgppWant({}), true, 'nothing chosen: on');
  assert.equal(g.rgppWant({ dmx: { pp: 0 } }), false, 'turned off');
  assert.equal(g.rgppWant({ dmx: { pp: 1 } }), true);
  assert.equal(g.rgppWant({ dmx: { rw: 0, rf: 0, rs: 0 } }), true, 'the other tabs’ choices are their own');
  assert.equal(g.rgppWant(null), true, 'no nation');
  assert.equal(tabs('en', true).rgppWant({ dmx: { pp: 0 } }), true, 'staff observing another region');
  assert.equal(tabs('fr').rgppWant({}), true, 'whatever the language');
});

test('it says the same things as the other shared chats, and has a category of its own before Happenings', () => {
  const g = tabs();
  assert.equal(g.rgsOf('pp'), g.RGPP);
  assert.equal(JSON.stringify(g.RGS.map(C => C.reg)), '["world","fr","es","pp","amb","wac","mentors"]');
  assert.deepEqual(Object.keys(g.RGPP.tx()).sort(), Object.keys(g.RGW.tx()).sort());
  const t = g.RGPP.tx();
  assert.equal(t.tab, 'Par Pari'); assert.equal(t.the, 'the Par Pari chat'); assert.equal(t.eye, 'Par Pari chat');
  assert.match(t.intro, /for every region/); assert.match(t.intro, /ranked match lands here/); assert.match(t.intro, /react/); assert.match(t.intro, /Be kind/);
  assert.equal(t.subN(3), '3 regions talking today');
  /* in the World list since 21 Dec 2026 (the owner): no category of its own, and rgcCatOf's last case takes it */
  assert.match(html, /const RGC_CATS=\[[^\n]*\['ally','Alliance'\],\['haps','Happenings'\]\];/);
  assert.doesNotMatch(html, /\['pp','Par Pari'\]\]/);
  assert.match(html, /function rgcCatOf\(k\)\{return k==='region'\?'region':k==='haps'\?'haps':rgcIsAl\(k\)\?'ally':/);
  assert.match(html, /const RGC_CH_ORDER=\['region','world','fr','es','wac','amb','mentors','pp'\];/);
  /* its tab counts only what mentions the player or answers it, and Par Pari's own lines never count as a mention */
  assert.match(html, /n\[C\.reg\]=cur===C\.reg\?0:C===RGPP\?rgwNamedUnread\(C\):rgwUnread\(C\);/);
  assert.match(html, /function rgwNamedUnread\(C\)\{[^\n]*m\.a!==me&&m\.a!=='parpari'&&/);
  /* the star on its tab only while such a line waits unread */
  assert.match(html, /function ppChatMentioned\(\)\{try\{return rgcTab\(\)!=='pp'&&rgwNamedUnread\(RGPP\)>0;\}catch\(e\)\{return false;\}\}/);
  assert.match(html, /if\(k==='pp'\)return `\$\{ppChatMentioned\(\)\?`<span class="rgc-amk ppc-tabk"/);
});

test('the drawer, the settings, the bell, the push link, reports and the admin portal all know the Par Pari chat', () => {
  assert.match(html, /const RGPP=\{reg:'pp',/);
  assert.match(html, /:C===RGE\?rgeOn\(\):C===RGPP\?rgppOn\(\):/);
  assert.match(html, /<section class="sg-card" id="set-chat-pp"><h3 class="sg-ch">Par Pari chat<\/h3>/);
  assert.match(html, /data-rgc="set-pp"\$\{x\.pp===0\?'':' checked'\}/);
  assert.match(html, /else if\(a==='set-pp'\)\{const on=el\.checked;dmSet\(x=>\{if\(on\)delete x\.pp;else x\.pp=0;\}\);rgcConnect\(\);rgcBadge\(\);\}/);
  assert.match(html, /if\(x\.pp===0\)r\.pp=0;/, 'dmxClean keeps the choice');
  assert.match(html, /h==='chat\/pp'/, '#chat/pp (a push’s link) opens the tab');
  assert.match(html, /location\.hash==='#chat\/pp'/);
  assert.match(html, /m\.reg==='pp'\?'the Par Pari chat'/, 'the bell names it');
  assert.match(html, /const ACX_PP=\{id:'pp',name:'Par Pari chat',the:'the Par Pari chat',chip:'Ranked matches'\}/);
  assert.match(html, /const ACX_SHARED=\[ACX_WORLD,ACX_FR,ACX_ES,ACX_PP,ACX_AMB,ACX_WAC\]/);
  assert.match(html, /v\.sys==='pp'&&v\.tm===true\?'pp'/, 'the admin portal reads a result line');
  assert.match(html, /m\.sys==='pp'\?' <span class="chip acx-sys acx-cast-chip">System · Par Pari result<\/span>'/);
  assert.match(html, /\/\^rc:pp:\/\.test\(p\)\?'Par Pari chat'/, 'the Reports queue names a Par Pari chat line');
  assert.match(html, /\/\^rc:pp:\/\.test\(p\)\?'Par Pari chat line'/);
  assert.match(html, /'set-chat-pp':'nat'/);
  assert.match(html, /\{v:'focus:set-chat-pp',l:'Par Pari chat'/, 'the settings search finds it');
  assert.match(html, /RGPP,pp:rgwUnread\(RGPP\),ppNamed:rgwNamedUnread\(RGPP\),ppOn:rgppOn\(\)/, 'the browser tests’ probe');
});

test('its look: porphyry in both themes, and a card of its own', () => {
  const css = read('game/parts/css/2026-12-18-chat-look.css');
  assert.equal((css.match(/\.rgc-dock\[data-ch="pp"\]\{--rgc-c:/g) || []).length, 3, 'light, dark by preference, dark by choice');
  assert.match(css, /\.rgc-dock\[data-ch="pp"\]\{--rgc-c:#6a2c8e;--rgc-ci:#fff\}/);
  assert.match(css, /\.rgc-dock\[data-ch="pp"\]\{--rgc-c:#c9a3f0;--rgc-ci:#1e0b2a\}/);
  const card = read('game/parts/css/2026-12-20-par-pari-chat.css');
  for (const c of ['.ppc-res', '.ppc-vs', '.ppc-chip', '.ppc-up', '.ppc-tabk']) assert.ok(card.includes(c), c);
});

test('the words of its tab, card and settings are in both dictionaries', () => {
  const es = between('/*ES_MORE*/const ES_MORE=', ';/*ES_MORE_END*/'), fr = between('/*FR_MORE*/const FR_MORE=', ';/*FR_MORE_END*/');
  const E = vm.runInNewContext('(' + es.slice(es.indexOf('=') + 1) + ')'), F = vm.runInNewContext('(' + fr.slice(fr.indexOf('=') + 1) + ')');
  const g = tabs(), t = g.RGPP.tx();
  for (const k of ['Par Pari chat', 'Show the Par Pari tab, where every ranked match of every region lands and players talk about them',
    t.lbl, t.ph, t.intro, t.empty, t.sub, 'Ranked match', 'A draw', 'Open Par Pari', 'Seals', 'moves up to', 'A computer nation', 'The cards in play']) {
    assert.ok(E.d[k], 'Spanish: ' + k); assert.ok(F.d[k], 'French: ' + k);
  }
});

/* the part itself, run with stand-ins for the game: a base rgcLineOf, rgcLine, rgcName, rgcTabLabel and rgcStarters to
   wrap, the lazy loader, flags by key, regions */
function part() {
  const asked = [], loads = [];
  const ctx = vm.createContext({
    window: {}, OBS: false, RGC: { open: true, menu: '', goto: '', ask: null }, rgcPaint() {},
    LZ: { mods: {}, bad: {}, ld: {} }, LZ_API: { ppcore: () => ({}) }, lzLoad: n => { loads.push(n); return Promise.resolve(); },
    RGC_FK_ID: /^[\w-]{8,32}$/, rgcFl: m => { asked.push(m.fk); return m.fk === 'flagkey-valoria' ? '{"c":"red"}' : ''; },
    rgwFlag: (fl, nm) => `<svg class="fake-flag" aria-label="Flag of ${nm}"></svg>`,
    REG_BY_ID: { meridian: { name: 'Meridian Reach' }, frostmarch: { name: 'Frostmarch' } }, REG: { id: 'meridian' }, natCan: () => true,
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    fmtDate: () => '20 Dec', fmtTime: () => '12:00', RGC_RX: [['hear', '👍', 'Hear, hear'], ['bravo', '👏', 'Bravo']],
    rgcWrite: () => '', rgcText: (x) => String(x).replace(/</g, '&lt;'), rgcRxs: m => m.rv ? '<ul class="rgc-rxs"></ul>' : '', rgcAsk: (m, nm) => `<p class="rgc-ask">${nm}</p>`,
    clFr: () => false, uiLang: () => 'en',
  });
  vm.runInContext(`
function rgcLineOf(d,w){const v=d.data()||{};return {id:d.id,a:String(v.a||''),nm:String(v.nm||''),x:String(v.x||''),t:Number(v.t)||0,tm:v.tm===true,sys:'',rv:v.rv||null,...(w?{w:true,ch:w}:{})};}
function rgcLine(m){return '<li class="plain">'+m.x+'</li>';}
function rgcName(m){return m.tm?'Edictum team':m.nm;}
function rgcTabLabel(k,l){return l;}
function rgcStarters(tab){return ['base '+tab];}
var heard=[];function rgcHear(reg,qs,wide){heard.push([reg,qs.docs.map(d=>d.id),wide]);}
` + read(PART) + ';this.out={PP_CHAT,ppChatLineIn,ppChatLine,ppChatCore,rgcLineOf:(d,w)=>rgcLineOf(d,w),rgcLine:(...a)=>rgcLine(...a),rgcName:m=>rgcName(m),rgcTabLabel:(k,l)=>rgcTabLabel(k,l),rgcStarters:t=>rgcStarters(t)};', ctx);
  return { ...ctx.out, ctx, asked, loads };
}
const MID = 'A1b2C3d4E5f6G7h8I9J0';
/* a result as functions/parpari.js writes it (docs/par-pari.md › The result line) */
const result = (o = {}) => ({
  a: 'parpari', nm: 'Par Pari', x: 'Valoria (Meridian Reach) beat Svoboda (Frostmarch) 3–2 in Par Pari.', t: 1_800_000_000_000, st: 'admin', tm: true, sys: 'pp',
  m: MID, w: 3, A: { u: 'uidValoria', nm: 'Valoria', rg: 'meridian', fk: 'flagkey-valoria', g: 1, gn: 'Parchment I', d: 24, up: 1 },
  B: { u: 'uidSvoboda', nm: 'Svoboda', rg: 'frostmarch', g: 0, gn: 'Paper III', d: -18 },
  c: [{ c: 'wealth+', w: 'a' }, { c: 'civil-', w: 'b' }, { c: 'pol+', w: 'a' }, { c: 'health+', w: '' }, { c: 'edu+', w: 'a' }], sc: [3, 2], win: 'a', ...o });
const doc = (v, id = ppLineId(MID)) => ({ id, data: () => v });

test('a result line is read as one only in the Par Pari chat, from the server, in either shape of its cards', () => {
  const P = part();
  const m = P.rgcLineOf(doc(result()), 'pp');
  assert.equal(m.sys, 'pp'); assert.ok(m.pp);
  assert.equal(m.pp.A.nm, 'Valoria'); assert.equal(m.pp.A.up, true); assert.equal(m.pp.B.d, -18); assert.equal(m.pp.B.fk, '');
  assert.deepEqual(JSON.parse(JSON.stringify(m.pp.c)), [['wealth+', 'a'], ['civil-', 'b'], ['pol+', 'a'], ['health+', ''], ['edu+', 'a']]);
  assert.deepEqual(JSON.parse(JSON.stringify(m.pp.sc)), [3, 2]); assert.equal(m.pp.win, 'a');
  assert.ok(P.asked.includes('flagkey-valoria'), 'its flags are asked for as it is heard');
  const old = P.ppChatLineIn(result({ c: [['wealth+', 'a'], ['civil-', 'x']] }));
  assert.deepEqual(JSON.parse(JSON.stringify(old.c)), [['wealth+', 'a'], ['civil-', '']], 'the pair shape is read too');
  assert.equal(P.rgcLineOf(doc(result()), 'world').sys, '', 'not in another chat');
  assert.equal(P.rgcLineOf(doc(result()), false).sys, '', 'not in a region’s chat');
  for (const bad of [{ a: 'bob' }, { tm: false }, { sys: 'all' }, { A: null }, { B: { nm: 'No uid' } }])
    assert.equal(P.ppChatLineIn(result(bad)), null, JSON.stringify(bad));
  assert.deepEqual(JSON.parse(JSON.stringify(P.ppChatLineIn(result({ c: [{ c: 'nonsense' }, { c: 'wealth+', w: 'b' }, 'x', null] })).c)), [['wealth+', 'b']], 'no card that is not one');
});

test('the card: both nations with flags, regions and groups, the score, the Seals, a laurel, the cards in play and the way to Par Pari', () => {
  const P = part(), m = P.rgcLineOf(doc(result()), 'pp');
  /* the rules are not here yet: the line's own words, no chips, and the rules asked for once */
  let h = P.rgcLine(m, false, null, 'uidSvoboda', false);
  assert.match(h, /^<li class="rgc-l rgc-sys ppc-res me"/, 'one of the two nations reads its own result');
  assert.match(h, /<p class="ppc-x"[^>]*>Valoria \(Meridian Reach\) beat Svoboda \(Frostmarch\) 3–2 in Par Pari\.<\/p>/);
  assert.ok(!/ppc-chip/.test(h), 'no chips until the rules are here');
  assert.deepEqual(P.loads, ['ppcore']); P.rgcLine(m, false, null, 'x', false); assert.deepEqual(P.loads, ['ppcore'], 'asked for once');
  assert.match(h, /class="fake-flag" aria-label="Flag of Valoria"/); assert.match(h, /rgc-nofl/, 'Svoboda has no flag key');
  assert.match(h, /data-act="visit" data-id="uidValoria" title="Open its page"/, 'a nation of this region opens here');
  assert.match(h, /data-act="visit" data-id="uidSvoboda" data-reg="frostmarch" title="Open its page in Frostmarch, read-only"/);
  assert.match(h, /Meridian Reach/); assert.match(h, /Parchment I/); assert.match(h, /Paper III/);
  assert.match(h, /<span class="ppc-d up">\+24<\/span>/); assert.match(h, /<span class="ppc-d down">−18<\/span>/);
  assert.match(h, /<span class="ppc-sc" aria-hidden="true"><b>3<\/b><span>–<\/span><b>2<\/b><\/span>/);
  assert.match(h, /ppc-side ppc-side-a win/); assert.match(h, /ppc-side ppc-side-b lost/);
  assert.match(h, /class="ppc-laurel"[\s\S]*<b data-no-tr="">Valoria<\/b> moves up to <b data-no-tr="">Parchment I<\/b>/);
  assert.match(h, /<a href="#parpari" data-act="go" data-v="parpari">Open Par Pari<\/a>/);
  assert.match(h, /Par Pari · <span>Ranked match<\/span>/);
  /* the rules arrive: the chips, titled and coloured by the side that took them, the words kept for screen readers */
  P.ctx.LZ.mods.ppcore = { ppCard };
  h = P.rgcLine(m, false, null, 'someone', false);
  assert.match(h, /<p class="u-sr"[^>]*>Valoria \(Meridian Reach\)/);
  assert.equal((h.match(/<li class="ppc-chip /g) || []).length, 5);
  assert.equal((h.match(/ppc-w-a/g) || []).length, 3); assert.equal((h.match(/ppc-w-b/g) || []).length, 1); assert.equal((h.match(/ppc-w-0/g) || []).length, 1);
  for (const id of ['wealth+', 'civil-', 'pol+', 'health+', 'edu+']) { const c = ppCard(id); assert.ok(h.includes(`ppc-k-${c.kind}`) && h.includes('>' + c.t.replace(/&/g, '&amp;') + '<'), id); }
  assert.match(h, /<span class="u-sr">: Svoboda<\/span>/); assert.match(h, /<span class="u-sr">: level<\/span>/);
  assert.ok(!/ppc-res me/.test(h), 'not a reader’s own result');
  /* a draw, with no promotion */
  const d = P.rgcLineOf(doc(result({ win: '', sc: [2, 2], A: { ...result().A, up: 0, d: 0 } })), 'pp');
  h = P.rgcLine(d, false, null, 'x', false);
  assert.match(h, /ppc-draw/); assert.match(h, /A draw/); assert.match(h, /±0/); assert.ok(!/ppc-laurel/.test(h)); assert.ok(!/ win"/.test(h));
  /* a computer nation: no page to open */
  const n = P.rgcLineOf(doc(result({ B: { u: 'npc-17', nm: 'Ostrava', rg: '', g: 0, gn: 'Paper I', d: -10, npc: 1 } })), 'pp');
  h = P.rgcLine(n, false, null, 'x', false);
  assert.match(h, /<b class="ppc-nm" data-no-tr="">Ostrava<\/b>/); assert.match(h, /A computer nation/);
});

test('a result in a theme: its name in the theme’s colours in the header, its cards by their themed names, the stat in the title', () => {
  const P = part(), hand = CORE.ppThemeCards('legion'), T = CORE.PP_THEME.legion;
  const m = P.rgcLineOf(doc(result({ th: 'legion', x: 'Valoria (Meridian Reach) beat Svoboda (Frostmarch) 3–2 in Par Pari, in the Legion.', c: hand.map((c, i) => ({ c, w: i % 2 ? 'b' : 'a' })) })), 'pp');
  assert.equal(m.pp.th, 'legion');
  let h = P.rgcLine(m, false, null, 'x', false);
  assert.ok(!/ppc-th/.test(h), 'no theme before the rules are here'); assert.match(h, /in Par Pari, in the Legion\.<\/p>/, 'the words say it');
  P.ctx.LZ.mods.ppcore = CORE;
  h = P.rgcLine(m, false, null, 'x', false);
  assert.ok(h.includes(`Ranked match</span> · <span class="ppc-th" style="--prt-a:${T.tone[0]};--prt-b:${T.tone[1]}">The Legion</span>`));
  const esc = x => x.replace(/&/g, '&amp;');
  for (const id of hand) {
    const c = CORE.ppCard(id), t = CORE.ppThemeCard('legion', id);
    assert.notEqual(t, c.t, id); assert.ok(h.includes(`<span class="ppc-ct">${esc(t)}</span>`), t); assert.ok(h.includes(`title="${esc(c.t + ' · ' + c.n)}"`), id + ': the stat in the title');
  }
  /* no theme, or a theme that is not one: the standard names, no header */
  for (const th of [undefined, 'Nope!', 'atlantis']) {
    const x = P.rgcLine(P.rgcLineOf(doc(result({ th })), 'pp'), false, null, 'x', false);
    assert.ok(!/ppc-th/.test(x), String(th)); assert.ok(x.includes(`<span class="ppc-ct">${esc(CORE.ppCard('wealth+').t)}</span>`), String(th));
  }
});

test('each side’s card back, as its Card Studio design draws it, once the rules are here', () => {
  const P = part();
  const m = P.rgcLineOf(doc(result({ A: { ...result().A, cd: { b: 'sunburst', t: 'gold', x: 'foil', zz: 'x', e: 7 } }, B: { ...result().B, cd: 'imperial' } })), 'pp');
  assert.deepEqual({ ...m.pp.A.cd }, { b: 'sunburst', t: 'gold', x: 'foil' }, 'piece names only');
  assert.equal(m.pp.B.cd, null, 'not a design');
  assert.ok(!/prp-mini/.test(P.rgcLine(m, false, null, 'x', false)), 'no backs before the rules');
  P.ctx.LZ.mods.ppcore = CORE;
  const h = P.rgcLine(m, false, null, 'x', false);
  assert.equal((h.match(/class="prp-mini ppc-mini /g) || []).length, 2, 'a back on each side');
  assert.match(h, /class="prp-mini ppc-mini prp-fx-foil" title="Valoria’s cards"><svg/);
  assert.ok(h.includes(CORE.PP_TONES.gold[0]), 'in its colours');
  assert.ok(h.includes(CORE.ppBackSvg(null, 'Svoboda')), 'the classic back for a side with no design');
  /* a piece the server never sends draws the classic piece */
  const odd = P.rgcLineOf(doc(result({ A: { ...result().A, cd: { b: '<img src=x onerror=1>' } } })), 'pp');
  const o = P.rgcLine(odd, false, null, 'x', false);
  assert.ok(!/<img|onerror/.test(o)); assert.ok(o.includes(CORE.ppBackSvg(null, 'Valoria')));
});

test('it takes reactions and answers like any line; staff remove it; an answer quotes Par Pari', () => {
  const P = part(), m = P.rgcLineOf(doc(result({ rv: { uidX: 'hear' } })), 'pp');
  P.ctx.RGC.menu = m.id;
  let h = P.rgcLine(m, false, null, 'uidX', false);
  assert.match(h, /data-rgc="react" data-id="[^"]+" data-k="hear" aria-pressed="true"/, 'the reader’s own reaction');
  assert.match(h, /data-rgc="react" data-id="[^"]+" data-k="bravo" aria-pressed="false"/);
  assert.match(h, /data-rgc="reply" data-id="[^"]+">Answer<\/button>/);
  assert.ok(!/del-ask/.test(h), 'a player does not remove it'); assert.ok(!/data-rgc="report"/.test(h), 'nor report the server’s line');
  assert.match(h, /<ul class="rgc-rxs">/, 'its reactions show under it');
  assert.match(P.rgcLine(m, false, null, 'mod', true), /data-rgc="del-ask" data-id="[^"]+">Remove the line<\/button>/, 'staff remove it');
  P.ctx.RGC.ask = { k: 'del', id: m.id };
  assert.match(P.rgcLine(m, false, null, 'mod', true), /<p class="rgc-ask">Par Pari<\/p>/);
  P.ctx.OBS = true; P.ctx.RGC.menu = '';
  assert.ok(!/rgc-more/.test(P.rgcLine(m, false, null, 'x', false)), 'an observer has nothing to do with it');
  P.ctx.OBS = false;
  assert.equal(P.rgcName(m), 'Par Pari', 'answering names it Par Pari, not the Edictum team');
  assert.equal(P.rgcName({ tm: true, nm: 'Edictum team' }), 'Edictum team');
  assert.equal(P.rgcLine({ id: 'x', x: 'hello', sys: '' }), '<li class="plain">hello</li>', 'any other line as before');
});

test('the tab wears a star only while a mention waits unread there, and a quiet Par Pari chat suggests its own first lines', () => {
  const P = part();
  /* 21 Dec 2026 (the owner): no mark on the tab unless someone is mentioned */
  let named = 0, tab = 'world';
  Object.assign(P.ctx, { RGPP: { reg: 'pp' }, rgwNamedUnread: C => C === P.ctx.RGPP ? named : 0, rgcTab: () => tab });
  assert.equal(P.rgcTabLabel('pp', 'Par Pari'), 'Par Pari');
  named = 2;
  assert.match(P.rgcTabLabel('pp', 'Par Pari'), /^<span class="rgc-amk ppc-tabk" title="Someone mentioned you" aria-hidden="true"><svg[\s\S]*<\/span>Par Pari$/);
  tab = 'pp';
  assert.equal(P.rgcTabLabel('pp', 'Par Pari'), 'Par Pari', 'not while the Par Pari chat is being read');
  tab = 'world'; P.ctx.rgwNamedUnread = () => { throw new Error('not loaded'); };
  assert.equal(P.rgcTabLabel('pp', 'Par Pari'), 'Par Pari');
  assert.equal(P.rgcTabLabel('world', 'World'), 'World');
  assert.deepEqual([...P.rgcStarters('pp')], ['👋 Good luck this week, everyone!', 'Who else is still in Paper?', 'Which two cards did you pick this week?']);
  assert.deepEqual([...P.rgcStarters('world')], ['base world']);
  P.ctx.uiLang = () => 'es'; assert.match(P.rgcStarters('pp')[0], /Suerte/);
  P.ctx.clFr = () => true; assert.match(P.rgcStarters('pp')[0], /Bonne chance/);
});

test('the part is in the game, after the chat it wraps', () => {
  const i = html.indexOf('function ppChatLine('), j = html.indexOf('function rgcStarters(tab){');
  assert.ok(i > 0 && j > 0 && j < i, 'the chat look’s starters come first, so the Par Pari ones wrap them');
  assert.ok(html.indexOf('LZ_API.ppcore=') > 0, 'the page’s part lends the rules');
  assert.ok(!/\/\*@eager/.test(read(PART)), 'lazy by default: its wrappers stay in the game by themselves');
});

test('Par Pari’s shout-outs: a promotion, the champions and the Cup, read only from the server, in the Par Pari chat, drawn as its own', () => {
  const P = part();
  const shout = (o = {}) => ({ a: 'parpari', nm: 'Par Pari', x: 'Valoria (Meridian Reach) moved up to Bronze.', t: 1_800_000_000_000, st: 'admin', tm: true, sys: 'pps', k: 'up', u: 'uidValoria', ...o });
  const m = P.rgcLineOf(doc(shout(), 'ppsupa000000000000000'), 'pp');
  assert.equal(m.sys, 'pps'); assert.equal(m.ppk, 'up');
  let h = P.rgcLine(m, false, null, 'uidX', false);
  assert.match(h, /^<li class="rgc-l rgc-sys rgc-cast ppc-shout ppc-shout-up"/);
  assert.match(h, /<span>Par Pari · <span>Promotion<\/span><\/span>/);
  assert.match(h, /Valoria \(Meridian Reach\) moved up to Bronze\. <a href="#parpari" data-act="go" data-v="parpari">Open Par Pari<\/a>/);
  assert.match(h, /class="ppc-laurel"/, 'a laurel for a promotion');
  assert.match(h, /data-rgc="menu" data-id="[^"]+" aria-expanded="false"/);
  P.ctx.RGC.menu = m.id; h = P.rgcLine(m, false, null, 'uidX', false);
  assert.match(h, /data-rgc="react"/, 'it takes reactions'); assert.match(h, /data-rgc="reply"[^>]*>Answer</, 'and answers');
  assert.doesNotMatch(h, /Remove the line/, 'only staff remove it');
  assert.match(P.rgcLine(m, false, null, 'uidX', true), /Remove the line/);
  assert.equal(P.rgcName(m), 'Par Pari', 'an answer quotes Par Pari');
  assert.equal(P.rgcLineOf(doc(shout({ k: 'champ' })), 'pp').ppk, 'champ', 'and the champions and the Cup');
  assert.equal(P.rgcLineOf(doc(shout({ k: 'cup' })), 'pp').ppk, 'cup');
  for (const bad of [{ a: 'bob' }, { tm: false }, { k: 'what' }, { k: 'upset' }]) assert.equal(P.rgcLineOf(doc(shout(bad)), 'pp').sys, '', JSON.stringify(bad));
  assert.equal(P.rgcLineOf(doc(shout()), 'world').sys, '', 'never in the World chat');
  assert.equal(P.rgcLineOf(doc(shout()), false).sys, '', 'nor in a region’s');
});

test('nothing of Par Pari’s in a region’s chat (24 December 2026): the server tells its own chat only, and the lines told before are left out as a region’s chat is heard', async () => {
  const src = read('functions/parpari.js');
  /* every line the server writes: rchat/pp; a region's chat is named only where a closed account's old lines go */
  assert.ok((src.match(/(tx|b)\.set\(db\.doc\('rchat\/pp\/chat\/' \+/g) || []).length >= 6, 'the matches, two promotions, the Cup, the champion, the regions’ best');
  assert.doesNotMatch(src, /\.set\(db\.doc\([`']rchat\/(?!pp\/)/);
  const { ppShouts } = await import('../functions/parpari.js');
  const A = { u: 'a', nm: 'Low', rg: 'meridian', g: 1, s: 300 }, B = { u: 'b', nm: 'High', rg: 'frostmarch', g: 1, s: 900 };
  assert.deepEqual(ppShouts({ A, B, sa: 3, sb: 0, win: 'a', foe: true }), [], '600 Seals above, and nobody is told');
  assert.deepEqual(ppShouts({ A: { ...A, up: 1, g: 2 }, B }), [{ k: 'up', side: 'a', u: 'a', x: 'Low (Meridian Reach) moved up to Vellum.' }], 'a promotion is, with its region');
  assert.deepEqual(ppShouts({ A: { ...A, up: 1, g: 1 }, B: { ...B, up: 1, g: 3, npc: 1 } }), [], 'not to Parchment, nor a computer nation’s');
  const P = part(), d = ([id, v]) => ({ id, data: () => v }), pps = { a: 'parpari', sys: 'pps', tm: true };
  P.ctx.rgcHear('meridian', { docs: [['ppsupsetwAbC123456789', { ...pps, k: 'upset' }], ['x1', { a: 'u1', x: 'Par Pari, anyone?' }], ['ppsupaAbC12345678900', { ...pps, k: 'up' }], ['ppscup3meridian00000', { ...pps, k: 'cup' }],
    ['x2', { a: 'u2', sys: 'found' }], ['x3', undefined]].map(d) }, true);
  assert.deepEqual(JSON.parse(JSON.stringify(P.ctx.heard)), [['meridian', ['x1', 'x2', 'x3'], true]], 'every other line stays');
});

test('each region’s best of a season: five to a line, the most Seals first, no line longer than the chat shows, and a name that leaves changes only its own', async () => {
  const { ppBestLines, PP_BESTS } = await import('../functions/parpari.js');
  assert.deepEqual(ppBestLines(0, {}), []);
  assert.deepEqual(ppBestLines(0, { meridian: { u: 'a', nm: 'Valoria', s: 1830 }, frostmarch: { u: 'b', nm: 'Brine', s: 2100 }, x: null }).map(o => o.x),
    ['Each region’s best in the preseason: Brine (Frostmarch, 2100) · Valoria (Meridian Reach, 1830)']);
  /* every region of the game, the longest names a nation may have, in a season of four numerals */
  const REGS = [...DATA.regions, DATA.hidden].filter(Boolean).map(r => r.id), rg = Object.fromEntries(REGS.map((id, i) => [id, { u: 'u' + i, nm: 'W'.repeat(80), s: 20000 - i }]));
  const L = ppBestLines(8, rg);
  assert.equal(L.length, Math.ceil(REGS.length / PP_BESTS)); assert.match(L[0].x, /^Each region’s best in Season VIII: /);
  for (const o of L) assert.ok(o.x.length <= 300, o.x.length + ' characters: ' + o.x);
  assert.match(html, /RGC_TEXT=300\b/, 'what a line of the chat shows');
  /* one id a line, whatever the season */
  const ids = [0, 1, 10, 11].flatMap(k => ppBestLines(k, rg).map(o => o.id));
  assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every(id => /^ppsbest[a-z0-9]{13}$/.test(id)));
  /* a closed account: its line only, in the same place */
  const M = ppBestLines(8, { ...rg, [REGS[7]]: { ...rg[REGS[7]], u: '', nm: 'A former nation' } });
  assert.deepEqual(M.map((o, i) => o.x !== L[i].x), L.map((o, i) => i === Math.floor(7 / PP_BESTS))); assert.match(M[1].x, /A former nation/);
});
