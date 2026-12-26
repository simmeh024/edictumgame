// Real private saves, normal UI actions and a second device on the same account.
import {check,finish,until,player,open,found,nav,text,localNation,nationDoc,clearEmulators,errors,OUT} from './lib.mjs';
await clearEmulators();
const A=await player('edict desktop'),uid=await open(A);await found(A,'Deskland');
const saved=async p=>{if(!await until(async()=>{const n=await localNation(p);return n?._rev>0&&!n._dirty;},15000))throw Error('Save did not settle');};
await saved(A);
const now=Date.now();
await A.evaluate(now=>{const n=G.clone(G.S.nation);n.inbox=[{id:'robots',at:now-5000},{id:'trains',at:now-4000},{id:'bank-outage',at:now-3000},{id:'g3-drain-1',at:now-2000}];n.chain=[];n.issueClock=now;n.freq=1440;G.commit(n);G.render();},now);
await saved(A);await nav(A,'issues');
check('waiting cards have topic icons and unread labels',await A.locator('.edict-topic .hm-ic').count()===4&&await A.locator('.is-unread').count()===4);
check('pin controls are accessible siblings, not nested buttons',await A.locator('.issue-card button').count()===0&&await A.locator('.edict-pin[aria-label^="Pin "]').count()===4);
await A.selectOption('#edict-topic','tech');
check('topic filtering keeps the correct waiting edict',await A.locator('.issue-card').count()===1&&await A.locator('.issue-card').getAttribute('data-id')==='bank-outage');
await A.click('[data-act="edict-filter"][data-v="pinned"]');
check('empty filter explains that waiting edicts remain',/No edicts match/.test(await text(A,'.empty'))&&(await localNation(A)).inbox.length===4);
await A.click('.empty [data-act="edict-clear"]');
await A.click('[data-act="edict-pin"][data-id="trains"]');await saved(A);
check('pinning moves a card first without opening or answering it',await A.locator('.issue-card').first().getAttribute('data-id')==='trains'&&await A.locator('.is-unread').count()===4&&!(await localNation(A)).answered.some(x=>x.id==='trains'));
await A.click('[data-act="edict-filter"][data-v="pinned"]');
check('pinned filter includes only pinned cards',await A.locator('.issue-card').count()===1&&await A.locator('.issue-card').getAttribute('data-id')==='trains');
await A.click('[data-act="edict-clear"]');
check('the edict to decide first stands large on its own, above the others',await A.locator('.ed-first .issue-item.is-top').count()===1&&await A.locator('.ed-first .issue-card').getAttribute('data-id')==='trains'&&await A.locator('.ed-rows .issue-item').count()===3);
await A.click('.ed-first [data-act="open"]');
/* the page shows the edict first and saves that it was read a moment later (edReadNow): wait for that save */
const marked=await until(async()=>(await localNation(A)).inbox.find(x=>x.id==='trains')?.read===1,10000);await saved(A);
check('opening the next unread marks it opened without a ruling',marked&&/All Aboard/.test(await text(A,'.edict h1'))&&!(await localNation(A)).answered.some(x=>x.id==='trains'));
await A.click('[data-act="close-issue"]');
check('opened edict offers Continue reading',/Continue reading/.test(await text(A,'.issue-card[data-id="trains"]')));
const B=await player('edict phone',{vp:{width:390,height:844},dark:true,storageState:await A.ctx.storageState({indexedDB:true})});
check('phone restores same authenticated nation',await open(B)===uid);await B.waitForSelector('.layout');await nav(B,'issues');
check('read and pin flags survive normalization on another device',await B.locator('.is-opened.is-pinned').count()===1);
check('inbox states and recap data remain in private save',!((await nationDoc(uid)).shared.inbox)&&!((await nationDoc(uid)).shared.chain));
/* on a phone an edict is pinned from the edict itself: its row has no room for the pin */
await B.click('.issue-card[data-id="robots"]');await B.click('[data-act="edict-pin"][data-id="robots"]');await saved(B);await B.click('[data-act="close-issue"]');
check('idle desktop receives the phone pin without reload',await until(async()=>await A.locator('.is-pinned').count()===2,15000));
check('phone has no horizontal overflow',await B.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
/* the list is drawn again as the edict closes: looked at until it stands still, and the sizes said when it does not do */
const pins=()=>B.locator('.edict-pin:visible').evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return [b.dataset.id,r.width,r.height];}));
check('phone pin buttons meet 44px touch targets',await until(async()=>{const l=await pins();return l.length>0&&l.every(([,w,h])=>w>=44&&h>=44);},8000),JSON.stringify(await pins()));
for(const p of [A,B])await p.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
await B.screenshot({path:OUT+'/edict-inbox-390.png'});
await A.screenshot({path:OUT+'/edict-inbox-1280.png',fullPage:true});
await B.evaluate(()=>document.documentElement.dataset.density='compact');
check('compact cards keep text clear of their pin controls',await B.locator('.issue-item').evaluateAll(items=>items.every(li=>{const t=li.querySelector('.edict-topic').getBoundingClientRect(),p=li.querySelector('.edict-pin').getBoundingClientRect();return !p.width||t.right<=p.left||t.top>=p.bottom||t.bottom<=p.top;})));
await B.ctx.close(); // Remaining answer tests use one writer.
await A.click('.issue-card[data-id="g3-drain-1"]');await A.click('[data-act="answer"][data-o="1"]');await saved(A);
const parent=(await localNation(A)).answered.find(x=>x.id==='g3-drain-1'),chain=(await localNation(A)).chain.find(x=>x.id==='g3-drain-2');
check('answer schedules a follow-up with the actual chosen ruling',chain?.prior?.fx===parent.fx&&chain?.prior?.title==='Pump It Out');
await open(A);
check('queued recap survives reloading',(await localNation(A)).chain.find(x=>x.id==='g3-drain-2')?.prior?.fx===parent.fx);
// Make the real queued follow-up due. Its parent history is deliberately expired.
await A.evaluate(()=>{const n=G.clone(G.S.nation),now=Date.now();n.inbox=[];n.answered=[];n.freq=30;n.issueClock=now-30*60000;n.chain[0].at=now-1;G.commit(n);G.S.view='issues';G.render();});
await A.click('[data-act="edict-pin"][data-id="g3-drain-2"]');await saved(A);
check('arrived follow-up retains its saved recap after history expires',/single dyke/.test(await text(A,'.issue-recap'))&&/Pump It Out/.test(await text(A,'.issue-recap')));
await open(A);await nav(A,'issues');
check('arrived recap survives another reload',/single dyke/.test(await text(A,'.issue-recap')));
await A.click('.issue-card[data-id="g3-drain-2"]');
check('reading follow-up repeats the earlier ruling above the new question',/single dyke/.test(await text(A,'.edict > .issue-recap')));
await A.screenshot({path:OUT+'/edict-followup-1280.png',fullPage:true});
await A.click('[data-act="dismiss"]');await saved(A);
check('resolving a pinned/opened edict removes its occurrence',(await localNation(A)).inbox.every(x=>x.id!=='g3-drain-2'));
await A.evaluate(()=>{const n=G.clone(G.S.nation);n.inbox=[{id:'g3-drain-2',at:Date.now(),ch:1}];n.chain=[];n.issueClock=Date.now();G.commit(n);G.S.result=null;G.S.openIssue=null;G.render();});
check('a later occurrence starts unread/unpinned with an honest missing-history note',await A.locator('.is-unread:not(.is-pinned)').count()===1&&/no longer in the recent record/.test(await text(A,'.issue-recap')));
await A.ctx.close();check('no page errors',!errors.length,errors.join(' | '));await finish();
