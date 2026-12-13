// Invite a friend to found a nation (12 Dec 2026): the Forget-me-not map colour is its own and stands apart from every
// other map colour on the map, the card pattern and the portrait's crown draw clean SVG, the crown takes the headwear
// after the Paper crown, and the record may hold the gift above the storage limit once the task is paid.
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
function fn(name){
  const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);
  let i=source.indexOf('{',start),depth=0;
  for(;i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&--depth===0)break;}
  return source.slice(start,i+1);
}
const line=re=>{const m=source.match(re);assert.ok(m,String(re));return m[0];};
const PART=source.slice(source.indexOf('/* ───────── Invite a friend to found a nation: the Forget-me-not set'),source.indexOf("/* the browser tests' window into it */"));
const FM='#BAB6FF';

test('the ambition pays 200 of every material, above the limit, with the Forget-me-not colour, pattern and crown',()=>{
  assert.ok(PART.length>1000,'the part is in the game');
  assert.match(source,/const REC_GIFT=200,TUT_V5=29;/);
  assert.match(source,/\{k:'rec',sec:'i',nu:1,t:'Invite a friend to found a nation',[^\n]*\n[^\n]*lc:6,gift:\{food:REC_GIFT,timber:REC_GIFT,iron:REC_GIFT,oil:REC_GIFT,goods:REC_GIFT\},xs:1,\n\s*mapc:'#BAB6FF',mapcN:'Forget-me-not',u:\['p-forgetmenot'\],pt:'w30',f:n=>tutSp\(\(\)=>rcPaid\(n\)\.length>0\)\}/);
  assert.ok(PART.includes("UNLOCKS['p-forgetmenot']={k:'pattern',n:'Forget-me-nots',src:'tut'};"));
  assert.ok(PART.includes("PT_LOCK[FM_PT]=['Invite a friend to found a nation, an ambition on your Nation page',n=>tutLcOf(n).includes('rec')];"));
});

/* every map colour a nation may wear: the free ones, the packs', the gifts' and the tutorial's */
function mapColours(){
  const out=new Map(),add=(c,nm)=>{c=c.toUpperCase();if(!out.has(c))out.set(c,nm);};
  const free=line(/const MAP_COLORS = \{[^}]*\}/);for(const m of free.matchAll(/'(#[0-9A-Fa-f]{6})':'([^']+)'/g))add(m[1],m[2]);
  const ctg=line(/const CTG_MC=\{[^\n]*?\};/);for(const m of ctg.matchAll(/'(#[0-9A-Fa-f]{6})':\['[^']+','([^']+)'\]/g))add(m[1],m[2]);
  for(const m of source.matchAll(/CTG_MC\['(#[0-9A-Fa-f]{6})'\]=\['[^']+','([^']+)'\]/g))add(m[1],m[2]);
  for(const m of source.matchAll(/(?:M\d+|NY27)_MC\d?='(#[0-9A-Fa-f]{6})',(?:M\d+|NY27)_MC\d?N='([^']+)'/g))add(m[1],m[2]);
  for(const m of source.matchAll(/mapc:'(#[0-9A-Fa-f]{6})',mapcN:'([^']+)'/g))add(m[1],m[2]);
  return out;
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lin=v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
function lab(c){const [r,g,b]=c.map(lin),f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
  const X=(0.4124*r+0.3576*g+0.1805*b)/0.95047,Y=0.2126*r+0.7152*g+0.0722*b,Z=(0.0193*r+0.1192*g+0.9505*b)/1.08883;
  return [116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];}
test('the Forget-me-not is a colour of its own: at least 12.5 ΔE from every other map colour as the map draws it, light and dark',()=>{
  const all=mapColours();assert.equal(all.get(FM),'Forget-me-not');assert.ok(all.size>=27,'the free colours, the packs’, the gifts’ and the Orchid: '+all.size);
  /* territory draws as the land tone with the colour over it at --terr-a */
  const themes=[...source.matchAll(/--land:(#[0-9a-f]{6});[^\n]*?--terr-a:([.\d]+);/g)].map(m=>[rgb(m[1]),+m[2]]);assert.ok(themes.length>=2,'both themes');
  const comp=(h,[bg,a])=>lab(rgb(h).map((v,i)=>bg[i]*(1-a)+v*a));
  for(const [c,nm] of all){if(c===FM)continue;
    for(const t of themes){const d=Math.hypot(...comp(FM,t).map((v,i)=>v-comp(c,t)[i]));assert.ok(d>=12.5,`${nm} ${c}: ΔE ${d.toFixed(1)}`);}}
});

test('the card pattern draws two clusters, the drifting flowers and buds, the same for the same seed, with no stray numbers',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(fn('rng')+'\n'+fn('fmFlowerD')+'\n'+fn('fmPatBody')+'\nthis.body=fmPatBody;this.flower=fmFlowerD;',ctx);
  const a=ctx.body(7),b=ctx.body(7),c=ctx.body(8);
  assert.equal(a,b,'the seed fixes it');assert.notEqual(a,c,'another nation’s drifts differently');
  assert.ok(!/NaN|undefined|Infinity/.test(a),'clean numbers');
  const flowers=(a.match(/<path d="M[^"]*Z"\/><circle/g)||[]).length;assert.ok(flowers>=8+10&&flowers<=8+18,'eight in the clusters and most of the drift: '+flowers);
  assert.ok((a.match(/<ellipse /g)||[]).length>=6,'buds');
  const f=ctx.flower(0,0,10,0,v=>v.toFixed(2)),pts=f.slice(1,-1).split('L').map(p=>p.split(',').map(Number)),r=pts.map(([x,y])=>Math.hypot(x,y));
  assert.equal(pts.length,40);assert.ok(Math.abs(Math.max(...r)-10)<.01&&Math.min(...r)>=5-.01,'petal tips at r, notches no deeper than half');
  /* five petals: five tips at r */
  assert.equal(r.filter(v=>v>9.99).length,5);
});

test('the crown is drawn as the portrait draws headwear: ink, lines and paper cuts, for any head',()=>{
  const ctx=vm.createContext({});
  vm.runInContext([line(/const cvF=v=>Math\.round\(v\*10\)\/10;/),line(/const ptR2=[^\n]*/),line(/const ptC=[^\n]*/),line(/const ptK=[^\n]*/),line(/const ptL=[^\n]*/),
    line(/const ptLeaf=[\s\S]*?\};\n/),fn('ptQ'),fn('fmFlowerD'),"const FM_PT='w30',FM_W=30,FM_CROWNS=new Map();",fn('fmCrown'),'this.crown=fmCrown;'].join('\n'),ctx);
  for(const bk of [-1,0,.37,1]){const c=ctx.crown(bk);
    assert.equal(c.length,8);assert.ok(c.every(x=>/^<path class="[klf]" d="/.test(x)),'each a path the portrait and the banknote engraving know');
    assert.ok(!/NaN|undefined/.test(c.join('')),'clean numbers');
    assert.equal((c[5].match(/M/g)||[]).length,7,'seven flowers on the band');assert.equal(ctx.crown(bk),c,'kept');}
});

test('the crown is headwear 30: every guarded addition to the headwear, in the order the game runs them, leaves it there',()=>{
  const base=line(/\['w','Headwear',\[[^\]]*\]\]/).match(/'[^']*'/g).slice(2).map(x=>x.slice(1,-1));assert.equal(base.length,26,'twenty-six kinds of headwear in the list');
  /* each part adds its own only where the list is as long as it expects (the Paper crown at 26, the Ushanka at 27, …) */
  const w=[...base];
  for(const m of source.matchAll(/PT_ROW_BY\.w\[2\]\.length===(\d+|FM_W)\)\{?((?:PT_ROW_BY\.w\[2\]\.push\('[^']+'\);?)+)/g)){
    const at=m[1]==='FM_W'?30:+m[1];if(w.length!==at)continue;for(const p of m[2].matchAll(/push\('([^']+)'\)/g))w.push(p[1]);}
  assert.equal(w.indexOf('Paper crown'),26);assert.equal(w.indexOf('Ushanka'),27);
  assert.equal(w.indexOf('Forget-me-not crown'),30,JSON.stringify(w.slice(26)));assert.equal(w.length,31,'and nothing else takes 30');
  assert.ok(PART.includes("const FM_PT='w30',FM_W=30,"));assert.ok(PART.includes('PT_HAT_S[FM_W]=.96;'));assert.ok(PART.includes('if(L.w!==FM_W)return f.apply(this,arguments);'));
  assert.ok(!/\b(w27|L\.w!==27|PT_HAT_S\[27\])/.test(PART),'nothing of the Ushanka’s');
});

test('the record may hold the gift above the storage limit once the task is paid, and only then',()=>{
  const ctx=vm.createContext({TUT_ALL:[{k:'rec',xs:1,gift:{food:200,timber:200,iron:200,oil:200,goods:200}},{k:'shop',gift:{food:40}}],
    tutLcOf:n=>n&&n.tut&&Array.isArray(n.tut.lc)?n.tut.lc:[]});
  vm.runInContext('function xsMax(n){return n&&n.m100?100:0;}\n'+line(/xsMax=\(f=>function\(n\)\{let x=0;[\s\S]*?\}\)\(xsMax\);/)+'\nthis.xsm=n=>xsMax(n);',ctx);
  assert.equal(ctx.xsm({tut:{lc:['rec']}}),200);assert.equal(ctx.xsm({m100:1,tut:{lc:['shop','rec','nonsense']}}),300);
  assert.equal(ctx.xsm({tut:{lc:['shop']}}),0);assert.equal(ctx.xsm({}),0);assert.equal(ctx.xsm(null),0);
});
