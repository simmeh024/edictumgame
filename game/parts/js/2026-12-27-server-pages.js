/* ───────── pages kept on the server (27 December 2026; docs/server-pages.md) ─────────
   A lazy page (1250-lazy-pages.js) is a file anyone can read. A page that must not be read before a player has reached it
   is kept on the server instead, and comes from a one-time address: spgLoad(part, ask) asks for the address (ask:
   the server's op) and loads it as the lazy page sp-<part>. A failed load gives its address up, so trying again asks for a
   new one.
   And the way in to the admin portal's page for them, Publishing › Pages on the server (game/lazy/srvpages.js). */
const SPG={ld:Object.create(null)};
function spgLoad(part,ask){
  const nm='sp-'+part;if(LZ.mods[nm])return Promise.resolve(LZ.mods[nm]);if(SPG.ld[nm])return SPG.ld[nm];
  const p=(async()=>{
    const r=await ask(part);if(!r||typeof r.url!=='string'||!/^\/sp\/[\w-]{43}\.js$/.test(r.url))throw new Error('no address');
    LZ_URL[nm]=r.url;delete LZ.bad[nm];
    try{return await lzLoad(nm);}finally{delete LZ_URL[nm];}
  })();
  SPG.ld[nm]=p;p.catch(()=>{}).finally(()=>{delete SPG.ld[nm];});
  return p;
}
/* another version's page is loaded in its place (an admin's look) */
function spgForget(part){const nm='sp-'+part;delete LZ.mods[nm];delete LZ.bad[nm];if(window.EdictumLazy)delete window.EdictumLazy[nm];}
/* what they may use of the game: 2026-12-27-research-more.js */

/*@lazy staff*/
const SPGA={d:null,far:null,busy:false,err:'',msg:'',work:'',file:null,note:'',use:false,ask:'',see:null};
ADM_ICONS['admin-srvpages']=NAV_SVG('<path d="M4 4.5h12v4H4zM4 11.5h12v4H4z"/><path d="M6.5 6.5h.01M6.5 13.5h.01M9.5 6.5h4M9.5 13.5h4"/>');
async function spgaLoad(){
  if(SPGA.busy)return;SPGA.busy=true;SPGA.err='';if(S.view==='admin-srvpages')render();
  try{SPGA.d=await adminRequest({op:'srvPg'});}catch(e){SPGA.err=e.message||'The pages could not be fetched.';}
  SPGA.busy=false;if(S.view==='admin-srvpages')render();
  try{SPGA.far=await adminRequest({op:'srvPgFar'});}catch(e){SPGA.far={err:e.message||'The nations could not be counted.'};}
  if(S.view==='admin-srvpages')render();
}
LZ_API.srvpages=()=>({S,SPGA,esc,render:(...a)=>render(...a),adminRequest,adminTime,toast,spgaLoad,spgLoad,spgForget,regName,fmt0});
function spgaView(){
  if(!SPGA.d&&!SPGA.busy&&!SPGA.err)setTimeout(spgaLoad,0);
  const m=lzMod('srvpages');
  return admShell('admin-srvpages',m?m.view():'<p class="eyebrow">Admin portal</p><h1 class="display">Pages on the server</h1>'+lzWait('srvpages','the pages'));
}
ADM_VIEWS.push('admin-srvpages');
/* the staff file has the portal's styles: this page asks for it too when it is the first one opened (2026-12-19-staff-lazy.js) */
shell=(f=>function(){if(S.view==='admin-srvpages'&&S.isOwner){if(LZ_API.staff)lzMod('staff');return spgaView();}return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-srvpages'&&S.view!=='admin-srvpages')Object.assign(SPGA,{d:null,far:null,err:'',msg:'',work:'',file:null,note:'',use:false,ask:'',see:null});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.serverPages={SPG,SPGA,spgLoad,spgForget,spgaLoad};}catch(e){}
/*@lazy-end*/
