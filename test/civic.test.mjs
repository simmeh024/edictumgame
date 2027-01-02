import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import {runCondemnation} from '../tools/admin/dhaluun-assembly.mjs';
import {DH_ASM_EVENT, DH_ASM_REPLY, dhaluunMotion} from '../functions/dhaluun-assembly.js';
import {rcWillowText,RC_WS3_FROM,rcRouteText,RC_ROUTE_FROM} from '../functions/regionchat.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT=process.env.GCLOUD_PROJECT||'demo-edictum', AUTH=process.env.FIREBASE_AUTH_EMULATOR_HOST||'127.0.0.1:9099', FN=process.env.FUNCTIONS_EMULATOR_HOST||'127.0.0.1:5001';
initializeApp({projectId:PROJECT});
const db=getFirestore(), auth=getAuth(), DAY=86400000;
/* a chat line's flag: named by its key (fk) and kept once in chatFlags/{fk} (functions/regionchat.js rcFlagKey, 13 Dec
   2026), never carried on the line itself */
async function lineFlag(line){assert.equal(line.fl,undefined,'no flag on the line itself');assert.match(String(line.fk),/^[\w-]{16}$/);const f=await db.doc('chatFlags/'+line.fk).get();assert.ok(f.exists,'the flag is kept under its key');return JSON.parse(f.get('f'));}
async function sign(method,data){const r=await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data,returnSecureToken:true})});const b=await r.json();assert.ok(r.ok,JSON.stringify(b));return {uid:b.localId||JSON.parse(Buffer.from(b.idToken.split('.')[1],'base64url')).user_id,token:b.idToken};}
async function player(linked=false,old=false,reg='meridian'){
  let p;
  if(linked){const email=`civic-${crypto.randomUUID()}@example.test`,password='test-only-password';await auth.createUser({email,password,emailVerified:true});p=await sign('signInWithPassword',{email,password});}
  else p=await sign('signUp',{});
  await db.doc('nations/'+p.uid).set({v:1,j:JSON.stringify({reg,name:p.uid,pop:10,s:{civil:50,econ:50,pol:50}}),reg,name:p.uid,pop:10,army:1,cl:0,updatedAt:Date.now(),rev:1,ts:new Date()});
  if(old)await age(p,2*DAY);
  return p;
}
async function age(p,ms){const s=await db.doc('nations/'+p.uid).get();await db.doc('accountIdentity/'+p.uid).set({nationAt:Date.now()-ms,nationGeneration:s.createTime.toMillis()},{merge:true});}
async function call(p,service,data){const r=await fetch(`http://${FN}/${PROJECT}/europe-west1/${service}`,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+p.token},body:JSON.stringify({data})});const b=await r.json();if(b.error)throw Object.assign(new Error(b.error.message),{code:b.error.details?.code,status:b.error.status,details:b.error.details});return b.result;}
const civic=(p,d)=>call(p,'civic',d), account=(p,d)=>call(p,'accounts',d);
const code=()=> 'EDC-'+Array.from(crypto.getRandomValues(new Uint8Array(20))).map(n=>n.toString(16).padStart(2,'0')).join('');
const rejects=(p,code)=>assert.rejects(p,e=>e.code===code);
const proposal={op:'propose',title:'A test resolution',body:'A valid protected resolution for the region.',category:'trade',strength:0};

test('Haalesh in the Pact of Eternal Snows cannot be recruited away through the alliance service',async()=>{
  const p=await player(true,true,'cloudspine'),{aid}=await civic(p,{op:'alFound',name:'Snow test '+crypto.randomUUID().slice(0,8)}),root=db.doc('assemblyRegions/cloudspine'),t=Date.now()-1000;
  await root.set({haalesh:{v:1,t},rev:Date.now()},{merge:true});
  await rejects(civic(p,{op:'alInvite',aid,id:'npc-cloudspine-haalesh'}),'al_bloc');
  const state=await civic(p,{op:'state'});assert.equal(state.reg,'cloudspine');assert.equal((await root.get()).get('haalesh').t,t);
  assert.equal((await db.doc('alliances/'+aid).get()).get('npc')['npc-cloudspine-haalesh'],undefined);
});

test('Dhaluun’s condemnation preserves the current vote and its reply posts once in the transaction closing the count',async()=>{
  const p=await player(true,true,'cloudspine'),before=await civic(p,{op:'state'}),root=db.doc('assemblyRegions/cloudspine');
  await db.doc('worldEvents/dhaluun-customs-v1').set({v:1});
  const published=await runCondemnation(db,{apply:true});assert.equal(published.cycle,before.c+1);
  const waiting=await civic(p,{op:'state'});assert.equal(waiting.cur.k,before.cur.k);assert.ok(waiting.locks.some(L=>L.c===before.c+1&&L.k===DH_ASM_EVENT));
  const response=db.doc('rchat/cloudspine/chat/'+DH_ASM_EVENT+'-reply');assert.equal((await response.get()).exists,false);
  // Advance the fixture's protected lock to a past cycle; the real callable must do the closing writes.
  const previous=dhaluunMotion(before.c-1,before.t0-2*DAY),topic=db.doc('cb/cloudspine/posts/'+previous.dt);
  await db.doc(root.path+'/cycles/'+published.cycle).delete();
  await db.doc(root.path+'/cycles/'+previous.c).set(previous);
  await topic.set({a:previous.by,nm:'Saaveri',rg:'cloudspine',ti:previous.ti,x:previous.tx,tg:'assembly',t:before.t0-2*DAY,la:before.t0-2*DAY,rc:0});
  await root.set({rev:waiting.c+1000},{merge:true});
  const closed=await civic(p,{op:'state'}),final=closed.locks.find(L=>L.k===DH_ASM_EVENT);assert.ok(final.f);assert.equal(final.c,previous.c);
  assert.equal((await response.get()).get('x'),DH_ASM_REPLY);assert.equal((await topic.collection('posts').get()).size,1);assert.equal((await topic.get()).get('rc'),1);
  assert.equal((await db.doc('worldEvents/'+DH_ASM_EVENT).get()).get('passed'),!!final.ok);
  const first=(await response.get()).get('t');await civic(p,{op:'state'});assert.equal((await response.get()).get('t'),first);assert.equal((await topic.collection('posts').get()).size,1);
});

test('chat delegate lookup reaches the real callable and follows protected leadership across regions',async()=>{
  const a=await player(true,true,'coralreach'),b=await player(true,true,'coralreach'),reader=await player();
  const state=await civic(a,{op:'endorse',target:b.uid,on:true});assert.ok(state.D);
  const ids=[a.uid,b.uid,reader.uid],before=(await db.doc('assemblyRegions/coralreach').get()).updateTime.toMillis();
  const result=await civic(reader,{op:'chatDelegates',ids,reg:'meridian',delegate:reader.uid});
  assert.deepEqual(Object.keys(result),['badges']);
  assert.deepEqual(result.badges,Object.fromEntries(ids.map(id=>[id,id===state.D.id?'coralreach':''])));
  assert.equal((await db.doc('assemblyRegions/coralreach').get()).updateTime.toMillis(),before,'lookup does not write political records');
  /* a former delegate loses the mark once the server's ten minutes are over: test/chat-delegates.test.mjs */
  await assert.rejects(civic(reader,{op:'chatDelegates',ids:['../private']}),e=>e.status==='INVALID_ARGUMENT');
});

test('Guest and young Registered Nations can read, but cannot bypass the 24-hour Assembly gate',async()=>{
  const g=await player(), r=await player(true);
  const gs=await civic(g,{op:'state'});assert.equal(gs.account.kind,'guest');assert.ok(gs.cur);assert.equal(gs.account.joined,undefined);
  await rejects(civic(g,proposal),'summons_required');
  await rejects(civic(r,proposal),'nation_too_young');
  const s=await db.doc('nations/'+r.uid).get(),n=JSON.parse(s.get('j'));n.founded=1;n.asm={v:[{c:gs.c,k:gs.cur.k,v:1,t:1}],p:{...proposal,t:1}};
  await s.ref.update({j:JSON.stringify(n)});
  await rejects(civic(r,{op:'vote',cycle:gs.c,key:gs.cur.k,vote:1}),'nation_too_young');
  assert.equal((await civic(g,{op:'state'})).recs.find(x=>x.id===r.uid).n.asm.p,undefined);
});

/* the Assembly's summons (game/edictum.html, ASJ; functions/civic.js, asjAt): a guest that answered it, n.asj in its saved
   nation, sits as any member does from the later of its answer and its first day, but never in the chair */
async function summoned(p,t=Date.now()-60000){const s=await db.doc('nations/'+p.uid).get(),n=JSON.parse(s.get('j'));n.asj={t,k:3};await s.ref.update({j:JSON.stringify(n),ts:new Date()});}
test('A Guest Nation that answered the summons votes, proposes and endorses, but is never endorsed, appointed or Delegate',async()=>{
  const reg='jadeterraces',g=await player(false,true,reg),P=await Promise.all([0,1].map(()=>player(true,true,reg)));
  const before=await civic(g,{op:'state'});assert.equal(before.account.eligible,false);assert.equal(before.recs.find(x=>x.id===g.uid).n.civicAt,0);
  await rejects(civic(g,proposal),'summons_required');
  await summoned(g);
  const st=await civic(g,{op:'state'}),me=st.recs.find(x=>x.id===g.uid);
  assert.equal(st.account.kind,'guest');assert.equal(st.account.joined,1);assert.equal(st.account.eligible,true);
  assert.ok(me.n.civicAt>0&&me.n.civicAt<=Date.now());assert.equal(me.n.gu,1);
  assert.equal(st.recs.find(x=>x.id===P[0].uid).n.gu,undefined,'a Registered Nation is no guest');
  await civic(g,{op:'vote',cycle:st.c,key:st.cur.k,vote:1});
  const votes=await db.collection(`assemblyRegions/${reg}/cycles/${st.c}/votes`).where('uid','==',g.uid).get();assert.equal(votes.size,1);
  assert.ok((await civic(g,{...proposal,title:'A resolution from a guest'})).recs.find(x=>x.id===g.uid).n.asm.p);
  /* the guest endorses a Registered Nation; nobody endorses the guest, alone or in a batch */
  await civic(g,{op:'endorse',target:P[0].uid,on:true});
  await rejects(civic(P[1],{op:'endorse',target:g.uid,on:true}),'guest_chair');
  const st1=await civic(P[1],{op:'endorse',target:P[0].uid,on:true});
  assert.ok(st1.D);assert.notEqual(st1.D.id,g.uid,'a guest never holds the chair');
  assert.ok(!st1.npc.some(b=>b.player===g.uid),'no computer nation backs a guest');
  /* nor a post of the chair */
  const lead=P.find(p=>p.uid===st1.D.id);
  if(lead)await rejects(civic(lead,{op:'cabinet',post:'h',target:g.uid}),'guest_chair');
  /* linked, it may stand: the next view drops the guest's mark */
  await auth.updateUser(g.uid,{email:`seated-${crypto.randomUUID()}@example.test`,emailVerified:true,password:'test-only-password'});
  const linked=await civic(g,{op:'state'});assert.equal(linked.account.kind,'registered');assert.equal(linked.recs.find(x=>x.id===g.uid).n.gu,undefined);
});

test('A young guest that answered the summons sits from its first day; an answer dated ahead counts from its save',async()=>{
  const g=await player(false,false,'lanterncoast');await summoned(g);
  const st=await civic(g,{op:'state'});assert.equal(st.account.joined,1);assert.equal(st.account.eligible,false);assert.ok(st.account.readyAt>Date.now()+DAY-60000);
  await rejects(civic(g,proposal),'nation_too_young');
  const o=await player(false,true,'lanterncoast');await summoned(o,Date.now()+30*DAY);
  const so=await civic(o,{op:'state'});assert.equal(so.account.eligible,true,"the page’s clock cannot push the seat away");
  assert.ok(so.recs.find(x=>x.id===o.uid).n.civicAt<=Date.now());
});

test('Protected votes have a fixed voter, one record per cycle, and reject stale votes',async()=>{
  const r=await player(true,true), state=await civic(r,{op:'state'});
  await civic(r,{op:'vote',cycle:state.c,key:state.cur.k,vote:1,uid:'forged',weight:9000,t:1});
  await civic(r,{op:'vote',cycle:state.c,key:state.cur.k,vote:-1});
  const path=`assemblyRegions/meridian/cycles/${state.c}/votes`, docs=await db.collection(path).where('uid','==',r.uid).get();
  assert.equal(docs.size,1);assert.equal(docs.docs[0].id,r.uid);assert.equal(docs.docs[0].get('value'),-1);assert.ok(docs.docs[0].get('at')>Date.now()-60000);assert.equal(docs.docs[0].get('weight'),undefined);
  await rejects(civic(r,{op:'vote',cycle:state.c-1,key:state.cur.k,vote:1}),'vote_closed');
  await assert.rejects(civic(r,{op:'vote',cycle:state.c,key:state.cur.k,vote:7}));
});

test('Proposals, endorsements and Delegate privileges use the same protected identity',async()=>{
  const a=await player(true,true,'frostmarch'), b=await player(true,true,'frostmarch');
  const result=await civic(a,proposal);assert.equal(result.own.p.ti,proposal.title);
  await rejects(civic(a,proposal),'proposal_exists');
  await civic(a,{...proposal,edit:true,title:'A revised resolution',category:'arms',strength:1});
  const actor=(await db.doc(`assemblyRegions/frostmarch/actors/${a.uid}`).get()).get('record');assert.equal(actor.p.c,'trade');assert.equal(actor.p.g,0);
  const observer=result.D?.id===a.uid?b:a;await rejects(civic(observer,{op:'message',message:'Forged Delegate message'}),'delegate_required');
  const endorsed=await civic(b,{op:'endorse',target:a.uid,on:true});assert.ok(endorsed.D);const leader=endorsed.D.id===a.uid?a:b;
  await civic(leader,{op:'message',message:'A protected Delegate message'});
  await rejects(civic(leader,{op:'message',message:'Too soon'}),'message_cooldown');
  await civic(b,{op:'endorse',target:a.uid,on:false});
  await rejects(civic(b,{op:'endorse',target:a.uid,on:true}),'endorsement_cooldown');
  await civic(a,{op:'withdraw'});
  await rejects(civic(a,proposal),'proposal_cooldown');
  const docs=await db.collection('assemblyRegions/frostmarch/proposals').where('uid','==',a.uid).get();assert.equal(docs.size,1);assert.equal(docs.docs[0].get('status'),'withdrawn');
});

test('The Delegate’s powers: the order of the day, the cabinet, the veto and an emergency session, each checked at the backend',async()=>{
  const reg='longvalley',P=await Promise.all([0,1,2].map(()=>player(true,true,reg)));
  /* everybody endorses the first; the chair is whoever the count gives it to (computer nations back the lowest id) */
  await civic(P[1],{op:'endorse',target:P[0].uid,on:true});const st0=await civic(P[2],{op:'endorse',target:P[0].uid,on:true});
  assert.ok(st0.D);const lead=P.find(p=>p.uid===st0.D.id),rest=P.filter(p=>p!==lead),[h,o]=rest;
  /* the order of the day: the Delegate's alone, once a cycle */
  await rejects(civic(h,{op:'order',order:'markets'}),'delegate_required');
  await assert.rejects(civic(lead,{op:'order',order:'free-money'}));
  const od=await civic(lead,{op:'order',order:'markets'});assert.equal(od.od.o,'markets');assert.equal(od.od.by,lead.uid);
  await rejects(civic(lead,{op:'order',order:'muster'}),'order_given');
  /* the cabinet: a Herald posts the message into the Delegate's record, but sets no agenda; it may give up the post */
  await rejects(civic(h,{op:'cabinet',post:'h',target:o.uid}),'delegate_required');
  const cb=await civic(lead,{op:'cabinet',post:'h',target:h.uid});assert.equal(cb.cab.h,h.uid);
  await rejects(civic(lead,{op:'cabinet',post:'e',target:h.uid}),'post_taken');
  await civic(h,{op:'message',message:'A word from the Herald'});
  const rec=(await db.doc(`assemblyRegions/${reg}/actors/${lead.uid}`).get()).get('record');assert.equal(rec.m.x,'A word from the Herald');assert.equal(rec.m.by,h.uid);assert.equal(rec.m.bp,'h');
  await rejects(civic(h,{op:'agenda',key:'nothing~0'}),'delegate_required');
  const q=await civic(h,{op:'quitpost'});assert.equal(q.cab.h,'');
  await rejects(civic(h,{op:'quitpost'}),'no_post');
  /* the veto: on the resolution at the vote, once; a member cannot */
  const st=await civic(o,{op:'state'});
  if(st.cur&&st.cur.by!==lead.uid&&Date.now()<st.t1){
    await rejects(civic(o,{op:'veto',key:st.cur.k,cycle:st.c}),'delegate_required');
    const v=await civic(lead,{op:'veto',key:st.cur.k,cycle:st.c});assert.equal(v.V.vt,lead.uid);
    await rejects(civic(lead,{op:'veto',key:st.cur.k,cycle:st.c}),'veto_done');
  }
  /* an emergency session on a waiting proposal: the Delegate's, once a week, a day long, closing before the cycle */
  const mine=await civic(o,{...proposal,title:'An urgent resolution'}),key=o.uid+'~'+Math.round(mine.own.p.t).toString(36);
  await rejects(civic(o,{op:'emergency',key}),'delegate_required');
  if(st.t1-Date.now()>86400000+60000){
    const em=await civic(lead,{op:'emergency',key});assert.equal(em.E.k,key);assert.equal(em.E.et1-em.E.et0,86400000);assert.equal(em.E.cd,lead.uid);
    await rejects(civic(lead,{op:'emergency',key}),'invalid_target');
    const ev=await civic(o,{op:'vote',cycle:em.c,key,vote:1});assert.ok(ev.EV.y>=1);
    assert.equal((await db.doc(`assemblyRegions/${reg}/cycles/${em.c}/votes/${o.uid}`).get()).exists,false,'an emergency vote does not overwrite the cycle vote record');
    await rejects(civic(o,{op:'withdraw'}),'proposal_locked');
  }else await rejects(civic(lead,{op:'emergency',key}),'em_late');
});

test('Assembly round three: standing instructions, a lent vote, endorsing at once, decisions for the region and the identity a count sets',async()=>{
  const reg='mistral',a=await player(true,true,reg),b=await player(true,true,reg),c=await player(true,true,reg);
  for(const p of [a,b,c])await age(p,10*DAY);
  let out=await civic(a,{op:'standing',si:{env:1,trade:-1,bogus:1,exilepetition:1,regmotto:0,arms:7}});
  assert.deepEqual(out.own.si,{env:1,trade:-1,regmotto:0});assert.ok(out.own.sit>0);
  out=await civic(a,{op:'standing',si:{}});assert.equal(out.own.si,undefined);
  await assert.rejects(civic(a,{op:'standing',si:[1]}));
  await rejects(civic(a,{op:'proxy',target:a.uid}),'invalid_target');
  await rejects(civic(a,{op:'proxy',target:'nobody'}),'invalid_target');
  out=await civic(a,{op:'proxy',target:b.uid});assert.equal(out.own.px.u,b.uid);
  const st=await civic(b,{op:'state'});
  if(st.cur){await civic(b,{op:'vote',cycle:st.c,key:st.cur.k,vote:-1});const v=await civic(a,{op:'state'}),r=v.V.rows.find(x=>x.id===a.uid);assert.equal(r.v,-1);assert.equal(r.vb,'p');assert.equal(r.pf,b.uid);}
  out=await civic(a,{op:'proxy',target:''});assert.equal(out.own.px,undefined);
  out=await civic(c,{op:'endorseMany',targets:[a.uid,b.uid,c.uid,'nobody',a.uid]});
  assert.deepEqual(out.own.e.filter(e=>!e.w).map(e=>e.i).sort(),[a.uid,b.uid].sort());
  await rejects(civic(c,{op:'endorseMany',targets:[a.uid]}),'invalid_target');
  await assert.rejects(civic(c,{op:'endorseMany',targets:[]}));
  await rejects(civic(a,{op:'propose',title:'Under One Banner',body:'One flag for the region.',category:'regbanner',strength:1,banner:'nobody'}),'invalid_target');
  await assert.rejects(civic(a,{op:'propose',title:'Founders Day',body:'A day for the region.',category:'regday',strength:0,month:2,day:30}));
  out=await civic(a,{op:'propose',title:'Founders Day',body:'A day for the region.',category:'regday',strength:1,month:3,day:21});
  assert.deepEqual(out.own.p.dy,{m:3,d:21});assert.equal(out.own.p.g,0,'a decision for the region has no strength');
  out=await civic(b,{op:'propose',title:'Under One Banner',body:'One flag for the region.',category:'regbanner',strength:0,banner:a.uid});
  assert.equal(out.own.p.bf,a.uid);assert.equal(out.own.p.bfn,a.uid);
  /* the region's script (docs/script-studio.md) is one that a nation of the region designed: none has here */
  await rejects(civic(c,{op:'propose',title:'One Region, One Hand',body:'One script for the region.',category:'regscript',strength:0,banner:a.uid}),'invalid_target');
  /* the region's trunk line (docs/region-ventures.md part 3): two different nations of the region at its ends, kept with
     their names as the server reads them; never a nation of another region, the same one twice, or one end alone */
  const iron={op:'propose',title:'The Iron Road',body:'One railway across the region.',category:'regtrunk',strength:1};
  for(const ends of [undefined,[],[a.uid],[a.uid,a.uid],[a.uid,'nobody'],[a.uid,'npc-tarrow'],[a.uid,{id:b.uid}]])await rejects(civic(c,{...iron,ends}),'invalid_target');
  out=await civic(c,{...iron,ends:[a.uid,b.uid],ta:'x',tan:'A forged name'});
  assert.equal(out.own.p.c,'regtrunk');assert.equal(out.own.p.ta,a.uid);assert.equal(out.own.p.tb,b.uid);assert.equal(out.own.p.tan,a.uid);assert.equal(out.own.p.tbn,b.uid);assert.equal(out.own.p.g,0);
  /* a motto passed in the last cycle: the three members voted for it; the callable closes the count and sets the motto.
     The cycle before it passed a trunk line, whose charter is set the same way */
  const root=db.doc('assemblyRegions/'+reg),prev=st.c-1,t0=st.t0-3*DAY,L={c:prev,k:'motto-test',ti:'Steady as the Hills',tx:'A motto for the region.',cat:'regmotto',g:0,by:a.uid,bn:'A',w:'s',lt:t0+1000};
  const TL={...L,c:prev-1,k:'trunk-test',ti:'The Mistral Trunk Line',tx:'A railway for the region.',cat:'regtrunk',lt:t0-3*DAY+1000,ta:a.uid,tb:b.uid,tan:'A',tbn:'B'};
  /* and the one before that the region's script: the nation's own by then, kept as it was when the count closed */
  const SC={...L,c:prev-2,k:'script-test',ti:'One Region, One Hand',tx:'One script for the region.',cat:'regscript',lt:t0-6*DAY+1000,bf:a.uid,bfn:'A'},an=JSON.parse((await db.doc('nations/'+a.uid).get()).get('j'));
  await db.doc('nations/'+a.uid).update({j:JSON.stringify({...an,seed:'tern',scr:{s:77,f:'cord',ink:'#3a6b2f'}})});
  await db.doc(root.path+'/cycles/'+prev).set(L);await db.doc(root.path+'/cycles/'+(prev-1)).set(TL);await db.doc(root.path+'/cycles/'+(prev-2)).set(SC);
  for(const p of [a,b,c]){const ref=db.doc(root.path+'/actors/'+p.uid),rec=(await ref.get()).get('record');await ref.update({record:{...rec,v:[...(rec.v||[]),{c:prev-2,k:SC.k,v:1,t:t0-5*DAY},{c:prev-1,k:TL.k,v:1,t:t0-2*DAY},{c:prev,k:L.k,v:1,t:t0+DAY}]}});}
  await root.set({rev:st.c+5000},{merge:true});
  const closed=await civic(a,{op:'state'}),fin=closed.locks.find(x=>x.k==='motto-test');assert.ok(fin.f);assert.equal(fin.ok,1);
  const id=(await db.doc('regionIdentity/'+reg).get()).data();assert.equal(id.mo.x,'Steady as the Hills');assert.equal(id.mo.c,prev);assert.equal(id.mo.by,a.uid);
  assert.deepEqual(id.tl,{a:a.uid,b:b.uid,na:'A',nb:'B',ti:'The Mistral Trunk Line',c:prev-1,by:a.uid,bn:'A',t:t0},'the charter, in force from the close of its count');
  assert.deepEqual(id.sc,{id:a.uid,nm:a.uid,scr:{s:77,f:'cord',ink:'#3a6b2f',k:'tern'},c:prev-2,by:a.uid,bn:'A',t:t0-3*DAY},'the script, with the seed its other numbers follow from');
  assert.ok(closed.recs.every(r=>!r.n.scr),'the answer leaves the scripts out: the page has them');
  const d=await player(true,true,reg);await age(d,10*DAY);out=await civic(d,{op:'propose',title:'One Region, One Hand',body:'One script for the region.',category:'regscript',strength:1,banner:a.uid});
  assert.equal(out.own.p.bf,a.uid);assert.equal(out.own.p.bfn,a.uid);assert.equal(out.own.p.g,0);
  const book=(await db.doc(root.path+'/asmBook/'+prev).get()).data();assert.deepEqual(book.bk,undefined);assert.equal(book.vm[a.uid],1);
});

test('Bans, moderation and disabled regions block sensitive actions at the backend',async()=>{
  const r=await player(true,true);
  await db.doc('mod/'+r.uid).set({hidden:true});const observer=await player();assert.ok(!(await civic(observer,{op:'state'})).recs.some(x=>x.id===r.uid));assert.equal((await civic(r,{op:'state'})).account.eligible,false);await rejects(civic(r,proposal),'moderated');
  await db.doc('mod/'+r.uid).delete();await db.doc('bans/'+r.uid).set({t:Date.now()});await rejects(civic(r,{op:'topic',text:'Bypass attempt'}),'banned');
  await db.doc('bans/'+r.uid).delete();await db.doc('regionStatus/meridian').set({enabled:false});
  try{await rejects(civic(r,proposal),'region_disabled');}finally{await db.doc('regionStatus/meridian').delete();}
});

test('Region board topics are open to a guest and remain paced',async()=>{
  const g=await player(),r=await player(true);
  const byGuest=await civic(g,{op:'topic',text:'Guest topic'});assert.equal((await db.doc('boards/meridian/posts/'+byGuest.id).get()).get('a'),g.uid);
  const posted=await civic(r,{op:'topic',text:'Registered topic'});assert.equal((await db.doc('boards/meridian/posts/'+posted.id).get()).get('a'),r.uid);
  await assert.rejects(civic(r,{op:'topic',text:'Too soon'}),e=>e.status==='RESOURCE_EXHAUSTED');
});

test('Development news: a guest comments and votes in a poll like any nation, once',async()=>{
  const g=await player(),post='GuestNews'+crypto.randomUUID().replace(/-/g,'').slice(0,11);
  await db.doc('devnews/'+post).set({pub:true,ti:'A poll',t:Date.now(),pl:{q:'Which first?',o:['Roads','Rails'],m:1}});
  const c=await civic(g,{op:'newsComment',post,text:'Roads, please.'});
  assert.equal((await db.doc(`devnews/${post}/posts/${c.id}`).get()).get('a'),g.uid);
  const v=await civic(g,{op:'newsVote',post,o:0});assert.deepEqual(v.v,[1,0]);assert.equal(v.vn,1);
  await rejects(civic(g,{op:'newsVote',post,o:1}),'poll_voted');
});

test('Ordinary saves cannot inject politics or declare Guest PvP wars; an old save’s alliance passes for a guest too',async()=>{
  const g=await player(), r=await player(true), other=await player();
  const record={reg:'meridian',name:g.uid,pop:10,army:1,cl:0,updatedAt:Date.now()}, n={reg:'meridian',name:g.uid,pop:10};
  const save=n=>civic(g,{op:'authorizeSave',record:{...record,j:JSON.stringify(n)},rev:1});
  assert.ok((await save(n)).permit);
  await assert.rejects(save({...n,asm:{v:[{v:1}]}}),e=>e.status==='INVALID_ARGUMENT');
  assert.ok((await save({...n,alli:{name:'Guest alliance',t:Date.now()}})).permit);
  await rejects(save({...n,wars:{[other.uid]:{t:Date.now()}}}),'registration_required');
  assert.ok((await save({...n,wars:{'npc-vellmark':{t:Date.now()}}})).permit);
  await rejects(save({...n,wars:{'npc-fake':{t:Date.now()}}}),'registration_required');
  await rejects(civic(r,{op:'authorizeSave',record:{...record,name:r.uid,j:JSON.stringify({...n,name:r.uid})},rev:0}),'save_conflict');
});

test('A save that asks (cap) has its headline population held to what the rules allow by the server clock',async()=>{
  /* the last save 30 minutes ago at 10 million: the rules then allow about 10.125 (x1.35 a day plus 3 million a day) */
  const g=await player(),at=Date.now()-30*60000;await db.doc('nations/'+g.uid).update({ts:new Date(at)});
  const save=(pop,extra={})=>civic(g,{op:'authorizeSave',record:{reg:'meridian',name:g.uid,pop,army:1,cl:0,updatedAt:Date.now(),j:JSON.stringify({reg:'meridian',name:g.uid,pop})},rev:1,...extra});
  const permitPop=async r=>(await db.doc('nationPermits/'+g.uid+'/requests/'+r.permit).get()).get('pop');
  const held=await save(10.2,{cap:1}),most=d=>10*Math.pow(1.35,d)+3*d;
  assert.ok(held.pop<10.2&&held.pop>=most(30/1440)-0.0002&&held.pop<=most((Date.now()-at)/864e5)+0.0001,String(held.pop));
  assert.equal(await permitPop(held),held.pop,'the permit names the held number, the one the rules compare');
  assert.equal(JSON.parse(held.j).pop,10.2,'the record keeps the game’s number');
  assert.equal((await save(10.05,{cap:1})).pop,10.05,'within the allowance: as sent');
  const jump=await save(100,{cap:1});
  assert.ok(jump.pop>=most(30/1440)-0.0002&&jump.pop<=most((Date.now()-at)/864e5)+0.0001,'beyond an hour of clock difference: held to the same most, '+jump.pop);
  assert.equal(JSON.parse(jump.j).pop,jump.pop,'and the record says the held number too');
  const old=await save(10.2);assert.equal(old.pop,10.2,'a page from before (no cap): as sent');assert.equal(await permitPop(old),10.2);
});

test('An initially issued hashed code recovers the original Guest UID, never registration',async()=>{
  const g=await player(), visitor=await player(), secret=code();
  assert.equal((await account(g,{op:'status'})).recoveryIssued,false);
  await account(g,{op:'issue',code:secret});await account(g,{op:'issue',code:secret});
  await rejects(account(g,{op:'issue',code:code()}),'already_issued');
  const a=await db.doc('accountIdentity/'+g.uid).get();assert.match(a.get('recoveryHash'),/^[a-f0-9]{64}$/);
  const s=await db.doc('guestRecovery/'+a.get('recoveryHash')).get();assert.equal(s.get('code'),undefined);assert.equal(s.get('uid'),g.uid);
  const recovered=await account(visitor,{op:'recover',code:secret.toLowerCase()});const session=await sign('signInWithCustomToken',{token:recovered.token});assert.equal(session.uid,g.uid);
  assert.equal((await account(session,{op:'status'})).kind,'guest');await rejects(civic(session,proposal),'summons_required');
  await rejects(account(visitor,{op:'recover',code:code()}),'invalid_recovery');
});

test('A linked or deleted nation cannot be recovered by a former Guest code; a linked one says how it signs in',async()=>{
  const g=await player(), visitor=await player(), secret=code();await account(g,{op:'issue',code:secret});
  const email=`linked-${crypto.randomUUID()}@example.test`;
  await auth.updateUser(g.uid,{email,emailVerified:true,password:'test-only-password'});
  /* its own code, but the nation has linked a sign-in since: named, with the ways it signs in, never the address */
  let said='';
  await assert.rejects(account(visitor,{op:'recover',code:secret}),e=>{said=e.message;return e.code==='recovery_linked';});
  assert.ok(said.includes(`“${g.uid}” now signs in with your email address`),said);
  assert.ok(said.includes('with “Continue with email”'),said);
  assert.ok(!said.includes(email)&&!said.includes('@'),said);
  /* Google and Discord too, in the order of the game's sign-in buttons */
  await auth.updateUser(g.uid,{providerToLink:{providerId:'google.com',uid:'g-'+g.uid,email}});await auth.setCustomUserClaims(g.uid,{dc:'1234'});
  await assert.rejects(account(visitor,{op:'recover',code:secret}),e=>{said=e.message;return e.code==='recovery_linked';});
  assert.ok(said.includes('now signs in with Google, Discord or your email address'),said);
  assert.ok(said.includes('with “Continue with Google”, “Continue with Discord” or “Continue with email”'),said);
  /* and Microsoft, after Discord as on the buttons */
  await auth.updateUser(g.uid,{providerToLink:{providerId:'microsoft.com',uid:'m-'+g.uid,email}});
  await assert.rejects(account(visitor,{op:'recover',code:secret}),e=>{said=e.message;return e.code==='recovery_linked';});
  assert.ok(said.includes('now signs in with Google, Discord, Microsoft or your email address'),said);
  assert.ok(said.includes('“Continue with Discord”, “Continue with Microsoft” or “Continue with email”'),said);
  /* a guessed code still reads as invalid */
  await rejects(account(visitor,{op:'recover',code:code()}),'invalid_recovery');
  const h=await player(), next=code();await account(h,{op:'issue',code:next});await db.doc('nations/'+h.uid).delete();await rejects(account(visitor,{op:'recover',code:next}),'invalid_recovery');
});

test('Guest regeneration revokes old keys, preserves identity and age, and safely retries or races',async()=>{
  const g=await player(false,true),visitor=await player(),first=code(),next=code();
  await account(g,{op:'issue',code:first});const before=await db.doc('accountIdentity/'+g.uid).get();
  const state=await account(g,{op:'status'});assert.equal(state.recoveryVersion,0);
  const rotate={op:'regenerate',code:next,version:state.recoveryVersion};
  await account(g,rotate);await account(g,rotate);
  const after=await db.doc('accountIdentity/'+g.uid).get();assert.equal(after.get('recoveryVersion'),1);
  assert.equal(after.get('nationAt'),before.get('nationAt'));assert.equal(after.get('nationGeneration'),before.get('nationGeneration'));
  assert.equal(after.get('generation'),before.get('generation'));assert.notEqual(after.get('recoveryHash'),before.get('recoveryHash'));
  assert.deepEqual((await db.doc('guestRecovery/'+before.get('recoveryHash')).get()).data(),{revoked:true});
  await rejects(account(visitor,{op:'recover',code:first}),'invalid_recovery');
  const restored=await sign('signInWithCustomToken',{token:(await account(visitor,{op:'recover',code:next})).token});assert.equal(restored.uid,g.uid);
  assert.equal((await account(restored,{op:'status'})).kind,'guest');
  await rejects(account(g,{op:'regenerate',code:next,version:1}),'same_recovery');
  await assert.rejects(account(g,{op:'regenerate',code:code(),version:1}),e=>e.status==='RESOURCE_EXHAUSTED');
  await db.doc('accountIdentity/'+g.uid).update({recoveryRotatedAt:Date.now()-61000});
  await rejects(account(g,{op:'regenerate',code:first,version:1}),'code_used');
  const candidates=[code(),code()],results=await Promise.allSettled(candidates.map(code=>account(g,{op:'regenerate',code,version:1})));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(results.find(r=>r.status==='rejected').reason.code,'recovery_changed');
  assert.equal((await db.doc('accountIdentity/'+g.uid).get()).get('recoveryVersion'),2);
  const winner=candidates[results.findIndex(r=>r.status==='fulfilled')];
  assert.equal((await sign('signInWithCustomToken',{token:(await account(visitor,{op:'recover',code:winner})).token})).uid,g.uid);
  await rejects(account(visitor,{op:'recover',code:next}),'invalid_recovery');
});

test('Regeneration requires the current Guest identity, a saved nation and valid eligibility',async()=>{
  const owner=await player(),caller=await player(),linked=await player(true),first=code(),replacement=code();
  await account(owner,{op:'issue',code:first});
  await rejects(account(caller,{op:'regenerate',code:first,version:0}),'code_used');
  await account(caller,{op:'regenerate',code:replacement,version:0,uid:owner.uid});
  assert.equal((await account(owner,{op:'status'})).recoveryVersion,0);
  assert.equal((await sign('signInWithCustomToken',{token:(await account(caller,{op:'recover',code:first})).token})).uid,owner.uid);
  await rejects(account(linked,{op:'regenerate',code:code(),version:0}),'already_registered');
  const empty=await player();await db.doc('nations/'+empty.uid).delete();await rejects(account(empty,{op:'regenerate',code:code(),version:0}),'nation_required');
  await db.doc('bans/'+owner.uid).set({t:Date.now()});await rejects(account(owner,{op:'regenerate',code:code(),version:0}),'banned');
  const denied=await fetch(`http://${FN}/${PROJECT}/europe-west1/accounts`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({data:{op:'regenerate',code:code(),version:0}})});
  assert.equal((await denied.json()).error.status,'UNAUTHENTICATED');
});

test('Recovery rate limits apply even to well-formed unknown codes',async()=>{
  const g=await player();let limited=false;
  for(let i=0;i<12;i++){try{await account(g,{op:'recover',code:code()});}catch(e){if(e.status==='RESOURCE_EXHAUSTED'){limited=true;break;}}}
  assert.ok(limited);
});


test('Refounding does not silently issue a replacement recovery key',async()=>{
  const p=await player(),secret=code();await account(p,{op:'issue',code:secret});
  await db.doc('nations/'+p.uid).delete();await call(p,'referee',{op:'forget'});
  await db.doc('nations/'+p.uid).set({j:JSON.stringify({name:p.uid,reg:'meridian'}),name:p.uid,reg:'meridian'});
  await rejects(account(p,{op:'issue',code:code()}),'already_issued');
});


test('Guest players can defend but cannot invoke offensive PvP battles directly',async()=>{
  const g=await player(),foe=await player();
  await rejects(call(g,'referee',{op:'battle',d:foe.uid,c:12,p:.5}),'registration_required');
  const saved=await db.doc('nations/'+foe.uid).get(),n=JSON.parse(saved.get('j'));n.wars={[g.uid]:{t:Date.now()}};await saved.ref.update({j:JSON.stringify(n)});
  assert.equal((await call(g,'referee',{op:'battle',d:foe.uid,c:12,p:.5})).ok,true);
});

test('The kept Assembly view follows every action at once, writes nothing, and always reads the caller fresh',async()=>{
  const a=await player(true,true,'wildwood'),b=await player(true,true,'wildwood');
  await civic(a,{op:'state'});await civic(b,{op:'endorse',target:a.uid,on:true});
  const seen=await civic(a,{op:'state'}),root=await db.doc('assemblyRegions/wildwood').get();
  assert.ok(seen.info.find(([id])=>id===a.uid)?.[1].by.includes(b.uid),'an endorsement shows in the next view');
  assert.ok((await civic(b,{op:'state'})).own.e.some(e=>e.i===a.uid&&!e.w));
  assert.ok((await db.doc('assemblyRegions/wildwood').get()).updateTime.isEqual(root.updateTime),'a view with nothing due writes nothing');
  // a Guest that links and comes of age sees its own seat at once, though the region's kept records are a minute old
  const c=await player(false,false,'wildwood');assert.equal((await civic(c,{op:'state'})).account.kind,'guest');
  await auth.updateUser(c.uid,{email:`late-${crypto.randomUUID()}@example.test`,emailVerified:true,password:'test-only-password'});await age(c,2*DAY);
  const own=await civic(c,{op:'state'});
  assert.equal(own.account.eligible,true);assert.ok(own.recs.find(r=>r.id===c.uid).n.civicAt>0);
});

test('Concurrent vote requests still produce one protected vote per voter',async()=>{
  const p=await player(true,true),s=await civic(p,{op:'state'});
  await Promise.all([-1,1].map(vote=>civic(p,{op:'vote',vote,cycle:s.c,key:s.cur.k})));
  const votes=await db.collection(`assemblyRegions/meridian/cycles/${s.c}/votes`).where('uid','==',p.uid).get();assert.equal(votes.size,1);assert.ok([-1,1].includes(votes.docs[0].get('value')));
});


test('maintenance allows an administrator to save without granting political privileges',async()=>{
  const p=await player();await auth.setCustomUserClaims(p.uid,{admin:true});await db.doc('regionStatus/meridian').set({enabled:false});
  try{
    const now=Date.now(),record={reg:'meridian',name:p.uid,pop:10,army:1,cl:0,updatedAt:now,j:JSON.stringify({reg:'meridian',name:p.uid,pop:10})};
    assert.ok((await civic(p,{op:'authorizeSave',rev:1,record})).permit);
    await rejects(civic(p,proposal),'region_disabled');
  }finally{await db.doc('regionStatus/meridian').delete();}
  await rejects(civic(p,proposal),'summons_required');
});

test('Community Board: any nation posts in any region, a guest too; the server writes the author and the counts',async()=>{
  const g=await player(),r=await player(true),far=await player(true,false,'frostmarch');
  // the board may already hold the Assembly's debate topics (functions/civic.js, debateTopic): count from here
  const was=(await db.doc('cb/frostmarch').get()).data()||{},today=new Date().toISOString().slice(0,10);
  const gt=await civic(g,{op:'cbTopic',reg:'meridian',ti:'Guest topic',x:'Hello'});assert.equal((await db.doc('cb/meridian/posts/'+gt.id).get()).get('a'),g.uid);
  await db.doc('shop/'+r.uid).set({owns:{founder:Date.now()}});
  const t=await civic(r,{op:'cbTopic',reg:'frostmarch',ti:'  Grain for steel  ',x:'Anyone <b>selling</b> steel?',tg:'trade',a:'forged',fd:false,st:'admin',rc:99});
  const topic=(await db.doc('cb/frostmarch/posts/'+t.id).get()).data();
  assert.equal(topic.a,r.uid);assert.equal(topic.rg,'meridian');assert.equal(topic.ti,'Grain for steel');assert.equal(topic.tg,'trade');assert.equal(topic.fd,true);assert.equal(topic.st,undefined);assert.equal(topic.rc,0);
  const rep=await civic(far,{op:'cbReply',reg:'frostmarch',topic:t.id,x:'I have steel.'});
  await db.doc('cbPace/'+r.uid).delete();                                 // the pacing has a test of its own
  await civic(r,{op:'cbReply',reg:'frostmarch',topic:t.id,x:'Deal.'});
  assert.equal((await db.doc('cb/frostmarch/posts/'+t.id).get()).get('rc'),2);
  const meta=(await db.doc('cb/frostmarch').get()).data();assert.equal(meta.n,(was.n||0)+1);assert.equal(meta.r,(was.r||0)+2);assert.equal(meta.dn,(was.dd===today?was.dn||0:0)+3);
  await assert.rejects(civic(r,{op:'cbEdit',reg:'frostmarch',topic:t.id,reply:rep.id,x:'Not mine'}),e=>e.status==='PERMISSION_DENIED');
  await civic(far,{op:'cbEdit',reg:'frostmarch',topic:t.id,reply:rep.id,x:'I have iron.'});
  assert.equal((await db.doc('cb/frostmarch/posts/'+t.id+'/posts/'+rep.id).get()).get('x'),'I have iron.');
  await assert.rejects(civic(r,{op:'cbMod',act:'lock',reg:'frostmarch',topic:t.id}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(r,{op:'cbTopic',reg:'atlantis',ti:'Nowhere',x:'x'}),e=>e.status==='INVALID_ARGUMENT');
  await db.doc('bans/'+far.uid).set({t:Date.now()});await rejects(civic(far,{op:'cbReply',reg:'frostmarch',topic:t.id,x:'Banned'}),'banned');
});

test('Community Board part three: a poll, views, support and a status for suggestions, an accepted answer, a deal done',async()=>{
  const a=await player(true),b=await player(true),c=await player(true),d=await player(true),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  const unpace=async(...ps)=>{for(const p of ps)await db.doc('cbPace/'+p.uid).delete();};
  /* a poll: two to eight different answers, open one to fourteen days; the counts apart from the topic */
  await assert.rejects(civic(a,{op:'cbTopic',reg:'meridian',ti:'Which port?',x:'Vote',poll:{o:['Only one',' Only one ']}}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(a,{op:'cbTopic',reg:'meridian',ti:'Which port?',x:'Vote',poll:{o:['1','2','3','4','5','6','7','8','9']}}),e=>e.status==='INVALID_ARGUMENT');
  const t=await civic(a,{op:'cbTopic',reg:'meridian',ti:'Which port?',x:'Vote below',poll:{q:'',o:['North','South',' North ','East'],days:99}});
  const ref=db.doc('cb/meridian/posts/'+t.id),pl=(await ref.get()).get('pl'),left=pl.e-Date.now();
  assert.deepEqual(pl.o,['North','South','East']);assert.equal(pl.q,'Which port?');assert.ok(left>13.9*DAY&&left<=14*DAY,String(left));
  assert.deepEqual((await db.doc('cbPoll/'+t.id).get()).data(),{n:[0,0,0],v:0});
  await civic(b,{op:'cbVote',reg:'meridian',topic:t.id,i:1});await civic(c,{op:'cbVote',reg:'meridian',topic:t.id,i:1});
  const ch=await civic(b,{op:'cbVote',reg:'meridian',topic:t.id,i:2});                      // a vote may change until it closes
  assert.deepEqual(ch.n,[0,1,1]);assert.deepEqual((await db.doc('cbPoll/'+t.id).get()).data(),{n:[0,1,1],v:2});
  assert.equal((await db.doc('cbPv/'+t.id+'~'+b.uid).get()).get('i'),2);
  await assert.rejects(civic(b,{op:'cbVote',reg:'meridian',topic:t.id,i:3}),e=>e.status==='INVALID_ARGUMENT');
  /* views: a nation's first look each day, never the author's own; the topic's figure follows */
  assert.equal((await civic(a,{op:'cbSeen',reg:'meridian',topic:t.id})).vw,undefined,'the author’s own look');
  assert.equal((await civic(b,{op:'cbSeen',reg:'meridian',topic:t.id})).vw,1);
  assert.equal((await civic(b,{op:'cbSeen',reg:'meridian',topic:t.id})).vw,undefined,'once a day');
  await civic(c,{op:'cbSeen',reg:'meridian',topic:t.id});
  assert.equal((await ref.get()).get('vw'),2);assert.equal((await db.doc('cbVc/'+t.id).get()).get('n'),2);
  assert.deepEqual((await db.doc('cbVw/'+c.uid).get()).get('l'),[t.id]);
  await ref.update({lk:true});await rejects(civic(c,{op:'cbVote',reg:'meridian',topic:t.id,i:0}),'cb_locked');
  await ref.update({lk:FieldValue.delete(),'pl.e':Date.now()-1});await rejects(civic(c,{op:'cbVote',reg:'meridian',topic:t.id,i:0}),'cb_poll_closed');
  /* support for a suggestion: once each, taken back, never the author's own; staff give it a status */
  await unpace(a);
  const sg=await civic(a,{op:'cbTopic',reg:'suggestions',ti:'More ports',x:'Please'}),sref=db.doc('cb/suggestions/posts/'+sg.id);
  assert.equal((await sref.get()).get('up'),0);
  await rejects(civic(a,{op:'cbSupport',reg:'suggestions',topic:sg.id,on:true}),'cb_own');
  await civic(b,{op:'cbSupport',reg:'suggestions',topic:sg.id,on:true});await civic(b,{op:'cbSupport',reg:'suggestions',topic:sg.id,on:true});
  await civic(c,{op:'cbSupport',reg:'suggestions',topic:sg.id,on:true});assert.equal((await sref.get()).get('up'),2);
  await civic(c,{op:'cbSupport',reg:'suggestions',topic:sg.id,on:false});assert.equal((await sref.get()).get('up'),1);
  assert.equal((await db.doc('cbSu/'+sg.id+'~'+c.uid).get()).exists,false);
  await assert.rejects(civic(b,{op:'cbSupport',reg:'meridian',topic:t.id,on:true}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(b,{op:'cbMod',act:'status',reg:'suggestions',topic:sg.id,v:'planned'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(staff,{op:'cbMod',act:'status',reg:'meridian',topic:t.id,v:'live'}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(staff,{op:'cbMod',act:'status',reg:'suggestions',topic:sg.id,v:'someday'}),e=>e.status==='INVALID_ARGUMENT');
  await civic(staff,{op:'cbMod',act:'status',reg:'suggestions',topic:sg.id,v:'planned'});assert.equal((await sref.get()).get('ss'),'planned');
  await civic(staff,{op:'cbMod',act:'status',reg:'suggestions',topic:sg.id,v:''});assert.equal((await sref.get()).get('ss'),undefined);
  /* a help topic's accepted answer: someone else's reply, chosen by the author (or an ambassador, or staff) */
  const h=await civic(d,{op:'cbTopic',reg:'meridian',ti:'How do I trade?',x:'Please help',tg:'help'}),href=db.doc('cb/meridian/posts/'+h.id);
  await unpace(b,d);const ans=await civic(b,{op:'cbReply',reg:'meridian',topic:h.id,x:'Open the market.'}),mine=await civic(d,{op:'cbReply',reg:'meridian',topic:h.id,x:'Thanks!'});
  await assert.rejects(civic(c,{op:'cbAnswer',reg:'meridian',topic:h.id,reply:ans.id}),e=>e.status==='PERMISSION_DENIED');
  await rejects(civic(d,{op:'cbAnswer',reg:'meridian',topic:h.id,reply:mine.id}),'cb_own');
  await rejects(civic(a,{op:'cbAnswer',reg:'meridian',topic:t.id,reply:ans.id}),'cb_not_help');
  await civic(d,{op:'cbAnswer',reg:'meridian',topic:h.id,reply:ans.id});
  const sv=(await href.get()).get('sv');assert.equal(sv.r,ans.id);assert.equal(sv.by,d.uid);assert.equal((await href.get()).get('mq'),undefined);
  /* a trade topic's deal marked done by its author or staff */
  await unpace(d);
  const tr=await civic(d,{op:'cbTopic',reg:'meridian',ti:'Iron for food',x:'Ten iron a day',tg:'trade'}),tref=db.doc('cb/meridian/posts/'+tr.id);
  await assert.rejects(civic(b,{op:'cbDeal',reg:'meridian',topic:tr.id,on:true}),e=>e.status==='PERMISSION_DENIED');
  await rejects(civic(a,{op:'cbDeal',reg:'meridian',topic:t.id,on:true}),'cb_not_trade');
  await civic(d,{op:'cbDeal',reg:'meridian',topic:tr.id,on:true});assert.equal((await tref.get()).get('dl'),1);
  await civic(staff,{op:'cbDeal',reg:'meridian',topic:tr.id,on:false});assert.equal((await tref.get()).get('dl'),undefined);
  /* the Help board (under General): every topic on it is a help topic, waiting on the Mentor Desk, and stays one */
  await unpace(c);
  const hb=await civic(c,{op:'cbTopic',reg:'help',ti:'Where is the market?',x:'I looked everywhere',tg:'trade'}),hbref=db.doc('cb/help/posts/'+hb.id);
  assert.equal((await hbref.get()).get('tg'),'help');assert.ok((await hbref.get()).get('mq')>0,'on the Mentor Desk');
  await civic(c,{op:'cbEdit',reg:'help',topic:hb.id,ti:'Where is the market?',x:'Still looking',tg:'trade'});
  assert.equal((await hbref.get()).get('tg'),'help','a player’s edit keeps it a help topic');
  await civic(staff,{op:'cbMod',act:'move',reg:'help',topic:hb.id,to:'general'});assert.ok((await db.doc('cb/general/posts/'+hb.id).get()).exists,'staff move topics to and from it');
  /* a deleted topic takes its poll, its views and the votes with it */
  await civic(a,{op:'cbDelete',reg:'meridian',topic:t.id});
  for(const p of ['cbPoll/'+t.id,'cbVc/'+t.id,'cbPv/'+t.id+'~'+b.uid,'cbPv/'+t.id+'~'+c.uid])assert.equal((await db.doc(p).get()).exists,false,p);
  /* a deleted account takes its support and views with it */
  await db.doc('nations/'+b.uid).delete();await account(b,{op:'close'});
  assert.equal((await db.doc('cbSu/'+sg.id+'~'+b.uid).get()).exists,false);assert.equal((await db.doc('cbVw/'+b.uid).get()).exists,false);
});

test('Community Board: staff pin, lock, hide, move and delete from inside the board, with an audit trail',async()=>{
  const r=await player(true),o=await player(true),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  const was=(await db.doc('cb/wildwood').get()).data()||{};
  const t=await civic(r,{op:'cbTopic',reg:'meridian',ti:'A rude topic',x:'Rude words'});
  const rep=await civic(o,{op:'cbReply',reg:'meridian',topic:t.id,x:'A reply'});
  const ref=db.doc('cb/meridian/posts/'+t.id);
  await civic(staff,{op:'cbMod',act:'pin',reg:'meridian',topic:t.id});assert.equal((await ref.get()).get('pn'),true);
  await civic(staff,{op:'cbMod',act:'lock',reg:'meridian',topic:t.id});
  await rejects(civic(o,{op:'cbReply',reg:'meridian',topic:t.id,x:'Locked out'}),'cb_locked');
  await civic(staff,{op:'cbReply',reg:'meridian',topic:t.id,x:'Staff may still answer'});
  await civic(staff,{op:'cbMod',act:'hide',reg:'meridian',topic:t.id,reason:'Rude'});
  let d=(await ref.get()).data();assert.equal(d.hd,true);assert.equal(d.x,'');assert.equal(d.ti,'');
  assert.equal((await db.doc('cbHidden/'+t.id).get()).get('x'),'Rude words');
  await civic(staff,{op:'cbMod',act:'unhide',reg:'meridian',topic:t.id});d=(await ref.get()).data();assert.equal(d.hd,undefined);assert.equal(d.ti,'A rude topic');
  const moved=await civic(staff,{op:'cbMod',act:'move',reg:'meridian',topic:t.id,to:'wildwood'});assert.equal(moved.reg,'wildwood');
  assert.equal((await ref.get()).exists,false);
  const there=db.doc('cb/wildwood/posts/'+t.id);assert.equal((await there.get()).get('rc'),2);assert.equal((await there.collection('posts').doc(rep.id).get()).get('x'),'A reply');
  await civic(staff,{op:'cbDelete',reg:'wildwood',topic:t.id});
  assert.equal((await there.get()).exists,false);assert.equal((await there.collection('posts').get()).size,0);
  const w=(await db.doc('cb/wildwood').get()).data();assert.equal(w.n,was.n||0);assert.equal(w.r,was.r||0);
  const log=await db.collection('adminAudit').where('topic','==',t.id).get();
  assert.deepEqual(new Set(log.docs.map(x=>x.get('action'))),new Set(['board_pin','board_lock','board_hide','board_unhide','board_move','board_delete']));
});

test('Community Board: General discussion, no region\'s board, takes every nation\'s topics; admins post and move topics there',async()=>{
  const a=await player(true),b=await player(true,false,'frostmarch'),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  const was=(await db.doc('cb/general').get()).data()||{};
  const t=await civic(a,{op:'cbTopic',reg:'general',ti:'Hello everyone',x:'Where are you all from?'});
  const topic=(await db.doc('cb/general/posts/'+t.id).get()).data();assert.equal(topic.a,a.uid);assert.equal(topic.rg,'meridian');
  await civic(b,{op:'cbReply',reg:'general',topic:t.id,x:'Frostmarch.'});
  assert.equal((await db.doc('cb/general/posts/'+t.id).get()).get('rc'),1);
  const meta=(await db.doc('cb/general').get()).data();assert.equal(meta.n,(was.n||0)+1);assert.equal(meta.r,(was.r||0)+1);
  // staff move a topic from it to a region's board and back, replies and all
  assert.equal((await civic(staff,{op:'cbMod',act:'move',reg:'general',topic:t.id,to:'wildwood'})).reg,'wildwood');
  assert.equal((await db.doc('cb/general/posts/'+t.id).get()).exists,false);
  assert.equal((await civic(staff,{op:'cbMod',act:'move',reg:'wildwood',topic:t.id,to:'general'})).reg,'general');
  assert.equal((await db.doc('cb/general/posts/'+t.id).get()).get('rc'),1);
  // the portal's topic on several boards may include it
  const res=await civic(staff,{op:'cbPost',regs:['general','meridian'],ti:'For everyone',x:'Hello',as:'team'});
  assert.deepEqual(Object.keys(res.ids).sort(),['general','meridian']);
  assert.equal((await db.doc('cb/general/posts/'+res.ids.general).get()).get('of'),true);
  await assert.rejects(civic(a,{op:'cbTopic',reg:'generals',ti:'Nowhere',x:'x'}),e=>e.status==='INVALID_ARGUMENT');
});

/* the 2026-12-14 redesign: Suggestions and Off-topic, open to every nation; the World Assembly Council's board (its
   Delegates, Envoys and Chair), Admins & Moderators (staff) and Ambassadors & Mentors, closed to the rest; every open
   board's summary carries its last post (lp), which follows hides, deletes and moves */
test('Community Board topic pages: New here, several quotes, edits that say why and how often, the summary, a moderator\'s note, a Club title',async()=>{
  const a=await player(true),b=await player(true),c=await player(true),club=await player(true),staff=await player(true);
  await auth.setCustomUserClaims(staff.uid,{admin:true});
  const unpace=(...l)=>Promise.all(l.map(p=>db.doc('cbPace/'+p.uid).delete()));
  // New here: a nation's first post on the board marks its topic, and lists it until someone else answers
  const t1=await civic(a,{op:'cbTopic',reg:'meridian',ti:'Hello, how do I trade?',x:'Just founded. Where do I start?'});
  let T=(await db.doc('cb/meridian/posts/'+t1.id).get()).data();assert.ok(T.nh>0,'New here');
  let N=(await db.doc('cbNew/'+t1.id).get()).data();assert.equal(N.reg,'meridian');assert.equal(N.ti,'Hello, how do I trade?');
  assert.ok((await db.doc('cbUser/'+a.uid).get()).get('f')>0,'a new profile says when they first posted');
  await unpace(a);
  const r1=await civic(a,{op:'cbReply',reg:'meridian',topic:t1.id,x:'Anyone? I have iron.'});
  assert.ok((await db.doc('cbNew/'+t1.id).get()).exists,'the author\'s own reply is no answer');
  // several quotes, each with the words chosen; q keeps the first for older pages
  await assert.rejects(civic(b,{op:'cbReply',reg:'meridian',topic:t1.id,x:'Hm.',qs:[{i:'NOPE'}]}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(b,{op:'cbReply',reg:'meridian',topic:t1.id,x:'Hm.',qs:[{i:'A'.repeat(20)}]}),e=>e.code==='cb_quote_missing');
  const r2=await civic(b,{op:'cbReply',reg:'meridian',topic:t1.id,x:'Welcome! Try the Trade desk.',qs:[{i:t1.id,x:'how do I trade'},{i:r1.id}]});
  const R2=(await db.doc('cb/meridian/posts/'+t1.id+'/posts/'+r2.id).get()).data();
  assert.equal(R2.q,t1.id);assert.deepEqual(R2.qs,[{i:t1.id,x:'how do I trade'},{i:r1.id}]);
  assert.equal((await db.doc('cbNew/'+t1.id).get()).exists,false,'answered by someone else: off the list');
  await unpace(a,b);
  const t2=await civic(a,{op:'cbTopic',reg:'meridian',ti:'A second topic',x:'Now I know.'});
  assert.equal((await db.doc('cb/meridian/posts/'+t2.id).get()).get('nh'),undefined,'only the first');
  assert.equal((await db.doc('cbNew/'+t2.id).get()).exists,false);
  // edits: how many times, the latest reason (or none), the summary kept by the author only
  await civic(a,{op:'cbEdit',reg:'meridian',topic:t1.id,reply:r1.id,x:'Anyone? I have iron and oil.',why:'added oil'});
  let E=(await db.doc('cb/meridian/posts/'+t1.id+'/posts/'+r1.id).get()).data();assert.equal(E.en,1);assert.equal(E.er,'added oil');assert.equal(E.eb,undefined);
  await civic(a,{op:'cbEdit',reg:'meridian',topic:t1.id,reply:r1.id,x:'Anyone? I have iron, oil and grain.'});
  E=(await db.doc('cb/meridian/posts/'+t1.id+'/posts/'+r1.id).get()).data();assert.equal(E.en,2);assert.equal(E.er,undefined,'no reason this time');
  await civic(a,{op:'cbEdit',reg:'meridian',topic:t1.id,ti:'Hello, how do I trade?',x:'Summary: use the Trade desk.',sm:true});
  assert.equal((await db.doc('cb/meridian/posts/'+t1.id).get()).get('sm'),true);
  await civic(a,{op:'cbEdit',reg:'meridian',topic:t1.id,ti:'Hello, how do I trade?',x:'Summary: use the Trade desk.',sm:false});
  assert.equal((await db.doc('cb/meridian/posts/'+t1.id).get()).get('sm'),undefined);
  // a moderator's note: staff only; empty takes it away
  await assert.rejects(civic(b,{op:'cbMod',act:'note',reg:'meridian',topic:t1.id,reply:r1.id,note:'Hi'}),e=>e.status==='PERMISSION_DENIED');
  await civic(staff,{op:'cbMod',act:'note',reg:'meridian',topic:t1.id,reply:r1.id,note:'Prices belong in the Trade desk too.'});
  assert.equal((await db.doc('cb/meridian/posts/'+t1.id+'/posts/'+r1.id).get()).get('mo').x,'Prices belong in the Trade desk too.');
  await civic(staff,{op:'cbMod',act:'note',reg:'meridian',topic:t1.id,note:'Pinned for newcomers.'});
  assert.ok((await db.doc('cb/meridian/posts/'+t1.id).get()).get('mo').t>0);
  await civic(staff,{op:'cbMod',act:'note',reg:'meridian',topic:t1.id,reply:r1.id,note:''});
  assert.equal((await db.doc('cb/meridian/posts/'+t1.id+'/posts/'+r1.id).get()).get('mo'),undefined);
  // a New here topic deleted leaves the list too
  const t3=await civic(c,{op:'cbTopic',reg:'meridian',ti:'First words',x:'Hello all.'});
  assert.ok((await db.doc('cbNew/'+t3.id).get()).exists);
  await civic(staff,{op:'cbDelete',reg:'meridian',topic:t3.id});
  assert.equal((await db.doc('cbNew/'+t3.id).get()).exists,false);
  // a board title of one's own: Chancery Club members only; empty takes it away; the signature stays
  await db.doc('shop/'+club.uid).set({vip:{until:Date.now()+864e5}},{merge:true});
  assert.equal((await civic(club,{op:'cbSig',sg:'Long live the Club',ct:'Merchant Prince'})).ct,'Merchant Prince');
  assert.equal((await db.doc('cbUser/'+club.uid).get()).get('ct'),'Merchant Prince');
  await assert.rejects(civic(b,{op:'cbSig',sg:'',ct:'Grand Vizier'}),e=>e.code==='cb_club');
  await civic(club,{op:'cbSig',sg:'Long live the Club',ct:''});
  const U=(await db.doc('cbUser/'+club.uid).get()).data();assert.equal(U.ct,undefined);assert.equal(U.sg,'Long live the Club');
  await civic(club,{op:'cbSig',sg:'Still here'});
  assert.equal((await db.doc('cbUser/'+club.uid).get()).get('sg'),'Still here','a signature alone leaves the title as it is');
});

test('Community Board redesign: the new boards, who may post on each, and the last post on each board\'s summary',async()=>{
  const a=await player(true),seat=await player(true),env=await player(true,false,'frostmarch'),amb=await player(true),mentor=await player(true),staff=await player(true);
  await auth.setCustomUserClaims(staff.uid,{admin:true});await auth.setCustomUserClaims(amb.uid,{amb:true});
  await db.doc('councilSeats/'+seat.uid).set({reg:'meridian',t:Date.now()});await db.doc('councilSeats/'+env.uid).set({reg:'frostmarch',t:Date.now(),env:1});
  await db.doc('ambassadors/'+amb.uid).set({reg:'meridian',t:Date.now()});await db.doc('mentors/'+mentor.uid).set({t:Date.now()});
  // Suggestions and Off-topic: any Registered Nation; the summary carries the last post
  const s1=await civic(a,{op:'cbTopic',reg:'suggestions',ti:'Let Delegates pin topics',x:'A Delegate could pin the best ones.'});
  let m=(await db.doc('cb/suggestions').get()).data();assert.equal(m.lp.tid,s1.id);assert.equal(m.lp.ti,'Let Delegates pin topics');assert.equal(m.lp.nm,a.uid);
  assert.equal((await db.doc('cb/suggestions/posts/'+s1.id).get()).get('ta'),undefined,'no Help label off the region and general boards');
  await db.doc('cbPace/'+a.uid).delete();
  const o1=await civic(a,{op:'cbTopic',reg:'offtopic',ti:'Favourite flags',x:'Show me yours.'});
  await db.doc('cbPace/'+seat.uid).delete();
  await civic(seat,{op:'cbReply',reg:'offtopic',topic:o1.id,x:'Mine has a whale.'});
  m=(await db.doc('cb/offtopic').get()).data();assert.equal(m.lp.tid,o1.id);assert.equal(m.lp.nm,seat.uid,'a reply is the last post');
  // the closed boards: refused with cb_closed, and no last post on their summaries, which anyone may read
  await db.doc('cbPace/'+a.uid).delete();
  for(const reg of ['council','staff','ambmentors'])
    await assert.rejects(civic(a,{op:'cbTopic',reg,ti:'May I come in?',x:'Hello there.'}),e=>e.code==='cb_closed',reg);
  await db.doc('cbPace/'+seat.uid).delete();await db.doc('cbPace/'+env.uid).delete();
  const c1=await civic(seat,{op:'cbTopic',reg:'council',ti:'Matter 31: fishing grounds',x:'A word from a Delegate.'});
  await civic(env,{op:'cbReply',reg:'council',topic:c1.id,x:'And one from an Envoy.'});
  assert.equal((await db.doc('cb/council').get()).get('lp'),undefined);
  await assert.rejects(civic(amb,{op:'cbTopic',reg:'council',ti:'An ambassador',x:'May I?'}),e=>e.code==='cb_closed');
  await db.doc('cbPace/'+amb.uid).delete();await db.doc('cbPace/'+mentor.uid).delete();
  await civic(amb,{op:'cbTopic',reg:'ambmentors',ti:'Welcome week',x:'Who takes the north?'});
  await civic(mentor,{op:'cbTopic',reg:'ambmentors',ti:'Mentor notes',x:'Three new nations today.'});
  await assert.rejects(civic(amb,{op:'cbTopic',reg:'staff',ti:'Staff only?',x:'Hello'}),e=>e.code==='cb_closed');
  await db.doc('cbPace/'+staff.uid).delete();
  const st=await civic(staff,{op:'cbTopic',reg:'staff',ti:'Shift notes',x:'Three reports.'});
  await db.doc('cbPace/'+staff.uid).delete();
  await civic(staff,{op:'cbReply',reg:'ambmentors',topic:(await db.collection('cb/ambmentors/posts').limit(1).get()).docs[0].id,x:'Staff read here too.'});
  // a post's picture on a closed board names the board, so the rules keep it to its readers
  assert.equal((await db.doc('cb/staff/posts/'+st.id).get()).get('a'),staff.uid);
  // the last post follows a hide, an unhide and a move
  await db.doc('cbPace/'+a.uid).delete();
  const s2=await civic(a,{op:'cbTopic',reg:'suggestions',ti:'A second idea',x:'Bigger maps.'});
  assert.equal((await db.doc('cb/suggestions').get()).get('lp').tid,s2.id);
  await civic(staff,{op:'cbMod',act:'hide',reg:'suggestions',topic:s2.id});
  assert.equal((await db.doc('cb/suggestions').get()).get('lp').tid,s1.id,'hidden, the board shows the topic before it');
  await civic(staff,{op:'cbMod',act:'unhide',reg:'suggestions',topic:s2.id});
  assert.equal((await db.doc('cb/suggestions').get()).get('lp').tid,s2.id);
  assert.equal((await civic(staff,{op:'cbMod',act:'move',reg:'suggestions',topic:s2.id,to:'offtopic'})).reg,'offtopic');
  assert.equal((await db.doc('cb/suggestions').get()).get('lp').tid,s1.id);assert.equal((await db.doc('cb/offtopic').get()).get('lp').tid,s2.id);
  await assert.rejects(civic(staff,{op:'cbMod',act:'move',reg:'offtopic',topic:s2.id,to:'staff'}),e=>e.status==='INVALID_ARGUMENT','never onto a closed board');
  await civic(staff,{op:'cbDelete',reg:'offtopic',topic:s2.id});
  assert.equal((await db.doc('cb/offtopic').get()).get('lp').tid,o1.id,'deleted, the board shows the topic before it');
  // the portal's topic on several boards may include Suggestions and Off-topic, never the closed boards
  const res=await civic(staff,{op:'cbPost',regs:['suggestions','offtopic','council'],ti:'For everyone',x:'Hello',as:'team'});
  assert.deepEqual(Object.keys(res.ids).sort(),['offtopic','suggestions']);
});

test('Community Board: an admin posts one topic on several boards as the Edictum team, which any admin may edit',async()=>{
  const r=await player(true),staff=await player(true),other=await player(true),bare=await sign('signUp',{});
  await Promise.all([staff,other,bare].map(p=>auth.setCustomUserClaims(p.uid,{admin:true})));
  const d={op:'cbPost',regs:['meridian','frostmarch','atlantis','meridian'],ti:'  Server maintenance  ',x:'Back in an hour.',tg:'help',as:'team',nm:'Pascal',rl:'Lead developer',pn:true};
  await assert.rejects(civic(r,d),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(staff,{...d,regs:['atlantis']}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(staff,{...d,ti:'Hi'}),e=>e.status==='INVALID_ARGUMENT');
  const before=(await db.doc('cb/frostmarch').get()).get('n')||0;
  // an admin with no nation of their own still signs as the team; a region it does not know, or named twice, is skipped
  const res=await civic(bare,d);
  assert.deepEqual(Object.keys(res.ids).sort(),['frostmarch','meridian']);
  const tref=db.doc('cb/meridian/posts/'+res.ids.meridian),t=(await tref.get()).data();
  assert.equal(t.of,true);assert.equal(t.a,bare.uid);assert.equal(t.nm,'Pascal');assert.equal(t.rl,'Lead developer');assert.equal(t.st,'admin');assert.equal(t.rg,'');assert.equal(t.fl,undefined);
  assert.equal(t.ti,'Server maintenance');assert.equal(t.tg,'help');assert.equal(t.pn,true);assert.equal(t.lk,undefined);assert.equal(t.rc,0);
  assert.equal((await db.doc('cb/frostmarch/posts/'+res.ids.frostmarch).get()).get('x'),'Back in an hour.');
  assert.equal((await db.doc('cb/frostmarch').get()).get('n'),before+1);
  // as the admin's nation, locked
  const n=await civic(staff,{...d,regs:['frostmarch'],as:'nation',lk:true}),nt=(await db.doc('cb/frostmarch/posts/'+n.ids.frostmarch).get()).data();
  assert.equal(nt.of,undefined);assert.equal(nt.nm,staff.uid);assert.equal(nt.rg,'meridian');assert.equal(nt.st,'admin');assert.equal(nt.lk,true);assert.equal(nt.rl,undefined);
  // a player who asks to sign as the team still signs as their nation
  const p=await civic(r,{op:'cbReply',reg:'meridian',topic:res.ids.meridian,x:'Thanks',as:'team',nm:'Edictum team'});
  const pr=(await tref.collection('posts').doc(p.id).get()).data();assert.equal(pr.of,undefined);assert.equal(pr.nm,r.uid);assert.equal(pr.st,undefined);
  // another admin answers as the team, with the plain signature, and edits the team's topic; a player may not
  const a=await civic(other,{op:'cbReply',reg:'meridian',topic:res.ids.meridian,x:'Ask away',as:'team'});
  const ar=(await tref.collection('posts').doc(a.id).get()).data();assert.equal(ar.of,true);assert.equal(ar.nm,'Edictum team');assert.equal(ar.rl,undefined);
  await civic(other,{op:'cbEdit',reg:'meridian',topic:res.ids.meridian,ti:'Server maintenance tonight',x:'Back in two hours.'});
  const ed=(await tref.get()).data();assert.equal(ed.ti,'Server maintenance tonight');assert.equal(ed.nm,'Pascal');assert.ok(ed.ed>0);
  await assert.rejects(civic(r,{op:'cbEdit',reg:'meridian',topic:res.ids.meridian,ti:'Mine now',x:'Mine now'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(other,{op:'cbEdit',reg:'meridian',topic:res.ids.meridian,reply:p.id,x:'Not yours'}),e=>e.status==='PERMISSION_DENIED');
  assert.equal((await tref.get()).get('rc'),2);
  const log=await db.collection('adminAudit').where('actor','==',bare.uid).get(),e=log.docs.find(x=>x.get('action')==='board_post');
  assert.ok(e);assert.deepEqual(e.get('topics'),res.ids);assert.match(e.get('reason'),/Server maintenance/);
});

test('Region message board: an admin posts on any region’s board as the Edictum team, unpaced; a player cannot',async()=>{
  const r=await player(true),staff=await sign('signUp',{});await auth.setCustomUserClaims(staff.uid,{admin:true});
  // an admin with no nation at all, on a region that is not theirs
  const t=await civic(staff,{op:'topic',reg:'frostmarch',text:'Hello from the team',as:'team',nm:'Pascal',rl:'Lead developer'});
  const d=(await db.doc('boards/frostmarch/posts/'+t.id).get()).data();
  assert.equal(d.a,staff.uid);assert.equal(d.of,true);assert.equal(d.nm,'Pascal');assert.equal(d.rl,'Lead developer');assert.equal(d.st,'admin');assert.equal(d.x,'Hello from the team');
  const w=await civic(staff,{op:'topic',reg:'wildwood',text:'And here at once',as:'team'});
  const wd=(await db.doc('boards/wildwood/posts/'+w.id).get()).data();assert.equal(wd.nm,'Edictum team');assert.equal(wd.rl,undefined);
  await assert.rejects(civic(staff,{op:'topic',reg:'atlantis',text:'Nowhere',as:'team'}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(staff,{op:'topic',reg:'frostmarch',text:'As a nation I have none'}),e=>e.code==='nation_required');
  // a player who asks to sign as the team still posts as their nation, and only on their own region's board
  await assert.rejects(civic(r,{op:'topic',reg:'frostmarch',text:'Not my region',as:'team'}),e=>e.status==='PERMISSION_DENIED');
  const p=await civic(r,{op:'topic',reg:'meridian',text:'My own region',as:'team',nm:'Edictum team'});
  const pd=(await db.doc('boards/meridian/posts/'+p.id).get()).data();assert.equal(pd.a,r.uid);assert.equal(pd.of,undefined);assert.equal(pd.nm,undefined);assert.equal(pd.st,undefined);
});

test('Region message board: replies stay one level deep on the same board; a nation has one reaction a message, and a second click takes it back',async()=>{
  const a=await player(true),b=await player(true),c=await player(true),g=await player(),far=await player(true,false,'frostmarch');
  const top=await civic(a,{op:'topic',text:'A question for the region'});
  const re=await civic(b,{op:'topic',text:'An answer',re:top.id});
  const rd=(await db.doc('boards/meridian/posts/'+re.id).get()).data();assert.equal(rd.re,top.id);assert.equal(rd.a,b.uid);assert.equal(rd.x,'An answer');
  // not to a reply, not to a message that is gone, not across regions: a refused reply leaves no pacing behind
  await rejects(civic(c,{op:'topic',text:'Deeper still',re:re.id}),'rmb_reply_missing');
  await rejects(civic(c,{op:'topic',text:'To nothing',re:'A'.repeat(20)}),'rmb_reply_missing');
  await assert.rejects(civic(c,{op:'topic',text:'A bad id',re:'short'}),e=>e.status==='INVALID_ARGUMENT');
  await rejects(civic(far,{op:'topic',text:'From the Frostmarch',re:top.id}),'rmb_reply_missing');
  const ok=await civic(c,{op:'topic',text:'A second answer',re:top.id});assert.equal((await db.doc('boards/meridian/posts/'+ok.id).get()).get('re'),top.id);
  // reactions: a guest nation too; another kind replaces the first, the same kind again takes it back
  assert.deepEqual(await civic(g,{op:'topicReact',post:top.id,e:'heart'}),{e:'heart'});
  assert.deepEqual(await civic(b,{op:'topicReact',post:top.id,e:'up'}),{e:'up'});
  assert.deepEqual((await db.doc('boards/meridian/posts/'+top.id).get()).get('rv'),{[g.uid]:'heart',[b.uid]:'up'});
  assert.deepEqual(await civic(b,{op:'topicReact',post:top.id,e:'party'}),{e:'party'});
  assert.deepEqual(await civic(g,{op:'topicReact',post:top.id,e:'heart'}),{e:''});
  assert.deepEqual((await db.doc('boards/meridian/posts/'+top.id).get()).get('rv'),{[b.uid]:'party'});
  await civic(g,{op:'topicReact',post:re.id,e:'think'});
  assert.deepEqual((await db.doc('boards/meridian/posts/'+re.id).get()).get('rv'),{[g.uid]:'think'});
  await assert.rejects(civic(b,{op:'topicReact',post:top.id,e:'angry'}),e=>e.status==='INVALID_ARGUMENT');
  await rejects(civic(far,{op:'topicReact',post:top.id,e:'up'}),'rmb_missing');
  await assert.rejects(civic(far,{op:'topicReact',reg:'meridian',post:top.id,e:'up'}),e=>e.status==='PERMISSION_DENIED');
  await db.doc('mod/'+c.uid).set({hidden:true,t:Date.now()});await rejects(civic(c,{op:'topicReact',post:top.id,e:'up'}),'moderated');
  // a closed account takes its reactions with it
  await civic(g,{op:'topicReact',post:top.id,e:'up'});
  await db.doc('nations/'+g.uid).delete();await account(g,{op:'close'});
  assert.deepEqual((await db.doc('boards/meridian/posts/'+top.id).get()).get('rv'),{[b.uid]:'party'});
  assert.equal((await db.doc('boards/meridian/posts/'+re.id).get()).get('rv.'+g.uid),undefined);
});

test('A new record starts no larger than a new nation could have grown, the account\'s last save, or the guest it was carried from',async()=>{
  const save=(p,pop,{rev=0,name='Freshland',...extra}={})=>civic(p,{op:'authorizeSave',record:{reg:'meridian',name,pop,army:1,cl:0,updatedAt:Date.now(),j:JSON.stringify({reg:'meridian',name,pop})},rev,...extra});
  const big=async(p,ck)=>{await db.doc('nations/'+p.uid).update({pop:900,ts:new Date()});assert.ok((await save(p,900,{rev:1,name:p.uid,...(ck?{ck}:{})})).permit);};
  const KEY='a'.repeat(64), KEY2='b'.repeat(64);
  const hw=async p=>(await db.doc('accountIdentity/'+p.uid).get()).get('hw');
  // a fresh account: a new nation's size, and its first save is noted
  const fresh=await sign('signUp',{});
  assert.ok((await save(fresh,5)).permit);
  await rejects(save(fresh,5000),'population_limit');
  assert.equal((await hw(fresh)).pop,5);
  // a nation deleted and saved again: no larger than its last save allows
  const again=await player();await big(again);assert.equal((await hw(again)).pop,900);
  await db.doc('nations/'+again.uid).delete();
  await rejects(save(again,5000,{name:again.uid}),'population_limit');
  assert.ok((await save(again,900,{name:again.uid})).permit);
  // an update's permit notes no more than the rules would let it save
  const jump=await player();await save(jump,10,{rev:1,name:jump.uid});await save(jump,9e6,{rev:1,name:jump.uid});
  assert.ok((await hw(jump)).pop<11,'a jump the rules refuse is not noted: '+(await hw(jump)).pop);
  // a guest's nation carried into an account: from that guest's last save, once, and only with the guest's carry key
  const guest=await player();await big(guest,KEY);await db.doc('nations/'+guest.uid).delete();
  assert.ok((await hw(guest)).k&&(await hw(guest)).k!==KEY,'only a hash of the key is kept');
  const into=await sign('signUp',{}), other=await sign('signUp',{});
  await rejects(save(into,900,{name:guest.uid}),'population_limit');
  await rejects(save(into,900,{name:guest.uid,from:guest.uid}),'population_limit');
  await rejects(save(into,900,{name:guest.uid,from:guest.uid,fk:KEY2}),'population_limit');
  assert.ok((await save(into,900,{name:guest.uid,from:guest.uid,fk:KEY})).permit);
  assert.equal((await hw(guest)).to,into.uid);
  await rejects(save(other,900,{name:guest.uid,from:guest.uid,fk:KEY}),'population_limit');
  // never from a Registered Nation still in the region (its saves note no key), nor from a guest's of another name
  const kept=await player(true);await big(kept,KEY);assert.equal((await hw(kept)).k,undefined);
  await rejects(save(other,900,{name:kept.uid,from:kept.uid,fk:KEY}),'population_limit');
  const live=await player();await big(live,KEY);
  await rejects(save(other,900,{name:'Another name',from:live.uid,fk:KEY}),'population_limit');
  assert.ok((await save(other,900,{name:live.uid,from:live.uid,fk:KEY})).permit,'a guest copy of the same name, which a switch could not drop first');
  // never from a banned account
  const gone=await player();await big(gone,KEY);await db.doc('nations/'+gone.uid).delete();await db.doc('bans/'+gone.uid).set({note:'Cheating',t:1,by:'staff'});
  await rejects(save(await sign('signUp',{}),900,{name:gone.uid,from:gone.uid,fk:KEY}),'population_limit');
  // a guest whose saves never sent a key notes it before switching (src/shim.js, otherAccount)
  const quiet=await player();await big(quiet);assert.equal((await hw(quiet)).k,undefined);
  assert.deepEqual(await civic(quiet,{op:'carryKey',ck:'not a key'}),{ok:false});
  assert.deepEqual(await civic(quiet,{op:'carryKey',ck:KEY2}),{ok:true});
  await db.doc('nations/'+quiet.uid).delete();
  assert.ok((await save(await sign('signUp',{}),900,{name:quiet.uid,from:quiet.uid,fk:KEY2})).permit);
  assert.deepEqual(await civic(await player(true),{op:'carryKey',ck:KEY}),{ok:false},'a Registered Nation has no carry key');
});

test('A save cannot add letters through the old shared letter list (dm); one it already had becomes letters once, which expire',async()=>{
  const p=await player(), victim=await player();
  const save=n=>civic(p,{op:'authorizeSave',record:{reg:'meridian',name:p.uid,pop:10,army:1,cl:0,updatedAt:Date.now(),j:JSON.stringify({reg:'meridian',name:p.uid,pop:10,...n})},rev:1});
  const sent=async()=>(await db.collection('letters').where('by','==',p.uid).get()).docs;
  // a list the saved record never had is not approved, and so never turns into letters
  assert.equal(JSON.parse((await save({dm:[{w:victim.uid,x:'Spam',t:123}]})).j).dm,undefined);
  assert.ok((await save({})).permit);assert.equal((await sent()).length,0);
  // a list from before letters were private: kept only as it was, then turned into letters once dropped
  const old=[{w:victim.uid,x:'An old letter',t:456}];
  const s=await db.doc('nations/'+p.uid).get();await s.ref.update({j:JSON.stringify({...JSON.parse(s.get('j')),dm:old})});
  assert.deepEqual(JSON.parse((await save({dm:[...old,{w:victim.uid,x:'Added',t:789}]})).j).dm,old);
  assert.equal((await sent()).length,0);
  await save({});
  const ls=await sent();assert.deepEqual(ls.map(d=>d.id),[p.uid+'~'+victim.uid+'~456']);
  assert.ok(ls[0].get('exp').toMillis()>Date.now()+360*DAY,'expires like any other letter');
});

test('civic refuses an unknown request before it reads anything',async()=>{
  await assert.rejects(civic(await player(),{op:'nonsense'}),e=>e.status==='INVALID_ARGUMENT');
});

test('A recruit counts once, as a Registered Nation founded in the last 30 days and after its recruiter',async()=>{
  const recruiter=await player();await age(recruiter,3*DAY);
  const guest=await player(), linked=await player(true);
  assert.deepEqual(await account(guest,{op:'recruit',by:recruiter.uid}),{ok:false,why:'guest'});
  assert.deepEqual(await account(linked,{op:'recruit',by:recruiter.uid}),{ok:true});
  assert.equal((await db.doc('recruits/'+linked.uid).get()).get('r'),recruiter.uid);
  {const {t,...again}=await account(linked,{op:'recruit',by:recruiter.uid});assert.deepEqual(again,{ok:false,why:'done'});assert.ok(Math.abs(Date.now()-t)<6e5,'when it was filed: a lost first answer still pays');}
  await assert.rejects(account(linked,{op:'recruit',by:linked.uid}),e=>e.status==='INVALID_ARGUMENT');
  // two players opening each other's links: only the newer one is a recruit
  const a=await player(true), b=await player(true);await age(a,2*DAY);
  assert.deepEqual(await account(a,{op:'recruit',by:b.uid}),{ok:false,why:'old'});
  assert.deepEqual(await account(b,{op:'recruit',by:a.uid}),{ok:true});
  // a veteran, a recruiter that does not exist, and an account with no nation yet
  const veteran=await player(true);await age(veteran,40*DAY);const elder=await player();await age(elder,50*DAY);
  assert.deepEqual(await account(veteran,{op:'recruit',by:elder.uid}),{ok:false,why:'old'});
  assert.deepEqual(await account(await player(true),{op:'recruit',by:'no-such-player'}),{ok:false,why:'gone'});
  const email=`civic-${crypto.randomUUID()}@example.test`;await auth.createUser({email,password:'test-only-password',emailVerified:true});
  const empty=await sign('signInWithPassword',{email,password:'test-only-password'});
  assert.deepEqual(await account(empty,{op:'recruit',by:recruiter.uid}),{ok:false,why:'nation_required'});
});

test('Recruiting, round two: held claims, the lineage, a wanted region, a weekend, the funnel, the note, /join/ links, the joint goal and the recruits’ pact',async()=>{
  const staff=await player(true),admin=await sign('signInWithCustomToken',{token:await auth.createCustomToken(staff.uid,{admin:true})});
  const adm=d=>call(admin,'adminConsole',d);
  const R=await player(true);await age(R,3*DAY);
  const sum=(p,name,reg='meridian')=>db.doc('summaries/'+p.uid).set({reg,name,pop:10,t:Date.now()});
  const seen=(p,ip)=>db.doc('accountSeen/'+p.uid).set({ip,at:Date.now()});
  const rec=async p=>{const s=await db.doc('recruits/'+p.uid).get();return s.exists?s.data():null;};
  await sum(R,'Recruit Royal Test');await seen(R,'203.0.113.7');
  // the recruit last played from the recruiter's address: held, not paid, and not under the pact yet
  const A=await player(true);await sum(A,'Heldland');await seen(A,'203.0.113.7');
  assert.deepEqual(await account(A,{op:'recruit',by:R.uid}),{ok:false,why:'held'});
  let a=await rec(A);assert.equal(a.h,'ip');assert.equal(a.p,1);assert.equal(a.r,R.uid);
  assert.deepEqual(await account(A,{op:'recruit',by:R.uid}),{ok:false,why:'held'});
  const listed=await adm({op:'recruitHeld'});const row=listed.held.find(x=>x.id===A.uid);
  assert.ok(row&&row.h==='ip'&&row.name==='Heldland'&&row.rname==='Recruit Royal Test',JSON.stringify(listed));
  await assert.rejects(call(A,'adminConsole',{op:'recruitRule',uid:A.uid,ok:true}),e=>e.status==='PERMISSION_DENIED');
  assert.deepEqual(await adm({op:'recruitRule',uid:A.uid,ok:true}),{ok:true});
  a=await rec(A);assert.equal(a.h,undefined);assert.equal(a.hk,staff.uid);
  {const {t,...again}=await account(A,{op:'recruit',by:R.uid});assert.deepEqual(again,{ok:false,why:'done'},'released: the recruit collects');assert.ok(t>0);}
  await assert.rejects(adm({op:'recruitRule',uid:A.uid,ok:true}),e=>e.status==='FAILED_PRECONDITION');
  assert.ok((await db.collection('adminAudit').where('target','==',A.uid).where('action','==','recruit_released').get()).size===1);
  // a browser that has played as the recruiter: held; refused, never paid
  const B=await player(true);await sum(B,'Deviceland');
  assert.deepEqual(await account(B,{op:'recruit',by:R.uid,dev:true}),{ok:false,why:'held'});
  assert.equal((await rec(B)).h,'dev');
  await adm({op:'recruitRule',uid:B.uid,ok:false});
  assert.equal((await rec(B)).h,'no');
  assert.deepEqual(await account(B,{op:'recruit',by:R.uid}),{ok:false,why:'refused'});
  // the lineage: a recruit of a recruit names the first recruiter as g
  const C=await player(true);await sum(C,'Grandland');
  assert.deepEqual(await account(C,{op:'recruit',by:A.uid}),{ok:true});
  assert.equal((await rec(C)).g,R.uid);
  // a region that needs players: meridian at no more than 60% of the average open region, as home/live counts them
  const live=db.doc('home/live'),was=await live.get();
  await live.set({v:1,at:Date.now(),r:Object.fromEntries(['meridian','frostmarch','northernpale','driftlands','silentmoors','wildwood','saffron','hollow','ashen','ironsteppe','gilded','verdantbasin','coralreach','emberisles','lanterncoast','jadeterraces','highcrags','cloudspine','obsidianrim','ambershallows','sunkenkingdoms','mistral','stormwrack','longvalley','greywater','scatteredcrown','terra'].map(id=>[id,{n:id==='meridian'?1:100,a:0,w:0}]))});
  const D=await player(true);await sum(D,'Quietland');
  assert.deepEqual(await account(D,{op:'recruit',by:R.uid}),{ok:true,e:1});
  assert.equal((await rec(D)).e,1);
  if(was.exists)await live.set(was.data());else await live.delete();
  // a double-rewards weekend: the founding gift and the steps reached during it pay twice
  const ev=await adm({op:'rcEvent',hours:48});assert.equal(ev.ev.m,2);
  await assert.rejects(adm({op:'rcEvent',hours:500}),e=>e.status==='INVALID_ARGUMENT');
  const E=await player(true);await sum(E,'Weekendland');
  const res=await account(E,{op:'recruit',by:R.uid});assert.equal(res.ok,true);assert.equal(res.x,2);
  const ej=JSON.parse((await db.doc('nations/'+E.uid).get()).get('j'));
  await db.doc('nations/'+E.uid).update({j:JSON.stringify({...ej,founded:Date.now()-DAY,cities:[{id:1},{id:2}]})});
  const st=await account(E,{op:'recruitStep'});assert.equal(st.m,4);assert.equal(st.xm,4);
  assert.equal((await adm({op:'rcEvent',hours:0})).ev,null);
  assert.equal((await db.doc('rcEvent/live').get()).get('m'),1);
  // the funnel: a guest opened the link through WhatsApp and founded, and waits for a sign-in
  const G=await player();await sum(G,'Guestland');
  assert.deepEqual(await account(G,{op:'recruitOpen',by:R.uid,via:'wa'}),{ok:true});
  assert.deepEqual(await account(G,{op:'recruit',by:R.uid,via:'wa'}),{ok:false,why:'guest'});
  const tr=(await db.doc('recruitTrail/'+G.uid).get()).data();assert.equal(tr.v,'wa');assert.ok(tr.o&&tr.f&&!tr.l);
  const fun=await account(R,{op:'recruitMine'});
  assert.ok(fun.ok&&fun.o===5&&fun.f===5&&fun.n===4,JSON.stringify(fun));
  assert.deepEqual(fun.wait.map(w=>[w.id,w.name,w.reg]),[[G.uid,'Guestland','meridian']]);
  // the note: plain words only, readable by anyone, taken down by the staff
  await rejects(account(R,{op:'recruitNote',m:'Join me at www.example.com today'}),'rc_note_link');
  await rejects(account(R,{op:'recruitNote',m:'Our server: discord.gg/abc'}),'rc_note_link');
  assert.deepEqual(await account(R,{op:'recruitNote',m:'  Come and be my\nneighbour!  '}),{ok:true,m:'Come and be my neighbour!'});
  assert.equal((await db.doc('recruitNote/'+R.uid).get()).get('m'),'Come and be my neighbour!');
  await assert.rejects(adm({op:'recruitNoteClear',uid:R.uid}),e=>e.status==='INVALID_ARGUMENT');
  await adm({op:'recruitNoteClear',uid:R.uid,reason:'Test'});
  assert.equal((await db.doc('recruitNote/'+R.uid).get()).exists,false);
  const info=await adm({op:'player',uid:A.uid});assert.equal(info.rc.by,R.uid);assert.equal(info.rc.byName,'Recruit Royal Test');
  // /join/ links: one per player from the nation's name, -2 when taken, and the page and picture they serve
  const j1=await account(R,{op:'joinLink'});assert.equal(j1.s,'recruit-royal-test');
  assert.deepEqual(await account(R,{op:'joinLink'}),j1);
  const twin=await player(true);await sum(twin,'Recruit Royal Test');
  assert.equal((await account(twin,{op:'joinLink'})).s,'recruit-royal-test-2');
  await assert.rejects(account(R,{op:'joinCard',img:'data:image/png;base64,iVBORw0KGgo='}),e=>e.status==='INVALID_ARGUMENT');
  const jpeg=(w,h)=>'data:image/jpeg;base64,'+Buffer.from([0xff,0xd8,0xff,0xe0,0,16,...Array(14).fill(0),0xff,0xc0,0,17,8,h>>8,h&255,w>>8,w&255,3,...Array(9).fill(0),0xff,0xd9]).toString('base64');
  await assert.rejects(account(R,{op:'joinCard',img:jpeg(600,315)}),e=>e.status==='INVALID_ARGUMENT');
  const card=await account(R,{op:'joinCard',img:jpeg(1200,630)});assert.ok(card.ok&&card.h);
  const page=await fetch(`http://${FN}/${PROJECT}/europe-west1/paddle/join/${j1.s}?via=qr`),html=await page.text();
  assert.equal(page.status,200);
  assert.match(html,/og:title" content="Recruit Royal Test invites you to found a nation in Edictum"/);
  assert.match(html,new RegExp('location\\.replace\\("/\\?recruit='+R.uid+'&rg=meridian&via=qr"\\)'));
  assert.match(html,/card\.jpg\?v=/);
  const pic=await fetch(`http://${FN}/${PROJECT}/europe-west1/paddle/join/${j1.s}/card.jpg`);
  assert.equal(pic.status,200);assert.equal(pic.headers.get('content-type'),'image/jpeg');
  assert.equal((await fetch(`http://${FN}/${PROJECT}/europe-west1/paddle/join/no-such-slug`).then(r=>r.text())).includes('recruit='),false);
  // the joint goal: a trade between the two within two weeks of the filing
  const dj=JSON.parse((await db.doc('nations/'+D.uid).get()).get('j'));
  await db.doc('nations/'+D.uid).update({j:JSON.stringify({...dj,founded:Date.now()-DAY,log:[{t:Date.now(),k:'trade',a:R.uid,b:'Recruit Royal Test'}]})});
  assert.equal((await account(D,{op:'recruitStep'})).m&8,8);
  // the recruits' pact: no war between a recruit and its recruiter for a month; a refused claim binds nobody
  const record={reg:'meridian',name:R.uid,pop:10,army:1,cl:0,updatedAt:Date.now()},n={reg:'meridian',name:R.uid,pop:10};
  const war=id=>civic(R,{op:'authorizeSave',record:{...record,j:JSON.stringify({...n,wars:{[id]:{t:Date.now()}}})},rev:1});
  await rejects(war(D.uid),'rc_pact');
  // a war refused names its nation, so that the page takes it back and the next save goes through
  const named=(p,code,d)=>assert.rejects(p,e=>e.code===code&&e.details.d===d);
  await named(war(D.uid),'rc_pact',D.uid);await named(war('nobody-by-this-id'),'invalid_opponent','nobody-by-this-id');
  const eleven=Object.fromEntries(Array.from({length:11},(_,i)=>['nobody-by-this-id-'+i,{t:Date.now()-1000*(11-i)}]));
  await named(civic(R,{op:'authorizeSave',record:{...record,j:JSON.stringify({...n,wars:eleven})},rev:1}),'war_many','nobody-by-this-id-10');
  await rejects(war(A.uid),'rc_pact');
  assert.ok((await war(B.uid)).permit);
  await rejects(civic(D,{op:'authorizeSave',record:{...record,name:D.uid,j:JSON.stringify({...n,name:D.uid,wars:{[R.uid]:{t:Date.now()}}})},rev:1}),'rc_pact');
});

test('Community Board: authors and repliers follow a topic, each reply counts on the other followers’ copies, and muting stops it',async()=>{
  const a=await player(true),b=await player(true),c=await player(true),g=await player(),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  const t=await civic(a,{op:'cbTopic',reg:'meridian',ti:'Iron for oil?',x:'Who trades?'});
  const w=(p,id=t.id)=>db.doc('cbWatch/'+p.uid+'/t/'+id).get().then(s=>s.exists?s.data():null),subs=()=>db.doc('cbSubs/'+t.id).get();
  let wa=await w(a);assert.equal(wa.f,1);assert.equal(wa.n,0);assert.equal(wa.reg,'meridian');assert.equal(wa.ti,'Iron for oil?');
  assert.deepEqual((await subs()).get('f'),{[a.uid]:1});
  await civic(b,{op:'cbReply',reg:'meridian',topic:t.id,x:'I do.'});
  wa=await w(a);assert.equal(wa.n,1);assert.equal(wa.nm,b.uid);assert.ok(wa.nt>Date.now()-60000);
  let wb=await w(b);assert.equal(wb.f,1);assert.equal(wb.n,0);
  // anyone who reads the board may follow, a guest too
  assert.deepEqual(await civic(g,{op:'cbFollow',reg:'meridian',topic:t.id,on:true}),{ok:true,f:1});assert.equal((await w(g)).f,1);
  await civic(c,{op:'cbReply',reg:'meridian',topic:t.id,x:'Me too.'});
  wa=await w(a);assert.equal(wa.n,2);assert.equal(wa.nm,c.uid);assert.equal((await w(b)).n,1);assert.equal((await w(g)).n,1);assert.equal((await w(c)).n,0);
  // b mutes it: replying again does not follow it again
  await civic(b,{op:'cbFollow',reg:'meridian',topic:t.id,on:false});wb=await w(b);assert.equal(wb.f,0);assert.equal(wb.n,0);
  await db.doc('cbPace/'+b.uid).delete();
  await civic(b,{op:'cbReply',reg:'meridian',topic:t.id,x:'Still here.'});
  assert.equal((await w(b)).f,0);assert.equal((await w(b)).n,0);assert.equal((await subs()).get('f')[b.uid],0);assert.equal((await w(a)).n,3);
  // a topic from before following began: its author follows it from the first reply
  const old=db.collection('cb/meridian/posts').doc();await old.set({a:c.uid,nm:c.uid,rg:'meridian',ti:'An old topic',x:'Old words',tg:'general',t:Date.now()-DAY,la:Date.now()-DAY,rc:0});
  await db.doc('cbPace/'+a.uid).delete();await civic(a,{op:'cbReply',reg:'meridian',topic:old.id,x:'Late answer'});
  assert.equal((await w(c,old.id)).n,1);assert.equal((await w(a,old.id)).f,1);
  // a hidden topic's title leaves the copies and comes back; moved, they follow it; deleted, they go
  await civic(staff,{op:'cbMod',act:'hide',reg:'meridian',topic:t.id});assert.equal((await w(a)).ti,'');
  await civic(staff,{op:'cbMod',act:'unhide',reg:'meridian',topic:t.id});assert.equal((await w(a)).ti,'Iron for oil?');
  await civic(staff,{op:'cbMod',act:'move',reg:'meridian',topic:t.id,to:'wildwood'});assert.equal((await w(a)).reg,'wildwood');assert.equal((await subs()).get('reg'),'wildwood');
  await civic(staff,{op:'cbDelete',reg:'wildwood',topic:t.id});
  assert.equal(await w(a),null);assert.equal(await w(b),null);assert.equal(await w(g),null);assert.equal((await subs()).exists,false);
  await rejects(civic(a,{op:'cbFollow',reg:'wildwood',topic:t.id,on:true}),'cb_missing');
  await assert.rejects(civic(a,{op:'cbFollow',reg:'wildwood',topic:'nope',on:true}),e=>e.status==='INVALID_ARGUMENT');
});

test('Community Board: one reaction per nation on each post, the same again takes it back; a reply quotes a post under its own topic',async()=>{
  const a=await player(true),b=await player(true),g=await player(),x=await player(true),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  const t=await civic(a,{op:'cbTopic',reg:'meridian',ti:'React to me',x:'Words'});
  const r1=await civic(b,{op:'cbReply',reg:'meridian',topic:t.id,x:'A reply'});
  const ref=db.doc('cb/meridian/posts/'+t.id),rref=ref.collection('posts').doc(r1.id),la=(await ref.get()).get('la');
  assert.deepEqual(await civic(g,{op:'cbReact',reg:'meridian',topic:t.id,e:'heart'}),{e:'heart'});
  await civic(b,{op:'cbReact',reg:'meridian',topic:t.id,e:'up'});
  assert.deepEqual((await ref.get()).get('rv'),{[g.uid]:'heart',[b.uid]:'up'});
  await civic(g,{op:'cbReact',reg:'meridian',topic:t.id,e:'party'});assert.equal((await ref.get()).get('rv')[g.uid],'party');
  assert.deepEqual(await civic(g,{op:'cbReact',reg:'meridian',topic:t.id,e:'party'}),{e:''});assert.equal((await ref.get()).get('rv')[g.uid],undefined);
  assert.equal((await ref.get()).get('la'),la);
  await civic(a,{op:'cbReact',reg:'meridian',topic:t.id,reply:r1.id,e:'think'});assert.deepEqual((await rref.get()).get('rv'),{[a.uid]:'think'});
  assert.deepEqual((await db.doc('cbRx/'+a.uid).get()).get('p'),['meridian/'+t.id+'/'+r1.id]);
  await assert.rejects(civic(a,{op:'cbReact',reg:'meridian',topic:t.id,e:'angry'}),e=>e.status==='INVALID_ARGUMENT');
  // quotes: a reply under the same topic, or the topic itself; never another topic's post
  await db.doc('cbPace/'+a.uid).delete();
  const q1=await civic(a,{op:'cbReply',reg:'meridian',topic:t.id,x:'Quoting you',q:r1.id});assert.equal((await ref.collection('posts').doc(q1.id).get()).get('q'),r1.id);
  await db.doc('cbPace/'+a.uid).delete();
  const q2=await civic(a,{op:'cbReply',reg:'meridian',topic:t.id,x:'Quoting the topic',q:t.id});assert.equal((await ref.collection('posts').doc(q2.id).get()).get('q'),t.id);
  const other=await civic(x,{op:'cbTopic',reg:'meridian',ti:'Another topic',x:'Elsewhere'});
  await db.doc('cbPace/'+a.uid).delete();
  await rejects(civic(a,{op:'cbReply',reg:'meridian',topic:t.id,x:'Wrong topic',q:other.id}),'cb_quote_missing');
  await assert.rejects(civic(a,{op:'cbReply',reg:'meridian',topic:t.id,x:'Bad id',q:'nope'}),e=>e.status==='INVALID_ARGUMENT');
  // a hidden reply is neither quoted nor reacted to
  await civic(staff,{op:'cbMod',act:'hide',reg:'meridian',topic:t.id,reply:r1.id});
  await rejects(civic(a,{op:'cbReply',reg:'meridian',topic:t.id,x:'Quoting the hidden',q:r1.id}),'cb_quote_missing');
  await rejects(civic(g,{op:'cbReact',reg:'meridian',topic:t.id,reply:r1.id,e:'up'}),'cb_missing');
  // the account closes: its reactions, the topics it followed and its profile go with it
  await db.doc('nations/'+a.uid).delete();await account(a,{op:'close'});
  assert.equal(((await rref.get()).get('rv')||{})[a.uid],undefined);
  assert.equal((await db.doc('cbRx/'+a.uid).get()).exists,false);assert.equal((await db.doc('cbUser/'+a.uid).get()).exists,false);
  assert.equal((await db.collection('cbWatch/'+a.uid+'/t').get()).size,0);assert.equal(((await db.doc('cbSubs/'+t.id).get()).get('f')||{})[a.uid],undefined);
});

test('Community Board: a nation’s board profile counts its posts and carries its rank, alliance, marks and signature',async()=>{
  const a=await player(true),b=await player(true),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  // posts from before profiles are counted once, at the next post
  const old=db.collection('cb/meridian/posts').doc();await old.set({a:a.uid,nm:a.uid,rg:'meridian',ti:'Older',x:'x',tg:'general',t:1,la:1,rc:1});
  await old.collection('posts').doc().set({a:a.uid,nm:a.uid,rg:'meridian',x:'An older reply',t:2});
  await db.doc('shop/'+a.uid).set({owns:{founder:Date.now()},vip:{until:Date.now()+DAY}});
  await db.doc('alliances/al-'+a.uid).set({name:'The Iron Pact',tg:'IP1',col:'#aa3311',reg:'meridian',mem:{[a.uid]:{t:1}}});await db.doc('allyOf/'+a.uid).set({a:'al-'+a.uid,reg:'meridian',t:1});
  const t=await civic(a,{op:'cbTopic',reg:'meridian',ti:'My profile',x:'Hello',rk:7});
  let u=(await db.doc('cbUser/'+a.uid).get()).data();
  assert.equal(u.n,3);assert.equal(u.rk,7);assert.deepEqual(u.al,{n:'The Iron Pact',c:'#AA3311',t:'IP1'});assert.equal(u.cl,true);assert.equal(u.fd,true);assert.equal(u.nm,a.uid);assert.equal(u.rg,'meridian');
  await db.doc('cbPace/'+a.uid).delete();await db.doc('allyOf/'+a.uid).delete();await db.doc('shop/'+a.uid).set({owns:{founder:1}});
  const r=await civic(a,{op:'cbReply',reg:'meridian',topic:t.id,x:'Again',rk:500});
  u=(await db.doc('cbUser/'+a.uid).get()).data();assert.equal(u.n,4);assert.equal(u.rk,undefined);assert.equal(u.al,undefined);assert.equal(u.cl,undefined);assert.equal(u.fd,true);
  // the signature: the player's own line, a guest's too; staff take one away
  assert.deepEqual(await civic(a,{op:'cbSig',sg:'  Long   live the Pact!  '}),{ok:true,sg:'Long live the Pact!'});assert.equal((await db.doc('cbUser/'+a.uid).get()).get('sg'),'Long live the Pact!');
  assert.deepEqual(await civic(await player(),{op:'cbSig',sg:'A guest'}),{ok:true,sg:'A guest'});
  await assert.rejects(civic(b,{op:'cbMod',act:'nosig',reg:'meridian',topic:t.id,reply:r.id}),e=>e.status==='PERMISSION_DENIED');
  await civic(staff,{op:'cbMod',act:'nosig',reg:'meridian',topic:t.id,reply:r.id,reason:'Rude'});assert.equal((await db.doc('cbUser/'+a.uid).get()).get('sg'),undefined);
  const log=await db.collection('adminAudit').where('topic','==',t.id).where('action','==','board_nosig').get();assert.equal(log.size,1);assert.equal(log.docs[0].get('x'),'Long live the Pact!');
  await civic(a,{op:'cbSig',sg:'Peace'});await civic(a,{op:'cbSig',sg:''});assert.equal((await db.doc('cbUser/'+a.uid).get()).get('sg'),undefined);
  // a post deleted lowers its author's count; a topic deleted takes its replies' counts too
  await civic(b,{op:'cbReply',reg:'meridian',topic:t.id,x:'A reply of b'});assert.equal((await db.doc('cbUser/'+b.uid).get()).get('n'),1);
  await civic(a,{op:'cbDelete',reg:'meridian',topic:t.id,reply:r.id});assert.equal((await db.doc('cbUser/'+a.uid).get()).get('n'),3);
  await civic(staff,{op:'cbDelete',reg:'meridian',topic:t.id});
  assert.equal((await db.doc('cbUser/'+a.uid).get()).get('n'),2);assert.equal((await db.doc('cbUser/'+b.uid).get()).get('n'),0);
  // the Edictum team's posts are nobody's
  await civic(staff,{op:'cbTopic',reg:'meridian',ti:'Team news',x:'Hello all',as:'team'});assert.equal((await db.doc('cbUser/'+staff.uid).get()).exists,false);
});

test('Community Board posts are paced: one every 30 seconds, 20 an hour, 5 of them topics; staff are not',async()=>{
  const r=await player(true),now=Date.now(),ago=(k,ms)=>Array.from({length:k},(_,i)=>now-(i+1)*ms);
  const topic=(p,i)=>civic(p,{op:'cbTopic',reg:'meridian',ti:'Topic number '+i,x:'Some words',tg:'general'});
  const reply=(p,id,x)=>civic(p,{op:'cbReply',reg:'meridian',topic:id,x});
  const first=await topic(r,1);
  await assert.rejects(reply(r,first.id,'Too soon'),e=>e.code==='cb_paced'&&/post again in \d+ seconds/.test(e.message));
  await db.doc('cbPace/'+r.uid).set({p:[now-31000],q:[now-31000]});
  assert.ok((await reply(r,first.id,'Now it fits')).id);
  await db.doc('cbPace/'+r.uid).set({p:ago(5,60000),q:ago(5,60000)});
  await assert.rejects(topic(r,2),e=>e.code==='cb_paced'&&/5 topics in the last hour/.test(e.message));
  assert.ok((await reply(r,first.id,'A reply still fits')).id);
  await db.doc('cbPace/'+r.uid).set({p:ago(20,60000),q:[]});
  await assert.rejects(reply(r,first.id,'The twenty-first'),e=>e.code==='cb_paced'&&/20 times in the last hour/.test(e.message));
  const staff=await player(true);await auth.setCustomUserClaims(staff.uid,{mod:true});
  const t=await topic(staff,3);assert.ok((await reply(staff,t.id,'At once')).id);
});

test('A save dated over a day ahead is refused; a permit lists the new claims and finds; old letters become letters/',async()=>{
  const g=await player(),base={reg:'meridian',name:g.uid,pop:10,army:1,cl:0};
  const save=(n,extra={})=>civic(g,{op:'authorizeSave',record:{...base,updatedAt:Date.now(),j:JSON.stringify({reg:'meridian',name:g.uid,pop:10,...n}),...extra},rev:1});
  await rejects(save({},{updatedAt:Date.now()+2*DAY}),'clock_ahead');
  const dm=[{w:'some-player-1',t:111,x:'Hello there'},{w:'npc-vellmark',t:112,x:'To a computer nation'},{w:'npc-vellmark',t:113,x:'Its reply',i:1},{w:'office-monuments',t:114,x:'To an office'}];
  await db.doc('nations/'+g.uid).update({j:JSON.stringify({reg:'meridian',name:g.uid,pop:10,claims:[{c:5,t:1}],disc:[{s:3,o:'found',t:1}],dm})});
  const kept=await save({claims:[{c:5,t:1}],dm});
  assert.deepEqual(kept.sk,[],'nothing new to stamp');
  assert.equal((await db.collection('letters').where('by','==',g.uid).get()).size,0,'a save that still carries the letters moves none');
  const p=await save({claims:[{c:5,t:1},{c:6,t:2}],disc:[{s:3,o:'found',t:1},{s:4,o:'great',t:2},{s:9,o:'nothing',t:3}]});
  assert.deepEqual([...p.sk].sort(),['c6','s4']);
  const l=await db.doc(`letters/${g.uid}~some-player-1~111`).get();
  assert.equal(l.get('x'),'Hello there');assert.equal(l.get('to'),'some-player-1');assert.equal(l.get('t'),111);
  assert.equal((await db.collection('letters').where('by','==',g.uid).get()).size,1,'only letters to players');
});

/* ── alliances (functions/alliances.js) ── */
const allianceOf = async aid => (await db.doc('alliances/' + aid).get()).data();
async function record(p, patch) { const s = await db.doc('nations/' + p.uid).get(), n = JSON.parse(s.get('j')); Object.assign(n, patch); await s.ref.update({ j: JSON.stringify(n) }); }
const BLOCS = ['npc-vellmark', 'npc-karvesk', 'npc-lucanto', 'npc-ilsund', 'npc-marrowmere'];

test('Alliances: founded by a nation of 10 million, a guest too, joined on request, run by office holders, and passed on when the leader leaves', async () => {
  const f = await player(true, true), b = await player(true, true), c = await player(), g = await player(true, true), name = 'Pact ' + crypto.randomUUID().slice(0, 8);
  /* a guest founds one like any nation, and leads it */
  const { aid: gaid } = await civic(c, { op: 'alFound', name: name + ' G' });
  assert.equal((await allianceOf(gaid)).ld, c.uid);
  await civic(c, { op: 'alLeave', aid: gaid, disband: true });
  const { aid } = await civic(f, { op: 'alFound', name, mo: 'Together', ty: 'trade', acc: 'apply', col: '#2a9d8f', em: { p: 'tri-h', c: ['#C8102E', '#FFFFFF', '#152450'], e: 'star', ec: '#F2C230' } });
  let A = await allianceOf(aid);
  assert.equal(A.ld, f.uid); assert.equal(A.ty, 'trade'); assert.equal(A.col, '#2A9D8F'); assert.ok(A.mem[f.uid]);
  assert.equal((await db.doc('allyOf/' + f.uid).get()).get('a'), aid);
  await rejects(civic(g, { op: 'alFound', name: name.toUpperCase() }), 'al_name');
  /* one alliance of each type: a second trade bloc is refused */
  await rejects(civic(f, { op: 'alFound', name: name + ' II', ty: 'trade' }), 'al_member');
  /* the short code: 2 to 4 letters or numbers, kept in capitals, one per region; only the leader sets it */
  for (const tg of ['X', 'ABCDE', 'A-B', 'É1', 'A B']) await assert.rejects(civic(f, { op: 'alEdit', aid, tg }), e => e.status === 'INVALID_ARGUMENT' && /2 to 4 letters/.test(e.message), tg);
  assert.equal((await allianceOf(aid)).tg, undefined, 'a refused code leaves none');
  await civic(f, { op: 'alEdit', aid, tg: ' p7 ' });
  assert.equal((await allianceOf(aid)).tg, 'P7');
  await rejects(civic(g, { op: 'alFound', name: 'Coded ' + crypto.randomUUID().slice(0, 8), tg: 'p7' }), 'al_tag');
  /* alliance looks: the second colour and the coat of arms, the leader's to set, or to give back to the banner */
  await assert.rejects(civic(f, { op: 'alEdit', aid, ac: 'teal' }), e => e.status === 'INVALID_ARGUMENT', 'a second colour is a colour');
  await civic(f, { op: 'alEdit', aid, ac: '#e9c46a', ar: { s: 'heater', d: 'fess', t: ['gules', 'or'], c: 'lion', ct: 'argent', z: 1 } });
  A = await allianceOf(aid); assert.equal(A.ac, '#E9C46A'); assert.deepEqual(A.ar, { s: 'heater', d: 'fess', t: ['gules', 'or'], c: 'lion', ct: 'argent' });
  for (const ar of [{ s: 'heater', d: 'fess', t: ['gules'], c: 'lion', ct: 'or' }, { s: 'heater', d: 'fess', t: ['gules', 'or'], c: '<b>', ct: 'or' }, 'arms'])
    await assert.rejects(civic(f, { op: 'alEdit', aid, ar }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(ar));
  await civic(f, { op: 'alEdit', aid, ac: '', ar: null });
  A = await allianceOf(aid); assert.equal(A.ac, ''); assert.equal(A.ar, null);
  /* founding opens at 7.5 million */
  await db.doc('nations/' + g.uid).update({ pop: 7.4 });
  await rejects(civic(g, { op: 'alFound', name: 'Too small' }), 'al_small');
  await db.doc('nations/' + g.uid).update({ pop: 7.5 });
  const big = await civic(g, { op: 'alFound', name: 'Just big enough ' + crypto.randomUUID().slice(0, 8), tg: 'jb75' });
  assert.equal((await allianceOf(big.aid)).tg, 'JB75', 'a code given when founding is kept');
  await rejects(civic(f, { op: 'alEdit', aid, tg: 'JB75' }), 'al_tag');
  await civic(g, { op: 'alLeave', aid: big.aid, disband: true });
  /* asking: a note waits for an officer; a guest may ask too */
  await civic(b, { op: 'alRequest', aid, x: 'We share a river.' });
  await civic(c, { op: 'alRequest', aid });
  A = await allianceOf(aid); assert.equal(A.rq[b.uid].x, 'We share a river.'); assert.ok(A.rq[c.uid]);
  await assert.rejects(civic(b, { op: 'alAnswer', aid, id: c.uid, yes: true }));
  assert.equal((await civic(f, { op: 'alAnswer', aid, id: b.uid, yes: true })).joined, true);
  /* who let it in is kept on the membership and in the log, so that member's game counts it (Open Doors, 4 Dec 2026) */
  A = await allianceOf(aid); assert.equal(A.mem[b.uid].by, f.uid); assert.ok(A.log.some(e => e.k === 'admit' && e.a === b.uid && e.x === f.uid));
  /* no officer is made any more (alliance roles, 4 December 2026): the trade bloc's Registrar keeps the gate */
  await rejects(civic(f, { op: 'alRole', aid, id: b.uid, r: 'o' }), 'al_office');
  await civic(f, { op: 'alRole', aid, id: b.uid, r: 'g' });
  assert.equal((await civic(b, { op: 'alAnswer', aid, id: c.uid, yes: true })).joined, true);
  A = await allianceOf(aid); assert.equal(A.mem[b.uid].r, 'g'); assert.ok(A.mem[c.uid]); assert.equal(A.xp, 20);
  assert.equal(A.mem[c.uid].by, b.uid, 'the Registrar who approved it');
  /* the Registrar removes members, never the leader */
  await assert.rejects(civic(b, { op: 'alRemove', aid, id: f.uid }));
  /* the leader leaves: an office holder leads (the Second first, had there been one) */
  await civic(f, { op: 'alLeave', aid });
  A = await allianceOf(aid); assert.equal(A.ld, b.uid); assert.equal(A.mem[f.uid], undefined); assert.equal(A.mem[b.uid].r, undefined);
  assert.equal((await db.doc('allyOf/' + f.uid).get()).exists, false);
  assert.ok(A.log.some(e => e.k === 'leader' && e.a === b.uid && e.x === 'left'));
  /* an invitation-only alliance turns away a request; an invitation lets the nation in */
  await civic(b, { op: 'alEdit', aid, acc: 'invite', mo: 'Closed doors' });
  await rejects(civic(f, { op: 'alRequest', aid }), 'al_closed');
  await civic(b, { op: 'alInvite', aid, id: f.uid });
  assert.equal((await allianceOf(aid)).ivb[f.uid], b.uid, 'who sent the invitation is kept');
  assert.equal((await civic(f, { op: 'alRequest', aid })).joined, true);
  /* an invitation accepted later is an admission by the member who sent it */
  A = await allianceOf(aid); assert.equal(A.mem[f.uid].by, b.uid); assert.ok(A.log.some(e => e.k === 'admit' && e.a === f.uid && e.x === b.uid));
  /* the new leader keeps the code, or clears it for the initials; a member (the old leader, back) cannot change it */
  assert.equal((await allianceOf(aid)).tg, 'P7');
  await assert.rejects(civic(f, { op: 'alEdit', aid, tg: 'CC' }), e => e.status === 'PERMISSION_DENIED' && /leader/.test(e.message));
  assert.equal((await allianceOf(aid)).tg, 'P7');
  await civic(b, { op: 'alEdit', aid, tg: '' });
  assert.equal((await allianceOf(aid)).tg, '');
  /* a new type goes to the members' vote, passed once more than half say yes; then it waits a week */
  assert.equal((await civic(b, { op: 'alEdit', aid, ty: 'def' })).vote, true);
  assert.equal((await allianceOf(aid)).ty, 'trade', 'not until the vote passes');
  await rejects(civic(b, { op: 'alEdit', aid, ty: 'culture' }), 'al_vote_open');
  assert.equal((await civic(c, { op: 'alVote', aid, yes: true })).passed, true);
  assert.equal((await allianceOf(aid)).ty, 'def');
  assert.equal((await db.doc('allyOf/' + c.uid).get()).get('s').def, aid, 'the seat moves with the type');
  await rejects(civic(b, { op: 'alEdit', aid, ty: 'research' }), 'al_type_wait');
  /* the leader dissolves it */
  await civic(b, { op: 'alLeave', aid, disband: true });
  assert.equal((await db.doc('alliances/' + aid).get()).exists, false);
  for (const p of [b, c, f]) assert.equal((await db.doc('allyOf/' + p.uid).get()).exists, false);
});

test('Alliance banner: a design from the Flag Studio (fj, a flag’s JSON) is kept beside the simple banner; a bad one is refused, null gives it back', async () => {
  const h = await player(true, true), name = 'Banner ' + crypto.randomUUID().slice(0, 8);
  const { aid } = await civic(h, { op: 'alFound', name, ty: 'trade', acc: 'apply', col: '#2a9d8f' });
  let A;
  const fj = JSON.stringify({ p: 'tri-v', c: ['#123456', '#FFFFFF', '#AA0000'], e: 'star', ec: '#F2C230', bd: 'frame', bdc: '#000000' });
  await civic(h, { op: 'alEdit', aid, fj, em: { p: 'tri-v', c: ['#123456', '#FFFFFF', '#AA0000'], e: 'star', ec: '#F2C230' } });
  A = await allianceOf(aid); assert.equal(A.fj, fj); assert.equal(A.em.p, 'tri-v');
  for (const bad of ['{}', 'flag', '{"p":"plain","c":["<b>"]}', JSON.stringify({ p: 'plain', c: [], x: 'y'.repeat(6000) }), 42, ['a'], '[1,2]'])
    await assert.rejects(civic(h, { op: 'alEdit', aid, fj: bad }), e => e.status === 'INVALID_ARGUMENT', String(bad).slice(0, 40));
  assert.equal((await allianceOf(aid)).fj, fj, 'a refused design leaves the one before');
  await civic(h, { op: 'alEdit', aid, fj: null });
  assert.equal((await allianceOf(aid)).fj, null);
});

test('Alliances: pledges are credited once, projects need the level and the treasury, and the daily tally earns renown and replaces an absent leader', async () => {
  const f = await player(true, true), b = await player(true, true), now = Date.now();
  const { aid } = await civic(f, { op: 'alFound', name: 'Treasury ' + crypto.randomUUID().slice(0, 8), ty: 'trade', acc: 'open' });
  await civic(b, { op: 'alRequest', aid });
  await record(f, { alp: [{ t: now - 2000, k: 'goods', q: 50, a: aid }, { t: now - 1000, k: 'timber', q: 45, a: aid }, { t: now - 900, k: 'iron', q: 9, a: 'elsewhere' }] });
  const d1 = await civic(f, { op: 'alDonate', aid });
  assert.deepEqual(d1.credited, { goods: 50, timber: 45 }); assert.equal(d1.xp, 9);
  assert.deepEqual((await civic(f, { op: 'alDonate', aid })).credited, {});
  let A = await allianceOf(aid); assert.equal(A.tr.goods, 50); assert.equal(A.dn[f.uid].lt, now - 1000);
  await rejects(civic(f, { op: 'alBuild', aid, p: 'market' }), 'al_level');
  await civic(f, { op: 'alBuild', aid, p: 'hall' });
  A = await allianceOf(aid); assert.equal(A.pj.hall, 1); assert.equal(A.tr.timber, 5); assert.equal(A.tr.goods, 20);
  await rejects(civic(f, { op: 'alBuild', aid, p: 'granary' }), 'al_treasury');
  await assert.rejects(civic(b, { op: 'alBuild', aid, p: 'granary' }));
  /* the tally: a deal between the two, a gift, a battle fought in an ally's war, both active; once a day */
  await record(f, { deals: [{ id: 'd1', w: b.uid, g: ['food', 1], r: ['iron', 1], t: now - 5000 }], gft: [{ id: 'g1', to: b.uid, k: 'card', m: 0, t: now - 4000 }] });
  await record(b, { deals: [{ id: 'd1', w: f.uid, a: 1, g: ['iron', 1], r: ['food', 1], t: now - 4500 }], conq: [{ c: 5, t: now - 3000, w: f.uid, d: 'npc-x' }] });
  await db.doc('alliances/' + aid).update({ tt: now - 21 * 3600e3 });
  const t1 = await civic(b, { op: 'alTally', aid });
  assert.deepEqual(t1.parts, { active: 2, deals: 1, gifts: 1, battles: 1, calls: 0 });
  /* a trade bloc counts a deal between its members twice */
  assert.equal(t1.xp, 2 * 3 + 2 * 2 + 2 + 5);
  assert.equal((await civic(b, { op: 'alTally', aid })).skipped, true);
  /* a leader away for a week hands over to a member who still plays */
  await db.doc('nations/' + f.uid).update({ updatedAt: now - 8 * 86400000 });
  await db.doc('alliances/' + aid).update({ tt: now - 21 * 3600e3 });
  await civic(b, { op: 'alTally', aid });
  A = await allianceOf(aid); assert.equal(A.ld, b.uid); assert.ok(A.mem[f.uid], 'the old leader stays a member');
  assert.ok(A.log.some(e => e.k === 'leader' && e.x === 'away'));
  /* a Hall of Chronicles of level 2: a fifth more renown, rounded, and named in the tally */
  await db.doc('alliances/' + aid).update({ tt: now - 21 * 3600e3, 'pj.chronicle': 2 });
  const xp0 = (await allianceOf(aid)).xp, t3 = await civic(b, { op: 'alTally', aid }), base = t3.xp - t3.parts.chron;
  assert.ok(base > 0 && t3.parts.chron === Math.round(base * 0.2), JSON.stringify(t3));
  assert.equal((await allianceOf(aid)).xp, xp0 + t3.xp);
});

test('Alliances: gold pledges fill the vault (whole bars, a pledge’s worth at most), earn renown like materials, pay no loan, and gildings spend the vault once a level', async () => {
  const f = await player(true, true), b = await player(true, true), now = Date.now();
  const { aid } = await civic(f, { op: 'alFound', name: 'Gilt ' + crypto.randomUUID().slice(0, 8), ty: 'trade', acc: 'open' });
  await civic(b, { op: 'alRequest', aid });
  await record(b, { alp: [{ t: now - 3000, k: 'gold', q: 30, a: aid }, { t: now - 2500, k: 'gold', q: 80, a: aid }, { t: now - 2000, k: 'gold', q: 2.7, a: aid }, { t: now - 1500, k: 'goods', q: 20, a: aid }] });
  const d = await civic(b, { op: 'alDonate', aid });
  assert.deepEqual(d.credited, { goods: 20, gold: 82 }, 'whole bars, 50 at most in one pledge');
  assert.equal(d.xp, Math.min(50, Math.floor((20 + 82 * 10) / 10)));
  let A = await allianceOf(aid);
  assert.equal(A.au, 82); assert.equal(A.dn[b.uid].au, 82); assert.equal(A.tr.goods, 20);
  assert.ok(A.log.some(e => e.k === 'donate' && /82 gold bars/.test(e.x)));
  assert.deepEqual((await civic(b, { op: 'alDonate', aid })).credited, {}, 'credited once');
  /* the works officer gilds; a plain member may not; each level once, the vault paying */
  await assert.rejects(civic(b, { op: 'alGild', aid, g: 'banner' }));
  await assert.rejects(civic(f, { op: 'alGild', aid, g: 'roof' }), e => e.status === 'INVALID_ARGUMENT');
  assert.equal((await civic(f, { op: 'alGild', aid, g: 'banner' })).level, 1);
  await rejects(civic(f, { op: 'alGild', aid, g: 'banner' }), 'al_gilded');
  assert.equal((await civic(f, { op: 'alGild', aid, g: 'hall' })).vault, 82 - 25 - 40);
  await rejects(civic(f, { op: 'alGild', aid, g: 'hall' }), 'al_vault');
  A = await allianceOf(aid);
  assert.deepEqual(A.gd, { banner: 1, hall: 1 }); assert.equal(A.au, 17);
  assert.ok(A.log.some(e => e.k === 'gild' && e.x === 'hall:1'));
});

test('Alliances: computer nations join by affinity with the leader, and an alliance from before moves over under its founder', async () => {
  const data = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
  const npc = data.regions.find(r => r.id === 'meridian').npcs.find(n => !BLOCS.includes(n.id));
  const f = await player(true, true);
  const { aid } = await civic(f, { op: 'alFound', name: 'Machines ' + crypto.randomUUID().slice(0, 8) });
  /* values as far from the computer nation's as they go */
  const far = k => ((npc.s[k] ?? 50) >= 50 ? 0 : 100);
  await record(f, { s: { civil: far('civil'), econ: far('econ'), pol: far('pol') }, gw: {} });
  await rejects(civic(f, { op: 'alInvite', aid, id: npc.id }), 'al_affinity');
  await record(f, { s: { civil: npc.s.civil, econ: npc.s.econ, pol: npc.s.pol } });
  assert.equal((await civic(f, { op: 'alInvite', aid, id: npc.id })).joined, true);
  assert.equal((await db.doc('allyOf/' + npc.id).get()).get('a'), aid);
  await rejects(civic(f, { op: 'alInvite', aid, id: 'npc-vellmark' }), 'al_bloc');
  await civic(f, { op: 'alLeave', aid, disband: true });
  assert.equal((await db.doc('allyOf/' + npc.id).get()).exists, false);
  /* an old alliance: in its founder's record, with a member whose record names the founder */
  const L = await player(true, true), m = await player(true, true), now = Date.now();
  await record(L, { alli: { name: 'Old Guard', t: now - 10 * 86400000, inv: [{ id: m.uid, t: now - 9 * 86400000 }] } });
  await record(m, { allyOf: L.uid });
  assert.equal((await civic(m, { op: 'alMigrate', f: L.uid })).aid, L.uid);
  const A = await allianceOf(L.uid);
  assert.equal(A.name, 'Old Guard'); assert.equal(A.ld, L.uid); assert.ok(A.mem[m.uid]); assert.equal(A.xp, 50);
  assert.equal((await db.doc('allyOf/' + m.uid).get()).get('a'), L.uid);
  assert.equal((await civic(L, { op: 'alMigrate', f: L.uid })).aid, L.uid, 'asked again, it is already there');
  await civic(L, { op: 'alLeave', aid: L.uid, disband: true });
});

test('Alliance types: one alliance of each type, as many as the people allow; a type voted in moves every seat, and a member holding it twice chooses within a week', async () => {
  const f = await player(true, true), g = await player(true, true), b = await player(true, true), id = () => crypto.randomUUID().slice(0, 8);
  const ix = async p => (await db.doc('allyOf/' + p.uid).get()).data();
  await db.doc('nations/' + f.uid).update({ pop: 50 });
  const D = (await civic(f, { op: 'alFound', name: 'Shield ' + id(), ty: 'def', acc: 'open' })).aid;
  const T = (await civic(g, { op: 'alFound', name: 'Ledger ' + id(), ty: 'trade', acc: 'open' })).aid;
  await db.doc('nations/' + b.uid).update({ pop: 1 });
  /* b joins both: two alliances are available at any population */
  assert.equal((await civic(b, { op: 'alRequest', aid: D })).joined, true);
  assert.equal((await civic(b, { op: 'alRequest', aid: T })).joined, true);
  let X = await ix(b); assert.equal(X.v, 2); assert.equal(X.s.def, D); assert.equal(X.s.trade, T); assert.equal(X.a, D, 'the first alliance is the one worn');
  /* a third needs 7.5 million people */
  const C = (await civic(f, { op: 'alFound', name: 'Muse ' + id(), ty: 'culture', acc: 'open' })).aid;
  await rejects(civic(b, { op: 'alRequest', aid: C }), 'al_seats');
  await db.doc('nations/' + b.uid).update({ pop: 7.5 });
  assert.equal((await civic(b, { op: 'alRequest', aid: C })).joined, true);
  /* accepting an invitation for a fourth alliance requires 10 million */
  const R = (await civic(f, { op: 'alFound', name: 'Study ' + id(), ty: 'research', acc: 'invite' })).aid;
  await civic(f, { op: 'alInvite', aid: R, id: b.uid });
  await assert.rejects(civic(b, { op: 'alRequest', aid: R }), e => e.code === 'al_seats' && /10 million/.test(e.message));
  await db.doc('nations/' + b.uid).update({ pop: 10 });
  assert.equal((await civic(b, { op: 'alRequest', aid: R })).joined, true);
  await civic(f, { op: 'alLeave', aid: R, disband: true });
  /* the code worn in chat: one of its alliances, never another's */
  assert.equal((await civic(b, { op: 'alWear', aid: T })).a, T);
  assert.equal((await ix(b)).a, T);
  await rejects(civic(g, { op: 'alWear', aid: D }), 'al_no_member');
  /* projects belong to a type: a defence pact builds no Common Market */
  await db.doc('alliances/' + D).update({ xp: 600, tr: { goods: 500, food: 500, iron: 500, oil: 500, timber: 500 } });
  await rejects(civic(f, { op: 'alBuild', aid: D, p: 'market' }), 'al_pj_type');
  await civic(f, { op: 'alBuild', aid: D, p: 'arsenal' });
  /* a common tariff is a trade bloc's; a study a research accord's */
  await rejects(civic(f, { op: 'alEdit', aid: D, ct: true }), 'al_not_trade');
  await civic(g, { op: 'alEdit', aid: T, ct: true });
  assert.equal((await allianceOf(T)).ct, true);
  /* a customs union (1 December 2026): the common tariff's level, one of the set levels, a trade bloc's only */
  await civic(g, { op: 'alEdit', aid: T, ctl: 30 });
  assert.equal((await allianceOf(T)).ctl, 30);
  await assert.rejects(civic(g, { op: 'alEdit', aid: T, ctl: 15 }), e => e.status === 'INVALID_ARGUMENT');
  await rejects(civic(f, { op: 'alEdit', aid: D, ctl: 20 }), 'al_not_trade');
  await rejects(civic(f, { op: 'alStudy', aid: D, k: 'agri' }), 'al_not_research');
  /* the trade bloc votes to become a defence pact: b, holding one already, will have to choose */
  assert.equal((await civic(g, { op: 'alEdit', aid: T, ty: 'def' })).vote, true);
  await assert.rejects(civic(f, { op: 'alVote', aid: T, yes: true }), e => e.status === 'PERMISSION_DENIED');
  const v = await civic(b, { op: 'alVote', aid: T, yes: true });
  assert.equal(v.passed, true); assert.equal(v.clash, 1, 'b already holds a defence pact');
  let A = await allianceOf(T); assert.equal(A.ty, 'def'); assert.ok(A.cl[b.uid] > Date.now() + 6 * 86400000, 'a week to choose');
  X = await ix(b); assert.equal(X.s.def, D, 'the seat stays with the first'); assert.deepEqual(X.w.def, [T]); assert.equal(X.s.trade, undefined);
  assert.equal((await ix(g)).s.def, T, 'the leader, in no other defence pact, moves at once');
  /* b chooses: it leaves the first, and the second takes the seat */
  await civic(b, { op: 'alLeave', aid: D });
  X = await ix(b); assert.equal(X.s.def, T); assert.equal(X.w.def, undefined);
  assert.equal((await allianceOf(T)).cl[b.uid], undefined, 'the clash is settled');
  /* a clash left a week: the daily tally takes the member out of the alliance that changed */
  const D2 = (await civic(f, { op: 'alFound', name: 'Bastion ' + id(), ty: 'research', acc: 'open' })).aid;
  await civic(b, { op: 'alLeave', aid: C });
  assert.equal((await civic(b, { op: 'alRequest', aid: D2 })).joined, true);
  assert.equal((await civic(f, { op: 'alEdit', aid: D2, ty: 'def' })).vote, true);
  await civic(b, { op: 'alVote', aid: D2, yes: true });
  assert.ok((await allianceOf(D2)).cl[b.uid]);
  await db.doc('alliances/' + D2).update({ ['cl.' + b.uid]: Date.now() - 1000, tt: Date.now() - 21 * 3600e3 });
  await civic(f, { op: 'alTally', aid: D2 });
  A = await allianceOf(D2); assert.equal(A.mem[b.uid], undefined); assert.ok(A.log.some(e => e.k === 'clashleft' && e.a === b.uid));
  X = await ix(b); assert.equal(X.s.def, T); assert.equal(X.w.def, undefined);
  /* a vote lost: half say no */
  await db.doc('alliances/' + T).update({ tyAt: 0 });
  assert.equal((await civic(g, { op: 'alEdit', aid: T, ty: 'research' })).vote, true);
  assert.equal((await civic(b, { op: 'alVote', aid: T, yes: false })).failed, true);
  assert.equal((await allianceOf(T)).tv, null);
  /* dissolving keeps the members' other seats */
  await civic(f, { op: 'alLeave', aid: D2, disband: true });
  await civic(f, { op: 'alLeave', aid: C, disband: true });
  await civic(g, { op: 'alLeave', aid: T, disband: true });
  assert.equal((await db.doc('allyOf/' + b.uid).get()).exists, false);
  assert.equal((await ix(f)).s.def, D, 'f still leads its defence pact');
  /* one player alone changes the type at once */
  const solo = (await civic(f, { op: 'alFound', name: 'Lone ' + id(), ty: 'culture' })).aid;
  assert.equal((await civic(f, { op: 'alEdit', aid: solo, ty: 'research' })).ty, 'research');
  assert.equal((await ix(f)).s.research, solo);
  /* a research accord's study: paid from the treasury, one at a time */
  await db.doc('alliances/' + solo).update({ tr: { food: 200, goods: 200 } });
  assert.ok((await civic(f, { op: 'alStudy', aid: solo, k: 'agri' })).end > Date.now() + 6 * 86400000);
  await rejects(civic(f, { op: 'alStudy', aid: solo, k: 'eng' }), 'al_study_on');
  A = await allianceOf(solo); assert.equal(A.tr.food, 80); assert.equal(A.sd.k, 'agri'); assert.equal(A.xp, 20);
  await civic(f, { op: 'alLeave', aid: D, disband: true });
  await civic(f, { op: 'alLeave', aid: solo, disband: true });
  assert.equal((await db.doc('allyOf/' + f.uid).get()).exists, false);
});

test('Treaties: offered and accepted, limited, ended with notice or broken; a computer nation answers by affinity and shuns a breaker', async () => {
  const data = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
  const npc = data.regions.find(r => r.id === 'meridian').npcs.find(n => !BLOCS.includes(n.id));
  const a = await player(true, true), b = await player(true, true), g = await player(), now = Date.now();
  const tid = k => k + '_' + [a.uid, b.uid].sort().join('_'), treaty = async id => (await db.doc('treaties/' + id).get()).data();
  /* a guest offers one like any nation */
  assert.equal((await civic(g, { op: 'trOffer', id: a.uid, k: 'nap' })).signed, false);
  await civic(a, { op: 'trAnswer', tid: 'nap_' + [a.uid, g.uid].sort().join('_'), yes: false });
  await assert.rejects(civic(a, { op: 'trOffer', id: a.uid, k: 'nap' }));
  await assert.rejects(civic(a, { op: 'trOffer', id: b.uid, k: 'alliance' }));
  /* offered, then accepted */
  assert.equal((await civic(a, { op: 'trOffer', id: b.uid, k: 'nap' })).signed, false);
  let T = await treaty(tid('nap')); assert.equal(T.st, 'offered'); assert.equal(T.a, a.uid); assert.deepEqual(T.p, [a.uid, b.uid].sort());
  await rejects(civic(a, { op: 'trOffer', id: b.uid, k: 'nap' }), 'tr_offered');
  await rejects(civic(a, { op: 'trAnswer', tid: tid('nap'), yes: true }), 'tr_gone');
  assert.equal((await civic(b, { op: 'trAnswer', tid: tid('nap'), yes: true })).signed, true);
  T = await treaty(tid('nap')); assert.equal(T.st, 'active'); assert.ok(T.at >= now);
  await rejects(civic(b, { op: 'trOffer', id: a.uid, k: 'nap' }), 'tr_exists');
  /* offering what the other side already offered signs it */
  await civic(a, { op: 'trOffer', id: b.uid, k: 'trade' });
  assert.equal((await civic(b, { op: 'trOffer', id: a.uid, k: 'trade' })).signed, true);
  assert.equal((await treaty(tid('trade'))).st, 'active');
  /* declined, and withdrawn */
  await civic(a, { op: 'trOffer', id: b.uid, k: 'research' });
  await civic(b, { op: 'trAnswer', tid: tid('research'), yes: false });
  assert.equal(await treaty(tid('research')), undefined);
  await civic(b, { op: 'trOffer', id: a.uid, k: 'research' });
  await civic(b, { op: 'trCancel', tid: tid('research') });
  assert.equal(await treaty(tid('research')), undefined);
  /* joint military training: offered and accepted like the rest */
  assert.equal((await civic(a, { op: 'trOffer', id: b.uid, k: 'drill' })).signed, false);
  assert.equal((await civic(b, { op: 'trAnswer', tid: tid('drill'), yes: true })).signed, true);
  assert.equal((await treaty(tid('drill'))).st, 'active');
  /* ended with notice: in force until it runs out */
  const e = await civic(a, { op: 'trEnd', tid: tid('trade') });
  assert.ok(e.end > now + 2.9 * DAY && e.end < now + 3.1 * DAY);
  T = await treaty(tid('trade')); assert.equal(T.st, 'ending'); assert.equal(T.by, a.uid);
  /* broken at once: on the breaker's record, and no computer nation signs with it for a while */
  const br = await civic(b, { op: 'trEnd', tid: tid('nap'), now: true });
  assert.equal(br.broken, true); assert.equal(br.other, a.uid);
  T = await treaty(tid('nap')); assert.equal(T.st, 'broken'); assert.equal(T.by, b.uid);
  await rejects(civic(a, { op: 'trOffer', id: b.uid, k: 'nap' }), 'tr_wait');
  await rejects(civic(b, { op: 'trEnd', tid: tid('nap') }), 'tr_gone');
  await record(b, { s: { civil: npc.s.civil, econ: npc.s.econ, pol: npc.s.pol }, gw: {} });
  await rejects(civic(b, { op: 'trOffer', id: npc.id, k: 'nap' }), 'tr_breaker');
  /* a computer nation: declines when values are far apart, signs at once when they are close, never at war */
  const far = k => ((npc.s[k] ?? 50) >= 50 ? 0 : 100);
  await record(a, { s: { civil: far('civil'), econ: far('econ'), pol: far('pol') }, gw: {} });
  await rejects(civic(a, { op: 'trOffer', id: npc.id, k: 'research' }), 'tr_npc');
  await record(a, { s: { civil: npc.s.civil, econ: npc.s.econ, pol: npc.s.pol } });
  assert.equal((await civic(a, { op: 'trOffer', id: npc.id, k: 'research' })).signed, true);
  const nt = await treaty('research_' + [a.uid, npc.id].sort().join('_')); assert.equal(nt.st, 'active'); assert.equal(nt.npc, true);
  /* joint training needs less affinity than a research pact */
  assert.equal((await civic(a, { op: 'trOffer', id: npc.id, k: 'drill' })).signed, true);
  /* reputation (functions/reputation-rules.js): a Warmonger is asked 10 more affinity. Values 45 apart give an
     affinity of 55: enough for a trade agreement (50), not for one with a Warmonger (60) */
  const w = await player(true, true), off = k => ((npc.s[k] ?? 50) <= 55 ? (npc.s[k] ?? 50) + 45 : (npc.s[k] ?? 50) - 45);
  const wars2 = [{ t: now - DAY, k: 'war', a: 'x1', b: 'X' }, { t: now - 2 * DAY, k: 'war', a: 'x2', b: 'Y' }];
  await record(w, { founded: now - 30 * DAY, s: { civil: off('civil'), econ: off('econ'), pol: off('pol') }, gw: {}, log: wars2 });
  await assert.rejects(civic(w, { op: 'trOffer', id: npc.id, k: 'trade' }), e => e.code === 'tr_npc' && /needs 60 of a nation known as Warmonger/.test(e.message));
  await record(w, { log: [] });
  assert.equal((await civic(w, { op: 'trOffer', id: npc.id, k: 'trade' })).signed, true, 'the same nation with no wars signs');
  await record(a, { wars: { [npc.id]: { t: now - 1000 } } });
  await rejects(civic(a, { op: 'trOffer', id: npc.id, k: 'nap' }), 'tr_war');
  /* the most of a kind: three research pacts */
  const c = await player(true, true), d2 = await player(true, true), e2 = await player(true, true);
  for (const p of [c, d2]) { await civic(a, { op: 'trOffer', id: p.uid, k: 'research' }); await civic(p, { op: 'trAnswer', tid: 'research_' + [a.uid, p.uid].sort().join('_'), yes: true }); }
  await rejects(civic(a, { op: 'trOffer', id: e2.uid, k: 'research' }), 'tr_max');
  await rejects(civic(e2, { op: 'trOffer', id: a.uid, k: 'research' }), 'tr_max');
});

test('Supply Caches: a cache its saved record holds is filed once, a guest’s too, three a day, to a player of the region; that nation, guest or not, opens it once', async () => {
  /* a and young have a linked sign-in; g, b and far are guests, and g is old enough to send */
  const a = await player(true, true), g = await player(false, true), b = await player(), far = await player(false, true, 'frostmarch'), young = await player(true), now = Date.now();
  const packed = async (p, scx) => { const s = await db.doc('nations/' + p.uid).get(), n = JSON.parse(s.get('j')); n.scx = scx; await s.ref.update({ j: JSON.stringify(n) }); };
  const e = (id, to, r, t = now) => ({ id, to, r, t });
  await packed(g, [e('gggg0001', b.uid, { goods: 10 })]);
  await civic(g, { op: 'scSend', id: 'gggg0001' });
  assert.equal((await db.collection('supply').where('f', '==', g.uid).get()).size, 1);
  await db.doc('supply/' + g.uid + '_gggg0001').delete();
  await assert.rejects(civic(a, { op: 'scSend', id: 'BAD' }));
  await rejects(civic(a, { op: 'scSend', id: 'aaaa0001' }), 'sc_none');
  await packed(young, [e('yyyy0001', a.uid, { goods: 10 })]);
  await rejects(civic(young, { op: 'scSend', id: 'yyyy0001' }), 'sc_young');
  await packed(a, [e('aaaa0001', b.uid, { goods: 200, iron: 100 }), e('aaaa0002', b.uid, { goods: 301 }), e('aaaa0003', far.uid, { food: 5 }), e('aaaa0004', a.uid, { food: 5 }),
    e('aaaa0005', b.uid, { food: 5 }), e('aaaa0006', b.uid, { food: 6 }), e('aaaa0007', b.uid, { food: 7 }), e('aaaa0008', b.uid, { food: 8 }, now - 8 * DAY), e('aaaa0009', 'npc-vellmark', { food: 5 })]);
  assert.equal((await civic(a, { op: 'scSend', id: 'aaaa0001', m: '  Welcome to the region!\u0007  ' })).ok, true);
  const doc = await db.doc(`supply/${a.uid}_aaaa0001`).get();
  assert.deepEqual(doc.get('r'), { goods: 200, iron: 100 }); assert.equal(doc.get('q'), 300);
  assert.equal(doc.get('f'), a.uid); assert.equal(doc.get('to'), b.uid); assert.equal(doc.get('reg'), 'meridian');
  assert.equal(doc.get('m'), 'Welcome to the region!'); assert.equal(doc.get('o'), 0);
  assert.ok(doc.get('exp').toMillis() > now + 29 * DAY); assert.equal(doc.get('x'), doc.get('exp').toMillis());
  // asked again (an answer lost on the way): the same document, unchanged
  assert.equal((await civic(a, { op: 'scSend', id: 'aaaa0001', m: 'changed' })).dup, true);
  assert.equal((await db.doc(`supply/${a.uid}_aaaa0001`).get()).get('m'), 'Welcome to the region!');
  await rejects(civic(a, { op: 'scSend', id: 'aaaa0002' }), 'sc_bad');
  for (const id of ['aaaa0003', 'aaaa0004', 'aaaa0009']) await rejects(civic(a, { op: 'scSend', id }), 'sc_target');
  await rejects(civic(a, { op: 'scSend', id: 'aaaa0008' }), 'sc_old');
  await civic(a, { op: 'scSend', id: 'aaaa0005' }); await civic(a, { op: 'scSend', id: 'aaaa0006' });
  await rejects(civic(a, { op: 'scSend', id: 'aaaa0007' }), 'sc_day');
  assert.equal((await db.collection('supply').where('f', '==', a.uid).get()).size, 3);
  // only the nation it is for opens it, and only the first opening says so
  const id = `${a.uid}_aaaa0001`;
  await rejects(civic(far, { op: 'scOpen', id }), 'sc_gone');
  await rejects(civic(a, { op: 'scOpen', id }), 'sc_gone');
  const o1 = await civic(b, { op: 'scOpen', id });
  assert.equal(o1.first, true); assert.deepEqual(o1.r, { goods: 200, iron: 100 }); assert.equal(o1.f, a.uid); assert.equal(o1.m, 'Welcome to the region!');
  const o2 = await civic(b, { op: 'scOpen', id });
  assert.equal(o2.first, false); assert.equal(o2.o, o1.o);
  assert.equal((await db.doc('supply/' + id).get()).get('o'), o1.o);
  /* the first opening's answer lost on the way back (Zatra, 23 Nov 2026): asked again, the server says to pay while the
     saved record (its private half's sco) does not list the cache as paid */
  assert.equal(o1.pay, true); assert.equal(o2.pay, true);
  await db.doc('nationx/' + b.uid).set({ j: JSON.stringify({ sco: [id] }), t: now });
  assert.equal((await civic(b, { op: 'scOpen', id })).pay, false);
  await db.doc('nationx/' + b.uid).set({ j: JSON.stringify({ sco: ['other_aaaa0001'] }), t: now });
  assert.equal((await civic(b, { op: 'scOpen', id })).pay, true);
  // not a week after the opening, nor for one opened before this record was made (a nation dissolved and founded again)
  await db.doc('supply/' + id).update({ o: Date.now() - 8 * DAY });
  const late = await civic(b, { op: 'scOpen', id });
  assert.equal(late.first, false); assert.equal(late.pay, false);
  const made = (await db.doc('nations/' + b.uid).get()).createTime.toMillis();
  await db.doc('supply/' + id).update({ o: made - 1000 });
  assert.equal((await civic(b, { op: 'scOpen', id })).pay, false);
  await db.doc('supply/' + id).update({ o: o1.o });
  assert.equal((await civic(b, { op: 'scOpen', id })).pay, true);
  // a deleted account takes the caches it sent and received with it
  await db.doc('nations/' + b.uid).delete(); await account(b, { op: 'close' });
  assert.equal((await db.collection('supply').where('to', '==', b.uid).get()).size, 0);
});

test('Joint ventures: a half the saved record holds is proposed once, accepted with the other half, declined, withdrawn, ended with notice; a computer nation answers by affinity; five at most', async () => {
  const data = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
  const npc = data.regions.find(r => r.id === 'meridian').npcs.find(n => !BLOCS.includes(n.id));
  const a = await player(true, true), b = await player(true, true), g = await player(false, true), far = await player(true, true, 'frostmarch'), now = Date.now();
  const V = async id => (await db.doc('ventures/' + id).get()).data();
  const pay = (p, jvp) => record(p, { jvp });
  const road = (id, to, t = now) => ({ id, w: 'a', k: 'road', to, ca: 10, cb: 12, path: [10, 11, 12], t });
  const bridge = (id, to) => ({ id, w: 'a', k: 'bridge', to, ca: 10, cb: 11, path: [10, 11], t: now });
  /* a guest proposes like any nation; nothing unpaid is proposed */
  await pay(g, [road('gggg0001', a.uid)]);
  assert.equal((await civic(g, { op: 'jvOffer', id: 'gggg0001' })).st, 'offered');
  await db.doc('ventures/' + g.uid + '_gggg0001').delete();
  await rejects(civic(a, { op: 'jvOffer', id: 'aaaa0001' }), 'jv_none');
  await assert.rejects(civic(a, { op: 'jvOffer', id: 'BAD' }));
  await pay(a, [road('aaaa0001', b.uid), road('aaaa0002', far.uid), { ...road('aaaa0003', b.uid), path: [10, 11, 11, 12] }, road('aaaa0004', b.uid, now - 2 * DAY), road('aaaa0011', a.uid)]);
  let r = await civic(a, { op: 'jvOffer', id: 'aaaa0001' }), vid = a.uid + '_aaaa0001';
  assert.equal(r.st, 'offered'); assert.equal(r.vid, vid);
  let D = await V(vid);
  assert.equal(D.st, 'offered'); assert.equal(D.k, 'road'); assert.equal(D.a, a.uid); assert.equal(D.b, b.uid); assert.equal(D.reg, 'meridian');
  assert.deepEqual(D.p, [a.uid, b.uid].sort()); assert.deepEqual(D.path, [10, 11, 12]); assert.equal(D.ca, 10); assert.equal(D.cb, 12);
  assert.ok(D.x > now + 1.9 * DAY && D.x < now + 2.1 * DAY); assert.ok(D.exp.toMillis() > D.x + 59 * DAY);
  /* asked again (an answer lost on the way): the same document */
  assert.equal((await civic(a, { op: 'jvOffer', id: 'aaaa0001' })).dup, true);
  for (const id of ['aaaa0002', 'aaaa0011']) await rejects(civic(a, { op: 'jvOffer', id }), 'jv_target');
  await rejects(civic(a, { op: 'jvOffer', id: 'aaaa0003' }), 'jv_bad');
  await rejects(civic(a, { op: 'jvOffer', id: 'aaaa0004' }), 'jv_old');
  /* only the nation it is for answers, once its own saved record holds its half */
  await rejects(civic(a, { op: 'jvAnswer', vid, yes: true }), 'jv_gone');
  await rejects(civic(b, { op: 'jvAnswer', vid, yes: true }), 'jv_none');
  await pay(b, [{ v: vid, w: 'b', k: 'rail', t: now }]);
  await rejects(civic(b, { op: 'jvAnswer', vid, yes: true }), 'jv_none');
  await pay(b, [{ v: vid, w: 'b', k: 'road', t: now }]);
  r = await civic(b, { op: 'jvAnswer', vid, yes: true });
  assert.equal(r.st, 'active');
  D = await V(vid);
  assert.equal(D.st, 'active'); assert.ok(D.at >= now); assert.ok(D.d >= D.at + 5.9 * 3600000 && D.d <= D.at + 6.1 * 3600000);
  assert.equal(D.x, undefined); assert.equal(D.exp, undefined);
  /* one of each kind with the same nation */
  await pay(a, [road('aaaa0005', b.uid)]);
  await rejects(civic(a, { op: 'jvOffer', id: 'aaaa0005' }), 'jv_exists');
  /* declined, then kept as declined for a while, so the proposer's game gives its half back */
  await pay(a, [bridge('aaaa0006', b.uid)]);
  await civic(a, { op: 'jvOffer', id: 'aaaa0006' });
  await civic(b, { op: 'jvAnswer', vid: a.uid + '_aaaa0006', yes: false });
  D = await V(a.uid + '_aaaa0006');
  assert.equal(D.st, 'declined'); assert.equal(D.by, b.uid); assert.ok(D.exp.toMillis() > now + 59 * DAY);
  await rejects(civic(b, { op: 'jvAnswer', vid: a.uid + '_aaaa0006', yes: true }), 'jv_gone');
  /* withdrawn by the proposer */
  await pay(a, [{ ...road('aaaa0007', b.uid), k: 'rail' }]);
  await civic(a, { op: 'jvOffer', id: 'aaaa0007' });
  await civic(b, { op: 'jvCancel', vid: a.uid + '_aaaa0007' });
  assert.equal((await V(a.uid + '_aaaa0007')).st, 'offered', 'only the proposer withdraws');
  await civic(a, { op: 'jvCancel', vid: a.uid + '_aaaa0007' });
  assert.equal((await V(a.uid + '_aaaa0007')).st, 'declined');
  /* ended with notice by either side: in force until it runs out */
  const e = await civic(b, { op: 'jvEnd', vid });
  assert.ok(e.end > now + 2.9 * DAY && e.end < now + 3.1 * DAY); assert.equal(e.other, a.uid);
  D = await V(vid); assert.equal(D.st, 'ending'); assert.equal(D.by, b.uid); assert.ok(D.exp.toMillis() > e.end + 59 * DAY);
  assert.equal((await civic(a, { op: 'jvEnd', vid })).end, e.end);
  await rejects(civic(far, { op: 'jvEnd', vid }), 'jv_gone');
  /* not with a nation at war with it */
  await record(a, { wars: { [b.uid]: { t: now - 1000 } } });
  await pay(a, [bridge('aaaa0008', b.uid)]);
  await rejects(civic(a, { op: 'jvOffer', id: 'aaaa0008' }), 'jv_war');
  await record(a, { wars: {} });
  /* a computer nation: declines when values are far apart, joins at once when they are close */
  const farS = k => ((npc.s[k] ?? 50) >= 50 ? 0 : 100);
  await record(a, { s: { civil: farS('civil'), econ: farS('econ'), pol: farS('pol') }, gw: {} });
  await pay(a, [road('aaaa0009', npc.id)]);
  await rejects(civic(a, { op: 'jvOffer', id: 'aaaa0009' }), 'jv_npc');
  await record(a, { s: { civil: npc.s.civil, econ: npc.s.econ, pol: npc.s.pol } });
  await pay(a, [road('aaaa0010', npc.id)]);
  r = await civic(a, { op: 'jvOffer', id: 'aaaa0010' });
  assert.equal(r.st, 'active');
  D = await V(a.uid + '_aaaa0010'); assert.equal(D.npc, true); assert.equal(D.b, npc.id); assert.equal(D.st, 'active'); assert.ok(D.d > now);
  /* five at most, offers waiting either way counted: a holds the ending road and the computer nation's, then three offers */
  const c = await player(true, true), c2 = await player(true, true), c3 = await player(true, true), c4 = await player(true, true);
  for (const [i, p] of [c, c2, c3].entries()) { await pay(a, [road('aaab000' + i, p.uid)]); assert.equal((await civic(a, { op: 'jvOffer', id: 'aaab000' + i })).st, 'offered'); }
  await pay(a, [road('aaab0009', c4.uid)]);
  await rejects(civic(a, { op: 'jvOffer', id: 'aaab0009' }), 'jv_max');
  await pay(c4, [road('cccc0001', a.uid)]);
  await rejects(civic(c4, { op: 'jvOffer', id: 'cccc0001' }), 'jv_max_them');
  /* a deleted account takes its ventures with it */
  await db.doc('nations/' + b.uid).delete(); await account(b, { op: 'close' });
  assert.equal((await db.collection('ventures').where('p', 'array-contains', b.uid).get()).size, 0);
});

test('Riddle of the week: a guess is told right or wrong, never where; three a week, the same hex once; the first ten are named; a deleted account leaves', async () => {
  const a = await player(true, true), g = await player(false, true), far = await player(false, true, 'frostmarch'), now = Date.now();
  const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, ''), rid = 'meridian_' + ymd(now), old = 'meridian_20200106';
  await db.doc('riddles/' + rid).set({ reg: 'meridian', t: now - 1000, x: now + DAY, q: ['From the capital of Vellmark, count 3 hexes to the east.'], n: 0, top: [], tu: [] });
  await db.doc('riddleKeys/' + rid).set({ c: 1234 });
  await db.doc('riddles/' + old).set({ reg: 'meridian', t: now - 30 * DAY, x: now - 23 * DAY, q: ['old'], n: 0, top: [], tu: [] });
  await db.doc('riddleKeys/' + old).set({ c: 99 });
  await assert.rejects(civic(a, { op: 'rdGuess', rid: 'BAD', c: 5 }));
  await assert.rejects(civic(a, { op: 'rdGuess', rid, c: -1 }));
  await rejects(civic(far, { op: 'rdGuess', rid, c: 5 }), 'rd_region');
  await rejects(civic(a, { op: 'rdGuess', rid: old, c: 99 }), 'rd_closed');
  /* wrong, then the same hex again counts once, then right; the answer itself never comes back */
  let r = await civic(a, { op: 'rdGuess', rid, c: 5 });
  assert.equal(r.right, false); assert.equal(r.left, 2); assert.ok(!JSON.stringify(r).includes('1234'));
  r = await civic(a, { op: 'rdGuess', rid, c: 5 });
  assert.equal(r.same, true); assert.equal(r.left, 2);
  r = await civic(a, { op: 'rdGuess', rid, c: 1234 });
  assert.equal(r.right, true); assert.equal(r.rank, 1); assert.equal(r.left, 1);
  assert.equal((await civic(a, { op: 'rdGuess', rid, c: 1234 })).again, true);
  let R = (await db.doc('riddles/' + rid).get()).data();
  assert.equal(R.n, 1); assert.equal(R.top.length, 1); assert.equal(R.top[0].u, a.uid); assert.equal(R.top[0].nm, a.uid); assert.deepEqual(R.tu, [a.uid]);
  let G = (await db.doc('riddles/' + rid + '/guesses/' + a.uid).get()).data();
  assert.deepEqual(G.g, [5, 1234]); assert.ok(G.ok >= now); assert.equal(G.r, 1); assert.equal(G.u, a.uid);
  /* a guest guesses too: three wrong, and that is the week */
  for (const c of [1, 2, 3]) assert.equal((await civic(g, { op: 'rdGuess', rid, c })).right, false);
  await rejects(civic(g, { op: 'rdGuess', rid, c: 1234 }), 'rd_out');
  G = (await db.doc('riddles/' + rid + '/guesses/' + g.uid).get()).data();
  assert.deepEqual(G.g, [1, 2, 3]); assert.equal(G.ok, 0);
  /* only the first ten are named; everyone who finds it is counted */
  const more = [];
  for (let i = 0; i < 10; i++) more.push(await player());
  for (const p of more) await civic(p, { op: 'rdGuess', rid, c: 1234 });
  R = (await db.doc('riddles/' + rid).get()).data();
  assert.equal(R.n, 11); assert.equal(R.top.length, 10); assert.equal(R.tu.length, 10); assert.ok(!R.tu.includes(more[9].uid));
  /* a deleted account: off the list, and its guesses gone */
  await db.doc('nations/' + a.uid).delete(); await account(a, { op: 'close' });
  R = (await db.doc('riddles/' + rid).get()).data();
  assert.ok(!R.top.some(x => x.u === a.uid) && !R.tu.includes(a.uid)); assert.equal(R.top.length, 9);
  assert.equal((await db.doc('riddles/' + rid + '/guesses/' + a.uid).get()).exists, false);
});

test('Alliances: pacts are offered and signed by leaders, ended with notice or broken at a cost; rivals earn renown for battles won against each other', async () => {
  const L1 = await player(true, true), L2 = await player(true, true), m2 = await player(true, true), L3 = await player(true, true), now = Date.now();
  const A1 = (await civic(L1, { op: 'alFound', name: 'North ' + crypto.randomUUID().slice(0, 8), acc: 'open' })).aid;
  const A2 = (await civic(L2, { op: 'alFound', name: 'South ' + crypto.randomUUID().slice(0, 8), acc: 'open' })).aid;
  const A3 = (await civic(L3, { op: 'alFound', name: 'East ' + crypto.randomUUID().slice(0, 8), acc: 'open' })).aid;
  await civic(m2, { op: 'alRequest', aid: A2 });
  await assert.rejects(civic(m2, { op: 'alPact', aid: A2, to: A1 }), e => e.code === 'permission-denied' || /leader/i.test(e.message));
  /* offered by one leader, accepted by the other */
  assert.equal((await civic(L1, { op: 'alPact', aid: A1, to: A2 })).signed, false);
  let a1 = await allianceOf(A1), a2 = await allianceOf(A2);
  assert.equal(a1.rel[A2].st, 'offered'); assert.equal(a2.rel[A1].st, 'asked');
  await rejects(civic(L1, { op: 'alPactAnswer', aid: A1, to: A2, yes: true }), 'al_no_offer');
  assert.equal((await civic(L2, { op: 'alPactAnswer', aid: A2, to: A1, yes: true })).signed, true);
  a1 = await allianceOf(A1); a2 = await allianceOf(A2);
  assert.equal(a1.rel[A2].st, 'active'); assert.equal(a2.rel[A1].st, 'active');
  assert.ok(a2.log.some(e => e.k === 'pact'));
  await rejects(civic(L1, { op: 'alRival', aid: A1, to: A2, on: true }), 'al_pact');
  /* ended with notice: in force until it runs out */
  const end = (await civic(L2, { op: 'alPactEnd', aid: A2, to: A1 })).end;
  assert.ok(end > now + 2.9 * DAY);
  a1 = await allianceOf(A1); assert.equal(a1.rel[A2].st, 'ending'); assert.equal(a1.rel[A2].end, end);
  /* broken at once: gone from both, and the breaker loses renown */
  await db.doc('alliances/' + A1).update({ xp: 150 });
  const br = await civic(L1, { op: 'alPactEnd', aid: A1, to: A2, now: true });
  assert.equal(br.broken, true);
  a1 = await allianceOf(A1); a2 = await allianceOf(A2);
  assert.equal(a1.rel[A2], undefined); assert.equal(a2.rel[A1], undefined); assert.equal(a1.xp, 50);
  assert.ok(a2.log.some(e => e.k === 'pactbrk' && e.a === L1.uid));
  /* a rivalry: named by one, seen by both; the other may name it back; withdrawn by the one that named it */
  await civic(L1, { op: 'alRival', aid: A1, to: A2, on: true });
  a1 = await allianceOf(A1); a2 = await allianceOf(A2);
  assert.deepEqual([a1.rel[A2].me, a1.rel[A2].them, a2.rel[A1].me, a2.rel[A1].them], [true, false, false, true]);
  await rejects(civic(L2, { op: 'alPact', aid: A2, to: A1 }), 'al_rival');
  await civic(L1, { op: 'alRival', aid: A1, to: A3, on: true });
  const A4 = (await civic(m2, { op: 'alLeave', aid: A2 }), (await civic(m2, { op: 'alFound', name: 'West ' + crypto.randomUUID().slice(0, 8) })).aid);
  await rejects(civic(L1, { op: 'alRival', aid: A1, to: A4, on: true }), 'al_rivals');
  /* the tally: a battle won by a member of North against a member of East (its rival) earns renown */
  await record(L1, { conq: [{ c: 7, t: now - 2000, d: L3.uid }, { c: 8, t: now - 1500, d: 'npc-x' }] });
  await db.doc('alliances/' + A1).update({ tt: now - 21 * 3600e3 });
  const t = await civic(L1, { op: 'alTally', aid: A1 });
  assert.equal(t.parts.rival, 1);
  assert.equal(t.xp, 3 + 4);
  await civic(L1, { op: 'alRival', aid: A1, to: A2, on: false });
  a1 = await allianceOf(A1); a2 = await allianceOf(A2);
  assert.equal(a1.rel[A2], undefined); assert.equal(a2.rel[A1], undefined);
  for (const [p, aid] of [[L1, A1], [L2, A2], [L3, A3], [m2, A4]]) await civic(p, { op: 'alLeave', aid, disband: true });
});

test('The Delegate names the region’s newspaper; nobody else can, and the same Delegate waits six hours',async()=>{
  const a=await player(true,true,'driftlands'),b=await player(true,true,'driftlands');
  const endorsed=await civic(b,{op:'endorse',target:a.uid,on:true});assert.ok(endorsed.D);
  const leader=endorsed.D.id===a.uid?a:b,other=leader===a?b:a;
  await rejects(civic(other,{op:'paper',name:'The Forged Times'}),'delegate_required');
  await assert.rejects(civic(leader,{op:'paper',name:'X'}));
  await assert.rejects(civic(leader,{op:'paper',name:'',motto:'A motto without a name'}));
  await civic(leader,{op:'paper',name:'The Driftlands Courier',motto:'Washed up, written down'});
  const p=await db.doc('press/driftlands').get();
  assert.equal(p.get('nm'),'The Driftlands Courier');assert.equal(p.get('mo'),'Washed up, written down');assert.equal(p.get('by'),leader.uid);assert.ok(p.get('t')>Date.now()-60000);
  await rejects(civic(leader,{op:'paper',name:'The Second Name'}),'paper_cooldown');
});

test('An admin observing a region, or a player visiting it, reads its Assembly without a seat; an account without a nation cannot',async()=>{
  const f=await player(false,false,'frostmarch'), p=await player(), a=await player();
  await auth.setCustomUserClaims(a.uid,{admin:true});
  const fresh=await sign('signInWithCustomToken',{token:await auth.createCustomToken(a.uid,{admin:true})});
  const s=await civic(fresh,{op:'state',obs:'frostmarch'});
  assert.equal(s.reg,'frostmarch');assert.ok(s.cur);assert.ok(s.recs.some(r=>r.id===f.uid));assert.ok(!s.recs.some(r=>r.id===a.uid));
  assert.equal(s.account.eligible,false);
  await assert.rejects(civic(fresh,{op:'state',obs:'atlantis'}),e=>e.status==='INVALID_ARGUMENT');
  /* a player of Meridian visiting Frostmarch: the region's records, none of their own, and no seat */
  const v=await civic(p,{op:'state',obs:'frostmarch'});
  assert.equal(v.reg,'frostmarch');assert.ok(v.recs.some(r=>r.id===f.uid));assert.ok(!v.recs.some(r=>r.id===p.uid));assert.equal(v.account.eligible,false);
  await assert.rejects(civic(p,{op:'state',obs:'atlantis'}),e=>e.status==='INVALID_ARGUMENT');
  /* their own region's Assembly is still theirs, with their seat */
  const own=await civic(p,{op:'state'});assert.equal(own.reg,'meridian');
  /* no nation, or a ban: no visit */
  const none=await sign('signUp',{});
  await rejects(civic(none,{op:'state',obs:'frostmarch'}),'nation_required');
  const b=await player();await db.doc('bans/'+b.uid).set({t:Date.now(),by:a.uid});
  await rejects(civic(b,{op:'state',obs:'frostmarch'}),'banned');
});

test('A vote carries its reason: kept with the vote and shown beside it, cut to 100 characters; an abstention is a vote on record',async()=>{
  const r=await player(true,true,'gilded'), st=await civic(r,{op:'state'});
  const out=await civic(r,{op:'vote',cycle:st.c,key:st.cur.k,vote:0,why:'  For the ducks,\n who cannot vote.  '+'x'.repeat(200)});
  const mine=out.V.rows.find(x=>x.id===r.uid);
  assert.equal(mine.v,0);assert.ok(mine.t>0);assert.ok(mine.x.startsWith('For the ducks, who cannot vote.'));assert.equal(mine.x.length,100);
  assert.equal((await db.doc(`assemblyRegions/gilded/cycles/${st.c}/votes/${r.uid}`).get()).get('why'),mine.x);
  const again=await civic(r,{op:'vote',cycle:st.c,key:st.cur.k,vote:1});
  assert.equal(again.V.rows.find(x=>x.id===r.uid).x,undefined,'a vote cast with no reason has none');
  assert.ok(again.recs.find(x=>x.id===r.uid).n.lastSave>Date.now()-60000,'each record says when its nation was last saved');
});

test('A repeal names a resolution in the rulebook and takes its category and strength; one no longer there is refused',async()=>{
  const r=await player(true,true,'gilded'), st=await civic(r,{op:'state'}), c=st.c;
  const entry={k:'npc~gilded~'+(c-1),c:c-1,ti:'The Happy Hen Convention',tx:'Cages are banned.',cat:'animals',g:1,by:'npc-x',bn:'X'};
  await db.doc(`assemblyRegions/gilded/cycles/${c-1}`).set({...entry,w:'n',lt:st.t0-DAY,y:3,n:1,ok:1,f:Date.now()-1000,r:'gilded',bk:[entry]});
  await db.doc('assemblyRegions/gilded').set({at:Date.now()},{merge:true});
  const seen=(await civic(r,{op:'state'})).locks.find(L=>L.c===c-1);assert.deepEqual(seen.bk.map(x=>x.k),[entry.k],'the latest finished cycle carries the book');
  await rejects(civic(r,{...proposal,repeal:'npc~gilded~1'}),'repeal_gone');
  const out=await civic(r,{op:'propose',title:'Repeal of the Hens',body:'The hens have all gone home.',category:'trade',strength:0,repeal:entry.k});
  assert.equal(out.own.p.rp,entry.k);assert.equal(out.own.p.c,'animals');assert.equal(out.own.p.g,1);assert.equal(out.own.p.rt,'The Happy Hen Convention');
});

test('Closing a count keeps it in the Book with every vote and reason, the next opens its debate on the Community Board, and a deleted account leaves the Book',async()=>{
  const reg='lanterncoast', a=await player(true,true,reg), b=await player(true,true,reg);
  await age(a,10*DAY);await age(b,10*DAY);
  const st=await civic(a,{op:'state'}), c=st.c, t0=st.t0-3*DAY, root=`assemblyRegions/${reg}`;
  await civic(a,{op:'vote',cycle:c,key:st.cur.k,vote:1});await civic(b,{op:'vote',cycle:c,key:st.cur.k,vote:1});
  // the count before this one, still open, with both votes in it; this cycle's lock taken away so it is locked again
  const L={c:c-1,k:'test~close',ti:'The Polite Chimney Accord',tx:'Clean smoke only.',cat:'env',g:0,by:a.uid,bn:a.uid,w:'s',lt:t0+1000,dt:'AsmDebate'+String(c-1).padStart(11,'0')};
  await db.doc(`${root}/cycles/${c-1}`).set(L);await db.doc(`${root}/cycles/${c}`).delete();
  await db.doc(`cb/${reg}/posts/${L.dt}`).set({a:'assembly',nm:'The Assembly',as:true,ti:'Resolution: '+L.ti,x:'Debate',tg:'assembly',t:t0,la:t0,rc:0});
  for(const [p,v,x] of [[a,1,'Clean chimneys for all.'],[b,-1,'']]){const ref=db.doc(`${root}/actors/${p.uid}`),s=await ref.get();
    await ref.set({...s.data(),record:{...s.get('record'),v:[{c:c-1,k:L.k,v,t:t0+5000,...(x?{x}:{})}]}});}
  await db.doc(root).set({at:Date.now()},{merge:true});
  const out=await civic(a,{op:'state'}),closed=out.locks.find(x=>x.c===c-1),open=out.locks.find(x=>x.c===c);
  assert.ok(closed.f);assert.ok(Array.isArray(closed.bk));assert.equal(closed.bk.some(e=>e.k===L.k),!!closed.ok);
  const page=(await db.doc(`${root}/asmBook/${c-1}`).get()).data();
  assert.equal(page.vm[a.uid],1);assert.equal(page.vm[b.uid],-1);assert.equal(page.vx[a.uid],'Clean chimneys for all.');assert.ok(page.vu.includes(a.uid)&&page.vu.includes(b.uid));assert.ok(Object.keys(page.nv).length>0);
  assert.equal(page.bk,undefined,'the Book page does not copy the rulebook');
  assert.equal(open.dt,'AsmDebate'+String(c).padStart(11,'0'));
  assert.equal((await db.doc(`cb/${reg}/posts/${L.dt}`).get()).get('ps'),closed.ok?'p':'f','the closed count’s debate says how it ended');
  const topic=await db.doc(`cb/${reg}/posts/${open.dt}`).get();
  assert.ok(topic.exists);assert.equal(topic.get('as'),true);assert.equal(topic.get('tg'),'assembly');assert.equal(topic.get('a'),'assembly');assert.ok(topic.get('ti').startsWith(`Resolution No. ${c+1}: `));
  assert.ok((await db.doc(`cb/${reg}`).get()).get('n')>=1);
  const book=await civic(b,{op:'book'});assert.equal(book.list[0].c,c-1);assert.equal(book.list[0].vm[b.uid],-1);
  /* a visitor reads another region's Book; an account without a nation reads none */
  const vb=await civic(b,{op:'book',obs:'meridian'});assert.equal(vb.reg,'meridian');assert.ok(Array.isArray(vb.list));
  await rejects(civic(await sign('signUp',{}),{op:'book',obs:'meridian'}),'nation_required');
  await db.doc('nations/'+b.uid).delete();await call(b,'referee',{op:'forget'});
  const after=(await db.doc(`${root}/asmBook/${c-1}`).get()).data();
  assert.equal(after.vm[b.uid],undefined);assert.equal(after.vu.includes(b.uid),false);assert.equal(after.vm[a.uid],1);
});

test('Who is online: the region’s players seen in the last 15 minutes, by their newest save report, unless they hide it',async()=>{
  const R='greywater',MIN=60000,now=Date.now(),a=await player(false,false,R);
  const hp=(id,reg,ago,more={})=>db.doc('saveHealth/'+id).set({uid:id.split('_')[0],reg,device:'Desktop',status:'synced',revision:1,pending:false,error:'',conflicts:0,t:new Date(now-ago),expiresAt:new Date(now+DAY),...more});
  await Promise.all([hp(a.uid+'_1',R,6*MIN),hp(a.uid+'_2',R,1*MIN),
    hp('old_1',R,30*MIN),hp('hid_1',R,8*MIN),hp('hid_2',R,1*MIN,{ho:true}),hp('back_1',R,9*MIN,{ho:true}),hp('back_2',R,2*MIN,{ho:false}),
    hp('away_1','meridian',1*MIN)]);
  const r=await civic(a,{op:'online',reg:R});
  assert.equal(r.reg,R);
  assert.deepEqual(Object.keys(r.u).sort(),[a.uid,'back'].sort());
  assert.ok(r.u[a.uid]>=50&&r.u[a.uid]<=90,JSON.stringify(r.u));
  assert.ok(r.u.back>=110&&r.u.back<=150,JSON.stringify(r.u));
  // nothing of the reports themselves
  assert.deepEqual(Object.keys(r).sort(),['reg','u']);
  await assert.rejects(civic(a,{op:'online',reg:'nowhere'}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(a,{op:'online'}),e=>e.status==='INVALID_ARGUMENT');
});

test('Swaying a vote: the server rolls it, keeps it in the member’s record once a vote, and refuses stale or repeated sways',async()=>{
  const r=await player(true,true,'saffron'), state=await civic(r,{op:'state'});
  await rejects(civic(r,{op:'sway',cycle:state.c-1,key:state.cur.k,vote:1}),'vote_closed');
  await rejects(civic(r,{op:'sway',cycle:state.c,key:state.cur.k,vote:3}),'vote_closed');
  let res;try{res=await civic(r,{op:'sway',cycle:state.c,key:state.cur.k,vote:1,bonus:999,cover:-5});}catch(e){if(e.code==='sway_none')return;throw e;}
  const w=res.own.w;assert.equal(w.c,state.c);assert.equal(w.k,state.cur.k);assert.equal(w.v,1);assert.ok([0,1].includes(w.ok)&&[0,1].includes(w.ex));
  assert.ok(w.ok?w.np.length>=1&&w.np.length<=2:w.np.length===0);assert.ok(w.t>Date.now()-60000);
  assert.deepEqual((await db.doc(`assemblyRegions/saffron/actors/${r.uid}`).get()).get('record').w,w);
  await rejects(civic(r,{op:'sway',cycle:state.c,key:state.cur.k,vote:-1}),'sway_used');
});

test('Region chat: a Registered Nation writes in its own region, paced and never twice the same; authors delete their own lines, staff any, audited',async()=>{
  const r=await player(true),o=await player(true),far=await player(true,false,'frostmarch');
  await assert.rejects(civic(r,{op:'rcPost',x:'   '}),e=>e.status==='INVALID_ARGUMENT');
  // the author, name, staff mark and time are the server's, whatever the browser sends; the nation's flag (from its
  // record) and the rank its game sent go with the line, for a reader visiting from another region (2026-12-07), but no
  // region or alliance of its own: it is a line of the region's own
  await record(r,{flag:{c:['#aa0000','#ffffff'],p:'h2'}});
  const a=await civic(r,{op:'rcPost',reg:'meridian',x:'  Hello\n  <b>region</b>   all ',a:'forged',nm:'Forged',st:'admin',t:1,rk:4,fl:'{"c":["#000000"]}',rg:'gilded'});
  assert.equal(a.reg,'meridian');
  const line=(await db.doc('rchat/meridian/chat/'+a.id).get()).data();
  assert.equal(line.a,r.uid);assert.equal(line.nm,r.uid);assert.equal(line.x,'Hello <b>region</b> all');assert.equal(line.st,undefined);
  assert.deepEqual(await lineFlag(line),{c:['#aa0000','#ffffff'],p:'h2'});assert.equal(line.rk,4);assert.equal(line.rg,undefined);assert.equal(line.al,undefined);assert.equal(line.fd,undefined);
  assert.ok(line.t>Date.now()-60000&&line.exp.toMillis()>Date.now()+29*DAY);
  await rejects(civic(r,{op:'rcPost',x:'Too fast'}),'rc_paced');
  await new Promise(res=>setTimeout(res,1600));
  await rejects(civic(r,{op:'rcPost',x:'hello b REGION b, all!'}),'rc_same');
  assert.equal((await civic(r,{op:'rcPost',x:'x'.repeat(400)})).ok,true);
  assert.equal((await db.collection('rchat/meridian/chat').where('a','==',r.uid).get()).docs.map(d=>d.get('x')).sort((p,q)=>q.length-p.length)[0].length,300);
  // a nation writes in its own region only
  await rejects(civic(far,{op:'rcPost',reg:'meridian',x:'Wrong room'}),'rc_region');
  const f=await civic(far,{op:'rcPost',x:'Frost here'});assert.equal(f.reg,'frostmarch');
  // deleting: not another player's line; one's own; staff anyone's, with the words in the audit log
  await assert.rejects(civic(o,{op:'rcDelete',reg:'meridian',id:a.id}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(o,{op:'rcDelete',reg:'atlantis',id:a.id}),e=>e.status==='INVALID_ARGUMENT');
  await civic(far,{op:'rcDelete',reg:'frostmarch',id:f.id});
  assert.equal((await db.doc('rchat/frostmarch/chat/'+f.id).get()).exists,false);
  await auth.setCustomUserClaims(o.uid,{mod:true});
  await civic(o,{op:'rcDelete',reg:'meridian',id:a.id});
  assert.equal((await db.doc('rchat/meridian/chat/'+a.id).get()).exists,false);
  const au=await db.collection('adminAudit').where('line','==',a.id).get();
  assert.equal(au.size,1);assert.equal(au.docs[0].get('action'),'chat_delete');assert.equal(au.docs[0].get('actor'),o.uid);assert.equal(au.docs[0].get('target'),r.uid);assert.equal(au.docs[0].get('x'),'Hello <b>region</b> all');
  assert.deepEqual(await civic(o,{op:'rcDelete',reg:'meridian',id:a.id}),{ok:true});
  // a moderator's line carries the staff mark; a banned player writes nothing
  await new Promise(res=>setTimeout(res,1600));
  const m=await civic(o,{op:'rcPost',x:'Be kind, everyone.'});
  assert.equal((await db.doc('rchat/meridian/chat/'+m.id).get()).get('st'),'mod');
  await db.doc('bans/'+r.uid).set({t:Date.now()});await rejects(civic(r,{op:'rcPost',x:'Banned'}),'banned');
});

test('Region chat welcome: a nation founded in the last hour is welcomed once in its region’s chat, never again, never when old, renamed alike, silenced or in a busy hour',async()=>{
  const g=await player(),now=Date.now();
  await record(g,{flag:{c:['#123456','#fedcba'],p:'v2'}});
  const h=await civic(g,{op:'rcHello',reg:'frostmarch',nm:'Forged',x:'Forged words'});
  assert.equal(h.ok,true);assert.equal(h.reg,'meridian');assert.ok(h.id);
  const line=(await db.doc('rchat/meridian/chat/'+h.id).get()).data();
  assert.deepEqual(await lineFlag(line),{c:['#123456','#fedcba'],p:'v2'},'the new nation’s flag, for a reader visiting the region');
  assert.equal(line.a,g.uid);assert.equal(line.nm,g.uid);assert.equal(line.sys,'found');assert.equal(line.x,g.uid+' has been founded, welcome to #Meridian Reach!');
  assert.ok(line.t>=now-60000&&line.exp.toMillis()>Date.now()+29*DAY);assert.equal(line.st,undefined);assert.equal(line.tm,undefined);
  // once: asked again (another device, a reload), nothing more is written
  assert.deepEqual(await civic(g,{op:'rcHello'}),{ok:true,skip:'done'});
  assert.equal((await db.collection('rchat/meridian/chat').where('a','==',g.uid).get()).size,1);
  // a welcome is no line of the player's own: their pacing is untouched
  assert.equal((await db.doc('rcPace/'+g.uid).get()).exists,false);
  // a nation older than an hour (its birth as the server knows it) is not welcomed
  const o=await player(true,true);assert.deepEqual(await civic(o,{op:'rcHello'}),{ok:true,skip:'old'});
  // the same name in the same region within a day (a nation carried into another account) is not welcomed twice
  const twin=await player();await db.doc('nations/'+twin.uid).update({name:g.uid.toUpperCase()});
  assert.deepEqual(await civic(twin,{op:'rcHello'}),{ok:true,skip:'again'});
  // a player silenced in the chat is not announced
  const s=await player();await db.doc('rcMute/'+s.uid).set({until:Date.now()+3600000,why:'spam',by:'x',t:Date.now()});
  assert.deepEqual(await civic(s,{op:'rcHello'}),{ok:true,skip:'silenced'});
  // at most twenty a region an hour
  await db.doc('rcHello/~frostmarch').set({w:Array.from({length:20},(_,i)=>({t:Date.now()-i*60000,k:'busy'+i}))});
  const f=await player(false,false,'frostmarch');assert.deepEqual(await civic(f,{op:'rcHello'}),{ok:true,skip:'busy'});
  assert.equal((await db.collection('rchat/frostmarch/chat').where('a','==',f.uid).get()).size,0);
  // a nation is needed, and a banned one gets nothing
  const none=await sign('signUp',{});await rejects(civic(none,{op:'rcHello'}),'nation_required');
  const b=await player();await db.doc('bans/'+b.uid).set({t:Date.now()});await rejects(civic(b,{op:'rcHello'}),'banned');
});

test('Region chat, Letters from Willow Street: a nation that finished the story in the last week is named once in its region’s chat, in a card from the system, each region numbering its nations in the order they finish',async()=>{
  const g=await player(),now=Date.now();
  // the story not finished, or finished before Act III existed: nothing
  assert.deepEqual(await civic(g,{op:'rcWillow'}),{ok:true,skip:'story'});
  await record(g,{wsf:Date.UTC(2026,11,13),wsm:7});assert.deepEqual(await civic(g,{op:'rcWillow'}),{ok:true,skip:'story'});
  await record(g,{wsf:now+3600000});assert.deepEqual(await civic(g,{op:'rcWillow'}),{ok:true,skip:'story'},'a time to come');
  // finished: 22 of 24 answered (wsm, a bit a letter)
  await record(g,{wsf:now-60000,wsm:2**24-1-2-4,flag:{c:['#123456','#fedcba'],p:'v2'}});
  const cnt=async reg=>Number((await db.doc('rcHello/~ws3~'+reg).get()).get('n'))||0,was=await cnt('meridian'),wasF=await cnt('frostmarch');
  const h=await civic(g,{op:'rcWillow',reg:'frostmarch',nm:'Forged',x:'Forged words',ans:24,k:1});
  assert.equal(h.ok,true);assert.equal(h.reg,'meridian');assert.equal(h.id,'ws3-'+g.uid);assert.equal(h.k,was+1);
  const line=(await db.doc('rchat/meridian/chat/'+h.id).get()).data();
  assert.equal(line.a,g.uid);assert.equal(line.nm,g.uid);assert.equal(line.sys,'ws3');assert.equal(line.ans,22);assert.equal(line.k,was+1);
  assert.equal(line.x,rcWillowText(g.uid,was+1,22,'meridian'));assert.match(line.x,/ is the [\d,]+(st|nd|rd|th) nation in Meridian Reach to finish Letters from Willow Street, with 22 of 24 letters answered\. The street’s file is closed\.$/);
  assert.deepEqual((await db.doc('rcHello/'+g.uid).get()).get('w3').k,was+1,'the nation keeps its number');
  assert.deepEqual(await lineFlag(line),{c:['#123456','#fedcba'],p:'v2'});
  assert.ok(line.t>=now-60000&&line.exp.toMillis()>Date.now()+29*DAY,'it lasts as every line does');assert.equal(line.st,undefined);assert.equal(line.tm,undefined);
  // once
  assert.deepEqual(await civic(g,{op:'rcWillow'}),{ok:true,skip:'done'});
  assert.equal((await db.collection('rchat/meridian/chat').where('a','==',g.uid).get()).size,1);
  assert.equal((await db.doc('rcPace/'+g.uid).get()).exists,false,'no line of the player’s own: their pacing is untouched');
  // the next nation of the region to finish is its next number; another region counts its own
  const g2=await player();await record(g2,{wsf:now-30000,wsm:1});
  const h2=await civic(g2,{op:'rcWillow'});assert.equal(h2.k,was+2);assert.equal(await cnt('meridian'),was+2);
  const f=await player(false,false,'frostmarch');await record(f,{wsf:now-30000,wsm:1});
  const hf=await civic(f,{op:'rcWillow'});assert.equal(hf.reg,'frostmarch');assert.equal(hf.k,wasF+1);
  assert.match((await db.doc('rchat/frostmarch/chat/'+hf.id).get()).get('x'),/ nation in Frostmarch to finish /);
  // named once: moving region, or the line removed, brings no second line and no second number
  await record(g,{reg:'frostmarch'});assert.deepEqual(await civic(g,{op:'rcWillow'}),{ok:true,skip:'done'});
  await db.doc('rchat/meridian/chat/ws3-'+g2.uid).delete();assert.deepEqual(await civic(g2,{op:'rcWillow'}),{ok:true,skip:'done'});
  assert.equal(await cnt('meridian'),was+2);assert.equal(await cnt('frostmarch'),wasF+1);
  // finished more than a week ago, or silenced: nothing
  // (until 22 Dec 2026 a finish eight days ago is before Act III began, RC_WS3_FROM, and so not the story's: 'story')
  const o=await player();await record(o,{wsf:now-8*DAY,wsm:1});assert.deepEqual(await civic(o,{op:'rcWillow'}),{ok:true,skip:now-8*DAY<RC_WS3_FROM?'story':'old'});
  const s=await player();await record(s,{wsf:now-60000,wsm:1});await db.doc('rcMute/'+s.uid).set({until:Date.now()+3600000,why:'spam',by:'x',t:Date.now()});
  assert.deepEqual(await civic(s,{op:'rcWillow'}),{ok:true,skip:'silenced'});assert.equal(await cnt('meridian'),was+2,'no number for it');
  // a nation is needed, and a banned one gets nothing
  const none=await sign('signUp',{});await rejects(civic(none,{op:'rcWillow'}),'nation_required');
  const b=await player();await record(b,{wsf:now-60000,wsm:1});await db.doc('bans/'+b.uid).set({t:Date.now()});await rejects(civic(b,{op:'rcWillow'}),'banned');
});

test('Region chat, the first route to another region: the first nation of a region to open one is named once in its region’s chat, by a long-haul flight or a World Gateway link',async()=>{
  const now=Date.now(),reg='greywater',book=db.doc('rcHello/~rt~'+reg);
  const old={cities:[{c:5,nm:'Port',b:[{k:'airport',d:now-9*DAY,tr:3,ln:'hub'}]}]},far=(rg,t,more={})=>({id:'air-'+crypto.randomUUID().slice(0,8),k:'far',a:5,t,reg,rg,to:'npc-x',...more});
  const lines=async rg=>(await db.collection(`rchat/${reg}/chat`).where('to','==',rg).get()).docs.map(s=>s.data()),kept=async rg=>(await book.get()).get(rg);
  const link=(a,rb,v={})=>db.doc('regionLinks/'+a+'_'+crypto.randomUUID().replace(/-/g,'').slice(0,10)).set({k:'fly',a,an:a,ra:reg,b:'elsewhere',bn:'Elsewhere',rb,p:[a,'elsewhere'],r:[reg,rb],st:'active',t:now-120000,at:now-60000,x:now+DAY,...v});
  // no route in the saved record, or one the record cannot fly: nothing, and nothing kept
  const a=await player(false,false,reg);assert.deepEqual(await civic(a,{op:'rcRoute',rg:'mistral'}),{ok:true,skip:'none'});
  await record(a,{...old,air:[far('mistral',now-60000,{a:6})]});assert.deepEqual(await civic(a,{op:'rcRoute',rg:'mistral'}),{ok:true,skip:'none'},'no Airport there');
  await record(a,{air:[far('mistral',now-60000,{reg:'meridian'})]});assert.deepEqual(await civic(a,{op:'rcRoute',rg:'mistral'}),{ok:true,skip:'none'},'a route of the region it left');
  assert.equal(await kept('mistral'),undefined);
  // the first: a card in its own region's chat, in the server's words
  await record(a,{air:[far('mistral',now-60000)],flag:{c:['#123456','#fedcba'],p:'v2'}});
  const h=await civic(a,{op:'rcRoute',rg:'mistral',reg:'meridian',nm:'Forged',x:'Forged words'});assert.equal(h.ok,true);assert.equal(h.reg,reg);assert.ok(h.id);
  const L=await lines('mistral');assert.equal(L.length,1);const [line]=L;
  assert.equal(line.a,a.uid);assert.equal(line.nm,a.uid);assert.equal(line.sys,'rt');assert.equal(line.x,a.uid+' is the first nation in this region to open a route to Mistral Sea.');assert.equal(line.x,rcRouteText(a.uid,'mistral'));
  assert.deepEqual(await lineFlag(line),{c:['#123456','#fedcba'],p:'v2'});assert.ok(line.exp.toMillis()>Date.now()+29*DAY);assert.equal(line.st,undefined);assert.equal(line.tm,undefined);
  assert.equal(await kept('mistral'),now-60000);assert.equal((await db.doc('rcPace/'+a.uid).get()).exists,false,'no line of the player’s own');
  // once: asked again, by the next nation, and after the first closed its route
  assert.deepEqual(await civic(a,{op:'rcRoute',rg:'mistral'}),{ok:true,skip:'done'});
  const b=await player(false,false,reg);await record(b,{...old,air:[far('mistral',now-30000)]});await record(a,{air:[]});
  assert.deepEqual(await civic(b,{op:'rcRoute',rg:'mistral'}),{ok:true,skip:'done'});assert.equal((await lines('mistral')).length,1);
  // another nation was earlier and has not been named yet: the later one waits for nothing, the earlier one is named
  await record(a,{air:[far('terra',now-50000)]});await record(b,{air:[far('terra',now-40000)]});
  assert.deepEqual(await civic(b,{op:'rcRoute',rg:'terra'}),{ok:true,skip:'later'});assert.equal(await kept('terra'),undefined);
  assert.ok((await civic(a,{op:'rcRoute',rg:'terra'})).id);assert.equal((await lines('terra'))[0].a,a.uid);
  // an earlier route from before the line existed is kept without a line, and so is one's own
  await record(a,{air:[far('ashen',RC_ROUTE_FROM-DAY),far('hollow',RC_ROUTE_FROM-DAY)]});await record(b,{air:[far('ashen',now-40000)]});
  assert.deepEqual(await civic(b,{op:'rcRoute',rg:'ashen'}),{ok:true,skip:'later'});assert.equal(await kept('ashen'),RC_ROUTE_FROM-DAY);
  assert.deepEqual(await civic(a,{op:'rcRoute',rg:'hollow'}),{ok:true,skip:'old'});assert.equal(await kept('hollow'),RC_ROUTE_FROM-DAY);
  assert.equal((await lines('ashen')).length+(await lines('hollow')).length,0);
  // by a World Gateway: a flight or a trade by air that was accepted, for the one who asked; an offer, a consulate and the
  // nation at the other end are no route
  await link(b.uid,'saffron',{st:'offered',at:0});await link(b.uid,'saffron',{k:'cons'});assert.deepEqual(await civic(b,{op:'rcRoute',rg:'saffron'}),{ok:true,skip:'none'});
  await link(b.uid,'saffron',{k:'deal'});assert.ok((await civic(b,{op:'rcRoute',rg:'saffron'})).id);
  assert.equal((await lines('saffron'))[0].x,b.uid+' is the first nation in this region to open a route to Saffron Coast.');
  const far2=await player(false,false,'gilded');await db.doc('regionLinks/'+far2.uid+'_aaaaaaaaaa').set({k:'fly',a:far2.uid,an:'x',ra:'gilded',b:b.uid,bn:'y',rb:reg,p:[far2.uid,b.uid],r:['gilded',reg],st:'active',t:now-9000,at:now-8000,x:now+DAY});
  assert.deepEqual(await civic(b,{op:'rcRoute',rg:'gilded'}),{ok:true,skip:'none'},'it was asked, and opened nothing itself');
  assert.equal((await civic(far2,{op:'rcRoute',rg:reg})).reg,'gilded');
  // silenced: no line, and still the first
  await db.doc('rcMute/'+b.uid).set({until:Date.now()+3600000,why:'spam',by:'x',t:Date.now()});await record(b,{air:[far('jadeterraces',now-40000)]});
  assert.deepEqual(await civic(b,{op:'rcRoute',rg:'jadeterraces'}),{ok:true,skip:'silenced'});assert.equal(await kept('jadeterraces'),now-40000);
  // its own region, one that does not exist, no nation, banned
  assert.deepEqual(await civic(a,{op:'rcRoute',rg:reg}),{ok:true,skip:'region'});
  await assert.rejects(civic(a,{op:'rcRoute',rg:'atlantis'}),e=>e.status==='INVALID_ARGUMENT');await assert.rejects(civic(a,{op:'rcRoute',rg:'constructor'}),e=>e.status==='INVALID_ARGUMENT');
  const none=await sign('signUp',{});await rejects(civic(none,{op:'rcRoute',rg:'mistral'}),'nation_required');
  const x=await player(false,false,reg);await db.doc('bans/'+x.uid).set({t:Date.now()});await rejects(civic(x,{op:'rcRoute',rg:'mistral'}),'banned');
});

test('Region chat, system cards with an id of their own: a Willow Street card, a count of the Council and a region’s vote take reactions; its nation or staff remove it, nobody else, and it does not come back',async()=>{
  const g=await player(),o=await player(),staff=await player(true);await auth.setCustomUserClaims(staff.uid,{admin:true});
  await record(g,{wsf:Date.now()-60000,wsm:1});const {id}=await civic(g,{op:'rcWillow'}),ref=db.doc('rchat/meridian/chat/'+id);assert.equal(id,'ws3-'+g.uid);
  // a reaction, another in its place, and the same one again takes it back
  assert.deepEqual(await civic(o,{op:'rcReact',reg:'meridian',id,k:'bravo'}),{ok:true,k:'bravo'});
  assert.deepEqual(await civic(o,{op:'rcReact',reg:'meridian',id,k:'hear'}),{ok:true,k:'hear'});assert.deepEqual((await ref.get()).get('rv'),{[o.uid]:'hear'});
  assert.deepEqual(await civic(o,{op:'rcReact',reg:'meridian',id,k:'hear'}),{ok:true,k:''});assert.deepEqual((await ref.get()).get('rv'),{});
  // removed by the nation it names, not by another, and never written again
  await assert.rejects(civic(o,{op:'rcDelete',reg:'meridian',id}),e=>e.status==='PERMISSION_DENIED');assert.equal((await ref.get()).exists,true);
  assert.deepEqual(await civic(g,{op:'rcDelete',reg:'meridian',id}),{ok:true});assert.equal((await ref.get()).exists,false);
  assert.deepEqual(await civic(g,{op:'rcWillow'}),{ok:true,skip:'done'});assert.equal((await ref.get()).exists,false);
  await rejects(civic(o,{op:'rcReact',reg:'meridian',id,k:'hear'}),'rc_gone');
  // the other system lines written under an id of their own: staff remove them, with an entry in the audit log
  for(const [reg,lid] of [['meridian','sym-abcDEF123-o'],['wac','wac-count-2026-12'],['meridian','greywater-vanishing-tide-v1-day-01']]){
    const r=db.doc('rchat/'+reg+'/chat/'+lid);await r.set({a:'edictum',nm:'Edictum',x:'A system line',t:Date.now(),exp:new Date(Date.now()+DAY),st:'admin',tm:true});
    assert.deepEqual(await civic(staff,{op:'rcReact',reg,id:lid,k:'bravo'}),{ok:true,k:'bravo'},lid);
    assert.deepEqual(await civic(staff,{op:'rcDelete',reg,id:lid}),{ok:true},lid);assert.equal((await r.get()).exists,false,lid);
    assert.equal((await db.collection('adminAudit').where('line','==',lid).get()).docs.filter(d=>d.get('action')==='chat_delete'&&d.get('actor')===staff.uid).length,1,lid);
  }
  // an id is one name in the chat's own collection, never a path or a name Firestore keeps for itself
  for(const bad of ['ws3-'+g.uid+'/x/y','__name__',null])for(const d of [{op:'rcReact',k:'hear'},{op:'rcDelete'}])
    await assert.rejects(civic(staff,{...d,reg:'meridian',id:bad}),e=>e.status==='INVALID_ARGUMENT',JSON.stringify(bad));
});

test('Region chat questions: a nation in its first week asks the region, three a day; an answer counts on it; one unanswered for 15 minutes goes up to the world chat once, with a pointer for the ambassadors',async()=>{
  const n=await player(),v=await player(true,true),w=await player(true,true),far=await player(true,true,'frostmarch');
  const nap=()=>new Promise(r=>setTimeout(r,1700)),L=async(reg,id)=>(await db.doc(`rchat/${reg}/chat/${id}`).get()).data();
  // a question: the line is marked, and says so
  const q1=await civic(n,{op:'rcPost',q:true,x:'How do I found a second city?'});
  assert.equal(q1.q,true);
  let q=await L('meridian',q1.id);assert.equal(q.q,true);assert.equal(q.qn,undefined);assert.equal(q.a,n.uid);
  // words alone, in the region's chat: never an answer, a card or a world line
  await assert.rejects(civic(n,{op:'rcPost',q:true,re:q1.id,x:'Anyone?'}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(n,{op:'rcPost',q:true,reg:'world',x:'Hello world?'}),e=>e.status==='INVALID_ARGUMENT');
  // only in a nation's first week
  await age(v,8*DAY);await rejects(civic(v,{op:'rcPost',q:true,x:'Am I still new?'}),'rc_ask_old');
  // three a day
  await nap();await civic(n,{op:'rcPost',q:true,x:'Where do I see my land credits?'});
  await nap();await civic(n,{op:'rcPost',q:true,x:'What does the Assembly do?'});
  await nap();await rejects(civic(n,{op:'rcPost',q:true,x:'And one more question?'}),'rc_ask_day');
  // an answer by another nation counts on the question, the first one named; the asker's own words do not
  const a1=await civic(v,{op:'rcPost',re:q1.id,x:'Claim land next to your capital first.'});
  assert.equal(a1.qa,true);
  await nap();await civic(n,{op:'rcPost',re:q1.id,x:'Thank you!'});
  q=await L('meridian',q1.id);assert.equal(q.qn,1);assert.deepEqual(q.qb,{a:v.uid,nm:v.uid});
  await civic(w,{op:'rcPost',re:q1.id,x:'And look at Region › Sites.'});
  q=await L('meridian',q1.id);assert.equal(q.qn,2);assert.deepEqual(q.qb,{a:v.uid,nm:v.uid},'the first to answer stays');
  // going up: too early, then answered, then a fresh one unanswered for 15 minutes goes, once
  const late=await player();const q3=await civic(late,{op:'rcPost',q:true,x:'Is there a guide for war?'});
  assert.deepEqual(await civic(v,{op:'rcAskUp',id:q3.id}).then(r=>({ok:r.ok,skip:r.skip})),{ok:true,skip:'early'});
  assert.deepEqual(await civic(v,{op:'rcAskUp',id:q1.id}),{ok:true,skip:'answered'});
  await db.doc('rchat/meridian/chat/'+q3.id).update({t:Date.now()-16*60000});
  const up=await civic(v,{op:'rcAskUp',id:q3.id});
  assert.equal(up.ok,true);assert.ok(up.id);assert.equal(up.reg,'meridian');
  const wl=await L('world',up.id);
  assert.equal(wl.a,late.uid);assert.equal(wl.q,true);assert.equal(wl.x,'Is there a guide for war?');assert.equal(wl.rg,'meridian');assert.deepEqual(wl.qr,{reg:'meridian',id:q3.id});
  q=await L('meridian',q3.id);assert.ok(q.up>0);assert.equal(q.uw,up.id);
  assert.deepEqual(await civic(late,{op:'rcAskUp',id:q3.id}),{ok:true,skip:'done',w:up.id});
  assert.equal((await db.collection('rchat/world/chat').where('a','==',late.uid).get()).size,1,'once');
  const amb=(await db.collection('rchat/amb/chat').where('a','==',late.uid).get()).docs.map(d=>d.data());
  assert.equal(amb.length,1);assert.equal(amb[0].tm,true);assert.match(amb[0].x,/^A newcomer’s question in #Meridian Reach has had no answer for 15 minutes/);
  // an answer in the world chat counts there and on the region's line
  const a2=await civic(far,{op:'rcPost',reg:'world',re:up.id,x:'Read the Help page’s War chapter.'});
  assert.equal(a2.qa,true);
  assert.equal((await L('world',up.id)).qn,1);q=await L('meridian',q3.id);assert.equal(q.qn,1);assert.deepEqual(q.qb,{a:far.uid,nm:far.uid});
  // another region's nation cannot send this region's question up; an old one stays where it is
  assert.deepEqual(await civic(far,{op:'rcAskUp',id:q1.id}),{ok:true,skip:'gone'});
  const old=await player();const q4=await civic(old,{op:'rcPost',q:true,x:'Anyone awake?'});
  await db.doc('rchat/meridian/chat/'+q4.id).update({t:Date.now()-25*3600000});
  assert.deepEqual(await civic(v,{op:'rcAskUp',id:q4.id}),{ok:true,skip:'old'});
  // a silenced asker's question stays where it is
  const s=await player();const q5=await civic(s,{op:'rcPost',q:true,x:'Why is food short?'});
  await db.doc('rchat/meridian/chat/'+q5.id).update({t:Date.now()-16*60000});
  await db.doc('rcMute/'+s.uid).set({until:Date.now()+3600000,why:'spam',by:'x',t:Date.now()});
  assert.deepEqual(await civic(v,{op:'rcAskUp',id:q5.id}),{ok:true,skip:'silenced'});
  await assert.rejects(civic(v,{op:'rcAskUp',id:'bad'}),e=>e.status==='INVALID_ARGUMENT');
});

test('Region chat guests: a guest writes too, twenty lines in any hour, told how many are left; a sign-in lifts it',async()=>{
  const g=await player(),r=await player(true),now=Date.now();
  const first=await civic(g,{op:'rcPost',x:'Hello from a guest'});
  assert.equal(first.ok,true);assert.equal(first.guest,true);assert.equal(first.left,19);assert.equal(first.gt.length,1);
  const line=(await db.doc('rchat/meridian/chat/'+first.id).get()).data();assert.equal(line.a,g.uid);assert.equal(line.x,'Hello from a guest');
  // eighteen more in the last hour (kept as the server keeps them): the twentieth is the last
  const p=Array.from({length:18},(_,i)=>now-50*60000+i*60000).concat(first.t);
  await db.doc('rcPace/'+g.uid).set({p,h:'x'});
  await new Promise(res=>setTimeout(res,1600));
  const last=await civic(g,{op:'rcPost',x:'The twentieth'});assert.equal(last.left,0);assert.equal(last.gt.length,20);
  await new Promise(res=>setTimeout(res,1600));
  await assert.rejects(civic(g,{op:'rcPost',x:'The twenty-first'}),e=>{
    assert.equal(e.code,'rc_guest');assert.match(e.message,/Guests can send 20 lines an hour\. You can write again in (9|10|11) minutes, or link a sign-in/);return true;});
  // a Registered Nation with as many lines writes on, and is told nothing of a limit
  await db.doc('rcPace/'+r.uid).set({p:Array.from({length:30},(_,i)=>now-50*60000+i*60000),h:'x'});
  const reg=await civic(r,{op:'rcPost',x:'Still writing'});assert.equal(reg.ok,true);assert.equal(reg.guest,undefined);assert.equal(reg.left,undefined);
  // a banned guest writes nothing
  await db.doc('bans/'+g.uid).set({t:Date.now()});await rejects(civic(g,{op:'rcPost',x:'Banned guest'}),'banned');
});

test('Region chat staff: the team writes in any region, staff silence a player everywhere (and may take their last day of lines) and lift it, all audited',async()=>{
  const r=await player(true),o=await player(true),staff=await player(true),far=await player(true,false,'frostmarch');
  await auth.setCustomUserClaims(staff.uid,{mod:true});
  // only staff sign as the team; the team writes in a region where it has no nation, and the line carries no nation
  await assert.rejects(civic(r,{op:'rcPost',team:true,reg:'frostmarch',x:'Pretending'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(staff,{op:'rcPost',team:true,x:'Where?'}),e=>e.status==='INVALID_ARGUMENT');
  const tl=await civic(staff,{op:'rcPost',team:true,reg:'frostmarch',x:'Welcome, Frostmarch.'});
  assert.equal(tl.reg,'frostmarch');
  const t=(await db.doc('rchat/frostmarch/chat/'+tl.id).get()).data();
  assert.equal(t.tm,true);assert.equal(t.nm,'Edictum team');assert.equal(t.a,staff.uid);assert.equal(t.st,'mod');
  // a player's lines, then a day's silence that takes the lines of the last 24 hours with it
  const l1=await civic(r,{op:'rcPost',x:'Buy my grain!'});
  await db.doc('rchat/meridian/chat/old'+r.uid.slice(0,10)).set({a:r.uid,nm:'Old',x:'From last week',t:Date.now()-3*DAY});
  await assert.rejects(civic(o,{op:'rcMute',uid:r.uid,hours:24}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(staff,{op:'rcMute',uid:r.uid,hours:5}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(staff,{op:'rcMute',uid:staff.uid,hours:24}),e=>e.status==='FAILED_PRECONDITION');
  const mu=await civic(staff,{op:'rcMute',uid:r.uid,hours:24,why:'  Spam,\n spam  ',wipe:true});
  assert.equal(mu.removed,1);assert.equal(mu.perm,false);
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).exists,false);
  assert.equal((await db.doc('rchat/meridian/chat/old'+r.uid.slice(0,10)).get()).exists,true);
  const m=(await db.doc('rcMute/'+r.uid).get()).data();
  assert.equal(m.why,'Spam, spam');assert.equal(m.by,staff.uid);assert.equal(m.reg,'meridian');assert.ok(m.until>Date.now()+23*3600000&&m.until<Date.now()+25*3600000);
  // a silenced player writes nothing, anywhere, and is told until when and why
  await new Promise(res=>setTimeout(res,1600));
  await assert.rejects(civic(r,{op:'rcPost',x:'Let me speak'}),e=>e.code==='rc_silenced'&&e.message.includes(new Date(m.until).toISOString().slice(0,16).replace('T',' ')+' UTC: Spam, spam.'));
  // staff cannot be silenced; a silence until lifted
  const s2=await player(true);await auth.setCustomUserClaims(s2.uid,{admin:true});
  await rejects(civic(staff,{op:'rcMute',uid:s2.uid,hours:0}),'rc_staff');
  const fm=await civic(staff,{op:'rcMute',uid:far.uid,hours:0,why:'Threats'});
  assert.equal(fm.perm,true);assert.equal((await db.doc('rcMute/'+far.uid).get()).get('perm'),true);
  // lifting: only staff; the player writes again
  await assert.rejects(civic(o,{op:'rcUnmute',uid:r.uid}),e=>e.status==='PERMISSION_DENIED');
  await civic(staff,{op:'rcUnmute',uid:r.uid});
  assert.equal((await db.doc('rcMute/'+r.uid).get()).exists,false);
  assert.equal((await civic(r,{op:'rcPost',x:'Sorry about that.'})).ok,true);
  assert.deepEqual(await civic(staff,{op:'rcUnmute',uid:r.uid}),{ok:true});
  const au=(await db.collection('adminAudit').where('target','==',r.uid).get()).docs.map(d=>d.data());
  const sil=au.find(a=>a.action==='chat_silence'),un=au.find(a=>a.action==='chat_unsilence');
  assert.ok(sil&&sil.actor===staff.uid&&sil.hours===24&&sil.removed===1&&sil.reason==='Spam, spam'&&sil.reg==='meridian');
  assert.ok(un&&un.actor===staff.uid);
});

test('An Edictum Ambassador silences a player in the chats, and nothing more: no lines taken, lifting only their own, no team lines, no deleting, never staff or another ambassador',async()=>{
  const r=await player(true),amb=await player(true),amb2=await player(true),mod=await player(true),far=await player(true,false,'frostmarch');
  await auth.setCustomUserClaims(amb.uid,{amb:true});await auth.setCustomUserClaims(amb2.uid,{amb:true});await auth.setCustomUserClaims(mod.uid,{mod:true});
  const l1=await civic(r,{op:'rcPost',x:'Rude words here'});
  // what stays with staff
  await assert.rejects(civic(amb,{op:'rcPost',team:true,reg:'meridian',x:'As the team'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(amb,{op:'rcDelete',reg:'meridian',id:l1.id}),e=>e.status==='PERMISSION_DENIED');
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).exists,true,'the line stays');
  await assert.rejects(civic(amb,{op:'rcMute',uid:r.uid,hours:24,wipe:true}),e=>e.status==='PERMISSION_DENIED');
  assert.equal((await db.doc('rcMute/'+r.uid).get()).exists,false,'a silence asked with its lines is not half done');
  // never staff, nor another ambassador, nor themself
  await rejects(civic(amb,{op:'rcMute',uid:mod.uid,hours:24}),'rc_staff');
  await rejects(civic(amb,{op:'rcMute',uid:amb2.uid,hours:24}),'rc_amb');
  await assert.rejects(civic(amb,{op:'rcMute',uid:amb.uid,hours:24}),e=>e.status==='FAILED_PRECONDITION');
  // a player: the silence holds everywhere, and the player is told an ambassador set it
  const mu=await civic(amb,{op:'rcMute',uid:r.uid,hours:24,why:'Rudeness'});
  assert.equal(mu.removed,0);assert.equal(mu.perm,false);
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).exists,true,'the lines stay');
  const m=(await db.doc('rcMute/'+r.uid).get()).data();
  assert.equal(m.by,amb.uid);assert.equal(m.amb,true);assert.equal(m.why,'Rudeness');
  await new Promise(res=>setTimeout(res,1600));
  await assert.rejects(civic(r,{op:'rcPost',x:'Let me speak',reg:'world'}),e=>e.code==='rc_silenced'&&e.details&&e.details.amb===true);
  // in another region's chat too, until lifted
  assert.equal((await civic(amb,{op:'rcMute',uid:far.uid,hours:0,why:'Threats'})).perm,true);
  // lifting (18 Dec 2026, staff roles): an ambassador lifts only the silences they set themselves; staff lift any
  await rejects(civic(amb2,{op:'rcUnmute',uid:r.uid}),'rc_not_yours');
  assert.equal((await db.doc('rcMute/'+r.uid).get()).exists,true,'another ambassador’s silence stays');
  await civic(amb,{op:'rcUnmute',uid:far.uid,why:'Settled'});
  assert.equal((await db.doc('rcMute/'+far.uid).get()).exists,false,'an ambassador lifts their own');
  await civic(mod,{op:'rcUnmute',uid:r.uid});
  assert.equal((await db.doc('rcMute/'+r.uid).get()).exists,false,'a moderator lifts an ambassador’s');
  // staff may silence an ambassador; a moderator's silence is not marked, and no ambassador lifts it
  const ms=await civic(mod,{op:'rcMute',uid:amb2.uid,hours:1,why:'Overreach'});assert.equal(ms.perm,false);
  assert.equal((await db.doc('rcMute/'+amb2.uid).get()).get('amb'),undefined);
  await rejects(civic(amb,{op:'rcUnmute',uid:amb2.uid}),'rc_not_yours');
  const sil=(await db.collection('adminAudit').where('target','==',r.uid).get()).docs.map(d=>d.data()).find(a=>a.action==='chat_silence');
  assert.ok(sil&&sil.actor===amb.uid&&sil.role==='amb'&&sil.reason==='Rudeness',JSON.stringify(sil));
  const lift=(await db.collection('adminAudit').where('target','==',far.uid).get()).docs.map(d=>d.data()).find(a=>a.action==='chat_unsilence');
  assert.ok(lift&&lift.actor===amb.uid&&lift.role==='amb'&&lift.reason==='Settled',JSON.stringify(lift));
  // stood down (the claim gone), the next silence is refused at once, whatever the old token says
  await auth.setCustomUserClaims(amb.uid,{});
  await assert.rejects(civic(amb,{op:'rcMute',uid:r.uid,hours:1}),e=>e.status==='PERMISSION_DENIED');
});

test('Region chat to every region: only an admin sends one line to every region at once, under one id; the same words again are refused; removing it takes every copy and nothing else, all audited',async()=>{
  const r=await player(true),mod=await player(true),staff=await sign('signUp',{});
  await auth.setCustomUserClaims(mod.uid,{mod:true});await auth.setCustomUserClaims(staff.uid,{admin:true});
  const regs=JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json',import.meta.url),'utf8')).regions.map(x=>x.id);
  // a player and a moderator cannot; an admin with no nation of their own can, with words
  await assert.rejects(civic(r,{op:'rcCast',x:'Hello everyone'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(mod,{op:'rcCast',x:'Hello everyone'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(staff,{op:'rcCast',x:'   '}),e=>e.status==='INVALID_ARGUMENT');
  const words='The game restarts at 22:00 UTC for a few minutes.';
  const c=await civic(staff,{op:'rcCast',x:'  The game restarts at 22:00 UTC\n for a few minutes.  '});
  assert.equal(c.regions,regs.length);assert.match(c.id,/^[A-Za-z0-9]{20}$/);
  const got=await Promise.all(regs.map(g=>db.doc(`rchat/${g}/chat/${c.id}`).get()));
  got.forEach((s,i)=>{assert.ok(s.exists,regs[i]);const v=s.data();
    assert.deepEqual({a:v.a,nm:v.nm,x:v.x,t:v.t,st:v.st,tm:v.tm,sys:v.sys},{a:staff.uid,nm:'Edictum team',x:words,t:c.t,st:'admin',tm:true,sys:'all'},regs[i]);
    assert.ok(v.exp.toMillis()>c.t+29*DAY,'kept as long as any line');});
  // a second click, or the same words a moment later, sends nothing twice
  await new Promise(res=>setTimeout(res,1600));
  await rejects(civic(staff,{op:'rcCast',x:words}),'rc_same');
  // a player of a region reacts to it as to any line
  assert.equal((await civic(r,{op:'rcReact',reg:'meridian',id:c.id,k:'hear'})).k,'hear');
  // staff take one region's copy (rcDelete); an admin then takes the rest from every region at once, and only a system message
  await civic(mod,{op:'rcDelete',reg:'frostmarch',id:c.id});
  const own=await civic(r,{op:'rcPost',x:'Noted, thanks.'});
  await assert.rejects(civic(mod,{op:'rcUncast',id:c.id}),e=>e.status==='PERMISSION_DENIED');
  assert.deepEqual(await civic(staff,{op:'rcUncast',id:own.id}),{ok:true,removed:0},'an ordinary line is never taken this way');
  assert.equal((await db.doc('rchat/meridian/chat/'+own.id).get()).exists,true);
  assert.deepEqual(await civic(staff,{op:'rcUncast',id:c.id}),{ok:true,removed:regs.length-1});
  for(const g of regs)assert.equal((await db.doc(`rchat/${g}/chat/${c.id}`).get()).exists,false,g);
  assert.deepEqual(await civic(staff,{op:'rcUncast',id:c.id}),{ok:true,removed:0},'gone already');
  // the audit log keeps both, with the words
  const au=(await db.collection('adminAudit').where('line','==',c.id).get()).docs.map(d=>d.data());
  const sent=au.find(a=>a.action==='chat_broadcast'),gone=au.find(a=>a.action==='chat_broadcast_delete');
  assert.ok(sent&&sent.actor===staff.uid&&sent.x===words&&sent.regions===regs.length,JSON.stringify(sent));
  assert.ok(gone&&gone.actor===staff.uid&&gone.x===words&&gone.removed===regs.length-1,JSON.stringify(gone));
});

test('Region chat pictures: only an admin posts one, with words or alone, the picture kept beside the line and gone with it',async()=>{
  const r=await player(true),mod=await player(true),staff=await player(true);
  await auth.setCustomUserClaims(mod.uid,{mod:true});await auth.setCustomUserClaims(staff.uid,{admin:true});
  const b64=(head,n)=>Buffer.concat([Buffer.from(head),Buffer.alloc(n-head.length,7)]).toString('base64');
  const th='data:image/webp;base64,'+b64([...Buffer.from('RIFF'),1,2,3,4,...Buffer.from('WEBPVP8 ')],2000);
  const full='data:image/jpeg;base64,'+b64([0xff,0xd8,0xff,0xe0],600*1024);
  const pic={th,w:440,h:248,d:full,fw:1920,fh:1080};
  // a player or a moderator cannot; an admin can, as their nation, with no words
  await assert.rejects(civic(r,{op:'rcPost',x:'Look',pic}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(mod,{op:'rcPost',team:true,reg:'meridian',x:'Look',pic}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(staff,{op:'rcPost',pic:{...pic,d:'data:image/svg+xml;base64,PHN2Zy8+'}}),e=>e.code==='rc_pic'&&e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(staff,{op:'rcPost',pic:{...pic,d:'data:image/jpeg;base64,'+b64([0xff,0xd8,0xff,0xe0],701*1024)}}),e=>e.code==='rc_pic');
  const a=await civic(staff,{op:'rcPost',x:'   ',pic});
  const line=(await db.doc('rchat/meridian/chat/'+a.id).get()).data(),kept=(await db.doc('rcimg/meridian/chat/'+a.id).get()).data();
  assert.equal(line.x,'');assert.equal(line.st,'admin');assert.equal(line.a,staff.uid);
  assert.deepEqual(line.im,{s:th,w:440,h:248,fw:1920,fh:1080,k:'jpeg'});
  assert.equal(kept.d,full);assert.equal(kept.a,staff.uid);assert.equal(kept.k,'jpeg');assert.equal(kept.t,line.t);assert.equal(kept.exp.toMillis(),line.exp.toMillis());
  // the same picture again at once is a repeat; with other words it is not
  await new Promise(res=>setTimeout(res,1600));
  await rejects(civic(staff,{op:'rcPost',pic}),'rc_same');
  const b=await civic(staff,{op:'rcPost',x:'The new harbour, as promised.',pic});
  assert.equal((await db.doc('rchat/meridian/chat/'+b.id).get()).get('x'),'The new harbour, as promised.');
  // an answer to a picture says it was one; a mention of it in the bell names a picture
  await new Promise(res=>setTimeout(res,1600));
  const ans=await civic(r,{op:'rcPost',x:'Lovely!',re:a.id});
  const rr=(await db.doc('rchat/meridian/chat/'+ans.id).get()).get('r');assert.equal(rr.im,true);assert.equal(rr.x,'');
  await new Promise(res=>setTimeout(res,1600));
  const c=await civic(staff,{op:'rcPost',re:ans.id,pic});
  const mn=(await db.collection('mentions/'+r.uid+'/m').where('rc','==',c.id).get()).docs[0];
  assert.ok(mn&&mn.get('x')==='📷 A picture'&&mn.get('rp')===true);
  // as the team, in another region
  await new Promise(res=>setTimeout(res,1600));
  const tl=await civic(staff,{op:'rcPost',team:true,reg:'frostmarch',x:'Frostmarch from above',pic});
  assert.equal((await db.doc('rcimg/frostmarch/chat/'+tl.id).get()).get('a'),staff.uid);
  // removed by its writer, by staff, or from the Reports queue: the picture goes with the line, and the audit log says it had one
  await civic(staff,{op:'rcDelete',reg:'meridian',id:a.id});
  assert.equal((await db.doc('rchat/meridian/chat/'+a.id).get()).exists,false);assert.equal((await db.doc('rcimg/meridian/chat/'+a.id).get()).exists,false);
  await civic(mod,{op:'rcDelete',reg:'frostmarch',id:tl.id});
  assert.equal((await db.doc('rcimg/frostmarch/chat/'+tl.id).get()).exists,false);
  const au=(await db.collection('adminAudit').where('line','==',tl.id).get()).docs[0];assert.equal(au.get('pic'),true);assert.equal(au.get('x'),'Frostmarch from above');
  const console2=await sign('signInWithCustomToken',{token:await auth.createCustomToken(staff.uid,{admin:true})});
  await call(console2,'adminConsole',{op:'moderate',action:'delete_post',target:'rc:meridian:'+b.id,reg:'meridian',reason:'Spam or advertising'});
  assert.equal((await db.doc('rchat/meridian/chat/'+b.id).get()).exists,false);assert.equal((await db.doc('rcimg/meridian/chat/'+b.id).get()).exists,false);
  // and with the account: the picture is a 'chat' document with its author
  const gone=(await db.collectionGroup('chat').where('a','==',staff.uid).get()).docs.map(d=>d.ref.path);
  assert.ok(gone.includes('rcimg/meridian/chat/'+c.id),gone.join());
});

test('Region chat: answers quote their line and tell its writer, @mentions tell the nations of the region named, reactions are one per nation, and go with the account',async()=>{
  const r=await player(true),o=await player(true),far=await player(true,false,'frostmarch'),g=await player();
  const l1=await civic(r,{op:'rcPost',x:'Grain for sale, cheap.'});
  // an answer that mentions its writer, and a nation of another region: only the writer of this region is mentioned
  await db.doc('pushSubs/'+r.uid).set({s:[{e:'https://push.example/one',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  const a1=await civic(o,{op:'rcPost',re:l1.id,mn:[r.uid,far.uid,'npc-x','bad/id'],x:`@${r.uid} deal, and @${far.uid} too`});
  const L=(await db.doc('rchat/meridian/chat/'+a1.id).get()).data();
  assert.deepEqual(L.r,{id:l1.id,a:r.uid,nm:r.uid,x:'Grain for sale, cheap.'});
  assert.deepEqual(L.mn,{[r.uid]:r.uid});
  const told=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data());
  let mr=await told(r.uid);assert.equal(mr.length,1);assert.equal(mr[0].k,'chat');assert.equal(mr[0].rc,a1.id);assert.equal(mr[0].by,o.uid);assert.equal(mr[0].reg,'meridian');assert.equal(mr[0].rp,undefined);
  assert.equal((await told(far.uid)).length,0,'a nation of another region is not told');
  const out=(await db.collection('pushOutbox').where('to','==',r.uid).get()).docs.map(d=>d.data());
  assert.equal(out.length,1);assert.match(out[0].payload.title,/mentioned you in the region chat/);assert.equal(out[0].payload.url,'/#chat');
  // an answer with no mention tells its writer as an answer; a second push within ten minutes is held back
  await new Promise(res=>setTimeout(res,1600));
  const a2=await civic(o,{op:'rcPost',re:l1.id,x:'Still selling?'});
  mr=await told(r.uid);assert.equal(mr.length,2);assert.equal(mr.find(m=>m.rc===a2.id).rp,true);
  assert.equal((await db.collection('pushOutbox').where('to','==',r.uid).get()).size,1,'one push every ten minutes at most');
  // a line gone, or not a line at all
  await new Promise(res=>setTimeout(res,1600));
  await rejects(civic(o,{op:'rcPost',re:'A'.repeat(20),x:'Hello?'}),'rc_gone');
  await assert.rejects(civic(o,{op:'rcPost',re:'nope',x:'Hello?'}),e=>e.status==='INVALID_ARGUMENT');
  // a nation that blocked the writer is not told
  await db.doc('lblock/'+r.uid+'~'+o.uid).set({b:r.uid,x:o.uid,t:new Date()});
  const a3=await civic(o,{op:'rcPost',mn:[r.uid],x:`@${r.uid} are you there?`});
  assert.equal((await db.doc('rchat/meridian/chat/'+a3.id).get()).get('mn'),undefined);assert.equal((await told(r.uid)).length,2);
  // reactions: one per nation, the same again takes it back, another replaces it; guests react; not in another region
  await civic(o,{op:'rcReact',reg:'meridian',id:l1.id,k:'hear'});
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).get('rv')[o.uid],'hear');
  await civic(o,{op:'rcReact',reg:'meridian',id:l1.id,k:'ha'});
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).get('rv')[o.uid],'ha');
  await civic(o,{op:'rcReact',reg:'meridian',id:l1.id,k:'ha'});
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).get('rv')[o.uid],undefined);
  assert.deepEqual(await civic(g,{op:'rcReact',reg:'meridian',id:l1.id,k:'bravo'}),{ok:true,k:'bravo'});
  await assert.rejects(civic(o,{op:'rcReact',reg:'meridian',id:l1.id,k:'meh'}),e=>e.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(far,{op:'rcReact',reg:'meridian',id:l1.id,k:'hear'}),e=>e.status==='PERMISSION_DENIED');
  await rejects(civic(o,{op:'rcReact',reg:'meridian',id:'B'.repeat(20),k:'hear'}),'rc_gone');
  // a deleted account's reactions go with it (functions/accounts.js calls rcForget)
  const { rcForget } = await import('../functions/regionchat.js');
  assert.equal(await rcForget(db,g.uid,['meridian','frostmarch']),1);
  assert.equal((await db.doc('rchat/meridian/chat/'+l1.id).get()).get('rv')[g.uid],undefined);
});

test('Region chat pins: the Delegate pins a line of its own region’s chat, staff any chat’s; staff’s pin stays theirs; the pin goes with its line',async()=>{
  const reg='silentmoors',a=await player(true,true,reg),b=await player(true,true,reg),staff=await player(true,false,'frostmarch'),pin=db.doc('rcpin/'+reg+'/chat/now');
  const st=await civic(a,{op:'endorse',target:b.uid,on:true});assert.ok(st.D);
  const D=st.D.id===a.uid?a:b,O=D===a?b:a,wait=ms=>new Promise(r=>setTimeout(r,ms));
  const l1=await civic(O,{op:'rcPost',x:'Trade fair on Friday at the capital'});
  await rejects(civic(O,{op:'rcPin',reg,id:l1.id}),'rc_pin_who');
  await civic(D,{op:'rcPin',reg,id:l1.id});
  let p=(await pin.get()).data();
  assert.equal(p.id,l1.id);assert.equal(p.a,O.uid,'the line’s author, so an account’s deletion takes the pin');assert.equal(p.nm,O.uid);assert.equal(p.x,'Trade fair on Friday at the capital');
  assert.equal(p.by,D.uid);assert.equal(p.bynm,D.uid);assert.equal(p.st,undefined);assert.ok(p.pt>Date.now()-60000);
  assert.equal(p.exp.toMillis(),(await db.doc('rchat/'+reg+'/chat/'+l1.id).get()).get('exp').toMillis(),'it lasts as its line does');
  // a Delegate pins only in its own region's chat: not the world chat, not another region's
  await wait(1600);const w1=await civic(O,{op:'rcPost',reg:'world',x:'Hello, world'});
  await rejects(civic(D,{op:'rcPin',reg:'world',id:w1.id}),'rc_pin_who');
  await rejects(civic(D,{op:'rcPin',reg:'frostmarch',id:l1.id}),'rc_pin_who');
  await civic(D,{op:'rcPin',reg,off:true});assert.equal((await pin.get()).exists,false);
  // staff pin in any chat, and a pin they set stays theirs
  await auth.setCustomUserClaims(staff.uid,{mod:true});
  await civic(staff,{op:'rcPin',reg,id:l1.id});p=(await pin.get()).data();assert.equal(p.st,true);assert.equal(p.bynm,'Edictum team');assert.equal(p.by,staff.uid);
  const l2=await civic(D,{op:'rcPost',x:'The vote closes tonight'});
  await rejects(civic(D,{op:'rcPin',reg,id:l2.id}),'rc_pin_staff');
  await rejects(civic(D,{op:'rcPin',reg,off:true}),'rc_pin_staff');
  await civic(staff,{op:'rcPin',reg:'world',id:w1.id});assert.equal((await db.doc('rcpin/world/chat/now').get()).get('id'),w1.id);
  // the pin goes with its line: deleted by its author, held for a moderator; a held line is never pinned
  await civic(O,{op:'rcDelete',reg,id:l1.id});assert.equal((await pin.get()).exists,false);
  await civic(staff,{op:'rcPin',reg,id:l2.id});assert.equal((await pin.get()).get('id'),l2.id);
  await civic(staff,{op:'rcHold',reg,id:l2.id,why:'A look first'});assert.equal((await pin.get()).exists,false);
  await rejects(civic(staff,{op:'rcPin',reg,id:l2.id}),'rc_held');
  await civic(staff,{op:'rcDelete',reg:'world',id:w1.id});assert.equal((await db.doc('rcpin/world/chat/now').get()).exists,false);
  await rejects(civic(staff,{op:'rcPin',reg,id:l1.id}),'rc_gone');
});

test('Region chat duels: Edict, Army, Gold, best of three; taken up once, picks hidden until both chose, the result on the line; one nation alone; deadlines settle it',async()=>{
  const reg='hollow',a=await player(true,false,reg),b=await player(true,false,reg),c=await player(true,false,reg),e=await player(true,false,reg);
  const far=await player(true,false,'frostmarch'),far2=await player(true,false,'frostmarch'),wait=ms=>new Promise(r=>setTimeout(r,ms));
  const duel=(p,id,act,k,r=reg)=>civic(p,{op:'rcDuel',reg:r,id,act,...(k?{k}:{})}),picks=id=>db.doc('rcduel/'+reg+'/chat/'+id);
  // a duel goes on a line of its own, never in a closed chat
  await assert.rejects(civic(a,{op:'rcPost',x:'/rank',du:{},cd:{k:'rank',i:0,p:0,n:0}}),x=>x.status==='INVALID_ARGUMENT');
  await assert.rejects(civic(a,{op:'rcPost',reg:'amb',du:{}}),x=>x.status==='INVALID_ARGUMENT');
  const d1=await civic(a,{op:'rcPost',du:{}}),ref=db.doc('rchat/'+reg+'/chat/'+d1.id);
  let du=(await ref.get()).get('du');
  assert.equal(du.s,'open');assert.deepEqual(du.r,[]);assert.deepEqual(du.sc,[0,0]);assert.equal(du.pk,'');assert.ok(du.dl>Date.now()+9*60000);assert.equal((await ref.get()).get('x'),'');
  await wait(1600);await rejects(civic(a,{op:'rcPost',x:'Another',du:{}}),'rc_duel_pace');
  // taken up once, by a nation that may write in this chat, not the challenger
  await rejects(duel(a,d1.id,'join'),'rc_duel_self');
  await assert.rejects(duel(far,d1.id,'join'),x=>x.status==='PERMISSION_DENIED');
  await rejects(duel(b,d1.id,'pick','e'),'rc_duel_not_in');
  let r=await duel(b,d1.id,'join');assert.equal(r.du.s,'on');assert.equal(r.du.b,b.uid);assert.equal(r.du.bn,b.uid);assert.ok(r.du.dl>Date.now()+60000);
  await rejects(duel(c,d1.id,'join'),'rc_duel_shut');
  // round 1: the challenger's pick waits where no game reads it; the line says only that they chose
  r=await duel(a,d1.id,'pick','e');assert.equal(r.k,'e');
  du=(await ref.get()).get('du');assert.equal(du.pk,'a');assert.deepEqual(du.r,[]);assert.equal((await picks(d1.id).get()).get('pa'),'e');assert.equal((await picks(d1.id).get()).get('a'),a.uid);
  await rejects(duel(a,d1.id,'pick','g'),'rc_duel_picked');
  await rejects(duel(c,d1.id,'pick','g'),'rc_duel_not_in');
  r=await duel(b,d1.id,'pick','a');assert.deepEqual(r.du.r,['ea']);assert.deepEqual(r.du.sc,[1,0]);assert.equal(r.du.pk,'');assert.equal(r.k,'a');
  assert.equal((await picks(d1.id).get()).exists,false,'the picks go once the round is drawn');
  // the same pick is played again; Gold buys an Edict; an Army seizes Gold: 2-1
  await duel(b,d1.id,'pick','g');r=await duel(a,d1.id,'pick','g');assert.deepEqual(r.du.r,['ea','gg']);assert.deepEqual(r.du.sc,[1,0]);
  await duel(a,d1.id,'pick','e');r=await duel(b,d1.id,'pick','g');assert.deepEqual(r.du.sc,[1,1]);assert.equal(r.du.s,'on');
  await duel(a,d1.id,'pick','a');r=await duel(b,d1.id,'pick','g');
  assert.equal(r.du.s,'done');assert.equal(r.du.w,'a');assert.deepEqual(r.du.sc,[2,1]);assert.deepEqual(r.du.r,['ea','gg','eg','ag']);
  assert.deepEqual((await ref.get()).get('du').r,['ea','gg','eg','ag']);
  await rejects(duel(b,d1.id,'pick','e'),'rc_duel_shut');
  // a duel for one nation: named after an @ in the words, so it hears of it; nobody else takes it up; withdrawn
  await rejects(civic(b,{op:'rcPost',x:'Come on, then',du:{to:c.uid}}),'rc_duel_to');
  const d2=await civic(b,{op:'rcPost',x:'@'+c.uid+' I challenge you',mn:[c.uid],du:{to:c.uid}});
  du=(await db.doc('rchat/'+reg+'/chat/'+d2.id).get()).get('du');assert.equal(du.to,c.uid);assert.equal(du.tn,c.uid);
  assert.equal((await db.collection('mentions/'+c.uid+'/m').where('rc','==',d2.id).get()).size,1);
  await rejects(duel(e,d2.id,'join'),'rc_duel_not_you');
  await rejects(duel(c,d2.id,'drop'),'rc_duel_not_in');
  r=await duel(b,d2.id,'drop');assert.equal(r.du.s,'off');assert.equal(r.du.why,'gone');
  await rejects(duel(c,d2.id,'join'),'rc_duel_shut');
  // a round in which only one duellist chose, once its time is up, wins the duel for them
  const d3=await civic(c,{op:'rcPost',x:'Anyone?',du:{}});await duel(e,d3.id,'join');await duel(c,d3.id,'pick','a');
  await db.doc('rchat/'+reg+'/chat/'+d3.id).update({'du.dl':Date.now()-1000});
  r=await duel(e,d3.id,'tick');assert.equal(r.du.s,'done');assert.equal(r.du.w,'a');assert.equal(r.du.why,'time');assert.equal((await picks(d3.id).get()).exists,false);
  // the World chat: any region's nation takes it up; a duellist yields
  const d4=await civic(e,{op:'rcPost',reg:'world',x:'A duel for the world',du:{}});
  await duel(far,d4.id,'join',null,'world');r=await duel(far,d4.id,'drop',null,'world');assert.equal(r.du.s,'done');assert.equal(r.du.w,'a');assert.equal(r.du.why,'yield');
  // an open duel nobody took up in time is off; a held line stops its duel
  const d5=await civic(far2,{op:'rcPost',du:{}}),f5=db.doc('rchat/frostmarch/chat/'+d5.id);await f5.update({'du.dl':Date.now()-1000});
  await rejects(duel(far,d5.id,'join',null,'frostmarch'),'rc_duel_shut');
  r=await duel(far2,d5.id,'tick',null,'frostmarch');assert.equal(r.du.s,'off');assert.equal(r.du.why,'late');assert.equal((await f5.get()).get('du').s,'off');
  const g=await player(true,false,reg),d6=await civic(g,{op:'rcPost',x:'Last one',du:{}});await duel(c,d6.id,'join');await duel(c,d6.id,'pick','g');
  const staff=await player(true,false,'frostmarch');await auth.setCustomUserClaims(staff.uid,{mod:true});
  await civic(staff,{op:'rcHold',reg,id:d6.id,why:'A look'});
  du=(await db.doc('rchat/'+reg+'/chat/'+d6.id).get()).get('du');assert.equal(du.s,'off');assert.equal(du.why,'held');assert.equal((await picks(d6.id).get()).exists,false);
  await rejects(duel(g,d6.id,'pick','e'),'rc_held');
});

test('World chat: every nation writes in it from its own region, the line carrying the author’s region, flag, rank, alliance and marks; paced on its own; mentions, answers and reactions cross regions; removal, reports and silences reach it',async()=>{
  const m=await player(true),f=await player(true,false,'frostmarch'),g=await player(),o=await player(true);
  const sleep=ms=>new Promise(res=>setTimeout(res,ms));
  // what readers in other regions cannot look up: the author's flag, alliance and Founding Supporter mark
  await record(m,{flag:{c:['#112233','#445566'],p:'h2'}});
  await db.doc('shop/'+m.uid).set({owns:{founder:true}});
  const aid='alw'+m.uid.slice(0,8);
  await db.doc('alliances/'+aid).set({name:'The Northern Accord',tg:'NA4',col:'#3366cc',mem:{[m.uid]:{r:'l'}}});
  await db.doc('allyOf/'+m.uid).set({a:aid});
  const a=await civic(m,{op:'rcPost',reg:'world',x:'Hello, every region!',rk:7,nm:'Forged',rg:'gilded',a:'forged',st:'admin'});
  assert.equal(a.reg,'world');
  const L=(await db.doc('rchat/world/chat/'+a.id).get()).data();
  assert.equal(L.a,m.uid);assert.equal(L.nm,m.uid);assert.equal(L.x,'Hello, every region!');assert.equal(L.st,undefined);
  assert.equal(L.rg,'meridian');assert.equal(L.rk,7);assert.equal(L.fd,true);
  assert.deepEqual(L.al,{n:'The Northern Accord',c:'#3366CC',t:'NA4'});assert.deepEqual(await lineFlag(L),{c:['#112233','#445566'],p:'h2'});
  assert.ok(L.exp.toMillis()>Date.now()+29*DAY);
  // from the Frostmarch, into the same chat: no marks it does not have, and a rank out of bounds is left out
  const b=await civic(f,{op:'rcPost',reg:'world',x:'Greetings from the north.',rk:500});
  const B=(await db.doc('rchat/world/chat/'+b.id).get()).data();
  assert.equal(B.rg,'frostmarch');assert.equal(B.rk,undefined);assert.equal(B.al,undefined);assert.equal(B.fd,undefined);
  // a guest writes there too, within its twenty lines an hour
  const gl=await civic(g,{op:'rcPost',reg:'world',x:'A guest waves.'});assert.equal(gl.guest,true);assert.equal(gl.left,19);
  // a world line every four seconds at most; the region chat is not held up by it, and the same words there are no repeat
  await sleep(1600);
  await assert.rejects(civic(m,{op:'rcPost',reg:'world',x:'Again so soon'}),e=>e.code==='rc_paced'&&/Slow down a little/.test(e.message));
  const r1=await civic(m,{op:'rcPost',x:'Hello, every region!'});assert.equal(r1.reg,'meridian');
  await sleep(2700);
  await rejects(civic(m,{op:'rcPost',reg:'world',x:'hello EVERY region'}),'rc_same');
  // answers and @mentions cross regions: f (the Frostmarch) answers m and names o (the Meridian Reach)
  await db.doc('pushSubs/'+o.uid).set({s:[{e:'https://push.example/world',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  const c=await civic(f,{op:'rcPost',reg:'world',re:a.id,mn:[o.uid,'npc-x'],x:`@${o.uid} come and see`});
  const C=(await db.doc('rchat/world/chat/'+c.id).get()).data();
  assert.deepEqual(C.r,{id:a.id,a:m.uid,nm:m.uid,x:'Hello, every region!'});assert.deepEqual(C.mn,{[o.uid]:o.uid});
  const told=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data());
  const to=await told(o.uid),tm=await told(m.uid);
  assert.equal(to.length,1);assert.equal(to[0].reg,'world');assert.equal(to[0].rc,c.id);assert.equal(to[0].rp,undefined);
  assert.equal(tm.length,1);assert.equal(tm[0].reg,'world');assert.equal(tm[0].rp,true);
  const out=(await db.collection('pushOutbox').where('to','==',o.uid).get()).docs.map(d=>d.data());
  assert.equal(out.length,1);assert.match(out[0].payload.title,/mentioned you in the world chat/);assert.equal(out[0].payload.url,'/#chat/world');
  // a line of the world chat answers only a line of the world chat
  await sleep(4100);
  await rejects(civic(f,{op:'rcPost',reg:'world',re:r1.id,x:'Which line?'}),'rc_gone');
  // reactions from any region, a guest's too; not in a chat that does not exist
  await civic(o,{op:'rcReact',reg:'world',id:b.id,k:'hear'});
  assert.deepEqual(await civic(g,{op:'rcReact',reg:'world',id:b.id,k:'bravo'}),{ok:true,k:'bravo'});
  assert.deepEqual((await db.doc('rchat/world/chat/'+b.id).get()).get('rv'),{[o.uid]:'hear',[g.uid]:'bravo'});
  await assert.rejects(civic(o,{op:'rcReact',reg:'atlantis',id:b.id,k:'hear'}),e=>e.status==='INVALID_ARGUMENT');
  const { rcForget } = await import('../functions/regionchat.js');
  assert.equal(await rcForget(db,g.uid,['meridian']),1,'a deleted account’s reactions in the world chat go too');
  // deleting: not another's line; one's own; staff anyone's, audited as the world chat's
  await assert.rejects(civic(o,{op:'rcDelete',reg:'world',id:a.id}),e=>e.status==='PERMISSION_DENIED');
  await civic(f,{op:'rcDelete',reg:'world',id:c.id});assert.equal((await db.doc('rchat/world/chat/'+c.id).get()).exists,false);
  await auth.setCustomUserClaims(o.uid,{mod:true});
  await civic(o,{op:'rcDelete',reg:'world',id:a.id});assert.equal((await db.doc('rchat/world/chat/'+a.id).get()).exists,false);
  const au=(await db.collection('adminAudit').where('line','==',a.id).get()).docs[0];
  assert.equal(au.get('action'),'chat_delete');assert.equal(au.get('reg'),'world');assert.equal(au.get('reason'),'Removed from the world chat');
  // the Reports queue removes a world line (rc:world:<line>)
  const admin=await player(true);await auth.setCustomUserClaims(admin.uid,{admin:true});
  const console2=await sign('signInWithCustomToken',{token:await auth.createCustomToken(admin.uid,{admin:true})});
  await call(console2,'adminConsole',{op:'moderate',action:'delete_post',target:'rc:world:'+gl.id,reg:'meridian',reason:'Spam or advertising'});
  assert.equal((await db.doc('rchat/world/chat/'+gl.id).get()).exists,false);
  // the team writes there; a silence holds there and may take the player's world lines of the last day
  const t=await civic(admin,{op:'rcPost',team:true,reg:'world',x:'Welcome, all of you.'});
  const T=(await db.doc('rchat/world/chat/'+t.id).get()).data();assert.equal(T.tm,true);assert.equal(T.nm,'Edictum team');assert.equal(T.rg,undefined);
  const s=await civic(o,{op:'rcMute',uid:f.uid,hours:1,why:'Shouting',reg:'world',wipe:true});assert.equal(s.removed,1);
  assert.equal((await db.doc('rchat/world/chat/'+b.id).get()).exists,false);
  await assert.rejects(civic(f,{op:'rcPost',reg:'world',x:'Let me speak'}),e=>e.code==='rc_silenced'&&/silenced in the chats/.test(e.message));
  // a nation with no region to speak from is refused
  const lost=await player(true);await db.doc('nations/'+lost.uid).update({reg:'atlantis',j:JSON.stringify({reg:'atlantis',name:lost.uid,pop:10,s:{civil:50,econ:50,pol:50}})});
  await rejects(civic(lost,{op:'rcPost',reg:'world',x:'Hello?'}),'rc_region');
});

test('French chat: a second chat every region shares, its lines marked as the world chat’s; paced on its own; mentions cross regions and push to #chat/fr unless the player turned the Français tab off; removal, reports, silences and forgetting reach it',async()=>{
  const m=await player(true),f=await player(true,false,'frostmarch'),o=await player(true),q=await player(true);
  const sleep=ms=>new Promise(res=>setTimeout(res,ms));
  const a=await civic(m,{op:'rcPost',reg:'fr',x:'Bonjour à toutes les régions !',rk:3});
  assert.equal(a.reg,'fr');
  const L=(await db.doc('rchat/fr/chat/'+a.id).get()).data();
  assert.equal(L.a,m.uid);assert.equal(L.x,'Bonjour à toutes les régions !');assert.equal(L.rg,'meridian');assert.equal(L.rk,3);assert.ok(L.exp.toMillis()>Date.now()+29*DAY);
  assert.equal((await db.doc('rchat/world/chat/'+a.id).get()).exists,false,'not in the world chat');
  // paced on its own: the world chat takes the same words at once, the French chat holds a second line for four seconds
  await sleep(1600);
  assert.equal((await civic(m,{op:'rcPost',reg:'world',x:'Bonjour à toutes les régions !'})).reg,'world');
  await sleep(1600);
  await assert.rejects(civic(m,{op:'rcPost',reg:'fr',x:'Encore ?'}),e=>e.code==='rc_paced');
  await sleep(1000);
  await rejects(civic(m,{op:'rcPost',reg:'fr',x:'bonjour à toutes les RÉGIONS'}),'rc_same');
  const pace=(await db.doc('rcPace/'+m.uid).get()).data();assert.equal(pace.f,L.t);assert.ok(pace.fh&&pace.w&&pace.wh);
  // from the Frostmarch: an answer that names a nation of the Meridian Reach, told in its bell and by a push to #chat/fr
  await db.doc('pushSubs/'+o.uid).set({s:[{e:'https://push.example/fr',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  const c=await civic(f,{op:'rcPost',reg:'fr',re:a.id,mn:[o.uid],x:`@${o.uid} viens voir`});
  const C=(await db.doc('rchat/fr/chat/'+c.id).get()).data();
  assert.equal(C.rg,'frostmarch');assert.equal(C.r.id,a.id);assert.deepEqual(C.mn,{[o.uid]:o.uid});
  const told=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data());
  const to=await told(o.uid);assert.equal(to.length,1);assert.equal(to[0].reg,'fr');assert.equal(to[0].rc,c.id);
  assert.equal((await told(m.uid))[0].reg,'fr');
  const out=(await db.collection('pushOutbox').where('to','==',o.uid).get()).docs.map(d=>d.data());
  assert.equal(out.length,1);assert.match(out[0].payload.title,/mentioned you in the French chat/);assert.equal(out[0].payload.url,'/#chat/fr');
  // a player who turned the Français tab off (dmx.rf 0) is still told in the bell, but gets no push
  await db.doc('nationp/'+q.uid).set({j:JSON.stringify({dmx:{rf:0}})});
  await db.doc('pushSubs/'+q.uid).set({s:[{e:'https://push.example/fr-off',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  await sleep(4100);
  await civic(f,{op:'rcPost',reg:'fr',mn:[q.uid],x:`@${q.uid} salut`});
  assert.equal((await told(q.uid)).length,1);
  assert.equal((await db.collection('pushOutbox').where('to','==',q.uid).get()).size,0);
  // a line of the French chat answers only a line of the French chat
  await sleep(4100);
  const w=(await db.collection('rchat/world/chat').where('a','==',m.uid).get()).docs[0];
  await rejects(civic(f,{op:'rcPost',reg:'fr',re:w.id,x:'Quelle ligne ?'}),'rc_gone');
  // reactions from any region; a deleted account's go too
  await civic(o,{op:'rcReact',reg:'fr',id:c.id,k:'bravo'});
  assert.deepEqual((await db.doc('rchat/fr/chat/'+c.id).get()).get('rv'),{[o.uid]:'bravo'});
  const { rcForget } = await import('../functions/regionchat.js');
  assert.equal(await rcForget(db,o.uid,['meridian']),1);
  // deleting: staff anyone's, audited as the French chat's
  await auth.setCustomUserClaims(o.uid,{mod:true});
  await civic(o,{op:'rcDelete',reg:'fr',id:c.id});assert.equal((await db.doc('rchat/fr/chat/'+c.id).get()).exists,false);
  const au=(await db.collection('adminAudit').where('line','==',c.id).get()).docs[0];
  assert.equal(au.get('reg'),'fr');assert.equal(au.get('reason'),'Removed from the French chat');
  // the Reports queue removes a French line (rc:fr:<line>)
  const admin=await player(true);await auth.setCustomUserClaims(admin.uid,{admin:true});
  const console2=await sign('signInWithCustomToken',{token:await auth.createCustomToken(admin.uid,{admin:true})});
  await call(console2,'adminConsole',{op:'moderate',action:'delete_post',target:'rc:fr:'+a.id,reg:'meridian',reason:'Spam or advertising'});
  assert.equal((await db.doc('rchat/fr/chat/'+a.id).get()).exists,false);
  // the team writes there; a silence may take the player's French lines of the last day
  const t=await civic(admin,{op:'rcPost',team:true,reg:'fr',x:'Bienvenue à toutes et à tous.'});
  assert.equal((await db.doc('rchat/fr/chat/'+t.id).get()).get('tm'),true);
  const s=await civic(o,{op:'rcMute',uid:f.uid,hours:1,why:'Cris',reg:'fr',wipe:true});assert.equal(s.removed,1);
  await assert.rejects(civic(f,{op:'rcPost',reg:'fr',x:'Laissez-moi parler'}),e=>e.code==='rc_silenced'&&/silenced in the chats/.test(e.message));
  // no other name is a chat
  await assert.rejects(civic(m,{op:'rcReact',reg:'de',id:t.id,k:'hear'}),e=>e.status==='INVALID_ARGUMENT');
});

test('Spanish chat (19 Dec 2026): the French chat’s twin, paced on its own; mentions push to #chat/es unless the Español tab is off (dmx.rs 0); help questions, removal and the Reports queue reach it',async()=>{
  const m=await player(true),f=await player(true,false,'frostmarch'),o=await player(true),q=await player(true);
  const sleep=ms=>new Promise(res=>setTimeout(res,ms));
  const a=await civic(m,{op:'rcPost',reg:'es',x:'¡Hola a todas las regiones!',rk:2});
  assert.equal(a.reg,'es');
  const L=(await db.doc('rchat/es/chat/'+a.id).get()).data();
  assert.equal(L.a,m.uid);assert.equal(L.rg,'meridian');assert.equal(L.rk,2);
  assert.equal((await db.doc('rchat/fr/chat/'+a.id).get()).exists,false,'not in the French chat');
  // paced on its own: the French chat takes a line at once, the Spanish chat holds a second for four seconds
  await sleep(1600);
  assert.equal((await civic(m,{op:'rcPost',reg:'fr',x:'Bonjour !'})).reg,'fr');
  await sleep(1600);
  await assert.rejects(civic(m,{op:'rcPost',reg:'es',x:'¿Otra vez?'}),e=>e.code==='rc_paced');
  const pace=(await db.doc('rcPace/'+m.uid).get()).data();assert.equal(pace.s,L.t);assert.ok(pace.sh&&pace.f);
  // from the Frostmarch: a mention told in the bell and by a push to #chat/es
  await db.doc('pushSubs/'+o.uid).set({s:[{e:'https://push.example/es',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  const c=await civic(f,{op:'rcPost',reg:'es',re:a.id,mn:[o.uid],x:`@${o.uid} ven a ver`});
  const told=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data());
  const to=await told(o.uid);assert.equal(to.length,1);assert.equal(to[0].reg,'es');assert.equal(to[0].rc,c.id);
  const out=(await db.collection('pushOutbox').where('to','==',o.uid).get()).docs.map(d=>d.data());
  assert.equal(out.length,1);assert.match(out[0].payload.title,/mentioned you in the Spanish chat/);assert.equal(out[0].payload.url,'/#chat/es');
  // a player who turned the Español tab off is told in the bell, but gets no push; turning the French tab off changes nothing here
  await db.doc('nationp/'+q.uid).set({j:JSON.stringify({dmx:{rs:0,rf:1}})});
  await db.doc('pushSubs/'+q.uid).set({s:[{e:'https://push.example/es-off',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  await sleep(4100);
  await civic(f,{op:'rcPost',reg:'es',mn:[q.uid],x:`@${q.uid} hola`});
  assert.equal((await told(q.uid)).length,1);
  assert.equal((await db.collection('pushOutbox').where('to','==',q.uid).get()).size,0);
  // a line asking for help in Spanish is a help question for the Mentor Desk
  await sleep(4100);
  const h=await civic(o,{op:'rcPost',reg:'es',x:'¿Alguien me puede ayudar con el hierro?'});
  assert.equal(h.hq,true);assert.equal((await db.doc('rchat/es/chat/'+h.id).get()).get('hq'),true);
  // deleting: staff anyone's, audited as the Spanish chat's
  await auth.setCustomUserClaims(o.uid,{mod:true});
  await civic(o,{op:'rcDelete',reg:'es',id:c.id});assert.equal((await db.doc('rchat/es/chat/'+c.id).get()).exists,false);
  const au=(await db.collection('adminAudit').where('line','==',c.id).get()).docs[0];
  assert.equal(au.get('reg'),'es');assert.equal(au.get('reason'),'Removed from the Spanish chat');
  // the Reports queue removes a Spanish line (rc:es:<line>)
  const admin=await player(true);await auth.setCustomUserClaims(admin.uid,{admin:true});
  const console2=await sign('signInWithCustomToken',{token:await auth.createCustomToken(admin.uid,{admin:true})});
  await call(console2,'adminConsole',{op:'moderate',action:'delete_post',target:'rc:es:'+a.id,reg:'meridian',reason:'Spam or advertising'});
  assert.equal((await db.doc('rchat/es/chat/'+a.id).get()).exists,false);
  // the team writes there
  const t=await civic(admin,{op:'rcPost',team:true,reg:'es',x:'Bienvenidos.'});
  assert.equal((await db.doc('rchat/es/chat/'+t.id).get()).get('tm'),true);
});

test('Par Pari chat (20 Dec 2026): every player’s, paced on its own (pp, pph); mentions push to #chat/pp unless the tab is off (dmx.pp 0); a result line takes reactions and answers, quoted as Par Pari and told to no one; removal and the Reports queue reach it',async()=>{
  const m=await player(true),f=await player(true,false,'frostmarch'),o=await player(true),q=await player(true);
  const sleep=ms=>new Promise(res=>setTimeout(res,ms));
  const a=await civic(m,{op:'rcPost',reg:'pp',x:'Good luck this week, everyone!',rk:2});
  assert.equal(a.reg,'pp');
  const L=(await db.doc('rchat/pp/chat/'+a.id).get()).data();
  assert.equal(L.a,m.uid);assert.equal(L.rg,'meridian');assert.equal(L.rk,2);
  assert.equal((await db.doc('rchat/world/chat/'+a.id).get()).exists,false,'not in the world chat');
  // paced on its own: the world chat takes a line at once, the Par Pari chat holds a second for four seconds
  await sleep(1600);
  assert.equal((await civic(m,{op:'rcPost',reg:'world',x:'Hello world'})).reg,'world');
  await sleep(1600);
  await assert.rejects(civic(m,{op:'rcPost',reg:'pp',x:'Again?'}),e=>e.code==='rc_paced');
  const pace=(await db.doc('rcPace/'+m.uid).get()).data();assert.equal(pace.pp,L.t);assert.ok(pace.pph&&pace.w);
  // from the Frostmarch: a mention told in the bell and by a push to #chat/pp
  await db.doc('pushSubs/'+o.uid).set({s:[{e:'https://push.example/pp',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  const c=await civic(f,{op:'rcPost',reg:'pp',re:a.id,mn:[o.uid],x:`@${o.uid} come and see`});
  const told=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data());
  const to=await told(o.uid);assert.equal(to.length,1);assert.equal(to[0].reg,'pp');assert.equal(to[0].rc,c.id);
  const out=(await db.collection('pushOutbox').where('to','==',o.uid).get()).docs.map(d=>d.data());
  assert.equal(out.length,1);assert.match(out[0].payload.title,/mentioned you in the Par Pari chat/);assert.equal(out[0].payload.url,'/#chat/pp');
  // a player who turned the Par Pari tab off is told in the bell, but gets no push; the world tab's choice changes nothing here
  await db.doc('nationp/'+q.uid).set({j:JSON.stringify({dmx:{pp:0,rw:1}})});
  await db.doc('pushSubs/'+q.uid).set({s:[{e:'https://push.example/pp-off',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  await sleep(4100);
  await civic(f,{op:'rcPost',reg:'pp',mn:[q.uid],x:`@${q.uid} hi`});
  assert.equal((await told(q.uid)).length,1);
  assert.equal((await db.collection('pushOutbox').where('to','==',q.uid).get()).size,0);
  // a result, as functions/parpari.js writes it (docs/par-pari.md › The result line): reacted to and answered like any line
  const rid='pp'+'A1b2C3d4E5f6G7h8I9'.slice(0,18);
  await db.doc('rchat/pp/chat/'+rid).set({a:'parpari',nm:'Par Pari',x:'Valoria (Mistral Sea) beat Svoboda (Frostmarch) 3–2 in Par Pari.',t:Date.now(),exp:new Date(Date.now()+86400000),st:'admin',tm:true,sys:'pp',
    m:'A1b2C3d4E5f6G7h8I9J0',w:1,A:{u:m.uid,nm:'Valoria',rg:'meridian',g:0,gn:'Paper II',d:24},B:{u:f.uid,nm:'Svoboda',rg:'frostmarch',g:0,gn:'Paper III',d:-18},
    c:[{c:'wealth+',w:'a'},{c:'civil-',w:'b'},{c:'pol+',w:'a'},{c:'health+',w:''},{c:'edu+',w:'a'}],sc:[3,2],win:'a'});
  assert.equal((await civic(o,{op:'rcReact',reg:'pp',id:rid,k:'hear'})).k,'hear');
  assert.equal((await db.doc('rchat/pp/chat/'+rid).get()).get('rv')[o.uid],'hear');
  await sleep(4100);
  const ans=await civic(o,{op:'rcPost',reg:'pp',re:rid,x:'Well played, Valoria!'});
  const A=(await db.doc('rchat/pp/chat/'+ans.id).get()).data();
  assert.equal(A.r.id,rid);assert.equal(A.r.nm,'Par Pari','quoted as Par Pari, not the Edictum team');assert.equal(A.r.pp,true);assert.equal(A.r.tm,undefined);
  assert.equal((await told('parpari')).length,0,'an answer to a result tells no one');
  // deleting: staff anyone's, audited as the Par Pari chat's
  await auth.setCustomUserClaims(o.uid,{mod:true});
  await civic(o,{op:'rcDelete',reg:'pp',id:c.id});assert.equal((await db.doc('rchat/pp/chat/'+c.id).get()).exists,false);
  const au=(await db.collection('adminAudit').where('line','==',c.id).get()).docs[0];
  assert.equal(au.get('reg'),'pp');assert.equal(au.get('reason'),'Removed from the Par Pari chat');
  await civic(o,{op:'rcDelete',reg:'pp',id:rid});assert.equal((await db.doc('rchat/pp/chat/'+rid).get()).exists,false,'staff remove a result');
  // the Reports queue removes a Par Pari line (rc:pp:<line>)
  const admin=await player(true);await auth.setCustomUserClaims(admin.uid,{admin:true});
  const console2=await sign('signInWithCustomToken',{token:await auth.createCustomToken(admin.uid,{admin:true})});
  await call(console2,'adminConsole',{op:'moderate',action:'delete_post',target:'rc:pp:'+a.id,reg:'meridian',reason:'Spam or advertising'});
  assert.equal((await db.doc('rchat/pp/chat/'+a.id).get()).exists,false);
});

test('Ambassadors’ chat: only ambassadors and staff write and react there; marked and paced as a shared chat; a mention names only ambassadors and staff and pushes to #chat/amb; stood down, refused at once; removal reaches it',async()=>{
  const amb=await player(true),amb2=await player(true,false,'frostmarch'),mod=await player(true),r=await player(true);
  const sleep=ms=>new Promise(res=>setTimeout(res,ms));
  await auth.setCustomUserClaims(amb.uid,{amb:true});await auth.setCustomUserClaims(amb2.uid,{amb:true});await auth.setCustomUserClaims(mod.uid,{mod:true});
  await db.doc('ambassadors/'+amb.uid).set({t:1});await db.doc('ambassadors/'+amb2.uid).set({t:1});await db.doc('staff/'+mod.uid).set({t:1,m:true});
  // a player neither writes nor reacts there
  await assert.rejects(civic(r,{op:'rcPost',reg:'amb',x:'Let me in'}),e=>e.status==='PERMISSION_DENIED'&&/ambassadors’ chat/.test(e.message));
  const a=await civic(amb,{op:'rcPost',reg:'amb',x:'Hello, fellow ambassadors.',rk:2});
  assert.equal(a.reg,'amb');
  const L=(await db.doc('rchat/amb/chat/'+a.id).get()).data();
  assert.equal(L.a,amb.uid);assert.equal(L.x,'Hello, fellow ambassadors.');assert.equal(L.rg,'meridian');assert.equal(L.rk,2);assert.ok(L.exp.toMillis()>Date.now()+29*DAY);
  assert.equal((await db.doc('rchat/world/chat/'+a.id).get()).exists,false,'not in the world chat');
  await assert.rejects(civic(r,{op:'rcReact',reg:'amb',id:a.id,k:'hear'}),e=>e.status==='PERMISSION_DENIED');
  // paced on its own
  const pace=(await db.doc('rcPace/'+amb.uid).get()).data();assert.equal(pace.b,L.t);assert.ok(pace.bh);assert.equal(pace.w,undefined);
  await sleep(1600);
  assert.equal((await civic(amb,{op:'rcPost',reg:'world',x:'Hello, fellow ambassadors.'})).reg,'world','the world chat takes the same words');
  // from another region: an answer that names a moderator and a player; the moderator is told, by a push to #chat/amb too,
  // the player (who cannot read it) is not, and their name stays plain words
  await db.doc('pushSubs/'+mod.uid).set({s:[{e:'https://push.example/amb',k:{p256dh:'p',auth:'a'},at:Date.now()}]});
  const c=await civic(amb2,{op:'rcPost',reg:'amb',re:a.id,mn:[mod.uid,r.uid],x:`@${mod.uid} could you look at @${r.uid}?`});
  const C=(await db.doc('rchat/amb/chat/'+c.id).get()).data();
  assert.equal(C.rg,'frostmarch');assert.equal(C.r.id,a.id);assert.deepEqual(C.mn,{[mod.uid]:mod.uid});
  const told=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data());
  const tm=await told(mod.uid);assert.equal(tm.length,1);assert.equal(tm[0].reg,'amb');assert.equal(tm[0].rc,c.id);
  assert.equal((await told(r.uid)).length,0,'a player cannot read the line, so is not told');
  assert.equal((await told(amb.uid))[0].reg,'amb','the ambassador answered is told');
  const out=(await db.collection('pushOutbox').where('to','==',mod.uid).get()).docs.map(d=>d.data());
  assert.equal(out.length,1);assert.match(out[0].payload.title,/mentioned you in the ambassadors’ chat/);assert.equal(out[0].payload.url,'/#chat/amb');
  // staff write and react there; the team too
  await civic(mod,{op:'rcReact',reg:'amb',id:c.id,k:'thanks'});
  assert.deepEqual((await db.doc('rchat/amb/chat/'+c.id).get()).get('rv'),{[mod.uid]:'thanks'});
  const ml=await civic(mod,{op:'rcPost',reg:'amb',x:'On it.'});assert.equal((await db.doc('rchat/amb/chat/'+ml.id).get()).get('st'),'mod');
  const admin=await player(true);await auth.setCustomUserClaims(admin.uid,{admin:true});
  const t=await civic(admin,{op:'rcPost',team:true,reg:'amb',x:'Thank you all for helping.'});
  assert.equal((await db.doc('rchat/amb/chat/'+t.id).get()).get('tm'),true);
  // stood down (the claim gone), the next line is refused at once
  await auth.setCustomUserClaims(amb2.uid,{});
  await sleep(4100);
  await assert.rejects(civic(amb2,{op:'rcPost',reg:'amb',x:'Still here?'}),e=>e.status==='PERMISSION_DENIED');
  await assert.rejects(civic(amb2,{op:'rcReact',reg:'amb',id:a.id,k:'hear'}),e=>e.status==='PERMISSION_DENIED');
  // removing: staff anyone's, audited as the ambassadors' chat's; the Reports queue removes a line (rc:amb:<line>)
  await civic(mod,{op:'rcDelete',reg:'amb',id:c.id});assert.equal((await db.doc('rchat/amb/chat/'+c.id).get()).exists,false);
  const au=(await db.collection('adminAudit').where('line','==',c.id).get()).docs[0];
  assert.equal(au.get('reg'),'amb');assert.equal(au.get('reason'),'Removed from the ambassadors’ chat');
  const console2=await sign('signInWithCustomToken',{token:await auth.createCustomToken(admin.uid,{admin:true})});
  await call(console2,'adminConsole',{op:'moderate',action:'delete_post',target:'rc:amb:'+a.id,reg:'meridian',reason:'Spam or advertising'});
  assert.equal((await db.doc('rchat/amb/chat/'+a.id).get()).exists,false);
});

test('A commendation or a condemnation names one nation of the region, checked at the backend',async()=>{
  const reg='jadeterraces', a=await player(true,true,reg), b=await player(true,true,reg), c=await player(true,true,reg);
  const x=JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json',import.meta.url),'utf8')).regions.find(r=>r.id===reg).npcs[0];
  const named={op:'propose',title:'Laurels for a neighbour',body:'For keeping the peace and lending us its snowploughs.',category:'commend',strength:1};
  await rejects(civic(a,named),'invalid_target');
  await rejects(civic(a,{...named,target:a.uid}),'invalid_target');
  await rejects(civic(a,{...named,target:'nobody-here'}),'invalid_target');
  await rejects(civic(a,{...named,category:'condemn',target:b.uid}),'invalid_target');
  const out=await civic(a,{...named,target:b.uid});
  assert.equal(out.own.p.c,'commend');assert.equal(out.own.p.tg,b.uid);assert.equal(out.own.p.tn,b.uid);assert.equal(out.own.p.g,0,'always mild');
  const kept=(await db.doc(`assemblyRegions/${reg}/proposals/${a.uid}~${Math.round(out.own.p.t).toString(36)}`).get());assert.equal(kept.get('tg'),b.uid);
  const cx=await civic(c,{...named,title:'A Censure',category:'condemn',target:x.id});assert.equal(cx.own.p.tg,x.id);assert.equal(cx.own.p.tn,x.name);
  /* sanctions (1 December 2026): the same rules as a condemnation, a new player spared its first fortnight */
  const d=await player(true,true,reg);
  await assert.rejects(civic(d,{...named,title:'Sanctions',category:'sanction',target:b.uid}),e=>e.code==='invalid_target'&&/first fortnight/.test(e.message));
  const sx=await civic(d,{...named,title:'Sanctions',category:'sanction',target:x.id});assert.equal(sx.own.p.c,'sanction');assert.equal(sx.own.p.tg,x.id);
  /* a nation already wearing the laurel cannot be commended again until it runs out */
  const st=await civic(b,{op:'state'});
  await db.doc(`assemblyRegions/${reg}/cycles/${st.c-1}`).set({c:st.c-1,k:'test~laurel',ti:'Earlier laurels',tx:'',cat:'commend',g:0,by:x.id,bn:x.name,w:'n',lt:1,y:2,n:0,ok:1,f:Date.now(),r:reg,tg:a.uid,tn:a.uid});
  await db.doc('assemblyRegions/'+reg).set({at:Date.now()},{merge:true});
  await assert.rejects(civic(b,{...named,target:a.uid}),e=>e.code==='invalid_target'&&/laurel/.test(e.message));
  const seen=await civic(b,{op:'state'});assert.ok(seen.locks.some(L=>L.k==='test~laurel'&&L.tg===a.uid),'every player of the region receives the mark with the counts');
});

/* ── the National Research Programme (functions/research-rules.js, docs/research.md) ── */
const rsB64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const rsBits = (...ix) => { const b = new Uint8Array(45); for (const i of ix) b[i >> 3] |= 1 << (i & 7); let s = ''; for (let q = 0; q < 15; q++) { const v = (b[q * 3] << 16) | (b[q * 3 + 1] << 8) | b[q * 3 + 2]; s += rsB64[(v >> 18) & 63] + rsB64[(v >> 12) & 63] + rsB64[(v >> 6) & 63] + rsB64[v & 63]; } return s; };
/* a player's saved record with an open laboratory, founded long ago */
async function rsPlayer(linked, nrp, extra = {}) {
  const p = await player(linked, true), s = await db.doc('nations/' + p.uid).get(), n = JSON.parse(s.get('j')), now = Date.now();
  Object.assign(n, { founded: now - 30 * DAY, s: { sci: 50, civil: 50, econ: 50, pol: 50 }, nrp: { v: 1, a: now - 9 * DAY, i: now - 8 * DAY, ra: now - 60000, re: 100, rs: 0, l: 0, st: 5, k: rsBits(), q: [], ap: [], gr: 'f', ...nrp }, ...extra });
  await s.ref.update({ j: JSON.stringify(n) });
  return { p, n };
}
const rsSave = (p, n) => civic(p, { op: 'authorizeSave', record: { reg: 'meridian', name: n.name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), j: JSON.stringify(n) }, rev: 1 });

test('Research is held to the server’s clock on every save: credits no faster than the record allows, research paid for and never lost',async()=>{
  const { p, n } = await rsPlayer(false, {});
  /* honest: three of tier I, paid */
  let r = await rsSave(p, { ...n, nrp: { ...n.nrp, k: rsBits(1, 2, 3), rs: 9, re: 100, ra: Date.now() } });
  assert.equal(r.rs.ok, true);assert.equal(JSON.parse(r.j).nrp.k, rsBits(1, 2, 3));
  /* a device a year ahead claiming a year of credits: held to the server's minute */
  r = await rsSave(p, { ...n, nrp: { ...n.nrp, re: 100 + 365 * 20, ra: Date.now() + 365 * DAY } });
  assert.equal(r.rs.ok, false);const kept = JSON.parse(r.j).nrp;assert.ok(kept.re < 101 && kept.ra <= Date.now() + 130000, JSON.stringify(kept));
  /* unpaid research: taken back */
  r = await rsSave(p, { ...n, nrp: { ...n.nrp, k: rsBits(1, 2, 3, 4) } });
  assert.equal(r.rs.ok, false);assert.equal(JSON.parse(r.j).nrp.k, rsBits());
  /* a save without the research it had keeps it */
  await db.doc('nations/' + p.uid).update({ j: JSON.stringify({ ...n, nrp: { ...n.nrp, k: rsBits(1), rs: 2 } }) });
  const none = { ...n };delete none.nrp;
  r = await rsSave(p, none);
  assert.equal(JSON.parse(r.j).nrp.k, rsBits(1));
});

test('An alliance research project: begun from the treasury by an officer, members give pledged credits once each, up to a cap, and it completes',async()=>{
  const a = await rsPlayer(true, { re: 1000 }), b = await rsPlayer(true, { re: 1000 }), aid = (await civic(a.p, { op: 'alFound', name: 'Accord ' + crypto.randomUUID().slice(0, 6), ty: 'research', acc: 'open' })).aid;
  assert.equal((await civic(b.p, { op: 'alRequest', aid })).joined, true);
  await assert.rejects(civic(b.p, { op: 'alRsStart', aid, k: 'p' }));
  await rejects(civic(a.p, { op: 'alRsStart', aid, k: 'p' }), 'al_treasury');
  await db.doc('alliances/' + aid).update({ tr: { goods: 500, oil: 500, iron: 500, food: 0, timber: 0 } });
  await rejects(civic(a.p, { op: 'alRsStart', aid, k: 'g' }), 'al_rs_level');
  assert.equal((await civic(a.p, { op: 'alRsStart', aid, k: 'p' })).need, 360);
  await rejects(civic(a.p, { op: 'alRsStart', aid, k: 'p' }), 'al_rs_on');
  let A = await allianceOf(aid);assert.equal(A.tr.goods, 350);assert.equal(A.rp.need, 360);
  /* b pledges 200 in its saved record: credited once */
  const t = Date.now();
  await db.doc('nations/' + b.p.uid).update({ j: JSON.stringify({ ...b.n, nrp: { ...b.n.nrp, rs: 200, ap: [{ t, a: aid, q: 200 }] } }) });
  assert.equal((await civic(b.p, { op: 'alRsGive', aid })).credited, 200);
  assert.equal((await civic(b.p, { op: 'alRsGive', aid })).credited, 0, 'the same pledge counts once');
  /* a's pledge of 400: the project takes only the 160 it still needs (and never more than 300 from one member) */
  await db.doc('nations/' + a.p.uid).update({ j: JSON.stringify({ ...a.n, nrp: { ...a.n.nrp, rs: 400, ap: [{ t: t + 1, a: aid, q: 400 }] } }) });
  const done = await civic(a.p, { op: 'alRsGive', aid });
  assert.equal(done.credited, 160);assert.equal(done.done, true);
  A = await allianceOf(aid);assert.ok(A.rp.done > 0 && A.rp.end > Date.now() + 29 * DAY);assert.equal(A.rp.c[b.p.uid], 200);assert.equal(A.rp.c[a.p.uid], 160);
});

test('Technology licences: to a research partner only, once per technology, a week’s limit, accepted or declined by the licensee',async()=>{
  const a = await rsPlayer(true, { k: rsBits(1, 2, 3, 4, 0) }), b = await rsPlayer(true, { k: rsBits(1) }), c = await rsPlayer(true, {});
  const tid = 'research_' + [a.p.uid, b.p.uid].sort().join('_');
  await rejects(civic(a.p, { op: 'trLic', to: b.p.uid, i: 2 }), 'lic_pact');
  await civic(a.p, { op: 'trOffer', id: b.p.uid, k: 'research' });await civic(b.p, { op: 'trAnswer', tid, yes: true });
  await rejects(civic(a.p, { op: 'trLic', to: b.p.uid, i: 1 }), 'lic_known');
  await rejects(civic(a.p, { op: 'trLic', to: b.p.uid, i: 7 }), 'lic_unknown');
  await rejects(civic(a.p, { op: 'trLic', to: c.p.uid, i: 2 }), 'lic_pact');
  const { lid } = await civic(a.p, { op: 'trLic', to: b.p.uid, i: 2 });
  assert.equal(lid, b.p.uid + '_2');
  await rejects(civic(a.p, { op: 'trLic', to: b.p.uid, i: 2 }), 'lic_once');
  await rejects(civic(a.p, { op: 'trLicAns', lid, yes: true }), 'lic_missing');
  const ok = await civic(b.p, { op: 'trLicAns', lid, yes: true });
  assert.equal(ok.st, 'active');assert.ok(ok.fee.goods > 0);
  const L = (await db.doc('rsLic/' + lid).get()).data();assert.equal(L.st, 'active');assert.ok(L.u > Date.now() + 29 * DAY);assert.deepEqual(L.p, [a.p.uid, b.p.uid]);
  await rejects(civic(a.p, { op: 'trLic', to: b.p.uid, i: 2 }), 'lic_once');
  await civic(a.p, { op: 'trLic', to: b.p.uid, i: 3 });await civic(a.p, { op: 'trLic', to: b.p.uid, i: 4 });
  await rejects(civic(a.p, { op: 'trLic', to: b.p.uid, i: 0 }), 'lic_week');
  assert.equal((await civic(b.p, { op: 'trLicAns', lid: b.p.uid + '_3', yes: false })).st, 'declined');
});

test('The region notes its Delegates one after another (dh), the first as already under way, and every view carries the list',async()=>{
  const a=await player(true,true,'saffron'),b=await player(true,true,'saffron');
  const s=await civic(b,{op:'endorse',target:a.uid,on:true}),root=await db.doc('assemblyRegions/saffron').get(),dh=root.get('dh')||[];
  assert.equal((dh.at(-1)||{u:''}).u,s.D?.id||'','the chair as the action left it');
  if(dh.length)assert.equal(dh[0].f,1,'the first entry: a chair whose start the list does not know');
  assert.deepEqual(s.dh,dh,'the action’s answer carries the list');
  const view=await civic(a,{op:'state'});assert.deepEqual(view.dh,dh,'and so does a view');
  assert.ok((await db.doc('assemblyRegions/saffron').get()).updateTime.isEqual(root.updateTime),'a view of an unchanged chair writes nothing');
  // the chair changes: noted once, with the time
  const before=dh.length,was=s.D?.id||'';await civic(b,{op:'endorse',target:a.uid,on:false});
  const after=(await db.doc('assemblyRegions/saffron').get()).get('dh')||[],now=(await civic(a,{op:'state'})).D?.id||'';
  if(now!==was){assert.equal(after.length,before+1);assert.equal(after.at(-1).u,now);assert.ok(!after.at(-1).f);}
  else assert.equal(after.length,before);
});

/* ── alliance roles (4 December 2026): offices, the Second, grants, requests, pins, the war planner, the reserve and mergers ── */
const al8 = () => crypto.randomUUID().slice(0, 8);
const aged = (aid, ...ps) => db.doc('alliances/' + aid).update(Object.fromEntries(ps.map(p => ['mem.' + p.uid + '.t', Date.now() - 4 * DAY])));

test('Alliance roles: offices by type with their seats, the Second for a leader away, and grants from the treasury as sealed caches', async () => {
  const f = await player(true, true), b = await player(true, true), c = await player(true, true), d = await player(true, true), e = await player(true, true);
  const { aid } = await civic(f, { op: 'alFound', name: 'Roles ' + al8(), ty: 'trade', acc: 'open' });
  for (const p of [b, c, d, e]) await civic(p, { op: 'alRequest', aid });
  /* no officer is made any more: an office, one seat each at the first level */
  await rejects(civic(f, { op: 'alRole', aid, id: b.uid, r: 'o' }), 'al_office');
  await civic(f, { op: 'alRole', aid, id: b.uid, r: 'p' });
  await civic(f, { op: 'alRole', aid, id: c.uid, r: 's' });
  await rejects(civic(f, { op: 'alRole', aid, id: d.uid, r: 's' }), 'al_office_full');
  await rejects(civic(f, { op: 'alRole', aid, id: d.uid, r: 'p' }), 'al_office_full');
  await assert.rejects(civic(b, { op: 'alRole', aid, id: d.uid, r: 'g' }), e => e.status === 'PERMISSION_DENIED');
  let A = await allianceOf(aid); assert.equal(A.mem[b.uid].r, 'p'); assert.equal(A.mem[c.uid].r, 's'); assert.equal(A.mem[d.uid].r, undefined);
  assert.ok(A.log.some(x => x.k === 'role' && x.a === b.uid && x.x === 'p'));
  /* the leader names the offices; a refusal names them too */
  await civic(f, { op: 'alEdit', aid, ot: { p: 'Keeper of Coin' } });
  for (const ot of [{ p: 'A' }, { z: 'Warden' }, { p: '<b>Coin</b>' }]) await assert.rejects(civic(f, { op: 'alEdit', aid, ot }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(ot));
  assert.equal((await allianceOf(aid)).ot.p, 'Keeper of Coin');
  await assert.rejects(civic(d, { op: 'alGrant', aid, to: e.uid, r: { food: 10 } }), e => e.status === 'PERMISSION_DENIED' && /Keeper of Coin/.test(e.message));
  /* the Second acts only for a leader away three days, and never proposes a new type */
  await assert.rejects(civic(c, { op: 'alEdit', aid, mo: 'Held for the Steward' }), e => e.status === 'PERMISSION_DENIED' && /Deputy Steward/.test(e.message));
  await db.doc('nations/' + f.uid).update({ updatedAt: Date.now() - 4 * DAY });
  await civic(c, { op: 'alEdit', aid, mo: 'Held for the Steward' });
  assert.equal((await allianceOf(aid)).mo, 'Held for the Steward');
  await assert.rejects(civic(c, { op: 'alEdit', aid, ty: 'def' }), e => e.status === 'PERMISSION_DENIED' && /new type/.test(e.message));
  await db.doc('nations/' + f.uid).update({ updatedAt: Date.now() });
  /* grants: never to oneself, nor to a recruit; at most 600 materials (the owner's figure) */
  await db.doc('alliances/' + aid).update({ tr: { food: 5000, iron: 3000, goods: 2000 } });
  await rejects(civic(b, { op: 'alGrant', aid, to: b.uid, r: { food: 10 } }), 'al_grant_self');
  await rejects(civic(b, { op: 'alGrant', aid, to: d.uid, r: { food: 10 } }), 'al_grant_recruit');
  await aged(aid, b, c, d, e);
  for (const r of [{ food: 601 }, { food: 300, iron: 301 }, { food: 0 }, { food: 2.5 }]) await assert.rejects(civic(b, { op: 'alGrant', aid, to: d.uid, r }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(r));
  await rejects(civic(b, { op: 'alGrant', aid, to: d.uid, k: 'w', w: 'npc-x', r: { food: 10 } }), 'al_grant_kind');
  /* a grant of 600 is a sealed Alliance Supply Cache from the treasury, written in the ledger */
  const g1 = await civic(b, { op: 'alGrant', aid, to: d.uid, r: { food: 300, iron: 300 }, m: 'For the harvest' });
  assert.equal(g1.q, 600); assert.equal(g1.k, 'g'); assert.ok(g1.id.startsWith(aid + '_'));
  const C = (await db.doc('supply/' + g1.id).get()).data();
  assert.equal(C.f, aid); assert.equal(C.to, d.uid); assert.equal(C.q, 600); assert.equal(C.m, 'For the harvest'); assert.deepEqual(C.al, { aid, by: b.uid, k: 'g' });
  A = await allianceOf(aid);
  assert.equal(A.tr.food, 4700); assert.equal(A.tr.iron, 2700);
  assert.equal(A.gl[0].to, d.uid); assert.equal(A.gl[0].by, b.uid); assert.equal(A.gl[0].q, 600);
  assert.equal(A.gr[d.uid].food, 300); assert.equal(A.gr[d.uid].n, 1);
  assert.equal(A.gd.cap, 1500, '15% of the treasury a day'); assert.equal(A.gd.used, 600);
  assert.ok(A.log.some(x => x.k === 'grant' && x.a === b.uid && x.x === 'g:600'));
  /* one a day to a member; the member opens it like any other cache */
  await rejects(civic(b, { op: 'alGrant', aid, to: d.uid, r: { food: 10 } }), 'al_grant_day');
  const o = await civic(d, { op: 'scOpen', id: g1.id });
  assert.equal(o.first, true); assert.deepEqual(o.r, { food: 300, iron: 300 }); assert.equal(o.f, aid); assert.deepEqual(o.al, { aid, k: 'g' });
  /* the day's budget binds the purse, the freeze and the floor too; never the leader */
  await civic(b, { op: 'alGrant', aid, to: c.uid, r: { goods: 600 } });
  await rejects(civic(b, { op: 'alGrant', aid, to: e.uid, r: { goods: 400 } }), 'al_grant_budget');
  await civic(f, { op: 'alEdit', aid, pz: true });
  await rejects(civic(b, { op: 'alGrant', aid, to: e.uid, r: { food: 10 } }), 'al_grant_frozen');
  await civic(f, { op: 'alEdit', aid, pz: false, tf: { food: 4700 }, pb: 50 });
  await rejects(civic(b, { op: 'alGrant', aid, to: e.uid, r: { food: 10 } }), 'al_grant_floor');
  for (const ch of [{ pb: 60 }, { pb: 4 }, { tf: { food: -1 } }, { tf: { gold: 5 } }]) await assert.rejects(civic(f, { op: 'alEdit', aid, ...ch }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(ch));
  /* a trade bloc's loan: owed back 5% more, paid from the member's next pledges */
  const g2 = await civic(f, { op: 'alGrant', aid, to: e.uid, k: 'l', r: { goods: 400 } });
  assert.equal(g2.k, 'l');
  A = await allianceOf(aid); assert.equal(A.ln[e.uid].o, 420); assert.ok(A.ln[e.uid].due > Date.now() + 13 * DAY);
  await record(e, { alp: [{ t: Date.now() - 1000, k: 'goods', q: 100, a: aid }] });
  await civic(e, { op: 'alDonate', aid });
  assert.equal((await allianceOf(aid)).ln[e.uid].o, 320);
  /* requests: one at a time with a reason; the purse declines, the member takes it back */
  await assert.rejects(civic(d, { op: 'alAsk', aid, r: { iron: 100 }, why: 'because' }), e => e.status === 'INVALID_ARGUMENT');
  await civic(d, { op: 'alAsk', aid, r: { iron: 100 }, why: 'rebuild' });
  A = await allianceOf(aid); assert.deepEqual(A.sr[d.uid].r, { iron: 100 }); assert.equal(A.sr[d.uid].why, 'rebuild');
  await assert.rejects(civic(e, { op: 'alAskNo', aid, id: d.uid }), e => e.status === 'PERMISSION_DENIED');
  await civic(b, { op: 'alAskNo', aid, id: d.uid });
  A = await allianceOf(aid); assert.ok(A.sr[d.uid].no); assert.equal(A.sr[d.uid].by, b.uid);
  await civic(d, { op: 'alAsk', aid, cancel: true });
  assert.equal((await allianceOf(aid)).sr[d.uid], undefined);
  /* leaving within a week of a grant: marked in the ledger and on the nation, and barred for 30 days */
  const left = await civic(d, { op: 'alLeave', aid });
  assert.equal(left.marked, true);
  A = await allianceOf(aid);
  assert.ok(A.gl.find(g => g.to === d.uid).lf); assert.ok(A.bar[d.uid] > Date.now() + 29 * DAY);
  assert.ok(A.log.some(x => x.k === 'leftsup' && x.a === d.uid && x.x === '600'));
  const mk = (await db.doc('alMarks/' + d.uid).get()).data();
  assert.equal(mk.l.length, 1); assert.equal(mk.l[0].aid, aid); assert.equal(mk.l[0].q, 600);
  await rejects(civic(d, { op: 'alRequest', aid }), 'al_barred');
  /* a member who took nothing leaves unmarked */
  const p2 = await player(true, true); await civic(p2, { op: 'alRequest', aid });
  assert.equal((await civic(p2, { op: 'alLeave', aid })).marked, undefined);
  assert.equal((await db.doc('alMarks/' + p2.uid).get()).exists, false);
});

test('Alliance roles: pinned orders, a defence pact’s war planner and War Chest, the member of the week, the reserve and the Master of Revels', async () => {
  const data = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
  const npc = data.regions.find(r => r.id === 'meridian').npcs.find(n => !BLOCS.includes(n.id));
  const f = await player(true, true), b = await player(true, true), c = await player(true, true);
  const { aid } = await civic(f, { op: 'alFound', name: 'Herald ' + al8(), ty: 'def', acc: 'open' });
  for (const p of [b, c]) await civic(p, { op: 'alRequest', aid });
  await civic(f, { op: 'alRole', aid, id: b.uid, r: 'x' });
  /* pins: the Herald of War pins a line; a member cannot */
  const { id: pid } = await civic(c, { op: 'alPost', aid, x: 'March at dawn.' });
  await assert.rejects(civic(c, { op: 'alPin', aid, pid, on: true }), e => e.status === 'PERMISSION_DENIED' && /Herald of War/.test(e.message));
  assert.deepEqual((await civic(b, { op: 'alPin', aid, pid, on: true })).pin, [pid]);
  assert.deepEqual((await allianceOf(aid)).pin, [pid]);
  await civic(b, { op: 'alPin', aid, pid, on: false });
  assert.deepEqual((await allianceOf(aid)).pin, []);
  /* the war planner: a target in the region outside the pact, a march within a week; members pledge to march */
  const at = Date.now() + 3600000;
  for (const bad of [{ tg: c.uid, at, h: 4 }, { tg: npc.id, at, h: 25 }, { tg: npc.id, at: Date.now() + 8 * DAY, h: 4 }])
    await assert.rejects(civic(b, { op: 'alPlan', aid, ...bad }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(bad));
  await assert.rejects(civic(c, { op: 'alPlan', aid, tg: npc.id, at, h: 4 }), e => e.status === 'PERMISSION_DENIED');
  await rejects(civic(c, { op: 'alPlanJoin', aid, on: true }), 'al_no_plan');
  await civic(b, { op: 'alPlan', aid, tg: npc.id, at, h: 4, nt: 'Muster at the ford' });
  await civic(c, { op: 'alPlanJoin', aid, on: true });
  let P = (await db.doc('alliances/' + aid + '/priv/plan').get()).data();
  assert.equal(P.tg, npc.id); assert.equal(P.tn, npc.name); assert.equal(P.end, at + 4 * 3600000); assert.equal(P.nt, 'Muster at the ford'); assert.ok(P.p[c.uid]);
  await civic(c, { op: 'alPlanJoin', aid, on: false });
  assert.equal((await db.doc('alliances/' + aid + '/priv/plan').get()).data().p[c.uid], undefined);
  /* the War Chest goes to a member at war with that nation, twice the plain grant */
  await aged(aid, b, c);
  await db.doc('alliances/' + aid).update({ tr: { food: 3000, iron: 3000 } });
  await record(b, { wars: { [npc.id]: { t: Date.now() - 1000 } } });
  await rejects(civic(f, { op: 'alGrant', aid, to: c.uid, k: 'w', w: npc.id, r: { food: 100 } }), 'al_grant_war');
  const wc = await civic(f, { op: 'alGrant', aid, to: b.uid, k: 'w', w: npc.id, r: { food: 700, iron: 500 } });
  assert.equal(wc.q, 1200); assert.equal(wc.k, 'w');
  assert.deepEqual((await civic(b, { op: 'scOpen', id: wc.id })).r, { food: 700, iron: 500 }, 'an alliance cache opens up to 1,200');
  await civic(f, { op: 'alPlan', aid, clear: true });
  assert.equal((await db.doc('alliances/' + aid + '/priv/plan').get()).exists, false);
  /* the member of the week: renown once a week, a change moves the week */
  const xp0 = (await allianceOf(aid)).xp || 0;
  await assert.rejects(civic(c, { op: 'alMotw', aid, id: b.uid }), e => e.status === 'PERMISSION_DENIED');
  await rejects(civic(f, { op: 'alMotw', aid, id: f.uid }), 'al_motw_self');
  await civic(f, { op: 'alMotw', aid, id: c.uid });
  let A = await allianceOf(aid); assert.equal(A.mw.id, c.uid); assert.equal(A.xp, xp0 + 15); assert.equal(A.mwh[c.uid], 1);
  await civic(f, { op: 'alMotw', aid, id: b.uid });
  A = await allianceOf(aid); assert.equal(A.mw.id, b.uid); assert.equal(A.xp, xp0 + 15); assert.equal(A.mwh[b.uid], 1); assert.equal(A.mwh[c.uid], undefined);
  /* the reserve: a member away 7 days takes no place until it plays again */
  await db.doc('nations/' + c.uid).update({ updatedAt: Date.now() - 8 * DAY });
  await db.doc('alliances/' + aid).update({ tt: Date.now() - 21 * 3600e3 });
  await civic(b, { op: 'alTally', aid });
  A = await allianceOf(aid); assert.ok(A.rs[c.uid]); assert.equal(A.rs[f.uid], undefined); assert.equal(A.rs[b.uid], undefined);
  assert.equal((await civic(c, { op: 'alBack', aid })).back, true);
  A = await allianceOf(aid); assert.equal(A.rs[c.uid], undefined); assert.ok(A.log.some(x => x.k === 'back' && x.a === c.uid));
  await rejects(civic(f, { op: 'alRevels', aid, id: b.uid }), 'al_not_culture');
  /* a cultural union's Master of Revels names next month's host */
  const g = await player(true, true), h = await player(true, true);
  const cu = await civic(g, { op: 'alFound', name: 'Revels ' + al8(), ty: 'culture', acc: 'open' });
  await civic(h, { op: 'alRequest', aid: cu.aid });
  await assert.rejects(civic(h, { op: 'alRevels', aid: cu.aid, id: g.uid }), e => e.status === 'PERMISSION_DENIED' && /Master of Revels/.test(e.message));
  await civic(g, { op: 'alRole', aid: cu.aid, id: h.uid, r: 'x' });
  const rv = await civic(h, { op: 'alRevels', aid: cu.aid, id: g.uid });
  const n = new Date(), next = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1));
  assert.equal(rv.m, next.getUTCFullYear() + '-' + String(next.getUTCMonth() + 1).padStart(2, '0'));
  assert.deepEqual((await allianceOf(cu.aid)).fh, { m: rv.m, id: g.uid });
});

test('Alliance events in the Almanac: the leader, the Second and the Herald post them, members answer, the channel takes the card', async () => {
  const f = await player(true, true), b = await player(true, true), c = await player(true, true), out = await player(true, true);
  const { aid } = await civic(f, { op: 'alFound', name: 'Almanac ' + al8(), ty: 'def', acc: 'open' });
  for (const p of [b, c]) await civic(p, { op: 'alRequest', aid });
  await civic(f, { op: 'alRole', aid, id: b.uid, r: 'x' });
  const at = Date.now() + 2 * 3600000;
  /* a member does not post one; an officer does, and the list comes back whole */
  await assert.rejects(civic(c, { op: 'alEvent', aid, t: 'Picnic', at }), e => e.status === 'PERMISSION_DENIED');
  await assert.rejects(civic(out, { op: 'alEvent', aid, t: 'Picnic', at }), e => e.status === 'PERMISSION_DENIED');
  await rejects(civic(b, { op: 'alEvent', aid, t: 'Too soon', at: Date.now() + 60000 }), 'al_event');
  const r = await civic(b, { op: 'alEvent', aid, t: 'Muster at the ford', l: 'Bring boats', at });
  assert.match(r.i, /^[a-z0-9]{8}$/); assert.equal(r.e.length, 1);
  let E = (await db.doc('alliances/' + aid + '/priv/events').get()).data().e;
  assert.deepEqual([E[0].t, E[0].l, E[0].at, E[0].by], ['Muster at the ford', 'Bring boats', at, b.uid]);
  /* members answer; one outside the alliance cannot */
  assert.equal((await civic(c, { op: 'alEventGo', aid, i: r.i, on: true })).n, 1);
  assert.equal((await civic(f, { op: 'alEventGo', aid, i: r.i, on: true })).n, 2);
  await assert.rejects(civic(out, { op: 'alEventGo', aid, i: r.i, on: true }), e => e.status === 'PERMISSION_DENIED');
  assert.equal((await civic(f, { op: 'alEventGo', aid, i: r.i, on: false })).n, 1);
  await rejects(civic(c, { op: 'alEventGo', aid, i: 'nosuch12', on: true }), 'al_event');
  /* the leader changes it: the answers stay; then removes it */
  await civic(f, { op: 'alEvent', aid, i: r.i, t: 'Muster at the bridge', at: at + 3600000 });
  E = (await db.doc('alliances/' + aid + '/priv/events').get()).data().e;
  assert.equal(E[0].t, 'Muster at the bridge'); assert.ok(E[0].p[c.uid]); assert.equal(E[0].ed, f.uid);
  /* the channel takes the Almanac's card */
  const { id: pid } = await civic(b, { op: 'alPost', aid, x: 'Almanac: Muster at the bridge', cd: { k: 'alm', t: 'Muster at the bridge', at: at + 3600000, ky: 'alev:' + aid + ':' + r.i, go: 'diplomacy', sc: 'alliance', extra: 1 } });
  assert.deepEqual((await db.doc('alliances/' + aid + '/chat/' + pid).get()).data().cd, { k: 'alm', t: 'Muster at the bridge', at: at + 3600000, ky: 'alev:' + aid + ':' + r.i, go: 'diplomacy', sc: 'alliance' });
  await assert.rejects(civic(b, { op: 'alPost', aid, x: 'x', cd: { k: 'alm', t: '', at } }), e => e.status === 'INVALID_ARGUMENT');
  assert.deepEqual((await civic(f, { op: 'alEvent', aid, i: r.i, del: true })).e, []);
  /* a region's events: only its Delegate and cabinet post them. Who holds office in the shared test region depends on
     the players the other tests left there, so the refusal is asked of a nation founded just now: a member only after a
     day (civicAt), it can hold no office (assembly-engine.js asmMemberAt for the Delegate and the cabinet) */
  const fresh = await player(true);
  await rejects(civic(fresh, { op: 'rgEvent', t: 'Region fair', at }), 'alm_not_officer');
  await rejects(civic(c, { op: 'rgEventGo', i: 'nosuch12', on: true }), 'alm_event');
});

/* a nation's Founding Day (functions/almanac-events.js fdGreet): its neighbours greet it once a year; the day is the
   anniversary of its founding, so the nation greeted is made a year old here (four on a 29 February) */
function aYearAgo(now = Date.now()) {
  const d = new Date(now), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  return m === 1 && day === 29 ? Date.UTC(y - 4, 1, 29, 12) : Date.UTC(y - 1, m, day, 12);
}
async function founded(p, at) {
  const ref = db.doc('nations/' + p.uid), j = JSON.parse((await ref.get()).get('j'));
  await ref.update({ j: JSON.stringify({ ...j, founded: at }) });
}
test('Founding Day greetings in the Almanac: a neighbour greets once, on the day; another region and another day are refused', async () => {
  const host = await player(), a = await player(true, true), c = await player(true, true), far = await player(true, true, 'cloudspine'), young = await player();
  await founded(host, aYearAgo()); await founded(young, Date.now() - 100 * DAY);
  assert.deepEqual(await civic(a, { op: 'fdGreet', to: host.uid }), { ok: true, n: 1 });
  await rejects(civic(a, { op: 'fdGreet', to: host.uid }), 'alm_greet');
  assert.equal((await civic(c, { op: 'fdGreet', to: host.uid })).n, 2);
  await rejects(civic(far, { op: 'fdGreet', to: host.uid }), 'alm_greet');
  await rejects(civic(a, { op: 'fdGreet', to: young.uid }), 'alm_greet');
  await rejects(civic(a, { op: 'fdGreet', to: a.uid }), 'alm_greet');
  const G = (await db.doc('almGreet/' + host.uid).get()).data();
  assert.equal(G.y, new Date().getUTCFullYear()); assert.deepEqual(G.g.map(x => [x.u, x.nm]), [[a.uid, a.uid], [c.uid, c.uid]]);
  assert.equal((await db.doc('almGreet/' + young.uid).get()).exists, false);
});

test('Alliance roles: two alliances of a type merge once both leaders agree and both memberships vote for it', async () => {
  const f1 = await player(true, true), m1 = await player(true, true), f2 = await player(true, true), t = await player(true, true);
  const A1 = (await civic(f1, { op: 'alFound', name: 'Accord ' + al8(), ty: 'research', acc: 'open' })).aid;
  const A2 = (await civic(f2, { op: 'alFound', name: 'Lyceum ' + al8(), ty: 'research', acc: 'open' })).aid;
  const T3 = (await civic(t, { op: 'alFound', name: 'Guild ' + al8(), ty: 'trade', acc: 'open' })).aid;
  await civic(m1, { op: 'alRequest', aid: A1 });
  await db.doc('alliances/' + A1).update({ xp: 100, tr: { goods: 50, food: 10 }, pj: { hall: 1 } });
  await db.doc('alliances/' + A2).update({ xp: 40, tr: { goods: 30, iron: 5 }, pj: { granary: 1 } });
  /* only two alliances of one type; only their leaders */
  await rejects(civic(f1, { op: 'alMerge', aid: A1, to: T3 }), 'al_merge_type');
  await assert.rejects(civic(m1, { op: 'alMerge', aid: A1, to: A2 }), e => e.status === 'PERMISSION_DENIED');
  await civic(f1, { op: 'alMerge', aid: A1, to: A2 });
  assert.equal((await allianceOf(A1)).mg.st, 'offered'); assert.equal((await allianceOf(A2)).mg.st, 'asked'); assert.equal((await allianceOf(A2)).mg.keep, A1);
  await rejects(civic(f1, { op: 'alMerge', aid: A1, to: A2 }), 'al_merge_open');
  await rejects(civic(f1, { op: 'alMergeAnswer', aid: A1, yes: true }), 'al_no_offer');
  /* a no ends the talks; offered again, a yes opens both votes */
  await civic(f2, { op: 'alMergeAnswer', aid: A2, yes: false });
  assert.equal((await allianceOf(A1)).mg, null); assert.equal((await allianceOf(A2)).mg, null);
  await civic(f1, { op: 'alMerge', aid: A1, to: A2 });
  assert.equal((await civic(f2, { op: 'alMergeAnswer', aid: A2, yes: true })).vote, true);
  assert.equal((await allianceOf(A1)).mg.st, 'vote'); assert.equal((await allianceOf(A2)).mg.st, 'vote');
  /* the accord's two vote yes; the lyceum's one does too; then the lyceum is gone */
  assert.equal((await civic(f1, { op: 'alMergeVote', aid: A1, yes: true })).merged, undefined);
  assert.equal((await civic(m1, { op: 'alMergeVote', aid: A1, yes: true })).merged, undefined);
  const done = await civic(f2, { op: 'alMergeVote', aid: A2, yes: true });
  assert.equal(done.merged, true); assert.equal(done.aid, A1);
  assert.equal((await db.doc('alliances/' + A2).get()).exists, false);
  const K = await allianceOf(A1);
  assert.ok(K.mem[f2.uid] && K.mem[m1.uid]); assert.equal(K.ld, f1.uid); assert.equal(K.mem[f2.uid].r, 's', 'the other leader becomes the Second');
  assert.deepEqual(K.tr, { ...K.tr, goods: 80, food: 10, iron: 5 });
  assert.equal(K.xp, 110, 'the larger renown and a quarter of the smaller'); assert.equal(K.pj.hall, 1); assert.equal(K.pj.granary, 1);
  assert.equal(K.mg, null); assert.ok(K.log.some(x => x.k === 'merged' && x.x === A2));
  assert.equal((await db.doc('allyOf/' + f2.uid).get()).get('s').research, A1, 'the seat moves to the merged alliance');
});

/* ── Mentors (functions/mentors.js, docs/mentors.md): players ask for help, Edictum Mentors answer, ambassadors are mentors
   and more. The pure parts are in test/mentors.test.mjs; here every op runs through the real civic callable. ── */
async function mentor(reg='meridian',lang=['en']){const m=await player(true,false,reg);await db.doc('mentors/'+m.uid).set({t:Date.now(),by:'test',nm:'Mentor '+m.uid.slice(0,6),reg,lang});return m;}
async function ambassador(reg='meridian'){const a=await player(true,false,reg);await auth.setCustomUserClaims(a.uid,{amb:true});await db.doc('ambassadors/'+a.uid).set({t:1});return a;}
const mtBells=async u=>(await db.collection('mentions/'+u+'/m').get()).docs.map(d=>d.data()).filter(b=>b.k==='mentor');
const mtReq=async id=>(await db.doc('helpReq/'+id).get()).data();
const mtLetters=async u=>(await db.collection('mentorMail/'+u+'/items').get()).docs.map(d=>d.data());
const unpace=(...us)=>Promise.all(us.flatMap(u=>[db.doc('rcPace/'+u.uid).delete(),db.doc('cbPace/'+u.uid).delete()]));

test('Mentors: a player asks, a mentor takes and answers, the player writes back, solves and thanks; a minute between asks, five open at most',async()=>{
  const p=await player(true),m=await mentor(),m2=await mentor(),o=await player(true),H=3600000;
  await rejects(civic(o,{op:'mtDesk'}),'mt_mentor_only');
  await rejects(civic(o,{op:'mtAsk',topic:'shop',x:'I paid for a pack and it never came.'}),'mt_team_topic');
  const ask=await civic(p,{op:'mtAsk',topic:'econ',x:'How do I get more iron for my factories?',lang:'en'});
  assert.equal(ask.ok,true);assert.equal(ask.st,'open');
  let R=await mtReq(ask.id);
  assert.equal(R.by,p.uid);assert.equal(R.nm,p.uid);assert.equal(R.src,'page');assert.equal(R.aw,'m');assert.equal(R.msgs.length,1);
  assert.equal(R.due,R.t+DAY,'the sweep looks again after a day');
  assert.ok((await mtBells(m.uid)).some(b=>b.ev==='new'&&b.hr===ask.id&&b.reg==='mentor'),'every mentor who speaks English hears of it');
  assert.equal((await mtBells(p.uid)).length,0,'never the asker');
  await rejects(civic(p,{op:'mtAsk',topic:'econ',x:'And how do I get more timber?',lang:'en'}),'mt_paced');
  // the desk
  const desk=await civic(m,{op:'mtDesk'});
  assert.equal(desk.me.role,'mentor');assert.equal(desk.me.uid,m.uid);assert.deepEqual(desk.me.lang,['en']);assert.equal(desk.me.duty.on,false);
  assert.ok(desk.queue.some(r=>r.id===ask.id&&r.due===undefined));assert.deepEqual(desk.mine,[]);
  assert.ok(Array.isArray(desk.board)&&Array.isArray(desk.chatQs)&&Array.isArray(desk.online)&&desk.stats);
  assert.equal(desk.mentors,undefined,'the ambassadors’ part is theirs');assert.equal(desk.second,undefined);
  // one mentor takes it, and no other
  assert.equal((await civic(m,{op:'mtTake',id:ask.id})).st,'claimed');
  assert.equal((await civic(m,{op:'mtTake',id:ask.id})).already,true);
  await rejects(civic(m2,{op:'mtTake',id:ask.id}),'mt_taken');
  await rejects(civic(m2,{op:'mtAnswer',id:ask.id,x:'Try the market.'}),'mt_not_yours');
  R=await mtReq(ask.id);assert.equal(R.m,m.uid);assert.equal(R.mr,'mentor');assert.equal(R.due,R.ct+12*H,'back to the queue after 12 hours with no answer');
  assert.ok((await civic(m,{op:'mtDesk'})).mine.some(r=>r.id===ask.id));
  // the answer
  const ans=await civic(m,{op:'mtAnswer',id:ask.id,x:'Build a mine on a hill tile, then a road to your city.'});
  assert.equal(ans.st,'answered');assert.equal(ans.first,true);
  R=await mtReq(ask.id);assert.equal(R.aw,'p');assert.ok(R.at);assert.equal(R.due,R.la+7*DAY,'closed after a quiet week');
  assert.equal(R.msgs.at(-1).a,'m');assert.equal(R.msgs.at(-1).r,'mentor');assert.equal(R.msgs.at(-1).by,m.uid);
  assert.ok((await mtBells(p.uid)).some(b=>b.ev==='answer'&&b.hr===ask.id));
  // the player writes back: the mentor still holds it
  assert.equal((await civic(p,{op:'mtReply',id:ask.id,x:'Thanks! Where do I find hill tiles?'})).st,'claimed');
  assert.ok((await mtBells(m.uid)).some(b=>b.ev==='reply'&&b.hr===ask.id));
  await rejects(civic(o,{op:'mtReply',id:ask.id,x:'Not my request'}),'mt_gone');
  assert.equal((await civic(m,{op:'mtAnswer',id:ask.id,x:'The brown ones on the map.'})).first,false);
  // solved, with thanks: the mentor's stats and this month's count
  const sv=await civic(p,{op:'mtSolve',id:ask.id,thank:true,tx:'Very clear, thank you!'});
  assert.equal(sv.st,'solved');assert.equal(sv.thanked,m.uid);
  R=await mtReq(ask.id);assert.equal(R.th.x,'Very clear, thank you!');assert.equal(R.due,undefined,'nothing left for the sweep');
  const S=(await db.doc('mentorStats/'+m.uid).get()).data(),mon=new Date().toISOString().slice(0,7);
  assert.equal(S.take,1);assert.equal(S.ans,1);assert.equal(S.rn,1);assert.equal(S.solved,1);assert.equal(S.thanks,1);assert.ok(S.last>Date.now()-60000);
  assert.deepEqual(S.mon[mon],{th:1,s:1,a:1});
  assert.ok((await mtBells(m.uid)).some(b=>b.ev==='thanks'&&b.hr===ask.id));
  await rejects(civic(p,{op:'mtReply',id:ask.id,x:'One more thing'}),'mt_closed');
  await rejects(civic(p,{op:'mtSolve',id:ask.id}),'mt_closed');
  // five open at most; a chat question a mentor took does not count
  const t0=Date.now()-5*60000,seeded=[];
  for(let i=0;i<5;i++){const ref=db.collection('helpReq').doc();seeded.push(ref.id);
    await ref.set({by:p.uid,nm:p.uid,reg:'meridian',lang:'en',topic:'other',x:'Seeded question '+i,t:t0,la:t0,st:i%2?'claimed':'open',aw:'m',src:i===4?'chat':'page',msgs:[{a:'p',x:'Seeded question '+i,t:t0}]});}
  await db.doc('helpReq/'+ask.id).update({t:t0});                         // the first ask five minutes back, past the pacing
  const mine=await civic(p,{op:'mtMine'});
  assert.equal(mine.open,4);assert.equal(mine.max,5);assert.equal(mine.app,null);assert.ok(mine.reqs.some(r=>r.id===ask.id&&r.st==='solved'&&r.due===undefined));
  const fifth=await civic(p,{op:'mtAsk',topic:'land',x:'How can I claim the hex next to my capital?'});assert.equal(fifth.st,'open');
  await rejects(civic(p,{op:'mtAsk',topic:'land',x:'And the one beyond it, how do I claim that?'}),'mt_limit');
  assert.equal((await civic(p,{op:'mtClose',id:seeded[0]})).st,'closed');
  R=await mtReq(seeded[0]);assert.equal(R.st,'closed');assert.match(R.msgs.at(-1).x,/withdrew/);
  assert.equal((await civic(p,{op:'mtMine'})).open,4);
  await rejects(civic(p,{op:'mtClose',id:seeded[0]}),'mt_closed');
});

test('Mentors: urgent help from a mentor on duty; a second opinion from an ambassador; the team with the whole thread; release, reassign, letters and a report',async()=>{
  const p=await player(true),p2=await player(true),m=await mentor('meridian',['en','fr']),m2=await mentor(),amb=await ambassador();
  await rejects(civic(p,{op:'mtAsk',topic:'war',x:'How do I defend my capital from a siege?',to:m.uid}),'mt_offline');
  await db.doc('mentorDuty/'+m.uid).set({on:true,t:new Date()});
  const u=await civic(p,{op:'mtAsk',topic:'war',x:'How do I defend my capital from a siege?',to:m.uid});
  assert.equal(u.st,'claimed');
  let R=await mtReq(u.id);assert.equal(R.src,'urgent');assert.equal(R.m,m.uid);assert.equal(R.mr,'mentor');assert.ok(R.ct);
  assert.ok((await mtBells(m.uid)).some(b=>b.ev==='new'&&b.hr===u.id&&/asks you directly/.test(b.x)));
  assert.ok(!(await mtBells(m2.uid)).some(b=>b.hr===u.id),'only the mentor asked hears of it');
  assert.equal((await db.doc('mentorStats/'+m.uid).get()).get('take'),1);
  const d0=await civic(m2,{op:'mtDesk',refresh:true});
  assert.ok(d0.online.some(x=>x.uid===m.uid&&x.r==='mentor'&&x.lang.includes('fr')),'these mentors are online now');
  assert.ok(!d0.queue.some(r=>r.id===u.id),'a request held is not in the queue');
  // a second opinion: the ambassadors hear of it; a mentor can no longer take it
  await assert.rejects(civic(m,{op:'mtEscalate',id:u.id,to:'amb',why:'no'}),e=>e.status==='INVALID_ARGUMENT');
  await rejects(civic(m2,{op:'mtEscalate',id:u.id,to:'amb',why:'Not mine, but sending it anyway.'}),'mt_not_yours');
  assert.equal((await civic(m,{op:'mtEscalate',id:u.id,to:'amb',why:'Sieges are beyond what I know.'})).st,'amb');
  R=await mtReq(u.id);assert.equal(R.m,undefined);assert.equal(R.esc.to,'amb');assert.equal(R.esc.by,m.uid);assert.equal(R.esc.why,'Sieges are beyond what I know.');
  assert.ok((await mtBells(amb.uid)).some(b=>b.ev==='amb'&&b.hr===u.id));
  await rejects(civic(m2,{op:'mtTake',id:u.id}),'mt_amb_only');
  await rejects(civic(m,{op:'mtEscalate',id:u.id,to:'team',why:'Let the team see it then.'}),'mt_amb_only');
  const ad=await civic(amb,{op:'mtDesk',refresh:true});
  assert.equal(ad.me.role,'amb');assert.ok(ad.second.some(r=>r.id===u.id));
  assert.ok(ad.mentors.some(x=>x.uid===m.uid&&x.stats.amb===1&&x.duty.online===true));
  assert.ok(Array.isArray(ad.apps));assert.ok(ad.fresh.some(f=>f.uid===m.uid),'mentors in their first week');
  // the ambassador answers it, and so holds it
  assert.equal((await civic(amb,{op:'mtAnswer',id:u.id,x:'Garrison the capital and build walls first.'})).first,true);
  R=await mtReq(u.id);assert.equal(R.m,amb.uid);assert.equal(R.mr,'amb');assert.equal(R.st,'answered');
  assert.equal((await db.doc('mentorStats/'+amb.uid).get()).get('ans'),1);
  // the team: a support ticket with the whole thread, which the player follows on the Help page
  await civic(p,{op:'mtReply',id:u.id,x:'My walls fell anyway, I think it is a bug.'});
  const tm=await civic(amb,{op:'mtEscalate',id:u.id,to:'team',why:'This looks like a bug for the team.'});
  assert.equal(tm.st,'team');assert.ok(tm.ticket);
  const T=(await db.doc('support/'+tm.ticket).get()).data();
  assert.equal(T.by,p.uid);assert.equal(T.src,'mentor');assert.equal(T.hr,u.id);assert.equal(T.st,'open');assert.equal(T.topic,'play');assert.equal(T.name,p.uid);
  assert.match(T.x,/How do I defend my capital from a siege\?/);assert.match(T.x,/This looks like a bug for the team\./);assert.match(T.x,/My walls fell anyway/);
  R=await mtReq(u.id);assert.equal(R.sup,tm.ticket);assert.equal(R.due,undefined);
  assert.ok((await mtBells(p.uid)).some(b=>b.ev==='team'&&b.hr===u.id));
  await rejects(civic(p,{op:'mtReply',id:u.id,x:'Any news?'}),'mt_closed');
  // a report about the mentor: a ticket of its own, once
  await assert.rejects(civic(p2,{op:'mtReport',id:u.id,x:'short'}),e=>e.status==='INVALID_ARGUMENT');
  await rejects(civic(p2,{op:'mtReport',id:u.id,x:'Not my request at all, but still.'}),'mt_gone');
  const rp=await civic(p,{op:'mtReport',id:u.id,x:'The answer was rude and not helpful.'});
  const RT=(await db.doc('support/'+rp.ticket).get()).data();
  assert.equal(RT.src,'mentor-report');assert.equal(RT.hr,u.id);assert.equal(RT.by,p.uid);assert.match(RT.x,new RegExp(amb.uid));assert.match(RT.x,/rude and not helpful/);
  await rejects(civic(p,{op:'mtReport',id:u.id,x:'And again, the same thing.'}),'mt_reported');
  // released by its holder, never by another mentor; given to a mentor by an ambassador
  const q=await civic(p2,{op:'mtAsk',topic:'land',x:'How can I claim the land next to my city?'});
  await civic(m,{op:'mtTake',id:q.id});
  await rejects(civic(m2,{op:'mtRelease',id:q.id}),'mt_not_yours');
  assert.equal((await civic(m,{op:'mtRelease',id:q.id})).st,'open');
  R=await mtReq(q.id);assert.equal(R.m,undefined);assert.equal(R.ct,undefined);assert.match(R.msgs.at(-1).x,/back in the queue/);
  await rejects(civic(m2,{op:'mtRelease',id:q.id}),'mt_not_held');
  await rejects(civic(m,{op:'mtAssign',id:q.id,to:m2.uid}),'mt_amb_only');
  await rejects(civic(amb,{op:'mtAssign',id:q.id,to:p.uid}),'mt_not_mentor');
  const as=await civic(amb,{op:'mtAssign',id:q.id,to:m2.uid});assert.deepEqual(as,{ok:true,id:q.id,st:'claimed',m:m2.uid});
  assert.ok((await mtBells(m2.uid)).some(b=>b.ev==='assigned'&&b.hr===q.id));
  R=await mtReq(q.id);assert.equal(R.mr,'mentor');assert.ok(R.msgs.some(x=>x.a==='s'&&/given to/.test(x.x)));
  // letters from the team: a nudge to any mentor, coaching in their first week
  await rejects(civic(m,{op:'mtNudge',uid:m2.uid,x:'Please look in on the desk.'}),'mt_amb_only');
  assert.deepEqual(await civic(amb,{op:'mtNudge',uid:m2.uid,x:'Please look in on the desk more often.'}),{ok:true,uid:m2.uid,k:'nudge'});
  await civic(amb,{op:'mtCoach',uid:m2.uid,x:'Your first answers were clear, well done.',id:q.id});
  const L=await mtLetters(m2.uid);
  assert.ok(L.some(x=>x.k==='nudge'&&x.by===amb.uid&&x.x==='Please look in on the desk more often.'));assert.ok(L.some(x=>x.k==='coach'&&x.hr===q.id));
  await rejects(civic(amb,{op:'mtNudge',uid:p.uid,x:'You are no mentor at all.'}),'mt_not_mentor');
});

test('Mentors: help questions in the chats and on the board, taken from the desk or answered in place; the mentors’ chat',async()=>{
  const p=await player(true),p2=await player(true),m=await mentor(),m2=await mentor(),amb=await ambassador(),o=await player(true);
  // a help question is marked in a region's chat and the world chat; never a mentor's words, an ambassador's or staff's
  const a=await civic(p,{op:'rcPost',reg:'meridian',x:'Can someone help me find iron?'});
  assert.equal(a.hq,true);assert.equal((await db.doc('rchat/meridian/chat/'+a.id).get()).get('hq'),true);
  const plain=await civic(p2,{op:'rcPost',reg:'meridian',x:'Lovely weather in Meridian today.'});assert.equal(plain.hq,undefined);
  const mm=await civic(m,{op:'rcPost',reg:'meridian',x:'Can someone help me test this?'});assert.equal(mm.hq,undefined,'a mentor’s words are never a question for the mentors');
  assert.equal((await db.doc('rchat/meridian/chat/'+mm.id).get()).get('hq'),undefined);
  const am=await civic(amb,{op:'rcPost',reg:'meridian',x:'How do I pin a line?'});assert.equal(am.hq,undefined);
  await unpace(p2);
  const w=await civic(p2,{op:'rcPost',reg:'world',x:'How do I build a port on the coast?'});assert.equal(w.hq,true);
  // the desk lists those nobody took
  let desk=await civic(m2,{op:'mtDesk',refresh:true});
  assert.ok(desk.chatQs.some(q=>q.rc==='meridian'&&q.id===a.id&&q.a===p.uid&&q.x==='Can someone help me find iron?'));
  assert.ok(desk.chatQs.some(q=>q.rc==='world'&&q.id===w.id&&q.rg==='meridian'));
  assert.ok(!desk.chatQs.some(q=>q.id===plain.id||q.id===mm.id||q.id===am.id));
  // taken from the desk: the line marked, a request made for the stats
  await rejects(civic(p2,{op:'mtTakeChat',rc:'meridian',id:a.id}),'mt_mentor_only');
  const tk=await civic(m,{op:'mtTakeChat',rc:'meridian',id:a.id});
  assert.equal(tk.ok,true);assert.equal(tk.rc,'meridian');assert.equal(tk.line,a.id);assert.ok(tk.id);
  let L=(await db.doc('rchat/meridian/chat/'+a.id).get()).data();assert.equal(L.hm.by,m.uid);assert.equal(L.hm.hr,tk.id);assert.equal(L.hm.r,'mentor');
  let R=await mtReq(tk.id);assert.equal(R.src,'chat');assert.equal(R.st,'claimed');assert.equal(R.by,p.uid);assert.equal(R.m,m.uid);assert.deepEqual(R.ref,{rc:'meridian',id:a.id});
  assert.equal((await civic(p,{op:'mtMine'})).open,0,'a chat question a mentor took is not one of the player’s five');
  assert.equal((await civic(m,{op:'mtTakeChat',rc:'meridian',id:a.id})).already,true);
  await rejects(civic(m2,{op:'mtTakeChat',rc:'meridian',id:a.id}),'mt_taken');
  await rejects(civic(m2,{op:'mtTakeChat',rc:'meridian',id:plain.id}),'mt_not_q');
  await rejects(civic(p,{op:'mtTakeChat',rc:'meridian',id:mm.id}),'mt_mentor_only');
  // the mentor who took it answers in the chat: the answer goes on the request, and closes it (the chat categories,
  // 5 Dec 2026: a help question closes on its first answer); answered and solved in their stats
  const mst=async u=>(await db.doc('mentorStats/'+u.uid).get()).data()||{};
  await unpace(m);
  const an=await civic(m,{op:'rcPost',reg:'meridian',re:a.id,x:'Iron comes from mines on hills.'});
  assert.equal(an.hr,tk.id);assert.equal(an.qa,true);R=await mtReq(tk.id);assert.equal(R.st,'solved');assert.ok(R.sv);assert.equal(R.msgs.at(-1).x,'Iron comes from mines on hills.');assert.ok(R.at);
  assert.equal((await mst(m)).ans,1);assert.equal((await mst(m)).solved,1);
  L=(await db.doc('rchat/meridian/chat/'+a.id).get()).data();assert.equal(L.qn,1);assert.deepEqual(L.qa,[m.uid]);assert.equal(L.qb.a,m.uid);
  // answered in place by another mentor: the line marked taken and closed, an answer and a solve in their stats
  const an2=await civic(m2,{op:'rcPost',reg:'world',re:w.id,x:'Build a harbour on a coast tile first.'});
  assert.equal(an2.hm,true);L=(await db.doc('rchat/world/chat/'+w.id).get()).data();assert.equal(L.hm.by,m2.uid);assert.equal(L.hm.hr,undefined);assert.equal(L.qn,1);
  assert.equal((await mst(m2)).ans,1);assert.equal((await mst(m2)).solved,1);
  await unpace(m2);
  const an3=await civic(m2,{op:'rcPost',reg:'world',re:w.id,x:'And a road to it as well.'});
  assert.equal(an3.hm,undefined,'the first answer only');assert.equal(an3.qa,undefined,'each answerer counts once');
  assert.equal((await mst(m2)).ans,1);assert.equal((await mst(m2)).solved,1);assert.equal((await db.doc('rchat/world/chat/'+w.id).get()).get('qn'),1);
  // a player's answer closes a question too, counted once for them (qa: the page's qans tally); nobody takes it afterwards
  await unpace(p,p2);
  const q3=await civic(p,{op:'rcPost',reg:'meridian',x:'Can someone help me with the market?'});assert.equal(q3.hq,true);
  const pa=await civic(p2,{op:'rcPost',reg:'meridian',re:q3.id,x:'Open Trade, then the market.'});assert.equal(pa.qa,true);assert.equal(pa.hm,undefined);
  await unpace(p2);
  assert.equal((await civic(p2,{op:'rcPost',reg:'meridian',re:q3.id,x:'And sell what you have most of.'})).qa,undefined,'each answerer counts once');
  L=(await db.doc('rchat/meridian/chat/'+q3.id).get()).data();assert.equal(L.qn,1);assert.deepEqual(L.qa,[p2.uid]);assert.equal(L.qb.a,p2.uid);
  await rejects(civic(m,{op:'mtTakeChat',rc:'meridian',id:q3.id}),'mt_answered');
  // taken from the desk, then answered by another nation: the request is closed with a note
  await unpace(p,p2);
  const q4=await civic(p,{op:'rcPost',reg:'meridian',x:'How do I get more food?'});assert.equal(q4.hq,true);
  const tk4=await civic(m2,{op:'mtTakeChat',rc:'meridian',id:q4.id});
  await civic(p2,{op:'rcPost',reg:'meridian',re:q4.id,x:'Build farms near rivers.'});
  R=await mtReq(tk4.id);assert.equal(R.st,'solved');assert.match(R.msgs.at(-1).x,/answered it in the chat, so it is closed/);
  assert.equal((await mst(m2)).solved,1,'no solve for the mentor who did not answer');
  desk=await civic(m2,{op:'mtDesk',refresh:true});assert.ok(!desk.chatQs.some(q=>[a.id,w.id,q3.id,q4.id].includes(q.id)),'taken and answered questions leave the list');
  // the mentors' chat: mentors, ambassadors and staff; never a help question there
  await assert.rejects(civic(o,{op:'rcPost',reg:'mentors',x:'Let me in'}),e=>e.status==='PERMISSION_DENIED'&&e.code==='rc_mentor_only');
  await unpace(m,amb);
  const mc=await civic(m,{op:'rcPost',reg:'mentors',x:'Can someone help me with a tricky question?'});
  assert.equal(mc.reg,'mentors');assert.equal(mc.hq,undefined,'never a help question in a closed chat');
  const M=(await db.doc('rchat/mentors/chat/'+mc.id).get()).data();assert.equal(M.a,m.uid);assert.equal(M.rg,'meridian');
  assert.equal((await db.doc('rcPace/'+m.uid).get()).get('m'),M.t,'paced on its own');
  assert.ok((await civic(amb,{op:'rcPost',reg:'mentors',x:'Happy to look.'})).id);
  await assert.rejects(civic(o,{op:'rcReact',reg:'mentors',id:mc.id,k:'hear'}),e=>e.status==='PERMISSION_DENIED');
  await civic(m2,{op:'rcReact',reg:'mentors',id:mc.id,k:'thanks'});assert.deepEqual((await db.doc('rchat/mentors/chat/'+mc.id).get()).get('rv'),{[m2.uid]:'thanks'},'a mentor reacts there');
  // the board: a General topic that asks for help is tagged help and waits for a mentor
  const t1=await civic(p,{op:'cbTopic',reg:'general',ti:'Trade routes',x:'How do I set up a trade route with another region?'});
  let T=(await db.doc('cb/general/posts/'+t1.id).get()).data();assert.equal(T.tg,'help');assert.equal(T.ta,1);assert.equal(T.mq,T.t);
  await unpace(p);
  const t2=await civic(p,{op:'cbTopic',reg:'general',ti:'My flag',x:'Look at my new flag, everyone!'});
  T=(await db.doc('cb/general/posts/'+t2.id).get()).data();assert.equal(T.tg,'general');assert.equal(T.ta,undefined);assert.equal(T.mq,undefined);
  await unpace(p);
  const t3=await civic(p,{op:'cbTopic',reg:'meridian',ti:'Selling iron',x:'Can someone help me sell iron?',tg:'trade'});
  T=(await db.doc('cb/meridian/posts/'+t3.id).get()).data();assert.equal(T.tg,'trade','a topic its author tagged keeps its tag');assert.equal(T.mq,undefined);
  desk=await civic(m,{op:'mtDesk',refresh:true});assert.ok(desk.board.some(b=>b.reg==='general'&&b.tid===t1.id&&b.a===p.uid&&b.ti==='Trade routes'));
  assert.ok(!desk.board.some(b=>b.tid===t2.id||b.tid===t3.id));
  // a player's reply is no mentor's; the first mentor's is, once
  await civic(o,{op:'cbReply',reg:'general',topic:t1.id,x:'I wonder too.'});
  assert.equal((await db.doc('cb/general/posts/'+t1.id).get()).get('mh'),undefined);
  const before=(await db.doc('mentorStats/'+m.uid).get()).get('ans');
  const rp=await civic(m,{op:'cbReply',reg:'general',topic:t1.id,x:'Open the Trade page and pick a partner.'});
  assert.equal(rp.mh,true);T=(await db.doc('cb/general/posts/'+t1.id).get()).data();assert.equal(T.mh.by,m.uid);assert.equal(T.mh.r,'mentor');assert.equal(T.mq,undefined);
  assert.equal((await db.doc('mentorStats/'+m.uid).get()).get('ans'),before+1);
  assert.equal((await civic(m2,{op:'cbReply',reg:'general',topic:t1.id,x:'And mind the tariffs.'})).mh,undefined,'the first mentor’s only');
  desk=await civic(m,{op:'mtDesk',refresh:true});assert.ok(!desk.board.some(b=>b.tid===t1.id),'answered topics leave the list');
  // solved: by the author or an ambassador, nobody else
  await rejects(civic(o,{op:'mtBoardSolve',reg:'general',tid:t1.id}),'mt_amb_only');
  const s1=await civic(p,{op:'mtBoardSolve',reg:'general',tid:t1.id});assert.equal(s1.sv.by,p.uid);
  assert.equal((await civic(amb,{op:'mtBoardSolve',reg:'general',tid:t1.id})).already,true);
  await unpace(p);
  const t4=await civic(p,{op:'cbTopic',reg:'general',ti:'Stuck',x:'I am stuck on my first edict, what should I do?'});
  const s4=await civic(amb,{op:'mtBoardSolve',reg:'general',tid:t4.id});assert.equal(s4.sv.by,amb.uid);
  T=(await db.doc('cb/general/posts/'+t4.id).get()).data();assert.equal(T.tg,'help');assert.equal(T.mq,undefined);assert.equal(T.sv.by,amb.uid);
});

test('Mentors: applying to be one, and ambassadors endorsing an application',async()=>{
  const g=await player(),young=await player(true),p=await player(true),amb=await ambassador();
  await age(p,4*DAY);
  const form={op:'mtApply',why:'I have played for months and enjoy explaining the game to newcomers.',when:'Weekday evenings, Central European Time',exp:'I lead an alliance of twelve nations.',lang:['en','fr']};
  await rejects(civic(g,form),'registration_required');
  await rejects(civic(young,form),'mt_young');
  await rejects(civic(amb,form),'mt_amb');
  const ap=await civic(p,form);assert.equal(ap.ok,true);assert.equal(ap.st,'new');
  const A=(await db.doc('mentorApps/'+p.uid).get()).data();
  assert.equal(A.st,'new');assert.deepEqual(A.lang,['en','fr']);assert.equal(A.nm,p.uid);assert.equal(A.reg,'meridian');assert.equal(A.when,form.when);assert.deepEqual(A.en,[]);
  await rejects(civic(p,form),'mt_app_open');
  const mine=await civic(p,{op:'mtMine'});assert.equal(mine.app.st,'new');assert.equal(mine.app.why,form.why);
  await rejects(civic(p,{op:'mtEndorse',uid:p.uid,v:'yes'}),'mt_amb_only');
  assert.equal((await civic(amb,{op:'mtEndorse',uid:p.uid,v:'yes'})).en.length,1);
  await assert.rejects(civic(amb,{op:'mtEndorse',uid:p.uid,v:'concern',x:'no'}),e=>e.status==='INVALID_ARGUMENT');
  const en=(await civic(amb,{op:'mtEndorse',uid:p.uid,v:'concern',x:'Was silenced in the world chat last week.'})).en;
  assert.equal(en.length,1,'one per ambassador: the second replaces the first');assert.equal(en[0].v,'concern');assert.equal(en[0].by,amb.uid);
  assert.ok((await civic(amb,{op:'mtDesk',refresh:true})).apps.some(x=>x.uid===p.uid&&x.en.length===1));
  assert.equal((await civic(p,{op:'mtWithdraw'})).st,'withdrawn');
  await rejects(civic(p,{op:'mtWithdraw'}),'mt_no_app');
  await rejects(civic(amb,{op:'mtEndorse',uid:p.uid,v:'yes'}),'mt_no_app');
});

test('Mentors: a support ticket about playing goes on the Mentor Desk; a mentor’s answer reaches the ticket; the sweep links any the page missed',async()=>{
  const p=await player(true),o=await player(true),m=await mentor(),now=Date.now();
  const ticket=async(by,topic,x,extra={})=>{const ref=db.collection('support').doc();await ref.set({by:by.uid,topic,x,t:Date.now(),st:'open',name:'Ticketland',reg:'meridian',...extra});return ref.id;};
  const t1=await ticket(p,'play','How do I get iron for my first factory?');
  // only its own writer links it, and once
  assert.equal((await civic(o,{op:'mtTicket',id:t1})).linked,false,'not another player’s ticket');
  const l1=await civic(p,{op:'mtTicket',id:t1,lang:'en'});assert.equal(l1.linked,true);assert.equal(l1.id,t1);
  assert.equal((await civic(p,{op:'mtTicket',id:t1})).linked,false,'once');
  let R=await mtReq(t1);assert.equal(R.src,'ticket');assert.equal(R.tk,t1);assert.equal(R.st,'open');assert.equal(R.by,p.uid);assert.equal(R.nm,'Ticketland');assert.equal(R.x,'How do I get iron for my first factory?');
  assert.equal((await db.doc('support/'+t1).get()).get('hr'),t1);
  assert.ok((await mtBells(m.uid)).some(b=>b.ev==='new'&&b.hr===t1),'the mentors hear of it');
  assert.equal((await civic(p,{op:'mtMine'})).open,0,'not one of the player’s five');
  // the desk lists it; the mentor takes and answers it: the answer is on the ticket too, as the team's word, waiting for the player
  assert.ok((await civic(m,{op:'mtDesk',refresh:true})).queue.some(q=>q.id===t1&&q.src==='ticket'));
  await civic(m,{op:'mtTake',id:t1});
  await civic(m,{op:'mtAnswer',id:t1,x:'Build Ore Pits on hills; the iron comes from there.'});
  const T=(await db.doc('support/'+t1).get()).data(),last=T.m.at(-1);
  assert.equal(T.st,'open');assert.equal(T.w,'p');assert.equal(last.a,'s');assert.equal(last.mt,1);assert.equal(last.by,m.uid);
  assert.match(last.x,/an Edictum Mentor, answered on the Mentor Desk:\n\nBuild Ore Pits on hills/);
  // another topic stays with the team alone
  const t2=await ticket(p,'bug','The map does not load on my phone.');
  assert.equal((await civic(p,{op:'mtTicket',id:t2})).linked,false);
  // the sweep links a play ticket the page did not; not an old one, nor one the server opened itself
  const t3=await ticket(o,'play','Where do I find the market to sell my goods?');
  const t4=await ticket(o,'play','An old question about the market.',{t:now-20*DAY});
  const t5=await ticket(o,'play','A help request sent on to the team.',{src:'mentor',hr:'x'});
  await db.doc('mentorSweep/last').set({t:0,th:Date.now()});
  await civic(m,{op:'mtDesk',refresh:true});
  assert.equal((await mtReq(t3))?.src,'ticket','linked by the sweep');assert.equal((await db.doc('support/'+t3).get()).get('hr'),t3);
  assert.equal(await mtReq(t4),undefined,'not an old one');assert.equal(await mtReq(t5),undefined,'not the server’s own');assert.equal(await mtReq(t2),undefined,'not another topic');
  // a day with no answer: the ticket is with the team already, so no second one
  await db.doc('helpReq/'+t3).update({t:Date.now()-25*3600000,due:Date.now()-1000});
  await db.doc('mentorSweep/last').set({t:0,th:Date.now()});
  await civic(o,{op:'mtMine'});
  R=await mtReq(t3);assert.equal(R.st,'team');assert.equal(R.sup,t3);assert.match(R.msgs.at(-1).x,/support ticket is with the Edictum team/);
  assert.equal((await db.collection('support').where('hr','==',t3).get()).size,1,'no second ticket');
});

test('Mentors: the sweep sends a request back to the queue after 12 hours, to the team after a day, closes a quiet week; Mentor of the Month; idle mentors; closed accounts',async()=>{
  const p=await player(true),m=await mentor(),H=3600000,now=Date.now();
  const seed=async o=>{const ref=db.collection('helpReq').doc();
    await ref.set({by:p.uid,nm:'Sweepland',reg:'meridian',lang:'en',topic:'econ',x:'A question for the sweep',aw:'m',src:'page',msgs:[{a:'p',by:p.uid,x:'A question for the sweep',t:o.t}],la:o.t,...o,due:now-1000});return ref.id;};
  const held=await seed({t:now-13*H,st:'claimed',m:m.uid,mnm:'M',mr:'mentor',ct:now-13*H});
  const lone=await seed({t:now-25*H,st:'open'});
  const quiet=await seed({t:now-9*DAY,st:'answered',aw:'p',at:now-8*DAY,m:m.uid,mnm:'M',mr:'mentor',ct:now-9*DAY,msgs:[{a:'p',x:'q',t:now-9*DAY},{a:'m',by:m.uid,x:'a',t:now-8*DAY}]});
  const chat=await seed({t:now-25*H,st:'claimed',src:'chat',m:m.uid,mnm:'M',mr:'mentor',ct:now-25*H,aw:'p'});
  const fresh=await seed({t:now-H,st:'open'});                            // its due is wrong: the sweep only puts it right
  // last month's counts, and two mentors away from the desk: one warned 8 days ago, one not yet
  const d=new Date(now),last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,1)).toISOString().slice(0,7);
  await db.doc('mentorStats/'+m.uid).set({mon:{[last]:{th:40,s:3,a:9}},last:now});
  await db.doc('mentorMonth/current').delete();
  const gone=await mentor(),away=await mentor();
  await db.doc('mentors/'+gone.uid).update({t:now-60*DAY});await db.doc('mentorStats/'+gone.uid).set({last:now-40*DAY,rem:now-8*DAY});
  await db.doc('mentors/'+away.uid).update({t:now-31*DAY});
  await db.doc('mentorSweep/last').set({t:0,th:0});                        // due now, and the hourly part too
  await civic(p,{op:'mtMine'});
  assert.ok((await db.doc('mentorSweep/last').get()).get('t')>=now,'at most once a minute from here');
  let R=await mtReq(held);assert.equal(R.st,'open');assert.equal(R.m,undefined);assert.equal(R.aw,'m');assert.match(R.msgs.at(-1).x,/12 hours/);assert.equal(R.due,R.t+DAY);
  assert.ok((await mtBells(m.uid)).some(b=>b.ev==='returned'&&b.hr===held));
  R=await mtReq(lone);assert.equal(R.st,'team');assert.equal(R.esc.auto,true);assert.equal(R.esc.by,'system');assert.ok(R.sup);assert.equal(R.due,undefined);
  const T=(await db.doc('support/'+R.sup).get()).data();assert.equal(T.src,'mentor');assert.equal(T.hr,lone);assert.equal(T.by,p.uid);
  assert.ok((await mtBells(p.uid)).some(b=>b.ev==='team'&&b.hr===lone));
  R=await mtReq(quiet);assert.equal(R.st,'closed');assert.match(R.msgs.at(-1).x,/a week with no reply/);assert.equal(R.due,undefined);
  R=await mtReq(chat);assert.equal(R.st,'closed');assert.equal(R.sup,undefined,'nobody asked the team about a chat line');
  R=await mtReq(fresh);assert.equal(R.st,'open');assert.equal(R.due,R.t+DAY);
  const MM=(await db.doc('mentorMonth/current').get()).data();
  assert.equal(MM.m,last);assert.equal(MM.uid,m.uid);assert.equal(MM.th,40);assert.equal(MM.s,3);assert.equal(MM.a,9);assert.equal(MM.nm,'Mentor '+m.uid.slice(0,6));
  assert.deepEqual((await db.doc('mentorMonth/'+last).get()).data(),MM);
  assert.ok((await mtLetters(m.uid)).some(x=>x.k==='motm'&&x.m===last));
  assert.equal((await db.doc('mentors/'+gone.uid).get()).exists,false,'away 37 days after a warning: no longer a mentor');
  assert.ok((await mtLetters(gone.uid)).some(x=>x.k==='lapsed'));
  assert.ok((await db.collection('adminAudit').where('target','==',gone.uid).get()).docs.some(s=>s.get('action')==='mentor_lapsed'&&s.get('actor')==='system'));
  assert.ok((await db.doc('mentors/'+away.uid).get()).exists);assert.ok((await db.doc('mentorStats/'+away.uid).get()).get('rem'));
  assert.ok((await mtLetters(away.uid)).some(x=>x.k==='reminder'));
  // a closed account: the requests it asked go, those it held go back to the queue
  const p3=await player(true),m3=await mentor(),c=await civic(p3,{op:'mtAsk',topic:'look',x:'How do I change my flag colours?'});
  await civic(m3,{op:'mtTake',id:c.id});await db.doc('mentorDuty/'+m3.uid).set({on:true,t:new Date()});
  await db.doc('nations/'+m3.uid).delete();await account(m3,{op:'close'});
  assert.equal((await db.doc('mentors/'+m3.uid).get()).exists,false);assert.equal((await db.doc('mentorDuty/'+m3.uid).get()).exists,false);
  assert.equal((await db.doc('mentorStats/'+m3.uid).get()).exists,false);
  R=await mtReq(c.id);assert.equal(R.st,'open');assert.equal(R.m,undefined);assert.match(R.msgs.at(-1).x,/stepped down/);
  await db.doc('nations/'+p3.uid).delete();await account(p3,{op:'close'});
  assert.equal((await db.doc('helpReq/'+c.id).get()).exists,false);
});

test('Mentors: an admin or a moderator never is Mentor of the Month, and an award already given to one is chosen again, once',async()=>{
  const boss=await player(true),mod=await player(true),helper=await ambassador(),p=await player(true),all=[boss,mod,helper];
  await auth.setCustomUserClaims(boss.uid,{admin:true});await auth.setCustomUserClaims(mod.uid,{mod:true});   // no staff/{uid} mark: the claim decides
  const d=new Date(),last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,1)).toISOString().slice(0,7),cur=db.doc('mentorMonth/current');
  const sweep=async()=>{await db.doc('mentorSweep/last').set({t:0,th:Date.now()});await civic(p,{op:'mtMine'});return (await cur.get()).data();};
  const won=async u=>(await mtLetters(u.uid)).filter(x=>x.k==='motm').length;
  await db.doc('mentorStats/'+boss.uid).set({mon:{[last]:{th:900,s:9,a:9}},last:Date.now()});
  await db.doc('mentorStats/'+mod.uid).set({mon:{[last]:{th:800,s:9,a:9}},last:Date.now()});
  await db.doc('mentorStats/'+helper.uid).set({mon:{[last]:{th:700,s:2,a:3}},last:Date.now()});
  // as December 2026 stood: the award went to the admin, before the rule (no v)
  await cur.set({m:last,uid:boss.uid,nm:'Boss',th:900,s:9,a:9,t:1});await db.doc('mentorMonth/'+last).set({m:last,uid:boss.uid,nm:'Boss',th:900,s:9,a:9,t:1});
  let M=await sweep();
  assert.equal(M.m,last);assert.equal(M.uid,helper.uid,'an ambassador may win');assert.equal(M.th,700);assert.equal(M.v,2);
  assert.deepEqual((await db.doc('mentorMonth/'+last).get()).data(),M,'the month’s own record is put right too');
  assert.deepEqual([await won(boss),await won(mod),await won(helper)],[0,0,1]);
  // settled: the next sweep leaves it alone
  assert.deepEqual(await sweep(),M);
  // an older award whose winner stands: marked with today's rules, and no second letter
  await cur.set({m:last,uid:helper.uid,nm:M.nm,th:700,s:2,a:3,t:1});
  M=await sweep();assert.equal(M.uid,helper.uid);assert.equal(M.v,2);assert.equal(await won(helper),1);
  await Promise.all(all.map(u=>db.doc('mentorStats/'+u.uid).delete()));
});
