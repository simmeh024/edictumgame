// A nation moves its capital to another of its cities (2 Jan 2027; docs/move-capital.md), in the real game with two
// players: the button on the city's page, what the panel says, the move, the land the same for both, the save, the other
// player's page, the Daily Dispatch, and the wait before the next one.
//   npm run test:move-capital
import { OUT, PROJECT, check, finish, until, sleep, player, open, ready, found, nav, text, localNation, nationDoc, clearEmulators } from './lib.mjs';
if (!PROJECT.startsWith('demo-')) throw Error('This test requires demo emulators');
await clearEmulators();
const A = await player('mover'), B = await player('reader');
const a = await open(A); await found(A, 'Burgonia');
const b = await open(B); await found(B, 'Corvia');
const saved = async () => { if (!await until(async () => { const n = await localNation(A), d = await nationDoc(a); return n && n._rev > 0 && !n._dirty && d?.rec && d.rec.capital === n.capital && ['cities', 'claims', 'cpm'].every(k => JSON.stringify(d.rec[k] || []) === JSON.stringify(n[k] || [])); }, 30000)) throw Error('the save did not settle'); };
const shot = (p, name, sel) => p.locator(sel).first().screenshot({ path: OUT + '/move-capital-' + name + '.png' }).catch(() => {});
await saved();

/* a second city four to nine steps away, on land with land all round it, joined to the capital's by claims */
const C = await A.evaluate(() => {
  const n = G.clone(G.S.nation), T0 = Date.now(), M = G.MAP, T = G.territory(), mi = T.byId[G.S.uid], cap = T.list[mi].cap, nb = c => [0, 1, 2, 3, 4, 5].map(d => M.nbr[c * 6 + d]), from = new Map([[cap, -1]]), q = [cap];
  const free = c => c >= 0 && M.T[c] >= 2 && (T.owner[c] === mi || T.owner[c] < 0) && !T.isCap[c], far = new Map([[cap, 0]]);
  let hit = -1; for (let i = 0; i < q.length && i < 4000; i++) { const c = q[i], k = far.get(c); if (k >= 4 && nb(c).every(free)) { hit = c; break; } if (k < 9) for (const x of nb(c)) if (free(x) && !far.has(x)) { far.set(x, k + 1); from.set(x, c); q.push(x); } }
  if (hit < 0) return null;
  const want = new Set(nb(hit)); for (let c = hit; c >= 0 && c !== cap; c = from.get(c)) want.add(c);
  n.pop = 60; n.pk = 60; n.popAt = T0; n.founded = T0 - 90 * 864e5;
  n.claims = [...want].filter(c => T.owner[c] !== mi).map((c, k) => ({ c, t: T0 - 50 * 864e5 + k }));
  G.S.nation = n; const one = n.cities[0]; one.t = n.founded; one.b = [{ k: 'farm', s: T0 - 9 * 864e5, d: T0 - 8 * 864e5, a: 1 }];
  n.cities.push({ id: 'c1', c: hit, nm: 'Newhold', t: T0 - 40 * 864e5, b: [{ k: 'mine', s: T0 - 9 * 864e5, d: T0 - 8 * 864e5, a: 1 }] });
  G.commit(n); G.PG.saveSoon(); G.render(); return { cap, hit, claims: n.claims.length };
});
check('there is room for a second city near the capital', !!C, JSON.stringify(C)); if (!C) await finish();
await saved();
const land = (p, id) => p.evaluate(id => { const T = G.territory(), i = T.byId[id], o = []; for (let c = 0; c < T.owner.length; c++) if (T.owner[c] === i) o.push(c); return { cap: T.list[i]?.cap, is: T.isCap[T.list[i]?.cap], hexes: o.join(), used: T.claimUsed[i], name: T.list[i]?.n.capital }; }, id);
const before = await land(A, a), cap0 = await A.evaluate(() => G.S.nation.capital);
check('the nation holds both cities and the land between them', before.cap === C.cap && before.hexes.split(',').includes(String(C.hit)) && await A.evaluate(h => G.MAP.nbr.slice(h * 6, h * 6 + 6).every(c => G.territory().owner[c] === G.territory().byId[G.S.uid]), C.hit), before.hexes);
check('the other player sees the same land', await until(async () => (await land(B, a)).hexes === before.hexes, 20000), (await land(B, a)).hexes);

/* the page of a city */
const more = async id => { await nav(A, 'cities'); await A.waitForSelector('.cx-detail, #cx-ovw, .cx-card'); if (!await A.$('#city-' + id)) await A.locator(`[data-act="cx-sel"][data-id="${id}"]:visible`).first().click(); await A.waitForSelector('#city-' + id); await A.click(`#city-${id} .cx-tabs [data-act="cx-tab"][data-k="more"]`); await sleep(250); };
await more('cap');
check('the capital’s own page has no such button, and says where it is', !await A.$('[data-act="cmv-ask"]') && /Your capital can move: open another of your cities/.test(await text(A, '#city-cap')));
await more('c1');
check('another city has the button beside Rename and Abandon', await text(A, '#city-c1 [data-act="cmv-ask"]') === 'Make it the capital…' && !!await A.$('#city-c1 [data-act="c3-ab"]'));
await A.click('[data-act="cmv-ask"]');
const say = await text(A, '#city-c1 .war-box');
check('the panel says what it would change: the land, the room, the people, the claims, the wait and the news', /^Make Newhold the capital of Burgonia\?/.test(say) && /no hex changes hands/.test(say) && /Newhold will have room for (one building|\d+ buildings), now \d+/.test(say) && /People follow the government/.test(say) && /within 68 hexes of Newhold/.test(say) && /at least 30 days/.test(say) && /Daily Dispatch/.test(say), say);
const P = await A.evaluate(() => window.EDICTUM_PROBE.cmv.plan('c1'));
check('in figures: more room and people for the new capital, less for the old one, the same land', P.then.to.n > P.now.to.n && P.then.old.n < P.now.old.n && P.then.to.pop > P.now.to.pop && P.then.old.pop < P.now.old.pop && P.then.hx === P.now.hx, JSON.stringify(P));
check('looking changes nothing', await A.evaluate(() => G.S.nation.capital) === cap0 && JSON.stringify(await land(A, a)) === JSON.stringify(before));
await shot(A, 'panel', '#city-c1');
await A.click('[data-act="cmv-no"]'); check('the panel closes again', !await A.$('#city-c1 .war-box'));
await A.click('[data-act="cmv-ask"]'); await A.click('#city-c1 [data-act="c3-ab"]'); check('only one panel is open at a time', await A.locator('#city-c1 .war-box').count() === 1 && /Abandon/.test(await text(A, '#city-c1 .war-box')));
await A.click('[data-act="c3-ab-no"]');

/* what stands in the way, in the real game */
const why = () => A.evaluate(() => window.EDICTUM_PROBE.cmv.why('c1'));
check('nothing stands in the way', await why() === '', await why());
check('a hex beside the city that is not the nation’s does', /has to be yours first\. One is not\./.test(await A.evaluate(h => { const S = G.S, n0 = S.nation, n = G.clone(n0), T = G.territory(), out = [0, 1, 2, 3, 4, 5].map(d => G.MAP.nbr[h * 6 + d]).filter(c => n.claims.some(q => q.c === c)), last = out.sort((a, b) => n.claims.findIndex(q => q.c === b) - n.claims.findIndex(q => q.c === a))[0]; n.claims = n.claims.filter(q => q.c !== last); S.nation = n; try { return window.EDICTUM_PROBE.cmv.why('c1'); } finally { S.nation = n0; } }, C.hit)));

/* the move */
await A.click('[data-act="cmv-ask"]'); await A.click('[data-act="cmv-yes"]');
const n1 = await A.evaluate(() => ({ capital: G.S.nation.capital, cities: G.S.nation.cities.map(c => [c.id, c.nm, (c.b || []).map(b => b.k).join()]), cpm: G.S.nation.cpm, log: G.S.nation.log[0] }));
check('Newhold is the capital, the old one a city with its own name and buildings', n1.capital === 'Newhold' && JSON.stringify(n1.cities) === JSON.stringify([['c1', '', 'mine'], ['cap', cap0, 'farm']]), JSON.stringify(n1));
check('the record says where the capital was, and until when', n1.cpm?.length === 1 && n1.cpm[0].c === C.cap && n1.log.k === 'capmove' && n1.log.a === cap0 && n1.log.b === 'Newhold', JSON.stringify(n1));
const after = await land(A, a);
check('the capital stands on its new hex, and not one hex or land credit changed', after.cap === C.hit && after.is === 1 && after.hexes === before.hexes && after.used === before.used, JSON.stringify([before, after]));
await saved();
const d = await nationDoc(a);
check('it is saved, in the half every player reads', d.shared.capital === 'Newhold' && d.shared.cpm?.length === 1 && d.shared.cities[0].id === 'c1', JSON.stringify([d.shared.capital, d.shared.cpm]));
check('the other player sees the new capital, and the same land', await until(async () => { const l = await land(B, a); return l.cap === C.hit && l.name === 'Newhold' && l.hexes === before.hexes; }, 20000), JSON.stringify(await land(B, a)));

/* the news */
const story = p => p.evaluate(u => { const D = G.DSP(), E = D.dspEdition(D.dspNoOf(Date.now()), Date.now()); return E.all.filter(s => s.who[0] === u && s.kick === 'Capital').map(s => [s.h, s.b, s.sec]); }, a);
check('the Dispatch of the other player has the story', await until(async () => (await story(B)).length === 1, 15000), JSON.stringify(await story(B)));
const [[h, body, sec]] = await story(B);
check('it names the nation, the new capital and the old one, in full words', sec === 'politics' && /Burgonia/.test(h) && /Newhold/.test(h) && body.includes(cap0) && body.includes('Newhold') && !/[{}]|undefined/.test(h + body), h + ' | ' + body);
check('both read the same words', JSON.stringify(await story(A)) === JSON.stringify(await story(B)));
await nav(B, 'dispatch'); await B.waitForSelector('.dsp-bar');
check('and it is on the page', await until(async () => (await B.evaluate(() => document.querySelector('main, .layout').textContent)).includes(h), 8000));
await B.screenshot({ path: OUT + '/move-capital-dispatch.png', fullPage: false });

/* afterwards */
await A.reload(); await ready(A); await A.waitForSelector('.layout');
check('after a reload it still stands there, with the same land', await until(async () => { const l = await land(A, a); return l.cap === C.hit && l.hexes === before.hexes; }, 20000), JSON.stringify(await land(A, a)));
await more('cap'); await A.click('#city-cap [data-act="cmv-ask"]');
/* just after a reload the sieges are not in yet, and the panel says so; it is drawn again when they are */
check('the capital cannot move again for 30 days, and the page says until when', await until(async () => /^Your government moved less than 30 days ago\. The capital can move again on .+\.\s*Close$/.test(await text(A, '#city-cap .war-box')), 20000) && !await A.$('[data-act="cmv-yes"]'), await text(A, '#city-cap .war-box'));
await A.setViewportSize({ width: 390, height: 844 }); await sleep(300);
check('on a phone nothing sticks out', await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await shot(A, 'phone', '#city-cap');
await finish();
