// Milestone 1b from beginning to end (#811), in a real game page on the emulators, in the Forbidden Reach at 4×. Every part has a
// suite of its own (docs/ca-muster.md, "Tests"), which writes what the parts before it would have left; here nothing is written but
// by the game, so each part starts from what the one before it really left behind:
//   - an admin makes buildings and drills quick ones in the portal;
//   - two test nations of the Reach, each with the army its own page reckons today and military buildings in its capital, are
//     mustered by the portal's op: the units of the formula, in two divisions of grade V at a free base, with the buildings;
//   - one keeps its army: it moves the free base, drills its Guard at the Drill Ground that came from the city, disbands the other
//     division, founds a second base from the map, which brings its starter division, raises a building there, forms a new division
//     from the reserve and raises its readiness;
//   - the other stands its army down: its units go and their price comes back; its base and the buildings in it stay;
//   - at the end the ledger's chain holds and its units are the ones held, no more and no fewer; the Armed Forces page lists the same
//     divisions after a reload; and the real world's database has nothing of any of it.
//   npm run test:ca-part1b
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, clickPast, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerCounts, ledgerHead, ledgerVerify } from '../functions/ca-ledger.js';
import { brigadesOf, musterCfg, musterOf } from '../functions/ca-muster.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden', RIFLE = 'boltRifle', TANK = 'landship';
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

/* ── what the server holds: read only, in all of this suite ── */
const at = (path, db = FR) => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`;
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const raw = (path, db) => fetch(at(path, db), { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null)), get = (path, db) => raw(path, db).then(doc);
const list = (path, db) => fetch(at(path, db) + '?pageSize=300', { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null)).then(j => ((j && j.documents) || []).map(d => ({ id: d.name.split('/').pop(), ...doc(d) })));
const army = uid => get('caForces/' + uid), bases = async uid => (await list(`caForces/${uid}/bas`)).sort((a, b) => a.at - b.at);
const entries = async uid => (await list(`caLedger/${uid}/p`)).flatMap(p => p.e).sort((a, b) => a.n - b.n);
const saved = async uid => { const d = await raw('nations/' + uid); return d ? { army: doc(d).army, ...JSON.parse(fieldsText(d.fields) || '{}') } : null; };
const held = l => { const out = {}; for (const s of l) for (const [mk, c] of Object.entries(s.u)) { out[s.m] = out[s.m] || {}; out[s.m][mk] = (out[s.m][mk] || 0) + c; } return out; };
const unitsOf = A => held([...Object.values(A.div || {}), ...Object.values(A.rs || {}).map(s => ({ s }))].flatMap(x => x.s)), key = o => JSON.stringify(Object.entries(o).map(([m, u]) => [m, Object.entries(u).sort()]).sort());
/* the ledger and the army record of a nation: one story */
async function sound(uid) {
  const [A, H, E] = await Promise.all([army(uid), get('caLedger/' + uid), entries(uid)]), v = ledgerVerify(H, E), counts = ledgerCounts(ledgerHead(H));
  return { ok: v.ok === true && key(unitsOf(A)) === key(counts), v, held: unitsOf(A), counts };
}

/* ── the page ── */
const view = p => p.evaluate(() => G.S.view), reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = async (p, v) => { await p.evaluate(v => { location.hash = '#' + v; }, v); await until(async () => (await view(p)) === v, 15000); await sleep(200); };
const ask = (p, api, q) => p.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const stock = p => p.evaluate(() => window.EDICTUM_PROBE.caBases.stock());
const shot = async (p, name) => { await sleep(300); await p.screenshot({ path: `${OUT}/ca-part1b-${name}.png` }); };
const see = (p, sel) => p.evaluate(s => document.querySelector(s)?.scrollIntoView({ block: 'center' }), sel);
async function press(p, sel) { for (let i = 0; i < 2; i++) { const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await p.click(sel); if (await load) return true; } return false; }
/* a button that pays from the stock: pressed again when the page says the price could not be set aside just now, as a player would */
async function pay(p, sel) {
  for (let i = 1; i <= 3; i++) {
    await until(() => p.$(sel + ':not([disabled])'), 15000); await clickPast(p, sel);
    const said = await until(() => p.evaluate(() => { const X = window.EDICTUM_PROBE, A = X.caBases.CAB, D = X.caDivs.CDV; return A.busy || D.busy ? null : { m: [A.msg, X.caBld.CBB.msg, D.msg].join(' ') }; }), 30000);
    if (!said || !/could not be set aside just now/.test(said.m)) return;
    console.log(`pay: asked to try again (${i})`, sel); await sleep(1500);
  }
}
async function enter(p, nation) {
  await goTo(p, 'forbidden');
  await until(async () => { if (!(await p.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled).catch(() => true))) return true; if (await p.$('.fbr-rules [data-act="fbr-ack"]')) await p.click('.fbr-rules [data-act="fbr-ack"]', { timeout: 2000 }).catch(() => {}); return false; }, 25000, 500);
  const ok = await press(p, '.fbr-enter [data-act="fbr-enter"]'); await ready(p);
  return ok && !!(await until(async () => (await reg(p)) === FR && (await who(p)).nation === nation, 40000));
}
/* what it can store of each material, from the tester tools */
async function grant(p, res) {
  await goTo(p, 'nation'); await until(() => p.$('.fr-bar [data-act="frt-go"]'), 15000); await p.click('.fr-bar [data-act="frt-go"]');
  await until(async () => (await view(p)) === 'frtools' && !!(await p.$('#frt-food')), 15000);
  for (const r of res) await p.fill('#frt-' + r, '1500');
  await p.click('[data-act="frt-mat"]');
  return until(async () => { const s = await stock(p); return res.every(r => s[r] > 200); }, 25000);
}
/* an admin whose own test nation lives in the Reach, with the military buildings in its capital */
const MIL = { barracks: 1, staffhq: 0, drillyard: 0 };
async function tester(tag, nation) {
  const p = await player(tag), home = await open(p); await found(p, nation);
  await setClaims(home, { admin: true, dc: 'e2e-' + tag, dcn: tag }); await p.reload(); await ready(p); await until(() => p.evaluate(() => G.S.isOwner === true), 15000);
  check(`${nation}: the nation is saved`, await until(async () => !!(await raw('nations/' + home, '(default)')), 30000));
  const r = await ask(p, 'admin', { op: 'setFr', uid: home, on: true }); check(`${nation}: the Forbidden Reach role`, r.fr === true, JSON.stringify(r));
  await p.reload(); await ready(p); await until(async () => (await who(p)).role, 15000);
  return { p, home, nation };
}
/* settled where a second base has room wherever the first one ends up (sections 3 and 6), by the page's own rules: the first land is 16
   hexes, and a river, a gold deposit or the sea in it can leave none, which failed this suite at random on its first day. gap: how far
   apart bases stand, from the config. The land a hex would bring is the page's own, worked out with the nation set there for that one look */
const roomy = (p, gap) => c => p.evaluate(([c, gap]) => {
  const B = window.EDICTUM_PROBE.caBases, n = G.S.nation, now = Date.now(), { COLS, N } = G.MAP;
  G.S.nation = { ...n, loc: { r: Math.floor(c / COLS), c: c % COLS, m: n.cv } };
  try {
    const T = G.territory(), free = []; for (let x = 0; x < N; x++) if (x !== c && !B.cabSpotWhy(x, T, now)) free.push(x);
    const far = free.filter(x => B.dist(x, c) >= 2);
    return free.length > 2 && free.every(b => far.filter(x => B.dist(x, b) >= gap).length >= 2);
  } finally { G.S.nation = n; }
}, [c, gap]);
async function town(T, gap) {
  const { p } = T; check(`${T.nation}: a test nation of its own in the Reach`, await enter(p, T.nation), JSON.stringify(await who(p)));
  T.uid = (await who(p)).uid; check(`${T.nation}: the page has the config’s numbers for bases`, await until(() => p.evaluate(() => !/not ready yet/.test(window.EDICTUM_PROBE.caBases.cabLimitWhy(Date.now()))), 15000));
  await settle(p, roomy(p, gap)); await establish(p);
  await p.evaluate(({ MIL, t }) => { const n = G.clone(G.S.nation); n.cities[0].b = Object.entries(MIL).map(([k, ug]) => ({ k, s: t - 3 * 864e5, d: t - 2 * 864e5, a: 1, ...(ug ? { ug } : {}) })); G.commit(n); G.PG.saveSoon(); G.render(); }, { MIL, t: Date.now() });
  const now = () => p.evaluate(() => { const F = G.S.federation && G.S.federation[G.S.uid]; return F ? F.army : null; });
  check(`${T.nation}: its three military buildings are saved, and its army with them`, await until(async () => { const n = await saved(T.uid); return n && n.loc && n.army > 0 && ((n.cities || [])[0] || {}).b?.length === 3 && !(await p.evaluate(() => G.S.nation._dirty)); }, 45000, 400), JSON.stringify([await now(), (await saved(T.uid) || {}).army]));
}

/* ── 1. the portal's numbers, and two nations with today's army ── */
const O = await tester('owner', 'Ownerland'), A = await tester('staff', 'Staffland');
const cfg0 = await ask(O.p, 'admin', { op: 'caCfg' }), set = await ask(O.p, 'admin', { op: 'caCfgSet', base: cfg0.v, set: { 'bb.hours': [0.01, 0.02, 0.03, 0.04, 0.05], 'drill.minutes': 1 }, note: 'Quick building and drills for the e2e suite' });
check('the portal takes quick building and short drills', set && set.v === cfg0.v + 1, JSON.stringify(set).slice(0, 300));
const gap = cfg0.vals && cfg0.vals['bases.gap']; check('the config says how far apart bases stand', gap > 0, JSON.stringify(gap));
await town(O, gap); await town(A, gap);
const home = await ask(O.p, 'civic', { op: 'caBase', c: 5, k: 'camp', w: 'Marrow', pay: 'cbPart1bNo01' });
check('before Muster Day the nation has no army record and no base', !(await army(O.uid)) && !(await bases(O.uid)).length && home.code !== 'ca_off', JSON.stringify(home));

/* the referee answers what has fallen due: asked for here first, as its first answer is slow on a busy machine, and the drill's end waits for it */
const woke = await O.p.evaluate(() => window.claude.use('referee').then(a => a.caResolve()).then(r => r || {}, e => ({ err: String((e && e.message) || e) })));
check('a page may ask what has fallen due', woke.ok === true && woke.n === 0, JSON.stringify(woke));

/* ── 2. Muster Day ── */
check('the other admin goes home to the portal', await (async () => { await goTo(A.p, 'forbidden'); await until(() => A.p.$('[data-act="fbr-leave"]'), 15000); const ok = await press(A.p, '[data-act="fbr-leave"]'); await ready(A.p); return ok && !!(await until(async () => (await who(A.p)).uid === A.home, 25000)); })());
const was = await saved(O.uid), wasA = await saved(A.uid), dry = await ask(A.p, 'admin', { op: 'caMusterDry', where: 'reach' });
check('the dry run writes nothing', !(await army(O.uid)) && !(await get('caPublic/' + O.uid)), JSON.stringify(dry).slice(0, 400));
const run = await ask(A.p, 'admin', { op: 'caMuster', digest: dry.digest });
check('both nations are mustered', run.n === 2 && !(run.failed || []).length, JSON.stringify(run).slice(0, 500));
const vals = { ...cfg0.vals, ...set.vals }, want = n => musterOf(brigadesOf(n.army), musterCfg(k => vals[k]).cfg);
const fort = (await bases(O.uid))[0], A0 = await army(O.uid), M = want(was), [guard, second] = Object.entries(A0.div).sort((a, b) => a[1].n - b[1].n).map(([id, d]) => ({ id, ...d }));
check('today’s army became the formula’s units, in two divisions of grade V, the first the Guard', A0.mu.u === M.units && key(unitsOf(A0)) === key(Object.fromEntries(Object.entries(M.mix).filter(([, c]) => c).map(([m, c]) => [m, { 1: c }]))) && Object.keys(A0.div).length === 2 && guard.g === true && !second.g && [guard, second].every(d => d.rd.gr === 5 && d.b === fort.id), JSON.stringify([was.army, M.units, A0.mu, A0.div]).slice(0, 900));
check('at a free base, which has the capital’s military buildings', fort.mu === true && fort.k === 'fort' && ['barracks', 'staff', 'drill'].every(k => fort.bb[k] && fort.bb[k].lv >= 1 && fort.bb[k].mu) && fort.bb.barracks.lv === 2, JSON.stringify(fort).slice(0, 700));
check('the ledger and the army record tell one story', (await sound(O.uid)).ok, JSON.stringify(await sound(O.uid)));

/* ── 3. kept: asked on the open page, without a reload ── */
const P = O.p, dlg = p => text(p, '#csd-dlg'), total = Object.values(M.mix).reduce((a, b) => a + b, 0);
check('the open page asks at once whether to keep it', await until(async () => new RegExp(`your army became ${total} units at ${fort.nm}:`).test(await dlg(P)), 30000), await dlg(P));
await P.click('#csd-dlg [data-csd="keep"]');
check('kept, and the question is gone', await until(async () => !(await P.$('#csd-dlg')) && ((await army(O.uid)).mu.a || {}).k === 'keep', 20000));
await goTo(P, 'army');
check('the Armed Forces page has both divisions, at the base, with all their readiness', await until(async () => (await P.$$('.cay-l .cay-d')).length === 2 && new RegExp(`1st Division \\(Guard\\).*${fort.nm}, at its base`).test(await text(P, '.cay-l')) && !/Readiness is not set/.test(await text(P, '.cay-l')), 20000), (await text(P, 'main')).slice(0, 700));
await shot(P, 'mustered');

/* ── 4. the free move, from the map: its divisions and buildings go with it ── */
await goTo(P, 'map'); await until(() => P.$('canvas.map-cv[data-map="main"]'), 15000); await sleep(600);
const spot = await P.evaluate(() => { const X = window.EDICTUM_PROBE, T = G.territory(), now = Date.now(), b = X.caMuster.camMoveBase(now); if (!b) return -1; const l = []; for (let c = 0; c < G.MAP.N; c++) if (c !== b.c && !X.caMuster.camMoveWhy(b, c, T, now)) l.push(c); return l.length ? l.sort((x, y) => X.caBases.dist(x, b.c) - X.caBases.dist(y, b.c))[0] : -1; });
check('a hex of its land may take the base', spot >= 0, String(spot));
check('picked on the map', await P.evaluate(c => window.EDICTUM_PROBE.caBases.click(c), spot));
await until(() => P.$('#map-panel [data-act="cam-move"]:not([disabled])'), 15000); await clickPast(P, '#map-panel [data-act="cam-move"]');
const moved = await until(async () => { const b = (await bases(O.uid))[0]; return b.c === spot ? b : null; }, 25000);
check('Muster Day’s base has moved there, with its buildings; its divisions are at it still', !!moved && moved.id === fort.id && JSON.stringify(moved.bb) === JSON.stringify(fort.bb) && moved.mvf === fort.c && Object.values((await army(O.uid)).div).every(d => d.b === fort.id), JSON.stringify(moved).slice(0, 500));
check('and the public summary says where it is', (await get('caPublic/' + O.uid)).bases.map(b => b.hex).join() === String(spot));

/* ── 5. the Guard drills, at the Drill Ground that came from the city ── */
check('the tester tools grant the food for a drill', await grant(P, ['food']), JSON.stringify(await stock(P)));
await goTo(P, 'cities');
const card = d => `.cdv-div[data-id="${d}"]`, sec = d => text(P, card(d));
check('the Guard’s card offers a drill', await until(() => P.$(card(guard.id) + ' [data-cdv="drill"]:not([disabled])'), 30000), (await sec(guard.id)).slice(0, 900));
await see(P, card(guard.id)); await pay(P, card(guard.id) + ' [data-cdv="drill"]');
check('it drills', await until(async () => { const d = (await army(O.uid)).div[guard.id]; return d.dl && d.dl.due; }, 20000), (await sec(guard.id)).slice(0, 900));
check('meanwhile the other division is free, and the Guard is not', !(await P.$(card(guard.id) + ' [data-cdv="dis"]')) && !!(await P.$(card(second.id) + ' [data-cdv="dis"]')));
/* the other is disbanded during the drill: its units wait in the reserve, and the drill goes on */
await see(P, card(second.id)); await clickPast(P, card(second.id) + ' [data-cdv="dis"]'); await until(() => P.$(card(second.id) + ' [data-cdv="dis-go"]'), 8000); await clickPast(P, card(second.id) + ' [data-cdv="dis-go"]');
const gone = await until(async () => { const X = await army(O.uid); return !X.div[second.id] && X.rs[fort.id] ? X : null; }, 20000);
check('the 2nd Division is disbanded, and its units wait in the reserve', !!gone && key(held(gone.rs[fort.id])) === key(held(second.s)) && !!gone.div[guard.id].dl, JSON.stringify(gone && [gone.rs, gone.div]).slice(0, 700));
const drilled = await until(async () => { const d = (await army(O.uid)).div[guard.id]; return d.dl && !d.dl.due ? d : null; }, 90000);
check('the drill ends: the Guard learned something, and lost nobody', !!drilled && drilled.s.every(s => s.x > 0) && key(held(drilled.s)) === key(held(guard.s)) && drilled.g === true && drilled.rd.gr === 5, JSON.stringify(drilled).slice(0, 600));
check('the two stories are still one', (await sound(O.uid)).ok, JSON.stringify(await sound(O.uid)));

/* ── 6. a second base, founded from the map ── */
check('the tester tools grant the materials for a base', await grant(P, ['timber', 'iron', 'goods']), JSON.stringify(await stock(P)));
const lim = await P.evaluate(() => window.EDICTUM_PROBE.caBases.cabAllowed(Date.now())), price = await P.evaluate(() => window.EDICTUM_PROBE.caBases.cabPrice(1));
check('the Staff HQ that came from the city allows one of its own; Muster Day’s counts neither for that nor in the price', lim.may >= 1 && JSON.stringify(price) === JSON.stringify({ timber: 225, iron: 145, goods: 25 }), JSON.stringify([lim, price]));
await goTo(P, 'map'); await until(() => P.$('canvas.map-cv[data-map="main"]'), 15000); await sleep(600);
const site = (await P.evaluate(() => window.EDICTUM_PROBE.caBases.sites()))[0]; check('there is room for it', site >= 0, String(site));
await P.evaluate(c => window.EDICTUM_PROBE.caBases.click(c), site); await until(() => P.$('#map-panel .cab-panel [data-act="cab-found"]:not([disabled])'), 15000); await pay(P, '#map-panel .cab-panel [data-act="cab-found"]');
const camp = await until(async () => { const l = await bases(O.uid); return l.length === 2 ? l[1] : null; }, 30000);
check('founded, where it was picked', !!camp && camp.c === site && !camp.mu && camp.n === 1, JSON.stringify(camp).slice(0, 400));
const A6 = await army(O.uid), starter = Object.entries(A6.div).find(([, d]) => d.b === (camp || {}).id);
check('with its starter division, numbered after the ones there are; the Guard is as it was', !!starter && starter[1].n > 1 && (starter[1].rd || { gr: 1 }).gr === 1 && JSON.stringify(held(starter[1].s)) === JSON.stringify({ [RIFLE]: { 1: 20 }, [TANK]: { 1: 10 } }) && A6.div[guard.id].g === true, JSON.stringify(A6.div).slice(0, 900));

/* ── 7. a new division from the reserve, and its readiness ── */
await goTo(P, 'cities');
const inFort = `#cdv-sec .cdv-base[data-b="${fort.id}"]`; await until(() => P.$(`${inFort} [data-cdv="form"]:not([disabled])`), 20000); await see(P, `${inFort} [data-cdv="form"]`); await clickPast(P, `${inFort} [data-cdv="form"]`);
const kinds = (await until(async () => { const l = await P.$$(`${inFort} .cdv-take li`); return l.length ? l : null; }, 10000) || []).length;
for (let i = 0; i < kinds; i++) { await P.locator(`${inFort} .cdv-take li`).nth(i).locator('input[data-cdv="take"]').click(); await until(async () => (await P.evaluate(() => Object.values(window.EDICTUM_PROBE.caDivs.CDV.ui.take || {}).length)) === i + 1, 5000); }
await until(() => P.$(`${inFort} [data-cdv="form-go"]:not([disabled])`), 8000); await clickPast(P, `${inFort} [data-cdv="form-go"]`);
const made = await until(async () => { const X = await army(O.uid), e = Object.entries(X.div).find(([id, d]) => d.b === fort.id && id !== guard.id); return e ? { id: e[0], ...e[1], left: X.rs[fort.id] || [] } : null; }, 25000);
check('a division formed from the units of the one disbanded: all of them, a new number, grade I', !!made && made.id !== second.id && key(held([...made.s, ...made.left])) === key(held(second.s)) && !made.left.length && (!made.rd || made.rd.gr === 1) && !made.g, JSON.stringify(made).slice(0, 700));
check('the tester tools grant the materials for its readiness', await grant(P, ['timber', 'iron', 'goods'])); await goTo(P, 'cities');
await until(() => P.$(card(made.id) + ' [data-cdv="rd-up"]:not([disabled])'), 20000); await see(P, card(made.id) + ' [data-cdv="rd-up"]'); await pay(P, card(made.id) + ' [data-cdv="rd-up"]');
check('raised to readiness grade II, paid once: its base keeps the payment beside the drill’s', await until(async () => ((await army(O.uid)).div[made.id].rd || {}).gr === 2, 25000) && ((await bases(O.uid))[0].rdp || []).length === 2, (await sec(made.id)).slice(0, 700));
/* and a building at the new base, done by the resolver within the minute */
const inCamp = `#cbb-sec .cbb-base[data-id="${camp.id}"]`; await until(() => P.$(`${inCamp} [data-cbb="go"][data-k="motor"]:not([disabled])`), 20000); await see(P, `${inCamp} [data-cbb="go"][data-k="motor"]`); await clickPast(P, `${inCamp} [data-cbb="go"][data-k="motor"]`);
check('a Motor Pool goes up at the new base', await until(async () => { const b = (await bases(O.uid))[1]; return b.bb && b.bb.motor && b.bb.motor.lv === 1 && !b.bu; }, 90000), JSON.stringify((await bases(O.uid))[1]).slice(0, 500));
await shot(P, 'bases');

/* ── 8. the other nation stands its army down ── */
check('the other admin goes back to the Reach', await enter(A.p, A.nation), JSON.stringify(await who(A.p)));
const B0 = await army(A.uid), b0 = (await bases(A.uid))[0], MA = want(wasA), s0 = await stock(A.p);
check('it is asked too, at its first visit', await until(async () => /Keep your army, or stand it down\?/.test(await dlg(A.p)), 30000), await dlg(A.p));
await A.p.click('#csd-dlg [data-csd="sure"]'); await until(() => A.p.$('#csd-dlg [data-csd="down"]'), 8000); await A.p.click('#csd-dlg [data-csd="down"]');
const down = await until(async () => { const X = await army(A.uid); return X.mu.a && X.mu.a.k === 'down' ? X : null; }, 25000);
check('stood down: no unit and no division is left', !!down && down.mu.a.u === B0.mu.u && !Object.keys(down.div).length && !Object.keys(down.rs).length && key(ledgerCounts(ledgerHead(await get('caLedger/' + A.uid)))) === key({}), JSON.stringify(down).slice(0, 600));
const back = Object.entries(MA.refund), up = (x, y) => back.every(([r, v]) => y[r] - x[r] > Math.ceil(v) - 3);
check('their price is in its stock', back.length > 0 && await until(async () => up(s0, await stock(A.p)), 25000), JSON.stringify([MA.refund, s0, await stock(A.p)]));
const b1 = (await bases(A.uid))[0]; check('the base stays, with the buildings that came from its capital', b1.id === b0.id && JSON.stringify(b1.bb) === JSON.stringify(b0.bb) && b1.lv === b0.lv && !!(await army(A.uid)).mb, JSON.stringify(b1).slice(0, 500));
await goTo(A.p, 'army'); check('its Armed Forces page says it has no division', await until(async () => /You have no division yet/.test(await text(A.p, 'main')), 20000), (await text(A.p, 'main')).slice(0, 500));
check('its ledger holds', (await sound(A.uid)).ok, JSON.stringify(await sound(A.uid)));

/* ── 9. the end: one story, after a reload too, and none of it in the real world ── */
await P.reload(); await ready(P); await goTo(P, 'army');
const names = async () => (await P.$$eval('.cay-l .cay-d .cay-nm b', l => l.map(e => e.textContent))).sort().join();
const End = await army(O.uid), sum = await sound(O.uid);
check('the Armed Forces page lists its three divisions after a reload', await until(async () => (await P.$$('.cay-l .cay-d')).length === 3, 25000) && Object.keys(End.div).length === 3 && /1st Division \(Guard\)/.test(await names()), await names());
check('every unit of the muster and the starter is held, no more and no fewer', sum.ok && Object.values(sum.counts).flatMap(Object.values).reduce((a, b) => a + b, 0) === total + 30, JSON.stringify(sum));
const kindsOf = (await entries(O.uid)).map(e => e.k + (e.k === 'div' ? ':' + e.v : '')); check('the ledger has each step: the muster, the answer, the drill, the founding, the division, its grade and the building', ['build', 'base', 'div:form', 'div:disband', 'ready', 'stand', 'bld'].every(k => kindsOf.includes(k)), kindsOf.join());
const nation = await saved(O.uid); check('the nation’s capital still has its three buildings in the saved record', nation.cities[0].b.map(b => b.k).sort().join() === Object.keys(MIL).sort().join() && nation.cbe === undefined, JSON.stringify(nation.cities[0].b));
const real = await Promise.all([O, A].flatMap(T => [T.uid, T.home].flatMap(u => ['caForces/', 'caLedger/', 'caPublic/'].map(c => raw(c + u, '(default)')))));
check('the real world’s database has nothing of it', real.every(d => !d) && !(await list('caDue', '(default)')).length);
await P.setViewportSize({ width: 375, height: 812 }); await P.emulateMedia({ colorScheme: 'dark' }); await goTo(P, 'cities'); await until(() => P.$('#cdv-sec .cdv-div'), 15000); await sleep(600);
const wide = await P.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cab-sec *, #cbb-sec *, #cdv-sec *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); });
check('on a phone, in the dark, nothing of its bases and divisions is wider than the screen', !wide.length, JSON.stringify(wide)); await see(P, '#cdv-sec'); await shot(P, 'phone-dark');
await finish();
