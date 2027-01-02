// Land only on a known map (game/edictum.html, 2026-11-12). A game that could not reach the server played on its own,
// with no other nation on its map: a new nation founded that way put its capital on land Eternia had claimed, and its
// first save brought it into the region. Now:
//   1. a capital on a hex another nation claimed first does not stand: the other players' maps leave that nation off
//      (capWrong), and its own game lifts it and asks its player, in plain words, to settle again (capLift);
//   2. a game playing in this browser only on the live site cannot settle or claim (landWait); EDICTUM_LAND_STRICT
//      gives this computer the live site's rule;
//   3. a guest sign-in that failed is tried again, and once it works the page reloads into the region (src/shim.js);
//   4. a page frozen by its own drawing waits its own time for the sign-in, and starts in the region (src/shim.js).
//   5. what is settled for good (a land deal called off, a capital taken off the map) waits for the server's own lists.
//   6. land credits are spent automatically on the server's own map, never on this browser's older copy of it.
// Run with: npm run test:offline-land
// (that is: python3 build.py && firebase emulators:exec --only auth,firestore,functions,hosting "node test/offline-land-e2e.mjs")
import { BASE, OUT, check, finish, until, sleep, player, open, ready, found, settle, nav, text, clearEmulators, nationDoc, localNation, czPicker, closePicker, restGet, FS_HOST, FN_HOST, PROJECT } from './lib.mjs';

/* the hexes a player's map gives a nation */
const landOf = (p, id) => p.evaluate(id => {
  const T = G.territory(), i = T.byId[id]; if (i === undefined) return null;
  const cells = []; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === i) cells.push(c);
  return cells;
}, id);

await clearEmulators();
const A = await player('A'), B = await player('B');
await open(A); await found(A, 'Eastmere');
const uidA = await A.evaluate(() => G.S.uid);
/* Eastmere claims a hex next to its land: the hex Westholm's capital will come down on */
const target = await A.evaluate(async () => {
  const T = G.territory(), fr = [...G.LK.claimFrontier(T)].filter(c => G.MAP.T[c] >= 2).sort((a, b) => a - b);
  for (const c of fr) if (G.LK.writeClaims([c], '')) return c;
  return -1;
});
check('Eastmere claims a hex', target >= 0, String(target));
check('and its save carries the claim (stamped with the server\'s time)', !!(await until(async () => { const d = await nationDoc(uidA); return d && d.rec.claims.some(e => e.c === target); }, 15000)));

await open(B); await found(B, 'Westholm');
const uidB = await B.evaluate(() => G.S.uid);
const before = await B.evaluate(() => ({ cap: G.S.nation.capital }));
check('the other player sees Westholm’s land', !!(await until(async () => { const l = await landOf(A, uidB); return l && l.length ? l : null; }, 20000)));

/* a save as an offline game made it: the capital on Eastmere's claim (the lift is held off until Eastmere has looked) */
await B.evaluate(c => { G.S.moving = 'a test'; const n = G.clone(G.S.nation); n.loc = G.locOf(c); n.cities = n.cities.map((x, k) => k ? x : { ...x, c, b: (x.b || []).concat({ k: 'farm', s: 1, d: 2, a: 1 }) }); G.commit(n); }, target);
const packed = await B.evaluate(() => JSON.stringify(G.S.nation.cities[0].b));
check('the misplaced capital reaches the server', !!(await until(async () => { const d = await nationDoc(uidB); return d && d.rec.loc && JSON.stringify(d.rec.loc) === JSON.stringify(await B.evaluate(c => G.locOf(c), target)); }, 15000)));
check('Eastmere’s map leaves Westholm off: its capital stands on land claimed first', !!(await until(async () => (await landOf(A, uidB)) === null, 15000)));
const held = await A.evaluate(c => { const T = G.territory(); return T.owner[c] === T.byId[G.S.uid]; }, target);
check('and the hex stays Eastmere’s', held);

/* Westholm's own game lifts the capital and says what happened */
await B.evaluate(() => { G.S.moving = undefined; G.render(); });
/* the guest's recovery-code dialog comes first if it is open (the note waits for it), as a player would close it */
let dlg = null;
for (let k = 0; k < 30 && !dlg; k++) {
  if (await B.isVisible('[data-ed="recovery-saved"]').catch(() => false)) await B.click('[data-ed="recovery-saved"]').catch(() => {});
  dlg = await B.waitForSelector('#cap-lift[open]', { timeout: 500 }).catch(() => null);
}
const said = dlg ? (await dlg.innerText()).replace(/\s+/g, ' ') : '';
if (dlg) await dlg.screenshot({ path: OUT + '/offline-land-note.png' }).catch(() => {});
const why = dlg ? '' : JSON.stringify(await B.evaluate(() => { const L = G.LAND(), T = G.territory(); return { moving: G.S.moving, mode: G.S.mode, heard: L.worldHeardAt(), wait: L.landWait(), wrong: [...(T.wrong || new Map()).keys()], onMap: T.byId[G.S.uid] !== undefined, race: [...L.RACE.t.entries()].slice(0, 6), loc: G.S.nation.loc, capAt: G.S.nation.capAt }; }));
check('Westholm’s player is asked to choose a new home', /Please choose a new home for/.test(said), said.slice(0, 80) || why);
check('in plain words: no connection, an empty map, land Eastmere had claimed', /could not connect to the other players/.test(said) && /had already claimed/.test(said) && /Eastmere/.test(said));
check('and what is kept: buildings come along, credits come back, settling is free', /buildings go up again/.test(said) && /land credit you spent is yours to spend again/.test(said) && /Settling costs nothing/.test(said));
check('the heading has focus', await B.evaluate(() => document.activeElement && document.activeElement.id === 'cpl-h'));
const lifted = await B.evaluate(() => { const n = G.S.nation; return { loc: n.loc, claims: n.claims.length, cities: n.cities.length, rsx: n.rsx, mvCap: !!n.mvCap }; });
check('the nation is off the map: no capital, claims or cities, the capital packed', lifted.loc === null && lifted.claims === 0 && lifted.cities === 0 && lifted.mvCap, JSON.stringify(lifted));
check('it remembers whose land it was', !!lifted.rsx && lifted.rsx.by === 'Eastmere' && lifted.rsx.c === target);
check('and saves that', !!(await until(async () => { const d = await nationDoc(uidB); return d && !d.rec.loc && d.rec.rsx && d.rec.rsx.by === 'Eastmere'; }, 15000)));
await B.click('[data-act="cpl-map"]', { timeout: 5000 }).catch(() => {});
await B.waitForSelector('#cap-lift', { state: 'detached', timeout: 3000 }).catch(() => {});
check('"Choose a new place" opens the map', await B.evaluate(() => G.S.view === 'map'));
check('whose panel says why the capital had to move', /had to move: it stood on land Eastmere had claimed first/.test(await text(B, '#map-panel')));
await B.click('[data-act="cpl-why"]', { timeout: 5000 }).catch(() => {});
check('"What happened?" opens the note again', !!(await B.waitForSelector('#cap-lift[open]', { timeout: 4000 }).catch(() => null)));
await B.keyboard.press('Escape'); await B.waitForSelector('#cap-lift', { state: 'detached', timeout: 3000 }).catch(() => {});

/* the founding edict is long answered, so settle on the map as a player would */
for (let k = 0; k < 4 && !(await B.evaluate(() => !!G.S.nation.loc)); k++) {
  await B.click('[data-act="map-suggest"]').catch(() => {}); await B.click('[data-act="settle"]').catch(() => {});
  await B.waitForFunction(() => !!G.S.nation.loc, undefined, { timeout: 8000 }).catch(() => {});
}
const again = await B.evaluate(() => ({ placed: !!G.S.nation.loc, rsx: !!G.S.nation.rsx, b: JSON.stringify((G.S.nation.cities[0] || {}).b || []), cap: G.S.nation.capital }));
check('settling again puts the capital up with its buildings', again.placed && again.b === packed && /farm/.test(packed) && again.cap === before.cap, JSON.stringify(again));
check('and the note is done with', !again.rsx && !/had to move/.test(await text(B, '#map-panel')));
check('Eastmere sees Westholm on the map again', !!(await until(async () => { const l = await landOf(A, uidB); return l && l.length ? l : null; }, 20000)));

/* ── 2 + 3: offline on the live site, then the sign-in that failed works ── */
const O = await player('O', { recovery: false });
await O.ctx.addInitScript(() => { window.EDICTUM_LAND_STRICT = true; });
let blocked = true;
await O.ctx.route(/accounts:signUp/, r => blocked ? r.abort() : r.continue());
await O.goto(BASE + '/');
check('with the guest sign-in failing, the game plays in this browser only', (await ready(O)) === null);
check('for that reason', await O.evaluate(() => window.__edictum.off === true && window.__edictum.why === 'anonymous sign-in failed'));
await found(O, 'Driftmoor', { newPlayer: true });
check('a nation can still be founded', (await O.evaluate(() => G.S.nation && G.S.nation.name)) === 'Driftmoor');
check('but settling and claiming wait for the connection', await O.evaluate(() => G.LAND().landWait() === 'off'));
await nav(O, 'nation');
await O.locator('.fd-card').screenshot({ path: OUT + '/offline-land-card.png' }).catch(() => {});
check('the Place-your-capital card says why, instead of offering places', /can’t reach the other players/.test(await text(O, '.fd-card')) && !(await O.$('.fd-card [data-act="fd-pick"]')));
await nav(O, 'map');
await O.click('[data-act="map-suggest"]').catch(() => {}); await O.click('[data-act="settle"]').catch(() => {});
await sleep(400);
check('Settle on the map is refused, with the reason', await O.evaluate(() => !G.S.nation.loc) && /Reload the page when your connection is better/.test(await text(O, '#map-panel')));
check('nothing claimed', ((await localNation(O)) || {}).claims?.length === 0);

blocked = false;
const back = O.waitForEvent('framenavigated', { timeout: 150000 }).catch(() => null);
check('once the sign-in works, the page reloads into the region', !!(await back), 'waited for the retry');
await O.waitForSelector('.layout', { timeout: 30000 }).catch(() => {});
const uidO = await ready(O);
check('online, as a guest', typeof uidO === 'string' && uidO.length > 0);
check('Driftmoor came along', !!(await until(async () => { const d = await nationDoc(uidO); return d && d.name === 'Driftmoor'; }, 20000)));
await settle(O);
check('and now settles', await O.evaluate(() => !!G.S.nation.loc));

/* ── 4: a page frozen by its own drawing starts online ──
   A refresh on Customise > Banner drew the page whole for each pack's art as it arrived (eight of them): frozen for 11 to 17 s
   on CI, in 16 of 25 with the wait for the sign-in over before its answer was heard. The game then began in this browser only
   and loaded itself again some 36 s after the refresh (27 Dec 2026) */
/* the guest's recovery code first: its dialog lies over the page. Pressed inside the page: player() closes that dialog itself
   the moment a click is asked for, and the click then waited for a button that was gone (GitHub, 27 Dec 2026) */
await A.evaluate(() => document.querySelector('dialog[open] [data-ed="recovery-saved"]')?.click());
await A.waitForFunction(() => !document.querySelector('dialog[open] [data-ed="recovery-saved"]'), null, { timeout: 30000 });
await nav(A, 'customise'); await A.evaluate(() => { location.hash = '#customise/banner'; }); await A.waitForSelector('#cz-sec-b', { state: 'visible', timeout: 60000 });
let loads = 0; A.on('domcontentloaded', () => loads++);
await A.reload(); const uidA2 = await ready(A); await A.waitForSelector('#cz-sec-b', { state: 'visible', timeout: 60000 });
check('a refresh on Customise › Banner starts online', uidA2 === uidA && await A.evaluate(() => !window.__edictum.off && !window.__edictum.why), JSON.stringify(await A.evaluate(() => ({ why: window.__edictum.why || '', age: Math.round(performance.now() / 1000) }))));
check('with its region', !!(await until(() => A.evaluate(() => G.S.mode === 'world' && G.LAND().worldHeardAt() > 0), 30000)));
/* the lists of files and redraws the loader keeps (game/parts/js/1250-lazy-pages.js, LZ) */
const files = () => A.evaluate(() => { const { LZ } = window.EDICTUM_PROBE.lazy(); return { came: Object.keys(LZ.mods).filter(k => /art$/.test(k)).length, wait: Object.keys(LZ.ld).length, draws: LZ.n }; });
/* since 31 December 2026 Banner shows a row per kind, so none of that art is asked for until a kind's picker is opened */
const f0 = await files(); check('Banner itself asks for none of the packs’ art', f0.came === 0 && !f0.wait, JSON.stringify(f0));
await czPicker(A, 'b', 'cd');
await until(async () => { const f = await files(); return f.came >= 6 && !f.wait; }, 30000); const f = await files();
check('opened in the picker, the packs’ art is drawn in together, not a whole page for each', f.came >= 6 && f.draws - f0.draws <= f.came / 2, JSON.stringify(f));
await closePicker(A);
check('and the page did not load itself again', loads === 1, loads + ' loads');
/* ── 5: what is settled for good waits for the server's lists ──
   Eastmere claimed a hex under Highmoor's capital and one that Southfen holds, and gave both up while their players were
   away. Their pages open on this browser's copy, which still has the claims: on 31 December 2026 1.4 seconds of that called
   Southfen's land deal off as lost, for good, and Highmoor's capital could be taken off the map (docs/land.md) */
await A.evaluate(() => { location.hash = '#nation'; });
const pick = await A.evaluate(() => { const T = G.territory(), dist = window.EDICTUM_PROBE.FADE().hexDist, me = T.byId[G.S.uid], mine = []; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === me) mine.push(c);
  const fr = [...G.LK.claimFrontier(T)].filter(c => G.MAP.T[c] >= 2), free = []; for (let c = 0; c < G.MAP.N; c++) if (G.MAP.T[c] >= 2 && T.owner[c] < 0 && dist(c, mine[0]) < 14) free.push(c);
  for (const hex of fr) for (const home of free) if (dist(home, hex) === 2 && mine.every(m => dist(home, m) >= 3)) for (const cap of fr) if (dist(cap, home) >= 5 && dist(cap, hex) >= 3) return { hex, home, cap };
  return null; });
check('two places beside Eastmere', !!pick, JSON.stringify(pick));
const both = [pick.hex, pick.cap], claimsOf = async u => ((await nationDoc(u))?.rec.claims || []).filter(e => both.includes(e.c));
await A.evaluate(cs => { const n = G.clone(G.S.nation), t = Date.now(); n.claims = (n.claims || []).concat(cs.map((c, k) => ({ c, t: t + k }))); G.commit(n); }, both);
check('Eastmere claims both', !!(await until(async () => (await claimsOf(uidA)).length === 2, 20000)));
const old = await claimsOf(uidA), H = await player('H'), F = await player('F');
await Promise.all([open(H).then(() => found(H, 'Highmoor')), open(F).then(() => found(F, 'Southfen'))]);
const [uidH, uidF] = await Promise.all([H, F].map(p => p.evaluate(() => G.S.uid)));
const move = (p, c, claim) => p.evaluate(([c, claim]) => { G.S.moving = 'a test'; const n = G.clone(G.S.nation); n.loc = G.locOf(c); n.cities = n.cities.map((x, k) => k ? x : { ...x, c }); if (claim) n.claims = (n.claims || []).concat({ c: claim, t: Date.now() }); G.commit(n); }, [c, claim]);
await Promise.all([move(H, pick.cap, 0), move(F, pick.home, pick.hex)]);
check('Highmoor stands on one, and Southfen claims the other as well', !!(await until(async () => { const f = await nationDoc(uidF), h = await nationDoc(uidH); return f && h && f.rec.claims.some(e => e.c === pick.hex) && JSON.stringify(h.rec.loc) === JSON.stringify(await H.evaluate(c => G.locOf(c), pick.cap)); }, 20000)));
/* a land deal agreed by which Southfen gives that hex to Highmoor; neither page can reach the server
   for it meanwhile (Highmoor's could until 2 January 2027, and on a busy machine it had the time to call the deal off, rightly then) */
const FNS = new RegExp(':' + FN_HOST.split(':').pop() + '/');
for (const x of [F, H]) await x.ctx.route(FNS, r => r.abort());
const dealId = uidF + '_oldlists12', S = v => ({ stringValue: v }), I = v => ({ integerValue: String(v) }), t0 = Date.now(), dealOf = async () => (await restGet('land/' + dealId)).body?.fields || {};
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/land/${dealId}`, { method: 'PATCH', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ fields: { reg: S(await F.evaluate(() => G.S.nation.reg || G.REG.id)), k: S('deal'), a: S(uidF), an: S('Southfen'), b: S(uidH), bn: S('Highmoor'), ga: { arrayValue: { values: [I(pick.hex)] } }, gb: { arrayValue: {} }, pa: { mapValue: {} }, pb: { mapValue: {} }, st: S('agreed'), t: I(t0), x: I(t0 + 6e8), at: I(t0) } }) });
const has = p => p.evaluate(([u, l]) => { const n = G.S.world[u]; return !!n && l.every(c => n.claims.some(e => e.c === c)); }, [uidA, both]);
check('both pages have seen the claims, and Southfen’s the deal', !!(await until(async () => await has(H) && await has(F) && await F.evaluate(id => G.LDX().LD.docs.has(id), dealId), 20000)));
await sleep(1500); await Promise.all([H.close(), F.close()]);
await A.evaluate(l => { const n = G.clone(G.S.nation); n.claims = n.claims.filter(e => !l.includes(e.c)); G.commit(n); }, both);
check('Eastmere gives both up', !!(await until(async () => (await claimsOf(uidA)).length === 0, 20000)));
check('so both stand by right, on a page that is up to date', !!(await until(async () => (await landOf(A, uidH) || []).includes(pick.cap) && (await landOf(A, uidF) || []).includes(pick.hex), 20000)));
for (const x of [F, H]) await x.ctx.unroute(FNS);
/* the pages again, watched from their first moment. A claim's server time is kept on the device from its second day on
   (RACE.c), so it is there at once, and the page's own step may fall at any moment: it is taken at every one */
const watch = ({ u, l, cap }) => { const seen = window.__old = { claim: 0, steps: 0 }; setInterval(() => { try { const L = G.LAND(), n = G.S.world && G.S.world[u]; for (const e of l) L.RACE.c.set('c' + e.c + ':' + u, [e.t, e.t, Date.now() + 8 * 864e5]); if (n && n.claims.some(e => e.c === cap)) seen.claim++; if (G.S.nation) { seen.steps++; L.capLift(); } } catch (e) {} }, 15); };
const again2 = await Promise.all([H, F].map(async x => { await x.ctx.addInitScript(watch, { u: uidA, l: old, cap: pick.cap }); const p = await x.ctx.newPage(); await open(p); return p; }));
check('Southfen’s land deal is carried out, not called off as lost', await until(async () => { const D = await dealOf(); return D.st && D.st.stringValue !== 'agreed'; }, 60000) && (await dealOf()).st.stringValue === 'done', JSON.stringify(await dealOf().then(d => [d.st, d.why, d])).slice(0, 400));
const seen = await Promise.all(again2.map(p => p.evaluate(() => window.__old))); check('though both pages opened on the old claims', seen.every(s => s.claim > 0 && s.steps > 0), JSON.stringify(seen));
const h2 = await nationDoc(uidH); check('and Highmoor’s capital is still on the map', !!h2.rec.loc && !h2.rec.rsx && await again2[0].evaluate(() => !!G.S.nation.loc && !G.S.nation.rsx), JSON.stringify({ loc: h2.rec.loc, rsx: h2.rec.rsx }));
/* ── 6: land credits are spent automatically on the server's map alone ──
   Southfen is away while Eastmere claims the hexes its game would have chosen next. Its page opens on this browser's copy, where
   they are free: on 1 January 2027 a nation 24 days away claimed 240 such hexes in its first seconds (docs/coming-back.md) */
const S6 = again2[1], plan6 = await S6.evaluate(() => { const n = G.S.nation, cr = G.LK.landCredits(n); return { cr, cells: G.LK.autoPlan(G.territory(), cr) }; });
check('Southfen has land credits, and free land to spend them on', plan6.cr > 0 && plan6.cells.length > 0, JSON.stringify(plan6));
await S6.close();
/* all but the two nearest, which stay free; of those it claims, Eastmere holds the ones that join its land */
const gone = plan6.cells.slice(2), heldA = () => A.evaluate(l => { const T = G.territory(), me = T.byId[G.S.uid]; return l.filter(c => T.owner[c] === me); }, gone);
await A.evaluate(l => { const n = G.clone(G.S.nation), t = Date.now(); n.claims = (n.claims || []).concat(l.map((c, k) => ({ c, t: t + k }))); G.commit(n); }, gone);
const claimed6 = async u => ((await nationDoc(u))?.rec.claims || []).map(e => e.c);
check('Eastmere claims the rest meanwhile', !!(await until(async () => { const l = await claimed6(uidA); return gone.every(c => l.includes(c)); }, 40000)) && (await heldA()).length > 5, JSON.stringify(await heldA()));
/* asked every moment from the first, until it has spent them; what stood on its map then is kept */
const watch6 = ({ u, l }) => { const seen = window.__auto = { old: 0, oldSpent: 0, spent: 0 }; setInterval(() => { if (!window.G) return; try { const n = G.S.world && G.S.world[u]; if (!G.S.nation || !n || G.S.mode !== 'world' || seen.spent) return;
  const old = !l.every(c => n.claims.some(e => e.c === c)), was = (G.S.nation.claims || []).length; if (old) seen.old++; if (!G.WH.claimAuto(true)) return;
  seen.spent++; if (old) seen.oldSpent++; seen.mine = G.S.nation.claims.slice(was).map(e => e.c); } catch (e) { seen.err = String(e); } }, 15); };
await F.ctx.addInitScript(watch6, { u: uidA, l: gone }); const F6 = await F.ctx.newPage(); await open(F6);
const seen6 = () => F6.evaluate(() => window.__auto);
check('its game is asked to spend them from its first moment, and does once the server’s map is in', !!(await until(async () => (await seen6()).spent > 0, 40000)), JSON.stringify(await seen6()));
const s6 = await seen6(), his = await heldA(); check('not while it stood on the old copy', s6.old > 0 && s6.oldSpent === 0 && !s6.err, JSON.stringify(s6));
check('so they went on free land, and on none that Eastmere holds', s6.mine?.length > 0 && !s6.mine.some(c => his.includes(c)), JSON.stringify({ mine: s6.mine, his }));
await sleep(300);
await finish();
