// What a script does beyond the Script Studio (31 December 2026; docs/script-studio.md): the alphabets a nation keeps
// and those it wrote in before, the script on its flag, the ciphers of the Codebreaker, and the region's own script.
//   node --test test/script-places.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { scriptOf, identityOf } from '../functions/civic.js';

const html = gameSource(), DAY = 86400000;
const grab = re => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
const slice = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i > 0 && j > i, a); return html.slice(i, j); };
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));

const NORM = [], COMMIT = [], ctx = vm.createContext({ Object, Array, Set, Map, WeakMap, Math, JSON, String, Number, Date, DAY, console, document: { addEventListener() {} }, NORM_HOOKS: NORM, COMMIT_HOOKS: COMMIT, clone: v => JSON.parse(JSON.stringify(v)), fmtDate: t => 'day ' + Math.round(t / DAY), S: { nation: null }, commit(n) { ctx.S.nation = n; }, myId: () => 'me' });
vm.runInContext([
  grab(/function hash\(str\)\{.*\}/), grab(/function rng\(seed\)\{.*\}/), grab(/const esc = .*;/),
  slice('const SCR_FAM={', '/* a line under the signature of every letter the nation sends;'),
  slice('const SCR_VER=5,', '/* ── the script in other places ── */'),
  slice('/* the script of the words on a flag', '/* ── the Codebreaker: another nation'),
  'const CBK_KEEP=150;', grab(/const cbkWeek=.*;/), grab(/const cbkMark=.*;/), grab(/const cbkCan=.*;/), grab(/const cbkDone=.*;/), slice('function cbkWon(id,w){', 'LZ_API.codebreaker='),
  'this.X={hash,rng,esc,scrClean,scrDef,scrOf,scrFor,scrSVG,scrChars,scrInk,scrLine,scrForFlag,fgScr,scrHistHTML,scrVerFit,SCR_ROOM,SCR_FTS,cbkWeek,cbkMark,cbkCan,cbkDone,cbkWon};'
].join('\n'), ctx);
const X = ctx.X, norm = d => { const n = plain(d); for (const h of NORM) h(n, d); return plain(n); };
const commit = (n, old) => { const m = plain(n); for (const h of COMMIT) h(m, old); return m; };

test('up to five alphabets are kept, cleaned, and no longer than the record allows', () => {
  const V = Array.from({ length: 8 }, (_, i) => ({ nm: `Alphabet <b>${i}`, t: i, c: { s: i, f: 'ang', junk: 1 } })), n = norm({ scrV: V });
  assert.equal(n.scrV.length, 5);
  assert.deepEqual(n.scrV[4], { nm: 'Alphabet b7', t: 7, c: { s: 7, f: 'ang' } });
  assert.equal(norm({ scrV: [{ nm: 'x', c: null }, null, 4] }).scrV, undefined);
  /* letters drawn by hand up to the limit of one alphabet (9,000 characters), five times: what does not fit goes */
  const cg = {}; for (let i = 0; i < 36; i++) cg['ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[i]] = Array(6).fill('@s12' + '0a'.repeat(20)).join(',').slice(0, 263);
  const big = norm({ scrV: Array.from({ length: 5 }, (_, i) => ({ nm: 'n' + i, t: i, c: { s: i, cg } })) });
  assert.ok(JSON.stringify(big.scrV || []).length <= X.SCR_ROOM);
});

test('a script that was in use for a day goes to the museum; one tried out for an hour does not', () => {
  const now = Date.now(), base = { name: 'Port Alder', seed: 'pa', founded: now - 40 * DAY, scr: { s: 1, f: 'ang' }, scrT: now - 10 * DAY };
  const a = commit({ ...base, scr: { s: 2, f: 'loop' } }, base);
  assert.equal(a.scrH.length, 1); assert.deepEqual(a.scrH[0].c, { s: 1, f: 'ang' }); assert.equal(a.scrH[0].a, base.scrT); assert.ok(a.scrT >= now);
  const b = commit({ ...a, scr: { s: 3, f: 'loop' } }, { ...a, scrT: now - 3600e3 });
  assert.equal(b.scrH.length, 1, 'an hour is not history');
  assert.equal(commit({ ...base, motto: 'x' }, base).scrH, undefined, 'nothing changed in the script');
  let n = base; for (let i = 0; i < 12; i++) n = commit({ ...n, scr: { s: 100 + i, f: 'ang' } }, { ...n, scrT: now - (20 - i) * DAY });
  assert.equal(n.scrH.length, 6, 'the six latest');
  const page = X.scrHistHTML({ n: a });
  assert.match(page, /Scripts of Port Alder/); assert.equal((page.match(/<figure/g) || []).length, 2);
  assert.equal(X.scrHistHTML({ n: base }), '', 'no section while there is nothing to show');
  /* a nation that never chose has had the script of its seed since it was founded */
  const own = { name: 'Harrowgate', founded: now - 40 * DAY }, c = commit({ ...own, scr: { s: 5 } }, own);
  assert.deepEqual(plain(c.scrH[0]), { a: own.founded, b: c.scrH[0].b, c: {} });
});

test('the flag keeps what its own letters need, within a limit, and draws without the nation', () => {
  const cg = {}; for (const c of 'ABCDEFGHIJ') cg[c] = '@s120000s';
  const sp = { ...plain(X.scrDef({ seed: 'pa' })), ink: 'gold', on: ['map'], dr: 'rtl', cg, rr: { Z: 2, B: 1 } }, q = plain(X.scrForFlag(sp, 'BAD'));
  assert.deepEqual(Object.keys(q.cg || {}).sort(), Object.keys(q.cg || {}).filter(c => 'BAD'.includes(c)).sort());
  assert.equal(q.ink, undefined); assert.equal(q.on, undefined); assert.equal(q.dr, undefined); assert.deepEqual(q.rr, { B: 1 });
  assert.ok(JSON.stringify(q).length <= X.SCR_FTS);
  const g = X.fgScr(q, 'BAD', 100, 40, 200, '#ffffff'); assert.match(g, /<path|<g/); assert.ok(!/NaN|undefined/.test(g));
  const flag = { tx: 'BAD', tf: 'scr', ts: { s: 1 } }, n = commit({ name: 'Port Alder', scr: { s: 77, f: 'wedge' }, flag }, null);
  assert.equal(n.flag.ts.s, 77, 'a new script is on the flag at once');
});

test('the Codebreaker: a cipher can be solved, its letters never stand for themselves, and it counts once', () => {
  const win = { EdictumLazy: {} }; vm.runInNewContext(read('game/lazy/codebreaker.js'), { window: win, Object, Array, Set, Map, Math, JSON, String, Number });
  const CBK = {}, M = win.EdictumLazy.codebreaker({ S: ctx.S, CBK, ...X, toast() {}, findNation: () => null, allNations: () => [], shut() {} });
  assert.ok(M.LINES.length >= 40); assert.equal(new Set(M.LINES).size, M.LINES.length);
  for (const l of M.LINES) assert.ok(l.length >= 28 && l.length <= 72 && /^[A-Za-z ]+$/.test(l), l);
  const x = { id: 'n1', n: { name: 'Harrowgate', seed: 'h', motto: 'Steady as the hills' } }, a = M.make(x, 10), b = M.make(x, 10), c = M.make(x, 11);
  assert.equal(a.L[0], 'STEADY AS THE HILLS'); assert.deepEqual(plain(a.L), plain(b.L));
  const key = q => [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => q.sign(l)).join('');
  assert.equal(key(a), key(b), 'the same all week'); assert.notEqual(key(a), key(c), 'another order the next week');
  for (let w = 0; w < 60; w++) { const q = M.make({ ...x, id: 'n' + w }, w), k = key(q); assert.equal(new Set(k).size, 26); [...k].forEach((s, i) => { assert.notEqual(s, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i]); assert.equal(q.plain(s), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i]); }); }
  assert.equal(M.right(a), false); for (const s of M.signs(a)) a.g[s] = a.plain(s); assert.equal(M.right(a), true);
  assert.equal(M.make({ id: 'n2', n: { name: 'Port Alder', motto: '' } }, 10).L[0], 'PORT ALDER', 'without a motto, the name');
  ctx.S.nation = { name: 'Mine' }; assert.equal(X.cbkWon('n1', 10), true); assert.equal(X.cbkWon('n1', 10), false); assert.equal(X.cbkWon('n1', 11), true); assert.equal(ctx.S.nation.cb.n, 2);
  assert.equal(X.cbkCan({ id: 'me', n: {} }), false); assert.equal(X.cbkCan({ id: 'n1', n: {} }), true);
  assert.deepEqual(norm({ cb: { n: -4, l: ['ok1', 'BAD!', 5] } }).cb, { n: 1, l: ['ok1'] });
  /* a week begins on a Monday, as the page says */
  const mon = Date.UTC(2027, 0, 4); assert.equal(X.cbkWeek(mon) - X.cbkWeek(mon - 1), 1); assert.equal(X.cbkWeek(mon + 7 * DAY - 1), X.cbkWeek(mon));
});

test('the region takes over a script as it was when the count closed', () => {
  const eng = { cats: { regscript: { rd: 'sc' } }, t0: c => c * 1000, target: id => ({ n: id === 'a' ? { name: 'Port Alder', scr: { s: 4, f: 'ang', k: 'seed-a' } } : id === 'b' ? { name: 'Harrowgate' } : null }) };
  assert.deepEqual(identityOf({ cat: 'regscript', c: 7, bf: 'a', by: 'u', bn: 'Tarn' }, eng), { sc: { id: 'a', nm: 'Port Alder', scr: { s: 4, f: 'ang', k: 'seed-a' }, c: 7, by: 'u', bn: 'Tarn', t: 8000 } });
  assert.equal(identityOf({ cat: 'regscript', c: 7, bf: 'b' }, eng), null); assert.equal(identityOf({ cat: 'regscript', c: 7 }, eng), null);
  assert.deepEqual(scriptOf({ name: 'Port Alder', seed: 'sd', scr: { s: 4 } }), { s: 4, k: 'sd' });
  for (const scr of [null, [], 'x', {}, { cg: 'x'.repeat(13000) }]) assert.equal(scriptOf({ name: 'x', scr }), null);
});

test('the places: each one the Studio offers is used somewhere', () => {
  const on = vm.runInContext('Object.keys(SCR_ON)', ctx), src = read('game/lazy/airroutes.js') + html;
  for (const k of on) assert.match(src, new RegExp(`scrFor\\(\\w+,'${k}'\\)|scrPlate\\([^\\n]{1,60},'${k}'\\)|scrFor\\([^)]{1,20},'${k}'\\)`), k);
  assert.match(html, /scrMapCap\(g,ct,px,/); assert.match(html, /cuCoinScript\(n,yr,deep,/);
});
