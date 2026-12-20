// The Spanish chat (19 Dec 2026): the French chat's twin for the nations that play in Spanish (functions/regionchat.js,
// RC_ES, rchat/es/chat), shown on its own tab, Español, when the interface is in Spanish or the player turned it on in
// Settings › Chat (dmx.rs), and in the admin portal's Region chats for staff whatever their language.
// Run with: node --test test/spanish-chat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { RC_SHARED, RC_ES, RC_FR, rcShared } from '../functions/regionchat.js';
import { MT_CHAT_SHARED } from '../functions/mentors.js';
import { ccChats } from '../functions/colloquium.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a + ' is in the game'); return html.slice(i, j); };

test('the server: a shared chat named es, after the French one, open to help questions and proclamations', () => {
  assert.equal(RC_ES, 'es');
  assert.ok(rcShared('es'));
  assert.equal(RC_SHARED.indexOf(RC_ES), RC_SHARED.indexOf(RC_FR) + 1);
  assert.ok(MT_CHAT_SHARED.includes('es'), 'the Mentor Desk lists its help questions');
  assert.ok(ccChats(new Set(['meridian'])).includes('es'), 'a Colloquium proclamation goes there');
  const rc = read('functions/regionchat.js');
  assert.match(rc, /\[RC_ES\]: \['s', 'sh'\]/, 'paced on its own');
  assert.match(rc, /\[RC_ES\]: 'the Spanish chat'/, 'named in messages and the audit log');
  const L = read('functions/letters.js');
  assert.match(L, /es: 'the Spanish chat'/);
  assert.match(L, /\(chan === 'es' && c\.rs === 0\)/, 'no push for a player who turned the Español tab off');
  assert.match(L, /rf: x\.rf, rs: x\.rs[, }]/);
});

test('the rules: every player with a nation reads it, as the world and French chats', () => {
  for (const f of ['firestore.rules', 'firestore.forbidden.rules']) {
    const r = read(f);
    assert.equal((r.match(/reg in \['world', 'fr', 'es', 'pp'\]/g) || []).length, 3, f + ': its lines, their pictures and its pinned line');
  }
});

/* the shared chats and whether the Español tab is wanted, run with stand-ins for the game */
function game(lang, obs = false) {
  const ctx = vm.createContext({ OBS: obs, uiLang: () => lang, dmx: n => (n && n.dmx) || {} });
  vm.runInContext(between('const RGW={', '/* the Edictum team') + '\n' + between('function rgeWant(', 'function rgeOn(') + ';this.out={RGW,RGF,RGE,RGS,rgsOf,rgeWant};', ctx);
  return ctx.out;
}

test('the Español tab follows the language until the player chooses, then keeps the choice', () => {
  const en = game('en'), fr = game('fr'), es = game('es');
  assert.equal(en.rgeWant({}), false, 'in English: off');
  assert.equal(fr.rgeWant({}), false, 'in French: off');
  assert.equal(es.rgeWant({}), true, 'in Spanish: on by itself');
  assert.equal(en.rgeWant({ dmx: { rs: 1 } }), true, 'turned on in English');
  assert.equal(es.rgeWant({ dmx: { rs: 0 } }), false, 'turned off in Spanish');
  assert.equal(es.rgeWant({ dmx: { rf: 0 } }), true, 'the French choice is the French tab’s alone');
  assert.equal(es.rgeWant(null), true, 'no nation: the language decides');
  assert.equal(game('es', true).rgeWant({ dmx: { rs: 0 } }), true, 'observing another region: the staff member’s language decides');
});

test('the Spanish chat says the same things as the others, in Spanish when the interface is', () => {
  const en = game('en'), es = game('es');
  assert.equal(en.rgsOf('es'), en.RGE);
  assert.equal(JSON.stringify(en.RGS.map(C => C.reg)), '["world","fr","es","pp","amb","wac","mentors"]');
  const keys = Object.keys(en.RGW.tx()).sort();
  for (const g of [en, es]) assert.deepEqual(Object.keys(g.RGE.tx()).sort(), keys);
  assert.equal(en.RGE.tx().tab, 'Español'); assert.equal(es.RGE.tx().tab, 'Español');
  assert.equal(en.RGE.tx().the, 'the Spanish chat'); assert.equal(es.RGE.tx().the, 'the Spanish chat', 'inside the game’s English sentences');
  assert.equal(es.RGE.tx().eye, 'Chat en español');
  assert.match(es.RGE.tx().intro, /Escribe en español/);
  assert.equal(es.RGE.tx().subN(1), '1 región conversa hoy'); assert.equal(es.RGE.tx().subN(4), '4 regiones conversan hoy');
  assert.equal(en.RGE.tx().subN(3), '3 regions talking today');
  assert.ok(!/\bvosotros\b|\bvuestr/i.test(JSON.stringify(es.RGE.tx())), 'Latin American Spanish');
});

test('the drawer, the settings, the bell, reports and the admin portal all know the Spanish chat', () => {
  assert.match(html, /const rgsOn=C=>C===RGF\?rgfOn\(\):C===RGE\?rgeOn\(\)/);
  assert.match(html, /<section class="sg-card" id="set-chat-es"><h3 class="sg-ch">Spanish chat<\/h3>/);
  assert.match(html, /data-rgc="set-es"\$\{rgeWant\(n\)\?' checked':''\}/);
  assert.match(html, /else if\(a==='set-es'\)\{const on=el\.checked;dmSet\(x=>\{x\.rs=on\?1:0;\}\);rgcConnect\(\);rgcBadge\(\);\}/);
  assert.match(html, /if\(x\.rs===0\|\|x\.rs===1\)r\.rs=x\.rs;/, 'dmxClean keeps the choice');
  assert.match(html, /h==='chat\/es'/, '#chat/es (a push’s link) opens the tab');
  assert.match(html, /location\.hash==='#chat\/es'/);
  assert.match(html, /m\.reg==='es'\?'the Spanish chat'/, 'the bell names it');
  assert.match(html, /const ACX_ES=\{id:'es',name:'Spanish chat',the:'the Spanish chat',chip:'In Spanish'\}/);
  assert.match(html, /\/\^rc:es:\/\.test\(p\)\?'Spanish chat'/, 'the Reports queue names a Spanish chat line');
  assert.match(html, /'set-chat-es':'nat'/);
  assert.match(html, /\{v:'focus:set-chat-es',l:'Spanish chat'/, 'the settings search finds it');
  assert.match(html, /const RGC_CH_ORDER=\['region','world','pp','fr','es',/);
  assert.match(read('game/lazy/mentor.js'), /q\.rc==='es'\?'the Spanish chat'/);
});

test('its look: a colour of its own in both themes, and Spanish starters whatever the interface', () => {
  const css = read('game/parts/css/2026-12-18-chat-look.css');
  assert.equal((css.match(/\.rgc-dock\[data-ch="es"\]\{--rgc-c:/g) || []).length, 3, 'light, dark by preference, dark by choice');
  const cl = between('function rgcStarters(tab){', 'function rgcLookQuiet(');
  const ctx = vm.createContext({ uiLang: () => 'en', clFr: () => false, REGION: 'The Meridian Reach', rgcHomeIn: () => 'the Meridian Reach', rgcIsAl: k => /^ally/.test(k) });
  vm.runInContext(cl + ';this.s=rgcStarters;', ctx);
  assert.match(ctx.s('es')[0], /¡Hola desde Meridian Reach!/);
  assert.match(ctx.s('world')[0], /Hello from the Meridian Reach/);
  ctx.clFr = () => true;
  assert.match(ctx.s('es')[0], /¡Hola desde/, 'Spanish in the Spanish chat even in the French interface');
  assert.match(ctx.s('fr')[0], /Bonjour depuis/);
});

test('the words of its card and drawer are in both dictionaries', () => {
  const es = between('/*ES_MORE*/const ES_MORE=', ';/*ES_MORE_END*/'), fr = between('/*FR_MORE*/const FR_MORE=', ';/*FR_MORE_END*/');
  const E = vm.runInNewContext('(' + es.slice(es.indexOf('=') + 1) + ')'), F = vm.runInNewContext('(' + fr.slice(fr.indexOf('=') + 1) + ')');
  for (const k of ['Spanish chat', 'Show the Español tab, where the nations that play in Spanish talk, from every region',
    'It shows by itself when the game is in Spanish (Settings › Display › Language).']) {
    assert.ok(E.d[k], 'Spanish: ' + k); assert.ok(F.d[k], 'French: ' + k);
  }
  assert.ok(E.d['It is on because the game is in Spanish (Settings › Display › Language).']);
  for (const k of ['Write to the Spanish chat', 'Write in Spanish…', 'The nations of every region, in Spanish', 'No lines yet. Say hola to every region.']) assert.ok(F.d[k], 'French: ' + k);
  for (const k of ['Write to the French chat', 'Write in French…', 'The nations of every region, in French', 'Every region', 'Write to every region…']) assert.ok(E.d[k], 'Spanish: ' + k);
});

test('privacy and terms name the Spanish chat, in English and in Spanish', () => {
  assert.match(read('src/privacy.html'), /French chat, Spanish chat and Par Pari chat\.<\/strong>/);
  assert.match(read('src/privacidad.html'), /chat francés, chat en español y chat de Par Pari\.<\/strong>/);
  assert.match(read('src/terms.html'), /region, world, French, Spanish and Par Pari chats/);
  assert.match(read('src/terminos.html'), /mundial, francés, en español y de Par Pari/);
});
