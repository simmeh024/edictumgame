/* ── Laboratory ── */
/* a row for each material the stage asks for: how much of it has come, and the buttons to send more (or that it is all there) */
function rsGiveRow(kind,m,g){
  const need=rsNeed(m,g),st=stockNow(S.nation,Date.now());
  return `<div class="la-mats">${RES.filter(r=>m[r]>0).map(r=>{const left=need[r]||0,have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="rs-give" data-k="${kind}" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<0.1?' disabled':''}>${l}</button>`;};
    return `<div class="wd-give rs-give la-mat${left?'':' done'}">${resIco(r)}<span class="la-mw"><span class="la-mt"><b>${esc(cap1(resName(r)))}</b><span class="hint num">${left?`${fmtAmt(m[r]-left)} of ${fmtAmt(m[r])}`:fmtAmt(m[r])}</span></span><span class="la-mb" aria-hidden="true"><i style="width:${((1-left/m[r])*100).toFixed(1)}%"></i></span>${left?`<span class="hint">${fmtAmt(left)} still needed · you have ${have}</span>`:'<span class="la-mok">All delivered</span>'}</span>${left?`<span class="wd-gb">${b(10,'Give 10')}${b(50,'Give 50')}${b(Infinity,'Give what I can')}</span>`:''}</div>`;}).join('')}</div>`;
}
function rsStageHTML(n,kind,title,m,g,u,half,now,mdk){
  const tot=RES.reduce((s,r)=>s+(m[r]||0),0),got=RES.reduce((s,r)=>s+Math.min(m[r]||0,num0(g[r])),0),f=u?1:tot?got/tot:1;
  return `<div class="rs-stage la-stage"><p class="la-sh"><b>${esc(title)}</b><span class="hint num">${u?'All materials delivered':`${Math.floor(f*100)}% delivered`}</span></p>
    ${u?`<p class="hint">${esc(costText(m))}</p><p class="rs-works">${rsIco('clock',16)} ${u>now?`The builders are at work: done in ${fmtDur(u-now)}.`:'Finished: it opens at the next moment.'}${!half&&u>now?` <button type="button" class="btn ghost sm" data-act="rs-md" data-k="rsSpeed" data-v="${mdk}">Accelerate · ${mdCost(n,'rsSpeed')} mandate</button>`:''}</p>`:rsGiveRow(kind,m,g)}</div>`;
}
function rsFoundHTML(n){
  const p=rsOf(n),again=!!(p.i||p.rz);if(!(RSF.c>=0)&&p.sc>=0)RSF.c=p.sc;if(!RSF.dn)RSF.dn=p.dn||rsDirDefault(n);if(!RSF.nm)RSF.nm=p.nm||cap1(rsInstName(n,0).replace(/^the /,''));
  const idle=rsIdleWhy(n);
  return `<section class="section rs-box rs-found">${again?`<div class="rs-ruinfig">${rsLabArt(rsLabState(n,Date.now()),'lab')}</div>`:''}<p class="eyebrow">${again?'Rebuilding':'A Nation of Discovery'}</p><h2 class="h2">${again?'Rebuild the laboratory':'Where the laboratory will stand'}</h2>
    ${again&&idle?`<p>${esc(idle)}</p>`:'<p>Choose the kind of site, then the hex within your borders. Each kind of site has its own advantage, and the laboratory stays where it is built.</p>'}
    ${rsSiteFormHTML(n)}
    ${again?'':`<div class="rs-form"><label class="lbl" for="rs-nm">Name of the laboratory</label><input id="rs-nm" data-rsf="nm" maxlength="48" value="${esc(RSF.nm)}">
    <label class="lbl" for="rs-dn">Scientific director</label><input id="rs-dn" data-rsf="dn" maxlength="48" value="${esc(RSF.dn)}"></div>
    ${rsDirPicker(n)}`}
    <p class="hint">An enemy that takes the laboratory’s hex holds it: nothing researched is ever lost, but no research is done until the hex is yours again, and an occupier may destroy it.</p>
    <button type="button" class="btn" data-act="rs-found"${RSF.c>=0?'':' disabled'}>${again?'Rebuild the laboratory here':'Found the laboratory here'}</button></section>`;
}
/* the director's portrait, from Customise › Portraits' pieces (only those this nation is offered: ptOffered) */
function rsDirPicker(n){
  const L=Object.assign({},RSF.dl||(rsOf(n)||{}).dl||{}),nm=RSF.dn||(rsOf(n)||{}).dn||rsDirDefault(n);
  const row=k=>{const R=PT_ROW_BY[k],v=L[k]|0;return `<div class="rs-lk"><span class="lbl">${esc(R[1])}</span><button type="button" class="btn ghost sm" data-act="rs-look" data-k="${k}" data-d="-1" aria-label="Previous ${esc(R[1].toLowerCase())}">‹</button><span class="rs-lkv">${esc(R[2][v]||R[2][0])}</span><button type="button" class="btn ghost sm" data-act="rs-look" data-k="${k}" data-d="1" aria-label="Next ${esc(R[1].toLowerCase())}">›</button></div>`;};
  let med='';try{med=cvMed({seed:nm,look:ptLookNorm(L),cls:'rs-med'});}catch(e){}
  return `<div class="rs-dir">${med}<div class="rs-lks">${RS_LOOK_ROWS.map(row).join('')}</div></div>`;
}
function rsLabHTML(n,now){
  const p=rsOf(n);if(!rsPlaced(n))return rsFoundHTML(n);
  const B=rsBuildState(n),l=p.l|0,idle=rsIdleWhy(n);
  const head=`<section class="section rs-box rs-labhead la-head"><div class="rs-labfig" data-labfig="lab">${rsLabArt(rsLabState(n,now),'lab')}${rsLabProgressHTML(n,now)}</div><div class="la-headb"><p class="eyebrow">${esc(rsLabPlace(n))} · ${esc(rsSiteOf(n).n)}</p><h2 class="h2">${esc(cap1(p.i?rsInstName(n,l):p.nm))}</h2><p>${p.i?`Opened ${fmtDate(p.i)}. ${l?`${esc(cap1(p.nm))} has grown into ${esc(rsInstName(n,l))}, level ${roman(l+1)} of IX.`:'Level I of IX: the laboratory itself, with eight institutions to grow into.'}`:`Under construction: ${5-p.st} of five stages to go.`}${idle?` <b class="dn">${esc(idle)}</b>`:''}</p>
    <div class="rs-dirline">${(()=>{try{return cvMed({seed:p.dn||'',look:p.dl||{},cls:'rs-med sm'});}catch(e){return '';}})()}<span><b>${esc(p.dn||'')}</b><span class="hint">Scientific director</span></span><button type="button" class="linkish small" data-act="rs-dir">Edit the portrait</button></div></div></section>`;
  const edit=RSU.dir?`<section class="section rs-box"><h2 class="h2">The scientific director</h2><div class="rs-form"><label class="lbl" for="rs-dn">Name</label><input id="rs-dn" data-rsf="dn" maxlength="48" value="${esc(RSF.dn||p.dn||'')}"></div>${rsDirPicker(n)}<div class="row"><button type="button" class="btn" data-act="rs-dir-save">Save</button><button type="button" class="btn ghost" data-act="rs-dir">Cancel</button></div></section>`:'';
  const stages=p.st<5||!p.i?`<section class="section rs-box"><h2 class="h2">Construction</h2>${!p.i&&!p.rz&&p.st===0&&!p.su&&!Object.keys(p.sg||{}).length?`<p class="hint">The laboratory will stand at ${esc(rsLabPlace(n))}. <button type="button" class="linkish small" data-act="rs-move">Move the site</button> (until the builders start)</p>`:''}${labCards(n,'s','rs-steps',RS_LAB.map(([nm,d],j)=>[j<p.st?'done':j===p.st?'now':'later',j<p.st?'✓':j+1,nm,d,j<p.st?'Built':j===p.st?'Under way':'',j===p.st?rsLabState(n,now).f:null]))}${B?rsStageHTML(n,'lab',`Stage ${B.j+1}: ${B.nm}`,B.m,B.g,B.u,B.half,now,'lab'):''}</section>`:'';
  const inst=p.i?`<section class="section rs-box"><h2 class="h2">The institutions</h2>${labCards(n,'i','rs-inst',RS_INST.map((x,j)=>{const on=j<=l,nx=j===l+1,f=nx&&B&&B.kind==='inst'&&B.ok?rsLabState(n,now).xf:null;return [on?'done':nx?'now':'later',roman(j+1),cap1(rsInstName(n,j)),j?`+${x[1]} Research Credits a day · ${x[2]} stages`:'The laboratory',j===l?'Your level':nx?(f?'Being built':'Next'):'',f];}))}
    ${B&&B.kind==='inst'?(B.ok?rsStageHTML(n,'inst',`${cap1(rsInstName(n,B.l))}: stage ${B.j+1} of ${B.N}`,B.m,B.g,B.u,B.half,now,'inst'):`<p class="hint">${esc(cap1(rsInstName(n,B.l)))} waits for the research: ${esc(rsMilestoneWords(B.l))}.</p>`):''}</section>`:'';
  const ch=p.i?`<section class="section rs-box"><h2 class="h2">Scientific Grand Challenges</h2><p class="hint">National works of the later tiers. Several later technologies need one finished.</p><div class="rs-chs">${RS_CH_KEYS.map(id=>rsChHTML(n,id,now)).join('')}<div class="rs-ch"><p class="lbl">Tier XVI</p><b>The Grand Academy</b><p class="hint">Built as the laboratory’s fifth institution, once Tier XVI is complete in three tracks.</p>${(p.l|0)>=4?'<p class="rs-done">'+rsIco('check',16)+' Complete</p>':''}</div></div></section>`:'';
  return head+edit+stages+inst+ch;
}
const rsMilestoneWords=l=>l<=3?['one track at Tier IV','one track at Tier VIII and another at IV','one track at Tier XII and two others at VIII'][l-1]:`three tracks at Tier ${roman([16,18,20,22,24][l-4])}`;
function rsChHTML(n,id,now){
  const C=RS_CH[id],p=rsOf(n),c=p.ch&&p.ch[id],why=c?[]:rsChWhy(n,id,now),N=C.st,s=c?c.s:0;
  let body='';
  if(c&&c.d)body=`<p class="rs-done">${rsIco('check',16)} Completed ${fmtDate(c.d)}</p>`;
  else if(c){const S0=rsChStage(id,s);body=rsStageHTML(n,id,`Stage ${s+1} of ${N}: ${(RS_CH_STAGE_N[id]||[])[s]||''}`,S0.m,c.g||{},c.u||0,!!c.h,now,id);}
  else body=why.length?`<ul class="rs-whyl">${why.map(w=>`<li>${rsIco('lock',12)} ${esc(w)}</li>`).join('')}</ul>`:`<button type="button" class="btn sm" data-act="rs-ch" data-v="${id}">Begin the works</button>`;
  return `<div class="rs-ch${c&&c.d?' done':''}">${rsChSVG(id,c&&c.d?N:s,N)}<p class="lbl">Tier ${roman(C.t)} · ${N} stages</p><b>${esc(C.n)}</b><p class="hint">${esc(C.d)} ${esc(rsFxParts(C.fx).join(', '))}.</p>${body}</div>`;
}
/* ── Scientific record ── */
const RS_REC_K={all:null,d:['d','s'],b:['b','x','i','f','p','g','fn','lx','rz'],c:['c','cs','cb'],a:['a','l','lc','m','pj']};
function rsRecWords(n,e){
  const [t,k,a,b]=e,r=RS[a];
  switch(k){
    case 'd':return r?['Discovery',`${r.n} (${RS_TRACKS[r.k].n}, Tier ${roman(r.t)}). ${rsFxLine(r)}`]:null;
    case 's':return r?['Study begun',`The study of ${r.n} began, for ${b} Research Credits.`]:null;
    case 'p':return ['The petition',`The government granted the scientists’ petition: a laboratory ${RS_SITES[a]?RS_SITES[a].n.toLowerCase().replace(/^the /,'in the '):'of its own'}.`];
    case 'f':return ['Foundation',`${b} was placed at ${typeof a==='number'&&a>=0&&a<MAP.N?landName(a):'its site'}.`];
    case 'rz':return ['Destroyed',a?`${a} destroyed the laboratory. The archives were saved.`:String(b||'The laboratory must be rebuilt.')];
    case 'b':return ['Construction',`${RS_LAB[a]?RS_LAB[a][0]:'A stage'} was finished.`];
    case 'g':return ['Grant',`The Founding Research Grant: ${b} Research Credits.`];
    case 'lx':return ['The land office',`${a} land ${a===1?'credit':'credits'} signed over: ${b} Research ${b===1?'Credit':'Credits'}.`];
    case 'fn':return ['Field notes',`Your explorers’ notes from ${Number.isInteger(a)&&SITES[a]?siteName(a):'a first find'}: ${b} Research ${b===1?'Credit':'Credits'}.`];
    case 'x':return ['Expansion',`A stage of ${rsInstName(n,a)} was finished (${b}).`];
    case 'i':return ['Institution',`${cap1(rsInstName(n,a))} opened its doors.`];
    case 'cb':return ['Grand Challenge',`Work began on ${RS_CH[a]?RS_CH[a].n:'a Grand Challenge'}.`];
    case 'cs':return ['Grand Challenge',`${RS_CH[a]?RS_CH[a].n:'A Grand Challenge'}: stage ${b} finished.`];
    case 'c':return ['Grand Challenge',`${RS_CH[a]?RS_CH[a].n:'A Grand Challenge'} was completed.`];
    case 'm':return ['Initiative',`${RS_MD[a]?RS_MD[a][1]:'A scientific initiative'}.`];
    case 'l':return ['Letter',`${b||'A letter from the laboratory'} was answered.`];
    case 'a':return ['Award',String(b||'An award')];
    case 'lc':return ['Licence',String(b||'A technology licence')];
    case 'pj':return ['Alliance research',String(b||'An alliance research project')];
  }
  return null;
}
function rsRecordHTML(n){
  const h=((n.nrx||{}).h||[]),ks=RS_REC_K[RSU.rf]||null,rows=[];let day='';
  for(const e of h){if(ks&&!ks.includes(e[1]))continue;const w=rsRecWords(n,e);if(!w)continue;const d=fmtDate(e[0]);if(d!==day){rows.push(`<li class="rs-day">${esc(d)}</li>`);day=d;}
    rows.push(`<li class="rs-rec rs-rk-${e[1]}"><span class="lbl">${esc(w[0])}</span><span>${esc(w[1])}</span><span class="hint num">${fmtTime(e[0])}</span></li>`);if(rows.length>400)break;}
  const chips=[['all','Everything'],['d','Discoveries'],['b','The laboratory'],['c','Grand Challenges'],['a','Awards and letters']].map(([k,l])=>`<button type="button" class="chip-btn${RSU.rf===k?' on':''}" data-act="rs-rf" data-v="${k}" aria-pressed="${RSU.rf===k}">${l}</button>`).join('');
  return `<section class="section rs-box"><h2 class="h2">The scientific record of ${esc(n.name)}</h2><div class="rs-chips">${chips}</div>${rows.length?`<ol class="rs-recl">${rows.join('')}</ol>`:'<p class="hint">Nothing recorded yet.</p>'}</section>`;
}
/* ── the page ── */
function rsClosedHTML(n){
  const e=mcEdicts(n),dv=n.nrx&&Number.isInteger(n.nrx.dv)?n.nrx.dv:-1,at=dv>=0?dv+RS_AGAIN:RS_AT,f=clamp(e/at,0,1);
  return `<header class="vh"><p class="eyebrow">Science & innovation</p><h1>Research</h1><p>A National Research Programme opens once the nation’s scientists petition the government.</p></header>
    <section class="section rs-box"><h2 class="h2">${dv>=0?'The petition was set aside':'Not yet'}</h2><p>${dv>=0?`The scientists will ask again after ${Math.max(0,at-e)} more enacted edicts.`:`The scientists of ${esc(n.name)} will petition the government once it has enacted ${RS_AT} edicts. It has enacted ${e}.`}</p><span class="bar"><i style="width:${(f*100).toFixed(1)}%"></i></span></section>`;
}
/*@lazy-page pages*/
function rsView(now){
  const n=S.nation;if(!n)return '';const p=rsOf(n);if(!p)return rsClosedHTML(n);now=now||Date.now();
  if(!RS_TABS.some(t=>t[0]===RSU.tab))RSU.tab='overview';
  const pane=(k,h)=>`<div class="rs-pane" id="rs-p-${k}" data-rs="${k}" role="tabpanel" aria-labelledby="rs-tab-${k}">${h}</div>`;
  const tabs=RS_TABS.map(([k,l])=>`<button type="button" role="tab" class="gv-tab rs-tab${RSU.tab===k?' on':''}" id="rs-tab-${k}" data-act="rs-tab" data-v="${k}" aria-selected="${RSU.tab===k}" tabindex="${RSU.tab===k?0:-1}">${l}</button>`).join('');
  let body='';
  try{body=pane('overview',rsOverviewHTML(n,now))+pane('tree',p.i?rsTreeHTML(n,now):`<section class="section rs-box"><p>The research tree opens with the laboratory. You can already see what lies ahead:</p></section>${rsTreePreview(n)}`)+pane('lab',rsLabHTML(n,now))+pane('coop',rsCoopHTML(n,now))+pane('record',rsRecordHTML(n));}
  catch(e){console.warn('research',e);body='<p class="hint">The Research page could not be drawn.</p>';}
  return `<header class="vh"><p class="eyebrow">Science & innovation</p><h1>Research</h1><p>Develop your nation through science, industry and discovery.</p></header>
    <div class="rs" id="rs" data-tab="${RSU.tab}"><div class="gv-tabs rs-tabs" role="tablist" aria-label="Research">${tabs}</div>${rsFigs(n,now)}${body}</div>`;
}
/* before the laboratory opens: the first era of every track, to look at */
function rsTreePreview(n){return `<div class="rs-prev">${RS_TRACKS.map((T,k)=>`<section class="section rs-box"><h3 class="h2">${rsIco(T.ico,20)} ${T.n}</h3><ol class="rs-cards">${[0,1,2,3,4].map(s=>{const r=RS[rsIdx(k,1,s)],art=typeof rsArt==='function'?rsArt(r.id):'';return `<li><span class="rs-card rs-locked${art?' has-rsart':''}"><span class="rs-ci">${rsIco(r.ico,24)}</span><span class="rs-cb"><b>${esc(r.n)}</b><span class="rs-cc num">${r.cost} RC</span></span>${art}</span></li>`;}).join('')}</ol></section>`).join('')}</div>`;}
/* in the menu as Research Lab, and only once the scientists' petition has been granted (the navGroups filter below) */
EXT_PAGES.push('research');NAV_LABELS.research='Research Lab';
NAV_WORDS.research='research lab science laboratory technology technologies discovery credits academy innovation tree';
NAV_ICONS.research=NAV_SVG(RS_ICO.flask);
(()=>{const g=NAV_GROUPS.find(x=>x.k==='nation');if(g&&!g.v.includes('research'))g.v.splice((g.v.indexOf('cities')+1)||g.v.length,0,'research');})();
VIEWS_EXT.research=now=>{try{rsbTouch(now||Date.now());}catch(e){}return rsView(now);};
/* the menu shows Research once the petition is granted */
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments),n=S.nation;if(!n||OBS||rsOf(n))return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='research')})).filter(x=>x.items.length);};}
/* tabs: flipped without a redraw (as Government's), and the address #research/<tab> */
function rsHash(){if(S.view!=='research')return;const h='#research'+(RSU.tab==='overview'?'':'/'+RSU.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function rsShow(t){if(!RS_TABS.some(x=>x[0]===t))return;RSU.tab=t;const w=document.getElementById('rs');
  if(w){w.dataset.tab=t;RENDER_LAST.k=null;for(const b of w.querySelectorAll('.rs-tab')){const on=b.dataset.v===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}}
  rsHash();}
uxHashView=(f=>function(h){if(h==='research')RSU.tab='overview';const m=/^research\/(\w+)$/.exec(h||'');if(m&&RS_TABS.some(t=>t[0]===m[1])){RSU.tab=m[1];return 'research';}return f.apply(this,arguments);})(uxHashView);
go=(f=>function(v){const r=f.apply(this,arguments);if(S.view==='research')rsHash();return r;})(go);
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('rs-tab'))return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=RS_TABS.findIndex(x=>x[0]===t.dataset.v),L=RS_TABS.length,j=e.key==='Home'?0:e.key==='End'?L-1:(i+d+L)%L;rsShow(RS_TABS[j][0]);const b=document.getElementById('rs-tab-'+RS_TABS[j][0]);if(b)b.focus();
});
document.addEventListener('input',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-rsf]');if(el)RSF[el.dataset.rsf]=el.value;});
document.addEventListener('change',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-rsf]');if(el)RSF[el.dataset.rsf]=el.value;});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="rs-"]');if(!el)return;const a=el.dataset.act,v=el.dataset.v;
  if(a==='rs-tab'){rsShow(v);if(RSU.tab==='tree'||RSU.tab==='lab')render();return;}
  if(a==='rs-track'){RSU.tr=clamp(+v|0,0,RS_TRACKS.length-1);RSU.era=-1;RSU.sel=-1;render();return;}
  if(a==='rs-era'){RSU.era=clamp(+v|0,0,5);RSU.sel=-1;render();return;}
  if(a==='rs-sel'){RSU.sel=clamp(+v|0,0,RS_N-1);render();const d=document.querySelector('.rs-detail');if(d&&!(window.matchMedia&&window.matchMedia('(min-width:1500px)').matches)){const r=d.getBoundingClientRect();if(r.top>innerHeight-120||r.bottom<0)d.scrollIntoView({block:'nearest',behavior:'smooth'});}return;}
  if(a==='rs-research'){rsResearch(+v);return;}
  if(a==='rs-md'){rsMandate(el.dataset.k,v!=null&&/^\d+$/.test(v)?+v:v);return;}
  if(a==='rs-give'){rsGive(el.dataset.k,el.dataset.r,v==='max'?Infinity:+v);return;}
  if(a==='rs-found'){rsFound();return;}
  if(a==='rs-dir'){RSU.dir=!RSU.dir;RSF.dl=null;RSF.dn='';render();return;}
  if(a==='rs-dir-save'){rsDirSave();RSU.dir=false;RSF.dl=null;return;}
  if(a==='rs-look'){const k=el.dataset.k,d=+el.dataset.d||1,n=S.nation,L=Object.assign({},RSF.dl||(rsOf(n)||{}).dl||{});L[k]=ptStepTo(n,k,L[k]|0,d);RSF.dl=L;render();return;}
  if(a==='rs-land'){rsLand(+v||0);return;}
  if(a==='rs-ch'){rsChBegin(v);return;}
  if(a==='rs-move'){rsMove();return;}
  if(a==='rs-rf'){RSU.rf=RS_REC_K.hasOwnProperty(v)?v:'all';render();return;}
});
/* the balance ticks on the page between redraws, the laboratory's drawing follows the works, and works and studies whose
   time is up are finished at once (their commit hooks), wherever the player is, rather than at the next action */
function rsDueNow(n,now){const p=rsOf(n);if(!p||OBS||PV)return false;if(p.su&&p.su<=now||p.xu&&p.xu<=now)return true;
  if(p.ch)for(const id of RS_CH_KEYS){const c=p.ch[id];if(c&&!c.d&&c.u&&c.u<=now)return true;}return (p.q||[]).some(e=>e[2]<=now&&e[5]);}
/* the record's note of the laboratory lost (p.lo, for the admin's statistics) out of step with the map: the commit hook
   reads the map as it was before the save it is in, so a save that itself took or lost the hex is followed by another */
function rsLoDue(n){
  const p=rsOf(n);if(!p||OBS||PV||!rsPlaced(n))return false;
  try{const T=territory(),me=T.byId[myId()];if(me===undefined)return false;return T.owner[p.c]===me?!!p.lo:!p.lo;}catch(e){return false;}
}
setInterval(()=>{
  const n=S.nation;if(!n||!rsOf(n))return;const now=Date.now();
  if((rsDueNow(n,now)||rsLoDue(n))&&!tabPassive){commit(clone(n));render();return;}
  if(S.view!=='research')return;
  const el=document.querySelector('[data-live="rs-bal"]');if(el&&rsOn(n)){const v=String(Math.floor(rsBal(n,now)));if(el.textContent!==v)el.textContent=v;
    const nx=document.querySelector('[data-live="rs-next"]'),k=v+'|'+Math.floor(now/60e3);if(nx&&RSV.nx!==k){RSV.nx=k;const h=rsNextHTML(n,now);if(nx.innerHTML!==h)nx.innerHTML=h;}}
  RSV.fig=RSV.fig||{};for(const box of document.querySelectorAll('[data-labfig]')){const k=box.dataset.labfig,a=rsLabArt(rsLabState(n,now),k),w=rsLabProgressHTML(n,now),o=RSV.fig[k];RSV.fig[k]=[a,w];if(!o)continue;
    /* only what changed: the words count down by the minute, and the picture's crane would start again with them */
    const pw=box.querySelector('.lab-pw');if(o[0]!==a||!pw!==!w)box.innerHTML=a+w;else if(o[1]!==w&&pw)pw.outerHTML=w;}
},5000);

/* ── alliance cooperation: research projects, joint studies, the alliance's buildings, technology licences ──
   The server keeps a research project on the alliance's document (rp, functions/alliances.js alRsStart/alRsGive) and
   licences in rsLic/ (functions/treaties.js trLic/trLicAns); the tables are functions/research-rules.js's. Nothing here
   gives a technology: discounts and credits only, within RS_RULES.discMax and intlMax, and leaving an alliance takes
   nothing researched away. */
const RS_AL_PROJ={def:{p:{n:'Joint Defence Research Programme',tr:'w',disc:0.1},g:{n:'Allied Defence Research Centre',tr:'w',disc:0.12},cost:{iron:150,oil:80}},
  trade:{p:{n:'Common Standards Programme',tr:'t',disc:0.1},g:{n:'Regional Standards Institute',tr:'t',disc:0.12},cost:{goods:150,food:80}},
  culture:{p:{n:'Public Health and Learning Programme',tr:'g',disc:0.1},g:{n:'Shared Heritage Archive',tr:'g',disc:0.12},cost:{food:150,goods:80}},
  research:{p:{n:'Grand Research Consortium',tr:'*',disc:0.08},g:{n:'Allied Research Campus',tr:'*',disc:0.1},cost:{goods:150,oil:80,iron:80}}};
const RS_AL_SCALE={p:{per:120,lo:360,hi:1500,cap:300,days:30,xp:60,mul:1,lv:1},g:{per:500,lo:1500,hi:6000,cap:1200,days:90,xp:150,mul:4,lv:4}};
const RS_LIC={disc:0.2,days:30,week:7*DAY,perWeek:3,age:7*DAY};
function rsLicFee(i){const t=rsTierOf(i),k=RS_TRACKS[rsTrackOf(i)].k,a=k==='w'?'iron':k==='g'||k==='x'?'food':'goods';return {[a]:Math.round(6+3*t),goods:Math.round(4+2*t)+(a==='goods'?Math.round(6+3*t):0)};}
const rsAlCost=(ty,k)=>{const C=RS_AL_PROJ[ty]&&RS_AL_PROJ[ty].cost,m=RS_AL_SCALE[k]?RS_AL_SCALE[k].mul:1,o={};for(const [r,v] of Object.entries(C||{}))o[r]=v*m;return o;};
/* the alliance's research project as the members' games read it */
alNorm=(f=>function(id,d){const o=f.apply(this,arguments);try{const r=d&&d.rp;if(r&&typeof r==='object'&&!Array.isArray(r)&&RS_AL_PROJ[r.ty]&&(r.k==='p'||r.k==='g')){const c={};for(const [u,v] of Object.entries(r.c||{}))if(typeof v==='number'&&isFinite(v)&&v>0)c[u]=v;
  o.rp={k:r.k,ty:r.ty,t:num0(r.t),by:typeof r.by==='string'?r.by.slice(0,128):'',need:num0(r.need),got:num0(r.got),c,done:num0(r.done),end:num0(r.end)};}}catch(e){}return o;})(alNorm);
function rsProjOf(D,now){const r=D&&D.rp;if(!r)return null;const P=RS_AL_PROJ[r.ty][r.k];return Object.assign({},r,{n:P.n,tr:P.tr,disc:P.disc});}
/* research pacts in force with this nation */
function tyResearchN(id){if(typeof TY==='undefined'||!TY.docs)return 0;const now=Date.now();let k=0;for(const T of TY.docs.values())if(T.k==='research'&&T.p.includes(id)&&tyLive(T,now)&&!tyVoid(T))k++;return k;}
/* licences: the player's own, as the server keeps them (rsLic where p contains this player) */
const RSL={docs:new Map(),unsub:null,uid:'',busy:''};
function rsLicConnect(){
  if(!S.db||S.mode!=='world'||OBS||!S.uid||!rsOf(S.nation))return;if(RSL.unsub&&RSL.uid===S.uid)return;
  if(RSL.unsub)try{RSL.unsub();}catch(e){}RSL.uid=S.uid;
  try{RSL.unsub=S.db.collection('rsLic').where('p','array-contains',S.uid).as('research.licences').onSnapshot(qs=>{const m=new Map();for(const d of qs.docs){const v=d.data()||{};if(Number.isInteger(v.i)&&v.i>=0&&v.i<RS_N&&typeof v.f==='string'&&typeof v.to==='string')m.set(d.id,{id:d.id,f:v.f,to:v.to,i:v.i,st:String(v.st||''),t:num0(v.t),at:num0(v.at),u:num0(v.u),fee:v.fee&&typeof v.fee==='object'?v.fee:{}});}
    RSL.docs=m;try{rsLicPaid();}catch(e){}if(S.view==='research')quietRender();},()=>{});}catch(e){}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{rsLicConnect();}catch(e){}return r;})(connect);
window.addEventListener('edictum:saved',()=>{try{rsLicConnect();}catch(e){}});
function rsLicFor(id,i,now){if(id!==myId())return null;for(const L of RSL.docs.values())if(L.to===id&&L.i===i&&L.st==='active'&&L.u>now)return {nm:nameOf(L.f)};return null;}
/* the exporter's fee: credited once into its stock when the licence it offered is taken up (nrx.lr) */
function rsLicPaid(){
  const n0=S.nation;if(!n0||!rsOf(n0))return;const me=myId(),done=new Set((n0.nrx&&n0.nrx.lr)||[]);
  const due=[...RSL.docs.values()].filter(L=>L.f===me&&L.st==='active'&&!done.has(L.id));if(!due.length)return;
  const n=clone(n0),now=Date.now(),st=stockNow(n0,now);
  /* a stock above its limit already (a Par Pari award, a returned order) stays as it is: stockLimit */
  for(const L of due){for(const r of RES){const v=num0(L.fee[r]);if(v>0)st[r]=stockLimit(n0,r,num0(st[r])+v,st[r]);}rsLog(n,'lc',L.i,`${RS[L.i].n} licensed to ${nameOf(L.to)}, for ${costText(L.fee)}`,now);}
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.nrx=rsCleanX(n.nrx)||{h:[]};n.nrx.lr=[...done,...due.map(L=>L.id)].slice(-200);
  commit(n);toast(`${due.length===1?'A licence':due.length+' licences'} taken up: ${list(due.map(L=>RS[L.i].n))}. The fees are in your stock.`);
}
NORM_HOOKS.push((n,d)=>{const x=d&&d.nrx;if(n.nrx&&x&&Array.isArray(x.lr))n.nrx.lr=x.lr.filter(s=>typeof s==='string'&&s.length<=140).slice(-200);if(n.nrx&&x&&Number.isInteger(x.dv)&&x.dv>=0)n.nrx.dv=x.dv;if(n.nrx&&x&&typeof x.dvt==='number')n.nrx.dvt=x.dvt;});
async function rsLicOffer(to,i){
  if(!to||!(i>=0))return;await tyAct('trLic',{to,i},()=>{toast(`You have offered ${nameOf(to)} a licence for ${RS[i].n}.`);const n=clone(S.nation);rsLog(n,'lc',i,`${RS[i].n} offered to ${nameOf(to)}`,Date.now());commit(n);});
}
async function rsLicAnswer(lid,yes){
  const L=RSL.docs.get(lid),n0=S.nation;if(!L||!n0)return;
  if(yes){const st=stockNow(n0,Date.now()),miss=lacking(L.fee,st);if(miss.length){toast(`The fee needs ${list(miss)} more.`);return;}}
  await tyAct('trLicAns',{lid,yes:!!yes},r=>{if(!yes){toast('Licence declined.');return;}
    const n=clone(S.nation),now=Date.now(),st=stockNow(S.nation,now);for(const r0 of RES)if(L.fee[r0])st[r0]=Math.max(0,num0(st[r0])-L.fee[r0]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
    const p=n.nrp;p.lc=[...new Set([...(p.lc||[]),L.i])].slice(-60);rsLog(n,'lc',L.i,`Licence for ${RS[L.i].n} from ${nameOf(L.f)}`,now);commit(n);
    toast(`The licence is yours: ${RS[L.i].n} costs 20% less for ${RS_LIC.days} days.`);});
}
/* credits pledged to an alliance's project: spent in the record now, credited by the server once the save is in */
function rsPledge(aid,q){
  const n0=S.nation;if(!n0||!rsOn(n0)||OBS||PV)return;const A=alById(aid);if(!A||!A.srv||!A.members.includes(myId())){toast('You are not a member of that alliance.');return;}
  const R=rsProjOf(A.doc,Date.now());if(!R||R.done){toast('No research project is gathering credits.');return;}
  const S0=RS_AL_SCALE[R.k],mine=num0(R.c[myId()]),room=Math.max(0,Math.min(S0.cap-mine,R.need-R.got));
  const now=rsNow(),n=clone(n0),p=n.nrp;rsAccrue(n,now);const bal=p.re-p.rs;q=Math.floor(Math.min(q,room,bal));
  if(q<1){toast(room<1?'You have given all a member may to this project.':'You have no Research Credits to give.');return;}
  p.rs=Math.round((p.rs+q)*100)/100;p.ap=(p.ap||[]).concat({t:now,a:aid,q}).slice(-20);rsLog(n,'pj',q,`${q} RC pledged to ${R.n} (${A.name})`,now);
  commit(n);RSV.give=aid;try{saveSoon();}catch(e){}toast(`${q} Research Credits pledged to ${R.n}. The alliance counts them once your nation is saved.`);
}
window.addEventListener('edictum:saved',()=>{const aid=RSV.give;if(!aid||S.mode!=='world')return;RSV.give='';alReq({op:'alRsGive',aid}).then(r=>{if(r&&r.done)toast('The alliance’s research project is complete: its discount now applies to every member who gave.');},()=>{RSV.give=aid;});});
const RS_AL_BLD={academy:'Research Credits +5% a level for every member',observatory:'Joint studies run 2 days longer a level, and space and astronomy research is 5% cheaper a level',cipher:'Intelligence research 10% cheaper',
  market:'Trade research 2% cheaper a level',exchange:'Financial research 5% cheaper a level',granary:'Agricultural research 3% cheaper a level',theatre:'Social and educational research 3% cheaper a level',
  embassy:'Scientific exchanges: every technology 2% cheaper',arsenal:'Military engineering research 3% cheaper a level',fleet:'Naval research 5% cheaper a level',beacon:'Defensive research 3% cheaper a level'};
const RS_AL_TY={def:'War and Statecraft research 5% cheaper',trade:'Trade and Exploration research 5% cheaper',culture:'Growth and Culture research 5% cheaper',research:'Every track 5% cheaper, and Research Credits +5%'};
function rsCoopHTML(n,now){
  const p=rsOf(n),me=myId(),I=rsIntl(n,now);let als=[];try{als=alliancesOf(me).filter(A=>A&&A.srv&&A.members.includes(me));}catch(e){}
  const trs=RS_TRACKS.map((T,k)=>{const D=rsDisc(n,rsIdx(k,Math.min(24,rsTopTier(rsDone(rsBitsOf(p)),k)+1),1),now);return `<div><dt>${T.n}</dt><dd class="num">${Math.round(D.v*100)}%</dd></div>`;}).join('');
  const head=`<section class="section rs-box"><h2 class="h2">International cooperation</h2><p class="hint">Cooperation adds at most ${Math.round(RS_RULES.intlMax*100)}% to the Research Credits a nation earns and takes at most ${Math.round(RS_RULES.discMax*100)}% off a price. It never gives a technology: every one is still researched at home, and leaving an alliance takes nothing away. The whole programme can be finished alone.</p>
    <div class="rs-coopfigs"><dl class="rs-rate"><div><dt>Research Credits</dt><dd class="num">+${Math.round(I.v*100)}%</dd></div>${I.parts.map(([l,v])=>`<div class="sub"><dt>${esc(l)}</dt><dd class="num">+${Math.round(v*100)}%</dd></div>`).join('')}</dl><dl class="rs-rate"><div><dt>Discount on the next technology</dt><dd></dd></div>${trs}</dl></div></section>`;
  const al=als.length?als.map(A=>{
    const D=A.doc||{},ty=D.ty,R=rsProjOf(D,now),S0=R?RS_AL_SCALE[R.k]:null,lv=(()=>{try{return alLevel(D.xp);}catch(e){return 1;}})(),off=(()=>{try{return A.srv?alMay(A,me,'study')||alMay(A,me,'works'):D.ld===me;}catch(e){return D.ld===me;}})(),pj=k=>AL_RULES.tyPj[k]&&AL_RULES.tyPj[k]!==ty?0:clamp(num0((D.pj||{})[k]),0,3);
    const blds=Object.keys(RS_AL_BLD).filter(k=>pj(k)>0).map(k=>`<li><b>${esc((AL_PJ[k]||[k])[0])}</b> ${pj(k)>1?'(level '+pj(k)+')':''}: ${esc(RS_AL_BLD[k])}</li>`).join('');
    const sd=ty==='research'?(D.sd&&now<D.sd.end?`<p><b>Joint study: ${esc((AL_STUDY_UI[D.sd.k]||[D.sd.k])[0])}</b>, until ${fmtDate(D.sd.end)}. ${esc(rsStudyWords(D.sd.k))}</p>`:`<p class="hint">No joint study is running. ${off?'Choose one on the Diplomacy page':'Its leader or an officer can begin one'}: each also makes its track’s research cheaper while it runs.</p>`):'';
    let proj='';const P=RS_AL_PROJ[ty];
    if(R&&!R.done){const mine=num0(R.c[me]),room=Math.max(0,Math.min(S0.cap-mine,R.need-R.got));
      proj=`<div class="rs-stage"><p class="lbl">${esc(R.n)}</p><p class="hint">${Math.floor(R.got)} of ${R.need} Research Credits gathered · you gave ${Math.floor(mine)} (at most ${S0.cap}) · ${Math.round(R.disc*100)}% off ${R.tr==='*'?'every track':RS_TRACKS.find(T=>T.k===R.tr).n+' research'} for ${S0.days} days to everyone who gives</p><span class="bar"><i style="width:${(clamp(R.got/Math.max(1,R.need),0,1)*100).toFixed(1)}%"></i></span>
        ${p.i&&room>=1?`<div class="row">${[10,50,100].map(q=>`<button type="button" class="btn ghost sm" data-act="rs-pledge" data-aid="${esc(A.id)}" data-v="${q}">Give ${q} RC</button>`).join('')}<button type="button" class="btn sm" data-act="rs-pledge" data-aid="${esc(A.id)}" data-v="${Math.floor(room)}">Give ${Math.floor(Math.min(room,rsBal(n,now)))} RC</button></div>`:''}</div>`;}
    else if(R&&R.done&&R.end>now)proj=`<p class="rs-done">${rsIco('check',16)} <b>${esc(R.n)}</b> is complete: ${R.c[me]?`you have ${Math.round(R.disc*100)}% off ${R.tr==='*'?'every track':RS_TRACKS.find(T=>T.k===R.tr).n+' research'} until ${fmtDate(R.end)}`:'only the members who gave have its discount'}.</p>`;
    else if(P){const can=k=>lv>=RS_AL_SCALE[k].lv,btn=k=>`<button type="button" class="btn ${k==='p'?'':'ghost '}sm" data-act="rs-al-start" data-aid="${esc(A.id)}" data-v="${k}"${off&&can(k)?'':' disabled'}>Begin ${esc(P[k].n)} · ${esc(costText(rsAlCost(ty,k)))}</button>`;
      proj=`<p class="hint">No research project is under way. ${off?'Begin one from the treasury; the members then give Research Credits towards it.':'Its leader or an officer can begin one from the treasury.'} The alliance’s Grand Challenge needs alliance level ${RS_AL_SCALE.g.lv}.</p><div class="row">${btn('p')}${btn('g')}</div>`;}
    return `<section class="section rs-box"><p class="eyebrow">${esc(AL_TYPES[ty]?AL_TYPES[ty].n:ty)}</p><h2 class="h2">${esc(A.name)}</h2><p>${esc(RS_AL_TY[ty]||'')}.</p>${sd}<h3 class="lbl">Research project</h3>${proj}${blds?`<h3 class="lbl">Its buildings</h3><ul class="rs-bl">${blds}</ul>`:''}</section>`;
  }).join(''):`<section class="section rs-box"><h2 class="h2">No alliance</h2><p class="hint">A defence pact makes War and Statecraft research cheaper, a trade bloc Trade and Exploration, a cultural union Growth and Culture, and a research accord all six, with joint studies and research projects besides. Found or join one on the Diplomacy page.</p><button type="button" class="btn ghost sm" data-act="go" data-v="diplomacy">Diplomacy</button></section>`;
  return head+al+rsLicHTML(n,now);
}
function rsStudyWords(k){const S0=AL_STUDY_RS[k]||{};return RS_TRACKS.filter(T=>S0[T.k]).map(T=>`${T.n} research ${Math.round(S0[T.k]*100)}% cheaper`).concat(S0.intel?[`intelligence research ${Math.round(S0.intel*100)}% cheaper`]:[]).join(', ')+' while it runs.';}
function rsLicHTML(n,now){
  const me=myId(),p=rsOf(n),mine=rsBitsOf(p),L=[...RSL.docs.values()];
  const inc=L.filter(x=>x.to===me&&x.st==='offered').map(x=>`<li><span class="rs-lb"><b>${esc(RS[x.i].n)}</b><span class="hint">from ${esc(nameOf(x.f))} · fee ${esc(costText(x.fee))} · 20% off for ${RS_LIC.days} days</span></span><span class="row"><button type="button" class="btn sm" data-act="rs-lic-ans" data-v="${esc(x.id)}" data-y="1">Accept</button><button type="button" class="btn ghost sm" data-act="rs-lic-ans" data-v="${esc(x.id)}" data-y="0">Decline</button></span></li>`).join('');
  const held=L.filter(x=>x.to===me&&x.st==='active'&&x.u>now&&!rsHas(mine,x.i)).map(x=>`<li><span class="rs-lb"><b>${esc(RS[x.i].n)}</b><span class="hint">licensed by ${esc(nameOf(x.f))} until ${fmtDate(x.u)}</span></span></li>`).join('');
  const out=L.filter(x=>x.f===me).map(x=>`<li><span class="rs-lb"><b>${esc(RS[x.i].n)}</b><span class="hint">to ${esc(nameOf(x.to))} · ${x.st==='active'?'taken up':x.st==='declined'?'declined':'offered'}</span></span></li>`).join('');
  let partners=[];try{const now0=Date.now();partners=[...TY.docs.values()].filter(T=>T.k==='research'&&T.p.includes(me)&&tyLive(T,now0)&&!tyVoid(T)).map(T=>T.p.find(x=>x!==me)).filter(id=>id&&!/^npc-/.test(id));}catch(e){}
  if(!RSU.lto||!partners.includes(RSU.lto))RSU.lto=partners[0]||'';
  let form='';
  if(partners.length){const them=findNation(RSU.lto),tb=rsBitsOf(them&&them.n&&them.n.nrp),opts=[];for(let i=0;i<RS_N;i++)if(rsHas(mine,i)&&!rsHas(tb,i)&&!L.some(x=>x.to===RSU.lto&&x.i===i&&x.st!=='declined'))opts.push(i);
    if(!opts.includes(+RSU.li))RSU.li=opts.length?opts[opts.length-1]:-1;
    form=`<div class="rs-form"><label class="lbl" for="rs-lto">Partner</label><select id="rs-lto" data-rsu="lto">${partners.map(id=>`<option value="${esc(id)}"${id===RSU.lto?' selected':''}>${esc(nameOf(id))}</option>`).join('')}</select>
      <label class="lbl" for="rs-li">Technology</label><select id="rs-li" data-rsu="li">${opts.length?opts.slice().reverse().map(i=>`<option value="${i}"${i===+RSU.li?' selected':''}>${esc(RS[i].n)} (${RS_TRACKS[RS[i].k].n}, Tier ${roman(RS[i].t)})</option>`).join(''):'<option value="-1">Nothing they lack</option>'}</select></div>
      <button type="button" class="btn sm" data-act="rs-lic-offer"${opts.length?'':' disabled'}>Offer the licence${RSU.li>=0?` · fee ${esc(costText(rsLicFee(+RSU.li)))}`:''}</button>`;}
  return `<section class="section rs-box"><h2 class="h2">Technology licences</h2><p class="hint">With a research pact in force (Diplomacy › Treaties), a nation may license a technology it has researched to its partner, for a fee in materials. The licensee pays 20% less for it for ${RS_LIC.days} days, and still needs every prerequisite. A technology is licensed to a nation once; ${RS_LIC.perWeek} offers and ${RS_LIC.perWeek} acceptances a week at most.</p>
    ${inc?`<h3 class="lbl">Offered to you</h3><ul class="rs-list">${inc}</ul>`:''}${held?`<h3 class="lbl">Held</h3><ul class="rs-list">${held}</ul>`:''}
    ${form||'<p class="hint">You have no research pact with a player nation.</p>'}${out?`<h3 class="lbl">Your licences</h3><ul class="rs-list">${out}</ul>`:''}</section>`;
}
document.addEventListener('change',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-rsu]');if(!el)return;RSU[el.dataset.rsu]=el.dataset.rsu==='li'?+el.value:el.value;render();});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="rs-pledge"],[data-act="rs-al-start"],[data-act="rs-lic-offer"],[data-act="rs-lic-ans"]');if(!el)return;const a=el.dataset.act;
  if(a==='rs-pledge')rsPledge(el.dataset.aid,+el.dataset.v||0);
  else if(a==='rs-al-start'){const A=alById(el.dataset.aid);if(A)alAct('alRsStart',{aid:A.id,k:el.dataset.v==='g'?'g':'p'},()=>{toast('The research project has begun. Members can now give Research Credits towards it.');render();});}
  else if(a==='rs-lic-offer')rsLicOffer(RSU.lto,+RSU.li);
  else if(a==='rs-lic-ans')rsLicAnswer(el.dataset.v,el.dataset.y==='1');
});

/* ── Letters from the Laboratory: the scientific director writes as the research goes on ──
   Twelve letters, each a gold-bordered edict (rsl-*), delivered outside the edict clock in order once its moment has
   come (w), one at a time. The text adapts to the type of state (the house, [[rs:fam:…]]), the laws ([[rs:pol:…]]), the
   Science & Technology figure ([[rs:sci>N]]), earlier answers ([[rs:lt:rsl-x=k]]) and the research ({RSINST}, {RSN}).
   Answers are kept in n.nrx.lt; a veto is kept too, and the next letter remembers. Some answers grant Research Credits
   once (rsg: functions/research-rules.js RS_GRANTS). Letters do not count as enacted edicts (mcEdicts). */
const RS_GRANTS={f:12,a:15,b:20,c:30,d:40};
const RS_LETTERS=[
 {id:'rsl-doors',t:'The Doors Open',w:n=>rsOn(n),q:'The laboratory is open, the ribbon is in a frame in the entrance hall, and forty scientists are waiting to be told one thing before they begin: what happens to what they find? Some want every result published at once, for anyone to read. Some want patents, so that {N} is paid for its ideas. A few, quietly, would rather nothing left the building at all. [[rs:fam:crn|The Crown’s wishes, as ever, will be followed to the letter.|]][[rs:fam:peo|The Union of Scientific Workers has already held two meetings about it.|]]',
  o:[{t:'“Publish everything,” says {RSDIR}. “Science that is shared is science that is checked, and science that is checked is science that lasts.”',e:{sci:2,edu:1,p:{openScience:true}},fx:'the laboratory publishes everything it finds, and its first journal sold out in an afternoon'},
     {t:'“Patent the useful things and license them,” says the laboratory’s treasurer, Ottoline Brasher. “The nation pays for the research. It may as well be paid back.”',e:{econ:2,wealth:1},rsg:'a',fx:'the laboratory patents what it finds and licenses it to industry, and its first royalties paid for a new wing of the library'},
     {t:'“Some things should stay in the building,” says the head of security, Colonel Isadora Vane. “Classify what matters, and let the rest be published later.”',e:{mil:1,safety:1,pol:-1,p:{classifiedResearch:true}},fx:'the laboratory’s most important work is classified, and its scientists have learnt to say “I couldn’t possibly comment” at parties'}]},
 {id:'rsl-first',t:'The First Breakthrough',w:n=>{const p=rsOf(n),b=rsBitsOf(p);return RS_TRACKS.some((_,k)=>rsHas(b,rsIdx(k,1,0)));},q:'I am writing to tell {RSHOUSE} that the laboratory has made its first real discovery. It is not a large one, and it will not change the world this week, but it is ours, and it works, and my scientists have not slept for two days. [[rs:lt:rsl-doors=0|The paper went out this morning, and three universities abroad have already written to ask how we did it.|]][[rs:lt:rsl-doors=2|It has been classified, of course, which means I cannot tell you what it is in this letter.|]] They would very much like the nation to notice.',
  o:[{t:'“A day off for everyone,” says {L}. “The nation should celebrate its scientists the way it celebrates its footballers.”',e:{happy:2,sci:1,econ:-1},fx:'the nation took a day off to celebrate its first discovery, and the laboratory’s scientists were cheered in the street for the first and possibly the last time'},
     {t:'“Put the money where the discovery is,” says the Finance Minister, {FIN}. “A bonus for the laboratory, to be spent on the next one.”',e:{sci:1},rsg:'b',fx:'the laboratory was given a bonus for its first discovery, and spent all of it on equipment before anyone could change their mind'},
     {t:'“Name it after the government,” says a senior adviser. “People remember who was in charge when something good happened.”',e:{cons:1,happy:1,pol:-1},fx:'the first discovery has been named after the government, which the scientists have agreed not to mention in their memoirs'}]},
 {id:'rsl-talent',t:'A Promising Scientist',w:n=>rsCount(rsBitsOf(rsOf(n)))>=15,q:'The best young scientist in the laboratory, Dr. Saoirse Achterberg-Nwosu, has been offered a chair at a famous university abroad, with twice the salary, a house and a laboratory of her own. She has not decided. She has told me that she would stay if she believed {N} wanted her to, and I believe her. I would rather not lose her, but I will not keep anyone against their will. [[rs:sci>70|Our laboratory is already one of the best in the region, which helps.|Our laboratory is still young, which does not.]]',
  o:[{t:'“Match the offer,” says {RSDIR}. “Talent is cheaper to keep than to replace.”',e:{sci:2,wealth:-1},fx:'Dr. Achterberg-Nwosu stayed, with a pay rise and a new laboratory, and has already been offered a second chair abroad'},
     {t:'“Let her go with our blessing,” says the Foreign Minister, {FOR}. “A {D} professor abroad is an ambassador for {N} for thirty years.”',e:{culture:1,sci:-1,happy:1},fx:'Dr. Achterberg-Nwosu took the chair abroad and talks about {N} in every lecture, and two of her students have since come to work in our laboratory'},
     {t:'“Nobody trained at the nation’s expense leaves without a permit,” says the Interior Minister. “She can have one in ten years.”',e:{civil:-2,sci:1,pol:-1},fx:'Dr. Achterberg-Nwosu was refused an exit permit, and stayed, and is reported to be very productive and very angry'}]},
 {id:'rsl-trials',t:'The Trials',w:n=>rsKnows(n,'g-advanced-medicine'),q:'Our new medicines are ready for trials on patients, and a newspaper has found out. It has printed the words “human guinea pigs” in letters an inch high. The volunteers knew what they were signing, but not every one of them read it, and one has fallen ill, though not, we think, because of the medicine. [[rs:pol:researchEthics|The Research Ethics Board has asked to see every file, which is its right.|There is no law about any of this, which is the problem.]] {RSHOUSE} must decide how the trials go on.',
  o:[{t:'“Stop, and write the rules first,” says {RSDIR}. “An ethics board, consent in plain words, and no trial without both. We lose six months and keep the public’s trust.”',e:{civil:1,health:-1,p:{researchEthics:true}},fx:'the trials were paused while a Research Ethics Board wrote the rules, and resumed six months later with three times as many volunteers'},
     {t:'“Carry on, with clearer forms and better care,” says the Health Minister, {HEA}. “Every week of delay is a week without the medicine.”',e:{health:2,happy:-1},fx:'the trials went on with clearer forms, and the medicine was approved a year early, though the newspaper has not forgiven anyone'},
     {t:'“Carry on, and stop talking to that newspaper,” says a senior adviser. “The fewer people know, the less there is to explain.”',e:{health:3,corrupt:2,civil:-2},fx:'the trials went on quietly, the medicine works, and the newspaper is now writing a book'}]},
 {id:'rsl-abroad',t:'A Request From Abroad',w:n=>rsCount(rsBitsOf(rsOf(n)))>=40,q:'A foreign government has written to the laboratory, politely and at length, to ask whether {N} would share its research on irrigation and water treatment. Its country has had three dry summers in a row. Its letter does not mention money, but its ambassador mentioned it twice at dinner. [[rs:lt:rsl-doors=2|Most of what they want is classified, which complicates the reply.|]] I await {RSHOUSE}’s instructions.',
  o:[{t:'“Share it,” says {RSDIR}. “Water is not a weapon, and a friend in a drought is a friend for life.”',e:{happy:1,tour:1,culture:1},fx:'the laboratory shared its water research abroad, and the grateful nation named a reservoir after {N}'},
     {t:'“Sell it, at a fair price,” says the Trade Minister. “They can afford it, and so can we.”',e:{wealth:2,econ:1},fx:'the water research was sold abroad at a fair price, and the laboratory’s accountants have been seen smiling'},
     {t:'“Nothing leaves the country,” says the Defence Minister, {DEF}. “Today it is irrigation. Tomorrow it is something else.”',e:{mil:1,safety:1,happy:-1},fx:'the request was refused, and the foreign ambassador now attends the nation’s receptions only for the canapés'}]},
 {id:'rsl-minister',t:'The Minister Disagrees',w:n=>(rsOf(n).l|0)>=1,q:'A study by the Institute has found that one of the government’s favourite policies does not do what the government says it does. The minister responsible has asked me to “look at the figures again”, and then to look at them again after that. I have looked at them four times. They are the same figures. I write to ask, respectfully, who decides what the Institute publishes. [[rs:fam:imp|I am aware that in an empire the answer may seem obvious.|]][[rs:fam:bor|I am aware that the minister is also my neighbour.|]]',
  o:[{t:'“The scientists decide,” says {RSDIR}. “The government may disagree with a finding. It may not change one.”',e:{sci:2,corrupt:-1,pol:1},fx:'the study was published as written, the minister changed the policy, and the Institute’s independence is now written into its charter'},
     {t:'“Publish it, with the minister’s reply beside it,” says the Speaker. “Let the public read both and decide.”',e:{econ:1,civil:1},fx:'the study was published with the minister’s reply beside it, and both have been read far more often than either would have been alone'},
     {t:'“Publish it next year,” says the minister. “When the figures are better.”',e:{corrupt:2,sci:-2},fx:'the study is to be published next year, three of the Institute’s scientists have resigned, and the figures have not got better'}]},
 {id:'rsl-budget',t:'Whose Budget?',w:n=>rsCount(rsBitsOf(rsOf(n)))>=60,q:'The universities have written to {RSHOUSE} to say that the laboratory takes too much of the nation’s research money, and the laboratory has written to say that the universities do not take enough of the nation’s research seriously. Both letters are long and both are, in places, right. The budget committee meets on Friday and would like to know whose side it is on. [[rs:pol:freeUniversity|With free university for every student, the universities have never been fuller.|]]',
  o:[{t:'“The laboratory delivers,” says {RSDIR}. “Fund the people who are already finding things.”',e:{sci:2,edu:-1},fx:'the laboratory kept its budget and the universities kept their complaint, which they have now published as a book'},
     {t:'“The universities train the laboratory’s next scientists,” says the Education Minister. “Starve them and in ten years there is nobody to hire.”',e:{edu:2,sci:-1},fx:'the universities were given more of the research budget, and the laboratory now takes their best graduates by the bus-load'},
     {t:'“Let industry pay for both,” says the Finance Minister, {FIN}. “Sponsors have deep pockets, and they like seeing their names on buildings.”',e:{econ:2,corrupt:1},rsg:'c',fx:'industry now sponsors the laboratory and the universities alike, and a lecture theatre is named after a brand of breakfast cereal'}]},
 {id:'rsl-accident',t:'The Accident at the Works',w:n=>rsKnows(n,'t-mass-production'),q:'There has been an accident at the laboratory’s test plant on the edge of {CAP}. A pressure vessel failed during a trial, the roof of the shed came off, and four people were hurt, none of them badly. The plant was built to the standards of the day; the standards of the day, it turns out, were not good enough. The press is outside. [[rs:pol:researchEthics|The Research Ethics Board has opened an inquiry of its own.|]]',
  o:[{t:'“A full public inquiry, and compensation for everyone hurt,” says {RSDIR}. “Then new standards for every plant in the nation, not just ours.”',e:{safety:2,wealth:-1},fx:'a public inquiry found the cause, the injured were compensated, and every test plant in {N} now meets standards the region has started to copy'},
     {t:'“The operator made a mistake,” says the plant manager. “Discipline him, and get back to work.”',e:{corrupt:1,happy:-1},fx:'the operator was disciplined, the plant reopened, and nobody quite believes it was only his fault'},
     {t:'“Stop every trial for a month and check everything,” says the Works Minister, {WRK}. “Better a month lost than a roof.”',e:{safety:1,sci:-2},fx:'every trial in the nation stopped for a month, three more faulty vessels were found, and the laboratory has bought a great many new roofs'}]},
 {id:'rsl-colleagues',t:'Colleagues Abroad',w:n=>(rsOf(n).l|0)>=2,q:'The region’s scientific societies meet every year, and this year they have asked {N} to host them: four hundred scientists, a week of lectures, a dinner and, I am told, a great deal of arguing about the dinner. It would be an honour, and it would be expensive, and it would put {RSINST} on the map. [[rs:al:research|Our research accord has offered to help.|]]',
  o:[{t:'“Host it, and host it well,” says {RSDIR}. “Science is a conversation, and we should be in the middle of it.”',e:{tour:2,culture:1,econ:-1},fx:'{N} hosted the region’s scientists for a week, and four hundred of them went home talking about the dinner'},
     {t:'“Send our best people to someone else’s,” says the Finance Minister, {FIN}. “We learn as much, and pay a great deal less.”',e:{edu:1},fx:'a delegation from {N} attended the conference abroad and came home with eleven new collaborations and one new recipe'},
     {t:'“Our science is our own business,” says a senior adviser. “Let them come to us when they want to learn.”',e:{cons:1,sci:-1},fx:'{N} stayed away from the conference, which noticed'}]},
 {id:'rsl-academy',t:'A New Academy',w:n=>(rsOf(n).l|0)>=3,q:'The Advanced Research Complex is finished. It has laboratories for every science we practise and three we have not yet invented, a library with no end to it, and a lecture hall where the acoustics are so good that the coughing can be heard from the back. Somebody must open it. [[rs:fam:crn|The Palace has sent a list of suitable persons, all of them related.|]][[rs:fam:rep|The Senate has formed a committee to decide, which will report in the spring.|]]',
  o:[{t:'“The head of state opens it,” says the Chief of Protocol. “It is a national occasion, and the nation should see its leader there.”',e:{cons:1,happy:1},fx:'{L} opened the Advanced Research Complex, cut the ribbon at the second attempt, and was photographed looking through a microscope'},
     {t:'“Let the winner of the schools’ science fair open it,” says {RSDIR}. “She is eleven, and she built a working telescope.”',e:{edu:2,happy:1},fx:'an eleven-year-old opened the Advanced Research Complex and asked the director a question nobody could answer'},
     {t:'“Ask the oldest scientist in the nation,” says the Culture Minister, {CUL}. “He has waited ninety years for a building like this.”',e:{culture:2},fx:'the oldest scientist in the nation opened the Complex, made a speech that lasted forty minutes, and received a standing ovation that lasted longer'}]},
 {id:'rsl-lifetime',t:'A Life in Science',w:n=>rsCount(rsBitsOf(rsOf(n)))>=120,q:'Professor Emeritus Wendell Okonkwo-Lindqvist retires this month after fifty-two years at the bench. He discovered more than any of us and claims credit for less, and the laboratory would like {RSHOUSE} to honour him in some way that he cannot refuse. [[rs:lt:rsl-first=2|He is still annoyed that his first discovery was named after the government.|]] I enclose a list of his achievements. It is eleven pages long.',
  o:[{t:'“The nation’s highest honour,” says {L}. “And a pension he cannot spend in a lifetime.”',e:{culture:1,sci:1},fx:'Professor Okonkwo-Lindqvist received the nation’s highest honour, and gave his pension to the laboratory’s scholarship fund the next morning'},
     {t:'“A statue in front of the laboratory,” says the Culture Minister, {CUL}. “Bronze, life-size, holding a test tube.”',e:{tour:1,culture:1},fx:'a bronze statue of Professor Okonkwo-Lindqvist now stands outside the laboratory, holding a test tube, which he says is the wrong way up'},
     {t:'“Name a prize after him,” says {RSDIR}. “Given every year to the best young scientist in the nation.”',e:{sci:1,edu:1},fx:'the Okonkwo-Lindqvist Prize is now given every year to the nation’s best young scientist, and he insists on reading every entry'}]},
 {id:'rsl-grand',t:'The Grand Academy',w:n=>(rsOf(n).l|0)>=4,q:'The Grand Academy stands complete: the work of a generation, the largest institution of learning {N} has ever built, and, I am told by visitors, the most beautiful. It needs a purpose as large as its building. I would ask {RSHOUSE} to decide who it is for.',
  o:[{t:'“For every citizen,” says {RSDIR}. “Open lectures every evening, free, and a library card for every child born in {N}.”',e:{edu:3,happy:1},fx:'the Grand Academy opened its doors to every citizen, and its evening lectures are now the most popular entertainment in {CAP}'},
     {t:'“For the very best,” says the Academy’s first president. “Fellowships for the nation’s finest minds, and nothing to distract them.”',e:{sci:3,equal:-1},fx:'the Grand Academy chose forty fellows from the nation’s finest minds, and three of them have since been seen in daylight'},
     {t:'“For the whole region,” says the Foreign Minister, {FOR}. “Scholars from every nation, studying together under our roof.”',e:{culture:2,tour:1},fx:'the Grand Academy invited scholars from every nation of the region, and its common room now argues in eleven languages'}]}];
for(const L of RS_LETTERS){const is={id:L.id,c:'tech',fo:1,rsx:1,rsl:1,t:L.t,q:L.q,o:L.o.map(o=>Object.assign({},o))};ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* the letter's words: the director, the laboratory, the house, and [[cond|yes|no]] */
function rsLtCond(n,c){
  const lt=(n.nrx&&n.nrx.lt)||{};let m;
  if((m=/^fam:(\w+)$/.exec(c)))return fdFam(n)===m[1];
  if((m=/^pol:(\w+)$/.exec(c)))return !!pol(n)[m[1]];
  if((m=/^sci>(\d+)$/.exec(c)))return num0((n.s||{}).sci)>+m[1];
  if((m=/^lt:(rsl-[a-z-]+)=(\d)$/.exec(c)))return lt[m[1]]===+m[2];
  if((m=/^al:(\w+)$/.exec(c)))try{return !!seatsOf(myId())[m[1]];}catch(e){return false;}
  return false;
}
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&n&&(t.indexOf('{RS')>=0||t.indexOf('[[rs:')>=0)&&rsOf(n)){const p=rsOf(n);
    t=t.replace(/\[\[rs:([^|\]]+)\|([^|\]]*)\|([^\]]*)\]\]/g,(m,c,a,b)=>rsLtCond(n,c)?a:b)
      .replace(/\{RSDIR\}/g,p.dn||'the director').replace(/\{RSINST\}/g,rsInstName(n,p.l|0)).replace(/\{RSLAB\}/g,p.nm||'the laboratory')
      .replace(/\{RSHOUSE\}/g,(()=>{try{return 'the '+chamberOf(n).house.replace(/^the /i,'');}catch(e){return 'the government';}})());}
  return f.call(this,t,n,x);})(fill);
/* the next letter due: the first not yet answered or vetoed whose moment has come, none while another is on the desk */
function rsLetterDue(n){
  if(!rsOn(n))return null;const lt=(n.nrx&&n.nrx.lt)||{},seen=seenIds(n);if((n.inbox||[]).some(x=>/^rsl-/.test(x.id)))return null;
  /* The edict seen ledger also survives when a private research record or the last 80 answers are missing. */
  for(const L of RS_LETTERS){if(L.id in lt||seen.has(L.id))continue;try{if(L.w(n))return L;}catch(e){}return null;}
  return null;
}
syncInbox=(f=>function(n,now){
  let m=f.apply(this,arguments);
  try{if(!islMine(m)||!Array.isArray(m.inbox))return m;
    /* Clear a previously answered letter already stuck on the desk, without touching unaddressed letters. */
    const seen=seenIds(m),lt=(m.nrx&&m.nrx.lt)||{},known=new Set(RS_LETTERS.map(L=>L.id));
    const inbox=m.inbox.filter(x=>!x||!known.has(x.id)||!(seen.has(x.id)||Object.prototype.hasOwnProperty.call(lt,x.id)));
    if(inbox.length!==m.inbox.length){if(m===n)m=clone(m);m.inbox=inbox;}
    if(deskN(m.inbox)>=EDICT_KEEP)return m;const L=rsLetterDue(m);if(!L)return m;
    const out=m===n?clone(m):m;out.inbox.push({id:L.id,at:now});return out;}catch(e){console.warn('research letters',e);return m;}
})(syncInbox);
/* answered or vetoed: kept, with its grant once */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!rsOf(n))return [];const out=[];
  for(const a of (n.answered||[]).filter(a=>a&&/^rsl-/.test(a.id))){n.nrx=rsCleanX(n.nrx)||{h:[]};const lt=n.nrx.lt||(n.nrx.lt={});if(a.id in lt&&!(lt[a.id]<0&&a.o>=0))continue;lt[a.id]=a.o;rsLog(n,'l',a.id,(ISSUE_BY_ID[a.id]||{t:''}).t,a.t||now);}
  return out;
});
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[];
  try{const g=opt&&opt.rsg,p=rsOf(n);if(g&&RS_GRANTS[g]&&p&&p.i&&!String(p.gr||'').includes(g)){rsAccrue(n,now);p.gr=String(p.gr||'')+g;p.re=Math.round((p.re+RS_GRANTS[g])*100)/100;rsLog(n,'g',g,RS_GRANTS[g],now);notes.push(['Research Credits',`${RS_GRANTS[g]} Research Credits for the laboratory.`]);}}catch(e){}
  return notes;})(geoAfter);
gmbOdds=(f=>function(o,n,x){const h=f.apply(this,arguments);try{if(o&&o.rsg&&RS_GRANTS[o.rsg])return h+`<p class="opt-isl"><b>${RS_GRANTS[o.rsg]} Research Credits</b> for the laboratory.</p>`;}catch(e){}return h;})(gmbOdds);

/* ── edicts that research brings: new dilemmas, and laws that need a technology first ── */
const RS_DILEMMAS=[
 {id:'rse-gm',rq:'g-crop-genetics',c:'nature',t:'Seeds of Contention',q:'The laboratory has bred a wheat that shrugs off drought and blight and doubles the harvest on poor soil. The farmers’ union wants it planted at once. The beekeepers, the organic growers and a man who has chained himself to the laboratory gate want it burnt. The seed bank is waiting for a decision before the spring sowing.',o:[
  {t:'“Plant it everywhere,” says the Agriculture Minister. “Twice the harvest on half the land is not a risk. It is a miracle.”',e:{econ:2,health:1,env:-2},fx:'the new wheat was planted across {N} and the harvest was the largest in living memory, though the beekeepers are still writing letters'},
  {t:'“Label it, test it, and let farmers choose,” says {RSDIR}. “Good science has nothing to hide.”',e:{civil:1,econ:1},fx:'the new wheat is labelled, tested every season and planted by about half the farmers, who argue about it with the other half at market'},
  {t:'“Keep it in the laboratory,” says the Environment Minister. “We do not know what it does to everything else in the field.”',e:{env:2,econ:-1},fx:'the new wheat stays in the laboratory’s glasshouses, and the man at the gate has finally gone home'}]},
 {id:'rse-ai',rq:'t-artificial-intelligence',c:'tech',t:'The Machine That Decides',q:'A program built by the laboratory can read every application for a building permit, a pension or a licence and decide it in a second, more consistently than any clerk. The civil service union calls it a threat. The Treasury calls it a saving. The program, asked for its view, recommended itself.',o:[
  {t:'“Let it decide the routine cases,” says the Finance Minister, {FIN}. “Every permit in a day, and no bribe can move it.”',e:{econ:2,corrupt:-2,civil:-1},fx:'routine permits are now decided by the laboratory’s program in a second, and the queues outside the town halls have vanished'},
  {t:'“It may advise. A person decides,” says {RSDIR}. “Every decision about a citizen should have a name on it.”',e:{sci:1,civil:1},fx:'the program advises and a clerk decides, which is slower than the program and faster than before'},
  {t:'“No machine decides for a citizen of {N},” says a senior judge. “Not today, and not tomorrow.”',e:{cons:1,sci:-1},fx:'the program was switched off, and is now used to schedule the laboratory’s tea breaks'}]},
 {id:'rse-orbit',rq:'w-satellite-surveillance',c:'tech',t:'Eyes in Orbit',q:'The new reconnaissance satellites can read a newspaper headline from orbit. They were built to watch the region’s armies. The Interior Ministry would like them to watch the nation’s own streets as well, for crime and for “unrest”. The Privacy League has bought a full page in every newspaper to say what it thinks.',o:[
  {t:'“Crime has nowhere to hide from orbit,” says the Interior Minister. “Use them at home as well as abroad.”',e:{safety:2,civil:-3,p:{surveillance:true}},fx:'the satellites now watch the streets of {N} as well as the borders, and crime has fallen almost as fast as the number of people who smile in public'},
  {t:'“Abroad only, by law,” says {RSDIR}. “What we built to watch armies must never watch citizens.”',e:{civil:2,p:{dataPrivacy:true}},fx:'a new law keeps the satellites pointed outwards, and the Privacy League has bought a full page to say thank you'},
  {t:'“Abroad only, and say nothing,” says the Defence Minister, {DEF}. “The less anyone knows about what they can see, the better.”',e:{mil:1,safety:1},fx:'the satellites watch the region in silence, and nobody in {N} is quite sure what they can see'}]},
 {id:'rse-cash',rq:'t-electronic-payments',c:'econ',t:'The Last Banknote',q:'Nine payments in ten are now made by card or telephone. The central bank proposes to stop printing banknotes altogether: cheaper, cleaner, and impossible to forge. The pensioners’ association, the street traders and every grandparent who keeps an envelope under the mattress are against it.',o:[
  {t:'“Go fully digital,” says the governor of the central bank. “The forgers are the only people who will miss the paper.”',e:{econ:2,crime:-1,civil:-1,p:{cashless:true}},fx:'the last banknote was printed and framed, and the forgers of {N} have had to find honest work'},
  {t:'“Keep cash for those who want it,” says {RSDIR}. “Progress should not leave the grandparents behind.”',e:{happy:1,equal:1},fx:'cash stays, though nobody under thirty has seen a coin in years'},
  {t:'“Print new notes that nobody can copy,” says the Treasury. “Paper with our best science in it.”',e:{econ:1,sci:1},fx:'the new banknotes carry holograms, microprint and a thread that glows, and are much admired, and very rarely used'}]},
 {id:'rse-genome',rq:'g-genetic-sequencing',c:'welfare',t:'The Book of Life',q:'The laboratory can now read a person’s genome for less than the price of a dinner. The Health Ministry proposes a national genome library: every citizen sequenced at birth, every disease caught before it starts. The civil liberties lobby has asked who else would read it, and has not yet received a reply.',o:[
  {t:'“Sequence everyone,” says the Health Minister, {HEA}. “It is the greatest advance in medicine since the vaccine.”',e:{health:2,civil:-2},fx:'every child born in {N} is now sequenced at birth, and three rare diseases have been all but wiped out'},
  {t:'“Only those who ask, and only for their doctors,” says {RSDIR}. “A genome is the most private thing a person has.”',e:{health:1,civil:1},fx:'any citizen may have their genome read for their own doctor, and two in three have asked'},
  {t:'“No national library at all,” says a constitutional lawyer. “Some books should not be written.”',e:{civil:2,health:-1},fx:'there is no national genome library, and the laboratory’s sequencers work on crops instead'}]},
 {id:'rse-robots',rq:'t-industrial-robotics',c:'econ',t:'The Last Shift',q:'The largest factory in {N} has replaced its whole night shift with robots, which do not get tired, do not strike and do not need the canteen. Six hundred workers have been told their jobs are gone. The unions are outside the Parliament; the factory’s owners are outside the Treasury; the robots are at work.',o:[
  {t:'“A basic income for everyone,” says the Welfare Minister. “If the machines do the work, the people should share what they make.”',e:{equal:2,happy:1,econ:-1,p:{ubi:true}},fx:'every citizen now receives a basic income paid from the factories’ profits, and the six hundred have started a very good brass band'},
  {t:'“Retrain them all, at the state’s expense,” says {RSDIR}. “Someone has to build and mend the robots.”',e:{edu:2,econ:-1},fx:'the six hundred were retrained, and most of them now maintain the robots that replaced them, at better pay'},
  {t:'“The market will find them work,” says the Trade Minister. “It always has.”',e:{econ:2,equal:-2},fx:'the factory’s output doubled, and so did the queue at the employment office'}]},
 {id:'rse-atom',rq:'t-advanced-materials',c:'tech',t:'Splitting the Atom',q:'The laboratory says it can now build a nuclear power station safely: one plant would light {CAP} for forty years without burning a log or a drop of oil. The Environment League is divided, which has never happened before. The town chosen for the site has held a meeting that lasted until four in the morning.',o:[
  {t:'“Build it,” says the Works Minister, {WRK}. “Clean, cheap power for a generation. The future arrives once, and we should be there.”',e:{econ:2,env:1,safety:-1},fx:'{N}’s first nuclear power station is running, and the town that hosts it has the best-funded school in the nation'},
  {t:'“Build a research reactor first,” says {RSDIR}. “Small, safe, and a place to learn before we build large.”',e:{sci:2},fx:'a small research reactor now hums beneath the laboratory, and the scientists are learning a great deal very carefully'},
  {t:'“Not here, not ever,” says the mayor of the chosen town. “Wind and sun will do.”',e:{env:1,econ:-1,happy:1},fx:'there will be no nuclear power in {N}, and the town celebrated with a bonfire, which the Environment League frowned upon'}]},
 {id:'rse-sky',rq:'g-advanced-astronomy',c:'tech',t:'Look Up',q:'The laboratory’s new telescope has found something the astronomers will only call “very interesting”. They would like a proper space agency to follow it up: rockets, a launch site, a mission control. The Treasury would like to know whether “very interesting” is a scientific term.',o:[
  {t:'“Found the space agency,” says {RSDIR}. “Every great nation looks up sooner or later.”',e:{sci:2,weird:1,econ:-1,p:{space:true}},fx:'{N} has a space agency, a launch site under construction and an astronomer who now refuses to say anything except “wait and see”'},
  {t:'“More telescopes, no rockets,” says the Finance Minister, {FIN}. “We can look without going.”',e:{sci:1,edu:1},fx:'the laboratory built three more telescopes, and its open nights are booked a year ahead'},
  {t:'“The ground has enough problems,” says a senior adviser. “Let the sky wait.”',e:{cons:1},fx:'the sky is waiting, and the astronomers have taken up gardening'}]}];
for(const D of RS_DILEMMAS){const is={id:D.id,c:D.c,t:D.t,q:D.q,o:D.o.map(o=>Object.assign({},o)),w:1.5};is.req=n=>rsKnows(n,D.rq);ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;ISSUES_RANDOM.push(is);}
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&RS_DILEMMAS.some(D=>D.id===is.id)?'<span class="edict-story rsd-tag">From the laboratory</span>':'');})(edictTopicBadge);

/* ── laws research makes, and the Assembly's scientific conventions ──
   The conventions (ASM_CATS: healthcoop, sciex, standards, natcon, resfund, nuclear, armsctl) may be proposed by a
   nation that has researched their technology (rsAsmOk; the region votes as on anything else). Passed strong, each makes
   its law in the members (asmApply), which does what the law says here. */
const RS_ASM_REQ={healthcoop:'g-public-health',sciex:'g-research-universities',standards:'t-international-commerce',natcon:'g-sustainable-development',resfund:'g-national-innovation',nuclear:'t-advanced-materials',armsctl:'w-international-security'};
function rsAsmOk(n,k){const id=RS_ASM_REQ[k];return !id||rsKnows(n,id);}
/* openScience and sciExchange: research a little cheaper; classifiedResearch: War research cheaper, and foreign
   covert operations less successful; researchEthics: Growth research a little cheaper and growth +1%; healthCoop:
   growth +1%; tradeStandards: trade flow +3%; armsControl: wars cost 5% fewer materials; nuclearSafety: Grand Challenges
   built 10% faster */
rsDisc=(f=>function(n,i,now){const D=f.apply(this,arguments),P=pol(n),k=RS_TRACKS[RS[i].k].k,add=[];
  if(P.openScience)add.push(['the Open Science law',0.03]);if(P.sciExchange)add.push(['the Assembly’s scientific exchange',0.03]);
  if(P.classifiedResearch&&k==='w')add.push(['the Classified Research law',0.05]);if(P.researchEthics&&k==='g')add.push(['the Research Ethics Board',0.03]);
  if(!add.length)return D;const parts=D.parts.concat(add);return {v:Math.round(Math.min(RS_RULES.discMax,parts.reduce((s,x)=>s+x[1],0))*1000)/1000,parts};})(rsDisc);
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._rsl){v._rsl=true;try{v.T.list.forEach((x,i)=>{const e=v.eff[i],P=(x.n&&x.n.policies)||{};if(!e||x.npc)return;const g=(P.healthCoop?0.01:0)+(P.researchEthics?0.01:0);if(g)e.growth=clamp(e.growth*(1+g),0.5,e.gt||1.6);});}catch(e){}}return v;})(economy);
cvOdds=(f=>function(me,x,k,rv,o){const r=f.apply(this,arguments);try{if(x&&x.n&&pol(x.n).classifiedResearch&&r&&Array.isArray(r.ps)){r.ps.push(['their Classified Research law',-3]);const K=CV_KINDS[k]||CV_KINDS.s;let p=K.base;for(const a of r.ps)p+=a[1];r.p=clamp(p,10,90);}}catch(e){}return r;})(cvOdds);
jvFlow=(f=>function(a,b,T){const m=f.apply(this,arguments);try{const A=a===myId()?S.nation:(findNation(a)||{}).n,B=b===myId()?S.nation:(findNation(b)||{}).n;if(pol(A).tradeStandards&&pol(B).tradeStandards)return m*1.03;}catch(e){}return m;})(jvFlow);
wrUpkeep=(f=>function(T,CSt,dem,L){const r=f.apply(this,arguments);try{if(!r||!r.war)return r;T.list.forEach((x,i)=>{if(x.npc||!pol(x.n).armsControl)return;for(const k of RES){const v=r.war[k][i];if(v>0){dem[k][i]-=v*0.05;r.war[k][i]=v*0.95;}}});}catch(e){}return r;})(wrUpkeep);
rsWorksMs=(f=>function(n,h){const ms=f.apply(this,arguments);return pol(n).nuclearSafety?Math.round(ms*0.9):ms;})(rsWorksMs);

/* ── where the laboratory stands: three kinds of site, chosen on the map within the nation's borders ──
   As the founding edict does for the capital, the petition shows three pins on a map, one for each kind of site
   (RS_SITES), and its three answers choose between them; on the Research Lab page, before the builders start, the
   player may move the site to any suitable hex of its own land (rsSiteWhy). The hex is the record's nrp.c (with the
   region nrp.rg and the time it was placed, nrp.ft). The laboratory has its own icon on every player's map.
   At war: an enemy that takes the hex holds the laboratory; nothing researched is lost (it is the nation's, kept in its
   record), but while it is held no research is done there: no credits, no discoveries, no studies finished, no works.
   An occupier may destroy it (n.rsd, its own record, with salvage), and the laboratory must then be rebuilt from its
   foundations, there or on another site; its institution and its research stay. A nation that moves region rebuilds
   it in the new one. */
const RS_SITES=[
  {k:'city',n:'The university quarter',s:'beside one of your cities',gain:'+2 Research Credits a day, and Growth, Culture and Statecraft research 5% cheaper',ico:'school',rc:2,disc:{g:0.05,c:0.05,s:0.05}},
  {k:'coast',n:'The coast',s:'by the sea, with a pier for the survey ships',gain:'Trade and Exploration research 10% cheaper',ico:'anchor',disc:{t:0.1,x:0.1}},
  {k:'hills',n:'The hills',s:'on high ground, with clear skies and a view of every road',gain:'War research 10% cheaper, and the laboratory’s hex 30% harder to take',ico:'telescope',disc:{w:0.1},def:0.3}];
const RS_SITE_DEF=0.3,RS_RAZE_SALVAGE={iron:30,goods:30};
const rsSiteOf=n=>{const p=rsOf(n);return p&&[0,1,2].includes(p.o)?RS_SITES[p.o]:RS_SITES[0];};
const rsPlaced=n=>{const p=rsOf(n);return !!p&&Number.isInteger(p.c)&&p.c>=0&&p.c<MAP.N;};
/* why hex c cannot take a laboratory of kind k for the nation at index i of territory T ('' when it can) */
function rsSiteWhy(T,i,c,k){
  if(!(c>=0&&c<MAP.N))return 'Choose a hex on the map.';
  if(i===undefined||T.owner[c]!==i)return 'The laboratory must stand within your own borders.';
  if(MAP.T[c]<2||(typeof LAKE!=='undefined'&&(LAKE||lakeMap())[c]))return 'That is water.';
  try{if(cityState(T).byCell.has(c)||T.list.some(x=>x.cap===c))return 'A city stands there already.';}catch(e){}
  if(k===0){let near=false;try{for(const ct of cityState(T).all)if(ct.fid===T.list[i].id&&ct.active&&hexDist(ct.c,c)<=2){near=true;break;}}catch(e){}if(!near)return 'The university quarter must be within two hexes of one of your cities.';}
  if(k===1&&!isCoastal(c))return 'A coastal site must touch the sea.';
  if(k===2&&MAP.T[c]<3)return 'A site in the hills must be on hills or mountains.';
  return '';
}
/* the three standard sites, one of each kind, nearest the capital (-1 where a kind has none) */
let rsSiteMemo={T:null,i:-1,k:'',v:null};
function rsLabSites(n,T){
  T=T||territory();const i=T.byId[myId()],key=String(RECL&&RECL.sig)+':'+(i===undefined?'':T.count[i]);
  if(rsSiteMemo.T===T&&rsSiteMemo.i===i&&rsSiteMemo.k===key)return rsSiteMemo.v;
  const out=[-1,-1,-1];if(i===undefined){rsSiteMemo={T,i,k:key,v:out};return out;}
  const cap=T.list[i].cap,own=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===i)own.push(c);
  own.sort((a,b)=>hexDist(a,cap)-hexDist(b,cap)||a-b);
  for(let k=0;k<3;k++){for(const c of own){if(out.includes(c))continue;if(!rsSiteWhy(T,i,c,k)){out[k]=c;break;}}}
  rsSiteMemo={T,i,k:key,v:out};return out;
}
/* the laboratory's state on the map: none, held (its own nation's), lost (another holds the hex), ruined */
function rsLabWhere(x,T){
  const n=x&&x.n,p=rsOf(n);if(!p)return {s:'none'};
  if(!rsPlaced(n))return p.rz?{s:'ruined'}:{s:'none'};
  const o=T.owner[p.c],me=T.byId[x.id];
  return o===me?{s:'held',c:p.c}:{s:'lost',c:p.c,by:o>=0?T.list[o]:null};
}
/* the player's laboratory is at work: placed, open and in its own hands */
function rsLabHeld(n){
  const p=rsOf(n);if(!p||!rsPlaced(n))return false;
  /* the player's own record, or a copy of it in a commit (islMine), is this player's; another's is found by its record */
  try{const T=territory(),id=n===S.nation||islMine(n)?myId():alIdOf(n),i=T.byId[id];if(i===undefined)return false;return T.owner[p.c]===i;}catch(e){return true;}
}
const rsActive=n=>{const p=rsOf(n);return !!(p&&p.i>0&&p.st>=5&&rsLabHeld(n));};
function rsLabPlace(n){const p=rsOf(n);if(!rsPlaced(n))return '';try{return landName(p.c);}catch(e){return '';}}
/* why no research is done now (lost, ruined, not placed, being rebuilt), or '' */
function rsIdleShort(n){
  const p=rsOf(n);if(!p||!p.i)return '';if(!rsPlaced(n))return p.rz?'stopped: the laboratory lies in ruins':'stopped: the laboratory must be rebuilt';
  if(!rsLabHeld(n))return 'stopped: the laboratory is in enemy hands';return p.st<5?'stopped while the laboratory is rebuilt':'';
}
function rsIdleWhy(n){
  const p=rsOf(n);if(!p)return '';
  if(p.rz&&!rsPlaced(n))return `${cap1(rsInstName(n,0))} lies in ruins. Your research is safe in the archives; choose a site and rebuild it to research again.`;
  if(!rsPlaced(n))return p.i?'The laboratory must be rebuilt in this region before research goes on.':'';
  if(p.i&&!rsLabHeld(n)){let by='';try{const T=territory(),o=T.owner[p.c];by=o>=0?T.list[o].n.name:'';}catch(e){}return `The laboratory is in ${by?by+'’s':'enemy'} hands. Nothing researched is lost, but no research is done until the hex is yours again.`;}
  if(p.i&&p.st<5)return 'The laboratory is being rebuilt. Research goes on once it reopens.';
  return '';
}
/* research needs the laboratory at work; so do credits, studies and works */
rsWhy=(f=>function(n,i,now){const p=rsOf(n);if(p&&p.i&&!rsActive(n))return [rsIdleWhy(n)||'The laboratory is not at work.'];return f.apply(this,arguments);})(rsWhy);
rsRateParts=(f=>function(n,now){
  const R=f.apply(this,arguments),p=rsOf(n);if(!p||!p.i)return R;
  if(!rsActive(n))return Object.assign({},R,{v:0,idle:rsIdleWhy(n)});
  if(p.o===0){const add=RS_SITES[0].rc,parts=R.parts.concat([['The university quarter',add]]),base=R.base+add;return Object.assign({},R,{parts,base,v:rsRateV(base,R.intl.v+R.dom.v)});}
  return R;})(rsRateParts);
rsFinish=(f=>function(n,now){return rsActive(n)?f.apply(this,arguments):[];})(rsFinish);
rsDisc=(f=>function(n,i,now){const D=f.apply(this,arguments),p=rsOf(n);if(!p||!rsPlaced(n))return D;const S0=RS_SITES[p.o],k=RS_TRACKS[RS[i].k].k,v=S0&&S0.disc&&S0.disc[k];if(!v)return D;
  const parts=D.parts.concat([[`the laboratory’s site (${S0.n.toLowerCase()})`,v]]);return {v:Math.round(Math.min(RS_RULES.discMax,parts.reduce((s,x)=>s+x[1],0))*1000)/1000,parts};})(rsDisc);
/* a laboratory in the hills is harder to take */
cityDefMult=(f=>function(T,bi,cell){const m=f.apply(this,arguments);try{const x=T.list[bi],p=x&&!x.npc&&rsOf(x.n);if(p&&p.o===2&&p.c===cell)return m*(1+RS_SITE_DEF);}catch(e){}return m;})(cityDefMult);
cityDefNotes=(f=>function(T,bi,cell){const out=f.apply(this,arguments);try{const x=T.list[bi],p=x&&!x.npc&&rsOf(x.n);if(p&&p.c===cell){out.push(`${cap1(rsInstName(x.n,p.l|0))} stands here${p.o===2?': in the hills, 30% harder to take':''}. Whoever holds this hex holds the laboratory.`);}}catch(e){}return out;})(cityDefNotes);

/* ── choosing the site: the founding form's map, and the petition's ── */
function rsSiteKey(n,cells){return RS_SITES.map((S0,k)=>`<span><b>${roman(k+1)}</b> ${esc(S0.n)}${cells[k]>=0?' · '+esc(landName(cells[k])):' · <i>none within your borders</i>'} · ${esc(S0.gain)}</span>`).join('');}
function rsFrameFound(cells){
  let on=cells.filter(c=>c>=0);try{const T=territory(),i=T.byId[myId()];if(i!==undefined)for(let c=0;c<MAP.N;c++)if(T.owner[c]===i)on.push(c);}catch(e){}if(!on.length)return;const xs=on.map(c=>MAP.cx[c]),ys=on.map(c=>MAP.cy[c]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  if(!S.mapViews)S.mapViews={};S.mapViews.found={z:clamp(0.85*Math.min(MAP.W/(x1-x0+8*HEX_W),MAP.H/(y1-y0+8*HEX_R)),2,18),cx:(x0+x1)/2,cy:(y0+y1)/2};
}
const rsSiteCtx=()=>S.openIssue===RS_ID?'edict':S.view==='research'&&S.nation&&rsOf(S.nation)&&!rsPlaced(S.nation)?'form':'';
issueView=(f=>function(v){
  const h=f.apply(this,arguments),n=S.nation;if(S.openIssue!==RS_ID||!n||rsOf(n))return h;
  const cells=rsLabSites(n);if(RSU.framed!==RS_ID){rsFrameFound(cells);RSU.framed=RS_ID;}
  return h.replace(/(<p class="issue-q">[\s\S]*?<\/p>)/,`$1<div class="fd-map rs-sitemap">${mapBox('found','')}<p class="hint fd-key">${rsSiteKey(n,cells)}</p><p class="hint">Each answer builds on its pin. Before the builders start, you can move the laboratory to any suitable place within your borders on the Research Lab page.</p></div>`);
})(issueView);
answer=(f=>function(id,o){
  const n0=S.nation;if(id!==RS_ID||!n0||rsOf(n0))return f.apply(this,arguments);
  const c=rsLabSites(n0)[o];if(!(c>=0)){toast(`There is no site for ${RS_SITES[o].n.toLowerCase()} within your borders. Choose another answer.`);return;}
  RSF.c=c;RSF.k=o;return f.apply(this,arguments);
})(answer);
MAP_LAYERS.push({stage:'top',kinds:['found'],draw:M=>{
  const ctx=rsSiteCtx(),n=S.nation;if(!ctx||!n)return;const g=M.g;g.textAlign='center';g.textBaseline='alphabetic';
  if(ctx==='edict'){rsLabSites(n).forEach((c,k)=>{if(c<0)return;const [x,y]=M.scr(c);if(M.off(x,y))return;drawPin(g,x,y,M.col);g.font='700 14px '+MAP_FONT;mfxLabel(g,roman(k+1),x,y-24,M.col,3);});return;}
  /* every hex this kind of site may take, lightly marked */
  try{const T=territory(),i=T.byId[myId()],k=RSF.k|0,key=T.count[i]+':'+k;if(RSU.okKey!==key){RSU.okKey=key;RSU.ok=[];for(let h=0;h<MAP.N;h++)if(T.owner[h]===i&&!rsSiteWhy(T,i,h,k))RSU.ok.push(h);}
    const r=Math.max(3,Math.min(6,M.s*HEX_W*0.15));g.save();g.fillStyle=M.col.sheet;g.strokeStyle=M.col.ink;g.lineWidth=1.2;g.globalAlpha=0.9;for(const h of RSU.ok){if(h===RSF.c)continue;const [hx,hy]=M.scr(h);if(M.off(hx,hy))continue;g.beginPath();g.arc(hx,hy,r,0,Math.PI*2);g.fill();g.stroke();}g.restore();}catch(e){}
  const c=RSF.c;if(!(c>=0))return;const [x,y]=M.scr(c);if(M.off(x,y))return;drawPin(g,x,y,M.col);
}});
MAP_CLICK.unshift(ctx=>{
  const w=rsSiteCtx();if(ctx.kind!=='found'||!w||!S.nation)return false;
  if(w==='edict'){const k=rsLabSites(S.nation).findIndex(c=>c>=0&&ctx.cell>=0&&hexDist(c,ctx.cell)<=1);
    if(k>=0){const b=document.querySelector(`[data-act="answer"][data-id="${RS_ID}"][data-o="${k}"]`);if(b){b.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});b.focus({preventScroll:true});}}
    return true;}
  const T=territory(),i=T.byId[myId()],why=rsSiteWhy(T,i,ctx.cell,RSF.k|0);
  if(why){RSF.why=why;toast(why);}else{RSF.c=ctx.cell;RSF.why='';const el=document.getElementById('rs-site-at');if(el)el.textContent=landName(ctx.cell);}
  return true;
});
mapFsBar=(f=>function(kind){const w=rsSiteCtx();return kind==='found'&&w?`<div class="map-fs-bar"><p class="map-fs-t">${w==='edict'?'Three sites for the laboratory':'Where the laboratory will stand'}</p><button type="button" class="btn small" data-act="map-fs-close">Done</button></div>`:f.apply(this,arguments);})(mapFsBar);
/* the founding form's site: the kind (three buttons) and the hex (the map), suggested first, then the player's */
function rsSiteFormHTML(n){
  const T=territory(),i=T.byId[myId()],p=rsOf(n),cells=rsLabSites(n,T);
  if(!(RSF.k>=0&&RSF.k<=2))RSF.k=[0,1,2].includes(p.o)?p.o:0;
  if(!(RSF.c>=0)||rsSiteWhy(T,i,RSF.c,RSF.k))RSF.c=cells[RSF.k];
  if(RSU.framed!=='form'){rsFrameFound(RSF.c>=0?[RSF.c]:cells);RSU.framed='form';}
  const kinds=RS_SITES.map((S0,k)=>`<button type="button" class="rs-kind${RSF.k===k?' on':''}" data-act="rs-kind" data-v="${k}" aria-pressed="${RSF.k===k}"${cells[k]>=0?'':' disabled'}>${rsIco(S0.ico,22)}<span><b>${esc(S0.n)}</b><span class="hint">${esc(cap1(S0.s))}</span><span class="rs-gain">${esc(S0.gain)}</span></span></button>`).join('');
  return `<div class="rs-kinds" role="group" aria-label="The kind of site">${kinds}</div>
    <div class="fd-map rs-sitemap">${mapBox('found','')}</div>
    <p class="rs-siteat">${RSF.c>=0?`The laboratory will stand at <b id="rs-site-at">${esc(landName(RSF.c))}</b>. The dots on the map mark every hex of your land this kind of site may take: select one to move it there.`:'No suitable hex for this kind of site lies within your borders. Choose another kind, or claim more land.'}</p>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="rs-kind"]');if(!el)return;RSF.k=clamp(+el.dataset.v|0,0,2);RSF.c=-1;RSU.framed='';RSU.okKey='';render();});

/* ── the laboratory on the map: its own icon, the tip, the panel, and destroying an enemy's ── */
const RS_FLASK=typeof Path2D==='function'?new Path2D('M9.5 3.5h5M10.5 3.5V9L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L13.5 9V3.5M7.5 15h9'):null;
MAP_LAYERS.push({stage:'top',kinds:['main','visit','found'],draw:M=>{
  if(!RS_FLASK)return;const g=M.g,T=M.T||territory(),z=M.s*HEX_W;if(z<7)return;
  for(const x of T.list){
    if(x.npc)continue;const W=rsLabWhere(x,T);if(W.s==='none'||W.s==='ruined')continue;const c=W.c,[sx,sy]=M.scr(c);if(M.off(sx,sy))continue;
    const p=rsOf(x.n),open=p.i>0&&p.st>=5,r=Math.max(7,Math.min(13,z*0.42)),col=x.col||M.col.ink;
    g.save();g.translate(sx,sy);
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=M.col.sheet;g.fill();g.lineWidth=open?2:1.4;g.strokeStyle=W.s==='lost'?M.col.down:col;if(!open)g.setLineDash([3,2]);g.stroke();g.setLineDash([]);
    g.save();const k=r*1.25/24;g.scale(k,k);g.translate(-12,-12);g.lineWidth=1.7/k;g.lineCap='round';g.lineJoin='round';g.strokeStyle=W.s==='lost'?M.col.down:M.col.ink;g.stroke(RS_FLASK);g.restore();
    if((p.l|0)>0&&z>=12){g.font='700 '+Math.round(r*0.8)+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle=M.col.ink;g.fillText(roman((p.l|0)+1),r*1.15,-r*0.95);}
    if(W.s==='lost'){g.strokeStyle=M.col.down;g.lineWidth=2;g.beginPath();g.moveTo(-r*0.75,-r*0.75);g.lineTo(r*0.75,r*0.75);g.stroke();}
    g.restore();
  }
}});
MAP_TIP.push(ctx=>{
  if(ctx.cell==null||ctx.cell<0)return null;try{const T=territory();for(const x of T.list){if(x.npc)continue;const p=rsOf(x.n);if(!p||p.c!==ctx.cell||!rsPlaced(x.n))continue;
    const W=rsLabWhere(x,T),open=p.i>0&&p.st>=5;return `${cap1(open?rsInstName(x.n,p.l|0):(p.nm?p.nm:'a research laboratory'))} of ${x.n.name}${open?'':' (being built)'}${W.s==='lost'&&W.by?' · held by '+W.by.n.name:''}`;}}catch(e){}return null;
});
MAP_PANEL.push(ctx=>{
  if(ctx.cell==null||ctx.cell<0||!S.nation)return '';let T;try{T=territory();}catch(e){return '';}
  for(const x of T.list){if(x.npc)continue;const p=rsOf(x.n);if(!p||p.c!==ctx.cell||!rsPlaced(x.n))continue;
    const W=rsLabWhere(x,T),mine=x.id===myId(),open=p.i>0&&p.st>=5,nm=cap1(open?rsInstName(x.n,p.l|0):(p.nm||'the laboratory'));
    const iHold=T.owner[ctx.cell]===T.byId[myId()]&&!mine,done=(S.nation.rsd||[]).some(e=>e.d===x.id&&e.c===ctx.cell&&e.t>(p.ft||0));
    return `<div class="rs-pn"><p class="eyebrow">National research</p><p><b>${esc(nm)}</b> of ${esc(x.n.name)}${open?`, level ${roman((p.l|0)+1)}`:', being built'}${p.o!=null?' · '+esc(RS_SITES[p.o].n.toLowerCase()):''}.${W.s==='lost'?` Held by ${esc(W.by?W.by.n.name:'another nation')}: no research is done there.`:''}</p>
      <div class="row">${mine?'<button type="button" class="btn ghost small" data-act="go" data-v="research">Research Lab</button>':''}${iHold&&!done?`<button type="button" class="btn danger small" data-act="rs-raze" data-id="${esc(x.id)}">Destroy the laboratory</button>`:''}</div>
      ${iHold&&!done?`<p class="hint">Your troops hold it. Destroying it sets ${esc(x.n.name)}’s research back until it is rebuilt (nothing they researched is lost), salvages ${esc(costText(rsRazeSalvage(p)))} and costs goodwill with them.</p>`:''}</div>`;}
  return '';
});
const rsRazeSalvage=p=>{const l=(p&&p.l|0)||0,o={};for(const [r,v] of Object.entries(RS_RAZE_SALVAGE))o[r]=v+10*l;return o;};
function rsRaze(id){
  const n0=S.nation;if(!n0||OBS||PV)return;const T=territory(),x=T.list.find(e=>e.id===id),p=x&&rsOf(x.n);if(!p||!rsPlaced(x.n))return;
  if(T.owner[p.c]!==T.byId[myId()]){toast('Your troops do not hold that hex.');return;}
  if((n0.rsd||[]).some(e=>e.d===id&&e.c===p.c&&e.t>(p.ft||0))){toast('It has been destroyed already.');return;}
  const n=clone(n0),now=Date.now(),st=stockNow(n0,now),sal=rsRazeSalvage(p);
  for(const [r,v] of Object.entries(sal))st[r]=stockLimit(n0,r,num0(st[r])+v,st[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.rsd=(Array.isArray(n.rsd)?n.rsd:[]).concat({d:id,c:p.c,t:now}).slice(-10);
  n.gw={...(n.gw||{}),[id]:clamp(((n.gw||{})[id]||0)-10,-GW_MAX,GW_MAX)};
  n.log=n.log||[];n.log.unshift({t:now,k:'rsraze',a:id,b:x.n.name,fx:landName(p.c),c:p.c});n.log=n.log.slice(0,60);
  commit(n);toast(`${x.n.name}’s laboratory is destroyed. Your engineers salvaged ${costText(sal)}.`);render();
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="rs-raze"]');if(!el||!S.nation)return;rsRaze(el.dataset.id);});
NORM_HOOKS.push((n,d)=>{const a=d&&d.rsd;if(!Array.isArray(a))return;const o=a.filter(e=>e&&typeof e.d==='string'&&e.d.length<=128&&Number.isInteger(e.c)&&e.c>=0&&e.c<MAP.N&&typeof e.t==='number'&&isFinite(e.t)).slice(-10).map(e=>({d:e.d,c:e.c,t:e.t}));if(o.length)n.rsd=o;});
logLine=(f=>function(l,n,id){if(l&&l.k==='rsraze')return `Troops destroyed ${l.b}’s research laboratory at ${l.fx}.`;if(l&&l.k==='rsruin')return `The research laboratory at ${l.fx} was destroyed by ${l.b}. The archives were saved.`;return f.apply(this,arguments);})(logLine);
/* the player's own laboratory: destroyed by the nation that holds it, or left behind by a move to another region */
COMMIT_HOOKS.push((n,old,now)=>{
  const p=rsOf(n);if(!p||!rsPlaced(n))return [];now=now||Date.now();const out=[];
  if(p.rg&&p.rg!==REG.id){rsRuin(n,now,'',`The laboratory stayed behind in the old region. Choose a site in ${REG.the} and rebuild it: your research and its institution come with you.`);out.push('Your laboratory stayed behind in the old region. Your research is safe: choose a site and rebuild it.');return out;}
  try{const T=territory(),me=T.byId[myId()];if(me===undefined)return out;
    /* held or lost, as this game sees the map: the time it was first seen lost is kept (p.lo) for the admin's statistics */
    if(T.owner[p.c]===me){delete p.lo;return out;}
    if(!p.lo)p.lo=now;
    for(const x of T.list){if(x.npc||x.id===myId())continue;const e=(x.n.rsd||[]).find(e=>e.d===myId()&&e.c===p.c&&e.t>(p.ft||0));if(!e)continue;
      rsRuin(n,e.t,x.n.name);out.push({m:`${x.n.name} has destroyed your research laboratory at ${landName(e.c)}. The archives were saved: nothing researched is lost. Rebuild it to research again.`,go:{v:'research',l:'Research Lab'}});break;}}catch(e){}
  return out;
});
function rsRuin(n,t,by,why){
  const p=n.nrp,at=p.c;p.rz=t;delete p.c;delete p.rg;delete p.lo;p.st=Math.min(p.st|0,1);delete p.su;delete p.sh;delete p.sg;delete p.xu;delete p.xh;delete p.xg;p.xs=0;
  rsLog(n,'rz',by||'',why||'',t);n.log=n.log||[];if(by){n.log.unshift({t,k:'rsruin',a:'',b:by,fx:at>=0?landName(at):'',c:at});n.log=n.log.slice(0,60);}
}

/* ── honours: the Research achievements, titles, an astrolabe for the arms, a blueprint for the card, a museum set ── */
Object.assign(UNLOCKS,{'t-scholar':{k:'title',n:'the Scholar',src:'ach'},'t-innovator':{k:'title',n:'the Innovator',src:'ach'},'t-commerce':{k:'title',n:'Master of Commerce',src:'ach'},
  't-civilisation':{k:'title',n:'Architect of Civilisation',src:'ach'},'t-strategist':{k:'title',n:'Supreme Strategist',src:'ach'},'t-gexplorer':{k:'title',n:'Grand Explorer',src:'ach'},'t-keeper':{k:'title',n:'Keeper of the Arts',src:'ach'},'t-chancellor':{k:'title',n:'Grand Chancellor',src:'ach'},'t-enlightened':{k:'title',n:'the Enlightened Nation',src:'ach'},
  't-eternity':{k:'title',n:'Architect of Eternity',src:'ach'},'c-astrolabe':{k:'charge',n:'Astrolabe',src:'ach'},'p-blueprint':{k:'pattern',n:'Laboratory blueprint',src:'ach'}});
CZ_CHB.astrolabe='an astrolabe';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='astrolabe')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M50,20A30,30 0 1 1 49.99,20Z',0],['M46,8h8v8h-8Z',0]],c,d,flat)+L('M50,26A24,24 0 1 1 49.99,26Z',1.1)+L('M50,26V74M26,50H74M33,33L67,67',1.1)+L('M38,40A16,10 0 0 0 62,60',1.3);
})(czCharge);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-blueprint')return f.apply(this,arguments);
  let o='';for(let x=40;x<1000;x+=40)o+=`<path d="M${x},0V320" stroke-opacity=".18"/>`;for(let y=20;y<320;y+=40)o+=`<path d="M0,${y}H1000" stroke-opacity=".18"/>`;
  o+='<rect x="600" y="120" width="300" height="150"/><path d="M590,120 750,50 910,120Z"/><path d="M640,120V270M690,120V270M810,120V270M860,120V270"/><circle cx="750" cy="88" r="18"/><path d="M600,290H900M600,284V296M900,284V296" stroke-opacity=".6"/>';
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2">${o}</g></svg>`;
})(czPatSVG);
ACH_CATS.splice(ACH_CATS.length-1,0,['rs','Research']);ACH_CAT.rs='Research';
{const P=x=>rsOf(x.n),B=x=>rsBitsOf(P(x)),C=x=>rsCount(B(x)),D=x=>rsDone(B(x)),L=x=>((P(x)||{}).l|0),A=(id,t,nm,d,g,f,u)=>achDef('rs',id,t,nm,d,g,f,Object.assign(u?{u}:{},t==='o'?{sec:OBS_HINT}:{}));
  A('rs-lab','b','Doors Open','Inaugurate your National Research Laboratory.',1,x=>P(x)&&P(x).i>0?1:0);
  for(const [g,t,nm,u] of [[1,'b','First Discovery'],[5,'b','A Handful of Discoveries'],[10,'s','The Scholar','t-scholar'],[25,'s','A Quarter Hundred'],[50,'g','The Innovator','t-innovator'],[100,'g','A Century of Discoveries'],[150,'p','One Hundred and Fifty Discoveries'],[200,'p','Two Hundred Discoveries'],[250,'p','Two Hundred and Fifty Discoveries'],[300,'x','Three Hundred Discoveries'],[360,'o','Full Circle'],[RS_N,'o','Every Discovery']])
    A('rs-'+g,t,nm,g===1?'Research your first technology.':`Research ${g} technologies.`,g,C,u);
  for(let t=1;t<=RS_TIERS;t++)A('rs-tier-'+t,t<=8?'b':t<=14?'s':t<=20?'g':t<=23?'p':'x',`Tier ${roman(t)} Mastered`,`Complete Tier ${roman(t)} in three tracks.`,3,x=>{const d=D(x);return Math.min(3,RS_TRACKS.filter((_,k)=>d[k][t]>=RS_PER).length);});
  RS_ERAS.forEach(([nm,a,z],e)=>A('rs-era-'+e,['s','g','g','p','x','x'][e],['Foundations Laid','The Industrial Nation','The Modern Nation','A Nation of Excellence','A Leader Among Nations','The Golden Age'][e],`Complete the ${nm} era (Tiers ${roman(a)} to ${roman(z)}) in three tracks.`,3,x=>{const d=D(x);return Math.min(3,RS_TRACKS.filter((_,k)=>rsTopTier(d,k)>=z).length);}));
  RS_TRACKS.forEach((T,k)=>A('rs-track-'+T.k,'x',['Master of Commerce','Architect of Civilisation','Supreme Strategist','Grand Explorer','Keeper of the Arts','Grand Chancellor'][k],`Research all ${RS_TN} technologies of ${T.n}.`,RS_TN,x=>D(x)[k].reduce((s,v)=>s+v,0),['t-commerce','t-civilisation','t-strategist','t-gexplorer','t-keeper','t-chancellor'][k]));
  A('rs-enlightened','p','The Enlightened Nation','Complete Tier XII in three tracks.',3,x=>{const d=D(x);return Math.min(3,RS_TRACKS.filter((_,k)=>rsTopTier(d,k)>=12).length);},'t-enlightened');
  for(let l=1;l<=8;l++)A('rs-inst-'+l,['b','s','s','g','g','p','p','x'][l-1],['The Institute','The Academy','The Complex','The Grand Academy','An International Institute','The Directorate','The Society of Sciences','The Eternal Academy'][l-1],`Raise your laboratory to its ${['second','third','fourth','fifth','sixth','seventh','eighth','ninth'][l-1]} institution.`,1,x=>L(x)>=l?1:0,l===1?'c-astrolabe':l===2?'p-blueprint':undefined);
  for(const [id,t] of [['accel','g'],['medctr','g'],['infra','g'],['unicity','p'],['finctr','p'],['heritage','p'],['circum','p'],['expo','p'],['nations','p']])A('rs-ch-'+id,t,RS_CH[id].n.replace(/^The /,''),`Complete ${RS_CH[id].n}.`,1,x=>rsChDone(x.n,id)?1:0);
  A('rs-eternity','o','Architect of Eternity','Research 360 technologies and complete The Legacy of a Nation.',1,x=>C(x)>=RS_N1&&rsChDone(x.n,'legacy')?1:0,'t-eternity');
  A('rs-lic-out','b','Technology Transfer','License a technology to a research partner, and see it taken up.',1,x=>(x.n.nrx&&Array.isArray(x.n.nrx.lr)&&x.n.nrx.lr.length)?1:0);
  A('rs-lic-in','b','Standing on Shoulders','Accept a technology licence from a research partner.',1,x=>P(x)&&(P(x).lc||[]).length?1:0);
  A('rs-study','b','Joint Study','Belong to a research accord while one of its joint studies runs.',1,x=>{try{if(x.id!==myId())return 0;return alliancesOf(myId()).some(A0=>A0&&A0.srv&&A0.doc&&A0.doc.ty==='research'&&A0.doc.sd&&Date.now()<A0.doc.sd.end)?1:0;}catch(e){return 0;}});
  A('rs-pledge','b','Shared Discovery','Give Research Credits to your alliance’s research project.',1,x=>P(x)&&(P(x).ap||[]).length?1:0);
  A('rs-consortium','s','The Consortium','Give to an alliance research project that is completed.',1,x=>{try{if(x.id!==myId())return 0;return alliancesOf(myId()).some(A0=>{const R=A0&&A0.doc&&A0.doc.rp;return R&&R.done&&R.c&&R.c[myId()]>0;})?1:0;}catch(e){return 0;}});
  A('rs-letters','s','Correspondent of Science','Answer every one of the twelve Letters from the Laboratory.',RS_LETTERS.length,x=>{const lt=(x.n.nrx&&x.n.nrx.lt)||{};return RS_LETTERS.filter(L0=>lt[L0.id]>=0).length;});
}
/* the museum: instruments, manuscripts, an early computer, medical discoveries, engineering models, inventions */
{const K=(n,id)=>rsKnows(n,id),s={id:'rs-instruments',n:'Instruments of Discovery',d:'Gathered by the laboratory’s archivist, catalogued twice, and polished once a week whether they need it or not.',u:[],fx:{sci:2},items:[
  ['rs-astrolabe','The Brass Astrolabe','orrery','#B08D3C','c','The oldest instrument in the laboratory, older than the nation, and still accurate to within a degree.','Research your first technology.',colF(n=>rsCount(rsBitsOf(rsOf(n)))>=1)],
  ['rs-notebook','The Director’s First Notebook','book','#4F6A5D','c','The first page reads “Day one. No roof. Optimistic.”','Inaugurate the National Research Laboratory.',colF(n=>rsOn(n))],
  ['rs-steam','A Model Steam Engine','model','#6E6A62','u','Built by an apprentice to explain the real one to a minister, and kept because it works better.','Research Steam Power.',colF(n=>K(n,'t-steam-power'))],
  ['rs-stethoscope','The First Stethoscope','stethoscope','#2F4E66','u','A wooden tube, a brass bell, and a doctor’s note that reads “much better than putting one’s ear to the patient”.','Research Advanced Medicine.',colF(n=>K(n,'g-advanced-medicine'))],
  ['rs-vial','The Vial of the First Vaccine','bottle','#7FA4B0','u','Empty now. Its contents went into the arm of a very brave seven-year-old.','Research Vaccination.',colF(n=>K(n,'g-vaccination'))],
  ['rs-valve','The Valve Computer','radio','#5B5F66','r','A cabinet of glowing valves that once filled a room and added up the census in a week.','Research Digital Economy.',colF(n=>K(n,'t-digital-economy'))],
  ['rs-manuscript','The Annotated Manuscript','quill','#8A5A3C','r','A hundred discoveries in one hand, with corrections in four others.','Research 100 technologies.',colF(n=>rsCount(rsBitsOf(rsOf(n)))>=100)],
  ['rs-seal','The Grand Academy’s Seal','seal','#9A6A08','l','Pressed once, on the Academy’s charter, then locked away.','Open the Grand Academy.',colF(n=>((rsOf(n)||{}).l|0)>=4)],
  ['rs-register','The Legacy Register','scroll','#D4A52A','l','Every discovery, every work and every name, written out in full and bound in gold.','Complete The Legacy of a Nation.',colF(n=>rsChDone(n,'legacy'))]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}
/* national history, the newspaper and the bell */
logLine=(f=>function(l,n,id){
  if(l&&l.k==='rsi')return `${cap1(l.a||'The National Research Laboratory')} was inaugurated, and the National Research Programme began.`;
  if(l&&l.k==='rsx')return `${cap1(l.b||'A new institution')} opened its doors.`;
  if(l&&l.k==='rsc')return `${l.b||'A Grand Challenge'} was completed.`;
  return f.apply(this,arguments);})(logLine);
DSP_LOG.rsi={sec:'culture',w:6,kick:'Science',go:'visit',h:['{N} opens a national laboratory','A laboratory for {N}','Science gets a home in {N}'],b:'{N} has inaugurated {B}, with a brass band, a speech that ran long and a first experiment that worked. The scientists were given the afternoon off and spent it in the laboratory.'};
DSP_LOG.rsx={sec:'culture',w:5,kick:'Science',go:'visit',h:['{B} opens in {N}','{N} expands its research','A new institution for {N}'],b:'{B} has opened its doors in {N}, and its scientists have already complained about the coffee.'};
DSP_LOG.rsc={sec:'front',w:7,kick:'Science',go:'visit',h:['{N} completes {B}','{B} is finished','A great work in {N}'],b:'{N} has completed {B}, one of the great works of the region, after years of building and a great deal of scaffolding.'};
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='rsi'||l.k==='rsx'||l.k==='rsc').slice(0,6).map(l=>({t:l.t,k:l.k,kl:'National Research',txt:logLine(l,n,myId()),go:'research'})));
HELP_EXT.push({k:'research',t:'Research',body:n=>`<p>After ${RS_AT} enacted edicts, your scientists petition the government for a National Research Laboratory (a gold-bordered edict; vetoed, it comes back ${RS_AGAIN} edicts later). Grant it, choose its city, name it and its director, and build it in five stages. At the inauguration you receive ${RS_RULES.grants.f} Research Credits.</p>
  <p><b>Research Credits</b> come every day, even while you are away: 10, plus a fifth of your Science &amp; Technology, plus ${RS_RULES.landRc} for every ${RS_RULES.landPer} hexes of land you hold (up to ${fmt0(HEX_MAX)} hexes), plus your institution’s bonus and your research buildings, of which the laboratory’s running costs take ${Math.round((1-RS_RULES.rk)*100)}%. At Science 50, before your land and buildings, eight expansions raise it from ${fmtAmt(20*RS_RULES.rk)} to ${fmtAmt(250*RS_RULES.rk)} a day. International cooperation adds up to ${Math.round(RS_RULES.intlMax*100)}%, and discounts take up to ${Math.round(RS_RULES.discMax*100)}% off a price.</p>
  <p><b>The research tree</b> has six tracks, Trade, Growth, War, Exploration, Culture and Statecraft, each of 24 tiers in six eras, five technologies a tier. Each tier needs the one before. Later tiers need progress in one or two other tracks as well, whichever you like, and your laboratory grows with your best three, so no nation needs all six; some technologies need buildings, cities, materials or a Grand Challenge. From Tier V a technology is studied for some hours once paid for, one study per track. Every technology does something, and the Research page says what.</p>`});
/* the browser tests' window into the research (EDICTUM_PROBE.rs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.rs={RS,RS_BY,RS_DATA,RS_RULES,RS_TRACKS,RS_ERAS,RS_LAB,RS_INST,RS_CH,RS_LETTERS,RS_DILEMMAS,RS_X,RS_C,RS_RC,RS_READY,RS_RMAX,RS_FX_CAP,RS_BLD,RS_AL_PROJ,RS_ID,RS_AT,RS_AGAIN,RSU,RSV,RSF,
  rsBits,rsEnc,rsBitsOf,rsKeep,rsBest,rsHas,rsPut,rsDone,rsTopTier,rsCount,rsGates,rsPre,rsLevelMax,rsTechRc,rsFxBits,rsFxN:n=>rsFxN(n),rsOf,rsOn,rsRate:(n,t)=>rsRate(n,t),rsRateParts:(n,t)=>rsRateParts(n,t),rsBal,rsAccrue,rsWhy,rsDisc:(n,i,t)=>rsDisc(n,i,t),rsPrice,rsMat,rsResearch,rsGive,rsFound,rsChBegin,rsMandate,rsBuildState,rsInstName,rsDue,rsLetterDue,rsFinish,rsWorks,rsCleanP,rsCleanX,rsLog,rsShow,rsCfOf,rsAsmOk,rsLicFee,rsKnows,RS_SITES,rsLabSites:n=>rsLabSites(n),rsSiteWhy,rsActive,rsRaze,rsLabWhere,rsIdleWhy,rsMove,rsPlaced,territory:()=>territory(),rsRuinTest:(n,t,by)=>rsRuin(n,t,by),admst:()=>ADMST,stResearch,stRsLine,mapTipAt:c=>MAP_TIP.map(h=>{try{return h({kind:'main',cell:c,cv:null,x:0,y:0});}catch(e){return '';}}).filter(x=>typeof x==='string').join(' | '),centerOn:c=>centerMain(c,8),
  readyMs:n=>readyMs(n),maxReady:n=>maxReady(n),bHours:(n,k)=>bHours(n,k),bCost:(n,k)=>bCost(n,k),mdRate:n=>mdRate(n),econOf:n=>econOf(n)};}catch(e){}

/* ── the badge: what has finished since the player last looked, on the menu, the tab and the bell ──
   Each study that ends (from Tier V on: a technology bought outright is the player's own doing, told by its toast) and
   each finished stage of the laboratory, of an institution or of a Grand Challenge counts once on Research Lab in the
   menu (nvxCompute), until the tab it belongs to has been open: the discoveries on Overview, where Recent discoveries
   marks them New, the works on Laboratory, where the next stage is given its materials. The tab carries the same
   number while the page is open on another. A laboratory with no site (granted and not yet founded, or destroyed)
   counts as one thing waiting until it has one. When each tab was last open is kept with the menu's own times, on this
   device (NVX.seen.p['rs.overview'], ['rs.lab']; a tab not yet kept goes by the page's last visit, and a nation first
   seen here starts from now). The bell tells of each one too, under National Research, and its link opens the tab
   (Settings › Notifications: Research). */
const RSB_TAB={d:'overview',b:'lab',x:'lab',cs:'lab'},RSB_TAB_K=['overview','lab'],RSB={on:'',from:{},saved:0};
/* a record entry the badge and the bell tell of: a study ended, or a stage finished */
function rsbTold(e){const k=e&&e[1];if(!RSB_TAB[k])return false;if(k==='d'){const r=RS[e[2]];return !!(r&&r.h>0);}return true;}
/* the tab on screen is seen up to now; the time it was last left is kept for its New marks */
function rsbSince(s,t){return Math.max(s.t0,s.p['rs.'+t]||0);}
function rsbTouch(now){
  if(!S.nation||S.nation.npc||OBS)return;
  const k=S.view==='research'&&rsOf(S.nation)&&RSB_TAB_K.includes(RSU.tab)?RSU.tab:'',s=nvxSeen();
  /* first asked before the menu marks this visit (nvxVisit), so the page's last visit is the one before */
  for(const t of RSB_TAB_K)if(typeof s.p['rs.'+t]!=='number')s.p['rs.'+t]=Math.max(s.t0,s.p.research||0);
  if(k!==RSB.on){if(RSB.on)s.p['rs.'+RSB.on]=now;if(k)RSB.from[k]=rsbSince(s,k);RSB.on=k;if(k)s.p['rs.'+k]=now;RSB.saved=now;nvxSave();NVX.ver++;return;}
  if(k){s.p['rs.'+k]=now;if(now-RSB.saved>15000){RSB.saved=now;nvxSave();}}
}
/* {overview: [entries], lab: [entries]} told of since each tab was last open (none for the tab on screen) */
function rsbNew(n,now){
  const o={overview:[],lab:[]};if(!rsOf(n))return o;
  const s=nvxSeen(),cur=RSB.on,h=(n.nrx&&n.nrx.h)||[];
  for(let j=0;j<h.length&&j<300;j++){const e=h[j],t=RSB_TAB[e[1]];if(!t||t===cur||!(e[0]<=now)||e[0]<=rsbSince(s,t)||!rsbTold(e))continue;o[t].push(e);}
  return o;
}
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{
  const p=rsOf(n);if(!p)return out;const o=out.research||(out.research={k:0,w:[],at:[],e:0,d:0}),add=(k,w,sel)=>{if(k>0){o.k+=k;o.w.push(w);o.at.push({sel,k,w,all:false});}};
  if(!rsPlaced(n))add(1,p.i||p.rz?'the laboratory to rebuild':'a site to choose for the laboratory','#rs-tab-lab');
  const x=rsbNew(n,now),d=x.overview.length,w=x.lab.length;
  add(d,d===1?'a new discovery':d+' new discoveries','#rs-tab-overview');
  add(w,w===1?'a stage of works finished':w+' stages of works finished','#rs-tab-lab');
}catch(e){}return out;})(nvxCompute);
/* the tick asks every second, so the open tab is seen while it is open */
nvxGet=(f=>function(n){try{if(n&&n===S.nation)rsbTouch(Date.now());}catch(e){}return f.apply(this,arguments);})(nvxGet);
/* a tab flipped without a redraw: its mark goes, and the menu's number with it */
rsShow=(f=>function(t){const had=!!document.querySelector('#rs-tab-'+t+' > .nvx-tb');const r=f.apply(this,arguments);try{rsbTouch(Date.now());if(had)render();}catch(e){}return r;})(rsShow);
/* the bell: in the toasts' words, the stage that opens something (the inauguration, an institution, a Grand Challenge
   complete) left to the history's own notices (rsi, rsx, rsc) */
function rsbBell(n,e){
  const [t,k,a,b]=e;if(!rsbTold(e))return null;
  if(k==='d'){const r=RS[a];return ['rsd',`Discovery: ${r.n}. ${rsFxLine(r)}`];}
  if(k==='b')return a>=0&&a<4&&RS_LAB[a+1]?['rsw',`${RS_LAB[a][0]} is finished. Next: ${RS_LAB[a+1][0].toLowerCase()}.`]:null;
  if(k==='x'){const N=RS_INST[a]?RS_INST[a][2]:0;return N&&b<N?['rsw',`A stage of ${rsInstName(n,a)} is finished (${b} of ${N}).`]:null;}
  if(k==='cs'){const C=RS_CH[a];return C&&b<C.st?['rsw',`${C.n}: stage ${b} of ${C.st} is finished.`]:null;}
  return null;
}
NOTIF_SOURCES.push(n=>{const out=[],h=(n&&n.nrx&&n.nrx.h)||[],now=Date.now();if(!rsOf(n))return out;
  for(let j=0;j<h.length&&j<200&&out.length<12;j++){const e=h[j];if(!(now-e[0]<14*DAY))continue;const w=rsbBell(n,e);if(w)out.push({t:e[0],k:w[0],kl:'National Research',txt:w[1],go:'research',dl:'rs:'+RSB_TAB[e[1]]});}
  return out;});
/* the bell's link lands on the tab: Recent discoveries, or the Laboratory */
dlPlan=(f=>function(spec){const m=typeof spec==='string'&&/^rs:(overview|lab)$/.exec(spec);if(!m)return f.apply(this,arguments);
  const n=S.nation;if(!n||n.npc||OBS||!rsOf(n))return null;const t=m[1];return {view:'research',setup:()=>{RSU.tab=t;},target:t==='lab'?'#rs-tab-lab':'#rs-recent'};})(dlPlan);
/* ── the admin's Statistics › Research tab (functions/stats-research.js): where nations stand on the way to the
   laboratory, and what they research. Counted on the server from every record (d.rs); names here from the catalogue ── */
const ST_RS_PH={early:[`Not yet at ${RS_AT} enacted edicts`,'no petition yet'],vetoed:['Set the petition aside','it comes back five enacted edicts later'],
  due:['Petition due','on the desk, or coming with the next edicts'],site:['Petition granted','the laboratory’s site not yet chosen'],
  building:['Building the laboratory','stages I to V'],open:['Laboratory at work','researching'],lost:['Laboratory held by an enemy','research kept, none done'],
  ruined:['Laboratory destroyed or left behind','to be rebuilt on a new site'],rebuild:['Rebuilding the laboratory','research resumes once it reopens']};
const ST_RS_ORDER=['early','vetoed','due','site','building','open','lost','ruined','rebuild'];
const ST_RS_SHORT={site:'Choosing a site',building:'Building',open:'At work',lost:'Held by an enemy',ruined:'Destroyed or left',rebuild:'Rebuilding'};
const stRsStep=k=>({ready:`Enacted ${RS_AT} edicts`,granted:'Granted the scientists’ petition',placed:'Chose a site and began to build',open:'Inaugurated the laboratory',
  d1:'Made a first discovery',tier5:'Reached Tier V (studies of some hours begin)',n50:'Researched 50 technologies',n100:'Researched 100 technologies',
  n200:'Researched 200 technologies',n300:'Researched 300 technologies',n360:'Researched 360 technologies',n720:'Researched all 720'})[k]||(/^st[1-4]$/.test(k)?`Finished stage ${roman(+k[2])}: ${RS_LAB[+k[2]-1][0].toLowerCase()}`:k);
const ST_RS_STEPS=['ready','granted','placed','st1','st2','st3','st4','open','d1','tier5','n50','n100','n200','n300','n360','n720'];
Object.assign(ADMST,{rsph:''});
const stRsInst=l=>cap1(RS_INST[l]?RS_INST[l][0].replace(/^the /,''):'Level '+(l+1));
const stRsTech=j=>{const r=RS[j];return r?`${esc(r.n)} <span class="hint">${esc(RS_TRACKS[r.k].n)}, Tier ${roman(r.t)}${r.s===0?', milestone':''}</span>`:`#${j}`;};
/* an answer's words with the names filled in as the admin's own nation would see them, cut at a word */
const stRsWords=(t,max)=>{let v=String(t||'');try{if(S.nation)v=fill(v,S.nation,{});}catch(e){}if(v.length<=max)return esc(v);const c=v.slice(0,max),k=c.lastIndexOf(' ');return esc((k>max*0.6?c.slice(0,k):c).replace(/[\s,.;:“”"]+$/,''))+'…';};
const stRsHours=h=>!h?'–':h<48?`${stN(Math.round(h))} hours`:`${stN(Math.round(h/24*10)/10)} days`;
/* a choice made in a research edict or letter: each answer with how many chose it */
function stRsChoices(T){
  const ids=Object.keys(T||{}).filter(id=>ISSUE_BY_ID[id]);if(!ids.length)return '<p class="hint">None answered yet.</p>';
  return stTbl([['Edict'],['Answers']],ids.sort((a,b)=>Object.values(T[b]).reduce((s,v)=>s+v,0)-Object.values(T[a]).reduce((s,v)=>s+v,0)).map(id=>{const is=ISSUE_BY_ID[id],o=T[id],n=Object.values(o).reduce((s,v)=>s+v,0);
    return `<tr><td>${stRsWords(is.t,60)} <span class="hint">${stN(n)}</span></td><td>${Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${+k<0?'Set aside':is.o[+k]?stRsWords(is.o[+k].t,110):'Answer '+(+k+1)} <span class="hint">${stPc(v,n)}</span>`).join('<br>')}</td></tr>`;}));
}
function stResearch(d){
  const X=d.rs;if(!X)return '<p class="hint">Refresh to see the research figures.</p>';
  const all=!ADMST.reg,kpi=(v,l)=>`<div class="adm-kpi"><b>${typeof v==='string'?v:stN(v)}</b><span>${l}</span></div>`,R=stRelDays(d);
  const P=X.programmes,opened=X.levels.reduce((s,v)=>s+v,0),building=X.stages.reduce((s,v)=>s+v,0),sum=a=>a.reduce((s,v)=>s+v,0);
  /* where nations stand now: this month's players, with every nation beside them */
  const phases=`<div class="adst-rows">${ST_RS_ORDER.map(k=>stBar(`${esc(ST_RS_PH[k][0])} <span class="hint">${esc(ST_RS_PH[k][1])}</span>`,X.phase30[k]||0,X.active30,` · ${stN(X.phase[k]||0)} in all`)).join('')}</div>`;
  /* the journey, as a share of the nations past the petition's edict (RS_AT) */
  const journey=`<div class="adst-rows">${ST_RS_STEPS.map(k=>stBar(esc(stRsStep(k)),X.steps[k]||0,k==='ready'?X.nations:X.steps.ready,` · ${stN(X.steps30[k]||0)} active`)).join('')}</div>
    <p class="hint">The first bar is a share of every nation; the rest are shares of the ${stN(X.steps.ready)} past the ${RS_AT}th edict, and “active” counts those who played this month. A step counts once reached, so a laboratory since lost or destroyed still counts as built.
    ${X.timing.toOpenN?` From the petition granted to the laboratory open took ${stRsHours(X.timing.toOpenH)} (the median of ${stN(X.timing.toOpenN)}).`:''}${X.timing.toPetitionN?` Nations were granted the petition ${stN(Math.round(X.timing.toPetitionD))} days after their founding (the median of ${stN(X.timing.toPetitionN)}).`:''}</p>`;
  const approach=`<div class="adst-rows">${X.approach.map(b=>stBar(`${b.a} to ${b.b} enacted edicts`,b.n,(X.phase30.early||0))).join('')}</div>`;
  const next=X.next.length?stTbl([['Nation'],...(all?[['Region']]:[]),['Enacted edicts',1],['Last active']],X.next.slice(0,10).map(x=>`<tr><td>${stNatBtn(x.id,x.name)}</td>${all?`<td>${esc(regName(x.reg))}</td>`:''}<td class="num">${stN(x.e)} <span class="hint">of ${RS_AT}</span></td><td>${esc(rel(x.t))}</td></tr>`)):'<p class="hint">No player this month is short of the petition.</p>';
  const stuck=X.stuck.length?stTbl([['Nation'],...(all?[['Region']]:[]),['Where'],['Since'],['Last active']],X.stuck.map(x=>`<tr><td>${stNatBtn(x.id,x.name)}</td>${all?`<td>${esc(regName(x.reg))}</td>`:''}<td>${esc(ST_RS_PH[x.ph]?ST_RS_PH[x.ph][0]:x.ph)}${x.ph==='building'?` <span class="hint">stage ${roman(Math.min(5,x.st+1))} of 5</span>`:''}${x.ph==='due'?` <span class="hint">${x.desk?'on the desk':'with the next edicts'}</span>`:''}${x.ph==='vetoed'?` <span class="hint">${stN(x.e)} enacted</span>`:''}</td><td>${x.a?esc(rel(x.a)):'–'}</td><td>${esc(rel(x.t))}</td></tr>`)):'<p class="hint">No player this month is waiting between the petition and an open laboratory.</p>';
  /* the laboratories */
  const labs=`<div class="adst-rsl">
    <div class="adst-fig"><h3>Sites chosen</h3><p class="hint">Of the ${stN(P)} programmes.</p><div class="adst-rows">${RS_SITES.map((S0,k)=>stBar(`${esc(S0.n)} <span class="hint">${esc(S0.gain)}</span>`,X.sites[k],P)).join('')}</div></div>
    <div class="adst-fig"><h3>Under construction</h3><p class="hint">${building?`The ${stN(building)} being built, by the stage they are on.`:'None being built now.'}</p>${building?`<div class="adst-rows">${X.stages.map((v,k)=>stBar(`Stage ${roman(k+1)}: ${esc(RS_LAB[k][0].toLowerCase())}`,v,building)).join('')}</div>`:''}</div>
    <div class="adst-fig"><h3>Institutions</h3><p class="hint">${opened?`The ${stN(opened)} ever opened, by how far each has grown.`:'None opened yet.'}</p>${opened?`<div class="adst-rows">${X.levels.map((v,l)=>v||l<2?stBar(`${roman(l+1)}. ${esc(stRsInst(l))}`,v,opened):'').join('')}</div>`:''}</div></div>`;
  /* the research */
  const tierMed=T=>{const n=sum(T);if(!n)return 0;let c=0;for(let t=0;t<T.length;t++){c+=T[t];if(c>=n/2)return t;}return 0;};
  const research=`<div class="adst-grid">
    <div class="adst-fig"><h3>Technologies researched</h3><p class="hint">Per programme, of ${RS_N}.</p><div class="adst-rows">${X.techs.map(b=>stBar(b.a===b.b?(b.a?'All '+RS_N:'None yet'):`${b.a} to ${b.b}`,b.n,P)).join('')}</div></div>
    <div class="adst-fig"><h3>Furthest era</h3><p class="hint">The furthest tier any of a nation’s tracks has completed.</p><div class="adst-rows">${X.eras.map((v,e)=>stBar(e?`${esc(RS_ERAS[e-1][0])} <span class="hint">Tiers ${roman(RS_ERAS[e-1][1])}–${roman(RS_ERAS[e-1][2])}</span>`:'No tier complete',v,P)).join('')}</div></div></div>
    <div class="adst-rstr">${stTbl([['Track'],['Technologies researched',1],['Median tier complete',1],['Furthest tier',1],['Studies under way',1]],X.tracks.map((T,k)=>{const top=T.top.reduce((m,v,t)=>v?t:m,0);return `<tr><td>${esc(RS_TRACKS[k].n)}</td><td class="num">${stN(T.n)}</td><td class="num">${tierMed(T.top)?roman(tierMed(T.top)):'–'}</td><td class="num">${top?roman(top):'–'}</td><td class="num">${stN(X.studies[k])}</td></tr>`;}))}</div>
    <div class="adst-grid adst-rs2">${stCols('Discoveries each day','The last 30 days, from each laboratory’s scientific record.',X.days.map(x=>[stDay(x.d),x.disc,R[x.d]]),'discoveries')}
      ${stCols('Nations researching each day','Nations that made at least one discovery that day.',X.days.map(x=>[stDay(x.d),x.researchers,R[x.d]]),'nations')}
      ${stCols('Petitions granted each day','',X.days.map(x=>[stDay(x.d),x.petitions,R[x.d]]),'petitions')}
      ${stCols('Laboratories opened each day','',X.days.map(x=>[stDay(x.d),x.opened,R[x.d]]),'laboratories')}</div>
    <h3 class="help-h3">Most researched</h3>${X.top.length?stTbl([['Technology'],['Nations',1]],X.top.map(([j,v])=>`<tr><td>${stRsTech(j)}</td><td class="num">${stN(v)} <span class="hint">${stPc(v,P)}</span></td></tr>`)):'<p class="hint">Nothing researched yet.</p>'}
    ${X.rare.length?stFold(`Least researched, and ${stN(X.never)} of ${RS_N} by no one yet`,stTbl([['Technology'],['Nations',1]],X.rare.map(([j,v])=>`<tr><td>${stRsTech(j)}</td><td class="num">${stN(v)}</td></tr>`))):''}`;
  const C=X.credits,credits=`<p class="hint">${stN(C.earned)} Research Credits earned in all and ${stN(C.spent)} spent (${stPc(C.spent,C.earned)}). Opened laboratories hold ${stN(C.med)} unspent, the median; the top tenth ${stN(C.p90)} or more, and the most ${stN(C.max)}.</p>`;
  const ch=stTbl([['Grand Challenge'],['Tier',1],['Under way',1],['Completed',1]],Object.entries(RS_CH).map(([id,c])=>`<tr><td>${esc(c.n)}</td><td class="num">${roman(c.t)}</td><td class="num">${stN((X.ch[id]||{}).run||0)}</td><td class="num">${stN((X.ch[id]||{}).done||0)}</td></tr>`));
  const laws=Object.keys(X.laws).length?`<div class="adst-rows">${Object.entries(X.laws).sort((a,b)=>b[1]-a[1]).map(([k,v])=>stBar(esc(POLICIES[k]?POLICIES[k][0]:k),v,P)).join('')}</div>`:'<p class="hint">No research law in force.</p>';
  const W=X.war,O=X.coop;
  /* the nations with a programme, the furthest on first, filtered by where they stand */
  const ph=ST_RS_PH[ADMST.rsph]?ADMST.rsph:'',L=X.list.filter(x=>!ph||x.ph===ph);
  const list=`<div class="adst-pick adst-nfilt"><div class="field"><label for="st-rsph">Where they stand</label><select class="input" id="st-rsph"><option value="">Every programme</option>${ST_RS_ORDER.filter(k=>!['early','vetoed','due'].includes(k)).map(k=>`<option value="${k}"${k===ph?' selected':''}>${esc(ST_RS_PH[k][0])} (${stN(X.phase[k]||0)})</option>`).join('')}</select></div></div>
    ${L.length?`<div class="adst-rstbl">`+stTbl([['Nation'],...(all?[['Region']]:[]),['Where'],['Technologies',1],[`Tiers <span class="hint">${RS_TRACKS.map(T=>T.n.slice(0,2)).join(' · ')}</span>`],['Institution',1],['Site'],['Credits',1],['This week',1],['Last discovery']],L.map(x=>`<tr><td>${stNatBtn(x.id,x.name)}</td>${all?`<td class="rs-nw">${esc(regName(x.reg))}</td>`:''}<td>${esc(ST_RS_SHORT[x.ph]||x.ph)}${x.ph==='building'||x.ph==='rebuild'?` <span class="hint">stage ${roman(Math.min(5,x.st+1))}</span>`:''}${x.lo?` <span class="hint">since ${esc(rel(x.lo))}</span>`:''}</td><td class="num">${stN(x.n)}</td><td class="rs-tt">${x.tt.map(t=>t?roman(t):'–').join(' · ')}</td><td class="num">${x.i?`<span data-tip="${esc(stRsInst(x.l))}">${roman(x.l+1)}</span>`:'<span class="hint">–</span>'}</td><td>${RS_SITES[x.o]?esc(RS_SITES[x.o].n.replace(/^The /,'')):'–'}</td><td class="num">${x.i?stN(x.bal):'–'}</td><td class="num">${stN(x.d7)}</td><td>${x.last?esc(rel(x.last)):'–'}</td></tr>`))+'</div>':'<p class="hint">No programme stands there.</p>'}
    ${X.programmes>X.list.length?`<p class="hint">The ${stN(X.list.length)} furthest on of ${stN(X.programmes)}.</p>`:''}`;
  const regs=all&&X.regs?stTbl([['Region'],['Nations',1],[`Past ${RS_AT} edicts`,1],['Petitions granted',1],['Laboratories opened',1],['Lost or destroyed',1],['Technologies',1],['Most by one nation',1]],Object.entries(X.regs).sort((a,b)=>b[1].granted-a[1].granted||b[1].ready-a[1].ready).map(([r,g])=>`<tr><td><button type="button" class="linkish" data-act="st-reg" data-v="${esc(r)}">${esc(regName(r))}</button></td><td class="num">${stN(g.nations)}</td><td class="num">${stN(g.ready)}</td><td class="num">${stN(g.granted)}</td><td class="num">${stN(g.open)}</td><td class="num">${stN(g.lost)}</td><td class="num">${stN(g.techs)}</td><td class="num">${stN(g.best)}</td></tr>`)):'';
  return `<div class="adm-kpis">
      ${kpi(X.steps.ready,`nations past ${RS_AT} enacted edicts, where the petition comes`)}${kpi(P,`petitions granted · ${stN(X.phase.vetoed||0)} set aside now`)}
      ${kpi(X.phase.open||0,`laboratories at work${building?` · ${stN(building)} being built`:''}`)}${kpi(X.d7,`discoveries this week, by ${stN(X.r7)} ${X.r7===1?'nation':'nations'}`)}
      ${kpi(X.medOpen,'technologies, the median of opened laboratories')}${kpi(X.list.length?X.list[0].n:0,'technologies, the most by one nation')}
    </div>
    ${stSec('Where nations stand',`Now, for the ${stN(X.active30)} nations active this month (30 days); “in all” counts dormant nations too. A laboratory counts as held by an enemy as its owner’s game last saw the map.`,phases)}
    ${stSec('The journey',`How far nations have come, step by step, from the ${RS_AT}th edict to the last technology.`,journey)}
    ${stSec('On the way to the petition',`This month’s ${stN(X.phase30.early||0)} players with fewer than ${RS_AT} enacted edicts, by how many they have enacted, and the nearest.`,`${approach}<h3 class="help-h3">The ten nearest</h3>${next}`)}
    ${stSec('Waiting',`This month’s players between the ${RS_AT}th edict and an open laboratory, the longest waiting first: a petition due or set aside, a site to choose, a laboratory going up.`,stuck)}
    ${stSec('The laboratories','',labs)}
    ${stSec('The research','',research)}
    ${stSec('Research Credits','',credits)}
    ${stSec('Grand Challenges','',ch)}
    ${stSec('Laws, dilemmas and letters','The research laws in force, and what nations chose in the edicts and letters research brings (the latest 80 rulings of each nation).',`${laws}<h3 class="help-h3">Dilemmas</h3>${stRsChoices(X.dil)}<h3 class="help-h3">Letters from the Laboratory</h3>${stRsChoices(X.lt)}`)}
    ${stSec('Together and at war','',`<div class="adst-rows">
      <div class="adst-row adsh-row"><span class="adst-l">Technology licences taken</span><span class="adst-v">${stN(O.lc)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Technology licences granted to others</span><span class="adst-v">${stN(O.lr)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Pledges to alliance research projects</span><span class="adst-v">${stN(O.ap)} <span class="hint">${stN(O.apq)} credits</span></span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Scientific initiatives (mandate)</span><span class="adst-v">${stN(X.md)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Laboratories held by an enemy</span><span class="adst-v">${stN(W.lost)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Laboratories destroyed, to be rebuilt</span><span class="adst-v">${stN(W.destroyed)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Laboratories left behind by a move</span><span class="adst-v">${stN(W.left)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Enemy laboratories destroyed by these nations</span><span class="adst-v">${stN(W.razed)}</span></div></div>`)}
    ${stSec('Nations with a programme','The furthest on first. Click a name to open the nation.',list)}
    ${regs?stSec('By region','',regs):''}`;
}
/* one nation's research, on its panel in the Nations tab */
function stRsLine(r){
  if(!r)return '';const ph=ST_RS_PH[r.ph]?ST_RS_PH[r.ph][0]:r.ph;
  if(!r.a)return `<p class="hint adst-rs">Research: ${esc(ph)} <span class="hint">(${stN(r.e)} of ${RS_AT} enacted edicts${r.dv>=0?`; set aside at ${stN(r.dv)}`:''})</span></p>`;
  return `<p class="hint adst-rs">Research: ${esc(ph)}${r.ph==='building'||r.ph==='rebuild'?`, stage ${roman(Math.min(5,r.st+1))} of 5`:''} · ${stN(r.n)} of ${RS_N} technologies (${RS_TRACKS.map((T,k)=>`${T.n} ${r.tt[k]?roman(r.tt[k]):'–'}`).join(', ')})${r.i?` · ${esc(stRsInst(r.l))} · ${stN(r.bal)} credits unspent`:''}${RS_SITES[r.o]?` · ${esc(RS_SITES[r.o].n.toLowerCase())}`:''} · petition ${esc(fmtDate(r.a))}${r.i?`, opened ${esc(fmtDate(r.i))}`:''}${r.last?` · last discovery ${esc(rel(r.last))}`:''}${r.d30?` (${stN(r.d30)} in 30 days)`:''}</p>`;
}
document.addEventListener('change',e=>{if(!S.isOwner||e.target.id!=='st-rsph')return;ADMST.rsph=e.target.value;render();setTimeout(()=>document.getElementById('st-rsph')?.focus(),0);});

/* ── presence milestone designs (desk round two): the Hundred-Day Beacon over the capital, and the Vigil wax's colour ── */
const BEACON_P=['M58,46V31','M50,25H66L62,31H54Z','M58,5C62,11 66,14 64.5,19.5C63.6,22.6 60.6,24 58,24C55,24 51.8,22 52,18.5C52.2,15 55,13.6 56,9.6C57,12.6 59,12.4 58,5Z','M58,12.5C60.2,16.4 61.2,18.8 59.6,21.3C58.6,22.6 56.6,22.4 56,21C55.4,19 57.2,17.4 58,12.5Z'];
SHOP_PIN['pn-beacon']=`<path d="${BEACON_P[0]}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="${BEACON_P[1]}" fill="#6b5a48" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="${BEACON_P[2]}" fill="#f2a23a" stroke="#c4561e" stroke-width="1"/><path d="${BEACON_P[3]}" fill="#ffe27a"/>`;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-beacon')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const k=0.5*u;g.save();g.translate(bx-48*k,by-46*k);g.scale(k,k);g.lineJoin='round';g.lineCap='round';
    const post=new Path2D(BEACON_P[0]),bowl=new Path2D(BEACON_P[1]),fl=new Path2D(BEACON_P[2]),core=new Path2D(BEACON_P[3]);
    g.strokeStyle=M.col.sheet;g.lineWidth=5;g.stroke(post);g.stroke(bowl);g.stroke(fl);
    g.strokeStyle=M.col.ink;g.lineWidth=2.4;g.stroke(post);g.fillStyle='#6b5a48';g.fill(bowl);g.lineWidth=1.4;g.stroke(bowl);
    g.fillStyle='#f2a23a';g.fill(fl);g.strokeStyle='#c4561e';g.lineWidth=1.1;g.stroke(fl);g.fillStyle='#ffe27a';g.fill(core);
    g.restore();});
}});
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-vigil']='#1D6B5F';
/* the recruiting seals (Friendship wax, Heirloom wax: see recruiting) */
if(typeof LS_HEX==='object'&&LS_HEX)Object.assign(LS_HEX,{'ls-friend':'#B8445D','ls-heirloom':'#5E1D48'});
/* desk round two: the desk's tasks for what leaves no trace in the record (ddPing) */
ldAct=(f=>async function(op){const r=await f.apply(this,arguments);try{if(op==='ldOffer'&&r&&!r.err)ddPing('ld','ldoff');}catch(e){}return r;})(ldAct);
cbPostAch=(f=>function(x){const r=f.apply(this,arguments);try{if(String(x||'').split('\n').some(l=>{const e=cbEmbedOf(l);return e&&(e.k==='offer'||e.k==='want');}))ddPing('tb',null);}catch(e){}return r;})(cbPostAch);
civicAction=(f=>async function(d){const ok=await f.apply(this,arguments);try{if(ok&&d&&d.op==='propose'&&!d.edit&&d.target&&asmTg(d.category))ddPing('mk','asm:mk');}catch(e){}return ok;})(civicAction);
alReq=(f=>async function(d){const r=await f.apply(this,arguments);try{if(d&&d.op==='alPost')ddPing('alc','alch');}catch(e){}return r;})(alReq);

