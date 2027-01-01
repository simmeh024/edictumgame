// Embassies (2026-11-28): a mission in another nation, raised Outpost → Foreign Office → Embassy in stages like the
// Research Lab's laboratory; goodwill each day up to a cap; a computer nation's war read ahead of its six-hourly
// rolls; gifts that count more; stationery and finery kept for good. The game's own code, evaluated piece by piece.
// Run with: node --test test/embassies.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const source=gameSource();
const cut=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert(a>0&&b>a,`the game still has ${from}`);return source.slice(a,b);};
const line=start=>{const a=source.indexOf(start);assert(a>0,`the game still has ${start}`);return source.slice(a,source.indexOf('\n',a)+1);};
const DAY=864e5,HOUR=36e5,NOW=Date.UTC(2026,10,28,9,0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),deq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);

/* the game's affinity and armyPower read a nation's own figures: a row of allNations ({id, n, npc}) is not one */
const row=x=>{if(x&&x.n&&x.npc)throw new Error('a row of allNations, not a nation');};
function load(over={}){
  const ctx={DAY,clamp,RES:['food','timber','iron','oil','goods'],num0:v=>Number(v)||0,GF_GW:3,GF_GW_TOP:15,GW_MAX:40,
    /* no research, unless a test gives some; Statecraft adds one mission at once at most */
    rsFxN:()=>new Proxy({},{get:()=>0}),RS_FX_CAP:{es:1},
    S:{mode:'local',nation:null},TY:{ready:true},cellOf:()=>1,MAP:{N:0},myId:()=>'me',sameAlliance:()=>false,tyPeace:()=>false,wrShielded:()=>false,
    npcCounter:()=>null,caPzOn:()=>null,canFeature:()=>true,affinity:x=>{row(x);return 20;},armyPower:x=>{row(x);return 1;},landName:()=>'a hex',placePhrase:()=>'nearby',dedupeConq:a=>a,npcPeaceWait:()=>DAY,
    gwOf:(n,id)=>Math.round(clamp(((n&&n.gw)||{})[id]||0,-40,40)),warWith:()=>({}),findNation:id=>({id,n:{name:id},npc:id.startsWith('npc-')}),
    territory:()=>ctx.T,geoProfile:()=>({nb:ctx.NB.map(id=>({id,e:1}))}),NB:['npc-vellmark'],
    T:{byId:{me:0,'npc-vellmark':1},occ:[],owner:[],orig:[],list:[{id:'me'},{id:'npc-vellmark'}]},
    NPC_NATIONS:[{id:'npc-vellmark',name:'Vellmark'}],...over};
  vm.createContext(ctx);
  vm.runInContext([line('function hash('),line('function rng('),
    cut('const NPC_HAWK=','/* ───────── land spent automatically'),
    cut('/* ── em: the rules ── */','/* ── em: the page ── */')
  ].join('\n')+'\nthis.EM_LV=EM_LV;this.EM_SEATS=EM_SEATS;this.EM_MAX=EM_MAX;this.EM_UNL=EM_UNL;this.WAR_SLOT=WAR_SLOT;',ctx);
  return ctx;
}
const G=load();

test('three levels: an Outpost in 3 stages, a Foreign Office in 4, a dear Embassy in 5',()=>{
  deq(G.EM_LV.slice(1).map(V=>[V.n,V.st.length]),[['Outpost',3],['Foreign Office',4],['Embassy',5]]);
  const t=[1,2,3].map(L=>G.emTotals(L)),sum=x=>Object.values(x.m).reduce((a,b)=>a+b,0);
  deq(t.map(x=>x.h),[10,30,60],'hours of works in all');
  deq(t.map(sum),[140,450,1310],'materials in all');
  assert(sum(t[2])>2.5*sum(t[1])&&sum(t[1])>2.5*sum(t[0]),'each level much dearer than the last');
  assert(t[2].m.oil>t[1].m.oil&&t[2].m.iron>t[1].m.iron,'the Embassy wants oil and iron too');
});

test('each level gives more: goodwill, its ceiling, warning time, a keener eye, gifts',()=>{
  const V=G.EM_LV.slice(1);
  for(const k of ['gw','cap','warn','gift'])assert(V[0][k]<=V[1][k]&&V[1][k]<=V[2][k],k+' grows');
  deq(V.map(v=>v.warn*6),[6,12,24],'hours of warning');
  assert(V[0].cool<V[1].cool&&V[1].cool<V[2].cool,'a cooling is seen sooner');
  deq(V.map(v=>v.mob),[0,0.25,0.1],'the army watched from the Foreign Office, more keenly at the Embassy');
});

test('the places grow with the people',()=>{
  deq([0.5,4.9,5,15,29,30,50,69.9,70,200].map(p=>G.emSeatsFor(p)),[1,1,2,4,6,7,11,14,15,15]);
  deq([0.5,5,49,50,69.9,70].map(p=>G.emNextSeat(p)),[5,10,50,55,70,0]);
  /* nobody has fewer than before 23 December 2026: 1, 2, 3, 4 and 5 places at 0, 5, 15, 30 and 50 million */
  [0,5,15,30,50].forEach((p,i)=>assert(G.emSeatsFor(p)>=i+1,`${p} million`));
});

test('each mission costs a tenth more in materials than the one opened before it, and takes the same hours',()=>{
  const n={ems:{late:{l:0,s:0,o:NOW},first:{l:3,s:0,o:NOW-9*DAY},second:{l:1,s:0,o:NOW-5*DAY}}};
  deq(G.emIds(n),['first','second','late'],'in the order they were opened, whatever the record’s own order');
  deq(['first','second','late','new'].map(id=>G.emOrd(n,id)),[0,1,2,3],'one not opened yet comes after them all');
  for(let k=0;k<G.EM_MAX;k++)assert(Math.abs(G.emMul(k)-1.1**k)<1e-9);
  assert.equal(G.emMul(99),G.emMul(G.EM_MAX-1),'never dearer than the fifteenth');
  const m={l:0,s:0},at=k=>G.emStage(m,k);
  deq([0,1,2,5,14].map(k=>at(k).m),[{goods:20,food:15},{goods:22,food:17},{goods:24,food:18},{goods:32,food:24},{goods:76,food:57}]);
  assert.equal(at(14).h,at(0).h);deq(G.emStage(m).m,at(0).m,'without a place, the first one’s price');
  const sum=x=>Object.values(x.m).reduce((a,b)=>a+b,0);
  for(const L of [1,2,3])for(const k of [1,7,14])assert(Math.abs(sum(G.emTotals(L,k))/sum(G.emTotals(L))-1.1**k)<0.02*1.1**k,`level ${L}, mission ${k+1}`);
  /* the first one closes: those after it move up */
  const c={ems:{...n.ems}};delete c.ems.first;deq(['second','late'].map(id=>G.emOrd(c,id)),[0,1]);
});

test('fifteen missions have fifteen different ambassadors, and nobody’s changes when another mission opens',()=>{
  const n={name:'Selenia',seed:'s1',ems:{}},was={};
  for(let i=0;i<G.EM_MAX;i++){const id='host-'+i,nm=G.emEnvoy(n,id);n.ems[id]={l:0,s:0,o:i+1};assert.equal(G.emEnvoy(n,id),nm,'the one announced on opening');was[id]=nm;}
  assert.equal(new Set(Object.values(was)).size,G.EM_MAX);for(const id in was)assert.equal(G.emEnvoy(n,id),was[id]);
});

test('a stage paid in full without a last delivery (its price fell) can begin; one still short cannot',()=>{
  const g={goods:22,food:17},n={ems:{a:{l:1,s:0,o:1},b:{l:0,s:0,o:2,g}}};
  const H=load({warWith:()=>({}),findNation:id=>({id,n:{name:id},npc:true})});
  assert.equal(H.emPaid({ems:{...n.ems,b:{...n.ems.b,g:{goods:21,food:17}}}},'b'),null,'one goods short');
  assert.equal(H.emPaid(n,'b').h,2);assert.equal(H.emPaid({ems:{b:{...n.ems.b,g:{goods:20,food:15}}}},'b').h,2,'the first closed: the price fell to what was given');
  assert.equal(H.emPaid({ems:{b:{...n.ems.b,u:NOW}}},'b'),null,'its works run already');assert.equal(H.emPaid(n,'a'),null,'nothing given, nothing begun');
  assert.equal(load({warWith:()=>({war:1})}).emPaid(n,'b'),null,'not in a war');
});

test('stages, then levels: each stage needs its materials and its hours, and the last stage opens the level',()=>{
  const m={l:0,s:0,o:NOW};let t=NOW;const seen=[];
  for(let i=0;i<12;i++){
    const B=G.emStage(m);assert(B,'a stage to build');
    assert.equal(G.emAdvance(m,t),null,'nothing finishes before the works begin');
    m.g={...B.m};deq({...G.emNeed(B.m,m.g)},{},'everything delivered');
    m.u=t+B.h*HOUR;m.us=t;
    assert.equal(G.emAdvance(m,t+B.h*HOUR-1),null,'not a minute early');
    t+=B.h*HOUR;const a=G.emAdvance(m,t);seen.push(a.level);
    assert.equal(m.g,undefined,'the next stage starts empty');
  }
  deq(seen,[0,0,1,0,0,0,2,0,0,0,0,3]);
  assert.equal(m.l,3);assert.equal(G.emStage(m),null,'nothing more after the Embassy');
  assert.equal(t-NOW,100*HOUR,'100 hours of works from the first stone to the credentials');
});

test('goodwill each whole day, up to the level’s ceiling, never lowering what is there',()=>{
  const m={};
  assert.equal(G.emDrift(m,0,1,false,NOW),0,'the first save starts the count');
  assert.equal(m.dt,NOW);
  assert.equal(G.emDrift(m,0,1,false,NOW+DAY-1),0,'not before a whole day');
  assert.equal(G.emDrift(m,0,1,false,NOW+3*DAY+5),3,'three days at an Outpost: +3');
  assert.equal(m.dt,NOW+3*DAY,'the part day carries over');
  assert.equal(G.emDrift(m,6,1,false,NOW+13*DAY),2,'up to +8 at an Outpost');
  assert.equal(G.emDrift(m,12,1,false,NOW+20*DAY),0,'goodwill above the ceiling is left as it is');
  const e={dt:NOW};assert.equal(G.emDrift(e,0,3,true,NOW+2*DAY),8,'an Embassy with a mission in return: 4 a day');
  assert.equal(G.emDrift({dt:NOW},20,3,false,NOW+5*DAY),4,'to +24 at an Embassy');
});

test('gifts count more at a Foreign Office and an Embassy, up to a higher ceiling',()=>{
  const base=v=>v>=15?v:Math.min(15,v+3);
  assert.equal(G.emGiftGw(base(0),0,1),3,'an Outpost changes nothing');
  assert.equal(G.emGiftGw(base(0),0,2),4);assert.equal(G.emGiftGw(base(16),16,2),18,'past the usual 15');assert.equal(G.emGiftGw(base(19),19,2),19,'never lower');
  assert.equal(G.emGiftGw(base(0),0,3),5);assert.equal(G.emGiftGw(base(18),18,3),21);
  assert.equal(G.emGiftGw(25,19,3),25,'a better answer (a cultural union) is kept');
});

test('a computer nation’s war is seen ahead, and comes when the embassy said it would',()=>{
  const W=G.WAR_SLOT;let hits=0,quiet=0;
  for(let i=0;i<60;i++){
    const H=load(),now=NOW+i*7919e3,cur=Math.floor(now/W),x=H.NPC_NATIONS[0];
    const n={seed:'s'+i,founded:NOW-30*DAY,gw:{'npc-vellmark':-40},wck:cur,wars:{},peace:{},log:[],conq:[]};
    const f=H.emWarCast(n,x,4,now,H.emWarCtx(n));
    assert(f&&f.border&&f.p>0,'a hawk on the border with a grudge');
    if(f.hit){hits++;
      assert(f.hit.ts>now&&f.hit.ts<=now+4*W,'within 24 hours');
      const before=JSON.parse(JSON.stringify(n));H.npcWarTick(before,f.hit.ts-1);assert(!before.wars['npc-vellmark'],'not a moment before');
      H.npcWarTick(n,f.hit.ts);assert.equal(n.wars['npc-vellmark']&&n.wars['npc-vellmark'].t,f.hit.ts,'declared at the slot forecast');
      const g=H.emWarCast(before,{id:'npc-vellmark',n:x,npc:true},4,now,H.emWarCtx(before));assert.equal(g&&g.hit&&g.hit.ts,f.hit.ts,'the same from a row of allNations (the page passes those)');
    }else{quiet++;
      for(let t=now;t<=now+4*W;t+=W/2)H.npcWarTick(n,t);
      assert(!n.wars['npc-vellmark'],'no war when none was forecast');
    }
  }
  assert(hits>3&&quiet>3,`both cases seen (${hits} wars, ${quiet} quiet)`);
});

test('nothing is forecast where no war can come: a pact, an ally, no border, goodwill',()=>{
  const now=NOW,n={seed:'calm',founded:NOW-30*DAY,gw:{'npc-vellmark':-40},wck:Math.floor(now/G.WAR_SLOT)};
  assert.equal(load({tyPeace:()=>true}).emWarCast(n,{id:'npc-vellmark'},4,now,{mi:0,borders:new Set(['npc-vellmark']),holds:new Set()}).calm,true,'a non-aggression pact');
  assert.equal(load({sameAlliance:()=>true}).emWarCast(n,{id:'npc-vellmark'},4,now,{mi:0,borders:new Set(['npc-vellmark']),holds:new Set()}).calm,true,'allies');
  const H=load({NB:[]}),f=H.emWarCast(n,{id:'npc-vellmark'},4,now,H.emWarCtx(n));assert(!f.border&&!f.hit&&f.p===0,'no border, no war');
  const g=load({affinity:()=>50}),k={...n,gw:{'npc-vellmark':0}},h=g.emWarCast(k,{id:'npc-vellmark'},4,now,g.emWarCtx(k));
  assert(!h.hit&&h.p===0,'goodwill above −5, values close enough and no land held: no grudge');
});

test('what a level unlocks stays: the highest level reached, and three Embassies at once',()=>{
  assert.equal(G.emHi({ems:{a:{l:1},b:{l:2}}}),2);assert.equal(G.emHi({emh:3,ems:{a:{l:1}}}),3,'kept after the Embassy closed');
  assert.equal(G.emCorps({ems:{a:{l:3},b:{l:3},c:{l:2}}}),2);assert.equal(G.emCorps({em3:3}),3);
  const U=G.EM_UNL,pre={paper:'lp-',seal:'ls-',sign:'lg-',postmark:'lm-',card:'cd-',title:'t-',stamp:'s-'};
  assert.equal(new Set(U.map(u=>u[0])).size,U.length,'every id once');
  for(const [id,k] of U)assert(id.startsWith(pre[k]),`${id} is a ${k}`);
  for(const L of [1,2,3]){const ks=U.filter(u=>u[3]===L).map(u=>u[1]);assert(ks.includes('paper')&&ks.includes('seal'),`level ${L} has a letter paper and a seal`);}
  assert.equal(U.filter(u=>u[3]===3).length,6,'the Embassy unlocks the most');
});

test('the page is wired in: a tab after Treaties, its pane, the probe, and the war roll shared with the forecast',()=>{
  assert.match(source,/DP_TABS\.splice\(DP_TABS\.findIndex\(t=>t\[0\]==='treaties'\)\+1,0,\['embassies','Embassies'\]\)/);
  assert.match(source,/\.dp\[data-tab="embassies"\]>#dp-p-embassies\{display:block\}/);
  assert.match(source,/EMX:\(\)=>emProbe\(\)/);
  assert.match(cut('function npcWarTick(','/* ───────── land spent automatically'),/const p=npcWarP\(n,x,ts,borders,holds\);\n\s*if\(p>0&&roll<p\)\{/);
});

test('loading keeps the embassy fields, cleaned, so the save keeps them in the shared half where the host reads them',()=>{
  const n={};
  G.emNorm(n,{ems:{host:{l:1,s:2,o:5,dt:9,ap:0.5,apt:7,g:{goods:3,gold:4,food:-1},junk:1},'npc-vellmark':{l:9,s:-2,o:1},bad:'x','':{l:1}},emh:2,em3:9,emx:{a:7,b:'x'}});
  deq(n,{ems:{host:{l:1,s:2,o:5,dt:9,apt:7,ap:0.5,g:{goods:3}},'npc-vellmark':{l:3,s:0,o:1}},emh:2,em3:9,emx:{a:7}});
  /* fifteen missions are all kept (until 23 December 2026 loading kept twelve) */
  const many={};G.emNorm(many,{ems:Object.fromEntries(Array.from({length:18},(_,i)=>['h'+i,{l:1,s:0,o:i+1}])),em3:99});
  assert.equal(Object.keys(many.ems).length,15);assert.equal(many.em3,15);
  const e={};G.emNorm(e,{ems:'x',emh:0,emx:[]});deq(e,{});
  /* every field the section writes on the record is one loading reads: one it never reads goes to the private half */
  const norm=cut('function emNorm(','\n}\n'),sec=cut('/* ── em: the rules ── */',"DP_TABS.splice(DP_TABS.findIndex(t=>t[0]==='treaties')+1");
  const keys=new Set([...sec.matchAll(/\bn\.(em\w*)=/g)].map(m=>m[1]));
  deq([...keys].sort(),['em3','emh','emq','ems','emx']);
  for(const k of keys)assert.match(norm,new RegExp('d\\.'+k+'\\b'),k);
  assert.match(source,/\nNORM_HOOKS\.push\(emNorm\);\n/);
});

test('Statecraft (22 December 2026): shorter and cheaper building, one more mission at once, goodwill a little higher, warnings earlier',()=>{
  const F={eh:0.28,ec:0.22,es:1,gw:5,ew:9},R=load({rsFxN:()=>new Proxy(F,{get:(o,k)=>o[k]||0})}),n={id:'me'};
  assert.equal(R.emSeatsFor(1,n),G.emSeatsFor(1)+1);assert.equal(G.emSeatsFor(1,n),G.emSeatsFor(1),'without the research, as before');
  assert.equal(R.emSeatsFor(65,n),15,'the last place sooner');assert.equal(R.emNextSeat(65,n),0);assert.equal(R.emSeatsFor(200,n),15,'never a sixteenth');
  /* a warning is counted in the war roll's six-hour slots: nine hours are one and a half of them */
  const cap=(c,L)=>vm.runInContext(`emCapOf(${L})`,c),warn=(c,L)=>vm.runInContext(`emWarnOf(${L})`,c);
  for(const L of [1,2,3]){assert.equal(cap(R,L),cap(G,L)+5);assert.equal(warn(R,L),warn(G,L)+1.5);}
  deq(G.emStageCut({goods:10,food:1},10),{m:{goods:10,food:1},h:10});deq(R.emStageCut({goods:10,food:1},10),{m:{goods:8,food:1},h:7.2},'never below one of anything');
  deq(R.emStageCut({goods:100},10,2),{m:{goods:94},h:7.2},'on top of what the third mission costs');
});

/* ── the days of goodwill, save by save (26 December 2026) ── */
/* the game's own hook that counts them (COMMIT_HOOKS, "the day's goodwill"), on a page that has read this much of the region */
function saver(over={}){
  const world={host:{name:'Host'}},ctx=load({S:{mode:'world',nation:null},OBS:null,console,COMMIT_HOOKS:[],worldHeardAt:0,regionHeardAt:0,mapPeerAhead:0,
    findNation:id=>id.startsWith('npc-')?{id,n:{name:id},npc:true}:world[id]?{id,n:world[id]}:undefined,...over});
  vm.runInContext(cut('/* every save, after the goodwill reasons are noted','alGwWhy=(f=>'),ctx);
  const hook=ctx.COMMIT_HOOKS[0],whole={worldHeardAt:1,regionHeardAt:1};
  return {ctx,world,save:(n,now,read)=>{Object.assign(ctx,read==='in'?whole:{worldHeardAt:0,regionHeardAt:0},read&&read!=='in'?read:{});
    const w={...world};if(!ctx.worldHeardAt)for(const k in world)delete world[k];
    const o=JSON.parse(JSON.stringify(n));try{hook(o,n,now);}finally{Object.assign(world,w);}return o;}};
}
const keeps=(id,m)=>({name:'Selenia',seed:'s',gw:{},ems:{[id]:{l:1,s:0,o:NOW-9*DAY,...m}}});

test('a save made before the region is read leaves a mission’s days running: a visit a day earns its goodwill',()=>{
  const G2=saver();let n=keeps('host',{dt:NOW});
  /* a visit every 23 hours: the first save comes before the region, the next with it */
  for(let i=1;i<=6;i++){const t=NOW+i*23*HOUR;n=G2.save(n,t);assert.equal(typeof n.ems.host.dt,'number','the count goes on');n=G2.save(n,t+5e3,'in');}
  assert.equal(n.gw.host,5,'5 whole days in 138 hours at an Outpost');assert.equal(n.ems.host.dt,NOW+5*DAY,'and the part day carries over');
  assert.equal(n.gwl.length,5);assert.match(n.gwl[0].w,/^Your outpost in Host$/);
});

test('without a connection the count waits too, and nothing is paid twice',()=>{
  const G2=saver({S:{mode:'local',nation:null}});let n=keeps('host',{dt:NOW});
  for(let i=1;i<=4;i++)n=G2.save(n,NOW+i*12*HOUR);
  assert.equal(n.ems.host.dt,NOW);assert.equal(n.gw.host,undefined,'nothing is paid for a host the page cannot see');
  G2.ctx.S.mode='world';n=G2.save(n,NOW+2*DAY+HOUR,'in');assert.equal(n.gw.host,2);n=G2.save(n,NOW+2*DAY+2*HOUR,'in');assert.equal(n.gw.host,2);
});

test('the count stops for a host that has really left, a war and an expulsion, and starts anew after them',()=>{
  const G2=saver();
  const gone=G2.save(keeps('away',{dt:NOW}),NOW+HOUR,'in');assert.equal(gone.ems.away.dt,undefined,'not among the region’s nations, read from the server');
  for(const [read,why] of [[{worldHeardAt:1},'only this browser’s own copy of the region, which can lack some'],[{worldHeardAt:1,regionHeardAt:1,mapPeerAhead:1},'a nation left out until this page has the newer map']])
    assert.equal(G2.save(keeps('away',{dt:NOW}),NOW+HOUR,read).ems.away.dt,NOW,why);
  G2.world.host.emx={me:NOW};assert.equal(G2.save(keeps('host',{dt:NOW}),NOW+HOUR,'in').ems.host.dt,undefined,'expelled');delete G2.world.host.emx;
  G2.ctx.warWith=()=>({war:{t:1}});assert.equal(G2.save(keeps('host',{dt:NOW}),NOW+HOUR,'in').ems.host.dt,undefined,'at war');G2.ctx.warWith=()=>({});
  const back=G2.save(keeps('host',{}),NOW+5*DAY,'in');assert.equal(back.ems.host.dt,NOW+5*DAY);assert.equal(back.gw.host,undefined,'the days without it are not paid');
  const npc=G2.save(keeps('npc-vellmark',{dt:NOW}),NOW+DAY);assert.equal(npc.gw['npc-vellmark'],1,'a computer nation is always there');
});
