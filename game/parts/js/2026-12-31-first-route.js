/* ───────── the first route to another region (31 December 2026; docs/region-chat.md) ─────────
   The owner: "a system message is sent out in the region's chat when a nation is the first one to open a route to another
   region, like Eternia is the first nation in this region to open a route to Mistral Sea". A route is a long-haul flight
   (docs/air-routes.md) or, by a World Gateway, a flight or a trade by air this nation asked for and the other accepted
   (docs/world-gateway.md). After a save the game asks once for each route (op rcRoute, functions/regionchat.js); the
   server knows which regions have been reached, and writes the line or answers why not. */
const RT={busy:false,next:0,none:{},AGE:7*DAY};
/* the regions this nation flies to by a route of its own, each with when it opened */
function rtMine(n,now){
  const o={},me=myId(),add=(rg,t)=>{if(rg!==REG.id&&WORLD_AT[rg]&&t>0&&now-t<RT.AGE&&!(o[rg]<=t))o[rg]=t;};
  for(const r of n.air||[])if(r&&r.k==='far'&&r.reg===REG.id)add(r.rg,r.t);
  for(const V of wgMine(me))if((V.k==='fly'||V.k==='deal')&&V.a===me&&V.ra===REG.id&&wgLive(V))add(V.rb,V.at);
  return o;
}
/* an answer or a refusal is final (localStorage edictum.rgc.rt.<uid>.<region>, when the route opened). A lost connection,
   or a save that does not hold the route yet, tries again at a save a minute or more later, the last five times at most */
async function rtAsk(){
  const n=S.nation,me=S.uid,now=Date.now();
  if(!n||n.npc||!me||S.mode!=='world'||OBS||PV||!S.db||RT.busy||now<RT.next)return;
  RT.busy=true;
  try{
    for(const [rg,t] of Object.entries(rtMine(n,now))){
      const k=`edictum.rgc.rt.${me}.${rg}`;if(rgcLS(k)===String(t))continue;
      let done=true;
      try{const r=await rgcCivic({op:'rcRoute',rg});if(r&&r.skip==='none')done=(RT.none[rg]=(RT.none[rg]||0)+1)>=5;}
      catch(e){done=!!(e&&e.details&&e.details.code);}
      if(done)rgcLS(k,t);else RT.next=Date.now()+60000;
    }
  }catch(e){}finally{RT.busy=false;}
}
window.addEventListener('edictum:saved',()=>setTimeout(rtAsk,0));
/* the line as the chat reads it (sys 'rt', to: the region flown to) and draws it: a card from the system with an aircraft
   on its badge. The nation's name opens its page */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{const v=d.data()||{};if(!w&&o&&!o.sys&&v.sys==='rt'&&typeof v.to==='string'&&Object.hasOwn(REG_BY_ID,v.to)){o.sys='rt';o.to=v.to;}}catch(e){}return o;})(rgcLineOf);
const RT_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3c.8 0 1.3.7 1.3 1.6v4.9l7.2 4.2v1.8l-7.2-2.2v4.5l2.2 1.7V21L12 20l-3.5 1v-1.5l2.2-1.7v-4.5l-7.2 2.2v-1.8l7.2-4.2V4.6C10.7 3.7 11.2 3 12 3Z"/></svg>';
function rtLine(m,by,me,mod){
  const x=by&&by.get(m.a),nm=x?x.n.name:m.nm,to=String(REG_BY_ID[m.to].name).replace(/^The /,'the ');
  const who=x&&!x.npc&&m.a!==me?`<button type="button" class="linkish rgc-nm" data-act="visit" data-id="${esc(m.a)}">${esc(nm)}</button>`:`<b class="rgc-nm">${esc(nm)}</b>`;
  return rgcCastLine(m,me,mod).replace('System · To every region','System · Air routes').replace(RGC_GEAR_SVG,()=>RT_SVG)
    .replace(/<p class="rgc-x rgc-sx">[\s\S]*?<\/p>/,()=>`<p class="rgc-x rgc-sx">${who} is the first nation in this region to open a route to <b>${esc(to)}</b>.</p>`);
}
rgcLine=(f=>function(m,run,by,me,mod){return m&&m.sys==='rt'?rtLine(m,by,me,mod):f.apply(this,arguments);})(rgcLine);
