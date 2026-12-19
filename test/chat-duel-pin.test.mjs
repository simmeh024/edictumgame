// The chat's pinned line and duels (19 December 2026; the owner picked 9 and 11 of that day's chat ideas).
// The server: functions/regionchat.js (rcPin, rcDuel and the duel's rules, run here on their own; the ops on the
// emulators: test/civic.test.mjs, "Region chat pins" and "Region chat duels"; the rules: test/rules.test.mjs). The game:
// game/parts/js/2026-12-19-chat-duel-pin.js (what works before the card's code has come) and game/lazy/chatduel.js (the
// card, the pin's bar, the card's buttons and clocks), drawn here with a stand-in game.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { RC_OPS, RC_DUEL_PICKS, RC_DUEL_BEATS, RC_DUEL_OPEN, RC_DUEL_ROUND, RC_DUEL_WIN, RC_DUEL_MAX, RC_DUEL_GAP, RC_PIN_TEXT, rcDuelIn, rcDuelNew, rcDuelOf, rcDuelBeat, rcDuelRound, rcDuelLate, isRegionChatOp } from '../functions/regionchat.js';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const src = gameSource(), part = read('game/parts/js/2026-12-19-chat-duel-pin.js'), lazy = read('game/lazy/chatduel.js'), server = read('functions/regionchat.js');

test('the server: two new ops, and the duel’s rules', () => {
  assert.ok(RC_OPS.includes('rcPin') && RC_OPS.includes('rcDuel') && isRegionChatOp('rcPin') && isRegionChatOp('rcDuel'));
  assert.deepEqual(RC_DUEL_PICKS, ['e', 'a', 'g']);
  assert.deepEqual(RC_DUEL_BEATS, { e: 'a', a: 'g', g: 'e' }, 'an Edict commands an Army, an Army seizes Gold, Gold buys an Edict');
  assert.equal(RC_DUEL_OPEN, 600000); assert.equal(RC_DUEL_ROUND, 90000); assert.equal(RC_DUEL_WIN, 2); assert.equal(RC_DUEL_MAX, 7); assert.equal(RC_DUEL_GAP, 60000); assert.equal(RC_PIN_TEXT, 200);
  /* each pick beats one, loses to one, and ties with itself */
  for (const p of RC_DUEL_PICKS) {
    assert.equal(rcDuelBeat(p, p), '');
    assert.equal(RC_DUEL_PICKS.filter(q => rcDuelBeat(p, q) === 'a').length, 1);
    assert.equal(RC_DUEL_PICKS.filter(q => rcDuelBeat(p, q) === 'b').length, 1);
  }
  assert.equal(rcDuelBeat('e', 'a'), 'a'); assert.equal(rcDuelBeat('a', 'g'), 'a'); assert.equal(rcDuelBeat('g', 'e'), 'a'); assert.equal(rcDuelBeat('a', 'e'), 'b');
  /* what a line may ask for */
  assert.deepEqual(rcDuelIn(true), {}); assert.deepEqual(rcDuelIn({}), {}); assert.deepEqual(rcDuelIn({ to: '' }), {}); assert.deepEqual(rcDuelIn({ to: 'abc' }), { to: 'abc' });
  for (const bad of [null, 1, 'x', [], { to: 'npc-ruler' }, { to: '../x' }]) assert.throws(() => rcDuelIn(bad), e => e.details?.code === 'rc_duel');
  assert.deepEqual(rcDuelNew({}, {}, 1000), { s: 'open', r: [], sc: [0, 0], pk: '', dl: 1000 + RC_DUEL_OPEN });
  assert.deepEqual(rcDuelNew({ to: 'u2' }, { u2: 'Valoria' }, 0), { s: 'open', to: 'u2', tn: 'Valoria', r: [], sc: [0, 0], pk: '', dl: RC_DUEL_OPEN });
});

test('the server: a duel kept on a line reads back only in its shapes; rounds and deadlines', () => {
  assert.equal(rcDuelOf(null), null); assert.equal(rcDuelOf({ s: 'won' }), null); assert.equal(rcDuelOf([]), null);
  const u = rcDuelOf({ s: 'on', b: 'u2', bn: 'B'.repeat(90), r: ['ea', 'zz', 7, 'gg'], sc: [1, 99], pk: 'x', dl: 5, w: 'a', why: 'Time!', extra: 1 });
  assert.deepEqual(u, { s: 'on', b: 'u2', bn: 'B'.repeat(80), r: ['ea', 'gg'], sc: [1, 7], pk: '', dl: 5 }, 'only its fields; no winner until done');
  /* best of three: two rounds won; a tied round does not count; RC_DUEL_MAX rounds at most */
  let d = { s: 'on', r: [], sc: [0, 0], pk: 'a', dl: 0 };
  d = rcDuelRound(d, 'e', 'a', 100); assert.deepEqual([d.s, d.sc, d.r, d.pk, d.dl], ['on', [1, 0], ['ea'], '', 100 + RC_DUEL_ROUND]);
  d = rcDuelRound(d, 'g', 'g', 200); assert.deepEqual([d.s, d.sc, d.r], ['on', [1, 0], ['ea', 'gg']]);
  d = rcDuelRound(d, 'e', 'g', 300); assert.deepEqual([d.s, d.sc], ['on', [1, 1]]);
  d = rcDuelRound(d, 'g', 'a', 400); assert.deepEqual([d.s, d.sc, d.w], ['done', [1, 2], 'b']);
  let t = { s: 'on', r: [], sc: [0, 0], pk: '', dl: 0 };
  for (let i = 0; i < RC_DUEL_MAX; i++) t = rcDuelRound(t, 'a', 'a', i);
  assert.deepEqual([t.s, t.w, t.why, t.r.length], ['done', '', 'max', RC_DUEL_MAX], 'seven ties: a draw');
  t = { s: 'on', r: ['aa', 'aa', 'aa', 'aa', 'aa'], sc: [0, 0], pk: '', dl: 0 };
  t = rcDuelRound(t, 'e', 'a', 0); assert.equal(t.s, 'on'); t = rcDuelRound(t, 'a', 'a', 0); assert.deepEqual([t.s, t.w], ['done', 'a'], 'after seven, the one ahead wins');
  /* deadlines */
  const open = { s: 'open', r: [], sc: [0, 0], pk: '', dl: 1000 };
  assert.equal(rcDuelLate(open, 1000), open, 'not yet');
  assert.deepEqual(rcDuelLate(open, 1001), { ...open, s: 'off', why: 'late' });
  const on = { s: 'on', b: 'u2', bn: 'B', r: ['ea'], sc: [1, 0], pk: '', dl: 1000 };
  assert.deepEqual(rcDuelLate(on, 2000), { ...on, s: 'off', why: 'left' }, 'neither chose');
  assert.deepEqual(rcDuelLate({ ...on, pk: 'b' }, 2000), { ...on, pk: 'b', s: 'done', w: 'b', why: 'time' }, 'the one who chose wins');
  assert.deepEqual(rcDuelLate({ ...on, pk: 'ab' }, 2000), { ...on, pk: 'ab', s: 'off', why: 'left' });
  const done = { ...on, s: 'done', w: 'a' };
  assert.equal(rcDuelLate(done, 9e12), done);
});

test('the server: a pin and a duel’s picks are chat records, so the clean-ups take them; they go with their line', () => {
  assert.match(server, /const rcPinRef = \(db, reg\) => db\.doc\('rcpin\/' \+ reg \+ '\/chat\/now'\);/);
  assert.match(server, /db\.doc\('rcduel\/' \+ reg \+ '\/chat\/' \+ id\)/);
  assert.match(server, /const pin = \{ id, a: line\(ls\.get\('a'\), 128\)/, 'a pin names the line’s author in a');
  assert.match(server, /tx\.set\(sref, \{ a, /, 'the picks name the challenger in a');
  /* rcDelete, a silence's wipe, rcHold and rcUncast take the pin; rcDelete and rcHold the duel's picks */
  assert.match(server, /await rcPinGoes\(db, reg, \[id\], b\);\n  if \(s\.get\('du'\)\) b\.delete\(db\.doc\('rcduel\/'/);
  assert.match(server, /await rcPinGoes\(db, reg, old\.map\(s => s\.id\), b\); await b\.commit\(\);/);
  assert.match(server, /if \(pin\.exists && pin\.get\('id'\) === id\) tx\.delete\(pin\.ref\);/);
  assert.match(server, /pins\.forEach\(p => \{ if \(p\.exists && p\.get\('id'\) === id\) b\.delete\(p\.ref\); \}\);/);
  /* the Delegate comes from the civic callable, as the Council's does */
  assert.match(read('functions/civic.js'), /regionChat\(db, who, d, dbName\(db\) === FR_DB \? reachRegions : regions, \{ delegateOf: reg => councilDelegate\(db, reg\) \}\)/);
  const rules = read('firestore.rules');
  assert.match(rules, /match \/rcpin\/\{reg\}\/chat\/\{id\} \{\n      allow read: if isStaff\(\)/);
  assert.match(rules, /match \/rcduel\/\{reg\}\/chat\/\{id\} \{ allow read, write: if false; \}/);
});

/* the lazy file with a stand-in game */
function mod({ me = 'u1', list = [], may = true, can = true, mine = {}, busy = '' } = {}) {
  const on = {}, calls = [], toasts = [], painted = { n: 0 };
  const RGC = { open: true, dock: { querySelectorAll: () => [], querySelector: () => null } };
  const RGD = { mine: { ...mine }, st: {}, tk: {}, busy, ld: false };
  const C = { list };
  const window = {};
  const ctx = vm.createContext({ window, document: { addEventListener: (k, f) => { on[k] = f; } }, setInterval: () => 1, clearInterval() {}, Date, Math, Number, String, Array, JSON, Object });
  vm.runInContext(lazy, ctx);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const G = { S: { db: {} }, RGC, RGD, RGD_SVG: '<svg>x</svg>', esc, myId: () => me, toast: m => toasts.push(m), alErrText: e => e.message,
    rgcCivic: async d => { calls.push(d); return d.act === 'pick' ? { ok: true, k: d.k, du: { s: 'on', b: 'u2', bn: 'Beta', r: [], sc: [0, 0], pk: 'a', dl: Date.now() + 9e4 } } : { ok: true }; },
    rgcPaint: () => { painted.n++; }, rgcRegOf: () => 'meridian', rgcCh: () => C, rgdCan: () => can, rgpMay: () => may };
  const M = window.EdictumLazy.chatduel(G);
  return { M, on, calls, toasts, painted, RGD, C };
}
const line = (du, a = 'u1', id = 'L1') => ({ id, a, nm: 'Alpha', x: '', du });
const later = ms => Date.now() + ms;
/* what the file made in its own context, as plain values */
const plain = v => JSON.parse(JSON.stringify(v));

test('the card: an open duel, for anyone, for one nation, and the challenger’s own', () => {
  const open = { s: 'open', r: [], sc: [0, 0], pk: '', dl: later(5 * 60000) };
  const T = mod({ me: 'u3' });
  let h = T.M.card(line(open), 'Alpha');
  assert.match(h, /^<div class="rgd rgd-open"><p class="rgd-t"><svg>x<\/svg><b>Duel<\/b><span>Edict, Army, Gold · best of three<\/span><\/p>/);
  assert.match(h, /<span class="rgd-n">Alpha<\/span><b class="rgd-sc" aria-label="score 0 to 0">0<span aria-hidden="true">–<\/span>0<\/b><span class="rgd-n none">\?<\/span>/);
  assert.match(h, /Open to any nation · <span class="rgd-clk" data-rgd-dl="\d+" role="timer" aria-label="time left">[45]:\d\d<\/span>/);
  assert.match(h, /<button type="button" class="btn small" data-rgd="join" data-id="L1">Take up the duel<\/button>/);
  assert.match(h, /An Edict commands an Army · an Army seizes Gold · Gold buys an Edict/);
  assert.doesNotMatch(mod({ me: 'u3', can: false }).M.card(line(open), 'Alpha'), /data-rgd="join"/, 'nothing to take up where one cannot write');
  h = mod({ me: 'u3' }).M.card(line({ ...open, to: 'u2', tn: 'Beta' }), 'Alpha');
  assert.match(h, /A challenge to Beta alone/); assert.doesNotMatch(h, /data-rgd="join"/); assert.match(h, /<span class="rgd-n none">Beta<\/span>/, 'named, greyed until it takes the duel up');
  h = mod({ me: 'u2' }).M.card(line({ ...open, to: 'u2', tn: 'Beta' }), 'Alpha');
  assert.match(h, /You are challenged/); assert.match(h, />Accept the duel</);
  h = mod({ me: 'u1' }).M.card(line({ ...open, to: 'u2', tn: 'Be<b>ta' }), 'Alpha');
  assert.match(h, /Waiting for Be&lt;b&gt;ta to take it up/); assert.match(h, /data-rgd="drop" data-id="L1">Withdraw</); assert.doesNotMatch(h, /data-rgd="join"/);
  h = mod({ me: 'u3' }).M.card(line({ ...open, dl: Date.now() - 1 }), 'Alpha');
  assert.match(h, /Nobody took up the duel in time\./); assert.doesNotMatch(h, /data-rgd-dl|rgd-rule/, 'no clock once the time is up');
  assert.equal(T.M.card(line({ s: 'won' }), 'Alpha'), '', 'nothing for what is no duel');
});

test('the card: in play, for each duellist and for the readers; the rounds in words', () => {
  const on = { s: 'on', b: 'u2', bn: 'Beta', r: ['ea', 'gg', 'eg'], sc: [1, 1], pk: '', dl: later(60000) };
  let h = mod({ me: 'u1' }).M.card(line(on), 'Alpha');
  assert.match(h, /Round 4: choose · /);
  for (const [k, w] of [['e', '📜</span>Edict'], ['a', '🗡️</span>Army'], ['g', '💰</span>Gold']]) assert.ok(h.includes(`data-rgd="pick" data-id="L1" data-k="${k}">`) && h.includes(w), k);
  assert.match(h, /data-rgd="drop" data-id="L1">Yield</);
  assert.match(h, /<li class="wa" title="Round 1: Alpha’s Edict commands Beta’s Army">/);
  assert.match(h, /<li class="tie" title="Round 2: Both chose Gold: played again">/);
  assert.match(h, /<li class="wb" title="Round 3: Beta’s Gold buys Alpha’s Edict">/);
  h = mod({ me: 'u2', mine: { L1: { n: 3, k: 'g' } } }).M.card(line({ ...on, pk: 'b' }), 'Alpha');
  assert.match(h, /You chose <b>Gold<\/b>\. Waiting for Alpha · /); assert.doesNotMatch(h, /data-rgd="pick"/);
  h = mod({ me: 'u2', mine: { L1: { n: 2, k: 'g' } } }).M.card(line({ ...on, pk: 'b' }), 'Alpha');
  assert.match(h, /You chose your move\./, 'a pick of an earlier round is not shown as this one’s');
  h = mod({ me: 'u9' }).M.card(line({ ...on, pk: 'a' }), 'Alpha');
  assert.match(h, /Round 4 · Alpha has chosen, Beta is choosing · /); assert.doesNotMatch(h, /data-rgd=/);
  h = mod({ me: 'u1', busy: 'L1' }).M.card(line(on), 'Alpha');
  assert.match(h, /data-k="e" disabled>/, 'buttons wait while the last choice is on its way');
});

test('the card: the end of a duel', () => {
  const base = { b: 'u2', bn: 'Beta', r: ['ea', 'ag'], sc: [2, 0], pk: '', dl: 0 };
  const T = mod({ me: 'u9' });
  assert.match(T.M.card(line({ ...base, s: 'done', w: 'a' }), 'Alpha'), /🏆<\/span> <b>Alpha<\/b> wins 2–0\./);
  assert.match(T.M.card(line({ ...base, s: 'done', w: 'a' }), 'Alpha'), /<span class="rgd-n win">Alpha<\/span>/);
  assert.match(T.M.card(line({ ...base, s: 'done', w: 'b', sc: [0, 1], why: 'time' }), 'Alpha'), /<b>Beta<\/b> wins: Alpha did not choose in time\./);
  assert.match(T.M.card(line({ ...base, s: 'done', w: 'a', sc: [0, 0], why: 'yield' }), 'Alpha'), /<b>Alpha<\/b> wins: Beta yielded\./);
  assert.match(T.M.card(line({ ...base, s: 'done', w: '', sc: [3, 3], r: ['ea', 'ae', 'ga', 'ag', 'eg', 'ge', 'aa'], why: 'max' }), 'Alpha'), /A draw, 3–3 after 7 rounds\./);
  for (const [why, say] of [['gone', 'Withdrawn.'], ['late', 'Nobody took up the duel.'], ['left', 'Neither duellist chose in time. No winner.'], ['held', 'This duel was stopped.']])
    assert.ok(T.M.card(line({ ...base, s: 'off', why }), 'Alpha').includes(`<p class="rgd-st">${say}</p>`), why);
});

test('the card’s buttons ask the server, keep the player’s own pick, and draw at once', async () => {
  const on = { s: 'on', b: 'u2', bn: 'Beta', r: ['ea'], sc: [1, 0], pk: '', dl: later(60000) }, L = line(on);
  const T = mod({ me: 'u1', list: [L] });
  const click = (a, k) => T.on.click({ target: { closest: () => ({ disabled: false, dataset: { id: 'L1', rgd: a, ...(k ? { k } : {}) } }) } });
  click('pick', 'a'); await new Promise(r => setImmediate(r));
  assert.deepEqual(plain(T.calls), [{ op: 'rcDuel', reg: 'meridian', id: 'L1', act: 'pick', k: 'a' }]);
  assert.deepEqual(plain(T.RGD.mine.L1), { n: 1, k: 'a' }, 'the round it was chosen in');
  assert.equal(L.du.pk, 'a', 'the server’s answer drawn at once'); assert.equal(T.RGD.busy, ''); assert.ok(T.painted.n >= 2);
  click('join'); await new Promise(r => setImmediate(r));
  assert.deepEqual(plain(T.calls[1]), { op: 'rcDuel', reg: 'meridian', id: 'L1', act: 'join' });
  T.on.click({ target: { closest: () => null } }); assert.equal(T.calls.length, 2);
});

test('after each drawing, a duel of the player’s own whose time ran out is settled once per deadline', () => {
  const past = Date.now() - 5000;
  const mineLate = line({ s: 'on', b: 'u2', bn: 'Beta', r: [], sc: [0, 0], pk: 'a', dl: past }, 'u1', 'L1');
  const othersLate = line({ s: 'open', r: [], sc: [0, 0], pk: '', dl: past }, 'u7', 'L2');
  const mineLive = line({ s: 'open', r: [], sc: [0, 0], pk: '', dl: later(60000) }, 'u1', 'L3');
  const T = mod({ me: 'u1', list: [mineLate, othersLate, mineLive] });
  T.M.after(); T.M.after();
  assert.deepEqual(plain(T.calls), [{ op: 'rcDuel', reg: 'meridian', id: 'L1', act: 'tick' }]);
  assert.equal(T.RGD.tk.L1, past);
});

test('the pin’s bar: who pinned it, the line, a way to it, and Unpin for those who may', () => {
  const T = mod();
  let h = T.M.pin({ id: 'L9', a: 'u2', nm: 'Beta', x: 'Fair <on> Friday', st: true });
  assert.match(h, /^<span class="rgp-ic"><svg/);
  assert.match(h, /<button type="button" class="rgp-go" data-rgc="pin-go" data-id="L9" title="Go to the line"><span class="rgp-by">Pinned by the Edictum team<\/span><span class="rgp-x"><b>Beta:<\/b> Fair &lt;on&gt; Friday<\/span><\/button>/);
  assert.match(h, /data-rgc="unpin" data-id="L9" aria-label="Unpin the line"/);
  h = mod({ may: false }).M.pin({ id: 'L9', nm: 'Beta', x: '', du: true, bynm: 'Valoria' });
  assert.match(h, /Pinned by the Delegate, Valoria/); assert.match(h, /<b>Beta:<\/b> A duel: Edict, Army, Gold/); assert.doesNotMatch(h, /unpin/);
  assert.match(T.M.pin({ id: 'L9', tm: true, nm: 'x', x: 'Maintenance at noon', st: true }), /<b>Edictum team:<\/b> Maintenance at noon/);
});

test('the game keeps what works before the card’s code comes, and lends the file only what it uses', () => {
  for (const s of ["const RGP={on:'',unsub:null,pin:null};", 'function rgdMod(){', 'function rgpSync(){', 'function rgpPaint(){', 'function rgpMay(m){', 'function rgdCan(){',
    "S.db.doc('rcpin/'+k+'/chat/now').as('chat.pin').onSnapshot(", "RGC_CMDS.push(['/duel',", "if(a==='duel'){if(!rgdCan())return;RGC.duOut=true;rgcSend();}"]) assert.ok(src.includes(s), s);
  for (const s of ['function card(m, nm)', 'function pin(p)', 'async function act(id, a, k)', 'function after()']) { assert.ok(lazy.includes(s), s); assert.ok(!src.includes(s), 'not in the game: ' + s); }
  /* the names the file takes are the names the game lends, the same list */
  const took = /const \{ ([^}]+) \} = G;/.exec(lazy)[1].split(',').map(s => s.trim()).sort();
  const lent = /LZ_API\.chatduel=\(\)=>\(\{([^}]+)\}\);/.exec(part)[1].split(',').map(s => s.trim()).sort();
  assert.deepEqual(took, lent);
  /* the send: a duel from the + menu or /duel, for one nation when the words mention one */
  assert.ok(src.includes("let D=RGC.duOut?{}:null;RGC.duOut=false;"));
  assert.ok(src.includes("if(cmd&&cmd.du){D={};x=cmd.x||'';}"));
  assert.ok(src.includes("if(D&&mn.length===1)D.to=mn[0];"));
  assert.ok(src.includes("...(cd?{cd}:{}),...(D?{du:D}:{}),rk:rgwRank()"));
  /* the + menu: the Duel item where a duel may be called, and the menu's name says it */
  assert.ok(src.includes("const du=to==='rgc'&&typeof rgdCan==='function'&&rgdCan();"));
  assert.ok(src.includes(`if(du)items.push(item('data-rgc="duel"',RGD_SVG,'Duel',`));
  /* How to play says it */
  assert.match(src, /<b>Duel<\/b>, in the \+ menu beside the writing box \(or <b>\/duel<\/b>\)/);
});

test('/duel: a duel with the words after it, where one may be called', () => {
  const a = src.indexOf("RGC_CMDS.push(['/duel',"), b = src.indexOf('async function rgpSet(');
  assert.ok(a > 0 && b > a);
  const run = can => { const c = vm.createContext({ RGC_CMDS: [], rgcCmd: x => ({ plain: x }), rgdCan: () => can, String }); vm.runInContext(src.slice(a, b) + ';this.out=rgcCmd;', c); return c; };
  const c = run(true);
  assert.deepEqual(plain(c.out('/duel')), { du: true, x: '' });
  assert.deepEqual(plain(c.out('  /Duel @Valoria come on ')), { du: true, x: '@Valoria come on' });
  assert.deepEqual(plain(c.out('/duelling')), { plain: '/duelling' }, 'another word is no duel');
  assert.deepEqual(plain(c.out('hello')), { plain: 'hello' });
  assert.equal(c.RGC_CMDS[0][0], '/duel');
  assert.match(run(false).out('/duel').err, /region chat, the World chat and the French chat/);
});

test('the + menu holds Duel beside the script marks, a GIF and a picture', () => {
  const a = src.indexOf("/* the writing box's + menu (7 December 2026"), b = src.indexOf("if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ADD");
  const add = ({ gif = false, du = true } = {}) => {
    const ctx = vm.createContext({ window: { addEventListener() {} }, document: { addEventListener() {}, querySelectorAll: () => [], getElementById: () => null },
      RGC: { add: '', open: true }, RGC_PIC_ACCEPT: 'image/png', RGC_SCR_SVG: '<svg>s</svg>', RGC_PIC_SVG: '<svg>p</svg>', RGD_SVG: '<svg>d</svg>', rgdCan: () => du,
      rgcScrBtn: to => `<button data-rgc="scr" data-for="${to}">`, gifBtnHTML: to => gif ? `<button data-gif="open" data-for="${to}">` : '', rgcFoot() {} });
    return vm.runInContext(src.slice(a, b) + '\n;rgcAddHTML', ctx);
  };
  const h = add()('rgc', false);
  assert.match(h, /aria-label="Add script or a duel"/);
  assert.match(h, /role="menuitem" class="rgc-ci rgc-addi" data-rgc="duel" tabindex="-1"><span class="rgc-addic" aria-hidden="true"><svg>d<\/svg><\/span><span class="rgc-ci-l"><b>Duel<\/b><span class="hint">Edict, Army, Gold, best of three\. @ a nation to challenge it alone<\/span>/);
  assert.match(add({ gif: true })('rgc', true), /aria-label="Add script, a GIF, a picture or a duel"/);
  assert.doesNotMatch(add()('ally', false), /data-rgc="duel"/, 'not in the alliance channel');
  assert.equal(add({ du: false })('rgc', false), '<button data-rgc="scr" data-for="rgc-x">', 'where no duel may be called, the script button alone');
});
