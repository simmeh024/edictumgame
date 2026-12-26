// Story text after the first page (19 December 2026, docs/game-source.md): the edicts' and the stories' text loads once
// the game runs, and until then each text is a placeholder. Start-up code that copies a text is mended when it arrives;
// start-up code that reads it (a test of it, a template filled from it) is not, and must wait for it (lteAfter, lteReady).
// This loads an audit build (LATE_AUDIT=1, which lists every top-level binding) twice with the same nation: with the
// text in before the game, as before that day, and with it held back while every page is visited. Once all text is in:
// no binding holds a placeholder, no template is left unfilled that the first had filled, and the edicts and the
// computer nations are the same in both.
//   npm run test:late-texts   (this builds the audit game itself, and puts the ordinary game back when it is done: the
//   Hosting emulator serves public/ from disk)
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { player, open, found, check, finish, sleep } from './lib.mjs';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), assets = path.join(repo, 'public', 'assets');
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const pub = path.join(repo, 'public'), kept = path.join(mkdtempSync(path.join(os.tmpdir(), 'late-texts-')), 'public');
cpSync(pub, kept, { recursive: true });   /* the ordinary game, to put back: a second build would take a minute */
const restore = () => { rmSync(pub, { recursive: true, force: true }); cpSync(kept, pub, { recursive: true }); rmSync(path.dirname(kept), { recursive: true, force: true }); };
try {
const built = spawnSync(PY, ['build.py'], { cwd: repo, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, LATE_AUDIT: '1' } });
if (built.status !== 0) throw new Error('build.py failed');
const lateFiles = readdirSync(assets).filter(f => /^(content|story-[a-z]+)\.[0-9a-f]+\.js$/.test(f));
const late = lateFiles.map(f => readFileSync(path.join(assets, f), 'utf8'));
check('an audit build with the edicts’ text and three stories after start', lateFiles.length === 4 && readdirSync(assets).some(f => /^game-test\.[0-9a-f]+\.js$/.test(f) && readFileSync(path.join(assets, f), 'utf8').includes('__edictumAudit')), lateFiles.join());

const A = await player('late-found');
await open(A); await found(A, 'Lateland'); await sleep(3000);
const state = await A.ctx.storageState({ indexedDB: true });
await A.ctx.close();

/* every binding as JSON: functions, page elements and repeats by a mark, Maps and Sets by their entries */
const SNAP = () => {
  const seen = new WeakMap(); let n = 0;
  const ser = (v, depth) => {
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? 'ƒ' : typeof v === 'number' && !Number.isFinite(v) ? String(v) : v;
    if (v instanceof Node || v === window) return 'node';
    if (seen.has(v)) return '@' + seen.get(v);
    seen.set(v, ++n);
    if (depth > 40) return '…';
    if (Array.isArray(v)) return v.map(x => ser(x, depth + 1));
    if (v instanceof Map) return { '#map': [...v].map(([k, x]) => [ser(k, depth + 1), ser(x, depth + 1)]) };
    if (v instanceof Set) return { '#set': [...v].map(x => ser(x, depth + 1)) };
    if (ArrayBuffer.isView(v)) return { '#ta': v.length };
    if (v instanceof RegExp) return String(v);
    if (v instanceof Date) return 'date';
    const o = {};
    for (const k of Object.keys(v)) { let x; try { x = v[k]; } catch (e) { x = '!'; } o[k] = ser(x, depth + 1); }
    return o;
  };
  const { names, roots } = window.__edictumAudit(), out = {};
  names.forEach((nm, i) => { try { out[nm] = JSON.stringify(ser(roots[i], 0)); } catch (e) { out[nm] = 'ERR ' + e.message; } });
  return out;
};
const VIEWS = 'nation issues map cities diplomacy intel trade government games museum achievements passport census stats region dispatch assembly world space messages flock settings customise help nation'.split(' ');
const visit = async (P, ms) => { for (const v of VIEWS) { await P.evaluate(v => { const b = document.querySelector(`.nav [data-v="${v}"]`); if (b) b.click(); }, v).catch(() => {}); await sleep(ms); } };

const snaps = {}, errs = {};
for (const kind of ['early', 'late']) {
  const P = await player('late-' + kind, { storageState: state });
  errs[kind] = [];
  P.on('pageerror', e => errs[kind].push(String(e).slice(0, 300)));
  /* early: the text files run just before the game, so it starts with every text, as before 19 December 2026 */
  if (kind === 'early') await P.ctx.route(/\/assets\/game-test\.[0-9a-f]+\.js/, async r => {
    const res = await r.fetch(); await r.fulfill({ response: res, body: late.join('\n') + '\n' + await res.text() });
  });
  /* late: the edicts' text held back while every page is visited, so a memo or cache made from a placeholder shows */
  else await P.ctx.route(/\/assets\/content\./, async r => { await sleep(10000); await r.continue(); });
  await open(P);
  await P.waitForFunction(() => window.__edictum && window.__edictumAudit && window.G, null, { timeout: 30000 });
  if (kind === 'late') check('the game runs before the edicts’ text is in', await P.evaluate(() => !window.EDICTUM_PROBE.late().L.done.main));
  await visit(P, 300);
  await P.evaluate(() => window.__edictum.lateAll());
  await visit(P, 150); await sleep(3000);
  snaps[kind] = await P.evaluate(SNAP);
  await P.ctx.close();
}
const E = snaps.early, L = snaps.late;
check('both pages list the same bindings', Object.keys(E).join() === Object.keys(L).join() && Object.keys(E).length > 2000, Object.keys(E).length + ' / ' + Object.keys(L).length);
const holding = Object.keys(L).filter(k => (L[k] || '').includes('\u2063'));
check('once the text is in, no binding holds a placeholder', !holding.length, holding.join());
/* {N}-style words, and the colours a glyph is filled with (fill="$b": a memo that kept a placeholder, 20 December 2026) */
const TOK = /\{(?:N|D|L|CAP|NB|NBD|NBL|NBCAP|LDR|CUR|A|As|DISH)\}|=\\?"\$[a-z]{1,2}\\?"/g, tok = v => ((v || '').match(TOK) || []).length, toks = o => Object.values(o).reduce((s, v) => s + tok(v), 0);
/* a failure says which bindings differ. dspMemo by one: the Dispatch keeps the template of its readers' letters, so a load
   that made another day's edition as well has one more, which no player sees (CI, 23 December 2026) */
const differ = Object.keys(L).filter(k => tok(L[k]) !== tok(E[k])).map(k => `${k} ${tok(E[k])}→${tok(L[k])}`);
check('no template is left unfilled that the text in before the game had filled', toks(L) <= toks(E), [toks(E) + ' / ' + toks(L), ...differ].join(', '));
/* the edicts' own flags (nbx, read from the text) and the computer nations' laws (their pool and their filled-in text) */
const norm = x => (x || '').replace(/"@\d+"/g, '"@"').replace(/\b1[78]\d{11}\b/g, 'T').replace(/-?\d+\.\d{4,}/g, 'F');
for (const k of ['ISSUES', 'ISSUE_BY_ID', 'ISSUES_RANDOM', 'NPC_NATIONS', 'NPC_BASE']) {
  const a = norm(E[k]), b = norm(L[k]); let i = 0; while (i < a.length && a[i] === b[i]) i++;
  check(`${k} is the same whether the text came before the game or after`, a.length > 100 && a === b, a === b ? '' : a.slice(Math.max(0, i - 150), i + 150) + '  ≠  ' + b.slice(Math.max(0, i - 150), i + 150));
}
check('no page errors either way', !errs.early.length && !errs.late.length, JSON.stringify(errs));
} finally { restore(); }
await finish();
