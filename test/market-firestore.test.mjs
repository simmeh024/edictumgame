import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { market } from '../functions/market.js';
const require=createRequire(new URL('../functions/package.json',import.meta.url));
const { initializeApp, deleteApp }=require('firebase-admin/app');
const { getFirestore }=require('firebase-admin/firestore');

test('Firestore serializes competing market acceptances and releases', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'run against the Firestore emulator');
  const app=initializeApp({projectId:'demo-edictum-market'},'market-test'), db=getFirestore(app);
  const prefix='m'+Date.now(), maker=prefix+'a', b=prefix+'b', c=prefix+'c';
  const terms={giveResource:'iron',giveAmount:15,wantResource:'goods',wantAmount:20};
  const oid=maker+'_offer123';
  const put=(uid, mkr)=>db.doc('nations/'+uid).set({reg:'meridian',j:JSON.stringify({name:uid,reg:'meridian',mkr})});
  const check=async(tx,who)=>{const saved=await tx.get(db.doc('nations/'+who.uid));return {saved,n:JSON.parse(saved.get('j')),generation:saved.createTime.toMillis()};};
  const call=(uid,d)=>market(db,{uid,registered:true},d,check);
  try{
    await Promise.all([put(maker,[{id:'offer123',role:'maker',resource:'iron',amount:15,terms,t:Date.now()}]),
      put(b,[{id:'payment1',role:'taker',offer:oid,resource:'goods',amount:20,t:Date.now()}]),
      put(c,[{id:'payment2',role:'taker',offer:oid,resource:'goods',amount:20,t:Date.now()}])]);
    await call(maker,{op:'marketPost',id:'offer123'});
    const results=await Promise.allSettled([call(b,{op:'marketAccept',offer:oid,id:'payment1'}),call(c,{op:'marketAccept',offer:oid,id:'payment2'})]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
    const offer=(await db.doc('nationMarket/'+oid).get()).data();
    const loser=offer.acceptedBy===b?c:b, loserId=loser===b?'payment1':'payment2';
    await call(loser,{op:'marketRelease',id:loserId});
    await assert.rejects(call(offer.acceptedBy,{op:'marketRelease',id:offer.acceptedReservation}));
    await assert.rejects(call(loser,{op:'marketAccept',offer:oid,id:loserId}));
  }finally{
    await Promise.all([maker,b,c].map(uid=>db.doc('nations/'+uid).delete()));
    await db.doc('nationMarket/'+oid).delete();
    await Promise.all([b+'_payment1',c+'_payment2'].map(id=>db.doc('marketReleases/'+id).delete()));
    await deleteApp(app);
  }
});
