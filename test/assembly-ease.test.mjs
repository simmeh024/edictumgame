/* Assembly round three (29 Nov 2026): a seat that votes without its member (standing instructions, a lent vote,
   holiday mode) and decisions for the region (motto, banner, day), in the engine the game and the server share. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemblyEngine} from '../functions/assembly-engine.js';
const now=Date.now(),DAY=86400000;
const record=(id,more={})=>({id,n:{name:id,reg:'meridian',founded:now-3*DAY,civicAt:now-2*DAY,s:{civil:50,econ:50,pol:50},flag:{c:['#123456']},asm:{r:'meridian',e:[],s:[],v:[]},...more}});
const at=(recs,L)=>assemblyEngine('meridian',recs,[L]).state(now).V;
const lock=(c,more={})=>({c,k:'res-'+c,ti:'A resolution',tx:'',cat:'env',g:0,by:'npc-vellmark',bn:'Vellmark',w:'n',lt:now,...more});
const row=(V,id)=>V.rows.find(r=>r.id===id);

test('a member’s own vote always beats its standing instruction and the vote it lends',()=>{
 const a=record('a'),b=record('b'),c=assemblyEngine('meridian',[a]).cycle(now),L=lock(c);
 a.n.asm.si={env:-1};a.n.asm.sit=now-DAY;a.n.asm.px={u:'b',t:now-DAY};b.n.asm.v=[{c,k:L.k,v:-1,t:now-10}];
 a.n.asm.v=[{c,k:L.k,v:1,t:now-5,x:'For the ducks'}];
 const r=row(at([a,b],L),'a');assert.equal(r.v,1);assert.equal(r.vb,undefined);assert.equal(r.x,'For the ducks');
});
test('a standing instruction votes for a seat whose member has not, and a repeal counts the other way',()=>{
 const a=record('a'),c=assemblyEngine('meridian',[a]).cycle(now);
 a.n.asm.si={env:1,trade:0};a.n.asm.sit=now-DAY;
 let r=row(at([a],lock(c)),'a');assert.equal(r.v,1);assert.equal(r.vb,'s');assert.ok(r.t>0,'it counts as a vote on record');
 r=row(at([a],lock(c,{rp:'old-env',rt:'Old'})),'a');assert.equal(r.v,-1,'for the subject is against its repeal');
 r=row(at([a],lock(c,{cat:'trade'})),'a');assert.equal(r.v,0);assert.equal(r.vb,'s');
 r=row(at([a],lock(c,{cat:'rights'})),'a');assert.equal(r.t,0,'no instruction on the subject: no vote');
 a.n.asm.sit=now+DAY;r=row(at([a],lock(c)),'a');assert.equal(r.t,0,'an instruction set after the moment counted does not count yet');
});
test('a lent vote follows the other member’s own vote, else its standing instruction, and never goes further',()=>{
 const a=record('a'),b=record('b'),d=record('d'),c=assemblyEngine('meridian',[a]).cycle(now),L=lock(c);
 a.n.asm.px={u:'b',t:now-DAY};
 b.n.asm.v=[{c,k:L.k,v:-1,t:now-100}];
 let r=row(at([a,b,d],L),'a');assert.equal(r.v,-1);assert.equal(r.vb,'p');assert.equal(r.pf,'b');
 b.n.asm.v=[];b.n.asm.si={env:1};b.n.asm.sit=now-DAY;
 r=row(at([a,b,d],L),'a');assert.equal(r.v,1,'the member followed votes by its standing instruction');
 b.n.asm.si=null;b.n.asm.px={u:'d',t:now-DAY};d.n.asm.v=[{c,k:L.k,v:-1,t:now-100}];
 r=row(at([a,b,d],L),'a');assert.equal(r.t,0,'b lends its own vote to d, but a follows only b');
 a.n.asm.si={env:1};a.n.asm.sit=now-DAY;
 r=row(at([a,b,d],L),'a');assert.equal(r.v,1);assert.equal(r.vb,'s','nothing from the member followed: its own instruction');
 b.n.asm.px=null;a.n.asm.px={u:'a',t:now-DAY};r=row(at([a,b,d],L),'a');assert.equal(r.vb,'s','following itself is ignored');
});
test('a lent vote follows only a member: one that resigned leaves the seat to its own instruction',()=>{
 const a=record('a'),b=record('b'),c=assemblyEngine('meridian',[a]).cycle(now),L=lock(c);
 a.n.asm.px={u:'b',t:now-DAY};b.n.asm.v=[{c,k:L.k,v:-1,t:now-100}];b.n.asm.o=now-DAY;
 let r=row(at([a,b],L),'a');assert.equal(r.t,0);
 b.n.civicAt=0;b.n.asm.o=undefined;r=row(at([a,b],L),'a');assert.equal(r.t,0,'nor one without a seat at all');
});
test('on holiday, a seat with nothing else to go on abstains; back from holiday, it does not',()=>{
 const a=record('a',{away:{a:now-DAY,b:now+DAY}}),c=assemblyEngine('meridian',[a]).cycle(now),L=lock(c);
 let r=row(at([a],L),'a');assert.equal(r.v,0);assert.equal(r.vb,'h');assert.ok(r.t>0);
 a.n.asm.si={env:-1};a.n.asm.sit=now-DAY;r=row(at([a],L),'a');assert.equal(r.v,-1,'a standing instruction comes first');
 const back=record('b',{away:{a:now-3*DAY,b:now-DAY}});r=row(at([back],L),'b');assert.equal(r.t,0);
});
test('the Delegate’s weight goes with its seat’s vote however it is cast, and the count adds it up',()=>{
 const del=record('del'),others=[...Array(4)].map((_,i)=>record('m'+i));
 for(const o of others)o.n.asm.e=[{i:'del',t:now-DAY}];
 del.n.asm.si={env:1};del.n.asm.sit=now-DAY;
 const c=assemblyEngine('meridian',[del]).cycle(now),V=at([del,...others],lock(c)),r=row(V,'del');
 assert.equal(r.vb,'s');assert.equal(r.w,5);assert.ok(V.y>=5);
});
test('decisions for the region never enter the rulebook, and carry the banner or the day to the vote',()=>{
 const e=assemblyEngine('meridian',[]);
 for(const cat of ['regmotto','regbanner','regday','regscript']){const s=e.bookStep([],{c:1,k:'k',ti:'Steady as the Hills',cat,g:0,f:1,ok:1,by:'x'});assert.deepEqual(s.bk,[]);}
 assert.equal(e.cats.regmotto.rd,'mo');assert.equal(e.cats.regbanner.rd,'fl');assert.equal(e.cats.regday.rd,'dy');assert.equal(e.cats.regscript.rd,'sc');
 const a=record('a'),b=record('b'),c=e.cycle(now)+1;
 a.n.asm.p={t:now-1000,ti:'Under One Banner',tx:'One flag for the region.',c:'regbanner',g:0,bf:'b',bfn:'b'};
 let L=assemblyEngine('meridian',[a,b]).pick(c,new Set());assert.equal(L.cat,'regbanner');assert.equal(L.bf,'b');
 a.n.asm.p={t:now-1000,ti:'One Region, One Hand',tx:'One script for the region.',c:'regscript',g:0,bf:'b',bfn:'b'};
 L=assemblyEngine('meridian',[a,b]).pick(c,new Set());assert.equal(L.cat,'regscript');assert.equal(L.bf,'b');assert.equal(L.bfn,'b');
 a.n.asm.p={t:now-1000,ti:'Founders’ Day',tx:'A day for the region.',c:'regday',g:0,dy:{m:3,d:21}};
 L=assemblyEngine('meridian',[a,b]).pick(c,new Set());assert.deepEqual(L.dy,{m:3,d:21});
 a.n.asm.p={t:now-1000,ti:'Founders’ Day',tx:'A day for the region.',c:'regday',g:0,dy:{m:2,d:30}};
 L=assemblyEngine('meridian',[a,b]).pick(c,new Set());assert.equal(L.dy,undefined,'a day that does not exist is not carried');
});
test('now and then, with nothing proposed, a computer nation tables a motto or a day for the region',()=>{
 const e=assemblyEngine('meridian',[]),c0=e.cycle(now);let rd=0,n=0;
 for(let c=c0;c<c0+180;c++){const L=e.pick(c,new Set());if(!L)continue;n++;if(e.cats[L.cat].rd){rd++;assert.ok(['regmotto','regday'].includes(L.cat));if(L.cat==='regday')assert.ok(L.dy&&L.dy.m>=1&&L.dy.m<=12);assert.ok(L.by.startsWith('npc-'));}}
 assert.ok(n>100);assert.ok(rd>=8&&rd<=40,`about one in nine (${rd} of ${n})`);
});
test('the server keeps the new political actions and the region’s identity',()=>{
 const src=readFileSync(new URL('../functions/civic.js',import.meta.url),'utf8');
 for(const op of ['endorseMany','standing','proxy'])assert.ok(src.includes(`'${op}'`),op);
 assert.match(src,/regionIdentity\/' \+ reg/);assert.match(src,/export function identityOf/);
 const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');assert.match(rules,/match \/regionIdentity\/\{reg\} \{\s*allow read: if true;\s*allow write: if false;/);
 const idx=readFileSync(new URL('../functions/index.js',import.meta.url),'utf8');assert.match(idx,/new FieldPath\('vb', uid\)/,'account deletion scrubs how a seat voted');
});
