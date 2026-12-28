/* ───────── the Forbidden Reach: the role and the Ministry's letter (8 December 2026) ─────────
   The Forbidden Reach is a private test region where Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii, is
   built and tried before anyone else sees it (docs/forbidden-reach.md). Part 0, PR 1: an admin gives a player the
   Forbidden Reach role on the player's page in the admin portal (Staff tools › Roles, beside moderator and ambassador)
   and takes it away there or from Admin portal › Forbidden Reach, which lists the holders (functions/forbidden.js: the
   claim fr and frRole/{uid}). The holder's game knows from the sign-in token it already fetches on every load (S.frRole,
   user.frRole()); only then does it listen to frRole/{uid}, so a player without the role reads nothing more, and taking
   the role away closes everything here at once, in an open tab too.
   A holder gets a sealed letter from The Ministry of Secret Development (an office of their letters, there for them
   alone), in English or French, with the rules; "I understand" under it stamps frRole/{uid}.ok, once. Their menu has
   the page #forbidden: the rules again, and the way in, locked until "I understand" and, until the test nations of a
   later PR, not open yet. Without the role there is no menu entry, no letter and no office in Settings › Letters, and
   the page itself goes back to the nation. The region is nowhere in REGIONS, so no picker, list, count or ranking of the
   real world can name it.
   Part 0, PR 5 adds the region itself: REGION_FR, kept out of REGIONS, with its geography, its map generated in the
   page and its first computer nations, and the way an admin observes it from this page (fbrObsSection). */
/* the region's id, as functions/forbidden.js FR_REGION and functions/ca-gate.js CA_REG have it */
const FBR_REG='forbidden';
const FBR={uid:'',live:null,doc:null,ackBusy:false,ackErr:'',adm:null,busy:false,err:'',ask:'',act:'',roleBusy:false,roleMsg:'',roleFor:'',goBusy:false,goErr:''};
const fbrFr=()=>uiLang()==='fr';
/* the holder: the claim on this load's token, and their record still there once read; never while an admin views
   another player's game, or a tab observes another region */
function fbrHolds(){return !!S.frRole&&FBR.live!==false&&!PV&&!OBS;}
/* the page: the holder, an admin, and this tab while it is in the Reach itself (the test account holds no role) */
function fbrMay(){return fbrHolds()||FR_IN||!!S.isOwner&&!PV;}
/* “I understand”, as the server has it. Not while the press is still on its way there (ackBusy): this browser's
   own copy of the record carries an estimated time for it the moment the button is pressed (src/shim.js, snapshots
   read with serverTimestamps: 'estimate'), and the way in asks the server again, which refuses until the record is
   really stamped. */
const fbrOk=()=>fbrHolds()&&!FBR.ackBusy&&!!(FBR.doc&&FBR.doc.ok);
/* the rules, in the letter and on the page (the owner's draft, 8 December 2026) */
const FBR_TX={
  en:{rules:[['No screenshots.','The only pictures that leave the Reach are the ones sent with the Report a bug button, and they come only to us.'],
    ['No sharing.','Nothing you see in the Reach is mentioned in chat, on Discord, on social media or anywhere else, until the Ministry announces it.'],
    ['Nothing is final.','What you see may change or vanish, and all you build there is wiped at the end. Your own nation is untouched.'],
    ['Report everything.','The Report a bug button is on every page. It takes a picture of your screen and adds technical details about your device and the game, so we can find the fault. You can see exactly what is sent before you send it.']],
    ends:'Breaking these rules ends your access.'},
  fr:{rules:[['Aucune capture d’écran.','Les seules images qui quittent les Confins sont celles envoyées avec le bouton Signaler un bug, et elles ne parviennent qu’à nous.'],
    ['Aucun partage.','Rien de ce que vous voyez dans les Confins n’est évoqué dans le chat, sur Discord, sur les réseaux sociaux ni ailleurs, tant que le ministère ne l’a pas annoncé.'],
    ['Rien n’est définitif.','Ce que vous voyez peut changer ou disparaître, et tout ce que vous y bâtissez est effacé à la fin. Votre propre nation n’est pas touchée.'],
    ['Signalez tout.','Le bouton Signaler un bug se trouve sur chaque page. Il prend une image de votre écran et y joint des détails techniques sur votre appareil et sur le jeu, pour que nous trouvions la panne. Vous voyez exactement ce qui est envoyé avant de l’envoyer.']],
    ends:'Enfreindre ces règles met fin à votre accès.'}};
function fbrLetter(n,fr=fbrFr()){
  const T=FBR_TX[fr?'fr':'en'],nm=String(n&&n.name||''),rules=T.rules.map(([h,b],i)=>`${i+1}. ${h} ${b}`).join('\n\n');
  return fr?`LE MINISTÈRE DU DÉVELOPPEMENT SECRET
Classifié. Réservé au destinataire.

Au dirigeant de ${nm},

Le ministère vous a choisi pour un programme confidentiel. Une région qui ne figure sur aucune carte, les Confins interdits, vous est désormais ouverte. Vous y trouverez l’opération Citadel Ares, avec ses œuvres sœurs Pax Aeterna et Doctrina Imperii : des entreprises d’État que le monde ne connaît pas encore.

Nous vous demandons de tout essayer, de casser ce qui peut l’être, et de nous le dire.

LES RÈGLES DES CONFINS

${rules}

${T.ends}

Pour passer de votre nation aux Confins, utilisez l’interrupteur en haut de l’écran.

Cette lettre ne s’autodétruira pas, mais faites comme si.

Par ordre du ministre,
Le ministère du Développement secret`:`THE MINISTRY OF SECRET DEVELOPMENT
Classified. For the addressee only.

To the leader of ${nm},

The Ministry has chosen you for a confidential programme. A region that appears on no map, the Forbidden Reach, is now open to you. In it you will find Operation Citadel Ares, with its sister works Pax Aeterna and Doctrina Imperii: undertakings of state not yet announced to the world.

You are asked to try everything, break what can be broken, and tell us.

THE RULES OF THE REACH

${rules}

${T.ends}

To go between your nation and the Reach, use the switch at the top of the screen.

This letter will not self-destruct, but please act as if it might.

By order of the Minister,
The Ministry of Secret Development`;
}
/* the Ministry: an office of the holder's letters, and of nobody else's (nor of their Settings › Letters) */
const FBR_OFFICE={name:'The Ministry of Secret Development',chip:'Classified',go:['forbidden','Open the Forbidden Reach'],
  note:'The Ministry writes only to the testers of the Forbidden Reach, and does not answer letters.',
  about:'Writes to the testers of the Forbidden Reach: the rules of the Reach.',
  seal:dmSeal('#26212d','#c9a85a','<circle cx="12" cy="8.5" r="3.6"/><path d="M10.4 11.6 9.3 19.5h5.4l-1.1-7.9"/>')};
function fbrOffice(){if(fbrHolds())OFFICES['office-secret']=FBR_OFFICE;else delete OFFICES['office-secret'];}
/* the role again from a fresh token, when the record comes or goes */
function fbrRefresh(){
  try{Promise.resolve(window.claude.use('user')).then(u=>u&&typeof u.frRefresh==='function'?u.frRefresh():null)
    .then(v=>{if(typeof v==='boolean'&&v!==!!S.frRole){S.frRole=v;fbrOffice();render();}},()=>{});}catch(e){}
}
/* the role taken away: the page, the letter and the menu entry go at once */
function fbrClosed(){
  if(S.msgPeer==='office-secret')S.msgPeer=null;
  if(S.view==='forbidden')go('nation');
  fbrRefresh();
}
/* the holder's own record, listened to only by a holder */
function fbrListen(){
  if(!S.frRole||PV||OBS||!S.db||!S.uid||FBR.uid===S.uid)return;
  FBR.uid=S.uid;
  try{S.db.collection('frRole').doc(S.uid).as('reach.role').onSnapshot(s=>{
    const was=FBR.live;FBR.live=!!s.exists;FBR.doc=s.exists?(s.data()||{}):null;fbrOffice();
    if(was!==false&&!FBR.live)fbrClosed();
    else if(FBR.live&&!S.frRole)fbrRefresh();
    render();
  },()=>{FBR.uid='';});}catch(e){FBR.uid='';}
}
DM_SOURCES.push(n=>{fbrListen();fbrOffice();const d=FBR.doc;
  return fbrHolds()&&d&&d.t?[{peer:'office-secret',t:Math.min(d.t,Date.now()),x:fbrLetter(n)}]:[];});
/* "I understand", under the letter and on the page: once, at the server's time (firestore.rules) */
function fbrAckHTML(){
  const d=FBR.doc||{},fr=fbrFr();
  if(d.ok)return `<p class="hint fbr-ack-done" data-no-tr>${fr?`Vous avez appuyé sur « J’ai compris » le ${esc(fmtDate(d.ok))}.`:`You pressed “I understand” on ${esc(fmtDate(d.ok))}.`}</p>`;
  return `<div class="row fbr-ack" data-no-tr><button type="button" class="btn" data-act="fbr-ack"${FBR.ackBusy?' disabled':''}>${fr?'J’ai compris':'I understand'}</button></div>${FBR.ackErr?`<p class="err" role="alert">${esc(FBR.ackErr)}</p>`:''}`;
}
async function fbrAck(){
  if(!fbrHolds()||FBR.ackBusy||!FBR.doc||FBR.doc.ok)return;
  FBR.ackBusy=true;FBR.ackErr='';render();
  try{await S.db.collection('frRole').doc(S.uid).merge({ok:1});}
  catch(e){FBR.ackErr=(fbrFr()?'Cela n’a pas fonctionné : ':'That did not work: ')+((e&&(e.message||e.code))||'unknown error');}
  FBR.ackBusy=false;render();
}
messagesView=(f=>function(){const h=f.apply(this,arguments);
  return S.msgPeer==='office-secret'&&fbrHolds()&&FBR.doc?h.replace('<p class="hint dm-note">',fbrAckHTML()+'<p class="hint dm-note">'):h;})(messagesView);
function fbrView(){
  if(!fbrMay()){
    /* nothing to see: once the token is read, back to the nation (before it, nothing at all) */
    if(S.frRole!==undefined)setTimeout(()=>{if(S.view==='forbidden'&&!fbrMay())go('nation');},0);
    return '<div class="empty fbr-none" aria-busy="true"></div>';
  }
  const fr=fbrFr(),T=FBR_TX[fr?'fr':'en'],holder=fbrHolds(),ok=fbrOk(),w=(en,f)=>fr?f:en;
  const intro=FR_IN?w('You are in the Forbidden Reach, a region that appears on no map, where Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii, is tried before the world hears of it. The nation you play here is a test nation of the Reach: it is kept in the Reach’s own records, counts nowhere in the world, and your own nation is untouched and waiting for you.',
      'Vous êtes dans les Confins interdits, une région qui ne figure sur aucune carte, où l’opération Citadel Ares, avec Pax Aeterna et Doctrina Imperii, est mise à l’épreuve avant que le monde n’en entende parler. La nation que vous jouez ici est une nation d’essai des Confins : elle reste dans les registres des Confins, ne compte nulle part dans le monde, et votre propre nation n’est pas touchée et vous attend.')
    :holder?w('A region that appears on no map, where Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii, is tried before the world hears of it. You hold the Forbidden Reach role, and the Ministry of Secret Development has written to you.',
      'Une région qui ne figure sur aucune carte, où l’opération Citadel Ares, avec Pax Aeterna et Doctrina Imperii, est mise à l’épreuve avant que le monde n’en entende parler. Vous détenez le rôle des Confins interdits, et le ministère du Développement secret vous a écrit.')
    :'The private test region of Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii. Players who hold the Forbidden Reach role see this page, with the rules and the way in, and get the Ministry of Secret Development’s letter.';
  return `<header class="vh" data-no-tr><p class="eyebrow">${w('Classified','Classifié')}</p><h1>${w('The Forbidden Reach','Les Confins interdits')}</h1>
    <p>${intro}${holder&&FBR.doc?` <button type="button" class="linkish" data-act="fbr-letter">${w('Read the Ministry’s letter','Lire la lettre du ministère')}</button>`:''}</p></header>
    <section class="section fbr-rules" aria-labelledby="fbr-rules-h" data-no-tr><h2 class="h2" id="fbr-rules-h">${w('The rules of the Reach','Les règles des Confins')}</h2>
    <ol class="fbr-list">${T.rules.map(([h,b])=>`<li><b>${esc(h)}</b> ${esc(b)}</li>`).join('')}</ol><p><b>${esc(T.ends)}</b></p>
    ${holder&&FBR.doc?fbrAckHTML():''}</section>
    <section class="section fbr-enter" aria-labelledby="fbr-enter-h" data-no-tr><h2 class="h2" id="fbr-enter-h">${FR_IN?w('Where you are','Où vous êtes'):w('The way in','L’entrée')}</h2>
    ${FR_IN?`<p>${w('Nothing here is final: what you see may change or vanish, and all you build is wiped at the end. Report everything you find.','Rien ici n’est définitif : ce que vous voyez peut changer ou disparaître, et tout ce que vous bâtissez sera effacé à la fin. Signalez tout ce que vous trouvez.')}</p><p class="hint fbr-fade">${w('Nothing fades in here either: a test nation left standing is waiting for you whenever you come back to it, and the days you spend in the Reach count for your own nation as well, so it stays awake while you test.','Rien ne s’endort ici non plus : une nation d’essai laissée en place vous attend quand vous y revenez, et les jours passés dans les Confins comptent aussi pour votre propre nation, qui reste donc éveillée pendant vos essais.')}</p>${S.frAdmin?`<p class="hint fbr-adm">${w('Your test account is an admin’s own, so the Reach’s own tools are yours in here, and nowhere else.','Votre compte d’essai est celui d’un administrateur : les outils des Confins vous appartiennent ici, et nulle part ailleurs.')}</p>`:''}<div class="row"><button type="button" class="btn" data-act="fbr-leave"${FBR.goBusy?' disabled':''}>${FBR.goBusy?w('One moment…','Un instant…'):w('Return to my own nation','Retourner à ma propre nation')}</button><span class="hint">${w('Your own nation is waiting as you left it.','Votre propre nation vous attend telle que vous l’avez laissée.')}</span></div>`
    :`<p>${holder&&!ok?w('The way in opens once you press “I understand”.','L’entrée s’ouvre une fois que vous avez appuyé sur « J’ai compris ».'):holder?w('The Ministry opens the Reach to you here. Your own nation stays as it is, and you come back to it from the page in there.','Le ministère vous ouvre les Confins ici. Votre propre nation reste telle quelle, et vous y revenez depuis la page là-bas.'):w('The Forbidden Reach is entered by its testers from this page.','Les Confins interdits sont ouverts à leurs testeurs depuis cette page.')}</p>
    <div class="row"><button type="button" class="btn" data-act="fbr-enter"${holder&&ok&&!FBR.goBusy?'':' disabled'} aria-describedby="fbr-soon">${FBR.goBusy?w('One moment…','Un instant…'):w('Enter the Forbidden Reach','Entrer dans les Confins interdits')}</button><span class="hint" id="fbr-soon">${holder&&!ok?w('Press “I understand” first','Appuyez d’abord sur « J’ai compris »'):holder?w('A test nation of your own, in the Reach','Une nation d’essai à vous, dans les Confins'):'Only a holder of the role enters'}</span></div>`}
    ${FBR.goErr?`<p class="err" role="alert">${esc(FBR.goErr)}</p>`:''}
    ${!holder&&!FR_IN?`<p class="hint">You see this page as an admin. <button type="button" class="linkish" data-act="go" data-v="admin-forbidden">The holders, in the admin portal</button>.</p>`:''}</section>`;
}
/* The way in and the way home (part 0, PR 6). Entering asks the server for a token for this player's test account and
   signs it in on a second Firebase app, so their own session is never signed out (src/shim.js frEnterGo); leaving ends
   that test session. Each one reloads the tab, into the Reach or back into their own nation. */
function fbrGo(how){
  if(FBR.goBusy||(how==='frEnter'?FR_IN||!fbrOk():!FR_IN))return;
  frSwapKeep();
  if(how==='frEnter')frSeedKeep();
  FBR.goBusy=true;FBR.goErr='';render();
  Promise.resolve(window.claude.use('user')).then(u=>u&&typeof u[how]==='function'?u[how]():Promise.reject(new Error('this browser is not ready')))
    .then(()=>{},e=>{FBR.goBusy=false;
      FBR.goErr=(fbrFr()?'Cela n’a pas fonctionné : ':'That did not work: ')+((e&&(e.message||e.code))||'unknown error');render();});
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fbr-enter"],[data-act="fbr-leave"],[data-act="fbr-swap"]');if(!el)return;
  const a=el.dataset.act;
  fbrGo(a==='fbr-enter'||a==='fbr-swap'&&el.dataset.v==='fr'?'frEnter':'frLeave');});
/* the watermark's switch (Settings › Account, in a test session): this device only, like the other display switches */
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.act!=='sg-fr-mark')return;
  try{localStorage.setItem(FR_MARK_KEY,t.checked?'1':'0');}catch(err){}render();});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fbr-ack"],[data-act="fbr-letter"]');if(!el||!fbrHolds())return;
  if(el.dataset.act==='fbr-ack'){fbrAck();return;}
  dmSetPeer('office-secret');go('messages');});
EXT_PAGES.push('forbidden');
NAV_LABELS.forbidden='Forbidden Reach';
NAV_WORDS.forbidden='forbidden reach test region classified ministry secret development';
NAV_ICONS.forbidden=NAV_SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>');
VIEWS_EXT.forbidden=()=>fbrView();
for(const [k,v] of Object.entries({'Forbidden Reach':'Confins interdits','The Ministry of Secret Development':'Le ministère du Développement secret','Classified':'Classifié','Open the Forbidden Reach':'Ouvrir les Confins interdits'}))if(!(k in FR_UI))FR_UI[k]=v;
/* in the menu and the page search for the holder and the admin only */
/* and the tester tools' page (game/parts/js/2026-12-11-reach-tester-tools.js; PR 12) is in it only for an admin's own test account, in the Reach */
{const base=navGroups;navGroups=function(){fbrListen();fbrOffice();const g=base.apply(this,arguments),fr=fbrMay(),tl=typeof frtMay==='function'&&FR_IN&&frtMay();if(fr&&tl)return g;return g.map(x=>({...x,items:x.items.filter(([v])=>(fr||v!=='forbidden')&&(tl||v!=='frtools'))})).filter(x=>x.items.length);};}

/* ── the player's page in the admin portal: the role, beside the others (Staff tools › Roles) ── */
function fbrRoleTile(p){
  if(!S.isOwner||!p||!p.uid)return '';
  if(FBR.roleFor!==p.uid){FBR.roleFor=p.uid;FBR.roleMsg='';}
  const a=p.account||null,on=!!(a&&a.fr),u=esc(p.uid);
  const why=on?'':!a?'No account stands behind this nation.':a.kind!=='registered'?'Only a registered nation can hold it: this player has no linked sign-in.':!p.exists?'This player has no nation just now.':p.banned?'This player is banned.':'';
  const sw=`<button type="button" role="switch" class="adp-sw" aria-checked="${on}" data-act="fbr-role" data-v="${on?'off':'on'}" data-id="${u}"${FBR.roleBusy||why?' disabled':''}><span class="u-sr">${on?'Take the Forbidden Reach role away':'Give the Forbidden Reach role'}</span></button>`;
  return `<div class="adp-role fbr-role"><p class="adp-role-h"><b>Forbidden Reach</b> ${on?'<span class="chip ok">Tester</span>':'<span class="chip">Not a tester</span>'}</p>${sw}
    <p class="adp-role-d">${why?esc(why):'The private test region: its page in their menu, and the Ministry of Secret Development’s letter with the rules. Taking it away closes the Reach to them at once.'}</p>
    ${FBR.roleMsg?`<p class="hint" aria-live="polite">${esc(FBR.roleMsg)}</p>`:''}</div>`;
}
adminMentorRole=(f=>function(p){return f.apply(this,arguments)+fbrRoleTile(p);})(adminMentorRole);
async function fbrRoleSet(uid,on){
  const p=ADMX.player;if(!p||p.uid!==uid||FBR.roleBusy)return;
  FBR.roleBusy=true;FBR.roleMsg='';render();
  try{const r=await adminRequest({op:'setFr',uid,on});if(p.account)p.account.fr=on;FBR.adm=null;
    FBR.roleMsg=on?(r&&r.already?'They hold the role already.':'Given. At their next load they find the Forbidden Reach in their menu, and the Ministry’s letter in their letters.'):'Taken away. The Forbidden Reach is closed to them, in an open tab too.';}
  catch(e){FBR.roleMsg='That did not work: '+((e&&(e.message||e.code))||'unknown error');}
  FBR.roleBusy=false;render();
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="fbr-role"]');if(!el||!S.isOwner)return;fbrRoleSet(el.dataset.id||'',el.dataset.v==='on');});

/* ── Admin portal › Forbidden Reach: the region itself, and the holders ── */
/* The way into the region (docs/forbidden-reach.md; part 0, PR 5), for an admin alone. Observing it is observing as
   any region is observed, read-only, except that the tab reads the Forbidden Reach's own Firestore database rather
   than the real world's: while the observe key names the Reach, src/shim.js points the tab's Firestore at the handle
   PR 4 built, window.__edictum.frDb, and an admin passes that database's wall (firestore.forbidden.rules, frIn). The
   game itself never asks for that handle; the shim does it once, in boot. Its map is generated in the page (no
   region of it is baked), and with no test nations yet it shows the map and the region's computer nations. */
function fbrObsSection(){
  const R=REG_BY_ID[FBR_REG];
  if(!S.isOwner||!R)return '';
  const n=R.npcs.length;
  return `<section class="section fbra-obs" aria-labelledby="fbra-obs-h"><h2 class="h2" id="fbra-obs-h">The region</h2>
    <p>${esc(cap1(R.name))} is in no list of regions: nobody can see it, found in it or move to it, and nothing of it counts anywhere. Its map is drawn in the page, and everything saved in it lives in the Reach&rsquo;s own Firestore database, which only admins and test accounts may read. Observing opens it read-only, and reads that database; nothing is saved from that tab.</p>
    <ul class="fbra-facts"><li><b>${fmt0(n)}</b> computer ${n===1?'nation':'nations'}${n?`: ${esc(R.npcs.map(x=>x.name).join(', '))}`:''}</li>
    <li><b>${esc(regClimate(R))}</b> &middot; ${esc(R.short)}</li>
    <li>Room for <b>${fmt0(regCap(FBR_REG))}</b> active nations</li></ul>
    <div class="row"><button type="button" class="btn" data-act="fbra-observe">Observe the Forbidden Reach</button><span class="hint" id="fbra-obs-hint">Read-only. Return to your nation from the banner at the top of the page.</span></div></section>`;
}
ADM_ICONS['admin-forbidden']=NAV_SVG('<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3"/>');
async function fbrAdmLoad(){
  if(FBR.busy)return;FBR.busy=true;FBR.err='';if(S.view==='admin-forbidden')render();
  try{FBR.adm=await adminRequest({op:'frRoles'});}catch(e){FBR.err=e.message||'The list could not be fetched.';}
  FBR.busy=false;if(S.view==='admin-forbidden')render();
}
/* listing the holders also brings their copies of the role in the Forbidden Reach's own database up to date (PR 3,
   functions/forbidden.js syncCopies): say so when it did something, or could not */
function fbrSyncNote(D){
  const y=D&&D.synced;if(!y)return'';
  if(y.err)return`<p class="err" role="alert">${esc(y.err)}</p>`;
  const a=Number(y.added)||0,r=Number(y.removed)||0;if(!a&&!r)return'';
  return`<p class="hint" id="fbra-sync">The Forbidden Reach’s database is up to date again: ${a?`${a} ${a===1?'tester':'testers'} let in`:''}${a&&r?', ':''}${r?`${r} ${r===1?'copy':'copies'} of a role that had gone taken away`:''}.</p>`;
}
function fbrAdmView(){
  const D=FBR.adm;if(!D&&!FBR.busy&&!FBR.err)setTimeout(fbrAdmLoad,0);
  const rows=D&&Array.isArray(D.rows)?D.rows:[],n=D?Number(D.count)||rows.length:0,busy=!!FBR.act;
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Forbidden Reach</h1>
    <p class="lede">The private test region where Operation Citadel Ares is built and tried first. The role is the access: give it on a player’s page (Player search, then the player’s Staff tools › Roles), and take it away there or here. A holder finds the Forbidden Reach in their menu and the Ministry of Secret Development’s letter at their next load, and the way in stays locked until they press “I understand”. Taking the role away closes the Reach to them at once. Only registered nations can hold it, and every change is in the audit log.</p>
    ${D?`<p class="hint" id="fbra-count">${n} ${n===1?'tester':'testers'}</p>`:''}`+fbrObsSection();
  const act=r=>FBR.ask===r.uid?`<span class="adm-ask"><button type="button" class="btn small" data-act="fbra-yes" data-id="${esc(r.uid)}"${busy?' disabled':''}>Take it from ${esc(r.name||'them')}</button> <button type="button" class="btn ghost small" data-act="fbra-no">Cancel</button></span>`
    :`<button type="button" class="btn ghost small" data-act="fbra-ask" data-id="${esc(r.uid)}"${busy?' disabled':''}>Take the role away…</button>`;
  const list=`<section class="section" aria-labelledby="fbra-list-h"><h2 class="h2" id="fbra-list-h">Testers</h2>${fbrSyncNote(D)}${FBR.err?`<p class="err" role="alert">${esc(FBR.err)}</p>`:!D?'<p class="hint">Fetching the list…</p>':!rows.length?'<p class="hint" data-none="shield">Nobody holds the role yet.</p>'
    :`<div class="tbl-wrap"><table class="tbl fbra-t"><thead><tr><th>Nation</th><th>Region</th><th>Since</th><th>Pressed “I understand”</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map(r=>`<tr data-fbr="${esc(r.uid)}">
      <td><b>${esc(r.name||'Unnamed')}</b>${r.gone?'<br><span class="hint">No nation just now</span>':''}</td><td>${esc(r.reg?regName(r.reg):'—')}</td><td>${esc(adminTime(r.t))}</td><td>${r.ok?esc(adminTime(r.ok)):'<span class="hint">Not yet</span>'}</td>
      <td>${act(r)} <button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(r.uid)}">Open the player</button>${r.test&&!r.test.none?` <button type="button" class="btn ghost small" data-act="frt-open" data-id="${esc(r.test.uid)}" aria-expanded="${typeof FRT!=='undefined'&&FRT.open===r.test.uid}">Tester tools</button>`:r.test?'<br><span class="hint">No test nation yet</span>':''}</td></tr>`).join('')}</tbody></table></div>`}</section>`;
  return admShell('admin-forbidden',head+list+(typeof frtPortal==='function'?frtPortal(rows):'')+(typeof caAdmSection==='function'?caAdmSection():''));
}
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act,id=el.dataset.id||'';if(!/^fbra-/.test(a))return;
  /* the page's one refresh: the testers, the presses and the feature switches */
  if(a==='fbra-reload'){fbrAdmLoad();if(typeof cagLoad==='function')cagLoad();if(typeof clvLoad==='function')clvLoad();return;}
  if(a==='fbra-observe'){obsEnter(FBR_REG);return;}
  if(a==='fbra-ask'){FBR.ask=id;render();return;}
  if(a==='fbra-no'){FBR.ask='';render();return;}
  if(a==='fbra-yes'&&!FBR.act){
    FBR.act=id;render();
    try{const r=await adminRequest({op:'setFr',uid:id,on:false});FBR.ask='';toast(`${r&&r.name||'The nation'} no longer holds the Forbidden Reach role.`);}
    catch(err){toast(err.message||'That did not work.');}
    FBR.act='';await fbrAdmLoad();}
});
ADM_VIEWS.push('admin-forbidden');
shell=(f=>function(){if(S.view==='admin-forbidden'&&S.isOwner)return fbrAdmView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-forbidden'&&S.view!=='admin-forbidden')Object.assign(FBR,{adm:null,err:'',ask:''});return f.apply(this,arguments);})(go);
/* ── the switch, the banner and the watermark of a test session (part 0, PR 7) ──
   The Ministry's letter promises a switch at the top of the screen, and here it is: in the side bar beside the nation's
   name, in the menu, in Settings › Account and in the banner of a test session. Pressing the side you are not on is
   PR 6's way in or way home (fbrGo, which reloads the tab), so the switch is the one control for both.
   Who sees it: a holder of the role, and a tab in the Reach. An admin without the role sees the page (fbrMay) but no
   switch, because there is nothing for them to switch to; a tab observing or in the player view sees none of it. */
function frSwapMay(){return fbrHolds()||FR_IN;}
/* ── the test nation, founded with no founding page (part 0, PR 7) ──
   A tester goes into the Reach to try the game, not to fill in the charter again. So the Ministry founds their test
   nation for them: the name, flag and particulars of their own nation are kept in this tab as the switch is pressed
   (frSeedKeep, beside frSwapKeep), and the Reach's page uses them the moment it knows there is no test nation yet
   (connect, where the account's own record has been read). Nothing else comes along: the founding principles keep
   their own defaults, and the nation starts as any new one does, with no capital on the map, the first edicts on the
   desk and the tutorial at its first task. Nothing of this reaches the server, which hands over the name alone.
   If the seed is not there (a tab that went in before this build, or a browser with no copy of the player's nation)
   or the founding is refused (a name the Reach already has), the founding page appears as it did, with the name in
   it, and the tester founds by hand. */
const FR_SEED_KEY='edictum.fr.seed';
/* what the founding page itself asks for, and nothing more: no progress, and nothing written later in Settings */
const FR_SEED=['name','pretitle','motto','capital','leader','currency','animal','demonym','flag'];
const FRF={tried:false,on:false};
function frSeedKeep(){
  if(FR_IN)return;
  try{const n=S.nation;
    if(!n||!n.name)return;
    const o={};
    for(const k of FR_SEED)if(n[k]!==undefined&&n[k]!==null)o[k]=clone(n[k]);
    sessionStorage.setItem(FR_SEED_KEY,JSON.stringify(o));}catch(e){}
}
function frSeedRead(){
  try{const o=JSON.parse(sessionStorage.getItem(FR_SEED_KEY)||'null');
    if(!o||typeof o!=='object'||typeof o.name!=='string'||!o.name.trim())return null;
    const d={};
    for(const k of FR_SEED){const v=o[k];
      if(k==='flag'){if(v&&typeof v==='object')d.flag=v;}
      else if(typeof v==='string'&&v.trim())d[k]=v.slice(0,80);}
    return d.name?d:null;}catch(e){return null;}
}
function frFoundNow(){
  if(!FR_IN||S.nation||FRF.tried||OBS||PV)return false;
  const seed=frSeedRead();
  if(!seed)return false;
  FRF.tried=true;
  const d=newDraft();
  for(const k of FR_SEED)if(seed[k]!==undefined)d[k]=clone(seed[k]);
  d.demonym=seed.demonym||demonymOf(d.name);d.demonymTouched=true;d.nmAuto=false;
  S.draft=d;S.foundFull=true;S.foundErr='';FRF.on=true;
  render();
  /* the founding the page itself does, region and all: it waits for the Reach's records and tries again on its own,
     and anything it refuses lands on the charter with the reason on it (found) */
  try{found();}catch(e){FRF.on=false;S.foundErr=(e&&e.message)||'The test nation could not be founded just now.';render();}
  return true;
}
/* while it happens: a word, not the charter */
function frFoundWait(){
  const fr=fbrFr(),w=(en,f)=>fr?f:en,nm=(S.draft&&S.draft.name)||frDraftName();
  return `<div class="found fr-found" data-no-tr>
    <header class="found-head"><span class="wordmark">Edictum</span><span class="brand-sub">${w('Region of the Forbidden Reach','Région des Confins interdits')}</span></header>
    <h1 class="h1">${w('Setting up','Mise en place de')} ${esc(nm)}</h1>
    <p class="lede">${w('The Ministry is founding your test nation, with the name, flag and particulars of your own. A moment.','Le ministère fonde votre nation d’essai, avec le nom, le drapeau et les particularités de la vôtre. Un instant.')}</p></div>`;
}
/* The tab goes in on the page the switch was pressed on, and the Reach's own page is where the way in is: the hash
   would pull the new nation's first page straight back to it. The founding the Ministry does lands on the nation,
   as founding by hand does, and the tester's first sight of the Reach is their own test nation. */
found=(f=>function(){const r=f.apply(this,arguments);
  if(FRF.on&&S.nation){FRF.on=false;try{if((location.hash||'')!=='#nation')history.replaceState(null,'','#nation');}catch(e){}S.view='nation';render();}
  return r;})(found);
/* and from the first paint, not only once the founding starts: a tab on its way into the Reach has nothing to found
   yet (the account's own record is still being read), and the front page in the meantime is not what a tester came
   for. With no seed kept, or once the founding has been refused, the page is the game's own again. */
/* Start over is the one founding a tester does by hand: it carries that nation's own answers, so its page stays
   (sgCarry, kept per side since this build). FRF.on wins, because then the Ministry is founding in earnest. */
foundView=(f=>function(){return FR_IN&&!S.nation&&!S.foundErr&&!OBS&&!PV&&(FRF.on||!FRF.tried&&!sgCarry()&&!!frSeedRead())?frFoundWait():f.apply(this,arguments);})(foundView);
/* A test nation dissolved in the Reach is founded again at once, from the same particulars: a tester who wants a
   clean case gets one in a single step, and never meets the charter. The founding waits for the old record to go,
   which dissolve already does before it settles. Start over, which hands over a draft, keeps its own page. */
dissolve=(f=>function(draft){
  const again=!!(draft&&draft.name),r=f.apply(this,arguments);
  if(FR_IN&&!again&&!OBS&&!PV&&frSeedRead()){FRF.tried=false;FRF.on=false;
    Promise.resolve(r).then(()=>{try{frFoundNow();}catch(e){}},()=>{});}
  return r;})(dissolve);
/* ── the Shop in the Reach: everything to try, and nothing for sale (part 0, PR 8) ──
   A tester goes in to see the game as a player who owns everything sees it, and no money comes near the place. So
   the four questions the game asks about what this account holds all answer yes: every piece of finery is in
   Customise, every pack counts as owned, and the Chancery Club is open. Nothing is asked of the real Shop either,
   so no test session can touch shop/ or finery/ in the real world: the page does not ask, and the server refuses
   op shop from a test account anyway (FR_SHUT_OPS, PR 6). What a tester cannot do in there is buy: the buy buttons
   are gone, the Shop page says why, and a gift to a test account is refused where it is asked for, since the real
   world holds no nation of that account's uid (functions/shop.js, giftCheck). The real Shop is untouched. */
const FR_SHOP_UNTIL=Date.UTC(2099,0,1),FR_SHOP_SINCE=Date.UTC(2026,0,1);
function frShopAll(){const out=[];for(const ids of Object.values(SHOP_IDS))out.push(...ids);return out;}
/* the record the Shop would hold if everything had been bought, long ago: the game's own helpers read it, so the page
   says Owned, with a date, wherever it would say a price */
function frShopDoc(){return {owns:Object.fromEntries(SHOP_PRODUCTS.map(p=>[p,FR_SHOP_SINCE])),vip:{until:FR_SHOP_UNTIL,m:12},picks:{},notes:[],fr:1};}
function frShopNote(){
  const fr=fbrFr();
  return `<p class="notice fr-shop" role="status" data-no-tr><b>${fr?'Confins interdits : tout est à vous.':'Forbidden Reach: everything here is yours.'}</b> ${fr
    ?'Chaque article, chaque coffret et le Chancery Club sont ouverts pour l’essai. Rien n’est en vente ici et rien n’est facturé ; votre propre nation garde ce qu’elle a.'
    :'Every item, every pack and The Chancery Club are open for testing. Nothing is for sale in here and nothing is charged, and your own nation keeps what it has.'}</p>`;
}
if(FR_IN){
  /* no listener on shop/ or finery/, and the stand-in record in their place: shopConnect would wipe it and subscribe */
  shopConnect=(f=>function(){
    if(!S.uid||SHOP.uid===S.uid)return;
    SHOP.uid=S.uid;SHOP.doc=frShopDoc();SHOP.cfg=null;czVer++;shopEnum();
  })(shopConnect);
  /* and every piece of the Chancery Club too, which the record would hold one picked at a time */
  shopHeld=()=>frShopAll();
  /* the Shop's own word is never asked for in here, so nothing of the real world's is read or written */
  shopStatus=()=>null;
  shopReq=async()=>{throw Object.assign(new Error('Nothing is bought or sold in the Forbidden Reach.'),{code:'fr_outside'});};
  /* and nothing to press: where a price and a button would be, a word that it is already theirs */
  shopCta=(f=>function(){return `<span class="shop-state">${fbrFr()?'À vous dans les Confins':'Yours in the Reach'}</span>`;})(shopCta);
  shopView=(f=>function(){const h=f.apply(this,arguments);if(!h)return h;
    const i=h.indexOf('</header>');return i<0?frShopNote()+h:h.slice(0,i+9)+frShopNote()+h.slice(i+9);})(shopView);
}
/* ── nothing fades in the Reach, and testing keeps the real nation awake (part 0, PR 8b) ──
   A test nation left standing for a month is one waiting to be picked up, not one its founder has given up, so in
   here the fade clock stands still: every nation of the Reach counts as held, as an admin's hold holds one in the
   real world (dormant decay near the end of the script; functions/forbidden.js fadeHoldOf has the server's side).
   Nothing in here is ever Quiet, Neglected or Unrest, no land lapses, no city breaks away and nobody falls asleep,
   whether the page reads it from a record or from a summary.
   The other half is the server's: a test nation's save writes that same hold for the player's own nation in the real
   world (functions/forbidden.js frCredit), so a fortnight of testing never costs them what they left behind. This
   page asks for nothing to make that happen: the hold lands among their own region's holds, which their own game is
   already listening to (fadeHoldConnect). */
const FR_FADE_HOLD=Date.UTC(2099,0,1);
if(FR_IN){
  fadeHoldOf=()=>FR_FADE_HOLD;
  fadeSumAsleep=()=>false;
}
/* ── the region clock: four times in the Forbidden Reach (part 0, PR 9a) ──
   A tester has an afternoon, not a fortnight, so time in the Reach runs at FR_SPEED: a week of it passes in 42 real
   hours, a siege of a day in six, a building of eight hours in two. Every real region runs at real time, now and
   whatever the gate's switch says, because the rate is read from the region's own id and nothing else. The rate is the
   server's: functions/forbidden.js has the same three numbers, and test/region-clock.test.mjs runs both copies and
   compares their answers.
   Every stamp, here and on the server and in both databases, is real time. What a region changes is the waiting:
   regionMs(reg, ms) is how long a span of the region's own time takes in real milliseconds, so a timer asks for its
   span in real time before it compares it with the clock (regMs below, the tab's own region). A span kept in a record
   or a document, like a city siege's ms or a building's length, is a span of its region's time too, and is scaled
   where it is read.
   regionNow(reg) is the region's own clock, for the other kind of timer: what accrues as time passes, where the
   question is how much of the region's own time two real stamps are apart, regNow(b) - regNow(a). Nothing is stored
   on it.
   The server's own timers are across (the sieges, PR 9a); the game's follow in PRs 9b (edicts, growth, building) and
   9c (research, the Moon, gold), and test/region-clock.json keeps the list. */
const FR_SPEED=4,FR_CLOCK=Date.UTC(2026,11,8);
function regionSpeed(reg){return reg===REGION_FR.id?FR_SPEED:1;}
function regionNow(reg,now=Date.now()){return reg===REGION_FR.id?FR_CLOCK+(now-FR_CLOCK)*FR_SPEED:now;}
function regionMs(reg,ms){return reg===REGION_FR.id?Math.round(ms/FR_SPEED):ms;}
/* the region this tab is playing in: a span of its own time in real milliseconds, and its clock for what accrues */
function regMs(ms){return regionMs(REG&&REG.id,ms);}
function regNow(now=Date.now()){return regionNow(REG&&REG.id,now);}
/* the page each side was left on, kept for this tab alone: the Reach and the real nation remember their own, so coming
   home lands where the player was, not on the page they were on in the Reach. What is kept here is read, and removed,
   beside FR_IN at the top of the script, before anything reads the hash. */
const FR_VIEW_KEY='edictum.view.';
function frSwapKeep(){try{sessionStorage.setItem(FR_VIEW_KEY+(FR_IN?'fr':'real'),(location.hash||'').slice(1));}catch(e){}}
/* shape 'pill': one press, to the other side. shape 'seg': both sides, the one it is on marked and not pressable. */
function frSwap(shape){
  if(!frSwapMay())return '';
  const fr=fbrFr(),w=(en,f)=>fr?f:en,lock=!FR_IN&&!fbrOk(),busy=FBR.goBusy;
  const mine=w('My nation','Ma nation'),reach=w('Forbidden Reach','Confins interdits');
  if(shape==='pill')return `<button type="button" class="adm-pill fr-pill" data-act="fbr-swap" data-v="${FR_IN?'mine':'fr'}"${lock||busy?' disabled':''} data-no-tr
    title="${lock?w('Press “I understand” under the Ministry’s letter first','Appuyez d’abord sur « J’ai compris » sous la lettre du ministère'):FR_IN?w('Back to your own nation','Retour à votre propre nation'):w('Into the Forbidden Reach','Entrer dans les Confins interdits')}">${busy?w('One moment…','Un instant…'):FR_IN?mine:reach}</button>`;
  const b=(side,label,on)=>`<button type="button" class="seg-b${on?' on':''}" data-act="fbr-swap" data-v="${side}" aria-pressed="${on}"${on||lock||busy?' disabled':''}>${label}</button>`;
  return `<div class="fr-sw" data-no-tr><div class="seg" role="group" aria-label="${w('My nation or the Forbidden Reach','Ma nation ou les Confins interdits')}">${b('mine',mine,!FR_IN)}${b('fr',reach,FR_IN)}</div>${lock?`<span class="hint fr-sw-lock">${w('Press “I understand” first','Appuyez d’abord sur « J’ai compris »')}</span>`:''}</div>`;
}
/* the banner, drawn above every page of a test session (render), the founding page included: what this tab is, which
   nation it is playing, the way home, and the Report a bug button in its top right corner (part 0 PR 14; the button's
   own code and its sheet are further down, which the first drawing of a tab may come before) */
function frBar(){
  const fr=fbrFr(),w=(en,f)=>fr?f:en,n=S.nation,nm=n&&n.name?String(n.name):'';
  let bug='';try{if(frBugMay())bug=frBugBtn();}catch(e){}
  return `<div class="obs-bar fr-bar" role="region" aria-label="${w('Forbidden Reach test session','Session d’essai des Confins interdits')}" data-no-tr>
    <p><b>${w('Forbidden Reach: test region','Confins interdits : région d’essai')}.</b> ${nm?`${w('You are playing','Vous jouez')} ${esc(nm)}. `:''}${w('Nothing here counts anywhere, and your own nation is untouched.','Rien ici ne compte où que ce soit, et votre propre nation n’est pas touchée.')}</p>
    ${typeof frtBarBtn==='function'?frtBarBtn():''}${typeof frsBarBtn==='function'?frsBarBtn():''}${frSwap('pill')}${bug}</div>`;
}
/* a tester tools grant, in the test nation's record (game/parts/js/2026-12-11-reach-tester-tools.js; part 0, PR 12):
   wrapped here, as nothing is wrapped after the pass's questions */
if(typeof logLine==='function')logLine=(f=>function(l,n,id){if(l&&l.k==='frgift')return `An admin granted ${l.a}${l.fx?': '+l.fx:''}.`;return f.apply(this,arguments);})(logLine);
/* The watermark: the test nation's name, repeated faintly across the page behind its cards, so a picture of a test
   session cannot be taken for the real game. It is a picture written here rather than a file, because it carries the
   nation's name, and the page's own background takes it (--fr-mark, read by .main's rule). One switch in Settings
   turns it off, on this device, and it is never drawn outside a test session.
   The variable is painted on the root after every drawing rather than written into the markup, because the patcher
   keeps #main's style attribute exactly as scripts leave it (RP_MAIN_EXTRA, which is how --sg-top survives a draw):
   a style the markup carried would go on once and never come off again. */
const FR_MARK_KEY='edictum.fr.mark';
function frMarkOn(){try{return localStorage.getItem(FR_MARK_KEY)!=='0';}catch(e){return true;}}
function frMarkUrl(n){
  if(!FR_IN||!frMarkOn())return '';
  const nm=n&&n.name?String(n.name).slice(0,40):'';
  if(!nm)return '';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="200" viewBox="0 0 420 200"><text x="210" y="112" fill="#8a7a52" fill-opacity="0.1" font-family="monospace" font-size="24" letter-spacing="2" text-anchor="middle" transform="rotate(-24 210 100)">${esc(nm)}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function frMarkPaint(){
  const r=document.documentElement,v=frMarkUrl(S.nation);
  if(v)r.style.setProperty('--fr-mark',v);else r.style.removeProperty('--fr-mark');
}
navAfter=(f=>function(){const r=f.apply(this,arguments);try{frMarkPaint();}catch(e){}return r;})(navAfter);
/* Settings › Account: the switch, what a test session is, and the watermark's own switch */
function frSetCard(){
  if(!frSwapMay())return '';
  const fr=fbrFr(),w=(en,f)=>fr?f:en;
  return `<section class="sg-card" id="set-fr" data-no-tr><h3 class="sg-ch">${w('Forbidden Reach','Confins interdits')}</h3>
    ${frSwap('seg')}
    <p class="hint">${FR_IN?w('You are playing a test nation of the Reach. It is kept in the Reach’s own records, counts nowhere in the world, and your own nation is untouched and waiting for you.','Vous jouez une nation d’essai des Confins. Elle reste dans les registres des Confins, ne compte nulle part dans le monde, et votre propre nation n’est pas touchée et vous attend.')
      :w('Your test nation in the Reach is kept apart from your own, which stays exactly as it is while you are in there.','Votre nation d’essai dans les Confins est tenue à l’écart de la vôtre, qui reste telle quelle pendant que vous y êtes.')}</p>
    ${FR_IN?`<label class="tog"><input type="checkbox" data-act="sg-fr-mark"${frMarkOn()?' checked':''}> ${w('Show this test nation’s name faintly across every page','Afficher faiblement le nom de cette nation d’essai sur chaque page')}</label>
    <p class="hint">${w('The watermark marks a test session, so a picture of one cannot be taken for the real game. It is on this device only.','Le filigrane marque une session d’essai, afin qu’une image ne puisse être prise pour le vrai jeu. Uniquement sur cet appareil.')}</p>`:''}</section>`;
}
/* ── the Report a bug button, on every page and in every popup (part 0, PR 14) ──
   The tester's side of the bug report. In a test session one button sits in the banner's top right corner on every
   page (frBar), above every popup. The sheet it opens lives outside the game's own root, so a drawing never takes it
   away, and neither the sheet nor the button is in the picture. (While the tutorial's guide is open the whole page
   waits for it, the banner too: the button is pressed once the guide is closed.)
   Pressing it takes a picture of the screen as it was before the sheet opened, and the report cannot be sent
   without one; a tester whose picture came out wrong swaps in their own, chosen or pasted.
   The report is the Reach's own: the test account writes it where the rest of the Reach is written, in the
   forbidden database, through the game's own bug report (src/shim.js, bugsApi.send), so it is wiped with the region
   at the end and nothing of it is in the real world's records. Its number says where it came from, FR-VIT-XXXX
   beside the VIT-XXXXX of a real region's. The team reads them in the admin portal (part 0, PR 14b).
   What goes with it: the page and any popup that was open, the device, the Reach's clock, the errors and warnings
   this tab hit, the calls that failed and why, the last things the tester did, and the nation in a line. Never a
   password, a token, a letter or a line of chat: none of that is gathered, the sheet shows the whole of what is
   sent before it goes, and the picture blanks every password box. The trail of what was done is kept in this tab's
   memory alone, under no key, and leaves only inside a report. */
const FR_BUG={open:false,busy:false,shotBusy:false,err:'',what:'',exp:'',sev:'wrong',show:false,shot:null,own:false,sent:'',
  marks:[],tool:'',draft:null,srv:'',env:null};
const FR_BUG_SEV=[['blocked','I can’t go on','Je suis bloqué'],['wrong','Something is wrong','Quelque chose ne va pas'],
  ['looks','It looks wrong','L’affichage est incorrect'],['idea','An idea','Une idée']];
const frBugMay=()=>FR_IN&&!OBS&&!PV;
/* the last thirty things done in this tab, for the report alone: the tab's own memory, no storage key anywhere */
const FR_TRAIL=[],FR_WARNS=[];
function frTrail(x){
  if(!FR_IN)return;
  const s=String(x||'').replace(/\s+/g,' ').trim().slice(0,60);if(!s)return;
  const last=FR_TRAIL[FR_TRAIL.length-1];
  if(last&&last.x===s){last.n=(last.n||1)+1;last.t=Date.now();return;}
  FR_TRAIL.push({x:s,t:Date.now()});while(FR_TRAIL.length>30)FR_TRAIL.shift();
}
if(FR_IN){
  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest&&e.target.closest('button,a[href],[data-act]');
    if(!b||b.closest('#fr-bug-root'))return;
    const act=b.getAttribute('data-act')||'';
    if(act==='fr-bug-open')return;
    /* what a button says, but never from a letter or a chat: there the trail keeps the press and not the words */
    if(b.closest('[data-no-trail],[class*="chat"],[class^="lt-"],[class*=" lt-"]')){frTrail(act||'a button');return;}
    const t=(b.getAttribute('aria-label')||b.textContent||'').replace(/\s+/g,' ').trim().slice(0,40);
    frTrail(t?'“'+t+'”'+(act?' ('+act+')':''):act||'a button');
  },true);
  /* the warnings this tab wrote, beside the errors the page already keeps (bgErr) */
  try{const warn=console.warn;console.warn=function(){try{FR_WARNS.push({x:Array.from(arguments).map(a=>String(a&&a.message||a)).join(' ').replace(/\s+/g,' ').slice(0,140),t:Date.now()});while(FR_WARNS.length>5)FR_WARNS.shift();}catch(e){}return warn.apply(console,arguments);};}catch(e){}
}
/* the popup the tester is looking at, if any: the last dialog on the page that is really showing */
function frBugPopup(){
  try{
    const ds=[...document.querySelectorAll('[role="dialog"],dialog[open]')].filter(d=>!d.closest('#fr-bug-root')&&d.getClientRects().length);
    const d=ds[ds.length-1];if(!d)return '';
    const lab=d.getAttribute('aria-label')||(d.querySelector('h1,h2,h3')||{}).textContent||d.className||'a popup';
    return String(lab).replace(/\s+/g,' ').trim().slice(0,60);
  }catch(e){return '';}
}
/* the nation in a line: what it is now, not what it did. Marches come with the armies of part 1. */
function frBugNation(){
  const n=S.nation;if(!n||!n.name)return 'none yet in this session';
  let wars=0;try{wars=allNations().filter(x=>!x.me&&warWith(x.id).war).length;}catch(e){wars=-1;}
  const k=(n.cities||[]).length;
  return `${n.name} · ${fmtPop(n.pop||0)} people · ${k} ${k===1?'city':'cities'} · founded ${fmtDate(n.founded||Date.now())}${wars>=0?` · ${wars} ${wars===1?'war':'wars'} under way`:''}`;
}
/* everything that goes with a report, as [label, value] rows. The sheet shows these same rows, and the text the
   server is given is these same rows (bgEnvText), so what the tester reads is what is sent. */
function frBugEnv(){
  const sc=window.screen||{},rows=[],add=(a,b)=>{const v=String(b==null?'':b).replace(/\s+/g,' ').trim();if(v)rows.push([a,v.slice(0,600)]);};
  /* how long ago a thing happened is the real world's, as every stamp is, and the page's own words for it */
  const when=t=>rel(t);
  add('Report','The Forbidden Reach');
  add('Game build',bgVersion());
  /* the server's own build is asked for once, when the button is pressed (functions/build-id.js; PR 14b) */
  add('Server',(window.EDICTUM_FIREBASE_CONFIG&&window.EDICTUM_FIREBASE_CONFIG.projectId||'unknown')+(FR_BUG.srv?' · build '+FR_BUG.srv:' · its build could not be had'));
  add('Region',(typeof REG==='object'&&REG&&REG.id)||FBR_REG);
  add('Page',bgWhereLabel(S.view)+(frBugPopup()?' · popup: '+frBugPopup():''));
  add('Browser',navigator.userAgent||'unknown');
  add('Screen',`${innerWidth}×${innerHeight} window, ${sc.width||0}×${sc.height||0} screen, scale ${Math.round((devicePixelRatio||1)*100)/100}, ${matchMedia('(pointer:coarse)').matches?'touch':'mouse'}`);
  add('Language',navigator.language||'unknown');
  try{add('Time zone',Intl.DateTimeFormat().resolvedOptions().timeZone);}catch(e){}
  add('The Reach’s clock',`${FR_SPEED}× real time · the region’s own time is now ${new Date(regNow(Date.now())).toUTCString()}`);
  add('Nation',frBugNation());
  try{const nav=performance.getEntriesByType('navigation')[0];add('Load',`${Math.round(nav?nav.loadEventEnd||nav.duration:0)} ms to load, ${Math.round(performance.now()/1000)}s in this session`);}catch(e){}
  try{const m=performance.memory;if(m&&m.usedJSHeapSize)add('Memory',`${Math.round(m.usedJSHeapSize/1048576)} MB of ${Math.round(m.jsHeapSizeLimit/1048576)} MB`);}catch(e){}
  add('Errors',BG_ERRS.length?BG_ERRS.join(' · '):'none');
  add('Warnings',FR_WARNS.length?FR_WARNS.map(w=>w.x+' ('+when(w.t)+')').join(' · '):'none');
  let calls=[];try{const E=window.__edictum;calls=(E&&typeof E.frCalls==='function'?E.frCalls():[])||[];}catch(e){}
  add('Calls that failed',calls.length?calls.map(c=>c.n+': '+c.c+' ('+when(c.t)+')').join(' · '):'none');
  add('The last things done',FR_TRAIL.length?FR_TRAIL.map(a=>a.x+(a.n>1?' ×'+a.n:'')+' ('+when(a.t)+')').reverse().join(' · '):'nothing yet');
  return rows;
}
/* ── the picture ──
   The page is drawn again inside an SVG, which the browser paints onto a canvas: no permission is asked for and no
   second window opens, so pressing the button is the whole of it. The page's own styles come along, every canvas
   and every picture of our own is baked in, scripts are left out, and every password box is blanked. */
const FR_SHOT={css:''};
async function frShotCss(){
  if(FR_SHOT.css)return FR_SHOT.css;
  let css='';
  for(const el of document.querySelectorAll('style'))css+=el.textContent+'\n';
  for(const l of document.querySelectorAll('link[rel="stylesheet"]')){
    const h=l.href||'';if(!h||h.indexOf(location.origin)!==0)continue;
    try{css+=await (await fetch(h)).text()+'\n';}catch(e){}
  }
  /* the sheet is drawn in a div of its own, so the rules the page hangs on its root hang on that div instead */
  FR_SHOT.css=css.split(':root').join('.fr-shot-r');
  return FR_SHOT.css;
}
async function frShotTake(){
  const W=Math.min(innerWidth||1024,1600),H=Math.min(innerHeight||768,1200),css=await frShotCss();
  const cs=getComputedStyle(document.documentElement),bs=getComputedStyle(document.body);
  let vars='';for(const p of cs)if(p.indexOf('--')===0)vars+=p+':'+cs.getPropertyValue(p)+';';
  const root=document.createElement('div');root.className='fr-shot-r';
  for(const a of document.documentElement.attributes)if(a.name.indexOf('data-')===0)root.setAttribute(a.name,a.value);
  root.setAttribute('style',vars+`width:${W}px;height:${H}px;overflow:hidden;position:relative;background:${bs.backgroundColor||'#fff'}`);
  const body=document.createElement('div');
  body.setAttribute('style',`position:absolute;left:0;top:${-(window.scrollY||0)}px;width:${W}px;font:${bs.font};color:${bs.color}`);
  for(const ch of document.body.children){
    if(ch.tagName==='SCRIPT'||ch.tagName==='LINK'||ch.id==='fr-bug-root')continue;
    body.appendChild(ch.cloneNode(true));
  }
  /* the button is the banner's: the picture is of the page, not of the press */
  for(const b of [...body.querySelectorAll('[data-act="fr-bug-open"]')])b.remove();
  const live=[...document.body.querySelectorAll('canvas')],copies=[...body.querySelectorAll('canvas')];
  try{mglAgain();}catch(e){}
  copies.forEach((c,i)=>{try{const im=document.createElement('img');im.className=c.className;im.style.cssText=c.style.cssText;im.setAttribute('src',live[i].toDataURL());im.setAttribute('width',live[i].clientWidth);im.setAttribute('height',live[i].clientHeight);c.replaceWith(im);}catch(e){c.remove();}});
  for(const im of [...body.querySelectorAll('img')]){
    const src=im.getAttribute('src')||'';
    if(src.indexOf('data:')===0)continue;
    try{const u=new URL(src,location.href);
      if(u.origin!==location.origin){im.remove();continue;}
      const n=new Image();n.src=u.href;await n.decode();
      const cv=document.createElement('canvas');cv.width=n.naturalWidth;cv.height=n.naturalHeight;
      cv.getContext('2d').drawImage(n,0,0);im.setAttribute('src',cv.toDataURL('image/webp',.7));
    }catch(e){im.remove();}
  }
  /* a password is never in a picture either */
  for(const i of [...body.querySelectorAll('input')]){
    if((i.getAttribute('type')||'').toLowerCase()==='password')i.setAttribute('value','');
  }
  for(const x of [...body.querySelectorAll('script,iframe,noscript,link')])x.remove();
  root.appendChild(body);
  const st=document.createElement('style');st.textContent=css;
  const hold=document.createElement('div');hold.appendChild(st);hold.appendChild(root);
  const xml=new XMLSerializer().serializeToString(hold);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${xml}</div></foreignObject></svg>`;
  const img=new Image();
  try{img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();}
  catch(e){img.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));await img.decode();}
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');g.fillStyle=bs.backgroundColor||'#ffffff';g.fillRect(0,0,W,H);g.drawImage(img,0,0);
  const blob=await new Promise(r=>cv.toBlob(r,'image/webp',.85));
  if(!blob)throw new Error('the picture could not be drawn');
  const file=new File([blob],'screen.webp',{type:blob.type||'image/webp'});
  const x=await nwImgPrep(file,BG_IMG_MAX,BG_IMG_SIDE),d=await nwB64(x.blob);
  return {d,m:x.m,w:x.w,h:x.h,url:URL.createObjectURL(x.blob),own:false};
}
function frBugDrop(){if(FR_BUG.shot&&FR_BUG.shot.url)try{URL.revokeObjectURL(FR_BUG.shot.url);}catch(e){}FR_BUG.shot=null;FR_BUG.marks=[];FR_BUG.draft=null;}
/* ── a box or an arrow on the picture (PR 14b) ──
   The tester chooses a box or an arrow and drags across the picture. The marks are kept in the picture's own pixels,
   drawn over it in the sheet, and baked into it only when the report is sent, so what the team sees is what the sheet
   showed. A new picture starts with none. */
const FR_MARK='#e8175d';
const frMarkW=sh=>Math.max(3,Math.round(Math.max(sh.w,sh.h)/240));
function frArrowHead(m,wd){
  const a=Math.atan2(m.y2-m.y1,m.x2-m.x1),L=wd*5,s=Math.PI/7;
  return [[m.x2,m.y2],[m.x2-L*Math.cos(a-s),m.y2-L*Math.sin(a-s)],[m.x2-L*Math.cos(a+s),m.y2-L*Math.sin(a+s)]].map(q=>q.map(v=>Math.round(v)));
}
function frMarkSvg(m,wd){
  if(m.k==='box')return `<rect x="${Math.min(m.x1,m.x2)}" y="${Math.min(m.y1,m.y2)}" width="${Math.abs(m.x2-m.x1)}" height="${Math.abs(m.y2-m.y1)}" fill="none" stroke="${FR_MARK}" stroke-width="${wd}"/>`;
  return `<line x1="${m.x1}" y1="${m.y1}" x2="${m.x2}" y2="${m.y2}" stroke="${FR_MARK}" stroke-width="${wd}" stroke-linecap="round"/><polygon points="${frArrowHead(m,wd).map(q=>q.join(',')).join(' ')}" fill="${FR_MARK}"/>`;
}
function frBugMarksSvg(){
  const sh=FR_BUG.shot;if(!sh)return '';
  const wd=frMarkW(sh);
  return FR_BUG.marks.concat(FR_BUG.draft?[FR_BUG.draft]:[]).map(m=>frMarkSvg(m,wd)).join('');
}
/* where on the picture the pointer is, in the picture's own pixels */
function frMarkAt(sv,e){
  const r=sv.getBoundingClientRect(),sh=FR_BUG.shot,c=(v,max)=>Math.round(Math.max(0,Math.min(max,v)));
  return [c((e.clientX-r.left)*sh.w/(r.width||1),sh.w),c((e.clientY-r.top)*sh.h/(r.height||1),sh.h)];
}
/* the picture with its marks drawn in, as the report sends it; with no marks, the picture as it was */
async function frBugBake(sh,marks){
  if(!sh||!marks||!marks.length)return sh;
  const im=new Image();im.src=`data:${sh.m};base64,${sh.d}`;await im.decode();
  const cv=document.createElement('canvas');cv.width=sh.w;cv.height=sh.h;
  const g=cv.getContext('2d'),wd=frMarkW(sh);
  g.drawImage(im,0,0,sh.w,sh.h);
  g.strokeStyle=FR_MARK;g.fillStyle=FR_MARK;g.lineWidth=wd;g.lineCap='round';g.lineJoin='round';
  for(const m of marks){
    if(m.k==='box'){g.strokeRect(Math.min(m.x1,m.x2),Math.min(m.y1,m.y2),Math.abs(m.x2-m.x1),Math.abs(m.y2-m.y1));continue;}
    g.beginPath();g.moveTo(m.x1,m.y1);g.lineTo(m.x2,m.y2);g.stroke();
    const h=frArrowHead(m,wd);g.beginPath();g.moveTo(h[0][0],h[0][1]);g.lineTo(h[1][0],h[1][1]);g.lineTo(h[2][0],h[2][1]);g.closePath();g.fill();
  }
  const blob=await new Promise(r=>cv.toBlob(r,'image/webp',.85));
  if(!blob)throw new Error('the marks could not be drawn');
  const x=await nwImgPrep(new File([blob],'marked.webp',{type:blob.type||'image/webp'}),BG_IMG_MAX,BG_IMG_SIDE),d=await nwB64(x.blob);
  return {d,m:x.m,w:x.w,h:x.h};
}
/* the server's own build, asked for once (src/shim.js, frBuild): '' when it cannot be had */
function frBugSrv(){
  return Promise.resolve(window.claude&&window.claude.use('user')).then(u=>u&&typeof u.frBuild==='function'?u.frBuild():'').then(v=>String(v||''),()=>'');
}
async function frBugOpen(){
  if(!frBugMay()||FR_BUG.open||FR_BUG.shotBusy)return;
  FR_BUG.shotBusy=true;FR_BUG.err='';FR_BUG.sent='';frBugPaint();
  let shot=null,err='';
  const srv=FR_BUG.srv?Promise.resolve(FR_BUG.srv):frBugSrv();
  try{shot=await frShotTake();}catch(e){err=(e&&e.message)||'the picture could not be taken';}
  FR_BUG.srv=await srv;
  /* what goes with the report is taken at the press, as the picture is, so the sheet shows and the report sends the
     same rows however long the tester spends on it (PR 14b; the seconds in the session and every "ago" in them would
     otherwise have moved on by the time it is sent) */
  FR_BUG.env=frBugEnv();
  frBugDrop();FR_BUG.shot=shot;FR_BUG.own=false;FR_BUG.shotBusy=false;FR_BUG.open=true;
  FR_BUG.err=err?(fbrFr()?'L’image n’a pas pu être prise. Choisissez la vôtre.':'The picture could not be taken. Choose your own below.'):'';
  frBugPaint();
  const t=document.getElementById('fr-bug-what');if(t)t.focus();
}
function frBugClose(){FR_BUG.open=false;FR_BUG.show=false;FR_BUG.err='';FR_BUG.tool='';FR_BUG.env=null;frBugDrop();frBugPaint();}
async function frBugOwn(file){
  if(!file||FR_BUG.shotBusy)return;
  FR_BUG.shotBusy=true;FR_BUG.err='';frBugPaint();
  try{
    const x=await nwImgPrep(file,BG_IMG_MAX,BG_IMG_SIDE),d=await nwB64(x.blob);
    frBugDrop();FR_BUG.shot={d,m:x.m,w:x.w,h:x.h,url:URL.createObjectURL(x.blob),own:true};FR_BUG.own=true;
  }catch(e){FR_BUG.err=(e&&e.message)||'That picture could not be read.';}
  FR_BUG.shotBusy=false;frBugPaint();
}
async function frBugSend(){
  if(FR_BUG.busy)return;
  const fr=fbrFr(),what=FR_BUG.what.trim(),sev=(FR_BUG_SEV.find(s=>s[0]===FR_BUG.sev)||FR_BUG_SEV[1]);
  if(!what){FR_BUG.err=fr?'Dites d’abord ce qui s’est passé.':'Say what happened first.';frBugPaint();document.getElementById('fr-bug-what')?.focus();return;}
  if(!FR_BUG.shot){FR_BUG.err=fr?'Un rapport part avec une image. Choisissez la vôtre.':'A report goes with a picture. Choose your own below.';frBugPaint();return;}
  FR_BUG.busy=true;FR_BUG.err='';frBugPaint();
  const page=bgWhereLabel(S.view),pop=frBugPopup();
  const x=`What happened:\n${what}\n\nWhat I expected:\n${FR_BUG.exp.trim()||'Not given'}\n\nHow bad: ${sev[1]}\nWhere: ${page}${pop?' · '+pop:''}`;
  try{
    const api=await bgApi();if(!api)throw Object.assign(new Error('offline'),{code:'unavailable'});
    const sh=await frBugBake(FR_BUG.shot,FR_BUG.marks),n=S.nation;
    const id=await api.send({ti:(page+': '+what).slice(0,120),x:x.slice(0,3000),where:String(S.view||'').slice(0,40),often:'once',
      env:bgEnvText(FR_BUG.env||frBugEnv()),name:n&&n.name?n.name:'',reg:(typeof REG==='object'&&REG&&REG.id)||FBR_REG},{d:sh.d,m:sh.m,w:sh.w,h:sh.h});
    FR_BUG.sent=String(id||'');FR_BUG.what='';FR_BUG.exp='';FR_BUG.sev='wrong';FR_BUG.show=false;FR_BUG.tool='';FR_BUG.env=null;
    frBugDrop();FR_BUG.open=false;BG.list=null;
    toast(fr?`Merci. Votre rapport est parti : ${FR_BUG.sent}`:`Thank you. Your report is on its way: ${FR_BUG.sent}`);
  }catch(e){
    FR_BUG.err=e&&e.code==='not_granted'?(fr?'Un rapport par minute. Réessayez dans un instant.':'One report a minute. Try again in a moment.')
      :(fr?'Le rapport n’est pas parti. Réessayez dans un instant.':'The report could not be sent. Try again in a moment.');
  }
  FR_BUG.busy=false;frBugPaint();
}
function frBugBtn(){
  const fr=fbrFr(),l=fr?'Signaler un bug':'Report a bug',busy=FR_BUG.shotBusy;
  return `<button type="button" class="fr-bug-b" data-act="fr-bug-open"${busy?' disabled':''} title="${l}" aria-label="${busy?(fr?'Prise de l’image…':'Taking the picture…'):l}"><span aria-hidden="true">◉</span><span class="fr-bug-l" aria-hidden="true">${busy?(fr?'Image…':'Picture…'):l}</span><span class="fr-bug-s" aria-hidden="true">${busy?'…':'Bug'}</span></button>`;
}
/* the banner's button, brought up to date in place when its state changes between two drawings of the page; the next
   drawing draws the same (frBar) */
function frBugBtnSync(){
  if(typeof document.querySelectorAll!=='function')return;
  for(const b of document.querySelectorAll('.fr-bar [data-act="fr-bug-open"]')){
    const t=document.createElement('div');t.innerHTML=frBugBtn();const n=t.firstElementChild;if(!n)continue;
    b.disabled=!!n.disabled;b.setAttribute('aria-label',n.getAttribute('aria-label')||'');b.innerHTML=n.innerHTML;
  }
}
function frBugSheet(){
  const fr=fbrFr(),w=(en,f)=>fr?f:en,sh=FR_BUG.shot,rows=FR_BUG.env||frBugEnv();
  return `<div class="fr-bug-wrap"><div class="fr-bug-card" role="dialog" aria-modal="true" aria-labelledby="fr-bug-h">
    <p class="eyebrow">${w('The Forbidden Reach','Les Confins interdits')}</p>
    <h2 id="fr-bug-h">${w('Report a bug','Signaler un bug')}</h2>
    <p class="hint">${w('The picture below is the screen as it was when you pressed the button. Everything the team is sent is listed at the bottom, and nothing else goes with it.','L’image ci-dessous montre l’écran tel qu’il était au moment où vous avez appuyé. Tout ce qui est envoyé à l’équipe est listé en bas, et rien d’autre ne part avec.')}</p>
    <div class="fr-bug-shot">${sh?`<div class="fr-bug-pic"><img src="data:${esc(sh.m)};base64,${esc(sh.d)}" alt="${w('The screen as it was','L’écran tel qu’il était')}" width="${sh.w}" height="${sh.h}">
      <svg class="fr-bug-marks${FR_BUG.tool?' on':''}" viewBox="0 0 ${sh.w} ${sh.h}" preserveAspectRatio="none" aria-hidden="true">${frBugMarksSvg()}</svg></div>`
      :`<p class="hint" style="padding:12px">${FR_BUG.shotBusy?w('Taking the picture…','Prise de l’image…'):w('There is no picture yet.','Aucune image pour l’instant.')}</p>`}</div>
    ${sh?`<div class="fr-bug-row fr-bug-tools" role="group" aria-label="${w('Mark the picture','Marquer l’image')}">
      <span class="hint">${w('Mark it:','Marquer :')}</span>
      ${[['box',w('A box','Un cadre')],['arrow',w('An arrow','Une flèche')]].map(([k,l])=>`<button type="button" class="seg-b${FR_BUG.tool===k?' on':''}" data-act="fr-bug-tool" data-v="${k}" aria-pressed="${FR_BUG.tool===k}">${l}</button>`).join('')}
      <button type="button" class="btn ghost small" data-act="fr-bug-undo"${FR_BUG.marks.length?'':' disabled'}>${w('Undo','Annuler le dernier')}</button>
      <button type="button" class="btn ghost small" data-act="fr-bug-clear"${FR_BUG.marks.length?'':' disabled'}>${w('Clear','Tout effacer')}</button>
      <span class="hint">${FR_BUG.tool?w('Drag across the picture.','Faites glisser sur l’image.'):FR_BUG.marks.length?'':w('Choose one, then drag across the picture.','Choisissez-en un, puis faites glisser sur l’image.')}</span>
    </div>`:''}
    <div class="fr-bug-row">
      <label class="btn ghost small" for="fr-bug-file">${w('Use my own picture','Utiliser ma propre image')}</label>
      <input type="file" id="fr-bug-file" accept="image/*" hidden>
      <span class="hint">${sh&&sh.own?w('Your own picture.','Votre image.'):w('Paste one with Ctrl+V to swap it.','Collez-en une avec Ctrl+V pour la remplacer.')}</span>
    </div>
    <label class="admh-lbl" for="fr-bug-what">${w('What happened?','Que s’est-il passé ?')}</label>
    <textarea class="input" id="fr-bug-what" rows="3" maxlength="1500" required>${esc(FR_BUG.what)}</textarea>
    <label class="admh-lbl" for="fr-bug-exp">${w('What did you expect?','À quoi vous attendiez-vous ?')}</label>
    <textarea class="input" id="fr-bug-exp" rows="2" maxlength="1000">${esc(FR_BUG.exp)}</textarea>
    <p class="admh-lbl">${w('How bad is it?','C’est grave à quel point ?')}</p>
    <div class="fr-bug-sev" role="group">${FR_BUG_SEV.map(([k,en,f])=>`<button type="button" class="seg-b${FR_BUG.sev===k?' on':''}" data-act="fr-bug-sev" data-v="${k}" aria-pressed="${FR_BUG.sev===k}">${w(en,f)}</button>`).join('')}</div>
    ${FR_BUG.err?`<p class="err">${esc(FR_BUG.err)}</p>`:''}
    <details class="fr-bug-env"${FR_BUG.show?' open':''}><summary data-act="fr-bug-show">${w('What we send','Ce que nous envoyons')}</summary>
      <p class="hint">${w('This, the picture above, your words and nothing more. No password, no sign-in token, no letter and no line of chat is ever gathered.','Ceci, l’image ci-dessus, vos mots et rien de plus. Aucun mot de passe, aucun jeton de connexion, aucune lettre et aucune ligne de discussion n’est recueilli.')}</p>
      <dl id="fr-bug-env">${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
    <div class="fr-bug-row">
      <button type="button" class="btn fr-bug-send" data-act="fr-bug-send"${FR_BUG.busy||FR_BUG.shotBusy?' disabled':''}>${FR_BUG.busy?w('Sending…','Envoi…'):w('Send the report','Envoyer le rapport')}</button>
      <button type="button" class="btn ghost" data-act="fr-bug-close">${w('Cancel','Annuler')}</button>
    </div></div></div>`;
}
function frBugPaint(){
  if(!frBugMay())return;
  let r=document.getElementById('fr-bug-root');
  if(!r){r=document.createElement('div');r.id='fr-bug-root';r.setAttribute('data-no-tr','');document.body.appendChild(r);}
  const was=document.activeElement&&document.activeElement.id;
  r.innerHTML=FR_BUG.open?frBugSheet():'';
  frBugBtnSync();
  if(was&&r.querySelector('#'+was)){const el=r.querySelector('#'+was);el.focus();if(el.setSelectionRange&&el.value)el.setSelectionRange(el.value.length,el.value.length);}
}
if(frBugMay()){
  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest&&e.target.closest('#fr-bug-root [data-act],.fr-bar [data-act="fr-bug-open"]');if(!b)return;
    const a=b.getAttribute('data-act');
    if(a==='fr-bug-open')frBugOpen();
    else if(a==='fr-bug-close')frBugClose();
    else if(a==='fr-bug-send')frBugSend();
    else if(a==='fr-bug-sev'){FR_BUG.sev=b.getAttribute('data-v')||'wrong';frBugPaint();}
    else if(a==='fr-bug-tool'){const v=b.getAttribute('data-v');FR_BUG.tool=FR_BUG.tool===v?'':(v==='arrow'?'arrow':'box');frBugPaint();}
    else if(a==='fr-bug-undo'){FR_BUG.marks.pop();frBugPaint();}
    else if(a==='fr-bug-clear'){FR_BUG.marks=[];frBugPaint();}
    else if(a==='fr-bug-show')FR_BUG.show=!FR_BUG.show;
  });
  document.addEventListener('input',e=>{
    const t=e.target;if(!t||!t.id||!t.closest||!t.closest('#fr-bug-root'))return;
    if(t.id==='fr-bug-what')FR_BUG.what=t.value;else if(t.id==='fr-bug-exp')FR_BUG.exp=t.value;
  });
  document.addEventListener('change',e=>{
    const t=e.target;if(t&&t.id==='fr-bug-file'&&t.files&&t.files[0])frBugOwn(t.files[0]);
  });
  document.addEventListener('paste',e=>{
    if(!FR_BUG.open)return;
    const it=[...((e.clipboardData&&e.clipboardData.items)||[])].find(i=>i.type&&i.type.indexOf('image/')===0);
    if(!it)return;const f=it.getAsFile();if(f){e.preventDefault();frBugOwn(f);}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&FR_BUG.open){frBugClose();}});
  /* drawing a mark: pressed on the picture with a tool chosen, dragged, let go; a press that hardly moved draws nothing */
  document.addEventListener('pointerdown',e=>{
    const sv=e.target&&e.target.closest&&e.target.closest('#fr-bug-root .fr-bug-marks');
    if(!sv||!FR_BUG.tool||!FR_BUG.shot)return;
    e.preventDefault();
    const q=frMarkAt(sv,e);FR_BUG.draft={k:FR_BUG.tool,x1:q[0],y1:q[1],x2:q[0],y2:q[1]};
    try{sv.setPointerCapture(e.pointerId);}catch(err){}
  });
  document.addEventListener('pointermove',e=>{
    if(!FR_BUG.draft)return;
    const sv=document.querySelector('#fr-bug-root .fr-bug-marks');if(!sv)return;
    const q=frMarkAt(sv,e);FR_BUG.draft.x2=q[0];FR_BUG.draft.y2=q[1];sv.innerHTML=frBugMarksSvg();
  });
  document.addEventListener('pointerup',()=>{
    const m=FR_BUG.draft;if(!m)return;FR_BUG.draft=null;
    if(Math.hypot(m.x2-m.x1,m.y2-m.y1)>=6)FR_BUG.marks.push(m);
    frBugPaint();
  });
  document.addEventListener('pointercancel',()=>{if(FR_BUG.draft){FR_BUG.draft=null;frBugPaint();}});
  navAfter=(f=>function(){const r=f.apply(this,arguments);try{frTrail('page '+(S.view||'main'));frBugPaint();}catch(e){}return r;})(navAfter);
  if(document.readyState!=='loading')setTimeout(()=>{try{frBugPaint();}catch(e){}},0);
  else document.addEventListener('DOMContentLoaded',()=>{try{frBugPaint();}catch(e){}});
}

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.fbr={FBR,fbrHolds,fbrMay,fbrView,fbrAdmView,fbrLetter,frSwap,frBar,frSetCard,frMarkUrl,frMarkPaint,frSwapMay,frShopNote,frShopAll,frShopDoc,FR_FADE_HOLD,FR_SPEED,FR_CLOCK,regionSpeed,regionNow,regionMs,regMs,regNow,FR_BUG,FR_TRAIL,frBugMay,frBugEnv,frBugPopup,frBugNation,frBugOpen,frBugClose,frBugSend,frBugPaint,frShotTake,frTrail,frBugBake,frBugMarksSvg,frMarkAt,frArrowHead};}catch(e){}

