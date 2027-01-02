// Signing up for the roleplay region, The Crownlands [RP] (docs/roleplay-region.md): the bar on top of the Nation page, the
// window with the rules and the promise, taking it back, the same player on a second device, and the portal's page with the
// number of sign-ups. What the server refuses is in test/roleplay.test.mjs too. RPS_SHOTS=<folder> keeps pictures.
import path from 'node:path';
import { FS_HOST, PROJECT, player, open, ready, found, localNation, until, check, finish, text, sleep, setClaims, clearEmulators } from './lib.mjs';
await clearEmulators();
const SHOTS = process.env.RPS_SHOTS || '';
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const record = async id => { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/rpSignup/${id}`, { headers: { authorization: 'Bearer owner' } }); return r.status === 200 ? (await r.json()).fields || {} : null; };
const saved = p => until(async () => { const n = await localNation(p); return n?._rev > 0 && !n._dirty; }, 60000);
const bar = p => text(p, '.rps-bar').catch(() => '');
const home = async p => { await p.evaluate(() => { location.hash = '#nation'; }); await until(async () => await p.evaluate(() => G.S.view === 'nation'), 5000); };

const P = await player('player'), A = await player('admin');
const uidP = await open(P); await found(P, 'Playeria');
const uidA = await open(A); await found(A, 'Adminia');
check('two nations', await saved(P) && await saved(A));

/* ── the bar ── */
await home(P);
check('the bar tops the Nation page', await until(async () => /Coming soon! A region for roleplay: The Crownlands \[RP\]/.test(await bar(P)), 20000), await bar(P));
check('with the day, what is reset, what is kept and the way back', /1 February 2027.*strictly for roleplay.*starts again.*achievements, museum and passport stamps.*original region at any time/s.test(await bar(P)), await bar(P));
check('above everything else on the page', await P.evaluate(() => { const b = document.querySelector('.rps-bar').getBoundingClientRect().top; return b < document.querySelector('.nv-tabs').getBoundingClientRect().top; }));
await shot(P, 'bar');
/* and the World page and the Great Map (2 January 2027), above their titles, with the same button */
const page = async (p, v) => { await p.evaluate(v => { location.hash = '#' + v; }, v); return until(async () => await p.evaluate(v => G.S.view === v && !!document.querySelector('.rps-bar') && !!document.querySelector('#main h1, main h1, h1'), v), 15000); };
const above = p => p.evaluate(() => document.querySelector('.rps-bar').getBoundingClientRect().bottom <= [...document.querySelectorAll('h1')].find(h => h.offsetParent).getBoundingClientRect().top + 1);
for (const [v, name] of [['world', 'the World page'], ['greatmap', 'the Great Map']]) {
  check(`the bar tops ${name}`, await page(P, v) && /Coming soon! A region for roleplay/.test(await bar(P)) && await above(P), await bar(P));
  check('once, and not wider than the page', await P.evaluate(() => document.querySelectorAll('.rps-bar').length === 1 && document.documentElement.scrollWidth <= innerWidth + 1));
  await sleep(1500); await shot(P, 'bar-' + v);
  await P.click('.rps-bar [data-act="rps-open"]');
  check('its button opens the window there', await until(async () => /Sign up for The Crownlands/.test(await text(P, '#rps-h')), 5000));
  await P.click('#rps-d [data-act="rps-close"]'); await until(async () => !(await P.$('#rps-d')), 3000);
}
check('the Great Map itself is drawn under it', await until(async () => await P.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(c => c.offsetParent && c.width > 300); if (!c) return false; const d = c.getContext('2d'); if (!d) return true; const q = d.getImageData(0, 0, c.width, Math.min(c.height, 300)).data; const s = new Set(); for (let i = 0; i < q.length; i += 4001) s.add(q[i]); return s.size > 3; }), 20000));
await home(P); await until(async () => /Coming soon/.test(await bar(P)), 10000);
await P.click('#nv-tab-land');
check('and every other tab of it', await until(async () => await P.evaluate(() => !!document.querySelector('.rps-bar') && document.querySelector('#nv-tab-land').getAttribute('aria-selected') === 'true'), 5000));
await P.click('#nv-tab-overview');

/* ── signing up ── */
await P.click('.rps-bar [data-act="rps-open"]');
check('the button opens the window with the rules', await until(async () => /strict roleplay is enforced/.test(await text(P, '#rps-d')) && /50% of their land credits/.test(await text(P, '#rps-d')), 5000), await text(P, '#rps-d'));
await shot(P, 'window');
await P.click('#rps-d [data-act="rps-join"]');
check('without the tick it says so, and nothing is sent', /Tick the promise first/.test(await text(P, '#rps-err')) && await P.evaluate(() => document.activeElement.id === 'rps-tick') && await record(uidP) === null);
await P.click('.rps-promise');
check('the whole line takes the tick, and the message goes', await P.evaluate(() => document.querySelector('#rps-tick').checked && !document.querySelector('#rps-err').textContent));
await P.click('#rps-d [data-act="rps-join"]');
check('with it the player is on the list', await until(async () => /You have signed up for The Crownlands/.test(await text(P, '#rps-h')), 15000), await text(P, '#rps-d'));
const r = await record(uidP);
check('the server keeps when, the promise, the nation and its region', r && Math.abs(Number(r.t?.integerValue) - Date.now()) < 120000 && r.v?.integerValue === '1' && r.nm?.stringValue === 'Playeria' && !!r.reg?.stringValue, JSON.stringify(r));
await shot(P, 'signed');
await P.click('#rps-d [data-act="rps-close"]');
check('the bar says so too', await until(async () => /You have signed up for The Crownlands/.test(await bar(P)), 5000), await bar(P));
await shot(P, 'bar-signed');
check('their nation is as it was', await P.evaluate(() => G.S.nation.name === 'Playeria' && !G.S.nation.rps));
/* another device, or a browser that forgot */
await P.evaluate(() => localStorage.removeItem('edictum.rps')); await P.reload(); await ready(P); await home(P);
check('a browser that does not know asks the server', await until(async () => /You have signed up/.test(await bar(P)), 20000), await bar(P));
check('the list is closed to players', await P.evaluate(async uid => { const db = await window.claude.use('db'), code = p => p.then(() => 'open', () => 'closed'); return [await code(db.doc('rpSignup/' + uid).get()), await code(db.doc('rpSignup/' + uid).set({ t: 1 }))].join(); }, uidP) === 'closed,closed');

/* ── on a phone ── */
await P.setViewportSize({ width: 375, height: 760 }); await sleep(500);
check('the bar fits a phone', await P.evaluate(() => { const r = document.querySelector('.rps-bar').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1; }));
await P.click('.rps-bar [data-act="rps-open"]'); await P.waitForSelector('#rps-d');
check('and so does the window', await P.evaluate(() => { const d = document.querySelector('#rps-d'), r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && d.scrollWidth <= d.clientWidth + 1; }));
/* ── taking it back ── */
await P.click('#rps-d [data-act="rps-leave"]');
check('a player takes it back, and nothing is kept', await until(async () => await record(uidP) === null && /Sign up for The Crownlands/.test(await text(P, '#rps-h')), 15000));
check('the tick starts empty again', await P.evaluate(() => !document.querySelector('#rps-tick').checked));
await shot(P, 'window-phone');
await P.click('.rps-promise'); await P.click('#rps-d [data-act="rps-join"]');
check('and may sign up again', await until(async () => await record(uidP) !== null && /You have signed up/.test(await text(P, '#rps-h')), 15000));
await P.click('#rps-d [data-act="rps-close"]'); await until(async () => /You have signed up/.test(await bar(P)), 5000); await shot(P, 'bar-phone');
for (const v of ['world', 'greatmap']) { check(`and ${v === 'world' ? 'the World page' : 'the Great Map'} says so too, on a phone`, await page(P, v) && /You have signed up/.test(await bar(P)) && await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await sleep(1200); await shot(P, 'bar-phone-' + v); }
await home(P);

/* ── in French, and in the dark ── */
await P.setViewportSize({ width: 1280, height: 900 });
await P.evaluate(() => { localStorage.setItem('statehood.lang.v1', 'fr'); localStorage.setItem('statehood.theme', 'dark'); }); await P.reload(); await ready(P); await home(P);
check('in French the bar and the window are in French', await until(async () => /Vous êtes inscrit à The Crownlands/.test(await bar(P)), 20000), await bar(P));
await P.click('.rps-bar [data-act="rps-open"]');
check('every line of it, the day included', await until(async () => { const t = await text(P, '#rps-d'); return /Vous êtes sur la liste depuis le/.test(t) && /Retirer mon inscription/.test(t) && !/You |Your |the region/.test(t); }, 10000), await text(P, '#rps-d'));
await shot(P, 'signed-fr-dark'); await P.click('#rps-d [data-act="rps-close"]'); await sleep(200); await shot(P, 'bar-fr-dark');

/* ── the portal (a minute for its server function, which starts cold here) ── */
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await A.waitForSelector('.adm-pill'); await A.evaluate(() => { location.hash = '#admin-roleplay'; });
check('the portal has the page, under World', await until(async () => /1 player signed up/.test((await text(A, '.adm-kpis').catch(() => '')).replace(/\s+/g, ' ').replace(/^(\d)(\w)/, '$1 $2')), 60000), await text(A, '.adm-main').catch(() => ''));
check('with the player, and the region they play in', await A.evaluate(id => { const row = document.querySelector(`.adm-main [data-act="admin-inspect"][data-id="${id}"]`); return !!row && /Playeria/.test(row.closest('tr').textContent); }, uidP));
check('and it is in the menu', await A.evaluate(() => !!document.querySelector('.adm-nav a[data-v="admin-roleplay"][aria-current="page"]')));
await shot(A, 'portal');
await finish();
