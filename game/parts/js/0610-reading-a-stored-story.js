/* ── reading a stored story: bounded, known values only, and a record that cannot be read is not guessed at ── */
const wsStr=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
function wsFactsNorm(x){
  const o={};if(!x||typeof x!=='object'||Array.isArray(x))return o;
  for(const k of Object.keys(WS_FACTS))if(WS_FACTS[k].includes(x[k]))o[k]=x[k];
  if(Number.isInteger(x.tr)&&x.tr)o.tr=clamp(x.tr,-3,3);
  return o;
}
/* one resolved letter: o its answer (0 to 2), -1 filed unanswered, -2 answered before this record began (lost detail);
   f and b the family and bands it arrived under; t when; x the ruling as recorded; n its title */
function wsRec(r){
  if(!r||typeof r!=='object'||!Number.isInteger(r.o)||r.o<-2||r.o>2)return null;
  return {o:r.o,f:WS_FAMS.includes(r.f)?r.f:'',b:/^[0-2]{3}$/.test(r.b)?r.b:'',t:Number.isFinite(r.t)&&r.t>0?r.t:0,x:wsStr(r.x,240),n:wsStr(r.n,60)};
}
function wsCtxNorm(c,k){
  if(!c||typeof c!=='object'||c.v!==1||c.k!==k||!WS_FAMS.includes(c.f)||!/^[0-2]{3}$/.test(c.b))return null;
  if(!Array.isArray(c.h)||c.h.length!==k||!c.h.every(o=>Number.isInteger(o)&&o>=-2&&o<=2))return null;
  const hf=Array.isArray(c.hf)&&c.hf.length===k?c.hf.map(f=>WS_FAMS.includes(f)?f:''):Array(k).fill('');
  return {v:1,k,f:c.f,b:c.b,p:Array.isArray(c.p)?WS_POL.filter(p=>c.p.includes(p)):[],x:wsFactsNorm(c.x),h:c.h.slice(),hf,g:WS_FAMS.includes(c.g)?c.g:'',r:wsRealNorm(c.r)};
}
/* a record without a story (an older nation, or one saved by an older copy of the game): which letters its own
   record shows were already resolved, so none arrives twice. The seen-edict list keeps every letter answered or
   vetoed; the recent decisions say how, while they still hold it */
function wsRecover(n){
  const seen=new Set(Array.isArray(n.iseen)?n.iseen:[]),ans=Array.isArray(n.answered)?n.answered:[];let last=-1;
  WS_IDS.forEach((id,k)=>{const is=ISSUE_BY_ID[id];if((is&&seen.has(is.no))||ans.some(a=>a.id===id))last=k;});
  const out=[];for(let k=0;k<=last;k++){const a=ans.filter(a=>a.id===WS_IDS[k]).pop();out.push(a?{o:clamp(a.o,-1,2),f:'',b:'',t:a.t||0,x:wsStr(a.fx,240),n:''}:{o:-2,f:'',b:'',t:0,x:'',n:''});}
  return out;
}
/* The count of enacted edicts (e) starts, for a nation older than the letters, from the best lifetime record it has:
   the larger of its decision count (n.dec) and its tally of enacted edicts (tly.iss). Both count every choice made
   since they were introduced and began from the recent history (at most 80) of older nations, so they can only
   undercount: the letters may arrive later than earned, never earlier. Letters already answered are taken off. */
function wsNorm(raw,n){
  const ok=!!raw&&typeof raw==='object'&&!Array.isArray(raw)&&raw.v===1,c=[];
  if(ok&&Array.isArray(raw.c))for(const r of raw.c.slice(0,WS_N)){const o=wsRec(r);if(!o)break;c.push(o);}
  if(!ok)c.push(...wsRecover(n));
  const life=Math.max(0,Math.floor(Number.isFinite(n.dec)?n.dec:0),Math.floor(tallyOf(n,'iss'))),fall=Math.max(0,life-c.filter(r=>r.o!==-1).length);
  const w={v:1,e:ok&&Number.isInteger(raw.e)&&raw.e>=0&&raw.e<=1e7?raw.e:fall,c,x:wsFactsNorm(ok?raw.x:null)};
  if(ok&&(raw.m==='l'||raw.m==='r'))w.m=raw.m;else if(!ok&&(life||c.length))w.m=c.length?'r':'l';
  /* n2: the player has been told that Act II follows (when letter 8 was resolved, or once for a story finished before it) */
  if(ok&&raw.n2===1)w.n2=1;
  /* n3: the same for Act III (told when letter 16 was resolved, or once for a story that finished Act II before it) */
  if(ok&&raw.n3===1)w.n3=1;
  if(c.length>=WS_N)w.d=1;
  return w;
}
NORM_HOOKS.push((n,d)=>{
  const own=!!(d&&d.ws);n.ws=wsNorm(d&&d.ws,n);
  /* the letter on the desk keeps the context it arrived with; one that cannot be read, or is not the letter the
     story waits for, leaves the desk, and the next letter arrives at a later slot */
  const src=Array.isArray(d&&d.inbox)?d.inbox:[],next=n.ws.c.length;let held=false;
  n.inbox=n.inbox.filter(x=>{const k=wsK(x.id);if(k<0)return true;
    const raw=src.find(y=>y&&y.id===x.id&&y.at===x.at),c=wsCtxNorm(raw&&raw.ws,k);
    if(held||k!==next||!c)return false;held=true;x.ws=c;return true;});
  /* the land the letters brought, in the shared half so that every player counts it (5 per answered letter in Act I,
     10 in Act II, 12 in Act III: a total no set of answered letters could bring is not believed), which letters were
     answered (n.wsm, one bit each), and when the story was finished (n.wsf: the Act III rewards and the region's line) */
  const l=own?wsLand(n):Number.isInteger(d&&d.wsl)&&d.wsl>0&&WS_LAND_OK.has(d.wsl)?d.wsl:0;if(l)n.wsl=l;else delete n.wsl;
  const m=own?wsMask(n):Number.isInteger(d&&d.wsm)&&d.wsm>0&&d.wsm<2**WS_N?d.wsm:0;if(m)n.wsm=m;else delete n.wsm;
  const f=own?wsDoneAt(n,d&&d.wsf):Number.isInteger(d&&d.wsf)&&d.wsf>=WS_ACT3_FROM?d.wsf:0;if(f)n.wsf=f;else delete n.wsf;
});

/* ── delivery: through the normal edict clock, one letter at a time ──
   A letter takes an ordinary arrival slot: nothing is evicted, a full desk or a holiday simply has no slot, and the
   letter stays earned until one comes. A follow-up whose time has come goes first. */
function wsChainDue(m){const at=m.issueClock;return (m.chain||[]).some(c=>c.at<=at&&ISSUE_BY_ID[c.id]&&!m.inbox.some(x=>x.id===c.id)&&safeReq(ISSUE_BY_ID[c.id],m));}
nextEntry=(f=>function(m){
  if(wsDue(m)&&!wsChainDue(m)){const k=m.ws.c.length;return {id:WS_IDS[k],at:m.issueClock,ws:wsCtx(m,k)};}
  return f.apply(this,arguments);
})(nextEntry);

/* ── counting and resolving, at every commit: new decisions since the last record ──
   An enacted edict (not a letter, not a veto) adds one to e. A letter answered or vetoed is resolved with the context
   it arrived with: its answer's facts (or a veto's), Mara's trust, and the ruling as recorded. A letter that is not
   the one the story waits for (a stale copy) changes nothing. Runs before the other hooks, so the keepsake a letter
   brings is already counted when the record of unlocks is written. */
let WS_ACT=null;
function wsResolve(w,k,a,c){
  if(k!==w.c.length)return null;
  c=c&&c.k===k?c:null;
  const v=c?wsVariant(c):null;
  if(a.o>=0)w.x=wsApply(w.x,v&&v.o[a.o]?v.o[a.o].s:{});
  else{w.x=wsApply(w.x,WS_STORY.dis[k]);w.x.tr=clamp((w.x.tr||0)-1,-3,3);if(!w.x.tr)delete w.x.tr;}
  w.c.push({o:a.o,f:c?c.f:'',b:c?c.b:'',t:a.t,x:wsStr(a.fx,240),n:v?wsStr(wsDsl(v.t,c),60):''});
  const yes=w.c.filter(r=>r.o!==-1).length;
  if(w.c.length===WS_ACT1){w.n2=1;return `Letters from Willow Street: Act I is complete, with ${yes} of eight letters answered. Mara Bell writes again after ${fmt0(WS_AT[WS_ACT1])} enacted edicts, with Act II.`;}
  if(w.c.length===WS_ACT2){w.n3=1;return `Letters from Willow Street: Act II is complete, with ${yes} of sixteen letters answered. Act III, eight letters from Willow Street and its neighbours, begins after ${fmt0(WS_AT[WS_ACT2])} enacted edicts.`;}
  if(w.c.length<WS_N)return null;
  w.d=1;
  return `Letters from Willow Street: the correspondence is complete, with ${yes} of twenty-four letters answered. The whole file is on the Edicts page, and the Willow Street office and the Music hall style are yours.`;
}
/* when the story was finished (n.wsf, shared): the time the last letter was resolved, kept once set */
const WS_ACT3_FROM=Date.UTC(2026,11,14);
function wsDoneAt(n,was){const w=wsOf(n);if(!w||!w.d)return 0;if(Number.isInteger(was)&&was>=WS_ACT3_FROM)return was;const t=Math.round(+(w.c[WS_N-1]||{}).t||0);return t>=WS_ACT3_FROM?t:0;}
/* the Act III rewards (the Willow Street office, the Music hall style): every nation that finished the story, read from the shared half */
function wsAct3Done(n){return !!n&&!n.npc&&Number.isInteger(n.wsf)&&n.wsf>=WS_ACT3_FROM;}
/* the note for a story that finished Act I before Act II existed, once */
const WS_BRIDGE=()=>`Letters from Willow Street: Mara Bell has more to say. Act II, eight more letters, begins after ${fmt0(WS_AT[WS_ACT1])} enacted edicts, and each answer brings ${WS_LAND2} land credits and a keepsake.`;
/* and for a story that finished Act II before Act III existed, once */
const WS_BRIDGE3=()=>`Letters from Willow Street: the street has more to say. Act III, eight more letters, begins after ${fmt0(WS_AT[WS_ACT2])} enacted edicts, and each answer brings ${WS_LAND3} land credits and a keepsake.`;
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  if(!wsOf(n))n.ws=wsNorm(null,n);
  const out=[],same=!!old&&old.founded===n.founded&&old.seed===n.seed;
  if(same){
    /* the decisions already in the last record, counted, so that two with the same time and edict are each counted once */
    const sig=a=>a.t+'|'+a.id+'|'+a.o,had=new Map();for(const a of old.answered||[])had.set(sig(a),(had.get(sig(a))||0)+1);
    let w=null;const W=()=>w||(w=n.ws={...n.ws,c:n.ws.c.slice(),x:{...n.ws.x}});
    for(const a of n.answered||[]){const h=had.get(sig(a));if(h){had.set(sig(a),h-1);continue;}const k=wsK(a.id);
      if(k<0){if(a.o>=0&&!/^(mc|rsl)-/.test(a.id))W().e++;continue;}
      const c=WS_ACT&&WS_ACT.id===a.id?WS_ACT.ctx:((old.inbox||[]).find(x=>x.id===a.id)||{}).ws||wsCtx(old,k);
      const t=wsResolve(W(),k,a,c);if(t)out.push(t);}
  }
  if(n.ws.c.length>=WS_ACT1&&!n.ws.n2){n.ws={...n.ws,n2:1};out.push(WS_BRIDGE());}
  if(n.ws.c.length>=WS_ACT2&&!n.ws.n3){n.ws={...n.ws,n3:1};out.push(WS_BRIDGE3());}
  const l=wsLand(n);if(l)n.wsl=l;else delete n.wsl;
  const m=wsMask(n);if(m)n.wsm=m;else delete n.wsm;
  const f=wsDoneAt(n,n.wsf);if(f)n.wsf=f;else delete n.wsf;
  return out;
});

/* ── the text: a letter, its three answers and what came of them, from the frozen context alone ── */
/* the writer's own lines (WS_VOICE): after a change of government, after an unanswered letter, after a restrictive answer */
function wsVoiceOf(k,f){
  const S0=WS_STORY,V=S0.voice||{},v=WS_VOICE(k);
  if(v==='mara')return {trans:S0.trans[f],after:S0.after,tail:S0.tail};
  if(v==='ada')return {trans:S0.transAda,after:S0.afterAda,tail:S0.tailAda};
  if(v==='mara3')return {trans:S0.trans[f],after:V.mara3.after,tail:S0.tail};
  if(v==='ada3')return {trans:V.ada3.trans,after:V.ada3.after,tail:S0.tailAda};
  return V[v];
}
function wsLetter(c){
  const S0=WS_STORY,v=wsVariant(c),D=t=>wsDsl(t,c),out=[],VL=wsVoiceOf(c.k,c.f);
  if(c.g&&c.g!==c.f)out.push(VL.trans.replace('{WSOLD}',S0.house[c.g]));
  if(c.h.length&&c.h[c.h.length-1]===-1)out.push(VL.after[c.h.filter(o=>o===-1).length>=3?1:0]);
  const body=D(v.q).split(/\n\n+/).filter(Boolean),bd=S0.band[c.k];
  const band=[bd.c[+c.b[0]],bd.e[+c.b[1]],bd.p[+c.b[2]],...S0.pol.filter(([p,k])=>k===c.k&&c.p.includes(p)).map(x=>x[2])].map(D).filter(Boolean).join(' ');
  /* the band paragraph goes before her last paragraph, which is her request */
  if(band){if(body.length>1)body.splice(body.length-1,0,band);else body.push(band);}
  return {to:D(v.to||wsFam(c.f).to),paras:out.concat(body),sign:(S0.sign.find(([q])=>!q||wsCond(q,c))||['','Yours sincerely,'])[1]};
}
function wsOutcome(c,o){const v=wsVariant(c),x=v.o[o];return x?wsDsl(x.r,c)+(x.k==='r'?' '+wsVoiceOf(c.k,c.f).tail[+c.b[0]]:''):'';}
/* the answers the decision process applies: the frozen version's effects, plus the letter's index for its rewards */
function wsOptions(c){return wsVariant(c).o.map((o,i)=>({t:'{WS'+(i+1)+'}',fx:'{WSX'+(i+1)+'}',e:Object.assign({},o.e,{wsk:c.k})}));}
function wsPiece(c,k){
  if(!c)return k==='T'?'A letter from Willow Street':k==='Q'?'A letter from Mara Bell, of number fourteen, Willow Street.':k[0]==='X'?'a letter from Willow Street has been answered':'Answer the letter';
  const v=wsVariant(c);
  if(k==='T')return wsDsl(v.t,c);if(k==='Q')return wsLetter(c).paras.join(' ');
  return k[0]==='X'?wsDsl(v.o[+k[1]-1].fx,c):wsDsl(v.o[+k-1].t,c);
}
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&t.indexOf('{WS')>=0){const c=x&&x.ws;t=t.replace(/\{WS(T|Q|[123]|X[123])\}/g,(m,k)=>wsPiece(c,k));}
  return f.call(this,t,n,x);})(fill);

/* ── deciding: the frozen answers go through the ordinary decision process ── */
answer=(f=>function(id,o){
  const k=wsK(id);if(k<0||!S.nation)return f.apply(this,arguments);
  const ent=syncInbox(S.nation,Date.now()).inbox.find(x=>x.id===id);
  if(!ent||!ent.ws)return;
  const is=ISSUE_BY_ID[id],keep=is.o;is.o=wsOptions(ent.ws);WS_ACT={id,ctx:ent.ws};
  try{const r=f.apply(this,arguments);if(S.result&&S.result.id===id)S.result.ctx=Object.assign({},S.result.ctx,{ws:ent.ws});return r;}
  finally{is.o=keep;WS_ACT=null;}
})(answer);
/* a veto files the letter unanswered: the story goes on, and remembers */
dismiss=(f=>function(id){
  if(wsK(id)<0||!S.nation)return f.apply(this,arguments);
  const now=Date.now(),n=clone(syncInbox(S.nation,now)),ent=n.inbox.find(x=>x.id===id);if(!ent)return;
  WS_ACT={id,ctx:ent.ws};
  try{markSeen(n,id);if(deskN(n.inbox)>=edictCapAt(now))n.issueClock=now;n.inbox=n.inbox.filter(x=>x.id!==id);
    n.answered.push({id,o:-1,t:now,fx:''});n.answered=n.answered.slice(-80);commit(n);}
  finally{WS_ACT=null;}
  S.openIssue=null;render();window.scrollTo(0,0);
  const k=wsK(id);toast(k===WS_N-1?`Filed unanswered. ${wsBy(k)} will not hear back, and the record will show it.`:k<WS_ACT2?`Filed unanswered. ${wsBy(k)} will not hear back, and her next letter will remember it.`:`Filed unanswered. ${wsBy(k)} will not hear back, and the next letter from Willow Street will remember it.`);
})(dismiss);
/* each answered letter brings land credits (counted from the story, so never twice) and a keepsake for Customise */
geoAfter=(f=>function(n,opt,ent,now){const notes=f.apply(this,arguments)||[],e=opt&&opt.e;
  if(e&&Number.isInteger(e.wsk)&&WS_KEEP[e.wsk]&&n&&!n.npc)notes.push(['Willow Street',`${wsLandAt(e.wsk)} land credits to spend on the map, and new in Customise: ${achUnlockWords(WS_KEEP[e.wsk])}.`]);
  return notes;})(geoAfter);
landEarned=(f=>function(n){return f.apply(this,arguments)+(n&&Number.isInteger(n.wsl)?n.wsl:0);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+(n&&Number.isInteger(n.wsl)?n.wsl:0);})(earnedAt);
UNLOCK_SOURCES.push({earned:n=>{const w=wsOf(n);return w?w.c.map((r,k)=>r.o>=0?WS_KEEP[k]:'').filter(Boolean):[];},
  how:id=>{const k=WS_KEEP.indexOf(id);return k<0?null:`Answer letter ${roman(k+1)} from Willow Street, which arrives after ${fmt0(WS_AT[k])} enacted edicts.`;}});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='ws'?{label:'See the letters',view:'issues',target:'.ws-strip'}:f.apply(this,arguments);})(uxUnlockInfo);
achUnlockWords=(f=>u=>{const U=UNLOCKS[u];if(!U)return '';return U.k==='motto'?`the ${U.n.toLowerCase()} frame for your motto`:U.k==='pin'?`the ${U.n.toLowerCase()} over your capital on the map`:f(u);})(achUnlockWords);

/* ── the Edicts desk: where the story stands, the letter itself, and what came of the answer ── */
const wsActOf=k=>k>=WS_ACT2?' · Act III':k>=WS_ACT1?' · Act II':'';
function wsFileHTML(n,upto){
  const w=wsOf(n);if(!w||!w.c.length)return '';
  return `<ol class="ws-file">${w.c.slice(0,upto).map((r,i)=>`<li><span class="ws-fn" aria-hidden="true">${roman(i+1)}</span><span class="ws-fb"><b>${esc(r.n||'Letter '+roman(i+1))}</b> <span class="ws-fo">${r.o===-1?'Filed unanswered':'Answered'}${r.f?' · '+esc(cap1(WS_STORY.house[r.f])):''}</span>${r.x?`<span class="ws-fx">${esc(cap1(r.x))}${/[.!?…]$/.test(r.x)?'':'.'}</span>`:''}</span></li>`).join('')}</ol>`;
}
function wsStrip(n,v,now){
  const w=wsOf(n);if(!w||n.npc||(!w.c.length&&typeof pgGuided==='function'&&pgGuided(n)))return '';
  const k=w.c.length,desk=v.inbox.find(x=>wsK(x.id)>=0),word=r=>r?(r.o===-1?'filed':'answered'):'';
  const dot=i=>{const r=w.c[i];return `<i class="${r?(r.o===-1?'no':'on'):i===k&&desk?'cur':''}"></i>`;},
    dots=[[0,WS_ACT1],[WS_ACT1,WS_ACT2],[WS_ACT2,WS_N]].map(([a,b])=>`<span class="ws-act">${WS_AT.slice(a,b).map((x,i)=>dot(i+a)).join('')}</span>`).join(''),
    label=WS_AT.map((a,i)=>`letter ${i+1} ${word(w.c[i])||(i===k&&desk?'on your desk':'to come')}`).join(', ');
  let msg;
  const of=`of ${roman(WS_N)}`,yes=w.c.filter(r=>r.o!==-1).length,
    act1=desk?'':k===WS_ACT1?`Act I is complete, with ${yes} of eight letters answered. Act II: `:k===WS_ACT2?`Act II is complete, with ${yes} of sixteen letters answered. Act III: `:'';
  if(w.d){msg=`All twenty-four letters from Willow Street have arrived: ${yes} answered, ${WS_N-yes} filed unanswered. The correspondence is in the record, and the Willow Street office and the Music hall style are yours.`;}
  else if(desk){const more=[];for(let j=k+1;j<WS_N&&w.e>=WS_AT[j];j++)more.push(roman(j+1));
    msg=`Letter ${roman(k+1)} ${of} is on your desk.`+(more.length?` ${more.length===1?'Letter '+more[0]+' is':'Letters '+list(more)+' are'} already earned and will follow one at a time, at your usual pace.`:k+1<WS_N?` Next letter at ${fmt0(WS_AT[k+1])} enacted edicts.`:' It is the last.');}
  else if(w.e>=WS_AT[k])msg=`${act1}Letter ${roman(k+1)} ${of} is earned. It arrives ${deskN(v.inbox)>=edictCapAt(now)?'once your desk has room':awayOn(n,now)?'after your holiday':'with your next edict'}.`;
  else msg=`${act1}${act1?'the next':'Next'} letter at ${fmt0(WS_AT[k])} enacted edicts. You have enacted ${fmt0(w.e)}.`;
  return `<section class="ws-strip" aria-labelledby="ws-h"><p class="eyebrow" id="ws-h">Citizen story · Letters from Willow Street${w.d?'':wsActOf(k)}</p>
    <p class="ws-strip-t"><span class="ws-dots" role="img" aria-label="${esc(cap1(label))}">${dots}</span><span>${msg}</span></p>
    ${w.m==='l'&&!w.c.length?'<p class="hint">Counted from the decisions on your record when the letters began.</p>':''}
    ${w.c.length?`<details class="ws-more"${w.d?' open':''}><summary>The correspondence so far</summary>${wsFileHTML(n,WS_N)}</details>`:''}</section>`;
}
issuesView=(f=>function(v,now){
  let h=f.apply(this,arguments);const n=S.nation;if(!wsOf(n))return h;
  const x=v.inbox.find(e=>wsK(e.id)>=0);
  if(x){const k=wsK(x.id),re=new RegExp(`(data-id="${x.id}" data-at="${x.at}"><span class="edict-tags">)([\\s\\S]*?<span class="form-code">)Edictum [^·<]*`);
    h=h.replace(re,(m,a,b)=>`${a}<span class="edict-story">Citizen story · Letter ${roman(k+1)} of ${roman(WS_N)}</span>${b}From ${wsBy(k)}, ${wsAddr(k,'',x.ws).filter(Boolean).join(', ')} `);}
  const s=wsStrip(n,v,now||Date.now());
  return s?h.replace('<div class="issue-meta">',()=>s+'<div class="issue-meta">'):h;
})(issuesView);
function wsLetterHTML(n,x){
  const c=x.ws,L=wsLetter(c),F=t=>esc(fill(t,n,x));
  const by=wsBy(c.k);
  return `<div class="ws-letter"><p class="ws-addr">${by}<br>${wsAddr(c.k,n.capital,c).map(esc).join('<br>')}</p><p class="ws-to">${F(L.to)}</p>${L.paras.map(p=>`<p>${F(p)}</p>`).join('')}<p class="ws-sign">${esc(L.sign)}<span class="ws-name">${by}</span></p></div>`;
}
function wsRecapHTML(n,k){
  const w=wsOf(n),r=w&&w.c[k-1];if(!r)return '';
  const said=r.o===-1?'You filed it unanswered.':r.x?'Your ruling: '+cap1(r.x)+(/[.!?…]$/.test(r.x)?'':'.'):'Answered before this record of the correspondence began.';
  return `<span class="issue-recap ws-recap" role="note"><span class="issue-recap-from">Letter ${roman(k)}${r.n?', “'+esc(r.n)+'”':''}</span><span>${esc(said)}</span></span>`;
}
issueView=(f=>function(v){
  const id=S.openIssue,k=wsK(id),x=k>=0&&v.inbox.find(e=>e.id===id),n=S.nation;
  if(!x||!x.ws||!n)return f.apply(this,arguments);
  const was=x.ws.f!==fdFam(n)?`<p class="hint ws-gov">This letter was addressed to ${esc(WS_STORY.house[x.ws.f])}, before your change of government. It is decided as it arrived.</p>`:'';
  const file=k===WS_ACT1-1||k===WS_ACT2-1||k===WS_N-1?`<details class="ws-more"><summary>${k===WS_N-1?'The Willow Street file: the twenty-three letters before this one':k===WS_ACT2-1?'The Bell family’s file: the fifteen letters before this one':'Mara Bell’s file: the seven letters before this one'}</summary>${wsFileHTML(n,k)}</details>`:'';
  const who=k===WS_N-1?'The story ends here, and the record remembers.':k===WS_ACT2-1?'Act II ends here, and the street remembers.':`The story goes on, and ${wsBy(k)} remembers.`;
  return f.apply(this,arguments)
    .replace(/<p class="form-code">[\s\S]*?<\/p>/,()=>`<p class="form-code">Letter ${roman(k+1)} of ${roman(WS_N)}${wsActOf(k)} · Letters from Willow Street · ${esc(chamberOf(n).house)} of ${esc(n.name)} · ${annoOf(n)}</p>`)
    .replace(/<p class="issue-q">[\s\S]*?<\/p>/,()=>was+wsRecapHTML(n,k)+wsLetterHTML(n,x)+file)
    .replace(/<div class="issue-foot">[\s\S]*?<\/div>/,()=>`<div class="issue-foot"><button class="btn ghost" data-act="dismiss" data-id="${id}" aria-label="Veto: file this letter unanswered">Veto</button><span class="hint">A veto files the letter unanswered. ${who} An answer brings ${wsLandAt(k)} land credits and ${esc(achUnlockWords(WS_KEEP[k]))} for Customise.</span></div>`);
})(issueView);
resultView=(f=>function(){
  const r=S.result,k=r?wsK(r.id):-1,n=S.nation;
  /* the decision process draws the result before answer() returns: the letter's context is attached here then */
  if(k>=0&&!(r.ctx&&r.ctx.ws)&&WS_ACT&&WS_ACT.id===r.id)r.ctx=Object.assign({},r.ctx,{ws:WS_ACT.ctx});
  const c=k>=0&&r.ctx&&r.ctx.ws;
  if(k<0||!c||!n)return f.apply(this,arguments);
  const w=wsOf(n),next=w&&!w.d&&w.c.length<WS_N?`<p class="hint ws-next">${w.c.length===WS_ACT1?'That ends Act I. Act II, eight more letters, follows. ':w.c.length===WS_ACT2?'That ends Act II. Act III, eight more letters, follows. ':''}${w.e>=WS_AT[w.c.length]?`Letter ${roman(w.c.length+1)} is already earned, and arrives at a coming edict slot.`:`Next letter at ${fmt0(WS_AT[w.c.length])} enacted edicts. You have enacted ${fmt0(w.e)}.`}</p>`:w&&w.d?'<p class="hint ws-next">That was the last letter. The whole correspondence is on the Edicts page.</p>':'';
  return f.apply(this,arguments)
    .replace(/<p class="form-code">[\s\S]*?<\/p>/,()=>`<p class="form-code">Letter ${roman(k+1)} of ${roman(WS_N)} · ${esc(chamberOf(n).form)} · ${annoOf(n,r.t)}, ${fmtTime(r.t)}</p>`)
    .replace(/(<p class="result-fx">[\s\S]*?<\/p>)/,m=>`${m}<div class="ws-out"><h2 class="lbl-h">From Willow Street</h2><p>${esc(fill(wsOutcome(c,r.o),n,{ws:c}))}</p>${next}</div>`);
})(resultView);

/* ── the keepsakes: a stamp, a loaf for the flag, cobblestones, a crayon frame and a lamp over the capital ── */
czStampArt=(f=>function(s){return s==='s-received'?'<span class="cz-enx cz-enx-rec">Received<span>with thanks</span></span>':f.apply(this,arguments);})(czStampArt);
function wsLoaf(c,d,flat){
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w}" stroke-linecap="round"/>`;
  return czSil([['M12,66C12,40 30,27 50,27C70,27 88,40 88,66C88,72 84,75 78,75H22C16,75 12,72 12,66Z',0]],c,d,flat)+L('M33,42L41,60',3.4)+L('M48,37L56,57',3.4)+L('M63,42L69,58',3.4);
}
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-loaf')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${wsLoaf(col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-cobble')return f.apply(this,arguments);
  const id='czp'+(++czSeq),R=(x,y)=>`<rect x="${x}" y="${y}" width="21" height="13" rx="5.5"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><defs><pattern id="${id}" width="50" height="34" patternUnits="userSpaceOnUse">${R(2,2)+R(27,2)+R(-10.5,19)+R(14.5,19)+R(39.5,19)}</pattern></defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/></g></svg>`;
})(czPatSVG);
CZ_FR['f-crayon']=[16,16,268];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-crayon')return f.apply(this,arguments);
  const r=rng(hash('crayon')),q=v=>(+v).toFixed(1),line=(i,col)=>{const pts=[],j=()=>(r()-.5)*2.4;
    for(const [x0,y0,x1,y1] of [[i,i,300-i,i],[300-i,i,300-i,H-i],[300-i,H-i,i,H-i],[i,H-i,i,i]])for(let s=0;s<8;s++){const t=s/8;pts.push(q(x0+(x1-x0)*t+j())+','+q(y0+(y1-y0)*t+j()));}
    return `<path d="M${pts.join('L')}Z" fill="none" stroke="${col}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;};
  const sun=`<circle cx="11" cy="11" r="5" fill="#f2b632"/>${[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4;return `<path d="M${q(11+7*Math.cos(a))},${q(11+7*Math.sin(a))}L${q(11+10*Math.cos(a))},${q(11+10*Math.sin(a))}" stroke="#f2b632" stroke-width="1.8" stroke-linecap="round"/>`;}).join('')}`;
  const heart=`<path d="M289,${q(H-6)}C280,${q(H-12)} 282,${q(H-19)} 289,${q(H-15)}C296,${q(H-19)} 298,${q(H-12)} 289,${q(H-6)}Z" fill="#e0565b"/>`;
  return [`<rect width="300" height="${H}" class="czf-sheet"/>`,line(3.5,'#e0565b')+line(8,'#3a7bd5')+line(12.5,'#45a35a')+sun+heart];
})(czFrameArt);
const WS_LAMP='<path d="M45,46V17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M45,17Q45,11 52,11H56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="57" cy="20" r="7" fill="#f6c945" fill-opacity=".35"/><path d="M53,12H61L59.5,19H54.5Z" fill="#f6c945" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>';
pnSVG=(f=>function(id,n){const h=f.apply(this,arguments);return id==='pn-lamp'?h.replace('</svg>',()=>WS_LAMP+'</svg>'):h;})(pnSVG);
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-lamp')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const pole=new Path2D(),lamp=new Path2D();pole.moveTo(bx,by);pole.lineTo(bx,top+3*u);pole.quadraticCurveTo(bx,top,bx+5*u,top);pole.lineTo(bx+7*u,top);
    lamp.moveTo(bx+4*u,top+1*u);lamp.lineTo(bx+11*u,top+1*u);lamp.lineTo(bx+9.5*u,top+7*u);lamp.lineTo(bx+5.5*u,top+7*u);lamp.closePath();
    g.strokeStyle=M.col.sheet;g.lineWidth=4.5;g.stroke(pole);g.stroke(lamp);
    g.beginPath();g.arc(bx+7.5*u,top+8*u,6*u,0,Math.PI*2);g.fillStyle='rgba(246,201,69,.35)';g.fill();
    g.strokeStyle=M.col.ink;g.lineWidth=1.7;g.stroke(pole);g.fillStyle='#f6c945';g.fill(lamp);g.lineWidth=1.1;g.stroke(lamp);});
}});

/* ── the Act II keepsakes: a pen nib for the flag, lamplit streets, a rye accent, a border stamp, a ribbon for the
   motto, a willow frame, the title "the Answering" and a willow tree beside the capital ── */
czStampArt=(f=>function(s){return s==='s-border'?'<span class="cz-enx cz-enx-bord">Passed<span>at the border</span></span>':f.apply(this,arguments);})(czStampArt);
function wsNib(c,d,flat){
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w}" stroke-linecap="round"/>`;
  return czSil([['M50,90L31,53C28,45 31,31 39,21L42,12H58L61,21C69,31 72,45 69,53Z',0]],c,d,flat)+L('M50,86V51',3)+`<circle cx="50" cy="46" r="4.6" fill="${d}"/>`+L('M41,24H59',2.6);
}
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-nib')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${wsNib(col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-lamprow')return f.apply(this,arguments);
  const id='czp'+(++czSeq),lamp=(x,y)=>`<circle cx="${x+9}" cy="${y+8}" r="8" fill="currentColor" fill-opacity=".14" stroke="none"/><path d="M${x},${y+52}V${y+6}Q${x},${y} ${x+6},${y}H${x+9}"/><path d="M${x+5},${y+1}H${x+13}L${x+11.5},${y+7}H${x+6.5}Z"/><path d="M${x-8},${y+54}H${x+24}" stroke-dasharray="5 4"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><defs><pattern id="${id}" width="80" height="120" patternUnits="userSpaceOnUse">${lamp(14,4)+lamp(54,64)}</pattern></defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/></g></svg>`;
})(czPatSVG);
CZ_FR['f-willow']=[28,22,244];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-willow')return f.apply(this,arguments);
  const r=rng(hash('willow')),q=v=>(+v).toFixed(1),G='#5f8a4a',G2='#8fb27a',bark='#7a5a3a';
  /* the bough sags along the top: y at x on the curve from (4,7) through (150,15) to (296,7) */
  const yAt=x=>{const t=(x-4)/292;return 7+16*t*(1-t);};
  const frond=(x0,len,dir)=>{const y0=yAt(x0),n=Math.max(3,Math.round(len/9));let d=`M${q(x0)},${q(y0)}`,lv='';
    for(let s=1;s<=n;s++){const nx=x0+dir*Math.sin(s/n*1.3)*5+(r()-.5)*1.4,ny=y0+len*s/n;d+=`L${q(nx)},${q(ny)}`;
      if(s>1)lv+=`<path d="M${q(nx)},${q(ny)}l${q(dir*4.2)},-3.2" stroke="${s%2?G:G2}" stroke-width="2" stroke-linecap="round"/>`;}
    return `<path d="${d}" fill="none" stroke="${G}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`+lv;};
  let art=`<path d="M4,7Q150,15 296,7" fill="none" stroke="${bark}" stroke-width="2.6" stroke-linecap="round"/>`;
  for(const [x0,dir] of [[7,1],[14,1],[21,1],[293,-1],[286,-1],[279,-1]])art+=frond(x0,H*(0.38+r()*0.42),dir);
  /* a fringe of thin strands along the bough */
  for(let x=36;x<=266;x+=11){const y0=yAt(x),l=5+r()*8,dx=(r()-.5)*3;art+=`<path d="M${q(x)},${q(y0)}Q${q(x+dx)},${q(y0+l*.6)} ${q(x+dx*.4)},${q(y0+l)}" fill="none" stroke="${r()<.5?G:G2}" stroke-width="1.5" stroke-linecap="round"/>`;}
  return [`<rect width="300" height="${H}" class="czf-sheet"/><rect x="2.5" y="2.5" width="295" height="${q(H-5)}" fill="none" class="czf-ink" stroke-width="1" opacity=".45"/>`,art];
})(czFrameArt);
const WS_WILLOW='<path d="M56,46V27" stroke="#7a5a3a" stroke-width="2.4" stroke-linecap="round"/><path d="M41,24C47,13 65,13 71,24" fill="none" stroke="#5f8a4a" stroke-width="2.8" stroke-linecap="round"/><path d="M41,24C39,31 40,37 42,42M46,18C44,27 45,34 47,39M52,16C51,24 52,31 53,35M60,16C61,24 60,31 59,35M66,18C68,27 67,34 65,39M71,24C73,31 72,37 70,42" fill="none" stroke="#5f8a4a" stroke-width="2" stroke-linecap="round"/>';
pnSVG=(f=>function(id,n){const h=f.apply(this,arguments);return id==='pn-willow'?h.replace('</svg>',()=>WS_WILLOW+'</svg>'):h;})(pnSVG);
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-willow')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+16*u;let by=py+9*u,top=by-17*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+10*u&&bx-10*u<q.x+q.w&&q.y<by&&top-5<q.y+q.h);k++){by+=6;top+=6;}
    /* a trunk, a crown arching over it, and six fronds hanging from the crown */
    const trunk=new Path2D(),crown=new Path2D(),fr=new Path2D(),cy=t=>(1-t)*(1-t)*5+2*t*(1-t)*-4+t*t*5;
    trunk.moveTo(bx,by);trunk.lineTo(bx,top+4*u);crown.moveTo(bx-9*u,top+5*u);crown.quadraticCurveTo(bx,top-4*u,bx+9*u,top+5*u);
    for(const [dx,len] of [[-9,11],[-5.5,13],[-2,12],[2,12],[5.5,13],[9,11]]){const y0=top+cy((dx+9)/18)*u;fr.moveTo(bx+dx*u,y0);fr.quadraticCurveTo(bx+dx*1.12*u,y0+len*0.55*u,bx+dx*u,top+len*u);}
    g.strokeStyle=M.col.sheet;g.lineWidth=4.5;g.stroke(trunk);g.stroke(crown);g.stroke(fr);
    g.strokeStyle='#7a5a3a';g.lineWidth=2;g.stroke(trunk);g.strokeStyle='#5f8a4a';g.lineWidth=2;g.stroke(crown);g.lineWidth=1.4;g.stroke(fr);});
}});

/* ───────── twenty-five edicts across all ten topics ─────────
   Numbered after the letters from Willow Street, so no older number moves. Two or three for each topic, four for the two
   smallest (science and technology, health and education), and among them the subjects the catalogue had least of:
   newcomers without conditions (remote workers, a long-settled resident with no papers), a monarch, a disaster, a lottery. */
const MIX_ISSUES=[
{id:'mix-heat-prices',c:'econ',t:'Ice Cream at Surge Prices',q:'Every supermarket in {N} now has electronic shelf labels, and the biggest chain, Hallowell’s, has started changing them with the weather. On the hottest day of the year a tub of ice cream cost three times what it had at breakfast, bottled water followed the thermometer up, and umbrellas rose by half the moment it began to drizzle. Hallowell’s calls this “responsive pricing”. Its customers have other words for it.',o:[
 {t:'“A price that changes while you walk down the aisle is not a price, it is a mood,” says consumer champion Marigold Brasskettle. “Shelf prices should stay put for a week at a time, sun or rain.”',e:{econ:-2,equal:1,happy:1},fx:'shelf prices in {N} may change only once a week, and ice cream costs the same in a heatwave as in a hailstorm'},
 {t:'“If prices can rise with the sun, they can fall with the rain,” says Finance Minister {FIN}. “Allow it, but every change goes up on a board at the door, the falls as well as the rises.”',e:{econ:2,corrupt:-1,happy:-1},fx:'every supermarket in {N} has a board at the door showing which prices have gone up with the weather and which have come down'},
 {t:'“Demand goes up, prices go up,” says Hallowell’s chief executive Benedict Quorley. “Nobody complained when we sold umbrellas cheaply in August.”',e:{econ:3,wealth:1,equal:-2,happy:-1},fx:'ice cream in {N} is priced by the thermometer, and the cheapest time to buy a fan is during a snowstorm'}]},
{id:'mix-dark-kitchens',c:'econ',t:'Fourteen Restaurants, One Door',q:'A warehouse on an industrial estate outside {CAP} cooks for fourteen restaurants that exist only on delivery apps, among them Nonna Ludmila’s Kitchen, The Rustic Hearth and Grandad’s Famous {DISH}. All fourteen share one door, one fryer and the same nine cooks. The neighbours say the estate smells of chips at four in the morning, and a food critic who ordered from all fourteen says they taste like one restaurant having a long week.',o:[
 {t:'“If Nonna Ludmila is a warehouse, the app can say so,” says trading standards officer Wilhelmina Strackan. “Show the address of the kitchen and the name of the company on every menu.”',e:{corrupt:-2,econ:-1,happy:1},fx:'every takeaway on a {D} delivery app shows the address of its kitchen, and Nonna Ludmila turned out to be a warehouse'},
 {t:'“Fourteen brands are fourteen chances to sell,” says delivery app founder Caspian Threlfall. “The food is hot, the price is low, and nobody has ever had to eat the door.”',e:{econ:3,wealth:1,culture:-1,health:-1},fx:'half the restaurants on {D} delivery apps are cooked in the same few warehouses, and the food arrives hot'},
 {t:'“Planning law never imagined chips at four in the morning,” says Minister of Public Works {WRK}. “Dark kitchens belong on industrial land, with proper extractor fans and nobody’s bedroom next door.”',e:{happy:1,econ:-1,env:1,b:{admin:1}},fx:'dark kitchens in {N} need planning permission and an extractor fan the size of a lorry'}]},
{id:'mix-nomads',c:'society',t:'Laptops on the Promenade',req:n=>geo(n,'coast'),q:'Since the seaside town of Kittering-on-Sea got fast broadband, eleven thousand remote workers from abroad have moved in to answer their emails with a view of the sea. The cafés are full from eight until six, a one-bedroom flat costs twice what it did, and the town’s fishermen can no longer afford to live within sight of their boats. The newcomers have started a beach-cleaning club and a choir.',o:[
 {t:'“Offer them a visa, and a tax bill to go with it,” says Finance Minister {FIN}. “If they enjoy our sea, they can help pay for the promenade.”',e:{econ:2,tax:1,wealth:1,equal:-1},fx:'remote workers from abroad can live in {N} on a nomad visa, and pay {D} taxes for the view'},
 {t:'“A seaside town with nobody left to fish is a stage set,” says harbour master Agnetha Trewhella. “Cap the rents, so the people who were here first can stay.”',e:{equal:2,econ:-2,happy:1,p:{rentControl:1}},fx:'rents in {N} are capped, and the fishermen of Kittering-on-Sea still live within sight of their boats'},
 {t:'“They came, they cleaned the beach and they joined the choir,” says café owner Benedetta Scarrow. “Leave them be, and let the town grow.”',e:{econ:1,culture:2,equal:-2,cons:-1},fx:'the seaside town of Kittering-on-Sea is full of laptops, the queue at the café is international, and the choir sings in nine languages'}]},
{id:'mix-gender-reveal',c:'society',t:'Blue Smoke Over the Valley',q:'At a gender-reveal party in the hills above {CAP}, a smoke cannon meant to puff out a cloud of blue set fire to the hillside instead. Firefighters spent two days saving four farms and a monastery, and the baby, a boy, is now the most famous person in {N} who has not yet been born. Three more reveal parties this month have involved a crop-sprayer, a firework and a confused horse.',o:[
 {t:'“Pink cake, blue cake, I do not care,” says fire chief Lorcan Dunnaway. “Ban anything at a reveal party that needs a fire engine standing by.”',e:{safety:2,civil:-1,env:1},fx:'gender reveals in {N} may involve cake, balloons or a card, and nothing that goes bang'},
 {t:'“Send the family the bill: two days of fire engines, one monastery roof and a helicopter,” says Interior Minister {INT}. “The next family will read it before they light anything.”',e:{safety:1,civil:1,wealth:-1},fx:'families who start fires at gender reveals in {N} are sent the bill, helicopter included'},
 {t:'“People are excited about babies, and that is lovely,” says party planner Saffron Tilbury. “License the professionals, teach them fire safety, and let the joy carry on.”',e:{econ:1,weird:1,b:{admin:1}},fx:'gender-reveal planners in {N} need a licence, and the licensed ones keep a fire extinguisher behind the cake'}]},
{id:'mix-never-registered',c:'society',t:'Seventy Years Without Paper',q:'Agnes Lister came to {N} at the age of six, on her grandmother’s passport, and has lived here ever since. She was a midwife for forty-four years, delivered some two thousand {D} babies and has a medal for it. Last month she applied for her pension, and the Interior Ministry discovered that she was never registered as a resident. It has written asking her to leave within twenty-eight days.',o:[
 {t:'“Anyone who has lived here for twenty years is one of us,” says immigration lawyer Ravindra Sethupathi. “Grant residence to every long-settled person without papers, and apologise to Mrs Lister in person.”',e:{civil:3,equal:2,cons:-2,b:{admin:1}},fx:'everyone who has lived in {N} for twenty years has been granted residence, and Agnes Lister’s papers were delivered by hand'},
 {t:'“Fix her case today, then look at the others one at a time,” says Interior Minister {INT}. “Papers matter, and so does common sense.”',e:{civil:1,happy:1,b:{admin:1}},fx:'the Interior Ministry has given Agnes Lister her papers, and two thousand other long-settled cases are being reviewed one at a time'},
 {t:'“Nobody should discover at seventy that the state never knew they were here,” says civil registrar Desmond Cuthbertson. “Give every resident an identity card, from the cradle.”',e:{safety:1,civil:-1,corrupt:-1,p:{idCards:1}},fx:'every resident of {N} carries a national identity card, and Agnes Lister’s is number one'}]},
{id:'mix-squatters',c:'rights',t:'The Mansion on Lammas Hill',q:'The largest house in {CAP}, a forty-room mansion on Lammas Hill, was bought eleven years ago by a foreign billionaire who has never visited. Last winter thirty homeless people climbed in through a broken skylight. Since then they have mended the roof, opened a soup kitchen in the ballroom and started a waiting list for the library. The billionaire’s lawyers want them out by Friday.',o:[
 {t:'“It is his house, and the law is the law,” says city housing director Moira Tregenza. “Move them out politely, and find every one of them a bed somewhere that is not a ballroom.”',e:{econ:2,safety:1,equal:-1,b:{welfare:1}},fx:'the squatters on Lammas Hill were moved out with blankets and a bus to a hostel, and the mansion stands empty again'},
 {t:'“A house left empty for ten years has been abandoned,” says Hector Mallinder, who mended the roof. “Whoever mends it and lives in it should be allowed to keep it.”',e:{equal:3,civil:1,econ:-3,crime:1},fx:'in {N}, anyone who mends and lives in a house left empty for ten years may keep it, and the ballroom on Lammas Hill still serves soup'},
 {t:'“Empty is the one choice we can make expensive,” says city treasurer Augustin Peverell. “Tax empty homes until their owners would rather rent them, sell them or lend them to a soup kitchen.”',e:{tax:1,equal:2,econ:-1},fx:'empty homes in {N} pay a heavy tax, and the billionaire has leased the mansion on Lammas Hill to the soup kitchen for one {C} a year'}]},
{id:'mix-prison-vote',c:'rights',t:'Votes Behind Bars',q:'Prisoners in {N} lose the vote for as long as they are inside. Oswin Thackwray, serving two years at Fenmoor Prison for selling counterfeit hats, has taken the government to the Supreme Court: a man who pays tax on his prison wages, he argues, should have a say in how it is spent. The court has passed the question to parliament. The prison officers’ union points out that if prisoners could vote, Fenmoor would decide the seat it sits in.',o:[
 {t:'“Prison takes away your freedom, not your citizenship,” says Thackwray’s barrister Cressida Woolcombe. “Let every prisoner vote, by post, from the prison’s address.”',e:{civil:3,pol:2,cons:-2},fx:'prisoners in {N} vote by post, and candidates have started campaigning in exercise yards'},
 {t:'“Draw the line by the length of the sentence,” says constitutional scholar Professor Halvard Dahlgren. “Short sentences keep the vote. Long ones lose it until the gate opens.”',e:{civil:1,pol:1,cons:-1},fx:'{D} prisoners serving less than a year keep the vote, and longer sentences lose it until release'},
 {t:'“If you break the law, you lose the right to make it,” says victims’ advocate Brenda Culpepper. “Keep the ban as it is.”',e:{cons:2,civil:-1,safety:1},fx:'{D} prisoners still cannot vote, and Oswin Thackwray has started a prison newspaper instead'}]},
{id:'mix-second-jobs',c:'gov',t:'The Member for the Morning Show',q:'Fenella Osgathorpe, member of parliament for Swaleby South, also presents the breakfast programme on national television, sits on the boards of two crisp companies and works Saturdays as a dentist. Parliament’s records show that she took part in nine votes last year, one of them by video from the television studio, in full make-up. She says her constituents have never been better informed or had better teeth.',o:[
 {t:'“Representing people is a full-time job,” says anti-corruption campaigner Ptolemy Askwith. “No paid second jobs for members of parliament, full stop.”',e:{corrupt:-3,pol:1,econ:-1},fx:'members of the {D} parliament may hold no paid second job, and the breakfast programme has a new presenter'},
 {t:'“Publish every outside job, every hour and every payment, and let the voters judge,” says parliamentary clerk Winifred Nyeholt. “Sunlight is cheaper than a ban.”',e:{corrupt:-2,pol:2},fx:'every outside job of a {D} member of parliament is published online, and the dentistry is fully booked'},
 {t:'“A parliament of full-time politicians is a parliament of people who have never done anything else,” says Ms Osgathorpe, adjusting her microphone. “Members with real jobs know how real life works.”',e:{econ:1,corrupt:2,pol:-1},fx:'{D} members of parliament may take any job they like, and one now flies passenger planes between votes'}]},
{id:'mix-royal-licence',c:'gov',t:'No Licence Required',req:n=>leader(n,'crown'),q:'By ancient right, the {L} of {N} needs neither a driving licence nor number plates, since every licence in the land is issued in the {L}’s name. On Sunday the ninety-one-year-old {L} reversed the royal estate car through a garden centre, scattering four hundred begonias and a man buying compost. Nobody was hurt. The palace says the {L} has driven since the age of nine and has never once been stopped by the police.',o:[
 {t:'“Nobody is above the highway code, not even the person whose name is on it,” says road safety campaigner Clementine Hobday. “A driving test and an eye examination, like everybody else.”',e:{safety:2,equal:1,cons:-2},fx:'the {L} of {N} has passed a driving test at the first attempt, with one minor fault for excessive waving'},
 {t:'“Give the {L} a chauffeur, and the keys to nothing,” says Sir Percival Twigg, Master of the Royal Mews. “The crown can keep its right to drive and simply not use it.”',e:{safety:2,happy:-1,b:{admin:1}},fx:'the {L} of {N} is driven everywhere by a chauffeur, and has been seen eyeing the steering wheel'},
 {t:'“The {L} has driven for eighty years, and begonias grow back,” says the Dowager Countess of Fellmouth. “Tradition is tradition. Put a fence round the garden centre.”',e:{cons:2,culture:1,happy:1,safety:-2},fx:'the {L} of {N} still drives without a licence, and garden centres keep their begonias well back from the car park'}]},
{id:'mix-lead-pipes',c:'welfare',t:'Old Pipes, Young Blood',q:'Routine blood tests in the old quarter of {CAP} have found raised levels of lead in one child in five. The water company has traced it to its pipes: nine thousand homes still drink through lead laid in the 1890s, when it was thought to give the water a dignified taste. Replacing every pipe would take ten years and dig up every street in the quarter.',o:[
 {t:'“Dig up every street and replace every pipe, starting with the homes that have children,” says Minister of Health and Education {HEA}. “Ten years of roadworks cost less than a generation of harm.”',e:{health:3,tax:2,happy:-1,b:{health:1}},fx:'every lead pipe in {CAP} is being replaced, children’s homes first, and the old quarter is a maze of roadworks'},
 {t:'“Filters now, pipes later,” says water engineer Gudrun Steenbock. “A filter on every tap in the quarter by Friday, and new pipes whenever a street is dug up anyway.”',e:{health:2,econ:-1},fx:'every tap in the old quarter of {CAP} has a filter, and the lead pipes go whenever a street is next dug up'},
 {t:'“They knew for thirty years,” says residents’ association chair Tobiah Skerritt. “Make the water company pay for every pipe, not the taxpayer.”',e:{health:2,econ:-2,corrupt:-1},fx:'the water company is paying to replace every lead pipe in the old quarter of {CAP}, and its chief executive now drinks bottled water'}]},
{id:'mix-sun-cream',c:'welfare',t:'Permission to Apply Sun Cream',q:'Teachers in {N} may not put sun cream on a pupil without a signed form from a parent, under a safeguarding rule written for something else entirely. After the {CAP} schools’ sports day, held under a cloudless sky, 340 children went home pink. Most of their parents had signed the form. The forms were in a drawer in the school office, which was locked.',o:[
 {t:'“Let teachers apply it unless a parent says no,” says paediatric dermatologist Dr. Sunniva Hallgarth. “One rule, and the default is a child who is not burnt.”',e:{health:2,civil:-1},fx:'{D} teachers put sun cream on pupils unless a parent objects, and sports day is no longer a festival of pink'},
 {t:'“Teach them to do it themselves, from the age of five,” says head teacher Bartholomew Pengelly. “A mirror in every classroom and a dispenser by every door.”',e:{health:2,edu:1,b:{edu:1}},fx:'{D} schoolchildren put on their own sun cream from the age of five, mostly on their faces and occasionally on each other'},
 {t:'“Hold sports day in the morning, under shade,” says school governor Mallory Ombler. “Fix the sky, not the paperwork.”',e:{health:1,happy:1,econ:-1},fx:'{D} school sports days start at eight in the morning under white canvas, and the sack race is half asleep'}]},
{id:'mix-joined-up',c:'welfare',t:'Dear Grandmother, Illegible',q:'The education ministry plans to stop teaching joined-up handwriting, since pupils now type almost everything. The National Archive has protested: within a generation, it says, nobody in {N} will be able to read a letter written by hand, including the constitution, most family letters and the {L}’s own birth certificate. One {CAP} primary school already pays a pensioner to read grandparents’ birthday cards aloud.',o:[
 {t:'“A pen is the one machine that never needs an update,” says calligrapher Mireille Vautrin. “Keep joined-up writing in every school, from the first year.”',e:{edu:2,culture:2,cons:1,sci:-1},fx:'every {D} pupil learns joined-up handwriting, and the ministry has stopped pretending it can read their signatures'},
 {t:'“Teach them to type, and to read old handwriting without writing it,” says curriculum adviser Dr. Kwabena Asquith. “The way we already teach Latin.”',e:{edu:2,sci:1},fx:'{D} pupils type their homework and study old handwriting as a subject, like a foreign alphabet'},
 {t:'“Scan the archive, and let a computer read it for us,” says digital archivist Rowan Teversham. “The children can keep their keyboards.”',e:{sci:2,culture:-1,tax:1,b:{edu:1}},fx:'every handwritten page in the National Archive of {N} has been scanned and transcribed, and grandparents’ birthday cards now come with subtitles'}]},
{id:'mix-myopia',c:'welfare',t:'Nobody Can See the Board',q:'An eye survey of {D} schoolchildren has found that one in three is short-sighted, twice as many as twenty years ago. Optometrists blame screens and, more surprisingly, ceilings: children who spend two hours a day outdoors in daylight are far less likely to need glasses. At one {CAP} school the whole back row has been squinting since September.',o:[
 {t:'“Two hours of daylight a day, written into the timetable,” says ophthalmologist Dr. Anouk Dijkgraaf. “Lessons outdoors when it is dry, and longer playtimes when it is not.”',e:{health:2,happy:2,edu:-1},fx:'{D} pupils spend two hours a day outdoors, and the back row can see the board again'},
 {t:'“Free eye tests and free glasses for every child,” says Minister of Health and Education {HEA}. “It costs less than redesigning the school day, and it works tomorrow.”',e:{health:2,equal:1,tax:1,b:{health:1}},fx:'every {D} child has a free eye test each year, and free glasses in a choice of nine colours'},
 {t:'“Phones out of schools, and out of bedrooms after nine,” says parent campaigner Lucinda Brayfield. “Let them look out of the window for a change.”',e:{health:1,civil:-1,cons:1,p:{phoneFreeSchools:1}},fx:'{D} schools are phone-free, and the pupils look out of the window instead, which the optometrists say is the point'}]},
{id:'mix-seat-heat',c:'tech',t:'Heated Seats, Monthly',q:'The best-selling car in {N}, the Varnholt Comet, comes with heated seats already fitted, but they switch on only if the owner pays nine {Cs} a month. So do the fog lights and the cruise control and, since a software update on Tuesday, the passenger window. Owners who have opened the dashboard and joined two wires themselves report that the seats work perfectly, and that the car now sends them reminder letters.',o:[
 {t:'“If it is in my car, it is mine,” says mechanic Hedda Skovlund. “Ban paywalls on parts that are already built in, and let owners and garages repair whatever they own.”',e:{civil:2,econ:-1,sci:1,p:{rightToRepair:1}},fx:'anything already built into a car in {N} works without a subscription, and owners may repair it themselves'},
 {t:'“Subscriptions keep the price low in the showroom,” says Varnholt marketing director Leopold Cranwick. “You pay only for the warmth you use.”',e:{econ:3,wealth:1,equal:-1,happy:-1},fx:'{D} drivers pay by the month for their heated seats, and many have taken to driving with a hot-water bottle'},
 {t:'“Allow it, but print ten years of fees on the sticker in the showroom, in large type,” says motoring columnist Dagny Fairlamb. “Let buyers do the sums before they sign.”',e:{econ:1,corrupt:-1,happy:1},fx:'every car sold in {N} shows ten years of subscriptions on its price sticker, in very large type'}]},
{id:'mix-word-filter',c:'tech',t:'Blocked for Rudeness',q:'The government’s new online portal comes with a filter that rejects rude words, and it is very thorough. It has refused every application from the market town of Cockfosterby, blocked anyone called Butts or Dickinson, and turned away a funeral director named Sexton who was trying to register a death. A retired bishop from the parish of Scunthwaite has been unable to pay his taxes since the spring.',o:[
 {t:'“Switch the filter off,” says Ambrose Hancock-Butts, who has been blocked twice, once for each half of his name. “Nobody has ever been harmed by the word Cockfosterby.”',e:{civil:2,happy:1,cons:-1},fx:'the government portal of {N} accepts every name and every place, and the parish of Scunthwaite has finally paid its taxes'},
 {t:'“Keep the filter, and give it a list of exceptions,” says portal project manager Gilbert Wetherall. “Every town, every surname and every bishop on the register goes on the list. Anything else rude still bounces.”',e:{cons:1,sci:1,b:{admin:1}},fx:'the {D} government portal keeps a list of forty thousand respectable words that look rude, updated every Monday'},
 {t:'“Let a person read anything the filter rejects, within a day,” says digital services chief Marisol Arrietta. “Machines are good at spotting rude words and terrible at spotting people.”',e:{happy:1,econ:-1,b:{admin:2}},fx:'a team of very patient civil servants in {CAP} reads every form the filter rejects, and has developed a strong stomach'}]},
{id:'mix-kitchen-speaker',c:'tech',t:'The Speaker in the Kitchen',q:'On the night of a burglary next door, a smart speaker on a kitchen counter in {CAP} was listening, as smart speakers do. The police want its recordings to identify the burglars. Its owner, Wilfred Ostergaard, refuses, pointing out that the speaker has also heard eleven years of his singing and a long argument about a casserole. The manufacturer says it will hand over whatever a court asks for.',o:[
 {t:'“A speaker in your home should not become a witness against your home,” says privacy advocate Saoirse Dunphy. “No recording made inside a house is kept for more than a day, and none is used without the owner’s consent.”',e:{civil:3,crime:1,safety:-1,p:{dataPrivacy:1}},fx:'smart speakers in {N} forget everything after a day, and cannot be called as witnesses'},
 {t:'“With a warrant, it is evidence like any other,” says Interior Minister {INT}. “A judge decides, the police hear the hour that matters, and the casserole stays private.”',e:{safety:2,crime:-1,civil:-1},fx:'{D} police may hear a smart speaker’s recordings with a judge’s warrant, one hour at a time'},
 {t:'“If they are listening anyway, let them help,” says neighbourhood watch coordinator Derrick Thimbleby. “Every speaker that hears breaking glass should call the police.”',e:{safety:2,crime:-2,civil:-3,p:{surveillance:1}},fx:'every smart speaker in {N} calls the police when it hears breaking glass, which has been hard on clumsy households'}]},
{id:'mix-silent-cars',c:'tech',t:'The Sound of Nothing',q:'More than half the cars in {CAP} are now electric, and they are so quiet that the association of blind citizens has recorded 212 near misses this year. A postman was knocked off his bicycle by a car he swears he never heard. The transport ministry wants every electric car to make a sound below walking pace, and the only question is which sound. The carmakers propose a gentle hum. A petition with 300,000 signatures wants the national anthem.',o:[
 {t:'“One sound, the same for every car, so that everybody learns it,” says Grete Ottesen of the association of blind citizens. “A steady hum that rises with speed. Boring is safe.”',e:{safety:3,equal:1,weird:-1},fx:'every electric car in {N} hums the same steady hum at low speed, and blind pedestrians can hear them coming'},
 {t:'“Let drivers choose their own sound from an approved list,” says carmaker spokesman Anselm Kricke. “Birdsong, a purr, a gentle choir. Personality sells.”',e:{weird:3,econ:1,safety:1},fx:'electric cars in {N} make sounds chosen by their drivers, and the most popular on the approved list is a duck'},
 {t:'“The national anthem, and every driver will slow down out of respect,” says petition organiser Hyacinth Pomfret.',e:{weird:4,cons:1,safety:1,happy:-1},fx:'electric cars in {N} play the national anthem below walking pace, and every car park sounds like a coronation'}]},
{id:'mix-spoiler',c:'culture',t:'Spoiled',q:'Nine million people watch Inspector Gallowglass, the favourite detective drama in {N}, and the final episode was due to air on Sunday at nine. At half past eight the state broadcaster’s own news ticker announced, along the bottom of the weather forecast, that the murderer was the vicar. Viewers rang in by the thousand, and the ticker’s operator has gone into hiding.',o:[
 {t:'“Show it again next Sunday, and the whole country agrees to pretend it does not know,” says Minister of Culture and Sport {CUL}. “Nobody mentions the vicar until then.”',e:{happy:2,culture:1,weird:1},fx:'{N} watched the last episode of Inspector Gallowglass a week late, and gasped at the vicar on cue'},
 {t:'“A broadcaster that spoils its own drama should not be trusted with the news,” says media critic Peregrine Sallowby. “An independent charter, and a new head of news by Christmas.”',e:{culture:1,corrupt:-1,pol:1,p:{publicBroadcaster:1}},fx:'the state broadcaster of {N} runs under a new charter, which forbids it to spoil its own programmes'},
 {t:'“Lean into it,” says the drama’s writer, Ysolde Daintree. “Film a new ending in which the vicar is innocent, and broadcast both.”',e:{culture:2,weird:2,tax:1},fx:'the drama Inspector Gallowglass has two endings, and {N} argues about which one is true'}]},
{id:'mix-lottery-face',c:'culture',t:'Smile for the Cheque',q:'The rules of the {D} National Lottery require every jackpot winner to be photographed holding a giant cheque, and the photograph goes on the front pages. This week’s winner, a bus driver from {CAP}, has asked to stay anonymous. The last three winners were visited by four hundred long-lost cousins, a man with a plan to buy the moon and a financial adviser in a false beard, so the lottery’s own lawyers think he may have a point.',o:[
 {t:'“The money is his, and so is his face,” says the bus driver’s solicitor, Ferdinand Brockhurst. “Let winners choose whether to be named.”',e:{civil:2,happy:1,corrupt:1},fx:'jackpot winners in {N} may stay anonymous, and the giant cheque is now held up by a man in a balaclava'},
 {t:'“Without the photograph, people will say nobody really wins,” says lottery director Cosmo Westerby. “The cheque is the proof.”',e:{corrupt:-1,civil:-1,econ:1},fx:'every {D} lottery winner still poses with a giant cheque, and the cousins still come'},
 {t:'“Give every winner a quiet year before the money arrives, and a free financial adviser with no beard,” says Doris Ampleforth, who won the jackpot in 1998 and had spent it by 1999.',e:{happy:1,wealth:1,b:{welfare:1}},fx:'{D} lottery winners get a year of quiet and a free financial adviser before the jackpot arrives'}]},
{id:'mix-locusts',c:'nature',t:'The Swarm From the South',q:'A swarm of locusts forty kilometres long has crossed into {N} from the south and is eating its way north at about a hundred kilometres a day. On Monday it finished three villages’ wheat, on Tuesday a golf course, and on Wednesday the straw hats of a visiting choir. Farmers in its path are banging saucepans, which the locusts appear to enjoy.',o:[
 {t:'“Spray them from the air before they reach the grain belt,” says agricultural officer Thaddeus Mumbere. “Every day we wait costs a town’s worth of bread.”',e:{econ:2,env:-3,health:-1},fx:'crop-sprayers stopped the locusts before the grain belt of {N}, and the hedgerows have gone very quiet'},
 {t:'“Locusts are protein with wings,” says chef Remy Salcombe. “Fry them with garlic, put them on every menu in {N}, and pay farmers for every sack they catch.”',e:{weird:3,health:1,env:1,culture:1},fx:'fried locusts with garlic are on every menu in {N}, and the swarm has become a seasonal delicacy'},
 {t:'“Send the army with nets, sprayers and field kitchens,” says Defence Minister {DEF}. “Then build a civil protection corps, so that the next swarm, flood or fire meets people who have practised.”',e:{safety:2,mil:1,tax:2,p:{civilProtection:1}},fx:'{N} has a civil protection corps, which met the locusts with nets, sprayers and a mobile kitchen'}]},
{id:'mix-spy-whale',c:'world',t:'The Whale in the Harness',req:n=>geo(n,'coast'),q:'A tame white whale has turned up in a fishing harbour on the {D} coast, wearing a harness with a camera mount stamped, according to a linguist, “naval equipment” in a foreign alphabet. It nudges the boats, plays fetch with buoys and begs for herring, and schoolchildren have named it Gulliver. Three foreign embassies have denied all knowledge of it, one of them before anybody had asked.',o:[
 {t:'“Take the harness off and let him be a whale,” says marine biologist Dr. Eirlys Pryderi. “A sanctuary bay, no fishing boats, and no more spying for anybody.”',e:{env:3,happy:1,econ:-1,p:{wildlife:1}},fx:'the whale called Gulliver has a sanctuary bay on the {D} coast, and his harness is in the national museum'},
 {t:'“Post the harness to every embassy in {CAP}, with a note that says: we know,” says Foreign Minister {FOR}. “Then keep the whale.”',e:{happy:2,weird:2,mil:1},fx:'every foreign embassy in {CAP} has received a whale harness by registered post, with a note saying “we know”'},
 {t:'“If he was trained to spy, he can be trained to spy for us,” says Commodore Ragnhild Sterne. “He already knows the harbour better than the harbour master.”',e:{mil:3,weird:2,env:-1,b:{defence:1}},fx:'the whale called Gulliver patrols the {D} coast for the navy, and is paid in herring'}]},
{id:'mix-borrowed-view',c:'world',t:'Borrowed Scenery',req:n=>hasNb(n),q:'{NB} has launched a tourism campaign, “Visit {NB}, Where the Water Sings”, on billboards around the world. Every poster shows the Silverveil Falls, which are in {N}, about thirty kilometres inside our border. {NBD} officials say the photograph was taken from their side, on a clear day, with a very good lens. Our tourism board has had nine calls from visitors asking how to reach the falls from {NBCAP}.',o:[
 {t:'“A neighbour who borrows our waterfall today will borrow {CAP} tomorrow,” says Foreign Minister {FOR}. “Demand that the posters come down, and that {NB} apologises.”',e:{mil:1,happy:1,tour:1,nb:-5},fx:'{NB} took down its posters of the Silverveil Falls after a sharp letter from {N}, and is said to be looking for a waterfall of its own'},
 {t:'“Thank them for the free advertising,” says tourism board director Philomena Garstang. “Then put up a sign at the border: Welcome to the real Silverveil Falls.”',e:{tour:3,weird:1,nb:-2},fx:'a large sign at the {D} border welcomes visitors to the real Silverveil Falls, and the tourists keep coming'},
 {t:'“Two countries, one waterfall,” says travel writer Augustus Penrice. “Offer {NB} a joint campaign, and split the postcards.”',e:{tour:2,econ:1,nb:6},fx:'{N} and {NB} advertise the Silverveil Falls together, and split the money from the postcards'}]},
{id:'mix-search-herself',c:'weird',t:'The Missing Woman Was Helping',q:'A coach tour stopped at a lay-by in the {D} hills, and one passenger, Brunhilde Sauerwein, slipped behind the coach to change into a warmer jumper. The driver counted heads while she was gone and raised the alarm, describing a woman in a red cardigan. Mrs Sauerwein, now in green, spent the next six hours searching the hillside for the missing woman, alongside the mountain rescue team, two helicopters and four hundred volunteers. She says the search was very well organised.',o:[
 {t:'“Six hours, two helicopters and four hundred volunteers, because nobody counted properly,” says mountain rescue chief Hamish Lumsden. “Send the coach company the bill.”',e:{econ:1,safety:1,happy:-1},fx:'coach companies in {N} must count passengers by name, and pay for any search caused by counting badly'},
 {t:'“She never stopped looking,” says volunteer coordinator Morwenna Chenoweth. “Give her the medal for the most dedicated searcher of the year.”',e:{happy:2,weird:3},fx:'the {D} medal for dedication in search and rescue has gone to Brunhilde Sauerwein, for finding herself'},
 {t:'“Every tourist on a coach trip should wear a numbered badge,” says tourism safety officer Rufus Bramhall. “Nobody gets lost if everybody is a number.”',e:{safety:1,civil:-1,tour:-1,b:{admin:1}},fx:'every tourist on a {D} coach trip wears a numbered badge, and answers to it'}]},
{id:'mix-same-address',c:'weird',t:'Number One, High Street',q:'Every one of the 412 houses in the village of Muchbury Abbots is officially Number One, High Street, after a clerical error in 1923 that nobody ever got round to fixing. Parcels arrive at random, the doctor visits whoever opens the door first, and one family received another family’s jury summons, served on the jury and acquitted the defendant. The Post Office has finally asked the government to number the houses.',o:[
 {t:'“Number them from one to four hundred and twelve, along the road, in order,” says Post Office regional manager Ethelind Snaith. “It is not complicated. It has only been put off for a century.”',e:{econ:1,safety:1,weird:-2},fx:'the houses of Muchbury Abbots are numbered from one to four hundred and twelve, and the parcels arrive at the right doors'},
 {t:'“Let every household choose a name instead,” says the village postmistress, Hermione Ruskell. “A name is friendlier than a number, and harder to mix up.”',e:{happy:2,weird:2,culture:1},fx:'every house in Muchbury Abbots has a name of its own, including The Laurels, The Other Laurels and Not The Laurels'},
 {t:'“It has worked for a hundred years, more or less,” says parish council chair Barnaby Coultard. “Leave the houses alone, and send jury summonses by name.”',e:{cons:2,weird:3,happy:1},fx:'all 412 houses in Muchbury Abbots are still Number One, High Street, and the village is proud of it'}]},
{id:'mix-cat-burglar',c:'weird',t:'The Cat Who Steals',q:'A ginger cat called Marmalade has stolen at least six hundred items from the gardens of a {CAP} suburb in two years: socks, gloves, a pair of swimming trunks, eleven toy dinosaurs and, last week, a whole leg of lamb from a barbecue. His owners lay out his haul on their front wall every Sunday so the neighbours can reclaim it. Marmalade has 300,000 followers online, and the neighbours want compensation.',o:[
 {t:'“Cats indoors after dark,” says residents’ association chair Valentina Cobbold. “For the birds, for the socks and for the lamb.”',e:{env:2,civil:-1,happy:-1,p:{catCurfew:1}},fx:'cats in {N} stay indoors after dark, and Marmalade has taken up daytime crime'},
 {t:'“Owners should pay for whatever their cats take,” says insurance assessor Godfrey Ainscough. “A cat is not a legal person, but its owner is.”',e:{crime:-1,civil:1,econ:-1},fx:'cat owners in {N} pay for whatever their cats steal, and Marmalade’s owners keep a budget for socks'},
 {t:'“Make him the mascot of the suburb,” says local tourism officer Pippa Nettlefold. “A cat burglar with 300,000 followers is a tourist attraction.”',e:{tour:2,weird:3,happy:1},fx:'a ginger cat burglar called Marmalade is the official mascot of a {CAP} suburb, and tourists leave socks out for him'}]}
];
for(const is of MIX_ISSUES){
  ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;
  /* flagged as the older edicts were when the catalogue was read: one that names a neighbour is paired with one when it
     arrives, and those about the nation's own land or neighbours come up more often */
  if(is.req&&/geo\(|hasNb\(/.test(reqText(is)))is.w=3;
  ISSUES_RANDOM.push(is);
}
/* from the text: again once the edicts' text is in (0005-late-texts.js) */
{const set=()=>{for(const is of MIX_ISSUES)is.nbx=!!(is.req&&/hasNb\(/.test(reqText(is)))||NB_RE.test(is.q+is.t)||is.o.some(o=>NB_RE.test(o.t+o.fx)||(o.e&&'nb' in o.e));};set();if(typeof lteAfter==='function')lteAfter('main',set);}

/* ───────── the Great Statue: a wonder the region's player nations build together ─────────
   Nothing is stored centrally. Each player nation keeps its own gifts to the statue in its record, n.wnd =
   {r: region id, c: {resource: amount}, ph: phases it has seen complete, t: last gift, t0: first gift}, and the statue is the sum of
   them: computer nations take no part. A phase once complete stays complete (the highest ph any contributor holds),
   so a nation that leaves the region later never takes a finished phase down with it. Ten phases, from the
   foundations to the unveiling; contributors to a finished statue may style their nation "the Patron". */
const WND_PH=[
  ['Foundations','Piles driven deep into the central plain, and a hoarding round the site that every nation has already painted with its flag.',{timber:120,iron:60}],
  ['The plinth','A plinth of dressed stone, with room for an inscription that nobody can agree on.',{timber:80,iron:120,goods:40}],
  ['The feet','Two bronze feet in sandals, each the size of a fishing boat. Children have already been told not to climb them.',{iron:160,goods:60}],
  ['The robe','Folds of bronze robe up to the waist, cast in forty sections and bolted together in the right order at the second attempt.',{iron:180,oil:60,goods:60}],
  ['The torso','A torso with a sash across it, and a belt buckle with a weather station inside.',{iron:200,goods:100}],
  ['The arms','One arm at the side, the other raised high. Engineers say it can hold up anything except an argument.',{iron:200,oil:80,goods:100}],
  ['The head','A calm face which every nation in the region swears looks like its own founder.',{iron:160,goods:160,food:80}],
  ['The raised edict','A scroll held aloft, carved with the first law of the region in letters large enough to read from the hills.',{iron:160,goods:200,oil:100}],
  ['The gilding','Gold leaf, laid on by hand, by brush, on what turned out to be a windy week.',{goods:260,oil:160}],
  ['The unveiling','A cloth the size of a city, a brass band, fireworks and a feast for everyone who carried a bucket.',{food:300,goods:200,oil:100}]];
/* gifts kept one by one for the happenings, and how close together two must be to count as one */
const WND_HAP_N=10,WND_HAP_JOIN=3600e3;
const WND_N=WND_PH.length,WND_CUM=[];{const s={};for(const p of WND_PH){for(const r of RES)s[r]=(s[r]||0)+(p[2][r]||0);WND_CUM.push({...s});}}
const wndName=()=>regText('The Great Statue of the Meridian Reach');
const wndMine=n=>!!(n&&n.wnd&&n.wnd.r===REG.id);
/* the region's statue, from every player nation's gifts */
let wndMemo={k:'',v:null};
function wndState(records,region){
  const custom=Array.isArray(records),reg=region||REG.id,L=(custom?records:allNations()).filter(x=>!x.npc&&x.n&&x.n.wnd&&x.n.wnd.r===reg);
  const key=reg+'|'+L.map(x=>x.id+':'+x.n.wnd.t+':'+(x.n.wnd.ph||0)).join(',');if(!custom&&wndMemo.k===key)return wndMemo.v;
  const tot=Object.fromEntries(RES.map(r=>[r,0])),who=[],P=[];let floor=0,start=0;
  for(const x of L){const c=x.n.wnd.c||{};let sum=0;for(const r of RES){const v=num0(c[r]);tot[r]+=v;sum+=v;}floor=Math.max(floor,x.n.wnd.ph||0);
    const p=x.n.wnd.p;if(p&&typeof p==='object')for(const [k,o] of Object.entries(p)){const i=+k;if(!(i>=0&&i<WND_N)||!o)continue;const a=P[i]||(P[i]={});for(const r of RES)a[r]=(a[r]||0)+num0(o[r]);}
    if(sum>0){who.push({id:x.id,name:x.n.name,me:!!x.me,sum,c});const t0=x.n.wnd.t0||x.n.wnd.t;if(t0>0&&(!start||t0<start))start=t0;}}
  /* what phase d has of what it needs: past what the earlier phases took of the running total, or what was given to
     it (n.wnd.p), whichever is more. A nation that leaves takes its gifts out of the total: with finished phases kept
     finished (floor), the total alone could then fall short of them for good, and the phase after never fill up */
  const gotOf=(d,r)=>{const q=WND_PH[d][2][r]||0,prev=d?(WND_CUM[d-1][r]||0):0;return clamp(Math.max(tot[r]-prev,num0(P[d]&&P[d][r])),0,q);};
  let done=0;while(done<WND_N&&RES.every(r=>tot[r]+1e-6>=(WND_CUM[done][r]||0)))done++;
  done=Math.max(done,Math.min(WND_N,floor));
  while(done<WND_N&&RES.every(r=>gotOf(done,r)+1e-6>=(WND_PH[done][2][r]||0)))done++;
  /* the phase in progress: what it still needs */
  const need={},cur=done<WND_N?WND_PH[done][2]:{};let want=0,have=0;
  for(const r of RES){const q=cur[r]||0;if(!q)continue;const got=gotOf(done,r);need[r]=Math.round((q-got)*10)/10;want+=q;have+=got;}
  who.sort((a,b)=>b.sum-a.sum||(a.name<b.name?-1:1));
  const result={tot,done,need,frac:want?have/want:1,who,start};if(!custom)wndMemo={k:key,v:result};return result;
}
const wndPhase=()=>{try{return wndState().done;}catch(e){return 0;}};
/* give to the phase in progress, never more than it still needs */
function wndGive(r,amt){
  const n0=S.nation;if(!n0||n0.npc||!RES.includes(r))return;
  const W=wndState();if(W.done>=WND_N){toast('The statue is finished.');return;}
  const left=W.need[r]||0;if(left<=0){toast(`This phase needs no more ${resName(r)}.`);return;}
  const now=Date.now(),st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,st[r]));if(give<1){toast(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0);
  /* the first gift to another region's statue: what was earned at the old one is kept (n.wnx) */
  if(n.wnd&&!wndMine(n)){const got=wndRewarded(n),x=n.wnx||{u:[],l:0};n.wnx={u:[...new Set(x.u.concat(got))].sort((a,b)=>a-b),l:(x.l||0)+WND_LAND*got.length};
    if(x.pt===1||(n.wnd.ph||0)>=WND_N&&wndGave(n.wnd))n.wnx.pt=1;}
  const w=wndMine(n)?clone(n.wnd):{r:REG.id,c:{},ph:0,t:0,g:[]};
  st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  w.c[r]=Math.round((num0(w.c[r])+give)*10)/10;if(!w.t0)w.t0=w.t||now;w.t=now;
  /* and against the phase it went to (n.wnd.p), which it counts towards whoever else has left the region since */
  w.p=Object.assign({},w.p);const pd=w.p[W.done]=Object.assign({},w.p[W.done]);pd[r]=Math.round((num0(pd[r])+give)*10)/10;
  w.g=[...new Set((w.g||[]).concat(W.done))].sort((a,b)=>a-b);
  /* and on the record's short list of gifts (n.wnd.h, newest first) for the region's happenings: a gift to the same phase
     within the hour joins the one before, so a few resources given in a row make one happening */
  const h=(Array.isArray(w.h)?w.h:[]).map(e=>({...e,c:{...e.c}})),top=h[0];
  if(top&&!top.f&&top.d===W.done&&now-top.t<WND_HAP_JOIN){top.c[r]=Math.round((num0(top.c[r])+give)*10)/10;top.t=now;}
  else h.unshift({t:now,d:W.done,c:{[r]:give}});
  w.h=h.slice(0,WND_HAP_N);n.wnd=w;
  commit(n);const after=wndState();
  if(after.done>W.done){const m=clone(S.nation),got=wndRaise(m,after.done,now);if(m.wnd.h&&m.wnd.h[0])m.wnd.h[0].f=1;commit(m);
    toast((after.done>=WND_N?`${wndName()} is finished, and ${n.name} helped build it. Your nation may now style itself “the Patron”, in Customise.`:`Phase ${after.done} of ${WND_N} is complete: ${WND_PH[after.done-1][0].toLowerCase()}. Next: ${WND_PH[after.done][0].toLowerCase()}.`)+(got.length?' '+got.map(wndPart).join(' '):''));}
  else toast(`${n.name} gave ${give} ${resName(r)} to ${wndName().replace(/^The /,'the ')}.`);
  render();
}
/* a contributor's record keeps the highest phase it has seen finished, so finished phases stay finished */
COMMIT_HOOKS.push((n,prev,now)=>{if(!wndMine(n)||n.npc)return [];try{return wndRaise(n,wndState().done,now).map(wndRewardText);}catch(e){return [];}});
NORM_HOOKS.push((n,d)=>{
  const w=d&&d.wnd;if(!w||typeof w!=='object'||typeof w.r!=='string'||w.r.length>40)return;
  const c={};for(const r of RES){const v=Number(w.c&&w.c[r]);if(Number.isFinite(v)&&v>0)c[r]=Math.min(v,50000);}
  n.wnd={r:w.r,c,ph:Number.isInteger(w.ph)?clamp(w.ph,0,WND_N):0,t:typeof w.t==='number'&&isFinite(w.t)?w.t:0};
  if(typeof w.t0==='number'&&isFinite(w.t0)&&w.t0>0)n.wnd.t0=w.t0;
  if(w.p&&typeof w.p==='object'&&!Array.isArray(w.p)){const p={};for(const [k,o] of Object.entries(w.p)){const i=+k;if(!Number.isInteger(i)||i<0||i>=WND_N||!o||typeof o!=='object')continue;
    const a={};for(const r of RES){const v=Number(o[r]);if(Number.isFinite(v)&&v>0)a[r]=Math.min(v,50000);}if(Object.keys(a).length)p[i]=a;}if(Object.keys(p).length)n.wnd.p=p;}
  /* the phases given to; a record from before they were kept gave to the phase it had reached */
  n.wnd.g=Array.isArray(w.g)?[...new Set(w.g.filter(i=>Number.isInteger(i)&&i>=0&&i<WND_N))].sort((a,b)=>a-b):Object.keys(c).length?[Math.min(n.wnd.ph,WND_N-1)]:[];
  /* the latest gifts, newest first: when, what, the phase they went to, and whether one finished it */
  if(Array.isArray(w.h)){const h=[];for(const e of w.h.slice(0,WND_HAP_N)){if(!e||typeof e!=='object'||!(typeof e.t==='number'&&isFinite(e.t)&&e.t>0))continue;
    const g={};for(const r of RES){const v=Number(e.c&&e.c[r]);if(Number.isFinite(v)&&v>0)g[r]=Math.min(v,50000);}if(!Object.keys(g).length)continue;
    const o={t:e.t,d:Number.isInteger(e.d)?clamp(e.d,0,WND_N-1):0,c:g};if(e.f===1)o.f=1;h.push(o);}
    if(h.length)n.wnd.h=h;}
});
/* each gift in the region's happenings (Region › Happenings and the region chat's): who gave what, and whether it finished
   a phase. A record from before gifts were kept one by one shows its last gift, without the amounts */
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!wndMine(n)||!wndGave(n.wnd))return [];
  const nm=nationLink(x.id,n.name,x.me),st=`<button type="button" class="linkish" data-act="go" data-v="wonder">${esc(wndName().replace(/^The /,'the '))}</button>`;
  const H=Array.isArray(n.wnd.h)?n.wnd.h:[];
  if(!H.length)return n.wnd.t>0&&n.wnd.t<=now?[{t:n.wnd.t,txt:`${nm} gave to ${st}.`}]:[];
  return H.filter(e=>e.t<=now).map(e=>({t:e.t,txt:`${nm} gave ${list(RES.filter(r=>e.c[r]>0).map(r=>fmt0(e.c[r])+' '+resName(r)))} to ${st}.${e.f&&WND_PH[e.d]?(e.d===WND_N-1?' That finished the statue, and work may begin on the Great Lighthouse.':` That finished phase ${e.d+1} of ${WND_N}: ${esc(WND_PH[e.d][0].toLowerCase())}.`):''}`}));
});
NORM_HOOKS.push((n,d)=>{
  const x=d&&d.wnx;if(!x||typeof x!=='object')return;
  n.wnx={u:Array.isArray(x.u)?[...new Set(x.u.filter(i=>Number.isInteger(i)&&i>=0&&i<WND_N))].sort((a,b)=>a-b):[],l:Number.isInteger(x.l)?clamp(x.l,0,999):0};if(x.pt===1)n.wnx.pt=1;
});
UNLOCKS['t-patron']={k:'title',n:'the Patron',src:'wonder'};
/* the Patron: a nation that gave to its statue and saw it finished. Its record keeps the phases it saw finished (n.wnd.ph),
   so the title stays with it after a move, and once it gives to another region's statue, in what it keeps (n.wnx.pt);
   once it counted only while the nation was still in that region */
const wndGave=w=>!!w&&RES.some(r=>num0(w.c&&w.c[r])>0);
UNLOCK_SOURCES.push({earned:n=>{try{if(!n||n.npc)return [];if(n.wnx&&n.wnx.pt===1)return ['t-patron'];const w=n.wnd;if(!wndGave(w))return [];
  return (w.ph||0)>=WND_N||wndMine(n)&&wndState().done>=WND_N?['t-patron']:[];}catch(e){return [];}},
  how:id=>id==='t-patron'?'Help build the Great Statue of your region, and see it finished.':null});

/* ── the phases' rewards ──
   Every nation that gave to a phase gets, once that phase is finished, WND_LAND land credits and a keepsake for
   Customise made for that phase (WND_KEEP, earned no other way, so a nation that never gave has none of them).
   n.wnd.g lists the phases the nation gave to, and a phase counts once the record's own ph has passed it, so the
   reward is read from the nation's own record like every other land credit, and other games and the admins' checks
   see the same. A nation that moves and then gives to another region's statue keeps what it had earned (n.wnx). */
const WND_LAND=2,WND_KEEP=['p-hoarding','f-stone','s-cast','m-drape','a-bronzegreen','e-arm','t-monumental','c-scroll','p-leaf','pn-statue'];
Object.assign(UNLOCKS,{'p-hoarding':{k:'pattern',n:'Site hoarding',src:'wonder'},'f-stone':{k:'frame',n:'Dressed stone',src:'wonder'},
  's-cast':{k:'stamp',n:'Cast in bronze',src:'wonder'},'m-drape':{k:'motto',n:'Drapery',src:'wonder'},'a-bronzegreen':{k:'accent',n:'Bronze Green',src:'wonder'},
  'e-arm':{k:'emblem',n:'Raised arm',src:'wonder'},'t-monumental':{k:'title',n:'the Monumental',src:'wonder'},'c-scroll':{k:'charge',n:'Scroll',src:'wonder'},
  'p-leaf':{k:'pattern',n:'Gold leaf',src:'wonder'},'pn-statue':{k:'pin',n:'Little statue',src:'wonder'}});
CZ_EMBS.push('e-arm');CZ_CHB.scroll='a scroll';
const wndRewarded=n=>n&&!n.npc&&n.wnd?(n.wnd.g||[]).filter(i=>i<(n.wnd.ph||0)):[];
const wndLand=n=>n&&!n.npc?WND_LAND*wndRewarded(n).length+(n.wnx&&Number.isInteger(n.wnx.l)?n.wnx.l:0):0;
/* the record sees phases finish (ph rises): the phases it gave to among them are its rewards, noted in its log */
function wndRaise(n,d,now){
  const was=n.wnd.ph||0;if(!(d>was))return [];
  const got=(n.wnd.g||[]).filter(i=>i>=was&&i<d);n.wnd.ph=d;
  if(got.length){n.log=n.log||[];for(const i of got)n.log.unshift({t:now||Date.now(),k:'wndr',a:String(i)});n.log=n.log.slice(0,60);}
  return got;
}
const wndPart=i=>`For your part: ${WND_LAND} land credits, and new in Customise: ${achUnlockWords(WND_KEEP[i])}.`;
const wndRewardText=i=>`Phase ${i+1} of ${WND_N} of ${wndName().replace(/^The /,'the ')} is finished. ${wndPart(i)}`;
landEarned=(f=>function(n){return f.apply(this,arguments)+wndLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+wndLand(n);})(earnedAt);
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc?[...new Set(wndRewarded(n).concat((n.wnx&&n.wnx.u)||[]))].map(i=>WND_KEEP[i]):[],
  how:id=>{const i=WND_KEEP.indexOf(id);return i<0?null:`Give to phase ${i+1} of your region’s Great Statue (${WND_PH[i][0].toLowerCase()}), and see that phase finished.`;}});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='wonder'?{label:'Visit the statue',view:'wonder',target:'.wd-phs'}:f.apply(this,arguments);})(uxUnlockInfo);
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='wndr'&&WND_KEEP[+l.a]).map(l=>({t:l.t,k:'wndr',kl:'The Great Statue',txt:wndRewardText(+l.a),go:'wonder',links:[{kind:'unlock',id:WND_KEEP[+l.a]}]})));

/* the keepsakes' art: hoarding planks, dressed stone, a bronze stamp, a raised arm, a scroll, gold leaf and a
   little statue over the capital (drapery and bronze green are in the styles) */
czStampArt=(f=>function(s){return s==='s-cast'?'<span class="cz-enx cz-enx-cast">Cast in bronze</span>':f.apply(this,arguments);})(czStampArt);
czCharge=(f=>function(k,c,d,flat){
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(k==='scroll')return czSil([['M30,20H70V82H30Z',0],['M30,13H70A7,7 0 0 1 70,27H30A7,7 0 0 1 30,13Z',0],['M30,75H70A7,7 0 0 1 70,89H30A7,7 0 0 1 30,75Z',0]],c,d,flat)
    +L('M37,37H63M37,45H63M37,53H63M37,61H55',1.7)+L('M30,20A7,7 0 0 0 30,13M70,82A7,7 0 0 1 70,89',1.1);
  /* flag emblem only: the statue's raised arm (a cubit arm erect), its fist round the rolled edict */
  if(k==='arm')return czSil([['M47,95L50,52',18],['M33,84L66,86L64,97L31,95Z',0],[czEll(51,40,14,12,0),0],['M20,33H82V45H20Z',0],[czCirc(20,39,7.5),0],[czCirc(82,39,7.5),0]],c,d,flat)
    +L('M44,30V50M51,29V51M58,30V50',1.3)+L('M39,46Q44,51 52,49',1.4)+L('M20,35A4,4 0 1 1 20,43M82,35A4,4 0 1 0 82,43',1.1)+L('M34,89L64,91',1.2);
  return f.apply(this,arguments);
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-arm')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('arm',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-hoarding'&&p!=='p-leaf')return f.apply(this,arguments);
  const id='czp'+(++czSeq),q=v=>(+v).toFixed(1),dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="1.3" fill="currentColor" stroke="none"/>`;let b='';
  if(p==='p-hoarding')b=`<defs><pattern id="${id}" width="26" height="320" patternUnits="userSpaceOnUse"><path d="M.5,0V320M0,64H26M0,256H26"/>${dot(5,59)+dot(21,59)+dot(5,261)+dot(21,261)}</pattern></defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/>`;
  else{const r=rng(seed||7);for(let i=0;i<80;i++){const x=1000-Math.pow(r(),1.4)*900,y=r()*320,s=4+r()*9,a=r()*90;b+=`<rect x="${q(x-s/2)}" y="${q(y-s/2)}" width="${q(s)}" height="${q(s)}" transform="rotate(${q(a)} ${q(x)} ${q(y)})"${r()<.4?' fill="currentColor" fill-opacity=".25"':''}/>`;}}
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${b}</g></svg>`;
})(czPatSVG);
CZ_FR['f-stone']=[18,18,264];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-stone')return f.apply(this,arguments);
  /* courses of dressed stone: joints along the top and bottom, staggered, and down the sides */
  const q=v=>(+v).toFixed(2);let j='';
  for(let x=0;x<300;x+=37.5)j+=`M${q(x+18.75)},0V18M${q(x)},${q(H-18)}V${q(H)}`;
  for(let y=46;y<H-18;y+=28)j+=`M0,${q(y)}H18M282,${q(y)}H300`;
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4dcc7"/><stop offset=".55" stop-color="#cfc4aa"/><stop offset="1" stop-color="#b8ac90"/></linearGradient></defs><rect width="300" height="${H}" fill="url(#${id})"/><path d="${j}" stroke="#8f8468" stroke-width="1" fill="none"/><rect x="1" y="1" width="298" height="${q(H-2)}" fill="none" stroke="#fffaf0" stroke-opacity=".6" stroke-width="1.2"/><rect x="17" y="17" width="266" height="${q(H-34)}" fill="none" stroke="#7d725a" stroke-width="1.4"/>`,''];
})(czFrameArt);
const WND_PIN='<path d="M49,46H63V41H49Z" fill="#d8cfb9" stroke="currentColor" stroke-width="1"/><path d="M52,41L53.5,27H58.5L60,41Z" fill="#5f8a74" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><circle cx="56" cy="23.5" r="3" fill="#5f8a74" stroke="currentColor" stroke-width="1"/><path d="M58,29L63,16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="61.5" y="11" width="4" height="5" fill="#e2b13c" stroke="currentColor" stroke-width=".8"/>';
pnSVG=(f=>function(id,n){const h=f.apply(this,arguments);return id==='pn-statue'?h.replace('</svg>',()=>WND_PIN+'</svg>'):h;})(pnSVG);
/* lower right of the capital, like the other pins, moved down clear of any name label */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-statue')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-25*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const base=new Path2D(),body=new Path2D(),arm=new Path2D();
    base.rect(bx-1*u,by-5*u,12*u,5*u);
    body.moveTo(bx+2*u,by-5*u);body.lineTo(bx+3.2*u,by-15*u);body.lineTo(bx+6.8*u,by-15*u);body.lineTo(bx+8*u,by-5*u);body.closePath();
    body.moveTo(bx+7.4*u,by-17.5*u);body.arc(bx+5*u,by-17.5*u,2.4*u,0,Math.PI*2);
    arm.moveTo(bx+6.5*u,by-13.5*u);arm.lineTo(bx+10*u,by-22*u);
    g.strokeStyle=M.col.sheet;g.lineWidth=4.5;g.stroke(base);g.stroke(body);g.stroke(arm);
    g.fillStyle=M.col.sheet;g.fill(base);g.strokeStyle=M.col.ink;g.lineWidth=1.1;g.stroke(base);
    g.fillStyle='#5f8a74';g.fill(body);g.stroke(body);g.lineWidth=1.7;g.stroke(arm);
    g.fillStyle='#e2b13c';g.fillRect(bx+8.8*u,by-25*u,3*u,3.2*u);g.lineWidth=.8;g.strokeRect(bx+8.8*u,by-25*u,3*u,3.2*u);});
}});

/* ── the robot vacuum over the capital (the edict “Clean Getaway”): the runaway that now leads the street sweepers,
   in its small hat. The hat band is the nation's own colour. ── */
const VAC_PIN=col=>`<path d="M49,38V42A9,3.4 0 0 0 67,42V38Z" fill="#2f353b" stroke="currentColor" stroke-width="1"/><ellipse cx="58" cy="38" rx="9" ry="3.4" fill="#6c7680" stroke="currentColor" stroke-width="1"/><path d="M50.6,39.6A9,3.4 0 0 0 55,41.2" fill="none" stroke="#a3adb6" stroke-width=".8"/><circle cx="63.2" cy="38.2" r=".95" fill="#7be07b"/><path d="M55.6,36.8V29.6H60.4V36.8Z" fill="#1e1e1e" stroke="currentColor" stroke-width=".6"/><rect x="55.6" y="34.4" width="4.8" height="1.4" fill="${col}"/><ellipse cx="58" cy="36.8" rx="4.6" ry="1.2" fill="#1e1e1e" stroke="currentColor" stroke-width=".6"/>`;
pnSVG=(f=>function(id,n){const h=f.apply(this,arguments);return id==='pn-vacuum'?h.replace('</svg>',()=>VAC_PIN(nationColor(n))+'</svg>'):h;})(pnSVG);
/* lower right of the capital, like the other pins, moved down clear of any name label */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-vacuum')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-14*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const cx=bx+7*u,cy=by-4.4*u,rx=7*u,ry=2.7*u,h=2.6*u;
    const bot=new Path2D(),side=new Path2D(),lid=new Path2D(),hat=new Path2D(),brim=new Path2D();
    bot.ellipse(cx,cy+h,rx,ry,0,0,Math.PI*2);side.rect(cx-rx,cy,2*rx,h);lid.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
    hat.rect(cx-1.9*u,cy-7.6*u,3.8*u,6.3*u);brim.ellipse(cx,cy-1.3*u,3.6*u,1*u,0,0,Math.PI*2);
    /* a paper halo first, so the vacuum reads on land of any colour */
    g.strokeStyle=M.col.sheet;g.lineWidth=4.5;for(const q of [bot,side,lid,hat,brim])g.stroke(q);
    g.fillStyle='#2f353b';g.fill(bot);g.fill(side);g.strokeStyle=M.col.ink;g.lineWidth=1;g.stroke(bot);
    g.beginPath();g.moveTo(cx-rx,cy);g.lineTo(cx-rx,cy+h);g.moveTo(cx+rx,cy);g.lineTo(cx+rx,cy+h);g.stroke();
    g.fillStyle='#6c7680';g.fill(lid);g.stroke(lid);
    g.beginPath();g.arc(cx+4.2*u,cy+.2*u,.8*u,0,Math.PI*2);g.fillStyle='#7be07b';g.fill();
    g.fillStyle='#1e1e1e';g.fill(hat);g.lineWidth=.8;g.stroke(hat);g.fillStyle=x.col;g.fillRect(cx-1.9*u,cy-3.4*u,3.8*u,1.2*u);
    g.fillStyle='#1e1e1e';g.fill(brim);g.stroke(brim);});
}});

/* ── drawing: the statue, phase by phase (in a 240 × 320 box). A finished part is solid; the one being built rises
   from the bottom as its phase fills, behind scaffolding; later ones are a faint outline. ── */
/* the parts, bottom to top, one for each of the first eight phases: y is the band a part rises through while it is
   built, m its material (stone, or metal: bronze, gold once gilded), d the solid shape and x its carved detail */
const WND_PARTS=[
  {y:[276,300],m:'s',d:'M26,300V288H214V300ZM40,288V278H200V288Z',x:'M26,294H214M58,288V300M92,288V300M126,288V300M160,288V300M194,288V300M70,278V288M110,278V288M150,278V288M184,278V288'},
  {y:[204,278],m:'s',d:'M62,278V271H178V278ZM70,271V214H170V271ZM64,214V206H176V214Z',x:'M82,224H158V262H82ZM92,236H148M98,244H142M104,252H136'},
  {y:[194,208],m:'b',d:'M97,207C96,200 101,196 108,196L117,198L118,207ZM124,207L125,198L134,196C141,196 146,200 145,207Z',x:'M104,201H110M132,201H138'},
  {y:[146,206],m:'b',d:'M93,205C95,186 99,166 105,148H137C143,166 147,186 149,205C134,209 108,209 93,205Z',x:'M107,152C104,170 102,188 101,204M115,151C114,170 113,190 113,206M125,151C126,170 127,190 128,206M134,152C137,170 140,188 142,204M96,196C112,201 130,201 146,196'},
  {y:[104,152],m:'b',d:'M105,150C103,134 104,118 109,110C116,105 126,105 133,110C138,118 139,134 137,150Z',x:'M110,112C120,126 128,138 136,150M108,120C116,130 124,140 131,150M114,110C120,113 124,113 128,110'},
  {y:[54,170],m:'b',d:'M109,112C99,124 96,144 98,168L105,169C105,149 107,132 114,121ZM130,112C140,98 145,82 146,64L155,63C155,84 149,104 137,120Z',x:'M99,158H106M150,62C152,58 156,58 157,62'},
  {y:[72,112],m:'b',d:'M115,111V100H127V111ZM121,74C128,74 132,80 132,88C132,97 127,102 121,102C115,102 110,97 110,88C110,80 114,74 121,74Z',x:'M111,84C114,78 128,78 131,84M110,86L107,83M132,86L135,83M114,80L111,77M128,80L131,77M117,93C119,95 123,95 125,93'},
  {y:[18,64],m:'b',d:'M138,58V26H170V58Z',x:'M136,26C136,21 172,21 172,26C172,31 136,31 136,26ZM136,58C136,53 172,53 172,58C172,63 136,63 136,58ZM143,36H165M143,41H165M143,46H160M143,51H163'}];
function wndSVG(done,frac,o){
  o=o||{};const id='wd'+(++czSeq),fin=done>=WND_N,gilt=done>=9,gilding=done===8;
  const M={s:[`url(#${id}s)`,'#7d715a'],b:[`url(#${id}b)`,'#2e4a3f'],g:[`url(#${id}g)`,'#7d5a0c']};
  const mat=(p,gold)=>p.m==='s'?M.s:gold?M.g:M.b;
  const shape=(p,m,cls)=>`<g class="wd-p ${cls}"><path d="${p.d}" fill="${m[0]}" stroke="${m[1]}"/>${p.x?`<path d="${p.x}" class="wd-ln" stroke="${m[1]}"/>`:''}</g>`;
  let body='',gold='';
  WND_PARTS.forEach((p,i)=>{
    if(i<done)body+=shape(p,mat(p,gilt),'wd-on');
    else if(i===done){const cut=p.y[1]-(p.y[1]-p.y[0])*frac;
      body+=`<path d="${p.d}" class="wd-ghost"/><clipPath id="${id}c${i}"><rect x="0" y="${cut.toFixed(1)}" width="240" height="320"/></clipPath><g clip-path="url(#${id}c${i})">${shape(p,mat(p,false),'wd-on')}</g>`;}
    else body+=`<path d="${p.d}" class="wd-ghost"/>`;
    if(gilding&&p.m==='b')gold+=shape(p,M.g,'wd-on');
  });
  /* the gilding climbs the figure as its phase fills */
  if(gilding&&frac>0){const top=206-(206-18)*frac;body+=`<clipPath id="${id}gc"><rect x="0" y="${top.toFixed(1)}" width="240" height="320"/></clipPath><g clip-path="url(#${id}gc)">${gold}</g>`;}
  /* scaffolding round what is being built, with planks, braces and, once there is height to lift to, a crane */
  let scaf='';
  if(!fin&&done<9){const p=WND_PARTS[Math.min(done,7)],y0=Math.max(14,(done>=8?18:p.y[0])-8),y1=done<2?300:278,x0=done<2?20:84,x1=done<2?220:164;let s='';
    for(let x=x0;x<=x1+0.1;x+=(x1-x0)/3)s+=`M${x.toFixed(1)},${y1}V${y0}`;
    for(let y=y1-14;y>y0;y-=24)s+=`M${x0-4},${y}H${x1+4}`;
    let br='';for(let y=y1;y-24>y0;y-=48)br+=`M${x0},${y}L${(x0+x1)/2},${y-24}L${x1},${y}`;
    scaf=`<g class="wd-scaf"><path d="${s}"/><path d="${br}" class="wd-br"/></g>`;
    if(done>=2){const hook=Math.max(y0+6,p.y[0]+6);scaf+=`<g class="wd-crane"><path d="M206,300V22M200,300H212M206,26H118M206,26L188,44M198,26L206,40M124,26V${hook}"/><rect x="120" y="${hook}" width="8" height="6"/><rect x="200" y="30" width="12" height="9"/></g>`;}}
  /* the unveiling: a crowd gathers as its phase fills; finished, bunting, light and fireworks */
  let crowd='';const ppl=fin?24:done===9?Math.round(24*frac):0;
  for(let i=0;i<ppl;i++){const x=8+(i*37%224),h=7+(i*13%5);crowd+=`<g class="wd-ppl" transform="translate(${x},${312-h})"><circle cx="0" cy="0" r="2.4"/><path d="M-3,${h}C-3,3 3,3 3,${h}Z"/></g>`;}
  let party='';
  if(fin||done===9&&frac>0){const k=fin?1:frac;let fl='';for(let i=0;i<10;i++){if(i/10>k)break;const t=i/9,x=40+t*160,y=236+Math.sin(t*Math.PI)*18;fl+=`<path d="M${(x-5).toFixed(1)},${y.toFixed(1)}l5,10l5,-10z" fill="${['#c0282d','#e2b13c','#2457a6','#23804a'][i%4]}"/>`;}
    party=`<path d="M36,234Q120,${fin?274:262} 204,234" fill="none" stroke="#6b5a3a" stroke-width=".8"/>${fl}`;}
  let rays='';if(fin){rays=`<g class="wd-rays">${Array.from({length:12},(_,i)=>`<path d="M121,90L${(121+150*Math.cos(i*Math.PI/6)).toFixed(1)},${(90+150*Math.sin(i*Math.PI/6)).toFixed(1)}"/>`).join('')}</g>`;
    party+=[[38,52,'#e2b13c'],[200,64,'#c0282d'],[28,140,'#2457a6'],[212,150,'#e2b13c'],[62,20,'#23804a'],[186,18,'#e2b13c']].map(([x,y,c],i)=>`<g class="wd-fw" style="--d:${i*0.45}s;color:${c}" transform="translate(${x},${y})">${Array.from({length:8},(_,k)=>`<path d="M0,-4V-11" transform="rotate(${k*45})"/>`).join('')}<circle r="1.6"/></g>`).join('');}
  const lab=o.label||`${wndName()}: ${fin?'finished':`phase ${done+1} of ${WND_N}, ${Math.floor(frac*100)}% built`}`;
  return `<svg class="wd-svg${o.cls?' '+o.cls:''}" viewBox="0 0 240 320" role="img" aria-label="${esc(lab)}"><defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fin?'#f6e3b4':'#dbe8ef'}"/><stop offset="1" stop-color="${fin?'#fbf3df':'#f3f1ea'}"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fb8a3"/><stop offset=".45" stop-color="#5f8a74"/><stop offset="1" stop-color="#36584a"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".4" stop-color="#e0b443"/><stop offset=".75" stop-color="#b8861c"/><stop offset="1" stop-color="#8a6410"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e3dac4"/><stop offset="1" stop-color="#b9ad94"/></linearGradient></defs>
    <rect width="240" height="320" fill="url(#${id}sky)"/>
    <path d="M0,262C40,246 70,252 104,242C140,232 176,248 240,236V300H0Z" fill="#c9d5bf" opacity=".7"/>
    <rect y="300" width="240" height="20" fill="#a9b994"/><ellipse cx="120" cy="301" rx="104" ry="4" fill="#000" opacity=".12"/>
    ${rays}${body}${scaf}${party}${crowd}</svg>`;
}
/* ── the page ── */
function wndView(now){
  const n=S.nation;if(!n)return '';const W=wndState(),fin=W.done>=WND_N,st=stockNow(n,now),mine=W.who.find(x=>x.me);
  const gave=wndMine(n)?n.wnd.g||[]:[];
  const ph=wndPhList(W,gave);
  const give=fin?'':RES.filter(r=>(W.need[r]||0)>0).map(r=>{const left=W.need[r],have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="wd-give" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<1?' disabled':''}>${l}</button>`;};
    return `<div class="wd-give"><span class="wd-gr"><b>${esc(cap1(resName(r)))}</b><span class="hint">${fmtAmt(left)} still needed · you have ${have}</span></span><span class="wd-gb">${b(10,'Give 10')}${b(50,'Give 50')}${b(Infinity,'Give what I can')}</span></div>`;}).join('');
  const plaque=wndPlaque(W);
  return `<header class="vh"><p class="eyebrow">A wonder of ${esc(REG.the)}</p><h1>${esc(wndName())}</h1><p>A statue at the heart of ${esc(REG.the)}, raised by its player nations together. Every phase needs resources from all of you; give what you can spare, and watch it rise. Computer nations, as usual, have sent their apologies. Once it is finished, work begins on a Great Lighthouse on the coast.</p></header>${fin?'':c3Strip(n,now)}
  <div class="wd-grid">
    <figure class="wd-fig paper">${wndSVG(W.done,W.frac,{cls:'wd-big'})}<figcaption><span class="lbl">${fin?'Finished':`Phase ${W.done+1} of ${WND_N}`}</span><b>${esc(fin?'Unveiled, gilded and much photographed':WND_PH[W.done][0])}</b>${fin?'':`<span class="hint">${Math.floor(W.frac*100)}% of this phase is built.</span>`}</figcaption></figure>
    <div class="wd-side">
      ${fin?`<section class="wd-box"><h2 class="h2">Finished</h2><p>The statue stands over ${esc(REG.the)}. ${mine?`${esc(n.name)} is on the plaque, and may style itself <b>“the Patron”</b> in Customise.`:'Your nation gave nothing towards it, which the guides mention on every tour.'}</p></section>`
        :OBS?`<section class="wd-box"><h2 class="h2">Gifts</h2><p class="hint">The players of ${esc(REG.the)} give to this phase from here. ${obsWord()}, you see the statue as they do.</p></section>`
        :`<section class="wd-box"><h2 class="h2">Give to this phase</h2><p class="hint">Gifts come from your stock, and count only towards what this phase still needs.${mine?` You have given ${esc(costText(Object.fromEntries(RES.filter(r=>mine.c[r]>0).map(r=>[r,Math.round(mine.c[r])]))))} so far.`:''}</p>${give}</section>`}
      <section class="wd-box"><h2 class="h2">The plaque</h2>${plaque}</section>
    </div>
  </div>
  <section class="wd-box wd-phs"><h2 class="h2">Ten phases</h2><ol class="wd-phl">${ph}</ol></section>`;
}
/* the statue's ten phases as a list, with what each pays and whether it is this nation's, and its plaque (the page, and its
   place under Past projects once the lighthouse has taken over the page) */
function wndPhList(W,gave){
  return WND_PH.map(([t,d,c],i)=>{const s=i<W.done?'done':i===W.done?'now':'later';
    const rw=`<span class="wd-ph-r">For every nation that gives to it: ${WND_LAND} land credits and ${esc(achUnlockWords(WND_KEEP[i]))}${gave.includes(i)?i<W.done?' · <b>Yours</b>':' · <b>Yours once it is finished</b>':''}</span>`;
    return `<li class="wd-ph ${s}"><span class="wd-ph-n num" aria-hidden="true">${i<W.done?'✓':i+1}</span><span class="wd-ph-b"><b>${esc(t)}</b><span class="hint">${esc(d)}</span><span class="wd-ph-c">${esc(costText(c))}</span>${rw}${s==='now'?`<span class="bar" role="img" aria-label="${Math.floor(W.frac*100)}% built"><i style="width:${(W.frac*100).toFixed(1)}%"></i></span>`:''}</span></li>`;}).join('');
}
function wndPlaque(W){
  return W.who.length?`<ol class="wd-who">${W.who.slice(0,12).map(x=>`<li class="${x.me?'me':''}"><span>${nationLink(x.id,x.name,x.me)}</span><span class="hint">${esc(costText(Object.fromEntries(RES.filter(r=>x.c[r]>0).map(r=>[r,Math.round(x.c[r])]))))}</span></li>`).join('')}</ol>${W.who.length>12?`<p class="hint">And ${W.who.length-12} more.</p>`:''}`
    :'<p class="hint">No nation has given anything yet. The first gift puts your name at the top of the plaque.</p>';
}
EXT_PAGES.push('wonder');NAV_LABELS.wonder='Great Statue';NAV_WORDS.wonder='wonder statue great monument build pool resources region together';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('wonder'))g.v.splice(g.v.indexOf('world')+1||g.v.length,0,'wonder');})();
VIEWS_EXT.wonder=now=>wndView(now);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="wd-give"]');if(!el||!S.nation)return;wndGive(el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);});

/* ── on the map: the statue stands on the land nearest the middle of the map: the charted map's, which the frontier grew
   east and south of, so that the statue (and the lighthouse beside it) stayed where they stood (19 Nov 2026) ── */
let wndCellMemo={m:null,c:-1};
function wndCell(){
  if(wndCellMemo.m===MAP)return wndCellMemo.c;let best=-1,bd=Infinity;const mx=(HEX_W*CHART_COLS+HEX_W/2)/2,my=(1.5*HEX_R*(CHART_ROWS-1)+2*HEX_R)/2;
  for(let c=0;c<MAP.N;c++){if(MAP.T[c]<2||MAP.T[c]===4)continue;const d=(MAP.cx[c]-mx)**2+(MAP.cy[c]-my)**2;if(d<bd){bd=d;best=c;}}
  wndCellMemo={m:MAP,c:best};return best;
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const c=wndCell();if(c<0)return;const [x,y]=M.scr(c);if(x<-30||y<-40||x>M.w+30||y>M.h+30)return;
  const W=wndState(),g=M.g,k=Math.max(0.25,W.done/WND_N),H=26*k,gold=W.done>=9;
  g.save();g.translate(x,y);g.lineJoin='round';
  g.fillStyle=M.col.sheet;g.strokeStyle=M.col.ink;g.lineWidth=1;g.beginPath();g.rect(-8,-4,16,5);g.fill();g.stroke();
  if(W.done>0){g.fillStyle=gold?'#d4a52a':'#5f7f6e';g.beginPath();g.moveTo(-4,-4);g.lineTo(4,-4);g.lineTo(2.5,-4-H*0.7);g.lineTo(-2.5,-4-H*0.7);g.closePath();g.fill();g.stroke();
    if(W.done>=7){g.beginPath();g.arc(0,-4-H*0.78,2.6,0,Math.PI*2);g.fill();g.stroke();}
    if(W.done>=6){g.beginPath();g.moveTo(2,-4-H*0.6);g.lineTo(6,-4-H);g.stroke();}}
  if(W.done<WND_N){g.strokeStyle=M.col.ink;g.globalAlpha=0.55;g.beginPath();g.moveTo(-7,-4);g.lineTo(-7,-4-26*Math.min(1,k+0.15));g.moveTo(7,-4);g.lineTo(7,-4-26*Math.min(1,k+0.15));g.stroke();g.globalAlpha=1;}
  if(M.s*HEX_W>=13){g.font='italic 600 11.5px '+MAP_FONT;g.textAlign='center';g.fillStyle=M.col.ink;g.fillText(W.done>=WND_N?'The Great Statue':`The Great Statue · ${W.done}/${WND_N}`,0,14);}
  g.restore();
}});
MAP_TIP.push(ctx=>ctx.cell>=0&&ctx.cell===wndCell()&&(ctx.kind==='main'||ctx.kind==='visit')?(()=>{const d=wndPhase();return `${wndName()} · ${d>=WND_N?'finished':`phase ${d+1} of ${WND_N}`}`;})():null);
MAP_PANEL.push(ctx=>{if(ctx.cell==null||ctx.cell!==wndCell())return '';const W=wndState();
  return `<div class="wd-pn"><p class="eyebrow">A wonder of the region</p><p><b>${esc(wndName())}</b>: ${W.done>=WND_N?'finished.':`phase ${W.done+1} of ${WND_N}, ${Math.floor(W.frac*100)}% built.`}</p><div class="row"><button type="button" class="btn ghost" data-act="go" data-v="wonder">Visit the statue</button></div></div>`;});
MAP_LEGEND.push(()=>`<span class="lg"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="2" y="12" width="10" height="3" fill="var(--sheet)" stroke="currentColor"/><path d="M5 12h4l-1-8H6Z" fill="#5f7f6e" stroke="currentColor" stroke-width=".8"/></svg>The Great Statue</span>`);
NOTIF_SOURCES.push(n=>{if(!wndMine(n))return [];const W=wndState();return W.done>(n.wnd.ph||0)?[{t:Date.now(),k:'wnd',kl:'The Great Statue',txt:W.done>=WND_N?`${wndName()} is finished.`:`Phase ${W.done} of ${WND_N} of ${wndName().replace(/^The /,'the ')} is complete.`,go:'wonder'}]:[];});
/* the call for help: once any nation has given, the Office of Monuments writes to every player nation of the region, dated
   from the first gift (the starter stays anonymous). A finished statue needs no help, so then only nations that had
   opened the letter keep it. */
OFFICES['office-monuments']={name:'The Office of Monuments and Public Works',go:['wonder','Visit the statue'],
  seal:'<svg viewBox="0 0 36 24" role="img" aria-label="Seal of the Office of Monuments"><rect width="36" height="24" fill="#ebe3cd"/><g transform="translate(6 0)" fill="none" stroke="#2e4a3f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21h6M8 21l1-4h6l1 4"/><path d="M10.5 17v-5.5l-1.5-3h6l-1.5 3V17"/><circle cx="12" cy="6" r="2"/><path d="M14.5 8.5 17 3.5"/></g></svg>'};
DM_SOURCES.push(n=>{
  const W=wndState();if(!W.who.length||!W.start)return [];
  if(W.done>=WND_N&&!(n.seenDm||{})['office-monuments'])return [];
  const the=REG.the,st=wndName().replace(/^The /,'the ');
  return [{peer:'office-monuments',t:W.start,x:`To every nation of ${the},

A nation of this region has driven the first pile into the central plain and declared, with some confidence, that ${st} has begun.

A statue of this size cannot be built by one nation, however enthusiastic. All help is requested. Timber and iron are wanted first, for the foundations; oil, goods and food will be needed higher up.

Give what your stores can spare on the Great Statue page, under Abroad. Every nation that gives to a phase receives ${WND_LAND} land credits and a keepsake for Customise when that phase is finished, and every nation that has given something by the time the cloth comes off may style itself “the Patron”.

The wording of the inscription is still undecided. This office does not answer letters, so arguments about it are best kept to the region’s board.

The Office of Monuments and Public Works, ${REG.name}`}];
});
HELP_EXT.push({k:'wonder',t:'The Great Statue',body:()=>`<p>At the heart of every region stands, eventually, its Great Statue. Its player nations build it together, in ten phases from the foundations to the unveiling; each phase needs timber, iron, oil, goods or food, and any player nation may give from its stock on the <button type="button" class="linkish" data-act="go" data-v="wonder">Great Statue</button> page. A gift counts only towards what the phase still needs. Once the first gift is made, the Office of Monuments and Public Works writes to every nation of the region, in Messages, to ask for help. Finished phases stay finished. When a phase is finished, every nation that gave to it receives ${WND_LAND} land credits and a keepsake for Customise made for that phase, which no other way of playing gives. Every nation that gave something may style itself “the Patron” once the statue is unveiled, and a few edicts reach the desk as the statue rises.</p>`});

/* the statue's own edicts: they reach the desk as it rises, and tell its story. Numbered after the twenty-five, so no
   older number moves; each waits for its phase (wndPhase counts the phases finished). */
const WND_ISSUES=[
{id:'wnd-hoarding',c:'culture',t:'Paint the Hoarding',req:n=>wndPhase()>=1,q:'The Great Statue of the Meridian Reach is rising at the heart of the region, and the plank hoarding round its building site now runs for two miles. Every nation that gave timber has been offered a stretch of it. The {D} stretch is still bare, and a delegation of art students has been camped outside it since dawn with forty tins of paint.',o:[
 {t:'“Let the students loose,” says gallery owner Prudence Brambleton. “Two miles of public wall is the biggest canvas this region has ever offered. Paint it as only {N} would.”',e:{culture:3,happy:1,weird:1},fx:'the {D} stretch of the statue’s hoarding is the most photographed wall in the Meridian Reach'},
 {t:'“Rent it out,” says advertising executive Ewan Tannahill. “The whole region walks past that hoarding. A wall that size should be paying for its own paint.”',e:{econ:2,wealth:1,culture:-1},fx:'the {D} stretch of the statue’s hoarding advertises soap, sausages and a dentist in {CAP}'},
 {t:'“Paint it the colours of the flag and leave it at that,” says Culture Minister {CUL}. “It is a fence. It does not need to have opinions.”',e:{cons:2,happy:-1},fx:'the {D} stretch of the statue’s hoarding is painted in the national colours, and nothing else'}]},
{id:'wnd-story',c:'culture',t:'Why a Statue?',req:n=>wndPhase()>=2,q:'Historians in {CAP} have found the oldest plan for the Great Statue: a drawing from the Congress of the Fords, three hundred years ago, when the first nations of the Meridian Reach met on a river island to stop fighting over who owned the fish. They agreed to raise a figure holding the first law they had written together, and then argued about the budget until the congress broke up. The plinth they began is still under the new foundations.',o:[
 {t:'“Teach it in every school,” says history teacher Odile Dravenport. “Children should know that the statue is three hundred years late, and why.”',e:{edu:3,culture:1},fx:'every {D} schoolchild can recite the first law of the Congress of the Fords, and the budget argument that followed'},
 {t:'“Put the old drawing on show,” says museum curator Caspian Winterbourne. “People will cross the region to see the plan for a statue that took three centuries to start.”',e:{tour:3,culture:2,econ:-1},fx:'the Congress of the Fords drawing hangs in {CAP}, with a queue outside'},
 {t:'“Re-stage the congress, on the same river island,” says festival director Fenella Gorsedge. “Costumes, fish and an argument about money, exactly as it was.”',e:{happy:2,weird:2,tour:1},fx:'the Congress of the Fords is re-enacted every summer, and still breaks up over the budget'}]},
{id:'wnd-inscription',c:'society',t:'Words for the Plinth',req:n=>wndPhase()>=3,q:'The plinth of the Great Statue has a smooth face of stone waiting for an inscription, and each nation that helped may propose the words. The committee will choose one. {N} must send its proposal by Friday, and the Speaker has already received four hundred suggestions, two of them printable.',o:[
 {t:'“Every name, of every nation that carried a stone,” says civil servant Agnieszka Strathmore. “A wonder built together should say so, in small letters, all the way round.”',e:{equal:2,pol:1},fx:'{N} proposed that the plinth list every nation that helped, which would take nine lines and a ladder'},
 {t:'“A line in {LANG}, from our oldest song,” says poet Tiberius Ostrowick. “Short, beautiful, and something the other nations will have to look up.”',e:{culture:3,cons:1},fx:'{N} proposed a line in {LANG} for the plinth, and the committee is still looking it up'},
 {t:'“Propose nothing at all,” says philosopher Bartholdy Quenby. “A statue that has to explain itself is not a very good statue.”',e:{weird:2,cons:-1},fx:'{N} proposed a blank plinth, which several nations took as an insult and two as a masterpiece'}]},
{id:'wnd-strike',c:'econ',t:'Bronze in the Furnace, Workers on the Pavement',req:n=>wndPhase()>=5,q:'The bronze casters working on the Great Statue have downed tools. They say each new section of the robe and torso is heavier than the plans promise, the furnaces run all night, and the region’s nations argue about deadlines while nobody argues about their pay. Several of the casters are {D}, and they want {N} to speak up for them.',o:[
 {t:'“Pay our casters a bonus out of the treasury, and say so loudly,” says union organiser Morwenna Crowhurst. “Other nations will be embarrassed into matching it.”',e:{equal:3,happy:1,econ:-2,tax:1},fx:'{D} bronze casters earn a statue bonus, and the other nations quietly matched it within the week'},
 {t:'“Send volunteers to keep the furnaces going,” says Labour Minister {WRK}. “The statue belongs to everyone, so everyone can carry a bucket.”',e:{econ:1,happy:-1,civil:-1},fx:'{D} volunteers took over the night shift at the statue’s foundry and burned their eyebrows off'},
 {t:'“Throw them a feast and listen,” says caterer Ignatius Thackery. “Nobody has ever stayed on strike after a really good dinner.”',e:{happy:2,econ:-1},fx:'the statue’s casters returned to work after a {D} feast, with a promise of shorter shifts and seconds'}]},
{id:'wnd-face',c:'society',t:'Whose Face Is It?',req:n=>wndPhase()>=6,q:'The sculptor of the Great Statue has begun the head and needs a model. Every nation of the Meridian Reach has quietly sent the same reply: theirs. In {CAP}, newspapers print side-by-side photographs of the clay face and of famous {D} chins, and the {L} has been seen practising a dignified expression.',o:[
 {t:'“Our {L} has the finest profile in the region,” says palace spokesman Vintry Ravensdale. “It would be a disservice to history to waste it.”',e:{pol:-1,corrupt:1,cons:1},fx:'{N} lobbied for the statue to have the {L}’s face, and sent eleven flattering photographs'},
 {t:'“Choose an ordinary citizen by lottery, from every nation in turn,” says civic campaigner Perpetua Dellacorte. “The statue should look like none of us and all of us.”',e:{equal:2,civil:1,happy:1},fx:'{N} proposed a lottery for the statue’s face, and the sculptor liked the idea so much she pretended it was hers'},
 {t:'“Leave the sculptor alone,” says art critic Saskia Ruthven. “If she wants to model it on her mother, that is her right, and her mother’s.”',e:{culture:2,weird:2},fx:'the Great Statue has the face of the sculptor’s mother, who now gets recognised in every bakery in the region'}]},
{id:'wnd-souvenir',c:'econ',t:'A Statue for Every Mantelpiece',req:n=>wndPhase()>=8,q:'The Great Statue is not even gilded yet, and the miniatures have arrived: plastic ones, chocolate ones, snow globes, a statue-shaped bottle opener and a lamp whose raised arm switches it on. Half are made abroad and sold in {CAP} at five times the price. Shopkeepers want rules; children want the lamp.',o:[
 {t:'“License an official {D} miniature, sold at the site,” says Finance Minister {FIN}. “If people want to buy a statue, they may as well buy ours.”',e:{econ:2,tour:2,wealth:1},fx:'the official {D} miniature of the Great Statue outsells every other souvenir in the Meridian Reach'},
 {t:'“Ban the cheap copies,” says heritage officer Adaora Oyenuga. “A wonder is not a bottle opener.”',e:{cons:2,econ:-1,happy:-1},fx:'statue-shaped bottle openers are contraband in {N}, and sell on the black market for twice the price'},
 {t:'“Give every schoolchild a miniature, free,” says teacher Baptiste Imlay. “They will remember who built it, and the lamp will at least keep them reading.”',e:{happy:2,edu:1,econ:-1},fx:'every {D} schoolchild has a miniature Great Statue, and most of them are lamps'}]}
];
for(const is of WND_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;ISSUES_RANDOM.push(is);}

