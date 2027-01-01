// Edicts about visitors from other regions (30 December 2026): thirty random edicts (gwy-*) for a nation that has been linked
// with another region. {FAR} is one of the regions in its passport. docs/world-gateway.md.
//   node --test test/gateway-edicts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const SEC = readFileSync(new URL('../game/parts/js/2027-01-04-gateway-edicts.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/^\/\*@[^\n]*\n/, '').trimEnd(); assert.ok(source.includes(SEC), 'the section is in the game');
const older = source.replace(SEC, '');
const STATS = JSON.parse(source.match(/const STAT_KEYS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const BUDGET = [...source.slice(source.indexOf('const BUDGET = ['), source.indexOf('];', source.indexOf('const BUDGET = ['))).matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const KINDS = [...source.match(/const EDW_KINDS=\{[\s\S]*?\n\};/)[0].matchAll(/^\s*([a-z]+):\{/gm)].map(m => m[1]);
const TOPICS = [...source.match(/const ISSUE_TOPICS = \[\[.*\]\];/)[0].matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const RES = ['food', 'timber', 'iron', 'oil', 'goods'], OLDER = 3000, REGS = { frostmarch: { the: 'Frostmarch' }, silentmoors: { the: 'the Silent Moors' }, ashen: { the: 'the Ashen Wastes' }, saffron: { the: 'the Saffron Coast' } };
const G = (() => { const ctx = vm.createContext({ REG_BY_ID: REGS });
  vm.runInContext(`const ISSUES=new Array(${OLDER}).fill(null).map((x,i)=>({id:'old'+i})),ISSUE_BY_ID={},ISSUES_RANDOM=[],EDW_OPTS={},EDW_JOBS={};
    function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
    function fill(t,n){return t.split('{N}').join(n.name);}
    ${SEC}
    this.G={ISSUES,ISSUE_BY_ID,ISSUES_RANDOM,EDW_OPTS,EDW_JOBS,GWY_ISSUES,fill:(...a)=>fill(...a)};`, ctx); return ctx.G; })();
const ALL = [...G.GWY_ISSUES], answers = ALL.flatMap(is => is.o.map((o, i) => ({ is, o, i, k: is.id + ':' + i })));
const texts = is => [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])], count = (s, re) => (s.match(re) || []).length;

test('thirty edicts, numbered after every older one, for a nation with a stamp in its passport', () => {
  assert.equal(ALL.length, 30); assert.equal(G.ISSUES_RANDOM.length, 30);
  for (const [i, is] of ALL.entries()) {
    assert.equal(is.no, OLDER + 1 + i, is.id); assert.equal(G.ISSUE_BY_ID[is.id], is); assert.equal(is.nr, true); assert.equal(is.nbx, false); assert.equal(is.w, 2);
    assert.equal(is.req({ psp: { ashen: 1 } }), true); assert.equal(is.req({ psp: {} }), false); assert.equal(is.req({}), false);
    assert.match(is.id, /^gwy-[a-z0-9-]{2,36}$/); assert.equal(is.o.length, 3, is.id); assert.ok(TOPICS.includes(is.c), `${is.id} stands under a topic there is, not ${is.c}`);
  }
  const at = source.indexOf('for(const is of GWY_ISSUES){'); assert.ok(at > source.indexOf('for(const is of ALN_ISSUES){'), 'after the airline’s'); assert.ok(at > source.indexOf('for(const is of RNO_ISSUES){'), 'and the Great Renovation’s, which were numbered first'); const gat = source.indexOf('ISSUES.push(', source.indexOf('for(const is of GAT_ISSUES){')); assert.equal(source.indexOf('ISSUES.push(', source.indexOf('ISSUES.push(', at) + 5), gat, 'then those about an Airport’s gates (gate-edicts.test.mjs)');
});

test('every id, title and speaker is new', () => {
  assert.equal(new Set(ALL.map(is => is.id)).size, 30); assert.equal(new Set(ALL.map(is => is.t.toLowerCase())).size, 30);
  for (const is of ALL) { assert.ok(!older.includes(`id:'${is.id}'`), is.id); assert.ok(!older.includes(`t:'${is.t}'`), is.t); }
  const seen = new Map(); let named = 0;
  for (const { o, k } of answers) for (const m of o.t.replace(/“[^”]*”/g, ' ').matchAll(/([A-Z][a-zà-ÿ]+) ([A-Z][a-zà-ÿ’]+(?:-[A-Z][a-zà-ÿ’]+)?)(?=[.,; ]|$)/g)) {
    if (/Minister|Works|Health|Education|Culture|Sport|Public|Finance/.test(m[0])) continue;
    named++; assert.ok(!seen.has(m[2]), `${k}: ${m[2]} also speaks in ${seen.get(m[2])}`); seen.set(m[2], k);
  }
  assert.ok(named > 65, named + ' citizens speak');
});

test('the texts: typographic quotes, known placeholders, a question to read in one go, the region named', () => {
  const PH = new Set(['N', 'D', 'C', 'Cs', 'L', 'CAP', 'FIN', 'INT', 'FOR', 'WRK', 'HEA', 'CUL', 'DEF', 'A', 'As', 'DISH', 'SPORT', 'LANG', 'AIRLINE', 'FAR']); let minister = 0, named = 0;
  const TITLE = { FIN: 'Finance Minister', FOR: 'Foreign Minister', INT: 'Interior Minister', DEF: 'Defence Minister', CUL: 'Minister of Culture and Sport', HEA: 'Minister of Health and Education', WRK: 'Minister of Public Works' };
  for (const is of ALL) {
    for (const t of texts(is)) {
      assert.ok(typeof t === 'string' && t.length > 2, is.id); assert.doesNotMatch(t, /["'§]|  |\s$/, is.id + ': ' + t.slice(0, 60));
      for (const [, p] of t.matchAll(/\{([^}]*)\}/g)) assert.ok(PH.has(p), `${is.id}: {${p}}`);
      assert.equal(count(t, /“/g), count(t, /”/g), is.id + ' quotes in pairs: ' + t.slice(0, 60)); assert.doesNotMatch(t, /\b(?:an?|the) \{FAR\}/i, is.id + ': the region brings its article'); assert.doesNotMatch(t, /(?:^|[.!?:]”? |“)\{FAR\}/, is.id + ': “the Silent Moors” begins no sentence'); assert.doesNotMatch(t, /(?<!\b[Tt]he )\{L\}/, is.id + ': {L} is a title');
      for (const [k, w] of Object.entries(TITLE)) for (const m of t.matchAll(new RegExp('\\{' + k + '\\}', 'g'))) assert.ok(t.slice(0, m.index).endsWith(w + ' '), `${is.id}: ${w} {${k}}`);
    }
    const words = is.q.split(/\s+/).length; assert.ok(words >= 40 && words <= 150, `${is.id}: ${words} words`); if (texts(is).some(t => t.includes('{FAR}'))) named++;
    for (const o of is.o) { assert.match(o.t, /^“/, is.id); assert.doesNotMatch(o.fx, /\.$/, is.id + ' the headline has no full stop'); if (/\{(FIN|INT|FOR|WRK|HEA|CUL|DEF)\}/.test(o.t)) minister++; }
  }
  assert.ok(named >= 24, named + ' name the region'); assert.ok(minister / answers.length > 0.08 && minister / answers.length < 0.22, 'a minister gives about one answer in eight: ' + minister);
});

test('the effects are ones the game reads, and nearly every answer costs something', () => {
  const HARM = ['crime', 'corrupt', 'tax']; let free = 0;
  for (const { o, k } of answers) {
    let cost = o.jb > 0, n = 0; for (const f of Object.keys(o)) assert.ok(['t', 'e', 'fx', 'wk', 'jb'].includes(f), k + ' field ' + f);
    for (const [e, v] of Object.entries(o.e)) {
      n++;
      if (STATS.includes(e)) { assert.ok(Number.isInteger(v) && v && Math.abs(v) <= 3, `${k} ${e}:${v}`); if (HARM.includes(e) ? v > 0 : v < 0) cost = true; }
      else if (e === 'b') for (const [b, x] of Object.entries(v)) assert.ok(BUDGET.includes(b) && [1, 2].includes(x), `${k} b.${b}:${x}`);
      else if (e === 'stk') for (const [r, d] of Object.entries(v)) { assert.ok(RES.includes(r) && d && Math.abs(d) <= 2, `${k} stk.${r}:${d}`); if (d < 0) cost = true; }
      else if (e === 'inc') { assert.ok(RES.includes(v[0]) && v[1] && Math.abs(v[1]) <= 0.3 && v[2] >= 1 && v[2] <= 7, `${k} inc`); if (v[1] < 0) cost = true; }
      else if (e === 'cab') for (const [m, x] of Object.entries(v)) assert.ok(['fin', 'int', 'for', 'wrk', 'hea', 'cul', 'def', 'all'].includes(m) && x && Math.abs(x) <= 10, `${k} cab.${m}`);
      else assert.fail(`${k}: effect ${e}`);
    }
    assert.ok(n >= 2, k + ' does two things'); if (!cost) free++;
    if (o.wk) { assert.ok(KINDS.includes(o.wk[0]), k + ' kind'); assert.equal(G.EDW_OPTS[k], o.wk); } if (o.jb) { assert.equal(G.EDW_JOBS[k], o.jb); assert.ok(Math.abs(o.jb) <= 1.2, k); }
  }
  assert.ok(free / answers.length < 0.12, `${free} answers cost nothing`);
  for (const is of ALL) assert.equal(new Set(is.o.map(o => JSON.stringify(o.e))).size, 3, is.id + ': three different answers');
});

test('the region in a text: one of the passport’s, the same all through an edict', () => {
  const n = { name: 'Zed', psp: { frostmarch: 1, silentmoors: 1, ashen: 1, saffron: 1, gone: 1 } }, got = new Set();
  for (const is of ALL) { const L = new Set(texts(is).filter(t => t.includes('{FAR}')).map(t => { const s = G.fill(t, n); assert.ok(!s.includes('{FAR}')); return Object.values(REGS).map(r => r.the).find(x => G.fill(t.split('{FAR}').join(x), n) === s); })); assert.ok(L.size <= 1, is.id); for (const x of L) { assert.ok(x, is.id); got.add(x); } }
  assert.ok(got.size >= 3, 'not always the same region: ' + [...got].join()); assert.equal(G.fill('{FAR} and {N}', { name: 'Zed' }), 'a distant region and Zed');
  /* the texts arrive after the game: an edict's own text is found once it is there */
  const is = ALL.find(x => x.q.includes('{FAR}')), was = is.q; is.q = 'Late: {FAR}.'; const a = G.fill('Late: {FAR}.', n); is.q = was; assert.ok(texts(is).filter(t => t.includes('{FAR}')).every(t => G.fill(t, n).includes(a.slice(6, -1))));
});

test('the answer card names stockpile and income, the texts leave the game file, the docs know the list', () => {
  assert.ok(source.includes('!/^(jve|sys|ecn|wrd|aln|gwy|gat)-/.test(id)'), 'jveOptLine knows these ids');
  assert.match(readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'GWY_ISSUES'/); assert.match(readFileSync(new URL('../docs/world-gateway.md', import.meta.url), 'utf8'), /GWY_ISSUES/);
});
