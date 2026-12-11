// Nothing fades in the Forbidden Reach, and testing keeps the real nation awake (docs/forbidden-reach.md › The pull
// requests of part 0, 8b. Fading):
//   - in a test session the game's own fade clock counts every nation as held, from the Reach's own section, so a test
//     nation left standing for months is Active, nothing lapses and nobody falls asleep, whether the page reads a
//     record or a summary; outside the Reach the same clock fades a nation exactly as it did;
//   - the server reads every hold through one helper (functions/forbidden.js fadeHoldOf), which answers the hold that
//     never runs out for a caller of the Reach: the referee's war and landing checks, the free cities, the alliances
//     and the admin portal's Fading list all go through it;
//   - a test nation's save credits its player's own nation with a hold at the time of that save (frCredit), so their
//     land does not lapse and no warning letter goes out while they test; the credit is refused to every other caller;
//   - the front page's count of a region's active nations counts a nation whose clock stands still (functions/home.js
//     heldSince), whether an admin holds it or the Reach credited it.
// The server's own round trip is in test/forbidden-enter-acct.test.mjs and the browser's in test/forbidden-enter-e2e.mjs.
// Run with: npm run test:fx
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FADE, DAY} from '../functions/fade-rules.js';
import {asCaller} from '../functions/db.js';
import {FR_HELD, fadeHoldOf, frCredit} from '../functions/forbidden.js';
import {heldSince} from '../functions/home.js';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const cut=(start,end)=>{const a=game.indexOf(start);assert.ok(a>0,`the game still has ${start.slice(0,50)}`);const b=game.indexOf(end,a);assert.ok(b>a,`${end.slice(0,40)} still follows it`);return game.slice(a,b);};
/* the game's own fade clock, and the Reach's section that holds it still */
const CORE=cut('/* Dormant decay (29 November 2026): a nation now fades','function dormSift(');
const SEC=cut('/* ───────── the Forbidden Reach: the role and the Ministry','/* ───────── Staff (#staff');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const srv=f=>readFileSync(new URL('../functions/'+f,import.meta.url),'utf8');

/* the two blocks in one script, with the rest of the game stubbed: the ctx of test/forbidden-found.test.mjs, and what
   the fade clock itself asks for (a clock of its own, and no holiday) */
function page({frIn=false,now=FADE.epoch+200*DAY,nation=null,holds={}}={}){
  const store=()=>{const m=new Map();return {getItem:x=>m.has(x)?m.get(x):null,setItem:(x,v)=>m.set(x,String(v)),removeItem:x=>m.delete(x)};};
  const S={uid:'me',view:'nation',frRole:false,frIn,isOwner:false,nation,draft:null,msgPeer:null};
  const ctx={S,PV:null,OBS:'',FR_IN:frIn,esc,uiLang:()=>'en',fmtDate:t=>'D'+t,regName:()=>'a distant region',
    REG_BY_ID:{forbidden:{id:'forbidden',name:'the Forbidden Reach',short:'A region on no map',geo:{lat:[34,-22]},npcs:[{name:'Nullmark'}]}},
    regClimate:()=>'Warm',regCap:()=>350,fmt0:v=>String(v),cap1:x=>String(x),obsEnter:()=>{},adminTime:t=>'T'+t,
    FR_UI:{},OFFICES:{},DM_SOURCES:[],dmSeal:()=>'',dmSetPeer:()=>{},messagesView:()=>'',adminMentorRole:()=>'',ADMX:{player:null},
    EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},NAV_SVG:p=>'<svg>'+p+'</svg>',ADM_ICONS:{},ADM_VIEWS:[],
    navGroups:()=>[{k:'x',l:'X',items:[]}],navAfter:()=>{},shell:()=>'the game',go:()=>{},admShell:(v,b)=>b,
    adminRequest:async()=>({}),toast:()=>{},render:()=>{},setTimeout:()=>0,
    document:{addEventListener(){},documentElement:{setAttribute(){},style:{setProperty(){},removeProperty(){}}}},
    localStorage:store(),sessionStorage:store(),location:{hash:'#forbidden'},history:{replaceState(){}},
    newDraft:()=>({name:'Idealand'}),demonymOf:n=>n+'ish',clone:v=>JSON.parse(JSON.stringify(v)),frDraftName:()=>'Testerland',
    found:()=>{},dissolve:()=>Promise.resolve(),sgCarry:()=>null,foundView:()=>'the charter',
    /* the Shop, which the Reach's own section answers for in a test session (part 0, PR 8a) */
    SHOP_IDS:{},SHOP_PRODUCTS:[],SHOP:{uid:'',doc:null,cfg:null},czVer:0,shopEnum:()=>{},shopConnect:()=>{},shopOwns:()=>false,
    shopVip:()=>null,shopMember:()=>false,shopHeld:()=>[],shopStatus:()=>null,shopReq:async()=>({}),shopCta:()=>'',shopView:()=>'',
    /* the fade clock's own: this moment, and no holiday */
    DAY,awayIn:()=>0,isFinite,WeakMap,
    Date:class extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}static UTC(...a){return Date.UTC(...a);}},
    window:{claude:{use:async()=>null}},Promise,Set,Map,Array,Object,String,Math,Number,JSON};
  S.db={collection:()=>({doc:()=>({as(){return this;},onSnapshot:()=>()=>{},merge:async()=>{}})})};
  vm.runInNewContext(CORE+SEC,ctx);
  ctx.FH.u=holds;
  ctx.now=now;
  return ctx;
}
/* a nation nobody has played for `days`, as the page holds one */
const idle=(now,days)=>({name:'Testerland',updatedAt:now-days*DAY,founded:now-400*DAY,dorm:[],s:{happy:50,civil:50}});
/* its World page summary: t the last save, f the founding */
const sum=(now,days)=>({t:now-days*DAY,f:now-400*DAY});

test('in the Reach the clock stands still: a test nation nobody has touched for 120 days is Active', () => {
  const g=page({frIn:true}),n=idle(g.now,120);
  assert.equal(g.fadeStage(n,g.now),'active');
  assert.equal(g.isDormant(n,g.now),false);
  assert.equal(g.fadeClock(n,g.now).held,true,'held, as an admin’s hold holds one');
  assert.ok(g.fadeHoldOf(n)>g.now+50*365*DAY,'a hold that does not run out');
  /* no stage of the fade at all, however long it stands: no landing, no lapsing, no revolt, no sleep */
  for (const days of [FADE.quiet,FADE.neglect,FADE.unrest,FADE.dormant,FADE.old,900])
    assert.equal(g.fadeStage(idle(g.now,days),g.now),'active','after '+days+' days');
  /* and a nation read from a summary is no sleeper either */
  assert.equal(g.fadeSumAsleep(sum(g.now,300),'someone',g.now),false);
});

test('and outside it the same clock fades a nation exactly as it did', () => {
  const g=page({frIn:false}),n=idle(g.now,120);
  assert.equal(g.fadeStage(n,g.now),'dormant');
  assert.equal(g.isDormant(n,g.now),true);
  assert.equal(g.fadeHoldOf(n),0,'no hold where nobody set one');
  assert.equal(g.fadeStage(idle(g.now,FADE.quiet+1),g.now),'quiet');
  assert.equal(g.fadeStage(idle(g.now,FADE.neglect+1),g.now),'neglect');
  assert.equal(g.fadeStage(idle(g.now,FADE.unrest+1),g.now),'unrest');
  assert.equal(g.fadeSumAsleep(sum(g.now,300),'someone',g.now),true);
});

test('an admin’s own hold still holds a nation outside the Reach, and the Reach needs none', () => {
  const held=page({frIn:false,holds:{me:0}});
  assert.equal(held.fadeStage(idle(held.now,120),held.now),'dormant','no hold, nothing held');
  const g=page({frIn:false,holds:{me:FADE.epoch+200*DAY+DAY}}),mine=idle(g.now,120);
  g.S.nation=mine;
  assert.equal(g.fadeStage(mine,g.now),'active','the hold on this player’s own nation');
  assert.equal(g.fadeSumAsleep(sum(g.now,300),'me',g.now),false,'and on its summary');
  /* in the Reach nothing of the kind is needed: the holds there are empty and every nation is still held */
  const fr=page({frIn:true,holds:{}});
  assert.equal(fr.fadeStage(idle(fr.now,120),fr.now),'active');
});

test('the page tells the tester, in both languages', () => {
  const both=SEC.slice(SEC.indexOf('fbr-fade'));
  assert.match(both,/Nothing fades in here either/);
  assert.match(both,/comptent aussi pour votre propre nation/);
  /* and the section says where the other half of it is */
  assert.match(SEC,/functions\/forbidden\.js frCredit/);
});

test('the server reads every hold through one helper, and in the Reach it is the hold that never runs out', () => {
  const doc=u=>({exists:true,get:k=>k==='u'?u:undefined});
  const real=f=>asCaller({token:{}},f),reach=f=>asCaller({token:{frt:'holder'}},f);
  assert.equal(real(()=>fadeHoldOf(doc(1234))),1234);
  assert.equal(real(()=>fadeHoldOf({exists:false,get:()=>undefined})),0,'no document, no hold');
  assert.equal(real(()=>fadeHoldOf(null)),0);
  assert.equal(real(()=>fadeHoldOf(doc('nonsense'))),0,'and nothing but a number counts');
  assert.equal(reach(()=>fadeHoldOf(null)),FR_HELD,'in the Reach, held');
  assert.equal(reach(()=>fadeHoldOf(doc(1234))),FR_HELD,'whatever the document says');
  assert.ok(FR_HELD>Date.now()+50*365*DAY,'and it does not run out');
});

test('every server path that reads a hold goes through it', () => {
  for (const f of ['index.js','free-cities.js','alliances.js','admin.js']) {
    const src=srv(f);
    assert.match(src,/fadeHoldOf/,f+' reads its holds through the helper');
    assert.ok(/fadeHold\//.test(src),f+' still reads fadeHold/');
    assert.doesNotMatch(src,/get\('u'\)/,f+' works out no hold of its own');
  }
  /* and the save credits the real nation, whichever way the page saves */
  const civic=srv('civic.js');
  assert.match(civic,/frCredit/);
  assert.equal((civic.match(/frKept\(await /g)||[]).length,2,'the server save and the permit both');
});

test('the credit is a test account’s alone: nobody else’s save writes a hold', async () => {
  for (const auth of [null,undefined,{},{token:{}},{token:{frt:''}},{token:{frt:7}}])
    assert.deepEqual(await frCredit(auth),{ok:false,why:'not_test'},JSON.stringify(auth));
});

test('the front page counts a nation whose clock stands still, and counts none of them twice', async () => {
  const now=Date.UTC(2026,11,9),since=now-FADE.dormant*DAY;
  /* the summaries of the nations a hold names: old, saved lately, away on a holiday, and gone */
  const sums={
    quiet:{reg:'meridian',t:since-40*DAY,f:0},
    tester:{reg:'mistral',t:since-10*DAY,f:0},
    playing:{reg:'meridian',t:now-DAY,f:0},
    away:{reg:'meridian',t:since-5*DAY,e:now,f:0},
  };
  const db=fakeDb(['quiet','tester','playing','away','gone'],sums);
  const out=await heldSince(db,since,now);
  assert.equal(out.get('meridian'),1,'the held nation nobody has played, once');
  assert.equal(out.get('mistral'),1,'the tester’s own nation, in its own region');
  assert.equal(out.size,2,'and nothing for a nation already counted, or one with no summary');
  assert.equal(db.asked.filter(p=>p.startsWith('summaries/')).length,5,'one read of each hold’s summary, no more');
  /* no holds at all: nothing read beyond the one query */
  const none=fakeDb([],{});
  assert.equal((await heldSince(none,since,now)).size,0);
  assert.equal(none.asked.length,0);
  /* and a query that cannot be made leaves the count as it was, rather than failing the run */
  const broken={collection:()=>({where:()=>({select:()=>({get:()=>Promise.reject(new Error('no index'))})})})};
  assert.equal((await heldSince(broken,since,now)).size,0);
});

/* a stand-in Firestore: the holds as ids, and the summaries they name */
function fakeDb(ids,sums) {
  const asked=[];
  return {asked,
    collection:name=>({where:(f,op,v)=>{assert.deepEqual([name,f,op],['fadeHold','u','>'],'the holds still fresher than the window');assert.ok(typeof v==='number');
      return {select:(...s)=>{assert.equal(s.length,0,'the ids alone');return {get:async()=>({docs:ids.map(id=>({id}))})};}};}}),
    doc:path=>({path}),
    getAll:async(...args)=>{const opts=args[args.length-1];assert.deepEqual(opts.fieldMask,['reg','t','e'],'only what the count needs');
      return args.slice(0,-1).map(r=>{asked.push(r.path);const x=sums[r.path.split('/')[1]];
        return {exists:!!x,get:k=>x?x[k]:undefined};});}};
}
