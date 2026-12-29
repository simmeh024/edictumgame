// The colours an edict asks for (docs/edict-colours.md): every question can be drawn and answered, its outcome names what was
// chosen, a colour of a player's own gets the nearest name, and a decision keeps its colours.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGame } from './lib-game-code.mjs';

const G = loadGame(), run = G.run, js = s => JSON.parse(run(`JSON.stringify(${s})`));
const W = {}; new Function('window', fs.readFileSync(new URL('../game/lazy/edcart.js', import.meta.url), 'utf8'))(W);
const { pic: PIC, kit: KIT } = W.EdictumLazy.edcart({}), PAL = js('EDC_PAL');
const Q = js("ISSUES.flatMap(is=>is.o.map((o,i)=>o.hue?{id:is.id,i,n:is.o.filter(x=>x.hue).length,t:o.t,fx:o.fx,u:Object.assign({},o.hue,{fn:typeof o.hue.d==='function'})}:null).filter(Boolean))");
const NAT = "{name:'Norvheim',demonym:'Norvheimer',currency:'crown',leader:'President',capital:'Port Test',animal:'otter',flag:{c:['#123456','#FEDCBA','#FFFFFF']},npc:true}";

test('every question has a drawing, colours to begin with and an outcome that names them', () => {
  assert.ok(Q.length >= 33, `${Q.length} motions ask for a colour`);
  for (const { id, i, t, fx, u } of Q) {
    const at = `${id} ${i + 1}`, two = Array.isArray(u.q);
    assert.ok(u.pt ? ['plain', 'hoops', 'stripes', 'halves', 'sash'].every(k => KIT[k] && !KIT[k].includes('STRIPES')) : PIC[u.pic], `${at}: the drawing ${u.pic}`);
    if (two) { assert.equal(u.q.length, 2, at); assert.ok(u.ask, `${at}: two colours have a question over them`); } else assert.match(u.q, /^[A-Z].*\?$/, at);
    assert.ok(u.fn || (u.d || []).every(k => PAL[k]) && (u.d || []).length <= (two ? 2 : 1), `${at}: what is chosen at first`);
    assert.ok((u.s || []).every(k => PAL[k]) && (!u.s || u.s.includes(u.d[0])), `${at}: its own swatches`);
    if (/^nu-/.test(id)) continue; // the shirt is drawn, not told (docs/nobody-united.md)
    assert.equal((fx.match(/\{HUE\}/g) || []).length, 1, `${at}: ${fx}`); assert.equal((fx.match(/\{HUE2\}/g) || []).length, two ? 1 : 0, `${at}: ${fx}`);
    assert.doesNotMatch(t, /\{HUE/, `${at}: the words are read before anything is chosen`);
    const said = run(`fill(ISSUE_BY_ID['${id}'].o[${i}].fx,${NAT},{hu:['${PAL.corn[1]}','${PAL.duck[1]}']})`);
    assert.ok(said.includes('cornflower blue') && (!two || said.includes('duck-egg blue')) && !/\{HUE/.test(said) && said.length <= 236, `${at}: ${said}`);
  }
});
test('no outcome has {HUE} without a question', () => {
  assert.deepEqual(js("ISSUES.flatMap(is=>is.o.filter(o=>/\\{HUE/.test(o.fx+(o.g?o.g.fx:'')+o.t)&&!o.hue).map(()=>is.id))"), []);
});
test('every drawing is used, and drawn in the colours that were chosen', () => {
  const used = new Set(Q.map(x => x.u.pic));
  for (const [k, g] of Object.entries(PIC)) { assert.ok(used.has(k), `${k} is used`); assert.match(g, /class="(a|lna)"/, `${k} shows the first colour`); assert.match(g, /class="(as|las|ah|shd|lgt)"/, `${k} has light or shade`); assert.doesNotMatch(g, /NaN|undefined|STRIPES/, k); }
  for (const { id, u } of Q) if (Array.isArray(u.q) && PIC[u.pic]) assert.match(PIC[u.pic], /class="(b|lnb)"/, `${id}: ${u.pic} shows the second colour`);
});
test('no class of a drawing means something else on the page', () => {
  const dir = new URL('../game/parts/css/', import.meta.url), cls = new Set([...Object.values(PIC), ...Object.values(KIT)].join('').match(/class="[^"]+"/g).map(x => x.slice(7, -1))), own = fs.readFileSync(new URL('2026-12-31-edict-colours.css', dir), 'utf8'), bad = [];
  for (const f of fs.readdirSync(dir)) if (f !== '2026-12-31-edict-colours.css') for (const m of fs.readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)) for (const s of m[1].split(',')) { const k = /^\.([\w-]+)(?::[\w-]+)?$/.exec(s.trim()); if (k && cls.has(k[1]) && k[1] !== 'b') bad.push(`${f}: .${k[1]}`); }
  assert.deepEqual(bad, []); // .b: only the round ends of a line, in the admin portal's look
  for (const k of cls) assert.ok(own.includes('.' + k), `.${k} has a style`);
});
test('a colour has a name of its own, or the nearest', () => {
  assert.equal(new Set(Object.values(PAL).map(x => x[0])).size, Object.keys(PAL).length); assert.equal(new Set(Object.values(PAL).map(x => x[1])).size, Object.keys(PAL).length);
  for (const [w, c] of Object.values(PAL)) { assert.match(c, /^#[0-9A-F]{6}$/); assert.equal(run(`edcName('${c.toLowerCase()}')`), w); }
  for (const [c, re] of [['#ff0000', /red/], ['#00ff00', /green/], ['#0000ff', /blue/], ['#ffff00', /yellow/], ['#ff00ff', /magenta/], ['#ff8800', /orange/], ['#808080', /grey/], ['#ffffff', /white/], ['#000000', /black/], ['#30303a', /grey|black/], ['#00ffff', /blue|turquoise/], ['#12805f', /green/], ['#a050f0', /violet|purple/], ['#7b4a2a', /brown|rust/]])
    assert.match(run(`edcName('${c}')`), re, c);
  assert.equal(run("edcName('red;x')"), ''); assert.equal(run('edcName(null)'), '');
});
test('a colour takes the right article, and a computer nation decides its own', () => {
  const f = (t, hu) => run(`fill('${t}',${NAT},${hu ? JSON.stringify({ hu }) : 'null'})`);
  assert.equal(f('a {HUE} fish on a {HUE2} field', [PAL.apricot[1], PAL.sky[1]]), 'an apricot fish on a sky blue field');
  const a = f('{HUE} and {HUE2}'), [x, y] = a.split(' and '); assert.equal(a, f('{HUE} and {HUE2}'), 'the same every time'); assert.notEqual(x, y); assert.ok(Object.values(PAL).some(p => p[0] === x) && Object.values(PAL).some(p => p[0] === y), a);
  assert.equal(f('{HUE}', ['"><b>']), x, 'what is no colour is not used');
});
test('a decision keeps its colours, and only colours', () => {
  const src = fs.readFileSync(new URL('../game/parts/js/0410-state-storage.js', import.meta.url), 'utf8'), m = /if\(Array\.isArray\(a\.k\)\)\{.*?r\.k=k;\}/.exec(src);
  assert.ok(m); const keep = k => new Function('a', 'safeColor', `const r={};${m[0]}return r.k;`)({ k }, (c, d) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c.toUpperCase() : d);
  assert.deepEqual(keep(['#aabbcc', '#112233', '#445566']), ['#AABBCC', '#112233']); assert.equal(keep(['url(x)']), undefined); assert.equal(keep('#aabbcc'), undefined);
});
