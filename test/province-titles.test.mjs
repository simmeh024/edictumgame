// What a nation's provincial leaders are called (game/edictum.html, 11 December 2026): a player who had renamed the
// provinces duchies asked to call the governors dukes and duchesses. A title for the leaders (with its other form
// on each leader's card), a title of the player's own, one division's own title, a court or a civil-service council,
// nine more words for a division, a noble's heir among the candidates, a title for life, and three edicts. The
// section runs here as written, with the game around it stubbed; the edict texts are read from the file.
//   node --test test/province-titles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const START = '/* ───────── provinces: what their leaders are called (11 December 2026)', END = '/* provinces: what their leaders are called: end */';
const at = html.indexOf(START), end = html.indexOf(END, at);
assert.ok(at > 0 && end > at, 'the section, after the province edicts’ hooks');
const BLOCK = html.slice(at, end);
const TERMS = vm.runInNewContext('(' + html.match(/const PRV_TERMS=(\{[^\n]*\});/)[1] + ')');
const DAY = 86400000;
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const czText = (v, max) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '';

function world() {
  const W = { notes: [], toasts: [], commits: 0, cands: null, aim: 50, iss: null, issueP: null, effects: [] };
  const PRV = { ui: {}, notes: W.notes, get iss() { return W.iss; } };
  const ctx = vm.createContext({
    Math, Object, Array, Number, String, Set, Map, JSON, isFinite, DAY, PRV, W,
    window: {}, document: { addEventListener() {}, getElementById: () => null },
    NORM_HOOKS: [], hash, czText, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), esc: s => String(s),
    PRV_COUNCIL: [['Treasurer', 'Raises the province’s revenue'], ['Constable', 'Runs the provincial police'], ['Planner', 'Plans roads and building sites']],
    PRV_TERMS: TERMS, prvLow: s => String(s).toLowerCase(),
    prvTermOf: n => (n && n.prov && TERMS[n.prov.term]) || TERMS.p, prvT1: n => ((n && n.prov && TERMS[n.prov.term]) || TERMS.p)[0], prvT2: n => ((n && n.prov && TERMS[n.prov.term]) || TERMS.p)[1],
    prvCands: () => W.cands.map(x => ({ ...x })), prvLoyAim: () => W.aim, prvSetTerm: t => { ctx.S.nation.prov.term = t; },
    prvOnRec: n => !!(n && n.prov && n.prov.on && n.prov.l.length), provinces: n => n && n.prov ? n.prov.l.length : 0, prvIssueP: () => W.issueP,
    applyEffects: (n, e) => { W.effects.push(e); }, S: { nation: null }, clone: x => structuredClone(x), commit: n => { ctx.S.nation = n; W.commits++; }, render() {}, toast: m => W.toasts.push(m),
    prvEdit: fn => { const n = structuredClone(ctx.S.nation), why = fn(n, n.prov, {}, 0); if (why) { W.why = why; return false; } ctx.S.nation = n; return true; }
  });
  vm.runInContext(BLOCK + '\n;globalThis.X={PRV_LT,PRV_TDEF,PRV_COURT,PRV_FEM,PRV_AMB,prvSexOf,prvLtKey,prvLtDef,prvLtOf,prvLtAny,prvLtAll,prvLtFull,prvLtHead,prvLtName,prvLtMixed,prvCouncil,prvCourt,prvLtNoble,prvPl,prvA,prvLife,prvLtEdictOk,prvLtEffect,prvSetLt,prvSetLx,prvSetCs,prvSetLtQ,prvSetSex,prvLtLog,prvLxText,prvLoyAim,prvCands,prvSetTerm,applyEffects,prvLtCzRows,prvLtSideHTML};', ctx);
  return { X: ctx.X, W, ctx };
}
const nat = (P = {}, l = null) => ({ name: 'Westland', prov: { on: 1, term: 'p', l: l || [{ id: 1, nm: 'Westmark', g: { nm: 'Ada Drummond', tr: [] } }, { id: 2, nm: 'Eastmark', g: { nm: 'Bram Holt', tr: [] } }], x: {}, q: 2, ...P } });

test('a record without a title reads as before: governors, and a civil-service council', () => {
  const { X } = world(), n = nat(), q = n.prov.l[0];
  assert.equal(X.prvLtKey(n), 'gov');
  assert.equal(X.prvLtOf(n, q), 'Governor');
  assert.equal(X.prvLtAny(n), 'Governor');
  assert.equal(X.prvLtAll(n), 'Governors');
  assert.equal(X.prvLtHead(n), 'Governor', 'the table keeps its old header');
  assert.equal(X.prvLtName(n, q, q.g), 'Ada Drummond', 'and its old cells');
  assert.deepEqual([...X.prvCouncil(n).map(r => r[0])], ['Treasurer', 'Constable', 'Planner']);
  assert.equal(X.prvLtFull(n, q, q.g), 'The Honourable Ada Drummond, Governor of Westmark');
  assert.equal(X.prvLtOf(null), 'Governor', 'no nation, no fuss');
});

test('every word for a division has a title of its own, and every title its plurals and styles', () => {
  const { X } = world();
  assert.equal(Object.keys(TERMS).length, 19, 'ten words, and nine more');
  for (const k of ['e', 'm', 'b', 'a', 'v', 'i', 't', 'n', 'r']) assert.ok(TERMS[k] && TERMS[k][0] && TERMS[k][1], k);
  for (const k of Object.keys(TERMS)) assert.ok(X.PRV_LT[X.PRV_TDEF[k]], 'a title for ' + TERMS[k][1]);
  assert.equal(X.PRV_TDEF.u, 'duke', 'duchies are led by dukes and duchesses');
  for (const [k, d] of Object.entries(X.PRV_LT)) {
    assert.ok(d.f.length === 1 || d.f.length === 2, k); assert.equal(d.p.length, d.f.length, k);
    assert.ok(d.st.length === 1 || d.st.length === d.f.length, k); assert.ok(['title', 'post', 'governorship'].includes(d.o), k);
    assert.equal(!!d.n, d.f.length === 2 || k === 'count' || d.o === 'title', k + ': noble titles are the paired ones');
  }
  const flav = html.match(/const PRVO_FLAV=(\{[^\n]*\});/)[1], F = vm.runInNewContext('(' + flav + ')');
  for (const k of Object.keys(TERMS)) assert.equal(F[k] && F[k].length, 3, 'the nation page has words for ' + TERMS[k][1]);
});

test('dukes and duchesses: the form follows each leader, guessed from the name and switched by hand', () => {
  const { X } = world(), n = nat({ lt: 'duke', term: 'u' }), [a, b] = n.prov.l;
  assert.equal(X.prvLtOf(n, a), 'Duchess'); assert.equal(X.prvLtOf(n, b), 'Duke');
  assert.equal(X.prvLtAny(n), 'Duke or Duchess'); assert.equal(X.prvLtAll(n), 'Dukes and Duchesses');
  assert.equal(X.prvLtFull(n, a, a.g), 'Her Grace Ada Drummond, Duchess of Westmark');
  assert.equal(X.prvLtHead(n), 'Led by'); assert.equal(X.prvLtName(n, b, b.g), 'Duke Bram Holt');
  b.g.x = 'f'; assert.equal(X.prvLtOf(n, b), 'Duchess', 'switched on the card');
  assert.equal(X.prvSexOf({ nm: 'Wilhelmina Vos' }), 'f'); assert.equal(X.prvSexOf({ nm: 'Gunnar Lie' }), 'm');
  const amb = ['Sasha Petrov', 'Sasha Orlov', 'Sasha Belov', 'Sasha Lebedev', 'Sasha Gromov', 'Sasha Volkov'].map(nm => X.prvSexOf({ nm }));
  assert.ok(amb.includes('f') && amb.includes('m'), 'a name that could be either goes both ways, by the whole name');
  assert.equal(X.prvSexOf({ nm: 'Sasha Petrov' }), X.prvSexOf({ nm: 'Sasha Petrov' }), 'and the same way each time');
  for (const f of X.PRV_FEM) assert.ok(!X.PRV_AMB.has(f), f);
  assert.equal(X.prvCourt(n), true, 'a noble title brings a court');
  assert.deepEqual([...X.prvCouncil(n).map(r => r[0])], ['Chamberlain', 'Marshal', 'Steward']);
  n.prov.cs = 'v'; assert.deepEqual([...X.prvCouncil(n).map(r => r[0])], ['Treasurer', 'Constable', 'Planner'], 'unless the player keeps the civil service');
  const g = nat({ lt: 'prefect', cs: 'c' }); assert.equal(X.prvCourt(g), true, 'and a prefect may keep a court');
  assert.equal(X.prvLtAll(nat({ lt: 'palatine' })), 'Counts Palatine and Countesses Palatine');
  assert.equal(X.prvA('earl or countess'), 'an earl or countess'); assert.equal(X.prvA('duke'), 'a duke');
});

test('a title of the player’s own, with or without a second form', () => {
  const { X } = world();
  const one = nat({ lt: 'x', lx: ['Lord Protector'] }), two = nat({ lt: 'x', lx: ['Thane', 'Thaness'] });
  assert.equal(X.prvLtOf(one, one.prov.l[0]), 'Lord Protector'); assert.equal(X.prvLtAll(one), 'Lord Protectors');
  assert.equal(X.prvLtFull(one, one.prov.l[0], one.prov.l[0].g), 'Ada Drummond, Lord Protector of Westmark', 'no style for a title of one’s own');
  assert.equal(X.prvLtOf(two, two.prov.l[0]), 'Thaness'); assert.equal(X.prvLtAll(two), 'Thanes and Thanesses');
  assert.equal(X.prvLtKey(nat({ lt: 'x' })), 'gov', 'without its words, back to governors');
  assert.equal(X.prvPl('Boss'), 'Bosses'); assert.equal(X.prvPl('Deputy'), 'Deputies'); assert.equal(X.prvPl('Doge'), 'Doges');
  assert.equal(X.prvLxText('  High   Steward '), 'High Steward'); assert.equal(X.prvLxText('<b>'), ''); assert.equal(X.prvLxText('x'), ''); assert.equal(X.prvLxText('A'.repeat(30)), 'A'.repeat(24));
});

test('one division may have its own title; then the tables name each title', () => {
  const { X } = world(), n = nat({ lt: 'duke' }), [a, b] = n.prov.l;
  a.lt = 'prince';
  assert.equal(X.prvLtOf(n, a), 'Princess'); assert.equal(X.prvLtOf(n, b), 'Duke'); assert.equal(X.prvLtKey(n), 'duke');
  assert.equal(X.prvLtMixed(n), true); assert.equal(X.prvLtHead(n), 'Led by');
  const g = nat(); g.prov.l[1].lt = 'prefect';
  assert.equal(X.prvLtName(g, g.prov.l[0], g.prov.l[0].g), 'Governor Ada Drummond', 'a mixed nation names every title');
  a.lt = 'nonsense'; assert.equal(X.prvLtOf(n, a), 'Duchess', 'an unknown key falls back to the nation’s');
});

test('the record keeps the new fields and drops what does not fit', () => {
  const { ctx } = world(), hook = ctx.NORM_HOOKS[0];
  const d = { prov: { lt: 'duke', lx: ['Thane', 'thane'], cs: 'c', lto: 'gov', l: [{ id: 1, lt: 'prince', pg: 'Old Name', g: { x: 'f', h: 'Ada Drummond', lf: 1 } }, { id: 2, lt: 'bogus', g: { x: 'q', lf: 1, ac: 1 } }] } };
  const n = { prov: { l: [{ id: 1, g: { nm: 'A' } }, { id: 2, g: { nm: 'B', ac: 1 } }] } };
  hook(n, d);
  assert.equal(n.prov.lt, 'duke'); assert.deepEqual([...n.prov.lx], ['Thane'], 'two forms that are one'); assert.equal(n.prov.cs, 'c');
  assert.equal(n.prov.lto, undefined, 'only a noble title can have been abolished');
  assert.equal(n.prov.l[0].lt, 'prince'); assert.equal(n.prov.l[0].pg, 'Old Name');
  assert.deepEqual([n.prov.l[0].g.x, n.prov.l[0].g.h, n.prov.l[0].g.lf], ['f', 'Ada Drummond', 1]);
  assert.equal(n.prov.l[1].lt, undefined); assert.equal(n.prov.l[1].g.x, undefined); assert.equal(n.prov.l[1].g.lf, undefined, 'no life title for an acting one');
  const plain = { prov: { l: [] } }; hook(plain, { prov: { lt: 'gov', cs: 'z', lx: 'nope' } });
  assert.deepEqual(plain.prov, { l: [] }, 'governors are the default, so nothing is stored');
  hook({ prov: { l: [] } }, null); hook({}, { prov: {} });
});

test('a noble’s heir: the first candidate takes the surname of the one leaving, or the last to leave', () => {
  const { X, W } = world(), n = nat({ lt: 'earl' }), q = n.prov.l[0];
  W.cands = [{ nm: 'Tomas Reed' }, { nm: 'Una Lake' }, { nm: 'Ivo Marsh' }];
  let c = X.prvCands(n, q, 'g');
  assert.equal(c[0].nm, 'Tomas Drummond'); assert.equal(c[0].h, 'Ada Drummond'); assert.equal(c[1].nm, 'Una Lake');
  W.cands = [{ nm: 'Ada Reed' }, { nm: 'Una Lake' }, { nm: 'Ivo Marsh' }];
  assert.equal(X.prvCands(n, q, 'g')[0].nm, 'Ada Drummond the Younger');
  q.g = { nm: 'Acting Person', ac: 1 }; q.pg = 'Ivor de Boer';
  assert.equal(X.prvCands(n, q, 'g')[0].nm, 'Ada de Boer', 'an acting one keeps the seat warm for the old line');
  assert.equal(X.prvCands(n, q, '0')[0].nm, 'Ada Reed', 'councillors are not heirs');
  assert.equal(X.prvCands(nat(), nat().prov.l[0], 'g')[0].nm, 'Ada Reed', 'governors are not heirs');
});

test('a title for life: 10 more loyal, and the edicts that grant, abolish and restore titles', () => {
  const { X, W, ctx } = world(), n = nat({ lt: 'duke' }), q = n.prov.l[0];
  W.aim = 50; assert.equal(X.prvLoyAim(n, { q }, null), 50);
  q.g.lf = 1; assert.equal(X.prvLoyAim(n, { q }, null), 60); assert.equal(X.prvLife(q.g), true);
  assert.equal(X.prvLife({ nm: 'x', lf: 1, ac: 1 }), false);
  delete q.g.lf;
  W.issueP = { id: 1 };
  assert.equal(X.prvLtEdictOk(n, 'life'), true); assert.equal(X.prvLtEdictOk(n, 'abolish'), true); assert.equal(X.prvLtEdictOk(n, 'restore'), false);
  assert.equal(X.prvLtEdictOk(nat(), 'life'), false, 'governors do not ask'); assert.equal(X.prvLtEdictOk(nat(), 'abolish'), false);
  assert.equal(X.prvLtEdictOk(nat({ lt: 'x', lx: ['Thane'] }), 'abolish'), false, 'a title of one’s own is not abolished');
  assert.equal(X.prvLtEdictOk(nat({ lt: 'duke' }, [{ id: 1, nm: 'Solo', g: { nm: 'Ada D' } }]), 'abolish'), false, 'two or more divisions');
  W.iss = 'prv-title-life'; X.applyEffects(n, { plt: 'life' });
  assert.equal(q.g.lf, 1); assert.match(W.notes.at(-1)[1], /^Ada Drummond is Duchess of Westmark for life\.$/);
  assert.equal(X.prvLtEdictOk(n, 'life'), false, 'not twice');
  n.prov.l[1].lt = 'prince'; n.prov.cs = 'c';
  X.applyEffects(n, { plt: 'abolish' });
  assert.equal(X.prvLtKey(n), 'gov'); assert.equal(n.prov.lto, 'duke'); assert.equal(n.prov.l[1].lt, undefined); assert.equal(q.g.lf, undefined, 'life titles go with the titles');
  assert.equal(n.prov.cs, undefined); assert.match(W.notes.at(-1)[1], /dukes and duchesses of your provinces are governors again/);
  assert.equal(X.prvLtEdictOk(n, 'restore'), true);
  X.applyEffects(n, { plt: 'restore' });
  assert.equal(X.prvLtKey(n), 'duke'); assert.equal(n.prov.lto, undefined);
  const npc = nat({ lt: 'duke' }); npc.npc = true; X.applyEffects(npc, { plt: 'abolish' }); assert.equal(npc.prov.lt, 'duke', 'not for computer nations');
});

test('choosing: a title, one of your own, a council, one division’s title, a leader’s form', () => {
  const { X, W, ctx } = world();
  ctx.S.nation = nat();
  X.prvSetLt('duke'); assert.equal(ctx.S.nation.prov.lt, 'duke'); assert.match(W.toasts.at(-1), /provinces are now dukes and duchesses/);
  X.prvSetLt('gov'); assert.equal(ctx.S.nation.prov.lt, undefined, 'governors are stored as nothing');
  X.prvSetLt('x'); assert.equal(ctx.S.nation.prov.lt, undefined); assert.equal(ctx.PRV.ui.lxo, true, 'one of your own opens its form first');
  X.prvSetLx('Thane', 'Thaness'); assert.equal(ctx.S.nation.prov.lt, 'x'); assert.deepEqual([...ctx.S.nation.prov.lx], ['Thane', 'Thaness']);
  X.prvSetLx('!', ''); assert.match(W.toasts.at(-1), /2 to 24 letters/);
  X.prvSetLt('baron'); X.prvSetCs('c'); assert.equal(ctx.S.nation.prov.cs, undefined, 'a court is already the barons’ default');
  X.prvSetCs('v'); assert.equal(ctx.S.nation.prov.cs, 'v');
  X.prvSetLtQ(1, 'prince'); assert.equal(ctx.S.nation.prov.l[0].lt, 'prince');
  X.prvSetLtQ(1, 'baron'); assert.equal(ctx.S.nation.prov.l[0].lt, undefined, 'the nation’s own title is no title of its own');
  X.prvSetSex(2, 'f'); assert.equal(ctx.S.nation.prov.l[1].g.x, 'f'); assert.equal(X.prvLtOf(ctx.S.nation, ctx.S.nation.prov.l[1]), 'Baroness');
  X.prvSetSex(2, 'z'); assert.equal(ctx.S.nation.prov.l[1].g.x, 'f');
});

test('a new word offers its title once, without forcing it', () => {
  const { X, ctx } = world();
  ctx.S.nation = nat();
  X.prvSetTerm('u'); assert.equal(ctx.PRV.ui.lto, 'u', 'duchies offer dukes'); assert.equal(X.prvLtKey(ctx.S.nation), 'gov', 'but nothing changes yet');
  const rows = X.prvLtCzRows(ctx.S.nation);
  assert.match(rows, /Lead your duchies with dukes and duchesses as well\?/); assert.match(rows, /id="prv-lt-yes" data-act="prv-lt" data-v="duke"/);
  X.prvSetLt('duke'); assert.equal(ctx.PRV.ui.lto, null);
  X.prvSetTerm('s'); assert.equal(ctx.PRV.ui.lto, 's', 'states offer governors back');
  X.prvSetTerm('u'); assert.equal(ctx.PRV.ui.lto, null, 'and duchies, already led by dukes, offer nothing');
  ctx.S.nation.prov.lt = 'x'; ctx.S.nation.prov.lx = ['Thane']; X.prvSetTerm('c'); assert.equal(ctx.PRV.ui.lto, null, 'a title of one’s own is never second-guessed');
  const side = X.prvLtSideHTML(nat({ lt: 'duke' }), nat({ lt: 'duke' }).prov.l[0]);
  assert.match(side, /id="prv-gx-m"[^>]*>Duke</); assert.match(side, /id="prv-gx-f"[^>]*>Duchess</); assert.match(side, /Her Grace Ada Drummond, Duchess of Westmark/);
  assert.doesNotMatch(X.prvLtSideHTML(nat(), nat().prov.l[0]), /prv-gx/, 'a title in one form has no switch');
});

/* an edict as written: from its id to the next edict or the end of its list */
const blk = id => { const i = html.indexOf(`{id:'${id}'`), a = html.indexOf("\n{id:'", i + 5), b = html.indexOf('\n];', i); return html.slice(i, Math.min(a < 0 ? Infinity : a, b)); };

test('the three new edicts are pushed after every other, so no edict’s number moves', () => {
  const push = html.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is);'), list = html.indexOf('const PLT_ISSUES=[');
  assert.ok(list > 0 && push > list, 'its own list, pushed');
  /* only the money stories (14 December, money-stories.test.mjs) and the Almanac's holidays and calendar (15 December,
     almanac-year.test.mjs), then the colony union's, the joint enterprises' and the system edicts (18 December) the Public Works Act (21 December,
     infra-reach.test.mjs) the economy edicts (22 December, economy-edicts.test.mjs), the Christmas parcel (23 December, christmas-day.test.mjs), the letters from Nobody United (29 December, nobody-united.test.mjs) the airline edicts (30 December, airline-edicts.test.mjs) the Mountain of Faces’ (2 January, mountain-of-faces.test.mjs), the Great Renovation’s (3 January, great-renovation.test.mjs) and those about visitors from other regions (gateway-edicts.test.mjs) came after them */
  for (const m of html.matchAll(/for\(const (?:is|L|D) of ([A-Z0-9_]+)\)\{[^\n]*ISSUES\.push\(/g)) assert.ok(m.index <= push || m[1] === 'MNY_ISSUES' || m[1] === 'ALY_ISSUES' || m[1] === 'LNU_ISSUES' || m[1] === 'JVE_ISSUES' || m[1] === 'SYS_ISSUES' || m[1] === 'IFX_ISSUES' || m[1] === 'ECN_ISSUES' || m[1] === 'XD_ISSUES' || m[1] === 'NU_ISSUES' || m[1] === 'ALN_ISSUES' || m[1] === 'MOF_ISSUES' || m[1] === 'RNO_ISSUES' || m[1] === 'GWY_ISSUES' || m[1] === 'GAT_ISSUES', m[1] + ' is pushed after the titles’ edicts');
  assert.ok(!/\{id:'prv-title-/.test(html.slice(0, list)), 'none of them inside ISSUES');
  assert.match(fs.readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'PLT_ISSUES'/, 'its texts go to the content file');
});

test('the edicts: three new ones, and the old ones name the leader by title', () => {
  const ids = ['prv-title-abolish', 'prv-title-restore', 'prv-title-life'];
  for (const id of ids) {
    const i = html.indexOf(`{id:'${id}'`), s = blk(id);
    assert.ok(i > 0, id); assert.match(s, /req:n=>prvLtEdictOk\(n,'(abolish|restore|life)'\)/, id);
    assert.equal((s.match(/\n \{t:'/g) || []).length, 3, id + ': three motions');
    assert.ok(!/['"](?![,:}\]\)])[^,:{}]*["]/.test(s.replace(/'[^']*'/g, "''")), id + ': typographic quotes');
  }
  assert.match(html, /plt:'abolish'/); assert.match(html, /plt:'restore'/); assert.match(html, /plt:'life'/);
  const blocks = blk;
  const prv = [...html.matchAll(/\{id:'(prv-[a-z0-9-]+)'/g)].map(m => m[1]).filter(id => !ids.includes(id));
  assert.ok(prv.length >= 20);
  for (const id of prv) { const s = blocks(id); assert.ok(!/[Gg]overnor/.test(s), id + ' says governor'); for (const m of s.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(!/^GT/.test(m[1]) || ['GT', 'GTL', 'GTP', 'GTPL', 'GTO'].includes(m[1]), id + ' {' + m[1] + '}'); }
  assert.match(blocks('prv-trade-office'), /says \{GT\} \{GOV\}/);
  const sk = [...html.matchAll(/\{id:'(sk-gov-[a-z0-9-]+)'/g)].map(m => m[1]), fo = sk.filter(id => /-\d$/.test(id));
  assert.equal(sk.length - fo.length, 15); assert.equal(fo.length, 5);
  for (const id of sk) { const s = blocks(id).replace('a very small governor', ''); assert.ok(!/[Gg]overnor/.test(s), id); assert.match(s, /\{SKT\} \{SK\}/, id); }
  assert.match(blocks('sk-gov-referendum-3'), /a very small governor/, 'the archipelago’s own governor is not the sacked one’s title');
  assert.match(blocks('tbx-prov-levy'), /deputy governor/, 'a deputy stays a deputy');
});

test('the province edicts fill the title in, with a or an to suit', () => {
  const i = html.indexOf('const PRV_KEYS='), keys = html.slice(i, html.indexOf('\n', i));
  const j = html.indexOf('function prvFill(t,n,x){'), fill = html.slice(j, html.indexOf('\nfill=(f=>', j));
  const { ctx, W } = world();
  Object.assign(ctx, { ISSUE_BY_ID: {}, prvTplId: () => null, prvCapName: () => 'Westby' });
  vm.runInContext(keys + '\n' + fill + '\nglobalThis.F=prvFill;globalThis.K=PRV_KEYS;', ctx);
  const n = nat({ lt: 'earl' }); W.issueP = { id: 1, nm: 'Westmark', q: n.prov.l[0] };
  assert.equal(ctx.F('A {GTL} who appoints a dog. {GT} {GOV} of {PROV}.', n), 'A countess who appoints a dog. Countess Ada Drummond of Westmark.');
  W.issueP = { id: 2, nm: 'Eastmark', q: n.prov.l[1] };
  assert.equal(ctx.F('Ask a {GTL}, any of the {GTPL}, about the {GTO}.', n), 'Ask an earl, any of the earls and countesses, about the title.');
  n.prov.lt = undefined; n.prov.lto = 'duke';
  assert.equal(ctx.F('{GTP}, the {GTXPL} and the {GTO}.', n), 'Governors, the dukes and duchesses and the governorship.');
  assert.ok(ctx.K.test('only {GTL} here'));
});

test('the sacking edicts: the title, lower case, the plural and the office', () => {
  const i = html.indexOf("fill=(f=>function(t,n,x){if(typeof t==='string'&&t.indexOf('{SK')>=0"), line = html.slice(i, html.indexOf('\n', i));
  const { ctx } = world(), n = nat({ lt: 'earl' });
  ctx.fill = (t) => t; ctx.skWho = () => ({ nm: 'Ivo Marsh', r: 'Earl', p: 'Westmark' });
  vm.runInContext(line + '\nglobalThis.SF=fill;', ctx);
  assert.equal(ctx.SF('{SKT} {SK} of {SKP} is a {SKTL}, one of the {SKTPL}, and keeps the {SKTO}.', n), 'Earl Ivo Marsh of Westmark is an earl, one of the earls and countesses, and keeps the title.');
  const sk = fs.readFileSync(new URL('./sacking-edicts.test.mjs', import.meta.url), 'utf8');
  assert.match(sk, /SKTL SKTPL SKTO/, 'the sacking test knows the new placeholders');
});
