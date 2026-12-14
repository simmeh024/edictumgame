/* ───────── The Community Board's topic pages (2026-12-14, PR 2 of the board redesign, docs/community-board.md) ─────────
   A topic reads like a classic forum thread, and stays light: the replies come as before (one listener), the pages
   are cut from them in the browser, and nothing here is fetched before the board is opened.
   - Pages of CB_SHOW replies with numbered posts (#1 the topic), each number a link to its post
     (#community/<board>/<topic>/<n>); a topic opens on its first unread reply's page, the last page if read before,
     the first if never opened. Rows on a board link to a topic's pages.
   - The author column: a title earned by posts on the ladder below (a Chancery Club member may write their own),
     when they first posted, TS on the topic starter's replies; their name opens a card (visit, a letter, ignore).
   - Topic tools: follow, bookmark, copy the link, read as one page, print, report.
   - Bookmarks and the ignore list live in cbMe/{uid} (firestore.rules), read once when the board first needs them.
   - Edits say by whom, how often and why; staff may leave a moderator's note under a post (functions/board.js).
   - Quote takes up to five posts into a reply, each with the words chosen in it; a reply shows at once (greyed)
     while it is sent.
   - The topic starter may keep the first post as the topic's summary: later pages point to it.
   - New here: a nation's first topic; unanswered after 12 hours it is listed on the Ambassadors & Mentors board.
   - Templates for the kinds that need some structure (trade, diplomacy, help), filled in when the body is empty. */

/* the title a nation's board posts earn (cbUser n), the Roman way up */
const CBT_RK=[[0,'Plebeian'],[10,'Citizen'],[50,'Orator'],[150,'Tribune'],[400,'Senator'],[1000,'Consul'],[2500,'Pater Patriae']];
function cbtTitle(U){
  if(!U)return '';const n=Number(U.n)||0;let i=0;while(i<CBT_RK.length-1&&n>=CBT_RK[i+1][0])i++;
  const own=U.cl&&typeof U.ct==='string'&&U.ct?U.ct.slice(0,24):'';
  return `<span class="cbt-ti" title="${esc(CBT_RK[i][1])}: ${fmt0(n)} ${n===1?'post':'posts'} on the board">${esc(own||CBT_RK[i][1])}${i?` <i aria-hidden="true">${'◆'.repeat(i)}</i>`:''}</span>`;
}
/* the card under an author's name: their nation, a letter, and the ignore list */
function cbtCard(p,U){
  if(p.of||p.as)return '';const me=p.a===S.uid,w=S.mode==='world'&&!OBS&&!me,ig=!!(CB.me&&CB.me.ig[p.a]);
  return `<div class="cbt-card" role="group" aria-label="${esc(p.nm)}">${U&&U.t?`<span class="hint">Last posted ${esc(rel(U.t))}</span>`:''}<button type="button" class="linkish small" data-act="visit" data-id="${esc(p.a)}">Visit the nation</button>${w?`<button type="button" class="linkish small" data-act="dm-open" data-id="${esc(p.a)}">Send a letter</button><button type="button" class="linkish small" data-act="cbt-ign" data-u="${esc(p.a)}" data-nm="${esc(p.nm)}">${ig?'Stop ignoring':'Ignore their posts'}</button>`:''}</div>`;
}

/* ── the player's own lists: cbMe/{uid} {bm: {tid: [board, title, time]}, ig: {uid: name}} ── */
function cbtMe(){
  if(CB.meU!==S.uid&&S.db&&S.uid&&!OBS){CB.meU=S.uid;CB.me=null;
    S.db.doc('cbMe/'+S.uid).get().then(s=>{const d=s.exists&&s.data()||{},m=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};CB.me={bm:m(d.bm),ig:m(d.ig)};quietRender();},()=>{CB.me={bm:{},ig:{}};});}
  return CB.me;
}
function cbtMeSave(){const M=CB.me;if(M&&S.db&&S.uid)Promise.resolve().then(()=>S.db.doc('cbMe/'+S.uid).set({bm:M.bm,ig:M.ig})).catch(()=>toast('That could not be saved. Try again in a moment.'));}
function cbtIgnored(p){const M=CB.me;return !!(M&&p&&p.a&&!p.of&&!p.as&&p.a!==S.uid&&M.ig[p.a]&&!(CB.shown&&CB.shown[p.id]));}
/* the Bookmarks quick list (2026-12-14-board-redesign.js cbQuickList) */
function cbBmList(){
  const M=cbtMe();if(!M)return [];
  return Object.entries(M.bm).filter(([id,v])=>CB_ID.test(id)&&Array.isArray(v)&&cbBoardOk(v[0])).map(([id,v])=>({id,reg:v[0],ti:String(v[1]||'').slice(0,120),t:Number(v[2])||0,n:0})).sort((a,b)=>b.t-a.t);
}

/* ── pages ── */
function cbtStart(T,nu,n){
  const w=CB.pgWant;CB.pgWant=0;
  if(T.no)return Math.min(n,T.no<2?1:Math.floor((T.no-2)/CB_SHOW)+1);
  if(w)return w<0?n:Math.min(w,n);
  return nu>=0?Math.floor(nu/CB_SHOW)+1:T.since?n:1;
}
function cbtPgNav(pg,n){
  const ks=[...new Set([1,pg-1,pg,pg+1,n])].filter(k=>k>=1&&k<=n).sort((a,b)=>a-b),bt=(k,l,h)=>`<button type="button" class="cbt-pgb" data-act="cbt-pg" data-v="${k}"${l?` aria-label="${l}"`:''}>${h||k}</button>`;
  let h='',last=0;for(const k of ks){if(k-last>1)h+='<span aria-hidden="true">…</span>';h+=k===pg?`<b class="cbt-pgb on" aria-current="page">${k}</b>`:bt(k);last=k;}
  return `<nav class="cbt-pg" aria-label="Pages of this topic"><span class="cbt-pgn">Page ${pg} of ${n}</span>${pg>1?bt(pg-1,'Previous page','‹'):''}${h}${pg<n?bt(pg+1,'Next page','›'):''}</nav>`;
}
/* a board's row: links to a long topic's pages */
function cbPgLinks(reg,p){
  const n=Math.ceil((p.rc||0)/CB_SHOW);if(n<2)return '';
  return `<span class="cbt-rpg">${(n<5?[...Array(n).keys()].map(i=>i+1):[1,0,n-1,n]).map(k=>k?`<a href="#community/${reg}/${p.id}" data-act="cb-topic" data-reg="${reg}" data-t="${p.id}" data-pg="${k}" aria-label="Page ${k}">${k}</a>`:'…').join(' ')}</span>`;
}
/* later pages: the way to the topic's summary */
function cbtSumBar(p){return p.sm?`<p class="cbt-sum">The first post is the topic’s summary${p.ed?', updated '+esc(rel(p.ed)):''}. <button type="button" class="linkish small" data-act="cbt-pg" data-v="1">Read it</button></p>`:'';}
function cbtTools(T){
  const p=T.p;if(!p||p.hd)return '';const d=cbData(T.reg,T.id),me=S.mode==='world'&&!OBS&&!!S.uid,w=CB.watch&&CB.watch.get(T.id),on=!!(w&&w.f===1),bm=!!(CB.me&&CB.me.bm[T.id]),one=!!(CB.all&&CB.all[T.id]);
  return `<details class="cbt-tl"><summary class="btn ghost small">Topic tools</summary><div class="cbt-tlm" role="group" aria-label="Topic tools">${me?`<button type="button" class="linkish small" data-act="cb-follow" ${d} aria-pressed="${on}">${on?'✓ Following':'Follow'}</button><button type="button" class="linkish small" data-act="cbt-bm" ${d} aria-pressed="${bm}">${bm?'✓ Bookmarked':'Bookmark'}</button>`:''}<button type="button" class="linkish small" data-act="cb-link" ${d}>Copy link</button><button type="button" class="linkish small" data-act="cbt-one" data-t="${T.id}">${one?'Back to pages':'Read as one page'}</button><button type="button" class="linkish small" data-act="cbt-print" data-t="${T.id}">Print</button>${me&&p.a!==S.uid&&!p.of&&!p.as?`<button type="button" class="linkish small" data-act="cb-rep" ${d}>Report</button>`:''}</div></details>`;
}

/* a post's own address: #community/<board>/<topic>/<n> opens the topic on that post's page */
uxHashView=(f=>function(hash){const m=/^community\/([a-z]{2,40})\/([A-Za-z0-9]{20})\/(\d{1,4})$/.exec(hash);
  if(m){const T=CB.topic;if(T&&T.id===m[2]){T.no=+m[3];T.pg=null;T.jumped=false;cbJumpNew(T);}else{CB.pend=[m[1],m[2]];CB.pendNo=+m[3];}return 'community';}
  return f.apply(this,arguments);})(uxHashView);
cbOpenTopic=(f=>function(){const no=CB.pendNo||0;CB.pendNo=0;f.apply(this,arguments);if(CB.topic)CB.topic.no=no;})(cbOpenTopic);
cbJumpNew=(f=>function(T){
  if(!T||!T.no||T.jumped||CB.topic!==T)return f.apply(this,arguments);T.jumped=true;
  setTimeout(()=>{const L=CB.reps&&CB.reps.list,x=T.no<2?T.p:L&&L[T.no-2],el=x&&document.getElementById('cb-'+x.id);if(el&&CB.topic===T){try{el.scrollIntoView({block:'start'});}catch(e){}el.classList.add('cb-flash');setTimeout(()=>el.classList.remove('cb-flash'),1600);}},60);
})(cbJumpNew);

/* ── New here: topics no one else has answered for 12 hours, on the Ambassadors & Mentors board (cbNew, read once
   every two minutes at most while the board is open) ── */
function cbtNewHere(){
  const N=CB.nh,now=Date.now();
  if(S.db&&(!N||now-N.at>120e3)){const M=CB.nh={at:now,list:N?N.list:null};
    S.db.collection('cbNew').where('t','<',now-12*3600e3).where('t','>',now-14*DAY).orderBy('t','desc').limit(20).get()
      .then(qs=>{M.list=qs.docs.map(d=>({id:d.id,...d.data()})).filter(x=>CB_ID.test(x.id)&&/^[a-z]{2,40}$/.test(x.reg));quietRender();},()=>{M.list=[];});}
  const L=CB.nh&&CB.nh.list;if(!L||!L.length)return '';
  return `<section class="cbt-nhs" aria-labelledby="cbt-nhs-h"><h2 class="h3" id="cbt-nhs-h">New here, and no answer for 12 hours</h2><ul class="cb-fwl-l">${L.map(x=>`<li><a href="#community/${x.reg}/${x.id}" data-act="cb-topic" data-reg="${x.reg}" data-t="${x.id}"><span class="cb-fwl-t">${esc(String(x.ti||'').slice(0,120))}</span><span class="cb-fwl-s">${esc(String(x.nm||'').slice(0,80))} in ${esc(cbBoardName(x.reg))} · ${esc(rel(Number(x.t)||0))}</span></a></li>`).join('')}</ul></section>`;
}
cbBoardPage=(f=>function(){const h=f.apply(this,arguments);return CB.bd&&CB.bd.reg===CB_AMM.id?h.replace('<div class="cbx-tools">',cbtNewHere()+'<div class="cbx-tools">'):h;})(cbBoardPage);

/* ── templates: a kind's outline, written into an empty post (or over another kind's untouched outline) ── */
const CBT_TPL={trade:'Offering: \nWanting: \nUntil: \n\n[offer: 10 iron for 8 food]',diplomacy:'A treaty between: \nTerms:\n- \n- \nIt lasts until: ',help:'What I want to do: \nWhat I tried: \nWhat happened instead: '};
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='cb-f-tg')return;
  const x=document.getElementById('cb-f-x'),v=CBT_TPL[t.value];if(!x||!(x.value.trim()===''||Object.values(CBT_TPL).includes(x.value)))return;
  x.value=v||'';x.dispatchEvent(new Event('input',{bubbles:true}));if(v)try{x.focus();x.setSelectionRange(v.indexOf(':')+2,v.indexOf(':')+2);}catch(err){}});

/* the words chosen in a post, kept as Quote is pressed (the press may clear the selection) */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('[data-act="cb-quote"]');if(!b)return;
  const id=b.dataset.r||b.dataset.t,el=document.getElementById('cb-'+id),s=window.getSelection&&getSelection(),x=s&&!s.isCollapsed&&el&&el.contains(s.anchorNode)?s.toString().replace(/\s+/g,' ').trim().slice(0,300):'';
  CB.selQ=x?{i:id,x}:null;},true);
/* before the usual handlers: the page a row's link asks for, and the page a jump needs */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,T=CB.topic;
  if(a==='cb-topic'){CB.pgWant=Number(el.dataset.pg)||0;if(T&&T.id===el.dataset.t&&CB.pgWant){T.pg=Math.max(1,CB.pgWant);CB.pgWant=0;}return;}
  if(a==='cb-jump'&&T&&T.pg&&CB.reps&&CB.reps.list){const L=CB.reps.list,i=el.dataset.id?L.findIndex(x=>x.id===el.dataset.id):T.nu;
    if(i>=0&&Math.floor(i/CB_SHOW)+1!==T.pg&&!(CB.all&&CB.all[T.id])){T.pg=Math.floor(i/CB_SHOW)+1;render();}}},true);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='cbt-')return;
  const T=CB.topic,reg=el.dataset.reg,t=el.dataset.t,r=el.dataset.r||'';
  if(a==='cbt-pg'){if(!T)return;T.pg=+el.dataset.v||1;render();const n=document.querySelector('.cbt-pg')||document.querySelector('.cb-post');if(n)try{n.scrollIntoView({block:'start'});}catch(err){}return;}
  if(a==='cbt-no'){e.preventDefault();const u=location.origin+location.pathname+el.getAttribute('href');
    Promise.resolve().then(()=>navigator.clipboard.writeText(u)).then(()=>toast(`The link to post ${el.textContent} is copied.`),()=>toast('The post’s link: '+u));return;}
  if(a==='cbt-one'||a==='cbt-print'){CB.all=CB.all||{};CB.all[t]=a==='cbt-print'||!CB.all[t];render();if(a==='cbt-print')setTimeout(()=>{try{window.print();}catch(err){}},150);return;}
  if(a==='cbt-card'){const id=el.dataset.id;if(!id)return;CB.card=CB.card===id?'':id;if(CB.card)cbtMe();render();return;}
  if(a==='cbt-show'){(CB.shown=CB.shown||{})[el.dataset.id]=1;render();return;}
  if(a==='cbt-bm'||a==='cbt-ign'){const M=cbtMe();if(!M){toast('One moment: your lists are still loading.');return;}
    if(a==='cbt-bm'){if(M.bm[t])delete M.bm[t];else if(Object.keys(M.bm).length>=100){toast('You have 100 bookmarks: remove one first.');return;}else M.bm[t]=[reg,T&&T.p?T.p.ti.slice(0,120):'',Date.now()];toast(M.bm[t]?'Bookmarked. Find it under Bookmarks on the board’s front page.':'The bookmark is gone.');}
    else{const u=el.dataset.u;if(M.ig[u])delete M.ig[u];else if(Object.keys(M.ig).length>=200){toast('You ignore 200 nations: stop ignoring one first.');return;}else M.ig[u]=String(el.dataset.nm||'').slice(0,80);CB.card='';toast(M.ig[u]?`You no longer see ${M.ig[u]}’s posts, unless you choose to.`:'You see their posts again.');}
    cbtMeSave();render();return;}
  if(a==='cbt-note'){CB.ask={t,r,a:'note'};CB.moX=null;render();const i=document.getElementById('cbt-mo-x');if(i)try{i.focus();}catch(err){}return;}
  if(a==='cbt-note-yes'){const i=document.getElementById('cbt-mo-x'),note=String(CB.moX!=null?CB.moX:i?i.value:'').trim().slice(0,200);if(CB.busy)return;CB.busy='mod';
    cbCall({op:'cbMod',act:'note',reg,topic:t,...(r?{reply:r}:{}),note}).then(()=>{CB.ask=null;CB.moX=null;toast(note?'The note is under the post.':'The note is gone.');},err=>cbErr(err,'note')).then(()=>{CB.busy='';render();});return;}
  if(a==='cbt-ct'){const i=document.getElementById('cbs-ct'),ct=String(CB.ctv!=null?CB.ctv:i?i.value:'').trim().slice(0,24);if(CB.busy)return;CB.busy='ct';render();
    cbCall({op:'cbSig',sg:(cbUser(S.uid)||{}).sg||'',ct}).then(()=>{CB.ctv=null;const d=Object.assign({},cbUser(S.uid)||{});if(ct)d.ct=ct;else delete d.ct;CB.users.set(S.uid,{d,at:Date.now()});toast(ct?'Your board title is saved.':'Your posts show the title they earn again.');},err=>cbErr(err,'title')).then(()=>{CB.busy='';render();});return;}
});
/* what is typed in the note and the title, kept while the page redraws */
document.addEventListener('input',e=>{const t=e.target,id=t&&t.id;if(id==='cbt-mo-x')CB.moX=t.value.slice(0,200);else if(id==='cbs-ct')CB.ctv=t.value.slice(0,24);});
/* Customise › Community Board: a Chancery Club member's own board title */
cbSigSec=(f=>function(n){const h=f.apply(this,arguments),d=SHOP.doc,now=Date.now();if(!(d&&d.vip&&d.vip.until>now)||S.mode!=='world')return h;const U=cbUser(S.uid)||{};
  return h.replace('<h3 class="sub-h">',`<div class="cbt-cts"><label class="lbl" for="cbs-ct">Your board title (Chancery Club)</label><div class="row"><input class="input" id="cbs-ct" maxlength="24" value="${esc(CB.ctv!=null?CB.ctv:U.ct||'')}" placeholder="In place of the title your posts earn"><button type="button" class="btn ghost" data-act="cbt-ct"${CB.busy==='ct'?' disabled':''}>Save title</button></div></div><h3 class="sub-h">`);})(cbSigSec);
