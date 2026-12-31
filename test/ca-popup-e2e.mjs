// The battle pop-up (#834; docs/ca-battle-report.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - a division marches on an enemy's hex, and when the battle is over the pop-up opens by itself: both flags, the battle
//     being fought, no word yet of who won; Skip, then the result: the dice, one's own losses by model and mark, the
//     enemy's by branch as a range, which is all of it the page was ever sent;
//   - Details, Escape, the list on the Cities page and See the battle on the division's card, with the focus back after;
//   - reports the server writes while the page is open (put in the Reach's database here): one after the other behind
//     Next battle, not over another dialog, not while the player types, and not again after a reload;
//   - the switch for the animation, in the pop-up and in Settings; reduced motion: the last picture, and the result at once;
//     No flashing: no flash and no burst; the phone's width;
//   - and in a real region while ca1 is off: nothing followed, fetched or offered.
// What may be in a report is test/ca-report.test.mjs's; the page's words are test/ca-popup.test.mjs's.
//   npm run test:ca-popup
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', FOE = 'e2e-foe';
await clearEmulators();
const root = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/`;
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const frGet = path => fetch(root + path, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
/* a document written, whole or only the fields named */
const put = (path, o, some) => fetch(root + path + (some ? '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&') : ''), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin, who sets the battle's numbers in the portal, and their own test nation in the Reach ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
/* a second admin, who stays in the real world: a test nation's account has no console */
const A = await player('admin');
await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'loss.win': [0.2, 0.2], 'exp.battle': 1 }, note: 'Battles for the e2e suite' });
check('the portal takes the battle’s numbers', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
const role = await admin({ op: 'setFr', uid: uidO, on: true });
check('the admin gives themself the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O);
await until(async () => (await who(O)).role, 15000);
await goTo(O, 'forbidden');
await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]');
await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes them in', await press(O, '.fbr-enter [data-act="fbr-enter"]'));
await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(async () => (await reg(O)) === FR, 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const me = await O.evaluate(() => G.S.uid);
/* an enemy capital five steps from one's own (at: a hex to look from, or the nation's own capital) whose land one can march
   to: over one's own land to a hex of theirs that is not their capital. Each nation's first land is 16 hexes round its
   capital, and the sea, a mountain or another nation's land can keep the two apart, which failed this suite at random ("no
   route", 22 Dec 2026). The land is the page's own, worked out with the enemy set there for that one look */
const enemySpot = at => O.evaluate(([foe, at]) => {
  const { MAP } = G, n = G.S.nation, w = G.S.world, loc = c => ({ ...(n.loc || { m: n.cv }), r: Math.floor(c / MAP.COLS), c: c % MAP.COLS });
  const cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0);
  try {
    if (at !== null) G.S.nation = { ...n, loc: loc(at) };
    const T0 = G.territory(); let ring = new Set([cap]); const seen = new Set(ring);
    for (let k = 0; k < 5; k++) { const next = new Set(); for (const c of ring) for (const x of nbrs(c)) if (!seen.has(x)) { seen.add(x); next.add(x); } ring = next; }
    for (const c of ring) {
      if (MAP.T[c] < 2 || T0.owner[c] >= 0 || nbrs(c).length < 6 || nbrs(c).some(x => MAP.T[x] < 2)) continue;
      const e = { ...G.clone(n), name: 'Brask', loc: loc(c), claims: [], conq: [], log: [], cities: [] };
      for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete e[k];
      G.S.world = { ...w, [foe]: e };
      const T = G.territory(), my = T.byId[G.S.uid], en = T.byId[foe]; if (my === undefined || en === undefined) continue;
      const been = new Set([cap]), todo = [cap], near = new Set(nbrs(cap));
      while (todo.length) for (const y of nbrs(todo.pop())) {
        if (T.owner[y] === en && !T.isCap[y] && !near.has(y)) return { cap, best: c, cols: MAP.COLS, loc: loc(cap) };
        if (T.owner[y] === my && !been.has(y)) { been.add(y); todo.push(y); }
      }
    }
    return { cap, best: -1, cols: MAP.COLS, ring: ring.size };
  } finally { G.S.nation = n; G.S.world = w; }
}, [FOE, at]);
await settle(O, async c => (await enemySpot(c)).best >= 0); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. an enemy nation next door, a base, and three divisions of landships ── */
const place = await enemySpot(null).catch(e => ({ best: -1, err: String(e) }));
check('there is room for an enemy nation five hexes from the capital, with a way to its land', place.best >= 0, JSON.stringify(place));
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t0 = Date.now(), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 86400000, loc: at(place.best), claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: place.best, nm: 'Braskholm' })), wars: { [me]: { t: t0 - 3600000, g: 'c' } } };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
check('the enemy nation is in the Reach, at war with the test nation', wrote.status === 200, String(wrote.status));
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 }), ids = ['D1', 'D2', 'D3'];
const head = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 120 }], { now: t0, o: 'e2e' }).head;
await put('caLedger/' + me, { ...head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries(ids.map((id, i) => [id, { b: 'b1', n: i + 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(40)] }])) });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 5, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' });
/* the enemy's own division, in range of its border: four landships against forty */
await put('caLedger/' + FOE, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 4 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + FOE, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { E1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(4)] } } });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
await O.reload(); await ready(O);
check('the page follows its own marches, and the war', await until(() => O.evaluate(() => !!window.EDICTUM_PROBE.caMarches.CMR.all && window.__edictum.listeners().list.some(l => l.name === 'ca.marches') && !!(G.S.world['e2e-foe'])), 30000),
  JSON.stringify(await O.evaluate(() => ({ err: window.EDICTUM_PROBE.caMarches.CMR.err, w: Object.keys(G.S.world) }))));
/* as it is read: what is on screen, a space where a line ends */
const seen = sel => O.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const pop = () => seen('#crp-dlg'), openNow = () => O.evaluate(() => !!document.getElementById('crp-dlg')), rep = async (uid, id) => doc(await frGet(`caForces/${uid}/rep/${id}`));
const playing = () => O.evaluate(() => !!document.querySelector('#crp-dlg .crp-go')), focus = () => O.evaluate(() => { const e = document.activeElement; return e ? e.id || e.dataset.crp || e.localName : ''; });
check('the page follows its battles, and has none yet', await until(() => O.evaluate(() => { const c = window.EDICTUM_PROBE.caPopup.CRP; return !!c.seen && c.all.length === 0 && window.__edictum.listeners().list.some(l => l.name === 'ca.battles'); }), 20000));
await goTo(O, 'cities');
check('no list of battles on the Cities page either', await until(() => O.evaluate(() => !!document.getElementById('cab-sec')), 15000) && !(await O.$('#crp-lh')));

/* ── 3. a battle: the pop-up opens by itself ── */
/* the fastest route the march rules give from the base to one of the enemy's border hexes, as #826 will offer it */
const route = () => O.evaluate(foe => { const { MAP, territory } = G, T = territory(), X = window.EDICTUM_PROBE.caMarches.core(), my = T.byId[G.S.uid], en = T.byId[foe], base = window.EDICTUM_PROBE.caBases.CAB.mine[0].c;
  if (!X || en === undefined) return { why: 'no core or no enemy', en, core: !!X };
  const cfg = X.marchCfg(() => undefined), p = X.marchPace([{ m: 'landship', u: { 1: 40 } }], X.CAT, cfg), ground = c => (T.owner[c] === my ? 'o' : T.owner[c] === en ? 'e' : '');
  let best = null; for (let c = 0; c < MAP.N; c++) { if (T.owner[c] !== en || T.isCap[c]) continue;
    const r = X.marchRoute({ from: base, to: c, cols: MAP.COLS, rows: MAP.N / MAP.COLS, groundOf: ground, p, cfg, last: X.MARCH_HOLD }); if (r && X.marchDist(base, c, MAP.COLS) > 1 && (!best || r.ms < best.ms)) best = r; }
  return best || { why: 'no route', mine: T.count[my], theirs: T.count[en] }; }, FOE);
const civic = q => O.evaluate(q => window.claude.use('civic').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.code })), q);
const army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`));
/* a march's time put forward to now: its record and its due event (the Reach's clock is four times real time, not a hundred) */
const hurry = async (id, key) => { const m = await mar(id), by = m[key] - Date.now() + 500; await put('caDue/' + m.due, { at: m[key] - by }, true); await put(`caForces/${me}/mar/${id}`, { at: m.at.map(x => x - by), dep: m.dep - by, end: m.end - by, ...(key === 'hm' ? { hm: m.hm - by } : {}) }, true); };
await until(async () => !!(await route()).h, 20000);
const R = await route(), to = R.h[R.h.length - 1];
check('a route over its own land to the enemy’s border', R.g.endsWith('e'), JSON.stringify(R).slice(0, 300));
const D = 'D1', set1 = await civic({ op: 'caMarch', rv: (await army()).rv, d: D, h: R.h, g: R.g, e: { [to]: FOE } });
check('the division sets out', set1.ok === true && set1.k === 'at', JSON.stringify(set1).slice(0, 300));
await hurry(set1.id, 'end');
check('the battle is fought, and the pop-up opens by itself', await until(openNow, 90000), JSON.stringify(await mar(set1.id)).slice(0, 300));
const went = await playing(), first = await pop(), live = await text(O, '#crp-live');
await O.screenshot({ path: OUT + '/ca-popup-plays.png' });
check('it plays the battle: who meets whom, and not yet who won', went && /Your attack .*Your attack on Brask/i.test(first) && /Ownerland 1st Division/.test(first) && /Brask 1st Division/.test(first) && !(await O.$('#crp-t-res')) && !live, JSON.stringify([went, first.slice(0, 400), live]));
check('and no notice gives the end away', !(await O.evaluate(() => /Your division took a hex/.test(document.body.innerText))));
const dlg = await O.evaluate(() => { const o = document.querySelector('#crp-dlg [role="dialog"]'), h = document.getElementById(o.getAttribute('aria-labelledby')); return { modal: o.getAttribute('aria-modal'), h: h && h.textContent, focus: o.contains(document.activeElement), flags: document.querySelectorAll('#crp-dlg .crp-vs .crp-flag svg[role="img"]').length, units: document.querySelectorAll('#crp-dlg .crp-u .crp-mv').length, ca: document.getElementById('crp-dlg').dataset.ca }; });
check('a dialog with a name, the focus in it, two flags and both sides’ units', dlg.modal === 'true' && dlg.h === 'Your attack on Brask' && dlg.focus && dlg.flags === 2 && dlg.units >= 6 && dlg.ca === 'ca1', JSON.stringify(dlg));
await O.click('#crp-dlg [data-crp="skip"]');
check('Skip ends it, and the result is there', await until(async () => !(await playing()) && !!(await O.$('#crp-t-res[aria-selected="true"]')), 5000) && (await focus()) === 'crp-t-res', await focus());
const m1 = await mar(set1.id), r1 = await rep(me, m1.bt), his1 = await rep(FOE, m1.bt), t1 = await pop();
await O.screenshot({ path: OUT + '/ca-popup-result.png' });
check('as the server has it: won or lost, the chance and the dice', !!r1 && r1.s === 'a' && r1.w === m1.w && new RegExp(`${r1.w ? 'Victory' : 'Defeat'}\\. `).test(t1) && t1.includes(`Your chance was ${r1.p}%`) && t1.includes(`The dice showed ${r1.q}.`) && r1.p === Math.round(m1.p * 100), JSON.stringify([r1, m1.p, t1.slice(0, 700)]).slice(0, 1500));
const u1 = r1.me.u[0];
check('its own losses by model and mark, its soldiers, its experience and the readiness left', u1.c === 40 && u1.l === m1.lu && new RegExp(`Landship Mk 1 ${u1.l ? `lost ${u1.l} of 40` : 'none of 40 lost'}`).test(t1) && t1.includes(`${r1.me.k.toLocaleString('en-US')} killed, ${r1.me.w.toLocaleString('en-US')} wounded`) && r1.me.k === m1.lk && r1.me.w === m1.lw && /Readiness left 2 of 3 points/.test(t1), t1.slice(0, 1200));
check('the enemy’s by branch, as a range', /Brask’s losses Tanks (None lost|\d+ to \d+ lost)/.test(t1) && JSON.stringify(Object.keys(r1.him.u[0]).sort()) === '["b","hi","lo","m"]', JSON.stringify(r1.him));
check('the enemy, who defended, has a report of its own', !!his1 && his1.s === 'd' && his1.w === !r1.w && his1.o === me && his1.me.u[0].c === 4 && JSON.stringify(his1.him).indexOf('"c"') < 0, JSON.stringify(his1).slice(0, 600));
await O.click('#crp-t-det');
check('Details: what counted, what was seen of the enemy, where and when', await until(async () => /What counted for you .*What you saw of Brask Its 1st Division, armoured: Landship\. .*Where and when/.test(await pop()) && (await O.$eval('#crp-p-res', e => e.hidden)), 5000), (await pop()).slice(0, 900));
await O.keyboard.press('ArrowLeft');
check('the arrow keys go between the two tabs', await O.evaluate(() => document.activeElement.id === 'crp-t-res' && document.getElementById('crp-p-det').hidden));
await O.keyboard.press('Escape');
check('Escape closes it', await until(async () => !(await openNow()), 3000));
check('the battle is in the list on the Cities page', await until(async () => new RegExp(`Your last battles.*${r1.w ? 'Won' : 'Lost'}: `).test(await text(O, '#cab-sec')), 15000), (await text(O, '#cab-sec')).slice(-500));
const btn = `.crp-list [data-crp="see"][data-id="${m1.bt}"]`;
await O.click(btn);
check('See the battle opens it again', await until(openNow, 10000) && /Your attack on Brask/.test(await pop()));
await O.click('#crp-dlg [data-crp="skip"]'); await O.click('#crp-dlg .crp-ft [data-crp="close"]');
check('closed, the focus is back on its button', await until(async () => !(await openNow()) && (await O.evaluate(s => document.activeElement === document.querySelector(s), btn)), 5000), await focus());
if (m1.st !== 'home') check('and from the division’s card', !!(await O.$(`.cdv-div[data-id="${D}"] [data-crp="see"]`)), (await text(O, `.cdv-div[data-id="${D}"]`)).slice(0, 500));

/* ── 4. battles the server writes while the page is open ── */
const make = (id, o = {}) => put(`caForces/${me}/rep/${id}`, { ...r1, at: Date.now(), t: Date.now() + 1000, ...o });
const def = { s: 'd', w: false, p: 60, q: 20, ls: 'base', bs: 'Fort Secret', g: { terrain: 'hills', forest: true }, me: { d: 'D2', n: 2, ty: 'infantry', u: [{ i: 0, m: 'boltRifle', mk: 2, c: 300, l: 61 }], k: 20, w: 41, xg: 0.31, dug: true, rd: { p: 1, m: 3 }, f: { fx: 0.4, te: 0.2, mu: -1 } }, him: { n: 4, ty: 'mixed', u: [{ b: 'infantry', m: ['subMachineGun'], lo: 25, hi: 49 }, { b: 'tanks', m: ['cavalryTank'], lo: 1, hi: 4 }] } };
await O.evaluate(() => { const d = document.createElement('div'); d.id = 'e2e-other'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); });
await make('e2e-b', def); await sleep(1500); await make('e2e-c', { k: 'storm', ls: '', bs: 'Fort Brask', w: true, p: 80, q: 12 });
check('two more battles wait while another dialog is open', await until(() => O.evaluate(() => window.EDICTUM_PROBE.caPopup.CRP.queue.length === 2), 15000) && (await sleep(2500), !(await openNow())), JSON.stringify(await O.evaluate(() => window.EDICTUM_PROBE.caPopup.CRP.queue)));
await O.evaluate(() => { document.getElementById('e2e-other').remove(); window.EDICTUM_PROBE.caPopup.CRP.typed = Date.now() + 2000; });
await sleep(2500);
check('and while the player types', !(await openNow()));
/* two against one nation are one pop-up (#861): the latest in full, the other in its list */
check('then one pop-up opens for both: the latest, with the other in its list', await until(async () => (await openNow()) && /The storm of Fort Brask/.test(await pop()), 15000), await pop());
await O.click('#crp-dlg [data-crp="skip"]');
check('how the two went together, and nothing left behind them', await until(async () => /2 battles against Brask 1 won, 1 lost\./.test(await pop()) && !(await O.$('#crp-dlg [data-crp="next"]')) && (await O.$$('#crp-dlg [data-crp="pick"]')).length === 1, 5000), await pop());
check('it says so above the result, and leads to the list', /One of 2 battles against Brask: 1 won, 1 lost\. See them all/.test(await pop())); await O.click('#crp-dlg [data-crp="all"]');
check('which has the focus, in sight', await O.evaluate(() => { const h = document.getElementById('crp-g-h'), r = h.getBoundingClientRect(); return document.activeElement === h && r.top >= 0 && r.bottom < innerHeight; })); await O.screenshot({ path: OUT + '/ca-popup-group.png' });
await O.click('#crp-dlg [data-crp="pick"]'); check('the other one, chosen there', await until(async () => /Brask attacks you/.test(await pop()), 5000), await pop());
if (await O.$('#crp-dlg [data-crp="skip"]')) await O.click('#crp-dlg [data-crp="skip"]');
const t2 = await pop();
check('a defence lost, told from this side', /Defeat\. Brask’s 4th Division beat your 2nd Division, and Fort Secret is under siege\./.test(t2) && /Their chance was 60%/.test(t2) && /Infantry 25 to 49 lost Tanks 1 to 4 lost/.test(t2), t2.slice(0, 900));
await O.screenshot({ path: OUT + '/ca-popup-defence.png' });
await O.uncheck('#crp-dlg [data-crp="anim"]');
await O.click('#crp-dlg [data-crp="pick"]');
check('back to the latest, with the animation turned off: its last picture and the result at once', await until(async () => /The storm of Fort Brask/.test(await pop()), 5000) && !(await playing()) && /Victory\. Your 1st Division led the final storm, and Fort Brask has fallen\./.test(await pop()), (await pop()).slice(0, 500));
await O.screenshot({ path: OUT + '/ca-popup-storm.png' });
await O.click('#crp-dlg [data-crp="map"]');
check('Show on the map closes it and goes there', await until(async () => !(await openNow()) && (await view(O)) === 'map' && (await O.evaluate(() => G.S.mapCell)) === to, 10000), String(await O.evaluate(() => G.S.mapCell)));
await goTo(O, 'settings');
check('Settings has the same switch, off', await until(() => O.evaluate(() => { const b = document.getElementById('ax-crp'); return !!b && !b.checked && !!b.closest('[data-ca="ca1"]'); }), 15000));
await O.evaluate(() => { const b = document.getElementById('ax-crp'); b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); });
check('turned on again there', await O.evaluate(() => window.EDICTUM_PROBE.caPopup.CRP.anim() === true));
await O.reload(); await ready(O);
check('after a reload the known battles open nothing', await until(() => O.evaluate(() => { const c = window.EDICTUM_PROBE.caPopup.CRP; return !!c.seen && c.all.length === 3; }), 20000) && (await sleep(3000), !(await openNow())));

/* ── 5. less motion, no flashing, a phone ── */
await O.emulateMedia({ reducedMotion: 'reduce' });
await make('e2e-d', def);
check('reduced motion: a still picture, and the result at once', await until(openNow, 20000) && !(await playing()) && !!(await O.$('#crp-t-res')) && !(await O.$('#crp-dlg [data-crp="again"], #crp-dlg [data-crp="anim"]')) && (await O.evaluate(() => document.querySelector('#crp-dlg .crp-st').getAnimations({ subtree: true }).filter(a => a.playState === 'running').length)) === 0);
await O.keyboard.press('Escape'); await O.emulateMedia({ reducedMotion: 'no-preference' });
await O.setViewportSize({ width: 375, height: 812 });
await O.evaluate(() => { const c = window.EDICTUM_PROBE.caPopup.CRP; c.quiet = () => true; });
await make('e2e-e', { ...def, sea: true, him: { ...def.him, gone: true } });
check('no flashing: it plays without a flash, a burst or a tracer', await until(openNow, 20000) && await playing() && await O.evaluate(() => [...document.querySelectorAll('#crp-dlg :is(.crp-fl,.crp-bu,.crp-tr)')].every(e => getComputedStyle(e).display === 'none')));
check('left alone, it ends by itself', await until(async () => !(await playing()) && !!(await O.$('#crp-t-res')), 9000) && /Defeat\. Fort Secret is besieged/.test(await text(O, '#crp-live')), await text(O, '#crp-live'));
const wide = await O.evaluate(() => { const W = document.documentElement.clientWidth, L = [...document.querySelectorAll('#crp-dlg *')].filter(e => !e.closest('.crp-st') && e.getBoundingClientRect().width > 0); return { n: L.length, over: L.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5), box: document.querySelector('#crp-dlg .crp').scrollWidth - document.querySelector('#crp-dlg .crp').clientWidth }; });
check('at phone width nothing of it is wider than the screen', wide.n > 30 && !wide.over.length && wide.box <= 0, JSON.stringify(wide));
await O.screenshot({ path: OUT + '/ca-popup-phone.png' });
await O.click('#crp-dlg .crp-x');
check('the cross closes it', await until(async () => !(await openNow()), 3000));

/* ── 6. a real region, while ca1 is off ── */
await found(A, 'Realland');
const dark = await A.evaluate(() => { const L = window.__edictum.listeners().list.map(l => l.name), P = window.EDICTUM_PROBE; return { ca: P.ca.caHere('ca1'), key: P.caPopup.CRP.key, on: L.includes('ca.battles'), file: [...document.scripts].some(s => /lazy-careport|careport\.js/.test(s.src)) }; });
check('a real region follows and fetches none of it', !dark.ca && !dark.key && !dark.on && !dark.file, JSON.stringify(dark));
await goTo(A, 'settings');
check('and its Settings do not name it', await until(() => A.evaluate(() => !!document.getElementById('set-ax-motion')), 15000) && !(await A.$('#ax-crp')));

await finish();
