// The World Ranking (game/edictum.html, wrView; the documents are described in world-rank-core.mjs): every player
// nation of every region ranked by Potentia, as each stood at Monday 00:00 UTC, written to rankWorld/. Worked out by
// the game itself, as the front page's maps are (home-maps.mjs): the built site is opened offline in each region with
// its clock set to the count, handed the region's records as they stood then and asked for each player nation's
// Potentia (wrlBake), so the ranking agrees with the Census and the job keeps no copy of the rules.
//
// The records are read as they were at the count with a point-in-time read (a read-only transaction at readTime). The
// live database keeps seven days of versions (point-in-time recovery), so a run GitHub starts hours late still counts
// Monday 00:00. Where that read is refused (a database without it, an hour after the count; the emulator) the job counts
// the records as they are when it runs and says so (meta.pit false, and the page says when). Moderation is read as it
// is now: a nation hidden or banned since the count is left out all the same.
//
// The regions are ranked too, by how connected their joint ventures make them (docs/region-ventures.md part 4): the
// page that counted a region's nations is handed its ventures/, read as of the same moment, and asked for its network
// (wrlNetBake, the region page's own count). Should that fail, in any region, the nations' ranking is written without
// the Regions table and the report says why (netWhy).
//
//   python build.py && npm ci && npx playwright install chromium && npm ci --prefix jobs/stats
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node jobs/stats/world-rank.mjs --project <id>
//   ... --check            only says whether this week's count is still to be made (due=true|false; the workflow's first step)
//   ... --force            counts again although this Monday's ranking is out
//   ... --at <ms|ISO>      counts another Monday (the 00:00 UTC on or before it), within the seven days
//   ... --live             reads the records as they are now
//   ... --dry [--out dir]  works it out and writes nothing (the documents as JSON files in dir, if given)
//   ... --per <n>          rows per page (default 50; the tests use fewer)
//   ... --site <dir>       the built site to open (default public/, served here on a free port)
//   node jobs/stats/world-rank.mjs --project demo-edictum --live     # the emulators, with FIRESTORE_EMULATOR_HOST set
//
// .github/workflows/world-rank.yml runs it on Mondays. Reads: every nations/ record once (their shared half, as every
// player of a region reads it), every venture once, the moderators' marks and the bans. Writes the meta and one
// document per 50 nations.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, appendFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { recordOf } from '../../functions/home.js';
import { monday, rankAll, rankDocs, rankNets, writeRank, RANK_PER } from './world-rank-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }, has = k => args.includes(k);
const projectId = opt('--project') || process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
if (!projectId) { console.error('world-rank.mjs: name the project with --project <id>'); process.exit(2); }
const dry = has('--dry'), outDir = opt('--out'), force = has('--force'), live = has('--live'), check = has('--check');
const site = path.resolve(opt('--site') || path.join(ROOT, 'public')), per = Math.max(1, Math.floor(Number(opt('--per')) || RANK_PER));
const atArg = opt('--at'), at = monday(atArg ? (/^\d+$/.test(atArg) ? Number(atArg) : Date.parse(atArg)) : Date.now());
if (!Number.isFinite(at)) { console.error('world-rank.mjs: --at is not a time'); process.exit(2); }

const emulated = !!process.env.FIRESTORE_EMULATOR_HOST;
if (emulated) process.env.METADATA_SERVER_DETECTION = 'none';
initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
const db = getFirestore();
const ms = v => v && typeof v.toMillis === 'function' ? v.toMillis() : typeof v === 'number' ? v : 0;

/* is this Monday's count still to be made? */
const prev = (await db.doc('rankWorld/meta').get()).data() || null, prevAt = prev && Number(prev.at) || 0;
const due = force || prevAt < at;
if (check) {
  console.log(JSON.stringify({ due, count: new Date(at).toISOString(), out: prevAt ? new Date(prevAt).toISOString() : null }));
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `due=${due}\n`);
  process.exit(0);
}
if (!due) { console.log(JSON.stringify({ skipped: 'this Monday is counted already (use --force to count again)', count: new Date(at).toISOString() })); process.exit(0); }
if (prevAt > at && !force) { console.error('world-rank.mjs: a later Monday is counted already; --force to replace it with this one'); process.exit(2); }
if (at > Date.now()) { console.error('world-rank.mjs: that Monday has not come yet'); process.exit(2); }

const t0 = Date.now();
/* the records as they stood at the count, or as they are now */
const FIELDS = ['j', 'z', 'reg', 'ts', 'pop', 'army', 'cl', 'rev'];
let nat = null, pit = false, pitWhy = '';
if (!live) {
  try {
    nat = await db.runTransaction(tx => tx.get(db.collection('nations').select(...FIELDS)), { readOnly: true, readTime: Timestamp.fromMillis(at) });
    pit = true;
  } catch (e) { pitWhy = String(e && e.message || e).slice(0, 200); }
}
if (!nat) nat = await db.collection('nations').select(...FIELDS).get();
const readAt = pit ? at : Date.now();
/* the joint ventures as of the same moment, by region ({id: the record}) */
const vents = new Map();
let netWhy = '';
try {
  const all = db.collection('ventures'), vs = pit ? await db.runTransaction(tx => tx.get(all), { readOnly: true, readTime: Timestamp.fromMillis(at) }) : await all.get();
  for (const d of vs.docs) { const reg = d.get('reg'); if (!vents.has(reg)) vents.set(reg, {}); vents.get(reg)[d.id] = d.data(); }
} catch (e) { netWhy = 'ventures: ' + String(e && e.message || e).slice(0, 200); }
const [mod, bans] = await Promise.all([db.collection('mod').get(), db.collection('bans').select().get()]);
const hidden = new Set(mod.docs.filter(d => d.get('hidden') || d.get('removed')).map(d => d.id).concat(bans.docs.map(d => d.id)));
/* each region's records, as src/shim.js hands them to the game (decode): the record with the server's stamps */
const byReg = new Map();
for (const d of nat.docs) {
  const rec = recordOf(d);
  if (!rec) continue;
  const reg = typeof rec.reg === 'string' && rec.reg ? rec.reg : d.get('reg') || 'meridian';
  Object.assign(rec, { _ts: ms(d.get('ts')), _pop: typeof d.get('pop') === 'number' ? d.get('pop') : undefined, _army: typeof d.get('army') === 'number' ? d.get('army') : undefined,
    _cl: typeof d.get('cl') === 'number' ? d.get('cl') : undefined, _rev: Number.isSafeInteger(d.get('rev')) && d.get('rev') >= 0 ? d.get('rev') : 0, _dirty: false });
  if (!byReg.has(reg)) byReg.set(reg, {});
  byReg.get(reg)[d.id] = rec;
}

/* the built site, served from here: the page plays offline (no /__/firebase/init.json) */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.map': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(site, u === '/' ? 'index.html' : u);
    if (!f.startsWith(site)) throw new Error('outside');
    const body = await readFile(f);
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';
/* playwright is the repository's own (the root package's), not the job's */
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const report = { count: new Date(at).toISOString(), pit, ...(pitWhy ? { pitWhy } : {}), read: new Date(readAt).toISOString(), records: nat.size, hidden: hidden.size, regions: {}, dry };
const counted = [], nets = [];
let failed = 0;
try {
  for (const [reg, raws] of [...byReg].sort()) {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 } });
    /* the page's clock starts at the moment the records were read and runs on from there */
    if (pit) await ctx.clock.install({ time: readAt });
    await ctx.addInitScript(r => {
      try { localStorage.clear(); localStorage.setItem('statehood.region', r); localStorage.setItem('edictum.analytics', 'n'); } catch (e) {}
      window.EDICTUM_PROBE = g => { window.G = g; };
    }, reg);
    await ctx.route('**/__/firebase/init.json', r => r.fulfill({ status: 404, body: '' }));
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 200)));
    try {
      await page.goto(base, { waitUntil: 'load' });
      await page.waitForFunction(r => window.G && window.G.HMB && window.G.HMB().REG.id === r && typeof window.G.HMB().wrlBake === 'function', reg, { timeout: 60000 });
      const out = await page.evaluate(([raws, hidden]) => window.G.HMB().wrlBake(raws, hidden), [raws, [...hidden].filter(id => raws[id])]);
      const players = Object.values(raws).length;
      report.regions[reg] = { records: players, ranked: out.rows.length, clock: new Date(out.at).toISOString(), errors: errs.length };
      if (out.reg !== reg) throw new Error(`the page counted ${out.reg}, not ${reg}`);
      counted.push({ reg, rows: out.rows });
      /* how connected the region is, on the same page with the same records */
      if (!netWhy) {
        try {
          const net = await page.evaluate(vs => window.G.JV().wrlNetBake(vs), vents.get(reg) || {});
          nets.push({ reg, ...net });
          report.regions[reg].net = `${net.on} of ${net.of}, ${net.open} open`;
        } catch (e) { netWhy = reg + ': ' + String(e && e.message || e).slice(0, 200); }
      }
    } catch (e) {
      report.regions[reg] = { error: String(e && e.message || e).slice(0, 300), errors: errs };
      failed++;
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); server.close(); }

/* a region that could not be counted would leave its nations out: then nothing is written, and the next run tries again */
if (failed) {
  report.ms = Date.now() - t0;
  report.written = false;
  console.log(JSON.stringify(report, null, 1));
  console.error(`world-rank.mjs: ${failed} region${failed === 1 ? '' : 's'} could not be counted; nothing written`);
  process.exit(1);
}
const all = rankAll(counted), docs = rankDocs(all, { at, made: Date.now(), per, regs: counted.filter(c => c.rows.length).length, pit, nets: netWhy ? null : rankNets(nets) });
if (!pit) docs.meta.read = readAt;
report.n = docs.meta.n;
report.pages = docs.meta.pages;
report.nets = docs.meta.nets ? docs.meta.nets.length : 0;
if (netWhy) { report.netWhy = netWhy; console.error('world-rank.mjs: the regions’ networks could not be counted, so the ranking goes out without the Regions table: ' + netWhy); }
report.top = all.slice(0, 3).map(x => ({ r: x.r, nm: x.nm, rg: x.rg, p: x.p }));
if (outDir) {
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'meta.json'), JSON.stringify(docs.meta));
  for (const p of docs.pages) await writeFile(path.join(outDir, 'p' + p.k + '.json'), JSON.stringify(p));
}
if (!dry) report.write = await writeRank(db, docs, Number(prev && prev.pages) || 0);
report.ms = Date.now() - t0;
console.log(JSON.stringify(report, null, 1));
