// The Forbidden Reach, part 0 PR 1 (docs/forbidden-reach.md): the role and the Ministry's letter, in the game. A player who
// holds the role (the claim fr on their token, S.frRole, and their record frRole/{uid}, which their game listens to) finds
// the page #forbidden in their menu and a letter from The Ministry of Secret Development, in English or French, with the
// rules and "I understand", which opens the way in (PR 6). Nobody else sees any of it, and taking the role away closes it in an
// open tab. The admin gives the role on a player's page and lists the holders (functions/forbidden.js,
// test/forbidden-role.test.mjs). The region is in no list of real regions. In a browser: test/forbidden-e2e.mjs.
// Run with: node --test test/forbidden-reach.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadWorld} from '../jobs/fx/world.mjs';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8');
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const SEC=upto('/* ───────── the Forbidden Reach: the role and the Ministry','/* ───────── Staff (#staff');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flush=()=>new Promise(r=>setImmediate(r));

/* the section's own code, with the game around it stood in for */
function page({frRole=false,isOwner=false,pv=null,obs='',view='nation',lang='en',answers={},fresh=false,player=null,frIn=false,frAdmin=false}={}){
  const calls=[],toasts=[],snaps=[],merges=[],timers=[],went=[];
  const S={uid:'me',view,frRole,isOwner,frIn,frAdmin,nation:{name:'Testland'},msgPeer:null};
  /* the region itself (PR 5): REG_BY_ID alone knows it, and the admin page's "The region" section reads it */
  const FR_R={id:'forbidden',name:'the Forbidden Reach',short:'A region that appears on no map',geo:{lat:[34,-22]},lz:2,nn:['Nullmark','Errata']};/* as the build leaves it in every page outside the Reach: names only */
  /* FR_IN: this tab is in the Reach itself, as the holder's test account (PR 6) */
  const ctx={S,PV:pv,OBS:obs,FR_IN:frIn,esc,regName:id=>({greywater:'Greywater',terra:'Terra'})[id]||'a distant region',adminTime:t=>'T'+t,fmtDate:t=>'D'+t,
    REG_BY_ID:{forbidden:FR_R},regNpcNames:R=>R.nn,regClimate:()=>'Warm to subtropical',regCap:()=>350,fmt0:v=>String(v),cap1:x=>String(x).charAt(0).toUpperCase()+String(x).slice(1),obsEnter:()=>{},
    uiLang:()=>lang,FR_UI:{},OFFICES:{},DM_SOURCES:[],dmSeal:(b,i,p)=>`<svg data-b="${b}">${p}</svg>`,dmSetPeer:id=>{S.msgPeer=id;},
    messagesView:()=>'<ol class="bubs">letters</ol><p class="hint dm-note">Offices write…</p>',
    adminMentorRole:()=>'<div class="adp-role">Mentor</div>',ADMX:{player},
    EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},NAV_SVG:p=>'<svg>'+p+'</svg>',ADM_ICONS:{},ADM_VIEWS:[],
    navGroups:()=>[{k:'other',l:'Other',items:[['devnews','Development news'],['forbidden','Forbidden Reach']]},{k:'x',l:'X',items:[['forbidden','Forbidden Reach']]}],
    navAfter:()=>{},foundView:()=>'the charter',found:()=>{},dissolve:()=>Promise.resolve(),sgCarry:()=>null,shell:()=>'the game',go:v=>{went.push(v);S.view=v;},admShell:(v,body)=>`<main data-adm="${v}">${body}</main>`,render:()=>{ctx.renders++;},renders:0,
    /* the Shop, which the Reach's own section answers for in a test session (part 0, PR 8) */
    SHOP_IDS:{},SHOP_PRODUCTS:[],SHOP:{uid:'',doc:null,cfg:null},czVer:0,shopEnum:()=>{},shopConnect:()=>{},shopOwns:()=>false,shopVip:()=>null,shopMember:()=>false,shopHeld:()=>[],shopStatus:()=>null,shopReq:async()=>({}),shopCta:()=>'',shopView:()=>'',
    adminRequest:async d=>{calls.push(d);const a=answers[d.op];if(a instanceof Error)throw a;return typeof a==='function'?a(d):a;},toast:m=>toasts.push(m),
    setTimeout:f=>{timers.push(f);return 0;},document:{addEventListener(){}},
    window:{claude:{use:async k=>k==='user'?{frRefresh:async()=>fresh,
      frEnter:async()=>{ctx.enters++;if(answers.frEnter instanceof Error)throw answers.frEnter;return {ok:true};},
      frLeave:async()=>{ctx.leaves++;if(answers.frLeave instanceof Error)throw answers.frLeave;return {ok:true};}}:null}},enters:0,leaves:0,Promise,Set,Array,Object,String,Math,Date,Number};
  S.db={collection:c=>({doc:id=>({as(){return this;},onSnapshot:(fn,err)=>{snaps.push({c,id,fn,err});return ()=>{};},
    merge:async d=>{merges.push({c,id,d});if(answers.merge instanceof Error)throw answers.merge;}})})};
  vm.runInNewContext(SEC,ctx);
  return Object.assign(ctx,{calls,toasts,snaps,merges,timers,went,FBR:vm.runInContext('FBR',ctx)});
}
const navHas=g=>g.navGroups().some(x=>x.items.some(([v])=>v==='forbidden'));
const letters=g=>g.DM_SOURCES.flatMap(f=>f(g.S.nation));
/* the record arrives (or goes) as the listener hears it */
const record=(g,d)=>g.snaps.at(-1).fn({id:'me',exists:!!d,data:()=>d||undefined});

test('the Forbidden Reach is in no list of real regions: not the game’s, not the rules’, not the server’s',()=>{
  const ids=loadWorld(game).regions.map(r=>r.id);
  assert.ok(ids.includes('greywater')&&ids.length>20,'the real regions are read');
  assert.ok(!ids.includes('forbidden'),'not among the game’s regions');
  const inRules=rules.match(/function region\(r\) \{\s*return r in \[([^\]]+)\]/);
  assert.ok(inRules&&inRules[1].includes("'greywater'"));
  assert.ok(!inRules[1].includes('forbidden'),'not among the regions a save may name');
  const data=JSON.parse(readFileSync(new URL('../functions/civic-data.json',import.meta.url),'utf8'));
  assert.ok(!data.regions.some(r=>r.id==='forbidden'),'not among the regions the server saves');
  /* PR 5 added the region itself (REGION_FR), kept out of REGIONS: REG_BY_ID alone knows it, so no list, count,
     picker or ranking of the real world can reach it (test/forbidden-region.test.mjs holds the snapshot) */
  assert.ok(/^const REGION_FR=\{$/m.test(game),'the region itself is in the game');
  assert.ok(/^const REGIONS=\[REGION_MER\]\.concat\(REGIONS_EXTRA\);$/m.test(game),'and REGIONS is the real regions alone');
  assert.ok(!loadWorld(game).regions.some(r=>r.id==='forbidden'),'nor is it among the regions the jobs read');
});

test('without the role there is nothing: no menu entry, no letter, no Ministry among the offices, no read, and the page goes back to the nation',()=>{
  const g=page({view:'forbidden'});
  assert.equal(navHas(g),false);
  assert.deepEqual(letters(g),[]);
  assert.equal('office-secret' in g.OFFICES,false,'not in Settings › Letters either');
  assert.equal(g.snaps.length,0,'nothing is listened to');
  assert.equal(g.messagesView(),'<ol class="bubs">letters</ol><p class="hint dm-note">Offices write…</p>');
  const html=g.VIEWS_EXT.forbidden();
  assert.doesNotMatch(html,/Forbidden|Reach|Ministry|Citadel/,'not a word of it');
  g.timers.forEach(f=>f());
  assert.equal(g.S.view,'nation','typed in, the page goes back to the nation');
  assert.equal(g.shell(),'the game','and no admin page for a player');
  g.S.view='admin-forbidden';assert.equal(g.shell(),'the game');
  // before the token is read, nothing at all, and no going back yet
  const early=page({view:'forbidden'});early.S.frRole=undefined;
  assert.doesNotMatch(early.VIEWS_EXT.forbidden(),/Forbidden/);
  assert.equal(early.timers.length,0);
});

test('a holder gets the Ministry’s letter, in English, with the codename and the rules, and the page in their menu',()=>{
  const g=page({frRole:true});
  assert.equal(navHas(g),true);
  assert.equal(g.snaps.length,1,'the holder’s game listens to their record');
  assert.deepEqual({c:g.snaps[0].c,id:g.snaps[0].id},{c:'frRole',id:'me'});
  assert.deepEqual(letters(g),[],'no letter before the record is read');
  record(g,{t:1000,ok:0});
  assert.equal(g.OFFICES['office-secret'].name,'The Ministry of Secret Development');
  const [l,...more]=letters(g);
  assert.equal(more.length,0,'one letter');
  assert.equal(l.peer,'office-secret');assert.equal(l.t,1000);
  assert.match(l.x,/^THE MINISTRY OF SECRET DEVELOPMENT\nClassified\. For the addressee only\.\n\nTo the leader of Testland,/);
  assert.match(l.x,/Operation Citadel Ares, with its sister works Pax Aeterna and Doctrina Imperii/);
  assert.match(l.x,/1\. No screenshots\. [^\n]+\n\n2\. No sharing\. Nothing you see in the Reach is mentioned in chat, on Discord, on social media or anywhere else/);
  assert.match(l.x,/3\. Nothing is final\. What you see may change or vanish, and all you build there is wiped at the end\./);
  assert.match(l.x,/4\. Report everything\. The Report a bug button is on every page\. It takes a picture of your screen and adds technical details/);
  assert.match(l.x,/Breaking these rules ends your access\./);
  assert.match(l.x,/By order of the Minister,\nThe Ministry of Secret Development$/);
  // the letter carries "I understand" below it, and only that letter
  g.S.msgPeer='office-secret';
  assert.match(g.messagesView(),/<div class="row fbr-ack" data-no-tr><button type="button" class="btn" data-act="fbr-ack">I understand<\/button><\/div><p class="hint dm-note">/);
  g.S.msgPeer='office-team';
  assert.doesNotMatch(g.messagesView(),/fbr-ack/);
  // the page: the rules again, and the way in locked until "I understand"
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/<h1>The Forbidden Reach<\/h1>/);
  assert.match(html,/Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii/);
  assert.equal((html.match(/<li><b>/g)||[]).length,4,'the four rules');
  assert.match(html,/data-act="fbr-letter">Read the Ministry’s letter</);
  assert.match(html,/data-act="fbr-ack">I understand</);
  // the way in, shut until "I understand" (PR 6 opens it: test/forbidden-enter.test.mjs)
  assert.match(html,/<button type="button" class="btn" data-act="fbr-enter" disabled aria-describedby="fbr-soon">Enter the Forbidden Reach<\/button><span class="hint" id="fbr-soon">Press “I understand” first<\/span>/);
  assert.doesNotMatch(html,/admin portal/,'no admin link for a player');
  assert.equal(g.NAV_LABELS.forbidden,'Forbidden Reach');
  assert.equal(g.FR_UI['Forbidden Reach'],'Confins interdits');
});

test('“I understand” stamps the record once, and opens the way in',async()=>{
  const g=page({frRole:true});
  g.navGroups();record(g,{t:1000,ok:0});
  await g.fbrAck();
  assert.deepEqual(g.merges.map(m=>({...m,d:{...m.d}})),[{c:'frRole',id:'me',d:{ok:1}}],'the shim writes the server’s time');
  record(g,{t:1000,ok:2000});
  await g.fbrAck();
  assert.equal(g.merges.length,1,'once');
  g.S.msgPeer='office-secret';
  assert.match(g.messagesView(),/You pressed “I understand” on D2000\./);
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/<button type="button" class="btn" data-act="fbr-enter" aria-describedby="fbr-soon">Enter the Forbidden Reach</,'the way in is open once they have pressed it');
  assert.match(html,/The Ministry opens the Reach to you here\./);
  assert.doesNotMatch(html,/data-act="fbr-ack"/);
  // refused, it says so
  const h=page({frRole:true,answers:{merge:Object.assign(new Error('Missing or insufficient permissions.'),{code:'permission-denied'})}});
  h.navGroups();record(h,{t:1,ok:0});
  await h.fbrAck();
  assert.match(h.FBR.ackErr,/That did not work: Missing or insufficient permissions\./);
  assert.equal(h.FBR.ackBusy,false);
});

test('in French, the letter and the page are in French',()=>{
  const g=page({frRole:true,lang:'fr'});
  g.navGroups();record(g,{t:1000,ok:0});
  const [l]=letters(g);
  assert.match(l.x,/^LE MINISTÈRE DU DÉVELOPPEMENT SECRET\nClassifié\. Réservé au destinataire\.\n\nAu dirigeant de Testland,/);
  assert.match(l.x,/les Confins interdits, vous est désormais ouverte\. Vous y trouverez l’opération Citadel Ares, avec ses œuvres sœurs Pax Aeterna et Doctrina Imperii/);
  assert.match(l.x,/1\. Aucune capture d’écran\.[^\n]+\n\n2\. Aucun partage\.[^\n]+\n\n3\. Rien n’est définitif\.[^\n]+\n\n4\. Signalez tout\./);
  assert.match(l.x,/Enfreindre ces règles met fin à votre accès\./);
  assert.match(l.x,/Par ordre du ministre,\nLe ministère du Développement secret$/);
  assert.doesNotMatch(l.x,/[A-Z][a-z]+ the |screenshot|Ministry/,'no English left in it');
  g.S.msgPeer='office-secret';
  assert.match(g.messagesView(),/data-act="fbr-ack">J’ai compris</);
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/<h1>Les Confins interdits<\/h1>/);
  assert.match(html,/Entrer dans les Confins interdits<\/button><span class="hint" id="fbr-soon">Appuyez d’abord sur « J’ai compris »</);
  // the English letter, asked for, is the same in both
  assert.equal(g.fbrLetter({name:'X'},false).split('\n\n').length,g.fbrLetter({name:'X'},true).split('\n\n').length,'paragraph for paragraph');
});

test('taking the role away closes it at once in an open tab: the page, the letter, the menu entry and the claim',async()=>{
  const g=page({frRole:true,view:'forbidden',fresh:false});
  g.navGroups();record(g,{t:1000,ok:2000});
  assert.equal(g.fbrHolds(),true);
  g.S.msgPeer='office-secret';
  record(g,null);
  assert.equal(g.fbrHolds(),false);
  assert.equal(g.S.view,'nation','off the page');
  assert.equal(g.S.msgPeer,null,'and out of the letter');
  assert.equal('office-secret' in g.OFFICES,false);
  assert.deepEqual(letters(g),[]);
  assert.equal(navHas(g),false);
  await flush();await flush();
  assert.equal(g.S.frRole,false,'a fresh token, without the claim');
  // a claim without its record (taken away between loads) is no role either
  const h=page({frRole:true,view:'forbidden'});
  h.navGroups();record(h,null);
  assert.equal(h.fbrHolds(),false);assert.equal(h.S.view,'nation');
});

test('an admin viewing a player, or a tab observing another region, shows none of it and reads nothing',()=>{
  for(const g of [page({frRole:true,pv:{uid:'x',reg:'greywater'}}),page({frRole:true,obs:'terra'})]){
    assert.equal(g.fbrHolds(),false);
    assert.equal(navHas(g)&&!!g.PV,false);
    assert.deepEqual(letters(g),[]);
    assert.equal(g.snaps.length,0);
  }
});

test('the admin sees the page, with the way to the holders, and gives or takes the role on a player’s page',async()=>{
  const g=page({isOwner:true});
  assert.equal(navHas(g),true);
  assert.deepEqual(letters(g),[],'no letter for the admin unless they hold the role');
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/Players who hold the Forbidden Reach role see this page/);
  assert.match(html,/data-v="admin-forbidden"/);
  assert.doesNotMatch(html,/fbr-ack/);
  assert.ok(g.ADM_VIEWS.includes('admin-forbidden'));
  // the role, beside the others on the player's page
  const reg={uid:'p1',exists:true,account:{kind:'registered',fr:false}};
  let tile=g.adminMentorRole(reg);
  assert.match(tile,/^<div class="adp-role">Mentor<\/div><div class="adp-role fbr-role"><p class="adp-role-h"><b>Forbidden Reach<\/b> <span class="chip">Not a tester<\/span><\/p><button type="button" role="switch" class="adp-sw" aria-checked="false" data-act="fbr-role" data-v="on" data-id="p1">/);
  for(const [p,why] of [[{uid:'g',exists:true,account:{kind:'guest'}},/Only a registered nation can hold it/],[{uid:'n',exists:false,account:{kind:'registered'}},/no nation just now/],
    [{uid:'b',exists:true,banned:true,account:{kind:'registered'}},/This player is banned\./],[{uid:'z',exists:true,account:null},/No account stands behind this nation\./]]){
    tile=g.fbrRoleTile(p);
    assert.match(tile,/data-act="fbr-role" data-v="on" data-id="[a-z]+" disabled>/,'no switch to press');
    assert.match(tile,why);
  }
  g.ADMX.player=reg;
  const r=page({isOwner:true,player:reg,answers:{setFr:d=>({uid:d.uid,name:'Testland',fr:d.on})}});
  await r.fbrRoleSet('p1',true);
  assert.deepEqual({...r.calls.at(-1)},{op:'setFr',uid:'p1',on:true});
  assert.equal(reg.account.fr,true);
  assert.match(r.FBR.roleMsg,/^Given\. At their next load/);
  tile=r.fbrRoleTile(reg);
  assert.match(tile,/<span class="chip ok">Tester<\/span>/);
  assert.match(tile,/aria-checked="true" data-act="fbr-role" data-v="off" data-id="p1">/);
  await r.fbrRoleSet('p1',false);
  assert.deepEqual({...r.calls.at(-1)},{op:'setFr',uid:'p1',on:false});
  assert.match(r.FBR.roleMsg,/^Taken away\. The Forbidden Reach is closed to them, in an open tab too\./);
  // another player's page starts without the last message
  assert.doesNotMatch(r.fbrRoleTile({uid:'p2',exists:true,account:{kind:'registered'}}),/Taken away/);
  // a moderator's view of a player page has no such tile
  assert.equal(page({isOwner:false}).fbrRoleTile(reg),'');
});

test('Admin portal › Forbidden Reach lists the holders with a count, and when each pressed “I understand”',async()=>{
  const rows=[{uid:'u1',name:'Alphaland',reg:'greywater',t:5,ok:7},{uid:'u2',name:'Gone Away',reg:'',t:4,ok:0,gone:true}];
  const g=page({isOwner:true,view:'admin-forbidden',answers:{frRoles:{at:9,count:2,rows},setFr:d=>({uid:d.uid,name:'Alphaland',fr:false})}});
  await g.fbrAdmLoad();
  assert.deepEqual({...g.calls.at(-1)},{op:'frRoles'});
  let html=g.shell();
  assert.match(html,/data-adm="admin-forbidden"/);
  assert.match(html,/<p class="hint" id="fbra-count">2 testers<\/p>/);
  assert.match(html,/<b>Alphaland<\/b><\/td><td>Greywater<\/td><td>T5<\/td><td>T7<\/td>/);
  assert.match(html,/Gone Away<\/b><br><span class="hint">No nation just now<\/span><\/td><td>—<\/td><td>T4<\/td><td><span class="hint">Not yet<\/span><\/td>/);
  assert.match(html,/data-act="fbra-ask" data-id="u1"[^>]*>Take the role away…/);
  assert.match(html,/data-act="admin-inspect" data-id="u1">Open the player/);
  g.FBR.ask='u1';html=g.shell();
  assert.match(html,/data-act="fbra-yes" data-id="u1">Take it from Alphaland<\/button>/);
  g.FBR.adm={at:1,count:1,rows:[rows[0]]};
  assert.match(g.shell(),/id="fbra-count">1 tester<\/p>/);
  g.FBR.adm={at:1,count:0,rows:[]};
  assert.match(g.shell(),/Nobody holds the role yet\./);
  // listing the holders brings their copies in the Forbidden Reach's database up to date (PR 3): said when it did something
  g.FBR.adm={at:1,count:1,rows:[rows[0]],synced:{added:2,removed:1}};
  assert.match(g.shell(),/<p class="hint" id="fbra-sync">The Forbidden Reach’s database is up to date again: 2 testers let in, 1 copy of a role that had gone taken away\.<\/p>/);
  g.FBR.adm={at:1,count:1,rows:[rows[0]],synced:{added:1,removed:0}};
  assert.match(g.shell(),/up to date again: 1 tester let in\.<\/p>/);
  g.FBR.adm={at:1,count:1,rows:[rows[0]],synced:{added:0,removed:0}};
  assert.doesNotMatch(g.shell(),/fbra-sync|role="alert"/);
  g.FBR.adm={at:1,count:1,rows:[rows[0]],synced:{err:'The Forbidden Reach’s database could not be brought up to date: <down>'}};
  assert.match(g.shell(),/<p class="err" role="alert">The Forbidden Reach’s database could not be brought up to date: &lt;down&gt;<\/p>/);
  assert.match(g.shell(),/<b>Alphaland<\/b>/,'and the list is still shown');
});

test('the game reads the role from the token it already fetches, and the shim answers from the claim',()=>{
  assert.ok(game.includes("S.isAmb=!S.isOwner&&!S.isMod&&typeof user.isAmb==='function'&&await user.isAmb();\n  /* the Forbidden Reach role"),'right after the other claims');
  assert.ok(game.includes("S.frRole=!PV&&typeof user.frRole==='function'&&await user.frRole();"));
  assert.ok(shim.includes('frRole: function () {')&&shim.includes('A.claims.fr === true'));
  assert.ok(shim.includes('frRefresh: function () {'));
  assert.ok(shim.includes("if (col === 'frRole') return { ok: serverTime() };"),'"I understand" is always the server’s time');
  assert.ok(game.includes("['admin-regions','Region control'],\n    ['admin-forbidden','Forbidden Reach'],"),'in the portal’s World group, after Region control');
  assert.ok(!/frInvit|\bfri\b|S\.frInv/.test(game+shim),'nothing of the guest list is left');
});

/* ── part 0, PR 6: the way in, and the way home from inside (test/forbidden-enter.test.mjs has the rest) ── */
const settle=async()=>{for(let i=0;i<6;i++)await flush();};

test('the way in asks the adapter once “I understand” is pressed, and says so if it will not open',async()=>{
  const g=page({frRole:true,view:'forbidden'});
  g.navGroups();record(g,{t:1000,ok:0});
  g.fbrGo('frEnter');await settle();
  assert.equal(g.enters,0,'nothing before “I understand”');
  /* pressed, and still on its way to the server: this browser's copy of the record carries an estimated stamp from the
     moment of the press (src/shim.js reads snapshots with serverTimestamps: 'estimate'), and the server asks for the
     real one, so the way in waits for the write to land rather than being refused (CI, the Reach's browser suite) */
  record(g,{t:1000,ok:2000});g.FBR.ackBusy=true;
  assert.match(g.VIEWS_EXT.forbidden(),/data-act="fbr-enter" disabled aria-describedby="fbr-soon">Enter the Forbidden Reach<\/button><span class="hint" id="fbr-soon">Press “I understand” first</);
  g.fbrGo('frEnter');await settle();
  assert.equal(g.enters,0,'and the server is asked nothing meanwhile');
  g.FBR.ackBusy=false;
  record(g,{t:1000,ok:2000});
  g.fbrGo('frEnter');await settle();
  assert.equal(g.enters,1,'and then the adapter is asked');
  assert.equal(g.FBR.goBusy,true,'the button stays shut while the tab is on its way');
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/data-act="fbr-enter" disabled aria-describedby="fbr-soon">One moment…</);
  /* refused (the role gone since, a server that cannot be reached): the page says so and the button comes back */
  const h=page({frRole:true,view:'forbidden',answers:{frEnter:new Error('You do not hold the Forbidden Reach role.')}});
  h.navGroups();record(h,{t:1000,ok:2000});
  h.fbrGo('frEnter');await settle();
  assert.equal(h.FBR.goBusy,false);
  assert.match(h.VIEWS_EXT.forbidden(),/<p class="err" role="alert">That did not work: You do not hold the Forbidden Reach role\.<\/p>/);
});

test('in the Reach, the page says where the tab is and offers the way home',async()=>{
  const g=page({frIn:true,view:'forbidden'});
  assert.equal(navHas(g),true,'the page is in the menu of a tab that is in there, which holds no role');
  assert.deepEqual(g.snaps,[],'and it listens to no record of its own: the role is its holder’s');
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/<h1>The Forbidden Reach<\/h1>/);
  assert.match(html,/You are in the Forbidden Reach, a region that appears on no map/);
  assert.match(html,/your own nation is untouched and waiting for you/);
  assert.match(html,/<h2 class="h2" id="fbr-enter-h">Where you are<\/h2>/);
  assert.match(html,/data-act="fbr-leave">Return to my own nation<\/button>/);
  assert.doesNotMatch(html,/data-act="fbr-enter"/,'no way in from inside');
  assert.doesNotMatch(html,/fbr-adm/,'and no word of an admin’s tools without the claim');
  assert.doesNotMatch(html,/admin portal/);
  g.fbrGo('frLeave');await settle();
  assert.equal(g.leaves,1);
  assert.equal(g.enters,0,'the way in is never asked for from inside');
  /* an admin's own test account is told that the Reach's tools are its own in there */
  const a=page({frIn:true,frAdmin:true,view:'forbidden'});
  assert.match(a.VIEWS_EXT.forbidden(),/<p class="hint fbr-adm">Your test account is an admin’s own, so the Reach’s own tools are yours in here, and nowhere else\.<\/p>/);
});

test('in French, the way in and the way home are in French',()=>{
  const g=page({frRole:true,view:'forbidden',lang:'fr'});
  g.navGroups();record(g,{t:1000,ok:2000});
  assert.match(g.VIEWS_EXT.forbidden(),/data-act="fbr-enter" aria-describedby="fbr-soon">Entrer dans les Confins interdits<\/button><span class="hint" id="fbr-soon">Une nation d’essai à vous, dans les Confins</);
  const h=page({frIn:true,view:'forbidden',lang:'fr'});
  assert.match(h.VIEWS_EXT.forbidden(),/Vous êtes dans les Confins interdits/);
  assert.match(h.VIEWS_EXT.forbidden(),/data-act="fbr-leave">Retourner à ma propre nation<\/button>/);
});
