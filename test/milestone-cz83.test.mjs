// The 8.3 billion citizens milestone (2026-12-06): every player nation's people added up on the front page's five-minute
// tick (functions/citizens.js, from functions/home-live.js). The first run to find 8.3 billion marks it once in
// home/citizens and writes one line in every region's chat, which the game draws with a button to the gift: the
// obsidian achievement 8.3 Billion, I Was Here and the Multitudo card pattern. These checks run the tick on a small
// stand-in for Firestore and keep the game's pieces wired; the browser test (test/milestone-cz83.mjs) opens the gift.
// Run with: node --test test/milestone-cz83.test.mjs
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citizensTick, czSum, CZ_MILE, CZ_DOC, CZ_LINE, CZ_TEXT } from '../functions/citizens.js';
import { gameSource } from '../game/source.mjs';

const game = gameSource();
const has = (s, why) => assert.ok(game.includes(s), why || s);
const at = s => { const i = game.indexOf(s); assert.ok(i >= 0, s); return i; };

/* a stand-in for Firestore: documents by path, a transaction that applies its writes at the end, set with merge */
function fakeDb(sum) {
  const docs = new Map(), log = [];
  const db = {
    docs, log,
    doc: path => ({ path }),
    collection: name => ({ aggregate: spec => ({ get: async () => { log.push(['aggregate', name, Object.keys(spec)]); return { data: () => ({ p: sum }) }; } }) }),
    runTransaction: async fn => {
      const w = [];
      const tx = { get: async r => ({ exists: docs.has(r.path), data: () => docs.get(r.path) }), set: (r, v, o) => w.push([r.path, v, o]) };
      const out = await fn(tx);
      for (const [p, v, o] of w) { docs.set(p, o && o.merge ? { ...(docs.get(p) || {}), ...v } : v); log.push(['set', p]); }
      return out;
    },
  };
  return db;
}
const REGS = ['meridian', 'greywater', 'cloudspine'];
const lines = db => [...db.docs.keys()].filter(p => p.startsWith('rchat/'));

test('the total is the summaries’ people added up (in millions), one aggregation', async () => {
  const db = fakeDb(5151.266);
  assert.equal(await czSum(db), 5151.266);
  assert.deepEqual(db.log[0], ['aggregate', 'summaries', ['p']]);
  assert.equal(await czSum(fakeDb(null)), 0, 'no summaries: nothing');
});

test('below 8.3 billion: the total is kept, nothing is marked and no chat line is written', async () => {
  const db = fakeDb(0), now = Date.UTC(2026, 11, 6, 12);
  const r = await citizensTick(db, { now, regions: REGS, sum: async () => 5151.2664 });
  assert.deepEqual(r, { p: 5151.266, m83: false });
  assert.deepEqual(db.docs.get(CZ_DOC), { p: 5151.266, at: now });
  assert.equal(lines(db).length, 0);
  /* the same total a minute later writes nothing; an hour later it is written again */
  const n = db.log.length;
  await citizensTick(db, { now: now + 60000, regions: REGS, sum: async () => 5151.266 });
  assert.equal(db.log.filter(x => x[0] === 'set').length, db.log.slice(0, n).filter(x => x[0] === 'set').length, 'no write for an unchanged total');
  await citizensTick(db, { now: now + 3600e3, regions: REGS, sum: async () => 5151.266 });
  assert.equal(db.docs.get(CZ_DOC).at, now + 3600e3);
  await citizensTick(db, { now: now + 3700e3, regions: REGS, sum: async () => 8299.999 });
  assert.equal(db.docs.get(CZ_DOC).m83, undefined, '8,299.999 million is not yet 8.3 billion');
});

test('passing 8.3 billion: marked once, with one line in every region’s chat under one id', async () => {
  const db = fakeDb(0), t0 = Date.UTC(2027, 0, 20, 9);
  const r = await citizensTick(db, { now: t0, regions: REGS, sum: async () => 8300.4 });
  assert.deepEqual(r, { p: 8300.4, m83: true });
  assert.deepEqual(db.docs.get(CZ_DOC), { p: 8300.4, at: t0, m83: { at: t0, p: 8300.4 } });
  assert.deepEqual(lines(db).sort(), REGS.map(g => `rchat/${g}/chat/${CZ_LINE}`).sort());
  const L = db.docs.get(`rchat/meridian/chat/${CZ_LINE}`);
  assert.equal(L.sys, 'mile'); assert.equal(L.k, 'cz83'); assert.equal(L.tm, true); assert.equal(L.st, 'admin');
  assert.equal(L.a, 'milestone', 'no player’s uid'); assert.equal(L.t, t0); assert.equal(L.x, CZ_TEXT);
  assert.equal(L.exp.toMillis(), t0 + 30 * 864e5, 'kept as long as any chat line (RC_KEEP)');
  /* a later run, however high the total, never marks it again nor writes the lines again */
  for (const p of REGS) db.docs.delete(`rchat/${p}/chat/${CZ_LINE}`);
  const r2 = await citizensTick(db, { now: t0 + 300e3, regions: REGS, sum: async () => 8312 });
  assert.deepEqual(r2, { p: 8312, m83: false });
  assert.deepEqual(db.docs.get(CZ_DOC).m83, { at: t0, p: 8300.4 }, 'the first crossing is kept');
  assert.equal(db.docs.get(CZ_DOC).p, 8312, 'the total goes on');
  assert.equal(lines(db).length, 0);
});

test('the line’s id, words and milestone are the game’s', () => {
  assert.match(CZ_LINE, /^[A-Za-z0-9]{20}$/, 'staff remove it like any line (regionchat.js id20)');
  assert.equal(CZ_MILE, 8300);
  has(`CZ83_ID='${CZ_LINE}'`);
  has('const CZ83_P=8300;');
  const txt = game.match(/CZ83_TXT='([^']+)'/);
  assert.ok(txt && CZ_TEXT.startsWith(txt[1]), 'a game from before shows the server’s words, which start with the game’s');
  assert.equal(CZ_TEXT, 'The game just surpassed 8.3 billion simulated citizens gamewide! Get a free gift here.');
});

test('the five-minute tick runs it beside the Certamen, and its failure never stops the front page’s figures', () => {
  const hl = readFileSync(new URL('../functions/home-live.js', import.meta.url), 'utf8');
  assert.match(hl, /^import \{ citizensTick \} from '\.\/citizens\.js';$/m);
  assert.ok(hl.includes("try { const cz = await citizensTick(getFirestore(), { regions: homeRegions().map(R => R.id) });"));
  assert.ok(hl.indexOf('citizensTick(getFirestore()') < hl.indexOf('await runHome('), 'before the figures are written');
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.ok(rules.includes('match /home/{doc} { allow read: if true; allow write: if false; }'), 'home/citizens: public to read, the server’s to write');
});

test('the chat reads the line only from the server, and draws it as a system line with the gift’s button', () => {
  has("!w&&v.sys==='mile'&&v.tm===true&&(v.k==='cz83'||v.k==='n1000')?'mile':''", 'a team line (only the server writes tm) of the region chat (or the 1,000 nations line, test/milestone-1000-plus.test.mjs)');
  has("if(m.sys==='all'||m.sys==='wac'||m.sys==='ct'||m.sys==='mile')return rgcCastLine(m,me,mod);");
  has("mi?'System · Milestone'");
  has('data-act="cz83-gift">Get a free gift here</button>');
  has("const items=m.mix?'':(!OBS?", 'a line kept by the game has no menu: there may be nothing on the server to react to');
  has("v.sys==='mile'&&v.tm===true?'mile':'',im:rgcImOf(v.im)};}", 'the admin portal’s region chats know it');
  has("gmChatMix=(f=>function(list){return cz83ChatMix(f.apply(this,arguments));})(gmChatMix);", 'kept in the region’s list until opened');
});

test('the gift: n.cz83, the obsidian achievement and the Multitudo pattern, from nowhere else', () => {
  assert.ok(at('const cz83Got=') < at("achDef('odd','odd-cz83'"), 'defined before the achievement reads it');
  has("achDef('odd','odd-cz83','o','8.3 Billion, I Was Here',");
  assert.equal((game.match(/achDef\('[a-z]+','odd-cz83'/g) || []).length, 1, 'defined once');
  assert.match(game, /achDef\('odd','odd-cz83','o',[^\n]*\{fm:'bool',sec:'[^']+'\}\);/, 'secret, like every Obsidian (rank-borders checks that)');
  has("NORM_HOOKS.push((n,d)=>{if(d&&d.cz83===1)n.cz83=1;else delete n.cz83;});");
  assert.ok(!/['"]cz83['"]/.test(readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8')), 'cz83 stays in the public half, for other players to see the pattern worn');
  has("UNLOCKS['p-multitudo']={k:'pattern',n:'Multitudo',src:'cz83'};");
  assert.equal((game.match(/src:'cz83'/g) || []).length, 1, 'it comes from the gift alone');
  has("if(p!=='p-multitudo')return f.apply(this,arguments);", 'czPatSVG draws it');
  has('const n=S.nation;if(!cz83Due(n))return;\n  const m=clone(n);m.cz83=1;commit(m);', 'the box gives once');
  has('return !!n&&!n.npc&&!!n.name&&+n.founded>0&&t>0&&(+n.founded<=t||now<t+CZ83_OPEN);', 'founded before it, or within the month after');
  has("navigator.webdriver&&!window.EDICTUM_CZ83", 'no read or toast in other browser suites');
});
