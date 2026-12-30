// The Mountain of Faces (emulators, five player nations; docs/mountain-of-faces.md): it begins when the seventh wonder opens;
// four nations and no fewer finish a phase; the edict after phase 5 lands on every desk and the answer most nations give is
// what happens, on every page; a blast waits for five hands on the plunger; whoever passes another notes it for the paper;
// and when it is finished every page places the same givers, the five are carved, and the card back is given by the server
// to those who won it and to nobody else.
import { vote } from './vote.mjs';
import { OUT, PROJECT, check, finish, sleep, until, player, open, found, nav, clearEmulators, text } from './lib.mjs';
if (!PROJECT.startsWith('demo-')) throw Error('Mountain tests require demo emulators');
await clearEmulators();
const DAY = 864e5, J = x => JSON.stringify(x), P = {}, uid = {}, K = ['A', 'B', 'C', 'D', 'E'];
/* the first founds alone, as every suite's does; the others beside each other */
const join = async (k, nm) => { P[k] = await player('mountain ' + k); uid[k] = await open(P[k]); await found(P[k], nm); };
await join('A', 'Aurelia'); await Promise.all([['B', 'Brimvik'], ['C', 'Corvane'], ['D', 'Dunmere'], ['E', 'Estrand']].map(x => join(...x)));
const ALL = K.map(k => P[k]), { A, B, C, D, E } = P;
for (const p of ALL) await until(() => p.evaluate(ids => ids.every(id => G.allNations().some(x => x.id === id)), Object.values(uid)), 40000);
const refresh = p => p.evaluate(() => { const X = window.EDICTUM_PROBE; X.gws.from(0); X.hal.reopen(); X.gws.reset(); G.render(); });
const st = p => p.evaluate(() => { const s = window.EDICTUM_PROBE.mof.state(), T = s.T; return { on: s.on, done: T.done, ready: !!T.ready, W: T.W, votes: T.votes.map(v => v.map(a => a.length)), who: T.who.map(x => x.name), hands: T.hands }; });
const eachSees = async (name, f, ms = 40000) => { for (const k of K) { let last; check(`${name}, for ${k}`, await until(async () => { await refresh(P[k]); last = await st(P[k]); return f(last); }, ms), J(last)); } };
const rich = p => p.evaluate(() => { const n = G.clone(G.S.nation); n.stock = { food: 2500, timber: 2500, iron: 2500, oil: 2500, goods: 2500 }; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); });
/* gifts written into a record: phases from..to-1, this share of each; last: it also saw them finished */
const fill = (p, from, to, share, extra = 0) => p.evaluate(([from, to, share, extra]) => { const M = window.EDICTUM_PROBE.mof, W = M.state().T.W, n = G.clone(G.S.nation), now = Date.now(), w = n.mof = Object.assign({ r: M.reg(), p: {}, ph: 0, t: now, t0: now }, n.mof); w.p = Object.assign({}, w.p);
  for (let d = from; d < to; d++) { const c = M.cost(d, W), o = Object.assign({}, w.p[d]); for (const [r, v] of Object.entries(c)) o[r] = Math.max(o[r] || 0, Math.ceil(v * share)); if (extra) o.goods = (o.goods || 0) + extra; w.p[d] = o; } w.t = now; G.commit(n); G.PG && G.PG.saveSoon && G.PG.saveSoon(); G.render(); }, [from, to, share, extra]);

check('before the seventh wonder opens there is no mountain', !(await st(B)).on);
await A.evaluate(() => { const n = G.clone(G.S.nation), now = Date.now(), DAY = 864e5, r = window.EDICTUM_PROBE.hal.reg(), w = (s, t) => ({ s, p: { 0: { food: 100 } }, ph: 25, t: now - t * DAY, t0: now - (t + 5) * DAY, fx: { 24: now - t * DAY }, kn: 1 });
  n.hal = { r, p: { 0: { food: 100 } }, ph: 25, t: now - 60 * DAY, t0: now - 70 * DAY, fx: { 24: now - 60 * DAY } };
  n.gws = { r, t: now - 1e6, v: { 1: { c: 'arena', t: now - 59 * DAY }, 2: { c: 'mint', t: now - 39 * DAY } }, w: { arena: w(1, 40), mint: w(2, 20), exch: w(3, 2) } }; G.commit(n); G.render(); });
await eachSees('the seventh wonder open, the mountain is begun', s => s.on && s.done === 0);
await nav(B, 'wonder'); check('the page is the mountain’s, at its first phase', await until(async () => /Mountain of Faces/.test(await text(B, '.vh h1')) && /The models/.test(await text(B, '.mof-cap')), 20000), await text(B, '.vh h1'));
check('the menu names it', /Mountain of Faces/.test(await text(B, '.nav [data-v="wonder"]')), await text(B, '.nav [data-v="wonder"]'));

/* phase 1 by hand: what a nation may give, and not one nation or three alone */
const giveAll = async p => { await rich(p); await nav(p, 'wonder'); await until(async () => { await refresh(p); const b = await p.$('[data-act="mof-give"][data-v="max"]:not([disabled])'); if (!b) return (await p.locator('.wd-give').count()) > 0 || (await st(p)).done > 0; await b.click({ timeout: 3000 }).catch(() => {}); await sleep(300); return false; }, 30000); };
const mine = (p, d) => p.evaluate(d => { const w = G.S.nation.mof; return w && w.p && w.p[d] ? Object.values(w.p[d]).reduce((a, b) => a + b, 0) : 0; }, d), cap = await A.evaluate(() => window.EDICTUM_PROBE.mof.cap(0, [1, 1]));
const seen = (p, n) => until(async () => { await refresh(p); return (await st(p)).hands >= n || (await st(p)).done > 0; }, 25000);
await giveAll(A); check('one nation stops at 30% of a phase', await mine(A, 0) === cap, `${await mine(A, 0)} of ${cap}`);
await seen(B, 1); await giveAll(B); await seen(C, 2); await giveAll(C); await seen(D, 3); check('three nations cannot finish it', (await st(D)).done === 0, J(await st(D)));
await giveAll(D); await eachSees('the fourth finishes the first phase', s => s.done === 1);
const land = p => p.evaluate(() => { G.commit(G.clone(G.S.nation)); return window.EDICTUM_PROBE.mof.land(G.S.nation); });
check('two land credits for A’s part', await until(async () => (await land(A)) === 2, 15000), String(await land(A)));

/* to the end of phase 5. E comes in last and stands first; C, now fifth, passes two others with one gift: race news in its record */
for (const p of [A, B, C, D]) await fill(p, 1, 5, .25); await eachSees('five phases are finished', s => s.done === 5);
await fill(E, 0, 5, .29); await eachSees('E has given too', s => s.who.length === 5);
await rich(C); await nav(C, 'wonder'); await refresh(C); await C.locator('[data-act="mof-give"][data-v="50"]:not([disabled])').first().click(); await sleep(500);
check('a gift that pushes past somebody is kept for the Dispatch', await until(() => C.evaluate(() => (G.S.nation.mof.e || []).length > 0), 8000), J(await C.evaluate(() => [G.S.nation.mof.e, window.EDICTUM_PROBE.mof.state().T.who.map(x => [x.name, x.sum])])));

/* the edict after phase 5 on every desk; three of five choose hammer and chisel, one the powder as drawn, one twice of it */
const desk = async (p, id) => until(async () => { await refresh(p); return p.evaluate(id => G.syncInbox(G.S.nation, Date.now()).inbox.some(x => x.id === id), id); }, 30000);
for (const k of K) check(`the edict Powder or Chisel? lies on ${k}’s desk`, await desk(P[k], 'mof-powder'), J(await P[k].evaluate(() => [G.S.nation.inbox.map(x => x.id), window.EDICTUM_PROBE.mof.due(G.S.nation)])));
await nav(B, 'wonder'); check('the wonder page sends to the desk', await until(async () => { await refresh(B); return B.locator('#mof-vote [data-act="go"][data-v="issues"]').count(); }, 8000), await text(B, '#mof-vote'));
const answer = async (p, id, o) => { await p.evaluate(() => { G.S.openIssue = null; G.S.view = 'issues'; G.render(); }); await sleep(300); await p.locator(`[data-act="open"][data-id="${id}"]`).first().click(); await p.waitForSelector('[data-act="answer"]', { timeout: 10000 }); if (p === A) check('each motion says what it does to the mountain, and how many chose it', await p.locator('.mof-opt').count() === 3 && /40% more iron/.test(await text(p, '.mof-opt')) && /0 votes so far/.test(await text(p, '.mof-opt')), await text(p, '.mof-opt'));
  await vote(p, id, o); await sleep(500); };
await answer(A, 'mof-powder', 0); await answer(B, 'mof-powder', 0); await answer(C, 'mof-powder', 0); await answer(D, 'mof-powder', 1); await answer(E, 'mof-powder', 2);
await eachSees('every page counts three, one and one', s => J(s.votes[0]) === '[3,1,1]' && s.W[0] == null);

/* phases 6 to 9, and everything the first blast needs: it waits for five hands */
for (const p of [A, B, C, D, E]) await fill(p, 5, 10, .2); await eachSees('nine phases finished and the powder is laid', s => s.done === 9 && s.ready);
await A.evaluate(() => { try { localStorage.removeItem('edictum.mof.boom'); } catch (e) {} });
const press = async (p, n) => { await nav(p, 'wonder'); await until(async () => { await refresh(p); return new RegExp(`${n} of 5`).test(await text(p, '#mof-plunger')); }, 25000); await p.locator('[data-act="mof-press"]:not([disabled])').click(); await sleep(400); };
await press(B, 0); check('a hand is counted, and cannot press twice', /1 of 5/.test(await text(B, '#mof-plunger')) && await B.locator('[data-act="mof-press"]:not([disabled])').count() === 0, await text(B, '#mof-plunger'));
await press(C, 1); await press(D, 2); await press(E, 3); await A.screenshot({ path: OUT + '/mountain-powder.png', fullPage: true }).catch(() => {});
await press(A, 4); check('the fifth hand sets it off: the page shakes', await until(() => A.evaluate(() => !!document.querySelector('.mof-boom')), 4000));
await eachSees('phase 10 is finished and the region has decided for hammer and chisel', s => s.done === 10 && s.W[0] === 0);
check('phase 11 now asks for 40% more iron, and pays three land credits', await B.evaluate(() => { const M = window.EDICTUM_PROBE.mof, a = M.cost(10, [0, null]).iron, b = M.cost(10, [1, null]).iron; return Math.abs(a / b - 1.4) < .02; }) && /by hand/.test(await (async () => { await nav(B, 'wonder'); await refresh(B); return text(B, '.mof-cap'); })()), await text(B, '.mof-cap'));

/* the rest at once, B the most, then A, D, C and E: phase 11 to 30, the second vote unasked */
await fill(B, 10, 30, .3); await fill(A, 10, 30, .27, 2); await fill(D, 10, 30, .24); await fill(C, 10, 30, .21); await fill(E, 10, 30, .18);
await eachSees('thirty phases, and no blast after the first', s => s.done === 30);
const top = {}; for (const k of K) { await until(async () => { await refresh(P[k]); await land(P[k]); return (await P[k].evaluate(() => window.EDICTUM_PROBE.mof.top(G.S.nation))) > 0; }, 25000); top[k] = await P[k].evaluate(() => window.EDICTUM_PROBE.mof.top(G.S.nation)); }
check('every page places its nation once, one to five', J(Object.values(top).sort()) === '[1,2,3,4,5]' && top.B === 1, J(top));
check('the first has the legendary paper, the design and the back', J(await B.evaluate(() => window.EDICTUM_PROBE.mof.pieces(window.EDICTUM_PROBE.mof.top(G.S.nation)))) === J(['lp-mof-1', 'fp-cliff', 'pb-mountain']));
check('the five are carved, and kept in the record of each of them', await until(() => B.evaluate(() => { const c = G.S.nation.mof.cv; return !!c && c.f.length === 5; }), 10000), J(await B.evaluate(() => G.S.nation.mof.cv)));
/* the wonder after it begins at once: the mountain's own page is a press away */
const mountain = async p => { await nav(p, 'wonder'); await until(async () => { await refresh(p); if (/Mountain of Faces/.test(await text(p, '.vh h1'))) return true; await p.locator('[data-act="rno-see"][data-v="1"]').first().click({ timeout: 3000 }).catch(() => {}); return false; }, 20000); };
/* the wall at the foot: five stones on every page, one's own in gold, and kept with the faces */
for (const k of K) { await mountain(P[k]); check(`five stones in the wall, for ${k}`, await until(async () => { await refresh(P[k]); return P[k].evaluate(() => document.querySelectorAll('.mof-wall li svg').length === 5 && document.querySelectorAll('.mof-wall li.me').length === 1); }, 15000), J(await P[k].evaluate(() => window.EDICTUM_PROBE.mof.wall()))); }
check('the stones are kept with the faces', await B.evaluate(() => (G.S.nation.mof.cv.m || []).length === 5), J(await B.evaluate(() => G.S.nation.mof.cv.m)));
await mountain(B); check('the page is finished', await until(async () => { await refresh(B); return /Finished/i.test(await text(B, '.mof-cap')) && /gave the most towards it/.test(await text(B, '#main')); }, 15000), await text(B, '.mof-cap'));
await sleep(1500); await B.screenshot({ path: OUT + '/mountain-e2e.png', fullPage: true }).catch(() => {});

/* the card back: the server reads the record. B has won it; a sixth nation that gave nothing has not */
const wear = p => p.evaluate(() => window.EDICTUM_PROBE.mofWear('mountain').then(r => r && r.cd && r.cd.w || 'none', e => (e.details && e.details.code) || e.code || String(e.message)));
/* its link, as in the toast that tells of it, opens the Card Studio on the back itself, held and not locked. The focus is noted
   as it comes to the tile: on a first visit the server's answer then makes the page shorter, and the focus can be gone again
   20 to 60 ms later, between two looks of until (30 Dec 2026: 5 of 14 first visits on main; twice in a row on CI) */
check('the link to the card back opens the Card Studio on it', await B.evaluate(() => { const u = G.UX, t = u.unlockTarget('pb-mountain'); location.hash = '#nation'; document.addEventListener('focusin', e => { if (e.target.matches('.prp-studio [data-k="w"][data-v="mountain"]')) window.onTile = true; }); return !!t && t.view === 'parpari' && u.unlocksOf(G.S.nation).has('pb-mountain') && !!u.unlockShow('pb-mountain'); }) && await until(() => B.evaluate(() => {
  const el = document.querySelector('.prp-studio [data-k="w"][data-v="mountain"]'), b = el && el.getBoundingClientRect(); return !!b && !el.classList.contains('lock') && b.top >= 0 && b.bottom <= innerHeight && !!window.onTile; }), 20000), await B.evaluate(() => G.S.view + ' ' + !!document.querySelector('.prp-studio')));
check('the server gives the back to one that won it', await until(async () => (await wear(B)) === 'mountain', 25000), await wear(B));
await join('F', 'Farrow'); check('and refuses it to one that did not', (await wear(P.F)) === 'pp_deed', await wear(P.F));
await finish();
