// Asking for passage in secret (#927; docs/ca-passage.md), in real game pages on the emulators, in the Forbidden Reach at 4×, with two
// players who are no friends of each other. The guest has a base with two divisions, and the host's land lies in the way:
//   - the march planner says so, and opens the private room: what is asked, offered and promised; the offer leaves the stock;
//   - the host is told on the first page and in the notices, and answers in the same room; it tells an ally, which the guest never learns;
//   - with its leave the planner leads over that land, the server takes the march, and the host reads whose army it is, as it let it;
//   - the passage is over: the division that is through stays where it is, the one still on that land goes back to the last hex it may
//     stand on without a battle, and the host is paid once;
//   - neither of the two, nor anyone else, reads the other's copy or the server's own; dark, at a phone's width, nothing wider than it.
// That a real region knows nothing of it while ca1 is off is the suite ca-dark's. The rules: test/ca-ask.test.mjs; the page's:
// test/ca-ask-page.test.mjs; the planner's: test/ca-send.test.mjs.
//   npm run test:ca-ask
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', ALLY = 'e2e-ally', P1 = 'e2eAskAAAAAAAAAAAAA1', MIN = 60000, HOUR = 60 * MIN;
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

/* ── 1. two players in the Reach, and an admin in the real world who lets them in ── */
const A = await player('admin'); await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN }, note: 'Battles for the e2e suite' });
check('the portal takes the battle’s numbers', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
const O = await player('guest'), P = await player('host'); await pastBattles(O); await pastBattles(P);
async function enter(p, name, claims) {
  const uid = await open(p); await found(p, name);
  /* the new nation is saved before the page is loaded again: the role is for a player with one */
  const real = () => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/nations/${uid}`, { headers: OWNER }).then(r => r.status === 200);
  await p.evaluate(() => G.PG.saveSoon()); check(`${name} is founded and saved`, await until(real, 40000)); await setClaims(uid, { ...claims, dcn: name }); await p.reload(); await ready(p); if (claims.admin) await until(() => p.evaluate(() => G.S.isOwner === true), 15000);
  const role = await admin({ op: 'setFr', uid, on: true }); await p.reload(); await ready(p); check(`${name} has the role`, role.fr === true && await until(async () => (await who(p)).role, 30000), JSON.stringify([role, await who(p)]));
  await goTo(p, 'forbidden'); await until(async () => (await view(p)) === 'forbidden', 20000); await p.click('.fbr-rules [data-act="fbr-ack"]'); await until(async () => !(await p.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
  const went = await press(p, '.fbr-enter [data-act="fbr-enter"]'); await ready(p);
  check(`${name} is in the Reach, with a test nation of its own`, went && await until(async () => (await reg(p)) === FR, 25000) && await until(async () => (await who(p)).nation === name, 40000), JSON.stringify(await who(p)));
  return p.evaluate(() => G.S.uid);
}
const me = await enter(O, 'Ownerland', { admin: true, dc: 'e2e-owner' }), host = await enter(P, 'Peerland', { dc: 'e2e-peer' });
/* two pairs of hexes near the guest's capital (at: a hex to look from, or its own capital), each x and t two apart in a straight line,
   with every land hex round both; and a capital for each of the other two nations, away from them (land counts only within reach of its
   nation's capital). The land between is nobody's */
const spots = at => O.evaluate(at => {
  const { MAP } = G, n = G.S.nation, cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, T = G.territory(), my = T.byId[G.S.uid], nb = (c, d) => MAP.nbr[c * 6 + d], ring = c => [0, 1, 2, 3, 4, 5].map(d => nb(c, d)).filter(x => x >= 0);
  const free = c => MAP.T[c] >= 2 && (T.owner[c] < 0 || T.owner[c] === my), steps = new Map([[cap, 0]]), q = [cap], pairs = [], caps = [], taken = new Set();
  for (let i = 0; i < q.length; i++) { const k = steps.get(q[i]); if (k < 26) for (const x of ring(q[i])) if (!steps.has(x)) { steps.set(x, k + 1); q.push(x); } }
  /* far: no nearer than this to anything taken */
  const clear = (l, far) => { let s = new Set(l); for (let k = 0; k < far; k++) for (const c of [...s]) for (const x of ring(c)) s.add(x); return ![...s].some(c => taken.has(c)); };
  for (const t of q) {
    if (pairs.length === 3) break; const k = steps.get(t); if (k < 8 || k > 18) continue;
    for (let d = 0; d < 3; d++) { const z = nb(t, d), x = z >= 0 ? nb(z, d) : -1, R = ring(t); if (x < 0 || R.length < 6 || R.includes(x)) continue;
      const all = [t, x, ...R, ...ring(x)]; if (ring(x).length < 6 || !all.every(free) || !clear(all, 2)) continue;
      pairs.push({ t, x, z, R, X: ring(x) }); for (const c of all) taken.add(c); break; }
  }
  for (const c of q) { if (caps.length === 2) break; const k = steps.get(c); if (k < 10 || !free(c) || ring(c).length < 6 || ring(c).some(x => !free(x)) || !clear([c, ...ring(c)], 4)) continue; caps.push(c); taken.add(c); }
  return { cap, cols: MAP.COLS, pairs, caps };
}, at);
const roomy = S => !!S && S.pairs.length >= 1 && S.caps.length === 2;
await settle(P); await establish(P); await settle(O, async c => roomy(await spots(c))); await establish(O); await until(async () => (await who(O)).adm, 30000);
const recOf = async u => { const d = await frGet('nations/' + u); return d && JSON.parse(fieldsText(d.fields) || '{}'); };
await until(async () => !!((await recOf(me)) || {}).loc && !!((await recOf(host)) || {}).loc, 20000);
/* the rules let a save grow 1.35 times a day from the last saved figure, so that figure is raised first (as ca-pact-e2e does) */
const grow = async (p, u, pop) => { for (let i = 0; i < 5; i++) { await put('nations/' + u, { pop }, true); await p.evaluate(x => { const n = G.clone(G.S.nation); n.pop = x; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => ((await recOf(u)) || {}).pop >= pop - 0.1, 8000)) return true; } return false; };
check('both test nations grow to 40 million people', (await Promise.all([grow(O, me, 40), grow(P, host, 40)])).every(Boolean));

/* ── 2. the host's land all round the hex to go to, a base with two divisions beside it, and an ally of the host's ── */
const place = await spots(null); check('there is room for a small map and two other nations', roomy(place), JSON.stringify(place).slice(0, 400));
const X = place.pairs[0], t0 = Date.now() - MIN, nbrs = c => O.evaluate(c => [0, 1, 2, 3, 4, 5].map(d => G.MAP.nbr[c * 6 + d]), c);
/* two hexes of the guest's beyond the host's hex z: t straight on, and b beside both */
const aroundZ = await nbrs(X.z), b = aroundZ.find(c => X.R.includes(c) && !X.X.includes(c) && c !== X.x); check('and a second hex beyond that land', b !== undefined, JSON.stringify(X));
const claims = l => l.map((c, i) => ({ c, t: t0 + i })), mine = [X.t, X.x, b], theirs = X.R.filter(c => c !== b);
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), { z: _z, ...fields } = src.fields;
{ const n = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 864e5, loc: { ...rec.loc, r: Math.floor(place.caps[0] / place.cols), c: place.caps[0] % place.cols }, claims: [], conq: [], log: [], wars: {}, popAt: Date.now(), cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c: place.caps[0], nm: 'Braskholm' })) };
  for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete n[k];
  check('an ally of the host’s stands in the Reach', await fetch(root + 'nations/' + ALLY, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: n.name }, j: { stringValue: JSON.stringify(n) }, cl: { integerValue: '0' }, army: { doubleValue: 0.1 } } }) }).then(r => r.status === 200)); }
/* cap: where the nation's capital is from now on */
const lay = (p, l, cap) => p.evaluate(([l, cap, cols]) => { const n = G.clone(G.S.nation); if (cap !== undefined && cap !== null) { const was = n.loc.r * cols + n.loc.c; n.loc = { ...n.loc, r: Math.floor(cap / cols), c: cap % cols }; for (const x of n.cities || []) if (x.c === was) x.c = cap; n.claims = []; } n.claims = (n.claims || []).concat(l); G.commit(n); G.PG.saveSoon(); }, [claims(l), cap, place.cols]);
await lay(O, mine); await lay(P, theirs, place.caps[1]); const has = async (u, l) => { const r = await recOf(u); return l.every(c => ((r || {}).claims || []).some(e => e.c === c)); };
check('the claims of both are saved', await until(async () => (await has(me, mine)) && (await has(host, theirs)), 25000), JSON.stringify([((await recOf(me)) || {}).claims, ((await recOf(host)) || {}).claims]).slice(0, 400));
const now0 = Date.now(), mem = [ALLY, host];
await put('alliances/' + P1, { v: 1, reg: FR, name: 'Harbour League', mo: '', col: '#3A8FD1', ty: 'trade', acc: 'apply', t: now0, fd: ALLY, ld: ALLY, mem: Object.fromEntries(mem.map(u => [u, { t: now0 }])), npc: {}, iv: {}, rq: {}, xp: 0, tt: now0, tr: {}, dn: {}, pj: {}, log: [] });
for (const u of mem) await put('allyOf/' + u, { v: 2, reg: FR, t: 1, s: { trade: P1 }, w: {}, a: '' });
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 24 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries([1, 2].map(i => ['D' + i, { b: 'b1', n: i, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(12)] }])) });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: X.x, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Alder' });
/* something to offer, by the tester tools */
await goTo(O, 'nation'); await until(async () => !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000); await O.click('.fr-bar [data-act="frt-go"]'); await until(async () => !!(await O.$('#frt-iron')), 15000);
for (const r of ['food', 'timber', 'iron', 'oil', 'goods']) await O.fill('#frt-' + r, '400'); await O.click('[data-act="frt-mat"]');
const iron = p => p.evaluate(() => window.EDICTUM_PROBE.caOrders.stock().iron); check('the guest has iron to offer', await until(async () => (await iron(O)) >= 300, 25000), String(await iron(O)));
await Promise.all([O, P].map(async p => { await p.reload(); await ready(p); }));
const U = (f, x) => O.evaluate(f, x), W = (f, x) => P.evaluate(f, x), Q = '#cas-dlg', flat = s => String(s).replace(/\s+/g, ' ').trim();
const inner = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s), sec = () => inner(O, '#map-panel .csn'), dlg = p => inner(p, Q);
const open2 = p => p.evaluate(([a, z]) => !!G.S.world[a] && !!G.S.world[z] && window.EDICTUM_PROBE.caAsk.here() && window.EDICTUM_PROBE.caAsk.CAK.ready, p === O ? [host, ALLY] : [me, ALLY]);
check('each page has the other nation, and follows its own requests', await until(async () => (await open2(O)) && (await open2(P)), 40000));
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 15000); await until(() => U(() => !!window.EDICTUM_PROBE.caSend.mod()), 20000);
const owners = () => U(([l, ids]) => { const T = G.territory(); return l.map(c => ids.indexOf((T.list[T.owner[c]] || {}).id)).join(); }, [[X.x, X.z, X.t, b], [me, host]]);
check('the land is laid out as it was written', await until(async () => (await owners()) === '0,1,0,0', 20000), await owners());
if (process.env.ASK_DBG) { for (const p of [O, P]) console.log('DBG', JSON.stringify(await p.evaluate(([z, h, m]) => { const T = G.territory(), w = G.S.world[h] || (G.S.uid === h ? G.S.nation : null), q = T.list[T.owner[z]]; return { o: T.owner[z], id: q && q.id, nm: q && q.n.name, list: T.list.length, has: T.byId[h], me: T.byId[m], cl: w && w.claims, f: w && w.founded, up: w && w.updatedAt, land: G.MAP.T[z], now: Date.now() }; }, [X.z, host, me]))); }
const army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`)), dues = async () => ((await frGet('caDue?pageSize=100')) || { documents: [] }).documents.map(d => ({ id: d.name.split('/').pop(), ...doc(d) }));
const askOf = async u => doc(await frGet(`caForces/${u}/ask/${u === me ? host : me}`)), pair = 'caAsks/' + [me, host].sort().join('~');
const pick = async c => { await U(c => window.EDICTUM_PROBE.caSend.pick(c), c); await until(async () => !!(await O.$('#map-panel [data-csn="mv"]')), 10000); if (await O.$('#map-panel [data-csn="mv"][aria-expanded="false"]')) await O.click('#map-panel [data-csn="mv"]'); await sleep(300); };
const shot = async (p, s, n) => { await p.locator(s).first().scrollIntoViewIfNeeded(); await sleep(400); await p.locator(s).first().screenshot({ path: `${OUT}/ca-ask-${n}.png` }); };
const sendTo = async id => { await O.click(`#map-panel .csn-div[data-id="${id}"] [data-csn="send"]`); let m = null; await until(async () => { const d = (await army()).div[id]; m = d.mr ? { id: d.mr, ...(await mar(d.mr)) } : null; return !!m; }, 15000); return m; };
const solve = () => U(() => window.claude.use('referee').then(r => r.caResolve()).then(() => 1, () => 0));

/* ── 3. that land is in the way: the request ── */
await pick(X.t);
check('the planner says whose land is in the way, and offers to ask', await until(async () => /The way there crosses Peerland, and there is no way round\./.test(await sec()) && /Ask Peerland for passage…/.test(await sec()), 15000), await sec()); await shot(O, '#map-panel .csn', 'closed');
await O.click('#map-panel [data-csn="pass"]');
check('the private room opens, with the hexes of the way', await until(async () => /Private room Passage: you and Peerland/i.test(await dlg(O)) && /Your way crosses one hex of its land\./.test(await dlg(O)), 20000), await dlg(O));
await O.selectOption('#cak-n', '24'); await O.selectOption('#cak-vow', { index: 1 }); await O.fill('#cak-r-iron', '100');
check('it says what it costs and when it is paid', await until(async () => /Your offer is set aside now\. Peerland gets 90 iron once the passage has run its time\. You have it back if it refuses/.test(flat(await text(O, '#cak-sum'))), 5000), await text(O, '#cak-sum')); await shot(O, Q + ' .cas-box, ' + Q, 'form');
const had = await iron(O); await O.click('#cak-go');
check('sent: it waits for the answer', await until(async () => /You asked Peerland to let your armies over its land\. It can answer for another/.test(await dlg(O)), 20000), await dlg(O));
const R = await askOf(me), spent = had - await iron(O); check('the offer left the stock', spent > 97 && spent < 101, String(spent)); check('the request is for that one hex', R.st === 'ask' && R.s === 'u' && R.hx.join() === String(X.z) && R.n === 24 && R.r.iron === 100, JSON.stringify(R));
await O.keyboard.press('Escape'); check('the planner says it waits', await until(async () => /Peerland/.test(await sec()) && !/Ask Peerland for passage…/.test(await sec()), 8000), await sec());
check('no march may go there yet', !(await O.$('#map-panel .csn-div')));

/* ── 4. the host hears of it, tells its ally, and lets them through ── */
await goTo(P, 'nation'); check('the host’s first page says who asks', await until(async () => /Ownerland asks to cross one hex of your land\. Only the two of you know\./.test(await inner(P, '[data-cak="room"]')), 20000), await inner(P, 'main'));
check('and so do its notices', (await W(() => window.EDICTUM_PROBE.caAsk.bell().map(x => x.txt))).some(x => /^Ownerland asks to let its armies over one hex of your land\./.test(x)));
await P.click('.notice[data-cak="room"]'); check('its room has what is asked, offered and promised', await until(async () => /Ownerland asks to let its armies over your land\./.test(await dlg(P)) && /You get 90 iron once the passage has run its time/.test(await dlg(P)) && /It promises:/.test(await dlg(P)), 20000), await dlg(P)); await shot(P, Q, 'host');
await P.click(Q + ' [data-cak="tell"]'); await until(async () => !!(await P.$('[data-to]')), 8000); check('it may tell its ally, and nobody else', (await P.$$('[data-to]')).length === 1 && /Brask/.test(await dlg(P)), await dlg(P)); await P.check(`[data-to="${ALLY}"]`); await shot(P, Q, 'tell'); await P.click('#cak-go');
check('told', await until(async () => /You told Brask\. Ownerland does not know that\./.test(await dlg(P)), 20000), await dlg(P)); const tip = doc(await frGet(`caForces/${ALLY}/ask/t-${R.i}`));
check('the ally has one line: who, whom and which hexes, and no answer', !!tip && tip.s === 't' && tip.h === host && tip.o === me && tip.hx.join() === String(X.z) && tip.st === undefined && tip.r === undefined, JSON.stringify(tip)); check('the guest does not learn of that', !/"tl"|e2e-ally|Brask/.test(JSON.stringify(await askOf(me))), JSON.stringify(await askOf(me)));
await P.click(Q + ' [data-cak="yes"]'); check('let through, for 24 hours of the Reach', await until(async () => /You let the armies of Ownerland through/.test(await dlg(P)), 20000) && Math.abs((await askOf(me)).x - Date.now() - 6 * HOUR) < 2 * MIN, JSON.stringify(await askOf(me))); await shot(P, Q, 'granted'); await P.keyboard.press('Escape');
/* nobody reads what is not theirs */
const NO = `(x, e) => (/permission|insufficient|false for '(get|list)'|No matching allow/i.test((e && e.code) + ' ' + (e && e.message)) ? 'closed' : x + ': ' + (e && e.message))`, reads = (p, l) => p.evaluate(([l, no]) => { const f = (0, eval)(no); return Promise.all(l.map(x => G.S.db.doc(x).get().then(() => x + ': read', e => f(x, e)))); }, [l, NO]);
const shut = [...await reads(O, [`caForces/${host}/ask/${me}`, pair, `caForces/${ALLY}/ask/t-${R.i}`]), ...await reads(P, [`caForces/${me}/ask/${host}`, pair, `caForces/${ALLY}/ask/t-${R.i}`])]; check('each of them reads its own copy alone', shut.every(x => x === 'closed'), JSON.stringify(shut));

/* ── 5. the march goes through ── */
await pick(X.t); check('with no reload the way leads over that land, until when', await until(async () => /It passes through land open to you: Peerland until/.test(await sec()) && !!(await O.$('#map-panel .csn-div')), 20000), await sec()); await shot(O, '#map-panel .csn', 'way');
const M1 = await sendTo('D1'); check('the server takes the march, by that leave', !!M1 && M1.k === 'mv' && M1.to === X.t && M1.h.join() === [X.x, X.z, X.t].join() && M1.fr.length === 1 && M1.fr[0].u === host && M1.fr[0].gr === R.i, JSON.stringify(M1) + await sec());
/* its time put forward by ms (test/ca-send-e2e.mjs) */
const sooner = async (id, ms) => { const m = await mar(id); await put(`caForces/${me}/mar/${id}`, { at: m.at.map(x => x - ms), dep: m.dep - ms, end: m.end - ms }, true); for (const d of (await dues()).filter(d => d.x === id)) await put('caDue/' + d.id, { at: d.at - ms }, true); };
await sooner(M1.id, M1.at[1] - Date.now() + 1500); await sleep(1600); await solve();
const pas = async () => doc(await frGet(`caForces/${host}/pas/${me}`)); check('the host hears whose army is on its land', await until(async () => { const l = await pas(); return !!l && l.gr === true && l.m.join() === M1.id; }, 60000), JSON.stringify(await pas()));
check('in its notices, as it let them', await until(async () => (await W(() => window.EDICTUM_PROBE.caPassage.bell().map(x => x.txt))).some(x => /^Troops of Ownerland are passing through your land, as you let them, until \d\d:\d\d\.$/.test(x)), 20000), JSON.stringify(await W(() => window.EDICTUM_PROBE.caPassage.bell().map(x => x.txt))));
await sooner(M1.id, (await mar(M1.id)).end - Date.now() + 1000); await sleep(1200); await solve(); check('through: it stands on the hex beyond', await until(async () => (await mar(M1.id)).st === 'in', 40000), JSON.stringify(await mar(M1.id)));

/* ── 6. the passage is over while another division is on that land ── */
await pick(b); await until(async () => !!(await O.$('#map-panel .csn-div[data-id="D2"] [data-csn="send"]')), 20000); const M2 = await sendTo('D2'); check('a second division sets out over it', !!M2 && M2.h.join() === [X.x, X.z, b].join() && M2.fr[0].gr === R.i, JSON.stringify(M2) + await sec());
/* it came onto that land ten minutes after it set out, and needs an hour more to cross it: the way back is the shorter one */
const t1 = Date.now(), at = [t1 - 12 * MIN, t1 - 2 * MIN, t1 + 58 * MIN], late = (await dues()).filter(d => d.x === M2.id); await put(`caForces/${me}/mar/${M2.id}`, { at, dep: at[0], end: at[2] }, true); for (const d of late) await put('caDue/' + d.id, { at: d.k === 'arrive' ? at[2] : at[1] }, true); await solve();
const over = (await dues()).find(d => d.k === 'ask'); check('an event waits for the end of the passage', !!over, JSON.stringify(await dues())); const x = Date.now() - 500, hostIron = await iron(P); await put(pair, { x }, true); await put('caDue/' + over.id, { at: x }, true); await solve();
const back = async () => mar(M2.id); check('it turns back to the last hex it may stand on, without a battle', await until(async () => { const m = await back(); return m && m.st === 'back' && m.cb === 'pass'; }, 60000) && !((await frGet('caBattles')) || {}).documents, JSON.stringify(await back()));
check('the one that was through stays where it is', (await mar(M1.id)).st === 'in' && (await mar(M1.id)).to === X.t); check('the request is over, for both', (await askOf(me)).st === 'end' && (await askOf(host)).st === 'end' && (await askOf(me)).w === 'time', JSON.stringify([await askOf(me), await askOf(host)]));
await goTo(O, 'army'); check('the division’s card says why', await until(async () => /passage is over|passage it was to go by is over/.test(await inner(O, 'main')), 20000), (await inner(O, 'main')).slice(0, 600));
await goTo(P, 'war'); check('the host is paid once, with no reload', await until(async () => { const d = (await iron(P)) - hostIron; return d > 88 && d < 93; }, 30000), String((await iron(P)) - hostIron)); check('the guest gets nothing back', (await askOf(me)).py === undefined || !(await askOf(me)).py.length, JSON.stringify(await askOf(me)));
check('the War Room keeps what came of it', await until(async () => /Passage Between you and each of these nations\..*Ownerland.*The passage of Ownerland through your land was over .+ What it offered is in your stock\./.test(await inner(P, '#cak-sec')), 20000), await inner(P, '#cak-sec')); await shot(P, '#cak-sec', 'war-room');
await pick(X.t).catch(() => {}); await goTo(O, 'map'); await pick(b); check('that land is closed again: the planner asks anew', await until(async () => /The way there crosses Peerland/.test(await sec()), 20000), await sec());
const told = await U(([d, h, z, u, rv]) => window.claude.use('civic').then(c => c.request({ op: 'caMarch', rv, d, h, g: 'ofo', e: {}, f: { [z]: u } })).then(r => r, e => ({ err: e.message })), ['D1', [X.t, X.z, b], X.z, host, (await army()).rv]); check('and the server lets nobody through', /closed to your army/.test(told.err || ''), JSON.stringify(told));

/* ── 7. a phone, in the dark ── */
await P.emulateMedia({ colorScheme: 'dark' }); await P.setViewportSize({ width: 375, height: 812 }); await sleep(600);
const wide = s => P.evaluate(s => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll(s + ', ' + s + ' *')].filter(e => e.getBoundingClientRect().width > 1); return { seen: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).map(e => e.className || e.tagName).slice(0, 5) }; }, s);
const w1 = await wide('#cak-sec'); check('at phone width the War Room’s list is no wider than the screen', w1.seen > 5 && w1.over.length === 0, JSON.stringify(w1)); await shot(P, '#cak-sec', 'phone-list');
await P.evaluate(([u, z]) => window.EDICTUM_PROBE.caAsk.room(u, null, { hx: [z] }), [me, X.x]); await until(async () => !!(await P.$('#cak-n')), 15000); const w3 = await wide(Q); check('nor is the request', w3.seen > 20 && w3.over.length === 0, JSON.stringify(w3)); await P.screenshot({ path: `${OUT}/ca-ask-phone.png` });

await finish();
