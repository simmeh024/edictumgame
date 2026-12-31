/* ───────── Citadel Ares: the battle pop-up (#834; docs/ca-battle-report.md; ideas 207 to 210, 212, 261, 264 and 476) ─────────
   When a battle of this nation is over, the server writes each side's own report of it (caForces/{uid}/rep/{battle},
   functions/ca-report-core.js): what that side may know, and nothing else. This part follows the last ones (listener
   ca.battles) and opens a pop-up for each new one while the page is open: five seconds of the battle, which Skip ends, then
   the result. Battles against one nation that wait together are one pop-up (#861, idea 491): the latest, with the others in it
   to choose from; those against another nation wait behind it. One fought before the page was open is in the list on the Cities page; what
   happened while the player was away is #835's.
   It waits while the page is hidden, another dialog is open or the player is typing, and one tab shows it, not two.
   The pop-up, the list and everything drawn are a lazy page, careport, which draws the units with the kits (cakit).
   The animation can be turned off, in the pop-up and in Settings, Accessibility; with less motion the last picture is shown.
   Dark: followed, drawn and lent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is
   off. */
const CRP_KEPT=8,CRP_LIST=5;
/* all: the last reports, newest first (null until read); from: the time of the newest when the page began to follow;
   seen: the ones that need no pop-up any more; queue: the ones that wait for theirs, oldest first; old: earlier ones, read when
   they were asked for (the war channel, 2026-12-31-ca-channel.js) */
const CRP={key:'',off:null,all:null,old:new Map(),seen:null,from:0,reads:0,queue:[],opener:null,typed:0,
  anim(){try{return localStorage.getItem('statehood.crp')!=='0';}catch(e){return true;}},
  quiet(){return typeof axNoFlash==='function'&&axNoFlash();}};
LZ_API.careport=()=>({S,CRP,DIE_SVG,esc,list,cap1,lzMod,flagSVG,nationColor,findNation,casName,placePhrase,fmtDate,peaceWhen,safeColor});
const crpHere=()=>!!S.nation&&S.mode==='world'&&caHere('ca1');
/* the page for the list; and with the kits, for the pop-up */
const crpPage=()=>{const a=lzMod('cadivcore'),b=lzMod('careport');return a&&b?b:null;};
const crpUI=()=>{const a=lzMod('cakit'),b=crpPage();return a&&b?b:null;};
/* shown by any tab of this browser: the last 40 */
function crpShown(id,put){let l=[];try{l=JSON.parse(localStorage.getItem('statehood.crp.seen')||'[]');if(!Array.isArray(l))l=[];}catch(e){l=[];}
  if(put&&!l.includes(id))try{localStorage.setItem('statehood.crp.seen',JSON.stringify(l.concat(id).slice(-40)));}catch(e){}return l.includes(id);}
/* a report whole enough to draw */
const crpWell=r=>!!r&&r.reg===REG.id&&(r.s==='a'||r.s==='d')&&typeof r.o==='string'&&Number.isInteger(r.c)&&r.c>=0&&r.c<MAP.N&&Number.isFinite(r.at)&&!!r.me&&!!r.him;
function crpTake(docs,cached){
  const L=docs.map(d=>Object.assign({},d.data(),{id:d.id})).filter(crpWell).sort((a,b)=>b.at-a.at);CRP.all=L;
  /* the first answer of the server is what was already there: this browser's own copy may be older */
  if(!CRP.seen){if(cached)return;CRP.seen=new Set(L.map(r=>r.id));CRP.from=L.reduce((t,r)=>Math.max(t,r.t||0),0);return;}
  for(const r of L.slice().reverse())if(!CRP.seen.has(r.id)){CRP.seen.add(r.id);if((r.t||0)>=CRP.from&&!crpShown(r.id))CRP.queue.push(r.id);}
  if(CRP.queue.length){const u=crpUI();if(u&&u.box()){
    /* one more against the nation of the pop-up that is open joins it */
    const c=u.now(),J=c?crpGroup(c.r.o):[];if(J.length)u.join(J);u.wait(CRP.queue.length);}}
}
function crpStop(){if(CRP.off)try{CRP.off();}catch(e){}const u=document.getElementById('crp-dlg')&&crpPage();if(u)u.shut();Object.assign(CRP,{key:'',off:null,all:null,old:new Map(),seen:null,from:0,queue:[]});}
function crpFollow(){
  const on=!!(S.db&&S.uid&&REG&&crpHere()),key=on?S.uid+'|'+REG.id:'';
  if(key===CRP.key)return;
  crpStop();if(!on)return;CRP.key=key;
  CRP.off=S.db.collection('caForces/'+S.uid+'/rep').orderBy('t','desc').limit(CRP_KEPT).as('ca.battles').onSnapshot(qs=>{CRP.reads++;if(CRP.key!==key)return;crpTake(qs.docs,qs.fromCache);if(S.view==='cities')render();},()=>{});
}
shell=(f=>function(){try{crpFollow();}catch(e){}return f.apply(this,arguments);})(shell);

/* a hex won while the page is open: the pop-up tells it, so no notice may give the end away before it (cmrTake) */
CMR.told=took=>!!CRP.seen&&took.every(q=>q.t>CRP.from);

/* ── the pop-ups, one after the other ── */
const crpOf=id=>(CRP.all||[]).find(r=>r.id===id)||CRP.old.get(id)||null;
/* the waiting battles against nation o, latest first: taken off the queue, and shown */
function crpGroup(o){
  const G=CRP.queue.map(crpOf).filter(r=>r&&r.o===o&&!crpShown(r.id)).sort((a,b)=>b.at-a.at),ids=new Set(G.map(r=>r.id));
  CRP.queue=CRP.queue.filter(id=>!ids.has(id));for(const r of G)crpShown(r.id,true);return G;
}
function crpNext(u){
  while(CRP.queue.length){const r=crpOf(CRP.queue[0]);if(!r||crpShown(r.id)){CRP.queue.shift();continue;}
    const [r0,...rest]=crpGroup(r.o);u.open(r0,{more:CRP.queue.length,rest});return true;}
  return false;
}
/* closed: the ones that waited stay in the list */
function crpClose(u){const n=CRP.queue.length;for(const id of CRP.queue)crpShown(id,true);CRP.queue=[];u.shut();if(n)toast(`${n} more ${n===1?'battle is':'battles are'} in the list on the Cities page.`);}
setInterval(()=>{try{
  if(!CRP.queue.length||!crpHere()||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.moving)return;
  const u=crpUI();if(!u||Date.now()-CRP.typed<5000||document.querySelector('[aria-modal="true"],.m50-bg'))return;
  crpNext(u);}catch(e){}},1000);
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.isContentEditable||/^(textarea|input)$/.test(t.localName)&&!/^(checkbox|radio|range|button)$/.test(t.type)))CRP.typed=Date.now();},{capture:true,passive:true});
/* asked for: from the list, or from a division's card */
function crpSee(id,el){
  const go=()=>{const r=crpOf(id),u=crpUI();if(!r||!u||!crpHere())return;CRP.opener=el;crpShown(id,true);CRP.queue=CRP.queue.filter(x=>x!==id);u.open(r,{more:CRP.queue.length});};
  if(crpUI())go();else Promise.all(['cakit','cadivcore','careport'].map(lzLoad)).then(go,()=>toast('The battle could not be loaded. Check the connection and try again.'));
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-crp]');if(!el||!crpHere())return;
  if(el.dataset.crp==='see'){e.preventDefault();crpSee(el.dataset.id,el);return;}
  const u=el.closest('#crp-dlg')&&crpUI();if(!u)return;const a=u.on(el);
  /* Show on the map: the button is a base's own (cab-show), which takes the player there */
  if(a==='close')crpClose(u);else if(a==='map')u.shut(false);else if(a==='next'&&!crpNext(u))u.shut();});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.crp!=='anim')return;try{if(el.checked)localStorage.removeItem('statehood.crp');else localStorage.setItem('statehood.crp','0');}catch(x){}
  if(el.closest('#crp-dlg')&&S.view==='settings')render();});
document.addEventListener('keydown',e=>{const o=document.getElementById('crp-dlg');if(!o)return;const w=e.target&&e.target.closest&&e.target.closest('[aria-modal="true"]');if(w&&!o.contains(w))return;
  const u=crpUI();if(u&&u.key(e,o)==='close'){e.preventDefault();e.stopPropagation();crpClose(u);}},true);

/* ── the last battles, on the Cities page under the bases ── */
cabCitiesHTML=(f=>function(){
  const h=f.apply(this,arguments);if(!h||!CRP.all||!CRP.all.length)return h;const u=crpPage();
  return h.replace(/<\/section>$/,()=>`<h3 class="h3" id="crp-lh">Your last battles</h3>${u?u.listHTML(CRP.all.slice(0,CRP_LIST)):lzWait('careport','your battles')}</section>`);
})(cabCitiesHTML);
/* ── in Settings, with the rest of what moves ── */
axPane=(f=>function(){
  const h=f.apply(this,arguments);if(!caHere('ca1'))return h;
  return h.replace(/(id="set-ax-motion">[\s\S]*?)<\/section>/,(m,a)=>`${a}<div data-ca="ca1"><label class="tog"><input type="checkbox" id="ax-crp" data-crp="anim"${CRP.anim()?' checked':''}> Play battles</label><p class="hint">A battle of yours opens with five seconds of it. Off shows its last picture and the result at once.</p></div></section>`);
})(axPane);
sgDefaults=(f=>function(k){const r=f.apply(this,arguments);if(k==='access'&&Array.isArray(r)&&document.getElementById('ax-crp'))r.push({k:'check',sel:'#ax-crp',v:true});return r;})(sgDefaults);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caPopup={CRP,take:crpTake,shown:crpShown,ui:crpUI};}catch(e){}
