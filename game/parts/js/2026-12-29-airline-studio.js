/* ───────── the Airline Studio: its place in the game (29 December 2026; docs/air-routes.md) ─────────
   The owner asked for "a studio to change the national airline logo". The airline is in the nation's record (n.aln, and what
   an airline without one looks like: airlineOf, 2026-12-28-air-routes.js); this part opens the Studio, puts its card among
   the other Studios and into their bars, and shows the airline on the nation page. The logos are drawn by game/lazy/airlogo.js,
   the aircraft at its gate by game/lazy/airfield.js (of the laboratory's pieces, labart.js), and the Studio itself is
   game/lazy/airstudio.js: none is fetched before something here needs it. It is open to a nation with an Airport, finished
   or being built. */
/* d the airline being designed ({n, c, b, p, lg}), src what it was when it was opened, hist and fut the steps back and on,
   tab the tools shown, busy while the server is asked about a name */
const ALST={on:false,d:null,src:'',hist:[],fut:[],tab:'emblem',busy:false,dark:false,opener:null};
/* the emblems come from the airline's own drawings, the region symbols and the charges of the arms (2026-12-29-shared-emblems.js) */
/* the charges an airline may bear: those its nation holds, without the ones that are the airline's and the regions' to begin with */
const alCharges=()=>semCharges().filter(k=>!czHas(SEM,k.slice(2))&&asHas(k));
/* the land behind an airfield is that of its nation's capital, as behind its embassies (emSiteOf) */
function alSite(n){try{const T=territory(),x=T.list.find(z=>z.n===n||(n===S.nation&&z.me));return x?emSiteOf(x.id):0;}catch(e){return 0;}}
LZ_API.airfield=()=>({esc,AIR_PAINT,art:()=>lzMod('airlogo'),lab:()=>lzMod('labart'),site:alSite});
/* the airfield's drawing, once it and the logos are here */
function alField(){const F=lzMod('airfield'),M=lzMod('airlogo');lzMod('labart');return F&&M?F:null;}
LZ_API.airstudio=()=>({S,ALST,esc,clone,commit,saveSoon,toast,render,stuSwitch,sdrKeep,sdrDrop,sdrValid,airlineOf,airlineClean,airlineSVG,airNear,airNameOk,AIR_RULES,AIR_PAINT,AIR_LIV,AIR_LOGO,kinds:AS_KD,kindOf:semKind,norm:asNorm,words:k=>CZ_CHB[k]||'',charges:alCharges,syms:alSyms,symsLoad:()=>lzLoad('regsym'),
  logo:()=>lzMod('airlogo'),field:alField,flightNo:alFlightNo});
/* a nation's airline logo, w pixels wide: its aircraft from above until the drawings are here. slot: a word of its own for
   each place on a page */
function airLogo(n,w,slot,label){const M=lzMod('airlogo'),L=airlineOf(n);return M?M.logo(L,n,w,slot,label):airlineSVG(L,w,label);}
/* a flight number, the same for everyone who sees the route */
function alFlightNo(n,id){const w=String(n&&n.name||'Edictum').normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase();return `${w[0]||'E'}${w[2]||w[1]||'D'} ${100+hash(String(id))%900}`;}
/* may an airline be called this: the name as it is kept, or '' with the reason said. Only the online game asks: a name others
   see passes the server's chat filter */
/* answers {nm}, the name as it is kept, or {why}, the reason it is refused, which stands under the field: a pop-up is gone
   before it is read, and a player may have those off */
async function airNameOk(nm){
  nm=String(nm||'').trim();if(S.mode!=='world')return {nm};
  try{const r=await alReq({op:'airName',nm});return r&&r.ok?{nm:r.nm}:{why:'The name could not be checked. Try again in a moment.'};}catch(e){return {why:alErrText(e)};}
}

/* ── opening it, and its place among the Studios ── */
sdrBase.airline=n=>JSON.stringify(n.aln||null);
sdrWaiting=(f=>function(k){return k==='airline'?!!sdrValid('airline'):f.apply(this,arguments);})(sdrWaiting);
STU_ALL.push(['airline','Airline Studio']);STU_NAME.airline='Airline Studio';
stuHas=(f=>function(k){return k==='airline'?airMine():f.apply(this,arguments);})(stuHas);
stuOpen=(f=>function(k){if(k==='airline'){alStudio();return;}return f.apply(this,arguments);})(stuOpen);
stuClose=(f=>function(k){if(k==='airline'){const u=lzMod('airstudio');if(u&&ALST.on)u.close();return;}return f.apply(this,arguments);})(stuClose);
function alStudio(){
  if(!S.nation||OBS||PV)return;if(!airMine()){toast('The Airline Studio opens with your first Airport.');return;}
  if(ALST.on)return;ALST.opener=document.activeElement;let el=document.getElementById('al-st');
  if(!el){el=document.createElement('div');el.id='al-st';el.className='cst alst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Airline Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');ALST.on=true;
  const shut=()=>{ALST.on=false;el.hidden=true;el.innerHTML='';document.documentElement.classList.remove('cst-on');};
  el.innerHTML=`<div class="cst-bar"><h2 class="cst-h">Airline Studio</h2></div>${lzWait('airstudio','the Airline Studio')}`;
  Promise.all([lzLoad('airlogo'),lzLoad('airstudio'),lzLoad('airfield'),lzLoad('labart').catch(()=>null)]).then(M=>{if(ALST.on)M[1].open(el);},()=>{if(!ALST.on)return;shut();toast('The Airline Studio could not be loaded. Check the connection and try again.');});
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-als="open"]');if(el){e.preventDefault();alStudio();}});

/* ── its card in Customise ── */
czStudios=(f=>function(n,club){
  const h=f.apply(this,arguments);if(typeof h!=='string'||!n)return h;const open=airMine(n),w=open&&sdrWaiting('airline'),at=h.indexOf('<button type="button" class="cz-stc cz-stc-portraits');if(at<0)return h;
  return h.slice(0,at)+`<button type="button" class="cz-stc cz-stc-airline${w?' draft':''}${open?'':' lk'}" data-als="open"><span class="cz-stc-v" aria-hidden="true">${airLogo(n,64,'cz')}</span><span class="cz-stc-t"><span class="cz-stc-n">Airline Studio${open?'':' '+CZ_LOCK}</span><span class="cz-stc-s">${w?'<b>Draft waiting</b>':open?esc(airlineOf(n).n):'Opens with your first Airport'}</span></span></button>`+h.slice(at);
})(czStudios);
UX_SETTINGS.push({v:'focus:cz-airline',l:'Airline Studio: logo, name and livery',g:'Customise',words:'airline logo livery aircraft plane emblem badge lettering studio paint tail airways',view:'customise',target:'#cz-studios .cz-stc-airline'});
FR_UI['Airline Studio']='Atelier de la compagnie aérienne';

/* ── the nation page: the airline of a nation with an Airport ── */
function alCard(x,now){
  const n=x&&x.n;if(!n||x.npc||n.npc||!airMine(n))return '';const L=airlineOf(n),M=lzMod('airlogo'),F=alField(),me=!!x.me&&!x.prev&&!OBS,R=(n.air||[]).filter(r=>r.k!=='far').length,far=(n.air||[]).length-R;
  const say=R||far?`${R?`${R} ${R===1?'route':'routes'} in the region`:''}${R&&far?' and ':''}${far?`${far} long-haul ${far===1?'flight':'flights'}`:''}`:'No routes yet';
  return `<div class="alc" id="airline-card"><h3 class="scr-h">${me?'Our airline':'National airline'}</h3><div class="alc-b">${airLogo(n,84,'np',M?M.say(L,n):`An aircraft of ${L.n}`)}<div class="alc-t">${M?M.word(L,n,24):`<b>${esc(L.n)}</b>`}<p class="hint">${esc(say)}</p></div>${F?`<div class="alc-s">${F.scene(L,n,360,'nps',`An aircraft of ${L.n} at its gate`)}</div>`:''}</div>${me?'<div class="row scr-acts"><button type="button" class="btn ghost small" data-als="open">Open the Airline Studio</button> <button type="button" class="btn ghost small" data-act="go" data-v="airroutes">Air routes</button></div>':''}</div>`;
}
NATION_SECTIONS.push(nvTag('honours',alCard));vsAdd('air',alCard);

/* ── How to play ── */
{const h=HELP_EXT.find(x=>x.k==='airroutes');if(h)h.body=(f=>()=>f().replace('</p>\n  <p>A route is grounded','</p>\n  <p>In the <b>Airline Studio</b>, on the Air routes page and in Customise, you design its logo: an emblem on a badge, the lettering of its name, and the aircraft it is painted on. It costs nothing, and you may change it as often as you like.</p>\n  <p>A route is grounded'))(h.body);}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.airline=()=>({ALST,airLogo,airlineOf,airlineClean,alStudio,alCard,alSyms,mod:()=>lzMod('airstudio'),art:()=>lzMod('airlogo'),field:alField});}catch(e){}
