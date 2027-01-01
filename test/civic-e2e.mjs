import path from 'node:path';
import {BASE,OUT,FS_HOST,PROJECT,check,finish,until,player,open,ready,found,openAccount,text,nav,googlePopup,nationDoc,clearEmulators,settle} from './lib.mjs';
await clearEmulators();
const A=await player('Guest recovery',{recovery:true}), uid=await open(A);
await openAccount(A);
check('sign-in offers Google, active guest session and recovery',await A.isVisible('[data-ed="google"]')&&await A.isVisible('[data-ed="guest-session"]')&&await A.isVisible('[data-ed="recover"]'));
check('sign-in hides deletion and Player ID',!await A.locator('[data-ed="delete"]').count()&&!/Player ID/.test(await text(A,'.ed-body, .ed-dlg')));
await A.keyboard.press('Escape');await A.click('[data-act="found-help"]');await A.waitForSelector('.hp-front');await A.click('.hp-tiles [href="#help/ch-acct"]');await A.waitForSelector('.hp-cards');
check('Account types is available in Help before founding',await A.locator('.hp-cards [href="#help/account-types"]').count()===1);
await A.locator('[data-act="found-help-close"]').first().click();await openAccount(A);
await A.click('[data-ed="guest-session"]');
check('missing guest session leads to recovery',await until(async()=>await A.isVisible('#ed-recovery-input')&&/No active guest nation/.test(await text(A,'.ed-msg')),15000));
await A.keyboard.press('Escape');
await found(A,'Codehaven',{newPlayer:true});
await A.waitForSelector('#ed-recovery-code',{timeout:25000});
let secret=await A.locator('#ed-recovery-code').textContent();
check('a newly saved guest nation gets a random recovery code',/^EDC-(?:[A-F0-9]{8}-){4}[A-F0-9]{8}$/.test(secret));
check('the one-time warning is explicit',/access cannot be recovered/.test(await text(A,'.ed-dlg'))&&/Anyone with the code/.test(await text(A,'.ed-dlg')));
await A.screenshot({path:path.join(OUT,'guest-recovery-code.png')});
await A.reload();await ready(A);await A.waitForSelector('#ed-recovery-code',{timeout:20000});
check('reload before acknowledgement retains the same code',await A.locator('#ed-recovery-code').textContent()===secret);
await A.click('[data-ed="recovery-link"]');
check('Link your account instead shows the linking buttons and a way back',await A.isVisible('[data-ed="google"]')&&await A.isVisible('[data-ed="email"]')&&await A.isVisible('[data-ed="recovery-code-back"]')&&!await A.locator('#ed-recovery-code').count());
await A.screenshot({path:path.join(OUT,'guest-recovery-link-instead.png')});
await A.click('[data-ed="recovery-code-back"]');
check('Back to my recovery code shows the same code again',await A.locator('#ed-recovery-code').textContent()===secret&&await A.isVisible('[data-ed="recovery-saved"]'));
let heldRecovery;
await A.route('**/europe-west1/accounts',async route=>{
 if(route.request().postDataJSON()?.data?.op==='status'&&!heldRecovery){const response=await route.fetch();heldRecovery={route,response};}
 else await route.continue();
});
await A.evaluate(()=>{G.commit(G.clone(G.S.nation));G.PG.saveSoon();});
if(!await until(()=>heldRecovery,15000))throw Error('Background recovery check did not start.');
await A.click('[data-ed="recovery-saved"]');
await heldRecovery.route.fulfill({response:heldRecovery.response});
await A.waitForTimeout(150);
check('acknowledgement wins over an in-flight background recovery check',!await A.isVisible('#ed-recovery-code'));
await A.unroute('**/europe-west1/accounts');
await openAccount(A);
check('the account panel identifies a Guest Nation and shows its Player ID',/Guest Nation/.test(await text(A,'.ed-dlg'))&&/Player ID/.test(await text(A,'.ed-dlg'))&&await A.isVisible('[data-ed="delete"]'));
check('the Guest account panel offers Sign out',await A.isVisible('[data-ed="signout"]'));
check('the Guest account panel offers recovery-key regeneration',await A.isVisible('[data-ed="recovery-regenerate"]'));
await A.click('[data-ed="recovery-regenerate"]');
check('regeneration warns that the old key stops working',/previous key stops working immediately/.test(await text(A,'.ed-dlg')));
await A.click('[data-ed="recovery-regenerate-cancel"]');
check('cancelling regeneration preserves the Guest and creates no pending rotation',await ready(A)===uid&&await A.evaluate(()=>!localStorage.getItem('edictum.recovery.rotation.'+firebase.auth().currentUser.uid)));
const previousSecret=secret;
let interrupted=false;
await A.route('**/europe-west1/accounts',async route=>{
 if(route.request().postDataJSON()?.data?.op==='regenerate'){interrupted=true;await route.fetch();await route.abort();}
 else await route.continue();
});
await A.click('[data-ed="recovery-regenerate"]');await A.click('[data-ed="recovery-regenerate-yes"]');
check('an interrupted replacement keeps its new key pending and preserves the active session',await until(async()=>/replacement is pending/.test(await text(A,'.ed-msg')),20000)&&interrupted&&await ready(A)===uid);
const pendingCode=await A.evaluate(()=>JSON.parse(localStorage.getItem('edictum.recovery.rotation.'+firebase.auth().currentUser.uid)).code);
await A.click('[data-ed="recovery-regenerate-cancel"]');await A.click('[data-ed="signout"]');await A.check('#ed-guest-code-saved');await A.click('[data-ed="signout-yes"]');
check('Guest logout stays blocked until an interrupted replacement is finished',await until(async()=>/Finish regenerating/.test(await text(A,'.ed-msg')))&&await ready(A)===uid);
await A.unroute('**/europe-west1/accounts');await A.reload();await ready(A);await A.waitForSelector('#ed-recovery-code',{timeout:25000});
secret=await A.locator('#ed-recovery-code').textContent();
check('reload finishes the same replacement without generating another key',secret===pendingCode&&secret!==previousSecret&&await ready(A)===uid);
await A.screenshot({path:path.join(OUT,'regenerated-guest-recovery-key.png')});
await A.click('[data-ed="recovery-saved"]');
const Invalid=await player('Revoked Guest key',{recovery:true});await open(Invalid);await openAccount(Invalid);await Invalid.click('[data-ed="recover"]');await Invalid.fill('#ed-recovery-input',previousSecret);await Invalid.click('[data-ed="recover-yes"]');
check('the previous key can no longer recover the nation',await until(async()=>/invalid or no longer available/.test(await text(Invalid,'.ed-msg'))));
await Invalid.ctx.close();
await openAccount(A);
await A.keyboard.press('Escape');
await A.reload();await ready(A);
await A.waitForSelector('.layout');
check('an acknowledged code is not displayed again',!await A.locator('#ed-recovery-code').count());
await until(()=>nationDoc(uid));
if(!await until(()=>A.evaluate(()=>G.S.civic?.account.kind==='guest')))throw Error('Guest eligibility did not load');
await nav(A,'assembly');
/* a guest's seat comes with the Assembly's summons after its sixth edict (assembly-summons-e2e.mjs); a linked sign-in opens it too */
check('Guest Assembly controls explain the summons, linking and the comparison',await until(async()=>await A.locator('[data-account-action="vote"] [data-act="acct-open"]').count()>0&&/summons/.test(await text(A,'[data-account-action="proposal"]'))&&await A.locator('[data-account-action="leadership"] [data-act="account-compare"]').count()===1));
await nav(A,'region');
check('a guest has the region board’s writing box, with nothing about registration',await until(async()=>await A.locator('#rmb-form #rmb-text').count()===1)&&await A.locator('[data-account-action="topic"]').count()===0);
await nav(A,'diplomacy');
check('alliance founding asks a guest for people, not for registration',/unlocks at/.test(await text(A,'main'))&&await A.locator('[data-account-action="alliance"]').count()===0);
await settle(A); // war needs a capital; founding left its place to the first edict
const D=await player('Guest neighbour');const other=await open(D);await found(D,'Nearhaven');
await until(()=>A.evaluate(id=>G.allNations().some(x=>x.id===id),other));
await A.evaluate(id=>{G.S.visit=id;G.S.view='visit';G.render();},other);
check('player wars explain registration beside the disabled action',/Registered Nation/.test(await text(A,'[data-account-action="war"]'))&&await A.locator('button[aria-describedby="account-war-requirement"]').isDisabled());
await A.evaluate(()=>{G.S.visit=G.allNations().find(x=>x.npc).id;G.render();});
check('Guest wars against computer nations keep their normal rules',await A.locator('[data-account-action="war"]').count()===0);
await A.click('.side-foot .ed-out');
check('Guest logout warns about the one-time code and requires acknowledgement',/access cannot be recovered/.test(await text(A,'.ed-dlg'))&&await A.locator('[data-ed="signout-yes"]').isDisabled());
await A.click('[data-ed="recovery-regenerate"]');await A.click('[data-ed="recovery-regenerate-cancel"]');
check('Guest logout can open regeneration and return safely without changing the key',await A.isVisible('#ed-guest-code-saved')&&await A.locator('[data-ed="signout-yes"]').isDisabled());
await A.click('[data-ed="close"]');
check('cancelling Guest logout preserves the session',await ready(A)===uid&&await A.evaluate(()=>!!G.S.nation));
/* the save refused, whichever way it goes: the server's save in one trip (op save) or the game's own transaction's permit */
await A.route('**/europe-west1/civic',route=>['authorizeSave','save'].includes(route.request().postDataJSON()?.data?.op)?route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({error:{status:'FAILED_PRECONDITION',message:'Save unavailable for this test.'}})}):route.continue());
await A.evaluate(()=>{const n=G.clone(G.S.nation);n.motto='Saved before signing out';G.commit(n);G.PG.saveSoon();});
await A.click('.side-foot .ed-out');await A.check('#ed-guest-code-saved');
await A.click('[data-ed="signout-yes"]');
check('an unsuccessful save prevents Guest logout and preserves local progress',await until(async()=>/not yet synced/.test(await text(A,'.ed-msg')),30000)&&await ready(A)===uid&&await A.evaluate(()=>G.S.nation.motto==='Saved before signing out'));
await A.unroute('**/europe-west1/civic');
await A.screenshot({path:path.join(OUT,'guest-signout-1280.png')});
await Promise.all([A.waitForNavigation({timeout:35000}),A.click('[data-ed="signout-yes"]')]);
check('Guest logout starts a fresh visitor session without deleting the nation',await ready(A)!==uid&&await until(()=>A.locator('#d-name').isVisible())&&(await nationDoc(uid))?.rec.motto==='Saved before signing out');
await openAccount(A);await A.click('[data-ed="recover"]');await A.fill('#ed-recovery-input',secret);
await Promise.all([A.waitForNavigation({timeout:20000}),A.click('[data-ed="recover-yes"]')]);await A.waitForSelector('.layout');
check('a signed-out Guest can restore the same nation using the saved code',await ready(A)===uid&&await A.evaluate(()=>G.S.nation.motto==='Saved before signing out'));

const B=await player('Mobile recovery',{vp:{width:390,height:844},recovery:true});await open(B);await openAccount(B);await B.click('[data-ed="recover"]');
await B.fill('#ed-recovery-input',secret);
await Promise.all([B.waitForNavigation({timeout:20000}),B.click('[data-ed="recover-yes"]')]);
check('recovery restores the original UID on a different device',await ready(B)===uid);
check('recovery restores the nation and its private progress',await until(()=>B.evaluate(()=>G.S.nation?.name==='Codehaven'&&!!G.S.nation.onb)));
await openAccount(B);
check('custom-token recovery remains a Guest Nation',/Guest Nation/.test(await text(B,'.ed-dlg'))&&!await B.locator('#ed-recovery-code').count());
check('mobile recovered Guests have regeneration and Sign out controls',await B.isVisible('[data-ed="recovery-regenerate"]')&&await B.isVisible('[data-ed="signout"]'));
await B.keyboard.press('Escape');await B.evaluate(()=>G.PG.sign());
check('the recovered Guest sees the charter linking suggestion',await until(()=>B.locator('.account-link-card').isVisible()));
await openAccount(B);
await googlePopup(B,'[data-ed="google"]','recovered@example.com');
check('a recovered guest can link Google without changing its UID',await ready(B)===uid&&await until(()=>B.evaluate(()=>G.S.civic?.account.kind==='registered')));
check('linked account is labelled Registered Nation',/Registered Nation/.test(await text(B,'.ed-dlg')));
check('Registered accounts do not offer Guest-key regeneration',await B.locator('[data-ed="recovery-regenerate"]').count()===0);
await B.keyboard.press('Escape');
await nav(B,'assembly');
check('a young Registered Nation sees the 24-hour explanation',/24 hours/.test(await text(B,'main'))&&!await B.locator('[data-act="asm-rejoin"]').count());
check('young Registered restrictions do not ask for Google linking again',await B.locator('[data-account-action] [data-act="acct-open"]').count()===0&&/24 hours/.test(await text(B,'[data-account-action="proposal"]')));
await B.click('#asmx-tab-prop');await B.locator('[data-account-action="proposal"] [data-act="account-compare"]').click();await B.waitForSelector('#help-account-types');
check('restricted actions open the shared mobile account comparison',await B.locator('.account-types-table tbody tr').count()===21&&await B.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
await nav(B,'nation');check('linking Google removes the post-charter linking suggestion',await B.locator('.account-link-card').count()===0);await nav(B,'assembly');
await B.screenshot({path:path.join(OUT,'registered-young-assembly-mobile.png')});
const C=await player('Former code');await open(C);await openAccount(C);await C.click('[data-ed="recover"]');await C.fill('#ed-recovery-input',secret);await C.click('[data-ed="recover-yes"]');
check('the former Guest code cannot sign into a Registered Nation',await until(async()=>/no longer works/.test(await text(C,'.ed-msg')))&&await ready(C)!==uid);
/* it says why, and how that nation signs in now: straight to the sign-in buttons */
check('it names the nation and its sign-in, never the address',/“Codehaven” now signs in with Google, so its guest recovery code no longer works\. Sign in that way instead, with “Continue with Google”\./.test(await text(C,'.ed-msg'))&&!/@/.test(await text(C,'.ed-msg')));
check('and shows the sign-in buttons instead of the code field',await C.isVisible('.ed-dlg [data-ed="google"]')&&!(await C.locator('#ed-recovery-input').count()));
await C.screenshot({path:path.join(OUT,'recovery-linked-1280.png')});

// Advance only the protected server fixture, never client JSON.founded.
const doc=await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/nations/${uid}`),raw=await doc.json();
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/accountIdentity/${uid}?updateMask.fieldPaths=nationAt&updateMask.fieldPaths=nationGeneration`,{method:'PATCH',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify({fields:{nationAt:{integerValue:String(Date.now()-2*86400000)},nationGeneration:{doubleValue:Date.parse(raw.createTime)}}})});
await B.evaluate(()=>window.dispatchEvent(new Event('edictum:linked')));
check('server age unlocks Assembly participation',await until(()=>B.evaluate(()=>G.S.civic?.account.eligible)));
check('eligible Registered Nations no longer see account restrictions',await until(async()=>await B.locator('[data-account-action]').count()===0));
await B.click('#asmx-tab-vote');
const vote=B.locator('[data-act="asm-vote"][data-v="1"]');
check('an eligible player can vote using the existing Assembly screen',await vote.count()>0);
if(await vote.count()){
 let held;
 await B.route('**/europe-west1/civic',async route=>{
  if(route.request().postDataJSON()?.data?.op==='state'&&!held){const response=await route.fetch();held={route,response};}
  else await route.continue();
 });
 await B.evaluate(()=>window.dispatchEvent(new Event('edictum:linked')));
 await until(()=>held,15000);
 await B.evaluate(()=>{let current=G.S.civic;window.staleCivicAccepted=false;Object.defineProperty(G.S,'civic',{configurable:true,get:()=>current,set:value=>{if(current?.own.v.some(v=>v.v===1)&&!value?.own.v.some(v=>v.v===1))window.staleCivicAccepted=true;current=value;}});});
 await vote.click();check('the vote is confirmed from protected records',await until(()=>B.evaluate(()=>G.S.civic?.own.v.some(v=>v.v===1))));
 if(held)await held.route.fulfill({response:held.response});
 await B.waitForTimeout(350);
 check('an older in-flight snapshot cannot roll back a confirmed vote',await B.evaluate(()=>!window.staleCivicAccepted&&G.S.civic.own.v.some(v=>v.v===1)));
 await B.unroute('**/europe-west1/civic');
}
// Past resolutions: the closed counts from the protected records (none showed: asked for with no number, it took none)
await nav(B,'assembly');
const pastShown=await B.evaluate(()=>{const c=G.S.civic;if(!c)return 'no civic';
  const lock={c:c.c-1,f:1,ti:'A test of past counts',ok:1,y:3,n:1,cat:'env',g:0,by:G.S.uid,bn:G.S.nation.name};
  G.S.civic=Object.assign({},c,{locks:[...(c.locks||[]).filter(L=>L.c!==lock.c),lock]});G.render();
  return [...document.querySelectorAll('.asm-hist li')].map(li=>li.textContent.replace(/\s+/g,' ')).join(' | ')||document.querySelector('.asm-hist, .section .empty')?.textContent||'';});
check('Past resolutions lists the closed counts',/A test of past counts/.test(pastShown)&&/Passed/.test(pastShown),pastShown.slice(0,200));
await finish();
