// Doctrina Imperii behind the gate (#960; docs/doctrina-gate.md): in a real region, before its switch, nothing of Doctrina
// is written or shown. Its two parts, di1 (the identity layer, live with the update) and di2 (doctrines and modifiers, with
// their own switch), each have a lever beside the part switch (gov, doc). Here, for every real region, part and switch:
//   - the record's fields (gv, ih, inm; dc, dct): the server saves them only where their part is on and never takes one
//     away (functions/ca-gate.js caHold, through every save in functions/civic.js); the game keeps them at load as saved,
//     in the shared half, and makes none up;
//   - old saves need no migration: a record without gv is settled in its current category since the switch, and one
//     without dc holds no doctrine, alike in the game and on the server (functions/gov-rules.js);
//   - edicts (docMark): in no pool of a real region while dark, in the Forbidden Reach always;
//   - names (docName) and page lines (docLine): today's name and nothing while dark; no name of Doctrina anywhere in the
//     game outside Doctrina's own files.
// The rules' side is test/doctrina-rules.test.mjs, the save through the Functions emulator test/doctrina-save.test.mjs,
// and a real region's nation in the browser the suite ca-dark.
//   node --test test/doctrina-gate.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import * as SV from '../functions/ca-gate.js';
import * as GR from '../functions/gov-rules.js';
import * as ST from '../functions/stats.js';
import { gameSource } from '../game/source.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource(), rules = read('firestore.rules'), shim = read('src/shim.js'), civic = read('functions/civic.js');
const J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game has ' + a); return src.slice(i, j); };
const CORE = cut('/* ca-core */', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca=");
const DOC = cut('/* ───────── Doctrina Imperii behind the gate', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.doc=");
const RIO = cut('var MER_ONLY=null;', 'function regText(');
const CATS = cut('const CATS = [', '];') + '];', CLS = cut('const LVL = ', 'function income(');
/* the game's gate, Doctrina's file, the regions' edict filter and the Bureau's classification, in a context of their own */
function game(ctx = {}) {
  const c = vm.createContext({ RCTRL: { states: {} }, REG: { id: 'meridian' }, REG_MER: false, NPCS_MER: [{ name: 'Lucanta', demonym: 'Lucantan', capital: 'Port Lucan' }],
    ISSUES: [], ISSUE_BY_ID: {}, ISSUES_RANDOM: [], NORM_HOOKS: [], window: {}, esc: s => String(s), ...ctx });
  vm.runInContext([CATS, CLS, CORE, RIO, DOC].join('\n').replace(/^const /gm, 'var ') + `
this.X={CATS,classify,CA_FIELDS,CA_GROUPS,caSinceOf,caSinceLive,caIssueOn,regionIssueOk,DOC_LV,DOC_KEEP,GV_CATS,GV_NONE,docOn,docHere,docLine,docName,docMark,docGv,docDc,gvOf,dcOf};`, c);
  return c;
}
const REAL = DATA.regions.map(R => R.id), PARTS = ['di1', 'di2'];
const FIELDS = { di1: ['gv', 'ih', 'inm'], di2: ['dc', 'dct'] }, ALL = [...FIELDS.di1, ...FIELDS.di2];
const sw = (parts = {}, lv = {}, since = {}) => ({ parts, lv, since, t: 1 });
/* a value of each field, as Doctrina's builders will write them */
const VAL = { gv: { c: 4, o: 13, t: 1.8e12, p: -1, pt: 1.79e12 }, ih: [[1.8e12, 'found', 13, 0]], inm: { 'mil.guard': ['royal', 'guard', 'north'] },
  dc: { k: 'armedNeutrality', f: '', t: 1.8e12, pt: 0 }, dct: { armedNeutrality: 3 } };

test('Doctrina’s two parts: their fields and their levers, the same in the game and on the server', () => {
  const G = game().X;
  assert.deepEqual(J(SV.CA_FIELDS.di1), FIELDS.di1, 'R1, the identity layer: the settled government, the history, the names built');
  assert.deepEqual(J(SV.CA_FIELDS.di2), FIELDS.di2, 'R2: the doctrine and the days held');
  assert.deepEqual(J(SV.CA_FIELDS.dil), []);
  assert.deepEqual(J(G.CA_FIELDS), J(SV.CA_FIELDS), 'one registry');
  for (const f of ALL) assert.equal(SV.caFieldPart(f), FIELDS.di1.includes(f) ? 'di1' : 'di2');
  for (const f of ['name', 'reg', 'gov', 'g', '', undefined, '__proto__', 'constructor']) assert.equal(SV.caFieldPart(f), '', 'no part for ' + f);
  /* the levers, one a part: the identity layer, which goes live with the update, and doctrines and modifiers, with theirs */
  assert.deepEqual(J(G.DOC_LV), { di1: 'gov', di2: 'doc' });
  for (const [p, g] of Object.entries(G.DOC_LV)) {
    assert.deepEqual(J(SV.CA_GROUPS[g].parts), [p], g + ' is ' + p + '’s alone');
    assert.match(SV.CA_GROUPS[g].n, /^Doctrina: /);
  }
  for (const f of ALL) assert.equal(SV.caFieldLever(f), FIELDS.di1.includes(f) ? 'gov' : 'doc', f + ' answers to its part’s lever too');
  for (const f of ['name', 'reg', '', undefined, '__proto__']) assert.equal(SV.caFieldLever(f), '');
  assert.deepEqual(Object.keys(G.DOC_KEEP).sort(), [...ALL].sort(), 'each field is kept at load');
  /* the lists that read them from the shared half alone: the shim's (every page) and the Statistics page's */
  assert.deepEqual(JSON.parse(shim.match(/var SHARED_ONLY = (\[[^\]]*\]);/)[1].replace(/'/g, '"')), ALL, 'src/shim.js SHARED_ONLY');
  assert.deepEqual(J(ST.SHARED_ONLY), ALL, 'functions/stats.js SHARED_ONLY');
  /* all in the shared half (others see names, doctrines and history): not among the private or own keys of src/shim.js */
  const priv = new Set([...[...shim.matchAll(/\[([^[\]]*)\]\.forEach\(function \(k\) \{ NX_KEYS\[k\] = 1; \}\)/g)].flatMap(m => m[1].split(',').map(s => s.trim().replace(/^'|'$/g, ''))),
    ...[...shim.matchAll(/NX_KEYS\.([A-Za-z0-9_]+)\s*=/g)].map(m => m[1]), ...(shim.match(/var OWN_KEYS = \{([^}]*)\}/)[1].match(/[A-Za-z0-9_]+(?=:)/g))]);
  assert.ok(priv.size > 100 && priv.has('inbox') && priv.has('dm'), 'read the shim’s halves');
  for (const f of ALL) assert.ok(!priv.has(f), f + ' is in the shared half');
});

test('with no switch document, Doctrina is dark in all 39 real regions and on in the Forbidden Reach; each part and lever on its own', () => {
  const c = game(), X = c.X;
  assert.equal(REAL.length, 39);
  for (const reg of REAL) for (const p of PARTS) assert.equal(X.docOn(reg, p), false, `${p} dark in ${reg}`);
  for (const p of PARTS) assert.equal(X.docOn('forbidden', p), true, p + ' on in the Forbidden Reach');
  for (const p of ['dil', 'ca1', 'pa1', 'zz', '', undefined, null, '__proto__', 'constructor', 'gov'])
    for (const reg of ['meridian', 'forbidden']) assert.equal(X.docOn(reg, p), false, `${String(p)} is no part of Doctrina’s gate`);
  const at = (d, reg) => PARTS.filter(p => (c.RCTRL.states = { _ca: d }, X.docOn(reg, p))).join();
  for (const reg of REAL) {
    assert.equal(at(sw({ di1: true }), reg), 'di1', 'the identity layer’s switch opens it alone');
    assert.equal(at(sw({ di2: true }), reg), 'di2', 'and the doctrines’ switch, theirs');
    assert.equal(at(sw({ di1: true, di2: true }), reg), 'di1,di2');
    assert.equal(at(sw({ di1: true, di2: true }, { gov: 'reach' }), reg), 'di2', 'gov in the Forbidden Reach alone');
    assert.equal(at(sw({ di1: true, di2: true }, { doc: 'off' }), reg), 'di1', 'doc off');
    assert.equal(at(sw({}, {}), reg), '');
    assert.equal(at(sw({ di1: 'true', di2: 1 }), reg), '', 'only true is on');
  }
  assert.equal(at(sw({}, { gov: 'reach', doc: 'reach' }), 'forbidden'), 'di1,di2', 'a lever never opens what its part has not, nor closes the Reach with reach');
  assert.equal(at(sw({}, { gov: 'off' }), 'forbidden'), 'di2', 'off is off in the Forbidden Reach too');
  /* the nation on this page */
  c.RCTRL.states = {};
  for (const reg of REAL) { c.REG = { id: reg }; assert.equal(X.docHere('di1') || X.docHere('di2'), false); }
  c.REG = { id: 'forbidden' }; assert.ok(X.docHere('di1') && X.docHere('di2'));
  c.REG = undefined; assert.equal(X.docHere('di1'), false, 'no region, nothing on');
});

test('a line of Doctrina on a page (the Government page, the Museum): nothing while dark, marked data-ca where it shows', () => {
  const c = game(), X = c.X, line = '<p class="hint">Classified as Moralistic Democracy since Tuesday.</p>';
  for (const reg of REAL) for (const p of PARTS) {
    c.REG = { id: reg };
    assert.equal(X.docLine(p, line), '', `${p} shows nothing in ${reg}`);
    assert.equal(X.docLine(p, 'Operational. Skin forming normally.'), '');
    assert.equal(X.docLine(p, line, 'forbidden'), line.replace('<p ', `<p data-ca="${p}" `), 'another region’s nation: its own region decides');
  }
  c.REG = { id: 'forbidden' };
  assert.equal(X.docLine('di1', line), '<p data-ca="di1" class="hint">Classified as Moralistic Democracy since Tuesday.</p>');
  assert.equal(X.docLine('di2', '  <li>Armed Neutrality</li>'), '  <li data-ca="di2">Armed Neutrality</li>');
  assert.equal(X.docLine('di1', '<section>x</section><p>y</p>'), '<section data-ca="di1">x</section><p>y</p>', 'the first element marks the line');
  assert.equal(X.docLine('di1', 'Operational. Skin forming normally.'), '<span data-ca="di1">Operational. Skin forming normally.</span>', 'text alone is wrapped');
  for (const h of ['', null, undefined]) assert.equal(X.docLine('di1', h), '');
  assert.equal(X.docLine('ca1', line), '', 'only Doctrina’s parts');
  assert.equal(X.docLine('dil', line), '');
  c.REG = { id: 'meridian' }; c.RCTRL.states = { _ca: sw({ di1: true }) };
  assert.match(X.docLine('di1', line), /^<p data-ca="di1" /, 'switched on, it shows in the real regions');
  assert.equal(X.docLine('di2', line), '', 'and di2 still waits for its own');
});

test('a name of Doctrina: today’s name while dark; the Ministry of Custard is not listed', () => {
  const c = game(), X = c.X;
  for (const reg of REAL) {
    c.REG = { id: reg };
    assert.equal(X.docName('di1', 'The Royal Guard', 'The Guard'), 'The Guard', 'today’s name in ' + reg);
    assert.equal(X.docName('di1', 'Ministry of Custard', ''), '', 'no ministry there is none of today');
    assert.equal(X.docName('di1', 'Ministry of Custard'), '');
    assert.equal(X.docName('di2', 'Armed Neutrality', null), '');
    assert.equal(X.docName('di1', 'The Royal Guard', 'The Guard', 'forbidden'), 'The Royal Guard', 'another region’s nation: its own region decides');
  }
  c.REG = { id: 'forbidden' };
  assert.equal(X.docName('di1', 'Ministry of Custard', ''), 'Ministry of Custard');
  assert.equal(X.docName('ca1', 'X', 'today'), 'today', 'only Doctrina’s parts');
  c.REG = { id: 'terra' }; c.RCTRL.states = { _ca: sw({ di1: true }, { gov: 'off' }) };
  assert.equal(X.docName('di1', 'Ministry of Custard', ''), '', 'its lever off: today’s again');
  c.RCTRL.states = { _ca: sw({ di1: true }) };
  assert.equal(X.docName('di1', 'Ministry of Custard', ''), 'Ministry of Custard', 'switched on');
});

test('Doctrina’s edicts come up in no pool of a real region while dark, and always in the Forbidden Reach', () => {
  const c = game(), X = c.X;
  const plain = { id: 'plain-1', c: 'gov', t: 'A plain edict', q: 'Shall we?', o: [{ t: 'Yes', fx: 'we did', e: { happy: 1 } }] };
  /* added as every set of edicts is added: after every other, follow-ups never drawn at random */
  const add = list => { for (const is of list) { c.ISSUES.push(is); is.no = c.ISSUES.length; c.ISSUE_BY_ID[is.id] = is; if (!is.fo) c.ISSUES_RANDOM.push(is); } return list; };
  add([plain]);
  const a = add(X.docMark('di1', [{ id: 'doc-probe-guard', t: 'The Guard asks whether it is still Royal', q: '…', o: [{ t: 'It is', fx: 'it is', e: { civil: 1 } }] }]));
  const b = add(X.docMark('di2', [{ id: 'doc-probe-doctrine', c: 'world', t: 'A doctrine', q: '…', o: [{ t: 'Yes', fx: 'yes', e: {} }] },
    { id: 'doc-probe-follow', fo: 1, t: 'A follow-up', q: '…', o: [{ t: 'Yes', fx: 'yes', e: {} }] }]));
  assert.deepEqual([a[0].ca, a[0].lv, a[0].c, a[0].no], ['di1', 'gov', 'gov', 2], 'marked with its part and lever, in Government and politics');
  assert.deepEqual([b[0].ca, b[0].lv, b[0].c, b[0].no, b[1].no], ['di2', 'doc', 'world', 3, 4]);
  assert.deepEqual(J(X.docMark('ca1', [{ id: 'x' }])), [], 'only Doctrina’s parts'); assert.deepEqual(J(X.docMark('di1', 'x')), []);
  assert.equal(c.ISSUES.length, 4, 'docMark adds nothing itself');
  const may = reg => (c.REG = { id: reg }, c.ISSUES.filter(i => X.regionIssueOk(i)).map(i => i.id).join());
  for (const reg of REAL) assert.equal(may(reg), 'plain-1', 'only today’s edicts in ' + reg);
  assert.equal(may('forbidden'), 'plain-1,doc-probe-guard,doc-probe-doctrine,doc-probe-follow', 'all of them in the Forbidden Reach');
  c.RCTRL.states = { _ca: sw({ di1: true }) };
  for (const reg of REAL) assert.equal(may(reg), 'plain-1,doc-probe-guard', 'the identity layer’s edicts once its switch is on');
  c.RCTRL.states = { _ca: sw({ di1: true, di2: true }, { gov: 'reach' }) };
  assert.equal(may('greywater'), 'plain-1,doc-probe-doctrine,doc-probe-follow', 'gov in the Forbidden Reach alone');
  assert.equal(may('forbidden'), 'plain-1,doc-probe-guard,doc-probe-doctrine,doc-probe-follow');
  c.RCTRL.states = { _ca: sw({}, { gov: 'off', doc: 'off' }) };
  assert.equal(may('forbidden'), 'plain-1', 'both off everywhere');
});

test('every pool asks regionIssueOk; computer nations, the Settings counts and the help leave the update’s edicts out', () => {
  assert.match(RIO, /function regionIssueOk\(i\)\{\n  if\(i&&i\.ca&&!caIssueOn\(i\)\)return false;\n  if\(REG_MER\)return true;/, 'the first thing it asks');
  /* the desk's draw, its last resort, the crises, the income-tax crises and the first steps */
  for (const s of ['const ok=i=>!inbox.has(i.id)&&regionIssueOk(i)&&safeReq(i,n);', 'return {pool:ISSUES_RANDOM.filter(i=>!i.ca||caIssueOn(i)),tier:4};',
    'c=CRS_ISSUES.filter(i=>!on.has(i.id)&&regionIssueOk(i)&&safeReq(i,m))', 'const c=TX_CRS.filter(i=>!on.has(i.id)&&regionIssueOk(i)&&safeReq(i,m));',
    'return is&&!on.has(id)&&!seen.has(id)&&regionIssueOk(is)&&safeReq(is,n);'])
    assert.ok(src.includes(s), 'the pool asks: ' + s);
  assert.doesNotMatch(src, /return \{pool:ISSUES_RANDOM,tier:4\}/, 'no pool of every edict');
  /* computer nations enact none (Doctrina gives them theirs from their stats), so their kept pool never changes with a switch */
  assert.match(src, /return ISSUES_RANDOM\.filter\(i=>(?:!i\.pax&&)?!i\.ca&&regionIssueOk\(i\)&&/, 'with Pax’s !i.pax beside it (#931)');
  /* Settings › Edicts counts only the edicts that may come up; the help names none that may not */
  assert.ok(src.includes('cnt=ISSUES.filter(i=>i.c===k&&(!i.ca||caIssueOn(i))).length;'));
  for (const s of ['const navy=ISSUES.filter(i=>!i.fo&&(!i.ca||caIssueOn(i))', 'const lake=ISSUES.some(i=>(!i.ca||caIssueOn(i))', 'rec=ISSUES.filter(i=>!i.fo&&(!i.ca||caIssueOn(i))',
    'iss=ISSUES.filter(i=>!i.fo&&(!i.ca||caIssueOn(i))']) assert.ok(src.includes(s), 'the help asks: ' + s);
  /* an edict of the update is marked by docMark alone, never by hand */
  assert.doesNotMatch(src, /\bca:\s*['"]di[12l]['"]/, 'no edict marks itself');
  for (const m of src.matchAll(/\bdocMark\(\s*'([^']*)'/g)) assert.ok(PARTS.includes(m[1]), 'docMark names one of Doctrina’s parts: ' + m[1]);
  /* and Doctrina's file adds no edict to the lists itself: the first edicts of the update are pushed as every new set is */
  assert.doesNotMatch(DOC, /ISSUES(_RANDOM)?\.push\(/, 'no push here, so the order tests still pin the last edicts added');
});

test('the server saves Doctrina’s fields only where their part is on, and never takes one away', () => {
  const none = SV.caPartsOf(null), of = parts => SV.caPartsOf({ parts });
  for (const reg of REAL) {
    /* a record without them: a save that brings them gains none */
    const n = { name: 'Isles', reg, pop: 5, ...J(VAL) }, before = { name: 'Isles', reg, pop: 4 };
    assert.deepEqual(SV.caHold(n, before, reg, none).sort(), [...ALL].sort(), 'all five held in ' + reg);
    assert.deepEqual(n, { name: 'Isles', reg, pop: 5 }, 'and the rest of the save as it came');
    /* a new record (no saved record at all) */
    const m = { name: 'New', reg, gv: VAL.gv }; SV.caHold(m, {}, reg, none);
    assert.equal('gv' in m, false);
  }
  /* a record that has them (saved while its part was on, before it was turned back) keeps them, changed or taken away */
  const saved = { reg: 'terra', ...J(VAL) };
  const n = { reg: 'terra', gv: { ...VAL.gv, c: 7 }, dc: { ...VAL.dc, k: 'iron' }, inm: VAL.inm };
  assert.deepEqual(SV.caHold(n, saved, 'terra', none).sort(), ['dc', 'dct', 'gv', 'ih'], 'changed and removed fields held; inm the same, untouched');
  assert.deepEqual(J(n), J(saved));
  assert.notEqual(n.gv, saved.gv, 'a copy of the saved value');
  /* the Forbidden Reach: all saved, whatever the switches */
  for (const parts of [none, of({ di1: false })]) {
    const r = { reg: 'forbidden', ...J(VAL) };
    assert.deepEqual(SV.caHold(r, {}, 'forbidden', parts), []); assert.deepEqual(J(r), { reg: 'forbidden', ...VAL });
  }
  /* di1 on: the identity layer's fields saved, the doctrine's held; both on: all saved */
  const one = { reg: 'saffron', ...J(VAL) };
  assert.deepEqual(SV.caHold(one, {}, 'saffron', of({ di1: true })), ['dc', 'dct']);
  assert.deepEqual(Object.keys(one).sort(), ['gv', 'ih', 'inm', 'reg']);
  const two = { reg: 'saffron', ...J(VAL) };
  assert.deepEqual(SV.caHold(two, {}, 'saffron', of({ di1: true, di2: true })), []);
  assert.deepEqual(J(two), { reg: 'saffron', ...VAL });
  /* the levers: a part on and its lever off (or on in the Forbidden Reach alone) holds its fields as if the part were off */
  const both = of({ di1: true, di2: true }), lvOf = lv => SV.caLvOf({ lv });
  for (const [lv, reg, held] of [[{ gov: 'off' }, 'saffron', 'gv,ih,inm'], [{ doc: 'off' }, 'saffron', 'dc,dct'], [{ gov: 'reach', doc: 'reach' }, 'saffron', 'dc,dct,gv,ih,inm'],
    [{ gov: 'reach' }, 'forbidden', ''], [{ gov: 'off' }, 'forbidden', 'gv,ih,inm'], [{ doc: 'off', gov: 'on' }, 'forbidden', 'dc,dct'], [{}, 'saffron', '']]) {
    const r = { reg, ...J(VAL) };
    assert.equal(SV.caHold(r, {}, reg, both, lvOf(lv)).sort().join(), held, JSON.stringify(lv) + ' in ' + reg);
    for (const f of ALL) assert.equal(f in r, !held.split(',').includes(f));
  }
  assert.deepEqual(SV.caHold({ reg: 'saffron', ...J(VAL) }, {}, 'saffron', both), [], 'no levers given: every lever on');
  /* what counts as touched: a difference in value, not in object identity or key order of the record */
  assert.deepEqual(SV.caTouched(J(VAL), J(VAL)), []);
  assert.deepEqual(SV.caTouched({ gv: undefined }, {}), [], 'undefined is absent');
  assert.deepEqual(SV.caTouched({ gv: null }, {}), ['gv'], 'null is a value');
  assert.deepEqual(SV.caTouched({}, {}), []);
  assert.deepEqual(SV.caTouched(null, null), []);
  const proto = JSON.parse('{"__proto__":{"gv":1}}');
  assert.deepEqual(SV.caTouched(proto, {}), [], 'only a record’s own fields');
});

test('a save reads the switches and levers only when it touches one of the fields', async () => {
  const fakeDb = sw0 => { const db = { reads: 0 }; db.doc = () => ({ get: async () => { db.reads++; return { exists: sw0 != null, data: () => sw0 }; } }); return db; };
  SV.caForget();
  let db = fakeDb(null);
  assert.deepEqual(await SV.caHoldSave(db, { reg: 'meridian', pop: 5 }, { reg: 'meridian', pop: 4 }, 'meridian'), []);
  assert.deepEqual(await SV.caHoldSave(db, { reg: 'forbidden', pop: 5 }, { reg: 'forbidden', pop: 4 }, 'forbidden'), []);
  assert.equal(db.reads, 0, 'no read for an ordinary save, in a real region or the Forbidden Reach');
  assert.deepEqual(await SV.caHoldSave(db, { ...J(VAL) }, {}, 'forbidden'), [], 'the Reach: every part on, every lever on');
  assert.equal(db.reads, 1, 'a lever can be off in the Reach too, so a save that touches a field there reads them');
  const n = { reg: 'meridian', gv: VAL.gv };
  assert.deepEqual(await SV.caHoldSave(db, n, {}, 'meridian'), ['gv']); assert.equal('gv' in n, false);
  await SV.caHoldSave(db, { gv: VAL.gv }, {}, 'terra');
  assert.equal(db.reads, 1, 'the switches, kept for 30 seconds');
  SV.caForget(); db = fakeDb(sw({ di1: true }));
  const m = { gv: VAL.gv, dc: VAL.dc };
  assert.deepEqual(await SV.caHoldSave(db, m, {}, 'terra'), ['dc']); assert.deepEqual(J(m), { gv: VAL.gv });
  /* the gov lever off: the identity layer's fields held, in the real regions and the Reach, its part on or not */
  SV.caForget(); db = fakeDb(sw({ di1: true, di2: true }, { gov: 'off' }));
  for (const reg of ['terra', 'forbidden']) {
    const r = { ...J(VAL) };
    assert.deepEqual((await SV.caHoldSave(db, r, {}, reg)).sort(), ['gv', 'ih', 'inm'], reg); assert.deepEqual(Object.keys(r).sort(), ['dc', 'dct']);
  }
  SV.caForget();
});

test('every save passes through the hold, before it settles anything else', () => {
  const i = civic.indexOf('async function settleSave('), b = civic.indexOf('const before = e.n;', i), h = civic.indexOf('await caHoldSave(db, n, before, p.reg);', i), r = civic.indexOf('const result = {', i);
  assert.ok(i > 0 && b > i && h > b && r > h, 'settleSave holds the fields right after reading the saved record, before the record it permits is made');
  assert.ok(civic.slice(b, h).split('\n').length <= 6, 'right after');
  assert.match(civic, /import \{ [^}]*\bcaHoldSave\b[^}]* \} from '\.\/ca-gate\.js';/);
  /* both ways a save is written settle there: the permit (authorizeSave) and the server's own save */
  assert.equal((civic.match(/await settleSave\(tx, db, who, d, p, n/g) || []).length, 2, 'authorizeSave and save');
});

test('the private halves never carry them: a page reads them from the shared half alone, and writes them only there', () => {
  /* src/shim.js joinNation and splitNation, as test/keep-on-load.test.mjs runs them */
  const a = shim.indexOf('  function isObj('), b = shim.indexOf('\n', a), i = shim.indexOf('  var NX_KEYS'), j = shim.indexOf('  function nationText(');
  const k = vm.createContext({});
  vm.runInContext(shim.slice(a, b) + '\n' + shim.slice(i, j) + '\nthis.splitNation=splitNation;this.joinNation=joinNation;', k);
  const pub = { name: 'Isles', reg: 'meridian', pop: 5 }, ext = { inbox: [], ...J(VAL) }, own = { dm: [], gv: { c: 1 }, dc: { k: 'mine' } };
  const back = J(k.joinNation(J(pub), J(ext), J(own)));
  for (const f of ALL) assert.equal(f in back, false, f + ' written into a private half (a tampered page) is not read');
  assert.deepEqual(back.inbox, [], 'the private half’s own fields still are'); assert.deepEqual(back.dm, []);
  const withGv = J(k.joinNation({ ...pub, gv: VAL.gv }, J(ext), J(own)));
  assert.deepEqual(withGv.gv, VAL.gv, 'the shared half’s gv, never the private half’s'); assert.equal('dc' in withGv, false);
  const given = J(ext); k.joinNation(J(pub), given, null); assert.deepEqual(given, J(ext), 'the halves given are not changed');
  const [p2, x2] = k.splitNation({ name: 'Isles', ...J(VAL), prpk: 1, _fk: ['gv', 'dc', 'prpk'] });
  for (const f of ALL) assert.ok(f in p2 && !(f in x2), f + ' is saved in the shared half, even listed as kept from a newer build');
  assert.equal(x2.prpk, 1, 'a kept field of a newer build still goes to the private half');
  /* the Statistics page joins the halves alike (functions/stats.js nationRow, functions/admin.js statsNation) */
  assert.equal(ST.privHalf(JSON.stringify(ext)).inbox.length, 0);
  for (const f of ALL) assert.equal(f in ST.privHalf(JSON.stringify(ext)), false);
  assert.equal(ST.privHalf('not json'), null);
  assert.ok(read('functions/stats.js').includes('Object.assign({}, privHalf(priv?.j) || {}, own)'), 'nationRow');
  assert.ok(read('functions/admin.js').includes("Object.assign({}, privHalf(x.exists ? x.get('j') : null) || {}, own)"), 'statsNation');
});

test('a chained follow-up and an edict a neighbour shares come up only where regionIssueOk lets them', () => {
  const next = cut('function nextEntry(m){', '\n}'), inc = cut('function incomingShared(n){', '\n}');
  assert.match(next, /const is=ISSUE_BY_ID\[c\.id\];if\(!is\|\|m\.inbox\.some\(x=>x\.id===c\.id\)\|\|!regionIssueOk\(is\)\|\|!safeReq\(is,m\)\)continue;/, 'a follow-up');
  assert.match(inc, /\|\|!ISSUE_BY_ID\[e\.id\]\|\|!regionIssueOk\(ISSUE_BY_ID\[e\.id\]\)\)continue;/, 'a neighbour’s shared edict (their page writes their sent list)');
  /* and so for an edict of Doctrina while dark, in a context of their own */
  const c = game(), X = c.X;
  const guard = X.docMark('di1', [{ id: 'doc-probe-chain', fo: 1, t: 'A follow-up', q: '…', o: [{ t: 'Yes', fx: 'yes', e: {} }] }])[0];
  const plain = { id: 'plain-chain', fo: 1, t: 'A plain follow-up', q: '…', o: [{ t: 'Yes', fx: 'yes', e: {} }] };
  for (const is of [plain, guard]) { c.ISSUES.push(is); c.ISSUE_BY_ID[is.id] = is; }
  vm.runInContext(['function safeReq(is,n){return true;}', 'function edictPriorNorm(){return null;}', 'function pickIssue(){return "picked";}', next.replace(/^function nextEntry/, 'this.nextEntry=function') + '\n};'].join('\n'), c);
  const desk = () => ({ issueClock: 10, inbox: [], chain: [{ id: 'doc-probe-chain', at: 1 }, { id: 'plain-chain', at: 2 }] });
  assert.equal(c.nextEntry(desk()).id, 'plain-chain', 'Doctrina’s follow-up dropped from the chain in a real region while dark');
  c.REG = { id: 'forbidden' };
  assert.equal(c.nextEntry(desk()).id, 'doc-probe-chain', 'and comes up in the Forbidden Reach');
});

test('old saves load unchanged: nothing is made up at load, fields are kept as saved, and Doctrina reads them without a migration', () => {
  const c = game(), X = c.X;
  assert.equal(c.NORM_HOOKS.length, 1);
  const hook = c.NORM_HOOKS[0];
  /* an old record: no field of Doctrina, and none gained */
  const old = { name: 'Isles', reg: 'meridian', s: { civil: 50, econ: 70, pol: 20, wealth: 40, tax: 30 }, policies: { monarchy: true }, founded: 1.7e12 };
  const n = {}; hook(n, J(old)); assert.deepEqual(J(n), {}, 'no field made up');
  /* a record that has them keeps them as they were saved, as copies */
  const d = { ...J(old), ...J(VAL) }, m = {}; hook(m, d);
  assert.deepEqual(J(m), VAL); assert.notEqual(m.gv, d.gv);
  /* the wrong kind, or too large: not kept (and the server would read them as absent anyway) */
  for (const bad of [{ gv: 'x' }, { gv: [1, 2] }, { gv: null }, { ih: {} }, { ih: 'x' }, { dc: 7 }, { dct: [] }, { inm: { k: 'x'.repeat(2100) } }, { gv: { k: 'x'.repeat(300) } }, { ih: ['x'.repeat(9000)] }]) {
    const o = {}; hook(o, bad); assert.deepEqual(J(o), {}, JSON.stringify(bad).slice(0, 60));
  }
  /* the history over its size keeps its latest entries that fit, in order */
  const long = Array.from({ length: 1000 }, (_, i) => [1.8e12 + i, 'found', i % 27, 0]), kept = {}; hook(kept, { ih: J(long) });
  assert.ok(kept.ih.length > 100 && kept.ih.length < 1000 && JSON.stringify(kept.ih).length <= 8000, kept.ih.length + ' entries');
  assert.deepEqual(J(kept.ih), long.slice(-kept.ih.length), 'the latest, in order');
  /* through the game's normalize (keep what a newer build saved, test/keep-on-load.test.mjs): Doctrina's fields are read at
     load, so they stay in the shared half and are not listed among the fields no code reads (_fk, the private half) */
  const i = src.indexOf('const FWD_MAX='), j = src.indexOf('\n}', src.indexOf('function normalize(d){', i)) + 2;
  const k = vm.createContext({ MAP_VER: 5, window: {}, remapLegacy: x => x, remapFront: x => x, mapSouth: x => x, JSON, Proxy, Reflect, Set, REG: { id: 'meridian' }, REG_BY_ID: { meridian: {} },
    normalizeR2: x => { const o = { name: x.name, reg: x.reg }; hook(o, x); return o; } });
  vm.runInContext(src.slice(i, j).replace(/\bconst (FWD_MAX)/, 'var $1'), k);
  assert.deepEqual(J(k.normalize({ name: 'Isles', reg: 'meridian' })), { name: 'Isles', reg: 'meridian' }, 'an old record loads as it was');
  assert.deepEqual(J(k.normalize({ name: 'Isles', reg: 'meridian', ...J(VAL) })), { name: 'Isles', reg: 'meridian', ...VAL }, 'one that has them keeps them, with no _fk');
  /* read: settled in its current category since the switch, nothing pending; no doctrine */
  const cat = X.CATS.indexOf(X.classify(old.s)), T = 1.81e12;
  assert.ok(cat >= 0 && cat < 27);
  c.RCTRL.states = { _ca: sw({ di1: true }, {}, { di1: T }) };
  const want = { c: cat, o: cat, t: T, p: -1, pt: 0 };
  assert.deepEqual(J(X.docGv(old)), want, 'the game');
  assert.deepEqual(J(GR.gvOf(old, cat, T)), want, 'the server');
  assert.equal(X.docDc(old), null); assert.equal(GR.dcOf(old), null);
  c.RCTRL.states = {};
  assert.deepEqual(J(X.docGv(old)), { ...want, t: 0 }, 'no switch time yet (the Forbidden Reach): settled since always');
  assert.deepEqual(J(X.docGv({ ...old, gv: VAL.gv })), VAL.gv, 'a record with its own keeps it');
  assert.deepEqual(J(X.docDc({ ...old, dc: VAL.dc })), VAL.dc);
  assert.equal(X.docGv({ name: 'x' }), null, 'no figures, no category');
});

test('the game and the server read a record alike (gov-rules)', () => {
  const X = game().X;
  assert.equal(X.GV_CATS, GR.GV_CATS); assert.equal(X.GV_NONE, GR.GV_NONE);
  assert.equal(GR.GV_CATS, 27); assert.equal(X.CATS.length, 27, 'one category for each of the Bureau’s');
  assert.equal(GR.GV_NONE, -1);
  const gvs = [undefined, null, 'x', 7, [], {}, VAL.gv, { ...VAL.gv, p: 3 }, { ...VAL.gv, p: -2 }, { ...VAL.gv, c: 27 }, { ...VAL.gv, c: -1 }, { ...VAL.gv, c: 1.5 },
    { ...VAL.gv, o: '4' }, { ...VAL.gv, t: -1 }, { ...VAL.gv, t: Infinity }, { ...VAL.gv, t: NaN }, { ...VAL.gv, pt: null }, { c: 0, o: 26, t: 0, p: 26, pt: 0 }, { ...VAL.gv, extra: 1 }];
  const dcs = [undefined, null, 'x', [], {}, VAL.dc, { ...VAL.dc, f: 'iron' }, { ...VAL.dc, f: null }, { ...VAL.dc, k: '' }, { ...VAL.dc, k: 'Armed' }, { ...VAL.dc, k: 'a' },
    { ...VAL.dc, k: 'x'.repeat(25) }, { ...VAL.dc, k: 'a-b' }, { ...VAL.dc, t: -5 }, { ...VAL.dc, pt: '0' }, { k: 'ab', f: '', t: 0, pt: 0 }];
  const cats = [0, 13, 26, -1, 27, 1.5, '4', null, undefined], ats = [0, 1.8e12, -1, NaN, undefined, '5'];
  let k = 0;
  for (const gv of gvs) for (const cat of cats) for (const at of ats) {
    const n = gv === undefined ? {} : { gv };
    assert.deepEqual(J(X.gvOf(n, cat, at) ?? null), J(GR.gvOf(n, cat, at) ?? null), `gvOf ${JSON.stringify(gv)} ${cat} ${at}`); k++;
  }
  for (const dc of dcs) { const n = dc === undefined ? {} : { dc }; assert.deepEqual(J(X.dcOf(n) ?? null), J(GR.dcOf(n) ?? null), 'dcOf ' + JSON.stringify(dc)); k++; }
  for (const n of [null, undefined, 'x', [], 7]) { assert.equal(X.gvOf(n, 3)?.c, GR.gvOf(n, 3)?.c); assert.equal(X.dcOf(n), GR.dcOf(n)); }
  assert.ok(k > 1000);
  /* the stored value wins only whole and well formed */
  assert.deepEqual(GR.gvOf({ gv: { ...VAL.gv, extra: 1 } }, 2, 9), { c: 4, o: 13, t: 1.8e12, p: -1, pt: 1.79e12 }, 'only its own parts');
  assert.deepEqual(GR.gvOf({ gv: { ...VAL.gv, p: 99 } }, 2, 9), { c: 2, o: 2, t: 9, p: -1, pt: 0 }, 'malformed counts as absent');
  assert.equal(GR.dcOf({ dc: { ...VAL.dc, f: null } }), null);
});

test('no name of Doctrina anywhere in the game outside Doctrina’s own files, and every helper names one of its parts', () => {
  const NAMES = ['Ministry of Custard', 'Crème anglaise', 'Skinner-Hobbs', 'Permanent Secretary for Custard', 'Custard Ledger', 'Hall of State', 'Renaming Day'];
  const dirs = [['game/parts/js', /\.js$/], ['game/parts/css', /\.css$/], ['game/parts/page', /\.html$/], ['game/lazy', /\.js$/]];
  let files = 0;
  for (const [d, rx] of dirs) for (const f of readdirSync(new URL('../' + d, import.meta.url)).filter(f => rx.test(f))) {
    files++;
    if (/doctrina/i.test(f)) continue;
    const s = read(d + '/' + f);
    for (const w of NAMES) assert.ok(!s.includes(w), `${d}/${f} names “${w}”: Doctrina’s names live in its own files (game/parts/js/*doctrina*), behind docName and docLine`);
  }
  assert.ok(files > 100);
  for (const m of src.matchAll(/\bdoc(?:Line|Name|Here)\(\s*'([^']*)'/g)) assert.ok(PARTS.includes(m[1]), 'a helper names one of Doctrina’s parts: ' + m[1]);
  for (const m of src.matchAll(/\bdocOn\([^,()]+,\s*'([^']*)'/g)) assert.ok(PARTS.includes(m[1]), 'docOn names one of Doctrina’s parts: ' + m[1]);
  /* and the page markers it puts: data-ca with one of its parts, which the gate's own test checks are registered */
  assert.match(DOC, /const DOC_MARK='data-ca';/);
});
