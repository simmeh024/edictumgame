/* ───────── Assembly round three (29 Nov 2026): a lighter seat ─────────
   Players found the Assembly a chore. Now: a vote from the Nation page, the bell and the Region page (asmStrip); standing
   instructions, lending the vote and holiday mode, so a seat can vote without its member (asm.si, asm.px, n.away: counted
   by asmSeatVote in the engine); endorsing an alliance or the neighbours at once; on the vote card what it means for this
   nation (asmForYou), its minister's advice (asmAdvice) and the best reasons each way (asmCases); suggested proposals
   (asmSuggest); perks for members while a resolution is in the rulebook (ASM_BOON); decisions for the region itself
   (motto, banner, day: regionIdentity/<region>, asmIdent); and what the whole rulebook gives a member (asmBookTotalHTML). */

/* the minister each subject belongs to (PORTFOLIOS) */
const ASM_PF={env:'wrk',trade:'fin',rights:'int',tax:'fin',sci:'hea',decency:'cul',borders:'for',arms:'def',animals:'wrk',digital:'int',ai:'hea',social:'cul',culture:'cul',holiday:'cul',metric:'hea',health:'hea',healthcoop:'hea',sciex:'hea',standards:'fin',natcon:'wrk',resfund:'fin',nuclear:'def',armsctl:'def',commend:'for',condemn:'for',regmotto:'cul',regbanner:'cul',regday:'cul',reggate:'for'};

/* perks every member has while a resolution is in the rulebook: [kind, mild, strong, what brings it]. m: mood in each of
   its cities; t: computer nations ask that share less in trade; r: research credits come that share faster. In all at
   most ASM_BOON_CAP of each */
const ASM_BOON={
  env:['m',1,2,'cleaner air'],trade:['t',0.03,0.05,'open markets'],rights:['m',1,2,'citizens who feel free'],tax:['t',0.02,0.04,'no race to the bottom'],
  sci:['r',0.03,0.05,'shared laboratories'],decency:['m',1,2,'quieter streets'],borders:['t',0.02,0.04,'easier crossings'],arms:['m',1,2,'a peace dividend'],
  animals:['m',1,2,'happier hens'],digital:['r',0.02,0.04,'open data'],ai:['r',0.02,0.04,'careful machines'],social:['m',1,2,'kinder feeds'],
  culture:['m',1,2,'full theatres'],holiday:['m',1,2,'a day off'],metric:['r',0.02,0.04,'one set of units'],health:['m',1,2,'healthier people'],
  healthcoop:['r',0.02,0.04,'shared clinics'],sciex:['r',0.03,0.05,'visiting scholars'],standards:['t',0.03,0.05,'one set of rules'],natcon:['m',1,2,'protected wild places'],
  resfund:['r',0.03,0.05,'a common fund'],nuclear:['r',0.02,0.04,'safe reactors'],armsctl:['m',1,2,'fewer guns']
};
const ASM_BOON_CAP={m:4,t:0.1,r:0.1};
const asmBoonVal=(cat,g)=>{const B=ASM_BOON[cat];return B?(g?B[2]:B[1]):0;};
function asmBoonWords(cat,g){const B=ASM_BOON[cat];if(!B)return '';const v=asmBoonVal(cat,g);
  return B[0]==='m'?`+${v} mood in every city`:B[0]==='t'?`computer nations ask ${Math.round(v*100)}% less in trade`:`research ${Math.round(v*100)}% faster`;}
/* the perks of a whole rulebook (bk), capped */
function asmBoonSum(bk){
  const o={m:0,t:0,r:0,parts:[]};
  for(const e of bk||[]){const B=ASM_BOON[e.cat];if(!B)continue;const v=asmBoonVal(e.cat,e.g);o[B[0]]+=v;o.parts.push({e,k:B[0],v,w:asmBoonWords(e.cat,e.g),why:B[3]});}
  o.m=Math.min(ASM_BOON_CAP.m,o.m);o.t=Math.min(ASM_BOON_CAP.t,Math.round(o.t*1000)/1000);o.r=Math.min(ASM_BOON_CAP.r,Math.round(o.r*1000)/1000);
  return o;
}
function asmBoonSumWords(o){const w=[];if(o.m)w.push(`+${o.m} mood in every city`);if(o.t)w.push(`computer nations ask ${Math.round(o.t*100)}% less in trade`);if(o.r)w.push(`research ${Math.round(o.r*100)}% faster`);return w;}
/* the Assembly as the city moods read it (the rulebook, the region's day): every city asks, so the state is built once
   for these records and this minute, as the laurels are (asmMarksNow). Built again for each city (asmState copies every
   member) it froze the game for minutes on 29 Nov 2026: outside a page's pass the Flock teaser weighs each of a nation's
   cities by its people, and each weighing drew every city of the region again */
let asmMoodMemo={c:null,n:null,w:null,m:-1,st:null,mem:new Map()};
function asmMoodState(now){
  const M=asmMoodMemo,mm=Math.floor(now/60000);
  if(M.st&&M.c===S.civic&&M.n===S.nation&&M.w===S.world&&M.m===mm)return M.st;
  const st=asmState(now);asmMoodMemo={c:S.civic,n:S.nation,w:S.world,m:mm,st,mem:new Map()};return st;
}
/* is nation id a member now, as the city moods read it: worked out once a minute for each nation, not for each of its
   cities (asmMemberAt copies the record; the game's tick draws every city of the region outside a pass, for the stores) */
function asmMoodMember(id,now){
  const st=asmMoodState(now),mem=asmMoodMemo.mem;let v=mem.get(id);
  if(v===undefined){const r=st.recs.find(x=>x.id===id);v=!!(r&&asmMemberAt(r.n,now));mem.set(id,v);}
  return v;
}
/* the perks a nation of this region has now: a player member's, from the rulebook in force (kept on the memoised state) */
function asmBoons(id,now){
  try{
    now=now||Date.now();if(!id||!S.civic||S.civic.reg!==REG.id)return null;
    const st=asmMoodState(now);if(!asmMoodMember(id,now))return null;
    if(!st._bn)st._bn=asmBoonSum(asmBookAt(st.c,st.L));
    return st._bn;
  }catch(e){return null;}
}
function asmBoonMood(id,now){const b=asmBoons(id,now);return b?b.m:0;}
function asmBoonTrade(id){const b=asmBoons(id);return b&&b.t?1-b.t:1;}
function asmBoonRs(id){const b=asmBoons(id);return b?b.r:0;}

/* ── the region's identity: its motto, banner and day as its Assembly voted them (functions/civic.js identityOf) ── */
const ASM_IDENT={reg:'',at:0,v:null,busy:false},ASM_DAY_MOOD=2;
function asmIdentLoad(force){
  if(!S.db||S.mode!=='world'||!REG||!REG.id)return;const reg=REG.id;
  if(ASM_IDENT.busy||(!force&&ASM_IDENT.reg===reg&&Date.now()-ASM_IDENT.at<600e3))return;
  ASM_IDENT.busy=true;
  const done=v=>{ASM_IDENT.busy=false;const was=JSON.stringify(ASM_IDENT.reg===reg?ASM_IDENT.v:null);ASM_IDENT.reg=reg;ASM_IDENT.at=Date.now();if(v!==undefined)ASM_IDENT.v=v;
    if(v!==undefined&&was!==JSON.stringify(v)){if(['region','assembly'].includes(S.view))quietRender();
      /* the open chat's head shows the banner, the motto and the flag (rgcLookHead) */
      if(RGC.open)rgcPaintFor(rgcTab());}};
  try{S.db.doc('regionIdentity/'+reg).get().then(s=>done(s&&s.exists?s.data()||{}:{}),()=>done(undefined));}catch(e){ASM_IDENT.busy=false;}
}
/* the identity now: the stored one, with any decision passed since on top (the locks the game already has) */
function asmIdent(now){
  asmIdentLoad();
  const o=Object.assign({},ASM_IDENT.reg===REG.id&&ASM_IDENT.v||{});
  try{const st=asmState(now);for(const L of [...st.L.values()].sort((a,b)=>a.c-b.c)){if(!L.f||!L.ok)continue;const rd=asmRd(L.cat);if(!rd)continue;
    const cur=o[rd];if(cur&&cur.c>=L.c)continue;const who={c:L.c,by:L.by,bn:L.bn,t:asmT0(L.c+1)};
    if(rd==='mo')o.mo=Object.assign({x:L.ti},who);
    else if(rd==='dy'&&asmDyOk(L.dy))o.dy=Object.assign({m:L.dy.m,d:L.dy.d,ti:L.ti},who);
    else if(rd==='fl'){const r=st.recs.find(x=>x.id===L.bf);if(r&&r.n.flag)o.fl=Object.assign({id:L.bf,nm:r.n.name,flag:r.n.flag},who);}
    else if(rd==='sc'){const r=st.recs.find(x=>x.id===L.bf),q=r&&asmScrOf(r.n);if(q)o.sc=Object.assign({id:L.bf,nm:r.n.name,scr:q},who);}
    else if(rd==='gw')o.gw=Object.assign({ti:L.ti},who);
    else if(rd==='tl'&&L.ta&&L.tb&&L.ta!==L.tb)o.tl=Object.assign({a:L.ta,b:L.tb,na:L.tan||'',nb:L.tbn||'',ti:L.ti},who);}}catch(e){}
  return o;
}
let asmDayMemo={k:'',v:false};
/* is today (UTC) the region's day */
function asmDayToday(now){
  now=now||Date.now();const k=REG.id+':'+Math.floor(now/60000)+':'+(ASM_IDENT.at||0);if(asmDayMemo.k===k)return asmDayMemo.v;
  let v=false;try{const dy=asmIdent(now).dy,d=new Date(now);v=!!(dy&&d.getUTCMonth()+1===dy.m&&d.getUTCDate()===dy.d);}catch(e){}
  asmDayMemo={k,v};return v;
}
function asmDayMood(id,now){now=now||Date.now();if(!asmDayToday(now))return 0;try{return asmMoodMember(id,now)?ASM_DAY_MOOD:0;}catch(e){return 0;}}
/* a nation's script as the region would keep it: the whole recipe, so it stays as it was when the nation changes its own
   (the numbers a nation never chose follow from its name, scrDef) */
function asmScrOf(n){try{return n&&n.name?Object.assign({},scrOf(n),{on:[],k:String(n.seed||n.name)}):null;}catch(e){return null;}}
/* the region's script, or null; words of the region written in it */
function asmScr(I){const q=I&&I.sc&&scrClean(I.sc.scr);return q?Object.assign(scrDef({seed:I.sc.scr.k,name:String(I.sc.nm||'')}),q,{on:[]}):null;}
function asmScrLine(I,t,cls){const sp=asmScr(I);return sp?scrLine({name:REG.name},t,{sp,cls:cls||''}):'';}
/* the identity as a card: on the Region page and the Assembly's Rulebook tab */
function asmIdentHTML(now,full){
  const I=asmIdent(now),bits=[];
  if(I.fl&&I.fl.flag)bits.push(`<div class="asm-id-fl"><span class="asm-id-flag">${flagSVG(I.fl.flag,'The banner of '+REG.name)}</span><span class="hint">The banner: the flag of ${esc(I.fl.nm||'a member')}</span></div>`);
  const txt=[],sc=asmScrLine(I,REG.name,'scr-big');
  if(sc)txt.push(`<div class="asm-id-scr">${sc}${I.mo&&I.mo.x?asmScrLine(I,I.mo.x):''}<span class="hint">The region’s script: the signs of ${esc(I.sc.nm||'a member')}</span></div>`);
  if(I.mo&&I.mo.x)txt.push(`<p class="asm-id-mo">“${esc(I.mo.x)}”</p>`);
  if(I.dy&&asmDyOk(I.dy))txt.push(`<p class="hint">${asmDayToday(now)?`<b>Today is ${esc(I.dy.ti||'the region’s day')}</b>: every member’s cities have +${ASM_DAY_MOOD} mood.`:`The region’s day: ${esc(I.dy.ti||'a holiday')}, ${esc(asmDyWords(I.dy))}${full?`. On it, every member’s cities have +${ASM_DAY_MOOD} mood`:''}.`}</p>`);
  if(I.gw)txt.push(`<p class="hint">${esc(I.gw.ti||'A Regional Gateway')}: every member with an Airport of tier II may fly to other regions from it, once the region has paid for it (World Gateway page).</p>`);
  if(!bits.length&&!txt.length)return full?`<p class="hint asm-id-none">The region has no motto, banner, day or script yet. Any member can propose one: choose “Decide for the region” when tabling a proposal.</p>`:'';
  return `<div class="asm-id">${bits.join('')}<div class="asm-id-t">${txt.join('')}${full?'<p class="hint">Chosen by the Assembly; any member can propose a change.</p>':''}</div></div>`;
}

/* ── what a resolution means for this nation ── */
/* the census move a figure would make: the easing applyEffects uses, worked out without changing the nation */
function asmEase(k,cur,v){if(v>0&&(k==='tax'||k==='weird'))v*=0.6;const room=v>0?100-cur:cur;let f=Math.min(v>0?1.3:1,room/45);if(k==='wealth'&&v>0)f=Math.max(0.4,f);return clamp(cur+v*f,0,100);}
const asmPolName=k=>POLICIES[k]?POLICIES[k][0]:k;
function asmForYou(L,st,now){
  const n=S.nation;if(!n||!L||!n.s)return '';const cat=L.cat,C=ASM_CATS[cat];if(!C||C.story)return '';
  const mem=asmMemberAt(n,now),me=myId(),rows=[],notes=[];
  if(C.tg){
    if(L.tg===me)notes.push(C.tg==='s'?`It names ${esc(n.name)}. Passed, for ${Math.round(ASM_SANC/DAY)} days your deals with the Assembly’s members deliver ${Math.round(SX_LEVY*100)}% less, your cities lose ${Math.abs(ASM_MK.s.mood)} mood and computer nations ask ${asmPct(ASM_MK.s.trade)}% more of you.`:C.tg==='c'?`It names ${esc(n.name)}. Passed, your cities gain +${ASM_MK.c.mood} mood and computer nations ask ${asmPct(ASM_MK.c.trade)}% less of you, for ${Math.round(ASM_MARK/DAY)} days.`:`It names ${esc(n.name)}. Passed, your cities lose ${Math.abs(ASM_MK.x.mood)} mood and computer nations ask ${asmPct(ASM_MK.x.trade)}% more of you, for ${Math.round(ASM_MARK/DAY)} days.`);
    else notes.push(`It asks nothing of ${esc(n.name)}.`);
  }else if(C.rd){
    notes.push(`It asks nothing of ${esc(n.name)}. ${C.rd==='dy'?`On the region’s day, every member’s cities have +${ASM_DAY_MOOD} mood.`:'It changes how the region presents itself, on the Region page and here.'}`);
  }else if(L.rp){
    const f=((n.asm&&n.asm.f)||[]).find(x=>x.k===L.rp&&x.r===REG.id);
    if(f&&f.ds){for(const k of Object.keys(f.ds))if(STATS[k]&&typeof n.s[k]==='number')rows.push([k,n.s[k],clamp(n.s[k]-f.ds[k],0,100)]);}
    else if(mem){const e=asmFx(cat,L.g);for(const k of Object.keys(e))if(k!=='b'&&STATS[k]&&typeof n.s[k]==='number')rows.push([k,n.s[k],asmEase(k,n.s[k],-e[k])]);}
    if(ASM_BOON[cat])notes.push(`Every member loses its perk: ${asmBoonWords(cat,L.g)}.`);
    notes.push('A law it made stays on the books.');
  }else{
    const e=asmFx(cat,L.g);for(const k of Object.keys(e))if(k!=='b'&&STATS[k]&&typeof n.s[k]==='number')rows.push([k,n.s[k],asmEase(k,n.s[k],e[k])]);
    if(L.g&&C.p&&POLICIES[C.p]){const P=asmPolName(C.p),cl=conflictsOf(C.p).filter(q=>pol(n)[q]);
      notes.push(pol(n)[C.p]?`${esc(n.name)} already has ${esc(P)}.`:cl.length?`Your ${esc(list(cl.map(asmPolName)))} contradicts ${esc(P)}, so that law would be skipped.`:`It brings in ${esc(P)}.`);}
    if(ASM_BOON[cat])notes.push(`While it is in the rulebook, every member has ${asmBoonWords(cat,L.g)} (${ASM_BOON[cat][3]}).`);
    const old=asmBookAt(st.c,st.L).find(x=>x.cat===cat);if(old)notes.push(`It would replace “${esc(old.ti)}”, which ${mem?'you follow':'members follow'} now.`);
  }
  return `<div class="asm-you"><p class="lbl">For ${esc(n.name)}${mem?'':', if it held a seat'}</p>${rows.length?`<ul class="asm-you-l">${rows.map(([k,a,b])=>`<li><span>${esc(STATS[k].n)}</span><b class="num">${asmF1(a)} → ${asmF1(b)}</b><span class="${b>a?'up':b<a?'down':''}">${b>a?'+':b<a?'−':'±'}${asmF1(Math.abs(b-a))}</span></li>`).join('')}</ul>`:''}${notes.map(x=>`<p class="hint">${x}</p>`).join('')}</div>`;
}

/* ── the cabinet's advice: the minister for the subject says how to vote, and why. The same leaning as a computer
   nation's (asmNpcScore): a nation likes what pushes its strong figures further, and a law it has or that clashes with
   its own; a perk adds a little; a repeal turns it round. {v, sc, why, who, role} ── */
function asmAdvice(n,L){
  if(!n||!L||!n.s)return null;const cat=L.cat,C=ASM_CATS[cat];if(!C||C.story)return null;
  const pf=ASM_PF[cat]||'for',m=(cabOf(n)||{})[pf],who=m&&m.nm?m.nm:'',role=PF[pf]?PF[pf][2]:'Minister',me=myId();
  const rec=id=>asmNpcOf(id)||(S.world&&S.world[id])||null,nm=id=>{const t=rec(id);return t&&t.name||'them';};
  const aff=id=>{const t=rec(id);if(!t||!t.s)return null;try{return affinity({id:me,s:n.s},t);}catch(e){return null;}};
  let sc=0,why='';
  if(C.tg){
    if(L.tg===me){sc=C.tg==='c'?9:-9;why=C.tg==='c'?'It honours us. Accept graciously.':'It is aimed at us. We vote against it, loudly.';}
    else{const a=aff(L.tg);if(a===null)why='We know too little of them to say.';else{sc=C.tg==='c'?(a-62)/8:(58-a)/8;why=a>=70?`We get on well with ${nm(L.tg)} (affinity ${a}).`:a<=50?`We have little love for ${nm(L.tg)} (affinity ${a}).`:`We have no strong feelings about ${nm(L.tg)} (affinity ${a}).`;}}
  }else if(C.rd){
    const id=asmRdBf(C.rd)?L.bf:L.by;
    if(id===me){sc=9;why=C.rd==='fl'?'Our own flag over the whole region. Vote for it.':C.rd==='sc'?'The whole region writing in our signs. Vote for it.':'It is our own proposal.';}
    else{const a=aff(id);if(a===null)why='A matter of taste, and the taste is yours.';else{sc=(a-62)/8;why=a>=70?`A matter of taste, but we get on well with ${nm(id)}.`:a<=50?`A matter of taste, and ${nm(id)} is no friend of ours.`:'A matter of taste. Vote as you like.';}}
  }else{
    const e=asmFx(cat,L.g),terms=[];
    for(const k of Object.keys(e)){if(k==='b'||typeof n.s[k]!=='number'||!STATS[k])continue;const w=(n.s[k]-50)/50,t=e[k]*(k==='tax'?w*0.5:w);sc+=t;terms.push({k,v:e[k],w,t});}
    let law=0,lawWhy='';
    if(L.g&&C.p&&POLICIES[C.p]){const P=asmPolName(C.p),cl=conflictsOf(C.p).filter(q=>pol(n)[q]);if(pol(n)[C.p]){law=1.5;lawWhy=`We already have ${P}, so the law costs us nothing.`;}else if(cl.length){law=-2.5;lawWhy=`Its law, ${P}, clashes with our ${asmPolName(cl[0])}.`;}}
    sc+=law+(ASM_BOON[cat]?0.4:0);
    terms.sort((a,b)=>Math.abs(b.t)-Math.abs(a.t));const T=terms[0];
    const fig=T?`${STATS[T.k].n.toLowerCase()} (${Math.round(n.s[T.k])})`:'';
    const tw=!T?'':T.v>0&&T.w>=0?`it raises our ${fig}, one of our strengths`:T.v>0?`it pushes our ${fig}, which we have never much cared for`:T.w>=0?`it costs us ${fig}, one of our strengths`:`it lowers our ${fig}, which matters little to us`;
    why=Math.abs(law)>(T?Math.abs(T.t):0)?lawWhy:tw?(L.rp?`Repealing it undoes what it did: ${tw}.`:cap1(tw)+'.'):'';
    if(L.rp)sc=-sc;
  }
  sc=Math.round(sc*100)/100;const v=sc>=0.6?1:sc<=-0.6?-1:0;
  if(!v&&!C.rd&&!C.tg)why='On balance it makes little difference to us.'+(why?' '+why:'');
  return {v,sc,why,who,role};
}
function asmAdviceHTML(L,mem){
  const A=asmAdvice(S.nation,L);if(!A)return '';
  const word=A.v>0?'For':A.v<0?'Against':'Abstain';
  return `<div class="asm-adv"><p><span class="lbl">Your cabinet advises</span> <b>${word}</b></p><p class="asm-adv-q">${A.who?esc(A.who)+', ':''}${esc(A.role)}: “${esc(A.why)}”</p>${mem?`<button type="button" class="btn ghost small-btn" data-act="asm-vote-adv" data-v="${A.v}">Vote as advised (${word.toLowerCase()})</button>`:''}</div>`;
}
/* advice on a subject in general (mild and strong together), for standing instructions; null for a resolution naming a
   nation or deciding for the region, which depends on who is named */
function asmAdviceCat(n,k){const C=ASM_CATS[k];if(!C||C.tg||C.rd||C.story)return null;const a=asmAdvice(n,{cat:k,g:0}),b=asmAdvice(n,{cat:k,g:1});if(!a||!b)return null;const s=a.sc+b.sc;return s>=1.2?1:s<=-1.2?-1:0;}

/* ── the best reasons each way, from the votes cast with one: the Delegate's first, then by weight, then the earliest ── */
function asmCases(st){
  const V=st.V;if(!V)return '';
  const pick=s=>V.rows.filter(r=>!r.npc&&r.x&&!r.vb&&r.t&&Math.sign(r.v)===s).sort((a,b)=>(b.del?1:0)-(a.del?1:0)||b.w-a.w||a.t-b.t).slice(0,2);
  const y=pick(1),no=pick(-1);if(!y.length&&!no.length)return '';
  const li=r=>`<li>${asmFlag(r.n)}<span><q>${esc(r.x)}</q> <span class="hint">${r.me?'You':esc(r.n.name)}${r.del?' · Delegate':''}</span></span></li>`;
  const col=(h,a)=>`<div><p class="lbl-h">${h}</p>${a.length?`<ul class="asm-case-l">${a.map(li).join('')}</ul>`:'<p class="hint">No reasons given yet.</p>'}</div>`;
  return `<div class="asm-cases">${col('The case for',y)}${col('The case against',no)}</div>`;
}

/* how a seat voted without its member, in words */
function asmVbWords(r,st){
  if(!r||!r.vb)return '';
  if(r.vb==='p'){const f=st.recs.find(x=>x.id===r.pf);return 'as '+(f?f.n.name:'the member it follows')+' votes';}
  return r.vb==='s'?'by standing instruction':'while on holiday';
}
function asmSeatWords(r,st){const v=r.v>0?'votes for':r.v<0?'votes against':'abstains';return `${v} ${asmVbWords(r,st)}`;}

/* ── a vote from anywhere: the Nation page (only while this seat has no vote yet), the bell and the Region page ── */
function asmStrip(where,now){
  try{
    now=now||Date.now();const n=S.nation;if(!n||OBS||S.mode!=='world'||!S.civic||S.civic.reg!==REG.id||!S.civic.account.eligible)return '';
    if(!asmMemberAt(n,now))return '';const st=asmState(now),L=st.cur;if(!L||now>=st.t1)return '';
    const mine=st.V&&st.V.rows.find(r=>r.me),cast=!!(mine&&mine.t&&!mine.vb);
    if(where==='home'&&mine&&mine.t)return '';
    const b=(v,l)=>`<button type="button" class="seg-b${cast&&mine.v===v?' on':''}" data-act="asm-vote" data-v="${v}" aria-pressed="${cast&&mine.v===v?'true':'false'}">${l}</button>`;
    const state=cast?`You voted ${mine.v>0?'for':mine.v<0?'against':'to abstain'}.`:mine&&mine.vb?`Your seat ${esc(asmSeatWords(mine,st))}.`:'You have not voted yet.';
    return `<div class="asm-strip asm-strip-${where}" role="group" aria-label="The Assembly vote"><p class="asm-strip-t"><span class="lbl">At the vote</span> <button type="button" class="linkish" data-act="asm-tab" data-v="vote">“${esc(L.ti)}”</button> <span class="hint">${asmW(st.V.y)} for, ${asmW(st.V.n)} against · closes in <span data-live="asmclose" data-t="${st.t1}">${esc(fmtWait(st.t1-now))}</span></span></p><div class="asm-strip-b"><div class="seg" role="group" aria-label="Your vote">${b(1,'For')}${b(-1,'Against')}${b(0,'Abstain')}</div><span class="hint">${state}</span></div></div>`;
  }catch(e){return '';}
}

/* ── endorsing an alliance or the neighbours at once (op endorseMany): members not endorsed yet, nor withdrawn within a day ── */
function asmEndBulk(st,now){
  const n=S.nation,me=myId();if(!n||!asmMemberAt(n,now))return '';
  const a=asmA(n)||{},act=new Set((a.e||[]).filter(e=>!e.w).map(e=>e.i)),cool=new Set((a.e||[]).filter(e=>e.w&&now-e.w<DAY).map(e=>e.i));
  const ok=id=>{if(id===me||act.has(id)||cool.has(id))return false;const r=st.recs.find(x=>x.id===id);return !!(r&&asmMemberAt(r.n,now));};
  let al=[];try{for(const A of alliancesOf(me))if(A&&Array.isArray(A.members)&&A.members.includes(me))al.push(...A.members);}catch(e){}
  al=[...new Set(al)].filter(ok);
  let nb=[];try{const P=cellOf(n.loc)>=0?geoProfile(me):null;nb=P&&P.nb?[...new Set(P.nb.map(x=>x.id))].filter(ok):[];}catch(e){}
  if(!al.length&&!nb.length)return '';
  return `<div class="row asm-bulk">${al.length?`<button type="button" class="btn ghost small-btn" data-act="asm-end-many" data-ids="${esc(al.join(','))}">Endorse my alliance (${al.length})</button>`:''}${nb.length?`<button type="button" class="btn ghost small-btn" data-act="asm-end-many" data-ids="${esc(nb.join(','))}">Endorse my neighbours (${nb.length})</button>`:''}<span class="hint">Only members you do not endorse yet.</span></div>`;
}

/* ── when the member does not vote: lending the vote and standing instructions (ops proxy and standing) ── */
function asmSiDraft(){if(!S.asmSi){const a=asmA(S.nation)||{};S.asmSi=Object.assign({},a.si||{});}return S.asmSi;}
const asmSiSig=o=>JSON.stringify(Object.keys(o||{}).filter(k=>[1,0,-1].includes(o[k])).sort().map(k=>[k,o[k]]));
function asmSeatRules(st,now){
  const n=S.nation;if(!n||!S.civic||S.civic.reg!==REG.id||!S.civic.account.eligible||!asmMemberAt(n,now))return '';
  const a=asmA(n)||{},me=myId(),si=asmSiDraft(),dirty=asmSiSig(si)!==asmSiSig(a.si),set=Object.keys(a.si||{}).filter(k=>[1,0,-1].includes(a.si[k])).length;
  const others=st.recs.filter(r=>r.id!==me&&asmMemberAt(r.n,now)).sort((x,y)=>String(x.n.name).localeCompare(String(y.n.name)));
  const px=a.px&&a.px.u,pxr=px&&st.recs.find(r=>r.id===px),pxOk=!!(pxr&&asmMemberAt(pxr.n,now));
  const seg=k=>{const v=si[k],b=(x,l)=>{const on=x===''?![1,0,-1].includes(v):v===x;return `<button type="button" class="seg-b${on?' on':''}" data-act="asm-si" data-k="${k}" data-v="${x}" aria-pressed="${on}">${l}</button>`;};
    return `<li><span class="asm-si-n">${esc(ASM_CATS[k].n)}</span><div class="seg asm-si-seg" role="group" aria-label="${esc(ASM_CATS[k].n)}">${b(1,'For')}${b(-1,'Against')}${b(0,'Abstain')}${b('','Ask me')}</div></li>`;};
  const ks=ASM_SI_KEYS(),grp=(h,list)=>list.length?`<p class="lbl-h">${h}</p><ul class="asm-si-l">${list.map(seg).join('')}</ul>`:'';
  const away=typeof awayOn==='function'&&awayOn(n,now),w=away&&typeof awayOf==='function'?awayOf(n):null;
  return `<section class="section asm-sr" id="asm-sr" aria-labelledby="asm-sr-h"><h2 class="h2" id="asm-sr-h">When you do not vote</h2>
    <p class="muted">Your own vote always counts first, and you can cast or change it until the close. Otherwise your seat votes as you set here: votes cast this way show as such, count for your attendance, and are public like your votes.</p>
    <div class="asm-sr-b"><h3 class="lbl-h">Lend your vote</h3>
      <div class="name-row"><select class="input" id="asm-px" aria-label="The member your seat follows"><option value="">Nobody</option>${others.map(r=>`<option value="${esc(r.id)}"${r.id===px?' selected':''}>${esc(r.n.name)}</option>`).join('')}</select><button type="button" class="btn ghost" data-act="asm-px-save">Save</button></div>
      <p class="hint">${pxOk?`Your seat follows <b>${esc(pxr.n.name)}</b>: when you have not voted, it votes as they do, by their own vote or their standing instruction.`:px?'The member your seat followed no longer holds a seat, so it follows nobody now.':'Your seat follows nobody.'} If they do not vote, your own standing instructions apply.</p></div>
    <div class="asm-sr-b"><h3 class="lbl-h">Standing instructions${set?` <span class="asmx-n">${set}</span>`:''}</h3>
      <p class="hint">By subject. A repeal counts the other way: if your seat is for a subject, it votes against repealing it.</p>
      ${grp('Laws for every member',ks.filter(k=>!asmTg(k)&&!asmRd(k)))}${grp('Naming a nation',ks.filter(k=>asmTg(k)))}${grp('Decisions for the region',ks.filter(k=>asmRd(k)))}
      <div class="row"><button type="button" class="btn" data-act="asm-si-save"${dirty?'':' disabled'}>Save instructions</button><button type="button" class="btn ghost" data-act="asm-si-adv">As my cabinet advises</button><button type="button" class="linkish small" data-act="asm-si-clear">Ask me every time</button></div></div>
    <div class="asm-sr-b"><h3 class="lbl-h">On holiday</h3><p class="hint">${away?`Holiday mode is on until ${esc(awayWhen(w.b))}. `:''}While holiday mode is on, a seat with nothing else to go on abstains, so your attendance holds and nothing is missed.</p></div>
  </section>`;
}
/* the line on the vote card: what the seat does if the member does not vote */
function asmSeatLine(st,mem){
  if(!mem)return '';const mine=st.V&&st.V.rows.find(r=>r.me);
  if(mine&&mine.t&&!mine.vb)return '';
  if(mine&&mine.vb)return `<p class="hint asm-seatl">Your seat ${esc(asmSeatWords(mine,st))}. Vote yourself to change it. <button type="button" class="linkish small" data-act="asm-tab" data-v="mem">Change how your seat votes</button></p>`;
  return `<p class="hint asm-seatl">If you do not vote, your seat casts no vote. <button type="button" class="linkish small" data-act="asm-tab" data-v="mem">Set standing instructions or lend your vote</button></p>`;
}

/* ── suggested proposals: subjects the cabinet favours that neither the rulebook nor the queue holds ── */
function asmSuggest(st){
  const n=S.nation;if(!n||!n.s)return [];
  const bk=asmBookAt(st.c,st.L),Q=asmQueue(st),taken=new Set([...bk.map(e=>e.cat),...Q.q.map(x=>x.p.c)]),best=new Map();
  for(const k of Object.keys(ASM_CATS)){const C=ASM_CATS[k];if(C.story||C.tg||C.rd||taken.has(k))continue;if(typeof rsAsmOk==='function'&&!rsAsmOk(n,k))continue;
    for(const g of [0,1]){const A=asmAdvice(n,{cat:k,g,by:myId()});if(A&&A.v>0){const b=best.get(k);if(!b||A.sc>b.A.sc)best.set(k,{k,g,A});}}}
  return [...best.values()].sort((a,b)=>b.A.sc-a.A.sc).slice(0,3);
}
function asmSuggestHTML(st){
  const L=asmSuggest(st);if(!L.length)return '';
  return `<div class="asm-sug"><p class="lbl-h">Suggested for you</p><ul class="asm-sug-l">${L.map(o=>`<li><div><p><b>${esc(ASM_CATS[o.k].n)}</b> <span class="chip">${asmG(o.g)}</span></p><p class="hint">${esc(cap1(asmFxWords(o.k,o.g)))}${ASM_BOON[o.k]?`; members get ${esc(asmBoonWords(o.k,o.g))}`:''}.</p><p class="hint asm-adv-q">${o.A.who?esc(o.A.who)+': ':''}“${esc(o.A.why)}”</p></div><button type="button" class="btn ghost small-btn" data-act="asm-sug" data-k="${o.k}" data-g="${o.g}">Draft it</button></li>`).join('')}</ul></div>`;
}

/* ── the rulebook as a whole: what it gives every member, in census figures and perks ── */
function asmBookTotalHTML(bk,who){
  if(!bk||!bk.length)return '';const t={};
  for(const e of bk){const fx=asmFx(e.cat,e.g);for(const k of Object.keys(fx))if(k!=='b'&&STATS[k])t[k]=(t[k]||0)+fx[k];}
  const parts=Object.keys(t).filter(k=>t[k]).sort((a,b)=>Math.abs(t[b])-Math.abs(t[a])||asmCmp(a,b)).map(k=>`${STATS[k].n} ${t[k]>0?'+':'−'}${Math.abs(t[k])}`),boon=asmBoonSumWords(asmBoonSum(bk));
  if(!parts.length&&!boon.length)return '';
  return `<p class="asm-total"><b>The rulebook as a whole</b> gives ${who||'every member'}: ${esc(parts.join(', ')||'no census changes')}${boon.length?`, and ${esc(list(boon))}`:''}.</p>`;
}

/* ── decisions for the region (motto, banner, day): what passing one does, in words (plain text; asmRdWhatH for a page) ── */
function asmRdWhat(L){const rd=asmRd(L&&L.cat);if(rd==='mo')return `“${L.ti}” becomes the region’s motto`;if(rd==='fl')return `the flag of ${L.bfn||'a nation of the region'} becomes the region’s banner`;if(rd==='sc')return `the script of ${L.bfn||'a nation of the region'} becomes the region’s script`;if(rd==='dy')return `${asmDyWords(L.dy)||'a day of the year'} becomes the region’s day, “${L.ti}”`;if(rd==='tl')return `the region charters “${L.ti}”, a railway from ${L.tan||'one nation'} to ${L.tbn||'another'}, built stretch by stretch by the nations along it`;if(rd==='gw')return `the region builds a Gateway of its own, “${L.ti}”`;return '';}
const asmRdWhatH=L=>esc(asmRdWhat(L));
function asmRdFx(L,lead){
  const rd=asmRd(L.cat),r=asmRdBf(rd)&&L.bf?asmRecs().find(x=>x.id===L.bf):null,sc=rd==='sc'&&r?asmScrLine({sc:{nm:r.n.name,scr:asmScrOf(r.n)}},REG.name,'scr-big'):'';
  return `<div class="asm-fxbox asm-rdfx"><p class="lbl">${lead||'If it passes'}</p>${sc?`<p class="asm-id-scr">${sc}</p>`:''}${rd==='fl'&&r&&r.n.flag?`<p class="asm-id-flag">${flagSVG(r.n.flag,'Flag of '+r.n.name)}</p>`:''}<p>${cap1(asmRdWhatH(L))}.${rd==='dy'?` Each year on that day, every member’s cities have +${ASM_DAY_MOOD} mood.`:''}${rd==='tl'?' '+esc(tlFxText(L)):''}${rd==='gw'?' Every nation may give materials for it on the World Gateway page, and once it is paid for, any nation with a tier II Airport or better can fly to other regions from it.':''}</p><p class="hint">It asks nothing else of the members and never enters the rulebook. A later decision of the same kind replaces it.</p></div>`;
}
/* the draft as a resolution, for the preview */
function asmRdDraftL(d){const r=d.bf?asmRecs().find(x=>x.id===d.bf):null;return Object.assign({cat:d.cat,ti:asmClean(d.ti,ASM_TI)||'…',bf:d.bf||'',bfn:r?r.n.name:d.bfn||'',dy:{m:+d.dm||0,d:+d.dd||0}},asmRd(d.cat)==='tl'?tlDraftEnds(d):{});}
/* the draft's own fields: the banner's nation, or the day */
function asmRdFields(d,st,now){
  const rd=asmRd(d.cat),ed=!!S.asmEdit;
  if(rd==='fl'){const mem=st.recs.filter(r=>asmMemberAt(r.n,now)&&r.n.flag).sort((x,y)=>String(x.n.name).localeCompare(String(y.n.name)));
    return `<div class="field"><label for="asm-bf">The nation whose flag the region flies</label><select class="input" id="asm-bf" data-asm="bf"${ed?' disabled':''}><option value="">Choose a member…</option>${mem.map(r=>`<option value="${esc(r.id)}"${r.id===d.bf?' selected':''}>${esc(r.n.name)}${r.me?' (you)':''}</option>`).join('')}</select></div>`;}
  if(rd==='sc'){const mem=st.recs.filter(r=>asmMemberAt(r.n,now)&&r.n.scr).sort((x,y)=>String(x.n.name).localeCompare(String(y.n.name)));
    return `<div class="field"><label for="asm-bf">The nation whose script the region writes in</label><select class="input" id="asm-bf" data-asm="bf"${ed?' disabled':''}><option value="">Choose a member…</option>${mem.map(r=>`<option value="${esc(r.id)}"${r.id===d.bf?' selected':''}>${esc(r.n.name)}${r.me?' (you)':''}</option>`).join('')}</select><p class="hint">Members that have designed a script in the Script Studio.</p></div>`;}
  if(rd==='tl')return tlFieldsHTML(d,ed);
  if(rd==='dy')return `<div class="field asm-dy"><span class="flabel" id="asm-dy-l">The day</span><div class="name-row" role="group" aria-labelledby="asm-dy-l"><input class="input" id="asm-dd" data-asm="dd" type="number" min="1" max="31" inputmode="numeric" value="${esc(String(d.dd||''))}" placeholder="21" aria-label="Day of the month"${ed?' disabled':''}><select class="input" id="asm-dm" data-asm="dm" aria-label="Month"${ed?' disabled':''}><option value="">Month…</option>${ASM_MONTHS.map((m,i)=>`<option value="${i+1}"${+d.dm===i+1?' selected':''}>${m}</option>`).join('')}</select></div></div>`;
  return `<div class="field"><span class="flabel">A motto</span><p class="hint">The title is the motto: up to ${ASM_TI} characters.</p></div>`;
}
/* ready-made banner proposals ({N}: the nation named) */
const ASM_RD_FL=[['Under One Banner','Let the whole region fly the flag of {N} at its borders, its Games and its Assembly. It is the handsomest flag we have, and {N} has promised to share.'],
  ['The Flag of {N} for All','One flag for the region, so the maps stop looking like a quilt. {N}’s will do nicely.']];
/* and for the region's script */
const ASM_RD_SC=[['One Region, One Hand','Let the region write its name in the script of {N}. It is handsome, it is legible, and nobody else can forge it by accident.'],
  ['The Signs of {N} for All','Our signposts disagree about the alphabet. Let them all be painted in the signs of {N}, and let the painters be paid by the letter.']];
/* the rulebook's total on a nation page, for a member of this region */
function asmRecTotal(x){try{const now=Date.now(),st=asmState(now),r=st.recs.find(y=>y.id===x.id);if(!r||!asmMemberAt(r.n,now))return '';return asmBookTotalHTML(asmBookAt(st.c,st.L),x.me?'you':esc(x.n.name));}catch(e){return '';}}
/* a past count's own vote: the member's own, else how its seat voted without it (vb) */
function asmHookVote(a,O,c,st){const own=(a.v||[]).find(v=>v.c===c&&v.k===O.k);if(own)return own;const r=st.recs.find(x=>x.me);if(!r)return null;const sv=asmSeatVote(r,O,c,st.recs,asmT0(c+1)-1);return sv&&sv.vb?{v:sv.v,vb:sv.vb}:null;}
function asmView(now){
  now=now||Date.now();const n=S.nation;if(!n)return '';
  const st=asmState(now);asmDrawn=st.sig;
  const pl=st.recs.length,np=npcsUp().length,t=ASMX.tab,me=myId(),bk=asmBookAt(st.c,st.L),Q=asmQueue(st),mem=asmMemberAt(n,now);
  const mine=st.V&&st.V.rows.find(r=>r.me),owe=mem&&st.cur&&!(mine&&mine.t);
  const emOwe=mem&&st.E&&now<st.E.et1&&!(st.EV&&st.EV.rows.some(r=>r.me&&r.t));
  const badge={vote:owe||emOwe?'<span class="gv-dot" title="You have not voted yet"></span>':'',chair:(asmMeD(st)||asmStandIn(st))&&!asmOrderCur(st)?'<span class="gv-dot" title="No order of the day yet"></span>':'',prop:Q.q.length?`<span class="asmx-n">${Q.q.length}</span>`:'',book:`<span class="asmx-n">${bk.length}</span>`};
  const out=!mem&&S.civic&&S.civic.reg===REG.id&&S.civic.account.eligible?`<p class="info asm-out">${esc(n.name)} has no seat in the Assembly. <button class="linkish" data-act="asm-tab" data-v="mem">Rejoin on the Members tab</button></p>`:'';
  const panes={vote:()=>asmCeremony(st)+out+asmEmCard(st,now)+asmVoteCard(st,now)+asmRules(),chair:()=>asmChairSec(st,now),
    prop:()=>asmQueueSec(st,now),mem:()=>asmSeat(st,now)+asmSeatRules(st,now)+asmEndSec(st,now),book:()=>asmBookSec(st,now,bk)+asmMarksSec(st,now)+`<section class="section asm-ids"><h2 class="h2">The region</h2>${asmIdentHTML(now,true)}</section>`,rec:()=>asmRecSec(st,now)};
  return `<header class="vh"><p class="eyebrow">Regional Assembly</p><h1>The ${esc(REG.name)} Assembly</h1><p>Every nation in ${REGION} has a seat: ${pl===1?'one run by a player':pl+' run by players'} and ${np} by the computer. A resolution comes to the vote every three days; once passed, it enters the rulebook and binds every member. The member with the most endorsements is Delegate, and keeps the chair until another has ${ASM_DGAP} more.</p></header>
  ${S.asmMsg?`<p class="war-msg" role="status">${esc(S.asmMsg)}</p>`:''}
  ${asmDelBanner(st,now)}
  <div class="asmx" id="asmx" data-tab="${t}">
    <div class="asmx-tabs" role="tablist" aria-label="The Assembly">${ASMX_TABS.map(([k,l])=>`<button type="button" role="tab" id="asmx-tab-${k}" class="asmx-tab${k===t?' on':''}" data-act="asm-tab" data-v="${k}" aria-selected="${k===t}" aria-controls="asmx-p-${k}" tabindex="${k===t?0:-1}">${l}${badge[k]||''}</button>`).join('')}</div>
    ${ASMX_TABS.map(([k])=>`<div class="asmx-pane" id="asmx-p-${k}" data-asmx="${k}" role="tabpanel" aria-labelledby="asmx-tab-${k}">${panes[k]()}</div>`).join('')}
  </div>`;
}
/* ───────── the Delegate's powers (29 Nov 2026) ─────────
   The chair tab: the order of the day (asm.od), the cabinet (asm.cb: Vice-Delegate, Envoy, Herald), the veto (asm.vt),
   emergency sessions (asm.em) and region decisions (ASM_CATS rd: a motto or a flag for the region, kept on press/<reg> as
   rm and rf). The server keeps each in the record of whoever used it and checks who may (functions/civic.js); every
   player of the region receives them with the Assembly (S.civic: od, cab, away, E, EV) */
const asmMeD=st=>!!(st&&st.D&&st.D.id===myId());
const asmMyPost=st=>{const c=(st&&st.cab)||{},me=myId();for(const p of Object.keys(ASM_POSTS))if(c[p]&&c[p]===me)return p;return '';};
const asmStandIn=st=>!!(st&&st.D&&!asmMeD(st)&&st.away&&st.cab&&st.cab.v===myId());
const asmMayVoice=st=>asmMeD(st)||asmStandIn(st)||(!!(st&&st.D)&&asmMyPost(st)==='h');
/* a member's political record as the server keeps it (the game's own copy of its record may lag behind) */
function asmPol(id){const r=S.civic&&S.civic.reg===REG.id&&(S.civic.recs||[]).find(x=>x.id===id);return (r&&r.n&&r.n.asm)||{};}
function asmNm(id){if(!id)return '';const r=asmRecs().find(x=>x.id===id);if(r)return r.n.name;return NPC_BY_ID[id]?NPC_BY_ID[id].name:'a former member';}
const ASM_POST_DO={v:'Stands in while the Delegate is away (unseen for three days): sets the agenda, gives the order of the day, posts the message and names the paper.',e:'Speaks for the region at the World Assembly Council: statements, matters, replies and the Council chat. Only the Delegate votes there.',h:'Speaks for the Delegate at home: posts the message to the region and names the newspaper.'};
/* the veto: once in ASM_VETO votes, from the Delegate's own record */
function asmVetoReady(st){const vt=asmPol(myId()).vt;if(!vt||!Number.isInteger(vt.c))return {ok:true};const from=vt.c+ASM_VETO;return {ok:st.c>=from,from};}
function asmEmLast(st){let t=0;for(const r of st.recs){const e=asmPol(r.id).em;if(e&&e.t0>t)t=e.t0;}return t;}
function asmEmReady(st,now){
  const last=asmEmLast(st),next=last?last+ASM_EM_GAP:0;
  if(next>now)return {ok:false,why:`The Assembly may hold one emergency session a week: the next can be called from ${fmtDate(next)}, ${fmtTime(next)}.`};
  if(now+ASM_EM_LEN>st.t1)return {ok:false,why:`An emergency session lasts a day and must close before this vote does: call one once the next vote opens, ${fmtDate(st.t1)}, ${fmtTime(st.t1)}.`};
  return {ok:true};
}
/* how a count stands, in words (V: a tally; open: still counting; mk: the mark a resolution naming a nation carries) */
function asmTallyWords(V,open,mk){
  const tot=V.y+V.n;if(!tot)return open?'No votes yet.':'Nobody voted.';
  if(V.cv)return open?'Tied, and carried on the Delegate’s casting vote as things stand.':'Tied, and carried on the Delegate’s casting vote.';
  if(V.ok)return open?'Passing as things stand.':'Passed.';
  if(Math.abs(V.y-V.n)<1e-9)return mk==='x'||mk==='s'||V.vt?'Tied: a tie fails.':'Tied: the Delegate’s vote decides, and it has not voted For.';
  if(V.vt&&V.y>V.n)return 'Short as things stand: a vetoed resolution needs two votes for every one against.';
  if((mk==='x'||mk==='s')&&V.y>V.n)return `Short as things stand: ${mk==='s'?'sanctions need':'a condemnation needs'} two votes for every one against.`;
  return open?'Failing as things stand.':'Failed.';
}
function asmVetoNote(){return '<p class="asm-veto"><b>Vetoed by the Delegate.</b> It passes only with two votes for every one against.</p>';}
function asmVetoButton(st,L,V,now){
  if(!asmMeD(st)||!L||!V||L.by===myId()||(ASM_CATS[L.cat]&&ASM_CATS[L.cat].story)||V.vt)return '';
  const r=asmVetoReady(st);
  if(!r.ok)return `<p class="hint asm-veto-h">Your veto is used: the next is ready from Resolution No. ${asmNo(r.from)}.</p>`;
  if(S.asmVetoAsk===L.k)return `<div class="asm-veto-ask war-box"><p><b>Veto “${esc(L.ti)}”?</b> It will pass only with two votes for every one against. You may veto once in ${ASM_VETO} votes, and a veto cannot be taken back.</p><div class="row"><button class="btn danger solid" data-act="asm-veto" data-k="${esc(L.k)}">Veto it</button><button class="btn ghost" data-act="asm-veto-no">Keep my veto</button></div></div>`;
  return `<p class="asm-veto-h"><button class="btn ghost small-btn" data-act="asm-veto-ask" data-k="${esc(L.k)}">Veto this resolution…</button> <span class="hint">Once in ${ASM_VETO} votes: it then needs two votes for every one against.</span></p>`;
}
/* the cycle's emergency session, on the vote tab: open for a day, then its result until the cycle closes */
function asmEmCard(st,now){
  const E=st.E,V=st.EV;if(!E||!V)return '';const open=now<E.et1,mem=asmMemberAt(S.nation,now);
  const mine=V.rows.find(r=>r.me),cast=!!(mine&&mine.t);
  const vb=(v,l)=>`<button class="seg-b${cast&&mine.v===v?' on':''}" data-act="asm-em-vote" data-v="${v}" aria-pressed="${cast&&mine.v===v?'true':'false'}"${mem&&open?'':' disabled'}>${l}</button>`;
  const fx=E.rp?`“${esc(E.rt||'the resolution')}” leaves the rulebook`:`it enters the rulebook (${esc(asmFxWords(E.cat,E.g))})`;
  return `<section class="asm-vote asm-em paper"><p class="form-code">Emergency session · called by ${asmWho(E.cd,asmNm(E.cd))} · ${E.rp?'Repeal':esc(ASM_CATS[E.cat]?ASM_CATS[E.cat].n:E.cat)+' · '+asmG(E.g)}</p>
    <h2 class="asm-res-t">${esc(E.ti)}</h2><p class="asm-by">Proposed by ${asmWho(E.by,E.bn)}.</p>${E.tx?`<p class="asm-tx">${esc(E.tx)}</p>`:''}
    ${V.vt?asmVetoNote():''}
    <div class="asm-fxbox"><p class="lbl">If it passes, ${fx} when this cycle closes, ${esc(fmtDate(st.t1))}</p></div>
    <div class="asm-tally"><div class="asm-tn"><span class="asm-y"><b class="num">${asmW(V.y)}</b> for</span><span class="asm-n"><b class="num">${asmW(V.n)}</b> against</span><span class="asm-left">${open?`Closes in <b data-live="asmclose" data-t="${E.et1}">${esc(fmtWait(E.et1-now))}</b>`:`Closed ${esc(fmtDate(E.et1))}, ${esc(fmtTime(E.et1))}`}</span></div>
      ${asmLkBar(V,!!V.vt)}
      <p class="hint">${asmTallyWords(V,open,'')} ${open?`${asmLkSwayWords(V,!!V.vt)} The session closes at ${esc(fmtTime(E.et1))} on ${esc(fmtDate(E.et1))}, a day after it was called.`:''}</p></div>
    ${open?`<div class="asm-my"><span class="lbl">${mem?'Your vote':'Members only'}</span><div class="seg" role="group" aria-label="Your vote in the emergency session">${vb(1,'For')}${vb(-1,'Against')}${vb(0,'Abstain')}</div></div>${asmVetoButton(st,E,V,now)}`:''}
  </section>`;
}
/* the emergency session, offered on a waiting proposal (the Delegate's, once a week) */
function asmEmButton(st,x,now){
  if(!asmMeD(st)||x.status!=='queue'||asmTg(x.p.c)||(ASM_CATS[x.p.c]&&ASM_CATS[x.p.c].rd))return '';
  if(!asmEmReady(st,now).ok)return '';
  if(S.asmEmAsk===x.k)return `<div class="asm-em-ask info"><p><b>Call an emergency session on “${esc(x.p.ti)}”?</b> It goes to a vote of one day now, beside the cycle’s own. If it passes, it enters the rulebook when this cycle closes. The Assembly may hold one a week.</p><div class="row"><button class="btn" data-act="asm-em" data-k="${esc(x.k)}">Call the session</button><button class="btn ghost" data-act="asm-em-no">Not now</button></div></div>`;
  return `<button class="btn ghost small-btn" data-act="asm-em-ask" data-k="${esc(x.k)}">Call an emergency session…</button>`;
}
/* ── the order of the day ── */
function asmOrderCur(st){return st&&st.od&&ASM_ORDERS[st.od.o]&&st.od.c===st.c?st.od:null;}
function asmOrderBox(st,now){
  const od=asmOrderCur(st),may=asmMeD(st)||asmStandIn(st);
  if(od){const O=ASM_ORDERS[od.o];return `<div class="asm-od on"><p class="lbl">By order of the Delegate · until ${esc(fmtDate(st.t1))}, ${esc(fmtTime(st.t1))}</p><p class="asm-od-n">${esc(O.n)}</p><p>${esc(O.d)}.</p><p class="hint">Given by ${asmWho(od.by,asmNm(od.by))} on ${esc(fmtDate(od.t))}. The next order can be given when the next vote opens.</p></div>`;}
  if(!may)return `<div class="asm-od"><p class="lbl">Order of the day</p><p class="hint">${st.D?`${esc(asmNm(st.D.id))} has given no order this cycle. The Delegate gives one a cycle: a boost for every member until the vote closes.`:'The chair stands empty, so nobody gives the order of the day.'}</p></div>`;
  const ask=S.asmOdAsk&&ASM_ORDERS[S.asmOdAsk]?S.asmOdAsk:'';
  if(ask){const O=ASM_ORDERS[ask];return `<div class="asm-od pick"><p class="lbl">Give the order of the day?</p><p class="asm-od-n">${esc(O.n)}</p><p>${esc(O.d)}, until the vote closes on ${esc(fmtDate(st.t1))}, ${esc(fmtTime(st.t1))}. Once given, it stands for the rest of the cycle.</p><div class="row"><button class="btn" data-act="asm-order" data-k="${ask}">Give the order</button><button class="btn ghost" data-act="asm-order-no">Not this one</button></div></div>`;}
  return `<div class="asm-od pick"><p class="lbl">Give the order of the day</p><p class="hint">${asmStandIn(st)?'The Delegate is away, so you give it as Vice-Delegate. ':''}One order a cycle: a boost for every member until the vote closes on ${esc(fmtDate(st.t1))}, ${esc(fmtTime(st.t1))}.</p><ul class="asm-od-l">${Object.entries(ASM_ORDERS).map(([k,O])=>`<li><button type="button" class="asm-od-b" data-act="asm-order-ask" data-k="${k}"><b>${esc(O.n)}</b><span>${esc(O.d)}</span></button></li>`).join('')}</ul></div>`;
}
/* the order in force for a nation of the region (a member of the Assembly), or null */
function asmMemId(id,T){const r=S.civic&&S.civic.reg===REG.id&&(S.civic.recs||[]).find(x=>x.id===id);if(!r||!r.n||!r.n.civicAt||T<r.n.civicAt)return false;const a=r.n.asm||{};return !a.o||T<a.o||!!(a.j&&a.j>a.o&&T>=a.j);}
function asmOrderFor(id,now){
  now=now||Date.now();const c=S.civic&&S.civic.reg===REG.id?S.civic:null,od=c&&c.od;
  if(!od||!ASM_ORDERS[od.o]||od.c!==asmCyc(now)||!id||!asmMemId(id,now))return null;
  return Object.assign({k:od.o,by:od.by,t:od.t},ASM_ORDERS[od.o]);
}
/* what it does: income, growth and army (the economy), city mood, and computer nations' terms of trade */
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._od){v._od=true;try{const now=Date.now();v.T.list.forEach((x,i)=>{const e=v.eff[i];if(!e||x.npc)return;const o=asmOrderFor(x.id,now);if(!o)return;
  if(o.prosper)e.prosper*=1+o.prosper;if(o.army)e.army*=1+o.army;if(o.growth)e.growth=clamp(e.growth*(1+o.growth),0.5,e.gt||1.6);});}catch(e){}}return v;})(economy);
function asmOrderMood(id,now){const o=asmOrderFor(id,now);return o&&o.mood?o.mood:0;}
asmMarkTrade=(f=>function(id,now){const k=f.apply(this,arguments),o=asmOrderFor(id,now);return o&&o.trade?k*o.trade:k;})(asmMarkTrade);
/* ── the cabinet ── */
function asmCabinetBox(st,now){
  const isD=asmMeD(st),cab=st.cab||{},mine=asmMyPost(st),info=st.DD.info;
  /* posts of the chair go to Registered Nations only: never a guest's seat (n.gu, functions/civic.js) */
  const cands=st.recs.filter(r=>(!st.D||r.id!==st.D.id)&&asmMemberAt(r.n,now)&&!r.n.gu&&!(info.get(r.id)||{}).ab).sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name)));
  const rows=Object.entries(ASM_POSTS).map(([p,title])=>{const id=cab[p]||'',r=id&&st.recs.find(x=>x.id===id);
    const pick=isD?`<div class="name-row asm-cab-f"><label class="u-sr" for="asm-post-${p}">${esc(title)}</label><select class="input" id="asm-post-${p}"><option value="">Nobody</option>${cands.filter(x=>x.id===id||!Object.keys(ASM_POSTS).some(q=>cab[q]===x.id)).map(x=>`<option value="${esc(x.id)}"${x.id===id?' selected':''}>${esc(x.n.name)}</option>`).join('')}</select><button class="btn ghost small-btn" type="button" data-act="asm-appoint" data-p="${p}">${id?'Change':'Appoint'}</button></div>`:'';
    return `<li class="asm-cab-r"><div class="asm-cab-b"><p class="asm-cab-t">${esc(title)}</p><p class="asm-cab-h">${id?`${asmFlag(r&&r.n)}${asmWho(id,asmNm(id))}${id===myId()?' <span class="chip you">You</span>':''}`:'<span class="hint">Empty</span>'}</p><p class="hint">${esc(ASM_POST_DO[p])}</p>${mine===p?`<button class="linkish small" data-act="asm-quitpost">Give up the post</button>`:''}</div>${pick}</li>`;}).join('');
  const away=st.away&&st.D?` <b>${esc(asmNm(st.D.id))} has not been seen for three days</b>${cab.v?', so its Vice-Delegate stands in.':', and has no Vice-Delegate to stand in.'}`:'';
  return `<section class="section asm-cab"><h2 class="h2">The Delegate’s cabinet</h2><p class="muted">${isD?'Fill up to three posts with members you trust. A post changes hands at most once in six hours, and every post lapses when you lose the chair.':st.D?`${esc(asmNm(st.D.id))} fills up to three posts. They lapse when the chair changes hands.`:'The chair stands empty, so nobody holds a post.'}${away}</p><ul class="asm-cab-l">${rows}</ul></section>`;
}
/* ── the powers, in brief, and what the chair brings (asmChairPerks, filled in below) ── */
let asmChairPerks=(st,now)=>[];
function asmPowersBox(st,now){
  if(!st.D)return '';const isD=asmMeD(st),v=asmVetoReady(st),e=asmEmReady(st,now),E=st.E;
  const items=[
    ['Casting vote',`On a tie, ${isD?'your':'the Delegate’s'} vote decides: For carries the resolution.`],
    ['Veto',isD?(st.V&&st.V.vt?'You have vetoed the resolution at the vote.':v.ok?'Ready. On the vote card, a veto makes the resolution pass only with two votes for every one against.':`Used. The next veto is ready from Resolution No. ${asmNo(v.from)}.`):`Once in ${ASM_VETO} votes the Delegate may veto the resolution at the vote: it then passes only with two votes for every one against.`],
    ['Emergency session',E&&now<E.et1?`In session until ${esc(fmtDate(E.et1))}, ${esc(fmtTime(E.et1))}: “${esc(E.ti)}”.`:isD?(e.ok?'Ready. On the Proposals tab, put a waiting proposal to a vote of one day.':esc(e.why)):'Once a week the Delegate may put a waiting proposal to a vote of one day, beside the cycle’s own.'],
    ['The agenda',`${isD?'You choose':'The Delegate chooses'} which waiting proposal goes to the vote next.`],
    ['A steady chair',`The chair changes hands only when another member has ${ASM_DGAP} endorsements more than ${isD?'you':'the Delegate'}.`],
    ...asmChairPerks(st,now)];
  return `<section class="section asm-pow"><h2 class="h2">${isD?'Your powers':'The Delegate’s powers'}</h2><dl class="asm-pow-l">${items.map(([k,x])=>`<dt>${k}</dt><dd>${x}</dd>`).join('')}</dl>${isD?'<p><button class="linkish small" data-act="asm-letter">Read your letter of appointment again</button></p>':''}</section>`;
}
function asmChairSec(st,now){
  return `<section class="section asm-ods"><h2 class="h2">The order of the day</h2>${asmOrderBox(st,now)}</section>${asmPowersBox(st,now)}${asmCabinetBox(st,now)}`;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!a||a.slice(0,4)!=='asm-')return;
  if(a==='asm-order-ask'){S.asmOdAsk=el.dataset.k;render();return;}
  if(a==='asm-order-no'){S.asmOdAsk=null;render();return;}
  if(a==='asm-order'){civicAction({op:'order',order:el.dataset.k}).then(ok=>{if(ok){S.asmOdAsk=null;toast('The order of the day is given.');render();}});return;}
  if(a==='asm-appoint'){const p=el.dataset.p,s=document.getElementById('asm-post-'+p);civicAction({op:'cabinet',post:p,target:s?s.value:''});return;}
  if(a==='asm-quitpost'){civicAction({op:'quitpost'});return;}
  if(a==='asm-veto-ask'){S.asmVetoAsk=el.dataset.k;render();return;}
  if(a==='asm-veto-no'){S.asmVetoAsk=null;render();return;}
  if(a==='asm-veto'){const st=asmState();civicAction({op:'veto',key:el.dataset.k,cycle:st.c}).then(ok=>{if(ok){S.asmVetoAsk=null;render();}});return;}
  if(a==='asm-em-ask'){S.asmEmAsk=el.dataset.k;render();return;}
  if(a==='asm-em-no'){S.asmEmAsk=null;render();return;}
  if(a==='asm-em'){civicAction({op:'emergency',key:el.dataset.k}).then(ok=>{if(ok){S.asmEmAsk=null;ASMX.tab='vote';render();asmxSetTab('vote');}});return;}
  if(a==='asm-em-vote'){const st=asmState();if(!st.E)return;civicAction({op:'vote',vote:+el.dataset.v||0,cycle:st.c,key:st.E.k});return;}
  if(a==='asm-letter'){asmLetter(true);return;}
});
VIEWS_EXT.assembly=now=>asmView(now);

/* Authoritative political records. Public nation JSON is never a source of votes or results. */
let civicApi=null,civicLoading=false,civicAgain=false,civicEpoch=0,civicAt=0,civicBusy=false;
const civicSignature=a=>JSON.stringify([a.reg,a.c,a.cur,a.locks,a.D,a.V,a.info,a.npc,a.recs,a.account,a.E,a.EV,a.od,a.cab,a.away,a.dh]);
const civicLocal=a=>Object.fromEntries(['h','d','st','cur','f','fv','vs'].filter(k=>a&&k in a).map(k=>[k,a[k]]));
/* How often the game asks again (civicDue): every 30 seconds on the Assembly page and every 10 minutes elsewhere
   (a banner's seat and the Delegate's stamp, the bell's notes and what an account may do change seldom, and
   linking an account asks at once), and soon after the vote closes or this nation's seat unlocks; only while the
   page is in view. A failure waits 5 seconds before asking again, then twice as long each time, up to 10 minutes
   (the first asks of a page or a nation just founded can fail before its sign-in or first save has settled); until
   the Assembly has answered once, each save of the nation asks again at once. */
const CIVIC_PAGE=30000,CIVIC_AWAY=600000,CIVIC_JIT=5000+Math.random()*55000;
let civicFails=0,civicRetry=0;
function civicDue(now){
  if(document.visibilityState!=='visible'||now<civicRetry)return false;
  if(!S.civic||S.civic.reg!==REG.id)return true;
  const a=S.civic.account||{},close=S.civic.t1+CIVIC_JIT,seat=(a.kind==='registered'||a.joined)&&!a.eligible&&!a.reason&&a.readyAt?a.readyAt+5000:0;
  return now-civicAt>(S.view==='assembly'?CIVIC_PAGE:CIVIC_AWAY)||civicAt<close&&now>=close||!!seat&&civicAt<seat&&now>=seat;
}
function civicMissed(){civicRetry=Date.now()+Math.min(CIVIC_AWAY,5000*2**civicFails);civicFails++;}
function civicInstall(value){
  if(!value||value.reg!==REG.id)return false;
  S.civic=value;civicAt=Date.now();civicFails=0;civicRetry=0;
  if(S.nation){S.nation.asm=Object.assign(civicLocal(S.nation.asm),value.own);saveLocal(S.nation);}
  asmMemo={k:'',v:null};
  return true;
}
async function civicRefresh(){
  if(OBS&&!S.obsOn||!S.uid||!S.nation||S.mode==='local')return;
  if(civicLoading||civicBusy){civicAgain=true;return;}
  civicLoading=true;const epoch=civicEpoch;
  try{civicApi=civicApi||await window.claude.use('civic');if(civicApi){const before=S.civic?civicSignature(S.civic):'',beforeAccount=JSON.stringify(accountInfo());const next=await civicApi.request(OBS||PV?{op:'state',obs:REG.id}:{op:'state'});if(epoch!==civicEpoch){civicAgain=true;return;}const cardView=['nation','customise'].includes(S.view),beforeCard=cardView?accountLinkCard(S.nation):'';if(!civicInstall(next))civicMissed();if(S.civic&&before!==civicSignature(S.civic)&&!civicBusy&&(['assembly','region','visit'].includes(S.view)||['diplomacy','devnews'].includes(S.view)&&beforeAccount!==JSON.stringify(accountInfo())||cardView&&beforeCard!==accountLinkCard(S.nation)))render();}}
  catch(e){civicMissed();if(S.view==='assembly'){S.asmMsg=e.message||'The Assembly could not be reached.';render();}}
  finally{civicLoading=false;if(civicAgain&&!civicBusy){civicAgain=false;setTimeout(civicRefresh,0);}}
}
async function civicAction(data){
  if(OBS||civicBusy)return false;
  civicBusy=true;civicEpoch++;
  try{
    if(!civicApi)await civicRefresh();
    if(!civicApi)throw new Error('Reconnect to take political actions.');
    await flushNow();
    civicInstall(await civicApi.request(data));S.asmMsg='';S.asmErr='';S.asmAsk=null;S.asmMsgDraft=null;
    commit(clone(S.nation));saveSoon();render();return true;
  }catch(e){asmNote(e.message||'The Assembly could not be reached.');render();return false;}
  finally{civicBusy=false;if(civicAgain&&!civicLoading){civicAgain=false;setTimeout(civicRefresh,0);}}
}
function civicRegistered(){return !!(S.civic&&S.civic.reg===REG.id&&S.civic.account.kind==='registered');}
const asmLegacyMemberAt=asmMemberAt;
asmMemberAt=function(n,T){
  const data=S.civic;if(!n||!data||data.reg!==REG.id)return false;
  const id=n._civicId||(n===S.nation||n.name===S.nation?.name?S.uid:Object.keys(S.world||{}).find(k=>S.world[k]===n));
  const r=data.recs.find(r=>r.id===id);return !!(r&&r.n.civicAt&&T>=r.n.civicAt&&asmLegacyMemberAt(Object.assign({},n,{founded:r.n.founded,asm:r.n.asm}),T));
};
/* Once a pass (passGet): the Region page's happenings ask for every member once for each nation (HAP_SOURCES), and so
   do the Delegate, the banner and the names, and each copy takes every field of every record, the player's own too. On
   a large nation in a region of 76 that was more than half of drawing the Region or Nation page (28 Nov 2026: Region
   about 1 s on a laptop). The list is the pass's, so it goes out as a copy; its records are only read. */
asmRecs=function(){
  if(!S.civic||S.civic.reg!==REG.id)return [];
  const civ=S.civic;return passGet('asmRecs',civ,()=>civ.recs.map(r=>({id:r.id,me:r.id===S.uid,n:Object.assign({},r.id===S.uid?S.nation:S.world&&S.world[r.id]||{},r.n,{_civicId:r.id})}))).slice();
};
asmLocks=function(){return new Map((S.civic&&S.civic.reg===REG.id?S.civic.locks:[]).map(L=>[L.c,L]));};
asmPickFor=function(c,recs,L){return L.get(c)||null;};
asmFinal=function(c,recs,L){const O=L.get(c);return O&&O.f?O:null;};
asmReady=function(){return !!(S.civic&&S.civic.reg===REG.id);};
asmState=function(now){
  now=now||Date.now();const a=S.civic&&S.civic.reg===REG.id?S.civic:null,recs=asmRecs(),L=asmLocks(),c=a?a.c:asmCyc(now);
  const find=id=>recs.find(r=>r.id===id),D=a&&a.D?Object.assign({},a.D,{r:find(a.D.id)}):null;
  const info=new Map((a?a.info:[]).map(([id,v])=>[id,Object.assign({},v,{r:find(id),ab:!!v.ab})]));
  const npc=(a?a.npc:[]).map(b=>({x:NPC_NATIONS.find(n=>n.id===b.id),r:find(b.player)||null,a:b.a})).filter(b=>b.x);
  const rowsOf=X=>X?Object.assign({},X,{rows:X.rows.map(row=>Object.assign({},row,{n:row.npc?NPC_NATIONS.find(n=>n.id===row.id):find(row.id)?.n,me:row.id===S.uid}))}):null;
  const V=rowsOf(a&&a.V),EV=rowsOf(a&&a.EV),cab=Object.assign({v:'',e:'',h:''},a&&a.cab||{});
  return {c,t0:a?a.t0:asmT0(c),t1:a?a.t1:asmT0(c+1),now,recs,L,cur:a?a.cur:null,locked:!!a,D,DD:{D,info,npc},V,E:a&&a.E||null,EV,od:a&&a.od||null,cab,away:!!(a&&a.away),sig:a?String(hash(civicSignature(a))):'connecting'};
};
/* the sitting Delegate, from the Assembly's list of the region's Delegates (asmIncAt) */
asmDh=()=>S.civic&&S.civic.reg===REG.id&&Array.isArray(S.civic.dh)?S.civic.dh:[];
/* the computer nations that fell, as functions/npc-falls.js fallList gives them to the server's engine */
let asmFallsMemo={v:null,l:[]};
asmFalls=()=>{const v=wrEndsAt(null);if(asmFallsMemo.v!==v)asmFallsMemo={v,l:v.filter(F=>NPC_SET.has(F.d)).map(F=>({d:F.d,t:F.ft,a:F.a,an:F.an,dn:F.dn,id:F.id,cd:F.cd||[]}))};return asmFallsMemo.l;};
/* max as the local version takes it: none asked (Past resolutions) is the usual ASM_HMAX, not none at all */
asmHistory=function(st,max){return [...st.L.values()].filter(L=>L.f&&L.c<st.c).sort((a,b)=>b.c-a.c).slice(0,max>0?max|0:ASM_HMAX);};
/* due only for what the save hook above would record: the same window of cycles (the last ASM_BACK, closed after
   this nation arrived) and only ones the server has decided. The server sends a dozen cycles, more than the hook
   ever records, so asking about all of them kept a commit and a save going every 30 s for good */
asmDue=function(n,now){
  if(!asmReady()||!n||(n.reg||REG.id)!==REG.id)return false;
  const st=asmState(now),a=asmA(n);if(st.cur&&a?.cur?.k!==st.cur.k)return true;
  const h=(a&&a.h)||[],arr=Math.max(asmArr(n),(n.asm&&n.asm.st)||now);
  for(let c=Math.max(st.c-ASM_BACK,asmCyc(arr));c<st.c;c++)if(asmT0(c+1)>arr&&asmFinal(c,st.recs,st.L)&&!h.some(x=>x.r===REG.id&&x.c===c))return true;
  /* a resolution in the rulebook not yet followed, or one followed that has left it (or the seat that held it) */
  const bk=asmBookAt(st.c,st.L),inside=asmMemberAt(n,now),f=(a&&a.f)||[];
  if(inside&&bk.some(e=>!f.some(x=>x.k===e.k)))return true;
  return f.some(x=>!inside||!bk.some(e=>e.k===x.k));
};
const civicAssemblyView=VIEWS_EXT.assembly;
VIEWS_EXT.assembly=now=>{
  const a=S.civic&&S.civic.reg===REG.id?S.civic.account:null;
  const reason=!a?'Connecting to the Assembly…':OBS?`You are ${obsWord(1)}: this is the Assembly as its members see it, read-only.`:a.kind==='guest'&&!a.reason?asjGuestReason(a,now):a.reason==='moderated'?'This nation cannot take political actions while under moderation.':!a.eligible?'Assembly voting, proposals and leadership unlock 24 hours after your nation was founded.':'';
  return (reason?`<p class="war-msg" role="status">${esc(reason)}</p>`:'')+civicAssemblyView(now);
};
window.addEventListener('edictum:linked',()=>{civicAt=0;civicFails=0;civicRetry=0;civicEpoch++;civicRefresh();});
window.addEventListener('edictum:saved',()=>{if(!S.civic)civicRetry=0;if(civicDue(Date.now()))civicRefresh();});
window.addEventListener('focus',()=>{if(civicDue(Date.now()))civicRefresh();});
setInterval(()=>{if(civicDue(Date.now()))civicRefresh();},5000);


/* ── elsewhere: the Region page, the nation pages (first among the extra sections), the bell, happenings, the Dispatch, help ── */
function asmRegionBox(now){
  try{
    if(!S.nation)return '';const st=asmState(now),D=st.D,L=st.cur,a=D&&asmA(D.r.n),msg=a&&a.m?a.m.x:'';
    return `<section class="asm-rbox"><div class="asm-rb-h"><p class="eyebrow">The ${esc(REG.name)} Assembly</p><button class="linkish small" data-act="go" data-v="assembly">Open the Assembly</button></div>
      <p>${D?`${asmFlag(D.r.n)} Delegate: ${nationLink(D.id,D.r.n.name,D.r.me)}${shopBadge(D.r.n,1)}, with ${D.k} ${D.k===1?'endorsement':'endorsements'}.`:'No Delegate: the chair stands empty.'}${L?` At the vote: “${esc(L.ti)}”, ${asmW(st.V.y)} for and ${asmW(st.V.n)} against, closing in <span data-live="asmclose" data-t="${st.t1}">${esc(fmtWait(st.t1-now))}</span>.`:''}</p>
      ${msg?`<blockquote class="asm-msg"><span class="lbl">From the Delegate</span> “${esc(msg)}”</blockquote>`:''}${(()=>{const od=asmOrderCur(st);return od?`<p class="asm-od-line"><span class="lbl">By order of the Delegate</span> <b>${esc(ASM_ORDERS[od.o].n)}</b>: ${esc(ASM_ORDERS[od.o].d.charAt(0).toLowerCase()+ASM_ORDERS[od.o].d.slice(1))}, until ${esc(fmtDate(st.t1))}.</p>`:'';})()}${asmIdentHTML(now,false)}${asmStrip('region',now)}</section>`;
  }catch(e){return '';}
}
/* A nation's terms as Delegate, as n.asm.d holds them ([{t, r, on}]). Only a nation's own browser keeps n.asm.d (it is in
   the record's local part), so this region's come from the server's list of its Delegates one after another
   (S.civic.dh, functions/civic.js delegateNext), which every player has; the nation's own n.asm.d keeps its terms in
   other regions and those from before the list began. f: a term already under way when the list began, its start
   unknown (left out where it would be told as news, and dropped when the own record already has that term open). */
function asmTermsOf(n,id){
  const own=((n&&n.asm&&n.asm.d)||[]).filter(x=>x&&typeof x.t==='number'&&x.r);
  const dh=S.civic&&S.civic.reg===REG.id&&Array.isArray(S.civic.dh)?S.civic.dh.filter(x=>x&&typeof x.u==='string'&&typeof x.t==='number'):[];
  if(!dh.length||!id)return own;
  const from=dh[0].t,out=own.filter(x=>x.r!==REG.id||x.t<from);let at='';
  for(const x of dh){
    if(x.u===id&&at!==id){const prev=out.filter(y=>y.r===REG.id).pop();if(!(x.f&&prev&&prev.on))out.push(x.f?{t:x.t,r:REG.id,on:1,f:1}:{t:x.t,r:REG.id,on:1});}
    else if(at===id&&x.u!==id)out.push({t:x.t,r:REG.id,on:0});
    at=x.u;
  }
  return out.sort((a,b)=>a.t-b.t);
}
function asmHonours(n,isD,id){
  const t=asmTermsOf(n,id),terms=t.filter(x=>x.on);if(!terms.length)return '';
  const regs=[...new Set(terms.map(x=>x.r))].map(r=>regName(r)),last=terms[terms.length-1];
  if(isD&&last.r===REG.id)return last.f?(terms.length>1?`In the chair for its ${ordinal(terms.length)} term as Delegate.`:''):`In the chair since ${esc(fmtDate(last.t))}${terms.length>1?`, its ${ordinal(terms.length)} term as Delegate`:''}.`;
  return `${terms.length===1?'Has served one term':'Has served '+terms.length+' terms'} as Delegate, in ${esc(list(regs))}.`;
}
function asmNationLine(x,now){
  const n=x.n,mem=asmMemberAt(n,now),st=asmState(now),isD=!!(st.D&&st.D.id===x.id),o=st.DD.info.get(x.id),k=o?o.k:0,a=asmA(n);
  /* a guest's seat (gu on its Assembly record): it votes, but cannot be endorsed for the chair */
  const gu=mem&&!!(o&&o.r&&o.r.n&&o.r.n.gu);
  return {mem,isD,k,gu,line:`${mem?`Member of the ${esc(REG.name)} Assembly${gu?' · Guest Nation':''}`:`Outside the ${esc(REG.name)} Assembly${a&&a.o?' since '+esc(fmtDate(a.o)):''}`}${isD?' · <b>Delegate</b>':''}${mem?` · ${k} ${k===1?'endorsement':'endorsements'}`:''}${mem&&o&&o.ab?' · absent':''}`};
}
/* a nation's voting record on its page, from the Book of Resolutions (asmArcLoad fetches it once a cycle) */
function asmRecLine(x){
  if(!x||!x.n||x.n.npc)return '';try{asmArcLoad();}catch(e){}
  const A=ASMX.arc;return (A.reg===REG.id?asmRecordHTML(x.id,A.list,x.n.name,!!x.me):'')+asmRecTotal(x);
}
NATION_SECTIONS.unshift(nvTag('laws',(x,now)=>{
  if(!x||!x.n||x.n.npc)return '';
  const L=asmNationLine(x,now),h=asmHonours(x.n,L.isD,x.id);
  return `<section class="asm-nsec${L.isD?' del':''}">${L.isD?'<span class="asm-seal sm" aria-hidden="true">Delegate</span>':''}<p class="eyebrow">Regional Assembly</p><p class="asm-line">${L.line}</p>${h?`<p class="hint">${h}</p>`:''}${asmMarkHTML(x.id,now)}${asmRecLine(x)}<button class="linkish small" data-act="go" data-v="assembly">Open the Assembly</button></section>`;
}));
vsAdd('asm',(x,now)=>{
  if(!x||!x.n||x.me||!S.nation)return '';
  const st=asmState(now),me=myId();
  if(x.npc){const b=st.DD.npc.find(q=>q.x.id===x.id);if(!b)return '';const mine=st.recs.find(r=>r.me);let af=0;try{af=mine?affinity(npcAt(x.id,st.t0)||x.n,mine.n):0;}catch(e){}
    return `<section class="asm-visit"><p class="eyebrow">Regional Assembly</p>${asmMarkHTML(x.id,now)}<p>${b.r?`${esc(x.n.name)} backs <b>${esc(b.r.n.name)}</b> for Delegate (affinity ${b.a}).`:`${esc(x.n.name)} backs nobody for Delegate yet.`} ${mine&&(!b.r||b.r.id!==me)?`Its affinity with you is ${af}; it backs a player at ${ASM_AFF} or more, choosing the one it likes best.`:b.r&&b.r.id===me?'That is you.':''}</p></section>`;}
  const L=asmNationLine(x,now),h=asmHonours(x.n,L.isD,x.id),a=asmA(S.nation),on=!!(a&&a.e&&a.e.some(e=>e.i===x.id&&!e.w)),can=asmMemberAt(S.nation,now)&&L.mem&&!L.gu;
  return `<section class="asm-visit${L.isD?' del':''}">${L.isD?'<span class="asm-seal sm" aria-hidden="true">Delegate</span>':''}<p class="eyebrow">Regional Assembly</p><p class="asm-line">${L.line}</p>${h?`<p class="hint">${h}</p>`:''}${asmMarkHTML(x.id,now)}${asmRecLine(x)}
    ${can?`<div class="row" style="margin-top:10px">${on?`<button class="btn small-btn" data-act="asm-unend" data-id="${esc(x.id)}" aria-pressed="true">Endorsed · withdraw</button>`:`<button class="btn ghost small-btn" data-act="asm-end" data-id="${esc(x.id)}" aria-pressed="false">Endorse for Delegate</button>`}</div>`:''}</section>`;
});
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||(n.reg||REG.id)!==REG.id)return [];
  const st=asmState(now),me=myId(),out=[],L=st.cur,go='assembly',kl='Assembly';
  if(L&&asmMemberAt(n,now)){
    out.push({t:Math.max(st.t0+1,asmArr(n)),k:'asm',kl,txt:`The Assembly is voting on “${L.ti}”${L.by===me?', your proposal':''}. The count closes in ${fmtWait(st.t1-now)}.`,go});
    if(L.by===me)out.push({t:Math.max(st.t0+2,asmArr(n)),k:'asm',kl,txt:`Your proposal “${L.ti}” has gone to the vote.`,go});
  }
  if(L&&L.tg===me&&asmTg(L.cat))out.push({t:Math.max(st.t0+3,asmArr(n)),k:'asm',kl,txt:`The Assembly is voting on whether to ${asmMkWord(asmTg(L.cat),'commend','condemn','put under sanctions')} ${n.name}: “${L.ti}”, proposed by ${L.bn||'a member'}. The count closes in ${fmtWait(st.t1-now)}${asmTg(L.cat)==='x'?', and its debate is open for your answer':''}.`,go});
  for(const h of ((n.asm&&n.asm.h)||[]).filter(h=>h.r===REG.id).slice(-4))out.push({t:h.at||h.f,k:'asm',kl,txt:asmResultText(h,n),go});
  for(const d of asmTermsOf(n,me).filter(d=>d.r===REG.id&&!d.f).slice(-4))out.push({t:d.t,k:'asm',kl,txt:d.on?`${n.name} is now the Delegate of the ${REGION} Assembly.`:`${n.name} is no longer the Delegate.`,go});
  for(const r of st.recs){if(r.me)continue;const a=asmA(r.n);if(!a||!a.e)continue;for(const e of a.e){if(e.i!==me||now-e.t>7*DAY)continue;out.push({t:e.t,k:'asm',kl,txt:`${r.n.name} endorsed ${n.name} for Delegate.`,go});if(e.w)out.push({t:e.w,k:'asm',kl,txt:`${r.n.name} withdrew its endorsement of ${n.name}.`,go});}}
  return out.slice(0,14);
});
HAP_SOURCES.push((x,now)=>{
  const n=x&&x.n;if(!n||n.npc)return [];
  const out=[],since=now-14*DAY,nm=nationLink(x.id,n.name,x.me),a=asmA(n),recs=asmRecs();
  const tg=id=>{const r=recs.find(q=>q.id===id);return r?nationLink(r.id,r.n.name,r.me):null;};
  if(a){
    for(const e of a.e||[]){const t=tg(e.i);if(!t)continue;if(e.t>=since)out.push({t:e.t,txt:`${nm} endorsed ${t} for Delegate.`});if(e.w&&e.w>=since)out.push({t:e.w,txt:`${nm} withdrew its endorsement of ${t}.`});}
    if(a.p&&a.p.t>=since)out.push({t:a.p.t,txt:`${nm} proposed “${esc(a.p.ti)}” to the Assembly.`});
    if(a.o&&a.o>=since)out.push({t:a.o,txt:`${nm} resigned from the Assembly${a.ox?`: “${esc(a.ox)}”`:''}.`});
    if(a.j&&a.o&&a.j>a.o&&a.j>=since)out.push({t:a.j,txt:`${nm} took its seat in the Assembly again.`});
  }
  for(const d of asmTermsOf(n,x.id))if(d.r===REG.id&&d.on&&!d.f&&d.t>=since)out.push({t:d.t,txt:`${nm} is the new Delegate of the ${esc(REG.name)} Assembly.`});
  if(x.me){try{const st=asmState(now);for(const h of asmHistory(st,4)){const t=asmT0(h.c+1);if(t<since)continue;out.push({t,txt:`The Assembly ${h.ok?'passed':'rejected'} “${esc(h.ti)}”, proposed by ${asmWho(h.by,h.bn)}, ${asmVotes(h.ok?h.y:h.n)} to ${asmW(h.ok?h.n:h.y)}.`});}
    if(st.cur)out.push({t:st.t0+1,txt:`“${esc(st.cur.ti)}”, proposed by ${asmWho(st.cur.by,st.cur.bn)}, has gone to the vote in the Assembly.`});}catch(e){}}
  return out;
});
/* stories for the Daily Dispatch */
const ASM_HL={
  pass:['Assembly backs “{T}”','“{T}” sails through the Assembly','Ayes have it: “{T}” passes {A} to {B}','Delegates wave through “{T}”','“{T}” becomes regional law'],
  fail:['Assembly throws out “{T}”','“{T}” sinks without trace','Noes have it: “{T}” falls {A} to {B}','“{T}” defeated at the count','Chamber says no to “{T}”'],
  close:['Photo finish: “{T}” {V} by a whisker','Recount demanded as “{T}” {V} {A} to {B}','Nail-biter in the Assembly over “{T}”'],
  land:['Landslide: “{T}” {V} with barely a murmur','Assembly speaks with one voice on “{T}”'],
  tab:['Assembly to vote on “{T}”','{P} tables “{T}”','Coming up in the chamber: “{T}”','Debate looms over “{T}”'],
  del:['{P} takes the Delegate’s chair','New Delegate for {R}: {P}','{P} elected Delegate, more or less','All rise for Delegate {P}'],
  out:['{P} storms out of the Assembly','{P} quits the Assembly','Empty seat: {P} resigns from the Assembly','Rebellion in the chamber as {P} walks out'],
  back:['{P} returns to the Assembly, sheepishly','Prodigal {P} takes its seat again'],
  prop:['{P} drafts “{T}”','New in the in-tray: “{T}”'],
  lau:['Laurels for {P}','Assembly commends {P}','{P} wins the chamber’s praise','A wreath for {P}'],
  cen:['Assembly condemns {P}','{P} censured by the Assembly','Chamber wags its finger at {P}','A week in the corridor for {P}'],
  snc:['Assembly sanctions {P}','{P} under the region’s sanctions','Trade doors close on {P}','A fortnight in the cold for {P}'],
  rep:['Assembly repeals “{T}”','“{T}” struck from the rulebook','Out it goes: “{T}” repealed {A} to {B}','Second thoughts on “{T}”']
};
function asmHl(kind,key,v){const a=ASM_HL[kind];let s=a[hash(key)%a.length];for(const k of Object.keys(v))s=s.split('{'+k+'}').join(v[k]);return s;}
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];
  const from=+ctx.from||0,to=+ctx.to||0,now=+ctx.now||Date.now(),st=asmState(Date.now()),out=[],R=REG.name;
  const nm=id=>{const r=st.recs.find(x=>x.id===id);return r?r.n.name:NPC_BY_ID[id]?NPC_BY_ID[id].name:'';};
  const pid=id=>st.recs.some(x=>x.id===id)?[id]:[];
  for(let c=asmCyc(from)-1;c<=asmCyc(to);c++){
    const te=asmT0(c+1)+60000;
    if(te>=from&&te<=to&&asmT0(c+1)<=now&&c<st.c){const O=asmFinal(c,st.recs,st.L);if(O){const k='asm:res:'+REG.id+':'+c,m=Math.abs(O.y-O.n),A=asmW(Math.max(O.y,O.n)),B=asmW(Math.min(O.y,O.n)),V=O.ok?'passes':'fails',T=O.ti;
      const kind=m<1&&O.y+O.n>0?'close':(Math.min(O.y,O.n)===0&&Math.max(O.y,O.n)>=2)?'land':O.ok?'pass':'fail';
      const by=nm(O.by)||O.bn,fx=asmFxWords(O.cat,O.g);
      const mk=O.tg&&asmTg(O.cat);
      if(mk&&O.ok){const P=nm(O.tg)||O.tn||'a nation',npc=!!asmNpcOf(O.tg);out.push({t:te,sec:'politics',h:asmHl(mk==='c'?'lau':mk==='s'?'snc':'cen',k,{P}),b:`The ${R} Assembly has ${ASM_MK[mk].verb} ${P}, by ${A} ${A==='1'?'vote':'votes'} to ${B}, on a motion by ${by}: “${T}”. ${npc?`A computer nation, ${P} wears the ${ASM_MK[mk].w} for ${Math.round(ASM_MARK/DAY)} days, and that is all.`:mk==='c'?`For ${Math.round(ASM_MARK/DAY)} days its cities are in fine spirits, and computer nations ask ${asmPct(ASM_MK.c.trade)}% less of it in trade.`:`For ${Math.round(ASM_MARK/DAY)} days its cities sulk, and computer nations ask ${asmPct(ASM_MK.x.trade)}% more of it in trade.`}`,who:pid(O.tg).concat(pid(O.by)),w:mk==='x'?7:6,k});}
      else if(mk){const P=nm(O.tg)||O.tn||'a nation';out.push({t:te,sec:'politics',h:asmHl(kind,k,{T,A,B,V}),b:`The ${R} Assembly declined to ${asmMkWord(mk,'commend','condemn','sanction')} ${P}: “${T}”, proposed by ${by}, drew ${asmW(O.y)} ${O.y===1?'vote':'votes'} for and ${asmW(O.n)} against${mk==='x'&&O.y>O.n?', short of the two-to-one a condemnation needs':''}.`,who:pid(O.tg).concat(pid(O.by)),w:kind==='close'?7:5,k});}
      else if(asmRd(O.cat))out.push({t:te,sec:'politics',h:asmHl(kind,k,{T,A,B,V}),b:O.ok?`The ${R} Assembly has decided, by ${A} ${A==='1'?'vote':'votes'} to ${B} on a motion by ${by}: ${asmRdWhat(O)}.`:`The ${R} Assembly turned down “${T}”, proposed by ${by}, by ${A} ${A==='1'?'vote':'votes'} to ${B}. The region stays as it was.`,who:pid(O.by),w:kind==='close'?7:5,k});
      else if(O.ok&&O.rp){const RT=O.rt||'a resolution';out.push({t:te,sec:'politics',h:asmHl('rep',k,{T:RT,A,B}),b:`The ${R} Assembly voted to repeal “${RT}”, by ${A} ${A==='1'?'vote':'votes'} to ${B}, on a motion by ${by}. It leaves the rulebook, and what it asked of every member is lifted.`,who:pid(O.by),w:6,k});}
      else out.push({t:te,sec:'politics',h:asmHl(kind,k,{T,A,B,V}),b:O.ok?`The ${R} Assembly passed “${T}”, proposed by ${by}, by ${A} ${A==='1'?'vote':'votes'} to ${B}. It enters the rulebook, and every member nation follows it: ${fx}.`:`The ${R} Assembly rejected “${T}”, proposed by ${by}, by ${A} ${A==='1'?'vote':'votes'} to ${B}. Nothing changes, and ${by} is said to be taking it well.`,who:pid(O.by),w:kind==='close'?8:kind==='land'?5:6,k});}}
    const tt=asmT0(c)+120000;
    if(tt>=from&&tt<=to&&tt<=now&&c<=st.c){const L=c===st.c?st.cur:asmPickFor(c,st.recs,st.L);if(L){const k='asm:tab:'+REG.id+':'+c,by=nm(L.by)||L.bn;
      out.push({t:tt,sec:'politics',h:asmHl('tab',k,{T:L.ti,P:by}),b:`${by} has put “${L.ti}” to the ${R} Assembly${L.w==='d'?', at the Delegate’s choosing':L.w==='s'?' with the most support of any proposal':''}. ${L.tx?L.tx+' ':''}The count closes in three days.`,who:pid(L.by),w:3,k});}}
  }
  for(const r of st.recs){const n=r.n,a=asmA(n),P=n.name;
    for(const d of asmTermsOf(n,r.id))if(d.r===REG.id&&d.on&&!d.f&&d.t>=from&&d.t<=to){const k='asm:del:'+r.id+':'+d.t;out.push({t:d.t,sec:'politics',h:asmHl('del',k,{P,R}),b:`${P} is the new Delegate of the ${R} Assembly. Its vote now counts for more, and it chooses which proposal goes to the vote next.`,who:[r.id],w:6,k});}
    if(!a)continue;
    if(a.o&&a.o>=from&&a.o<=to){const k='asm:out:'+r.id+':'+a.o;out.push({t:a.o,sec:'politics',h:asmHl('out',k,{P}),b:a.ox?`${P} has resigned from the ${R} Assembly. Its parting words: “${a.ox}”`:`${P} has resigned from the ${R} Assembly, taking its seat cushion with it. No resolution binds it now.`,who:[r.id],w:5,k});}
    if(a.j&&a.o&&a.j>a.o&&a.j>=from&&a.j<=to){const k='asm:in:'+r.id+':'+a.j;out.push({t:a.j,sec:'politics',h:asmHl('back',k,{P}),b:`${P} has taken its seat in the ${R} Assembly again, and is bound by its resolutions once more.`,who:[r.id],w:2,k});}
    if(a.p&&a.p.t>=from&&a.p.t<=to){const k='asm:prop:'+asmPKey(r.id,a.p);out.push({t:a.p.t,sec:'politics',h:asmHl('prop',k,{P,T:a.p.ti}),b:`${P} has tabled “${a.p.ti}” in the ${R} Assembly. ${asmTg(a.p.c)?`It would ${asmMkWord(asmTg(a.p.c),'commend','condemn','put under sanctions')} ${a.p.tn||'a nation of the region'} for ${Math.round(asmMarkLen(asmTg(a.p.c))/DAY)} days.`:cap1(asmFxWords(a.p.c,a.p.g))+', if it passes.'}`,who:[r.id],w:2,k});}
  }
  return out;
});
HELP_EXT.push({k:'assembly',t:'The Regional Assembly',body:n=>`<p>Every region has an Assembly. Each player nation in it holds a seat unless it resigns, and every computer-run nation sits too. Members vote, table proposals, support them and endorse one another. The page has five tabs: the vote, the proposals, the members and their endorsements, the rulebook, and the records.</p>
  <p><b>The calendar.</b> A new resolution comes to the vote every three days, at 00:00 UTC, on the same clock in every region. The count closes three days later; a vote cast after that does not count, and until then you may change yours. Votes are public, and you may give a reason of up to ${ASM_WHY} characters, shown beside your vote. Each resolution at the vote has a debate on its region’s Community Board, opened by the Assembly’s clerk.</p>
  <p><b>What goes to the vote.</b> The Delegate’s choice; failing that, the proposal with the most support; failing that, a computer nation tables a ready-made resolution of its own. Each member may have one proposal waiting: a category, mild or strong, a title of up to ${ASM_TI} characters and up to ${ASM_TX} characters of text. It waits at most three cycles, then lapses. You can edit its wording or withdraw it until it reaches the vote, but not after. After withdrawing one, you wait ${ASM_REDRAFT/3600e3} hours before tabling another.</p>
  <p><b>The rulebook.</b> A passed resolution enters the rulebook and binds every member while it stays there. The book holds ${asmBookMax(asmCyc(Date.now()))}, one on each subject: a newer resolution on the same subject replaces the old one, and when a ${ordinal(asmBookMax(asmCyc(Date.now()))+1)} passes the oldest retires. Any member may propose the repeal of a resolution in the book; if it passes, the resolution leaves. Whatever leaves the book is lifted from every member, on its next save, though a law it made stays on the books. A nation that takes its seat follows the whole book; one that resigns follows none of it.</p>
  <p><b>Effects.</b> Mild resolutions move two or three census figures by 1 or 2. Strong ones move three or four figures by up to 4, may nudge a budget line, and some make a law, unless one of your own laws contradicts it. The proposal shows its effects in full.</p>
  <p><b>The count.</b> Each player member votes with 1, the Delegate with 1 plus its endorsements (up to ${asmDW(ASM_DCAP)} in all), and each computer nation with a third of a vote, by its character. More for than against passes; a tie fails, unless the Delegate voted For. The result card on the vote tab shows how it went and what changed in your nation; the Book of Resolutions on the Records tab keeps every count, with how each member voted, and your attendance.</p>
  <p><b>Endorsements and the Delegate.</b> Endorse as many members as you like, and withdraw whenever you wish; after withdrawing you can endorse the same nation again after a day. Each computer nation backs the player member it likes best once its affinity reaches ${ASM_AFF}: shared values, your cabinet and goodwill all count. The member with the most endorsements is Delegate; a tie goes to whoever reached that count first, and a Delegate keeps the chair until another member has ${ASM_DGAP} more. The Delegate chooses which proposal goes next, names the region’s newspaper and may post a message of up to ${ASM_MSG} characters, changed at most once an hour.</p>
  <p><b>Commendations, condemnations and sanctions.</b> Three kinds of resolution name one nation of the region instead of asking something of every member. Sanctions last ${Math.round(ASM_SANC/DAY)} days: every deal between the nation named and a member delivers ${Math.round(SX_LEVY*100)}% less, and a member still trading with it after a day is named a sanctions breaker (the Diplomacy page’s Sanctions tab lists them). They never enter the rulebook. A passed commendation crowns the nation named with the Assembly’s laurel for ${Math.round(ASM_MARK/DAY)} days: +${ASM_MK.c.mood} mood in each of its cities, and computer nations ask ${asmPct(ASM_MK.c.trade)}% less of it in trade. A passed condemnation puts it under the Assembly’s censure for as long: ${ASM_MK.x.mood} mood in each of its cities, and computer nations ask ${asmPct(ASM_MK.x.trade)}% more. A condemnation needs two votes for every one against, cannot name a nation in its first fortnight or one not seen for a fortnight, and its debate is open to the nation named. No nation can be named again for a mark it already wears. Computer nations vote by how much they like the nation named, and now and then one proposes to commend the member it admires most. A computer nation can be named too: it wears the mark, and that is all.</p>
  <p><b>Decisions for the region.</b> Three kinds of resolution decide something for the region itself: its motto (the title is the motto), its banner (the flag of a member nation) and its day. They never enter the rulebook and ask nothing of the members; on the region’s day each year, every member’s cities have +${ASM_DAY_MOOD} mood. Now and then a computer nation tables one. The Region page and the Rulebook tab show what the region has chosen.
  <b>Perks.</b> While a resolution is in the rulebook, every member also has its perk: more mood in each city, better prices from computer nations, or faster research, more for a strong resolution than a mild one, and at most +${ASM_BOON_CAP.m} mood, ${Math.round(ASM_BOON_CAP.t*100)}% off and ${Math.round(ASM_BOON_CAP.r*100)}% faster in all. The Rulebook tab shows what the whole book gives a member.
  <b>When you do not vote.</b> Your own vote always counts first. Otherwise your seat can vote for you: lend your vote to another member and it votes as they do (their own vote or their standing instruction); set standing instructions by subject (a repeal counts the other way); and while holiday mode is on, a seat with nothing else to go on abstains. Such votes are marked in the count and count for your attendance, but not for the voting achievements. Set them on the Members tab.
  <b>Help in deciding.</b> The vote card shows what a resolution would change in your nation, what your minister for the subject advises (with a button to vote that way) and the best reasons given each way. The Proposals tab suggests subjects your cabinet favours. You can also vote from the Nation page, the bell and the Region page, and endorse your alliance or your neighbours in one go.
  <b>Absent members.</b> A nation not saved for ${Math.round(ASM_ABSENT/DAY)} days keeps its seat and its vote, but its endorsements stop counting, no computer nation backs it and it cannot hold the chair: the next in line becomes Delegate until it returns.</p>
  <p><b>Resigning.</b> A nation outside the Assembly has no say and no obligations: nothing in the rulebook binds it. It can rejoin ${fmtWait(ASM_REJOIN)} after resigning. Moving to another region leaves your endorsements, votes and proposal behind, and the old region’s rulebook is lifted; your record of past resolutions goes with you.</p>`});

