// The Great Renovation (emulators, five player nations; docs/great-renovation.md): it is announced when the Mountain of Faces is
// finished; teams are joined through the page, once and for good; three inspectors settle a spot; the work starts four days
// later on every page; a team's phase takes more than one nation, and one that waited a day is open to everybody, without a limit; five hands
// with somebody of every team pull the statue upright; and at the end every page has the same order, the statue's bonus works
// and the server gives the card back to those who won it, and not a day before.
import { OUT, PROJECT, check, finish, sleep, until, player, open, found, nav, clearEmulators, text } from './lib.mjs';
if (!PROJECT.startsWith('demo-')) throw Error('Renovation tests require demo emulators');
await clearEmulators();
const DAY = 864e5, J = x => JSON.stringify(x), P = {}, uid = {}, K = ['A', 'B', 'C', 'D', 'E'];
const join = async (k, nm) => { P[k] = await player('renovation ' + k); uid[k] = await open(P[k]); await found(P[k], nm); };
await join('A', 'Aurelia'); await Promise.all([['B', 'Brimvik'], ['C', 'Corvane'], ['D', 'Dunmere'], ['E', 'Estrand']].map(x => join(...x)));
const { A, B, C, D, E } = P;
for (const k of K) await until(() => P[k].evaluate(ids => ids.every(id => G.allNations().some(x => x.id === id)), Object.values(uid)), 40000);
const refresh = p => p.evaluate(() => { const X = window.EDICTUM_PROBE; X.gws.from(0); X.hal.reopen(); X.gws.reset(); G.render(); });
const st = p => p.evaluate(() => { const s = window.EDICTUM_PROBE.rno.state(), T = s.T; return { on: s.on, phase: T.phase, done: T.done, mask: T.mask, lean: T.lean, team: T.team.map(M => M.map(x => x.name)), open: T.track.map(t => t.open), ready: T.pull.ready, ord: T.ord, at: T.at }; });
const eachSees = async (name, f, ms = 40000) => { for (const k of K) { let last; check(`${name}, for ${k}`, await until(async () => { await refresh(P[k]); last = await st(P[k]); return f(last); }, ms), J(last)); } };
const wear = p => p.evaluate(() => window.EDICTUM_PROBE.rnoWear('climb').then(r => r && r.cd && r.cd.w || 'none', e => (e.details && e.details.code) || e.code || String(e.message)));

/* seven wonders and the mountain, all in A's record; the mountain finished a day ago */
check('while the mountain is not finished there is no renovation', !(await st(B)).on);
const t0 = Date.now() - DAY;
await A.evaluate(t0 => { const n = G.clone(G.S.nation), now = Date.now(), DAY = 864e5, r = window.EDICTUM_PROBE.hal.reg(), w = (s, t) => ({ s, p: { 0: { food: 100 } }, ph: 25, t: now - t * DAY, t0: now - (t + 5) * DAY, fx: { 24: now - t * DAY }, kn: 1 });
  n.hal = { r, p: { 0: { food: 100 } }, ph: 25, t: now - 90 * DAY, t0: now - 99 * DAY, fx: { 24: now - 90 * DAY } };
  n.gws = { r, t: now - 1e6, v: { 1: { c: 'arena', t: now - 89 * DAY }, 2: { c: 'mint', t: now - 69 * DAY } }, w: { arena: w(1, 70), mint: w(2, 50), exch: w(3, 32) } };
  n.mof = { r, t: t0, t0: now - 31 * DAY, p: { 0: { iron: 100 } }, ph: 30, b: {}, fx: { 29: t0 }, q: { 1: 1, 2: 1 }, v: {}, x: 0, kn: 1 }; G.commit(n); G.render(); }, t0);
await eachSees('the mountain finished, the teams form', s => s.on && s.phase === 'sign' && s.at === t0 && s.lean === 8);
await nav(B, 'wonder'); check('the page is the renovation’s', await until(async () => { await refresh(B); return /The Great Renovation of/.test(await text(B, '.vh h1')) && /Choose your team/.test(await text(B, '#main')); }, 20000), await text(B, '.vh h1'));
check('the menu names it', /Great Renovation/.test(await text(B, '.nav [data-v="wonder"]')), await text(B, '.nav [data-v="wonder"]'));

/* through the page: B looks and joins, asked once more; the others through the same rules */
await B.locator('[data-act="rno-look"][data-i="1"]').click(); await B.waitForFunction(() => /It was not there last year/.test(document.querySelector('#rno-s1').innerText), null, { timeout: 8000 });
await B.locator('[data-act="rno-ask"][data-k="1"]').click(); await B.locator('[data-act="rno-join"]').click(); check('B is in Team Bronze', await until(() => B.evaluate(() => G.S.nation.rno.tm === 1), 5000));
await B.evaluate(() => window.EDICTUM_PROBE.rno.join(2)); check('for good', await B.evaluate(() => G.S.nation.rno.tm === 1));
const act = (p, f, ...a) => p.evaluate(([f, a]) => window.EDICTUM_PROBE.rno[f](...a), [f, a]);
for (const [k, tm] of [['A', 0], ['C', 2], ['D', 0], ['E', 1]]) { await refresh(P[k]); await act(P[k], 'join', tm); } await act(A, 'look', 1); await act(D, 'look', 1); await act(C, 'look', 4);
await eachSees('two, two and one, and the crack is settled', s => J(s.team.map(M => M.length)) === '[2,2,1]' && s.mask === 2);

/* time goes by: everything in the records of this wonder and of the mountain, that much longer ago */
const back = (p, ms) => p.evaluate(ms => { const n = G.clone(G.S.nation), w = n.rno, by = o => { for (const i in o || {}) o[i] -= ms; }; w.a -= ms; for (const k of ['j', 't', 't0']) if (w[k]) w[k] -= ms; by(w.lk); by(w.g); by(w.fx); by(w.o); for (const h of w.h || []) h.t -= ms; if (n.mof) by(n.mof.fx); G.commit(n); G.PG && G.PG.saveSoon && G.PG.saveSoon(); window.EDICTUM_PROBE.rno.state(); G.render(); }, ms);
/* the mountain was finished a day ago; three days and two hours more, and the work began two hours ago */
for (const k of K) await back(P[k], 3 * DAY + 72e5); await eachSees('the work has begun, with eleven surprises', s => s.phase === 'work' && s.mask === 2 && J(s.done) === '[0,0,0,0]' && !s.open.some(Boolean) && s.lean === 8);
const rich = p => p.evaluate(() => { const n = G.clone(G.S.nation); n.stock = { food: 3000, timber: 3000, iron: 3000, oil: 3000, goods: 3000 }; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); });
const mine = (p, s) => p.evaluate(s => { const w = G.S.nation.rno; return w && w.p && w.p[s] ? Object.values(w.p[s]).reduce((a, b) => a + b, 0) : 0; }, s);
const giveAll = async (p, k, s) => { await rich(p); await nav(p, 'wonder'); await until(async () => { await refresh(p); const b = await p.$(`[data-act="rno-give"][data-k="${k}"][data-v="max"]:not([disabled])`); if (!b) return (await mine(p, s)) > 0; await b.click({ timeout: 3000 }).catch(() => {}); await sleep(300); return false; }, 30000); };
await giveAll(B, 1, 8); check('one nation stops at 40% of its team’s phase', await mine(B, 8) === 1520, String(await mine(B, 8)));
await nav(A, 'wonder'); check('another team’s phase is its own', await until(async () => { await refresh(A); return /Team Bronze does its own work/.test(await text(A, '.rno-t.rno-c1')) && await A.locator('[data-act="rno-give"][data-k="1"]').count() === 0; }, 15000), await text(A, '.rno-t.rno-c1'));

/* a day later nobody has given to the other two */
for (const k of K) await back(P[k], DAY);

/* gifts written into the records: these phases, this share of each, `h` hours ago */
const fill = (p, slots, share, h = .1) => p.evaluate(([slots, share, h]) => { const M = window.EDICTUM_PROBE.rno, T = M.state().T, n = G.clone(G.S.nation), t = Date.now() - h * 36e5, w = n.rno; w.p = Object.assign({}, w.p); w.g = Object.assign({}, w.g);
  for (const s of slots) { const c = M.cost(s, T.mask, T.idle), o = Object.assign({}, w.p[s]); for (const [r, v] of Object.entries(c)) o[r] = Math.max(o[r] || 0, Math.ceil(v * share)); w.p[s] = o; w.g[s] = t; } w.t0 = w.t0 || t; w.t = t; w.dy = [0, 1]; G.commit(n); G.PG && G.PG.saveSoon && G.PG.saveSoon(); G.render(); }, [slots, share, h]);
const run = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
await fill(B, run(8, 11), .6); await fill(E, run(8, 11), .41); await eachSees('Team Bronze is three phases on, the others stand still', s => J(s.done) === '[0,3,0,0]' && s.lean <= 7.75);

/* Team Gold's first phase has waited a day since the start: everybody may give to it, without a limit */
await eachSees('the phases nobody gave to for a day are open', s => s.open[0] && s.open[2] && !s.open[1]);
await giveAll(D, 2, 16); check('D, of Team Plinth, gives more than 40% to Team Gold’s phase', await mine(D, 16) > 1520 && await D.evaluate(() => !!G.S.nation.rno.o[16]), String(await mine(D, 16)));
await eachSees('and finishes it', s => s.done[2] === 1);

/* to the ropes: Team Gold done first, then Bronze, then Plinth */
await fill(C, run(16, 24), 1.01, .5); await eachSees('Team Gold is done', s => s.done[2] === 8);
await C.evaluate(() => { G.S.view = 'wonder'; G.render(); }); check('and may help the others', await until(async () => { await refresh(C); return await C.locator('.rno-t.rno-c1 [data-act="rno-give"]:not([disabled])').count() > 0; }, 10000));
await fill(B, run(8, 16), .6, .3); await fill(E, run(8, 16), .41, .3); await eachSees('then Team Bronze', s => s.done[1] === 8 && s.ord[0] === 2);
await fill(A, run(0, 8), .55, .2); await fill(D, run(0, 8), .46, .2); await eachSees('then Team Plinth: the last four begin', s => s.phase === 'last' && J(s.done) === '[8,8,8,0]' && J(s.ord) === '[2,1,0]');
check('the card back cannot be worn before it is won', await wear(B) === 'pp_deed');
for (const k of K) await fill(P[k], [24, 25], .21); await eachSees('the ropes are tied, and it still leans', s => s.done[3] === 1 && s.ready && s.lean > 0);
await A.evaluate(() => { try { localStorage.removeItem('edictum.rno.up'); } catch (e) {} });
const pull = async (p, n) => { await nav(p, 'wonder'); await until(async () => { await refresh(p); return new RegExp(`${n} of 5 nations`).test(await text(p, '#rno-pull')); }, 25000); await p.locator('[data-act="rno-heave"]:not([disabled])').click(); await sleep(400); };
await pull(B, 0); await pull(E, 1); await pull(D, 2); await pull(C, 3); check('four are not enough', (await st(C)).done[3] === 1, J(await st(C)));
await pull(A, 4); check('the fifth pulls it upright: the page shakes', await until(() => A.evaluate(() => !!document.querySelector('.rno-heave')), 4000)); await eachSees('it stands', s => s.done[3] === 2 && s.lean === 0);
await sleep(1200); await A.screenshot({ path: OUT + '/renovation-upright.png', fullPage: true }).catch(() => {});

/* the end */
const quote = p => p.evaluate(() => window.EDICTUM_PROBE.rno.quote(G.S.nation, G.S.nation.cities && G.S.nation.cities[0], 'farm', 3).cost), was = await quote(D);
for (const k of K) await fill(P[k], [26, 27], .21); await eachSees('twenty-eight phases: it is finished', s => s.phase === 'done' && J(s.done) === '[8,8,8,4]');
const top = {}; for (const k of K) { await until(async () => { await refresh(P[k]); await P[k].evaluate(() => G.commit(G.clone(G.S.nation))); return P[k].evaluate(() => window.EDICTUM_PROBE.rno.top(G.S.nation) > 0); }, 25000); top[k] = await P[k].evaluate(() => [G.S.nation.rno.tm, G.S.nation.rno.k, G.S.nation.rno.w, G.S.nation.rno.sn, window.EDICTUM_PROBE.rno.land(G.S.nation)]); }
check('every page places its nation in its own team, and knows the same order and the same race', J(K.map(k => top[k].slice(0, 4))) === J([[0, 1, '210', 1], [1, 1, '210', 1], [2, 1, '210', 1], [0, 2, '210', 1], [1, 2, '210', 1]]), J(top));
check('Team Gold’s one nation earned most: twelve phases, the first team and the first of it', top.C[4] === 36 + 25 + 20, J(top.C));
const now5 = await quote(D); check('an upgrade takes 5% less everywhere in the region', Object.keys(was).length > 0 && Object.keys(was).every(r => now5[r] <= Math.ceil(was[r] * .95) && now5[r] < was[r] || was[r] < 20), J([was, now5]));
await nav(B, 'wonder'); check('the page is finished, with three names on the plates', await until(async () => { await refresh(B); return /It is finished/.test(await text(B, '#main')) && await B.locator('.rno-plates li.set .linkish').count() === 3; }, 15000), await text(B, '.rno-plates'));
await sleep(1500); await B.screenshot({ path: OUT + '/renovation-e2e.png', fullPage: true }).catch(() => {});
check('the link to the card back opens the Card Studio on it', await B.evaluate(() => { const u = G.UX, t = u.unlockTarget('pb-climb'); location.hash = '#nation'; return !!t && t.view === 'parpari' && u.unlocksOf(G.S.nation).has('pb-climb') && !!u.unlockShow('pb-climb'); }) && await until(() => B.evaluate(() => {
  const el = document.querySelector('.prp-studio [data-k="w"][data-v="climb"]'), b = el && el.getBoundingClientRect(); return !!b && !el.classList.contains('lock') && b.top >= 0 && b.bottom <= innerHeight; }), 20000), await B.evaluate(() => G.S.view + ' ' + !!document.querySelector('.prp-studio')));
check('the server puts the card back on for one that won it', await until(async () => await wear(B) === 'climb', 20000), await wear(B));
await finish();
