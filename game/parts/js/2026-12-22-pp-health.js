/* ───────── Par Pari in the staff portal: Numbers › Par Pari (docs/par-pari.md › Par Pari in the staff portal) ─────────
   How Par Pari is played: each UTC day's matches, the nations playing and the new ones, how many matches go to computer
   nations, the swaps and the stand-ins, how often the attacker wins, the Seals gained and lost (and how soon a nation
   playing every match would reach Porphyry at that rate), each group's nations and average Seals this season, and each
   theme's matches and attackers' wins. The server counts it (functions/parpari.js ppHealth, the admin op ppHealth).
   Only admins open it, so it is a lazy page (1250-lazy-pages.js): game/lazy/pphealth.js draws it and handles its
   button. What stays here: its state, the fetch, the menu's icon and the route. */
const PPHA={d:null,busy:false,err:''};
ADM_ICONS['admin-parpari']=NAV_ICONS.parpari||NAV_SVG('<rect x="4" y="5" width="9" height="13" rx="1.5"/><rect x="11" y="6" width="9" height="13" rx="1.5"/>');
async function pphaLoad(){
  if(PPHA.busy)return;PPHA.busy=true;PPHA.err='';if(S.view==='admin-parpari')render();
  try{PPHA.d=await adminRequest({op:'ppHealth'});}catch(e){PPHA.err=e.message||'Par Pari’s numbers could not be fetched.';}
  PPHA.busy=false;if(S.view==='admin-parpari')render();
}
/* what the lazy file may use of the game (an object's keys survive minification; the game's own names do not) */
LZ_API.pphealth=()=>({S,PPHA,esc,render,adminTime,pphaLoad,fmt0});
function pphaView(){
  if(!PPHA.d&&!PPHA.busy&&!PPHA.err)setTimeout(pphaLoad,0);
  const m=lzMod('pphealth');
  return admShell('admin-parpari',m?m.view():'<p class="eyebrow">Admin portal</p><h1 class="display">Par Pari</h1>'+lzWait('pphealth','Par Pari’s numbers'));
}
ADM_VIEWS.push('admin-parpari');
shell=(f=>function(){if(S.view==='admin-parpari'&&S.isOwner)return pphaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-parpari'&&S.view!=='admin-parpari')Object.assign(PPHA,{d:null,err:''});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppHealth={PPHA,pphaLoad};}catch(e){}
