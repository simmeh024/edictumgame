// Edicts that give an Airport more gates (1 January 2027): ten random edicts (gat-*) for a nation with an Airport that has
// room for another gate. One answer adds a gate, one adds two, one adds none; the gates are kept on the building (b.gx).
// docs/gate-edicts.md.
//   node --test test/gate-edicts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { rowAir, airSummary } from '../functions/stats-air.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const source = gameSource().replace(/\r\n/g, '\n');
const SEC = read('game/parts/js/2027-01-09-gate-edicts.js').replace(/^\/\*@[^\n]*\n/, '').trimEnd(); assert.ok(source.includes(SEC), 'the section is in the game');
const older = source.replace(SEC, ''), RULES = vm.runInNewContext('(' + source.match(/\nconst AIR_RULES=(\{[\s\S]*?\});\n/)[1] + ')');
const STATS = JSON.parse(source.match(/const STAT_KEYS = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const BUDGET = [...source.slice(source.indexOf('const BUDGET = ['), source.indexOf('];', source.indexOf('const BUDGET = ['))).matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const TOPICS = [...source.match(/const ISSUE_TOPICS = \[\[.*\]\];/)[0].matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
const RES = ['food', 'timber', 'iron', 'oil', 'goods'], OLDER = 3000, NOW = Date.UTC(2027, 0, 1, 12), HOUR = 3600e3;
const fn = name => { const at = source.indexOf(`\nfunction ${name}(`); assert.ok(at > 0, name); return source.slice(at + 1, source.indexOf('\n}', at) + 2); };
const line = start => { const at = source.indexOf('\n' + start); assert.ok(at > 0, start); return source.slice(at + 1, source.indexOf('\n', at + 1)); };

/* the part over stand-ins for what it wraps, with the game's own airGates, airBld and cleaning of a building */
function load() {
  const ctx = vm.createContext({ console, AIR_RULES: RULES, NOW });
  vm.runInContext(`const ISSUES=new Array(${OLDER}).fill(null).map((x,i)=>({id:'old'+i})),ISSUE_BY_ID={},ISSUES_RANDOM=[],S={result:null},DAY=864e5,BTIER={};
    Date=class extends Date{static now(){return NOW;}};
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),cityList=n=>n.cities,cityLabel=(n,c)=>c.nm,cap1=s=>s[0].toUpperCase()+s.slice(1),nbWorks=(n,k)=>n.cities.some(c=>c.b.some(b=>b.k===k&&b.d<=NOW));
    const cxUps=b=>b.ug||0,bTierLineKey=(k,t,ln)=>ln||'freight',bTierFrom=()=>5,paidClean=()=>null,cxUpList=()=>({}),cxTier=b=>({t:b.tr||1,ln:b.ln||''});
    function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
    function fill(t,n){return t.split('{N}').join(n.name);}
    function geoAfter(){return [['Before','as it was']];}
    ${line('const airGates=')}
    ${line('function airBld(')}
    ${fn('cxBldExtras')}
    ${SEC}
    this.G={ISSUES,ISSUE_BY_ID,ISSUES_RANDOM,GAT_ISSUES,S,gatPort,gatWords,gatOpen,airBld,airGates,cxBldExtras,fill:(...a)=>fill(...a),geoAfter:(...a)=>geoAfter(...a)};`, ctx); return ctx.G;
}
const G = load(), plain = v => JSON.parse(JSON.stringify(v));
const ALL = [...G.GAT_ISSUES], answers = ALL.flatMap(is => is.o.map((o, i) => ({ is, o, i, k: is.id + ':' + i })));
const texts = is => [is.t, is.q, ...is.o.flatMap(o => [o.t, o.fx])], count = (s, re) => (s.match(re) || []).length;
const port = (o = {}) => ({ k: 'airport', s: NOW - 9 * HOUR, d: NOW - HOUR, ...o }), city = (id, c, b = [port()]) => ({ id, c, nm: id, b }), nation = cities => ({ name: 'Zed', cities });

test('ten edicts, numbered after every older one, for a nation with an Airport that has room', () => {
  assert.equal(ALL.length, 10); assert.equal(G.ISSUES_RANDOM.length, 10); const topics = new Set();
  for (const [i, is] of ALL.entries()) {
    assert.equal(is.no, OLDER + 1 + i, is.id); assert.equal(G.ISSUE_BY_ID[is.id], is); assert.equal(is.nr, true); assert.equal(is.nbx, false); assert.equal(is.w, 2);
    assert.match(is.id, /^gat-[a-z0-9-]{2,36}$/); assert.equal(is.o.length, 3, is.id); assert.ok(TOPICS.includes(is.c), `${is.id}: ${is.c}`); topics.add(is.c);
    assert.equal(is.req(nation([city('Lyra', 7)])), true); assert.equal(is.req(nation([city('Lyra', 7, [])])), false, 'no Airport');
    assert.equal(is.req(nation([city('Lyra', 7, [port({ d: NOW + HOUR })])])), false, 'one under construction'); assert.equal(is.req({ name: 'Zed' }), false);
    assert.equal(is.req(nation([city('Lyra', 7, [port({ gx: RULES.more })])])), false, 'a full one'); assert.equal(is.req(nation([city('Lyra', 7, [port({ gx: RULES.more })]), city('Mora', 9)])), true, 'a full one and another');
  }
  assert.ok(topics.size >= 5, 'about different things');
  const at = source.indexOf('for(const is of GAT_ISSUES){'); assert.ok(at > source.indexOf('for(const is of GWY_ISSUES){'), 'after the visitors’'); assert.equal(source.indexOf('ISSUES.push(', source.indexOf('ISSUES.push(', at) + 5), -1, 'and nothing after them');
});

test('every id, title and speaker is new', () => {
  assert.equal(new Set(ALL.map(is => is.id)).size, 10); assert.equal(new Set(ALL.map(is => is.t.toLowerCase())).size, 10);
  for (const is of ALL) { assert.ok(!older.includes(`id:'${is.id}'`), is.id); assert.ok(!older.includes(`t:'${is.t}'`), is.t); }
  const seen = new Map(); let named = 0;
  for (const { o, k } of answers) for (const m of o.t.replace(/“[^”]*”/g, ' ').replace(/Captain /g, '').matchAll(/([A-Z][a-zà-ÿ]+) ([A-Z][a-zà-ÿ’]+(?:-[A-Z][a-zà-ÿ’]+)?)(?=[.,; ]|$)/g)) {
    if (/Minister|Works|Health|Education|Culture|Sport|Public|Finance/.test(m[0])) continue;
    named++; assert.ok(!seen.has(m[2]), `${k}: ${m[2]} also speaks in ${seen.get(m[2])}`); seen.set(m[2], k); assert.ok(!older.includes(m[2]), `${k}: ${m[2]} is somebody else’s name`);
  }
  assert.ok(named >= 25, named + ' citizens speak');
});

test('the texts: typographic quotes, known placeholders, a question to read in one go, the Airport’s city named', () => {
  const PH = new Set(['N', 'D', 'C', 'Cs', 'L', 'CAP', 'FIN', 'INT', 'FOR', 'WRK', 'HEA', 'CUL', 'DEF', 'A', 'As', 'DISH', 'SPORT', 'LANG', 'AIRLINE', 'APT']); let minister = 0;
  const TITLE = { FIN: 'Finance Minister', FOR: 'Foreign Minister', INT: 'Interior Minister', DEF: 'Defence Minister', CUL: 'Minister of Culture and Sport', HEA: 'Minister of Health and Education', WRK: 'Minister of Public Works' };
  for (const is of ALL) {
    for (const t of texts(is)) {
      assert.ok(typeof t === 'string' && t.length > 2, is.id); assert.doesNotMatch(t, /["'§]|  |\s$/, is.id + ': ' + t.slice(0, 60));
      for (const [, p] of t.matchAll(/\{([^}]*)\}/g)) assert.ok(PH.has(p), `${is.id}: {${p}}`);
      assert.equal(count(t, /“/g), count(t, /”/g), is.id + ' quotes in pairs: ' + t.slice(0, 60)); assert.doesNotMatch(t, /\b(?:an?|the) \{APT\}/i, is.id);
      for (const [k, w] of Object.entries(TITLE)) for (const m of t.matchAll(new RegExp('\\{' + k + '\\}', 'g'))) assert.ok(t.slice(0, m.index).endsWith(w + ' '), `${is.id}: ${w} {${k}}`);
    }
    assert.doesNotMatch(is.t, /\{/, is.id + ': a title stands in lists, where no Airport is known'); assert.ok(is.q.includes('{APT}'), is.id + ' says which Airport');
    const words = is.q.split(/\s+/).length; assert.ok(words >= 40 && words <= 150, `${is.id}: ${words} words`);
    for (const o of is.o) { assert.match(o.t, /^“/, is.id); assert.doesNotMatch(o.fx, /\.$/, is.id + ' the headline has no full stop'); assert.match(o.fx, /^(?:[a-z]|Gate|\{)/, is.id); if (/\{(FIN|INT|FOR|WRK|HEA|CUL|DEF)\}/.test(o.t)) minister++; }
  }
  assert.ok(minister / answers.length > 0.08 && minister / answers.length < 0.22, 'a minister gives about one answer in eight: ' + minister);
});

test('each has one answer that adds a gate, one that adds two and one that adds none, and nearly every answer costs something', () => {
  const HARM = ['crime', 'corrupt', 'tax'], first = new Set(); let free = 0;
  for (const is of ALL) { assert.deepEqual([...is.o].map(o => o.e.gate || 0).sort(), [0, 1, 2], is.id); first.add(is.o.map(o => o.e.gate || 0).join()); assert.equal(new Set(is.o.map(o => JSON.stringify(o.e))).size, 3, is.id); }
  assert.ok(first.size >= 4, 'not always in the same order');
  for (const { o, k } of answers) {
    let cost = false, n = 0; for (const f of Object.keys(o)) assert.ok(['t', 'e', 'fx'].includes(f), k + ' field ' + f);
    for (const [e, v] of Object.entries(o.e)) {
      n++;
      if (STATS.includes(e)) { assert.ok(Number.isInteger(v) && v && Math.abs(v) <= 3, `${k} ${e}:${v}`); if (HARM.includes(e) ? v > 0 : v < 0) cost = true; }
      else if (e === 'b') for (const [b, x] of Object.entries(v)) assert.ok(BUDGET.includes(b) && [1, 2].includes(x), `${k} b.${b}:${x}`);
      else if (e === 'stk') for (const [r, d] of Object.entries(v)) { assert.ok(RES.includes(r) && d && Math.abs(d) <= 2, `${k} stk.${r}:${d}`); if (d < 0) cost = true; }
      else if (e === 'inc') { assert.ok(RES.includes(v[0]) && v[1] && Math.abs(v[1]) <= 0.3 && v[2] >= 1 && v[2] <= 7, `${k} inc`); if (v[1] < 0) cost = true; }
      else assert.equal(e, 'gate', `${k}: effect ${e}`);
    }
    assert.ok(n >= 2, k + ' does two things'); if (!cost) free++; if (o.e.gate) assert.ok(cost, k + ': a gate is never free');
  }
  assert.ok(free / answers.length < 0.12, `${free} answers cost nothing`);
});

test('which Airport: one of the nation’s own, with room, the same all through an edict and not always the same', () => {
  const n = nation([city('Lyra', 7), city('Mora', 90), city('Nael', 400), city('Osk', 800, [])]), got = new Set();
  for (const is of ALL) { const L = new Set(texts(is).filter(t => t.includes('{APT}')).map(t => { const s = G.fill(t, n); assert.ok(!s.includes('{APT}')); return ['Lyra', 'Mora', 'Nael', 'Osk'].find(x => s.includes(x)); })); assert.equal(L.size, 1, is.id); for (const x of L) got.add(x); }
  assert.ok(got.size >= 2 && !got.has('Osk'), [...got].join());
  const full = nation([city('Lyra', 7, [port({ gx: 4 })]), city('Mora', 90), city('Nael', 400, [port({ gx: 4 })])]); for (const is of ALL) assert.equal(G.gatPort(full, is.id).c.id, 'Mora', 'the one with room');
  assert.equal(G.fill('{APT} and {N}', { name: 'Zed', capital: 'Old Town', cities: [] }), 'Old Town and Zed', 'the Airport is gone: the capital');
  /* the texts arrive after the game: an edict's own text is found once it is there */
  const is = ALL[0], was = is.q; is.q = 'Late: {APT}.'; assert.equal(G.fill('Late: {APT}.', n), `Late: ${G.gatPort(n, is.id).c.nm}.`); is.q = was;
});

test('an answer: the gates are on the building at once, no more than there is room for, and the result page names the same Airport', () => {
  const now = NOW, n = nation([city('Lyra', 7, [port({ tr: 2, ln: 'eng', ug: 3 })]), city('Mora', 90)]), is = ALL[0], opt = is.o.find(o => o.e.gate === 2), p = G.gatPort(n, is.id), b = p.c.b[0], t0 = p.q.t, want = G.fill(opt.fx, n);
  const word = G.gatWords(n, 2, is.id); assert.deepEqual(plain(word), [`two more gates at the Airport in ${p.c.nm} (${t0} → ${t0 + 2})`]); assert.match(G.gatWords(n, 1, is.id)[0], /^one more gate at the Airport in /);
  const notes = G.geoAfter(n, opt, { id: is.id }, now, { id: is.id }); assert.equal(b.gx, 2); assert.equal(G.airBld(p.c, now).x, 2); assert.equal(G.airGates(t0, 2), t0 + 2);
  assert.deepEqual(plain(notes), [['Before', 'as it was'], ['Airport', `Two more gates at the Airport in ${p.c.nm}. It has ${t0 + 2} now, so ${t0 + 2} routes can start there.`]]); assert.equal(G.fill(opt.fx, n), want);
  /* the last gate there is room for */
  const one = nation([city('Lyra', 7, [port({ gx: 3 })])]), o = ALL[1].o.find(o => o.e.gate === 2); assert.match(G.gatWords(one, 2, ALL[1].id)[0], /^one more gate .* \(4 → 5\)$/);
  assert.match(G.geoAfter(one, o, { id: ALL[1].id }, now, {})[1][1], /^One more gate at /); assert.equal(one.cities[0].b[0].gx, 4);
  assert.equal(G.geoAfter(one, o, { id: ALL[2].id }, now, {}).length, 1, 'full: nothing more'); assert.equal(one.cities[0].b[0].gx, 4); assert.match(G.gatWords(one, 1, ALL[2].id)[0], /no room/);
  /* the result page: its Airport is full now, and another has room */
  const two = nation([city('Lyra', 7, [port({ gx: 2 })])]), e = ALL[3], g = e.o.find(o => o.e.gate === 2); G.geoAfter(two, g, { id: e.id }, now, {}); two.cities.push(city('Mora', 90)); G.S.result = { id: e.id };
  assert.match(G.fill(g.fx, two), /Lyra/); G.S.result = null; assert.match(G.fill(g.fx, two), /Mora/);
  /* answers without a gate, a computer nation, and a nation that lost its Airport since the edict came */
  const q = nation([city('Lyra', 7)]); G.geoAfter(q, is.o.find(o => !o.e.gate), { id: is.id }, now, {}); G.geoAfter({ ...q, npc: true }, opt, { id: is.id }, now, {}); assert.equal(q.cities[0].b[0].gx, undefined);
  assert.equal(G.geoAfter(nation([city('Lyra', 7, [])]), opt, { id: is.id }, now, {}).length, 1); assert.match(G.gatWords(nation([city('Lyra', 7, [])]), 1, is.id)[0], /no Airport/);
});

test('the record keeps them: only on an Airport, whole numbers, at most the four of AIR_RULES.more; an upgrade or a retool takes none', () => {
  assert.equal(RULES.more, 4); const x = b => G.cxBldExtras(b, true).gx;
  assert.equal(x(port({ gx: 3 })), 3); assert.equal(x(port({ gx: 99 })), RULES.more, 'the 4 written there is AIR_RULES.more'); for (const bad of [0, -1, 1.5, '2', null, undefined]) assert.equal(x(port({ gx: bad })), undefined);
  assert.equal(x({ ...port({ gx: 2 }), k: 'harbour' }), undefined); assert.equal(x(port({ gx: 2, tr: 3, ln: 'hub', ug: 5 })), 2);
  const settle = source.match(/\nfunction tierSettle\([^\n]*/)[0]; for (const f of [settle, source.match(/\nfunction cxUgPut\([^\n]*/)[0]]) assert.doesNotMatch(f, /gx/, 'nothing there touches them');
});

test('the gates count on the map, on the Cities page and in the staff’s figures, and the answer card says so', () => {
  assert.ok(source.includes('gates:airGates(q.t,q.x),npc:'), 'airPorts'); assert.ok(source.includes('e.gate?gatWords(n,e.gate,id):[]'), 'jveOptLine'); assert.ok(source.includes('(jve|sys|ecn|wrd|aln|gwy|gat)-/.test(id)'));
  const row = c => ({ t: NOW, ...rowAir({ reg: 'meridian', cities: c }, NOW) }), a = row([city('Lyra', 7, [port({ gx: 3 })]), city('Mora', 90, [port({ tr: 2, ln: 'eng' })])]);
  assert.deepEqual(a.air.ap, [[7, 1, '', 3], [90, 2, 'eng']]); assert.deepEqual(airSummary([a], NOW).g, [0, 1 + 3 + 2]); assert.deepEqual(row([city('Lyra', 7, [port({ gx: 50 })])]).air.ap, [[7, 1, '', 4]]);
});

test('the texts leave the game file, and the docs know the list', () => {
  assert.match(read('scripts/split-content.mjs'), /'GAT_ISSUES'/); assert.match(read('docs/gate-edicts.md'), /GAT_ISSUES/); assert.match(read('docs/air-routes.md'), /gate-edicts\.md/);
});
