// The 750-nation gift (2026-12-12): once Edictum has 750 nations, each of the first seven hundred and fifty gets a pop-up
// with three boxes: 300 of every material; 7 gold bars; and the Diamond regalia for the arms, the flag and the map (the
// Brilliant shield, the Cut diamond charge and flag emblem, the Facets flag pattern, the Diamond frame, the Canary and Ice
// Blue map colours, and the epithet "of the Seven Hundred and Fifty"). These checks keep the pieces wired where the game
// asks for them, hold the two map colours apart from every other, and draw the new art; the browser test
// (test/milestone-750.mjs) opens the boxes and wears the regalia in Customise and both Studios.
// Run with: node --test test/milestone-750.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const count=s=>game.split(s).length-1;
const cut=(from,to)=>{const i=game.indexOf(from);assert.ok(i>=0,from);const j=game.indexOf(to,i);assert.ok(j>i,to);return game.slice(i,j+to.length);};
const CANARY='#FFE23B',ICE='#7FDBE6';

test('the first seven hundred and fifty: all nations less those founded after this one, 750 or fewer, once 750 are there',()=>{
  has('const M750_AT=750,M750_EVERY=10*60e3,M750_ALL=7;');
  has("const M750_N=300,M750_AU=7,M750_MC='#FFE23B',M750_MCN='Canary',M750_MC2='#7FDBE6',M750_MC2N='Ice Blue';");
  has('M750.tot>=M750_AT&&M750.after!=null&&M750.tot-M750.after<=M750_AT');
  has("const now=Date.now();if(M750.f===f&&(M750.after!=null||now-M750.at<M750_EVERY))return;",'pacing, not a game timer (region-clock)');
  has("if(!(tot>=M750_AT)){M750.tot=tot;M750.after=null;M750.f=f;return;}");
  has("navigator.webdriver&&!window.EDICTUM_M750");
  has("const m750Bits=n=>n&&Number.isInteger(n.m750)?n.m750&7:0;");
  has("const m750Got=n=>!!n&&!n.npc&&(m750Bits(n)&4)===4;",'the regalia come with the third box');
});

test('three boxes: bits 1, 2 and 4 of n.m750, kept by the record; 300 of each above the limit, then 7 gold bars, no achievement',()=>{
  has("NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m750)?d.m750&M750_ALL:0;if(v)n.m750=v;else delete n.m750;});");
  has("(typeof m750Bits==='function'&&m750Bits(n)&1?M750_N:0)",'xsMax allows the supplies above the limit');
  has("if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M750_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}");
  has("if(k===2)rareAdd(m,'gold',M750_AU);",'the gold in a box of its own');
  has("const n=S.nation,b=m750Bits(n);if(!m750Due(n)||![1,2,4].includes(k)||(b&k))return;",'a box gives once');
  has('m.m750=b|k;');
  has('id="m750-box${k}"','each box has its own id');
  has("closest('#m750-box1,#m750-box2,#m750-box4,#m750-ok,#m750-go,#m750-later')",'and its own click');
  assert.ok(!/['"]m750['"]/.test(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8')),'m750 stays in the public half, for other players to see the regalia');
  assert.equal((game.match(/achDef\('[a-z]+','odd-here750'/g)||[]).length,0,'no achievement');
  /* the boxes as the record keeps them, run */
  const ctx=vm.createContext({});
  vm.runInContext(cut('const m750Bits=','\n')+cut('const m750Got=','\n')+'this.b=m750Bits;this.g=m750Got;',ctx);
  assert.deepEqual([undefined,0,1,3,7,15,'7',1.5].map(v=>ctx.b({m750:v})),[0,0,1,3,7,7,0,0]);
  assert.deepEqual([3,4,7].map(v=>ctx.g({m750:v})),[false,true,true]);
  assert.equal(ctx.g({m750:7,npc:1}),false,'never a computer nation');
});

test('one pop-up at a time: after the gifts before it, never over the founders’ gift, which waits for it',()=>{
  has("if(!m750Due(n)||document.getElementById('m750')||document.getElementById('m1000')||document.getElementById('fgf')||document.getElementById('ny27')||document.getElementById('m500')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m100Busy())return;");
  has("document.getElementById('m500')||document.getElementById('m750')||document.getElementById('ny27')||!fgfOpen()",'the founders’ gift waits for it');
  assert.ok(game.indexOf('/* ───────── 750-nation gift')>game.indexOf('/* ───────── 500-nation gift'),'the part comes after the 500-nation gift');
});

test('the regalia: five unlocks from the gift alone, the shield and the two map colours read from n.m750',()=>{
  has("const M750_U=['c-gem','e-gem','fp-facets','f-diamond','t-dccl'];");
  for(const [id,k] of [['c-gem','charge'],['e-gem','emblem'],['fp-facets','fpat'],['f-diamond','frame'],['t-dccl','title']])has(`'${id}':{k:'${k}',`);
  has("'t-dccl':{k:'title',n:'of the Seven Hundred and Fifty',src:'m750'}");
  assert.equal(count("src:'m750'"),5,'they come from the gift alone');
  has("UNLOCK_SOURCES.push({earned:n=>m750Got(n)?M750_U.slice():[],");
  has("how:id=>M750_U.includes(id)?'A gift to the nations that were here when Edictum reached 750 nations.':null});");
  has("EMBLEMS['e-gem']='Cut diamond';if(!CZ_EMBS.includes('e-gem'))CZ_EMBS.push('e-gem');CZ_CHB.gem='a diamond';");
  /* the shield */
  has("brilliant:'Brilliant'};",'named among the shields');
  has('const CZ_SH_GIFT={royal:50,triumph:100,twin:200,triarch:300,brilliant:750};');
  has('const czShGot=(n,s)=>CZ_SH_GIFT[s]===1000?m1000Got(n):CZ_SH_GIFT[s]===750?m750Got(n):CZ_SH_GIFT[s]===300?m300Got(n):');
  has("case 'brilliant':return 'M30,5H70L94,30C93,64 72,94 50,117C28,94 7,64 6,30Z';");
  /* the flag pattern, in every table a pattern needs, falling back to a free one */
  has("PATTERNS.facets=['Facets',3];FG_UNDER.facets=2;FG_PU.facets='fp-facets';FG_PFB.facets='per-saltire';");
  assert.ok(!/['"]?per-saltire['"]?:'fp-/.test(game),'the fallback is free');
  /* the map colours */
  has("const mcGiftName=c=>c===M100_MC?M100_MCN:c===M200_MC?M200_MCN:c===M300_MC?M300_MCN:c===NY27_MC?NY27_MCN:c===M750_MC?M750_MCN:c===M750_MC2?M750_MC2N:c===M1000_MC?M1000_MCN:'';");
  has("if(c===M750_MC||c===M750_MC2)return m750Got(n);");
  assert.equal(count("for(const [c,nm] of [[M750_MC,M750_MCN],[M750_MC2,M750_MC2N]])if(ctgMcOk(n,c))"),2,'the map look card and Customise › Map');
  has('${m300McSw(n,st)}${m750McSw(n,st)}${ny27McSw(n,st)}','and Settings');
  has('function m750McSw(n,st){');
});

test('the two map colours as a nation wears them: held only with the regalia, named, never for a computer nation',()=>{
  const ctx=vm.createContext({CTG_MC:{},czHolds:()=>false,M100_MC:'#7A1F5C',M100_MCN:'Triumph Purple',M200_MC:'#8EA4BC',M200_MCN:'Moonstone',M300_MC:'#6E2639',M300_MCN:'Porphyry',m100Got:()=>false,m200Got:()=>false,m300Got:()=>false,NY27_MC:'#FF3FA4',NY27_MCN:'Firework Pink',ny27Has:()=>false,M1000_MC:'#F2A1EF',M1000_MCN:'Pearl Orchid',m1000Got:()=>false});
  vm.runInContext(cut("const M750_N=300",'\n')+cut('const m750Bits=','\n')+cut('const m750Got=','\n')+cut('const mcGiftName=','\n')+cut('function ctgMcOk(n,c){','\n')+'this.ok=ctgMcOk;this.name=mcGiftName;',ctx);
  for(const c of [CANARY,ICE]){assert.equal(ctx.ok({m750:3},c),false,c+' locked before the third box');assert.equal(ctx.ok({m750:4},c),true,c);assert.equal(ctx.ok({m750:7,npc:1},c),false);}
  assert.equal(ctx.name(CANARY),'Canary');assert.equal(ctx.name(ICE),'Ice Blue');
  assert.equal(ctx.ok({},'#123456'),true,'any other colour as before');
});

/* every map colour a nation may wear: the free ones, the packs', the gifts' and the tutorial's (as the friend gift's test) */
function mapColours(){
  const out=new Map(),add=(c,nm)=>{c=c.toUpperCase();if(!out.has(c))out.set(c,nm);},line=re=>{const m=game.match(re);assert.ok(m,String(re));return m[0];};
  for(const m of line(/const MAP_COLORS = \{[^}]*\}/).matchAll(/'(#[0-9A-Fa-f]{6})':'([^']+)'/g))add(m[1],m[2]);
  for(const m of line(/const CTG_MC=\{[^\n]*?\};/).matchAll(/'(#[0-9A-Fa-f]{6})':\['[^']+','([^']+)'\]/g))add(m[1],m[2]);
  for(const m of game.matchAll(/CTG_MC\['(#[0-9A-Fa-f]{6})'\]=\['[^']+','([^']+)'\]/g))add(m[1],m[2]);
  for(const m of game.matchAll(/(?:M\d+|NY27)_MC\d?='(#[0-9A-Fa-f]{6})',(?:M\d+|NY27)_MC\d?N='([^']+)'/g))add(m[1],m[2]);
  for(const m of game.matchAll(/mapc:'(#[0-9A-Fa-f]{6})',mapcN:'([^']+)'/g))add(m[1],m[2]);
  return out;
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lin=v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
function lab(c){const [r,g,b]=c.map(lin),f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
  const X=(0.4124*r+0.3576*g+0.1805*b)/0.95047,Y=0.2126*r+0.7152*g+0.0722*b,Z=(0.0193*r+0.1192*g+0.9505*b)/1.08883;
  return [116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];}
test('Canary and Ice Blue are colours of their own: at least 12.5 ΔE from every other map colour and each other, light and dark',()=>{
  const all=mapColours();assert.equal(all.get(CANARY),'Canary');assert.equal(all.get(ICE),'Ice Blue');assert.ok(all.size>=30,'every map colour: '+all.size);
  const themes=[...game.matchAll(/--land:(#[0-9a-f]{6});[^\n]*?--terr-a:([.\d]+);/g)].map(m=>[rgb(m[1]),+m[2]]);assert.ok(themes.length>=2,'both themes');
  const comp=(h,[bg,a])=>lab(rgb(h).map((v,i)=>bg[i]*(1-a)+v*a));
  for(const mine of [CANARY,ICE])for(const [c,nm] of all){if(c===mine)continue;
    for(const t of themes){const d=Math.hypot(...comp(mine,t).map((v,i)=>v-comp(c,t)[i]));assert.ok(d>=12.5,`${all.get(mine)} by ${nm} ${c}: ΔE ${d.toFixed(1)}`);}}
});

test('the Facets pattern: sixteen facets to the edges, an eight-pointed star round an octagonal table, all on the flag',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(cut('const M750_FG=(()=>{','})();')+'this.G=M750_FG;',ctx);
  const {w,oct,star}=ctx.G,pts=p=>[...p.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);
  assert.equal((w.match(/M150,100L/g)||[]).length,8,'eight facets in the second colour, every other one of sixteen');
  assert.equal(pts(oct).length,8,'the table has eight corners');assert.equal(pts(star).length,16,'the star eight points between them');
  for(const [x,y] of pts(star))assert.ok(x>=0&&x<=300&&y>=0&&y<=200,`the star stays on the flag: ${x},${y}`);
  for(const [x,y] of pts(oct))assert.ok(Math.hypot((x-150)/56,(y-100)/46)>0.99,'the table round the middle');
  assert.ok(!/NaN|undefined/.test(w+oct+star));
  has("FG_PAT.facets=(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d=\"${M750_FG.w}\" fill=\"${b}\"/><path d=\"${M750_FG.star}\" fill=\"${c}\"/>");
});

test('the Cut diamond and the Diamond frame draw clean SVG; the other charges and frames pass through',()=>{
  const ctx=vm.createContext({czSil:(parts,c,d)=>parts.map(p=>`<path d="${p[0]}" fill="${c}" stroke="${d}"/>`).join(''),czCharge:k=>'base:'+k,czEmblemSVG:e=>'base:'+e,
    CZ_FR:{},czFrameArt:fr=>['base:'+fr,''],czPerim:(x,y,w,h,n)=>Array.from({length:n},(_,i)=>[x+w*i/n,y])});
  vm.runInContext(cut("czCharge=(f=>function(k,c,d,flat){\n  if(k!=='gem')",'})(czCharge);')+'\n'+cut("czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-gem')",'})(czEmblemSVG);')+'\n'+cut("CZ_FR['f-diamond']=",'})(czFrameArt);')
    +'\nthis.ch=czCharge;this.em=czEmblemSVG;this.fa=czFrameArt;this.fr=CZ_FR;',ctx);
  const g=ctx.ch('gem','#F2F1EA','#151515');
  assert.ok(g.includes('M32,20H68L90,40L50,88L10,40Z')&&g.includes('fill="#F2F1EA"'),'the stone in the charge’s tincture');
  assert.equal((g.match(/<path /g)||[]).length,5,'the stone, its light, the girdle, the crown and the pavilion');
  assert.equal(ctx.ch('lion','x','y'),'base:lion');assert.equal(ctx.em('sun',1,2,3,'x'),'base:sun');
  assert.match(ctx.em('e-gem',150,100,40,'#ff0'),/^<g transform="translate\(100\.00,46\.00\) scale\(1\.0000\)">/,'the emblem centred on the stone');
  assert.deepEqual([...ctx.fr['f-diamond']],[18,18,264,34]);
  const [a,b]=ctx.fa('f-diamond',228,'fz');
  assert.equal(b,'');assert.ok(/<clipPath id="fzc">/.test(a)&&/clip-path="url\(#fzc\)"/.test(a),'the light bands kept inside the frame');
  assert.ok(/>DCCL<\/text>/.test(a),'the plaque');assert.ok(!/NaN|undefined/.test(a));
  assert.equal(ctx.fa('f-gilt',200,'x')[0],'base:f-gilt');
});

test('the pop-up: three boxes, the regalia across the bottom, a link to Customise once the regalia are open',()=>{
  has("const M750_BOX={1:['supplies','Supplies'],2:['gold bars','Gold bars'],4:['the Diamond regalia','Diamond regalia']};");
  has("${gift(4,`<ul class=\"m100-list m100-reg m200-reg m750-reg\">${reg}</ul>`,'8 new things for your arms, flag and map','m750-wide')}");
  has("if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&4);if(lt)lt.hidden=!left;");
  has("let o='';for(let i=0;i<4;i++)o+=bar(2+i*31,26);for(let i=0;i<3;i++)o+=bar(17.5+i*31,14);",'seven bars: four, and three on them');
  const css=readFileSync(new URL('../game/parts/css/2026-12-12-750-nation-gift.css',import.meta.url),'utf8');
  assert.ok(css.includes('.m750 .m100-gift.m750-wide{grid-column:1/-1}')&&css.includes('.m750-b4 .m50-rib{background:#7fdbe6}'));
});
