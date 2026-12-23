import {test} from 'node:test';
import assert from 'node:assert/strict';
import {armExile,runExileTimer,prepareExileOutcome,writeExileOutcome,EVENT,EXILE_TITLE,EXILE_TEXT,EXILE_THREAT,EXILE_SATISFIED} from '../functions/haalesh-exile.js';
import {assemblyEngine} from '../functions/assembly-engine.js';
import {EXILE_ID} from '../functions/exile-npc.js';
const now=Date.now(),E=assemblyEngine('cloudspine',[]),current=E.cycle(now),PUB='worldEvents/'+EVENT,PRIVATE='serverEvents/'+EVENT,ROOT='assemblyRegions/cloudspine';
function database(){
 const data=new Map([['worldEvents/dhaluun-cloudspine-v1',{haalesh:{v:1,t:now-864e5}}],[ROOT,{rev:10,haalesh:{v:1,t:now-864e5}}],[ROOT+'/cycles/'+current,{c:current,k:'player-current',ti:'Current vote'}],[ROOT+'/cycles/'+(current+1),{c:current+1,k:'dhaluun-condemnation-v1',ti:'Existing condemnation'}]]),writes=[];
 const doc=path=>({path,get:async()=>snap(path),collection:k=>collection(path+'/'+k)}),snap=path=>({id:path.split('/').at(-1),ref:doc(path),exists:data.has(path),get:k=>data.get(path)?.[k],data:()=>structuredClone(data.get(path))});
 const collection=(path,filters=[],sort=null,limit=Infinity)=>({path,query:true,doc:id=>doc(path+'/'+id),where:(k,op,v)=>collection(path,filters.concat([[k,v]]),sort,limit),orderBy:(k,dir)=>collection(path,filters,[k,dir],limit),limit:n=>collection(path,filters,sort,n),get:async()=>{let docs=[...data.keys()].filter(p=>p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/')&&filters.every(([k,v])=>data.get(p)?.[k]===v)).map(snap);if(sort)docs.sort((a,b)=>(a.get(sort[0])-b.get(sort[0]))*(sort[1]==='desc'?-1:1));docs=docs.slice(0,limit);return {docs,size:docs.length,empty:!docs.length};}});
 return {data,writes,doc,collection,runTransaction:async fn=>{const pending=[],tx={get:r=>r.get(),getAll:async(...r)=>Promise.all(r.map(x=>{assert.equal(x.query,undefined,'getAll receives document refs only');return x.get();})),create:(r,d)=>{assert.ok(!data.has(r.path));pending.push([r.path,d]);},set:(r,d,o)=>pending.push([r.path,o?.merge?{...data.get(r.path),...d}:d]),update:(r,d)=>{assert.ok(data.has(r.path));pending.push([r.path,{...data.get(r.path),...d}]);}};
  const result=await fn(tx);for(const [p,d] of pending){data.set(p,d);writes.push(p);}return result;}};
}
test('the 25-hour server delay writes no public request or nation early, and arming is idempotent',async()=>{
 const db=database(),publishAt=now+25*3600e3;
 assert.equal((await armExile(db,{publishAt,now})).status,'plan');assert.equal(db.writes.length,0);
 assert.equal((await armExile(db,{publishAt,now,apply:true})).status,'armed');assert.equal(db.data.get(PRIVATE).publishAt,publishAt);assert.equal(db.data.has(PUB),false);
 let calls=0;assert.equal((await runExileTimer(db,{now:publishAt-1,settle:async()=>calls++})).status,'waiting');assert.equal(calls,0);assert.equal(db.data.has(PUB),false);
 const count=db.writes.length;assert.equal((await armExile(db,{publishAt,now:publishAt+1000,apply:true})).status,'already-armed');assert.equal(db.writes.length,count);
});
test('the server publishes once at the due time and preserves both the current vote and the queued condemnation',async()=>{
 const db=database(),publishAt=now+25*3600e3,old=structuredClone(db.data.get(ROOT+'/cycles/'+current)),next=structuredClone(db.data.get(ROOT+'/cycles/'+(current+1)));
 await armExile(db,{publishAt,now,apply:true});let calls=0;await runExileTimer(db,{now:publishAt,settle:async()=>calls++});
 const event=db.data.get(PUB);assert.equal(event.phase,'published');assert.equal(event.c,current+2);assert.equal(event.nation,undefined);assert.equal(calls,1);
 assert.deepEqual(db.data.get(ROOT+'/cycles/'+current),old);assert.deepEqual(db.data.get(ROOT+'/cycles/'+(current+1)),next);
 const L=db.data.get(ROOT+'/cycles/'+event.c);assert.equal(L.cat,'exilepetition');assert.equal(L.tx,EXILE_TEXT);assert.equal(L.ti,EXILE_TITLE);assert.ok(!('ok' in L));
 const count=db.writes.length;await runExileTimer(db,{now:publishAt+1000,settle:async()=>calls++});assert.equal(db.writes.length,count);assert.equal(calls,1);
});
function closing(db,ok,{at=now,c=current-1,y=ok?2:0,n=ok?1:2}={}){
 const ends=E.t0(c+1),L={c,k:EVENT,cat:'exilepetition',by:'npc-cloudspine-saaveri',r:'cloudspine',f:at,ok,y,n,dt:'AsmDebate'+String(c).padStart(11,'0')};
 db.data.set(PUB,{v:1,reg:'cloudspine',phase:'published',t:E.t0(c),c,ends});db.data.set(PRIVATE,{v:1,phase:'published',c,ends});db.data.set('cb/cloudspine/posts/'+L.dt,{rc:0});
 return {locks:[L],pending:[],worldNations:[],haalesh:{v:1,t:now-864e5},root:db.doc(ROOT)};
}
for(const [label,y,n] of [['rejection',0,2],['tie',1,1]])test(label+' creates no NPC or territory and posts only Dhaluun’s satisfied reaction, once',async()=>{
 const db=database(),ctx=closing(db,0,{y,n});let allocated=0;
 await db.runTransaction(async tx=>{const out=await prepareExileOutcome(tx,db,ctx,now,{allocate:async()=>allocated++});assert.ok(out);assert.equal(out.nation,null);writeExileOutcome(tx,db,ctx,out,now);});
 assert.equal(allocated,0);assert.equal(db.data.get(PUB).phase,'rejected');assert.equal(db.data.get(PUB).nation,undefined);assert.equal(db.data.get('rchat/cloudspine/chat/'+EVENT+'-result').x,EXILE_SATISFIED);assert.equal(ctx.haalesh.exile,undefined);
 const count=db.writes.length;await db.runTransaction(async tx=>assert.equal(await prepareExileOutcome(tx,db,ctx,now),null));assert.equal(db.writes.length,count);assert.ok(db.writes.every(p=>!p.startsWith('nations/')));
});
test('passage creates the protected NPC descriptor and Haalesh’s threat only after the deadline, once',async()=>{
 const db=database(),ctx=closing(db,1),nation={id:EXILE_ID,map:5,t:now,cap:1,land:[1,2,3,4,5,6,7]};let count=0;
 await db.runTransaction(async tx=>{const out=await prepareExileOutcome(tx,db,ctx,now,{allocate:async()=>{count++;return nation;}});writeExileOutcome(tx,db,ctx,out,now);});
 assert.equal(count,1);assert.equal(db.data.get(PUB).phase,'passed');assert.deepEqual(db.data.get(PUB).nation,nation);assert.equal(ctx.haalesh.exile.id,EXILE_ID);assert.equal(db.data.get('rchat/cloudspine/chat/'+EVENT+'-result').x,EXILE_THREAT);
 await db.runTransaction(async tx=>assert.equal(await prepareExileOutcome(tx,db,ctx,now),null));assert.equal(count,1);
 const early=database(),futureCtx=closing(early,1,{c:current,at:E.t0(current+1)});await early.runTransaction(async tx=>assert.equal(await prepareExileOutcome(tx,early,futureCtx,now,{allocate:async()=>{throw new Error('Must not allocate early.');}}),null));
});
/* The vote passed on 4 December 2026 and the server gave Free Haalesh its seven hexes then, once and for all. The two tests
   that ran the whole game to choose them went on 23 December 2026: that never happens again. */
