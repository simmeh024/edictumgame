// The most land a nation may hold (11 December 2026): 7,000 hexes (HEX_MAX) and a land record of as many claims
// (CLAIM_MAX). A claim past the limit is refused with the reason, and the refusal offers the land credits left to the
// laboratory at 10 for one Research Credit instead of 25 (game/parts/js/2026-12-11-hex-cap.js, RS_RULES.lzPer, n.nrp.lz;
// functions/research-rules.js holds the server to it, test/research.test.mjs).
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { headlineOk } from '../functions/civic.js';
import * as R from '../functions/research-rules.js';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const HEAD = '/* ───────── the most land a nation may hold (11 December 2026) ─────────';
const CAP = (() => { const i = src.indexOf(HEAD), f = src.indexOf('function landCapHTML(', i), j = src.indexOf('\n}\n', f) + 3; assert.ok(i >= 0 && f > i && j > f); return src.slice(i, j); })();

/* a nation of `held` hexes with `claims` on record and `cr` land credits; lab: its laboratory at work */
function game({ held = 100, claims = 84, cr = 37, lab = true } = {}) {
  const n = { name: 'Eternia', claims: Array.from({ length: claims }, (_, i) => ({ c: i, t: 1 })), conq: [], nrp: { i: 1, st: 5, re: 5, rs: 0, lx: 75 } };
  const ctx = {
    Math, Array, Object, Number, JSON, String, isFinite, structuredClone,
    S: { nation: n, mapMsg: '' }, OBS: false, PV: false, CORE_HEXES: 16,
    territory: () => ({ byId: { me: 0 }, count: Int32Array.of(ctx.HELD), owner: [], isCap: [] }), myId: () => 'me', HELD: held, CR: cr,
    landCredits: () => ctx.CR, landWait: () => '', mpClaimSequence: (T, cells) => ({ blocked: [], cost: cells.length, cells }),
    clone: structuredClone, commit: x => { ctx.S.nation = x; ctx.commits++; }, commits: 0, render: () => {}, toast: m => { ctx.toasts.push(m); }, toasts: [], autoLog: () => {},
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), fmt0: v => Math.round(v).toLocaleString('en-US'), num0: v => typeof v === 'number' && isFinite(v) ? v : 0,
    rsOn: () => true, rsActive: () => lab, rsIdleWhy: () => lab ? '' : 'The laboratory is being rebuilt. Research goes on once it reopens.',
    rsNow: () => 1e12, rsAccrue: () => 0, rsLog: () => {}, lcPaused: () => false, lcStored: () => 0
  };
  vm.createContext(ctx);
  vm.runInContext([cut('const RS_RULES={', '};') + '};', cut('function rsLandGiven(n){', 'function landEarned('), cut('const CLAIM_MAX=', 'function claimBlock('),
    cut('function writeClaims(', '/* the land record:'), CAP, cut('const rsLandMost=', '/* ── the laboratory: five stages')].join('\n')
    + '\nthis.G={HEX_MAX,CLAIM_MAX,claimLimit,claimRoom,claimShortWhy,writeClaims,rsCapRate,rsLandPer,landCapLine,landCapHTML,rsLand,rsLandMost,RS_RULES};', ctx);
  return { ctx, G: ctx.G, n };
}

test('a nation may hold at most 7,000 hexes, and its land record keeps as many claims', () => {
  const { G } = game();
  assert.equal(G.HEX_MAX, 7000);assert.equal(G.CLAIM_MAX, 7000);
  const near = game({ held: 6990, claims: 6000 });assert.equal(near.G.claimRoom(near.n), 10, 'ten hexes short of the limit');
  assert.deepEqual({ ...near.G.claimLimit(near.n) }, { room: 10, hex: true, held: 6990 });
  const record = game({ held: 5000, claims: 6995 });assert.equal(record.G.claimRoom(record.n), 5, 'the record binds when claims were lost in war');
  const over = game({ held: 7040, claims: 6000 });assert.equal(over.G.claimRoom(over.n), 0, 'war may take a nation past it; it claims nothing more');
});

test('a claim past the limit is refused with the reason, and the refusal offers the laboratory at 10 for one', () => {
  const { ctx, G } = game({ held: 7000, claims: 6984, cr: 37 });
  assert.equal(G.writeClaims([9001], ''), false);assert.equal(ctx.commits, 0, 'nothing is claimed');
  const msg = ctx.S.mapMsg;
  assert.match(msg, /A nation may hold at most 7,000 hexes, and Eternia holds 7,000: it can claim no more land\./);
  assert.match(msg, /Your 37 land credits can go to the laboratory instead: 10 land credits for one Research Credit \(25 below the limit\), so 3 Research Credits\./);
  /* a claim larger than the room left says how much room there is */
  const near = game({ held: 6995, claims: 6000, cr: 37 });
  assert.equal(near.G.writeClaims([9001, 9002, 9003, 9004, 9005, 9006], ''), false);
  assert.match(near.ctx.S.mapMsg, /at most 7,000 hexes, and Eternia holds 6,995: there is room for 5 more hexes\.$/);
  assert.equal(near.G.writeClaims([9001, 9002], ''), true, 'within the room, the claim goes through');
  /* a full record says so, with the same offer */
  const full = game({ held: 6000, claims: 7000, cr: 20 });
  assert.equal(full.G.writeClaims([9001], ''), false);
  assert.match(full.ctx.S.mapMsg, /^Your land record is full: a nation keeps at most 7,000 claims\. Your 20 land credits can go to the laboratory instead/);
});

test('the offer: a button for the whole Research Credits, or why the laboratory cannot take them yet', () => {
  const at = game({ held: 7000, claims: 6984, cr: 37 });
  assert.equal(at.G.rsCapRate(at.n), true);assert.equal(at.G.rsLandPer(at.n), 10);assert.equal(at.G.rsLandMost(at.n), 3);
  const h = at.G.landCapHTML(at.n, 37);
  assert.match(h, /data-act="rs-land" data-v="3">Turn 30 land credits into 3 Research Credits<\/button>/);
  assert.match(h, /The 7 left over stay yours\./);
  /* below the limit the usual rate */
  const below = game({ held: 6999, claims: 6983, cr: 37 });assert.equal(below.G.rsCapRate(below.n), false);assert.equal(below.G.rsLandPer(below.n), 25);
  /* at the limit, but with land the record does not show (bought from others): the usual rate, as the server pays */
  const bought = game({ held: 7000, claims: R.RS_LZ_MIN - 17, cr: 37 });
  assert.equal(bought.G.rsCapRate(bought.n), false);assert.equal(bought.G.rsLandPer(bought.n), 25);
  assert.match(bought.G.landCapHTML(bought.n, 37), /data-v="1">Turn 25 land credits into 1 Research Credit</);
  /* too few credits for one, and a laboratory not at work */
  assert.match(at.G.landCapHTML(at.n, 7), /takes 10 land credits for one Research Credit \(25 below the limit\), and you have 7\./);
  assert.doesNotMatch(at.G.landCapHTML(at.n, 7), /<button/);
  const shut = game({ held: 7000, claims: 6984, cr: 37, lab: false });
  const hs = shut.G.landCapHTML(shut.n, 37);
  assert.match(hs, /being rebuilt\. Research goes on once it reopens\. Once it is, its land office takes the land credits you have left: 10 land credits/);
  assert.doesNotMatch(hs, /<button/);
  assert.match(shut.G.landCapLine(shut.n, 37), /Once the National Research Laboratory is at work/);
  assert.equal(at.G.landCapHTML(at.n, 0), '', 'no credits, no offer');
});

test('signing over at the limit counts in lz at 10 for one; below it, in lx at 25', () => {
  const at = game({ held: 7000, claims: 6984, cr: 37 });
  at.G.rsLand(3);
  const p = at.ctx.S.nation.nrp;
  assert.equal(at.ctx.commits, 1);assert.equal(p.lz, 30);assert.equal(p.lx, 75, 'the usual total is left alone');assert.equal(p.re, 8);
  assert.match(at.ctx.toasts[0], /^30 land credits signed over to the laboratory: 3 Research Credits\./);
  /* never more than the credits allow */
  const greedy = game({ held: 7000, claims: 6984, cr: 37 });greedy.G.rsLand(99);assert.equal(greedy.ctx.S.nation.nrp.lz, 30);
  const below = game({ held: 6000, claims: 5984, cr: 60 });
  below.G.rsLand(2);
  const q = below.ctx.S.nation.nrp;assert.equal(q.lx, 125);assert.equal(q.lz, undefined);assert.equal(q.re, 7);
  /* the game's record shows what the server counts */
  assert.ok(src.includes('function rsRecHexes(n){return CORE_HEXES+(Array.isArray(n&&n.claims)?n.claims.length:0)+(Array.isArray(n&&n.conq)?n.conq.filter(e=>e&&!e.n).length:0);}'));
  assert.equal(R.rsRecordHexes({ claims: [{}, {}], conq: [{}, { n: 1 }] }), 19);
});

test('the refusals on the map, the land box, the notice and the help all carry it', () => {
  assert.ok(cut('function claimPanel(T){', '\nfunction landBox(').includes("${esc(claimShortWhy(1,0,0))}</p>${typeof landCapHTML==='function'?landCapHTML(n,cr):''}"), 'the claim panel');
  assert.ok(cut('function landBox(n){', '\nfunction landNotice(').includes("if(cr&&claimRoom(n)<1)return"), 'the land box');
  assert.match(cut('function landNotice(){', '\n}'), /data-v="research".*can claim no more land: a nation may hold at most \$\{HEX_MAX/, 'the Nation page notice');
  assert.match(cut('async function lndSend(cell){', '\n}'), /claimRoom\(S\.nation\)-lndReserved\(S\.nation\)\);if\(room<P\.credits\)return say\(claimShortWhy\(/, 'landing parties');
  assert.match(cut('function recwWhy(n,T){', '\n}'), /T\.count\[i\]>=HEX_MAX/, 'the engineers reclaim no more');
  assert.match(src, /<b>The most land a nation may hold<\/b> is \$\{HEX_MAX\.toLocaleString\('en-US'\)\} hexes/, 'the help');
});

test('the rules and the server let a full record of 7,000 claims save', () => {
  for (const f of ['../firestore.rules', '../firestore.forbidden.rules']) {
    const rules = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.match(rules, /d\.cl <= 7000 \+ 6 \* math\.sqrt\(d\.pop\) \+ d\.pop \/ 100\.0;/, f);
  }
  assert.ok(headlineOk(20, 1, 7000));assert.ok(!headlineOk(20, 1, 9000));
});
