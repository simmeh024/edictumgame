// Economic sanctions (1 December 2026, game/edictum.html "economic sanctions" and "currency unions"): embargoes and
// export bans stop deals, the Assembly's sanctions (a third kind of resolution that names one nation) last a fortnight
// and need two votes for every one against, a member trading on is a "Sanctions Breaker", a trade bloc's common tariff
// has a level, a planted report downgrades a credit rating for a day, and a currency union lends prestige.
// Run with: node --test test/sanctions.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../functions/civic-data.json' with {type:'json'};
import {assemblyEngine} from '../functions/assembly-engine.js';
import * as REP from '../functions/reputation-rules.js';
import * as AR from '../functions/alliance-rules.js';
import {downgradesOf, counterfeitsOf, unionsOf, UN_BONUS, UN_TOP, UN_SHOCK, UN_LEAVE} from '../jobs/fx/engine.mjs';
import { gameSource } from '../game/source.mjs';

const html=gameSource();
const alliances=readFileSync(new URL('../functions/alliances.js',import.meta.url),'utf8');
const civic=readFileSync(new URL('../functions/civic.js',import.meta.url),'utf8');
const engineSrc=readFileSync(new URL('../jobs/fx/engine.mjs',import.meta.url),'utf8');
const daily=readFileSync(new URL('../jobs/fx/daily.mjs',import.meta.url),'utf8');
const cut=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert(a>0&&b>a,`the game still has ${from}`);return html.slice(a,b);};
const now=Date.now(),DAY=864e5,RES=['food','timber','iron','oil','goods'];

/* the pure part of the sanctions: the saved fields, and what a deal or a new one runs into */
function load(recs,me='me'){
  const ctx={DAY,RES,NORM_HOOKS:[],S:{nation:recs[me]||{},world:recs},myId:()=>me,nameOf:id=>(recs[id]&&recs[id].name)||id,resName:r=>r};
  vm.createContext(ctx);vm.runInContext(cut('const SX_MIN=',"/* the Assembly's sanctions in force")+'\nthis.X={SX_MIN,SX_BAN_MIN,SX_MAX,SX_NEW,SX_LEVY,SX_GRACE,sxCleanEmb,sxCleanExb,sxCleanB,sxCleanPt,sxPause,sxDealWhy,sxEmb,sxBan,sxBans,sxHas};',ctx);
  return ctx;
}

test('the saved fields are cleaned: bad ids, times and resources go, and an empty field is dropped',()=>{
  const {X}=load({});
  assert.deepEqual(JSON.parse(JSON.stringify(X.sxCleanEmb({a:{t:5},'*':{t:1},b:{t:'x'},c:null}))),{a:{t:5}});
  assert.equal(X.sxCleanEmb({}),null);assert.equal(X.sxCleanEmb([1]),null);
  assert.deepEqual(JSON.parse(JSON.stringify(X.sxCleanExb({a:{iron:3,gold:4,oil:'x'},b:{}}))),{a:{iron:3}});
  const b=X.sxCleanB([{tg:'a',c:3,t:9,tn:'Ashmere'},{tg:'',c:1,t:1},{tg:'b',c:1.5,t:1},...Array.from({length:12},(_,i)=>({tg:'z',c:i,t:i}))]);
  assert.equal(b.length,8,'the last eight');assert.equal(b[b.length-1].c,11);
  const ctx=load({});const n={};ctx.NORM_HOOKS[0](n,{emb:{a:{t:1}},exb:{a:{oil:2}},sxb:[{tg:'a',c:1,t:3}],ptsx:{a:4},junk:1});
  assert.deepEqual(JSON.parse(JSON.stringify(n)),{emb:{a:{t:1}},exb:{a:{oil:2}},sxb:[{tg:'a',c:1,t:3}],ptsx:{a:4}},'kept in the shared half: read by every other player');
});

test('an embargo stops every deal between the two, either way; an export ban only the deals that send that resource',()=>{
  const recs={me:{name:'Me',emb:{foe:{t:now}},exb:{ally:{iron:now}}},foe:{name:'Foe'},ally:{name:'Ally'},far:{name:'Far',emb:{me:{t:now}}}};
  const {X}=load(recs);
  assert.equal(X.sxPause({a:'me',b:'foe',ag:['food',2],bg:['oil',1]}),'emb');
  assert.equal(X.sxPause({a:'foe',b:'me',ag:['food',2],bg:['oil',1]}),'emb','whoever proposed it');
  assert.equal(X.sxPause({a:'me',b:'far',ag:['food',2],bg:['oil',1]}),'emb','their embargo on you too');
  assert.equal(X.sxPause({a:'me',b:'ally',ag:['iron',2],bg:['oil',1]}),'exb','you would send them iron');
  assert.equal(X.sxPause({a:'ally',b:'me',ag:['oil',2],bg:['iron',1]}),'exb','the same deal, proposed by them');
  assert.equal(X.sxPause({a:'me',b:'ally',ag:['food',2],bg:['iron',1]}),'','iron coming to you is no export');
  assert.match(X.sxDealWhy('me','foe',['food',1],['oil',1]),/You have an embargo on Foe/);
  assert.match(X.sxDealWhy('me','far',['food',1],['oil',1]),/Far has an embargo on you/);
  assert.match(X.sxDealWhy('me','ally',['iron',1],['oil',1]),/banned sending iron to Ally/);
  assert.equal(X.sxDealWhy('me','ally',['food',1],['iron',1]),'');
  assert.deepEqual([...X.sxBans('me','ally')],['iron']);assert.equal(X.sxHas('me','ally'),true);assert.equal(X.sxHas('ally','me'),false);
  assert.equal(X.SX_MIN,7*DAY,'an embargo stands a week at least');assert.equal(X.SX_LEVY,0.25);
});

test('economy() stops a sanctioned deal as war does, takes the Assembly’s levy and a customs union’s friction, and taxes at a rate',()=>{
  assert.match(html,/if\(!d\.sus&&typeof sxPause==='function'\)\{const w=sxPause\(d\);if\(w\)\{d\.sus=true;d\.sx=w;\}\}if\(d\.sus\)continue;/);
  assert.match(html,/\*\(lv\?1-sxLevyK\(lv\):1\)\*\(1-cuF\)/);
  assert.match(html,/sup\[r\]\[i\]=prod\[r\]\[i\]-exp\[r\]\[i\]\+imp\[r\]\[i\]\*\(1-tariff\[i\]\)\+impF\[r\]\[i\]\*tariff\[i\];/);
  assert.match(html,/importTariffs\?0\.2:0,typeof alFx==='function'&&alFx\(x\.id\)\.ct\?\(alFx\(x\.id\)\.ctr\|\|0\.2\):0/,'a law is 20%, a customs union its own level');
  /* no new deal across a sanction, whichever way it is signed */
  for(const f of ['function proposeDeal(','function acceptDeal(','function npcVerdict(','function trSignOpen('])assert.match(cut(f,'\n}\n'),/sxDealWhy\(/,f);
  assert.match(cut('function trOpenTaker(','\n}\n'),/sxEmb\(author,id\)\|\|sxEmb\(id,author\)/,'an open offer: no taker across an embargo, for every viewer');
});

test('the Assembly: sanctions name one nation, need two votes for every one against, and mark it for a fortnight',()=>{
  const veteran=(id,more={})=>({id,n:{name:id,reg:'meridian',founded:now-40*DAY,civicAt:now-39*DAY,lastSave:now-1000,s:{civil:50,econ:50,pol:50},asm:{r:'meridian',e:[],s:[],v:[]},...more}});
  const e=assemblyEngine('meridian',[]);assert.equal(e.mark('sanction'),'s');assert.equal(e.cats.sanction.tg,'s');
  const bk=[{k:'k0',c:0,ti:'R0',tx:'',cat:'env',g:0,by:'x',bn:''}];
  assert.deepEqual(e.bookStep(bk,{f:1,ok:1,g:0,by:'x',c:1,k:'n1',ti:'Named',cat:'sanction',tg:'a',tn:'A'}).bk,bk,'never in the rulebook');
  const a=veteran('a'),c=e.cycle(now),t=e.t0(c);
  const L=(x,more)=>({c:x,k:'s'+x,ti:'Sanctions '+x,tx:'',cat:'sanction',g:0,by:'npc-vellmark',bn:'Vellmark',w:'n',lt:1,y:3,n:0,ok:1,f:1,r:'meridian',tg:'a',tn:'a',...more});
  const eng=assemblyEngine('meridian',[a],[L(c-1)]);
  assert.deepEqual(eng.marks(now).map(m=>[m.m,m.tg]),[['s','a']]);
  assert.equal(eng.marks(t+14*DAY-1).length,1);assert.equal(eng.marks(t+14*DAY).length,0,'gone after fourteen days');
  const ps=['a','b','c','d','e'].map(id=>veteran(id)),t0=e.t0(c),T=t0+60000;
  const count=(yes,no)=>{ps.forEach((p,i)=>{p.n.asm.v=i<yes?[{c,k:'nm',v:1,t:t0+1000}]:i<yes+no?[{c,k:'nm',v:-1,t:t0+1000}]:[];});
    const V={c,k:'nm',ti:'Sanctions',cat:'sanction',g:0,by:'npc-vellmark',lt:t0,tg:'npc-karvesk',tn:'Karvesk'};return assemblyEngine('meridian',ps,[V]).tally(V,c,ps,T,null);};
  assert.equal(count(2,1).ok,true,'two to one carries');assert.equal(count(3,2).ok,false,'three to two falls short');
  const fresh=veteran('fresh',{founded:now-3*DAY}),e3=assemblyEngine('meridian',[a,fresh]);
  assert.match(e3.named('fresh','s',now,'a'),/cannot be sanctioned yet/);assert.equal(e3.named(DATA.regions.find(r=>r.id==='meridian').npcs[0].id,'s',now,'a'),'');
  const twice=assemblyEngine('meridian',[a,fresh],[L(c-1)]);assert.match(twice.named('a','s',now,'fresh'),/already under the Assembly’s sanctions/);
  assert.match(civic,/L\.cat === 'sanction' \? `It would put \$\{tn\} under sanctions for a fortnight/,'the debate says so');
});

test('reputation: a nation whose record names it a sanctions breaker in the last thirty days is a Sanctions Breaker, on both sides',()=>{
  assert.deepEqual(REP.REP_KEYS.slice(0,2),['oath','sanc']);assert.equal(REP.REP_NAME.sanc,'Sanctions Breaker');assert.equal(REP.REP_NEED.sanc,10);
  const rec={founded:now-60*DAY,sxb:[{tg:'x',c:3,t:now-5*DAY}]};
  assert.equal(REP.repKey(REP.repFacts(rec,[],'me',now)),'sanc');
  assert.notEqual(REP.repKey(REP.repFacts({...rec,sxb:[{tg:'x',c:3,t:now-31*DAY}]},[],'me',now)),'sanc','forgotten after a month');
  assert.match(html,/const REP_KEYS=\['oath','sanc',/);assert.match(html,/if\(f\.sbreak\)return 'sanc';/);
});

test('a customs union: the common tariff has a level the leader sets, checked by the server',()=>{
  assert.deepEqual(AR.AL_CT_LEVELS,[10,20,30]);
  assert.match(alliances,/if \(!AL_CT_LEVELS\.includes\(d\.ctl\)\) throw new HttpsError\('invalid-argument', 'Choose a level for the common tariff\.'\);/);
  assert.match(html,/ctl:AL_RULES\.ctLevels\.includes\(d\.ctl\)\?d\.ctl:20/,'a tariff set before the levels counts as 20%');
  assert.match(html,/fx\.ctr=Math\.max\(fx\.ctr\|\|0,\(D\.ctl\|\|20\)\/100\)/);
});

test('a ratings downgrade: only kind r, only the day after it, and a notch off the credit rating in the daily job',()=>{
  const op=(k,i,p=0.9)=>({id:'op'+i,k,tg:'b',t:now-3600e3,rg:'meridian',p,x:0.2});
  const recs=k=>new Map([['a',{cov:Array.from({length:12},(_,i)=>op(k,i)),mvAt:0}],['b',{founded:now-30*DAY}]]);
  assert.equal(downgradesOf(recs('c'),now,'meridian').size,0,'a counterfeit is no downgrade');
  assert.equal(downgradesOf(recs('r'),now,'meridian').get('b')>now,true,'a downgrade lasts until a day after it');
  assert.equal(counterfeitsOf(recs('r'),now,'meridian').size,0,'and no counterfeit either');
  assert.equal(downgradesOf(recs('r'),now+DAY,'meridian').size,0,'gone after a day');
  assert.match(engineSrc,/credit: ctx\.downgrade > now \? CREDIT\[Math\.min\(CREDIT\.length - 1, CREDIT\.indexOf\(creditOf\(debt, s\)\) \+ 1\)\] : creditOf\(debt, s\)/);
  assert.match(daily,/downgrade: cut\.get\(id\)/);
  assert.match(html,/const CV_KEYS=\['s','b','d','m','c','r','g'\];/);
  assert.match(html,/if\(k==='r'&&!pgAvailable\(n,'finance',now\)\)return/,'after a first trade, as counterfeiting');
});

test('a currency union: the issuer gains prestige for each member, a withdrawal shocks the former member, leaving costs less',()=>{
  const U=unionsOf(new Map([
    ['A',{cuo:{B:now-5*DAY,C:now-5*DAY,D:now-5*DAY,E:now-5*DAY}}],
    ['B',{cuu:{a:'A',t:now-4*DAY}}],['C',{cuu:{a:'A',t:now-4*DAY}}],['D',{cuu:{a:'A',t:now-4*DAY}}],['E',{cuu:{a:'A',t:now-6*DAY}}],
    ['F',{cuw:{G:now-2*DAY,H:now-9*DAY}}],['G',{}],['H',{}],['I',{cul:{a:'F',t:now-DAY}}]]),now);
  assert.equal(U.get('A').unb,Math.min(UN_TOP,3*UN_BONUS),'three members (E adopted before the offer): +6, the most');
  assert.equal(U.get('G').uns,UN_SHOCK,'withdrawn two days ago');assert.equal(U.get('H'),undefined,'nine days ago is over');
  assert.equal(U.get('I').uns,UN_LEAVE,'left by itself');
  assert.match(engineSrc,/T = clamp\(Math\.min\(prestigeRaw\(g\) \+ \(I\.unb \|\| 0\), cap\) - \(I\.uns \|\| 0\), 0, 100\)/);
  assert.match(html,/const cuE=id=>\{const u=typeof cuIssuerOf==='function'\?cuIssuerOf\(id\):''/,'a member reads as its issuer’s currency');
});

test('peace terms and treaties lift sanctions; the Diplomacy page has a Sanctions tab; the edicts come only when something happens',()=>{
  assert.match(html,/\['wars','Wars'\],\['sanctions','Sanctions'\],\['gifts','Gifts'\]/);
  assert.match(html,/\.dp\[data-tab="sanctions"\]>#dp-p-sanctions/);
  assert.match(html,/Lift my sanctions on them with the peace/);
  assert.match(html,/if\(!war\)\{let k=0;if\(sxLiftIn\(n,id,null,'sxpeace'\)\)k\+\+;/,'kept once the war is over');
  assert.match(html,/if\(!tyOf\(me,id,'trade'\)\)continue;let k=0;if\(sxLiftIn\(n,id,null,'sxtreaty'\)\)k\+\+;/,'a trade agreement lifts them');
  const ids=[...cut('const SX_ISSUES=[','\n];').matchAll(/\{id:'(sx-[a-z]+)'/g)].map(m=>m[1]);
  assert.deepEqual(ids,['sx-hit','sx-smuggle','sx-lobby','sx-asm','sx-named']);
  assert.match(html,/for\(const is of SX_ISSUES\)\{is\.fo=1;ISSUES\.push\(is\);is\.no=ISSUES\.length;ISSUE_BY_ID\[is\.id\]=is;is\.nbx=false;\}/,'never drawn at random');
});

test('the levy is lighter for a sanctioned nation whose research prepares it (22 December 2026)',()=>{
  const c={SX_LEVY:0.25,findNation:id=>({a:{n:{s:1}},b:{n:{}}})[id]||null,rsFxN:n=>({sl:n&&n.s?0.2:0})};
  vm.createContext(c);vm.runInContext(cut('function sxLevyK(','\n'),c);
  assert.equal(c.sxLevyK({tg:'a'}),0.2);assert.equal(c.sxLevyK({tg:'b'}),0.25);assert.equal(c.sxLevyK({tg:'gone'}),0.25);
});
