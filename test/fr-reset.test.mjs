// The Forbidden Reach after go-live, in this process (functions/fr-reset.js, docs/forbidden-reach.md › 17; part 0, PR 18;
// #780): the starts, the same in the server and the page; the grants of a reset, whose start names it; the save permit
// letting in a start's research era for the nation that reset founded and no other; the game taking a reset and its
// start (a reset in one browser, the start on the nation founded after it, never on the one before, nor on a nation
// another browser founded), and two resets waiting at once; the Veteran's badge (who wears it, the claim, the save that
// keeps it only for an account with the claim); each part's switch region by region in the admin portal; the Reach's box
// in the go-live dry run, the start sent with the press and what the press did; and the reset at any other time, from its
// dry run to its one confirmation. The emulator half is in test/ca-golive-admin.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as FR from '../functions/fr-reset.js';
import * as T from '../functions/forbidden-tools.js';
import * as SV from '../functions/ca-gate.js';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource(), KEYS = Object.keys(SV.CA_PARTS);
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game has ' + a); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/* ── the starts and the grants ── */
const CAG = cut('/* ───────── The go-live switch (docs/forbidden-reach.md › 15', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cag=");
function cagPage(o = {}) {
  const live = { ...Object.fromEntries(KEYS.map(k => [k, false])), ...(o.on || {}) }, calls = [], heard = {}, toasts = [], els = {};
  const c = vm.createContext({
    CA_PARTS: SV.CA_PARTS, caHas: (x, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(x, k), caLive: () => live,
    S: { isOwner: o.owner !== false, view: 'admin-forbidden' }, ADMTZ: { z: 'UTC' }, admTzName: z => z, admTzDevice: () => 'UTC',
    esc, adminTime: t => 'T' + t, fmt0: n => Number(n).toLocaleString('en'), regName: r => r, render() {}, toast: m => toasts.push(m),
    adminRequest: async d => { calls.push(d); return o.answer ? o.answer(d) : {}; }, setTimeout() {},
    document: { addEventListener: (k, f) => { (heard[k] = heard[k] || []).push(f); }, getElementById: id => els[id] || null },
    window: {}, caAdmSection: () => '<section>switches</section>', go: () => {}, Date, Intl, Math, Number, Object, Array, Set, Map, String, JSON, Promise
  });
  vm.runInContext(CAG.replace(/^const /gm, 'var ') + '\nthis.X={CAG,CAG_FR,cagFrLine,cagFrSelect,cagDryView,cagPressRow};', c);
  const fire = async (k, e) => { for (const f of heard[k] || []) await f(e); };
  return { c, X: c.X, calls, heard, toasts, els, fire };
}

test('the starts: the same in the server and the page, and what each gives', () => {
  const P = cagPage().X;
  assert.deepEqual(Object.keys(P.CAG_FR), Object.keys(FR.FR_STARTS));
  for (const [k, S] of Object.entries(FR.FR_STARTS)) assert.deepEqual(J(P.CAG_FR[k]), { n: S.label, e: S.e, each: S.each, gold: S.gold }, k);
  assert.ok(Object.isFrozen(FR.FR_STARTS) && Object.values(FR.FR_STARTS).every(Object.isFrozen));
  assert.equal(FR.frStartLine('fresh'), 'founded again, with nothing more');
  assert.equal(FR.frStartLine('late'), 'founded again, with research up to era 6, 100,000 of each material and 500 gold bars');
  assert.equal(P.cagFrLine('mid'), 'Each is founded again, with research up to era 4, 60,000 of each material and 200 gold bars.');
  assert.equal(P.cagFrLine(''), 'The test nations are left as they are.');
  /* the eras and amounts fit the tester tools' own limits */
  for (const S of Object.values(FR.FR_STARTS)) assert.ok((S.e === 0 || (S.e >= 2 && S.e <= T.FR_ERAS)) && S.each <= T.FR_MAT_MAX && S.gold <= T.FR_GOLD_MAX);
  assert.equal(FR.frStartOf('head'), 'head');
  assert.equal(FR.frStartOf('', { none: true }), '');
  assert.equal(FR.frStartOf(undefined, { none: true }), '');
  for (const v of ['', 'all', 'constructor', null, 3]) assert.throws(() => FR.frStartOf(v), e => e.details && e.details.code === 'fr_start', String(v));
});

test('a reset’s grants: the reset first, then its start, which names it', () => {
  let i = 0;
  const id = () => 'id' + (++i), base = { t: 9, by: 'Ownerland', why: 'ca1 went live' };
  assert.deepEqual(FR.frStartGrants('fresh', base, id), [{ id: 'id1', k: 'reset', s: 'fresh', ...base }]);
  i = 0;
  const g = FR.frStartGrants('mid', base, id);
  assert.deepEqual(g.map(x => [x.k, x.af || '']), [['reset', ''], ['era', 'id1'], ['mat', 'id1'], ['gold', 'id1']]);
  assert.deepEqual([g[1].e, g[2].g, g[3].n], [4, { food: 60000, timber: 60000, iron: 60000, oil: 60000, goods: 60000 }, 200]);
  assert.ok(g.every(x => x.t === 9 && x.by === 'Ownerland' && x.why === 'ca1 went live'));
  /* each grant carries what the tester tools' own grant of its kind carries, so the game applies it the same way */
  assert.deepEqual(Object.keys(g[2].g), T.FR_MAT);
});

test('the save permit: a start’s research era is the nation’s its reset founded, and no other’s', () => {
  const list = [{ k: 'era', e: 4, t: 100, af: 'R1' }];
  assert.equal(T.frGiven(list, 200), null, 'founded after it, and not that reset’s nation');
  assert.equal(T.frGiven(list, 50), null, 'nor for a nation founded before it: a start never reaches the nation before the reset');
  assert.equal(T.frGiven(list, 200, 'R2'), null, 'another reset’s nation');
  const g = T.frGiven(list, 200, 'R1');
  assert.ok(g && g.l > 0, 'the nation that reset founded');
  assert.deepEqual(J(g), J(T.frGiven([{ k: 'era', e: 4, t: 300 }], 200)), 'the same research as the tester tools’ own era grant');
  /* the tester tools' own grants are as they were */
  assert.ok(T.frGiven([{ k: 'era', e: 3, t: 300 }], 200, 'R1'));
  assert.equal(T.frGiven([{ k: 'era', e: 3, t: 100 }], 200, 'R1'), null);
  /* and the permit passes the nation's own frrs */
  assert.match(read('functions/civic.js'), /given = frGiven\(g\.exists \? g\.get\('g'\) : \[\], n\.founded, n\.frrs\);/);
});

/* ── the game: a reset and its start ── */
const TOOLS = cut('const FRG={uid:', 'Object.assign(ST_LOG,{frgift:');
function tools(o = {}) {
  const store = new Map(Object.entries(o.ls || {})), committed = [], toasts = [], dissolved = [];
  const c = vm.createContext({
    S: { uid: 'tA', nation: null, mode: 'world', frIn: true, moving: false, dissolving: false }, FR_IN: true, OBS: false, PV: false,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    window: { addEventListener() {} }, NORM_HOOKS: [], RES: ['food', 'timber', 'iron', 'oil', 'goods'],
    clone: J, commit: n => { committed.push(n); c.S.nation = n; }, toast: m => toasts.push(m),
    dissolve: () => { dissolved.push(c.S.nation && c.S.nation.name); return Promise.resolve(); },
    stockNow: n => ({ ...n.stock }), stockLimit: (n, r, v) => v, roundStock: s => s,
    costText: g => Object.entries(g).map(([k, v]) => v + ' ' + k).join(', '),
    rareAdd: (n, k, v) => { n.rare = n.rare || {}; n.rare[k] = (n.rare[k] || 0) + v; }, qtyName: (k, r) => k + ' ' + r,
    rsOf: () => null, RS_ERAS: [], hmQuiet: () => false, Promise, JSON, Number, Array, Set, Map, Object, String, Math, Date,
  });
  vm.runInContext(TOOLS.replace(/^const /gm, 'var ') + '\nthis.X={FRG,frgDue,frgApply,frgCarry,frgAfter};', c);
  c.X.FRG.uid = 'tA'; c.X.FRG.ready = true;
  return { c, X: c.X, store, committed, toasts, dissolved };
}
const nationOf = (founded, o = {}) => ({ name: 'Test A', founded, log: [], stock: { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 }, ...o });
const grants = () => [
  { id: 'old', k: 'gold', n: 5, t: 500, by: 'A' },
  ...FR.frStartGrants('mid', { t: 5000, by: 'Ownerland' }, (() => { let i = 0; return () => ['R1', 'e1', 'm1', 'g1'][i++]; })()),
];
const tick = () => new Promise(r => setImmediate(r));

test('the game: the reset in this browser, and its start on the nation founded after it', async () => {
  const G = tools();
  G.X.FRG.g = grants();
  G.c.S.nation = nationOf(1000);
  assert.deepEqual(G.X.frgDue(G.c.S.nation).map(x => x.id), ['R1'], 'the old nation is due the reset alone: the start is not its');
  const t0 = Date.now();
  G.X.frgApply();
  await tick();
  assert.deepEqual(G.dissolved, ['Test A'], 'dissolved, once');
  assert.deepEqual(G.committed, [], 'and nothing given to it');
  assert.deepEqual(J(G.X.frgCarry()), ['old', 'R1'], 'every grant there at the reset is carried over, but the reset’s own start');
  const af = G.X.frgAfter();
  assert.equal(af.r, 'R1');
  assert.ok(af.at >= t0 && af.at <= Date.now());
  /* the Ministry founds the next nation (the Reach's dissolve): it is the reset's, and takes the start */
  G.c.S.nation = nationOf(af.at + 1);
  G.X.frgApply();
  assert.equal(G.committed.length, 1);
  const n = G.committed[0];
  assert.equal(n.frrs, 'R1', 'written on the new nation');
  assert.deepEqual(J(n.rare), { gold: 200 });
  assert.deepEqual(J(n.stock), { food: 60010, timber: 60010, iron: 60010, oil: 60010, goods: 60010 });
  assert.deepEqual(J(n.frgd).sort(), ['R1', 'g1', 'm1', 'old'], 'the carried ones and the start’s, taken once');
  assert.equal(G.dissolved.length, 1, 'not reset again');
  assert.ok(G.toasts.some(m => /once your National Laboratory is founded/.test(m)), 'the era waits for the laboratory, as an era grant does');
  /* again: nothing more, and this browser forgets the reset */
  G.X.frgApply();
  assert.equal(G.committed.length, 1);
  assert.equal(G.X.frgAfter(), null);
  assert.deepEqual(G.X.frgDue(n).map(x => x.id), ['e1'], 'only the era, still waiting');
});

test('the game: a start never reaches the nation before the reset, nor one another browser founded', async () => {
  /* the old nation is still there (its dissolve did not happen): founded before this browser's reset, so not the reset's */
  const A = tools({ ls: { 'edictum.frg.after.tA': JSON.stringify({ r: 'R1', at: Date.now() + 864e5 }), 'edictum.frg.carry.tA': JSON.stringify(['old', 'R1']) } });
  A.X.FRG.g = grants();
  A.c.S.nation = nationOf(1000, { frgd: ['old', 'R1'] });
  A.X.frgApply();
  assert.deepEqual(A.committed, [], 'no start for the old nation');
  assert.equal(A.dissolved.length, 0);
  /* another browser: the nation was founded after the reset there, and this one never carried it out */
  const B = tools();
  B.X.FRG.g = grants();
  B.c.S.nation = nationOf(9000);
  B.X.frgApply();
  assert.deepEqual([B.committed.length, B.dissolved.length], [0, 0], 'nothing: the reset was before it, and the start is not its');
  /* a nation already the reset's takes it on another device too */
  const C = tools();
  C.X.FRG.g = grants();
  C.c.S.nation = nationOf(9000, { frrs: 'R1' });
  C.X.frgApply();
  assert.deepEqual(J(C.committed[0].rare), { gold: 200 });
});

test('the game: two resets waiting at once found one nation, with the newest reset’s start', async () => {
  const G = tools();
  let i = 0;
  const ids = ['R1', 'e1', 'm1', 'g1', 'R2'];
  G.X.FRG.g = [...FR.frStartGrants('late', { t: 5000, by: 'A' }, () => ids[i++]), ...FR.frStartGrants('fresh', { t: 6000, by: 'B' }, () => ids[i++])];
  G.c.S.nation = nationOf(1000);
  G.X.frgApply();
  await tick();
  assert.equal(G.dissolved.length, 1);
  assert.equal(G.X.frgAfter().r, 'R2');
  assert.deepEqual(J(G.X.frgCarry()).sort(), ['R1', 'R2', 'e1', 'g1', 'm1'], 'the older reset’s start is carried over with it');
  G.c.S.nation = nationOf(G.X.frgAfter().at + 1);
  G.X.frgApply();
  assert.equal(G.committed[0].frrs, 'R2');
  assert.equal(G.committed[0].rare, undefined, 'a new founding: nothing of the late game');
  /* the record keeps frrs */
  const n = {};
  G.c.NORM_HOOKS.forEach(f => f(n, { frrs: 'R2', frgd: ['R1'] }));
  assert.equal(n.frrs, 'R2');
  const m = {};
  G.c.NORM_HOOKS.forEach(f => f(m, { frrs: 'x'.repeat(41) }));
  assert.equal(m.frrs, undefined);
});

/* ── the Veteran ── */
const AFTER = cut('const FRR={start:', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.frr=");
function after(o = {}) {
  const P = cagPage(o), c = P.c, committed = [];
  Object.assign(c, {
    shopBadge: () => '<i>founder</i>', NORM_HOOKS: [], FR_IN: false, OBS: false, PV: false, clone: J,
    commit: n => { committed.push(n); c.S.nation = n; }, window: { addEventListener() {} },
  });
  Object.assign(c.S, { frVet: true, mode: 'world', nation: { name: 'Vetland', founded: 1 } }, o.S || {});
  vm.runInContext(AFTER.replace(/^const /gm, 'var ') + '\nthis.Y={FRR,frrSection,frrDryView,frvPill,frvWear,shopBadge,caAdmSection};', c);
  return { ...P, Y: c.Y, committed };
}

test('the Veteran’s badge: worn by a real nation that carries it, and put on by the Veteran’s own game, once', () => {
  const A = after(), Y = A.Y;
  const pill = Y.frvPill({ name: 'Vetland', frv: 1 });
  assert.match(pill, /<span class="club-seal fr-vet" title="Forbidden Reach Veteran: tested the update in the Forbidden Reach before it went live"><svg/);
  assert.match(pill, /<span class="club-seal-l">Forbidden Reach Veteran<\/span>/);
  assert.match(Y.frvPill({ frv: 1 }, 1), /class="club-seal fr-vet sm"[\s\S]*<span class="founder-sr">Forbidden Reach Veteran: tested/);
  for (const n of [{ frv: 1, npc: true }, { frv: true }, { frv: 2 }, {}, null]) assert.equal(Y.frvPill(n), '', JSON.stringify(n));
  assert.equal(Y.shopBadge({ frv: 1 }), '<i>founder</i>' + pill.replace('Vetland', ''), 'beside the Shop’s marks, wherever they are');
  /* the record keeps it only as 1 */
  for (const [d, want] of [[{ frv: 1 }, 1], [{ frv: true }, undefined], [{ frv: '1' }, undefined], [{}, undefined]]) {
    const n = { frv: 1 };
    A.c.NORM_HOOKS.forEach(f => f(n, d));
    assert.equal(n.frv, want, JSON.stringify(d));
  }
  /* the Veteran's own game puts it on, and says so */
  assert.equal(Y.frvWear(), true);
  assert.equal(A.committed.length, 1);
  assert.equal(A.committed[0].frv, 1);
  assert.match(A.toasts[0], /now wears the Forbidden Reach Veteran badge/);
  assert.equal(Y.frvWear(), false, 'once');
  /* never without the claim, in the Reach, observing, or on another page than the player's own */
  for (const S of [{ frVet: false }, { mode: 'local' }, { nation: null }, { moving: true }]) assert.equal(after({ S }).Y.frvWear(), false, JSON.stringify(S));
  const B = after();
  B.c.FR_IN = true;
  assert.equal(B.Y.frvWear(), false, 'not in the Reach');
});

test('the server: the badge is kept only for an account the server made a Veteran, and goes with a closed account', () => {
  const civic = read('functions/civic.js'), elig = read('functions/eligibility.js'), fb = read('functions/forbidden.js'), rules = read('firestore.rules');
  assert.match(civic, /if \(own\(n, 'frv'\) && !\(n\.frv === 1 && who\.frv === true && !inFr\(\)\)\) delete n\.frv;/);
  /* before the record is written (result.j) */
  assert.ok(civic.indexOf("delete n.frv;") < civic.indexOf('const result = { j: JSON.stringify(n)'));
  assert.match(elig, /frv: u\.customClaims\?\.frv === 1,/, 'identity() reads the claim from the account, not the token');
  assert.match(fb, /export const FR_ADMIN_OPS = \['frRoles', 'setFr', 'frTool', 'frResetDry', 'frReset'\];/);
  assert.match(fb, /if \(data\.op === 'frResetDry' \|\| data\.op === 'frReset'\) return frResetAdmin\(actor, data\);/);
  assert.match(fb, /await defaultDb\(\)\.doc\(FR_VET_COL \+ '\/' \+ uid\)\.delete\(\);/, 'frForget takes the Veteran’s record');
  assert.doesNotMatch(rules, /match \/frVet\//, 'no client reads or writes a Veteran’s record');
  assert.match(rules, /\/\/ {3}frVet\/\{uid\} {14}\{t, parts, press, name, test\}/);
  /* the claim is set beside every other claim, and the record once (create) */
  const fr = read('functions/fr-reset.js');
  assert.match(fr, /tx\.create\(ref, \{ t: now, parts, press, name: r\.real, test: r\.name \}\);/);
  assert.match(fr, /setCustomUserClaims\(r\.holder, \{ \.\.\.\(u\.customClaims \|\| \{\}\), frv: 1 \}\)/);
  /* the shim reads it from the token the page already has */
  assert.match(read('src/shim.js'), /frVet: function \(\) \{\s*var u = A\.auth && A\.auth\.currentUser;\s*return Promise\.resolve\(!!\(u && A\.claimsUid === u\.uid && A\.claims && A\.claims\.frv === 1\)\);/);
});

test('going live: the Reach afterwards runs once a switch is on, and its reset only when every part went live', () => {
  const g = read('functions/ca-golive.js');
  const run = g.slice(g.indexOf('export async function caGoRun('), g.indexOf('export async function caGoClock('));
  const after_ = run.indexOf("if (turned.length) results.push(...await frAfterGoLive(db, p, { id, parts: turned, reset: !error, now: Date.now() }));");
  assert.ok(after_ > run.indexOf("await db.doc(CA_DOC).set({ parts: { [part]: true }"), 'after the switches');
  assert.ok(after_ < run.indexOf("tx.update(ref, { state, doneAt: end, results"), 'and in the press’s results');
  assert.match(run, /const turned = results\.filter\(r => r && r\.on\)\.map\(r => r\.part\);/);
  /* the press takes the start, '' leaving the Reach as it is, and records it */
  assert.match(g, /fr = frStartOf\(data && data\.fr, \{ none: true \}\);/);
  assert.match(g, /state: 'scheduled', digest: dry\.digest, nations: dry\.nations\.total, fr \}\);/);
  /* the Reach's counts are not in the digest */
  const dg = g.slice(g.indexOf('export function caGoDigest('), g.indexOf('export const CA_GO_SAME'));
  assert.doesNotMatch(dg, /reach/);
  const fr = read('functions/fr-reset.js');
  assert.match(fr, /if \(start && reset\) \{/);
  assert.match(fr, /catch \(e\) \{ out\.push\(\{ reach: false, error:/, 'a failure is reported, not thrown: the parts stay live');
});

/* ── the admin portal ── */
const GATE = cut('/* ca-core */', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca=");
test('the switches region by region: the Reach always on, every real region as its switches have it', () => {
  const REGIONS = [{ id: 'meridian', name: 'Meridian Reach' }, { id: 'greywater', name: 'Greywater' }];
  const c = vm.createContext({ RCTRL: { states: {} }, REG: { id: 'meridian' }, REGIONS, esc });
  vm.runInContext(GATE.replace(/^const /gm, 'var ') + '\nthis.X={caAdmSection};', c);
  const rowOf = (h, reg) => (h.match(new RegExp(`<tr data-ca-reg="${reg}">[\\s\\S]*?</tr>`)) || [''])[0];
  let h = c.X.caAdmSection();
  assert.match(h, /<details class="ca-adm-by"><summary>Region by region: each part’s switch in the Forbidden Reach and the 2 real regions<\/summary>/);
  assert.match(h, /stays open until the last part ships/);
  assert.equal((h.match(/<tr data-ca-reg=/g) || []).length, 3, 'the Reach and each real region');
  assert.equal((h.match(/<th scope="col"><abbr title="/g) || []).length, KEYS.length, 'a column a part');
  assert.equal((rowOf(h, 'forbidden').match(/class="ca-m on"/g) || []).length, KEYS.length, 'every part on in the Reach');
  assert.match(rowOf(h, 'forbidden'), /The Forbidden Reach<br><span class="hint">always on: testing/);
  assert.equal((rowOf(h, 'meridian').match(/class="ca-m on"/g) || []).length, 0);
  assert.match(rowOf(h, 'greywater'), /<span class="sr">Off<\/span>/);
  assert.doesNotMatch(h, /<b>On<\/b>/, 'the gate’s own list still says all off');
  c.RCTRL.states = { _ca: { parts: { pa1: true } } };
  h = c.X.caAdmSection();
  const col = KEYS.indexOf('pa1');
  for (const reg of ['meridian', 'greywater']) {
    const cells = rowOf(h, reg).match(/<td class="ca-m[^"]*">/g);
    assert.deepEqual(cells.map((x, i) => [i, /on/.test(x)]).filter(([, on]) => on).map(([i]) => i), [col], reg + ': pa1 alone');
  }
  assert.equal((h.match(/<tr data-ca-part=/g) || []).length, KEYS.length, 'the gate’s own list is as it was');
  /* without the regions' list (the gate's own tests), the Reach's row alone */
  const d = vm.createContext({ RCTRL: { states: {} }, REG: { id: 'meridian' }, esc });
  vm.runInContext(GATE.replace(/^const /gm, 'var ') + '\nthis.X={caAdmSection};', d);
  assert.equal((d.X.caAdmSection().match(/<tr data-ca-reg=/g) || []).length, 1);
});

const dryOf = (o = {}) => ({ at: 1, parts: ['ca1'], ok: true, problems: [], digest: 'abc', server: { build: 'b1' },
  nations: { total: 12, npcs: 150, regions: { meridian: 12 } }, reach: { nations: 5, linked: 4, vetNew: 2, vetHave: 1 },
  plan: [{ part: 'ca1', label: SV.CA_PARTS.ca1, on: false, ready: true, pending: '', steps: [] }], ...o });

test('the go-live dry run: the Reach afterwards, the start sent with the press, and what the press did', async () => {
  const P = cagPage({ answer: d => d.op === 'caGoPress' ? { state: 'done' } : d.op === 'caGoList' ? { at: 1, presses: [] } : {} }), X = P.X;
  let h = X.cagDryView(dryOf());
  assert.match(h, /<div class="cag-part cag-reach" data-cag-reach><h4 class="cag-ph">The Forbidden Reach afterwards<\/h4>/);
  assert.match(h, /It stays open: testers carry on with the parts still dark, and every part goes live there first\./);
  assert.match(h, /<b>5<\/b> test nations in it now\./);
  assert.match(h, /<select class="input" id="cag-fr" data-cag="cag-fr"><option value="fresh" selected>A new founding<\/option>[\s\S]*<option value="">Leave them as they are<\/option><\/select>/);
  assert.match(h, /<span class="hint" id="cag-fr-line" aria-live="polite">Each is founded again, with nothing more\.<\/span>/);
  assert.match(h, /<b>2<\/b> testers with a nation of their own would become Forbidden Reach Veterans \(1 already is\): a badge on their real nation, given once\./);
  assert.ok(h.indexOf('data-cag-reach') < h.indexOf('id="cag-press"'), 'before the press');
  /* no press, no start to choose; a Reach that cannot be read says so */
  assert.doesNotMatch(X.cagDryView(dryOf({ ok: false, problems: ['no'] })), /id="cag-fr"/);
  assert.match(X.cagDryView(dryOf({ reach: { err: 'The Forbidden Reach could not be read: down' } })), /<li class="cag-no">The Forbidden Reach could not be read: down<\/li>/);
  assert.doesNotMatch(X.cagDryView(dryOf({ reach: undefined })), /data-cag-reach/, 'a server from before this build');
  /* the start chosen, and sent with the press */
  const line = { textContent: '' };
  P.els['cag-fr-line'] = line;
  await P.fire('change', { target: { dataset: { cag: 'cag-fr' }, value: 'late' } });
  assert.equal(X.CAG.fr, 'late');
  assert.match(line.textContent, /era 6, 100,000 of each material and 500 gold bars/);
  await P.fire('change', { target: { dataset: { cag: 'cag-fr' }, value: 'nope' } });
  assert.equal(X.CAG.fr, '', 'anything else leaves the Reach as it is');
  await P.fire('change', { target: { dataset: { cag: 'cag-fr' }, value: 'head' } });
  X.CAG.dry = dryOf();
  await P.fire('click', { target: { closest: () => ({ dataset: { act: 'cag-press' } }) } });
  assert.deepEqual(J(P.calls.find(d => d.op === 'caGoPress')), { op: 'caGoPress', parts: ['ca1'], at: 0, digest: 'abc', fr: 'head' });
  assert.equal(X.CAG.fr, 'fresh', 'back to the default for the next press');
  /* the press's row: the reset and the Veterans, or why not */
  const row = X.cagPressRow({ id: 'g' + '1'.repeat(19), parts: ['ca1'], state: 'done', doneAt: 5, t: 1, now: true,
    results: [{ part: 'ca1', on: true }, { reach: { n: 4, start: 'mid', failed: [] } }, { vet: { granted: 2, had: 1, failed: [] } }] });
  assert.match(row, /Forbidden Reach: 4 test nations reset \(The middle game\)/);
  assert.match(row, /Veterans: 2 new, 1 already/);
  assert.match(X.cagPressRow({ id: 'g' + '2'.repeat(19), parts: ['ca1'], state: 'done', doneAt: 5, t: 1, now: true, results: [{ part: 'ca1', on: true }, { reach: false, error: 'The Forbidden Reach was not reset: boom' }] }),
    /<span class="err">The Forbidden Reach was not reset: boom<\/span>/);
  /* a press set for a time says what it will do to the Reach */
  assert.match(X.cagPressRow({ id: 'g' + '3'.repeat(19), parts: ['ca1'], state: 'scheduled', at: 9, t: 1, fr: 'late' }), /then the Forbidden Reach: the late game/);
  assert.match(X.cagPressRow({ id: 'g' + '4'.repeat(19), parts: ['ca1'], state: 'scheduled', at: 9, t: 1, fr: '' }), /then the Forbidden Reach: left as it is/);
});

test('the reset at any other time: a start, a dry run, the badge only once a part is live, one confirmation', async () => {
  const D = { at: 7, start: 'fresh', line: 'founded again, with nothing more', on: [], nations: 3, linked: 2, orphan: 1, vetNew: 1, vetHave: 0, digest: 'd1',
    rows: [{ test: 't1', name: 'Test One', real: 'Vet One', role: true, vet: false, due: true }, { test: 't2', name: 'Test Two', real: '', role: true, vet: false, due: false }, { test: 'lost', name: 'Test lost', orphan: true }] };
  const A = after({ answer: d => d.op === 'frResetDry' ? { ...D, start: d.start } : d.op === 'frReset' ? { reset: { n: 2, failed: [], start: d.start }, ...(d.vet ? { vets: { granted: 1, had: 0 } } : {}) } : {} }), Y = A.Y;
  let h = Y.frrSection();
  assert.match(h, /<section class="section frr" id="frr" aria-labelledby="frr-h"><h2 class="h2" id="frr-h">Reset the Forbidden Reach<\/h2>/);
  assert.match(h, /Nothing is deleted: the testers, their test accounts and their roles stay/);
  assert.match(h, /<select class="input" id="frr-start" data-frr="frr-start"><option value="fresh" selected>/);
  assert.doesNotMatch(h, /Leave them as they are/, 'a reset of its own always has a start');
  assert.match(Y.caAdmSection(), /<section>switches<\/section>[\s\S]*id="frr"/, 'below the go-live section');
  assert.equal(after({ owner: false }).Y.frrSection(), '', 'the owner’s alone, as going live is');
  const click = act => A.fire('click', { target: { closest: () => ({ dataset: { act } }) } });
  await A.fire('change', { target: { dataset: { frr: 'frr-start' }, value: 'mid' } });
  assert.equal(Y.FRR.start, 'mid');
  await click('frr-dry');
  assert.deepEqual(J(A.calls.at(-1)), { op: 'frResetDry', start: 'mid' });
  h = Y.frrSection();
  assert.match(h, /<b>2<\/b> test nations would be reset\. Each is founded again, with research up to era 4/);
  assert.match(h, /1 test nation has no tester’s account and is left as it is\./);
  assert.match(h, /<li>Test One <span class="hint">· Vet One<\/span><\/li><li>Test Two <span class="hint">· no nation of their own<\/span><\/li><li>Test lost <span class="hint">· no tester’s account: left as it is<\/span><\/li>/);
  assert.match(h, /The Veteran badge is given once a part has gone live in the real regions\./);
  assert.doesNotMatch(h, /id="frr-vet"/);
  assert.doesNotMatch(h, /id="frr-go"/, 'not before Reset…');
  await click('frr-ask');
  assert.match(Y.frrSection(), /<button type="button" class="btn" id="frr-go" data-act="frr-go">Reset 2 test nations<\/button>/);
  await click('frr-go');
  assert.deepEqual(J(A.calls.at(-1)), { op: 'frReset', start: 'mid', digest: 'd1', vet: false });
  assert.match(A.toasts.at(-1), /^2 test nations reset to the middle game\.$/);
  assert.equal(Y.FRR.dry, null);
  /* with a part live: the badge can be asked for */
  Y.FRR.dry = { ...D, on: ['ca1'] };
  h = Y.frrSection();
  assert.match(h, /<input type="checkbox" id="frr-vet" data-frr="vet"> Also make the testers with a nation of their own Forbidden Reach Veterans: <b>1<\/b> would be\./);
  await A.fire('change', { target: { dataset: { frr: 'vet' }, checked: true } });
  await click('frr-ask');
  await click('frr-go');
  assert.deepEqual(J(A.calls.at(-1)), { op: 'frReset', start: 'fresh', digest: 'd1', vet: true });
  assert.match(A.toasts.at(-1), /1 new Veteran\.$/);
  /* a refusal that the Reach changed since: the dry run goes, to be run again */
  const B = after({ answer: d => { if (d.op === 'frReset') throw Object.assign(new Error('Something changed since the dry run.'), { code: 'fr_changed' }); return D; } });
  B.Y.FRR.dry = D; B.Y.FRR.ask = true;
  await B.fire('click', { target: { closest: () => ({ dataset: { act: 'frr-go' } }) } });
  assert.equal(B.Y.FRR.dry, null);
  assert.match(B.Y.FRR.err, /changed since the dry run/);
});
