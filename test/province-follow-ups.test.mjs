// A follow-up edict stays in the province of the edict it continues (VIT-A1F3T, 19 December 2026). “Leave, Probably”
// called an independence referendum in South Kharimel, and its count, “Fifty-Point-Four”, came in from Endeavour:
// every edict drew its own province from the nation's seed and its own id. Now a follow-up draws as its chain's first
// edict did, and answering an edict that leads on pins its province on the follow-up (pv), so a province founded or
// merged in the hours between cannot move the story. The section runs here as written, with the game around it
// stubbed; the province edicts are read from the source. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b, keep = false) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, keep ? j + b.length : j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
const SECTION = cut('/* ── issues: {PROV} {GOV} {PCAP} {PTERM}, and the prov effect ── */', '  return r;})(geoAfter);', true);
const NEXT = cut('function safeReq(is,n){', '/* issues other players sent to this nation');
const HASH = line('function hash(');
/* an edict as the content file writes it: from its {id:…} to the next edict's */
const issue = id => {
  const a = src.indexOf(`{id:'${id}',`), b = src.indexOf('\n{id:', a + 5);
  assert.ok(a > 0 && b > a, 'the source has ' + id);
  return vm.runInNewContext('(' + src.slice(a, b).trim().replace(/,$/, '') + ')', { provinces: n => n.prov.l.length });
};
const REAL = ['prv-secede-1', 'prv-secede-2', 'prv-notes-1', 'prv-notes-2'].map(issue);
/* made-up chains: three steps, two ways into one follow-up, and a follow-up that names no province */
const MADE = [
  { id: 'zz-a-1', t: 'A', q: 'In {PROV}.', o: [{ t: 'x', fx: 'one in {PROV}', nx: 'zz-a-2' }] },
  { id: 'zz-a-2', fo: 1, t: 'A2', q: 'Still {PROV}.', o: [{ t: 'x', fx: 'two in {PROV}', nx: 'zz-a-3' }] },
  { id: 'zz-a-3', fo: 1, t: 'A3', q: 'Again {PROV}.', o: [{ t: 'x', fx: 'three in {PROV}', e: { prov: { loy: 5 } } }] },
  { id: 'zz-b-1', t: 'B', q: 'B', o: [{ t: 'x', fx: 'b', nx: 'zz-both' }] },
  { id: 'zz-c-1', t: 'C', q: 'C', o: [{ t: 'x', fx: 'c', nx: 'zz-both' }] },
  { id: 'zz-both', fo: 1, t: 'Both', q: 'In {PROV}.', o: [{ t: 'x', fx: 'y' }] },
  { id: 'zz-plain-1', t: 'P', q: 'In {PROV}.', o: [{ t: 'x', fx: 'p', nx: 'zz-plain-2' }] },
  { id: 'zz-plain-2', fo: 1, t: 'P2', q: 'No province here.', o: [{ t: 'x', fx: 'q', e: { happy: 1 } }] },
];
const HOUR = 3600e3;

function world() {
  const ISSUES = [...REAL, ...MADE], effects = [];
  const ctx = vm.createContext({
    Math, Object, Array, Number, String, Set, Map, JSON, isFinite, effects,
    PRV: { iss: null, notes: [] }, ISSUES, ISSUE_BY_ID: Object.fromEntries(ISSUES.map(is => [is.id, is])), S: { nation: null },
    /* no map here: prvIssueP reads the divisions off the record, the capital's being the one whose seat is the capital */
    territory() { throw new Error('no map in this test'); }, cellOf: loc => +loc,
    prvOnRec: n => !!(n && !n.npc && n.prov && n.prov.on && n.prov.l.length),
    prvLow: s => String(s).toLowerCase(), prvT1: () => 'Province', prvT2: () => 'Provinces', prvCapName: (n, p) => p.nm + ' Town',
    prvLtOf: () => 'Governor', prvLtAny: () => 'Governor', prvLtAll: () => 'Governors', prvLtDef: () => ({ o: 'governorship' }), PRV_LT: {},
    prvEffect: (n, spec, iss) => { effects.push({ iss, p: ctx.prvIssueP(n, iss).nm, spec }); },
    regionIssueOk: () => true, edictPriorNorm: () => null, pickIssue: () => 'filler',
    /* the game's fill after the province words: the nation's name */
    fill: (t, n) => String(t).replace(/\{N\}/g, n ? n.name : 'the nation'), applyEffects() {},
    /* geoAfter as far as a follow-up goes: the chain entry (game/parts/js/0100-notifications.js) */
    geoAfter(n, opt, ent, now) {
      if (opt.nx && ctx.ISSUE_BY_ID[opt.nx]) { n.chain = (n.chain || []).filter(c => c.id !== opt.nx); const c = { id: opt.nx, at: now + (opt.nxh || 4) * HOUR }; if (ent && ent.si != null) c.si = ent.si; n.chain.push(c); }
      return [];
    },
    /* answer as the game runs it: fill, effects and geoAfter while the entry is still on the desk, then it goes */
    answer(id, o, now) {
      const n = structuredClone(ctx.S.nation), ent = n.inbox.find(x => x.id === id), opt = ctx.ISSUE_BY_ID[id].o[o];
      const fx = ctx.fill(opt.fx, n, ent); ctx.applyEffects(n, opt.e); ctx.geoAfter(n, opt, ent, now, { id, t: now, fx });
      n.inbox = n.inbox.filter(x => x.id !== id); ctx.S.nation = n; return fx;
    },
  });
  vm.runInContext(vars(HASH) + '\n' + vars(NEXT) + '\n' + vars(SECTION), ctx);
  return ctx;
}
/* six provinces, the first holding the capital: five to draw from */
const nation = (seed, over = {}) => Object.assign({
  name: 'Guatapanal', seed, loc: '100', capital: 'Guata', inbox: [], chain: [], answered: [], issueClock: 0,
  prov: { on: 1, term: 'p', q: 6, x: {}, l: ['Capitalia', 'South Kharimel', 'Endeavour', 'Orrin', 'Vell', 'Hask'].map((nm, i) => ({ id: i + 1, nm, s: i === 0 ? 100 : 200 + i })) },
}, over);
const draw = (c, n, key) => { const pool = n.prov.l.filter(q => q.s !== 100).sort((a, b) => a.id - b.id); return pool[c.hash(n.seed + ':prov:' + key) % pool.length].nm; };
/* the first seed for which the old draw (each edict its own) split the referendum, and a province founded later moves the chain's draw */
function seedWhere(c, also = () => true) {
  for (let k = 0; k < 500; k++) { const n = nation('s' + k); if (draw(c, n, 'prv-secede-1') !== draw(c, n, 'prv-secede-2') && also(n)) return n; }
  assert.fail('no seed found');
}
const withNew = n => { const m = structuredClone(n); m.prov.l.push({ id: 7, nm: 'Newmarch', s: 207 }); m.prov.q = 7; return m; };

test('the real referendum leads on to its count, and the count names a province', () => {
  const [s1, s2, n1, n2] = REAL;
  assert.ok(s1.o.some(o => o.nx === 'prv-secede-2') && n1.o.some(o => o.nx === 'prv-notes-2'), 'step one leads on');
  assert.ok(s2.fo && /\{PROV\}/.test(s2.q) && /\{PROV\}/.test(n2.q), 'the follow-ups name the province');
  const c = world();
  assert.equal(c.prvChainRoot('prv-secede-2'), 'prv-secede-1');
  assert.equal(c.prvChainRoot('prv-notes-2'), 'prv-notes-1');
  assert.equal(c.prvChainRoot('prv-secede-1'), 'prv-secede-1', 'a first edict is its own');
  assert.ok(c.prvUses('prv-secede-2') && c.prvUses('prv-notes-2') && !c.prvUses('zz-plain-2'));
});

test('the count comes in from the province that voted, even with no pin (a follow-up already on the desk)', () => {
  const c = world(), n = seedWhere(c);
  const where = c.prvIssueP(n, 'prv-secede-1').nm;
  assert.equal(where, draw(c, n, 'prv-secede-1'), 'step one draws as before');
  assert.notEqual(draw(c, n, 'prv-secede-2'), where, 'the old draw sent the count elsewhere (the bug)');
  assert.equal(c.prvIssueP(n, 'prv-secede-2').nm, where);
  const called = c.fill(REAL[0].o[0].fx, n, { id: 'prv-secede-1', at: 1 }), count = c.fill(REAL[1].q, n, { id: 'prv-secede-2', at: 2, ch: 1 });
  assert.ok(called.includes(`independence of ${where} has been called`), called);
  assert.ok(count.startsWith(`Weeks after Guatapanal let ${where} vote on independence`), count);
});

test('answering step one pins its province on the count, which keeps it when a province is founded in between', () => {
  const c = world(), n0 = seedWhere(c, n => draw(c, withNew(n), 'prv-secede-1') !== draw(c, n, 'prv-secede-1'));
  const where = c.prvIssueP(n0, 'prv-secede-1');
  c.S.nation = Object.assign(n0, { inbox: [{ id: 'prv-secede-1', at: 1 }] });
  c.answer('prv-secede-1', 0, 1000);
  const ch = c.S.nation.chain.find(x => x.id === 'prv-secede-2');
  assert.equal(ch.pv, where.id, 'the chain entry carries the province');
  assert.equal(ch.at, 1000 + 10 * HOUR);
  /* ten hours on, the desk takes it, with its pin */
  const m = withNew(c.S.nation);m.issueClock = ch.at;
  const e = c.nextEntry(m);
  assert.deepEqual(JSON.parse(JSON.stringify(e)), { id: 'prv-secede-2', at: ch.at, ch: 1, pv: where.id });
  m.inbox = [e];
  assert.notEqual(draw(c, m, 'prv-secede-1'), where.nm, 'Newmarch moved the draw');
  assert.equal(c.prvIssueP(m, 'prv-secede-2').nm, where.nm, 'the pin holds');
  assert.ok(c.fill(REAL[1].q, m, e).includes(`let ${where.nm} vote`));
  /* its answer acts on the same province: home rule for the one that voted */
  c.S.nation = m;c.answer('prv-secede-2', 0, ch.at + 1);
  assert.deepEqual(c.effects.map(x => [x.iss, x.p]), [['prv-secede-2', where.nm]]);
});

test('a pin follows a chain to its end, and goes when its province does', () => {
  const c = world(), n = nation('s3', { inbox: [{ id: 'zz-a-1', at: 1 }] });
  const first = c.prvIssueP(n, 'zz-a-1');
  c.S.nation = n;c.answer('zz-a-1', 0, 10);
  let m = c.S.nation;m.issueClock = m.chain[0].at;m.inbox = [c.nextEntry(m)];
  assert.equal(m.inbox[0].pv, first.id);
  c.S.nation = m;c.answer('zz-a-2', 0, 20);
  m = c.S.nation;assert.equal(m.chain[0].id, 'zz-a-3');assert.equal(m.chain[0].pv, first.id, 'step three keeps step one’s province');
  m.issueClock = m.chain[0].at;m.inbox = [c.nextEntry(m)];
  assert.ok(c.fill('Again {PROV}.', m, m.inbox[0]) === `Again ${first.nm}.`);
  /* merged away: the chain's own draw, and a pin that is not a province id is no pin */
  const gone = structuredClone(m);gone.prov.l = gone.prov.l.filter(q => q.id !== first.id);
  assert.equal(c.prvIssueP(gone, 'zz-a-3').nm, draw(c, gone, 'zz-a-1'));
  for (const pv of [0, -1, 1.5, '2', 1e6]) assert.equal(c.prvIssueP(n, 'zz-a-2', pv).nm, draw(c, n, 'zz-a-1'), 'pv ' + pv);
});

test('only a follow-up that names a province gets a pin, and one with two ways in keeps its own draw', () => {
  const c = world();
  c.S.nation = nation('s5', { inbox: [{ id: 'zz-plain-1', at: 1 }] });c.answer('zz-plain-1', 0, 10);
  assert.deepEqual(JSON.parse(JSON.stringify(c.S.nation.chain)), [{ id: 'zz-plain-2', at: 10 + 4 * HOUR }], 'no pin on a follow-up without a province');
  assert.equal(c.prvChainRoot('zz-both'), 'zz-both');
  const n = nation('s5');assert.equal(c.prvIssueP(n, 'zz-both').nm, draw(c, n, 'zz-both'));
  c.S.nation = nation('s5', { npc: 1, inbox: [{ id: 'zz-a-1', at: 1 }] });c.answer('zz-a-1', 0, 10);
  assert.equal(c.S.nation.chain[0].pv, undefined, 'a computer nation has no provinces to pin');
});

test('a saved desk and chain keep the pin', () => {
  assert.ok(src.includes('if(c.si!=null)e.si=c.si;if(c.pv!=null)e.pv=c.pv;'), 'nextEntry carries it');
  const norm = cut('function normalizeGeo(d){', 'const g=d.geo;');
  assert.equal(norm.split('if(Number.isInteger(x.pv)&&x.pv>0&&x.pv<1e6)o.pv=x.pv;').length, 2, 'the desk keeps it');
  assert.equal(norm.split('if(Number.isInteger(c.pv)&&c.pv>0&&c.pv<1e6)o.pv=c.pv;').length, 2, 'the chain keeps it');
});
