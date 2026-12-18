// The ship-dark gate in the browser (docs/forbidden-reach.md › The ship-dark gate; part 0, PR 2), on the emulators: a
// nation of a real region, with no switch document, walks every page of its menu, and nothing of Operation Citadel Ares,
// Pax Aeterna or Doctrina Imperii shows or happens: no element marked data-ca, no field of CA_FIELDS in its record (in
// this browser or on the server), no op of CA_OPS sent. Every part is dark in all 27 real regions and on in the Forbidden
// Reach. One switch turned on in regionStatus/_ca reaches the open page at once, with the regions' status, and turns on
// that part only; turned off, it is dark again. The admin portal lists the switches. Then the Pax switches (#931): with
// Pax's four parts on and every Pax switch off, the nation walks every page again and nothing of Pax shows, is offered or
// is sent (no marker, map hook, edict, honour, field, op or document; computer nations never take a Pax edict); one Pax
// switch turns its own feature on. A self-test adds a deliberately ungated marker, field, op, Pax marker and Pax map layer
// and hook, and each check must catch its own.
//   npm run test:ca-dark
import { player, open, ready, found, until, check, finish, text, clearEmulators, sleep, setClaims, localNation, fieldsText, OUT, FS_HOST, FN_HOST, PROJECT } from './lib.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const REAL = DATA.regions.map(R => R.id);
await clearEmulators();
const P = await player('dark'), O = await player('owner');
/* every op the page sends to a callable, read from the requests themselves */
const sent = [];
for (const p of [P, O]) p.on('request', r => {
  if (r.method() !== 'POST' || !/\/europe-west1\/(civic|accounts|adminConsole|referee)$/.test(r.url())) return;
  try { const b = JSON.parse(r.postData() || '{}'); sent.push(String(b && b.data && b.data.op || '')); } catch (e) { sent.push('?'); }
});
const uid = await open(P); await found(P, 'Darkland');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => !!(G.S && G.S.isOwner && G.S.nation)), 15000);

/* the three checks, each against a registry (the page's own, or a wider one for the self-test) */
const reg = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca; return { ops: Object.values(C.CA_OPS).flat(), fields: Object.values(C.CA_FIELDS).flat(), parts: Object.keys(C.CA_PARTS) }; });
const markLeaks = p => p.evaluate(() => [...document.querySelectorAll('[data-ca]')].filter(el => !window.EDICTUM_PROBE.ca.caHere(el.getAttribute('data-ca'))).map(el => el.getAttribute('data-ca') + ':' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')));
const fieldLeaks = (rec, fields) => rec ? Object.keys(rec).filter(k => fields.includes(k)) : [];
const opLeaks = ops => sent.filter(op => ops.includes(op));
/* the nation's record as the server keeps it: the shared half (nations/) and the private half (nationx/), read past the rules */
const admGet = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: 'Bearer owner' } }).then(r => r.status === 200 ? r.json() : null);
async function savedRec(id) {
  const [a, b] = await Promise.all([admGet('nations/' + id), admGet('nationx/' + id)]);
  const sh = a && a.fields ? JSON.parse(fieldsText(a.fields) || 'null') : null, ex = b && b.fields && b.fields.j ? JSON.parse(b.fields.j.stringValue) : null;
  return sh ? Object.assign({}, ex || {}, sh) : null;
}
const R = await reg(P);
/* registered so far: ca1's resolver op (functions/ca-resolver.js, #792) and its op that founds a military base
   (functions/ca-bases.js, #797), which this page never sends in a real region */
check('the page has the registry: 14 parts, the resolver’s and the bases’ ops, and the bases’ one field (the price set aside)', R.parts.length === 14 && R.ops.join() === 'caResolve,caBase' && R.fields.join() === 'cbe', JSON.stringify(R));

/* ── 1. every part, every region, with no switch document ── */
const grid = await P.evaluate(regs => { const C = window.EDICTUM_PROBE.ca, K = Object.keys(C.CA_PARTS);
  return { real: regs.flatMap(r => K.filter(k => C.caOn(r, k)).map(k => r + ':' + k)), reach: K.filter(k => !C.caOn('forbidden', k)), mine: K.filter(k => C.caHere(k)) }; }, REAL);
check('every part is dark in all 27 real regions', REAL.length === 27 && grid.real.length === 0, grid.real.join());
check('and on in the Forbidden Reach', grid.reach.length === 0, grid.reach.join());
check('and dark for this nation', grid.mine.length === 0 && REAL.includes(await P.evaluate(() => G.S.nation.reg)), grid.mine.join());

/* ── 2. every page of the menu, with nothing of the update on it ── */
const pages = await P.$$eval('.nav [data-act="go"][data-v]', l => [...new Set(l.map(b => b.dataset.v))]);
const seen = [], leaked = [];
for (const v of pages) {
  await P.evaluate(v => { const b = document.querySelector(`.nav [data-act="go"][data-v="${v}"]`); if (b) b.click(); }, v);
  await sleep(350);
  seen.push(await P.evaluate(() => G.S.view));
  for (const m of await markLeaks(P)) leaked.push(v + ' ' + m);
}
check('the nation walked every page of its menu', pages.length >= 10 && new Set(seen).size >= 10, `${pages.length} pages: ${pages.join(', ')}`);
check('and no page shows an element of the update', leaked.length === 0, leaked.join('; '));
/* the Citadel Ares numbers (#785; game/parts/js/2026-12-12-ca-config.js): a real region follows and reads none of them */
const cfgRead = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.caCfg.CACFG; return { reads: C.reads, on: Object.keys(C.off), err: C.err }; });
const cfg0 = await cfgRead(P);
check('and no page read or followed a Citadel Ares number', cfg0.reads === 0 && cfg0.on.length === 0, JSON.stringify(cfg0));
/* military bases (#797; game/parts/js/2026-12-18-ca-bases.js): a real region follows none, draws none, offers none */
const basesRead = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBases; return { reads: B.CAB.reads, on: B.CAB.off.length, mine: B.CAB.mine, drawn: B.drawn(), sec: !!document.getElementById('cab-sec') }; });
const bas0 = await basesRead(P);
check('nor followed or drew a military base', bas0.reads === 0 && bas0.on === 0 && bas0.mine === null && bas0.drawn === 0 && !bas0.sec, JSON.stringify(bas0));
/* the battle formula (#788; game/parts/js/2026-12-13-ca-battle.js): a real region never fetches it */
const battleRead = p => p.evaluate(() => ({ mod: !!window.EDICTUM_PROBE.caBattle.caBattle(), file: [...document.scripts].some(s => /\/lazy-cabattle\./.test(s.src)), fetched: !!(window.EdictumLazy && window.EdictumLazy.cabattle) }));
const bat0 = await battleRead(P);
check('nor fetched the battle formula, which it cannot ask for here', !bat0.mod && !bat0.file && !bat0.fetched, JSON.stringify(bat0));
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="nation"]'); if (b) b.click(); });
await sleep(2500); /* the last save goes (the test's save gap is 1.5 s); a cold emulator may take longer to keep it */
await until(async () => !!(await savedRec(uid)), 15000);
const local = await localNation(P), saved = await savedRec(uid);
check('no field of the update is in the nation’s record, in this browser or on the server', !!saved && fieldLeaks(local, R.fields).length === 0 && fieldLeaks(saved, R.fields).length === 0,
  `${Object.keys(local || {}).length} keys here, ${Object.keys(saved || {}).length} saved`);
check('no op of the update was sent', sent.length > 0 && opLeaks(R.ops).length === 0, `${sent.length} calls: ${[...new Set(sent)].join(', ')}`);

/* ── 3. the admin portal lists the switches, all off ── */
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('Admin › Forbidden Reach lists the switches, all off in the real regions', await until(async () => /All of them are off in the real regions/.test(await text(O, '#ca-adm-sum'))
  && (await O.$$('.ca-adm-t tr[data-ca-part]')).length === 14, 15000), await text(O, '.ca-adm'));
check('with nothing to press', !(await O.$('.ca-adm button')));
check('and the admin’s pages show nothing of the update either', (await markLeaks(O)).length === 0, (await markLeaks(O)).join());

/* ── 4. one switch, turned on and off under the open pages ── */
const swDoc = 'regionStatus/_ca', url = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${swDoc}`;
const turn = parts => fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { parts: { mapValue: { fields: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { booleanValue: v }])) } }, t: { integerValue: String(Date.now()) } } }) }).then(r => r.status);
const here = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca; return Object.keys(C.CA_PARTS).filter(k => C.caHere(k)); });
check('the server turns on Citadel Ares 2 (ca2)', (await turn({ ca2: true })) === 200);
check('the open page hears it with the regions’ status, and only ca2 is on', (await until(async () => (await here(P)).join() === 'ca2', 15000)) && true, (await here(P)).join());
check('in every real region', await P.evaluate(regs => regs.every(r => window.EDICTUM_PROBE.ca.caOn(r, 'ca2') && !window.EDICTUM_PROBE.ca.caOn(r, 'ca3')), REAL));
check('the admin’s list says so', await until(async () => /On in the real regions: 1 of 14/.test(await text(O, '#ca-adm-sum')) && /On/.test(await text(O, '.ca-adm-t tr[data-ca-part="ca2"]')), 15000), await text(O, '#ca-adm-sum'));
await O.locator('.ca-adm').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-dark-switches.png' });
check('a value other than true is off', (await turn({ ca2: false, ca3: true })) === 200 && (await until(async () => (await here(P)).join() === 'ca3', 15000)) && true, (await here(P)).join());
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('with the document gone, everything is dark again', await until(async () => (await here(P)).length === 0 && /All of them are off/.test(await text(O, '#ca-adm-sum')), 15000), (await here(P)).join());
check('Citadel Ares 1 turned on: the page follows its numbers, which the rules now let it read', (await turn({ ca1: true })) === 200
  && await until(async () => { const r = await cfgRead(P); return r.on.join() === 'ca1' && r.reads >= 1 && !r.err; }, 15000), JSON.stringify(await cfgRead(P)));
check('with ca1 on, the page can fetch the battle formula, the referee’s own file, with the numbers it follows', await until(async () => (await battleRead(P)).mod, 15000)
  && await P.evaluate(() => { const c = window.EDICTUM_PROBE.caBattle.caBattleCfg(); return !!c && c.cfg.odds[0] === 0.05 && c.cfg.odds[1] === 0.95 && c.missing.includes('battle.tier.base'); })
  && await P.evaluate(() => [...document.scripts].some(s => /\/assets\/lazy-cabattle\.[0-9a-f]{10}\.js$/.test(s.src))), JSON.stringify(await battleRead(P)));
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('and off again, it stops following them', await until(async () => (await cfgRead(P)).on.length === 0 && (await here(P)).length === 0, 15000), JSON.stringify(await cfgRead(P)));

/* ── 4b. the Pax switches (#931; docs/forbidden-reach.md › The Pax switches): Pax's four parts on, every Pax switch off ── */
const paxReg = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca, Q = window.EDICTUM_PROBE.pax, X = Object.values(C.PAX_SW);
  return { sw: Object.keys(C.PAX_SW), ops: X.flatMap(x => x.ops), docs: X.flatMap(x => x.docs), fields: X.flatMap(x => x.fields), views: Object.keys(Q.PAX_VIEWS),
    edicts: Q.ISSUES.filter(i => i.pax).map(i => i.id), honours: Q.ACH.filter(a => a.pax).map(a => a.id), hooks: Q.PAX_LAYERS.length + Q.PAX_HOOKS.length }; });
const PX = await paxReg(P);
check('the page has the Pax registry: its five switches', PX.sw.join() === 'neutral,appeals,centres,eras,prize', JSON.stringify(PX));
const turnPax = (parts, pax) => fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { parts: { mapValue: { fields: Object.fromEntries(parts.map(k => [k, { booleanValue: true }])) } }, pax: { mapValue: { fields: Object.fromEntries(pax.map(k => [k, { booleanValue: true }])) } }, t: { integerValue: String(Date.now()) } } }) }).then(r => r.status);
const paxOnHere = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca; return Object.entries(C.PAX_SW).flatMap(([s, x]) => x.parts.filter(k => C.paxHere(s, k)).map(k => s + ':' + k)); });
/* every element marked data-pax whose feature is off here */
const paxLeaks = p => p.evaluate(() => [...document.querySelectorAll('[data-pax]')].filter(el => !window.EDICTUM_PROBE.ca.paxHere(el.getAttribute('data-pax'), el.getAttribute('data-ca'))).map(el => el.getAttribute('data-pax') + '/' + el.getAttribute('data-ca') + ':' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')));
/* the map's hook lists on the built page. The game is minified, so this cannot read a hook's code: test/pax-gate.test.mjs
   holds every part file's source to paxLayer and paxHook. Here: a hook tagged pax that paxLayer or paxHook did not make,
   and a legend, control, side-panel or tip hook that answers with a Pax marker whose feature is off here, tagged or not */
const hookLeaks = p => p.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, C = window.EDICTUM_PROBE.ca, H = Q.HOOKS, out = [];
  const marks = (k, i, r) => { if (!r) return; const t = document.createElement('template'); t.innerHTML = typeof r === 'string' ? r : [r.head, r.sub].join(' ');
    for (const el of t.content.querySelectorAll('[data-pax]')) if (!C.paxHere(el.getAttribute('data-pax'), el.getAttribute('data-ca'))) out.push(`${k}[${i}] answers ${el.getAttribute('data-pax')}/${el.getAttribute('data-ca')}`); };
  const ask = (k, i, h, a) => { try { marks(k, i, h(a)); } catch (e) {} };
  for (const [k, l] of Object.entries(H)) l.forEach((h, i) => { if (h && h.pax && !(k.endsWith('_LAYERS') ? Q.PAX_LAYERS : Q.PAX_HOOKS).includes(h)) out.push(`${k}[${i}] ${h.pax}/${h.ca} not made by ${k.endsWith('_LAYERS') ? 'paxLayer' : 'paxHook'}`); });
  for (const k of ['MAP_CONTROLS', 'MAP_LEGEND']) H[k].forEach((h, i) => ask(k, i, h));
  for (const cell of [null, 0, G.S.mapCell]) {
    for (const k of ['MAP_PANEL_TOP', 'MAP_PANEL']) H[k].forEach((h, i) => ask(k, i, h, { cell, sel: null }));
    H.MAP_TIP.forEach((h, i) => ask('MAP_TIP', i, h, { cv: document.querySelector('canvas[data-map]'), kind: 'main', cell, x: 0, y: 0 }));
  }
  return [...new Set(out)]; });
/* computer nations' pool, made afresh, with two copies of an edict it holds, one of them made a Pax edict */
const npcPax = p => p.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, base = Q.npcPool()[0]; if (!base) return 'no pool';
  const a = { ...base, id: 'pax-selftest-plain' }, b = { ...base, id: 'pax-selftest-pax', pax: 'appeals', ca: 'pa1' };
  Q.ISSUES_RANDOM.push(a, b);
  try { const ids = new Set(Q.npcPoolMake().map(i => i.id)); return { player: Q.regionIssueOk(b), plain: ids.has(a.id), pax: ids.has(b.id) }; }
  finally { for (const x of [a, b]) Q.ISSUES_RANDOM.splice(Q.ISSUES_RANDOM.indexOf(x), 1); } });
/* the nation's Pax edicts and honours: offered, in a pool, due, on its desk, in a chain or earned */
const paxDeeds = p => p.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, n = G.S.nation || {}, ids = l => new Set((l || []).map(x => x && x.id));
  const desk = ids(n.inbox), chain = ids(n.chain), got = n.ach || {};
  return [...Q.ISSUES.filter(i => i.pax && (Q.regionIssueOk(i) || Q.safeReq(i, n) || desk.has(i.id) || chain.has(i.id))).map(i => 'edict ' + i.id),
    ...Q.ACH.filter(a => a.pax && (Q.achOn(a) || got[a.id])).map(a => 'honour ' + a.id)]; });
/* a Pax collection with any document in (default), read past the rules */
const paxDocs = async cols => { const out = []; for (const c of cols) { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${c}?pageSize=1`, { headers: { authorization: 'Bearer owner' } }).then(r => r.json()).catch(() => ({})); if (r.documents && r.documents.length) out.push(c); } return out; };
const sent0 = sent.length;
check('the server turns Pax’s four parts on, with every Pax switch off', (await turnPax(['pa1', 'pas', 'pa2', 'pal'], [])) === 200
  && await until(async () => (await here(P)).join() === 'pa1,pas,pa2,pal', 15000), (await here(P)).join());
check('no Pax feature is on for this nation: a part alone opens none', (await paxOnHere(P)).length === 0, (await paxOnHere(P)).join());
const paxSeen = [], paxLeaked = [];
for (const v of [...pages, ...PX.views]) {
  await P.evaluate(v => { const b = document.querySelector(`.nav [data-act="go"][data-v="${v}"]`); if (b) b.click(); else { location.hash = '#' + v; } }, v);
  await sleep(350);
  paxSeen.push(await P.evaluate(() => G.S.view));
  for (const m of [...await markLeaks(P), ...await paxLeaks(P)]) paxLeaked.push(v + ' ' + m);
}
check('with Pax’s parts on and every Pax switch off, the nation walked every page again, and none shows a Pax feature', paxSeen.length === pages.length + PX.views.length && paxLeaked.length === 0, paxLeaked.join('; '));
check('no registered Pax page opens: each draws the nation’s page instead', PX.views.every(v => !paxSeen.includes(v)), `${PX.views.length} Pax pages: ${PX.views.join(', ')}`);
check('every Pax map hook is one paxLayer or paxHook made, and none answers with a Pax feature', (await hookLeaks(P)).length === 0, `${PX.hooks} Pax hooks: ${(await hookLeaks(P)).join('; ')}`);
check('computer nations’ pool holds no Pax edict', (await P.evaluate(() => window.EDICTUM_PROBE.pax.npcPool().filter(i => i.pax).length)) === 0);
check('no Pax edict or honour is offered, due, on the desk, in a chain or earned', (await paxDeeds(P)).length === 0, `${PX.edicts.length} edicts, ${PX.honours.length} honours: ${(await paxDeeds(P)).join(', ')}`);
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="nation"]'); if (b) b.click(); });
await sleep(2500);
await until(async () => !!(await savedRec(uid)), 15000);
const paxLocal = await localNation(P), paxSaved = await savedRec(uid);
check('no Pax field is in the nation’s record, in this browser or on the server', !!paxSaved && fieldLeaks(paxLocal, PX.fields).length === 0 && fieldLeaks(paxSaved, PX.fields).length === 0, `${PX.fields.length} Pax fields`);
check('no Pax op was sent', opLeaks(PX.ops).length === 0, `${sent.length - sent0} calls: ${[...new Set(sent.slice(sent0))].join(', ')}`);
check('and no Pax document was written', (await paxDocs(PX.docs)).length === 0, `${PX.docs.length} Pax collections: ${(await paxDocs(PX.docs)).join()}`);
/* the live page's own hooks, with a Pax edict and honour made up here: held back by the built (minified) game itself */
check('the built page holds back a Pax edict and honour of its own too', await P.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, n = G.S.nation, ed = { id: 'pax-selftest', pax: 'appeals', ca: 'pa1', q: '', o: [] }, h = Q.paxAch('appeals', 'pa1');
  return !Q.regionIssueOk(ed) && !Q.safeReq(ed, n) && !h.need() && Q.regionIssueOk({ id: 'plain', o: [] }) !== false; }));
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('Admin › Forbidden Reach lists the five Pax switches, all off, with Pax’s parts live', await until(async () => /All of them are off in the real regions/.test(await text(O, '#pax-adm-sum'))
  && (await O.$$('.pax-adm-t tr[data-pax-sw]')).length === 5 && /pa1 live/.test(await text(O, '.pax-adm-t tr[data-pax-sw="appeals"]')), 15000), await text(O, '.pax-adm'));
check('with nothing to press', !(await O.$('.pax-adm button')));
check('one Pax switch turned on (pax.appeals): the open page hears it, and only appeals is on', (await turnPax(['pa1', 'pas', 'pa2', 'pal'], ['appeals'])) === 200
  && await until(async () => (await paxOnHere(P)).join() === 'appeals:pa1,appeals:pas,appeals:pa2,appeals:pal', 15000), (await paxOnHere(P)).join());
check('the admin’s list says so', await until(async () => /On in the real regions: 1 of 5/.test(await text(O, '#pax-adm-sum'))
  && /The Forbidden Reach and every real region/.test(await text(O, '.pax-adm-t tr[data-pax-sw="appeals"]')), 15000), await text(O, '#pax-adm-sum'));
const NP = await npcPax(P);
check('with pax.appeals on, the nation’s own pool takes an appeals edict, and computer nations’ pool, made afresh, leaves it out', NP.player === true && NP.plain === true && NP.pax === false, JSON.stringify(NP));
await O.locator('.pax-adm').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-dark-pax-switches.png' });
check('the switch on with its parts off opens nothing', (await turnPax([], ['appeals'])) === 200 && await until(async () => (await here(P)).length === 0 && (await paxOnHere(P)).length === 0, 15000), (await paxOnHere(P)).join());
/* the self-test: an ungated Pax marker, map layer and map hook are caught */
await turnPax(['pa1', 'pas', 'pa2', 'pal'], []);
await until(async () => (await here(P)).join() === 'pa1,pas,pa2,pal', 15000);
await P.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-ca', 'pa1'); d.setAttribute('data-pax', 'appeals'); d.id = 'pax-selftest'; d.textContent = 'An ungated appeal'; document.querySelector('.layout').appendChild(d); });
check('self-test: an ungated Pax marker is caught, though its part is on', (await paxLeaks(P)).join() === 'appeals/pa1:div#pax-selftest' && (await markLeaks(P)).length === 0, (await paxLeaks(P)).join());
await P.evaluate(() => document.getElementById('pax-selftest').remove());
check('and gone, the page is clean again', (await paxLeaks(P)).length === 0);
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="map"]'); if (b) b.click(); });
await sleep(800);
await P.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, H = Q.HOOKS, mark = '<i data-ca="pas" data-pax="centres">A centre</i>';
  const raw = { stage: 'top', pax: 'centres', ca: 'pas', draw() {} }, leg = () => mark;
  const gl = Q.paxLayer('centres', 'pas', { stage: 'top', draw() {} }), gh = Q.paxHook('centres', 'pas', () => mark);
  for (const x of [raw, leg, gl, gh]) x.selftest = 1;
  H.MAP_LAYERS.push(raw, gl); H.MAP_LEGEND.push(leg, gh); Q.redrawMaps(); });
const HL = await hookLeaks(P);
check('self-test: a Pax map layer pushed past paxLayer, and an untagged legend hook with a Pax marker, are caught; the gated pair is not',
  HL.length === 2 && HL.some(l => /^MAP_LAYERS\[\d+\] centres\/pas not made by paxLayer$/.test(l)) && HL.some(l => /^MAP_LEGEND\[\d+\] answers centres\/pas$/.test(l)), HL.join('; '));
await P.evaluate(() => { const Q = window.EDICTUM_PROBE.pax; for (const l of [...Object.values(Q.HOOKS), Q.PAX_LAYERS, Q.PAX_HOOKS]) for (let i = l.length - 1; i >= 0; i--) if (l[i] && l[i].selftest) l.splice(i, 1); });
check('and gone, no Pax map hook is left', (await hookLeaks(P)).length === 0, (await hookLeaks(P)).join('; '));
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('with the document gone, every part and every Pax switch is dark again', await until(async () => (await here(P)).length === 0 && (await paxOnHere(P)).length === 0 && /All of them are off/.test(await text(O, '#pax-adm-sum')), 15000));

/* ── 5. the self-test: each check catches a deliberately ungated piece ── */
await P.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-ca', 'ca1'); d.id = 'ca-selftest'; d.textContent = 'An ungated piece of Citadel Ares'; document.querySelector('.layout').appendChild(d); });
check('self-test: an ungated marker is caught', (await markLeaks(P)).join() === 'ca1:div#ca-selftest', (await markLeaks(P)).join());
await P.evaluate(() => document.getElementById('ca-selftest').remove());
check('and gone, the page is clean again', (await markLeaks(P)).length === 0);
await P.evaluate(() => { const n = G.clone(G.S.nation); n.caSelfTest = 1; G.commit(n); });
const wide = [...R.fields, 'caSelfTest'];
check('self-test: an ungated field is caught', await until(async () => fieldLeaks(await localNation(P), wide).join() === 'caSelfTest', 5000) && fieldLeaks(await localNation(P), R.fields).length === 0);
await P.evaluate(() => { const n = G.clone(G.S.nation); delete n.caSelfTest; G.commit(n); });
await P.evaluate(fn => fetch(fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { op: 'caSelfTest' } }) }).catch(() => null), `http://${FN_HOST}/${PROJECT}/europe-west1/civic`);
check('self-test: an ungated op is caught', await until(() => opLeaks([...R.ops, 'caSelfTest']).join() === 'caSelfTest', 5000) && opLeaks(R.ops).length === 0, [...new Set(sent)].slice(-3).join());

await finish();
