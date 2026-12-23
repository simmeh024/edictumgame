// The 400-nation gift (2026-12-06): once Edictum has 400 nations, each of the first four hundred gets a pop-up with four
// boxes: 400 of every material and 2 gold bars; the silver achievement I Was Here at 400; the Quadringenary regalia,
// four things for Customise (the Quadringenti card pattern, the Lapis frame, the Lapis seal, the epithet "of the Four
// Hundred"); and an office pack, five pieces for Redecorate. These checks keep the pieces wired where the game asks for
// them; the browser test (test/milestone-gifts.mjs) opens the boxes, wears the regalia and places a piece.
// Run with: node --test test/milestone-400.test.mjs
import {readFileSync,existsSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const has=(s,why)=>assert.ok(game.includes(s),why||s);
const at=s=>{const i=game.indexOf(s);assert.ok(i>=0,s);return i;};
const dir=new URL('../src/office/',import.meta.url);
const decor=JSON.parse(readFileSync(new URL('decor.json',dir),'utf8'));
const PACK=['c_cd400','m_globe4','m_cake4','m_cup4','m_roll4'];

test('the gift’s constants come before the stock limit and the achievement that read them',()=>{
  const k=at('const M400_N=400,M400_AU=2;');
  for(const s of ['function xsMax(',"achDef('odd','odd-here400'"])assert.ok(at(s)>k,s+' after M400_N');
  has('const m400Bits=n=>n&&Number.isInteger(n.m400)?n.m400&15:0;');
  has('const m400Got=n=>!!n&&!n.npc&&(m400Bits(n)&4)===4;','the regalia come with the third box');
});

test('the first four hundred: all nations less those founded after this one, 400 or fewer, and only once 400 are there',()=>{
  has('M400.tot>=M400_N&&M400.after!=null&&M400.tot-M400.after<=M400_N');
  has('const M400_EVERY=10*60e3,M400_ALL=15;');
  has("if(M400.f===f&&(M400.after!=null||Date.now()-M400.at<M400_EVERY))return;");
  has("if(!(tot>=M400_N)){M400.tot=tot;M400.after=null;M400.f=f;return;}");
  has("navigator.webdriver&&!window.EDICTUM_M400");
  has('function m400In(n){\n  if(m400Bits(n))return true;');
});

test('four boxes: bits 1, 2, 4 and 8 of n.m400, kept by the record, the supplies allowed over the storage limit, with gold',()=>{
  has("NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m400)?d.m400&M400_ALL:0;if(v)n.m400=v;else delete n.m400;});");
  has("(typeof m400Bits==='function'&&m400Bits(n)&1?M400_N:0)",'xsMax allows the supplies above the limit');
  has("if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M400_N;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;rareAdd(m,'gold',M400_AU);}");
  has("const n=S.nation,b=m400Bits(n);if(!m400Due(n)||![1,2,4,8].includes(k)||(b&k))return;",'a box gives once');
  has('m.m400=b|k;');
  has('id="m400-box${k}"','each box has its own id');
  has("closest('#m400-box1,#m400-box2,#m400-box4,#m400-box8,",'and its own click');
  assert.ok(!/['"]m400['"]/.test(readFileSync(new URL('../src/shim.js',import.meta.url),'utf8')),'m400 stays in the public half, for other players to see the regalia and the office worn');
});

test('the silver achievement: earned with the second box',()=>{
  has("achDef('odd','odd-here400','s','I Was Here at 400','Be one of the nations in Edictum when it reached 400 nations, and open the gift with this achievement in it.',1,x=>achYes((m400Bits(x.n)&2)===2),{fm:'bool'});");
  assert.equal((game.match(/achDef\('[a-z]+','odd-here400'/g)||[]).length,1,'defined once');
  assert.ok(at("achDef('odd','odd-here400'")>at("achDef('odd','odd-here300'"),'after the one for 300');
});

test('four pieces of regalia, each an unlock from the gift alone, each drawn',()=>{
  has("const M400_U=['p-quadringenti','f-lapis','s-lapis','t-quadringenti'];");
  for(const id of ['p-quadringenti','f-lapis','s-lapis','t-quadringenti'])has(`'${id}':{k:`);
  assert.equal((game.match(/src:'m400'/g)||[]).length,4,'they come from the gift alone');
  has("UNLOCK_SOURCES.push({earned:n=>m400Got(n)?M400_U.slice():[],");
  has("how:id=>M400_U.includes(id)?'A gift to the nations that were here when Edictum reached 400 nations.':null});");
  has("if(p!=='p-quadringenti')return f.apply(this,arguments);",'czPatSVG draws the pattern');
  has("CZ_FR['f-lapis']=[18,18,264,34];");
  has("if(fr!=='f-lapis')return f.apply(this,arguments);",'czFrameArt draws the frame');
  has("if(s!=='s-lapis')return f.apply(this,arguments);",'czStampArt draws the seal');
  has("for(let i=0;i<16;i++)for(let j=0;j<25;j++)",'four hundred dots on the pattern');
});

test('the office pack: five pieces in the catalogue with their pictures, locked until the fourth box is open',()=>{
  const k=at('const OFC_M4={');
  for(const id of PACK){
    const c=decor.cat[id];assert.ok(c,`${id} in decor.json`);
    assert.equal(c.set,'Four Hundred',`${id}: its set`);assert.equal(c.lock,undefined,`${id} is not an achievement set's`);
    assert.ok(existsSync(new URL(`p_${id}.webp`,dir))&&existsSync(new URL(`th_p_${id}.webp`,dir)),`${id}: its pictures`);
    assert.ok(c.hull&&c.hull.length>=3&&c.w>0&&c.h>0,`${id}: its outline and size`);
    assert.ok(game.indexOf(`  ${id}:['`,k)>k,`${id} in OFC_M4`);
  }
  assert.equal(decor.cat.c_cd400.role,'carpet');
  has('const ofcM4Has=n=>!!n&&Number.isInteger(n.m400)&&(n.m400&8)===8;');
  has('  for(const k of Object.keys(OFC_M4))if(J.cat[k])J.cat[k].m4=1;');
  has('(o.m4&&!ofcM4Has(n))','ofcLk keeps them locked until the box is open');
  has("if(o&&o.m4)return 'A gift to the first 400 nations';");
  has("k.startsWith('m_')&&!c.ed&&!c.m4",'listed in their own section of More, not with the catalogue');
  has('From the 400-nation gift <span class="ofe-edn">');
  assert.ok(+(game.match(/const OFC_DV='(\d+)',/)||[])[1]>=4,'the pictures beside decor.json are fetched afresh');
  /* the section the office tests cut out runs on its own */
  assert.ok(at('const OFC_M4={')<at("\n/* ── the nation's own pieces"),'OFC_M4 sits inside the office section');
});

test('one pop-up at a time: after the gifts before it, and the founders’ gift waits for it',()=>{
  has("if(!m400Due(n)||document.getElementById('m400')||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m300Due(n)&&!M300.later||m100Busy())return;");
  has("document.getElementById('m300')||document.getElementById('m400')||document.getElementById('m500')||document.getElementById('m750')||document.getElementById('ny27')||!fgfOpen()",'the founders’ gift waits for it');
  assert.ok(at('const M400_EVERY=')>at('const M300_EVERY='),'after the 300-nation gift, whose M300 it reads');
});
