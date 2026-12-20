/* ───────── start-up truth (Operation Initium Maxima, idea 8, 11 Dec 2026) ─────────
   The page paints first from this browser's copy of the nation, and connect's first read of the saved nation lands a
   moment later (4.2 s from Mexico at the 75th percentile, 28 Nov 2026). Until it lands, the figures only the server
   settles (land credits, stockpiles and income, population, unread counts) are drawn dimmed, the side bar's status
   says Syncing, and the menu keeps the pages and the staff pill the last visit showed, so nothing pops in when the
   account's roles arrive.
   BOOT.st, also window.__edictum.boot and <html data-boot>:
     local  painted from this browser's copy, the saved nation not read yet;
     ready  the saved nation is read, or could not be (offline: the side bar says so);
     late   no answer after BOOT_LATE: the figures are drawn plainly again, the status still says Syncing;
     none   nothing to settle: no copy here (founding, or Opening your nation…), observing, browser-only.
   An 'edictum:boot' event says each change. */
const BOOT_LATE=15000,BOOT_NAV_HOLD=8000,LS_NAVKEEP='edictum.navKeep'+LS_SUF;
var BOOT={st:'none',at:0,ms:0,keep:null,hold:0,sig:''};
function bootSet(st){
  if(BOOT.st===st)return;BOOT.st=st;
  const h=document.documentElement;h.dataset.boot=st;h.classList.toggle('ed-syncing',st==='local');
  if(window.__edictum){window.__edictum.boot=st;if(st!=='local'&&BOOT.at&&!BOOT.ms)window.__edictum.bootMs=BOOT.ms=Math.round(performance.now()-BOOT.at);}
  window.dispatchEvent(new CustomEvent('edictum:boot',{detail:st}));
}
/* before the first paint: a signed-in account (connect reads its save) with its nation in this browser */
function bootBegin(){
  let u='',has=false;try{u=localStorage.getItem('edictum.uid'+LS_SUF)||'';has=!!localStorage.getItem(LS_KEY);}catch(e){}
  if(OBS||PV||!has||!u||u==='-'||!window.claude||typeof window.claude.use!=='function')return bootSet('none');
  try{const k=JSON.parse(localStorage.getItem(LS_NAVKEEP)||'null');if(k&&k.u===u&&Array.isArray(k.g))BOOT.keep=k;}catch(e){}
  BOOT.at=performance.now();bootSet('local');
  setTimeout(()=>{if(BOOT.st==='local')bootSet('late');},BOOT_LATE);
}
/* connect: the save is read or could not be (ready), or connect gave up (none: browser-only, signed out) */
function bootDone(st){
  if(BOOT.st!=='local'&&BOOT.st!=='late')return;
  bootSet(st);
  /* the kept pages stay a moment longer: roles and seats come with listeners that answer after the save */
  if(BOOT.keep&&st==='ready'){BOOT.hold=performance.now()+BOOT_NAV_HOLD;setTimeout(()=>{BOOT.hold=0;quietRender();},BOOT_NAV_HOLD+50);}
}
const bootHolding=()=>!!BOOT.keep&&(BOOT.st==='local'||BOOT.st==='late'||performance.now()<BOOT.hold);
/* the staff pill as shell draws it (connect: Admin, Mod, Ambassador; the Mentor Desk's list for Mentor) */
function bootPillKind(){
  if(S.mode==='local'||OBS)return '';
  return S.isOwner?'adm':S.isMod?'mod':S.isAmb&&!PV?'amb':!PV&&isMentorId(myId())?'mentor':'';
}
const BOOT_PILLS={adm:'<a class="adm-pill" href="#admin" data-act="admin-open" title="Open the admin portal">Admin</a>',
  mod:'<a class="adm-pill mod" href="#admin-reports" data-act="admin-open" title="Open the moderator portal">Mod</a>',
  amb:'<a class="adm-pill amb" href="#amb" data-act="admin-open" title="Open the ambassador’s portal">Ambassador</a>',
  mentor:'<a class="adm-pill mentor" href="#mentors" data-act="go" data-v="mentors" title="Open the Mentor Desk">Mentor</a>'};
/* The menu: while the kept list holds, a page the last visit showed and this one does not yet is put back where it was;
   once settled, the list is kept again whenever it changes (one write a change, not a draw). Wrapped as the game starts,
   round every part's own menu wrapper (the Reach's, Staff's), so the list kept is the menu drawn. */
function bootNavWrap(){if(BOOT.wrapped)return;BOOT.wrapped=true;const base=navGroups;navGroups=function(){
  const g=base.apply(this,arguments);
  if(!Array.isArray(g)||NAVP.raw||OBS||PV)return g;
  if(bootHolding()){
    const have=new Set();for(const x of g)for(const it of x.items)have.add(it[0]);
    for(const [k,l,items] of BOOT.keep.g){
      if(!Array.isArray(items))continue;
      let grp=g.find(x=>x.k===k);
      for(let i=0;i<items.length;i++){const it=items[i];if(!Array.isArray(it)||have.has(it[0]))continue;
        if(!grp){grp={k,l:String(l||''),items:[]};g.push(grp);}
        /* after the kept page before it, if that is here */
        let at=0;for(let j=i-1;j>=0;j--){const p=grp.items.findIndex(x=>x[0]===(items[j]||[])[0]);if(p>=0){at=p+1;break;}}
        grp.items.splice(at,0,[String(it[0]),String(it[1]||it[0])]);have.add(it[0]);}
    }
    return g;
  }
  if(BOOT.st==='ready'&&S.uid){
    const p=bootPillKind(),sig=p+'|'+g.map(x=>x.k+':'+x.items.map(i=>i[0]).join(',')).join('|');
    if(sig!==BOOT.sig){BOOT.sig=sig;try{localStorage.setItem(LS_NAVKEEP,JSON.stringify({u:S.uid,p,g:g.map(x=>[x.k,x.l,x.items.map(i=>[i[0],i[1]])])}));}catch(e){}}
  }
  return g;
};}
/* the side bar's staff pill, the same way */
shell=(f=>function(){
  const h=f.apply(this,arguments);
  if(!bootHolding()||!BOOT_PILLS[BOOT.keep.p]||typeof h!=='string')return h;
  const w=h.indexOf('<div class="side-who">');if(w<0)return h;
  /* after the nation's button come the pill, if one is drawn, then the menu's ▾, the epithet and the stamps
     (2026-12-18-nav-header.js): the kept pill goes where the pill would be, unless one is drawn already */
  const b=h.indexOf('</button>',w);if(b<0||/^<(?:a|button)\b[^>]*\bclass="adm-pill/.test(h.slice(b+9,b+200)))return h;
  return h.slice(0,b+9)+BOOT_PILLS[BOOT.keep.p]+h.slice(b+9);
})(shell);
start=(f=>function(){bootNavWrap();bootBegin();return f.apply(this,arguments);})(start);

/* ───────── land credits while the region loads (19 December 2026) ─────────
   The owner: the Map badge, for a brief second, always showed more land credits than the player had to spend. Land
   credits are what the nation earned less the claims that hold land (territory), and which claims hold land depends on
   the region's nations and on its falls (the sieges, wrConnect). The falls came seconds after the nations, and in
   between every nation whose capital fell stood on the map with its claims, cancelling the player's own: Eternia's
   badge went +17, +105, +18. The falls are now kept in this browser and read first (wrKept), and settling and claiming
   wait for them (landWaitWhy), but a first visit, or a fall made since the last one, still has that moment.
   So until the map has both (lcSure), the player's own count is the one last known for sure, kept here (LC_KEEP), moved
   on by the credits earned and the claims made since, and never more than the map now reads (the falls still to come
   only ever take credits away). With none kept: the count from before the region came (no other nation's land yet),
   or none at all. Such a figure is dimmed (html.ed-lcguess), as the start-up's are. */
const LC_KEEP='edictum.lcKeep'+LS_SUF;
var LCST={k:null,at:0,pre:null,on:false};
function lcSure(){return S.mode!=='world'||!!OBS||!!PV||!!worldHeardAt&&!!WR.ready;}
function lcKept(){
  if(!LCST.k)try{const k=JSON.parse(localStorage.getItem(LC_KEEP)||'null');if(k&&typeof k.u==='string'&&[k.v,k.e,k.c].every(Number.isFinite))LCST.k=k;}catch(e){}
  return LCST.k&&LCST.k.u===myId()?LCST.k:null;
}
/* the count now known for sure, kept: looked at again when it or the claims change, else every few seconds */
function lcKeep(n,v){
  const k=lcKept(),c=n.claims.length,now=Date.now();if(k&&k.v===v&&k.c===c&&now-LCST.at<5000)return;
  LCST.at=now;const e=landEarned(n);if(k&&k.v===v&&k.c===c&&k.e===e)return;
  LCST.k={u:myId(),v,e,c};try{localStorage.setItem(LC_KEEP,JSON.stringify(LCST.k));}catch(e){}
}
function lcGuess(n,v){
  const k=lcKept(),g=k?Math.max(0,Math.round(k.v+landEarned(n)-k.e-(n.claims.length-k.c))):null;
  if(!worldHeardAt){LCST.pre=v;return g==null?v:g;}
  return Math.min(v,g!=null?g:LCST.pre!=null?LCST.pre:0);
}
landCredits=(f=>function(n){
  const v=f.apply(this,arguments);
  if(!n||n!==S.nation||n.npc||!Array.isArray(n.claims)||cellOf(n.loc)<0||lcPaused(n))return v;
  const sure=lcSure();let r=v;
  try{if(!sure)r=lcGuess(n,v);else if(S.mode==='world'&&!OBS&&!PV)lcKeep(n,v);}catch(e){r=v;}
  if(LCST.on!==!sure){LCST.on=!sure;try{document.documentElement.classList.toggle('ed-lcguess',LCST.on);}catch(e){}}
  return r;
})(landCredits);
