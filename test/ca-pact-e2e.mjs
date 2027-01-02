// Pacts at war (#850; docs/ca-pacts.md), in a real game page on the emulators, in the Forbidden Reach at 4x:
//   - an ally attacked is not a war of this nation: the referee holds an attack made for it, and a war marked as joined where there
//     is nothing to join is refused and taken back out of the record;
//   - the call to arms, in the attacker's war box: the question, what joining means, cancelled and gone on with; the war begins at
//     once, with no wait and nothing against its reputation, and the ally's war says who joined it;
//   - a member at war leaves its pact at peace: the word before, the box, staying after all; and once at peace it has left;
//   - a nation at war joins one at peace, and can call that off;
//   - in a real region while ca1 is off: none of it;
//   - the question in the dark, and at a phone's width, with nothing wider than the screen.
// Every rule is test/ca-pact.test.mjs's, the page's part test/ca-pact-page.test.mjs's, the store's test/ca-pact-store.test.mjs's.
//   npm run test:ca-pact
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', ALLY = 'e2e-ally', FOE = 'e2e-foe', P1 = 'e2ePactAAAAAAAAAAAA1', P2 = 'e2ePactBBBBBBBBBBBB2';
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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'undecl.blame': 20 }, note: 'Strength and the reputation for the e2e suite' });
check('the portal takes the numbers of strength, and what such a war costs in reputation', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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
await settle(O); await establish(O);
await until(async () => (await who(O)).adm, 30000);
const mineRec = async () => { const d = await frGet('nations/' + me); return d && JSON.parse(fieldsText(d.fields) || '{}'); };
await until(async () => !!((await mineRec()) || {}).loc, 20000);
/* the rules let a save grow 1.35 times a day from the last saved figure, so that figure is raised first (as ca-base-e2e does) */
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => ((await mineRec()) || {}).pop >= pop - 0.1, 8000)) return true; } return false; };

/* -- 2. the test nation, big enough for war, and two others -- */
check('the test nation grows to 40 million people', await grow(40));
const t0 = Date.now(), slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
const army = async (uid, c, hex) => { await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
  await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(c)] } } });
  await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: hex, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' }); };
/* the two other nations, each at least six hexes from every other capital; one alike in people, one too small to be attacked */
const place = await O.evaluate(() => { const { MAP, territory } = G, l = G.S.nation.loc, cap = l.r * MAP.COLS + l.c, T = territory(), out = [];
  let ring = new Set([cap]); const seen = new Set(ring);
  for (let k = 0; k < 14 && out.length < 2; k++) { const next = new Set(); for (const c of ring) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && !seen.has(x)) { seen.add(x); next.add(x); } } ring = next;
    if (k >= 5 && (out.length === 0 || k >= 12)) for (const c of ring) if (MAP.T[c] >= 2 && T.owner[c] < 0 && [0, 1, 2, 3, 4, 5].every(d => MAP.T[MAP.nbr[c * 6 + d]] >= 2)) { out.push(c); break; } }
  return { cap, out, cols: MAP.COLS }; });
check('there is room for two other nations', place.out.length === 2, JSON.stringify(place));
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const other = async (uid, name, c, pop) => { const n = { ...rec, name, capital: name + 'holm', founded: t0 - 5 * 86400000, loc: at(c), claims: [], conq: [], log: [], wars: {}, pop, pk: pop, popAt: Date.now(), cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c, nm: name + 'holm' })) };
  for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete n[k];
  const { z: _z, ...fields } = src.fields;
  return (await fetch(root + 'nations/' + uid, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: name }, pop: { doubleValue: pop }, j: { stringValue: JSON.stringify(n) }, army: { doubleValue: 0.1 } } }) })).status === 200; };
check('two other nations stand in the Reach', await other(ALLY, 'Brask', place.out[0], 60) && await other(FOE, 'Corvin', place.out[1], 41));
/* one pact of the test nation and Brask, led by Brask, and one of Corvin alone that anyone may join. They joined now: a membership
   from before the nation was founded is not its own */
const now0 = Date.now(), pact = async (id, name, mem, acc) => { await put('alliances/' + id, { v: 1, reg: FR, name, mo: '', col: '#3A8FD1', ty: 'def', acc, t: now0, fd: mem[0], ld: mem[0], mem: Object.fromEntries(mem.map(u => [u, { t: now0 }])), npc: {}, iv: {}, rq: {}, xp: 0, tt: now0, tr: {}, dn: {}, pj: {}, log: [] });
  for (const u of mem) await put('allyOf/' + u, { v: 2, reg: FR, t: 1, s: { def: id }, w: {}, a: id }); };
await pact(P1, 'Northern Pact', [ALLY, me], 'apply'); await pact(P2, 'Southern Pact', [FOE], 'open');
/* Corvin's record has a war with Brask from the start; the one the server keeps begins later */
const t1 = Date.now(), fr0 = JSON.parse(fieldsText((await frGet('nations/' + FOE)).fields)); fr0.wars = { [ALLY]: { t: t1, g: 'b' } };
await fetch(root + 'nations/' + FOE + '?updateMask.fieldPaths=j', { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(fr0) } } }) });
/* as strong as the test nation's Home Guard, or it would be too weak to attack */
await army(FOE, 20, place.out[1]);
await O.reload(); await ready(O);
await until(() => O.evaluate(ids => ids.every(id => !!G.S.world[id]), [ALLY, FOE]), 20000);
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id);
const box = () => text(O, '.rel-card'), dlg = () => text(O, '#cas-dlg'), shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-pact-${name}.png` }); };
const casus = async id => doc(await frGet('caCasus/' + id)), mine = () => O.evaluate(() => { const C = window.EDICTUM_PROBE.caCasus.CCB; return { out: [...C.out.values()], in: [...C.in.values()], live: C.live.size }; });

const U = (f, x) => O.evaluate(f, x), al = async id => doc(await frGet('alliances/' + id)), warDoc = async (a, b) => doc(await frGet('caWars/' + [a, b].sort().join('~')));
const strike = (d, w) => O.evaluate(([d, w]) => window.claude.use('referee').then(a => a.battle({ c: 5, d, p: 0.5, h: [], ...(w ? { w } : {}) })).then(r => r, e => ({ err: String((e && e.message) || e) })), [d, w]);
/* a war the server keeps, begun by a on d, in its own document and in a's record */
const begin = async (a, an, d, dn, t) => { await put('caWars/' + [a, d].sort().join('~'), { v: 1, t, reg: FR, p: [a, d].sort().join('~'), a, an, d, dn, c: 'cbE2E' + a.slice(-4) + d.slice(-4), at: t, st: 'war', x: t + 9 * 86400000, hex: [], m: [], r: 'land', sc: 0, live: true, open: true, due: '', dt: 0 }); };

/* -- 3. an ally at war is not this nation's war -- */
check('the page has the pact of the two', await until(() => U(() => { const P = window.EDICTUM_PROBE.caPacts; return P.cptOn() && /Northern Pact/.test(JSON.stringify([...P.pacts()])); }), 25000));
await U(id => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), g: 'b', al: 'e2e-ally' } }; n.motto = 'Kept all the same'; G.commit(n); G.PG.saveSoon(); }, FOE);
check('a war marked as joined where there is nothing to join is refused, and taken back out; the rest is saved', await until(() => U(id => !(G.S.nation.wars || {})[id], FOE), 25000) && await until(async () => { const r = await mineRec(); return r.motto === 'Kept all the same' && !(r.wars || {})[FOE]; }, 25000), JSON.stringify((await mineRec()).wars));
check('a war in a record alone calls nobody to arms', (await U(() => window.EDICTUM_PROBE.caPacts.calls())).length === 0);
await begin(FOE, 'Corvin', ALLY, 'Brask', Date.now() - 1000);
await O.reload(); await ready(O); await until(() => U(ids => ids.every(id => !!G.S.world[id]), [ALLY, FOE]), 20000);
await until(() => U(() => window.EDICTUM_PROBE.caPacts.calls().length === 1), 60000);
check('Corvin attacked Brask: this nation is not at war, and is called to arms', await U(([a, f]) => { const P = window.EDICTUM_PROBE.caPacts, c = P.calls(); return !P.atWar('me', f) && !P.atWar(G.S.uid, f) && c.length === 1 && c[0].w === a && c[0].e === f && !c[0].ans; }, [ALLY, FOE]), JSON.stringify(await U(([a, f]) => ({ calls: window.EDICTUM_PROBE.caPacts.calls(), rec: (G.S.world[f] || {}).wars, rules: !!(window.EdictumLazy || {}).capactcore, why: window.EDICTUM_PROBE.caPacts.cptWhy(a, f), war: window.EDICTUM_PROBE.caPacts.atWar(a, f) }), [ALLY, FOE])));
/* the referee's first answer after a start can come too late on a busy machine; an attack it holds can be asked again */
let forIt = await strike(FOE, ALLY); if (forIt && forIt.err === 'timed out') forIt = await strike(FOE, ALLY);
check('the referee holds an attack made for the ally', forIt && forIt.ok === false && forIt.why === 'war', JSON.stringify(forIt));

/* -- 4. the call, and the question -- */
await visit(FOE);
check('the attacker’s war box has the call in it', await until(async () => /Call to arms[\s\S]*Corvin attacked your ally Brask\.[\s\S]*Join the war…/.test(await box()), 25000), await box()); await shot('.rel-card', 'call');
await O.click('.rel-card [data-cpt="ask"]');
check('it asks first, and says what joining means', await until(async () => /Join the war beside Brask\?/.test(await dlg()) && !!(await O.$('#cpt-go')), 20000) && /The war begins at once\.[\s\S]*Your divisions join no battle by themselves\.[\s\S]*It ends with your own peace, not with that of Brask\.[\s\S]*Brask is bigger than you\.[\s\S]*It does not count against your reputation\./.test(await dlg()), await dlg());
check('it asks what the war is for, and nothing stops it', (await O.$$('#cas-dlg [name="wr-goal"]')).length > 1 && !(await O.$eval('#cpt-go', b => b.disabled)), await dlg());
await shot('#cas-dlg .cas', 'question');
await U(() => document.documentElement.setAttribute('data-theme', 'dark')); await sleep(300); await shot('#cas-dlg .cas', 'question-dark'); await U(() => document.documentElement.removeAttribute('data-theme'));
await O.setViewportSize({ width: 375, height: 812 }); await sleep(400);
const wide = await U(() => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('#cas-dlg .cas, #cas-dlg .cas *')].filter(e => e.getBoundingClientRect().width > 0); return { n: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className || e.tagName)).slice(0, 5) }; });
check('at phone width nothing of it is wider than the screen', wide.n > 12 && wide.over.length === 0, JSON.stringify(wide)); await O.screenshot({ path: `${OUT}/ca-pact-phone.png` }); await O.setViewportSize({ width: 1280, height: 900 });
await O.click('#cas-close'); await sleep(500); check('cancelled: nothing is declared', !(await O.$('#cas-dlg')) && !(await U(id => (G.S.nation.wars || {})[id], FOE)));

/* -- 5. joined: a war of its own -- */
await O.click('.rel-card [data-cpt="ask"]'); await until(async () => !!(await O.$('#cpt-go')), 15000); await O.click('#cpt-go');
check('going on declares the war, with its mark, and it is saved', await until(async () => { const w = ((await mineRec()).wars || {})[FOE]; return !!w && w.al === ALLY && !(await O.$('#cas-dlg')); }, 30000), JSON.stringify((await mineRec()).wars) + await dlg());
await until(async () => (await mine()).out.some(c => c.al), 20000); const c0 = (await mine()).out.find(c => c.al), C = c0 && await casus(c0.id);
check('a public document: a war begun beside Brask, with no demand and no wait', !!C && C.al === ALLY && C.aln === 'Brask' && C.r === 'ally' && C.m.length === 0 && C.st === 'war' && C.w === C.at && !C.nd, JSON.stringify(C));
const W1 = await warDoc(me, FOE), W2 = await warDoc(FOE, ALLY); check('a war with a score and an end of its own, and Brask’s war says who joined it', !!W1 && W1.al === ALLY && W1.a === me && W1.st === 'war' && W1.x > Date.now() && !!W2.jn && !!W2.jn[me] && W2.jn[me].s === 'd', JSON.stringify([W1, W2]));
check('nothing counts against its reputation', !((doc(await frGet('caPublic/' + me)) || {}).ag > 0) && !((doc(await frGet('caPublic/' + me)) || {}).bl > 0), JSON.stringify(doc(await frGet('caPublic/' + me))));
const hit = await strike(FOE); check('its first attack waits for nothing', !!hit && hit.why !== 'wait' && hit.why !== 'war', JSON.stringify(hit));
check('the box has the war, and the call no more', await until(async () => !/Call to arms/.test(await box()) && /You joined this war beside Brask, and demand nothing\./.test(await box()), 20000) && await U(f => window.EDICTUM_PROBE.caPacts.atWar(G.S.uid, f), FOE), await box()); await shot('.rel-card', 'joined');
check('its history and the bell have it', await U(() => G.S.nation.log.some(l => l.k === 'cta')) && await until(async () => (await U(() => window.EDICTUM_PROBE.caPacts.calls().every(c => c.ans))), 10000));

/* -- 6. leaving the pact while at war -- */
await goTo(O, 'diplomacy/alliance'); await until(async () => !!(await O.$('[data-act="al-leave-ask"]')), 25000); await O.click('[data-act="al-leave-ask"]');
check('the word before: it leaves at peace', await until(async () => /You are at war, so you leave when you are at peace\. Until then you are a member\./.test(await text(O, 'main')), 15000), (await text(O, 'main')).slice(0, 900));
await O.click('[data-act="al-leave"]');
check('it is on the list, and a member still', await until(async () => { const A = await al(P1); return !!A.wt && !!A.wt[me] && A.wt[me].k === 'out' && !!A.mem[me]; }, 20000), JSON.stringify(await al(P1)));
check('the page says so, in the list and where the button was', await until(async () => /You leave at peace/.test(await text(O, 'main')) && !!(await O.$('[data-cpt="stay"]')) && /Waiting for peace/.test(await text(O, 'main')), 20000), (await text(O, 'main')).slice(0, 1500));
await sleep(400); await O.screenshot({ path: `${OUT}/ca-pact-leaving.png`, fullPage: true });
await O.click('[data-cpt="stay"]'); check('it can stay after all', await until(async () => !((await al(P1)).wt || {})[me], 20000) && await until(async () => !!(await O.$('[data-act="al-leave-ask"]')), 15000), JSON.stringify((await al(P1)).wt));
await O.click('[data-act="al-leave-ask"]'); await until(async () => !!(await O.$('[data-act="al-leave"]')), 10000); await O.click('[data-act="al-leave"]'); await until(async () => !!((await al(P1)).wt || {})[me], 20000); await sleep(2500);
/* a week without a victory passes at once: the server ends the war, and then it leaves */
const seatOf = async () => doc(await frGet('allyOf/' + me)); /* null with no seat left */
const pair = 'caWars/' + [me, FOE].sort().join('~'), w0 = doc(await frGet(pair)), over = Date.now() - 1000; check('the war is told who waits for its end', JSON.stringify(w0.wl) === JSON.stringify([me]), JSON.stringify(w0.wl));
await put(pair, { lb: over - w0.T.i, x: over, xw: 'idle' }, true); await put('caDue/' + w0.due, { at: over }, true);
check('at peace it has left, without another press', await until(async () => !(await al(P1)).mem[me], 90000) && (((await seatOf()) || {}).s || {}).def !== P1, JSON.stringify([doc(await frGet(pair)).st, (await al(P1)).wt, await seatOf()]));
check('Brask’s war goes on', (await warDoc(FOE, ALLY)).st === 'war'); check('its own history has it', await until(() => U(() => G.S.nation.log.some(l => l.k === 'alleave')), 30000), JSON.stringify(await U(() => G.S.nation.log.slice(0, 4))));

/* -- 7. joining one while at war -- */
if (await O.$('#cas-close')) await O.click('#cas-close');
await begin(me, 'Ownerland', ALLY, 'Brask', Date.now() - 5000); await O.reload(); await ready(O); await goTo(O, 'diplomacy/alliance'); await sleep(1500); if (await O.$('#cas-close')) await O.click('#cas-close');
check('another pact can be joined', await until(async () => !!(await O.$(`[data-act="dp-join"][data-id="${P2}"]`)), 30000), (await text(O, 'main')).slice(0, 1200)); await O.click(`[data-act="dp-join"][data-id="${P2}"]`);
check('at war it joins at peace: on the list, no member yet', await until(async () => { const A = await al(P2); return !!(A.wt || {})[me] && A.wt[me].k === 'in' && !A.mem[me]; }, 20000), JSON.stringify(await al(P2)));
check('the page says so', await until(async () => /Joins at peace/.test(await text(O, 'main')), 20000), (await text(O, 'main')).slice(0, 1200)); await sleep(400); await O.screenshot({ path: `${OUT}/ca-pact-joining.png`, fullPage: true });
await O.click(`[data-act="dp-cancel"][data-id="${P2}"]`); check('and can be called off', await until(async () => !((await al(P2)).wt || {})[me], 20000), JSON.stringify((await al(P2)).wt));

/* -- 8. a real region while ca1 is off -- */
const dark = await A.evaluate(async () => { const P = window.EDICTUM_PROBE.caPacts; await P.cptAsk('someone', 'else'); return { on: P.cptOn(), lone: P.cptLone('someone'), say: P.cptLeaveSay ? '' : '', dlg: !!document.querySelector('#cas-dlg'), wait: P.waiting().length, files: [...document.scripts].some(s => /\/lazy-capact/.test(s.src)) }; });
check('in a real region it is as it was: no question, nobody waits, and its page is not fetched', dark.on === false && dark.lone === false && dark.dlg === false && dark.files === false, JSON.stringify(dark));

await finish();
