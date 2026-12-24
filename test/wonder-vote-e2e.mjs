// The region's next wonders (emulators, four player nations): once the Hall of Edicts is open the wonder page holds a
// seven-day vote among the Grand Arena, the Regional Mint and the Great Exchange, each with its blueprint and what it
// brings; every vote is public and may be changed until the vote closes. The winner is built in 25 phases (30% cap, four
// nations a phase, 2 land credits for 5%, the top five at the opening); when it opens, the two left go to a second vote,
// and when that winner opens the last is built with no vote. The Exchange brings three more deal slots, and each
// wonder's edicts reach every desk as its phases finish.
import { OUT, PROJECT, check, finish, sleep, until, player, open, found, establish, nav, clearEmulators, text, errors } from './lib.mjs';
if (!PROJECT.startsWith('demo-')) throw Error('Wonder vote tests require demo emulators');
await clearEmulators();
const DAY = 864e5, P = {}, uid = {};
for (const [k, nm] of [['A', 'Ludovia'], ['B', 'Mintwick'], ['C', 'Arenor'], ['D', 'Bourseby']]) { P[k] = await player('wonders ' + k); uid[k] = await open(P[k]); await found(P[k], nm); }
const { A, B, C, D } = P, ALL = [A, B, C, D];
/* what each page said, for a gift that does not land: every toast and console line */
const LOG = new Map();
for (const p of ALL) { LOG.set(p, []); p.on('console', m => LOG.get(p).push(m.type() + ': ' + m.text().slice(0, 160)));
  await p.evaluate(() => { window.__gwc = [0, 0]; document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-act="gw-give"]')) window.__gwc[0]++; }, true); window.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-act="gw-give"]')) window.__gwc[1]++; });
    window.__toasts = []; const t = document.getElementById('toast'); if (t) new MutationObserver(() => window.__toasts.push(t.textContent.slice(0, 160))).observe(t, { childList: true, subtree: true, characterData: true }); }); }
const why = async p => J({ toasts: (await p.evaluate(() => (window.__toasts || []).slice(-6))), log: LOG.get(p).slice(-8), yielded: await p.evaluate(() => !!document.querySelector('.tab-yield')), dom: await p.evaluate(() => { const b = document.querySelector('[data-act="gw-give"][data-v="max"]:not([disabled])'), r = b && b.getBoundingClientRect(), top = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { clicks: window.__gwc, inert: [...document.querySelectorAll('[inert]')].map(e => e.tagName + '.' + e.className).slice(0, 4), html: document.documentElement.className, top: top && (top.tagName + '.' + top.className + '|' + (top.dataset && top.dataset.act)), btn: b && b.outerHTML.slice(0, 160), rect: r && [r.x, r.y, r.width, r.height].map(Math.round), vh: innerHeight, nat: !!G.S.nation, mode: window.EDICTUM_PROBE.gws.plan().mode }; }), w: await p.evaluate(() => G.S.nation.gws && G.S.nation.gws.w),
  give: await p.evaluate(() => { const X = window.EDICTUM_PROBE.gws, P = X.plan(), W = P.T.mint; return { need: W && W.need, cap: X.cap('mint', P.stage, W ? W.done : 0), st: G.MD.stockNow(G.S.nation, Date.now()) }; }) });
for (const p of ALL) await until(() => p.evaluate(ids => ids.every(id => G.allNations().some(x => x.id === id)), Object.values(uid)), 30000);

/* the release date is ahead of the test: every page votes from the hall's opening */
const refresh = p => p.evaluate(() => { const X = window.EDICTUM_PROBE; X.gws.from(0); X.hal.reopen(); X.gws.reset(); G.render(); });
const plan = p => p.evaluate(() => { const P = window.EDICTUM_PROBE.gws.plan();
  return { mode: P.mode, stage: P.stage, id: P.id, order: P.order, done: Object.fromEntries(Object.entries(P.T).map(([k, t]) => [k, t.done])),
    votes: P.votes.map(v => ({ st: v.st, cands: v.cands, pick: v.pick, by: Object.fromEntries(v.cands.map(c => [c, v.by[c].map(x => x.name)])) })) }; });
const label = p => p.evaluate(() => document.querySelector('.nav [data-v="wonder"]')?.textContent.replace(/\s+/g, ' ').trim() || '');
const vote = async (p, c) => { await nav(p, 'wonder'); await p.click(`[data-act="gv-vote"][data-c="${c}"]`); await sleep(400); };
const J = x => JSON.stringify(x);
/* every time in a record moved back, as if it all happened ms earlier (a vote closes without waiting a week) */
const shift = (p, ms) => p.evaluate(ms => { const n = G.clone(G.S.nation), sh = v => typeof v === 'number' && v > 1e12 ? v - ms : v;
  const back = w => { if (!w) return; w.t = sh(w.t); w.t0 = sh(w.t0); if (w.fx) for (const i of Object.keys(w.fx)) w.fx[i] = sh(w.fx[i]); };
  if (n.gws) { n.gws.t = sh(n.gws.t); for (const k of Object.keys(n.gws.v || {})) n.gws.v[k] = Object.assign({}, n.gws.v[k], { t: sh(n.gws.v[k].t) }); for (const id of Object.keys(n.gws.w || {})) back(n.gws.w[id]); }
  back(n.hal); G.commit(n); window.EDICTUM_PROBE.gws.reset(); G.render(); }, ms);
const shiftAll = async ms => { for (const p of ALL) await shift(p, ms); };
/* whether a page's plan x counts these votes in its i-th vote. After a shift a page has to wait for them: a nation whose
   moved record has not come yet voted, as far as that page knows, after the vote closed */
const counted = (x, i, want) => !!x.votes[i] && Object.entries(want).every(([c, k]) => x.votes[i].by[c].length === k);

check('before the hall is open there is no vote', !(await B.evaluate(() => window.EDICTUM_PROBE.gws.active())));

/* A's record says it saw the hall open a minute ago: every nation of the region sees the vote open */
await A.evaluate(() => { const n = G.clone(G.S.nation), now = Date.now(), r = window.EDICTUM_PROBE.hal.reg();
  n.hal = { r, p: { 0: { food: 100 } }, ph: 25, t: now - 60000, t0: now - 2 * 864e5, fx: { 24: now - 60000 } }; G.commit(n); G.render(); });
for (const p of ALL) check('the open hall opens the vote for ' + (await p.evaluate(() => G.S.nation.name)),
  await until(async () => { await refresh(p); return (await plan(p)).mode === 'vote'; }, 30000), J(await plan(p)));
check('the menu link says Next wonder', await until(async () => { await refresh(B); return /Next wonder/.test(await label(B)); }, 10000), await label(B));
await nav(B, 'wonder');
check('the page is the vote, with three designs', /The next wonder/.test(await text(B, '.vh h1')) && await B.locator('.gv-card').count() === 3, await text(B, '.vh h1'));
check('each design has its blueprint and what it brings', await B.evaluate(() => [...document.querySelectorAll('.gv-card')].every(c => c.querySelector('svg.gv-print') && c.querySelectorAll('.gv-brings li').length >= 1)));
check('the vote is open for seven days', /The vote is open until/.test(await text(B, '.gv-clock')) && /6 days|7 days|167 h|6d|7d/.test(await text(B, '.gv-clock')), await text(B, '.gv-clock'));
check('the page costs the first of them at 45,000', /45,000 resources in all/.test(await text(B, '.gv-card[data-gws="arena"]')), await text(B, '.gv-card[data-gws="arena"]'));
await nav(B, 'messages');
check('the Office of Monuments writes to open the vote', await until(async () => { await B.evaluate(() => G.render()); return /Office of Monuments/.test(await text(B, '.conv-list')); }, 20000));
await B.click('[data-act="dm-peer"][data-id="office-monuments"]'); await sleep(300);
check('its letter names the three designs and the seven days', /three designs[\s\S]*Grand Arena[\s\S]*Regional Mint[\s\S]*Great Exchange[\s\S]*seven days/.test(await text(B, '.bubs')), (await text(B, '.bubs')).slice(-600));

/* a nation founded since the step-by-step reveals keeps its new-player record for good (found() drops it): it votes too */
await D.evaluate(() => { const n = G.clone(G.S.nation); n.onb = { v: 1, u: [] }; G.commit(n); G.render(); });
await nav(D, 'wonder');
check('a new player nation sees a vote button on every design', await until(async () => { await refresh(D); return await D.locator('[data-act="gv-vote"]').count() === 3; }, 10000), J({ onb: await D.evaluate(() => G.S.nation.onb), buttons: await D.locator('[data-act="gv-vote"]').count() }));
/* the votes: B and D for the mint, C for the arena; everyone sees who voted for what */
await vote(B, 'mint'); await vote(C, 'arena'); await vote(D, 'mint');
await establish(D);
check('the votes are public: A sees two for the mint and one for the arena', await until(async () => { await refresh(A); const v = (await plan(A)).votes[0].by; return v.mint.length === 2 && v.arena.length === 1; }, 30000), J((await plan(A)).votes[0].by));
await nav(A, 'wonder');
check('the mint card counts 2 votes and names the voters', /2 votes/.test(await text(A, '.gv-card[data-gws="mint"] .gv-count')) && /Mintwick/.test(await text(A, '.gv-card[data-gws="mint"] .gv-who')) && /Bourseby/.test(await text(A, '.gv-card[data-gws="mint"] .gv-who')), await text(A, '.gv-card[data-gws="mint"]'));
check('A has not voted yet, and the page says so', /Your nation has not voted yet/.test(await text(A, '.gv-clock')), await text(A, '.gv-clock'));
await nav(B, 'wonder');
check('B’s choice shows as its vote', await B.evaluate(() => document.querySelector('[data-act="gv-vote"][data-c="mint"]')?.getAttribute('aria-pressed') === 'true'));
/* C changes its mind; A votes for the arena */
await vote(C, 'mint'); await vote(A, 'arena');
check('a vote can be changed: the mint has three, the arena one', await until(async () => { await refresh(B); const v = (await plan(B)).votes[0].by; return v.mint.length === 3 && v.arena.length === 1 && v.exch.length === 0; }, 30000), J((await plan(B)).votes[0].by));
await nav(B, 'wonder'); await sleep(300);
await B.screenshot({ path: OUT + '/wonder-vote.png', fullPage: true });
await B.setViewportSize({ width: 390, height: 844 }); await sleep(400);
await B.screenshot({ path: OUT + '/wonder-vote-phone.png', fullPage: true });
await B.evaluate(() => document.querySelector('.gv-card[data-gws="mint"]').scrollIntoView({ block: 'start' })); await sleep(300);
await B.screenshot({ path: OUT + '/wonder-vote-phone-card.png' });
await B.setViewportSize({ width: 1280, height: 900 }); await sleep(300);

/* the vote closes: everything moved back eight days, the mint is chosen and its building starts */
await shiftAll(8 * DAY);
for (const p of ALL) check('the vote is closed and the mint is built for ' + (await p.evaluate(() => G.S.nation.name)),
  await until(async () => { await refresh(p); const x = await plan(p); return x.mode === 'build' && x.id === 'mint' && x.stage === 1 && counted(x, 0, { mint: 3, arena: 1, exch: 0 }); }, 30000), J(await plan(p)));
await nav(B, 'wonder');
check('the page builds the Regional Mint in 25 phases', /Regional Mint/.test(await text(B, '.vh h1')) && await B.locator('.wd-ph').count() === 25, await text(B, '.vh h1'));
check('the vote is over: no vote buttons', await B.locator('[data-act="gv-vote"]').count() === 0);
check('the page says how the region voted', /The region chose the Regional Mint of the Meridian Reach with 3 votes; the Grand Arena had 1 and the Great Exchange none\./.test(await text(B, '.vh')), await text(B, '.vh'));

/* phase 1: each nation gives what it may; three are not enough, four finish it */
const rich = p => p.evaluate(() => { const n = G.clone(G.S.nation); n.stock = { food: 2000, timber: 2000, iron: 2000, oil: 2000, goods: 2000 }; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); });
const gave = p => p.evaluate(() => { const w = G.S.nation.gws && G.S.nation.gws.w && G.S.nation.gws.w.mint; return w && w.p && w.p[0] ? Object.values(w.p[0]).reduce((a, b) => a + b, 0) : 0; });
/* what a page sees of another nation's gifts to the phase */
const giftOf = (p, id) => p.evaluate(id => { const x = G.allNations().find(x => x.id === id), w = x && x.n && x.n.gws && x.n.gws.w && x.n.gws.w.mint; return w && w.p && w.p[0] ? Object.values(w.p[0]).reduce((a, b) => a + b, 0) : 0; }, id);
const seenBy = async (p, givers) => { for (const g of givers) { const k = await gave(g); if (!(k > 0) || (await giftOf(p, uid[Object.keys(P).find(k => P[k] === g)])) !== k) return false; } return true; };
const cap0 = await A.evaluate(() => window.EDICTUM_PROBE.gws.cap('mint', 1, 0));
/* what a nation may still give to the first phase, by the game's own count: what is left of its 30%, and of what the phase needs */
const toGive = p => p.evaluate(() => { const X = window.EDICTUM_PROBE.gws, W = X.plan().T.mint; if (!W || W.done) return 0;
  const w = G.S.nation.gws && G.S.nation.gws.w && G.S.nation.gws.w.mint, sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  return Math.min(X.cap('mint', 1, 0) - sum(w && w.p && w.p[0]), sum(W.need)); });
const stock = p => p.evaluate(() => Math.min(...Object.values(G.MD.stockNow(G.S.nation, Date.now()))));
/* a nation gives until the game says there is nothing left to give, not until no button is there: a page drawn again
   between two clicks has none for a moment, and a save refused meanwhile brings the server's copy back, whose stock is empty */
const giveAll = async p => { let k = 0; await nav(p, 'wonder');
  await until(async () => { if (await toGive(p) < 1) return true;
    if (await stock(p) < 1000) await rich(p);
    const b = await p.$('[data-act="gw-give"][data-v="max"]:not([disabled])'); if (!b) { await refresh(p); return false; }
    await b.click({ timeout: 3000 }); k++; await sleep(400); return false; }, 30000);
  return k + ' clicks; ' + (await text(p, '#toast')); };
await rich(A); const gotA = await giveAll(A);
check('a nation’s gifts to a phase stop at 30% of it', (await gave(A)) === cap0, `${await gave(A)} of ${cap0}; ${gotA}`);
check('B sees A’s gift', await until(async () => { await refresh(B); return seenBy(B, [A]); }, 20000));
await rich(B); const gotB = await giveAll(B);
check('B gives to the first phase', (await gave(B)) > 0 && await toGive(B) < 1, gotB + ' ' + (await gave(B) > 0 ? '' : await why(B)));
check('C sees A’s and B’s gifts', await until(async () => { await refresh(C); return seenBy(C, [A, B]); }, 20000));
await rich(C); const gotC = await giveAll(C);
check('C gives to the first phase', (await gave(C)) > 0 && await toGive(C) < 1, gotC + ' ' + (await gave(C) > 0 ? '' : await why(C)));
check('D sees the three gifts', await until(async () => { await refresh(D); return seenBy(D, [A, B, C]); }, 20000));
check('three nations are not enough: the page asks for a fourth', await until(async () => { await refresh(D); await nav(D, 'wonder'); return /3 nations have given to this phase: it needs at least 4/.test(await text(D, '.gw-hands')); }, 20000), await text(D, '.gw-hands'));
await rich(D); const gotD = await giveAll(D);
check('D gives to the first phase', (await gave(D)) > 0 && await toGive(D) < 1, gotD + ' ' + (await gave(D) > 0 ? '' : await why(D)));
check('four hands finish the first phase', await until(async () => { await refresh(A); return (await plan(A)).done.mint === 1; }, 30000), J(await plan(A)));
const credits = p => p.evaluate(() => { G.commit(G.clone(G.S.nation)); return window.EDICTUM_PROBE.gws.land(G.S.nation); });
for (const [k, p] of [['A', A], ['B', B], ['C', C], ['D', D]]) check(`${k} gave 5% of the phase or more: 2 land credits`, await until(async () => { await refresh(p); return (await credits(p)) === 2; }, 20000), String(await credits(p)));
await nav(A, 'wonder'); await sleep(300); await A.screenshot({ path: OUT + '/wonder-build.png', fullPage: true });

/* the opening: B, C, A and D give goods to the other 24 phases (B the most), and D's record saw the last one finished */
const fill = (p, id, from, amt, last) => p.evaluate(([id, from, amt, last]) => { const n = G.clone(G.S.nation), now = Date.now();
  const g = n.gws = Object.assign({}, n.gws, { w: Object.assign({}, n.gws && n.gws.w) }), s = window.EDICTUM_PROBE.gws.plan().order.indexOf(id) + 1 || window.EDICTUM_PROBE.gws.plan().order.length + 1;
  const w = g.w[id] = Object.assign({ s, p: {}, ph: 0, t0: now }, g.w[id]); w.p = Object.assign({}, w.p);
  for (let i = from; i < 25; i++) w.p[i] = Object.assign({}, w.p[i], { goods: (w.p[i] && w.p[i].goods || 0) + amt });
  w.t = now; if (last) { w.ph = 25; w.fx = Object.assign({}, w.fx, { 24: now }); } g.t = now; G.commit(n); G.render(); }, [id, from, amt, last]);
/* every page has seen the gifts of n nations to the last phase: a page places the top givers once, as it sees the wonder open */
const filled = async (id, n) => { for (const p of ALL) await until(() => p.evaluate(([id, n]) => G.allNations().filter(x => x.n && x.n.gws && x.n.gws.w && x.n.gws.w[id] && x.n.gws.w[id].p && x.n.gws.w[id].p[24]).length === n, [id, n]), 30000); };
await fill(B, 'mint', 1, 100); await fill(C, 'mint', 1, 80); await fill(A, 'mint', 1, 60);
await filled('mint', 3);
await fill(D, 'mint', 1, 20, true);
for (const p of ALL) check('the mint opens and the two left go to a second vote, for ' + (await p.evaluate(() => G.S.nation.name)),
  await until(async () => { await refresh(p); const x = await plan(p); return x.done.mint === 25 && x.mode === 'vote' && x.stage === 2 && J(x.votes[1].cands) === J(['arena', 'exch']); }, 30000), J(await plan(p)));
const tops = {};
for (const [k, p] of [['A', A], ['B', B], ['C', C], ['D', D]]) { await until(async () => { await refresh(p); await p.evaluate(() => G.commit(G.clone(G.S.nation))); return (await p.evaluate(() => window.EDICTUM_PROBE.gws.top(G.S.nation, 'mint'))) > 0; }, 20000); tops[k] = await p.evaluate(() => window.EDICTUM_PROBE.gws.top(G.S.nation, 'mint')); }
check('the top givers are placed by what they gave: B, C, A, D', J(tops) === J({ A: 3, B: 1, C: 2, D: 4 }), J(tops));
check('the first earns 20 more land credits', (await credits(B)) >= 22, String(await credits(B)));
await nav(B, 'wonder');
check('the page holds the second vote, with two designs', /The next wonder/.test(await text(B, '.vh h1')) && await B.locator('.gv-card').count() === 2 && !(await B.locator('.gv-card[data-gws="mint"]').count()), await text(B, '.vh h1'));
check('the second of them costs 56,000', /56,000 resources in all/.test(await text(B, '.gv-card[data-gws="exch"]')), await text(B, '.gv-card[data-gws="exch"]'));
check('the open mint is under past projects', /Regional Mint/.test(await text(B, '#main')));
const slots0 = await B.evaluate(() => window.EDICTUM_PROBE.gws.slots());

/* the second vote: the exchange, two to one */
await vote(B, 'exch'); await vote(A, 'exch'); await vote(C, 'arena');
check('the second vote counts two for the exchange and one for the arena', await until(async () => { await refresh(D); const v = (await plan(D)).votes[1].by; return v.exch.length === 2 && v.arena.length === 1; }, 30000), J((await plan(D)).votes[1]));
await nav(B, 'wonder'); await sleep(300); await B.screenshot({ path: OUT + '/wonder-vote-2.png', fullPage: true });
await shiftAll(8 * DAY);
for (const p of ALL) check('the second vote closes and the exchange is built, for ' + (await p.evaluate(() => G.S.nation.name)),
  await until(async () => { await refresh(p); const x = await plan(p); return x.mode === 'build' && x.id === 'exch' && x.stage === 2 && counted(x, 1, { exch: 2, arena: 1 }); }, 30000), J(await plan(p)));

/* the exchange opens; the arena follows with no vote */
await fill(B, 'exch', 0, 100); await fill(C, 'exch', 0, 80); await fill(A, 'exch', 0, 60);
await filled('exch', 3);
await fill(D, 'exch', 0, 20, true);
for (const p of ALL) check('the exchange opens and the arena is built last, with no vote, for ' + (await p.evaluate(() => G.S.nation.name)),
  await until(async () => { await refresh(p); const x = await plan(p); return x.mode === 'build' && x.id === 'arena' && x.stage === 3 && x.votes.length === 2 && J(x.order) === J(['mint', 'exch', 'arena']); }, 30000), J(await plan(p)));
await nav(B, 'wonder');
check('the page builds the Grand Arena, and asks for no vote', /Grand Arena/.test(await text(B, '.vh h1')) && await B.locator('.gv-card').count() === 0, await text(B, '.vh h1'));
check('the Exchange brings three more deal slots', await until(async () => (await B.evaluate(() => window.EDICTUM_PROBE.gws.slots())) === slots0 + 3, 10000), `${slots0} → ${await B.evaluate(() => window.EDICTUM_PROBE.gws.slots())}`);
await B.screenshot({ path: OUT + '/wonder-third.png', fullPage: true });

/* the wonders' edicts: the mint's five and the exchange's five reach the desk once there is room */
const desk = p => p.evaluate(() => { const m = G.clone(G.S.nation); m.inbox = (m.inbox || []).filter(x => /^(mint|exch|arena)-/.test(x.id)); const n = G.syncInbox(m, Date.now()); G.commit(n); G.render(); return G.S.nation.inbox.map(x => x.id).filter(id => /^(mint|exch|arena)-/.test(id)); });
const ids = await until(async () => { const d = await desk(C); return d.filter(id => /^mint-/.test(id)).length === 5 && d; }, 20000);
check('the mint’s five edicts are on the desk', !!ids, J(await desk(C)));
await nav(C, 'issues');
check('they are marked with their wonder', await C.evaluate(() => [...document.querySelectorAll('.issue-item .edict-gws')].some(t => /Regional Mint/.test(t.textContent))));
await C.locator('#main').screenshot({ path: OUT + '/wonder-desk.png' });
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await finish();
