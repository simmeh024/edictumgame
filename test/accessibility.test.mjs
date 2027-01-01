// Settings › Accessibility (13 December 2026): a tab of its own after Display, with quick set-ups, a sample, what the
// device asks for, text size 90–150% with a smallest size, reading fonts, contrast Automatic/Standard/More/Maximum,
// colour-blind colours, map borders and names, motion Automatic/Full/Reduced/None, no flashing, button sizes, a
// screen reader mode, a reading ruler, Help › Accessibility and a barrier reported to the bug desk; the list of tabs
// scrolls on a short wide screen. These checks run the tab's own choices, migration, contrast sums and counting, and
// keep its pieces wired where the game asks for them; test/settings-e2e.mjs clicks them in the game.
// Run with: node --test test/accessibility.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { nationRow, axTags } from '../functions/stats.js';

const game = gameSource();
const has = (s, why) => assert.ok(game.includes(s), why || s);
const PART = readFileSync(new URL('../game/parts/js/2026-12-13-accessibility.js', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../game/parts/css/2026-12-13-accessibility.css', import.meta.url), 'utf8');
const cut = (a, b) => { const i = PART.indexOf(a); assert.ok(i >= 0, a); const j = PART.indexOf(b, i); assert.ok(j > i, b); return PART.slice(i, j); };
function fn(name) {
  const start = PART.indexOf('function ' + name + '('); assert.ok(start >= 0, name);
  let i = PART.indexOf('{', start), depth = 0;
  for (; i < PART.length; i++) { if (PART[i] === '{') depth++; else if (PART[i] === '}' && --depth === 0) break; }
  return PART.slice(start, i + 1);
}
/* the choices and their reading, in a box of their own */
function box(stored, disp) {
  const ls = { 'statehood.access': stored == null ? null : JSON.stringify(stored) };
  const ctx = { CZ: { disp: { size: 'n', rm: 0, ...(disp || {}) } }, sgJSON: k => { try { return JSON.parse(ls[k] || '{}') || {}; } catch (e) { return {}; } },
    sgLS: (k, v) => { ls[k] = v; }, window: {}, ls };
  vm.runInNewContext(cut('const AX_DEF=', '/* the map\'s nation colours') + cut('var AX=axLoad()', '/* ── what the device asks') + fn('axTags') +
    'const axMM=()=>false;' + fn('axDev') + fn('axCt') + fn('axMo'), ctx);
  return ctx;
}

test('the tab sits after Display in Look and feel, with Reset, and Display gives up text size, motion and the old card', () => {
  has("['look','Look and feel',['display','access','numbers','sound','nav']]", 'in Look and feel, after Display');
  has("SG_TABS.splice((i=>i<0?SG_TABS.length:i+1)(SG_TABS.findIndex(t=>t[0]==='display')),0,['access','Accessibility']);");
  has("SG_RESET.add('access');");
  has(`czDispRows=(f=>function(){return f.apply(this,arguments).replace(/<div class="cz-drow"><span class="cz-dl" id="cz-l-(?:sz|rm)">[\\s\\S]*?<\\/div><\\/div>/g,'');})(czDispRows);`);
  has("sgAccessCard=()=>'';");
  has("${czSeg('Text size','cz-l-sz',[['n','Normal'],['l','Large']],dd.size,'cz-disp','size')}", 'Display still draws the rows the tab takes away');
  has("${czSeg('Motion','cz-l-rm',[['0','Full'],['1','Reduced']],String(dd.rm),'cz-disp','rm')}");
  const seg = game.slice(game.indexOf('function czSeg('), game.indexOf('\n}\n', game.indexOf('function czSeg(')) + 3), ctx = {};
  vm.runInNewContext(seg + `rows=czSeg('Theme','cz-l-th',[['a','A']],'a','cz-disp','th')+czSeg('Text size','cz-l-sz',[['n','Normal'],['l','Large']],'n','cz-disp','size')+czSeg('Density','cz-l-dn',[['n','N']],'n','cz-disp','dens')+czSeg('Motion','cz-l-rm',[['0','Full'],['1','Reduced']],'0','cz-disp','rm');`, ctx);
  const left = ctx.rows.replace(/<div class="cz-drow"><span class="cz-dl" id="cz-l-(?:sz|rm)">[\s\S]*?<\/div><\/div>/g, '');
  assert.ok(left.includes('id="cz-l-th"') && left.includes('id="cz-l-dn"') && !left.includes('cz-l-sz') && !left.includes('cz-l-rm'), 'exactly those two rows go');
  assert.ok(CSS.includes('.sg[data-tab="access"] #sg-p-access{display:block}'), 'the pane shows on its tab');
  for (const id of ['set-ax-quick', 'set-ax-preview', 'set-ax-device', 'set-ax-text', 'set-access', 'set-ax-map', 'set-ax-motion', 'set-ax-touch', 'set-ax-sr', 'set-ax-help'])
    assert.ok(PART.includes(`id="${id}"`), id);
  has("if(/^(set-access|set-ax-|ax-|set-gloss)/.test(s))return 'access';", 'a jump to one of its cards opens the tab');
});

test('the side list of Settings scrolls on its own on a short wide screen, under the search, and keeps its place', () => {
  assert.match(CSS, /@media \(min-width:1180px\)\{\n {2}\.sg-side\{max-height:calc\(100vh - 48px\);max-height:calc\(100dvh - 48px\)\}\n {2}\.sg-side \.sg-rail\{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;/);
  has('function axRailShow(){', 'it shows the open tab');
  has("sgShow=(f=>function(){const r=f.apply(this,arguments);try{axRailShow();}catch(e){}return r;})(sgShow);");
  has("try{if(S.view==='settings')axRailShow();}catch(e){}", 'and keeps its place when the page is drawn again');
});

test('a first visit starts as it was; the switches from before the tab are carried over once', () => {
  const fresh = box(null);
  assert.deepEqual({ ...fresh.AX }, { ct: 'auto', ts: 100, min: 0, fn: 'std', hp: 0, rmy: 0, rl: 0, fo: 0, cb: 'off', mb: 0, ml: 0, mn: 0, mf: 0, mo: 'auto', nf: 0, bt: 'n', sr: 0 });
  const old = box({ hc: 1, big: 1, cb: 1 }, { size: 'l', rm: 1 });
  assert.equal(old.AX.ct, 'more', 'high contrast is More');
  assert.equal(old.AX.bt, 'b', 'big buttons are Bigger');
  assert.equal(old.AX.cb, 'deu', 'the colour-blind map is green-weak, the commonest');
  assert.equal(old.AX.ts, 115, "Display's Large text is 115%");
  assert.equal(old.AX.mo, 'red', "Display's reduced motion is Reduced");
  const v2 = box({ v: 2, ct: 'max', ts: 150, cb: 'tri', mo: 'none', bt: 'h', sr: 1, fn: 'lex', ts2: 9, min: 13, nf: 'yes' });
  assert.equal(v2.AX.ct, 'max'); assert.equal(v2.AX.ts, 150); assert.equal(v2.AX.cb, 'tri'); assert.equal(v2.AX.mo, 'none'); assert.equal(v2.AX.bt, 'h'); assert.equal(v2.AX.sr, 1); assert.equal(v2.AX.fn, 'lex');
  assert.equal(v2.AX.min, 0, 'a size not offered is not taken'); assert.equal(v2.AX.nf, 0, 'a switch is 0 or 1');
  v2.axSave(); const saved = JSON.parse(v2.ls['statehood.access']);
  assert.equal(saved.v, 2); assert.equal(saved.cb, 'tri', 'saved as chosen, not as the old on/off');
});

test('Automatic follows the device: more contrast and less motion when it asks', () => {
  const c = box(null);
  assert.equal(c.axCt({ ct: false }), 'std'); assert.equal(c.axCt({ ct: true }), 'more');
  assert.equal(c.axMo({ rm: false }), 'full'); assert.equal(c.axMo({ rm: true }), 'red');
  c.AX.ct = 'max'; c.AX.mo = 'none';
  assert.equal(c.axCt({ ct: false }), 'max', 'a choice is kept whatever the device says'); assert.equal(c.axMo({ rm: false }), 'none');
  has("axMM('(prefers-reduced-motion)')", 'the bare feature: the game answers "reduce" itself once Reduced is chosen');
  has("axMM('(prefers-contrast: more)')"); has("axMM('(forced-colors: active)')");
});

test('More and Maximum lift faint colours to 4.5:1 and 7:1 against the page, towards black or white', () => {
  const ctx = {}; vm.runInNewContext(fn('axRGB') + fn('axLum') + fn('axRatio') + fn('axFix'), ctx);
  const paper = ctx.axRGB('#f5f0e6'), dark = ctx.axRGB('#14171c');
  for (const [c, bg, need] of [['#c9a227', paper, 4.5], ['#c9a227', paper, 7], ['#2f6f9f', dark, 4.5], ['#2f6f9f', dark, 7], ['#e07a5f', paper, 4.5]]) {
    const x = ctx.axFix(ctx.axRGB(c), [bg], need);
    assert.ok(ctx.axRatio(x, bg) >= need, `${c} reaches ${need}:1`);
  }
  const ok = ctx.axRGB('#1a1a1a'); assert.equal(ctx.axFix(ok, [paper], 4.5), ok, 'a colour already clear is left alone');
  assert.equal(Math.round(ctx.axRatio([0, 0, 0], [255, 255, 255])), 21);
});

test('the text size scales every px and rem font size and the size in a font shorthand, and puts each back', () => {
  const st = (p, v) => { const o = { [p]: v }; return { getPropertyValue: k => o[k] || '', getPropertyPriority: () => '', setProperty: (k, v) => { o[k] = v; }, o }; };
  const a = st('font-size', '11px'), b = st('font-size', '.875rem'), c = st('font', '600 10px/14px var(--f-body)'), d = st('font-size', '1.2em');
  const ctx = { AX: { ts: 150, min: 0 }, document: { styleSheets: [{ cssRules: [{ type: 1, style: a }, { type: 4, cssRules: [{ type: 1, style: b }, { type: 1, style: c }] }, { type: 1, style: d }, { type: 5, style: st('font-size', '20px') }] }] } };
  vm.runInNewContext('const AXF={list:[],seen:new WeakSet(),on:false};' + fn('axFontList') + fn('axScale'), ctx);
  ctx.axScale();
  assert.equal(a.o['font-size'], '16.5px'); assert.equal(b.o['font-size'], '21px'); assert.equal(c.o.font, '600 15px/21px var(--f-body)');
  assert.equal(d.o['font-size'], '1.2em', 'em follows its parent and is left alone');
  ctx.AX.ts = 100; ctx.AX.min = 12; ctx.axScale();
  assert.equal(a.o['font-size'], '12px', 'the smallest text raised'); assert.equal(b.o['font-size'], '14px', 'larger text kept');
  ctx.AX.min = 0; ctx.axScale();
  assert.equal(a.o['font-size'], '11px'); assert.equal(b.o['font-size'], '.875rem', 'back as written'); assert.equal(c.o.font, '600 10px/14px var(--f-body)');
  const e = st('font-size', '10px'); ctx.document.styleSheets.push({ cssRules: [{ type: 1, style: e }] }); ctx.AX.ts = 130; ctx.axScale();
  assert.equal(e.o['font-size'], '13px', 'a sheet added later is scaled too'); assert.equal(a.o['font-size'], '14.3px', 'and the first ones are not read twice');
  ctx.AX.ts = 100; ctx.axScale(); assert.equal(a.o['font-size'], '11px'); assert.equal(e.o['font-size'], '10px');
});

test('the map: thicker borders, bigger and more names, a flat map, no flashing and still marks, all through guards', () => {
  for (const s of ["(typeof axMapB==='function'?axMapB():1)", "(typeof axMapL==='function'?axMapL():1)", "(typeof axMapMore==='function'&&axMapMore())", "(typeof axMapFlat==='function'&&axMapFlat())", "(typeof axNoFlash==='function'&&axNoFlash())"])
    assert.ok(game.split(s).length > 2, s + ' is asked by the map and the effects');
  has("if(rm||(typeof axNoFlash==='function'&&axNoFlash())){if(u>1.2||(typeof axStill==='function'&&axStill()))return false;", 'a conquest flashes no more, and under None leaves no mark');
  has('ge.lineWidth=1.4*axB/s;', 'the land picture zoomed out draws thicker borders');
  has('peaks:!draft&&!axFlat}', 'a flat map has no relief'); has('if(f.peaks){rlfFacets(', 'and its ground asks for that');
  has('function axMapRedraw(colours){', 'a change draws the maps again');
  const c = box({ v: 2, mb: 1, ml: 1, mn: 1, mf: 1, nf: 1, mo: 'none' }), ctx = { AX: c.AX, AXE: { mo: 'none' } };
  vm.runInNewContext(fn('axMapB') + fn('axMapL') + fn('axMapMore') + fn('axMapFlat') + fn('axNoFlash') + fn('axStill'), ctx);
  assert.equal(ctx.axMapB(), 2.2); assert.equal(ctx.axMapL(), 1.3); assert.ok(ctx.axMapMore() && ctx.axMapFlat() && ctx.axNoFlash() && ctx.axStill());
});

test('quick set-ups turn several on at once, and off again with a second press', () => {
  const c = box(null);
  vm.runInNewContext(fn('axPreVals') + 'var axPreOn=k=>{const o=axPreVals(k);return Object.keys(o).every(x=>AX[x]===o[x]);};', c);
  const read = c.axPreVals('read'); assert.ok(read.ts >= 130 && read.fn === 'atk' && read.ct === 'more' && read.hp && read.rmy);
  assert.deepEqual({ ...c.axPreVals('calm') }, { mo: 'none', nf: 1 });
  assert.equal(c.axPreVals('tap').bt, 'h'); assert.equal(c.axPreVals('cb').cb, 'deu'); assert.equal(c.axPreVals('sr').sr, 1);
  Object.assign(c.AX, c.axPreVals('calm')); assert.ok(c.axPreOn('calm'));
  c.AX.ts = 150; assert.equal(c.axPreVals('read').ts, 150, 'a larger size already chosen is kept');
  has('if(on)for(const x of Object.keys(o))o[x]=AX_DEF[x];', 'pressed again, its settings go back');
});

test('screen reader mode quiets the live regions, reads each page out and lists the map', () => {
  has(`.replace(/(<aside class="board" id="board") aria-live="polite"/,'$1 aria-live="off"')`);
  assert.match(game, /<aside class="board" id="board" aria-live="polite"/, 'the census still says polite where the tab looks for it');
  has("go=(f=>function(v){const was=S.view,r=f.apply(this,arguments);if(AX&&AX.sr&&S.view!==was)AXS.say=S.view;return r;})(go);", 'a new page is noted');
  has("if(AXS.say){const v=AXS.say;AXS.say='';if(v===S.view&&AX.sr)setTimeout(axSayPage,0);}", 'and read out once it is drawn');
  has("if(!rows.length)return '';", 'a nation with no capital here still gets the list, largest first');
  has('<details class="ax-maplist" id="ax-maplist"><summary>The map as a list</summary>');
});

test('motion: no smooth scrolling under Reduced, still GIFs under None, what only the device setting un-hid shows', () => {
  has("const fix=o=>o&&typeof o==='object'&&o.behavior==='smooth'&&axCalm()?{...o,behavior:'auto'}:o;");
  has("gifShowMode=(f=>function(){const m=f.apply(this,arguments);return m==='play'&&axStill()?'still':m;})(gifShowMode);");
  assert.ok(CSS.includes(':root[data-motion="reduce"] :is(.gc-ev,.gc-f,.gc-sum,.gc-day,.g4-cnv){opacity:1;transform:none}'));
  assert.ok(CSS.includes(':root[data-noflash] :is(.m50-cf,.al-confetti,.toast-cf){display:none}'));
});

test('the reading fonts are bundled, and a browser fetches one only for a player who picks it', () => {
  const build = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
  assert.match(build, /\('@fontsource-variable\/atkinson-hyperlegible-next', \['wght\.css', 'wght-italic\.css'\], 'Atkinson Hyperlegible Next'\)/);
  assert.match(build, /\('@fontsource-variable\/lexend', \['wght\.css'\], 'Lexend'\)/);
  assert.ok(CSS.includes(':root[data-font="atk"]{--f-body:"Atkinson Hyperlegible Next"'));
  assert.ok(CSS.includes(':root[data-font="lex"]{--f-body:"Lexend"'));
});

test('a barrier goes to the bug desk marked Accessibility; Help has a page of its own', () => {
  has("BG.f={ti:'Accessibility: ',x:'What I was trying to do:\\n\\nWhat got in the way:\\n\\nWhat I use (a screen reader, zoom, the keyboard, a phone…):\\n',where:'access',often:'always',wset:true}");
  assert.ok('access'.length <= 40, 'where fits the rules');
  has(`<option value="access"\${cur==='access'?' selected':''}>Accessibility (something in the way)</option>`);
  has("navLabel=(f=>function(v){return v==='access'?'Accessibility':f.apply(this,arguments);})(navLabel);", 'the bug desk names the place');
  has("HELP_EXT.push({k:'access',t:'Accessibility',");
  has("HELP_SUM.access=");
});

test('counted for the admins only with visit statistics allowed, never one by one', () => {
  const c = box({ v: 2, ct: 'max', ts: 130, sr: 1, mf: 1 });
  assert.deepEqual([...c.axTags()], ['ct:max', 'ts:130', 'mf', 'sr']);
  has("let ok=false;try{ok=localStorage.getItem('edictum.analytics')==='y';}catch(e){}");
  has("const m=clone(n);if(code)m.ax=code;else delete m.ax;", 'and taken away again without');
  assert.match(readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), /NX_KEYS\.ax = 1;/, 'on the private half');
  assert.deepEqual(axTags({ ax: 'ct:max ts:130 sr <b> mf' }), ['ct:max', 'ts:130', 'sr', 'mf'], 'only tags that look like tags');
  assert.deepEqual(axTags({ ax: 7 }), []); assert.deepEqual(axTags({}), []);
  const now = Date.now(), row = nationRow('n1', { j: JSON.stringify({ name: 'Ada', last: now }) }, { j: JSON.stringify({ ax: 'ct:more sr' }) }, now);
  if (row) assert.deepEqual(row.ax, ['ct:more', 'sr'], 'read from the private half');
  has("${typeof stAccess==='function'?stAccess(d,sec):''}", 'the admin Statistics page draws them');
});

test('French for the tab and the search finds it', () => {
  for (const k of ['Quick set-ups', 'Text size', 'Reading ruler', 'Screen reader mode', 'Report a barrier', 'No flashing']) assert.ok(PART.includes(`'${k}':'`), k);
  for (const v of ['focus:set-ax-quick', 'focus:set-ax-text', 'focus:set-ax-motion', 'focus:set-ax-touch', 'focus:set-ax-map', 'focus:set-ax-sr', 'focus:set-ax-help']) assert.ok(PART.includes(`v:'${v}'`), v);
});
