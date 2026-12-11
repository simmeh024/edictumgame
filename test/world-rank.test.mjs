// The World Ranking (3 December 2026): the Monday it counts, every region ranked together (ties share a rank), the
// pages of 50, the public documents (no uid in them), the order they are written in, and the wiring: the game's
// count (wrlBake), the Census's button, the page, the rules and the Monday workflow.
// Run with: node --test test/world-rank.test.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monday, rankHash, rankAll, rankDocs, writeRank, RANK_PER, FLAG_MAX } from '../jobs/stats/world-rank-core.mjs';
import { gameSource } from '../game/source.mjs';

const src = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = gameSource(), job = src('jobs/stats/world-rank.mjs'), wf = src('.github/workflows/world-rank.yml'), rules = src('firestore.rules');
const DAY = 864e5;

test('the count is the Monday 00:00 UTC on or before the moment', () => {
  const mon = Date.UTC(2026, 10, 30);                                    // Monday 30 November 2026
  assert.equal(new Date(mon).getUTCDay(), 1);
  assert.equal(monday(mon), mon, 'Monday at midnight is its own count');
  assert.equal(monday(mon + 1), mon);
  assert.equal(monday(mon - 1), mon - 7 * DAY, 'a minute before midnight on Sunday is last week’s');
  assert.equal(monday(Date.UTC(2026, 11, 3, 23, 40)), mon, 'a Thursday');
  assert.equal(monday(Date.UTC(2026, 11, 6, 23, 59, 59)), mon, 'the Sunday after');
  assert.equal(monday(Date.UTC(2027, 0, 1)), Date.UTC(2026, 11, 28), 'across the new year');
});

test('a nation’s mark is the first 12 hex digits of SHA-256 of the salted id, and the game makes the same', () => {
  assert.equal(rankHash('abc'), createHash('sha256').update('edictum-world-rank|abc').digest('hex').slice(0, 12));
  assert.match(rankHash('x'), /^[0-9a-f]{12}$/);
  assert.notEqual(rankHash('a'), rankHash('b'));
  assert.match(game, /const WRL_PER=50,WRL_WEEK=7\*DAY,WRL_SALT='edictum-world-rank\|'/);
  assert.match(game, /crypto\.subtle\.digest\('SHA-256',new TextEncoder\(\)\.encode\(WRL_SALT\+id\)\)/);
  assert.match(game, /slice\(0,6\)\.map\(x=>x\.toString\(16\)\.padStart\(2,'0'\)\)/, 'six bytes, 12 hex digits');
});

test('every region ranked together: highest first, ties share the first rank and go by name', () => {
  const all = rankAll([
    { reg: 'meridian', rows: [{ id: 'a', nm: 'Zeta', p: 900 }, { id: 'b', nm: 'Alpha', p: 1200 }] },
    { reg: 'frostmarch', rows: [{ id: 'c', nm: 'Beta', p: 900 }, { id: 'd', nm: 'Gamma', p: 500 }, { id: 'a', nm: 'Zeta again', p: 9999 }] },
    { reg: 'saffron', rows: [] },
  ]);
  assert.deepEqual(all.map(x => [x.nm, x.rg, x.p, x.r]), [['Alpha', 'meridian', 1200, 1], ['Beta', 'frostmarch', 900, 2], ['Zeta', 'meridian', 900, 2], ['Gamma', 'frostmarch', 500, 4]]);
});

test('names are tidied, Potentia is a whole number of at least 1, and a long flag is left out', () => {
  const big = { p: 'tri-v', c: ['#000', '#fff', '#f00'], l: Array.from({ length: 400 }, (_, i) => ({ k: 'star', x: i })) };
  const [x, y] = rankAll([{ reg: 'meridian', rows: [{ id: 'a', nm: '  Very   long name '.repeat(5), p: 12.6, f: { p: 'tri-h', c: ['#111', '#222', '#333'] } }, { id: 'b', nm: 'B', p: -3, f: big }] }]);
  assert.equal(x.nm.length, 40);
  assert.doesNotMatch(x.nm, /\s\s/);
  assert.equal(x.p, 13);
  assert.equal(y.p, 1);
  assert.equal(typeof x.f, 'string', 'the flag is kept as its JSON (Firestore holds no lists within lists)');
  assert.deepEqual(JSON.parse(x.f), { p: 'tri-h', c: ['#111', '#222', '#333'] });
  assert.ok(JSON.stringify(big).length > FLAG_MAX);
  assert.equal(y.f, '');
});

test('the documents: pages of 50, the meta with each nation’s mark and Potentia in order, and no uid anywhere', () => {
  const rows = Array.from({ length: 123 }, (_, i) => ({ id: 'uid-' + i, nm: 'N' + i, p: 5000 - i }));
  const at = Date.UTC(2026, 10, 30), all = rankAll([{ reg: 'meridian', rows }]);
  const { meta, pages } = rankDocs(all, { at, made: at + 5e6, regs: 1, pit: true });
  assert.equal(RANK_PER, 50);
  assert.equal(pages.length, 3);
  assert.deepEqual(pages.map(p => [p.k, p.rows.length, p.at]), [[1, 50, at], [2, 50, at], [3, 23, at]]);
  assert.deepEqual(pages[1].rows[0], { r: 51, nm: 'N50', rg: 'meridian', p: 4950 });
  assert.equal(meta.n, 123);
  assert.equal(meta.pages, 3);
  assert.equal(meta.per, 50);
  assert.equal(meta.at, at);
  assert.equal(meta.pit, true);
  assert.equal(meta.h[60], rankHash('uid-60'));
  assert.equal(meta.p[60], 4940);
  const text = JSON.stringify({ meta, pages });
  assert.ok(!/uid-\d/.test(text), 'no uid in the public documents');
  assert.equal(rankDocs(all, { at, per: 7 }).pages.length, 18, 'another page size');
  assert.equal(rankDocs([], { at }).meta.pages, 0, 'nobody to rank: a meta and no pages');
});

test('a meta too large for one document says so instead of failing to write', () => {
  const all = Array.from({ length: 60000 }, (_, i) => ({ id: 'u' + i, nm: 'N', rg: 'meridian', p: 100, r: 1, f: '' }));
  assert.throws(() => rankDocs(all, { at: 1 }), /1 MiB/);
});

test('the pages are written before the meta, and pages a smaller ranking no longer has are deleted after it', async () => {
  const log = [];
  const db = {
    doc: p => ({ p }),
    batch: () => { const ops = []; return { set: (r, d) => ops.push(['set', r.p]), delete: r => ops.push(['del', r.p]), commit: async () => { log.push(ops.slice()); } }; },
  };
  db.doc = p => ({ p, set: async () => log.push([['set', p]]) });
  const all = rankAll([{ reg: 'meridian', rows: Array.from({ length: 60 }, (_, i) => ({ id: 'u' + i, nm: 'N' + i, p: 100 - i })) }]);
  const r = await writeRank(db, rankDocs(all, { at: 1 }), 5);
  const flat = log.flat();
  assert.deepEqual(flat.map(x => x.join(' ')), ['set rankWorld/p1', 'set rankWorld/p2', 'set rankWorld/meta', 'del rankWorld/p3', 'del rankWorld/p4', 'del rankWorld/p5']);
  assert.deepEqual(r, { written: 3, deleted: 3 });
});

test('the job reads the records as they stood at the count, ranks only after every region is counted, and runs the game’s own count', () => {
  assert.match(job, /runTransaction\(tx => tx\.get\(db\.collection\('nations'\)\.select\(\.\.\.FIELDS\)\), \{ readOnly: true, readTime: Timestamp\.fromMillis\(at\) \}\)/);
  assert.match(job, /if \(pit\) await ctx\.clock\.install\(\{ time: readAt \}\)/, 'the page’s clock is set to the count');
  assert.match(job, /window\.G\.HMB\(\)\.wrlBake\(raws, hidden\)/);
  assert.match(job, /if \(failed\) \{[\s\S]*?process\.exit\(1\);/, 'a region that failed writes nothing');
  assert.match(job, /const due = force \|\| prevAt < at;/);
  assert.match(job, /if \(!due\) \{ console\.log\(JSON\.stringify\(\{ skipped:/);
});

test('the game counts a region as the Census does, and leaves the computer’s and hidden nations out', () => {
  const a = game.indexOf('function wrlBake('), body = game.slice(a, game.indexOf('\n}\n', a));
  assert.ok(a > 0);
  assert.match(body, /auditNation\(n,raw,id,t0,false\)/, 'records held to their saves, as every player’s game holds them');
  assert.match(body, /if\(isDormant\(n\)\)continue;\(hid\.has\(id\)\?hw:w\)\[id\]=n;/);
  assert.match(body, /potentiaSnapshot\(all,now\)/);
  assert.match(body, /if\(x\.npc\|\|!w\[x\.id\]\)continue;/);
  assert.match(game, /HMB:\(\)=>\(\{RCTRL,hmBake,wrlBake,/);
});

test('the Census has the World Ranking button above the regional ranking, and the page is #ranking under the Census', () => {
  assert.match(game, /<div class="cen-side">\$\{wrlTile\(now\)\}\n    <aside class="board" id="board"/);
  assert.match(game, /data-act="go" data-v="ranking"><span class="wrl-tile-ic">/);
  assert.match(game, /case 'ranking':return wrlView\(now\);/);
  assert.match(game, /NAV_PARENT\.ranking='census';/);
  assert.equal((game.match(/'census','ranking','stats'/g) || []).length, 2, 'the address opens it, also going back');
  assert.match(game, /OBS_VIEWS=OBS_NAV\.concat\('visit','stats','alliance','ranking'\)/);
  assert.match(game, /data-act="wrl-me"[^>]*>See my rank<\/button>/);
  assert.match(game, /<dt>Last update<\/dt>/);
  assert.match(game, /<dt>Next update<\/dt>/);
});

test('the rules let anyone read the ranking and nobody but the job write it', () => {
  assert.match(rules, /match \/rankWorld\/\{doc\} \{ allow read: if true; allow write: if false; \}/);
});

test('the workflow asks on Mondays, checks before it builds, and needs the service account', () => {
  const crons = [...wf.matchAll(/cron: '(\d+) (\d+) \* \* (\d)'/g)].map(m => [+m[1], +m[2], +m[3]]);
  assert.ok(crons.length >= 8);
  assert.deepEqual(crons[0], [3, 0, 1], 'the first ask is three minutes after Monday 00:00 UTC');
  assert.ok(crons.every(([, , d]) => d === 1 || d === 2), 'Mondays (and a last ask on Tuesday)');
  assert.ok(wf.indexOf('--check') < wf.indexOf('python3 build.py'), 'the check comes before the build');
  assert.match(wf, /if: steps\.due\.outputs\.due == 'true'/);
  assert.match(wf, /secrets\.FIREBASE_SERVICE_ACCOUNT/);
});
