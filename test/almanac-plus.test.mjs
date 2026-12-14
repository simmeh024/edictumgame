// The Almanac, round two (15 Dec 2026; docs/almanac.md › Round two): the player's own dates (kept on the server with
// the reminders), the Edictum team's dates (written in the admin portal, read by every game) and a date shared to a chat
// or the Board as a card. These checks run the server's checks, the step and the portal's save on a stand-in for
// Firestore, the game's repeats, card and Board line, the portal's lazy page, and keep the pieces wired.
//   node --test test/almanac-plus.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { DAY, MIN, ALM_OWN_MAX, almOwn, ALM_WORLD_MAX, ALM_WORLD_KINDS, almUrl, almWorldIn, almCardIn } from '../functions/almanac-core.js';

process.env.FUNCTIONS_EMULATOR = 'true';
const { almStep, almWorldSave } = await import('../functions/almanac.js');
const { rcCardIn } = await import('../functions/regionchat.js');

const T0 = Date.UTC(2026, 11, 15, 12), HR = 60 * MIN;
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
function fakeDb(docs = new Map()) {
  const made = [];
  return {
    docs, made,
    doc: path => ({
      get: async () => ({ exists: docs.has(path), data: () => docs.get(path), get: k => (docs.get(path) || {})[k] }),
      set: async (v, o) => { docs.set(path, o && o.merge ? { ...(docs.get(path) || {}), ...plain(v) } : plain(v)); },
    }),
    collection: name => ({ doc: () => ({ create: async v => { made.push([name, v]); } }) }),
  };
}

/* ── the server ── */
test('your own dates: ids and words checked, times within reach, one of each id, at most 40', () => {
  const r = almOwn([
    { i: 'abcd1234', t: '  Raise   taxes ', at: T0 + HR },
    { i: 'abcd1234', t: 'the same id again', at: T0 + 2 * HR },
    { i: 'BAD ID', t: 'x', at: T0 + HR },
    { i: 'past0001', t: 'gone', at: T0 - 40 * DAY },
    { i: 'week0001', t: 'every week', at: T0 - 300 * DAY, rp: 'w', l: 'n'.repeat(300) },
    { i: 'far00001', t: 'too far', at: T0 + 800 * DAY },
    { i: 'odd00001', t: 'odd repeat', at: T0 + HR, rp: 'h' },
    { i: 'empty001', t: '   ', at: T0 + HR },
    null, 'junk',
  ], T0);
  assert.deepEqual(r.map(o => o.i), ['abcd1234', 'week0001', 'odd00001']);
  assert.equal(r[0].t, 'Raise taxes', 'spaces closed up');
  assert.equal(r[1].rp, 'w'); assert.equal(r[1].l.length, 120, 'a note cut at 120');
  assert.ok(!('rp' in r[2]), 'an unknown repeat is once');
  const many = Array.from({ length: 60 }, (_, j) => ({ i: 'id' + String(j).padStart(4, '0'), t: 'd' + j, at: T0 + j * HR }));
  assert.equal(almOwn(many, T0).length, ALM_OWN_MAX);
  assert.deepEqual(almOwn('nope', T0), []);
});

test('the team’s dates: known kinds, safe links only, an end after the start, at most 20, soonest first', () => {
  assert.equal(almUrl('https://discord.gg/abc'), 'https://discord.gg/abc');
  assert.equal(almUrl('https://www.twitch.tv/edictum'), 'https://www.twitch.tv/edictum');
  assert.equal(almUrl('https://edictumgame.com/#almanac'), 'https://edictumgame.com/#almanac');
  for (const bad of ['http://discord.gg/abc', 'https://evil.example/x', 'https://user:pw@discord.gg/x', 'https://discord.gg:444/x', 'javascript:alert(1)', 'https://discord.gg.evil.example/'])
    assert.equal(almUrl(bad), '', bad);
  const ok = almWorldIn([
    { i: 'bb01', k: 'maint', t: 'Maintenance', at: T0 + 2 * DAY, e: T0 + 2 * DAY + 2 * HR },
    { i: 'aa01', k: 'stream', t: 'Dev stream', at: T0 + DAY, u: 'https://youtu.be/xyz', l: 'Ask anything' },
    { i: 'old1', k: 'update', t: 'Long gone', at: T0 - 3 * DAY },
  ], T0);
  assert.ok(!ok.err, ok.err);
  assert.deepEqual(ok.e.map(x => x.i), ['aa01', 'bb01'], 'sorted, the one long past dropped');
  assert.equal(ok.e[0].u, 'https://youtu.be/xyz');
  assert.ok(ALM_WORLD_KINDS.includes('discord') && ALM_WORLD_KINDS.includes('maint'));
  const err = (list, re) => { const r = almWorldIn(list, T0); assert.ok(r.err && re.test(r.err), JSON.stringify(r)); };
  err([{ i: 'xx01', k: 'party', t: 'x', at: T0 + DAY }], /Date 1/);
  err([{ i: 'xx01', k: 'stream', t: '', at: T0 + DAY }], /Date 1/);
  err([{ i: 'xx01', k: 'stream', t: 'x', at: T0 + DAY }, { i: 'xx02', k: 'stream', t: 'x', at: T0 + DAY, e: T0 + DAY - 1 }], /Date 2/);
  err([{ i: 'xx01', k: 'stream', t: 'x', at: T0 + DAY, u: 'http://discord.gg/x' }], /Date 1/);
  err([{ i: 'xx01', k: 'stream', t: 'x', at: T0 + 500 * DAY }], /Date 1/);
  err(Array.from({ length: ALM_WORLD_MAX + 1 }, (_, j) => ({ i: 'nn' + String(j).padStart(2, '0'), k: 'event', t: 'x', at: T0 + DAY + j })), /20/);
  assert.deepEqual(almWorldIn([], T0), { e: [] }, 'an empty list clears them');
});

test('a shared date as a chat card: its words, a time ahead, a key and a page only of the right shape', () => {
  assert.deepEqual(almCardIn({ k: 'alm', t: 'Assembly vote', at: T0 + HR, ky: 'asm:vote:12', go: 'assembly', sc: 'region' }, T0),
    { k: 'alm', t: 'Assembly vote', at: T0 + HR, ky: 'asm:vote:12', go: 'assembly', sc: 'region' });
  const c = almCardIn({ k: 'alm', t: 'x'.repeat(300), at: T0 + HR, ky: 'bad key!', go: 'Not/A/Page', sc: 'galaxy', extra: 1 }, T0);
  assert.deepEqual(Object.keys(c).sort(), ['at', 'k', 't'], 'a bad key, page and scope are left out, and nothing else is kept');
  assert.equal(c.t.length, 100);
  assert.equal(almCardIn({ k: 'alm', t: 'old', at: T0 - 2 * HR }, T0), null, 'long gone');
  assert.equal(almCardIn({ k: 'alm', t: '', at: T0 + HR }, T0), null, 'no words');
  assert.equal(almCardIn({ k: 'alm', t: 'far', at: T0 + 500 * DAY }, T0), null, 'too far ahead');
  const now = Date.now();
  assert.equal(rcCardIn({ k: 'alm', t: 'Vote', at: now + 10 * MIN }).k, 'alm', 'the region chat takes it');
  assert.throws(() => rcCardIn({ k: 'alm', t: '', at: now + 10 * MIN }), 'and refuses a bad one');
});

test('the accounts step keeps your own dates with the time they changed, and gives them back', async () => {
  const db = fakeDb();
  await almStep(db, 'u1', { r: [], ld: 60, own: [{ i: 'abcd1234', t: 'Summit', at: T0 + DAY, rp: 'w' }], ot: T0 - MIN }, T0);
  let g = await almStep(db, 'u1', { get: true }, T0);
  assert.deepEqual(g.own, [{ i: 'abcd1234', t: 'Summit', at: T0 + DAY, rp: 'w' }]);
  assert.equal(g.ot, T0 - MIN);
  await almStep(db, 'u1', { r: [], ld: 60 }, T0 + MIN);
  g = await almStep(db, 'u1', { get: true }, T0 + MIN);
  assert.equal(g.own.length, 1, 'a device that sends none leaves them be');
  await almStep(db, 'u1', { r: [], ld: 60, own: [], ot: T0 + 5 * DAY }, T0 + 2 * MIN);
  g = await almStep(db, 'u1', { get: true }, T0 + 2 * MIN);
  assert.deepEqual(g.own, [], 'an empty list empties them');
  assert.equal(g.ot, T0 + 2 * MIN, 'a time from the future is the server’s now');
});

test('the portal saves the whole list of team dates, and notes it in the audit log; a bad list saves nothing', async () => {
  const db = fakeDb();
  const r = await almWorldSave(db, 'admin1', { e: [{ i: 'aa01', k: 'discord', t: 'Discord event', at: T0 + DAY }] }, T0);
  assert.equal(r.ok, true);
  assert.deepEqual(db.docs.get('almWorld/now'), { e: [{ i: 'aa01', k: 'discord', t: 'Discord event', at: T0 + DAY }], t: T0, by: 'admin1' });
  assert.equal(db.made.length, 1); assert.equal(db.made[0][0], 'adminAudit'); assert.equal(db.made[0][1].action, 'almanac_world');
  const bad = await almWorldSave(db, 'admin1', { e: [{ i: 'aa01', k: 'nope', t: 'x', at: T0 + DAY }] }, T0);
  assert.equal(bad.ok, false); assert.match(bad.err, /Date 1/);
  assert.equal(db.docs.get('almWorld/now').e[0].k, 'discord', 'the old list stands');
  assert.equal(db.made.length, 1);
});

test('the server’s pieces are wired: the admin op behind the admin check, the alliance channel, the rules', () => {
  const admin = src('functions/admin.js');
  const gate = admin.indexOf('if (req.auth.token.admin !== true) {'), at = admin.indexOf("if (d.op === 'almWorld') return almWorldSave(db, actor, d);");
  assert.ok(gate > 0 && at > gate, 'only an admin saves the team’s dates');
  const al = src('functions/alliances.js');
  assert.match(al, /cd = d\.cd != null \? almCardIn\(d\.cd, Date\.now\(\)\) : null;/);
  assert.match(al, /\.\.\.\(cd \? \{ cd \} : \{\}\) \}\);/);
  assert.match(src('functions/regionchat.js'), /RC_CARDS = \['stock', 'rank', 'nation', 'border', 'help', 'alm'\]/);
  assert.match(src('firestore.rules'), /match \/almWorld\/\{doc\} \{ allow read: if true; allow write: if false; \}/);
});

/* ── the game ── */
const game = gameSource();
const PART = game.slice(game.indexOf('/* ───────── The Almanac, round two (15 December 2026'), game.indexOf("for(const [k,v] of Object.entries({'+ Add a date'"));
function fn(name) {
  const start = PART.indexOf('function ' + name + '('); assert.ok(start >= 0, name);
  let i = PART.indexOf('{', start), depth = 0;
  for (; i < PART.length; i++) { if (PART[i] === '{') depth++; else if (PART[i] === '}' && --depth === 0) break; }
  return PART.slice(start, i + 1);
}
const line = re => { const m = PART.match(re); assert.ok(m, String(re)); return m[0]; };

test('a date that repeats: on the player’s own clock, a month’s 31st on its last day, a few ahead', () => {
  const ctx = vm.createContext({ DAY });
  vm.runInContext([line(/const ALM_OWN_MAX=[^\n]+/), fn('almOwnAt'), fn('almOwnTimes'), 'this.T={almOwnAt,almOwnTimes};'].join('\n'), ctx);
  const { almOwnAt, almOwnTimes } = ctx.T;
  const jan31 = new Date(2027, 0, 31, 18, 0).getTime();
  const feb = new Date(almOwnAt({ at: jan31, rp: 'm' }, 1));
  assert.equal(feb.getMonth(), 1); assert.equal(feb.getDate(), 28); assert.equal(feb.getHours(), 18);
  assert.equal(new Date(almOwnAt({ at: jan31, rp: 'm' }, 2)).getDate(), 31, 'March has its 31st');
  const wk = new Date(almOwnAt({ at: jan31, rp: 'w' }, 1)); assert.equal(wk.getDate(), 7); assert.equal(wk.getHours(), 18);
  assert.equal(new Date(almOwnAt({ at: jan31, rp: 'y' }, 1)).getFullYear(), 2028);
  const now = new Date(2027, 2, 10, 12).getTime(), day = almOwnTimes({ at: new Date(2026, 0, 1, 9).getTime(), rp: 'd' }, now);
  assert.equal(day.length, 7, 'a week of a daily one');
  assert.ok(day[0] > now - DAY && day.every((t, j) => !j || t > day[j - 1]));
  assert.equal(new Date(day[0]).getHours(), 9);
  assert.deepEqual(plain(almOwnTimes({ at: now - 2 * DAY }, now)), [], 'a single date long gone is not shown');
  assert.deepEqual(plain(almOwnTimes({ at: now + HR }, now)), [now + HR]);
  assert.ok(almOwnTimes({ at: now + 30 * DAY, rp: 'y' }, now).length === 1, 'within two months, one of a yearly one');
});

test('the card a reader gets: words and time kept, a key and page only of the right shape; a Board line makes the same card', () => {
  const ctx = vm.createContext({ ALM_SCOPES: ['nation', 'region', 'alliance', 'world', 'season'] });
  vm.runInContext([fn('almCardOf'), line(/const ALM_BD_RE=[^\n]+/), fn('almBdOf'), 'this.T={almCardOf,almBdOf};'].join('\n'), ctx);
  const { almCardOf, almBdOf } = ctx.T;
  assert.deepEqual(plain(almCardOf({ k: 'alm', t: 'Vote', at: T0, ky: 'asm:v:1', go: 'assembly', sc: 'region' })), { k: 'alm', t: 'Vote', at: T0, ky: 'asm:v:1', go: 'assembly', sc: 'region' });
  assert.deepEqual(plain(almCardOf({ k: 'alm', t: 'Vote', at: T0, ky: '<b>', go: 'x/y', sc: 'mars' })), { k: 'alm', t: 'Vote', at: T0 });
  assert.equal(almCardOf({ k: 'alm', t: '', at: T0 }), null);
  assert.deepEqual(plain(almBdOf('[date: 2026-12-20 18:00 UTC · Region summit - bring maps]')), { k: 'date', at: Date.UTC(2026, 11, 20, 18), t: 'Region summit - bring maps' });
  assert.deepEqual(plain(almBdOf('  [date: 2026-12-20T18:30]')), { k: 'date', at: Date.UTC(2026, 11, 20, 18, 30), t: 'A date' });
  assert.equal(almBdOf('a [date: 2026-12-20 18:00] in a sentence'), null, 'only a line of its own');
  assert.equal(almBdOf('[date: tomorrow]'), null);
});

test('the game’s pieces are wired: the sync, the rows, the share, the cards, the portal page', () => {
  assert.match(PART, /ALM_KINDS\.push\(\['own','Your own dates','nation',1\],\['team','Dates from the Edictum team','world',1\]\)/);
  assert.match(PART, /almSyncMore=\(f=>function\(\)\{[^\n]+return ALM\.ownT\?\{\.\.\.b,own:ALM\.own,ot:ALM\.ownT\}:b;/, 'own dates go up only once this device has had them');
  assert.match(PART, /Number\(d\.ot\)>ALM\.ownT\)\{ALM\.own=almOwnClean\(d\.own\)/, 'the newer list wins');
  assert.match(game, /tz:zone,nm:n\.name,\.\.\.almSyncMore\(\)\};/);
  assert.match(game, /if\(almHelloMore\(d\)\)ch=true;/);
  assert.match(PART, /S\.db\.doc\('almWorld\/now'\)\.get\(\)/, 'one read, no listener');
  assert.ok(!/almWorld\/now'\)\.onSnapshot/.test(game));
  assert.match(PART, /rgcCardOf=\(f=>function\(c\)\{if\(c&&c\.k==='alm'\)return almCardOf\(c\);/);
  assert.match(PART, /cbEmbedOf=\(f=>function\(l\)\{return almBdOf\(l\)\|\|f\.apply/);
  assert.match(game, /cd:v\.cd&&v\.cd\.k==='alm'\?rgcCardOf\(v\.cd\):null,/, 'the alliance channel keeps a shared date');
  assert.match(game, /\$\{m\.cd\?rgcCardHTML\(m\.cd,m,m\.nm\):''\}/, 'and draws it');
  assert.match(game, /gf:m\.gf\|\|null,cd:m\.cd\|\|null,t:m\.t/, 'in the chat page’s alliance tab too');
  assert.match(game, /\['admin-almanac','Almanac dates'\],/);
  assert.match(game, /'admin-almanac':'almanac dates[^']*'/);
  assert.match(PART, /ADM_VIEWS\.push\('admin-almanac'\);/);
  assert.match(PART, /rel="noopener noreferrer"/, 'a team link opens apart from the game');
});

test('the portal page lists the team’s dates, and saves the whole list with a new one', async () => {
  const calls = [], on = {};
  const window = {}, document = { addEventListener: (t, f) => { (on[t] || (on[t] = [])).push(f); } };
  const ctx = vm.createContext({ window, document, Promise, Math, Date, String, Array, Object, Number, JSON });
  vm.runInContext(src('game/lazy/almadmin.js'), ctx);
  const docs = { 'almWorld/now': { e: [{ i: 'aa01', k: 'stream', t: 'Dev stream', at: T0 + DAY }] } };
  const S = { view: 'admin-almanac', isOwner: true, db: { doc: p => ({ get: async () => ({ exists: !!docs[p], data: () => docs[p] }) }) } };
  let drawn = 0, worldSet = null;
  const G = {
    S, ALM_TEAM: { stream: ['Live stream', 'x'], maint: ['Maintenance', 'y'], discord: ['Discord', 'z'], update: ['Game update', 'u'], event: ['Edictum team', 'e'] },
    esc: v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    render: () => { drawn++; }, toast: () => {}, adminRequest: async d => { calls.push(d); return { data: { ok: true, e: d.e } }; },
    adminTime: t => new Date(t).toISOString(), cagZone: () => 'UTC', cagZoneMs: v => Date.parse(v + 'Z'), cagZoneInput: t => new Date(t).toISOString().slice(0, 16), cagUtc: t => new Date(t).toISOString().slice(11, 16) + ' UTC',
    almWorldSet: e => { worldSet = e; },
  };
  const page = window.EdictumLazy.almadmin(G);
  assert.match(page.view(), /Reading the dates/);
  await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
  let h = page.view();
  assert.match(h, /Dev stream/); assert.match(h, /1 of 20/);
  const el = (act, ds = {}) => ({ dataset: { act, ...ds }, closest: () => ({ dataset: { act, ...ds } }) });
  const click = (act, ds) => on.click.forEach(f => f({ target: el(act, ds) }));
  click('aad-new');
  h = page.view(); assert.match(h, /A new date/);
  const type = (id, value) => on.input.forEach(f => f({ target: { id, value } }));
  type('aad-t', 'Maintenance window'); type('aad-at', '2026-12-20T03:00'); type('aad-e', '2026-12-20T02:00');
  on.change.forEach(f => f({ target: { id: 'aad-k', value: 'maint' } }));
  const submit = () => on.submit.forEach(f => f({ target: { dataset: { aadForm: '1' } }, preventDefault() {} }));
  submit();
  assert.match(page.view(), /It has to end after it starts/); assert.equal(calls.length, 0);
  type('aad-e', '2026-12-20T05:00'); submit();
  await new Promise(r => setTimeout(r, 0));
  assert.equal(calls.length, 1); assert.equal(calls[0].op, 'almWorld');
  assert.deepEqual(calls[0].e.map(x => x.t), ['Dev stream', 'Maintenance window'], 'the whole list goes, old and new');
  assert.deepEqual(plain(calls[0].e[1]), { i: calls[0].e[1].i, k: 'maint', t: 'Maintenance window', at: Date.UTC(2026, 11, 20, 3), e: Date.UTC(2026, 11, 20, 5) });
  assert.equal(worldSet.length, 2, 'the admin’s own Almanac has it at once');
  click('aad-ask', { i: 'aa01' }); click('aad-del', { i: 'aa01' });
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(calls[1].e.map(x => x.t), ['Maintenance window']);
  assert.ok(drawn > 0);
});
