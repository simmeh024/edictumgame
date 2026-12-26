// Colloquium Conditorum (30 November 2026): the developer's AMA. The lifecycle rules the server and the game share
// (when a session is open, when it owes its opening, its reminder and its close), the numbering, the proclamations'
// stable ids and where they go, and the page's place in the game. The server side against the real callable is
// test/colloquium-civic.test.mjs; the page in a browser, test/colloquium-e2e.mjs.
//   node --test test/colloquium.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { roman, ccName, ccPhase, ccDue, ccRemindAt, ccEventId, ccKindOk, ccChats, ccLine, ccLineText, ccTransition, ccBrief, ccN, CC_FIRST, CC_DUR, CC_REMIND, CC_Q_MAX, CB_COLLOQ, CC_OPS } from '../functions/colloquium.js';
import { gameSource } from '../game/source.mjs';

const H = 3600000, src = gameSource();
const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../functions/colloquium.js', import.meta.url), 'utf8');
const board = fs.readFileSync(new URL('../functions/board.js', import.meta.url), 'utf8');
const REGIONS = new Set(JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8')).regions.map(r => r.id));
const T0 = Date.UTC(2026, 11, 7, 18), sess = (o = {}) => ({ n: 1, st: 'open', pub: true, op: T0, cl: T0 + CC_DUR, ev: {}, ...o });

test('sessions are numbered in Roman numerals: I, II, III, IV … the server’s ccN accepts only a session number', () => {
  assert.deepEqual([1, 2, 3, 4, 9, 12, 40, 49, 2026].map(roman), ['I', 'II', 'III', 'IV', 'IX', 'XII', 'XL', 'XLIX', 'MMXXVI']);
  assert.equal(ccName(4), 'Colloquium Conditorum IV');
  assert.deepEqual([1, '7', 9999, 0, -1, 1.5, '07', 'x', 10000].map(ccN), [1, 7, 9999, 0, 0, 0, 0, 0, 0]);
  /* the game's own roman() gives the same numerals */
  const g = vm.runInNewContext('(' + /function roman\(v\)\{[^\n]*?return o;\}/.exec(src)[0] + ')');
  for (let n = 1; n < 60; n++) assert.equal(g(n), roman(n));
});

test('a session is open between its opening and closing times, whatever the schedule has written yet', () => {
  assert.equal(ccPhase({ st: 'draft', op: T0, cl: T0 + H }, T0 + 1), 'draft');
  assert.equal(ccPhase(sess({ st: 'ann' }), T0 - 1), 'ann');
  assert.equal(ccPhase(sess({ st: 'ann' }), T0), 'open', 'an announced session opens at its time');
  assert.equal(ccPhase(sess(), T0 + CC_DUR - 1), 'open');
  assert.equal(ccPhase(sess(), T0 + CC_DUR), 'closed', 'and closes at its configured time');
  assert.equal(ccPhase(sess({ st: 'closed' }), T0 + 1), 'closed');
  assert.equal(ccPhase(sess({ st: 'arch' }), T0 + 1), 'arch');
  /* the game works it out the same way (its menu, its forms), from the same fields */
  const body = /function ccPhase\(s,now\)\{[\s\S]*?\n\}/.exec(src)[0], g = vm.runInNewContext('(' + body + ')');
  for (const [s, t] of [[sess({ st: 'ann' }), T0 - 1], [sess({ st: 'ann' }), T0 + 5], [sess(), T0 + CC_DUR + 1], [sess({ st: 'arch' }), T0], [{ st: 'draft' }, T0]]) assert.equal(g(s, t), ccPhase(s, t));
});

test('the schedule’s steps: opening at its time, one final call 24 hours before the close, the close; never twice', () => {
  assert.equal(ccDue(sess({ st: 'ann' }), T0 - 1), null);
  assert.equal(ccDue(sess({ st: 'ann' }), T0), 'open');
  assert.equal(ccDue(sess({ st: 'ann', pub: false }), T0), null, 'a draft is never moved on');
  assert.equal(ccRemindAt(sess()), T0 + CC_DUR - CC_REMIND);
  assert.equal(ccDue(sess(), T0 + CC_DUR - CC_REMIND - 1), null);
  assert.equal(ccDue(sess(), T0 + CC_DUR - CC_REMIND), 'remind');
  assert.equal(ccDue(sess({ ev: { remind: { t: 1 } } }), T0 + CC_DUR - CC_REMIND + 5), null, 'one reminder only');
  assert.equal(ccDue(sess(), T0 + CC_DUR), 'close');
  assert.equal(ccDue(sess({ st: 'closed' }), T0 + CC_DUR + H), null);
  /* a session too short for a reminder half a day after its opening gets none */
  const short = sess({ cl: T0 + 30 * H });
  assert.equal(ccRemindAt(short), 0);
  for (let t = T0; t < T0 + 30 * H; t += H) assert.notEqual(ccDue(short, t), 'remind');
  /* an extension moves the reminder with the close, if it has not been made yet */
  assert.equal(ccDue(sess({ cl: T0 + CC_DUR + 24 * H }), T0 + CC_DUR - CC_REMIND + 1), null);
});

test('each lifecycle event has one stable id, which is also its chat line’s: a retry writes the same line', () => {
  const ids = ['ann', 'open', 'remind', 'close', 'ext1', 'ext2', 'ext20'].map(k => ccEventId(3, k));
  for (const id of ids) assert.match(id, /^[A-Za-z0-9]{20}$/);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ccEventId(3, 'open'), ccEventId(3, 'open'));
  assert.notEqual(ccEventId(3, 'open'), ccEventId(4, 'open'));
  assert.ok(['ann', 'open', 'remind', 'close', 'ext1', 'ext20'].every(ccKindOk) && !['ext0', 'ext21', 'x', 'opened'].some(ccKindOk));
  const T = ccTransition(sess({ st: 'ann' }), 'open', T0 + 5);
  assert.equal(T.patch.st, 'open');
  assert.equal(T.patch['ev.open'].id, ccEventId(1, 'open'));
  assert.equal(T.patch['ev.open'].ok, false, 'delivered afterwards, and marked then');
  assert.equal(T.s.ev.open.cl, T0 + CC_DUR);
});

test('a proclamation reaches every region’s chat, the world chat, the French and the Spanish chat, and never a closed channel', () => {
  const chats = ccChats(REGIONS);
  for (const r of REGIONS) assert.ok(chats.includes(r), r);
  assert.ok(chats.includes('world') && chats.includes('fr') && chats.includes('es'));
  assert.ok(!chats.includes('amb') && !chats.includes('wac'), 'not the ambassadors’ or the Council’s chat');
  assert.ok(!chats.includes('pp'), 'not the Par Pari chat, which keeps to its matches (20 Dec 2026)');
  assert.equal(chats.length, REGIONS.size + 3);
  const L = ccLine(sess(), 'open', { t: T0, op: T0, cl: T0 + CC_DUR });
  assert.equal(L.a, 'system', 'from the system, which no player’s uid can be');
  assert.equal(L.nm, 'SYSTEM');
  assert.equal(L.sys, 'cc');
  assert.deepEqual(L.cc, { n: 1, k: 'open', op: T0, cl: T0 + CC_DUR, ti: '' });
  for (const k of ['ann', 'open', 'remind', 'close', 'ext1']) assert.ok(ccLineText({ n: 2 }, k).length <= 300 && ccLineText({ n: 2 }, k).includes('Colloquium Conditorum II'), k);
  assert.deepEqual(Object.keys(ccBrief(sess({ ti: 'X' }), 'open', { id: 'i', t: 1 })).sort(), ['cl', 'ev', 'la', 'n', 'op', 'st', 'th', 'ti', 'ut']);
});

test('the first session is ready as a draft, in the Chancery’s words, 72 hours by default', () => {
  assert.equal(CC_FIRST.ti, 'The First Dialogue');
  assert.match(CC_FIRST.intro, /^When the first nations appeared upon our maps/);
  assert.match(CC_FIRST.intro, /The floor is yours\.\n\n\*\*The Chancery\*\*$/);
  assert.equal(CC_DUR, 72 * H);
  assert.ok(server.includes("tx.create(sessRef(db, 1), { n: 1, st: 'draft', pub: false, ...CC_FIRST"), 'ccSeed writes it unpublished');
});

test('every ruler takes part alike: no Founder, Chancery Club or wealth test anywhere in the Colloquium’s rules', () => {
  assert.ok(!/shop\/|founder|vip|pop\b|army/.test(server.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'colloquium.js reads nothing of a player’s purse or power');
  assert.ok(board.includes("author(tx, db, who, await eligibility(tx, who, { linked: false }))"), 'a guest may ask, as a guest may chat');
  assert.ok(board.includes("r === CB_GENERAL || r === CB_COLLOQ"), 'its own board');
  assert.ok(board.includes("ccGate(tx, db, who, 'ask', d, null)") && board.includes("ccGate(tx, db, who, 'reply', d, topic)") && board.includes("ccGate(tx, db, who, 'react'"), 'questions, replies and reactions pass its gate');
  assert.ok(server.includes(`export const CC_Q_MAX = ${CC_Q_MAX};`) && CC_Q_MAX === 10);
  assert.equal(CB_COLLOQ, 'colloquium');
  for (const op of ['ccVote', 'ccSeen', 'ccNudge', 'ccSeed', 'ccSave', 'ccAnnounce', 'ccOpen', 'ccClose', 'ccExtend', 'ccArchive', 'ccDrop', 'ccRedeliver', 'ccCheck', 'ccAnswer', 'ccClarify']) assert.ok(CC_OPS.includes(op), op);
  /* only the developer: everything that publishes or answers checks the admin claim first */
  for (const f of ['ccSeed', 'ccSave', 'ccArchive', 'ccDrop', 'ccRedeliver', 'ccCheck', 'ccAnswer', 'ccClarify']) assert.match(server, new RegExp(`async function ${f}\\(db, who(?:, d)?(?:, regions)?\\) \\{\\n  adminOnly\\(who\\);`), f);
  assert.match(server, /async function step\(db, who, d, regions, fn, advance = false\) \{\n  adminOnly\(who\);/);
});

test('Firestore: drafts are the staff’s to read, public sessions everyone’s, the votes each player’s own, nothing written from a browser', () => {
  const block = rules.slice(rules.indexOf('match /colloquium/{n}'), rules.indexOf('match /ccPart/{id}') + 60);
  /* since 18 Dec 2026 moderators and ambassadors read the sessions in the portal, drafts too; only an admin changes one */
  assert.match(block, /match \/colloquium\/\{n\} \{\n\s+allow read: if resource\.data\.get\('pub', false\) == true \|\| isStaff\(\) \|\| isAmb\(\);\n\s+allow write: if false;/);
  assert.match(block, /match \/colloquiumMeta\/\{doc\} \{\n\s+allow read: if true;/);
  assert.match(block, /match \/colloquiumStat\/\{n\} \{\n\s+allow read: if isStaff\(\) \|\| isAmb\(\);/);
  assert.match(block, /match \/ccVotes\/\{id\} \{\n\s+allow read: if signedIn\(\) && resource\.data\.u == request\.auth\.uid;/);
  assert.match(block, /match \/ccPart\/\{id\} \{ allow read, write: if false; \}/);
});

test('the game: its own page under News and people after the Community Board, its addresses, its menu marks', () => {
  assert.ok(src.includes("EXT_PAGES.push('colloquium');NAV_LABELS.colloquium='Colloquium (AMA)';"));
  assert.ok(src.includes("g.v.splice((g.v.indexOf('community')+1)||g.v.length,0,'colloquium')") && src.includes("NAV_GROUPS.find(x=>x.k==='news')"));
  assert.ok(src.includes('title="Colloquium Conditorum: the official developer AMA, open to every ruler"'), 'a tooltip says what it is');
  assert.ok(src.includes('<span class="badge cc-live" aria-hidden="true">AMA OPEN</span>') && src.includes('<span class="badge cc-soon" aria-hidden="true">Soon</span>'));
  const re = new RegExp(/const m=\/(\^colloquium[^\n]*?\$)\/\.exec\(hash\)/.exec(src)[1]);
  assert.deepEqual(re.exec('colloquium').slice(1), [undefined, undefined, undefined, undefined]);
  assert.equal(re.exec('colloquium/2')[1], '2');
  assert.deepEqual(re.exec('colloquium/2/AbCdEfGhIjKlMnOpQrSt/response').slice(1, 4), ['2', 'AbCdEfGhIjKlMnOpQrSt', '/response']);
  assert.equal(re.exec('colloquium/archive')[4], 'archive');
  assert.equal(re.exec('colloquium/2/short'), null);
  assert.ok(src.includes("const c=/^community\\/colloquium\\/([A-Za-z0-9]{20})$/.exec(hash)"), 'a board link to a question opens it here');
  /* the admin portal's page, under Events: an admin's to run, a moderator's and an ambassador's to read (a) */
  assert.ok(src.includes("['admin-colloquium','Colloquium (AMA)',()=>admNavAll()?ccaWaiting():0,'','a']"));
  assert.ok(src.includes("ADM_VIEWS.push('admin-colloquium');"));
  /* the player's read state of the proclamations is private (src/shim.js NX_KEYS) */
  assert.ok(fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8').includes("'nws', 'ccs', 'cuS'"), 'beside the development news’ own');
});

test('the proclamations say what the Chancery says, with their Latin headings and English text', () => {
  const body = /function ccProcWords\(k,I\)\{[\s\S]*?\n\}/.exec(src)[0];
  const W0 = vm.runInNewContext('(' + body + ')', { roman, ccWhen: t => 'WHEN' + t, ccOrd: n => ['', 'first', 'second'][n] || n + 'th' }), W = (k, I) => JSON.parse(JSON.stringify(W0(k, I)));
  const open = W('open', { n: 1, op: 1, cl: 2 });
  assert.equal(open.h, 'Praeconium Publicum'); assert.equal(open.s, 'Forum Apertum');
  assert.deepEqual(open.p, ['Hear ye, rulers of Edictum.', 'By proclamation of the Chancery, the first Colloquium Conditorum is hereby opened.', 'All sovereigns, regardless of wealth, rank, allegiance or standing, are invited to present their questions before the creator of our world.', 'Let questions be raised, ideas exchanged and the future of Edictum discussed.', 'The floor belongs to the people.']);
  assert.equal(open.w, 'The Forum remains open until WHEN2.'); assert.equal(open.b, 'Enter the Forum'); assert.equal(open.bl, 'In Forum');
  const ann = W('ann', { n: 1, op: 5, cl: 9 });
  assert.equal(ann.s, 'Forum Mox Aperietur'); assert.equal(ann.p[2], 'The proceedings shall commence on WHEN5.'); assert.equal(ann.b, 'View the Colloquium');
  const rem = W('remind', { n: 1, op: 5, cl: 9 });
  assert.equal(rem.h, 'Ultima Vocatio'); assert.equal(rem.s, 'The Final Call'); assert.equal(rem.b, 'Submit a Question');
  const close = W('close', { n: 1 });
  assert.equal(close.h, 'Colloquium Conclusum'); assert.equal(close.b, 'Read the Proceedings');
  assert.ok(close.p.includes('Outstanding questions may still receive official responses.'));
  const ext = W('ext2', { n: 2, cl: 7 });
  assert.equal(ext.w, 'The Forum now remains open until WHEN7.');
  assert.match(src, /<span class="cc-sys">SYSTEM<\/span>/);
  assert.match(src, /Responsum Officiale/);
});

test('statuses, sorting and search of the questions', () => {
  for (const [k, l] of [['await', 'Awaiting response'], ['answered', 'Answered'], ['consider', 'Under consideration'], ['declined', 'Declined']]) assert.ok(src.includes(`${k}:'${l}'`), k);
  for (const l of ['Most supported', 'Newest', 'Oldest', 'Unanswered', 'Answered']) assert.ok(src.includes(`'${l}']`), l);
  const sorted = vm.runInNewContext('(' + /function ccSorted\(L,sort\)\{[\s\S]*?\n\}/.exec(src)[0] + ')');
  const Q = [{ id: 'a', vc: 2, t: 3, qs: 'await' }, { id: 'b', vc: 5, t: 1, qs: 'answered', an: { t: 9 } }, { id: 'c', vc: 5, t: 2, qs: 'consider' }, { id: 'd', vc: 0, t: 4, qs: 'declined', pn: true }];
  assert.deepEqual(sorted(Q, 'top').map(p => p.id), ['d', 'b', 'c', 'a'], 'pinned first, then the most supported, earlier first on a tie');
  assert.deepEqual(sorted(Q, 'new').map(p => p.id), ['d', 'a', 'c', 'b']);
  assert.deepEqual(sorted(Q, 'old').map(p => p.id), ['d', 'b', 'c', 'a']);
  assert.deepEqual(sorted(Q, 'open').map(p => p.id), ['c', 'a']);
  assert.deepEqual(sorted(Q, 'done').map(p => p.id), ['b']);
  const hit = vm.runInNewContext('(' + /const ccHit=(\(p,q\)=>\{[\s\S]*?\});/.exec(src)[1] + ')');
  assert.ok(hit({ ti: 'Mars', x: '', an: { x: 'Moon bases are coming', c: [] } }, 'moon base'), 'official responses are searched');
  assert.ok(!hit({ ti: 'Mars', x: 'red' }, 'moon'));
});
