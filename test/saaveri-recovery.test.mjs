import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

test('Saaveri’s recovery is dated, validated and adds one ordinary NPC city',()=>{
  const html=gameSource();
  const section=html.slice(html.indexOf('/* Dhaluun: a manually activated Cloudspine event */'),html.indexOf('} /* end Dhaluun event */')+'} /* end Dhaluun event */'.length);
  const now=Date.now(),land=[23556,23893,23554,23218,23219,24229,23891,23557,23894,23220,24230,24231];
  const ctx=vm.createContext({Date,Map,Set,WeakMap,Number,Array,Error,Math,REG:{id:'cloudspine'},MAP_VER:6,mapSame:v=>v===5||v===6,TERR_AT:null,DAY:864e5,MAP:{N:25000,T:new Uint8Array(25000).fill(2)},window:{EDICTUM_PROBE:()=>{}},
    grow:()=>{},collectConquests:()=>({sig:'base',list:[]}),cvIndex:()=>({all:[],k:'base'}),connect:async()=>{},S:{},npcCities:()=>[],cityEpochKey:()=>'base',dcWallGeo:()=>{},DISPATCH_SOURCES:[],passForget:()=>{},terrCache:new Map(),atlasCache:new Map(),allNations:()=>[]});
  vm.runInContext(section,ctx);
  const base={v:1,reg:'cloudspine',by:'npc-cloudspine-dhaluun',map:6,t:now-10000,land:Array.from({length:120},(_,i)=>i+10),targets:[{id:'p',nm:'Player'}]};
  const saaveri={v:1,t:now-1000,fr:'player',land,city:24231};
  const api=ctx.window.EDICTUM_PROBE.dhaluunWall;
  api.install({...base,saaveri});
  assert.equal(ctx.collectConquests(null).list.length,12);
  assert.equal(api.cities('npc-cloudspine-saaveri')[0].nm,'Uus Kaabelun');
  ctx.TERR_AT=saaveri.t-1;
  assert.equal(ctx.collectConquests(ctx.TERR_AT).list.length,0);
  assert.equal(api.cities('npc-cloudspine-saaveri').length,0);
  ctx.TERR_AT=null;api.install({...base,saaveri:{...saaveri,land:land.slice(1)}});
  assert.equal(ctx.collectConquests(null).list.length,0);
  assert.equal(api.cities('npc-cloudspine-saaveri').length,0);
});
