// Wealth, the gold building group (21 December 2026): the Treasury and the Central Bank move out of Society and the Royal
// Mint out of Leadership into a group of their own, which follows Society in the Build tab's filter and lists. Holds the
// group's place, the moves (the Society two keep their 3 mood, for every retooled line too; the Mint stays the crown's,
// and is listed as Leadership lists it), the load order and the colours.
// Run with: node --test test/wealth-group.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource, partFiles } from '../game/source.mjs';

const source=gameSource();
const PART='js/2026-12-21-wealth.js';
const part=readFileSync('game/parts/'+PART,'utf8');
const css=readFileSync('game/parts/css/2026-12-21-wealth.css','utf8');
const r10=readFileSync('game/parts/js/0270-round-10.js','utf8');
const realCatKeys=r10.slice(r10.indexOf('function bldCatKeys('),r10.indexOf('\n}\n',r10.indexOf('function bldCatKeys('))+3);

/* the real bldCatKeys (0270) with this part over it, on a small world */
function world(ldr,S={}){
  const BUILDINGS={treasury:{n:'Treasury',c:'wealth'},cbank:{n:'Central Bank',c:'wealth'},mint:{n:'Royal Mint',c:'wealth',lead:'crown'},
    housing:{n:'Housing Estates',c:'soc'},palace:{n:'Royal Palace',c:'lead',lead:'crown'},parliament:{n:'Parliament House',c:'lead',lead:'rep'}};
  const ctx={BLD_CATS:[['prod','Production'],['soc','Society'],['def','Defence'],['lead','Leadership'],['won','Wonders']],CX_MOOD_B:{},
    BUILDINGS,S,ldrOf:()=>ldr,popNow:()=>1,bldUnlockAt:()=>0,pgAvailable:()=>true};
  vm.createContext(ctx);vm.runInContext(realCatKeys+'\n'+part,ctx);
  return (cat,done=[],prog=[])=>[...ctx.bldCatKeys(cat,{},{done,prog:prog.map(k=>({k}))})];
}

test('Wealth follows Society in the building groups', ()=>{
  const ctx={BLD_CATS:[['prod','Production'],['soc','Society'],['def','Defence'],['lead','Leadership'],['won','Wonders']],CX_MOOD_B:{hospital:6},bldCatKeys:()=>[]};
  vm.createContext(ctx);vm.runInContext(part,ctx);
  const cats=JSON.parse(JSON.stringify(ctx.BLD_CATS));
  assert.deepEqual(cats.map(c=>c[0]),['prod','soc','wealth','def','lead','won']);
  assert.deepEqual(cats[2],['wealth','Wealth']);
  assert.equal(ctx.CX_MOOD_B.treasury,3,'the Treasury keeps its 3 mood');
  assert.equal(ctx.CX_MOOD_B.cbank,3,'and the Central Bank its');
  assert.equal(ctx.CX_MOOD_B.hospital,6,'the other buildings keep theirs');
});

test('the Treasury and the Central Bank are Wealth buildings, and keep the mood a Society building has', ()=>{
  assert.match(source,/treasury:\{n:'Treasury',c:'wealth',/);
  assert.match(source,/cbank:\{n:'Central Bank',c:'wealth',/);
  assert.match(source,/B\.mood\?\?CX_MOOD_B\[k\]\?\?\(B\.w\?5:B\.c==='soc'\?3:0\)/,'a Society building\'s mood is 3 unless it has its own, so 3 is what they had');
  for(const k of ['treasury','cbank']){
    assert.doesNotMatch(source,new RegExp(k+":\\{n:'[^']*'[^\\n]*\\bmood:"),k+' has no mood of its own to clash with');
    assert.doesNotMatch(source,new RegExp('CX_MOOD_B=\\{[^}]*\\b'+k+':'),'nor an entry in the mood list');
  }
});

test('the Royal Mint and the Stock Exchange are Wealth buildings and still their leadership\'s alone', ()=>{
  assert.match(source,/mint:\{n:'Royal Mint',c:'wealth',lead:'crown',one:1,/);
  assert.match(source,/exchange:\{n:'Stock Exchange',c:'wealth',lead:'free',one:1,/);
  for(const k of ['mint','exchange'])assert.doesNotMatch(source,new RegExp(k+":\\{n:'[^']*'[^\\n]*\\bmood:"),'a Leadership building had no mood by default, nor has it now');
});

test('Wealth lists a leadership building as Leadership does', ()=>{
  const crown=world(['crown']),rep=world(['rep']),repAll=world(['rep'],{ldrAll:true});
  assert.deepEqual(crown('wealth'),['treasury','cbank','mint'],'to the crown, in order');
  assert.deepEqual(rep('wealth'),['treasury','cbank'],'not to another kind of government');
  assert.deepEqual(rep('wealth',['mint']),['treasury','cbank','mint'],'unless the city has it');
  assert.deepEqual(rep('wealth',[],['mint']),['treasury','cbank','mint'],'or it is going up');
  assert.deepEqual(repAll('wealth'),['treasury','cbank','mint'],'or all are shown, last');
  assert.deepEqual(rep('lead'),['parliament'],'Leadership is as it was');
  assert.deepEqual(repAll('lead'),['parliament','palace']);
  assert.deepEqual(rep('soc'),['housing'],'and the rest too');
});

test('the part loads with the game, after the parts it changes', ()=>{
  assert.equal(part.split('\n')[0].startsWith('/*@eager:'),true,'the Build tab needs the group as it renders');
  const files=partFiles(),at=f=>files.findIndex(p=>p.startsWith('js/'+f));
  for(const f of ['0070','0270','0710','1110'])assert(at(f)>=0&&at(f)<files.indexOf(PART),`after ${f}`);
});

test('gold for the group, readable on both themes', ()=>{
  assert.match(css,/^\.bc-wealth\{--bc:#805c0f\}$/m,'light');
  assert.match(css,/:root:not\(\[data-theme="light"\]\) \.bc-wealth\{--bc:#e1bd62\}/,'dark by the system');
  assert.match(css,/:root\[data-theme="dark"\] \.bc-wealth\{--bc:#e1bd62\}/,'dark by choice');
  const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
  const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
  assert(cr('#805c0f','#e8eeeb')>=4.5,'light gold on the light --paper');
  assert(cr('#e1bd62','#0c1615')>=4.5,'dark gold on the dark --paper');
});
