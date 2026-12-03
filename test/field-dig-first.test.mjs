import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const src=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j);};
function load({mine={},others=[],ready=true}={}){
  const S={nation:mine,mode:'world'},ACH=[];
  const ctx=vm.createContext({S,worldHeardAt:ready?1:0,COL_BY_ID:{crown:{r:'l'},orb:{r:'l'},pot:{r:'c'}},
    allNations:()=>[...others,{id:'me',n:S.nation,me:true}],achYes:v=>v?1:0,
    achDef:(c,id,t,n,d,g,f,o)=>ACH.push({id,f}),Object,Array,Set,isFinite});
  vm.runInContext(cut('const digList=(n,k)=>','\nfunction digGiveSpare(')+'\n'+cut('function digRegionFinds(mine){','\nNORM_HOOKS.push(')+'\n'+cut("achDef('mus','mus-dig-first'",'\nachDef('),ctx);
  return {ctx,ach:ACH[0]};
}

test('a newly found legendary item is evaluated on the pending save, and stays eligible on later saves',()=>{
  const mine={dgT:{}},candidate={dgT:{crown:100}}, {ach,ctx}=load({mine,others:[{id:'rival',n:{dgT:{crown:200}}}]});
  assert.equal(ach.f({id:'me',me:true,n:mine}),0);assert.equal(ach.f({id:'me',me:true,n:candidate}),1);
  ctx.S.nation=candidate;assert.equal(ach.f({id:'me',me:true,n:structuredClone(candidate)}),1);
  assert.equal(ach.f({id:'rival',me:false,n:candidate}),0);
});

test('the first finder of each legendary item wins; later finds and ordinary items do not',()=>{
  const mine={dgT:{crown:200,pot:50}},rival={id:'a',n:{dgT:{crown:100}}};
  const {ach}=load({mine,others:[rival]});assert.equal(ach.f({id:'me',me:true,n:mine}),0);
  assert.equal(ach.f({id:'me',me:true,n:{dgT:{...mine.dgT,orb:300}}}),1);
});

test('equal timestamps have a consistent first finder, and gifts are not reported as finds',()=>{
  const mine={dgT:{crown:100,orb:200},dgG:['orb']},rival={id:'a',n:{dgT:{crown:100,orb:150}}};
  const {ctx,ach}=load({mine,others:[rival]});
  assert.equal(ctx.digFirsts().crown.x.id,'a');assert.equal(ctx.digFirsts().orb.x.id,'a');
  assert.equal(ach.f({id:'me',me:true,n:mine}),0);
  const second=load({mine:rival.n,others:[{id:'me',n:mine}]});
  assert.equal(second.ctx.digFirsts().crown.x.id,'me','ordering depends on ids, not list order');
});

test('the achievement waits for the region to load before it can be awarded',()=>{
  const mine={dgT:{crown:100}},{ctx,ach}=load({mine,ready:false});assert.equal(ach.f({id:'me',me:true,n:mine}),0);
  ctx.worldHeardAt=1;assert.equal(ach.f({id:'me',me:true,n:mine}),1);
});

test('accepting a gifted artefact records its origin through normalization',()=>{
  const mine={name:'Player'},S={nation:mine},item={id:'crown',t:20,x:{id:'friend',n:{name:'Friend'}}};let saved;
  const ctx=vm.createContext({S,COL_BY_ID:{crown:{id:'crown',set:'past'}},DIG_SPARE_MAX:12,DIG_SETS:['past'],DIG_SITES:[],DIG_LEN:[],DIG_SCH:{},
    digGiftsIn:()=>[item],digList:(n,k)=>Array.isArray(n[k])?n[k]:[],colOwned:()=>({}),clone:structuredClone,commit:n=>{saved=n;},render:()=>{},toast:()=>{},cap1:x=>x,colIn:()=> 'a crown',now:100,NORM_HOOKS:[],num0:x=>+x||0,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),Date});
  vm.runInContext(cut('function digTake(from,t){','\n/* ── the region\'s finds:')+'\n'+cut('NORM_HOOKS.push((n,d)=>{\n  const id=v=>typeof v===\'string\'&&v.length>0&&v.length<=200','\nNOTIF_SOURCES.push((n,now)=>{'),ctx);
  ctx.digTake('friend',20);assert.deepEqual([...saved.dgG],['crown']);assert.ok(saved.dgT.crown>0);
  const restored={};ctx.NORM_HOOKS[0](restored,saved);assert.deepEqual([...restored.dgG],['crown']);
});
