// The 1,000-nation gift (2026-12-17): once Edictum has 1,000 nations, each of the first thousand gets a pop-up with three
// boxes: 400 of every material; 10 gold bars; and the Pearl regalia for the arms, the flag and the map (the Baroque
// shield, the Nacre tincture, the Pearl as a charge and a flag emblem, the Pearl Orchid map colour and the epithet "of the
// Thousand"). On 20 December 2026 it grew to six boxes (the Club week, the achievement and the time capsule, with two
// animated pieces in the regalia: test/milestone-1000-plus.test.mjs). These checks keep the pieces wired where the game
// asks for them, hold the map colour apart from every other, and draw the new art; the browser test
// (test/milestone-1000.mjs) opens the boxes and wears the regalia.
// Run with: node --test test/milestone-1000.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const count=s=>game.split(s).length-1;
const cut=(from,to)=>{const i=game.indexOf(from);assert.ok(i>=0,from);const j=game.indexOf(to,i);assert.ok(j>i,to);return game.slice(i,j+to.length);};
const ORCHID='#F2A1EF';

test('the first thousand: all nations less those founded after this one, 1,000 or fewer, once 1,000 are there',()=>{
  has('const M1000_AT=1000,M1000_EVERY=10*60e3,M1000_ALL=63;');
  has("const M1000_N=400,M1000_AU=10,M1000_MC='#F2A1EF',M1000_MCN='Pearl Orchid';");
  has('M1000.tot>=M1000_AT&&M1000.after!=null&&M1000.tot-M1000.after<=M1000_AT');
  has("const now=Date.now();if(M1000.f===f&&(M1000.after!=null||now-M1000.at<M1000_EVERY))return;",'pacing, not a game timer (region-clock)');
  has("if(!(tot>=M1000_AT)){M1000.tot=tot;M1000.after=null;M1000.f=f;return;}");
  has("navigator.webdriver&&!window.EDICTUM_M1000");
  has("const m1000Bits=n=>n&&Number.isInteger(n.m1000)?n.m1000&63:0;");
  has("const m1000Got=n=>!!n&&!n.npc&&(m1000Bits(n)&4)===4;",'the regalia come with the third box');
  /* who is in, run: the counts this visit made, for this nation */
  const ctx=vm.createContext({});
  vm.runInContext(cut('const m1000Bits=','\n')+'const M1000_AT=1000,M1000={tot:null,after:null,f:0};'+cut('function m1000In(n){','\n}')+'this.M=M1000;this.inn=m1000In;',ctx);
  const at=(tot,after,f,n)=>{Object.assign(ctx.M,{tot,after,f});return ctx.inn(n||{founded:f+.4});};
  assert.equal(at(999,null,100),false,'not before the thousandth');
  assert.equal(at(1000,0,100),true,'the thousandth nation itself');
  assert.equal(at(1240,240,100),true,'1,000 founded before or with it');
  assert.equal(at(1240,239,100),false,'the 1,001st is not one of them');
  assert.equal(at(1240,240,100,{founded:200}),false,'the counts are for this nation’s founding');
  assert.equal(at(null,null,0,{m1000:1}),true,'a box once open settles it');
});

test('the boxes: bits 1, 2, 4, 8, 16 and 32 of n.m1000, kept by the record; 400 of each above the limit, then 10 gold bars',()=>{
  has("NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m1000)?d.m1000&M1000_ALL:0;if(v)n.m1000=v;else delete n.m1000;});");
  has("(typeof m1000Bits==='function'&&m1000Bits(n)&1?M1000_N:0)",'xsMax allows the supplies above the limit');
  has("if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M1000_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}");
  has("if(k===2)rareAdd(m,'gold',M1000_AU);",'the gold in a box of its own');
  has("const n=S.nation,b=m1000Bits(n);if(!m1000Due(n)||!M1000_KS.includes(k)||(b&k))return;",'a box gives once');
  has('m.m1000=b|k;');
  has('id="m1000-box${k}"','each box has its own id');
  has("closest('#m1000-box1,#m1000-box2,#m1000-box4,#m1000-box8,#m1000-box16,#m1000-box32,#m1000-ok,#m1000-go,#m1000-later,#m1000-cap-seal,#m1000-cap-skip')",'and its own click');
  assert.ok(!/['"]m1000['"]/.test(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8')),'m1000 stays in the public half, for other players to see the regalia');
  const ctx=vm.createContext({});
  vm.runInContext(cut('const m1000Bits=','\n')+cut('const m1000Got=','\n')+'this.b=m1000Bits;this.g=m1000Got;',ctx);
  assert.deepEqual([undefined,0,1,3,7,15,63,64,'7',1.5].map(v=>ctx.b({m1000:v})),[0,0,1,3,7,15,63,0,0,0]);
  assert.deepEqual([3,4,7].map(v=>ctx.g({m1000:v})),[false,true,true]);
  assert.equal(ctx.g({m1000:7,npc:1}),false,'never a computer nation');
});

test('one pop-up at a time: after every gift before it, and the 750 gift and the founders’ gift wait for it',()=>{
  has("if(!m1000Due(n)||document.getElementById('m1000')||document.getElementById('m750')||document.getElementById('fgf')||document.getElementById('ny27')||document.getElementById('m500')||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m400Due(n)&&!M400.later||m500Due(n)&&!M500.later||m750Due(n)&&!M750.later||m100Busy())return;");
  has("if(!m750Due(n)||document.getElementById('m750')||document.getElementById('m1000')||document.getElementById('fgf')",'the 750 gift waits for it');
  has("n.fgs===1||document.getElementById('fgf')||document.getElementById('m1000')||document.getElementById('m50')||",'the founders’ gift waits for it');
  assert.ok(game.indexOf('/* ───────── 1,000-nation gift')>game.indexOf('/* ───────── 750-nation gift'),'the part comes after the 750-nation gift');
});

test('the regalia: six unlocks from the gift alone, the shield and the map colour read from n.m1000',()=>{
  has("const M1000_U=['tn-nacre','c-pearl','e-pearl','t-mille','p-mille','po-pearls'];");
  for(const [id,k] of [['tn-nacre','tinct'],['c-pearl','charge'],['e-pearl','emblem'],['t-mille','title'],['p-mille','pattern'],['po-pearls','pporn']])has(`'${id}':{k:'${k}',`);
  has("'t-mille':{k:'title',n:'of the Thousand',src:'m1000'}");
  assert.equal(count("src:'m1000'"),6,'they come from the gift alone');
  has("UNLOCK_SOURCES.push({earned:n=>m1000Got(n)?M1000_U.slice():[],");
  has("how:id=>M1000_U.includes(id)?'A gift to the nations that were here when Edictum reached 1,000 nations.':null});");
  has("EMBLEMS['e-pearl']='Pearl';if(!CZ_EMBS.includes('e-pearl'))CZ_EMBS.push('e-pearl');CZ_CHB.pearl='a pearl in its shell';");
  /* the shield, and the gift's words with the thousand written out */
  has("CZ_SH_SHOP.heart='sh-heart';CZ_SH_GIFT.baroque=1000;");
  has('const czShGot=(n,s)=>CZ_SH_GIFT[s]===1000?m1000Got(n):CZ_SH_GIFT[s]===750?m750Got(n):');
  has("String(CZ_SH_GIFT[s]).replace(/\\B(?=(\\d{3})+$)/g,',')+' nations'");
  /* Nacre: a tincture whose swatch and field shimmer, the free one in its place where it is not held */
  has("nacre:'argent'}");
  has("t==='nacre'?`url(#${id}nc)`");has("uses('nacre')?czNacreDef(id+'nc',!o.label):''");
  /* the map colour */
  has("c===M750_MC2?M750_MC2N:c===M1000_MC?M1000_MCN:'';");
  has("if(c===M1000_MC)return m1000Got(n);");
  assert.equal(count("if(ctgMcOk(n,M1000_MC))"),2,'the map look card and Customise › Map');
  has('${ny27McSw(n,st)}${m1000McSw(n,st)}','and Settings');
});

test('the map colour as a nation wears it: held only with the regalia, named, never for a computer nation',()=>{
  const ctx=vm.createContext({CTG_MC:{},czHolds:()=>false,M100_MC:'#7A1F5C',M100_MCN:'Triumph Purple',M200_MC:'#8EA4BC',M200_MCN:'Moonstone',M300_MC:'#6E2639',M300_MCN:'Porphyry',m100Got:()=>false,m200Got:()=>false,m300Got:()=>false,
    NY27_MC:'#FF3FA4',NY27_MCN:'Firework Pink',ny27Has:()=>false,M750_MC:'#FFE23B',M750_MCN:'Canary',M750_MC2:'#7FDBE6',M750_MC2N:'Ice Blue',m750Got:()=>false});
  vm.runInContext(cut("const M1000_N=400",'\n')+cut('const m1000Bits=','\n')+cut('const m1000Got=','\n')+cut('const mcGiftName=','\n')+cut('function ctgMcOk(n,c){','\n')+'this.ok=ctgMcOk;this.name=mcGiftName;',ctx);
  assert.equal(ctx.ok({m1000:3},ORCHID),false,'locked before the third box');assert.equal(ctx.ok({m1000:4},ORCHID),true);assert.equal(ctx.ok({m1000:7,npc:1},ORCHID),false);
  assert.equal(ctx.name(ORCHID),'Pearl Orchid');assert.equal(ctx.ok({},'#123456'),true,'any other colour as before');
});

/* every map colour a nation may wear (as the 750 gift's test reads them) */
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
test('Pearl Orchid is a colour of its own: at least 12.5 ΔE from every other map colour, light and dark',()=>{
  const all=mapColours();assert.equal(all.get(ORCHID),'Pearl Orchid');assert.ok(all.size>=30,'every map colour: '+all.size);
  const themes=[...game.matchAll(/--land:(#[0-9a-f]{6});[^\n]*?--terr-a:([.\d]+);/g)].map(m=>[rgb(m[1]),+m[2]]);assert.ok(themes.length>=2,'both themes');
  const comp=(h,[bg,a])=>lab(rgb(h).map((v,i)=>bg[i]*(1-a)+v*a));
  for(const [c,nm] of all){if(c===ORCHID)continue;
    for(const t of themes){const d=Math.hypot(...comp(ORCHID,t).map((v,i)=>v-comp(c,t)[i]));assert.ok(d>=12.5,`Pearl Orchid by ${nm} ${c}: ΔE ${d.toFixed(1)}`);}}
});

test('the Pearl draws clean SVG, an open shell with the pearl between its valves; other charges pass through',()=>{
  const ctx=vm.createContext({czSil:(parts,c,d)=>parts.map(p=>`<path d="${p[0]}" fill="${c}" stroke="${d}"/>`).join(''),czCharge:k=>'base:'+k,czEmblemSVG:e=>'base:'+e,
    czCirc:(x,y,r)=>`M${x-r},${y}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0Z`});
  vm.runInContext(cut('const M1000_PEARL=','\n')+cut("czCharge=(f=>function(k,c,d,flat){\n  if(k!=='pearl')",'})(czCharge);')+'\n'+cut("czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-pearl')",'})(czEmblemSVG);')
    +'\nthis.ch=czCharge;this.em=czEmblemSVG;',ctx);
  const g=ctx.ch('pearl','#ECE6F2','#3A3248');
  assert.ok(g.indexOf('M50,80L13,44')<g.indexOf('M37,42')&&g.indexOf('M37,42')<g.indexOf('M50,93L15,64'),'the back valve, the pearl, then the front valve over it');
  assert.equal((g.match(/fill="#ECE6F2"/g)||[]).length,3,'all three in the charge’s tincture');
  assert.ok(g.includes('fill="#fff" fill-opacity=".5"'),'a glint on the pearl');assert.ok(!/NaN|undefined/.test(g));
  assert.equal(ctx.ch('lion','x','y'),'base:lion');assert.equal(ctx.em('sun',1,2,3,'x'),'base:sun');
  assert.match(ctx.em('e-pearl',150,100,40,'#ff0'),/^<g transform="translate\(100\.00,48\.00\) scale\(1\.0000\)">/,'the emblem centred on the shell');
});

test('the pop-up: six boxes, the regalia and the capsule across, ten bars in a stack, a link to Customise once open',()=>{
  has("const M1000_BOX={1:['supplies','Supplies'],2:['gold bars','Gold bars'],8:['a week of the Chancery Club','A week of the Club'],16:['an achievement','One of the Thousand'],4:['the Pearl regalia','Pearl regalia'],32:['the time capsule','The time capsule']};");
  has("${gift(4,`<ul class=\"m100-list m100-reg m200-reg m1000-reg\">${reg}</ul>`,'8 new things for your arms, flag, card, passport and map','m1000-wide')}");
  has("if(ok)ok.hidden=!!left;if(go)go.hidden=!(b&4);if(lt)lt.hidden=!left;");
  const ctx=vm.createContext({});vm.runInContext(cut('function m1000Bars(){','\n}')+'this.b=m1000Bars();',ctx);
  assert.equal((ctx.b.match(/fill="url\(#m1000au\)"/g)||[]).length,10,'ten bars: four, three, two and one');
  assert.ok(!/NaN|undefined/.test(ctx.b));
  const css=readFileSync(new URL('../game/parts/css/2026-12-17-nation-gift-1000.css',import.meta.url),'utf8');
  assert.ok(css.includes('.m1000 .m100-gift.m1000-wide{grid-column:1/-1}')&&css.includes('.m1000-b4 .m50-rib{background:#8a6fc0}'));
});
