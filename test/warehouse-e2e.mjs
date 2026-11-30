import {OUT,PROJECT,FS_HOST,check,finish,until,player,open,found,nav,localNation,nationDoc,restGet,errors,clearEmulators, fieldsText } from './lib.mjs';
if(!PROJECT.startsWith('demo-'))throw Error('Warehouse tests require demo emulators');
await clearEmulators();
const A=await player('warehouse desktop'),uid=await open(A);await found(A,'Storeland');
const cap=()=>A.evaluate(()=>G.WH.stockCap(G.S.nation));
const record=async(cid)=>{const n=await localNation(A);return n.cities.find(c=>c.id===cid)?.b.find(b=>b.k==='warehouse');};
const cid=await A.evaluate(()=>G.S.nation.cities[0].id);
const saved=async()=>{if(!await until(async()=>{const n=await localNation(A),d=await nationDoc(uid);return n&&!n._dirty&&d?.rec&&JSON.stringify(d.rec.cities)===JSON.stringify(n.cities);},15000))throw Error('Warehouse save did not settle');};
const stock=()=>A.evaluate(()=>G.WH.stockNow(G.S.nation,Date.now()));
const fill=async()=>A.evaluate(()=>{const n=G.clone(G.S.nation),v=G.WH.stockCap(n)-10;n.stock=Object.fromEntries(['food','timber','iron','oil','goods'].map(r=>[r,v]));n.stockAt=Date.now();n._stockSet=true;G.commit(n);G.render();});
const completeBase=async id=>A.evaluate(id=>{const n=G.clone(G.S.nation),b=n.cities.find(c=>c.id===id).b.find(b=>b.k==='warehouse');b.s=Date.now()-21*864e5;b.d=Date.now()-20*864e5;delete b.a;G.commit(n);G.render();},id);
check('warehouse edicts are ineligible before construction',await A.evaluate(()=>Object.values(G.WH.edicts).every(e=>!e.req(G.S.nation))));
/* the Cities page as this test reads it: one city's page with its buildings as rows (the redesign of 30 November 2026) */
await A.evaluate(()=>{try{localStorage.setItem('edictum.cx',JSON.stringify({v:'city',bv:'list'}));}catch(e){}});
await nav(A,'cities');await A.click(`[data-act="ct-open"][data-id="${cid}"]`);
const quoted=await A.evaluate(()=>G.WH.bCost(G.S.nation,'warehouse')),before=await stock(),lc0=(await localNation(A)).tut?.lc||[];
await A.click(`[data-act="ct-build"][data-id="${cid}"][data-k="warehouse"]`);
// the first building also pays the Start a building step's gift, so count that back
const after=await stock(),bg=lc0.includes('build')||!((await localNation(A)).tut?.lc||[]).includes('build')?{}:await A.evaluate(()=>G.TUTL.lists.flatMap(L=>L.tasks).find(s=>s.k==='build').gift||{});
check('building a Warehouse charges its quoted materials once',Object.entries(quoted).every(([r,v])=>Math.abs(before[r]-after[r]+(bg[r]||0)-v)<.3),JSON.stringify({quoted,before,after,bg}));
check('unfinished Warehouses provide no extra capacity',await cap()===400);
await saved();check('warehouse saves carry the compatibility guard',(await restGet('nations/'+uid)).body.fields.storageV?.integerValue==='1');
check('only one Warehouse can be built in a city',(await localNation(A)).cities.find(c=>c.id===cid).b.filter(b=>b.k==='warehouse').length===1);
check('warehouse edicts remain ineligible while work is unfinished',await A.evaluate(()=>Object.values(G.WH.edicts).every(e=>!e.req(G.S.nation))));
await completeBase(cid);await saved();check('a completed Warehouse adds 400 to all resource capacities',await cap()===800);
check('both new edicts become eligible after completion',await A.evaluate(()=>Object.values(G.WH.edicts).every(e=>e.req(G.S.nation))));
await fill();await saved();await A.reload();await A.waitForSelector('.layout');
check('stock above the old 400 cap survives saving and reload',(await localNation(A)).stock.iron>700&&await cap()===800);
await nav(A,'cities');if(await A.locator('#cx-drw').count())await A.click('#cx-drw .cx-drw-x');let quote=await A.evaluate(()=>G.WH.whQuote(G.S.nation,1)),s0=await stock();
await A.click(`[data-act="wh-upgrade"][data-id="${cid}"]`);let s1=await stock();
check('the first upgrade charges double the base material cost',Object.entries(quote.cost).every(([r,v])=>Math.abs(s0[r]-s1[r]-v)<.3));
check('capacity stays at the old tier while upgrading',await cap()===800&&(await record(cid)).wu?.l===1);
if(await A.locator(`[data-act="ct-open"][data-id="${cid}"]`).getAttribute('aria-expanded')!=='true')await A.click(`[data-act="ct-open"][data-id="${cid}"]`);
check('the city cannot run other construction during its upgrade',await A.locator(`#city-${cid} [data-act="ct-build"]`).count()>0&&await A.locator(`#city-${cid} [data-act="ct-build"]:not([disabled])`).count()===0);
/* Cancel asks first (it loses half the materials); Stop work goes ahead */
if(await A.locator('#cx-drw').count())await A.click('#cx-drw .cx-drw-x');await A.click(`[data-act="wh-cancel"][data-id="${cid}"]`);await A.click('.stop-ask [data-stop-ok="1"]');const cancelled=await stock();
check('cancelling preserves the old Warehouse and refunds half the paid materials',!(await record(cid)).wu&&await cap()===800&&Object.entries(quote.cost).every(([r,v])=>Math.abs(cancelled[r]-s1[r]-Math.floor(v/2))<.3));
let creditBaseline;
for(let tier=1;tier<=4;tier++){
 await fill();if(tier===4)await A.evaluate(()=>{const n=G.clone(G.S.nation);n.lcb=30;G.commit(n);G.render();});if(tier===4)creditBaseline=(await localNation(A)).lcb||0;
 quote=await A.evaluate(t=>G.WH.whQuote(G.S.nation,t),tier);s0=await stock();
 await A.click(`[data-act="wh-upgrade"][data-id="${cid}"]`);s1=await stock();
 check(`tier ${tier+1} charges its displayed cost and starts a timer`,Object.entries(quote.cost).every(([r,v])=>Math.abs(s0[r]-s1[r]-v)<.3)&&(await record(cid)).wu.d>Date.now());
 await A.evaluate(id=>{const n=G.clone(G.S.nation),b=n.cities.find(c=>c.id===id).b.find(b=>b.k==='warehouse'),u=b.wu;u.d=Date.now()-1000;u.s=u.d-(u.l===1?8:u.l===2?16:u.l===3?24:36)*3600000;n._stockSet=true;G.commit(n);G.render();},cid);
 check(`tier ${tier+1} adds the agreed capacity on completion`,await cap()===400+[400,1200,2400,4400,7400][tier]);
}
await saved();check('the final upgrade awards exactly two land credits',(await localNation(A)).lcb===creditBaseline+2&&(await record(cid)).wr===1);
await A.reload();await A.waitForSelector('.layout');await A.evaluate(()=>G.commit(G.clone(G.S.nation)));await saved();
check('reloading and later saves cannot award the final credits again',(await localNation(A)).lcb===creditBaseline+2);
let C=await player('warehouse phone',{vp:{width:390,height:844},storageState:await A.ctx.storageState({indexedDB:true})});await open(C);await C.waitForSelector('.layout');
check('another device restores the upgraded Warehouse and expanded stock',await C.evaluate(()=>G.WH.stockCap(G.S.nation)===7800&&G.S.nation.cities.some(c=>c.b.some(b=>b.k==='warehouse'&&b.wl===4&&b.wr===1))));
// Population jumps are emulator-admin fixtures; ordinary saves must continue obeying growth limits.
await saved();await C.ctx.close();await A.goto('about:blank');
const pub=(await restGet('nations/'+uid)).body.fields,ext=(await restGet('nationx/'+uid)).body.fields,now=Date.now(),pn=JSON.parse(fieldsText(pub)),xn=JSON.parse(ext.j.stringValue);
// Stay above the 30-million gate while the ordinary population simulation advances during loading.
pn.pop=32;pn.popAt=now;pn.updatedAt=now;xn.lcb=30+(xn.whLc||0);
const patch=async(path,fields)=>{const mask=Object.keys(fields).map(k=>'updateMask.fieldPaths='+k).join('&'),r=await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}?${mask}`,{method:'PATCH',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify({fields})});if(!r.ok)throw Error('Fixture patch failed: '+r.status);};
await patch('nationx/'+uid,{j:{stringValue:JSON.stringify(xn)}});
await patch('nations/'+uid,{j:{stringValue:JSON.stringify(pn)},pop:{doubleValue:32},updatedAt:{doubleValue:now},rev:{integerValue:String(Number(pub.rev.integerValue)+1)}});
await open(A);await A.waitForSelector('.layout');
if(!await until(()=>A.evaluate(()=>G.S.nation.pop>=30&&G.S.nation.lcb>=30),15000))throw Error('Second-city population fixture did not load: '+JSON.stringify(await A.evaluate(()=>({pop:G.S.nation.pop,credits:G.S.nation.lcb,revision:G.S.nation._rev,dirty:G.S.nation._dirty}))));
// claims wait until the region's nations are in (landWait in game/edictum.html)
await until(()=>A.evaluate(()=>G.LAND().landWait()===''),15000);
const second=await A.evaluate(()=>{for(let j=0;j<20;j++){const T=G.territory(),mi=T.byId[G.myId()];for(let c=0;c<G.MAP.N;c++)if(T.owner[c]===mi&&!G.WH.cityProblem(c,T)){G.WH.foundCity(c,'Depotford');return G.S.nation.cities.at(-1).id;}G.WH.claimAuto(true);}return null;});
if(!second)throw Error('No legal second-city site');await nav(A,'cities');
await A.click(`[data-act="ct-build"][data-id="${second}"][data-k="warehouse"]`);await completeBase(second);if(await A.locator('#cx-drw').count())await A.click('#cx-drw .cx-drw-x');
check('Warehouses in separate cities stack their capacity',await cap()===8200);
await A.evaluate(()=>{const n=G.clone(G.S.nation);n.stock=Object.fromEntries(['food','timber','iron','oil','goods'].map(r=>[r,8100]));n.stockAt=Date.now();n._stockSet=true;G.commit(n);G.render();});
await A.click(`[data-act="cx-menu"][data-id="${second}"][data-k="warehouse"]`);await A.click(`[data-act="ct-demo-ask"][data-id="${second}"][data-k="warehouse"]`);await A.click(`[data-act="ct-demolish"][data-id="${second}"][data-k="warehouse"]`);
check('demolishing one Warehouse removes only its own storage',await cap()===7800);
await saved();await A.reload();await A.waitForSelector('.layout');
check('resources already stored survive capacity loss and reload',(await localNation(A)).stock.iron>=8099&&await cap()===7800);
check('resources above the new limit do not keep growing',await A.evaluate(()=>{const n=G.S.nation;return G.WH.stockNow(n,Date.now()+864e5).iron===n.stock.iron;}));
for(const [id,expected] of [['warehouse-racking',8000],['warehouse-archives',7800]]){
 await A.evaluate(id=>{const n=G.clone(G.S.nation);n.inbox=[{id,at:Date.now()}];G.commit(n);G.S.view='issues';G.S.openIssue=id;G.S.result=null;G.render();},id);
 await A.click(`[data-act="answer"][data-id="${id}"][data-o="0"]`);
 check(`${id} changes storage by exactly 200 through a real edict choice`,await until(async()=>await cap()===expected,10000));
}
C=await player('warehouse phone final',{vp:{width:390,height:844},storageState:await A.ctx.storageState({indexedDB:true})});await open(C);await C.waitForSelector('.layout');await nav(C,'cities');await C.evaluate(()=>{G.S.cxv='all';G.S.cityOpen=null;G.S.cxBp=null;G.render();const d=document.querySelector('.cx-tot details.cx-more');if(d)d.open=true;document.querySelector('#toast')?.style.setProperty('visibility','hidden');document.querySelector('.wh-summary').scrollIntoView();window.scrollBy(0,-165);});await C.screenshot({path:OUT+'/warehouses-390.png'});
check('the warehouse interface fits a phone',await C.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
await nav(A,'cities');if(await A.locator('#cx-drw').count())await A.click('#cx-drw .cx-drw-x');await until(async()=>{await A.locator('.wh-upgrade').first().scrollIntoViewIfNeeded();return true;});await A.evaluate(()=>document.querySelector('#toast')?.style.setProperty('visibility','hidden'));await A.screenshot({path:OUT+'/warehouses-1280.png'});
check('no page errors',errors.length===0,errors.join('; '));await finish();
