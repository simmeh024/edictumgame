// The World Ranking on the emulators (3 December 2026): the weekly job itself (jobs/stats/world-rank.mjs, run as the
// workflow runs it, on the built site) counts the player nations of two regions, leaves out one a moderator has hidden,
// writes pages of two (--per 2) with no uid in them, says when it has counted this Monday already, and counts again
// with --force; a player then finds the World Ranking button on the Census with their rank, opens the page, sees the
// last and next update, and "See my rank" turns to their page with their row highlighted. Two of the nations lie on one
// network of joint ventures (18 December 2026): the job counts it, and the Regions tab shows it.
//   npm run test:world-rank
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, PROJECT, check, finish, until, sleep, player, open, found, establish, nav, nationDoc, clearEmulators } from './lib.mjs';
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
async function nation(name, region, keep, near) {
  const p = await player('wr-' + name);
  await p.ctx.addInitScript(r => { try { if (!localStorage.getItem('statehood.region')) localStorage.setItem('statehood.region', r); } catch (e) {} }, region);
  await open(p); await found(p, name, { newPlayer: !!near });
  if (near) {
    /* beside another player's nation: the nearest spot to its capital that the settling rules allow */
    await nav(p, 'map');
    const spot = await until(() => p.evaluate(id => { const T = G.territory(), x = T.list[T.byId[id]], d = G.JV().hexDist; if (!x || x.npc || x.cap < 0) return 0;
      let best = -1, bd = 15; for (let c = 0; c < G.MAP.N; c++) { const k = d(c, x.cap); if (k < bd && G.MAP.T[c] >= 2 && T.owner[c] === -1 && !G.MD.pickProblem(c, T)) { best = c; bd = k; } } return best; }, near), 20000);
    await p.evaluate(c => { G.S.mapPick = c; G.render(); }, spot); await p.click('[data-act="settle"]');
    check(`${name} settles near its neighbour`, spot > 0 && await until(() => p.evaluate(() => !G.S.nation.inbox.some(x => x.id === 'fd-settle')), 10000), spot);
    await establish(p);
  }
  uid[name] = await p.evaluate(() => G.S.uid);
  const saved = await until(async () => (await nationDoc(uid[name]))?.rec?.loc && (await nationDoc(uid[name]))?.rec?.reg === region, 20000);
  check(`${name} is founded and saved in ${region}`, !!saved, JSON.stringify((await nationDoc(uid[name]))?.rec?.reg));
  if (!keep) await p.ctx.close();
  return p;
}
await nation('Abbeyfrost', 'frostmarch');
await nation('Firstmark', 'meridian');
await nation('Hiddenvale', 'meridian');
const viewer = await nation('Thirdvale', 'meridian', true, uid.Firstmark);
await db.doc('mod/' + uid.Hiddenvale).set({ hidden: true, by: 'test', t: Date.now() });

/* a network of joint ventures: an open sea tunnel from Firstmark's capital to Thirdvale's, and one still being built */
const tun = await until(() => viewer.evaluate(([a, b]) => {
  const T = G.territory(), M = G.MAP, A = T.list[T.byId[a]], B = T.list[T.byId[b]]; if (!A || !B || A.cap < 0 || B.cap < 0) return null;
  const prev = new Map([[A.cap, -1]]), Q = [A.cap];
  for (const c of Q) { if (c === B.cap) break; for (let k = 0; k < 6; k++) { const j = M.nbr[c * 6 + k]; if (j >= 0 && !prev.has(j)) { prev.set(j, c); Q.push(j); } } }
  const path = []; for (let c = B.cap; c !== undefined && c !== -1; c = prev.get(c)) path.unshift(c);
  return { a, b, ca: A.cap, cb: B.cap, path };
}, [uid.Firstmark, uid.Thirdvale]), 20000);
check('the two capitals lie within one route of each other', !!tun && tun.path[0] === tun.ca && tun.path.length >= 2 && tun.path.length <= 17, tun && tun.path.length);
const t9 = Date.now() - 9 * 86400000, venture = { reg: 'meridian', k: 'tunnel', p: [tun.a, tun.b], ...tun, st: 'active', t: t9, x: t9 + 86400000, at: t9, by: tun.a, f: {} };
await db.doc('ventures/wr-open').set({ ...venture, d: t9 + 2 * 86400000 });
await db.doc('ventures/wr-later').set({ ...venture, d: Date.now() + 86400000 });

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
const net = reg => (meta?.nets || []).find(x => x.rg === reg), same = (a, b) => !!a && Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(k => a[k] === b[k]);
check('the regions are counted too: two of Meridian’s two on one network, a venture still being built not open', run.out?.nets === 2 && !run.out?.netWhy && same(net('meridian'), { r: 0, rg: 'meridian', on: 2, of: 2, v: 1 }) && same(net('frostmarch'), { r: 0, rg: 'frostmarch', on: 0, of: 1, v: 0 }), JSON.stringify({ nets: meta?.nets, rep: run.out?.regions, why: run.out?.netWhy }));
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
await p.click('#wrl-tab-regions');
const rg = await until(() => p.evaluate(() => document.querySelector('.wrg-row') && { hash: location.hash, rows: [...document.querySelectorAll('.wrg-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim()), say: document.getElementById('wrg-mine-t')?.textContent }), 8000);
check('the Regions tab shows the count, two small regions not ranked yet', rg && rg.hash === '#ranking/regions' && rg.rows.length === 2 && rg.rows.some(x => /Meridian Reach.*100%.*2 of 2/.test(x)) && /is not ranked yet: it had 2 player nations at this count, and 6 are needed/.test(rg.say || ''), rg);
await p.screenshot({ path: path.join(ROOT, 'test', 'out', 'world-rank-e2e-regions.png') });
const card = await until(() => p.evaluate(() => { G.JV(); const b = (location.hash = '#region', document.querySelector('.rgv-card [data-act="wrg-go"]')); return !!b && document.querySelector('.rgv-card').textContent.replace(/\s+/g, ' '); }), 15000);
check('the region page gives the same figure and leads back to the tab', /100% 2 of 2 player nations on one network/.test(card || ''), card);
await p.click('.rgv-card [data-act="wrg-go"]');
check('Best connected regions opens the Regions tab', await until(() => p.evaluate(() => location.hash === '#ranking/regions' && !!document.querySelector('.wrg-row')), 8000));
await p.ctx.close();
await finish();
