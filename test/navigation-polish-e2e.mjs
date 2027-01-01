import {OUT,PROJECT,check,finish,sleep,until,player,open,found,nav,localNation,errors,clearEmulators} from './lib.mjs';
if(!PROJECT.startsWith('demo-'))throw Error('Navigation tests require demo emulators');
await clearEmulators();
const settle=p=>p.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
const view=async(p,v)=>{await p.waitForFunction(v=>window.G?.S.view===v&&G.UX?.UXP.route.startsWith(v),v);await settle(p);};
const move=async(p,v)=>{await nav(p,v);await view(p,v);};
const search=async(p,q,mobile=false)=>{if(mobile)await p.click('.brand-actions .ux-search-button');else await p.keyboard.press('Control+k');await p.waitForSelector('#qj-in');await p.fill('#qj-in',q);};
const result=(p,v)=>p.locator(`.qj-o[data-v="${v}"]`);
/* what a page knows of the others: whether it plays online, its region's nations are in, and the name it has for one of them */
const knows=(p,id='')=>p.evaluate(id=>{const x=id&&G.allNations().find(n=>n.id===id);return {mode:G.S.mode,why:window.__edictum?.why||'',region:G.LAND().worldHeardAt()>0,nations:Object.keys(G.S.world||{}).length,ownSave:G.S.ownIn===true,name:x?x.n?.name||'':null,pageAge:Math.round(performance.now()/1000)};},id).catch(e=>({error:String(e.message).slice(0,120)}));
/* until it does. A refreshed page can start in this browser only and load itself again about 36 s later (src/shim.js, goOffline
   and lateOnline; CI, 24 to 27 Dec 2026): it knows no other nation till then, and what was typed in its search is lost. So a
   minute, and a miss says what the page knew */
const online=async(p,label,id='',name='')=>{const t=Date.now(),ok=await until(async()=>{const k=await knows(p,id);return k.mode==='world'&&k.region&&(!id||k.name===name);},60000);return check(label,ok,ok?Math.round((Date.now()-t)/1000)+' s':JSON.stringify(await knows(p,id)));};
/* the guest recovery dialog takes focus when it opens, so it is acknowledged before any focus is checked */
const A=await player('navigation desktop',{recovery:true}),uid=await open(A);await found(A,'FindersUnion');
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
check('a list down the side names the sections under their groups, with how much of each is held',await A.$$eval('.cz-go',b=>b.length>=6&&b.every(x=>document.getElementById('cz-sec-'+x.dataset.v)))&&JSON.stringify(await A.$$eval('.cz-rail-g',g=>g.map(x=>x.textContent)))===JSON.stringify(['Symbols of state','Places and people','Your pages','Paperwork','Everything'])&&/held/.test(await A.locator('#cz-go-b .cz-go-n').textContent())&&!await A.locator('#cz-tab-look').isVisible());
await A.click('#cz-go-b');check('a click in the list shows that section alone, and the address says so',await shownSecs(A)==='cz-sec-b'&&await A.evaluate(()=>location.hash)==='#customise/banner');
await A.focus('#cz-go-b');await A.keyboard.press('ArrowDown');check('arrow keys move down the list',await shownSecs(A)==='cz-sec-n'&&await A.evaluate(()=>document.activeElement?.id)==='cz-go-n');await A.click('#cz-go-b');
await move(A,'nation');await move(A,'customise');check('the section is remembered when returning',await A.locator('#cz-sec-b').isVisible());
await A.reload();await A.waitForSelector('.layout');await view(A,'customise');check('and after a refresh',await A.locator('#cz-sec-b').isVisible());
await online(A,'the refreshed page is online, with its region');await view(A,'customise');
await A.fill('#cz-q','money');await A.click('[data-act="cz-open"][data-id="cz-sec-c"]');await sleep(200);check('a section found by searching Customise opens in its tab',await A.locator('#cz-sec-c').isVisible()&&!await A.locator('#cz-sec-b').isVisible());
await A.evaluate(()=>window.scrollTo(0,800));await sleep(250);const position=await A.evaluate(()=>window.scrollY);
await move(A,'map');await A.evaluate(()=>{Object.assign(G.S.mapViews.main,{z:6,cx:G.MAP.W*.55,cy:G.MAP.H*.45});G.render();});await settle(A);
const mapBefore=await A.evaluate(()=>({...G.S.mapViews.main}));await A.goBack();await view(A,'customise');
check('browser Back restores the previous scroll position',await A.evaluate(y=>Math.abs(window.scrollY-y)<10,position));
await move(A,'map');check('map zoom and centre are preserved across navigation',await A.evaluate(v=>Math.abs(G.S.mapViews.main.z-v.z)<.001&&Math.abs(G.S.mapViews.main.cx-v.cx)<.001&&Math.abs(G.S.mapViews.main.cy-v.cy)<.001,mapBefore));
await move(A,'stats');await A.click('[data-act="st-grp"][data-g="eco"]');await A.click('[data-act="st-tab"][data-k="economy"]');await move(A,'cities');await A.goBack();await view(A,'stats');
check('browser Back restores the selected statistics tab',await A.evaluate(()=>G.S.statsTab==='economy'));
const B=await player('navigation neighbour'),uidB=await open(B);await found(B,'OtherHarbor');
await online(A,'the first player’s page knows the new nation by name',uidB,'OtherHarbor');
await search(A,'OtherHarbor');{const there=await until(async()=>await result(A,'nation:'+uidB).count()===1,3000);check('known nations appear in search',there,there?'':JSON.stringify({...await knows(A,uidB),...await A.evaluate(()=>({typed:document.querySelector('#qj-in')?.value,list:[...document.querySelectorAll('#qj-list li')].slice(0,8).map(l=>(l.dataset.v||'')+' '+l.textContent.slice(0,40))})),errors:errors.slice(-3)}));}
await result(A,'nation:'+uidB).click();await view(A,'visit');
check('nation search opens the correct visitor page and address',await A.evaluate(id=>G.S.visit===id,uidB)&&A.url().endsWith('#visit/'+uidB));
await A.click(`[data-act="st-open"][data-id="${uidB}"]`);await view(A,'stats');
check('targeted statistics links override remembered context',await A.evaluate(id=>G.S.statsFor===id&&G.S.statsTab==='overview',uidB));
await A.goBack();await view(A,'visit');await A.goBack();await view(A,'stats');
check('Back separates the player’s own statistics from a visitor’s',await A.evaluate(()=>(!G.S.statsFor||G.S.statsFor===G.myId())&&G.S.statsTab==='economy'));
const city=await A.evaluate(()=>({c:G.S.nation.cities[0].c,name:G.S.nation.capital,id:G.S.nation.cities[0].id}));
await search(A,city.name);check('known city names appear in search',await result(A,'city:'+city.c).count()===1);await result(A,'city:'+city.c).click();await view(A,'cities');
check('own-city search opens the selected city’s plans',await A.locator(`#city-${city.id} .cat-wrap`).isVisible()&&await A.evaluate(id=>G.S.cityOpen===id,city.id));
/* empty stores; set again while waiting: the record saved a moment before can come back from the server and put the
   stores back, and then the Warehouse's iron (20) is met and has no trade link (CI, 4 Dec: a 30 s wait for the link) */
const empty=()=>A.evaluate(()=>{const n=G.clone(G.S.nation);n.stock=Object.fromEntries(['food','timber','iron','oil','goods'].map(r=>[r,0]));n.stockAt=Date.now();n._stockSet=true;G.commit(n);G.render();});
const warehouse=A.locator('.opt').filter({has:A.locator('[data-act="ct-build"][data-k="warehouse"]')});
const tradeLink=warehouse.locator('[data-act="ux-resource"][data-r="iron"]');
await empty();await settle(A);
await until(async()=>{if(await tradeLink.count()&&/0\//.test(await warehouse.locator('.ux-requirements').textContent()))return true;await empty();await settle(A);return false;},15000);
check('missing materials show available and required quantities',/0\//.test(await warehouse.locator('.ux-requirements').textContent())&&await warehouse.locator('[data-act="ct-build"]').isDisabled());
const need=await tradeLink.getAttribute('data-need');await tradeLink.click();await view(A,'trade');
check('a missing material opens a contextual trade shortcut',(await A.locator('.ux-resource-notice').textContent()).includes('iron')&&(await A.locator('.ux-resource-notice').textContent()).includes(need));
await A.click('[data-act="ux-material-back"]');await view(A,'cities');
check('returning from requirements keeps the selected city and spends nothing',await A.locator(`#city-${city.id} .cat-wrap`).isVisible()&&(await localNation(A)).cities[0].b.length===0);
await move(A,'customise');await A.click('.cz-count');await A.click('#cz-ck-title');await A.click('#cz-cf-locked');const locked=A.locator('#cz-sec-k .cz-ci [data-act="ux-unlock"]:text-is("View achievement")').first(),unlockId=await locked.getAttribute('data-id');
const unlockTarget=await A.evaluate(id=>G.UX.uxUnlockInfo(id).target,unlockId),flagBefore=JSON.stringify((await localNation(A)).flag);await locked.click();await view(A,'achievements');
check('locked designs link to the exact unearned achievement',await A.locator(unlockTarget).isVisible()&&await A.evaluate(()=>G.S.achF==='all'));
check('viewing a requirement does not apply the locked design',JSON.stringify((await localNation(A)).flag)===flagBefore&&await A.locator('button button').count()===0);
await search(A,'<img onerror=bad>');check('search treats unknown input as text',await A.locator('.qj-none').count()===1&&await A.locator('.qj-none img').count()===0);await A.keyboard.press('Escape');
/* Customise around the Studios (19 Nov 2026): the Studio cards, Map, Match my flag, the Studios' search, the switcher, drafts, pencils */
await move(A,'customise');
check('Customise opens with a card for each Studio, each showing the design as it is',await A.locator('#cz-studios .cz-stc').count()===9&&await A.locator('#cz-studios .cz-stc-flag svg').count()>0);
/* the Anthem Studio's card (5 Dec 2026, anthem-page.mjs) is locked until its edict, and the other Studios' bars do not offer it yet */
check('the Anthem Studio waits, locked, for its edict',await A.locator('#cz-studios .cz-stc-anthem.lk').count()===1);
/* Par Pari's Card Studio (31 Dec 2026, par-pari-e2e.mjs opens it): locked until Vellum, and not in the other Studios' menu before */
check('the Card Studio stands last, locked until Vellum, with a card’s back on it',await A.locator('#cz-studios .cz-stc:last-child.cz-stc-cards.lk svg:not(.cz-lock)').count()===1&&/Vellum/.test(await A.locator('.cz-stc-cards .cz-stc-s').textContent()));
check('Finery is gone and Map is a section of its own',!(await A.$('#cz-sec-z'))&&!!(await A.$('#cz-go-g')));
await A.click('#cz-go-g');check('Map holds the colour of the land, the capital marker and the land',await A.locator('#cz-sec-g .cz-mapc').isVisible()&&!!(await A.$('#cz-sec-g #cz-kr-pn'))&&!(await A.$('#cz-sec-b #cz-kr-pn')));
await A.click('#cz-sec-g .cz-mapc [data-act="mlk-mc"][data-val="#D1495B"]');check('a map colour is worn at once',await until(async()=>(await localNation(A)).mapc==='#D1495B'));
await A.click('[data-act="cz-undo"]');check('and Undo takes it back',await until(async()=>!(await localNation(A)).mapc));
await A.click('[data-act="cz-match"]');check('Match my flag gives the arms and the passport the flag’s colours',await until(async()=>{const n=await localNation(A);return !!(n.cz&&n.cz.a&&Array.isArray(n.cz.a.t)&&n.pp&&n.pp.c&&n.pp.c.col);}));
await A.fill('#cz-q','cross');check('the search finds what the Studios offer',await until(async()=>(await A.locator('.cz-res-stl [data-act="st-find"]').count())>0));
await A.locator('.cz-res-stl [data-act="st-find"]').first().click();check('and opens that Studio there',await until(()=>A.locator('#fg-st').isVisible()));
check('every Studio’s bar can open the others',await A.locator('#fg-st .cst-swsel option').count()===5&&await A.locator('#fg-st .cst-swsel option:is([value="anthem"],[value="cards"])').count()===0);
await A.selectOption('#fg-st .cst-swsel','arms');check('the switch closes one Studio and opens the other',await until(async()=>await A.locator('#ar-st').isVisible()&&!(await A.locator('#fg-st').isVisible())));
await A.evaluate(()=>{const b=[...document.querySelectorAll('#ar-st [id^="as-s-"]')].find(x=>x.localName==='button'&&!x.classList.contains('on')&&!x.classList.contains('locked'));if(b)b.click();});await sleep(300);
await A.click('#as-close');await A.fill('#cz-q','');await sleep(300);
check('unsaved arms wait as a draft, and the card says so',await until(()=>A.locator('#cz-studios .cz-stc-arms.draft').isVisible()));
await A.click('#cz-studios .cz-stc-arms');check('opened again, the Arms Studio has the draft back',await until(()=>A.locator('#ar-st [data-ars="discard"]:not([disabled])').isVisible()));
await A.click('#as-close');
await move(A,'nation');check('the own nation page has pencils on the flag and the banner',await A.locator('.hero .hero-pen-flag').isVisible()&&await A.locator('.hero .hero-pen-banner').isVisible());
await A.click('.hero .hero-pen-flag');check('the flag’s pencil opens the Flag Studio',await until(()=>A.locator('#fg-st').isVisible()));await A.keyboard.press('Escape');await sleep(200);
const C=await player('navigation phone',{vp:{width:390,height:844},storageState:await A.ctx.storageState({indexedDB:true})});await open(C);await C.waitForSelector('.layout');await view(C,'nation');
check('phone search remains beside the notification bell',await C.locator('.brand-actions .bell + .ux-search-button').isVisible()&&await C.locator('.ux-search-button').count()===1);await C.screenshot({path:OUT+'/navigation-compact-390.png'});await search(C,'flag layers',true);await result(C,'focus:flag').click();await view(C,'customise');
check('phone search leads to the Flag Studio button',await C.locator('#cz-sec-e [data-fst="open"]').isVisible());
await move(C,'map');await C.goBack();await view(C,'customise');
await search(C,'flag layers',true);await result(C,'focus:flag').click();await view(C,'customise');
check('a second search lands there again',await C.locator('#cz-sec-e [data-fst="open"]').isVisible());
await move(C,'customise');check('on a phone Customise opens on the list of sections, in their groups',await C.locator('#cz-go-s').isVisible()&&await C.locator('.cz-rail').isVisible()&&await shownSecs(C)===''&&await C.evaluate(()=>location.hash)==='#customise');
await C.click('#cz-go-s');check('and a section opens alone, with the way back',await shownSecs(C)==='cz-sec-s'&&await C.locator('.cz-back').isVisible()&&!await C.locator('.cz-rail').isVisible());
await move(C,'nation');await C.click('#nv-tab-laws');
check('on a phone the Nation page’s tabs take the place of its section menu: Laws holds Recent legislation',await until(()=>C.evaluate(()=>[...document.querySelectorAll('#main h2')].some(h=>/Recent legislation/.test(h.textContent))),3000)&&!await C.$('#ux-section-select')&&await C.locator('#nv-tab-laws[aria-selected="true"]').isVisible());
/* Settings has tabs of its own instead of the section menu */
await move(C,'settings');check('Settings has no section menu or fold controls',!await C.$('#ux-section-select')&&!await C.$('.ux-fold-toggle'));
await C.click('#sg-tab-nation');await C.fill('#s-lang','Finderlish');await C.keyboard.press('Control+k');await C.waitForSelector('#qj-in');await C.keyboard.press('Escape');
const draftBack=async()=>({value:await C.inputValue('#s-lang'),focus:await C.evaluate(()=>document.activeElement?.id||document.activeElement?.tagName),saved:(await localNation(C)).lang||''});
{const d=await draftBack();check('search can open from an editor and return without losing its draft',d.value==='Finderlish'&&d.focus==='s-lang'&&!d.saved,JSON.stringify(d));}
/* the page drawn again while the search is open (a snapshot or a server's answer landing) puts a new field in place of
   the one the player came from: focus goes back to the new one (once lost on CI, when a civic answer redrew Settings) */
await C.keyboard.press('Control+k');await C.waitForSelector('#qj-in');
await C.evaluate(()=>{const o=document.getElementById('s-lang'),c=o.cloneNode(true);c.value=o.value;o.replaceWith(c);});
await C.keyboard.press('Escape');
{const d=await draftBack();check('and so it does when the page was drawn again meanwhile',d.value==='Finderlish'&&d.focus==='s-lang'&&!d.saved,JSON.stringify(d));}
await C.evaluate(()=>{document.querySelector('#toast')?.style.setProperty('visibility','hidden');document.activeElement?.blur();});await C.screenshot({path:OUT+'/navigation-sections-390.png'});
check('navigation controls fit a phone',await C.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
await search(C,'currency',true);await C.screenshot({path:OUT+'/navigation-search-390.png'});await C.keyboard.press('Escape');
await move(A,'cities');await A.evaluate(()=>document.querySelector('#toast')?.style.setProperty('visibility','hidden'));await warehouse.scrollIntoViewIfNeeded();await A.screenshot({path:OUT+'/navigation-requirements-1280.png'});
check('no page errors',errors.length===0,errors.join('; '));await finish();
