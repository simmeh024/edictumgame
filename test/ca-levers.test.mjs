// The levers: a switch per feature group (#794; docs/forbidden-reach.md › The ship-dark gate › The levers). Beside the
// part switches, casus belli, campaigns, the market and aid, spies and leaks and bombing, demolitions and floods and mines,
// and forgery and interception each have a switch: On, Forbidden Reach only, or Off everywhere (regionStatus/_ca lv).
// This checks that:
//   - the game (its ca-core block) and the server (functions/ca-gate.js) hold one registry of groups, and answer the same
//     for every region, group and switch document; with no document every group is on, and a lever never opens a part
//     that is still dark: with no part switch, nothing of the update runs in a real region whatever its lever says;
//   - the server refuses a switched-off group's op (ca_lever), after the part's own check (ca_off), in the Forbidden
//     Reach too when it is off everywhere; the levers come with the same one read as the part switches, every 30 seconds;
//   - the page hears the levers with the regions' status, no read of its own;
//   - the admin ops are the console's, after its admin check, and not ops of the update (so the gate lets them through);
//   - the portal's section (game/lazy/calevers.js) draws a row a group with its three states, asks before a change, and
//     sends it with its note.
// The ops on the emulators, with their log and audit entries: test/ca-levers-admin.test.mjs (test:admin).
//   node --test test/ca-levers.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as SV from '../functions/ca-gate.js';
import { gameSource } from '../game/source.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource();
const J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game has ' + a); return src.slice(i, j); };
const BLOCK = cut('/* ca-core */', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca=");
function game(ctx = {}) {
  const c = vm.createContext({ RCTRL: { states: {} }, REG: { id: 'meridian' }, esc: s => String(s).replace(/[&<>"]/g, ''), ...ctx });
  vm.runInContext(BLOCK.replace(/^const /gm, 'var ') + '\nthis.X={CA_REG,CA_PARTS,CA_OPS,CA_GROUPS,CA_LV_STATES,caPartsOf,caOn,caLvOf,caLvOpen,caLive,caLvLive,caLvHere,caHere,caAdmSection};', c);
  return c;
}
const G = game().X;
const KEYS = Object.keys(SV.CA_PARTS), GROUPS = Object.keys(SV.CA_GROUPS);
const REAL = DATA.regions.map(R => R.id);
function fakeDb(sw, regs = {}) {
  const db = { reads: 0, sw };
  db.doc = path => ({ path, get: async () => { db.reads++; const d = path === SV.CA_DOC ? db.sw : null; return { exists: d != null, data: () => d }; } });
  db.getAll = async (...refs) => refs.filter(r => r && r.path).map(r => { db.reads++; const uid = r.path.split('/')[1], reg = regs[uid]; return { exists: reg !== undefined, get: k => k === 'reg' ? reg : undefined }; });
  return db;
}
const code = e => e && e.details && e.details.code;
const TESTER = { uid: 't1', token: { frt: 'u1' } }, PLAYER = { uid: 'u1', token: {} };

test('one registry of feature groups, in the game and on the server: the six of the issue and Doctrina’s two, each in its parts', () => {
  assert.deepEqual(J(G.CA_GROUPS), J(SV.CA_GROUPS), 'the same groups, names, parts and ops');
  assert.deepEqual(J(G.CA_LV_STATES), J(SV.CA_LV_STATES));
  assert.deepEqual(SV.CA_LV_STATES, ['on', 'reach', 'off']);
  assert.deepEqual(GROUPS, ['cb', 'camp', 'mkt', 'spy', 'dmg', 'fake', 'gov', 'doc'], 'keys stored in the switches’ document: added, never renamed');
  assert.deepEqual(GROUPS.map(g => SV.CA_GROUPS[g].n), ['Casus belli', 'Campaigns', 'The market and aid', 'Spies, leaks and bombing', 'Demolitions, floods and mines', 'Forgery and interception',
    'Doctrina: names, the settled government and its edicts', 'Doctrina: doctrines and modifiers']);
  const owner = new Map();
  for (const g of GROUPS) {
    const x = SV.CA_GROUPS[g];
    assert.match(g, /^[a-z]{2,4}$/);
    assert.ok(Object.isFrozen(x) && Object.isFrozen(x.parts) && Object.isFrozen(x.ops), g + ' cannot be changed at run time');
    assert.ok(x.parts.length && x.parts.every(p => KEYS.includes(p)), g + ': its parts are registered parts');
    for (const op of x.ops) {
      assert.ok(!owner.has(op), op + ' belongs to one group');
      owner.set(op, g);
      assert.ok(x.parts.includes(SV.caPartOf(op)), `${op} is in CA_OPS under one of ${g}’s parts`);
      assert.equal(SV.caGroupOf(op), g);
    }
  }
  assert.ok(Object.isFrozen(SV.CA_GROUPS));
  assert.equal(SV.caGroupOf('save'), '');
  assert.equal(SV.caGroupOf('__proto__'), '');
  /* the parts of the build plan: casus belli ca1; campaigns ca2; the market and aid ca4; spies and leaks ca3 and bombing
     ca2; sabotage, floods and mines ca6; jamming, interception and forgery ca3; Doctrina's identity layer di1 and its
     doctrines and modifiers di2 (#960) */
  assert.deepEqual(J(Object.fromEntries(GROUPS.map(g => [g, SV.CA_GROUPS[g].parts]))), { cb: ['ca1'], camp: ['ca2'], mkt: ['ca4'], spy: ['ca3', 'ca2'], dmg: ['ca6'], fake: ['ca3'], gov: ['di1'], doc: ['di2'] });
});

test('the game and the server read the same levers from every document, and answer the same everywhere', () => {
  const regions = [...REAL, 'forbidden', 'Forbidden', '', undefined, null, '_ca'];
  const groups = [...GROUPS, 'zz', '', undefined, null, 'CB', '__proto__', 'constructor', 'toString'];
  const docs = [undefined, null, {}, { lv: null }, { lv: [] }, { lv: 'off' }, { lv: {} }, { lv: { cb: 'OFF' } }, { lv: { cb: false } }, { lv: { cb: 0 } },
    { lv: { zz: 'off' } }, JSON.parse('{"lv":{"__proto__":"off","constructor":"off"}}'), { parts: { ca1: true } },
    ...GROUPS.flatMap(g => [{ lv: { [g]: 'off' } }, { lv: { [g]: 'reach' } }, { lv: { [g]: 'on' } }]),
    { lv: Object.fromEntries(GROUPS.map(g => [g, 'off'])) }, { lv: Object.fromEntries(GROUPS.map(g => [g, 'reach'])), parts: { ca2: true } }];
  let n = 0;
  for (const d of docs) {
    const g = G.caLvOf(d), s = SV.caLvOf(d);
    assert.deepEqual(J(g), J(s), 'the same levers from ' + JSON.stringify(d));
    assert.deepEqual(Object.keys(s), GROUPS);
    for (const reg of regions) for (const k of groups) {
      const st = d && d.lv && typeof d.lv === 'object' && !Array.isArray(d.lv) && Object.prototype.hasOwnProperty.call(d.lv, k) && ['reach', 'off'].includes(d.lv[k]) ? d.lv[k] : 'on';
      const want = GROUPS.includes(k) && (st === 'on' || (st === 'reach' && reg === 'forbidden'));
      assert.equal(G.caLvOpen(reg, k, g), want, `game ${reg} ${k} ${JSON.stringify(d)}`);
      assert.equal(SV.caLvOpen(reg, k, s), want, `server ${reg} ${k} ${JSON.stringify(d)}`);
      n++;
    }
  }
  assert.ok(n > 4000);
  /* with no document every group is on; one lever turns its own group alone */
  for (const reg of [...REAL, 'forbidden']) for (const k of GROUPS) assert.equal(SV.caLvOpen(reg, k, SV.caLvOf(null)), true);
  for (const k of GROUPS) {
    const s = SV.caLvOf({ lv: { [k]: 'off' } });
    for (const o of GROUPS) assert.equal(SV.caLvOpen('forbidden', o, s), o !== k);
  }
});

test('a lever never opens a part still dark: with no part switch, no group runs in a real region, whatever its lever', () => {
  const feat = (reg, g, d) => SV.CA_GROUPS[g].parts.some(p => SV.caOn(reg, p, SV.caPartsOf(d))) && SV.caLvOpen(reg, g, SV.caLvOf(d));
  for (const st of ['on', 'reach', 'off']) for (const g of GROUPS) {
    const d = { lv: { [g]: st } };
    for (const reg of REAL) assert.equal(feat(reg, g, d), false, `${g} ${st}: dark in ${reg} until its part ships`);
    assert.equal(feat('forbidden', g, d), st !== 'off', `${g} ${st} in the Forbidden Reach`);
  }
  /* its part live: on everywhere, Forbidden Reach only, or nowhere */
  const d = st => ({ parts: { ca2: true }, lv: { camp: st } });
  assert.equal(feat('meridian', 'camp', d('on')), true);
  assert.equal(feat('meridian', 'camp', d('reach')), false);
  assert.equal(feat('forbidden', 'camp', d('reach')), true);
  assert.equal(feat('forbidden', 'camp', d('off')), false);
});

test('the server refuses a switched-off group: ca_lever where its lever is off, the Forbidden Reach included', async () => {
  for (const g of GROUPS) {
    SV.caForget();
    const db = fakeDb(null);
    for (const reg of ['meridian', 'forbidden']) await SV.caLever(db, reg, g);
    SV.caForget(); db.sw = { lv: { [g]: 'off' } };
    for (const reg of ['meridian', 'forbidden', ''])
      await assert.rejects(SV.caLever(db, reg, g), e => code(e) === 'ca_lever' && e.code === 'failed-precondition' && e.details.group === g, `${g} off in ${reg}`);
    for (const o of GROUPS.filter(o => o !== g)) await SV.caLever(db, 'meridian', o);
    SV.caForget(); db.sw = { lv: { [g]: 'reach' } };
    await SV.caLever(db, 'forbidden', g);
    await assert.rejects(SV.caLever(db, 'terra', g), e => code(e) === 'ca_lever', g + ' Forbidden Reach only: refused in a real region');
  }
  SV.caForget();
  await assert.rejects(SV.caLever(fakeDb(null), 'forbidden', 'zz'), e => code(e) === 'ca_group', 'an unknown group is refused');
  SV.caForget();
});

test('an op of a switched-off group is refused before it dispatches: the part’s check first, then its lever', async () => {
  /* the gate every callable calls, with a test op of its own in casus belli (ca1): the groups register their ops as their
     features are built, and each callable then refuses them by these same steps */
  const gate = SV.caGateOpFor(op => op === 'cbTry' ? 'ca1' : '', op => op === 'cbTry' ? 'cb' : '');
  const run = async (sw, who, op = 'cbTry') => { SV.caForget(); return gate(fakeDb(sw, { u1: 'meridian' }), who, op); };
  await run(null, TESTER);
  await assert.rejects(run({ lv: { cb: 'off' } }, TESTER), e => code(e) === 'ca_lever', 'switched off: refused in the Forbidden Reach');
  await run({ lv: { cb: 'reach' } }, TESTER);
  await run({ lv: { camp: 'off' } }, TESTER);
  await assert.rejects(run(null, PLAYER), e => code(e) === 'ca_off', 'a real region: its part first');
  await assert.rejects(run({ lv: { cb: 'off' } }, PLAYER), e => code(e) === 'ca_off', 'and the part’s refusal comes first');
  await run({ parts: { ca1: true } }, PLAYER);
  await assert.rejects(run({ parts: { ca1: true }, lv: { cb: 'reach' } }, PLAYER), e => code(e) === 'ca_lever', 'live, but Forbidden Reach only');
  await assert.rejects(run({ parts: { ca1: true }, lv: { cb: 'off' } }, PLAYER), e => code(e) === 'ca_lever', 'live, but switched off');
  /* an op outside the registry reads nothing, levers or no */
  SV.caForget();
  const db = fakeDb({ lv: Object.fromEntries(GROUPS.map(g => [g, 'off'])) }, { u1: 'meridian' });
  for (const op of ['save', 'caLv', 'caLvSet', 'caLvSync', 'battle']) await gate(db, PLAYER, op);
  assert.equal(db.reads, 0);
  /* the callables' gate is built the same way from the registries, and every op a group registers is refused off */
  assert.match(read('functions/ca-gate.js'), /export const caGateOp = caGateOpFor\(caPartOf, caGroupOf, caPaxOf\);/, 'the levers, and the Pax switches after them (#931)');
  for (const [g, x] of Object.entries(SV.CA_GROUPS)) for (const op of x.ops) {
    SV.caForget();
    await assert.rejects(SV.caGateOp(fakeDb({ lv: { [g]: 'off' } }), TESTER, op), e => code(e) === 'ca_lever', op);
  }
  SV.caForget();
});

test('the levers come with the part switches: one read of one document, at most every 30 seconds', async () => {
  SV.caForget();
  const db = fakeDb({ parts: { ca1: true }, lv: { spy: 'off' } }), t = 1e12;
  assert.equal((await SV.caParts(db, t)).ca1, true);
  assert.equal((await SV.caLevers(db, t + 1)).spy, 'off');
  assert.equal(db.reads, 1, 'the levers cost no read of their own');
  db.sw = { parts: { ca1: true } };
  assert.equal((await SV.caLevers(db, t + 29e3)).spy, 'off');
  assert.equal((await SV.caLevers(db, t + 30e3)).spy, 'on', 'a lever turned on again is heard within 30 seconds');
  assert.equal(db.reads, 2);
  SV.caForget();
});

test('the page hears the levers with the regions’ status, and asks them for its own nation', () => {
  const c = game();
  for (const g of GROUPS) assert.equal(c.X.caLvHere(g), true, g + ' on with no document');
  c.RCTRL.states = { _ca: { lv: { camp: 'off', spy: 'reach' } } };
  assert.equal(c.X.caLvHere('camp'), false);
  assert.equal(c.X.caLvHere('spy'), false, 'Forbidden Reach only: not in a real region');
  assert.equal(c.X.caLvHere('cb'), true);
  const L = c.X.caLvLive();
  assert.equal(c.X.caLvLive(), L, 'worked out again only when the document changes');
  c.REG = { id: 'forbidden' };
  assert.equal(c.X.caLvHere('spy'), true);
  assert.equal(c.X.caLvHere('camp'), false, 'off everywhere: the Reach too');
  c.RCTRL.states = {};
  assert.equal(c.X.caLvHere('camp'), true, 'turned on again, it is heard');
  assert.equal(c.X.caLvHere('zz'), false, 'an unknown group is off');
  assert.doesNotMatch(src, /\.(doc|collection)\([^)]*caLv/, 'no read of its own');
});

test('the admin ops: the console’s, after its admin check, outside the update’s registry, each change logged', async () => {
  const L = await import('../functions/ca-levers.js');
  assert.deepEqual(L.CA_LV_OPS, ['caLv', 'caLvSet', 'caLvSync']);
  for (const op of L.CA_LV_OPS) assert.equal(SV.caPartOf(op), '', op + ' is not an op of the update: the levers work before the parts do');
  const a = read('functions/admin.js'), at = s => { const i = a.indexOf(s); assert.ok(i > 0, 'admin.js has ' + s); return i; };
  assert.ok(at('if (CA_LV_OPS.includes(d.op)) return caLvAdmin(actor, d);') > at("if (req.auth.token.admin !== true) {"), 'admins only');
  assert.ok(at('if (CA_LV_OPS.includes(d.op))') > at('if (d.previewRole) {'), 'not in a role preview (the moderator’s or the ambassador’s)');
  assert.match(a, /import \{ caLvAdmin, CA_LV_OPS \} from '\.\/ca-levers\.js';/);
  const s = read('functions/ca-levers.js');
  assert.match(s, /action: 'ca_lever'/, 'every change in the audit log');
  assert.match(s, /tx\.set\(db\.collection\(CA_LV_LOG\)\.doc\(\)/, 'and in the levers’ own log, in the same transaction');
  assert.match(s, /mergeFields: \['lv', 'lvt'\]/, 'the part switches beside them are left alone');
  assert.deepEqual(L.lvStored(SV.caLvOf({ lv: { cb: 'off', mkt: 'reach', camp: 'on' } })), { cb: 'off', mkt: 'reach' }, 'only the levers not on are stored');
  assert.deepEqual(L.lvStored(SV.caLvOf(null)), {});
  /* no client reads the log: it has no rule */
  assert.doesNotMatch(read('firestore.rules'), /caLvLog/);
  /* the go-live's writes merge: they keep the levers */
  for (const m of read('functions/ca-golive.js').matchAll(/\.set\((?:swRef|db\.doc\(CA_DOC\)), \{[^}]*\}[^)]*\)/g)) assert.match(m[0], /merge: true/, m[0]);
});

test('Admin › Forbidden Reach: the feature switches, below the part switches, three states a group, a change asked first', async () => {
  /* the hook in the switches' own section */
  assert.match(BLOCK, /<\/details><\/section>`\+\(typeof paxAdmSection==='function'\?paxAdmSection\(\):''\)\+\(typeof caLvSection==='function'\?caLvSection\(\):''\);/, 'below the part switches and the Pax switches (#931)');
  const c = game();
  assert.doesNotMatch(c.X.caAdmSection(), /clv/, 'nothing without the section');
  /* the lazy page, with what the game lends it */
  const handlers = {}, sent = [], toasts = [];
  const CLV = { d: null, busy: '', err: '', ask: null, note: '', warn: '' };
  const page = sw => ({ at: 1, lv: SV.caLvOf(sw), reach: SV.caLvOf(sw), behind: false, states: SV.CA_LV_STATES, names: { a1: 'Admin Land' },
    groups: Object.fromEntries(GROUPS.map(g => [g, { n: SV.CA_GROUPS[g].n, parts: SV.CA_GROUPS[g].parts.map(p => ({ k: p, n: SV.CA_PARTS[p], live: !!(sw && sw.parts && sw.parts[p]) })) }])),
    log: sw && sw.log || [] });
  const ctx = vm.createContext({ window: {}, document: { addEventListener: (t, f) => { handlers[t] = f; }, getElementById: () => null } });
  vm.runInContext(read('game/lazy/calevers.js'), ctx);
  const S = { view: 'admin-forbidden', isOwner: true };
  const M = ctx.window.EdictumLazy.calevers({ S, CLV, CA_PARTS: SV.CA_PARTS, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), render: () => {}, adminTime: t => 'T' + t, toast: m => toasts.push(m), clvLoad: () => {},
    adminRequest: async d => { sent.push(d); return { g: d.g, from: 'on', to: d.to, page: page({ lv: { [d.g]: d.to }, log: [{ g: d.g, a: 'on', b: d.to, t: 5, by: 'a1', note: d.note }] }) }; } });
  assert.match(M.view(), /Fetching the feature switches/);
  CLV.d = page(null);
  let h = M.view();
  assert.equal((h.match(/<tr data-clv-g=/g) || []).length, 8, 'a row a group (six of Citadel Ares, Doctrina’s two)');
  assert.equal((h.match(/data-act="clv-pick"/g) || []).length, 24, 'three states a group');
  assert.equal((h.match(/aria-pressed="true"/g) || []).length, 8);
  assert.match(h, /data-clv-g="gov" data-clv-st="on"/); assert.match(h, /data-clv-g="doc" data-clv-st="on"/);
  assert.match(h, /data-clv-g="camp" data-clv-st="on"/);
  assert.match(h, /The Forbidden Reach \(its part is not live yet\)/);
  assert.match(h, /No feature switch has been changed yet/);
  const click = (act, data = {}) => handlers.click({ target: { closest: () => ({ dataset: { act, ...data } }) } });
  click('clv-pick', { g: 'camp', to: 'off' });
  assert.deepEqual(J(CLV.ask), { g: 'camp', to: 'off' });
  h = M.view();
  assert.match(h, /Campaigns: On → Off everywhere\./);
  assert.match(h, /class="btn danger" id="clv-go" data-act="clv-go"/, 'turning one off is the danger button');
  assert.equal(sent.length, 0, 'nothing sent before the confirmation');
  handlers.input({ target: { dataset: { clv: 'note' }, value: 'a bug in sieges' } });
  click('clv-go');
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(J(sent), [{ op: 'caLvSet', g: 'camp', to: 'off', note: 'a bug in sieges' }]);
  assert.equal(CLV.ask, null);
  h = M.view();
  assert.match(h, /data-clv-g="camp" data-clv-st="off"/);
  assert.match(h, /<td>Campaigns<\/td><td>On → <b>Off everywhere<\/b><\/td><td>Admin Land<\/td><td>a bug in sieges<\/td>/, 'the change in the log, by whom and why');
  assert.match(toasts[0], /Campaigns: On → Off everywhere\. Logged\./);
  /* picking the state it is in asks nothing; the Reach's copy behind offers to copy it again */
  click('clv-pick', { g: 'camp', to: 'off' });
  assert.equal(CLV.ask, null);
  CLV.d = { ...page(null), behind: true };
  assert.match(M.view(), /data-act="clv-sync"/);
  S.view = 'admin-cacfg'; click('clv-pick', { g: 'cb', to: 'off' });
  assert.equal(CLV.ask, null, 'its buttons work on its own page only');
  /* where a group runs */
  assert.equal(M.where('off', [{ k: 'ca2', live: true }]), 'Nowhere');
  assert.equal(M.where('reach', [{ k: 'ca2', live: true }]), 'The Forbidden Reach only');
  assert.equal(M.where('on', [{ k: 'ca2', live: true }]), 'The Forbidden Reach and every real region');
  assert.equal(M.where('on', [{ k: 'ca3', live: false }, { k: 'ca2', live: true }]), 'Every real region for ca2; the Forbidden Reach alone for ca3');
});

test('the docs say how a feature uses its lever', () => {
  const doc = read('docs/forbidden-reach.md');
  assert.ok(doc.includes('### The levers'), 'docs/forbidden-reach.md › The levers');
  for (const g of GROUPS) assert.ok(doc.includes('`' + g + '`'), 'names ' + g);
  assert.match(doc, /caLvHere\('<group>'\)/);
});
