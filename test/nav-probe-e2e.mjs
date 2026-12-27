import {OUT,PROJECT,check,finish,sleep,until,player,open,found,nav,localNation,errors,clearEmulators} from './lib.mjs';
if(!PROJECT.startsWith('demo-'))throw Error('Navigation tests require demo emulators');
await clearEmulators();
const settle=p=>p.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
const view=async(p,v)=>{await p.waitForFunction(v=>window.G?.S.view===v&&G.UX?.UXP.route.startsWith(v),v);await settle(p);};
const move=async(p,v)=>{await nav(p,v);await view(p,v);};
const search=async(p,q,mobile=false)=>{if(mobile)await p.click('.brand-actions .ux-search-button');else await p.keyboard.press('Control+k');await p.waitForSelector('#qj-in');await p.fill('#qj-in',q);};
const result=(p,v)=>p.locator(`.qj-o[data-v="${v}"]`);

/* a probe, not kept: which page loads itself again, from which line, and what the other page knows at that time */
const t0=Date.now(),say=(...a)=>console.log('PROBE',((Date.now()-t0)/1000).toFixed(1),...a);
async function hook(p,n){const c=await p.ctx.newCDPSession(p);await c.send('Network.enable');await c.send('Page.enable');
  c.on('Network.requestWillBeSent',e=>{if(e.type==='Document')say(n,'DOCUMENT',e.request.url,'ref='+(e.request.headers.Referer||'-'),JSON.stringify({t:e.initiator.type,url:e.initiator.url,line:e.initiator.lineNumber,stack:(e.initiator.stack?.callFrames||[]).slice(0,8).map(f=>f.functionName+'@'+f.url.split('/').pop()+':'+f.lineNumber+':'+f.columnNumber),async:e.initiator.stack?.parent?.callFrames?.slice(0,4).map(f=>f.functionName+':'+f.lineNumber+':'+f.columnNumber)}));});
  c.on('Page.frameRequestedNavigation',e=>say(n,'REQUESTED',e.reason,e.url));
  p.on('console',m=>{const t=m.text();if(/edictum]|reload|browser only/i.test(t))say(n,'console',t.slice(0,220));});
  /* every opening of a browser database, and how long it took; the sign-in server's requests; what start-up says of itself */
  await p.ctx.addInitScript(()=>{const t=performance.now.bind(performance),l=window.__idb=[],x0=window.__tx=[];{const f=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(st,mode,...r){const T=f.call(this,st,mode,...r),e={d:this.name.slice(0,26),s:[].concat(st).join('+').slice(0,40),m:(mode||'readonly').slice(4,9),at:Math.round(t())};x0.push(e);for(const k of ['complete','abort'])T.addEventListener(k,()=>{e.ms=Math.round(t()-e.at);e.k=k;});return T;};}for(const k of ['open','deleteDatabase']){const f=IDBFactory.prototype[k];IDBFactory.prototype[k]=function(...a){const r=f.apply(this,a),e={k,n:String(a[0]).slice(0,60),v:a[1],at:Math.round(t())};l.push(e);for(const x of ['success','error','blocked','upgradeneeded'])r.addEventListener(x,()=>{e[x]=Math.round(t());});return r;};}});
  p.on('framenavigated',f=>{if(f===p.mainFrame())p.evaluate(()=>performance.getEntriesByType('navigation')[0]?.type).then(t=>say(n,'NAVIGATED',f.url(),t),()=>{});});
  const rq=new Map();const mine=u=>/identitytoolkit|securetoken|init\.json/.test(u);
  p.on('request',r=>{if(mine(r.url()))rq.set(r,Date.now());});
  for(const x of ['requestfinished','requestfailed'])p.on(x,r=>{if(rq.has(r))say(n,x,r.url().replace(/^.*(identitytoolkit|securetoken)/,'$1').slice(0,90),(Date.now()-rq.get(r))+' ms');});
  let w='';setInterval(async()=>{try{const v=await p.evaluate(()=>{const E=window.__edictum||{};return JSON.stringify({since:0,state:E.state,why:E.why||'',off:!!E.off,mode:window.G?.S.mode,world:window.G?.S.world?Object.keys(G.S.world).length:null,ownIn:window.G?.S.ownIn,wait:(()=>{try{return G.LAND().landWait();}catch(e){return '?';}})(),uid:!!window.G?.S.uid,user:!!(window.firebase&&firebase.apps.length&&firebase.auth().currentUser),idb:window.__idb.map(e=>e.k[0]+' '+e.n+' @'+e.at+' '+['success','error','blocked','upgradeneeded'].filter(x=>e[x]!=null).map(x=>x+' '+e[x]).join(' ')||'pending')});});if(v!==w){w=v;say(n,'state at',await p.evaluate(()=>Math.round(performance.now())),v.slice(0,1500));}}catch(e){}},700).unref();
  await p.ctx.addInitScript(()=>addEventListener('pagehide',()=>{try{const k='probe.log',l=JSON.parse(sessionStorage.getItem(k)||'[]');l.push({hash:location.hash,view:window.G?.S.view,mode:window.G?.S.mode,loc:window.G?.S.nation?.loc,flash:Object.entries(sessionStorage).filter(([a])=>a!==k).map(([a,b])=>a+'='+String(b).slice(0,140)),toast:[...document.querySelectorAll('.ed-toast,.toast')].map(x=>x.textContent.slice(0,140))});sessionStorage.setItem(k,JSON.stringify(l));}catch(e){}}));}
/* the guest recovery dialog takes focus when it opens, so it is acknowledged before any focus is checked */
const A=await player('navigation desktop',{recovery:true});await hook(A,'A');const uid=await open(A);await found(A,'FindersUnion');
await A.waitForSelector('#ed-recovery-code',{timeout:25000});await A.click('[data-ed="recovery-saved"]');await view(A,'nation');
check('desktop search is one labelled icon beside the notification bell',await A.locator('.brand-actions .bell + .ux-search-button').isVisible()&&await A.locator('.ux-search-button').count()===1&&(await A.locator('.ux-search-button').textContent()).trim()===''&&await A.locator('.ux-search-button').getAttribute('aria-label')==='Search game');
check('the Nation page’s tabs are its index: no section links above them',await A.locator('.ux-section-links').count()===0&&JSON.stringify(await A.locator('#nv-tabs .nv-tab').allTextContents())===JSON.stringify(['Overview','Land','People','Laws','Honours']));
check('desktop: the Nation page’s tabs need no horizontal scrollbar',await A.locator('#nv-tabs').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
await A.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await A.screenshot({path:OUT+'/navigation-compact-1280.png'});await A.evaluate(()=>document.documentElement.removeAttribute('data-theme'));
await search(A,'money');check('player words find the currency designer',await result(A,'focus:currency').count()===1);await result(A,'focus:currency').click();await view(A,'customise');
check('a specific search result opens and focuses its designer',await A.evaluate(()=>document.activeElement?.id==='cz-sec-c')&&!await A.locator('#cz-sec-c').evaluate(e=>e.classList.contains('ux-folded')),await A.evaluate(()=>JSON.stringify({focus:document.activeElement?.id,route:G.UX.UXP.route,y:window.scrollY,top:document.getElementById('cz-sec-c').getBoundingClientRect().top})));
const shownSecs=p=>p.$$eval('.cz-sec',s=>s.filter(x=>x.getClientRects().length).map(x=>x.id).join());
/* the rail is marked current by a redraw or, after a jump, by czFilterPaint flipping attributes: both say "true" */
/* On CI this read twice found no section shown just after the jump ({"shown":"","current":"true"}, 4 Dec 2026, #704 and
   #707), never locally in nine runs, and a re-run passed. So a miss says, read in the same moment, what the page was:
   the view, the layout, the dock's attributes and the first ancestor of the currency section that is display:none */
const czShown=p=>p.evaluate(()=>{const secs=[...document.querySelectorAll('.cz-sec')],sh=secs.filter(x=>x.getClientRects().length).map(x=>x.id).join();if(sh==='cz-sec-c')return {sh};
  const d=document.getElementById('cz-dock'),c=document.getElementById('cz-sec-c'),L=document.getElementById('cz-lay');let hid=null;
  for(let e=c;e&&e!==document.documentElement;e=e.parentElement)if(getComputedStyle(e).display==='none'){hid=(e.id?'#'+e.id:e.localName+'.'+String(e.className).trim().replace(/\s+/g,'.')).slice(0,80);break;}
  return {sh,view:window.G?.S.view,route:window.G?.UX?.UXP.route,secs:secs.length,lay:L?{home:L.dataset.home||'',cls:L.className}:null,dock:d?{sec:d.dataset.sec,tab:d.dataset.tab,cls:d.className}:null,
    c:c?{lazy:c.dataset.lazy||'',cls:c.className}:null,hidden:hid,html:document.documentElement.className.slice(0,120),y:Math.round(scrollY)};});
{const st=await czShown(A),cur=await A.locator('#cz-go-c').getAttribute('aria-current');check('Customise shows one section at a time, the search result’s own',st.sh==='cz-sec-c'&&cur==='true',JSON.stringify({shown:st.sh,current:cur,...(st.sh==='cz-sec-c'?{}:{page:st})}));}
check('a list down the side names the sections under their groups, with how much of each is held',await A.$$eval('.cz-go',b=>b.length>=6&&b.every(x=>document.getElementById('cz-sec-'+x.dataset.v)))&&JSON.stringify(await A.$$eval('.cz-rail-g',g=>g.map(x=>x.textContent)))===JSON.stringify(['Symbols of state','Places and people','Your pages','Paperwork'])&&/held/.test(await A.locator('#cz-go-b .cz-go-n').textContent())&&!await A.locator('#cz-tab-look').isVisible());
await A.click('#cz-go-b');check('a click in the list shows that section alone, and the address says so',await shownSecs(A)==='cz-sec-b'&&await A.evaluate(()=>location.hash)==='#customise/banner');
await A.focus('#cz-go-b');await A.keyboard.press('ArrowDown');check('arrow keys move down the list',await shownSecs(A)==='cz-sec-n'&&await A.evaluate(()=>document.activeElement?.id)==='cz-go-n');await A.click('#cz-go-b');
await move(A,'nation');await move(A,'customise');check('the section is remembered when returning',await A.locator('#cz-sec-b').isVisible());
await A.reload();await A.waitForSelector('.layout');await view(A,'customise');check('and after a refresh',await A.locator('#cz-sec-b').isVisible());
await A.fill('#cz-q','money');await A.click('[data-act="cz-open"][data-id="cz-sec-c"]');await sleep(200);check('a section found by searching Customise opens in its tab',await A.locator('#cz-sec-c').isVisible()&&!await A.locator('#cz-sec-b').isVisible());
await A.evaluate(()=>window.scrollTo(0,800));await sleep(250);const position=await A.evaluate(()=>window.scrollY);
await move(A,'map');await A.evaluate(()=>{Object.assign(G.S.mapViews.main,{z:6,cx:G.MAP.W*.55,cy:G.MAP.H*.45});G.render();});await settle(A);
const mapBefore=await A.evaluate(()=>({...G.S.mapViews.main}));await A.goBack();await view(A,'customise');
check('browser Back restores the previous scroll position',await A.evaluate(y=>Math.abs(window.scrollY-y)<10,position));
await move(A,'map');check('map zoom and centre are preserved across navigation',await A.evaluate(v=>Math.abs(G.S.mapViews.main.z-v.z)<.001&&Math.abs(G.S.mapViews.main.cx-v.cx)<.001&&Math.abs(G.S.mapViews.main.cy-v.cy)<.001,mapBefore));
await move(A,'stats');await A.click('[data-act="st-grp"][data-g="eco"]');await A.click('[data-act="st-tab"][data-k="economy"]');await move(A,'cities');await A.goBack();await view(A,'stats');
check('browser Back restores the selected statistics tab',await A.evaluate(()=>G.S.statsTab==='economy'));
say('A ready, stats');
const B=await player('navigation neighbour');await hook(B,'B');const uidB=await open(B);say('B open');await found(B,'OtherHarbor');say('B founded');
const know=()=>A.evaluate(id=>{const x=G.allNations().find(n=>n.id===id);return {knows:!!x,name:x?.n?.name,view:G.S.view,mode:G.S.mode,n:G.allNations().length,dlg:!!document.querySelector('#qj-in')};},uidB).catch(e=>String(e.message).slice(0,100));
const saved=()=>B.evaluate(()=>({view:G.S.view,mode:G.S.mode,sync:window.__edictum?.syncStatus,rev:G.S.nation?._rev,loc:G.S.nation?.loc})).catch(e=>String(e.message).slice(0,100));
{const t=Date.now(),ok=await until(()=>A.evaluate(id=>G.allNations().some(n=>n.id===id),uidB));say('UNTIL A knows B:',!!ok,(Date.now()-t)+' ms',JSON.stringify(await know()),'B',JSON.stringify(await saved()));}
const S0=()=>A.evaluate(()=>{const E=window.__edictum||{};return {state:E.state,why:E.why||'',off:!!E.off,mode:G.S.mode,world:Object.keys(G.S.world||{}).length,ownIn:G.S.ownIn,wait:G.LAND().landWait(),age:Math.round(performance.now())};}).catch(e=>String(e.message).slice(0,100));
await search(A,'OtherHarbor');
for(const w of [0,150,500,1500,4000]){await sleep(w);say('SEARCH',JSON.stringify(await A.evaluate(()=>[...document.querySelectorAll('#qj-list li')].slice(0,5).map(l=>(l.dataset.v||'')+' '+l.textContent.slice(0,40))).catch(e=>String(e.message).slice(0,100))),JSON.stringify(await know()),JSON.stringify(await S0()));}
/* six refreshes, each on a page the player has just opened: how long the start takes, and what it waited for */
await sleep(12000);await A.keyboard.press('Escape').catch(()=>{});
for(const v of ['customise','nation','map','stats','customise','customise']){
  try{await A.waitForFunction(()=>window.G&&G.S.mode==='world',undefined,{timeout:50000});await A.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());});await nav(A,v);await sleep(600);
    const st=await A.evaluate(()=>({sync:window.__edictum?.syncStatus,slow:window.__tx.filter(e=>e.ms==null||e.ms>300).slice(0,12)}));
    const t=Date.now();await A.reload();
    const ok=await A.waitForFunction(()=>window.__edictum&&window.__edictum.state==='done',undefined,{timeout:30000}).then(()=>1,()=>0);
    say('REFRESH on',v,ok?'settled':'NOT settled',(Date.now()-t)+' ms',JSON.stringify(await S0()),'before it',JSON.stringify(st));
    say('  its databases',JSON.stringify(await A.evaluate(()=>({open:window.__idb,tx:window.__tx.length,slow:window.__tx.filter(e=>e.ms==null||e.ms>300).slice(0,14)}))).slice(0,2200));
    await sleep(1500);
  }catch(e){say('REFRESH on',v,'failed',String(e.message).slice(0,200));}
}
for(const [n,p] of [['A',A],['B',B]])say(n,'left the page',String(await p.evaluate(()=>sessionStorage.getItem('probe.log')).catch(String)).slice(0,3000));
say('errors',JSON.stringify(errors.slice(0,6)));process.exit(0);
