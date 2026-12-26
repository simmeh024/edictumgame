// The Report a bug button of the Forbidden Reach (docs/forbidden-reach.md › The pull requests of part 0, 14a).
// In a test session one button sits in the banner's top right corner on every page, above every popup; pressing it takes a
// picture of the screen as it was, before the sheet opens, and no report goes without one. What goes with a report
// is listed in the sheet before it is sent, word for word, and a password, a token, a letter or a line of chat is
// in none of it. The report is the Reach's own, written where the rest of the Reach is, and its number says so:
// FR-VIT-XXXX beside a real region's VIT-XXXXX.
// Run with: node --test test/forbidden-bug.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=gameSource(),shim=read('src/shim.js'),rules=read('firestore.rules'),walled=read('firestore.forbidden.rules');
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
  /* the sheet is painted into a root of its own, outside the game's, so a drawing never takes it away, and the
     picture leaves that root out */
  assert.match(SEC,/r\.id='fr-bug-root'/,'a root of its own');
  assert.match(SEC,/r\.innerHTML=FR_BUG\.open\?frBugSheet\(\):'';/,'which holds the sheet alone');
  assert.match(SEC,/ch\.id==='fr-bug-root'\)continue;/,'which the picture leaves out');
  assert.match(SEC,/if\(frBugMay\(\)\)\{/,'and none of it is set up outside a test session');
});

test('the button is in the banner’s top right corner, above every popup, and the banner keeps room for it', () => {
  /* the banner draws it at its end, and only in a test session; the button's code may come after the first drawing */
  const bar=cut('function frBar(){','\n}\n');
  assert.match(bar,/let bug='';try\{if\(frBugMay\(\)\)bug=frBugBtn\(\);\}catch\(e\)\{\}/);
  assert.match(bar,/\$\{frSwap\('pill'\)\}\$\{bug\}<\/div>`;/,'after the way home, at the banner’s end');
  /* in the corner of the banner, never of the screen, and above a popup as it always was */
  const css=game.slice(game.indexOf('.fr-bar{position:relative'),game.indexOf('.fr-bug-wrap{'));
  assert.match(css,/^\.fr-bar\{position:relative;padding-right:calc\(164px \+ /,'the banner keeps room for it');
  assert.match(css,/\.fr-bug-b\{position:absolute;top:7px;right:max\(12px,env\(safe-area-inset-right,0px\)\);z-index:3500;/);
  assert.doesNotMatch(css,/\.fr-bug-b\{[^}]*position:fixed/,'no longer a corner of the screen');
  assert.match(css,/@media \(max-width:640px\)\{\.fr-bar\{padding-right:calc\(76px \+ [^}]*\}\.fr-bug-b \.fr-bug-l\{display:none\}\.fr-bug-b \.fr-bug-s\{display:inline\}\}/,'and on a phone it says Bug');
  /* the picture is of the page, not of the press: the copy it is taken from drops the button */
  assert.match(SEC,/for\(const b of \[\.\.\.body\.querySelectorAll\('\[data-act="fr-bug-open"\]'\)\]\)b\.remove\(\);/);
  /* the sheet's click handler hears the banner's button too */
  assert.match(SEC,/closest\('#fr-bug-root \[data-act\],\.fr-bar \[data-act="fr-bug-open"\]'\)/);
});

test('the button says what it does in both languages, and "Bug" on a phone', () => {
  const {run,BUG}=page();
  const b=run('frBugBtn()');
  assert.match(b,/data-act="fr-bug-open" title="Report a bug" aria-label="Report a bug">/);
  assert.match(b,/<span class="fr-bug-l" aria-hidden="true">Report a bug<\/span><span class="fr-bug-s" aria-hidden="true">Bug<\/span>/);
  BUG.shotBusy=true;
  assert.match(run('frBugBtn()'),/ disabled title="Report a bug" aria-label="Taking the picture…">.*>Picture…<.*>…</);
  BUG.shotBusy=false;
  assert.match(page({lang:'fr'}).run('frBugBtn()'),/title="Signaler un bug" aria-label="Signaler un bug">.*>Signaler un bug<.*>Bug</);
});

test('while the picture is taken the banner’s button says so, in place, and pressing it is no step of the trail', async () => {
  const {ctx,run,BUG,TRAIL,listeners}=page();
  /* the banner's button as the page has it, and a div that parses what frBugBtn draws */
  const btn={disabled:false,innerHTML:'old',attrs:{},setAttribute(k,v){this.attrs[k]=v;}};
  ctx.document.querySelectorAll=sel=>sel==='.fr-bar [data-act="fr-bug-open"]'?[btn]:[];
  ctx.document.createElement=()=>({set innerHTML(h){this.h=h;},get firstElementChild(){const h=this.h;return {disabled:/ disabled /.test(h),getAttribute:k=>(new RegExp(k+'="([^"]*)"').exec(h)||[])[1],innerHTML:/^<button[^>]*>([\s\S]*)<\/button>$/.exec(h)[1]};},setAttribute(){},querySelector:()=>null});
  let mid=null;
  ctx.frShotTake=async()=>{mid={disabled:btn.disabled,label:btn.attrs['aria-label'],html:btn.innerHTML};return {d:'AAAA',m:'image/webp',w:8,h:6,url:'blob:x',own:false};};
  ctx.document.getElementById=()=>({innerHTML:'',querySelector:()=>null,focus(){}});
  await run('frBugOpen()');
  assert.deepEqual({disabled:mid.disabled,label:mid.label},{disabled:true,label:'Taking the picture…'});
  assert.match(mid.html,/Picture…/);
  assert.equal(btn.disabled,false,'and once it is taken, the button is itself again');
  assert.match(btn.innerHTML,/Report a bug/);
  assert.equal(BUG.open,true);
  /* the trail keeps what the tester did in the game, and the press of the button is not one of those */
  const press=(act,text)=>{const b={closest:()=>null,getAttribute:k=>k==='data-act'?act:null,textContent:text};listeners.click[0]({target:{closest:()=>b}});};
  press('fr-bug-open','Report a bug');
  assert.equal(TRAIL.length,0);
  press('go','Edicts');
  assert.equal(TRAIL.length,1,'while any other press is');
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

/* ───────── 14b: the team's side, the marks on the picture and the server's own build ───────── */

test('a box or an arrow drawn on the picture is shown over it, in the picture’s own pixels (14b)', () => {
  const {run,BUG}=page();
  BUG.shot={d:'AAAA',m:'image/webp',w:800,h:600,url:'blob:x',own:false};
  BUG.marks.push({k:'box',x1:110,y1:70,x2:10,y2:20},{k:'arrow',x1:300,y1:300,x2:200,y2:200});
  const svg=run('frBugMarksSvg()');
  assert.match(svg,/<rect x="10" y="20" width="100" height="50" fill="none" stroke="#e8175d" stroke-width="3"\/>/,'a box, whichever way it was dragged');
  assert.match(svg,/<line x1="300" y1="300" x2="200" y2="200" stroke="#e8175d" stroke-width="3"/,'an arrow');
  assert.match(svg,/<polygon points="200,200 [\d,\s-]+" fill="#e8175d"\/>/,'with its head where it was let go');
  /* where the pointer is, in the picture's pixels, whatever size the sheet draws it at, and never off its edge */
  const sv={getBoundingClientRect:()=>({left:100,top:50,width:400,height:300})};
  assert.deepEqual([...run('frMarkAt')(sv,{clientX:300,clientY:200})],[400,300]);
  assert.deepEqual([...run('frMarkAt')(sv,{clientX:900,clientY:0})],[800,0]);
  /* the sheet has the tools, and the marks over the picture */
  BUG.open=true;
  const sheet=run('frBugSheet()');
  assert.ok(sheet.includes('data-act="fr-bug-tool" data-v="box"')&&sheet.includes('data-act="fr-bug-tool" data-v="arrow"'),'a box and an arrow to choose');
  assert.ok(sheet.includes('class="fr-bug-marks"')&&sheet.includes('viewBox="0 0 800 600"'),'drawn over the picture');
  assert.ok(sheet.includes('data-act="fr-bug-undo"')&&sheet.includes('data-act="fr-bug-clear"'));
  /* a new picture starts with none */
  run('frBugDrop()');
  assert.equal(BUG.marks.length,0);
});

test('the marks go with the report, drawn into the picture; with none, the picture goes as it was taken (14b)', async () => {
  const {ctx,sent,run,BUG}=page();
  const ops=[];
  const g2d={drawImage:(...a)=>ops.push(['image',a.slice(1)]),strokeRect:(...a)=>ops.push(['box',a]),beginPath(){},
    moveTo:(...a)=>ops.push(['move',a]),lineTo:(...a)=>ops.push(['line',a]),stroke:()=>ops.push(['stroke']),closePath(){},fill:()=>ops.push(['fill'])};
  const make=ctx.document.createElement;
  ctx.document.createElement=k=>k==='canvas'?{width:0,height:0,getContext:()=>g2d,toBlob:cb=>cb({type:'image/webp',size:9})}:make(k);
  ctx.Image=class{decode(){return Promise.resolve();}};
  ctx.nwB64=async()=>'BAKED';
  BUG.shot={d:'AAAA',m:'image/webp',w:800,h:600,url:'blob:x',own:false};
  BUG.marks.push({k:'box',x1:10,y1:20,x2:110,y2:70},{k:'arrow',x1:300,y1:300,x2:200,y2:200});
  BUG.what='The button hides behind the map.';
  await run('frBugSend()');
  assert.equal(sent.length,1);
  assert.equal(sent[0].img.d,'BAKED','the marked picture goes, not the one taken');
  assert.deepEqual(ops.find(o=>o[0]==='image')[1],[0,0,800,600],'the picture first, at its own size');
  assert.deepEqual(ops.find(o=>o[0]==='box')[1],[10,20,100,50],'then the box');
  assert.deepEqual(ops.find(o=>o[0]==='move')[1],[300,300],'and the arrow, from where it was pressed');
  assert.deepEqual(ops.find(o=>o[0]==='line')[1],[200,200]);
  assert.ok(ops.some(o=>o[0]==='fill'),'with its head');
  /* the next report, with no marks, sends its picture untouched */
  const two=page();
  two.BUG.shot={d:'CCCC',m:'image/webp',w:8,h:6,url:'blob:x',own:false};two.BUG.what='Again.';
  await two.run('frBugSend()');
  assert.equal(two.sent[0].img.d,'CCCC');
});

test('the server tells the report its own build, asked for once a tab when the button is pressed (14b)', async () => {
  const {ctx,run,BUG}=page();
  let asked=0;
  ctx.window.claude={use:n=>n==='user'?{frBuild:async()=>{asked++;return 'a914e80f17';}}:null};
  ctx.frShotTake=async()=>({d:'AAAA',m:'image/webp',w:8,h:6,url:'blob:x',own:false});
  await run('frBugOpen()');
  assert.equal(BUG.srv,'a914e80f17');
  assert.equal(run('frBugEnv()').find(r=>r[0]==='Server')[1],'edictum-staging · build a914e80f17');
  run('frBugClose()');await run('frBugOpen()');
  assert.equal(asked,1,'once a tab');
  /* and a server that cannot be asked is said to be so, not guessed at */
  const other=page();
  other.ctx.frShotTake=ctx.frShotTake;
  await other.run('frBugOpen()');
  assert.match(other.run('frBugEnv()').find(r=>r[0]==='Server')[1],/^edictum-staging · its build could not be had$/);
});

test('the server’s build is a hash of its own source, the same wherever it runs, and asked by the Reach alone (14b)', async () => {
  const {mkdtempSync,writeFileSync}=await import('node:fs'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{fileURLToPath}=await import('node:url');
  const {serverBuildOf,serverBuild}=await import('../functions/build-id.js');
  const dir=mkdtempSync(join(tmpdir(),'edictum-build-'));
  writeFileSync(join(dir,'a.js'),'one');writeFileSync(join(dir,'b.json'),'{}');writeFileSync(join(dir,'.env.p'),'K=1');writeFileSync(join(dir,'world.gz'),'zz');
  const one=serverBuildOf(dir);
  assert.match(one,/^[0-9a-f]{10}$/);
  writeFileSync(join(dir,'.env.p'),'K=2');writeFileSync(join(dir,'world.gz'),'yy');
  assert.equal(serverBuildOf(dir),one,'what Deploy writes beside the code changes nothing');
  writeFileSync(join(dir,'a.js'),'two');
  assert.notEqual(serverBuildOf(dir),one,'the code does');
  assert.equal(serverBuild(),serverBuildOf(fileURLToPath(new URL('../functions/',import.meta.url))),'and the server reads its own');
  const accounts=read('functions/accounts.js');
  assert.match(accounts,/if \(d\.op === 'frBuild'\) \{\n\s*if \(!isTestCaller\(req\.auth\) && req\.auth\.token\.admin !== true\) throw new HttpsError\('permission-denied'/,'a test account’s question, or an admin’s');
  assert.match(shim,/frBuild: function \(\) \{\n\s*if \(!frHere\(\)\) return Promise\.resolve\(''\);/,'and the game asks it only in a test session');
});

/* the Bug reports page of the admin portal, on its own, with the portal around it stubbed: the reports (0590) and the
   bug desk that shows them (2026-12-11-bug-desk.js, up to its hooks) */
const BGA_SEC=cut("/* the admin portal's Bug reports page","/* ── hooks ── */");
const DESK_SEC=(()=>{const a=game.indexOf('const DESK={'),b=game.indexOf('/* ── hooks ── */',a);assert.ok(a>0&&b>a,'the bug desk');return game.slice(a,b);})();
/* the desk's team part (2026-12-11-desk-team.js): who may work it, who is looking, the inbox, several at once */
const TEAM_SEC=(()=>{const a=game.indexOf('const DKT={'),b=game.indexOf('/* ── hooks ── */',a);assert.ok(a>0&&b>a,'the desk’s team');return game.slice(a,b);})();
/* part 4 (2026-12-11-desk-train.js): the clocks, impact × urgency, Fixed by and the train */
const TRAIN_SEC=(()=>{const a=game.indexOf('const DKX={'),b=game.indexOf('/* ── hooks ── */',a);assert.ok(a>0&&b>a,'the desk’s clocks and train');return game.slice(a,b);})();
const VIEWS_SEC=(()=>{const a=game.indexOf('const DKO={'),b=game.indexOf('/* ── hooks ── */',a);assert.ok(a>0&&b>a,'the desk’s context and overview');return game.slice(a,b);})();
function portal(list){
  const ctx={esc:s=>String(s),rel:()=>'just now',adminTime:()=>'today',DAY:864e5,bgTicketId:id=>id,bgEnvRows:()=>[],bgWhereLabel:k=>k||'Not given',
    BG_ST:{new:'New',investigating:'Investigating',waiting:'Waiting for player',seen:'Confirmed',progress:'In progress',train:'On train',fixed:'Resolved',closed:'Closed',reopened:'Reopened'},BG_OFTEN:{once:'Once so far'},
    admhWho:b=>`<b>${b.name}</b> · <button type="button" class="linkish" data-act="admin-inspect" data-id="${b.by}">player</button>`,
    btPanel:()=>'',btAction(){},BUG_THREAD:{threads:{},staff:{},busy:{},errors:{}},KB:{list:[],busy:false,err:''},kbLoad(){},kbaSection:()=>'',admShell:(v,h)=>h,render(){},S:{view:'admin-bugs'},ADM_VIEWS:['admin-bugs'],portalRole:()=>'',
    bgApi:async()=>null,document:{getElementById:()=>null},URL:{createObjectURL:()=>'blob:x'},setTimeout:()=>0,localStorage:{getItem:()=>null,setItem(){}}};
  vm.createContext(ctx);vm.runInContext(BGA_SEC,ctx,{filename:'bug-portal.js'});vm.runInContext(DESK_SEC,ctx,{filename:'bug-desk.js'});vm.runInContext(TEAM_SEC,ctx,{filename:'desk-team.js'});vm.runInContext(TRAIN_SEC,ctx,{filename:'desk-train.js'});vm.runInContext(VIEWS_SEC,ctx,{filename:'desk-views.js'});
  const run=e=>vm.runInContext(e,ctx),BGA=run('BGA');
  BGA.list=list;
  return {ctx,run,BGA};
}
const REAL={id:'VIT-AB12C',by:'p1',ti:'The map stays blank',x:'It went white.',where:'map',often:'once',t:2,st:'new',name:'Bugland',reg:'meridian',img:false,note:'',fr:false,staff:{}};
const REACH={id:'FR-VIT-7Q2M',by:'t1',ti:'Nation: the desk drew nothing',x:'What happened:\nNothing.',where:'issues',often:'once',t:1,st:'new',name:'Testerland',reg:'forbidden',img:true,note:'',fr:true,staff:{}};

test('the portal lists the Reach’s reports beside the real ones, tagged, and a view and the search keep them apart (14b)', () => {
  const {run,BGA}=portal([REAL,REACH]);
  const listed=h=>[...h.matchAll(/<tr class="dk-r[^"]*" data-act="dk-open" data-id="([^"]+)"/g)].map(m=>m[1]);
  let html=run('bgaView()');
  assert.deepEqual(listed(html).sort(),['FR-VIT-7Q2M','VIT-AB12C'],'both, in one table');
  assert.match(html,/data-v="reach" aria-pressed="false"><span class="dk-v-l">Forbidden Reach<\/span><span class="dk-v-n">1<\/span>/,'with a view of the Reach’s own');
  assert.match(html,/data-v="open" aria-pressed="true"><span class="dk-v-l">All open<\/span><span class="dk-v-n">2<\/span>/);
  const reach=run('bgaItem')(REACH),real=run('bgaItem')(REAL);
  assert.ok(reach.includes('<span class="chip fr-bug-tag">Forbidden Reach</span>')&&reach.includes('fr-bug-rep'),'the Reach’s report wears its tag');
  assert.ok(!real.includes('fr-bug-tag'),'a real one does not');
  /* a test account has no real nation to inspect, and the public known bugs are the real world's: neither is offered */
  for(const act of ['admin-inspect','kba-from','bga-link'])assert.ok(!reach.includes(`data-act="${act}"`),'no '+act+' on a report of the Reach');
  for(const act of ['admin-inspect','kba-from','bga-link'])assert.ok(real.includes(`data-act="${act}"`),act+' on a real one, as before');
  assert.match(reach,/a test nation of the Forbidden Reach/);
  assert.match(reach,/never on the public list/);
  /* every status is the Reach's report's too, and a note goes in a letter inside the Reach */
  for(const st of ['seen','fixed','closed'])assert.match(reach,new RegExp(`id="dk-st-FR-VIT-7Q2M">[^]*<option value="${st}"`),st);
  assert.ok(reach.includes('data-act="dk-write" data-m="reply" data-st="fixed" data-id="FR-VIT-7Q2M"'),'and Resolve');
  assert.match(reach,/Reply to the tester/,'a reply goes to the tester');
  assert.match(reach,/sent in a system letter inside the Reach/);
  run('DESK.view="reach"');html=run('bgaView()');
  assert.deepEqual(listed(html),['FR-VIT-7Q2M'],'the Reach’s alone');
  run('DESK.view="all";DESK.q="from:real"');html=run('bgaView()');
  assert.deepEqual(listed(html),['VIT-AB12C'],'the real world’s alone');
  run('DESK.q=""');
  /* with no report of the Reach its view says none */
  const plain=portal([REAL]);
  assert.match(plain.run('bgaView()'),/Forbidden Reach<\/span><span class="dk-v-n">0<\/span>/);
});

test('the bug desk’s timeline: the report, the conversation, status letters, private notes and changes, oldest first (desk part 2)', () => {
  const {ctx,run}=portal([REAL]);
  run('S.staff=new Set(["adm1"]);S.uid="adm1";stfWho=id=>({name:id==="adm1"?"Pascal":"Yal"})');
  ctx.BUG_THREAD.threads[REAL.id]=[
    {a:'s',x:'Status: Confirmed. We see it too.',t:10,by:'adm1'},
    {a:'s',x:'Could you tell us which browser you use?',t:20,by:'adm1'},
    {a:'p',x:'I use Firefox.',t:30,by:'p1'}];
  const b={...REAL,staff:{own:'adm1',log:[{k:'e',by:'adm1',x:'set the priority to Urgent',t:5},{k:'n',by:'adm2',x:'Same as last week.',t:25}]}};
  const h=run('bgaItem')(b),tl=h.slice(h.indexOf('dk-tl-l'),h.indexOf('</ol>',h.indexOf('dk-tl-l')));
  const order=['sent the report','set the priority to Urgent','set the status: Confirmed','We see it too.','which browser','Same as last week.','I use Firefox.'];
  const at=order.map(x=>tl.indexOf(x));
  assert.ok(at.every(i=>i>=0),'every entry is there: '+at);
  assert.deepEqual([...at].sort((x,y)=>x-y),at,'oldest first');
  assert.match(tl,/<li class="dk-e note">[^]*Yal<\/b> · private note[^]*Same as last week/,'a private note says so, and who wrote it');
  assert.match(tl,/class="dk-e msg staff">[^]*You<\/b> replied <span class="dk-sent">letter sent/,'a reply says the player got a letter');
  assert.match(tl,/class="dk-e msg player">[^]*Bugland<\/b> wrote/);
  /* one composer: a reply or a private note, a saved reply, and a status with it */
  assert.match(h,/data-act="dk-mode" data-m="reply"[^>]*aria-checked="true">Reply to the player/);
  assert.match(h,/data-act="dk-mode" data-m="note"[^>]*aria-checked="false">Private note/);
  assert.match(h,/<option value="b:0">Ask for a screenshot<\/option>/);
  assert.match(h,/id="dk-cst-VIT-AB12C"[^>]*><option value="">New \(as it is\)/);
  assert.ok(!/id="dk-res-/.test(h),'no resolution until Fixed or Closed is chosen');
  run('DESK.cst["VIT-AB12C"]="closed";DESK.cres["VIT-AB12C"]="dup"');
  const c=run('bgaItem')(b);
  assert.match(c,/id="dk-res-VIT-AB12C"[^>]*>[^]*<option value="dup" selected>Duplicate/,'Closed asks for a resolution');
  assert.match(c,/Send and set the status/);
  run('DESK.cm["VIT-AB12C"]="note"');
  assert.match(run('bgaItem')(b),/Save the note and set the status/);
  /* the old free-text notes still show, until the first note on the timeline */
  assert.match(run('bgaItem')({...REAL,staff:{notes:'An old note.'}}),/Private notes from before[^]*An old note\./);
  assert.equal(run('dkFill')('Hi {player}, about {ticket}: {title}.',REAL),'Hi Bugland, about VIT-AB12C: The map stays blank.');
  assert.equal(run('dkFill')('Hi {player}.',{...REAL,name:''}),'Hi there.');
});

test('the portal loads both pages of reports, counts both, and a Reach that cannot be read leaves the real ones listed (14b)', async () => {
  const settle=()=>new Promise(r=>setTimeout(r,20));
  const {ctx,run,BGA}=portal(null);
  const asked=[];
  ctx.bgApi=async()=>({list:async(more,where)=>{asked.push(where||'real');return where==='fr'?{items:[{...REACH}],more:false}:{items:[{...REAL}],more:false};},
    staffAll:async ids=>Object.fromEntries(ids.map(id=>[id,{priority:id.startsWith('FR-')?'High':'Low'}]))});
  run('bgaLoad()');await settle();
  assert.deepEqual(asked.sort(),['fr','real']);
  assert.deepEqual(BGA.list.map(b=>b.id),['VIT-AB12C','FR-VIT-7Q2M']);
  assert.equal(BGA.list[1].staff.priority,'High','the Reach’s report has its staff notes from the Reach');
  assert.equal(BGA.n,2,'and both new ones are counted');
  ctx.bgApi=async()=>({list:async(more,where)=>{if(where==='fr')throw new Error('permission-denied');return {items:[{...REAL}],more:false};},staffAll:async()=>({})});
  run('bgaLoad()');await settle();
  assert.deepEqual(BGA.list.map(b=>b.id),['VIT-AB12C'],'the real ones stay listed');
  assert.match(BGA.frErr,/Forbidden Reach’s reports could not be loaded/);
  assert.equal(BGA.err,'');
  /* the count beside the page in the menu: the real world's new reports, counted, and the Reach's new ones once listed;
     the count itself never asks the Reach (the admin's own game asks it nothing until the page is opened) */
  BGA.list=[{...REAL},{...REACH},{...REACH,id:'FR-VIT-9ZZ2',st:'fixed'}];
  ctx.S.db={count:async()=>2};ctx.bgApi=async()=>{throw new Error('the count asked the Reach');};
  run('bgaCount()');await settle();
  assert.equal(BGA.n,3);
  BGA.list=null;run('bgaCount()');await settle();
  assert.equal(BGA.n,2,'and before the page is opened, the real ones alone');
  assert.ok(!/frNew|databases\/forbidden/.test(shim),'the shim has no count of the Reach’s own');
});

test('every answer to a report of the Reach is written in the Reach’s own database, and the tab’s own letters stay its own (14b)', () => {
  assert.match(shim,/function frBugId\(id\) \{ return \/\^FR-VIT-\/\.test\(String\(id \|\| ''\)\) \|\| frOldId\(id\); \}/);
  assert.match(shim,/function bugFs\(id\) \{ return \(frBugId\(id\) && A\.dbPath === '\(default\)' && E\.frDb\(A\.app\)\) \|\| A\.fs; \}/);
  /* each call about one report, on its own: none of them names the tab's own database */
  const a=shim.indexOf('  var bugsApi = Object.freeze({'),b=shim.indexOf('  function apiFor(online) {',a),api=shim.slice(a,b);
  const method=name=>{const i=api.indexOf('\n    '+name+': ');assert.ok(i>0,name);const j=api.slice(i+1).search(/\n    [a-zA-Z]+: /);return api.slice(i,j<0?undefined:i+1+j);};
  for(const m of ['image','set','link','thread','reply','staffGet','staffAll','staffSave','remove']){
    const body=method(m);
    assert.ok(/bugFs\(id\)/.test(body),m+' asks the report’s own database');
    assert.ok(!/A\.fs\./.test(body),m+' never the tab’s own');
  }
  assert.match(method('letters'),/A\.fs\.collection\('bugLetters\/' \+ u\.uid/,'the tab’s own letters, read where the tab is');
  assert.match(method('list'),/db = fr \? \(A\.dbPath === '\(default\)' && E\.frDb\(A\.app\)\) : A\.fs;/,'the Reach’s page, from an admin’s own tab alone');
  assert.match(method('set'),/'Confirmed issue ' \+ \(\/\^\(FR-\)\?VIT-\/\.test\(r\.id\)/,'and the Reach’s known bug names its number once');
});

test('what goes with a report is taken at the press, so the sheet shows and the report sends the same rows however long it takes (14b)', async () => {
  const {ctx,sent,run,BUG}=page();
  let now=1234;ctx.performance.now=()=>now;
  ctx.frShotTake=async()=>({d:'AAAA',m:'image/webp',w:8,h:6,url:'blob:x',own:false});
  await run('frBugOpen()');
  const taken=BUG.env.map(r=>r.join(': ')).join('\n');
  assert.match(taken,/Load: 800 ms to load, 1s in this session/);
  /* a minute and a half spent writing it */
  now+=90000;
  const sheet=run('frBugSheet()');
  assert.ok(sheet.includes('<dd>800 ms to load, 1s in this session</dd>'),'the sheet still shows the press');
  BUG.what='It stayed blank.';
  await run('frBugSend()');
  assert.equal(sent[0].r.env,taken,'and the report sends what it showed, line for line');
  assert.equal(BUG.env,null,'and the next report takes its own');
});

test('the desk’s clocks: a reply and a fix target per priority, stopped while waiting or on the train; Due and Overdue (bug desk, part 4)', () => {
  const {run}=portal([]),H=36e5,D=864e5,now=Date.UTC(2026,11,11,17,30);
  const clocks=b=>JSON.parse(JSON.stringify(run('dkClocks')(b,now)));
  const urgent={...REAL,t:now-5*H,staff:{priority:'Urgent'}};
  assert.deepEqual(clocks(urgent),{r:{due:now-H,late:true},f:{due:now+19*H,late:false}},'Urgent: reply in 4 h, fix in a day');
  assert.deepEqual(clocks({...urgent,ut:now-4*H}).r,null,'answered: the reply clock stops');
  assert.deepEqual(clocks({...urgent,ut:now-4*H,responseAt:now-H}).r,{due:now+3*H,late:false},'the player wrote since: it runs again from then');
  assert.deepEqual(clocks({...REAL,t:now-H,staff:{}}).f,{due:now-H+336*H,late:false},'no priority counts as Normal: 14 days to fix');
  for(const st of ['waiting','train','fixed','closed'])assert.deepEqual(clocks({...urgent,st}),{r:null,f:null},st+' stops the clocks');
  assert.equal(run('dkLate')(urgent,now),true);
  assert.match(run('dkDueHtml')(urgent,now),/class="dk-due late"[^>]*>Reply 1 h late</);
  assert.match(run('dkDueHtml')({...urgent,ut:now-H},now),/Fix in 19 h/);
  assert.match(run('dkDueHtml')({...urgent,st:'train'},now),/On the train/);
  assert.ok(run('dkDueKey')(urgent,now)<run('dkDueKey')({...urgent,ut:now-H},now),'sorting by Due puts the nearer first');
  run('DKX').sla={Urgent:[1,2],High:[24,72],Normal:'x',Low:[168,720],w:3};
  assert.deepEqual(JSON.parse(JSON.stringify(run('dkSla')())),{Urgent:[1,2],High:[24,72],Normal:[72,336],Low:[168,720],w:3},'the admins’ clocks; anything odd is the default');
  run('DKX').sla=null;
  assert.match(run('dkClockProps')({...REAL,st:'waiting',ut:now-D},now),/Closes itself .* unless the player answers/);
  assert.match(run('dkClockProps')({...REAL,st:'fixed',ut:now-D},now),/Closes itself .*a new report/);
});

test('impact × urgency set the priority; the next train; Fixed by and Error, not deployed (bug desk, part 4)', () => {
  const {run}=portal([]);
  const m=run('dkMatrix');
  assert.equal(m('all','now'),'Urgent');assert.equal(m('many','soon'),'High');assert.equal(m('some','soon'),'Normal');assert.equal(m('one','wait'),'Low');assert.equal(m('one',''),'');
  const slot=run('dkNextSlot');
  assert.equal(slot(Date.UTC(2026,11,11,17,30)),Date.UTC(2026,11,11,18));
  assert.equal(slot(Date.UTC(2026,11,11,18)),Date.UTC(2026,11,12,0),'at the slot itself: the one after');
  assert.equal(slot(Date.UTC(2026,11,11,23,59)),Date.UTC(2026,11,12,0));
  const tk={...REAL,st:'train',eta:Date.UTC(2026,11,11,18),staff:{pr:1068,dep:'err',depRun:'https://github.com/x/actions/runs/1'}};
  const p=run('dkTrainProps')(tk);
  assert.match(p,/<a href="https:\/\/github\.com\/simmeh024\/edictumgame\/pull\/1068"/);
  assert.match(p,/Error, not deployed\.<\/b>.*the next train tries again/);
  assert.match(run('dkStPill')(tk),/On train<\/span> <span class="dk-pill dk-dep-err">Error, not deployed/);
  assert.doesNotMatch(run('dkStPill')({...tk,staff:{pr:1068}}),/dk-dep-err/,'no error, no pill');
  assert.equal(run('dkPrOf')({staff:{pr:'12'}}),12);assert.equal(run('dkPrOf')({staff:{pr:-3}}),0);
  /* the team sets neither On train nor Reopened by hand */
  const h=run('bgaItem')({...REAL,st:'progress',staff:{pr:1068}});
  assert.doesNotMatch(h.match(/<select class="input dk-st-sel[^]*?<\/select>/)[0],/value="(train|reopened)"/);
  assert.match(h,/id="dk-imp-VIT-AB12C"/);assert.match(h,/id="dk-pr-VIT-AB12C"[^>]*value="1068"/);
  run('DESK').cst['VIT-AB12C']='fixed';
  assert.match(run('bgaItem')({...REAL,st:'progress',staff:{pr:1068}}),/Fixed by pull request #1068: sending checks with GitHub that it is merged/);
  assert.match(run('bgaItem')({...REAL,st:'progress',staff:{}}),/No pull request linked .*Resolved at once/);
});

/* part 5: the details of a report the way bgEnv writes them, read back as the game reads them */
const ENV=(ver,err,nat)=>[`Game version: ${ver}`,'Browser: Chrome',nat?`Nation: ${nat}`:'',`Recent errors: ${err||'None'}`].filter(Boolean).join('\n');
const J=x=>JSON.parse(JSON.stringify(x));
const envRows=t=>String(t||'').split('\n').map(l=>{const i=l.indexOf(': ');return i>0?[l.slice(0,i),l.slice(i+2)]:['',l];}).filter(r=>r[1]);
test('similar tickets, an old build, the area the staff chose, and the reporter (bug desk, part 5)', () => {
  const err='TypeError: x is undefined at game.js:1234:56';
  const A={...REAL,id:'VIT-AAAA1',ti:'Harbours vanish after a reload',where:'map',env:ENV('0123456789',err),t:10};
  const L=[A,
    {...REAL,id:'VIT-BBBB2',ti:'Something else entirely',where:'shop',env:ENV('0123456789','TypeError: x is undefined at game.js:99:1'),t:20},
    {...REAL,id:'VIT-CCCC3',ti:'The harbours vanish',where:'map',env:ENV('0123456789',''),t:30},
    {...REAL,id:'VIT-DDDD4',ti:'Reload makes harbours go',where:'war',env:ENV('0123456789',''),t:40},
    {...REAL,id:'VIT-EEEE5',ti:'Nothing alike',where:'war',env:ENV('0123456789',''),t:50},
    {...REAL,id:'FR-VIT-FFFF6',ti:'Harbours vanish after a reload',where:'map',env:ENV('0123456789',err),t:60,fr:true}];
  const {run,ctx}=portal(L);ctx.bgEnvRows=envRows;
  assert.equal(run('dkErrKey')(A),'typeerror: x is undefined at game.js:#:#','numbers do not count');
  const sim=run('dkSimilar')(A,L);
  assert.deepEqual(J(sim.map(s=>s.b.id)),['VIT-BBBB2','VIT-CCCC3','VIT-DDDD4'],'the same error first, then the most alike; never another world’s');
  assert.deepEqual(J(sim.map(s=>run('dkSimWhy')(s))),['the same error','the same area, 2 words of the title','2 words of the title']);
  /* an old build: two builds' hashes that differ; a development copy says nothing */
  assert.deepEqual(J(run('dkOldBuild')(A,'fedcba9876')),{v:'0123456789',cur:'fedcba9876'});
  assert.equal(run('dkOldBuild')(A,'0123456789'),null);assert.equal(run('dkOldBuild')(A,'a development copy'),null);
  assert.equal(run('dkOldBuild')({...A,env:ENV('a development copy')},'fedcba9876'),null);
  /* the staff's area over the player's: the table, the search and the dashboard follow it */
  const moved={...A,staff:{area:'war'}};
  assert.equal(run('dkWhere')(moved),'war');assert.equal(run('dkWhere')(A),'map');assert.equal(run('dkWhere')({...A,staff:{area:''}}),'map');
  const c=run('dkCtx')();
  assert.ok(run('dkMatch')(moved,run('dkParse')('area:war'),c)&&!run('dkMatch')(moved,run('dkParse')('area:map'),c));
  ctx.bgWhereOpts=cur=>`<option value="map"${cur==='map'?' selected':''}>Map</option><option value="war"${cur==='war'?' selected':''}>War</option>`;
  const h=run('bgaItem')(moved);
  assert.match(h,/<select class="input dk-area" id="dk-area-VIT-AAAA1"[^>]*><option value="map">Map<\/option><option value="war" selected>/);
  assert.match(h,/The player chose: map/);
  assert.match(h,/<h3 class="dk-h3">Similar tickets<\/h3>.*VIT-BBBB2/s);
  assert.match(h,/data-act="dk-copy" data-id="VIT-AAAA1">Copy for Claude/);
  /* the reporter: the nation's size, how long they had played, their other reports */
  const day=864e5,founded=Date.parse('1 Dec 2026'),me={...A,by:'p9',t:founded+12.5*day,env:ENV('0123456789','','2.4M people, 3 cities, founded 1 Dec 2026')};
  const rep=run('dkReporter')(me,[me,{...REAL,id:'VIT-MINE2',by:'p9',t:5},{...REAL,id:'VIT-OTHR3',by:'p8'}]);
  assert.match(rep,/<dt>Nation<\/dt><dd>2\.4M people, 3 cities<\/dd>/);
  assert.match(rep,/<dt>Playing<\/dt><dd>12 days when they reported/);
  assert.match(rep,/1 more: <button[^>]*data-id="VIT-MINE2"/);assert.doesNotMatch(rep,/VIT-OTHR3/);
  assert.doesNotMatch(rep,/Help queries/,'no help queries loaded: nothing said');
  assert.equal(run('dkReporter')({...me,fr:true},[]),'','a tester of the Reach has no player to look at');
});
test('Copy for Claude: the ticket as a brief, without the player’s account or nation (bug desk, part 5)', () => {
  const tk={...REAL,by:'uid-secret-1',name:'Secretland',env:ENV('0123456789','TypeError: boom','5 people, 1 city, founded 1 Dec 2026'),img:true,
    staff:{priority:'High',pr:4242,log:[{k:'n',x:'Probably the harbour cache.',by:'a1',t:3},{k:'e',x:'set the priority to High',by:'a1',t:4}]}};
  const {run,ctx}=portal([tk]);ctx.bgEnvRows=envRows;
  run('BUG_THREAD').threads[tk.id]=[{a:'s',x:'Which browser?',t:5},{a:'p',x:'Chrome,\n on Windows',t:6}];
  const t=run('dkBrief')(tk);
  assert.match(t,/^Edictum bug report VIT-AB12C: The map stays blank\nStatus: New · priority: High · area: map · how often: Once so far · from the real regions/);
  assert.match(t,/What the player wrote:\nIt went white\./);
  assert.match(t,/- Game version: 0123456789\n- Browser: Chrome\n- Recent errors: TypeError: boom/);
  assert.match(t,/a screenshot/);
  assert.match(t,/The conversation:\n- The team: Which browser\?\n- The player: Chrome, on Windows/);
  assert.match(t,/private notes \(leave these out of a public issue\):\n- Probably the harbour cache\./);
  assert.doesNotMatch(t,/set the priority/,'the staff’s changes are not notes');
  assert.match(t,/Linked pull request: #4242/);
  assert.doesNotMatch(t,/uid-secret-1|Secretland|5 people/,'no account, nation or size');
});
test('the dashboard’s sums, the board’s columns and one queue (bug desk, part 5)', () => {
  const day=864e5,now=new Date(2026,11,20,15).getTime(),at=(d,h=10)=>new Date(2026,11,20-d,h).getTime();
  const L=[
    {...REAL,id:'VIT-N1',st:'new',t:at(0),where:'map',staff:{}},
    {...REAL,id:'VIT-N2',st:'progress',t:at(2),where:'map',responseAt:at(1),staff:{own:'a1',priority:'Urgent',fa:at(2)+2*36e5}},
    {...REAL,id:'VIT-F1',st:'fixed',t:at(5),ut:at(1),where:'war',staff:{fa:at(5)+30*36e5,rs:at(1)}},
    {...REAL,id:'VIT-C1',st:'closed',t:at(40),ut:at(3),where:'war',staff:{}},
    {...REAL,id:'VIT-W1',st:'waiting',t:at(4),where:'shop',staff:{area:'map'}},
    {...REAL,id:'VIT-T1',st:'train',t:at(3),where:'war',staff:{fa:at(3)+1e3}}];
  const {run}=portal(L),c={...run('dkCtx')(),now,who:id=>id==='a1'?'Ada':id};
  const d=run('dkDashData')(L,now,c);
  assert.equal(d.days.length,30);assert.equal(new Date(d.days[29].t).getDate(),20,'the last day is today');
  const by=k=>d.days.find(x=>new Date(x.t).getDate()===new Date(at(k)).getDate());
  assert.deepEqual(J([by(0).n,by(2).n,by(5).n,by(4).n,by(3).n]),[1,1,1,1,1]);
  assert.equal(by(1).r,1,'resolved on its rs');assert.equal(by(3).r,1,'an older one closed: the day of its last change');
  assert.deepEqual(J([d.open,d.nw,d.reply]),[4,1,1]);
  /* first replies: 2 h (Urgent: 4 h target, in), 30 h (Normal, 72 h: in), 1 s; resolved: 4 days (Normal fix 14 d: in) */
  assert.equal(d.faN,3);assert.equal(d.fa,2*36e5);assert.equal(d.faIn,1);
  assert.equal(d.rsN,1);assert.equal(d.rs,4*day);assert.equal(d.rsIn,1);
  assert.deepEqual(J(d.area.map(x=>[x.k,x.n])),[['map',3],['war',1]],'the staff’s area counts');
  assert.deepEqual(J(d.own.map(x=>[x.l,x.n])),[['Nobody yet',3],['Ada',1]]);
  assert.deepEqual(J(d.old.map(b=>b.id)),['VIT-W1','VIT-T1','VIT-N2','VIT-N1']);
  assert.equal(run('dkMed')([3,1,2]),2);assert.equal(run('dkMed')([4,1,2,3]),2.5);assert.equal(run('dkMed')([]),null);
  assert.deepEqual(J([1,4,5,9,10,23,40,99].map(run('dkNice'))),[1,1,2,5,5,10,10,50]);
  const svg=run('dkChart')(d.days);
  assert.equal((svg.match(/class="dk-ch-hit"/g)||[]).length,30,'a hover target a day');
  assert.match(svg,/aria-label="Today: 1 new, 0 resolved"/);
  /* the board: a column per status, Resolved for seven days */
  const cols=run('dkBoardCols')(L,{...c,now});
  assert.deepEqual(J(cols.map(x=>[x.k,x.rows.map(b=>b.id).join()])),[['new','VIT-N1'],['investigating',''],['seen',''],['progress','VIT-N2'],['waiting','VIT-W1'],['reopened',''],['train','VIT-T1'],['fixed','VIT-F1']]);
  /* one queue: the team's turn first, the longest waiting first */
  const {run:r2,ctx:c2}=portal(L);
  c2.ADMH={d:{open:[{id:'s1',x:'\nHow do I trade?\nThanks',name:'Tradeland',t:at(6),lt:at(6),w:'s'},{id:'s2',x:'Ok',t:at(1),lt:at(1),w:'p'}],closed:[],mail:[{id:'m1',x:'Refund please',email:'a@b.c',st:'open',t:at(8),lt:at(8),w:'s'},{id:'m2',x:'old',st:'closed',t:at(9)}]}};
  c2.ADM={d:{reports:[{id:'r1',name:'Rudeland',t:at(7)}]}};c2.admRepThing=()=>'news comment';
  const q=r2('dkQItems')();
  assert.deepEqual(J(q.map(x=>x.k+':'+x.id)),['mail:m1','rep:r1','help:s1','bug:VIT-N2','bug:VIT-N1','bug:VIT-W1','bug:VIT-T1','help:s2']);
  assert.equal(q[2].ti,'How do I trade?');assert.equal(q[1].ti,'Reported: news comment');
  assert.equal(r2('dkQCount')(),5);
});

test('the desk times replies through a copy of the reports API, which is frozen (bug desk, part 5)', async () => {
  const {run,BGA}=portal([{...REAL,id:'VIT-W1',st:'new',staff:{}}]);
  const calls=[],api=Object.freeze({set:async(id,st)=>{calls.push('set:'+id+':'+st);return 1;},reply:async id=>{calls.push('reply:'+id);return 2;},
    staffSave:async(id,p)=>{calls.push('save:'+id+':'+Object.keys(p).sort().join(','));},list:async()=>'listed'});
  run('S').isOwner=true;
  const w=run('dkApiWrap')(api);
  assert.ok(Object.isFrozen(w),'the copy is frozen too');
  assert.equal(run('dkApiWrap')(api),w,'and made once');
  assert.equal(await w.list(),'listed','the other calls are the API’s own');
  assert.equal(await w.set('VIT-W1','fixed'),1);
  assert.deepEqual(calls,['set:VIT-W1:fixed','save:VIT-W1:fa,rs'],'a status is timed: the first answer, and resolved');
  assert.ok(BGA.list[0].staff.fa>0&&BGA.list[0].staff.rs>0);
  await w.reply('VIT-W1');
  assert.deepEqual(calls.slice(2),['reply:VIT-W1'],'a reply after the first answer times nothing more');
});

/* 12 December 2026, VIT-FBFXN: a report the Reach got before 14a numbered its own (FR-VIT-) has a plain VIT- number. The
   desk asked (default) for it and Resolve said "Report not found", while Fixed by, the owner and the priority went to
   (default)'s bugStaff. forbidden-enter-e2e resolves one in a browser */
test('a Reach report with a plain VIT- number is known by the list it came in, and its staff record at home comes along', () => {
  assert.match(shim,/function frOldId\(id\) \{ id = String\(id \|\| ''\); return FR_LISTED\[id\] === 1 && !\/\^FR-VIT-\/\.test\(id\); \}/);
  assert.match(shim,/function frBugId\(id\) \{ return \/\^FR-VIT-\/\.test\(String\(id \|\| ''\)\) \|\| frOldId\(id\); \}/,'every call about it goes to the Reach (bugFs), and the desk tags it (bugOf)');
  assert.match(shim,/if \(fr\) \{ bugsCursorFr = last; qs\.docs\.forEach\(function \(d\) \{ FR_LISTED\[d\.id\] = 1; \}\); \}/,'the ids come from the Reach’s own list');
  const fos = shim.slice(shim.indexOf('function frOldStaff(id, db) {'), shim.indexOf('function frOldStaff(id, db) {') + 400);
  assert.match(fos,/if \(db === A\.fs \|\| !frOldId\(id\)\) return Promise\.resolve\(null\);/,'only for such a report, read from the Reach');
  assert.match(fos,/A\.fs\.doc\('bugStaff\/' \+ str\(id, 40\)\)\.get\(\)/,'its record at home');
  const get = shim.slice(shim.indexOf('    staffGet: function (id) {'), shim.indexOf('    staffSave: function (id, d, entry) {'));
  assert.match(get,/return s\.exists \? s\.data\(\) : frOldStaff\(id, db\)\.then\(function \(was\) \{ return was \|\| \{\}; \}\);/,'shown while the Reach has none of its own');
  const save = shim.slice(shim.indexOf('    staffSave: function (id, d, entry) {'), shim.indexOf('    known: function () {'));
  assert.match(save,/var from = snap\.exists \? snap\.data\(\) : \(was \|\| \{\}\), out = snap\.exists \? doc : Object\.assign\(\{\}, from, doc\);/,'the first write in the Reach starts from it');
  assert.match(save,/if \(item\) out\.log = \(Array\.isArray\(from\.log\) \? from\.log : \[\]\)\.concat\(\[item\]\)\.slice\(-300\);/,'log and all');
  assert.match(save,/if \(!item && !was\) return ref\.set\(doc, \{ merge: true \}\);/,'any other plain save as before');
});
