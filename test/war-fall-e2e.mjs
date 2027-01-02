// War, round two between three players (emulators): A goes to war with B and C for conquest; the wars cost A
// materials, wear it down and cost it people; A fortifies a hex; A lays siege to both capitals (the referee keeps the
// sieges), B is told and surrenders (the war ends, a 14-day truce, tribute), C holds out and falls in the final assault a
// day later: C leaves the map, its player sees the fallen screen and rises again in the same region, with what it
// earned, 3 land credits and a week in which nobody may attack it; the region remembers the fall.
// Then D, a nation of three cities (24 Nov 2026, the capital moves): A takes a city of D in battle and keeps it in the
// captured city's edict; A takes D's capital and D's government moves to its biggest city left, the war going on; A
// takes that one too, and D falls.
// The sieges are laid through the referee from A's page, as wrSiegeStart does once a capital stands alone, and a day
// is skipped by moving the siege's start back (the Firestore emulator takes "Bearer owner" past the rules).
import { check, finish, until, player, open, ready, found, register, nationDoc, errors, clearEmulators, restListAdmin, OUT, sleep, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const H = 3600000, DAY = 864e5, vp = { width: 1366, height: 900 };
const A = await player('wr-a', { vp }), B = await player('wr-b', { vp }), C = await player('wr-c', { vp });
const ua = await open(A); await found(A, 'Axetere');
const ub = await open(B); await found(B, 'Bevton');
const uc = await open(C); await found(C, 'Vesad');
await register(A, { old: true });
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const box = (p, id) => p.evaluate(id => { const x = G.allNations().find(y => y.id === id); return x ? G.WR2().warControls(x) : ''; }, id).then(plain);

/* C earns something to keep: its record's achievements and Customise choices before the war */
const before = await C.evaluate(() => ({ ach: Object.keys(G.S.nation.ach || {}).sort(), flag: JSON.stringify(G.S.nation.flag), cap: G.S.nation.capital }));

/* a war with a nation whose founding has not reached the server yet is refused and taken back (a busy machine, 2 Jan 2027) */
await until(async () => (await nationDoc(ub))?.rec && (await nationDoc(uc))?.rec && await A.evaluate(l => l.every(id => G.S.world[id]), [ub, uc]), 60000);
/* A declares wars of conquest on B and C (saved as the game saves a declaration) */
await A.evaluate(([b, c]) => { const n = G.clone(G.S.nation), t = Date.now(); n.wars = { ...(n.wars || {}), [b]: { t, g: 'c' }, [c]: { t, g: 'c' } }; G.commit(n); }, [ub, uc]);
check('the wars are saved with their aim', await until(async () => { const d = await nationDoc(ua); return d?.rec?.wars?.[ub]?.g === 'c' && d.rec.wars[uc]?.g === 'c'; }, 15000));
check('B sees the war and its aim', await until(async () => /Their aim: Conquest/.test(await box(B, ua)), 20000), await box(B, ua));
check('A fights two wars', await A.evaluate(() => G.WR2().wrWarsOf(G.S.uid).length) === 2);

/* what two wars cost: materials (2.8 times one war), weariness, people */
const army = () => A.evaluate(() => { const W = G.WR2(), T = W.territory(); return W.armyBlock(T, T.byId[G.S.uid]); }).then(plain);
check('the army block shows weariness, the wars\' upkeep and what two wars cost', await until(async () => { const t = await army(); return /War weariness/.test(t) && /War upkeep .*(food|iron).* a day/.test(t) && /Fighting 2 wars at once costs 2\.8 times/.test(t); }, 15000), await army());
/* weariness counts from the day a war began, and a war from before a nation was founded is none: for the one save that works
   it out, the page sees both wars two days old and both enemies older still. The record keeps its own wars */
await A.evaluate(([b, c]) => { const t = Date.now() - 2 * 864e5, W = G.S.world, me = G.S.nation, old = id => ({ ...W[id], founded: t - 1000, updatedAt: (W[id].updatedAt || 0) + 1 }), n = G.clone(me); n.wwyAt = t;
  G.S.world = { ...W, [b]: old(b), [c]: old(c) }; G.S.nation = { ...me, updatedAt: (me.updatedAt || 0) + 1, wars: { ...me.wars, [b]: { ...me.wars[b], t }, [c]: { ...me.wars[c], t } } };
  G.commit(n); G.S.world = W; }, [ub, uc]);
const rec1 = await A.evaluate(() => ({ wwy: G.S.nation.wwy, pwl: G.S.nation.pwl, pr: G.S.nation.pr }));
check('two days at war, two wars of conquest: weariness climbs (4 a day × 3^1.3)', rec1.wwy > 30 && rec1.wwy < 40, rec1);
check('and the nation loses people: a share a day (pwl)', rec1.pwl >= 0.008, rec1);
check('both kept in the saved record', await until(async () => { const d = await nationDoc(ua); return d?.rec?.wwy > 30 && d.rec.pwl >= 0.008; }, 15000));

/* active defence: A fortifies one of its own hexes with a point of readiness */
const fort = await A.evaluate(() => { const W = G.WR2(), T = W.territory(), mi = T.byId[G.S.uid]; let c = -1; for (let i = 0; i < T.owner.length; i++) if (T.owner[i] === mi && i !== T.list[mi].cap) { c = i; break; } const r0 = G.S.nation.ready; W.wrFortify(c); return { c, r0, r1: G.S.nation.ready, f: G.S.nation.fort }; });
check('A fortifies a hex for 12 hours, spending readiness', fort.f && fort.f[fort.c] > Date.now() + 11 * H, fort);

/* the sieges: laid through the referee */
const capOf = (p, id) => p.evaluate(id => { const T = G.WR2().territory(), i = T.byId[id]; return i === undefined ? -1 : T.list[i].cap; }, id);
const siege = (d, c) => A.evaluate(async ([d, c]) => { const api = await window.claude.use('referee'); return api.siege({ d, c }); }, [d, c]);
/* both capitals as A's page knows them (on a busy machine the region's records can arrive after the declarations) */
await until(async () => await capOf(A, ub) >= 0 && await capOf(A, uc) >= 0, 20000);
const cb = await capOf(A, ub), cc = await capOf(A, uc);
const sB = await siege(ub, cb), sC = await siege(uc, cc);
check('the referee lays both sieges', sB.ok && sC.ok && sB.doc.st === 'on' && sC.doc.c === cc, [sB, sC]);
check('A sees its siege, the final assault a day off', await until(() => A.evaluate(id => !!G.WR2().wrSiege(G.S.uid, id), ub), 15000));
check('B is told on its home page', await until(async () => /Siege Axetere has laid siege to/.test(plain(await B.evaluate(() => G.WR2().warNotice()))), 20000), plain(await B.evaluate(() => G.WR2().warNotice())));
check('and offered to surrender', /Surrender…/.test(await box(B, ua)), await box(B, ua));
/* war, round three: the sieges on the war layer of A's map, and both wars counted in A's record */
check('the war layer shows both sieges', await until(() => A.evaluate(ids => { const T = G.WR2().territory(), D = G.WR3().wr3MapData(T); return ids.every(id => D.sieges.some(s => s.c === T.list[T.byId[id]].cap)); }, [ub, uc]), 15000));
await A.evaluate(() => { const b = document.querySelector('[data-ed="recovery-saved"]'); if (b) b.click(); });
await A.evaluate(id => G.WR3().openMapAt(id), uc);await sleep(1200);
await A.evaluate(() => { const c = document.querySelector('canvas[data-map="main"]'); if (c) c.scrollIntoView({ block: 'center' }); });await sleep(600);
await A.locator('canvas[data-map="main"]').screenshot({ path: OUT + '/war-fall-siege-map.png' }).catch(() => A.screenshot({ path: OUT + '/war-fall-siege-map.png' }).catch(() => {}));
await A.evaluate(() => G.commit(G.clone(G.S.nation)));
check('A counts both wars while they last', await until(() => A.evaluate(([b, c]) => !!(G.S.nation.wst && G.S.nation.wst[b] && G.S.nation.wst[c]), [ub, uc]), 15000), await A.evaluate(() => G.S.nation.wst));
await B.screenshot({ path: OUT + '/war-fall-siege-notice.png' }).catch(() => {});
check('a final assault before the day is up is refused', (await A.evaluate(async ([d, c]) => (await (await window.claude.use('referee')).battle({ d, c, p: 0.95, cap: 1 })), [uc, cc])).why === 'siege');

/* B surrenders */
await B.evaluate(id => { G.S.wrSurr = id; G.WR2().wrSurrender(id); }, ua);
const bRec = await B.evaluate(id => ({ surr: G.S.nation.surr && G.S.nation.surr[id], trib: G.S.nation.trib }), ua);
check('B surrenders: saved with 14 days of tribute', bRec.surr > 0 && bRec.trib && bRec.trib[0].u - bRec.trib[0].t === 14 * DAY, bRec);
check('for A the war with B is over, under a 14-day truce', await until(() => A.evaluate(id => { const w = G.WR2().warWith(id); return !w.war && w.surr === id && w.truceUntil > Date.now() + 13 * 864e5; }, ub), 20000));
check('and no final assault on B', (await A.evaluate(async ([d, c]) => (await (await window.claude.use('referee')).battle({ d, c, p: 0.95, cap: 1 })), [ub, cb])).why === 'surr');
check('A’s war report on B: they surrendered, a victory', await until(async () => { await A.evaluate(() => G.commit(G.clone(G.S.nation))); return A.evaluate(id => (G.S.nation.wrp || []).some(r => r.id === id && r.how === 'surr-them' && r.res === 'won'), ub); }, 20000), await A.evaluate(() => G.S.nation.wrp));
check('and B’s: it surrendered, a defeat', await until(async () => { await B.evaluate(() => G.commit(G.clone(G.S.nation))); return B.evaluate(id => (G.S.nation.wrp || []).some(r => r.id === id && r.how === 'surr-me' && r.res === 'lost'), ua); }, 20000), await B.evaluate(() => G.S.nation.wrp));
check('A is paid tribute from B\'s spare materials', await until(() => A.evaluate(() => Object.values(G.WR2().wrTribute(G.S.nation)).some(v => v > 0)), 15000), await A.evaluate(() => G.WR2().wrTribute(G.S.nation)));

/* C holds out: a day later, the final assault */
const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/sieges/${sC.id}?updateMask.fieldPaths=t`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { t: { integerValue: String(Date.now() - 25 * H) } } }) });
check('(a day passes)', r.status === 200, r.status);
check('A\'s page knows the capital is open to the final assault', await until(() => A.evaluate(([id, c]) => { const s = G.WR2().wrSiege(G.S.uid, id); return !!s && Date.now() - s.t > 24 * 3600000; }, [uc, cc]), 15000));
/* battles fought in the war with C (as A's attacks count them), so its veterans come home to an edict */
await A.evaluate(id => { const n = G.clone(G.S.nation); n.wst = { ...n.wst, [id]: { ...n.wst[id], a: 5, w: 3 } }; G.commit(n); }, uc);
let won = null;
for (let i = 0; i < 6 && !(won && won.win); i++) won = await A.evaluate(async ([d, c]) => (await (await window.claude.use('referee')).battle({ d, c, p: 0.95, cap: 1 })), [uc, cc]);
check('the final assault takes the capital, and C falls', won && won.win && won.fell, won);
await A.evaluate(([d, c, s, s2, t]) => { const n = G.clone(G.S.nation); n.conq = (n.conq || []).concat({ c, t, d, s, s2 }); n.log.unshift({ t: Date.now(), k: 'csack', a: d, b: 'Vesad', fx: '' }); G.commit(n); }, [uc, cc, won.s, won.s2, won.t]);
const falls = await restListAdmin('sieges');
check('the siege is marked fallen', falls.some(d => d.id === sC.id && d.fields.st.stringValue === 'fell'));
check('C leaves A\'s map, and its capital is A\'s', await until(() => A.evaluate(([id, c]) => { const T = G.WR2().territory(); return T.byId[id] === undefined && T.owner[c] === T.byId[G.S.uid] && T.spoil.get(c) === id; }, [uc, cc]), 20000));
check('the region remembers the fall', /Fallen nations Vesad fell to Axetere/.test(plain(await A.evaluate(() => G.WR2().wrFallenCard()))));
check('A’s war report on C: its capital fell, a victory', await until(async () => { await A.evaluate(() => G.commit(G.clone(G.S.nation))); return A.evaluate(id => (G.S.nation.wrp || []).some(r => r.id === id && r.how === 'fell-them' && r.res === 'won' && r.a === 5), uc); }, 20000), JSON.stringify(await A.evaluate(() => ({ me: G.S.uid, falls: G.WR2().wrFallsAt(null).map(f => ({ d: f.d, a: f.a, ft: f.ft })), wrp: G.S.nation.wrp, log: G.S.nation.log.slice(0, 8).map(l => l.k + ':' + l.t) }))));
const wars = plain(await A.evaluate(() => { const x = G.allNations().find(y => y.me); return G.WR3().wr3WarsSection(x, true); }));
check('the Wars section on A’s page lists both reports', /War reports/.test(wars) && /Conquest with Vesad Victory/.test(wars) && /Conquest with Bevton Victory/.test(wars) && /Their capital fell/.test(wars) && /They surrendered/.test(wars), wars);
await A.evaluate(() => { location.hash = '#nation/war'; });await A.waitForSelector('#wr3-wars', { timeout: 10000 }).catch(() => {});
await A.evaluate(() => { const el = document.getElementById('wr3-wars'); if (el) el.scrollIntoView({ block: 'start' }); });await sleep(400);
await A.locator('#wr3-wars').screenshot({ path: OUT + '/war-fall-wars.png' }).catch(() => {});
check('its veterans come home: the Coming Home edict lands on the desk', await until(() => A.evaluate(() => (G.syncInbox(G.S.nation, Date.now()).inbox || []).some(x => x.id === 'wr-home')), 20000), await A.evaluate(() => G.syncInbox(G.S.nation, Date.now()).inbox.map(x => x.id)));
/* the capital taken: one of fifteen edicts lands on A's desk; taking it over makes Vesad's capital a city of A that does
   not count against the cities A may found */
const cqd = await A.evaluate(() => { const d = G.syncInbox(G.S.nation, Date.now()).inbox.find(x => G.WR3().CQ_ISSUES.some(i => i.id === x.id)); return d ? d.id : null; });
check('a capital-taken edict lands on A’s desk', !!cqd, cqd);
if (cqd) {
  /* its card on the desk opens it (23 Nov 2026: it arrived at Date.now(), a new time on each draw of the desk, so the card
     asked for an edict no later draw had, and nothing opened); so does Coming Home's */
  const toDesk = () => A.evaluate(() => { G.S.openIssue = null; G.S.result = null; location.hash = '#edicts'; G.render(); });
  const openCard = async id => { await toDesk(); await until(() => A.$(`.issue-card[data-id="${id}"]`), 10000); await sleep(300); await A.click(`.issue-card[data-id="${id}"]`).catch(() => {}); return until(() => A.evaluate(id => G.S.openIssue === id, id), 10000); };
  check('Coming Home opens from its card', await openCard('wr-home'));
  const fcn = await A.evaluate(id => (G.WR2().wrFallsAt(null).find(f => f.d === id) || {}).cn || '', uc);
  check('the capital-taken edict opens from its card, naming the capital', await openCard(cqd) && await until(() => A.evaluate(cn => !!cn && (document.querySelector('.paper.edict')?.textContent || '').includes(cn) && !/the fallen capital/.test(document.querySelector('.paper.edict')?.textContent || ''), fcn), 5000), fcn);
  check('and the desk keeps it, read', await until(() => A.evaluate(id => G.S.nation.inbox.some(x => x.id === id && x.read === 1), cqd), 5000));
  await toDesk();
  const oi = await A.evaluate(id => G.WR3().CQ_ISSUES.find(i => i.id === id).o.findIndex(o => o.e.cqc), cqd);
  const before = await A.evaluate(() => ({ all: G.S.nation.cities.length, founded: G.WR3().cityFounded(G.S.nation) }));
  await A.evaluate(([id, o]) => G.answer(id, o), [cqd, oi]);
  check('taken over, the capital is a city of A, marked captured', await until(() => A.evaluate(c => (G.S.nation.cities || []).some(x => x.c === c && x.cq === 'Vesad'), cc), 10000), JSON.stringify(await A.evaluate(() => G.S.nation.cities)));
  check('and it does not count against the cities A may found', await A.evaluate(b => G.WR3().cityFounded(G.S.nation) === b.founded && G.S.nation.cities.length === b.all + 1, before));
  check('the capital’s fate is decided once', await A.evaluate(() => (G.S.nation.cqd || []).length === 1 && !G.syncInbox(G.S.nation, Date.now()).inbox.some(x => /^cq-/.test(x.id))));
  check('saved so', await until(async () => { const d = await nationDoc(ua); return (d?.rec?.cities || []).some(x => x.c === cc && x.cq === 'Vesad'); }, 15000));
  await A.evaluate(() => { location.hash = '#cities'; });await sleep(1500);
  check('the Cities page marks it Captured', /Captured/.test(await A.evaluate(() => document.querySelector('.cx-list, .cx-items, main')?.textContent || '')));
  await A.screenshot({ path: OUT + '/war-fall-captured-city.png' }).catch(() => {});
}
check('the war layer shows the ruins', await A.evaluate(c => G.WR3().wr3MapData(G.WR2().territory()).ruins.some(r => r.c === c), cc));
check('the sack is A\'s achievement', await until(() => A.evaluate(() => !!(G.S.nation.ach || {})['war-sack']), 15000));
check('the fall is logged as a capital taken, not a minister sacked (the Dispatch read "Axetere sacks its <id>")', await A.evaluate(() => G.S.nation.log.some(l => l.k === 'csack') && !G.S.nation.log.some(l => l.k === 'sack')));

/* monuments to fallen nations: the referee kept what Vesad was with its fall; a monument stands where its capital fell,
   and a click on it tells of the nation, also to a player who does not hold the hex. The First Flame is drawn here for
   Vesad by naming it the first nation for a moment (the real one is Moradara's) */
const sm = (await restListAdmin('sieges')).find(d => d.id === sC.id), mf = sm && sm.fields.m && sm.fields.m.mapValue.fields;
check('the referee kept what Vesad was with its fall', !!mf && typeof mf.pre.stringValue === 'string' && Number(mf.ct.integerValue) >= 1 && !!mf.fl.mapValue, JSON.stringify(mf || null).slice(0, 300));
const showCell = async (p, c, z = 5) => {
  await p.evaluate(() => { G.S.openIssue = null; G.S.result = null; location.hash = '#map'; });
  await until(() => p.evaluate(() => G.S.view === 'map'), 8000);
  await p.evaluate(([c, z]) => { G.MD.centerMain(c, z); G.render(); }, [c, z]);
  const cv = p.locator('canvas[data-map="main"]'); await cv.scrollIntoViewIfNeeded();
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const pos = await p.evaluate(c => { const cv = document.querySelector('canvas[data-map="main"]'), v = G.MD.viewOf('main', cv), s = G.MD.mapScale(cv, v); return { x: cv.clientWidth / 2 + (G.MAP.cx[c] - v.cx) * s, y: cv.clientHeight / 2 + (G.MAP.cy[c] - v.cy) * s }; }, c);
  return { cv, pos };
};
const monText = p => p.evaluate(() => (document.querySelector('#map-panel .mon-card') || {}).textContent || '').then(plain);
check('a monument stands on Vesad’s old capital', await until(() => A.evaluate(c => G.WR3().monSites().some(s => s.c === c), cc), 15000));
{ const { cv, pos } = await showCell(A, cc, 14); await cv.click({ position: pos }); await sleep(500);
  const t = await monText(A);
  check('A clicks it: the card tells of the nation that fell', /A monument to a fallen nation/.test(t) && /Here stood .*capital of Vesad/.test(t) && /Fell\s*\d.*to Axetere/.test(t) && /Cities\s*\d/.test(t), t);
  await cv.screenshot({ path: OUT + '/monument-map.png' }).catch(() => {});await A.locator('#map-panel').screenshot({ path: OUT + '/monument-card.png' }).catch(() => {}); }
{ const { cv, pos } = await showCell(B, cc); await cv.click({ position: pos }); await sleep(500);
  check('B, who does not hold the hex, clicks it and reads the same card', /Here stood .*capital of Vesad/.test(await monText(B)), await monText(B)); }
{ const real = await A.evaluate(id => { const M = G.WR3().MON_FIRST, was = M.id; M.id = id; return was; }, uc);
  const { cv, pos } = await showCell(A, cc, 14); await cv.click({ position: pos }); await sleep(500);
  const t = await monText(A);
  check('the First Flame: its own card for the first nation', /The First Flame · the monument to the first nation/.test(t) && /Before there were borders, treaties or wars, there was Vesad/.test(t) && await A.evaluate(() => !!document.querySelector('#map-panel .mon-card.mon-first')), t);
  await cv.screenshot({ path: OUT + '/first-flame-map.png' }).catch(() => {});await A.locator('#map-panel').screenshot({ path: OUT + '/first-flame-card.png' }).catch(() => {});
  await A.evaluate(id => { G.WR3().MON_FIRST.id = id; G.render(); }, real); }

/* C's player sees the fall, and rises again */
check('C sees the fallen screen', await until(async () => /Vesad has fallen/.test(plain(await C.evaluate(() => G.WR2().nationView()))), 20000));
/* a fallen nation stands still (29 Nov 2026): to A it gains nothing from its fall on, its name is marked Fallen where it
   links to its page, and its page tells of the fall; C's own game sends it no edicts and shows the fall screen on the
   pages where a nation would grow */
const still = await until(() => A.evaluate(id => { const W = window.EDICTUM_PROBE.WFZ(), x = W.findNation(id); if (!x || !W.wrFrozenOf(x.n)) return null; const t = Date.now(), L = t + 30 * 864e5;
  return { p0: W.popNow(x.n, t), p1: W.popNow(x.n, L), s0: W.stockNow(x.n, t).food, s1: W.stockNow(x.n, L).food, d0: W.gcDays(x.n, t), d1: W.gcDays(x.n, L), g: W.growth(x.n), tg: W.totalGrowth(x.n) }; }, uc), 20000);
check('A: Vesad stands still from its fall: people, materials, Productivity, growth', !!still && still.p0 === still.p1 && still.s0 === still.s1 && still.d0 === still.d1 && still.g === 0 && still.tg === 0, still);
check('A: while Axetere grows on', await A.evaluate(id => { const W = window.EDICTUM_PROBE.WFZ(), n = G.S.nation, t = Date.now(); return !W.wrFrozenOf(n) && W.popNow(n, t + 30 * 864e5) > W.popNow(n, t); }));
await A.evaluate(() => { const b = document.querySelector('[data-ed="recovery-saved"]'); if (b) b.click(); G.S.view = 'census'; G.render(); });
check('A: the Census marks Vesad Fallen', await until(() => A.evaluate(id => !!document.querySelector(`[data-act="visit"][data-id="${id}"][data-fl]`), uc), 15000));
check('and only Vesad', await A.evaluate(id => [...document.querySelectorAll('[data-fl]')].every(e => e.dataset.id === id), uc));
await A.locator('#board').screenshot({ path: OUT + '/war-fall-census-mark.png' }).catch(() => A.screenshot({ path: OUT + '/war-fall-census-mark.png' }).catch(() => {}));
check('drawn as a Fallen tag', await A.evaluate(id => { const e = document.querySelector(`[data-act="visit"][data-id="${id}"][data-fl]`); return !!e && getComputedStyle(e, '::after').content === '"Fallen"'; }, uc));
await A.evaluate(id => { G.S.visit = id; G.S.view = 'visit'; G.render(); }, uc);
const fallenPage = await until(async () => { const t = await A.evaluate(() => (document.querySelector('.wr-fl-visit') && document.querySelector('main, #app').textContent) || ''); return /Fallen nation/.test(t) ? plain(t) : null; }, 15000);
check('A: Vesad’s page tells of its fall', !!fallenPage && /Fallen nation\s*Vesad/.test(fallenPage) && /broke through the walls/.test(fallenPage) && /Population at the fall/.test(fallenPage) && /Nothing grows in a fallen nation/.test(fallenPage), fallenPage);
await A.screenshot({ path: OUT + '/war-fall-fallen-visit.png', fullPage: true }).catch(() => {});
await A.evaluate(() => { G.S.view = 'nation'; G.render(); });
check('C: no new edicts while fallen', await C.evaluate(() => { const W = window.EDICTUM_PROBE.WFZ(), n = G.S.nation; return W.wrFzMine(n) && W.syncInbox(n, Date.now() + 3 * 864e5).inbox.length === n.inbox.length; }));
await C.evaluate(() => { G.S.view = 'issues'; G.render(); });
check('C: the Edicts page shows the fall screen', await until(() => C.evaluate(() => !!document.querySelector('.wr-fall') && /Vesad has fallen/.test(document.querySelector('.wr-fall').textContent)), 10000));
await C.evaluate(() => { G.S.view = 'nation'; });
await C.evaluate(() => G.render());
await C.waitForSelector('.wr-fall', { timeout: 10000 });
await C.screenshot({ path: OUT + '/war-fall-fallen.png', fullPage: true }).catch(() => {});
check('with both ways to begin again', !!(await C.$('[data-act="wr-rise"][data-m="same"]')) && !!(await C.$('[data-act="wr-rise"][data-m="anew"]')));
await C.click('[data-act="wr-rise"][data-m="same"]');
await C.waitForSelector('#found-btn', { timeout: 15000 });
check('the founding page says it rises again', /Vesad rises again in/.test(plain(await C.$eval('.wr-rs', e => e.textContent).catch(() => ''))));
check('the draft keeps its name', await C.$eval('#d-name', e => e.value) === 'Vesad');
/* the old record is cleared away first (dissolve): founding waits for that, and says so */
let foundErr = '';
for (let i = 0; i < 8 && !(await C.$('.layout')); i++) {
  await C.click('#found-btn').catch(() => {});
  await C.waitForSelector('.layout', { timeout: 4000 }).catch(() => {});
  foundErr = await C.evaluate(() => G.S.foundErr || '').catch(() => '');
}
check('the nation is founded again', !!(await C.$('.layout')), foundErr);
const risen = await until(async () => { const n = await C.evaluate(() => G.S.nation); return n && n.fel ? n : null; }, 15000);
check('the new nation remembers its fall', risen && risen.fel.nm === 'Vesad' && risen.fel.bn === 'Axetere', risen && risen.fel);
check('with 3 bonus land credits and a week of peace', risen && risen.lcb >= 3 && risen.shd > Date.now() + 6 * DAY, risen && { lcb: risen.lcb, shd: risen.shd });
check('and what it earned', risen && before.ach.every(k => k in (risen.ach || {})) && JSON.stringify(risen.flag) === before.flag, { before: before.ach, after: Object.keys((risen && risen.ach) || {}) });
check('Ashes and Embers', await until(() => C.evaluate(() => !!(G.S.nation.ach || {})['war-fallen']), 15000));
check('saved so', await until(async () => { const d = await nationDoc(uc); return d?.rec?.fel?.nm === 'Vesad' && d.rec.shd > Date.now(); }, 15000));
check('A may not declare war on it this week', await until(async () => /has risen again from its fall/.test(await box(A, uc)), 20000), await box(A, uc));
await A.screenshot({ path: OUT + '/war-fall-a.png' }).catch(() => {});
check('A: risen again, Vesad grows again and loses its Fallen mark', await until(() => A.evaluate(id => { const W = window.EDICTUM_PROBE.WFZ(), x = W.findNation(id); return !!x && !W.wrFrozenOf(x.n) && !W.wrFlIds().has(id); }, uc), 15000));

/* ── the capital moves, and captured cities (24 Nov 2026) ──
   D has three cities: its capital, Brill (two buildings) and Corve (one). A takes Corve in battle and keeps it in the
   captured city's edict, and Corve leaves D's record. A's first final assault takes D's capital: D does not fall, its
   government moves to Brill, the bigger city left, and the war goes on. A second siege, of Brill, D's last city, and D
   falls with it. */
const D = await player('wr-d', { vp }); const ud = await open(D); await found(D, 'Dornia');
const dCells = await until(() => D.evaluate(() => { const T = G.WR2().territory(), di = T.byId[G.S.uid];if (di === undefined) return null;
  const cap = T.list[di].cap, out = [];for (let i = 0; i < T.owner.length && out.length < 2; i++) if (T.owner[i] === di && i !== cap && G.MAP.T[i] >= 2) out.push(i);return out.length === 2 ? out : null; }), 20000);
check('(D has land for two more cities)', !!dCells, dCells);
const [cBrill, cCorve] = dCells || [];
await D.evaluate(([b, c]) => { const n = G.clone(G.S.nation), t = Date.now() - 5 * 864e5;
  n.cities = (n.cities || []).concat({ id: 'db', c: b, nm: 'Brill', t, b: [{ k: 'farm', s: t, d: t + 1 }, { k: 'market', s: t, d: t + 1 }] }, { id: 'dc', c, nm: 'Corve', t: t + 1000, b: [{ k: 'farm', s: t, d: t + 1 }] });G.commit(n); }, dCells);
check('D has three cities', await until(async () => { const d = await nationDoc(ud); return (d?.rec?.cities || []).length === 3; }, 15000));
await A.evaluate(d => { const n = G.clone(G.S.nation), t = Date.now(); n.wars = { ...(n.wars || {}), [d]: { t, g: 'c' } }; G.commit(n); }, ud);
check('A goes to war with D, for conquest', await until(() => A.evaluate(id => G.WR2().warWith(id).war, ud), 20000));
const admin = (path, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}?${Object.keys(fields).map(k => 'updateMask.fieldPaths=' + k).join('&')}`,
  { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
/* A's army is ready for every battle here (its readiness was spent on Vesad) */
const fight = async (d, c, x = {}) => { let w = null;
  for (let i = 0; i < 6 && !(w && w.win); i++) { await admin('armies/' + ua, { r: { integerValue: '7' }, at: { integerValue: String(Date.now()) } });
    w = await A.evaluate(async ([d, c, x]) => (await (await window.claude.use('referee')).battle({ d, c, p: 0.95, ...x })), [d, c, x]); }
  return w; };
/* a hex won, saved as attack() saves it */
const takeHex = (c, w, k) => A.evaluate(([d, c, s, s2, t, k]) => { const n = G.clone(G.S.nation);n.conq = (n.conq || []).concat({ c, t, d, s, s2 });if (k) n.log.unshift({ t: Date.now(), k, a: d, b: 'Dornia', fx: '' });G.commit(n); }, [ud, c, w.s, w.s2, w.t, k || '']);
check('(the probe has the capital moves)', await A.evaluate(() => !!window.EDICTUM_PROBE.CMV));

/* a city taken in war: its fate on A's desk. Every city but a capital is besieged first (7 December 2026,
   city-sieges.test.mjs): A lays the siege, and the owner's clock has it stand at once. The referee reads the war from
   A's saved record, so the siege waits for the save (CI, 7 Dec 2026: laid 20 ms after the war, it was refused 'war') */
check('(A’s war with D is saved)', await until(async () => { const a = await nationDoc(ua); return !!a?.rec?.wars?.[ud]; }, 20000));
let cs = null;
for (let i = 0; i < 6 && !(cs && cs.ok); i++) {
  if (i) await sleep(1500);
  cs = await A.evaluate(([d, c]) => (async () => (await window.claude.use('referee')).csiege({ d, c, p: 0.5, cn: 'Corve' }))(), [ud, cCorve]);
}
check('A lays siege to Corve: half an hour, for a city of under a million', !!(cs && cs.ok && cs.doc && cs.doc.ms === 1800000), JSON.stringify(cs));
if (cs && cs.id) await admin('csieges/' + cs.id, { t: { integerValue: String(Date.now() - 31 * 60000) } });
const wc = await fight(ud, cCorve, { ct: 1 });
check('A takes Corve in battle', !!(wc && wc.win), wc);
await takeHex(cCorve, wc);
check('A holds Corve, a city of D, as land taken in war', await until(() => A.evaluate(c => { const T = G.WR2().territory(); return T.owner[c] === T.byId[G.S.uid] && T.occ[c] === 1; }, cCorve), 20000));
const ccE = await until(() => A.evaluate(c => { const v = G.syncInbox(G.S.nation, Date.now());for (const [x, C] of window.EDICTUM_PROBE.CMV().ccPairs(v)) if (C && C.c === c) return x.id;return null; }, cCorve), 20000);
check('an edict about Corve’s fate lands on A’s desk', !!ccE, ccE);
check('it names the city and the nation it was taken from', await A.evaluate(id => { const v = G.syncInbox(G.S.nation, Date.now()), x = v.inbox.find(y => y.id === id), C = window.EDICTUM_PROBE.CMV().ccCityOf(v, x);return !!C && C.nm === 'Corve' && C.fn === 'Dornia'; }, ccE));
const keepAt = await A.evaluate(id => window.EDICTUM_PROBE.CMV().CC_ISSUES.find(i => i.id === id).o.findIndex(o => o.e.ccc === 'keep'), ccE);
await A.evaluate(([id, o]) => G.answer(id, o), [ccE, keepAt]);
check('kept: Corve is a city of A, captured from Dornia', await until(() => A.evaluate(([c, d]) => (G.S.nation.cities || []).some(x => x.c === c && x.cq === 'Dornia' && x.cf === d && x.cfi === 'dc'), [cCorve, ud]), 10000), JSON.stringify(await A.evaluate(() => G.S.nation.cities)));
check('its fate decided once', await A.evaluate(id => (G.S.nation.ccd || []).includes(id + ':dc') && !window.EDICTUM_PROBE.CMV().ccOpen(G.S.nation).length, ud));
check('saved so, where it came from kept', await until(async () => { const d = await nationDoc(ua); return (d?.rec?.cities || []).some(x => x.c === cCorve && x.cf === ud); }, 15000));
check('D’s page lets Corve go, with a line in its record', await until(async () => { const d = await nationDoc(ud); return !(d?.rec?.cities || []).some(x => x.c === cCorve) && (d?.rec?.log || []).some(l => l.k === 'clost'); }, 25000),
  JSON.stringify((await nationDoc(ud))?.rec?.cities));

/* the first final assault: the government moves to Brill */
const dCap = await capOf(A, ud), sD = await siege(ud, dCap);
/* a hex beside the capital, taken first: a fall moves the capital's hex and no other (24 Dec 2026, VIT-71C8R) */
const dSide = await A.evaluate(([id, c, b]) => { const T = G.WR2().territory(), i = T.byId[id];for (let d = 0; d < 6; d++) { const nb = G.MAP.nbr[c * 6 + d];if (nb >= 0 && nb !== b && T.owner[nb] === i && G.MAP.T[nb] >= 2) return nb; } return -1; }, [ud, dCap, cBrill]);
const wSide = dSide >= 0 ? await fight(ud, dSide) : null;if (wSide && wSide.win) await takeHex(dSide, wSide);
const dLand = () => A.evaluate(id => { const T = G.WR2().territory(), i = T.byId[id], out = [];for (let c = 0; c < T.owner.length; c++) if (T.owner[c] === i) out.push(c);return out; }, ud);
check('A takes a hex beside Dornia’s capital', dSide >= 0 && await until(() => A.evaluate(c => { const T = G.WR2().territory(); return T.owner[c] === T.byId[G.S.uid]; }, dSide), 15000), { dSide, win: !!(wSide && wSide.win) });
const dBefore = await dLand();
check('A lays siege to Dornia’s capital', sD.ok && sD.doc.c === dCap, sD);
check('the siege box tells where the government would go', await until(() => A.evaluate(id => { const T = G.WR2().territory(), x = T.list[T.byId[id]];return /moves to Brill, its biggest city/.test(window.EDICTUM_PROBE.CMV().wrFallWords(T, x)); }, ud), 15000));
check('(a day passes)', (await admin('sieges/' + sD.id, { t: { integerValue: String(Date.now() - 25 * H) } })).status === 200);
await until(() => A.evaluate(([id, c]) => { const s = G.WR2().wrSiege(G.S.uid, id);return !!s && s.c === c && Date.now() - s.t > 24 * 3600000; }, [ud, dCap]), 15000);
const occ = await A.evaluate(id => window.EDICTUM_PROBE.CMV().wrOccIds(G.WR2().territory(), id), ud);
check('A’s assault names Corve as no longer Dornia’s', occ.includes('dc'), occ);
const wm = await fight(ud, dCap, { cap: 1, occ });
check('the capital falls, and the government moves to Brill', !!(wm && wm.win && wm.fell && wm.doc && wm.doc.ni === 'db' && wm.doc.nn === 'Brill' && !wm.doc.m && !wm.doc.foes), wm && wm.doc);
await takeHex(dCap, wm, 'ctake');
check('Dornia stays on A’s map, its capital on Brill’s hex', await until(() => A.evaluate(([id, c]) => { const T = G.WR2().territory(), i = T.byId[id];return i !== undefined && T.list[i].cap === c; }, [ud, cBrill]), 20000));
check('the old capital is A’s, taken in war', await until(() => A.evaluate(c => { const T = G.WR2().territory();return T.owner[c] === T.byId[G.S.uid]; }, dCap), 15000));
const dGone = await until(async () => { const L = new Set(await dLand()), g = dBefore.filter(c => c !== dCap && !L.has(c));return g.length ? null : { ok: 1 }; }, 15000);
check('the rest of Dornia’s land stays Dornia’s', dBefore.length > 5 && !!dGone, { before: dBefore.length, after: (await dLand()).length });
check('and the hex A took beside the old capital stays A’s', await A.evaluate(c => { const T = G.WR2().territory();return T.owner[c] === T.byId[G.S.uid] && T.occ[c] === 1; }, dSide));
check('and the war goes on', await A.evaluate(id => G.WR2().warWith(id).war, ud));
check('D’s page saves the move: Brill is its capital, the fall in its record', await until(async () => { const r = (await nationDoc(ud))?.rec;return r?.capital === 'Brill' && (r.log || []).some(l => l.k === 'cfled' && l.fx === 'Brill') && !(r.cities || []).some(x => x.c === dCap); }, 25000),
  JSON.stringify({ cap: (await nationDoc(ud))?.rec?.capital, log: ((await nationDoc(ud))?.rec?.log || []).slice(0, 3) }));
check('D fights on: no fallen screen', await D.evaluate(() => !G.WR2().myFall() && !!G.S.nation && G.S.nation.capital === 'Brill'));
check('the capital-taken edict for Dornia’s old capital lands on A’s desk', await until(() => A.evaluate(sid => { const v = G.syncInbox(G.S.nation, Date.now());for (const x of v.inbox) if (G.WR3().CQ_ISSUES.some(i => i.id === x.id)) { const F = G.WR3().cqFallOf(v, x);if (F && F.id === sid) return true; }return false; }, sD.id), 20000));
check('no monument: Dornia has not fallen', !(await A.evaluate(c => G.WR3().monSites().some(s => s.c === c), dCap)));
check('nor is it on the Fallen nations card', !/Dornia/.test(plain(await A.evaluate(() => G.WR2().wrFallenCard()))));

/* the second siege, of Brill, D's last city: D falls */
const sD2 = await siege(ud, cBrill);
check('the referee lays a new siege on the new capital, named for it', sD2.ok && !sD2.again && sD2.doc.c === cBrill && sD2.doc.cn === 'Brill', sD2);
check('(another day passes)', (await admin('sieges/' + sD2.id, { t: { integerValue: String(Date.now() - 25 * H) } })).status === 200);
await until(() => A.evaluate(([id, c]) => { const s = G.WR2().wrSiege(G.S.uid, id);return !!s && s.c === c && Date.now() - s.t > 24 * 3600000; }, [ud, cBrill]), 15000);
const wf = await fight(ud, cBrill, { cap: 1, occ: await A.evaluate(id => window.EDICTUM_PROBE.CMV().wrOccIds(G.WR2().territory(), id), ud) });
check('the last capital falls, and Dornia with it', !!(wf && wf.win && wf.fell && wf.doc && !wf.doc.ni && wf.doc.m), wf && wf.doc);
check('Dornia leaves A’s map', await until(() => A.evaluate(id => G.WR2().territory().byId[id] === undefined, ud), 20000));
check('D sees the fallen screen', await until(async () => /Dornia has fallen/.test(plain(await D.evaluate(() => G.WR2().nationView()))), 20000));

/* 19 Dec 2026: the region's falls came seconds after its nations, and meanwhile every nation whose capital fell stood on
   the map with its claims, cancelling the players' own (Eternia's land credits read 105 where it had 18). The falls are
   kept in the browser and read first, and the sieges listener starts before the nations' */
check('A’s browser keeps the region’s falls, Dornia’s among them', await until(() => A.evaluate(id => Object.keys(localStorage).some(k => k.startsWith('edictum.falls.') && (JSON.parse(localStorage.getItem(k)) || []).some(F => F.d === id && !F.ni)), ud), 15000));
await A.addInitScript(id => {
  const seen = window.__wfSeen = [], t0 = Date.now();
  /* and what stands behind the list of sieges: this browser's own copy first, then the server's word */
  const sg = window.__wfSieges = {}, look = () => { try { const w = window.G.WR2().WR; if (w.ready && !w.live && !sg.stored) sg.stored = Date.now() - t0; if (w.ready && w.live && !sg.server) sg.server = Date.now() - t0; } catch (e) {} if (!sg.server && Date.now() - t0 < 60000) setTimeout(look, 5); };
  look();
  const tick = () => { try { const g = window.G; if (g && g.S && g.S.world && g.S.world[id]) { const W = g.WR2(), T = W.territory(); seen.push({ stood: T.byId[id] !== undefined, ready: !!W.WR.ready }); } } catch (e) {} if (Date.now() - t0 < 30000) setTimeout(tick, 20); };
  tick();
}, ud);
await A.reload(); await ready(A);
await until(() => A.evaluate(() => !!(window.G && G.WR2().WR.ready && Object.keys(G.S.world || {}).length)), 20000); await sleep(500);
const wfSeen = await A.evaluate(() => window.__wfSeen || []);
check('A reloads: the sieges listener starts before the region’s nations', await A.evaluate(() => { const L = window.__edictum.listeners, v = typeof L === 'function' ? L() : L, at = k => (v.list.find(x => x.name === k) || {}).since; return at('war.sieges') > 0 && at('war.sieges') <= at('region.nations'); }));
check('and Dornia never stands on A’s map, not even before the sieges are in', wfSeen.length > 0 && !wfSeen.some(x => x.stood),
  JSON.stringify({ samples: wfSeen.length, beforeSieges: wfSeen.filter(x => !x.ready).length, stood: wfSeen.filter(x => x.stood).length }));
/* 31 Dec 2026: nothing in the list changed since A's last visit, which the SDK does not tell by itself: without asking for
   it, what judges who holds a city would wait the whole WR_SETTLE of 20 seconds on every visit */
const wfLive = await until(() => A.evaluate(() => { const w = G.WR2().WR; return w.live && window.__wfSieges.server ? { ...window.__wfSieges, sieges: w.docs.size, told: (window.__edictum.listeners().list.find(x => x.name === 'war.sieges') || {}).snaps } : null; }), 30000);
check('the server confirms A’s list of sieges soon after, though no siege changed', !!wfLive && (!wfLive.stored || wfLive.server - wfLive.stored < 10000), JSON.stringify(wfLive));
check('no page errors', !errors.length, errors.slice(0, 5).join(' | '));
await finish();
