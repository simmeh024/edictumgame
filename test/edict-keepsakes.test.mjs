// Keepsakes: a hundred existing edicts whose every answer brings a small design for Customise (1 January 2027;
// docs/edict-keepsakes.md, game/parts/js/2027-01-10-edict-keepsakes.js).
// Run with: node --test test/edict-keepsakes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const source = gameSource();
const fn = name => { const i = source.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = source.indexOf('{', i);
  for (; k < source.length; k++) { if (source[k] === '{') d++; else if (source[k] === '}' && !--d) break; } return source.slice(i, k + 1); };
const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return source.slice(i, j + b.length); };
const J = x => JSON.parse(JSON.stringify(x));
const PART = cut('/* ───────── keepsakes: a hundred edicts', 'SAVE_BV});}catch(e){}');
const ISSUES_SRC = (() => { const i = source.indexOf('const ISSUES = ['), j = source.indexOf('\n];', i); assert.ok(i >= 0 && j > i); return source.slice(i, j + 3); })();
const UNLOCKS_SRC = (() => { const i = source.indexOf('const UNLOCKS='); let d = 0, k = source.indexOf('{', i); for (; k < source.length; k++) { if (source[k] === '{') d++; else if (source[k] === '}' && !--d) break; } return source.slice(i, k + 1) + ';'; })();

/* the part itself, over the game's own edicts, designs and the rule that grants them */
const clicks = [];
const ctx = vm.createContext({ console, document: { addEventListener: (k, f) => clicks.push(f), querySelector: () => null }, window: {} });
vm.runInContext(`
  ${ISSUES_SRC}
  const ISSUE_BY_ID=Object.fromEntries(ISSUES.map(x=>[x.id,x])),BEFORE=JSON.parse(JSON.stringify(ISSUES));
  const ID_BD=[];${UNLOCKS_SRC}
  const OLD_NAMES=Object.values(UNLOCKS).map(u=>u.n),OLD_IDS=Object.keys(UNLOCKS);
  const NORM_HOOKS=[],UNLOCK_SOURCES=[],PP_INK={},MAP_LAYERS=[],S={},SAVE_BV=0,OBS=false;let geoAfter=()=>[],czSeq=0;
  const esc=s=>String(s),cap1=s=>s[0].toUpperCase()+s.slice(1),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  ${fn('achTwin')}${fn('achUnlockWords')}
  let uxUnlockInfo=()=>({label:'old'}),czStampArt=()=>'old stamp',czPatSVG=()=>'old pattern',pnSVG=()=>'<svg>land</svg>',edictRecap=()=>'<i>recap</i>',resultView=()=>S.html;
  let on='',picked=null;const cz=n=>n.cz||{},czIsOn=u=>u===on,czTryK=()=>'x',czPick=(k,u)=>{picked=[k,u];on=u;};
  ${cut('/* designs that come with one answer to an edict', 'return notes;})(geoAfter);')}
  ${PART}
  function unlocksOf(n){const o=new Set();for(const s of UNLOCK_SOURCES)for(const id of s.earned(n)||[])o.add(id);return o;}
  function normalize(d){const n=JSON.parse(JSON.stringify(d));for(const h of NORM_HOOKS)h(n,d);return n;}
  this.G={ISSUES,ISSUE_BY_ID,BEFORE,UNLOCKS,OLD_NAMES,OLD_IDS,UNLOCK_SOURCES,KS,KS_OF,KS_ROWS,KS_ART,ksPath,S,MAP_LAYERS,geoAfter,unlocksOf,normalize,
    art:(u)=>({s:czStampArt(u),p:czPatSVG(u,1,1),n:pnSVG(u)}),recap:(n,x,f)=>edictRecap(n,x,f),result:()=>resultView(),words:u=>achUnlockWords(u),info:u=>uxUnlockInfo(u),picked:()=>picked};`, ctx);
const G = ctx.G, IDS = Object.keys(G.KS), ROWS = G.KS_ROWS.split('\n');

test('a hundred edicts that any nation can draw, and each of their three answers brings a piece of its own', () => {
  assert.equal(ROWS.length, 100); assert.equal(Object.keys(G.KS_OF).length, 100); assert.equal(IDS.length, 300);
  for (const [ed, ids] of Object.entries(G.KS_OF)) {
    const is = G.ISSUE_BY_ID[ed]; assert.ok(is, ed + ' is an edict');
    assert.equal(is.o.length, 3, ed); assert.equal(ids.length, 3, ed);
    for (const k of ['req', 'gate', 'chain', 'crisis']) assert.equal(is[k], undefined, `${ed} reaches every nation (${k})`);
    is.o.forEach((o, i) => { assert.deepEqual(J(o.e.ul), [ids[i]], ed + ' answer ' + (i + 1)); assert.equal(G.UNLOCKS[ids[i]].ed, ed); assert.equal(G.UNLOCKS[ids[i]].src, 'edict'); });
  }
});

test('nothing else about the edicts changes: not their words, their effects or their order', () => {
  const now = J(G.ISSUES); for (const is of now) if (G.KS_OF[is.id]) for (const o of is.o) delete o.e.ul;
  assert.deepEqual(now, J(G.BEFORE));
});

test('no piece has the id or the name of another, and the names are short', () => {
  const was = new Set(G.OLD_NAMES), ids = new Set(G.OLD_IDS), seen = new Set();
  for (const u of IDS) {
    const n = G.UNLOCKS[u].n; assert.ok(!ids.has(u), u); assert.ok(!was.has(n), n + ' is taken'); assert.ok(!seen.has(n), n + ' twice'); seen.add(n);
    assert.doesNotMatch(n, /['"<>{}]|undefined/, n); assert.ok(n.length <= 42, n);
    if (G.KS[u].k === 't') { assert.match(n, /^(the|of) [^ ]/, n); assert.ok(n.length <= 32, n); }
  }
});

test('the rows stay where they are: what nations hold hangs on their number', () => {
  /* new edicts go at the end; this is the order and the kinds of the first hundred, and it never changes */
  const key = ROWS.slice(0, 100).map(r => { const [ed, ...a] = r.split('|'); return ed + ':' + a.map(x => x[0]).join(''); }).join(',');
  assert.equal(createHash('sha256').update(key).digest('hex').slice(0, 16), '8bee11b00a8e88bd');
  assert.ok(G.KS['s-k1c'] && G.KS['s-k1c'].ed === 'pizza'); assert.ok(G.KS['t-k100b'] && G.KS['t-k100b'].ed === 'vg-lost-cassette');
});

test('each piece is drawn, flat and inside its square', () => {
  const used = new Set(), css = readFileSync(new URL('../game/parts/css/2027-01-10-edict-keepsakes.css', import.meta.url), 'utf8');
  for (const u of IDS) {
    const r = G.KS[u], a = G.art(u);
    if (r.k === 's') {
      assert.match(a.s, new RegExp(`^<span class="cz-enx cz-enx-ks ks-${r.ink} ks-${r.sh}">`)); assert.ok(a.s.includes(r.x) && a.s.includes(r.y));
      assert.ok(css.includes(`.cz-enx.ks-${r.ink}{`) && css.includes(`:root[data-theme="dark"] .cz-enx.ks-${r.ink}{`) && css.includes(`.cz-enx.ks-${r.sh}{`), u);
      assert.ok(r.x.length <= 18 && r.y.length <= 24, `${r.x} / ${r.y} fits on a stamp`);
    } else if (r.k === 'p') assert.ok(a.p.startsWith('<svg class="czp mini"') && a.p.includes(G.ksPath(r.art)), u);
    else if (r.k === 'n') { assert.ok(a.n.includes(G.ksPath(r.art)) && a.n.includes(r.col) && a.n.startsWith('<svg>land'), u); assert.match(r.col, /^#[0-9a-f]{6}$/); }
    if (r.art) used.add(r.art);
  }
  assert.deepEqual([...used].sort(), Object.keys(G.KS_ART).sort(), 'every drawing is used, and none is missing');
  for (const k of Object.keys(G.KS_ART)) { const d = G.ksPath(k); assert.match(d, /^M/, k); assert.doesNotMatch(d, /[OSN]|NaN|undefined/, k); }
  for (const u of ['s-stet', 'p-plain', 'pn-none']) assert.deepEqual(J(G.art(u)), { s: 'old stamp', p: 'old pattern', n: '<svg>land</svg>' }, 'the others stay as they were');
});

test('an answer grants its own piece and not the other two, once, and says so', () => {
  for (const ed of ['pizza', 'hats', 'balloon-commute', 'vg-lost-cassette']) G.KS_OF[ed].forEach((u, i) => {
    const n = { name: 'Testoria', answered: [] }, notes = J(G.geoAfter(n, G.ISSUE_BY_ID[ed].o[i], { id: ed }, Date.now()));
    assert.deepEqual(J(n.ppx), [u]); assert.equal(notes.length, 1);
    assert.match(notes[0][1], /^New for your nation: .+\. Choose it in Customise › (Epithet|Decrees|Banner|Map)\.$/);
    assert.equal(G.geoAfter(n, G.ISSUE_BY_ID[ed].o[i], { id: ed }, Date.now()).length, 0, 'no second note');
    const held = G.unlocksOf(n); for (const v of G.KS_OF[ed]) assert.equal(held.has(v), v === u);
  });
});

test('a nation that decided one of them lately has its piece at the next load; a veto brings none', () => {
  const n = G.normalize({ name: 'Testoria', ppx: [], answered: [{ id: 'pizza', o: 2, t: 1 }, { id: 'hats', o: -1, t: 2 }, { id: 'siesta', o: 0, t: 3 }] });
  assert.deepEqual(J(n.ppx).sort(), [G.KS_OF.pizza[2], G.KS_OF.siesta[0]].sort());
});

test('the edict says that every answer brings one, and never which', () => {
  const n = { name: 'Testoria', ppx: [] }, h = G.recap(n, { id: 'pizza' }, true);
  assert.match(h, /Every answer also brings a keepsake for Customise, each its own\.<\/span>/);
  for (const u of G.KS_OF.pizza) assert.ok(!h.includes(G.UNLOCKS[u].n));
  assert.match(G.recap({ name: 'T', ppx: [G.KS_OF.pizza[1]] }, { id: 'pizza' }, true), /You have one of the three\./);
  assert.match(G.recap({ name: 'T', ppx: [...G.KS_OF.pizza] }, { id: 'pizza' }, true), /You have all three keepsakes of this edict\./);
  assert.equal(G.recap(n, { id: 'pizza' }, false), '<i>recap</i>', 'not in the list of edicts');
  assert.equal(G.recap(n, { id: 'flag-camo' }, true), '<i>recap</i>', 'not on another edict');
});

test('the result shows the piece in place of the line about it, with Use it', () => {
  for (const u of IDS) {
    const r = G.KS[u], n = { name: 'Testoria', answered: [] }, geo = J(G.geoAfter(n, G.ISSUE_BY_ID[r.ed].o[r.o], { id: r.ed }, 1));
    G.S.nation = n; G.S.result = { id: r.ed, o: r.o, geo };
    G.S.html = `<article><p class="result-fx">law</p><div class="polchg">${geo.map(([k, t]) => `<span><b>${k}</b> · ${t}</span>`).join('')}</div><h2>Census</h2>`;
    const h = G.result(); assert.ok(h.includes('id="ks-got"') && h.includes(`data-ks="use" data-id="${u}"`) && h.includes('A keepsake of this decision'), u);
    assert.ok(!h.includes('New for your nation') && !h.includes('polchg'), u + ': said once');
  }
  const u = G.KS_OF.pizza[0]; G.S.nation = { name: 'Testoria', ppx: [u] }; G.S.result = { id: 'pizza', o: 0, geo: [['Zoo', 'A new animal.']] };
  G.S.html = '<p class="result-fx">law</p><div class="polchg"><span><b>Zoo</b> · A new animal.</span></div>';
  assert.match(G.result(), /A keepsake you already had/); assert.match(G.result(), /A new animal\./);
  clicks.at(-1)({ target: { closest: s => s === '[data-ks="use"]' ? { dataset: { id: u } } : null } });
  assert.deepEqual(J(G.picked()), ['x', u]); assert.match(G.result(), /In use/);
  G.S.result = { id: 'pizza', o: -1, geo: [] }; assert.ok(!G.result().includes('ks-got'), 'a veto shows none');
});

test('an older page is told to reload, and a locked piece leads to the edicts', () => {
  assert.ok(+/const SAVE_BV=(\d+);/.exec(source)[1] >= 15);
  assert.deepEqual(J(G.info('t-k1a')), { label: 'Go to your edicts', view: 'issues', target: '.vh' }); assert.deepEqual(J(G.info('t-other')), { label: 'old' });
  const src = G.UNLOCK_SOURCES.find(s => s.earned({ ppx: ['t-k1a'] }).includes('t-k1a')); assert.match(src.how('t-k1a'), /one answer to the edict “The Great Topping Schism”/);
});
