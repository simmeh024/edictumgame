// The Pax switches (#931; docs/forbidden-reach.md › The Pax switches): beside the part switches, regionStatus/_ca
// {pax: {<key>: true}} holds one switch for each of Pax Aeterna's own features, pax.neutral, pax.appeals, pax.centres,
// pax.eras and pax.prize. A Pax feature runs in the Forbidden Reach always, and in a real region only once its part and its
// switch are both on: the game (the ca-core block, game/parts/js/2026-12-18-pax-gate.js), the server (functions/ca-gate.js)
// and the rules (paxOn and paxParts in firestore.rules) hold one registry and answer the same. Here:
//   - one registry, its parts Pax's own, and the rules' copy;
//   - with no switch document every Pax feature is dark in the 27 real regions and on in the Forbidden Reach, and the
//     game and the server answer the same for every region, switch, part and switch document;
//   - the server reads the switches with the part switches (one read every 30 seconds) and refuses a Pax op (pax_off);
//   - missions and their realm: the Reach's carry realm 'reach', its own computer nations host them, and nobody outside
//     sees them (functions/pax-realm.js, the game's paxSees, the rules' paxSees);
//   - the page: its edicts, honours, pages and map layers of Pax features are held back where they are off, and every
//     marker and every literal switch the game asks for is registered;
//   - Admin portal › Forbidden Reach lists the switches, read only;
//   - the Pax numbers: keyed pax.<feature>.<what> in the Pax parts of the config, and the game reads the same values as
//     the server.
// The rules themselves are tried in test/pax-rules.test.mjs, and a real-region nation in the browser in the suite ca-dark.
//   node --test test/pax-gate.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { parse } from 'acorn';
import * as SV from '../functions/ca-gate.js';
import * as RL from '../functions/pax-realm.js';
import * as C from '../functions/ca-config-core.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import DATA from '../functions/civic-data.json' with { type: 'json' };
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource(), rules = read('firestore.rules');
const PAX_FILE = read('game/parts/js/2026-12-18-pax-gate.js');
const J = v => JSON.parse(JSON.stringify(v));
const code = e => e && e.details && e.details.code;
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game has ' + a); return src.slice(i, j); };
/* the game's gate (the ca-core block to its probe) and the Pax file, in one context as on the page */
const BLOCK = cut('/* ca-core */', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca=");
function game(ctx = {}) {
  const c = vm.createContext({ RCTRL: { states: {} }, REG: { id: 'meridian' }, S: { view: 'nation' }, window: {}, esc: s => String(s).replace(/[&<>"]/g, ''), ...ctx });
  vm.runInContext(BLOCK.replace(/^const /gm, 'var ') + '\nvar regionIssueOk=function(i){return true;};\nvar safeReq=function(is,n){return !is.req||!!is.req(n);};\nvar shell=function(){return "drawn:"+S.view;};\n'
    + PAX_FILE.replace(/^const /gm, 'var ') + '\nthis.X={CA_PARTS,PAX_SW,PAX_REALMS,paxOf,paxOpen,paxOn,paxLive,paxHere,paxRealmOf,paxSees,caLive,paxAdmSection,paxView,paxLayer,paxAch,PAX_LAYERS,PAX_VIEWS,regionIssueOk,safeReq,shell};', c);
  return c;
}
const G = game().X;
const SW = Object.keys(SV.PAX_SW), PARTS = Object.keys(SV.CA_PARTS), PAXP = PARTS.filter(C.isPaxPart);
const REAL = DATA.regions.map(R => R.id);
/* every switch with each part it ships in, and a few it does not */
const PAIRS = SW.flatMap(s => SV.PAX_SW[s].parts.map(p => [s, p]));
/* a stand-in for Firestore that counts its reads: the switches' document, and each nation's region */
function fakeDb(sw, regs = {}) {
  const db = { reads: 0, sw };
  db.doc = path => ({ path, get: async () => { db.reads++; const d = path === SV.CA_DOC ? db.sw : null; return { exists: d != null, data: () => d }; } });
  db.getAll = async (...refs) => refs.filter(r => r && r.path).map(r => { db.reads++; const uid = r.path.split('/')[1], reg = regs[uid]; return { exists: reg !== undefined, get: k => k === 'reg' ? reg : undefined }; });
  return db;
}
const on = (parts, pax) => ({ parts: Object.fromEntries(parts.map(p => [p, true])), pax: Object.fromEntries(pax.map(s => [s, true])), t: 1 });

test('one registry: the game, the server and the rules have the same five switches, each with Pax parts of its own', () => {
  assert.deepEqual(SW, ['neutral', 'appeals', 'centres', 'eras', 'prize'], 'pax.neutral, pax.appeals, pax.centres, pax.eras, pax.prize');
  assert.deepEqual(J(G.PAX_SW), J(SV.PAX_SW), 'the game’s registry is the server’s');
  assert.deepEqual(PAXP, ['pa1', 'pas', 'pa2', 'pal'], 'Pax Aeterna’s four parts');
  const all = { ops: [], docs: [], fields: [] };
  for (const s of SW) {
    const x = SV.PAX_SW[s];
    assert.match(s, /^[a-z]+$/, 'a plain key, stored in the switches’ document: ' + s);
    assert.ok(typeof x.n === 'string' && x.n.length > 10, 'a name for ' + s);
    assert.ok(x.parts.length >= 1 && x.parts.every(p => PAXP.includes(p)), s + ' ships in Pax parts alone');
    for (const op of x.ops) assert.ok(x.parts.some(p => SV.CA_OPS[p].includes(op)), `${op} is also in CA_OPS under one of ${s}’s parts`);
    for (const f of x.fields) assert.ok(x.parts.some(p => SV.CA_FIELDS[p].includes(f)), `${f} is also in CA_FIELDS under one of ${s}’s parts`);
    for (const d of x.docs) assert.match(d, /^[a-zA-Z][a-zA-Z0-9]*$/, 'a collection’s name: ' + d);
    for (const k of Object.keys(all)) all[k].push(...x[k]);
  }
  for (const [k, l] of Object.entries(all)) assert.equal(new Set(l).size, l.length, 'no ' + k.slice(0, -1) + ' belongs to two switches');
  assert.ok(Object.isFrozen(SV.PAX_SW) && SW.every(s => Object.isFrozen(SV.PAX_SW[s]) && Object.isFrozen(SV.PAX_SW[s].parts) && Object.isFrozen(SV.PAX_SW[s].ops)), 'the server’s registry cannot be changed at run time');
  /* the rules' copy: paxParts() */
  const m = rules.match(/function paxParts\(\) \{\s*return \{([\s\S]*?)\};\s*\}/);
  assert.ok(m, 'firestore.rules has paxParts()');
  const ru = JSON.parse('{' + m[1].replace(/'/g, '"') + '}');
  assert.deepEqual(ru, Object.fromEntries(SW.map(s => [s, [...SV.PAX_SW[s].parts]])), 'the rules list the same switches and parts');
  assert.equal(read('firestore.forbidden.rules').includes(m[0]), true, 'and the Forbidden Reach’s rules, generated from them, too');
  assert.equal((rules.match(/documents\/regionStatus\/_ca\)/g) || []).length, 3, 'the rules read the switches’ one document: caOn twice, paxOn once');
  assert.match(rules, /function paxOn\(r, sw, part\) \{\s*return sw in paxParts\(\) && part in paxParts\(\)\[sw\] && caOn\(r, part\) && \(r == 'forbidden'\s*\|\| get\(\/databases\/\$\(database\)\/documents\/regionStatus\/_ca\)\.data\.get\('pax', \{\}\)\.get\(sw, false\) == true\);/);
});

test('the docs name every switch, and say how to gate a Pax feature', () => {
  const doc = read('docs/forbidden-reach.md'), cfg = read('docs/ca-config.md');
  assert.ok(doc.includes('### The Pax switches'), 'docs/forbidden-reach.md › The Pax switches');
  for (const s of SW) assert.ok(doc.includes('`pax.' + s + '`'), 'docs/forbidden-reach.md names pax.' + s);
  for (const w of ['paxHere', 'paxView', 'paxLayer', 'paxAch', "realm: 'reach'", 'pax_off']) assert.ok(doc.includes(w), 'and explains ' + w);
  assert.ok(cfg.includes("## Pax Aeterna's numbers"), "docs/ca-config.md › Pax Aeterna's numbers");
});

test('with no switch document, every Pax feature is dark in all 27 real regions and on in the Forbidden Reach', () => {
  assert.equal(REAL.length, 27);
  for (const d of [undefined, null, {}]) {
    assert.deepEqual(J(G.paxOf(d)), Object.fromEntries(SW.map(s => [s, false])));
    assert.deepEqual(J(SV.paxOf(d)), J(G.paxOf(d)));
    for (const reg of REAL) for (const [s, p] of PAIRS) {
      assert.equal(G.paxOn(reg, s, p, G.caLive(), G.paxOf(d)), false, `game: pax.${s} (${p}) dark in ${reg}`);
      assert.equal(SV.paxOn(reg, s, p, SV.caPartsOf(d), SV.paxOf(d)), false, `server: pax.${s} (${p}) dark in ${reg}`);
    }
    for (const [s, p] of PAIRS) assert.ok(G.paxOn('forbidden', s, p, G.caLive(), G.paxOf(d)) && SV.paxOn('forbidden', s, p, SV.caPartsOf(d), SV.paxOf(d)), `pax.${s} (${p}) on in the Forbidden Reach`);
  }
  /* the page before the regions' status has come */
  const c = game();
  for (const [s, p] of PAIRS) { assert.equal(c.X.paxHere(s, p), false); c.REG = { id: 'forbidden' }; assert.equal(c.X.paxHere(s, p), true); c.REG = { id: 'meridian' }; }
  c.REG = undefined; assert.equal(c.X.paxHere('appeals', 'pa1'), false, 'no region, nothing on');
});

test('a Pax feature needs its part and its switch: either alone leaves it dark in a real region', () => {
  for (const [s, p] of PAIRS) {
    const cases = [[on([p], []), false, 'its part alone'], [on([], [s]), false, 'its switch alone'], [on([p], [s]), true, 'both'],
      [on(PAXP, SW.filter(o => o !== s)), false, 'every Pax part and every other switch'], [on(PARTS.filter(o => o !== p), [s]), false, 'every other part and its switch']];
    for (const [d, want, what] of cases) for (const reg of ['meridian', 'terra', 'greywater']) {
      assert.equal(SV.paxOn(reg, s, p, SV.caPartsOf(d), SV.paxOf(d)), want, `server pax.${s} (${p}), ${what}, in ${reg}`);
      assert.equal(G.paxOn(reg, s, p, SV.caPartsOf(d), G.paxOf(d)), want, `game pax.${s} (${p}), ${what}, in ${reg}`);
    }
  }
  /* a part the switch does not ship in is never its feature's, even with both on */
  assert.equal(SV.paxOn('meridian', 'prize', 'pa1', SV.caPartsOf(on(['pa1'], ['prize'])), SV.paxOf(on(['pa1'], ['prize']))), false);
  assert.equal(SV.paxOn('forbidden', 'prize', 'pa1'), false, 'not even in the Forbidden Reach: a feature registers its part under its switch');
  assert.equal(SV.paxOn('forbidden', 'neutral', 'ca1'), false, 'nor a Citadel Ares part');
});

test('the game and the server answer the same for every region, switch, part and switch document', () => {
  const regions = [...REAL, 'forbidden', 'Forbidden', '', undefined, null, '_ca'];
  const sws = [...SW, 'zz', '', undefined, null, 'Neutral', '__proto__', 'constructor', 'toString'];
  const parts = [...PARTS, 'zz', undefined, '__proto__'];
  const docs = [undefined, null, {}, { pax: null }, { pax: [] }, { pax: ['neutral'] }, { pax: 'neutral' }, { pax: {} }, { pax: { neutral: 'true' } }, { pax: { neutral: 1 } },
    { pax: { neutral: false } }, { pax: { zz: true } }, JSON.parse('{"pax":{"__proto__":true,"constructor":true},"parts":{"__proto__":true}}'),
    ...SW.map(s => ({ pax: { [s]: true } })), ...SW.map(s => on(PAXP, [s])), on(PAXP, SW), on(['pa1'], SW), on(PARTS, SW), { parts: { pa1: true }, lv: { cb: 'off' }, pax: { appeals: true } }];
  let n = 0;
  for (const d of docs) {
    const gx = G.paxOf(d), sx = SV.paxOf(d), sp = SV.caPartsOf(d);
    assert.deepEqual(J(gx), J(sx), 'the same switches from ' + JSON.stringify(d));
    for (const reg of regions) for (const s of sws) {
      const want = SW.includes(s) && (reg === 'forbidden' || sx[s] === true);
      assert.equal(G.paxOpen(reg, s, gx), want, `game paxOpen ${reg} ${s}`);
      assert.equal(SV.paxOpen(reg, s, sx), want, `server paxOpen ${reg} ${s}`);
      for (const p of parts) {
        const both = want && SV.PAX_SW[s].parts.includes(p) && SV.caOn(reg, p, sp);
        assert.equal(G.paxOn(reg, s, p, sp, gx), both, `game ${reg} ${s} ${p} ${JSON.stringify(d)}`);
        assert.equal(SV.paxOn(reg, s, p, sp, sx), both, `server ${reg} ${s} ${p} ${JSON.stringify(d)}`);
        n++;
      }
    }
  }
  assert.ok(n > 30000, n);
});

test('the page hears the Pax switches with the regions’ status: no read of its own, worked out again only when they change', () => {
  const c = game();
  assert.equal(c.X.paxHere('appeals', 'pa1'), false);
  const a = c.X.paxLive();
  assert.equal(c.X.paxLive(), a, 'the same answer while the document is the same');
  c.RCTRL.states = { _ca: on(['pa1'], []) };
  assert.equal(c.X.paxHere('appeals', 'pa1'), false, 'its part on, its switch off: still dark');
  c.RCTRL.states = { _ca: on(['pa1'], ['appeals']) };
  assert.equal(c.X.paxHere('appeals', 'pa1'), true, 'both on reach the open page');
  assert.equal(c.X.paxHere('neutral', 'pa1'), false, 'and only that switch');
  c.RCTRL.states = { _ca: on(['pa1'], []) };
  assert.equal(c.X.paxHere('appeals', 'pa1'), false, 'turned off, dark again');
  assert.doesNotMatch(src, /\.(doc|collection)\([^)]*(_ca\b|CA_DOC)/, 'the game reads the switches nowhere else');
  assert.match(BLOCK, /CA_SEEN\.x=paxOf\(d\)/, 'from the same document as the part switches');
});

test('the server reads the Pax switches with the part switches: one read at most every 30 seconds', async () => {
  SV.caForget();
  const db = fakeDb(on(['pa1'], ['neutral'])), t = 1e12;
  assert.deepEqual(J(await SV.caPax(db, t)), { neutral: true, appeals: false, centres: false, eras: false, prize: false });
  assert.equal((await SV.caParts(db, t + 1)).pa1, true);
  await SV.caLevers(db, t + 29e3);
  assert.equal(db.reads, 1, 'one read for the part switches, the levers and the Pax switches');
  db.sw = null;
  assert.equal((await SV.caPax(db, t + 30e3)).neutral, false, 'a switch turned off is heard within 30 seconds');
  assert.equal(db.reads, 2);
  SV.caForget();
});

test('the server gate: pax_off in a real region while the switch is off, ca_off while the part is; open in the Forbidden Reach', async () => {
  for (const [s, p] of PAIRS) {
    SV.caForget();
    const db = fakeDb(null);
    await assert.rejects(SV.paxGate(db, 'meridian', s, p), e => code(e) === 'ca_off', `pax.${s} (${p}) refused while its part is off`);
    SV.caForget(); db.sw = on([p], []);
    await assert.rejects(SV.paxGate(db, 'meridian', s, p), e => code(e) === 'pax_off' && e.code === 'failed-precondition' && e.details.sw === s, `pax.${s} (${p}) refused while its switch is off`);
    await assert.rejects(SV.paxGate(db, '', s, p), e => code(e) === 'pax_off', 'and with no region');
    SV.caForget();
    const r = db.reads;
    await SV.paxGate(db, 'forbidden', s, p);
    assert.equal(db.reads, r, 'the Forbidden Reach reads no switch, even with none kept');
    SV.caForget(); db.sw = on([p], [s]);
    await SV.paxGate(db, 'terra', s, p);
    for (const o of SW.filter(o => o !== s && SV.PAX_SW[o].parts.includes(p))) await assert.rejects(SV.paxGate(db, 'terra', o, p), e => code(e) === 'pax_off', `pax.${o} still dark with pax.${s} on`);
  }
  SV.caForget();
  for (const [s, p] of [['zz', 'pa1'], ['prize', 'pa1'], ['neutral', 'zz'], ['__proto__', 'pa1']])
    await assert.rejects(SV.paxGate(fakeDb(null), 'forbidden', s, p), e => code(e) === 'pax_sw', `${s}/${p} is no Pax feature, even in the Forbidden Reach`);
});

test('a callable op of a Pax feature is refused (pax_off) for a real-region nation, after its part’s own check; any other op reads nothing', async () => {
  /* the steps of caGateOp, with an op of its own until a Pax feature registers one */
  const gate = SV.caGateOpFor(op => op === 'paxTry' ? 'pa1' : SV.caPartOf(op), op => SV.caGroupOf(op), op => op === 'paxTry' ? 'appeals' : SV.caPaxOf(op));
  const me = { uid: 'u1', token: {} }, tester = { uid: 't1', token: { frt: 'u1' } };
  for (const [d, want] of [[null, 'ca_off'], [on(['pa1'], []), 'pax_off'], [on(['pa1'], ['neutral']), 'pax_off'], [on([], ['appeals']), 'ca_off'], [on(['pa1'], ['appeals']), '']]) {
    SV.caForget();
    const p = gate(fakeDb(d, { u1: 'meridian' }), me, 'paxTry');
    if (want) await assert.rejects(p, e => code(e) === want, JSON.stringify(d) + ' → ' + want); else await p;
    SV.caForget();
    await gate(fakeDb(d), tester, 'paxTry');
  }
  SV.caForget();
  const db = fakeDb(null, { u1: 'meridian' });
  for (const op of ['save', 'state', 'battle', 'shop', '', undefined, null, '__proto__']) await gate(db, me, op);
  assert.equal(db.reads, 0, 'no read for any op outside the registry');
  assert.equal(SV.caPaxOf('save'), '');
  /* every Pax op registered today is refused for a real-region nation with its part on and its switch off */
  for (const [s, x] of Object.entries(SV.PAX_SW)) for (const op of x.ops) {
    const p = SV.caPartOf(op);
    assert.ok(x.parts.includes(p), `${op}: its part ${p} is one of pax.${s}’s`);
    assert.equal(SV.caPaxOf(op), s);
    SV.caForget();
    await assert.rejects(SV.caGateOp(fakeDb(on([p], []), { u1: 'meridian' }), me, op), e => code(e) === 'pax_off', op);
    SV.caForget();
    await SV.caGateOp(fakeDb(null), tester, op);
  }
  SV.caForget();
});

test('missions and their realm: the Reach’s carry realm reach, its own computer nations host them, and nobody outside sees them', () => {
  assert.deepEqual([...RL.PAX_REALMS], ['real', 'reach']);
  assert.deepEqual(J(G.PAX_REALMS), J(RL.PAX_REALMS));
  for (const reg of [...REAL, 'forbidden', 'sea', '', undefined]) assert.equal(G.paxRealmOf(reg), RL.paxRealmOf(reg));
  assert.equal(RL.paxRealmOf('forbidden'), 'reach');
  assert.ok(REAL.every(r => RL.paxRealmOf(r) === 'real'));
  /* the hosts: the Reach's own computer nations, and the real regions' */
  const reach = RL.paxHosts('reach'), real = RL.paxHosts('real');
  assert.equal(reach.length, DATA.hidden.npcs.length);
  assert.ok(reach.length >= 6 && reach.every(id => id.startsWith('npc-forbidden-')), 'the Reach’s own');
  assert.ok(real.length >= 100 && real.every(id => !id.startsWith('npc-forbidden-')), 'none of the Reach’s in the real world');
  assert.deepEqual([...RL.paxHosts('elsewhere')], []);
  assert.ok(RL.paxHostOk('reach', reach[0]) && !RL.paxHostOk('reach', real[0]) && RL.paxHostOk('real', real[0]) && !RL.paxHostOk('real', reach[0]));
  for (const h of [undefined, null, '', 'u1', '__proto__']) assert.ok(!RL.paxHostOk('reach', h) && !RL.paxHostOk('real', h));
  /* a new mission takes the realm of the region it is created for, and only that realm's hosts */
  const m = RL.paxMission({ kind: 'flood', host: reach[0] }, 'forbidden');
  assert.deepEqual(m, { kind: 'flood', host: reach[0], realm: 'reach' });
  assert.equal(RL.paxMission({ kind: 'flood', host: real[0] }, 'meridian').realm, 'real');
  assert.equal(RL.paxMission({ kind: 'flood', host: real[0] }, 'sea').realm, 'real', 'the high seas are the real world’s');
  assert.throws(() => RL.paxMission({ host: real[0] }, 'forbidden'), e => code(e) === 'pax_host', 'a real host in the Reach');
  assert.throws(() => RL.paxMission({ host: reach[0] }, 'meridian'), e => code(e) === 'pax_host', 'a Reach host in the real world');
  assert.throws(() => RL.paxMission({ host: 'u1' }, 'forbidden'), e => code(e) === 'pax_host', 'a player, in the Reach');
  assert.throws(() => RL.paxMission({ host: reach[0], realm: 'real' }, 'forbidden'), e => code(e) === 'pax_realm');
  assert.throws(() => RL.paxMission(null, 'forbidden'), e => code(e) === 'pax_mission');
  /* who sees what: each realm its own, and a document with no realm nobody */
  const docs = [{ realm: 'reach' }, { realm: 'real' }, {}, { realm: '' }, { realm: 'Reach' }, { realm: ['reach'] }, null, undefined, 'reach'];
  for (const d of docs) for (const reg of [...REAL, 'forbidden', 'sea', '', undefined]) {
    const want = !!d && typeof d === 'object' && (d.realm === 'reach' ? reg === 'forbidden' : d.realm === 'real' ? reg !== 'forbidden' : false);
    assert.equal(RL.paxSees(reg, d), want, `server ${reg} ${JSON.stringify(d)}`);
    assert.equal(G.paxSees(reg, d), want, `game ${reg} ${JSON.stringify(d)}`);
  }
  for (const r of REAL) assert.equal(RL.paxSees(r, m), false, 'a Reach mission never shows in ' + r);
  assert.equal(RL.paxSees('forbidden', m), true);
  /* read from a database: the Reach's shows the Reach's alone */
  const dbOf = id => ({ databaseId: id, _settings: { databaseId: id } });
  assert.equal(RL.paxRealmOfDb(dbOf('forbidden')), 'reach');
  assert.equal(RL.paxRealmOfDb(dbOf('(default)')), 'real');
  assert.equal(RL.paxSeesDb(dbOf('(default)'), m), false);
  assert.equal(RL.paxSeesDb(dbOf('forbidden'), m), true);
  assert.equal(RL.paxSeesDb(dbOf('forbidden'), { realm: 'real' }), false);
  /* the rules: the same, by the database read */
  assert.match(rules, /function paxSees\(d\) \{\s*return d\.get\('realm', ''\) == \(database == 'forbidden' \? 'reach' : 'real'\);\s*\}/);
});

test('the page holds back a Pax feature’s edicts, honours, pages and map layers where it is off', () => {
  const c = game(), X = c.X;
  /* edicts: every pool asks regionIssueOk */
  const ed = { id: 'pax-try', pax: 'appeals', ca: 'pa1' }, plain = { id: 'plain' };
  assert.equal(X.regionIssueOk(plain), true, 'an edict of no Pax feature is as before');
  assert.equal(X.regionIssueOk(ed), false, 'a Pax edict is out of the pool in a real region');
  c.RCTRL.states = { _ca: on(['pa1'], []) }; assert.equal(X.regionIssueOk(ed), false, 'with its part on and its switch off too');
  c.RCTRL.states = { _ca: on(['pa1'], ['appeals']) }; assert.equal(X.regionIssueOk(ed), true, 'and in, once both are on');
  c.RCTRL.states = {}; c.REG = { id: 'forbidden' }; assert.equal(X.regionIssueOk(ed), true, 'and in the Forbidden Reach');
  assert.equal(X.regionIssueOk({ id: 'x', pax: 'prize', ca: 'pa1' }), false, 'a switch and part that do not go together: nowhere');
  c.REG = { id: 'meridian' };
  /* and safeReq, by the nation's own region: follow-ups and computer nations' laws too */
  const req = { ...ed, req: n => n.ok };
  assert.equal(X.safeReq(req, { reg: 'meridian', ok: true }), false, 'a Pax edict is never due to a real-region nation');
  assert.equal(X.safeReq(req, { reg: 'forbidden', ok: true }), true, 'it is to a Forbidden Reach nation');
  assert.equal(X.safeReq(req, { reg: 'forbidden', ok: false }), false, 'when its own req holds');
  assert.equal(X.safeReq(req, { ok: true }), false, 'a record with no region: the page’s');
  assert.equal(X.safeReq({ id: 'plain', req: n => n.ok }, { reg: 'meridian', ok: true }), true, 'any other edict as before');
  c.RCTRL.states = { _ca: on(['pa1'], ['appeals']) }; assert.equal(X.safeReq(req, { reg: 'terra', ok: true }), true, 'once its part and switch are on');
  c.RCTRL.states = {};
  /* honours: achOn is need() */
  const a = X.paxAch('neutral', 'pa1');
  assert.deepEqual([a.pax, a.ca, a.need()], ['neutral', 'pa1', false]);
  c.RCTRL.states = { _ca: on(['pa1'], ['neutral']) }; assert.equal(a.need(), true);
  assert.equal(X.paxAch('neutral', 'pa1', () => false).need(), false, 'and its own need besides');
  c.RCTRL.states = {};
  /* pages: the nation's page instead */
  assert.equal(X.paxView('appeals', 'pa1', 'paxtry'), 'paxtry');
  c.S.view = 'paxtry'; assert.equal(X.shell(), 'drawn:nation', 'a Pax page where it is off draws the nation’s page');
  c.S.view = 'paxtry'; c.REG = { id: 'forbidden' }; assert.equal(X.shell(), 'drawn:paxtry', 'and itself in the Forbidden Reach');
  c.REG = { id: 'meridian' }; c.S.view = 'trade'; assert.equal(X.shell(), 'drawn:trade', 'any other page as before');
  /* map layers: drawn only where the feature is on */
  let drew = 0, busy = 0;
  const L = X.paxLayer('centres', 'pas', { stage: 'land', kinds: ['main'], draw: () => { drew++; }, busy: () => { busy++; return true; } });
  assert.deepEqual([L.stage, L.kinds, L.pax, L.ca], ['land', ['main'], 'centres', 'pas']);
  assert.equal(X.PAX_LAYERS.at(-1), L, 'registered for the dark checks');
  L.draw({}); assert.equal(L.busy(), false);
  assert.deepEqual([drew, busy, L.n], [0, 0, 0], 'nothing drawn in a real region');
  c.RCTRL.states = { _ca: on(['pas'], ['centres']) }; L.draw({}); assert.equal(L.busy(), true);
  assert.deepEqual([drew, busy, L.n], [1, 1, 1], 'drawn once its part and its switch are on');
});

/* the map's hook lists (0140-round-3.js): a Pax feature adds its layers through paxLayer and every other hook through
   paxHook, written in the push itself. A file is a Pax feature's when it asks a Pax switch, carries a Pax marker or tag,
   or asks a Pax part (pa1, pas, pa2, pal), so a file gated by its part alone, its switch forgotten, is held too */
const HOOK_LAYERS = ['MAP_LAYERS', 'MFX_LAYERS'], HOOK_OTHER = ['MAP_TERR_COL', 'MAP_CONTROLS', 'MAP_LEGEND', 'MAP_PANEL_TOP', 'MAP_PANEL', 'MAP_CLICK', 'MAP_TIP', 'BATTLE_MODS', 'EXP_MODS'];
const PAX_FILE_RX = /\bpax(?:Here|On|Open|View|Layer|Hook|Ach)\(|data-pax="|\bpax:\s*'|\bcaHere\('pa[a-z0-9]'|\bcaOn\([^,()]+,\s*'pa[a-z0-9]'|data-ca="pa[a-z0-9]"/;
function hookProblems(name, text) {
  if (!PAX_FILE_RX.test(text)) return [];
  const out = [], rx = new RegExp('\\b(' + [...HOOK_LAYERS, ...HOOK_OTHER].join('|') + ')\\s*\\.\\s*(push|unshift|splice)\\(\\s*', 'g');
  for (const m of text.matchAll(rx)) {
    const want = HOOK_LAYERS.includes(m[1]) ? 'paxLayer(' : 'paxHook(', at = text.slice(m.index + m[0].length, m.index + m[0].length + want.length);
    if (m[2] === 'splice' || at !== want) out.push(`${name}: ${m[1]}.${m[2]} takes ${want}…) in the ${m[2]} itself`);
  }
  for (const m of text.matchAll(new RegExp('\\b(' + [...HOOK_LAYERS, ...HOOK_OTHER].join('|') + ')\\s*\\[', 'g'))) out.push(`${name}: ${m[1]}[…] = …: add through push`);
  return out;
}

test('every marker and every switch the game asks for is a registered pair; a Pax file adds every map hook through paxLayer or paxHook', () => {
  const ok = (s, p, where) => assert.ok(SW.includes(s) && SV.PAX_SW[s].parts.includes(p), `${where}: pax.${s} with part ${p}`);
  const marks = [...src.matchAll(/data-pax="([^"]*)"/g)];
  for (const m of marks) {
    const before = src.slice(Math.max(0, m.index - 40), m.index), cm = before.match(/data-ca="([^"]*)"\s*$/);
    if (m[1] === '<switch>') continue;
    assert.ok(cm, 'a Pax marker comes with its part, data-ca="<part>" data-pax="<switch>": ' + src.slice(m.index - 40, m.index + 30));
    ok(m[1], cm[1], 'marker');
  }
  for (const re of [/\bpaxHere\('([^']*)',\s*'([^']*)'\)/g, /\bpaxOn\([^,()]+,\s*'([^']*)',\s*'([^']*)'/g, /\bpax(?:View|Layer|Hook|Ach)\('([^']*)',\s*'([^']*)'/g, /\bpax:'([^']*)',\s*ca:'([^']*)'/g])
    for (const m of src.matchAll(re)) if (m[1] !== '<switch>') ok(m[1], m[2], m[0]);
  /* every part file: the gate's own two define the helpers and push no hook */
  const dir = new URL('../game/parts/js/', import.meta.url), bad = [];
  for (const f of readdirSync(dir)) {
    if (f === '2026-12-18-pax-gate.js' || f === '0190-regions-after-load.js') continue;
    const s = readFileSync(new URL(f, dir), 'utf8');
    bad.push(...hookProblems(f, s));
  }
  assert.deepEqual(bad, [], 'every map hook of a Pax file goes through paxLayer or paxHook');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /^(?![\s\S]*\b(MAP_LAYERS|MFX_LAYERS|MAP_TIP|MAP_CLICK|MAP_LEGEND|MAP_PANEL)\.push\()/, 'the gate’s own file adds no hook');
  /* the check itself, on made-up files */
  const T = (body, head = "if(paxHere('appeals','pa1'))x();\n") => hookProblems('t.js', head + body);
  assert.deepEqual(T("MAP_TIP.push(paxHook('appeals','pa1',c=>null));MAP_LAYERS.push(paxLayer('appeals','pa1',{draw(){}}));MFX_LAYERS.push( paxLayer('centres','pas',{draw(){}}));"), []);
  for (const l of [...HOOK_LAYERS, ...HOOK_OTHER]) assert.equal(T(`${l}.push(c=>1);`).length, 1, 'an ungated ' + l);
  assert.equal(T("MAP_LAYERS.push(paxHook('appeals','pa1',()=>1));").length, 1, 'a layer takes paxLayer');
  assert.equal(T("MAP_TIP.push(paxLayer('appeals','pa1',{}));").length, 1, 'a hook takes paxHook');
  assert.equal(T("MAP_LEGEND.unshift(()=>'x');MAP_PANEL.splice(0,0,paxHook('appeals','pa1',()=>''));MAP_CLICK[0]=()=>true;").length, 3, 'unshift, splice and an index');
  assert.equal(T('MAP_TIP.push(c=>1);', "if(caHere('pa1'))x();\n").length, 1, 'a file gated by its Pax part alone is a Pax file');
  assert.equal(T('MAP_TIP.push(c=>1);', '<div data-ca="pas">').length, 1, 'and one with a Pax part’s marker');
  assert.deepEqual(T('MAP_TIP.push(c=>1);', "if(caHere('ca1'))x();\n"), [], 'a Citadel Ares file is held by its own checks');
});

/* computer nations replay their laws from NPC_EPOCH and keep them between visits (2026-12-12-npc-laws-kept.js): a Pax
   edict in their pool would rewrite every computer nation's history when a switch changed, and differ between a pool kept
   before and one made after. So their pool never holds one, in any region and whatever the switches say */
test('computer nations never choose a Pax edict: their pool leaves it out, in every region and with every switch on', () => {
  const part = read('game/parts/js/0120-migration.js'), ast = parse(part, { ecmaVersion: 'latest' });
  const fn = ast.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === 'npcPoolMake');
  assert.ok(fn, 'the game makes the pool in npcPoolMake');
  const code = part.slice(fn.start, fn.end);
  assert.match(code, /ISSUES_RANDOM\.filter\(i=>!i\.pax&&(?:!i\.ca&&)?regionIssueOk\(i\)&&/, 'the first thing it asks (with Doctrina’s !i.ca beside it, #960)');
  const plain = { id: 'plain', q: 'A question', o: [{ t: 'Yes', fx: '', e: { happy: 1 } }] }, pax = { ...plain, id: 'pax-try', pax: 'appeals', ca: 'pa1' };
  const make = vm.runInNewContext(code + ';npcPoolMake', { ISSUES_RANDOM: [plain, pax], NPCS: [{ name: 'Vellmark', demonym: 'Vellish', capital: 'Oskar' }], NPC_FX_RX: /\{NB\}/, NPC_SKIP_RX: /geo\(/, reqText: () => '', regionIssueOk: () => true, RegExp });
  assert.deepEqual(make().map(i => i.id), ['plain'], 'left out though the region lets it in (the Forbidden Reach, or every switch on)');
  /* and the key the kept pool is filed under does not hold the switches: it does not need to */
  assert.doesNotMatch(read('game/parts/js/2026-12-12-npc-laws-kept.js').match(/function npcKeyOf\(\)\{[^}]*\}/)[0], /pax|_ca|caLive/);
});

test('the page’s hooks are in place: every edict pool and check, every page drawn, and Admin › Forbidden Reach', () => {
  for (const f of ['regionIssueOk', 'safeReq', 'shell']) {
    assert.match(PAX_FILE, new RegExp('^' + f + '=\\(f=>function\\([^)]*\\)\\{[^\\n]*paxHere|^' + f + '=\\(f=>function\\([^)]*\\)\\{[^\\n]*paxOn', 'm'), f + ' is wrapped');
    assert.match(src, new RegExp('\\bfunction ' + f + '\\('), f + ' is a function of the game, which the Pax file wraps');
  }
  /* the game's edict checks: every pool and chain asks safeReq, and safeReq is the one place that reads an edict's req */
  assert.equal([...src.matchAll(/\bis\.req\(n\)|\bi\.req\(n\)/g)].length, 1, 'an edict’s req is read in safeReq alone');
  assert.match(src, /\+\(typeof paxAdmSection==='function'\?paxAdmSection\(\):''\)\+\(typeof caLvSection==='function'\?caLvSection\(\):''\)/, 'the Pax switches between the part switches and the levers');
});

test('Admin › Forbidden Reach lists the Pax switches, read only, and where each runs', () => {
  const c = game();
  let h = c.X.paxAdmSection();
  assert.equal((h.match(/<tr data-pax-sw=/g) || []).length, SW.length, 'a row a switch');
  for (const s of SW) assert.match(h, new RegExp(`<tr data-pax-sw="${s}"><td>[^<]+</td><td><code>pax\\.${s}</code></td>[\\s\\S]*?<td>Off</td><td>The Forbidden Reach only</td></tr>`));
  assert.match(h, /All of them are off in the real regions/);
  assert.doesNotMatch(h, /data-ca="|data-pax="/, 'the admin’s list is not itself a marker');
  assert.doesNotMatch(h, /<button|data-act=/, 'read only: the go-live turns them on');
  c.RCTRL.states = { _ca: on(['pa2'], ['prize']) };
  h = c.X.paxAdmSection();
  assert.match(h, /On in the real regions: 1 of 5/);
  assert.match(h, /<tr data-pax-sw="prize">[\s\S]*?<b>On<\/b><\/td><td>The Forbidden Reach and every real region<\/td>/);
  c.RCTRL.states = { _ca: on([], ['appeals']) };
  assert.match(c.X.paxAdmSection(), /<tr data-pax-sw="appeals">[\s\S]*?<td>The Forbidden Reach \(its parts are not live yet\)<\/td>/);
  c.RCTRL.states = { _ca: on(['pa1'], ['appeals']) };
  assert.match(c.X.paxAdmSection(), /<td>Every real region for pa1; the Forbidden Reach alone for pas, pa2, pal<\/td>/);
});

/* the Pax numbers (#785's config): the game's copy of the config's reading, lifted out of its source */
function gameCfg(pub, docs) {
  const part = read('game/parts/js/2026-12-12-ca-config.js'), ast = parse(part, { ecmaVersion: 'latest' }), names = ['caCfgBad', 'caCfgEff', 'caCfgVals', 'caCfg'];
  const fns = ast.body.filter(n => n.type === 'FunctionDeclaration' && names.includes(n.id.name)).map(n => part.slice(n.start, n.end));
  assert.equal(fns.length, names.length, 'the game reads its numbers with ' + names.join(', '));
  return vm.runInNewContext(`var CA_CFG_PUB=${JSON.stringify(pub)};var CACFG={docs:DOCS,memo:Object.create(null)};` + fns.join('\n') + ';({caCfg})', { Object, Number, Array, JSON, DOCS: docs });
}

test('the Pax numbers: keyed pax.<feature>.<what> in Pax’s own parts, and the game reads the same values as the server', () => {
  const e = { type: 'int', min: 1, max: 10, label: 'L' };
  const named = (entries, msg) => { const bad = C.checkSchema({ entries }, SV.CA_PARTS); assert.ok(bad.some(m => m.includes(msg)), `${JSON.stringify(entries)} → ${bad.join(' | ')}`); };
  named({ 'appeals.open': { ...e, part: 'pa1' } }, 'a number of Pax Aeterna is keyed pax.<feature>.<what>');
  named({ 'pax.appeals.open': { ...e, part: 'ca1' } }, 'only a number of Pax Aeterna');
  for (const s of SW) named({ ['pax.' + s]: { ...e, part: 'pa1' } }, 'pax.<word> alone is a Pax switch');
  assert.deepEqual(C.checkSchema({ entries: { 'pax.appeals.open': { ...e, part: 'pa1' }, 'pax.prize.purse': { ...e, part: 'pa2' } } }, SV.CA_PARTS), []);
  assert.deepEqual(C.checkSchema(SCHEMA, SV.CA_PARTS), [], 'the file keeps the rule');
  for (const [k, x] of Object.entries(C.ENTRIES)) assert.equal(k.startsWith('pax.'), C.isPaxPart(x.part), k);
  /* every Pax number of the file, and one of each kind in each Pax part, read by the game and the server alike */
  const TRY = {
    'pax.appeals.open': { part: 'pa1', type: 'int', min: 1, max: 4, def: 4, label: 'Appeals open at once' },
    'pax.neutral.days': { part: 'pa1', type: 'num', min: 0, max: 30, label: 'Days to enter neutrality' },
    'pax.centres.cover': { part: 'pas', type: 'nums', min: 0, max: 1, len: [2, 3], rising: true, def: [0.1, 0.2], label: 'Cover' },
    'pax.prize.on': { part: 'pa2', type: 'bool', def: false, label: 'A yes or no' },
    'pax.eras.years': { part: 'pal', type: 'ints', min: 1, max: 100, label: 'Years' },
  };
  const own = Object.fromEntries(Object.entries(C.ENTRIES).filter(([k]) => k.startsWith('pax.')));
  const ENT = { ...TRY, ...own }, pub = C.publicEntries(ENT);
  assert.deepEqual(C.checkSchema({ entries: ENT }, SV.CA_PARTS), []);
  assert.deepEqual(Object.keys(pub).sort(), Object.keys(ENT).filter(k => ENT[k].secret !== true).sort(), 'the game is given every Pax number players may see');
  const VALS = [undefined, null, true, false, 0, 1, 3, 4, 5, 2.5, 31, -1, [0.1, 0.2], [0.2, 0.1], [0.1, 0.2, 0.3], [1, 50], [], '4', NaN];
  for (const v of VALS) for (const k of Object.keys(ENT)) {
    const over = { [k]: v }, srv = C.effective(ENT, over);
    const docs = Object.fromEntries(PAXP.map(p => [p, C.pubDoc(ENT, over, p, 2, 1)]));
    const g = gameCfg(pub, docs);
    for (const key of Object.keys(pub)) assert.deepEqual(J(g.caCfg(key) ?? null), J(srv[key]), `${key} with ${k} = ${JSON.stringify(v)}`);
  }
});
