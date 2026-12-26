import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import { gameSource } from '../game/source.mjs';
const stub=readFileSync(new URL('../src/stub.js',import.meta.url),'utf8');
const game=gameSource();
function boot({theme,hostTheme,blocked=false,nation=true}={}){
  const attrs=new Map(hostTheme?[['data-theme',hostTheme]]:[]),classes=new Set(),timers=new Map();let id=0,time=0,writes=0;
  const stored=new Map([['statehood.theme',theme],['statehood.nation.v1',nation?'{}':null]]);
  const root={getAttribute:k=>attrs.get(k)||null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
  const p={set textContent(v){writes++;},setAttribute(){}};
  const ctx=vm.createContext({document:{documentElement:root,querySelectorAll:()=>[p]},localStorage:{getItem:k=>{if(blocked)throw Error('blocked');return stored.get(k);}},
    setTimeout:(f,ms)=>{const key=++id;timers.set(key,{f,at:time+ms});return key;},clearTimeout:k=>timers.delete(k),addEventListener(){}});
  ctx.window=ctx;vm.runInContext(stub,ctx);
  return {ctx,attrs,classes,stored,writes:()=>writes,advance(ms){time+=ms;for(const [key,t] of [...timers])if(t.at<=time){timers.delete(key);t.f();}}};
}
test('the saved theme is applied before game download and loading feedback is delayed briefly',()=>{
  const b=boot({theme:'dark'});
  assert.equal(b.attrs.get('data-theme'),'dark');assert.equal(b.ctx.__edictum.hostTheme,null);
  assert.ok(b.classes.has('ed-back'));assert.ok(b.classes.has('ed-boot-pending'));
  b.advance(349);assert.ok(b.classes.has('ed-boot-pending'));
  b.advance(1);assert.ok(!b.classes.has('ed-boot-pending'));
});
test('a returning player\'s loading screen never waits for that timer, which the game holds up by running',()=>{
  const css=readFileSync(new URL('../build.py',import.meta.url),'utf8').match(/'(\.ed-boot-pending[^']*)<\/style>'/)[1];
  assert.equal(css,'.ed-boot-pending .home-static .boot-load{visibility:hidden}');
});
test('a fast game render cancels the loading-screen reveal',()=>{
  const b=boot();b.advance(100);b.ctx.__edictum.painted();
  assert.ok(!b.classes.has('ed-boot-pending'));b.advance(1000);assert.ok(!b.classes.has('ed-boot-pending'));
});
test('Automatic theme still follows the system or original host after an early saved preference',()=>{
  for(const hostTheme of [null,'light']){
    const b=boot({theme:'dark',hostTheme});
    const start=game.indexOf('function applyTheme('),end=game.indexOf('\nfunction setTheme(',start);
    vm.runInContext(game.match(/const HOST_THEME=.*;/)[0]+'\n'+game.slice(start,end)+'\napplyTheme("auto");',b.ctx);
    assert.equal(b.attrs.get('data-theme')||null,hostTheme);
  }
});
test('blocked storage preserves startup and a failed download reveals one actionable message',async()=>{
  const b=boot({blocked:true});assert.ok(!b.classes.has('ed-back'));
  b.ctx.__edictum.bootError();b.ctx.__edictum.bootError();assert.equal(b.writes(),1);
  assert.ok(!b.classes.has('ed-boot-pending'));
  assert.equal(b.ctx.__edictum.settle(null),true);assert.equal(await b.ctx.claude.use('db'),null);
});
test('the festive logos come on their days of every year, by the local date',()=>{
  const {festOn}=boot().ctx.__edictum;
  const on=(y,m,d)=>festOn(new Date(y,m-1,d,12));
  assert.equal(on(2026,11,30),'');assert.equal(on(2026,12,1),'christmas');assert.equal(on(2026,12,7),'christmas');
  assert.equal(on(2026,12,26),'christmas');assert.equal(on(2026,12,27),'');assert.equal(on(2026,12,30),'');
  assert.equal(on(2026,12,31),'newyear');assert.equal(on(2027,1,1),'newyear');assert.equal(on(2027,1,2),'');
  assert.equal(on(2027,2,13),'');assert.equal(on(2027,2,14),'valentine');assert.equal(on(2027,2,15),'');
  assert.equal(on(2027,7,3),'');assert.equal(on(2027,7,4),'independence');assert.equal(on(2027,7,5),'');
  assert.equal(on(2027,9,14),'');assert.equal(on(2027,9,15),'mexico');assert.equal(on(2027,9,16),'mexico');assert.equal(on(2027,9,17),'');
  assert.equal(on(2031,12,25),'christmas');assert.equal(on(2032,2,14),'valentine');assert.equal(on(2032,7,4),'independence');
});
