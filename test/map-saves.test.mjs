// Other nations' saves on the World map (22 December 2026): what they change is drawn by one timer, which holds it while
// the map moves, groups it, and lets a save that changed only running figures wait for the clock. The real code of
// game/parts/js/2026-12-22-map-saves.js runs here on a clock of its own; test/map-speed.mjs drives the page.
// Run with: node --test test/map-saves.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const cut=(a,b)=>{const i=game.indexOf(a);assert.ok(i>=0,a);const j=game.indexOf(b,i);assert.ok(j>i,b);return game.slice(i,j);};
const PART=cut('const MSV_GAP=','if(typeof window.EDICTUM_PROBE===\'function\')try{window.EDICTUM_PROBE.msv=');

const nat=(more={})=>({name:'Bramble',loc:'a1',claims:[{c:5,t:1}],cities:[{id:'c1',c:4,b:[{k:'farm',d:1}]}],wars:{},flag:{c:['#fff']},updatedAt:1,pop:5,popAt:1,s:{econ:50,civil:40},stock:{food:1},...more});
function page(){
  let now=1e12,busy=false,scroll=false;const timers=new Map(),log=[];let tid=0;
  const cv={_at:0,_mm:null};
  const c=vm.createContext({console,Set,Object,Array,Math,OBS:null,tabPassive:false,SCROLL_QUIET:200,QUIET:{owe:false,renders:0},HIDN:{w:{}},
    S:{nation:{name:'Mine'},view:'map',uid:'me',world:{a:nat(),b:nat({name:'Cobble'}),me:nat({name:'Mine'})},mapSel:null},
    Date:{now:()=>now},performance:{now:()=>now-1e12+5000},document:{hidden:false,querySelectorAll:()=>[cv]},
    setTimeout:(f,ms)=>{timers.set(++tid,{f,at:now+Math.max(0,ms)});return tid;},clearTimeout:id=>timers.delete(id),
    mapBusy:()=>busy,scrollBusy:()=>scroll,regBlocked:()=>false,updateFoundLife:()=>log.push('life'),
    tick:()=>{if(!c.mapTickWait())log.push('tick');},updateMapPanel:()=>log.push('panel'),schedule:x=>{log.push('map');x._at=now;}});
  vm.runInContext(PART+'\nthis.K={MSV,MSV_RUN,MSV_GAP,MSV_LATE,MSV_STILL};',c);
  const P={c,cv,log,K:c.K,
    /* time passes: every timer due in it runs, in order */
    pass(ms){const end=now+ms;for(;;){let n=null;for(const [id,t] of timers)if(t.at<=end&&(!n||t.at<n[1].at))n=[id,t];if(!n)break;timers.delete(n[0]);now=Math.max(now,n[1].at);n[1].f();}now=end;},
    drag(on){busy=on;cv._mm={at:now-1e12+5000};},scroll(on){scroll=on;},timers,
    /* a snapshot: one record replaced, as the region's listener hands it over */
    save(id,more){const w0=c.S.world,h0=c.HIDN.w;c.S.world={...w0,[id]:{...w0[id],...more}};c.mapSaves(w0,h0);},
    took(){return log.splice(0).join(' ');}};
  return P;
}
const QUIET_SAVE=k=>({updatedAt:k,pop:5+k,popAt:k,s:{econ:50+k,civil:40},stock:{food:k},stockAt:k,answered:[k]});

test('what counts as seen: land, cities, wars, names, anything not on the list; running figures do not',()=>{
  const P=page(),{c}=P,a={x:nat(),me:nat()},is=(more,id='x')=>c.msvSeen(a,{...a,[id]:{...a[id],...more}});
  assert.equal(is(QUIET_SAVE(9)),false,'an answered edict');
  for(const [w,more] of Object.entries({land:{claims:[{c:5,t:1},{c:6,t:2}]},city:{cities:[{id:'c1',c:4,b:[{k:'farm',d:1},{k:'mine',d:2}]}]},war:{wars:{b:{t:1}}},name:{name:'Thistle'},flag:{flag:{c:['#000']}},capital:{loc:'b2'},'a field nobody has thought of':{brandNew:1}}))
    assert.equal(is(more),true,w);
  assert.equal(is({claims:[{c:5,t:1}],cities:structuredClone(a.x.cities)}),false,'the same land in new objects (a record read again)');
  assert.equal(is({_memo:3}),false,'the page’s own notes on a record');
  assert.equal(is({claims:[]},'me'),false,'the player’s own record comes back from the server as it was drawn');
  assert.equal(c.msvSeen(a,{x:a.x}),true,'a nation gone');assert.equal(c.msvSeen({x:a.x},a),true,'a nation new');
  assert.equal(c.msvSeen({x:a.x,y:a.x},{x:a.x,z:a.x}),true,'one for another');
  const {claims,...bare}=a.x;assert.equal(c.msvSeen(a,{...a,x:bare}),true,'a field gone');
  c.S.mapSel='x';assert.equal(is(QUIET_SAVE(9)),true,'the nation chosen on the map has its figures in the panel');
});

test('the figures that may wait are not land, cities, wars, names or colours',()=>{
  const {K}=page();for(const k of ['loc','claims','conq','cities','rec','bx','isl','isx','infra','wars','peace','name','flag','mapc','capital','allyOf','alli','lnd','log','disc','prov','raid','cov','policies','deals','fl','shd'])assert.ok(!K.MSV_RUN.has(k),k);
});

test('the first save seen is drawn at once, the next ones together, at most every MSV_GAP',()=>{
  const P=page();P.save('a',{claims:[]});assert.equal(P.took(),'panel map');
  for(let k=0;k<5;k++){P.pass(500);P.save('b',{claims:[{c:k,t:k}]});}
  assert.equal(P.took(),'','five saves in 2.5 s wait');P.pass(1500);assert.equal(P.took(),'panel map','and are one drawing');
  P.pass(120000);assert.equal(P.took(),'','nothing more is owed');assert.equal(P.timers.size,0);
});

test('nothing is drawn while the map moves, nor between two swipes; then once',()=>{
  const P=page();P.drag(true);P.save('a',{claims:[]});P.pass(1500);P.save('b',{claims:[]});P.pass(1500);assert.equal(P.took(),'');
  P.drag(false);P.pass(300);assert.equal(P.took(),'','just let go');P.drag(true);P.pass(2000);assert.equal(P.took(),'','a second swipe');
  P.drag(false);P.pass(800);assert.equal(P.took(),'panel map');
});

test('a map drawn in full since (as it settles after a swipe) is not drawn again, nor the panel after a page',()=>{
  const P=page();P.drag(true);P.save('a',{claims:[]});P.drag(false);P.pass(150);P.cv._at=P.c.Date.now();P.pass(1000);assert.equal(P.took(),'panel');
  P.pass(5000);P.drag(true);P.save('b',{claims:[]});P.drag(false);P.c.QUIET.renders++;P.pass(1000);assert.equal(P.took(),'map','a page drawn since the save has the panel');
});

test('a scroll of the page holds it too',()=>{
  const P=page();P.scroll(true);P.save('a',{claims:[]});P.pass(3000);assert.equal(P.took(),'');P.scroll(false);P.pass(250);assert.equal(P.took(),'panel map');
});

test('running figures wait for the clock, a minute at most, and go with whatever is drawn before',()=>{
  const P=page();for(let k=1;k<=5;k++){P.save('a',QUIET_SAVE(k));P.pass(10000);}
  assert.equal(P.took(),'');P.cv._at=P.c.Date.now();P.pass(9999);assert.equal(P.took(),'');
  P.pass(2);assert.equal(P.took(),'panel','a minute after the first of them; the clock has drawn the map meanwhile');
  P.save('a',QUIET_SAVE(9));P.pass(60001);assert.equal(P.took(),'panel map','the map too where the clock has not');
  P.save('a',QUIET_SAVE(10));P.pass(5000);P.save('b',{claims:[]});assert.equal(P.took(),'panel map');P.pass(120000);assert.equal(P.took(),'','paid with it');
});

test('where the clock does not draw (another tab in charge) the map is drawn from the last save on',()=>{
  const P=page();P.c.tabPassive=true;P.save('a',QUIET_SAVE(1));P.pass(30000);P.cv._at=P.c.Date.now();P.pass(10000);P.save('a',QUIET_SAVE(2));P.pass(20001);
  assert.equal(P.took(),'panel map');
});

test('the region’s other feeds are held while the map moves, never grouped',()=>{
  const P=page();P.c.mapNews();P.pass(100);P.c.mapNews();assert.equal(P.took(),'panel map panel map');
  P.drag(true);P.c.mapNews();P.pass(1000);assert.equal(P.took(),'');P.drag(false);P.pass(500);assert.equal(P.took(),'panel map');
});

test('in the background it is owed to the player’s return; off the map it is dropped; founding always sees it',()=>{
  const P=page();P.c.document.hidden=true;P.save('a',{claims:[]});assert.equal(P.took(),'');assert.equal(P.c.QUIET.owe,true);
  P.c.document.hidden=false;P.c.QUIET.owe=false;P.drag(true);P.save('a',{claims:[{c:1,t:1}]});P.c.document.hidden=true;P.drag(false);P.pass(1000);assert.equal(P.took(),'');assert.equal(P.c.QUIET.owe,true,'hidden while it waited');
  P.c.document.hidden=false;P.drag(true);P.save('a',{claims:[]});P.c.S.view='nation';P.drag(false);P.pass(1000);assert.equal(P.took(),'','the map is drawn afresh when it is opened');
  P.c.S.nation=null;P.pass(5000);P.save('a',QUIET_SAVE(3));assert.equal(P.took(),'panel map life');
});

test('a plate drawn in mid-swipe is of the region as the map last showed it, and the page has its records back whatever happens',()=>{
  const P=page(),{c,cv}=P,w0=c.S.world,h0=c.HIDN.w;let got=null;const f=()=>{got=[c.S.world,c.HIDN.w];return 7;};
  assert.equal(c.mapAsDrawn(cv,f),7);assert.equal(got[0],w0,'a map never drawn: as things are');
  cv._wd=[w0,h0];P.drag(true);P.save('a',{claims:[]});const w1=c.S.world;assert.notEqual(w1,w0);
  assert.equal(c.mapAsDrawn(cv,f),7);assert.equal(got[0],w0);assert.equal(got[1],h0);assert.equal(c.S.world,w1);
  assert.throws(()=>c.mapAsDrawn(cv,()=>{throw new Error('x');}));assert.equal(c.S.world,w1);assert.equal(c.HIDN.w,h0);
});

test('the ten second clock waits for the map to be still, 5 s at most, and then runs once',()=>{
  const P=page(),tick=()=>P.c.tick();tick();assert.equal(P.took(),'tick');
  P.drag(true);tick();P.pass(2000);assert.equal(P.took(),'');P.drag(false);P.pass(700);assert.equal(P.took(),'tick');P.pass(20000);assert.equal(P.took(),'');
  P.drag(true);tick();P.pass(5300);assert.equal(P.took(),'tick','a drag that goes on');P.drag(false);P.pass(9000);assert.equal(P.took(),'');
  P.drag(true);P.c.document.hidden=true;tick();assert.equal(P.took(),'tick','in the background as before');
  assert.ok(game.includes('\ntick=(f=>function(){return mapTickWait()?undefined:f.apply(this,arguments);})(tick);'),'beside the scroll hold');
  assert.ok(game.includes('g.drawImage(mprMiniBase(w,h,mapMoving(cv)),0,0);'),'the overview keeps its picture while the map moves');
  assert.match(cut('function mprMiniBase(','\n}\n'),/if\(keep&&MPR\.mini\.k===k&&MPR\.mini\.img\)return MPR\.mini\.img;\n {2}const T=territory\(\)/);
});

test('the region’s feeds go through it',()=>{
  const sn=cut('  const sharedNow=()=>{','  const sharedTimed=');
  assert.match(sn,/const w0=S\.world,h0=HIDN\.w;\n {4}S\.worldAll=/,'the records as they were');
  assert.match(sn,/if\(!S\.nation\|\|S\.view==='map'\)mapSaves\(w0,h0\);/);assert.ok(!/updateMapPanel|redrawMaps/.test(sn),'and never draws the map itself');
  for(const as of ['war.sieges','war.citysieges','region.freecities','diplomacy.borders','land.deals']){
    const h=cut(`.as('${as}').onSnapshot(`,'\n}\n');assert.match(h,/mapNews\(\)/,as);assert.ok(!/updateMapPanel\(\)/.test(h),as+' does not draw the panel itself');}
  assert.match(cut('function mapMoveStart(cv){','\nfunction mapMoveEnd('),/mm\.at=performance\.now\(\);/,'when the map last moved');
  assert.ok(game.includes('if(!draft){cv._at=Date.now();cv._min=Math.floor(cv._at/60000);cv._wd=[S.world,HIDN.w];}'),'when it was last drawn in full, and of what');
});

test('zooming: the plate is stretched further, and drawn for a wider view on the way out',()=>{
  assert.match(game,/const MAP_SETTLE=150,MAP_K0=0\.3,MAP_K1=2\.85,MAP_OUT=0\.6;/);
  assert.ok(cut('function mapCompose(','\n}\n').includes('if(k<MAP_K0||k>MAP_K1)return false;'));
  assert.ok(cut('function mapPlate(cv,out){','\n}\n').includes('P.far=out?Math.min(1,Math.max(MAP_OUT,1/viewOf(cv.dataset.map,cv).z)):1;'),'never further out than the whole region');
  assert.ok(cut('function mapPlate(cv,out){','\n}\n').includes("P.key=P.far===1?mapPlateKey(cv):'';"),'and a wider one is not kept for the next drag');
  assert.ok(cut('function drawMap(cv,P){','\nconst pendingDraw').includes('const s=mapScale(cv,v)*(P&&P.far||1),'),'the picture on the canvas keeps the view’s own scale');
  const f=cut('function mapMotionFrame(cv){','\n}\n');assert.match(f,/out=s<mm\.s\*0\.999;mm\.s=s;/);assert.ok(f.includes('mapAsDrawn(cv,()=>mapPlate(cv,out));'),'of the region as it was last drawn');
  assert.match(cut('function mapMoveStart(cv){','\nfunction mapMoveEnd('),/mm\.on=true;mm\.s=0;/,'each gesture starts afresh');
});

test('the slower clocks wait while a map moves, each once, five seconds at most; the quick ones do not',()=>{
  const P=page(),{c}=P,set=[];c.window={setInterval:(f,ms,...a)=>{set.push({f,ms});return set.length;}};let n=0;const beat=()=>{n++;};
  assert.equal(c.setInterval(beat,1000),1);assert.equal(set[0].f,beat,'a clock that counts seconds is left alone');
  assert.equal(c.setInterval(beat,10000),2);assert.equal(set[1].ms,10000);set[1].f();assert.equal(n,1,'the map is still: at once');
  P.drag(true);set[1].f();P.pass(400);set[1].f();assert.equal(n,1,'under a finger it waits');P.drag(false);P.pass(1000);assert.equal(n,2,'and runs once, however often it came');assert.equal(P.timers.size,0);
  P.drag(true);set[1].f();P.pass(5600);assert.equal(n,3,'a map that never rests holds it for five seconds');P.drag(false);P.pass(2000);assert.equal(n,3);
  let m=0;c.setInterval(()=>{m++;},5000);P.drag(true);set[1].f();set[2].f();P.drag(false);P.pass(420);assert.deepEqual([n,m],[4,0],'two that waited do not run in one go');P.pass(100);assert.deepEqual([n,m],[4,1]);
  c.document.hidden=true;P.drag(true);set[1].f();assert.equal(n,5,'nobody is looking');
});

/* the Space page: what it was last drawn with, and the records now */
function space(){
  const col=(more={})=>({c:9,p:40,pa:1,h:[9,10],b:[{k:'hab',d:1}],e:3,...more}),P=page(),{c}=P;let now=1e12;
  c.S.worldAll={me:nat({sp:{moon:col()}}),x:nat({reg:'far',sp:{moon:col()}}),y:nat({reg:'far'})};c.spnDrawn();
  return {P,c,col,save(id,more){c.S.worldAll={...c.S.worldAll,[id]:{...c.S.worldAll[id],...more}};},due:(ms=0)=>c.spnDue(now+=ms)};
}
test('the Space page is not drawn again for what the Moon does not show',()=>{
  const T=space();assert.equal(T.due(),false);T.save('y',{claims:[{c:7,t:2}],stock:{food:9}});assert.equal(T.due(),false,'a nation without a colony');
  T.save('x',{claims:[{c:7,t:2}],updatedAt:5});assert.equal(T.due(1000),false,'land on Earth');T.save('me',{sp:{moon:T.col({h:[9,10,11]})}});assert.equal(T.due(1000),false,'the player’s own record is drawn as they act');
  assert.equal(T.due(70000),true,'and it catches up within about a minute');T.c.spnDrawn();assert.equal(T.due(70000),false,'once');
  T.save('x',{sp:{moon:T.col({p:55,pa:9,e:6})}});assert.equal(T.due(1000),false,'people and points follow from the clock');
});
test('a colony that lands, grows, builds or is renamed is on the Moon at the next beat, and one given up is off it',()=>{
  for(const [w,more] of Object.entries({land:T=>({sp:{moon:T.col({h:[9,10,11]})}}),building:T=>({sp:{moon:T.col({b:[{k:'hab',d:1},{k:'mine',d:2}]})}}),mars:T=>({sp:{moon:T.col(),mars:T.col()}}),name:()=>({name:'Thistle'}),flag:()=>({fl:['#000']}),belt:()=>({bt:{a:1}}),given:()=>({sp:null})})){
    const T=space();T.save('x',more(T));assert.equal(T.due(),true,w);T.c.spnDrawn();assert.equal(T.due(1000),false,w);}
  const T=space();T.save('y',{sp:{moon:T.col()}});assert.equal(T.due(),true,'a first colony');
});
test('nor is it drawn under a moving map or a name being typed',()=>{
  const T=space();T.save('x',{name:'Thistle'});T.P.drag(true);assert.equal(T.due(),false);T.P.drag(false);T.P.cv._mm=null;
  T.c.document.activeElement={closest:q=>q.includes('#sp-ren-in')};assert.equal(T.due(),false,'the words would be lost');T.c.document.activeElement=null;assert.equal(T.due(),true,'nothing is lost by waiting');
});
