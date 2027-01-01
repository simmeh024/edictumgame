/* ───── the press office: once an edition, a nation may lean on the editor about a story that mentions it ───── */
const dspPoOf=(n,no)=>{const p=n&&n.dsp&&Array.isArray(n.dsp.p)?n.dsp.p:[];return p.find(e=>Array.isArray(e)&&e[0]===no)||null;};
const dspBuryOk=(no,id,k)=>dspH(no,'bury:'+id+':'+k)%100<DSP_BURY_OK;
function dspPoHTML(E,now){
  const n=S.nation,me=myId();if(!E.live||!n||!n.name||n.npc||S.mode==='readonly'||OBS)return '';
  const mine=E.all.filter(s=>s.who.includes(me)&&!s.fill),used=dspPoOf(n,E.no),md=mdNow(n,now),pc=mdCost(n,'dspPush'),bc=mdCost(n,'dspBury');
  let body;
  if(used){const s=E.all.find(q=>q.k===used[2]),h=s?s.h.replace(/^The story .+? tried to bury: /,''):'a story';
    body=used[1]==='u'?`<p>Today your press office pushed “${esc(h)}”. It is ${esc(s?dspWhere(E,s):'in the paper')}.</p>`
      :dspBuryOk(E.no,me,used[2])?`<p>Today your press office buried “${esc(h)}”. The editor buried it at the back of the paper.</p>`
      :`<p>Today your press office tried to bury “${esc(h)}”. The editor refused, and is printing that you asked.</p>`;
    body+=`<p class="hint">Your press office can lean on the editor again tomorrow.</p>`;}
  else if(!mine.length)body=`<p class="hint">Nothing in today’s paper mentions ${esc(n.name)} yet. Once a day your press office can push a story about you up the paper (${pc} mandate), or try to bury one (${bc} mandate and a little corruption). The editor usually agrees to bury a story, but not always, and then prints that you asked.</p>`;
  else{
    const rows=mine.slice(0,8).map(s=>{const where=dspWhere(E,s),lead=E.lead===s;
      return `<li><span class="dsp-po-h"><b>${esc(s.h)}</b><span class="hint">${esc(cap1(where))}</span></span><span class="dsp-po-b"><button type="button" class="btn ghost small" data-act="dsp-po" data-k="u" data-key="${esc(s.k)}"${lead||md+1e-9<pc?' disabled':''}>Push · ${pc}</button><button type="button" class="btn ghost small" data-act="dsp-po" data-k="b" data-key="${esc(s.k)}"${md+1e-9<bc?' disabled':''}>Bury · ${bc}</button></span></li>`;}).join('');
    body=`<p class="hint">Once a day your press office can lean on the editor about one story that mentions ${esc(n.name)}. Push it up the paper for ${pc} mandate, or try to bury it for ${bc} mandate and a little corruption: the editor usually buries it at the back of the paper, but now and then prints, on the front page, that you asked. You have ${mdFmt(md)} of ${mdCap(n)} mandate.</p><ul class="dsp-po-l">${rows}</ul>`;}
  return `<section class="dsp-po" aria-labelledby="dsp-po-h"><h2 class="dsp-po-t" id="dsp-po-h">Your press office</h2>${S.dspPoMsg?`<p class="err" role="alert">${esc(S.dspPoMsg)}</p>`:''}${body}</section>`;
}
function dspPoAct(kind,key){
  const now=Date.now(),n0=S.nation,me=myId(),today=dspNoOf(now);S.dspPoMsg='';
  if(!n0||!n0.name||S.mode==='readonly'||OBS)return;
  if(dspPoOf(n0,today)){S.dspPoMsg='Your press office has already leaned on the editor today.';render();return;}
  const E=dspEdition(today,now),s=E.all.find(q=>q.k===key&&q.who.includes(me));
  if(!s){S.dspPoMsg='That story is no longer in today’s paper.';render();return;}
  const md=kind==='u'?'dspPush':'dspBury';
  if(!mdOk(n0,md,now)){S.dspPoMsg=mdShort(n0,md,now);render();return;}
  const n=clone(n0);mdSpend(n,md,now);if(kind==='b')applyEffects(n,{corrupt:DSP_BURY_CORRUPT});
  n.dsp=Object.assign({},n.dsp||{});n.dsp.p=((Array.isArray(n.dsp.p)?n.dsp.p:[]).filter(e=>Array.isArray(e)&&e[0]>=today-DSP_BACK)).concat([[today,kind,key,now]]).slice(-10);
  const ok=kind==='b'&&dspBuryOk(today,me,key);
  dspBump(n,kind==='u'?'dsp:push':ok?'dsp:bury':'dsp:buryx',now);
  commit(n);render();
  toast(kind==='u'?'Your press office had a word with the editor. The story moves up the paper.':ok?'The editor agreed to bury it at the back of the paper.':'The editor refused, and is printing that you asked.');
}

/* ───── the Delegate names the paper (functions/civic.js, paper) ───── */
function dspDelegate(){try{const st=asmState(Date.now());return st&&st.D?st.D.id:'';}catch(e){return '';}}
function dspNameHTML(E){
  if(E.frozen||!E.live)return '';
  const P=pressDoc(),me=myId(),isD=S.mode==='world'&&!OBS&&!!me&&dspDelegate()===me,by=P&&P.nm?`Named by ${esc(P.bn||'a Delegate')}, Delegate of the Regional Assembly${P.t?', on '+esc(fmtDate(P.t)):''}.`:'';
  const adm=S.isOwner&&P&&(P.nm||P.mo)?` <button type="button" class="linkish small" data-act="dsp-nm-reset">Reset the name (moderation)</button>`:'';
  if(!isD)return by||adm?`<p class="dsp-named">${by}${adm}</p>`:'';
  const nm=S.dspNm!=null?S.dspNm:(P&&P.nm)||'',mo=S.dspMo!=null?S.dspMo:(P&&P.mo)||'';
  return `<section class="dsp-nmf" aria-labelledby="dsp-nm-h"><h2 class="dsp-sh" id="dsp-nm-h">The Delegate’s privilege</h2>
    <p class="hint">As Delegate of the Regional Assembly you may give ${esc(REG.the)}’s newspaper a name and a motto. Every reader in the region sees them from the next edition on. Leave the name empty to give the paper back its own.</p>
    <form id="dsp-nm-form" class="dsp-adf" novalidate>
      <label class="lbl" for="dsp-nm">Name</label><input class="input" id="dsp-nm" maxlength="${DSP_NM_MAX}" value="${esc(nm)}" placeholder="The Daily Dispatch" autocomplete="off">
      <label class="lbl" for="dsp-mo">Motto</label><input class="input" id="dsp-mo" maxlength="${DSP_MO_MAX}" value="${esc(mo)}" placeholder="All the news that fits" autocomplete="off">
      ${S.dspNmMsg?`<p class="err" role="alert">${esc(S.dspNmMsg)}</p>`:''}
      <div class="row"><button class="btn" type="submit"${S.dspNmBusy?' disabled':''}>Print the new name</button>${by?`<span class="hint">${by}</span>`:''}</div>
    </form>${adm?`<p class="dsp-named">${adm}</p>`:''}</section>`;
}
async function dspNameSave(){
  if(S.dspNmBusy||OBS)return;
  const nm=dspClean(S.dspNm!=null?S.dspNm:(pressDoc()||{}).nm,DSP_NM_MAX),mo=dspClean(S.dspMo!=null?S.dspMo:(pressDoc()||{}).mo,DSP_MO_MAX);
  if(nm&&nm.length<3){S.dspNmMsg='A name for the paper has at least 3 characters.';render();return;}
  if(mo&&!nm){S.dspNmMsg='Give the paper a name before its motto.';render();return;}
  S.dspNmBusy=true;S.dspNmMsg='';render();
  try{
    if(!civicApi)await civicRefresh();if(!civicApi)throw new Error('Reconnect to name the paper.');
    civicInstall(await civicApi.request({op:'paper',name:nm,motto:mo}));
    const m=clone(S.nation);dspBump(m,'dsp:name',Date.now());commit(m);
    S.dspNm=null;S.dspMo=null;pressLoad(true);toast(nm?`From the next edition on, the paper is ${nm}.`:'The paper has its own name back.');
  }catch(e){S.dspNmMsg=(e&&e.message)||'The Assembly could not be reached.';}
  finally{S.dspNmBusy=false;render();}
}

function dspHash(){if(S.view!=='dispatch')return;const today=dspNoOf(Date.now()),R=dspRegShown(),no=Number.isInteger(S.dspNo)&&S.dspNo<today?S.dspNo:0,h='#dispatch'+(R!==REG?'/'+R.id:'')+(no?'/'+no:'');try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
/*@lazy-page pages*/
function dspView(now){
  const n=S.nation,today=dspNoOf(now),me=myId(),hid=dspHidden(),narrow=dspNarrow();
  const V=dspShown(now),{R,away,no}=V,deep=no<today-DSP_BACK,reg=R.id;
  pressLoad(false);
  /* yesterday's paper is filed by whoever reads first; a past edition is shown from its filed copy when there is one.
     Another region's paper only ever comes from its archive, and its newest is looked for again now and then */
  if(today-1>=1)dspFetchPaper(today-1);
  if(away&&V.auto&&today-1>=1)dspFetchPaper(today-1,reg);
  if(no<today)dspFetchPaper(no,reg);
  let E=no<today?dspFrozen(no,reg):null;if(!E&&!deep&&!away)E=dspEdition(no,now);
  const pst=dspPaperState(no,reg);
  S.dspShown=dspShownSig(V,now);dspMarkRead(today);dspFrontCheck(now);
  const cur=dspClean(n.currency,30)||'crown',rgNav=dspRegNav(R);
  const eds=[];for(let k=away?today-1:today;k>=Math.max(1,today-DSP_BACK);k--)eds.push(`<button class="dsp-ed${k===no?' on':''}" id="dsp-ed-${k}" data-act="dsp-ed" data-no="${k}" aria-pressed="${k===no}" title="${dspDate(k)}" aria-label="${k===today?'Today, ':''}${dspDate(k)}">${k===today?'Today':dspShort(k).replace(/ \w+$/,'')}</button>`);
  const back=[];for(let k=today-DSP_BACK-1;k>=Math.max(1,today-DSP_KEEP);k--)back.push(`<option value="${k}"${k===no?' selected':''}>${dspDate(k)}</option>`);
  const backSel=back.length?`<label class="dsp-bk"><span class="lbl">Back issues</span><select id="dsp-bk" class="input"><option value="">${!deep?'Choose a date':away?'The newest on file':'Today'}</option>${back.join('')}</select></label>`:'';
  if(!E){
    const msg=V.none?`No edition of ${R.the}’s newspaper from the past week is on file. An edition is filed once a reader in ${R.the} opens the paper, an hour or more after it goes to press.`
      :pst==='loading'||!pst?'Fetching the edition from the archive…':pst==='err'?'The archive could not be reached. Try again in a minute.'
      :away?`${cap1(R.the)} has no edition of ${dspDate(no)} on file. An edition is filed once a reader in ${R.the} opens the paper in the week after it came out.`
      :`The edition of ${dspDate(no)} was not kept. The archive keeps an edition once a reader has opened the paper in the week after it came out.`;
    return `${rgNav}<div class="dsp-top"><nav class="dsp-eds" aria-label="Editions">${eds.join('')}</nav>${backSel}</div><div class="dsp dsp-arch"><p class="dsp-reg">${esc(cap1(R.the))}</p>${away?'':`<p class="dsp-title">${esc(dspTitle())}</p>`}<p class="hint" role="status">${esc(msg)}</p></div>`;
  }
  /* another region's paper names nations this page does not hold: no links to them, and no pictures (they are drawn from the records) */
  const byId=away?new Map():new Map(allNations().map(x=>[x.id,x])),P=pressDoc(),pic=away?()=>'':dspPic;
  const title=E.frozen?E.title:dspTitle(),motto=E.frozen?(E.motto||''):(P&&P.mo?P.mo:E.motto);
  const price=['one','two','three'][E.price-1]+' '+(E.price===1?cur:plural(cur));
  const mineN=E.frozen?(E.m[me]||0):dspAbout(E,me).length;
  const AD=!away&&no>=today-Math.ceil(DSP_AD_KEEP/DAY)?dspAdsFor(no,now):{ads:[],jokes:[]};
  const ads=AD.ads.filter(a=>!hid.has(a.key)),hidden=AD.ads.length-ads.length,cats=S.dspCat&&DSP_AD_CAT.has(S.dspCat)?S.dspCat:'';
  const allAds=ads.concat(AD.jokes),shown=allAds.filter(a=>!cats||a.c===cats);
  const myLive=dspMyAds(n,now),draft=S.dspDraft||'',M={i:0};
  const live=E.live&&S.mode!=='readonly'&&!OBS;
  /* the classifieds */
  const adHTML=(a,pv)=>{const cat=DSP_AD_CAT.get(a.c),them=!a.me&&!a.joke&&!pv,canWrite=them&&S.mode==='world'&&!OBS&&!!S.nation&&byId.has(a.id);
    const tools=pv?'':a.joke?'<span>House advertisement</span>':a.me?(a.off?'<span class="chip">Removed</span>':E.live?`<button class="linkish small" data-act="dsp-wd" data-id="${esc(a.i)}">Withdraw</button>`:'<span class="chip you">Yours</span>')
      :`${canWrite?`<button class="linkish small" data-act="dsp-reply" data-id="${esc(a.id)}" data-i="${esc(a.i)}">Reply</button>`:''}${S.mode==='world'?`<button class="linkish small" data-act="dsp-report" data-id="${esc(a.id)}" data-i="${esc(a.i)}" aria-label="Report this advertisement from ${esc(a.by)}">Report</button>`:''}<button class="linkish small" data-act="dsp-hide" data-id="${esc(a.key)}" aria-label="Hide this advertisement from ${esc(a.by)}">Hide</button>`;
    return `<li class="dsp-ad${a.me?' mine':''}${a.joke?' house':''}${(pv?a.bx&&a.boxOk:dspBoxed(a))?' boxed':''}${a.off?' off':''}"${pv?' id="dsp-ad-pv"':''}>${cat?`<p class="dsp-ad-c">${esc(cat)}</p>`:''}<p class="dsp-ad-x"${pv?' id="dsp-ad-pv-x"':''}>${esc(a.x)}</p><p class="dsp-ad-by"><span>${esc(a.by)}</span>${tools?`<span class="dsp-ad-tools">${tools}</span>`:''}</p>${a.off?'<p class="dsp-ad-off">The moderators removed this advertisement. Nobody else sees it.</p>':''}</li>`;};
  const catCount=k=>allAds.filter(a=>a.c===k).length;
  const chips=allAds.some(a=>a.c)?`<div class="dsp-cats" role="group" aria-label="Show advertisements from">${[['','All',allAds.length]].concat(DSP_AD_CATS.map(([k,l])=>[k,l,catCount(k)]).filter(c=>c[2]||c[0]===cats)).map(([k,l,c])=>`<button type="button" class="dsp-cat${k===cats?' on':''}" data-act="dsp-cat" data-c="${k}" aria-pressed="${k===cats}">${esc(l)} <span>${c}</span></button>`).join('')}</div>`:'';
  const member=(()=>{try{return shopMember();}catch(e){return false;}})(),acat=DSP_AD_CAT.has(S.dspAdCat)?S.dspAdCat:'sale';
  const pv={x:draft||'Your advertisement, as the readers will see it.',by:n.name,c:acat,bx:!!S.dspBx,boxOk:member,me:1};
  const formOpen=S.dspForm||!!draft;
  const form=!live?(E.live||away?'':`<p class="hint">This edition has gone to press. New advertisements go into today’s paper.</p>`)
    :!formOpen?`<div class="row dsp-adopen"><button type="button" class="btn ghost" data-act="dsp-adopen"${myLive.length>=DSP_AD_MAX?' disabled':''}>Place an advertisement</button><span class="hint">${esc(costText(DSP_AD_COST))} · runs 3 days · ${myLive.length} of ${DSP_AD_MAX} running</span></div>`
    :`${c3Strip(n,now,{compact:true,need:myLive.length<DSP_AD_MAX?DSP_AD_COST:null})}<form class="dsp-adf" id="dsp-ad-form" novalidate>
      <fieldset class="dsp-adc"><legend class="lbl">Section</legend>${DSP_AD_CATS.map(([k,l])=>`<label class="dsp-adc-o"><input type="radio" name="dsp-adc" value="${k}"${k===acat?' checked':''}><span>${esc(l)}</span></label>`).join('')}</fieldset>
      <label class="lbl" for="dsp-ad">Your advertisement</label>
      <textarea class="input" id="dsp-ad" maxlength="${DSP_AD_LEN}" rows="2" placeholder="For sale: one constitution, lightly amended. Offers.">${esc(draft)}</textarea>
      ${member?`<label class="dsp-adbx"><input type="checkbox" id="dsp-ad-bx"${S.dspBx?' checked':''}> <span>Print it boxed <span class="chip">Club</span></span></label><p class="hint">A boxed advertisement stands out on the page, and tells the other players you are a member of the Chancery Club.</p>`
        :`<p class="hint">Members of the Chancery Club can print theirs boxed. <button type="button" class="linkish small" data-act="go" data-v="shop">The Club →</button></p>`}
      <div class="dsp-adpv"><p class="lbl">Preview</p><ul class="dsp-ads one">${adHTML(pv,true)}</ul></div>
      ${S.dspMsg?`<p class="err" role="alert">${esc(S.dspMsg)}</p>`:''}
      <div class="row"><button class="btn" type="submit"${myLive.length>=DSP_AD_MAX?' disabled':''}>Place it for ${esc(costText(DSP_AD_COST))}</button><button type="button" class="btn ghost" data-act="dsp-adclose">Cancel</button><span class="hint"><span id="dsp-ad-n">${draft.length}</span>/${DSP_AD_LEN} characters · runs 3 days · ${myLive.length} of ${DSP_AD_MAX} running</span></div>
    </form>`;
  /* the features: a column on a wide screen, tabs on a phone */
  const F=E.figs,side=S.dspSide&&['view','riddle','forge','dw','wx','figs','stars','fix'].includes(S.dspSide)?S.dspSide:'view',scopes=away?E.scopes:dspScopesFor(E);
  const box=(k,h,id,inner)=>`<section class="dsp-box${narrow&&k===side?' on':''}" id="dsp-p-${k}" aria-labelledby="${id}"${narrow?` role="tabpanel"`:''}><h2 class="dsp-sh" id="${id}">${h}</h2>${inner}</section>`;
  const boxes=[['view','Our view',box('view','Our view','dsp-vw-h',`<h3 class="dsp-vh">${esc(E.view.h)}</h3><p>${esc(E.view.x)}</p>`)],
    ['wx','Weather',box('wx','Weather'+(E.wx.season?' · '+esc(E.wx.season):''),'dsp-wx-h',`<ul class="dsp-list">${E.wx.map(w=>`<li><b>${esc(w.p)}:</b> ${esc(w.c)}. <span class="dsp-deg">${w.d}°</span></li>`).join('')}</ul>`)],
    ['figs','Figures',box('figs','The figures','dsp-fg-h',`<dl class="dsp-figs">${F.rows.map(r=>`<div${r.id===me?' class="mine"':''}><dt>${esc(r.l)}</dt><dd>${r.id&&byId.has(r.id)?(r.id===me?`<b>${esc(r.v)}</b>`:`<button class="linkish" data-act="visit" data-id="${esc(r.id)}">${esc(r.v)}</button>`):esc(r.v)} <span>${esc(r.s)}</span></dd></div>`).join('')}
      <div><dt>Markets</dt><dd>${F.deals?`${F.deals} ${F.deals===1?'trade deal':'trade deals'} signed. `:''}${esc(F.market)}${F.prices?`<span class="dsp-px">${F.prices.map(p=>`${esc(p.r)} ${p.v.toFixed(2)}`).join(' · ')}</span><span class="dsp-px-n">Prices while the edition is open: regional demand against supply, 1.00 is balanced.</span>`:''}</dd></div></dl>`)],
    ['stars','Stars',box('stars','The stars','dsp-hs-h',`<ul class="dsp-list">${scopes.map(s=>`<li${s.id===me?' class="mine"':''}><b>${esc(s.name)}</b> <span class="dsp-sign">${esc(s.sign)}</span> ${esc(s.line)}</li>`).join('')}</ul>`)]];
  /* the riddle of the week, in the reader's own region's live paper */
  if(E.live&&!away){let rh='';try{rh=rdBox(now);}catch(e){}if(rh)boxes.splice(1,0,['riddle','Riddle',box('riddle','Riddle of the week','dsp-rd-h',rh)]);}
  /* spot the forgery (29 November 2026): each reader's own puzzle, in the reader's own region's live paper */
  if(E.live&&!away){let fh='';try{fh=cuFgBox(now);}catch(e){}if(fh)boxes.splice(boxes.findIndex(b=>b[0]==='riddle')+1||1,0,['forge','Forgery',box('forge','Spot the forgery','dsp-fg-h',fh)]);}
  /* the Delegate Watch (29 November 2026): what the chair did lately, in the reader's own region's live paper */
  if(E.live&&!away){let dw='';try{dw=typeof dlWatchHTML==='function'?dlWatchHTML(now):'';}catch(e){}if(dw)boxes.splice(1,0,['dw','Delegate',box('dw','Delegate Watch','dsp-dw-h',dw)]);}
  if(E.fix)boxes.push(['fix','Corrections',box('fix','Corrections','dsp-fx-h',`<p class="dsp-small">${esc(E.fix)}</p>`)]);
  const tabs=narrow?`<div class="dsp-tabs" role="tablist" aria-label="Features">${boxes.map(([k,l])=>`<button type="button" role="tab" class="dsp-tab${k===side?' on':''}" id="dsp-t-${k}" data-act="dsp-side" data-k="${k}" aria-selected="${k===side}" aria-controls="dsp-p-${k}" tabindex="${k===side?0:-1}">${esc(l)}</button>`).join('')}</div>`:'';
  /* sections: all open on a wide screen; on a phone each folds, the first open unless the reader chose */
  const open=S.dspOpen instanceof Set?S.dspOpen:new Set(E.secs.length?[E.secs[0].k]:[]);
  const secHTML=q=>{const shut=narrow&&!open.has(q.k),hd=narrow?`<h2 class="dsp-sh dsp-sec-h" id="dsp-s-${q.k}"><button type="button" class="dsp-sec-t" data-act="dsp-sec" data-k="${q.k}" aria-expanded="${!shut}" aria-controls="dsp-si-${q.k}">${esc(q.l)} <span>${q.st.length===1?'one story':q.st.length+' stories'}</span></button></h2>`:`<h2 class="dsp-sh" id="dsp-s-${q.k}">${esc(q.l)}</h2>`;
    /* a section of two stories or more prints one picture, with its first story that names a nation */
    let pd=q.st.length<2;
    return `<section class="dsp-sec${shut?' shut':''}" aria-labelledby="dsp-s-${q.k}">${hd}<div class="dsp-sec-in" id="dsp-si-${q.k}">${q.st.map(s=>{const p=pd?'':pic(s,'s',byId);if(p)pd=true;return dspStory(s,'h3','',byId,M,p);}).join('')}</div></section>`;};
  /* the bar: every part of the paper, and the stories about you */
  const bar=[['dsp-front','Front page',0]].concat(E.secs.map(q=>['dsp-s-'+q.k,q.l,q.st.length]),[['dsp-side','Features',0],['dsp-cls','Classifieds',shown.filter(a=>!a.joke).length],['dsp-letters','Letters',0]]);
  const leadH=E.lead?dspStory(E.lead,'h2','dsp-lead',byId,M,pic(E.lead,'l',byId)):'',secondH=E.second.map(s=>dspStory(s,'h2','dsp-2nd',byId,M,pic(s,'s',byId))).join('');
  const briefH=E.brief.map(s=>{const m=s.who.includes(me);return `<li${m?` class="mine" id="dsp-m-${M.i++}"`:''}><b>${esc(s.h)}.</b>${m?' <span class="chip you">You</span>':''}</li>`;}).join('');
  const secsH=E.secs.map(secHTML).join('');
  /* the stories about the reader that the edition prints, which You steps through */
  const printed=M.i,mineBtn=printed?`<button type="button" class="dsp-bar-b dsp-bar-me" data-act="dsp-mine" aria-label="Go to the ${printed===1?'story':'stories'} about ${esc(n.name)}">You <span class="dsp-bar-n">${printed}</span></button>`:'';
  const status=E.live?`<i aria-hidden="true"></i>Live edition · updated ${fmtTime(now)}`:E.frozen?'Final edition · from the archive'+(V.auto?' · the newest on file':''):'Final edition';
  return `${rgNav}<div class="dsp-top"><nav class="dsp-eds" aria-label="Editions">${eds.join('')}</nav>${backSel}
    <p class="dsp-live">${status}${mineN?` · ${printed?`<button type="button" class="linkish dsp-live-me" data-act="dsp-mine">`:''}${mineN===1?'one story mentions':mineN+' stories mention'} you${printed?'</button>':''}`:''}${S.isOwner&&E.frozen?` · <button type="button" class="linkish small" data-act="dsp-reprint" data-no="${no}" data-reg="${esc(reg)}">Reprint from the records</button>`:''}</p></div>
  ${live?dspPoHTML(E,now):''}
  <article class="dsp" aria-labelledby="dsp-title">${dspHtDefs()}
    <header class="dsp-mast">
      <div class="dsp-ears"><p class="dsp-ear"><span class="lbl">Weather</span>${E.wx[0]?esc(E.wx[0].p+': '+E.wx[0].c+'.'):''}</p><span class="dsp-dev" aria-hidden="true">${DSP_DEVICE}</span><p class="dsp-ear dsp-ear-r"><span class="lbl">${E.live?'Late edition':'Final edition'}</span>${E.live?'Stories fill in as the day goes on.':'As it went to press at midnight.'}</p></div>
      <p class="dsp-reg"><span>${esc(cap1(R.the))}</span></p>
      <h1 class="dsp-title" id="dsp-title">${esc(title)}</h1>
      ${motto?`<p class="dsp-motto">“${esc(motto)}”</p>`:''}
      <p class="dsp-strip"><span>No. ${E.no}</span><span>${dspDate(E.no)}</span><span>Price: ${esc(price)}</span></p>
    </header>
    <nav class="dsp-bar" aria-label="Parts of the paper">${bar.map(([id,l,c])=>`<button type="button" class="dsp-bar-b" data-act="dsp-jump" data-to="${id}">${esc(l)}${c?` <span class="dsp-bar-n">${c}</span>`:''}</button>`).join('')}${mineBtn}</nav>
    <section class="dsp-front" id="dsp-front" aria-label="Front page">
      <div class="dsp-lead-w">${leadH}</div>
      <aside class="dsp-brief" aria-labelledby="dsp-br-h"><h2 class="dsp-sh" id="dsp-br-h">Today in brief</h2><ul class="dsp-list">${briefH}${E.notes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></aside>
      ${E.second.length?`<div class="dsp-seconds">${secondH}</div>`:''}
    </section>
    <div class="dsp-body">
      <div class="dsp-secs">${secsH}</div>
      <aside class="dsp-side${narrow?' tabbed':''}" id="dsp-side" aria-label="Features">${tabs}${boxes.map(b=>b[2]).join('')}</aside>
    </div>
    <div class="dsp-bottom">
      <section class="dsp-cls" id="dsp-cls" aria-labelledby="dsp-cl-h"><h2 class="dsp-sh" id="dsp-cl-h">Classified advertisements</h2>
        ${chips}
        ${shown.length?`<ul class="dsp-ads">${shown.map(a=>adHTML(a,false)).join('')}</ul>`:`<p class="hint">${away?`The classified advertisements are printed only in the copies sold in ${esc(R.the)}.`:AD.ads.length||AD.jokes.length?'No advertisements in this section today.':'The classified advertisements of this edition are no longer kept.'}</p>`}
        ${hidden?`<p class="hint">${hidden===1?'One advertisement':hidden+' advertisements'} hidden on this device. <button class="linkish small" data-act="dsp-unhide">Show again</button></p>`:''}
        ${form}
      </section>
      <section class="dsp-letters" id="dsp-letters" aria-labelledby="dsp-lt-h"><h2 class="dsp-sh" id="dsp-lt-h">Letters to the editor</h2>${E.letters.map(l=>`<blockquote class="dsp-letter"><p>${esc(l.x)}</p><footer>${esc(l.by)}</footer></blockquote>`).join('')}</section>
    </div>
    ${dspNameHTML(E)}
    <p class="dsp-foot">Written from what the nations of ${esc(R.the)} actually did on ${dspDate(E.no)}, UTC. Every reader in the region gets the same paper.${away?` Today’s edition of ${esc(R.the)} is filed in its archive once it has gone to press.`:''}</p>
  </article>`;
}
VIEWS_EXT.dispatch=now=>dspView(now);
/* what the page shows, to know when to draw it again: the edition (or its filed copy), the press and the archive */
function dspShownSig(V,now){const {no,R,away}=V;return R.id+'#'+no+'|'+(dspFrozen(no,R.id)?'f:':'')+(!away&&no>=dspNoOf(now)-DSP_BACK?dspKey(no,now):'')+'|'+dspSig()+'|'+PRESS.rev+'|'+dspPaperState(no,R.id)+'|'+(SHOP.bx?SHOP.bx.size:0);}

/* ───── posting, answering and hiding advertisements ───── */
function dspPost(){
  const now=Date.now(),n0=S.nation;if(!n0)return;
  const x=dspClean(S.dspDraft,DSP_AD_LEN),c=DSP_AD_CAT.has(S.dspAdCat)?S.dspAdCat:'sale';
  if(x.length<4){S.dspMsg='Write a few words first: at least 4 characters.';render();return;}
  if(dspMyAds(n0,now).length>=DSP_AD_MAX){S.dspMsg=`You already have ${DSP_AD_MAX} advertisements running. Withdraw one, or wait for it to run out.`;render();return;}
  if(((n0.dsp&&n0.dsp.ads)||[]).filter(a=>a.t>now-DAY).length>=DSP_AD_DAY){S.dspMsg=`The advertising desk takes ${DSP_AD_DAY} advertisements a day from each nation. Try again tomorrow.`;render();return;}
  const st=stockNow(n0,now),miss=lacking(DSP_AD_COST,st);
  if(miss.length){S.dspMsg=`An advertisement costs ${costText(DSP_AD_COST)}. You need ${list(miss)} more.`;render();return;}
  let bx=false;try{bx=!!S.dspBx&&shopMember();}catch(e){bx=false;}
  const n=clone(n0);for(const r of RES)st[r]-=DSP_AD_COST[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.dsp=Object.assign({},n.dsp||{});n.dsp.ads=(n.dsp.ads||[]).concat(Object.assign({i:now.toString(36),t:now,x,r:REG.id,c},bx?{bx:1}:{})).slice(-8);
  dspBump(n,'dsp:ad',now);
  commit(n);S.dspDraft='';S.dspMsg='';S.dspNo=null;S.dspForm=false;render();
  /* the first boxed one asks the server to vouch for it (functions/shop.js, adbox) */
  if(bx&&!(SHOP.doc&&SHOP.doc.adbox))shopReq({step:'adbox',on:true}).catch(()=>{});
  toast('Your advertisement is in today’s paper. It runs for three days.');
}
function dspWithdraw(i){
  const now=Date.now(),n0=S.nation;if(!n0||!n0.dsp||!Array.isArray(n0.dsp.ads))return;
  const n=clone(n0),ad=n.dsp.ads.find(a=>a.i===i);if(!ad||ad.e)return;ad.e=now;commit(n);render();toast('Advertisement withdrawn.');
}
/* an answer to an advertisement goes by letter, quoting it */
function dspReply(id,i){
  const x=findNation(id);if(!x||id===myId()||S.mode!=='world'||OBS)return;
  const ad=((x.n.dsp&&x.n.dsp.ads)||[]).find(a=>a.i===i);
  dmSetPeer(id);
  if(!(S.msgDraft||'').trim()&&ad)S.msgDraft=`About your advertisement in ${dspTitle()}: “${dspClean(ad.x,DSP_AD_LEN)}”\n\n`;
  go('messages');const ta=document.getElementById('dm-text');if(ta){ta.focus();try{ta.setSelectionRange(ta.value.length,ta.value.length);}catch(e){}}
}
function dspReport(id,i){
  const x=findNation(id),ad=x&&((x.n.dsp&&x.n.dsp.ads)||[]).find(a=>a.i===i);if(!x||!ad)return;
  Promise.resolve(window.claude&&window.claude.use?window.claude.use('report'):null).then(R=>{if(R)R.open({kind:'post',target:id,post:'ad:'+REG.id+':'+id+':'+i,reg:REG.id,name:x.n.name,x:dspClean(ad.x,DSP_AD_LEN)});else toast('Reporting needs a connection.');});
}
/* jumping about the paper: a folded section opens first */
/* the reader's own choice of open sections, from the first one they open or close: until then the edition shown opens
   its first section, so it starts from what is open on the page */
function dspOpenSet(){if(!(S.dspOpen instanceof Set))S.dspOpen=new Set([...document.querySelectorAll('.dsp-sec:not(.shut) [data-act="dsp-sec"]')].map(b=>b.dataset.k));return S.dspOpen;}
function dspOpenSec(k){const el=document.querySelector(`.dsp-sec [data-k="${k}"]`),sec=el&&el.closest('.dsp-sec');dspOpenSet().add(k);if(sec){sec.classList.remove('shut');el.setAttribute('aria-expanded','true');}}
function dspJump(id){
  const sec=/^dsp-s-(\w+)$/.exec(id);if(sec&&dspNarrow())dspOpenSec(sec[1]);
  const el=document.getElementById(id);if(!el)return;
  if(el.closest('.dsp-sec.shut'))dspOpenSec(el.closest('.dsp-sec').querySelector('[data-k]').dataset.k);
  uxJump(el);el.classList.remove('dsp-hit');void el.offsetWidth;el.classList.add('dsp-hit');setTimeout(()=>el.classList.remove('dsp-hit'),1800);
}
function dspMine(){
  const els=[...document.querySelectorAll('[id^="dsp-m-"]')];if(!els.length)return;
  const i=(Number.isInteger(S.dspMineI)?S.dspMineI:0)%els.length;S.dspMineI=i+1;
  const el=els[i],sec=el.closest('.dsp-sec');if(sec&&sec.classList.contains('shut'))dspOpenSec(sec.querySelector('[data-k]').dataset.k);
  dspJump(el.id);toast(els.length>1?`Story ${i+1} of ${els.length} about ${S.nation?S.nation.name:'you'}.`:`The story about ${S.nation?S.nation.name:'you'}.`);
}
/* the preview follows the draft without drawing the page again */
function dspPreview(){
  const x=document.getElementById('dsp-ad-pv-x'),li=document.getElementById('dsp-ad-pv');if(!x||!li)return;
  x.textContent=(S.dspDraft||'').trim()?S.dspDraft:'Your advertisement, as the readers will see it.';
  let member=false;try{member=shopMember();}catch(e){}li.classList.toggle('boxed',!!S.dspBx&&member);
  const c=li.querySelector('.dsp-ad-c'),l=DSP_AD_CAT.get(S.dspAdCat)||DSP_AD_CAT.get('sale');if(c)c.textContent=l;
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if((a==='go'||a==='nt-go')&&el.dataset.v==='dispatch'){S.dspNo=null;S.dspReg='';S.dspMsg='';S.dspMineI=0;return;}
  if(a==='dsp-ed'){const k=+el.dataset.no;S.dspNo=Number.isInteger(k)?k:null;S.dspMineI=0;render();dspHash();return;}
  if(a==='dsp-open'){const k=+el.dataset.no;S.dspNo=Number.isInteger(k)?k:null;S.dspReg='';S.dspMineI=0;go('dispatch');return;}
  if(a==='dsp-rg'){const d=el.classList.contains('dsp-rg-p')?'.dsp-rg-p':el.classList.contains('dsp-rg-n')?'.dsp-rg-n':'#dsp-rg-sel';dspRegGo(el.dataset.v,d);return;}
  if(a==='dsp-hide'){const h=dspHidden();h.add(el.dataset.id);dspSetHidden(h);render();return;}
  if(a==='dsp-unhide'){dspSetHidden(new Set());render();return;}
  if(a==='dsp-wd'){dspWithdraw(el.dataset.id);return;}
  if(a==='dsp-reply'){dspReply(el.dataset.id,el.dataset.i);return;}
  if(a==='dsp-report'){dspReport(el.dataset.id,el.dataset.i);return;}
  if(a==='dsp-cat'){S.dspCat=el.dataset.c||'';render();const b=document.querySelector(`[data-act="dsp-cat"][data-c="${S.dspCat}"]`);if(b)b.focus();return;}
  if(a==='dsp-adopen'){S.dspForm=true;S.dspMsg='';render();const t=document.getElementById('dsp-ad');if(t)t.focus();return;}
  if(a==='dsp-adclose'){S.dspForm=false;S.dspDraft='';S.dspMsg='';render();const b=document.querySelector('[data-act="dsp-adopen"]');if(b)b.focus();return;}
  if(a==='dsp-jump'){dspJump(el.dataset.to);return;}
  if(a==='dsp-mine'){dspMine();return;}
  if(a==='dsp-sec'){const k=el.dataset.k,sec=el.closest('.dsp-sec'),open=dspOpenSet(),on=!open.has(k);if(on)open.add(k);else open.delete(k);if(sec)sec.classList.toggle('shut',!on);el.setAttribute('aria-expanded',String(on));return;}
  if(a==='dsp-side'){const k=el.dataset.k;S.dspSide=k;const w=document.getElementById('dsp-side');if(w){for(const b of w.querySelectorAll('.dsp-tab')){const on=b.dataset.k===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}for(const p of w.querySelectorAll('.dsp-box'))p.classList.toggle('on',p.id==='dsp-p-'+k);}return;}
  if(a==='dsp-po'){dspPoAct(el.dataset.k,el.dataset.key);return;}
  if(a==='dsp-reprint'){dspReprint(+el.dataset.no,el.dataset.reg);return;}
  if(a==='dsp-nm-reset'){if(!S.isOwner)return;adminRequest({op:'moderate',action:'press_reset',target:REG.id,reason:'Paper name reset from the newspaper'}).then(()=>{pressLoad(true);toast('The paper has its own name back.');},er=>toast((er&&er.message)||'The name could not be reset.'));return;}
});
/* arrow keys move along the feature tabs on a phone */
document.addEventListener('keydown',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('dsp-tab')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...document.querySelectorAll('.dsp-tab')],i=tabs.indexOf(t),j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;e.preventDefault();tabs[j].click();tabs[j].focus();});
document.addEventListener('input',e=>{
  const t=e.target;if(!t)return;
  if(t.id==='dsp-ad'){S.dspDraft=t.value;if(S.dspMsg){S.dspMsg='';const er=t.closest('form')&&t.closest('form').querySelector('.err');if(er)er.remove();}const c=document.getElementById('dsp-ad-n');if(c)c.textContent=String(t.value.length);dspPreview();}
  else if(t.id==='dsp-nm')S.dspNm=t.value;else if(t.id==='dsp-mo')S.dspMo=t.value;
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if(t.name==='dsp-adc'){S.dspAdCat=t.value;dspPreview();}
  else if(t.id==='dsp-ad-bx'){S.dspBx=t.checked;dspPreview();}
  else if(t.id==='dsp-rg-sel'){dspRegGo(t.value,'#dsp-rg-sel');}
  else if(t.id==='dsp-bk'){const k=+t.value;S.dspNo=t.value&&Number.isInteger(k)?k:null;S.dspMineI=0;render();dspHash();const s=document.getElementById('dsp-bk');if(s)s.focus();}
});
document.addEventListener('submit',e=>{
  if(e.target&&e.target.id==='dsp-ad-form'){e.preventDefault();const t=document.getElementById('dsp-ad');if(t)S.dspDraft=t.value;dspPost();}
  else if(e.target&&e.target.id==='dsp-nm-form'){e.preventDefault();dspNameSave();}
});
/* the page follows the region: redraw when the records, the computer nations, the press, the archive or the day move on */
setInterval(()=>{if(!S.nation||S.view!=='dispatch'||S.notifOpen||document.hidden)return;pressLoad(false);const now=Date.now(),today=dspNoOf(now);if(today>1)dspFetchPaper(today-1);const V=dspShown(now);if(V.away&&V.auto&&today>1)dspFetchPaper(today-1,V.R.id);
  const a=document.activeElement;if(a&&/^(dsp-ad|dsp-nm|dsp-mo)$/.test(a.id))return;if(dspShownSig(V,now)!==S.dspShown)render();},10000);

/* ───── saved fields ───── */
NORM_HOOKS.push((n,d)=>{
  const o=d&&d.dsp;if(!o||typeof o!=='object'||Array.isArray(o))return;
  const num=v=>typeof v==='number'&&isFinite(v),lim=Date.now()+6e4,r={};
  if(Array.isArray(o.ads))r.ads=o.ads.filter(a=>a&&typeof a==='object'&&num(a.t)&&a.t>0&&typeof a.x==='string').slice(-8).map(a=>{const q={i:dspClean(a.i,12)||Math.floor(a.t).toString(36),t:Math.min(a.t,lim),x:dspClean(a.x,DSP_AD_LEN),r:typeof a.r==='string'&&REG_BY_ID[a.r]?a.r:'meridian'};if(num(a.e)&&a.e>0)q.e=Math.min(a.e,lim);if(DSP_AD_CAT.has(a.c))q.c=a.c;if(a.bx===1)q.bx=1;return q;}).filter(a=>a.x);
  /* the press office's favours, [edition, 'u'|'b', story key, time] (dspPoAct), and the reading: a streak of days in a
     row (rs, best rb) and the last edition checked for front pages (fq) */
  if(Array.isArray(o.p))r.p=o.p.filter(e=>Array.isArray(e)&&Number.isInteger(e[0])&&e[0]>0&&e[0]<1e6&&(e[1]==='u'||e[1]==='b')&&typeof e[2]==='string'&&e[2].length<=120&&num(e[3])&&e[3]>0).slice(-10).map(e=>[e[0],e[1],e[2],Math.min(e[3],lim)]);
  for(const k of ['rs','rb','fq'])if(Number.isInteger(o[k])&&o[k]>0&&o[k]<1e6)r[k]=o[k];
  if(Array.isArray(o.a))r.a=o.a.filter(e=>Array.isArray(e)&&num(e[0])&&e[0]>0&&typeof e[1]==='string'&&e[1]&&e[1].length<=40&&Number.isInteger(e[2])&&e[2]>=0&&e[2]<12).slice(-40).map(e=>{const q=[Math.min(e[0],lim),e[1],e[2]],fx=typeof e[3]==='string'?dspClean(e[3],240):'';if(fx)q.push(fx);return q;});
  if(Array.isArray(o.c))r.c=o.c.filter(e=>Array.isArray(e)&&Number.isInteger(e[0])&&e[0]>0&&e[0]<1e6&&Number.isInteger(e[1])&&e[1]>=0&&e[1]<=1e4).slice(-10).map(e=>[e[0],e[1]]);
  if(Number.isInteger(o.s)&&o.s>0&&o.s<1e6)r.s=o.s;
  n.dsp=r;
});
/* in every save: keep the first DSP_PER decisions of each of the last nine days, and drop old advertisements.
   An entry keeps its outcome text only once 60 newer decisions could push it out of n.answered. */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  const d=n.dsp=Object.assign({},n.dsp&&typeof n.dsp==='object'&&!Array.isArray(n.dsp)?n.dsp:{}),lo=now-9*DAY,seen=new Set(),by=new Map();
  const ans=Array.isArray(n.answered)?n.answered:[],pos=new Map(ans.map((a,i)=>[a&&a.t+'|'+a.id,i])),risk=ans.length-60;
  const src=(Array.isArray(d.a)?d.a.filter(Array.isArray).map(e=>({t:e[0],id:e[1],o:e[2],fx:typeof e[3]==='string'?e[3]:''})):[]).concat(ans.filter(a=>a&&a.o>=0).map(a=>({t:a.t,id:a.id,o:a.o,fx:''})));
  for(const a of src){if(!(a.t>=lo)||typeof a.id!=='string'||!Number.isInteger(a.o)||a.o<0||a.o>=12)continue;const k=a.t+'|'+a.id;if(seen.has(k))continue;seen.add(k);const no=dspNoOf(a.t);if(!by.has(no))by.set(no,[]);by.get(no).push(a);}
  const keep=[];for(const v of by.values()){v.sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1));keep.push(...v.slice(0,DSP_PER));}
  keep.sort((x,y)=>x.t-y.t);
  d.a=keep.slice(-40).map(a=>{const i=pos.get(a.t+'|'+a.id),fx=a.fx?dspClean(a.fx,240):i!==undefined&&i<risk?dspClean(ans[i].fx,240):'';return fx?[a.t,a.id.slice(0,40),a.o,fx]:[a.t,a.id.slice(0,40),a.o];});
  const cnt=new Map((Array.isArray(d.c)?d.c:[]).filter(e=>Array.isArray(e)&&e[0]>=dspNoOf(lo)).map(e=>[e[0],e[1]]));
  const day=new Map();for(const a of ans)if(a&&a.o>=0&&a.t>=lo){const no=dspNoOf(a.t);day.set(no,(day.get(no)||0)+1);}
  for(const [no,k] of day)cnt.set(no,Math.max(cnt.get(no)||0,k));
  d.c=[...cnt.entries()].sort((x,y)=>x[0]-y[0]).slice(-10);
  if(Array.isArray(d.ads))d.ads=d.ads.filter(a=>a&&a.t>now-DSP_AD_KEEP);
  return [];
});

/* ───── the bell, the Nation page and How to play ───── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||!n.name)return [];
  const today=dspNoOf(now),E=dspLate(today,now),mine=dspAbout(E,myId()),seen=(n.dsp&&n.dsp.s)||0;
  if(!mine.length&&(today-seen<2||now-(n.founded||0)<2*DAY))return [];
  const t=mine.length?Math.min(...mine.map(s=>s.t)):dspStartOf(today);
  return [{t:Math.max(t,dspStartOf(today)),k:'dispatch',kl:dspTitleShort(),txt:mine.length?`Today’s ${dspTitleShort()} is out. ${mine.length===1?'One story mentions':mine.length+' stories mention'} ${n.name}.`:`Today’s ${dspTitleShort()} is out, with ${E.real} ${E.real===1?'story':'stories'} from ${REG.the}.`,go:'dispatch',read:seen>=today}];
});
/* "In the news": the latest story today or yesterday that names this nation */
function dspTzHTML(x,now){
  const today=dspNoOf(now);let hit=null;
  for(const no of [today,today-1]){const s=dspAbout(dspEdition(no,now),x.id).sort((a,b)=>b.t-a.t||b.r-a.r)[0];if(s){hit={s,no};break;}}
  if(!hit)return '';
  return `<section class="section dsp-tz" aria-labelledby="dsp-tz-h"><div class="dsp-tz-in"><p class="eyebrow">In the news · ${esc(dspTitle())}, ${hit.no===today?'today':'yesterday'}</p><h2 class="dsp-tz-h" id="dsp-tz-h">${esc(hit.s.h)}</h2><button class="btn ghost" data-act="dsp-open" data-no="${hit.no}">Read the ${esc(dspTitleShort())}</button></div></section>`;
}
/* whether dspTzHTML would find the editions it reads made already (dspEdition's memo): today's, and yesterday's when
   today's names nobody here */
function dspTzReady(x,now){
  const today=dspNoOf(now),made=no=>{const m=dspMemo.get(no);return !!m&&m.k===dspKey(no,now);};
  return made(today)&&(dspAbout(dspEdition(today,now),x.id).length>0||made(today-1));
}
/* The card is worked out after the page is shown, on the page's first render only (load speed, idea 2, 12 Dec 2026):
   making the two editions it reads took about 0.8 s of a phone's first Nation page. That render leaves an empty slot,
   which an idle moment fills (or removes). Every later render makes the card at once as before, so it never blinks
   out when the page is drawn again. */
let dspTzLate=true,dspTzQ=false;
function dspTzFill(){
  dspTzQ=false;dspTzLate=false;
  const el=document.querySelector('[data-dsp-tz-slot]');if(!el)return;
  let h='';try{if(S.nation)h=dspTzHTML({id:S.uid||'me',n:S.nation,me:true},Date.now());}catch(e){h='';}
  if(h)el.outerHTML=h;else el.remove();
}
NATION_SECTIONS.push(nvTag('overview',(x,now)=>{
  if(dspTzLate&&x&&x.me&&!dspTzReady(x,now)){
    if(!dspTzQ){dspTzQ=true;if(window.requestIdleCallback)requestIdleCallback(dspTzFill,{timeout:3000});else setTimeout(dspTzFill,600);}
    return '<div data-dsp-tz-slot hidden></div>';
  }
  dspTzLate=false;
  return dspTzHTML(x,now);
},'news'));
HELP_EXT.push({k:'dispatch',t:'The Daily Dispatch',body:n=>`<p>${esc(cap1(REG.the))} has a newspaper. A new edition comes out every day at midnight UTC and covers that day: the edicts players decide, wars, peace, alliances, trade, cities, discoveries, the Games, museum finds and honours, the laws the computer nations pass, and news from the Assembly and the intelligence services. Each player’s first ${DSP_PER} decisions of the day make the paper.</p>
  <p>Every reader in the region gets the same paper. Today’s edition fills in as the day goes on. An hour after an edition closes, the first reader to open the paper files it in the archive, and from then on everyone reads that copy; back issues stay on file for ${DSP_KEEP} days. The arrows at the top of the page go round the newspapers of the other regions, read from their archives: the newest edition on file, or the date you pick. The bar under the masthead jumps to each part of the paper, and “You” to each story about your nation; the address of a past edition (#dispatch/ and its number) opens that edition. Stories about your nation carry a “You” marker, and the bell tells you once a day when the paper mentions you, or when you have not read it for two days.</p>
  <p><b>Your press office.</b> Once a day it can lean on the editor about one story in today’s paper that mentions your nation: push it up the paper for ${MD_COST.dspPush||2} mandate, or try to bury it for ${MD_COST.dspBury||3} mandate and ${DSP_BURY_CORRUPT} points of corruption. The editor buries a story at the back of the paper about two times in three; otherwise the paper prints, on the front page, that you asked.</p>
  <p><b>Classified advertisements</b> cost ${esc(costText(DSP_AD_COST))} and run for 3 days, in a section of your choice (${DSP_AD_CATS.map(c=>c[1].toLowerCase()).join(', ')}). You can have ${DSP_AD_MAX} running at a time and place ${DSP_AD_DAY} a day, ${DSP_AD_LEN} characters each, signed with your nation’s name. Members of the Chancery Club can print theirs boxed. Answer one with Reply, which starts a letter to the advertiser. Anyone can hide an advertisement on their own device, and Report sends it to the moderators, who can remove it for everyone.</p>
  <p><b>The paper’s name.</b> The Delegate of the Regional Assembly may give the paper a new name and motto, once every six hours; they appear from the next edition on.</p>${n?`<p class="help-go"><button class="linkish small" data-act="go" data-v="dispatch">Read the Dispatch →</button></p>`:''}`});
/* ───────── Round 10, A: rivers and lakes ─────────
   Rivers run along hex edges, from vertex to vertex, the way they do in most hex strategy games. That
   reads well (the river never hides the glyphs, cities and capitals at hex centres) and it makes the
   rules exact: an attack crosses a river when the edge between the two hexes is a river edge, and every
   hex on either bank is a river hex. A vertex is the top (2i) or bottom (2i+1) corner of hex i.
   Heights per hex come from the distance to the coast, the terrain and a smooth noise of valleys. The
   corners are flooded from the sea in order of height (a priority flood); each corner drains to the corner
   that reached it first, so water never runs uphill, depressions fill, tributaries join and no two rivers
   cross. Rain gathers down that tree; edges with enough water become streams (close up), rivers (middle
   zoom) and the named main stems (always), which climb on to the highest ground of their basin. Lakes sit
   where a river pools on flat land, or as tarns at mountain sources: water drawn inside land hexes, and
   MAP.T never changes. Everything comes from the original terrain (MAP_T0), the coast distance, the region
   id and a stable per-cell key: made once, as an idle job of short steps after load, or at once when a
   battle, a tip or the panel needs it.
   API for other features:
     RIVERS() → {list, lakes, at, lake, lakeAt, crossing(a,b), stream(a,b), bonus}, or null for a moment after load
       while the network is being made in idle time (the maps redraw when it is ready); RIVERS(true) makes it at once
       list[k] = {id, name, kind:'main'|'river'|'stream', cls 3|2|1, parent, verts, pts [[x,y] map units,
                 upstream first], w [width per edge, map units], bk [the two bank hexes of each edge], cells (bank
                 hexes, downstream order), len, acc}; the names players give are on them after rvSync(T)
       lakes[k] = {id, name, cells, x, y, path (Path2D, map units), loop (outline points), river, tarn}
       at: Map(cell → river id, the most important river on its banks; streams included)
       lake: Set of lake hexes; lakeAt: Map(cell → lake id)
       crossing(a,b): the id of the river (not a stream) on the edge between neighbouring hexes a and b, or null
     riverName(id), lakeName(id), riverOf(cell) → river or null, rvBridges(T) → bridges standing now */
const RV_FAM={meridian:'en',sunkenkingdoms:'en',longvalley:'en',greywater:'en',silentmoors:'nen',stormwrack:'nen',driftlands:'cor',scatteredcrown:'ir',
  frostmarch:'no',northernpale:'ru',wildwood:'de',highcrags:'de',ambershallows:'nl',emberisles:'fr',gilded:'it',mistral:'it',obsidianrim:'gr',
  saffron:'ar',hollow:'west',ashen:'vol',ironsteppe:'mo',verdantbasin:'tu',coralreach:'po',lanterncoast:'sea',jadeterraces:'sea',cloudspine:'ti',
  cedarshore:'en',inlandseas:'en',thornwood:'ru',turquoise:'ar',cypressbayou:'fr',rumcays:'en',jaguarhighlands:'tu',acaciaplains:'sea',condorheights:'tu',
  redoutback:'west',windward:'tu',australice:'en',
  birchlands:'ru',storiedrealms:'en',sardinecoast:'tu',peacockhills:'sea',vanillacoast:'fr',fernlands:'en'};
/* name patterns: % is the root; a leading - glues a suffix to it */
const RV_PAT={
  en:{r:['the River %','the %','the %','the % Water'],l:['Lake %','% Mere','% Water'],x:['the Saltwater','the Blackwater','the Stillwater','the Whitewater','the Swale','the Coldwater']},
  nen:{r:['the % Beck','the % Water','the River %','the %'],l:['% Tarn','Loch %','% Mere'],x:['the Blackwater','the Greywater','the Saltburn']},
  cor:{r:['the River %','the %','the %'],l:['Lake %','Pol %']},
  ir:{r:['the River %','the %','the Owen%'],l:['Lough %','Lough %','Lake %']},
  no:{r:['the -elva','the -a','the River %'],l:['-vatn','Lake %']},
  ru:{r:['the -ka','the -a','the River %'],l:['Lake %','-järvi']},
  de:{r:['the -bach','the -ach','the River %'],l:['the -see','Lake %']},
  nl:{r:['the %','the -stroom','the % Vaart'],l:['the -meer','Lake %']},
  fr:{r:['the %','the River %'],l:['Lac %','Lake %']},
  it:{r:['the %','the River %','the Fiume %'],l:['Lago %','Lake %']},
  gr:{r:['the %','the River %','the -os'],l:['Lake %','Limni %']},
  ar:{r:['the Wadi %','the %','the Wadi %'],l:['Lake %','the % Pools']},
  west:{r:['% Creek','the % River','the % Fork'],l:['% Lake','Lake %']},
  vol:{r:['the %','the River %'],l:['Lake %','% Crater Lake']},
  mo:{r:['the % Gol','the %'],l:['% Nuur','Lake %']},
  tu:{r:['the Rio %','the %'],l:['Lake %','the % Lagoon']},
  po:{r:['the Vai-','the %','the %'],l:['Lake %','Roto-']},
  sea:{r:['the %','the River %'],l:['Lake %','Lake %']},
  ti:{r:['the % Tsangpo','the % Chu'],l:['% Tso','Lake %']}
};
const RV_STOP=new Set('mill office claim forty busted flush nugget nine seven sixteen central junction moving chamber winter summer camp paddock palace floor threshing the of and great little old new saint port isle isles island islands point cape bay grand grande major minor upper lower north south east west outer inner city flats hill rocks rock keys shoals coast reach rest teeth plain plains lands land isola île les la le del della di de du das der van holy royal royale mount mesa erg horn heel toe neck docklands country downs flats expanse shelf spur ridge massif rise buttes great'.split(' '));
const RV_VOW='aeiouyàáâäãåæèéêëìíîïòóôöõøùúûü';
function rvCorpus(R){
  const w=[],add=s=>{for(const x of String(s||'').split(/[\s\-’'.]+/))if(x)w.push(x.toLowerCase());};
  if(R.id==='meridian'){LAND_NAMES.forEach(add);(R.outer||[]).forEach(add);NPCS_MER.forEach(n=>{add(n.name);add(n.capital);});for(const k of Object.keys(NPC_CITY_DEF))(NPC_CITY_DEF[k].names||[]).forEach(add);}
  else{(R.lands||[]).forEach(add);for(const n of R.npcs||[]){add(n.name);add(n.capital);((n.cities&&n.cities.names)||[]).forEach(add);}}
  return [...new Set(w.filter(x=>x.length>=4&&!RV_STOP.has(x)&&/^[a-zà-ÿ]+$/.test(x)))];
}
function rvSyl(word){
  const v=c=>RV_VOW.includes(c),out=[];let i=0;const n=word.length;
  while(i<n){let s='';while(i<n&&!v(word[i]))s+=word[i++];while(i<n&&v(word[i]))s+=word[i++];
    let j=i;while(j<n&&!v(word[j]))j++;const run=j-i;
    if(j>=n){s+=word.slice(i);i=n;}else if(run>=2){s+=word.slice(i,j-1);i=j-1;}
    out.push(s);}
  return out;
}
/* roots in the region's own sound: a clipped place name, or the start of one name and the end of another */
const RV_EN=new Set('bank bay bell black bluff bob brook burn cliff clove cove crag cut dale deep dock down fell field ford gate glen goo hall harbour head high hill hold hole holm home hull iron keel kett kettle lake land lane last ledge les lock long low man marsh mead mere mill moor moss mouth ness north nut over pal pen pep pool port pro prove pud reed reef ridge rock rook rut sac salt sand scar sea ship shore side smoke south spit spring stack steep still stone strap tide tor tow tower town vale vine wall ward water weir well west wick wind wood yard'.split(' '));
const RV_BAD=/arse|shit|piss|fart|cock|dick|cunt|twat|wank|slut|fag|nig|cum|poo|bum|crap|anus|rape|porn|sex|^ass|ass$|tit|turd|puke|butt|nazi|hell$|damn/;
const RV_END=new Set('ll rr nn ss rn rd rk nd nt st th sh ch ck lm lk rm rt ng ff gh ld lt mb mp sk rg rl rs ns ts ft lv rv sl'.split(' '));
/* roots in the region's own sound: a clipped place name, or the start of one name and the end of another */
function rvRoots(R,rand,count){
  const words=rvCorpus(R),syl=words.map(rvSyl).filter(a=>a.length),seen=new Set(words),out=[],V=RV_VOW,isV=c=>V.includes(c);
  const ok=r=>{if(r.length<4||r.length>8||seen.has(r)||RV_EN.has(r)||RV_BAD.test(r)||/(.)\1\1/.test(r))return false;
    let run=0,mx=0,vow=0;for(const c of r){if(isV(c)){run=0;vow++;}else{run++;if(run>mx)mx=run;}}if(!vow||mx>3)return false;
    let k=r.length;while(k>0&&!isV(r[k-1]))k--;const tail=r.slice(k);return tail.length<2||(tail.length===2&&RV_END.has(tail));};
  for(let t=0;out.length<count&&t<count*30&&syl.length;t++){
    const a=syl[Math.floor(rand()*syl.length)],b=syl[Math.floor(rand()*syl.length)],m=rand();let r;
    if(m<0.4&&a.length>=2)r=a.slice(0,a.length>=3&&rand()<0.5?2:1).join('');
    else r=a[0]+b[b.length-1];
    if(r.endsWith('e')&&r.length>4&&!isV(r[r.length-2])&&rand()<0.5)r=r.slice(0,-1);
    if(!ok(r))continue;seen.add(r);out.push(r);
  }
  return out;
}
const rvCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function rvFill(p,root){
  const isV=c=>RV_VOW.includes(c),i=p.indexOf('-');
  if(i>=0){const rest=p.slice(i+1),suf=rest.split(' ')[0],after=rest.slice(suf.length),pre=p.slice(0,i);let r=root;
    if(!suf){const px=pre.trim().split(' ').pop().toLowerCase();if(r.startsWith(px))return 'the '+rvCap(r);return pre+r.toLowerCase()+after;}
    if(isV(suf[0])&&isV(r[r.length-1]))r=r.slice(0,-1);
    return pre+rvCap(r+suf)+after;}
  const k=p.indexOf('%');return p.slice(0,k)+(k>0&&/[A-Za-z]/.test(p[k-1])?root.toLowerCase():rvCap(root))+p.slice(k+1);
}
/* corners of a hex grid: corner v is the top (2i) or bottom (2i+1) corner of hex i. rvCorner gives its
   three hexes (k 0..2); its three edges lead to the corners in VN, and edge k runs between hex
   rvEdgeP(v,k) and that hex's neighbour in direction rvEdgeD(v,k). Small top-level functions, so the
   loops over 64,000 corners stay fast. */
function rvCorner(nb,v,k){const i=v>>1;return k?nb[i*6+(v&1?k:k+3)]:i;}
function rvEdgeP(nb,v,k){return k<2?v>>1:nb[(v>>1)*6+(v&1?1:4)];}
function rvEdgeD(v,k){return v&1?k+1:k===2?0:k+4;}
function rvVerts(G){const nb=G.nbr;return {V:2*G.N,VN:null,H:(v,k)=>rvCorner(nb,v,k),P:(v,k)=>rvEdgeP(nb,v,k),D:rvEdgeD};}
const rvVX=(G,v)=>G.cx[v>>1],rvVY=(G,v)=>G.cy[v>>1]+(v&1?HEX_R:-HEX_R);
function rvHash(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x27d4eb2f,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return (h>>>0)/4294967296;}
/* value noise on a lattice of sx × sy hexes */
function rvLat(COLS,ROWS,sx,sy,o){const nx=Math.ceil(COLS/sx)+2,ny=Math.ceil(ROWS/sy)+2,a=new Float32Array(nx*ny);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)a[y*nx+x]=rvHash(x*374761393+y*668265263,o);return {a,nx,sx,sy};}
function rvNoise(L,c,r){const x=c/L.sx,y=r/L.sy,ix=x|0,iy=y|0,tx=x-ix,ty=y-iy,fx=tx*tx*(3-2*tx),fy=ty*ty*(3-2*ty),o=iy*L.nx+ix,A=L.a,a=A[o],b=A[o+1],e=A[o+L.nx],d=A[o+L.nx+1];return a+(b-a)*fx+(e-a)*fy+(a-b-e+d)*fx*fy;}
/* heights per hex: the slope to the sea (the distance to the coast), terrain, a smooth noise for valleys
   and a little grain from a stable per-hex key */
function rvHeights(G,T,seed,hb,i0,i1){
  const {N,COLS,ROWS}=G,leg=G.leg,L0=rvLat(COLS,ROWS,19,14,3+seed),L1=rvLat(COLS,ROWS,8,6.5,1+seed),L2=rvLat(COLS,ROWS,3.5,2.8,2+seed);hb=hb||new Float32Array(N);
  for(let i=i0||0,e=i1||N;i<e;i++){const t=T[i];if(t<2)continue;const c=i%COLS,r=(i/COLS)|0;
    const cd=Math.max(0,G.coast[i]);hb[i]=(t===4?3:t===3?1.3:0)+3.5*rvNoise(L0,c,r)+3*rvNoise(L1,c,r)+1.1*rvNoise(L2,c,r)+0.35*rvHash(leg&&leg[i]>=0?leg[i]:(G.chart&&G.chart[i]>=0?G.chart[i]:i)+1048576,seed)+0.4*Math.min(cd,10)+0.2*Math.max(0,cd-10);}
  return hb;
}
/* corners with 3 land hexes are inland (2), with 2 land and 1 sea a coast where a river may end (1);
   VN their neighbours, le a bit for each edge that runs between two land hexes */
function rvCorners0(G){const V=2*G.N;return {V,kind:new Int8Array(V),hv:new Float32Array(V),hq:new Int32Array(V),VN:new Int32Array(V*3).fill(-1),le:new Uint8Array(V)};}
function rvCorners1(G,T,hb,C,v0,v1){
  const nb=G.nbr,{kind,hv,hq,VN}=C;
  for(let v=v0;v<v1;v++){const i=v>>1,o=v*3,a=nb[i*6+(v&1?1:4)],b=nb[i*6+(v&1?2:5)];if(a<0||b<0)continue;
    const ti=T[i]>=2,ta=T[a]>=2,tb=T[b]>=2,l=(ti?1:0)+(ta?1:0)+(tb?1:0);if(l<2)continue;
    const x=((ti?hb[i]:0)+(ta?hb[a]:0)+(tb?hb[b]:0))/l;kind[v]=l===3?2:1;hv[v]=x;hq[v]=Math.round(16*x);
    VN[o]=2*a+(v&1?0:1);VN[o+1]=2*b+(v&1?0:1);const L=nb[a*6+(v&1?2:5)];if(L>=0)VN[o+2]=2*L+(v&1?0:1);}
}
function rvCorners2(G,T,C,v0,v1){
  const nb=G.nbr,{kind,VN,le}=C;
  for(let v=v0;v<v1;v++){if(!kind[v])continue;for(let k=0;k<3;k++){const w=VN[v*3+k];if(w<0||!kind[w])continue;const p=rvEdgeP(nb,v,k),q=nb[p*6+rvEdgeD(v,k)];if(q>=0&&T[p]>=2&&T[q]>=2)le[v]|=1<<k;}}
}
/* filled from the sea in order of height (a priority flood): each corner drains to the corner that
   reached it first, so water never runs uphill and pools fill to their brim */
function rvFlood(C){
  const {V,kind,hq,VN,le}=C;
  const dist=new Int32Array(V).fill(-1),par=new Int32Array(V).fill(-1),pk=new Int8Array(V).fill(-1),ord=new Int32Array(V);let no=0;
  const head=new Int32Array(256).fill(-1),nxt=new Int32Array(V);let cnt=0,lo=2147483647;
  for(let v=0;v<V;v++)if(kind[v]===1){const h=hq[v];dist[v]=h;nxt[v]=head[h&255];head[h&255]=v;cnt++;if(h<lo)lo=h;}
  for(let d=lo;cnt>0;d++){const b=d&255;while(head[b]>=0){const u=head[b];head[b]=nxt[u];cnt--;ord[no++]=u;
      for(let k=0;k<3;k++){if(!(le[u]>>k&1))continue;const w=VN[u*3+k];if(dist[w]>=0)continue;
        const h=hq[w],f=d+1+(Math.imul(w,0x9e3779b1)>>>28),nd=h>d+255?d+255:h>f?h:f;dist[w]=nd;par[w]=u;pk[w]=k;nxt[w]=head[nd&255];head[nd&255]=w;cnt++;}}}
  return {dist,par,pk,ord,no};
}
/* rain gathers downhill (snowmelt feeds cold mountains); bc is each corner's wettest upstream corner */
function rvRain(G,T,C,F,Rw,cold){
  const {V,hv}=C,{par,ord,no}=F,nb=G.nbr,acc=new Float32Array(V),bc=new Int32Array(V).fill(-1);
  /* and top: the highest ground upstream of each corner, so main rivers rise in the hills */
  const top=new Int32Array(V),dep=new Int32Array(V),dist=F.dist;
  for(let j=no-1;j>=0;j--){const v=ord[j];let r=Rw*(0.75+0.22*hv[v]);
    if(cold){let m=0;for(let k=0;k<3;k++){const h=rvCorner(nb,v,k);if(h>=0&&T[h]===4)m++;}r+=0.45*m;}
    acc[v]+=r;if(dist[v]>top[v])top[v]=dist[v];dep[v]=bc[v]>=0?dep[bc[v]]+1:1;const p=par[v];if(p>=0){acc[p]+=acc[v];const b=bc[p];if(b<0||acc[v]>acc[b])bc[p]=v;if(top[v]>top[p])top[p]=top[v];}}
  return {acc,bc,top,dep};
}
/* the whole network for one region: G is a grid with T (the original terrain), R the region */
function rvGen(G,R,opt){const it=rvGenIt(G,R,opt);for(;;){const r=it.next();if(r.done)return r.value;}}
function rvAssemble(X,R){const it=rvAssembleIt(X,R);for(;;){const r=it.next();if(r.done)return r.value;}}
/* the same as a sequence of steps of a few milliseconds each, for an idle job (yield marks a step) */
function* rvGenIt(G,R,opt){
  opt=opt||{};const t0=performance.now();
  const {nbr}=G,T=G.T,seed=hash('rivers:'+R.id),geo=R.geo;
  const wn=clamp((geo.wet+0.9)/1.85,0,1),lat0=Math.max(Math.abs(geo.lat[0]),Math.abs(geo.lat[1])),cold=26-(lat0-22)*0.42<6;
  const VV=rvVerts(G),hb=new Float32Array(G.N),Q=8192;for(let i=0;i<G.N;i+=Q){rvHeights(G,T,seed,hb,i,Math.min(G.N,i+Q));yield;}
  const Cn=rvCorners0(G),{V,kind,VN}=Cn;VV.VN=VN;for(let v=0;v<V;v+=2*Q){rvCorners1(G,T,hb,Cn,v,Math.min(V,v+2*Q));yield;}
  for(let v=0;v<V;v+=2*Q){rvCorners2(G,T,Cn,v,Math.min(V,v+2*Q));yield;}
  const F=rvFlood(Cn),{dist,par,pk,ord,no}=F;yield;
  const {acc,bc,top,dep}=rvRain(G,T,Cn,F,0.55+0.65*wn,cold);yield;
  /* systems by the water at their mouths; the largest get names, and set the thresholds for the rest,
     so that a region of small islands still has its rivers */
  const mouths=[];for(let j=0;j<no;j++){const v=ord[j];if(kind[v]!==1||par[v]>=0)continue;const c=bc[v];if(c>=0&&acc[c]>=6)mouths.push(v);}
  mouths.sort((a,b)=>acc[bc[b]]-acc[bc[a]]||a-b);
  const K=clamp(Math.round(6+8*wn),6,14),KM=K-Math.floor(K/4),cls=new Int8Array(V),seg=new Int32Array(V).fill(-1),segs=[];
  /* a segment: a chain of edges upstream from its end, along the wettest child */
  const climbLen=v=>v>=0?dep[v]:0;
  const big0=mouths.filter(m=>climbLen(bc[m])>=7),aK=big0.length?acc[bc[big0[Math.min(KM,big0.length)-1]]]:20;
  /* rivers (seen from middle zoom) cover a share of the land that grows with the rain: the threshold is
     read off a histogram of the water on every edge */
  const bins=new Int32Array(96);for(let j=0;j<no;j++){const v=ord[j];if(par[v]<0)continue;bins[Math.min(95,Math.max(0,Math.floor(Math.log2(acc[v]+1)*8)))]++;}
  let cum=0,bq=95;const want=no/2*(0.05+0.11*wn);for(;bq>0;bq--){cum+=bins[bq];if(cum>=want)break;}
  const Tt=opt.Tt||clamp(Math.round(Math.max(2**(bq/8)-1,aK*0.3)),14,400),Ts=opt.Ts||Math.round(Tt*0.4);
  const up=(v,c)=>{if(c!==3||acc[v]>=Tt)return bc[v];let b=-1;for(let k=0;k<3;k++){const w=VN[v*3+k];if(w>=0&&par[w]===v&&(b<0||top[w]>top[b]))b=w;}return b;};
  const build=(end,first,c,parent,minAcc)=>{const verts=[end];let v=first;
    while(v>=0&&seg[v]<0&&(acc[v]>=minAcc||c===3)){verts.push(v);seg[v]=segs.length;cls[v]=c;v=up(v,c);}
    if(verts.length<2)return -1;verts.reverse();const id=segs.length;segs.push({id,cls:c,parent,verts,end});return id;};
  /* every sizeable landmass gets its own main river first, then the wettest of the rest */
  let named=0;const mainIds=[],first=[],taken=new Set(),compOf=m=>{for(let k=0;k<3;k++){const h=VV.H(m,k);if(h>=0&&T[h]>=2&&G.comp)return G.comp[h];}return -1;};
  for(const m of big0){const k=compOf(m);if(k<0||taken.has(k)||!G.comps||!G.comps[k]||G.comps[k].size<140)continue;taken.add(k);first.push(m);}
  const KX=Math.min(K,Math.max(KM,first.length));
  for(const m of first.slice(0,KX).concat(mouths)){const c=bc[m];if(seg[c]>=0||(acc[c]<Tt&&named>=KX))continue;
    const big=named<KX&&climbLen(c)>=7;const id=build(m,c,big?3:2,-1,big?0:Tt);if(id<0)continue;if(big){named++;mainIds.push(id);}}
  yield;
  /* tributaries of rivers, then streams of anything */
  for(let s=0;s<segs.length;s++){const S0=segs[s];for(let j=0;j<S0.verts.length;j++){const u=S0.verts[j];
      for(let k=0;k<3;k++){const w=VN[u*3+k];if(w<0||par[w]!==u||seg[w]>=0)continue;
        if(acc[w]>=Tt)build(u,w,2,s,Tt);}}}
  for(let j=0;j<no;j++){const v=ord[j];if(seg[v]>=0||acc[v]<Ts||par[v]<0)continue;build(par[v],v,1,seg[par[v]],Ts);}
  const t1=performance.now();
  return {G,VV,kind,dist,par,pk,acc,bc,cls,seg,segs,mouths,K,named,mainIds,Tt,Ts,wn,seed,ms:t1-t0};
}
/* lake outline: soft lobes round the lake's hexes, sampled as a closed loop (map units) */
function rvLakeLoop(G,cells,cx,cy,rad,pull,sd){
  const lobes=cells.map(h=>[G.cx[h]+(cx-G.cx[h])*pull,G.cy[h]+(cy-G.cy[h])*pull]),n=30,pts=[],ph=rvHash(sd,3)*6.28,ph2=rvHash(sd,5)*6.28;
  for(let j=0;j<n;j++){const a=j/n*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);let r=0;
    for(const [lx,ly] of lobes){const ox=lx-cx,oy=ly-cy,b=ox*dx+oy*dy,c=ox*ox+oy*oy-rad*rad,D=b*b-c;if(D>=0)r=Math.max(r,b+Math.sqrt(D));}
    r*=1+0.07*Math.sin(3*a+ph)+0.045*Math.sin(5*a+ph2);pts.push(cx+dx*r,cy+dy*r);}
  return pts;
}
function rvLoopPath(pts,k,cx,cy){const p=new Path2D(),n=pts.length/2,X=j=>cx+(pts[(j%n)*2]-cx)*k,Y=j=>cy+(pts[(j%n)*2+1]-cy)*k;
  p.moveTo((X(0)+X(1))/2,(Y(0)+Y(1))/2);for(let j=1;j<=n;j++)p.quadraticCurveTo(X(j),Y(j),(X(j)+X(j+1))/2,(Y(j)+Y(j+1))/2);p.closePath();return p;}
/* names, widths, banks, crossings, lakes and the food bonus for one generated network */
function* rvAssembleIt(X,R){
  const {G,VV,acc,par,pk,segs,seed}=X,{N,nbr}=G,T=G.T,geo=R.geo,wn=X.wn;
  const wOf=a=>Math.min(4.2,0.45+0.17*Math.sqrt(a)),E6=new Int32Array(N*6),atI=new Int32Array(N).fill(-1),atW=new Float32Array(N),bank=new Int8Array(N),stamp=new Int32Array(N).fill(-1);
  const list=segs.map(sg=>{
    const vs=sg.verts,pts=[],w=[],cells=[],eh=[],bk=[];
    for(let j=0;j<vs.length;j++){const v=vs[j];pts.push([rvVX(G,v),rvVY(G,v)]);if(j===vs.length-1)break;
      const u=par[v],k=pk[v],p=rvEdgeP(nbr,u,k),d=rvEdgeD(u,k),q=nbr[p*6+d],sc=sg.cls*1e5+acc[v];w.push(wOf(acc[v]));eh.push(p*6+d);bk.push(p,q);
      E6[p*6+d]=E6[q*6+(d+3)%6]=sg.id+1;
      for(let z=0;z<2;z++){const h=z?q:p;if(stamp[h]!==sg.id){stamp[h]=sg.id;cells.push(h);}if(sc>atW[h]){atW[h]=sc;atI[h]=sg.id;}if(sg.cls>bank[h])bank[h]=sg.cls;}}
    return {id:sg.id,name:'',kind:sg.cls===3?'main':sg.cls===2?'river':'stream',cls:sg.cls,parent:sg.parent,verts:vs,pts,w,eh,bk,cells,len:vs.length-1,acc:acc[vs[vs.length-2]]||0,end:sg.end,mouth:sg.parent<0};
  });
  yield;
  /* drawn smoother than the corners it follows: two passes of a 1-2-1 average, ends fixed */
  for(const r of list){const P=r.pts,n=P.length;for(let it=0;it<2;it++){let px=P[0][0],py=P[0][1];for(let j=1;j<n-1;j++){const cx=P[j][0],cy=P[j][1];P[j][0]=(px+2*cx+P[j+1][0])/4;P[j][1]=(py+2*cy+P[j+1][1])/4;px=cx;py=cy;}}}
  /* the last point: out into the sea at a mouth, onto the parent's curve at a confluence */
  for(const r of list){const e=r.end,L=r.pts.length;
    if(r.mouth){let sh=-1;for(let k=0;k<3;k++){const h=VV.H(e,k);if(h>=0&&T[h]<2)sh=h;}if(sh>=0){const [x,y]=r.pts[L-1];r.tail=[x+(G.cx[sh]-x)*0.45,y+(G.cy[sh]-y)*0.45];}continue;}
    const P=list[r.parent];if(!P)continue;const j=P.verts.indexOf(e);if(j<=0||j>=P.verts.length-1)continue;
    const a=P.pts[j-1],b=P.pts[j],c=P.pts[j+1];r.pts[L-1]=[0.125*a[0]+0.75*b[0]+0.125*c[0],0.125*a[1]+0.75*b[1]+0.125*c[1]];}
  yield;
  /* lakes: pools on flat stretches of rivers, tarns at mountain sources */
  const nearA=new Uint8Array(N);for(const c of Object.values(G.npcLoc||{})){nearA[c]=1;for(let d=0;d<6;d++){const j=nbr[c*6+d];if(j>=0)nearA[j]=1;}}const near=h=>nearA[h]===1;
  const nL=clamp(Math.round(1.5+2.5*wn+1.5*geo.relief),2,6),nTarn=Math.round(nL*(geo.relief>=0.5?0.4:0.2)),cand=[];
  for(const r of list){if(r.cls<2)continue;const vs=r.verts;
    for(let j=1;j<vs.length-4;j++){const u=vs[j],hs=rvHash(u,seed+7);if(hs<0.6||X.kind[u]!==2)continue;let ok=true,flat=0;for(let k=0;k<3;k++){const h=VV.H(u,k);if(T[h]>=4||near(h)){ok=false;break;}if(T[h]===2)flat++;}if(!ok)continue;
      cand.push({t:'pool',u,r:r.id,sc:hs+(r.cls===3?0.35:0)+(flat===3?0.25:0)+0.2*Math.min(1,acc[u]/200)});}
    if(r.cls===3){const u=vs[0];let h=-1,m=0;for(let k=0;k<3;k++){const q=VV.H(u,k);if(q>=0&&T[q]>=3&&!near(q)&&(h<0||T[q]>T[h]))h=q;if(q>=0&&T[q]===4)m++;}
      if(h>=0)cand.push({t:'tarn',u,h,r:r.id,sc:rvHash(u,seed+11)+0.3*m});}}
  cand.sort((a,b)=>b.sc-a.sc);
  const lakes=[],lake=new Set(),lakeAt=new Map(),far=(x,y)=>lakes.every(l=>Math.hypot(l.x-x,l.y-y)>12*HEX_W);let tarns=0;
  for(const c of cand){if(lakes.length>=nL)break;if(c.t==='tarn'&&tarns>=nTarn)continue;if(c.t==='pool'&&lakes.length-tarns>=nL-nTarn&&tarns<nTarn)continue;
    let cells,x,y,rad,pull;const vx=rvVX(G,c.u),vy=rvVY(G,c.u);
    if(c.t==='tarn'){cells=[c.h];x=G.cx[c.h]+(vx-G.cx[c.h])*0.42;y=G.cy[c.h]+(vy-G.cy[c.h])*0.42;rad=HEX_R*0.56;pull=0;}
    else{const m=rvHash(c.u,seed+13),k=pk[c.u],u2=par[c.u],p=VV.P(u2,k),q=nbr[p*6+VV.D(u2,k)];
      if(m<0.3){cells=[p,q];x=(rvVX(G,c.u)+rvVX(G,u2))/2;y=(rvVY(G,c.u)+rvVY(G,u2))/2;}
      else{cells=[VV.H(c.u,0),VV.H(c.u,1),VV.H(c.u,2)];x=vx;y=vy;
        if(m>0.8){let o=-1;for(let j=0;j<3;j++){const h=VV.H(u2,j);if(h>=0&&!cells.includes(h))o=h;}if(o>=0&&T[o]>=2&&T[o]<4&&!near(o)){cells.push(o);x=(vx+rvVX(G,u2))/2;y=(vy+rvVY(G,u2))/2;}}}
      rad=HEX_R*(cells.length===2?0.68:0.7);pull=cells.length===2?0.5:0.56;}
    if(!far(x,y)||cells.some(h=>lake.has(h)))continue;
    const id=lakes.length;lakes.push({id,name:'',cells,x,y,loop:rvLakeLoop(G,cells,x,y,rad,pull,c.u^seed),river:c.r,tarn:c.t==='tarn'});if(c.t==='tarn')tarns++;
    for(const h of cells){lake.add(h);lakeAt.set(h,id);}}
  yield;
  /* names: the largest main stems, a few long tributaries, every lake */
  const fam=RV_PAT[RV_FAM[R.id]||'en'],nameRnd=rng(seed^0x2545f491),roots=rvRoots(R,nameRnd,36),used=new Set();let ri=0,xi=0;
  const pick=(pats,isR)=>{for(let t=0;t<12;t++){let nm;if(isR&&fam.x&&xi<2&&nameRnd()<0.1){nm=fam.x[Math.floor(nameRnd()*fam.x.length)];xi++;}
      else{if(ri>=roots.length)break;const pt=pats[Math.floor(nameRnd()*pats.length)],rt=roots[ri++];if(pt.includes('-')&&rt.length>7)continue;nm=rvFill(pt,rt);}
      if(!used.has(nm)){used.add(nm);return nm;}}return '';};
  const mains=list.filter(r=>r.cls===3),nt=Math.max(0,X.K-mains.length),tribs=list.filter(r=>r.cls===2&&r.len>=6).sort((a,b)=>((list[b.parent]||{}).cls===3&&b.len>=9)-((list[a.parent]||{}).cls===3&&a.len>=9)||b.acc-a.acc).slice(0,nt);
  for(const r of mains.concat(tribs))r.name=pick(fam.r,true);
  for(const L of lakes)L.name=pick(fam.l,false);
  /* fertile valleys: rivers and lakes add food */
  const bonus=new Float32Array(N);
  for(let i=0;i<N;i++){const b=bank[i],t=T[i];if(t<2)continue;let v=b>=2?(t===2?1:t===3?0.5:0):0;if(lake.has(i))v=Math.max(v,1);bonus[i]=v;}
  const at=new Map();for(let i=0;i<N;i++)if(atI[i]>=0)at.set(i,atI[i]);
  return {list,lakes,at,lake,lakeAt,E6,bonus,bank,R};
}
/* The rivers of a region that grew (the frontier, 19 Nov 2026). Made afresh on the wider grid, the charted map's rivers
   came out elsewhere: the flood breaks its ties by a corner's number, and the thresholds and the main rivers are counted
   over the whole map, so the larger grid moved nearly every river (about one edge in seven stayed a river) and the
   names, valleys, lakes and crossings with them (players' report, 20 Nov 2026: "river names reset"). The charted map's
   rivers are made on the charted map, as every page made them before (rvChartOf), and the frontier's new land keeps
   the rivers the wider grid gives it; rvJoin puts the two together on the wider grid. The new land lies across open
   sea from the charted coast, so no river runs from one into the other. */
function* rvChartIt(G){
  const oc=CHART_COLS,or=CHART_ROWS,NC=G.COLS,G0=genGeom(oc,or),T=new Uint8Array(G0.N),leg=G.leg?new Int32Array(G0.N):null;
  for(let r=0;r<or;r++){T.set(G.T.subarray(r*NC,r*NC+oc),r*oc);if(leg)leg.set(G.leg.subarray(r*NC,r*NC+oc),r*oc);}
  const npcLoc={};for(const id of Object.keys(G.npcLoc||{})){const i=G.npcLoc[id],r=(i/NC)|0,c=i%NC;if(c<oc&&r<or)npcLoc[id]=r*oc+c;}
  yield;return {...G0,T,...genComps(G0,T,()=>{}),npcLoc,leg,chart:null};
}
function rvChartOf(G){const it=rvChartIt(G);for(;;){const r=it.next();if(r.done)return r.value;}}
/* A (the wider grid's own network) and A0 (the charted map's), joined on the wider grid: the charted map's rivers and
   lakes first, under the numbers they had, then the new land's. fz: each charted river the wider grid had made, by its
   key (rvKey), to the river now running most nearly where it ran, for the names given on it while it was on the map. */
function rvJoin(G,A,A0){const it=rvJoinIt(G,A,A0);for(;;){const r=it.next();if(r.done)return r.value;}}
function* rvJoinIt(G,A,A0){
  const oc=CHART_COLS,NC=G.COLS,N=G.N,ch=G.chart,fc=k=>((k/oc)|0)*NC+k%oc,fv=v=>2*fc(v>>1)+(v&1);
  const list=A0.list.map(r=>({...r,verts:r.verts.map(fv),end:fv(r.end),eh:r.eh.map(e=>fc((e/6)|0)*6+e%6),bk:r.bk.map(fc),cells:r.cells.map(fc)}));
  const idA=new Map();for(const r of A.list)if(ch[r.cells[0]]<0){idA.set(r.id,list.length);list.push({...r,id:list.length});}
  for(let k=A0.list.length;k<list.length;k++){const r=list[k];r.parent=idA.has(r.parent)?idA.get(r.parent):-1;}
  const E6=new Int32Array(N*6);for(const r of list)for(let j=0;j<r.len;j++){const e=r.eh[j];E6[e]=E6[r.bk[2*j+1]*6+(e%6+3)%6]=r.id+1;}
  yield;
  /* the banks, the valleys and each hex's river: the charted map's on its hexes, the wider grid's on the new land */
  const bank=Int8Array.from(A.bank),bonus=Float32Array.from(A.bonus),id=new Int32Array(N).fill(-1),at=new Map();
  for(const [c,k] of A.at)if(ch[c]<0&&idA.has(k))id[c]=idA.get(k);
  for(let r=0;r<A0.bank.length/oc;r++){bank.set(A0.bank.subarray(r*oc,(r+1)*oc),r*NC);bonus.set(A0.bonus.subarray(r*oc,(r+1)*oc),r*NC);}
  for(const [k,v] of A0.at)id[fc(k)]=v;
  for(let i=0;i<N;i++)if(id[i]>=0)at.set(i,id[i]);
  const lakes=A0.lakes.map(L=>({...L,cells:L.cells.map(fc)}));
  for(const L of A.lakes)if(ch[L.cells[0]]<0)lakes.push({...L,id:lakes.length,river:idA.has(L.river)?idA.get(L.river):-1});
  const lake=new Set(),lakeAt=new Map();for(const L of lakes)for(const h of L.cells){lake.add(h);lakeAt.set(h,L.id);}
  yield;
  /* by its edges that are a river's edges now, then its banks that are a river's banks, then the hexes beside them */
  const fz=new Map(),nb=G.nbr;
  for(const r of A.list){if(ch[r.cells[0]]<0)continue;const n=new Map(),add=(k,w)=>{if(k>=0)n.set(k,(n.get(k)||0)+w);};
    for(let j=0;j<r.len;j++)add(E6[r.eh[j]]-1,4);
    for(const c of r.cells){add(id[c],2);for(let d=0;d<6;d++){const q=nb[c*6+d];if(q>=0)add(id[q],1);}}
    let best=-1,bn=0;for(const [k,s] of n)if(s>bn||(s===bn&&k<best)){best=k;bn=s;}
    if(best>=0)fz.set(r.verts[r.verts.length-2],best);}
  yield;
  /* the wider grid named the new land's rivers and lakes from the same list as the charted map's, so a few carry a name
     a charted river or lake has: those get names of their own, from more of the region's roots */
  const R=A.R,taken=new Set();for(let k=0;k<A0.list.length;k++)if(list[k].name)taken.add(list[k].name);for(let k=0;k<A0.lakes.length;k++)if(lakes[k].name)taken.add(lakes[k].name);
  const dup=list.slice(A0.list.length).concat(lakes.slice(A0.lakes.length)).filter(x=>x.name&&taken.has(x.name));
  if(dup.length){for(const x of list.concat(lakes))if(x.name)taken.add(x.name);
    const fam=RV_PAT[RV_FAM[R.id]||'en'],rnd=rng(hash('rivers:'+R.id+':join')),roots=rvRoots(R,rnd,48+4*dup.length);let ri=0;
    for(const x of dup){const pats=x.cls?fam.r:fam.l;x.name='';
      while(ri<roots.length){const pt=pats[Math.floor(rnd()*pats.length)],rt=roots[ri++];if(pt.includes('-')&&rt.length>7)continue;const nm=rvFill(pt,rt);if(!taken.has(nm)){taken.add(nm);x.name=nm;break;}}}}
  return {list,lakes,at,lake,lakeAt,E6,bonus,bank,R,fz};
}
/* The rivers of the Southern Reaches (4 Dec 2026). The old map's network is made on the old map (its first FRONT_ROWS rows,
   rvFrontIt) exactly as every page made it before, so not one river, lake, valley or name on it moves; the new land's
   rivers are made on the whole grid with the old map's land laid under the sea (so it takes none of the new land's
   main rivers), and rvSouthIt puts them after the old map's, under new numbers. A hex keeps its number on the taller
   grid, and so do a river's corners and edges (counted from the hex), so the old network needs no moving at all. */
function* rvFrontIt(G){
  const NC=G.COLS,fr=FRONT_ROWS,G5=genGeom(NC,fr),n=G5.N,T=G.T.slice(0,n),leg=G.leg?G.leg.slice(0,n):null,chart=G.chart?G.chart.slice(0,n):null;
  const npcLoc={};for(const id of Object.keys(G.npcLoc||{})){const i=G.npcLoc[id];if(i>=0&&i<n)npcLoc[id]=i;}
  yield;return {...G5,T,...genComps(G5,T,()=>{}),npcLoc,leg,chart};
}
function* rvSouthIt(G,J,A){
  const N=G.N,n5=FRONT_N,list=J.list.slice(),lakes=J.lakes.slice(),idA=new Map();
  for(const r of A.list)if(r.cells.length&&r.cells[0]>=n5){idA.set(r.id,list.length);list.push({...r,id:list.length});}
  for(let k=J.list.length;k<list.length;k++){const r=list[k];r.parent=idA.has(r.parent)?idA.get(r.parent):-1;}
  const E6=new Int32Array(N*6);E6.set(J.E6);for(let k=J.list.length;k<list.length;k++){const r=list[k];for(let j=0;j<r.len;j++){const e=r.eh[j];E6[e]=E6[r.bk[2*j+1]*6+(e%6+3)%6]=r.id+1;}}
  yield;
  const bank=new Int8Array(N),bonus=new Float32Array(N);bank.set(J.bank);bonus.set(J.bonus);bank.set(A.bank.subarray(n5),n5);bonus.set(A.bonus.subarray(n5),n5);
  const at=new Map(J.at);for(const [c,k] of A.at)if(c>=n5&&idA.has(k))at.set(c,idA.get(k));
  for(const L of A.lakes)if(L.cells[0]>=n5)lakes.push({...L,id:lakes.length,river:idA.has(L.river)?idA.get(L.river):-1});
  const lake=new Set(),lakeAt=new Map();for(const L of lakes)for(const h of L.cells){lake.add(h);lakeAt.set(h,L.id);}
  /* the new land's rivers and lakes were named from the same list as the old map's: a name already taken gets one of its own */
  const R=J.R,taken=new Set();for(let k=0;k<J.list.length;k++)if(list[k].name)taken.add(list[k].name);for(let k=0;k<J.lakes.length;k++)if(lakes[k].name)taken.add(lakes[k].name);
  const dup=list.slice(J.list.length).concat(lakes.slice(J.lakes.length)).filter(x=>x.name&&taken.has(x.name));
  if(dup.length){for(const x of list.concat(lakes))if(x.name)taken.add(x.name);
    const fam=RV_PAT[RV_FAM[R.id]||'en'],rnd=rng(hash('rivers:'+R.id+':south')),roots=rvRoots(R,rnd,64+4*dup.length);let ri=0;
    for(const x of dup){const pats=x.cls?fam.r:fam.l;x.name='';
      while(ri<roots.length){const pt=pats[Math.floor(rnd()*pats.length)],rt=roots[ri++];if(pt.includes('-')&&rt.length>7)continue;const nm=rvFill(pt,rt);if(!taken.has(nm)){taken.add(nm);x.name=nm;break;}}}}
  const o={list,lakes,at,lake,lakeAt,E6,bonus,bank,R};if(J.fz)o.fz=J.fz;return o;
}
/* this region's network, made once from the original terrain: lazily, in an idle moment after load or
   the first time anything asks (the map, a battle, a tip), so the page loads no slower */
let RV=null,RVAPI=null,rvTried=false,rvJob=null,rvWork=0,rvSlices=0,rvLong=0,rvSteps=[];
function* rvBuildIt(G,R){
  if(G.ROWS>FRONT_ROWS){
    /* the Southern Reaches: the old map's network as it always was, then the new land's (rvSouthIt) */
    const G5=yield* rvFrontIt(G);const J=yield* rvBuild5It(G5,R);yield;
    const TS=G.T.slice();TS.fill(0,0,FRONT_N);const XS=yield* rvGenIt({...G,T:TS},R);const AS=yield* rvAssembleIt(XS,R);yield;
    const S=yield* rvSouthIt(G,J,AS);S.X=J.X;return S;}
  return yield* rvBuild5It(G,R);}
function* rvBuild5It(G,R){const X=yield* rvGenIt(G,R);const A=yield* rvAssembleIt(X,R);A.X=X;if(!G.chart)return A;
  /* a region that grew: the charted map's rivers made on the charted map (rvChartOf, rvJoin) */
  const G0=yield* rvChartIt(G);yield;const X0=yield* rvGenIt(G0,R);const A0=yield* rvAssembleIt(X0,R);yield;
  const J=yield* rvJoinIt(G,A,A0);J.X=X;return J;}
/* Kept between visits (2026-11-23). The network is the same on every page of a region until the code that makes it or
   the region's map changes, yet each page made it afresh, and at once: the bell and the cities' figures ask for it
   before the first page shows, which cost a phone about half a second of every load. A network made here is kept in
   this browser's IndexedDB (edictum-cache, beside the relief: rvStore) under rvCacheKey(): the fingerprint of the code
   that makes it (RV_SIG, which build.py works out from the source of this section, rvBuildIt and the map's own
   generators, so a change to any of them makes a new key) and of everything it is made from (the region, and checksums
   of the terrain, coasts, landmasses and computer capitals it reads). src/stub.js reads it while the game's scripts
   download (window.__edictum.rv); rvRun takes it, whole, only when its key is this page's, and otherwise makes the
   network as before and keeps it for the next page. A source run unbuilt (the tests' cuts) has RV_SIG ''. */
const RV_SIG=/*RV_SIG*/'';
function rvSum(a){if(!a)return '-';let h=2166136261;for(let i=0;i<a.length;i++)h=Math.imul(h^(a[i]|0),16777619);return (h>>>0).toString(36)+'.'+a.length;}
let rvCK=null;
function rvCacheKey(){
  if(rvCK)return rvCK;const M=MAP;let reg='';try{reg=hash(JSON.stringify(REG)).toString(36);}catch(e){}
  return rvCK=['rv1',RV_SIG,REG.id,M.N,M.COLS,M.ROWS,CHART_COLS+'x'+CHART_ROWS,rvSum(MAP_T0),rvSum(M.coast),rvSum(M.leg),rvSum(M.chart),rvSum(M.comp),
    (M.comps||[]).map(c=>c.size).join('.'),hash(JSON.stringify(M.npcLoc||{})).toString(36),reg].join('|');
}
/* the network kept by an earlier page, if it is this page's: what rvAssemble (or rvJoin) gave, as it gave it */
function rvCached(){
  const E=window.__edictum,c=E&&E.rv;if(E)E.rv=null;const N=MAP.N;
  if(!c||c.k!==rvCacheKey()||!Array.isArray(c.list)||!Array.isArray(c.lakes)||!(c.at instanceof Map)||!(c.lake instanceof Set)||!(c.lakeAt instanceof Map)||
    !(c.E6 instanceof Int32Array)||c.E6.length!==N*6||!(c.bonus instanceof Float32Array)||c.bonus.length!==N||!(c.bank instanceof Int8Array)||c.bank.length!==N)return null;
  const A={list:c.list,lakes:c.lakes,at:c.at,lake:c.lake,lakeAt:c.lakeAt,E6:c.E6,bonus:c.bonus,bank:c.bank,R:REG};if(c.fz instanceof Map)A.fz=c.fz;return A;
}
/* a copy taken at once (rvFinish goes on to add the names' keys and the lakes' outlines to the network), kept when the
   database is ready; the region it is for goes in localStorage, so the stub knows which to read */
function rvStore(A){
  if(typeof structuredClone!=='function'||!window.indexedDB)return;let v;
  try{v=structuredClone({k:rvCacheKey(),list:A.list,lakes:A.lakes,at:A.at,lake:A.lake,lakeAt:A.lakeAt,E6:A.E6,bonus:A.bonus,bank:A.bank,...(A.fz?{fz:A.fz}:{})});}catch(e){return;}
  rlfDB().then(db=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,'rv:'+REG.id);t.oncomplete=()=>{try{localStorage.setItem('edictum.rv',REG.id);}catch(e){}};}).catch(()=>{});
}
/* run the job for about `budget` ms (0: to the end); a job of 40 to 60 ms in all (twice that in a region that grew,
   which makes the charted map's rivers as well), in steps of under 15. A network kept by an earlier page is taken
   instead when there is one (rvCached): A.cached is then how long taking it took, in ms */
function rvRun(budget){
  if(rvTried)return RV;
  if(!rvJob){const t0=performance.now(),C=rvCached();if(C){rvTried=true;C.ms=0;C.slices=0;C.longest=0;C.steps=[];C.cached=+(performance.now()-t0).toFixed(1);rvFinish(C);return RV;}
    rvJob=rvBuildIt({...MAP,T:MAP_T0},REG);}
  const t0=performance.now();let A=null;
  try{for(;;){const ts=performance.now(),r=rvJob.next();rvSteps.push(+(performance.now()-ts).toFixed(1));if(r.done){A=r.value;break;}if(budget&&performance.now()-t0>budget)break;}}catch(e){rvJob=null;rvTried=true;return null;}
  const dt=performance.now()-t0;rvWork+=dt;rvSlices++;if(dt>rvLong)rvLong=dt;if(!A)return null;rvJob=null;rvTried=true;A.ms=rvWork;A.slices=rvSlices;A.longest=rvLong;A.steps=rvSteps;rvStore(A);rvFinish(A);return RV;
}
function rvData(){return rvTried?RV:rvRun(0);}
let rvQ=false;
function rvIdle(){rvQ=false;if(rvTried)return;rvRun(4);if(!rvTried){rvQ=true;setTimeout(rvIdle,0);}}
/* for drawing: the network if it is ready, otherwise the job is hurried along and the maps redraw when it is done */
function rvReady(){if(rvTried)return RV;if(!rvQ){rvQ=true;setTimeout(rvIdle,0);}return null;}
function rvFinish(A){
  RV=A;setTimeout(redrawMaps,0);
  /* a copy the stub reads too late for this page is not needed */
  const E=window.__edictum;if(E){E.rv=null;E.rvDone=true;}
  /* fertile valleys: the food bonus becomes part of each hex's yield, so the economy, the cities and the hex panel see it */
  for(let i=0;i<MAP.N;i++)if(RV.bonus[i])CELL_RES.food[i]+=RV.bonus[i]*FOOD_LAND;
  econMemo.v=null;cityMemo.v=null;
  for(const L of RV.lakes)L.path=rvLoopPath(L.loop,1,L.x,L.y);
  /* the names the map made, kept apart from the ones players give (rvSync), and each river's key */
  RV.byKey=new Map();for(const r of RV.list){r.name0=r.name;r.by=null;RV.byKey.set(rvKey(r),r.id);}
  /* a name given on a river of the wider grid's own making (rvJoin's fz: 19 to 20 Nov 2026) goes on the river that runs
     most nearly where that one did */
  if(RV.fz)for(const [k,id] of RV.fz)if(!RV.byKey.has(k))RV.byKey.set(k,id);
  RVAPI={list:RV.list,lakes:RV.lakes,at:RV.at,lake:RV.lake,lakeAt:RV.lakeAt,bonus:RV.bonus,
    crossing:(a,b)=>{const id=rvEdge(a,b);return id>=0&&RV.list[id].cls>=2?id:null;},
    stream:(a,b)=>{const id=rvEdge(a,b);return id>=0?id:null;}};
}
/* prewarmed for a player with a nation only; a visitor's front page has no map (rvReady and rvData make it on demand) */
if(window.requestIdleCallback)requestIdleCallback(()=>{if(!rvQ&&S.nation)rvIdle();},{timeout:1500});else setTimeout(()=>{if(!rvQ&&S.nation)rvIdle();},400);
function rvEdge(a,b){if(!rvData()||a<0||b<0)return -1;for(let d=0;d<6;d++)if(MAP.nbr[a*6+d]===b)return RV.E6[a*6+d]-1;return -1;}
/* RIVERS(): the network, or null for the moment after load while it is being made (the maps redraw when
   it is ready); RIVERS(true) makes it at once */
function RIVERS(now){if(now)rvData();else rvReady();return RVAPI;}
function riverOf(cell){if(!rvData())return null;const id=RV.at.get(cell);return id===undefined?null:RV.list[id];}
/* a river's name, or how to speak of an unnamed one: “a tributary of the Ostra”, “a stream” */
function rvLabel(r){
  if(!r)return '';if(r.name)return r.name;
  let p=RV.list[r.parent],k=0;while(p&&!p.name&&k++<40)p=RV.list[p.parent];
  return r.cls>=2?(p?'a tributary of '+p.name:'an unnamed river'):(p?'a stream that feeds '+p.name:'a stream');
}

/* River names chosen by players. Every nation that holds a stretch of a river or stream may give it a name of its
   own, which goes on the stretches in its land, so a river shared by several nations can carry a different name in
   each. A stretch is an edge of the river's course with the nation's land on both banks, or on one bank with
   unclaimed land across the water. The nation holding most of a river (more than half the hexes on its banks) names
   it across the region: its name is the river's name everywhere but on the stretches other nations have named.
   The names are kept in each namer's own record, n.rvn = [{r: region, v: key, n: name, t: when}], the key being the
   river's lowest corner (the one just above its mouth or the river it feeds), and they follow the land: lose your
   stretches and your name goes with them, and comes back with them. A hidden nation's names are not shown.
   After rvSync(T), each river has: name (its name across the region), by (who gave that name, or null: the map's
   own), name0 (the map's own name, '' if none), nm (Map nation id → name, of every name that shows), and sn / sb
   (per edge of its course, the name there and who gave it; null while every edge carries the river's own name). */
const RVN_MAX=40,RVN_LEN=32;
/* until when a name given since the frontier gives way to the same name the nation gave another river before it (rvSync):
   the day and a half the charted rivers were away (19 to 21 Nov 2026), and a day for tabs left open on that build */
const RVN_FZ_TO=Date.UTC(2026,10,22);
/* a name as names are compared: without a leading “the”, in nameFold's letters */
const rvFold=v=>nameFold(String(v||'').replace(/^the\s+/i,''));
function rvKey(r){return r.verts[r.verts.length-2];}
function rvHeld(T,r,i){let k=0;for(const c of r.cells)if(T.owner[c]===i)k++;return k;}
/* who holds edge j of a river: the nation on both banks, or on one bank with unclaimed land across; -1 if nobody */
function rvEdgeHolder(T,r,j){const a=T.owner[r.bk[2*j]],b=T.owner[r.bk[2*j+1]];return a===b?(a>=0?a:-1):a<0?b:b<0?a:-1;}
function rvStretch(T,r,i){let k=0;for(let j=0;j<r.len;j++)if(rvEdgeHolder(T,r,j)===i)k++;return k;}
function rvMost(T,r,i){return i!==undefined&&i>=0&&r.cells.length>0&&rvHeld(T,r,i)*2>r.cells.length;}
NORM_HOOKS.push((n,d)=>{
  const a=Array.isArray(d.rvn)?d.rvn:[],seen=new Map();
  for(const e of a){if(!e||typeof e!=='object'||typeof e.r!=='string'||!REG_BY_ID[e.r]||!Number.isInteger(e.v)||e.v<0)continue;
    const nm=c3CleanName(e.n,RVN_LEN);if(nm.length<2)continue;const k=e.r+':'+e.v;seen.delete(k);seen.set(k,{r:e.r,v:e.v,n:nm,t:typeof e.t==='number'&&isFinite(e.t)?e.t:0});}
  const out=[...seen.values()].slice(-RVN_MAX);if(out.length)n.rvn=out;else delete n.rvn;
});
/* the names players gave, put on the rivers for the land as it stands in T (memoised: T is the same object while
   the land is unchanged, and saves arrive as new S.nation / S.world objects) */
let rvNmK=null;
function rvSync(T){
  if(!RV||!T||!T.list||!T.owner)return;const K=rvNmK;
  if(K&&K[0]===T&&K[1]===S.nation&&K[2]===S.world&&K[3]===HIDN.w&&K[4]===RV)return;
  rvNmK=[T,S.nation,S.world,HIDN.w,RV];
  for(const r of RV.list){r.name=r.name0;r.by=null;r.nm=null;r.sn=null;r.sb=null;}
  const want=new Map();
  T.list.forEach((x,i)=>{if(x.npc||x.hid||!x.n||!Array.isArray(x.n.rvn))return;
    /* a name given on a river the wider grid had made (19 to 20 Nov 2026, rvJoin) goes on the river now running most
       nearly where that one ran, unless the nation has named that river itself, or gives the same name to another. And a
       name given since the frontier that the nation had given another river before it (while the old names were not
       shown) stays with the river it was given first. */
    const es=x.n.rvn.filter(e=>e&&e.r===REG.id&&RV.byKey.has(e.v)),own=e=>rvKey(RV.list[RV.byKey.get(e.v)])===e.v;
    const mine=new Set(es.filter(own).map(e=>rvFold(e.n))),pre=new Map();
    for(const e of es)if(own(e)&&!(e.t>=FRONT_AT)){const f=rvFold(e.n);if(!pre.has(f))pre.set(f,new Set());pre.get(f).add(RV.byKey.get(e.v));}
    for(const e of es){const id=RV.byKey.get(e.v),d=own(e),f=rvFold(e.n);if(!d&&mine.has(f))continue;if(e.t>=FRONT_AT&&e.t<RVN_FZ_TO&&pre.has(f)&&!pre.get(f).has(id))continue;
      let a=want.get(id);if(!a)want.set(id,a=new Map());
      const o=a.get(i),t=typeof e.t==='number'?e.t:0;if(!o||d>o.d||(d===o.d&&t>=o.t))a.set(i,{n:e.n,t,d});}});
  for(const [id,a0] of want){const a=new Map([...a0].map(([i,o])=>[i,o.n]));const r=RV.list[id],hold=new Set();for(let j=0;j<r.len;j++){const h=rvEdgeHolder(T,r,j);if(h>=0)hold.add(h);}
    let maj=-1;for(const i of a.keys())if(rvMost(T,r,i)){maj=i;break;}
    const nm=new Map();for(const [i,n] of a)if(i===maj||hold.has(i))nm.set(i,n);if(!nm.size)continue;
    if(maj>=0){r.name=nm.get(maj);r.by=T.list[maj].id;}
    const sn=new Array(r.len),sb=new Array(r.len);let own=false;
    for(let j=0;j<r.len;j++){const h=rvEdgeHolder(T,r,j),mine=h>=0&&h!==maj&&nm.has(h);sn[j]=mine?nm.get(h):r.name;sb[j]=mine?T.list[h].id:r.by;if(mine)own=true;}
    if(own){r.sn=sn;r.sb=sb;}
    r.nm=new Map([...nm].map(([i,n])=>[T.list[i].id,n]));}
}
/* the name a river has at one of its bank hexes, and who gave it: a stretch's own name where the hex is on one */
function rvAt(r,c){
  if(!r)return {nm:'',by:null};if(!r.sn||c==null||c<0)return {nm:r.name,by:r.by};
  let j0=-1;for(let j=0;j<r.len;j++){if(r.bk[2*j]!==c&&r.bk[2*j+1]!==c)continue;if(j0<0)j0=j;if(r.sb[j]!==r.by){j0=j;break;}}
  return j0<0?{nm:r.name,by:r.by}:{nm:r.sn[j0],by:r.sb[j0]};
}
function rvNameAt(r,c){return rvAt(r,c).nm;}
/* rvLabel, but for a place: what the river is called at hex c */
function rvLabelAt(r,c){const nm=rvNameAt(r,c);return nm||rvLabel(r);}
/* the stretches of a river's drawn course (point indices a..b of n) that carry one name, and who gave it */
function rvParts(r,n){
  if(!r.sn)return [{a:0,b:n-1,nm:r.name,by:r.by}];
  const out=[];for(let j=0;j<r.len;j++){const nm=r.sn[j],by=r.sb[j],L=out[out.length-1];if(L&&L.nm===nm&&L.by===by)L.b=j+1;else out.push({a:j,b:j+1,nm,by});}
  if(out.length)out[out.length-1].b=n-1;return out;
}
/* why a name will not do, or '' (names are unique among the region's rivers and lakes, old names included; nations
   sharing one river may give it the same name) */
function rvNameProblem(r,nm){
  if(nm.length<2||!/\p{L}/u.test(nm))return 'Give the river a name of at least two characters, with a letter in it.';
  const f=rvFold(nm);
  for(const o of RV.list){if(o===r)continue;const hit=[o.name,o.name0].concat(o.nm?[...o.nm.values()]:[]).find(x=>x&&rvFold(x)===f);if(hit)return `There is already a river called ${cap1(hit)} in ${REGION}.`;}
  for(const L of RV.lakes)if(rvFold(L.name)===f)return `${L.name} is a lake in ${REGION} already.`;
  if(typeof wnTaken==='function'){const w=wnTaken(f,null);if(w)return w;}
  if(typeof mrTaken==='function'){const m=mrTaken(f,-1);if(m)return m;}
  return '';
}
/* a name as typed, with a leading “The” written as the map writes it: “the Silverflow” */
function rvTidy(v){return c3CleanName(v,RVN_LEN).replace(/^the\s+/i,'the ');}
/* one line in the nation's history for a run of renames of one river within six hours (other lines written in
   between, by a save's own hooks, do not split the run); back where it began, no line at all */
function rvLog(n,nm,old,now){
  const j=n.log.findIndex((l,i)=>i<12&&l&&l.k==='rvren'&&l.a===old&&now-l.t<6*3600e3);
  if(j>=0){const l=n.log.splice(j,1)[0];if((l.b||'')!==nm)n.log.unshift({...l,a:nm,t:now});return;}
  if(!nm)return;n.log.unshift({t:now,k:'rvren',a:nm,b:old});n.log=n.log.slice(0,60);
}
/* where this nation stands on a river: its name for it (mine), what its stretches show without that name (back),
   and whether it holds most of the river (most) */
function rvMineOf(T,r,mi){const me=myId(),most=rvMost(T,r,mi);return {most,mine:(r.nm&&r.nm.get(me))||'',back:most?r.name0||'':r.name||'',st:rvStretch(T,r,mi)};}
/* the river with this key, if this nation holds a stretch of it or most of it: [T, river] or a reason */
function rvMine(key){
  if(!S.nation||!rvData())return 'The rivers are not ready yet.';const T=territory(),mi=T.byId[myId()],id=RV.byKey.get(key),r=id===undefined?null:RV.list[id];
  if(!r)return 'That river is not on this map.';if(mi===undefined||!(rvStretch(T,r,mi)>0||rvMost(T,r,mi)))return 'You can name a river only where it runs through your land.';
  rvSync(T);wnSync(T);return [T,r];
}
/* a name on record for river r (key): under its key, or under the key of a river the wider grid had made there (rvJoin) */
function rvSame(e,key,r){return !!e&&e.r===REG.id&&(e.v===key||RV.byKey.get(e.v)===r.id);}
function rvRename(key,raw){
  const m=rvMine(key);if(typeof m==='string'){S.rvnErr=m;updateMapPanel();return false;}
  const [T,r]=m,{most,mine,back}=rvMineOf(T,r,T.byId[myId()]),old=mine||back,nm=rvTidy(raw),what=r.cls>=2?'river':'stream';
  if(nm===old){S.rvnEdit=null;S.rvnVal=null;S.rvnErr='';updateMapPanel();return false;}
  if(back&&nm===back)return rvReset(key);
  const why=rvNameProblem(r,nm);if(why){S.rvnVal=nm;S.rvnErr=why;updateMapPanel();return false;}
  const n=clone(S.nation),now=Date.now();
  n.rvn=(Array.isArray(n.rvn)?n.rvn:[]).filter(e=>!rvSame(e,key,r)).concat({r:REG.id,v:key,n:nm,t:now}).slice(-RVN_MAX);
  rvLog(n,nm,old,now);commit(n);
  S.rvnEdit=null;S.rvnVal=null;S.rvnErr='';rvSync(territory());updateMapPanel();redrawMaps();
  const was=old?cap1(old):'The '+what;
  toast(most?`${was} is now called ${nm}. Most of it runs through your land, so every map in ${REGION} uses the new name.`:`${was} is now called ${nm} where it runs through your land. Every player in ${REGION} sees the new name there.`);return true;
}
/* this nation's name goes, and its stretches show what they would without it */
function rvReset(key){
  const m=rvMine(key);if(typeof m==='string'){S.rvnErr=m;updateMapPanel();return false;}
  const [T,r]=m,{most,mine,back}=rvMineOf(T,r,T.byId[myId()]),n=clone(S.nation),now=Date.now(),what=r.cls>=2?'river':'stream',where=most?'':' in your land';
  const left=(Array.isArray(n.rvn)?n.rvn:[]).filter(e=>!rvSame(e,key,r));if(left.length)n.rvn=left;else delete n.rvn;
  rvLog(n,back,mine,now);if(back)achPend('rvback');commit(n);
  S.rvnEdit=null;S.rvnVal=null;S.rvnErr='';rvSync(territory());updateMapPanel();redrawMaps();
  toast(back?`${cap1(mine||back)} is ${back} again${where}.`:`The ${what} has no name again${where}.`);return true;
}
/* the river's other names, with the nations that gave them: “the Goldrun in Brask and the Ostra” */
function rvOtherNames(T,r,shown){
  if(!r.nm)return '';const out=[],seen=new Set([shown]);
  for(const [id,nm] of r.nm){if(seen.has(nm))continue;seen.add(nm);const i=T.byId[id],who=i===undefined?'':T.list[i].n.name;out.push(esc(nm)+(who?' in '+esc(who):''));}
  if(r.name&&!seen.has(r.name))out.push(esc(r.name));
  return list(out.slice(0,4));
}
/* the side panel's part for hex c: who named the river here, its other names, and naming it on your own land */
function rvnPanel(T,r,mi,mine,c){
  const what=r.cls>=2?'river':'stream',me=myId(),here=rvAt(r,c);let h='';
  if(here.by&&here.by!==me){const i=T.byId[here.by],nm=i===undefined?'':T.list[i].n.name;if(nm)h+=`<p class="hint rvn-by">Named by ${esc(nm)}${r.name0&&here.nm!==r.name0?`; on the old maps, ${esc(r.name0)}`:''}.</p>`;}
  const aka=rvOtherNames(T,r,here.nm);if(aka)h+=`<p class="hint rvn-aka">Also called ${aka}.</p>`;
  if(!mine||mi===undefined)return h;
  const k=rvKey(r),held=rvHeld(T,r,mi),all=r.cells.length,M=rvMineOf(T,r,mi);
  if(!M.st&&!M.most)return h+`<p class="hint rvn-why">To name this ${what}, hold a stretch of it: your land on both banks, or on one bank with unclaimed land across the water.</p>`;
  if(S.rvnEdit===k){const val=S.rvnVal!=null?S.rvnVal:(M.mine||M.back);
    return h+`<form id="rvn-form" class="rvn-form" data-k="${k}" novalidate><label class="rvn-lab" for="rvn-name">${M.mine||M.back?'Rename':'Name'} the ${what}</label>
      <p class="hint">${M.most?`Most of it runs through your land, so the name goes on every map in ${esc(REGION)}, except on stretches other nations have named.`:`The name goes on the stretches in your land, for every player in ${esc(REGION)} to see.`} Write it as you would say it: “the Silverflow”, “Miller’s Creek”.</p>
      <div class="name-row"><input class="input" id="rvn-name" maxlength="${RVN_LEN}" value="${esc(val)}" autocomplete="off" spellcheck="false"><button class="btn" type="submit">Name it</button></div>
      <div class="row rvn-acts"><button type="button" class="linkish small" data-act="rvn-cancel">Cancel</button>${M.mine?`<button type="button" class="linkish small" data-act="rvn-reset" data-k="${k}">${M.back?'Bring back '+esc(M.back):'Take the name away'}</button>`:''}</div>
      ${S.rvnErr?`<p class="err">${esc(S.rvnErr)}</p>`:''}</form>`;}
  const you=M.mine?`You call it ${esc(M.mine)}${M.back&&M.back!==M.mine?`, not ${esc(M.back)}`:''}. `:'';
  const how=M.most?`Most of this ${what} runs through your land (${held} of ${all} hexes on its banks), so your name for it is used across the region, except on stretches other nations have named.`
    :`Your name for this ${what} goes on the stretches in your land (${held} of ${all} hexes on its banks are yours). Hold most of it and your name is used across the region.`;
  return h+`<p class="hint rvn-own">${you}${how}</p>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="rvn-edit" data-k="${k}">${M.mine||M.back?'Rename':'Name'} the ${what}</button></div>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="rvn-"]');if(!el)return;const a=el.dataset.act;
  if(a==='rvn-edit'){S.rvnEdit=parseInt(el.dataset.k,10);S.rvnVal=null;S.rvnErr='';updateMapPanel();
    const i=document.getElementById('rvn-name');if(i){i.focus();try{i.select();}catch(x){}}return;}
  if(a==='rvn-cancel'){S.rvnEdit=null;S.rvnVal=null;S.rvnErr='';updateMapPanel();return;}
  if(a==='rvn-reset')rvReset(parseInt(el.dataset.k,10));
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='rvn-name')S.rvnVal=e.target.value;});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='rvn-form')return;e.preventDefault();const i=document.getElementById('rvn-name');rvRename(parseInt(e.target.dataset.k,10),i?i.value:S.rvnVal||'');});
