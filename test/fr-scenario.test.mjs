// The Forbidden Reach's scenario buttons (docs/forbidden-reach.md › 13; part 0, PR 13; #776): a tester sets a situation up
// at once with one of the Reach's computer nations, "Start a war with me", "Besiege my capital" and "Offer me a pact".
// Checked here, without the emulators:
//   - the scenarios are the same in the server and the game, and the server refuses every one outside the Reach;
//   - civic routes the op, and trAnswer signs a computer nation's offer without a record to read;
//   - the game's war grant: the computer nation declares war as npcWarTick does, once, and only a computer nation;
//   - the computer nations to choose from, neighbours first, and what the press sends for each scenario;
//   - the page (game/lazy/frscen.js, from the file alone): three cards, the neighbours first, the treaty's kind, the press;
//   - a siege by a computer nation on its page, with the word that it makes no final assault, and nothing new on a
//     computer nation's page without one (the real regions, where none lays a siege);
//   - the page, its menu entry and the banner's button for a tester inside the Reach alone.
// The server's side on the emulators is test/fr-scenario-admin.test.mjs; one scenario in the browser is in
// test/forbidden-enter-e2e.mjs. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { FR_SCEN_KEYS, frScenario, isFrScenarioOp } from '../functions/fr-scenario.js';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const game = gameSource();
const PART = read('game/parts/js/2026-12-14-reach-scenarios.js');
const J = v => JSON.parse(JSON.stringify(v)); /* made in the game's own realm */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function fn(name) {
  const at = game.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = game.indexOf('{', at), depth = 0;
  for (; i < game.length; i++) { if (game[i] === '{') depth++; else if (game[i] === '}' && --depth === 0) break; }
  return game.slice(at + 1, i + 1);
}

/* the game's part, run with a stand-in game: a tester in the Reach (or not), the Reach's computer nations, a border with two */
function part({ inReach = true, nation = { name: 'Testland', capital: 'Teston', loc: { c: 77 }, log: [], founded: 1 }, req } = {}) {
  const calls = [], toasts = [], drawn = { n: 0 }, went = [];
  const window = { EDICTUM_PROBE: function () {} }, document = { addEventListener() {} };
  const S = { frIn: inReach, nation, mode: 'world', uid: 'u1' };
  const NPCS = [{ id: 'npc-forbidden-zed', name: 'Zed' }, { id: 'npc-forbidden-errata', name: 'Errata' }, { id: 'npc-forbidden-nullmark', name: 'Nullmark' }, { id: 'npc-forbidden-abacus', name: 'Abacus' }];
  const ctx = vm.createContext({
    window, document, S, FR_IN: inReach, OBS: false, PV: false, npcsUp: () => NPCS, NPC_NATIONS: NPCS, NPC_SET: new Set(NPCS.map(x => x.id)),
    myId: () => 'u1', geoProfile: () => ({ nb: [{ id: 'npc-forbidden-zed', e: 1 }, { id: 'npc-forbidden-nullmark', e: 1 }, { id: 'npc-forbidden-abacus', e: 0 }] }),
    warIn: (n, id) => !!(n.wars && n.wars[id] && !((n.peace && n.peace[id]) > n.wars[id].t)), tyPeace: (a, b) => b === 'npc-forbidden-errata' ? { k: 'nap' } : null,
    cellOf: l => l && Number.isInteger(l.c) ? l.c : -1, nameOf: id => (NPCS.find(x => x.id === id) || {}).name || '',
    alReq: async d => { calls.push(JSON.parse(JSON.stringify(d))); if (req) return req(d); return { ok: true, s: d.s, npc: d.npc, name: 'Zed', ...(d.s === 'pact' ? { k: d.k } : {}) }; },
    alErrText: e => 'refused: ' + (e && e.message), toast: m => toasts.push(m), render: () => { drawn.n++; }, go: v => went.push(v),
    TY_K: { nap: ['Non-aggression pact'], trade: ['Trade agreement'], research: ['Research pact'], drill: ['Joint military training'] },
    tyA: k => ({ nap: 'a non-aggression pact', trade: 'a trade agreement' })[k] || 'a treaty',
    FRG_APPLY: { mat() { return 'materials'; } }, LZ_API: {}, EXT_PAGES: [], NAV_LABELS: {}, NAV_ICONS: {}, NAV_SVG: s => s, VIEWS_EXT: {},
    lzMod: () => null, lzWait: (k, l) => `Loading ${l}…`, canFeature: () => true, featureAt: () => 2, fmtPop: p => p + ' million',
    navGroups: () => [{ k: 'other', items: [['frscen', 'Scenarios'], ['help', 'Help']] }, { k: 'reach', items: [['frscen', 'Scenarios']] }],
  });
  vm.runInContext(PART, ctx);
  return { ctx, P: window.EDICTUM_PROBE.frScen(), calls, toasts, drawn, went, S };
}

test('the scenarios are the same in the server and the game, the three the issue asks for and the three of the casus belli (#840, #841, #842), the base siege (#832), the ceasefire (#845) and the offer of peace (#848)', () => {
  assert.deepEqual([...FR_SCEN_KEYS], ['war', 'siege', 'casus', 'casuswar', 'undecl', 'casusans', 'basesiege', 'cease', 'peace', 'ask', 'fade', 'pact']);
  const { P } = part();
  assert.deepEqual(J(P.FRS.map(s => s.k)), [...FR_SCEN_KEYS]);
  assert.deepEqual(J(P.FRS.map(s => s.n)), ['Start a war with me', 'Besiege my capital', 'Send me a casus belli', 'Go to war with me while I was away', 'Declare war on me without a cause', 'Answer my casus belli', 'Besiege and take a base', 'Offer me a ceasefire', 'Offer me peace', 'Ask me for passage', 'Let my army fade', 'Offer me a pact']);
});

test('the server refuses every scenario outside the Reach, before it reads anything', async () => {
  const db = new Proxy({}, { get() { throw new Error('nothing is read'); } });
  for (const s of [...FR_SCEN_KEYS, 'nope']) {
    await assert.rejects(frScenario(db, 'u1', { s, npc: 'npc-forbidden-zed' }), e => e.details && e.details.code === 'fr_scen_real' && /Forbidden Reach alone/.test(e.message), s);
  }
  assert.equal(isFrScenarioOp('frScenario'), true);
  assert.equal(isFrScenarioOp('frTool'), false);
});

test('civic routes the op, paces it, and trAnswer signs a computer nation’s offer without a record to read', () => {
  const civic = read('functions/civic.js'), tr = read('functions/treaties.js');
  assert.match(civic, /import \{ frScenario, isFrScenarioOp \} from '\.\/fr-scenario\.js';/);
  assert.match(civic, /&& !isFrScenarioOp\(op\)\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);/);
  assert.match(civic, /\.\.\.\(isFrScenarioOp\(op\) \? \[\['fs:' \+ uid, 12, 1 \/ 5\]\] : \[\]\)/);
  assert.match(civic, /if \(isFrScenarioOp\(d\.op\)\) return frScenario\(db, uid, d\);/);
  const ans = tr.slice(tr.indexOf('async function trAnswer('), tr.indexOf('async function trCancel('));
  assert.match(ans, /const npc = T\.npc === true \? NPC\.get\(T\.a\) : null;/);
  assert.ok(ans.indexOf('if (npc) {') < ans.indexOf("db.doc('nations/' + T.a)"), 'a computer nation’s offer reads no record');
  assert.match(ans, /warWithNpc\(e\.n, T\.a\) \|\| await npcFell\(tx, db, npc\.reg, T\.a\)\) \{ tx\.delete\(ref\); return \{ ok: false, why: 'gone' \}; \}/);
});

test('the war’s grant: the computer nation declares war as npcWarTick does, once, and only a computer nation', () => {
  const { ctx, toasts } = part();
  const war = ctx.FRG_APPLY.war, n = { name: 'Testland', log: [], peace: { 'npc-forbidden-zed': 5 }, wars: { 'npc-forbidden-zed': { t: 2, by: 1 } } };
  assert.equal(typeof ctx.FRG_APPLY.mat, 'function', 'the tester tools’ own grants stay');
  assert.equal(war(n, { npc: 'npc-forbidden-zed', nm: 'Zed' }, { now: 1000 }), '', 'nothing for the grant’s line: the declaration has its own');
  assert.deepEqual(J(n.wars['npc-forbidden-zed']), { t: 1000, by: 1 });
  assert.equal(n.peace['npc-forbidden-zed'], undefined, 'the old peace gone');
  assert.deepEqual(J(n.wh), [{ w: 'npc-forbidden-zed', a: 2, b: 5 }], 'the old war in the history');
  assert.deepEqual(J(n.log[0]), { t: 1000, k: 'npcwar', a: 'npc-forbidden-zed', b: 'Zed' });
  assert.deepEqual(toasts, ['Zed has declared war on Testland.']);
  /* at war already: nothing more */
  assert.equal(war(n, { npc: 'npc-forbidden-zed' }, { now: 2000 }), '');
  assert.equal(n.wars['npc-forbidden-zed'].t, 1000);
  assert.equal(n.log.length, 1);
  /* a player, or a real region's computer nation: never */
  for (const id of ['u2', 'npc-vellmark', '']) { const m = { name: 'X', log: [] }; war(m, { npc: id }, { now: 1 }); assert.equal(m.wars, undefined, id); }
});

test('the computer nations to choose from: neighbours first, each with what stands between them', () => {
  const { P, S } = part();
  S.nation.wars = { 'npc-forbidden-nullmark': { t: 3, by: 1 } };
  const L = P.frsNpcs();
  assert.deepEqual(L.map(x => x.name), ['Nullmark', 'Zed', 'Abacus', 'Errata'], 'the two with a shared border first (a border across water is not one)');
  assert.deepEqual(L.map(x => [x.nb, x.war, x.pact]), [[true, true, ''], [true, false, ''], [false, false, ''], [false, false, 'nap']]);
  assert.equal(P.frsPick('war', L).id, 'npc-forbidden-nullmark', 'the first neighbour unless one is picked');
  P.FRSC.npc.war = 'npc-forbidden-abacus';
  assert.equal(P.frsPick('war', L).id, 'npc-forbidden-abacus');
  P.FRSC.npc.war = 'npc-gone';
  assert.equal(P.frsPick('war', L).id, 'npc-forbidden-nullmark', 'one no longer there falls back');
});

test('the press sends the scenario, the computer nation, the capital for a siege and the kind for a pact', async () => {
  const { P, calls, toasts } = part();
  P.FRSC.npc.war = P.FRSC.npc.pact = P.FRSC.npc.siege = 'npc-forbidden-zed';
  await P.frsRun('war'); await P.frsRun('siege');
  P.FRSC.k = 'trade'; await P.frsRun('pact');
  assert.deepEqual(calls, [{ op: 'frScenario', s: 'war', npc: 'npc-forbidden-zed' }, { op: 'frScenario', s: 'siege', npc: 'npc-forbidden-zed', c: 77 },
    { op: 'frScenario', s: 'pact', npc: 'npc-forbidden-zed', k: 'trade' }]);
  assert.match(P.FRSC.msg.war, /^Zed declares war on Testland\./);
  assert.match(P.FRSC.msg.siege, /^Zed has laid siege to Teston\. It shows in your notices/);
  assert.equal(P.FRSC.msg.pact, 'Zed offers you a trade agreement. Answer it on the Diplomacy page, under Treaties.');
  assert.equal(toasts.length, 3);
  assert.equal(P.frsDone('siege', { name: 'Zed', war: 'g1' }), 'Zed has laid siege to Teston, and declared war first. It shows in your notices and on its page.');
  assert.match(P.frsDone('siege', { name: 'Zed', again: true }), /siege of Teston stands already/);
  assert.match(P.frsDone('pact', { name: 'Zed', again: true }), /offer waits for your answer/);
  /* a refusal is said where the button is, and nothing waits */
  const R = part({ req: () => { throw new Error('Zed is at war with you already.'); } });
  assert.equal(await R.P.frsRun('war'), null);
  assert.equal(R.P.FRSC.msg.war, 'refused: Zed is at war with you already.');
  assert.equal(R.P.FRSC.err.war, true);
  assert.equal(R.P.FRSC.busy, '');
  /* a capital not on the map: nothing is sent */
  const C = part({ nation: { name: 'Testland', log: [] } });
  assert.equal(await C.P.frsRun('siege'), null);
  assert.deepEqual(C.calls, []);
  assert.equal(C.P.FRSC.msg.siege, 'Your capital is not on the map yet.');
  /* a base siege: the hex the sieges' part finds on that nation's land (#832); none, and why, when there is no base to march from */
  const B = part({ req: d => ({ ok: true, s: d.s, npc: d.npc, name: 'Zed', nm: 'Camp Ember', c: d.c, war: 'g1' }) });
  B.ctx.hex = 4321; B.ctx.bases = [{ id: 'b1' }]; vm.runInContext('function cbgSceneHex(id){return hex;}function cabMine(){return bases;}', B.ctx);
  B.P.FRSC.npc.basesiege = 'npc-forbidden-zed'; await B.P.frsRun('basesiege');
  assert.deepEqual(B.calls, [{ op: 'frScenario', s: 'basesiege', npc: 'npc-forbidden-zed', c: 4321 }]);
  assert.equal(B.P.FRSC.msg.basesiege, 'Your division besieges Camp Ember of Zed, which declared war first. The final storm comes in two minutes.');
  B.ctx.hex = -1; assert.equal(await B.P.frsRun('basesiege'), null); assert.match(B.P.FRSC.msg.basesiege, /^Zed has no land for a base/);
  B.ctx.bases = []; await B.P.frsRun('basesiege'); assert.match(B.P.FRSC.msg.basesiege, /^Found a military base first/); assert.equal(B.calls.length, 1);
});

test('the page, its menu entry and the banner’s button for a tester inside the Reach alone', async () => {
  const In = part(), Out = part({ inReach: false });
  assert.equal(In.P.frsMay(), true);
  assert.deepEqual(In.ctx.navGroups().map(g => g.items.map(i => i[0])), [['frscen', 'help'], ['frscen']]);
  assert.match(In.ctx.frsBarBtn(), /data-act="frs-go">Scenarios<\/button>/);
  assert.match(In.ctx.VIEWS_EXT.frscen(), /Loading the scenarios…/, 'the page waits for its lazy file');
  assert.equal(Out.P.frsMay(), false);
  assert.deepEqual(Out.ctx.navGroups().map(g => g.items.map(i => i[0])), [['help']], 'in a real region, not in the menu');
  assert.equal(Out.ctx.frsBarBtn(), '');
  assert.match(Out.ctx.VIEWS_EXT.frscen(), /for testers, inside the Forbidden Reach/);
  assert.equal(await Out.P.frsRun('war'), null);
  assert.deepEqual(Out.calls, [], 'nothing is sent from a real region');
  /* the banner draws the button beside the tester tools' */
  assert.match(game, /\$\{typeof frtBarBtn==='function'\?frtBarBtn\(\):''\}\$\{typeof frsBarBtn==='function'\?frsBarBtn\(\):''\}/);
});

/* the page, from its lazy file alone, with a stand-in G */
function page({ warOk = true } = {}) {
  const on = {}, ran = [], went = [];
  const window = {}, document = { addEventListener: (t, f) => { (on[t] || (on[t] = [])).push(f); } };
  const ctx = vm.createContext({ window, document });
  vm.runInContext(read('game/lazy/frscen.js'), ctx);
  const FRSC = { npc: {}, k: 'nap', st: 'quiet', busy: '', msg: {}, err: {} };
  const L = [{ id: 'npc-forbidden-zed', name: 'Zed', nb: true, war: true, pact: '' }, { id: 'npc-forbidden-errata', name: 'Errata', nb: false, war: false, pact: 'nap' }];
  const { P } = part();
  const M = window.EdictumLazy.frscen({ S: { nation: { name: 'Testland' } }, FRS: P.FRS, FRSC, FRS_ST: { quiet: 'Quiet', unrest: 'Unrest' }, TY_K: { nap: ['Non-aggression pact'], drill: ['Joint military training'] }, esc,
    render() {}, go: v => went.push(v), frsMay: () => true, frsNpcs: () => L, frsPick: (k, l) => l.find(x => x.id === FRSC.npc[k]) || l[0], frsRun: k => ran.push(k),
    warOk: () => warOk, warAt: () => 2, fmtPop: p => p + ' million' });
  const fire = (t, e) => (on[t] || []).forEach(f => f(e));
  const press = (act, k) => fire('click', { target: { closest: () => ({ dataset: { act, ...(k ? { k } : {}) } }) } });
  return { M, FRSC, ran, went, fire, press };
}

test('the page: a card for each scenario, the neighbours first, the treaty’s kind, and the press', () => {
  const { M, FRSC, ran, went, fire, press } = page();
  const html = M.view();
  assert.match(html, /<h1 class="display">Scenarios<\/h1>/);
  assert.match(html, /acts on Testland alone, and on nothing outside the Forbidden Reach/);
  assert.equal((html.match(/data-act="frs-run"/g) || []).length, 12);
  /* an army that fades (#851) needs a stage and no computer nation */
  assert.equal((html.match(/data-frs-npc=/g) || []).length, 11); assert.equal((html.match(/data-frs-stage/g) || []).length, 1); assert.doesNotMatch(html, /data-frs-npc="fade"/);
  fire('change', { target: { dataset: { frsStage: '' }, value: 'unrest' } }); fire('change', { target: { dataset: { frsStage: '' }, value: 'nope' } }); assert.equal(FRSC.st, 'unrest'); assert.match(M.view(), /value="unrest" selected/);
  assert.match(html, /<optgroup label="Your neighbours"><option value="npc-forbidden-zed" selected>Zed \(at war with you\)<\/option><\/optgroup><optgroup label="The others"><option value="npc-forbidden-errata">Errata \(a pact binds you\)<\/option><\/optgroup>/);
  assert.equal((html.match(/data-frs-kind/g) || []).length, 1, 'the kind of treaty for the pact alone');
  assert.match(html, /<option value="drill">Joint military training<\/option>/);
  assert.doesNotMatch(html, /can fight back once/, 'a nation big enough for war is told nothing');
  fire('change', { target: { dataset: { frsNpc: 'siege' }, value: 'npc-forbidden-errata' } });
  assert.equal(FRSC.npc.siege, 'npc-forbidden-errata');
  fire('change', { target: { dataset: { frsKind: '' }, value: 'drill' } });
  assert.equal(FRSC.k, 'drill');
  fire('change', { target: { dataset: { frsKind: '' }, value: 'nope' } });
  assert.equal(FRSC.k, 'drill', 'a kind the game does not know is not taken');
  press('frs-run', 'siege');
  assert.deepEqual(ran, ['siege']);
  FRSC.msg.pact = 'Zed offers you a non-aggression pact.';
  assert.match(M.view(), /data-act="frs-dp">Open the Diplomacy page/);
  press('frs-dp');
  assert.deepEqual(went, ['diplomacy']);
  FRSC.busy = 'war';
  assert.match(M.view(), /Setting it up…/);
  assert.equal((M.view().match(/data-act="frs-run" data-k="\w+" disabled/g) || []).length, 12, 'one press at a time');
  assert.match(page({ warOk: false }).M.view(), /can fight back once it has 2 million people/);
});

/* the siege part of the war box, cut from the game */
function siegeBox({ npc, theirs }) {
  const ctx = vm.createContext({
    S: { mode: 'world', nation: { name: 'Testland', capital: 'Teston' }, wrSurr: '' }, myId: () => 'u1', esc, peaceWhen: () => 'in 2 hours', SIEGE_MAX: 72 * 36e5, TRIB_SHARE: 0.1, WR: { busy: '' },
    warWith: () => ({ war: true, direct: true, g: 'c' }), wrSiege: (a, d) => theirs && a === 'x' && d === 'u1' ? { t: 1, c: 7 } : null, wrSiegeReady: () => Date.now() + 36e5,
    territory: () => ({}), wrSiegeWhy: () => 'Zedgrad can be besieged once it stands alone.', wrFallWords: () => '',
  });
  vm.runInContext(fn('wrSiegeBox') + ';this.box=wrSiegeBox;', ctx);
  return ctx.box({ id: 'x', npc, n: { name: 'Zed', capital: 'Zedgrad' } });
}

test('a computer nation’s siege on its page, saying it makes no final assault; nothing new on its page without one', () => {
  const h = siegeBox({ npc: true, theirs: true });
  assert.match(h, /<b>Zed besieges Teston\.<\/b>/);
  assert.match(h, /data-act="wr-surr-ask" data-id="x">Surrender…/);
  assert.match(h, /A computer nation makes no final assault: the siege lifts when its time is up, with a peace, or with a surrender\./);
  assert.equal(siegeBox({ npc: true, theirs: false }), '<div class="wr-siege"><p class="hint wr-sg">Zedgrad can be besieged once it stands alone.</p></div>', 'without one: when its own capital may be besieged, as a player’s');
  const p = siegeBox({ npc: false, theirs: true });
  assert.match(p, /<b>Zed besieges Teston\.<\/b>/);
  assert.doesNotMatch(p, /makes no final assault/, 'a player’s siege as before');
});

test('the notices of a computer nation’s siege give the time it lifts, not a final assault; a player’s as before', () => {
  const ctx = vm.createContext({ peaceWhen: t => 'T' + t, regMs: ms => ms / 4, SIEGE_MAX: 72 * 36e5 });
  vm.runInContext(fn('wrSiegeEnd') + fn('wrNpcLift') + ';this.lift=wrNpcLift;', ctx);
  assert.equal(ctx.lift({ t: 1000 }, 0), `A computer nation makes no final assault: the siege lifts at T${1000 + 18 * 36e5}.`); assert.match(ctx.lift({ t: 1000, pz: 500 }, 0), new RegExp(`T${1500 + 18 * 36e5}\\.$`), 'as much later as a ceasefire stopped it (#845)');
  assert.match(game, /\$\{s\.npc\?esc\(wrNpcLift\(s,now\)\):now<at\?`The final assault can come from/);
  assert.match(game, /\$\{s\.npc\?wrNpcLift\(s,now\):`The final assault can come from \$\{peaceWhen\(wrSiegeReady\(s\),now\)\}\.`\}/);
});

test('the game keeps the mark of a computer nation’s siege when it reads one, and puts it on no other', () => {
  const ctx = vm.createContext({ monNorm: () => null });
  vm.runInContext(fn('wrStill') + fn('wrNorm') + ';this.norm=wrNorm;', ctx);
  const doc = { a: 'npc-forbidden-zed', d: 'u1', c: 7, t: 5, st: 'on', reg: 'forbidden' };
  assert.equal(ctx.norm('s1', { ...doc, npc: true }).npc, true);
  assert.equal('npc' in ctx.norm('s2', doc), false, 'a player’s siege as before');
  assert.equal('npc' in ctx.norm('s3', { ...doc, npc: 'yes' }), false);
  assert.deepEqual(J(ctx.norm('s4', { ...doc, pz: 60, cp: { a: 10, x: 70 } }).cp), { a: 10, x: 70 }, 'and what a ceasefire did to it'); assert.equal('pz' in ctx.norm('s5', { ...doc, pz: 0 }), false);
});
