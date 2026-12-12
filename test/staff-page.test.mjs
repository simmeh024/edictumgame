// Staff (#staff, 6 December 2026): the Edictum team as an organisation chart, opened from the link beside Refunds at the
// foot of the menu. The Developer & Founder (the admins) at the top, the moderators beside the wiki administrators below
// them, then the ambassadors, then the mentors. A player with two roles is in both tiers; a nation of another region is
// named by its summary. Checked in a browser on the emulators in test/staff-page-e2e.mjs.
// Run with: node --test test/staff-page.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* the page's own code, with who holds what as plain sets and the nations it knows as a map */
function page({me='',admins=[],mods=[],wikis=[],ambs=[],mentors=[],here={},far={},mentorDocs={},claims={},db=true}={}){
  const reads=[];
  const S={uid:me,mode:'world',view:'staff',staff:new Set([...admins,...mods]),staffMod:new Set(mods),wikis:new Set(wikis),ambs:new Set(ambs),mentors:new Set(mentors),...claims,
    db:db?{doc:p=>({get:()=>{reads.push(p);const id=p.split('/')[1],d=far[id];return Promise.resolve({exists:!!d,data:()=>d});}})}:null};
  const ctx={S,PV:false,REG:{id:'meridian'},esc,quietRender:()=>{ctx.redraws++;},redraws:0,
    regName:id=>({meridian:'Meridian',frostmarch:'Frostmarch'})[id]||'a distant region',
    findNation:id=>here[id]?{id,n:{name:here[id]}}:null,XN:new Map(),MTR:{mentors:new Map(Object.entries(mentorDocs))},
    isStaff:id=>S.staff.has(id)||id===me&&!!(S.isOwner||S.isMod),isModId:id=>S.staffMod.has(id)||id===me&&!!S.isMod,
    isWikiId:id=>S.wikis.has(id),isAmbId:id=>S.ambs.has(id)||id===me&&!!S.isAmb,isMentorId:id=>S.mentors.has(id),
    STAFF_PILL:'<span><svg class="st"></svg>Edictum staff</span>',MOD_PILL:'<span><svg class="mod"></svg>M</span>',WIKI_PILL:'<span><svg class="wiki"></svg>W</span>',
    AMB_PILL:'<span><svg class="amb"></svg>A</span>',MENTOR_SVG:'<svg class="mentor"></svg>',
    navGroups:()=>[{k:'other',items:[['devnews','Development news'],['staff','Staff']]},{k:'x',items:[['staff','Staff']]}],EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},NAV_SVG:p=>'<svg>'+p+'</svg>',
    document:{addEventListener(){}},window:{},Date,Promise,Map,Set,Array,String,Object};
  vm.runInNewContext(upto('const STF={nm:new Map(),at:new Map()};',"if(hot&&typeof hot.snapshot==='function'){"),ctx);
  ctx.reads=reads;ctx.STF_TIERS=vm.runInContext('STF_TIERS',ctx);
  return ctx;
}
const names=(g,k)=>Array.from(g.stfTiers()[k],r=>r.w?r.w.name:r.w);
const flush=()=>new Promise(r=>setTimeout(r,0));

test('the link to the page sits beside Refunds, in the side bar and the page foot alike',()=>{
  const link='<a href="/refunds" target="_blank" rel="noopener">Refunds</a> · <a href="#staff" data-act="go" data-v="staff">Staff</a></p>';
  assert.equal(game.split(link).length-1,2);
  assert.ok(/<a href="\/privacy"[^>]*>Privacy<\/a> · <a href="\/terms"[^>]*>Terms<\/a> · <a href="\/refunds"[^>]*>Refunds<\/a> · <a href="#staff"/.test(game),'in the order Privacy, Terms, Refunds, Staff');
  assert.ok(game.includes(`document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.side-legal a[data-v="staff"]')`),'the game opens it, not the browser');
});

test('the page is one of the game’s own, found by the page search and by #staff',()=>{
  const g=page();
  assert.deepEqual(Array.from(g.EXT_PAGES),['staff']);
  assert.equal(g.NAV_LABELS.staff,'Staff');
  assert.match(g.NAV_WORDS.staff,/moderators/);assert.match(g.NAV_WORDS.staff,/mentors/);
  assert.equal(typeof g.VIEWS_EXT.staff,'function');
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('navGroups()',g))),[{k:'other',items:[['devnews','Development news']]}],'not one more button in the menu: the link at its foot is the way in');
});

test('the tiers, top down: Developer & Founder, Moderators beside Wiki Administrators, Ambassadors, Mentors',()=>{
  const g=page({admins:['a'],mods:['m'],wikis:['w'],ambs:['b'],mentors:['t'],here:{a:'Eternia',m:'Modland',w:'Scribeland',b:'Envoyland',t:'Tutorland'}});
  assert.deepEqual(Array.from(g.STF_TIERS,t=>t.h),['Developer & Founder','Moderators','Wiki Administrators','Ambassadors','Mentors']);
  assert.deepEqual(names(g,'dev'),['Eternia']);
  assert.deepEqual(names(g,'mod'),['Modland'],'a moderator is staff too, but not the founder');
  assert.deepEqual(names(g,'wiki'),['Scribeland']);
  assert.deepEqual(names(g,'amb'),['Envoyland']);
  assert.deepEqual(names(g,'mentor'),['Tutorland']);
  const h=g.stfView();
  const order=[...h.matchAll(/data-stf="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(order,['dev','mod','wiki','amb','mentor']);
  assert.match(h,/<div class="stf-pair"><section class="stf-tier mod"[\s\S]*<section class="stf-tier wiki"[\s\S]*<\/section><\/div>/,'moderators and wiki administrators side by side');
});

test('a player with two roles is in both tiers, and each card says what else they are',()=>{
  const g=page({me:'w',admins:['a'],wikis:['a','w'],ambs:['w','b'],here:{a:'Eternia',w:'Scribeland',b:'Envoyland'}});
  assert.deepEqual(names(g,'wiki'),['Eternia','Scribeland']);
  assert.deepEqual(names(g,'amb'),['Envoyland','Scribeland'],'by name');
  const h=g.stfView();
  assert.match(h,/<b>Scribeland<\/b><span class="hint">Meridian · you · also Wiki Administrator<\/span>/);
  assert.match(h,/<b>Eternia<\/b><span class="hint">Meridian · also Wiki Administrator<\/span>/);
  assert.match(h,/data-act="go" data-v="nation"[^>]*>[\s\S]{0,200}Scribeland/,'one’s own card opens one’s own page');
  assert.match(h,/data-act="visit" data-id="b" data-reg="meridian"/,'another’s opens theirs');
});

test('a nation of another region is named by its summary, read once a minute at most',async()=>{
  const g=page({ambs:['far'],mentors:['tut'],far:{far:{name:'Farland',reg:'frostmarch'},tut:{name:'Tutorland',reg:'frostmarch'}},mentorDocs:{tut:{nm:'Old name',reg:'frostmarch'}}});
  assert.deepEqual(names(g,'amb'),[undefined],'still being read');
  assert.match(g.stfView(),/Reading the name…/);
  assert.deepEqual(names(g,'mentor'),['Old name'],'a mentor’s own record names them meanwhile');
  await flush();await flush();
  assert.deepEqual(names(g,'amb'),['Farland']);
  assert.deepEqual(names(g,'mentor'),['Tutorland'],'then the summary');
  assert.ok(g.redraws>=1,'the page is drawn again once a name arrives');
  assert.match(g.stfView(),/data-act="visit" data-id="far" data-reg="frostmarch"[\s\S]{0,300}<b>Farland<\/b><span class="hint">Frostmarch<\/span>/);
  assert.deepEqual(Array.from(g.reads).sort(),['summaries/far','summaries/tut']);
});

test('a staff list that names a player without a nation says so',async()=>{
  const g=page({mods:['gone'],far:{}});
  g.stfTiers();await flush();await flush();
  assert.deepEqual(names(g,'mod'),[null]);
  assert.match(g.stfView(),/No nation just now/);
});

test('one’s own claim counts before the lists do',()=>{
  const g=page({me:'m',claims:{isMod:true},here:{m:'Modland'}});
  assert.deepEqual(names(g,'mod'),['Modland']);
  assert.deepEqual(names(g,'dev'),[]);
});

test('an empty tier and a game with no connection say so',()=>{
  const g=page({admins:['a'],here:{a:'Eternia'}});
  assert.match(g.stfView(),/<section class="stf-tier mentor"[\s\S]*Nobody just now\./);
  assert.match(g.stfView(),/Ask a mentor/,'and the mentors’ tier points to Get help');
  const off=page({db:false});off.S.mode='local';
  const h=off.stfView();
  assert.match(h,/saved only in this browser/);
  assert.match(h,/Shown once the game is connected\./);
  assert.doesNotMatch(h,/Ask a mentor/);
});

test('the lists the game listens to draw the page again when they change',()=>{
  assert.ok(game.includes("S.staffMod=new Set(qs.docs.filter(d=>(d.data()||{}).m===true).map(d=>d.id));"));
  assert.equal(game.split("'community','staff'].includes(S.view))quietRender();").length-1,3,'staff, ambassadors and wiki administrators');
  assert.ok(game.includes("'admin-players','admin-online','admin-mentors','staff']);"),'and the mentors (Online players shows their pill too)');
});
