// The 1,000-nation milestone made bigger (2026-12-20): the gift's three new boxes (a week of the Chancery Club, the
// obsidian achievement One of the Thousand, and the time capsule, sealed until 10,000 nations), two animated pieces in its
// regalia (the Thousand Pearls card pattern, the String of pearls passport ornament), and the 48-hour Double that starts
// when Edictum reaches 1,000 nations. These checks run the server's tick and checks (functions/m1000.js) on a small
// stand-in for Firestore, run the Double's part of the game on stand-ins for what it wraps, and keep the pieces wired.
// Run with: node --test test/milestone-1000-plus.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { milestoneTick, m1kIn, capText, capProblem, dblAdd, M1K_AT, M1K_OPEN, MS_DOC, DBL_DOC, CAP_DOC, N1K_LINE, N1K_TEXT, CAP_MAX, DBL_KEEP } from '../functions/m1000.js';
import { gameSource } from '../game/source.mjs';

const game = gameSource();
const has = (s, why) => assert.ok(game.includes(s), why || s);
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

/* a stand-in for Firestore: documents by path, transactions that apply their writes at the end */
function fakeDb() {
  const docs = new Map(), log = [];
  const snap = path => ({ exists: docs.has(path), data: () => docs.get(path), get: k => (docs.get(path) || {})[k] });
  const db = {
    docs, log,
    doc: path => ({ path, get: async () => snap(path), set: async v => { docs.set(path, v); log.push(['set', path]); } }),
    collection: name => ({ name, where: (f, op, v) => ({ name, f, op, v }) }),
    runTransaction: async fn => {
      const w = [];
      const tx = { get: async r => snap(r.path), getAll: async (...r) => r.map(x => snap(x.path)), set: (r, v, o) => w.push([r.path, v, o]) };
      const out = await fn(tx);
      for (const [p, v, o] of w) { docs.set(p, o && o.merge ? { ...(docs.get(p) || {}), ...v } : v); log.push(['set', p]); }
      return out;
    },
  };
  return db;
}
const REGS = ['meridian', 'greywater', 'cloudspine'];
const chat = db => [...db.docs.keys()].filter(p => p.startsWith('rchat/'));
const H = 3600e3;

test('below 1,000 nations: the count is kept, nothing marked, no Double, no chat line', async () => {
  const db = fakeDb(), now = Date.UTC(2027, 0, 10, 12);
  const r = await milestoneTick(db, { now, regions: REGS, count: async () => 999 });
  assert.deepEqual(r, { n: 999, n1000: false, n10000: false });
  assert.deepEqual(db.docs.get(MS_DOC), { n: 999, at: now });
  assert.equal(db.docs.has(DBL_DOC), false);
  assert.equal(chat(db).length, 0);
  const sets = db.log.length;
  await milestoneTick(db, { now: now + 60000, regions: REGS, count: async () => 999 });
  assert.equal(db.log.length, sets, 'the same count a minute later writes nothing');
});

test('reaching 1,000: marked once, the Double for 48 hours, and one line in every region’s chat under one id', async () => {
  const db = fakeDb(), t0 = Date.UTC(2027, 0, 17, 8);
  const r = await milestoneTick(db, { now: t0, regions: REGS, count: async () => 1001 });
  assert.deepEqual(r, { n: 1001, n1000: true, n10000: false });
  assert.deepEqual(db.docs.get(MS_DOC).n1000, { at: t0, n: 1001 });
  assert.deepEqual(db.docs.get(DBL_DOC), { w: [{ s: t0, e: t0 + 48 * H, m: 2, k: 'n1000' }] });
  assert.deepEqual(chat(db).sort(), REGS.map(g => `rchat/${g}/chat/${N1K_LINE}`).sort());
  const L = db.docs.get(`rchat/greywater/chat/${N1K_LINE}`);
  assert.equal(L.sys, 'mile'); assert.equal(L.k, 'n1000'); assert.equal(L.tm, true); assert.equal(L.st, 'admin'); assert.equal(L.x, N1K_TEXT);
  assert.equal(N1K_LINE.length, 21, 'an id of letters and digits, as staff remove lines by id');
  /* never twice, whatever the count does */
  const r2 = await milestoneTick(db, { now: t0 + 5 * 60e3, regions: REGS, count: async () => 1500 });
  assert.equal(r2.n1000, false);
  assert.equal(db.docs.get(DBL_DOC).w.length, 1, 'no second Double');
  assert.equal(db.docs.get(MS_DOC).n1000.at, t0);
});

test('reaching 10,000: marked once and the capsule opened, every line in the public home/capsule', async () => {
  const db = fakeDb(), t0 = Date.UTC(2028, 4, 1);
  db.docs.set(MS_DOC, { n: 9999, at: t0 - 60e3, n1000: { at: t0 - 400 * 864e5, n: 1000 } });
  const lines = async () => [{ nm: 'Eternia', reg: 'meridian', t: 'Hello, future.' }];
  const r = await milestoneTick(db, { now: t0, regions: REGS, count: async () => 10000, lines });
  assert.deepEqual(r, { n: 10000, n1000: false, n10000: true, opened: 1 });
  assert.deepEqual(db.docs.get(CAP_DOC), { at: t0, n: 10000, lines: [{ nm: 'Eternia', reg: 'meridian', t: 'Hello, future.' }] });
  let asked = 0;
  await milestoneTick(db, { now: t0 + 300e3, regions: REGS, count: async () => 10002, lines: async () => { asked++; return []; } });
  assert.equal(asked, 0, 'opened once: the lines are not gathered again');
  /* a run that marked 10,000 but failed before opening: the next one opens it */
  const db2 = fakeDb();
  db2.docs.set(MS_DOC, { n: 10001, at: t0, n10000: { at: t0, n: 10001 } });
  const r3 = await milestoneTick(db2, { now: t0 + 300e3, regions: REGS, count: async () => 10001, lines });
  assert.equal(r3.opened, 1);
  assert.ok(db2.docs.has(CAP_DOC));
});

test('the Double’s windows: added at the end, a running one ended where the next starts, the last ten kept', () => {
  const s = (w) => ({ exists: !!w, get: () => w });
  assert.deepEqual(dblAdd(s(null), { s: 10, e: 20, m: 2, k: 'n1000' }), [{ s: 10, e: 20, m: 2, k: 'n1000' }]);
  assert.deepEqual(dblAdd(s([{ s: 0, e: 50, m: 2, k: 'n1000' }]), { s: 30, e: 40, m: 2, k: 'admin' }),
    [{ s: 0, e: 30, m: 2, k: 'n1000' }, { s: 30, e: 40, m: 2, k: 'admin' }]);
  const many = Array.from({ length: 12 }, (_, i) => ({ s: i * 10, e: i * 10 + 5, m: 2, k: 'admin' }));
  assert.equal(dblAdd(s(many), { s: 500, e: 600, m: 2, k: 'admin' }).length, DBL_KEEP);
  assert.equal(M1K_AT, 1000); assert.equal(M1K_OPEN, 10000);
});

test('one of the first thousand, counted by the server from its own founding time', async () => {
  const born = 1_800_000_000_000, db = fakeDb();
  const counter = (tot, after) => async q => (q && q.op === '>' ? after(q.v) : tot);
  assert.equal(await m1kIn(db, 'u1', born, counter(999, () => 0)), false, 'not before there are 1,000');
  assert.equal(await m1kIn(db, 'u1', born, counter(1300, () => 300)), true, 'the thousandth');
  assert.equal(await m1kIn(db, 'u1', born, counter(1300, () => 299)), false, 'the 1,001st');
  /* a summary's f is the player's word: earlier than an hour before the first save counts as an hour before */
  db.docs.set('summaries/u2', { f: 5 });
  let asked = 0;
  await m1kIn(db, 'u2', born, counter(1300, v => { asked = v; return 300; }));
  assert.equal(asked, born - 3600e3);
  db.docs.set('summaries/u3', { f: born - 60e3 });
  await m1kIn(db, 'u3', born, counter(1300, v => { asked = v; return 300; }));
  assert.equal(asked, born - 60e3, 'a founding a minute before the first save is the nation’s own');
});

test('the capsule’s line: one plain line, no links, nothing rude, at most 140 characters', () => {
  assert.equal(capText('  Hello\n\tfuture\u200b nations  '), 'Hello future nations');
  assert.equal(capText('x'.repeat(300)).length, CAP_MAX);
  assert.equal(capText(42), '');
  assert.match(capProblem(''), /Write a line/);
  assert.match(capProblem('visit www.example.com'), /links/);
  assert.match(capProblem('see edictum.gg'), /links/);
  for (const bad of ['what the fuck', 'Sh1t happens', 'heil the empire', 'f u c k', 'nazis rule']) assert.match(capProblem(bad), /other words/, bad);
  for (const ok of ['Greetings from Essex and Scunthorpe', 'A classic assessment of documents', 'Cumulative growth, my friends', 'Hello from the Thousand!'])
    assert.equal(capProblem(ok), '', ok);
});

test('the server half is wired: shop steps, rules, tick, staff ops', () => {
  const shop = src('functions/shop.js'), rules = src('firestore.rules'), live = src('functions/home-live.js'), admin = src('functions/admin.js');
  assert.ok(shop.includes("if (d.step === 'm1000club') return m1000Club(uid);"));
  assert.ok(shop.includes("if (d.step === 'm1000line') return m1000Line(uid, await identity(uid), d);"));
  assert.ok(shop.indexOf("d.step === 'm1000club'") < shop.indexOf("if (d.step === 'status')"), 'before the shop needs to be open');
  assert.ok(shop.includes("const ref = db.doc('shopPrize/' + uid), key = 'm1000';") && shop.includes("tx.set(ref, { d7: { [key]: now } }, { merge: true });"), 'a d7 week, queued after any membership');
  assert.ok(shop.includes("if (!(await m1kIn(db, uid, e.born))) refuse('m1000_not_eligible'"));
  assert.ok(rules.includes('match /capsule/{uid} { allow read: if isSelf(uid) || isStaff(); allow write: if false; }'));
  assert.ok(src('firestore.forbidden.rules').includes('match /capsule/{uid}'), 'the Reach’s rules regenerated');
  assert.ok(live.includes("const ms = await milestoneTick(getFirestore(), { regions: homeRegions().map(R => R.id) });"));
  assert.ok(admin.includes("if (d.op === 'capsuleClear') return m1000LineClear(db, actor, d);"));
  assert.ok(admin.includes("if (d.op === 'double') return dblSet(db, actor, d);"));
  assert.ok(admin.indexOf("d.op === 'double'") > admin.indexOf("if (req.auth.token.admin !== true) {"), 'admins only');
});

test('the gift: six boxes, the new bits kept by the record, the achievement and the two animated pieces', () => {
  has('const M1000_AT=1000,M1000_EVERY=10*60e3,M1000_ALL=63;');
  has("const m1000Bits=n=>n&&Number.isInteger(n.m1000)?n.m1000&63:0;");
  has("const M1000_KS=[1,2,8,16,4,32],M1000_CAP=140;");
  has("closest('#m1000-box1,#m1000-box2,#m1000-box4,#m1000-box8,#m1000-box16,#m1000-box32,#m1000-ok,#m1000-go,#m1000-later,#m1000-cap-seal,#m1000-cap-skip')");
  has("let m1000Req=d=>shopReq(d);", 'through the shop’s server');
  has("m1000Req({step:'m1000club'})", 'the Club week is the server’s');
  has("m1000Req({step:'m1000line',t:v})", 'and so is the capsule’s line');
  has("S.db.doc('capsule/'+S.uid).get()", 'a line sealed elsewhere is read back');
  has("achDef('odd','odd-here1000','o','One of the Thousand'");
  has("x=>achYes((m1000Bits(x.n)&16)===16),{fm:'bool',sec:", 'obsidian needs a hint (rank-borders)');
  has("const M1000_U=['tn-nacre','c-pearl','e-pearl','t-mille','p-mille','po-pearls'];");
  has("'p-mille':{k:'pattern',n:'Thousand Pearls (animated)',src:'m1000'}");
  has("'po-pearls':{k:'pporn',n:'String of pearls (animated)',src:'m1000'}");
  has("live=!(typeof mfxRM==='function'&&mfxRM())", 'the pattern is still under Reduce motion');
  has(':root[data-motion="reduce"] .pp-plg,:root[data-noflash] .pp-plg{animation:none!important;stroke-opacity:0}', 'and so is the ornament');
  /* the bits: six, nothing else */
  const ctx = vm.createContext({});
  const i = game.indexOf('const m1000Bits='), j = game.indexOf('\n', i);
  vm.runInContext(game.slice(i, j) + 'this.b=m1000Bits;', ctx);
  assert.deepEqual([undefined, 7, 63, 64, 127, '63', 1.5].map(v => ctx.b({ m1000: v })), [0, 7, 63, 0, 63, 0, 0]);
  /* the chat draws the 1,000 line as its own */
  has("(v.k==='cz83'||v.k==='n1000')?'mile':'',mk:v.k==='n1000'?'n1000':''");
  has("mi?(m.mk==='n1000'?n1kChatHtml(m):cz83ChatHtml(m)):rgcText(m.x,null)");
  has("RGC.list.find(x=>x&&x.sys==='mile'&&x.mk!=='n1000')", 'the 8.3 billion gift takes no time from it');
});

/* the Double's part of the game, run on stand-ins for everything it wraps */
function doublePart(now) {
  const code = readFileSync(new URL('../game/parts/js/2026-12-20-double.js', import.meta.url), 'utf8');
  const DAY = 864e5, mem = {};
  const ctx = vm.createContext({
    RES: ['food', 'timber'], RATE_TOP: 0.29, CORE_HEXES: 7, DAY,
    num0: v => (Number.isFinite(+v) ? +v : 0), clamp: (v, a, b) => Math.max(a, Math.min(b, v)), esc: s => String(s),
    /* a plain accrual with no limit, so the doubling shows exactly */
    whAccrue: (n, st, at, t, rt) => Object.fromEntries(Object.keys(st).map(r => [r, st[r] + (rt[r] || 0) * (t - at) / DAY])),
    growthSnap: n => { n.pr = n.base; }, landEarned: n => n.le, earnedAt: n => n.le,
    popNow: n => n.pop, budgetOf: p => p + 7, popMarkCredits: () => 0, mileOf: () => ({ bonus: 0 }),
    gdDug: (n, t0, t1) => (t1 - t0) / DAY, gdTownDug: () => 0, resolveExp: () => ({ notes: [] }), ddRates: () => ({ food: 8, timber: -2 }),
    renCard: () => '', connect: async () => {}, quietListen: () => {}, quietRender: () => {}, passForget: () => {},
    NORM_HOOKS: [], COMMIT_HOOKS: [], S: { view: 'nation' }, OBS: false, Date: { now: () => now },
    localStorage: { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } }, setInterval: () => 0, window: {}, JSON, Math, Number, Object, Set, Array, String,
  });
  vm.runInContext(code + ';this.P={dblInstall,dblWin,dblOn,dblExtra,dblLandOf,dblStrip,whAccrue,growthSnap,landEarned,gdDug,ddRates,NORM_HOOKS,COMMIT_HOOKS};', ctx);
  return ctx.P;
}

test('the Double, in the game: every gain twice over inside a window, and only there', () => {
  const DAY = 864e5, s = Date.UTC(2027, 0, 17, 8), e = s + 2 * DAY, now = s + 3600e3;
  const P = doublePart(now);
  assert.equal(P.dblOn(), false, 'nothing before the server says so');
  P.dblInstall({ w: [{ s, e, m: 2, k: 'n1000' }, { s: 5, e: 5 + 200 * 3600e3, m: 2 }, { s: 1, e: 2, m: 3 }] });
  assert.equal(P.dblWin().s, s, 'a window longer than 96 hours, or not ×2, is no window');
  /* materials: a day before, the two days of the window, a day after: 1 + 2×2 + 1 days' worth */
  const out = P.whAccrue({ name: 'x' }, { food: 0, timber: 0 }, s - DAY, e + DAY, { food: 10, timber: -1 });
  assert.equal(Math.round(out.food), 60);
  assert.equal(Math.round(out.timber), -4, 'a falling rate is not doubled');
  assert.equal(Math.round(P.whAccrue({ name: 'x' }, { food: 0, timber: 0 }, e + DAY, e + 2 * DAY, { food: 10 }).food), 10, 'after the window, as ever');
  assert.equal(Math.round(P.whAccrue({ npc: 1 }, { food: 0, timber: 0 }, s, e, { food: 10 }).food), 20, 'never a computer nation');
  /* gold from the mines likewise */
  assert.equal(Math.round(P.gdDug({ name: 'x' }, s - DAY, e)), 5);
  /* growth: twice the rate, never above the top */
  const g = { base: 0.1 }; P.growthSnap(g); assert.equal(g.pr, 0.2);
  const g2 = { base: 0.2 }; P.growthSnap(g2); assert.equal(g2.pr, 0.29);
  /* the desk: its rewards reckoned from twice the income */
  assert.deepEqual({ ...P.ddRates({}) }, { food: 16, timber: -2 });
  /* land: what the nation earns beyond its population's own credits, inside the window, once more */
  const n = { pop: 10, le: 40 };
  P.COMMIT_HOOKS[0](n, null, now);
  assert.deepEqual({ ...n.dbl }, { w: s, l: 30, c: 0, p: 0 }, 'the count at the first save in the window (40 less the population’s own 10)');
  n.le = 52; assert.equal(P.landEarned(n), 64, '12 more earned: 12 once more');
  P.COMMIT_HOOKS[0](n, null, now + 60e3); assert.equal(n.dbl.c, 12);
  n.pop = 20; n.le = 62; assert.equal(P.landEarned(n), 74, 'credits from growth alone are not counted again (the growth was doubled)');
  /* kept by the record, bounded */
  const back = {}; P.NORM_HOOKS[0](back, { dbl: { w: s, l: 23, c: 9999, p: -4 } });
  assert.deepEqual({ ...back.dbl }, { w: s, l: 23, c: 200, p: 0 });
  const none = { dbl: 1 }; P.NORM_HOOKS[0](none, { dbl: 'x' }); assert.equal('dbl' in none, false);
  /* the strip over the pages */
  assert.match(P.dblStrip(), /The Double.*Edictum has 1,000 nations.*47 h 0 min left/s);
});

test('the Double after its window: what was earned in it stays, nothing more is added', () => {
  const DAY = 864e5, s = Date.UTC(2027, 0, 17, 8), e = s + 2 * DAY;
  const P = doublePart(e + DAY);
  P.dblInstall({ w: [{ s, e, m: 2, k: 'n1000' }] });
  assert.equal(P.dblOn(), false);
  const n = { pop: 10, le: 80, dbl: { w: s, l: 23, c: 12, p: 3 } };
  assert.equal(P.landEarned(n), 95, 'the 12 of this window and the 3 of an earlier one');
  P.COMMIT_HOOKS[0](n, null, e + DAY); assert.equal(n.dbl.c, 12, 'no save outside a window changes it');
  const g = { base: 0.1 }; P.growthSnap(g); assert.equal(g.pr, 0.1);
  assert.equal(P.dblStrip(), '');
});
