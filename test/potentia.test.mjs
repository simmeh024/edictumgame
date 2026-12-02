import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const start=source.indexOf('function potentiaParts('),end=source.indexOf('function statVal(',start);
assert.ok(start>=0&&end>start);
const c=vm.createContext({clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),armyPower:n=>n.army,devOf:id=>id==='large'?40:0,popNow:n=>n.pop,areaOf:id=>id==='large'?500:0,AREA_PER_HEX:10,REGION:'Test',esc:String});
vm.runInContext(source.slice(start,end),c);
const stats=Object.fromEntries(['mil','wealth','econ','edu','sci','health','happy','safety','crime','corrupt','culture','tour'].map(k=>[k,50]));
const nation=(id,army=1,pop=5,done=true)=>({id,n:{s:{...stats},army,pop,answered:done?[{o:0}]:[]}});
test('new nations begin at one and power responds to improvements and setbacks',()=>{
  const fresh=nation('fresh',1,5,false),weak=nation('weak'),strong=nation('large',30,50);
  assert.equal(c.potentiaLevel(fresh,0),1);assert.ok(c.potentiaLevel(strong,0)>c.potentiaLevel(weak,0));
  const before=c.potentiaLevel(weak,0);weak.n.s.crime=100;weak.n.s.corrupt=100;assert.ok(c.potentiaLevel(weak,0)<before);
});
test('rarity tracks current regional rank and tied nations share rank',()=>{
  const strong=nation('large',30,50),weak=nation('weak'),tie=nation('tie');
  assert.equal(c.potentiaStanding(strong,[strong,weak,tie],0).name,'Legendarius');
  assert.equal(c.potentiaStanding(weak,[strong,weak,tie],0).rank,2);
  assert.equal(c.potentiaStanding(tie,[strong,weak,tie],0).rank,2);
  const many=Array.from({length:100},(_,i)=>nation('n'+i,200-i,100-i));
  assert.equal(c.potentiaStanding(many[0],many,0).name,'Legendarius');
  assert.notEqual(c.potentiaStanding(many[99],many,0).name,'Legendarius');
});
