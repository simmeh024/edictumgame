import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
const src=gameSource();
const between=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const context=vm.createContext({Object,Number,Math,Set,Map,Array,JSON,console,MAP:{T:[2,3,4,2,2]},BIOME:[2,5,6,4,1],isCoastal:c=>c===0,territory:()=>({list:[]}),myId:()=>'me',popNow:n=>n.pop,bldUnlockAt:()=>10,bTierLineKey:(k,t,ln)=>ln,bldUnlocked:(n,k)=>n.pop>=10,bldProblemX:()=>null,nationHas:()=>false,blkProblem:()=>null,lacking:()=>[],bCost:()=>({}),bGold:()=>0,bShort:()=>[],RES:[],IRON_DEP:[],CELL_RES:{oil:[]},depOf:()=>({}),pgAvailable:()=>true,fmtPopShort:p=>p+' million',cityState:T=>({agg:T.agg}),CX_UG_MAX:5,GRANARY_LEFT:[.6,.5,.4,.3,.2,0],FOOD_SPOIL:.1});
vm.runInContext(between('const BUILDINGS={','/* ── building tiers'),context);
vm.runInContext(between('const BTIER={','const TIER_ROMAN='),context);
vm.runInContext(between('function cxTerrain(ct){','function cxTerrainHTML(ct){'),context);
vm.runInContext(between('function buildProblem(n,ct,key,st){','/* A city whose hex'),context);
vm.runInContext(between('function foodSpoilAt(T,i){','const spoilPct='),context);
vm.runInContext(between('function tsUpgradeK(ct){','function cxUpQuote('),context);
vm.runInContext('this.data={BUILDINGS,BTIER,TS_TYPES,tsLine}',context);
const {BUILDINGS,BTIER,TS_TYPES,tsLine}=context.data;
const ct=(c,b=[])=>({c,hi:-1,done:[],prog:[],dist:[],rec:{b}});
test('six buildings each have two tier II choices and a 10 million requirement',()=>{
 assert.equal(Object.keys(TS_TYPES).length,6);
 for(const k of Object.keys(TS_TYPES)){
  assert.equal(Object.keys(BTIER[k][2].lines).length,2,k);
  const cell={tslodge:0,tsoasis:3,tsbeacon:0,tsobserv:2,tsmason:1,tsgrain:4}[k];
  assert.equal(context.buildProblem({pop:9},ct(cell),k,{}).k,'lock');
  assert.equal(context.buildProblem({pop:10},ct(cell),k,{}),null);
 }
});
test('specialties require the right terrain and one specialty per city including queued builds',()=>{
 assert.equal(context.buildProblem({pop:10},ct(1),'tslodge',{}).k,'need');
 assert.equal(context.buildProblem({pop:10},ct(0,[{k:'tsbeacon',d:999}]),'tslodge',{}).k,'have');
 assert.equal(context.buildProblem({pop:10},ct(0),'tslodge',{}),null);
});
test('upgrade speed and food spoilage use completed lines, and the reduction caps safely',()=>{
 const city={done:['tslodge'],tr:{tslodge:{t:2,ln:'managed'}}};assert.equal(context.tsUpgradeK(city),.95);
 assert.equal(context.tsUpgradeK({done:[],tr:city.tr}),1);
 assert.ok(Math.abs(context.foodSpoilAt({agg:[{gran:-1,tsFoodCut:.04}]},0)-.096)<1e-9);
 assert.equal(context.foodSpoilAt({agg:[{gran:5,tsFoodCut:.1}]},0),0);
});
