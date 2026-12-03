// The World Ranking on the emulators (3 December 2026): the weekly job itself (jobs/stats/world-rank.mjs, run as the
// workflow runs it, on the built site) counts the player nations of two regions, leaves out one a moderator has hidden,
// writes pages of two (--per 2) with no uid in them, says when it has counted this Monday already, and counts again
// with --force; a player then finds the World Ranking button on the Census with their rank, opens the page, sees the
// last and next update, and "See my rank" turns to their page with their row highlighted.
//   npm run test:world-rank
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, PROJECT, check, finish, until, sleep, player, open, found, nationDoc, clearEmulators } from './lib.mjs';
import { monday, rankHash } from '../jobs/stats/world-rank-core.mjs';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
initializeApp({ projectId: PROJECT });
const db = getFirestore();
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
await clearEmulators();

/* ── four nations: Abbeyfrost in the Frostmarch, Firstmark, Thirdvale and Hiddenvale in the Meridian Reach ── */
const uid = {};
async function nation(name, region, keep) {
  const p = await player('wr-' + name);
  await p.ctx.addInitScript(r => { try { if (!localStorage.getItem('statehood.region')) localStorage.setItem('statehood.region', r); } catch (e) {} }, region);
  await open(p); await found(p, name);
  uid[name] = await p.evaluate(() => G.S.uid);
  const saved = await until(async () => (await nationDoc(uid[name]))?.rec?.loc && (await nationDoc(uid[name]))?.rec?.reg === region, 20000);
  check(`${name} is founded and saved in ${region}`, !!saved, JSON.stringify((await nationDoc(uid[name]))?.rec?.reg));
  if (!keep) await p.ctx.close();
  return p;
}
await nation('Abbeyfrost', 'frostmarch');
await nation('Firstmark', 'meridian');
await nation('Hiddenvale', 'meridian');
const viewer = await nation('Thirdvale', 'meridian', true);
await db.doc('mod/' + uid.Hiddenvale).set({ hidden: true, by: 'test', t: Date.now() });

/* ── the job, as the workflow runs it ── */
const job = (...args) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'jobs/stats/world-rank.mjs'), '--project', PROJECT, '--site', path.join(ROOT, 'public'), ...args], { cwd: ROOT, env: process.env, encoding: 'utf8', timeout: 240000 });
  let out = null; try { out = JSON.parse(r.stdout); } catch (e) {}
  return { code: r.status, out, err: (r.stderr || '').slice(-1500), raw: (r.stdout || '').slice(-1500) };
};
const first = job('--check');
check('before the first count, the check says it is due', first.code === 0 && first.out?.due === true && first.out?.out === null, first.raw + first.err);
const run = job('--live', '--per', '2');
check('the job counts both regions and writes the ranking', run.code === 0 && run.out?.n === 3 && run.out?.pages === 2 && run.out?.regions?.meridian?.ranked === 2 && run.out?.regions?.frostmarch?.ranked === 1, run.raw + run.err);
const meta = (await db.doc('rankWorld/meta').get()).data(), p1 = (await db.doc('rankWorld/p1').get()).data(), p2 = (await db.doc('rankWorld/p2').get()).data();
check('the count is dated Monday 00:00 UTC', meta?.at === monday(Date.now()) && new Date(meta.at).getUTCDay() === 1 && new Date(meta.at).getUTCHours() === 0, JSON.stringify({ at: meta?.at }));
check('read as the records are now, it says so', meta?.pit === false && typeof meta?.read === 'number');
check('three nations, two a page, in name order on a tie', meta?.n === 3 && meta?.per === 2 && meta?.pages === 2 && JSON.stringify(p1?.rows.map(x => x.nm)) === '["Abbeyfrost","Firstmark"]' && JSON.stringify(p2?.rows.map(x => x.nm)) === '["Thirdvale"]', JSON.stringify({ p1: p1?.rows, p2: p2?.rows }));
check('each row has its region, Potentia and a flag', p1?.rows[0].rg === 'frostmarch' && p1?.rows[1].rg === 'meridian' && p1.rows.every(x => Number.isInteger(x.p) && x.p >= 1 && typeof x.f === 'string' && JSON.parse(x.f).p));
check('the hidden nation is left out', !JSON.stringify([p1, p2]).includes('Hiddenvale') && !meta.h.includes(rankHash(uid.Hiddenvale)));
check('each nation is marked by its hash, in rank order', JSON.stringify(meta.h) === JSON.stringify([rankHash(uid.Abbeyfrost), rankHash(uid.Firstmark), rankHash(uid.Thirdvale)]));
check('no uid in the public documents', !Object.values(uid).some(u => JSON.stringify([meta, p1, p2]).includes(u)));
const again = job('--live', '--per', '2');
check('a second run sees this Monday is counted and writes nothing', again.code === 0 && /counted already/.test(again.out?.skipped || '') && (await db.doc('rankWorld/meta').get()).data().made === meta.made, again.raw);
const check2 = job('--check');
check('and the check says it is not due', check2.out?.due === false, check2.raw);
const forced = job('--live', '--per', '2', '--force');
check('--force counts it again', forced.code === 0 && forced.out?.n === 3 && (await db.doc('rankWorld/meta').get()).data().made > meta.made, forced.raw + forced.err);

/* ── the player's view ── */
const p = viewer;
await p.evaluate(() => { location.hash = '#census'; });
await until(() => p.evaluate(() => G.S.view === 'census'));
const tile = await until(() => p.evaluate(() => { const t = document.getElementById('wrl-tile'); return t && /#\d+ of 3/.test(t.textContent) ? t.textContent.replace(/\s+/g, ' ').trim() : ''; }), 15000);
check('the Census’s World Ranking button shows the player’s world rank', /World Ranking/.test(tile) && /Your nation: #1 of 3/.test(tile), tile);
await p.click('#wrl-tile');
await until(() => p.evaluate(() => G.S.view === 'ranking' && document.querySelectorAll('.wrl-row').length > 0), 15000);
const page = await p.evaluate(() => ({ hash: location.hash, rows: [...document.querySelectorAll('.wrl-row')].map(r => r.querySelector('.wrl-n').textContent.trim()), visit: !!document.querySelector('.wrl-row [data-act="visit"]'), when: document.querySelector('.wrl-when')?.textContent.replace(/\s+/g, ' '), mine: document.getElementById('wrl-mine-t')?.textContent }));
check('the page opens at #ranking with page 1', page.hash === '#ranking' && JSON.stringify(page.rows) === '["Abbeyfrost","Firstmark"]', page);
check('a nation of the player’s own region opens its page', page.visit);
check('the last and the next update are shown', /Last update\s*Monday \d+ \w+ \d{4}, 00:00 UTC/.test(page.when) && /Next update\s*Monday \d+ \w+ \d{4}, 00:00 UTC/.test(page.when) && /from the records as they stood/.test(page.when), page.when);
check('the player is told their rank', /Thirdvale, is #1 of 3/.test(page.mine || ''), page.mine);
await p.click('[data-act="wrl-me"]');
const mine = await until(() => p.evaluate(() => { const r = document.querySelector('.wrl-row.me'); return r && document.activeElement === r && { text: r.textContent.replace(/\s+/g, ' '), cur: document.querySelector('.wrl-pg[aria-current="page"]')?.textContent }; }), 8000);
check('See my rank turns to page 2 and highlights the player’s row', mine && mine.cur === '2' && /Thirdvale/.test(mine.text) && /You/.test(mine.text), mine);
await p.screenshot({ path: path.join(ROOT, 'test', 'out', 'world-rank-e2e.png') });
await p.ctx.close();
await finish();
