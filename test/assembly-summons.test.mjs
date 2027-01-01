// The Assembly's summons (5 Dec 2026; game/edictum.html, functions/civic.js): the Assembly opens to Guest Nations. After
// its sixth decision every nation finds a summons on top of its desk, with no veto and three answers that all take the
// seat (n.asj); the ceremony and the tour follow. A guest's seat votes, proposes and endorses as any other, but the chair
// needs a linked sign-in: no computer nation backs a guest, it is never Delegate, holds no post and cannot be endorsed.
// The game's section is cut from its source and run over stubs; the engine is the shared one. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assemblyEngine } from '../functions/assembly-engine.js';
import { asjAt } from '../functions/civic.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const DAY = 864e5, NOW = Date.UTC(2026, 11, 7, 12);
const SECTION = cut('/* ───────── The Assembly\'s summons', '/* ───────── Bartholomew the snail');
const J = o => JSON.parse(JSON.stringify(o));

/* the section over stubs: each wrapper wraps a function that answers plainly */
function load(account = { kind: 'guest' }) {
  const issueFoot = '<article class="paper edict"><h1>x</h1><div class="issue-foot"><button class="btn ghost" data-act="dismiss" data-id="asj-summons">Veto</button><span class="hint">usual</span></div></article>';
  const ctx = vm.createContext({
    DAY, OBS: null, PV: null, console, ISSUES: [], ISSUE_BY_ID: {}, NORM_HOOKS: [], ADME_EXTRA: {}, ASM_BOOK: 5, ASMX: { tab: 'vote' },
    REG: { id: 'meridian', name: 'Meridian' }, NPC_NATIONS: [{ id: 'npc-1' }, { id: 'npc-2' }], npcsUp: () => [{ id: 'npc-1' }, { id: 'npc-2' }],
    S: { mode: 'world', nation: null, view: 'issues', openIssue: null, result: null, civic: null },
    ACCOUNT: account, accountInfo: () => ctx.ACCOUNT,
    clone: o => JSON.parse(JSON.stringify(o)), decisions: n => n.dec || 0, myId: () => 'me',
    fill: s => s, applyEffects: (n, e) => { n.fx = Object.assign({}, n.fx, e); return 'done'; },
    syncInbox: n => n, edictTopicBadge: () => '<b>topic</b>', issueView: () => issueFoot, resultView: () => '<article><div class="row"><button class="btn" data-act="open">Next</button></div></article>',
    dismiss: id => 'dismissed ' + id, answer: () => 'answered', go: v => { ctx.S.view = v; }, toast: m => { ctx.TOASTS.push(m); }, TOASTS: [],
    VIEWS_EXT: { assembly: () => '<header class="vh"><h1>The Meridian Assembly</h1></header><div class="asmx" id="asmx"><div class="asmx-tabs" role="tablist"><button id="asmx-tab-vote">The vote</button></div></div>' },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    fmtDate: t => new Date(t).toISOString().slice(0, 10), fmtTime: t => new Date(t).toISOString().slice(11, 16), fmtWait: ms => Math.round(ms / 36e5) + ' h', fmtDur: ms => Math.round(ms / 36e5) + ' h',
    theName: n => 'the Republic of ' + n.name, flagSVG: () => '<svg class="flag"></svg>', accountCompareButton: () => '<button>Compare</button>',
    asmRecs: () => [{ id: 'me', n: { civicAt: 0 } }, { id: 'p2', n: { civicAt: 1 } }, { id: 'p3', n: { civicAt: 0 } }],
    asmState: () => ({ D: { id: 'p2', r: { n: { name: 'Halveth' } } } }), asmIdent: () => ({ mo: { x: 'Ever onward' } }),
    asmHemiPos: D => Object.assign(Array.from({ length: D }, (x, i) => [i, -i]), { dr: 3 }), commit: n => { ctx.S.nation = n; }, saveSoon() {}, asmxShow() {},
    document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; }, documentElement: { classList: { add() {}, remove() {} } } },
    window: { addEventListener() {} }, matchMedia: () => ({ matches: true }), requestAnimationFrame() {}, setTimeout() {},
  });
  vm.runInContext([SECTION.replace(/^(const|let) /gm, 'var '), cut("for(const is of ASJ_ISSUES){", '\n')].join('\n'), ctx);
  return { ctx, K: k => vm.runInContext(k, ctx) };
}
const nation = (more = {}) => Object.assign({ id: 'me', name: 'Casavana', capital: 'Port Alder', founded: NOW - 3 * DAY, dec: 6, inbox: [], answered: [] }, more);

test('the summons: three answers that all take the seat, never drawn at random or for a computer nation, the last edict added', () => {
  const { K } = load(), is = K('ISSUE_BY_ID')['asj-summons'];
  assert.ok(is && is.fo === 1 && is.nr === true && is.asj === 1 && is.nbx === false);
  assert.equal(is.o.length, 3);
  is.o.forEach((o, i) => assert.equal(o.e.asj, i + 1, 'each answer is a yes, told apart only by how'));
  const text = K('asjText');
  assert.equal(text('T', nation()), 'A Summons from the Meridian Assembly');
  assert.match(text('Q', nation()), /^A herald[^]*Six decisions into the reign/);
  assert.doesNotMatch(text('Q', nation({ dec: 200 })), /Six decisions/, 'an older guest is not told it is six decisions in');
  for (const k of [1, 2, 3]) assert.match(text('X' + k, nation()), /takes its seat in the Meridian Assembly/, 'answer ' + k + ' ends in the Assembly');
  assert.match(text('3', nation()), /Send the herald home/, 'one of them reads like a refusal');
  assert.match(text('X3', nation()), /never optional/);
  const code = src.slice(src.indexOf('<script>'), src.lastIndexOf('</script>')), pushes = [...code.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-22), code.indexOf('for(const is of ASJ_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of ASJ_ISSUES){is.fo=1;'.length, 'numbered after every older edict');
  assert.equal(pushes.at(-21), code.indexOf('for(const is of SN_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of SN_ISSUES){is.fo=1;'.length, 'then Bartholomew the snail’s (snail.test.mjs)');
  assert.equal(pushes.at(-20), code.indexOf('for(const is of BH_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of BH_ISSUES){is.fo=1;'.length, 'then the Bigger Hammer’s (bigger-hammer.test.mjs)');
  assert.equal(pushes.at(-19), code.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CNL_ISSUES){is.fo=1;'.length, 'then the canal edict (canals.test.mjs)');
  assert.equal(pushes.at(-18), code.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes.at(-17), code.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes.at(-16), code.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-15), code.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes.at(-14), code.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes.at(-13), code.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes.at(-12), code.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes.at(-11), code.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes.at(-10), code.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes.at(-9), code.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes.at(-8), code.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes.at(-7), code.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes.at(-6), code.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), code.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), code.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), code.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), code.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), code.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
  assert.ok(src.indexOf('/* ───────── The Assembly\'s summons') < src.indexOf('/* ───────── the desk, caught up once'), 'the desk’s memo still wraps its syncInbox wrapper');
});

test('due after the sixth decision, on top of the desk and pinned: every guest, and Registered Nations founded once it began', () => {
  const { ctx, K } = load(), due = K('asjDue');
  assert.equal(due(nation({ dec: 5 }), NOW), null, 'five decisions: not yet');
  assert.deepEqual(J(due(nation(), NOW)), { id: 'asj-summons', at: NOW, pin: 1 });
  assert.deepEqual(J(due(nation({ dec: 300, founded: Date.UTC(2026, 9, 1) }), NOW)), { id: 'asj-summons', at: NOW, pin: 1 }, 'an old guest is summoned at once');
  assert.equal(due(nation({ inbox: [{ id: 'asj-summons', at: 1 }] }), NOW), null, 'once on the desk');
  assert.equal(due(nation({ asj: { t: 1, k: 1 } }), NOW), null, 'never again once seated');
  assert.equal(due(nation({ npc: true }), NOW), null);
  ctx.ACCOUNT = { kind: 'registered' };
  assert.equal(due(nation({ founded: Date.UTC(2026, 10, 20) }), NOW), null, 'a Registered Nation that sat before the summons began');
  assert.ok(due(nation({ founded: Date.UTC(2026, 11, 6, 1) }), NOW), 'a newer Registered Nation has its ceremony too');
  ctx.ACCOUNT = null;
  assert.equal(due(nation(), NOW), null, 'not before the Assembly has said what the account is');
  ctx.ACCOUNT = { kind: 'guest' };ctx.S.mode = 'local';
  assert.equal(due(nation(), NOW), null, 'not offline');
  ctx.S.mode = 'world';
  const full = nation({ inbox: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ({ id: 'e' + i, at: i })) }), out = K('syncInbox')(full, NOW);
  assert.equal(out.inbox[0].id, 'asj-summons', 'first in the list, so a full desk read back keeps it');
  assert.equal(out.inbox.length, 11);assert.equal(full.inbox.length, 10, 'the record itself is not changed');
});

test('every answer saves the seat and keeps the other effects; the seat is read back only when well formed', () => {
  const { ctx, K } = load(), ap = K('applyEffects');
  for (const k of [1, 2, 3]) {
    const n = nation();assert.equal(ap(n, { asj: k, happy: 2 }), 'done');
    assert.equal(n.asj.k, k);assert.ok(n.asj.t > 0);assert.deepEqual(J(n.fx), { happy: 2 }, 'the asj key is not a statistic');
  }
  const n = nation({ asj: { t: 5, k: 2 } });ap(n, { asj: 3 });assert.equal(n.asj.k, 2, 'the first answer stands');
  const hook = ctx.NORM_HOOKS.at(-1), read = d => { const x = {};hook(x, d);return x.asj; };
  assert.deepEqual(J(read({ asj: { t: 10, k: 3, c: 11, u: 12, z: 1 } })), { t: 10, k: 3, c: 11, u: 12 });
  assert.deepEqual(J(read({ asj: { t: 10, k: 9 } })), { t: 10, k: 1 });
  for (const bad of [null, 5, [1], { t: -1 }, { k: 2 }]) assert.equal(read({ asj: bad }), undefined, JSON.stringify(bad));
});

test('no veto: the foot says why, and dismiss refuses it', () => {
  const { ctx, K } = load();
  ctx.S.openIssue = 'asj-summons';
  const h = K('issueView')({});
  assert.doesNotMatch(h, /data-act="dismiss"/);assert.match(h, /cannot be vetoed/);
  ctx.S.openIssue = 'other';assert.match(K('issueView')({}), /data-act="dismiss"/, 'other edicts keep theirs');
  assert.equal(K('dismiss')('asj-summons'), undefined);assert.match(ctx.TOASTS.at(-1), /cannot be vetoed/);
  assert.equal(K('dismiss')('x'), 'dismissed x');
  assert.match(K('edictTopicBadge')({ asj: 1 }), /edict-asj/);
  ctx.S.result = { id: 'asj-summons' };ctx.S.nation = nation({ asj: { t: 1, k: 1 } });
  const r = K('resultView')();assert.match(r, /data-asj="cer"[^>]*>Enter the chamber/);assert.match(r, /class="btn ghost" data-act="open"/, 'the next edict waits behind the ceremony');
});

test('the ceremony: the chamber with the nation’s seat in gold, the roll call, a sealed letter, and the chair for a guest', () => {
  const { ctx, K } = load({ kind: 'guest', joined: 1, readyAt: Date.now() + 5 * 3600e3 });
  const n = nation({ asj: { t: NOW, k: 1 } }), h = K('asjCerHTML')(n);
  assert.match(h, /recognises<b>the Republic of Casavana<\/b>/);
  assert.match(h, /takes Seat No\. 4 among the 5 nations of Meridian/, 'two computer nations, one member seated before it, three players in all');
  assert.equal((h.match(/class="asjc-st me"/g) || []).length, 1, 'one seat in gold');
  assert.match(h, /“Ever onward”/);assert.match(h, /Halveth, Delegate/);
  assert.match(h, /chair and its cabinet need a linked sign-in/);assert.match(h, /Your first vote: from /);
  ctx.ACCOUNT = { kind: 'registered', eligible: true, readyAt: 1 };
  const r = K('asjCerHTML')(n);assert.doesNotMatch(r, /linked sign-in/);assert.doesNotMatch(r, /Your first vote/);
  assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{\.asjc \*,\.asjc-doors i\{animation:none!important\}/, 'still for readers who ask for less motion');
});

test('the Assembly page tells a guest where it stands, and the requirements under its controls say the same', () => {
  const { ctx, K } = load(), box = () => K('asjBox')(NOW), hint = (k, a) => K('asjActionHint')(k, a);
  ctx.S.nation = nation({ dec: 4 });
  assert.match(box(), /2 edicts to go/);assert.match(hint('vote', ctx.ACCOUNT), /answers the Assembly’s summons[^]*\(2 to go\)/);
  ctx.S.nation = nation({ inbox: [{ id: 'asj-summons', at: 1 }] });
  assert.match(box(), /data-act="open" data-id="asj-summons"/);assert.match(hint('proposal', ctx.ACCOUNT), /on top of your desk/);
  ctx.ACCOUNT = { kind: 'guest', joined: 1, readyAt: NOW + 3 * 3600e3 };ctx.S.nation = nation({ asj: { t: NOW, k: 2 } });
  assert.match(box(), /seat opens on/);assert.match(box(), /Enter the chamber: your letter of admission is waiting/);
  ctx.ACCOUNT = { kind: 'guest', joined: 1, eligible: true, readyAt: 1 };ctx.S.nation = nation({ asj: { t: NOW, k: 2, c: NOW } });
  assert.match(box(), /votes, proposes and endorses like every member/);assert.match(box(), /Watch the ceremony again/);
  assert.equal(hint('vote', ctx.ACCOUNT), '', 'a seated guest votes');
  assert.match(hint('leadership', ctx.ACCOUNT), /cannot stand for Delegate/);
  ctx.ACCOUNT = { kind: 'registered', eligible: true };assert.equal(box(), '', 'nothing for a Registered Nation that sat before');
  const view = K('VIEWS_EXT').assembly(NOW);ctx.ACCOUNT = { kind: 'guest' };ctx.S.nation = nation({ dec: 1 });
  assert.match(K('VIEWS_EXT').assembly(NOW), /<\/header><section class="asj-box">/, 'under the heading');
  assert.ok(view.includes('asmx-tabs'));
  const lock = K('asjTutLock');
  assert.match(lock(nation({ dec: 2 }), DAY), /after the sixth edict: 4 to go, and your nation must be a day old/);
  assert.equal(lock(nation({ asj: { t: 1, k: 1 } }), 0), '');
  assert.match(lock(nation({ asj: { t: 1, k: 1 } }), 3600e3), /a day old/);
});

test('the tour: six stops, one for each part of the page, ending in the records', () => {
  const { K } = load(), T = K('ASJ_TOUR');
  assert.deepEqual(J(T.map(s => s.tab)), ['vote', 'vote', 'prop', 'mem', 'book', 'rec']);
  for (const s of T) assert.match(s.mk, /^(class="asmx-tabs"|id="asmx-tab-(vote|prop|mem|book|rec)")$/, 'marks a part the Assembly page draws: ' + s.mk);
  assert.match(src, /<div class="asmx-tabs" role="tablist"/);assert.match(src, /id="asmx-tab-\$\{k\}"/);
  assert.match(T[3].x(), /World Assembly Council/);
});

/* ── the engine the game and the server share ── */
const now = Date.now();
const rec = (id, more = {}) => ({ id, n: { name: id, reg: 'meridian', founded: now - 3 * DAY, civicAt: now - 2 * DAY, s: { civil: 50, econ: 50, pol: 50 }, flag: {}, asm: { r: 'meridian', e: [], s: [], v: [] }, ...more } });

test('a guest votes and endorses, but never holds the chair, has no computer nation behind it and holds no post', () => {
  const a = rec('a'), b = rec('b'), g = rec('g', { gu: 1 });
  a.n.asm.e = [{ i: 'g', t: now - DAY }];b.n.asm.e = [{ i: 'g', t: now - DAY }];g.n.asm.e = [{ i: 'a', t: now - DAY }];
  const eng = assemblyEngine('meridian', [a, b, g]), R = eng.delegate([a, b, g], now);
  assert.equal(R.info.get('g').k, 2, 'the guest is listed with what it holds');
  assert.ok(R.D && R.D.id !== 'g', 'but another member takes the chair');
  assert.ok(R.info.get('a').by.includes('g'), 'the guest’s own endorsement counts');
  assert.ok(R.npc.every(x => !x.r || x.r.id !== 'g'), 'no computer nation backs a guest');
  const lone = assemblyEngine('meridian', [g]).delegate([g], now);
  assert.equal(lone.D, null, 'a guest alone leaves the chair empty');
  a.n.asm.cb = { v: 'g', h: 'b' };
  assert.deepEqual(J(eng.cabinet(now, { id: 'a', r: a })), { v: '', e: '', h: 'b' }, 'a guest’s post lapses');
  const c = eng.cycle(now), L = { c, k: 'res-' + c, ti: 'A resolution', tx: '', cat: 'env', g: 0, by: 'npc-x', bn: 'X', w: 'n', lt: now };
  g.n.asm.v = [{ c, k: L.k, v: 1, t: now - 5 }];
  const V = assemblyEngine('meridian', [a, b, g], [L]).state(now).V, row = V.rows.find(r => r.id === 'g');
  assert.equal(row.v, 1);assert.equal(row.w, 1, 'its vote counts as any member’s');
});

/* ── the server ── */
test('the server: a guest sits from its answer to the summons, held to the time of the save that carried it', () => {
  assert.equal(asjAt({ asj: { t: 500, k: 1 } }, 400), 400, 'never later than the save');
  assert.equal(asjAt({ asj: { t: 300, k: 1 } }, 400), 300);
  assert.equal(asjAt({ asj: { t: 300 } }, 0), 300);
  for (const n of [{}, null, { asj: 5 }, { asj: [1] }, { asj: { t: -2 } }, { asj: { t: 'x' } }]) assert.equal(asjAt(n, 400), 0, JSON.stringify(n));
  assert.match(civic, /const joined = linked \? 0 : asjAt\(n, lastSave\), valid = !!standing && \(!!linked \|\| joined > 0\);/);
  assert.match(civic, /civicAt: valid \? Math\.max\(born \+ DAY, joined\) : 0, \.\.\.\(valid && !linked \? \{ gu: 1 \} : \{\}\)/, 'from the later of the answer and its first day, marked a guest');
  assert.match(civic, /if \(action && !who\.registered && !asjAt\(e\.n, 0\)\) refuse\('summons_required'/, 'a guest acts once it has answered');
  assert.match(civic, /if \(d\.on && endorse && valid && valid\.n\.gu\) refuse\('guest_chair'/, 'nobody endorses a guest');
  assert.match(civic, /r\.n\.civicAt <= now && !r\.n\.gu && \(!r\.n\.asm\.o/, 'nor in a batch');
  assert.match(civic, /if \(r\.n\.gu\) refuse\('guest_chair', 'Posts in the cabinet need a Registered Nation/, 'nor appoints one');
  assert.match(civic, /eligible: joined && !!\(r && r\.n\.civicAt\) && now >= readyAt && !e\.moderated/, 'the page is told when a guest’s seat opens');
  assert.doesNotMatch(civic, /eligibility\(tx, who, \{ linked: action/, 'no action of the Assembly asks for a linked sign-in any more');
});
