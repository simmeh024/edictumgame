// Exercise the actual tutorial groups, their rewards, the Google reward hook and the Nation page's card in save order,
// including normalization on reload, the doubling's back pay and the move from the four lists of Version 25.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
function fn(name){
  const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);
  let i=source.indexOf('{',start),depth=0;
  for(;i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&--depth===0)break;}
  return source.slice(start,i+1);
}
function between(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>0&&j>i,a);return source.slice(i,j);}
const LISTS=between('/* ── tutorial: the lists ── */','/* ── tutorial: end of the lists ── */');
const REWARDS=between('/* ── tutorial: rewards ── */','/* ── tutorial: end of rewards ── */');
const CARD=between('/* ── the card on the Nation page: one card, at most three next steps ──','/* ── What’s new: once, for a nation that played an earlier version ── */');
function baseCtx(extra){
  const ctx=vm.createContext({capHolder:n=>!!n&&(!n.capital||n.capital==='Port Alder'||!!n.capA&&n.capital===n.capA),S:{google:true},regMs:ms=>ms,COMMIT_HOOKS:[],NORM_HOOKS:[],UNLOCKS:{},UNLOCK_SOURCES:[],DAY:864e5,CV_NEW:3*864e5,REGION:'Testland',REGIONS:[1,2],
    landEarned:n=>10,earnedAt:n=>10,decisions:n=>n.dec||0,cellOf:v=>Number.isInteger(v)?v:-1,tallyOf:(n,k)=>(n.tly&&n.tly[k])||0,
    pgAvailable:(n,k)=>!n.onb||n.onb.u.includes(k),pgNew:n=>!!n.onb,tutSoc:()=>null,tutDevGet:()=>ctx.DEVK||'',tutBlocks:()=>false,civicRegistered:()=>false,
    cityList:n=>n.cities||[],ppCount:n=>n.pp||0,ppStats:n=>({ds:0}),cuRenamed:()=>false,mapOpt:(k,d)=>d,LENS_INFO:{},canFeature:()=>false,featureAt:()=>7,fmtPopShort:p=>p+' million',
    stockNow:n=>({...n.stock}),roundStock:s=>({...s}),num0:v=>+v||0,stockCap:()=>400,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),GL_CREDITS:10,GL_GIFT:{iron:5,timber:5,goods:5,oil:5},
    fmtDur:ms=>Math.ceil(ms/36e5)+' h',paidClean:()=>null,cxUpList:()=>({}),...(extra||{})});
  return ctx;
}
function rewards(){
  const google=source.indexOf('COMMIT_HOOKS.push((n,old,now)=>{\n  if(!S.google||n.glk'),glEnd=source.indexOf('function glCheck(',google);
  assert.ok(google>0);
  const ctx=baseCtx();
  vm.runInContext(fn('list')+'\n'+fn('stockLimit')+'\nconst TUT_V=25,TUT_GS="mrba",TUT_US="onbxgpi";const tutFresh=()=>false;\n'+fn('tutNorm')+'\n'+LISTS+'\n'+REWARDS+'\n'+source.slice(google,glEnd)+
    '\n'+fn('cityBonusOpen')+'\n'+fn('cxBldExtras')+'\n'+fn('cityGoldKept')+'\n'+fn('cityGoldOpen')+'\n'+fn('bldUgEver')+'\nthis.normalize=tutNorm;this.credits=n=>landEarned(n);this.lists=TUT_LISTS;this.unlocks=UNLOCK_SOURCES;this.mapcOk=tutMapcOk;this.cityOpen=cityBonusOpen;this.pend=tutPend;this.all=TUT_ALL;this.maxc=()=>TUT_MAXC;',ctx);
  return {
    ctx,
    save(n){const old=structuredClone(n),messages=[];for(const hook of ctx.COMMIT_HOOKS){const m=hook(n,old,Date.now());if(m)messages.push(...m);}return messages;},
    reload(n){const copy=JSON.parse(JSON.stringify(n)),t=ctx.normalize(copy.tut);if(t)copy.tut=t;else delete copy.tut;return copy;}
  };
}
// a nation founded with the progressive reveals; b:1, b2:1 and v:29, every back pay (the Version 27 note, the Version 28 record of designs, the rest of Invite a friend's gift) already given: the back-pay tests below cover them on their own
const nation=over=>{const n={name:'Togetherland',seed:'one',glk:1,onb:{v:1,u:[]},capital:'Port Alder',leader:'President',stock:{food:60,timber:45,iron:25,oil:10,goods:40},...over};n.tut={b:1,b2:1,v:29,...(n.tut||{})};return n;};
const G=(r,k)=>r.ctx.lists.find(L=>L.k===k);
const task=(r,k)=>r.ctx.all.find(s=>s.k===k);

/* the rewards of Version 25, before the doubling: [land credits, gift] */
const V25={settle:[2,{goods:3}],city:[4,{goods:5}],ruler:[2,{goods:3}],portrait:[5,{goods:25,food:25,timber:50}],culture:[2,{goods:3}],flag:[2,{goods:3}],cust:[2,{goods:3}],
  shop:[2,{food:20,timber:20,iron:20,oil:20,goods:20}],issue:[2,{iron:5,oil:5}],land:[2,{iron:5,oil:5}],build:[2,{iron:5,oil:5,timber:40}],city2:[5,{goods:100}],insp:[2,{iron:5,oil:5}],
  lens:[2,{iron:5,oil:5}],cab:[2,{iron:5,oil:5}],trade:[2,{iron:5,oil:5}],exp:[2,{iron:5,oil:5}],dm:[2,{iron:5,oil:5}],rmb:[3,{food:5,timber:5,iron:10,oil:10,goods:5}],rch:[2,{food:5,timber:5,goods:5}],
  mdig:[2,{food:10,timber:10,iron:10,oil:10,goods:10}],dsp:[2,{goods:5}],stamp:[2,{goods:5}],ppdes:[2,{goods:5}],asm:[2,{food:5}],soc:[2,{goods:5}],games:[2,{food:5}],fleet:[2,{timber:5}],
  cv:[2,{iron:5}],desk:[2,{timber:5}],fxv:[3,{oil:5}],fxd:[3,{oil:5}],ug1:[2,{food:25,timber:25,iron:25,oil:25,goods:25}],res:[3,{goods:10}],ally:[3,{iron:10}],blk:[3,{timber:10}],
  ug5:[5,{food:100,timber:100,iron:100,oil:100,goods:100}],road:[3,{timber:10}],prov:[3,{goods:10}],repeal:[3,{goods:10}],bid:[3,{iron:10}],lore:[3,{goods:10}],world:[3,{oil:10}]};
const V25_BONUS={c:[3,{food:10,timber:10}],f:[2,{goods:10}],m:[3,{iron:10}],d:[5,{goods:20}]};
const dbl=g=>Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v*2]));
const BONUS=['bcen','bach','batl','bwsl','bnam','bwnd','barm','bmus','bspy','bpst','bddr','bnws','bmkt','bcb','bclq'];
/* the tasks Version 28 added, each marked nu: fourteen to the ledger, three to the Bonus tasks and a group of its own */
const V28_B=['wh','bqw','svcd','tier'],V28_P=['emb','ty','jv','dgift','supc','wlb','qa'],V28_G=['brief','txcap','rsl'],
  V28_X=['kit','dsf','rvn'],V28_I=['scrd','fcent','rec'],V28_N=['bmkt','bcb','bclq'],V28_Y=['scol','smars','sbelt'],
  V28=[...V28_B,...V28_P,...V28_G,...V28_X,...V28_I,...V28_N,...V28_Y];

test('eight groups: the main path, Build your future, the region, Make it your own, Bonus tasks, To the Moon, Beyond the Moon and the ledger; every earlier key is kept',()=>{
  const r=rewards(),L=r.ctx.lists;
  assert.deepEqual([...L].map(x=>x.k),['establish','future','region','own','bonus','space','beyond','ambitions']);
  assert.deepEqual([...L].map(x=>x.c),['c','f','m','','','','','d'],'the four letters of the lists before Version 26, so a bonus paid then is never paid again; Make it your own and the two space groups have none');
  assert.deepEqual([...G(r,'space').tasks.map(s=>s.k)],['sagc','smct','sorb','sprt','scgo','sout'],'To the Moon: agency, Mission Control, orbit, Space Port, cargo, outpost');
  const Y=G(r,'beyond');
  assert.deepEqual([...Y.tasks.map(s=>s.k)],V28_Y,'Beyond the Moon: the colony, Mars, the belt');
  assert.equal(Y.c,'');assert.equal(Y.bonus,null);assert.equal(Y.opt,1);
  for(const s of Y.tasks)assert.equal(s.nu,1,'a group added in Version 28 unlocks nothing, so each of its tasks is marked: '+s.k);
  /* the space tasks read later sections: in this sandbox they are simply not done, and their gates hold */
  const sp=[...G(r,'space').tasks,...Y.tasks],n0={sp:null,belt:null,cities:[]};
  assert.ok(sp.every(s=>s.f(n0)===false));assert.ok(sp.filter(s=>s.lock).every(s=>typeof s.lock(n0)==='string'&&s.lock(n0).length>0));
  const keys=L.flatMap(x=>x.tasks.map(s=>s.k));assert.equal(new Set(keys).size,keys.length);
  for(const k of [...Object.keys(V25),'charter','google'])assert.ok(keys.includes(k),'an earlier key is kept: '+k);
  assert.equal(keys.length,Object.keys(V25).length+2+(BONUS.length-V28_N.length)+6+1+V28.length,'no task is lost, and the bonus tasks, the six of To the Moon, the weekly riddle (rdl) and the twenty of Version 28 are the only ones added');
  for(const k of V28_N)assert.ok(G(r,'bonus').tasks.some(s=>s.k===k&&s.nu===1),'Version 28, among the Bonus tasks: '+k);
  for(const k of V28_B)assert.ok(G(r,'ambitions').tasks.some(s=>s.k===k&&s.sec==='b'&&s.nu===1),'Version 28, in the ledger’s Building: '+k);
  for(const k of V28_P)assert.ok(G(r,'ambitions').tasks.some(s=>s.k===k&&s.sec==='p'&&s.nu===1),'Version 28, in the ledger’s Diplomacy: '+k);
  for(const [sec,ks] of [['g',V28_G],['x',V28_X],['i',V28_I]])for(const k of ks)
    assert.ok(G(r,'ambitions').tasks.some(s=>s.k===k&&s.sec===sec&&s.nu===1),`Version 28, in the ledger section ${sec}: ${k}`);
  assert.ok(G(r,'ambitions').tasks.some(s=>s.k==='rdl'&&s.sec==='x'),'Solve the weekly riddle, in the ledger’s Exploration');
  assert.deepEqual([...L.flatMap(x=>x.tasks.filter(s=>s.own).map(s=>s.k))],['google']);
  assert.deepEqual([...G(r,'establish').tasks.map(s=>s.k)],['settle','land','build','issue','charter'],'settle, claim, build, three edicts, then the charter');
  assert.deepEqual([...G(r,'future').tasks.map(s=>s.k)],['city2','trade','exp','stamp']);assert.equal(G(r,'future').need,2);
  assert.deepEqual([...G(r,'region').tasks.map(s=>s.k)],['dsp','rch','dm','games','asm']);assert.equal(G(r,'region').need,3);assert.equal(G(r,'region').opt,1);
  assert.deepEqual([...G(r,'own').tasks.map(s=>s.k)],['city','ruler','portrait','culture','flag','cust']);assert.equal(G(r,'own').bonus,null);
  const A=G(r,'ambitions');assert.deepEqual([...A.secs.map(s=>s[0])],['b','x','g','p','i']);
  assert.ok(A.tasks.every(s=>A.secs.some(([k])=>k===s.sec)),'every ambition is filed in one of the five sections');
  assert.ok(!G(r,'establish').tasks.some(s=>s.k==='shop')&&A.tasks.find(s=>s.k==='shop').after==='establish','the Shop is a later discovery, after the main path');
});

test('every task pays twice what it did, signing the charter pays 10 land credits, and every bonus is doubled',()=>{
  const r=rewards();
  for(const [k,[lc,g]] of Object.entries(V25)){const s=task(r,k);assert.equal(s.lc,lc*2,k);assert.deepEqual({...s.gift},dbl(g),k);}
  const c=task(r,'charter');assert.equal(c.lc,10);assert.deepEqual({...c.gift},{goods:6});
  for(const L of r.ctx.lists.filter(L=>L.c)){const [lc,g]=V25_BONUS[L.c];assert.equal(L.bonus.lc,lc*2,L.k);assert.deepEqual({...L.bonus.gift},dbl(g),L.k);}
  assert.equal(task(r,'google').lc,undefined,'the sign-in step keeps its own reward (n.glk)');
  assert.deepEqual([...G(r,'establish').tasks.map(s=>s.bonus)].filter(Boolean),[]);
});

test('an already linked nation never repeats the ordinary one-credit Google tutorial toast',()=>{
  const r=rewards();let n=nation();
  for(let i=0;i<20;i++){
    const m=r.save(n);assert.ok(!m.some(x=>/linked sign-in|Keep your nation/.test(x)),m.join(' | '));
    assert.ok(!n.tut?.lc?.includes('google'));
    n=r.reload(n);
  }
  assert.equal(n.glk,1);assert.equal(n.stock.goods,40);
});

test('linking still pays its dedicated reward once and remains paid after reloading',()=>{
  const r=rewards();let n=nation({glk:undefined});
  const first=r.save(n);
  assert.equal(first.length,1);assert.match(first[0],/linked sign-in\. \+10 land credits/);
  assert.equal(n.glk,1);assert.deepEqual(n.stock,{food:60,timber:50,iron:30,oil:15,goods:45});
  for(let i=0;i<5;i++){n=r.reload(n);assert.deepEqual(r.save(n),[]);}
  assert.equal(n.stock.goods,45);
});

test('ordinary steps earn their doubled credits once, wherever they were done',()=>{
  const r=rewards();let n=nation({dec:3,loc:3});
  assert.match(r.save(n)[0],/earned 8 land credits, and 6 goods, 10 iron, and 10 oil/);
  assert.deepEqual([...n.tut.lc],['settle','issue']);
  n=r.reload(n);assert.deepEqual(r.save(n),[]);
  n.deals=[{id:'trade'}];assert.match(r.save(n)[0],/Propose a trade\. \+4 land credits and 10 iron and 10 oil\. Spend them on the map/);
  n=r.reload(n);assert.deepEqual(r.save(n),[]);
  assert.equal(r.ctx.credits(n),10+12);assert.equal(n.tlc,12,'the total is shared');
  const pub=JSON.parse(JSON.stringify(n));delete pub.tut;assert.equal(r.ctx.credits(pub),10+12,'another player’s game counts the shared total');
  pub.tlc=1e6;const cap=r.ctx.maxc();assert.ok(cap>400,'the tutorial pays more than it did: '+cap);
  assert.equal(r.ctx.credits(pub),10+cap,'and never more than the tutorial can pay');
});

test('naming the first city pays 8 land credits and 10 goods, once',()=>{
  const r=rewards();let n=nation({loc:3});r.save(n);n=r.reload(n);
  assert.ok(!n.tut.lc.includes('city'),'Port Alder is only the placeholder');
  const before=r.ctx.credits(n);
  n.capital='Harbourtown';const m=r.save(n);
  assert.equal(m.length,1);assert.match(m[0],/^Step done: Name your first city\. \+8 land credits and 10 goods\. Spend them on the map\.$/);
  assert.equal(n.stock.goods,56,'10 goods, after the 6 for settling');assert.equal(r.ctx.credits(n),before+8);
  n=r.reload(n);assert.deepEqual(r.save(n),[]);assert.equal(n.stock.goods,56);
  const r2=rewards();const m2=nation({loc:3,tly:{'log:cityren':1}});r2.save(m2);assert.ok(m2.tut.lc.includes('city'),'a rename on the Cities page counts too');
});

test('the main path’s bonus waits for the charter, which opens once the four steps are done, cosmetics or not',()=>{
  const r=rewards(),c=task(r,'charter');
  let n=nation({loc:3,dec:3,claims:[{c:1}],cities:[{b:[{k:'farm'}]}],stock:{food:395,timber:45,iron:25,oil:10,goods:40}});
  assert.equal(c.lock(nation({loc:3})),'Opens once the four steps above are done.');
  assert.equal(c.lock(n),'','no name, no leader, no flag, no portrait, and the charter is open');
  let m=r.save(n);
  assert.ok(['settle','land','build','issue'].every(k=>n.tut.lc.includes(k)),m.join(' | '));
  assert.ok(!(n.tut.ch||'').includes('c'),'the four alone do not finish the main path');assert.ok(!m.some(x=>/complete/.test(x)));
  n=r.reload(n);r.ctx.DEVK='c';m=r.save(n);
  assert.ok(m.some(x=>/^Step done: Sign the founding charter\. \+10 land credits and 6 goods\./.test(x)),m.join(' | '));
  assert.ok(m.some(x=>/^Main path complete: Establish your nation\. \+6 land credits and 20 food and 20 timber, and the epithet “the Founder”, under Epithet in Customise\.$/.test(x)),m.join(' | '));
  assert.equal(n.tut.ch,'c');assert.equal(n.stock.food,400,'gifts respect storage');
  assert.deepEqual([...r.ctx.unlocks[0].earned(n)],['t-founder','f-charter'],'the epithet and, since Version 27, the Charter frame');
  const st={...n.stock};n=r.reload(n);assert.deepEqual(r.save(n),[]);assert.equal(n.tut.ch,'c');assert.deepEqual(n.stock,st,'never twice, on reload');
  assert.ok(!['city','ruler','portrait','culture','flag','cust'].some(k=>n.tut.lc.includes(k)),'and no cosmetic task was needed');
});

test('Build your future: any two of four pay its bonus once, and the other two stay open with their own rewards',()=>{
  const r=rewards();let n=nation({loc:3,pp:1});
  let m=r.save(n);assert.ok(n.tut.lc.includes('stamp'),'one is done');assert.ok(!(n.tut.ch||'').includes('f'),'one is not two');
  n=r.reload(n);n.exp={s:1,t0:1,t1:2};m=r.save(n);
  assert.ok(m.some(x=>/^Done: Build your future\. \+4 land credits and 20 goods, and the epithet “the Steward”/.test(x)),m.join(' | '));
  assert.equal(n.tut.ch,'f');assert.ok(!n.tut.lc.includes('trade')&&!n.tut.lc.includes('city2'),'the bonus does not tick the other two');
  n=r.reload(n);assert.deepEqual(r.save(n),[]);
  const cr=r.ctx.credits(n);n.deals=[{id:'x'}];m=r.save(n);
  assert.deepEqual(m,['Step done: Propose a trade. +4 land credits and 10 iron and 10 oil. Spend them on the map.'],'a third pays its own reward, and no bonus again');
  assert.equal(r.ctx.credits(n),cr+4);assert.equal(n.tut.ch,'f');
});

test('your region: any three of five, so a guest finishes it without the Assembly, which says what it waits for',()=>{
  const r=rewards();r.ctx.S.google=false;const asm=task(r,'asm');
  assert.match(asm.lock({founded:Date.now()}),/Only Registered Nations act in the Assembly: link a sign-in first, and your nation must be a day old \(24 h to go\)\./);
  let n=nation({loc:3,dsp:{s:1},dm:[{t:'hello'}]});r.save(n);assert.ok(!(n.tut.ch||'').includes('m'));
  n=r.reload(n);n.games={en:[{f:1}]};const m=r.save(n);
  assert.ok(m.some(x=>/^Done: Take your place in Testland\. \+6 land credits and 20 iron, and the epithet “the Renowned”/.test(x)),m.join(' | '));
  assert.ok(!n.tut.lc.includes('asm')&&!n.tut.lc.includes('rch'));
});

test('a veteran is paid the other half of every gift once, its credits count double, and a regrouped bonus is not paid again',()=>{
  const r=rewards();
  let n=r.reload({name:'Oldland',seed:'old',glk:1,loc:3,dec:3,claims:[{c:1}],cities:[{b:[{k:'farm'}]}],stock:{food:60,timber:45,iron:25,oil:10,goods:40},
    tut:{v:25,b:1,b2:1,lc:['settle','land','build','issue','city','ruler','culture','flag','cust','charter','portrait'],ch:'c'}});
  assert.equal(r.ctx.credits(n),10+4+4+4+4+8+4+4+4+4+10+10+6,'every paid task and the paid bonus count at the new rate');
  const m=r.save(n);
  const bp=m.find(x=>x.startsWith('Tutorial rewards have doubled'));assert.ok(bp,m.join(' | '));
  /* half of: settle 6 goods, land/build/issue 10 iron 10 oil each, build 80 timber, city 10 goods, four 6-goods tasks, charter 6, portrait 50/50/100, bonus 20 food 20 timber */
  assert.equal(n.stock.goods,40+3+5+12+3+25);assert.equal(n.stock.iron,25+15);assert.equal(n.stock.oil,10+15);assert.equal(n.stock.timber,45+40+50+10);assert.equal(n.stock.food,60+25+10);
  assert.ok(!m.some(x=>/complete/.test(x)),'the main path was the charter’s letter: its bonus is not paid again');
  assert.equal(n.tut.v,29);
  for(let i=0;i<3;i++){n=r.reload(n);const st={...n.stock};assert.ok(!r.save(n).some(x=>/doubled/.test(x)),'never twice');assert.deepEqual(n.stock,st);}
  /* a tab still running the old version drops fields it does not know, but keeps v as it is */
  assert.equal(r.reload(n).tut.v,29);
  let fresh=nation({loc:3});delete fresh.tut.v;r.save(fresh);assert.equal(fresh.tut.v,29,'a new nation is marked at once');assert.equal(fresh.stock.goods,40+6,'and paid only its own step');
});

test('a veteran with every list of Version 25 finished has every bonus counted, and none paid again',()=>{
  const r=rewards();
  const lc=Object.keys(V25).concat('charter').filter(k=>k!=='soc');
  let n=r.reload({name:'Allland',seed:'all',glk:1,loc:3,stock:{food:60,timber:45,iron:25,oil:10,goods:40},tut:{v:27,b:1,b2:1,lc,ch:'cfmd'}});
  const m=r.save(n);assert.deepEqual(m,[],'nothing to pay: every bonus is paid already');assert.equal(n.tut.ch,'cfmd');
  assert.deepEqual([...r.ctx.unlocks[0].earned(n)].sort(),['a-porphyry','c-signpost','e-signpost','f-charter','ps-temple','t-founder','t-renowned','t-sovereign','t-steward']);
});

test('the earlier back pays still happen once, at their own amounts, before the doubling',()=>{
  const r=rewards();let n=r.reload({name:'Togetherland',seed:'one',glk:1,loc:3,stock:{food:60,timber:45,iron:25,oil:10,goods:40},tut:{v:26,lc:['settle','issue','land']}});
  const m=r.save(n);assert.ok(m[0].startsWith('Tutorial rewards have gone up'),m.join(' | '));
  assert.equal(n.stock.iron,35);assert.equal(n.stock.oil,25);assert.equal(n.tut.b,1);
  n=r.reload(n);assert.equal(n.tut.b,1);const st={...n.stock};assert.ok(!r.save(n).some(x=>/gone up/.test(x)),'never twice');assert.deepEqual(n.stock,st);
  let b2=r.reload({name:'Twoland',seed:'two',glk:1,loc:3,cities:[{b:[{k:'farm'}]},{b:[]}],stock:{food:60,timber:45,iron:25,oil:10,goods:40},tut:{v:26,b:1,lc:['settle','build','city2']}});
  const m2=r.save(b2);assert.ok(m2.some(x=>x.startsWith('Building and founding pay more')&&/given 40 timber and 100 goods/.test(x)),m2.join(' | '));
  assert.equal(b2.stock.timber,85);assert.equal(b2.stock.goods,140);assert.equal(b2.tut.b2,1);
});

test('a nation that finished the earlier First steps is marked once',()=>{
  const r=rewards();
  let old=nation({onb:undefined,loc:3,tut:{lc:['issue','settle','land','build','trade','exp','dm','asm']}});delete old.tut.v;old=r.reload(old);r.save(old);
  assert.equal(old.tut.v,29);assert.equal(old.tut.p,1);old=r.reload(old);assert.equal(old.tut.p,1);
  let fresh=nation({loc:3});delete fresh.tut.v;r.save(fresh);fresh=r.reload(fresh);assert.equal(fresh.tut.p,undefined);
});

test('a legacy generic Google marker is safely removed without replaying either reward',()=>{
  const r=rewards();let n=r.reload(nation({tut:{lc:['google','settle']},loc:3}));
  assert.deepEqual([...n.tut.lc],['settle']);
  assert.deepEqual(r.save(n),[]);assert.equal(n.stock.goods,40);
});

test('saying hi on the region board is an ambition: 6 land credits, its gift and the Orchid map colour, once',()=>{
  const r=rewards(),s=task(r,'rmb');
  assert.equal(s.sec,'p');assert.equal(s.t(),'Say hi to Testland');assert.equal(s.to,'rmb-text');
  r.ctx.S.google=false;assert.match(s.lock({}),/Registered Nations/);r.ctx.S.google=true;assert.equal(s.lock({}),'');
  let n=nation({loc:3});r.save(n);n=r.reload(n);
  assert.ok(!r.ctx.mapcOk(n,'#A347C8'));assert.ok(r.ctx.mapcOk(n,'#3A8FD1'));
  const before=r.ctx.credits(n),stock={...n.stock};
  r.ctx.DEVK='b';const m=r.save(n);
  assert.match(m[0],/^Step done: Say hi to Testland\. \+6 land credits and 10 food, 10 timber, 20 iron, 20 oil, and 10 goods\. Spend them on the map\. The Orchid map colour is yours too/);
  assert.equal(r.ctx.credits(n),before+6);for(const k of ['food','timber','iron','oil','goods'])assert.equal(n.stock[k],stock[k]+(k==='iron'||k==='oil'?20:10),k);
  assert.ok(r.ctx.mapcOk(n,'#A347C8'));r.ctx.DEVK='';n=r.reload(n);assert.deepEqual(r.save(n),[]);
});

/* the Forget-me-not set (12 Dec 2026): the pattern is the new part's; the test puts it in UNLOCKS as that part does */
const recSetup=()=>{const r=rewards();r.ctx.UNLOCKS['p-forgetmenot']={k:'pattern',n:'Forget-me-nots',src:'tut'};r.ctx.rcPaid=n=>Array.isArray(n.rcp)?n.rcp:[];return r;};
const RES5=['food','timber','iron','oil','goods'];
test('inviting a friend pays 6 land credits, 200 of every material even above the storage limit, the Forget-me-not map colour and card pattern, once',()=>{
  const r=recSetup(),s=task(r,'rec');
  assert.equal(s.sec,'i');assert.equal(s.lc,6);assert.equal(s.xs,1);assert.equal(s.mapc,'#BAB6FF');assert.equal(s.mapcN,'Forget-me-not');assert.deepEqual([...s.u],['p-forgetmenot']);assert.equal(s.pt,'w30');
  for(const k of RES5)assert.equal(s.gift[k],200,k);
  /* food 350 of a 400 limit: the gift goes past it, as the milestone gifts' do */
  let n=nation({loc:3,stock:{food:350,timber:45,iron:25,oil:10,goods:40}});r.save(n);n=r.reload(n);
  assert.ok(!r.ctx.mapcOk(n,'#BAB6FF'));assert.deepEqual([...r.ctx.unlocks[4].earned(n)],[]);
  const before=r.ctx.credits(n),stock={...n.stock};
  n.rcp=['friend-uid-1'];const m=r.save(n);
  assert.match(m[0],/^Step done: Invite a friend to found a nation\. \+6 land credits and 200 food, 200 timber, 200 iron, 200 oil, and 200 goods\. Spend them on the map\. The Forget-me-not map colour is yours too: choose it under Map colour in Settings\. So is the Forget-me-nots card pattern, in Customise\.$/,m.join(' | '));
  assert.equal(r.ctx.credits(n),before+6);for(const k of RES5)assert.equal(n.stock[k],stock[k]+200,k);assert.equal(n.stock.food,550,'above the limit');
  assert.ok(r.ctx.mapcOk(n,'#BAB6FF'));assert.deepEqual([...r.ctx.unlocks[4].earned(n)],['p-forgetmenot']);
  assert.match(r.ctx.unlocks[4].how('p-forgetmenot'),/^Earned by the tutorial task “Invite a friend to found a nation” in “.+”, on your Nation page\.$/);
  assert.equal(r.ctx.unlocks[4].how('p-ermine'),null);
  n=r.reload(n);const st={...n.stock};assert.deepEqual(r.save(n),[],'once');assert.deepEqual(n.stock,st);
});

test('a nation that had invited a friend when it paid 20 goods is given the rest once, and a nation that had not is given nothing',()=>{
  const r=recSetup();
  let n=r.reload({name:'Oldland',seed:'old',glk:1,loc:3,rcp:['friend-uid-1'],stock:{food:60,timber:45,iron:25,oil:10,goods:390},tut:{v:28,b:1,b2:1,lc:['settle','rec'],u:''}});
  const m=r.save(n),note=m.find(x=>x.startsWith('Invite a friend to found a nation pays more now'));
  assert.ok(note,m.join(' | '));
  assert.match(note,/^Invite a friend to found a nation pays more now: 200 of every material, the Forget-me-not map colour and the Forget-me-nots card pattern\. You had done it already, so you have been given 200 food, 200 timber, 200 iron, 200 oil, and 180 goods, and the rest is yours in Settings and Customise\.$/);
  assert.deepEqual({...n.stock},{food:260,timber:245,iron:225,oil:210,goods:570},'the goods past the limit too');
  assert.equal(n.tut.v,29);assert.ok(!m.some(x=>/^Step done/.test(x)),'the step itself is not paid again');
  for(let i=0;i<3;i++){n=r.reload(n);const st={...n.stock};assert.ok(!r.save(n).some(x=>/pays more now/.test(x)),'never twice');assert.deepEqual(n.stock,st);}
  /* a tab still running the old version keeps v as it is, so it cannot have this paid twice */
  assert.equal(r.reload(n).tut.v,29);
  let other=r.reload({name:'Newland',seed:'new',glk:1,loc:3,stock:{food:60,timber:45,iron:25,oil:10,goods:40},tut:{v:28,b:1,b2:1,lc:['settle']}});
  const st={...other.stock};assert.ok(!r.save(other).some(x=>/pays more now/.test(x)));assert.deepEqual(other.stock,st);assert.equal(other.tut.v,29);
});

test('saying hello in the region chat pays 4 land credits and 10 food, timber and goods, once, and a guest may do it',()=>{
  const r=rewards(),s=task(r,'rch');assert.equal(s.act,'tut-chat');assert.equal(s.lock,undefined);
  let n=nation({loc:3});r.save(n);n=r.reload(n);const before=r.ctx.credits(n),stock={...n.stock};
  r.ctx.DEVK='h';const m=r.save(n);assert.match(m[0],/^Step done: Say hello in the region chat\. \+4 land credits and 10 food, 10 timber, and 10 goods\./);
  assert.equal(r.ctx.credits(n),before+4);for(const k of ['food','timber','goods'])assert.equal(n.stock[k],stock[k]+10,k);
  r.ctx.DEVK='';n=r.reload(n);assert.deepEqual(r.save(n),[]);
});

test('Look round the Shop pays 4 land credits and 40 of each resource, once, and the device mark survives its own store',()=>{
  const r=rewards(),s=task(r,'shop');assert.equal(s.v,'shop');assert.equal(s.lock,undefined,'visiting early still pays: actions count wherever they are done');
  let n=nation({loc:3,stock:{food:60,timber:45,iron:25,oil:10,goods:40}});r.save(n);n=r.reload(n);const before=r.ctx.credits(n),stock={...n.stock};
  r.ctx.DEVK='s';const m=r.save(n);assert.match(m[0],/^Step done: Look round the Shop\. \+4 land credits and 40 food, 40 timber, 40 iron, 40 oil,? and 40 goods\. Spend them on the map\.$/);
  assert.equal(r.ctx.credits(n),before+4);for(const k of ['food','timber','iron','oil','goods'])assert.equal(n.stock[k],stock[k]+40,k);
  assert.match(source,/VIEWS_EXT\.shop=\(f=>function\(\)\{if\(S\.nation&&!S\.nation\.npc&&!OBS&&!tutDevGet\(\)\.includes\('s'\)\)setTimeout\(\(\)=>tutMark\('s'\),0\);/);
  assert.match(source,/k:\(k\+c\)\.replace\(\/\[\^ilwxcubhs\]\/g,''\)/);
});

test('Customise your leader pays 10 land credits, 50 goods, 50 food and 100 timber once, an ink, ring or nickname counting too',()=>{
  const r=rewards(),s=task(r,'portrait');assert.equal(s.to,'cz-sec-r');
  let n=nation({loc:3,rpt:{s:'leader:one',b:'Harbourtown'}});r.save(n);assert.ok(!n.tut.lc.includes('portrait'),'a face kept through a rename is not a portrait');
  n=r.reload(n);const before=r.ctx.credits(n),stock={...n.stock};n.rpt={...n.rpt,l:{e:1,w:4}};const m=r.save(n);
  assert.ok(m.some(x=>/^Step done: Customise your leader\. \+10 land credits and 50 goods, 50 food, and 100 timber\./.test(x)),m.join(' | '));
  assert.equal(r.ctx.credits(n),before+10);assert.equal(n.stock.goods,stock.goods+50);
  for(const rp of [{i:'navy'},{r:2},{k:'builder'}]){const r2=rewards(),x=nation({loc:3,rpt:rp});r2.save(x);assert.ok(x.tut.lc.includes('portrait'),JSON.stringify(rp));}
});

test('the first building opens a second city, and Found a second city pays 10 land credits and 200 goods',()=>{
  const r=rewards(),s=task(r,'city2');
  assert.deepEqual({...task(r,'build').gift},{iron:10,oil:10,timber:80});
  let n=nation({loc:3});assert.equal(r.ctx.cityOpen(n),false);assert.match(s.lock(n),/Start a building first/);
  n.cities=[{b:[{k:'farm'}]}];assert.equal(r.ctx.cityOpen(n),true);assert.equal(s.lock(n),'');
  r.save(n);assert.equal(n.stock.timber,45+80);
  n=r.reload(n);const goods=n.stock.goods,cr=r.ctx.credits(n);n.cities=[{b:[{k:'farm'}]},{b:[]}];const m=r.save(n);
  assert.ok(m.some(x=>/Step done: Found a second city\. \+10 land credits and 200 goods\./.test(x)),m.join(' | '));
  assert.equal(n.stock.goods,Math.min(400,goods+200));assert.equal(r.ctx.credits(n),cr+10);
  assert.match(source,/function maxCities\(T,i\)\{return Math\.min\(MAX_CITIES,mileOf\(S\.nation\)\.cities\+areaCities\(myArea\(T,i\)\)\+\(cityBonusOpen\(S\.nation\)\?1:0\)\+/);
});

test('upgrades are ambitions: grey pays 4 land credits and 50 of each, gold 10 and 200 of each',()=>{
  const r=rewards(),now=Date.now();let n=nation({loc:3,cities:[{b:[{k:'farm',s:now-9e6,d:now-8e6}]}],stock:{food:100,timber:100,iron:100,oil:100,goods:100}});
  r.save(n);n=r.reload(n);assert.ok(!n.tut.lc.includes('ug1'));
  n.cities[0].b[0]={k:'farm',s:now-9e6,d:now-8e6,ug:1};const st={...n.stock},cr=r.ctx.credits(n);
  let m=r.save(n);assert.ok(m.some(x=>/Step done: Upgrade a building to grey\. \+4 land credits and 50 food, 50 timber, 50 iron, 50 oil,? and 50 goods\./.test(x)),m.join(' | '));
  for(const k of Object.keys(st))assert.equal(n.stock[k],st[k]+50,k);assert.equal(r.ctx.credits(n),cr+4);
  n=r.reload(n);n.cities[0].b[0].ug=4;n.cities[0].b[0].uu={u:5,s:now-3600e3,d:now-1000};m=r.save(n);
  assert.ok(m.some(x=>/Step done: Take a building to gold\. \+10 land credits and 200 food, 200 timber, 200 iron, 200 oil,? and 200 goods\./.test(x)),m.join(' | '));
});

test('normalising keeps the bonus letters c f m d and drops the rest',()=>{
  const r=rewards();
  assert.deepEqual(JSON.parse(JSON.stringify(r.ctx.normalize({lc:['city','nope','city','fxd'],ch:'zdcq',v:26,p:1,w:24,g:'mq',x:1}))),{g:'m',lc:['city','fxd'],ch:'cd',v:26,p:1,w:24});
  assert.equal(r.ctx.normalize({p:2,ch:'',lc:[]}),null);
  assert.match(source,/'Graduate of the Charter','[^']*',1,x=>\{try\{return achYes\(x\.me&&tutBon\(\)\.every\(L=>tutChOf\(x\.n\)\.includes\(L\.c\)\)\)/,'the achievement counts the four bonus letters, not the number of groups');
});

/* ── the card on the Nation page ── */
function card(store={},over={}){
  const now=Date.now(),ctx=baseCtx({OBS:'',TUT:{sealAt:0,sec:'',shH:''},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);}},
    document:{addEventListener(){},getElementById:()=>null},render:()=>{},myId:()=>'me',territory:()=>({byId:{me:0},owner:[0,0,0],list:[{me:1}]}),MAP:{N:3},
    maxCities:()=>ctx.MAXC??1,MAX_CITIES:33,nvxCitySite:()=>true,CITY_COST:{food:30,timber:30,goods:20},costText:o=>Object.entries(o).map(([r,v])=>v+' '+r).join(', '),
    BUILDINGS:{farm:{n:'Farm',d:'Makes food. More text.'},saw:{n:'Sawmill',d:'Makes timber.'}},FFB_GIFT:12,FFB_OUT:{farm:'food'},resName:r=>r,firstSentence:t=>String(t).split('. ')[0]+'.',
    cityLabel:(n,c)=>c.nm||n.capital,wsOf:n=>n.ws||null,WS_AT:[5,10,25],wsK:()=>-1,mileOf:()=>({cities:1}),MILE_CITIES:5,nextCityAt:()=>7,popNow:()=>4,fmtPop:p=>p+' million',
    nextCreditPop:()=>5,esc:s=>String(s),resIco:r=>`<i data-r="${r}"></i>`,landCredits:()=>3,GL_TAG:'<span class="tut-lc">+10 land</span>',...over});
  vm.runInContext(fn('list')+'\nconst TUT_V=25,TUT_GS="mrba",TUT_US="onbxgpi";\n'+fn('tutNorm')+'\n'+fn('tutCall')+'\n'+LISTS+'\n'+REWARDS+'\n'+CARD+
    '\n'+fn('cityBonusOpen')+'\n'+fn('cxBldExtras')+'\n'+fn('cityGoldKept')+'\n'+fn('cityGoldOpen')+'\n'+fn('bldUgEver')+'\nthis.X={tutCard,tutPhase,tutPicks,tutHid,tutHide,tutHonHid,tutHonHide,tutGroup,tutL,tutFinSeen,tutComing,tutOthers,tutProg,tutBonusLine,fdl:()=>0};',ctx);
  return {ctx,X:ctx.X,store};
}
const settled=o=>({name:'Testoria',seed:'s1',capital:'Port Alder',leader:'President',loc:3,founded:Date.now()-36e5,onb:{v:1,u:[]},stock:{food:60,timber:45,iron:25,oil:10,goods:40},tut:{b:1,b2:1,v:26},...o});

test('a fresh nation is guided at once: before settling the card folds under Place your capital, then shows the main path',()=>{
  const {X,ctx}=card();let n=settled({loc:null});ctx.S.nation=n;
  assert.equal(X.tutPhase(n),'fold');const f=X.tutCard(n);assert.match(f,/tut-fold/);assert.match(f,/0 of 4/);assert.doesNotMatch(f,/tut-pk-r/,'no next steps beside the capital card');
  n=settled();ctx.S.nation=n;assert.equal(X.tutPhase(n),'est');
  const h=X.tutCard(n);assert.match(h,/Testoria takes shape/);assert.match(h,/class="tut-seals"/);
  const picks=X.tutPicks(n,'est');assert.ok(picks.length>0&&picks.length<=3,'at most three');assert.equal(picks[0].k,'land','the next step of the main path comes first');
  assert.equal((h.match(/class="btn"/g)||[]).length,1,'one filled button: the recommended step');
});

test('next steps are only things the nation can do now: never a locked task, a later discovery, or one that must wait',()=>{
  const {X,ctx}=card();ctx.S.google=false;
  const n=settled({dec:3,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}]});ctx.DEVK='c';ctx.S.nation=n;
  ctx.MAXC=1;/* every city the nation may found stands already: the second city waits */
  for(let i=0;i<4;i++){const ks=X.tutPicks(n,'next').map(x=>x.k);
    assert.ok(!ks.includes('asm')&&!ks.includes('rmb')&&!ks.includes('res'),'nothing a guest cannot do: '+ks);
    assert.ok(!ks.includes('city2'),'nor the second city while it must wait: '+ks);
    assert.ok(ks.length<=3);}
  ctx.MAXC=2;assert.ok(X.tutPicks(n,'next').some(x=>x.k==='city2'),'once it can be founded, it is offered');
  const est=settled();ctx.S.nation=est;ctx.DEVK='s';assert.ok(!X.tutPicks(est,'est').some(x=>x.k==='shop'),'the Shop waits for the main path');
});

test('identity tasks never hold up the path: with none done, the four steps lead to the charter, then Build your future',()=>{
  const store={},{X,ctx}=card(store);const n=settled({dec:3,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}]});ctx.S.nation=n;
  assert.equal(X.tutPhase(n),'sign');const h=X.tutCard(n);assert.match(h,/The founding charter of Testoria/);assert.match(h,/data-act="pg-charter"/);assert.match(h,/\+10 land/);
  store['statehood.tutlater.v1']='s1';assert.equal(X.tutPhase(n),'fut','Later puts the charter aside on this device');
  assert.match(X.tutCard(n),/data-k="charter"/,'and it stays on the card as a step');
  delete store['statehood.tutlater.v1'];ctx.DEVK='c';assert.equal(X.tutPhase(n),'fut');
  const f=X.tutCard(n);assert.match(f,/Choose any two/);assert.match(f,/0 of 2 chosen/);assert.equal((f.match(/<li class="tut-tile/g)||[]).length,4);
});

test('choose any two: two done finish the part on the card, and the others stay open in Other things to try',()=>{
  const {X,ctx}=card();ctx.DEVK='c';
  const n=settled({dec:3,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}],pp:1,exp:{s:1,t0:1,t1:2}});ctx.S.nation=n;
  const F=X.tutGroup(n,X.tutL('future'));assert.equal(F.done,2);assert.ok(F.full);
  assert.equal(X.tutPhase(n),'next','two of four finish it, before its bonus is even paid');
  const h=X.tutCard(n);assert.match(h,/Next for Testoria/);assert.match(h,/Build your future · 2 of 4/,'the other two are still a click away');
  assert.ok(!F.core.find(x=>x.k==='trade').ok&&!F.core.find(x=>x.k==='city2').ok,'and are not marked done');
});

test('with every task done the card stays, as What’s next: the edicts on the desk or the next one, today’s desk, and Coming up',()=>{
  const store={},desk={d:'2026-11-15',q:[['iss',3],['claim',1],['bld',1]],p:[1,0,0],c:[3,0,0]};
  const {X,ctx}=card(store,{deskN:l=>(l||[]).length,syncInbox:n=>n,awayOn:()=>false,awayWhen:t=>String(t),awayAdd:(n,t,d)=>t+d,FREQ_DEF:30,fmtWait:ms=>Math.round(ms/6e4)+' min',
    ddOn:()=>true,ddDay:()=>'2026-11-15',ddLater:(a,b)=>!b||a>b,ddFresh:()=>desk,ddWeek:()=>true,ddNextAt:now=>now+36e5});
  ctx.tutPicks=()=>[];ctx.tutOthers=()=>'';ctx.tutPhase=()=>'next';
  let n=settled({inbox:[{id:'a'},{id:'b'}],issueClock:Date.now(),freq:30,dd:desk});ctx.S.nation=n;
  let h=X.tutCard(n);
  assert.match(h,/tut-c-done/);assert.match(h,/What’s next/);assert.match(h,/Next for Testoria/);assert.match(h,/Every task done/);
  assert.match(h,/2 edicts wait on your desk/);assert.match(h,/data-v="issues" data-to="">Open edicts/);
  assert.match(h,/1 of 3 done · clear all three for 2 land credits/);assert.match(h,/data-to="dd-h">Open the desk/);
  assert.match(h,/Coming up/,'and what comes next');assert.match(h,/Hide this card/);
  n=settled({inbox:[],issueClock:Date.now(),freq:30,dd:{...desk,p:[1,1,1],w:1}});ctx.S.nation=n;h=X.tutCard(n);
  assert.match(h,/The next edict/);assert.match(h,/data-live="next"/,'its countdown ticks with the edicts page’s');
  assert.match(h,/Today’s desk is clear/);assert.match(h,/data-live="ddnext"/);
  ctx.ddOn=()=>{throw new Error('no desk');};h=X.tutCard(n);assert.match(h,/The next edict/,'a part that cannot be worked out is left out, the card stays');assert.doesNotMatch(h,/Today’s desk/);
  X.tutHide(true);assert.equal(X.tutCard(n),'','hidden (its Hide button, or Settings › Display): no card');
  X.tutHide(false);assert.notEqual(X.tutCard(n),'');
  assert.match(source,/id="set-tasks"><h3 class="sg-ch">Nation page<\/h3>\s*<label class="tog"><input type="checkbox" data-act="sg-tut"\$\{tutHid\(n\)\?'':' checked'\}>/,'Settings › Display has the switch');
  assert.match(source,/t\.dataset\.act!=='sg-tut'\|\|!S\.nation\)return;tutHide\(!t\.checked\)/,'and it is the card’s own key');
});

test('the all-done card lists what the tutorial gave, with a Hide of its own for one nation on this device, which Settings › Display undoes',()=>{
  const store={},desk={d:'2026-11-15',q:[['iss',3]],p:[1],c:[3],w:1};
  const {X,ctx}=card(store,{deskN:l=>(l||[]).length,syncInbox:n=>n,awayOn:()=>false,awayWhen:t=>String(t),awayAdd:(n,t,d)=>t+d,FREQ_DEF:30,fmtWait:ms=>Math.round(ms/6e4)+' min',
    ddOn:()=>true,ddDay:()=>'2026-11-15',ddLater:(a,b)=>!b||a>b,ddFresh:()=>desk,ddWeek:()=>true,ddNextAt:now=>now+36e5});
  ctx.tutPicks=()=>[];ctx.tutOthers=()=>'';ctx.tutPhase=()=>'next';
  ctx.UNLOCKS['t-founder']={k:'title',n:'the Founder',src:'tut'};ctx.UNLOCKS['t-bought']={k:'title',n:'the Purchased',src:'shop'};
  ctx.unlocksOf=()=>new Set(['t-founder','t-bought']);
  const n=settled({inbox:[],issueClock:Date.now(),freq:30,dd:desk});ctx.S.nation=n;
  let h=X.tutCard(n);
  assert.match(h,/Earned in the tutorial/);assert.match(h,/the Founder/);assert.doesNotMatch(h,/the Purchased/,'only what the tutorial gave');
  assert.match(h,/<button type="button" class="linkish small" data-act="tut-hon-x"[^>]*>Hide<\/button>/,'with a Hide button of its own');
  X.tutHonHide(true);assert.equal(X.tutHonHid(n),true);h=X.tutCard(n);
  assert.doesNotMatch(h,/Earned in the tutorial/,'hidden: the list goes');assert.match(h,/Every task done/,'and the rest of the card stays');assert.match(h,/Hide this card/);
  assert.equal(X.tutHid(n),false,'it is not the card’s own key');
  const other={...n,seed:'s2'};ctx.S.nation=other;assert.match(X.tutCard(other),/Earned in the tutorial/,'another nation on the same device still sees its own');
  ctx.S.nation=n;X.tutHonHide(false);assert.equal(X.tutHonHid(n),false);assert.match(X.tutCard(n),/Earned in the tutorial/,'shown again');
  assert.match(source,/<label class="tog sg-tuthon"><input type="checkbox" data-act="sg-tuthon"\$\{tutHonHid\(n\)\?'':' checked'\}>/,'Settings › Display has the switch, in the Nation page card');
  assert.match(source,/t\.dataset\.act!=='sg-tuthon'\|\|!S\.nation\)return;tutHonHide\(!t\.checked\)/,'and it is the list’s own key');
  assert.match(source,/if\(a==='tut-hon-x'\)\{tutHonHide\(true\);render\(\);/,'the Hide button hides it and redraws');
});

test('previously completed actions are recognised: a nation that did things before the task appeared sees them done',()=>{
  const {X,ctx}=card();ctx.DEVK='c';
  const n=settled({dec:9,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}],deals:[{id:'d'}],dsp:{s:1},dm:[{t:'x'}],capital:'Estport',ruler:'Ada'});ctx.S.nation=n;
  for(const [g,k] of [['future','trade'],['region','dsp'],['region','dm'],['own','city'],['own','ruler']])assert.ok(X.tutGroup(n,X.tutL(g)).st.find(x=>x.k===k).ok,k);
  assert.ok(!X.tutPicks(n,'next').some(x=>['trade','dsp','dm','city','ruler'].includes(x.k)),'and never offers them again');
});

test('a building going up shows its clock and what it makes, and something useful to do meanwhile',()=>{
  const now=Date.now(),{X,ctx}=card();const n=settled({claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:now-6e4,d:now+12e4}]}],ffb:{k:'farm',c:'c1',s:now-6e4,d:now+12e4}});ctx.S.nation=n;
  const h=X.tutCard(n);assert.match(h,/The Farm in Port Alder is going up/);assert.match(h,/first cart brings 12 food/);assert.match(h,/data-live="ffb" data-d="\d+"/);
  assert.match(h,/While you wait/,'a step from another group fills the wait');assert.match(h,/First letter from Willow Street|Another city|Next land credit/,'and what is coming');
});

test('hidden guidance stays hidden: the old lists’ choice carries over, and the new key is kept',()=>{
  const store={},{X}=card(store);const n=settled({tut:{v:26,ch:''}});
  store['statehood.steps0.v1']='s1';assert.equal(X.tutHid(n),false,'the charter hidden, Welcome still showing: guidance was on');
  for(const k of Object.keys(store))delete store[k];
  for(const k of ['statehood.steps0.v1','statehood.steps.v1','statehood.steps2.v1','statehood.steps4.v1'])store[k]='s1';
  assert.equal(X.tutHid(n),true,'every list hidden: the card starts hidden');assert.equal(X.tutCard(n),'');
  for(const k of Object.keys(store))delete store[k];
  store['statehood.steps.v1']='s1';store['statehood.steps2.v1']='s1';store['statehood.steps4.v1']='s1';
  assert.equal(X.tutHid(settled({tut:{v:26,ch:'c'}})),true,'charter done and the rest hidden: hidden');
  for(const k of Object.keys(store))delete store[k];
  store['statehood.tutcard.v1']=JSON.stringify({s:'s1',h:0});store['statehood.steps.v1']='s1';assert.equal(X.tutHid(n),false,'once decided under the new key, the old keys are not read again');
  X.tutHide(true);assert.equal(X.tutHid(n),false,'tutHide acts on the current nation (none here)');
});

test('the card is drawn from the real group code, so the probe and the page agree',()=>{
  assert.match(source,/TUTL:\{lists:TUT_LISTS,state:tutState,cur:tutCur,credits:tutCredits,pend:tutPend,card:n=>tutCard\(n\),phase:n=>tutPhase\(n\),picks:/);
  assert.match(source,/function pgGuided\(n\)\{return pgNew\(n\)&&!tutHid\(n\)&&!tutEstDone\(n\);\}/,'the banners come back once the main path is done, never held by cosmetics');
});

/* ── Bonus tasks ── */
test('Bonus tasks: fifteen corners of the game, each paying 1 land credit, 5 goods, 5 oil and 10 timber, with no letter and no bonus',()=>{
  const r=rewards(),B=G(r,'bonus');
  assert.deepEqual([...B.tasks.map(s=>s.k)],BONUS);assert.equal(B.c,'');assert.equal(B.bonus,null);assert.equal(B.opt,1);
  assert.deepEqual([...B.unl],['c-lantern','e-lantern','t-thorough','a-lamplight']);
  for(const s of B.tasks){assert.equal(s.lc,1,s.k);assert.deepEqual({...s.gift},{goods:5,oil:5,timber:10},s.k);assert.ok(!s.own,s.k);}
  assert.notEqual(B.tasks[0].gift,B.tasks[1].gift,'each task has a gift of its own, so nothing shared is changed by accident');
  for(const s of B.tasks)assert.ok(!s.lock||/settle|charter/i.test(s.lock.toString()),'no bonus task needs a sign-in, so a guest can finish them all: '+s.k);
});

test('each bonus task ticks itself off from the record and pays once, on any device',()=>{
  const r=rewards();let n=nation({loc:3});r.save(n);n=r.reload(n);
  const st={...n.stock},cr=r.ctx.credits(n);
  Object.assign(n,{tly:{'view:census':1,spy:1,ddr:1,pst:1,'mw:takings':1},disc:[{s:1,f:1,nm:'Mount Pell'}],cz:{a:{on:1}},nwr:2,ach:{'fs-ach':1,'soc-ws1':1},wnx:{u:[1],l:5}});
  const m=r.save(n);
  for(const k of ['bcen','bach','bwsl','bnam','bwnd','barm','bmus','bspy','bpst','bddr','bnws'])assert.ok(n.tut.lc.includes(k),k+' '+m.join(' | '));
  assert.ok(!n.tut.lc.includes('batl'),'the Atlas, not opened, waits');
  assert.ok(n.tut.lc.includes('exp'),'a discovery also means an expedition was sent, which pays its own step');
  assert.equal(r.ctx.credits(n),cr+11+4);assert.equal(n.stock.goods,st.goods+55);assert.equal(n.stock.oil,st.oil+55+10);assert.equal(n.stock.timber,st.timber+110);
  const st2={...n.stock};n=r.reload(n);assert.deepEqual(r.save(n),[]);assert.deepEqual(n.stock,st2,'never twice, on reload');
});

test('the wonder task counts a gift to any of the region’s wonders, and a vote is no gift (owner, 4 Dec 2026)',()=>{
  const r=rewards(),W=r.ctx.tutWndGave;
  assert.equal(W(null),false);assert.equal(W({}),false);
  assert.equal(W({dam:{r:1,p:{},ph:0,t:0}}),false,'an empty record');
  assert.equal(W({gws:{r:1,t:5,v:{1:{c:'arena',t:5}}}}),false,'a vote at the wonder page is not a gift');
  assert.equal(W({gwsx:{l:0}}),false,'nothing earned elsewhere');
  assert.ok(W({lth:{r:1,t:9}}),'the Great Lighthouse, as before');
  assert.ok(W({wnx:{l:2}})&&W({lthx:{l:0}}),'kept from another region, as before');
  assert.ok(W({dam:{r:1,p:{3:{food:40}},ph:2,t:9}}),'the Great Dam');
  assert.ok(W({dam:{r:1,p:{3:{food:40}},ph:2}}),'the Great Dam, without a time');
  assert.ok(W({hal:{r:1,p:{0:{iron:'12'}},ph:0,t:0}}),'the Hall of Edicts');
  assert.ok(W({damx:{l:0}})&&W({halx:{l:4}}),'the dam and the hall, kept from another region');
  assert.ok(W({gws:{r:1,t:5,v:{1:{c:'mint',t:5}},w:{mint:{s:1,p:{0:{goods:5}},ph:0,t:7}}}}),'a voted wonder');
  assert.ok(W({gwsx:{l:4}})&&W({gwsx:{l:0,k:{arena:3}}}),'a voted wonder, kept from another region');
  let n=nation({loc:3});r.save(n);n=r.reload(n);
  assert.ok(!((n.tut&&n.tut.lc)||[]).includes('bwnd'),'not before a gift');
  n.hal={r:1,p:{2:{timber:30}},ph:1,t:Date.now()};r.save(n);
  assert.ok(n.tut.lc.includes('bwnd'),'a gift to the Hall alone ticks the task off');
});

test('every bonus task done unlocks the Lantern charge and emblem, the Thorough and the Lamplight accent, and not one before',()=>{
  const r=rewards(),src=r.ctx.unlocks.find(u=>u.how('t-thorough'));assert.ok(src,'the bonus tasks have an unlock source of their own');
  assert.match(src.how('c-lantern'),/Bonus tasks/);assert.equal(src.how('t-founder'),null);
  const n=nation({tut:{v:28,b:1,b2:1,lc:BONUS.slice(0,-1)}});assert.deepEqual([...src.earned(n)],[],'fourteen of fifteen unlock nothing');
  n.tut.lc=BONUS.slice();assert.deepEqual([...src.earned(n)],['c-lantern','e-lantern','t-thorough','a-lamplight']);
  /* a nation that filled the group before Version 28 added three tasks to it keeps all four designs */
  const old=nation({tut:{v:27,b:1,b2:1,lc:BONUS.filter(k=>!V28_N.includes(k))}});
  assert.deepEqual([...src.earned(old)],['c-lantern','e-lantern','t-thorough','a-lamplight'],'the twelve that were the whole group still pay');
  for(const id of ['c-lantern','e-lantern','t-thorough','a-lamplight'])assert.equal(r.ctx.UNLOCKS[id].src,'tut',id);
  assert.deepEqual([...src.earned({...n,npc:1})],[],'computer nations earn none');
  /* the art and the blazon exist for the new charge */
  assert.match(source,/case 'lantern':return S\(/);assert.match(source,/lantern:'a lantern'/);assert.match(source,/'e-lantern':'lantern'/);
  assert.match(source,/:root\[data-accent="lamplight"\]\{--accent:#ad420f/);assert.match(source,/\.cz-asw\[data-a="lamplight"\]/);
});

test('the card offers a bonus task once the main path is done, and only one the nation can do now',()=>{
  const {X,ctx}=card();ctx.DEVK='c';
  const done=['city2','trade','exp','stamp','dsp','rch','dm','games','city','ruler','portrait','culture','flag','cust'];
  const n=settled({dec:3,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}],tut:{b:1,b2:1,v:26,lc:['settle','land','build','issue','charter',...done]}});ctx.S.nation=n;
  const ks=X.tutPicks(n,'next').map(x=>x.k);
  assert.ok(ks.length&&ks.every(k=>BONUS.includes(k)),'bonus tasks come next: '+ks);
  assert.ok(!ks.includes('bnam'),'not naming a discovery before there is one to name');
  assert.ok(!ks.includes('bwsl'),'nor a Willow Street letter before the first has come');
  const h=X.tutCard(n);assert.match(h,/Bonus tasks · 0 of 15/,'and the group has its own button');
  const est=settled();ctx.S.nation=est;assert.ok(!X.tutPicks(est,'est').some(x=>BONUS.includes(x.k)),'never before the main path is done');
});

test('a page visit or a pending tally shows a bonus task done but never makes a save of its own (achievements wait for the next decision)',()=>{
  assert.match(source,/let p;TUT\.noPend=true;try\{p=tutPend\(n\);\}finally\{TUT\.noPend=false;\}/,'the background check that saves for the tutorial ignores what still waits');
  assert.match(source,/const tutViewed=\(n,v\)=>\{try\{if\(tallyOf\(n,'view:'\+v\)>0\)return true;\}catch\(e\)\{\}try\{return !TUT\.noPend&&FS_PEND\.has\(v\);/);
  assert.match(source,/const tutTly=\(n,k\)=>\{try\{if\(tallyOf\(n,k\)>0\)return true;\}catch\(e\)\{\}try\{return !TUT\.noPend&&\(ACH_PEND\.get\(k\)\|\|0\)>0;/);
});

/* ── Version 27: designs all through the tutorial, and the card's new pieces ── */
const keysOf=(r,k,f)=>r.ctx.lists.find(L=>L.k===k).tasks.filter(s=>!s.own&&(!f||f(s))).map(s=>s.k);
test('designs: a group’s bonus brings its own, Make it your own and the Bonus tasks theirs once every task is paid, each ledger section one, and every ten tasks one',()=>{
  const r=rewards(),[grp,unl,sec,mile]=r.ctx.unlocks,base=nation({loc:3});
  assert.deepEqual([...unl.earned(base)],[]);assert.deepEqual([...sec.earned(base)],[]);assert.deepEqual([...mile.earned(base)],[]);
  const own=keysOf(r,'own');let n=nation({loc:3,tut:{lc:own.slice(0,-1)}});assert.deepEqual([...unl.earned(n)],[],'five of six: nothing yet');
  n=nation({loc:3,tut:{lc:own}});assert.deepEqual([...unl.earned(n)],['p-ermine'],'all six: the Ermine pattern');
  n=nation({loc:3,tut:{lc:keysOf(r,'bonus')}});assert.deepEqual([...unl.earned(n)],['c-lantern','e-lantern','t-thorough','a-lamplight'],'the Bonus tasks keep their four');
  const b=keysOf(r,'ambitions',s=>s.sec==='b');n=nation({loc:3,tut:{lc:b}});assert.deepEqual([...sec.earned(n)],['lp-blueprint'],'Building filled: the Blueprint letter paper');
  n=nation({loc:3,tut:{lc:b.slice(1)}});assert.deepEqual([...sec.earned(n)],[]);
  const all=r.ctx.lists.flatMap(L=>L.tasks).filter(s=>!s.own).map(s=>s.k);assert.ok(all.length>=50,'enough tasks for every milestone: '+all.length);
  assert.deepEqual([...mile.earned(nation({loc:3,tut:{lc:all.slice(0,9)}}))],[]);
  assert.deepEqual([...mile.earned(nation({loc:3,tut:{lc:all.slice(0,10)}}))],['pi-irongall']);
  assert.deepEqual([...mile.earned(nation({loc:3,tut:{lc:all.slice(0,50)}}))],['pi-irongall','ls-copper','pt-primrose','lp-ledger','a-inkwell']);
  assert.deepEqual([...grp.earned(nation({loc:3,tut:{ch:'f'}}))],['t-steward','c-signpost','e-signpost']);
  assert.deepEqual([...grp.earned(nation({loc:3,tut:{ch:'m'}}))],['t-renowned','ps-temple','a-porphyry']);
  for(const s of [grp,unl,sec,mile])for(const id of ['f-charter','p-ermine','lp-blueprint','pi-irongall']){const h=s.how(id);if(h)assert.match(h,/tutorial on your Nation page/);}
  for(const id of ['f-charter','c-signpost','e-signpost','ps-temple','a-porphyry','p-ermine','lp-blueprint','pt-chart','ls-violet','pi-envoy','t-illustrious','pi-irongall','ls-copper','pt-primrose','lp-ledger','a-inkwell'])
    assert.equal(r.ctx.UNLOCKS[id]&&r.ctx.UNLOCKS[id].src,'tut',id);
});

test('a nation that had got that far before Version 27 is told once which designs are already its own',()=>{
  const r=rewards(),b=keysOf(r,'ambitions',s=>s.sec==='b');
  let n=r.reload({name:'Oldland',seed:'old',glk:1,loc:3,stock:{food:60,timber:45,iron:25,oil:10,goods:40},tut:{v:26,b:1,b2:1,lc:['settle','land','build','issue','charter',...b],ch:'c'}});
  const m=r.save(n),note=m.find(x=>x.startsWith('The tutorial now gives designs'));
  assert.ok(note,m.join(' | '));assert.match(note,/the Charter frame for the flag/);assert.match(note,/the Blueprint letter paper/);
  assert.equal(n.tut.v,29);n=r.reload(n);assert.ok(!r.save(n).some(x=>/now gives designs/.test(x)),'once');
  const fresh=nation({loc:3});delete fresh.tut.v;assert.ok(!r.save(fresh).some(x=>/now gives designs/.test(x)),'a new nation is not told');
});

test('a group or ledger section filled is written to the record, so the tasks Version 28 added take no design back',()=>{
  const r=rewards(),[,unl,sec]=r.ctx.unlocks,b=keysOf(r,'ambitions',s=>s.sec==='b'),old=b.filter(k=>!V28_B.includes(k));
  /* a veteran who filled Building as it was, and every task of Make it your own: neither has the new tasks */
  let n=r.reload({name:'Oldland',seed:'old',glk:1,loc:3,stock:{food:60,timber:45,iron:25,oil:10,goods:40},
    tut:{v:27,b:1,b2:1,lc:['settle','land','build','issue','charter',...old,...keysOf(r,'own')],ch:'c'}});
  assert.deepEqual([...sec.earned(n)],['lp-blueprint'],'before the save, the tasks Version 28 added are left out of the reckoning');
  assert.deepEqual([...unl.earned(n)],['p-ermine']);
  r.save(n);
  assert.equal(n.tut.v,29);assert.equal(n.tut.u,'ob','Make the nation your own and the ledger’s Building');
  for(let i=0;i<3;i++){n=r.reload(n);r.save(n);
    assert.equal(n.tut.u,'ob','the record is kept through a reload');
    assert.deepEqual([...sec.earned(n)],['lp-blueprint'],'the Blueprint stays its own with the new tasks unpaid');
    assert.deepEqual([...unl.earned(n)],['p-ermine']);}
  /* and the new tasks still pay when they are done */
  n.bqs={a:1};const m=r.save(n);
  assert.ok(m.some(x=>/^Step done: Put a work in the construction queue\. \+6 land credits and 20 iron/.test(x)),m.join(' | '));
  /* a nation that had not filled Building earns the design only once every task, the new ones too, is paid */
  let late=r.reload(nation({loc:3,tut:{lc:[...old]}}));
  assert.deepEqual([...sec.earned(late)],[],'nothing yet: the Version 28 tasks count for a nation that starts now');
  late=r.reload(nation({loc:3,tut:{lc:[...b]}}));assert.deepEqual([...sec.earned(late)],['lp-blueprint']);
});

test('the card: bonus ribbons with their designs, rings on Other things to try, the whole tutorial’s progress, and Coming up without a second new city',()=>{
  const {X,ctx}=card();ctx.DEVK='c';const n=settled({dec:3,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}]});ctx.S.nation=n;
  const fut=X.tutBonusLine(n,X.tutL('future'));assert.match(fut,/class="tut-bn"/);assert.match(fut,/Any two done/);assert.match(fut,/Signpost/);
  assert.match(fut,/class="tut-ep"[^>]*><span class="tut-ep-n">Testoria<\/span> <i>the Steward<\/i>/,'the epithet as it reads after the nation’s name');
  assert.match(X.tutBonusLine(n,X.tutL('own')),/Ermine/);
  const oth=X.tutOthers(n,'next');assert.match(oth,/class="tut-ring"/);assert.match(oth,/aria-label="Your region · 0 of 5"/);assert.match(oth,/<span class="tut-ob-n">0\/5<\/span>/);
  assert.match(X.tutProg(n),/\d+ of \d+ tasks · \d+ of \d+ land credits from the tutorial/);
  ctx.MAXC=2;assert.match(X.tutComing(n),/ready to found now/);assert.doesNotMatch(X.tutComing(n,{noCity:true}),/ready to found now/,'not beside the step that founds it');
  assert.match(X.tutComing(n),/A design: Iron gall/,'the next design for tasks done');
});

test('the card: a group finished shows a ribbon once on each device, and a task paid since the last drawing is stamped done',()=>{
  const store={},{X,ctx}=card(store);ctx.DEVK='c';
  let n=settled({dec:3,claims:[{c:1}],cities:[{id:'c1',b:[{k:'farm',s:1,d:2}]}],tut:{b:1,b2:1,v:27,lc:['settle','land','build','issue','charter'],ch:'c'}});ctx.S.nation=n;
  assert.doesNotMatch(X.tutCard(n),/tut-fin"/,'the first drawing on a device shows nothing as new');
  n={...n,tut:{...n.tut,lc:[...n.tut.lc,'trade','exp'],ch:'cf'}};ctx.S.nation=n;
  const h=X.tutCard(n);assert.match(h,/class="tut-fin"/);assert.match(h,/Build your future: complete/);assert.match(h,/Signpost/);assert.match(h,/data-act="tut-fin-x" data-k="future"/);
  assert.match(h,/class="tut-dn-r tut-done-now" data-done="trade"/,'the task just paid, once more, stamped');assert.match(h,/tut-dn-st/);
  X.tutFinSeen(n,'future');assert.doesNotMatch(X.tutCard(n),/class="tut-fin"/,'Continue: gone');
});

test('Answer a newcomer’s question shows only to a nation 30 days old, and the notice that asks for an answer waits as long',()=>{
  const r=rewards(),A=G(r,'ambitions'),run=c=>vm.runInContext(c,r.ctx),day=864e5,now=Date.now();
  assert.equal(run('TUT_QA_AGE'),30*day);assert.equal(task(r,'qa').when,run('tutQaOn'));
  const keys=n=>[...run('tutTasks')(A,n).map(s=>s.k)],state=n=>[...run('tutState')(n,A).map(x=>x.k)];
  /* a newcomer: the task is not on its ledger, and an answer it gives in the chat pays nothing */
  let young=nation({loc:3,founded:now-29*day,tly:{qans:1}});
  assert.ok(!keys(young).includes('qa')&&!state(young).includes('qa'),'hidden at 29 days');
  assert.ok(keys(young).includes('jv'),'the rest of Diplomacy stays');
  r.save(young);assert.ok(!(young.tut.lc||[]).includes('qa'),'nothing paid while it is hidden');
  /* at 30 days it shows, and pays */
  const ruler=nation({loc:3,founded:now-30*day-60e3,tly:{qans:1}});
  assert.ok(keys(ruler).includes('qa')&&state(ruler).includes('qa'));
  const m=r.save(ruler);assert.ok(ruler.tut.lc.includes('qa'),m.join(' | '));
  /* a nation paid for it before this change keeps it on its ledger, whatever its age */
  const paid=r.reload(nation({loc:3,founded:now-2*day,tut:{lc:['qa']}}));assert.ok(keys(paid).includes('qa'));
  assert.ok(!keys(null).includes('qa'),'no nation, no task');
  assert.ok(source.includes('function qaNote(fresh){\n  if(OBS||!S.nation||!tutQaOn(S.nation)||RGC.open'),'the notice of a newcomer’s question goes only to a nation the task shows to');
});
