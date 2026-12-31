// The first route to another region (31 December 2026): when the game asks the server, and how the line is drawn. What the
// server checks is in civic.test.mjs ("the first route to another region"). Run with: node --test test/first-route.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gameSource} from '../game/source.mjs';
import {rcRouteText,rcFarAt,rcLinkAt,RC_OPS} from '../functions/regionchat.js';

const PART=readFileSync(new URL('../game/parts/js/2026-12-31-first-route.js',import.meta.url),'utf8');
const src=gameSource(),fn=name=>{const i=src.indexOf('function '+name+'(');assert.ok(i>0,name);return src.slice(i,src.indexOf('\n}\n',i)+2);};
const HOUR=36e5,DAY=864e5,J=x=>JSON.parse(JSON.stringify(x)),tick=()=>new Promise(r=>setImmediate(r));

function world({answer=()=>({ok:true,id:'x'})}={}){
  const ctx=vm.createContext({console,Date,Math,JSON,Number,String,Object,Array,Map,Promise,H:{asked:[],win:{},ls:{},answer}});
  vm.runInContext(`
    const DAY=${DAY},OBS=false,PV=false,REG={id:'meridian'},WORLD_AT={meridian:[1],mistral:[2],wildwood:[3],terra:[4]},REG_BY_ID={mistral:{id:'mistral',name:'Mistral Sea'},wildwood:{id:'wildwood',name:'The Wildwood'}};
    const S={uid:'me',mode:'world',db:{},nation:{name:'Eternia',air:[]}},WG={docs:new Map()},RGC={menu:'',goto:'',ask:null};
    const window={addEventListener(t,f){H.win[t]=f;}};function setTimeout(f){H.run=f();}
    const myId=()=>'me',wgLive=V=>V.st==='active',wgMine=id=>[...WG.docs.values()].filter(V=>V.a===id||V.b===id);
    function rgcLS(k,v){if(v===undefined)return H.ls[k]??null;H.ls[k]=String(v);}
    async function rgcCivic(d){H.asked.push(d);return H.answer(d);}
    const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'),fmtDate=()=>'day',fmtTime=()=>'time',CT_CAT={},RGC_RX=[['up','👍','Agree']],rgcText=x=>esc(x),rgcRxs=()=>'<rx/>',rgcAsk=()=>'<ask/>';
    const RGC_GEAR_SVG='<svg class="gear"></svg>';
    ${fn('rgcCastLine')}
    function rgcLine(){return 'line';}function rgcLineOf(d,w){return {id:d.id,a:d.data().a,nm:d.data().nm,x:d.data().x,sys:''};}
    ${PART}
    this.G={S,WG,RT,rtMine,rtAsk,rgcLine:(...a)=>rgcLine(...a),rgcLineOf:(...a)=>rgcLineOf(...a),RGC,RGC_GEAR_SVG};`,ctx);
  return Object.assign(ctx.G,{H:ctx.H,saved:async()=>{ctx.H.win['edictum:saved']();await ctx.H.run;await tick();}});
}
const far=(rg,t,reg='meridian')=>({id:'air-'+rg,k:'far',a:1,t,reg,rg,to:'npc'});

test('a route is a long-haul flight, or a flight or trade by a World Gateway that this nation asked for and the other accepted',()=>{
  const G=world(),now=Date.now(),V=(id,v)=>G.WG.docs.set(id,{k:'fly',a:'me',b:'you',ra:'meridian',rb:'terra',st:'active',at:now-5,...v});
  G.S.nation.air=[far('mistral',now-9),{id:'air-own',k:'own',a:1,b:2,t:now-9,reg:'meridian'},far('wildwood',now-9,'terra'),far('nowhere',now-9)];
  assert.deepEqual(J(G.rtMine(G.S.nation,now)),{mistral:now-9});
  V('offer',{st:'offered',at:0});V('twin',{k:'twin'});V('cons',{k:'cons'});V('aid',{k:'aid'});V('theirs',{a:'you',b:'me',ra:'terra',rb:'meridian'});
  assert.deepEqual(J(G.rtMine(G.S.nation,now)),{mistral:now-9},'nothing else counts');
  V('deal',{k:'deal'});V('late',{at:now-1});assert.deepEqual(J(G.rtMine(G.S.nation,now)),{mistral:now-9,terra:now-5},'the earliest one');
  G.S.nation.air=[far('mistral',now-8*DAY)];assert.equal(G.rtMine(G.S.nation,now).mistral,undefined,'a week at most');
});

test('the game asks once for each route, after a save; what did not reach the server is asked again at a later save',async()=>{
  const now=Date.now();let G=world();await G.saved();assert.deepEqual(G.H.asked,[],'no route, no question');
  G.S.nation.air=[far('mistral',now-9),far('wildwood',now-8)];await G.saved();
  assert.deepEqual(J(G.H.asked),[{op:'rcRoute',rg:'mistral'},{op:'rcRoute',rg:'wildwood'}]);
  await G.saved();assert.equal(G.H.asked.length,2,'answered: not asked again');
  G.S.nation.air=[far('mistral',now-2)];await G.saved();assert.equal(G.H.asked.length,3,'a route opened anew');
  /* a refusal is final, a lost connection is not */
  G=world({answer:()=>{throw Object.assign(new Error('no'),{details:{code:'banned'}});}});G.S.nation.air=[far('mistral',now-9)];await G.saved();G.RT.next=0;await G.saved();assert.equal(G.H.asked.length,1);
  G=world({answer:()=>{throw new Error('offline');}});G.S.nation.air=[far('mistral',now-9)];await G.saved();await G.saved();assert.equal(G.H.asked.length,1,'a minute between tries');
  G.RT.next=0;await G.saved();assert.equal(G.H.asked.length,2);
  /* a save that does not hold the route yet: five times at most */
  G=world({answer:()=>({ok:true,skip:'none'})});G.S.nation.air=[far('mistral',now-9)];for(let i=0;i<8;i++){G.RT.next=0;await G.saved();}assert.equal(G.H.asked.length,5);
});

test('the line is a card from the system: the nation, which its name opens, and the region',()=>{
  const G=world(),t=Date.now(),doc=v=>({id:'l1',data:()=>v}),v={a:'e1',nm:'Eternia',x:rcRouteText('Eternia','mistral'),t,sys:'rt',to:'mistral'};
  assert.equal(v.x,'Eternia is the first nation in this region to open a route to Mistral Sea.');
  const m={...G.rgcLineOf(doc(v),false),t};assert.equal(m.sys,'rt');assert.equal(m.to,'mistral');
  assert.equal(G.rgcLineOf(doc(v),'world').sys,'','only in a region’s chat');assert.equal(G.rgcLineOf(doc({...v,to:'constructor'}),false).sys,'','a region that does not exist is drawn as its words');
  const by=new Map([['e1',{id:'e1',n:{name:'New <Eternia>'}}]]);let h=G.rgcLine(m,false,by,'me',false);
  assert.match(h,/^<li class="rgc-l rgc-sys rgc-cast" data-id="l1"><p class="rgc-sh"><span>System · Air routes<\/span>/);assert.ok(!h.includes(G.RGC_GEAR_SVG));assert.match(h,/<svg viewBox="0 0 24 24"/);
  assert.match(h,/data-act="visit" data-id="e1">New &lt;Eternia><\/button> is the first nation in this region to open a route to <b>Mistral Sea<\/b>\.<\/p>/);
  h=G.rgcLine({...m,to:'wildwood'},false,new Map(),'e1',false);assert.match(h,/<b class="rgc-nm">Eternia<\/b> is the first nation in this region to open a route to <b>the Wildwood<\/b>\./);
  G.RGC.menu='l1';h=G.rgcLine(m,false,by,'me',false);assert.match(h,/data-rgc="react"/);assert.doesNotMatch(h,/del-ask/);assert.match(G.rgcLine(m,false,by,'me',true),/Remove the line/);
  assert.equal(G.rgcLine({sys:'',a:'x'},false,by,'me',false),'line','every other line as before');
});

test('what the server counts as a route, and since when',()=>{
  const n={air:[far('mistral',50),far('mistral',40),far('terra',10,'wildwood'),{k:'pax',reg:'meridian',rg:'mistral',t:5},null]};
  assert.equal(rcFarAt(n,'meridian','mistral',100),40);assert.equal(rcFarAt(n,'meridian','mistral',30),0,'not one to come');assert.equal(rcFarAt(n,'meridian','terra',100),0);assert.equal(rcFarAt(null,'meridian','terra',100),0);
  assert.equal(rcFarAt(n,'meridian','mistral',100,[{c:1,t:2}]),0,'from an Airport of tier III or IV');assert.equal(rcFarAt(n,'meridian','mistral',100,[{c:2,t:4}]),0);assert.equal(rcFarAt(n,'meridian','mistral',100,[{c:1,t:3}]),40);
  const L=[{k:'fly',a:'x',ra:'meridian',rb:'terra',at:30},{k:'deal',a:'y',ra:'meridian',rb:'terra',at:20},{k:'cons',a:'y',ra:'meridian',rb:'terra',at:1},{k:'fly',a:'y',ra:'terra',rb:'meridian',at:2},{k:'fly',a:'z',ra:'meridian',rb:'terra',at:0}];
  assert.equal(rcLinkAt(L,'meridian','terra',100,()=>true),20);assert.equal(rcLinkAt(L,'meridian','terra',100,a=>a==='x'),30);assert.equal(rcLinkAt(L,'meridian','terra',100,a=>a==='z'),0,'an offer nobody accepted');
  assert.ok(RC_OPS.includes('rcRoute'));
});
