// The test nation founded with no founding page (docs/forbidden-reach.md › The pull requests of part 0, 7). A tester
// goes into the Forbidden Reach to try the game, not to fill in the charter again, so the Ministry founds their test
// nation for them:
//   - the switch, pressed on the way in, keeps the name, flag and particulars of the player's own nation in this tab,
//     and nothing else of it;
//   - the Reach's page founds from them the moment it knows there is no test nation yet, with the founding page's own
//     defaults for everything the seed does not carry;
//   - a tab with no seed, a tab observing, and the real world itself found nothing;
//   - what the founding refuses (a name the Reach already has) lands on the charter with the reason on it, so a
//     tester can still found by hand;
//   - a test nation dissolved in the Reach is founded again at once, from the same particulars, so a tester who
//     wants a clean case gets one in a single step; Start over, which carries that nation's own answers, keeps the
//     founding page it has always had.
// The round trip in a real game page is test/forbidden-enter-e2e.mjs; the switch itself, test/forbidden-switch.test.mjs.
// Run with: node --test test/forbidden-found.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const SEC=upto('/* ───────── the Forbidden Reach: the role and the Ministry','/* ───────── Staff (#staff');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* the founding page's own draft, as newDraft makes it */
const DRAFT=()=>({name:'Idealand',pretitle:'Republic',motto:'Strength Through Paperwork',capital:'Port Alder',leader:'President',
  currency:'crown',animal:'otter',demonym:'Idealandish',demonymTouched:false,nmAuto:true,flag:{bg:'plain',c1:'#fff'},answers:{a:1}});
/* a player's own nation, as this browser holds it */
const MINE=()=>({name:'Testerland',pretitle:'Kingdom',motto:'By the Book',capital:'Ashford',leader:'Chancellor',currency:'mark',
  animal:'heron',demonym:'Testerlandish',flag:{bg:'bars',c1:'#123456',c2:'#abcdef'},
  /* everything below is the nation's own and stays behind: progress, culture written later, and the map */
  s:{order:40},budget:7,pop:9000,loc:'12,34',mapc:'#A347C8',about:'A long page about us',lore:'Longer still',faith:'The Press',founded:1});

function page({frIn=false,obs='',pv=null,lang='en',nation=null,seed=undefined,draftName='Testerland',pending=false}={}){
  const store=o=>{const m=new Map(o?Object.entries(o).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]):[]);
    return {getItem:x=>m.has(x)?m.get(x):null,setItem:(x,v)=>m.set(x,String(v)),removeItem:x=>m.delete(x),map:m};};
  const S={uid:'me',view:'nation',frRole:false,frIn,isOwner:false,nation,draft:null,msgPeer:null};
  const ctx={S,PV:pv,OBS:obs,FR_IN:frIn,esc,uiLang:()=>lang,fmtDate:t=>'D'+t,regName:()=>'a distant region',
    REG_BY_ID:{forbidden:{id:'forbidden',name:'the Forbidden Reach',short:'A region on no map',geo:{lat:[34,-22]},npcs:[{name:'Nullmark'}]}},
    regClimate:()=>'Warm',regCap:()=>350,fmt0:v=>String(v),cap1:x=>String(x),obsEnter:()=>{},adminTime:t=>'T'+t,
    FR_UI:{},OFFICES:{},DM_SOURCES:[],dmSeal:()=>'',dmSetPeer:()=>{},messagesView:()=>'',adminMentorRole:()=>'',ADMX:{player:null},
    EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},NAV_SVG:p=>'<svg>'+p+'</svg>',ADM_ICONS:{},ADM_VIEWS:[],
    navGroups:()=>[{k:'x',l:'X',items:[]}],navAfter:()=>{},shell:()=>'the game',go:()=>{},admShell:(v,b)=>b,
    adminRequest:async()=>({}),toast:()=>{},render:()=>{ctx.renders++;},renders:0,setTimeout:f=>{ctx.timers.push(f);return 0;},timers:[],
    document:{addEventListener(){},documentElement:{setAttribute(){},style:{setProperty(){},removeProperty(){}}}},
    localStorage:store(),sessionStorage:store(seed===undefined?null:{'edictum.fr.seed':seed}),
    location:{hash:'#forbidden'},history:{calls:[],replaceState(...a){ctx.history.calls.push(a);}},
    /* the game around the section: the founding page's draft, its founding, and the page it draws */
    newDraft:()=>DRAFT(),demonymOf:n=>n+'ish',clone:v=>JSON.parse(JSON.stringify(v)),frDraftName:()=>draftName,
    /* the page's own founding: it sets the nation, as the game's does, unless the test says it is refused */
    found:()=>{ctx.founds++;if(ctx.foundErr){ctx.S.foundErr=ctx.foundErr;ctx.render();return;}if(!pending)ctx.S.nation=MINE();},founds:0,foundErr:'',
    /* the game's own dissolving, which the Reach's founding wraps, and the Start over carry it must leave alone */
    dissolve:draft=>{ctx.dissolves.push(draft||null);ctx.S.nation=null;return Promise.resolve();},dissolves:[],
    sgCarry:()=>ctx.carry,carry:null,
    /* the Shop, which the Reach's own section answers for in a test session (part 0, PR 8) */
    SHOP_IDS:{},SHOP_PRODUCTS:[],SHOP:{uid:'',doc:null,cfg:null},czVer:0,shopEnum:()=>{},shopConnect:()=>{},shopOwns:()=>false,shopVip:()=>null,shopMember:()=>false,shopHeld:()=>[],shopStatus:()=>null,shopReq:async()=>({}),shopCta:()=>'',shopView:()=>'',
    foundView:()=>'the charter',
    window:{claude:{use:async()=>null}},Promise,Set,Map,Array,Object,String,Math,Date,Number,JSON};
  S.db={collection:()=>({doc:()=>({as(){return this;},onSnapshot:()=>()=>{},merge:async()=>{}})})};
  vm.runInNewContext(SEC,ctx);
  return ctx;
}

test('the switch keeps the player’s own name, flag and particulars, and nothing else of their nation', () => {
  const g=page({nation:MINE()});
  g.frSeedKeep();
  const kept=JSON.parse(g.sessionStorage.getItem('edictum.fr.seed'));
  assert.deepEqual(Object.keys(kept).sort(),['animal','capital','currency','demonym','flag','leader','motto','name','pretitle']);
  assert.equal(kept.name,'Testerland');
  assert.deepEqual(kept.flag,{bg:'bars',c1:'#123456',c2:'#abcdef'});
  assert.equal(kept.capital,'Ashford');
  for (const k of ['s','budget','pop','loc','mapc','about','lore','faith','founded'])
    assert.equal(k in kept,false,`${k} stays with the player’s own nation`);
  /* it is a copy: what the tester does in the Reach cannot reach back through it */
  kept.flag.c1='#000000';
  assert.equal(g.S.nation.flag.c1,'#123456');
  /* nothing is kept from inside the Reach, where S.nation is the test nation itself */
  const inside=page({frIn:true,nation:MINE()});
  inside.frSeedKeep();
  assert.equal(inside.sessionStorage.getItem('edictum.fr.seed'),null);
  /* nor before the player’s own nation is known */
  const empty=page({nation:null});
  empty.frSeedKeep();
  assert.equal(empty.sessionStorage.getItem('edictum.fr.seed'),null);
});

test('the seed is read back as the founding page’s own fields, or not at all', () => {
  /* read inside the page's own world, so it is compared as plain data, not as an object of this one */
  const plain=o=>o===null?null:JSON.parse(JSON.stringify(o));
  const good=page({frIn:true,seed:{name:'Testerland',capital:'Ashford',flag:{bg:'bars'},pop:9000,mapc:'#fff'}});
  assert.deepEqual(plain(good.frSeedRead()),{name:'Testerland',capital:'Ashford',flag:{bg:'bars'}},'and nothing that is not asked for');
  assert.equal(page({frIn:true}).frSeedRead(),null,'nothing kept, nothing read');
  assert.equal(page({frIn:true,seed:'not json'}).frSeedRead(),null);
  assert.equal(page({frIn:true,seed:{capital:'Ashford'}}).frSeedRead(),null,'a seed with no name is no seed');
  assert.equal(page({frIn:true,seed:{name:'   '}}).frSeedRead(),null);
  assert.equal(page({frIn:true,seed:{name:'Testerland',flag:'<svg>'}}).frSeedRead().flag,undefined,'a flag that is not a flag is dropped');
  assert.equal(page({frIn:true,seed:{name:'Testerland',motto:'x'.repeat(200)}}).frSeedRead().motto.length,80,'and long words are cut');
});

test('in the Reach the test nation is founded from the seed, with the founding page’s defaults for the rest', () => {
  const g=page({frIn:true,seed:{name:'Testerland',pretitle:'Kingdom',motto:'By the Book',capital:'Ashford',leader:'Chancellor',
    currency:'mark',animal:'heron',demonym:'Testerlandish',flag:{bg:'bars',c1:'#123456'}}});
  assert.equal(g.frFoundNow(),true);
  assert.equal(g.founds,1,'the page’s own founding does it, region, name and all');
  /* and the tab lands on the new nation, not on the page the switch was pressed on */
  assert.deepEqual(g.history.calls,[[null,'','#nation']]);
  assert.equal(g.S.view,'nation');
  const d=g.S.draft;
  assert.equal(d.name,'Testerland');
  assert.equal(d.pretitle,'Kingdom');
  assert.equal(d.capital,'Ashford');
  assert.deepEqual(d.flag,{bg:'bars',c1:'#123456'});
  assert.deepEqual(d.answers,{a:1},'the founding principles keep their own defaults');
  assert.equal(d.demonymTouched,true,'the demonym is the player’s own, not one drawn from the name');
  assert.equal(d.nmAuto,false);
  assert.equal(g.S.foundFull,true,'and a refusal lands on the charter, not on the front page');
  /* once a tab: the second answer of a slow connect founds nothing twice */
  assert.equal(g.frFoundNow(),false);
  assert.equal(g.founds,1);
});

test('nothing is founded by itself outside a test session, or without the particulars', () => {
  const real=page({seed:{name:'Testerland'}});
  assert.equal(real.frFoundNow(),false,'not in the player’s own world');
  assert.equal(real.founds,0);
  const bare=page({frIn:true});
  assert.equal(bare.frFoundNow(),false,'nor with nothing kept: the founding page asks, as it did');
  assert.equal(bare.founds,0);
  assert.equal(page({frIn:true,seed:{name:'Testerland'},obs:'forbidden'}).frFoundNow(),false,'never while observing');
  assert.equal(page({frIn:true,seed:{name:'Testerland'},pv:{uid:'x'}}).frFoundNow(),false,'nor in the player view');
  const has=page({frIn:true,seed:{name:'Testerland'},nation:MINE()});
  assert.equal(has.frFoundNow(),false,'and never over a test nation that is already there');
});

test('while it happens the tester sees a word, and a refusal shows the charter', () => {
  /* pending: the founding waits for the Reach's records and tries again on its own (found) */
  const g=page({frIn:true,seed:{name:'Testerland'},pending:true});
  assert.match(g.foundView(),/Setting up Testerland/,'from the first paint, before the founding has even begun');
  g.frFoundNow();
  const wait=g.foundView();
  assert.match(wait,/<div class="found fr-found" data-no-tr>/);
  assert.match(wait,/Setting up Testerland/);
  assert.match(wait,/The Ministry is founding your test nation, with the name, flag and particulars of your own\./);
  assert.match(wait,/Region of the Forbidden Reach/);
  /* refused: the charter, with the name in it and the reason on it (found sets it) */
  const no=page({frIn:true,seed:{name:'Nullmark'}});
  no.foundErr='the Forbidden Reach already has a nation called Nullmark. Choose another name.';
  no.frFoundNow();
  assert.equal(no.foundView(),'the charter');
  assert.equal(no.S.draft.name,'Nullmark','which the tester can change');
  assert.deepEqual(no.history.calls,[],'and the tab stays where it is');
  /* and once the test nation is there, the page is the game's own again */
  const done=page({frIn:true,seed:{name:'Testerland'}});
  done.frFoundNow();
  assert.ok(done.S.nation,'the founding landed');
  assert.equal(done.foundView(),'the charter');
  /* and with nothing kept, the founding page is the founding page */
  assert.equal(page({frIn:true}).foundView(),'the charter');
  assert.equal(page({seed:{name:'Testerland'}}).foundView(),'the charter','as it is in the player’s own world');
  const fr=page({frIn:true,lang:'fr',seed:{name:'Testerland'},pending:true});
  fr.frFoundNow();
  assert.match(fr.foundView(),/Mise en place de Testerland/);
  assert.match(fr.foundView(),/Le ministère fonde votre nation d’essai/);
});

test('the game keeps the seed as the switch is pressed and founds when the record is read', () => {
  assert.ok(/ {2}frSwapKeep\(\);\n {2}if\(how==='frEnter'\)frSeedKeep\(\);/.test(game),'the seed is taken on the way in, and only then');
  assert.ok(/ {2}S\.ownIn=true;\n(?: {5}[^\n]*\n|  \/\*[^\n]*\n)* {2}if\(FR_IN&&!S\.nation&&!OBS&&!PV\)try\{frFoundNow\(\);\}catch\(e\)\{console\.warn\([^)]*\);\}/.test(game),
    'and it is founded once the account’s own record has been read');
  assert.ok(/found=\(f=>function\(\)\{const r=f\.apply\(this,arguments\);\n {2}if\(FRF\.on&&S\.nation\)\{FRF\.on=false;/.test(game),'the tab lands on the nation it founds');
  assert.ok(/foundView=\(f=>function\(\)\{return FR_IN&&!S\.nation&&!S\.foundErr&&!OBS&&!PV&&\(FRF\.on\|\|!FRF\.tried&&!sgCarry\(\)&&!!frSeedRead\(\)\)\?frFoundWait\(\):f\.apply\(this,arguments\);\}\)\(foundView\);/.test(game),
    'with a word on the page from the first paint, so no founding page is ever shown');
});

test('a test nation dissolved in the Reach is founded again at once, from the same particulars', async () => {
  const flush=()=>new Promise(r=>setTimeout(r,0));
  const g=page({frIn:true,nation:MINE(),seed:{name:'Testerland',pretitle:'Kingdom',flag:{bg:'bars',c1:'#123456'}}});
  await g.dissolve();await flush();
  assert.deepEqual(g.dissolves,[null],'the game’s own dissolving does the erasing');
  assert.equal(g.founds,1,'and the Ministry founds the next one, with no page in between');
  assert.equal(g.S.nation.name,'Testerland');
  /* Start over hands over a draft: that founding is the tester's own, page and all */
  await g.dissolve({name:'Testerland',pretitle:'Kingdom'});await flush();
  assert.equal(g.founds,1,'Start over is left to the tester');
  assert.equal(g.foundView(),'the charter');
  /* and with a start over under way, the waiting page stays out of the way */
  const over=page({frIn:true,seed:{name:'Testerland'}});
  over.carry={name:'Testerland',t:Date.now()};
  assert.equal(over.foundView(),'the charter','the charter, with what Start over carries');
  over.carry=null;
  assert.match(over.foundView(),/Setting up Testerland/,'and without one, the Ministry’s own page');
  /* the player's own world dissolves as it always did */
  const mine=page({nation:MINE()});
  await mine.dissolve();await flush();
  assert.equal(mine.founds,0,'nothing of the Reach reaches the player’s own nation');
  /* nor does a tab with nothing kept found by itself */
  const bare=page({frIn:true,nation:MINE()});
  await bare.dissolve();await flush();
  assert.equal(bare.founds,0);
  assert.equal(bare.foundView(),'the charter');
});

test('the sources: the dissolving is wrapped, the carry is kept per side, and Start over keeps its page', () => {
  assert.ok(/dissolve=\(f=>function\(draft\)\{\n {2}const again=!!\(draft&&draft\.name\),r=f\.apply\(this,arguments\);\n {2}if\(FR_IN&&!again&&!OBS&&!PV&&frSeedRead\(\)\)\{FRF\.tried=false;FRF\.on=false;\n {4}Promise\.resolve\(r\)\.then\(\(\)=>\{try\{frFoundNow\(\);\}catch\(e\)\{\}\},\(\)=>\{\}\);\}/.test(game),
    'a plain dissolve in the Reach founds again, and nothing else does');
  assert.ok(/FRF\.on\|\|!FRF\.tried&&!sgCarry\(\)&&!!frSeedRead\(\)/.test(game),'Start over keeps its own page');
  assert.ok(/SG_CARRY_KEY='edictum\.restart'\+LS_SUF;/.test(game),'the start over carry belongs to the side it was begun on');
  assert.ok(/FR_IN&&frSeedRead\(\)\?' A new test nation is then founded for you/.test(game),'and the Danger zone says so');
  assert.ok(/:FR_IN&&frSeedRead\(\)\?'The test nation is dissolved\. The Ministry is founding a new one\.'/.test(game),'as does the word after it');
});
