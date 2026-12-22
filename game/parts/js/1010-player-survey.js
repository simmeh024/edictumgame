/* ───────── the player survey (28 November 2026) ─────────
   A short survey for engaged players. The server picks them (functions/survey.js: an engagement score of 50 or more,
   a nation at least a week old, not staff, drawn at random on some day) and sends each their questions: the core and
   a few drawn from the rest (functions/survey-data.js, the one list of questions). The game asks the server at most
   about once a day (svCheck: each answer says when to ask again, kept per account in localStorage), and a survey
   waiting opens at a calm moment (svCalm): a minute after the page loads at the earliest, after a few quiet seconds,
   never over another dialog, while typing, on the War page or the map's war mode, in the admin portal or a tutorial
   guide. One question a screen, each one skippable; "Ask me tomorrow" at most twice (the server counts), "No thanks"
   for good. Closing it keeps the answers so far on this device, and it comes back the next day. Finishing earns the
   secret achievement Speak Your Mind and with it the Ballot box, a charge for the arms and a flag emblem: the same for
   everyone, whatever they answered. Those who answered later see the staff's "you said, we did" note once (svSaid).
   The results, with the Excel download, are the admin portal's Player survey page (admin-survey, below). */
const SV={api:null,inv:null,checking:false,born:Date.now(),quiet:0,open:false,step:'intro',i:0,a:{},o:{},w:{},err:'',busy:false,preview:false,pv:null,started:false,done:false,said:null};
const SV_NEXT='edictum.svNext',SV_DRAFT='edictum.svDraft',SV_SAID='edictum.svSaid';
UNLOCKS['c-ballot']={k:'charge',n:'Ballot box',src:'ach',tw:'e-ballot'};UNLOCKS['e-ballot']={k:'emblem',n:'Ballot box',src:'ach'};
CZ_CHB.ballot='a ballot box';
/* the Ballot box: a voting paper, ticked, going into the slot of a box */
czCharge=(f=>function(k,c,d,flat){
  if(k!=='ballot')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M31,6L65,2L70,47L36,51Z',0],['M12,45H88V54H12Z',0],['M17,54H83V93H17Z',0]],c,d,flat)
    +L('M40,24L47,32L60,13',2.6)+L('M38,40L62,37',1.2)+L('M32,49.5H68',2.6)+L('M17,61H83',1.1)+L('M43,76H57',1.3)+L('M50,69V83',1.3);
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-ballot')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('ballot',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
achDef('dip','dip-survey','b','Speak Your Mind','Answer the Edictum player survey when it comes to you.',1,x=>aTP(x,'svy'),{fm:'bool',u:'c-ballot',sec:'Some questions are worth answering, when they are asked.'});

/* what this browser keeps, for each account: when to ask next, a draft, the "you said, we did" note seen */
function svLs(k){try{const m=JSON.parse(localStorage.getItem(k)||'{}');return m&&typeof m==='object'&&!Array.isArray(m)?m:{};}catch(e){return {};}}
function svLsSet(k,v){try{const m=svLs(k);if(v==null)delete m[myId()];else m[myId()]=v;localStorage.setItem(k,JSON.stringify(m));}catch(e){}}
const svNext=()=>+svLs(SV_NEXT)[myId()]||0;
function svApi(){if(SV.api)return Promise.resolve(SV.api);return Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('survey'):null).then(a=>(SV.api=a&&typeof a.check==='function'?a:null),()=>null);}
/* the game only asks for a player's own nation, a week old, and never for staff (the server checks it all again) */
function svMayAsk(){
  const n=S.nation;if(!n||!n.name||n.npc||OBS||S.mode==='readonly'||S.isOwner||S.isMod)return false;
  try{if(typeof PV!=='undefined'&&PV)return false;}catch(e){}
  return +n.founded>0&&Date.now()-n.founded>=7*DAY-3600e3;
}
function svCheck(){
  if(SV.checking||SV.inv||SV.open||!svMayAsk()||Date.now()<svNext())return;
  SV.checking=true;
  svApi().then(api=>api?api.check():null).then(r=>{
    SV.checking=false;
    if(!r){svLsSet(SV_NEXT,Date.now()+30*60000);return;}
    if(r.said&&r.said.x)SV.said=r.said;
    if(r.due&&Array.isArray(r.qs)&&r.qs.length){SV.inv=r;svDraftLoad();}
    else svLsSet(SV_NEXT,Math.max(Date.now()+3600e3,+r.next||0));
  },()=>{SV.checking=false;svLsSet(SV_NEXT,Date.now()+30*60000);});
}
function svDraftLoad(){
  const d=svLs(SV_DRAFT)[myId()];SV.step='intro';SV.err='';SV.done=false;
  if(d&&SV.inv&&d.s===SV.inv.s){SV.a=d.a&&typeof d.a==='object'?d.a:{};SV.o=d.o&&typeof d.o==='object'?d.o:{};SV.w=d.w&&typeof d.w==='object'?d.w:{};SV.i=Math.max(0,Math.min(SV.inv.qs.length-1,d.i|0));SV.started=true;}
  else{SV.a={};SV.o={};SV.w={};SV.i=0;SV.started=false;}
}
function svDraftSave(){if(SV.preview||!SV.inv)return;svLsSet(SV_DRAFT,{s:SV.inv.s,i:SV.i,a:SV.a,o:SV.o,w:SV.w});}
/* a calm moment: nothing else open or being typed, not in a war or the admin portal, and a few quiet seconds */
function svCalm(){
  const now=Date.now();if(document.hidden||now-SV.born<60000||now-SV.quiet<4000)return false;
  if(document.querySelector('dialog[open]'))return false;
  const app=document.getElementById('app');if(app&&app.inert)return false;
  const el=document.activeElement,tag=el&&el.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(el&&el.isContentEditable))return false;
  const v=String(S.view||'');if(/^admin/.test(v)||v==='war')return false;
  try{if(v==='map'&&typeof mprMode==='function'&&mprMode()==='war')return false;if(typeof mapBusy==='function'&&mapBusy())return false;if(RENDER_HOLD.n)return false;}catch(e){}
  return true;
}
function svTick(){
  if(SV.open)return;
  svCheck();
  if(!svCalm())return;
  if(SV.inv&&svMayAsk())svOpen();
  else if(SV.said&&svSaidDue())svSaidOpen();
}
setInterval(svTick,5000);
['pointerdown','keydown','wheel','touchstart'].forEach(t=>document.addEventListener(t,()=>{SV.quiet=Date.now();},{capture:true,passive:true}));

/* ── the dialog ── */
const svQs=()=>SV.preview?(SV.pv?SV.pv.qs:[]):(SV.inv?SV.inv.qs:[]);
function svFind(id){for(const q of svQs()){if(q.id===id)return q;if(q.sub&&q.sub.id===id)return q.sub;}return null;}
const svMins=n=>Math.max(2,Math.round(n/4));
const svGiftArt=()=>`<svg class="sv-art" viewBox="0 0 100 100" width="46" height="46" aria-hidden="true">${czCharge('ballot','#d4a62a','rgba(40,26,6,.55)',1)}</svg>`;
function svIntroHTML(){
  const inv=SV.preview?SV.pv:SV.inv,n=inv.qs.length,lat=SV.preview?0:inv.later|0,max=SV.preview?2:(inv.laterMax|0),go=SV.started&&Object.keys(SV.a).length>0;
  return `<div class="dwb-in sv-in"><p class="eyebrow">${SV.preview?'Preview · ':''}Edictum player survey</p>
    <h2 id="sv-h" tabindex="-1">Help shape Edictum</h2>
    <p class="dwb-lede">You are one of the players who keep Edictum lively, and we would like to know how you play. ${n} short questions, about ${svMins(n)} minutes. Skip any you like.</p>
    <p class="sv-gift">${svGiftArt()}<span>As thanks, everyone who finishes gets the <b>Ballot box</b>, a charge for your coat of arms and an emblem for your flag.</span></p>
    <p class="hint sv-priv">Your answers are kept with your nation’s name and region and how much you play, so that we can compare answers. Only the Edictum team reads them; other players never see them. <a href="/privacy.html#survey" target="_blank" rel="noopener">How they are kept</a></p>
    <div class="row sv-acts"><button type="button" class="btn" data-act="sv-start">${go?'Carry on':'Start'}</button>${lat<max?'<button type="button" class="btn ghost" data-act="sv-later">Ask me tomorrow</button>':''}<button type="button" class="btn ghost" data-act="sv-no">No thanks</button></div>
    ${SV.err?`<p class="err" role="alert">${esc(SV.err)}</p>`:''}</div>`;
}
function svBody(q,lab){
  const v=SV.a[q.id],nm='sv-'+q.id;
  if(q.k==='one'||q.k==='many'){
    const many=q.k==='many',sel=many?(Array.isArray(v)?v:[]):(v==null?[]:[v]),full=many&&q.max&&sel.length>=q.max;
    return `<div class="sv-opts" role="${many?'group':'radiogroup'}" aria-labelledby="${lab}">${(q.o||[]).map(o=>{const on=sel.includes(o.v),dis=!!(full&&!on&&!o.solo);
      return `<label class="sv-opt${on?' on':''}${dis?' off':''}"><input type="${many?'checkbox':'radio'}" name="${esc(nm)}" value="${esc(o.v)}" data-svq="${esc(q.id)}"${on?' checked':''}${dis?' disabled':''}><span>${esc(o.t)}</span></label>${o.other&&on?`<input class="input sv-other" data-svo="${esc(q.id)}" maxlength="80" placeholder="Tell us (optional)" aria-label="${esc(o.t)}: tell us (optional)" value="${esc(SV.o[q.id]||'')}">`:''}`;}).join('')}</div>`;
  }
  if(q.k==='scale'){
    const vals=[];for(let x=q.lo;x<=q.hi;x++)vals.push(x);
    return `<div class="sv-scale${vals.length>6?' wide':''}" role="radiogroup" aria-labelledby="${lab}">${vals.map(x=>`<label class="sv-pt${v===x?' on':''}"><input type="radio" name="${esc(nm)}" value="${x}" data-svq="${esc(q.id)}"${v===x?' checked':''} aria-label="${x}${x===q.lo?' ('+esc(q.l[0])+')':x===q.hi?' ('+esc(q.l[1])+')':''}"><span aria-hidden="true">${x}</span></label>`).join('')}</div><div class="sv-ends" aria-hidden="true"><span>${esc(q.l[0])}</span><span>${esc(q.l[1])}</span></div>`;
  }
  if(q.k==='text'){const s=typeof v==='string'?v:'';return `<textarea class="input sv-text" data-svt="${esc(q.id)}" maxlength="300" rows="4" aria-labelledby="${lab}">${esc(s)}</textarea><p class="hint sv-count">${s.length} / 300</p>`;}
  return '';
}
function svQHTML(){
  const qs=svQs(),i=Math.min(SV.i,qs.length-1),q=qs[i],n=qs.length,last=i===n-1;
  const sub=q.sub&&SV.a[q.id]===q.sub.when?`<div class="sv-sub"><h3 class="sv-q2" id="sv-h2">${esc(q.sub.q)}</h3>${q.sub.h?`<p class="hint">${esc(q.sub.h)}</p>`:''}${svBody(q.sub,'sv-h2')}</div>`:'';
  return `<div class="dwb-in sv-in"><div class="sv-top"><p class="eyebrow">${SV.preview?'Preview · ':''}Question ${i+1} of ${n}</p><button type="button" class="btn ghost small" data-act="sv-close" aria-label="Close for now; your answers so far are kept">Close</button></div>
    <div class="sv-bar" role="progressbar" aria-label="Survey progress" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}"><i style="width:${(i/n*100).toFixed(1)}%"></i></div>
    <h2 id="sv-h" tabindex="-1" class="sv-q">${esc(q.q)}</h2>${q.h?`<p class="hint">${esc(q.h)}</p>`:''}${svBody(q,'sv-h')}
    ${q.why&&SV.a[q.id]?`<label class="sv-why"><span>${esc(q.why)}</span><textarea class="input" data-svw="${esc(q.id)}" maxlength="300" rows="2">${esc(SV.w[q.id]||'')}</textarea></label>`:''}${sub}
    <div class="row sv-nav"><button type="button" class="btn ghost" data-act="sv-back"${i?'':' disabled'}>Back</button><span class="sv-sp"></span><button type="button" class="btn ghost" data-act="sv-skip"${SV.busy?' disabled':''}>${last?'Skip and send':'Skip'}</button><button type="button" class="btn" data-act="sv-next"${SV.busy?' disabled':''}>${last?(SV.busy?'Sending…':'Send answers'):'Next'}</button></div>
    ${SV.err?`<p class="err" role="alert">${esc(SV.err)}</p>`:''}</div>`;
}
function svThanksHTML(){
  return `<div class="dwb-in sv-in"><p class="eyebrow">${SV.preview?'Preview · ':''}Edictum player survey</p><h2 id="sv-h" tabindex="-1">Thank you</h2>
    <p class="dwb-lede">Your answers are in. We read every one, and we will share what we learn, and what we change because of it, on the Community Board.</p>
    <p class="sv-gift">${svGiftArt()}<span>${SV.preview?'In the game, the player now has the <b>Ballot box</b>.':'The <b>Ballot box</b> is yours: choose it in Customise, as a charge for your coat of arms or an emblem for your flag.'}</span></p>
    <div class="row sv-acts"><button type="button" class="btn" data-act="sv-done">Close</button>${SV.preview?'':'<button type="button" class="btn ghost" data-act="sv-arms">Open Customise</button>'}</div></div>`;
}
const svHTML=()=>SV.step==='thanks'?svThanksHTML():SV.step==='q'?svQHTML():svIntroHTML();
function svDraw(){const d=document.getElementById('sv-dlg');if(d)d.innerHTML=svHTML();}
function svFocus(sel){const d=document.getElementById('sv-dlg');if(!d)return;const el=(sel&&d.querySelector(sel))||d.querySelector('#sv-h');try{if(el)el.focus({preventScroll:!!sel});}catch(e){}}
function svOpen(preview){
  const inv=preview?preview:SV.inv;if(!inv||!Array.isArray(inv.qs)||!inv.qs.length)return false;
  let d=document.getElementById('sv-dlg');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return false;
  SV.preview=!!preview;SV.err='';SV.busy=false;SV.done=false;
  if(preview){SV.pv=inv;SV.step='intro';SV.i=0;SV.a={};SV.o={};SV.w={};SV.started=false;}
  else SV.step='intro';
  d.id='sv-dlg';d.className='dwb svd';d.setAttribute('aria-labelledby','sv-h');
  document.body.appendChild(d);SV.open=true;
  d.addEventListener('close',()=>{d.remove();SV.open=false;svClosed();},{once:true});
  svDraw();d.showModal();svFocus();
  return true;
}
/* closed without a choice (Close, Esc): the answers so far wait on this device, and the survey comes back tomorrow */
function svClosed(){
  if(SV.preview){SV.preview=false;SV.pv=null;return;}
  if(SV.done){SV.done=false;return;}
  if(SV.inv){if(SV.step==='q')svDraftSave();SV.inv=null;svLsSet(SV_NEXT,Date.now()+20*3600e3);}
}
async function svSend(){
  if(SV.busy)return;
  if(SV.preview){SV.step='thanks';svDraw();svFocus();return;}
  SV.busy=true;SV.err='';svDraw();
  let r=null;
  try{const api=await svApi();r=api?await api.answer({a:SV.a,o:SV.o,w:SV.w}):{ok:false};}catch(e){r={ok:false,msg:e&&e.message};}
  SV.busy=false;
  if(!r||!r.ok){SV.err=(r&&r.msg)||'Your answers could not be sent just now. Check your connection and try again: nothing is lost.';svDraw();svFocus('[data-act="sv-next"]');return;}
  svLsSet(SV_DRAFT,null);svLsSet(SV_NEXT,Date.now()+DAY);SV.done=true;SV.inv=null;SV.step='thanks';
  achPend('svy');try{commit(clone(S.nation));}catch(e){}
  svDraw();svFocus();
}
async function svDecline(no){
  const d=document.getElementById('sv-dlg');
  if(SV.preview){if(d)d.close();return;}
  if(SV.busy)return;SV.busy=true;SV.err='';
  let r=null;try{const api=await svApi();r=api?await (no?api.no():api.later()):null;}catch(e){}
  SV.busy=false;
  if(!r||!r.ok){SV.err=(r&&r.msg)||'That could not be saved just now. Try again in a moment.';svDraw();return;}
  SV.done=true;SV.inv=null;svLsSet(SV_NEXT,Date.now()+(no?7:1)*DAY);if(no)svLsSet(SV_DRAFT,null);
  if(d)d.close();
  toast(no?'No problem: we won’t ask about this survey again.':'We’ll ask again tomorrow.');
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="sv-"]');if(!el)return;const a=el.dataset.act,dlg=document.getElementById('sv-dlg');
  if(a==='sv-said-x'){const s=document.getElementById('sv-said');if(s)s.close();return;}
  if(!dlg||!dlg.contains(el))return;
  if(a==='sv-start'){SV.step='q';SV.err='';SV.started=true;svDraw();svFocus();return;}
  if(a==='sv-back'){if(SV.i>0)SV.i--;SV.err='';svDraftSave();svDraw();svFocus();return;}
  if(a==='sv-skip'||a==='sv-next'){
    const qs=svQs(),q=qs[SV.i];
    if(a==='sv-skip'&&q)for(const k of [q.id,q.sub&&q.sub.id].filter(Boolean)){delete SV.a[k];delete SV.o[k];delete SV.w[k];}
    SV.err='';
    if(SV.i<qs.length-1){SV.i++;svDraftSave();svDraw();svFocus();return;}
    svDraftSave();svSend();return;
  }
  if(a==='sv-close'||a==='sv-done'){dlg.close();return;}
  if(a==='sv-later'||a==='sv-no'){svDecline(a==='sv-no');return;}
  if(a==='sv-arms'){dlg.close();go('customise');return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.closest||!t.closest('#sv-dlg'))return;
  const id=t.dataset.svq,q=id&&svFind(id);if(!q)return;
  if(q.k==='one'){SV.a[id]=t.value;if(q.sub&&t.value!==q.sub.when){delete SV.a[q.sub.id];delete SV.o[q.sub.id];}if(!(q.o.find(o=>o.v===t.value)||{}).other)delete SV.o[id];}
  else if(q.k==='scale')SV.a[id]=+t.value;
  else if(q.k==='many'){
    const o=q.o.find(x=>x.v===t.value);if(!o)return;let cur=Array.isArray(SV.a[id])?SV.a[id].slice():[];
    if(t.checked){if(o.solo)cur=[o.v];else{cur=cur.filter(x=>!(q.o.find(y=>y.v===x)||{}).solo);if(!cur.includes(o.v))cur.push(o.v);}if(q.max&&cur.length>q.max)cur=cur.slice(-q.max);}
    else cur=cur.filter(x=>x!==o.v);
    if(cur.length)SV.a[id]=cur;else delete SV.a[id];
    if(!cur.some(x=>(q.o.find(y=>y.v===x)||{}).other))delete SV.o[id];
  }
  SV.err='';svDraftSave();svDraw();svFocus(`input[name="${CSS.escape('sv-'+id)}"][value="${CSS.escape(t.value)}"]`);
});
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.closest||!t.closest('#sv-dlg'))return;
  if(t.dataset.svt){const k=t.dataset.svt,v=t.value.slice(0,300);if(v.trim())SV.a[k]=v;else delete SV.a[k];const c=t.parentNode&&t.parentNode.querySelector('.sv-count');if(c)c.textContent=v.length+' / 300';svDraftSave();}
  else if(t.dataset.svo){SV.o[t.dataset.svo]=t.value.slice(0,80);svDraftSave();}
  else if(t.dataset.svw){SV.w[t.dataset.svw]=t.value.slice(0,300);svDraftSave();}
});

/* ── "you said, we did": the staff's note, once, for those who answered ── */
function svSaidDue(){const s=SV.said;return !!s&&+s.t>0&&(+svLs(SV_SAID)[myId()]||0)<+s.t;}
function svSaidOpen(){
  const s=SV.said;if(!s)return false;let d=document.getElementById('sv-said');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return false;
  svLsSet(SV_SAID,+s.t);
  const link=String(s.link||''),ext=/^https:\/\//.test(link),hash=/^#[\w-]+$/.test(link);
  d.id='sv-said';d.className='dwb svd';d.setAttribute('aria-labelledby','sv-said-h');
  d.innerHTML=`<div class="dwb-in sv-in"><p class="eyebrow">You said, we did</p><h2 id="sv-said-h" tabindex="-1">What changed after the player survey</h2>
    <p class="dwb-lede sv-said-x">${esc(s.x)}</p><p class="hint">Thank you again for answering it.</p>
    <div class="row sv-acts">${ext?`<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Read more</a>`:hash?`<a class="btn" href="${esc(link)}" data-act="sv-said-x">Read more</a>`:''}<button type="button" class="btn${ext||hash?' ghost':''}" data-act="sv-said-x">Close</button></div></div>`;
  document.body.appendChild(d);SV.open=true;
  d.addEventListener('close',()=>{d.remove();SV.open=false;SV.said=null;},{once:true});
  d.showModal();try{d.querySelector('#sv-said-h').focus({preventScroll:true});}catch(e){}
  return true;
}

/*@lazy staff*/
/* ── Admin › Player survey (functions/survey.js, adminConsole op 'survey') ──
   The switch (open or paused), the share of eligible players drawn each day and how many extra questions each gets;
   the counts (invited, answered, put off, said no) and each question's answers, which can be narrowed by engagement,
   region and ruler type; the open answers with the nation's name; the "you said, we did" note; a preview of the
   whole survey as players see it; and the download: an Excel workbook (svXlsx: answers, one row per player; choices,
   one row per answer, for pivot tables; a summary per question; the invitations; the open answers; the questions)
   or the answers as CSV. */
const ASV={d:null,busy:false,err:'',saving:false,f:{band:'',reg:'',ruler:''},said:null,link:null,msg:''};
ADM_ICONS['admin-survey']=NAV_SVG('<path d="M9 4h6v3H9z"/><path d="M7 5.5H5.5v15h13v-15H17"/><path d="m8.5 12 1.6 1.6 3-3.2"/><path d="M8.5 17h7"/>');
async function asvLoad(){
  if(ASV.busy)return;ASV.busy=true;ASV.err='';if(S.view==='admin-survey')render();
  try{ASV.d=await adminRequest({op:'survey',action:'get'});}catch(e){ASV.err=e.message||'The survey could not be fetched.';}
  ASV.busy=false;if(S.view==='admin-survey')render();
}
async function asvSet(o){
  if(ASV.saving)return;ASV.saving=true;ASV.msg='';render();
  try{const r=await adminRequest({op:'survey',...o});if(ASV.d&&r&&r.cfg)ASV.d.cfg=r.cfg;ASV.msg=o.action==='said'?'Saved. Players who answered see it on their next visit.':'Saved.';}
  catch(e){ASV.msg=e.message||'That could not be saved.';}
  ASV.saving=false;render();
}
/* every question, with its follow-up, in the survey's order */
const asvAllQs=d=>d.qs.flatMap(q=>q.sub?[q,Object.assign({},q.sub,{parent:q.id,core:q.core})]:[q]);
const asvLabel=(q,v)=>{const o=(q.o||[]).find(x=>x.v===v);return o?o.t:String(v);};
const asvScore=r=>r.x&&Array.isArray(r.x.eng)?r.x.eng[0]:r.e||0;
const asvBand=r=>{const s=asvScore(r);return s>=75?'75–100':s>=50?'50–74':'under 50';};
/* was a question put to this player: the core, the ones drawn for them, a follow-up after its answer */
function asvAsked(d,r,q){if(q.parent)return asvAsked(d,r,d.qs.find(x=>x.id===q.parent))&&r.a&&r.a[q.parent]===q.when;return !!q.core||(r.q||[]).includes(q.id);}
function asvRows(d){const f=ASV.f;return d.rows.filter(r=>r.d&&(!f.band||asvBand(r)===f.band)&&(!f.reg||(r.x&&r.x.reg)===f.reg)&&(!f.ruler||(r.a&&r.a.ruler)===f.ruler));}
function asvQ(d,q,rows){
  const asked=rows.filter(r=>asvAsked(d,r,q)),ans=asked.filter(r=>r.a&&r.a[q.id]!=null),n=ans.length;
  const head=`<h3 class="h3">${esc(q.q)}</h3><p class="hint">${q.parent?'A follow-up. ':''}${q.core?'Core question':'Drawn for some players'} · ${stN(n)} answered of ${stN(asked.length)} asked${asked.length>n?` (${stN(asked.length-n)} skipped)`:''}</p>`;
  if(!n)return `<section class="asv-q">${head}<p class="hint">No answers yet.</p></section>`;
  let body='';
  if(q.k==='one'||q.k==='many'){
    const c={};for(const r of ans)for(const v of [].concat(r.a[q.id]))c[v]=(c[v]||0)+1;
    body=`<div class="adst-rows">${q.o.map(o=>stBar(esc(o.t),c[o.v]||0,n,` of ${stN(n)}`)).join('')}</div>`;
    const others=ans.filter(r=>r.o&&r.o[q.id]);
    if(others.length)body+=`<details class="asv-more"><summary>“Something else”: ${stN(others.length)}</summary><ul class="asv-words">${others.map(r=>asvWord(r,r.o[q.id])).join('')}</ul></details>`;
    if(q.k==='one'&&q.id==='pmf')body=`<p class="asv-big"><b>${stPc(c.very||0,n)}</b> would be very disappointed (above 40% is the usual sign that a game has found its players)</p>`+body;
  }else if(q.k==='scale'){
    const c={};let sum=0;for(const r of ans){c[r.a[q.id]]=(c[r.a[q.id]]||0)+1;sum+=r.a[q.id];}
    const vals=[];for(let x=q.lo;x<=q.hi;x++)vals.push(x);
    let big=`<p class="asv-big">Average <b>${(sum/n).toFixed(1)}</b> of ${q.hi}</p>`;
    if(q.id==='nps'){const pro=ans.filter(r=>r.a.nps>=9).length,det=ans.filter(r=>r.a.nps<=6).length,nps=Math.round((pro-det)/n*100);
      big=`<p class="asv-big">Net Promoter Score <b>${nps>0?'+':''}${nps}</b> <span class="hint">${stPc(pro,n)} promoters (9–10), ${stPc(det,n)} detractors (0–6); from −100 to +100</span></p>`;}
    body=big+`<div class="adst-rows">${vals.map(x=>stBar(esc(String(x)+(x===q.lo?' · '+q.l[0]:x===q.hi?' · '+q.l[1]:'')),c[x]||0,n,` of ${stN(n)}`)).join('')}</div>`;
  }else if(q.k==='text'){
    body=`<ul class="asv-words">${ans.slice(0,200).map(r=>asvWord(r,r.a[q.id])).join('')}</ul>${ans.length>200?`<p class="hint">The newest 200 of ${stN(ans.length)}: the download has them all.</p>`:''}`;
  }
  const whys=q.why?ans.filter(r=>r.w&&r.w[q.id]):[];
  if(whys.length)body+=`<details class="asv-more"><summary>Why: ${stN(whys.length)} answers</summary><ul class="asv-words">${whys.map(r=>asvWord(r,`${asvLabel(q,r.a[q.id])}: ${r.w[q.id]}`)).join('')}</ul></details>`;
  return `<section class="asv-q">${head}${body}</section>`;
}
function asvWord(r,x){const nm=r.x&&r.x.name||'A nation';return `<li><q>${esc(x)}</q> <span class="hint">${esc(nm)}${r.x&&r.x.reg?', '+esc(regName(r.x.reg)):''} · ${esc(rel(r.d))}</span> <button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button></li>`;}
/*@lazy-view*/
function asvView(){
  const d=ASV.d;if(!d&&!ASV.busy&&!ASV.err)setTimeout(asvLoad,0);
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Player survey</h1>
    <p class="lede">A short survey that pops up at random for engaged players${d?`: an engagement score of ${d.min} or more (the score in Player search), a nation at least ${d.ageDays} days old, never staff`:''}. Each day a share of them is drawn, so answers trickle in. Every player answers the core questions and a few drawn from the rest; each question can be skipped, and “Ask me tomorrow” works ${d?d.laterMax:2} times.</p>`;
  if(ASV.err)return admShell('admin-survey',head+`<p class="err" role="alert">${esc(ASV.err)}</p><div class="row"><button type="button" class="btn ghost small" data-act="asv-reload">Fetch again</button></div>`);
  if(!d)return admShell('admin-survey',head+'<p class="hint">Fetching the survey…</p>');
  const c=d.cfg,all=d.rows,done=all.filter(r=>r.d),no=all.filter(r=>r.no&&!r.d),later=all.filter(r=>r.l&&!r.d&&!r.no),wait=all.length-done.length-no.length;
  const kpi=(v,l)=>`<div class="adm-kpi"><b>${typeof v==='string'?v:stN(v)}</b><span>${l}</span></div>`;
  const pool=d.pool.length,draw=Math.min(c.draw,pool);
  const ctl=`<section class="adst-sec asv-ctl"><h2 class="h2">The survey <span class="asv-st ${c.on?'on':''}">${c.on?'Open':'Paused'}</span></h2>
    <p class="hint">${c.on?'Players are being invited.':'Nobody is invited while it is paused; those already invited can still finish it.'}${c.t?` Last changed ${esc(adminTime(c.t))}.`:''}</p>
    <div class="row asv-row"><button type="button" class="btn${c.on?' ghost':''}" data-act="asv-on" data-v="${c.on?0:1}"${ASV.saving?' disabled':''}>${c.on?'Pause the survey':'Open the survey'}</button>
      <label class="asv-lbl">Drawn each day <select class="input" data-asv="share"${ASV.saving?' disabled':''}>${[[.1,'10% of eligible players'],[.25,'25%'],[.5,'50%'],[1,'All of them']].map(([v,l])=>`<option value="${v}"${Math.abs(c.share-v)<1e-9?' selected':''}>${l}</option>`).join('')}${[.1,.25,.5,1].some(v=>Math.abs(c.share-v)<1e-9)?'':`<option value="${c.share}" selected>${Math.round(c.share*100)}%</option>`}</select></label>
      <label class="asv-lbl">Extra questions each <select class="input" data-asv="draw"${ASV.saving?' disabled':''}>${Array.from({length:pool+1},(x,i)=>`<option value="${i}"${i===draw?' selected':''}>${i} of ${pool}</option>`).join('')}</select></label>
      <button type="button" class="btn ghost" data-act="asv-preview">Preview the survey</button></div>
    <p class="hint">Each player gets the ${d.core.length} core questions and ${draw} of the other ${pool}, about ${svMins(d.core.length+draw)} minutes. A new number applies to players invited from now on.</p>
    ${ASV.msg?`<p class="hint" role="status">${esc(ASV.msg)}</p>`:''}</section>`;
  const kpis=`<div class="adm-kpis">${kpi(all.length,'players invited')}${kpi(done.length,'answered')}${kpi(stPc(done.length,all.length),'response rate')}${kpi(wait,'invited, not answered yet')}${kpi(later.length,'put it off (Ask me tomorrow)')}${kpi(no.length,'said no thanks')}</div>`;
  const rows=asvRows(d),regs=[...new Set(done.map(r=>r.x&&r.x.reg).filter(Boolean))].sort((a,b)=>regName(a).localeCompare(regName(b))),rq=d.qs.find(q=>q.id==='ruler');
  const chip=(k,v,l)=>`<button type="button" class="chip-btn${ASV.f[k]===v?' on':''}" data-act="asv-f" data-k="${k}" data-v="${esc(v)}" aria-pressed="${ASV.f[k]===v}">${l}</button>`;
  const filt=`<div class="row asv-filt" role="group" aria-label="Narrow the answers">${chip('band','','All engaged')}${chip('band','50–74','Score 50–74')}${chip('band','75–100','Score 75–100')}
    <label class="asv-lbl">Region <select class="input" data-asv="reg"><option value="">Every region</option>${regs.map(r=>`<option value="${esc(r)}"${ASV.f.reg===r?' selected':''}>${esc(regName(r))}</option>`).join('')}</select></label>
    <label class="asv-lbl">Ruler type <select class="input" data-asv="ruler"><option value="">Every type</option>${rq?rq.o.map(o=>`<option value="${esc(o.v)}"${ASV.f.ruler===o.v?' selected':''}>${esc(o.t.split(':')[0])}</option>`).join(''):''}</select></label></div>`;
  const dl=`<div class="row"><button type="button" class="btn" data-act="asv-xlsx"${done.length?'':' disabled'}>Download Excel (.xlsx)</button><button type="button" class="btn ghost" data-act="asv-csv"${done.length?'':' disabled'}>Download CSV</button><button type="button" class="btn ghost small" data-act="asv-reload"${ASV.busy?' disabled':''}>${ASV.busy?'Fetching…':'Fetch again'}</button><span class="hint">Fetched ${esc(adminTime(d.at))}</span></div>
    <p class="hint">The workbook has every answer, whatever is narrowed below: one row per player, one row per answer (for pivot tables and charts), a summary per question, the invitations, the open answers and the questions.</p>`;
  const res=done.length?`${filt}<p class="hint">${stN(rows.length)} of ${stN(done.length)} answers shown.</p>${asvAllQs(d).map(q=>asvQ(d,q,rows)).join('')}`:'<p class="hint">No answers yet.</p>';
  const said=ASV.said!=null?ASV.said:(c.said?c.said.x:''),link=ASV.link!=null?ASV.link:(c.said?c.said.link:'');
  const saidSec=`<section class="adst-sec"><h2 class="h2">You said, we did</h2><p class="hint">A short note for the players who answered: what you learned and what changed. Each of them sees it once, in a window in the game, on their next visit.${c.said?` Last saved ${esc(adminTime(c.said.t))}.`:''}</p>
    <label class="admh-lbl" for="asv-said">The note</label><textarea class="input" id="asv-said" maxlength="600" rows="4" placeholder="e.g. Most of you found the economy hard to follow, so the Budget page now explains every line.">${esc(said)}</textarea>
    <label class="admh-lbl" for="asv-link">A link for “Read more” (optional: https://…, or a page of the game such as #board)</label><input class="input" id="asv-link" maxlength="300" value="${esc(link)}" autocomplete="off">
    <div class="row"><button type="button" class="btn" data-act="asv-said"${ASV.saving?' disabled':''}>Save the note</button>${c.said?'<button type="button" class="btn ghost" data-act="asv-said-clear">Take it down</button>':''}</div></section>`;
  return admShell('admin-survey',head+ctl+kpis+`<section class="adst-sec"><h2 class="h2">Answers</h2>${dl}${res}</section>`+saidSec);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="asv-"]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='asv-reload')asvLoad();
  else if(a==='asv-on')asvSet({action:'set',on:el.dataset.v==='1'});
  else if(a==='asv-f'){ASV.f[el.dataset.k]=el.dataset.v||'';render();}
  else if(a==='asv-preview'&&ASV.d)svOpen({s:ASV.d.id,qs:ASV.d.qs,later:0,laterMax:ASV.d.laterMax});
  else if(a==='asv-xlsx'&&ASV.d)svSaveFile(svXlsx(ASV.d),'edictum-survey-'+new Date().toISOString().slice(0,10)+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  else if(a==='asv-csv'&&ASV.d)svSaveFile(new Blob(['﻿'+svCsv(svSheets(ASV.d)[0].rows)],{type:'text/csv;charset=utf-8'}),'edictum-survey-answers-'+new Date().toISOString().slice(0,10)+'.csv','text/csv');
  else if(a==='asv-said')asvSet({action:'said',x:(document.getElementById('asv-said')||{}).value||'',link:(document.getElementById('asv-link')||{}).value||''}).then(()=>{ASV.said=null;ASV.link=null;});
  else if(a==='asv-said-clear')asvSet({action:'said',x:''}).then(()=>{ASV.said=null;ASV.link=null;});
});
document.addEventListener('change',e=>{
  const t=e.target,k=t&&t.dataset&&t.dataset.asv;if(!k||!S.isOwner)return;
  if(k==='share')asvSet({action:'set',share:+t.value});
  else if(k==='draw')asvSet({action:'set',draw:+t.value});
  else if(k==='reg'||k==='ruler'){ASV.f[k]=t.value;render();}
});
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='asv-said')ASV.said=t.value.slice(0,600);else if(t.id==='asv-link')ASV.link=t.value.slice(0,300);});
ADM_VIEWS.push('admin-survey');
shell=(f=>function(){if(S.view==='admin-survey'&&S.isOwner)return asvView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-survey'&&S.view!=='admin-survey'){ASV.d=null;ASV.err='';ASV.msg='';}return f.apply(this,arguments);})(go);

/* ── the download: the survey's answers as sheets, then as an Excel workbook or CSV ──
   A sheet is {name, rows, widths, dates}: rows of cells (a string, a number, a Date, or null for an empty cell), the
   first row its headings. */
function svSheets(d){
  const qs=asvAllQs(d),done=d.rows.filter(r=>r.d),qById=Object.fromEntries(qs.map(q=>[q.id,q]));
  const cell=(r,q)=>{if(!asvAsked(d,r,q))return null;const v=r.a&&r.a[q.id];if(v==null)return '(skipped)';
    if(q.k==='scale')return v;if(q.k==='text')return String(v);return [].concat(v).map(x=>asvLabel(q,x)).join('; ');};
  const nm=r=>r.x&&r.x.name||'',rg=r=>r.x&&r.x.reg?regName(r.x.reg):'',e=r=>r.x&&Array.isArray(r.x.eng)?r.x.eng:[];
  const cols=[];for(const q of qs){cols.push([q.id,q]);if((q.o||[]).some(o=>o.other))cols.push([q.id+' (something else)',q,'o']);if(q.why)cols.push([q.id+' (why)',q,'w']);}
  const answers=[['Answered (UTC)','Player ID','Nation','Region','Account','Nation age (days)','Population','Engagement score','Engagement band','Days played (last 14)','Edicts decided (last 14 days)','Parts of the game used','Social parts used','Invited (UTC)','Put off (times)',...cols.map(c=>c[2]?c[0]:c[1].q)]];
  for(const r of done)answers.push([new Date(r.d),r.uid,nm(r),rg(r),r.x&&r.x.acct||'',r.x&&r.x.days!=null?r.x.days:null,r.x&&r.x.pop||null,asvScore(r),asvBand(r),e(r)[1]??null,e(r)[2]??null,e(r)[3]??null,e(r)[4]??null,new Date(r.t),r.l||0,
    ...cols.map(([,q,k])=>k==='o'?(r.o&&r.o[q.id])||null:k==='w'?(r.w&&r.w[q.id])||null:cell(r,q))]);
  const choices=[['Answered (UTC)','Player ID','Nation','Region','Engagement band','Ruler type','Question ID','Question','Answer','Value']],rul=qById.ruler;
  for(const r of done)for(const q of qs){const v=r.a&&r.a[q.id];if(v==null||q.k==='text')continue;
    for(const x of [].concat(v))choices.push([new Date(r.d),r.uid,nm(r),rg(r),asvBand(r),rul&&r.a.ruler?asvLabel(rul,r.a.ruler).split(':')[0]:'',q.id,q.q,q.k==='scale'?String(x):asvLabel(q,x),q.k==='scale'?x:1]);}
  const summary=[['Question ID','Question','Answer','Count','Share of those who answered','Answered','Asked']];
  for(const q of qs){const asked=done.filter(r=>asvAsked(d,r,q)),ans=asked.filter(r=>r.a&&r.a[q.id]!=null),n=ans.length;
    if(q.k==='text'){summary.push([q.id,q.q,'(open answers)',n,null,n,asked.length]);continue;}
    const opts=q.k==='scale'?Array.from({length:q.hi-q.lo+1},(x,i)=>({v:q.lo+i,t:String(q.lo+i)})):q.o;
    for(const o of opts){const k=ans.filter(r=>[].concat(r.a[q.id]).includes(o.v)).length;summary.push([q.id,q.q,o.t,k,n?k/n:null,n,asked.length]);}
    if(q.id==='nps'&&n){const pro=ans.filter(r=>r.a.nps>=9).length,det=ans.filter(r=>r.a.nps<=6).length;summary.push([q.id,q.q,'Net Promoter Score (−100 to +100)',Math.round((pro-det)/n*100),null,n,asked.length]);}
    if(q.k==='scale'&&n)summary.push([q.id,q.q,'Average',Math.round(ans.reduce((s,r)=>s+r.a[q.id],0)/n*100)/100,null,n,asked.length]);}
  const invites=[['Player ID','Invited (UTC)','Engagement score then','Put off (times)','Said no thanks (UTC)','Answered (UTC)','Questions drawn']];
  for(const r of d.rows)invites.push([r.uid,new Date(r.t),r.e||null,r.l||0,r.no?new Date(r.no):null,r.d?new Date(r.d):null,(r.q||[]).join(', ')]);
  const open=[['Answered (UTC)','Player ID','Nation','Region','Question','Kind','Words']];
  for(const r of done)for(const q of qs){if(q.k==='text'&&r.a&&r.a[q.id])open.push([new Date(r.d),r.uid,nm(r),rg(r),q.q,'Answer',String(r.a[q.id])]);
    if(r.o&&r.o[q.id])open.push([new Date(r.d),r.uid,nm(r),rg(r),q.q,'Something else',r.o[q.id]]);if(r.w&&r.w[q.id])open.push([new Date(r.d),r.uid,nm(r),rg(r),q.q,'Why ('+asvLabel(q,r.a[q.id])+')',r.w[q.id]]);}
  const questions=[['Question ID','Question','Kind','Who is asked','Answers']];
  for(const q of qs)questions.push([q.id,q.q,{one:'One answer',many:'Up to '+q.max+' answers',scale:'A number, '+q.lo+' to '+q.hi,text:'Open words'}[q.k]||q.k,q.parent?'Follow-up':q.core?'Everyone':'Drawn',q.k==='scale'?q.l.join(' … '):(q.o||[]).map(o=>o.t).join('; ')]);
  return [{name:'Answers',rows:answers,widths:[17,14,22,16,11,10,12,10,11,10,10,10,10,17,9,...cols.map(c=>c[1].k==='text'||c[2]?40:24)]},
    {name:'Choices',rows:choices,widths:[17,14,22,16,11,14,10,44,36,8]},{name:'Summary',rows:summary,widths:[10,44,40,9,12,10,9],pct:[4]},
    {name:'Invitations',rows:invites,widths:[16,17,12,10,17,17,30]},{name:'Open answers',rows:open,widths:[17,14,22,16,40,16,70]},
    {name:'Questions',rows:questions,widths:[10,50,20,12,90]}];
}
function svCsv(rows){const q=v=>{if(v==null)return '';if(v instanceof Date)return v.toISOString().slice(0,16).replace('T',' ');const s=String(v);return /[",\n\r;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};return rows.map(r=>r.map(q).join(',')).join('\r\n');}
function svSaveFile(blob,name){try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}catch(e){toast('The file could not be made.');}}
/* An Excel workbook (.xlsx, Office Open XML) written by hand: each sheet's XML with its cells written in place (no
   shared strings), dates as Excel's day numbers in a date style, the headings bold, frozen and filterable; packed
   in a ZIP without compression (stored), which Excel, LibreOffice and Google Sheets all open. */
const SV_CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function svCrc(b){let c=0xffffffff;for(let i=0;i<b.length;i++)c=SV_CRC[(c^b[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function svZip(files){
  const enc=new TextEncoder(),parts=[],dir=[];let off=0;
  const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  const now=new Date(),dt=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),tm=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  for(const [name,text] of files){
    const nb=enc.encode(name),data=enc.encode(text),crc=svCrc(data);
    const head=[...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(tm),...u16(dt),...u32(crc),...u32(data.length),...u32(data.length),...u16(nb.length),...u16(0)];
    parts.push(new Uint8Array(head),nb,data);
    dir.push([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(tm),...u16(dt),...u32(crc),...u32(data.length),...u32(data.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)],nb);
    off+=head.length+nb.length+data.length;
  }
  let size=0;const cd=dir.map(x=>x instanceof Uint8Array?x:new Uint8Array(x));for(const x of cd)size+=x.length;
  const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(size),...u32(off),...u16(0)]);
  return new Blob([...parts,...cd,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const svX=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function svCol(i){let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
function svSheetXML(sh){
  const rows=sh.rows,w=Math.max(1,...rows.map(r=>r.length)),pct=new Set(sh.pct||[]);
  const cell=(v,r,c)=>{const ref=svCol(c)+(r+1);if(v==null||v==='')return '';
    if(r===0)return `<c r="${ref}" t="inlineStr" s="1"><is><t>${svX(v)}</t></is></c>`;
    if(v instanceof Date)return isNaN(v)?'':`<c r="${ref}" s="2"><v>${(v.getTime()/864e5+25569).toFixed(6)}</v></c>`;
    if(typeof v==='number'&&isFinite(v))return `<c r="${ref}"${pct.has(c)?' s="3"':''}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${svX(v)}</t></is></c>`;};
  const cols=(sh.widths||[]).map((x,i)=>`<col min="${i+1}" max="${i+1}" width="${x}" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols?`<cols>${cols}</cols>`:''}<sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map((v,c)=>cell(v,i,c)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${svCol(w-1)}${Math.max(1,rows.length)}"/></worksheet>`;
}
function svXlsx(d){
  const sheets=svSheets(d),ns='http://schemas.openxmlformats.org/',xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const files=[['[Content_Types].xml',xml+`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',xml+`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',xml+`<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${svX(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames>${sheets.map((s,i)=>`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${svX(s.name)}'!$A$1:$${svCol(Math.max(1,...s.rows.map(r=>r.length))-1)}$${Math.max(1,s.rows.length)}</definedName>`).join('')}</definedNames></workbook>`],
    ['xl/_rels/workbook.xml.rels',xml+`<Relationships xmlns="${ns}package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',xml+`<styleSheet xmlns="${ns}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,svSheetXML(s)])];
  return svZip(files);
}
/* the browser tests' window (EDICTUM_PROBE, SV) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.sv={SV,svCheck,svCalm,svTick,svOpen,svMayAsk,svSheets,svXlsx,svZip,svCrc,svCsv,svSaidOpen,ASV,asvLoad,asvAsked,
  charge:()=>czCharge('ballot','#d4a62a','#222',1),emblem:()=>czEmblemSVG('e-ballot',50,50,30,'#fff'),unlocked:()=>unlocksOf(S.nation).has('c-ballot')&&unlocksOf(S.nation).has('e-ballot')};}catch(e){}

/*@lazy-end*/
/* ───────── the National Research Programme (22 November 2026) ─────────
   A long programme for the middle and the end of the game, tying the rest of Edictum together (docs/research.md).
   - The unlock: after 60 enacted edicts (mcEdicts) the nation's scientists petition the government (the gold-bordered
     edict "A Nation of Discovery", rs-discovery, in each type of state's words). Vetoed, it comes back after five more.
     Answered, the Research page opens: the player picks a city for the National Research Laboratory, names it and its
     scientific director (a portrait from Customise › Portraits' pieces), and builds it in five stages (RS_LAB).
   - Research Credits (RC): from the inauguration, 10 + Science & Technology / 5 + the institution a day (rsRate),
     counted lazily from n.nrp.ra at every commit (rsAccrue), held by the server to its own clock (functions/
     research-rules.js, rsSettle, in the save permit). The Founding Research Grant gives 12 at the inauguration.
   - 360 technologies, three tracks (Trade, Growth, War) of 24 tiers in six eras, five a tier, the milestone first
     (RS_DATA). Tier I and II are bought at once; from tier V a study runs for hours (one per track). Every one does
     something (rsFx, wired into the economy, defence, readiness, spies, war, building, mandate, digs, space, the
     currency) within caps (RS_FX_CAP), and later tiers need cross-track progress (rsGates), buildings, cities,
     materials and Grand Challenges.
   - Institutions (RS_INST): eight expansions of the laboratory, each built in stages, each raising the credits.
   The record: n.nrp in the shared half (what the server checks and every player's game reads: the technologies, the
   credits, studies, laboratory, challenges) and n.nrx in the private half (src/shim.js NX_KEYS: the scientific record,
   letters, mandate initiatives). ── */
/* the catalogue: three tracks of 24 tiers, five technologies a tier, the tier's milestone first. Each entry is
   [id, name, icon, description, effects, extra?]. Effects (rsFx): food timber iron oil goods (output, a share), use
   (materials consumed, a share less), flow (trade flow), slots (trade deals), prosper, growth, build (construction
   time, a share less), cost (building costs), army, def (land harder to take), ready (readiness back sooner), rmax
   (readiness held), loss (people lost to war, a share less), wup (war upkeep in materials, a share less), spy (spy
   rolls), cspy (points off a foreign covert operation's success), rc (Research Credits a day), mdt (mandate refills
   faster), dig (field dig rolls), space (space missions shorter), fx (currency development points), cf (counterfeits
   do less harm), bx {building: share more from it}, once {figure: points, once, when researched}, u {b: a building
   it unlocks}. extra: x [technologies of another track, lower tiers only], q {b: [buildings finished], ct: cities,
   c: a Grand Challenge completed, col: museum pieces}. */
const RS_DATA={
t:[
 [['t-market-economics','Market Economics','chart','Prices, supply and demand become a subject of study rather than a shouting match on market day.',{prosper:.01,once:{econ:1}}],
  ['t-market-surveying','Market Surveying','search','Clerks with notebooks count what sells, where and for how much, and are thanked by nobody.',{flow:.01}],
  ['t-standard-weights','Standardised Weights','weights','A pound now weighs the same in every town, to the lasting regret of the creative grocer.',{flow:.01}],
  ['t-merchant-registration','Merchant Registration','shop','A register of every trader in the land, which makes them much easier to find, and to tax.',{goods:.01}],
  ['t-domestic-markets','Domestic Markets','coins','A weekly market in every town square, with a council inspector to taste the cheese.',{goods:.01}]],
 [['t-domestic-commerce','Domestic Commerce','crates','Shops, wholesalers and carriers form one national market, and the provinces stop smuggling to each other.',{slots:1}],
  ['t-merchant-guilds','Merchant Guilds','shield','Each trade sets its own standards, and argues about them at very long dinners.',{goods:.01}],
  ['t-market-regulation','Market Regulation','gavel','Fair-trading rules, enforced by inspectors who cannot be bought with cheese.',{once:{corrupt:-1}}],
  ['t-commercial-law','Commercial Law','scroll','Contracts a court will enforce, which makes strangers willing to trade with one another.',{flow:.01}],
  ['t-postal-service','Postal Service','mail','A letter reaches any town in three days, and an invoice in two.',{flow:.01}]],
 [['t-banking','Banking','bank','Deposits, loans and interest, administered by people in very clean collars. A Central Bank works harder for it.',{prosper:.01,bx:{cbank:.1}},{q:{b:['market']}}],
  ['t-credit-instruments','Credit Instruments','card','Promissory notes and letters of credit let a deal be paid for before the goods arrive.',{prosper:.005,flow:.005}],
  ['t-overseas-trade','Overseas Trade','ship','Charts, insurance and patience: the merchant fleet learns to sail for profit rather than for glory.',{flow:.01}],
  ['t-trade-cartography','Trade Cartography','compass','Maps that mark harbours, tolls and the inns worth stopping at, which every carrier now carries.',{flow:.01}],
  ['t-commercial-infrastructure','Commercial Infrastructure','building','Warehouses, weighbridges and loading bays, built to one pattern and cheaper for it.',{cost:.01}]],
 [['t-industrial-engineering','Industrial Engineering','gear','The factory floor is planned by engineers rather than by whoever arrived first. Factories produce more.',{goods:.015,bx:{factory:.1}},{q:{b:['factory']}}],
  ['t-steam-power','Steam Power','factory','Coal, boilers and a great deal of noise drive the mines’ pumps and the mills’ wheels.',{iron:.01}],
  ['t-machine-tools','Machine Tools','wrench','Lathes and mills that make the parts of other machines, accurately, for once.',{goods:.01}],
  ['t-joint-stock-companies','Joint-Stock Companies','handshake','Investors share the risk of a venture, and the blame for it, in proportion to their shares.',{prosper:.005}],
  ['t-canal-building','Canal Building','anchor','Barges carry the heavy goods inland at walking pace, which turns out to be fast enough.',{flow:.01,use:.005}]],
 [['t-international-commerce','International Commerce','globe','Trade treaties, foreign agents and a customs code that other nations can actually read. One more trade deal at a time.',{slots:1}],
  ['t-customs-administration','Customs Administration','stamp','Tariffs collected by the book, at every border post, by officials with very good memories.',{fx:1,once:{corrupt:-1}}],
  ['t-merchant-marine','Merchant Marine','ship','A national fleet of cargo ships, and a nautical college to keep them off the rocks.',{flow:.01}],
  ['t-consular-service','Consular Service','flag','Consuls in foreign ports who find buyers, settle disputes and bail out sailors.',{flow:.01}],
  ['t-bills-of-exchange','Bills of Exchange','scroll','Paper that moves money across borders without anyone carrying a chest of coins.',{fx:1}]],
 [['t-mass-production','Mass Production','factory','The same thing, made a thousand times a day, cheaply enough for everyone to own one.',{goods:.015}],
  ['t-assembly-lines','Assembly Lines','conveyor','Each worker does one thing very well, many times, and the product comes to them.',{goods:.01}],
  ['t-interchangeable-parts','Interchangeable Parts','gear','A bolt from one factory fits a nut from another, which saves a great deal of swearing.',{cost:.01}],
  ['t-industrial-chemistry','Industrial Chemistry','flask','Dyes, fertilisers and fuels from the refinery, in quantities the alchemists never dreamed of.',{oil:.01}],
  ['t-rail-freight','Rail Freight','rail','Goods trains run to a timetable, and every Railway Station handles more.',{flow:.01,bx:{rail:.1}}]],
 [['t-global-logistics','Global Logistics','globe','Ships, trains and lorries planned as one network, so cargo spends less time waiting and less is used on the way.',{flow:.015,use:.01}],
  ['t-containerisation','Containerisation','crates','One standard steel box for every cargo, and cranes that lift them in seconds.',{flow:.005,cost:.005}],
  ['t-port-authorities','Port Authorities','anchor','Harbours run by one authority, with pilots, dredgers and a timetable. Harbours produce more.',{bx:{harbour:.15}}],
  ['t-cold-chain','Cold Chain','snow','Refrigerated stores and wagons carry food without it spoiling on the way.',{use:.01}],
  ['t-freight-forwarding','Freight Forwarding','truck','Agents who book every leg of a journey, so the shipper books only one.',{flow:.005}]],
 [['t-financial-engineering','Financial Engineering','chart','Bonds, futures and the mathematics that prices them. The currency is trusted more.',{prosper:.01,fx:1}],
  ['t-central-banking','Central Banking','bank','A lender of last resort that sets the price of money. Every Central Bank works harder.',{fx:1,bx:{cbank:.15}},{q:{b:['cbank']}}],
  ['t-securities-exchange','Securities Exchange','chart','A trading floor for shares and bonds, with rules about who may shout. A Stock Exchange produces more.',{prosper:.005,bx:{exchange:.15}}],
  ['t-insurance-markets','Insurance Markets','shield','Ships, harvests and factories insured against disaster, so one fire no longer ruins a family.',{once:{wealth:1}}],
  ['t-anti-counterfeiting','Anti-Counterfeiting','lock','Watermarks, security threads and an engraver nobody can copy. Forged notes do less harm.',{cf:.1}]],
 [['t-industrial-automation','Industrial Automation','robot','Machines that run other machines, watched by fewer people who are paid more.',{goods:.015,use:.01}],
  ['t-numerical-control','Numerical Control','chip','Machine tools that follow punched tape, then programs, to a hundredth of a millimetre.',{iron:.01}],
  ['t-industrial-robotics','Industrial Robotics','robot','Robot arms that weld, paint and lift without lunch breaks.',{goods:.01}],
  ['t-quality-management','Quality Management','check','Faults found in the factory rather than by the customer, which is cheaper and quieter.',{cost:.01}],
  ['t-process-control','Process Control','gauge','Refineries and chemical plants run by sensors and valves at the right pressure.',{oil:.01}]],
 [['t-digital-economy','Digital Economy','network','Shops, banks and offices move online, and the nation learns to build a Data Centre.',{prosper:.01,u:{b:'datacen'}}],
  ['t-electronic-payments','Electronic Payments','card','Card terminals in every shop, and a payment system that forgers find very hard to fool.',{flow:.005,cf:.05}],
  ['t-online-marketplaces','Online Marketplaces','shop','Buyers and sellers meet on a screen instead of a square. One more trade deal at a time.',{slots:1}],
  ['t-data-centres','Data Centres','server','Halls of humming computers, some of which the Laboratory borrows at night.',{rc:1}],
  ['t-e-procurement','E-Procurement','doc','The state buys its bricks and paper by open tender online, and pays less for them.',{cost:.01}]],
 [['t-artificial-intelligence','Artificial Intelligence','brain','Programs that learn from data help plan production, prices and research.',{goods:.01,prosper:.01,rc:1},{x:['g-public-education']}],
  ['t-machine-learning','Machine Learning','network','Statistics with a great deal of computing power behind it, and a Laboratory eager to use it.',{rc:1}],
  ['t-demand-forecasting','Demand Forecasting','chart','Factories make what will be bought next month rather than what was bought last year.',{use:.01}],
  ['t-fraud-detection','Fraud Detection','eye','Every suspicious payment flagged in seconds, to the annoyance of a few ministers.',{cf:.05,once:{corrupt:-1}}],
  ['t-logistics-optimisation','Logistics Optimisation','route','The best route for every lorry, every day, worked out before breakfast.',{flow:.01}]],
 [['t-economic-modelling','Advanced Economic Modelling','graph','A model of the whole economy, good enough to warn before a crisis rather than explain it afterwards.',{prosper:.005,fx:1}],
  ['t-econometrics','Econometrics','chart','Economic theories tested against the figures, some of which survive.',{prosper:.005}],
  ['t-input-output','Input–Output Analysis','grid','A table of what every industry buys from every other, so a shortage is seen before it spreads.',{use:.005,goods:.005}],
  ['t-stress-testing','Stress Testing','gauge','Banks are made to imagine the worst, and to hold enough capital to survive it.',{cf:.05}],
  ['t-national-accounts','National Accounts','book','The whole nation’s income and spending in one ledger, audited every year.',{once:{corrupt:-1}}]],
 [['t-advanced-manufacturing','Advanced Manufacturing','factory','Factories that switch products in hours and waste almost nothing. Factories produce more.',{goods:.01,iron:.01,bx:{factory:.1}}],
  ['t-additive-manufacturing','Additive Manufacturing','cube','Parts printed layer by layer, in shapes no mould could make.',{cost:.01}],
  ['t-precision-engineering','Precision Engineering','gear','Tolerances measured in microns, and machines that last decades.',{iron:.01}],
  ['t-advanced-materials','Advanced Materials','gem','Alloys, ceramics and composites that are lighter, stronger and need less ore.',{use:.005,iron:.005}],
  ['t-lean-production','Lean Production','check','No stock waits on the factory floor that is not needed there today.',{use:.005,goods:.005}]],
 [['t-international-banking','International Banking','bank','Banks with branches in every capital of the region, lending in every currency. The currency is trusted more.',{prosper:.01,fx:1}],
  ['t-correspondent-banking','Correspondent Banking','handshake','Banks hold accounts with each other, so a payment abroad clears in a day.',{flow:.005}],
  ['t-forex-markets','Foreign Exchange Markets','coins','A market where currencies are bought and sold every second. The Stock Exchange produces more.',{bx:{exchange:.1}}],
  ['t-trade-finance','Trade Finance','scroll','Exporters paid on shipment rather than on arrival, which lets small firms sell abroad.',{flow:.005}],
  ['t-sovereign-bonds','Sovereign Bonds','seal','The state borrows from the world at a fair rate, because the world believes it will pay.',{once:{wealth:1}}]],
 [['t-global-supply-chains','Global Supply Chains','globe','Every component sourced where it is made best, and shipped where it is needed.',{flow:.01,use:.005}],
  ['t-supplier-diversification','Supplier Diversification','branches','No industry depends on a single supplier, or a single strait.',{oil:.01}],
  ['t-strategic-stockpiles','Strategic Stockpiles','crates','Reserves of essential materials, rotated before they spoil.',{use:.005}],
  ['t-customs-unions','Customs Unions','stamp','One external tariff and no internal borders with the nation’s partners.',{flow:.005}],
  ['t-supply-chain-tracking','Supply Chain Tracking','barcode','Every crate scanned from factory to shelf, so nothing goes missing on the way.',{cost:.005}]],
 [['t-economic-resilience','Economic Resilience','shield','An economy built to take a shock and recover quickly. Forged notes do less harm.',{prosper:.005,cf:.05}],
  ['t-counter-cyclical-policy','Counter-Cyclical Policy','wave','The state saves in good years and spends in bad ones, instead of the other way round.',{once:{wealth:1}}],
  ['t-export-diversification','Export Diversification','branches','The nation sells many things to many buyers, so a bad year in one market is only a bad year.',{goods:.005,flow:.005}],
  ['t-deposit-insurance','Deposit Insurance','lock','Savings are guaranteed by the state, and there are no queues outside the banks.',{once:{happy:1}}],
  ['t-business-continuity','Business Continuity','refresh','Every firm has a plan for floods, fires and strikes, and has actually read it.',{cost:.005}]],
 [['t-financial-stability','Financial Stability','scales','Banks, markets and the treasury kept in balance by an independent authority.',{prosper:.01}],
  ['t-macroprudential','Macroprudential Regulation','gavel','Rules that look at the whole financial system rather than one bank at a time.',{once:{corrupt:-1}}],
  ['t-lender-last-resort','Lender of Last Resort','bank','The central bank stands behind any sound bank in a panic. Every Central Bank works harder.',{bx:{cbank:.1}}],
  ['t-inflation-targeting','Inflation Targeting','target','A published target for prices, and a central bank that keeps to it.',{once:{wealth:1}}],
  ['t-fiscal-rules','Fiscal Rules','scroll','Limits on borrowing written into law, which ministers find inconvenient on purpose.',{once:{econ:1}}]],
 [['t-international-investment','International Investment','globe','The nation’s savings invested across the region, and the region’s in the nation.',{prosper:.01}],
  ['t-sovereign-wealth-fund','Sovereign Wealth Fund','coins','A national fund that invests today’s surpluses for the grandchildren.',{once:{wealth:2}}],
  ['t-investment-treaties','Investment Treaties','handshake','Foreign investors are protected by treaty, and invest accordingly.',{flow:.005}],
  ['t-development-bank','Development Bank','bank','Long, cheap loans for roads, ports and power stations.',{cost:.01}],
  ['t-export-credit','Export Credit Agency','ship','The state insures exporters against buyers who do not pay.',{goods:.005}]],
 [['t-strategic-industries','Strategic Industries','chip','Industries the nation cannot do without, built at home. Needs the Great Accelerator.',{iron:.01,oil:.01},{q:{c:'accel'}}],
  ['t-semiconductors','Semiconductor Fabrication','chip','Clean rooms that print circuits finer than a hair, and keep the Laboratory’s computers fed.',{rc:2},{x:['g-advanced-education']}],
  ['t-shipbuilding','Shipbuilding Programme','ship','Shipyards with the order books to keep a generation of welders busy. Harbours produce more.',{bx:{harbour:.1}}],
  ['t-aerospace-industry','Aerospace Industry','plane','Aircraft and their engines, designed and built at home. Space missions take less time.',{space:.05}],
  ['t-critical-minerals','Critical Minerals','gem','The rare ores modern industry depends on, mined and refined responsibly.',{iron:.01}]],
 [['t-economic-diplomacy','Economic Diplomacy','handshake','Trade is the first item on every ambassador’s agenda, and usually the second.',{flow:.01}],
  ['t-trade-missions','Trade Missions','flag','Ministers lead planeloads of business people round the region’s capitals.',{once:{tour:1}}],
  ['t-free-trade-agreements','Free Trade Agreements','scroll','Tariffs removed by treaty, line by line, over many late nights.',{flow:.005}],
  ['t-standards-leadership','Standards Leadership','ruler','The region builds to the nation’s standards, which its factories already meet.',{cost:.005}],
  ['t-commercial-attaches','Commercial Attachés','person','An embassy officer whose whole job is finding buyers for the nation’s goods.',{flow:.005}]],
 [['t-industrial-independence','Industrial Independence','factory','The nation can make everything it needs, even if it chooses not to.',{goods:.01,use:.005}],
  ['t-domestic-supply-base','Domestic Supply Base','crates','Suppliers for every critical industry within the nation’s borders.',{iron:.005,oil:.005}],
  ['t-machine-tool-sovereignty','Machine-Tool Sovereignty','wrench','The machines that make the machines, made at home.',{cost:.005}],
  ['t-energy-self-sufficiency','Energy Self-Sufficiency','bolt','The nation’s power from its own wind, water, sun and wells.',{oil:.01}],
  ['t-industrial-reserve','Industrial Reserve','crates','Idle production lines kept ready to start again within a month.',{use:.005}]],
 [['t-financial-leadership','Global Financial Leadership','landmark','The region’s money is raised, priced and settled in the nation’s capital. Needs the International Financial Centre.',{prosper:.01},{q:{c:'finctr'}}],
  ['t-reserve-currency','Reserve Currency','coins','Other nations keep their savings in the nation’s currency.',{once:{wealth:1}}],
  ['t-clearing-house','Global Clearing House','network','Every cross-border payment of the region settles through one trusted house.',{flow:.005}],
  ['t-financial-centre-accord','Financial Centre Accord','handshake','The region’s financial centres agree common rules and recognise each other’s licences. The Stock Exchange produces more.',{bx:{exchange:.1}}],
  ['t-payment-networks','Payment Networks','card','Instant payments across the region, at a fraction of a cent.',{flow:.005}]],
 [['t-economic-sovereignty','Economic Sovereignty','landmark','The nation sets its own economic course, and the markets trust it to.',{prosper:.01}],
  ['t-monetary-independence','Monetary Independence','coins','A central bank free of every minister’s wishes. Every Central Bank works harder.',{bx:{cbank:.1}}],
  ['t-strategic-trade-policy','Strategic Trade Policy','scales','Trade policy planned for the next twenty years rather than the next election.',{flow:.005}],
  ['t-infrastructure-finance','Infrastructure Finance','bridge','Pension funds invest in bridges and railways, and get paid by the people who use them.',{cost:.005}],
  ['t-public-debt-mastery','Public Debt Mastery','book','The national debt managed so well that the newspapers stopped writing about it.',{once:{econ:1}}]],
 [['t-golden-economy','Golden Economy','star','Prosperity that is broad, stable and earned. The finest economy the region has seen.',{prosper:.01,goods:.01,rc:3}],
  ['t-shared-prosperity','Shared Prosperity Fund','people','Every citizen holds a share of the nation’s wealth, paid out every year.',{once:{equal:2}}],
  ['t-perpetual-endowment','Perpetual Endowment','vault','An endowment whose interest funds the Laboratory for ever.',{rc:2}],
  ['t-commercial-renaissance','Commercial Renaissance','shop','Markets, arcades and workshops flourish again in every old town centre.',{flow:.005}],
  ['t-golden-ledger','The Golden Ledger','book','The nation’s accounts, balanced to the penny, bound in gold and read aloud once a year.',{once:{wealth:2}}]]
],
g:[
 [['g-sanitation','Sanitation','drop','Clean water in, dirty water out, and a great deal less cholera in between.',{growth:.01,once:{health:2}}],
  ['g-clean-water-wells','Clean Water Wells','drop','Deep wells lined with stone, away from the cesspits, in every village.',{once:{health:1}}],
  ['g-crop-rotation','Crop Rotation','wheat','Wheat, turnips, barley, clover: the fields rest in turn and give more for it.',{food:.01}],
  ['g-midwifery','Midwifery','heart','Trained midwives in every district, and far more mothers and babies who live.',{growth:.005}],
  ['g-waste-collection','Waste Collection','bin','A cart that comes every week, so the streets stop being the rubbish heap.',{once:{env:1}}]],
 [['g-public-health','Public Health','cross','A medical officer for every town, counting the sick and asking why.',{growth:.005,once:{health:2}}],
  ['g-vaccination','Vaccination','syringe','A scratch on the arm in childhood, and smallpox becomes a word in history books.',{once:{health:1}}],
  ['g-quarantine-stations','Quarantine Stations','house','Ships with fever aboard wait a fortnight offshore instead of tying up in the harbour.',{growth:.005}],
  ['g-pharmacy-licensing','Pharmacy Licensing','flask','Only qualified pharmacists sell medicines, and the mercury tonics are withdrawn.',{once:{health:1}}],
  ['g-food-inspection','Food Inspection','search','Inspectors who check the milk for chalk and the bread for sawdust.',{food:.005,once:{health:1}}]],
 [['g-agricultural-science','Agricultural Science','wheat','Field trials, soil science and agricultural colleges. Farms produce more.',{food:.015,bx:{farm:.1}}],
  ['g-selective-breeding','Selective Breeding','leaf','Cattle that give more milk and wheat that stands up to the wind.',{food:.01}],
  ['g-fertilisers','Fertilisers','flask','Nitrates and phosphates double the harvest, and the rivers notice.',{food:.01,once:{env:-1}}],
  ['g-irrigation-works','Irrigation Works','drop','Canals and sluices bring water to fields that used to wait for rain.',{food:.01}],
  ['g-land-drainage','Land Drainage','wave','Marshes become meadows, and the meadows become very good farmland.',{food:.005,timber:.005}]],
 [['g-public-education','Public Education','school','A school place for every child, paid for by the state. Unlocks the Technical College.',{once:{edu:2},u:{b:'techcol'}}],
  ['g-primary-schools','Primary Schools','book','Reading, writing and arithmetic in every village, and a teacher who lives there.',{once:{edu:1}}],
  ['g-teacher-training','Teacher Training','person','Colleges that train teachers, so a school is only as good as the next one. Universities do more.',{bx:{university:.1}}],
  ['g-public-libraries','Public Libraries','book','A free library in every town, with a reading room and a librarian who shushes. The Great Library does more.',{once:{culture:1},bx:{library:.1}}],
  ['g-literacy-campaigns','Literacy Campaigns','pen','Evening classes for adults who never learnt to read, and a party for each who does.',{once:{edu:1}}]],
 [['g-urban-planning','Urban Planning','city','Towns laid out before they are built rather than after. Construction is quicker. Needs three cities.',{build:.02},{q:{ct:3}}],
  ['g-zoning-codes','Zoning Codes','grid','Factories here, houses there, and no more tanneries next to the school.',{build:.01}],
  ['g-building-regulations','Building Regulations','ruler','Walls that stand up, stairs that do not fall down, and an inspector to check.',{once:{safety:1}}],
  ['g-public-parks','Public Parks','tree','Lawns, bandstands and a pond in every town, open to everyone on Sundays.',{once:{happy:1,env:1}}],
  ['g-street-lighting','Street Lighting','lamp','Gas lamps on every street, and a lamplighter who knows everyone.',{once:{safety:1}}]],
 [['g-civil-infrastructure','Civil Infrastructure','bridge','Water, roads and bridges built and kept by the state, to one standard. Construction is quicker.',{build:.015}],
  ['g-sewer-networks','Sewer Networks','pipe','Brick tunnels under every street that carry the city’s waste out of sight, and out of mind.',{once:{health:1}}],
  ['g-paved-roads','Paved Roads','road','Roads that stay roads in the rain, for carts, coaches and timber wagons.',{timber:.005,build:.005}],
  ['g-water-treatment','Water Treatment','drop','Filter beds and chlorine make tap water safe to drink.',{once:{health:1}}],
  ['g-bridges-viaducts','Bridges and Viaducts','bridge','Valleys crossed in stone and steel, and the long way round forgotten.',{build:.01}]],
 [['g-social-welfare','Social Welfare','people','A safety net for illness, old age and hard times, paid for by everyone. Mandate refills faster.',{mdt:.02,once:{happy:1,equal:1}}],
  ['g-old-age-pensions','Old-Age Pensions','person','A pension at seventy, then at sixty-five, and grandparents who can afford the grandchildren.',{once:{happy:1}}],
  ['g-unemployment-insurance','Unemployment Insurance','shield','A weekly payment for workers between jobs, and help finding the next one.',{once:{equal:1}}],
  ['g-public-housing','Public Housing','house','Decent homes at a fair rent, built by the councils. Housing Estates do more.',{growth:.005,bx:{housing:.1}}],
  ['g-child-benefits','Child Benefits','heart','A payment for every child, straight to the parent who buys the shoes.',{growth:.005}]],
 [['g-advanced-medicine','Advanced Medicine','cross','Modern surgery, pharmacology and nursing. Unlocks the Teaching Hospital.',{growth:.005,once:{health:2},u:{b:'teachhosp'}},{x:['w-military-medicine']}],
  ['g-antibiotics','Antibiotics','pill','A mould on a forgotten dish becomes the most important medicine of the age.',{once:{health:1}}],
  ['g-anaesthesia','Anaesthesia','bed','Surgery without screaming, and surgeons who can take their time. Hospitals do more.',{bx:{hospital:.1}}],
  ['g-medical-imaging','Medical Imaging','scan','X-rays, then scanners, that let doctors see inside without cutting.',{once:{health:1}}],
  ['g-blood-banks','Blood Banks','drop','Donated blood stored, typed and ready for the next emergency.',{growth:.005}]],
 [['g-renewable-energy','Renewable Energy','wind','Power from wind, water and sun. Unlocks the Wind Farm.',{once:{env:2},u:{b:'windfarm'}},{x:['t-steam-power']}],
  ['g-hydroelectric','Hydroelectric Power','wave','Dams turn turbines, and rivers light cities. Power Stations do more.',{bx:{power:.1}}],
  ['g-wind-power','Wind Power','wind','Turbines on the hills and off the coast, turning day and night.',{once:{env:1}}],
  ['g-solar-power','Solar Power','sun','Panels on roofs and fields that turn daylight into electricity.',{once:{env:1}}],
  ['g-geothermal','Geothermal Energy','flame','Heat from deep underground warms homes, and less firewood is burnt.',{timber:.01}]],
 [['g-smart-cities','Smart Cities','city','Sensors and data run traffic, lighting and waste, so cities grow without choking.',{build:.01,growth:.005}],
  ['g-traffic-management','Traffic Management','road','Traffic lights that talk to each other, and commutes that shrink.',{once:{happy:1}}],
  ['g-smart-grids','Smart Grids','bolt','A grid that balances supply and demand by the second. Power Stations do more.',{bx:{power:.1}}],
  ['g-public-transit','Public Transit Networks','rail','Trams, buses and metros on one ticket. Railway Stations do more.',{bx:{rail:.1},once:{env:1}}],
  ['g-district-heating','District Heating','flame','Waste heat from power stations warms whole neighbourhoods, and fewer logs are burnt.',{timber:.01}]],
 [['g-biotechnology','Biotechnology','dna','Living cells put to work making medicines, foods and fuels.',{food:.01,once:{health:1}},{x:['t-industrial-chemistry']}],
  ['g-genetic-sequencing','Genetic Sequencing','dna','The code of life read letter by letter, and the Laboratory reads faster.',{rc:1}],
  ['g-crop-genetics','Crop Genetics','wheat','Crops that resist drought, blight and pests, bred in years rather than centuries.',{food:.01}],
  ['g-vaccine-platforms','Vaccine Platforms','syringe','A new vaccine designed in weeks, when an epidemic will not wait.',{once:{health:1}}],
  ['g-bioprocessing','Bioprocessing','flask','Fermenters that turn waste into feed, fuel and fertiliser.',{food:.005}]],
 [['g-advanced-infrastructure','Advanced Infrastructure','bridge','Infrastructure designed for a century, not a decade. Construction is quicker.',{build:.01}],
  ['g-high-speed-rail','High-Speed Rail','rail','Trains at three hundred kilometres an hour, from city centre to city centre. Railway Stations do more.',{bx:{rail:.1}}],
  ['g-tunnelling','Tunnelling','tunnel','Boring machines that go under mountains and rivers rather than round them.',{build:.005}],
  ['g-flood-defences','Flood Defences','wall','Barriers, dykes and pumping stations that keep the sea where it belongs.',{once:{safety:1}}],
  ['g-advanced-astronomy','Advanced Astronomy','telescope','Telescopes, spectrographs and the mathematics of the sky. Observatories do more, and space missions take less time.',{space:.05,bx:{observ:.15}}]],
 [['g-integrated-infrastructure','Integrated Infrastructure','network','Water, power, transport and data planned together, in the same trench.',{build:.01,growth:.005}],
  ['g-utility-corridors','Utility Corridors','pipe','One corridor for every pipe and cable, so a street is dug up once.',{build:.005}],
  ['g-intermodal-hubs','Intermodal Hubs','crates','Rail, road and river meet in one yard, and timber moves on without waiting.',{timber:.005}],
  ['g-water-recycling','Water Recycling','drop','Waste water cleaned and used again. The Recycling Works does more.',{once:{env:1},bx:{recycle:.1}}],
  ['g-national-grid','National Grid','bolt','One high-voltage network across the nation. Power Stations do more.',{bx:{power:.1}}]],
 [['g-universal-healthcare','Universal Healthcare','cross','Care for everyone, free when it is needed. Needs a Hospital.',{growth:.005,once:{health:2}},{q:{b:['hospital']}}],
  ['g-primary-care','Primary Care Network','house','A family doctor for everyone, within walking distance.',{once:{health:1}}],
  ['g-preventive-screening','Preventive Screening','scan','Illness found early, when it is easiest to treat.',{growth:.005}],
  ['g-mental-health','Mental Health Services','heart','Care for the mind as well as the body, and no more shame in asking.',{once:{happy:1}}],
  ['g-medical-records','Medical Records','doc','One record per patient, wherever they are treated. Hospitals do more.',{bx:{hospital:.1}}]],
 [['g-advanced-education','Advanced Education','school','Universities and colleges for everyone who can benefit. Needs a University.',{rc:1,once:{edu:2}},{q:{b:['university']}}],
  ['g-research-universities','Research Universities','school','Universities that discover as well as teach, and send their best to the Laboratory. Universities do more.',{rc:1,bx:{university:.15}}],
  ['g-vocational-colleges','Vocational Colleges','wrench','Apprenticeships and trade colleges, as respected as any degree.',{once:{edu:1}}],
  ['g-scholarships','Scholarships','medal','No talented student turned away for want of money.',{once:{equal:1}}],
  ['g-lifelong-learning','Lifelong Learning','book','Courses for every age, and grandparents with diplomas.',{once:{edu:1}}]],
 [['g-sustainable-development','Sustainable Development','leaf','Growth that leaves the land, water and air as good as it found them.',{food:.005,once:{env:2}}],
  ['g-circular-economy','Circular Economy','recycle','Products designed to be repaired, reused and recycled. The Recycling Works does more.',{bx:{recycle:.15}}],
  ['g-reforestation','Reforestation','tree','Millions of trees planted on bare hills, and a timber harvest for the next century.',{timber:.01}],
  ['g-clean-air','Clean Air Acts','wind','Smoke controls on chimneys and exhausts, and skies that are blue again.',{once:{health:1,env:1}}],
  ['g-sustainable-fisheries','Sustainable Fisheries','fish','Quotas and protected nurseries, so there are fish next year as well.',{food:.005}]],
 [['g-metropolitan-planning','Metropolitan Planning','city','Whole city regions planned as one. Needs five cities and the National Infrastructure Programme.',{growth:.005,build:.01},{q:{ct:5,c:'infra'}}],
  ['g-green-belts','Green Belts','tree','A ring of countryside round every city that may not be built on.',{once:{env:1}}],
  ['g-transit-oriented','Transit-Oriented Development','rail','New homes built round stations rather than motorway junctions.',{build:.005}],
  ['g-urban-regeneration','Urban Regeneration','building','Old docks and mills become homes, studios and markets.',{once:{happy:1}}],
  ['g-metropolitan-authorities','Metropolitan Authorities','landmark','One elected authority for each city region. Mandate refills faster.',{mdt:.02}]],
 [['g-advanced-public-services','Advanced Public Services','landmark','Public services as good as the best private ones. Needs the National Medical Research Centre. Mandate refills faster.',{mdt:.03,once:{happy:1}},{q:{c:'medctr'}}],
  ['g-digital-public-services','Digital Public Services','network','Every form online, and answered within a day. Mandate refills faster.',{mdt:.02}],
  ['g-emergency-medical','Emergency Medical Services','cross','An ambulance anywhere in the nation within fifteen minutes.',{growth:.005}],
  ['g-public-broadcasting','Public Broadcasting','radio','A national broadcaster that informs, educates and occasionally entertains.',{once:{culture:1}}],
  ['g-civil-service-reform','Civil Service Reform','person','Appointments by merit and promotion by results.',{once:{corrupt:-1}}]],
 [['g-national-innovation','National Innovation','bulb','A national strategy that turns discoveries into industries. Unlocks the Science Park.',{rc:2,u:{b:'scipark'}}],
  ['g-innovation-grants','Innovation Grants','coins','Grants for inventors with good ideas and no money.',{rc:1}],
  ['g-science-parks','Science Parks','building','Laboratories, start-ups and a café where the two meet.',{once:{sci:1}}],
  ['g-patent-reform','Patent Office Reform','scroll','Patents granted in months, and only for things that are new.',{once:{sci:1}}],
  ['g-technology-transfer','Technology Transfer Offices','handshake','Every university helps its inventions find a factory.',{rc:1}]],
 [['g-institutional-excellence','Institutional Excellence','landmark','Courts, ministries and agencies that work, and are seen to. Needs the National University City. Mandate refills faster.',{mdt:.03,once:{corrupt:-1}},{q:{c:'unicity'}}],
  ['g-audit-office','Audit Office','search','An independent auditor who follows every coin the state spends.',{once:{corrupt:-1}}],
  ['g-statistics-authority','Statistics Authority','chart','Official figures nobody can massage. Mandate refills faster.',{mdt:.02}],
  ['g-ombudsman','Ombudsman','scales','A champion for citizens wronged by the state.',{once:{civil:1}}],
  ['g-civic-education','Civic Education','book','Every pupil learns how the nation is governed, and how to change it.',{once:{edu:1}}]],
 [['g-resource-security','Resource Security','shield','Food, water and timber secured for the generations to come.',{food:.01,timber:.01}],
  ['g-water-security','Water Security','drop','Reservoirs and aquifers managed for the driest year in a century.',{food:.005}],
  ['g-food-reserves','Food Security Reserves','wheat','Grain stores that could feed the nation for a year. Granaries do more.',{bx:{granary:.15}}],
  ['g-soil-conservation','Soil Conservation','leaf','Hedges, terraces and cover crops that keep the soil on the fields.',{food:.005}],
  ['g-seed-vaults','Seed Vaults','vault','Every crop variety the nation has ever grown, frozen in a mountain.',{once:{env:1}}]],
 [['g-environmental-restoration','Environmental Restoration','tree','Rivers, forests and wetlands brought back to life. Needs a Nature Reserve and a Recycling Works.',{once:{env:3}},{q:{b:['reserve','recycle']}}],
  ['g-wetland-restoration','Wetland Restoration','wave','Drained marshes flooded again, and the birds come back the first spring.',{once:{env:1}}],
  ['g-rewilding','Rewilding','tree','Whole valleys left to nature, with beavers in charge, and visitors who come to watch them.',{once:{env:2,tour:1}}],
  ['g-river-restoration','River Restoration','wave','Concrete channels broken up so rivers can meander again.',{food:.005}],
  ['g-marine-protected-areas','Marine Protected Areas','fish','Reefs and seagrass meadows protected, and divers queueing to see them.',{once:{tour:1}}]],
 [['g-generational-prosperity','Generational Prosperity','people','Every generation better off than the one before, and expecting to stay so.',{growth:.005,once:{happy:1}}],
  ['g-early-childhood','Early Childhood Care','heart','Nurseries for every child, where most of a life’s learning begins.',{once:{edu:1}}],
  ['g-healthy-ageing','Healthy Ageing','heart','Long lives spent in good health, and grandparents who run marathons.',{once:{health:1}}],
  ['g-cultural-endowment','Cultural Endowment','columns','A fund that pays for museums, archives and excavations for ever. Field digs go better.',{dig:1}],
  ['g-civic-trust','Civic Trust','handshake','Citizens trust their neighbours, their officials and their institutions.',{once:{happy:1}}]],
 [['g-golden-civilisation','Golden Civilisation','star','Health, learning, culture and nature in balance: a civilisation others study. Needs the National Heritage Complex.',{rc:3,once:{happy:2,culture:2}},{q:{c:'heritage'}}],
  ['g-living-heritage','Living Heritage','columns','Traditions, crafts and languages kept alive by those who practise them. Field digs go better.',{dig:1}],
  ['g-garden-cities','Garden Cities','tree','Towns built round parks, with a garden for every home.',{growth:.005}],
  ['g-age-of-learning','Age of Learning','book','Learning valued for its own sake, by everyone, at every age.',{once:{edu:2}}],
  ['g-civic-harmony','Civic Harmony','people','Disagreements settled by argument, and the argument enjoyed.',{once:{happy:1}}]]
],
w:[
 [['w-basic-training','Basic Military Training','target','Recruits learn to march, shoot and dig, in roughly that order.',{army:.005,once:{mil:1}}],
  ['w-drill-manuals','Drill Manuals','book','One drill for the whole army, printed and pocket-sized. Readiness comes back sooner.',{ready:.01}],
  ['w-sentry-posts','Sentry Posts','tower','Every road into the nation watched, day and night.',{def:.005}],
  ['w-field-rations','Field Rations','crates','Tinned food that keeps for years, and soldiers who complain about it. Wars cost fewer materials.',{wup:.01}],
  ['w-signal-flags','Signal Flags','flag','Orders passed along the line by flag, faster than a runner.',{ready:.005}]],
 [['w-defensive-engineering','Defensive Engineering','wall','Earthworks, bastions and the science of where to put them. Fortresses do more.',{def:.01,bx:{fortress:.1}}],
  ['w-earthworks','Earthworks','shovel','Ditches and ramparts dug in a day by soldiers who would rather not.',{def:.005}],
  ['w-watchtowers','Watchtowers','tower','Towers on the hills that see an army, or a spy, coming. Foreign operations succeed less often.',{cspy:1}],
  ['w-stone-ramparts','Stone Ramparts','wall','Walls of dressed stone round the towns that need them.',{def:.005}],
  ['w-field-fortification','Field Fortification','shield','Trenches and redoubts thrown up wherever the army halts.',{def:.005}]],
 [['w-military-logistics','Military Logistics','crates','The science of moving an army and feeding it. Wars cost fewer materials.',{army:.005,wup:.02}],
  ['w-supply-depots','Supply Depots','crates','Stores of food, boots and ammunition along every road to the border.',{wup:.01}],
  ['w-wagon-trains','Wagon Trains','truck','The army’s baggage moves at the army’s pace. Readiness comes back sooner.',{ready:.01}],
  ['w-quartermaster-corps','Quartermaster Corps','person','Officers who count every blanket and know where the rest went.',{wup:.01}],
  ['w-military-roads','Military Roads','road','Straight roads to the frontier, built to carry guns.',{ready:.005}]],
 [['w-military-medicine','Military Medicine','cross','Surgeons, nurses and hospitals that follow the army. Fewer people are lost to war. Military Hospitals do more.',{loss:.03,bx:{milhosp:.1}},{x:['g-public-health']}],
  ['w-field-hospitals','Field Hospitals','tent','Tents with operating tables a mile behind the line.',{loss:.01}],
  ['w-battlefield-triage','Battlefield Triage','cross','The wounded sorted by need, and the ones who can be saved treated first.',{loss:.01}],
  ['w-military-hygiene','Military Hygiene','drop','Clean water and latrines in camp, which save more soldiers than any surgeon.',{loss:.01}],
  ['w-stretcher-bearers','Stretcher Bearers','person','Bearers trained to carry the wounded off the field, under fire.',{loss:.005}]],
 [['w-intelligence-networks','Intelligence Networks','eye','Agents, informants and analysts who know what a rival intends. Spies roll one better.',{spy:1}],
  ['w-cryptography','Cryptography','key','Codes and ciphers that keep the nation’s secrets, and break other people’s.',{cspy:1}],
  ['w-courier-networks','Courier Networks','mail','Dispatch riders and relay stations that carry orders day and night.',{ready:.005}],
  ['w-military-attaches','Military Attachés','flag','Officers at every embassy who watch foreign armies, politely, and send home what they see.',{ready:.005}],
  ['w-counter-espionage','Counter-Espionage','shield','A service that hunts foreign spies, and sometimes turns them. Foreign operations succeed less often.',{cspy:1}]],
 [['w-mechanised-forces','Mechanised Forces','truck','Lorries, armoured cars and tracked vehicles replace the horse. Needs a Barracks. Barracks do more.',{army:.01,bx:{barracks:.1}},{q:{b:['barracks']},x:['t-industrial-engineering']}],
  ['w-motor-transport','Motor Transport','truck','Supplies by lorry rather than by cart.',{wup:.01,ready:.005}],
  ['w-armoured-vehicles','Armoured Vehicles','shield','Steel plate between the soldier and the bullet.',{army:.005}],
  ['w-military-railways','Military Railways','rail','Whole divisions moved to the frontier by train overnight.',{ready:.01}],
  ['w-combat-engineers','Combat Engineers','wrench','Soldiers who build bridges under fire and take them down again.',{def:.005}]],
 [['w-strategic-command','Strategic Command','compass','A general staff that plans the war before the war, and readiness that returns sooner.',{army:.005,ready:.01}],
  ['w-general-staff','General Staff','people','Officers whose work is planning, logistics and saying no to generals.',{wup:.01}],
  ['w-war-colleges','War Colleges','school','Officers study history, logistics and the mistakes of their predecessors.',{once:{mil:1}}],
  ['w-operational-planning','Operational Planning','map','Campaigns planned on maps, with timetables and a reserve.',{ready:.005}],
  ['w-radio-communications','Radio Communications','radio','Orders by radio, to every unit at once.',{ready:.005}]],
 [['w-electronic-warfare','Electronic Warfare','radar','Radar, radio and the art of confusing both. Unlocks the Signals Station.',{cspy:1,u:{b:'signals'}}],
  ['w-radar','Radar','radar','Radio echoes that see aircraft and ships long before the lookouts do.',{def:.005}],
  ['w-signals-intelligence','Signals Intelligence','antenna','Listening stations that hear what foreign services say to each other.',{cspy:1}],
  ['w-direction-finding','Radio Direction Finding','compass','A hidden transmitter found within minutes of it speaking.',{def:.005}],
  ['w-jamming','Jamming','bolt','Noise on the enemy’s frequencies, at the worst possible moment for them.',{def:.005}]],
 [['w-aerospace-defence','Aerospace Defence','plane','Fighters, missiles and radar that guard the nation’s skies.',{def:.01}],
  ['w-air-defence-network','Air Defence Network','radar','Every radar and battery linked into one picture of the sky.',{def:.005}],
  ['w-early-warning','Early Warning Radar','radar','Minutes of warning that become hours of preparation.',{ready:.005}],
  ['w-interceptors','Interceptor Aircraft','plane','Fast aircraft on five minutes’ notice, day and night.',{army:.005}],
  ['w-civil-defence','Civil Defence Shelters','house','Shelters under every school and town hall. Far fewer people are lost to war.',{loss:.02}]],
 [['w-autonomous-defence','Autonomous Defence','drone','Unmanned vehicles that patrol, watch and supply the front.',{def:.005,wup:.01}],
  ['w-surveillance-drones','Surveillance Drones','drone','Small aircraft that watch the border for days without landing.',{def:.005}],
  ['w-automated-sentries','Automated Sentries','tower','Cameras and sensors along every fence, watched from one room.',{def:.005}],
  ['w-mine-clearance','Remote Mine Clearance','shield','Old minefields cleared by machines, so farmers can plough them again.',{loss:.01}],
  ['w-unmanned-logistics','Unmanned Logistics','truck','Supply convoys that drive themselves to the front.',{wup:.01}]],
 [['w-cyber-warfare','Cyber Warfare','lock','Networks attacked and defended in silence. Foreign operations succeed less often.',{army:.005,cspy:1},{x:['t-data-centres']}],
  ['w-network-defence','Network Defence','lock','Firewalls, patches and a duty officer who never sleeps.',{cspy:1}],
  ['w-cyber-range','Cyber Range','screen','A practice network where teams attack and defend every week.',{ready:.005}],
  ['w-offensive-cyber','Offensive Cyber Doctrine','chip','Rules for when the nation may strike in the network, and who decides.',{army:.005}],
  ['w-digital-forensics','Digital Forensics','search','Every intrusion traced, and its author named in the newspapers.',{cspy:1}]],
 [['w-satellite-surveillance','Satellite Surveillance','satellite','Eyes in orbit that see every army in the region. Readiness comes back sooner.',{def:.005,ready:.01},{x:['t-data-centres']}],
  ['w-reconnaissance-satellites','Reconnaissance Satellites','satellite','Satellites that photograph a parked lorry from orbit. Space missions take less time.',{space:.05}],
  ['w-satellite-navigation','Satellite Navigation','compass','Every unit knows where it is to a metre.',{ready:.005}],
  ['w-weather-satellites','Weather Satellites','cloud','Storms seen days ahead, and fewer people caught by them.',{loss:.01}],
  ['w-space-awareness','Space Situational Awareness','orbit','Every object in orbit tracked and catalogued. Space missions take less time.',{space:.05}]],
 [['w-strategic-intelligence','Strategic Intelligence','eye','A national assessment of every threat, revised every week. Spies roll one better.',{spy:1}],
  ['w-all-source-analysis','All-Source Analysis','chart','Every report, intercept and photograph weighed together.',{ready:.005}],
  ['w-humint-service','Human Intelligence Service','person','Officers who recruit sources abroad, carefully. Foreign operations succeed less often.',{cspy:1}],
  ['w-open-source-intelligence','Open-Source Intelligence','book','Newspapers, broadcasts and timetables read closely, which is most of intelligence.',{def:.005}],
  ['w-threat-assessment','Threat Assessment','gauge','A measured judgement of each threat, and what it would take to meet it.',{ready:.005}]],
 [['w-military-engineering','Military Engineering','wrench','Fortification, bridging and demolition as a science. Needs a Barracks and a Fortress. Fortresses and Barracks do more.',{def:.01,bx:{fortress:.1,barracks:.05}},{q:{b:['barracks','fortress']},x:['g-advanced-infrastructure']}],
  ['w-bridging-equipment','Bridging Equipment','bridge','Bridges carried on lorries and laid across a river in an hour.',{ready:.005}],
  ['w-hardened-bunkers','Hardened Bunkers','bunker','Command posts under metres of concrete.',{def:.005}],
  ['w-coastal-fortifications','Coastal Fortifications','anchor','Batteries and booms that close the harbours. Naval Dockyards do more.',{bx:{dockyard:.15}}],
  ['w-engineer-battalions','Engineer Battalions','people','Whole battalions of engineers, with their own bulldozers.',{wup:.01}]],
 [['w-joint-operations','Joint Operations','star','Land, sea and air forces planned and commanded as one.',{army:.005,ready:.01}],
  ['w-combined-arms','Combined Arms Doctrine','book','Infantry, armour and artillery that fight together rather than side by side.',{army:.005}],
  ['w-amphibious-operations','Amphibious Operations','ship','Landing craft, beach parties and the nerve to use them. Naval Dockyards do more.',{bx:{dockyard:.1}}],
  ['w-air-land-integration','Air-Land Integration','plane','Aircraft that support the troops beneath them, on call.',{ready:.005}],
  ['w-joint-command-centre','Joint Command Centre','landmark','One headquarters for every service, and fewer arguments about whose turn it is.',{wup:.01}]],
 [['w-national-security','National Security','shield','A national strategy that brings defence, intelligence and resilience together.',{cspy:1,once:{safety:2}}],
  ['w-security-council','National Security Council','people','Ministers, chiefs and spies around one table, once a week.',{cspy:1}],
  ['w-border-security','Border Security','wall','Patrols, posts and records that know who crosses and why.',{def:.005}],
  ['w-infrastructure-protection','Critical Infrastructure Protection','bolt','Power, water and data guarded against sabotage.',{loss:.01}],
  ['w-continuity-of-government','Continuity of Government','landmark','A plan to keep governing whatever happens to the capital.',{once:{safety:1}}]],
 [['w-crisis-preparedness','Crisis Preparedness','alert','The nation ready for war, flood or epidemic. Needs the National Infrastructure Programme.',{loss:.02,once:{safety:1}},{q:{c:'infra'}}],
  ['w-strategic-reserves','Strategic Reserves','crates','Fuel, food and ammunition held for the day they are needed.',{wup:.01}],
  ['w-disaster-response','Disaster Response Corps','people','A corps trained for rescue, ready in hours.',{loss:.01}],
  ['w-evacuation-planning','Evacuation Planning','map','Every town knows where to go, and how.',{loss:.01}],
  ['w-civil-protection','Civil Protection','shield','Volunteers in every street trained in first aid and firefighting.',{once:{safety:1}}]],
 [['w-cyber-defence','Cyber Defence','lock','The nation’s networks defended as carefully as its borders.',{cspy:1}],
  ['w-cyber-command','Cyber Command','chip','A command that defends every ministry’s network.',{cspy:1}],
  ['w-secure-communications','Secure Communications','key','Encrypted links that cannot be read even if they are heard.',{ready:.005}],
  ['w-incident-response','Incident Response Teams','alert','Teams that contain a breach, or a burst main, within the hour.',{loss:.005}],
  ['w-supply-chain-security','Supply-Chain Security','crates','Every component of every system checked for tampering.',{wup:.01}]],
 [['w-military-modernisation','Military Modernisation','star','Equipment, training and doctrine renewed together. Needs the Great Accelerator.',{army:.005,ready:.01},{q:{c:'accel'}}],
  ['w-precision-munitions','Precision Munitions','target','Fewer shells that hit, rather than many that miss.',{wup:.005}],
  ['w-modular-equipment','Modular Equipment','cube','Vehicles built from common parts, repaired in the field.',{wup:.01}],
  ['w-training-simulators','Training Simulators','screen','Crews train for every situation without using a drop of fuel.',{ready:.005}],
  ['w-volunteer-force','Professional Volunteer Force','medal','An army of volunteers, well paid and well trained.',{once:{mil:1,happy:1}}]],
 [['w-integrated-defence','Integrated Defence','shield','Every layer of defence linked, from the border to the sky. One more point of readiness held.',{rmax:1,def:.005}],
  ['w-integrated-air-defence','Integrated Air Defence','radar','Radars, fighters and batteries sharing one picture.',{def:.005}],
  ['w-layered-coastal-defence','Layered Coastal Defence','anchor','Patrol boats, batteries and mines in depth along the coast. Naval Dockyards do more.',{bx:{dockyard:.1}}],
  ['w-defence-industrial-base','Defence Industrial Base','factory','Factories that can arm the nation in a long war. The Arsenal does more.',{bx:{armoury:.15}}],
  ['w-interoperability','Interoperability Standards','ruler','Radios, fuel and ammunition that fit those of every ally.',{ready:.005}]],
 [['w-strategic-deterrence','Strategic Deterrence','shield','Defences strong enough that nobody tries them.',{def:.01}],
  ['w-deterrence-doctrine','Deterrence Doctrine','book','A doctrine that says clearly what the nation will defend, and how.',{def:.005}],
  ['w-hardened-command','Hardened Command','bunker','Command that survives the first blow and answers it.',{def:.005}],
  ['w-credible-reserves','Credible Reserves','people','Reservists who train every year and could serve within a week.',{ready:.005}],
  ['w-strategic-communications','Strategic Communications','radio','The nation’s case put clearly, at home and abroad.',{ready:.005}]],
 [['w-national-resilience','National Resilience','shield','A nation that bends in a crisis and does not break.',{loss:.02,once:{safety:1}}],
  ['w-whole-of-society','Whole-of-Society Defence','people','Every citizen knows a part to play, and plays it.',{loss:.01}],
  ['w-distributed-infrastructure','Distributed Infrastructure','network','No single power station, bridge or exchange the nation cannot do without.',{wup:.005}],
  ['w-civil-reserve','Civil Reserve','person','Engineers, doctors and drivers who serve when called.',{ready:.005}],
  ['w-resilient-supply','Resilient Supply','crates','Supplies that keep moving when one route is cut.',{wup:.005}]],
 [['w-international-security','International Security','globe','Security sought with the region, not against it.',{cspy:1,once:{safety:1}}],
  ['w-peacekeeping','Peacekeeping Forces','helmet','Troops who keep the peace in other people’s wars, under the region’s flag.',{loss:.01}],
  ['w-arms-control','Arms Control Verification','search','Inspectors who count other nations’ missiles, and let them count ours.',{once:{safety:1}}],
  ['w-maritime-security','Maritime Security','anchor','Patrols that keep the sea lanes free of pirates and smugglers. Naval Dockyards do more.',{bx:{dockyard:.1}}],
  ['w-collective-defence','Collective Defence','handshake','Allies who will come, and a nation that would come for them.',{def:.005}]],
 [['w-guardian-of-sovereignty','Guardian of Sovereignty','crown','A defence the region respects and no neighbour fears.',{army:.01,def:.01}],
  ['w-sovereign-defence-industry','Sovereign Defence Industry','factory','Every weapon the nation needs, designed and built at home.',{wup:.01}],
  ['w-guardian-corps','Guardian Corps','medal','An elite corps sworn to the constitution rather than to any minister.',{ready:.01}],
  ['w-eternal-vigilance','Eternal Vigilance','eye','The watch never sleeps, and never needs to raise its voice.',{cspy:1}],
  ['w-peace-through-strength','Peace Through Strength','dove','Strong enough to be left alone, and wise enough to leave others alone.',{once:{safety:1,happy:1}}]]
]};
/* the rules the server holds the research to (functions/research-rules.js; test/research.test.mjs checks they agree).
   rk: the share of the credits a day a nation keeps; the rest goes on the laboratory's running costs (the owner,
   24 Nov 2026: "it needs a bit of a nerf", a fifth off everything). lcPer: land credits the land office takes for one
   Research Credit; lzPer: the same once nothing more can be claimed (HEX_MAX), for a record of lzMin hexes or more */
const RS_RULES={rk:0.8,avg:[5,8,12,18,25,35,48,65,85,110,140,175,220,275,340,420,480,550,630,720,820,930,1050,1200],t1:[10,2,3,4,6],mul:[0,0.7,0.85,1,1.05],
  eraHours:[0,2,6,12,24,36],discMax:0.25,intlMax:0.3,domMax:0.15,edMax:0.3,qMin:0.5,qMax:3,inst:[0,10,20,35,50,75,110,155,230],grants:{f:12},skew:120000,lcPer:25,lcFree:4000,lzPer:10,lzMin:6000};
const RS_TRACKS=[{k:'t',n:'Trade',ico:'scales',al:'trade'},{k:'g',n:'Growth',ico:'leaf',al:'culture'},{k:'w',n:'War',ico:'swords',al:'def'}];
const RS_ERAS=[['Foundations',1,4],['Industrialisation',5,8],['Modernisation',9,12],['National Excellence',13,16],['International Leadership',17,20],['Golden Age',21,24]];
const RS_N=360,RS_TIERS=24,RS_PER=5,RS_TN=120;
/* every technology: {i, id, n, ico, d, fx, x: [indexes], q: {requirements}, k: track, t: tier, s: slot, cost, h: hours} */
const RS=[],RS_BY={};
const rsIdx=(k,t,s)=>k*RS_TN+(t-1)*RS_PER+s,rsTrackOf=i=>Math.floor(i/RS_TN),rsTierOf=i=>Math.floor((i%RS_TN)/RS_PER)+1,rsSlotOf=i=>i%RS_PER,rsEraOf=t=>Math.floor((t-1)/4);
function rsCostBase(i){
  const t=rsTierOf(i),s=rsSlotOf(i);if(t===1)return RS_RULES.t1[s];
  const a=RS_RULES.avg[t-1];if(s>0)return Math.round(a*RS_RULES.mul[s]);
  let rest=5*a;for(let j=1;j<RS_PER;j++)rest-=Math.round(a*RS_RULES.mul[j]);return rest;
}
const rsHoursOf=i=>{const h=RS_RULES.eraHours[rsEraOf(rsTierOf(i))];return rsSlotOf(i)===0?h*1.5:h;};
/* how long a study of technology i begun now would take, in ms (the research edicts and laws make it shorter or longer:
   "research edicts", below, wraps this) */
function rsStudyMs(n,i,now){return RS[i].h*3600e3;}
(()=>{RS_TRACKS.forEach((T,k)=>RS_DATA[T.k].forEach((tier,ti)=>tier.forEach((e,s)=>{const i=rsIdx(k,ti+1,s),x=e[5]||{};
  RS[i]={i,id:e[0],n:e[1],ico:e[2],d:e[3],fx:e[4]||{},xid:x.x||[],q:x.q||{},k,t:ti+1,s,cost:rsCostBase(i),h:rsHoursOf(i)};RS_BY[e[0]]=RS[i];})));
  for(const r of RS)r.x=r.xid.map(id=>RS_BY[id].i);})();
/* the tables the server keeps a copy of: cross-track prerequisites, Grand Challenges, credits and readiness */
const RS_X={},RS_C={},RS_RC={},RS_READY={},RS_RMAX={};
for(const r of RS){if(r.x.length)RS_X[r.i]=r.x;if(r.q.c)RS_C[r.i]=r.q.c;if(r.fx.rc)RS_RC[r.i]=r.fx.rc;if(r.fx.ready)RS_READY[r.i]=r.fx.ready;if(r.fx.rmax)RS_RMAX[r.i]=r.fx.rmax;}
/* materials a technology needs from tier III (none in tiers I and II): its track's two materials, more each tier */
const RS_MAT={t:['goods','iron'],g:['food','timber'],w:['iron','oil']};
function rsMat(i){const r=RS[i],t=r.t;if(t<3)return {};const base=Math.round(3*Math.pow(t,1.45)*(r.s===0?1.5:1)),[a,b]=RS_MAT[RS_TRACKS[r.k].k];return {[a]:Math.round(base*0.6),[b]:Math.round(base*0.4)};}

/* the bitset of technologies researched (n.nrp.k): 45 bytes as 60 characters of base64url, as the server reads it */
const RS_B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function rsBits(s){const b=new Uint8Array(45);if(typeof s!=='string'||s.length!==60)return b;
  for(let q=0;q<15;q++){let v=0;for(let j=0;j<4;j++){const c=RS_B64.indexOf(s[q*4+j]);if(c<0)return new Uint8Array(45);v=v*64+c;}b[q*3]=(v>>16)&255;b[q*3+1]=(v>>8)&255;b[q*3+2]=v&255;}return b;}
function rsEnc(b){let s='';for(let q=0;q<15;q++){const v=(b[q*3]<<16)|(b[q*3+1]<<8)|b[q*3+2];s+=RS_B64[(v>>18)&63]+RS_B64[(v>>12)&63]+RS_B64[(v>>6)&63]+RS_B64[v&63];}return s;}
const rsHas=(b,i)=>!!(b[i>>3]&(1<<(i&7))),rsPut=(b,i)=>{b[i>>3]|=1<<(i&7);};
const RS_EMPTY=rsEnc(new Uint8Array(45));
function rsDone(b){const d=RS_TRACKS.map(()=>new Array(RS_TIERS+1).fill(0));for(let i=0;i<RS_N;i++)if(rsHas(b,i))d[rsTrackOf(i)][rsTierOf(i)]++;return d;}
function rsTopTier(d,k){let t=0;while(t<RS_TIERS&&d[k][t+1]>=RS_PER)t++;return t;}
function rsCount(b){let c=0;for(let i=0;i<RS_N;i++)if(rsHas(b,i))c++;return c;}
/* the gates of tier t of track k beyond its own tier before (as functions/research-rules.js rsGates) */
function rsGates(k,t){
  if(t>=9&&t<=10)return [{o:1,at:4}];if(t>=11&&t<=12)return [{o:2,at:6}];
  const all={13:8,14:10,15:12,16:14,18:16,20:18,22:20,24:22}[t];if(all)return [{o:2,at:all}];
  if(t===17)return [{lab:4}];return [];
}
function rsGateMet(g,d,k,lab){if(g.lab)return (lab|0)>=g.lab;let c=0;for(let j=0;j<3;j++)if(j!==k&&rsTopTier(d,j)>=g.at)c++;return c>=g.o;}
function rsGateWords(g,k){
  if(g.lab)return `Complete ${RS_INST[g.lab][0]}`;
  const o=RS_TRACKS.filter((_,j)=>j!==k).map(T=>T.n);
  return g.o===1?`Complete Tier ${roman(g.at)} in ${o[0]} or ${o[1]}`:`Complete Tier ${roman(g.at)} in ${o[0]} and ${o[1]}`;
}
function rsPre(i){const k=rsTrackOf(i),t=rsTierOf(i),s=rsSlotOf(i),o=[];if(t>1)for(let j=0;j<RS_PER;j++)o.push(rsIdx(k,t-1,j));if(s===0)for(let j=1;j<RS_PER;j++)o.push(rsIdx(k,t,j));return o.concat(RS_X[i]||[]);}
function rsLevelMax(b){
  const d=rsDone(b),top=[0,1,2].map(k=>rsTopTier(d,k)).sort((x,y)=>y-x),lo=top[2];let l=0;
  if(top[0]>=4)l=1;if(top[0]>=8&&top[1]>=4)l=2;if(top[0]>=12&&top[1]>=8&&top[2]>=8)l=3;
  for(const [lv,at] of [[4,16],[5,18],[6,20],[7,22],[8,24]])if(lo>=at)l=lv;return l;
}
function rsTechRc(b){let s=0;for(const [i,v] of Object.entries(RS_RC))if(rsHas(b,+i))s+=v;return s;}

/* what the technologies do, summed and capped (RS_FX_CAP: the catalogue's own totals, so every one counts) */
const RS_FX_KEYS=['food','timber','iron','oil','goods','use','flow','slots','prosper','growth','build','cost','army','def','ready','rmax','loss','wup','spy','cspy','rc','mdt','dig','space','fx','cf'];
const RS_FX_CAP={food:0.125,timber:0.055,iron:0.07,oil:0.055,goods:0.165,use:0.08,flow:0.22,slots:3,prosper:0.14,growth:0.085,build:0.115,cost:0.09,army:0.07,def:0.155,ready:0.18,rmax:1,loss:0.2,wup:0.165,spy:2,cspy:15,rc:20,mdt:0.14,dig:2,space:0.2,fx:6,cf:0.3};
const RS_BX_CAP=0.5;
const RS_FX0=Object.freeze(Object.assign(Object.fromEntries(RS_FX_KEYS.map(k=>[k,0])),{bx:Object.freeze({}),n:0}));
const rsFxMemo=new Map();
function rsFxBits(k){
  if(typeof k!=='string'||k.length!==60||k===RS_EMPTY)return RS_FX0;
  let v=rsFxMemo.get(k);if(v)return v;
  const b=rsBits(k),o=Object.fromEntries(RS_FX_KEYS.map(x=>[x,0])),bx={};let c=0;
  for(let i=0;i<RS_N;i++){if(!rsHas(b,i))continue;c++;const f=RS[i].fx;for(const x of RS_FX_KEYS)if(f[x])o[x]+=f[x];if(f.bx)for(const [bk,p] of Object.entries(f.bx))bx[bk]=(bx[bk]||0)+p;}
  for(const x of RS_FX_KEYS)o[x]=Math.round(Math.min(o[x],RS_FX_CAP[x])*1000)/1000;
  for(const bk of Object.keys(bx))bx[bk]=Math.round(Math.min(bx[bk],RS_BX_CAP)*1000)/1000;
  o.bx=bx;o.n=c;o.rcut=Math.round(Object.entries(RS_READY).reduce((s,[i,p])=>s+(rsHas(b,+i)?p:0),0)*1000)/1000;
  if(rsFxMemo.size>400)rsFxMemo.clear();rsFxMemo.set(k,v=Object.freeze(o));return v;
}
/* a nation's research effects: none for a computer nation, or one whose research the audit does not trust */
function rsFxN(n){const p=n&&!n.npc&&n.nrp;return p&&p.i>0?rsFxBits(p.k):RS_FX0;}

/* ── the record ──
   n.nrp {v:1, a: petition accepted, o: the answer, c: the laboratory's city id, nm: its name, dn: the director's name,
          dl: the director's look (Customise › Portraits' keys), st: stages built (0 to 5), sg: {material: given} to the
          stage in progress, su: its works finish (0 while it waits for materials), sh: works halved by emergency
          funding, i: inaugurated, l: the institution (0 to 8), xs/xg/xu/xh: the next expansion's stages likewise,
          k: technologies, re/rs: credits earned and spent, ra: counted to, q: studies [[i, start, end, paid, halved,
          saved]], gr: grants, ch: {challenge: {s, g, u, h, d}}, ap: pledges to an alliance project [{t, a, q}],
          lc: licences used [technology index], dc: a research committee {k: track, u: until}, rp: a science report
          running until}
   n.nrx {h: the scientific record [[t, kind, a, b]] (newest first), md: mandate initiatives {k: last time},
          lt: Letters from the Laboratory answered {id: answer}, seen: the page's last visit} */
const RS_H_MAX=500;
function rsOf(n){const p=n&&!n.npc&&n.nrp;return p&&typeof p==='object'?p:null;}
const rsOn=n=>{const p=rsOf(n);return !!(p&&p.i>0);};
function rsNum(v,lo,hi){return typeof v==='number'&&isFinite(v)?clamp(v,lo,hi):lo;}
function rsCleanP(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const o={v:1,a:rsNum(d.a,0,9e15)};if(!o.a)return null;
  if([0,1,2].includes(d.o))o.o=d.o;
  /* where it stands: a hex of this region's map (c), the region (rg), when it was placed (ft), the kind of site (o),
     the petition's suggested hex (sc), and when it was destroyed (rz) */
  if(Number.isInteger(d.c)&&d.c>=0&&d.c<MAP.N)o.c=d.c;if(Number.isInteger(d.sc)&&d.sc>=0&&d.sc<MAP.N)o.sc=d.sc;
  if(typeof d.rg==='string'&&REG_BY_ID[d.rg])o.rg=d.rg;for(const k of ['ft','rz'])if(rsNum(d[k],0,9e15))o[k]=d[k];
  for(const k of ['nm','dn'])if(typeof d[k]==='string'){const v=rsName(d[k]);if(v)o[k]=v;}
  if(d.dl&&typeof d.dl==='object')try{o.dl=ptLookNorm(d.dl);}catch(e){}
  o.st=rsNum(d.st,0,5)|0;
  for(const k of ['sg','xg']){const g=d[k];if(g&&typeof g==='object'){const v={};for(const r of RES){const x=rsNum(g[r],0,1e6);if(x>0)v[r]=Math.round(x*10)/10;}if(Object.keys(v).length)o[k]=v;}}
  /* lo: when the owner's game first saw the laboratory's hex held by another nation (the admin's statistics read it) */
  for(const k of ['su','xu','i','ra','rp','lo'])if(rsNum(d[k],0,9e15))o[k]=d[k];
  for(const k of ['sh','xh'])if(d[k])o[k]=1;
  o.l=rsNum(d.l,0,8)|0;o.xs=rsNum(d.xs,0,20)|0;
  o.k=typeof d.k==='string'&&d.k.length===60&&rsBits(d.k).some(x=>x)?d.k:RS_EMPTY;
  o.re=Math.round(rsNum(d.re,0,1e9)*100)/100;o.rs=Math.round(rsNum(d.rs,0,1e9)*100)/100;
  /* lx: land credits signed over to the laboratory in all (landEarned takes them off the land credits earned) */
  {const lx=Math.floor(rsNum(d.lx,0,1e9));if(lx>0)o.lx=lx;}
  /* lz: those signed over at the land limit's own rate (RS_RULES.lzPer; game/parts/js/2026-12-11-hex-cap.js) */
  {const lz=Math.floor(rsNum(d.lz,0,1e9));if(lz>0)o.lz=lz;}
  o.q=(Array.isArray(d.q)?d.q:[]).filter(e=>Array.isArray(e)&&Number.isInteger(e[0])&&e[0]>=0&&e[0]<RS_N&&rsNum(e[1],0,9e15)>0&&rsNum(e[2],0,9e15)>=e[1]&&rsNum(e[3],0,1e6)>=0)
    .slice(0,3).map(e=>[e[0],e[1],e[2],e[3],e[4]?1:0,e[5]?1:0]);
  if(typeof d.gr==='string'&&/^[a-z]{0,20}$/.test(d.gr))o.gr=d.gr;
  if(d.ch&&typeof d.ch==='object'){const c={};for(const id of Object.keys(RS_CH))if(d.ch[id]&&typeof d.ch[id]==='object'){const e=d.ch[id],v={s:rsNum(e.s,0,RS_CH[id].st.length)|0};
    if(e.g&&typeof e.g==='object'){const g={};for(const r of RES){const x=rsNum(e.g[r],0,1e7);if(x>0)g[r]=Math.round(x*10)/10;}if(Object.keys(g).length)v.g=g;}
    if(rsNum(e.u,0,9e15))v.u=e.u;if(e.h)v.h=1;if(rsNum(e.d,0,9e15))v.d=e.d;c[id]=v;}if(Object.keys(c).length)o.ch=c;}
  o.ap=(Array.isArray(d.ap)?d.ap:[]).filter(e=>e&&rsNum(e.t,0,9e15)>0&&typeof e.a==='string'&&e.a.length<=128&&rsNum(e.q,0,1000)>0).slice(-20).map(e=>({t:e.t,a:e.a,q:e.q}));
  if(Array.isArray(d.lc))o.lc=[...new Set(d.lc.filter(i=>Number.isInteger(i)&&i>=0&&i<RS_N))].slice(-60);
  if(d.dc&&typeof d.dc==='object'&&['t','g','w'].includes(d.dc.k)&&rsNum(d.dc.u,0,9e15))o.dc={k:d.dc.k,u:d.dc.u};
  return o;
}
function rsCleanX(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;const o={};
  o.h=(Array.isArray(d.h)?d.h:[]).filter(e=>Array.isArray(e)&&rsNum(e[0],0,9e15)>0&&typeof e[1]==='string'&&e[1].length<=4).slice(0,RS_H_MAX).map(e=>[e[0],e[1],typeof e[2]==='number'||typeof e[2]==='string'?e[2]:0,typeof e[3]==='string'?e[3].slice(0,80):(typeof e[3]==='number'?e[3]:0)]);
  if(d.md&&typeof d.md==='object'){const m={};for(const k of Object.keys(d.md).slice(0,20))if(/^[a-z]{1,12}$/.test(k)&&rsNum(d.md[k],0,9e15))m[k]=d.md[k];o.md=m;}
  if(d.lt&&typeof d.lt==='object'){const m={};for(const k of Object.keys(d.lt).slice(0,40))if(/^rsl-[a-z0-9-]{1,24}$/.test(k)&&[-1,0,1,2].includes(d.lt[k]))m[k]=d.lt[k];o.lt=m;}
  if(rsNum(d.seen,0,9e15))o.seen=d.seen;
  if(Array.isArray(d.lr))o.lr=d.lr.filter(s=>typeof s==='string'&&s.length<=140).slice(-200);
  if(Number.isInteger(d.dv)&&d.dv>=0)o.dv=d.dv;if(rsNum(d.dvt,0,9e15))o.dvt=d.dvt;
  return o;
}
function rsName(s){return typeof s==='string'?s.replace(/'/g,'’').replace(/[^\p{L}\p{M}\p{N} ’.,&()-]/gu,'').replace(/\s+/g,' ').trim().slice(0,48):'';}
NORM_HOOKS.push((n,d)=>{const p=rsCleanP(d&&d.nrp);if(p)n.nrp=p;const x=rsCleanX(d&&d.nrx);if(x)n.nrx=x;});
/* the scientific record: kinds d (discovery), s (study begun), b (a laboratory stage), x (an expansion stage), i (an
   institution opened), c/cs (a Grand Challenge done, a stage of one), a (an award), l (a letter), g (a grant), m (a
   mandate initiative), p (an alliance project), lc (a licence) */
function rsLog(n,k,a,b,now){n.nrx=rsCleanX(n.nrx)||{h:[]};n.nrx.h=[[now||Date.now(),k,a==null?0:a,b==null?0:b],...(n.nrx.h||[])].slice(0,RS_H_MAX);}

/* ── Research Credits ── */
/* the time the research is counted to: this device's clock, never ahead of the server's as last heard (RSV.skew) */
const RSV={skew:0,pend:null,sent:-1,kept:null,toast:''};
const rsNow=()=>Date.now()-Math.max(0,RSV.skew);
/* international cooperation's share more (at most RS_RULES.intlMax) and the nation's own (domMax), each with its parts */
function rsIntl(n,now){
  /* the player's own record, or a copy of it in a commit (islMine), is this player's; another's is found by its record */
  const parts=[],id=n===S.nation||islMine(n)?myId():alIdOf(n);if(!id||n.npc)return {v:0,parts};
  try{
    for(const A of alliancesOf(id)){if(!A||!A.srv||!A.members.includes(id))continue;const D=A.doc||{},pj=k=>AL_RULES.tyPj[k]&&AL_RULES.tyPj[k]!==D.ty?0:clamp(num0((D.pj||{})[k]),0,3);
      if(D.ty==='research'){parts.push([`${A.name}, a research accord`,0.05]);if(pj('academy'))parts.push([`its Alliance Academy (level ${pj('academy')})`,0.05*pj('academy')]);
        if(D.sd&&now<D.sd.end)parts.push(['its joint study under way',0.05]);}
      const P=rsProjOf(D,now);if(P&&P.done&&P.end>now&&P.c&&P.c[id])parts.push([`${A.name}’s completed research project`,0.05]);}
  }catch(e){}
  try{const k=tyResearchN(id);if(k)parts.push([`${k} research ${k===1?'treaty':'treaties'} in force`,0.03*Math.min(3,k)]);}catch(e){}
  if(pol(n).researchFund)parts.push(['the Assembly’s research fund',0.05]);
  try{const b=id===myId()?asmBoonRs(id):0;if(b)parts.push(['the Assembly’s rulebook',b]);}catch(e){}
  const v=Math.min(RS_RULES.intlMax,parts.reduce((s,p)=>s+p[1],0));return {v:Math.round(v*1000)/1000,parts};
}
function rsDom(n,now){const p=rsOf(n),parts=[];if(p&&p.rp>now)parts.push(['the national science report',0.1]);const v=Math.min(RS_RULES.domMax,parts.reduce((s,x)=>s+x[1],0));return {v,parts};}
/* RC a day, and how it is made up: 10, Science & Technology / 5, the institution, the technologies, the research
   buildings, then cooperation (none at all while the laboratory is not at work: see its site, below), and of all that
   the share RS_RULES.rk, the rest going on the laboratory's running costs. rsRateV: the day's credits from the base
   and the boosts' share (m); every wrapper below works them out through it */
const rsRateV=(base,m)=>Math.max(0,Math.round(base*(1+m)*RS_RULES.rk*100)/100);
function rsRateParts(n,now){
  now=now||Date.now();const p=rsOf(n);if(!p||!p.i)return {v:0,parts:[],base:0};
  const sci=clamp(num0((n.s||{}).sci),0,100),l=p.l|0,b=rsBits(p.k),tr=rsTechRc(b),bld=rsBldRc(n);
  const parts=[['A national research programme',10],[`Science & Technology (${Math.round(sci)})`,Math.floor(sci/5)]];
  if(RS_RULES.inst[l])parts.push([rsInstName(n,l),RS_RULES.inst[l]]);
  if(tr)parts.push(['Technologies',tr]);if(bld)parts.push(['Research buildings',bld]);
  const base=parts.reduce((s,x)=>s+x[1],0),I=rsIntl(n,now),Dm=rsDom(n,now);
  return {v:rsRateV(base,I.v+Dm.v),base,parts,intl:I,dom:Dm,rk:RS_RULES.rk};
}
const rsRate=(n,now)=>rsRateParts(n,now).v;
/* the balance now, without changing the record */
function rsBal(n,now){const p=rsOf(n);if(!p||!p.i)return 0;const t=Math.max(p.ra||p.i,Math.min(now||rsNow(),rsNow()));return Math.max(0,p.re-p.rs+rsRate(n,t)*Math.max(0,regNow(t)-regNow(p.ra||p.i))/DAY);}
/* counted into the record: earned up to now (idempotent: counting twice adds nothing the second time) */
function rsAccrue(n,now){
  const p=rsOf(n);if(!p||!p.i)return 0;const t=Math.min(now||rsNow(),rsNow()),from=p.ra||p.i;if(!(t>from))return 0;
  const add=rsRate(n,t)*(regNow(t)-regNow(from))/DAY;p.re=Math.round((p.re+add)*100)/100;p.ra=t;return add;
}
/* ── the land office: land credits for Research Credits ── */
/* The land office signs land credits over to the laboratory, RS_RULES.lcPer of them for one Research Credit. Land
   already claimed stays where it is: only credits still to be spent are given up, and the running total (p.lx) comes
   off the land credits earned (landEarned). Gains paused in Settings, Land hold the stored credits back, as they hold
   back the map. The server allows the Research Credits a save buys this way and holds the total to what a nation of
   that size could ever have earned (functions/research-rules.js, rsLandMax). A nation that can claim no more land
   (HEX_MAX) gets the limit's own rate, RS_RULES.lzPer, counted apart in p.lz (rsCapRate, rsLandPer). */
const rsLandMost=n=>Math.floor(landCredits(n)/rsLandPer(n));
function rsLand(k){
  const n0=S.nation;if(!n0||OBS||PV||!rsOn(n0))return;
  if(!rsActive(n0)){toast(rsIdleWhy(n0)||'The laboratory is not at work.');return;}
  const cap=rsCapRate(n0),per=cap?RS_RULES.lzPer:RS_RULES.lcPer,cr=landCredits(n0);k=Math.floor(Math.min(num0(k),Math.floor(cr/per)));
  if(k<1){toast(lcPaused(n0)?`Land credit gains are paused, so the ${fmt0(lcStored(n0))} stored cannot be signed over.`:`The land office needs ${per} land credits for one Research Credit, and ${n0.name} has ${fmt0(cr)}.`);return;}
  const cost=k*per,now=rsNow(),n=clone(n0),p=n.nrp;
  rsAccrue(n,now);if(cap)p.lz=rsLandGivenCap(n0)+cost;else p.lx=rsLandGiven(n0)+cost;p.re=Math.round((p.re+k)*100)/100;
  rsLog(n,'lx',cost,k,now);commit(n);
  toast(`${fmt0(cost)} land credits signed over to the laboratory: ${fmt0(k)} Research ${k===1?'Credit':'Credits'}.`);render();
}

/* ── the laboratory: five stages, then eight institutions ── */
const RS_LAB=[
  ['Site preparation','Surveyors stake out the site, the old warehouse comes down, and the neighbours are promised it will be quiet. It will not be.',{timber:30,food:20},3],
  ['Foundations and infrastructure','Foundations, drains, a power line and a road wide enough for a lorry full of glassware.',{timber:50,iron:25,goods:15},6],
  ['Research facilities','Laboratories, a library, a workshop, and a corridor long enough for a proper argument.',{timber:40,iron:40,goods:40},9],
  ['Scientific equipment and recruitment','Microscopes, balances, a furnace, and forty scientists lured from the universities with the promise of a car park.',{iron:30,goods:60,oil:15,food:30},12],
  ['Inauguration','A ribbon, a brass band, a speech that runs long, and the first experiment, which works.',{food:80,goods:40},6]];
/* the institutions: [name for a republic, what it adds, stages [name, materials, hours]]. Level 4, the Grand Academy,
   is also the Grand Challenge of tier XVI. Names follow the type of state (rsInstName) */
const RS_INST_STAGE=[['The wing',{timber:3,iron:2,goods:2}],['Laboratories and workshops',{iron:3,goods:3,oil:1}],['Instruments and archives',{goods:4,iron:2,food:1}],['Halls and lecture theatres',{timber:3,goods:3,food:2}],['Fellows and their families',{food:4,goods:3}],['The great hall',{timber:3,iron:3,goods:3}],['Observatories and test beds',{iron:4,oil:2,goods:2}],['The opening',{food:4,goods:4,oil:1}]];
const RS_INST=[
  ['the National Research Laboratory',0,0,0],
  ['the National Research Institute',10,3,20],['the National Academy of Sciences',20,3,34],['the Advanced Research Complex',35,4,56],
  ['the Grand Academy',50,6,90],['the International Research Institute',75,5,120],['the National Innovation Directorate',110,5,160],
  ['the National Society of Sciences',155,6,210],['the Eternal Academy',230,8,280]];
const RS_ADJ={rep:'National',crn:'Royal',imp:'Imperial',sul:'Sublime',the:'Pontifical',peo:'People’s',col:'Dominion',bor:'Borough'};
function rsInstName(n,l){
  const f=fdFam(n),A=RS_ADJ[f]||'National';l=l|0;
  if(l===0){const p=rsOf(n);return p&&p.nm?p.nm:`the ${A} Research Laboratory`;}
  if(l===1)return `the ${A} Research Institute`;
  if(l===2)return f==='sul'?'the House of Wisdom':`the ${A} Academy of Sciences`;
  if(l===3)return 'the Advanced Research Complex';if(l===4)return 'the Grand Academy';if(l===5)return 'the International Research Institute';
  if(l===6)return `the ${A==='Sublime'?'Grand':A} Innovation Directorate`;
  if(l===7)return `the ${f==='crn'?'Royal':A==='Sublime'?'Grand':A} Society of Sciences`;
  return 'the Eternal Academy';
}
/* stage j (0-based) of expansion to level l: [name, materials, hours] */
function rsInstStage(l,j){const [,,N,f]=RS_INST[l],S0=RS_INST_STAGE[(j+l)%RS_INST_STAGE.length],m={};for(const [r,v] of Object.entries(S0[1]))m[r]=Math.round(v*f);return [j===N-1?'The opening':S0[0],m,Math.round(8+l*3+j*2)];}
/* the stages of the laboratory now being built: the first five, or the next institution's */
function rsBuildState(n){
  const p=rsOf(n);if(!p||!rsPlaced(n))return null;
  if(p.st<5||!p.i){const j=Math.min(p.st,4),[nm,d,m,h]=RS_LAB[j];return {kind:'lab',j,N:5,nm,d,m,h,g:p.sg||{},u:p.su||0,half:!!p.sh};}
  const l=(p.l|0)+1;if(l>8)return null;
  const N=RS_INST[l][2],j=Math.min(p.xs|0,N-1),[nm,m,h]=rsInstStage(l,j);
  return {kind:'inst',l,j,N,nm,d:'',m,h,g:p.xg||{},u:p.xu||0,half:!!p.xh,ok:rsLevelMax(rsBits(p.k))>=l};
}
/* what a stage still needs */
function rsNeed(m,g){const o={};for(const r of RES){const v=Math.max(0,(m[r]||0)-num0(g[r]));if(v>1e-6)o[r]=Math.round(v*10)/10;}return o;}
const rsNeedNone=o=>!Object.keys(o).length;

/* ── the Grand Challenges: national projects of the later tiers ── */
const RS_CH={
  accel:{n:'The Great Accelerator',t:13,k:0,d:'A ring of magnets twenty kilometres round, where particles are driven to the speed of light and physicists to distraction.',need:{tier:[0,13],b:['factory','power']},st:5,base:{iron:400,goods:250,oil:120},h:24,fx:{goods:0.03,once:{sci:3}},sil:'ring'},
  medctr:{n:'The National Medical Research Centre',t:14,k:1,d:'Wards, laboratories and lecture halls under one roof, where the cures of the next century are tested.',need:{tier:[1,14],b:['hospital','university']},st:5,base:{goods:350,food:250,timber:150},h:24,fx:{growth:0.02,once:{health:3}},sil:'hospital'},
  infra:{n:'The National Infrastructure Programme',t:15,k:1,d:'Railways, power lines and water mains joining every city into one national network.',need:{tier:[1,15],bn:['rail',3],ct:4},st:6,base:{timber:400,iron:350,goods:200},h:24,fx:{build:0.05,flow:0.03},sil:'viaduct'},
  unicity:{n:'The National University City',t:18,k:1,d:'A whole city of colleges, hospitals and laboratories, built in ten stages for the learning of generations.',need:{tier:[1,18],b:['university','techcol']},st:10,base:{timber:500,goods:500,food:300},h:30,fx:{once:{edu:4,sci:2},mdt:0.03},sil:'quad'},
  finctr:{n:'The International Financial Centre',t:20,k:0,d:'Towers, trading floors and a clearing house where the region’s money is raised and settled.',need:{tier:[0,20],b:['cbank','market']},st:8,base:{goods:700,iron:400,oil:200},h:30,fx:{prosper:0.03,fx:2},sil:'towers'},
  heritage:{n:'The National Heritage Complex',t:22,k:1,d:'Museums, archives and workshops that keep the nation’s history, its science and its crafts alive.',need:{tier:[1,22],col:60,b:['theatre']},st:8,base:{goods:800,timber:600,food:400},h:36,fx:{once:{culture:3,tour:3},dig:1},sil:'colonnade'},
  legacy:{n:'The Legacy of a Nation',t:24,k:-1,d:'A national wonder in twenty stages, recording everything the nation has discovered, built and become.',need:{all:1,ch:['accel','medctr','infra','unicity','finctr','heritage']},st:20,base:{goods:1200,iron:800,timber:800,food:600,oil:300},h:48,fx:{once:{happy:3,culture:3,sci:3}},sil:'monument'}};
const RS_CH_KEYS=Object.keys(RS_CH);
function rsChStage(id,j){const C=RS_CH[id],k=1+j/Math.max(1,C.st-1),m={};for(const [r,v] of Object.entries(C.base))m[r]=Math.round(v*k*(j===C.st-1?1.25:1));return {m,h:Math.round(C.h*(1+j*0.15))};}
const RS_CH_STAGE_N={accel:['Tunnel survey','The ring tunnel','Magnets and cryostats','Detectors','First beam'],medctr:['The site','Wards','Laboratories','Teaching hospital','Opening'],
  infra:['Survey and planning','Trunk railways','The national grid','Water mains','Data links','Opening'],
  unicity:['Masterplan','First colleges','Library','Teaching hospital','Laboratories','Halls of residence','Sports grounds','Concert hall','Science park','Commencement'],
  finctr:['Clearing the site','The first tower','Trading floors','Clearing house','The second tower','Data halls','The plaza','Opening bell'],
  heritage:['Archives','Restoration workshops','The museum of science','The museum of history','Galleries','Gardens','The great hall','Opening'],
  legacy:['The vision','The foundations','The archive vaults','The hall of discovery','The hall of industry','The hall of medicine','The hall of defence','The hall of learning','The gardens','The bridges','The towers','The observatory','The great library','The colonnade','The amphitheatre','The bell tower','The fountains','The gilding','The illumination','The dedication']};
function rsChDone(n,id){const p=rsOf(n);return !!(p&&p.ch&&p.ch[id]&&p.ch[id].d);}
function rsChSet(n){const s=new Set();const p=rsOf(n);if(p&&p.ch)for(const id of RS_CH_KEYS)if(p.ch[id]&&p.ch[id].d)s.add(id);if(p&&(p.l|0)>=4)s.add('acad');return s;}
/* why a Grand Challenge cannot begin: words, empty when it can */
function rsChWhy(n,id,now){
  const C=RS_CH[id],p=rsOf(n),out=[];if(!p)return ['Found the laboratory first.'];
  const b=rsBits(p.k),d=rsDone(b),N=C.need;
  if(N.tier&&rsTopTier(d,N.tier[0])<N.tier[1])out.push(`Complete Tier ${roman(N.tier[1])} in ${RS_TRACKS[N.tier[0]].n}`);
  if(N.all&&rsCount(b)<RS_N)out.push(`Research all ${RS_N} technologies (${rsCount(b)} so far)`);
  for(const k of N.b||[])if(!nationBuilt(n,k,now))out.push(`Build a ${BUILDINGS[k]?BUILDINGS[k].n:k}`);
  if(N.bn){const c=cityList(n).filter(ct=>(ct.b||[]).some(x=>x.k===N.bn[0]&&x.d<=now)).length;if(c<N.bn[1])out.push(`A ${BUILDINGS[N.bn[0]].n} in ${N.bn[1]} cities (${c} so far)`);}
  if(N.ct&&cityList(n).length<N.ct)out.push(`${N.ct} cities`);
  if(N.col){const c=Object.keys(n.coll||{}).length;if(c<N.col)out.push(`${N.col} museum pieces (${c} so far)`);}
  for(const c of N.ch||[])if(!rsChDone(n,c))out.push(`Complete ${RS_CH[c].n}`);
  return out;
}

/* ── what a technology needs, and what it costs ── */
/* the gameplay requirements of technology i beyond the catalogue's order: unmet ones in words */
function rsReqWhy(n,i,now){
  const r=RS[i],q=r.q||{},out=[];now=now||Date.now();
  for(const k of q.b||[])if(!nationBuilt(n,k,now))out.push(`Needs a ${BUILDINGS[k]?BUILDINGS[k].n:k}`);
  if(q.ct&&cityList(n).length<q.ct)out.push(`Needs ${q.ct} cities (you have ${cityList(n).length})`);
  if(q.c&&!rsChSet(n).has(q.c))out.push(`Needs ${RS_CH[q.c]?RS_CH[q.c].n:'a Grand Challenge'} completed`);
  return out;
}
/* why technology i cannot be researched now (prerequisites, gates, a study already running, requirements), or [] */
function rsWhy(n,i,now){
  const p=rsOf(n);if(!p||!p.i)return ['The laboratory is not open yet.'];
  const b=rsBits(p.k);if(rsHas(b,i))return [];
  const r=RS[i],out=[],d=rsDone(b);
  if(r.t>1&&d[r.k][r.t-1]<RS_PER)out.push(`Complete Tier ${roman(r.t-1)} of ${RS_TRACKS[r.k].n} (${d[r.k][r.t-1]} of 5)`);
  for(const g of rsGates(r.k,r.t))if(!rsGateMet(g,d,r.k,p.l))out.push(rsGateWords(g,r.k));
  if(r.s===0){const miss=[1,2,3,4].map(s=>rsIdx(r.k,r.t,s)).filter(j=>!rsHas(b,j));if(miss.length)out.push(`Research ${list(miss.map(j=>RS[j].n))} first`);}
  for(const x of r.x)if(!rsHas(b,x))out.push(`Needs ${RS[x].n} (${RS_TRACKS[RS[x].k].n}, Tier ${roman(RS[x].t)})`);
  out.push(...rsReqWhy(n,i,now));
  if(r.h>0&&(p.q||[]).some(e=>rsTrackOf(e[0])===r.k))out.push(`A ${RS_TRACKS[r.k].n} study is already under way`);
  if((p.q||[]).some(e=>e[0]===i))out.push('Its study is under way');
  return out;
}
/* discounts on technology i: {v (0 to RS_RULES.discMax), parts [[label, share]]} */
const AL_STUDY_RS={agri:{g:0.1},eng:{t:0.1},war:{w:0.1},logi:{t:0.05,g:0.05},crypt:{w:0.05,intel:0.1}};
const rsIsIntel=r=>!!(r.fx.spy||r.fx.cspy),rsIsFin=r=>!!(r.fx.fx||r.fx.cf||(r.fx.bx&&(r.fx.bx.cbank||r.fx.bx.exchange))),rsIsAgri=r=>!!r.fx.food,
  rsIsSoc=r=>!!(r.fx.once&&(r.fx.once.happy||r.fx.once.culture||r.fx.once.edu)),rsIsMilEng=r=>!!(r.fx.bx&&(r.fx.bx.fortress||r.fx.bx.barracks||r.fx.bx.armoury)),
  rsIsNaval=r=>!!(r.fx.bx&&(r.fx.bx.dockyard||r.fx.bx.harbour))||r.ico==='ship'||r.ico==='anchor',rsIsDef=r=>!!r.fx.def,rsIsSpace=r=>!!(r.fx.space||(r.fx.bx&&r.fx.bx.observ));
function rsDisc(n,i,now){
  now=now||Date.now();const r=RS[i],tk=RS_TRACKS[r.k].k,parts=[],id=n===S.nation||islMine(n)?myId():alIdOf(n),add=(l,v)=>{if(v>0)parts.push([l,Math.round(v*1000)/1000]);};
  try{for(const A of alliancesOf(id)){
    if(!A||!A.srv||!A.members.includes(id))continue;const D=A.doc||{},ty=D.ty,pj=k=>AL_RULES.tyPj[k]&&AL_RULES.tyPj[k]!==ty?0:clamp(num0((D.pj||{})[k]),0,3);
    if(ty==='research'||RS_TRACKS[r.k].al===ty)add(`${A.name} (${AL_TYPES[ty]?AL_TYPES[ty].n:ty})`,0.05);
    if(ty==='trade'){add('the Common Market',tk==='t'?0.02*pj('market'):0);add('the Bloc Exchange',rsIsFin(r)?0.05*pj('exchange'):0);add('the Shared Granary',rsIsAgri(r)?0.03*pj('granary'):0);}
    if(ty==='culture'){add('the Grand Theatre',rsIsSoc(r)?0.03*pj('theatre'):0);add('Embassy Row',pj('embassy')?0.02:0);}
    if(ty==='def'){add('the Arsenal of the Alliance',rsIsMilEng(r)?0.03*pj('arsenal'):0);add('the Joint Fleet',rsIsNaval(r)?0.05*pj('fleet'):0);add('the Beacon Towers',rsIsDef(r)?0.03*pj('beacon'):0);}
    if(ty==='research'){add('the Cipher Office',rsIsIntel(r)&&pj('cipher')?0.1:0);add('the Joint Observatory',rsIsSpace(r)?0.05*pj('observatory'):0);
      if(D.sd&&now<D.sd.end){const S0=AL_STUDY_RS[D.sd.k]||{};add(`the joint study of ${(AL_STUDY_UI[D.sd.k]||[D.sd.k])[0]}`,(S0[tk]||0)+(S0.intel&&rsIsIntel(r)?S0.intel:0));}}
    const P=rsProjOf(D,now);if(P&&P.done&&P.end>now&&P.c&&P.c[id]&&(P.tr==='*'||P.tr===tk))add(`${A.name}’s ${P.n}`,P.disc);
  }}catch(e){}
  try{const L=rsLicFor(id,i,now);if(L)add(`a licence from ${L.nm}`,0.2);}catch(e){}
  const p=rsOf(n);if(p&&p.dc&&p.dc.k===tk&&p.dc.u>now)add('your research committee',0.05);
  const v=Math.min(RS_RULES.discMax,parts.reduce((s,x)=>s+x[1],0));return {v:Math.round(v*1000)/1000,parts};
}
const rsPrice=(n,i,now)=>Math.max(1,Math.round(RS[i].cost*(1-rsDisc(n,i,now).v)));

/* ── researching ── */
/* the effects of a technology done once, when it is researched (Census figures) */
function rsOnce(n,i){const o=RS[i].fx.once;if(o)try{applyEffects(n,o);}catch(e){}}
function rsResearch(i){
  const n0=S.nation;if(!n0||OBS||PV||!rsOn(n0)||!RS[i])return;
  const now=rsNow(),why=rsWhy(n0,i,now);if(why.length){toast(why[0]+'.');return;}
  const n=clone(n0),p=n.nrp;rsAccrue(n,now);
  const price=rsPrice(n,i,now),bal=p.re-p.rs;if(bal+1e-6<price){toast(`${RS[i].n} costs ${price} RC; you have ${Math.floor(bal)}.`);return;}
  const mat=rsMat(i);if(Object.keys(mat).length){const st=stockNow(n0,Date.now()),miss=lacking(mat,st);if(miss.length){toast(`${RS[i].n} also needs ${list(miss)} more.`);return;}
    for(const r of RES)if(mat[r])st[r]-=mat[r];n.stock=roundStock(st);n.stockAt=Date.now();n._stockSet=true;}
  p.rs=Math.round((p.rs+price)*100)/100;
  const r=RS[i];
  if(r.h>0){const ms=rsStudyMs(n,i,now);p.q=(p.q||[]).concat([[i,now,now+ms,price,0,S.mode!=='world'||!S.db?1:0]]);rsLog(n,'s',i,price,now);
    commit(n);toast(`Your scientists have begun the study of ${r.n}. It will take ${fmtDur(ms)}.`);}
  else{const b=rsBits(p.k);rsPut(b,i);p.k=rsEnc(b);rsOnce(n,i);rsLog(n,'d',i,price,now);commit(n);RSV.toast=`Discovery: ${r.n}. ${rsFxLine(r)}`;toast(RSV.toast);}
  if(r.fx.ready||r.fx.rmax)try{saveSoon();}catch(e){}
  render();
}
/* studies finished by now, whose start has been saved (the server holds a later tier to a study it has seen), become
   technologies at the next commit */
function rsFinish(n,now){
  const p=rsOf(n);if(!p||!Array.isArray(p.q)||!p.q.length)return [];
  const out=[],b=rsBits(p.k),keep=[];
  for(const e of p.q){if(e[2]<=now&&e[5]){rsPut(b,e[0]);rsOnce(n,e[0]);rsLog(n,'d',e[0],e[3],e[2]);out.push(e[0]);}else keep.push(e);}
  if(out.length){p.k=rsEnc(b);p.q=keep;}
  return out;
}
/* the stage works and inaugurations whose time has come */
function rsWorks(n,now){
  const p=rsOf(n);if(!p||!rsPlaced(n)||!rsLabHeld(n))return [];const out=[];
  if(p.st<5&&p.su&&p.su<=now){const j=p.st;p.st++;delete p.su;delete p.sh;delete p.sg;rsLog(n,'b',j,0,now);
    if(p.st>=5&&!p.i){p.i=now;p.ra=now;p.gr=(p.gr||'')+(String(p.gr||'').includes('f')?'':'f');p.re=Math.round((p.re+RS_RULES.grants.f)*100)/100;rsLog(n,'g','f',RS_RULES.grants.f,now);
      n.log=n.log||[];n.log.unshift({t:now,k:'rsi',a:p.nm||'',b:p.nm||'',fx:''});n.log=n.log.slice(0,60);
      out.push({m:`${cap1(rsInstName(n,0))} is open. The Founding Research Grant of ${RS_RULES.grants.f} Research Credits is yours: enough for your first three discoveries.`,go:{v:'research',l:'Open Research'}});}
    else out.push(`${RS_LAB[j][0]} is finished. Next: ${RS_LAB[p.st][0].toLowerCase()}.`);}
  if(p.i&&p.st>=5&&p.xu&&p.xu<=now){const l=(p.l|0)+1,N=RS_INST[l]?RS_INST[l][2]:0;
    if(N){rsAccrue(n,now);p.xs=(p.xs|0)+1;delete p.xu;delete p.xh;delete p.xg;rsLog(n,'x',l,p.xs,now);
      if(p.xs>=N){p.l=l;p.xs=0;rsLog(n,'i',l,0,now);n.log=n.log||[];n.log.unshift({t:now,k:'rsx',a:String(l),b:rsInstName(n,l),fx:''});n.log=n.log.slice(0,60);
        out.push({m:`${cap1(rsInstName(n,l))} opens its doors. Research Credits now come at ${fmtAmt(rsRate(n,now))} a day.`,go:{v:'research',l:'Open Research'}});}
      else out.push(`A stage of ${rsInstName(n,l)} is finished (${p.xs} of ${N}).`);}}
  for(const id of RS_CH_KEYS){const c=p.ch&&p.ch[id];if(!c||c.d||!c.u||c.u>now)continue;const C=RS_CH[id];c.s++;delete c.u;delete c.h;delete c.g;rsLog(n,'cs',id,c.s,now);
    if(c.s>=C.st){c.d=now;rsLog(n,'c',id,0,now);if(C.fx.once)try{applyEffects(n,C.fx.once);}catch(e){}n.log=n.log||[];n.log.unshift({t:now,k:'rsc',a:id,b:C.n,fx:''});n.log=n.log.slice(0,60);
      out.push({m:`${C.n} is complete: one of the great works of ${n.name}.`,go:{v:'research',l:'Open Research'}});}
    else out.push(`${C.n}: stage ${c.s} of ${C.st} is finished.`);}
  return out;
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!rsOf(n))return [];now=now||Date.now();const t=Math.min(now,rsNow()),out=[];
  try{rsAccrue(n,t);}catch(e){}
  try{for(const i of rsFinish(n,t))out.push({m:`Discovery: ${RS[i].n}. ${rsFxLine(RS[i])}`,go:{v:'research',l:'Open Research'}});}catch(e){console.warn('research',e);}
  try{out.push(...rsWorks(n,t));}catch(e){console.warn('research',e);}
  return out;
});
/* the save carrying a study's start: marked, so its end can make the technology; and what the server kept of the research */
writeRemote=(f=>async function(){RSV.sent=commitNo;RSV.sentAt=Date.now();return f.apply(this,arguments);})(writeRemote);
window.addEventListener('edictum:saved',e=>{
  const det=e&&e.detail&&typeof e.detail==='object'?e.detail:null,k=det&&det.rs&&typeof det.rs==='object'?det.rs:null,n0=S.nation;
  if(k&&typeof k.now==='number'&&isFinite(k.now))RSV.skew=clamp(Date.now()-k.now,-36e5,36e5);
  if(!n0||!rsOf(n0))return;
  const p0=n0.nrp,at=RSV.sentAt||0;let n=null;
  if((p0.q||[]).some(q=>!q[5]&&q[1]<=at)){n=clone(n0);for(const q of n.nrp.q)if(!q[5]&&q[1]<=at)q[5]=1;}
  if(k&&k.ok===false&&typeof k.k==='string'){
    n=n||clone(n0);const p=n.nrp,had=rsBits(p.k),kept=rsBits(k.k);const lost=[];for(let i=0;i<RS_N;i++)if(rsHas(had,i)&&!rsHas(kept,i))lost.push(i);
    p.k=k.k;if(typeof k.re==='number')p.re=k.re;if(typeof k.rs==='number')p.rs=k.rs;if(typeof k.l==='number')p.l=k.l;
    /* land credits the server would not take: signed over again, so the land office has them back */
    if(typeof k.lx==='number'&&k.lx>=0){if(k.lx>0)p.lx=Math.floor(k.lx);else delete p.lx;}
    if(typeof k.lz==='number'&&k.lz>=0){if(k.lz>0)p.lz=Math.floor(k.lz);else delete p.lz;}
    p.q=(p.q||[]).filter(q=>!rsHas(kept,q[0]));
    RSV.kept=lost;setTimeout(()=>toast(lost.length?`The Ministry of Science’s auditors could not confirm ${list(lost.map(i=>RS[i].n))} by the server’s clock: it is not researched yet, and its credits are back.`:'The Ministry of Science’s auditors counted your Research Credits by the server’s clock, and corrected them.'),0);
  }
  if(n)commit(n);
});

/* ── mandate: scientific initiatives (spent on a copy and committed at once, like every mandate; each has a wait) ── */
const RS_MD={rsFund:[3,'Emergency funding','Halve the time a study has left.',0],rsSpeed:[3,'Accelerate construction','Halve the time the laboratory’s works, or a Grand Challenge’s, have left.',0],
  rsReport:[2,'Commission a scientific report','Research Credits +10% for three days.',7*DAY],rsCommittee:[3,'Establish a research committee','Research in one track 5% cheaper for a week.',14*DAY],
  rsInnov:[2,'Support national innovation','Science & Technology +1.',7*DAY]};
/* kept out of the Government page's list of decrees (Object.keys(MD_COST)), as the space agency's are; mdCard lists them below */
for(const [k,v] of Object.entries(RS_MD))Object.defineProperty(MD_COST,k,{value:v[0],enumerable:false,writable:true,configurable:true});
mdCard=(f=>function(n,now){
  const h=f.apply(this,arguments);if(!rsOf(n))return h;
  const rows=Object.entries(RS_MD).map(([k,[c,nm]])=>`<li><span>${esc(nm)}</span><button type="button" class="linkish small" data-act="go" data-v="research">Research</button><b>${mdCost(n,k)}</b></li>`).join('');
  return h.replace(/(<ul class="gv-md-c">[\s\S]*?<\/ul>)/,m=>`${m}<p class="hint gv-md-sp">The laboratory’s scientific initiatives spend from the same mandate:</p><ul class="gv-md-c rs-md-list">${rows}</ul>`);
})(mdCard);
function rsMdWait(n,k,now){const x=n.nrx&&n.nrx.md&&n.nrx.md[k],w=regMs(RS_MD[k][3]);return w&&x&&now-x<w?x+w-now:0;}
function rsMandate(k,arg){
  const n0=S.nation;if(!n0||OBS||PV||!RS_MD[k]||!rsOf(n0))return;const now=Date.now();
  if(!mdOk(n0,k,now)){toast(`${RS_MD[k][1]} needs ${mdCost(n0,k)} mandate; you have ${Math.floor(mdNow(n0,now))}.`);return;}
  const w=rsMdWait(n0,k,now);if(w){toast(`${RS_MD[k][1]} can be ordered again in ${fmtDur(w)}.`);return;}
  const n=clone(n0),p=n.nrp;let msg='';
  if(k==='rsFund'){const e=(p.q||[]).find(q=>q[0]===arg);if(!e||e[4]){toast('That study cannot be hurried any more.');return;}const half=Math.max(e[1]+(e[2]-e[1])/2,e[1]+regMs(RS[e[0]].h*3600e3*RS_RULES.qMin));e[2]=Math.max(Math.min(e[2],now+(e[2]-now)/2),Math.min(e[2],half));e[4]=1;msg=`Emergency funding: the study of ${RS[e[0]].n} will finish ${fmtDur(Math.max(0,e[2]-now))} from now.`;}
  else if(k==='rsSpeed'){
    if(arg==='lab'&&p.su&&!p.sh&&p.su>now){p.su=now+(p.su-now)/2;p.sh=1;msg='The builders work double shifts on the laboratory.';}
    else if(arg==='inst'&&p.xu&&!p.xh&&p.xu>now){p.xu=now+(p.xu-now)/2;p.xh=1;msg='The builders work double shifts on the expansion.';}
    else if(RS_CH[arg]&&p.ch&&p.ch[arg]&&p.ch[arg].u>now&&!p.ch[arg].h){const c=p.ch[arg];c.u=now+(c.u-now)/2;c.h=1;msg=`The builders of ${RS_CH[arg].n} work double shifts.`;}
    else{toast('There are no works to hurry, or they have been hurried already.');return;}}
  else if(k==='rsReport'){p.rp=now+regMs(3*DAY);rsAccrue(n,now);msg='A scientific report is commissioned: Research Credits +10% for three days.';}
  else if(k==='rsCommittee'){if(!['t','g','w'].includes(arg)){toast('Choose a track.');return;}p.dc={k:arg,u:now+regMs(7*DAY)};msg=`A research committee on ${RS_TRACKS.find(T=>T.k===arg).n} sits for a week: its technologies cost 5% less.`;}
  else if(k==='rsInnov'){applyEffects(n,{sci:1});msg='The government backs national innovation: Science & Technology +1.';}
  rsAccrue(n,now);mdSpend(n,k,now);n.nrx=rsCleanX(n.nrx)||{h:[]};n.nrx.md=Object.assign({},n.nrx.md,{[k]:now});rsLog(n,'m',k,arg==null?0:String(arg),now);
  commit(n);toast(msg);render();
}

/* ── the petition: "A Nation of Discovery", in each type of state's words (fdFam), after 60 enacted edicts ── */
const RS_AT=60,RS_AGAIN=5,RS_ID='rs-discovery';
const RS_DISC={
  rep:{q:'Forty-one professors, two very nearly famous chemists and the whole staff of the {CAP} Polytechnic have petitioned the Senate. {N}, they write, has the minds but not the means: give them a National Research Laboratory, with a building, a budget and a director, and they will give the republic its future. They have marked three possible sites on a map, and the Senate is asked to choose one.',
    o:['“Build it in the university quarter, beside the lecture halls,” says Dr. Ishaan Okonkwo-Reyes of the Academic Senate. “Every student who walks past is a scientist we have not hired yet.”',
       '“Put it on the coast,” says Senator Constance Marlowe-Feld of the Commerce Committee. “A pier for the survey ships, the docks next door, and every discovery a cargo away from market.”',
       '“Put it in the hills,” says General Theodora Vance-Achterberg. “Clear skies for the telescopes, a view of every road, and a long climb for anyone who comes uninvited.”']},
  crn:{q:'The Royal Society of Learned Persons, founded by a great-great-grandparent of the Crown and largely forgotten since, has presented a petition at the Palace, on vellum. The realm, it says, needs a Royal Laboratory with a building, a budget and a director answerable to the Crown. Three sites are marked on the accompanying map, each with a small crown.',
    o:['“Beside the royal university, where the Crown’s scholars already are,” says the Royal Physician, Dame Eudora Carrick. “Let the students carry the equipment, as students always have.”',
       '“On the coast, by the royal dockyards,” says the Lord Privy Seal, Sir Ambrose Haverleigh. “The Crown’s revenues come by sea, and so will the Crown’s discoveries.”',
       '“In the hills, where the old royal observatory stood,” says the Master of the Ordnance, Lord Peregrine Stalbridge. “The air is clear, and the approaches can be watched.”']},
  imp:{q:'A delegation of nine from the Imperial Academy of Engineers has crossed the throne room on its knees, each carrying a model, and the last a map with three sites marked in gold leaf. They ask the Emperor for an Imperial Laboratory, with its own palace, its own budget and a director appointed by the throne.',
    o:['“In the imperial university quarter,” says the Court Physician, Dr. Marisol Achterfeld. “The empire’s scholars should study within sight of the throne.”',
       '“On the coast, where the imperial fleet anchors,” says the Grand Treasurer, Count Valerian Osterhaus. “Trade made the empire, and trade will pay for the laboratory.”',
       '“In the hills above the capital,” says Marshal Konstantin Dravic-Ullmann. “A laboratory is a fortress of the mind. It should look like one.”']},
  sul:{q:'The scholars of the {CAP} observatory and the physicians of the old hospital have petitioned the Divan together, reminding it of the great houses of wisdom of the past, where astronomers, translators and doctors worked under one dome. They ask for such a house again, and have brought a map with three possible sites.',
    o:['“Beside the madrasas, in the scholars’ quarter,” says the Chief Physician, Hakima Leyla Farouki. “Wisdom has always lived next to the students.”',
       '“By the harbour,” says the Grand Vizier, Yusuf Demirhan-Sabri. “The ships bring books, instruments and visitors from every coast, and the customs house will help pay for it.”',
       '“On the hill where the old observatory stood,” says the commander of the guard, Selim Arslanoglu. “The stars are clearer there, and so is the view of who is coming.”']},
  the:{q:'The Holy Synod has received an unusual petition from the monastery’s astronomers, the hospital sisters and the seminary’s mathematicians, together. To study creation more closely, they write, is a form of devotion, and {N} should found a laboratory for it. Three sites are suggested, each blessed in advance.',
    o:['“Beside the seminary and the cathedral school,” says Mother Superior Benedicta Oyelaran. “Learning has always been a neighbour of the faith.”',
       '“On the shore, by the pilgrims’ harbour,” says the Treasurer of the Synod, Brother Anselm Kowalczyk. “The pilgrims will see it as they land, and some of them will bring instruments.”',
       '“On the holy hill, near the hermitage,” says the Captain of the Synod Guard, Ezekiel Martell. “Closer to heaven, and much harder to reach for the unrighteous.”']},
  peo:{q:'The Union of Scientific Workers has sent the People’s Congress a petition signed by twelve thousand of its members, in triplicate. Science, they write, belongs to the people: the nation needs a People’s Laboratory, planned, funded and directed for the common good. The Planning Commission has proposed three sites.',
    o:['“In the workers’ university district,” says the People’s Commissar for Education, Dr. Aleksei Mbeki-Volkov. “Every night-school student should be able to walk there after a shift.”',
       '“On the coast, beside the people’s port,” says the Chairman of the Planning Commission, Comrade Valentina Brodsky. “The five-year plan runs on shipping, and so will the laboratory.”',
       '“In the hills, by the people’s observatory,” says Marshal Oksana Petrenko-Laine. “The revolution’s science must be safe from the revolution’s enemies.”']},
  col:{q:'The Colonial Scientific Society has petitioned the Governor’s Council: for fifty years it has packed its samples in sawdust and shipped them abroad to be studied by others. It asks the council to found a laboratory here instead, so that the discoveries of {N} are made in {N}, and it has marked three sites on a survey map.',
    o:['“Beside the colonial college,” says the Colonial Surgeon, Dr. Hannah Okoro-Mills. “The young people of {N} should not have to sail away to become scientists.”',
       '“On the coast, by the port,” says the Collector of Customs, Mr. Rupert Ashdown-Pillai. “The colony lives by its harbour, and the samples already pass through it.”',
       '“In the hills, by the hill station,” says the Commandant of the Garrison, Major Fitzroy Bannerjee. “Cooler air, clearer skies, and a garrison within the hour.”']},
  bor:{q:'The Borough Council has received a petition from the science club, the grammar school’s chemistry master and the man who runs an observatory in his back garden. They want a Borough Laboratory, with a proper building and a director who is not the chemistry master’s brother-in-law. The petition came with a hand-drawn map showing three sites, and a plate of biscuits.',
    o:['“Next to the grammar school,” says the borough’s medical officer, Dr. Ravi Fairbrother. “The children can look in through the windows, which is how most scientists start.”',
       '“On the seafront, by the old pier,” says the chair of the Finance Committee, Councillor Doreen Pettigrew. “The tourists will pay to look in, and the pier needs the business.”',
       '“Up on the downs, by the old beacon,” says the chief constable, Margery Hollins. “Nobody will steal anything from up there. Nobody will find it.”']}};
const RS_DISC_FX=['the government has chosen the university quarter for its national research laboratory, and the students have already started a society to bring it tea',
  'the government has chosen the coast for its national research laboratory, and the harbour master has set aside a berth for a survey ship it has not yet bought',
  'the government has chosen the hills for its national research laboratory, and the astronomers have started packing their telescopes'];
ISSUES.push({id:RS_ID,c:'tech',fo:1,rsx:1,t:'A Nation of Discovery',q:'{RSQ}',o:[{t:'{RS1}',e:{sci:3,edu:1},fx:'{RSX1}',rso:0},{t:'{RS2}',e:{sci:3,econ:1},fx:'{RSX2}',rso:1},{t:'{RS3}',e:{sci:3,mil:1},fx:'{RSX3}',rso:2}]});
{const is=ISSUES[ISSUES.length-1];is.no=ISSUES.length;ISSUE_BY_ID[RS_ID]=is;is.nbx=false;}
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&n&&t.indexOf('{RS')>=0){const T=RS_DISC[fdFam(n)]||RS_DISC.rep;t=t.replace(/\{RS(Q|[123]|X[123])\}/g,(m,k)=>k==='Q'?T.q:k[0]==='X'?RS_DISC_FX[+k[1]-1]:T.o[+k-1]);}
  return f.call(this,t,n,x);})(fill);
/* due: the petition, once RS_AT edicts are enacted and no laboratory is founded; after a veto, five more first */
function rsDue(n){
  if(!n||n.npc||!(n.founded>0)||rsOf(n)||OBS)return false;
  const e=mcEdicts(n),dv=n.nrx&&Number.isInteger(n.nrx.dv)?n.nrx.dv:-1;
  return e>=RS_AT&&(dv<0||e>=dv+RS_AGAIN);
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);
  try{if(!islMine(m)||!rsDue(m)||!Array.isArray(m.inbox)||m.inbox.some(x=>x.id===RS_ID)||deskN(m.inbox)>=EDICT_KEEP)return m;
    const out=m===n?clone(m):m;const last=(out.answered||[]).reduce((s,a)=>Math.max(s,+a.t||0),0);out.inbox.push({id:RS_ID,at:Math.min(now,Math.max(out.founded,last))||now});return out;}catch(e){console.warn('research',e);return m;}
})(syncInbox);
/* the answer: the programme begins (the laboratory waits for its city, name and director on the Research page) */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[];
  if(!ent||ent.id!==RS_ID||!n||n.npc||!opt||rsOf(n))return notes;
  n.nrp={v:1,a:now,o:[0,1,2].includes(opt.rso)?opt.rso:0,st:0,l:0,xs:0,k:RS_EMPTY,re:0,rs:0,q:[],ap:[]};if(RSF.c>=0)n.nrp.sc=RSF.c;RSF.k=n.nrp.o;
  n.nrx=rsCleanX(n.nrx)||{h:[]};delete n.nrx.dv;delete n.nrx.dvt;rsLog(n,'p',n.nrp.o,0,now);
  notes.push(['National Research',`The Research Lab page is open, with the site marked: ${RS_SITES[n.nrp.o].n.toLowerCase()}${n.nrp.sc>=0?', at '+landName(n.nrp.sc):''}. Move it within your borders if you like, name the laboratory and its director, and the builders can begin.`]);
  return notes;
})(geoAfter);
/* a veto: noted with the enacted edicts so far, and the petition comes back RS_AGAIN later */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||rsOf(n))return [];
  const a=(n.answered||[]).filter(x=>x&&x.id===RS_ID&&x.o===-1).pop();if(!a)return [];
  n.nrx=rsCleanX(n.nrx)||{h:[]};if(n.nrx.dvt===a.t)return [];
  n.nrx.dv=mcEdicts(n);n.nrx.dvt=a.t;
  return [`The scientists’ petition is set aside. They will ask again after ${RS_AGAIN} more edicts.`];
});
/* a gold border and a tag on the desk and the edict, as for Mission Control's letters */
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.rsx?`<span class="edict-story rsx-tag">${is.rsl?'Letters from the Laboratory':'National Research'}</span>`:'');})(edictTopicBadge);

/* ── founding the laboratory, and building it ── */
const RS_DIR_NAMES=['Dr. Amara Lindqvist-Obi','Professor Henrik Castellanos','Dr. Mei-Lin Achebe','Professor Rosalind Varga','Dr. Tomasz Abernathy','Professor Ingrid Nakamura-Holt','Dr. Kwame Delacroix','Professor Saoirse Ferreira','Dr. Anselm Okonjo','Professor Vivienne Tarkovsky','Dr. Leopold Mbatha','Professor Annika Sorensen-Diaz'];
const rsDirDefault=n=>RS_DIR_NAMES[hash(String((n&&(n.seed||n.name))||'')+':dir')%RS_DIR_NAMES.length];
const RS_LOOK_ROWS=['s','h','e','w','d','x'];
const RSF={c:'',nm:'',dn:'',dl:null};
function rsFound(){
  const n0=S.nation,p0=rsOf(n0);if(!n0||OBS||PV||!p0||rsPlaced(n0))return;
  const T=territory(),i=T.byId[myId()],k=clamp(RSF.k|0,0,2),c=RSF.c,why=rsSiteWhy(T,i,c,k);if(why){toast(why);return;}
  const again=!!(p0.i||p0.rz),nm=rsName(RSF.nm)||p0.nm||rsInstName(n0,0).replace(/^the /,'The '),dn=rsName(RSF.dn)||p0.dn||rsDirDefault(n0);
  const n=clone(n0),p=n.nrp,now=Date.now();p.c=c;p.o=k;p.rg=REG.id;p.ft=now;delete p.sc;p.nm=cap1(nm.replace(/^the /i,''));p.dn=dn;if(RSF.dl)p.dl=ptLookNorm(RSF.dl);p.st=again?Math.min(p.st|0,1):0;
  rsLog(n,'f',c,p.nm,now);commit(n);RSU.framed='';
  toast(again?`${p.nm} will be rebuilt at ${landName(c)}, from its foundations. Your research and its institution are safe.`:`${p.nm} will stand at ${landName(c)}: ${RS_SITES[k].n.toLowerCase()}. The builders need materials for the first stage.`);render();
}
/* before the builders start, the site may still move */
function rsMove(){const n0=S.nation,p0=rsOf(n0);if(!n0||OBS||PV||!p0||!rsPlaced(n0)||p0.i||p0.st>0||Object.keys(p0.sg||{}).length||p0.su)return;
  const n=clone(n0);RSF.c=n.nrp.c;RSF.k=n.nrp.o|0;delete n.nrp.c;commit(n);RSU.framed='';render();}
function rsDirSave(){
  const n0=S.nation,p0=rsOf(n0);if(!n0||OBS||PV||!p0)return;const n=clone(n0),p=n.nrp;
  const dn=rsName(RSF.dn);if(dn)p.dn=dn;if(RSF.dl)p.dl=ptLookNorm(RSF.dl);commit(n);toast('The scientific director’s portrait has been hung in the entrance hall.');render();
}
/* the works of a stage: hours, less the nation's construction research, halved once by emergency funding */
function rsWorksMs(n,h){return regMs(Math.round(h*3600e3*(1-rsFxN(n).build)));}
/* give to the stage in progress (kind 'lab', 'inst' or a Grand Challenge), never more than it still needs; the works
   begin once nothing more is needed */
function rsGive(kind,r,amt){
  const n0=S.nation,p0=rsOf(n0);if(!n0||OBS||PV||!p0||!RES.includes(r))return;const now=Date.now();
  if(rsPlaced(n0)&&!rsLabHeld(n0)){toast(rsIdleWhy(n0));return;}
  let m,g,busy;
  if(kind==='lab'||kind==='inst'){const B=rsBuildState(n0);if(!B||B.kind!==kind){toast('Nothing is being built there just now.');return;}if(kind==='inst'&&!B.ok){toast('Your research does not allow this expansion yet.');return;}m=B.m;g=B.g;busy=B.u>0;}
  else if(RS_CH[kind]){const c=p0.ch&&p0.ch[kind];if(!c||c.d){toast('That Grand Challenge has not begun.');return;}m=rsChStage(kind,c.s).m;g=c.g||{};busy=c.u>0;}
  else return;
  if(busy){toast('The builders are at work on this stage already.');return;}
  const need=rsNeed(m,g),left=need[r]||0;if(left<=0){toast(`This stage needs no more ${resName(r)}.`);return;}
  const st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,st[r])*10)/10;if(give<0.1){toast(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0),p=n.nrp;st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const add=o=>{const v=Object.assign({},o);v[r]=Math.round((num0(v[r])+give)*10)/10;return v;};
  let done=false,h=0;
  if(kind==='lab'){p.sg=add(p.sg);done=rsNeedNone(rsNeed(m,p.sg));h=RS_LAB[Math.min(p.st,4)][3];if(done)p.su=now+rsWorksMs(n,h);}
  else if(kind==='inst'){p.xg=add(p.xg);const B=rsBuildState(n);done=rsNeedNone(rsNeed(m,p.xg));h=B.h;if(done)p.xu=now+rsWorksMs(n,h);}
  else{const c=p.ch[kind];c.g=add(c.g);done=rsNeedNone(rsNeed(m,c.g));h=rsChStage(kind,c.s).h;if(done)c.u=now+rsWorksMs(n,h);}
  commit(n);toast(done?`Everything is delivered. The works take ${fmtDur(rsWorksMs(n,h))}.`:`${n.name} sent ${fmtAmt(give)} ${resName(r)} to the builders.`);render();
}
/* begin an expansion's next stage, or a Grand Challenge */
function rsChBegin(id){
  const n0=S.nation,p0=rsOf(n0);if(!n0||OBS||PV||!p0||!p0.i||!RS_CH[id])return;if(p0.ch&&p0.ch[id]){toast('That Grand Challenge is already under way.');return;}
  if(!rsActive(n0)){toast(rsIdleWhy(n0)||'The laboratory is not at work.');return;}
  const why=rsChWhy(n0,id,Date.now());if(why.length){toast(why[0]+'.');return;}
  const n=clone(n0);n.nrp.ch=Object.assign({},n.nrp.ch,{[id]:{s:0}});rsLog(n,'cb',id,0,Date.now());commit(n);toast(`Work begins on ${RS_CH[id].n}.`);render();
}

/* ── what research does, in the rest of the game ──
   Every nation's research effects come from its own shared record (rsFxN: the technologies, then the Grand
   Challenges completed), so every player's game works out every nation's the same way, as for buildings. */
const rsChFxMemo=new Map();
rsFxN=(f=>function(n){
  const F=f(n),p=rsOf(n);if(F===RS_FX0||!p||!p.ch)return F;
  const done=RS_CH_KEYS.filter(id=>p.ch[id]&&p.ch[id].d);if(!done.length)return F;
  const key=p.k+'|'+done.join(',');let v=rsChFxMemo.get(key);if(v)return v;
  const o=Object.assign({},F,{bx:F.bx});for(const id of done)for(const [k,x] of Object.entries(RS_CH[id].fx))if(k!=='once'&&typeof x==='number')o[k]=Math.round(((o[k]||0)+x)*1000)/1000;
  if(rsChFxMemo.size>200)rsChFxMemo.clear();rsChFxMemo.set(key,v=Object.freeze(o));return v;
})(rsFxN);
/* output and materials used (economy(): after the land, the people's demand and the cities) */
function rsEcon(T,prod,dem){
  T.list.forEach((x,i)=>{if(x.npc)return;const F=rsFxN(x.n);if(F===RS_FX0)return;
    for(const r of RES){if(F[r])prod[r][i]*=1+F[r];if(F.use)dem[r][i]*=1-F.use;}
    /* a Granary at work makes the research of food reserves count on the harvest */
    if(F.bx.granary&&nbWorks(x.n,'granary'))prod.food[i]*=1+F.bx.granary*0.5;});
}
/* army, prosperity and growth through the economy's effects, as an alliance's */
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._rs){v._rs=true;try{v.T.list.forEach((x,i)=>{const e=v.eff[i];if(!e||x.npc)return;const F=rsFxN(x.n);if(F===RS_FX0)return;
  e.army*=1+F.army;e.prosper*=1+F.prosper;e.growth=clamp(e.growth*(1+F.growth),0.5,1.6);});}catch(e){}}return v;})(economy);
defenceMult=(f=>function(n,cell){const m=f.apply(this,arguments),d=rsFxN(n).def;return d?m*(1+d):m;})(defenceMult);
/* fortresses and naval dockyards that research makes stronger */
cityDefMult=(f=>function(T,bi,cell){
  let m=f.apply(this,arguments);try{const x=T.list[bi];if(!x||x.npc)return m;const F=rsFxN(x.n);if(F===RS_FX0)return m;const a=cityState(T).agg[bi];
    if(F.bx.fortress&&a.forts.some(c=>hexDist(c,cell)<=3))m*=(1+0.3*(1+F.bx.fortress))/1.3;
    if(F.bx.dockyard&&typeof milDockAt==='function'){const u=milDockAt(a,cell);if(u>=0)m*=1+milDockDef(u)*F.bx.dockyard;}}catch(e){}
  return m;})(cityDefMult);
/* readiness: a point back sooner, and one more held (the referee's functions/research-rules.js rsWar; the Drill Ground
   cuts after this, as the referee does) */
readyMs=(f=>function(n){const ms=f.apply(this,arguments),c=rsFxN(n).rcut||0;return c>0?Math.round(ms*(1-c)):ms;})(readyMs);
maxReady=(f=>function(n){return f.apply(this,arguments)+(rsFxN(n).rmax|0);})(maxReady);
/* spies: research and a Signals Station roll better */
spyParts=(f=>function(me,tg){const p=f.apply(this,arguments);try{const s=rsFxN(me).spy;if(s)p.push(['your national research',s]);}catch(e){}return p;})(spyParts);
/* covert operations against a nation whose research defends it succeed less often */
cvOdds=(f=>function(me,x,k,rv,o){
  const r=f.apply(this,arguments);try{const c=rsFxN(x&&x.n).cspy;if(c&&r&&Array.isArray(r.ps)){r.ps.push(['their national research',-c]);const K=CV_KINDS[k]||CV_KINDS.s;let p=K.base;for(const a of r.ps)p+=a[1];r.p=clamp(p,10,90);}}catch(e){}
  return r;})(cvOdds);
/* people lost to war, and what a war costs in materials */
wrPopFx=(f=>function(n){const x=f.apply(this,arguments);try{if(!x||!(x.l>0))return x;const F=rsFxN(n);let c=F.loss||0;
  if(F.bx.milhosp&&typeof milHospCut==='function'){const h=milHospCut(n);if(h>0)c+=h*F.bx.milhosp;}
  if(c>0)return Object.assign({},x,{l:Math.round(x.l*(1-Math.min(0.5,c))*1e5)/1e5});}catch(e){}return x;})(wrPopFx);
wrUpkeep=(f=>function(T,CSt,dem,L){
  const r=f.apply(this,arguments);try{if(!r||!r.war)return r;T.list.forEach((x,i)=>{if(x.npc)return;const w=rsFxN(x.n).wup;if(!w)return;
    for(const k of RES){const v=r.war[k][i];if(v>0){dem[k][i]-=v*w;r.war[k][i]=v*(1-w);}}});}catch(e){}
  return r;})(wrUpkeep);
/* trade: deals flow more for nations whose research says so (either side's), and more of them at once */
jvFlow=(f=>function(a,b,T){const m=f.apply(this,arguments);try{const A=findNation(a),B=findNation(b),fl=Math.max(rsFxN(a===myId()?S.nation:A&&A.n).flow,rsFxN(b===myId()?S.nation:B&&B.n).flow);return fl?m*(1+fl):m;}catch(e){return m;}})(jvFlow);
maxDeals=(f=>function(){return f.apply(this,arguments)+(rsFxN(S.nation).slots|0);})(maxDeals);
/* building: quicker and cheaper */
bHours=(f=>function(n,key){const h=f.apply(this,arguments),b=n?rsFxN(n).build:0;return b?Math.round(h*(1-b)*10)/10:h;})(bHours);
bCost=(f=>function(n,key){const o=f.apply(this,arguments),c=n?rsFxN(n).cost:0;if(!c)return o;const v={};for(const r of RES)if(o[r])v[r]=Math.max(1,Math.round(o[r]*(1-c)));return v;})(bCost);
/* buildings research makes work harder (bx): what they make, the prosperity, army and growth they give, and a
   Recycling Works that saves more oil */
nbCity=(f=>function(a,ct,x,yieldOf){
  f.apply(this,arguments);
  try{const F=x&&!x.npc?rsFxN(x.n):RS_FX0;if(F===RS_FX0||!F.bx)return;
    for(const key of ct.done){const k=F.bx[key];if(!k)continue;const tq=ct.tr&&ct.tr[key],B=tq?bEff(key,tq.t,tq.ln):BUILDINGS[key];if(!B||B.lead&&a.dorm&&a.dorm.includes(key))continue;
      const lm=ct.ug&&ct.ug[key]?CX_LV[ct.ug[key]]:1,om=lm*(ct.mk||1);
      if(B.res&&yieldOf)for(const r in B.res){const [m,fl]=B.res[r];a.add[r]+=(m*yieldOf(r)+fl)*om*k;}
      if(B.prosper)a.prosper+=B.prosper*lm*k;if(B.army)a.army+=B.army*lm*k;if(B.growth)a.growth+=B.growth*lm*k;if(B.xp)a.xp=(a.xp||0)+B.xp*k;}
    if(F.bx.recycle&&ct.done.includes('recycle')){const u=ct.done.filter(k=>k==='factory'||k==='power').length*0.5*F.bx.recycle;if(u>0)a.up.oil=Math.max(0,a.up.oil-u);}
  }catch(e){}
})(nbCity);
/* mandate refills faster */
mdRate=(f=>function(n){const m=f.apply(this,arguments),k=rsFxN(n).mdt;return k?m*(1+k):m;})(mdRate);
/* field digs go better */
digMod=(f=>function(n,site,d,now){return f.apply(this,arguments)+(rsFxN(n).dig|0);})(digMod);
/* space missions take less time: research, and an Observatory that research makes work harder (space stays optional:
   no technology needs it) */
mcHours=(f=>function(n,k,v){const h=f.apply(this,arguments);try{const F=rsFxN(n);let c=F.space||0;if(F.bx.observ&&nbWorks(n,'observ'))c+=0.1*F.bx.observ;if(c>0)return Math.round(h*(1-Math.min(0.4,c))*100)/100;}catch(e){}return h;})(mcHours);
/* the currency: forged notes do less harm (jobs/fx/engine.mjs researchOf must agree) */
function rsCfOf(n){const F=rsFxN(n);if(F===RS_FX0)return 0;return Math.min(0.5,(F.cf||0)+(F.bx.cbank&&nbWorks(n,'cbank')?F.bx.cbank*0.5:0));}
nbForgeryMult=(f=>function(n){const m=f.apply(this,arguments),c=rsCfOf(n);return c?Math.round(m*(1-c)*1000)/1000:m;})(nbForgeryMult);

/* ── six buildings that research unlocks ── */
const RS_BLD={techcol:'g-public-education',teachhosp:'g-advanced-medicine',datacen:'t-digital-economy',signals:'w-electronic-warfare',windfarm:'g-renewable-energy',scipark:'g-national-innovation'};
Object.assign(BUILDINGS,{
  techcol:{n:'Technical College',c:'soc',one:1,icon:'techcol',d:'Education +2 and Science +2 when completed, then goods +1 a day, and one more Research Credit a day. Uses 1 food a day. One per nation. Unlocked by Public Education.',
    q:'Lathes in the basement, chemistry on the first floor, and a principal who answers to “Doctor” only on Thursdays.',cost:{timber:25,iron:10,goods:30},h:8,res:{goods:[0,1]},once:{edu:2,sci:2},up:{food:1}},
  teachhosp:{n:'Teaching Hospital',c:'soc',one:1,icon:'teachh',d:'Public Health +3 when completed. Population growth +4%. Uses 1 goods a day. One per nation. Unlocked by Advanced Medicine.',
    q:'Every operation watched from the gallery by forty students and one very nervous patient.',cost:{timber:20,iron:10,goods:35},h:10,growth:0.04,once:{health:3},up:{goods:1}},
  datacen:{n:'Data Centre',c:'prod',one:1,icon:'datac',d:'Prosperity +2%, and one more Research Credit a day. Uses 1 oil a day. One per nation. Unlocked by Digital Economy.',
    q:'Rows of blinking cabinets, a roar of fans, and a sign on the door that says nothing at all.',cost:{iron:30,goods:40,oil:10},h:10,prosper:0.02,up:{oil:1}},
  signals:{n:'Signals Station',c:'def',one:1,icon:'signal',spy:[-6,6],d:'Covert operations against you are 6 points less likely to succeed and 6 more likely to be exposed. Uses 1 oil a day. One per nation. Unlocked by Electronic Warfare.',
    q:'A field of aerials, a hut full of headphones, and operators who hear everything and repeat nothing.',cost:{iron:25,goods:20,oil:10},h:8,up:{oil:1}},
  windfarm:{n:'Wind Farm',c:'prod',icon:'windf',d:'Goods +3 a day, and 2 more timber a day as less firewood is burnt. Environment +2 when completed. Unlocked by Renewable Energy.',
    q:'Forty white turbines on the ridge, turning slowly, photographed endlessly, and objected to by exactly one retired colonel.',cost:{timber:20,iron:25},h:6,res:{goods:[0,3],timber:[0,2]},once:{env:2}},
  scipark:{n:'Science Park',c:'soc',one:1,icon:'scipk',d:'Science +3 when completed. Prosperity +2%, and three more Research Credits a day. Uses 1 goods a day. One per nation. Unlocked by National Innovation.',
    q:'Glass buildings round a lake, start-ups in the old barns, and a café where most of the inventions are made.',cost:{timber:40,iron:30,goods:60},h:16,prosper:0.02,once:{sci:3},up:{goods:1}}
});
const RS_BLD_RC={techcol:1,datacen:1,scipark:3};
/* the research buildings' credits: only those at work in a city the nation holds (functions/research-rules.js allows at most RS_BLD_RC_MAX) */
function rsBldRc(n){let s=0;try{for(const [k,v] of Object.entries(RS_BLD_RC))if(nbWorks(n,k))s+=v;}catch(e){}return s;}
const rsKnows=(n,id)=>{const p=rsOf(n),r=RS_BY[id];return !!(p&&r&&rsHas(rsBits(p.k),r.i));};
bldUnlocked=(f=>function(n,key){if(RS_BLD[key])return rsKnows(n,RS_BLD[key])||cvBlueOk(n,key);return f.apply(this,arguments);})(bldUnlocked);
buildProblem=(f=>function(n,ct,key,st){const r=f.apply(this,arguments);if(RS_BLD[key]&&r&&r.k==='lock'){const T=RS_BY[RS_BLD[key]];r.t=`Unlocked by research: ${T.n} (${RS_TRACKS[T.k].n}, Tier ${roman(T.t)}).`;}return r;})(buildProblem);
Object.assign(DC_GLYPH,{
  techcol:{w:5.6,h:3.6,f:(q,x)=>{q.box('face',x,4.2,2.2,{win:1});dcRoof(q,{x,w:4.2,h:2.2,roof:'hip'});q.rect('cut',x+1.8,-0.9,0.6,0.9);q.ln('ink',0.18,[[x+4.8,0],[x+4.8,-3.4]]);q.poly('back',[[x+4.4,-3.4],[x+5.4,-3.4],[x+5.6,-2.9],[x+4.2,-2.9]],{ol:1});}},
  teachh:{w:5.4,h:3.4,f:(q,x)=>{q.box('face',x,3.4,2.8,{win:1});q.rect('roof',x-0.1,-2.95,3.6,0.2);q.rect('sheet',x+1.2,-2.5,1,1,{ol:1});q.rect('red',x+1.6,-2.4,0.2,0.8);q.rect('red',x+1.3,-2.1,0.8,0.2);q.box('face',x+3.4,1.8,1.9,{win:1});q.rect('cut',x+1.4,-0.8,0.6,0.8);}},
  datac:{w:5.2,h:2.6,f:(q,x)=>{q.box('face',x,5,1.8,{flat:1});for(let i=0;i<5;i++)q.rect('cut',x+0.45+i*0.9,-1.4,0.5,1.1);q.ln('ink',0.16,[[x+4.2,-1.8],[x+4.2,-2.6]]);q.rect('roof',x+3.9,-2.75,0.6,0.25,{ol:1});}},
  signal:{w:4.8,h:4.8,f:(q,x)=>{q.box('face',x,2,1.3,{flat:1});q.ln('ink',0.2,[[x+3.4,0],[x+3.4,-4.6]],[[x+2.4,0],[x+3.4,-4.6]],[[x+4.4,0],[x+3.4,-4.6]]);q.ln('ink',-0.7,[[x+2.7,-3.4],[x+4.1,-3.4]],[[x+2.9,-2.3],[x+3.9,-2.3]]);q.ell('back',x+3.4,-4.6,0.35,0.35,{ol:1});}},
  windf:{w:5.6,h:5.2,f:(q,x)=>{for(const [cx,hh] of [[1.2,4.4],[3.9,5]]){q.ln('ink',0.2,[[x+cx,0],[x+cx,-hh]]);q.ln('ink',-0.7,[[x+cx,-hh],[x+cx-1,-hh+0.6]],[[x+cx,-hh],[x+cx+1,-hh+0.6]],[[x+cx,-hh],[x+cx,-hh-1.1]]);q.ell('back',x+cx,-hh,0.18,0.18,{ol:1});}}},
  scipk:{w:6,h:3.4,f:(q,x)=>{q.box('face',x,2.4,2.6,{win:1});q.rect('roof',x-0.1,-2.75,2.6,0.2);q.box('face',x+2.6,3.2,1.6,{win:1});q.poly('roof',[[x+2.5,-1.6],[x+5.9,-1.6],[x+5.2,-2.3],[x+3.2,-2.3]],{ol:1});q.ell('back',x+4.4,0,1.2,0.25);}}
});
Object.assign(BLD_ICO,{
  techcol:'<path d="M3 9.5 12 5l9 4.5-9 4.5Z"/><path d="M7 11.6v4.2c1.4 1.3 3 2 5 2s3.6-.7 5-2v-4.2"/><path d="M21 9.5v5"/>',
  teachhosp:'<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M12 8.5v6M9 11.5h6"/><path d="M9 20v-3h6v3"/>',
  datacen:'<rect x="4" y="4" width="16" height="5" rx="1"/><rect x="4" y="11" width="16" height="5" rx="1"/><path d="M7.5 6.5h.01M7.5 13.5h.01M11 6.5h6M11 13.5h6M8 20h8"/>',
  signals:'<path d="M12 21V10"/><path d="M8 21l4-11 4 11"/><path d="M8.5 6.5a5 5 0 0 1 7 0M6 4a8.5 8.5 0 0 1 12 0"/><circle cx="12" cy="9" r="1.2"/>',
  windfarm:'<path d="M12 21v-9"/><path d="M12 12 8 5M12 12l7.5 2M12 12l-4.5 5"/><circle cx="12" cy="12" r="1.2"/><path d="M8 21h8"/>',
  scipark:'<path d="M4 20.5h16"/><rect x="5" y="9" width="6" height="11.5"/><rect x="13" y="5" width="6" height="15.5"/><path d="M7 12h2M7 15h2M15 8h2M15 11h2M15 14h2"/>'
});

/* ── the Research page ── */
/* line icons for the technologies: a 24 grid, as the menu's (NAV_SVG) */
const RS_ICO={
  search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>',
  weights:'<path d="M12 4v16M6 20h12M4 8h16"/><path d="M6.5 8 4 13.5a2.6 2.6 0 0 0 5 0Z"/><path d="M17.5 8 15 13.5a2.6 2.6 0 0 0 5 0Z"/>',
  scales:'<path d="M12 4v16M7 20h10M5 7h14"/><path d="M7 7l-3 6a3 3 0 0 0 6 0Z"/><path d="M17 7l-3 6a3 3 0 0 0 6 0Z"/>',
  leaf:'<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14Z"/><path d="M5 19 13 11"/>',
  swords:'<path d="M5 4.5 16 15.5M19 4.5 8 15.5"/><path d="M5 4.5V7M5 4.5h2.5M19 4.5V7M19 4.5h-2.5"/><path d="m14 17.5 4-4M10 17.5l-4-4M16.5 16l2.5 2.5M7.5 16 5 18.5"/>',
  shop:'<path d="M4 9.5 5.5 5h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12v8h13v-8M10 20v-5h4v5"/>',
  coins:'<ellipse cx="12" cy="6.5" rx="6" ry="2.5"/><path d="M6 6.5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5"/><path d="M6 11.5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5"/>',
  crates:'<rect x="4" y="11" width="7.5" height="8.5"/><rect x="12.5" y="11" width="7.5" height="8.5"/><rect x="8.3" y="3.5" width="7.5" height="7.5"/>',
  shield:'<path d="M12 3.5 5 6v5.5c0 4.4 3 7.8 7 9 4-1.2 7-4.6 7-9V6Z"/>',
  gavel:'<path d="m14 3.5 6.5 6.5M10.5 7l6.5 6.5M12.3 5.2 8.7 8.8l6.5 6.5 3.6-3.6"/><path d="m11 12-7 7 1.5 1.5 7-7M3.5 21h9"/>',
  scroll:'<path d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1Z"/><path d="M7 16V4M10 9h4M10 12.5h4"/>',
  mail:'<rect x="3.5" y="6" width="17" height="12" rx="1"/><path d="m4 7 8 6 8-6"/>',
  bank:'<path d="M3.5 9 12 4.5 20.5 9Z"/><path d="M5.5 11v6M9.5 11v6M14.5 11v6M18.5 11v6M3.5 20h17"/>',
  card:'<rect x="3.5" y="6" width="17" height="12" rx="1.5"/><path d="M3.5 10h17M7 14.5h4"/>',
  ship:'<path d="M3 15h18l-2.5 4.5h-13Z"/><path d="M6 15v-5h12v5M9 10V6h6v4M12 6V3.5"/>',
  compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
  building:'<rect x="5" y="4" width="14" height="16.5"/><path d="M8.5 8h2M13.5 8h2M8.5 12h2M13.5 12h2M10.5 20.5v-4h3v4"/>',
  gear:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  factory:'<path d="M3.5 20.5v-9l5 3v-3l5 3V5h4v15.5Z"/><path d="M3 20.5h18M6.5 17h2M11 17h2"/>',
  wrench:'<path d="M14.5 4a4.5 4.5 0 0 0-4.2 6.1L4 16.4 7.6 20l6.3-6.3A4.5 4.5 0 0 0 20 9.5l-2.8 2.8-2.9-.6-.6-2.9L16.5 6A4.5 4.5 0 0 0 14.5 4Z"/>',
  handshake:'<path d="M3 11.5 7 8l3.5 1.5L14 8l7 3.5"/><path d="M7 8v7l4 3.5a1.5 1.5 0 0 0 2-.2l4.5-4.8"/><path d="m10.5 13 2 2M12.5 11l2.5 2.5"/>',
  anchor:'<circle cx="12" cy="5" r="1.8"/><path d="M12 7v13M8 10.5h8M4.5 13.5c0 4 3.4 6.5 7.5 6.5s7.5-2.5 7.5-6.5"/>',
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z"/>',
  stamp:'<path d="M9.5 4h5v4l2 3.5H7.5L9.5 8Z"/><path d="M5 11.5h14v4H5ZM6.5 19h11"/>',
  flag:'<path d="M5.5 21V3.5"/><path d="M5.5 4.5h12l-2.6 4 2.6 4h-12"/>',
  chart:'<path d="M4 20.5h16"/><rect x="5.5" y="13" width="3" height="7.5"/><rect x="10.5" y="9" width="3" height="11.5"/><rect x="15.5" y="5" width="3" height="15.5"/>',
  flask:'<path d="M9.5 3.5h5M10.5 3.5V9L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L13.5 9V3.5"/><path d="M7.5 15h9"/>',
  rail:'<rect x="6" y="3.5" width="12" height="13" rx="2"/><path d="M6 10.5h12M9 13.5h.01M15 13.5h.01M8 20.5l2-4M16 20.5l-2-4"/>',
  truck:'<path d="M3.5 6.5h10v10h-10ZM13.5 10h4l3 3v3.5h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  robot:'<rect x="6" y="8" width="12" height="10" rx="2"/><path d="M12 8V5.2M9.5 12.5h.01M14.5 12.5h.01M10 15.5h4M4 12v3M20 12v3"/><circle cx="12" cy="4.2" r="1"/>',
  chip:'<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5"/>',
  check:'<circle cx="12" cy="12" r="8.5"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
  network:'<circle cx="12" cy="5.5" r="2"/><circle cx="5.5" cy="18" r="2"/><circle cx="18.5" cy="18" r="2"/><path d="M11 7.3 6.5 16.2M13 7.3l4.5 8.9M7.5 18h9"/>',
  brain:'<path d="M12 5.5a3 3 0 0 0-5.5 1.5 3 3 0 0 0-1.5 5.5 3 3 0 0 0 2 4.5 3 3 0 0 0 5 1.5Z"/><path d="M12 5.5a3 3 0 0 1 5.5 1.5 3 3 0 0 1 1.5 5.5 3 3 0 0 1-2 4.5 3 3 0 0 1-5 1.5M12 5.5v13"/>',
  gem:'<path d="M7 4h10l3.5 5L12 20.5 3.5 9Z"/><path d="M3.5 9h17M9.5 9 12 20.5 14.5 9"/>',
  cube:'<path d="M12 3.5 20 8v8l-8 4.5L4 16V8Z"/><path d="M4 8l8 4.5L20 8M12 12.5v8"/>',
  bolt:'<path d="M13.5 3 5.5 13.5h6L10.5 21l8-10.5h-6Z"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  wave:'<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
  landmark:'<path d="M4 20.5h16M5.5 17.5h13M12 3.5 4.5 8h15Z"/><path d="M7 10v7.5M10.3 10v7.5M13.7 10v7.5M17 10v7.5"/>',
  ruler:'<path d="M3.5 15.5 15.5 3.5l5 5-12 12Z"/><path d="m7.5 11.5 2 2M10.5 8.5l2 2M13.5 5.5l2 2"/>',
  person:'<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5c.5-4 3.3-6.5 7-6.5s6.5 2.5 7 6.5"/>',
  people:'<circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3.5 19.5c.4-3.4 2.6-5.5 5.5-5.5s5.1 2.1 5.5 5.5M14 14.3c.8-.2 1.6-.3 2.5-.3 2.4 0 4 1.8 4.3 4.5"/>',
  star:'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z"/>',
  crown:'<path d="M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10Z"/><path d="M4.5 20.5h15"/>',
  dna:'<path d="M7 3.5c0 5 10 6 10 11s-10 4-10 6M17 3.5c0 5-10 6-10 11"/><path d="M8.5 7h7M8.5 17.5h7M10 12h4"/>',
  drop:'<path d="M12 3.5c3.5 4.5 6 7.7 6 10.5a6 6 0 0 1-12 0c0-2.8 2.5-6 6-10.5Z"/>',
  wheat:'<path d="M12 21V8"/><path d="M12 8c-2-1-3-3-3-5 2 1 3 3 3 5ZM12 8c2-1 3-3 3-5-2 1-3 3-3 5ZM12 13c-2-1-3.5-3-3.5-5 2 1 3.5 3 3.5 5ZM12 13c2-1 3.5-3 3.5-5-2 1-3.5 3-3.5 5ZM12 18c-2-1-3.5-3-3.5-5 2 1 3.5 3 3.5 5ZM12 18c2-1 3.5-3 3.5-5-2 1-3.5 3-3.5 5Z"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
  cross:'<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5Z"/>',
  house:'<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
  school:'<path d="M3 9.5 12 5l9 4.5-9 4.5Z"/><path d="M7 11.6v4.2c1.4 1.3 3 2 5 2s3.6-.7 5-2v-4.2M21 9.5v5"/>',
  book:'<path d="M4 5.5c2.5-1 5.5-1 8 .5v14c-2.5-1.5-5.5-1.5-8-.5ZM20 5.5c-2.5-1-5.5-1-8 .5v14c2.5-1.5 5.5-1.5 8-.5Z"/>',
  city:'<path d="M3.5 20.5h17M5 20.5V11h5v9.5M10 20.5V5.5h6v15M16 20.5V9h3.5v11.5"/><path d="M12 8.5h2M12 11.5h2M12 14.5h2"/>',
  tree:'<path d="M12 21v-6"/><path d="M12 3.5 6 12h3.5L7 16h10l-2.5-4H18Z"/>',
  bulb:'<path d="M9 17.5h6M10 20.5h4M12 3.5a5.5 5.5 0 0 0-3 10c.6.5 1 1.2 1 2v2h4v-2c0-.8.4-1.5 1-2a5.5 5.5 0 0 0-3-10Z"/>',
  road:'<path d="M8 3.5 4.5 20.5M16 3.5l3.5 17M12 4v2.5M12 9.5v2.5M12 15v2.5"/>',
  bridge:'<path d="M3 16h18M3 10h18"/><path d="M5 16a7 7 0 0 1 14 0M5 10v10M19 10v10"/>',
  wind:'<path d="M3 8.5h11a2.5 2.5 0 1 0-2.5-2.5M3 12.5h15a2.5 2.5 0 1 1-2.5 2.5M3 16.5h8"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  flame:'<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-2.5 4-2.5 5.5-1-1-1.5-2-1.5-3.5C7.5 9 6 11.5 6 15a6 6 0 0 0 6 6Z"/>',
  fish:'<path d="M3.5 12c3-4.5 9-5.5 13-1.5L21 7v10l-4.5-3.5C12.5 17.5 6.5 16.5 3.5 12Z"/><path d="M8 11.5h.01"/>',
  recycle:'<path d="M7.5 10 10 5.5h4l1.5 2.6M17.5 13l1.5 3-2 3.5h-4M9.5 19.5h-2l-2-3.5 1.4-2.6"/><path d="m13 8.5 2.5-.4.4-2.5M15.7 19.5l-2-1.6 1.2-2.2M6.3 11.3l1.2 2.3 2.4-.9"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  key:'<circle cx="7.5" cy="12" r="3.5"/><path d="M11 12h9.5M17 12v3M20 12v2.5"/>',
  tower:'<path d="M8 20.5 9.5 8h5L16 20.5ZM7.5 8h9V4.5h-2V6H13V4.5h-2V6H9.5V4.5h-2ZM6 20.5h12"/>',
  wall:'<path d="M3.5 20.5V9h3V7h3v2h5V7h3v2h3v11.5Z"/><path d="M3.5 14.5h17M9 14.5v6M15 14.5v6M12 9v5.5"/>',
  tent:'<path d="M3 20.5 12 4l9 16.5Z"/><path d="M12 13v7.5M9.5 20.5 12 13l2.5 7.5"/>',
  radio:'<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M7 9l10-5.5"/><circle cx="15" cy="14.5" r="2.5"/><path d="M7 13h3M7 16h3"/>',
  radar:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 18 6"/>',
  satellite:'<path d="m12 7.5 4.5 4.5-4.5 4.5L7.5 12Z"/><path d="M9.8 9.8 6 6M14.2 14.2 18 18M5.5 3 3 5.5l3 3 2.5-2.5ZM18.5 21l2.5-2.5-3-3-2.5 2.5Z"/>',
  plane:'<path d="M10.5 3.5c.8-.8 2.2-.8 3 0V9l7 4v2l-7-2v4.5l2.5 2v1.5L12 20l-4 1v-1.5l2.5-2V13l-7 2v-2l7-4Z"/>',
  medal:'<path d="M8 3.5h8l-2 6h-4Z"/><circle cx="12" cy="15" r="5"/><path d="m12 12.5.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3Z"/>',
  map:'<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2Z"/><path d="M9 4.5v13M15 6.5v13"/>',
  telescope:'<path d="m4 13.5 13-6 1.5 3.5-13 6Z"/><path d="M10 15l-2.5 5.5M12 14l2.5 6.5M17 7.5l1.5-.7 1.5 3.5-1.5.7"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'};
const RS_ICO_ALIAS={barcode:'crates',bed:'cross',bin:'recycle',branches:'network',bunker:'wall',cloud:'satellite',conveyor:'gear',doc:'scroll',dove:'leaf',drone:'plane',graph:'chart',grid:'chart',helmet:'shield',lamp:'bulb',orbit:'satellite',pen:'book',pill:'cross',pipe:'drop',refresh:'gear',route:'map',scan:'search',screen:'chip',seal:'stamp',server:'chip',shovel:'wrench',snow:'drop',syringe:'cross',tunnel:'bridge',vault:'lock',antenna:'radio',alert:'bolt',gauge:'chart',columns:'landmark'};
const rsIco=(k,w)=>NAV_SVG(RS_ICO[k]||RS_ICO[RS_ICO_ALIAS[k]]||RS_ICO.flask,w||22);
/* a technology's effects in words */
const RS_FX_WORDS={food:'Food output',timber:'Timber output',iron:'Iron output',oil:'Oil output',goods:'Goods output',use:'Materials consumed',flow:'Trade efficiency',slots:'Trade deals at once',prosper:'Prosperity',growth:'Population growth',
  build:'Construction time',cost:'Building costs',army:'Army strength',def:'Land harder to take',ready:'Readiness returns sooner',rmax:'Readiness held',loss:'People lost to war',wup:'Materials wars cost',spy:'Spy rolls',
  cspy:'Foreign covert operations’ success',rc:'Research Credits a day',mdt:'Mandate refills faster',dig:'Field dig rolls',space:'Space mission time',fx:'Currency development',cf:'Damage from forged notes'};
const RS_FX_NEG={use:1,build:1,cost:1,loss:1,wup:1,cspy:1,space:1,cf:1};
function rsFxParts(fx){
  const out=[],pc=v=>fmt1(v*100)+'%';
  for(const k of RS_FX_KEYS){const v=fx[k];if(!v)continue;
    const num=['slots','rmax','spy','rc','dig','fx'].includes(k)?String(v):['cspy'].includes(k)?v+' point'+(v===1?'':'s'):pc(v);out.push(`${RS_FX_WORDS[k]} ${RS_FX_NEG[k]?'−':'+'}${num}`);}
  if(fx.bx)for(const [b,v] of Object.entries(fx.bx))out.push(`${BUILDINGS[b]?BUILDINGS[b].n:b} works ${fmt1(v*100)}% harder`);
  if(fx.once)for(const [s,v] of Object.entries(fx.once))out.push(`${STATS[s]?STATS[s].n:s} ${v>0?'+':'−'}${Math.abs(v)}, once`);
  if(fx.u&&fx.u.b)out.push(`Unlocks the ${BUILDINGS[fx.u.b]?BUILDINGS[fx.u.b].n:fx.u.b}`);
  return out;
}
const rsFxLine=r=>{const p=rsFxParts(r.fx);return p.length?p.join(', ')+'.':'';};
/* the page's own state: the tab, the track, the era, the technology selected */
const RS_TABS=[['overview','Overview'],['tree','Research tree'],['lab','Laboratory'],['coop','Alliance cooperation'],['record','Scientific record']];
const RSU={tab:'overview',tr:0,era:-1,sel:-1,rf:'all'};
/* the state of a technology for this nation: done, study (under way), open (affordable), poor (open, not affordable), locked */
function rsState(n,i,now,bal){
  const p=rsOf(n),b=rsBits(p&&p.k);if(rsHas(b,i))return 'done';
  if(p&&(p.q||[]).some(e=>e[0]===i))return 'study';
  const why=rsWhy(n,i,now);if(why.length)return 'locked';
  return bal+1e-6>=rsPrice(n,i,now)&&!lacking(rsMat(i),stockNow(n,now)).length?'open':'poor';
}
/* the era of a track a player is working in: the first with anything left, or the last */
function rsFrontEra(n,k){const p=rsOf(n),b=rsBits(p&&p.k),d=rsDone(b),t=rsTopTier(d,k);return Math.min(5,rsEraOf(Math.min(24,t+1)));}
function rsTileState(s){return s==='done'?`<span class="rs-st rs-st-done" title="Researched">${rsIco('check',20)}</span>`:s==='study'?`<span class="rs-st rs-st-study" title="Study under way">${rsIco('clock',20)}</span>`:s==='locked'?`<span class="rs-st rs-st-lock" title="Locked">${rsIco('lock',18)}</span>`:`<span class="rs-st rs-st-open" aria-hidden="true"></span>`;}
const RS_ST_WORD={done:'Researched',study:'Study under way',open:'Available',poor:'Available, not yet affordable',locked:'Locked'};
/* the head of every tab: the four figures */
function rsFigs(n,now){
  const p=rsOf(n),b=rsBits(p.k),bal=rsBal(n,now),R=rsRateParts(n,now),c=rsCount(b),l=p.l|0;
  return `<div class="figs gv-figs rs-figs">
    <div class="fig"><span class="lbl">Research credits</span><span class="fig-v num" data-live="rs-bal">${Math.floor(bal)}</span><span class="fig-s">${p.i?'to spend':'from the inauguration'}</span></div>
    <div class="fig"><span class="lbl">Daily generation</span><span class="fig-v num">+${fmtAmt(R.v)} RC</span><span class="fig-s">${R.idle?`<span class="dn">${esc(rsIdleShort(n))}</span>`:p.i?'a day':'once the laboratory opens'}</span></div>
    <div class="fig"><span class="lbl">Technologies</span><span class="fig-v num">${c} <small class="fig-s">of ${RS_N}</small></span><span class="fig-s">${(p.q||[]).length?`${(p.q||[]).length} under study`:'researched'}</span></div>
    <div class="fig"><span class="lbl">Laboratory</span><span class="fig-v"><span class="rs-dot${p.i?' on':''}" aria-hidden="true"></span> ${p.i?'Level '+roman(l+1):p.c?'Stage '+Math.min(5,p.st+1)+' of 5':'Not founded'}</span><span class="fig-s">${esc(cap1(p.i?rsInstName(n,l):p.nm||'the National Research Laboratory'))}</span></div>
  </div>`;
}
/* ── the research tree: a track, an era of four tiers, five technologies a tier ── */
function rsTreeHTML(n,now){
  const p=rsOf(n),b=rsBits(p.k),d=rsDone(b),bal=rsBal(n,now),k=RSU.tr,era=RSU.era>=0?RSU.era:rsFrontEra(n,k);RSU.era=era;
  const tracks=RS_TRACKS.map((T,j)=>{const c=d[j].reduce((s,x)=>s+x,0);return `<button type="button" class="rs-track${j===k?' on':''}" data-act="rs-track" data-v="${j}" aria-pressed="${j===k}">${rsIco(T.ico,26)}<b>${T.n}</b><span class="num">${c}/${RS_TN}</span></button>`;}).join('');
  const eras=RS_ERAS.map(([nm,a,z],e)=>{const full=[...Array(4)].every((_,q)=>d[k][a+q]>=RS_PER),open=a===1||d[k][a-1]>=RS_PER&&rsGates(k,a).every(g=>rsGateMet(g,d,k,p.l));
    return `<button type="button" role="tab" class="rs-era${e===era?' on':''}${full?' full':''}" data-act="rs-era" data-v="${e}" aria-selected="${e===era}">${open||full?'':rsIco('lock',14)}<span>${roman(a)}–${roman(z)}</span> ${esc(nm)}</button>`;}).join('');
  const [,a]=RS_ERAS[era];
  if(RSU.sel<0||rsTrackOf(RSU.sel)!==k||rsEraOf(rsTierOf(RSU.sel))!==era){
    let pick=-1;for(let t=a;t<a+4&&pick<0;t++)for(const s of [1,2,3,4,0]){const i=rsIdx(k,t,s);const st=rsState(n,i,now,bal);if(st==='open'||st==='poor'||st==='study'){pick=i;break;}}
    RSU.sel=pick>=0?pick:rsIdx(k,a,0);}
  const cols=[0,1,2,3].map(q=>{const t=a+q,gates=rsGates(k,t).filter(g=>!rsGateMet(g,d,k,p.l));
    const cards=[0,1,2,3,4].map(s=>{const i=rsIdx(k,t,s),r=RS[i],st=rsState(n,i,now,bal),pr=st==='done'?'':rsPrice(n,i,now);
      const art=typeof rsArt==='function'?rsArt(r.id):'',q0=st==='study'&&(p.q||[]).find(e=>e[0]===i),frac=q0?clamp((now-q0[1])/Math.max(1,q0[2]-q0[1]),0,1):0;
      return `<li><button type="button" class="rs-card rs-${st}${s===0?' rs-ms':''}${i===RSU.sel?' sel':''}${art?' has-rsart':''}" data-act="rs-sel" data-v="${i}" aria-pressed="${i===RSU.sel}" aria-label="${esc(r.n)}: ${RS_ST_WORD[st]}${pr?', '+pr+' RC':''}">
        <span class="rs-ci">${rsIco(r.ico,26)}</span><span class="rs-cb"><b>${esc(r.n)}</b><span class="rs-cc num">${st==='done'?'Researched':st==='study'?`${Math.round(frac*100)}% studied`:pr+' RC'}${s===0?' · <em>Milestone</em>':''}</span>${st==='study'?`<span class="bar rs-cbar"><i style="width:${(frac*100).toFixed(1)}%"></i></span>`:''}</span>${rsTileState(st)}${art}</button></li>`;}).join('');
    return `<div class="rs-col${d[k][t]>=RS_PER?' full':''}"><h3 class="rs-th"><span>Tier ${roman(t)}</span><span class="num">${gates.length?rsIco('lock',12)+' ':''}${d[k][t]}/5</span></h3><ol class="rs-cards">${cards}</ol>${gates.length?`<p class="rs-gate">${rsIco('lock',13)} ${esc(gates.map(g=>rsGateWords(g,k)).join('; '))}</p>`:''}</div>`;}).join('');
  return `<div class="rs-tracks">${tracks}</div>
    <div class="rs-eras" role="tablist" aria-label="Scientific eras">${eras}</div>
    <div class="rs-treewrap"><div class="rs-treebox"><div class="rs-tree">${cols}</div></div>${rsDetailHTML(n,RSU.sel,now)}</div>
    ${rsMilestoneHTML(n,now)}`;
}
/* the detail panel: what it is, costs, needs, does, and the button */
function rsDetailHTML(n,i,now){
  const r=RS[i];if(!r)return '';const p=rsOf(n),bal=rsBal(n,now),st=rsState(n,i,now,bal),D=rsDisc(n,i,now),price=rsPrice(n,i,now),why=rsWhy(n,i,now),mat=rsMat(i),pre=rsPre(i).filter(x=>rsTrackOf(x)===r.k&&rsTierOf(x)===r.t-1||RS[x].k!==r.k);
  const preTxt=r.t===1&&r.s>0?'None':r.s===0?`Its tier’s four others${r.t>1?`, and Tier ${roman(r.t-1)}`:''}`:`Tier ${roman(r.t-1)} of ${RS_TRACKS[r.k].n}`;
  const xs=r.x.map(x=>RS[x].n);
  const q0=(p.q||[]).find(e=>e[0]===i);
  const rows=[['Cost',st==='done'?'Researched':`${price} RC${D.v?` <s class="hint">${r.cost}</s>`:''}`],['Prerequisite',esc(preTxt)+(xs.length?`; ${esc(list(xs))}`:'')]];
  if(Object.keys(mat).length&&st!=='done')rows.push(['Materials',esc(costText(mat))]);
  if(r.h&&st!=='done'){const ms=rsStudyMs(n,i,now);rows.push(['Study',fmtDur(ms)+(Math.abs(ms-r.h*3600e3)>6e4?` <s class="hint">${fmtDur(r.h*3600e3)}</s>`:'')]);}
  const fx=rsFxParts(r.fx);
  const btn=st==='done'?`<p class="rs-done">${rsIco('check',18)} Researched${(()=>{const h=((n.nrx||{}).h||[]).find(e=>e[1]==='d'&&e[2]===i);return h?' on '+fmtDate(h[0]):'';})()}.</p>`
    :st==='study'?`<p class="rs-done">${rsIco('clock',18)} Study under way: ready ${q0&&q0[2]>now?'in '+fmtDur(q0[2]-now):'at the next save'}.</p>${q0&&!q0[4]&&q0[2]>now?`<button type="button" class="btn ghost rs-btn" data-act="rs-md" data-k="rsFund" data-v="${i}">Emergency funding · ${mdCost(n,'rsFund')} mandate</button>`:''}`
    :`<button type="button" class="btn rs-btn" data-act="rs-research" data-v="${i}"${st==='open'?'':' disabled'}>${r.h?'Begin the study':'Research technology'}</button>${st==='poor'?`<p class="hint">You have ${Math.floor(bal)} RC${lacking(mat,stockNow(n,now)).length?` and need ${esc(list(lacking(mat,stockNow(n,now))))} more`:''}${p.i?`; at ${fmtAmt(rsRate(n,now))} a day that is ${fmtDur(Math.max(0,price-bal)/Math.max(0.01,rsRate(n,now))*DAY)} away`:''}.</p>`:''}`;
  return `<aside class="rs-detail" aria-live="polite"><p class="eyebrow">Selected technology · ${RS_TRACKS[r.k].n} · Tier ${roman(r.t)}${r.s===0?' · Milestone':''}</p>
    <h2 class="rs-dh">${esc(r.n)}</h2><p class="rs-dd">${esc(r.d)}</p>
    <dl class="rs-dl">${rows.map(([a,v])=>`<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}<div><dt>Effect</dt><dd class="rs-fx">${fx.length?fx.map(x=>`<span>${esc(x)}</span>`).join(''):'—'}</dd></div></dl>
    ${D.parts.length&&st!=='done'?`<p class="rs-disc"><b>${D.v<0?`Dearer by ${Math.round(-D.v*100)}%`:`Discounts ${Math.round(D.v*100)}%`}</b>: ${esc(list(D.parts.map(([l,v])=>`${l} ${v<0?'+'+Math.round(-v*100)+'% dearer':Math.round(v*100)+'%'}`)))}${D.parts.reduce((s,x)=>s+Math.max(0,x[1]),0)>RS_RULES.discMax+1e-9?' (at most 25% off in all)':''}.</p>`:''}
    ${why.length&&st==='locked'?`<div class="rs-why"><p class="lbl">Why it is locked</p><ul>${why.map(w=>`<li>${rsIco('lock',13)} ${esc(w)}</li>`).join('')}</ul></div>`:''}
    ${btn}</aside>`;
}
/* the next institution, and how far the research is towards it */
function rsMilestoneHTML(n,now){
  const p=rsOf(n),l=(p.l|0)+1;if(l>8)return `<div class="rs-next">${rsIco('landmark',22)}<span class="lbl">Next milestone</span><b>Every institution is built.</b></div>`;
  const b=rsBits(p.k),d=rsDone(b),top=[0,1,2].map(k=>rsTopTier(d,k)).sort((x,y)=>y-x);
  const need=[[4,0,0],[8,4,0],[12,8,8],[16,16,16],[18,18,18],[20,20,20],[22,22,22],[24,24,24]][l-1],got=need.reduce((s,t,j)=>s+Math.min(t,top[j]),0),want=need.reduce((s,t)=>s+t,0),f=want?got/want:1;
  const words=l<=3?['Complete Tier IV in one track','Tier VIII in one track and IV in another','Tier XII in one track and VIII in both others'][l-1]:`Complete Tier ${roman(need[0])} in all three tracks`;
  return `<div class="rs-next">${rsIco('landmark',22)}<span class="lbl">Next milestone</span><b>${esc(cap1(rsInstName(n,l)))}</b><span class="hint">${esc(words)}</span><span class="bar rs-nbar" role="img" aria-label="${Math.round(f*100)}%"><i style="width:${(f*100).toFixed(1)}%"></i></span><span class="num">${Math.round(f*100)}%</span></div>`;
}
/* ── the laboratory, drawn: a building site that becomes a laboratory, then an academy ──
   rsLabState reads how far the works have got: the five stages built (st), how far the stage in progress is (f: three
   fifths the materials delivered, two fifths the works' time gone), whether the builders are at work (works), and,
   once it is open, the institution (l) and the next one rising (xl, xf: its stages so far, the current one partly).
   rsLabArt draws it: the plan of what is still to come in dashed outline, what is built in full, the part under way
   rising from the ground behind scaffolding with a tower crane over it (its load swings while the builders work, never
   with reduced motion), then the opening: flags, bunting, a ribbon, a crowd and lit windows. Each institution adds its
   own building: an east wing, a west wing and a dome, a research tower, the Grand Academy's colonnade and great dome, an
   observatory pavilion, a glass hall, a clock tower, and gilding for the Eternal Academy. */
function rsLabState(n,now){
  now=now||Date.now();const p=rsOf(n),o={plan:true,st:0,f:0,open:false,l:0,xl:0,xf:0,works:false,mat:0,wk:0,left:0,nat:n};
  if(!p)return o;if(!rsPlaced(n)){o.ruin=!!(p.rz||p.i);o.l=p.l|0;return o;}o.plan=false;o.st=p.st|0;o.open=!!(p.i&&p.st>=5);o.l=p.l|0;o.lost=!rsLabHeld(n);o.fresh=o.open&&now-p.i<3*DAY;
  const B=rsBuildState(n);if(!B)return o;
  const tot=RES.reduce((s,r)=>s+(B.m[r]||0),0),got=RES.reduce((s,r)=>s+Math.min(B.m[r]||0,num0(B.g[r])),0);
  let mat=tot?got/tot:1,wk=0;
  if(B.u){mat=1;const ms=rsWorksMs(n,B.h)*(B.half?0.5:1);wk=clamp(1-(B.u-now)/Math.max(1,ms),0,1);o.works=B.u>now;o.left=Math.max(0,B.u-now);}
  o.mat=mat;o.wk=wk;const f=clamp(0.6*mat+0.4*wk,0,1);
  if(B.kind==='lab')o.f=f;
  else if(B.ok&&!o.lost){o.xl=B.l;o.xf=clamp((B.j+f)/B.N,0,1);o.xj=B.j;o.xN=B.N;}
  return o;
}
function rsLabArt(S,key){
  key=key||'lab';const P=[],id=s=>`rslab-${key}-${s}`,r1=v=>Math.round(v*10)/10;
  const add=(...a)=>P.push(...a);
  /* a part that rises from the ground behind its scaffolding: clipped to the share built */
  const rise=(name,box,body,frac)=>{const [x0,y0,x1,y1]=box,h=(y1-y0)*clamp(frac,0,1);
    return `<clipPath id="${id(name)}"><rect x="${x0-6}" y="${r1(y1-h)}" width="${x1-x0+12}" height="${r1(h+2)}"/></clipPath><g class="lab-plan">${body}</g><g clip-path="url(#${id(name)})">${body}</g>`;};
  const scaf=(x0,y0,x1,y1)=>{let d='';for(let x=x0;x<=x1+0.1;x+=(x1-x0)/Math.max(1,Math.round((x1-x0)/18)))d+=`M${r1(x)} ${y1}V${y0}`;for(let y=y1;y>=y0-0.1;y-=12)d+=`M${x0} ${r1(y)}H${x1}`;
    let z='';const step=(x1-x0)/Math.max(1,Math.round((x1-x0)/18));for(let x=x0;x<x1-0.1;x+=step)for(let y=y1;y>y0+0.1;y-=24)z+=`M${r1(x)} ${r1(y)}L${r1(Math.min(x1,x+step))} ${r1(Math.max(y0,y-12))}`;
    return `<path class="lab-scaf" d="${d}"/><path class="lab-scaf lab-scaf-x" d="${z}"/>`;};
  /* the tower crane over x (its trolley reach), facing left (-1) or right (1) */
  const crane=(mx,dir,tx,ty)=>{const jx=mx+dir*-170,cj=mx+dir*40,top=58;
    return `<g class="lab-crane"><path class="lab-crane-m" d="M${mx-5} 214V${top}M${mx+5} 214V${top}${[...Array(13)].map((_,j)=>`M${mx-5} ${214-j*12}L${mx+5} ${202-j*12}`).join('')}"/>
      <path class="lab-crane-m" d="M${Math.min(jx,cj)} ${top}H${Math.max(jx,cj)}M${Math.min(jx,cj)} ${top-6}H${Math.max(jx,cj)}${[...Array(17)].map((_,j)=>{const x=Math.min(jx,cj)+j*((Math.abs(cj-jx))/16);return `M${r1(x)} ${top}L${r1(x+Math.abs(cj-jx)/32)} ${top-6}`;}).join('')}M${mx} ${top-6}V${top-22}L${jx} ${top-6}M${mx} ${top-22}L${cj} ${top-6}"/>
      <rect class="lab-crane-c" x="${mx-7}" y="${top+2}" width="14" height="11"/><rect class="lab-crane-w" x="${cj-dir*14-6}" y="${top}" width="12" height="10"/>
      <g class="lab-trolley"><g transform="translate(${tx} 0)"><rect class="lab-crane-c" x="-5" y="${top}" width="10" height="5"/><g class="lab-load"><path class="lab-cable" d="M0 ${top+5}V${ty}"/><path class="lab-crane-m" d="M-3 ${ty}h6M0 ${ty}v5"/><rect class="lab-beam" x="-18" y="${ty+5}" width="36" height="5"/></g></g></g></g>`;};
  const person=(x,c)=>`<g class="lab-fig${c?' '+c:''}"><circle cx="${x}" cy="203" r="2.6"/><path d="M${x} 206v6M${x-3} 209h6M${x} 212l-2 2M${x} 212l2 2"/></g>`;
  const tree=(x,s)=>`<g class="lab-tree"><path class="lab-trunk" d="M${x} 214v-${8*s}"/><circle cx="${x}" cy="${r1(214-14*s)}" r="${r1(8*s)}"/></g>`;
  const wins=(xs,ys,w,h,lit)=>xs.map(x=>ys.map(y=>`<rect class="lab-win${lit?' lit':''}" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')).join('');
  /* the scene: hills, the ground */
  add(`<path class="lab-hill" d="M0 186C60 166 110 176 160 170S270 158 330 168 430 160 480 174V214H0Z"/>`,`<rect class="lab-gnd" x="0" y="214" width="480" height="36"/><path class="lab-gline" d="M0 214H480"/>`);
  const lit=S.open&&!S.lost;
  /* ── the laboratory's own building ── */
  const plinth=`<rect class="lab-stone" x="170" y="204" width="140" height="10"/><path class="lab-ink" d="M166 214h148"/>`;
  const hall=`<rect class="lab-wall" x="178" y="150" width="124" height="54"/>${wins([186,200,270,284],[158,180],9,16,lit)}<rect class="lab-door" x="235" y="186" width="10" height="18"/>`;
  const cornice=`<rect class="lab-stone" x="174" y="146" width="132" height="5"/>`;
  const roof=`<path class="lab-roof" d="M176 146 190 134H290L304 146Z"/>`;
  const portico=`<rect class="lab-stone" x="219" y="160" width="42" height="6"/>${[224,233,242,251].map(x=>`<rect class="lab-col" x="${x}" y="166" width="5" height="38"/>`).join('')}<path class="lab-stone" d="M217 160 240 145 263 160Z"/>`;
  const lantern=`<rect class="lab-wall" x="233" y="124" width="14" height="10"/><path class="lab-dome" d="M233 124a7 7 0 0 1 14 0Z"/><path class="lab-ink" d="M240 117v-5"/>`;
  const obs=`<rect class="lab-wall" x="272" y="128" width="18" height="6"/><path class="lab-dome" d="M272 128a9 9 0 0 1 18 0Z"/><path class="lab-ink" d="M281 119v9"/>`;
  const mast=`<path class="lab-ink" d="M198 134V104M193 112h10M195 120h6"/><circle class="lab-acc" cx="198" cy="102" r="2"/>`;
  const st=S.st,f=S.f;
  if(S.ruin){
    /* destroyed (or left behind): broken walls, fallen columns and rubble, with the building to come in outline */
    add(`<g class="lab-plan">${plinth}${hall}${cornice}${roof}${portico}${lantern}</g>`,`<rect class="lab-stone" x="170" y="204" width="140" height="10"/>`,
      `<path class="lab-wall lab-broken" d="M178 204V168l7 5 6-12 9 9 5-7V204ZM262 204V176l8-6 5 9 9-14 8 12 10-4V204Z"/>`,
      `<path class="lab-col" d="M214 204l30-8 2 5-30 8Z"/><path class="lab-col" d="M246 206l24 4-1 5-24-4Z"/><rect class="lab-col" x="224" y="178" width="5" height="26"/>`,
      [[196,210],[205,207],[232,211],[282,208],[300,211],[186,212],[268,212]].map(([x,y])=>`<path class="lab-rubble" d="M${x} ${y}l4-3 4 2 1 3Z"/>`).join(''),
      `<path class="lab-smoke" d="M236 168c-6-8 6-12 0-20s6-12 0-20"/><path class="lab-tape" d="M160 207H320"/>`);
    return rsLabSvgWrap(P,S,key);
  }
  if(S.plan){
    add(`<g class="lab-plan">${plinth}${hall}${cornice}${roof}${portico}${lantern}</g>`);
    add(`<path class="lab-tape" d="M170 214V206M310 214V206M170 206H310"/>`,[170,205,240,275,310].map(x=>`<path class="lab-ink" d="M${x} 216v-12"/>`).join(''));
    return rsLabSvgWrap(P,S,key);
  }
  /* the plan of what is not yet built */
  if(!S.open&&st<4)add(`<g class="lab-plan">${st<2?plinth:''}${st<3?hall+cornice:''}${roof+portico+lantern+obs+mast}</g>`);
  /* stage 1, the site: earth, stakes, a hoarding, a hut */
  const prep=st>=1?1:f;
  if(!S.open){
    add(`<ellipse class="lab-earth" cx="240" cy="216" rx="${r1(30+60*prep)}" ry="5"/>`);
    if(prep>0.1)add([175,205,240,275,305].map(x=>`<path class="lab-ink" d="M${x} 216v-10"/>`).join(''));
    if(prep>0.3)add(`<path class="lab-tape" d="M175 207H305"/>`);
    const fence=Math.round(clamp((prep-0.2)/0.6,0,1)*8);
    for(let j=0;j<fence;j++){const x=j<4?100+j*16:320+(j-4)*16;add(`<rect class="lab-hoard" x="${x}" y="200" width="15" height="14"/>`);}
    if(prep>0.55)add(`<g class="lab-hut"><rect class="lab-wall" x="64" y="194" width="32" height="20"/><path class="lab-roof" d="M61 194 80 186 99 194Z"/><rect class="lab-win" x="69" y="200" width="8" height="7"/><rect class="lab-door" x="83" y="200" width="7" height="14"/></g>`);
  }
  /* stage 2: the foundations rise, the power line arrives */
  if(st>=2||S.open)add(plinth);else if(st===1){add(`<path class="lab-pit" d="M166 214l6 6h136l6-6Z"/>`,rise('plinth',[170,204,310,214],plinth,f));if(f>0.45)add(`<path class="lab-ink" d="M120 214V170M114 174h12M116 180h8"/><path class="lab-cable" d="M120 172C150 186 170 190 186 204"/>`);}
  if((st>=2||S.open)&&!S.open)add(`<path class="lab-ink" d="M120 214V170M114 174h12M116 180h8"/><path class="lab-cable" d="M120 172C150 186 170 190 186 204"/>`);
  /* stage 3: the walls */
  if(st>=3||S.open)add(hall,cornice);else if(st===2){add(rise('hall',[174,146,306,204],hall+cornice,f),scaf(172,Math.round(204-58*f)-8,308,204));}
  /* stage 4: roof, portico, lantern, observatory, mast; crates arrive and the first scientists */
  if(st>=4||S.open)add(roof,portico,lantern,obs,mast);
  else if(st===3){if(f>0.12)add(roof);if(f>0.3)add(portico);if(f>0.5)add(lantern);if(f>0.7)add(obs);if(f>0.88)add(mast);if(f<0.6)add(scaf(214,140,266,204));
    add(`<g class="lab-truck"><rect class="lab-wall" x="352" y="196" width="26" height="12"/><path class="lab-roof" d="M378 200h8l4 5v3h-12Z"/><circle class="lab-wheel" cx="360" cy="210" r="3"/><circle class="lab-wheel" cx="384" cy="210" r="3"/></g>`);
    const crates=Math.round(1+f*4);for(let j=0;j<crates;j++)add(`<rect class="lab-crate" x="${322+j%3*10}" y="${j<3?204:194}" width="9" height="10"/>`);
    for(let j=0;j<Math.round(f*4);j++)add(person(196+j*12,'sci'));}
  /* stage 5: the opening */
  /* the festivities: bunting and a crowd while the opening is prepared and for three days after; the flags stay */
  const fest=S.open?(S.fresh&&!S.lost?1:0):st===4?f:0;
  if(S.open&&(!S.fresh||S.lost))add(`<path class="lab-ink" d="M206 204V170M274 204V170"/><g class="lab-flag"><path class="lab-flagc${S.lost?' enemy':''}" d="M206 171h14l-3 4 3 4h-14Z"/></g><g class="lab-flag"><path class="lab-flagc${S.lost?' enemy':''}" d="M274 171h14l-3 4 3 4h-14Z"/></g>`,S.lost?person(214,'foe')+person(266,'foe'):person(214,'sci')+person(292,''));
  if(S.lost)add(`<path class="lab-tape" d="M150 210H330"/>`);
  if(fest>0){
    if(fest>0.15)add(`<path class="lab-bunt" d="M178 151q15 8 31 0t31 0 31 0 31 0"/>`,[193,224,255,286].map(x=>`<path class="lab-pen" d="M${x} 154l3 6 3-6Z"/>`).join(''));
    if(fest>0.4)add(`<path class="lab-ink" d="M206 204V170M274 204V170"/><g class="lab-flag"><path class="lab-flagc" d="M206 171h14l-3 4 3 4h-14Z"/></g><g class="lab-flag"><path class="lab-flagc" d="M274 171h14l-3 4 3 4h-14Z"/></g>`);
    if(!S.open&&fest>0.55)add(`<path class="lab-ribbon" d="M226 200C234 204 246 204 254 200"/><path class="lab-ribbon" d="M240 202l-3 5M240 202l3 5"/>`);
    const crowd=Math.round(clamp(fest,0,1)*9);for(let j=0;j<crowd;j++)add(person(150+j*(j<5?12:13)+(j>=5?92:0),j%3===0?'sci':''));
  }
  if(S.open)add(tree(150,1),tree(330,1.15),`<path class="lab-path" d="M232 214 224 250M248 214 256 250"/>`);
  /* ── the institutions ── */
  const L=S.l,X=S.xl,xf=S.xf;
  const east=`<rect class="lab-stone" x="300" y="204" width="92" height="10"/><rect class="lab-wall" x="302" y="168" width="86" height="36"/>${wins([310,328,346,364],[174,188],8,11,lit)}<path class="lab-roof" d="M298 168 310 158H380L392 168Z"/>`;
  const west=`<rect class="lab-stone" x="88" y="204" width="92" height="10"/><rect class="lab-wall" x="92" y="168" width="86" height="36"/>${wins([100,118,136,154],[174,188],8,11,lit)}<path class="lab-roof" d="M88 168 100 158H170L182 168Z"/>`;
  const dome=`<rect class="lab-wall" x="226" y="122" width="28" height="12"/><path class="lab-dome" d="M226 122a14 14 0 0 1 28 0Z"/><path class="lab-ink" d="M240 108v-7"/>`;
  const tower=`<rect class="lab-wall" x="394" y="112" width="30" height="102"/>${wins([400,412],[120,134,148,162,176,190],7,9,lit)}<rect class="lab-stone" x="391" y="108" width="36" height="5"/><path class="lab-ink" d="M418 108V88M414 94h8"/><rect class="lab-wall" x="398" y="100" width="10" height="8"/>`;
  const colon=`<rect class="lab-stone" x="178" y="160" width="124" height="6"/>${[184,198,212,226,254,268,282,296].map(x=>`<rect class="lab-col" x="${x-2}" y="166" width="5" height="38"/>`).join('')}<path class="lab-stone" d="M174 160 240 138 306 160Z"/>`;
  const grand=`<rect class="lab-wall" x="214" y="108" width="52" height="26"/>${[220,230,240,250,260].map(x=>`<rect class="lab-col" x="${x-1}" y="111" width="3" height="20"/>`).join('')}<path class="lab-dome${L>=8?' gilt':''}" d="M212 108a28 28 0 0 1 56 0Z"/><rect class="lab-wall" x="235" y="72" width="10" height="9"/><path class="lab-dome${L>=8?' gilt':''}" d="M235 72a5 5 0 0 1 10 0Z"/>`;
  const pav=`<rect class="lab-stone" x="24" y="204" width="68" height="10"/><rect class="lab-wall" x="28" y="178" width="60" height="26"/>${wins([36,52,68],[186],8,11,lit)}<rect class="lab-wall" x="47" y="166" width="22" height="12"/><path class="lab-dome" d="M47 166a11 11 0 0 1 22 0Z"/><path class="lab-ink" d="M58 166l10-9"/>`;
  const flags=[['f1',16],['f2',28],['f3',40]].map(([c,x])=>`<path class="lab-ink" d="M${x} 214v-22"/><path class="lab-flagc ${c}" d="M${x} 193h9v6h-9Z"/>`).join('');
  const glass=`<path class="lab-glass" d="M424 214V176L466 166V214Z"/><path class="lab-ink" d="M434 214V174M445 214V171M456 214V169M424 190H466M424 202H466"/>`;
  const clock=`<rect class="lab-wall" x="231" y="48" width="18" height="60"/><circle class="lab-clock" cx="240" cy="62" r="5.5"/><path class="lab-ink" d="M240 62v-3M240 62l2.5 1.5"/>${wins([236],[76,90],8,9,lit)}<path class="lab-roof${L>=8?' gilt':''}" d="M228 48 240 30 252 48Z"/>`;
  const statue=`<rect class="lab-stone" x="128" y="198" width="14" height="16"/><path class="lab-gold" d="M135 198v-10M131 192h8M135 184a3 3 0 1 1 0.1 0Z"/>`;
  /* each: [level, box for the part rising, its drawing]; drawn back to front */
  const parts=[[7,[228,30,252,108],clock],[1,[298,158,392,214],east],[2,[88,158,182,214],west],[3,[391,88,427,214],tower],[5,[16,157,92,214],pav+flags],[6,[424,166,466,214],glass]];
  for(const [lv,box,draw] of parts){if(L>=lv)add(draw);else if(X===lv)add(rise('x'+lv,box,draw,xf),scaf(box[0]-3,Math.round(box[3]-(box[3]-box[1])*xf)-6,box[2]+3,214));}
  /* the dome of the Academy, then the Grand Academy's colonnade and great dome over it */
  if(L>=4)add(colon,grand);else{if(L>=2)add(dome);else if(X===2)add(rise('x2d',[226,101,254,134],dome,xf));
    if(X===4)add(rise('x4',[174,64,306,204],colon+grand,xf),scaf(206,Math.round(204-140*xf)-6,274,204));}
  if(L>=8)add(statue,`<path class="lab-gold" d="M174 146H306"/>`);else if(X===8)add(rise('x8',[128,184,142,214],statue,xf));
  /* the crane over what is being built */
  const busy=!S.open&&st<4||X>0;
  if(busy){const tgt=!S.open?{x:240,y:st>=3?120:150}:({1:{x:345,y:150},2:{x:135,y:150},3:{x:408,y:96},4:{x:240,y:92},5:{x:58,y:150},6:{x:445,y:156},7:{x:240,y:40},8:{x:135,y:170}}[X]||{x:240,y:120});
    const left=tgt.x<240,mx=left?Math.max(20,tgt.x-60):Math.min(462,tgt.x+70),dir=left?-1:1,ty=Math.max(66,tgt.y-12);
    add(crane(mx,dir,tgt.x,ty));}
  if(S.open&&L>=1)add(tree(90,0.9),tree(470,1));
  return rsLabSvgWrap(P,S,key);
}
function rsLabSvgWrap(P,S,key){
  const what=S.ruin?'The laboratory in ruins, to be rebuilt':S.lost?'The laboratory, held by an enemy':S.plan?'The site chosen for the laboratory, not yet begun':!S.open?`The laboratory under construction, stage ${Math.min(5,S.st+1)} of 5`:S.xl?`The laboratory, with ${rsInstName(S.nat||null,S.xl)} rising beside it`:'The laboratory as it stands';
  /* closer in while there is only the laboratory itself; the whole campus once it grows */
  const vb=S.plan||S.ruin||(S.l===0&&!S.xl)?'60 34 360 188':'0 0 480 250';
  return `<svg class="rs-lab${S.works?' busy':''}" viewBox="${vb}" role="img" aria-label="${esc(what)}">${P.join('')}</svg>`;
}
/* how far the works have got, in a bar of stages and words */
function rsLabProgressHTML(n,now){
  const S=rsLabState(n,now),p=rsOf(n);if(!p||S.plan||S.ruin)return '';
  const seg=(k,N,done,f)=>`<span class="lab-prog" role="img" aria-label="${done} of ${N} stages built${f>0?`, the next ${Math.round(f*100)}% done`:''}">${[...Array(N)].map((_,j)=>`<span class="lab-seg${j<done?' done':j===done&&f>0?' now':''}"><i style="width:${j<done?100:j===done?Math.round(f*100):0}%"></i></span>`).join('')}</span>`;
  const wk=S.works?`The builders are at work: ${fmtDur(S.left)} to go.`:S.mat<1?`Materials ${Math.round(S.mat*100)}% delivered.`:'';
  if(!S.open){const B=rsBuildState(n),all=(S.st+S.f)/5;
    return `<div class="lab-pw"><p class="lab-pt"><b>${Math.round(all*100)}% built</b> <span class="hint">· Stage ${Math.min(5,S.st+1)} of 5${B?': '+esc(B.nm):''}</span></p>${seg('lab',5,S.st,S.f)}${wk?`<p class="hint">${esc(wk)}</p>`:''}</div>`;}
  if(S.xl)return `<div class="lab-pw"><p class="lab-pt"><b>${esc(cap1(rsInstName(n,S.xl)))}: ${Math.round(S.xf*100)}% built</b> <span class="hint">· Stage ${(S.xj|0)+1} of ${S.xN}</span></p>${seg('x',S.xN,S.xj|0,clamp(S.xf*S.xN-(S.xj|0),0,1))}${wk?`<p class="hint">${esc(wk)}</p>`:''}</div>`;
  return `<div class="lab-pw"><p class="lab-pt"><b>Level ${roman(S.l+1)} of IX</b> <span class="hint">· ${esc(cap1(rsInstName(n,S.l)))}</span></p>${seg('l',9,S.l+1,0)}</div>`;
}
/* a Grand Challenge drawn: its silhouette, the stages built solid and the rest in outline */
function rsChSVG(id,s,N){
  const C=RS_CH[id],k=N?s/N:0,parts={
    ring:['<circle cx="60" cy="50" r="34"/>','<circle cx="60" cy="50" r="26"/>','<path d="M26 50h-12M106 50h-12"/>','<rect x="50" y="78" width="20" height="12"/>','<path d="M94 50l10-6"/>'],
    hospital:['<rect x="20" y="40" width="80" height="48"/>','<rect x="44" y="20" width="32" height="20"/>','<path d="M56 26v10M51 31h10"/>','<rect x="30" y="52" width="10" height="12"/><rect x="80" y="52" width="10" height="12"/>','<rect x="54" y="70" width="12" height="18"/>'],
    viaduct:['<path d="M4 40h112"/>','<path d="M14 40a12 12 0 0 1 24 0"/>','<path d="M38 40a12 12 0 0 1 24 0"/>','<path d="M62 40a12 12 0 0 1 24 0"/>','<path d="M86 40a12 12 0 0 1 24 0"/>','<path d="M14 40v48M38 40v48M62 40v48M86 40v48M110 40v48"/>'],
    quad:['<rect x="10" y="60" width="30" height="28"/>','<rect x="80" y="60" width="30" height="28"/>','<rect x="40" y="40" width="40" height="48"/>','<path d="M40 40l20-16 20 16"/>','<rect x="54" y="10" width="12" height="14"/>','<path d="M16 66h18M86 66h18"/>','<path d="M50 52h20M50 64h20"/>','<path d="M4 88h112"/>','<circle cx="60" cy="16" r="3"/>','<path d="M60 4v6"/>'],
    towers:['<rect x="14" y="40" width="20" height="48"/>','<rect x="40" y="16" width="22" height="72"/>','<rect x="68" y="28" width="18" height="60"/>','<rect x="92" y="50" width="16" height="38"/>','<path d="M46 26h10M46 38h10M46 50h10"/>','<path d="M72 38h10M72 50h10"/>','<path d="M4 88h112"/>','<path d="M51 16V6"/>'],
    colonnade:['<path d="M10 88h100"/>','<path d="M14 80h92"/>','<path d="M20 80V40M32 80V40"/>','<path d="M44 80V40M56 80V40"/>','<path d="M68 80V40M80 80V40"/>','<path d="M92 80V40M100 80V40"/>','<path d="M14 40h92"/>','<path d="M14 40 60 16l46 24"/>'],
    monument:['<path d="M10 88h100"/>','<rect x="20" y="78" width="80" height="10"/>','<rect x="30" y="68" width="60" height="10"/>','<rect x="40" y="58" width="40" height="10"/>','<path d="M48 58V30M72 58V30"/>','<path d="M54 58V30M66 58V30"/>','<path d="M44 30h32"/>','<path d="M46 30 60 14l14 16"/>','<path d="M60 14V4"/>','<circle cx="60" cy="4" r="2"/>']
  }[C.sil]||[];
  const m=parts.length,on=Math.round(k*m);
  return `<svg class="rs-chsvg${s>=N?' done':''}" viewBox="0 0 120 92" role="img" aria-label="${esc(C.n)}: ${s} of ${N} stages">${parts.map((d,j)=>`<g class="${j<on?'on':'off'}">${d}</g>`).join('')}</svg>`;
}

/* ── Overview ── */
/* the Overview's land office: what the nation's unspent land credits are worth to the laboratory */
function rsLandHTML(n,now){
  const per=rsLandPer(n),cr=landCredits(n),most=rsLandMost(n),given=rsLandGiven(n)+rsLandGivenCap(n),work=rsActive(n),full=rsCapRate(n);
  const opts=[...new Set([1,4,most].filter(q=>q>=1&&q<=most))].sort((a,b)=>a-b);
  const btn=q=>`<button type="button" class="btn ${q===most?'':'ghost '}sm" data-act="rs-land" data-v="${q}"${work?'':' disabled'}>Sign over ${fmt0(q*per)} · ${fmt0(q)} RC</button>`;
  const none=lcPaused(n)?`Land credit gains are paused, so the ${fmt0(lcStored(n))} stored cannot be signed over. ${lhLink('Land settings')}`
    :`${fmt0(cr)} of the ${per} the land office needs for one Research Credit.`;
  return `<section class="section rs-box"><h2 class="h2">The land office</h2>
    <p class="hint">${full?`${esc(n.name)} can claim no more land (a nation may hold at most ${HEX_MAX.toLocaleString('en-US')} hexes), so the land office pays more for its land credits: ${per} for one Research Credit, instead of ${RS_RULES.lcPer}. The land you hold stays yours.`:`Land credits your nation would rather not spend on the map can be signed over to the laboratory: ${per} land credits for one Research Credit. The land you already hold stays yours.`}</p>
    <dl class="rs-rate"><div><dt>Land credits to spend</dt><dd class="num">${fmt0(cr)}</dd></div><div class="rs-tot"><dt>Worth to the laboratory</dt><dd class="num">${fmt0(most)} RC</dd></div>${given?`<div class="sub"><dt>Signed over so far</dt><dd class="num">${fmt0(given)}</dd></div>`:''}</dl>
    ${opts.length?`<div class="row">${opts.map(btn).join('')}</div>`:`<p class="hint">${none}</p>`}
    ${work?(opts.length&&n.autoLand?'<p class="hint">New credits are spent on the map automatically, so they may be claimed before you sign them over. '+lhLink('Land settings')+'</p>':''):`<p class="hint">${esc(rsIdleWhy(n)||'The laboratory is not at work.')}</p>`}</section>`;
}
function rsOverviewHTML(n,now){
  const p=rsOf(n),b=rsBits(p.k),bal=rsBal(n,now),R=rsRateParts(n,now);
  if(!rsPlaced(n)&&(p.i||p.rz))return `<section class="section rs-box rs-hero"><div class="rs-hero-b"><p class="eyebrow">Rebuilding</p><h2 class="h2">The laboratory must be rebuilt</h2><p>${esc(rsIdleWhy(n))}</p><button type="button" class="btn" data-act="rs-tab" data-v="lab">Choose a site</button></div>${rsLabArt(rsLabState(n,now),'hero')}</section>`;
  if(!rsPlaced(n))return `<section class="section rs-box rs-hero"><div class="rs-hero-b"><p class="eyebrow">The first step</p><h2 class="h2">Found the National Research Laboratory</h2><p>The scientists’ petition has been granted. Choose the city where the laboratory will stand, give it a name, and name its scientific director. Then the builders need materials for five stages, and the inauguration opens the programme with a grant of ${RS_RULES.grants.f} Research Credits.</p><button type="button" class="btn" data-act="rs-tab" data-v="lab">Found the laboratory</button></div>${rsLabArt({plan:true,st:0,f:0,open:false,l:0,xl:0,xf:0},'hero')}</section>`;
  const B=rsBuildState(n);
  const studies=(p.q||[]).map(e=>{const r=RS[e[0]],f=clamp((now-e[1])/Math.max(1,e[2]-e[1]),0,1);return `<li><span class="rs-li">${rsIco(r.ico,20)}</span><span class="rs-lb"><b>${esc(r.n)}</b><span class="hint">${RS_TRACKS[r.k].n}, Tier ${roman(r.t)} · ${e[2]>now?'ready in '+fmtDur(e[2]-now):'ready at the next save'}</span><span class="bar"><i style="width:${(f*100).toFixed(1)}%"></i></span></span>${!e[4]&&e[2]>now?`<button type="button" class="btn ghost sm" data-act="rs-md" data-k="rsFund" data-v="${e[0]}">Hurry · ${mdCost(n,'rsFund')} mandate</button>`:''}</li>`;}).join('');
  const avail=[];if(p.i)for(let i=0;i<RS_N;i++){if(rsHas(b,i))continue;const st=rsState(n,i,now,bal);if(st==='open'||st==='poor')avail.push([i,st,rsPrice(n,i,now)]);}
  avail.sort((x,y)=>(x[1]==='open'?0:1)-(y[1]==='open'?0:1)||x[2]-y[2]);
  const av=avail.slice(0,6).map(([i,st,pr])=>{const r=RS[i];return `<li><span class="rs-li">${rsIco(r.ico,20)}</span><span class="rs-lb"><b>${esc(r.n)}</b><span class="hint">${RS_TRACKS[r.k].n}, Tier ${roman(r.t)} · ${pr} RC${r.h?' · '+fmtDur(rsStudyMs(n,i,now)):''} · ${esc(rsFxParts(r.fx)[0]||'')}</span></span><button type="button" class="btn ${st==='open'?'':'ghost '}sm" data-act="rs-research" data-v="${i}"${st==='open'?'':' disabled'}>${r.h?'Study':'Research'}</button></li>`;}).join('');
  const fr=RSB.from.overview||Infinity,rec=((n.nrx||{}).h||[]).filter(e=>e[1]==='d').slice(0,6).map(e=>{const r=RS[e[2]];return r?`<li><span class="rs-li">${rsIco(r.ico,20)}</span><span class="rs-lb"><b>${esc(r.n)}${e[0]>fr&&rsbTold(e)?' <span class="cz-new rs-new">New</span>':''}</b><span class="hint">${fmtDate(e[0])} · ${esc(rsFxLine(r))}</span></span></li>`:'';}).join('');
  const md=Object.entries(RS_MD).filter(([k])=>k!=='rsFund'&&k!=='rsSpeed').map(([k,[c,nm,d]])=>{const w=rsMdWait(n,k,now),ok=mdOk(n,k,now)&&!w;
    const ctl=k==='rsCommittee'?`<span class="rs-mdb">${RS_TRACKS.map(T=>`<button type="button" class="btn ghost sm" data-act="rs-md" data-k="${k}" data-v="${T.k}"${ok?'':' disabled'}>${T.n}</button>`).join('')}</span>`:`<button type="button" class="btn ghost sm" data-act="rs-md" data-k="${k}"${ok?'':' disabled'}>Order</button>`;
    return `<li><span class="rs-lb"><b>${esc(nm)}</b> <span class="num hint">${mdCost(n,k)} mandate</span><span class="hint">${esc(d)}${w?` Again in ${fmtDur(w)}.`:''}</span></span>${ctl}</li>`;}).join('');
  return `<div class="rs-ov">
    <div class="rs-ov-a">
      ${p.i?'':`<section class="section rs-box"><h2 class="h2">The laboratory is being built</h2><p>${esc(B?`${B.nm}: stage ${B.j+1} of 5. `:'')}Research Credits begin at the inauguration.</p><button type="button" class="btn ghost" data-act="rs-tab" data-v="lab">See the works</button></section>`}
      ${p.i?`<section class="section rs-box"><h2 class="h2">Studies under way</h2>${studies?`<ul class="rs-list">${studies}</ul>`:'<p class="hint">No study is running. Technologies from Tier V on are studied for some hours once paid for, one per track at a time.</p>'}</section>
      <section class="section rs-box"><h2 class="h2">Available now</h2>${av?`<ul class="rs-list">${av}</ul>`:'<p class="hint">Nothing is open to research just now. The research tree shows what each technology waits for.</p>'}<button type="button" class="linkish small" data-act="rs-tab" data-v="tree">Open the research tree</button></section>`:''}
      <section class="section rs-box" id="rs-recent"><h2 class="h2">Recent discoveries</h2>${rec?`<ul class="rs-list">${rec}</ul>`:'<p class="hint">None yet. The first three discoveries cost 2, 3 and 4 Research Credits, and the Founding Research Grant pays for all of them.</p>'}</section>
    </div>
    <div class="rs-ov-b">
      <section class="section rs-box rs-labcard"><div data-labfig="ov">${rsLabArt(rsLabState(n,now),'ov')}${rsLabProgressHTML(n,now)}</div><p class="lbl">${esc(cap1(p.i?rsInstName(n,p.l|0):p.nm||''))}</p><p class="hint">${esc(rsLabPlace(n))}${p.i?` · open since ${fmtDate(p.i)}`:''}${R.idle?` · <b class="dn">${esc(R.idle)}</b>`:''}</p></section>
      ${p.i?`<section class="section rs-box"><h2 class="h2">Research Credits a day</h2><dl class="rs-rate">${R.parts.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd class="num">+${fmtAmt(v)}</dd></div>`).join('')}${R.intl.v?`<div><dt>International cooperation</dt><dd class="num">+${Math.round(R.intl.v*100)}%</dd></div>`:''}${R.dom.v?`<div><dt>${esc(R.dom.parts.map(x=>x[0]).join(', '))}</dt><dd class="num">+${Math.round(R.dom.v*100)}%</dd></div>`:''}${R.ed&&R.ed.v?`<div class="rse-rate${R.ed.v<0?' rse-dn':''}"><dt>Research edicts and laws</dt><dd class="num">${R.ed.v<0?'−':'+'}${Math.round(Math.abs(R.ed.v)*100)}%</dd></div>`:''}${RS_RULES.rk<1?`<div class="rse-dn rs-run"><dt>Laboratory running costs</dt><dd class="num">−${Math.round((1-RS_RULES.rk)*100)}%</dd></div>`:''}<div class="rs-tot"><dt>In all</dt><dd class="num">${fmtAmt(R.v)} RC</dd></div></dl></section>`:''}
      ${p.i?rsLandHTML(n,now):''}
      <section class="section rs-box"><h2 class="h2">Scientific initiatives</h2><p class="hint">Paid for with mandate (you have ${Math.floor(mdNow(n,now))} of ${MD_CAP}).</p><ul class="rs-list rs-mdl">${md}</ul></section>
    </div></div>`;
}
