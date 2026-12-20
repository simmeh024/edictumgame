// The Mentor Desk's page helpers (game/edictum.html, "the Mentor Desk"), in the parts that need no database: who wears
// the light blue pill and when the Mentor of the Month's gold star shows, who counts as online, every letter from the
// team reading whole, the board's help marks, and the hooks the rest of the page reaches for with typeof guards.
// The flows, with the emulators and a browser, are test/mentors-e2e.mjs; the server's rules are test/mentors.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const slice = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, 'the page has ' + a.slice(0, 40)); return html.slice(i, j); };
const DAY = 86400000;
const head = slice('/* ───────── the Mentor Desk (5 Dec 2026)', '\n/* ── listening ── */');
const letter = slice('\nfunction mtrLetter(', '\nDM_SOURCES.push(n=>{try{mtrListen();');
const board = slice('\nfunction mtrCbMark(', '\ncbArticle=(f=>');
const ctx = vm.createContext({});
vm.runInContext([
  'const DAY=' + DAY + ';let PV=false,OBS=false;',
  'const esc=v=>String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]));',
  'const S={uid:"me",mode:"world",isOwner:false,isAmb:false,mentors:new Set(),ambs:new Set(),staff:new Set()};',
  'const myId=()=>S.uid;const isAmbId=id=>S.ambs.has(id);const isStaff=id=>S.staff.has(id);const isModId=()=>false;',
  'const findNation=id=>null;const dmFind=id=>null;const xnLoad=()=>{};const uiLang=()=>"en";const rel=()=>"a moment ago";',
  head, letter, board,
  'this.S=S;this.MTR=MTR;this.set=(k,v)=>{if(k==="PV")PV=v;else OBS=v;};',
  'Object.assign(this,{isMentorId,mtrMotm,mtrMonthKey,mtrLastMonth,mentorPillOf,mtrPillOf,mtrMay,mtrAmb,mtrFar,mtrOnline,mtrLetter,mtrCbMark,MT_TOPICS,MT_TEAM,MT_OPEN_MAX,MENTOR_SVG});',
].join('\n'), ctx);

test('a mentor is whoever the mentors list holds, and mentorish takes in ambassadors and admins', () => {
  ctx.S.mentors = new Set(['m1']); ctx.S.ambs = new Set(['a1']);
  assert.ok(ctx.isMentorId('m1')); assert.ok(!ctx.isMentorId('a1')); assert.ok(!ctx.isMentorId(''));
  ctx.S.uid = 'm1'; assert.ok(ctx.mtrMay(), 'a mentor'); assert.ok(!ctx.mtrAmb(), 'is not an ambassador');
  ctx.S.uid = 'a1'; assert.ok(ctx.mtrMay() && ctx.mtrAmb(), 'an ambassador is a mentor and more');
  ctx.S.uid = 'p1'; assert.ok(!ctx.mtrMay(), 'a player is not');
  ctx.S.isOwner = true; assert.ok(ctx.mtrMay() && ctx.mtrAmb(), 'an admin is both'); ctx.S.isOwner = false;
  ctx.S.uid = 'm1'; ctx.set('PV', true); assert.ok(!ctx.mtrMay(), 'never in a preview'); ctx.set('PV', false);
  ctx.S.mode = 'local'; assert.ok(!ctx.mtrMay(), 'nor on a local save'); ctx.S.mode = 'world';
});

test('a letter from another region is kept from a mentor or ambassador, or by one', () => {
  ctx.S.uid = 'p1';
  assert.ok(ctx.mtrFar('m1') && ctx.mtrFar('a1'), 'from a mentor or an ambassador');
  assert.ok(!ctx.mtrFar('p2'), 'not from any player');
  ctx.S.uid = 'm1'; assert.ok(ctx.mtrFar('p2'), 'a mentor reads their far replies');
});

test('the pill is light blue, says Edictum Mentor, and survives the chat’s small round badge', () => {
  ctx.MTR.month = null;
  const p = ctx.mentorPillOf('m1');
  assert.match(p, /class="staff-pill mentor"/); assert.match(p, /Edictum Mentor<\/span>$/);
  assert.match(p, /<\/svg>([^<]+)<\/span>$/, 'rgcRoleIc keeps its words for screen readers');
  assert.equal(ctx.mtrPillOf('p2'), '', 'a player has none');
  assert.match(html, /\.staff-pill\.mentor\{background:#cde6f8/, 'light blue, beside the ambassadors’ blue');
});

test('Mentor of the Month wears the gold star for the whole month after the month won, and only then', () => {
  const now = Date.now(), last = ctx.mtrLastMonth(now), cur = ctx.mtrMonthKey(now);
  assert.match(last, /^\d{4}-\d{2}$/); assert.notEqual(last, cur);
  ctx.MTR.month = { uid: 'm1', m: last, nm: 'Mentorland', th: 4, s: 2 };
  assert.ok(ctx.mtrMotm('m1')); assert.ok(!ctx.mtrMotm('m2'));
  assert.match(ctx.mentorPillOf('m1'), /class="staff-pill mentor motm"/); assert.match(ctx.mentorPillOf('m1'), /Mentor of the Month<\/span>$/);
  ctx.MTR.month = { uid: 'a1', m: last }; assert.match(ctx.mtrPillOf('a1'), /motm/, 'an ambassador who won wears it too');
  ctx.MTR.month = { uid: 'm1', m: '2020-01' }; assert.ok(!ctx.mtrMotm('m1'), 'an old award is not worn');
  assert.equal(ctx.mtrMonthKey(Date.UTC(2026, 0, 31, 23)), '2026-01'); assert.equal(ctx.mtrLastMonth(Date.UTC(2026, 0, 5)), '2025-12', 'across the new year');
  ctx.MTR.month = null;
});

test('online means on duty, seen in the last five minutes, and still a mentor or ambassador', () => {
  const now = Date.now();
  ctx.S.mentors = new Set(['m1', 'm2', 'm3']); ctx.S.ambs = new Set(['a1']);
  ctx.MTR.mentors = new Map([['m1', { nm: 'One', reg: 'mer', lang: ['fr'] }], ['m2', { nm: 'Two', lang: [] }], ['m3', { nm: 'Three' }]]);
  ctx.MTR.duty = new Map([['m1', { on: true, t: now - 60e3 }], ['m2', { on: true, t: now - 6 * 60e3 }], ['m3', { on: false, t: now }], ['a1', { on: true, t: now - 1000 }], ['x9', { on: true, t: now }]]);
  const on = ctx.mtrOnline(now).map(o => o.uid);
  assert.deepEqual([...on].sort(), ['a1', 'm1']);
  assert.deepEqual([...ctx.mtrOnline(now).find(o => o.uid === 'm1').lang], ['fr'], 'with the languages they speak');
  assert.deepEqual([...ctx.mtrOnline(now).find(o => o.uid === 'a1').lang], ['en'], 'English when none are known');
});

test('every letter from the team reads whole, and names the reason', () => {
  const n = { name: 'Readerland' };
  for (const k of ['accepted', 'declined', 'removed', 'reminder', 'lapsed', 'motm', 'nudge', 'coach']) {
    const x = ctx.mtrLetter(n, { k, x: 'Because you were kind on the board', nm: 'Envoyland', t: 1 });
    assert.match(x, /^To the government of Readerland,/, k); assert.match(x, /The Edictum Team$/, k);
    assert.ok(!/undefined|null|NaN|\[object/.test(x), k + ' has no gaps: ' + x.slice(0, 120));
    const bare = ctx.mtrLetter(n, { k, x: '', t: 1 }); assert.ok(!/undefined|“”/.test(bare), k + ' reads without a reason too');
  }
  const ok = ctx.mtrLetter(n, { k: 'accepted', x: 'Welcome aboard' });
  assert.match(ok, /Welcome aboard/); assert.match(ok, /tour/); assert.match(ok, /What we expect of a mentor/); assert.match(ok, /12 hours/); assert.match(ok, /no moderation powers/);
  assert.match(ctx.mtrLetter(n, { k: 'declined', x: 'Too new yet' }), /The reason: “Too new yet”/);
  assert.match(ctx.mtrLetter(n, { k: 'nudge', x: 'Nice work', nm: 'Envoyland' }), /from Envoyland, an Edictum Ambassador/);
});

test('the topics: seven for mentors, four for the team, and five open at most', () => {
  assert.equal(ctx.MT_OPEN_MAX, 5);
  assert.deepEqual([...ctx.MT_TOPICS.map(t => t[0])], ['start', 'econ', 'land', 'war', 'diplo', 'look', 'other']);
  assert.deepEqual([...ctx.MT_TEAM.map(t => t[0])], ['shop', 'account', 'bug', 'report']);
  for (const t of ctx.MT_TEAM) assert.ok(['bug', 'account', 'play', 'other'].includes(t[2]), t[0] + ' opens a ticket topic the form knows');
});

test('a help topic on the board shows (!), then who answered it, then Solved', () => {
  ctx.S.uid = 'p1'; ctx.S.isOwner = false; ctx.S.ambs = new Set();
  const row = '<a><span class="cb-tag t-help">Help</span><span>Readerland</span></a>';
  const open = ctx.mtrCbMark(row, { id: 't1', a: 'x', tg: 'help' }, 'mer', false);
  assert.match(open, /<span class="cb-tag t-help"><span class="cb-hq" aria-hidden="true">!<\/span>Help<\/span>/);
  const ans = ctx.mtrCbMark(row, { id: 't1', a: 'x', tg: 'help', mh: { nm: 'Mentorland', r: 'mentor' } }, 'mer', false);
  assert.match(ans, /Answered by a mentor/);
  assert.match(ctx.mtrCbMark(row, { id: 't1', a: 'x', tg: 'help', mh: { nm: 'Envoy', r: 'amb' } }, 'mer', false), /Answered by an ambassador/);
  const sv = ctx.mtrCbMark(row, { id: 't1', a: 'x', tg: 'help', sv: { nm: 'Envoy' }, mh: { nm: 'M', r: 'mentor' } }, 'mer', false);
  assert.match(sv, />Solved</); assert.ok(!/cb-hq/.test(sv), 'a solved topic asks for nothing');
  assert.equal(ctx.mtrCbMark(row, { id: 't1', tg: 'help' }, 'colloquium', false), row, 'the Colloquium keeps its own marks');
  const art = '<div class="cb-th"><span class="cb-tag t-help">Help</span></div><h2 class="cb-ti">Stuck</h2>';
  assert.match(ctx.mtrCbMark(art, { id: 't1', a: 'p1', tg: 'help' }, 'mer', true), /data-mtr="board-solve"/, 'its author may mark it solved');
  assert.ok(!/board-solve/.test(ctx.mtrCbMark(art, { id: 't1', a: 'x', tg: 'help' }, 'mer', true)), 'another player may not');
});

test('the rest of the page reaches the desk only through typeof guards, so its sandboxed tests still run', () => {
  for (const [what, re] of [
    ['roleOf', /isAmbId\(id\)\?'amb':typeof isMentorId==='function'&&isMentorId\(id\)\?'mentor':''/],
    ['rolePills', /typeof mtrPillOf==='function'\?mtrPillOf\(id\):''\]/],
    ['dmThreads', /typeof mtrFar==='function'&&mtrFar\(l\.by\)/],
    ['xnFind', /typeof mtrMay==='function'&&mtrMay\(\)\)\|\|!S\.db/],
    ['the mentors’ chat gate', /C===RGM\?rgcOn\(\)&&typeof mtrMay==='function'&&mtrMay\(\)/],
  ]) assert.match(html, re, what);
  /* the ambassador's pages are the portal's own since 18 Dec 2026, no longer tabs of the Mentor Desk */
  assert.match(html, /function ambShell\(v,body\)\{[\s\S]{0,600}?return admShell\(v,pick\+ambFresh\(\)\+body\);/, 'ambShell');
  assert.match(html, /const RGS=\[RGW,RGF,RGE,RGPP,RGA,RGK,RGM\];/, 'the mentors’ chat is a shared chat like the others');
  assert.match(html, /var MENTOR_SVG=/, 'the icon is a var, so a guard before it reads undefined, not a TDZ error');
});
