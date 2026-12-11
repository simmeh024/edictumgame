// Giving up a colony (11 December 2026, game/edictum.html "giving up a colony"; docs/colony-end.md): a colony's land
// split hex by hex (given back to the nation it was taken from, let go, dropped, kept), the land credits that come back
// and those that are spent, when it cannot be done (the landing still ashore, wartime, a team's land), the cities,
// connections and stores, the record after it (claims, handovers and goodwill, conquests, connections, stockpile, the
// colony's own record, the log), the form's words, the bell of the nation the land went back to, the history's words,
// How to play, and city abandoning split so a colony's cities go in the same save (c3AbandonInto).
// Run with: npm run test:fx
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const code=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
const cut=(from,to)=>{const a=code.indexOf(from),b=code.indexOf(to,a+from.length);assert.ok(a>0&&b>a,'found '+from);return code.slice(a,b);};
const SEC=cut('/* ───────── giving up a colony (11 December 2026)','/* ───────── the World Assembly Council (functions/council.js');
const J=v=>JSON.parse(JSON.stringify(v));
const DAY=864e5,NOW=Date.UTC(2026,11,11,12),N=200,RES=['food','timber','iron','oil','goods'];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const list=a=>{a=a.filter(Boolean);if(a.length<2)return a[0]||'';if(a.length===2)return a[0]+' and '+a[1];return a.slice(0,-1).join(', ')+', and '+a[a.length-1];};
const costText=c=>RES.filter(r=>c&&c[r]).map(r=>c[r]+' '+r).join(', ');

/* the section with the rest of the game stubbed: me (index 0) and two other nations, B (1) and C (2) */
function load(over={}){
  const owner=new Int16Array(N).fill(-1),occ=new Uint8Array(N),orig=new Int16Array(N).fill(-1);
  const list_=[{id:'me',me:true,n:{name:'Saltholm'}},{id:'bb',n:{name:'Bevmark',log:[]}},{id:'cc',n:{name:'Corrowind',log:[]}}];
  const T={owner,occ,orig,list:list_,byId:{me:0,bb:1,cc:2}};
  const committed=[],toasts=[],clicks=[];
  const ctx={Math,Object,Number,String,Array,Set,Map,JSON,isFinite,Date:class extends Date{static now(){return NOW;}},
    DAY,RES,RELEASE_MS:DAY,GW_MAX:40,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),num0:v=>Number(v)||0,esc,list,costText,fmt1:v=>(Math.round(v*10)/10).toFixed(1),
    LND_TY:{t:'Trading Post',s:'Settlement',g:'Garrison'},lndStr:(s,k)=>typeof s==='string'?s.slice(0,k):'',
    lndList:n=>Array.isArray(n&&n.lnd)?n.lnd:[],lndCols:n=>Array.isArray(n&&n.cln)?n.cln:[],lndUpkeepOf:K=>({food:2+0.15*K.cells.length,goods:1+0.1*K.cells.length}),
    MP_TYPES:{road:{n:'Road',cost:{timber:4,goods:2},mins:30},sea:{n:'Shipping lane',cost:{goods:6},mins:20}},
    cellOf:loc=>loc==null?-1:loc,cityList:n=>(n&&n.cities)||[],cityLabel:(n,c)=>c.nm||'Capital',
    c3AbandonPlan:(cid)=>({lost:cid==='c1'?['Harbour']:[],back:cid==='c1'?{timber:10}:{},stop:[],queue:[],c:{id:cid}}),
    xpHeld:n=>new Set(((n&&n.xph)||[]).map(h=>h.c)),enemies:()=>[],stockLimit:(n,r,v)=>Math.min(v,1000),roundStock:s=>{const o={};for(const r of RES)o[r]=Math.round((s[r]||0)*10)/10;return o;},
    landName:c=>'Isle '+c,nameOf:id=>({bb:'Bevmark',cc:'Corrowind'})[id]||'',
    S:{nation:null},OBS:false,territory:()=>T,myId:()=>'me',lndGeo:()=>null,updateMapPanel(){},render(){},toast:t=>toasts.push(t),
    ensureCities:n=>n,clone:v=>JSON.parse(JSON.stringify(v)),commit:n=>{committed.push(n);ctx.S.nation=n;},stockNow:n=>({...n.stock}),
    c3AbandonInto:(n,n0,cid)=>{n.cities=n.cities.filter(x=>x.id!==cid);return {nm:cid,back:{},c:{id:cid}};},
    lndRtOpen(){return 'rt';},document:{addEventListener:(k,f)=>clicks.push(f)},logLine:()=> 'older',ST_LOG:{},NOTIF_K:{},NOTIF_SOURCES:[],
    HELP_EXT:[{k:'landing',t:'Landing parties and colonies',body:()=>'<p>Landing.</p>'}],allNations:()=>list_.map(x=>({...x})),window:{},
    ...over};
  ctx.globalThis=ctx;vm.createContext(ctx);
  vm.runInContext(SEC.replace(/^const /gm,'var ').replace(/^let /gm,'var '),ctx);
  return {ctx,T,committed,toasts,clicks};
}
/* a colony at cells, with the record n */
const colony=(cells,over={})=>({col:{id:'v1',c:cells[0],t:NOW-30*DAY,ty:'t',h:5,d:20,nm:'Corrow Landing',...over},k:0,cells,joined:false,lost:false,city:null});

test('the rules: a quarter of the landing comes home; goodwill as a peace that returns land',()=>{
  const {ctx}=load();
  assert.equal(ctx.CLE_RULES.back,0.25);assert.equal(ctx.CLE_RULES.gw,8);
  assert.equal(ctx.cleHrs(),'24 hours');
});

test('the land, hex by hex: taken from a nation here goes back to it, claimed is let go, taken from nobody here is dropped, the rest stays',()=>{
  const {ctx,T}=load();
  for(const c of [10,11,12,13,14,15])T.owner[c]=0;T.owner[16]=1;
  T.occ[10]=1;T.orig[10]=2;T.occ[11]=1;T.orig[11]=2;T.occ[12]=1;T.orig[12]=1;T.occ[13]=1;T.orig[13]=-1;
  const n={claims:[{c:14,t:NOW-3600e3},{c:99,t:NOW}]};
  const sp=ctx.cleSplit(T,0,n,colony([10,11,12,13,14,15,16]));
  assert.deepEqual(J(sp.to),[{id:'cc',nm:'Corrowind',cells:[10,11]},{id:'bb',nm:'Bevmark',cells:[12]}],'grouped by the nation each was taken from');
  assert.deepEqual(J(sp.free),[14],'claimed');assert.deepEqual(J(sp.drop),[13],'taken from a nation no longer here');assert.deepEqual(J(sp.keep),[15],'neither: it stays');
  assert.ok(!sp.to.some(g=>g.cells.includes(16))&&!sp.keep.includes(16),'a hex no longer held is left out');
});

test('land credits: a claim of the last day comes back, an older one or a swap is spent, one paid for when claiming began is neither',()=>{
  const {ctx}=load();
  const n={lcgT:NOW-40*DAY,lswT:NOW-2*3600e3,claims:[{c:1,t:NOW-3600e3},{c:2,t:NOW-3*DAY},{c:3,t:NOW-2*3600e3},{c:4,t:NOW-50*DAY},{c:5,t:NOW-3600e3},{c:5,t:NOW-2*DAY}]};
  assert.deepEqual(J(ctx.cleCredits(n,[1,2,3,4,5],NOW)),{back:1,spent:3},'1 back; 2 old, 3 a swap, 5 claimed twice, once long ago; 4 paid at the switch');
  assert.deepEqual(J(ctx.cleCredits(n,[],NOW)),{back:0,spent:0});
});

test('when it cannot be done: no longer a colony, the landing still ashore, wartime, a team\'s land',()=>{
  let war=[];const {ctx}=load({enemies:()=>war});
  const K=colony([10,11]),n={lnd:[{id:'v1',st:'ok'}]};
  assert.equal(ctx.cleWhy(n,K,'go',[],[10,11]),'');
  assert.match(ctx.cleWhy(n,{...K,joined:true},'go',[],[]),/no longer a colony/);
  assert.match(ctx.cleWhy(n,{...K,lost:true},'go',[],[]),/no longer a colony/);
  assert.match(ctx.cleWhy({lnd:[{id:'v1',st:'sea'}]},K,'back',[],[]),/still ashore/);
  war=[{id:'bb'}];
  assert.match(ctx.cleWhy(n,K,'go',[],[10]),/only be given back/,'wartime: letting land go waits for peace');
  assert.equal(ctx.cleWhy(n,K,'back',[],[10]),'','wartime: a colony without a city may be given back');
  assert.match(ctx.cleWhy(n,K,'back',[{nm:'Corrowport'}],[]),/the city of Corrowport, cannot be given up until there is peace/);
  war=[];
  assert.match(ctx.cleWhy({...n,xph:[{c:11}]},K,'go',[],[10,11]),/A team you sent out needed land/);
  assert.equal(ctx.cleWhy({...n,xph:[{c:11}]},K,'back',[],[10]),'','a team\'s hex that is not let go is no reason');
});

test('the plan: cities there (not the capital), connections that touch its land, half back for unfinished work, a quarter of the landing',()=>{
  const {ctx,T}=load();
  for(const c of [10,11,12])T.owner[c]=0;
  const n={loc:0,claims:[{c:10,t:NOW-3600e3},{c:11,t:NOW-5*DAY},{c:12,t:NOW-5*DAY}],cities:[{id:'cap',c:0},{id:'c1',c:11,nm:'Corrowport'}],
    lnd:[{id:'v1',st:'ok',p:{timber:101,food:70,goods:66}}],
    infra:[{id:'r1',k:'road',a:11,b:12,path:[11,12],t:NOW-3600e3,d:NOW+3600e3},{id:'r2',k:'road',a:40,b:42,path:[40,41,42],t:NOW-9*DAY,d:NOW-8*DAY},
      {id:'r3',k:'road',a:40,b:43,path:[40,12,43],t:NOW-9*DAY,d:NOW-8*DAY},{id:'r4',k:'sea',a:50,b:10,path:[50,60,61,10],t:NOW-3600e3,d:NOW+9*3600e3},{id:'r5',k:'sea',a:50,b:51,path:[50,11,51],t:NOW-3600e3,d:NOW+9*3600e3}]};
  const P=ctx.clePlan(T,0,n,colony([10,11,12]),NOW);
  assert.equal(P.kind,'go');assert.equal(P.why,'');
  assert.deepEqual(J(P.free),[10,11,12]);assert.equal(P.credits,1);assert.equal(P.spent,2);
  assert.deepEqual(J(P.cities.map(c=>[c.id,c.nm])),[['c1','Corrowport']],'the capital is never a colony\'s');
  assert.deepEqual(J(P.routes.map(r=>r.id)),['r1','r3','r4'],'a road on its land or through it, a link ending there; a shipping lane only passing over the water is left');
  assert.deepEqual(J(P.routes.map(r=>r.back)),[{timber:2,goods:1},{},{goods:9}],'unfinished: half of what it cost; finished: nothing');
  assert.deepEqual(J(P.routeBack),{timber:2,goods:10});
  assert.deepEqual(J(P.stores),{timber:25,food:17,goods:16},'a quarter of the landing, rounded down');
  ctx.lndCost=(d,kind,ty)=>({timber:20+1.5*d,food:15+d,goods:10+d});
  assert.deepEqual(J(ctx.clePlan(T,0,{...n,lnd:[]},colony([10,11,12]),NOW).stores),{food:8,timber:12,goods:7},'its voyage no longer on record: what a landing that far costs today');
  T.occ[12]=1;T.orig[12]=2;
  const Q=ctx.clePlan(T,0,n,colony([10,11,12]),NOW);
  assert.equal(Q.kind,'back','land of Corrowind in it: given back');assert.deepEqual(J(Q.to),[{id:'cc',nm:'Corrowind',cells:[12]}]);assert.deepEqual(J(Q.free),[10,11]);
});

test('the record after it: claims let go, land handed back with goodwill, conquests dropped, connections up, stores home, the colony gone',()=>{
  const {ctx,T}=load();
  for(const c of [10,11,12,13])T.owner[c]=0;T.occ[12]=1;T.orig[12]=2;T.occ[13]=1;T.orig[13]=-1;
  const n={loc:0,mvl:3,tly:{claim:40},gw:{cc:36},claims:[{c:10,t:NOW-3600e3},{c:11,t:NOW-5*DAY},{c:70,t:NOW-9*DAY}],
    conq:[{c:12,t:NOW-20*DAY,w:'~abandoned',d:'cc'},{c:13,t:NOW-19*DAY,d:'zz'},{c:13,t:NOW-18*DAY,n:'bb'},{c:80,t:NOW-3*DAY,d:'bb'}],
    lnd:[{id:'v1',st:'ok',p:{timber:100}}],infra:[{id:'r1',k:'road',a:10,b:11,path:[10,11],t:NOW-3600e3,d:NOW+3600e3}],
    cln:[{id:'v0',c:90},{id:'v1',c:10,nm:'Corrow Landing'}],stock:{food:10,timber:20,iron:0,oil:0,goods:5},log:[]};
  const P=ctx.clePlan(T,0,n,colony([10,11,12,13],{c:10}),NOW);
  const m=ctx.cleApply(ctx.clone(n),P,NOW,'me',{...n.stock});
  assert.deepEqual(J(m.claims),[{c:70,t:NOW-9*DAY}],'its claims let go, others kept');
  assert.equal(m.mvl,4,'the older claim\'s credit stays spent');assert.equal(m.tly.claim,39,'the claim of the last day no longer counts');
  assert.deepEqual(J(m.bx),[{c:12,t:NOW,to:'cc',fr:'me'}],'the hex taken from Corrowind goes back to it');
  assert.equal(m.gw.cc,40,'goodwill, up to the most there is');
  assert.deepEqual(J(m.conq.map(e=>e.c)),[12,13,80],'the conquest of a nation no longer here dropped; what others took from me kept');
  assert.ok(m.conq.some(e=>e.c===13&&e.n==='bb')&&!m.conq.some(e=>e.c===13&&!e.n));
  assert.equal(m.infra,undefined,'the road taken up');
  assert.deepEqual(J(m.stock),{food:10,timber:47,iron:0,oil:0,goods:6},'half the road (2 timber, 1 goods) and a quarter of the landing (25 timber)');
  assert.equal(m.stockAt,NOW);
  assert.deepEqual(J(m.cln),[{id:'v0',c:90}],'the colony\'s record gone, the other colony kept');
  assert.deepEqual(J(m.log),[{t:NOW,k:'lndbk',a:'cc',b:'Corrow Landing',fx:'Isle 10',c:10}]);
  assert.deepEqual(J(n.cln.length),2,'the record it was copied from untouched');
  /* let go: no land of anyone's */
  const {ctx:c2,T:T2}=load();T2.owner[10]=0;T2.owner[11]=0;
  const n2={claims:[{c:10,t:NOW-3600e3},{c:11,t:NOW-3600e3}],cln:[{id:'v1',c:10,nm:'Far Post'}],log:[]};
  const m2=c2.cleApply(c2.clone(n2),c2.clePlan(T2,0,n2,colony([10,11],{c:10,nm:'Far Post'}),NOW),NOW,'me',{});
  assert.deepEqual(J(m2.log),[{t:NOW,k:'lndgo',a:'Far Post',b:'2',fx:'Isle 10',c:10}]);assert.equal(m2.mvl,undefined,'every credit came back');
  assert.equal(m2.bx,undefined);assert.equal(m2.stock,undefined,'nothing came home: the stockpile untouched');
});

test('the toast says what happened',()=>{
  const {ctx}=load();
  const P={C:{nm:'Corrow Landing'},kind:'back',to:[{nm:'Corrowind',cells:[1,2]}],free:[3],drop:[],stores:{timber:25},credits:1};
  assert.equal(ctx.cleToast(P,[{nm:'Corrowport'}]),'Corrow Landing is given back: 2 hexes go back to Corrowind, and one more is free land again. Corrowport was abandoned. The colonists sailed home with 25 timber. One land credit is free to spend again.');
  assert.equal(ctx.cleToast({C:{nm:'Far Post'},kind:'go',to:[],free:[1,2,3],drop:[],stores:{},credits:0},[]),'Far Post is let go: its 3 hexes are free land again.');
});

test('give it up, in one save: its cities abandoned first, then the rest; a reason instead when it cannot be',()=>{
  const {ctx,T,committed,toasts}=load();
  for(const c of [10,11])T.owner[c]=0;
  const K=colony([10,11]);
  ctx.lndGeo=()=>({cols:[K]});
  ctx.S.nation={loc:0,claims:[{c:10,t:NOW-3600e3},{c:11,t:NOW-3600e3}],cities:[{id:'cap',c:0},{id:'c1',c:11,nm:'Corrowport'}],cln:[{id:'v1',c:10,nm:'Corrow Landing'}],stock:{food:1},log:[]};
  ctx.S.cleId='v1';
  assert.equal(ctx.cleDo('v1'),true);
  const m=committed.at(-1);
  assert.deepEqual(J(m.cities.map(c=>c.id)),['cap'],'the colony\'s city abandoned');assert.deepEqual(J(m.claims),[]);assert.deepEqual(J(m.cln),[]);
  assert.equal(ctx.S.cleId,null,'the form closed');assert.match(toasts.at(-1),/Corrow Landing is let go: its 2 hexes are free land again\. c1 was abandoned\. 2 land credits are free/);
  ctx.enemies=()=>[{id:'bb'}];ctx.S.nation={...m,cln:[{id:'v1',c:10}],claims:[{c:10,t:NOW},{c:11,t:NOW}]};
  assert.equal(ctx.cleDo('v1'),false);assert.equal(committed.length,1,'nothing saved in wartime');assert.match(ctx.S.lndMsg,/only be given back/);
  ctx.lndGeo=()=>({cols:[]});ctx.enemies=()=>[];
  assert.equal(ctx.cleDo('v1'),false);assert.match(ctx.S.lndMsg,/no longer yours/);
  ctx.OBS=true;ctx.lndGeo=()=>({cols:[K]});assert.equal(ctx.cleDo('v1'),false,'an observer gives nothing up');
});

test('the form: the way it goes, what it does, the button; a reason and Close when it cannot; the button beside Change its type',()=>{
  const {ctx,T}=load();
  for(const c of [10,11,12])T.owner[c]=0;T.occ[12]=1;T.orig[12]=2;
  const K=colony([10,11,12]);
  ctx.S.nation={loc:0,claims:[{c:10,t:NOW-3600e3},{c:11,t:NOW-5*DAY}],cities:[{id:'c1',c:11,nm:'Corrowport'}],cln:[K.col],lnd:[{id:'v1',st:'ok',p:{goods:40}}],log:[]};
  ctx.S.cleId='v1';
  const h=ctx.cleForm({cols:[K]},NOW);
  assert.match(h,/id="cle-form"/);assert.match(h,/The colony’s future/);
  assert.match(h,/<b>Give it back to Corrowind\.<\/b>/);assert.match(h,/1 hex goes back to Corrowind\./);assert.match(h,/2 hexes it claimed of its own are let go/);
  assert.match(h,/One land credit comes back, for land claimed in the last 24 hours\./);assert.match(h,/The land credit of 1 hex claimed before then is spent, and does not come back\./);
  assert.match(h,/The city of Corrowport is abandoned: its building \(Harbour\) is lost, and 10 timber come back/);
  assert.match(h,/sail home with 10 goods, a quarter of what the landing cost/);
  assert.match(h,/data-act="cle-go" data-id="v1"[^>]*>Give Corrow Landing back</);assert.match(h,/data-act="cle-x">Keep it</);
  ctx.enemies=()=>[{id:'cc'}];
  const w=ctx.cleForm({cols:[K]},NOW);
  assert.match(w,/class="err">A city cannot be abandoned in wartime/);assert.doesNotMatch(w,/cle-go/);assert.match(w,/data-act="cle-x">Close</);
  ctx.enemies=()=>[];T.occ[12]=0;
  assert.match(ctx.cleForm({cols:[K]},NOW),/<b>Let the land go\.<\/b>[\s\S]*Let Corrow Landing go</);
  assert.equal(ctx.cleForm({cols:[{...K,joined:true}]},NOW),'');assert.equal(ctx.S.cleId,null,'a colony no longer a colony closes the form');
  assert.match(ctx.cleBtn(K),/data-act="cle-open" data-id="v1">The colony’s future…</);
  assert.equal(ctx.cleBtn({...K,lost:true}),'');assert.equal(ctx.cleBtn({...K,joined:true}),'');
});

test('the clicks: open, close, give up; a change of type closes the form',()=>{
  const {ctx,clicks}=load();
  let opened=null,done=null;ctx.cleOpen=id=>{opened=id;};ctx.cleDo=id=>{done=id;};
  ctx.S.nation={};const at=(act,id)=>({target:{closest:()=>({dataset:{act,id}})},preventDefault(){}});
  for(const f of clicks)f(at('cle-open','v1'));assert.equal(opened,'v1');
  ctx.S.cleId='v1';for(const f of clicks)f(at('cle-x'));assert.equal(ctx.S.cleId,null);
  for(const f of clicks)f(at('cle-go','v1'));assert.equal(done,'v1');assert.equal(ctx.CLE.busy,false);
  ctx.S.cleId='v1';assert.equal(ctx.lndRtOpen('v1'),'rt');assert.equal(ctx.S.cleId,null);
});

test('the record\'s words: the history, the bell of the nation the land went back to, How to play',()=>{
  const {ctx}=load({nameOf:id=>id==='cc'?'Corrowind':''});
  assert.equal(ctx.logLine({k:'lndbk',a:'cc',b:'Corrow Landing',fx:'Isle 10'}),'Corrow Landing, on Isle 10, was given back to Corrowind.');
  assert.equal(ctx.logLine({k:'lndgo',a:'Far Post',b:'1',fx:'Isle 4'}),'Far Post, on Isle 4, was let go: its hex is free land again.');
  assert.equal(ctx.logLine({k:'lndgo',a:'Far Post',b:'3',fx:'Isle 4'}),'Far Post, on Isle 4, was let go: its 3 hexes are free land again.');
  assert.equal(ctx.logLine({k:'city'}),'older','other lines as before');
  assert.deepEqual(J(ctx.ST_LOG),{lndbk:['land','Gave back the colony of {b}'],lndgo:['land','Let the colony of {a} go']});
  assert.equal(ctx.NOTIF_K.lndbk,'Colonies');
  const L=[{t:NOW-DAY,k:'lndbk',a:'me',b:'Bev Beach',fx:'Isle 3'},{t:NOW-DAY,k:'lndbk',a:'cc',b:'Elsewhere',fx:'Isle 5'},{t:NOW-20*DAY,k:'lndbk',a:'me',b:'Old',fx:'Isle 6'}];
  const {ctx:c2}=load({allNations:()=>[{id:'me',me:true,n:{name:'Saltholm',log:[{t:NOW,k:'lndbk',a:'me'}]}},{id:'bb',n:{name:'Bevmark',log:L}},{id:'np',npc:true,n:{name:'NPC',log:L}}]});
  assert.deepEqual(J(c2.cleBackTo('me',NOW)),[{t:NOW-DAY,k:'lndbk',kl:'Colonies',go:'map',txt:'Bevmark gave back the land its colony Bev Beach held on Isle 3. It is yours again.'}]);
  assert.equal(c2.NOTIF_SOURCES.length,1);assert.equal(c2.NOTIF_SOURCES[0]({founded:NOW-2*DAY},NOW).length,1);assert.equal(c2.NOTIF_SOURCES[0]({founded:NOW},NOW).length,0,'not from before this nation was founded');
  const help=ctx.HELP_EXT[0].body({});
  assert.match(help,/^<p>Landing\.<\/p><p><b>Giving up a colony\.<\/b>/);assert.match(help,/a quarter of what the landing cost/);assert.match(help,/In wartime a colony can only be given back, and only one without a city\./);
});

test('the colony\'s future sits beside Change its type in all three places, and its form in the Landing parties tool',()=>{
  assert.equal((code.match(/Change its type<\/button>\$\{typeof cleBtn==='function'\?/g)||[]).length,3);
  assert.ok(code.includes("if(S.lndRt)h+=lndRtForm(G,now);\n  if(S.cleId&&typeof cleForm==='function')h+=cleForm(G,now);"));
});

/* city abandoning, split so a colony's cities go in the same save */
test('c3AbandonInto: materials back, markers, queue, the city and the line; a second city carries on from the first',()=>{
  const AB=cut('function c3AbandonInto(','function c3Abandon(cid){');
  const ctx={Math,Object,Array,Set,RES,BUILDINGS:{harbour:{n:'Harbour'},mint:{n:'Mint',w:1}},cityLabel:(n,c)=>c.nm,landName:c=>'Isle '+c,
    c3AbandonPlan:cid=>({back:cid==='a'?{timber:10}:{goods:4},lost:[],stop:[],queue:[]}),stockNow:()=>({food:5,timber:1,iron:0,oil:0,goods:0}),
    stockLimit:(n,r,v)=>v,roundStock:s=>({...s}),bqWorks:(n,now)=>[{cid:'a',wait:true,id:'w1'},{cid:'b',wait:true,id:'w2'},{cid:'b',wait:false,id:'w3'}],bqStat(n,k,v){n.bqs=(n.bqs||0)+v;}};
  vm.createContext(ctx);vm.runInContext(AB,ctx);
  const n0={cities:[{id:'cap',c:0},{id:'a',c:5,nm:'Ash'},{id:'b',c:6,nm:'Birch'}],bonce:['a:harbour','a:mint','b:harbour'],log:[]},n=JSON.parse(JSON.stringify(n0));
  const A=ctx.c3AbandonInto(n,n0,'a',NOW),B=ctx.c3AbandonInto(n,n0,'b',NOW);
  assert.equal(A.nm,'Ash');assert.equal(B.nm,'Birch');assert.equal(ctx.c3AbandonInto(n,n0,'zz',NOW),null);
  assert.deepEqual(J(n.cities.map(c=>c.id)),['cap']);
  assert.deepEqual(J(n.stock),{food:5,timber:11,iron:0,oil:0,goods:4},'the second city\'s materials added to the first\'s, not to the stockpile before it');
  assert.deepEqual(J(n.bonce),['x:a:harbour','a:mint','x:b:harbour'],'a wonder\'s marker stays');
  assert.deepEqual(J(n._bqGone),['w1','w2']);assert.equal(n.bqs,2);
  assert.deepEqual(J(n.log.map(l=>[l.k,l.a,l.fx])),[['cityab','Birch','Isle 6'],['cityab','Ash','Isle 5']]);
});
