/* ───────── the region's ventures, part 4: the World Ranking's Regions tab (18 December 2026) ─────────
   Every Monday, with the nations, the regions are ranked by how connected their joint ventures make them: the share of a
   region's player nations on its largest network, the figure its own region page shows (jvNet, part 1). The weekly job
   (jobs/stats/world-rank.mjs) hands each region's page its ventures as of Monday 00:00 UTC and asks wrlNetBake; the job
   ranks them (rankNets) and keeps the list on rankWorld/meta, which the World Ranking reads anyway. The nations' tab and
   what the two share are wrlView's (0460-world-ranking.js). docs/region-ventures.md */
const WRG_LEDE='The regions of the world, ranked by how connected they are: the share of a region’s player nations that joint ventures join into one network. Counted once a week with the nations, as each region stood at Monday 00:00 UTC.';

/* the list as the job keeps it: [{r, rg, on, of, v}], r 0 for a region too small to rank; null when the count has none */
function wrgNorm(a){
  if(!Array.isArray(a))return null;
  const w=v=>Math.max(0,Math.floor(+v||0));
  return a.filter(x=>x&&typeof x==='object'&&typeof x.rg==='string'&&REG_BY_ID[x.rg]&&w(x.of)>0).map(x=>({r:w(x.r),rg:x.rg,on:Math.min(w(x.on),w(x.of)),of:w(x.of),v:w(x.v)}));
}
function wrgPct(x){return Math.floor(x.on*100/x.of);}
function wrgTabs(){
  return `<div class="wrl-tabs" role="tablist" aria-label="World Ranking">${[['nations','Nations'],['regions','Regions']].map(([k,l])=>{const on=WRL.tab===k;return `<button type="button" role="tab" class="wrl-tab${on?' on':''}" id="wrl-tab-${k}" data-act="wrl-tab" data-v="${k}" aria-selected="${on}" tabindex="${on?0:-1}">${l}</button>`;}).join('')}</div>`;
}
function wrgCount(m){
  if(!m.nets)return '';const n=m.nets.length,k=m.nets.filter(x=>x.r).length;
  return `<div><dt>Regions ranked</dt><dd>${fmt0(k)}<span class="hint">${n>k?`${k?'and ':''}${fmt0(n-k)} ${k?'more ':''}too small to rank`:'every region with player nations'}</span></dd></div>`;
}
/* the player's own region in words */
function wrgSay(m){
  const x=m.nets.find(x=>x.rg===REG.id),the=esc(REG.the||REG.name);
  if(!x)return `Your region, ${the}, had no player nations at this count.`;
  if(!x.r)return `Your region, ${the}, is not ranked yet: it had ${fmt0(x.of)} player ${x.of===1?'nation':'nations'} at this count, and ${JV_NET.one} are needed.`;
  return `Your region, ${the}, is <b>#${x.r}</b> of ${fmt0(m.nets.filter(y=>y.r).length)}: ${x.on?`${fmt0(x.on)} of its ${fmt0(x.of)} player nations lie on one network`:`no two of its ${fmt0(x.of)} player nations shared a network`}.`;
}
function wrgRow(x){
  const me=x.rg===REG.id,p=wrgPct(x),nm=esc(REG_BY_ID[x.rg].name);
  return `<li class="wrl-row wrg-row${me?' me':''}" data-r="${x.r}"><span class="wrl-r">${x.r?'#'+x.r:'<span role="img" aria-label="Not ranked">·</span>'}</span><span class="wrl-n">${me?`<button type="button" class="linkish" data-act="go" data-v="region"><b>${nm}</b></button>${OBS?'':' <span class="wrl-you">Yours</span>'}`:nm}</span><span class="wrg-bar" aria-hidden="true"><i style="width:${p}%"></i></span><span class="wrl-p">${p}%</span><span class="wrg-of">${x.on?fmt0(x.on):'None'} of ${fmt0(x.of)} <span>nations</span></span><span class="wrg-v">${fmt0(x.v)} <span>${x.v===1?'venture':'ventures'}</span></span></li>`;
}
/* the tab under the head: when it was counted, the player's region, the ranked regions and the ones too small to rank */
function wrgView(m,when,next,mine){
  const bar=say=>`<div class="wrl-bar">${when}${say?`<div class="wrl-mine"><p class="wrl-mine-t" id="wrg-mine-t">${say}</p></div>`:''}</div>`;
  if(!m.nets)return bar('')+`<div class="empty"><p class="empty-h">The regions are not in this count</p><p>They are ranked with the nations from the next count on: ${esc(wrlWhen(next))}.</p></div>`;
  const top=m.nets.filter(x=>x.r),small=m.nets.filter(x=>!x.r),hd='<div class="wrl-hd wrg-hd" aria-hidden="true"><span>Rank</span><span>Region</span><span>Connected</span><span></span><span>On one network</span><span>Ventures</span></div>';
  const table=(L,lab)=>`<div class="wrl-table">${hd}<ol class="wrl-list" aria-label="${lab}">${L.map(wrgRow).join('')}</ol></div>`;
  return bar(mine?wrgSay(m):'')+(top.length?`<h2 class="wrg-h">Best connected regions</h2>${table(top,'Best connected regions')}`:`<div class="empty"><p class="empty-h">No region is large enough to rank yet</p><p>A region needs ${JV_NET.one} player nations.</p></div>`)
    +(small.length?`<h2 class="wrg-h">Not ranked yet</h2><p class="hint">Fewer than ${JV_NET.one} player nations at the count.</p>${table(small,'Regions not ranked yet')}`:'')
    +`<p class="hint wrl-foot">A region’s share is how many of its player nations lie on its largest network. Two nations with an open road, railway, toll bridge or sea tunnel between them are on one network, and so is every nation joined to either of them by another. Between equal shares, the region with more nations on its network stands higher. Only player nations are counted, though computer nations can link them. Ventures are the region’s open ones.</p>`;
}

/* the tabs: #ranking the nations, #ranking/regions the regions. Any other way to the page opens the nations. */
VIEW_HASH_FN.ranking=()=>'ranking'+(WRL.tab==='regions'?'/regions':'');
uxHashView=(f=>function(h){WRL.tab=h==='ranking/regions'?'regions':'nations';return h==='ranking/regions'?'ranking':f.apply(this,arguments);})(uxHashView);
go=(f=>function(v){if(v!=='ranking')WRL.tab='nations';return f.apply(this,arguments);})(go);
function wrgSetTab(t,focus){
  if(t!=='nations'&&t!=='regions')return;WRL.tab=t;render();
  if(S.view==='ranking')try{const h='#'+VIEW_HASH_FN.ranking();if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}
  if(focus){const b=document.getElementById('wrl-tab-'+t);if(b)try{b.focus({preventScroll:true});}catch(e){}}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="wrl-tab"],[data-act="wrg-go"]');if(!el)return;
  if(el.dataset.act==='wrl-tab'){wrgSetTab(el.dataset.v,true);return;}
  WRL.tab='regions';go('ranking');
});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('wrl-tab')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();wrgSetTab(e.key==='Home'?'nations':e.key==='End'?'regions':WRL.tab==='regions'?'nations':'regions',true);
});

/* The count for this page's region, for the weekly job: called on the page wrlBake has just counted, so the region's
   records are in S.world and the clock is the count's. vs: the region's ventures as the database keeps them, by id.
   Returns {on, of, open}: the player nations on the largest network, all the region's player nations, and how many
   ventures are open. A nation a moderator has hidden is in neither, as on the region page. */
function wrlNetBake(vs){
  const m=new Map();
  for(const [id,d] of Object.entries(vs||{})){if(!d||typeof d!=='object'||d.reg!==REG.id)continue;let V=null;try{V=jvNorm(id,d);}catch(e){V=null;}if(V)m.set(id,V);}
  JV.docs=m;JV.reg=REG.id;JV.rev++;JV.ready=true;
  const N=jvNet(territory(),Date.now());return {on:N.on,of:N.players,open:N.open.length};
}
jvProbe=(f=>function(){return Object.assign(f.apply(this,arguments),{wrlNetBake,wrgNorm,wrgView,wrgSetTab});})(jvProbe);
