// The switcher, the banner and the watermark of a test session (docs/forbidden-reach.md › The pull requests of part 0,
// 7. The switcher, the banner and the watermark), in the game's own code:
//   - who sees the switch: a holder of the role and a tab in the Reach, nobody else, and it is shut until the server
//     has the holder's "I understand" (PR 6's fbrOk);
//   - its two shapes: the pill in the banner, the pair of buttons in the menu and in
//     Settings › Account, with the side it is on marked and not pressable;
//   - the banner of a test session: the region, the nation being played and the way home, in English and French;
//   - the watermark: the test nation's name, written into the page's own background, off by one switch, and never
//     drawn outside a test session;
//   - the page each side was left on, kept for this tab so the swap back lands there;
//   - and where the game hangs all of it: the banner above every page, the switch in both
//     menus, the card in Settings, and the account's own deletion left out of a test session.
// The way in and the way home themselves are PR 6 (test/forbidden-enter.test.mjs); the whole thing in a real game page
// is test/forbidden-enter-e2e.mjs.
// Run with: node --test test/forbidden-switch.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const game=gameSource();
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};
const SEC=upto('/* ───────── the Forbidden Reach: the role and the Ministry','/* ───────── Staff (#staff');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* the section's own code, with the game around it stood in for (test/forbidden-reach.test.mjs holds PR 1's harness;
   this one carries what the switch needs: this browser's two stores, the hash, and the adapter) */
function page({frRole=false,frIn=false,isOwner=false,obs='',pv=null,lang='en',ack=true,hash='trade',mark=null,view='nation'}={}){
  const store=k=>{const m=new Map(k?Object.entries(k):[]);return {getItem:x=>m.has(x)?m.get(x):null,setItem:(x,v)=>m.set(x,String(v)),removeItem:x=>m.delete(x),map:m};};
  const S={uid:'me',view,frRole,frIn,isOwner,nation:{name:'Testland'},msgPeer:null};
  const ctx={S,PV:pv,OBS:obs,FR_IN:frIn,esc,uiLang:()=>lang,fmtDate:t=>'D'+t,regName:()=>'a distant region',
    REG_BY_ID:{forbidden:{id:'forbidden',name:'the Forbidden Reach',short:'A region on no map',geo:{lat:[34,-22]},npcs:[{name:'Nullmark'}]}},
    regClimate:()=>'Warm',regCap:()=>350,fmt0:v=>String(v),cap1:x=>String(x),obsEnter:()=>{},adminTime:t=>'T'+t,
    FR_UI:{},OFFICES:{},DM_SOURCES:[],dmSeal:()=>'<svg></svg>',dmSetPeer:()=>{},messagesView:()=>'<p class="hint dm-note">x</p>',
    adminMentorRole:()=>'',ADMX:{player:null},EXT_PAGES:[],NAV_LABELS:{},NAV_WORDS:{},NAV_ICONS:{},VIEWS_EXT:{},
    NAV_SVG:p=>'<svg>'+p+'</svg>',ADM_ICONS:{},ADM_VIEWS:[],navGroups:()=>[{k:'x',l:'X',items:[['forbidden','Forbidden Reach']]}],
    shell:()=>'the game',go:()=>{},admShell:(v,b)=>b,adminRequest:async()=>({}),toast:()=>{},render:()=>{ctx.renders++;},renders:0,
    /* the game's own after-every-drawing hook, which the watermark's painter wraps, and the founding page, which
       the Reach's own founding wraps */
    navAfter:()=>{},foundView:()=>'the charter',found:()=>{},dissolve:()=>Promise.resolve(),sgCarry:()=>null,
    /* the Shop, which the Reach's own section answers for in a test session (part 0, PR 8) */
    SHOP_IDS:{},SHOP_PRODUCTS:[],SHOP:{uid:'',doc:null,cfg:null},czVer:0,shopEnum:()=>{},shopConnect:()=>{},shopOwns:()=>false,shopVip:()=>null,shopMember:()=>false,shopHeld:()=>[],shopStatus:()=>null,shopReq:async()=>({}),shopCta:()=>'',shopView:()=>'',
    setTimeout:f=>{ctx.timers.push(f);return 0;},timers:[],document:{addEventListener(){},documentElement:{setAttribute(){}}},
    localStorage:store(mark===null?null:{'edictum.fr.mark':mark}),sessionStorage:store(),
    location:{hash:'#'+hash},history:{replaceState(){}},
    window:{claude:{use:async k=>k==='user'?{frRefresh:async()=>false,
      frEnter:async()=>{ctx.enters++;return {ok:true};},frLeave:async()=>{ctx.leaves++;return {ok:true};}}:null}},enters:0,leaves:0,
    Promise,Set,Map,Array,Object,String,Math,Date,Number,JSON};
  S.db={collection:c=>({doc:id=>({as(){return this;},onSnapshot:(fn,err)=>{ctx.snaps.push({c,id,fn,err});return ()=>{};},merge:async()=>{}})})};
  ctx.snaps=[];
  vm.runInNewContext(SEC,ctx);
  const g=Object.assign(ctx,{FBR:vm.runInContext('FBR',ctx)});
  /* a holder's game starts listening to their own record when the menu is built (fbrListen), and that record is what
     carries "I understand": without it the way in is shut, as PR 6 has it */
  if(frRole&&!obs&&!pv){g.navGroups();assert.equal(g.snaps.length,1,'the holder listens to their own record');
    g.snaps.at(-1).fn({id:'me',exists:true,data:()=>({t:1000,ok:ack?2000:0})});}
  return g;
}
const flush=()=>new Promise(r=>setImmediate(r));

test('the switch is a holder’s and a test session’s, and nobody else’s', () => {
  assert.equal(page().frSwapMay(),false,'not a player without the role');
  assert.equal(page({isOwner:true}).frSwapMay(),false,'not an admin, who has the page but no test nation');
  assert.equal(page({frRole:true}).frSwapMay(),true,'a holder');
  assert.equal(page({frIn:true}).frSwapMay(),true,'and a tab in the Reach, which holds no role of its own');
  assert.equal(page({frRole:true,obs:'forbidden'}).frSwapMay(),false,'never a tab observing');
  assert.equal(page({frRole:true,pv:{uid:'x'}}).frSwapMay(),false,'nor the admin’s player view');
  for (const g of [page(),page({isOwner:true})]) {
    assert.equal(g.frSwap('pill'),'','and the switch itself is not drawn');
    assert.equal(g.frSwap('seg'),'');
    assert.equal(g.frSetCard(),'','nor its card in Settings');
  }
});

test('the pill takes a holder in and a test session home, and waits for “I understand”', () => {
  const out=page({frRole:true}).frSwap('pill');
  assert.match(out,/data-act="fbr-swap" data-v="fr"/,'outside, it goes in');
  assert.match(out,/>Forbidden Reach<\/button>/);
  assert.doesNotMatch(out,/disabled/);
  assert.match(out,/title="Into the Forbidden Reach"/);
  const shut=page({frRole:true,ack:false}).frSwap('pill');
  assert.match(shut,/ disabled /,'before the stamp is on the server, the switch is shut');
  assert.match(shut,/title="Press “I understand” under the Ministry’s letter first"/);
  const back=page({frIn:true});
  assert.match(back.frSwap('pill'),/data-act="fbr-swap" data-v="mine"/,'inside, it comes home');
  assert.match(back.frSwap('pill'),/>My nation<\/button>/);
  /* while the tab is on its way, the switch says so and takes no second press (PR 6's fbrGo) */
  back.FBR.goBusy=true;
  assert.match(back.frSwap('pill'),/ disabled .*>One moment…</s);
});

test('the pair of buttons marks the side it is on, and only the other side can be pressed', () => {
  const out=page({frRole:true}).frSwap('seg');
  assert.match(out,/<button type="button" class="seg-b on" data-act="fbr-swap" data-v="mine" aria-pressed="true" disabled>My nation<\/button>/,out);
  assert.match(out,/<button type="button" class="seg-b" data-act="fbr-swap" data-v="fr" aria-pressed="false">Forbidden Reach<\/button>/,out);
  assert.doesNotMatch(out,/fr-sw-lock/,'and no lock, the stamp being in');
  const inside=page({frIn:true}).frSwap('seg');
  assert.match(inside,/data-v="mine" aria-pressed="false">My nation/);
  assert.match(inside,/class="seg-b on" data-act="fbr-swap" data-v="fr" aria-pressed="true" disabled>Forbidden Reach/);
  const shut=page({frRole:true,ack:false}).frSwap('seg');
  assert.match(shut,/data-v="fr" aria-pressed="false" disabled>Forbidden Reach/,'shut until the stamp');
  assert.match(shut,/<span class="hint fr-sw-lock">Press “I understand” first<\/span>/);
});

test('the banner of a test session says what the tab is, which nation it plays, and the way home', () => {
  const g=page({frIn:true}),bar=g.frBar();
  assert.match(bar,/^<div class="obs-bar fr-bar" role="region" aria-label="Forbidden Reach test session" data-no-tr>/);
  assert.match(bar,/<b>Forbidden Reach: test region\.<\/b> You are playing Testland\./);
  assert.match(bar,/Nothing here counts anywhere, and your own nation is untouched\./);
  assert.match(bar,/data-act="fbr-swap" data-v="mine"/,'with the way home on it');
  /* the founding page, before the test nation has a name */
  g.S.nation=null;
  assert.doesNotMatch(g.frBar(),/playing/);
  assert.match(g.frBar(),/<b>Forbidden Reach: test region\.<\/b> Nothing here counts/);
  const fr=page({frIn:true,lang:'fr'}).frBar();
  assert.match(fr,/<b>Confins interdits : région d’essai\.<\/b> Vous jouez Testland\./);
  assert.match(fr,/Rien ici ne compte où que ce soit/);
  assert.match(fr,/>Ma nation</);
});

test('the watermark is the test nation’s name, in the page’s own background, and goes off by a switch', () => {
  const g=page({frIn:true}),st=g.frMarkUrl(g.S.nation);
  assert.match(st,/^url\("data:image\/svg\+xml,/);
  const svg=decodeURIComponent(/data:image\/svg\+xml,([^"]+)"/.exec(st)[1]);
  assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg,/<text [^>]*fill-opacity="0\.1"[^>]*>Testland<\/text>/,svg);
  assert.match(svg,/transform="rotate\(-24 210 100\)"/,'laid across the page');
  /* a name with markup in it is written as text, never as more picture */
  assert.match(g.frMarkUrl({name:'<b>& co'}),/%26lt%3Bb%26gt%3B%26amp%3B%20co/,'written as text, never as more picture');
  assert.equal(g.frMarkUrl(null),'','nothing before the test nation is founded');
  assert.equal(g.frMarkUrl({name:''}),'');
  assert.equal(page({frIn:true,mark:'0'}).frMarkUrl({name:'Testland'}),'','the switch turns it off');
  assert.match(page({frIn:true,mark:'1'}).frMarkUrl({name:'Testland'}),/fr-mark|svg/,'and on again');
  assert.equal(page({frRole:true}).frMarkUrl({name:'Realland'}),'','and it is never drawn in the real world');
  /* it is painted on the root after every drawing, not written into the markup: the patcher keeps #main's own style
     attribute as scripts leave it, so a style the markup carried would never come off again */
  const paint=p=>{const set=[],off=[];p.document.documentElement={style:{setProperty:(k,v)=>set.push([k,v]),removeProperty:k=>off.push(k)}};p.frMarkPaint();return {set,off};};
  const on=paint(page({frIn:true}));
  assert.equal(on.set.length,1);
  assert.equal(on.set[0][0],'--fr-mark');
  assert.match(on.set[0][1],/^url\("data:image\/svg\+xml,/);
  assert.deepEqual(paint(page({frIn:true,mark:'0'})).off,['--fr-mark'],'off, it is taken off the root');
  assert.deepEqual(paint(page({frRole:true})).off,['--fr-mark'],'and in the real world it is never on it');
});

test('Settings › Account carries the switch, and the watermark’s own switch inside the Reach', () => {
  const out=page({frRole:true}).frSetCard();
  assert.match(out,/^<section class="sg-card" id="set-fr" data-no-tr><h3 class="sg-ch">Forbidden Reach<\/h3>/);
  assert.match(out,/class="seg-b on"[^>]*data-v="mine"/,'the pair of buttons, not the pill');
  assert.match(out,/kept apart from your own, which stays exactly as it is/);
  assert.doesNotMatch(out,/sg-fr-mark/,'no watermark switch outside: there is nothing to mark');
  const inside=page({frIn:true}).frSetCard();
  assert.match(inside,/You are playing a test nation of the Reach/);
  assert.match(inside,/<input type="checkbox" data-act="sg-fr-mark" checked> Show this test nation’s name faintly across every page/);
  assert.match(page({frIn:true,mark:'0'}).frSetCard(),/data-act="sg-fr-mark"> Show/,'off, the box is clear');
  assert.match(page({frIn:true,lang:'fr'}).frSetCard(),/<h3 class="sg-ch">Confins interdits<\/h3>/);
});

test('each side remembers the page it was left on, for this tab, and the swap asks the adapter after it', async () => {
  const out=page({frRole:true,hash:'diplomacy'});
  out.frSwapKeep();
  assert.equal(out.sessionStorage.getItem('edictum.view.real'),'diplomacy');
  assert.equal(out.sessionStorage.getItem('edictum.view.fr'),null,'and not the other side’s');
  const back=page({frIn:true,hash:'cities'});
  back.frSwapKeep();
  assert.equal(back.sessionStorage.getItem('edictum.view.fr'),'cities');
  /* the switch: the page is kept before the tab is asked to go anywhere, because entering reloads it */
  const g=page({frRole:true,hash:'war'});
  g.fbrGo('frEnter');
  assert.equal(g.sessionStorage.getItem('edictum.view.real'),'war','kept as the switch is pressed');
  await flush();
  assert.equal(g.enters,1);
  const h=page({frIn:true,hash:'region'});
  h.fbrGo('frLeave');
  await flush();
  assert.equal(h.leaves,1);
  assert.equal(h.sessionStorage.getItem('edictum.view.fr'),'region');
  /* a press that goes nowhere keeps nothing: the way in is shut until the stamp is on the server */
  const shut=page({frRole:true,ack:false,hash:'trade'});
  shut.fbrGo('frEnter');
  await flush();
  assert.equal(shut.enters,0);
  assert.equal(shut.sessionStorage.getItem('edictum.view.real'),null);
});

test('the game hangs the switch, the banner and the watermark where they belong', () => {
  /* the banner, above every page of a test session, the founding page included (render) */
  assert.match(game,/const html=gamesLocal\(\(OBS\?obsBar\(\):PV\?pvBar\(\):FR_IN\?frBar\(\):''\)\+\(S\.nation\?shell\(\)/,'the banner is drawn before the page itself');
  /* the nation header keeps its staff badge without a duplicate Reach switch */
  const who=upto('<div class="side-who"><button class="side-nation"','${navSide(nar,nav)}');
  assert.doesNotMatch(who,/frSwap\('pill'\)/,'no duplicate switch beside the nation name');
  /* the watermark behind the page */
  assert.ok(/navAfter=\(f=>function\(\)\{const r=f\.apply\(this,arguments\);try\{frMarkPaint\(\);\}catch\(e\)\{\}return r;\}\)\(navAfter\);/.test(game),'the watermark is painted after every drawing');
  assert.ok(!/id="main"\$\{fr/.test(game),'and not written into the page column’s own style, which the patcher keeps');
  assert.ok(/RP_MAIN_EXTRA=new Set\(\['style'\]\)/.test(game),'as it does, which is why');
  /* the switch in the menu: the side bar on a wide screen, the index on a narrow one */
  assert.equal(game.split(/\$\{frSwap\('seg'\)\}\$\{modeChip\(\)\}/).length-1,2,'both menus carry it');
  /* Settings › Account */
  assert.match(game,/const account=`\$\{sgHead\('account','',''\)\}\n    \$\{frSetCard\(\)\}/);
  assert.match(game,/This test nation is played on an account the Ministry made for you/,'and the sign-in card says whose account it is');
  /* the account's own deletion is not a test session's to ask: the server refuses it (functions/accounts.js) */
  assert.match(game,/const k=S\.confirmDissolve,ok=sgDzOk\(\),acct=S\.mode==='world'&&!OBS&&!FR_IN&&!!S\.uid;/);
  /* the root attribute the styles hang on, and the hash put back before anything reads it */
  assert.match(game,/if\(FR_IN\)try\{document\.documentElement\.setAttribute\('data-fr','1'\);\}catch\(e\)\{\}/);
  assert.match(game,/const k='edictum\.view\.'\+\(FR_IN\?'fr':'real'\),v=sessionStorage\.getItem\(k\);/);
  assert.match(game,/sessionStorage\.removeItem\(k\);/,'read once, so a plain reload stays where it is');
  assert.match(game,/history\.replaceState\(null,'','#'\+v\)/,'and no entry is added to the history');
});

test('the styles of a test session are the Reach’s own, and the real world’s are untouched', () => {
  const css=game.slice(game.indexOf('<style>'),game.indexOf('</style>'));
  assert.match(css,/:root\{--fr:#8a5a1b;--fr-ink:#fff6e8\}/,'a colour of its own');
  assert.match(css,/@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)\{--fr:#d9a257/,'in the dark theme too');
  assert.match(css,/:root\[data-theme="dark"\]\{--fr:#d9a257/);
  assert.match(css,/\.fr-bar\{background:var\(--fr\);color:var\(--fr-ink\)\}/);
  /* the pill wears .adm-pill for its shape, so the Reach's colour is written on the pair of classes: on one class
     alone the sheet's own .adm-pill, further down, would overrule it */
  assert.match(css,/\.adm-pill\.fr-pill\{background:var\(--fr\)/);
  assert.ok(css.indexOf('.adm-pill.fr-pill{')<css.indexOf('.adm-pill{'),'and before it, which a single class could not survive');
  assert.match(css,/\.fr-bar \.adm-pill\.fr-pill\{background:var\(--fr-ink\)/,'and the banner turns it round');
  assert.match(css,/:root\[data-fr\] body::after\{content:"";position:fixed;inset:0;border:3px solid var\(--fr\)/,'the frame');
  assert.match(css,/:root\[data-fr\] \.side\{border-right-color:var\(--fr\)\}/);
  assert.match(css,/:root\[data-fr\] \.main\{background-image:var\(--fr-mark,none\)/,'the watermark');
  /* nothing of it reaches a page that is not a test session: the colour is written once a theme and read nowhere else,
     and every rule that reads it is either behind the root's own attribute or on one of the classes the Reach's code
     alone draws (the switch's own, the Report a bug button and sheet of part 0 PR 14a, and the tag a Reach report wears
     on the admin portal's Bug reports page, PR 14b) */
  const mine=css.split('\n').filter(l=>/^[.:@]/.test(l)&&/--fr\b|--fr-ink|--fr-mark|\.fr-(bar|pill|sw|bug)/.test(l));
  assert.ok(mine.length>=10,'every rule of it is here: '+mine.length);
  const def=mine.filter(l=>/\{--fr:/.test(l));
  assert.equal(def.length,3,'the colour is written once a theme: '+def.join(' | '));
  for(const l of mine)if(!def.includes(l))assert.ok(/\[data-fr\]|\.fr-(bar|pill|sw|bug)/.test(l),l);
});
