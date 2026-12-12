// Field traces (Operation Initium Maxima, idea 2): where the page's scripts came from, the device in three words, and the
// region's rebuild, sampled. Fixed words and counts only; perfTrace sends nothing without the player's Allow
// (test/perf-e2e.mjs checks the traces in a browser).
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8'),game=gameSource();
const slice=(from,to)=>{const i=shim.indexOf(from);assert.ok(i>=0,from);const j=shim.indexOf(to,i);assert.ok(j>i,to);return shim.slice(i,j);};
const code=slice('  function cacheState(re) {','  /* a page change in the game (game/edictum.html, page_switch):');
function kit({entries=[],nav={}}={}){
  const sent=[],c=vm.createContext({PF:{},E:{},navigator:nav,Infinity,Number,Math,
    performance:{getEntriesByType:t=>t==='resource'?entries:[]},perfTrace:(name,start,ms,m,a)=>sent.push({name,m,a})});
  vm.runInContext(code+'\nthis.cacheState=cacheState;this.deviceClass=deviceClass;',c);
  return {c,sent};
}
const GAME=/\/assets\/game\.[0-9a-f]+\.js$/;

test('where the game script came from: the cache, checked again, the network, or unknown',()=>{
  const at=(e)=>kit({entries:[{name:'https://x/assets/maps.1.js',transferSize:9,decodedBodySize:9,encodedBodySize:9},{name:'https://x/assets/game.9cddfe9146.js',...e}]}).c.cacheState(GAME);
  assert.equal(at({transferSize:0,encodedBodySize:2730000,decodedBodySize:10340000}),'cache');
  assert.equal(at({transferSize:310,encodedBodySize:2730000,decodedBodySize:10340000}),'revalidated');
  assert.equal(at({transferSize:2730400,encodedBodySize:2730000,decodedBodySize:10340000}),'network');
  assert.equal(at({transferSize:0,encodedBodySize:2730000,decodedBodySize:10340000,workerStart:812.4}),'worker','through the service worker (src/push-sw.js)');
  assert.equal(at({transferSize:0,encodedBodySize:2730000,decodedBodySize:10340000,workerStart:0}),'cache','no worker in the way');
  assert.equal(at({encodedBodySize:2730000,decodedBodySize:10340000}),'unknown','a browser that gives no transfer size');
  assert.equal(at({transferSize:0,encodedBodySize:0,decodedBodySize:0}),'unknown','no sizes (another origin)');
  assert.equal(kit().c.cacheState(GAME),'unknown','not loaded');
});

test('the device in three words',()=>{
  const d=nav=>kit({nav}).c.deviceClass();
  assert.equal(d({}),'unknown');
  assert.equal(d({deviceMemory:2,hardwareConcurrency:8}),'low');
  assert.equal(d({hardwareConcurrency:4}),'low');
  assert.equal(d({deviceMemory:4,hardwareConcurrency:8}),'mid');
  assert.equal(d({hardwareConcurrency:6}),'mid');
  assert.equal(d({deviceMemory:8,hardwareConcurrency:8}),'high');
});

test('the region’s rebuild: the first of a visit, then one in ten, at most 12, sizes in words',()=>{
  const {c,sent}=kit();
  for(let i=0;i<200;i++)c.E.regionTrace(10,25,i<100?40:400,i===0?'real':'test');
  assert.equal(sent.length,12);
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0])),{name:'region_apply',m:{records:40},a:{records:'25-99',region:'real',first:'yes'}});
  assert.equal(sent[1].a.first,'no');assert.equal(sent[1].a.region,'test');
  assert.equal(sent[11].a.records,'250-plus');
  const k=kit();for(const [n,w] of [[0,'under-25'],[24,'under-25'],[25,'25-99'],[249,'100-249'],[250,'250-plus']]){k.c.PF.regions=0;k.c.PF.regionsSent=0;k.c.E.regionTrace(0,1,n,'real');assert.equal(k.sent.at(-1).a.records,w,String(n));}
  const z=kit();z.c.E.regionTrace(0,-1,5,'real');z.c.E.regionTrace(0,61000,5,'real');z.c.E.regionTrace(-1,5,5,'real');z.c.E.regionTrace(0,5,NaN,'real');
  assert.equal(z.sent.length,0,'nothing odd is sent');
});

test('start-up carries the three new words, five attributes in all (Firebase allows five)',()=>{
  const call=shim.slice(shim.indexOf("perfTrace('game_start'"),shim.indexOf('});',shim.indexOf("perfTrace('game_start'")));
  for(const k of ['account:','visit:','game: cacheState(','content: cacheState(','device: deviceClass()'])assert.ok(call.includes(k),k);
});

test('the game times every rebuild of the region through sharedTimed',()=>{
  assert.equal(game.match(/sharedNow\(\)/g).length,1,'only sharedTimed calls sharedNow');
  assert.equal(game.match(/sharedTimed\(\)/g).length,3);
  assert.match(game,/const sharedTimed=\(\)=>\{const t0=performance\.now\(\);sharedNow\(\);try\{const E=window\.__edictum;if\(E&&typeof E\.regionTrace==='function'\)E\.regionTrace\(t0,performance\.now\(\)-t0,/);
});
