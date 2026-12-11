// The Shop inside the Forbidden Reach (docs/forbidden-reach.md › The pull requests of part 0, 8). A tester sees the
// game as a player who owns everything sees it, and no money comes near the place:
//   - what this account holds answers yes to all four of the game's questions, so Customise holds every piece, every
//     pack counts as owned and The Chancery Club is open;
//   - nothing is asked of the real Shop: the page does not ask, so no test session reads or writes shop/ or finery/
//     in the real world (the server refuses op shop from a test account as well: FR_SHUT_OPS, part 0, PR 6);
//   - nothing can be bought: where a price and a button would be there is a word, and the Shop page says why;
//   - the player's own world is untouched, in English and in French.
// Run with: node --test test/forbidden-shop.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const SEC=upto('/* ───────── the Forbidden Reach: the role and the Ministry','/* ───────── Staff (#staff');
/* the shop's own lists, as the catalogue makes them */
const SHOP_IDS={founder:['f-seal','f-paper'],idpack:['id-card'],vip:['v-wreath','v-ink'],bfpack:['bf-ribbon']};
const ALL=['f-seal','f-paper','id-card','v-wreath','v-ink','bf-ribbon'];

function page({frIn=false,lang='en'}={}){
  const store=()=>{const m=new Map();return {getItem:x=>m.has(x)?m.get(x):null,setItem:(x,v)=>m.set(x,String(v)),removeItem:x=>m.delete(x)};};
  const S={uid:'me',view:'shop',frRole:false,frIn,isOwner:false,nation:{name:'Testerland'},draft:null,msgPeer:null};
  const ctx={S,PV:null,OBS:'',FR_IN:frIn,esc:s=>String(s),uiLang:()=>lang,fmtDate:t=>'D'+t,regName:()=>'a distant region',
    REG_BY_ID:{forbidden:{id:'forbidden',name:'the Forbidden Reach',short:'A region on no map',geo:{lat:[34,-22]},npcs:[]}},
    regClimate:()=>'Warm',regCap:()=>350,fmt0:v=>String(v),cap1:x=>String(x),obsEnter:()=>{},adminTime:t=>'T'+t,
    FR_UI:{},OFFICES:{},DM_SOURCES:[],dmSeal:()=>'',dmSetPeer:()=>{},messagesView:()=>'',adminMentorRole:()=>'',ADMX:{player:null},
    EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},NAV_SVG:p=>'<svg>'+p+'</svg>',ADM_ICONS:{},ADM_VIEWS:[],
    navGroups:()=>[{k:'x',l:'X',items:[]}],navAfter:()=>{},shell:()=>'the game',go:()=>{},admShell:(v,b)=>b,
    adminRequest:async()=>({}),toast:()=>{},render:()=>{},setTimeout:f=>{ctx.timers.push(f);return 0;},timers:[],
    document:{addEventListener(){},documentElement:{setAttribute(){},style:{setProperty(){},removeProperty(){}}}},
    localStorage:store(),sessionStorage:store(),location:{hash:'#shop'},history:{replaceState(){}},
    newDraft:()=>({}),demonymOf:n=>n+'ish',clone:v=>JSON.parse(JSON.stringify(v)),frDraftName:()=>'Testerland',
    found:()=>{},foundView:()=>'the charter',dissolve:()=>Promise.resolve(),sgCarry:()=>null,
    /* the Shop around the section: what it answers before the Reach has its say */
    SHOP_IDS,SHOP_PRODUCTS:['founder','idpack','vip','bfpack'],SHOP:{uid:'',doc:null,cfg:{on:true}},czVer:0,shopEnum:()=>{ctx.enums++;},enums:0,
    shopConnect:()=>{ctx.subs++;ctx.SHOP.uid=ctx.S.uid;ctx.SHOP.doc=null;},subs:0,
    shopOwns:p=>!!(ctx.SHOP.doc&&ctx.SHOP.doc.owns&&ctx.SHOP.doc.owns[p]),
    shopVip:()=>{const v=ctx.SHOP.doc&&ctx.SHOP.doc.vip;return v&&typeof v.until==='number'?v:null;},
    shopMember:t=>{const v=ctx.shopVip();return !!v&&(t==null?Date.now():t)<v.until;},
    shopHeld:()=>ctx.SHOP.doc?['f-seal']:[],
    shopStatus:()=>{ctx.asked++;return 'asked';},shopReq:async d=>{ctx.asked++;return {step:d.step};},asked:0,
    shopCta:(p,label)=>`<button class="btn shop-buy" data-act="shop-buy" data-p="${p}">${label}</button>`,
    shopView:()=>'<header class="vh shop-vh"><h1>Bureau of National Finery</h1></header><div class="shop-grid">cards</div>',
    window:{claude:{use:async()=>null}},Promise,Set,Map,Array,Object,String,Math,Date,Number,JSON};
  S.db={collection:()=>({doc:()=>({as(){return this;},onSnapshot:()=>()=>{},merge:async()=>{}})})};
  vm.runInNewContext(SEC,ctx);
  return ctx;
}

test('in the Reach every piece, every pack and the Club are the tester’s own', () => {
  const g=page({frIn:true});
  /* the page's own connecting, which in a test session puts the stand-in record in place of a listener */
  g.shopConnect();
  assert.equal(g.subs,0,'no listener on shop/ or finery/, in either database');
  assert.ok(g.SHOP.doc,'the record the Shop would hold is there instead');
  assert.equal(g.enums,1,'and Customise is told to look again');
  assert.equal(g.shopOwns('founder'),true);
  assert.equal(g.shopOwns('bfpack'),true,'a pack this account never bought');
  assert.equal(g.shopMember(),true,'The Chancery Club is open');
  assert.equal(g.shopMember(Date.UTC(2098,0,1)),true,'and stays open for as long as a test session can last');
  const v=g.shopVip();
  assert.ok(v&&v.until>Date.UTC(2090,0,1),'a membership that does not run out while anyone is testing');
  assert.equal(v.status,undefined,'and no subscription to manage, because nothing is paid for');
  assert.ok(g.SHOP.doc.owns.founder>0&&g.SHOP.doc.owns.founder<Date.now(),'bought long enough ago to show a date, not an empty one');
  assert.deepEqual([...g.shopHeld({name:'Testerland'})].sort(),[...ALL].sort(),'Customise holds every piece the Shop sells');
  /* asked twice, as every render asks, it leaves what it made alone */
  const was=g.SHOP.doc;g.shopConnect();
  assert.equal(g.SHOP.doc,was);
});

test('the player’s own world is left exactly as it was', () => {
  const g=page();
  g.shopConnect();
  assert.equal(g.subs,1,'the Shop is listened to, as it always was');
  assert.equal(g.SHOP.doc,null,'and what it holds comes from the server, not from here');
  assert.equal(g.shopMember(),false);
  assert.equal(g.shopVip(),null);
  assert.deepEqual(g.shopHeld({}),[]);
  assert.equal(g.shopStatus(),'asked','the real Shop is asked, as it always was');
  assert.match(g.shopCta('founder','Buy'),/data-act="shop-buy"/,'and it can be bought');
  assert.ok(!/fr-shop/.test(g.shopView()),'with no word of the Reach on the page');
});

test('nothing of the real Shop is asked for from a test session', async () => {
  const g=page({frIn:true});
  assert.equal(g.shopStatus(),null);
  await assert.rejects(g.shopReq({step:'checkout',product:'founder'}),e=>e.code==='fr_outside'&&/Nothing is bought or sold/.test(e.message));
  await assert.rejects(g.shopReq({step:'status'}),e=>e.code==='fr_outside');
  assert.equal(g.asked,0,'not one call left the tab');
});

test('nothing can be bought in there, and the page says why', () => {
  const g=page({frIn:true});
  const cta=g.shopCta('founder','Buy the Founder’s Package');
  assert.ok(!/shop-buy|data-act/.test(cta),'no button where the price and the buying would be');
  assert.match(cta,/Yours in the Reach/);
  const view=g.shopView();
  assert.match(view,/<\/header><p class="notice fr-shop" role="status" data-no-tr>/,'the word sits under the page’s own heading');
  assert.match(view,/Forbidden Reach: everything here is yours/);
  assert.match(view,/Nothing is for sale in here and nothing is charged/);
  assert.match(view,/your own nation keeps what it has/);
  assert.ok(view.indexOf('shop-grid')>view.indexOf('fr-shop'),'and the cards still follow it');
});

test('in French, the Shop’s word in the Reach is in French', () => {
  const g=page({frIn:true,lang:'fr'});
  assert.match(g.frShopNote(),/Confins interdits : tout est à vous/);
  assert.match(g.frShopNote(),/Rien n’est en vente ici/);
  assert.match(g.shopCta('founder','Acheter'),/À vous dans les Confins/);
  assert.ok(!/Nothing is for sale/.test(g.shopView()));
});

test('the sources: the buy buttons are gone in a test session, and the Shop’s own code is untouched', () => {
  assert.ok(/:root\[data-fr\] \.shop-buy,:root\[data-fr\] \.shop-gift\{display:none\}/.test(game),
    'a test session hides every buy button and the gift box, whatever path drew it');
  assert.ok(/^if\(FR_IN\)\{\n {2}\/\* no listener on shop\/ or finery\/, and the stand-in record in their place/m.test(game),
    'and it all happens in one place, in the Reach’s own section');
  assert.ok(/function frShopDoc\(\)\{return \{owns:Object\.fromEntries\(SHOP_PRODUCTS\.map\(p=>\[p,FR_SHOP_SINCE\]\)\)/.test(game),
    'from the record the Shop would hold if everything had been bought');
  /* the Shop's own helpers are left as they were: the Reach has its say afterwards, from its own section */
  assert.ok(/function shopOwns\(p\)\{const d=SHOP\.doc;return !!\(d&&d\.owns&&d\.owns\[p\]\);\}/.test(game));
  assert.ok(/function shopMember\(t\)\{const v=shopVip\(\);return !!v&&\(t==null\?shopNow\(\):t\)<v\.until;\}/.test(game));
  /* and the server still refuses the op from a test account, which is what keeps the real shop/ untouched */
  const fbd=readFileSync(new URL('../functions/forbidden.js',import.meta.url),'utf8');
  assert.match(fbd,/export const FR_SHUT_OPS = \[[^\]]*'shop'/);
});
