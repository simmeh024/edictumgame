// The chat's categories (5 Dec 2026), in the parts that need no database: each region's activity record and who may
// roam the regions' chats (functions/regionchat.js), a help question counting each answerer once and closing with its
// first answer (functions/regionchat.js, functions/mentors.js mtChatSolved), and the page's categories (game/edictum.html,
// "the channels in categories"): which channel goes where, in which order, which one a category's tab opens.
// The flows, with the emulators and a browser, are test/chat-categories-e2e.mjs; the rules, test/rules.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { rcActNext, rcActDay, RC_ACT_HOURS, rcRoams, rcAsks, rcAnswerers, rcFirstAnswer, RC_QA_MAX } from '../functions/regionchat.js';
import { mtChatSolved } from '../functions/mentors.js';
import { gameSource } from '../game/source.mjs';

const HR = 3600000, NOW = 1_800_000_000_000, H = Math.floor(NOW / HR);
const snap = o => ({ get: k => o[k] });

test('a region’s activity counts its lines by the hour and keeps only the last day', () => {
  const a = rcActNext(null, NOW);
  assert.deepEqual(a, { t: NOW, h: { [H]: 1 } });
  const b = rcActNext(a, NOW + 1000);
  assert.equal(b.h[H], 2); assert.equal(b.t, NOW + 1000);
  const old = { t: NOW - 30 * HR, h: { [H - 30]: 9, [H - RC_ACT_HOURS]: 4, [H - RC_ACT_HOURS + 1]: 3, [H - 2]: 5, junk: 7, [H + 5]: 2 } };
  const c = rcActNext(old, NOW);
  assert.deepEqual(Object.keys(c.h).map(Number).sort(), [H - RC_ACT_HOURS + 1, H - 2, H].sort(), 'older than a day, from the future and not an hour are gone');
  assert.equal(rcActDay(c, NOW), 3 + 5 + 1);
  assert.equal(rcActDay(c, NOW + 25 * HR), 0, 'a day later it is quiet');
  assert.equal(rcActDay(null, NOW), 0);
  assert.equal(rcActNext({ t: NOW + 5000, h: {} }, NOW).t, NOW + 5000, 'the newest line is never set back');
  assert.equal(rcActNext({ h: { [H]: -3 } }, NOW).h[H], 1, 'a nonsense count starts again');
});

test('mentors, ambassadors, moderators and admins roam the regions’ chats; players do not', () => {
  assert.ok(rcRoams({ admin: true }, false)); assert.ok(rcRoams({ mod: true }, false)); assert.ok(rcRoams({ amb: true }, false));
  assert.ok(rcRoams({ uid: 'm' }, true), 'a mentor by their record');
  assert.ok(!rcRoams({ uid: 'p' }, false)); assert.ok(!rcRoams(null, true));
});

test('a help question is a newcomer’s (q) or a line asking for help (hq), and each answerer counts once', () => {
  assert.ok(rcAsks(snap({ q: true }))); assert.ok(rcAsks(snap({ hq: true }))); assert.ok(!rcAsks(snap({ x: 'hi' }))); assert.ok(!rcAsks(null));
  const s = snap({ q: true, qa: ['u1', 7, 'u2'] });
  assert.deepEqual(rcAnswerers(s), ['u1', 'u2']);
  assert.ok(!rcFirstAnswer(s, 'u1')); assert.ok(rcFirstAnswer(s, 'u3'));
  assert.ok(rcFirstAnswer(snap({ q: true }), 'u1'), 'an old line with no list');
  assert.ok(RC_QA_MAX >= 20);
});

test('another’s answer in the chat closes the request a mentor took from it, and says so', () => {
  const r = mtChatSolved({ st: 'claimed', m: 'mia', msgs: [] }, 'Bobland', NOW);
  assert.equal(r.st, 'solved'); assert.equal(r.sv, NOW); assert.equal(r.la, NOW);
  assert.match(JSON.stringify(r.msgs), /Bobland answered it in the chat, so it is closed/);
  assert.match(JSON.stringify(mtChatSolved({ st: 'open', msgs: [] }, '', NOW).msgs), /Someone answered/);
});

const html = gameSource();
const j = v => JSON.parse(JSON.stringify(v)); /* the page's arrays are of another realm */
const slice = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, 'the page has ' + a.slice(0, 40)); return html.slice(i, j); };
const cats = slice('\nconst RGC_CATS=', '\n/* may this player read');
const ctx = vm.createContext({});
vm.runInContext([
  'let TABS=[],LS={};const rgcIsAl=k=>/^ally/.test(k);const rgcTabs=()=>TABS;const rgcLS=(k,v)=>v===undefined?LS[k]:(LS[k]=v);',
  cats,
  'this.set=t=>{TABS=t;};this.ls=LS;Object.assign(this,{RGC_CATS,rgcCatOf,rgcCats,rgcFlat,rgcCatPick,rgcChName});',
].join('\n'), ctx);

test('each channel has its category: Region, World (the Par Pari chat in it since 21 Dec 2026), Staff, Alliance, Happenings', () => {
  const C = Object.fromEntries(['region', 'world', 'pp', 'fr', 'es', 'wac', 'amb', 'mentors', 'ally', 'ally-trade', 'haps'].map(k => [k, ctx.rgcCatOf(k)]));
  assert.deepEqual(C, { region: 'region', world: 'world', pp: 'world', fr: 'world', es: 'world', wac: 'world', amb: 'staff', mentors: 'staff', ally: 'ally', 'ally-trade': 'ally', haps: 'haps' });
  assert.deepEqual(j(ctx.RGC_CATS.map(c => c[0])), ['region', 'world', 'staff', 'ally', 'haps']);
});

test('the categories in order, each with its channels, the empty ones left out, and Alt+N following them', () => {
  /* rgcTabs's own order (as it was, a flat row): Region, World, Ambassadors, Council, Mentors, alliances, Happenings */
  ctx.set([['region', 'Region'], ['world', 'World'], ['amb', 'Ambassadors'], ['wac', 'Council'], ['mentors', 'Mentors'], ['ally', 'Concordia', 'CON'], ['ally-trade', 'MTB', 'MTB', 'trade'], ['haps', 'Happenings']]);
  const c = j(ctx.rgcCats().map(([k, , L]) => [k, L.map(t => t[0])]));
  assert.deepEqual(c, [['region', ['region']], ['world', ['world', 'wac']], ['staff', ['amb', 'mentors']], ['ally', ['ally', 'ally-trade']], ['haps', ['haps']]]);
  assert.deepEqual(j(ctx.rgcFlat()), ['region', 'world', 'wac', 'amb', 'mentors', 'ally', 'ally-trade', 'haps']);
  /* a player: Region, World, Happenings, as three plain tabs */
  ctx.set([['region', 'Region'], ['world', 'World'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats().map(c => [c[0], c[2].length])), [['region', 1], ['world', 1], ['haps', 1]]);
  /* French players: the French chat sits in World after the World chat */
  ctx.set([['region', 'Region'], ['fr', 'Français'], ['world', 'World'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats()[1][2].map(t => t[0])), ['world', 'fr']);
  /* Spanish players (19 Dec 2026): the Spanish chat after it, and after the French one for a player who reads both */
  ctx.set([['region', 'Region'], ['es', 'Español'], ['world', 'World'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats()[1][2].map(t => t[0])), ['world', 'es']);
  ctx.set([['region', 'Region'], ['es', 'Español'], ['fr', 'Français'], ['world', 'World'], ['wac', 'Council'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats()[1][2].map(t => t[0])), ['world', 'fr', 'es', 'wac']);
  /* the Par Pari chat (20 Dec 2026), every player's: in the World list since 21 Dec 2026 (the owner), last in it, so a
     player's World is a list (World chat, Par Pari) and the Alt numbers stay Region 1, World 2, Par Pari 3, Happenings 4 */
  ctx.set([['region', 'Region'], ['world', 'World'], ['es', 'Español'], ['pp', 'Par Pari'], ['fr', 'Français'], ['wac', 'Council'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats()[1][2].map(t => t[0])), ['world', 'fr', 'es', 'wac', 'pp']);
  assert.deepEqual(j(ctx.rgcFlat()), ['region', 'world', 'fr', 'es', 'wac', 'pp', 'haps']);
  ctx.set([['region', 'Region'], ['world', 'World'], ['pp', 'Par Pari'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats().map(c => [c[0], c[2].length])), [['region', 1], ['world', 2], ['haps', 1]]);
  assert.deepEqual(j(ctx.rgcFlat()), ['region', 'world', 'pp', 'haps']);
  /* staff: the Par Pari chat stays in World, before the Staff and Alliance channels */
  ctx.set([['region', 'Region'], ['world', 'World'], ['amb', 'Ambassadors'], ['wac', 'Council'], ['ally', 'Concordia', 'CON'], ['pp', 'Par Pari'], ['haps', 'Happenings']]);
  assert.deepEqual(j(ctx.rgcCats().map(([k, , L]) => [k, L.map(t => t[0])])), [['region', ['region']], ['world', ['world', 'wac', 'pp']], ['staff', ['amb']], ['ally', ['ally']], ['haps', ['haps']]]);
});

test('a category’s tab opens the channel last read in it, while it is still there', () => {
  const L = [['world', 'World'], ['wac', 'Council']];
  assert.equal(ctx.rgcCatPick('world', L), 'world');
  ctx.ls['edictum.rgc.cat.world'] = 'wac';
  assert.equal(ctx.rgcCatPick('world', L), 'wac');
  assert.equal(ctx.rgcCatPick('world', [['world', 'World']]), 'world', 'no seat on the Council any more');
  assert.equal(ctx.rgcChName(['world', 'World']), 'World chat');
  assert.equal(ctx.rgcChName(['wac', 'Council']), 'Council');
});

test('the page reads the regions’ activity, and only roaming roles see the Region list', () => {
  assert.match(html, /S\.db\.collection\('rchat'\)\.where\('t','>',now-3\*DAY\)/);
  assert.match(html, /function rgcRoam\(\)\{if\(PV\|\|OBS[^}]*mtrMay\(\)\)/);
  assert.match(html, /\.rgc-hside \.rgc-mtr\{/, '“Questions waiting” is small, under the Discord button');
});

test('the mentor pill has its own colours in dark and light, and turns orange while questions wait', () => {
  assert.match(html, /\.rgc-mtr\{--mtr-fg:#0b3a63;--mtr-bg:#e4f0fa;/, 'light colours');
  assert.match(html, /@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\) \.rgc-mtr\{--mtr-fg:#d2e9fc;--mtr-bg:#11304a;/, 'dark colours when the device is dark');
  assert.match(html, /:root\[data-theme="dark"\] \.rgc-mtr\{--mtr-fg:#d2e9fc;--mtr-bg:#11304a;/, 'dark colours when dark is picked in Settings');
  assert.doesNotMatch(html, /\.rgc-mtr\{[^}]*#0d3f6b 80%,var\(--ink\)/, 'no navy mixed into the dark theme’s light ink');
  assert.match(html, /\.rgc-mtr\.on\{color:var\(--mtr-hot-fg\)/);
  assert.match(html, /b\.classList\.toggle\('on',!!\(may&&n\)\)/);
});
