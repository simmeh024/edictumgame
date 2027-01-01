// Pacts at war on the page (#850; docs/ca-pacts.md): the real part (game/parts/js/2027-01-12-ca-pacts.js) and the real lazy page
// (game/lazy/capact.js) on stand-ins, with the real rules (game/lazy/capactcore.js):
//   - who is at war, and what the boxes say of a nation's allies;
//   - a call to arms only to a war this nation can join, the question, and the war declared with its mark, once;
//   - who waits for peace: the members' list, the way to leave, what waits for the player, and its own history when it comes true;
//   - the notices, the news and the headline; and, where the part is off, nothing of any of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const DAY = 86400000, NOW = 1_800_000_000_000, PART = read('game/parts/js/2027-01-12-ca-pacts.js');
const pair = (a, b) => [a, b].sort().join('~'), tick = () => new Promise(r => setTimeout(r, 5));
const WAR = (a, d, more = {}) => ({ p: pair(a, d), a, an: a, d, dn: d, c: 'cb' + a + d, at: NOW - DAY, st: 'war', x: NOW + 9 * DAY, live: true, ...more });
/* me and ally Brask in one pact, with Dorne and the computer nation Elm; Corvin attacked Brask */
function page({ on = true, wars = [WAR('Corvin', 'Brask')], mem = { me: { t: NOW - 20 * DAY }, Brask: { t: NOW - 20 * DAY }, Dorne: { t: NOW - 20 * DAY } }, wt = {}, calls = [{ w: 'Brask', e: 'Corvin', since: NOW - DAY, left: DAY, ans: false }], out = { why: '' }, nation = {}, truce = 0, pops = { Brask: 90, me: 40, Corvin: 50 }, store = {}, may = true } = {}) {
  const P = { on, toasts: [], logs: [], commits: 0, declared: [], saved: 0, acts: [], dlg: null, map: [], store: { ...store } }, L = [];
  const A = { id: 'al1', srv: true, name: 'The <Pact>', ty: 'def', doc: { reg: 'forbidden', mem, wt }, get members() { return Object.keys(this.doc.mem); } };
  const ids = ['me', 'Brask', 'Corvin', 'Dorne', 'Elm'], nat = id => (ids.includes(id) ? { id, me: id === 'me', npc: id === 'Elm', n: id === 'me' ? box.S.nation : { name: id } } : null);
  const pairWar = (a, b) => ({ war: wars.some(W => W.p === pair(a, b) && W.st === 'war'), ...(truce && (a === 'me' || b === 'me') ? { truceUntil: truce } : {}) });
  const box = { S: { uid: 'me', view: 'visit', mode: 'world', ownIn: true, nation: { name: 'Ardent', wars: {}, log: [], ...nation } }, OBS: null, PV: null, AL: { ready: true }, REG: { id: 'forbidden' }, NPC_SET: new Set(['Elm']), LZ_API: {}, CCB: { in: new Map(), out: new Map() }, AL_LOG: { leave: () => 'old' }, AL_TYPES: { def: { n: 'Defence pact', d: 'allies who help' } }, AL_PJ: { beacon: ['Beacon Towers', 'allies who help'] }, NOTIF_SOURCES: [], HAP_REGION_SOURCES: [], DISPATCH_SOURCES: [], GW_MAX: 40, DAY,
    casHere: () => P.on, alliesOf: id => (id === 'Corvin' ? ['Dorne', 'Elm'] : []), casName: (id, nm) => (id === 'me' ? 'Ardent' : id) || nm, nameOf: id => (id === 'me' ? 'Ardent' : id), esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), list: l => l.join(' and '), myId: () => 'me', findNation: nat, popNow: n => pops[n.name === 'Ardent' ? 'me' : n.name] || 1, pol: n => n.pol || {}, canFeature: n => !n.small, featureAt: () => 10, fmtPopShort: v => v + 'M', fmtDate: () => '3 Jan', civicRegistered: () => !P.guest, cpwVs: () => ({ out }), casGone: () => { P.dlg = null; }, wrGoalPicker: () => '<i>goal</i>',
    cwrMine: () => wars.filter(W => W.a === 'me' || W.d === 'me'), cwrAll: () => new Map(wars.map(W => [W.p, W])), cwrOf: (a, b) => wars.find(W => W.p === pair(a, b)) || null, pairWar, warWith: id => pairWar('me', id), alMine: (x, ty) => (ty === 'def' && A.doc.mem.me ? A : null), alById: id => (id === 'al1' ? A : null), politics: () => ({ al: new Map([['al1', A]]) }), alMay: () => may, alFlag: () => '', alSealSVG: () => '', nationLink: (id, n) => n, alBusy: () => '', alAct: (op, d) => { P.acts.push([op, J(d)]); }, alLog: (k, id, nm) => { P.logs.push([k, nm]); },
    toast: t => P.toasts.push(t), openMapAt: id => P.map.push(id), clone: J, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), commit: n => { box.S.nation = n; P.commits++; }, render() {}, updateMapPanel() {}, flushNow: async () => { P.saved++; },
    declareWar: id => { P.declared.push(id); if (P.refuse) return; const before = box.S.nation; box.S.nation = { ...before, wars: { ...before.wars, [id]: { t: NOW, g: 'b' } } }; box.cptMark(id, before); },
    alCalls: () => calls.map(c => ({ ...c })), alAnswerCall: () => 'old', warControls: () => '<p>box</p>', alMembersHTML: () => '<ul></ul>', alLeaveHTML: () => '<button>Leave</button>', dpWaiting: () => [], alTick: () => 'ticked',
    document: { hidden: false, addEventListener: (k, f) => L.push(f), querySelector: () => null }, localStorage: { getItem: k => P.store[k] ?? null, setItem: (k, v) => { P.store[k] = v; } }, window: { EDICTUM_PROBE() {}, claude: { use: async w => ({ caResolve: async () => { P.asked = (P.asked || 0) + (w === 'referee' ? 1 : 0); } }) } }, Promise, JSON, Object, Array, Map, Set, Math, Number, console, setTimeout };
  box.Date = class extends Date { static now() { return NOW; } };
  const mods = { cacasus: { dialog: (cls, k, title, html) => { P.dlg = { cls, k, title, html }; } } };
  box.lzMod = n => mods[n] || (P.noRules ? null : n === 'cacasuscore' ? {} : (vm.runInContext(read(`game/lazy/${n}.js`), box), (mods[n] = box.window.EdictumLazy[n](box.LZ_API[n]())))); box.lzLoad = async n => box.lzMod(n);
  vm.createContext(box); vm.runInContext(PART, box); P.noRules = false;
  P.press = d => { const el = { dataset: d, disabled: false }; for (const f of L) f({ target: { closest: () => el }, preventDefault() {} }); };
  return Object.assign(P, { box, A, X: box.window.EDICTUM_PROBE.caPacts });
}

test('who is at war because an ally is: nobody but a computer nation, and nobody at all where the part is on but for that', () => {
  const P = page(); assert.equal(P.X.cptLone('Brask'), true); assert.equal(P.X.cptLone('Elm'), false); assert.equal(P.X.cptBeside('Corvin'), ' Its ally Dorne can join the war beside it. Elm, a computer nation allied with it, will defend it.'); assert.equal(P.X.cptBeside('Brask'), ''); P.on = false; assert.equal(P.X.cptLone('Brask'), false);
  /* the shared parts ask it, and a battle counts no ally at half strength there */
  const war = read('game/parts/js/0050-war-alliances-and-spies.js'); assert.match(war, /cptLone/); assert.match(war, /cptOn\(\)/);
});

test('what a pact says it brings: no help in a battle where no ally gives it, and as it was elsewhere', () => {
  const P = page(), says = () => [P.box.AL_TYPES.def.d, P.box.AL_PJ.beacon[1]]; assert.deepEqual(says(), ['Members’ land is 10% harder to take. When one of them is attacked, the others can join the war.', 'Members’ land is 4% harder to take a level.']);
  P.on = false; assert.deepEqual(says(), ['allies who help', 'allies who help']);
  /* and the two hints of the alliance's page ask it */
  const al = read('game/parts/js/0820-badge-on-every-page-that-needs.js'); assert.match(al, /cptOn\(\)\?'When a member is attacked, the others can join the war, each with a war of its own\.'/); assert.match(al, /cptOn\(\)\?' Each then has a war of its own\.'/);
});

test('a call to arms only to a war this nation can join; the answered one and a computer nation’s stay', () => {
  assert.equal(page().X.calls().length, 1);
  for (const [say, wars, mem] of [['the ally began it', [WAR('Brask', 'Corvin')]], ['the enemy only helps an ally in it', [WAR('Corvin', 'Brask', { al: 'Dorne' })]], ['it began before this nation joined the pact', [WAR('Corvin', 'Brask')], { me: { t: NOW }, Brask: { t: 1 } }], ['it is over', [WAR('Corvin', 'Brask', { st: 'end' })]]]) assert.equal(page({ wars, ...(mem ? { mem } : {}) }).X.calls().length, 0, say);
  assert.equal(page({ wars: [WAR('Corvin', 'Brask'), WAR('me', 'Corvin')] }).X.calls()[0].ans, true); assert.equal(page({ wars: [], calls: [{ w: 'Brask', e: 'Elm', ans: false }] }).X.calls().length, 1); const P = page(); P.on = false; assert.equal(P.X.calls()[0].ans, false, 'as it was');
  assert.equal(page({ truce: NOW + DAY }).X.calls().length, 0, 'nor to a war with a nation it has a truce with'); assert.equal(page({ truce: NOW - 1 }).X.calls().length, 1);
});

test('answering asks first: what joining means, and what stops it; a computer nation’s war is declared on the map', async () => {
  const P = page(); P.press({ cpt: 'ask', w: 'Brask', e: 'Corvin' }); await tick(); await tick(); assert.deepEqual(P.declared, []); assert.equal(P.dlg.title, 'Join the war beside Brask?'); const h = P.dlg.html;
  for (const re of [/Corvin attacked your ally Brask on 3 Jan\. If you join, you are at war with Corvin too\./, /The war begins at once\./, /Your divisions join no battle by themselves\./, /It ends with your own peace, not with that of Brask\./, /Brask is bigger than you\. While you fight beside it, your size does not protect you/, /It does not count against your reputation\./, /<i>goal<\/i>/, /id="cpt-go" data-cpt="go" data-w="Brask" data-e="Corvin">Join the war</]) assert.match(h, re); assert.doesNotMatch(h, /role="alert"/);
  const open = async (o, set = () => {}) => { const Q = page(o); set(Q); await Q.X.cptAsk('Brask', 'Corvin'); return Q.dlg.html; };
  assert.doesNotMatch(await open({ pops: { Brask: 20, me: 40 } }), /is bigger than you/);
  for (const [re, o, set] of [[/too strong to attack it/, { out: { why: 'power', say: 'You are too strong to attack it.' } }], [/Registered Nation is required/, {}, Q => { Q.guest = true; }], [/pacifist constitution/, { nation: { pol: { pacifistConstitution: 1 } } }], [/unlocks at 10M people/, { nation: { small: 1 } }], [/role="alert"/, { wars: [WAR('Brask', 'Corvin')] }]]) { const t = await open(o, set); assert.match(t, re); assert.match(t, /data-e="Corvin" disabled>Join the war/); }
  const N = page(); N.box.alAnswerCall('Brask', 'Elm'); assert.deepEqual(N.map, ['Elm']); assert.equal(N.box.S.confirmWar, 'Elm'); assert.equal(N.dlg, null); N.on = false; assert.equal(N.box.alAnswerCall('Brask', 'Corvin'), 'old');
});

test('going on declares a war of its own, once, with its mark, the call answered as it always was, and saved at once', async () => {
  const P = page(); await P.X.cptAsk('Brask', 'Corvin'); P.press({ cpt: 'go', w: 'Brask', e: 'Corvin' }); await tick(); const n = P.box.S.nation;
  assert.deepEqual([P.declared, P.dlg, P.commits, P.saved, P.X.CPT.go], [['Corvin'], null, 1, 1, '']); assert.deepEqual(J(n.wars), { Corvin: { t: NOW, g: 'b', al: 'Brask' } }); assert.deepEqual(J(n.cta), [{ w: 'Brask', e: 'Corvin', t: NOW }]); assert.equal(n.gw.Brask, 4); assert.deepEqual(J(n.log[0]), { t: NOW, k: 'cta', a: 'Brask', b: 'Brask', fx: 'Corvin' }); assert.match(P.box.S.warMsg, /is at war with Corvin, beside Brask\./);
  P.box.cptMark('Corvin', {}); assert.equal(P.commits, 1, 'no other war gets one'); const Q = page(); Q.refuse = true; assert.equal(await Q.X.cptJoin('Brask', 'Corvin'), false); assert.deepEqual([Q.commits, Q.saved, Q.X.CPT.go], [0, 0, ''], 'held back: no mark, no save');
  const re = new RegExp(read('game/parts/js/2026-12-22-ca-power.js').match(/if\(!e\|\|!\/(.*?)\/\.test\(e\.code\)/)[1]), K = P.box.lzMod('capactcore'); for (const c of Object.keys(K.PACT_WHY).filter(k => /^ca_al_/.test(k))) assert.ok(re.test(c), c + ' takes the war back out of the record');
});

test('the attacker’s war box has the call in it, until this nation is at war with it', () => {
  const foe = { id: 'Corvin', n: { name: 'Corvin' } }; assert.match(page().X.warControls(foe), /Corvin attacked your ally Brask\..*data-cpt="ask" data-w="Brask" data-e="Corvin">Join the war….*<p>box<\/p>/s); assert.equal(page({ wars: [WAR('Corvin', 'Brask'), WAR('me', 'Corvin')] }).X.warControls(foe), '<p>box</p>'); assert.equal(page({ calls: [] }).X.warControls(foe), '<p>box</p>'); const P = page(); P.on = false; assert.equal(P.X.warControls(foe), '<p>box</p>');
});

test('who waits for peace: in the members’ list, in place of the button to leave, and among what waits for the player', () => {
  const wt = { Corvin: { k: 'in', t: 2, by: 'Brask' }, Dorne: { k: 'out', t: 3, by: 'Brask' }, me: { k: 'out', t: 4, by: '' } }, P = page({ wt }), h = P.X.members(P.A, true);
  assert.match(h, /Waiting for peace.*Corvin.*joins at peace, let in by Brask.*data-act="al-withdraw" data-id="Corvin".*Dorne.*leaves at peace, removed by Brask.*Ardent.*leaves at peace · since/s); assert.equal(h.match(/al-withdraw/g).length, 1); assert.doesNotMatch(page({ wt, may: false }).X.members(P.A, true), /al-withdraw/); assert.equal(page().X.members(page().A, true), '<ul></ul>');
  assert.match(P.X.leave(P.A), /You are at war, so you leave The &lt;Pact> when you are at peace\..*data-cpt="stay" data-aid="al1"/s); P.press({ cpt: 'stay', aid: 'al1' }); assert.deepEqual(P.acts, [['alCancel', { aid: 'al1', stay: true }]]);
  const R = page({ wt: { me: { k: 'out', t: 4, by: 'Brask' } } }); assert.match(R.X.leave(R.A), /Brask removed you from/); assert.doesNotMatch(R.X.leave(R.A), /data-cpt="stay"/); assert.equal(page().X.leave(page().A), '<button>Leave</button>'); assert.deepEqual(P.X.waiting(), []);
  const I = page({ mem: { Brask: { t: 1 } }, wt: { me: { k: 'in', t: 4 } } }), w = I.X.waiting(); assert.equal(w.length, 1); assert.match(w[0].h, /you join The &lt;Pact> when you are at peace/); assert.match(w[0].b, /data-act="dp-cancel" data-id="al1"/);
  for (const k of ['in', 'out', 'let', 'off']) assert.match(P.X.cptSaid(k, 'X', 'Dorne'), k === 'in' || k === 'out' ? /^You are at war, so you/ : /^Dorne is at war, so it/); P.on = false; assert.equal(P.X.members(P.A, true), '<ul></ul>'); assert.equal(P.X.leave(P.A), '<button>Leave</button>'); assert.deepEqual(P.X.waiting(), []);
});

test('what came true while nobody played is in the nation’s own history, once; what was called off is not', () => {
  const key = 'edictum.cpt.me|forbidden', P = page({ mem: { Brask: { t: 1 } }, wt: { me: { k: 'in', t: 4 } } }); P.box.alTick(); assert.deepEqual(J(JSON.parse(P.store[key])), { al1: { k: 'in', n: 'The <Pact>' } }); assert.deepEqual(P.logs, []);
  const Q = page({ store: { [key]: P.store[key] } }); assert.equal(Q.box.alTick(), 'ticked'); Q.box.alTick(); assert.deepEqual([Q.logs, Q.toasts, Q.store[key]], [[['aljoin', 'The <Pact>']], ['You are at peace, and have joined The <Pact>.'], '{}']);
  const O = page({ mem: { Brask: { t: 1 } }, store: { [key]: JSON.stringify({ al1: { k: 'out', n: 'The <Pact>' } }) } }); O.box.alTick(); assert.deepEqual(O.logs, [['alleave', 'The <Pact>']]); const C = page({ mem: { Brask: { t: 1 } }, store: { [key]: P.store[key] } }); C.box.alTick(); assert.deepEqual([C.logs, C.store[key]], [[], '{}']);
  const F = page({ store: { [key]: P.store[key] } }); F.on = false; F.box.alTick(); assert.deepEqual(F.logs, []); assert.match(P.box.AL_LOG.leave({ x: 'peace', b: 'Dorne' }), /Dorne left, now that it is at peace/); assert.equal(P.box.AL_LOG.leave({ x: 'gone' }), 'old');
});

test('at peace and still on a list: the server is asked to settle it at once, twice a minute at most; not while at war', async () => {
  const out = { me: { k: 'out', t: 4, by: '' } }, P = page({ wt: out }); P.box.alTick(); P.box.alTick(); await tick(); assert.equal(P.asked, 1); P.X.CPT.asked = NOW - 30000; P.box.alTick(); await tick(); assert.equal(P.asked, 2);
  for (const o of [{ wt: out, wars: [WAR('me', 'Corvin')] }, {}]) { const Q = page(o); Q.box.alTick(); await tick(); assert.equal(Q.asked, undefined); }
});

test('the notices, the news and the headline of an ally’s war joined; none where the part is off', () => {
  const W = WAR('me', 'Corvin', { al: 'Brask', aln: 'Brask' }), P = page({ wars: [W, WAR('Corvin', 'Brask')] }), n = P.box.S.nation; P.box.CCB.in.set('a', { al: 'Dorne', aln: 'Dorne', st: 'war', at: 5, u: 'Corvin', un: 'Corvin' }); P.box.CCB.out.set('b', { al: 'Brask', aln: 'Brask', st: 'war', at: 6, d: 'Corvin', dn: 'Corvin' });
  assert.deepEqual(J(P.box.NOTIF_SOURCES[0](n, NOW).map(x => x.txt)), ['Corvin has joined the war against you, beside Dorne.', 'You have joined the war against Corvin, beside Brask.']); assert.deepEqual(J(P.box.HAP_REGION_SOURCES[0]().map(x => x.txt)), ['Ardent has joined the war against Corvin, beside Brask.']);
  const V = WAR('Corvin', 'Brask', { jn: { me: { s: 'd', t: 7, nm: 'Ardent' } } }), B = page({ wars: [V, WAR('Corvin', 'me', { jn: { Dorne: { s: 'd', t: 8, nm: 'Dorne' }, Elm: { s: 'a', t: 9, nm: 'Elm' } } })] }); assert.deepEqual(J(B.box.NOTIF_SOURCES[0](B.box.S.nation, NOW).map(x => x.txt)), ['Dorne has joined your war against Corvin.'], 'on its own side');
  const d = P.box.DISPATCH_SOURCES[0]({ from: 0, to: NOW }); assert.equal(d.length, 1); assert.equal(d[0].h, 'Ardent stands by Brask');
  P.on = false; assert.deepEqual([P.box.NOTIF_SOURCES[0](n, NOW), P.box.HAP_REGION_SOURCES[0](), P.box.DISPATCH_SOURCES[0]({ from: 0, to: NOW })].map(l => l.length), [0, 0, 0]);
});
