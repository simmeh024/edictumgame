/* ── Par Pari in the chat (docs/par-pari.md › The Par Pari chat; 20 December 2026) ──
   The Par Pari chat (RGPP, rchat/pp: game/parts/js/0900-assembly-page-tabs.js) is every player's, of every region. The
   server writes every ranked match there as a line of its own (functions/parpari.js, docs/par-pari.md › The result
   line): {a 'parpari', nm 'Par Pari', x: the words, sys 'pp', tm, m: the match, w: the week, A, B: the two sides, c:
   [{c: card, w: who took it}], sc: [a's points, b's points], win}. It is drawn here as a card: both nations with their flags
   (chatFlags keys, rgcFl), regions and groups after the match, the score, the Seals each gained or lost, a laurel for a
   promotion, the cards in play coloured by who took them, and a link to the Par Pari page. The cards' titles come from
   the rules (the lazy module ppcore, lent by the page's part): until they have arrived the card shows the line's own
   words (x) and no chips, and the chat is drawn again when they come. The line takes reactions and answers like any line; staff remove it. */
const PP_CHAT={asked:false};
/* the rules, once they are here (asked for once, the chat drawn again when they come) */
function ppChatCore(){
  try{
    if(LZ.mods.ppcore)return LZ.mods.ppcore;
    if(!PP_CHAT.asked&&'ppcore' in LZ_API&&!LZ.bad.ppcore){PP_CHAT.asked=true;lzLoad('ppcore').then(()=>{try{if(RGC.open)rgcPaint();}catch(e){}},()=>{});}
  }catch(e){}
  return null;
}
/* a side of a result line, as the server wrote it, or null */
function ppChatSideIn(o){
  if(!o||typeof o!=='object')return null;
  const u=typeof o.u==='string'?o.u.slice(0,128):'',nm=typeof o.nm==='string'&&o.nm?o.nm.slice(0,80):'';
  if(!u||!nm)return null;
  return {u,nm,rg:typeof o.rg==='string'?o.rg.slice(0,40):'',fk:typeof o.fk==='string'&&RGC_FK_ID.test(o.fk)?o.fk:'',
    g:Number.isInteger(o.g)&&o.g>=0&&o.g<=7?o.g:0,gn:typeof o.gn==='string'?o.gn.slice(0,40):'',d:Number.isFinite(+o.d)?Math.round(+o.d):0,up:o.up===1,npc:o.npc===1,v:o.v===1,pf:o.pf===1,oc:o.oc===1,cg:Number.isInteger(o.cg)&&o.cg>0&&o.cg<8?o.cg:0,
    /* its Card Studio design: piece names only, each checked against the studio's own list when it is drawn (ppCd) */
    cd:o.cd&&typeof o.cd==='object'&&!Array.isArray(o.cd)?Object.fromEntries(['b','t','e','f','s','x','w'].filter(k=>typeof o.cd[k]==='string').map(k=>[k,o.cd[k].slice(0,20)])):null};
}
/* a result line's own fields, or null for anything else */
function ppChatLineIn(v){
  if(!v||v.sys!=='pp'||v.tm!==true||v.a!=='parpari')return null;
  const A=ppChatSideIn(v.A),B=ppChatSideIn(v.B);if(!A||!B)return null;
  /* the cards in play: {c: card, w: who took it}, as the server writes them (an older pair [card, w] is read too) */
  const c=(Array.isArray(v.c)?v.c:[]).map(x=>Array.isArray(x)?[x[0],x[1]]:x&&typeof x==='object'?[x.c,x.w]:[]).filter(x=>typeof x[0]==='string'&&/^[a-z]+[+=-]$/.test(x[0])).slice(0,20).map(x=>[x[0],x[1]==='a'||x[1]==='b'?x[1]:'']);
  const sc=Array.isArray(v.sc)?v.sc.slice(0,2).map(n=>Math.max(0,Math.floor(+n||0))):[0,0];
  /* the match's theme (docs/par-pari.md › Themes): a name of letters only, drawn only if the rules know it */
  return {m:typeof v.m==='string'?v.m.slice(0,40):'',w:Number.isInteger(v.w)?v.w:0,th:typeof v.th==='string'&&/^[a-z]{2,16}$/.test(v.th)?v.th:'',A,B,c,sc:[sc[0]||0,sc[1]||0],win:v.win==='a'||v.win==='b'?v.win:'',...(v.ch===1?{ch:1}:{}),...(v.rvg===1?{rv:1}:{})};
}
/* the Par Pari chat's lines: a result is kept as sys 'pp', with its own fields (pp); its flags are asked for at once */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);
  try{if(w==='pp'&&o){const P=ppChatLineIn(d.data()||{});if(P){o.sys='pp';o.pp=P;for(const S of [P.A,P.B])if(S.fk)rgcFl({fk:S.fk});}}}catch(e){}
  return o;})(rgcLineOf);
/* Par Pari's shout-outs (docs/par-pari.md › Shout-outs; functions/parpari.js ppShouts and ppBoardTick), told in the Par
   Pari chat: a promotion to Vellum or above, a season's champions and the Regional Cup's winner: {a 'parpari', nm 'Par
   Pari', x: the words, sys 'pps', tm, k: up, champ or cup}. Drawn as a system line of Par Pari's, with a link to the
   page. */
const PP_SHOUT_K={up:'Promotion',champ:'Champions',cup:'Regional Cup'};
/* nothing of Par Pari's is told in a region's chat any more (the owner, 24 December 2026; upsets nowhere since the 23rd).
   The lines written there before then stay with the server for up to 30 days, so a region's chat leaves them out as it
   hears them: not drawn, not counted */
rgcHear=(f=>function(reg,qs,wide){return f.call(this,reg,{docs:qs.docs.filter(d=>{const v=d.data()||{};return !(v.sys==='pps'&&v.a==='parpari');})},wide);})(rgcHear);
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);
  try{const v=w==='pp'&&o&&!o.sys?d.data()||{}:null;if(v&&v.sys==='pps'&&v.tm===true&&v.a==='parpari'&&PP_SHOUT_K[v.k]){o.sys='pps';o.ppk=v.k;}}catch(e){}
  return o;})(rgcLineOf);
/* an answer to a result or a shout-out names Par Pari, never the Edictum team */
rgcName=(f=>function(m){return m&&(m.sys==='pp'||m.sys==='pps')?'Par Pari':f.apply(this,arguments);})(rgcName);
/* the wooden sword beside a nation that reached Porphyry in the preseason (pf), the Par Pari page's own (SWORD_D) */
const PP_CHAT_SWORD='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.1,3.2C14.9,3.5 16.6,5 17,6.6L10.3,15.5L6.9,12.9ZM5.1,11.9L12.3,17.3L11.1,18.9L3.9,13.5ZM6.8,16.1L9.2,17.9L6.4,21.6A1.7,1.7 0 0 1 4,19.8Z"/></svg>';
/* the olive wreath beside a nation that reached Porphyry in Season II (oc) is PRO_OLIVE (2026-12-27-par-pari-olympia.js) */
const PP_CHAT_LAUREL='<svg class="ppc-laurel" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M12 21c-4.5-1.5-7.5-5.5-7.5-11M12 21c4.5-1.5 7.5-5.5 7.5-11"/><path fill="currentColor" d="M5 7.5c1.6.2 2.6 1.3 2.6 2.9C6 10.2 5 9.1 5 7.5zM4.5 12c1.6.1 2.7 1.1 2.8 2.7-1.6-.1-2.7-1.1-2.8-2.7zM6.4 16.2c1.6-.2 2.8.6 3.2 2.1-1.6.2-2.8-.6-3.2-2.1zM19 7.5c-1.6.2-2.6 1.3-2.6 2.9 1.6-.2 2.6-1.3 2.6-2.9zM19.5 12c-1.6.1-2.7 1.1-2.8 2.7 1.6-.1 2.7-1.1 2.8-2.7zM17.6 16.2c-1.6-.2-2.8.6-3.2 2.1 1.6.2 2.8-.6 3.2-2.1z"/></svg>';
/* the tab's mark: a star on porphyry, as the Seals' own. Since 21 Dec 2026 (the owner: no bell on the tab unless
   someone is mentioned) it shows only while a line that mentions the player's nation or answers it waits unread there
   (rgwNamedUnread, which also counts nothing while Par Pari's notices are muted or off), and not while it is read */
const PP_CHAT_STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.5l-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8z" fill="currentColor"/></svg>';
function ppChatMentioned(){try{return rgcTab()!=='pp'&&rgwNamedUnread(RGPP)>0;}catch(e){return false;}}
rgcTabLabel=(f=>function(k,l){if(k==='pp')return `${ppChatMentioned()?`<span class="rgc-amk ppc-tabk" title="Someone mentioned you" aria-hidden="true">${PP_CHAT_STAR}</span>`:''}${l}`;return f.apply(this,arguments);})(rgcTabLabel);
/* Seals gained or lost, with a true minus */
const ppChatSeals=d=>d>0?`+${d}`:d<0?`−${-d}`:'±0';
/* one side of a result: its flag, its name (its page, read-only from another region), its region, its group and Seals */
function ppChatSide(S,k,win){
  const fl=S.fk?rgcFl({fk:S.fk}):'',flag=fl?rgwFlag(fl,S.nm):'',R=REG_BY_ID[S.rg];
  /* its page, as a chat line's name opens it: here, or read-only in its own region */
  let can=false,here=false;try{here=!S.rg||S.rg===REG.id;can=!S.npc&&(here||natCan(S.rg));}catch(e){}
  const nm=can?`<button type="button" class="linkish ppc-nm" data-act="visit" data-id="${esc(S.u)}"${here?'':` data-reg="${esc(S.rg)}"`} title="${esc(here?'Open its page':'Open its page in '+(R?R.name:S.rg)+', read-only')}" data-no-tr="">${esc(S.nm)}</button>`:`<b class="ppc-nm" data-no-tr="">${esc(S.nm)}</b>`;
  /* its card back, as its Card Studio design draws it (once the rules are here) */
  let back='';try{const P=ppChatCore();if(P&&P.ppBackSvg){const c=P.ppCd(S.cd,P.PP_CD_ALL||7);back=`<span class="prp-mini ppc-mini prp-fx-${c.x}" title="${esc(S.nm)}’s cards">${P.ppBackSvg(c,S.nm)}<span class="prp-sheen"></span></span>`;}}catch(e){back='';}
  return `<div class="ppc-side ppc-side-${k}${win===k?' win':win?' lost':''}"><span class="mflag sm${flag?'':' rgc-nofl'}">${flag}</span>${back}`
    +`<span class="ppc-who">${nm}${S.v?`<span class="prc-vic" role="img" aria-label="Victor of the First Games" title="Victor of the First Games">${S.cg&2&&pclMark('laurel')||PP_CHAT_LAUREL}</span>`:''}${S.pf?`<span class="pru-sw" role="img" aria-label="First through the Gate" title="First through the Gate: Porphyry in the preseason">${S.cg&1&&pclMark('sword')||PP_CHAT_SWORD}</span>`:''}${S.oc?`<span class="pro-ol" role="img" aria-label="Olive wreath" title="The olive wreath: Porphyry in Season II">${S.cg&4&&pclMark('olive')||PRO_OLIVE}</span>`:''}${R?`<span class="ppc-rg" data-no-tr="">${esc(R.name)}</span>`:S.npc?'<span class="ppc-rg">A computer nation</span>':''}`
    +`<span class="ppc-gd"><span class="ppc-gn">${esc(S.gn)}</span> · <span class="ppc-d${S.d>0?' up':S.d<0?' down':''}">${ppChatSeals(S.d)}</span> <span class="ppc-sl">Seals</span></span></span></div>`;
}
/* the cards in play, each coloured by the edge of its kind (gold, red, purple, blue for a Middle card) and marked toward the side that took it */
function ppChatChips(P,L){
  if(!P||!L.c.length)return '';
  return `<ul class="ppc-chips" aria-label="The cards in play">${L.c.map(([id,w])=>{const c=P.ppCard(id);if(!c)return '';
    const who=w==='a'?L.A.nm:w==='b'?L.B.nm:'';
    const t=L.th&&P.ppThemeCard?P.ppThemeCard(L.th,id):c.t;
    return `<li class="ppc-chip ppc-k-${c.kind} ppc-w-${w||'0'}" title="${esc(t===c.t?c.n:c.t+' · '+c.n)}">${w==='a'?'<span class="ppc-ar" aria-hidden="true">◂</span>':''}<span class="ppc-ct">${esc(t)}</span>${w==='b'?'<span class="ppc-ar" aria-hidden="true">▸</span>':''}<span class="u-sr">: ${who?esc(who):'level'}</span></li>`;}).join('')}</ul>`;
}
function ppChatLine(m,me,mod){
  const L=m.pp,P=ppChatCore(),i=esc(m.id),when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`,open=RGC.menu===m.id,myRx=m.rv&&m.rv[me]||'';
  const mine=!!me&&(L.A.u===me||L.B.u===me);
  const items=(!OBS?`<div class="rgc-rxp" role="group" aria-label="React">${RGC_RX.map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`:'')
    +(!OBS&&!rgcWrite()?`<button type="button" role="menuitem" data-rgc="reply" data-id="${i}">Answer</button>`:'')
    +(mod?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">Remove the line</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${open}" aria-haspopup="menu" aria-label="Options for this Par Pari result"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${open?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  const ups=[L.A,L.B].filter(S=>S.up);
  const up=ups.length?`<p class="ppc-up">${PP_CHAT_LAUREL}${ups.map(S=>`<span><b data-no-tr="">${esc(S.nm)}</b> moves up to <b data-no-tr="">${esc(S.gn)}</b></span>`).join(' ')}</p>`:'';
  const score=`<span class="ppc-sc" aria-hidden="true"><b>${L.sc[0]}</b><span>–</span><b>${L.sc[1]}</b></span>`;
  const T=L.th&&P&&P.PP_THEME?P.PP_THEME[L.th]:null,thm=T?` · <span class="ppc-th" style="--prt-a:${T.tone[0]};--prt-b:${T.tone[1]}">${esc(T.n)}</span>`:'';
  return `<li class="rgc-l rgc-sys ppc-res${mine?' me':''}${L.win?'':' ppc-draw'}${RGC.goto===m.id?' flash':''}" data-id="${i}"><p class="rgc-sh"><span>Par Pari · <span>${L.rv?(L.win?'A revenge':'A revenge, drawn'):L.ch?(L.win?'A challenge':'A challenge, drawn'):L.win?'Ranked match':'A draw'}</span>${thm}</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw ppc-sw"><div class="ppc-body"><p class="${P?'u-sr':'ppc-x'}" data-no-tr="">${esc(m.x)}</p><div class="ppc-vs">${ppChatSide(L.A,'a',L.win)}${score}${ppChatSide(L.B,'b',L.win)}</div>${ppChatChips(P,L)}${up}`
    +`<p class="ppc-ft"><a href="#parpari" data-act="go" data-v="parpari">Open Par Pari</a></p></div>${menu}</div>`
    +`${rgcRxs(m,me)}${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,'Par Pari',false):''}</li>`;
}
function ppShoutLine(m,me,mod){
  const i=esc(m.id),when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`,open=RGC.menu===m.id,myRx=m.rv&&m.rv[me]||'';
  const items=(!OBS?`<div class="rgc-rxp" role="group" aria-label="React">${RGC_RX.map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`:'')
    +(!OBS&&!rgcWrite()?`<button type="button" role="menuitem" data-rgc="reply" data-id="${i}">Answer</button>`:'')
    +(mod?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">Remove the line</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${open}" aria-haspopup="menu" aria-label="Options for this Par Pari message"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${open?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  return `<li class="rgc-l rgc-sys rgc-cast ppc-shout ppc-shout-${esc(m.ppk)}${RGC.goto===m.id?' flash':''}" data-id="${i}"><p class="rgc-sh"><span>Par Pari · <span>${esc(PP_SHOUT_K[m.ppk]||'Par Pari')}</span></span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm rgc-gearfl ppc-shout-ic" aria-hidden="true">${m.ppk==='up'||m.ppk==='champ'?PP_CHAT_LAUREL:PP_CHAT_STAR}</span><p class="rgc-x rgc-sx">${rgcText(m.x,null)} <a href="#parpari" data-act="go" data-v="parpari">Open Par Pari</a></p>${menu}</div>`
    +`${rgcRxs(m,me)}${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,'Par Pari',false):''}</li>`;
}
rgcLine=(f=>function(m,run,by,me,mod){if(m&&m.sys==='pp'&&m.pp)return ppChatLine(m,me,mod);if(m&&m.sys==='pps'&&m.ppk)return ppShoutLine(m,me,mod);return f.apply(this,arguments);})(rgcLine);
/* the talk the Par Pari chat starts with when it is quiet */
rgcStarters=(f=>function(tab){if(tab!=='pp')return f.apply(this,arguments);let fr=false,es=false;try{fr=clFr();es=!fr&&uiLang()==='es';}catch(e){}
  return fr?['👋 Bonne chance à tous cette semaine !','Qui est encore en Papier ?','Quelles deux cartes avez-vous choisies ?']
    :es?['👋 ¡Suerte a todos esta semana!','¿Quién sigue en Papel?','¿Qué dos cartas eligieron esta semana?']
    :['👋 Good luck this week, everyone!','Who else is still in Paper?','Which two cards did you pick this week?'];})(rgcStarters);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PPCHAT=()=>({PP_CHAT,ppChatLineIn,ppChatLine,ppChatSide,ppChatChips,ppChatCore,ppShoutLine,PP_SHOUT_K});}catch(e){}
