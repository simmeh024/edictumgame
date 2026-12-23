import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

test('Haalesh’s dated expansion grants 25 hexes and one coastal town',()=>{
  const html=gameSource();
  const section=html.slice(html.indexOf('/* Dhaluun: a manually activated Cloudspine event */'),html.indexOf('} /* end Dhaluun event */')+'} /* end Dhaluun event */'.length);
  const now=Date.now(),land=[58518,58519,57839,57503,57504,58176,57838,57502,57165,57166,58175,57837,57501,57164,56828,56829,56830,58174,57836,57500,57163,56827,56490,56491,56492];
  const ctx=vm.createContext({Date,Map,Set,WeakMap,Number,Array,Error,Math,REG:{id:'cloudspine'},MAP_VER:6,mapSame:v=>v===5||v===6,TERR_AT:null,DAY:864e5,MAP:{N:70000,T:new Uint8Array(70000).fill(2)},window:{EDICTUM_PROBE:()=>{}},grow:()=>{},collectConquests:()=>({sig:'base',list:[]}),cvIndex:()=>({all:[],k:'base'}),connect:async()=>{},S:{},npcCities:()=>[],cityEpochKey:()=>'base',dcWallGeo:()=>{},DISPATCH_SOURCES:[],passForget:()=>{},terrCache:new Map(),atlasCache:new Map(),allNations:()=>[]});
  vm.runInContext(section,ctx);
  const base={v:1,reg:'cloudspine',by:'npc-cloudspine-dhaluun',map:6,t:now-10000,land:Array.from({length:120},(_,i)=>i+10),targets:[{id:'p',nm:'Player'}]};
  const haaleshExpansion={v:1,t:now-1000,land,city:58519};
  const api=ctx.window.EDICTUM_PROBE.dhaluunWall;
  api.install({...base,haaleshExpansion});
  const grants=ctx.collectConquests(null).list;
  assert.equal(grants.length,25);assert.ok(grants.every(e=>e.haaleshGrant&&e.o==='npc-cloudspine-haalesh'));
  assert.equal(api.cities('npc-cloudspine-haalesh')[0].nm,'Vaarhaven');
  ctx.TERR_AT=haaleshExpansion.t-1;
  assert.equal(ctx.collectConquests(ctx.TERR_AT).list.length,0);
  assert.equal(api.cities('npc-cloudspine-haalesh').length,0);
  ctx.TERR_AT=null;api.install({...base,haaleshExpansion:{...haaleshExpansion,land:land.slice(1)}});
  assert.equal(ctx.collectConquests(null).list.length,0);
  assert.equal(api.cities('npc-cloudspine-haalesh').length,0);
});
