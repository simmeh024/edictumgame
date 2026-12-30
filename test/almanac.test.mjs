// The Almanac (14 Dec 2026; docs/almanac.md): one page under News and people with everything in the game that has a
// date, bells that remind the player before it happens (in the game's bell, by push when the game is closed, in a
// letter by post), and a calendar link (.ics). These checks run the server's reminders, tick and feed on a stand-in for
// Firestore, the game's own clock words and bells, and keep the pieces wired where the game and the server ask for them.
//   node --test test/almanac.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { ALM_MAX, ALM_LATE, ALM_LEADS, MIN, DAY, tzOk, almTxt, almList, almLead, almNext, almWhen, almNote, almMailDue, almCalPath, almIcs } from '../functions/almanac-core.js';

process.env.FUNCTIONS_EMULATOR = 'true'; // pushTo writes to pushOutbox instead of sending
const { almStep, almCalStep, almanacTick, almCalServe, forgetAlmanac } = await import('../functions/almanac.js');
const { almanacLetter } = await import('../functions/mail-core.js');

const T0 = Date.UTC(2026, 11, 14, 12), HR = 60 * MIN;
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));

/* a stand-in for Firestore: documents by path; the tick's query filters almRem on nx */
function fakeDb(docs = new Map()) {
  const log = [], outbox = [];
  const snap = (path, id) => ({ id, exists: docs.has(path), data: () => docs.get(path), get: k => (docs.get(path) || {})[k],
    ref: { set: async (v, o) => { docs.set(path, o && o.merge ? { ...(docs.get(path) || {}), ...plain(v) } : plain(v)); } } });
  return {
    docs, log, outbox,
    doc: path => ({
      get: async () => { log.push(['get', path]); return snap(path, path.split('/').pop()); },
      set: async (v, o) => { log.push(['set', path]); docs.set(path, o && o.merge ? { ...(docs.get(path) || {}), ...plain(v) } : plain(v)); },
      delete: async () => { log.push(['delete', path]); docs.delete(path); },
    }),
    collection: name => {
      const q = { w: [], n: 1e9 };
      const api = {
        where: (f, op, v) => { q.w.push([f, op, v]); return api; },
        limit: n => { q.n = n; return api; },
        add: async v => { if (name === 'pushOutbox') outbox.push(plain(v)); return { id: 'x' + outbox.length }; },
        get: async () => {
          log.push(['query', name, ...q.w.flat()]);
          const ok = d => q.w.every(([f, op, v]) => op === '>' ? d[f] > v : op === '<=' ? d[f] <= v : d[f] === v);
          return { docs: [...docs.keys()].filter(p => p.startsWith(name + '/') && ok(docs.get(p))).slice(0, q.n).map(p => snap(p, p.slice(name.length + 1))) };
        },
      };
      return api;
    },
  };
}
const ev = (k, a, x) => Object.assign({ k, a, t: 'Event ' + k, l: '', p: 'assembly' }, x);

/* ── the parts without a database ── */
test('what the game sends is made safe: known keys and pages, times within reach, words cut, one of each key, soonest first', () => {
  const r = almList([
    ev('b', T0 + 2 * HR), ev('a', T0 + HR), ev('a', T0 + 3 * HR, { t: 'a again' }), ev('bad key!', T0 + HR), ev('old', T0 - 2 * DAY),
    ev('far', T0 + 500 * DAY), ev('nowords', T0 + HR, { t: '  ' }), ev('page', T0 + HR, { p: 'Not/A/Page' }), ev('long', T0 + HR, { t: 'x'.repeat(300), l: 'line\u0000\nnext' }),
    null, 'junk', { k: 'nan', a: 'soon', t: 'x' },
  ], T0, ALM_MAX, 60);
  assert.deepEqual(r.map(x => x.k), ['a', 'page', 'long', 'b'], 'bad keys, far or old times and empty words dropped; the first of a key kept; the same time in the order sent');
  assert.equal(r[0].f, T0, 'the reminder fires the lead before');
  assert.equal(r[2].t.length, 140, 'titles cut at 140');
  assert.equal(r[2].l, 'line next', 'control characters go');
  assert.equal(r[1].p, '', 'an odd page opens the Almanac');
  assert.equal(almList(Array.from({ length: 200 }, (_, i) => ev('k' + i, T0 + i * MIN)), T0, ALM_MAX, 60).length, ALM_MAX, 'at most ALM_MAX');
  const e = almList([ev('span', T0 + HR, { e: T0 + 5 * HR }), ev('badend', T0 + HR, { e: T0 })], T0, 80);
  assert.deepEqual(e.map(x => [x.k, x.e, x.f]), [['span', T0 + 5 * HR, undefined], ['badend', undefined, undefined]], 'the feed keeps a sound end and no fire time');
  assert.deepEqual(ALM_LEADS, [15, 60, 180, 1440]);
  assert.equal(almLead(1440), 1440); assert.equal(almLead('180'), 180); assert.equal(almLead(7), 60); assert.equal(almLead(), 60);
  assert.equal(almTxt(42, 10), ''); assert.equal(tzOk('Europe/Amsterdam'), 'Europe/Amsterdam'); assert.equal(tzOk('Mars/Olympus'), ''); assert.equal(tzOk('x;y'), '');
});

test('the next time a reminder is due: the earliest not yet sent whose event is still ahead', () => {
  assert.equal(almNext([], T0), 0);
  assert.equal(almNext([{ f: T0 + HR, a: T0 + 2 * HR }, { f: T0 + 30 * MIN, a: T0 + 40 * MIN }, { f: T0 - HR, a: T0 + HR, s: true }], T0), T0 + 30 * MIN);
  assert.equal(almNext([{ f: T0 - HR, a: T0 - ALM_LATE - MIN }], T0), 0, 'an event long past is not due');
});

test('the words of a reminder: in the player’s own time zone, one or several', () => {
  const w = almWhen(T0 + 90 * MIN, T0, 'America/Mexico_City');
  assert.deepEqual(w, { clock: '07:30', day: 'Monday 14 December', rel: 'in 2 hours', sameDay: true });
  assert.equal(almWhen(T0 + 3 * DAY, T0, '').clock, '12:00 UTC', 'no zone: UTC, and it says so');
  const one = almNote([{ k: 'asm:9', a: T0 + 15 * MIN, t: 'Assembly vote closes', l: 'You haven’t voted yet', p: 'assembly' }], T0, 'Europe/Amsterdam');
  assert.deepEqual(one, { title: 'Assembly vote closes', body: 'In 15 minutes, at 13:15. You haven’t voted yet', tag: 'alm-asm:9', url: '/#assembly' });
  assert.match(almNote([{ k: 'x', a: T0 + 2 * DAY, t: 'Far', p: '' }], T0, 'UTC').body, /^In 2 days, at 12:00 UTC on Wednesday 16 December\.$/);
  const many = almNote([1, 2, 3, 4, 5].map(i => ({ k: 'k' + i, a: T0 + i * MIN, t: 'T' + i, p: 'games' })), T0, 'UTC');
  assert.equal(many.title, '5 reminders from your Almanac');
  assert.equal(many.url, '/#almanac'); assert.equal(many.tag, 'alm');
  assert.match(many.body, / · and 2 more$/);
});

test('by post: only for a player who chose it, the next day’s reminders, each once', () => {
  const doc = { ch: { m: 1 }, r: ['a', 'b', 'c', 'd'].map((k, i) => ev(k, T0 + [HR, 2 * DAY, -HR, 5 * HR][i])) };
  assert.deepEqual(almMailDue(doc, T0, []).map(x => x.k), ['a', 'd']);
  assert.deepEqual(almMailDue(doc, T0, ['a@' + (T0 + HR)]).map(x => x.k), ['d'], 'one already in a letter is not sent again');
  assert.deepEqual(almMailDue({ ...doc, ch: { m: 0 } }, T0, []), [], 'not chosen');
  assert.deepEqual(almMailDue(null, T0), []);
  const L = almanacLetter({ site: 'https://edictumgame.com', from: 'x' }, { to: 'a@b.c', nation: 'Tirvena', items: almMailDue(doc, T0, []), tz: 'Europe/Amsterdam', now: T0, tok: 'tok' });
  assert.equal(L.subject, '2 things coming up in your Almanac');
  assert.match(L.html, /From your Almanac/); assert.match(L.html, /Open the Almanac/); assert.match(L.html, /#almanac/);
  assert.match(L.text, /Mon 14:00 Event a/, 'the player’s own clock');
  assert.match(L.text, /mail\?t=tok/, 'a way to stop the letters');
});

test('the calendar feed: iCalendar lines, escaped and folded, an end for every event', () => {
  assert.equal(almCalPath('/cal/' + 'A'.repeat(24) + '.ics'), true);
  for (const p of ['/cal/short.ics', '/cal/' + 'A'.repeat(24) + '.txt', '/cal/../' + 'A'.repeat(24) + '.ics', '/fu/' + 'A'.repeat(24) + '.ics', 5]) assert.equal(almCalPath(p), false, String(p));
  const s = almIcs([ev('asm:9', T0, { t: 'Vote; closes, now\\then', l: 'Line\nTwo' }), ev('long', T0 + DAY, { t: 'é'.repeat(80), e: T0 + 2 * DAY, p: '' })], { name: 'Tirvena', site: 'https://edictumgame.com', now: T0 });
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && s.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(s), 'every line ends in CRLF');
  for (const l of s.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, 'folded: ' + l.slice(0, 20));
  assert.match(s, /X-WR-CALNAME:Edictum: Tirvena/);
  assert.match(s, /UID:asm:9@edictumgame\.com/);
  assert.match(s, /SUMMARY:Vote\\; closes\\, now\\\\then/);
  assert.match(s, /DESCRIPTION:Line\\nTwo/);
  assert.match(s, /DTSTART:20261214T120000Z\r\nDTEND:20261214T121500Z/, 'a moment lasts 15 minutes');
  assert.match(s, /DTSTART:20261215T120000Z\r\nDTEND:20261216T120000Z/, 'a span keeps its end');
  assert.match(s, /URL:https:\/\/edictumgame\.com\/#almanac/);
  assert.equal(s.split('\r\n').filter(l => l.startsWith(' ')).join('').length > 0, true, 'the long title folds');
});

/* ── the server, on a stand-in for Firestore ── */
test('the accounts step: keeps the reminders, the lead and the channels, and the next time one is due', async () => {
  const db = fakeDb();
  const r = await almStep(db, 'u1', { r: [ev('a', T0 + 3 * HR), ev('b', T0 + 30 * MIN), ev('late', T0 - 15 * MIN)], ld: 60, ch: { p: 1, m: 1 }, tz: 'Europe/Amsterdam', nm: 'Tirvena', ev: [ev('x', T0 + HR)] }, T0);
  assert.deepEqual(r, { ok: true, n: 3 });
  const d = db.docs.get('almRem/u1');
  assert.deepEqual(d.r.map(x => [x.k, x.f, !!x.s]), [['late', T0 - 75 * MIN, true], ['b', T0 - 30 * MIN, true], ['a', T0 + 2 * HR, false]],
    'one already due when the game writes it was shown in the game’s own bell (almCheck), and an old one is never sent late');
  assert.equal(d.nx, T0 + 2 * HR, 'the next one to send');
  await almStep(db, 'u2', { r: [ev('soon', T0 + 55 * MIN)], ld: 60, ch: {} }, T0);
  assert.equal(db.docs.get('almRem/u2').nx, T0 - 5 * MIN, 'just due: the tick sends it (or, with the player still in the game, marks it)');
  assert.deepEqual([d.ld, d.ch, d.tz, d.nm], [60, { p: 1, m: 1 }, 'Europe/Amsterdam', 'Tirvena']);
  assert.equal(d.ev, undefined, 'no feed without a calendar link');
  await almStep(db, 'u1', { r: [ev('a', T0 + 3 * HR)], ld: 60, ch: { p: 0 } }, T0);
  assert.equal(db.docs.get('almRem/u1').nx, 0, 'push off: nothing to send');
  assert.deepEqual(db.docs.get('almRem/u1').ch, { p: 0, m: 0 });
  assert.deepEqual(await almStep(db, 'u1', { get: true }, T0), { r: [{ k: 'a', a: T0 + 3 * HR, s: false }], ld: 60, ch: { p: 0, m: 0 }, cal: '', own: [], ot: 0 });
  assert.deepEqual(await almStep(db, 'nobody', { get: true }, T0), { r: [], ld: 60, ch: { p: 1, m: 0 }, cal: '', own: [], ot: 0 });
});

test('a reminder already sent stays sent when the player changes how early', async () => {
  const db = fakeDb(new Map([['almRem/u1', { r: [{ ...ev('a', T0 + 50 * MIN), f: T0 - 10 * MIN, s: true }], ch: { p: 1 } }]]));
  await almStep(db, 'u1', { r: [ev('a', T0 + 50 * MIN)], ld: 15, ch: { p: 1 } }, T0);
  const d = db.docs.get('almRem/u1');
  assert.equal(d.r[0].s, true); assert.equal(d.r[0].f, T0 + 35 * MIN); assert.equal(d.nx, 0);
});

test('the calendar link: a new secret each time, the old one shut, the feed kept only while it is on', async () => {
  const db = fakeDb();
  const { key } = await almCalStep(db, 'u1', { on: true });
  assert.match(key, /^[A-Za-z0-9_-]{24}$/); assert.ok(almCalPath('/cal/' + key + '.ics'));
  assert.deepEqual(db.docs.get('almCal/' + key).u, 'u1');
  await almStep(db, 'u1', { r: [], ld: 60, ch: {}, nm: 'Tirvena', ev: [ev('x', T0 + HR), ev('y', T0 + 2 * HR, { e: T0 + 4 * HR })] }, T0);
  assert.deepEqual(db.docs.get('almRem/u1').ev.map(x => x.k), ['x', 'y']);
  const { key: k2 } = await almCalStep(db, 'u1', { on: true });
  assert.notEqual(k2, key); assert.ok(!db.docs.has('almCal/' + key), 'the old link stops working'); assert.ok(db.docs.has('almCal/' + k2));
  assert.deepEqual(await almCalStep(db, 'u1', { on: false }), { key: '' });
  assert.ok(!db.docs.has('almCal/' + k2)); assert.equal(db.docs.get('almRem/u1').cal, ''); assert.deepEqual(db.docs.get('almRem/u1').ev, []);
});

test('the feed answers its own link alone, as a private calendar', async () => {
  const db = fakeDb();
  const { key } = await almCalStep(db, 'u1', { on: true });
  const now = Date.now();
  await almStep(db, 'u1', { r: [], ld: 60, ch: {}, nm: 'Tirvena', ev: [ev('x', now + HR, { t: 'Assembly vote closes' })] }, now);
  const call = async (path, method = 'GET', host = 'edictumgame.com') => {
    const res = { code: 0, h: {}, body: null, status(c) { this.code = c; return this; }, set(k, v) { this.h[k] = v; return this; }, send(b) { this.body = b; return this; } };
    await almCalServe({ path, method, get: k => k === 'host' ? host : '' }, res, db);
    return res;
  };
  const ok = await call('/cal/' + key + '.ics');
  assert.equal(ok.code, 200);
  assert.match(ok.h['Content-Type'], /^text\/calendar/); assert.equal(ok.h['Cache-Control'], 'private, max-age=300'); assert.equal(ok.h['X-Robots-Tag'], 'noindex');
  assert.match(ok.body, /SUMMARY:Assembly vote closes/); assert.match(ok.body, /URL:https:\/\/edictumgame\.com\/#assembly/);
  assert.match((await call('/cal/' + key + '.ics', 'GET', 'x.cloudfunctions.net')).body, /URL:https:\/\/edictumgame\.com\//, 'never the function’s own host');
  assert.equal((await call('/cal/' + key + '.ics', 'HEAD')).body, '');
  const miss = await call('/cal/' + 'Z'.repeat(24) + '.ics');
  assert.equal(miss.code, 404); assert.equal(miss.h['Cache-Control'], 'no-store');
  db.docs.set('almRem/u1', { ...db.docs.get('almRem/u1'), cal: 'other' });
  assert.equal((await call('/cal/' + key + '.ics')).code, 404, 'a link the player replaced');
});

test('the tick: a push when the game is closed, none while the player is in it, each reminder once', async () => {
  const docs = new Map([
    ['almRem/away', { r: [{ ...ev('a', T0 + 20 * MIN, { t: 'Assembly vote closes' }), f: T0 - 40 * MIN }, { ...ev('b', T0 + 5 * HR), f: T0 + 4 * HR }], tz: 'UTC', nx: T0 - 40 * MIN }],
    ['almRem/here', { r: [{ ...ev('c', T0 + 20 * MIN), f: T0 - 5 * MIN }], nx: T0 - 5 * MIN }],
    ['almRem/later', { r: [{ ...ev('d', T0 + 5 * HR), f: T0 + 4 * HR }], nx: T0 + 4 * HR }],
    ['almRem/stale', { r: [{ ...ev('e', T0 - HR), f: T0 - 2 * HR }], nx: T0 - 2 * HR }],
    ['presence/here', { t: T0 - MIN }], ['presence/away', { t: T0 - HR }],
    ['pushSubs/away', { s: [{ endpoint: 'https://push.example/1' }] }], ['pushSubs/here', { s: [{ endpoint: 'https://push.example/2' }] }],
  ]);
  const db = fakeDb(docs);
  assert.deepEqual(await almanacTick(db, T0), { seen: 3, sent: 1, quiet: 1 }, 'later is not queried yet');
  assert.deepEqual(db.log.find(x => x[0] === 'query'), ['query', 'almRem', 'nx', '>', 0, 'nx', '<=', T0]);
  assert.equal(db.outbox.length, 1);
  assert.deepEqual(db.outbox[0].payload, { title: 'Assembly vote closes', body: 'In 20 minutes, at 12:20 UTC.', tag: 'alm-a', url: '/#assembly' });
  assert.equal(docs.get('almRem/away').r[0].s, true); assert.equal(docs.get('almRem/away').nx, T0 + 4 * HR, 'the next one');
  assert.equal(docs.get('almRem/here').r[0].s, true, 'shown in the game’s own bell instead'); assert.equal(docs.get('almRem/here').nx, 0);
  assert.equal(docs.get('almRem/stale').nx, 0, 'a reminder whose event has passed is dropped, never sent late');
  assert.deepEqual(await almanacTick(db, T0 + MIN), { seen: 0, sent: 0, quiet: 0 }, 'nothing twice');
});

test('a closed account takes its reminders and its calendar link with it', async () => {
  const db = fakeDb();
  const { key } = await almCalStep(db, 'u1', { on: true });
  await forgetAlmanac(db, 'u1');
  assert.ok(!db.docs.has('almRem/u1')); assert.ok(!db.docs.has('almCal/' + key));
  await forgetAlmanac(db, 'nobody');
});

test('the server’s pieces are wired: the accounts op, the tick, the feed’s address, the rules, the letters', () => {
  const letters = src('functions/letters.js');
  assert.match(letters, /import \{ almStep, almCalStep \} from '\.\/almanac\.js';/);
  assert.match(letters, /if \(d\.step === 'alm'\) return almStep\(db, uid, d, now\);\s*if \(d\.step === 'cal'\) return almCalStep\(db, uid, d\);/);
  assert.match(src('src/shim.js'), /'alm', ?'cal'/, 'the game may call both steps');
  assert.match(src('functions/home-live.js'), /await almanacTick\(getFirestore\(\)\)/);
  assert.match(src('functions/accounts.js'), /await forgetAlmanac\(db, uid\);/);
  const shop = src('functions/shop.js');
  assert.match(shop, /almCalPath\(req\.path\)\) \{ await almCalServe\(req, res, getFirestore\(\)\); return; \}/);
  const fb = JSON.parse(src('firebase.json')), rw = (fb.hosting.length ? fb.hosting[0] : fb.hosting).rewrites || [];
  const cal = rw.find(x => x.source === '/cal/**');
  assert.ok(cal && cal.function && cal.function.functionId === 'paddle', 'the feed goes to the one public function');
  assert.ok(!rw.some(x => x.source === '**' || x.source === '/cal/*'), 'no catch-all that would take it first');
  const rules = src('firestore.rules');
  assert.match(rules, /match \/almRem\/\{uid\} \{ allow read, write: if false; \}/);
  assert.match(rules, /match \/almCal\/\{key\} \{ allow read, write: if false; \}/);
  const job = src('jobs/mail/run.mjs');
  assert.match(job, /almMailDue\(r\.data\(\), now, a\.amk\)/);
  assert.match(job, /add\(almanacLetter\(/, 'marked as mailed only once the letter goes');
});

/* ── the game ── */
const game = gameSource();
const PART = game.slice(game.indexOf('/* ───────── The Almanac (14 December 2026'), game.indexOf('if(typeof window.EDICTUM_PROBE===\'function\')try{window.EDICTUM_PROBE.ALM='));
const line = re => { const m = PART.match(re); assert.ok(m, String(re)); return m[0]; };
function fn(name) {
  const start = PART.indexOf('function ' + name + '('); assert.ok(start >= 0, name);
  let i = PART.indexOf('{', start), depth = 0;
  for (; i < PART.length; i++) { if (PART[i] === '{') depth++; else if (PART[i] === '}' && --depth === 0) break; }
  return PART.slice(start, i + 1);
}

test('the page sits under News and people, right after the Dispatch, with an icon, a badge and words for the search', () => {
  assert.ok(PART.length > 5000, 'the Almanac’s part');
  assert.match(PART, /EXT_PAGES\.push\('almanac'\);NAV_LABELS\.almanac='Almanac';/);
  assert.match(PART, /NAV_WORDS\.almanac='almanac calendar/);
  assert.match(PART, /NAV_ICONS\.almanac=NAV_SVG\(/);
  assert.match(PART, /NAV_GROUPS\.find\(x=>x\.k==='news'\);if\(g&&!g\.v\.includes\('almanac'\)\)g\.v\.splice\(\(g\.v\.indexOf\('dispatch'\)\+1\)/);
  assert.match(PART, /VIEWS_EXT\.almanac=now=>almView\(/);
  assert.match(PART, /navBadges=\(f=>function\(\)/); assert.match(PART, /navSigOf=\(f=>function\(\)/);
  assert.match(PART, /<p class="eyebrow">\$\{esc\(REGION\)\} · News and people<\/p><h1>The Almanac<\/h1>/);
  for (const s of ['Next up', 'Under way', 'Reminders', 'Every day', 'How early', 'Always remind me of', 'Only what I’m reminded of', 'Make my calendar link (.ics)', 'Agenda', 'Month'])
    assert.ok(PART.includes(s), s);
});

test('the reminders reach the bell, the Nation page and the other pages', () => {
  assert.match(PART, /NOTIF_SOURCES\.push\(\(n,now\)=>\{if\(!ALM\.ch\.b\)return \[\];/);
  assert.match(PART, /NTF_GROUPS\.push\(\['alm','Almanac reminders',\['alm'\]\]\);BELL_ACT\.add\('alm'\);/);
  assert.match(PART, /NATION_SECTIONS\.push\(nvTag\('overview',/);
  assert.match(PART, /mainView=\(f=>function\(v,now\)\{const h=f\.apply\(this,arguments\);/);
  assert.match(PART, /setInterval\(\(\)=>\{try\{passRun\(almCheck,null,\[\]\);\}catch\(e\)\{\}\},30000\);/);
  assert.match(PART, /api\.push\('alm',body\)/); assert.match(PART, /api\.push\('cal',\{on\}\)/); assert.match(PART, /api\.push\('alm',\{get:true\}\)/);
  assert.match(PART, /location\.origin\+'\/cal\/'\+ALM\.cal\+'\.ics'/);
  assert.match(PART, /data-act="sl-push-on"/, 'turning on push is the Settings page’s own button');
  // every source runs on its own
  assert.match(fn('almAll'), /for\(const f of ALM_SOURCES\)\{let got=\[\];try\{got=f\(n,now,me\)\|\|\[\];\}catch\(e\)\{got=\[\];\}/);
  assert.ok((PART.match(/ALM_SOURCES\.push\(/g) || []).length >= 12, 'nation, region, alliance, world and season sources');
  for (const k of ['crs:', 'bq:', 'rs:', 'em:', 'truce:', 'asm:', 'gm:', 'fam:', 'fest:', 'cte:', 'wac:', 'cco:', 'wrl:', 'xm:', 'shopu:']) assert.ok(PART.includes(`'${k}'`), k);
});

test('the bells: one rung on a row, a kind always unless silenced there, ringing again undoes it', () => {
  const ctx = vm.createContext({ render: () => {}, almSave: () => {}, almSyncSoon: () => {} });
  vm.runInContext(['const ALM={r:[],no:[],kinds:{asm:1,games:0},cache:null};', fn('almOn'), fn('almBell'), 'this.T={ALM,almOn,almBell};'].join('\n'), ctx);
  const { ALM, almOn, almBell } = ctx.T;
  const vote = { k: 'asm:9', kd: 'asm' }, games = { k: 'gm:50', kd: 'games' }, riddle = { k: 'week:1' };
  ALM.cache = { r: { ev: [vote, games, riddle] } };
  assert.equal(almOn(vote), true, 'a kind on'); assert.equal(almOn(games), false, 'a kind off'); assert.equal(almOn(riddle), false, 'no kind');
  assert.equal(almOn({ span: true, k: 'asm:9', kd: 'asm' }), false, 'a bar under way has no bell');
  almBell('asm:9'); assert.equal(almOn(vote), false, 'silenced'); assert.deepEqual([...ALM.no], ['asm:9']);
  almBell('asm:9'); assert.equal(almOn(vote), true, 'rung again'); assert.deepEqual([...ALM.no], []);
  almBell('week:1'); assert.equal(almOn(riddle), true); assert.deepEqual([...ALM.r], ['week:1']);
  almBell('week:1'); assert.equal(almOn(riddle), false); assert.deepEqual([...ALM.r], []);
  almBell('gone'); assert.deepEqual([...ALM.r], [], 'a row no longer there');
});

test('the menu’s badge: only urgent dates, and only until the player has seen them on the page', () => {
  const ev = [
    { k: 'bq:1:farm:1', at: T0 + HR, sc: 'nation', kd: 'works' },
    { k: 'crs:7:1', at: T0 + 2 * HR, sc: 'nation', kd: 'crisis', u: 1 },
    { k: 'asm:9', at: T0 + DAY, sc: 'region', kd: 'asm', u: 1 },
    { k: 'asm:8', at: T0 + DAY, sc: 'region', kd: 'asm', u: 0 },
    { k: 'lndin:x:1', at: T0 - MIN, sc: 'nation', kd: 'crisis', u: 1 },
  ];
  const ctx = vm.createContext({ S: { nation: {}, view: 'nation' }, EV: ev, almLoad: () => {}, almAll: () => ({ ev }), almSave: () => {} });
  vm.runInContext(['const ALM={off:[],sk:[]};', fn('almUrgent'), fn('almUnseen'), 'this.T={ALM,almUnseen};'].join('\n'), ctx);
  const { ALM, almUnseen } = ctx.T;
  assert.equal(almUnseen(T0), 2, 'the crisis and the vote not voted in; not a build, a vote voted in or a date gone by');
  ALM.off.push('region'); assert.equal(almUnseen(T0), 1, 'a scope turned off on the page'); ALM.off.length = 0;
  ctx.S.view = 'almanac'; assert.equal(almUnseen(T0), 0, 'nothing while the page is open'); ctx.S.view = 'nation';
  ctx.S.nation = null; assert.equal(almUnseen(T0), 0, 'no nation'); ctx.S.nation = {};
  // opening the page marks what it shows as seen
  const mark = fn('almView').match(/const nu=almUrgent\(ev,now\)[^\n]*/); assert.ok(mark, 'almView marks the urgent dates seen');
  assert.match(mark[0], /\.slice\(-80\)/, 'the last 80 keys');
  const open = () => vm.runInContext(`(function(ev,now){${mark[0]}})(this.EV,${T0})`, ctx);
  open(); assert.deepEqual([...ALM.sk], ['crs:7:1', 'asm:9']); assert.equal(almUnseen(T0), 0, 'cleared');
  ev.push({ k: 'sgin:e:1', at: T0 + 3 * HR, sc: 'nation', kd: 'crisis', u: 1 });
  assert.equal(almUnseen(T0), 1, 'a new urgent date brings it back');
  ev.push({ k: 'bq:2:mill:1', at: T0 + HR, sc: 'nation', kd: 'works' }); assert.equal(almUnseen(T0), 1, 'more builds add nothing');
  open(); assert.equal(almUnseen(T0), 0); assert.deepEqual([...ALM.sk], ['crs:7:1', 'asm:9', 'sgin:e:1'], 'each key once');
  // kept on the device, and the badge reads it
  assert.match(fn('almLoad'), /ALM\.sk=arr\(d\.sk,80\);/); assert.match(fn('almSave'), /sk:ALM\.sk,/);
  assert.match(PART, /navBadges=\(f=>function\(\)\{const b=f\.apply\(this,arguments\);try\{const now=Date\.now\(\),c=almUnseen\(now\);/);
  assert.match(PART, /navSigOf=\(f=>function\(\)\{[^\n]*almUnseen\(Date\.now\(\)\)/);
  assert.ok(!PART.includes('almTodayLeft'), 'the old count is gone');
});

test('the countdown words', () => {
  const ctx = vm.createContext({});
  vm.runInContext(fn('almIn') + ';this.almIn=almIn;', ctx);
  const t = m => ctx.almIn(T0 + m * MIN, T0);
  assert.equal(t(0), 'now'); assert.equal(t(25), 'in 25 min'); assert.equal(t(60), 'in 1 h'); assert.equal(t(155), 'in 2 h 35 min');
  assert.equal(t(26 * 60), 'in 1 day 2 h'); assert.equal(t(6 * 1440 + 60), 'in 6 days');
});

test('the part’s keys and pages fit what the server keeps', () => {
  const pages = [...PART.matchAll(/almE\('[^']+'[^,]*,[^,]+,'(?:nation|region|alliance|world|season)','([a-z-]+)'/g)].map(m => m[1]);
  assert.ok(pages.length > 30, 'events found: ' + pages.length);
  for (const p of pages) assert.match(p, /^[a-z][a-z0-9-]{0,24}$/, p);
  for (const m of PART.matchAll(/almE\('([a-z0-9]+)[:']/g)) assert.match(m[1] + 'x', /^[a-z0-9][\w:.-]{0,79}$/i);
  assert.match(fn('almSync'), /slice\(0,60\)/, 'at most ALM_MAX reminders'); assert.equal(ALM_MAX, 60);
  assert.match(fn('almSync'), /slice\(0,80\)/, 'at most ALM_EV_MAX events for the feed');
});
