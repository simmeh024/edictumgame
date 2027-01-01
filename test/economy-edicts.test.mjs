// Economy edicts (22 December 2026): 200 random edicts about money, work, trade and prices (ecn-*), and 50 weird ones
// (wrd-*). Some answers build a works, move unemployment, or touch the stockpile, an income or Productivity.
// docs/economy-edicts.md. Run with: node --test test/economy-edicts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const START = '/* ───────── economy edicts', SEC = (() => { const a = source.indexOf(START); assert.ok(a >= 0, 'the section is in the game');
  const b = [source.indexOf('\n/* ───────── ', a + START.length), source.indexOf('\nif(hot&&typeof hot.ready', a)].filter(x => x > a);
  assert.ok(b.length, 'the section ends'); return source.slice(a, Math.min(...b)); })();
const older = source.replace(SEC, '');
const STATS = JSON.parse(source.match(/const STAT_KEYS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const BUDGET = [...source.slice(source.indexOf('const BUDGET = ['), source.indexOf('];', source.indexOf('const BUDGET = ['))).matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const KINDS = [...source.match(/const EDW_KINDS=\{[\s\S]*?\n\};/)[0].matchAll(/^\s*([a-z]+):\{/gm)].map(m => m[1]);
const RES = ['food', 'timber', 'iron', 'oil', 'goods'], OLDER = 3000;
const G = (() => { const ctx = vm.createContext({});
  vm.runInContext(`const ISSUES=new Array(${OLDER}).fill(null).map((x,i)=>({id:'old'+i})),ISSUE_BY_ID={},ISSUES_RANDOM=[],EDW_OPTS={'old1:0':['mine','Old Mine']},EDW_JOBS={};
    function geo(n,tag){return n.tags.includes(tag);}
    ${SEC}
    this.G={ISSUES,ISSUE_BY_ID,ISSUES_RANDOM,EDW_OPTS,EDW_JOBS,ECN_ISSUES};`, ctx); return ctx.G; })();
const ALL = [...G.ECN_ISSUES], answers = ALL.flatMap(is => is.o.map((o, i) => ({ is, o, i, k: is.id + ':' + i })));
const texts = is => [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])];
const count = (s, re) => (s.match(re) || []).length;

test('two hundred economic edicts and fifty weird ones, all drawn at random', () => {
  const by = (p, c) => ALL.filter(is => is.id.startsWith(p) && is.c === c).length;
  assert.equal(by('ecn-', 'econ'), 200); assert.equal(by('wrd-', 'weird'), 50); assert.equal(ALL.length, 250);
  assert.equal(G.ISSUES_RANDOM.length, 250);
  for (const [i, is] of ALL.entries()) {
    assert.equal(is.no, OLDER + 1 + i, is.id + ' is numbered after every older edict, in order');
    assert.equal(G.ISSUE_BY_ID[is.id], is); assert.equal(is.nr, true, is.id + ' is not replayed by the computer nations'); assert.equal(is.nbx, false); assert.equal(is.w, 2);
    assert.match(is.id, /^(ecn|wrd)-[a-z0-9-]{2,36}$/); assert.equal(is.o.length, 3, is.id + ' has three answers');
  }
});

test('every id, title and speaker is new', () => {
  assert.equal(new Set(ALL.map(is => is.id)).size, 250); assert.equal(new Set(ALL.map(is => is.t.toLowerCase())).size, 250);
  for (const is of ALL) { assert.ok(!older.includes(`id:'${is.id}'`), is.id); assert.ok(!older.includes(`t:'${is.t}'`), is.t); }
  const seen = new Map(); let named = 0;
  for (const { o, k } of answers) for (const m of o.t.replace(/“[^”]*”/g, ' ').matchAll(/([A-Z][a-zà-ÿ]+) ([A-Z][a-zà-ÿ’]+(?:-[A-Z][a-zà-ÿ’]+)?)(?=[.,; ]|$)/g)) {
    if (/Minister|Works|Health|Education|Culture|Sport|Public|Finance|Bank/.test(m[0])) continue;
    named++; assert.ok(!seen.has(m[2]), `${k}: ${m[2]} also speaks in ${seen.get(m[2])}`); seen.set(m[2], k);
  }
  assert.ok(named > 600, named + ' citizens speak');
});

test('the texts: typographic quotes, known placeholders, a question to read in one go', () => {
  const PH = new Set(['HUE', 'HUE2', 'N', 'D', 'C', 'Cs', 'L', 'CAP', 'FIN', 'INT', 'FOR', 'WRK', 'HEA', 'CUL', 'DEF', 'A', 'As', 'DISH', 'SPORT']);
  let minister = 0;
  for (const is of ALL) {
    for (const t of texts(is)) {
      assert.ok(typeof t === 'string' && t.length > 2, is.id); assert.doesNotMatch(t, /["'§]|  |\s$/, is.id + ': ' + t.slice(0, 60)); assert.doesNotMatch(t, /postcode/i, is.id);
      for (const [, p] of t.matchAll(/\{([^}]*)\}/g)) assert.ok(PH.has(p), `${is.id}: {${p}}`);
      assert.equal(count(t, /“/g), count(t, /”/g), is.id + ' quotes in pairs: ' + t.slice(0, 60));
    }
    const words = is.q.split(/\s+/).length; assert.ok(words >= 40 && words <= 150, `${is.id}: ${words} words`);
    for (const o of is.o) { assert.match(o.t, /^“/, is.id); assert.doesNotMatch(o.fx, /\.$/, is.id + ' the headline has no full stop'); if (/\{(FIN|INT|FOR|WRK|HEA|CUL|DEF)\}/.test(o.t)) minister++; }
  }
  assert.ok(minister / answers.length > 0.1 && minister / answers.length < 0.2, 'a minister gives about one answer in eight: ' + minister);
});

test('the effects are ones the game reads, and nearly every answer costs something', () => {
  const HARM = ['crime', 'corrupt', 'tax']; let free = 0;
  for (const { o, k } of answers) {
    let cost = o.jb > 0, n = 0;
    for (const f of Object.keys(o)) assert.ok(['t', 'e', 'fx', 'hue', 'wk', 'jb'].includes(f), k + ' field ' + f);
    for (const [e, v] of Object.entries(o.e)) {
      n++;
      if (STATS.includes(e)) { assert.ok(Number.isInteger(v) && v && Math.abs(v) <= 3, `${k} ${e}:${v}`); if (HARM.includes(e) ? v > 0 : v < 0) cost = true; }
      else if (e === 'b') for (const [b, x] of Object.entries(v)) assert.ok(BUDGET.includes(b) && [1, 2].includes(x), `${k} b.${b}:${x}`);
      else if (e === 'stk') for (const [r, d] of Object.entries(v)) { assert.ok(RES.includes(r) && d && Math.abs(d) <= 2, `${k} stk.${r}:${d}`); if (d < 0) cost = true; }
      else if (e === 'inc') { assert.ok(RES.includes(v[0]) && v[1] && Math.abs(v[1]) <= 0.3 && v[2] >= 1 && v[2] <= 7, `${k} inc`); if (v[1] < 0) cost = true; }
      else if (e === 'pd') assert.ok([1, 2, 3].includes(v), `${k} pd:${v}`);
      else if (e === 'land') assert.equal(v, 1, k);
      else if (e === 'cab') for (const [m, x] of Object.entries(v)) assert.ok(['fin', 'int', 'for', 'wrk', 'hea', 'cul', 'def', 'all'].includes(m) && x && Math.abs(x) <= 10, `${k} cab.${m}`);
      else assert.fail(`${k}: effect ${e}`);
    }
    assert.ok(n >= 2, k + ' does two things'); if (!cost) free++;
  }
  assert.ok(free / answers.length < 0.05, `${free} answers cost nothing`);
  for (const is of ALL) assert.ok(new Set(is.o.map(o => JSON.stringify(o.e))).size === 3, is.id + ': three different answers');
});

test('the answers that build or hire are in the works and jobs tables, and say so', () => {
  const words = { yard: /ship|yard|navy|naval|carrier|dock|ferry/i, plant: /factor|works|plant|mill|steel|fab|made|make|turns out/i, port: /port|harbour|canal|quay|zone|warehouse|channel|dredg|cargo|airport/i,
    mine: /mine|quarry|ore|lithium/i, rig: /drill|rig/i, power: /power|reactor|solar/i, farm: /farm|fish|greenhouse|tomato/i, leisure: /park|resort|ski|casino|golf|forest|hotel|chairlift|world|land /i, lab: /data cent|launch|rocket/i };
  let builds = 0, hires = 0;
  for (const { is, o, k } of answers) {
    if (o.wk) { builds++; const [kind, name, need, jobs] = o.wk; assert.equal(G.EDW_OPTS[k], o.wk); assert.ok(KINDS.includes(kind) && words[kind], k + ' kind ' + kind);
      assert.match(o.t + ' ' + o.fx, words[kind], k); assert.ok(name.length > 2 && name.length <= 48, name); assert.ok(need === undefined || need === '' || need === 'coast'); assert.ok(jobs === undefined || (jobs > 0 && jobs <= 0.5));
      if (need === 'coast') assert.equal(is.req && is.req({ tags: ['coast'] }), true, k + ' is asked of a nation with a coast'); }
    if (o.jb) { hires++; assert.equal(G.EDW_JOBS[k], o.jb); assert.ok(Math.abs(o.jb) <= 1.2, k); assert.match(o.t + ' ' + o.fx, /job|employ|hire|hiring|work|robot|automat|close|abroad|clerk|guard|factor|steel|mine|hotel|park/i, k); }
  }
  assert.ok(builds >= 25, builds + ' answers build a works'); assert.ok(hires >= 30, hires + ' answers move unemployment');
  assert.equal(Object.keys(G.EDW_OPTS).length, builds + 1); assert.equal(Object.keys(G.EDW_JOBS).length, hires);
  for (const is of ALL) if (is.req) { assert.match(String(is.req), /^n=>geo\(n,'(coast|mountain|forest|farmland)'\)$/, is.id); assert.equal(is.req({ tags: [] }), false); }
});

test('the answer card names what goes in and out of the stockpile, and the texts leave the game file', () => {
  assert.ok(source.includes("!/^(jve|sys|ecn|wrd|aln|gwy|gat)-/.test(id)"), 'jveOptLine knows these ids');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'ECN_ISSUES'/);
  assert.match(readFileSync(new URL('../game/parts/js/2026-12-22-economy-edicts.js', import.meta.url), 'utf8'), /^\/\*@eager: /, 'numbered as the game loads');
  assert.match(readFileSync(new URL('../docs/economy-edicts.md', import.meta.url), 'utf8'), /ECN_ISSUES/);
  assert.match(source, /Rule on over 3,800 edicts/);
});
