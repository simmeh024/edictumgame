// The Forbidden Reach, part 0 PR 1 (docs/forbidden-reach.md): the invitation in the game. An invited player (the claim
// fri on their token, S.frInv) finds a pinned notice in the bell and the page #forbidden in their menu, which says the
// Forbidden Reach opens soon; nobody else sees either. Admin portal › Forbidden Reach lists the invited nations and
// invites more (functions/forbidden.js, test/forbidden-invites.test.mjs). The region is in no list of real regions.
// Checked in a browser on the emulators in test/forbidden-e2e.mjs.
// Run with: node --test test/forbidden-reach.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadWorld} from '../jobs/fx/world.mjs';

const game=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const shim=readFileSync(new URL('../src/shim.js',import.meta.url),'utf8');
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const SEC=upto('/* ───────── the Forbidden Reach: the invitation','/* ───────── Staff (#staff');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* the section's own code, with the game around it stood in for */
function page({frInv=false,isOwner=false,pv=null,obs='',nation=true,view='nation',answers={}}={}){
  const calls=[],toasts=[];
  const S={uid:'me',view,frInv,isOwner,nation:nation?{name:'Testland'}:null};
  const ctx={S,PV:pv,OBS:obs,esc,regName:id=>({greywater:'Greywater',terra:'Terra'})[id]||'a distant region',adminTime:t=>'T'+t,
    EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},NAV_SVG:p=>'<svg>'+p+'</svg>',ADM_ICONS:{},ADM_VIEWS:[],
    navGroups:()=>[{k:'other',l:'Other',items:[['devnews','Development news'],['forbidden','Forbidden Reach']]},{k:'x',l:'X',items:[['forbidden','Forbidden Reach']]}],
    notifItems:()=>({pin:[{k:'land',txt:'You have land credits.',go:'map'}],ev:[]}),
    shell:()=>'the game',go:v=>{S.view=v;},admShell:(v,body)=>`<main data-adm="${v}">${body}</main>`,render:()=>{ctx.renders++;},renders:0,
    adminRequest:async d=>{calls.push(d);const a=answers[d.op];if(a instanceof Error)throw a;return typeof a==='function'?a(d):a;},toast:m=>toasts.push(m),
    setTimeout:()=>0,document:{addEventListener(){}},window:{},Promise,Set,Array,Object,String};
  vm.runInNewContext(SEC,ctx);
  return Object.assign(ctx,{calls,toasts,FBR:vm.runInContext('FBR',ctx)});
}
const navHas=g=>g.navGroups().some(x=>x.items.some(([v])=>v==='forbidden'));

test('the Forbidden Reach is in no list of real regions: not the game’s, not the rules’, not the server’s',()=>{
  const ids=loadWorld(game).regions.map(r=>r.id);
  assert.ok(ids.includes('greywater')&&ids.length>20,'the real regions are read');
  assert.ok(!ids.includes('forbidden'),'not among the game’s regions');
  const inRules=rules.match(/function region\(r\) \{\s*return r in \[([^\]]+)\]/);
  assert.ok(inRules&&inRules[1].includes("'greywater'"));
  assert.ok(!inRules[1].includes('forbidden'),'not among the regions a save may name');
  const data=JSON.parse(readFileSync(new URL('../functions/civic-data.json',import.meta.url),'utf8'));
  assert.ok(!data.regions.some(r=>r.id==='forbidden'),'not among the regions the server saves');
  assert.ok(!/id:'forbidden'/.test(game),'no region of that id in the game yet');
});

test('a player who is not invited sees nothing of it: no menu entry, no notice, a closed page',()=>{
  const g=page();
  assert.equal(navHas(g),false);
  assert.deepEqual(g.notifItems(1).pin.map(x=>x.k),['land']);
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/open only to the nations the Edictum team invites/);
  assert.doesNotMatch(html,/Enter the Forbidden Reach/);
  assert.equal(g.shell(),'the game','and no admin page for a player');
  g.S.view='admin-forbidden';assert.equal(g.shell(),'the game');
});

test('an invited player finds the invitation in the bell and the menu, and a page that says it opens soon',()=>{
  const g=page({frInv:true});
  assert.equal(navHas(g),true);
  const pin=g.notifItems(1).pin.find(x=>x.k==='fbr');
  assert.ok(pin,'pinned in the bell');
  assert.equal(pin.go,'forbidden');
  assert.match(pin.txt,/invited to the Forbidden Reach/);
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/You are invited to the Forbidden Reach/);
  assert.match(html,/<button type="button" class="btn" disabled[^>]*>Enter the Forbidden Reach<\/button><span class="hint" id="fbr-soon">Opens soon<\/span>/);
  assert.doesNotMatch(html,/admin portal/,'no admin link for a player');
  assert.equal(g.EXT_PAGES.includes('forbidden'),true);
  assert.equal(g.NAV_LABELS.forbidden,'Forbidden Reach');
  // no notice before the nation is there
  assert.equal(page({frInv:true,nation:false}).notifItems(1).pin.length,1);
});

test('an admin viewing a player, or a tab observing another region, shows no invitation',()=>{
  for(const g of [page({frInv:true,pv:{uid:'x',reg:'greywater'}}),page({frInv:true,obs:'terra'})]){
    assert.equal(g.fbrInvited(),false);
    assert.equal(g.notifItems(1).pin.some(x=>x.k==='fbr'),false);
  }
});

test('the admin sees the page as invited players do, with the way to the portal',()=>{
  const g=page({isOwner:true});
  assert.equal(navHas(g),true);
  assert.equal(g.notifItems(1).pin.some(x=>x.k==='fbr'),false,'no invitation for the admin unless invited');
  const html=g.VIEWS_EXT.forbidden();
  assert.match(html,/Invited players see this page/);
  assert.match(html,/data-v="admin-forbidden"/);
  assert.ok(g.ADM_VIEWS.includes('admin-forbidden'));
});

test('Admin portal › Forbidden Reach lists the invited, finds a nation by name and invites it',async()=>{
  const rows=[{uid:'u1',name:'Alphaland',reg:'greywater',t:5,by:'own'},{uid:'u2',name:'Gone Away',reg:'terra',t:4,by:'own',gone:true}];
  const g=page({isOwner:true,view:'admin-forbidden',answers:{frList:{at:9,cap:60,rows},search:{players:[{uid:'u1',name:'Alphaland',reg:'greywater'},{uid:'u3',name:'Alphaville',reg:'terra'}]},
    frInvite:d=>({uid:d.uid,name:'Alphaville',invited:true})}});
  g.FBR.adm=await g.adminRequest({op:'frList'});
  let html=g.shell();
  assert.match(html,/data-adm="admin-forbidden"/);
  assert.match(html,/2 of 60 invited/);
  assert.match(html,/<b>Alphaland<\/b>/);
  assert.match(html,/Gone Away<\/b><br><span class="hint">No nation just now/);
  assert.match(html,/data-act="fbra-ask" data-id="u1"/);
  g.FBR.q='Alpha';
  await g.fbrFind();
  assert.deepEqual({...g.calls.at(-1)},{op:'search',q:'Alpha'});
  html=g.shell();
  assert.match(html,/<b>Alphaland<\/b> <span class="hint">Greywater<\/span> <span class="chip">Invited<\/span>/,'one already invited');
  assert.match(html,/<b>Alphaville<\/b> <span class="hint">Terra<\/span> <button type="button" class="btn small" data-act="fbra-invite" data-id="u3"/,'one to invite');
  // nothing typed, nothing asked
  const n=g.calls.length;g.FBR.q='  ';await g.fbrFind();assert.equal(g.calls.length,n);assert.equal(g.FBR.found,null);
});

test('the game reads the invitation from the token it already fetches, and the shim answers from the claim',()=>{
  assert.ok(game.includes("S.isAmb=!S.isOwner&&!S.isMod&&typeof user.isAmb==='function'&&await user.isAmb();\n  /* invited to the Forbidden Reach"),'right after the other claims');
  assert.ok(game.includes("S.frInv=!PV&&typeof user.frInvited==='function'&&await user.frInvited();"));
  assert.ok(shim.includes('frInvited: function () {')&&shim.includes('A.claims.fri === true'));
  assert.ok(game.includes("tab('admin-regions','Region control')+tab('admin-forbidden','Forbidden Reach')+"),'in the portal’s World group, after Region control');
});
