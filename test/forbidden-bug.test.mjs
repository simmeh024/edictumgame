// The Report a bug button of the Forbidden Reach (docs/forbidden-reach.md › The pull requests of part 0, 14a).
// In a test session one button sits in the same corner of every page and over every popup; pressing it takes a
// picture of the screen as it was, before the sheet opens, and no report goes without one. What goes with a report
// is listed in the sheet before it is sent, word for word, and a password, a token, a letter or a line of chat is
// in none of it. The report is the Reach's own, written where the rest of the Reach is, and its number says so:
// FR-VIT-XXXX beside a real region's VIT-XXXXX.
// Run with: node --test test/forbidden-bug.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game/edictum.html'),shim=read('src/shim.js'),rules=read('firestore.rules'),walled=read('firestore.forbidden.rules');
const cut=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows it`);return game.slice(a,b);};
const SEC=cut('/* ── the Report a bug button, on every page and in every popup','if(typeof window.EDICTUM_PROBE');

/* the block on its own, with the game around it stubbed: what it asks of the page and nothing more */
function page({frIn=true,lang='en',nation={name:'Testerland',pop:4200000,cities:[{id:'c1'}],founded:1764547200000}}={}){
  const sent=[],listeners={};
  const el=()=>({innerHTML:'',setAttribute(){},focus(){},querySelector:()=>null,value:'',closest:()=>null});
  const ctx={
    FR_IN:frIn,OBS:'',PV:null,S:{view:'nation',nation,uid:'t1'},FBR_REG:'forbidden',REG:{id:'forbidden'},
    FR_SPEED:4,regNow:t=>t,esc:s=>String(s),fbrFr:()=>lang==='fr',toast:m=>ctx.toasts.push(m),toasts:[],
    bgVersion:()=>'abc123',bgWhereLabel:k=>({nation:'Nation',issues:'The edict desk'})[k]||'Not given',
    bgEnvText:rows=>rows.map(r=>r[0]+': '+r[1]).join('\n').slice(0,3000),
    BG_ERRS:[],BG:{list:[]},BG_IMG_MAX:480000,BG_IMG_SIDE:1600,
    bgApi:async()=>({send:async(r,img)=>{sent.push({r,img});return 'FR-VIT-7Q2M';}}),
    nwImgPrep:async f=>({blob:f,m:'image/webp',w:800,h:600}),nwB64:async()=>'AAAA',
    allNations:()=>[{id:'me',me:true},{id:'x'},{id:'y'}],warWith:id=>({war:id==='x'}),
    fmtPop:v=>String(v),fmtDate:t=>'a date',rel:t=>Math.round((Date.now()-t)/1000)+'s ago',navAfter:()=>{},render:()=>{},
    File:class{constructor(p,n,o){this.parts=p;this.name=n;this.type=(o||{}).type;}},
    navigator:{userAgent:'a browser',language:'en-GB'},screen:{width:1920,height:1080},innerWidth:1280,innerHeight:900,
    devicePixelRatio:1,matchMedia:()=>({matches:false}),Intl,performance:{now:()=>1234,getEntriesByType:()=>[{loadEventEnd:800}],memory:null},
    setTimeout:f=>{ctx.timers.push(f);return 0;},timers:[],console:{warn(){}},
    document:{readyState:'complete',addEventListener:(k,f)=>{(listeners[k]=listeners[k]||[]).push(f);},
      querySelectorAll:()=>[],getElementById:()=>null,createElement:()=>el(),body:{appendChild(){}},activeElement:null},
    URL:{createObjectURL:()=>'blob:x',revokeObjectURL(){}}
  };
  ctx.window={__edictum:{frCalls:()=>[{n:'civic:save',c:'unavailable',t:Date.now()-5000}]},EDICTUM_FIREBASE_CONFIG:{projectId:'edictum-staging'}};
  ctx.globalThis=ctx;
  vm.createContext(ctx);
  vm.runInContext(SEC,ctx,{filename:'forbidden-bug.js'});
  /* what the block keeps to itself (const) is reached by running a line of it in there */
  const run=expr=>vm.runInContext(expr,ctx);
  return {ctx,sent,listeners,run,BUG:run('FR_BUG'),TRAIL:run('FR_TRAIL')};
}

test('the button is a test session’s alone, and nothing of it is drawn anywhere else', () => {
  assert.equal(page({frIn:true}).run('frBugMay()'),true);
  assert.equal(page({frIn:false}).run('frBugMay()'),false);
  /* the sheet and the button are painted into a root of their own, outside the game's, so a drawing never takes
     them away, and the picture leaves that root out */
  assert.match(SEC,/r\.id='fr-bug-root'/,'a root of its own');
  assert.match(SEC,/ch\.id==='fr-bug-root'\)continue;/,'which the picture leaves out');
  assert.match(SEC,/if\(frBugMay\(\)\)\{/,'and none of it is set up outside a test session');
});

test('pressing it takes the picture before the sheet opens, and no report goes without one', async () => {
  const {ctx,sent,run,BUG}=page();
  const order=[];
  ctx.frShotTake=async()=>{order.push('picture');return {d:'AAAA',m:'image/webp',w:8,h:6,url:'blob:x',own:false};};
  await run('frBugOpen()');
  order.push(BUG.open?'sheet':'closed');
  assert.deepEqual(order,['picture','sheet'],'the picture, then the sheet');
  assert.ok(BUG.shot,'and it is kept');
  /* nothing is sent before the tester has said what happened */
  await run('frBugSend()');
  assert.equal(sent.length,0);
  assert.match(BUG.err,/what happened/i);
  /* nor with no picture at all */
  BUG.what='The map stayed blank.';BUG.shot=null;
  await run('frBugSend()');
  assert.equal(sent.length,0);
  assert.match(BUG.err,/picture/i);
});

test('a report carries the page, the words, the severity and the picture, and its number is the Reach’s', async () => {
  const {ctx,sent,run,BUG}=page();
  BUG.shot={d:'AAAA',m:'image/webp',w:800,h:600,url:'blob:x',own:false};
  BUG.what='The map stayed blank.';BUG.exp='The region drawn.';BUG.sev='blocked';
  await run('frBugSend()');
  assert.equal(sent.length,1);
  const {r,img}=sent[0];
  assert.equal(r.reg,'forbidden');
  assert.equal(r.where,'nation');
  assert.match(r.ti,/^Nation: The map stayed blank\./);
  assert.match(r.x,/What happened:\nThe map stayed blank\./);
  assert.match(r.x,/What I expected:\nThe region drawn\./);
  assert.match(r.x,/How bad: I can’t go on/);
  assert.deepEqual({d:img.d,m:img.m,w:img.w,h:img.h},{d:'AAAA',m:'image/webp',w:800,h:600},'the picture goes with it');
  assert.equal(BUG.sent,'FR-VIT-7Q2M');
  assert.equal(BUG.open,false,'and the sheet closes');
  assert.match(ctx.toasts.join(' '),/FR-VIT-7Q2M/,'the tester is told the number');
});

test('what the sheet shows is what is sent, and a password, a token, a letter or a line of chat is in none of it', () => {
  const {ctx,run,BUG}=page();
  ctx.BG_ERRS.push('TypeError: x is not a function (game.js:12)');
  BUG.shot={d:'AAAA',m:'image/webp',w:8,h:6,url:'blob:x',own:false};
  const rows=run('frBugEnv()'),text=ctx.bgEnvText(rows),labels=rows.map(r=>r[0]);
  for(const k of ['Report','Game build','Server','Region','Page','Browser','Screen','Language','Time zone',
    'The Reach’s clock','Nation','Load','Errors','Warnings','Calls that failed','The last things done'])
    assert.ok(labels.includes(k),'the report says '+k);
  assert.match(text,/Report: The Forbidden Reach/);
  assert.match(text,/The Reach’s clock: 4× real time/);
  assert.match(text,/Nation: Testerland · 4200000 people · 1 city · founded a date · 1 war under way/);
  assert.match(text,/Calls that failed: civic:save: unavailable \(5s ago\)/);
  /* the sheet lists those same rows, so what the tester reads is what the team is given */
  BUG.open=true;
  const sheet=run('frBugSheet()');
  for(const [k,v] of rows){assert.ok(sheet.includes('<dt>'+k+'</dt>'),'the sheet shows '+k);assert.ok(sheet.includes('<dd>'+v+'</dd>'),'with its value');}
  assert.ok(sheet.includes('What we send'));
  /* nothing in the game's own private matter is gathered: not a field, not a token, not a letter, not a chat line */
  for(const word of ['password','token','letter','chat'])
    assert.ok(!new RegExp('\\b'+word,'i').test(text.replace(/no password[^.]*\./i,'')),'no '+word+' in the report');
  assert.match(SEC,/'password'\)i\.setAttribute\('value',''\)/,'and a password box is blank in the picture too');
});

test('the trail is thirty things long, kept in this tab alone, and never a letter’s or a chat’s words', () => {
  const {ctx,TRAIL}=page();
  for(let i=0;i<40;i++)ctx.frTrail('thing '+i);
  assert.equal(TRAIL.length,30);
  assert.equal(TRAIL[0].x,'thing 10');
  ctx.frTrail('again');ctx.frTrail('again');
  assert.equal(TRAIL[TRAIL.length-1].n,2,'the same press twice over is one line');
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(SEC),'no store holds any of it');
  assert.match(SEC,/\[data-no-trail\],\[class\*="chat"\]/,'a letter or a chat gives up its words');
});

test('the Reach’s reports are numbered FR-VIT, and their numbers are reserved as any other', () => {
  assert.match(shim,/var fr = frHere\(\), random = new Uint32Array\(fr \? 4 : 5\);/);
  assert.match(shim,/var ticket = \(fr \? 'FR-VIT-' : 'VIT-'\)/);
  /* the id is kept for the report alone, so a second report can never take it */
  for(const file of [rules,walled]){
    assert.match(file,/\(!bid\.matches\('VIT-\[A-Z0-9\]\{5\}\|FR-VIT-\[A-Z0-9\]\{4\}'\)/);
    assert.ok(file.includes("signedIn() && bid.matches('VIT-[A-Z0-9]{5}|FR-VIT-[A-Z0-9]{4}')"),'a number of either shape is reserved');
  }
  /* a number of either shape reads as itself on the page that lists the tester's own reports */
  const a=game.indexOf('const bgTicketId=');assert.ok(a>0,'the game still labels a ticket');
  const line=game.slice(a,game.indexOf('\n',a));
  const label=vm.runInNewContext(line+';bgTicketId');
  assert.equal(label('FR-VIT-7Q2M'),'FR-VIT-7Q2M','the Reach’s number is not given a second VIT-');
  assert.equal(label('VIT-7Q2MA'),'VIT-7Q2MA');
  assert.equal(label('b7'),'VIT-b7','and an older report still reads as one');
});

test('the calls that failed are the tab’s own memory, in a test session only', () => {
  assert.match(shim,/var FR_CALLS = \[\];/);
  assert.match(shim,/function frCallFail\(name, op, code\) \{\n\s*if \(!frHere\(\)\) return;/);
  assert.match(shim,/while \(FR_CALLS\.length > 10\) FR_CALLS\.shift\(\);/);
  assert.match(shim,/E\.frCalls = function \(\) \{ return frHere\(\) \? FR_CALLS\.slice\(\) : \[\]; \};/);
  assert.ok(!/localStorage\.setItem\('edictum\.fr\.calls/.test(shim),'and no key holds them');
});
