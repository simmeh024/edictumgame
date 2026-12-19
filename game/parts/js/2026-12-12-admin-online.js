/* ───────── Online players, round two (12 Dec 2026) ─────────
   The admin portal's Online players page (#admin-online), drawn here; the data is functions/admin.js onlinePlayers,
   refreshed every 30 seconds while the page is open (0500-portal-clock.js). The owner's picks from the ideas list:
   zebra stripes (1), a click anywhere on a row opens Inspect (2), the header row stays in view while the list scrolls
   (3), a compact view (4), a dot that says how recently each player was seen (5), columns that sort (8), a search box
   for a nation's name (10), the role and badge pills (14: the team's roles from the lists the game already reads,
   Founder and Club from the server) and a small chart of the online count (20). The chart first drew the last hour
   from this browser's own checks while the page was open; since 13 Dec 2026 it draws the last 24 hours from the
   server's own count every five minutes (functions/online-log.js, on the front page's tick), whether or not anyone
   has the page open, with this page's latest check as its last point. A pointer over it reads out any point.
   The page (its table, its chart and its controls) is a lazy page since 19 December 2026, game/lazy/onlineadmin.js:
   only staff open it, and the start-up total had reached its ceiling (scripts/load-budget.json). The game keeps what
   every player's tab reports (below: aonDoing, read by src/shim.js) and the way in (admOnlineBody, called by
   0500-portal-clock.js, which also refreshes the data, ADMX.online). */
/* the page, drawn by the lazy file (or a word that it is on its way); what the file may use is lent here, after the
   loader (1250-lazy-pages.js). findNation and render are wrapped by the game after it makes them, so they are lent as calls */
LZ_API.onlineadmin=()=>({S,ADMX,HASH_VIEW,ADM_NAV_HOME,NAV_LABELS,NAV_ICONS,NAV_PARENT,ADM_ICONS,SHOP_BRASS,esc,regName,flagSVG,adminTime,rolePills,findNation:(...a)=>findNation(...a),render:(...a)=>render(...a)});
function admOnlineBody(){const m=lzMod('onlineadmin');return m?m.body():lzWait('onlineadmin','the Online players');}
/* the hour's log a browser kept before the server counted (13 Dec 2026) is no longer read: cleared as the game loads */
try{localStorage.removeItem('ed.admOnline.log');}catch(e){}
/* What a player is doing, for this page: read by src/shim.js with each save-health report (at most every 15 seconds,
   once a minute while the tab is in front), so it costs no write of its own. The tab within the page (the address's
   second part, when it is a word), the nation visited, typing (a key pressed in a text box in the last 30 seconds:
   never what was typed), the title of the dialog in front, seconds since the last input, and a tab in the background. */
const AON_ACT={t:Date.now(),k:0};
for(const k of ['pointerdown','pointermove','wheel','touchstart','scroll'])window.addEventListener(k,()=>{AON_ACT.t=Date.now();},{passive:true,capture:true});
window.addEventListener('keydown',()=>{AON_ACT.t=AON_ACT.k=Date.now();},{passive:true,capture:true});
function aonDialogTitle(){
  /* a dialog in sight; not an open <dialog> that says it is something else (the admin menu on a wide screen is a
     complementary <dialog open>) */
  const ds=[...document.querySelectorAll('dialog,[role="dialog"],[role="alertdialog"]')].filter(d=>(d.tagName!=='DIALOG'||d.open)
    &&(!d.hasAttribute('role')||/^(dialog|alertdialog)$/.test(d.getAttribute('role')))&&!d.hidden&&d.getAttribute('aria-hidden')!=='true'&&d.getClientRects().length);
  const d=ds[ds.length-1];if(!d)return '';
  let t=d.getAttribute('aria-label')||'';
  const lb=!t&&d.getAttribute('aria-labelledby');if(lb){const e=document.getElementById(lb.split(/\s+/)[0]);if(e)t=e.textContent||'';}
  if(!t){const h=d.querySelector('h1,h2,h3,h4');if(h)t=h.textContent||'';}
  return t.replace(/\s+/g,' ').trim().slice(0,40)||'a dialog';
}
function aonDoing(now=Date.now()){
  const h=(location.hash||'').slice(1).split('/'),ae=document.activeElement;
  const box=!!ae&&(ae.isContentEditable||ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|reset|range|color|file|image|hidden)$/i.test(ae.type||'')));
  let pv='';if(h[0]==='visit')try{pv=decodeURIComponent(h[1]||'');}catch(e){pv='';}
  return {ps:h[0]!=='visit'&&/^[a-z][a-z0-9-]{0,39}$/.test(h[1]||'')?h[1]:'',pv,ty:box&&now-AON_ACT.k<30000,dl:aonDialogTitle(),
    ix:Math.max(0,Math.floor((now-AON_ACT.t)/1000)),bg:!!document.hidden};
}
if(window.__edictum)window.__edictum.doing=aonDoing;
