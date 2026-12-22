// The bug desk and pull requests (scripts/bug-pr.mjs, docs/bug-desk.md, "Tickets named in a pull request's title"): a
// pull request whose title names a ticket puts it In progress with Fixed by filled in when it is opened, On train when it
// is merged (Resolved when its fix is already in the game), and the deploy then resolves it (scripts/bug-train.mjs).
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ticketsIn, prOf, stepOf, prPlan, runBugPr, SOON, BY } from '../scripts/bug-pr.mjs';
import { runBugTrain } from '../scripts/bug-train.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const T0 = Date.UTC(2026, 11, 19, 17, 30);           /* 17:30 UTC: the next train is 18:00 */
const SIX = Date.UTC(2026, 11, 19, 18, 0);

/* a database in memory: docs, == and in queries, getAll and batches */
function fakeDb(docs) {
  const store = new Map(Object.entries(docs)), writes = [];
  let auto = 0;
  const ref = path => ({ path, id: path.split('/').pop(), get: async () => ({ id: path.split('/').pop(), exists: store.has(path), data: () => store.get(path) }) });
  const query = (name, f, op, v) => {
    const q = { get: async () => ({ docs: [...store].filter(([p, d]) => p.startsWith(name + '/') && p.split('/').length === 2 && (op === 'in' ? v.includes(d[f]) : d[f] === v)).map(([p, d]) => ({ id: p.split('/')[1], data: () => d })) }) };
    return { ...q, limit: () => q };
  };
  return {
    store, writes,
    collection: name => ({ where: (f, op, v) => query(name, f, op, v), doc: () => ref(name + '/a' + (++auto)) }),
    doc: ref,
    getAll: async (...refs) => Promise.all(refs.map(r => r.get())),
    batch: () => { const ops = []; return { set: (r, d, o) => ops.push(['set', r.path, d, o]), update: (r, d) => { if (!store.has(r.path)) throw new Error('no ' + r.path); ops.push(['update', r.path, d]); },
      commit: async () => { for (const [k, p, d, o] of ops) { writes.push([k, p, d]); store.set(p, k === 'update' || (o && o.merge) ? { ...(store.get(p) || {}), ...d } : d); } } }; },
  };
}
const under = (db, prefix) => [...db.store].filter(([p]) => p.startsWith(prefix)).map(([, d]) => d);
/* a pull request as GitHub gives it */
const gh = (o = {}) => ({ number: 1202, title: "Claim a discovery's hex on its own (VIT-VAF17)", state: 'open', merged_at: null, html_url: 'https://github.com/simmeh024/edictumgame/pull/1202',
  labels: [], author_association: 'OWNER', head: { repo: { full_name: 'simmeh024/edictumgame' } }, base: { repo: { full_name: 'simmeh024/edictumgame' } }, ...o });

test('a title names its tickets: once each, in capitals, Reach numbers whole, nothing inside a word', () => {
  assert.deepEqual(ticketsIn("Claim a discovery's hex on its own (VIT-VAF17)"), ['VIT-VAF17']);
  assert.deepEqual(ticketsIn('Fix vit-y9vuw and VIT-Y9VUW, then FR-VIT-AB12'), ['VIT-Y9VUW', 'FR-VIT-AB12']);
  assert.deepEqual(ticketsIn('Research tree arrows (VIT-Y9VUW, VIT-VJUHU)'), ['VIT-Y9VUW', 'VIT-VJUHU']);
  assert.deepEqual(ticketsIn('SVIT-ABCDE, VIT-AB, VIT-ABCDEFG, a VIT- prefix'), [], 'no ticket inside a word, too short or too long');
  assert.deepEqual(ticketsIn(''), []);
  assert.deepEqual(ticketsIn(null), []);
});

test('the step a pull request event is: opened by the team, edited to a new title, merged, closed', () => {
  const open = prOf(gh()), fork = prOf(gh({ author_association: 'NONE', head: { repo: { full_name: 'someone/edictumgame' } } }));
  assert.equal(stepOf(open, 'opened'), 'open');
  assert.equal(stepOf(open, 'reopened'), 'open');
  assert.equal(stepOf(open, 'edited', { title: { from: 'Claim a hex' } }), 'open', 'a title edited to name the ticket');
  assert.equal(stepOf(open, 'edited', { body: { from: '' } }), null, 'only a new title can name a new ticket');
  assert.equal(stepOf(fork, 'opened'), null, "a stranger's pull request moves no ticket");
  assert.equal(stepOf(prOf(gh({ author_association: 'COLLABORATOR', head: { repo: { full_name: 'friend/edictumgame' } } })), 'opened'), 'open', "a collaborator's fork does");
  const merged = prOf(gh({ state: 'closed', merged_at: '2026-12-19T17:30:00Z' }));
  assert.equal(stepOf(merged, 'closed'), 'merged');
  assert.equal(stepOf(prOf(gh({ ...fork, state: 'closed', merged_at: '2026-12-19T17:30:00Z', author_association: 'NONE' })), 'closed'), 'merged', 'a merge is always the team’s');
  assert.equal(stepOf(merged, 'edited', { title: {} }), null, 'a merged pull request’s title edit moves nothing');
  assert.equal(stepOf(prOf(gh({ state: 'closed' })), 'closed'), 'closed');
  /* one pull request looked at by hand (Run workflow): its state says the step */
  assert.equal(stepOf(open), 'open');
  assert.equal(stepOf(merged), 'merged');
  assert.equal(stepOf(prOf(gh({ state: 'closed' }))), 'closed');
  assert.equal(merged.pm, Date.parse('2026-12-19T17:30:00Z'));
  assert.equal(prOf(gh({ title: 'Fix it now (VIT-VAF17) [deploy now]' })).soon, true);
  assert.equal(prOf(gh({ labels: [{ name: 'Hotfix' }] })).soon, true, 'the hotfix label, any capitals');
  assert.equal(open.soon, false);
});

test('one ticket: In progress when opened, On train when merged, Resolved when already live, a note when closed', () => {
  const pr = prOf(gh()), at = { now: T0 };
  assert.deepEqual(prPlan({ st: 'new' }, {}, { ...at, step: 'open', pr }), { do: 'dev' });
  for (const st of ['investigating', 'seen', 'waiting', 'reopened']) assert.deepEqual(prPlan({ st }, {}, { ...at, step: 'open', pr }), { do: 'dev' }, st);
  assert.deepEqual(prPlan({ st: 'progress' }, { pr: 1100 }, { ...at, step: 'open', pr }), { do: 'link' }, 'In progress already: Fixed by changes to the new pull request');
  assert.equal(prPlan({ st: 'progress' }, { pr: 1202 }, { ...at, step: 'open', pr }), null, 'linked already: nothing');
  for (const st of ['train', 'fixed', 'closed']) {
    assert.equal(prPlan({ st }, {}, { ...at, step: 'open', pr }), null, st + ' is left alone');
    assert.equal(prPlan({ st }, {}, { ...at, step: 'merged', pr: { ...pr, pm: T0 } }), null, st + ' is left alone at the merge too');
  }
  const m = { ...pr, pm: T0 - 60e3 };
  assert.deepEqual(prPlan({ st: 'progress' }, { pr: 1202 }, { ...at, step: 'merged', pr: m }), { do: 'train', eta: SIX }, 'the next slot of the train');
  assert.deepEqual(prPlan({ st: 'new' }, {}, { ...at, step: 'merged', pr: m }), { do: 'train', eta: SIX }, 'a ticket nobody touched goes too');
  assert.deepEqual(prPlan({ st: 'progress' }, {}, { ...at, step: 'merged', pr: { ...m, soon: true } }), { do: 'train', eta: T0 + SOON }, 'a hotfix or [deploy now]: minutes');
  assert.deepEqual(prPlan({ st: 'progress' }, {}, { ...at, step: 'merged', pr: m, slots: [] }), { do: 'train', eta: T0 + SOON }, 'the train off: every merge deploys');
  assert.deepEqual(prPlan({ st: 'progress' }, {}, { ...at, step: 'merged', pr: m, last: { ok: true, headT: T0 } }), { do: 'resolve' }, 'already in the game');
  assert.deepEqual(prPlan({ st: 'progress' }, {}, { ...at, step: 'merged', pr: m, last: { ok: true, headT: T0 - 120e3 } }), { do: 'train', eta: SIX }, 'an older deploy does not carry it');
  /* the deploy of its own merge was quicker than this run: GitHub times a merge a second after its commit */
  const own = { ok: true, headT: m.pm - 1000, pr: 1202 };
  assert.deepEqual(prPlan({ st: 'progress' }, {}, { ...at, step: 'merged', pr: m, last: own }), { do: 'resolve' }, 'the live commit is its own merge');
  assert.deepEqual(prPlan({ st: 'progress' }, {}, { ...at, step: 'merged', pr: m, last: { ...own, pr: 1201 } }), { do: 'train', eta: SIX }, 'the live commit is the merge just before it');
  assert.deepEqual(prPlan({ st: 'progress' }, { pr: 1202 }, { ...at, step: 'closed', pr }), { do: 'note' });
  assert.equal(prPlan({ st: 'progress' }, { pr: 1100 }, { ...at, step: 'closed', pr }), null, 'another pull request’s ticket: nothing');
});

test('opened, merged, deployed: In progress with Fixed by, On train with its time, then Resolved by the deploy', async () => {
  const main = fakeDb({
    'bugs/VIT-VAF17': { by: 'u1', ti: 'The discovery hid the claim', st: 'new', kid: 'K1', note: 'Thanks, we are looking.' },
    'bugs/VIT-KIN22': { by: 'u2', ti: 'Cannot claim the hex', st: 'seen', kid: 'K1' },
    'bugs/VIT-OLD33': { by: 'u3', ti: 'Claim gone', st: 'fixed', kid: 'K1' },
    'bugs/VIT-OTHER': { by: 'u4', ti: 'Unrelated', st: 'new' },
    'known/K1': { ti: 'Confirmed issue VIT-VAF17', st: 'inv' },
    'bugStaff/VIT-VAF17': { own: 'staff1', log: [{ k: 'n', by: 'staff1', x: 'repro on phone', t: 1 }] },
  });
  const reach = fakeDb({ 'bugs/FR-VIT-AB12': { by: 't1', ti: 'Reach claim', st: 'waiting' }, 'bugs/VIT-OLD9D': { by: 't2', ti: 'Old Reach one', st: 'investigating' } });
  const dbs = [['(default)', main], ['forbidden', reach]];
  const title = 'Claim a hex on its own (VIT-VAF17, FR-VIT-AB12, VIT-OLD9D, VIT-NOPE1)';
  const opened = prOf(gh({ title }));
  const r1 = await runBugPr(dbs, { step: 'open', pr: opened, ids: ticketsIn(title), now: T0 - 3600e3 });
  assert.deepEqual(r1.missing, ['VIT-NOPE1']);
  assert.deepEqual(r1.moved.map(m => `${m.id}@${m.db}:${m.do}`).sort(), ['FR-VIT-AB12@forbidden:dev', 'VIT-KIN22@(default):dev', 'VIT-OLD9D@forbidden:dev', 'VIT-VAF17@(default):dev']);
  assert.deepEqual(r1.left, [{ id: 'VIT-OLD33', db: '(default)', st: 'fixed' }], 'a resolved report of the group stays as it is');
  const t1 = main.store.get('bugs/VIT-VAF17');
  assert.equal(t1.st, 'progress');
  assert.equal(t1.uby, BY);
  assert.equal(t1.note, 'Thanks, we are looking.', 'the note the player sees stays');
  assert.equal(main.store.get('bugs/VIT-OTHER').st, 'new', 'a ticket the title does not name is untouched');
  const s1 = main.store.get('bugStaff/VIT-VAF17');
  assert.equal(s1.pr, 1202, 'Fixed by is the pull request, as soon as it is opened');
  assert.equal(s1.own, 'staff1', 'the rest of the staff fields stay');
  assert.equal(s1.log.length, 2, 'the private note stays, the event follows it');
  assert.match(s1.log[1].x, /^pull request #1202 names this ticket in its title: In progress, Fixed by #1202$/);
  assert.equal(s1.log[1].by, 'github');
  assert.match(main.store.get('bugStaff/VIT-KIN22').log[0].x, /names a ticket of this known bug \(K1\)/);
  assert.equal(reach.store.get('bugStaff/VIT-OLD9D').pr, 1202, 'an older Reach ticket with a plain number is found in the Reach');
  assert.deepEqual(under(main, 'bugLetters/u1/'), [{ report: 'VIT-VAF17', ti: 'The discovery hid the claim', t: T0 - 3600e3, x: '', st: 'progress' }], 'the player is told work on a fix is under way');
  assert.deepEqual(under(main, 'bugThreads/VIT-VAF17/').map(x => x.x), ['Status: In progress. Work on a fix has started.']);
  assert.equal(main.store.get('known/K1').st, 'inv');

  /* the title edited again, or the workflow re-run: nothing moves twice */
  const again = await runBugPr(dbs, { step: 'open', pr: opened, ids: ticketsIn(title), now: T0 - 1800e3 });
  assert.deepEqual(again.moved, []);
  assert.equal(under(main, 'bugLetters/u1/').length, 1, 'one letter, not two');

  /* merged at 17:29 UTC: on the 18:00 train */
  const merged = prOf(gh({ title, state: 'closed', merged_at: new Date(T0 - 60e3).toISOString() }));
  const r2 = await runBugPr(dbs, { step: 'merged', pr: merged, ids: ticketsIn(title), now: T0 });
  assert.deepEqual(r2.moved.map(m => `${m.id}:${m.do}:${m.eta}`).sort(), [`FR-VIT-AB12:train:${SIX}`, `VIT-KIN22:train:${SIX}`, `VIT-OLD9D:train:${SIX}`, `VIT-VAF17:train:${SIX}`]);
  const t2 = main.store.get('bugs/VIT-VAF17');
  assert.equal(t2.st, 'train');
  assert.equal(t2.eta, SIX);
  assert.equal(t2.pm, T0 - 60e3);
  assert.deepEqual(under(main, 'bugLetters/u1/')[1], { report: 'VIT-VAF17', ti: 'The discovery hid the claim', t: T0, x: '', st: 'train', eta: SIX }, 'the letter carries the time, shown in the player’s own zone');
  assert.equal(under(main, 'bugThreads/VIT-VAF17/')[1].x, 'Status: On train. The fix reaches the game at 18:00 UTC on 19 Dec.');
  const s2 = main.store.get('bugStaff/VIT-VAF17');
  assert.equal(s2.res, 'fixed');
  assert.equal(s2.dep, '');
  assert.match(s2.log.at(-1).x, /^pull request #1202 names this ticket in its title and is merged: on the train, in the game at 18:00 UTC on 19 Dec; resolution Fixed$/);

  /* the 18:00 deploy went live: the release train resolves them, as for a ticket the team put on the train */
  const r3 = await runBugTrain(main, { now: SIX + 600e3, deploy: { ok: true, headT: T0 - 60e3, sha: 'abc' } });
  assert.deepEqual(r3.resolved.sort(), ['VIT-KIN22', 'VIT-VAF17']);
  assert.equal(main.store.get('bugs/VIT-VAF17').st, 'fixed');
  assert.deepEqual(under(main, 'bugLetters/u1/').map(l => l.kind || l.st), ['progress', 'train', 'live'], 'In progress, On train, then the letter saying it is fixed');
  const r4 = await runBugTrain(reach, { now: SIX + 600e3, deploy: { ok: true, headT: T0 - 60e3, sha: 'abc' } });
  assert.deepEqual(r4.resolved.sort(), ['FR-VIT-AB12', 'VIT-OLD9D']);
});

test('merged when its fix is already in the game: Resolved at once, with the letter, and its known bug fixed', async () => {
  const db = fakeDb({ 'bugs/VIT-VAF17': { by: 'u1', ti: 'Hex', st: 'progress', kid: 'K1' }, 'known/K1': { st: 'inv' },
    'bugStaff/VIT-VAF17': { pr: 1100 }, 'deskTrain/last': { ok: true, headT: T0 } });
  const r = await runBugPr([['(default)', db]], { step: 'merged', pr: prOf(gh({ state: 'closed', merged_at: new Date(T0 - 60e3).toISOString() })), ids: ['VIT-VAF17'], now: T0 + 60e3 });
  assert.deepEqual(r.moved, [{ id: 'VIT-VAF17', db: '(default)', do: 'resolve' }]);
  assert.equal(db.store.get('bugs/VIT-VAF17').st, 'fixed');
  assert.equal(db.store.get('known/K1').st, 'fixed');
  const s = db.store.get('bugStaff/VIT-VAF17');
  assert.equal(s.pr, 1202);
  assert.equal(s.rs, T0 + 60e3);
  assert.match(s.log.at(-1).x, /already in the game: resolved \(was #1100\)$/);
  assert.deepEqual(under(db, 'bugLetters/u1/').map(l => l.kind), ['live']);
});

test('the desk’s Resolve reads the same rule: live by the time of the merge, or as the live commit’s own pull request', async () => {
  const src = read('game/parts/js/2026-12-11-desk-train.js'), fn = name => { const i = src.indexOf('async function ' + name + '('); assert.ok(i > 0, name); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
  const pm = 1797952309000, check = async last => {
    const ctx = vm.createContext({ Date, Number, Math, String, Array, DKX: {}, DK_REPO: 'x/y', S: { db: { doc: () => ({ get: async () => ({ exists: !!last, data: () => last }) }) } }, dkPrOf: b => b.staff.pr, dkNextSlot: () => SIX,
      fetch: async () => ({ ok: true, status: 200, json: async () => ({ merged_at: new Date(pm).toISOString(), title: 'A settled colony stays', labels: [] }) }) });
    vm.runInContext(fn('dkTrainLast') + fn('dkTrainCheck'), ctx);
    return !!(await ctx.dkTrainCheck({ staff: { pr: 1276 } }, pm)).live;
  };
  assert.equal(await check({ ok: true, headT: pm - 1000, pr: 1276 }), true, 'the live commit is its own merge');
  assert.equal(await check({ ok: true, headT: pm }), true);
  assert.equal(await check({ ok: true, headT: pm - 1000, pr: 1275 }), false);
  assert.equal(await check({ ok: true, headT: pm - 1000 }), false, 'a deploy noted before the number was kept');
  assert.equal(await check(null), false);
});

test('closed without merging: the staff are told, the ticket stays; another pull request takes Fixed by over', async () => {
  const db = fakeDb({ 'bugs/VIT-VAF17': { by: 'u1', ti: 'Hex', st: 'progress' }, 'bugStaff/VIT-VAF17': { pr: 1202 } });
  const r = await runBugPr([['(default)', db]], { step: 'closed', pr: prOf(gh({ state: 'closed' })), ids: ['VIT-VAF17'], now: T0 });
  assert.deepEqual(r.moved.map(m => m.do), ['note']);
  assert.equal(db.store.get('bugs/VIT-VAF17').st, 'progress');
  assert.match(db.store.get('bugStaff/VIT-VAF17').log.at(-1).x, /^pull request #1202 was closed without merging: the ticket stays In progress$/);
  assert.deepEqual(under(db, 'bugLetters/'), [], 'the player is not told');
  await runBugPr([['(default)', db]], { step: 'open', pr: prOf(gh({ number: 1230 })), ids: ['VIT-VAF17'], now: T0 + 60e3 });
  assert.equal(db.store.get('bugStaff/VIT-VAF17').pr, 1230);
  assert.match(db.store.get('bugStaff/VIT-VAF17').log.at(-1).x, /Fixed by #1230 \(was #1202\)$/);
});

test('the workflow runs main’s copy for pull requests to main, and never the pull request’s code', () => {
  const wf = read('.github/workflows/bug-pr.yml');
  assert.match(wf, /\n  pull_request:\n\s+types: \[opened, edited, reopened, closed\]\n\s+branches: \[main\]/);
  /* GitHub blocks pull_request_target on public repositories by default: every run of it ended in startup_failure */
  assert.doesNotMatch(wf.replace(/^\s*#.*$/gm, ''), /pull_request_target/, 'no pull_request_target trigger');
  assert.match(wf, /workflow_dispatch:/);
  assert.match(wf, /ref: main\n/);
  assert.doesNotMatch(wf, /pull_request\.head|head_ref|head\.sha/, 'nothing of the pull request is checked out');
  /* the title is the pull request author's: read from the event file by the script, never pasted into a shell */
  const runs = [...wf.matchAll(/run: \|\n((?:\s{10}.*\n?)+)/g)].map(m => m[1]).join('\n');
  assert.doesNotMatch(runs, /\$\{\{/, 'no expression inside a run block');
  assert.match(wf, /node scripts\/bug-pr\.mjs --project "\$PROJECT_ID" --event "\$GITHUB_EVENT_PATH"/);
  assert.match(wf, /npm ci --prefix functions/);
});

test('the desk names GitHub, the Fixed by hint says a title links itself, and the fixed letter thanks the player', () => {
  assert.match(read('game/parts/js/2026-12-11-bug-desk.js'), /const who=id=>id==='github'\?'GitHub':/);
  assert.match(read('game/parts/js/2026-12-11-desk-train.js'), /One whose title names this ticket links itself when it is opened, and puts the ticket On train when it is merged/);
  assert.match(read('game/parts/js/0650-bureau-of-national-finery.js'), /if\(l\.kind==='live'\)return 'The fix is now in the game: the problem you reported has been fixed\. Thank you for helping improve Edictum!/);
  assert.match(read('docs/bug-desk.md'), /Tickets named in a pull request's title/);
});
