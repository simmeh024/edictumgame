// The ship-dark gate (docs/forbidden-reach.md › The ship-dark gate; part 0, PR 2): every part of Operation Citadel Ares,
// Pax Aeterna and Doctrina Imperii is on in the Forbidden Reach, and in a real region only once its own switch is on
// (regionStatus/_ca {parts: {<part>: true}}). The game (between the ca-core marks in game/edictum.html), the server
// (functions/ca-gate.js) and the rules (caParts() in firestore.rules) keep one registry and answer the same for every
// region and part; with no switch document nothing changes for any real player; the callables pass every op through the
// gate before they dispatch, and an op that is not part of the update costs no read. The rules' own answers are in
// test/ca-rules.test.mjs, and a real-region nation played in the browser in the suite ca-dark.
//   node --test test/ca-dark.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as SV from '../functions/ca-gate.js';
import { FR_REGION } from '../functions/forbidden.js';
import { gameSource } from '../game/source.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource(), rules = read('firestore.rules');
const J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'game/edictum.html has ' + a); return src.slice(i, j); };
/* the game's gate, from its first mark to the probe: the registry, caOn, and the page's reading of the switches */
const BLOCK = cut('/* ca-core */', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca=");
function game(ctx = {}) {
  const c = vm.createContext({ RCTRL: { states: {} }, REG: { id: 'meridian' }, esc: s => String(s).replace(/[&<>"]/g, ''), ...ctx });
  vm.runInContext(BLOCK.replace(/^const /gm, 'var ') + '\nthis.X={CA_REG,CA_DOC,CA_PARTS,CA_OPS,CA_FIELDS,caPartsOf,caOn,caLive,caHere,caAdmSection};', c);
  return c;
}
const G = game().X;
const KEYS = Object.keys(SV.CA_PARTS);
const REAL = DATA.regions.map(R => R.id);
const rulesRegions = rules.match(/function region\(r\) \{\s*return r in \[([\s\S]*?)\];/);
const rulesParts = rules.match(/function caParts\(\) \{\s*return \[([^\]]*)\];/);
const list = s => s.split(',').map(x => x.trim().replace(/^'|'$/g, '')).filter(Boolean);
/* a stand-in for Firestore that counts its reads: the switches' document, and each nation's region */
function fakeDb(sw, regs = {}) {
  const db = { reads: 0, sw };
  db.doc = path => ({ path, get: async () => { db.reads++; const d = path === SV.CA_DOC ? db.sw : null; return { exists: d != null, data: () => d }; } });
  db.getAll = async (...refs) => refs.filter(r => r && r.path).map(r => { db.reads++; const uid = r.path.split('/')[1], reg = regs[uid]; return { exists: reg !== undefined, get: k => k === 'reg' ? reg : undefined }; });
  return db;
}
const code = e => e && e.details && e.details.code;

test('one registry: the game, the server and the rules have the same parts, ops and fields', () => {
  assert.deepEqual(J(G.CA_PARTS), J(SV.CA_PARTS), 'the parts and their names');
  assert.deepEqual(J(G.CA_OPS), J(SV.CA_OPS), 'the ops of each part');
  assert.deepEqual(J(G.CA_FIELDS), J(SV.CA_FIELDS), 'the record fields of each part');
  assert.ok(rulesParts, 'firestore.rules has caParts()');
  assert.deepEqual(list(rulesParts[1]), KEYS, 'the rules list the same parts, in the same order');
  assert.deepEqual(KEYS, ['ca1', 'ca2', 'ca3', 'ca4', 'ca5', 'ca6', 'ca7', 'pa1', 'pas', 'pa2', 'pal', 'di1', 'di2', 'dil']);
  for (const k of KEYS) {
    assert.match(k, /^[a-z]{2}[a-z0-9]$/, 'a short key, stored in the switches’ document: ' + k);
    assert.ok(typeof SV.CA_PARTS[k] === 'string' && SV.CA_PARTS[k].length > 10, 'a name for ' + k);
    assert.ok(Array.isArray(SV.CA_OPS[k]) && Array.isArray(SV.CA_FIELDS[k]), 'ops and fields for ' + k);
  }
  for (const reg of [SV.CA_OPS, SV.CA_FIELDS]) {
    const all = Object.values(reg).flat();
    assert.ok(all.every(x => typeof x === 'string' && /^[A-Za-z][A-Za-z0-9]*$/.test(x)), 'plain names');
    assert.equal(new Set(all).size, all.length, 'no op or field belongs to two parts');
  }
  assert.ok(Object.isFrozen(SV.CA_PARTS) && Object.isFrozen(SV.CA_OPS) && Object.values(SV.CA_OPS).every(Object.isFrozen), 'the server’s registry cannot be changed at run time');
  assert.equal(SV.CA_REG, 'forbidden'); assert.equal(G.CA_REG, SV.CA_REG); assert.equal(FR_REGION, SV.CA_REG, 'the same region as the role’s');
  assert.equal(SV.CA_DOC, 'regionStatus/' + G.CA_DOC, 'one switches’ document');
  assert.equal((rules.match(/documents\/regionStatus\/_ca\)/g) || []).length, 3, 'the rules read the same document (caOn twice, paxOn once)');
});

test('the docs name every part', () => {
  const doc = read('docs/forbidden-reach.md');
  for (const k of KEYS) assert.ok(doc.includes('`' + k + '`'), 'docs/forbidden-reach.md names ' + k);
  assert.ok(doc.includes('### How to gate a feature'), 'and say how to gate a feature');
});

test('with no switch document, every part is dark in all 39 real regions and on in the Forbidden Reach', () => {
  assert.equal(REAL.length, 39);
  assert.ok(!REAL.includes(SV.CA_REG), 'the Forbidden Reach is no real region');
  assert.ok(rulesRegions, 'firestore.rules lists the real regions');
  assert.deepEqual([...list(rulesRegions[1])].sort(), [...REAL].sort(), 'the rules’ regions are the server’s');
  for (const doc of [undefined, null]) {
    const g = G.caPartsOf(doc), s = SV.caPartsOf(doc);
    assert.deepEqual(J(g), Object.fromEntries(KEYS.map(k => [k, false])));
    for (const reg of REAL) for (const k of KEYS) {
      assert.equal(G.caOn(reg, k, g), false, `game: ${k} dark in ${reg}`);
      assert.equal(SV.caOn(reg, k, s), false, `server: ${k} dark in ${reg}`);
    }
    for (const k of KEYS) assert.ok(G.caOn('forbidden', k, g) && SV.caOn('forbidden', k, s), k + ' on in the Forbidden Reach');
  }
  /* the page before the regions' status has come, and with it absent */
  const c = game();
  for (const reg of REAL) for (const k of KEYS) assert.equal(c.X.caOn(reg, k), false);
  for (const k of KEYS) { assert.equal(c.X.caHere(k), false); c.REG = { id: 'forbidden' }; assert.equal(c.X.caHere(k), true); c.REG = { id: 'meridian' }; }
  c.REG = undefined; assert.equal(c.X.caHere('ca1'), false, 'no region, nothing on');
});

test('the game and the server answer the same for every region, part and switch document', () => {
  const regions = [...REAL, 'forbidden', 'Forbidden', '', undefined, null, 'nowhere', '_ca'];
  const parts = [...KEYS, 'zz', '', undefined, null, 'CA1', '__proto__', 'constructor', 'toString', 'hasOwnProperty'];
  const docs = [undefined, null, {}, { t: 1 }, { parts: null }, { parts: [] }, { parts: ['ca1'] }, { parts: 'ca1' }, { parts: {} },
    { parts: { ca1: 'true' } }, { parts: { ca1: 1 } }, { parts: { ca1: false } }, { parts: { zz: true } }, JSON.parse('{"parts":{"__proto__":true,"constructor":true}}'),
    ...KEYS.map(k => ({ parts: { [k]: true }, t: 2 })), { parts: Object.fromEntries(KEYS.map(k => [k, true])), t: 3 }];
  let n = 0;
  for (const d of docs) {
    const g = G.caPartsOf(d), s = SV.caPartsOf(d);
    assert.deepEqual(J(g), J(s), 'the same switches from ' + JSON.stringify(d));
    for (const reg of regions) for (const k of parts) {
      const want = KEYS.includes(k) && (reg === 'forbidden' || !!(d && d.parts && typeof d.parts === 'object' && !Array.isArray(d.parts) && Object.prototype.hasOwnProperty.call(d.parts, k) && d.parts[k] === true));
      assert.equal(G.caOn(reg, k, g), want, `game ${reg} ${k} ${JSON.stringify(d)}`);
      assert.equal(SV.caOn(reg, k, s), want, `server ${reg} ${k} ${JSON.stringify(d)}`);
      n++;
    }
  }
  assert.ok(n > 5000);
  /* one part's switch turns on that part only */
  for (const k of KEYS) {
    const s = SV.caPartsOf({ parts: { [k]: true } });
    for (const reg of REAL) for (const o of KEYS) assert.equal(SV.caOn(reg, o, s), o === k);
  }
});

test('the page hears the switches with the regions’ status: no read of its own, worked out again only when they change', () => {
  const c = game();
  assert.equal(c.X.caHere('ca2'), false);
  const before = c.X.caLive();
  assert.equal(c.X.caLive(), before, 'the same answer while the document is the same');
  c.RCTRL.states = { meridian: { enabled: true }, _ca: { parts: { ca2: true }, t: 1 } };
  assert.equal(c.X.caHere('ca2'), true, 'a switch turned on reaches the open page');
  assert.equal(c.X.caHere('ca1'), false, 'and only its own part');
  assert.equal(c.X.caOn('greywater', 'ca2'), true);
  c.RCTRL.states = { meridian: { enabled: true } };
  assert.equal(c.X.caHere('ca2'), false, 'and turned off, it is dark again');
  /* the game reads the switches nowhere else: no document or collection of its own */
  assert.doesNotMatch(src, /\.(doc|collection)\([^)]*(_ca\b|CA_DOC|caSwitch)/, 'no read of the switches of its own');
  assert.match(BLOCK, /RCTRL\.states\[CA_DOC\]/);
  assert.match(src, /db\.collection\('regionStatus'\)\.get\(\)/, 'the regions’ status the page already reads');
});

test('every data-ca marker and every part the game asks for is a registered part', () => {
  const marks = [...src.matchAll(/data-ca="([^"]*)"/g)].map(m => m[1]).filter(m => m !== '<part>');
  const asked = [...src.matchAll(/\bcaHere\('([^']*)'\)/g), ...src.matchAll(/\bcaOn\([^,()]+,\s*'([^']*)'/g)].map(m => m[1]);
  for (const k of [...marks, ...asked]) assert.ok(KEYS.includes(k), 'a registered part: ' + k);
});

test('the server gate: ca_off in a real region while the part is off; open in the Forbidden Reach, and once the switch is on', async () => {
  for (const k of KEYS) {
    SV.caForget();
    const db = fakeDb(null);
    await assert.rejects(SV.caGate(db, 'meridian', k), e => code(e) === 'ca_off' && e.code === 'failed-precondition', k + ' refused in a real region');
    await assert.rejects(SV.caGate(db, '', k), e => code(e) === 'ca_off', k + ' refused with no region');
    const r = db.reads;
    await SV.caGate(db, 'forbidden', k);
    assert.equal(db.reads, r, 'the Forbidden Reach reads no switch');
    SV.caForget(); db.sw = { parts: { [k]: true }, t: 1 };
    await SV.caGate(db, 'terra', k);
    for (const o of KEYS.filter(o => o !== k)) await assert.rejects(SV.caGate(db, 'terra', o), e => code(e) === 'ca_off', o + ' still dark with ' + k + ' on');
  }
  SV.caForget();
  await assert.rejects(SV.caGate(fakeDb(null), 'forbidden', 'zz'), e => code(e) === 'ca_part', 'an unknown part is refused even in the Forbidden Reach');
});

test('the switches are read at most every 30 seconds by an instance', async () => {
  SV.caForget();
  const db = fakeDb({ parts: { ca1: true } }), t = 1e12;
  assert.equal((await SV.caParts(db, t)).ca1, true);
  await SV.caParts(db, t + 29e3);
  assert.equal(db.reads, 1);
  db.sw = null;
  assert.equal((await SV.caParts(db, t + 30e3)).ca1, false, 'a switch turned off is heard within 30 seconds');
  assert.equal(db.reads, 2);
  SV.caForget();
});

test('an op that is not part of the update reads nothing; a test account is in the Forbidden Reach', async () => {
  SV.caForget();
  const db = fakeDb(null, { u1: 'meridian' });
  for (const op of ['save', 'authorizeSave', 'state', 'battle', 'siege', 'recover', 'shop', 'setFr', 'frRoles', 'player', '', undefined, null, 7, '__proto__', 'constructor'])
    await SV.caGateOp(db, { uid: 'u1', token: {} }, op);
  assert.equal(db.reads, 0, 'no read for any op outside the registry');
  assert.equal(SV.caPartOf('save'), '');
  assert.equal(await SV.caRegionOf(db, { uid: 't1', token: { frt: 'u1' } }), 'forbidden');
  assert.equal(db.reads, 0, 'a test account’s region needs no read');
  assert.equal(await SV.caRegionOf(db, { uid: 'u1', token: {} }), 'meridian');
  assert.equal(await SV.caRegionOf(db, { uid: 'nobody', token: {} }), '', 'no nation, no region');
  assert.equal(await SV.caRegionOf(db, null), '');
  /* every op registered today is refused for a real-region nation, and passes for a test account */
  const ops = Object.entries(SV.CA_OPS).flatMap(([k, l]) => l.map(op => [k, op]));
  for (const [k, op] of ops) {
    SV.caForget();
    assert.equal(SV.caPartOf(op), k);
    await assert.rejects(SV.caGateOp(fakeDb(null, { u1: 'meridian' }), { uid: 'u1', token: {} }, op), e => code(e) === 'ca_off', op);
    await SV.caGateOp(fakeDb(null), { uid: 't1', token: { frt: 'u1' } }, op);
  }
});

test('every callable passes its op through the gate before it dispatches', () => {
  const at = (file, from, call, first) => {
    const s = read('functions/' + file), i = s.indexOf(from), g = s.indexOf(call, i), f = s.indexOf(first, i);
    assert.ok(i >= 0, file + ' has ' + from);
    assert.ok(g > i && f > g, `${file}: ${call} comes before ${first}`);
    assert.match(s, /import \{ caGateOp(, \w+)* \} from '\.\/ca-gate\.js';/, file + ' imports the gate');
  };
  at('civic.js', 'export const civic = onCall(', 'await caGateOp(getFirestore(), req.auth, op);', "if (op === 'xmClock')");
  at('accounts.js', 'export const accounts = onCall(', 'await caGateOp(db, req.auth, d.op);', "if (d.op === 'recover')");
  at('admin.js', 'export const adminConsole = onCall(', 'await caGateOp(db, req.auth, d.op);', 'if (req.auth.token.admin !== true)');
  at('index.js', 'export const referee = onCall(', 'await caGateOp(db, req.auth, data.op);', "if (data.op === 'battle')");
});

test('Admin › Forbidden Reach lists the switches, read only', () => {
  const c = game({ RCTRL: { states: {} } });
  let h = c.X.caAdmSection();
  assert.equal((h.match(/<tr data-ca-part=/g) || []).length, KEYS.length, 'a row a part');
  assert.match(h, /All of them are off in the real regions/);
  assert.doesNotMatch(h, /<b>On<\/b>/);
  assert.doesNotMatch(h, /data-ca="/, 'the admin’s list is not itself a marker');
  assert.doesNotMatch(h, /<button|data-act=/, 'the gate’s own list is read only: the go-live switch is below it (game/parts/js/2026-12-12-ca-golive.js)');
  c.RCTRL.states = { _ca: { parts: { pa1: true } } };
  h = c.X.caAdmSection();
  assert.match(h, /On in the real regions: 1 of 14/);
  assert.match(h, /<tr data-ca-part="pa1">[\s\S]*?<b>On<\/b>/);
  /* (the tester tools' panel, part 0 PR 12, sits between the testers and the switches) */
  assert.match(src, /admShell\('admin-forbidden',head\+list\+\(typeof frtPortal==='function'\?frtPortal\(rows\):''\)\+\(typeof caAdmSection==='function'\?caAdmSection\(\):''\)\)/);
});

/* an op that is in the gate's list and has its handler, but is not among the requests civic takes, is refused before either is
   asked (caWarnMe, #859: every unit test of its handler passed) */
test('civic takes every op of the gate and hands it on', async () => {
  const civic = read('functions/civic.js'), line = civic.split('\n').find(l => l.startsWith('  if (!CIVIC_OPS.has(op)') && l.includes('Unknown request.'));
  assert.ok(line, 'the one line that refuses an unknown request');
  const from = new Map([...civic.matchAll(/^import \{([^}]*)\} from '(\.\/ca-[\w-]+\.js)';$/gm)].flatMap(m => m[1].split(',').map(n => [n.trim(), m[2]])));
  const takes = [];
  for (const [, name] of line.matchAll(/!(is\w+)\(op\)/g)) if (from.has(name)) takes.push([name, (await import('../functions/' + from.get(name).slice(2)))[name]]);
  /* caResolve is the accounts callable's (functions/index.js) */
  for (const op of Object.values(SV.CA_OPS).flat().filter(o => o !== 'caResolve')) {
    const by = takes.filter(([, f]) => f(op)).map(([n]) => n); assert.ok(by.length, `civic refuses ${op} as an unknown request`);
    assert.ok(by.some(n => new RegExp(String.raw`if \(${n}\(d\.op\)\) return `).test(civic)), `${op} has a handler`);
  }
});
