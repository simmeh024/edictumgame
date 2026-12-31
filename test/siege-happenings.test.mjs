import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const cut=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start);return source.slice(start,end);};
const region=cut('function regionHaps(all,now){','\nfunction regionView(');
const fallSource=cut('HAP_REGION_SOURCES.push(now=>{\n  const out=[];for(const F of wrFallsAt(null))','\n/* the region page:');
const DAY=86400000, now=100*DAY;
function feed(falls,all){
  const ctx=vm.createContext({HAP_SOURCES:[],HAP_REGION_SOURCES:[],DAY,wrFallsAt:()=>falls,monIsFirst:()=>false,wrCondSay:()=>'',
    runHooks:(hooks,...args)=>hooks.flatMap(h=>h(...args)),nationLink:(_id,name)=>name,esc:String,REGION:'Reach'});
  vm.runInContext(region+'\n'+fallSource,ctx);
  return ctx.regionHaps(all,now);
}
const nation=(id,mvAt=0)=>({id,n:{name:id,log:[],answered:[],mvAt}});

test('each siege fall appears once regardless of the number of nations',()=>{
  const falls=[{ft:now-DAY,dn:'himavat',an:'Frodavik',cn:'Tripura'},
    {ft:now-DAY,dn:'Other',an:'Frodavik',cn:'Brill',ni:true,nn:'New Brill'},
    {ft:now-31*DAY,dn:'Old',an:'Frodavik'}];
  for(const all of [[],[nation('a')],[nation('a',now),nation('b'),nation('c'),{npc:true,n:{laws:[]}}]]){
    const events=feed(falls,all);
    assert.equal(events.length,2);
    assert.match(events[0].txt,/himavat fell.*Tripura/);
    assert.match(events[1].txt,/Brill.*government fled to New Brill/);
  }
});
