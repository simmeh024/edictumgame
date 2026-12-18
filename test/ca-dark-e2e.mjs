// The ship-dark gate in the browser (docs/forbidden-reach.md › The ship-dark gate; part 0, PR 2), on the emulators: a
// nation of a real region, with no switch document, walks every page of its menu, and nothing of Operation Citadel Ares,
// Pax Aeterna or Doctrina Imperii shows or happens: no element marked data-ca, no field of CA_FIELDS in its record (in
// this browser or on the server), no op of CA_OPS sent. Every part is dark in all 27 real regions and on in the Forbidden
// Reach. One switch turned on in regionStatus/_ca reaches the open page at once, with the regions' status, and turns on
// that part only; turned off, it is dark again. The admin portal lists the switches. A self-test adds a deliberately
// ungated marker, field and op, and each check must catch its own.
// Doctrina Imperii (#960; game/parts/js/2026-12-18-doctrina-gate.js): the Government page and every hall of the Museum
// show no line of it and no page names its institutions; none of its edicts may come up, and Settings counts none; its
// fields are never saved here (the server holds one the page writes). Its self-test adds a Doctrina line, name, edict and
// field on purpose; turning di1 on brings the edict to the real regions, and its lever (gov) takes it away again.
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
/* registered so far: ca1's resolver op (functions/ca-resolver.js, #792), which this page never sends in a real region, and
   Doctrina's five fields (#960), which its record never gains here */
check('the page has the registry: 14 parts, the resolver’s op and Doctrina’s five fields', R.parts.length === 14 && R.ops.join() === 'caResolve' && R.fields.join() === 'gv,ih,inm,dc,dct', JSON.stringify(R));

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

/* ── 2b. Doctrina Imperii (#960): the Government page, the Museum, the edicts and Settings ── */
const DOC_NAMES = 'Ministry of Custard|Skinner-Hobbs|Secretary for Custard|Custard Ledger|Hall of State|Renaming Day|Crème anglaise';
const docText = p => p.evaluate(rx => { const el = document.querySelector('.layout') || document.body, m = (el.textContent || '').match(new RegExp(rx)); return m ? m[0] : ''; }, DOC_NAMES);
const docHere = p => p.evaluate(() => { const X = window.EDICTUM_PROBE.doc; return ['di1', 'di2'].filter(k => X.docHere(k)); });
const view = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v).then(() => until(() => p.evaluate(v => G.S.view === v, v), 10000));
check('Doctrina is dark for this nation: its identity layer and its doctrines', (await docHere(P)).length === 0, (await docHere(P)).join());
await view(P, 'government'); await sleep(400);
const gvTabs = await P.$$eval('#gv .gv-pane', l => l.length);
check('the Government page, every tab of it drawn, shows no line of Doctrina and names none of its institutions', gvTabs >= 6 && (await markLeaks(P)).length === 0 && !(await docText(P)),
  `${gvTabs} tabs; ${(await markLeaks(P)).join()} ${await docText(P)}`);
await view(P, 'museum'); await sleep(400);
const halls = await P.$$eval('[data-act="mu-hall"][data-h]', l => [...new Set(l.map(b => b.dataset.h))]), hallLeaks = [];
for (const h of halls) {
  await P.evaluate(h => { const b = document.querySelector(`[data-act="mu-hall"][data-h="${h}"]`); if (b) b.click(); }, h);
  await sleep(300);
  for (const m of await markLeaks(P)) hallLeaks.push(h + ' ' + m);
  const t = await docText(P); if (t) hallLeaks.push(h + ' “' + t + '”');
}
check('and every hall of the Museum, likewise', halls.length >= 8 && hallLeaks.length === 0, `${halls.length} halls: ${halls.join(', ')}; ${hallLeaks.join('; ')}`);
const edicts0 = await P.evaluate(() => window.EDICTUM_PROBE.doc.edicts());
check('none of the update’s edicts may come up here', edicts0.every(e => !e.may), JSON.stringify(edicts0.filter(e => e.may)));
/* the Citadel Ares numbers (#785; game/parts/js/2026-12-12-ca-config.js): a real region follows and reads none of them */
const cfgRead = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.caCfg.CACFG; return { reads: C.reads, on: Object.keys(C.off), err: C.err }; });
const cfg0 = await cfgRead(P);
check('and no page read or followed a Citadel Ares number', cfg0.reads === 0 && cfg0.on.length === 0, JSON.stringify(cfg0));
/* the battle formula (#788; game/parts/js/2026-12-13-ca-battle.js): a real region never fetches it */
const battleRead = p => p.evaluate(() => ({ mod: !!window.EDICTUM_PROBE.caBattle.caBattle(), file: [...document.scripts].some(s => /\/lazy-cabattle\./.test(s.src)), fetched: !!(window.EdictumLazy && window.EdictumLazy.cabattle) }));
const bat0 = await battleRead(P);
check('nor fetched the battle formula, which it cannot ask for here', !bat0.mod && !bat0.file && !bat0.fetched, JSON.stringify(bat0));
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="nation"]'); if (b) b.click(); });
await sleep(2500); /* the last save goes (the test's save gap is 1.5 s) */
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

/* ── 5. the self-test: each check catches a deliberately ungated piece ── */
/* Doctrina's (#960): a line, as docLine draws it where its part is on, and its name */
await P.evaluate(() => document.querySelector('.layout').insertAdjacentHTML('beforeend', window.EDICTUM_PROBE.doc.docLine('di1', '<p id="doc-selftest">The Ministry of Custard: operational.</p>', 'forbidden')));
check('self-test: a line of Doctrina is caught, and so is its name', (await markLeaks(P)).join() === 'di1:p#doc-selftest' && (await docText(P)) === 'Ministry of Custard', (await markLeaks(P)).join() + ' ' + await docText(P));
await P.evaluate(() => document.getElementById('doc-selftest').remove());
check('and gone, the page is clean again', (await markLeaks(P)).length === 0 && !(await docText(P)));
/* an edict of Doctrina's, marked by docMark and added as every set of edicts is: it may not come up here, is never drawn, and Settings does not count it */
await view(P, 'settings'); await sleep(300);
const govCount = () => P.evaluate(() => { const el = document.querySelector('#tp-gov .topic-c'); return el ? parseInt(el.textContent, 10) : -1; });
const count0 = await govCount();
await P.evaluate(() => {
  const X = window.EDICTUM_PROBE.doc, L = X.lists;
  for (const is of X.docMark('di1', [{ id: 'doc-selftest-guard', t: 'The Guard asks whether it is still Royal', q: 'A question for the self-test.', o: [{ t: 'It is', fx: 'it is', e: { civil: 1 } }, { t: 'It is not', fx: 'it is not', e: { civil: -1 } }] }])) {
    L.ISSUES.push(is); is.no = L.ISSUES.length; is.nbx = false; L.ISSUE_BY_ID[is.id] = is; L.ISSUES_RANDOM.push(is);
  }
});
const drawn = await P.evaluate(() => { const X = window.EDICTUM_PROBE.doc, n = G.clone(G.S.nation), out = new Set(); for (let k = 0; k < 400; k++) { n.issueSeq = k; out.add(X.pickIssue(n)); } return [...out]; });
const edicts1 = await P.evaluate(() => window.EDICTUM_PROBE.doc.edicts());
await P.evaluate(() => G.render()); await sleep(200);
check('self-test: an edict of Doctrina is registered, and may not come up here', edicts1.some(e => e.id === 'doc-selftest-guard' && e.ca === 'di1' && e.lv === 'gov' && !e.may), JSON.stringify(edicts1));
check('it is never drawn, and Settings counts it nowhere', drawn.length > 20 && !drawn.includes('doc-selftest-guard') && count0 > 0 && (await govCount()) === count0
  && (await P.evaluate(() => window.EDICTUM_PROBE.doc.topicCount('gov'))) === count0, `${drawn.length} drawn; ${count0} → ${await govCount()}`);
/* a field of Doctrina's that the page writes here: caught in this browser, and never saved by the server */
await P.evaluate(() => { const n = G.clone(G.S.nation); n.gv = { c: 4, o: 4, t: 1, p: -1, pt: 0 }; G.commit(n); });
await sleep(2500);
const localGv = await localNation(P), savedGv = await savedRec(uid);
check('self-test: a field of Doctrina written here is caught in this browser, and the server held it back', fieldLeaks(localGv, R.fields).join() === 'gv' && !!savedGv && fieldLeaks(savedGv, R.fields).length === 0,
  `here: ${fieldLeaks(localGv, R.fields).join()}; saved: ${savedGv ? fieldLeaks(savedGv, R.fields).join() || 'none' : 'no record'}`);
await P.evaluate(() => { const n = G.clone(G.S.nation); delete n.gv; G.commit(n); });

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

/* ── 6. Doctrina's switch and its lever, under the open page (#960) ── */
const turnDoc = (parts, lv = {}) => fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { parts: { mapValue: { fields: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { booleanValue: v }])) } },
    lv: { mapValue: { fields: Object.fromEntries(Object.entries(lv).map(([k, v]) => [k, { stringValue: v }])) } }, t: { integerValue: String(Date.now()) } } }) }).then(r => r.status);
const mayGuard = () => P.evaluate(() => { const e = window.EDICTUM_PROBE.doc.edicts().find(x => x.id === 'doc-selftest-guard'); return !!(e && e.may); });
check('the identity layer’s switch turned on (di1): the page hears it, and the edict may come up in the real regions', (await turnDoc({ di1: true })) === 200
  && await until(async () => (await docHere(P)).join() === 'di1' && await mayGuard(), 15000), (await docHere(P)).join());
check('its lever off everywhere (gov): dark again, the switch still on', (await turnDoc({ di1: true }, { gov: 'off' })) === 200
  && await until(async () => (await docHere(P)).length === 0 && !(await mayGuard()), 15000), (await docHere(P)).join());
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('and with the document gone, Doctrina is dark as before', await until(async () => (await docHere(P)).length === 0 && !(await mayGuard()), 15000));

await finish();
