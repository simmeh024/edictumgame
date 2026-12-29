/* ───────── an edict that asks for a colour (docs/edict-colours.md) ─────────
   A motion with `hue` has a question of its own under its words: a small drawing, what the colour is for, and swatches to
   press. One is chosen from the start, so nothing stands between a player and the vote. What was chosen is named in the
   outcome ({HUE}, {HUE2}: fill, 0040), kept with the decision (its k: answer, 0480) and shown beside it afterwards.
     hue:{pic:'bench',q:'Which colour should every bench be?',d:['bottle']}
       pic    the drawing, a name in game/lazy/edcart.js
       q      the question; for two colours the two things they are for, with ask, the question over them
       d      what is chosen at first: keys of EDC_PAL (0040), or a function of the nation; without it, the flag's own
       s      the swatches instead of the usual twelve
       pt     1 = a pattern too (NU_PAT), drawn on the club's shirt; later = a line for under the result
   S.edc keeps what is chosen while the edict is open: {<edict>: {<motion>: {c:[…], p}}}, S.edcAt which swatches are out. */
LZ_API.edcart=()=>({});
const edcHex=c=>c&&c[0]==='#'?safeColor(c,''):(EDC_PAL[c]||[])[1]||'';
const edcTwo=u=>Array.isArray(u.q);
/* what a motion's question stands at: {c: the colours, p: the pattern} */
function edcHue(n,is,o){
  const u=is.o[o].hue,m=((S.edc||{})[is.id]||{})[o]||{},d=typeof u.d==='function'?u.d(n):null,L=d?[d.a,d.b]:(u.d||[]).map(edcHex),f=ppFlagCols(n),c=[0,1].slice(0,edcTwo(u)?2:1);
  return {c:c.map(i=>safeColor(m.c&&m.c[i],'')||L[i]||safeColor(f[i],'#1D5A3C')),p:u.pt?m.p||d&&d.p||'plain':undefined};
}
const edcMade=(id,o)=>!!((S.edc||{})[id]||{})[o];
/* the vote takes it, and the edict's questions are done with */
function edcTake(n,is,o){const h=edcHue(n,is,o);if(S.edc)delete S.edc[is.id];return h;}
/* who chooses a colour leans to its motion: it is marked, and on a phone the bar is ready to vote for it (S.edPick, edBar) */
function edcSet(id,o,f){S.edPick={id,o};const a=S.edc||(S.edc={}),b=a[id]||(a[id]={}),m=b[o]||(b[o]={c:[]});f(m);}
/* the one question of an edict has its swatches out from the start; of more, those that were asked for */
function edcAt(is){
  const a=S.edcAt;if(a&&a.id===is.id)return a;
  const L=is.o.map((o,i)=>o.hue?i:-1).filter(i=>i>=0);return L.length===1?{id:is.id,o:L[0],s:0}:null;
}
/* the drawing: --a and --b are the colours. Until its file is in there is only the room for it, and the page is drawn again then */
function edcPic(u,h){
  const M=lzMod('edcart'),g=M&&(u.pt?M.kit[h.p]:M.pic[u.pic]);return `<svg viewBox="0 0 160 120" aria-hidden="true">${g||''}</svg>`;
}
const edcVars=c=>`--a:${c[0]};--b:${c[1]||c[0]}`;
const edcDot=c=>`<i class="edc-dot" style="background:${c}"></i>`;
/* the colours of a decision, small, after its line in a list */
const edcDots=k=>Array.isArray(k)&&k.length?`<span class="edc-dots" aria-hidden="true">${k.map(c=>edcDot(safeColor(c,'#888888'))).join('')}</span>`:'';
function edcSwatches(n,is,o,s,h){
  const u=is.o[o].hue,now=h.c[s],seen=new Set(),L=[];
  const add=(c,w)=>{c=safeColor(c,'');if(c&&!seen.has(c)){seen.add(c);L.push([c,w||edcName(c)]);}};
  if(!u.s){const d=typeof u.d==='function'?u.d(n):null;for(const c of d?[d.a,d.b]:(u.d||[]).map(edcHex))add(c);}
  if(!u.s)for(const c of ppFlagCols(n))add(c,edcName(c)+', from your flag');
  for(const k of u.s||Object.keys(EDC_PAL).slice(0,12))add(edcHex(k));
  const own=!seen.has(now),at=`data-o="${o}" data-s="${s}"`;
  return `<div class="edc-sw" role="group" aria-label="${esc(edcTwo(u)?u.q[s]:'Colours')}">${L.map(([c,w])=>`<button type="button" class="edc-s" data-act="edc" ${at} data-c="${c}" aria-pressed="${c===now}" aria-label="${esc(w)}" title="${esc(w)}" style="--c:${c}"></button>`).join('')}<label class="edc-s edc-own${own?' on':''}" title="A colour of your own"${own?` style="--c:${now}"`:''}><input type="color" data-edc="own" ${at} value="${now.toLowerCase()}" aria-label="A colour of your own"></label></div>`;
}
/* under a motion's words, over its button (issueView, 0450) */
function edcPick(n,is,o){
  const u=is.o[o].hue,h=edcHue(n,is,o),two=edcTwo(u),A=edcAt(is),at=A&&A.o===o?A.s:-1,one=!two&&!u.pt&&is.o.filter(x=>x.hue).length===1,id=`edc-q-${o}`;
  const slot=(c,s)=>{const w=`${edcDot(c)}<span>${two?`<b>${esc(u.q[s])}</b> `:''}<span class="edc-w">${esc(edcName(c))}</span></span>`;
    return one?`<span class="edc-now" role="status">${w}</span>`:`<button type="button" class="edc-now" data-act="edc-at" data-o="${o}" data-s="${s}" aria-expanded="${at===s}">${w}<span class="edc-ch">${at===s?'Done':'Change'}</span></button>`;};
  const pt=u.pt&&at>=0?`<div class="edc-pt" role="group" aria-label="Pattern">${Object.entries(NU_PAT).map(([k,x])=>`<button type="button" class="edc-p" data-act="edc-p" data-o="${o}" data-p="${k}" aria-pressed="${k===h.p}">${x[0]}</button>`).join('')}</div>`:'';
  return `<div class="edc${two?' edc-two':''}" role="group" aria-labelledby="${id}" data-edc-o="${o}" style="${edcVars(h.c)}"><span class="edc-pic" aria-hidden="true">${edcPic(u,h)}</span><div class="edc-b"><p class="edc-q" id="${id}">${esc(two?u.ask||'Choose the colours':u.q)}</p><div class="edc-nows">${h.c.map(slot).join('')}</div>${at>=0?edcSwatches(n,is,o,at,h)+pt:''}</div></div>`;
}
/* under the outcome: what was decided, in its colours (resultView, 0450) */
function edcDone(r,is){
  const u=is.o[r.o]&&is.o[r.o].hue;if(!u)return '';
  return `<div class="edc edc-done${edcTwo(u)?' edc-two':''}" style="${edcVars(r.k)}"><span class="edc-pic" aria-hidden="true">${edcPic(u,{c:r.k,p:r.kp})}</span><div class="edc-b"><p class="edc-q">You decided</p><div class="edc-nows">${r.k.map((c,s)=>`<span class="edc-now">${edcDot(c)}<span>${edcTwo(u)?`<b>${esc(u.q[s])}</b> `:''}<span class="edc-w">${esc(edcName(c))}</span></span></span>`).join('')}</div>${u.later?`<p class="hint">${esc(u.later)}</p>`:''}</div></div>`;
}
const edcBack=q=>{const b=document.querySelector(q);if(b)b.focus({preventScroll:true});};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('.edc [data-act]'),a=el&&el.dataset.act,id=S.openIssue;if(!el||!id||!ISSUE_BY_ID[id])return;const o=+el.dataset.o,s=+el.dataset.s;
  if(a==='edc'){edcSet(id,o,m=>{m.c[s]=el.dataset.c;});render();edcBack(`.edc [data-act="edc"][data-o="${o}"][data-c="${el.dataset.c}"]`);}
  else if(a==='edc-p'){edcSet(id,o,m=>{m.p=el.dataset.p;});render();edcBack(`.edc [data-act="edc-p"][data-o="${o}"][data-p="${el.dataset.p}"]`);}
  else if(a==='edc-at'){const A=edcAt(ISSUE_BY_ID[id]);S.edcAt=A&&A.o===o&&A.s===s?{id,o:-1,s:0}:{id,o,s};render();edcBack(`.edc [data-act="edc-at"][data-o="${o}"][data-s="${s}"]`);}
});
/* a colour of the player's own: while it is being looked for only the drawing and its name follow, and the page is drawn
   again when it is found, so the browser's own colour window stays open */
const edcOwn=e=>{const el=e.target.closest&&e.target.closest('.edc [data-edc="own"]'),id=S.openIssue;if(!el||!id||!ISSUE_BY_ID[id]||!safeColor(el.value,''))return null;
  const o=+el.dataset.o,s=+el.dataset.s;edcSet(id,o,m=>{m.c[s]=safeColor(el.value,'');});return {el,id,o,s};};
document.addEventListener('input',e=>{
  const x=edcOwn(e);if(!x)return;const box=x.el.closest('.edc'),is=ISSUE_BY_ID[x.id],h=edcHue(S.nation,is,x.o),w=box.querySelectorAll('.edc-now')[x.s];
  box.setAttribute('style',edcVars(h.c));
  if(w){w.querySelector('.edc-dot').style.background=h.c[x.s];w.querySelector('.edc-w').textContent=edcName(h.c[x.s]);}
});
document.addEventListener('change',e=>{const x=edcOwn(e);if(x){render();edcBack(`.edc [data-edc="own"][data-o="${x.o}"]`);}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.EDC=()=>({EDC_PAL,ISSUES,ISSUE_BY_ID,edcName,edcHue,edcPick,edcDone,edcSet});}catch(e){}
