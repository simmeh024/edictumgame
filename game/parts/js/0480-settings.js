/* ───────── Settings: five tabs ─────────
   Your nation (what other players see) is a draft with Save and Discard. Edicts, Notifications and Display apply at
   once; Account holds sign-in, recruiting and dissolving (the tutorial's card is switched in Display). Every pane is drawn and CSS shows the open one
   (.sg[data-tab]), so a jump from anywhere (a tutorial step, search, "Name your leader") only has to pick the tab
   (sgShow, from the wiring near the end of the script). The open tab is in the address as #settings/<tab>. */
const SG_TABS=[['nation','Your nation'],['edicts','Edicts'],['notif','Notifications'],['display','Display'],['sound','Sound'],['nav','Navigation'],['account','Account']];
const SG={tab:'nation',saved:null,leave:null,leaveOK:false};
const BELIEF_OUTLOOK=[['','Not declared'],['religious','Religious'],['agnostic','Agnostic'],['atheist','Atheist'],['pluralist','Pluralist']];
const BELIEF_GOV=[['','Not declared'],['secular','Secular government'],['freedom','Freedom of belief'],['recognized','Recognized tradition'],['state-religion','State religion'],['state-atheism','State atheism']];
const beliefLabel=(options,value)=>options.find(([k])=>k===value)?.[1]||'';
const beliefValue=(options,value)=>options.some(([k])=>k===value)?value:'';
/* Settings › Display › Language, in the page's own language (the card is data-no-tr) */
const sgLangW=()=>({fr:['Langue','Menus, boutons et paramètres en français. Les édits et les récits restent en anglais pour l’instant. La page se recharge.'],
  es:['Idioma','Menús, botones y configuración en español. Los edictos y las historias siguen en inglés por ahora. La página se recarga.']})[uiLang()]||
  ['Language','Menus, buttons and settings in French or Spanish. Edicts and stories stay in English for now. The page reloads.'];
function sgBeliefPreview(st){
  const outlook=beliefLabel(BELIEF_OUTLOOK,st.beliefOutlook),gov=beliefLabel(BELIEF_GOV,st.beliefGov),faith=String(st.faith||'').trim(),words=String(st.beliefWords||'').trim(),occasion=String(st.beliefOccasion||'').trim();
  if(!st.beliefOutlook&&!st.beliefGov&&!faith&&!words&&!occasion)return '<p class="hint">Nothing declared yet.</p>';
  return `<dl>${[[st.beliefOutlook?'National outlook':'',st.beliefOutlook?outlook:''],[faith?'Tradition':'',faith],[st.beliefGov?'Government and belief':'',st.beliefGov?gov:''],[words?'In your own words':'',words],[occasion?'National occasion':'',occasion]].filter(([k])=>k).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
const SG_CULT=['lang','faith','sport','dish','anthem','about'];
function sgTabOfId(id){
  id=String(id||'').replace(/^#/,'');
  if(/^(s-freq|away-|tp-|sg-topics|set-edicts)/.test(id))return 'edicts';
  if(/^(set-notif|ntf-|set-mail|ml-)/.test(id))return 'notif';
  if(/^(set-appearance|set-layout|set-edpic|set-rates|set-tasks|set-l-|cz-acc-|cz-l-)/.test(id))return 'display';
  if(/^(set-acct|set-buys|buys-|set-social|set-online|rc-|set-danger|set-dissolve|set-restart|set-delete|dz-)/.test(id))return 'account';
  if(/^(set-nav|nv-)/.test(id))return 'nav';
  if(/^set-sound/.test(id))return 'sound';
  return 'nation';
}
function settingsFrom(n){return {pretitle:n.pretitle,ptCustom:!PRETITLES.includes(n.pretitle),ptb:n.ptb||'',motto:n.motto,capital:n.capital,leader:n.leader,animal:n.animal,demonym:n.demonym,
  ruler:n.ruler||'',lang:n.lang||'',faith:n.faith||'',beliefOutlook:beliefValue(BELIEF_OUTLOOK,n.beliefOutlook),beliefGov:beliefValue(BELIEF_GOV,n.beliefGov),beliefWords:n.beliefWords||'',beliefOccasion:n.beliefOccasion||'',sport:n.sport||'',dish:n.dish||'',anthem:n.anthem||'',about:n.about||'',mapc:n.mapc||''};}
/* how many fields of the draft differ from the nation (the custom-title switch is not a field of its own, and a base
   that moved with the type of state is one change with it) */
function sgDirtyN(){const st=S.settings;if(!st||!S.nation)return 0;const a=settingsFrom(S.nation);return Object.keys(a).filter(k=>k!=='ptCustom'&&!(k==='ptb'&&a.pretitle!==st.pretitle)&&JSON.stringify(a[k])!==JSON.stringify(st[k])).length;}
const sgTopicsN=n=>Object.values(n.topics||{}).filter(v=>v===1||v===-1).length;
const sgCultN=st=>SG_CULT.filter(k=>String(st[k]||'').trim()).length;
/* the line under each tab's name: what is set there now */
function sgTabSub(k,n){
  if(k==='nation'){const c=settingsDirty()?Math.max(1,sgDirtyN()):0;return c?`${c===1?'One change':c+' changes'} not saved`:'Seen by other players';}
  if(k==='edicts'){if(awayOn(n,Date.now()))return 'On holiday';const f=(FREQS.find(x=>x[0]===+n.freq)||FREQS[0])[1],t=sgTopicsN(n);return f+(t?` · ${t} ${t===1?'topic':'topics'} changed`:'');}
  if(k==='notif')return 'Pop-ups, the bell and letters';
  if(k==='display'){const t=themePref();return (t==='auto'?'Automatic':t==='light'?'Light':'Dark')+' theme, this device';}
  if(k==='nav')return navSub();
  if(k==='sound')return (sfxOn()?'Sounds on':'Sounds off')+', this device';
  return 'Sign-in, recruiting, dissolving';
}
function sgHead(k,scope,lead){
  const sv=SG.saved&&SG.saved.k===k&&Date.now()-SG.saved.t<2500;
  return `<div class="sg-head"><div class="sg-hrow"><h2 class="sg-h" id="sg-h-${k}">${esc(SG_TABS.find(t=>t[0]===k)[1])}</h2>${scope?`<span class="sg-scope">${scope}</span>`:''}<span class="sg-saved" data-sg-saved="${k}">${sv?'Saved':''}</span></div>${lead?`<p class="hint sg-lead">${lead}</p>`:''}</div>`;
}
/* the nation as other players see it, drawn from the draft as it is typed */
function sgPreview(st,n){
  const tx=(v,d)=>String(v||'').trim()||d,pt=tx(st.pretitle,n.pretitle),mot=tx(st.motto,''),ru=tx(st.ruler,''),ld=tx(st.leader,n.leader);
  const mc=safeColor(st.mapc,'')||mapColor(n.flag);
  return `<div class="sg-pv-flag"><div class="flag-frame">${flagSVG(n.flag,'Your flag')}</div><button type="button" class="linkish small" data-act="go" data-v="customise">Design the flag</button></div>
    <div class="sg-pv-t"><p class="hero-pre">The ${esc(pt)} of</p><p class="sg-pv-name">${esc(n.name)}</p>${mot?`<p class="hero-motto">“${esc(mot)}”</p>`:''}
      <p class="sg-pv-ruler">${ru?`Led by ${esc(ld)} ${esc(ru)}`:`Led by the ${esc(ld)}, not yet named`}</p>
      <p class="sg-pv-facts"><span>Capital: ${esc(tx(st.capital,n.capital))}</span><span>Citizens: ${esc(tx(st.demonym,n.demonym))}</span><span>Animal: the ${esc(tx(st.animal,n.animal))}</span><span class="sg-pv-mc"><i style="--hx:${mc}" aria-hidden="true"></i>Map colour</span></p></div>`;
}
/* a type of state of the player's own: the type it is based on, and a decree as it would read (redrawn as they type) */
function ptbField(st){return `<div class="field"><label for="s-ptb">Base type</label><select class="input" id="s-ptb" data-bind="s.ptb">${st.ptb?'':'<option value="" selected>Not chosen</option>'}${STATE_BASES.map(p=>`<option value="${esc(p)}"${p===st.ptb?' selected':''}>${esc(p)}</option>`).join('')}</select><span class="hint">Your decrees, council, seal and leadership buildings follow this type.</span></div>`;}
function ptbReads(st,n){
  const tx=(v,d)=>String(v||'').trim()||d;
  return chamberOf({...n,pretitle:tx(st.pretitle,'Nation'),ptb:st.ptb,leader:tx(st.leader,n.leader),ruler:String(st.ruler||'').trim()}).decree(n.name)+', …';
}
/* the map colours tutorial tasks earn, after the twelve everyone has: chosen like them once earned, locked until then
   (a locked one says, on hover and when pressed, which task earns it) */
function mapcEarnedSw(n,st){
  return tutMapcs().map(s=>{const c=s.mapc,nm=esc(s.mapcN);
    if(tutMapcOk(n,c))return `<button type="button" class="sw${st.mapc===c?' on':''}" style="--sw:${c}" data-act="mapc" data-val="${c}" aria-pressed="${st.mapc===c}" aria-label="Map colour: ${nm}, earned in the tutorial" title="${nm}, earned in the tutorial"></button>`;
    const how=mapcHow(n,s);return `<button type="button" class="sw sw-lock" style="--sw:${c}" data-act="mapc-lock" data-k="${esc(s.k)}" aria-label="Map colour: ${nm}, locked. ${esc(how)}" title="${nm}: ${esc(how)}">${CZ_LOCK}</button>`;}).join('');
}
function mapcHow(n,s){const L=TUT_LISTS.find(L=>L.tasks.includes(s));return `Earned by the tutorial task “${tutTxt(s.t,n)}”${L?` in “${L.t()}”`:''}.`;}
/* ───────── renaming the nation ─────────
   Founding a nation used to name it for good. A player may now change the name NM_MAX times in a
   rolling week, from Settings › Your nation, under the flag. The renames that count are the ones made
   there: each one keeps the name the nation had in n.nmH, {n: that name, t: when it changed}, newest
   last, which is both the allowance's record and what the nation page says it used to be called
   (heroWas). The new name must be free in its region, as at founding (nameTaken here over the nations
   the game knows, and the server's own check in functions/civic.js, which refuses a save whose name
   another nation holds; nameClash then asks for another one in renCard). An accepted rename goes into
   the nation's log as 'natren', so the region's Happenings, the Daily Dispatch and the nation's own
   history all carry it. A moderator's forced rename, and a clash settled in renCard, are not the
   player's own doing: they touch neither n.nmH nor the allowance. */
const NM_MAX=3,NM_WIN=7*DAY,NM_KEEP=10;
const NM={on:false,val:'',err:'',busy:false};
const nmHist=n=>Array.isArray(n&&n.nmH)?n.nmH.filter(h=>h&&typeof h.n==='string'&&h.n&&Number.isFinite(h.t)):[];
/* the name before the latest rename: "Formerly known as …" on the nation page */
const nmWas=n=>{const H=nmHist(n);return H.length?H[H.length-1].n:'';};
/* the renames inside the week, newest first, what is left of the allowance, and when it frees up */
const nmRecent=(n,now)=>nmHist(n).filter(h=>(now||Date.now())-h.t<NM_WIN).sort((a,b)=>b.t-a.t);
const nmLeft=(n,now)=>Math.max(0,NM_MAX-nmRecent(n,now).length);
const nmFreeAt=(n,now)=>{const R=nmRecent(n,now);return R.length<NM_MAX?0:R[R.length-1].t+NM_WIN;};
function heroWas(n){const was=nmWas(n);return was?`<p class="hero-was">Formerly known as ${esc(was)}</p>`:'';}
/* why a name cannot be taken, in the words the card shows; '' when it can */
function nmProblem(n,v,now){
  now=now||Date.now();
  if(v.length<2||!/\p{L}/u.test(v))return 'Give your nation a name of at least two characters, with a letter in it.';
  if(nameFold(v)===nameFold(n.name))return `${n.name} is already its name.`;
  if(nameTaken(v,n.reg||REG.id))return `Another nation in ${REGION} already has this name. Choose another.`;
  const free=nmFreeAt(n,now);
  if(free)return `${NM_MAX} renames a week is the limit. The next one is free in ${fmtWait(Math.max(0,free-now))}.`;
  return '';
}
/* Settings › Your nation, under the flag: what the nation is called, and the way to change it */
function sgNameCard(n,now){
  if(OBS)return '';
  const due=renDue(),was=nmWas(n),left=nmLeft(n,now),free=nmFreeAt(n,now);
  const head='<h3 class="sg-ch">The nation’s name</h3>';
  if(due)return `<section class="sg-card sg-nm" id="set-name">${head}<p class="hint fs-hint">${due.clash?`Your nation is waiting for a name of its own: another nation in ${esc(REGION)} has the one it carries. The card at the top of the page asks for a new one.`:'A moderator has asked for a new name. The card at the top of the page asks for it, and the allowance below starts again once that is settled.'}</p></section>`;
  const allow=left?`${left===1?'One rename':left+' renames'} left this week.`:`No renames left this week: the next is free in ${esc(fmtWait(Math.max(0,free-now)))}.`;
  const body=NM.on
    ?`<form id="nm-form" novalidate><div class="field"><label for="nm-name">New name for ${esc(n.name)}</label><div class="name-row"><input class="input" id="nm-name" maxlength="40" value="${esc(NM.val)}" autocomplete="off" autocapitalize="words" spellcheck="false"${NM.busy?' disabled':''}><button class="btn" type="submit"${NM.busy?' disabled':''}>${NM.busy?'Renaming…':'Rename'}</button></div></div>
      ${NM.err?`<p class="err" role="alert">${esc(NM.err)}</p>`:''}
      <p class="hint">Every player in ${esc(REGION)} sees the new name, the change is noted in the region’s happenings and in the Daily Dispatch, and your nation page says what you were called before. Your people, land, cities, laws and achievements all stay as they are. <button type="button" class="linkish small" data-act="nm-no"${NM.busy?' disabled':''}>Cancel</button></p></form>`
    :`<div class="row"><button type="button" class="btn ghost" data-act="nm-ask"${left?'':' disabled'}>Rename nation…</button></div>`;
  return `<section class="sg-card sg-nm" id="set-name">${head}
    <p class="hint fs-hint">Your nation is called ${esc(n.name)}. It can be renamed up to ${NM_MAX} times a week, as long as no other nation in ${esc(REGION)} already has the name. ${allow}</p>
    ${was?`<p class="hint sg-nm-was">Formerly known as ${esc(was)}.</p>`:''}
    ${body}</section>`;
}
/* the rename itself: checked here, then saved, and the region asked to confirm it before the card closes */
async function nmRename(raw){
  const n0=S.nation;if(!n0||NM.busy)return;
  const now=Date.now(),v=String(raw||'').replace(/\s+/g,' ').trim().slice(0,40);
  NM.val=v;
  const why=nmProblem(n0,v,now);
  if(why){NM.err=why;render();const i=document.getElementById('nm-name');if(i)try{i.focus({preventScroll:true});}catch(e){}return;}
  const old=n0.name,n=clone(syncInbox(n0,now));
  n.name=v;
  n.nmH=nmHist(n0).concat({n:old,t:now}).slice(-NM_KEEP);
  n.log.unshift({t:now,k:'natren',a:v,b:old});n.log=n.log.slice(0,60);
  commit(n);
  NM.busy=true;NM.err='';render();
  try{await flushNow();}catch(e){}
  const ok=!(S.nameClash&&nameFold(S.nameClash.name)===nameFold(v))&&!saveFailed&&!remoteDirty;
  NM.busy=false;
  if(ok){NM.on=false;NM.val='';NM.err='';render();toast(`${old} is now called ${v}. Every player in ${REGION} sees the new name.`);}
  else{NM.err='The new name is kept in this browser, but the region has not confirmed it yet. Check your connection and press Rename again.';render();}
}
NORM_HOOKS.push((n,d)=>{const h=Array.isArray(d&&d.nmH)?d.nmH.filter(x=>x&&typeof x.n==='string'&&x.n.trim()&&Number.isFinite(+x.t)).slice(-NM_KEEP).map(x=>({n:String(x.n).trim().slice(0,40),t:Math.max(0,+x.t||0)})):[];if(h.length)n.nmH=h;else delete n.nmH;});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nm-ask"],[data-act="nm-no"]');if(!el||!S.nation||NM.busy)return;
  const open=el.dataset.act==='nm-ask';NM.on=open;NM.val='';NM.err='';render();
  if(open){const i=document.getElementById('nm-name');if(i)try{i.focus({preventScroll:true});}catch(err){}}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='nm-name')NM.val=e.target.value;});
document.addEventListener('submit',e=>{if(e.target.id!=='nm-form')return;e.preventDefault();const i=document.getElementById('nm-name');nmRename(i?i.value:NM.val);});
function settingsView(){
  const n=S.nation,st=S.settings||(S.settings=settingsFrom(n)),t=SG.tab,now=Date.now(),dirty=settingsDirty();
  const f=(id,label,max,ph,hint)=>`<div class="field"><label for="s-${id}">${label}</label><input class="input" id="s-${id}" data-bind="s.${id}" value="${esc(st[id]||'')}" maxlength="${max}" placeholder="${esc(ph)}" autocomplete="off">${hint?`<span class="hint">${hint}</span>`:''}</div>`;
  const ptSel=`<select class="input" id="s-ptsel" data-bind="s.ptsel">${PRETITLES.map(p=>`<option value="${esc(p)}"${!st.ptCustom&&p===st.pretitle?' selected':''}>${esc(p)}</option>`).join('')}<option value="__custom"${st.ptCustom?' selected':''}>Your own…</option></select>`;
  const mc=safeColor(st.mapc,'')||mapColor(n.flag);
  const theme=themePref();
  let cuNm=n.currency;try{cuNm=cuOf(n).nm||cuNm;}catch(e){}
  const tn=sgTopicsN(n);
  const topicRows=ISSUE_TOPICS.map(([k,l])=>{const cur=(n.topics||{})[k]||0,cnt=ISSUES.filter(i=>i.c===k&&(!i.ca||caIssueOn(i))).length;
    return `<div class="topic-row"><span class="topic-n" id="tp-${k}">${l}<span class="topic-c">${cnt} edicts</span></span><div class="seg" role="group" aria-labelledby="tp-${k}">${[[-1,'Fewer'],[0,'Normal'],[1,'More']].map(([v,l2])=>`<button type="button" class="seg-b${cur===v?' on':''}" data-act="topic" data-k="${k}" data-v="${v}" aria-pressed="${cur===v}">${l2}</button>`).join('')}</div></div>`;}).join('');
  const rail=`<div class="sg-rail" role="tablist" aria-label="Settings">${SG_TABS.map(([k,l])=>`<button type="button" role="tab" id="sg-tab-${k}" class="sg-tab${k===t?' on':''}${k==='nation'&&dirty?' dirty':''}" data-act="sg-tab" data-v="${k}" aria-selected="${k===t}" aria-controls="sg-p-${k}" tabindex="${k===t?0:-1}"><span class="sg-tl">${l}</span><span class="sg-ts" data-sg-sub="${k}">${esc(sgTabSub(k,n))}</span></button>`).join('')}</div>`;
  const pane=(k,body)=>`<div class="sg-pane" id="sg-p-${k}" data-sg="${k}" role="tabpanel" aria-labelledby="sg-tab-${k}">${body}</div>`;
  const save=SG.leave?`<p class="sg-leave-t" role="alert"><b>Your nation has changes that are not saved.</b> Save them before you go?</p><button class="btn" type="button" data-act="sg-leave-save">Save and go on</button><button class="btn ghost" type="button" data-act="sg-leave-go">Leave without saving</button><button class="linkish small" type="button" data-act="sg-leave-stay">Stay here</button>`
    :`<button class="btn" type="submit">Save changes</button><button class="btn ghost" type="button" data-act="reset-settings">Discard changes</button><span class="hint" id="s-dirty">${dirty?'You have unsaved changes.':''}</span>`;
  const nation=`${sgHead('nation','Seen by other players','Your particulars, culture and map colour show on your nation page, on the map and in the region. Nothing changes until you save.')}
    <div class="sg-pv"><p class="lbl sg-pv-l">As other players see it</p><div class="sg-pv-in" id="sg-pv-in">${sgPreview(st,n)}</div></div>
    ${sgNameCard(n,now)}
    <form id="settings-form" novalidate>
      <fieldset class="sg-fs" id="set-leader"><legend class="sg-ch">State and leader</legend>
        <div class="fields">
          <div class="field"><label for="s-ptsel">Type of state</label>${ptSel}</div>
          ${st.ptCustom?f('pretitle','Your own type of state',40,'Most Serene Duchy','At least two letters.')+ptbField(st):''}
          ${f('leader','Title of your leader',40,'President')}
          ${f('ruler','Name of your leader (optional)',40,'Ada Brook')}
        </div>
        ${st.ptCustom?`<p class="cz-ds-ex"><span class="lbl">As it reads</span> <span class="cz-ds-t" id="s-ptb-ex">${esc(ptbReads(st,n))}</span></p>`:''}
      </fieldset>
      <fieldset class="sg-fs" id="set-particulars"><legend class="sg-ch">Particulars</legend>
        <div class="fields">
          ${f('motto','National motto',80,'Strength Through Paperwork')}
          ${f('capital','Capital city',40,'Port Alder')}
          ${f('demonym','Citizens are called',40,'Corvanian')}
          ${f('animal','National animal',30,'otter')}
        </div>
        <p class="hint sg-cu">Your currency is the ${esc(cuNm)}. Its name, symbol and banknotes are designed in Customise. <button type="button" class="linkish small" data-act="go" data-v="customise" data-cu-jump="1">Open the currency designer</button></p>
      </fieldset>
      <fieldset class="sg-fs" id="set-culture"><legend class="sg-ch">Culture <span class="sg-count" id="sg-cult-n">${sgCultN(st)} of 6 filled</span></legend>
        <p class="hint fs-hint">All optional. Your choices show on your nation page, and some edicts mention your national sport, dish and language.</p>
        <div class="fields">
          ${f('lang','National language',30,'e.g. '+n.demonym)}
          ${f('faith','Main religion',50,'e.g. the Church of the Sacred Otter')}
          ${f('sport','National sport',30,'e.g. football')}
          ${f('dish','National dish',40,'e.g. fish stew')}
          ${f('anthem','National anthem',60,'e.g. Rise, O '+n.name)}
        </div>
        <div style="margin-top:22px"><h3 class="sg-ch">National beliefs</h3><p class="hint fs-hint">Optional. Your nation's outlook and the government's relationship to belief are separate choices. Individuals may hold different beliefs.</p>
          <div class="fields">
            <div class="field"><label for="s-beliefOutlook">National outlook</label><select class="input" id="s-beliefOutlook" data-bind="s.beliefOutlook">${BELIEF_OUTLOOK.map(([v,l])=>`<option value="${esc(v)}"${st.beliefOutlook===v?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
            <div class="field"><label for="s-beliefGov">Government and belief</label><select class="input" id="s-beliefGov" data-bind="s.beliefGov">${BELIEF_GOV.map(([v,l])=>`<option value="${esc(v)}"${st.beliefGov===v?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
            ${f('beliefOccasion','National occasion (optional)',60,'e.g. Day of Open Questions')}
          </div>
          <div class="field" style="margin-top:16px"><label for="s-beliefWords">National beliefs in your own words (optional)</label><textarea class="input" id="s-beliefWords" data-bind="s.beliefWords" maxlength="160" rows="2" placeholder="A short description shown on your nation page.">${esc(st.beliefWords||'')}</textarea></div>
          <p class="hint fs-hint">These choices describe your nation. They do not automatically change rights or game statistics.</p><div class="sg-belief-preview"><p class="lbl">As other players see it</p><div class="factbook" id="sg-belief-preview">${sgBeliefPreview(st)}</div></div>
        </div>
        <div class="field" style="margin-top:16px"><label for="s-about">About ${esc(n.name)}</label><textarea class="input" id="s-about" data-bind="s.about" maxlength="280" rows="3" placeholder="A few lines in your own words. Other players see them on your nation page.">${esc(st.about||'')}</textarea><span class="hint" id="s-about-count">${(st.about||'').length} / 280</span></div>
      </fieldset>
      <fieldset class="sg-fs" id="set-mapc"><legend class="sg-ch">Map colour</legend>
        <div class="mapc-prev"><span class="hexchip" style="--hx:${mc}" aria-hidden="true"></span><span class="hint">${st.mapc?'Your territory is shaded in '+esc((MAP_COLORS[st.mapc]||(tutMapcOf(st.mapc)||{}).mapcN||(CTG_MC[st.mapc]||[])[1]||mcGiftName(st.mapc)||'your chosen colour').toLowerCase())+' on the world map.':'Your territory takes its colour from your flag.'}</span></div>
        <div class="mapc-row"><button type="button" class="chip-btn${!st.mapc?' on':''}" data-act="mapc" data-val="" aria-pressed="${!st.mapc}">Match my flag</button>${Object.keys(MAP_COLORS).map(c=>`<button type="button" class="sw${st.mapc===c?' on':''}" style="--sw:${c}" data-act="mapc" data-val="${c}" aria-pressed="${st.mapc===c}" aria-label="Map colour: ${MAP_COLORS[c]}" title="${MAP_COLORS[c]}"></button>`).join('')}${mapcEarnedSw(n,st)}${ctgMcSw(n,st)}${m100McSw(n,st)}${m200McSw(n,st)}${m300McSw(n,st)}${m750McSw(n,st)}${ny27McSw(n,st)}${m1000McSw(n,st)}</div>
      </fieldset>
      <div class="save-bar${dirty?' is-dirty':''}${SG.leave?' sg-leaving':''}" id="sg-save">${save}</div>
    </form>`;
  const edicts=`${sgHead('edicts','Applies at once','How often edicts reach your desk, and on which subjects. Edicts already waiting are not affected.')}
    ${awayBox(n,now)}
    <section class="sg-card" id="set-edicts"><h3 class="sg-ch">Pace</h3>
      <div class="fields sg-one"><div class="field"><label for="s-freq">How often new edicts arrive</label><select class="input" id="s-freq">${FREQS.map(([m,l])=>`<option value="${m}"${m===+n.freq?' selected':''}>${l}</option>`).join('')}</select></div></div>
    </section>
    <section class="sg-card" id="sg-topics"><h3 class="sg-ch">Topics <span class="sg-count">${tn?`${tn} changed`:'All at normal'}</span>${tn?'<button type="button" class="linkish small sg-reset" data-act="sg-topics-reset">Set all back to normal</button>':''}</h3>
      <p class="hint fs-hint">Choose which kinds of edict reach your desk more or less often.</p>
      <div class="topic-list">${topicRows}</div>
    </section>`;
  const notif=`${sgHead('notif','','What pops up, what the bell counts, and the letters the Herald sends.')}${ntfSection()}${mailSection()}`;
  const display=`${sgHead('display','This device only','Applies at once. Other players don’t see it.')}
    <section class="sg-card" id="set-appearance"><h3 class="sg-ch">Appearance</h3>
      <div class="cz-disp">
        <div class="cz-drow"><span class="cz-dl" id="set-l-th">Theme</span><div class="seg" role="group" aria-labelledby="set-l-th">${[['auto','Automatic'],['light','Light'],['dark','Dark']].map(([v,l])=>`<button type="button" class="seg-b${theme===v?' on':''}" data-act="theme" data-v="${v}" aria-pressed="${theme===v}">${l}</button>`).join('')}</div></div>
        ${czDispRows()}
      </div>
    </section>
    <section class="sg-card" id="set-lang" data-no-tr><h3 class="sg-ch">${sgLangW()[0]}</h3>
      <div class="cz-disp"><div class="cz-drow"><span class="cz-dl" id="set-l-lang">${sgLangW()[0]}</span><div class="seg" role="group" aria-labelledby="set-l-lang">${[['en','English'],['fr','Français'],['es','Español']].map(([v,l])=>`<button type="button" class="seg-b${uiLang()===v?' on':''}" data-act="ui-lang" data-v="${v}" aria-pressed="${uiLang()===v}" lang="${v}">${l}</button>`).join('')}</div></div></div>
      <p class="hint">${sgLangW()[1]}</p>
    </section>
    <section class="sg-card" id="set-rates"><h3 class="sg-ch">Stockpile</h3>
      <div class="cz-disp">${czSeg('Resource gains','set-l-rt',[['h','Per hour'],['d','Per day'],['b','Both']],stkRate(),'cz-disp','rate')}</div>
      <p class="hint sg-rt-h">How the stockpile bars on Cities and the other pages show what each resource gains.</p>
    </section>
    <section class="sg-card" id="set-gloss"><h3 class="sg-ch">Game words</h3>
      <label class="tog"><input type="checkbox" data-act="sg-gloss"${glossPref()?' checked':''}> Explain game words where they appear</label>
      <p class="hint">Words such as goodwill, mandate and readiness are underlined with dots the first time a page uses them. Point at one, or tap it, for a sentence on what it means and a link to How to play.${uiLang()!=='en'?' For now this works with the English interface only.':''}</p>
    </section>
    ${OBS?'':`<section class="sg-card" id="set-tasks"><h3 class="sg-ch">Nation page</h3>
      <label class="tog"><input type="checkbox" data-act="sg-tut"${tutHid(n)?'':' checked'}> Show What’s next on the Nation page</label>
      <p class="hint">Your tasks while any are left, what is under way, and what comes next, even once every task is done. The card’s own Hide button turns it off too.</p>
      <label class="tog sg-tuthon"><input type="checkbox" data-act="sg-tuthon"${tutHonHid(n)?'':' checked'}> Show what you earned in the tutorial</label>
      <p class="hint">The titles and designs the tutorial gave you, listed on What’s next once every task is done. Its own Hide button turns it off too.</p></section>`}${OBS?'':ccdLayoutCard(n)}`;
  const sound=`${sgHead('sound','This device only','Applies at once. Nobody else hears it.')}${sfxSection()}`;
  const account=`${sgHead('account','','')}
    ${frSetCard()}
    ${OBS?'':FR_IN?`<section class="sg-card" id="set-acct" data-no-tr><h3 class="sg-ch">Sign-in</h3><p class="hint fs-hint">This test nation is played on an account the Ministry made for you, which has no sign-in of its own. Your own sign-in belongs to your own nation: come back to it for the account panel.</p></section>`:`<section class="sg-card" id="set-acct"><h3 class="sg-ch">Sign-in</h3><p class="hint fs-hint">How you sign in, the accounts linked to ${esc(n.name)}, your recovery key and signing out are in the account panel.</p><button type="button" class="btn ghost" data-act="acct-open">Open the account panel</button></section>`}
    ${buysSection()}
    ${rcSection()}
    ${OBS?'':`<section class="sg-card" id="set-online"><h3 class="sg-ch">Online status</h3>
      <label class="tog"><input type="checkbox" data-act="sg-online"${dmx(n).on===0?'':' checked'}> Show other players when I am online</label>
      <p class="hint">On the Region page, a green dot on your flag tells the nations of ${esc(REGION)} you have been in the game in the last 15 minutes. Switched off, the dot is gone for everyone within a few minutes. You still see who else is online.</p></section>`}
    ${sgDanger(n)}`;
  return `<header class="vh"><p class="eyebrow">Office of the ${esc(n.leader)}</p><h1>Settings</h1><p>Your nation’s name can change up to ${NM_MAX} times a week. Everything else here can change whenever you like.</p></header>
  <div class="sg" id="sg" data-tab="${t}">${rail}<div class="sg-body">${pane('nation',nation)}${pane('edicts',edicts)}${pane('notif',notif)}${pane('display',display)}${pane('sound',sound)}${pane('nav',navSettings())}${pane('account',account)}</div></div>`;
}
/* ── the danger zone: Start over, Dissolve, Delete nation and account ──
   Start over and Dissolve ask for the nation's name to be typed (S.dzType) before their last button works.
   Delete opens the account panel's own step for it (src/shim.js, __edictum.openAccount), which deletes the
   account on the server as well. Start over is a dissolve followed by the founding page with the old name and
   particulars filled in; what SG_CARRY lists comes along when the nation is founded again (sgCarry, in found). */
const SG_CARRY=['ptb','ruler','lang','faith','beliefOutlook','beliefGov','beliefWords','beliefOccasion','sport','dish','anthem','about','lore','mapc','cz','cur','freq','topics'],SG_CARRY_KEY='edictum.restart'+LS_SUF;/* per side: a start over begun in the Reach is none of the player's own nation's business, nor the other way about */
const sgDzOk=()=>!!S.nation&&nameFold(S.dzType||'')===nameFold(S.nation.name);
function sgCarry(v){try{if(v===undefined){const o=JSON.parse(localStorage.getItem(SG_CARRY_KEY)||'null');return o&&o.name&&Date.now()-o.t<7*86400000?o:null;}
  if(v===null)localStorage.removeItem(SG_CARRY_KEY);else localStorage.setItem(SG_CARRY_KEY,JSON.stringify(v));}catch(e){}return null;}
function sgDanger(n){
  const k=S.confirmDissolve,ok=sgDzOk(),acct=S.mode==='world'&&!OBS&&!FR_IN&&!!S.uid;
  const confirm=(key,ask,yes)=>`<div class="dz-acts dz-confirm" role="group" aria-labelledby="dz-${key}"><p class="dz-sure" role="alert">${ask}</p>
      <label class="dz-lbl" for="dz-type">Type <b>${esc(n.name)}</b> to confirm</label><input class="input dz-type" id="dz-type" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(S.dzType||'')}">
      <div class="dz-btns"><button class="btn danger solid" id="dz-go" data-act="${key}-confirm"${ok?'':' disabled'}>${yes}</button><button class="btn ghost" data-act="dissolve-cancel">Keep my nation</button></div></div>`;
  const row=(key,title,desc,acts)=>`<div class="dz-row${k===key?' dz-on':''}" id="set-${key}"><div class="dz-txt"><p class="dz-t" id="dz-${key}">${title}</p><p class="dz-d">${desc}</p></div>${acts}</div>`;
  const ask=(key,label)=>`<div class="dz-acts"><button class="btn danger" data-act="${key}-ask" aria-describedby="dz-${key}">${label}</button></div>`;
  return `<section class="danger-zone" id="set-danger" aria-labelledby="dz-h"><h3 class="sg-ch dz-h" id="dz-h">Danger zone</h3>
    <p class="hint fs-hint">What you do here cannot be undone.</p>
    <div class="dz-box">
      ${row('restart','Start over',`Founds ${esc(theName(n))} again from the beginning, under the same name. Population, laws, land, cities, achievements and stories start afresh. The flag, particulars, culture, factbook, map colour, currency, edict pace and topics, and Customise choices come along, and Shop purchases stay with your account.`,
        k==='restart'?confirm('restart',`Start ${esc(n.name)} over from the beginning?`,'Yes, start over'):ask('restart','Start over…'))}
      ${row('dissolve','Dissolve nation',`Erases ${esc(theName(n))}, its census history and its legislation${S.mode==='world'?', and removes it and its messages from '+esc(REGION):''}. Its name becomes free for others to take.${FR_IN&&frSeedRead()?' A new test nation is then founded for you, with the name, flag and particulars of your own, as this one was.':''}`,
        k==='dissolve'?confirm('dissolve',`Dissolve ${esc(n.name)} for good?`,`Yes, dissolve ${esc(n.name)}`):ask('dissolve','Dissolve nation…'))}
      ${acct?row('delete','Delete nation and account',`Deletes ${esc(theName(n))}, every post you wrote on the region boards and your account, and ends any Chancery Club membership. Your Google or Discord account itself stays. The account panel asks once more.`,
        `<div class="dz-acts"><button class="btn danger" data-act="acct-delete" aria-describedby="dz-delete">Delete nation and account…</button></div>`):''}
    </div>
  </section>`;
}
/* Start over: dissolve, then the founding page with the old name and particulars, and the rest kept for found() */
function sgRestart(){
  const n=S.nation;if(!n)return;
  const d=Object.assign(newDraft(),{name:n.name,pretitle:n.pretitle,motto:n.motto||'',capital:n.capital||'Port Alder',leader:n.leader||'President',currency:n.currency||'crown',animal:n.animal||'otter',demonym:n.demonym||demonymOf(n.name),demonymTouched:true,nmAuto:false,flag:clone(n.flag||DEF_FLAG)});
  const keep={};for(const f of SG_CARRY)if(n[f]!=null&&n[f]!=='')keep[f]=clone(n[f]);
  sgCarry({name:n.name,t:Date.now(),keep});
  dissolve(d);
}
/* on the founding page after Start over: what comes along, and a way to drop it and start fresh */
function sgRestartNote(d){
  const rs=sgCarry();if(!rs||!d||nameFold(rs.name)!==nameFold(d.name))return '';
  return `<p class="info sg-rs" role="status"><b>Starting over as ${esc(rs.name)}.</b> Answer the founding questions and found it again: its culture, factbook, map colour, currency, edict settings and Customise choices come along. Keep the name to keep them. <button type="button" class="linkish small" data-act="sg-rs-drop">Start fresh instead</button></p>`;
}
function settingsDirty(){const st=S.settings;if(!st||!S.nation)return false;const a=settingsFrom(S.nation);return Object.keys(a).some(k=>JSON.stringify(a[k])!==JSON.stringify(st[k]));}
function markDirty(){const d=settingsDirty(),el=document.getElementById('s-dirty');if(el)el.textContent=d?'You have unsaved changes.':'';const b=document.querySelector('.save-bar');if(b)b.classList.toggle('is-dirty',d);}
const HOST_THEME=window.__edictum&&'hostTheme' in window.__edictum?window.__edictum.hostTheme:document.documentElement.getAttribute('data-theme');
function themePref(){try{const t=localStorage.getItem('statehood.theme');return t==='light'||t==='dark'?t:'auto';}catch(e){return 'auto';}}
function applyTheme(t){const r=document.documentElement;if(t==='light'||t==='dark')r.setAttribute('data-theme',t);else if(HOST_THEME)r.setAttribute('data-theme',HOST_THEME);else r.removeAttribute('data-theme');}
function setTheme(t){try{if(t==='auto')localStorage.removeItem('statehood.theme');else localStorage.setItem('statehood.theme',t);}catch(e){}applyTheme(t);render();}

/* ───────── render ───────── */
const RENDER_LAST={k:null,app:null,skips:0,tr:0};
/* With the page machine-translated (Google Translate in Chrome, or its website widget), the translator keeps a
   reference to every piece of text it translated, and through it the whole page that text sat in: every page drawn
   and replaced stayed in memory (about 3,600 elements and their listeners a page, over a million after an hour of
   play) until the tab came to a halt. Taking the old page apart before replacing it leaves the translator holding
   only its loose pieces of text. Not needed, and not done, on a page that is not translated. */
function pageTranslated(){const c=document.documentElement.classList;return c.contains('translated-ltr')||c.contains('translated-rtl');}
function dismantle(root){const st=[root];while(st.length){const n=st.pop();let c=n.lastChild;while(c){const p=c.previousSibling;n.removeChild(c);if(c.firstChild)st.push(c);c=p;}}}
const renderKey=h=>h.replace(/\b(crt|cu[bcn]|cz[afps]|fgo|cm|fp|id[fs]|pp[a-z]{1,2}|shl|wd|pi|pt[a-z]{0,2})\d+/g,'$1');
/* ── drawing the same page again in place ──
   A page drawn again (a click, a timer, a snapshot from the server) used to replace all of #app, so the browser
   rebuilt, restyled and laid out every element (half a second on a phone for some pages) even when one number had
   changed. Now the new markup is parsed aside and laid over the page node by node (renderPatch): an element whose
   tag and attributes are unchanged is kept and only its insides are compared, changed text is changed in place, and
   everything else is replaced by its new copy, as before: an element with any attribute changed, an SVG with any
   change (its ids carry serial numbers that tie its parts together, so it always comes whole from one drawing), a
   form field whose value is no longer the one it was drawn with (a full draw would put that back), a run of children
   that no longer lines up. The page ends as a full draw would leave it, less the elements that did not change; on a
   map canvas the size, hover and drag marks scripts put there are not differences. Another page (another view, a
   visit to another nation, founding) is still drawn whole, as is a page the browser is translating (dismantle), and
   an error midway draws it whole. localStorage edictum.patch = 0 turns it off. */
const RPATCH={off:false,n:0,err:0,check:null,why:null};
try{RPATCH.off=localStorage.getItem('edictum.patch')==='0';}catch(e){}
const RP_WHOLE=new Set(['svg','math','dialog','iframe','video','audio','object','embed','select','textarea','input','option','template']);
const RP_CV_CLASS=/(^|\s)(dragging|fl-hot|nws-hot)(?=\s|$)/g;
function rpRoute(){return (S.nation?'n':'f')+'|'+(OBS?'o':'')+(PV?'p':'')+'|'+S.view+'|'+(S.view==='visit'?S.visit||'':'');}
function rpCls(el,name,v){return el.localName==='canvas'&&name==='class'?String(v).replace(RP_CV_CLASS,' ').replace(/ +/g,' ').trim():v;}
/* attributes scripts set on drawn elements, not differences where the new markup has none of its own: a canvas's
   size and hover mark, what pages measure onto the page column (--cz-dock-h, --sg-top …), the tile ids czDom adds
   (always the same for the same tile). A canvas drawn once and marked so (data-done) is drawn again, as before.
   The hover mark is no difference either where the new markup has its own (mapBox writes data-hover="-1"): the
   hex under the pointer is the canvas's, not the drawing's. Counted as one, the click that edits a map (a border on
   the Provinces page) had the canvas replaced, and with it the map's state and its place before the overlay. Nor is the
   number of a part of Par Pari kept out of the drawing (data-prpn): prpKeepFill brings the part itself up to date. A
   city's picture (data-cx-sky) keeps its size and style: cxSkyPaint knows what it shows and draws it when that changes */
const RP_CV_EXTRA=new Set(['width','height','data-hover']),RP_SKY=new Set(['width','height','style']),RP_MAIN_EXTRA=new Set(['style']),RP_EXTRA=new Set(['data-czid']);
function rpAttrsSame(a,b){
  const ex=a.localName==='canvas'?(a.hasAttribute('data-cx-sky')?RP_SKY:RP_CV_EXTRA):a.id==='main'?RP_MAIN_EXTRA:null,A=a.attributes,B=b.attributes;let na=0,nb=0;
  for(let i=0;i<B.length;i++){const x=B[i];nb++;const v=a.getAttribute(x.name);if(v===null)return false;if(ex===RP_CV_EXTRA&&x.name==='data-hover'||ex===RP_SKY&&RP_SKY.has(x.name)||x.name==='data-prpn')continue;if(rpCls(a,x.name,v)!==rpCls(a,x.name,x.value))return false;}
  for(let i=0;i<A.length;i++){const m=A[i].name;if(!b.hasAttribute(m)&&(RP_EXTRA.has(m)||ex&&ex.has(m)))continue;na++;}
  return na===nb;
}
/* What scripts add to a page after it is drawn, and add again after every draw, is taken off before the page is
   compared with the new markup, so it does not count as a difference: the fold controls and section links of
   uxSections, the unlock links of uxAddUnlocks, the trade notice of uxResourceNotice, the badges of nvxMark */
function rpStrip(app){
  app.querySelectorAll('nav.ux-sections,.ux-fold-toggle,.ux-fold-summary,.ux-unlock-link,aside.ux-resource-notice,.nvx-tb,.nvx-sr').forEach(e=>e.remove());
  app.querySelectorAll('span.ux-unlock-wrap').forEach(w=>w.replaceWith(...w.childNodes));
  /* How to play's search marks and the game words (helpAfter), and the "?" beside a page's title */
  app.querySelectorAll('.hlp-q').forEach(e=>e.remove());
  {const ps=new Set();app.querySelectorAll('mark.hq,span.gl').forEach(w=>{ps.add(w.parentNode);w.replaceWith(...w.childNodes);});ps.forEach(p=>{try{p.normalize();}catch(e){}});}
  const off=(e,...c)=>{e.classList.remove(...c);if(!e.classList.length)e.removeAttribute('class');};
  app.querySelectorAll('[data-ux-section]').forEach(e=>{e.removeAttribute('data-ux-section');off(e,'ux-foldable','ux-folded');});
  app.querySelectorAll('.ux-section-heading').forEach(h=>off(h,'ux-section-heading'));
  app.querySelectorAll('[id^="ux-sec-"]').forEach(h=>h.removeAttribute('id'));
}
function rpField(f){return f.localName==='select'?[...f.options].every(o=>o.selected===o.defaultSelected):f.localName==='textarea'?f.value===f.defaultValue:f.type==='checkbox'||f.type==='radio'?f.checked===f.defaultChecked:f.value===f.defaultValue;}
function rpClean(el){if(/^(input|select|textarea)$/.test(el.localName))return rpField(el);for(const f of el.querySelectorAll('input,select,textarea'))if(!rpField(f))return false;return true;}
/* The field being typed in, when the new drawing holds just what it holds now (the game keeps what is typed in its
   state, so a full draw would put the same back): kept, with the new drawing's attributes, so the caret and the typing
   stay where they are. Replacing it and focusing the copy put the caret at the start of a number field, which cannot
   say or set where its caret is: with the region's saves redrawing the page every few seconds, 100 typed into the
   Bureau's market became 001, too little to exchange, and its Exchange button stayed grey. */
function rpKeepField(a,b){
  const ty=(a.getAttribute('type')||'').toLowerCase();
  if(a!==document.activeElement||/^(checkbox|radio|file)$/.test(ty)||ty!==(b.getAttribute('type')||'').toLowerCase()||a.value!==(b.getAttribute('value')||''))return false;
  for(const x of [...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
  for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
  return true;
}
function rpNode(a,b){
  const t=a.nodeType;
  if(t!==b.nodeType){a.replaceWith(b);return;}
  if(t===3||t===8){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return;}
  if(t!==1||a.localName!==b.localName){a.replaceWith(b);return;}
  if(a.localName==='input'&&b.localName==='input'&&rpKeepField(a,b))return;
  if(a.isEqualNode(b)){if(!rpClean(a))a.replaceWith(b);return;}
  if(RP_WHOLE.has(a.localName)||!rpAttrsSame(a,b)){if(RPATCH.why)try{RPATCH.why(a,b);}catch(e){}a.replaceWith(b);return;}
  if(a.localName!=='canvas')rpKids(a,b);
}
/* children scripts put into a drawn element and keep track of themselves: the sheen of a card (idSheen, watched by
   idWatch), a map's effects overlay (mfxAfter) and the draft plate shown under a map while it moves (.map-pl,
   mapPlateShow) and the land drawn by WebGL under it (.map-gl), and the Moon's outline of the tile under the mouse (.sp-hv). Left where they are and not compared: the plate, left in the map's frame after a drag, counted as a
   child the new markup lacked, so a redraw after a press on the map (the hint gone) replaced the map's canvas. And the
   development news editor (#nwe-body, in its #nwe-host): taken out and put back at every redraw, the box lost its own
   scroll, and a long post jumped back to its top every few seconds while the admin wrote (12 December 2026). And what Par
   Pari keeps of its page (.prp-kept, prpKeep) */
const rpOwn=x=>x.nodeType===1&&(x.classList.contains('id-sh')||x.classList.contains('map-fx')||x.classList.contains('map-pl')||x.classList.contains('map-gl')||x.classList.contains('sp-hv')||x.classList.contains('nwe-body')||x.classList.contains('prp-kept'));
function rpKids(p,q){
  const o=[...p.childNodes].filter(x=>!rpOwn(x)),n=[...q.childNodes];
  if(o.length===n.length){for(let i=0;i<o.length;i++)rpNode(o[i],n[i]);return;}
  /* the children that still line up at either end are compared pair by pair; the run between is replaced */
  const ok=(a,b)=>a.nodeType===b.nodeType&&(a.nodeType!==1||a.localName===b.localName&&!RP_WHOLE.has(a.localName)&&rpAttrsSame(a,b));
  const L=Math.min(o.length,n.length);let i=0,j=0;
  while(i<L&&ok(o[i],n[i]))i++;
  while(j<L-i&&ok(o[o.length-1-j],n[n.length-1-j]))j++;
  const at=j?o[o.length-j]:null;
  for(let k=i;k<o.length-j;k++)o[k].remove();
  for(let k=i;k<n.length-j;k++)p.insertBefore(n[k],at);
  for(let k=0;k<i;k++)rpNode(o[k],n[k]);
  for(let k=1;k<=j;k++)rpNode(o[o.length-k],n[n.length-k]);
}
/* The mark a scroll-speed script keeps up itself on drawn elements: a section laid out ahead (an inline
   content-visibility, cvAheadStep, el._cva). Taken off before the page is compared, so it is no difference (a section
   marked was replaced at every drawing, the rest of the page kept), and put back on the sections kept; one replaced is
   laid out ahead afresh, if need be, after the drawing (cvAheadSoon) */
function rpMarks(app){
  const cv=[...app.querySelectorAll('[style*="content-visibility"]')].filter(e=>e._cva);
  for(const e of cv){e.style.removeProperty('content-visibility');if(!e.getAttribute('style'))e.removeAttribute('style');}
  return ()=>{for(const e of cv)if(e.isConnected)e.style.contentVisibility='visible';};
}
function renderPatch(app,html){
  if(RPATCH.off)return false;
  const t=document.createElement('template');t.innerHTML=html;
  const want=RPATCH.check?t.innerHTML:null;
  let back=null;
  try{back=rpMarks(app);rpStrip(app);rpKids(app,t.content);}catch(e){RPATCH.err++;return false;}
  RPATCH.n++;if(want!==null)try{RPATCH.check(want,app.innerHTML);}catch(e){}
  try{back();}catch(e){}
  return true;
}
/* ── nothing stays inert after a dialog (2026-11-20) ──
   While a modal dialog is open (showModal: the guest recovery code, the account panel, a guide's sheet…) or #app is
   inert (a tutorial guide), the browser treats the page behind it as inert: no clicks, no focus. In Chrome 156 part of
   the page could stay inert after the dialog had closed. When the founding edict opened 40 ms after the recovery code
   was saved, the page column (.wrap, restyled as the edict was drawn into it) came out inert with everything inside it,
   while looking just as usual, so the edict's answers ignored every click until something else restyled the column
   (caught in the Core game test on CI, 1 run in 12 on 20 Nov; test/hit-diag.mjs). The browser seems to reuse a
   style worked out while the dialog was open. So while anything is modal the root carries a class (ed-modal) whose
   rule gives every element one more declaration: a style worked out then never matches one worked out afterwards,
   and the class going away has every element's style worked out afresh. */
const MODAL_ERA={on:false};
function modalEra(){
  let m=null;try{m=document.querySelector('dialog:modal');}catch(e){m=document.querySelector('dialog[open]');}
  const app=document.getElementById('app'),on=!!(m||(app&&app.inert));
  if(on!==MODAL_ERA.on){MODAL_ERA.on=on;document.documentElement.classList.toggle('ed-modal',on);}
}
try{const mo=new MutationObserver(modalEra);mo.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open','inert']});
  /* a dialog taken off the page while open changes no attribute */
  const kids=()=>{if(document.body)mo.observe(document.body,{childList:true});};if(document.body)kids();else document.addEventListener('DOMContentLoaded',kids);}catch(e){}
/* ── chats that keep to their newest line ──
   Every chat (the drawer's Region, World and Alliance tabs, an alliance's channel, a letters thread, the admin's region
   chats) opens on its newest line and follows each new one while the reader is at the bottom. Scrolling up (a wheel,
   touch, keys, the scroll bar, a search in the page) lets go of the bottom; a box that changes size under it (a long
   draft, the answer or picture bar, a phone's keyboard, a late font, a picture) never does, and scrolling back down
   holds it again. A log drawn by render() carries data-stick="<key>": the same key keeps the reader's place when the page is
   drawn anew, another key (another thread, another region) starts at the newest line, and a key gone from the page is
   forgotten, so a chat opened again shows its newest lines. The drawer's chat keeps its own state (RGC.stick).
   Declared with var: render() may run before this point of the script has. */
var STK=null;
function stk(){
  if(STK)return STK;
  STK={keys:new Map(),u:{t:0,el:null,down:null},ro:null};
  const u=STK.u,mark=e=>{u.t=Date.now();u.el=e.target&&e.target.nodeType===1?e.target:null;},o={capture:true,passive:true};
  for(const t of ['wheel','touchstart','touchmove','keydown'])document.addEventListener(t,mark,o);
  document.addEventListener('pointerdown',e=>{mark(e);u.down=u.el;},o);
  for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{u.t=Date.now();u.down=null;},o);
  if(typeof ResizeObserver==='function')STK.ro=new ResizeObserver(es=>{for(const e of es){const el=e.target._stkBox||e.target;if(el._stk&&el._stk.on())stickPin(el);}});
  try{document.fonts.addEventListener('loadingdone',()=>{for(const el of document.querySelectorAll('[data-stick],#rgc-body'))if(el._stk&&el._stk.on())stickPin(el);});}catch(e){}
  return STK;
}
function stickNear(el){return el.scrollHeight-el.scrollTop-el.clientHeight<48;}
function stickPin(el){if(!el||!el.isConnected)return;const m=el.scrollHeight-el.clientHeight;if(m>0&&el.scrollTop<m-1){el.scrollTop=m;el._stkAt=Date.now();}}
/* the reader is scrolling this box: a wheel, touch or key in it a moment ago, or a pointer held down on it (its scroll bar) */
function stickByHand(el){const u=stk().u;return !!(u.down&&el.contains(u.down)||Date.now()-u.t<1200&&u.el&&el.contains(u.el));}
/* watch a scrolling box; s.on() says whether it holds its newest line, s.set(v) changes that. inner, when given, is the
   list inside it, whose growth is watched too. A scroll away from the bottom lets go of it, unless it comes from no hand
   just after the box was put at its bottom: the box changed size between the two (a draft grown by a key), and it goes
   back down */
function stickWatch(el,s,inner){
  el._stk=s;if(el._stkOn)return;el._stkOn=true;const K=stk();
  el.addEventListener('scroll',()=>{const s=el._stk;if(!s)return;s.y=el.scrollTop;
    if(stickNear(el)){if(!s.on())s.set(true);}
    else if(s.on()){if(!stickByHand(el)&&Date.now()-(el._stkAt||0)<600)stickPin(el);else s.set(false);}},{passive:true});
  el.addEventListener('load',()=>{const s=el._stk;if(s&&s.on())stickPin(el);},true);
  if(K.ro){K.ro.observe(el);if(inner){inner._stkBox=el;K.ro.observe(inner);}}
  if(typeof MutationObserver==='function')new MutationObserver(()=>{const s=el._stk;if(s&&s.on())stickPin(el);}).observe(inner||el,{childList:true,subtree:true,characterData:true});
}
/* after each drawing: every data-stick log on the page at its newest line, or where its reader left it */
function stickAll(){
  const K=stk(),live=new Set();
  for(const el of document.querySelectorAll('[data-stick]')){
    const k=el.dataset.stick;live.add(k);let s=K.keys.get(k);
    if(!s){s={v:true,y:0,on(){return this.v;},set(v){this.v=v;}};K.keys.set(k,s);}
    if(el._stk!==s){stickWatch(el,s);if(s.v)stickPin(el);else el.scrollTop=s.y;}
    else if(s.v)stickPin(el);
  }
  for(const k of K.keys.keys())if(!live.has(k))K.keys.delete(k);
}
/* the player wrote in a log: it goes to its newest line, whatever the reader had scrolled to */
function stickDown(k){const el=document.querySelector(`[data-stick="${CSS.escape(k)}"]`),s=stk().keys.get(k);if(s)s.v=true;if(el)stickPin(el);}
function render(){if(fxRender())return;
  let rewardJump=S.rewardFocus||null;S.rewardFocus=null;
  if(S.nation&&S.rewardHash!==location.hash){const r=rewardRoute(location.hash);S.rewardHash=location.hash;if(rewardPrepare(r))rewardJump=r;}
  const uxPlan=uxPrepare(rewardJump);
  /* a page drawn again in place stays where the reader had it. It is shorter for a moment (unlock links and section
     controls are added after it is drawn), which clamped the scroll near the bottom or let scroll anchoring push the
     page down by the height those additions gave every section above (reading scrollHeight at the end lays the page
     out, anchoring included, before the scroll is compared) */
  const y0=uxPlan||rewardJump?null:window.scrollY;
  /* a heading focused by a jump (tabindex -1) keeps its focus when the page is drawn again */
  const ae=document.activeElement,fidFocus=ae&&ae.id?ae.id:null,fidTab=fidFocus&&ae.getAttribute('tabindex')==='-1';
  let sel=null;try{if(fidFocus&&typeof ae.selectionStart==='number')sel=[ae.selectionStart,ae.selectionEnd];}catch(e){}
  /* A page that would come out exactly as it is (the clock's redraw with nothing new, a snapshot that changed
     nothing shown) is left alone: replacing it cost a full layout and, with the browser translating the page (Google
     Translate), made the translator redo and keep track of the whole page each time, which wore a long session
     down to a crawl. The serial numbers that make SVG ids unique differ from drawing to drawing, so they are
     left out of the comparison. A jump or a reward to show always draws. */
  const html=gamesLocal((OBS?obsBar():PV?pvBar():FR_IN?frBar():'')+(S.nation?shell():PV?pvWait():OWN_WAIT&&OWN_WAIT.on&&!OBS?ownWaitView():foundView())),app=document.getElementById('app'),same=renderKey(html);
  if(same===RENDER_LAST.k&&!uxPlan&&!rewardJump&&app.firstChild&&RENDER_LAST.app===app.firstChild){RENDER_LAST.skips++;return;}
  const navK=navBefore();
  const route=rpRoute();
  let fresh=true;const held=y0>0&&route===RENDER_LAST.route&&pageTranslated()?cvMeasure():null;
  if(pageTranslated()){dismantle(app);RENDER_LAST.tr++;app.innerHTML=html;}
  /* idWatch (the cards' sheen) listens for #app's own children, which a patch keeps: it is told here */
  else if(route===RENDER_LAST.route&&app.firstChild&&renderPatch(app,html)){fresh=false;try{idWatch();}catch(e){}}
  /* the first drawing leaves the visitor in the field of the page's own form they are typing in (hmLay) */
  else if(RENDER_LAST.app||!hmLay(app,html))app.innerHTML=html;
  RENDER_LAST.k=same;RENDER_LAST.app=app.firstChild;RENDER_LAST.route=route;
  /* a page drawn afresh to be put back where the reader had it: in the shape it had (cvHold), or laid out in full */
  if(fresh&&y0>0){if(held){cvHold(held);cvStill();}else cvFull();}
  navAfter(navK);
  if(fidFocus){const el=document.getElementById(fidFocus);if(el&&el!==ae){try{if(fidTab&&!el.hasAttribute('tabindex'))el.setAttribute('tabindex','-1');el.focus({preventScroll:true});if(sel&&el.setSelectionRange)el.setSelectionRange(sel[0],sel[1]);
    /* a new copy of a field with no caret to set (a number field): the caret goes after what is in it, where the typing was */
    else if(!sel&&el.localName==='input'&&el.value&&el.selectionStart==null){const v=el.value;el.value='';el.value=v;}}catch(e){}}}
  /* the Flock's @ picker sits beside the composer, outside the page as drawn: a redraw while the player is typing (the
     clock, a save, a notice) took it away and left Enter to start a new line. Still typing a handle: it comes back,
     unless the player closed it with Escape (fkMnShut; typing opens it again) */
  if(fidFocus==='flk-text'&&!fkMnShut){const el=document.getElementById('flk-text');if(el&&document.activeElement===el)try{fkMnUpdate(el);}catch(e){}}
  drawAllGuill();
  initMaps();
  try{stickAll();}catch(e){}
  try{helpAfter();}catch(e){}
  if(rewardJump)rewardFocus(rewardJump);uxAfter(uxPlan,rewardJump,{id:fidFocus,tab:ae?.getAttribute?.('tabindex')});
  if(y0!=null&&document.documentElement.scrollHeight&&Math.abs(window.scrollY-y0)>1)window.scrollTo({top:y0,left:0,behavior:'instant'});
}
let pvTimer=null;
function updatePreviewSoon(){
  const d=S.draft;for(const el of document.querySelectorAll('.found-nm'))el.textContent=foundNm(d);
  for(const el of document.querySelectorAll('#found-preview .pv-name,.found-bar-n'))el.textContent=d.name.trim()||'Unnamed';
  clearTimeout(pvTimer);pvTimer=setTimeout(updatePreview,220);
}
function updatePreview(){clearTimeout(pvTimer);
  const hpv=document.getElementById('hm-pv');if(hpv)hpv.innerHTML=hmPreviewHTML();
  const hct=document.getElementById('hm-cta');if(hct)hct.innerHTML=hmCtaInner();
  const pv=document.getElementById('found-preview');if(pv)pv.innerHTML=previewCard(S.draft);
  for(const el of document.querySelectorAll('.found-nm'))el.textContent=foundNm(S.draft);
  foundBarPaint();homeTryPaint();
  updateFoundLoc();redrawMaps();
  drawAllGuill();
}
function toast(msg){
  if(typeof gamesLocal!=='function'){}else if(typeof msg==='string')msg=gamesLocal(msg);else if(msg&&typeof msg==='object'&&typeof msg.m==='string')msg={...msg,m:gamesLocal(msg.m)};
  const item={m:String(msg&&typeof msg==='object'?msg.m:msg??'').trim(),links:msg&&typeof msg==='object'&&Array.isArray(msg.links)?msg.links:[],cf:!!(msg&&typeof msg==='object'&&msg.cf)};
  /* k: the toast's kind when its words do not tell it (toastKind); go: a button to a page, {v, l} */
  if(msg&&typeof msg==='object'){if(typeof msg.k==='string'&&msg.k)item.k=msg.k;if(msg.go&&typeof msg.go.v==='string')item.go={v:msg.go.v,l:String(msg.go.l||'')};if(msg.act&&typeof msg.act.a==='string')item.act={a:msg.act.a,l:String(msg.act.l||'')};if(msg.p)item.p=1;if(msg.c)item.c=1;}
  if(!item.m)return;
  const same=x=>x&&x.m===item.m&&JSON.stringify(x.links)===JSON.stringify(item.links);
  if(same(TOASTQ.cur)||TOASTQ.q.some(same))return;
  /* the queue keeps five, dropping the oldest. p: the answer to the player's own click (a Supply Cache sent), which goes
     ahead of the notices waiting and is never the one dropped, as the rewards that click earns arrive right behind it */
  const free=()=>TOASTQ.q.findIndex(x=>!x.p);
  if(item.p){const i=free();TOASTQ.q.splice(i<0?TOASTQ.q.length:i,0,item);}else TOASTQ.q.push(item);
  while(TOASTQ.q.length>5){const i=free();TOASTQ.q.splice(i<0?0:i,1);}
  toastNext();
}
/* the address shows a page's player-facing name where it differs from its internal one (#edicts, not #issues) */
const VIEW_HASH={issues:'edicts'},HASH_VIEW={edicts:'issues'};
/* a view whose address carries what it is looking at, so it can be linked to and Back returns to where it was. Each
   entry gives the hash for the view as it stands now; uxHashView reads them back. */
const VIEW_HASH_FN={};
/* a page that has closed, and the page that took its place: go() and an old address (#flagcomp) land there instead */
const VIEW_MOVED={};
function go(v){
  v=VIEW_MOVED[v]||v;
  uxBeforeNavigation(v);
  S.mpMode='';S.mpRemove=null;S.lsw=null;
  S.rewardHash=location.hash;
  try{const hv=v==='visit'?'visit/'+encodeURIComponent(S.visit||''):VIEW_HASH_FN[v]?VIEW_HASH_FN[v]():VIEW_HASH[v]||v;if(!S.noPush&&(location.hash||'').slice(1)!==hv)history.pushState(null,'','#'+hv);}catch(e){}S.noPush=false;
  S.view=v;S.atlasPlay=false;if(v!=='explore')S.siteEdit=null;S.openIssue=null;S.result=null;S.confirmDissolve=false;S.mapMsg='';S.warMsg='';S.confirmWar=null;S.mapTarget=null;S.confirmLeave=false;S.alMsg='';S.tradeMsg='';S.cityMsg='';S.confirmDemo=null;S.spDm=null;S.cabPick=null;S.cabMsg='';S.gamesMsg='';S.mapClaim=null;S.msgErr='';if(v==='stats'&&!S.statsKeep){S.statsFor=null;S.statsTab=stTabLast();}S.statsKeep=false;S.loreEdit=false;
  if(v==='settings'&&(!S.settings||!settingsDirty()))S.settings=settingsFrom(S.nation);
  render();
}

/* ───────── actions ───────── */
function found(){
  if(regDisabled(REG.id)){S.foundErr=regionMessage(REG.id);render();return;}
  if(S.mode==='world'&&!RCTRL.ready){S.foundErr='Checking region availability. Please try again.';render();return;}
  if(S.dissolving){S.foundErr=DISSOLVING_MSG;render();return;}
  const d=S.draft,name=d.name.trim().replace(/\s+/g,' ');
  if(name.length<2){S.foundErr='Give your nation a name of at least two characters.';render();const el=document.getElementById('d-name');if(el)el.focus();return;}
  if(nameTaken(name,REG.id)){S.foundErr=`${REG.name} already has a nation called ${name}. Choose another name.`;render();const el=document.getElementById('d-name');if(el)el.focus();return;}
  if(S.banned){S.foundErr=`This account is banned from Edictum${S.banned.note?': '+S.banned.note:''}. If you think this is a mistake, create a support ticket on the Help page or write to ${CONTACT}.`;render();return;}
  if(regFull(REG.id)){S.foundErr=`${REG.name} is full: it has room for ${regCap(REG.id)} active nations. Choose another region at the top of the page.`;render();return;}
  S.foundErr='';try{localStorage.removeItem(DRAFT_SS);sessionStorage.removeItem(DRAFT_SS);}catch(e){}
  const now=Date.now(),{s,b}=foundStats(d.answers);
  const n={v:1,name,pretitle:d.pretitle,motto:d.motto.trim(),capital:d.capital.trim()||'Port Alder',leader:d.leader.trim()||'Leader',currency:d.currency.trim()||'crown',animal:d.animal.trim()||'otter',
    demonym:d.demonym.trim()||demonymOf(name),flag:clone(d.flag),...(d.fx&&d.fx.capital&&d.capital.trim()===d.fx.capital?{capA:d.fx.capital}:{}),founded:now,reg:REG.id,s,budget:b,policies:{},pop:5,popAt:now,answered:[],inbox:[],issueClock:now,issueSeq:0,freq:FREQ_DEF,
    log:[{t:now,k:'found'}],seed:String(hash(name+':'+now)),updatedAt:now,bv:SAVE_BV,claims:[],mileAck:1,mbg:20,onb:{v:1,u:[]}};
  for(let i=0;i<2;i++){n.inbox.push({id:pickIssue(n),at:now});n.issueSeq++;}
  /* the clock as if the last edict came a slot less EDICT_FIRST ago: the next one arrives five minutes in, the one
     after ten minutes later (edictHead), then every 30 */
  n.issueClock=now-(FREQ_DEF-EDICT_FIRST)*60000;
  /* Start over (Settings › Account › Danger zone): the old nation's culture and look come along under the same name */
  const rs=sgCarry();if(rs&&nameFold(rs.name)===nameFold(name)&&rs.keep&&typeof rs.keep==='object')for(const f of SG_CARRY)if(f in rs.keep)n[f]=clone(rs.keep[f]);
  sgCarry(null);
  /* war, round two: a nation risen from its fall brings what it earned, and in the same region a small start */
  try{wrFoundCarry(n,now);}catch(e){console.warn('rise again',e);}
  /* the spot waits until the other nations' land is known (landWait): settled then, if still free, or never offline */
  const pick=cellOf(d.loc),held=pick>=0?landWait():'',cell=held?-1:pick,lost=cell>=0&&!!pickProblem(cell,territory());
  if(cell>=0&&!lost){n.loc=locOf(cell);n.log.unshift({t:now,k:'settle',a:landName(cell)});centerMain(cell,NEAR_Z);}
  commit(normalize(n));
  if(held==='wait'){S.landQ=pick;S.landQk=null;}
  S.view='nation';S.mapMsg='';render();window.scrollTo(0,0);
  toast(held==='off'||held==='stale'?fullName(n)+' has been founded. '+landMsg(held):held?fullName(n)+' has been founded. Its capital goes up as soon as the map of '+REGION+' has loaded.':lost?fullName(n)+' has been founded, but its chosen location was just taken. Choose another on the Map page.':fullName(n)+' has been founded.');
}
/* From the front page the region's records may not be in yet (nothing is read before the visitor starts founding:
   connect, hmEngage), and found() checks the name and the room against them: it waits for them, as settling does,
   for LAND_WAIT_MS at most, showing the button busy meanwhile. */
found=(f=>function(){
  hmEngage();hmAutoFlag();
  if(S.mode==='world'&&!OBS&&!PV&&!worldHeardAt&&!HM.giveUp){
    /* the region read at once, straight from the server (landKick), rather than waiting for the live feed, which a tab
       nobody has touched yet (after the reload into a chosen region) starts late */
    if(!HM.worldAt){HM.worldAt=Date.now();if(!HM.wait)HM.wait='quick';render();try{if(typeof landKick==='function'){landKickAt=Date.now();landKick();}}catch(e){}}
    if(Date.now()-HM.worldAt<LAND_WAIT_MS){clearTimeout(HM.worldT);HM.worldT=setTimeout(()=>found(),200);return;}
    HM.giveUp=true;console.warn('[edictum] The region did not load; founding goes ahead with what the page has.');
  }
  HM.worldAt=0;HM.wait='';
  return f.apply(this,arguments);
})(found);
function answer(id,o,how){
  const now=Date.now();
  const n=clone(syncInbox(S.nation,now));
  if(!n.inbox.some(x=>x.id===id))return;
  const ent=n.inbox.find(x=>x.id===id),cab=!!(how&&how.cab&&ent.cr);
  const is=ISSUE_BY_ID[id],opt0=is&&is.o[o];if(!opt0)return;
  /* a gamble: the motion's own outcome if the roll comes off, its g outcome if not (gmbRoll, seeded: no second try) */
  const gm=opt0.g&&!cab?gmbRoll(n,id,ent,opt0.g.p):null,opt=gm&&!gm.ok?{...opt0,e:opt0.g.e,fx:opt0.g.fx}:opt0;
  /* the colours the motion asks for, as the player chose them beside it (edcTake): fill names them in the outcome */
  const hue=opt0.hue?edcTake(n,is,o):null;if(hue)ent.hu=hue.c;
  const wasFull=deskN(n.inbox)>=edictCapAt(now);
  /* economic output a year before the edict, for the result page */
  let outBefore=0;try{const g=gdp(S.nation,now,myId());if(g>0&&isFinite(g))outBefore=g;}catch(e){}
  n.pop=popNow(n,now);n.popAt=now;if(n.name&&!n.npc)driftTick(n,now);
  const before={...n.s},budBefore=budgetSorted(n),leaderBefore=n.leader,polBefore={...n.policies},preBefore=n.pretitle,catBefore=classify(n.s),cabBefore=clone(cabOf(n)),rulerBefore=n.ruler;
  const fx=fill(opt.fx,n,ent),prior={id,t:now,title:fill(is.t,n,ent),fx};
  /* Productivity and Prosperity beyond 100 before the edict (growth without a ceiling), for the result page */
  gcAdvance(n,now);const pdB=prodOf(n,now),wbB=wbOf(n),incB=incomeW(wealthW(n))*pdB;
  /* income tax (round two, 29 Nov 2026): what the Treasury and the ceiling keep out of a rise, and a rise funded
     without new taxes for mandate (txFree), all in the ledger (txTake) */
  const tx0=typeof txStart==='function'?txStart(n):0;let txF=0,eff=opt.e;
  if(o>=0&&!cab&&eff&&+eff.tax>0&&typeof txFreeOn==='function'&&txFreeOn(id,o)&&mdOk(n,'txf',now)){const r=txRiseOf(n,+eff.tax,true);if(r>=0.005){eff=Object.assign({},eff);delete eff.tax;txF=r;mdSpend(n,'txf',now);txBorrow(n,r,now);}}
  applyEffects(n,eff);
  const txStop=typeof txTake==='function'?txTake(n,now,ent.cr?'c':'e',tx0,id,txF):null;S.txFree=null;
  const geoNotes=geoAfter(n,opt,ent,now,prior);
  const cabNotes=[];if(n.leader!==leaderBefore)cabNotes.push(`your head of government is now styled ${n.leader}`);if(n.ruler!==rulerBefore)cabNotes.push(`${n.leader} ${n.ruler} now leads ${n.name}`);
  const loy=[];for(const pf of PF_KEYS){const a=cabBefore[pf],b=cabOf(n)[pf];if(a&&b&&a.nm!==b.nm)cabNotes.push(`${b.nm} is the new ${PF[pf][2]}`);else if(a&&b&&Math.abs(a.lo-b.lo)>=1)loy.push([pf,a.lo,b.lo]);}
  if(loy.length>=3){const avg=Math.round(loy.reduce((t,[,x,y])=>t+y-x,0)/loy.length);cabNotes.push(`loyalty ${avg>0?'rose':'fell'} across the cabinet (${avg>0?'+':'−'}${Math.abs(avg)} on average)`);}
  else for(const [pf,x,y] of loy)cabNotes.push(`${PF[pf][2]} ${cabOf(n)[pf].nm}: loyalty ${x} → ${y}`);
  const rec={id,o,t:now,fx};if(gm)rec.g=gm.ok?1:0;if(cab)rec.c=1;if(hue)rec.k=hue.c;n.answered.push(rec);n.answered=n.answered.slice(-80);
  if(gm){const c=n.gmb||{};n.gmb={w:(c.w|0)+(gm.ok?1:0),l:(c.l|0)+(gm.ok?0:1)};}
  if(ent.cr&&!cab)n.crd=(n.crd|0)+1;
  n.inbox=n.inbox.filter(x=>x.id!==id);
  if(wasFull)n.issueClock=now;
  if(o>=0)n.dec=decisions(n)+1;markSeen(n,id);
  const catAfter=classify(n.s);
  if(catAfter!==catBefore)n.log.unshift({t:now,k:'cat',a:catBefore,b:catAfter});
  n.log=n.log.slice(0,60);
  commit(n);
  /* only what the edict did to output, through Prosperity (income, beyond 100 too) and Productivity, not the population
     that grew meanwhile */
  const pdA=prodOf(n,now),wbA=wbOf(n),incA=incomeW(wealthW(n))*pdA,out=outBefore&&incB>0&&Math.abs(incA/incB-1)>=0.0005?{a:outBefore,b:outBefore*incA/incB}:null;
  const gc={pa:pdB,pb:pdA,wa:wbB,wb:wbA};
  S.result={id,o,fx,t:now,...(hue?{k:hue.c,kp:hue.p}:{}),before,tx:txStop,after:{...n.s},catBefore,catAfter,out,gc,gm:gm?{p:opt0.g.p,w:fill(opt0.g.w,n,ent),l:fill(opt0.g.l,n,ent),ok:gm.ok,roll:gm.roll,need:gm.need}:null,crs:ent.cr?{cab,by:crsSigner(n,is)}:null,
    cab:cabNotes,geo:geoNotes,ctx:ent.nb?{nb:ent.nb,nbn:ent.nbn}:null,enacted:Object.keys(n.policies).filter(k=>!polBefore[k]),repealed:Object.keys(polBefore).filter(k=>!n.policies[k]),pre:preBefore!==n.pretitle,bud:budgetChanges(budBefore,budgetSorted(n))};
  S.openIssue=null;render();window.scrollTo(0,0);
}
function dismiss(id){
  const now=Date.now(),n=clone(syncInbox(S.nation,now));
  if(!n.inbox.some(x=>x.id===id))return;
  if(n.inbox.some(x=>x.id===id&&x.cr)){crsHandOver(id);return;}
  const ent=n.inbox.find(x=>x.id===id);if(ent.sh)n.shDone=(n.shDone||[]).concat(ent.sh).slice(-60);markSeen(n,id);
  if(deskN(n.inbox)>=edictCapAt(now))n.issueClock=now;
  n.inbox=n.inbox.filter(x=>x.id!==id);
  n.answered.push({id,o:-1,t:now,fx:''});n.answered=n.answered.slice(-80);
  commit(n);S.openIssue=null;render();window.scrollTo(0,0);toast('Vetoed. The edict is struck from the record.');
}
function saveSettings(){
  const st=S.settings,now=Date.now();
  let n=clone(syncInbox(S.nation,now));
  const t=(v,max,def)=>String(v||'').trim().slice(0,max)||def;
  const pt=String(st.pretitle||'').trim();if(st.ptCustom&&pt.length<2){toast('Give your type of state a name of at least two letters.');SG.tab='nation';render();const el=document.getElementById('s-pretitle');if(el)el.focus();return false;}
  n.pretitle=t(st.pretitle,40,n.pretitle);if(st.ptCustom&&!PRETITLES.includes(n.pretitle)&&STATE_BASES.includes(st.ptb))n.ptb=st.ptb;else delete n.ptb;n.motto=String(st.motto||'').trim().slice(0,80);n.capital=t(st.capital,40,n.capital);n.leader=t(st.leader,40,n.leader);
  n.animal=t(st.animal,30,n.animal);n.demonym=t(st.demonym,40,n.demonym);
  for(const [k,max] of [['ruler',40],['lang',30],['faith',50],['sport',30],['dish',40],['anthem',60],['about',280]])n[k]=String(st[k]||'').trim().slice(0,max);
  n.beliefOutlook=beliefValue(BELIEF_OUTLOOK,st.beliefOutlook);n.beliefGov=beliefValue(BELIEF_GOV,st.beliefGov);n.beliefWords=String(st.beliefWords||'').trim().slice(0,160);n.beliefOccasion=String(st.beliefOccasion||'').trim().slice(0,60);
  {const mc=safeColor(st.mapc,'');n.mapc=tutMapcOk(n,mc)&&ctgMcOk(n,mc)?mc:n.mapc||'';}
  commit(n);S.settings=settingsFrom(n);render();toast('Changes saved.');return true;
}
/* Edicts: the pace and the topics apply at once, and the tab says so for a moment */
function sgApply(fn){
  if(!S.nation)return;const now=Date.now(),n=clone(syncInbox(S.nation,now));fn(n);commit(n);
  SG.saved={k:SG.tab,t:Date.now()};render();
  setTimeout(()=>{if(SG.saved&&Date.now()-SG.saved.t>=2400){SG.saved=null;for(const e of document.querySelectorAll('[data-sg-saved]'))e.textContent='';}},2500);
}
async function dissolve(draft){
  const uid=S.uid,db=S.db,world=S.mode==='world',again=!!(draft&&draft.name);
  /* a save still on its way, or a read made before the deletion reaches the server, must not bring it back (syncOwnNation) */
  goneFounded=S.nation&&S.nation.founded||0;ownLatest=null;conflictPending=false;carried=false;ownActs=[];ownActsBroken=0;
  S.nation=null;saveLocal(null);S.confirmDissolve=false;S.result=null;S.openIssue=null;S.view='nation';S.draft=again?draft:newDraft();S.settings=null;
  if(again)draftKeep();
  render();window.scrollTo(0,0);toast(again?`Starting over: answer the founding questions and found ${draft.name} again.`
    :FR_IN&&frSeedRead()?'The test nation is dissolved. The Ministry is founding a new one.'
    :'Your nation has been dissolved. You can found a new one.');
  if(world&&db&&uid){
    /* founding again waits for this (found: S.dissolving), so a new nation never meets the old one's record */
    S.dissolving=true;
    try{clearTimeout(remoteTimer);remoteTimer=0;remoteDirty=false;while(remoteBusy)await sleep(100);
      try{await db.doc('nations/'+uid).delete({how:again?'restart':'dissolve'});}catch(e){}}
    finally{S.dissolving=false;if(!S.nation&&S.foundErr===DISSOLVING_MSG){S.foundErr='';render();}}
  }
}
const DISSOLVING_MSG='One moment: the old nation is still being cleared away. Try again in a second.';
/* one post per document in boards/<region>/posts; the rules take one post per nation every RMB_GAP */
const RMB_GAP=20000;
let rmbBusy=false,rmbLast=0;
/* An admin may post as the Edictum team (the signature kept on the portal's Community boards page) on any region's
   board: always while observing another region, and by choice on their own region's. The server checks the claim
   and does not pace the team. */
function rmbTeamOk(){return !!S.isOwner&&!!S.db&&!S.banned&&(S.mode==='world'||!!OBS);}
function rmbNationOk(){return S.mode==='world'&&!OBS&&!!S.nation;}
function rmbAsTeam(){return rmbTeamOk()&&(!rmbNationOk()||S.rmbAs==='team');}
/* a message, or with reply set a reply to the message RGN.re (functions/board.js: one level deep, paced alike) */
async function postRmb(reply){
  const re=reply?RGN.re:'',text=(reply?RGN.reDraft:S.rmbDraft).trim(),team=rmbAsTeam();
  if(!text||rmbBusy||!team&&(S.mode!=='world'||!S.nation)||reply&&!re)return;
  const wait=rmbLast+RMB_GAP-Date.now();
  if(!team&&wait>0){toast(`The board takes one message from each nation every ${RMB_GAP/1000} seconds. Post again in ${Math.ceil(wait/1000)} seconds.`);return;}
  rmbBusy=true;if(reply)RGN.reDraft='';else S.rmbDraft='';
  try{await S.db.post(REG.id,text.slice(0,400),{...(team?{as:'team',...cbaSign()}:{}),...(re?{re}:{})});if(!team){rmbLast=Date.now();tutMark('b');}if(reply&&RGN.re===re)RGN.re='';}
  catch(e){if(reply)RGN.reDraft=text;else S.rmbDraft=text;
    if(e&&e.code==='rmb_reply_missing'){RGN.re='';RGN.reDraft='';toast(e.message);}
    else if(e&&['registration_required','moderated','banned','region_disabled'].includes(e.code))toast(e.message);else if(e&&['quota_exceeded','not_granted'].includes(e.code))toast(`The board takes one message from each nation every ${RMB_GAP/1000} seconds. Try again in a moment.`);else handleWriteError(e);}
  finally{rmbBusy=false;render();}
}
async function removePost(aid,pid){
  if(!S.db||rmbBusy||!pid)return;
  rmbBusy=true;
  try{await S.db.doc('boards/'+REG.id+'/posts/'+pid).delete();toast('Message removed.');}
  catch(e){handleWriteError(e);}
  finally{rmbBusy=false;}
}

