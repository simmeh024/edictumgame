// Mentors (5 December 2026, docs/mentors.md): players ask for help, Edictum Mentors answer them, ambassadors are mentors
// and more. These are the server's pure parts (functions/mentors.js): the words that ask for help in English, French and Spanish,
// a request's life and its sweep, the limits, Mentor of the Month, the idle check, the application gate, the ticket text
// and who may use which op. The flows themselves run on the emulators in test/civic.test.mjs (the ops on civic) and
// test/admin.test.mjs (the admin portal's), the rules in test/rules.test.mjs.
// Run with: node --test test/mentors.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  MT_OPS, MT_PLAYER_OPS, MT_MENTOR_OPS, MT_AMB_OPS, MT_ADMIN_OPS, isMtOp, MT_OPEN_MAX, MT_TOPICS, MT_TEAM_TOPICS, MT_OPEN_STATES,
  MT_CLAIM_WAIT, MT_AUTO_TEAM, MT_IDLE_CLOSE, MT_MSGS, MT_IN_A_ROW, MT_APP_AGE, MT_APP_AGAIN, MT_REMIND, MT_LAPSE, MT_NOTICE, MT_ONLINE,
  MT_HELP_RE, mtHelpish, mtRole, mtGate, mtAmbGate, mtLastWord, mtWaitSince, mtCounts, mtOpenCount, mtDue, mtSweepAct, mtInARow, mtAddMsg,
  mtAnswered, mtLastMentor, mtOnline, mtTicketText, mtTicketOk, MT_TICKET_DAYS, mtApplyGate, mtIdleAct, mtMonthKey, mtLastMonth, mtMonthName, mtPickWinner,
  mtWrite, mtStat, mtBell, mtLetter, mentors, mentorAdmin
} from '../functions/mentors.js';

const MIN = 60000, HOUR = 3600000, DAY = 86400000, T0 = Date.UTC(2026, 11, 5, 12);
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the words that ask for help, in English and in French', () => {
  const yes = ['Can someone help me with roads?', 'could anyone help', 'can you guys help', 'how do I found a second city?', 'How can we win a war',
    'help me please', 'help pls', 'please help', 'I need help', 'I really need some advice', 'need help with the Assembly', 'How to build a port?',
    'anyone know how to get iron?', 'does anybody know where the market is', "I'm stuck on the Assembly", 'I’m stuck', 'im so lost', 'I am confused',
    'what should I do now', 'where do I find iron', "why can't I attack?", 'why won’t my city grow', 'how do you get timber',
    "Quelqu'un peut m'aider ?", 'quelqu’un peut m’aider', "quelquun peut m'aider", "Pouvez-vous m'aider", "tu peux m'aider", 'aidez-moi', 'aide moi',
    "besoin d'aide svp", "J'ai besoin d'aide", "besoin d'un peu d'aide", 'comment je construis une ville', 'Comment faire une alliance ?',
    'Comment on fait pour avoir du fer ?', 'comment ça marche', 'Je suis bloqué', 'je bloque', 'je ne comprends pas', 'je sais pas comment faire',
    "à l'aide", 'où est-ce que je trouve du fer', 'aide svp', "help s'il vous plaît"];
  const no = ['I helped Bobland today', 'That was helpful, thanks', 'How are you all?', 'how do you do', 'How do you like my flag?', 'how do you feel',
    'Comment allez-vous ?', 'Bonjour à tous', 'Nice flag!', "J'ai aidé mon allié", 'who wants to trade iron', "I'll comment on that later",
    'We help each other here', 'Help us defeat Valdor', 'I know how to win', 'helpers are great', 'the helpdesk is closed', 'unhelpful', 'chomp',
    'Je suis content', 'commentaire', 'stuckup', ''];
  for (const s of yes) assert.ok(MT_HELP_RE.test(s), `asks for help: ${s}`);
  for (const s of no) assert.ok(!MT_HELP_RE.test(s), `does not ask for help: ${s}`);
  assert.equal(MT_HELP_RE.global, false, 'never global: test() keeps no lastIndex between lines');
});

test('the words that ask for help, in Spanish (the Spanish chat, 19 Dec 2026)', () => {
  const yes = ['¿Alguien me puede ayudar?', 'alguien puede ayudarme', '¿Me puedes ayudar?', '¿pueden ayudarme?', 'ayúdenme', 'ayudame porfa',
    'Necesito ayuda', 'necesito un poco de ayuda', 'necesitamos consejo', '¿Cómo hago una alianza?', 'como consigo hierro', '¿Cómo se construye un puerto?',
    'Estoy atascado', 'estoy un poco perdida', 'estoy confundido', 'No entiendo', 'no lo entiendo', 'no sé cómo', 'No sé qué hacer',
    '¿Dónde encuentro hierro?', '¿Por qué no puedo atacar?', 'ayuda por favor', 'por favor ayúdenme'];
  const no = ['Hola a todos', 'Te ayudé ayer', '¿Cómo estás?', 'Como siempre', 'gracias por la ayuda', 'ayudamos a nuestros aliados', 'Ayuda a Valdor',
    'necesito hierro', '¿Alguien quiere comerciar?', 'Me gusta tu bandera', 'perdimos la guerra', 'donde vivo hace frío', 'Entiendo, gracias', 'como decía'];
  for (const s of yes) assert.ok(MT_HELP_RE.test(s), `asks for help: ${s}`);
  for (const s of no) assert.ok(!MT_HELP_RE.test(s), `does not ask for help: ${s}`);
  assert.equal(mtHelpish('help me'), true);assert.equal(mtHelpish(null), false);assert.equal(mtHelpish(42), false);
});

test('the ops: every one on civic is a mentor op, and only those', () => {
  assert.deepEqual(MT_OPS, [...MT_PLAYER_OPS, ...MT_MENTOR_OPS, ...MT_AMB_OPS]);
  assert.equal(new Set(MT_OPS).size, MT_OPS.length);
  for (const op of ['mtAsk', 'mtMine', 'mtReply', 'mtSolve', 'mtClose', 'mtReport', 'mtApply', 'mtWithdraw', 'mtDesk', 'mtTake', 'mtAnswer', 'mtRelease',
    'mtEscalate', 'mtTakeChat', 'mtAssign', 'mtNudge', 'mtCoach', 'mtEndorse', 'mtBoardSolve']) assert.ok(isMtOp(op), op);
  for (const op of ['ambDesk', 'mtApps', 'mtDecide', 'setMentor', 'mtList', 'save', '', undefined, 'toString', 'constructor']) assert.ok(!isMtOp(op), String(op));
  assert.deepEqual(MT_ADMIN_OPS, ['mtApps', 'mtDecide', 'setMentor', 'mtList']);
  assert.equal(MT_OPEN_MAX, 5);
  assert.deepEqual(MT_OPEN_STATES, ['open', 'claimed', 'answered', 'amb']);
  for (const t of MT_TEAM_TOPICS) assert.ok(!MT_TOPICS.includes(t), `${t} goes to the team, never to a mentor`);
});

test('the callables wire the ops in: civic dispatches them, adminConsole only for admins, and the pacing', () => {
  const civic = read('../functions/civic.js'), admin = read('../functions/admin.js');
  assert.match(civic, /import \{ mentors, isMtOp \} from '\.\/mentors\.js';/);
  assert.match(civic, /if \(isMtOp\(d\.op\)\) return mentors\(db, who, d, regions\);/);
  assert.match(civic, /isMtOp\(op\) \? \[\['mt:' \+ uid, 20, 1 \/ 2\]\]/, 'every mentor op is paced');
  assert.match(civic, /op === 'mtAsk' \? \[\['mta:' \+ uid, 5, 1 \/ 60\]\]/, 'asks, one a minute after a burst of five');
  const at = admin.indexOf('if (MT_ADMIN_OPS.includes(d.op)) return mentorAdmin(db, actor, d);');
  assert.ok(at > 0, 'the admin ops are dispatched');
  const gate = admin.lastIndexOf('setWiki', at);
  assert.ok(gate > 0 && at - gate < 600, 'next to setAmb and setWiki, after the moderators’ gate');
  const span = admin.slice(admin.indexOf('async function setWiki('), admin.indexOf('/* The ambassadors\' notes'));
  assert.ok(!/mentor/i.test(span), 'nothing of the mentors between setWiki and the ambassadors’ notes (test/wiki-admin.test.mjs slices that span)');
});

test('who is who: an admin, a moderator, an ambassador, a mentor, or nobody', () => {
  assert.equal(mtRole({ uid: 'a', admin: true, amb: true }, true), 'admin');
  assert.equal(mtRole({ uid: 'a', amb: true }, true), 'amb');
  assert.equal(mtRole({ uid: 'a' }, true), 'mentor');
  /* since 18 Dec 2026 a moderator holds every mentor tool an ambassador holds (test/role-parity.test.mjs) */
  assert.equal(mtRole({ uid: 'a', mod: true }, false), 'mod', 'a moderator is a mentor by their role, as an ambassador is');
  assert.equal(mtRole({ uid: 'a', admin: 'true' }, false), '', 'only a true claim counts');
  assert.equal(mtRole(null, true), '');
  assert.equal(mtGate({ uid: 'a' }, true), 'mentor');
  assert.throws(() => mtGate({ uid: 'a' }, false), e => e.code === 'permission-denied' && e.details.code === 'mt_mentor_only');
  assert.equal(mtAmbGate({ uid: 'a', admin: true }), 'admin');assert.equal(mtAmbGate({ uid: 'a', amb: true }), 'amb');
  assert.throws(() => mtAmbGate({ uid: 'a' }), e => e.code === 'permission-denied' && e.details.code === 'mt_amb_only');
  assert.equal(mtAmbGate({ uid: 'a', mod: true }), 'mod', 'the ambassadors’ tools are a moderator’s too');
});

/* a Firestore stand-in that answers reads with missing documents (or the ones given) and records every write */
function fakeDb(docs = {}) {
  const writes = [];
  const snap = path => ({ id: path.split('/').pop(), exists: path in docs, data: () => docs[path], get: k => (docs[path] || {})[k], ref: { path } });
  const db = {
    writes,
    doc: path => ({ path, get: async () => snap(path) }),
    collection: path => ({ doc: id => ({ path: path + '/' + (id || 'auto' + writes.length) }) }),
    getAll: async (...refs) => refs.map(r => snap(r.path)),
    runTransaction: () => { throw new Error('no transaction expected'); }
  };
  return db;
}
const fails = (code, detail) => e => (e.code === code || e.status === code) && (!detail || (e.details && e.details.code === detail));

test('the dispatcher: a player is refused the desk, a mentor the ambassadors’ ops, before anything is written', async () => {
  const regions = new Set(['greywater']), p = { uid: 'p1', registered: true };
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtTake', id: 'a'.repeat(20) }, regions), fails('permission-denied', 'mt_mentor_only'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtDesk' }, regions), fails('permission-denied', 'mt_mentor_only'));
  await assert.rejects(mentors(fakeDb({ 'mentors/p1': { nm: 'A' } }), p, { op: 'mtAssign', id: 'a'.repeat(20), to: 'x' }, regions), fails('permission-denied', 'mt_amb_only'),
    'a mentor is no ambassador');
  for (const op of ['mtNudge', 'mtCoach', 'mtEndorse']) await assert.rejects(mentors(fakeDb(), p, { op, uid: 'x' }, regions), fails('permission-denied', 'mt_amb_only'), op);
  await assert.rejects(mentors(fakeDb({ 'mentors/p1': {}, 'bans/p1': {} }), p, { op: 'mtTake', id: 'a'.repeat(20) }, regions), fails('failed-precondition', 'banned'),
    'a banned mentor has no desk');
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtNope' }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtBoardSolve', reg: 'elsewhere', tid: 'a'.repeat(20) }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtAsk', topic: 'shop', x: 'I paid and got nothing at all' }, regions), fails('failed-precondition', 'mt_team_topic'),
    'the Shop goes to the team');
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtAsk', topic: 'nope', x: 'what is this game about' }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtAsk', topic: 'econ', x: 'short' }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtAsk', topic: 'econ', x: 'how do I get more iron?', to: 'p1' }, regions), fails('failed-precondition', 'mt_own'));
  await assert.rejects(mentors(fakeDb(), { ...p, amb: true }, { op: 'mtApply', why: 'I like helping new players a great deal.', when: 'evenings', lang: ['en'] }, regions),
    fails('failed-precondition', 'mt_amb'));
  await assert.rejects(mentors(fakeDb(), { ...p, mod: true }, { op: 'mtApply', why: 'I like helping new players a great deal.', when: 'evenings', lang: ['en'] }, regions),
    fails('failed-precondition', 'mt_staff'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtApply', why: 'short', when: 'evenings', lang: ['en'] }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb(), p, { op: 'mtApply', why: 'I like helping new players a great deal.', when: 'evenings', lang: ['de'] }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb({ 'mentors/p1': {} }), p, { op: 'mtEscalate', id: 'a'.repeat(20), to: 'mods', why: 'it is beyond me' }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb({ 'mentors/p1': {} }), p, { op: 'mtEscalate', id: 'a'.repeat(20), to: 'team', why: 'no' }, regions), fails('invalid-argument'));
  await assert.rejects(mentors(fakeDb({ 'mentors/p1': {} }), p, { op: 'mtTakeChat', rc: 'amb', id: 'a'.repeat(20) }, regions), fails('invalid-argument'),
    'only the region chats and the world and French chats have questions to take');
  await assert.rejects(mentors(fakeDb({ 'mentors/p1': {} }), p, { op: 'mtAnswer', id: 'a'.repeat(20), x: '' }, regions), fails('invalid-argument'));
});

test('the admin portal’s ops: unknown ones refused, and a reason the player will read', async () => {
  assert.throws(() => mentorAdmin(fakeDb(), 'admin1', { op: 'mtNope' }), fails('invalid-argument'));
  await assert.rejects(mentorAdmin(fakeDb(), 'admin1', { op: 'mtDecide', uid: 'p1', ok: false, reason: 'no' }), fails('invalid-argument'));
  await assert.rejects(mentorAdmin(fakeDb(), 'admin1', { op: 'mtDecide', uid: '', ok: true, reason: 'Welcome aboard, mentor.' }), fails('invalid-argument'));
  await assert.rejects(mentorAdmin(fakeDb(), 'admin1', { op: 'setMentor', uid: 'p1', on: false, reason: 'bye' }), fails('invalid-argument'));
  await assert.rejects(mentorAdmin(fakeDb(), 'admin1', { op: 'setMentor', uid: 'npc-1', on: true }), fails('invalid-argument'), 'never a computer nation');
});

const req = (o = {}) => ({ by: 'p1', nm: 'Corvana', lang: 'en', topic: 'econ', x: 'how do I get iron?', t: T0, la: T0, st: 'open', aw: 'm', src: 'page',
  msgs: [{ a: 'p', by: 'p1', nm: 'Corvana', x: 'how do I get iron?', t: T0 }], ...o });

test('the limit: five requests open at once, chat and board questions aside', () => {
  const list = [req(), req({ st: 'claimed' }), req({ st: 'answered' }), req({ st: 'amb' }), req({ st: 'team' }), req({ st: 'solved' }), req({ st: 'closed' }),
    req({ st: 'claimed', src: 'chat' }), req({ st: 'claimed', src: 'board' }), req({ st: 'claimed', src: 'urgent' })];
  assert.equal(mtOpenCount(list), 5);
  assert.equal(mtCounts(req({ st: 'team' })), false, 'with the team, it no longer counts');
  assert.equal(mtCounts(req({ src: 'chat' })), false, 'a chat question a mentor took is not one the player asked here');
  assert.equal(mtCounts(req({ src: 'ticket' })), false, 'nor a support ticket about playing put on the desk');
  assert.equal(mtOpenCount(null), 0);
});

test('a request’s next look and what the sweep does then', () => {
  const r = req();
  assert.equal(mtDue(r), T0 + MT_AUTO_TEAM, 'open and unanswered: the team after a day');
  assert.equal(mtSweepAct(r, T0 + MT_AUTO_TEAM - 1), '');
  assert.equal(mtSweepAct(r, T0 + MT_AUTO_TEAM), 'team');
  assert.equal(mtSweepAct(req({ src: 'chat', st: 'claimed', m: 'm1', ct: T0, aw: 'p' }), T0 + MT_AUTO_TEAM), 'close', 'nobody asked the team about a chat line');
  const held = req({ st: 'claimed', m: 'm1', ct: T0 + HOUR });
  assert.equal(mtWaitSince(held), T0 + HOUR);
  assert.equal(mtDue(held), T0 + HOUR + MT_CLAIM_WAIT, 'held: back to the queue 12 hours after the take');
  assert.equal(mtSweepAct(held, T0 + HOUR + MT_CLAIM_WAIT - 1), '');
  assert.equal(mtSweepAct(held, T0 + HOUR + MT_CLAIM_WAIT), 'release');
  const wrote = { ...held, msgs: [...held.msgs, { a: 'p', x: 'any news?', t: T0 + 5 * HOUR }] };
  assert.equal(mtWaitSince(wrote), T0 + 5 * HOUR, 'the player’s newer line starts the wait again');
  const answered = mtAnswered(held, { uid: 'm1', nm: 'Helper', role: 'mentor' }, 'Build a mine on the hills.', T0 + 2 * HOUR);
  assert.equal(answered.first, true);
  assert.equal(answered.r.st, 'answered');assert.equal(answered.r.aw, 'p');assert.equal(answered.r.at, T0 + 2 * HOUR);
  assert.deepEqual(answered.r.msgs.at(-1), { a: 'm', by: 'm1', nm: 'Helper', r: 'mentor', x: 'Build a mine on the hills.', t: T0 + 2 * HOUR });
  assert.equal(mtDue(answered.r), T0 + 2 * HOUR + MT_IDLE_CLOSE, 'answered: closed after a week with no word');
  assert.equal(mtSweepAct(answered.r, T0 + 2 * HOUR + MT_IDLE_CLOSE), 'close');
  assert.equal(mtSweepAct(answered.r, T0 + MT_AUTO_TEAM + HOUR), '', 'once answered, never sent to the team on its own');
  const again = mtAnswered({ ...answered.r, st: 'claimed', aw: 'm' }, { uid: 'm1', nm: 'Helper', role: 'mentor' }, 'And a road to it.', T0 + 3 * HOUR);
  assert.equal(again.first, false, 'the second answer is not counted again');assert.equal(again.r.at, T0 + 2 * HOUR);
  const back = { ...answered.r, st: 'claimed', aw: 'm', msgs: [...answered.r.msgs, { a: 'p', x: 'thanks, and roads?', t: T0 + 3 * HOUR }] };
  assert.equal(mtDue(back), T0 + 3 * HOUR + MT_CLAIM_WAIT, 'answered once, the team never; the 12 hours again from the player’s line');
  assert.equal(mtSweepAct(back, T0 + 100 * DAY), 'release');
  for (const st of ['team', 'solved', 'closed']) { assert.equal(mtDue(req({ st })), 0, st); assert.equal(mtSweepAct(req({ st }), T0 + 100 * DAY), '', st); }
  assert.equal(mtDue(req({ st: 'amb' })), T0 + MT_AUTO_TEAM, 'a second opinion still reaches the team after a day');
  assert.equal(mtLastWord(req({ msgs: [] }), 'm'), T0, 'no line yet: when it last moved');
});

test('a request written whole: due worked out, nothing undefined, never its id', () => {
  const sets = [], tx = { set: (ref, d) => sets.push([ref, d]) };
  mtWrite(tx, { path: 'helpReq/x' }, { ...req(), id: 'x', due: 1, m: undefined });
  assert.equal(sets.length, 1);
  const d = sets[0][1];
  assert.equal(d.due, T0 + MT_AUTO_TEAM);assert.ok(!('id' in d));assert.ok(!('m' in d));
  sets.length = 0;
  mtWrite(tx, { path: 'helpReq/x' }, req({ st: 'solved', due: 5 }));
  assert.ok(!('due' in sets[0][1]), 'a solved request leaves the sweep’s list');
});

test('the conversation: five lines in a row at most, forty in all, and the first question always kept', () => {
  const p = { a: 'p', x: 'more', t: 1 }, m = { a: 'm', x: 'answer', t: 1 }, s = { a: 's', x: 'system', t: 1 };
  assert.equal(mtInARow([p, m, p, p, s, p], 'p'), 3, 'system lines do not break or count');
  assert.equal(mtInARow([p, m], 'p'), 0);assert.equal(mtInARow([], 'p'), 0);assert.equal(mtInARow(undefined, 'p'), 0);
  assert.equal(MT_IN_A_ROW, 5);
  const full = Array.from({ length: MT_MSGS }, (_, i) => ({ a: i % 2 ? 'm' : 'p', x: 'line ' + i, t: i }));
  const more = mtAddMsg(full, { a: 's', x: 'last', t: 99 });
  assert.equal(more.length, MT_MSGS);assert.equal(more[0].x, 'line 0');assert.equal(more.at(-1).x, 'last');assert.equal(more[1].x, 'line 2');
  assert.equal(mtAddMsg([p], m).length, 2);
});

test('the mentor who answered last, for a thank or a report', () => {
  assert.deepEqual(mtLastMentor(req({ m: 'm1', mnm: 'Helper' })), { uid: 'm1', nm: 'Helper' });
  assert.deepEqual(mtLastMentor(req({ msgs: [{ a: 'p', x: 'q', t: 1 }, { a: 'm', by: 'm2', nm: 'Other', x: 'a', t: 2 }, { a: 's', x: 's', t: 3 }] })), { uid: 'm2', nm: 'Other' });
  assert.equal(mtLastMentor(req()), null);
});

test('online: on duty and seen in the last five minutes', () => {
  assert.equal(mtOnline({ on: true, t: T0 - MT_ONLINE + 1 }, T0), true);
  assert.equal(mtOnline({ on: true, t: T0 - MT_ONLINE }, T0), false);
  assert.equal(mtOnline({ on: false, t: T0 }, T0), false);
  assert.equal(mtOnline({ on: true, t: { toMillis: () => T0 - MIN } }, T0), true, 'a Firestore timestamp');
  assert.equal(mtOnline({ on: true, t: T0 + 10 * MIN }, T0), false, 'never from the future');
  assert.equal(mtOnline(null, T0), false);
});

test('the ticket the team gets: the first question always, then the newest lines that fit', () => {
  const r = req({ topic: 'land', lang: 'fr', msgs: [{ a: 'p', nm: 'Corvana', x: 'FIRST QUESTION', t: 1 },
    ...Array.from({ length: 30 }, (_, i) => ({ a: i % 2 ? 'p' : 'm', nm: 'Helper', r: i % 4 ? 'mentor' : 'amb', x: 'line ' + i + ' ' + 'x'.repeat(80), t: i + 2 }))] });
  const t = mtTicketText(r, 'HEAD', 2000);
  assert.ok(t.length <= 2000);assert.ok(t.startsWith('HEAD\n\nTopic: land and the map. Language: French.'));
  assert.ok(t.includes('Corvana: FIRST QUESTION'));assert.ok(t.includes('line 29'), 'the newest line');assert.match(t, /\[\d+ earlier lines left out\]/);
  assert.ok(t.includes('Helper (ambassador)'));assert.ok(t.includes('Helper (mentor)'));
  const short = mtTicketText(req(), 'HEAD');
  assert.ok(!short.includes('left out'));assert.ok(short.includes('Corvana: how do I get iron?'));
});

test('an application: three days old, one at a time, thirty days after a decline', () => {
  const born = T0 - 4 * DAY;
  assert.equal(mtApplyGate({ born, now: T0, mentor: false, app: null }), null);
  assert.equal(mtApplyGate({ born, now: T0, mentor: true, app: null }).code, 'mt_already');
  const young = mtApplyGate({ born: T0 - DAY, now: T0, mentor: false, app: null });
  assert.equal(young.code, 'mt_young');assert.equal(young.readyAt, T0 - DAY + MT_APP_AGE);
  assert.equal(mtApplyGate({ born: undefined, now: T0, mentor: false, app: null }), null, 'no birth on record: as old as the epoch');
  assert.equal(mtApplyGate({ born, now: T0, mentor: false, app: { st: 'new' } }).code, 'mt_app_open');
  const wait = mtApplyGate({ born, now: T0, mentor: false, app: { st: 'declined', dt: T0 - DAY } });
  assert.equal(wait.code, 'mt_app_wait');assert.equal(wait.readyAt, T0 - DAY + MT_APP_AGAIN);assert.match(wait.message, /2027-01-03/);
  assert.equal(mtApplyGate({ born, now: T0, mentor: false, app: { st: 'declined', dt: T0 - MT_APP_AGAIN } }), null);
  assert.equal(mtApplyGate({ born, now: T0, mentor: false, app: { st: 'withdrawn' } }), null);
  assert.equal(mtApplyGate({ born, now: T0, mentor: false, app: { st: 'accepted' } }), null, 'removed since: may apply again');
});

test('an idle mentor: a reminder at 30 days, a lapse at 37 once warned a week before, the reminder cleared on return', () => {
  assert.equal(mtIdleAct(T0 - MT_REMIND + 1, 0, T0), '');
  assert.equal(mtIdleAct(T0 - MT_REMIND, 0, T0), 'remind');
  assert.equal(mtIdleAct(T0 - MT_REMIND - DAY, T0 - DAY, T0), '', 'reminded, and the week is not up');
  assert.equal(mtIdleAct(T0 - MT_LAPSE, T0 - MT_NOTICE, T0), 'lapse');
  assert.equal(mtIdleAct(T0 - MT_LAPSE - 10 * DAY, T0 - DAY, T0), '', 'away longer, but warned only yesterday: a week’s notice first');
  assert.equal(mtIdleAct(T0 - HOUR, T0 - 2 * DAY, T0), 'clear', 'back on the desk');
});

test('Mentor of the Month: thanks and newcomers who stayed together, then solved, then answered, at least one of the first, ties to the lower id', () => {
  assert.equal(mtMonthKey(T0), '2026-12');assert.equal(mtLastMonth(T0), '2026-11');assert.equal(mtLastMonth(Date.UTC(2027, 0, 1)), '2026-12');
  assert.equal(mtMonthName('2026-11'), 'November 2026');
  const m = '2026-11', row = (uid, th, s, a) => ({ uid, mon: { [m]: { th, s, a }, '2026-10': { th: 99, s: 99, a: 99 } } });
  assert.deepEqual(mtPickWinner([row('b', 3, 1, 1), row('a', 2, 9, 9)], m), { uid: 'b', th: 3, k: 0, s: 1, a: 1 });
  const kept = (uid, th, k, s, a) => ({ uid, mon: { [m]: { th, k, s, a } } });
  assert.deepEqual(mtPickWinner([kept('b', 3, 0, 9, 9), kept('a', 1, 3, 0, 0)], m), { uid: 'a', th: 1, k: 3, s: 0, a: 0 }, 'a newcomer who stayed counts as a thank does');
  assert.equal(mtPickWinner([kept('b', 2, 1, 4, 0), kept('a', 3, 0, 1, 0)], m).uid, 'b'); assert.equal(mtPickWinner([kept('a', 0, 1, 0, 0)], m).uid, 'a', 'one of either is enough');
  assert.equal(mtPickWinner([row('b', 3, 1, 1), row('a', 3, 2, 0)], m).uid, 'a');
  assert.equal(mtPickWinner([row('b', 3, 2, 5), row('a', 3, 2, 4)], m).uid, 'b');
  assert.equal(mtPickWinner([row('b', 3, 2, 4), row('a', 3, 2, 4)], m).uid, 'a', 'every instance picks the same');
  assert.equal(mtPickWinner([row('b', 3, 2, 4), row('a', 3, 2, 4)].reverse(), m).uid, 'a');
  assert.equal(mtPickWinner([row('a', 0, 50, 50)], m), null, 'no thanks, no award');
  assert.equal(mtPickWinner([{ uid: 'a', mon: {} }, { uid: 'b' }], m), null);
  assert.equal(mtPickWinner([row('npc-1', 5, 0, 0)], m), null);
  assert.equal(mtPickWinner(null, m), null);
  // admins and moderators never win, however many thanks they have (December 2026 went to an admin)
  assert.equal(mtPickWinner([row('boss', 9, 9, 9), row('b', 1, 0, 1)], m, new Set(['boss'])).uid, 'b');
  assert.equal(mtPickWinner([row('boss', 9, 9, 9)], m, new Set(['boss'])), null, 'only staff were thanked: nobody wins');
});

test('the writing helpers: the bell, a letter, the stats and the month’s counts', () => {
  const made = [], sets = [], w = { create: (ref, d) => made.push([ref.path, d]), set: (ref, d, o) => sets.push([ref.path, d, o]) }, db = fakeDb();
  mtBell(w, db, 'p1', 'answer', 'x'.repeat(400), 'hr1', T0);
  assert.equal(made[0][0].startsWith('mentions/p1/m/'), true);
  assert.deepEqual({ ...made[0][1], x: made[0][1].x.length }, { k: 'mentor', reg: 'mentor', by: 'mentor-desk', nm: 'Mentor Desk', ev: 'answer', x: 160, hr: 'hr1', t: T0 });
  mtBell(w, db, 'npc-3', 'answer', 'x', '', T0);assert.equal(made.length, 1, 'never to a computer nation');
  mtLetter(w, db, 'p1', 'coach', 'Well done.\r\n\r\n\r\nKeep going.', T0, { by: 'a1' });
  assert.equal(made[1][0].startsWith('mentorMail/p1/items/'), true);assert.deepEqual(made[1][1], { k: 'coach', x: 'Well done.\n\nKeep going.', t: T0, by: 'a1' });
  mtStat(w, db, 'm1', { thanks: 1, solved: 1, take: 0 }, T0, false);
  const [path, doc, opt] = sets[0];
  assert.equal(path, 'mentorStats/m1');assert.deepEqual(opt, { merge: true });
  assert.deepEqual(Object.keys(doc).sort(), ['mon', 'solved', 'thanks']);assert.deepEqual(Object.keys(doc.mon), ['2026-12']);
  assert.deepEqual(Object.keys(doc.mon['2026-12']).sort(), ['s', 'th']);assert.ok(!('last' in doc), 'a player’s thanks is not the mentor’s activity');
  mtStat(w, db, 'm1', {}, T0);assert.deepEqual(sets[1][1], { last: T0 }, 'any op on the desk keeps the mentor active');
  mtStat(w, db, 'm1', { ans: 1, rsum: 500, rn: 1 }, T0);assert.deepEqual(Object.keys(sets[2][1].mon['2026-12']), ['a']);
});

test('the rules and the indexes know the new collections and the mentors’ chat', () => {
  const rules = read('../firestore.rules'), idx = JSON.parse(read('../firestore.indexes.json'));
  for (const c of ['mentors/{uid}', 'mentorDuty/{uid}', 'helpReq/{id}', 'mentorApps/{uid}', 'mentorStats/{uid}', 'mentorMail/{uid}/items/{id}', 'mentorMonth/{id}', 'mentorSweep/{id}'])
    assert.ok(rules.includes('match /' + c + ' {'), c);
  assert.equal((rules.match(/reg == 'mentors' && \(exists\(\/databases\/\$\(database\)\/documents\/mentors\/\$\(request\.auth\.uid\)\)/g) || []).length, 3, 'rchat, rcimg and rcpin');
  const has = (c, f) => idx.indexes.some(i => i.collectionGroup === c && JSON.stringify(i.fields.map(x => [x.fieldPath, x.order || x.arrayConfig])) === JSON.stringify(f));
  assert.ok(has('chat', [['hq', 'ASCENDING'], ['t', 'DESCENDING']]), 'the desk’s chat questions');
  const accounts = read('../functions/accounts.js');
  assert.ok(accounts.includes("'ambassadors/', 'wikiAdmins/',"));
  for (const c of ['mentors/', 'mentorDuty/', 'mentorApps/', 'mentorStats/']) assert.ok(accounts.includes(`'${c}'`), c);
  assert.match(accounts, /mentorMail\/' \+ uid \+ '\/items/);assert.match(accounts, /await mtForget\(db, uid\);/);
});

test('a support ticket about playing goes on the desk: open, the player’s own, recent, not the server’s, not linked yet', () => {
  const now = 1_800_000_000_000, t = { by: 'u1', topic: 'play', x: 'How do I trade?', t: now - 1000, st: 'open' };
  assert.ok(mtTicketOk(t, now));
  assert.ok(mtTicketOk({ ...t, t: { toMillis: () => now - 5000 } }, now), 'a Firestore time');
  assert.ok(!mtTicketOk({ ...t, topic: 'bug' }, now)); assert.ok(!mtTicketOk({ ...t, st: 'closed' }, now));
  assert.ok(!mtTicketOk({ ...t, hr: 'r1' }, now), 'linked already'); assert.ok(!mtTicketOk({ ...t, src: 'mentor' }, now), 'one the server opened');
  assert.ok(!mtTicketOk({ ...t, src: 'mail' }, now)); assert.ok(!mtTicketOk({ ...t, x: '  ' }, now)); assert.ok(!mtTicketOk({ ...t, by: 'npc-x' }, now));
  assert.ok(!mtTicketOk({ ...t, t: now - (MT_TICKET_DAYS + 1) * 86400000 }, now), 'not an old one');
  assert.ok(!mtTicketOk(null, now));
});
