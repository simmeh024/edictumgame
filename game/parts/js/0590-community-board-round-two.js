/* ───────── Community Board, round two (2026-11-18: the owner picked ideas 3, 5, 8, 9, 10 and 14) ─────────
   Search every board; a button to the first unread reply; a post may show the author's flag ([my flag]) or coat of arms
   ([my arms], its copy kept with the post, am), a trade offer ([offer: 10 iron for 8 food], a day, as the Trade page
   counts) or a picture (functions/board.js: cbPic/<post> its small copy, cbPicD/<post> the picture); and achievements for
   all of these. */
let CB_EMB_RE=null;
/* "a day", "per day" or "/day" may follow an amount, and the closing bracket may be left off (28 Nov 2026: a player's
   "[offer: 300 food for 30 oil" showed as plain words) */
const CB_DAY=String.raw`(?:\s*(?:(?:a|per)\s+day|\/\s*day))?`;
const cbEmbRe=()=>CB_EMB_RE||(CB_EMB_RE=new RegExp(String.raw`^\[\s*(?:(my flag)|(my arms)|(offer|want)\s*:\s*(\d+(?:\.\d+)?)\s+(${RES.join('|')})${CB_DAY}(?:\s+for\s+(\d+(?:\.\d+)?)\s+(${RES.join('|')})${CB_DAY})?)\s*\]?$`,'i'));
const CB_SR_TTL=5*60e3,CB_SR_N=60,CB_SR_SHOW=50;
/* a line that is only an embed: what it shows */
function cbEmbedOf(l){
  const m=cbEmbRe().exec(String(l||'').trim());if(!m)return null;
  if(m[1])return {k:'flag'};if(m[2])return {k:'arms'};
  /* a deal carries at most 100 of a resource a day: larger amounts are scaled down together, so the terms keep their ratio */
  const ra=Number(m[4])||0,rb=m[6]?Number(m[6])||0:0,top=Math.max(ra,rb),k=top>100?100/top:1,amt=v=>Math.round(clamp(v*k,.5,100)*2)/2;
  return {k:m[3].toLowerCase(),a:amt(ra),r:m[5].toLowerCase(),fa:m[6]?amt(rb):0,fr:m[7]?m[7].toLowerCase():'',...(k<1?{big:[ra,rb]}:{})};
}
function cbArmsOf(p){if(!p||typeof p.am!=='string'||!p.am)return null;try{const a=JSON.parse(p.am);return a&&typeof a==='object'&&!Array.isArray(a)?a:null;}catch(e){return null;}}
function cbFlagOf(p){if(!p||!p.fl)return null;try{const f=JSON.parse(p.fl);return f&&typeof f==='object'?f:null;}catch(e){return null;}}
function cbEmbedHTML(E,p){
  const who=esc(p&&p.nm||'');
  if(E.k==='flag'){const f=cbFlagOf(p);return f?`<figure class="cb-emb cb-emb-flag"><div class="cb-emb-art">${flagSVG(f,'Flag of '+(p.nm||''))}</div><figcaption>The flag of ${who}</figcaption></figure>`:'<p class="hint">[my flag]</p>';}
  if(E.k==='arms'){const a=cbArmsOf(p);let svg='';try{svg=a&&typeof czArmsSVG==='function'?czArmsSVG(a,{full:1}):'';}catch(e){svg='';}
    return svg?`<figure class="cb-emb cb-emb-arms"><div class="cb-emb-art">${svg}</div><figcaption>The arms of ${who}</figcaption></figure>`:'<p class="hint">[my arms]</p>';}
  const R=r=>`${resIco(r)}${esc(RES_INFO[r][0])}`,give=`${fmtAmt(E.a)} ${R(E.r)}`,back=E.fr?`${fmtAmt(E.fa)} ${R(E.fr)}`:'';
  const t=E.k==='offer'?`Offers ${give} a day${back?` for ${back}`:''}`:`Wants ${give} a day${back?`, paying ${back}`:''}`;
  /* the deal from the reader's side: what they would send and receive */
  const send=E.k==='offer'?(E.fr||''):E.r,sa=E.k==='offer'?E.fa:E.a,get=E.k==='offer'?E.r:(E.fr||''),ga=E.k==='offer'?E.a:E.fa;
  const x=p&&p.a&&p.a!==S.uid&&S.nation?allNations().find(o=>o.id===p.a&&!o.npc&&!o.me):null;
  const btn=!p||!p.a?'':p.a===S.uid?'<span class="hint">Your offer</span>':x?`<button type="button" class="btn small" data-act="cb-deal" data-w="${esc(p.a)}" data-gr="${send}" data-ga="${sa||10}" data-rr="${get}" data-ra="${ga||10}">Propose this deal</button>`:'<span class="hint">Trade is between nations of one region.</span>';
  return `<div class="cb-emb cb-offer"><p class="cb-offer-k">${E.k==='offer'?'Trade offer':'Wanted'}</p><p class="cb-offer-t">${t}</p><p class="cb-offer-b">${btn}</p></div>`;
}
/* the reader's own look, for the preview before posting */
function cbMePost(){const n=S.nation;if(!n)return null;let am='';try{const a=cuArmsOf(n);am=a?JSON.stringify(a):'';}catch(e){}return {a:S.uid,nm:n.name,fl:JSON.stringify(n.flag||{}),am};}
/* what to send with a post: the arms, when the words show them */
function cbArmsArg(x){if(!/\[my arms\]/i.test(x)||!S.nation)return {};try{const a=cuArmsOf(S.nation);const j=a?JSON.stringify(a):'';return j&&j.length<=4000?{am:a}:{};}catch(e){return {};}}
/* the achievements a post earns as it goes */
function cbPostAch(x,reg,pic){
  const E=String(x||'').split('\n').map(cbEmbedOf).filter(Boolean);
  if(E.some(e=>e.k==='flag'))achPend('cbfl');if(E.some(e=>e.k==='arms'))achPend('cbar');if(E.some(e=>e.k==='offer'||e.k==='want'))achPend('cbof');
  if(pic)achPend('cbpic');if(REG&&reg&&reg!==REG.id&&reg!==CB_CH.id&&reg!==CB_GEN.id)achPend('cbfar');
}

/* ───────── trading from the Community Board (asked 2026-11-23; built again 28 Nov 2026) ─────────
   A priced offer posted on the author's own region's board ([offer: 10 iron for 8 food], [want: …]) opens it to every
   nation of the region: an open offer, a proposal made to no one (w TR_OPEN, o 1) in the author's record. Any nation of
   the region signs it from the post or the Trade page with the acceptance every deal has ({id, w: author, a: 1, …}); the
   earliest signature takes it, and the deal runs at once for both. The author's game writes the taker in at its next
   commit (trOpenLock), after which it is an ordinary deal. A taker who ends the deal before that (its dealNo holds the
   id) closes the offer. Signatures that came too late are dropped by liveDeals at their next commit. Deals live in the
   nations' records, as before: nothing new on the server. */
const CB_OPEN_MAX=3;
/* the taker of an open offer: the earliest matching acceptance among the region's records; 'closed' once one ended it */
function trOpenTaker(author,x,docs){
  let best=null;const now=Date.now();
  for(const [id,d] of docs){if(id===author||!d)continue;
    if((d.dealNo||[]).includes(x.id))return 'closed';
    if(typeof sxEmb==='function'&&(sxEmb(author,id)||sxEmb(id,author)))continue;
    for(const y of d.deals||[])if(y&&y.id===x.id&&y.a&&y.w===author&&mirrored(x,y)&&!(y.e&&y.e<=now)&&(!best||y.t<best.y.t||(y.t===best.y.t&&id<best.id)))best={id,y};}
  return best;
}
/* the author's game writes the taker in (before tallyScan, so 'deal:<taker>' counts), or drops an offer a taker closed */
function trOpenLock(n){
  if(!n||!Array.isArray(n.deals)||!n.deals.some(x=>x&&x.w===TR_OPEN))return;
  const me=myId(),now=Date.now(),docs=tradeDocs().map(([id,d])=>id===me?[id,n]:[id,d]);
  n.deals=n.deals.filter(x=>{if(!x||x.w!==TR_OPEN)return true;const tk=trOpenTaker(me,x,docs);if(tk==='closed')return false;
    if(tk){x.w=tk.id;if(Array.isArray(n.log)){n.log.unshift({t:now,k:'trade',a:tk.id,b:nameOf(tk.id),d:[x.g,x.r]});n.log=n.log.slice(0,60);}
      setTimeout(()=>toast(`${nameOf(tk.id)} signed your open offer from the Community Board. The deal is running.`),0);}
    return true;});
}
commit=(f=>function(n){try{trOpenLock(n);}catch(e){}return f.apply(this,arguments);})(commit);
const trTermsEq=(a,b)=>!!a&&!!b&&a[0]===b[0]&&Math.abs(a[1]-b[1])<1e-9;
/* the author's side of a priced offer line: what they send (g) and receive (r) */
function cbOfferTerms(E){if(!E||(E.k!=='offer'&&E.k!=='want')||!E.fr||!(E.fa>0)||E.fr===E.r)return null;return E.k==='offer'?{g:[E.r,E.a],r:[E.fr,E.fa]}:{g:[E.fr,E.fa],r:[E.r,E.a]};}
/* open offers: one for each set of terms (CB_OPEN_MAX at most), while the nation has deal slots free */
function trOpenNew(list){
  if(!S.nation||S.mode!=='world'||OBS||PV||!list.length)return 0;
  const E=economy(),me=myId(),n=clone(S.nation),now=Date.now();let free=maxDeals()-dealSlots(),made=0,full=false;
  n.deals=liveDeals(n);
  for(const T of list.slice(0,CB_OPEN_MAX)){
    if(E.pending.some(p=>p.open&&p.from===me&&trTermsEq(p.g,T.g)&&trTermsEq(p.r,T.r))||n.deals.some(x=>x.w===TR_OPEN&&trTermsEq(x.g,T.g)&&trTermsEq(x.r,T.r)))continue;
    if(free<=0){full=true;break;}
    n.deals.push({id:Math.random().toString(36).slice(2,10),w:TR_OPEN,o:1,g:T.g.slice(),r:T.r.slice(),t:now+made});free--;made++;}
  if(made)commit(n);
  if(full)setTimeout(()=>toast(`You already have ${maxDeals()} deals and offers, so ${made?'not every offer in it is':'the offer in it is not'} open to sign. End one on the Trade page, then open it from the post.`),0);
  return made;
}
/* a post on the nation's own region's board opens its priced offers */
function cbOpenAfterPost(x,reg){
  if(!REG||reg!==REG.id)return;
  const list=String(x||'').split('\n').map(cbEmbedOf).map(cbOfferTerms).filter(Boolean),made=trOpenNew(list);
  if(made)setTimeout(()=>toast(`${made===1?'Your offer is':'Your offers are'} open to every nation of ${REG.name}: the first to sign gets the deal. Withdraw it on the post or the Trade page.`),0);
}
cbPostAch=(f=>function(x,reg){const r=f.apply(this,arguments);try{cbOpenAfterPost(x,reg);}catch(e){}return r;})(cbPostAch);
/* sign an open offer: the deal runs from now, unless someone signed first */
function trSignOpen(id){
  if(!S.nation||S.mode!=='world'||OBS||PV)return;
  const E=economy(),me=myId(),p=E.pending.find(q=>q.id===id&&q.open),fail=m=>{S.tradeMsg=m;toast(m);render();};
  if(!p){const a=E.active.find(d=>d.id===id&&d.open);return fail(a?(a.b===me?'You have already signed this deal.':`${nameOf(a.b)} signed this offer first.`):'This offer is no longer open.');}
  if(p.from===me)return fail('This is your own offer.');
  if(E.T.byId[me]===undefined)return fail('Settle your nation on the map first: a deal trades what your land yields.');
  if(E.T.byId[p.from]===undefined)return fail(`${nameOf(p.from)} has no land to trade from.`);
  if(warWith(p.from).war)return fail(`You are at war with ${nameOf(p.from)}, so trade is impossible.`);
  {const sx=typeof sxDealWhy==='function'?sxDealWhy(me,p.from,p.r,p.g):'';if(sx)return fail(sx);}
  if(dealSlots()>=maxDeals())return fail(`You already have ${maxDeals()} deals and offers. End one first.`);
  const n=clone(S.nation),now=Date.now(),acc={id,w:p.from,g:p.r,r:p.g,t:now,a:1,s:p.t};if(p.e)acc.e=p.e;
  n.deals=liveDeals(n).filter(x=>x.id!==id).concat(acc);
  n.log.unshift({t:now,k:'trade',a:p.from,b:nameOf(p.from),d:[p.r,p.g]});n.log=n.log.slice(0,60);
  commit(n);S.tradeMsg=`Deal signed with ${nameOf(p.from)}. It runs from today.`;render();toast('Trade deal signed with '+nameOf(p.from)+'.');
}
/* the region's open offers on the Trade page, each to sign */
function trOpenList(E,now){
  const me=myId(),L=E.pending.filter(p=>p.open&&p.from!==me&&E.T.byId[p.from]!==undefined).sort((a,b)=>b.t-a.t);if(!L.length)return '';
  return `<h3 class="lbl-h tr-open-h" style="margin-top:20px">Open offers in ${esc(REG.name)}</h3><p class="hint">Posted on the Community Board. The first nation to sign one gets the deal.</p><ul class="deals">${L.map(p=>dealRow(p.from,p.r,p.g,'<span class="pill">Open</span>'+trWait(p,now),`<button class="btn small" data-act="tr-sign" data-id="${esc(p.id)}">Sign the deal</button>`,p.e)).join('')}</ul>`;
}
/* a priced offer's card, from whoever reads it: open to sign, signed, taken, or to propose */
function cbOfferActs(E,p){
  const T=cbOfferTerms(E);if(!T||!p||!p.a||!S.nation||S.mode!=='world')return '';
  const Ec=economy(),me=myId(),author=p.a;if(author!==S.uid&&Ec.T.byId[author]===undefined)return '';
  const pend=Ec.pending.filter(q=>q.open&&q.from===author&&trTermsEq(q.g,T.g)&&trTermsEq(q.r,T.r)).sort((a,b)=>b.t-a.t)[0];
  const act=Ec.active.filter(d=>d.open&&d.a===author&&trTermsEq(d.ag,T.g)&&trTermsEq(d.bg,T.r)).sort((a,b)=>b.t-a.t)[0];
  const open=!!pend&&(!act||pend.t>=act.t);
  if(author===S.uid){
    if(open)return `<span class="pill">Open</span> to every nation of ${esc(REG.name)}; the first to sign gets it. <button type="button" class="linkish small" data-act="tr-cancel" data-id="${esc(pend.id)}">Withdraw</button>`;
    if(act)return `<span class="pill up">Running</span> with ${esc(nameOf(act.b))}. <button type="button" class="linkish small" data-act="tr-cancel" data-id="${esc(act.id)}">End deal</button>`;
    return `<span class="hint">Not open to sign now.</span> <button type="button" class="linkish small" data-act="cb-open" data-g="${T.g[0]}" data-ga="${T.g[1]}" data-r="${T.r[0]}" data-ra="${T.r[1]}">Open it again</button>`;
  }
  const other=`<button type="button" class="linkish small" data-act="cb-deal" data-w="${esc(author)}" data-gr="${T.r[0]}" data-ga="${T.r[1]}" data-rr="${T.g[0]}" data-ra="${T.g[1]}">${open?'Other terms…':'Propose this deal'}</button>`;
  if(open)return `<button type="button" class="btn small" data-act="tr-sign" data-id="${esc(pend.id)}">Sign the deal</button> ${other} <span class="hint">Open: the first nation to sign gets it.</span>`;
  if(act&&act.b===me)return `<span class="pill up">Signed</span> The deal runs between you and ${esc(nameOf(author))}. <button type="button" class="linkish small" data-act="go" data-v="trade" data-t="deals">Open Trade</button>`;
  if(act)return `<span class="hint">Taken by ${esc(nameOf(act.b))}.</span> ${other}`;
  return '';
}
const cbOfferLive=()=>!!document.querySelector('.cb-offer[data-live]');
cbEmbedHTML=(f=>function(E,p){
  let html=f.apply(this,arguments);if(!E||(E.k!=='offer'&&E.k!=='want'))return html;
  try{
    if(E.big)html=html.replace('</p><p class="cb-offer-b">',`</p><p class="hint cb-offer-big">Posted as ${fmtAmt(E.big[0])}${E.fr?' for '+fmtAmt(E.big[1]):''}: a deal carries at most 100 of a resource a day, so the amounts are scaled down together.</p><p class="cb-offer-b">`);
    const acts=cbOfferActs(E,p);
    if(acts)html=html.replace('<div class="cb-emb cb-offer">','<div class="cb-emb cb-offer" data-live="1">').replace(/<p class="cb-offer-b">[\s\S]*<\/p><\/div>$/,`<p class="cb-offer-b">${acts}</p></div>`);
  }catch(e){}
  return html;
})(cbEmbedHTML);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='tr-sign'){trSignOpen(el.dataset.id);return;}
  if(a==='cb-open'){const R=k=>RES.includes(k)?k:'',g=[R(el.dataset.g),+el.dataset.ga],r=[R(el.dataset.r),+el.dataset.ra];
    if(g[0]&&r[0]&&g[1]>0&&r[1]>0&&trOpenNew([{g,r}]))toast(`Open again to every nation of ${REG.name}.`);render();return;}
});

/* ── the toolbar's extras: the flag, the arms, a trade offer and a picture ── */
function cbToolsPlus(id){
  const pv=!!CB.pv[id],b=(v,l,h)=>`<button type="button" class="cb-tl" data-act="cb-ins" data-v="${v}" data-for="${id}" title="${esc(l)}"${pv?' disabled':''}>${h}</button>`;
  const pic=id!=='cb-e-x'&&S.mode==='world'&&!OBS?`<button type="button" class="cb-tl" data-act="cb-pic" data-for="${id}" title="Add a picture (PNG, JPEG, WebP or GIF; or paste one)"${pv?' disabled':''}>${RGC_PIC_SVG} Picture</button><input type="file" id="${id}-file" class="rgc-file" data-cb-file="${id}" accept="${RGC_PIC_ACCEPT}" tabindex="-1" aria-hidden="true" hidden>`:'';
  return `<div class="cb-tools cb-tools2" role="toolbar" aria-label="Add to the post">${b('flag','Show your flag','⚑ My flag')}${b('arms','Show your coat of arms','⛨ My arms')}${b('offer','A trade offer: change the amounts and goods','⇄ Trade offer')}${pic}</div>${id==='cb-e-x'?'':`<div class="cb-picbar" id="${id}-picbar"${CB.pic&&(CB.pic[id]||CB.picErr&&CB.picErr[id])?'':' hidden'}>${cbPicBar(id)}</div>`}`;
}
function cbIns(id,v){
  const t=document.getElementById(id);if(!t||t.hidden)return;
  const s=v==='flag'?'[my flag]':v==='arms'?'[my arms]':'[offer: 10 iron for 8 food]';
  const a=t.selectionStart,val=t.value,st=val.lastIndexOf('\n',a-1)+1,pre=val.slice(0,a).length&&a>st?'\n':'',post=val.slice(a).startsWith('\n')||a>=val.length?'':'\n';
  const nv=val.slice(0,a)+pre+s+post+val.slice(a);if(nv.length>CB_TEXT){toast('That would make the post too long.');return;}
  t.value=nv;const s0=a+pre.length;try{t.focus();if(v==='offer')t.setSelectionRange(s0+8,s0+s.length-1);else t.setSelectionRange(s0+s.length,s0+s.length);}catch(e){}
  t.dispatchEvent(new Event('input',{bubbles:true}));
  if(v==='offer')toast('A trade offer: amounts a day, any of food, timber, iron, oil and goods. Use “want:” for what you are after.');
}

/* ── pictures ── */
function cbPicBar(id){
  const P=CB.pic&&CB.pic[id],err=CB.picErr&&CB.picErr[id],no=`<button type="button" class="rgc-hb" data-act="cb-pic-no" data-for="${id}" aria-label="Remove the picture" title="Remove the picture">${RGC_X_SVG}</button>`;
  if(P&&P.busy)return '<span class="rgc-pbt" role="status">Preparing the picture…</span>';
  if(P){const [w,h]=rgcPicFit(P.w,P.h,64,48);return `<img class="rgc-pbi" src="${esc(P.th)}" width="${w}" height="${h}" alt=""><span class="rgc-pbt"><b>Picture added</b><span class="rgc-pbs">${P.fw} × ${P.fh}, ${P.kb} KB${P.gif?', a moving GIF':''}</span></span>${no}`;}
  if(err)return `<span class="rgc-pbt err" role="alert">${esc(err)}</span>${no}`;
  return '';
}
function cbPicPaint(id){const el=document.getElementById(id+'-picbar');if(!el)return;const h=cbPicBar(id);el.innerHTML=h;el.hidden=!h;}
async function cbPicTake(file,id){
  if(!file)return;CB.pic=CB.pic||{};CB.picErr=CB.picErr||{};
  const tk={busy:true};CB.pic[id]=tk;CB.picErr[id]='';cbPicPaint(id);
  let out=null,err='';try{out=await rgcPicMake(file);}catch(e){err=e&&e.rgc?e.message:'That picture could not be read. Try another one.';}
  if(CB.pic[id]!==tk)return;CB.pic[id]=out;CB.picErr[id]=err;cbPicPaint(id);
}
function cbPicArg(id){const P=CB.pic&&CB.pic[id];return P&&!P.busy?{pic:rgcPicOut(P)}:{};}
function cbPicDone(id){if(CB.pic)delete CB.pic[id];if(CB.picErr)delete CB.picErr[id];}
/* a post's picture: its small copy, fetched once the post is on the page */
function cbPicHTML(p){
  if(!p||!p.pc||p.hd)return '';
  CB.pics=CB.pics||new Map();let v=CB.pics.get(p.id);
  if(!v&&S.db){v={busy:true};CB.pics.set(p.id,v);S.db.doc('cbPic/'+p.id).get().then(s=>{const d=s.exists?s.data()||{}:null,im=d?rgcImOf({s:d.th,w:d.w,h:d.h,fw:d.fw,fh:d.fh,k:d.k}):null;CB.pics.set(p.id,im?{im}:{err:1});if(S.view==='community')quietRender();},()=>{CB.pics.set(p.id,{err:1});if(S.view==='community')quietRender();});}
  if(!v||v.busy){const [w,h]=rgcPicFit(p.pc.w,p.pc.h,240,200);return `<div class="cb-pic"><span class="rgc-pic cb-pic-wait" style="width:${w}px;height:${h}px" aria-label="Loading the picture"></span></div>`;}
  if(v.err)return '<p class="hint cb-pic">The picture could not be loaded.</p>';
  return `<div class="cb-pic">${rgcPicHTML(v.im,`data-act="cb-pic-open" data-id="${esc(p.id)}"`,p.nm)}</div>`;
}
async function cbPicOpen(id){
  const v=CB.pics&&CB.pics.get(id);if(!v||!v.im||!S.db)return;
  let d=document.getElementById('cb-lb');if(d){try{d.close();}catch(e){}d.remove();}
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  d.id='cb-lb';d.className='rgc-lb';d.setAttribute('aria-label','Picture');
  d.innerHTML=`<div class="rgc-lb-b"><button type="button" class="rgc-hb rgc-lb-x" data-act="cb-lb-x" aria-label="Close">${RGC_X_SVG}</button><img id="cb-lb-im" src="${esc(v.im.s)}" alt="" style="max-width:min(92vw,${v.im.fw}px);max-height:84vh;width:auto;height:auto"></div>`;
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-act="cb-lb-x"]'))d.close();});d.showModal();
  try{const s=await S.db.doc('cbPicD/'+id).get(),u=s.exists?(s.data()||{}).d:'';const im=document.getElementById('cb-lb-im');if(im&&typeof u==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(u))im.src=u;}catch(e){}
}

/* ── search: every board's latest topics, their titles, words, authors and kinds ── */
function cbSearchBox(){
  const q=CB.sq||'';
  return `<form class="cb-sf" id="cb-sf" role="search"><label class="u-sr" for="cb-sq">Search the boards</label><input class="input" id="cb-sq" type="search" value="${esc(q)}" placeholder="Search every board: words, a nation, a kind…" autocomplete="off"><button class="btn ghost" type="submit">Search</button>${q?'<button type="button" class="linkish small" data-act="cb-sq-no">Clear</button>':''}</form>${q?cbSearchOut():''}`;
}
function cbSearchBoards(){return regionsByAvail().filter(R=>!regDisabled(R.id)||(REG&&R.id===REG.id)).map(R=>R.id).concat(CB_GEN.id,cbChancery()?[CB_CH.id]:[]);}
function cbSearchLoad(){
  const now=Date.now();if(CB.sr&&(CB.sr.busy||now-CB.sr.at<CB_SR_TTL)||!S.db)return;
  const SR=CB.sr={busy:true,at:now,list:[],err:''};
  Promise.all(cbSearchBoards().map(reg=>S.db.collection('cb/'+reg+'/posts').orderBy('la','desc').limit(CB_SR_N).get().then(qs=>qs.docs.map(d=>({reg,p:cbPost(d.id,d.data())})).filter(x=>x.p&&!x.p.hd),()=>[])))
    .then(L=>{SR.list=L.flat();SR.busy=false;if(S.view==='community')quietRender();},()=>{SR.busy=false;SR.err='The boards could not be searched.';if(S.view==='community')quietRender();});
}
function cbSearchHits(q){
  const toks=String(q||'').toLowerCase().split(/\s+/).filter(Boolean).slice(0,8);if(!toks.length||!CB.sr)return [];
  return CB.sr.list.map(x=>{const p=x.p,hay=[p.ti,p.x,p.nm,CB_TAG[p.tg]||'',cbRegName(x.reg)].join(' ').toLowerCase(),ti=p.ti.toLowerCase();
    if(!toks.every(t=>hay.includes(t)))return null;return {...x,s:toks.filter(t=>ti.includes(t)).length*3+(p.la||0)/1e13};}).filter(Boolean).sort((a,b)=>b.s-a.s);
}
function cbSearchOut(){
  cbSearchLoad();const SR=CB.sr;
  if(!SR||SR.busy)return '<p class="hint cb-sr-h" role="status">Searching every board…</p>';
  if(SR.err)return `<p class="err">${esc(SR.err)}</p>`;
  const hits=cbSearchHits(CB.sq),n=hits.length;
  return `<section class="cb-sr" aria-labelledby="cb-sr-h"><h2 class="h3" id="cb-sr-h">${n?`${n} ${n===1?'topic':'topics'} found`:'Nothing found'}</h2><p class="hint">The latest ${CB_SR_N} topics of every board, by their title, opening post, author and kind.</p>
    ${n?`<ul class="cb-rows">${hits.slice(0,CB_SR_SHOW).map(x=>cbRow(x.reg,x.p).replace('<span class="cb-row-s">',`<span class="cb-row-s"><span class="cb-sr-reg">${esc(cbRegName(x.reg))}</span>`)).join('')}</ul>`:''}</section>`;
}

/* ── the first unread reply ── */
function cbJumpBar(T,list,nu){
  if(nu<0||!list)return '';
  const k=list.slice(nu).filter(x=>x.a!==S.uid).length;
  return `<p class="cb-jump"><button type="button" class="btn small" data-act="cb-jump">↓ ${k} new ${k===1?'reply':'replies'} since you last read</button></p>`;
}

/* ── hooks ── */
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='cb-sf'){e.preventDefault();const i=document.getElementById('cb-sq'),q=i?i.value.trim().slice(0,80):'';CB.sq=q;if(q)achPend('cbsr');render();}});
document.addEventListener('paste',e=>{const t=e.target,id=t&&t.id;if(id!=='cb-f-x'&&id!=='cb-r-x')return;const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();cbPicTake(f,id);}});
document.addEventListener('change',e=>{const t=e.target,id=t&&t.dataset&&t.dataset.cbFile;if(!id)return;const f=t.files&&t.files[0];t.value='';if(f)cbPicTake(f,id);});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='cb-ins'){cbIns(el.dataset.for,el.dataset.v);return;}
  if(a==='cb-pic'){const f=document.getElementById(el.dataset.for+'-file');if(f)f.click();return;}
  if(a==='cb-pic-no'){cbPicDone(el.dataset.for);cbPicPaint(el.dataset.for);return;}
  if(a==='cb-pic-open'){cbPicOpen(el.dataset.id);return;}
  if(a==='cb-sq-no'){CB.sq='';render();return;}
  if(a==='cb-jump'){const n=document.getElementById('cb-newl');if(n)try{n.scrollIntoView({block:'center',behavior:'smooth'});}catch(err){}return;}
  if(a==='cb-deal'){if(!S.nation)return;const R=k=>RES.includes(k)?k:RES[0];S.trade={...(S.trade||{}),w:el.dataset.w,gr:R(el.dataset.gr),ga:String(+el.dataset.ga||10),rr:R(el.dataset.rr),ra:String(+el.dataset.ra||10),touched:true};S.tradeMsg='';go('trade');return;}
});
/* ───────── Community boards in the admin portal ─────────
   Game content › Community boards: an admin opens a topic on any region's board, or the same topic on every board at
   once (civic op cbPost, functions/board.js). It is signed as the Edictum team (a name and a role kept in this
   browser, the staff badge, no nation needed, editable by any admin) or as the admin's own nation, and pinned or
   locked as they choose. Each board gets a topic of its own, so players answer on their own board. Below the form:
   the topics the team has signed, board by board (cb/<region>/posts where of == true), to open on the board, where
   the usual staff controls unpin, lock, edit or delete them. The same signature answers on the board (Reply as). */
const LS_CBA='edictum.cbSign';
const CBA={regs:null,ti:'',x:'',tg:'general',as:'team',pn:true,lk:false,busy:false,ask:false,err:'',done:null,list:null,lbusy:false,lerr:'',lseq:0,sign:null};
/* the team's signature as typed (CBA.sign) and as posted: a name, at worst 'Edictum team', and a role if any */
function cbaSign(){
  if(!CBA.sign){CBA.sign={nm:'',rl:''};try{const o=JSON.parse(localStorage.getItem(LS_CBA)||'null');if(o&&typeof o==='object')CBA.sign={nm:String(o.nm||'').slice(0,80),rl:String(o.rl||'').slice(0,60)};}catch(e){}}
  return {nm:CBA.sign.nm.trim()||'Edictum team',rl:CBA.sign.rl.trim()};
}
function cbaKeepSign(){try{localStorage.setItem(LS_CBA,JSON.stringify(CBA.sign));}catch(e){}}
function cbaNation(){return !!(S.nation&&S.nation.name);}
function cbaTeam(){return CBA.as!=='nation'||!cbaNation();}
/* how an admin replies on the board: as they chose, else as the team under a topic the team signed (or with no nation) */
function cbReplyAs(){
  if(!S.isOwner)return 'nation';if(CB.ras&&(CB.ras==='team'||cbaNation()))return CB.ras;if(!cbaNation())return 'team';
  const p=CB.topic&&CB.topic.p;return p&&p.of?'team':'nation';
}
cbCloseTopic=(f=>function(){CB.ras='';return f.apply(this,arguments);})(cbCloseTopic);
/* the boards chosen: every open region until the admin picks */
function cbaRegs(){if(!CBA.regs)CBA.regs=new Set([CB_GEN.id].concat(REGIONS.filter(R=>!regDisabled(R.id)).map(R=>R.id)));return CBA.regs;}
/* the boards an admin may post on: General discussion, then every region */
function cbaBoards(){return [CB_GEN].concat(regionsByAvail());}
function cbaGoLabel(n){return !n?'Choose a board':n===1?'Post on 1 board':n===REGIONS.length+1?`Post on all ${n} boards`:`Post on ${n} boards`;}
function cbaCheck(){
  if(!cbaRegs().size)return 'Choose at least one board.';
  if(CBA.ti.trim().length<3)return 'Give the topic a title of at least three characters.';
  if(!CBA.x.trim())return 'Write something first.';
  return '';
}
/* the topics signed by the team, newest first: one small query a board, asked when the page opens and again after a
   post. A fetch overtaken by a newer one (a post made while the first was still on its way) is dropped, or its older
   list would stand in for the newer one. */
async function cbaLoad(){
  if(!S.db)return;const n=++CBA.lseq;CBA.lbusy=true;CBA.lerr='';
  let list=null,err='';
  try{const per=await Promise.all([CB_GEN].concat(REGIONS).map(R=>S.db.collection('cb/'+R.id+'/posts').where('of','==',true).limit(40).get()
      .then(qs=>qs.docs.map(d=>{const p=cbPost(d.id,d.data());if(p)p.reg=R.id;return p;}).filter(Boolean))));
    list=per.flat().sort((a,b)=>b.t-a.t).slice(0,80);}
  catch(e){err='The team’s topics could not be fetched. Try again in a moment.';}
  if(n!==CBA.lseq)return;
  CBA.list=list;CBA.lerr=err;CBA.lbusy=false;if(S.view==='admin-board')render();
}
async function cbaSend(){
  if(CBA.busy)return;const regs=[...cbaRegs()].filter(r=>REG_BY_ID[r]||r===CB_GEN.id),team=cbaTeam();
  CBA.busy=true;CBA.err='';render();
  try{const r=await cbCall({op:'cbPost',regs,ti:CBA.ti.trim(),x:CBA.x.trim(),tg:CBA.tg,pn:CBA.pn,lk:CBA.lk,...(team?{as:'team',...cbaSign()}:{})}),ids=r&&r.ids||{};
    CBA.done=cbaBoards().filter(R=>ids[R.id]).map(R=>[R.id,ids[R.id]]);CBA.ti='';CBA.x='';CBA.ask=false;CBA.list=null;cbaLoad();
    toast(CBA.done.length===1?'The topic is posted.':`The topic is posted on ${CBA.done.length} boards.`);}
  catch(e){CBA.ask=false;CBA.err=e&&CB_SAY.includes(e.code)&&e.message?e.message:'The topic could not be posted'+(e&&e.message?': '+e.message:'.');}
  CBA.busy=false;render();
  const f=document.getElementById(CBA.err?'cba-go':'cba-ti');if(f)try{f.focus({preventScroll:!!CBA.err});}catch(e){}
}
function cbaView(){
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Community boards</h1>
    <p class="lede">Open a topic on any region’s Community Board or on General discussion, or the same topic on all of them at once. Each board gets a topic of its own, so players answer on their own board. Signed as the Edictum team it needs no nation, carries the staff badge, and any admin can edit it on the board.</p>
    <div class="row"><button type="button" class="btn ghost" data-act="go" data-v="community">Open the Community Board</button></div>`;
  if(!S.db)return admShell('admin-board',head+'<div class="info">The boards need a connection. This page works once the game is connected.</div>');
  cbListen();if(!CBA.list&&!CBA.lbusy&&!CBA.lerr)cbaLoad();
  const regs=cbaRegs(),all=cbaBoards(),n=regs.size,raw=(cbaSign(),CBA.sign),sg=cbaSign(),team=cbaTeam(),nat=cbaNation();
  const names=all.filter(R=>regs.has(R.id)).map(R=>R.name),who=team?sg.nm:fullName(S.nation);
  const boards=`<fieldset class="nwe-as cba-regs"><legend class="lbl">Boards</legend>
    <p class="cba-quick"><button type="button" class="linkish small" data-act="cba-pick" data-v="open">General and every open region</button><button type="button" class="linkish small" data-act="cba-pick" data-v="all">Every board</button><button type="button" class="linkish small" data-act="cba-pick" data-v="none">None</button></p>
    <div class="cba-grid">${all.map(R=>{const k=(CB.meta[R.id]||{}).n||0,md=R.id===CB_GEN.id?'enabled':regMode(R.id);
      return `<label class="cba-reg" for="cba-r-${R.id}"><input type="checkbox" id="cba-r-${R.id}" name="cba-reg" value="${R.id}"${regs.has(R.id)?' checked':''}><span class="cba-reg-n">${esc(R.name)}${md!=='enabled'?` <span class="chip">${md==='coming_soon'?'Coming soon':'Maintenance'}</span>`:''}</span><span class="hint cba-reg-c">${k} ${k===1?'topic':'topics'}</span></label>`;}).join('')}</div>
    ${all.some(R=>regDisabled(R.id))?'<p class="hint">Players do not see the board of a closed region while it is empty: a topic there shows it to them.</p>':''}</fieldset>`;
  const sign=`<fieldset class="nwe-as cba-as"><legend class="lbl">Post as</legend>
    <label class="nwe-opt" for="cba-as-team"><input type="radio" name="cba-as" id="cba-as-team" value="team"${team?' checked':''}><span><b id="cba-sig">${esc(sg.nm)}</b>${sg.rl?` (${esc(sg.rl)})`:''} ${STAFF_PILL}<span class="hint">the Edictum team, with no nation or region</span></span></label>
    ${team?`<div class="nwe-by"><div class="field"><label for="cba-nm">Name</label><input class="input" id="cba-nm" maxlength="80" value="${esc(raw.nm)}" placeholder="Edictum team" autocomplete="off"></div><div class="field"><label for="cba-rl">Role (optional)</label><input class="input" id="cba-rl" maxlength="60" value="${esc(raw.rl)}" placeholder="Community manager" autocomplete="off"></div></div>`:''}
    ${nat?`<label class="nwe-opt" for="cba-as-nat"><input type="radio" name="cba-as" id="cba-as-nat" value="nation"${team?'':' checked'}><span class="nwe-opt-n">${nwFlag(JSON.stringify(S.nation.flag||{}),S.nation.name)}<b>${esc(S.nation.name)}</b> <span class="hint">your nation${REG?', in '+esc(REG.name):''}</span></span></label>`:''}</fieldset>`;
  const ask=CBA.ask?`<div class="adm-ask" id="cba-ask"><p>Post “${esc(CBA.ti.trim())}” on ${n===1?'the board of '+esc(names[0]):n+' boards'} as ${esc(who)}${CBA.pn?', pinned to the top':''}${CBA.lk?', locked':''}? Players see it at once.</p><div class="row"><button type="button" class="btn small" id="cba-yes" data-act="cba-yes"${CBA.busy?' disabled':''}>${CBA.busy?'Posting…':'Yes, post it'}</button><button type="button" class="btn ghost small" data-act="cba-no">Cancel</button></div></div>`:'';
  const done=CBA.done&&CBA.done.length?`<div class="info cba-done" role="status"><b>Posted on ${CBA.done.length} ${CBA.done.length===1?'board':'boards'}.</b> Open it on ${CBA.done.map(([r,id])=>`<a href="#community/${r}/${id}" data-act="cba-open" data-reg="${r}" data-t="${id}">${esc(cbRegName(r))}</a>`).join(', ')}.</div>`:'';
  const form=`<form class="rmb-form cba-form" id="cba-f" novalidate>${boards}${sign}
    <div class="cb-nf-row"><span><label class="lbl" for="cba-tg">Kind</label><select class="input" id="cba-tg">${CB_TAGS.map(([k,l])=>`<option value="${k}"${k===CBA.tg?' selected':''}>${l}</option>`).join('')}</select></span></div>
    <label class="lbl" for="cba-ti">Title</label><input class="input" id="cba-ti" maxlength="${CB_TITLE}" value="${esc(CBA.ti)}" placeholder="What is it about?">
    <label class="lbl" for="cba-x">Post</label><textarea class="input" id="cba-x" rows="8" maxlength="${CB_TEXT}" placeholder="What the regions should know…">${esc(CBA.x)}</textarea>
    <div class="cba-opts"><label for="cba-pn"><input type="checkbox" id="cba-pn"${CBA.pn?' checked':''}> Pin it to the top of each board</label><label for="cba-lk"><input type="checkbox" id="cba-lk"${CBA.lk?' checked':''}> Lock it, so it takes no replies</label></div>
    ${CBA.err?`<p class="err" role="alert">${esc(CBA.err)}</p>`:''}
    <div class="rmb-bar"><span class="hint" id="cba-c">${CBA.x.length} / ${CB_TEXT}</span><button class="btn" type="submit" id="cba-go"${n&&!CBA.busy?'':' disabled'}>${cbaGoLabel(n)}</button></div>${ask}</form>`;
  const L=CBA.list,list=`<h2 class="h3 cba-lh">Topics signed by the team</h2>${CBA.lerr?`<p class="err">${esc(CBA.lerr)}</p>`:!L?'<p class="hint">Fetching them…</p>':!L.length?'<p class="hint">None yet.</p>':
    `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Title</th><th>Board</th><th>Signed</th><th>Posted</th><th class="num">Replies</th></tr></thead><tbody>${L.map(p=>`<tr><td><a href="#community/${p.reg}/${p.id}" data-act="cba-open" data-reg="${p.reg}" data-t="${p.id}">${p.hd?'<i>Hidden by staff</i>':esc(p.ti)}</a>${p.pn?' <span class="chip cb-pin">Pinned</span>':''}${p.lk?' <span class="chip">Locked</span>':''}</td><td>${esc(cbRegName(p.reg))}</td><td>${esc(p.nm)}</td><td>${esc(rel(p.t))}</td><td class="num">${p.rc}</td></tr>`).join('')}</tbody></table></div>`}
    <p><button type="button" class="btn ghost small" data-act="cba-reload"${CBA.lbusy?' disabled':''}>${CBA.lbusy?'Fetching…':'Fetch again'}</button></p>`;
  return admShell('admin-board',head+done+form+list);
}
ADM_VIEWS.push('admin-board');
shell=(f=>function(){if(S.view==='admin-board'&&S.isOwner)return cbaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-board'&&S.view!=='admin-board'){CBA.ask=false;CBA.err='';CBA.done=null;CBA.list=null;CBA.lerr='';CBA.lseq++;CBA.lbusy=false;}return f.apply(this,arguments);})(go);
document.addEventListener('input',e=>{
  const t=e.target,id=t&&t.id||'';if(id.slice(0,4)!=='cba-')return;
  /* what the confirmation quotes has changed: it goes until Post is pressed again */
  if(CBA.ask&&(id==='cba-ti'||id==='cba-x'||id==='cba-nm')){CBA.ask=false;const q=document.getElementById('cba-ask');if(q)q.remove();}
  if(id==='cba-ti'){CBA.ti=t.value.slice(0,CB_TITLE);return;}
  if(id==='cba-x'){CBA.x=t.value.slice(0,CB_TEXT);const c=document.getElementById('cba-c');if(c)c.textContent=CBA.x.length+' / '+CB_TEXT;return;}
  if(id==='cba-nm'||id==='cba-rl'){cbaSign();CBA.sign[id==='cba-nm'?'nm':'rl']=t.value.slice(0,id==='cba-nm'?80:60);cbaKeepSign();const b=document.getElementById('cba-sig');if(b)b.textContent=cbaSign().nm;return;}
});
document.addEventListener('change',e=>{
  const t=e.target,id=t&&t.id||'';
  if(t.name==='cb-r-as'){CB.ras=t.value==='team'?'team':'nation';render();return;}
  if(t.name==='rmb-as'){S.rmbAs=t.value==='team'?'team':'nation';render();return;}
  if(id.slice(0,4)!=='cba-')return;
  if(t.name==='cba-reg'&&(REG_BY_ID[t.value]||t.value===CB_GEN.id)){const s=cbaRegs();if(t.checked)s.add(t.value);else s.delete(t.value);CBA.ask=false;render();return;}
  if(t.name==='cba-as'){CBA.as=t.value==='nation'?'nation':'team';CBA.ask=false;render();return;}
  if(id==='cba-tg'&&CB_TAG[t.value]){CBA.tg=t.value;return;}
  if(id==='cba-pn'||id==='cba-lk'){CBA[id.slice(4)]=t.checked;CBA.ask=false;render();return;}
});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='cba-f')return;e.preventDefault();
  if(CBA.busy)return;CBA.err=cbaCheck();CBA.done=null;CBA.ask=!CBA.err;render();
  const f=document.getElementById(CBA.err?'cba-go':'cba-yes');if(f)try{f.focus({preventScroll:!CBA.ask});}catch(err){}});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='cba-'||!S.isOwner)return;
  if(a==='cba-pick'){const v=el.dataset.v;CBA.regs=new Set(v==='none'?[]:[CB_GEN.id].concat(REGIONS.filter(R=>v==='all'||!regDisabled(R.id)).map(R=>R.id)));CBA.ask=false;render();return;}
  if(a==='cba-yes'){cbaSend();return;}
  if(a==='cba-no'){CBA.ask=false;render();const g=document.getElementById('cba-go');if(g)try{g.focus({preventScroll:true});}catch(err){}return;}
  if(a==='cba-open'){e.preventDefault();const reg=el.dataset.reg,t=el.dataset.t;if(!cbBoardOk(reg)||!CB_ID.test(t))return;cbOpenSet().add(reg);CB.pend=[reg,t];go('community');window.scrollTo(0,0);return;}
  if(a==='cba-reload'){CBA.list=null;CBA.lerr='';cbaLoad();render();return;}
});

/* ───────── Report a bug ─────────
   A page under Other, after Development news, where a player tells the team about something broken: what
   went wrong in a few words, what happened, where in the game and how often, and a screenshot if they like
   (chosen, or pasted). The game adds the technical details the team needs to find it (the game's version,
   the browser, the screen, the nation and the last errors this page hit) and shows them before sending.
   src/shim.js sends it as bugs/<id> {by, ti, x, where, often, env, t, st, name?, reg?, img?}, with the
   screenshot as bugImg/<id>, one report a minute (blimits/<uid>; see firestore.rules). Below the form the
   player sees their own reports and what became of them, and the game tells them when one changes. Admins
   read them in the portal (Support › Bug reports): they mark each one confirmed, fixed or closed with a note
   the player reads, look at the screenshot, and delete them. */
const BG={f:null,busy:false,err:'',sent:'',shot:null,shotBusy:false,list:null,lbusy:false,lerr:'',ask:'',from:''};
const bgTicketId=id=>/^(FR-)?VIT-/.test(String(id||''))?String(id):'VIT-'+String(id||'');
const BG_OFTEN={always:'Every time',sometimes:'Sometimes',once:'Once so far'};
const BG_ST={new:'New',investigating:'Investigating',waiting:'Waiting for player',seen:'Confirmed',progress:'In progress',fixed:'Fixed',closed:'Closed'};
const BG_STW={new:'Waiting for the team to look at it.',investigating:'The team is investigating.',waiting:'The team needs more information.',seen:'The team has confirmed the problem.',progress:'The team is working on a fix.',fixed:'Fixed. Thank you for reporting it.',closed:'Closed by the team.'};
const BUG_THREAD={threads:{},staff:{},busy:{},errors:{}};
function btPanel(b,staff){
  const id=esc(b.id),thread=BUG_THREAD.threads[b.id],meta=BUG_THREAD.staff[b.id];
  if(!thread)return `<button type="button" class="btn ghost small" data-act="bt-open" data-id="${id}" data-staff="${staff?'1':'0'}">Open ticket conversation</button>${BUG_THREAD.errors[b.id]?`<p class="err">${esc(BUG_THREAD.errors[b.id])}</p>`:''}`;
  return `<div class="sup-more"><p><b>Ticket conversation</b></p>${thread.length?`<ul class="sup-list">${thread.map(m=>`<li class="sup-m"><p class="sup-who"><b>${m.a==='s'?'The Edictum Team':'Reporter'}</b> · ${esc(rel(m.t))}</p><p>${esc(m.x)}</p></li>`).join('')}</ul>`:'<p class="hint">No messages yet.</p>'}
    <label class="admh-lbl" for="bt-reply-${id}">Your reply</label><textarea class="input" id="bt-reply-${id}" maxlength="2000" rows="3"></textarea><button type="button" class="btn small" data-act="bt-send" data-id="${id}" data-staff="${staff?'1':'0'}">Send reply</button>${BUG_THREAD.errors[b.id]?`<p class="err">${esc(BUG_THREAD.errors[b.id])}</p>`:''}
    ${staff&&meta?`<details><summary>Staff organization (private)</summary><label>Priority <select class="input" id="bt-priority-${id}">${['Unspecified','Low','Normal','High','Urgent'].map(x=>`<option value="${esc(x)}"${meta.priority===x?' selected':''}>${x}</option>`).join('')}</select></label><label>Assigned to <input class="input" id="bt-assignee-${id}" maxlength="100" value="${esc(meta.assignee||'')}"></label><label>Private notes <textarea class="input" id="bt-notes-${id}" rows="4" maxlength="4000">${esc(meta.notes||'')}</textarea></label><button type="button" class="btn ghost small" data-act="bt-save" data-id="${id}">Save staff notes</button></details>`:''}</div>`;
}
async function btAction(action,id,staff){
  if(BUG_THREAD.busy[id])return;BUG_THREAD.busy[id]=true;BUG_THREAD.errors[id]='';
  try{const api=await bgApi();if(!api)throw new Error('offline');
    if(action==='bt-send'){const box=document.getElementById('bt-reply-'+id),x=box&&box.value.trim();if(!x)throw new Error('Write a reply first.');await api.reply(id,x,staff);}
    if(action==='bt-save'){await api.staffSave(id,{priority:document.getElementById('bt-priority-'+id).value,assignee:document.getElementById('bt-assignee-'+id).value,notes:document.getElementById('bt-notes-'+id).value});}
    BUG_THREAD.threads[id]=await api.thread(id);if(staff){BUG_THREAD.staff[id]=await api.staffGet(id);const b=(BGA.list||[]).find(x=>x.id===id);if(b)b.staff=BUG_THREAD.staff[id];}
  }catch(e){BUG_THREAD.errors[id]=(e&&e.message)||'The ticket could not be updated.';}
  BUG_THREAD.busy[id]=false;render();
}
const BG_IMG_MAX=480000,BG_IMG_SIDE=1600,BG_ERRS=[];
/* the last errors this page hit, which go with a report */
function bgErr(m,at){
  m=String(m||'').replace(/\s+/g,' ').trim().slice(0,200);if(!m)return;
  const s=m+(at?' ('+at+')':'');if(BG_ERRS[BG_ERRS.length-1]===s)return;
  BG_ERRS.push(s);if(BG_ERRS.length>5)BG_ERRS.shift();
}
window.addEventListener('error',e=>{const f=String(e.filename||'').split('/').pop();bgErr(e.message||(e.error&&e.error.message),f?f+':'+(e.lineno||0)+':'+(e.colno||0):'');});
window.addEventListener('unhandledrejection',e=>{const r=e.reason;bgErr('Unhandled: '+((r&&r.message)||r),'');});
function bgApi(){return Promise.resolve(window.claude&&window.claude.use('bugs'));}
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-act="edict-report-send"]');if(!b||b.disabled)return;
  const form=b.closest('.edict-report-form'),status=form.querySelector('#er-status'),description=form.querySelector('#er-text').value.trim();
  if(!description){status.textContent='Please describe the problem.';form.querySelector('#er-text').focus();return;}
  if(!S.db||S.mode==='local'||S.banned){status.textContent='Reports are unavailable right now.';return;}
  const article=b.closest('.edict'),title=article.querySelector('h1')?.textContent||'Edict',question=article.querySelector('.issue-q')?.textContent||'';
  const options=[...article.querySelectorAll('.opts .opt-b > p')].map((p,i)=>(i+1)+'. '+p.textContent).join('\n');
  const text=('Category: '+form.querySelector('#er-kind').value+'\nPlayer: '+description+'\nEdict ID: '+b.dataset.id+'\nLanguage: '+(document.documentElement.lang||'en')+'\n\n'+question+'\n\n'+options).slice(0,3000);
  b.disabled=true;status.textContent='Sending…';
  try{const api=await bgApi();if(!api)throw new Error('offline');const n=S.nation;
    await api.send({ti:('Edict: '+title).slice(0,120),x:text,where:'issues',often:'once',env:bgEnvText(bgEnv()),name:n?n.name:'',reg:n?REG.id:''},null);
    form.innerHTML='<p role="status">Thank you, your report has been sent.</p>';BG.list=null;
  }catch(err){status.textContent=err&&err.code==='not_granted'?'You can send one report a minute. Try again in a moment.':'The report could not be sent. Check your connection and try again.';b.disabled=false;}
});
function bgVersion(){const s=[...document.scripts].map(x=>x.src||'').find(x=>/\/assets\/game\.[0-9a-f]+\.js/.test(x));return s?s.match(/game\.([0-9a-f]+)\.js/)[1]:'a development copy';}
/* the technical details sent with a report, as [label, value] rows; the form shows them before sending */
function bgEnv(){
  const n=S.nation,sc=window.screen||{},k=n&&(n.cities||[]).length;
  const rows=[['Game version',bgVersion()],['Browser',navigator.userAgent||'unknown'],
    ['Screen',`${innerWidth}×${innerHeight} window, ${sc.width||0}×${sc.height||0} screen, scale ${Math.round((devicePixelRatio||1)*100)/100}${matchMedia('(pointer:coarse)').matches?', touch':''}`],
    ['Language',navigator.language||'unknown'],
    ['Connection',S.mode==='local'?'Offline':navigator.onLine===false?'Online, but the browser reports no network':'Online']];
  if(n)rows.push(['Nation',`${fmtPop(n.pop||0)} people, ${k} ${k===1?'city':'cities'}, founded ${fmtDate(n.founded||Date.now())}`]);
  rows.push(['Recent errors',BG_ERRS.length?BG_ERRS.join(' · '):'None']);
  /* the live listeners by feature (src/shim.js, the listener registry): counts only */
  try{const L=window.__edictum.listeners(),by={};for(const x of L.list){const k=x.name.split('.')[0];by[k]=(by[k]||0)+1;}
    rows.push(['Listeners',`${L.live} live, ${L.refused} refused${L.unnamed?`, ${L.unnamed} unnamed`:''}: ${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n).join(', ')||'none'}`]);}catch(e){}
  return rows.map(([a,b])=>[a,String(b).replace(/\s+/g,' ').slice(0,600)]);
}
const bgEnvText=rows=>rows.map(r=>r[0]+': '+r[1]).join('\n').slice(0,3000);
const bgEnvRows=t=>String(t||'').split('\n').map(l=>{const i=l.indexOf(': ');return i>0?[l.slice(0,i),l.slice(i+2)]:['',l];}).filter(r=>r[1]);
const bgWhereLabel=k=>k?(navLabel(k)||k):'Not given';
function bgWhereOpts(cur){
  const groups=navGroups().map(g=>{const it=g.items.filter(([k])=>k!=='bugs');
    return it.length?`<optgroup label="${esc(g.l)}">${it.map(([k,l])=>`<option value="${esc(k)}"${k===cur?' selected':''}>${esc(l)}</option>`).join('')}</optgroup>`:'';}).join('');
  return `<option value=""${cur?'':' selected'}>Not sure, or somewhere else</option>${groups}`;
}
function bgForm(){if(!BG.f)BG.f={ti:'',x:'',where:BG.from,often:'always',wset:false};return BG.f;}
function bgLoad(){
  if(BG.lbusy)return;BG.lbusy=true;BG.lerr='';
  bgApi().then(a=>a?a.mine():[]).then(list=>{BG.list=Array.isArray(list)?list:[];if(BG.list.some(b=>b&&(b.st==='seen'||b.st==='fixed')))achFlag('bgok');BG.lbusy=false;if(S.view==='bugs')render();},
    ()=>{BG.lbusy=false;BG.lerr='Your reports could not be loaded.';if(S.view==='bugs')render();});
}
function bgView(){
  const head=`<header class="vh"><p class="eyebrow">Help the team</p><h1>Report a bug</h1><p>Something broken, wrong or strange? Tell the team what happened. Every report is read, and below the form you see what became of yours.</p></header>`;
  if(!S.db||S.mode==='local')return head+`<div class="info">Bug reports need a connection to the game. Reload the page when you are back online, or write to <a href="mailto:${CONTACT}">${CONTACT}</a>.</div>`;
  if(S.banned)return head+'<div class="info">Bug reports are unavailable while this account is banned. To appeal, create a support ticket on the Help page.</div>';
  if(!BG.list&&!BG.lbusy&&!BG.lerr)setTimeout(bgLoad,0);
  const f=bgForm(),sh=BG.shot,L=BG.list||[];
  const mine=b=>`<li class="sup-t"><p class="sup-h"><span class="chip bg-${b.st}">${BG_ST[b.st]}</span> <b>${esc(bgTicketId(b.id))} · ${esc(b.ti)}</b></p>
    <p class="hint">Sent ${esc(rel(b.t))} · ${esc(bgWhereLabel(b.where))} · ${esc(BG_OFTEN[b.often]||'')}${b.img?' · with a screenshot':''}</p>
    <details><summary>What you wrote</summary><blockquote class="sup-q">${esc(b.x)}</blockquote></details>
    ${b.note?`<div class="sup-a"><p class="lbl-h">The Edictum team${b.ut?' · '+esc(rel(b.ut)):''}</p><p>${esc(b.note)}</p></div>`:`<p class="hint">${BG_STW[b.st]}</p>`}
    ${btPanel(b,false)}
    ${BG.ask===b.id?`<div class="adm-ask"><p>Delete this report? The team no longer sees it either.</p><div class="row"><button type="button" class="btn danger small" data-act="bg-del-yes" data-id="${esc(b.id)}">Yes, delete</button><button type="button" class="btn ghost small" data-act="bg-del-no">Keep it</button></div></div>`:`<p class="bg-del"><button type="button" class="linkish" data-act="bg-del" data-id="${esc(b.id)}">Delete this report</button></p>`}</li>`;
  if(!KB.list&&!KB.busy&&!KB.err)setTimeout(kbLoad,0);
  return head+`<div class="bg-cols"><div class="bg-main"><form class="bg-form" id="bg-form" novalidate>
    ${BG.sent?`<div class="bg-sent" role="status"><p><b>Thank you.</b> Your report “${esc(BG.sent)}” is with the team. You can follow it under Your reports.</p></div>`:''}
    <div class="field"><label class="lbl" for="bg-ti">What went wrong, in a few words</label>
      <input class="input" id="bg-ti" maxlength="120" autocomplete="off" value="${esc(f.ti)}" placeholder="For example: the map stays blank after I claim land"></div>
    <div class="field"><label class="lbl" for="bg-x">What happened?</label>
      <p class="hint" id="bg-x-h">What you did, what you expected, and what happened instead. Steps that make it happen again help the most.</p>
      <textarea class="input" id="bg-x" rows="7" maxlength="3000" aria-describedby="bg-x-h bg-cc">${esc(f.x)}</textarea>
      <p class="hint bg-cc" id="bg-cc">${f.x.length} / 3000</p></div>
    <div class="bg-two">
      <div class="field"><label class="lbl" for="bg-where">Where in the game?</label><select class="input" id="bg-where">${bgWhereOpts(f.where)}</select></div>
      <fieldset class="bg-often"><legend class="lbl">How often does it happen?</legend><div class="row">${Object.entries(BG_OFTEN).map(([k,l])=>`<label><input type="radio" name="bg-often" value="${k}"${f.often===k?' checked':''}> ${l}</label>`).join('')}</div></fieldset>
    </div>
    <div class="field"><span class="lbl" id="bg-shot-l">A screenshot (optional)</span>
      <div class="bg-shot" role="group" aria-labelledby="bg-shot-l">${sh?`<figure><img src="${esc(sh.url)}" alt="Your screenshot"><figcaption class="hint">${sh.w} × ${sh.h} pixels · <button type="button" class="linkish" data-act="bg-shot-rm">Remove</button></figcaption></figure>`
        :`<button type="button" class="btn ghost small" data-act="bg-shot-add"${BG.shotBusy?' disabled':''}>${BG.shotBusy?'Preparing the screenshot…':'Add a screenshot'}</button><span class="hint">or paste one on this page (Ctrl+V)</span>`}
      <input type="file" id="bg-file" accept="image/*" class="u-sr" tabindex="-1" aria-hidden="true"></div></div>
    <details class="bg-env"><summary>Sent with your report: technical details</summary><dl>${bgEnv().map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <p class="hint">With them go your player ID and ${S.nation?esc(S.nation.name)+'’s':'your nation’s'} name and region. Only you and the game’s team can read the report. <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p></details>
    ${BG.err?`<p class="err" role="alert">${esc(BG.err)}</p>`:''}
    <div class="row"><button type="submit" class="btn"${BG.busy?' disabled':''}>${BG.busy?'Sending…':'Send report'}</button></div>
  </form>
  <section class="bg-mine" aria-labelledby="bg-mine-h"><h2 class="h2" id="bg-mine-h">Your reports</h2>
    ${BG.lerr?`<p class="err">${esc(BG.lerr)} <button type="button" class="linkish" data-act="bg-retry">Try again</button></p>`:!BG.list?'<p class="hint">Loading your reports…</p>'
      :!L.length?'<p class="hint">You have not reported a bug yet. Reports you send appear here, with what the team made of them.</p>':`<ul class="sup-list">${L.map(mine).join('')}</ul>`}
  </section></div>${kbAside()}</div>`;
}
/* ── Known bugs: a public list the team keeps, beside the form, so players see what is already known ── */
const KB={busy:false,err:'',list:null,f:'all',q:'',at:0};
const KB_ST={new:'New',inv:'Being investigated',fixed:'Fixed',closed:'Closed'};
const KB_F={all:'All',new:'New',inv:'Being investigated',fixed:'Fixed',closed:'Closed'};
function kbLoad(){
  if(KB.busy)return;KB.busy=true;KB.err='';
  bgApi().then(a=>{if(!a)throw new Error('offline');return a.known();}).then(list=>{KB.list=list;KB.busy=false;KB.at=Date.now();if(S.view==='bugs'||S.view==='admin-bugs')render();},
    ()=>{KB.busy=false;KB.err='The known bugs could not be loaded.';if(S.view==='bugs'||S.view==='admin-bugs')render();});
}
const kbMatch=(k,f,q)=>(f==='all'||k.st===f)&&(!q||(k.ti+' '+k.x).toLowerCase().includes(q));
function kbItems(){
  const L=KB.list||[],q=KB.q.trim().toLowerCase(),show=L.filter(k=>kbMatch(k,KB.f,q));
  if(!show.length)return `<p class="hint">${L.length?'No known bugs match.':'No known bugs right now.'}</p>`;
  return `<ul class="kb-list">${show.map(k=>`<li><span class="chip kb-${k.st}">${KB_ST[k.st]}</span><b>${esc(k.ti)}</b>${k.x?`<p>${esc(k.x)}</p>`:''}<p class="hint">Updated ${esc(rel(k.ut||k.t))}</p></li>`).join('')}</ul>`;
}
function kbAside(){
  const L=KB.list||[],cnt=f=>L.filter(k=>f==='all'||k.st===f).length;
  return `<aside class="bg-known" aria-labelledby="kb-h"><h2 class="h2" id="kb-h">Known bugs</h2>
    <p class="hint">Bugs the team already knows about, and where each stands. No need to report these again.</p>
    ${KB.err?`<p class="err">${esc(KB.err)} <button type="button" class="linkish" data-act="kb-retry">Try again</button></p>`:!KB.list?'<p class="hint">Loading the known bugs…</p>':`
    <div class="kb-f" role="group" aria-label="Show">${Object.entries(KB_F).map(([k,l])=>`<button type="button" class="btn ghost small" data-act="kb-f" data-f="${k}" aria-pressed="${KB.f===k}">${l} <span class="chip">${cnt(k)}</span></button>`).join('')}</div>
    <input class="input kb-q" id="kb-q" type="search" placeholder="Search the known bugs" aria-label="Search the known bugs" value="${esc(KB.q)}" autocomplete="off">
    <div id="kb-items">${kbItems()}</div>`}
  </aside>`;
}
/* the admin side: on the Bug reports page, add entries and move them along (KBA.ti/x hold the add form) */
const KBA={ti:'',x:'',st:'new',act:'',ask:''};
function kbaSection(){
  const L=KB.list||[];
  return `<details class="kba" open><summary>Known bugs list (public, beside the Report a bug page) <span class="chip">${L.length}</span></summary>
    <div class="kba-add"><label class="admh-lbl" for="kba-ti">Title</label><input class="input" id="kba-ti" maxlength="120" value="${esc(KBA.ti)}" autocomplete="off">
      <label class="admh-lbl" for="kba-x">What players read (optional)</label><textarea class="input" id="kba-x" rows="2" maxlength="600">${esc(KBA.x)}</textarea>
      <div class="row"><select class="input" id="kba-st" aria-label="Status">${Object.entries(KB_ST).map(([k,l])=>`<option value="${k}"${KBA.st===k?' selected':''}>${l}</option>`).join('')}</select><button type="button" class="btn small" data-act="kba-add">Add to the list</button></div></div>
    ${KBA.act?`<p class="hint" role="status">${esc(KBA.act)}</p>`:''}
    ${!KB.list?'<p class="hint">Loading…</p>':!L.length?'<p class="hint">The list is empty.</p>':`<ul class="kb-list">${L.map(k=>`<li><span class="chip kb-${k.st}">${KB_ST[k.st]}</span><b>${esc(k.ti)}</b>${k.x?`<p>${esc(k.x)}</p>`:''}
      <details><summary>Edit public summary</summary><label class="admh-lbl" for="kba-title-${esc(k.id)}">Public title</label><input class="input" id="kba-title-${esc(k.id)}" maxlength="120" value="${esc(k.ti)}"><label class="admh-lbl" for="kba-desc-${esc(k.id)}">Public description</label><textarea class="input" id="kba-desc-${esc(k.id)}" maxlength="600">${esc(k.x)}</textarea><button type="button" class="btn ghost small" data-act="kba-edit" data-id="${esc(k.id)}">Save public summary</button></details>
      ${k.linked?`<p class="hint">Status follows the linked tickets. <button type="button" class="linkish" data-act="kba-release" data-id="${esc(k.id)}">Manage if no tickets remain</button></p>`:`<div class="row">${Object.entries(KB_ST).filter(([s])=>s!==k.st).map(([s,l])=>`<button type="button" class="btn ghost small" data-act="kba-st" data-st="${s}" data-id="${esc(k.id)}">Mark ${l.toLowerCase()}</button>`).join('')}
      <button type="button" class="btn ghost small adm-danger" data-act="kba-del" data-id="${esc(k.id)}">Remove</button></div>`}
      ${KBA.ask===k.id?`<div class="adm-ask"><p>Remove “${esc(k.ti)}” from the public list?</p><div class="row"><button type="button" class="btn danger small" data-act="kba-del-yes" data-id="${esc(k.id)}">Yes, remove</button><button type="button" class="btn ghost small" data-act="kba-del-no">Cancel</button></div></div>`:''}</li>`).join('')}</ul>`}
  </details>`;
}
async function kbaAct(a,id,st){
  KBA.ask='';
  try{
    const api=await bgApi();if(!api)throw Object.assign(new Error('offline'),{code:'unavailable'});
    if(a==='kba-add'){
      const ti=KBA.ti.trim();if(!ti){KBA.act='Give the known bug a title.';render();return;}
      await api.knownSave('',{ti,x:KBA.x,st:KBA.st});KBA.act=`“${ti}” is on the list.`;KBA.ti='';KBA.x='';KBA.st='new';
    }else{
      const k=(KB.list||[]).find(x=>x.id===id);if(!k)return;
      if(a==='kba-edit'){const ti=document.getElementById('kba-title-'+id)?.value.trim(),x=document.getElementById('kba-desc-'+id)?.value.trim();if(!ti){KBA.act='Give the known bug a title.';render();return;}await api.knownSave(id,{ti,x,st:k.st});KBA.act='The public summary was saved.';}
      else if(a==='kba-release'){await api.knownRelease(id);KBA.act='This entry can now be managed separately.';}
      else if(a==='kba-st'){if(!KB_ST[st])return;await api.knownSave(id,{ti:k.ti,x:k.x,st});KBA.act=`“${k.ti}” is now ${KB_ST[st]}.`;}
      else if(a==='kba-del-yes'){await api.knownRemove(id);KBA.act=`“${k.ti}” was removed.`;}
      else return;
    }
  }catch(e){KBA.act='That did not work: '+((e&&e.code)||'unknown error')+'.';}
  KB.list=null;kbLoad();render();
}
/* a screenshot, made smaller in the browser (at most BG_IMG_SIDE pixels on the long side) before it goes */
async function bgShot(file){
  if(!file||BG.shotBusy)return;BG.shotBusy=true;BG.err='';render();
  try{
    const x=await nwImgPrep(file,BG_IMG_MAX,BG_IMG_SIDE),d=await nwB64(x.blob);
    if(BG.shot)URL.revokeObjectURL(BG.shot.url);
    BG.shot={d,m:x.m,w:x.w,h:x.h,url:URL.createObjectURL(x.blob)};
  }catch(e){BG.err=(e&&e.message)||'That screenshot could not be read.';}
  BG.shotBusy=false;if(S.view==='bugs')render();
}
async function bgSend(){
  const f=bgForm();if(BG.busy)return;
  const ti=f.ti.trim(),x=f.x.trim();BG.err='';BG.sent='';
  if(!ti)BG.err='Give the report a title: what went wrong, in a few words.';
  else if(!x)BG.err='Describe what happened, so the team can find it.';
  else if(BG.shotBusy)BG.err='Wait until the screenshot is ready.';
  if(BG.err){render();const el=document.getElementById(!ti?'bg-ti':'bg-x');if(el&&!BG.shotBusy)el.focus();return;}
  BG.busy=true;render();
  try{
    const api=await bgApi();if(!api)throw Object.assign(new Error('offline'),{code:'unavailable'});
    const n=S.nation,sh=BG.shot;
    await api.send({ti,x,where:f.where||'',often:f.often,env:bgEnvText(bgEnv()),name:n?n.name:'',reg:n?REG.id:''},sh?{d:sh.d,m:sh.m,w:sh.w,h:sh.h}:null);
    BG.sent=ti;if(sh)URL.revokeObjectURL(sh.url);BG.shot=null;BG.f=null;BG.list=null;bgLoad();
  }catch(e){BG.err=e&&e.code==='not_granted'?'You can send one report a minute. Try again in a moment.':'The report could not be sent. Check your connection and try again.';}
  BG.busy=false;render();
  const ok=document.querySelector('.bg-sent');if(ok&&ok.scrollIntoView)ok.scrollIntoView({block:'nearest'});
}
async function bgDelete(id){
  const b=(BG.list||[]).find(x=>x.id===id);BG.ask='';
  try{const api=await bgApi();if(!api)throw new Error('offline');await api.remove(id,!!(b&&b.img));BG.list=(BG.list||[]).filter(x=>x.id!==id);toast('The report was deleted.');}
  catch(e){toast('The report could not be deleted. Try again in a moment.');}
  render();
}

/* the admin portal's Bug reports page: newest first, open ones (new and confirmed) unless another filter is
   chosen; each with its details, its screenshot on request, and a note (kept in BGA.dr while the page redraws).
   The Forbidden Reach's reports (FR-VIT-XXXX; part 0, PR 14b) are listed beside the real ones, tagged with the
   Reach's colour and filtered by where they came from (BGA.src). They are read and answered in the Reach's own
   database (src/shim.js, bugFs): their status, the note, the letter that tells the tester, the conversation and
   the picture all stay in there, and confirming one lists it on the Reach's own known bugs, never the public one. */
const BGA={busy:false,err:'',frErr:'',list:null,more:false,moreReal:false,moreFr:false,f:'open',src:'all',q:'',priority:'all',sort:'newest',act:'',ask:'',dr:{},img:{},seen:0,n:null};
const BGA_F={open:'Open',replied:'Needs your reply',new:'New',waiting:'Waiting for player',seen:'Confirmed',progress:'In progress',fixed:'Fixed',closed:'Closed',all:'All'};
const BGA_SRC={all:'Everywhere',real:'Real regions',fr:'The Forbidden Reach'};
const bgaFr=b=>!!(b&&(b.fr||/^FR-VIT-/.test(String(b.id||''))));
const bgaMatch=(b,f)=>f==='all'||(f==='replied'?!!b.responseAt:f==='open'?!['fixed','closed'].includes(b.st):b.st===f);
const bgaFrom=(b,src)=>src==='all'||(src==='fr')===bgaFr(b);
function bgaLoad(more){
  if(BGA.busy)return;BGA.busy=true;BGA.err='';
  const none={items:[],more:false};
  bgApi().then(async a=>{if(!a)throw new Error('offline');
    /* the Reach's own page of reports beside the real one: a Reach that cannot be read leaves the real ones listed */
    const [real,fr]=await Promise.all([more&&!BGA.moreReal?none:a.list(!!more),
      more&&!BGA.moreFr?none:Promise.resolve(a.list(!!more,'fr')).catch(()=>({items:[],more:BGA.moreFr,err:true}))]);
    const items=real.items.concat(fr.items);
    await Promise.all(items.map(async b=>{try{b.staff=await a.staffGet(b.id);}catch(e){if(!bgaFr(b))throw e;b.staff={};}}));
    return {items,moreReal:real.more,moreFr:fr.more,frErr:!!fr.err};
  }).then(page=>{BGA.list=more?(BGA.list||[]).concat(page.items):page.items;BGA.moreReal=page.moreReal;BGA.moreFr=page.moreFr;BGA.more=page.moreReal||page.moreFr;
    BGA.frErr=page.frErr?'The Forbidden Reach’s reports could not be loaded just now.':'';BGA.busy=false;if(!BGA.more&&!page.frErr)BGA.n=BGA.list.filter(b=>b.st==='new').length;if(ADM_VIEWS.includes(S.view))render();},
    ()=>{BGA.busy=false;BGA.err='The bug reports could not be loaded. Try again in a moment.';if(S.view==='admin-bugs')render();});
}
/* the count of new reports beside the page in the portal's menu and on its overview, counted with the rest. The
   Forbidden Reach's new ones are counted too once this tab has listed them: the admin's own game asks the Reach's
   database for nothing until the Bug reports page (or Needs attention) is opened, as it asks it for nothing before
   observing (PR 5) */
function bgaCount(){
  if(!S.db||typeof S.db.count!=='function')return;
  S.db.count('bugs',[['st','==','new']]).then(k=>{if(k==null)return;const n=k+(BGA.list||[]).filter(b=>bgaFr(b)&&b.st==='new').length;if(BGA.n!==n){BGA.n=n;if(ADM_VIEWS.includes(S.view))render();}},()=>{});
}
function bgaView(){
  if(!BGA.list&&!BGA.busy&&!BGA.err)bgaLoad();if(!KB.list&&!KB.busy&&!KB.err)kbLoad();
  const L=BGA.list,cnt=k=>L?L.filter(b=>bgaFrom(b,BGA.src)&&bgaMatch(b,k)).length:0,show=L?L.filter(b=>bgaFrom(b,BGA.src)&&bgaMatch(b,BGA.f)&&(BGA.priority==='all'||(b.staff?.priority||'Unspecified')===BGA.priority)&&(!BGA.q||(b.id+' '+b.ti+' '+b.x+' '+b.name+' '+b.where+' '+(b.staff?.assignee||'')).toLowerCase().includes(BGA.q.toLowerCase()))).sort((a,b)=>BGA.sort==='oldest'?a.t-b.t:b.t-a.t):[];
  return admShell('admin-bugs',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Bug reports</h1>
    <p class="lede">Bug and edict reports, newest first. Each status change sends the player a letter. Confirming a report adds it to known bugs. <button type="button" class="linkish" data-act="bga-refresh"${BGA.busy?' disabled':''}>${BGA.busy?'Loading…':'Load again'}</button></p>
    ${BGA.err?`<p class="err">${esc(BGA.err)}</p>`:''}
    ${BGA.frErr?`<p class="err">${esc(BGA.frErr)}</p>`:''}
    ${BGA.act?`<p class="hint" role="status">${esc(BGA.act)}</p>`:''}
    ${kbaSection()}
    ${!L?`<p class="hint">${BGA.busy?'Loading the bug reports…':''}</p>`:`
    <form id="bga-search" class="row"><input class="input" id="bga-q" type="search" placeholder="Search tickets" value="${esc(BGA.q)}" aria-label="Search tickets"><select class="input" id="bga-priority" aria-label="Filter by priority"><option value="all">All priorities</option>${['Unspecified','Low','Normal','High','Urgent'].map(x=>`<option value="${esc(x)}"${BGA.priority===x?' selected':''}>${x}</option>`).join('')}</select><select class="input" id="bga-sort" aria-label="Sort tickets"><option value="newest"${BGA.sort==='newest'?' selected':''}>Newest first</option><option value="oldest"${BGA.sort==='oldest'?' selected':''}>Oldest first</option></select><button class="btn small" type="submit">Search</button></form>
    ${L.some(bgaFr)||BGA.src!=='all'?`<div class="adme-cats bga-src" role="group" aria-label="From">${Object.entries(BGA_SRC).map(([k,l])=>`<button type="button" class="btn ghost small" data-act="bga-src" data-src="${k}" aria-pressed="${BGA.src===k}">${l} <span class="chip">${L.filter(b=>bgaFrom(b,k)).length}</span></button>`).join('')}</div>`:''}
    <div class="adme-cats" role="group" aria-label="Show">${Object.entries(BGA_F).map(([k,l])=>`<button type="button" class="btn ghost small" data-act="bga-f" data-f="${k}" aria-pressed="${BGA.f===k}">${l} <span class="chip">${cnt(k)}</span></button>`).join('')}</div>
    ${!show.length?`<p class="hint">${L.length?'No reports here.':'No bug reports yet. When a player sends one from the Report a bug page, it appears here.'}</p>`:`<ul class="adm-reps">${show.map(bgaItem).join('')}</ul>`}
    ${BGA.more?`<p class="hint">Filters and search cover the ${L.length} loaded reports. <button type="button" class="linkish" data-act="bga-more"${BGA.busy?' disabled':''}>Load older reports</button></p>`:''}`}
  `);
}
function bgaItem(b){
  const id=esc(b.id),note=b.id in BGA.dr?BGA.dr[b.id]:b.note,img=BGA.img[b.id];
  const to=(st,l)=>`<button type="button" class="btn ghost small" data-act="bga-st" data-st="${st}" data-id="${id}">${l}</button>`;
  const fr=bgaFr(b);
  return `<li class="adm-rep${fr?' fr-bug-rep':''}"><p class="adm-rep-h"><span class="chip bg-${b.st}">${BG_ST[b.st]}</span>${fr?' <span class="chip fr-bug-tag">Forbidden Reach</span>':''} ${esc(bgWhereLabel(b.where))} · ${esc(BG_OFTEN[b.often]||'')} · ${esc(rel(b.t))}${b.ut?` · changed ${esc(rel(b.ut))}`:''}</p>
    <b class="bga-ti">${esc(bgTicketId(b.id))} · ${esc(b.ti)}</b>${b.responseAt?' <span class="chip">Player replied</span>':''} ${b.staff?.priority&&b.staff.priority!=='Unspecified'?`<span class="chip">${esc(b.staff.priority)}</span>`:''}${b.staff?.assignee?` <span class="hint">Assigned to ${esc(b.staff.assignee)}</span>`:''}
    ${fr?`<p class="hint"><b>${esc(b.name||'No test nation yet')}</b> · a test nation of the Forbidden Reach · test account <code>${esc(String(b.by||'').slice(0,8))}…</code></p>`
      :`<p class="hint">${admhWho(b)} · <button type="button" class="linkish" data-act="admin-inspect" data-id="${esc(b.by)}">Inspect</button></p>`}
    <blockquote class="adm-quote">${esc(b.x)}</blockquote>
    <details class="bga-env"><summary>Technical details</summary><dl>${bgEnvRows(b.env).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
    ${b.img?`<div class="bga-shot">${typeof img==='string'?`<a href="${esc(img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="The player’s screenshot"></a>`
      :img===0?`<p class="hint">The screenshot could not be loaded. <button type="button" class="linkish" data-act="bga-shot" data-id="${id}">Try again</button></p>`
      :`<button type="button" class="btn ghost small" data-act="bga-shot" data-id="${id}"${img===1?' disabled':''}>${img===1?'Loading the screenshot…':'Show the screenshot'}</button>`}</div>`:''}
    <label class="admh-lbl" for="bga-n-${id}">${fr?'A note to the tester (required when marking fixed; sent in a system letter inside the Reach)':'A note to the player (required when marking fixed; sent in a system letter)'}</label>
    <textarea class="input admh-in bga-in" id="bga-n-${id}" data-id="${id}" rows="2" maxlength="1000">${esc(note)}</textarea>
    <div class="row">${Object.entries(BG_ST).filter(([st])=>st!==b.st).map(([st,label])=>to(st,label)).join('')}${to(b.st,'Save the note')}${fr?'':`<button type="button" class="btn ghost small" data-act="kba-from" data-id="${id}">Add to known bugs</button>`}<button type="button" class="btn ghost small adm-danger" data-act="bga-del" data-id="${id}">Delete</button></div>
    ${fr?`<p class="hint">${b.kid?'On the Reach’s own known bugs, which its testers see beside their form.':'Answered in the Reach’s own records. Confirming it lists it on the Reach’s own known bugs, never on the public list.'}</p>`
    :b.kid?`<p class="hint">Linked to known bug: ${esc(((KB.list||[]).find(k=>k.id===b.kid)||{}).ti||b.kid)} · ${(BGA.list||[]).filter(x=>x.kid===b.kid).length} linked reports loaded</p>`:`<div class="row"><select class="input" id="bga-link-${id}" aria-label="Link to known bug"><option value="">Choose a known bug</option>${(KB.list||[]).map(k=>`<option value="${esc(k.id)}">${esc(k.ti)}</option>`).join('')}</select><button type="button" class="btn ghost small" data-act="bga-link" data-id="${id}">Link duplicate</button></div>`}
    ${btPanel(b,true)}
    ${BGA.ask===b.id?`<div class="adm-ask"><p>Delete this report for good, with its screenshot? The player no longer sees it either.</p><div class="row"><button type="button" class="btn danger small" data-act="bga-del-yes" data-id="${id}">Yes, delete</button><button type="button" class="btn ghost small" data-act="bga-del-no">Cancel</button></div></div>`:''}</li>`;
}
async function bgaAct(a,id,st){
  const api=await bgApi(),b=(BGA.list||[]).find(x=>x.id===id);if(!api||!b)return;
  const box=document.getElementById('bga-n-'+id);if(box)BGA.dr[id]=box.value;
  BGA.ask='';
  try{
    if(a==='bga-st'){
      const note=String(id in BGA.dr?BGA.dr[id]:b.note).trim().slice(0,1000);
      if(!BG_ST[st])return;
      if(st==='fixed'&&b.st!=='fixed'&&!note){BGA.act='Write the solution in the note before marking this report fixed.';render();document.getElementById('bga-n-'+id)?.focus();return;}
      if(st==='waiting'&&b.st!=='waiting'&&!note){BGA.act='Explain what information you need from the player first.';render();document.getElementById('bga-n-'+id)?.focus();return;}
      if(st===b.st&&note===b.note&&!b.kid){BGA.act='Nothing to save: the state and the note are as they were.';render();return;}
      await api.set(id,st,note);KB.list=null;kbLoad();
      BGA.act=st===b.st?`The note on “${b.ti}” was saved.`:`“${b.ti}” is now marked ${BG_ST[st]}${note?', with your note':''}.`;
      Object.assign(b,{st,note,ut:Date.now(),responseAt:0});delete BGA.dr[id];bgaLoad();
    }
    else if(a==='bga-link'){const kid=document.getElementById('bga-link-'+id)?.value;if(!kid){BGA.act='Choose a known bug to link.';render();return;}await api.link(id,kid);BGA.act='The ticket was linked and the reporter was updated.';BGA.list=null;KB.list=null;bgaLoad();kbLoad();render();return;}
    else if(a==='bga-del'){BGA.ask=id;BGA.act='';render();return;}
    else if(a==='bga-del-yes'){await api.remove(id,b.img);BGA.list=BGA.list.filter(x=>x.id!==id);delete BGA.dr[id];BGA.act=`“${b.ti}” was deleted.`;}
  }catch(e){BGA.act='That did not work: '+((e&&e.code)||'unknown error')+'.';}
  if(BGA.list&&!BGA.more)BGA.n=BGA.list.filter(x=>x.st==='new').length;
  render();
}
function bgaShot(id){
  if(typeof BGA.img[id]==='string'||BGA.img[id]===1)return;
  BGA.img[id]=1;render();
  bgApi().then(a=>a.image(id)).then(x=>{if(!x)throw new Error('missing');
    const bin=atob(x.d),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    BGA.img[id]=URL.createObjectURL(new Blob([u],{type:x.m||'image/webp'}));},()=>{BGA.img[id]=0;}).then(()=>{if(S.view==='admin-bugs')render();});
}

/* ── hooks ── */
EXT_PAGES.push('bugs');NAV_LABELS.bugs='Report a bug';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='other');if(g&&!g.v.includes('bugs'))g.v.push('bugs');})();
NAV_WORDS.bugs='bug report problem broken error glitch crash wrong screenshot feedback';
VIEWS_EXT.bugs=()=>bgView();
ADM_VIEWS.push('admin-bugs');
shell=(f=>function(){if(S.view==='admin-bugs'&&S.isOwner)return bgaView();return f.apply(this,arguments);})(shell);
admLoad=(f=>function(){const was=ADM.busy,r=f.apply(this,arguments);if(!was&&ADM.busy)bgaCount();return r;})(admLoad);
go=(f=>function(v){
  /* the form starts at the page the player came from */
  if((v==='bugs'||v==='admin-bugs')&&S.view!==v&&!KB.busy&&Date.now()-KB.at>6e4){KB.list=null;KB.err='';}
  if(v==='bugs'&&S.view!=='bugs'){if(!/^admin/.test(S.view))BG.from=NAV_PARENT[S.view]||S.view;const fm=bgForm();if(!fm.wset&&!fm.ti&&!fm.x)fm.where=BG.from;BG.sent='';BG.ask='';BG.lerr='';BG.list=null;}
  if(v==='admin-bugs'&&S.view!=='admin-bugs'){BGA.act='';BGA.ask='';BGA.list=null;}
  return f.apply(this,arguments);})(go);
document.addEventListener('input',e=>{
  const t=e.target,id=t&&t.id||'';
  if(id==='bg-ti'){bgForm().ti=t.value.slice(0,120);return;}
  if(id==='bg-x'){const f=bgForm();f.x=t.value.slice(0,3000);const c=document.getElementById('bg-cc');if(c)c.textContent=f.x.length+' / 3000';return;}
  if(t&&t.classList&&t.classList.contains('bga-in'))BGA.dr[t.dataset.id]=t.value;
  if(id==='kb-q'){KB.q=t.value.slice(0,80);const box=document.getElementById('kb-items');if(box)box.innerHTML=kbItems();return;}
  if(id==='kba-ti'){KBA.ti=t.value.slice(0,120);return;}
  if(id==='kba-x'){KBA.x=t.value.slice(0,600);return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if(t.id==='kba-st'){KBA.st=t.value in KB_ST?t.value:'new';return;}
  if(t.id==='bg-where'){const f=bgForm();f.where=t.value;f.wset=true;return;}
  if(t.name==='bg-often'){bgForm().often=t.value in BG_OFTEN?t.value:'always';return;}
  if(t.id==='bg-file'){const f=t.files&&t.files[0];t.value='';if(f)bgShot(f);}
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='bg-form'){e.preventDefault();bgSend();}else if(e.target&&e.target.id==='bga-search'){e.preventDefault();BGA.q=document.getElementById('bga-q').value.trim();BGA.sort=document.getElementById('bga-sort').value;BGA.priority=document.getElementById('bga-priority').value;render();}});
/* a screenshot pasted anywhere on the page, unless it comes with text pasted into a field */
document.addEventListener('paste',e=>{
  if(S.view!=='bugs'||!e.clipboardData)return;
  const items=[...(e.clipboardData.items||[])],img=items.find(i=>i.kind==='file'&&/^image\//.test(i.type));if(!img)return;
  const t=e.target;if(t&&(t.tagName==='TEXTAREA'||t.tagName==='INPUT')&&items.some(i=>i.type==='text/plain'))return;
  e.preventDefault();bgShot(img.getAsFile());
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a.slice(0,3)==='bt-'){btAction(a,el.dataset.id,el.dataset.staff==='1'||a==='bt-save');return;}
  if(a.slice(0,3)==='bg-'){
    if(a==='bg-shot-add'){const f=document.getElementById('bg-file');if(f)f.click();return;}
    if(a==='bg-shot-rm'){if(BG.shot)URL.revokeObjectURL(BG.shot.url);BG.shot=null;render();const b=document.querySelector('[data-act="bg-shot-add"]');if(b)b.focus();return;}
    if(a==='bg-retry'){BG.lerr='';BG.list=null;bgLoad();render();return;}
    if(a==='bg-del'){BG.ask=el.dataset.id;render();return;}
    if(a==='bg-del-no'){BG.ask='';render();return;}
    if(a==='bg-del-yes')bgDelete(el.dataset.id);
    return;
  }
  if(a==='kb-f'){KB.f=el.dataset.f in KB_F?el.dataset.f:'all';render();return;}
  if(a==='kb-retry'){KB.err='';KB.list=null;kbLoad();render();return;}
  if(a.slice(0,4)==='kba-'){
    if(!S.isOwner)return;
    if(a==='kba-from'){const b=(BGA.list||[]).find(x=>x.id===el.dataset.id);if(b){KBA.ti=b.ti;KBA.x='';KBA.st='inv';KBA.act='';render();const i=document.getElementById('kba-ti');if(i){i.focus();if(i.scrollIntoView)i.scrollIntoView({block:'center'});}}return;}
    if(a==='kba-del'){KBA.ask=el.dataset.id;render();return;}
    if(a==='kba-del-no'){KBA.ask='';render();return;}
    kbaAct(a,el.dataset.id,el.dataset.st);return;
  }
  if(a.slice(0,4)!=='bga-'||!S.isOwner)return;
  if(a==='bga-refresh'){bgaLoad();render();return;}
  if(a==='bga-more'){bgaLoad(true);render();return;}
  if(a==='bga-f'){BGA.f=el.dataset.f in BGA_F?el.dataset.f:'open';render();return;}
  if(a==='bga-src'){BGA.src=el.dataset.src in BGA_SRC?el.dataset.src:'all';render();return;}
  if(a==='bga-shot'){bgaShot(el.dataset.id);return;}
  if(a==='bga-del-no'){BGA.ask='';render();return;}
  if(/^bga-(st|link|del|del-yes)$/.test(a))bgaAct(a,el.dataset.id,el.dataset.st);
});

