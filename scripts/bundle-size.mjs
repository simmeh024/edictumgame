// Bundle size (.github/workflows/size.yml): how much each built file grows in a pull request.
//
// Players download the start-up files before they can play, and the game's script grew from 1.94 MB to 2.73 MB brotli
// in 18 days (about 44 KB a day) without anyone seeing it happen. This measures a build (python3 build.py --out <dir>):
// every file under assets/ by its name without the fingerprint (game.js, app.css, fonts/cinzel-….woff2), index.html, and
// the Firebase SDK as one row, "firebase": the bundle build.py makes (assets/firebase.<hash>.js, since 14 December 2026),
// or in older builds the SDK's own files (vendor/firebase/<version>/*.js), so a new SDK version stays the same row. The
// regions' maps (assets/maps-<region>.<hash>.js, one per region since 14 December 2026) are one row too, "maps.js": the
// largest of them, as a page loads one region's map before play. Older builds had every map in one maps.js.
// Each in raw bytes, gzip (level 9) and brotli (quality 11, text mode), close to what Firebase Hosting serves. Files that
// are compressed already (fonts, mp3, pictures) are served as they are, so they count at their own size.
//
//   node scripts/bundle-size.mjs --dir <dir> [--json <file>]     one build's table (and its measurement, kept to compare)
//   node scripts/bundle-size.mjs --base <dir|json> --head <dir|json> [--budget-kb 20] [--allow] [--ceilings <json>]
//
// The comparison prints a markdown table (and adds it to $GITHUB_STEP_SUMMARY on GitHub) and exits 1 when a watched
// file (WATCHED) or the start-up total grows by more than the budget in brotli KB (1 KB = 1,000 bytes), unless --allow
// (the workflow passes it when the pull request has the label size-ok). Shrinking is always fine.
// With --ceilings (scripts/load-budget.json, its ceilingsKb; #784) it also exits 1 when a file named there weighs more
// than its ceiling after the pull request, however little it grew; --allow does not lift a ceiling, a pull request
// that changes the file does. A file already over its ceiling before the pull request passes while it does not grow.
import { readFileSync, readdirSync, statSync, appendFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import zlib from 'node:zlib';

/* everything the page loads before play (build.py, game_loader: the SDK, its region's map, the regions' and computer
   nations' texts, game, shim; the page and its styles). Since 19 December 2026 the edicts' text (content.js) and the
   stories' letters (story-*.js) load once the game runs (game/parts/js/0005-late-texts.js); a build from before then,
   which has no texts.js, loaded content.js before play instead (startupFiles), so a comparison across the change is
   still like for like. */
export const STARTUP = ['firebase', 'maps.js', 'texts.js', 'game.js', 'shim.js', 'app.css', 'index.html'];
export const startupFiles = m => m.files['texts.js'] || !m.files['content.js'] ? STARTUP : STARTUP.map(n => n === 'texts.js' ? 'content.js' : n);
export const TOTAL = 'start-up total';
/* the files that fail the check when they grow over the budget; fr.js, anthem.js and perf.js load only for some players.
   content.js is downloaded by every player soon after play starts, so it is still watched. */
export const WATCHED = ['game.js', 'content.js', 'texts.js', 'app.css', 'maps.js', 'shim.js', TOTAL];
/* served as they are: compressing them again gains nothing (and brotli 11 on the 6 MB anthem takes seconds for nothing) */
const PACKED = /\.(woff2?|mp3|ogg|m4a|mp4|webm|png|jpe?g|gif|webp|avif|ico|zip|gz|br)$/i;
const KB = 1000;

/* game.9cddfe9146.js → game.js (build.py's hashed(): the first 10 hex of a sha256 before the extension) */
export const logical = rel => rel.replace(/\.[0-9a-f]{10}(\.[^./]+)$/, '$1');
/* a region's map (maps-greywater.js), not the Forbidden Reach's (maps-reach.js), which only a tab in the Reach loads */
export const regionMap = name => /^maps-[a-z0-9-]+\.js$/.test(name) && name !== 'maps-reach.js';

/* compressions run on libuv's thread pool, so the files of a build (and two builds) compress side by side */
const brotli = promisify(zlib.brotliCompress), gzip = promisify(zlib.gzip);
async function sizes(file) {
  if (PACKED.test(file)) { const n = statSync(file).size; return { raw: n, gz: n, br: n }; }
  const buf = readFileSync(file);
  const [g, b] = await Promise.all([gzip(buf, { level: 9 }), brotli(buf, { params: {
    [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
    [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } })]);
  return { raw: buf.length, gz: g.length, br: b.length };
}

const walk = (dir, rel = '') => readdirSync(join(dir, rel), { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(dir, rel + e.name + '/') : e.isFile() ? [rel + e.name] : []);
const add = (a, b) => ({ raw: a.raw + b.raw, gz: a.gz + b.gz, br: a.br + b.br });
const ZERO = { raw: 0, gz: 0, br: 0 };

/* a build folder → {files: {name: {raw, gz, br, path}}}; source maps and the tests' copy of the game (game-test.js, build.py's
   players_game) are left out: players never download them */
export async function measure(dir) {
  dir = resolve(dir);
  const has = p => { try { return statSync(join(dir, p)); } catch { return null; } };
  if (!has('index.html')?.isFile() || !has('assets')?.isDirectory())
    throw new Error(`${dir} is not a build: it has no index.html and assets/ (build one with python3 build.py --out <dir>)`);
  const jobs = [['index.html', ['index.html']]], seen = new Map(), regions = [];
  for (const rel of walk(join(dir, 'assets')).filter(f => !f.endsWith('.map'))) {
    const name = logical(rel);
    if (name === 'game-test.js') continue;
    if (seen.has(name)) throw new Error(`two files in ${dir} are both ${name}: assets/${seen.get(name)} and assets/${rel} (an older build left in the folder?)`);
    seen.set(name, rel);
    if (regionMap(name)) regions.push('assets/' + rel);
    else jobs.push([name === 'firebase.js' ? 'firebase' : name, ['assets/' + rel]]);
  }
  /* the SDK is one row: its folder is named after the version, which an update changes */
  const fb = has('vendor/firebase')?.isDirectory() ? walk(join(dir, 'vendor/firebase')).filter(f => f.endsWith('.js')).map(f => 'vendor/firebase/' + f) : [];
  if (fb.length && seen.has('firebase.js')) throw new Error(`${dir} has the Firebase SDK twice: assets/${seen.get('firebase.js')} and vendor/firebase/`);
  if (fb.length) jobs.push(['firebase', fb]);
  if (regions.length && seen.has('maps.js')) throw new Error(`${dir} has every map in assets/${seen.get('maps.js')} and one per region as well`);
  const files = {};
  await Promise.all(jobs.map(async ([name, paths]) => {
    const s = (await Promise.all(paths.map(p => sizes(join(dir, p))))).reduce(add, ZERO);
    files[name] = { ...s, path: paths.length > 1 ? paths.join(' ') : paths[0] };
  }));
  /* the regions' maps: the largest, the most a page loads before play */
  if (regions.length) {
    const each = await Promise.all(regions.map(async p => ({ ...(await sizes(join(dir, p))), path: p })));
    files['maps.js'] = each.reduce((a, b) => b.br > a.br ? b : a);
  }
  return { files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))) };
}

/* the start-up files first (in loading order), then the rest by name */
const order = name => { const i = [TOTAL, ...STARTUP].indexOf(name); return i < 0 ? 99 : i; };

/* what the page loads before play, summed file by file (each is compressed on its own when served) */
export function startup(m) {
  const there = startupFiles(m).filter(n => m.files[n]);
  return there.length ? there.reduce((s, n) => add(s, m.files[n]), ZERO) : null;
}

/* base and head measurements → {rows, over, past, pass}; a row's dBr/dGz/dRaw are head − base (a missing side counts as
   0); ceilings ({name: KB}) are the most a file may weigh in brotli after the pull request (row.ceiling, row.past) */
export function compare(base, head, { budgetKb = 20, allow = false, ceilings = {} } = {}) {
  const budget = budgetKb * KB;
  const b = { ...base.files, [TOTAL]: startup(base) }, h = { ...head.files, [TOTAL]: startup(head) };
  const names = [...new Set([...Object.keys(b), ...Object.keys(h)])].filter(n => b[n] || h[n])
    .sort((x, y) => order(x) - order(y) || x.localeCompare(y));
  const rows = names.map(name => {
    const was = b[name] || null, now = h[name] || null, z = s => s || ZERO;
    const row = { name, base: was, head: now, dRaw: z(now).raw - z(was).raw, dGz: z(now).gz - z(was).gz, dBr: z(now).br - z(was).br,
      status: !was ? 'new' : !now ? 'removed' : was.raw === now.raw && was.br === now.br ? 'same' : 'changed', watched: WATCHED.includes(name) };
    row.over = row.watched && row.dBr > budget;
    const cap = Number(ceilings[name]);
    if (Number.isFinite(cap) && cap > 0) { row.ceiling = cap * KB; row.past = !!now && now.br > row.ceiling && row.dBr > 0; }
    return row;
  });
  const over = rows.filter(r => r.over).map(r => r.name), past = rows.filter(r => r.past).map(r => r.name);
  return { rows, over, past, pass: (allow || !over.length) && !past.length, allow, budgetKb };
}

const size = n => n == null ? '–' : n >= 1e6 ? (n / 1e6).toFixed(2) + ' MB' : (n / KB).toFixed(1) + ' KB';
const delta = n => n === 0 ? '±0' : (n > 0 ? '+' : '−') + (Math.abs(n) / KB).toFixed(1) + ' KB';
const pct = (d, was) => was && d ? ` (${d > 0 ? '+' : '−'}${(Math.abs(d) / was * 100).toFixed(1)}%)` : '';
const startupNote = 'The start-up total is what the page loads before play: the Firebase SDK (app, auth, firestore), maps.js (its region\'s map: the largest region\'s), texts.js (the regions\' and computer nations\' texts), game.js, shim.js, app.css and index.html. The edicts\' text (content.js) and the stories\' letters (story-*.js) load once the game runs; in a build from before 19 December 2026, which has no texts.js, content.js counts instead.';

/* the comparison as markdown: the watched and start-up rows always, any other file only when it changed, came or went */
export function report(c) {
  const shown = c.rows.filter(r => r.watched || STARTUP.includes(r.name) || r.status !== 'same'), quiet = c.rows.length - shown.length;
  const line = r => {
    const name = r.name === TOTAL ? '**start-up total**' : r.status === 'new' ? `${r.name} (new)` : r.status === 'removed' ? `${r.name} (removed)` : r.name;
    let ch = delta(r.dBr) + pct(r.dBr, r.base?.br);
    if (r.over) ch = `**${ch}, over budget**`;
    if (r.past) ch = `**${ch.replace(/^\*\*|\*\*$/g, '')}, past its ceiling of ${size(r.ceiling)}**`;
    return `| ${name} | ${size(r.base?.br)} | ${size(r.head?.br)} | ${ch} | ${delta(r.dRaw)} |`;
  };
  const verdict = !c.over.length ? `Within budget: no watched file grew by more than ${c.budgetKb} KB brotli.`
    : `Over budget (${c.budgetKb} KB brotli): ${c.over.map(n => `${n} ${delta(c.rows.find(r => r.name === n).dBr)}`).join(', ')}. ` +
      (c.allow ? 'Allowed: the pull request has the label `size-ok`.' : 'If the growth is wanted, add the label `size-ok` to the pull request and this check passes.');
  const capped = c.rows.filter(r => r.ceiling);
  const ceil = !capped.length ? '' : c.past.length
    ? `Past its ceiling: ${c.past.map(n => { const r = c.rows.find(x => x.name === n); return `${n} ${size(r.head.br)} (ceiling ${size(r.ceiling)})`; }).join(', ')}. ` +
      'The label `size-ok` does not lift a ceiling: make the file smaller (code that only some players open can be a lazy page, docs/game-source.md), or raise the ceiling in scripts/load-budget.json, saying why.'
    : `Under the ceilings: ${capped.map(r => `${r.name} ${size(r.head?.br)} of ${size(r.ceiling)}`).join(', ')}.`;
  return ['### Bundle size', '', verdict, ...(ceil ? ['', ceil] : []), '',
    '| asset | base br | head br | change | raw change |', '|:--|--:|--:|--:|--:|', ...shown.map(line), '',
    `Brotli at quality 11, as Firebase Hosting serves it. Watched (fail over the budget): ${WATCHED.join(', ')}. ${startupNote}` +
      (quiet ? ` ${quiet} other file${quiet === 1 ? '' : 's'} unchanged.` : ''), ''].join('\n');
}

/* one build as markdown */
export function single(m) {
  const t = startup(m), rows = [...(t ? [[`**${TOTAL}**`, t]] : []), ...Object.entries(m.files)];
  return ['### Bundle size', '', '| asset | raw | gzip | brotli |', '|:--|--:|--:|--:|',
    ...rows.map(([n, s]) => `| ${n} | ${size(s.raw)} | ${size(s.gz)} | ${size(s.br)} |`), '', startupNote, ''].join('\n');
}

/* a build folder, or a measurement written earlier with --json (the workflow keeps those in its cache) */
async function load(p) {
  if (statSync(p).isFile()) {
    const m = JSON.parse(readFileSync(p, 'utf8'));
    if (!m || typeof m.files !== 'object') throw new Error(`${p} is not a measurement written by --json`);
    return m;
  }
  return measure(p);
}

async function main(argv) {
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--allow') opt.allow = true;
    else if (['--dir', '--json', '--base', '--head', '--budget-kb', '--ceilings'].includes(a) && argv[i + 1] != null) opt[a.slice(2)] = argv[++i];
    else throw new Error(`unknown or incomplete argument ${a}`);
  }
  const budgetKb = opt['budget-kb'] == null || opt['budget-kb'] === '' ? 20 : Number(opt['budget-kb']);
  if (!Number.isFinite(budgetKb) || budgetKb < 0) throw new Error(`--budget-kb wants a number of KB, not ${opt['budget-kb']}`);
  const summary = text => { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); };
  if (opt.dir) {
    const m = await measure(opt.dir);
    if (opt.json) writeFileSync(opt.json, JSON.stringify(m, null, 1) + '\n');
    const text = single(m); console.log(text);
    if (!opt.json) summary(text);
    return 0;
  }
  if (!opt.base || !opt.head) throw new Error('give --dir <build>, or --base <build|json> and --head <build|json>');
  const [base, head] = await Promise.all([load(opt.base), load(opt.head)]);
  const ceilings = opt.ceilings ? JSON.parse(readFileSync(opt.ceilings, 'utf8')).ceilingsKb || {} : {};
  const c = compare(base, head, { budgetKb, allow: !!opt.allow, ceilings }), text = report(c);
  console.log(text); summary(text);
  if (c.over.length) {
    const what = c.over.map(n => `${n} grows ${delta(c.rows.find(r => r.name === n).dBr)}`).join(', ');
    console.log(c.allow ? `::warning title=Bundle size over budget (allowed by size-ok)::${what} brotli, over the ${budgetKb} KB budget.`
      : `::error title=Bundle size over budget::${what} brotli, over the ${budgetKb} KB budget. If that is wanted, add the label size-ok to the pull request.`);
  }
  if (c.past.length) console.log(`::error title=Past a size ceiling::${c.past.map(n => `${n} is ${size(c.rows.find(r => r.name === n).head.br)}, over its ceiling of ${size(c.rows.find(r => r.name === n).ceiling)}`).join(', ')} (brotli). Make it smaller or raise the ceiling in scripts/load-budget.json.`);
  return c.pass ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(process.argv.slice(2)); }
  catch (e) { console.error(`bundle-size: ${e && e.message || e}`); process.exitCode = 2; }
}
