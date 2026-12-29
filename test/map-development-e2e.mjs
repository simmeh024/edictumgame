// Real UI and private/shared saves on desktop and phone. All fixture writes target local emulators.
import {BASE,OUT,PROJECT,FS_HOST,check,finish,until,player,open,nav,text,localNation,nationDoc,restGet,establish,found,clearEmulators,errors, fieldsText } from './lib.mjs';
if(!PROJECT.startsWith('demo-'))throw Error('This suite requires a demo emulator project');
await clearEmulators();
const settle=p=>p.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
const A=await player('map development desktop'),uid=await open(A);
await A.waitForSelector('#d-name');await A.fill('#d-name','Coastland');
/* the spot is chosen on the region's map, so only once the other nations' land is in (landWait): founded before
   that, the capital waits to go up until it is */
if(!await until(()=>A.evaluate(()=>G.LAND().landWait()===''),20000))throw Error('The region did not load');
const coast=await A.evaluate(()=>{
 const T=G.territory(),M=G.MAP,D=G.MD;
 for(let c=0;c<M.N;c++){
  if(M.T[c]<2||T.owner[c]>=0||M.coast[c]!==0||D.pickProblem(c,T))continue;
  const land=D.ringCells(c,3).filter(([v])=>M.T[v]>=2&&T.owner[v]<0);if(land.length<20)continue;
  const shores=[...D.mpSeaReach(c)].filter(([b,path])=>path.length===5&&M.comp[b]!==M.comp[c]&&T.owner[b]===-1&&!D.ringCells(b,2).some(([v])=>T.isCap[v]));if(!shores.length)continue;
  const preview=G.territory({id:'draft',loc:G.locOf(c),n:{...G.S.draft,name:'Preview',founded:Date.now(),claims:[],cities:[]},pop:5});
  for(const [b] of shores)if(preview.owner[b]===-1){
    G.S.draft.loc=G.locOf(c);G.render();return {cap:c,island:b};
  }
 }return null;
});
if(!coast)throw Error('No suitable free coastal fixture found');
await A.click('#found-btn');await A.waitForSelector('.layout');await establish(A);
const saved=async(p=A)=>{if(!await until(async()=>{const n=await localNation(p);return n?._rev>0&&!n._dirty;},15000))throw Error('Save did not settle: '+JSON.stringify(errors));};
await saved();
async function patchDoc(doc,change){
 const raw=await restGet(doc);if(raw.status!==200)throw Error('Missing fixture '+doc);
 const fields=raw.body.fields,record=JSON.parse(fieldsText(fields));change(record);fields.j={stringValue:JSON.stringify(record)};
 if(doc.startsWith('nations/')){fields.pop={doubleValue:record.pop};fields.rev={integerValue:String(Number(fields.rev.integerValue)+1)};fields.t={integerValue:String(Date.now())};}
 const r=await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${doc}`,{method:'PATCH',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields})});
 if(!r.ok)throw Error('Could not seed emulator fixture '+r.status);
}
await A.goto('about:blank');
await patchDoc('nationx/'+uid,n=>{n.lcb=30;n.freq=1440;});
await patchDoc('nations/'+uid,n=>{
 const now=Date.now();n.pop=2.5;n.popAt=now;n.updatedAt=now;
 n.cities[0].b=['farm','harbour','rail'].map(k=>({k,s:now-2*864e5,d:now-864e5,a:1}));n.stock={food:250,timber:250,iron:250,oil:250,goods:250};n.stockAt=now;
 n.policies={...n.policies,forestProtection:1,fossilPhaseOut:1,industrialStrategy:1};
});
await open(A);await A.waitForSelector('.layout');await until(async()=>(await localNation(A)).pop<3);
const cityFacts=p=>p.evaluate(()=>{const T=G.territory(),CS=G.MD.cityState(T),ct=CS.all.find(c=>c.fid===G.myId()&&c.cap);return {radius:ct.radius,worked:ct.dist.length,pop:G.MD.cpPop(ct,T),calc:ct.population,food:CS.agg[T.byId[G.myId()]].add.food,owned:[...ct.dist],unique:new Set(CS.all.flatMap(c=>c.dist)).size,total:CS.all.reduce((s,c)=>s+c.dist.length,0)};});
const small=await cityFacts(A);
check('small existing cities retain their two-hex production reach',small.radius===2&&small.worked>0,JSON.stringify(small));
check('population allocation agrees with the actual city population display',Math.abs(small.pop-small.calc)<1e-3); // Cached catchments refresh per 1,000 national residents.
await A.goto('about:blank');await patchDoc('nations/'+uid,n=>{n.pop=30;n.popAt=Date.now();n.updatedAt=Date.now();});
await open(A);await A.waitForSelector('.layout');await until(async()=>(await localNation(A)).pop>29);
const large=await cityFacts(A);
check('growing the city expands its real production catchment to three hexes',large.radius===3&&large.worked>small.worked,JSON.stringify({small:small.worked,large:large.worked}));
check('production buildings really use the newly worked land',large.food>small.food);
check('overlapping production districts never double-count a hex',large.unique===large.total);
await A.evaluate(()=>{G.commit(G.clone(G.S.nation));G.render();});await saved();await nav(A,'cities');
await A.evaluate(()=>{G.S.cxv='city';G.S.cxTab='more';G.S.cityOpen=null;G.S.cxBp=null;G.render();});
check('city cards explain their population-based production reach',/3-hex reach/.test(await text(A,'.mp-influence')));
await nav(A,'map');
check('map tools expose expansion, transport and optional visual layers (with the Flags switch of Flag Studio round five and, off by default, the Air routes of 29 December 2026)',await A.locator('.mp-map-toolbar').count()===1&&await A.locator('[data-mp-opt]').count()===6&&await A.locator('[data-mp-opt="flags"]').count()===1&&await A.locator('[data-mp-opt="air"]:not(:checked)').count()===1);
check('a finished harbour adds the Harbour reach layer, off by default',await A.locator('[data-mp-opt="reach"]:not(:checked)').count()===1);
/* the view is read after the map has drawn: drawing keeps it inside the map (clampView), which moves a view centred near
   the top or bottom edge, and a click placed by the view before that landed elsewhere whenever the draw came first */
const clickCell=async(p,c)=>{
 /* the news pins off: a hex next to the capital can lie under its pin ("A new nation is born"), and the pin, not the hex,
    took the click (27 Nov 2026, once the map drew where it was moved) */
 await p.evaluate(c=>{try{localStorage.setItem('statehood.mapopt.news','false');}catch(e){}G.MD.centerMain(c,5);G.render();},c);const cv=p.locator('canvas[data-map="main"]');await cv.scrollIntoViewIfNeeded();
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const pos=await p.evaluate(c=>{const cv=document.querySelector('canvas[data-map="main"]'),v=G.MD.viewOf('main',cv),s=G.MD.mapScale(cv,v);return {x:cv.clientWidth/2+(G.MAP.cx[c]-v.cx)*s,y:cv.clientHeight/2+(G.MAP.cy[c]-v.cy)*s};},c);
 await cv.click({position:pos});
};
/* A planning click, checked: the hex must be in the draft afterwards. Even read after the draw, the view can still move
   on a slow runner before the click lands (CI, 20 Nov 2026: the click took a neighbour, the plan came out short of three,
   and the restore and apply checks after it fell with it; it passed again on the same code). A missed click is undone,
   the draft put back as it was (a stray hex added, or a planned one toggled off), and placed again, at most three
   times; what each miss did is logged. A planner that ignores clicks still fails the checks. */
const draftOf=p=>p.evaluate(()=>(G.S.mpDraft||[]).slice());
const planCell=async(p,c)=>{
 for(let i=0;i<3;i++){
  const before=await draftOf(p);
  await clickCell(p,c);
  if(await until(async()=>(await draftOf(p)).includes(c),1500))return;
  const after=await draftOf(p);
  console.log('map development: a planning click on hex',c,'missed:',JSON.stringify({before,after,msg:await p.evaluate(()=>G.S.mpMsg||'')}));
  await p.evaluate(b=>{G.S.mpDraft=b;G.render();},before);
 }
};
const plan=await A.evaluate(cap=>{
 const T=G.territory(),a=[];for(const c of G.MD.claimFrontier(T)){if(G.MAP.comp[c]!==G.MAP.comp[cap])continue;const p=G.MD.mpClaimSequence(T,a.concat(c));if(!p.blocked.length&&p.cost===a.length+1)a.push(c);if(a.length===3)break;}return a;
},coast.cap);
if(plan.length!==3)throw Error('Need three free expansion steps');
const beforePlan=(await localNation(A)).claims.length;
await A.click('.mp-map-toolbar [data-v="plan"]');for(const c of plan)await planCell(A,c);
check('map selections build an ordered three-hex plan with a yield preview',await A.locator('.mp-steps li').count()===3&&/Base yield per day/.test(await text(A,'.mp-tool')));
check('previewing a plan claims no land and spends no credits',(await localNation(A)).claims.length===beforePlan);
await A.click('[data-act="mp-save"]');await saved();
check('saved expansion plans stay in the private half',!!(await nationDoc(uid)).rec.mapPlan&&!(await nationDoc(uid)).shared.mapPlan);
await open(A);await nav(A,'map');await A.click('.mp-map-toolbar [data-v="plan"]');
check('saved plans restore after reload',await A.locator('.mp-steps li').count()===3);
const B=await player('map development phone',{vp:{width:390,height:844},dark:true,storageState:await A.ctx.storageState({indexedDB:true})});await open(B);await B.waitForSelector('.layout');await nav(B,'map');await B.click('.mp-map-toolbar [data-v="plan"]');
check('another device restores the private plan',await B.locator('.mp-steps li').count()===3);
check('planner fits the phone without sideways scrolling',await B.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await B.evaluate(()=>window.scrollTo(0,0));await settle(B);await B.screenshot({path:OUT+'/map-planner-390.png'});await B.locator('.mp-tool').screenshot({path:OUT+'/map-planner-panel-390.png'}).catch(()=>{}); /* a picture only: a redraw may replace the panel */await B.ctx.close();
await A.click('[data-act="mp-apply"]');await saved();
check('applying a plan claims the selected hexes exactly once',await A.evaluate(plan=>{const T=G.territory(),hi=T.byId[G.myId()];return plan.every(c=>T.owner[c]===hi)&&G.S.nation.claims.filter(e=>plan.includes(e.c)).length===plan.length;},plan));
check('applied plans clear their private saved draft',!(await localNation(A)).mapPlan);
await A.click('.mp-map-toolbar [data-act="mp-mode"][data-v=""]');
const island=await A.evaluate(()=>{const T=G.territory();return [...G.MD.mpHarbourFrontier(T)].find(([c,e])=>e.path.length===5)?.[0]??null;});
if(island==null)throw Error('Harbour fixture has no free four-step shore: '+JSON.stringify(await A.evaluate(coast=>{const T=G.territory();return {coast,targetOwner:T.owner[coast.island],cities:G.S.nation.cities,shores:[...G.MD.mpHarbourFrontier(T)].map(([c,e])=>[c,e.path.length-1])};},coast)));
check('a completed harbour exposes four-step island annexation',island!=null);
await A.click('.mp-map-toolbar [data-v="plan"]');await planCell(A,island);
check('an island shore can start a one-credit plan',await A.locator('.mp-steps li').count()===1&&/Claim plan \(1 credit\)/.test(await text(A,'[data-act="mp-apply"]')));
await A.click('[data-act="mp-apply"]');await saved();
check('island annexation actually changes ownership',await A.evaluate(c=>{const T=G.territory();return T.owner[c]===T.byId[G.myId()];},island));
await A.click('.mp-map-toolbar [data-act="mp-mode"][data-v=""]');await A.click('.mp-map-toolbar [data-v="transport"]');
const dest=await A.evaluate(()=>{const T=G.territory(),D=G.MD,ct=D.cityState(T).byCell.get(G.S.nation.cities[0].c);return ct.dist.find(c=>c!==ct.c&&!D.mpRoutePreview(T,'road',ct.c,c).why);});
await A.selectOption('#mp-net-from',String(coast.cap));await A.selectOption('#mp-net-to',String(dest));
check('transport preview shows real construction cost and benefit',/Materials/.test(await text(A,'.mp-tool'))&&/Local production/.test(await text(A,'.mp-tool')));
const beforeBuild=await localNation(A),preview=await A.evaluate(dest=>{const p=G.MD.mpRoutePreview(G.territory(),'road',G.S.nation.cities[0].c,dest);return {cost:p.cost,steps:p.steps};},dest);
await A.click('[data-act="mp-net-build"]');await saved();const afterBuild=await localNation(A);
// the first road also finishes the tutorial's "Link two cities by road" in the same save: its gift is not part of the cost
const tutGift=await A.evaluate(([a,b])=>{const was=new Set((a.tut&&a.tut.lc)||[]),now=(b.tut&&b.tut.lc)||[],g={};
  for(const L of G.TUTL.lists)for(const s of L.tasks)if(!was.has(s.k)&&now.includes(s.k))for(const [r,v] of Object.entries(s.gift||{}))g[r]=(g[r]||0)+v;return g;},[beforeBuild,afterBuild]);
/* nor is a new achievement rank paid in the same save: 15 iron and 15 goods each (RANK_GIFT; CI, 4 December 2026: iron
   and goods both 15 up). Any save can pay an achievement earned since the last one */
const rankGift=await A.evaluate(([a,b])=>{const k=x=>x&&x.ach?G.RK.achRankOf(x).i:0,up=Math.max(0,k(b)-k(a));return up?{iron:15*up,goods:15*up}:{};},[beforeBuild,afterBuild]);
/* and the store holds only so much (stockCap): with timber already full, the cost out and the gift in leave it full,
   not 18 over (CI, 23 November 2026: {before timber 400, after 400, cost 2, gift 20}). Goods, with no gift, still
   show the cost spent exactly once. */
const capBuild=await A.evaluate(()=>G.WH.stockCap(G.S.nation));
check('building a road spends the quoted resources once',Object.entries(preview.cost).every(([r,v])=>Math.abs(afterBuild.stock[r]-Math.min(capBuild,beforeBuild.stock[r]-v+(tutGift[r]||0)+(rankGift[r]||0)))<.2),JSON.stringify({before:beforeBuild.stock,after:afterBuild.stock,cost:preview.cost,tutGift,rankGift,cap:capBuild}));
check('transport connections persist in the shared half',!!(await nationDoc(uid)).shared.infra?.length);
check('unfinished transport gives no early production bonus',await A.evaluate(()=>{const T=G.territory();return !(G.MD.cityState(T).byCell.get(G.S.nation.cities[0].c).transportBonus);}));
await open(A);await nav(A,'map');await A.click('.mp-map-toolbar [data-v="transport"]');
check('a road survives normalization and reload',/Under construction/.test(await text(A,'.mp-net-list')));
await A.click('[data-act="mp-net-remove"]');
check('removing a paid connection asks before discarding it',await A.locator('[data-act="mp-net-remove-confirm"]').count()===1&&(await localNation(A)).infra.length===1);await A.click('[data-act="mp-net-keep"]');
await saved();await A.goto('about:blank');await patchDoc('nations/'+uid,n=>{for(const r of n.infra){const duration=r.d-r.t;r.t=Date.now()-duration-60000;r.d=r.t+duration;}n.updatedAt=Date.now();});
await open(A);await nav(A,'map');await A.click('.mp-map-toolbar [data-v="transport"]');
check('completed transport supplies its actual bounded production and army bonus',await until(()=>A.evaluate(()=>{const T=G.territory(),CS=G.MD.cityState(T),ct=CS.byCell.get(G.S.nation.cities[0].c),a=CS.agg[T.byId[G.myId()]];return ct.transportBonus===.04&&a.transportArmy===.02;}),15000),JSON.stringify((await localNation(A)).infra));
check('completed connection status updates on the map',await until(async()=>/Active/.test(await text(A,'.mp-net-list'))));
await A.selectOption('#mp-net-kind','rail');await A.selectOption('#mp-net-from',String(coast.cap));await A.selectOption('#mp-net-to',String(dest));await A.click('[data-act="mp-net-build"]');await saved();
check('a completed railway station enables a real railway build',(await localNation(A)).infra.some(r=>r.k==='rail'));
await A.selectOption('#mp-net-kind','sea');await A.selectOption('#mp-net-from',String(coast.cap));await A.selectOption('#mp-net-to',String(island));
check('harbour annexation can be connected by a real shipping route',await A.locator('[data-act="mp-net-build"]:not([disabled])').count()===1);await A.click('[data-act="mp-net-build"]');await saved();
check('shipping route uses at most four water-route steps',(await localNation(A)).infra.some(r=>r.k==='sea'&&r.path.length<=5));
/* the switches are in the Layers popover (the World map redesign, 27 Nov 2026), closed until opened */
if(!(await A.evaluate(()=>!!document.getElementById('ml-sheet')?.open)))await A.click('#ml-sheet>summary');
await A.check('[data-mp-opt="influence"]');if(await A.evaluate(()=>!!document.getElementById('ml-sheet')?.open))await A.click('#ml-sheet>summary');await A.evaluate(c=>{G.MD.centerMain(c,18);G.render();},coast.cap);await settle(A);await A.screenshot({path:OUT+'/map-networks-1280.png',fullPage:true});
await A.locator('canvas[data-map="main"]').screenshot({path:OUT+'/map-network-detail.png'});
check('map options retain the policy and infrastructure visual layers',await A.locator('[data-mp-opt="landscape"]:checked').count()===1&&await A.locator('[data-mp-opt="networks"]:checked').count()===1);
await nav(A,'nation');await nav(A,'map');check('leaving the map ends tool mode without changing saved preferences',await A.evaluate(()=>!G.S.mpMode)&&await A.locator('[data-mp-opt="influence"]:checked').count()===1);
/* the map, easier: double-click zoom, the keyboard, the home button, and on a phone the details sheet */
{const cv=A.locator('canvas[data-map="main"]');await A.evaluate(()=>{G.S.mapViews.main.z=2;G.render();});const bb=await cv.boundingBox();
const z0=await A.evaluate(()=>G.S.mapViews.main.z);await A.mouse.dblclick(bb.x+bb.width*0.4,bb.y+bb.height*0.4);
check('a double-click on the map zooms in there',await until(()=>A.evaluate(z=>G.S.mapViews.main.z>z*1.5,z0)));
await A.waitForTimeout(500);await A.evaluate(()=>document.querySelector('canvas[data-map="main"]').focus());await A.keyboard.press('0');check('0 on the focused map shows all of it',await until(()=>A.evaluate(()=>G.S.mapViews.main.z<=1.05)),await A.evaluate(()=>JSON.stringify({z:G.S.mapViews.main.z,focus:document.activeElement?.tagName})));
await A.click('[data-act="map-home"]');check('the home button returns to the capital',await until(()=>A.evaluate(()=>G.S.mapViews.main.z>=6)));
check('the tools appear once, above the map',await A.locator('#map-panel [data-act="mp-mode"][data-v="plan"]').count()===0&&await A.locator('.mp-map-toolbar').count()===1);}
await A.setViewportSize({width:390,height:844});await nav(A,'nation');await nav(A,'map');
/* navigation memory brings the map back at the scroll the desktop steps left it (the canvas screenshot above scrolls
   it), which on a phone puts the top of the map under the sticky bar: start from the top, as a player opening it does */
await A.evaluate(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
{const cv=A.locator('canvas[data-map="main"]'),bb=await cv.boundingBox();
check('on a phone the details start folded',await A.evaluate(()=>!document.getElementById('map-panel').classList.contains('sheet-open')));
await A.mouse.click(bb.x+bb.width/2,bb.y+60);check('a tap opens the details sheet',await until(()=>A.evaluate(()=>document.getElementById('map-panel').classList.contains('sheet-open'))));
await A.screenshot({path:OUT+'/map-sheet-390.png'});await A.click('.mp-grab');check('its handle folds it',await until(()=>A.evaluate(()=>!document.getElementById('map-panel').classList.contains('sheet-open'))));}
/* choosing a hex to claim: with fewer credits than the block holds, the claim takes the hex chosen, not the block's
   first hexes by number (a player clicked one hex and saw, and claimed, others) */
/* founded inland, with free land all round and no capital near: the map's own suggestion can be a small island or a
   cramped coast, with no block of free land to choose from (CI once found none) */
const K=await player('claim choice',{vp:{width:390,height:844}}),uidK=await open(K);
await K.waitForSelector('#d-name');await K.fill('#d-name','Claimland');
if(!await until(()=>K.evaluate(()=>G.LAND().landWait()===''),20000))throw Error('The region did not load');
const home=await K.evaluate(()=>{const T=G.territory(),M=G.MAP,D=G.MD;
  for(let c=0;c<M.N;c++){
    if(M.T[c]<2||T.owner[c]>=0||M.coast[c]<4||D.pickProblem(c,T))continue;
    const near=D.ringCells(c,4);if(near.length<40||!near.every(([v])=>M.T[v]>=2&&T.owner[v]<0))continue;
    G.S.draft.loc=G.locOf(c);G.render();return c;
  }return null;});
if(home==null)throw Error('No free inland place for the claim test');
await K.click('#found-btn');await K.waitForSelector('.layout');await establish(K);await nav(K,'map');
/* on a phone, the second tap of a double tap zooms in: it does not choose the hex it lands on first.
   The news pins and the fleeting finds are off, as in clickCell: both lie on top of the hexes and take the tap, and which
   of them are about depends on the hour (CI, 29 Dec 2026: the same code passed at 14:50 and failed at 15:19 and 15:27 UTC) */
const tapped=await K.evaluate(()=>{for(const k of ['news','fleet'])try{localStorage.setItem('statehood.mapopt.'+k,'false');}catch(e){}G.S.mapClaim=null;G.render();
  const T=G.territory(),D=G.MD,fr=D.claimFrontier(T),a=[...fr].find(c=>D.claimableBlocks(T).has(D.BLOCKS().of[c]));if(a==null)return {why:'no free hex'};
  D.centerMain(a,8);G.render();const cv=document.querySelector('canvas[data-map="main"]'),v=D.viewOf('main',cv),s=D.mapScale(cv,v),r=cv.getBoundingClientRect();
  const x=r.left+cv.clientWidth/2+(G.MAP.cx[a]-v.cx)*s,y=r.top+cv.clientHeight/2+(G.MAP.cy[a]-v.cy)*s;
  const tap=(px,py,id)=>{for(const t of ['pointerdown','pointerup'])cv.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',isPrimary:true,clientX:px,clientY:py,bubbles:true}));};
  tap(x,y,41);const first=G.S.mapClaim&&G.S.mapClaim.c,hw=(G.MAP.cx[1]-G.MAP.cx[0])*s;tap(x+Math.min(24,1.6*hw),y,42);
  return {a,first,after:G.S.mapClaim&&G.S.mapClaim.c,hw,pin:G.S.nwsOpen||null,find:G.S.flSel||null};});
check('a double tap keeps the hex its first tap chose',tapped.first===tapped.a&&tapped.after===tapped.a,JSON.stringify(tapped));
/* a page draw asked for in the middle of a drag waits until the pointer lets go (it used to replace the canvas under
   the pointer and end the drag); a drag whose pointer-up never comes holds the page for 2 s at most */
const held=await K.evaluate(async()=>{
  const cvOf=()=>document.querySelector('canvas[data-map="main"]'),cv=cvOf(),r=cv.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const ev=(c,t,id,dx)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'mouse',isPrimary:true,clientX:x+dx,clientY:y,bubbles:true}));
  /* a page that must be drawn again: render leaves alone a page whose first node is the one it drew. The comment put
     in front goes with any draw, whole or in place (a draw in place keeps an unchanged canvas), so it says whether the
     draw has happened */
  const redraw=()=>{const c=document.createComment('redraw');document.getElementById('app').prepend(c);G.render();return c;};
  ev(cv,'pointerdown',51,0);for(let i=1;i<=6;i++)ev(cv,'pointermove',51,i*4);
  const c1=redraw(),mid=c1.isConnected&&cvOf()===cv;
  ev(cv,'pointerup',51,24);const after=!c1.isConnected;
  const cv2=cvOf();ev(cv2,'pointerdown',52,0);for(let i=1;i<=6;i++)ev(cv2,'pointermove',52,i*4);
  const c2=redraw(),stuck=c2.isConnected;
  await new Promise(r=>setTimeout(r,4500));const freed=!c2.isConnected;
  ev(cv2,'pointerup',52,24);
  return {mid,after,stuck,freed};});
check('a page draw waits while the map is dragged, and comes when it is let go',held.mid&&held.after,JSON.stringify(held));
check('a drag whose pointer-up is lost does not hold the page for good',held.stuck&&held.freed,JSON.stringify(held));
await K.setViewportSize({width:1280,height:900});await nav(K,'nation');await nav(K,'map');
/* tutorial rewards the game pays by a save of their own (tutLcSoon), a moment after the task is done, rather than in
   the save that did it: none may be waiting while the credits are counted out below */
const tutSettled=()=>until(()=>K.evaluate(()=>{const p=G.TUTL.pend(G.S.nation);return !p.add.length&&!p.chAdd.length;}),8000);
/* the first click on the map ticks the tutorial's "Inspect a tile on the map", and its two land credits come 150 ms
   later. Inspect a tile now, so they are spent down with the rest: done first by the click on the chosen hex below,
   they arrived between that click and the claim whenever the runner was slow, the panel offered "Claim the block
   (4 credits)" and the claim took all four hexes */
await clickCell(K,await K.evaluate(()=>{const T=G.territory(),mi=T.byId[G.myId()],cap=T.list[mi].cap,cs=new Set((G.S.nation.cities||[]).map(c=>c.c));
  for(let c=0;c<G.MAP.N;c++)if(T.owner[c]===mi&&c!==cap&&!cs.has(c))return c;return cap;}));
check('inspecting a tile pays the tutorial its land credits before the claims',await until(()=>K.evaluate(()=>((G.S.nation.tut||{}).lc||[]).includes('insp')),8000)&&!!await tutSettled(),
  JSON.stringify(await K.evaluate(()=>({lc:(G.S.nation.tut||{}).lc,pend:G.TUTL.pend(G.S.nation).add}))));
await K.evaluate(()=>{G.S.mapInspect=null;G.S.mapCell=null;G.render();});
/* a new nation holds more credits than most blocks have touching hexes, and its first claims earn more (the tutorial's
   land steps once took it from 4 to 14, past a fixed ten single claims): it spends them down to two, a whole block at a
   time while that leaves two or more, then single hexes. Only land the game lets it claim (mpClaimSequence: not within
   2 hexes of another capital, nor too far). Each claim is waited for by the claims on record, not by the credits: the
   first claim pays the tutorial's "Spend a land credit" in the same save, so a claim of two hexes leaves the count as
   it was */
const tried=[];
for(let i=0;i<40;i++){
  const st=await K.evaluate(tried=>{const T=G.territory(),D=G.MD,fr=D.claimFrontier(T),cr=D.landCredits(G.S.nation),k=(G.S.nation.claims||[]).length;if(cr<=2)return {cr};
    const ok=c=>fr.has(c)&&!tried.includes(c)&&!D.mpClaimSequence(T,[c]).blocked.length;
    for(const b of D.claimableBlocks(T)){const plan=D.blockPlan(T,b),c=plan.find(ok);if(c==null||plan.length<2)continue;
      const whole=cr-plan.length>=2&&!D.mpClaimSequence(T,plan).blocked.length;
      G.S.mapClaim={b,c};G.render();return {cr,k,c,act:whole?'lc-block':'lc-one'};}
    return {cr,none:1};},tried);
  if(st.cr<=2||st.none)break;
  tried.push(st.c);
  await K.locator(`#map-panel [data-act="${st.act}"]`).click();
  await until(()=>K.evaluate(k=>(G.S.nation.claims||[]).length>k,st.k),8000);
}
await tutSettled();
/* the claims just made can still pay out a moment later (a new rank, an achievement's land credits: 8 → 15 → 8 → 5 → 4 →
   3 → 4 in one run), so wait until the credits hold still before choosing the hex for that many */
{let last=null,same=0;await until(async()=>{const v=await K.evaluate(()=>G.MD.landCredits(G.S.nation));same=v===last?same+1:0;last=v;return same>=6;},20000,250);}
/* a hex past the first ones by number, whose claim (the path to it, then the rest) the game allows */
const pick=await K.evaluate(()=>{G.S.mapClaim=null;G.render();
  const T=G.territory(),D=G.MD,fr=D.claimFrontier(T),cr=D.landCredits(G.S.nation);if(cr<1)return {cr};
  for(const b of D.claimableBlocks(T)){const plan=D.blockPlan(T,b);if(plan.length<=cr)continue;
    for(const a of plan.slice(cr).filter(c=>fr.has(c)))if(!D.mpClaimSequence(T,D.blockPlan(T,b,a).slice(0,cr)).blocked.length)return {a,b,first:plan.slice(0,cr),cr};}
  return {cr};});
if(pick.a==null)throw Error('No block with a free hex past the credits: '+JSON.stringify(pick));
await clickCell(K,pick.a);
check('clicking a hex chooses that hex',await until(()=>K.evaluate(a=>G.S.mapClaim&&G.S.mapClaim.c===a,pick.a)),JSON.stringify(await K.evaluate(()=>G.S.mapClaim)));
check('and the claim on offer starts with it',await K.evaluate(([a,b,cr])=>{const p=G.MD.blockPlan(G.territory(),b,a).slice(0,cr);return p.length===cr&&p[0]===a;},[pick.a,pick.b,pick.cr]));
check('the panel offers the claim of that many hexes',(pick.cr===1?/Claim this hex/:new RegExp('Claim '+pick.cr+' of its hexes')).test(await text(K,'#map-panel')),await text(K,'#map-panel'));
const before=new Set(((await localNation(K))?.claims||[]).map(e=>e.c));
/* the claim spends the credits counted at the pick, fewer than the block holds: the check stays at that many, and the
   credits the game holds as the claim is clicked go on record, should one still arrive late */
await K.evaluate(()=>document.addEventListener('click',e=>{if(window.crAtClaim==null&&e.target.closest&&e.target.closest('#map-panel [data-act="lc-block"]'))window.crAtClaim=G.MD.landCredits(G.S.nation);},true));
await K.locator('#map-panel [data-act="lc-block"]').click();
const got=async()=>((await localNation(K))?.claims||[]).map(e=>e.c).filter(c=>!before.has(c));
check('claiming takes the hex that was clicked',await until(async()=>(await got()).includes(pick.a),10000),JSON.stringify({pick,claimed:await got()}));
check('and as many as the credits allow',(await got()).length===pick.cr,JSON.stringify({pick,claimed:await got(),creditsAtClaim:await K.evaluate(()=>window.crAtClaim)}));
await K.ctx.close();
await A.ctx.close();check('no page errors',!errors.length,errors.join(' | '));await finish();
