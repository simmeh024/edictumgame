// Portraits of state, round two (31 December 2026: game/parts/js/2027-01-04-portraits-two.js, game/lazy/ptlook.js and
// ptedit.js): the twenty free pieces, two in each of the Shop's packs, the look's new keys and their cleaning, the years in
// office, medals, outfits, the Office's pictures and what a banknote keeps. test/portraits.mjs drives the editor.
// Run with: node --test test/portraits-two.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source = gameSource(), file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), plain = v => JSON.parse(JSON.stringify(v));
const own = file('game/parts/js/2027-01-04-portraits-two.js'), look = file('game/lazy/ptlook.js'), edit = file('game/lazy/ptedit.js'), CAT = JSON.parse(file('functions/shop-catalogue.json')).products;
/* a table written across lines: from its name to the end of its brackets */
const lit = (src, name) => { const a = src.indexOf(`const ${name}=`) + `const ${name}=`.length; assert.ok(a > name.length + 7, name); let d = 0, i = a; for (; i < src.length; i++) { if ('{['.includes(src[i])) d++; else if ('}]'.includes(src[i]) && !--d) break; } return plain(vm.runInNewContext('(' + src.slice(a, i + 1) + ')')); };
const AT = lit(own, 'PT2A'), N = lit(own, 'PT2_N'), SHOP = lit(own, 'PT2_SHOP');

/* the wraps on their own, over a stand-in for the game they wrap */
function game(extra) {
  const ctx = vm.createContext(Object.assign({ console, Map, Set, Date, JSON, Math }, extra)), names = 'h e w d x n c b f g s'.split(' ');
  ctx.src = own;
  vm.runInContext(`
    var S={nation:null},PT={},LZ={ld:{}},LZ_API={},CZ={},UNLOCKS={},UNLOCK_SOURCES=[],NORM_HOOKS=[],PF_KEYS=['fin','def'],DAY=86400000,AGE_MS=2*DAY,PT_BUSTS=new Map(),ptSeq=0,OFC_INKS={navy:'#1',gold:'#2'},OFC_LD={ink:{}},PT_SHOP_BY={},PT_SHOP={},PT_HAT_S=Array(50).fill(1);
    var at=${JSON.stringify(AT)},PT_ROWS=['h','w','d','x','s','n','c','b','e','g','f'].map(k=>[k,k,Array.from({length:at[k]||5},(_,i)=>k+i)]),PT_ROW_BY=Object.fromEntries(PT_ROWS.map(r=>[r[0],r])),PT_SKIN=Array(at.s).fill(['#a','#b']),PT_RING_N=Array.from({length:at.r},(_,i)=>'ring '+i);
    var PT_INKS=['gold','claret','navy','forest','violet','slate','copper','vermilion','rose','saffron','olive','turquoise','cobalt','indigo','sepia','irongall'].map(k=>[k,k,'#123456']);
    var clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),esc=s=>String(s),lzMod=()=>null,ptGolds=n=>n.gold||0,tallyOf=(n,k)=>(n.tly||{})[k]||0,ptTermStart=n=>n.lt||0,ptHookAdd=()=>{},ptM=()=>'',cvMed=o=>JSON.stringify(o);
    var ptLookNorm=v=>{if(!v||typeof v!=='object')return null;const o={};for(const [k,,L] of PT_ROWS)if(Number.isInteger(v[k])&&v[k]>=0&&v[k]<L.length&&(v[k]||k==='h'||k==='d'))o[k]=v[k];return Object.keys(o).length?o:null;},ptPrint=l=>l,ptHairNew=()=>'',ptBust=(s,l)=>l,ptBody=o=>({body:''}),ptMedHTML=o=>o,ptLead=(n,o)=>({look:(n.rpt||{}).l||{},...o}),ptMin=(n,pf,m)=>({}),ptSnap=n=>({}),ptSnapNorm=p=>p&&({}),unlockTarget=id=>PT_SHOP_BY[id]?{sec:'r'}:null,ptOffered=(n,p)=>!(n.hide||[]).includes(p),czShow=id=>"tile "+id,unlockShow=id=>"jump "+id,uxJump=()=>true,uxJumpY=el=>el.y,document={querySelector:()=>null},getComputedStyle=()=>({position:'sticky'}),PT_LOCK={},ACH_BY_U={},ACH_BY_ID=Object.fromEntries(['bld-harb3','exp-peak','cov-10','mus-fl3','mc-chart'].map(a=>[a,{id:a,n:'N '+a,d:'Do '+a+'.'}])),cityList=n=>n.cities||[],uxUnlockInfo=()=>null,dmStampN=()=>'',ofcLook=n=>({h:1,ink:'gold'}),ofcLeadBody=n=>({ok:false}),window={};
  `, ctx);
  vm.runInContext(own, ctx); void names; return ctx;
}
const run = (ctx, code) => plain(vm.runInContext('JSON.stringify(' + code + ')===undefined?null:(' + code + ')', ctx) ?? null);

test('twenty new pieces are open to all, and every pack in the Shop with portraits brings two', () => {
  const free = [], sold = Object.entries(SHOP); for (const k of ['h', 'w', 'd', 'x']) N[k].forEach((_, i) => { const id = k + (AT[k] + i); if (!SHOP[id]) free.push(id); });
  assert.equal(free.length, 20); assert.equal(sold.length, 44); assert.equal(new Set(sold.map(x => x[1])).size, 44);
  const lock = source.slice(source.indexOf('const PT_LOCK={'), source.indexOf('};', source.indexOf('const PT_LOCK={'))); for (const id of free) assert.ok(!new RegExp(`\\b${id}\\b`).test(lock), id + ' is not locked');
  const packs = Object.entries(CAT).filter(([p, P]) => (P.grants || []).some(id => SHOP && sold.some(x => x[1] === id)) && p !== 'founder'); let n = 0;
  for (const [p, P] of packs) { const mine = P.grants.filter(id => sold.some(x => x[1] === id)); assert.equal(mine.length, 2, p); n += 2; }
  const fo = CAT.founder.grants.filter(id => sold.some(x => x[1] === id)); assert.deepEqual(fo.sort(), ['rp-customscap', 'rp-frockcoat', 'rp-muralcrown', 'rp-passport'], 'the Founder’s Package: its own two, and the Identity Card Pack’s');
  assert.equal(n + 2, 44); assert.equal(packs.length + 1, 22);
  for (const [part, id] of sold) { const nm = N[part[0]][+part.slice(1) - AT[part[0]]]; assert.ok(nm, part); assert.ok(source.includes(`['${id}','${nm}']`), `${id}: the Shop calls it ${nm}`); }
  for (const [p, P] of Object.entries(CAT)) if (P.grants && P.grants.some(id => sold.some(x => x[1] === id))) assert.ok(P.grantsV >= 10, p + ': owners from before are given theirs');
});

test('the names are new, one drawing each, and every hat has its scale', () => {
  const i = source.indexOf('const PT_ROWS=['), rows = Object.fromEntries(plain(vm.runInNewContext(source.slice(i + 'const PT_ROWS='.length, source.indexOf(';', i)))).map(r => [r[0], r[2]])), ten = source.slice(source.indexOf('const PT10_N='), source.indexOf('};', source.indexOf('const PT10_N=')));
  for (const k of ['h', 'w', 'd', 'x']) { assert.equal(new Set(N[k]).size, N[k].length); for (const nm of N[k]) assert.ok(!rows[k].includes(nm) && !ten.includes(`'${nm}'`), nm + ' is new'); }
  const c = game(), sizes = run(c, "[PT_ROW_BY.h[2].length,PT_ROW_BY.w[2].length,PT_ROW_BY.d[2].length,PT_ROW_BY.x[2].length,PT_ROW_BY.s[2].length,PT_SKIN.length,PT_RING_N.length,PT_HAT_S.length]");
  assert.deepEqual(sizes, [41, 72, 55, 56, 20, 20, 29, 72]);
  assert.ok(run(c, 'PT_HAT_S.every(v=>v>.5&&v<=1)'));
  for (const w of ['HATS', 'DRESS', 'DETS']) assert.ok(new RegExp(`${w}: ${w}\\.length`).test(look), w + ' says how many it draws');
});

test('a look keeps the new keys within their range, one piece at the ear and one on the chest, and medals in place of the chest’s', () => {
  const c = game(), norm = v => run(c, `ptLookNorm(${JSON.stringify(v)})`);
  assert.deepEqual(norm({ h: 2, a: 3, t: 16, u: 1, y: 7, o: 21, p: 5, z: 4, l: 5, m: 4, k: 7 }), { h: 2, a: 3, t: 16, u: 1, y: 7, o: 21, p: 5, z: 4, l: 5, m: 4, k: 7 });
  assert.deepEqual(norm({ h: 2, o: 28 }), { h: 2, o: 28 }, 'a minister may wear a ring that was earned');
  assert.deepEqual(norm({ h: 2, a: 11, t: 17, y: 8, o: 29, p: 6, z: 5, l: 6, m: 5, k: 8, v: 32 }), { h: 2 }, 'nothing past the end of a row');
  assert.deepEqual(norm({ h: 2, a: -1, t: 1.5, y: '3', p: 0, constructor: 4 }), { h: 2 });
  assert.deepEqual(norm({ x: 41, j: 38, q: 40 }), { x: 41, j: 38, q: 40 }, 'the face, the ear and a shoulder');
  assert.deepEqual(norm({ x: 41, j: 40, q: 38 }), { x: 41 }, 'an ear is not a shoulder'); assert.deepEqual(norm({ x: 40, q: 40 }), { x: 40 });
  assert.deepEqual(norm({ q: 40, v: 5 }), { v: 5 }, 'medals take the chest'); assert.equal(norm({ a: 0 }), null); assert.equal(norm([1]), null);
});

test('a banknote keeps none of the colours nor what is only drawn in the medallion', () => {
  const c = game(); assert.deepEqual(run(c, "ptPrint({h:2,w:52,x:41,a:3,t:2,u:3,y:4,o:2,p:1,z:2,l:3,m:1,k:5,v:3,j:38,q:40})"), { h: 2, w: 52, x: 41 });
  assert.equal(run(c, 'ptPrint({a:3})'), null);
});

test('years in office: lines at four, eight and twelve of the game’s years, and the year they took office', () => {
  const c = game(), now = Date.UTC(2027, 0, 31), D = 86400000, age = d => run(c, `ptTerm(${now - d * D},${now})`);
  assert.deepEqual([0, 7.9, 8, 15.9, 16, 24, 400].map(d => age(d).age), [0, 0, 1, 1, 2, 3, 3]); assert.equal(age(3).yr, 2027); assert.deepEqual(run(c, 'ptTerm(0)'), { age: 0 });
  assert.ok(/ptLead\(n,\{cls:'pt-st'\}\)/.test(own)); assert.equal(run(c, `ptLead({npc:1,lt:5}).age===undefined`), true, 'computer nations’ leaders do not age');
});

test('medals are really won', () => {
  const c = game(), held = n => run(c, `ptMedalsHeld(${JSON.stringify(n)})`), t = Date.now();
  assert.equal(held({ lt: t }), 0); assert.equal(held({ lt: t, gold: 1 }), 1); assert.equal(held({ lt: t, tly: { conq: 2 } }), 2); assert.equal(held({ lt: t, ach: { 'bld-w-x': 1 } }), 4);
  assert.equal(held({ lt: t - 3 * 86400000 }), 8); assert.equal(held({ lt: t, tly: { 'log:peace': 1 } }), 16);
  assert.match(edit, /PT_MED\.map\(\(\[n, how\], i\) => \{ const has = held & 1 << i;[^`]*`[^`]*\$\{has \? '' : ' disabled'\}/, 'the editor offers only those');
});

test('outfits: three a sitter, clothes only, private, and nothing else kept', () => {
  const c = game(), hook = f => run(c, `(()=>{const n={};NORM_HOOKS.forEach(h=>h(n,{ptf:${JSON.stringify(f)}}));return n;})()`);
  assert.deepEqual(hook({ lead: [{ d: 36, w: 52, t: 2, h: 5, s: 3, x: 40 }, null, { x: 41 }, { d: 1 }] }), { ptf: { lead: [{ d: 36, w: 52, t: 2, x: 40 }, null, {}] } });
  assert.deepEqual(hook({ 'my-c1': [{ d: 3 }], nobody: [{ d: 3 }], fin: 'x' }), { ptf: { 'my-c1': [{ d: 3 }] } }); assert.deepEqual(hook('x'), {}); assert.deepEqual(hook(undefined), {});
  assert.match(file('src/shim.js'), /NX_KEYS\.ptf = 1;/, 'other players do not read them');
});

test('the Office wears every new piece, the coat in its own colour and the hair in its own', () => {
  const core = JSON.parse(file('src/office/leader-core.json')), gold = JSON.parse(file('src/office/leader-gold.json'));
  assert.deepEqual([core.h.dark.length, core.w.length, core.x.length, gold.d.length], [41, 74, 57, 55]);
  for (const p of [...core.h.dark.slice(36), ...core.h.grey.slice(36), ...core.w.slice(50), ...core.x.slice(37), ...gold.d.slice(36)]) { assert.ok(p.length > 60, 'a drawing'); assert.ok(!/NaN|undefined|Infinity/.test(p)); }
  const c = game(), at = l => run(c, `ofcLook({rpt:{l:${JSON.stringify(l)}}})`); assert.equal(at({ t: 3 }).ink, 'navy'); assert.equal(at({}).ink, 'gold'); assert.deepEqual([at({ a: 4 }).a, at({ a: 4 }).hc], [4, 'dark']); assert.equal(at({ w: 50 }).h, 4, 'under a hijab the hair is cropped');
  const dark = core.h.dark.slice(0, 41).join(''); for (const h of lit(own, 'PT_OFC_HAIR')) assert.ok(dark.includes('#' + h), 'the dark hair is drawn in #' + h);
});

test('the drawings and the editor are lazy pages that take what the game lends them, and no more', () => {
  for (const [name, src] of [['ptlook', look], ['ptedit', edit]]) {
    const lent = own.match(new RegExp(`LZ_API\\.${name}=\\(\\)=>\\(\\{(.+)\\}\\);\\n`))[1].replace(/:[^,]*=>[^,]*\([^()]*\)|:[^,]+/g, '').split(',').map(s => s.trim()).filter(Boolean);
    const used = src.match(/const \{ ([^}]+) \} = G;/)[1].split(/,\s+/); for (const k of used) assert.ok(lent.includes(k), `${name} asks for ${k}`);
    for (const k of lent) assert.ok(used.includes(k) || new RegExp(`\\bG\\.${k}\\b`).test(src), `${name} is lent ${k}, which it does not use`);
  }
  assert.match(source, /const m=lzMod\('ptedit'\);return m\?m\.section\(\):/); assert.match(own, /\/\*@eager: /);
});

test('seven rings are earned: five as the reward of one achievement each, two with the first Airport that opens', () => {
  const c = game(), t = Date.now(), has = (id, n) => run(c, `!!PT_LOCK.${id}[1](${JSON.stringify(n)})`), at = AT.r + 1;
  assert.equal(N.r.length, 8); assert.equal(new Set(N.r).size, 8);
  const five = [['bld-harb3', 'rr-anchor'], ['exp-peak', 'rr-peaks'], ['cov-10', 'rr-morse'], ['mus-fl3', 'rr-colonnade'], ['mc-chart', 'rr-moon']];
  five.forEach(([a, u], i) => { const id = 'r' + (at + i); assert.ok(source.includes(`'${a}','`), a + ' is an achievement of the game');
    assert.deepEqual(run(c, `[UNLOCKS['${u}'].src,UNLOCKS['${u}'].n,ACH_BY_ID['${a}'].us,ACH_BY_U['${u}'].id,PT_SHOP_BY['${u}'],PT_SHOP.${id}||null]`), ['ach', N.r[i + 1] + ' ring', [u], a, id, null]);
    assert.ok(!has(id, {})); assert.ok(!has(id, { ach: { x: 1 } })); assert.ok(has(id, { ach: { [a]: t } })); assert.match(run(c, `PT_LOCK.${id}[0]`), /^Earn the achievement “N [a-z0-9-]+”: do [a-z0-9-]+$/); });
  for (const id of ['r' + (at + 5), 'r' + (at + 6)]) { const city = b => ({ cities: [{ b: [] }, { b: [{ k: 'port', d: 1 }, b] }] });
    assert.ok(!has(id, { cities: [{}] })); assert.ok(!has(id, city({ k: 'airport', d: t + 9e6 })), 'not while it is being built'); assert.ok(has(id, city({ k: 'airport', d: t - 1 }))); assert.equal(run(c, `PT_LOCK.${id}[0]`), 'Open an Airport in one of your cities'); }
  assert.equal(run(c, 'Object.keys(PT_LOCK).length'), 7);
  assert.deepEqual(run(c, "[czShow('rr-anchor'),czShow('p-beam')]"), ['jump rr-anchor', 'tile p-beam'], 'the button on the achievement goes to the ring');
  /* a link opens the tab at the tile; a piece the editor does not show this nation has none, and the link goes to its row */
  assert.deepEqual(run(c, "(()=>{Object.assign(PT_SHOP_BY,{'rp-a':'w49','rr-b':'r22'});S.nation={hide:['w49']};const t=['rp-a','rr-b','none'].map(id=>(unlockTarget(id)||{}).target||null);unlockTarget('rr-b').setup();t.push(PT.tab);S.nation={};t.push(unlockTarget('rp-a').target);S.nation=null;return t;})()"), ['#pt-l-w', '#pt-r-22', null, 'frame', '#pt-w-49']);
  /* the list of choices scrolls by itself: the page stops at its tabs, the list at the tile */
  assert.deepEqual(run(c, `(()=>{const box=(top,h)=>({getBoundingClientRect:()=>({top}),offsetHeight:h}),list={...box(100,400),clientHeight:400,scrollHeight:1700,scrollTop:0,y:0,previousElementSibling:{y:60}},tile={...box(1200,100),y:1200,closest:()=>list};list.closest=()=>list;
    const y=[uxJumpY(tile),uxJumpY(list)];uxJump(tile);const at=list.scrollTop;list.scrollHeight=400;list.scrollTop=0;uxJump(tile);const flat=uxJumpY(tile);document.querySelector=()=>({offsetHeight:120});const low=uxJumpY(tile);document.querySelector=()=>null;return [y,at,list.scrollTop,flat,low];})()`), [[60, 0], 950, 0, 1200, 1072]);
  /* each has a drawing, and until the drawings are here the plain ring stands in */
  for (let r = at; r < at + 7; r++) assert.ok(look.includes(`R[${r}] = `), 'ring ' + r); assert.equal(run(c, `ptMedHTML({look:{h:1},ring:${at}}).ring`), 4);
  /* the message about a ring earned this moment is the achievement's */
  assert.ok(source.includes("const say=got.filter(id=>{const a=PT_LOCK[id][2];return !a||!!(old&&old.ach&&old.ach[a]);});"));
});
