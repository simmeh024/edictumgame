// The 300-nation gift (2026-12-02): once Edictum has 300 nations, each of the first three hundred gets a pop-up with
// two boxes, 300 of every material in one and the Tercentenary regalia in the other: three things for Customise (the
// Trecenti card pattern, the Triple arches shield and the Porphyry map colour). The first box opened earns the
// prismatic achievement I Was Here at 300. These checks keep the pieces wired where the game asks for them; the
// browser test (test/milestone-gifts.mjs) opens the boxes and wears the regalia.
// Run with: node --test test/milestone-300.test.mjs
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const at=s=>{const i=game.indexOf(s);assert.ok(i>=0,s);return i;};

test('the gift’s constants come before the colour gate, the shields, the stock limit and the achievement that read them',()=>{
  const k=at("const M300_N=300,M300_MC='#6E2639',M300_MCN='Porphyry';");
  for(const s of ['function ctgMcOk(','const czShOk=','function xsMax(',"achDef('odd','odd-here300'"])assert.ok(at(s)>k,s+' after M300_N');
});

test('the first three hundred: all nations less those founded after this one, 300 or fewer, and only once 300 are there',()=>{
  has('M300.tot>=M300_N&&M300.after!=null&&M300.tot-M300.after<=M300_N');
  has('const M300_EVERY=10*60e3;');
  has("if(M300.f===f&&(M300.after!=null||Date.now()-M300.at<M300_EVERY))return;");
  has("if(!(tot>=M300_N)){M300.tot=tot;M300.after=null;M300.f=f;return;}");
  has("navigator.webdriver&&!window.EDICTUM_M300");
  has('function m300In(n){\n  if(m300Bits(n))return true;');
});

test('the two boxes: bits 1 and 2 of n.m300, kept by the record, the first allowed over the storage limit',()=>{
  has("NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m300)?d.m300&3:0;if(v)n.m300=v;else delete n.m300;});");
  has("(typeof m300Bits==='function'&&m300Bits(n)&1?M300_N:0)",'xsMax allows the supplies above the limit');
  has('for(const r of RES)st[r]=num0(st[r])+M300_N;m.m300=b|1;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;');
  has('const n=S.nation,b=m300Bits(n);if(!m300Due(n)||(b&k))return;','a box gives once');
  assert.ok(!/['"]m300['"]/.test(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8')),'m300 stays in the public half, for other players to see the regalia worn');
});

test('the prismatic achievement: earned with the first box opened',()=>{
  has("achDef('odd','odd-here300','x','I Was Here at 300','Be one of the nations in Edictum when it reached 300 nations, and open one of its gifts.',1,x=>achYes(m300Bits(x.n)>0),{fm:'bool'});");
  assert.equal((game.match(/achDef\('[a-z]+','odd-here300'/g)||[]).length,1,'defined once');
  assert.ok(at("achDef('odd','odd-here300'")>at("achDef('odd','odd-here200'"),'after the one for 200');
});

test('three pieces of regalia: one unlock, the map colour through ctgMcOk and the shield as a milestone gift',()=>{
  has("const M300_U=['p-trecenti'];");
  has("UNLOCKS['p-trecenti']={k:'pattern',n:'Trecenti',src:'m300'};");
  assert.equal((game.match(/src:'m300'/g)||[]).length,1,'it comes from the gift alone');
  has("UNLOCK_SOURCES.push({earned:n=>m300Got(n)?M300_U.slice():[],");
  has("how:id=>M300_U.includes(id)?'A gift to the nations that were here when Edictum reached 300 nations.':null});");
  /* the pattern is drawn */
  has("if(p!=='p-trecenti')return f.apply(this,arguments);",'czPatSVG draws the pattern');
  has('function m300PatBody(seed){');
  /* the map colour: known, gated and offered in all three places a colour is chosen */
  has("const mcGiftName=c=>c===M100_MC?M100_MCN:c===M200_MC?M200_MCN:c===M300_MC?M300_MCN:c===NY27_MC?NY27_MCN:c===M750_MC?M750_MCN:c===M750_MC2?M750_MC2N:c===M1000_MC?M1000_MCN:'';");
  has('function ctgMcOk(n,c){if(c===M100_MC)return m100Got(n);if(c===M200_MC)return m200Got(n);if(c===M300_MC)return m300Got(n);');
  has('${m100McSw(n,st)}${m200McSw(n,st)}${m300McSw(n,st)}','Settings');
  assert.equal(game.split("if(ctgMcOk(n,M300_MC))s+=sw(M300_MC,M300_MCN,'a gift for 300 nations');").length,2,'the Customise colour row');
  has("if(ctgMcOk(n,M300_MC))sws+=sw(M300_MC,M300_MCN,'a gift for 300 nations');",'the map look card');
  /* the shield */
  has("triarch:'Triple arches'");
  has('const CZ_SH_GIFT={royal:50,triumph:100,twin:200,triarch:300,brilliant:750};');
  has('const czShGot=(n,s)=>CZ_SH_GIFT[s]===1000?m1000Got(n):CZ_SH_GIFT[s]===750?m750Got(n):CZ_SH_GIFT[s]===300?m300Got(n):CZ_SH_GIFT[s]===200?m200Got(n):');
  has("case 'triarch':return 'M6,26C6,14");
  has("Edictum reached ${CZ_SH_GIFT[s]===50?'50 players':String(CZ_SH_GIFT[s]).replace(/\\B(?=(\\d{3})+$)/g,',')+' nations'}.`",'a locked gift shield says which milestone gave it, 1,000 with its comma');
});

test('one pop-up at a time: after the three gifts before it, before the founders’ gift and the anniversary',()=>{
  has("if(!m300Due(n)||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m100Busy())return;");
  has("document.getElementById('m200')||document.getElementById('m300')||document.getElementById('m400')||document.getElementById('m500')||document.getElementById('m750')||document.getElementById('ny27')||!fgfOpen()",'the founders’ gift waits for it (and for the 400-nation gift)');
  assert.ok(readFileSync(new URL('../src/anniversary.js',import.meta.url),'utf8').includes("document.getElementById('m200')||document.getElementById('m300')||m100Busy()"),'the anniversary waits for it');
  assert.ok(at('const M300_EVERY=')>at('const M200_EVERY='),'after the 200-nation gift, whose M200 it reads');
});
