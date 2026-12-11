// The space feed (Operation Initium Maxima, idea 6): every space record of every region, live only in a tab that plays in
// space or looks at it; any other tab reads them once and goes live the moment it needs them. The Moon, Mars and the belt
// are one world for every region, so the records are never narrowed to one region.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const fn=name=>{const i=game.indexOf('\nfunction '+name+'(');assert.ok(i>=0,name);const e=game.indexOf('\n',game.indexOf('{',i));return game.slice(i+1,e);};
/* the block in connect() that starts the feed, run against a stand-in for Firestore */
const block=(()=>{const a=game.indexOf('  let spLive=false;spaceFeed=null;');assert.ok(a>0,'the space feed block');const b=game.indexOf('\n',game.indexOf('  else{spaceFeed=spaceLive;',a));return game.slice(a,b);})();

function gate(S,{obs=false,open=false}={}){
  const c=vm.createContext({S,OBS:obs,spOpen:()=>open});
  vm.runInContext('let spaceFeed=null;'+fn('spaceNeed')+'\n'+fn('spaceFeedCheck')+';this.need=spaceNeed;this.check=spaceFeedCheck;this.set=f=>{spaceFeed=f};this.get=()=>spaceFeed;',c);
  return c;
}

test('a tab needs the live feed when it plays in space, looks at it or observes',()=>{
  const need=(S,o)=>gate(S,o).need();
  assert.equal(need({view:'nation',nation:{name:'A'}}),false,'a nation not in space');
  assert.equal(need({view:'nation',nation:null}),false,'a visitor');
  assert.equal(need({view:'nation',nation:{sp:{moon:{t:1}}}}),true,'a colony or outpost');
  assert.equal(need({view:'nation',nation:{belt:{t:1}}}),true,'a belt voyage');
  assert.equal(need({view:'nation',nation:{name:'A'}},{open:true}),true,'the Space page open to it');
  assert.equal(need({view:'space',nation:{name:'A'}}),true,'on the Space page');
  assert.equal(need({view:'map',nation:null},{obs:true}),true,'an admin observing');
  assert.equal(need({view:'nation',nation:{npc:true,sp:{moon:{t:1}}}}),false,'a computer nation in a player view');
});

test('the check starts the live feed once, and only when it is needed',()=>{
  const S={view:'nation',nation:{name:'A'}},c=gate(S);let n=0;c.set(()=>n++);
  c.check();assert.equal(n,0);assert.ok(c.get(),'still waiting');
  S.view='space';c.check();c.check();assert.equal(n,1);assert.equal(c.get(),null);
  S.view='nation';S.nation.sp={moon:{t:1}};c.check();assert.equal(n,1,'never twice');
});

function connect({need,engaged=true}){
  const calls=[],lazyFeeds=[],lazyOnce=[],qs={docs:[{id:'x'}]};let spaceFeed='old';
  const db={collection:name=>({name,as(){return this;},get:()=>{calls.push('get '+name);return Promise.resolve(qs);}})};
  const c=vm.createContext({db,calls,lazyFeeds,lazyOnce,engaged,none:{docs:[]},spQS:null,shared:()=>calls.push('shared'),spaceNeed:()=>need,
    listen:(q,next)=>{calls.push('listen '+q.name);c.next=next;}});
  Object.defineProperty(c,'spaceFeed',{get:()=>spaceFeed,set:v=>{spaceFeed=v;}});
  vm.runInContext(block,c);
  return {c,calls,qs,lazyOnce,feed:()=>spaceFeed};
}

test('a tab that plays in space listens to every space record at once, as before',()=>{
  const {calls,feed}=connect({need:true});
  assert.deepEqual(calls,['listen space']);assert.equal(feed(),null);
});

test('any other tab reads the records once, without making its region wait, and goes live on demand',async()=>{
  const {c,calls,qs,feed}=connect({need:false});
  assert.deepEqual(c.spQS,{docs:[]},'the region does not wait for space');
  assert.deepEqual(calls,['get space'],'no listener');
  await new Promise(r=>setTimeout(r,0));
  assert.equal(c.spQS,qs);assert.deepEqual(calls,['get space','shared']);
  assert.equal(typeof feed(),'function');feed()();feed()();
  assert.deepEqual(calls,['get space','shared','listen space'],'one listener, however often asked');
});

test('a late one-off read never replaces the live feed',async()=>{
  const {c,calls,feed}=connect({need:false});
  feed()();const live={docs:[]};c.next(live);
  await new Promise(r=>setTimeout(r,0));
  assert.equal(c.spQS,live);assert.deepEqual(calls,['get space','listen space','shared']);
});

test('a visitor who has not touched the page reads nothing until they do',()=>{
  const {calls,lazyOnce}=connect({need:false,engaged:false});
  assert.deepEqual(calls,[]);assert.equal(lazyOnce.length,1);
  assert.match(game,/for\(const f of lazyOnce\.splice\(0\)\)f\(\);/,'engage runs it');
});

test('the space feed is checked at every redraw and at the clock',()=>{
  assert.match(game,/\nrender=\(f=>function\(\)\{if\(spaceFeed\)spaceFeedCheck\(\);/);
  assert.match(game,/\ntick=\(f=>function\(\)\{if\(spaceFeed\)spaceFeedCheck\(\);/);
  assert.equal(game.match(/db\.collection\('space'\)/g).length,2,'one listener, one read, nothing else');
});
