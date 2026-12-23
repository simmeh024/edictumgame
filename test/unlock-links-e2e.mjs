import {BASE,OUT,check,finish,until,player,open,ownSave,found,nav,text,localNation,clearEmulators,errors} from './lib.mjs';
await clearEmulators();
const settle=p=>p.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
const A=await player('unlock desktop');await open(A);await found(A,'Honourland');
const saved=async()=>{if(!await until(async()=>{const n=await localNation(A);return n?._rev>0&&!n._dirty;},15000))throw Error('Save did not settle');};
await saved();
/* founding and settling earn several achievements, each announced in a toast; which one is showing when the
   nation is ready depends on timing, so the first achievement link seen is the one followed. Hovering holds it. The
   guest's recovery-code dialog can open in between (lib.mjs closes it, which moves the mouse off the toast), and the
   toast may move on meanwhile: then the link showing next is found, hovered and followed instead. */
const achLink=()=>A.$('#toast a[href^="#achievements/"]');
let achHref='';
const followAch=async()=>{const l=await achLink(),h=l&&await l.getAttribute('href').catch(()=>'');if(!h)return false;const a=`#toast a[href="${h}"]`;
  try{await A.hover(a,{timeout:3000});await settle(A);await A.locator('#toast').screenshot({path:OUT+'/unlock-toast-1280.png',timeout:3000});await A.click(a,{timeout:3000});}catch(e){return false;}
  achHref=h;return true;};
check('new achievement toast includes its exact unlock link',!!await until(followAch,25000));
const achId=achHref.split('/')[1];
check('toast link opens and focuses the earned achievement',await until(()=>A.locator(`#ach-${achId}.on`).count())&&await A.evaluate(id=>document.activeElement?.id==='ach-'+id,achId)&&A.url().endsWith(achHref),achHref);
await A.mouse.move(0,0);await A.reload();await A.waitForSelector(`#ach-${achId}.on`);
check('achievement deep link survives refresh',await A.evaluate(id=>document.activeElement?.id==='ach-'+id,achId));
await ownSave(A);
await nav(A,'museum');await A.click('[data-act="mu-hall"][data-h="collection"]');
const ids=await A.locator('#col-stamps [data-act="col-open"]').evaluateAll(bs=>bs.map(b=>b.dataset.id));
await A.evaluate(ids=>{const n=G.clone(G.S.nation),t=Date.now()-60000;n.coll={...n.coll};for(const id of ids)n.coll[id]=t;delete n.coll['st-econ'];n.colS={...n.colS};delete n.colS.stamps;n.tly={...n.tly,'iss:econ':5,'log:flag':10};delete n.ach['odd-flag'];delete n.ach['odd-flag10'];G.commit(n);G.S.colF={own:'miss',rar:'l',set:'wild'};G.render();},ids);
await saved();await A.mouse.move(0,0);
check('museum pop-up links include the earned artefact and completed set',await until(async()=>await A.isVisible('#toast a[href="#museum/artefact/st-econ"]')&&await A.isVisible('#toast a[href="#museum/set/stamps"]'),25000));
await A.click('.bell');
check('grouped achievement notification includes every earned honour link',await A.locator('.notif-pop a[href="#achievements/odd-flag"]').count()===1&&await A.locator('.notif-pop a[href="#achievements/odd-flag10"]').count()===1);
check('artefact and completed-set notifications include exact links',await A.locator('.notif-pop a[href="#museum/artefact/st-econ"]').count()===1&&await A.locator('.notif-pop a[href="#museum/set/stamps"]').count()===1);
check('notification links are not nested inside buttons',await A.locator('.notif-pop button a').count()===0);
check('achievement links and their message share one uninterrupted notification',await A.locator('.notif-pop a[href="#achievements/odd-flag10"]').evaluate(a=>{const row=a.closest('.nt-item'),body=row?.querySelector('.nt'),title=row?.querySelector('.reward-links a')?.textContent.replace(/^View /,'').replace(/ →$/,'');return !!row&&!!body&&body.textContent.includes(title)&&parseFloat(getComputedStyle(row).borderBottomWidth)>0&&parseFloat(getComputedStyle(body).borderBottomWidth)===0&&a.getBoundingClientRect().bottom<=row.getBoundingClientRect().bottom;}));
await settle(A);await A.locator('.notif-pop').screenshot({path:OUT+'/unlock-notifications-1280.png'});
await A.click('.notif-pop a[href="#museum/artefact/st-econ"]');
check('museum link opens the earned artefact label despite old filters',await until(async()=>/Penny Ledger/.test(await text(A,'#col-d-h')))&&await A.locator('.col-sheet.own').count()===1);
check('artefact dialog receives keyboard focus',await A.evaluate(()=>document.activeElement?.classList.contains('col-x')));
await A.reload();await A.waitForSelector('.col-sheet.own');
check('artefact deep link survives refresh',/Penny Ledger/.test(await text(A,'#col-d-h')));
await A.click('.col-sheet .col-x');await A.click('.bell');await A.click('.notif-pop a[href="#museum/set/stamps"]');
check('set link opens its completed collection and reward',await until(()=>A.locator('#col-stamps.done').count())&&/Unlocked:/.test(await text(A,'#col-stamps .col-reward'))&&await A.locator('.col-set').count()===1);
check('set destination receives keyboard focus',await A.evaluate(()=>document.activeElement?.id==='col-stamps'));
await A.reload();await A.waitForSelector('#col-stamps.done');
check('set deep link survives refresh',await A.locator('.col-set').count()===1);
await A.click('.bell');await A.click('.notif-pop a[href="#achievements/odd-flag10"]');
check('grouped achievement link lands on the chosen item',await until(()=>A.locator('#ach-odd-flag10.on').count())&&await A.evaluate(()=>document.activeElement?.id==='ach-odd-flag10'));
await A.goBack();await A.waitForSelector('#col-stamps.done');
check('browser Back restores the preceding collection link',A.url().endsWith('#museum/set/stamps'));
await saved();
const B=await player('unlock phone',{vp:{width:390,height:844},dark:true,storageState:await A.ctx.storageState({indexedDB:true})});
await open(B);await B.waitForSelector('.layout');await B.click('.bell');
check('phone notifications include the same earned unlock links',await B.locator('.notif-pop a[href="#museum/set/stamps"]').count()===1);
check('phone unlock links share their notification separator',await B.locator('.notif-pop a[href="#museum/set/stamps"]').evaluate(a=>{const row=a.closest('.nt-item'),body=row?.querySelector('.nt');return !!row&&!!body&&parseFloat(getComputedStyle(row).borderBottomWidth)>0&&parseFloat(getComputedStyle(body).borderBottomWidth)===0;}));
await settle(B);await B.screenshot({path:OUT+'/unlock-notifications-390.png'});
await B.click('.notif-pop a[href="#museum/artefact/st-econ"]');
check('phone opens the exact artefact and fits its label',await until(async()=>/Penny Ledger/.test(await text(B,'#col-d-h')))&&await B.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await settle(B);await B.screenshot({path:OUT+'/unlock-artefact-390.png'});
await B.click('.col-sheet .col-x');await B.click('.bell');
// Opening a real href in a fresh tab must retain its destination, even with no page state copied.
const href=await B.locator('.notif-pop a[href="#achievements/odd-flag"]').getAttribute('href'),C=await B.ctx.newPage();
await C.goto(BASE+'/'+href);await C.waitForSelector('#ach-odd-flag.on');
check('copied notification link opens the exact unlock in a new tab',await C.evaluate(()=>document.activeElement?.id==='ach-odd-flag'));
await C.close();
await B.evaluate(ids=>{const n=G.clone(G.S.nation),t=Date.now()-1000;for(const id of ids)n.coll[id]=t;n.colS.stamps=t;n.colB=t;G.S.nation=n;G.S.notifOpen=true;G.render();},ids);
check('museum-opening notification links every backfilled artefact and completed set',await B.locator('.notif-pop a[href="#museum/set/stamps"]').count()===1&&await B.locator('.notif-pop a[href="#museum/artefact/st-misprint"]').count()===1);
await A.ctx.close();await B.ctx.close();check('no page errors',!errors.length,errors.join(' | '));await finish();
