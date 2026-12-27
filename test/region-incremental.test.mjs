// The region's records, rebuilt only where they changed (Operation Initium Maxima, idea 5). The region's listener hands
// over every nation at every save in the region; sharedNow used to decode, normalise and audit all of them each time.
// This runs the real sharedNow (from connect()) and the shim's versions on 1,000 nations and counts the work.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource(),shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8');
const slice=(src,from,to)=>{const i=src.indexOf(from);assert.ok(i>=0,from);const j=src.indexOf(to,i);assert.ok(j>i,to);return src.slice(i,j);};
const rc=slice(game,"const RCX={m:new Map()","RCX.hits=0;RCX.made=0;")+"RCX.hits=0;RCX.made=0;";
const sharedNow=slice(game,'  const sharedNow=()=>{','  reshare=shared;');

function region(N=1000){
  const count={data:0,norm:0,audit:0,spData:0},world={};
  const c=vm.createContext({console,Map,Set,Object,String,Number,JSON,Array,count,
    S:{uid:'me',nation:{updatedAt:1},view:'nation',mode:'world'},engaged:true,hmEngage(){},REG:{id:'meridian'},REG_BY_ID:{meridian:1,frostmarch:1},
    NX:{},OBS:false,PV:false,HIDN:{w:{}},FADE_ID:new WeakMap(),mapPeerAhead:0,mapStale:false,hadMine:true,worldHeardAt:1,ownLatest:null,
    none:{docs:[]},window:{},db:{doc:()=>({get:()=>Promise.resolve({exists:false})})},mod:{},
    hidden:id=>!!(c.mod[id]&&c.mod[id].hidden)&&id!=='me',spKeep(a,raw){if(raw.sp)a.sp=raw.sp;},mapAhead:raw=>raw.map>1,
    normalize(raw){count.norm++;return {...raw};},nxJoin:(raw,x)=>({...raw,...x}),auditNation(){count.audit++;return [];},
    isDormant:n=>!!n.dorm,dormSift(){},mapStaleStop(){},savedAfter:()=>false,syncOwnNation(){},pvLoad:()=>Promise.resolve(),
    NAVU:{qj:null},navQjAgain(){c.searched=(c.searched||0)+1;},setTimeout:f=>f(),
    landTick(){},quietRender(){},updateMapPanel(){},redrawMaps(){},updateFoundLife(){},cuWorldMoved:()=>false,cbOfferLive:()=>false});
  vm.runInContext(rc+'\n'+'var regQS=null,spQS=null;\n'+sharedNow.replace('const sharedNow=','var sharedNow=')+'\nthis.run=sharedNow;this.RCX=RCX;',c);
  const recs=new Map();for(let i=0;i<N;i++)recs.set('n'+i,{reg:'meridian',name:'Nation '+i,pop:i,updatedAt:1000+i,rev:1});
  recs.set('me',{reg:'meridian',name:'Mine',pop:5,updatedAt:5,rev:1});
  const doc=(id,r)=>({id,ver:()=>r.rev+':'+r.updatedAt+':'+(r.pending?'p':''),data:()=>{count.data++;return JSON.parse(JSON.stringify(r));}});
  const space=new Map([['far',{reg:'frostmarch',name:'Far',updatedAt:9,sp:{moon:1}}]]);
  const snap=()=>{c.regQS={docs:[...recs].map(([id,r])=>doc(id,r))};c.spQS={docs:[...space].map(([id,r])=>({id,ver:()=>String(r.updatedAt),data:()=>{count.spData++;return {...r};}}))};c.run();};
  const zero=()=>{for(const k in count)count[k]=0;};
  return {c,recs,space,snap,count,zero};
}

test('an open search is drawn again when a nation comes or goes, not at every save, and a closed one never',()=>{
  const R=region(5);R.snap();assert.equal(R.c.searched,undefined,'no search is open');
  R.c.NAVU.qj={};R.recs.set('n2',{...R.recs.get('n2'),rev:2,updatedAt:5000,pop:77});R.snap();assert.equal(R.c.S.world.n2.pop,77);assert.equal(R.c.searched,undefined,'a save');
  R.recs.set('new',{reg:'meridian',name:'OtherHarbor',pop:1,updatedAt:6000,rev:1});R.snap();assert.equal(R.c.searched,1,'a nation came');
  R.recs.delete('new');R.snap();assert.equal(R.c.searched,2,'it went');
});
test('1,000 nations: the first snapshot builds all of them, a save rebuilds one',()=>{
  const R=region();R.snap();
  assert.equal(R.count.data,1001);assert.equal(R.count.norm,1001);assert.equal(Object.keys(R.c.S.world).length,1001);
  const w1=R.c.S.world,n5=w1.n5;R.zero();
  R.recs.set('n7',{...R.recs.get('n7'),rev:2,updatedAt:5000,pop:77});R.snap();
  assert.deepEqual({...R.count},{data:1,norm:1,audit:1,spData:0},'one record decoded, normalised and audited');
  assert.notEqual(R.c.S.world,w1,'a new world: something changed');assert.equal(R.c.S.world.n7.pop,77);
  assert.equal(R.c.S.world.n5,n5,'the others are the same objects');
});

test('a snapshot with nothing new keeps the very same world, so what is remembered for it stays good',()=>{
  const R=region();R.snap();const w=R.c.S.world,all=R.c.S.worldAll;R.zero();
  R.snap();
  assert.deepEqual({...R.count},{data:0,norm:0,audit:0,spData:0});
  assert.equal(R.c.S.world,w);assert.equal(R.c.S.worldAll,all);
  R.space.set('far',{...R.space.get('far'),updatedAt:10,sp:{moon:2}});R.snap();
  assert.equal(R.count.spData,1,'a space save elsewhere decodes that record alone');assert.equal(R.count.norm,0);
  assert.equal(R.c.S.world,w,'and leaves the region alone');assert.notEqual(R.c.S.worldAll,all);assert.deepEqual(R.c.S.worldAll.far.sp,{moon:2});
});

test('hidden, the nationx half, a newer map and a record that leaves are rebuilt as before',()=>{
  const R=region();R.snap();R.zero();
  R.c.mod.n3={hidden:true};R.snap();
  assert.equal(R.count.norm,1);assert.equal(R.c.S.world.n3,undefined);assert.ok(R.c.HIDN.w.n3,'a hidden nation keeps its land');assert.equal(R.c.S.worldAll.n3,undefined);
  R.zero();R.c.NX.n4={d:{extra:1}};R.snap();
  assert.equal(R.count.norm,1);assert.equal(R.c.S.world.n4.extra,1,'joined with its nationx half');
  R.zero();R.recs.set('n9',{...R.recs.get('n9'),rev:2,map:2});R.snap();
  assert.equal(R.c.S.world.n9,undefined,'a record on a newer map is left out');assert.ok(R.c.mapPeerAhead>0);
  R.recs.delete('n10');R.snap();
  assert.equal(R.c.S.world.n10,undefined);assert.equal(R.c.RCX.m.has('n10'),false,'forgotten');
});

test('my own save, not yet confirmed, then confirmed, is read again each time',()=>{
  const R=region();R.snap();R.zero();
  R.recs.set('me',{...R.recs.get('me'),rev:2,updatedAt:6,pending:true});R.snap();assert.equal(R.count.norm,1);
  R.zero();R.recs.set('me',{...R.recs.get('me'),pending:false});R.snap();assert.equal(R.count.norm,1);
});

test('a record without a version (local play) is decoded every time, as before',()=>{
  const R=region(3);R.snap();R.zero();
  R.c.regQS={docs:[...R.recs].map(([id,r])=>({id,data:()=>{R.count.data++;return {...r};}}))};R.c.run();
  assert.equal(R.count.data,4);assert.equal(R.count.norm,4);
});

test('everything is rebuilt once the kept results are five minutes old',()=>{
  const R=region(10);R.snap();R.zero();R.c.RCX.at-=300001;R.snap();
  assert.equal(R.count.norm,11);R.zero();R.snap();assert.equal(R.count.norm,0);
});

test('the shim gives nations and space records a version without decoding them',()=>{
  const fns=['str','num','millis'].map(n=>slice(shim,'  function '+n+'(','\n')).join('\n');
  const c=vm.createContext({decode:()=>({decoded:true})});
  vm.runInContext(fns+'\n'+slice(shim,'  function snapOf(s) {','  /* The rules allow one nation write')+'\nthis.snapOf=snapOf;',c);
  const fake=(path,f,pending)=>({id:path.split('/')[1],exists:true,ref:{path},metadata:{hasPendingWrites:!!pending},get:k=>f[k],data:()=>{throw new Error('decoded');}});
  const ts={toMillis:()=>1234};
  assert.equal(c.snapOf(fake('nations/a',{rev:3,updatedAt:99,ts})).ver(),'3:99:1234');
  assert.equal(c.snapOf(fake('nations/a',{rev:3,updatedAt:99,ts},true)).ver(),'3:99:1234:p');
  assert.equal(c.snapOf(fake('space/a',{t:5,j:'{"x":1}',reg:'meridian',name:'A'})).ver(),'5:7:meridian:A');
  assert.equal(c.snapOf(fake('boards/meridian/posts/p',{})).ver,undefined,'other collections have none');
  assert.equal(c.snapOf({...fake('nations/a',{}),get:()=>{throw new Error('x');}}).ver(),'','cannot tell: decoded as before');
});

test('with the World map open, the map is told what the records were, and draws only what shows (22 Dec 2026)',()=>{
  const R=region(20),c=R.c,drawn=[];let now=1e12;
  vm.runInContext(slice(game,'const MSV_GAP=',"if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.msv="),Object.assign(c,{QUIET:{owe:false,renders:0},SCROLL_QUIET:200,
    tabPassive:false,Date:{now:()=>now},performance:{now:()=>now},setTimeout:()=>1,clearTimeout(){},mapBusy:()=>false,scrollBusy:()=>false,regBlocked:()=>false,
    document:{hidden:false,querySelectorAll:()=>[{_at:0}]},schedule:()=>drawn.push('map'),updateMapPanel:()=>drawn.push('panel')}));
  /* what the server stamps on a save reaches the page under names that begin with _ (src/shim.js, decode) */
  c.normalize=({rev,pending,...n})=>({...n,_rev:rev,_ts:now});
  c.S.view='map';R.snap();assert.deepEqual(drawn.splice(0),['panel','map'],'the first records');
  const save=(id,more)=>{now+=10000;const r=R.recs.get(id);R.recs.set(id,{...r,rev:r.rev+1,updatedAt:now,...more});R.snap();return drawn.splice(0).join(' ');};
  assert.equal(save('n7',{pop:99}),'','people alone: the record is new, the map is not drawn');assert.equal(c.S.world.n7.pop,99,'the page has it at once');
  assert.equal(save('n7',{claims:[{c:3,t:1}]}),'panel map','land');
  assert.equal(save('me',{name:'Mine II',pending:true}),'','my own save, on its way');
  c.mod.n3={hidden:true};now+=10000;R.snap();assert.deepEqual(drawn.splice(0),['panel','map'],'a nation hidden');
  now+=10000;R.snap();assert.deepEqual(drawn.splice(0),[],'nothing new');
  c.S.view='nation';assert.equal(save('n8',{claims:[{c:4,t:1}]}),'','another page open');
});

test('the stamps on a decoded record all begin with _: one that did not would draw the map at every save (msvSeen)',()=>{
  const d=slice(shim,"    if (col === 'nations') {\n      /* the record, with what the rules checked","    if (col === 'nationx'");
  const put=/Object\.assign\(nd, \{([\s\S]*?)\}\);/.exec(d)[1];const keys=[...put.matchAll(/(?:^|,)\s*([A-Za-z_]+):/g)].map(m=>m[1]);
  assert.ok(keys.length>=5&&keys.every(k=>k[0]==='_'),keys.join());
});
