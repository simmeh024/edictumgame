// Letters from Willow Street, Act III (14 December 2026): Rosa's Crossing on the map, the twin street between two
// nations, the region's line when a nation finishes the story, and the Act III keepsakes. The letters themselves and
// the engine are tested in willow-street.test.mjs. Run with: node --test test/willow-act3.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gameSource} from '../game/source.mjs';
import {rcOrd,rcWillowText,rcRegIn,RC_OPS} from '../functions/regionchat.js';

const html=gameSource(),src=html.match(/<script>([\s\S]*)<\/script>\s*$/)[1];
const PART=readFileSync(new URL('../game/parts/js/2026-12-14-willow-act-three.js',import.meta.url),'utf8');
const CSS=readFileSync(new URL('../game/parts/css/2026-12-14-willow-act-three.css',import.meta.url),'utf8');
const DAY=864e5,FROM=Date.UTC(2026,11,14),J=x=>JSON.parse(JSON.stringify(x));

/* the part in a small world: a strip of seven hexes, 0 and 6 at sea, 1 to 3 ours, 4 and 5 our neighbour's */
function world(over={}){
  const hooks={norm:[],click:[],top:[],tip:[],layers:[],sources:[],ivl:[],clicks:[],win:{},civic:[]};
  const me={id:'me',me:true,n:{name:'Testoria',capital:'Port Test',log:[],s:{happy:50}}},nb={id:'nb1',n:{name:'Vasconia',capital:'Vasco'}},npc={id:'npc1',npc:true,n:{name:'Bot',npc:true}};
  const nations=[me,nb,npc,...(over.more||[])];
  const nbr=new Int32Array(7*6);for(let c=0;c<7;c++){nbr.fill(c,c*6,c*6+6);if(c>0)nbr[c*6]=c-1;if(c<6)nbr[c*6+1]=c+1;}
  const T={owner:[-1,0,0,0,1,1,-1],byId:{me:0,nb1:1},list:[{id:'me',n:me.n},{id:'nb1',n:nb.n}],count:[3,2],isCap:[]};
  const ctx=vm.createContext({console,Date,Math,JSON,Number,String,Object,Array,Set,Map,Int32Array,RegExp,Path2D:class{moveTo(){}lineTo(){}closePath(){}arc(){}quadraticCurveTo(){}}});
  ctx.H=hooks;ctx.T=T;ctx.NATIONS=nations;
  vm.runInContext(`
    const DAY=${DAY},WS_ACT2=16,WS_N=24,WS_LAND3=12,WS_LAND_OK=new Set([0,12]),WS_ACT3_FROM=${FROM},NEAR_Z=3,RGC_SHOW=60,OBS=false,PV=false;
    const MAP={nbr:${'['+[...nbr].join(',')+']'}};const S={nation:NATIONS[0].n,mode:'world',view:'issues',visit:null,uid:'',db:null};
    const REGION='The Northern Pale';function rgcChatR(){return null;}const NORM_HOOKS=H.norm,MAP_CLICK=H.click,MAP_PANEL_TOP=H.top,MAP_TIP=H.tip,MAP_LAYERS=H.layers,UNLOCK_SOURCES=H.sources,CZ_FR={},RGC={goto:''};let czSeq=0;
    const toasts=[],commits=[];function toast(m){toasts.push(m);}function commit(n){commits.push(n);S.nation=n;NATIONS[0].n=n;T.list[0].n=n;}
    const clone=o=>JSON.parse(JSON.stringify(o)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=s=>String(s),fmt0=v=>Math.round(v).toLocaleString('en-US'),ordinal=k=>k+((k%100>=11&&k%100<=13)?'th':(['th','st','nd','rd'][k%10]||'th'));
    function setInterval(f){H.ivl.push(f);}function setTimeout(f){f();}const localStorage={m:{},getItem(k){return this.m[k]||null;},setItem(k,v){this.m[k]=String(v);}};
    const document={addEventListener(t,f){H.clicks.push(f);},getElementById(){return null;}},window={addEventListener(t,f){(H.win[t]=H.win[t]||[]).push(f);}};
    function myId(){return 'me';}function territory(){return T;}function allNations(){return NATIONS;}function findNation(id){return NATIONS.find(x=>x.id===id)||null;}
    function landName(c){return 'Hex '+c;}function cellOf(){return 2;}function centerMain(){}function go(v){S.view=v;}function redrawMaps(){}function updateMapPanel(){}function quietRender(){}
    function roman(n){return ['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV'][n];}
    function fmtDate(t){return 'day';}function fmtTime(t){return 'time';}function flagSVG(){return '<svg></svg>';}function dspSig(){return '';}function rgcAway(){return false;}
    function applyEffects(n,e){for(const k of Object.keys(e))n.s[k]=(n.s[k]||0)+e[k];}
    let wsState=null;function wsOf(n){return n===S.nation?wsState:null;}
    function wsK(id){return /^ws-(\\d+)$/.test(id)?+id.slice(3)-1:-1;}function wsAct3Done(n){return !!n&&!n.npc&&Number.isInteger(n.wsf)&&n.wsf>=WS_ACT3_FROM;}
    function wsDoneAt(){return 0;}function wsVoiceOf(){return null;}function wsAddr(){return [];}function wsPush(a,b){H.pushed=[a,b];}
    function logLine(l,n){return 'old';}function wsStrip(n){return '<section class="ws-strip"><p>strip</p></section>';}function issuesView(){return '<div class="issue-meta"></div>';}
    function resultView(){return '<div class="ws-out"><p>out</p></div>';}function visitView(){return '<div class="nation-grid vs-top"></div>';}
    function gmChatMix(L){return L;}function rgcLine(m){return 'line';}function rgcLineOf(d,w){return {id:d.id,sys:''};}const RGC_RX=[['up','👍','Agree']];
    function rgcFl(){return '';}function rgwFlag(){return '';}function rgcFlagSVG(){return '<svg class="fl"></svg>';}function rgcRxs(){return '<rx/>';}function rgcAsk(){return '<ask/>';}
    function rgcLS(k,v){if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);return null;}function rgcCivic(d){H.civic.push(d);return Promise.resolve({ok:true});}
    function czStampArt(){return '';}function czEmblemSVG(){return '';}function czPatSVG(){return '';}function czFrameArt(){return ['',''];}function pnSVG(){return '<svg></svg>';}function czSil(){return '<path/>';}function cz(n){return {pn:n.pin||''};}
    ${PART}
    this.G={S,T,MAP,toasts,commits,localStorage,setWs:w=>{wsState=w;},logLine,wsStrip,issuesView,resultView,visitView,gmChatMix,rgcLine,rgcLineOf,RGC,czStampArt,czEmblemSVG,czPatSVG,czFrameArt,pnSVG,CZ_FR,
      WSX,wsEdge,wsCrossings,wsCrossSet,wsCrossDue,wsTwinDue,wsTwinOf,wsTwinOffers,wsTwinSend,wsTwinSettle,wsChatAsk,wsChatLine,wsActsHTML,WS_TWIN_FX};`,ctx);
  return Object.assign(ctx.G,{H:hooks,me,nb,npc,nations});
}
const story=(n,x)=>({v:1,e:1400,c:Array.from({length:n},()=>({o:0})),x});
const norm=(G,d)=>{const n={...d};for(const h of G.H.norm)h(n,d);return n;};

test('the letters of Act III are numbered last, after every edict of 14 December 2026, and its keepsakes are in Customise',()=>{
  assert.ok(/if\(typeof wsPush==='function'\)wsPush\(WS_ACT2,WS_N\);\s*$/.test(PART),'the part ends with the push');
  assert.deepEqual(J(world().H.pushed),[16,24]);
  const keep=src.slice(src.indexOf('const WS_KEEP=['),src.indexOf('];',src.indexOf('const WS_KEEP=['))).match(/'[a-z0-9-]+'/g).map(s=>s.slice(1,-1));
  assert.equal(keep.length,24,'a keepsake for each of the twenty-four letters');assert.equal(new Set(keep).size,24);
  for(const id of [...keep,'s-twinned'])assert.match(src,new RegExp(`'${id}':\\{k:'[a-z]+',n:'[^']+',src:'ws'\\}`),id+' is a Willow Street keepsake in UNLOCKS');
  assert.deepEqual(keep.slice(16),['s-delivered','e-envelope','a-blueink','p-franking','m-postmark','f-airmail','t-unforgotten','pn-pillarbox']);
  /* the accent and the motto frame are styled, in light and dark */
  assert.match(CSS,/:root\[data-accent="blueink"\]\{--accent:/);assert.match(CSS,/:root\[data-accent="blueink"\]\[data-theme="dark"\]/);assert.match(CSS,/\.cz-asw\[data-a="blueink"\]/);
  assert.match(CSS,/\.hero-motto\.mf-postmark/);
  /* the new shared keys stay in the shared half */
  const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8'),keys=shim.match(/\[('asmLocal'[\s\S]*?)\]\.forEach\(function \(k\) \{ NX_KEYS\[k\] = 1; \}\)/)[1];
  for(const k of ['wsx','wst','wsf'])assert.doesNotMatch(keys,new RegExp(`'${k}'`),k+' is shared');
});

test('the keepsakes draw: two stamps, an envelope, franking marks, an airmail frame and a pillar box',()=>{
  const G=world();
  assert.match(G.czStampArt('s-delivered'),/Delivered<span>forty-one years late/);assert.match(G.czStampArt('s-twinned'),/Twinned<span>Willow Street/);
  assert.match(G.czEmblemSVG('e-envelope',50,50,40,'#123'),/<g transform=/);assert.equal(G.czEmblemSVG('e-other',50,50,40,'#123'),'');
  assert.match(G.czPatSVG('p-franking',1,false),/<pattern id="czp\d+"/);
  assert.deepEqual([...G.CZ_FR['f-airmail']],[14,14,272]);const [b]=G.czFrameArt('f-airmail',210,'czf9');assert.match(b,/id="czf9am"/);assert.match(b,/#c8323a/);
  assert.match(G.pnSVG('pn-pillarbox',{}),/#c8323a/);assert.equal(G.pnSVG('pn-willow',{}),'<svg></svg>');
  assert.equal(G.H.sources[0].earned({wst:{k:1}}).join(),'s-twinned');assert.equal(G.H.sources[0].earned({wst:{to:'x',t:FROM}}).length,0);
  assert.match(G.H.sources[0].how('s-twinned'),/letter XXII/);assert.equal(G.H.sources[0].how('t-welllit'),null);
});

test('other nations’ crossings and twins are believed only in their proper shape',()=>{
  const G=world(),t=FROM+5;
  assert.deepEqual(J(norm(G,{wsx:{c:3,t}}).wsx),{c:3,t});
  for(const bad of [{c:-1,t},{c:1.5,t},{c:3,t:5},{c:'3',t},null,'x'])assert.equal(norm(G,{wsx:bad}).wsx,undefined,JSON.stringify(bad));
  assert.deepEqual(J(norm(G,{wst:{to:'nb1',t,ok:t+1,k:1,zz:9}}).wst),{to:'nb1',t,ok:t+1,k:1});
  assert.deepEqual(J(norm(G,{wst:{to:'nb1',t,ok:t-1}}).wst),{to:'nb1',t},'an acceptance before the offer is dropped');
  assert.deepEqual(J(norm(G,{wst:{to:'<b>',t,k:1}}).wst),{k:1},'the stamp outlives a broken offer');
  assert.equal(norm(G,{wst:{to:'nb1',t:4}}).wst,undefined);assert.equal(norm(G,{}).wst,undefined);
});

test('Rosa’s Crossing: only after letter XVIII let her come, on a hex of the nation’s own coast or border, lit for everyone',()=>{
  const G=world();
  G.setWs(story(18,{rx:'open'}));assert.equal(G.wsCrossDue(G.S.nation),true);
  G.setWs(story(18,{rx:'visit'}));assert.equal(G.wsCrossDue(G.S.nation),true);
  G.setWs(story(18,{rx:'shut'}));assert.equal(G.wsCrossDue(G.S.nation),false,'a border kept shut has no crossing');
  G.setWs(story(17,{}));assert.equal(G.wsCrossDue(G.S.nation),false,'not before the letter');
  G.setWs({v:1,e:1400,c:[...Array(17).fill({o:0}),{o:-1}],x:{rx:'open'}});assert.equal(G.wsCrossDue(G.S.nation),false,'nor after a veto');
  /* 1 is on the sea, 3 on the neighbour's border, 2 inside; 4 is not ours, 0 is sea */
  assert.deepEqual(J([0,1,2,3,4,5,6].map(c=>G.wsEdge(G.T,0,c))),[false,true,false,true,false,false,false]);
  G.setWs(story(18,{rx:'open'}));G.WSX.pick=true;
  const click=G.H.click[0];assert.equal(click({kind:'visit',cell:3}),false,'only on the player’s own map');
  assert.equal(click({kind:'main',cell:2}),true);assert.equal(G.commits.length,0);assert.match(G.WSX.msg,/inside your land/);
  assert.equal(click({kind:'main',cell:4}),true);assert.equal(G.commits.length,0);assert.match(G.WSX.msg,/your own land/);
  assert.match(G.H.top[0](),/Where does Rosa cross\?/);assert.match(G.H.top[0](),/inside|your own land/);
  assert.equal(click({kind:'main',cell:3}),true);assert.equal(G.commits.length,1);assert.equal(G.S.nation.wsx.c,3);assert.equal(G.WSX.pick,false);assert.match(G.toasts.pop(),/Hex 3/);
  assert.equal(click({kind:'main',cell:1}),false,'no longer picking: the map’s own click');assert.equal(G.H.top[0](),'');
  /* everyone's map: the crossing of a nation that still holds the hex */
  assert.deepEqual(J(G.wsCrossings(G.T).map(q=>q.c)),[3]);
  assert.match(G.H.tip[0]({kind:'visit',cell:3}),/Rosa’s Crossing, Testoria/);assert.equal(G.H.tip[0]({kind:'visit',cell:2}),null);
  G.T.owner[3]=1;assert.deepEqual(J(G.wsCrossings(G.T).map(q=>q.c)),[],'a hex lost takes its star with it');
  assert.match(G.wsActsHTML(G.S.nation),/no longer yours/);G.T.owner[3]=0;
  assert.match(G.wsActsHTML(G.S.nation),/Rosa’s Crossing<\/b> is on Hex 3/);
  /* the map draws without error, and outlines the hexes that may hold it while choosing */
  const ops=[],g=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>ops.push(k),set:(t,k,v)=>{t[k]=v;return true;}});
  const M={g,T:G.T,s:1,kind:'main',scr:c=>[c*10,10],off:()=>false,col:{sheet:'#fff',ink:'#000'}};
  G.WSX.pick=true;for(const L of G.H.layers)L.draw(M);assert.ok(ops.filter(k=>k==='arc').length>=3,'the star’s glow and two outlines');G.WSX.pick=false;
});

test('the twin street: an offer, an offer back, and once both point at each other, Happiness +2 and the stamp on each side',()=>{
  const G=world();
  G.setWs(story(22,{tw:'pen'}));assert.equal(G.wsTwinDue(G.S.nation),false);
  G.setWs(story(22,{tw:'twin'}));assert.equal(G.wsTwinDue(G.S.nation),true);
  let h=G.wsActsHTML(G.S.nation);assert.match(h,/<option value="nb1">Vasconia<\/option>/);assert.doesNotMatch(h,/Bot/,'never an NPC');
  G.wsTwinSend('nb1');assert.equal(G.S.nation.wst.to,'nb1');assert.match(G.toasts.pop(),/If Vasconia offers back/);
  assert.equal(G.wsTwinOf(G.S.nation),null,'one-sided until they offer back');G.wsTwinSettle();assert.equal(G.S.nation.s.happy,50);
  assert.match(G.wsActsHTML(G.S.nation),/waits for them to offer back/);
  /* Vasconia offers back */
  G.nb.n={...G.nb.n,wst:{to:'me',t:FROM+9}};assert.equal(G.wsTwinOf(G.S.nation).id,'nb1');
  G.wsTwinSettle();assert.equal(G.S.nation.s.happy,52,'Happiness +2');assert.equal(G.S.nation.wst.k,1);assert.ok(G.S.nation.wst.ok>0);
  assert.equal(G.S.nation.log[0].k,'wstwin');assert.match(G.logLine(G.S.nation.log[0],G.S.nation),/Willow Street in Port Test was twinned with Willow Street in Vasconia/);
  G.wsTwinSettle();assert.equal(G.S.nation.s.happy,52,'once only');
  assert.match(G.wsActsHTML(G.S.nation),/Twinned:<\/b> Willow Street, Port Test, with Willow Street, Vasco/);
  /* the nation page others see names the twin */
  G.S.visit='nb1';assert.match(G.visitView(),/Willow Street, Vasco, is twinned with Willow Street, Port Test, <b>Testoria<\/b>/);
  /* offering elsewhere ends the twinning, and the stamp stays */
  G.nations.push({id:'nb2',n:{name:'Ostria',capital:'Ost'}});G.wsTwinSend('nb2');assert.equal(G.S.nation.wst.k,1);assert.equal(G.wsTwinOf(G.S.nation),null);assert.match(G.toasts.pop(),/twinning with Vasconia ends/);
});

test('an offer reaches a nation that has not read letter XXII: accept, or not now',()=>{
  const G=world();G.setWs(story(3,{}));
  G.nb.n={...G.nb.n,wst:{to:'me',t:FROM+9}};
  assert.deepEqual(J(G.wsTwinOffers(G.S.nation).map(x=>x.id)),['nb1']);
  const v=G.issuesView();assert.match(v,/Vasconia would like to twin its Willow Street with yours/);
  /* not now: hidden until another offer */
  const no=G.H.clicks[0];no({target:{closest:()=>({dataset:{act:'ws-tw-no',id:'nb1',t:String(FROM+9)}})}});
  assert.deepEqual(J(G.wsTwinOffers(G.S.nation)),[]);G.nb.n.wst={to:'me',t:FROM+20};assert.equal(G.wsTwinOffers(G.S.nation).length,1,'a new offer shows again');
  /* accept: offering back twins the streets at once */
  no({target:{closest:()=>({dataset:{act:'ws-tw-yes',id:'nb1'}})}});
  assert.equal(G.S.nation.wst.to,'nb1');assert.match(G.toasts.shift(),/You have accepted Vasconia’s offer/);
  G.wsTwinSettle();assert.equal(G.S.nation.s.happy,52);assert.deepEqual(J(G.wsTwinOffers(G.S.nation)),[],'answered');
});

test('the region is told in its chat, in a line the server writes once the finished story is saved, drawn as a card from the system',()=>{
  const G=world(),now=Date.now();
  /* read: sys 'ws3' and the letters answered, from a region's chat only */
  const doc=v=>({id:'ws3-nb1',data:()=>v});
  assert.deepEqual(J(G.rgcLineOf(doc({sys:'ws3',ans:22,k:3}),false)),{id:'ws3-nb1',sys:'ws3',ans:22,k:3});assert.equal(G.rgcLineOf(doc({sys:'ws3',k:-2}),false).k,0);
  assert.equal(G.rgcLineOf(doc({sys:'ws3',ans:99}),false).ans,-1);assert.equal(G.rgcLineOf(doc({sys:'ws3',ans:22}),'world').sys,'');
  /* drawn: a card from the system in the story's colours, the name opening its page, the words */
  const by=new Map([['nb1',G.nb]]),m={id:'ws3-nb1',a:'nb1',nm:'Vasconia',t:now,sys:'ws3',ans:22,k:1};
  const line=G.wsChatLine(m,by,'me',false);
  assert.match(line,/^<li class="rgc-l rgc-sys rgc-cast ws3-chat" data-id="ws3-nb1"><p class="rgc-sh"><span>System · Letters from Willow Street<\/span>/);
  assert.match(line,/<span class="mflag sm rgc-gearfl ws3-fl" aria-hidden="true"><svg/);
  assert.match(line,/data-act="visit" data-id="nb1">Vasconia<\/button> is the <b class="ws3-k">1st<\/b> nation in the Northern Pale to finish Letters from Willow Street, with 22 of 24 letters answered\. The street’s file is closed\.<\/p>/);
  /* numbered: 1st, 2nd, 3rd, 4th, 11th to 13th, 21st, 101st, 111th, 939,383rd */
  const ord=k=>G.wsChatLine({...m,k},by,'me',false).match(/<b class="ws3-k">([^<]+)<\/b>/)[1];
  assert.deepEqual([1,2,3,4,11,12,13,21,22,23,101,111,112,1000,939383].map(ord),['1st','2nd','3rd','4th','11th','12th','13th','21st','22nd','23rd','101st','111th','112th','1,000th','939,383rd']);
  assert.match(G.wsChatLine({...m,k:0},by,'me',false),/Vasconia<\/button> has read the last letter from Willow Street, with 22/,'a line without a number still reads');
  assert.match(G.wsChatLine({...m,ans:24},by,'me',false),/with all 24 letters answered/);
  assert.match(line,/data-rgc="menu" data-id="ws3-nb1" aria-expanded="false"/);
  G.RGC.menu='ws3-nb1';const opened=G.wsChatLine(m,by,'me',false);
  assert.match(opened,/data-rgc="react"/);assert.doesNotMatch(opened,/data-rgc="report"/,'the system’s, not reported');assert.doesNotMatch(opened,/del-ask/,'only the nation itself and staff remove it');
  assert.match(G.wsChatLine(m,by,'me',true),/Remove the line/);
  const own=G.wsChatLine({...m,a:'me'},new Map(),'me',false);assert.match(own,/<b class="rgc-nm">Vasconia<\/b> is the <b class="ws3-k">1st<\/b>/);assert.match(own,/>Delete</);assert.doesNotMatch(own,/data-rgc="report"/);
  G.RGC.menu='';
  assert.doesNotMatch(G.wsChatLine({...m,ans:-1},by,'me',false),/letters answered/);
  assert.equal(G.rgcLine(m,false,by,'me',false),line);assert.equal(G.rgcLine({sys:'x'}),'line');
  assert.match(CSS,/\.rgc-cast\.ws3-chat\{--cast:/);assert.match(CSS,/:root\[data-theme="dark"\] \.rgc-cast\.ws3-chat\{/,'its colours, light and dark');
});

test('the game asks the server for the line once: after a save that holds the finished story, within a week of it',async()=>{
  const G=world(),now=Date.now(),saved=()=>{for(const f of G.H.win['edictum:saved']||[])f();};
  G.S.uid='me';G.S.db={};
  saved();assert.deepEqual(J(G.H.civic),[],'the story is not finished');
  G.S.nation.wsf=now-8*DAY;saved();assert.deepEqual(J(G.H.civic),[],'finished more than a week ago');
  G.S.nation.wsf=now-60000;saved();assert.deepEqual(J(G.H.civic),[{op:'rcWillow'}]);
  await new Promise(r=>setImmediate(r));
  assert.equal(G.localStorage.getItem('edictum.rgc.ws3.me'),String(G.S.nation.wsf),'answered: asked no more');
  G.RGC.ws3At=0;saved();assert.equal(G.H.civic.length,1);
  G.S.mode='local';G.localStorage.m={};G.RGC.ws3At=0;saved();assert.equal(G.H.civic.length,1,'only in the world');
});

test('the server words the card as the game draws it, and each region numbers its nations in the order they finish',()=>{
  assert.ok(RC_OPS.includes('rcWillow'));
  assert.deepEqual([1,2,3,4,11,12,13,21,22,23,101,111,112,1000,939383].map(rcOrd),['1st','2nd','3rd','4th','11th','12th','13th','21st','22nd','23rd','101st','111th','112th','1,000th','939,383rd']);
  assert.equal(rcWillowText('Selenia',1,23,'meridian'),'Selenia is the 1st nation in Meridian Reach to finish Letters from Willow Street, with 23 of 24 letters answered. The street’s file is closed.');
  assert.equal(rcWillowText('Selenia',939383,24,'northernpale'),'Selenia is the 939,383rd nation in the Northern Pale to finish Letters from Willow Street, with all 24 letters answered. The street’s file is closed.');
  assert.equal(rcRegIn('driftlands'),'the Driftlands');assert.equal(rcRegIn('frostmarch'),'Frostmarch');
});
