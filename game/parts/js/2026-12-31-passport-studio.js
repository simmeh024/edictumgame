/* ───────── the Passport Studio: its place in the game (31 December 2026; docs/customise.md) ─────────
   The passport is in the nation's record (n.pp; ppDesign reads it, ppSave writes it). This part opens the Studio that
   designs it, game/lazy/ppstudio.js, fetched when it is first opened: from its card among the Studios, from Customise ›
   Passport and the Passport page (ppLookHTML), from another Studio's bar (stuOpen) and from a link to one of its pieces
   (unlockShow: at {tab, id}).
   d the passport being designed ({c, g, s, hs}), src what it was when it was opened, hist and fut the steps back and on, tab
   the part shown (c cover, g pages, s stamp), g the kind of it, kd and q the kind of emblem and the word looked for, all
   the kinds whose locked pieces are all shown, tr the locked piece tried on, at the piece a link asked for; v the side on the
   stage (c cover, g page, b identity page, s stamp), l the piece of it that is chosen (-1 none), z how far it is zoomed in, big
   whether the stage is alone, cmp the version it is compared with (saved, v0 kept, h0 issued before) */
const PPS={on:false,d:null,src:'',hist:[],fut:[],tab:'c',g:'',kd:'',q:'',all:new Set(),tr:null,at:'',opener:null,v:'c',l:-1,z:1,big:false,cmp:'saved'};
LZ_API.ppstudio=()=>({S,PPS,UNLOCKS,DAY,esc,clone,toast,render,stuSwitch,sdrBase,sdrKeep,sdrDrop,sdrValid,ppDesign,ppSave,ppCoverSVG,ppPageSVG,ppBioSVG,ppStampSVG,ppHolder,ppUvTile,ppTexture,ppFoil,ppOrnament,ppEmblem,ppIconSVG,
  ppPagePattern,ppWmBld,PP_LAYS,PP_WM,PP_NUM,PP_WORDS,PP_T2,PP_TINT,PP_INK,NPC_NATIONS,czLocked,czCharge,czText,czProgMap,czUndoPush,unlockHow,uxUnlockInfo,uxOpen:(v,s,t)=>uxOpen(v,s,t),fmtDate,CZ_LOCK,
  PPL,pplFix,pplRead,pplText,pplFrom,pplBody,pplCover,pplStampO,pplAt,pplDate,ppMakes,ppEntry,ppFont,ppFlagCols,ppRgb,ppTintOf,ppInkIs,ppCol,ppFoilTone,ppClear,cuContrast,PPG_IS,PPG_IN,ppGp,ppVersions,PPV_MAX,
  reg:()=>REG,kinds:AS_KD,kindOf:semKind,norm:asNorm,words:k=>CZ_CHB[k]||''});
function ppStudio(at){
  if(!S.nation||OBS||PV||PPS.on)return;PPS.opener=document.activeElement;let el=document.getElementById('pp-stu');
  if(!el){el=document.createElement('div');el.id='pp-stu';el.className='cst ppst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Passport Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');PPS.on=true;
  el.innerHTML=`<div class="cst-bar"><h2 class="cst-h">Passport Studio</h2></div>${lzWait('ppstudio','the Passport Studio')}`;
  lzLoad('ppstudio').then(M=>{if(PPS.on)M.open(el,at);},()=>{if(!PPS.on)return;PPS.on=false;el.hidden=true;el.innerHTML='';document.documentElement.classList.remove('cst-on');toast('The Passport Studio could not be loaded. Check the connection and try again.');});
}
function ppStudioShut(){const u=PPS.on&&lzMod('ppstudio');if(u)u.close();}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-pps="open"]');if(el){e.preventDefault();ppStudio(el.dataset.v?{tab:el.dataset.v}:null);}});
/* A Studio that is shut stays on the page, hidden. It was still marked as an open window then, and whatever waits for a page
   without one (Ctrl+K, the keyboard's shortcuts, the notices of war) waited until the game was loaded again. Every Studio
   opens and shuts with html.cst-on, so that is when the marks are set right */
if(typeof MutationObserver==='function')new MutationObserver(()=>{for(const e of document.querySelectorAll('.cst[role="dialog"]'))if(e.hidden)e.removeAttribute('aria-modal');else e.setAttribute('aria-modal','true');}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
/* what the search finds it by */
{const x=UX_SETTINGS.find(x=>x.v==='focus:passport');if(x)Object.assign(x,{l:'Passport Studio: cover, pages and entry stamp',words:x.words+' designer design layout layers drag own colour color mix version versions guilloche stamp maker',target:'#cz-sec-p [data-pps="open"]'});}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.passport=()=>({PPS,ppStudio,ppStudioShut,ppDesign,mod:()=>lzMod('ppstudio')});}catch(e){}
