import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const cut=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};

test('buildings are no longer clipped to a ceiling',()=>{
  const line=cut('for(const a of agg){a.pr0=','}');
  assert.doesNotMatch(line,/a\.army=/,'army is left as the buildings made it');
  assert.match(line,/a\.growth=softLim\(a\.growth,GROW_LIM,GROW_DBL\)/,'growth keeps its own limit');
});

test('the saved army is calculated from the new nation and its economy',()=>{
  const statement=source.match(/n\.updatedAt=now;n\._dirty=true;S\.nation=n;const e=econOf\(n\);n\.gm=[^;]+;try\{n\.apw=[^;]+;/);assert.ok(statement);
  const old={},n={s:{mil:80}},S={nation:old},e={army:1.42,drill:.05,growth:1.1};
  const ctx=vm.createContext({n,S,now:123,econOf:x=>x===S.nation?e:null,armyPower:x=>x.s.mil*e.army*(1+e.drill),Math});
  vm.runInContext(statement[0]+'}catch(err){}',ctx);
  assert.equal(n.apw,Math.round(80*1.42*1.05*1000)/1000);assert.equal(n.gm,1.1);
});

test('economy lookup recovers a refreshed nation object in the cached territory',()=>{
  const old={},current={},E={byDoc:new Map([[old,0]]),T:{list:[{n:current}]},eff:[{army:1.4}]};
  const ctx=vm.createContext({economy:()=>E});vm.runInContext(cut('function econOf(n){','\nfunction dealsOf('),ctx);
  assert.equal(ctx.econOf(current).army,1.4);assert.equal(E.byDoc.get(current),0);assert.equal(ctx.econOf({}),null);
});

test('the city cache key changes when a retool or upgrade completes within the minute',()=>{
  const b={k:'factory',d:1},n={cities:[{c:1,b:[b]}],pop:1};
  const ctx=vm.createContext({allNations:()=>[{id:'a',n}],ldrMix:h=>h,cityLabel:()=>'',hash:s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return h;},popNow:()=>1,
    cxTier:(_b,t)=>t>=30000?{t:2,ln:'steel'}:{t:1,ln:''},cxUps:(_b,t)=>t>=40000?1:0});
  vm.runInContext(cut('function cityEpochKey(now){','\nlet cityMemo='),ctx);
  assert.notEqual(ctx.cityEpochKey(20000),ctx.cityEpochKey(30000));assert.notEqual(ctx.cityEpochKey(30000),ctx.cityEpochKey(40000));
});

test('census math shows the whole building bonus, uncapped, and the final brigades',()=>{
  const n={budget:{defence:10,other:90},s:{mil:50,sci:50},policies:{}},a={army:1.38,transportArmy:0},e={army:2.38,drill:0};
  const E={byDoc:new Map([[n,0]]),T:{list:[{id:"me"}]},ratio:{iron:[1],oil:[1]},wr3:null};
  const ctx=vm.createContext({ecArmy:()=>1,econOf:()=>e,economy:()=>E,cityState:()=>({agg:[a]}),cabFx:()=>({army:0}),BUDGET:[['defence'],['other']],pol:n=>n.policies,popNow:()=>100,armyMult:()=>1,brig:()=> '31 brigades',esc:String});
  vm.runInContext(cut('function armyCensusMath(n){','\nfunction censusView('),ctx);
  const html=ctx.armyCensusMath(n);assert.match(html,/Buildings \(138%\)/);assert.doesNotMatch(html,/cap/,'no ceiling is claimed any more');assert.match(html,/31 brigades/);assert.match(html,/× 2\.38/);
});
