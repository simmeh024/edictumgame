/* ───────── hooks of research (27 December 2026; docs/server-pages.md, Hooks) ─────────
   give, giveMax, up and soon, read from the nation's shared record (sxN, sxC), so every page works out every nation's alike,
   and the server (functions/research-rules.js rsTechRcUp) and the currency job (jobs/fx/engine.mjs researchOf) do as well. */

/* the nations of the region that make research cheaper for this one: [{id, n, v, w}] */
const RSH={w:null,k:'',v:[],up:new Map()};
function rshGivers(n){
  const p=rsOf(n),w=S.world;if(!p||!w||OBS||!(n===S.nation||islMine(n)))return [];
  const k=(p.k||'')+'|'+(p.k2||'');if(RSH.w===w&&RSH.k===k)return RSH.v;
  const me=myId(),c=rsCount(rsBitsOf(p));RSH.w=w;RSH.k=k;
  return RSH.v=Object.entries(w).filter(([id,x])=>id!==me&&x&&!x.npc&&sxN(x,'give')>0&&c<sxN(x,'giveMax')).map(([id,x])=>({id,n:x,v:sxN(x,'give'),w:sxW(x,'give')}));
}
rsDisc=(f=>function(n,i,now){
  const D=f.apply(this,arguments),G=rshGivers(n);if(!G.length)return D;
  const g=G.reduce((a,b)=>b.v>a.v?b:a),v=Math.round(g.v*1000)/1000;
  return {v:Math.round(Math.min(RS_RULES.discMax,D.v+v)*1000)/1000,parts:[...D.parts,[g.w.d?fill(g.w.d,g.n):g.n.name,v]]};
})(rsDisc);
/* a line of thanks on the Research page, with their flags */
rsView=(f=>function(now){
  const h=f.apply(this,arguments),G=rshGivers(S.nation).filter(g=>g.w.t),i=G.length&&typeof h==='string'?h.indexOf('</header>'):-1;if(i<0)return h;
  return h.slice(0,i+9)+G.map(g=>`<p class="hint rsh-thx"><span class="mflag">${flagSVG(g.n.flag,'Flag of '+g.n.name)}</span> ${esc(fill(g.w.t,g.n))}</p>`).join('')+h.slice(i+9);
})(rsView);

/* one category turned up. Whole numbers are rounded down, shares kept to a tenth of a per cent; what an army fights with
   (RSH_STAY), buildings that work harder (bx) and Grand Challenges stay as they are */
const RSH_STAY=['army','def','ready','spy'];
const rshTrack=n=>{const c=sxC(n,'up'),i=sxN(n,'up')>0?RS_TRACKS.findIndex(t=>t.k===c):-1;return i;};
function rshOwn(b,k){const o={};for(let i=k*RS_TN;i<(k+1)*RS_TN;i++)if(rsHas(b,i))for(const x of RS_FX_KEYS){const v=RS[i].fx[x];if(v)o[x]=(o[x]||0)+v;}return o;}
function rshAdd(x,own,up){if(!own||RSH_STAY.includes(x))return 0;return Number.isInteger(RS_FX_CAP[x])?Math.floor(own*(1+up)+1e-9)-Math.round(own):Math.round(own*up*1000)/1000;}
function rshUp(p,k,up,F){
  const key=p.k+'|'+(p.k2||'')+'|'+k+'|'+up+'|'+RS_FX_KEYS.map(x=>F[x]).join();let v=RSH.up.get(key);if(v)return v;
  const own=rshOwn(rsBitsOf(p),k),o=Object.assign({},F,{bx:F.bx});
  for(const x of RS_FX_KEYS){const a=rshAdd(x,own[x],up);if(a)o[x]=Math.round((o[x]+a)*1000)/1000;}
  if(RSH.up.size>100)RSH.up.clear();RSH.up.set(key,v=Object.freeze(o));return v;
}
rsFxN=(f=>function(n){const F=f.apply(this,arguments);if(F===RS_FX0||!n||!n.sx)return F;const k=rshTrack(n);return k<0?F:rshUp(rsOf(n),k,Math.min(1,sxN(n,'up')),F);})(rsFxN);
/* and its Research Credits, which are counted apart (rsRateParts) */
function rshRc(n,b){const k=n&&n.sx?rshTrack(n):-1;if(k<0)return 0;let o=0;for(const [i,v] of Object.entries(RS_RC))if(Math.floor(i/RS_TN)===k&&rsHas(b,+i))o+=v;return Math.floor(o*(1+Math.min(1,sxN(n,'up')))+1e-9)-o;}

/* edicts that come with a page kept on the server: known to the game from then on, outside every draw and count, like the
   Letters from the Laboratory (rsl). desk(n, now) of the page says which are due: [{id, at}] */
function rsmIssue(d){const is=Object.assign({c:'tech'},d,{fo:1,rsx:1,rsl:1,no:0,nbx:false});ISSUE_BY_ID[is.id]=is;return is;}
/* m: the desk caught up for the record n, or n itself. Asked by a syncInbox wrapper of js/1160-gold-rush.js, so that the desk's memo
   wraps it (nation-speed.test.mjs) and it is asked again only when something moved, or the minute */
function rsmDesk(n,m,now){
  const p=rsmMod();if(!p||!p.desk)return m;
  try{
    if(!islMine(m)||!Array.isArray(m.inbox))return m;
    const add=(p.desk(m,now||Date.now())||[]).filter(x=>x&&ISSUE_BY_ID[x.id]&&!m.inbox.some(y=>y.id===x.id)).slice(0,Math.max(0,EDICT_KEEP-deskN(m.inbox)));
    if(!add.length)return m;const o=m===n?clone(m):m;o.inbox=o.inbox.concat(add.map(x=>({id:x.id,at:x.at||Date.now()})));return o;
  }catch(e){if(!RSM.bad++)console.warn('server page',e);return m;}
}
/* an answer that brings Research Credits says so (rsm: how many; the server gives them, functions/server-steps.js 'note') */
gmbOdds=(f=>function(o,n,x){const h=f.apply(this,arguments);return o&&o.rsm>0?h+`<p class="opt-isl"><b>${fmt0(o.rsm)} Research Credits</b> for the laboratory.</p>`:h;})(gmbOdds);

/* the nation's works that a step may end sooner: [{k, id, t: in words, s: begun, d: its end, ok: near enough to it}], the soonest first. Cities' works
   (b, not Wonders), a mission's (em), a museum floor's (mw) and a team's way home (xp) */
function rshSoon(n,now){
  now=now||Date.now();const out=[];if(!n)return out;
  try{const held=bqMapReady()?bqHeldIds():null;
    for(const x of bqActiveOf(n,now))if(!BUILDINGS[x.k]||!BUILDINGS[x.k].w)if(!held||held.has(x.cid))out.push({k:'b',id:x.w+':'+x.id,t:(x.w==='t'?`The ${BUILDINGS[x.k].n} to tier ${TIER_ROMAN[x.l]}`:cap1(bqWhat(x)))+' in '+cityLabel(n,x.c),s:x.s,d:x.d});}catch(e){console.warn('works',e);}
  for(const id of emIds(n)){const m=emMission(n,id),B=emStage(m);if(B&&B.u>now)out.push({k:'em',id,t:`${B.nm} of the mission in ${nameOf(id)}`,s:num0(m.us)||now-1,d:B.u});}
  const m=mwOf(n);if(m.b){const l=mwLeft(m.b,now);if(l>0)out.push({k:'mw',id:'f'+m.b.f,t:'The museum’s '+MW_FLOOR_NM[m.b.f].toLowerCase(),s:num0(m.b.t0)||now-1,d:now+l});}
  for(const f of ['exp','exp2','exp3']){const x=n[f];if(x&&x.t1>now)out.push({k:'xp',id:f+':'+x.s,t:`The expedition to ${siteName(x.s)}`,s:num0(x.t0),d:x.t1});}
  const h=regMs((sxN(n,'soon')||24)*36e5);for(const x of out)x.ok=x.d-now<=h;
  return out.sort((a,b)=>a.d-b.d);
}
/* the one the server has noted (n.sx.c.soon) is at its end, on whatever page of the player's sees it first. t is the server's
   moment: a work begun after it, or with more left then than the step allows, is another one */
function rshSoonDo(n,now){
  const c=sxC(n,'soon'),h=sxN(n,'soon');if(!c||!(h>0)||!(c.t>now-2*DAY)||typeof c.id!=='string')return false;
  const x=rshSoon(n,now).find(x=>x.k===c.k&&x.id===c.id);if(!x||x.s>c.t+60e3||x.d-c.t>regMs(h*36e5)+60e3)return false;
  if(x.k==='em'){n.ems={...n.ems,[x.id]:{...n.ems[x.id],u:now}};return true;}
  if(x.k==='mw'){n.mw={...n.mw,b:{...n.mw.b,t1:now}};return true;}
  if(x.k==='xp'){const f=x.id.split(':')[0];n[f]={...n[f],t1:now};return true;}
  const [w,cid,k]=x.id.split(':'),i=(n.cities||[]).findIndex(y=>y&&y.id===cid);if(i<0)return false;
  const ct=clone(n.cities[i]);n.cities=n.cities.slice();n.cities[i]=ct;
  const b=(ct.b||[]).find(y=>y&&y.k===k);
  if(w==='b'){if(!b)return false;b.d=now;}
  else if(w==='u'){const e=b&&cxBldExtras(b,true),u=+x.id.split(':')[3],q=e&&(e.uu?[e.uu]:[]).concat(e.uq||[]).find(q=>q.u===u);if(!q)return false;q.d=now;cxUgPut(b,{ug:e.ug,uu:e.uu,uq:e.uq});}
  else if(w==='t'){if(!b||!b.tu)return false;b.tu={...b.tu,d:now};}
  else{const e=cxCityExtras(ct,true),q=(e.wu?[e.wu]:[]).concat(e.wq||[]).find(q=>'w'+q.l===k);if(!q)return false;q.d=now;bqWallPut(ct,e);}
  bqChain(ct,now);return true;
}
COMMIT_HOOKS.push((n,old,now)=>{if(n&&n.sx&&n.sx.c&&n.sx.c.soon&&!n.npc)try{rshSoonDo(n,now||Date.now());}catch(e){console.warn('works',e);}return [];});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.researchHooks={rshGivers,rshRc,rshUp,rshAdd,rshTrack,rsmIssue,rshSoon,rshSoonDo};}catch(e){}
