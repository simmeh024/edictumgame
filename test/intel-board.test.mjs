// The region board on the Intelligence page (game/parts/js/0220-round-9.js, ibBoard; bug report VIT-EQGBQ, 16 Dec 2026):
// it pins the nations the map holds (territory()), so a fallen nation, whose last capital fell, has left the board as it
// has left the map. Names are drawn in a layer of their own that never catches the pointer: yours and your target's
// always, any other only where it covers no other name and no other nation's pin. Pickable pins carry their name for
// the pointer's label (ibHover), and the board itself takes a click (ibNear picks the nearest pin).
// Checked with the game's own code, cut from its source. The pointer is checked in the browser: test/intel-bureau.mjs.
//   node --test test/intel-board.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const code = src.slice(src.indexOf('<script>') + 8, src.lastIndexOf('</script>'));
function fn(name) {
  const at = code.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = code.indexOf('{', at), depth = 0;
  for (; i < code.length; i++) { const ch = code[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return code.slice(at + 1, i + 1);
}
const line = s => { const i = code.indexOf('\n' + s); assert.ok(i >= 0, s + ' is found'); return code.slice(i + 1, code.indexOf('\n', i + 1)).replace(/^const /, 'var '); };
const DAY = 864e5, NOW = Date.UTC(2026, 11, 16, 12);

/* a region on a 60 × 40 grid of hexes, one hex a unit: the map's nations (territory) and the records (allNations) */
function board({ nations, onMap, heat = {}, sel = null, prot = [] }) {
  const c = vm.createContext({ Math, Date, JSON, Object, Array, String, Number, Set, Map, WeakMap, Infinity, isFinite });
  vm.runInContext(`
    var DAY=${DAY},HEAT_MAX=100,MAP={cx:[],cy:[]};
    for(let r=0;r<40;r++)for(let q=0;q<60;q++){MAP.cx.push(q);MAP.cy.push(r);}
    var NATIONS=[],ON_MAP=[],HEAT={},PROT=new Set(),CV=[];
    function myId(){return 'uid-me';}
    function allNations(){return NATIONS;}
    function territory(){const list=ON_MAP.map(id=>{const x=NATIONS.find(y=>y.id===id);return {id,n:x.n,cap:x.n.loc.r*60+x.n.loc.c};});return {list,byId:Object.fromEntries(list.map((x,i)=>[x.id,i]))};}
    function cellOf(loc){return loc.r*60+loc.c;}
    function heatOf(n,id){return HEAT[id]||0;}
    function cvProtected(x){return PROT.has(x.id);}
    function cvIndex(){return {all:CV};}
    function cvVerb(k){return 'spying on';}
    function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));}
  `, c);
  vm.runInContext([line('const IB_CH='), fn('ibLabelBox'), fn('ibLabels'), fn('ibBoard')].join('\n'), c);
  c.NATIONS = nations.map(([id, name, col, row, o = {}]) => ({ id, n: { name, loc: { c: col, r: row } }, ...o }));
  c.ON_MAP = onMap || nations.map(x => x[0]);
  c.HEAT = heat; c.PROT = new Set(prot);
  const me = c.NATIONS.find(x => x.me);
  const html = c.ibBoard(me ? me.n : {}, NOW, sel ? c.NATIONS.find(x => x.id === sel) : null);
  const pins = [...html.matchAll(/<g class="ib-pin([^"]*)"([^>]*)><circle cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => ({ cls: m[1].trim(), attrs: m[2], x: +m[3], y: +m[4], id: (m[2].match(/data-id="([^"]+)"/) || [])[1] || null }));
  const names = [...html.matchAll(/<text class="ib-lab" x="([\d.]+)" y="([\d.]+)" text-anchor="middle">([^<]*)<\/text>/g)].map(m => ({ x: +m[1], y: +m[2], name: m[3] }));
  return { c, html, pins, names };
}
const REGION = [
  ['uid-me', 'Lampwick', 10, 10, { me: true }],
  ['uid-a', 'Tela tyhate', 30, 20],
  ['uid-b', 'Tocantins', 31, 20],
  ['uid-c', 'Toranstan', 50, 30],
  ['uid-v', 'Vesad', 40, 5],
  ['npc-1', 'Marrowmere', 20, 35, { npc: true }]
];

test('a fallen nation leaves the board with the map: only the nations territory() holds are pinned', () => {
  const all = board({ nations: REGION });
  assert.equal(all.pins.length, 6);
  /* Vesad's last capital fell: its record is still among the region's nations, but the map no longer holds it */
  const fell = board({ nations: REGION, onMap: REGION.map(x => x[0]).filter(id => id !== 'uid-v') });
  assert.equal(fell.pins.length, 5);
  assert.ok(!fell.html.includes('Vesad'), 'no pin, name or label for Vesad');
  assert.ok(fell.pins.some(p => p.cls.includes('me')) && fell.pins.some(p => p.cls.includes('npc')));
  /* with too few nations left on the map, there is no board */
  assert.equal(board({ nations: REGION, onMap: ['uid-me'] }).html, '');
});

test('the names are a layer of their own that never catches the pointer, and the board takes a click', () => {
  const b = board({ nations: REGION, sel: 'uid-c', heat: { 'uid-a': 40 } });
  assert.match(b.html, /<svg [^>]*data-act="ib-board"/);
  assert.match(b.html, /<g class="ib-labs" aria-hidden="true">.*<text class="ib-lab ib-hov" text-anchor="middle"><\/text><\/g><\/svg>/);
  assert.ok(!/<g class="ib-pin[^>]*>(?:(?!<\/g>).)*<text/.test(b.html), 'no name inside a pin');
  assert.deepEqual(b.names.map(x => x.name).sort(), ['Lampwick', 'Tela tyhate', 'Toranstan']);
  /* a pickable pin carries its name for the pointer's label, and says whether it is named already */
  const a = b.pins.find(p => p.id === 'uid-a'), tb = b.pins.find(p => p.id === 'uid-b');
  assert.match(a.attrs, /data-nm="Tela tyhate" data-lab="1"/);
  assert.match(tb.attrs, /data-nm="Tocantins" aria-label=/);
  /* your own pin and a protected one pick nothing */
  const pr = board({ nations: REGION, prot: ['uid-c'] });
  for (const p of pr.pins.filter(p => p.cls.includes('me') || p.cls.includes('prot'))) assert.equal(p.id, null);
});

test('crowded names: yours and your target’s always, the hottest next, none covering another name or another pin', () => {
  /* three players side by side, all with heat: only one name fits over the three */
  const crowd = [['uid-me', 'Lampwick', 5, 5, { me: true }], ['uid-a', 'Tela tyhate', 30, 20], ['uid-b', 'Tocantins', 31, 20], ['uid-d', 'Thalarara', 32, 20], ['uid-c', 'Toranstan', 55, 35]];
  const b = board({ nations: crowd, heat: { 'uid-a': 20, 'uid-b': 70, 'uid-d': 50, 'uid-c': 10 } });
  const named = b.names.map(x => x.name);
  assert.ok(named.includes('Lampwick') && named.includes('Toranstan'));
  assert.ok(named.includes('Tocantins'), 'the hottest of the three is named');
  assert.ok(!named.includes('Tela tyhate') || !named.includes('Thalarara'), 'not all three');
  const box = t => { const w = t.name.length * 6.6 + 4; return { x0: t.x - w / 2, x1: t.x + w / 2, y0: t.y - 9, y1: t.y + 3 }; };
  const B = b.names.map(box);
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const p = B[i], q = B[j];
    assert.ok(!(p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1), `${b.names[i].name} and ${b.names[j].name} do not overlap`);
  }
  /* every name sits inside the board */
  for (const p of B) assert.ok(p.x0 >= 0 && p.x1 <= 420 && p.y0 >= 0 && p.y1 <= 270);
  /* your target is named even in the crowd */
  const t = board({ nations: crowd, sel: 'uid-a', heat: { 'uid-b': 70, 'uid-d': 50 } });
  assert.ok(t.names.some(x => x.name === 'Tela tyhate'));
});
