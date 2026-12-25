/* ───────── reading the catalogue ───────── */
const achOn=a=>!a.need||a.need();
const achGoal=a=>{const g=typeof a.g==='function'?a.g():a.g;return Math.max(1,g||1);};
function achVal(a,x){
  if(a.p){let ps=[];try{ps=a.p(x)||[];}catch(e){}return {v:ps.filter(q=>q[1]).length,g:ps.length||1,parts:ps};}
  let v=0;try{v=+a.f(x)||0;}catch(e){}return {v,g:achGoal(a)};
}
const achMet=r=>r.v>=r.g-1e-9;
function achEarnedIds(n){const e=n&&n.ach;return e&&typeof e==='object'?Object.keys(e).filter(id=>ACH_BY_ID[id]):[];}
function achPoints(n){let p=0;for(const id of achEarnedIds(n))p+=ACH_TIER[ACH_BY_ID[id].t].p;return p;}
function achRank(p){let i=0;for(let k=0;k<ACH_RANKS.length;k++)if(p>=ACH_RANKS[k][0])i=k;const r=ACH_RANKS[i],nx=ACH_RANKS[i+1]||null;return {i,at:r[0],name:r[1],blurb:r[2],next:nx?{at:nx[0],name:nx[1]}:null,pct:nx?clamp((p-r[0])/(nx[0]-r[0])*100,0,100):100};}
/* The ladder as it stood until 10 November 2026 (ranks 0 to 50). That day the ranks from Elder Statesman up were
   moved further apart and two were added above The Last Word. No nation loses a rank it held: n.rkh is the rank it
   had on the old ladder when its own game first saved under the new one (n.rkv marks that it has), and its rank is
   never lower than that. Until a nation is marked, the floor is what the old ladder gives its points, so every game
   reads another nation alike. The floor never exceeds what the points justify on the old ladder, and what a nation
   held at an earlier count of points (the bell's and the Dispatch's look back) follows the old ladder up to it.
   On 25 November 2026 fifteen ranks were added between Luminary and Eternal, so a rank's place on the ladder moved
   even though the rank itself did not: n.rkh is still a place on the old ladder, and ACH_V1_RANK says where each of
   those fifty-one ranks now sits. Nothing saved has to change. */
const ACH_RANKS_V1=[0,50,100,150,200,250,325,400,500,625,750,875,1000,1250,1500,1750,2000,2250,2500,2875,3250,3625,4000,4500,5000,5500,6000,6750,7500,8250,9000,9750,10500,11000,11500,12000,12600,13200,13800,14400,15000,15600,16200,16800,17400,18000,18600,19200,19800,20400,21000],ACH_RANKS_VER=2,RK_MARK_VER=2,rkMark1=i=>i<=18?i:i<=33?2*i-18:i+15,ACH_V1_RANK=ACH_RANKS_V1.map((_,i)=>rkMark1(i));
function achIdxV1(p){let i=0;for(let k=0;k<ACH_RANKS_V1.length;k++)if(p>=ACH_RANKS_V1[k])i=k;return i;}
function achFloor(n,p){if(!n||n.npc)return 0;const v=achIdxV1(p);return n.rkv>=ACH_RANKS_VER?Math.min(v,Number.isInteger(n.rkh)&&n.rkh>0?n.rkh:0):v;}
/* a nation's rank at p points (its own points when p is left out) */
function achRankOf(n,p){
  if(p==null)p=achPoints(n);const r=achRank(p),v=achFloor(n,p),f=ACH_V1_RANK[v]||0;if(f<=r.i)return r;
  const R=ACH_RANKS[f],nx=ACH_RANKS[f+1]||null,lo=ACH_RANKS_V1[v];
  return {i:f,at:R[0],name:R[1],blurb:R[2],next:nx?{at:nx[0],name:nx[1]}:null,pct:nx?clamp((p-lo)/(nx[0]-lo)*100,0,100):100,held:true};
}
/* A rank a game publishes for others to read — the mark beside a world-chat line, a board profile's rk, a /rank or
   /nation card — is a place on the ladder, and the fifteen ranks added to the middle on 25 November 2026 moved every
   place above Luminary. So a mark now says which numbering it was written in (rkn, RK_MARK_VER), and a mark from before
   that (no rv) is read on the old numbering and mapped up with rkMark1, the same shift ACH_V1_RANK uses. Without this
   a line already posted would be drawn as a different rank, with another rank's border, for the thirty days it is
   kept. Any later change to the middle of the ladder must raise RK_MARK_VER and map the versions before it here. */
function rkMarkIdx(rk,rv){
  if(!Number.isInteger(rk)||rk<0)return 0;
  const i=rv>=RK_MARK_VER?rk:rkMark1(rk);
  return Math.min(ACH_RANKS.length-1,Math.max(0,i));
}
NORM_HOOKS.push((n,d)=>{
  if(d&&d.rkv>=ACH_RANKS_VER){n.rkv=ACH_RANKS_VER;if(Number.isInteger(d.rkh)&&d.rkh>0)n.rkh=Math.min(ACH_RANKS_V1.length-1,d.rkh);else delete n.rkh;}
  else{delete n.rkv;delete n.rkh;}
});
/* the first save under the new ladder writes down the rank held on the old one */
COMMIT_HOOKS.push(n=>{if(n&&n.name&&!n.npc&&!(n.rkv>=ACH_RANKS_VER)){const f=achIdxV1(achPoints(n));if(f>0)n.rkh=f;else delete n.rkh;n.rkv=ACH_RANKS_VER;}return [];});
/* what a record has met but not yet recorded */
function achEvalNew(n,id,now){
  const x=achCtx(n,id,now,id===myId()),had=(n&&n.ach)||{},out=[];
  for(const a of ACH){if(had[a.id]||!achOn(a))continue;if(achMet(achVal(a,x)))out.push(a);}
  return out;
}
const achQ=s=>'‘'+s+'’';
const achTierWord=t=>ACH_TIER[t].n.toLowerCase();
function achUnlockWords(u){const U=UNLOCKS[u];if(!U)return '';const nm=U.n;if(U.k==='charge'&&achTwin(u))return `the ${nm} charge for the arms and flag emblem`;return {title:`the title ‘${nm}’`,frame:`the ${nm} flag frame`,pattern:`the ${nm} banner pattern`,charge:`the ${nm} charge for the arms`,tinct:`${nm}, a tincture for the arms`,emblem:`the ${nm} flag emblem`,accent:`the ${nm} accent colour`,stamp:`the ${nm} decision stamp`,fpat:`the ${nm} flag pattern`,border:`the ${nm.replace(/^The /,'')} card border`}[U.k]||nm;}

/* ───────── earning: in commit() ───────── */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  const fresh=!n.ach||typeof n.ach!=='object',quiet=fresh&&!!(old&&old.name);
  const before=fresh?0:achPoints(n);
  const got=achEvalNew(fresh?Object.assign({},n,{ach:{}}):n,myId(),now);
  n.ach=Object.assign({},fresh?{}:n.ach);
  for(const a of got)n.ach[a.id]=now;
  if(!got.length)return [];
  const pts=got.reduce((s,a)=>s+ACH_TIER[a.t].p,0),after=before+pts,r0=achRankOf(n,before),r1=achRankOf(n,after);
  if(quiet)return [{links:rewardRefs('achievement',got),m:`The honours office has caught up with your record: ${got.length} ${got.length===1?'achievement':'achievements'} already earned, worth ${fmt0(pts)} prestige. See the Achievements page.`}];
  const ul=got.flatMap(achUs).map(achUnlockWords).concat(Object.entries(ACH_PRESTIGE).filter(([u,t])=>{const k=ID_BD.findIndex(q=>q[0]===u);return k>0?k>r0.i&&k<=r1.i:before<t&&after>=t;}).map(([u])=>achUnlockWords(u))).filter(Boolean);
  const best=got.slice().sort((a,b)=>ACH_TIER[b.t].p-ACH_TIER[a.t].p);
  let txt=got.length===1?`Achievement earned: ${achQ(got[0].n)} (${achTierWord(got[0].t)}, ${pts} prestige).`:got.length<=3?`${got.length} achievements earned: ${list(got.map(a=>achQ(a.n)))} (+${pts} prestige).`:`${got.length} achievements earned, among them ${list(best.slice(0,2).map(a=>achQ(a.n)))} (+${fmt0(pts)} prestige).`;
  if(ul.length)txt+=` Unlocked: ${ul.length<=3?list(ul):ul.slice(0,2).join(', ')+' and '+(ul.length-2)+' more'}.`;
  {const lc=got.reduce((s,a)=>s+achLc(a),0);if(lc)txt+=got.length===1?` It pays ${lc} land credits.`:` Between them they pay ${lc} land credits.`;}
  if(r1.i>r0.i){const k=r1.i-r0.i;try{const st=stockNow(n,now);for(const r in RANK_GIFT)st[r]=stockLimit(n,r,num0(st[r])+RANK_GIFT[r]*k,st[r]);n.stock=roundStock(st);n.stockAt=now;}catch(e){}
    txt+=` Your rank is now ${r1.name}, worth ${k*ACH_RANK_CREDITS} land credits, ${k*RANK_GIFT.iron} iron and ${k*RANK_GIFT.goods} goods.`;}
  /* and the next step, every time (5 Dec 2026): Bronze to Gold toasts said only the prestige, never what it leads to */
  {const nx=r1.next,togo=nx?nx.at-after:0;if(nx&&togo>0)txt+=r1.i>r0.i?` Next: ${nx.name}, ${fmt0(togo)} prestige away.`:` ${fmt0(togo)} more prestige to ${nx.name}, which brings ${hrRankWords()}.`;}
  return [{m:txt,links:rewardRefs('achievement',got)}];
});
/* An achievement this build does not know (a newer build's) is kept as it was, never counted or shown here
   (achEarnedIds and every walker skip it): an older tab dropped Eternia's new Claims Commissioner, and the land credits
   it pays, when it saved on 13 Nov 2026. ACH_KEEP_EXTRA bounds how many such ids a record can carry. */
const ACH_KEEP_EXTRA=400,ACH_ID_RE=/^[a-z0-9][a-z0-9-]{0,47}$/;
NORM_HOOKS.push((n,d)=>{
  const a=d&&d.ach;if(!a||typeof a!=='object'||Array.isArray(a))return;
  const o={},lim=Date.now()+DAY,keys=Object.keys(a).slice(0,5000),ok=t=>typeof t==='number'&&isFinite(t)&&t>0;let k=0,x=0;
  /* the known ones first, so unknown ones can never push one out */
  for(const id of keys){if(!ACH_BY_ID[id]||k>=ACH.length||!ok(a[id]))continue;o[id]=Math.min(a[id],lim);k++;}
  for(const id of keys){if(ACH_BY_ID[id]||x>=ACH_KEEP_EXTRA||!ACH_ID_RE.test(id)||!ok(a[id]))continue;o[id]=Math.min(a[id],lim);x++;}
  n.ach=o;
});

/* groups of achievements recorded together (one commit), newest first */
function achGroups(n,since){
  const by=new Map();for(const id of achEarnedIds(n)){const t=n.ach[id];if(t<since)continue;if(!by.has(t))by.set(t,[]);by.get(t).push(ACH_BY_ID[id]);}
  return [...by.entries()].sort((a,b)=>b[0]-a[0]).map(([t,as])=>({t,as:as.sort((a,b)=>ACH_TIER[b.t].p-ACH_TIER[a.t].p)}));
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||!n.ach)return [];
  const all=achGroups(n,0),out=[];let cum=achPoints(n);
  for(const g of all){const pts=g.as.reduce((s,a)=>s+ACH_TIER[a.t].p,0),r1=achRankOf(n,cum),r0=achRankOf(n,cum-pts);cum-=pts;
    if(now-g.t>30*DAY||out.length>=10)continue;
    const nm=a=>a.sec?'a secret achievement':achQ(a.n);
    let txt=g.as.length===1?`Achievement earned: ${nm(g.as[0])} (${achTierWord(g.as[0].t)}, ${pts} prestige).`:g.as.length<=3?`Achievements earned: ${list(g.as.map(nm))} (+${pts} prestige).`:`${g.as.length} achievements recorded, worth ${fmt0(pts)} prestige, among them ${nm(g.as[0])}.`;
    if(r1.i>r0.i)txt+=` Your rank rose to ${r1.name}.`;
    out.push({t:g.t,k:'ach',kl:'Honours',txt,go:'achievements',links:rewardRefs('achievement',g.as).concat(g.as.flatMap(achUs).filter(u=>UNLOCKS[u]).map(u=>({kind:'unlock',id:u})))});}
  return out;
});
HAP_SOURCES.push((x,now)=>{
  const n=x&&x.n;if(!n||!n.ach)return [];
  const out=[],nm=nationLink(x.id,n.name,x.me);
  for(const g of achGroups(n,now-30*DAY)){
    const big=g.as.filter(a=>a.t==='g'||a.t==='p');if(!big.length)continue;
    const w=a=>a.sec?'a secret '+achTierWord(a.t)+' achievement':`the ${achTierWord(a.t)} achievement ${esc(achQ(a.n))}`;
    out.push({t:g.t,txt:big.length===1?`${nm} earned ${w(big[0])}.`:big.length===2?`${nm} earned ${w(big[0])} and ${w(big[1])}.`:`${nm} earned ${big.length} gold and platinum achievements, among them ${w(big[0])}.`});
    if(out.length>=6)break;
  }
  return out;
});

/* ───────── rewards ───────── */
UNLOCK_SOURCES.push({
  earned:n=>{const out=[];if(!n||!n.ach)return out;for(const id of achEarnedIds(n)){const a=ACH_BY_ID[id];if(a.u){out.push(a.u);const tw=achTwin(a.u);if(tw)out.push(tw);}if(a.us)for(const u of a.us)out.push(u);}const p=achPoints(n);for(const [u,t] of Object.entries(ACH_PRESTIGE))if(p>=t)out.push(u);
    /* and the border of every rank held, also one kept from before the ladder was stretched */
    for(let i=1,rk=Math.min(ID_BD.length-1,achRankOf(n,p).i);i<=rk;i++)if(!out.includes(ID_BD[i][0]))out.push(ID_BD[i][0]);return out;},
  how:u=>{const a=ACH_BY_U[u];if(a)return a.old?`It came with the ${achTierWord(a.t)} achievement ${achQ(a.n)}, which can no longer be earned.`:`Earn the ${achTierWord(a.t)} achievement ${achQ(a.n)}.`;const t=ACH_PRESTIGE[u];if(t!=null){const r=ACH_RANKS.find(q=>q[0]===t);return `Reach ${fmt0(t)} prestige${r?`, the rank of ${r[1]}`:''}.`;}return null;}
});

/* the Meridian Games' medal cabinet (see gamesCabinetHTML) */
Object.assign(UNLOCKS,{'a-bronze':{k:'accent',n:'Bronze',src:'games'},'a-silver':{k:'accent',n:'Silver',src:'games'},
  't-sporting':{k:'title',n:'the Sporting',src:'games'},'t-golden':{k:'title',n:'the Golden',src:'games'},'t-unbeatable':{k:'title',n:'the Unbeatable',src:'games'}});
function gamesCount(n,w){if(w==='sp'||w==='nw'){const g=n&&n.games;return (g&&+g[w])||0;}const m=(n&&n.games&&n.games.med)||{};return w==='g'?(m.g||0):(m.g||0)+(m.s||0)+(m.b||0);}
UNLOCK_SOURCES.push({earned:n=>GAMES_KEEP.filter(([,w,t])=>gamesCount(n,w)>=t).map(r=>r[0]),
  how:id=>{const r=GAMES_KEEP.find(q=>q[0]===id);return !r?null:r[1]==='sp'?`Come last in an event at the Meridian Games ${r[2]} times: the wooden spoon.`:r[1]==='nw'?`Win the Novelty Cup at the Meridian Games ${r[2]} times.`:`Win ${r[2]} ${r[1]==='g'?'gold medal':'medal'}${r[2]===1?'':'s'} at the Meridian Games.`;}});

/* ───────── drawing ───────── */
const achIco=(k,cls)=>`<span class="${cls||'ach-ico'} ai-${k}" aria-hidden="true"></span>`;
const achMedal=t=>`<span class="ach-medal at-${t}" aria-hidden="true"></span>`;
function achNum(a,r){
  const v=r.v,g=r.g,f=a.fm||'n';
  if(f==='bool')return achMet(r)?'Done':'Not yet';
  if(f==='pop')return `${fmtPop(v)} of ${fmtPopShort(g)}`;
  if(f==='yr')return `${fmt0(Math.min(v,g))} of ${fmt0(g)} ${g===1?'year':'years'}`;
  if(f==='cen')return `best ${Math.floor(Math.min(v,100))} of ${g}`;
  if(f==='low')return `lowest ${Math.ceil(100-v)}, target ${100-g}`;
  if(f==='money')return `${achMoney(v)} of ${achMoney(g)}`;
  if(f==='inc')return `${fmt0(v)} of ${fmt0(g)}`;
  if(f==='age')return `aged ${fmt0(v)}, target ${g}`;
  return `${fmt0(Math.min(v,g))} of ${fmt0(g)}`;
}
/* census bars run from the middle of the scale (50) to the target, an age from 40 */
function achPct(a,r){const f=a.fm==='cen'||a.fm==='low'?(r.v-50)/(r.g-50):a.fm==='age'?(r.v-40)/(r.g-40):r.v/r.g;return clamp((f||0)*100,0,100);}

/* a whole nation's standing, as one object */
function achState(x){
  const n=x.n,c=achCtx(n,x.id,Date.now(),!!x.me),e=(n&&n.ach)||{},rows=[];
  const dry=x.me&&!n.ach?new Set(achEvalNew(n,x.id,c.now).map(a=>a.id)):null;
  /* an old achievement (a.old: one whose deeds can no longer be done, such as the retired flag competition's) is listed
     only for a nation that holds it */
  for(const a of ACH){if(!achOn(a))continue;const r=achVal(a,c),on=!!e[a.id]||!!(dry&&dry.has(a.id));if(a.old&&!on)continue;rows.push({a,r,on,t:e[a.id]||0,due:!on&&!!x.me&&achMet(r)});}
  const pts=achPoints(n);
  return {rows,pts,rank:achRankOf(n,pts),earned:rows.filter(q=>q.on).length,pending:!!dry};
}
/* kept for each record while it, the region's records, the Assembly's, the player's own, the achievements' goals and
   the minute stay (Nation page speed, 30 Nov 2026): the Nation page's Honours asked for every achievement in the game on
   every draw. Callers sort and filter copies, never the rows themselves. */
function achGoalSig(){let g=ACH.length;for(let i=0;i<ACH.length;i++)g=(g*31+Math.round((+ACH[i].g||0)*1000))%2147483647;return g;}
achState=(f=>{const M=new WeakMap();return function(x){
  const n=x&&x.n;if(!n||typeof n!=='object')return f.apply(this,arguments);
  const k=String(x.id||'')+'|'+(x.me?1:0)+'|'+Math.floor(Date.now()/60000)+'|'+(n.updatedAt||0)+'|'+achGoalSig(),m=M.get(n);
  if(m&&m.k===k&&m.w===S.world&&m.c===S.civic&&m.s===S.nation)return m.v;
  const v=f.apply(this,arguments);M.set(n,{k,w:S.world,c:S.civic,s:S.nation,v});return v;};})(achState);
function achRarity(){
  const pl=allNations().filter(y=>!y.npc),cnt={};
  for(const y of pl)for(const id of achEarnedIds(y.n))cnt[id]=(cnt[id]||0)+1;
  return {cnt,players:pl.length};
}
/* ───────── what an honour pays: one set of reward chips (5 December 2026) ───────── */
/* The page told what an achievement or a rank pays in several ways and left parts out: Bronze to Gold cards showed a bare
   number, and the ranks list and the next rank named land credits and designs but never the iron and goods every rank
   brings (only the toast and Help did). Every reward is now drawn as one kind of chip: prestige, land credits, iron,
   goods, a card border or a design, on the cards, the Next up strip, the next rank, the ranks list and the box that
   says how honours pay. */
const HR_SVG=d=>`<svg class="hr-i" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const HR_ICO={pr:'<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',land:'<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/>',
  bd:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><rect x="7" y="8.5" width="10" height="7" rx="1"/>',des:'<path d="M15 4.5l4.5 4.5L9.5 19H5v-4.5z"/><path d="M12.8 6.7l4.5 4.5"/>',up:'<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>'};
function hrIco(k){return (k==='iron'||k==='goods')&&STK_ICON[k]?`<span class="hr-i hr-ri stk-${k}" aria-hidden="true">${STK_ICON[k]}</span>`:HR_SVG(HR_ICO[k]||HR_ICO.des);}
function hrLand(k){return `${fmt0(k)} land ${k===1?'credit':'credits'}`;}
/* a design's name for a chip: "Ring of stars flag frame", "Title ‘the Venerable’" */
function hrWords(u){
  const U=UNLOCKS[u]||{};let w=String(achUnlockWords(u)||'').replace(/^the /,'');
  /* a kind achUnlockWords has no words for comes back as the bare name ("Marbled"): say what it is */
  if(w&&w===U.n){const k=HR_KW[U.k]||(typeof TUT_KW==='object'&&TUT_KW[U.k])||'design';w+=` (${k})`;}
  return w.charAt(0).toUpperCase()+w.slice(1);
}
const HR_KW={paper:'letter paper',seal:'wax seal for letters',sign:'signature for letters',card:'card design'};
function hrChips(items,cls,label){const it=(items||[]).filter(Boolean);if(!it.length)return '';
  return `<ul class="hr-chips${cls?' '+cls:''}"${label?` aria-label="${esc(label)}"`:''}>${it.map(([k,t])=>`<li class="hr-c hr-${k}">${hrIco(k)}<span>${esc(t)}</span></li>`).join('')}</ul>`;}
/* what one achievement pays */
function hrAchGives(a){const T=ACH_TIER[a.t],lc=achLc(a),o=[['pr',`${fmt0(T.p)} prestige`]];if(lc)o.push(['land',hrLand(lc)]);return o;}
/* designs reached on the way to rank i: those of ACH_PRESTIGE (borders apart) and HR_EXTRA, at more prestige than the
   rank below needs and no more than rank i needs */
const HR_EXTRA={'p-aurora':1000};
function hrRankDesigns(i){
  if(i<1||!ACH_RANKS[i])return [];const lo=ACH_RANKS[i-1][0],hi=ACH_RANKS[i][0],bd=new Set(ID_BD.map(b=>b[0])),o=[];
  for(const [u,t] of Object.entries(ACH_PRESTIGE).concat(Object.entries(HR_EXTRA)))if(t>lo&&t<=hi&&!bd.has(u)&&UNLOCKS[u])o.push(u);
  return o;
}
/* what rank i pays, or the k ranks up to and including it, as chips */
function hrRankGives(i,k){
  k=Math.max(1,k|0);if(!(i>=1)||!ACH_RANKS[i])return [];
  const o=[['land',hrLand(ACH_RANK_CREDITS*k)],['iron',`${fmt0(RANK_GIFT.iron*k)} iron`],['goods',`${fmt0(RANK_GIFT.goods*k)} goods`]];
  for(let j=Math.max(1,i-k+1);j<=i;j++){if(ID_BD[j])o.push(['bd',hrWords(ID_BD[j][0])]);for(const u of hrRankDesigns(j))o.push(['des',hrWords(u)]);}
  return o;
}
/* what the k ranks up to rank i pay, in a line: "10 land credits, 15 iron, 15 goods, a new card border and 3 designs" */
function hrRankLine(i,k){
  k=Math.max(1,k|0);let d=0;for(let j=Math.max(1,i-k+1);j<=i;j++)d+=hrRankDesigns(j).length;
  const bd=k>1?`${k} new card borders`:'a new card border';
  return `${hrLand(ACH_RANK_CREDITS*k)}, ${fmt0(RANK_GIFT.iron*k)} iron, ${fmt0(RANK_GIFT.goods*k)} goods${d?`, ${bd} and ${d===1?'a design':d+' designs'}`:` and ${bd}`}`;
}
/* the same in words, for a toast: "10 land credits, 15 iron, 15 goods and a new card border" */
function hrRankWords(){return `${hrLand(ACH_RANK_CREDITS)}, ${fmt0(RANK_GIFT.iron)} iron, ${fmt0(RANK_GIFT.goods)} goods and a new card border`;}
/* the rank `add` more prestige would bring the reader to, if it is above the one held: {r, k ranks up} */
function hrRankUp(ctx,add){
  if(!ctx||!ctx.me||!ctx.n||!ctx.rk||!ctx.rk.next)return null;
  const after=(+ctx.pts||0)+add;if(after<ctx.rk.next.at)return null;
  const r=achRankOf(ctx.n,after),k=r.i-ctx.rk.i;return k>0?{r,k}:null;
}
/* does this achievement unlock a design (its own, or a whole office in Redecorate)? */
const hrDesign=a=>achUs(a).some(u=>UNLOCKS[u])||!!(a.ofs&&typeof OFC_SET_NAME==='object'&&OFC_SET_NAME[a.ofs]);
/* the box at the top of the page: achievements give prestige, prestige makes rank, every rank pays */
function hrHow(){
  const T=['b','s','g','p','x','o'],first=ACH_RANKS[0][1],last=ACH_RANKS[ACH_RANKS.length-1][1];
  return `<section class="hr-how" aria-labelledby="hr-how-h"><h2 class="hr-how-h" id="hr-how-h">How honours pay</h2><ol class="hr-steps">
    <li><p class="hr-st"><span class="hr-n" aria-hidden="true">1</span>Achievements give prestige</p>
      <table class="hr-tt"><thead><tr><th scope="col">Tier</th><th scope="col" class="num">Prestige</th><th scope="col" class="num">Land credits</th></tr></thead><tbody>${T.map(t=>`<tr class="at-${t}"><th scope="row">${achMedal(t)}${ACH_TIER[t].n}</th><td class="num">${fmt0(ACH_TIER[t].p)}</td><td class="num">${ACH_TIER_LC[t]?'+'+ACH_TIER_LC[t]:'<span class="hr-none" aria-hidden="true">–</span><span class="u-sr">none</span>'}</td></tr>`).join('')}</tbody></table></li>
    <li><p class="hr-st"><span class="hr-n" aria-hidden="true">2</span>Prestige raises your rank</p><p class="hint">${ACH_RANKS.length} ranks, from ${esc(first)} to ${esc(last)}. Each needs a little more prestige than the one before.</p></li>
    <li><p class="hr-st"><span class="hr-n" aria-hidden="true">3</span>Every new rank pays</p>${hrChips([['land',hrLand(ACH_RANK_CREDITS)],['iron',`${fmt0(RANK_GIFT.iron)} iron`],['goods',`${fmt0(RANK_GIFT.goods)} goods`],['bd','A new card border']],'hr-sm')}
      <p class="hint">A few ranks also bring a title or a design. Beyond these rewards, prestige adds no strength to your economy or your armies.</p></li></ol></section>`;
}
/* the map's land box: honours pay land credits too, so the nearest of them is named beside the next credit from population */
function hrLandSoon(n){
  try{
    if(!n||n.npc||!n.name)return '';
    const st=achState({id:myId(),n,me:true}),rk=st.rank,bits=[];
    if(rk.next&&rk.next.at>st.pts)bits.push(`<b>${fmt0(rk.next.at-st.pts)}</b> prestige to the rank of <a href="#achievements">${esc(rk.next.name)}</a> (${hrLand(ACH_RANK_CREDITS)})`);
    let best=null;for(const q of st.rows){const lc=achLc(q.a);if(!lc||q.on||q.a.sec)continue;const p=q.due?100:achPct(q.a,q.r);if(p>0&&(!best||p>best.p))best={q,p,lc};}
    if(best)bits.push(`the ${ACH_TIER[best.q.a.t].n} achievement <a href="#achievements/${esc(best.q.a.id)}">${esc(achQ(best.q.a.n))}</a> (${hrLand(best.lc)}, ${best.q.due?'done, recorded at your next decision':Math.floor(best.p)+'% done'})`);
    return bits.length?` <span class="hr-soon">Honours pay land credits too: ${bits.join(', or ')}.</span>`:'';
  }catch(e){return '';}
}
function achCard(q,ctx){
  const {a,r,on,t,due}=q,hide=a.sec&&!on,mine=ctx.mine,vis=!ctx.me;
  const hideMine=vis&&a.sec&&on&&!(mine&&mine[a.id]);
  const nm=hide||hideMine?(a.t==='o'?'Obsidian (?)':'Secret achievement'):a.n;
  const ds=hide?`<p class="ach-d ach-hint">${esc(a.sec)}</p>`:hideMine?`<p class="ach-d ach-hint">${esc(a.sec)} Earn it yourself to see what it is.</p>`:`<p class="ach-d">${esc(a.d)}</p>`;
  let prog='';
  if(!hide&&!hideMine){
    if(r.parts&&!on)prog=`<ul class="ach-parts">${r.parts.map(([l,ok])=>`<li class="${ok?'ok':''}"><span class="ach-tick" aria-hidden="true">${ok?'✓':''}</span>${esc(l)}</li>`).join('')}</ul>`;
    else if(!on&&a.fm!=='bool')prog=`<div class="ach-prog"><span class="bar" role="img" aria-label="${Math.round(achPct(a,r))}% done"><i style="width:${achPct(a,r).toFixed(1)}%"></i></span><span class="ach-nums">${esc(achNum(a,r))}</span></div>`;
  }
  const meta=[];
  if(on)meta.push(t?`<b>✓ Earned ${fmtDate(t)}</b>`:'<b>✓ Earned</b> and recorded at the next save');
  else if(due&&!hide)meta.push('<b class="due">✓ Done</b>, to be recorded at your next decision');
  else if(!hide&&a.fm==='bool')meta.push('Not yet');
  if(ctx.players>1){const h=ctx.rar[a.id]||0;meta.push(h?`Held by ${h} of ${ctx.players} player nations`:`No player nation holds it yet`);}
  if(a.mp&&!on&&!hide)meta.push('Needs another player nation');
  const rw=hide?'':achUs(a).filter(u=>UNLOCKS[u]).map(u=>`<p class="ach-rw">${on?'Reward':'Unlocks'}: ${esc(achUnlockWords(u))}${ctx.me?` <button class="linkish small" ${/^pp/.test(UNLOCKS[u].k)?'data-act="go" data-v="passport"':`data-act="cz-show" data-id="${esc(u)}"`}>${(/^pp/.test(UNLOCKS[u].k)?['Use it on the Passport page','See it on the Passport page']:UNLOCKS[u].k==='accent'?['Use it in Settings','See it in Settings']:['Use it on the Customise page','See it on the Customise page'])[on?0:1]}</button>`:''}</p>`).join('');
  /* what it pays, in chips, and the rank it would bring the reader to (5 Dec 2026) */
  const gv=`<div class="hr-gv"><span class="hr-l">${on?'Gave':'Gives'}</span>${hrChips(hrAchGives(a),'hr-sm')}</div>`;
  const up=on?null:hrRankUp(ctx,ACH_TIER[a.t].p);
  /* one line, not a list: near a rank almost every card would carry it, and the next rank above lists it all in chips */
  const upH=up?`<p class="hr-rk">${HR_SVG(HR_ICO.up)}<span>${due?'Recorded at your next decision, this takes you':'Earning this takes you'}${up.k>1?` up ${up.k} ranks,`:''} to <b>${esc(up.r.name)}</b>: ${esc(hrRankLine(up.r.i,up.k))}.</span></p>`:'';
  return `<article id="ach-${a.id}" tabindex="-1" class="ach-card at-${a.t}${on?' on':''}${hide||hideMine?' sec':''}" aria-label="${esc(nm)}${on?', earned':''}">
    <div class="ach-badge ai-${hide||hideMine?'lock':a.c}" aria-hidden="true"></div>
    <div class="ach-main"><div class="ach-top"><h3 class="ach-n">${esc(nm)}</h3><span class="ach-tier">${achMedal(a.t)}${ACH_TIER[a.t].n}</span></div>
    ${ds}${prog}${gv}${upH}${meta.length?`<p class="ach-meta">${meta.join(' · ')}</p>`:''}${rw}</div></article>`;
}
function achMiniCard(q,kind,ctx){
  const {a,r,on,t}=q,up=kind==='next'?hrRankUp(ctx,ACH_TIER[a.t].p):null;
  return `<li class="ach-mini at-${a.t}${on?' on':''}"><div class="ach-mini-h">${achMedal(a.t)}<b>${esc(a.n)}</b></div>
    ${hrChips(hrAchGives(a).concat(up?[['up',`Takes you to ${up.r.name}`]]:[]),'hr-sm hr-xs',on?'Gave':'Gives')}
    ${kind==='next'?`<p class="ach-mini-d">${esc(a.d)}</p><div class="ach-prog"><span class="bar"><i style="width:${achPct(a,r).toFixed(1)}%"></i></span><span class="ach-nums">${r.parts?`${r.v} of ${r.g} conditions`:esc(achNum(a,r))}</span></div>`:`<p class="ach-mini-d">${esc(ACH_CAT[a.c])} · ${t?fmtDate(t):'at the next save'}</p>`}</li>`;
}
let achLadderRows=()=>'';
/* filled on the summary's click (so the rows are there the moment it opens; toggle fires a task later) and on toggle
   (an open fold restored by uxDetails, or opened from the keyboard) */
const achLadderFill=d=>{const ol=d&&d.querySelector('ol[data-lazy]');if(ol){ol.innerHTML=achLadderRows();ol.removeAttribute('data-lazy');}};
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.ach-ladder>summary');if(s)achLadderFill(s.parentElement);},true);
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.open&&d.classList&&d.classList.contains('ach-ladder'))achLadderFill(d);},true);
/* The ranks list opens around the rank held (5 Dec 2026): HR_BELOW ranks under it and HR_ABOVE over it, the rest
   behind "Show all", which S.hrAll remembers. Every row is still drawn (hidden ones by CSS), so a border opened from
   the list, or stepped to in its dialog, always has its row. Each row lists all its rank pays, iron and goods included. */
const HR_BELOW=2,HR_ABOVE=5;
const hrFar=(i,held)=>i<held-HR_BELOW||i>held+HR_ABOVE;
function achLadder(pts,held,me){
  /* the ladder (every rank with its border swatch, ~1,500 elements) is only built when the fold is opened */
  achLadderRows=()=>ACH_RANKS.map(([at,nm,bl],i)=>{const cur=i===held;return `<li class="${pts>=at||i<=held?'done':''}${cur?' hr-cur':''}${hrFar(i,held)?' hr-far':''}"${cur?' aria-current="true"':''}><span class="num">${fmt0(at)}</span><span><b>${esc(nm)}</b>${cur?` <span class="hr-you">${me===false?'Their rank':'Your rank'}</span>`:''} <span class="hint">${esc(bl)}</span>${hrChips(hrRankGives(i),'hr-sm',i?'This rank pays':'')}</span>${(k=>`<button type="button" class="bdz-btn" data-act="bd-zoom" data-i="${k}" title="See this border larger" aria-label="See the ${esc(ID_BD[k][1])} border larger">${idBdSwatch(k)}</button>`)(Math.min(i,ID_BD.length-1))}</li>`;}).join('');
  const far=ACH_RANKS.some((_,i)=>hrFar(i,held)),all=!far||!!S.hrAll,w=me===false?'theirs':'yours';
  return `<details class="ach-ladder"><summary>All ranks and prestige rewards</summary><p class="hint ach-ladder-tip">Select a border to see it larger.</p><ol data-lazy="1"${all?'':' class="hr-win"'}></ol>${far?`<button type="button" class="linkish small hr-all" data-act="hr-ladder-all" data-w="${w}" aria-expanded="${all}">${hrAllLabel(all,w)}</button>`:''}</details>`;
}
const hrAllLabel=(all,w)=>all?`Show only the ranks near ${w}`:`Show all ${ACH_RANKS.length} ranks`;
/* "Show all": the list and the button change in place, so the fold stays open where it is */
function hrLadderAll(d,on){
  const ol=d&&d.querySelector('ol'),b=d&&d.querySelector('[data-act="hr-ladder-all"]');if(!ol)return;
  S.hrAll=on==null?!S.hrAll:!!on;ol.classList.toggle('hr-win',!S.hrAll);
  if(b){b.setAttribute('aria-expanded',String(S.hrAll));b.textContent=hrAllLabel(S.hrAll,b.dataset.w||'yours');}
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="hr-ladder-all"]');if(b)hrLadderAll(b.closest('.ach-ladder'));});
function achLeaders(cur){
  const pl=allNations().filter(y=>!y.npc).map(y=>({y,p:achPoints(y.n),c:achEarnedIds(y.n).length})).sort((a,b)=>b.p-a.p||b.c-a.c||(a.y.n.name<b.y.n.name?-1:1));
  return `<ol class="ach-lb">${pl.map((q,i)=>`<li class="${q.y.me?'me':''}${q.y.id===cur?' cur':''}"><span class="ach-lb-i num">${i+1}</span><span class="ach-lb-n"><span class="mflag">${flagSVG(q.y.n.flag,'Flag of '+q.y.n.name)}</span><span>${nationLink(q.y.id,q.y.n.name,q.y.me)}<span class="ach-lb-r">${esc(achRankOf(q.y.n,q.p).name)} · ${q.c} ${q.c===1?'achievement':'achievements'}</span></span></span><span class="ach-lb-p num">${fmt0(q.p)}</span></li>`).join('')}</ol>${pl.length<2?`<p class="hint" style="margin-top:8px">Other players’ nations join this table when you play in the shared region.</p>`:''}`;
}
/* The register fills in after the page shows (2026-11-23). "Everything" lists every achievement's card, about 11,000
   elements, and each visit to the page built them all before it could show: a third of a second on a phone. The page
   now shows with its first groups' cards and the other groups' headings, and the rest are drawn one group at a time in
   idle moments as the reader comes near them (achFillNext), each exactly as the page itself draws it, so the next
   drawing finds nothing to change. A group once drawn stays drawn while the reader stays on the page with the same
   register, category and filter (ACHF.done); printing draws the rest at once, and so does the browser's own search
   (Ctrl+F).
   Near means within a screen and a half (22 Dec 2026). Until then the rest followed at once whether anyone scrolled or
   not: 25,000 elements and about a second's work on a PC at every visit. A group not drawn yet keeps the place in the
   page of one the browser skips (.ach-group's contain-intrinsic-size), so the page scrolls as it did. */
const ACH_FILL_FIRST=24;
const ACHF={sig:'',done:new Set(),todo:new Map(),job:0,io:null};
function achFillOne(el){
  el=el||document.querySelector('#main [data-ach-fill]');if(!el)return false;
  const k=el.dataset.achFill,f=ACHF.todo.get(k),grid=el.querySelector(':scope>.ach-grid');
  if(f&&grid){grid.innerHTML=f();ACHF.done.add(k);ACHF.todo.delete(k);}el.removeAttribute('data-ach-fill');return true;
}
const achFillLeft=()=>[...document.querySelectorAll('#main [data-ach-fill]')];
function achFillNext(){ACHF.job=0;const el=achFillLeft().find(x=>x._achNear);if(!el)return;if(ACHF.io)ACHF.io.unobserve(el);achFillOne(el);achFillJob();}
function achFillJob(){if(ACHF.job||!achFillLeft().some(x=>x._achNear))return;ACHF.job=window.requestIdleCallback?requestIdleCallback(achFillNext,{timeout:300}):setTimeout(achFillNext,30);}
/* after each drawing of the page: watch the groups still to draw (each afresh, since a drawing may keep an element and
   empty it, and the observer speaks only of a change). Without an observer all of them count as near, as before */
function achFillSoon(){
  const left=achFillLeft();if(ACHF.io)ACHF.io.disconnect();if(!left.length)return;
  if(typeof IntersectionObserver!=='function'){for(const el of left)el._achNear=true;achFillJob();return;}
  if(!ACHF.io)ACHF.io=new IntersectionObserver(es=>{for(const e of es)e.target._achNear=e.isIntersecting;achFillJob();},{rootMargin:'150% 0px'});
  for(const el of left){el._achNear=false;ACHF.io.observe(el);}
}
/* the rest at once: for printing, and for a jump to a card not drawn yet (uxJump: search, an unlock's link) */
function achFillAll(){while(achFillOne());}
window.addEventListener('beforeprint',achFillAll);
document.addEventListener('keydown',e=>{if((e.key==='F3'||(e.ctrlKey||e.metaKey)&&!e.altKey&&/^f$/i.test(e.key))&&document.querySelector('#main [data-ach-fill]'))achFillAll();},{capture:true,passive:true});

/* ───────── the Achievements page ───────── */
VIEWS_EXT.achievements=now=>{
  if(!S.nation)return '';
  let x={id:myId(),n:S.nation,me:true};
  if(S.achFor&&S.achFor!==myId()){const y=findNation(S.achFor);if(!y||y.npc)S.achFor=null;else x=y;}
  if(x.me&&!S.nation.ach&&!S.achBoot){S.achBoot=true;setTimeout(()=>{if(S.nation&&!S.nation.ach){commit(clone(S.nation));render();}},0);}
  const st=achState(x),rar=achRarity(),mine=x.me?null:(S.nation.ach||{}),rows=st.rows;
  const cat=ACH_CAT[S.achCat]&&rows.some(q=>q.a.c===S.achCat)?S.achCat:'all',F=['all','earned','prog','locked','land','design'].includes(S.achF)?S.achF:'all';
  const kindOf=q=>q.on?'earned':(q.a.sec||achPct(q.a,q.r)<=0)?'locked':'prog';
  /* two filters by reward (5 Dec 2026): the achievements that pay land credits, and those that unlock a design (never a
     secret one not yet earned, whose reward stays hidden) */
  const payLand=q=>!!achLc(q.a),payDes=q=>hrDesign(q.a)&&!(q.a.sec&&!q.on);
  const inCat=rows.filter(q=>cat==='all'||q.a.c===cat),cnt={all:inCat.length,earned:0,prog:0,locked:0,land:0,design:0};for(const q of inCat){cnt[kindOf(q)]++;if(payLand(q))cnt.land++;if(payDes(q))cnt.design++;}
  const shown=inCat.filter(q=>F==='all'||(F==='land'?payLand(q):F==='design'?payDes(q):kindOf(q)===F));
  const tiers=['b','s','g','p','x','o'].map(t=>{const all=rows.filter(q=>q.a.t===t);return `<li>${achMedal(t)}<span>${ACH_TIER[t].n}</span><b class="num">${all.filter(q=>q.on).length}<span> / ${all.length}</span></b></li>`;}).join('');
  const rk=st.rank,unl=Object.keys(UNLOCKS).filter(u=>UNLOCKS[u].src==='ach'||UNLOCKS[u].src==='prestige'),have=x.me?unlocksOf(x.n):null;
  const nm=esc(x.n.name),pctAll=rows.length?st.earned/rows.length*100:0;
  /* the header says what the register is; the box under it (hrHow) says how it pays, which the header once tried to
     say in one long sentence (5 Dec 2026) */
  const head=`<header class="vh"><p class="eyebrow">${x.me?'The Honours Register':'Honours register of '+nm}</p><h1>${x.me?'Achievements':nm}</h1><p>${x.me?`Every decision, war, treaty and odd little law goes on the record, and the record is kept by people who notice things. ${rows.length} achievements in ${new Set(rows.map(q=>q.a.c)).size} categories, a few of them secret.`:`Read-only. ${nm} has earned ${st.earned} of ${rows.length} achievements.`}</p></header>
    ${x.me?hrHow():`<div class="row" style="margin:-8px 0 22px"><button class="btn ghost" data-act="visit" data-id="${esc(x.id)}">Back to ${nm}</button><button class="btn ghost" data-act="ach-mine">Your own achievements</button></div>`}`;
  /* the next rank, with all it pays and its border, which opens larger */
  const ni=rk.i+1,nk=Math.min(ni,ID_BD.length-1);
  const nextH=rk.next?`<div class="ach-next"><span class="bar"><i style="width:${rk.pct.toFixed(1)}%"></i></span><p class="hint"><b>${fmt0(rk.next.at-st.pts)}</b> to ${esc(rk.next.name)} at ${fmt0(rk.next.at)}.</p>
      <div class="hr-nx"><div class="hr-nx-t"><p class="hr-l">${esc(rk.next.name)} brings</p>${hrChips(hrRankGives(ni),'hr-sm')}</div><button type="button" class="bdz-btn" data-act="bd-zoom" data-i="${nk}" title="See this border larger" aria-label="See the ${esc(ID_BD[nk][1])} border larger">${idBdSwatch(nk)}</button></div></div>`:`<p class="hint">The top of the ladder. There is no higher rank, only more achievements.</p>`;
  const panel=`<section class="ach-head" aria-label="Prestige">
    <div class="ach-hp"><p class="eyebrow">Prestige</p><p class="ach-pp"><span class="ach-big num">${fmt0(st.pts)}</span><span class="ach-rank">${esc(rk.name)}</span></p><p class="hint">${esc(rk.blurb)}</p>
      ${nextH}
      ${achLadder(st.pts,rk.i,!!x.me)}</div>
    <div class="ach-hs"><p class="eyebrow">Achievements</p><p class="ach-pp"><span class="ach-big num">${st.earned}</span><span class="ach-of">of ${rows.length}</span></p>
      <span class="bar ach-all"><i style="width:${pctAll.toFixed(1)}%"></i></span><ul class="ach-tiers">${tiers}</ul>
      ${x.me?`<p class="hint">Rewards unlocked: <b>${unl.filter(u=>have.has(u)).length} of ${unl.length}</b>. <button class="linkish small" data-act="go" data-v="customise">Open Customise</button></p>`:''}
      ${st.pending?'<p class="hint">These are being written into the register now.</p>':''}</div></section>`;
  const next=!x.me?[]:rows.filter(q=>!q.on&&!q.due&&!q.a.sec).map(q=>({q,p:achPct(q.a,q.r)})).sort((a,b)=>b.p-a.p||ACH_TIER[a.q.a.t].p-ACH_TIER[b.q.a.t].p).slice(0,4).map(z=>z.q);
  const recent=rows.filter(q=>q.on&&!(mine&&q.a.sec&&!mine[q.a.id])).sort((a,b)=>b.t-a.t||ACH_TIER[b.a.t].p-ACH_TIER[a.a.t].p).slice(0,4);
  const ctx={me:!!x.me,mine,rar:rar.cnt,players:rar.players,n:x.n,pts:st.pts,rk};
  const strips=`<div class="ach-strips">${next.length?`<section><h2 class="lbl-h">Next up</h2><ul class="ach-strip">${next.map(q=>achMiniCard(q,'next',ctx)).join('')}</ul></section>`:''}
    ${recent.length?`<section><h2 class="lbl-h">Recently earned</h2><ul class="ach-strip">${recent.map(q=>achMiniCard(q,'recent',ctx)).join('')}</ul></section>`:''}</div>`;
  const cats=`<section class="section ach-catsec"><h2 class="h2">Categories</h2><div class="ach-cats" role="group" aria-label="Choose a category">
    <button class="ach-cat${cat==='all'?' on':''}" data-act="ach-cat" data-c="all" aria-pressed="${cat==='all'}">${achIco('all','ach-cico')}<span class="ach-cat-n">Everything</span><span class="ach-cat-c num">${st.earned}/${rows.length}</span><span class="bar"><i style="width:${pctAll.toFixed(1)}%"></i></span></button>
    ${ACH_CATS.filter(([k])=>rows.some(q=>q.a.c===k)).map(([k,l])=>{const cr=rows.filter(q=>q.a.c===k),e=cr.filter(q=>q.on).length;return `<button class="ach-cat${cat===k?' on':''}" data-act="ach-cat" data-c="${k}" aria-pressed="${cat===k}">${achIco(k,'ach-cico')}<span class="ach-cat-n">${esc(l)}</span><span class="ach-cat-c num">${e}/${cr.length}</span><span class="bar"><i style="width:${(e/cr.length*100).toFixed(1)}%"></i></span></button>`;}).join('')}</div></section>`;
  const tab=([k,l])=>`<button class="stab${F===k?' on':''}" data-act="ach-f" data-f="${k}" aria-pressed="${F===k}">${l} <span class="ach-tc num">${cnt[k]}</span></button>`;
  const tabs=`<div class="ach-fbar"><div class="stabs ach-tabs" role="group" aria-label="Filter">${[['all','All'],['earned','Earned'],['prog','In progress'],['locked','Locked']].map(tab).join('')}</div>
    <div class="stabs ach-tabs hr-rtabs" role="group" aria-label="Filter by reward"><span class="hr-l" aria-hidden="true">Rewards</span>${[['land','Pays land credits'],['design','Unlocks a design']].map(tab).join('')}</div></div>`;
  /* "Everything": the first groups at once, the others' cards as the reader comes near them (achFillNext). A page entered
     afresh, or another register or filter, starts again with only the first groups */
  const lazy=cat==='all',sig=x.id+'|'+F;
  if(!lazy)ACHF.sig='';else{if(ACHF.sig!==sig||RENDER_LAST.route!==rpRoute()){ACHF.sig=sig;ACHF.done.clear();}ACHF.todo.clear();}
  let early=0;
  const groups=(cat==='all'?ACH_CATS.map(([k])=>k):[cat]).map(k=>{const g=shown.filter(q=>q.a.c===k);if(!g.length)return '';
    const cards=()=>g.map(q=>achCard(q,ctx)).join(''),now_=!lazy||ACHF.done.has(k)||early<ACH_FILL_FIRST;
    if(lazy){if(now_){early+=g.length;ACHF.done.add(k);}else ACHF.todo.set(k,cards);}
    return `<section class="ach-group"${now_?'':` data-ach-fill="${k}"`}>${cat==='all'?`<h3 class="ach-gh">${achIco(k,'ach-gico')}${esc(ACH_CAT[k])}<span class="hint num">${rows.filter(q=>q.a.c===k&&q.on).length} of ${rows.filter(q=>q.a.c===k).length} earned</span></h3>`:''}<div class="ach-grid">${now_?cards():''}</div></section>`;}).join('');
  if(lazy&&ACHF.todo.size)setTimeout(achFillSoon,0);
  const list_=`<section class="section" id="ach-list"><h2 class="h2">${cat==='all'?'The register':esc(ACH_CAT[cat])}</h2>${tabs}${groups||`<div class="empty"><p class="empty-h">Nothing here</p><p>${F==='earned'?'None of these has been earned yet.':F==='prog'?'Nothing in this category is under way yet.':F==='land'?'Nothing in this category pays land credits: only Platinum, Prismatic and Obsidian achievements do.':F==='design'?'Nothing in this category unlocks a design.':'Everything here is either earned or under way.'}</p></div>`}</section>`;
  const lb=`<section class="section"><h2 class="h2">Prestige table</h2><p class="muted" style="margin-bottom:14px">Player nations of ${REGION}, by prestige. Computer nations do not keep a register; they consider themselves above it.</p>${achLeaders(x.id)}</section>`;
  return `${head}${panel}${strips}${cats}${list_}${lb}`;
};

/* a short summary for the Nation page and for other players' pages */
function achSummary(x,me){
  const n=x.n,st=achState(x),rk=st.rank,recent=st.rows.filter(q=>q.on).sort((a,b)=>b.t-a.t||ACH_TIER[b.a.t].p-ACH_TIER[a.a.t].p).slice(0,3),mine=me?null:(S.nation&&S.nation.ach)||{};
  const item=q=>{const hid=mine&&q.a.sec&&!mine[q.a.id];return `<li>${achMedal(q.a.t)}<span><b>${esc(hid?'A secret achievement':q.a.n)}</b><span class="hint">${esc(ACH_CAT[q.a.c])} · ${q.t?fmtDate(q.t):'at the next save'}</span></span></li>`;};
  return `<div class="ach-sum"><div class="ach-sum-n"><p class="eyebrow">Prestige</p><p class="ach-pp"><span class="ach-big num">${fmt0(st.pts)}</span><span class="ach-rank">${esc(rk.name)}</span></p><p class="hint">${st.earned} of ${st.rows.length} achievements${rk.next?` · ${fmt0(rk.next.at-st.pts)} to ${esc(rk.next.name)}`:''}</p></div>
    ${recent.length?`<ul class="ach-recent">${recent.map(item).join('')}</ul>`:`<p class="hint ach-recent">${me?'Nothing on the register yet. Decide an edict and see what follows.':'Nothing on the register yet.'}</p>`}</div>`;
}
NATION_SECTIONS.push(nvTag('honours',(x,now)=>{
  if(!x||!x.n||x.n.npc)return '';
  return `<section class="section ach-nsec"><h2 class="h2">Honours</h2>${achSummary(x,true)}<div style="margin-top:14px"><button class="btn ghost" data-act="go" data-v="achievements">All achievements</button></div></section>`;
}));
vsAdd('ach',(x,now)=>{
  if(!x||x.npc||!x.n||x.me)return '';
  return `<section class="ach-vis"><div class="rel-h"><p class="eyebrow">Honours</p><button class="linkish small" data-act="ach-visit" data-id="${esc(x.id)}">See all their achievements</button></div>${achSummary(x,false)}</section>`;
});

/* clicks on the Achievements page */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='go'||a==='visit'||a==='nt-go'){S.achFor=null;return;}
  if(a==='ach-cat'){S.achCat=el.dataset.c;render();const l=document.getElementById('ach-list');if(l&&l.getBoundingClientRect().top>window.innerHeight*0.7)l.scrollIntoView({block:'start',behavior:window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
  if(a==='ach-f'){S.achF=el.dataset.f;render();return;}
  if(a==='ach-visit'){S.achFor=el.dataset.id;S.achCat='all';S.achF='all';go('achievements');return;}
  if(a==='ach-mine'){S.achFor=null;S.achCat='all';S.achF='all';render();window.scrollTo(0,0);return;}
});

/* ───────── customisation (Round 4, C) ───────── */
/* What a nation shows the region: an epithet after its name, a frame round its flag, a pattern behind its
   banner, a coat of arms, extra flag emblems, national symbols and the stamp on enacted decisions.
   Saved in n.cz = {t,f,p,st,a,sy,u}; u lists the unlockable ids the owner held when it last saved.
   Normalize keeps only known ids of the right kind that are free or listed in u, and a page shows an
   unlockable only if its nation holds it: your own through unlocksOf now, anyone else through their saved
   u (which a forger could fake, an accepted risk). Personal display settings stay in this browser. */
const czHas=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const czU=id=>czHas(UNLOCKS,id)?UNLOCKS[id]:null;
const CZ_SHIELDS={heater:'Heater',french:'French',iberian:'Iberian',swiss:'Swiss',oval:'Cartouche',lozenge:'Lozenge',banner:'Banner',kite:'Norman kite',round:'Roundel',polish:'Polish',tudor:'Tudor',mural:'Mural',royal:'Royal crown',midnight:'Midnight Tag',scutum:'Scutum',rope:'Rope-edge',gothic:'Gothic arch',bouche:'Bouche',gable:'Stepped Gable',triumph:'Triumphal arch',zimbabwe:'Great Zimbabwe',twin:'Twin arches',triarch:'Triple arches',horse:'Horse-head',octagon:'Octagon',forked:'Forked',pelta:'Pelta',engrailed:'Engrailed',brilliant:'Brilliant'};
/* shields sold in the Shop, each with the piece that unlocks it; the same lock serves the shields earned with an
   achievement (27 November 2026: the Pelta with Shield Wall, the Engrailed shield with Town Hall Heraldry) */
const CZ_SH_SHOP={midnight:'sh-midnight',scutum:'sh-scutum',rope:'sh-rope',gable:'sh-gable',zimbabwe:'sh-zimbabwe',pelta:'sh-pelta',engrailed:'sh-engrailed'};
/* shields that open with the nation's growth: the Mural shield, its top a town wall, with five cities (kept once chosen) */
const CZ_SH_CITY={mural:5};
/* shields that came in a milestone's gift, kept once chosen: the Royal crown in the 50-player gift (n.m50), the
   Triumphal arch in the 100-nation gift's regalia (n.m100, m100Got), the Twin arches in the 200-nation gift's
   (n.m200, m200Got), the Triple arches in the 300-nation gift's (n.m300, m300Got) and the Brilliant, a cut diamond, in
   the 750-nation gift's (n.m750, m750Got) */
const CZ_SH_GIFT={royal:50,triumph:100,twin:200,triarch:300,brilliant:750};
const czShGot=(n,s)=>CZ_SH_GIFT[s]===1000?m1000Got(n):CZ_SH_GIFT[s]===750?m750Got(n):CZ_SH_GIFT[s]===300?m300Got(n):CZ_SH_GIFT[s]===200?m200Got(n):CZ_SH_GIFT[s]===100?m100Got(n):n.m50===1;
const czShOk=(n,s)=>CZ_SH_SHOP[s]?(!!n&&(czMine().has(CZ_SH_SHOP[s])||!!(cz(n).a&&cz(n).a.s===s))):CZ_SH_GIFT[s]?!!n&&(czShGot(n,s)||!!(cz(n).a&&cz(n).a.s===s)):!CZ_SH_CITY[s]||(!!n&&((n.cities||[]).length>=CZ_SH_CITY[s]||!!(cz(n).a&&cz(n).a.s===s)));
const czShHow=s=>s==='snowcap'||s==='heart'||(CZ_SH_SHOP[s]&&UNLOCKS[CZ_SH_SHOP[s]]&&UNLOCKS[CZ_SH_SHOP[s]].src==='ach')?unlockHow(CZ_SH_SHOP[s]):s==='midnight'?'Part of the Black Friday Pack in the Shop.':s==='scutum'?'Part of the Old Republic Pack in the Shop.':s==='rope'?'Part of the Age of Sail Pack in the Shop.':s==='gable'?'Part of the Tulip Mania Pack in the Shop.':s==='zimbabwe'?'Part of the African Kingdoms Pack in the Shop.':s==='hoplon'?'Part of the Spartan Pack in the Shop.':s==='linden'?'Part of the Saga Pack in the Shop.':s==='plectrum'?'Part of the Retro Pack in the Shop.':s==='tracery'?'Part of the Medieval Pack in the Shop.':s==='paperfan'?'Part of the Floating World Pack in the Shop.':s==='platter'?'Part of the State Banquet Pack in the Shop.':s==='quatrelight'?'Part of the Stained Glass Pack in the Shop.':s==='icicle'?unlockHow('sh-icicle'):CZ_SH_SHOP[s]&&UNLOCKS[CZ_SH_SHOP[s]]&&!CZ_SH_CITY[s]?unlockHow(CZ_SH_SHOP[s]):CZ_SH_GIFT[s]?`The ${CZ_SHIELDS[s]} shield was a gift to the nations that were here when Edictum reached ${CZ_SH_GIFT[s]===50?'50 players':String(CZ_SH_GIFT[s]).replace(/\B(?=(\d{3})+$)/g,',')+' nations'}.`:`Found ${CZ_SH_CITY[s]===5?'five':CZ_SH_CITY[s]} cities to use the ${CZ_SHIELDS[s]} shield.`;
const CZ_TINCT={or:['Or','#E2B13C'],argent:['Argent','#F2F1EA'],gules:['Gules','#C0282D'],azure:['Azure','#2457A6'],vert:['Vert','#23804A'],purpure:['Purpure','#743A8E'],rose:['Rose','#E07AAA'],tenne:['Tenné','#D0671F'],celeste:['Celeste','#6FA8DC'],murrey:['Murrey','#8A2846'],cendree:['Cendrée','#9EA3A8'],brunatre:['Brunâtre','#7A4A28'],carnation:['Carnation','#EDB68F'],sable:['Sable','#1E1E1E'],
  /* the furs (CZ_FUR): a ground strewn with ermine spots, vair bells or potent crutches, painted as a pattern (czFurDef),
     and neither metal nor colour, so they sit on either */
  ermine:['Ermine','#F0EFE6'],ermines:['Ermines','#2A2A2A'],erminois:['Erminois','#D9AD45'],pean:['Pean','#2B2620'],vair:['Vair','#8FA6CF'],potent:['Potent','#7F98C4'],
  lime:['Lime','#7CC93A'],turq:['Turquoise','#1FA6A0'],nuit:['Night blue','#17224D'],gilt:['Shining gold','#E6B640'],plat:['Platinum','#C3CCD6'],
  /* the colour the physicists found (the edict “Somewhere Past Green”): painted with a slow shimmer (czPgDef) */
  pgreen:['Past Green','#34B58E']};
/* Shining gold is a metal, painted with a glint that sweeps across it (czGiltDef) */
const CZ_METAL={or:1,argent:1,gilt:1,plat:1};
/* the last five are earned, four each with an achievement (UNLOCKS tn-*) and Platinum in the 200-nation gift, and kept to
   the colours freely held where they are not: a nation that does not hold one shows its free neighbour instead */
const CZ_TN_U={lime:'tn-lime',turq:'tn-turq',nuit:'tn-nuit',gilt:'tn-gilt',plat:'tn-plat',pgreen:'tn-pgreen'},CZ_TN_FB={lime:'vert',turq:'celeste',nuit:'azure',gilt:'or',plat:'argent',pgreen:'vert'};
const czTnOk=t=>!CZ_TN_U[t]||czMine().has(CZ_TN_U[t]);
const czTnKey=id=>Object.keys(CZ_TN_U).find(t=>CZ_TN_U[t]===id)||'';
/* swap any earned tincture a nation does not hold for its free neighbour (holds: id => bool) */
function czTnKeep(a,holds){if(!a)return a;const f=t=>CZ_TN_U[t]&&!holds(CZ_TN_U[t])?CZ_TN_FB[t]:t;a.t=[f(a.t[0]),f(a.t[1])];a.ct=f(a.ct);for(const k of ['ot','ct2','sut','sut2','smt','cqt','cqct','crt'])if(a[k])a[k]=f(a[k]);if(Array.isArray(a.cx))a.cx=a.cx.map(t=>t?f(t):t);return a;}
/* each fur: its ground, the colour of its spots, bells or crutches, and which they are (e ermine, v vair, p potent) */
const CZ_FUR={ermine:['#F2F1EA','#1E1E1E','e'],ermines:['#1E1E1E','#F2F1EA','e'],erminois:['#E2B13C','#1E1E1E','e'],pean:['#1E1E1E','#E2B13C','e'],vair:['#F2F1EA','#2457A6','v'],potent:['#F2F1EA','#2457A6','p']};
/* one tile of a fur, [width, height, shapes]: two ermine spots a tile; vair bells and potent crutches a row of them over a
   row set half a step along. No brackets or quotes in the shapes, so a swatch can carry them in a CSS url() as they are. */
function czFurTile(t){
  const [g,k,w]=CZ_FUR[t],q=v=>Math.round(v*100)/100;
  if(w==='e'){const spot=(x,y)=>`<circle cx="${x}" cy="${q(y-3.4)}" r="1.15"/><circle cx="${q(x-2.3)}" cy="${q(y-1.8)}" r="1.15"/><circle cx="${q(x+2.3)}" cy="${q(y-1.8)}" r="1.15"/><path d="M${x},${q(y-1.2)}C${q(x-1.4)},${q(y+1.2)} ${q(x-2.7)},${q(y+3.8)} ${q(x-2.6)},${y+6}L${q(x-1.1)},${q(y+4.6)}L${x},${q(y+6.8)}L${q(x+1.1)},${q(y+4.6)}L${q(x+2.6)},${y+6}C${q(x+2.7)},${q(y+3.8)} ${q(x+1.4)},${q(y+1.2)} ${x},${q(y-1.2)}Z"/>`;
    return [20,22,`<rect width="20" height="22" fill="${g}"/><g fill="${k}">${spot(5,6)}${spot(15,17)}</g>`];}
  const one=w==='v'?(x,y)=>`M${x},${y+10}L${x+2},${y+8}V${y+3}L${x+5},${q(y+.6)}L${x+8},${y+3}V${y+8}L${x+10},${y+10}Z`:(x,y)=>`M${x},${y+10}V${y+5}H${x+3}V${y}H${x+7}V${y+5}H${x+10}V${y+10}Z`;
  return [10,20,`<rect width="10" height="20" fill="${g}"/><path d="${one(0,0)}${one(-5,10)}${one(5,10)}" fill="${k}"/>`];
}
/* a fur as an SVG pattern, laid on the shield's own units (spots about six across a shield, bells about seven) */
function czFurDef(gid,t){const [w,h,art]=czFurTile(t);return `<pattern id="${gid}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="scale(${CZ_FUR[t][2]==='e'?.8:1.5})">${art}</pattern>`;}
/* the CSS background of a tincture's swatch: its colour, or a fur's ground with its tile on top */
const czTnBg=t=>{if(!CZ_FUR[t])return CZ_TINCT[t][1];const [w,h,art]=czFurTile(t),k=CZ_FUR[t][2]==='e'?.55:.7;return `${CZ_FUR[t][0]} url(data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${art}</svg>`)}) 0 0/${Math.round(w*k*100)/100}px ${Math.round(h*k*100)/100}px`;};
/* the dark line round a charge: grey on the darkest tinctures, so it still shows */
const czDk=t=>t==='sable'||t==='nuit'||t==='ermines'||t==='pean'?'#8d8d8d':'#151515';
const czTnCls=t=>(CZ_METAL[t]?' met':'')+(t==='gilt'?' gilt':'')+(t==='pgreen'?' pgreen':'')+(t==='nacre'?' nacre':'')+(CZ_FUR[t]?' fur':'');
/* a round swatch of a tincture; Shining gold's paint and glint come from the stylesheet */
const czTnSw=t=>`<span class="cz-tsw${czTnCls(t)}"${t==='gilt'||t==='nacre'?'':` style="background:${czTnBg(t)}"`} aria-hidden="true"></span>`;
/* lines of partition (a.ln for the division, a.lo for the ordinary): [period, depth, points a period] for each */
const CZ_LN={wavy:'Wavy',indented:'Indented',dancetty:'Dancetty',embattled:'Embattled',engrailed:'Engrailed',invected:'Invected'};
const CZ_LNP={wavy:[16,2.6,10],indented:[8,2.4,2],dancetty:[25,5.5,2],embattled:[12,3.2,2],engrailed:[10,3,8],invected:[10,3,8]};
/* a plain field, a bordure, chequy and gyronny take no line */
const CZ_LN_NO={plain:1,bordure:1,chequy:1,gyronny:1};
const czLnOk=d=>typeof d==='string'&&!czHas(CZ_LN_NO,d)&&(czHas(CZ_DIVS,d)||czHas(CZ_ORD,d));
/* the charges turned (a.cp): the Studio's name, the blazon's word, and the turn inside the charge's 100-unit box */
const CZ_CP={cont:['Turned','contourné','matrix(-1 0 0 1 100 0)'],bend:['Bendwise','bendwise','translate(50 50) rotate(45) scale(.86) translate(-50 -50)'],bendsin:['Bendwise sinister','bendwise sinister','translate(50 50) rotate(-45) scale(.86) translate(-50 -50)'],rev:['Upside down','reversed','matrix(1 0 0 -1 0 100)']};
/* a canton in dexter chief or an inescutcheon in the middle (a.cq) */
const CZ_CQ={canton:['Canton','a canton'],inesc:['Inescutcheon','an inescutcheon']};
/* mantling (a.mn) in four styles */
const CZ_MN={1:'In the shield’s tinctures',2:'Leafy',3:'Robe of estate',4:'Ribbons'};
/* beasts among the charges that may stand as supporters, each with the charge held (c-<key>) */
const CZ_SUP_B=['horse','wolf','bear','bull','swan','cockerel','hare','owl','dove','elephant','reindeer','dragon','griffin','unicorn','phoenix','pegasus','seahorse','cockatrice','hydra','salamander'];
const czSupOk=k=>typeof k==='string'&&CZ_SUP_B.includes(k)&&czHas(UNLOCKS,'c-'+k);
/* drop from arms what a nation does not hold (holds: id => bool): the second charge, the semé, the canton's charge, the
   crest's charge and beast supporters (the sinister one stands in for a dexter one that is gone) */
function czArmsKeep(a,holds){
  if(!a)return a;
  if(a.c2&&!holds(a.c2)){delete a.c2;delete a.ct2;}
  if(a.sm&&!holds(a.sm)){delete a.sm;delete a.smt;}
  if(a.cqc&&!holds(a.cqc)){delete a.cqc;delete a.cqct;}
  if(a.crc&&!holds(a.crc)){delete a.crc;delete a.crt;if(a.cr==='ch')delete a.cr;}
  const ok=k=>!k||czHas(CZ_SUP,k)||holds('c-'+k);
  if(!ok(a.su2))delete a.su2;
  if(!ok(a.su)){if(a.su2){a.su=a.su2;delete a.su2;}else{for(const k of ['su','sut','su2','sut2','san'])delete a[k];}}
  return a;
}
const CZ_DIVS={plain:'Plain',pale:'Per pale',fess:'Per fess',bend:'Per bend',bendsin:'Per bend sinister',quarterly:'Quarterly',perchev:'Per chevron',persalt:'Per saltire',chief:'Chief',fessb:'Fess',paleb:'Pale',bendb:'Bend',cross:'Cross',saltire:'Saltire',chevron:'Chevron',bordure:'Bordure',paly:'Paly',barry:'Barry',chequy:'Chequy',gyronny:'Gyronny',pile:'Pile'};
const CZ_CREST={helm:'a helm',crown:'a crown',coronet:'a coronet',mural:'a mural crown',star:'a star on a wreath',wreath:'a wreath of the colours',plumes:'three ostrich plumes',cap:'a cap of maintenance',wings:'a pair of wings on a wreath',ch:'a charge on a wreath'};
const CZ_SUP={lion:'two lions',eagle:'two eagles',stag:'two stags',animal:'two of the national animal'};
/* supporters only alliances' arms take (alArmsFull): a trade bloc's elephants, a cultural union's doves, an accord's owls */
const CZ_SUP_X={elephant:'two elephants',dove:'two doves',owl:'two owls'};
const CZ_COMP={grass:'a grassy mount',rock:'a rock',waves:'waves of the sea',walls:'a wall embattled',ice:'a floe of ice',dunes:'dunes of sand',clouds:'clouds',books:'a pile of books',coins:'a heap of coins'};
const CZ_ORD={chief:'a chief',fessb:'a fess',paleb:'a pale',bendb:'a bend',cross:'a cross',saltire:'a saltire',chevron:'a chevron',bordure:'a bordure',pile:'a pile'};
const CZ_CHB={lion:'a lion rampant',eagle:'an eagle displayed',tower:'a tower',sheaf:'a garb',star:'a mullet',sun:'a sun in splendour',tree:'an oak tree',rose:'a rose',crown:'a crown',book:'a book open',hammer:'a hammer',key:'a key',owl:'an owl',ship:'a ship',anchor:'an anchor',fish:'a fish naiant',stag:'a stag’s head caboshed',bee:'a bee volant',moon:'a crescent',fleur:'a fleur-de-lis',mount:'a trimount',sword:'a sword erect',bell:'a bell',harp:'a harp',acorn:'an acorn slipped',torch:'a torch inflamed',scales:'a pair of scales',hourglass:'an hourglass',quill:'a quill pen',helm:'a ship’s wheel',grapes:'a bunch of grapes',lighthouse:'a lighthouse',dove:'a dove volant',pine:'a pine tree',horseshoe:'a horseshoe',heart:'a heart',compass:'a compass rose',axe:'an axe erect',
  spyglass:'a spyglass bendwise',letter:'a letter sealed',candle:'a candle in a chamberstick',lantern:'a lantern',signpost:'a signpost',spade:'a spade erect',mace:'a mace of office',
  portcullis:'a portcullis chained',escallop:'an escallop',cornucopia:'a cornucopia',windmill:'a windmill',elephant:'an elephant',
  skyline:'a city skyline',motorbike:'a motorbike',volcano:'a volcano in eruption'};
const CZ_SYM=[['hol','National holiday',40,'Founding Day'],['flower','National flower',30,'Edelweiss'],['tree','National tree',30,'Silver birch'],['bird','National bird',30,'Kingfisher'],['inst','National instrument',30,'Hurdy-gurdy'],['col','National colours',40,'Green and gold'],['nick','Capital nickname',40,'The Old Lady']];
/* National symbols open as the population grows (the holiday and its date from the start). Each opens once,
   with a notice and a gift of timber and iron; n.syu keeps the ones given, so a nation that shrinks keeps
   them. A symbol already chosen before it had a threshold stays open. Populations are in millions. */
const SYM_AT={flower:5.5,tree:6,bird:7,inst:8,col:10,nick:20},SYM_GIFT={timber:5,iron:5};
const SYM_LAB={flower:'flower',tree:'tree',bird:'bird',inst:'instrument',col:'colours'};
function symOpen(n,k){const at=SYM_AT[k];if(!at||!n)return true;return (Array.isArray(n.syu)&&n.syu.includes(k))||popNow(n)>=at-1e-9||!!((cz(n).sy||{})[k]);}
/* “its national flower, tree and bird”, “a nickname for Port Alder” */
function symWhat(ks,n){const p=ks.filter(k=>SYM_LAB[k]).map((k,i)=>(i?'':'its national ')+SYM_LAB[k]);if(ks.includes('nick'))p.push('a nickname for '+((n&&n.capital)||'its capital'));return list(p);}
function symText(ks,n){const k=ks.length;return `${n.name} can now choose ${symWhat(ks,n)}. The College of Arms sends ${SYM_GIFT.timber*k} timber and ${SYM_GIFT.iron*k} iron.`;}
COMMIT_HOOKS.push((n,old,now)=>{
  const have=Array.isArray(n.syu)?n.syu:[],fresh=Object.keys(SYM_AT).filter(k=>!have.includes(k)&&num0(n.pop)>=SYM_AT[k]-1e-9);
  if(!fresh.length)return [];
  n.syu=have.concat(fresh);
  const st=stockNow(n,now);for(const [r,v] of Object.entries(SYM_GIFT))st[r]=stockLimit(n,r,num0(st[r])+v*fresh.length,st[r]);
  n.stock=roundStock(st);n.stockAt=now;
  n.log.unshift({t:now,k:'sym',a:fresh.join(',')});n.log=n.log.slice(0,60);
  return [symText(fresh,n)];
});
NOTIF_SOURCES.push((n,now)=>(n.log||[]).filter(l=>l.k==='sym').map(l=>({t:l.t,k:'sym',kl:'College of Arms',go:'customise',txt:symText(String(l.a||'').split(',').filter(k=>SYM_AT[k]),n)})));
NORM_HOOKS.push((n,d)=>{const a=Array.isArray(d&&d.syu)?[...new Set(d.syu.filter(k=>typeof k==='string'&&SYM_AT[k]))]:[];if(a.length)n.syu=a;});
const CZ_MON=['January','February','March','April','May','June','July','August','September','October','November','December'],CZ_MDAYS=[31,29,31,30,31,30,31,31,30,31,30,31];
const CZ_KIND={t:'title',f:'frame',p:'pattern',st:'stamp',m:'motto',pn:'pin',bd:'border'},CZ_DEF={t:'',f:'f-plain',p:'p-guilloche',st:'s-senate',m:'',pn:'',bd:''};
const CZ_EMBS=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k==='emblem');
/* the unlockable emblems join the flag designer; the base set already has a crown, a tree and an anchor, so these get names of their own */
for(const id of CZ_EMBS){const nm={'e-crown':'Royal crown','e-eagle':'Eagle','e-gear':'Gear wheel','e-anchor':'Fouled anchor','e-tree':'Oak','e-wave':'Waves'}[id]||UNLOCKS[id].n;EMBLEMS[id]=nm;UNLOCKS[id].n=nm;}
const CZ_LOCK='<svg class="cz-lock" viewBox="0 0 12 14" aria-hidden="true"><rect x="1.5" y="6" width="9" height="7.2" rx="1.3" fill="currentColor"/><path d="M3.6,6.2V4.4a2.4,2.4 0 0 1 4.8,0V6.2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const CZ_TICK='<svg class="cz-tick" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5,7.4L5.6,10.4L11.5,3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CZ_DKEY='statehood.display',CZ_SKEY='statehood.cz.seen';
const CZ={open:false,fresh:new Set(),sd:null,seenMem:null,disp:czLoadDisp()};
let czSeq=0,czVer=0,czMineMemo={n:undefined,k:-1,v:null};
const CZ_MEMO=new WeakMap();

/* ── reading and validating ── */
function czText(v,max){return typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().slice(0,max).trim():'';}
function czCleanArms(a,u){
  if(!a||typeof a!=='object'||Array.isArray(a))return null;
  const T=k=>czHas(CZ_TINCT,k)?k:null,t=Array.isArray(a.t)?[T(a.t[0])||'azure',T(a.t[1])||'or']:['azure','or'];
  let c=czU(a.c)&&UNLOCKS[a.c].k==='charge'?a.c:'';
  if(c&&u&&UNLOCKS[c].src!=='free'&&!u.includes(c))c='';
  /* the Midnight Tag shield is the Shop's: shown only with the piece held (u: what the nation holds, vouched for) */
  let sh=czHas(CZ_SHIELDS,a.s)?a.s:'heater';if(CZ_SH_SHOP[sh]&&u&&!u.includes(CZ_SH_SHOP[sh]))sh='heater';
  const o={s:sh,d:czHas(CZ_DIVS,a.d)?a.d:'plain',t,c,ct:T(a.ct)||'or',m:a.m===1?1:0,on:a.on===1?1:0};
  /* the Arms Studio: an ordinary over the division (or, ot), one to eight charges arranged (cn, ca) and placed (px, py,
     ps), a second charge in chief (c2, ct2), and the full achievement: crest (cr), supporters (su, sut, san), mantling
     (mn), compartment (cm) and the scroll's own words (mt) */
  if(czHas(CZ_ORD,a.or)){o.or=a.or;o.ot=T(a.ot)||'or';}
  /* how many and how arranged (17 December 2026): two side by side, in fess, pale, bend or chief, facing each other
     (resp) or back to back (addo); three two and one, in fess, pale, bend or chief; five in cross; six or eight in orle */
  if(c&&[2,3,5,6,8].includes(a.cn)){o.cn=a.cn;if(({2:['fess','pale','bend','chief','resp','addo'],3:['fess','pale','bend','chief']}[a.cn]||[]).includes(a.ca))o.ca=a.ca;}
  const num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.min(hi,Math.max(lo,v))*10)/10:null;
  if(c&&num(a.px,0,100)!==null&&num(a.py,0,120)!==null){o.px=num(a.px,0,100);o.py=num(a.py,0,120);}if(c&&num(a.ps,.5,1.8)!==null&&a.ps!==1)o.ps=num(a.ps,.5,1.8);
  let c2=czU(a.c2)&&UNLOCKS[a.c2].k==='charge'?a.c2:'';if(c2&&u&&UNLOCKS[c2].src!=='free'&&!u.includes(c2))c2='';if(c2){o.c2=c2;o.ct2=T(a.ct2)||'or';}
  if(o.ca==='chief'&&(o.c2||o.d==='chief'||o.or==='chief'))delete o.ca;
  /* the crest's own charge on a wreath (cr ch: crc, crt); supporters, the sinister one a beast or a tincture of its own
     where su2, sut2 say (a beast among the charges held, CZ_SUP_B); mantling in four styles (CZ_MN) */
  const chOk=k=>czU(k)&&UNLOCKS[k].k==='charge'&&!(u&&UNLOCKS[k].src!=='free'&&!u.includes(k))?k:'';
  if(czHas(CZ_CREST,a.cr)){const crc=a.cr==='ch'?chOk(a.crc):'';if(a.cr!=='ch'||crc){o.cr=a.cr;if(crc){o.crc=crc;o.crt=T(a.crt)||o.t[1];}}}
  const sOk=k=>czHas(CZ_SUP,k)||czSupOk(k)&&!!chOk('c-'+k);
  if(sOk(a.su)){o.su=a.su;o.sut=T(a.sut)||'or';if(a.su2!==a.su&&sOk(a.su2))o.su2=a.su2;if(T(a.sut2)&&a.sut2!==o.sut)o.sut2=a.sut2;
    if((o.su==='animal'||o.su2==='animal')&&typeof a.san==='string'){const sn=a.san.replace(/[<>"`\\{}]/g,'').trim().slice(0,30);if(sn)o.san=sn;}}
  if([1,2,3,4].includes(a.mn))o.mn=a.mn;if(czHas(CZ_COMP,a.cm))o.cm=a.cm;if(typeof a.mt==='string'){const mt=czText(a.mt,60);if(mt)o.mt=mt;}
  /* lines of partition for the division and the ordinary (ln, lo); the charges turned (cp), the second and third in
     tinctures of their own (cx, '' for the first's); a field semé of a small charge (sm, smt); a canton or an
     inescutcheon, plain or charged (cq, cqt, cqc, cqct) */
  if(czHas(CZ_LN,a.ln)&&czLnOk(o.d))o.ln=a.ln;if(o.or&&czHas(CZ_LN,a.lo)&&czLnOk(o.or))o.lo=a.lo;
  if(c&&czHas(CZ_CP,a.cp))o.cp=a.cp;
  if(o.cn&&o.cn<=3&&Array.isArray(a.cx)){const cx=a.cx.slice(0,o.cn-1).map(v=>T(v)||'');if(cx.some(Boolean))o.cx=cx;}
  const sm=chOk(a.sm);if(sm){o.sm=sm;o.smt=T(a.smt)||'or';}
  if(czHas(CZ_CQ,a.cq)){o.cq=a.cq;o.cqt=T(a.cqt)||'ermine';const q=chOk(a.cqc);if(q){o.cqc=q;o.cqct=T(a.cqct)||'or';}}
  return u?czTnKeep(o,id=>u.includes(id)):o;
}
function czCleanSym(s){
  if(!s||typeof s!=='object'||Array.isArray(s))return null;
  const o={};for(const [k,,max] of CZ_SYM){const v=czText(s[k],max);if(v)o[k]=v;}
  if(typeof s.hd==='string'&&/^\d\d-\d\d$/.test(s.hd)){const m=+s.hd.slice(0,2),d=+s.hd.slice(3);if(m>=1&&m<=12&&d>=1&&d<=CZ_MDAYS[m-1])o.hd=s.hd;}
  return Object.keys(o).length?o:null;
}
/* a stored record: only known ids of the right kind, and an unlockable only if it is in u */
function czClean(r){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;
  const u=Array.isArray(r.u)?[...new Set(r.u.filter(id=>czU(id)&&UNLOCKS[id].src!=='free'))].slice(0,Object.keys(UNLOCKS).length):[];
  const ok=(id,k)=>!!czU(id)&&UNLOCKS[id].k===k&&(UNLOCKS[id].src==='free'||u.includes(id));
  const o={u};
  for(const f of Object.keys(CZ_KIND))if(ok(r[f],CZ_KIND[f])&&r[f]!==CZ_DEF[f])o[f]=r[f];
  const a=czCleanArms(r.a,u);if(a)o.a=a;
  const sy=czCleanSym(r.sy);if(sy)o.sy=sy;
  if(r.ds==='t'||r.ds==='s')o.ds=r.ds;
  return o;
}
NORM_HOOKS.push((n,d)=>{
  const c=czClean(d&&d.cz);if(c)n.cz=c;
  const e=n.flag&&czU(n.flag.e);if(e&&e.src!=='free'&&!(c&&c.u.includes(n.flag.e)))n.flag.e='none';
});
/* what the owner holds, written into the record at every save so other players can check it */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc)return;const e=n.flag&&czU(n.flag.e);
  if(!(n.cz&&typeof n.cz==='object')&&!(e&&e.src!=='free'))return;
  if(!n.cz||typeof n.cz!=='object')n.cz={};
  n.cz.u=[...unlocksOf(n)].filter(id=>czU(id)&&UNLOCKS[id].src!=='free').sort();
});
function czMine(){
  const n=S.nation,k=UNLOCK_SOURCES.length+':'+czVer;
  if(czMineMemo.n===n&&czMineMemo.k===k&&czMineMemo.v)return czMineMemo.v;
  const v=unlocksOf(n);czMineMemo={n,k,v};return v;
}
function czHolds(n,id,raw){
  const u=czU(id);if(!u)return false;if(u.src==='free')return true;if(!n||n.npc)return false;
  if(n===S.nation)return czMine().has(id);
  return !!(raw&&Array.isArray(raw.u)&&raw.u.includes(id));
}
/* the customisation of any nation, validated, with defaults, and with anything it doesn't hold left out */
function cz(n){
  if(!n||typeof n!=='object')return {...CZ_DEF,a:null,sy:{},ds:'l'};
  const key=UNLOCK_SOURCES.length+':'+czVer+':'+(n===S.nation?czMine().size:'x'),m=CZ_MEMO.get(n);if(m&&m.k===key)return m.v;
  const raw=n.cz&&typeof n.cz==='object'?n.cz:{},v={};
  for(const f of Object.keys(CZ_KIND)){const id=raw[f];v[f]=czU(id)&&UNLOCKS[id].k===CZ_KIND[f]&&czHolds(n,id,raw)?id:CZ_DEF[f];}
  v.a=czTnKeep(czCleanArms(raw.a,null),id=>czHolds(n,id,raw));if(v.a&&v.a.c&&!czHolds(n,v.a.c,raw))v.a.c='';czArmsKeep(v.a,id=>czHolds(n,id,raw));
  if(!v.a&&n.npc)v.a=czDefaultArms(n,1);
  v.sy=czCleanSym(raw.sy)||{};
  v.ds=dsMode(n);
  CZ_MEMO.set(n,{k:key,v});return v;
}
function czTitle(n){const t=cz(n).t;return t?UNLOCKS[t].n:'';}
function czArmsOn(n){const a=cz(n).a;return !!(a&&a.on);}
function czDefaultArms(n,on){
  const r=rng(hash(String((n&&(n.seed||n.name))||'x')+':arms')),pk=a=>a[Math.floor(r()*a.length)];
  const met=pk(['or','argent']),col=pk(['gules','azure','vert','purpure','sable']),d=pk(['plain','plain','pale','fess','quarterly','perchev','chief','fessb','bendb','bordure','cross']);
  const t=r()<.6?[col,met]:[met,col],part=!CZ_ORD[d]&&d!=='plain';
  const ct=part?(t.includes('argent')?(t.includes('sable')?'or':'sable'):'argent'):(CZ_METAL[t[0]]?col:met);
  return {s:pk(['heater','heater','french','iberian','swiss']),d,t,c:'c-'+pk(['lion','eagle','tower','sheaf','star','sun','tree','rose']),ct,m:0,on:on?1:0};
}
function czDate(hd){if(!hd)return '';const m=+hd.slice(0,2),d=+hd.slice(3);return d+' '+CZ_MON[m-1];}
function czBlazon(a){
  const T=k=>CZ_TINCT[k][0].toLowerCase(),t0=T(a.t[0]),t1=T(a.t[1]),d=a.d,L=(ln,x)=>ln&&czHas(CZ_LN,ln)&&czLnOk(x)?' '+CZ_LN[ln].toLowerCase():'',ln=L(a.ln,d);
  const nm=id=>CZ_CHB[id.slice(2)]||'a '+UNLOCKS[id].n.toLowerCase();
  let s=d==='plain'?t0:CZ_ORD[d]?`${t0}, ${CZ_ORD[d]}${ln} ${t1}`:d==='paly'?`paly${ln} of six ${t0} and ${t1}`:d==='barry'?`barry${ln} of eight ${t0} and ${t1}`:d==='gyronny'?`gyronny of eight ${t0} and ${t1}`:`${CZ_DIVS[d].toLowerCase()}${ln} ${t0} and ${t1}`;
  if(a.sm&&czU(a.sm))s+=`${d==='plain'?'':','} semé of ${plural(UNLOCKS[a.sm].n.toLowerCase())} ${T(a.smt||'or')}`;
  if(a.or&&CZ_ORD[a.or])s+=`, ${CZ_ORD[a.or]}${L(a.lo,a.or)} ${T(a.ot||'or')}`;
  if(a.c&&czU(a.c)){const one=nm(a.c),k=a.cn>1?a.cn:1,cp=czHas(CZ_CP,a.cp)?' '+CZ_CP[a.cp][1]:'';
    const many=k>1?(['','','two ','three ','four ','five ','six ','seven ','eight '][k]+plural(UNLOCKS[a.c].n.toLowerCase())+(k===5?' in cross':k>5?' in orle':{fess:' in fess',pale:' in pale',bend:' in bend',chief:' in chief',resp:' respectant',addo:' addorsed'}[a.ca]||'')):one;
    const cx=k>1&&Array.isArray(a.cx)?a.cx.slice(0,k-1).map(t=>t||a.ct):[],tn=cx.some(t=>t!==a.ct)?[a.ct,...cx].map(T).join(', ').replace(/, ([^,]*)$/,' and $1'):T(a.ct);
    s+=`, ${(CZ_ORD[d]&&d!=='chief'&&d!=='bordure')||a.or&&a.or!=='chief'&&a.or!=='bordure'?'over all ':''}${many}${cp} ${tn}`;}
  if(a.c2&&czU(a.c2))s+=`, in chief ${nm(a.c2)} ${T(a.ct2||'or')}`;
  if(a.cq&&czHas(CZ_CQ,a.cq)){s+=`, ${CZ_CQ[a.cq][1]} ${T(a.cqt||'ermine')}`;if(a.cqc&&czU(a.cqc))s+=` charged with ${nm(a.cqc)} ${T(a.cqct||'or')}`;}
  const crest=a.cr&&czHas(CZ_CREST,a.cr)?(a.cr==='ch'&&a.crc&&czU(a.crc)?'on a wreath of the colours '+nm(a.crc)+' '+T(a.crt||a.t[1]):CZ_CREST[a.cr]):'';
  const ext=[crest?'for a crest, '+crest:'',a.su&&(czHas(CZ_SUP,a.su)||czSupOk(a.su))?'supporters, '+czSupW(a):'',a.cm&&czHas(CZ_COMP,a.cm)?'on '+CZ_COMP[a.cm]:''].filter(Boolean);
  if(ext.length)s+='; '+ext.join('; ');
  return cap1(s);
}
/* the supporters in words: “two lions or”, or each side its own (“dexter a lion or, sinister a unicorn argent”) */
function czSupW(a){
  const T=k=>CZ_TINCT[k][0].toLowerCase(),nm=k=>k==='animal'?(a.san?a.san.toLowerCase():'national animal'):czU('c-'+k)?UNLOCKS['c-'+k].n.toLowerCase():k,an=w=>(/^[aeiou]/.test(w)?'an ':'a ')+w;
  const s1=a.su,s2=a.su2&&(czHas(CZ_SUP,a.su2)||czSupOk(a.su2))?a.su2:a.su,t1=a.sut||'or',t2=a.sut2||t1;
  if(s1===s2&&t1===t2)return (s1==='animal'&&!a.san?CZ_SUP.animal:'two '+plural(nm(s1)))+' '+T(t1);
  return `dexter ${an(nm(s1))} ${T(t1)}, sinister ${an(nm(s2))} ${T(t2)}`;
}

/* ── drawing: charges (in a 100 × 100 box) ── */
function czEll(cx,cy,rx,ry,rot){const a=(rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=(x,y)=>(cx+x*c-y*s).toFixed(2)+','+(cy+x*s+y*c).toFixed(2);return `M${p(-rx,0)}A${rx},${ry} ${rot||0} 1 0 ${p(rx,0)}A${rx},${ry} ${rot||0} 1 0 ${p(-rx,0)}Z`;}
function czCirc(cx,cy,r){return czEll(cx,cy,r,r,0);}
function czStarPts(cx,cy,n,R,r,rot){const p=[];for(let i=0;i<n*2;i++){const rr=i%2?r:R,a=(rot||-90)*Math.PI/180+i*Math.PI/n;p.push((cx+rr*Math.cos(a)).toFixed(2)+','+(cy+rr*Math.sin(a)).toFixed(2));}return 'M'+p.join('L')+'Z';}
/* parts: [path, stroke width (0 = filled), extra attributes]; a dark halo first, then the body, then detail lines */
function czSil(parts,c,d,flat){
  const one=([p,w,x],halo)=>w?`<path d="${p}" fill="none" stroke="${halo?d:c}" stroke-width="${halo?w+2.8:w}" stroke-linecap="round" stroke-linejoin="round"${x?' '+x:''}/>`:`<path d="${p}" fill="${halo?d:c}"${halo?` stroke="${d}" stroke-width="2.8" stroke-linejoin="round"`:''}${x?' '+x:''}/>`;
  return (flat?'':parts.map(p=>one(p,1)).join(''))+parts.map(p=>one(p,0)).join('');
}
function czCharge(k,c,d,flat){
  const MX='transform="matrix(-1 0 0 1 100 0)"',L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`,D=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`;
  const S=(parts,det)=>czSil(parts,c,d,flat)+(det||'');
  switch(k){
    case 'lion':return S([[czStarPts(35,27,9,15,10,-80),0],[czEll(49,52,12,21,-32),0],['M33,30L47,26L52,42L38,47Z',0],[czCirc(32,25,8.5),0],[czEll(23,29,6.5,4.6,10),0],['M33,13L40,17L32,19Z',0],
      ['M41,38L29,32L22,22',6.5],['M43,45L31,50L22,44',6.5],[czCirc(21,21,4),0],[czCirc(21,43,4),0],['M56,62Q46,70 48,80L41,88',7.5],['M61,63Q72,72 66,82L74,89',7.5],[czEll(38,89,5.5,3.2,0),0],[czEll(77,90,5.5,3.2,0),0],
      ['M62,60C78,58 83,44 75,34C71,28 74,21 80,22',3.4],[czEll(81,21,4.2,6.2,35),0]],
      D(29.5,23.5,1.4)+L('M18,29.5L25,31')+L('M17,19L15,17M18,22L15,22M17,41L14,39M18,44L15,45M36,90L33,92M41,90L40,93M73,92L71,95M79,92L80,95',1.2)+L('M44,40Q49,48 47,58',1.2));
    case 'eagle':{const w=[['M54,40L66,30L79,18L93,13L90,23L97,27L90,35L96,41L88,47L92,53L82,56L71,57L58,55Z',0,MX],['M54,40L66,30L79,18L93,13L90,23L97,27L90,35L96,41L88,47L92,53L82,56L71,57L58,55Z',0],
      ['M50,66L58,66L65,87L57,83L50,89L43,83L35,87L42,66Z',0],['M54,67L61,77',4.5],['M54,67L61,77',4.5,MX],[czEll(50,52,10,17,0),0],[czCirc(47,28,7.5),0],['M41,25L31,30L39,34L42,31Z',0]];
      const det=L('M62,47L84,23M65,51L89,33M68,54L90,45')+`<g ${MX}>${L('M62,47L84,23M65,51L89,33M68,54L90,45')}</g>`+L('M50,70V84M46,70L42,82M54,70L58,82',1.1)+D(45,26.5,1.3)+L('M59,78L64,80M59,78L60,83',1.2)+`<g ${MX}>${L('M59,78L64,80M59,78L60,83',1.2)}</g>`;return S(w,det);}
    case 'tower':return S([['M24,22H33V29H43.5V22H56.5V29H67V22H76V40H72V88H28V40H24ZM42,88V72A8,8 0 0 1 58,72V88ZM46,58V48A4,4 0 0 1 54,48V58Z',0,'fill-rule="evenodd"'],['M22,88H78V93H22Z',0]],L('M28,40H72M28,64H72M28,78H42M58,78H72M40,40V52M60,52V64M36,64V78M64,64V78',1.1));
    case 'sheaf':{const ears=[[50,19,0],[39,23,-22],[61,23,22],[29,31,-46],[71,31,46]];return S([['M41,62H59L70,90H30Z',0],['M42,58H58L67,35H33Z',0],...ears.map(([x,y,r])=>[czEll(x,y,4.8,12,r),0]),['M36,55H64V64H36Z',0]],
      L('M46,64L37,89M50,64V89M54,64L63,89M45,57L38,36M50,57V34M55,57L62,36',1.1)+ears.map(([x,y,r])=>L(czEll(x,y,1.2,8,r),1)).join('')+L('M36,59.5H64',1.2));}
    case 'star':return S([[czStarPts(50,53,5,41,16.5),0]],L('M50,53L50,12M50,53L89,40.3M50,53L74.1,86.2M50,53L25.9,86.2M50,53L11,40.3',.9));
    case 'sun':{const rays=[];for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,R=i%2?37:45,q=x=>x.toFixed(2);rays.push([`M${q(50+21*Math.cos(a-.17))},${q(50+21*Math.sin(a-.17))}L${q(50+R*Math.cos(a))},${q(50+R*Math.sin(a))}L${q(50+21*Math.cos(a+.17))},${q(50+21*Math.sin(a+.17))}Z`,0]);}
      return S([...rays,[czCirc(50,50,22),0]],D(43,46,2)+D(57,46,2)+L('M42,56Q50,62 58,56',1.6)+L('M50,47L48,53H51',1.1));}
    case 'tree':{const cr=[[50,29,18],[33,39,15],[67,39,15],[39,22,12],[61,22,12],[50,45,15],[36,51,11],[64,51,11]];return S([['M45,52H55L56,78L65,90H35L44,78Z',0],...cr.map(([x,y,r])=>[czCirc(x,y,r),0])],L('M50,60V86M50,74L42,88M50,74L58,88',1)+L('M40,36Q44,31 50,33M56,44Q61,41 64,45M30,46Q33,43 37,45',1));}
    case 'rose':{const P=[],B=[];for(let i=0;i<5;i++){const a=(-90+72*i)*Math.PI/180,b=(-54+72*i)*Math.PI/180;P.push([czCirc(50+16*Math.cos(a),52+16*Math.sin(a),15),0]);const q=x=>x.toFixed(2);B.push([`M${q(50+22*Math.cos(b-.2))},${q(52+22*Math.sin(b-.2))}L${q(50+38*Math.cos(b))},${q(52+38*Math.sin(b))}L${q(50+22*Math.cos(b+.2))},${q(52+22*Math.sin(b+.2))}Z`,0]);}
      let dots='';for(let i=0;i<6;i++){const a=i*Math.PI/3;dots+=D((50+5*Math.cos(a)).toFixed(2),(52+5*Math.sin(a)).toFixed(2),1.3);}
      return S([...B,...P,[czCirc(50,52,9.5),0]],L(czCirc(50,52,9.5),1.3)+dots+P.map((p,i)=>{const a=(-90+72*i)*Math.PI/180;return L(`M${(50+9.5*Math.cos(a-.6)).toFixed(2)},${(52+9.5*Math.sin(a-.6)).toFixed(2)}Q${(50+24*Math.cos(a)).toFixed(2)},${(52+24*Math.sin(a)).toFixed(2)} ${(50+9.5*Math.cos(a+.6)).toFixed(2)},${(52+9.5*Math.sin(a+.6)).toFixed(2)}`,1);}).join(''));}
    case 'crown':return S([['M26,64L20,31L36,47L50,23L64,47L80,31L74,64Z',0],['M24,63H76V78H24Z',0],[czCirc(20,29,4.6),0],[czCirc(50,20,5.2),0],[czCirc(80,29,4.6),0],[czCirc(36,45,3.4),0],[czCirc(64,45,3.4),0]],
      L('M24,67H76',1.2)+L(czCirc(37,71,3),1.2)+L(czEll(50,71,4.2,3.4,0),1.2)+L(czCirc(63,71,3),1.2)+L('M50,30V60M36,52L39,60M64,52L61,60',1));
    case 'book':return S([['M8,30L50,37L92,30V79L50,86L8,79Z',0],['M13,26Q31,22 50,31V81Q31,72 13,75Z',0],['M87,26Q69,22 50,31V81Q69,72 87,75Z',0]],
      L('M50,31V81')+L('M13,75Q31,72 50,81Q69,72 87,75',1.2)+L('M19,37Q31,35 44,41M19,45Q31,43 44,49M19,53Q31,51 44,57M19,61Q31,59 44,65M56,41Q69,35 81,37M56,49Q69,43 81,45M56,57Q69,51 81,53M56,65Q69,59 81,61',1));
    case 'hammer':return `<g transform="rotate(-38 50 52)">${S([['M25,18H75V36H25Z',0],['M46,35H54V86Q54,90 50,90Q46,90 46,86Z',0],['M43,35H57V42H43Z',0]],L('M25,24H75M46,42H54',1.1)+L('M48,52V82',1))}</g>`;
    case 'key':return S([[czCirc(50,22,14)+czCirc(50,22,6),0,'fill-rule="evenodd"'],['M46,34H54V88H46Z',0],['M54,66H69V74H62V79H69V88H54Z',0],['M42,35H58V40H42Z',0]],L('M50,44V84',1));
    case 'owl':return S([['M32,27L29,9L43,21Z',0],['M68,27L71,9L57,21Z',0],[czEll(50,59,22,28,0),0],[czEll(50,37,20,16,0),0],['M44,85L41,93',3],['M56,85L59,93',3]],
      L(czCirc(41,38,8),1.6)+L(czCirc(59,38,8),1.6)+D(41,38,3.6)+D(59,38,3.6)+`<path d="M50,43L46.5,49.5H53.5Z" fill="${d}"/>`+L('M31,50Q28,70 40,83M69,50Q72,70 60,83',1.3)+L('M44,58L47,61L50,58L53,61L56,58M41,66L44,69L47,66M53,66L56,69L59,66M46,74L49,77L52,74',1));
    case 'ship':return S([['M48,10H52V66H48Z',0],['M52,10L71,15L52,20Z',0],['M25,22Q50,17 75,22Q71,40 75,58Q50,53 25,58Q29,40 25,22Z',0],['M9,62H91Q87,75 75,83H25Q13,75 9,62Z',0]],
      L('M15,69H85M20,76H80',1.1)+L('M38,21Q35,39 38,56M62,21Q65,39 62,56',1)+L('M23,22H77',1.4));
    case 'anchor':return S([[czCirc(50,13,7.5)+czCirc(50,13,3.5),0,'fill-rule="evenodd"'],['M46,20H54V86H46Z',0],['M29,26H71V33H29Z',0],['M20,62Q22,87 50,88Q78,87 80,62',7],['M11,69L20,51L29,69Z',0],['M89,69L80,51L71,69Z',0]],L('M50,36V82',1));
    case 'fish':return S([['M74,50L92,34L87,50L92,66Z',0],['M36,37Q48,22 61,37Z',0],['M44,62Q51,73 59,62Z',0],['M13,50C25,30 62,30 77,48L77,52C62,70 25,70 13,50Z',0]],
      D(24,46,2.6)+L('M33,39Q39,50 33,61',1.3)+L('M44,44Q47,47 44,50M52,44Q55,47 52,50M60,44Q63,47 60,50M48,52Q51,55 48,58M56,52Q59,55 56,58',1)+L('M77,50L88,50',1));
    case 'stag':{const ant=[['M57,37C62,26 68,17 73,5',3.8],['M60,30L73,27',3],['M65,21L78,15',3],['M58,34L66,35',2.6]];
      return S([...ant,...ant.map(([p,w])=>[p,w,MX]),[czEll(31,43,9,4.6,-25),0],[czEll(69,43,9,4.6,25),0],['M38,40Q50,31 62,40Q65,55 57,70Q50,81 43,70Q35,55 38,40Z',0]],
        D(44,49,1.9)+D(56,49,1.9)+`<path d="${czEll(50,72,4.5,3.2,0)}" fill="${d}"/>`+L('M50,44V64',1));}
    case 'bee':return S([[czEll(33,40,16,9,-28),0],[czEll(67,40,16,9,28),0],[czEll(36,53,11,6,-12),0],[czEll(64,53,11,6,12),0],[czCirc(50,26,7),0],[czEll(50,40,9,9.5,0),0],[czEll(50,64,11,18.5,0),0]],
      L('M40,57Q50,61 60,57M39,65Q50,69 61,65M41,73Q50,77 59,73',2.6)+L('M47,20Q42,12 37,10M53,20Q58,12 63,10',1.3)+L('M24,36Q33,40 44,40M76,36Q67,40 56,40',.9));
    case 'moon':return S([['M23.74,37.71A32,32 0 1 0 76.26,37.71A27,27 0 1 1 23.74,37.71Z',0]]);
    case 'fleur':{const pt='M44,60C33,60 21,54 19,42C18,33 25,27 31,30C26,35 27,42 33,46C38,49 43,51 47,53Z';
      return S([['M50,7C59,20 63,33 57,46C55,52 54,57 55,62H45C46,57 45,52 43,46C37,33 41,20 50,7Z',0],[pt,0],[pt,0,MX],['M47,68C45,78 39,84 30,86C39,89 46,85 50,77C54,85 61,89 70,86C61,84 55,78 53,68Z',0],['M29,59H71V69H29Z',0]],
        L('M50,18V57',1.1)+L('M29,64H71',1.1)+L('M33,41Q38,47 45,50',1)+`<g ${MX}>${L('M33,41Q38,47 45,50',1)}</g>`);}
    case 'mount':return S([['M6,88C12,64 24,57 31,61C35,40 43,29 50,29C57,29 65,40 69,61C76,57 88,64 94,88Z',0]],L('M31,61C35,67 37,76 37,88M69,61C65,67 63,76 63,88',1.2)+L('M44,40Q50,35 56,40',1.1));
    case 'sword':return S([['M50,3L55.5,16V71H44.5V16Z',0],['M27,71H73V78.5H27Z',0],[czCirc(27,74.7,4.6),0],[czCirc(73,74.7,4.6),0],['M46.5,78H53.5V91H46.5Z',0],[czCirc(50,94.5,5),0]],
      L('M50,15V67',1.2)+L('M46.5,82.5H53.5M46.5,86.5H53.5',1)+L('M38,74.7H62',1));
    case 'bell':return S([[czCirc(50,19,6.5)+czCirc(50,19,2.8),0,'fill-rule="evenodd"'],['M29,74C29,51 34,29 50,25C66,29 71,51 71,74L78,81H22Z',0],[czCirc(50,87,6),0]],
      L('M28,70Q50,75 72,70',1.3)+L('M34,46Q50,41 66,46',1.1)+L('M41,30Q38,52 37,68',1));
    case 'harp':{let st='';for(let x=36;x<=66;x+=5){const y=20+(75-x)*68/43;st+=`M${x},${(22+Math.abs(x-48)*.12).toFixed(1)}V${(y-3).toFixed(1)}`;}
      return S([['M75,20L33,88',9],['M27,24Q22,58 31,88',6],['M27,24C40,9 57,31 75,20',6],['M23,86H40V93H23Z',0],[czCirc(76,19,4.5),0]],L(st,1.1)+L('M70,28L37,82',1));}
    /* the ten charges added on 2026-11-05 (also flag emblems) */
    case 'nowl':return S([[czEll(50,70,22,28,0),0],[czCirc(50,40,19),0],['M32,30L30,14L42,25Z',0],['M68,30L70,14L58,25Z',0],['M40,96H46V104H40ZM54,96H60V104H54Z',0]],
      `<circle cx="42" cy="39" r="7.5" fill="rgba(255,255,255,.9)"/><circle cx="58" cy="39" r="7.5" fill="rgba(255,255,255,.9)"/>`+D(42,39,3.6)+D(58,39,3.6)+`<path d="M47,47L50,54L53,47Z" fill="${d}"/>`+L('M38,66Q50,74 62,66M40,78Q50,86 60,78M43,89Q50,94 57,89',1.4));
    /* the African Kingdoms Pack's: a baobab, its fat trunk and short root-like branches, each crowned with leaves */
    case 'baobab':return S([['M38,108C40,92 38,74 36,60C34,52 30,47 23,43L27,38C33,42 37,45 40,49C41,41 39,33 35,27L40,24C44,30 46,38 46,46C48,38 49,30 49,22H54C54,30 53,38 54,46C56,38 58,31 62,25L67,27C63,33 60,40 60,48C63,44 67,41 73,38L77,42C71,46 66,51 64,60C62,74 60,92 62,108Z',0],
      [czCirc(23,37,8),0],[czCirc(37,21,8),0],[czCirc(51.5,15,8),0],[czCirc(65,21,8),0],[czCirc(77,37,8),0]],
      L('M44,72Q46,86 45,102M55,68Q53,84 56,102M49,80V96',1.2)+L('M19,35h3M34,19h3M49,13h3M63,19h3M75,35h3',1));
    /* an Akan gold weight: a cast brass weight, a stepped block with a knob, a spiral and bands cast into its face */
    case 'goldweight':return S([['M20,100L28,44H72L80,100Z',0],['M40,44V34H60V44Z',0],['M44,34V27H56V34Z',0]],
      L('M26,56H74M23,88H77',1.4)+L('M50,72m-11,0a11,11 0 1 0 11,-11a7,7 0 1 1 -7,7a3,3 0 1 0 3,-3',1.5)+L('M31,50l4,4l4,-4l4,4l4,-4l4,4l4,-4l4,4l4,-4l4,4M27,94l5,-4l5,4l5,-4l5,4l5,-4l5,4l5,-4l5,4l5,-4',1));
    /* the Sankofa: a bird with its feet set forward and its head turned back to take the egg from its back */
    case 'sankofa':return S([[czEll(50,66,25,16,-8),0],['M62,60C77,50 75,24 57,22C44,21 37,35 44,45L51,42C47,36 51,30 57,31C66,32 67,47 55,56Z',0],
      ['M27,62L8,50L14,72Z',0],['M42,80L40,102',3.4],['M56,80L58,102',3.4],['M40,102H32M58,102H66',2.6],[czEll(40,49,5,6.5,-20),0]],
      D(52,37,1.8)+L('M44,45L39,46',1.6)+L('M34,64Q48,58 64,66M30,72Q46,66 66,73',1.1));
    /* the Tulip Mania Pack's: a flamed tulip, three-pointed cup on a curving stem between two leaves */
    case 'tulip':return S([['M34,22C30,36 31,50 38,58C44,63 56,63 62,58C69,50 70,36 66,22L58,32L50,14L42,32Z',0],['M50,62Q53,82 49,106',4],
      ['M48,98C36,94 26,82 23,64C34,70 44,80 49,92Z',0],['M51,90C60,80 70,73 79,70C75,86 65,95 52,100Z',0]],
      L('M43,57Q38,45 41,33M50,60Q48,42 50,20M57,57Q62,45 59,33',1.2)+L('M36,30Q39,38 37,47M64,30Q61,38 63,47',.9)+L('M47,95Q36,86 27,70M53,96Q64,87 75,74',1));
    case 'kraken':return S([[czEll(50,34,17,20,0),0],['M36,46Q22,60 14,84Q10,96 20,98Q14,86 24,72Q32,60 40,52Z',0],['M64,46Q78,60 86,84Q90,96 80,98Q86,86 76,72Q68,60 60,52Z',0],
      ['M42,52Q36,76 28,100Q26,110 34,110Q32,98 40,82Q46,66 47,54Z',0],['M58,52Q64,76 72,100Q74,110 66,110Q68,98 60,82Q54,66 53,54Z',0],['M48,54Q46,80 48,112H52Q54,80 52,54Z',0]],
      D(43,32,2.4)+D(57,32,2.4)+L('M20,92h3M78,92h3M30,104h3M67,104h3',1.1));
    case 'aquila':return S([['M50,24L44,32H56Z',0],[czEll(50,48,9,15,0),0],[czCirc(50,30,7),0],['M41,44L8,24L12,36L4,40L16,46L8,54L24,54L42,56Z',0],['M59,44L92,24L88,36L96,40L84,46L92,54L76,54L58,56Z',0],
      ['M42,62H58L62,74H38Z',0],['M30,76H70V84H30Z',0],['M46,84H54V108H46Z',0]],D(47.5,29,1.2)+L('M30,40L18,32M30,46L14,42M70,40L82,32M70,46L86,42',1.1)+`<text x="50" y="82.2" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="6.6" font-weight="700" fill="${d}">S·P·Q</text>`);
    case 'acorn':return S([['M48,12H52V31H48Z',0],[czEll(50,62,15,22,0),0],['M29,46Q29,29 50,29Q71,29 71,46Q71,53 50,53Q29,53 29,46Z',0]],
      L('M33,40L44,50M41,33L56,50M52,31L67,46M36,48L48,33M47,50L62,32M58,50L68,38',1)+L('M43,62Q45,74 50,80',1.2));
    case 'torch':return S([['M50,5C63,20 67,32 61,42Q57,48 50,48Q43,48 39,42C33,32 38,21 50,5Z',0],['M33,49H67L59,63H41Z',0],['M43,63H57L53,94H47Z',0]],
      L('M50,20Q42,33 50,44Q57,34 50,20',1.2)+L('M37,54H63M45,72H55M46,82H54',1.1));
    case 'scales':return S([[czCirc(50,12,5),0],['M48,15H52V85H48Z',0],['M14,23H86V28H14Z',0],['M28,84H72V91H28Z',0],
      ['M16,27L8,58M16,27L36,58',1.8],['M84,27L64,58M84,27L92,58',1.8],['M5,58H39Q37,71 22,71Q7,71 5,58Z',0],['M61,58H95Q93,71 78,71Q63,71 61,58Z',0]],
      L('M10,62H34M66,62H90',1)+L('M50,34V80',1));
    case 'hourglass':return S([['M22,7H78V15H22Z',0],['M22,85H78V93H22Z',0],['M27,15V85',3.4],['M73,15V85',3.4],['M32,15H68Q68,38 54,50Q68,62 68,85H32Q32,62 46,50Q32,38 32,15Z',0]],
      L('M38,28H62M50,50V78M38,82Q50,70 62,82',1.3)+L('M22,11H78M22,89H78',1));
    case 'quill':return S([['M82,5C58,9 37,32 31,58C29,66 29,72 30,78L36,76C53,62 69,40 82,5Z',0],['M30,77L21,95L36,79Z',0]],
      L('M80,8Q52,42 32,77',1.3)+L('M70,20L60,22M64,30L52,33M58,40L45,44M52,50L40,55M46,60L36,64M68,26L74,32M61,37L68,44M54,48L60,54',1));
    case 'helm':{const sp=[],hd=[];for(let i=0;i<8;i++){const a=i*Math.PI/4,q=x=>x.toFixed(2);sp.push([`M${q(50+8*Math.cos(a))},${q(50+8*Math.sin(a))}L${q(50+38*Math.cos(a))},${q(50+38*Math.sin(a))}`,5]);hd.push([czCirc(50+42*Math.cos(a),50+42*Math.sin(a),5),0]);}
      return S([...sp,...hd,[czCirc(50,50,27)+czCirc(50,50,20),0,'fill-rule="evenodd"'],[czCirc(50,50,9),0]],L(czCirc(50,50,23.5),1)+D(50,50,3));}
    case 'grapes':{const b=[[32,40],[44,40],[56,40],[68,40],[38,52],[50,52],[62,52],[44,64],[56,64],[50,76]];
      return S([['M50,32Q52,20 60,12',3.5],[czEll(70,22,13,7,-25),0],...b.map(([x,y])=>[czCirc(x,y,7.2),0])],b.map(([x,y])=>D(x-2.4,y-2.4,1.3)).join('')+L('M60,24Q70,21 80,17',1));}
    case 'lighthouse':return S([['M37,30H63L69,86H31Z',0],['M39,17H61V30H39Z',0],['M35,18L50,5L65,18Z',0],['M23,86H77V93H23Z',0],['M8,12L37,21L8,30Z',0],['M92,12L63,21L92,30Z',0]],
      `<path d="M35.5,46H64.5L65.8,58H34.2ZM33.6,66H66.4L67.7,78H32.3Z" fill="${d}" opacity=".55"/>`+L('M44,17V30M56,17V30',1.1)+L('M46,86V76A4,4 0 0 1 54,76V86',1.2));
    case 'dove':return S([['M28,58L6,50L11,63L6,75L30,67Z',0],[czEll(48,58,23,12,-10),0],[czCirc(71,45,8.5),0],['M78,43L88,45L78,48Z',0],['M38,53C31,34 38,16 57,10C52,25 55,38 60,51Z',0],['M86,50Q92,60 87,69',1.8],[czEll(91,58,3.5,1.8,60),0],[czEll(84,62,3.5,1.8,-30),0]],
      D(73,44,1.4)+L('M44,26Q47,38 52,48M50,18Q52,32 57,44',1)+L('M34,60Q46,66 62,62',1));
    case 'pine':return S([['M50,5L66,29H58L74,51H64L83,76H17L36,51H26L42,29H34Z',0],['M45,76H55V93H45Z',0]],L('M50,14V74M50,34L40,44M50,34L60,44M50,56L36,68M50,56L64,68',1.1));
    /* four charges added on 2026-11-09 */
    case 'horseshoe':return S([['M30,88L24,48C22,22 36,10 50,10C64,10 78,22 76,48L70,88H56L61,48C62,32 57,25 50,25C43,25 38,32 39,48L44,88Z',0]],D(29,40,2)+D(28,56,2)+D(30,72,2)+D(71,40,2)+D(72,56,2)+D(70,72,2));
    case 'heart':return S([['M50,90C30,74 10,58 10,36C10,20 22,12 33,12C42,12 48,18 50,25C52,18 58,12 67,12C78,12 90,20 90,36C90,58 70,74 50,90Z',0]],L('M24,30Q26,22 34,21',1.4));
    case 'compass':return S([[czStarPts(50,50,4,47,14,-90),0],[czStarPts(50,50,4,32,11,-45),0],[czCirc(50,50,22)+czCirc(50,50,18),0,'fill-rule="evenodd"']],L('M50,6V94M6,50H94',1)+D(50,50,3.5));
    case 'axe':return S([['M46,8H54V94H46Z',0],['M54,12C76,8 92,24 94,44C92,62 76,68 54,62Z',0],['M46,22L36,28L46,34Z',0]],L('M62,20Q82,30 86,44Q82,56 62,56',1.2)+L('M46,78H54M46,84H54',1));
    /* five charges added on 2026-11-11, each earned with an easy first-steps achievement (also flag emblems) */
    case 'spyglass':return `<g transform="rotate(-38 50 50)">${S([['M4,43H21V57H4Z',0],['M19,40H46V60H19Z',0],['M44,36.5H81V63.5H44Z',0],['M79,33H96V67H79Z',0],
      ['M18,38H23.5V62H18Z',0],['M43,34.5H48.5V65.5H43Z',0]],L('M7,47H17M27,45H41M53,42H76',1.3)+L('M96,38V62',1.1))}</g>`;
    case 'letter':return S([['M8,24H92V80H8Z',0]],L('M8,24L50,56L92,24',1.5)+L('M8,80L39,48M92,80L61,48',1.2)
      +`<path d="${czStarPts(50,57,12,13,10.8,-90)}" fill="${d}" opacity=".7"/><path d="${czCirc(50,57,6.5)}" fill="none" stroke="${c}" stroke-width="1.3"/>`+L('M46,57H54M50,53V61',1.1));
    case 'signpost':return S([[czCirc(50,10,4.4),0],['M46.5,13H53.5V86H46.5Z',0],['M53.5,19H76L84,26.5L76,34H53.5Z',0],['M46.5,39H25L17,46.5L25,54H46.5Z',0],
      ['M53.5,59H72L79,65.5L72,72H53.5Z',0],['M34,86H66V92H34Z',0]],L('M58,26.5H73M42,46.5H28M58,65.5H69',1.2));
    case 'lantern':return S([[czCirc(50,8,5.5)+czCirc(50,8,2.4),0,'fill-rule="evenodd"'],['M50,13V17',2.2],['M37,26H63L56,17H44Z',0],['M32,26H68V32H32Z',0],
      ['M35,32H65V71H35Z',0],['M31,71H69V78H31Z',0],['M37,78H63L59,88H41Z',0]],
      L('M44,33V70M56,33V70',1.3)+L('M50,41Q43,51 50,63Q57,51 50,41',1.2)+L('M50,50Q47,56 50,61Q53,56 50,50',1)+L('M32,32H68M31,71H69',1.2)+L('M41,21H59',1));
    case 'candle':return S([['M50,4C57,13 60,20 56,27Q54,31 50,31Q46,31 44,27C40,20 43,13 50,4Z',0],['M50,30V37',2.2],['M41,36H59V75H41Z',0],
      ['M14,73H86Q84,84 50,84Q16,84 14,73Z',0],['M43,83H57L62,93H38Z',0],[czCirc(88,72,7.5)+czCirc(88,72,3.6),0,'fill-rule="evenodd"']],
      L('M50,13Q45,21 50,28Q55,21 50,13',1.1)+L('M41,36H59M44,36V44M55,36V41',1.4)+L('M46,48V70',1)+L('M14,73H86',1.2)+L('M38,93H62',1));
    case 'spade':return S([['M45,25L38,9H62L55,25',4.6],['M46.5,23H53.5V60H46.5Z',0],['M43,57H57V66H43Z',0],['M30,64H70L68,84Q63,94 50,97Q37,94 32,84Z',0]],
      L('M50,28V55',1)+L('M43,61.5H57',1.1)+L('M31,69H69',1.3)+L('M50,72V91',1));
    case 'mace':return S([['M48,2H52V13H48Z',0],['M44.5,5.5H55.5V9.5H44.5Z',0],[czCirc(50,17,5),0],['M32,40L28,22L40,29L50,20L60,29L72,22L68,40Z',0],[czCirc(28,20,3.6),0],[czCirc(72,20,3.6),0],
      ['M29,39H71Q70,53 58,58H42Q30,53 29,39Z',0],[czEll(50,62,8,4.8,0),0],['M46,63H54V87H46Z',0],[czEll(50,75,6.5,3.6,0),0],['M43.5,86H56.5L53,97H47Z',0]],
      L('M29,40H71',1.3)+L('M34,47H66',1)+D(40,33,1.7)+D(60,33,1.7)+L('M50,26V38',1)+L('M50,66V72M50,78V85',1));
    /* five free charges added on 2026-11-14 (also flag emblems) */
    case 'portcullis':{const X=[29,39.5,50,60.5,71],P=[['M23,20H77V28H23Z',0]];for(const x of X)P.push([`M${x-2.8},26H${x+2.8}V78L${x},88L${x-2.8},78Z`,0]);for(const y of [39,52,65])P.push([`M23,${y-2.6}H77V${y+2.6}H23Z`,0]);
      /* a chain from each top corner, links alternately seen face-on and edge-on, ending in a ring */
      const bz=[24,22,10,4,1,26,8,57],ch=[];for(let i=0;i<9;i++){const t=(i+.5)/9,[x,y]=czBez(bz,t),[x0,y0]=czBez(bz,t-.02),[x1,y1]=czBez(bz,t+.02),a=Math.atan2(y1-y0,x1-x0)*180/Math.PI;
        ch.push(i%2?[czEll(x,y,3.9,1.3,a),0]:[czEll(x,y,4.1,2.7,a)+czEll(x,y,2.3,1,a),0,'fill-rule="evenodd"']);}
      const ring=czCirc(8.5,63,4.4)+czCirc(8.5,63,2);
      return S([...P,...ch,...ch.map(([p,w,x])=>[p,w,(x?x+' ':'')+MX]),[ring,0,'fill-rule="evenodd"'],[ring,0,'fill-rule="evenodd" '+MX]],L('M23,24H77',1)+X.map(x=>L(`M${x},30V84`,.9)).join(''));}
    case 'escallop':{const n=9,R=40,cy=46,a0=160*Math.PI/180,a1=20*Math.PI/180,q=x=>x.toFixed(2),pt=(a,r)=>[50+r*Math.cos(a),cy+r*Math.sin(a)];
      let e='';const nt=[];for(let i=0;i<=n;i++)nt.push(a0+(a1-a0)*i/n);
      for(let i=0;i<n;i++){const am=(nt[i]+nt[i+1])/2,[cx,cy2]=pt(am,R+9),[px,py]=pt(nt[i+1],R);e+=`Q${q(cx)},${q(cy2)} ${q(px)},${q(py)}`;}
      const [sx,sy]=pt(a0,R),[ex,ey]=pt(a1,R);
      const body=`M41,31C27,34 ${q(sx+1)},${q(sy-14)} ${q(sx)},${q(sy)}${e}C${q(ex-1)},${q(ey-14)} 73,34 59,31Z`;
      /* the grooves run from just below the hinge to each notch in the rim */
      let gr='';for(let i=1;i<n;i++){const [px,py]=pt(nt[i],R-1),f=.16;gr+=`M${q(50+(px-50)*f)},${q(33+(py-33)*f)}L${q(px)},${q(py)}`;}
      return S([[body,0],['M27,19H73L64,32H36Z',0]],L(gr,1.1)+L('M41,20V31M59,20V31',1.1)+L('M27,19H73',1));}
    case 'cornucopia':return S([['M55,28C36,36 18,52 14,70C12,80 18,88 27,85C22,83 20,79 21,75C22,70 25,67 28,65C42,58 60,58 77,49Z',0],[czEll(66,38.5,15,7.5,45),0],
      ['M57,7C60,7 61,11 61,14C65,17 66,23 63,27C60,30 54,30 51,27C48,23 49,17 53,14C53,11 54,7 57,7Z',0],[czCirc(78,23,10),0],['M79,13Q82,5 91,4Q89,12 81,14Z',0],
      [czCirc(87,38,4.6),0],[czCirc(94,43,4.4),0],[czCirc(85,47,4.6),0],[czCirc(92,52,4.4),0],[czCirc(87,57.5,4.2),0]],
      L(czEll(66,38.5,15,7.5,45),1.3)+L('M45,34Q54,46 64,56M33,44Q42,56 48,62M24,55Q30,61 32,67',1.2)+L('M78,13V18M57,4V8',1.3)+L('M73,17Q71,22 73,27',1)+L('M54,16Q52,21 54,25',1));
    case 'windmill':{const hx=50,hy=40,q=x=>x.toFixed(2),pt=(a,u,v)=>{const c=Math.cos(a),s=Math.sin(a);return q(hx+u*c-v*s)+','+q(hy+u*s+v*c);};
      const sails=[],det=[];for(const g of [45,135,225,315]){const a=g*Math.PI/180;sails.push([`M${pt(a,4,0)}L${pt(a,47,0)}`,2.6],[`M${pt(a,13,0)}L${pt(a,46,0)}L${pt(a,46,11)}L${pt(a,13,11)}Z`,0]);
        det.push(`M${pt(a,13,0)}L${pt(a,46,0)}L${pt(a,46,11)}L${pt(a,13,11)}Z`);for(const u of [19.6,26.2,32.8,39.4])det.push(`M${pt(a,u,0)}L${pt(a,u,11)}`);det.push(`M${pt(a,13,5.5)}L${pt(a,46,5.5)}`);}
      return S([['M40,44H60L68,89H32Z',0],['M36,46Q37,30 50,28Q63,30 64,46Z',0],['M25,87H75V94H25Z',0],...sails,[czCirc(hx,hy,5.5),0]],
        `<path d="M45,89V80A5,5 0 0 1 55,80V89Z" fill="${d}" opacity=".6"/>`+L('M36,46H64M38,56H62M25,87H75',1.1)+L(det.join(''),1)+D(hx,hy,2));}
    case 'elephant':return S([[czEll(60,51,27,19,0),0],['M33,60H45V87H33Z',0],['M49,63H58V85H49Z',0],['M68,63H77V85H68Z',0],['M78,58H89V87H78Z',0],[czCirc(30,40,14),0],
      ['M19,44C11,52 9,66 12,78C13,83 19,83 20,79C18,69 20,59 28,52Z',0],['M86,42Q95,50 92,64',2.4],[czEll(92,67,2.6,4.2,10),0],['M27,54Q24,62 14,63Q22,60 22,54Z',0]],
      D(25,36,1.8)+L('M36,30C48,30 50,48 44,58C40,60 36,56 35,52',1.4)+L('M13,66H19M12,72H18',1)+L('M33,82H45M49,81H58M68,81H77M78,82H89',1)+L('M54,40Q60,36 70,38',1)+L('M26,55Q24,61 15,63',1.1));
    /* Kasimir Oduya's flag (the edict “Designed by a Nine-Year-Old”): a motorbike riding to dexter, and a volcano in eruption */
    case 'motorbike':{const W=(x,y)=>{const sp=[];for(let i=0;i<3;i++){const a=i*Math.PI/3+.3,dx=11*Math.cos(a),dy=11*Math.sin(a);sp.push([`M${(x-dx).toFixed(2)},${(y-dy).toFixed(2)}L${(x+dx).toFixed(2)},${(y+dy).toFixed(2)}`,1.8]);}
        return [[czCirc(x,y,17)+czCirc(x,y,11.5),0,'fill-rule="evenodd"'],...sp,[czCirc(x,y,4.2),0]];};
      return S([...W(21,71),...W(78,71),['M3.2,64.5A19,19 0 0 1 37.5,61.5',2.6],['M62,57A19,19 0 0 1 94,60',2.6],['M36,38L21,71',4.4],['M58,61L78,71',4.4],['M37,40L45,62',4],
        ['M36,38L33,28L43,24.5',3.2],['M31,36A7,7 0 0 0 31,50Z',0],['M80,46L72,66',3.2],['M38,45C40,36 52,31 63,37L62,50H41Z',0],['M60,39Q66,34.5 73,38.5Q81,41 91,39.5L89,47H61Z',0],['M42,49H63L61,66H46Z',0]],
        L('M42,43Q50,37 60,39.5',1.2)+L('M63,43.5H87',1.1)+L('M45,54H62M45.5,58H61.5M46,62H61',1)+D(21,71,1.6)+D(78,71,1.6)+L('M28,39A4.5,4.5 0 0 0 28,47',1.1));}
    /* the World City achievements' skyline (11 December 2026), a flag emblem too */
    case 'skyline':return S([['M6,90V56H18V40H24V34H28V40H32V58H40V26H44L46,10L48,26H52V48H58V18H62V8H64V18H68V44H76V36H84V62H94V90Z',0],['M2,90H98V95H2Z',0]],
      L('M9,62H15M9,70H15M9,78H15M21,46H29M21,54H29M21,62H29M21,70H29M21,78H29M43,32H49M43,40H49M43,48H49M43,56H49M43,64H49M43,72H49M43,80H49M54,54H56M54,62H56M54,70H56M54,78H56',2.2)
      +L('M61,24H65M61,32H65M61,40H65M61,48H65M61,56H65M61,64H65M61,72H65M61,80H65M78,42H82M78,50H82M78,58H82M78,66H82M78,74H82M78,82H82M87,68H91M87,76H91M87,84H91',2.2));
    case 'volcano':return S([['M5,93L37,51Q50,57 63,51L95,93Z',0],['M42,53Q45,43 41,32H59Q55,43 58,53Z',0],
        [czCirc(50,23,12),0],[czCirc(36,27,9),0],[czCirc(64,27,9),0],[czCirc(42,13,8.5),0],[czCirc(58,13,8.5),0],[czCirc(26,19,6),0],[czCirc(74,19,6),0],
        ['M36,48L27,40L31,47Z',0],['M64,48L73,40L69,47Z',0],[czCirc(20,37,3),0],[czCirc(80,37,3),0],[czCirc(13,49,2.2),0],[czCirc(87,49,2.2),0]],
      L('M38,52Q50,47 62,52',1.3)+L('M45,56Q42,64 45,71T40,88',1.6)+L('M55,56Q59,66 55,75T60,91',1.6)+L('M30,66L24,76M70,66L76,76M22,83L18,90M78,83L82,90',1.1)
        +L('M41,20A8,8 0 0 1 49,13M57,29A9,9 0 0 0 66,35M29,23A5,5 0 0 1 33,17M44,32Q50,36 56,32',1.1));
    /* flag emblems only */
    case 'royal':{const pe=[];for(const [x,y] of [[27,50],[29,40],[34,32],[41,27.5],[59,27.5],[66,32],[71,40],[73,50],[50,38],[50,48]])pe.push([czCirc(x,y,2.6),0]);
      return S([['M27,62Q26,30 50,27Q74,30 73,62',5.5],['M50,27V62',5],['M20,60H80V78H20Z',0],['M20,60L15,50L28,56ZM80,60L85,50L72,56Z',0],...pe,[czCirc(50,20,6.5),0],['M48,3H52V15H48Z',0],['M44,6.5H56V10.5H44Z',0]],
        L('M20,65H80',1.2)+L(czCirc(32,71,2.6),1.1)+L(czEll(50,71,3.6,3,0),1.1)+L(czCirc(68,71,2.6),1.1));}
    case 'gear':{const p=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;for(const [da,rr] of [[-.21,36],[-.12,45],[.12,45],[.21,36]])p.push((50+rr*Math.cos(a+da)).toFixed(2)+','+(50+rr*Math.sin(a+da)).toFixed(2));}
      const sp=[];for(let i=0;i<6;i++){const a=i*Math.PI/3+.26;sp.push([`M${(50+8*Math.cos(a)).toFixed(2)},${(50+8*Math.sin(a)).toFixed(2)}L${(50+27*Math.cos(a)).toFixed(2)},${(50+27*Math.sin(a)).toFixed(2)}`,6]);}
      return S([['M'+p.join('L')+'Z'+czCirc(50,50,27),0,'fill-rule="evenodd"'],...sp,[czCirc(50,50,11)+czCirc(50,50,4.5),0,'fill-rule="evenodd"']]);}
    case 'fouled':return czCharge('anchor',c,d,flat)+S([['M50,24C70,26 72,42 50,46C29,50 30,64 50,67C67,70 66,82 57,86',3.6]]);
    case 'wave':return S([['M6,32Q17,20 28,32T50,32T72,32T94,32',8],['M6,52Q17,40 28,52T50,52T72,52T94,52',8],['M6,72Q17,60 28,72T50,72T72,72T94,72',8]]);
  }
  return '';
}
/* the unlockable emblems on a flag, sized like the base ones (radius r round x,y) */
function czEmblemSVG(e,x,y,r,col){
  const k={'e-sankofa':'sankofa','e-tulip':'tulip','e-kraken':'kraken','e-aquila':'aquila','e-nowl':'nowl','e-crown':'royal','e-eagle':'eagle','e-gear':'gear','e-anchor':'fouled','e-tree':'tree','e-wave':'wave','e-acorn':'acorn','e-torch':'torch','e-scales':'scales','e-hourglass':'hourglass','e-quill':'quill','e-helm':'helm','e-grapes':'grapes','e-lighthouse':'lighthouse','e-dove':'dove','e-pine':'pine','e-spyglass':'spyglass','e-letter':'letter','e-candle':'candle','e-lantern':'lantern','e-signpost':'signpost','e-spade':'spade','e-mace':'mace','e-portcullis':'portcullis','e-escallop':'escallop','e-cornucopia':'cornucopia','e-windmill':'windmill','e-elephant':'elephant','e-skyline':'skyline','e-motorbike':'motorbike','e-volcano':'volcano'}[e];if(!k)return '';
  const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(k,col,'rgba(0,0,0,.28)',1)}</g>`;
}

/* ── drawing: the coat of arms (shield in a 100 × 120 box) ── */
function czShieldPath(s){switch(s){
  case 'french':return 'M6,6H94V92Q94,104 81,104H63Q54,104 50,116Q46,104 37,104H19Q6,104 6,92Z';
  case 'iberian':return 'M6,6H94V70A44,44 0 0 1 6,70Z';
  case 'swiss':return 'M6,9Q28,17 50,6Q72,17 94,9V60C94,90 72,106 50,116C28,106 6,90 6,60Z';
  case 'oval':return 'M50,4C76,4 94,30 94,60C94,90 76,116 50,116C24,116 6,90 6,60C6,30 24,4 50,4Z';
  case 'lozenge':return 'M50,3L96,60L50,117L4,60Z';
  case 'banner':return 'M8,6H92V114H8Z';
  case 'kite':return 'M50,4C76,4 92,14 92,30C92,62 70,96 50,117C30,96 8,62 8,30C8,14 24,4 50,4Z';
  case 'round':return 'M50,12A48,48 0 1 1 49.99,12Z';
  case 'polish':return 'M6,6Q28,0 50,10Q72,0 94,6Q86,30 94,56C94,90 72,106 50,116C28,106 6,90 6,56Q14,30 6,6Z';
  case 'tudor':return 'M6,14L24,4L50,12L76,4L94,14V52C94,84 74,104 50,116C26,104 6,84 6,52Z';
  case 'royal':return 'M6,8L22,20L36,4L50,18L64,4L78,20L94,8V56C94,88 74,104 50,116C26,104 6,88 6,56Z';
  case 'mural':return 'M6,18H15V6H29V18H43V6H57V18H71V6H85V18H94V56C94,88 74,104 50,116C26,104 6,88 6,56Z';
  /* Black Friday: a price tag, its corners cut and its top drawn to a point */
  case 'midnight':return 'M50,3L76,12L94,30V62C94,92 74,108 50,117C26,108 6,92 6,62V30L24,12Z';
  /* the Old Republic: a legionary's scutum, tall, with rounded corners and bowed sides */
  /* the Age of Sail: a ship's-boat shield, square at the top with scalloped rope bights, coming to a keel */
  /* the African Kingdoms Pack: the curved wall of the Great Enclosure, with its conical tower rising at the top */
  case 'zimbabwe':return 'M6,26Q26,15 41,13V7Q50,1 59,7V13Q74,15 94,26V62C94,90 74,107 50,117C26,107 6,90 6,62Z';
  /* the Tulip Mania Pack: a canal house's stepped gable, four steps a side up to its top */
  case 'gable':return 'M6,40H14V30H24V20H34V10H42V4H58V10H66V20H76V30H86V40H94V62C94,90 74,107 50,117C26,107 6,90 6,62Z';
  case 'rope':return 'M6,10Q17,2 28,10Q39,2 50,10Q61,2 72,10Q83,2 94,10V60C94,88 74,106 50,117C26,106 6,88 6,60Z';
  /* added 2026-11-09: a pointed Gothic arch, and a bouche with a lance rest cut in the chief */
  case 'gothic':return 'M50,3Q76,8 94,24V58C94,88 74,104 50,116C26,104 6,88 6,58V24Q24,8 50,3Z';
  case 'bouche':return 'M6,6H62Q64,22 80,22Q90,22 94,14V56C94,88 74,104 50,116C26,104 6,88 6,56Z';
  case 'scutum':return 'M18,4H82Q92,4 92,14Q95,60 92,106Q92,116 82,116H18Q8,116 8,106Q5,60 8,14Q8,4 18,4Z';
  /* the 100-nation gift: a triumphal arch's rounded attic rising from square shoulders */
  case 'triumph':return 'M6,24H22C22,11 34,3 50,3C66,3 78,11 78,24H94V58C94,90 74,106 50,117C26,106 6,90 6,58Z';
  /* the 200-nation gift: two round arches side by side, meeting over the middle */
  case 'twin':return 'M6,26C6,13 15,5 28,5C40,5 48,12 50,21C52,12 60,5 72,5C85,5 94,13 94,26V58C94,90 74,106 50,117C26,106 6,90 6,58Z';
  /* the 300-nation gift: an arcade of three, one arch narrower than the two above it */
  case 'triarch':return 'M6,26C6,14 12,6 20.7,6C29.4,6 34.6,13 35.3,21C36.1,13 41.3,6 50,6C58.7,6 63.9,13 64.7,21C65.5,13 70.6,6 79.3,6C88,6 94,14 94,26V58C94,90 74,106 50,117C26,106 6,90 6,58Z';
  /* 27 November 2026: the Italian horse-head (testa di cavallo), its corners flaring and its sides drawn in; an
     octagon; a shield whose base forks into two points; and, earned, the crescent-topped pelta of the ancient
     world and an engrailed shield, its chief and flanks scalloped */
  case 'horse':return 'M8,4Q50,16 92,4Q80,32 84,60Q88,94 94,114Q50,103 6,114Q12,94 16,60Q20,32 8,4Z';
  case 'octagon':return 'M32,4H68L94,30V90L68,116H32L6,90V30Z';
  case 'forked':return 'M6,6H94V76Q94,98 80,116Q66,103 50,97Q34,103 20,116Q6,98 6,76Z';
  case 'pelta':return 'M4,8Q26,40 50,13Q74,40 96,8Q97,62 82,90Q68,110 50,117Q32,110 18,90Q3,62 4,8Z';
  case 'engrailed':return 'M6,6Q17,14 28,6Q39,14 50,6Q61,14 72,6Q83,14 94,6Q86,14.5 94,23Q86,31.5 94,40Q86,48.5 94,57C94,88 74,104 50,116C26,104 6,88 6,57Q14,48.5 6,40Q14,31.5 6,23Q14,14.5 6,6Z';
  /* the 750-nation gift: a brilliant-cut diamond seen from the side, its table flat, its crown sloping to the girdle and
     its pavilion bowing in to the point */
  case 'brilliant':return 'M30,5H70L94,30C93,64 72,94 50,117C28,94 7,64 6,30Z';
  default:return 'M6,6H94V48C94,80 74,102 50,116C26,102 6,80 6,48Z';}}
function czDivBody(d,b,sp){
  const R=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${b}"/>`,P=p=>`<path d="${p}" fill="${b}"/>`,K=(p,w)=>`<path d="${p}" fill="none" stroke="${b}" stroke-width="${w}"/>`;
  let s='';
  switch(d){
    case 'pale':return R(50,-5,55,130);
    case 'fess':return R(-5,57,110,70);
    case 'bend':return P('M-5,-5L105,105V125H-5Z');
    case 'bendsin':return P('M105,-5L-5,105V125H105Z');
    case 'quarterly':return R(50,-5,55,62)+R(-5,57,55,70);
    case 'perchev':return P('M-5,125V102L50,46L105,102V125Z');
    case 'persalt':return P('M-5,-5L50,58L-5,125ZM105,-5L50,58L105,125Z');
    case 'chief':return R(-5,-5,110,39);
    case 'fessb':return R(-5,44,110,27);
    case 'paleb':return R(36,-5,28,130);
    case 'bendb':return K('M-5,-5L105,115',24);
    case 'cross':return R(40,-5,20,130)+R(-5,45,110,20);
    case 'saltire':return K('M-5,-6L105,126M105,-6L-5,126',17);
    case 'chevron':return K('M-8,108L50,52L108,108',19);
    case 'bordure':return `<path d="${sp}" fill="none" stroke="${b}" stroke-width="22"/>`;
    case 'paly':for(let i=1;i<6;i+=2)s+=R((i*100/6).toFixed(2),-5,(100/6).toFixed(2),130);return s;
    case 'barry':for(let i=1;i<8;i+=2)s+=R(-5,i*15,110,15);return s;
    case 'chequy':for(let i=0;i<6;i++)for(let j=0;j<8;j++)if((i+j)%2)s+=R((i*100/6).toFixed(2),j*15,(100/6+.3).toFixed(2),15.3);return s;
    case 'pile':return P('M14,-5H86L50,104Z');
    case 'gyronny':for(let k=0;k<8;k+=2){const a=k*Math.PI/4,b2=(k+1)*Math.PI/4,q=v=>v.toFixed(1);s+=P(`M50,58L${q(50+200*Math.cos(a))},${q(58+200*Math.sin(a))}L${q(50+200*Math.cos(b2))},${q(58+200*Math.sin(b2))}Z`);}return s;
  }
  return '';
}
/* ── lines of partition: the edges of a division or an ordinary drawn wavy, indented, embattled… ──
   Each shape is a list of corners [x, y, shaped], shaped saying whether the edge to the next corner takes the line. The
   line's step is measured along the edge's own direction (left to right, or downwards), so the two edges of a fess and
   the stripes of paly run in step; engrailed bites into the shape and invected bulges out of it. At a corner inside the
   shield (a chevron's point, the middle of quarterly) the line eases to nothing, so the edges meet cleanly. */
function czLnSeg(A,B,ln,inw){
  const [P,Am,Q]=CZ_LNP[ln],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<.01)return [[A[0],A[1]],[B[0],B[1]]];
  const ux=dx/L,uy=dy/L,fl=ux<-1e-9||(Math.abs(ux)<=1e-9&&uy<0),cx=fl?-ux:ux,cy=fl?-uy:uy;
  const arc=ln==='engrailed'||ln==='invected',sg=ln==='invected'?-1:1,nx=arc?inw[0]*sg:-cy,ny=arc?inw[1]*sg:cx;
  const s0=A[0]*cx+A[1]*cy,s1=B[0]*cx+B[1]*cy,ds=s1-s0;
  const prof=v=>{const t=v/P-Math.floor(v/P);return ln==='wavy'?Math.sin(2*Math.PI*t):ln==='embattled'?(t<.5?1:-1):arc?Math.sqrt(Math.max(0,1-(2*t-1)**2)):(t<.5?4*t-1:3-4*t);};
  const inS=p=>p[0]>1&&p[0]<99&&p[1]>1&&p[1]<119,ea=inS(A),eb=inS(B),tw=P*.6;
  const pt=(u,v)=>{let w=1;if(ea)w=Math.min(w,u*L/tw);if(eb)w=Math.min(w,(1-u)*L/tw);const o=Am*prof(v)*Math.max(0,w);return [A[0]+dx*u+nx*o,A[1]+dy*u+ny*o];};
  const st=P/Q,lo=Math.min(s0,s1),hi=Math.max(s0,s1),ks=[];for(let k=Math.ceil((lo+1e-6)/st);k*st<hi-1e-6;k++)ks.push(k*st);if(ds<0)ks.reverse();
  const out=[pt(0,s0)];
  for(const v of ks){const u=(v-s0)/ds;if(ln==='embattled'){const e=1e-4*Math.sign(ds);out.push(pt(u,v-e),pt(u,v+e));}else out.push(pt(u,v));}
  out.push(pt(1,s1));return out;
}
function czLnPath(poly,ln){
  let ar=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];ar+=a[0]*b[1]-b[0]*a[1];}
  const q=v=>Math.round(v*10)/10,P=p=>q(p[0])+','+q(p[1]);let d='M'+P(poly[0]);
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];
    if(a[2]){const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;d+=czLnSeg(a,b,ln,ar>0?[-dy/L,dx/L]:[dy/L,-dx/L]).map(p=>'L'+P(p)).join('');}
    else d+='L'+P(b);}
  return d+'Z';
}
/* a band h either side of the line A–B, run on past the shield; a chevron's band, mitred at its point */
function czBand(A,B,h){const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy*h,ny=ux*h,a=[A[0]-ux*15,A[1]-uy*15],b=[B[0]+ux*15,B[1]+uy*15];return [[a[0]+nx,a[1]+ny,1],[b[0]+nx,b[1]+ny,0],[b[0]-nx,b[1]-ny,1],[a[0]-nx,a[1]-ny,0]];}
function czChevPoly(h){
  const L=[-8,108],T=[50,52],R=[108,108],u=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[0]-p[0])/l,(q[1]-p[1])/l];},d1=u(L,T),d2=u(T,R),n1=[-d1[1],d1[0]],n2=[-d2[1],d2[0]],k=1+n1[0]*n2[0]+n1[1]*n2[1],m=[(n1[0]+n2[0])/k,(n1[1]+n2[1])/k];
  const Le=[L[0]-d1[0]*15,L[1]-d1[1]*15],Re=[R[0]+d2[0]*15,R[1]+d2[1]*15],o=(p,n,s)=>[p[0]+n[0]*h*s,p[1]+n[1]*h*s];
  return [[...o(Le,n1,1),1],[...o(T,m,1),1],[...o(Re,n2,1),0],[...o(Re,n2,-1),1],[...o(T,m,-1),1],[...o(Le,n1,-1),0]];
}
function czDivPolys(d){
  const R=(x0,y0,x1,y1,f)=>[[x0,y0,f[0]],[x1,y0,f[1]],[x1,y1,f[2]],[x0,y1,f[3]]];
  switch(d){
    case 'pale':return [R(50,-5,105,125,[0,0,0,1])];
    case 'fess':return [R(-5,57,105,125,[1,0,0,0])];
    case 'bend':return [[[-5,-5,1],[105,105,0],[105,125,0],[-5,125,0]]];
    case 'bendsin':return [[[105,-5,1],[-5,105,0],[-5,125,0],[105,125,0]]];
    case 'quarterly':return [R(50,-5,105,57,[0,0,1,1]),R(-5,57,50,125,[1,1,0,0])];
    case 'perchev':return [[[-5,102,1],[50,46,1],[105,102,0],[105,125,0],[-5,125,0]]];
    case 'persalt':return [[[-5,-5,1],[50,58,1],[-5,125,0]],[[105,-5,1],[50,58,1],[105,125,0]]];
    case 'chief':return [R(-5,-5,105,34,[0,0,1,0])];
    case 'fessb':return [R(-5,44,105,71,[1,0,1,0])];
    case 'paleb':return [R(36,-5,64,125,[0,1,0,1])];
    case 'bendb':return [czBand([-5,-5],[105,115],12)];
    case 'cross':return [R(40,-5,60,125,[0,1,0,1]),R(-5,45,105,65,[1,0,1,0])];
    case 'saltire':return [czBand([-5,-6],[105,126],8.5),czBand([105,-6],[-5,126],8.5)];
    case 'chevron':return [czChevPoly(9.5)];
    case 'pile':return [[[14,-5,0],[86,-5,1],[50,104,1]]];
    case 'paly':return [1,3,5].map(i=>R(i*100/6,-5,(i+1)*100/6,125,[0,1,0,1]));
    case 'barry':return [1,3,5,7].map(i=>R(-5,i*15,105,i*15+15,[1,0,1,0]));
  }
  return [];
}
/* a division or an ordinary with its line, each piece a path of its own (so overlapping pieces never cancel) */
function czDivLn(d,b,ln){return czDivPolys(d).map(p=>`<path d="${czLnPath(p,ln)}" fill="${b}"/>`).join('');}
/* a field semé: the small charge strewn in staggered rows, drawn once and used again */
function czSeme(k,col,dk,id){let u='';for(let r=0;r<9;r++)for(let c=0;c<7;c++){const x=(r%2?14:6)+c*16,y=4+r*15;if(x<=102)u+=`<use href="#${id}sm" x="${x-6.5}" y="${y-6.5}"/>`;}return `<defs><g id="${id}sm" transform="scale(.13)">${czCharge(k,col,dk)}</g></defs>${u}`;}
/* a canton in dexter chief, or an inescutcheon (the shield's own shape, small) in the middle; either may bear a charge */
function czCanton(a,F,sp){
  const t=a.cqt||'ermine',ct=a.cqct||'or',art=a.cqc&&czU(a.cqc)?czCharge(a.cqc.slice(2),F(ct),czDk(ct)):'';
  if(a.cq==='canton')return `<rect x="-5" y="-5" width="41" height="41" fill="${F(t)}" stroke="#151515" stroke-width=".8"/>${art?`<g transform="translate(9 9) scale(.24)">${art}</g>`:''}`;
  const s=.34;return `<g transform="translate(${50-50*s} ${+(58-60*s).toFixed(2)}) scale(${s})"><path d="${sp}" fill="${F(t)}" stroke="#151515" stroke-width="2.6"/>${art?`<g transform="translate(22 28) scale(.56)">${art}</g>`:''}</g>`;
}
function czChargePos(a){
  let [x,y,s]={gable:[50,60,.54],zimbabwe:[50,61,.54],lozenge:[50,60,.46],oval:[50,60,.54],iberian:[50,55,.56],banner:[50,60,.6],swiss:[50,58,.54]}[a.s]||[50,56,.56];
  if(a.d==='chief'){y+=13;s*=.8;}else if(a.d==='bordure')s*=.8;else if(CZ_ORD[a.d])s*=.92;
  return {x,y,s};
}
/* where the charges stand: one, or two or three in their arrangement (a.ca: two and one, in fess, in pale, in bend, in
   chief, facing each other or back to back), five in cross, six or eight in orle, moved and scaled by the Arms Studio
   (a.px, a.py, a.ps); each [x, y, scale] of the 100-unit charge box, and a fourth, 1, for a charge turned to face the
   other way. The arrangements of 17 December 2026 are drawn in to keep inside the shield where the page can measure it
   (czArrFit); the older ones stand as they always have */
function czChargeSpots(a){
  const p=czChargePos(a),x=typeof a.px==='number'?a.px:p.x,y=typeof a.py==='number'?a.py:p.y,s=p.s*(a.ps||1),n=a.cn>1?a.cn:1,u=s/.56;
  if(n===1)return [[x,y,s]];
  const fit=sp=>typeof czArrFit==='function'?czArrFit(a,sp,x,y,a.ps||1):sp;
  if(n===5){const k=s*.4,d=27*u;return fit([[x,y-d,k],[x-d,y,k],[x,y,k],[x+d,y,k],[x,y+d,k]]);}
  if(n===6||n===8){const k=s*(n===8?.3:.34),rx=33*u,ry=40*u,m=2.4;
    return fit((n===8?[-90,-45,0,45,90,135,180,225]:[-120,-60,0,60,120,180]).map(g=>{const t=g*Math.PI/180,c=Math.cos(t),si=Math.sin(t),r=1/Math.pow(Math.pow(Math.abs(c),m)+Math.pow(Math.abs(si),m),1/m);return [x+rx*c*r,y+ry*si*r,k];}));}
  const k=s*(n===2?.6:.48);
  if(a.ca==='pale')return n===2?[[x,y-15,k],[x,y+15,k]]:[[x,y-24,k],[x,y,k],[x,y+24,k]];
  if(a.ca==='fess')return n===2?[[x-17,y,k],[x+17,y,k]]:[[x-26,y,k],[x,y,k],[x+26,y,k]];
  if(a.ca==='bend')return fit(n===2?[[x-15*u,y-17*u,k],[x+15*u,y+17*u,k]]:[[x-23*u,y-26*u,k*.92],[x,y,k*.92],[x+23*u,y+26*u,k*.92]]);
  if(a.ca==='chief'){const c=y-37*u,kc=s*(n===2?.42:.36);return fit(n===2?[[x-18*u,c,kc],[x+18*u,c,kc]]:[[x-27*u,c,kc],[x,c,kc],[x+27*u,c,kc]]);}
  if(n===2&&a.ca==='resp')return fit([[x-18*u,y,k,1],[x+18*u,y,k]]);
  if(n===2&&a.ca==='addo')return fit([[x-18*u,y,k],[x+18*u,y,k,1]]);
  return n===2?[[x-17,y,k],[x+17,y,k]]:[[x-17,y-12,k],[x+17,y-12,k],[x,y+15,k]];
}
/* the full achievement round the shield: mantling behind, a crest above, supporters beside, a compartment beneath */
function czArmsExt(a,id,F,c1,c2){
  const dk='#151515',sup=czHas(CZ_SUP,a.su)||czHas(CZ_SUP_X,a.su)||czSupOk(a.su)?a.su:'',cr=czHas(CZ_CREST,a.cr)?a.cr:'',cm=czHas(CZ_COMP,a.cm)?a.cm:'',mn=czHas(CZ_MN,String(a.mn))?a.mn:0;let back='',front='';
  /* mantling, each style drawn on the dexter side and mirrored: 1 in the shield's tinctures, 2 leafy, 3 a robe of estate
     (crimson, lined with ermine, hung from a gold cord), 4 ribbons */
  const MR='transform="matrix(-1 0 0 1 100 0)"',both=g=>g+`<g ${MR}>${g}</g>`;
  if(mn===1)back+=`<path d="M50,-12C14,-8 -24,12 -32,58C-26,48 -16,45 -8,51C-18,68 -22,88 -12,104C-4,82 0,52 6,22Z" fill="${c1}" stroke="${dk}" stroke-width="1"/><path d="M50,-12C86,-8 124,12 132,58C126,48 116,45 108,51C118,68 122,88 112,104C104,82 100,52 94,22Z" fill="${c1}" stroke="${dk}" stroke-width="1"/><path d="M-32,58C-26,48 -16,45 -8,51M132,58C126,48 116,45 108,51M-12,104C-6,90 -6,74 -2,60M112,104C106,90 106,74 102,60" fill="none" stroke="${c2}" stroke-width="4" stroke-linecap="round"/>`;
  else if(mn===2)back+=both(`<path d="M50,-12C30,-12 6,-6 -10,8C-2,8 2,12 2,18C-10,20 -20,28 -26,42C-18,38 -10,38 -6,44C-16,52 -24,64 -24,80C-16,72 -8,70 -4,74C-10,84 -12,96 -8,108C-2,98 2,90 6,84C4,70 6,40 14,18C24,4 38,-6 50,-6Z" fill="${c1}" stroke="${dk}" stroke-width="1"/><path d="M2,18C-4,24 -8,32 -10,38M-6,44C-12,52 -16,60 -18,68M-4,74C-6,82 -8,90 -8,100M14,18C8,30 6,44 6,60" fill="none" stroke="${c2}" stroke-width="3.2" stroke-linecap="round"/>`);
  else if(mn===3)back+=`<path d="M50,-14C34,-10 20,6 10,26C-4,60 -16,100 -26,140H126C116,100 104,60 90,26C80,6 66,-10 50,-14Z" fill="${F('ermine')}" stroke="${dk}" stroke-width=".8"/>`+both(`<path d="M50,-24C24,-24 -24,-18 -44,-6C-50,40 -54,96 -56,140H-26C-16,100 -4,60 10,26C20,6 34,-10 50,-14Z" fill="#8E1B2B" stroke="${dk}" stroke-width="1"/><path d="M10,26C-4,60 -16,100 -26,140H-14C-6,102 4,64 16,30Z" fill="${F('ermine')}" stroke="${dk}" stroke-width=".8"/><circle cx="-44" cy="-6" r="3" fill="#E2B13C" stroke="${dk}" stroke-width=".8"/>`)+`<path d="M-44,-6Q50,-36 144,-6" fill="none" stroke="#E2B13C" stroke-width="2.6"/>`;
  else if(mn===4){const rb=`M44,-6C24,-2 0,8 -14,30C-22,44 -26,62 -22,84C-18,98 -24,110 -32,118M40,0C26,10 12,24 4,46C-2,64 0,84 -6,102`;back+=both(`<path d="${rb}" fill="none" stroke="${dk}" stroke-width="9.6" stroke-linecap="round"/><path d="${rb}" fill="none" stroke="${c1}" stroke-width="7.6" stroke-linecap="round"/><path d="${rb}" fill="none" stroke="${c2}" stroke-width="2.4" stroke-linecap="round"/>`);}
  if(cm==='grass')back+=`<path d="M-58,134Q50,106 158,134V150H-58Z" fill="#3F7A3A" stroke="${dk}" stroke-width="1"/><path d="M-40,128l3,-6l3,6M-10,121l3,-7l3,7M104,121l3,-7l3,7M134,128l3,-6l3,6" fill="none" stroke="#2C5A28" stroke-width="1.2"/>`;
  else if(cm==='rock')back+=`<path d="M-58,150L-44,124L-20,118L8,112L40,116L72,110L104,116L132,120L150,128L158,150Z" fill="#8A8D90" stroke="${dk}" stroke-width="1"/><path d="M-20,118L-12,132M40,116L46,134M104,116L98,132" stroke="#5E6164" stroke-width="1"/>`;
  else if(cm==='waves')back+=`<path d="M-58,128Q-44,120 -30,128T-2,128T26,128T54,128T82,128T110,128T138,128T158,126V150H-58Z" fill="#2E6FA6" stroke="${dk}" stroke-width="1"/><path d="M-58,138Q-44,130 -30,138T-2,138T26,138T54,138T82,138T110,138T138,138" fill="none" stroke="#BFE0F2" stroke-width="1.4"/>`;
  else if(cm==='walls'){let p='M-58,150V126';for(let x=-58;x<158;x+=18)p+=`H${x+9}V119H${Math.min(158,x+18)}V126`;back+=`<path d="${p}V150Z" fill="#B9A588" stroke="${dk}" stroke-width="1"/><path d="M-58,134H158M-58,142H158M-40,126V134M-4,126V134M32,126V134M68,126V134M104,126V134M140,126V134M-22,134V142M14,134V142M50,134V142M86,134V142M122,134V142" fill="none" stroke="#8F7D62" stroke-width=".8"/>`;}
  else if(cm==='ice')back+=`<path d="M-58,150L-50,126L-30,120L-10,128L14,118L40,124L66,116L92,124L118,118L140,126L158,122V150Z" fill="#DDEFF7" stroke="${dk}" stroke-width="1"/><path d="M-30,120L-24,136M14,118L10,134M66,116L72,132M118,118L112,136" fill="none" stroke="#9CC7DD" stroke-width="1"/>`;
  else if(cm==='dunes')back+=`<path d="M-58,150V132Q-30,112 0,128Q30,140 60,120Q90,106 120,126Q140,136 158,124V150Z" fill="#D9B36C" stroke="${dk}" stroke-width="1"/><path d="M-40,138Q-26,132 -12,138M70,132Q86,124 102,132M124,142Q136,138 148,142" fill="none" stroke="#B48C45" stroke-width="1"/>`;
  else if(cm==='clouds')back+=`<path d="M-58,150V134A12,12 0 0 1 -38,124A14,14 0 0 1 -12,120A14,14 0 0 1 14,122A15,15 0 0 1 42,118A14,14 0 0 1 68,120A15,15 0 0 1 96,120A14,14 0 0 1 122,124A12,12 0 0 1 146,126A10,10 0 0 1 158,132V150Z" fill="#F4F6F8" stroke="${dk}" stroke-width="1"/><path d="M-30,136A10,10 0 0 1 -12,132M60,134A10,10 0 0 1 78,130M118,138A9,9 0 0 1 134,134" fill="none" stroke="#B8C3CC" stroke-width="1"/>`;
  else if(cm==='books'){const bk=(x,y,w,c)=>`<rect x="${x}" y="${y}" width="${w}" height="8" rx="1.5" fill="${c}" stroke="${dk}" stroke-width=".8"/><path d="M${x+3},${y+4}H${x+w-3}" stroke="#E2B13C" stroke-width=".8"/>`;back+=`<path d="M-58,134H158V150H-58Z" fill="#6B4A2A" stroke="${dk}" stroke-width="1"/>`+bk(-56,126,50,'#8A2846')+bk(-52,118,44,'#2457A6')+bk(-55,110,48,'#23804A')+bk(106,126,50,'#23804A')+bk(110,118,44,'#8A2846')+bk(107,110,48,'#2457A6');}
  else if(cm==='coins')back+=`<path d="M-58,150C-40,126 -20,122 0,134C20,126 80,126 100,134C120,122 140,126 158,150Z" fill="#E2B13C" stroke="${dk}" stroke-width="1"/>${[[-40,140],[-24,132],[-10,142],[40,140],[60,140],[110,142],[124,132],[140,140]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="6" ry="2.6" fill="#F0C75A" stroke="#A8771E" stroke-width=".8"/>`).join('')}`;
  /* supporters: the dexter one (su, sut) and the sinister one, its own beast or tincture where su2, sut2 say */
  if(sup){const s2=a.su2&&(czHas(CZ_SUP,a.su2)||czSupOk(a.su2))?a.su2:sup,t1=a.sut||'or',t2=a.sut2||t1;
    const art=(k,t,sid)=>k==='animal'?(typeof cuBeastArt==='function'?cuBeastArt(sid,a.san||'otter',dk,F(t),0,0,58,1,1):''):czCharge(k,F(t),czDk(t));
    const one=art(sup,t1,id+'s'),two=s2===sup&&t2===t1?one:art(s2,t2,id+'s2');
    const at=(k,r,g)=>k==='animal'?`<g transform="translate(${r?134:-34} 56) scale(${r?'-.8 .8':'.8'})">${g}</g>`:`<g transform="translate(${r?166:-66} 22) scale(${r?'-.64 .64':'.64'})">${g}</g>`;
    front+=at(sup,0,one)+at(s2,1,two);}
  const wreath=`<path d="M28,-4Q50,-12 72,-4L72,-10Q50,-18 28,-10Z" fill="${c1}" stroke="${dk}" stroke-width="1"/>${[33,43,53,63].map(x=>`<path d="M${x},-6l5,-6" stroke="${c2}" stroke-width="3"/>`).join('')}`;
  if(cr==='helm')front+=`<path d="M37,-4Q37,-33 50,-35Q63,-33 63,-4Z" fill="#9AA3AA" stroke="${dk}" stroke-width="1.2"/><path d="M40,-22H60M41,-16H59M42,-10H58" stroke="${dk}" stroke-width="1"/><path d="M33,-39Q50,-47 67,-39L63,-33Q50,-39 37,-33Z" fill="${c2}" stroke="${dk}" stroke-width="1"/>`;
  else if(cr==='crown')front+=`<path d="M30,-4L27,-30L39,-18L50,-36L61,-18L73,-30L70,-4Z" fill="#E2B13C" stroke="${dk}" stroke-width="1.2"/><circle cx="27" cy="-31" r="2.6" fill="#E2B13C" stroke="${dk}"/><circle cx="50" cy="-37" r="2.6" fill="#E2B13C" stroke="${dk}"/><circle cx="73" cy="-31" r="2.6" fill="#E2B13C" stroke="${dk}"/><rect x="30" y="-10" width="40" height="6" fill="#C0282D" stroke="${dk}"/>`;
  else if(cr==='coronet')front+=`<rect x="28" y="-12" width="44" height="8" rx="2" fill="#E2B13C" stroke="${dk}" stroke-width="1.2"/>${[32,41,50,59,68].map(x=>`<circle cx="${x}" cy="-15" r="3" fill="#F2F1EA" stroke="${dk}" stroke-width=".8"/>`).join('')}`;
  else if(cr==='mural')front+=`<path d="M28,-4V-22H34V-28H40V-22H46V-28H54V-22H60V-28H66V-22H72V-4Z" fill="#B9A588" stroke="${dk}" stroke-width="1.2"/><path d="M28,-13H72M40,-22V-13M60,-22V-13M50,-13V-4" stroke="${dk}" stroke-width=".8"/>`;
  else if(cr==='star'||cr==='wreath'){front+=wreath;if(cr==='star')front+=`<path d="${czStarPts(50,-26,5,12,5,-90)}" fill="${c2}" stroke="${dk}" stroke-width="1"/>`;}
  else if(cr==='plumes'){const pl=`<path d="M50,-10C44,-22 44,-36 50,-48C54,-44 56,-40 53,-36C57,-32 56,-26 53,-22C55,-18 53,-14 50,-10Z" fill="#F2F1EA" stroke="${dk}" stroke-width="1"/><path d="M50,-11C48,-24 48,-36 50,-45" fill="none" stroke="#9EA3A8" stroke-width=".8"/>`;front+=`<g transform="rotate(-26 50 -10)">${pl}</g><g transform="rotate(26 50 -10)">${pl}</g>${pl}<rect x="41" y="-11" width="18" height="7" rx="2" fill="#E2B13C" stroke="${dk}" stroke-width="1"/>`;}
  else if(cr==='cap')front+=`<path d="M34,-12Q34,-38 50,-40Q66,-38 66,-12Z" fill="#C0282D" stroke="${dk}" stroke-width="1.2"/><path d="M28,-4V-14Q50,-22 72,-14V-4Q50,-12 28,-4Z" fill="${F('ermine')}" stroke="${dk}" stroke-width="1"/>`;
  else if(cr==='wings'){const wg=`<path d="M48,-12C40,-14 30,-22 26,-42C32,-38 36,-39 38,-44C40,-38 44,-37 46,-42C47,-32 49,-22 48,-12Z" fill="${c2}" stroke="${dk}" stroke-width="1"/><path d="M46,-16C40,-20 34,-26 31,-34M47,-22C44,-26 42,-30 41,-36" fill="none" stroke="${dk}" stroke-width=".7"/>`;front+=wreath+wg+`<g ${MR}>${wg}</g>`;}
  else if(cr==='ch'&&a.crc&&czU(a.crc)){const t=a.crt||a.t[1];front+=wreath+`<g transform="translate(34 -44) scale(.32)">${czCharge(a.crc.slice(2),F(t),czDk(t))}</g>`;}
  return {back,front,top:cr?-50:mn===3?-28:mn?-16:-4,bot:cm?152:mn===3?142:124,side:!!(sup||mn||cm)};
}
function czArmsSVG(a,o){
  o=o||{};const id='cza'+(++czSeq),sp=czShieldPath(a.s),F=t=>t==='gilt'?`url(#${id}au)`:t==='pgreen'?`url(#${id}pg)`:t==='nacre'?`url(#${id}nc)`:CZ_FUR[t]?`url(#${id}f${t})`:CZ_TINCT[t][1],c1=F(a.t[0]),c2=F(a.t[1]),mot0=a.m&&a.mt?a.mt:o.motto,mot=mot0?czText(mot0,80):'';
  /* the charges: the second and third in tinctures of their own where a.cx gives them, all turned as a.cp says */
  const cpT=czHas(CZ_CP,a.cp)?CZ_CP[a.cp][2]:'',cxt=i=>i&&Array.isArray(a.cx)&&a.cx[i-1]?a.cx[i-1]:a.ct;
  let ch='';if(a.c&&czU(a.c)){const arts={};ch=czChargeSpots(a).map(([x,y,s,f],i)=>{const t=cxt(i),art=arts[t]||(arts[t]=czCharge(a.c.slice(2),F(t),czDk(t))),own=cpT?`<g transform="${cpT}">${art}</g>`:art;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(3)})">${f?`<g transform="matrix(-1 0 0 1 100 0)">${own}</g>`:own}</g>`;}).join('');}
  if(a.c2&&czU(a.c2)){const s=.24;ch+=`<g transform="translate(${(50-50*s).toFixed(2)},${(17-50*s).toFixed(2)}) scale(${s})">${czCharge(a.c2.slice(2),F(a.ct2||'or'),czDk(a.ct2))}</g>`;}
  const div=a.ln&&czHas(CZ_LN,a.ln)&&czLnOk(a.d)?czDivLn(a.d,c2,a.ln):czDivBody(a.d,c2,sp);
  const ord=a.or&&CZ_ORD[a.or]?(a.lo&&czHas(CZ_LN,a.lo)&&czLnOk(a.or)?czDivLn(a.or,F(a.ot||'or'),a.lo):czDivBody(a.or,F(a.ot||'or'),sp)):'';
  /* a field semé, under the ordinary and the charges; a canton or an inescutcheon over all */
  const sm=a.sm&&czU(a.sm)?czSeme(a.sm.slice(2),F(a.smt||'or'),czDk(a.smt||'or'),id):'',cq=a.cq&&czHas(CZ_CQ,a.cq)?czCanton(a,F,sp):'';
  const uses=k=>a.t[0]===k||(a.d!=='plain'&&a.t[1]===k)||(ch&&a.ct===k)||(ch&&Array.isArray(a.cx)&&a.cx.includes(k))||a.ot===k||a.ct2===k||a.sut===k||a.sut2===k||(sm&&(a.smt||'or')===k)||(cq&&((a.cqt||'ermine')===k||a.cqc&&(a.cqct||'or')===k))||(a.cr==='ch'&&(a.crt||a.t[1])===k);
  const au=(uses('gilt')?czGiltDef(id+'au',!o.label):'')+(uses('pgreen')?czPgDef(id+'pg',!o.label):'')+(uses('nacre')?czNacreDef(id+'nc',!o.label):'');
  /* the full achievement shows where the arms stand as themselves (with a label, or o.full); small places keep the shield */
  const X=(o.label||o.full)&&!o.shield&&(a.cr||a.su||a.mn||a.cm)?czArmsExt(a,id,F,c1,c2):null;
  /* the furs, each a pattern of its own: those the arms use, and ermine for the cap of maintenance and the robe's lining */
  const fu=Object.keys(CZ_FUR).filter(k=>uses(k)||k==='ermine'&&X&&(a.cr==='cap'||a.mn===3)).map(k=>czFurDef(id+'f'+k,k)).join('');
  const vb=X?`${X.side?-66:-16} ${X.top} ${X.side?232:132} ${Math.max(mot?162:X.bot,X.bot)-X.top}`:mot?'-16 -3 132 164':'-3 -3 106 126';
  return `<svg class="cz-arms${o.cls?' '+o.cls:''}" viewBox="${vb}" ${o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"'}><defs>${au}${fu}<clipPath id="${id}"><path d="${sp}"/></clipPath><radialGradient id="${id}g" cx=".3" cy=".2" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></radialGradient></defs>
${X?X.back:''}<g clip-path="url(#${id})"><rect x="-5" y="-5" width="110" height="130" fill="${c1}"/>${div}${sm}${ord}${a.s==='linden'?sgLinden(a,F):''}${a.s==='paperfan'?fwRibs():''}${a.s==='quatrelight'?vtQuarry():''}${ch}${cq}<rect x="-5" y="-5" width="110" height="130" fill="url(#${id}g)"/></g><path d="${sp}" class="cz-ol" fill="none" stroke-width="2.6" stroke-linejoin="round"/>${X?X.front:''}${mot?czScroll(mot,id,o.scr):''}</svg>`;
}
/* Shining gold: gold shaded like metal, its highlight sweeping slowly across the shield. The gradient repeats every
   220×260 units, so a translate of one period loops without a seam. Only the arms shown as themselves (with a label:
   the nation page, the big preview, a province, a city) move; the small tiles and reduced motion keep it still. */
function czGiltDef(gid,still){
  const mv=!still&&!mfxRM();
  return `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="220" y2="260" spreadMethod="repeat" gradientTransform="translate(-60 -70)"><stop offset="0" stop-color="#A8771E"/><stop offset=".36" stop-color="#E2AF38"/><stop offset=".47" stop-color="#FBE08C"/><stop offset=".5" stop-color="#FFF8DC"/><stop offset=".53" stop-color="#FBE08C"/><stop offset=".64" stop-color="#E2AF38"/><stop offset="1" stop-color="#A8771E"/>${mv?'<animateTransform attributeName="gradientTransform" type="translate" from="-280 -330" to="-60 -70" dur="5s" repeatCount="indefinite"/>':''}</linearGradient>`;
}
/* Past Green: a sea green that drifts through a pale, warm glow and back, like a good holiday half remembered. Like
   Shining gold it moves only where the arms are shown as themselves, and keeps still for reduced motion. */
function czPgDef(gid,still){
  const mv=!still&&!mfxRM();
  return `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="240" spreadMethod="reflect" gradientTransform="translate(-40 -50)"><stop offset="0" stop-color="#1E8C6E"/><stop offset=".3" stop-color="#34B58E"/><stop offset=".5" stop-color="#8FDDB4"/><stop offset=".6" stop-color="#E9E7A6"/><stop offset=".72" stop-color="#5CC7A2"/><stop offset="1" stop-color="#1E8C6E"/>${mv?'<animateTransform attributeName="gradientTransform" type="translate" values="-40 -50;-140 -170;-40 -50" dur="9s" repeatCount="indefinite"/>':''}</linearGradient>`;
}
/* scr: the nation's script, where it writes its motto in its own letters (scrCurve along the middle of the band) */
function czScroll(t,id,scr){
  const fs=Math.max(3.6,Math.min(8.4,104/(t.length*.66+2))).toFixed(2),band=`<path d="M-2,127L-13,129L-8,136L-13,144L-2,142Z" class="cz-sc-e"/><path d="M102,127L113,129L108,136L113,144L102,142Z" class="cz-sc-e"/><path d="M-2,124Q50,140 102,124L102,140Q50,156 -2,140Z" class="cz-sc"/>`;
  if(scr){let g='';try{g=scrCurve(scr,t,[[-2,132],[50,148],[102,132]],Math.min(7.6,+fs*1.05),98,'#3b2f17');}catch(e){}if(g)return band+g;}
  return band+`<path id="${id}m" d="M-2,135.5Q50,151.5 102,135.5" fill="none"/><text class="cz-sc-t" font-size="${fs}" text-anchor="middle"><textPath href="#${id}m" startOffset="50%">${esc(t.toUpperCase())}</textPath></text>`;
}

/* ── drawing: frames round the flag (300 units wide; the flag sits at x,y with width w) ── */
const CZ_FR={'f-double':[12,12,276],'f-parchment':[20,20,260],'f-gilt':[16,16,268],'f-laurel':[24,12,252,40],'f-iron':[18,18,264],'f-rope':[17,17,266],'f-ivy':[13,13,274],'f-deco':[22,22,256],'f-stars':[27,27,246]};
function czFramed(f,inner){
  const g=CZ_FR[f];if(!g)return `<div class="flag-frame">${inner}</div>`;
  const [x,y,w,bot]=g,H=+(y+w*2/3+(bot||y)).toFixed(2),id='czf'+(++czSeq),[back,front]=czFrameArt(f,H,id);
  const pos=`left:${(x/3).toFixed(3)}%;top:${(y/H*100).toFixed(3)}%;width:${(w/3).toFixed(3)}%`;
  return `<div class="czf czf-${f.slice(2)}" style="aspect-ratio:300/${H}"><svg class="czf-b" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true">${back}</svg><div class="flag-frame" style="${pos}">${inner}</div>${front?`<svg class="czf-o" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true">${front}</svg>`:''}</div>`;
}
function czPerim(x,y,w,h,n){
  const P=2*(w+h),out=[];for(let i=0;i<n;i++){let d=i*P/n,px,py,a;
    if(d<w){px=x+d;py=y;a=0;}else if((d-=w)<h){px=x+w;py=y+d;a=90;}else if((d-=h)<w){px=x+w-d;py=y+h;a=180;}else{d-=w;px=x;py=y+h-d;a=270;}out.push([px,py,a]);}
  return out;
}
function czBez(p,t){const u=1-t;return [u*u*u*p[0]+3*u*u*t*p[2]+3*u*t*t*p[4]+t*t*t*p[6],u*u*u*p[1]+3*u*u*t*p[3]+3*u*t*t*p[5]+t*t*t*p[7]];}
function czFrameArt(f,H,id){
  const q=v=>(+v).toFixed(2),Rr=(i,cls,sw,x)=>`<rect x="${i}" y="${i}" width="${q(300-2*i)}" height="${q(H-2*i)}" fill="none"${cls?` class="${cls}"`:''} stroke-width="${sw}"${x||''}/>`;
  switch(f){
    case 'f-double':return [`<rect width="300" height="${H}" class="czf-sheet"/>`+Rr(2,'czf-ink',3)+Rr(7.5,'czf-ink',1),''];
    case 'f-parchment':{const r=rng(91),pts=[];const edge=(x0,y0,x1,y1)=>{const n=Math.round(Math.hypot(x1-x0,y1-y0)/9);for(let i=0;i<n;i++){const t=i/n,j=(r()-.5)*2.6;const nx=y1-y0?1:0,ny=x1-x0?1:0;pts.push(q(x0+(x1-x0)*t+nx*j)+','+q(y0+(y1-y0)*t+ny*j));}};
      edge(3,3,297,3);edge(297,3,297,H-3);edge(297,H-3,3,H-3);edge(3,H-3,3,3);
      return [`<defs><radialGradient id="${id}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#f7eed6"/><stop offset=".7" stop-color="#ecdcb4"/><stop offset="1" stop-color="#d7bd86"/></radialGradient></defs><path d="M${pts.join('L')}Z" fill="url(#${id})" stroke="#b69a60" stroke-width=".8"/>`+Rr(11,'',.8,' stroke="#a88a4f" stroke-opacity=".7"')+Rr(14,'',.5,' stroke="#a88a4f" stroke-opacity=".5"'),''];}
    case 'f-gilt':{let orn='';for(const [cx,cy] of [[8,8],[292,8],[8,H-8],[292,H-8],[150,8],[150,H-8],[8,H/2],[292,H/2]])orn+=`<path d="M${q(cx)},${q(cy-4.5)}L${q(cx+4.5)},${q(cy)}L${q(cx)},${q(cy+4.5)}L${q(cx-4.5)},${q(cy)}Z" fill="#fff3c8" fill-opacity=".85" stroke="#7a560f" stroke-width=".6"/>`;
      return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6416"/><stop offset=".2" stop-color="#f2d98b"/><stop offset=".42" stop-color="#b48a2c"/><stop offset=".6" stop-color="#f8e7a9"/><stop offset=".8" stop-color="#a27923"/><stop offset="1" stop-color="#e3c372"/></linearGradient></defs><rect width="300" height="${H}" fill="url(#${id})"/>`+Rr(1,'',1.2,' stroke="#fff7d8" stroke-opacity=".7"')+Rr(13.5,'',1.4,' stroke="#5e420b" stroke-opacity=".75"')+Rr(3.5,'',.7,' stroke="#6b4b0f" stroke-opacity=".6"')+orn,''];}
    case 'f-laurel':{const br=[150,212,72,216,6,176,13,34];let lv='';const N=15;
      for(let i=0;i<N;i++){const t=.05+i*(.9/(N-1)),[x,y]=czBez(br,t),[x2,y2]=czBez(br,t+.01),ang=Math.atan2(y2-y,x2-x)*180/Math.PI;for(const sd of [-1,1]){const sz=16-6*t;lv+=`<path d="M0,0Q${q(sz*.45)},${q(-sz*.32)} ${q(sz)},0Q${q(sz*.45)},${q(sz*.32)} 0,0Z" transform="translate(${q(x)},${q(y)}) rotate(${q(ang+sd*38)})" fill="${(i+(sd>0?1:0))%2?'#5b8233':'#46692a'}" stroke="#2f4a19" stroke-width=".5"/>`;}}
      const half=`<path d="M${br[0]},${br[1]}C${br[2]},${br[3]} ${br[4]},${br[5]} ${br[6]},${br[7]}" fill="none" stroke="#3f5f22" stroke-width="1.8"/>${lv}`;
      return ['',`${half}<g transform="matrix(-1 0 0 1 300 0)">${half}</g><path d="M150,211L134,203L136,217ZM150,211L166,203L164,217Z" fill="#b3302a" stroke="#6e1612" stroke-width=".6"/><path d="M147,213L139,226L144,225L146,230L150,214ZM153,213L161,226L156,225L154,230L150,214Z" fill="#9c2621"/><circle cx="150" cy="211" r="4" fill="#c63a32" stroke="#6e1612" stroke-width=".6"/>`];}
    case 'f-iron':{let rv='';for(const [x,y] of czPerim(9,9,282,H-18,Math.round((282+H-18)*2/24)))rv+=`<circle cx="${q(x)}" cy="${q(y)}" r="3.3" fill="url(#${id}r)" stroke="#1f2428" stroke-width=".6"/>`;
      return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b737b"/><stop offset=".5" stop-color="#4a5158"/><stop offset="1" stop-color="#363c42"/></linearGradient><radialGradient id="${id}r" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#eef1f3"/><stop offset=".55" stop-color="#8c949b"/><stop offset="1" stop-color="#40464c"/></radialGradient></defs><rect width="300" height="${H}" fill="url(#${id})"/>`+Rr(1,'',1.2,' stroke="#a3abb2" stroke-opacity=".7"')+Rr(16,'',1.4,' stroke="#22272b"')+Rr(17.2,'',.7,' stroke="#8d959c" stroke-opacity=".6"')+rv,''];}
    case 'f-rope':{let st='';const pts=czPerim(8.5,8.5,283,H-17,Math.round((283+H-17)*2/5.4));
      for(const [x,y,a] of pts)st+=`<path d="${czEll(x,y,4.3,2.1,a+55)}" fill="#d3ad70" stroke="#7a5a2c" stroke-width=".6"/>`;
      return [`<rect x="8.5" y="8.5" width="283" height="${q(H-17)}" rx="2" fill="none" stroke="#8f6a37" stroke-width="10"/>`+st,''];}
    case 'f-ivy':{const leaf='M0,0C-2,-1 -6,-1 -8,-3C-7,-5 -6,-6 -5,-7C-6,-9 -5,-11 -3,-11C-2,-13 -1,-14 0,-16C1,-14 2,-13 3,-11C5,-11 6,-9 5,-7C6,-6 7,-5 8,-3C6,-1 2,-1 0,0Z';
      const vine=[[138,7,96,1,40,9,7,8],[7,8,3,44,10,82,6,122]];let g='';
      vine.forEach((b,vi)=>{g+=`<path d="M${b[0]},${b[1]}C${b[2]},${b[3]} ${b[4]},${b[5]} ${b[6]},${b[7]}" fill="none" stroke="#4d6b2a" stroke-width="1.6"/>`;const N=vi?6:7;for(let i=0;i<N;i++){const t=(i+.5)/N,[x,y]=czBez(b,t),[x2,y2]=czBez(b,Math.min(1,t+.02)),ang=Math.atan2(y2-y,x2-x)*180/Math.PI,sd=i%2?1:-1,sc=(.85+.25*((i*7)%3)/2)*(1.05-.35*Math.abs(t-.5));
        g+=`<g transform="translate(${q(x)},${q(y)}) rotate(${q(ang+90+sd*55)}) scale(${q(sc)})"><path d="${leaf}" fill="${i%2?'#3f7d3b':'#2e6631'}" stroke="#1d4520" stroke-width=".6"/><path d="M0,0V-13M0,-6L-5,-9M0,-6L5,-9" fill="none" stroke="#a7cf8d" stroke-opacity=".55" stroke-width=".6"/></g>`;}});
      return [`<rect width="300" height="${H}" class="czf-sheet"/>`+Rr(4.5,'czf-ink',.8),`${g}<g transform="rotate(180 150 ${q(H/2)})">${g}</g>`];}
    case 'f-deco':{const G='#c9a14a';let o='';const corner=`<path d="M3,3H24V7.5H7.5V24H3Z" fill="${G}"/><path d="M11,11H19V13H13V19H11Z" fill="${G}"/>`;
      o+=corner+`<g transform="matrix(-1 0 0 1 300 0)">${corner}</g><g transform="matrix(1 0 0 -1 0 ${H})">${corner}</g><g transform="matrix(-1 0 0 -1 300 ${H})">${corner}</g>`;
      const fan=(cy,dir)=>{let s='';for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;s+=`<path d="M150,${q(cy)}L${q(150+15*Math.cos(a))},${q(cy+dir*15*Math.sin(a))}" stroke="${G}" stroke-width="1"/>`;}return s;};
      o+=fan(21,1)+fan(H-21,-1)+`<path d="M5,${q(H/2)}L10,${q(H/2-5)}L15,${q(H/2)}L10,${q(H/2+5)}Z M295,${q(H/2)}L290,${q(H/2-5)}L285,${q(H/2)}L290,${q(H/2+5)}Z" fill="${G}"/>`;
      return [`<rect width="300" height="${H}" fill="#15171b"/>`+Rr(3.5,'',1.3,` stroke="${G}"`)+Rr(9,'',.7,` stroke="${G}"`)+Rr(19.5,'',.9,` stroke="${G}"`)+o,''];}
    case 'f-charter':{const R='#8e2a24',corner=(x,y,sx,sy)=>`<path d="M${q(x)},${q(y+sy*15)}V${q(y)}H${q(x+sx*15)}" fill="none" stroke="${R}" stroke-width="1.6"/><circle cx="${q(x+sx*5)}" cy="${q(y+sy*5)}" r="1.9" fill="${R}"/>`;
      const sy=H-19,star=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.4:5.4;star.push(q(150+r*Math.cos(a))+','+q(sy+r*Math.sin(a)));}
      return [`<rect width="300" height="${H}" fill="#f6eedb"/>`+Rr(3,'',2.2,` stroke="${R}"`)+Rr(8,'',.7,` stroke="${R}" stroke-opacity=".7"`)+corner(13,13,1,1)+corner(287,13,-1,1)+corner(13,H-13,1,-1)+corner(287,H-13,-1,-1),
        `<path d="M143,${q(sy+4)}L133,${q(H-2)}L139,${q(H-4.5)}L142,${q(H)}L149,${q(sy+7)}ZM157,${q(sy+4)}L167,${q(H-2)}L161,${q(H-4.5)}L158,${q(H)}L151,${q(sy+7)}Z" fill="#a8322b"/><circle cx="150" cy="${q(sy)}" r="11.5" fill="#b8352d" stroke="#6e1612" stroke-width=".8"/><circle cx="150" cy="${q(sy)}" r="7.6" fill="none" stroke="#f3c9bf" stroke-opacity=".55" stroke-width=".8"/><path d="M${star.join('L')}Z" fill="#f3c9bf" fill-opacity=".8"/>`];}
    case 'f-stars':{let s='';for(const [x,y] of czPerim(13.5,13.5,273,H-27,30))s+=`<path d="${czStarPts(x,y,5,6.6,2.7)}" fill="#f2c94c"/>`;
      return [`<rect width="300" height="${H}" fill="#1b2e6b"/>`+Rr(2.5,'',.9,' stroke="#f2c94c" stroke-opacity=".7"')+Rr(24.5,'',.9,' stroke="#f2c94c" stroke-opacity=".7"')+s,''];}
  }
  return ['',''];
}

/* ── drawing: patterns behind the banner (1000 × 320, anchored right like the guilloche) ── */
function czPatSVG(p,seed,mini){
  const id='czp'+(++czSeq),r=rng(seed||1),q=v=>(+v).toFixed(1),T=(w,h,body)=>`<defs><pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern></defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/>`;
  let b='';
  switch(p){
    case 'p-guilloche':for(let i=0;i<36;i++)b+=`<ellipse cx="840" cy="160" rx="132" ry="46" transform="rotate(${i*5} 840 160)"/>`;b+='<circle cx="840" cy="160" r="40"/>';break;
    case 'p-waves':b=T(64,18,'<path d="M0,9Q16,1 32,9T64,9"/>');break;
    case 'p-ermine':{const sp=(x,y)=>`<g transform="translate(${x},${y})" fill="currentColor" stroke="none"><path d="M0,0C-1.2,7 -1.4,12 -3.6,17L0,14.8L3.6,17C1.4,12 1.2,7 0,0Z"/><circle cx="0" cy="-3.2" r="2.2"/><circle cx="-4.2" cy="0.2" r="1.9"/><circle cx="4.2" cy="0.2" r="1.9"/></g>`;
      b=T(56,64,sp(14,12)+sp(42,44)+sp(-14,44)+sp(70,12));break;}
    case 'p-chevron':b=T(32,20,'<path d="M0,15L16,5L32,15"/>');break;
    case 'p-honeycomb':{const s=16,w=s*Math.sqrt(3);b=T(q(w),48,`<path d="M0,${s/2}L${q(w/2)},0L${q(w)},${s/2}V${s*1.5}L${q(w/2)},${s*2}L0,${s*1.5}ZM${q(w/2)},${s*2}V${s*3}"/>`);break;}
    case 'p-circuit':b=T(120,120,'<path d="M0,20H34L46,32H78L90,20H120M100,0V48L88,60V96L100,108V120M0,84H22L34,72H61M46,32V50M54,120V104L66,92H76M54,0V6"/><circle cx="64.5" cy="72" r="3.5"/><circle cx="46" cy="53.5" r="3.5"/><circle cx="79.5" cy="92" r="3.5"/><circle cx="54" cy="9.5" r="3.5"/><rect x="12" y="38" width="20" height="14" rx="1.5"/><path d="M16,38V34M22,38V34M28,38V34M16,52V56M22,52V56M28,52V56"/><circle cx="100" cy="48" r="1.8" fill="currentColor"/><circle cx="34" cy="20" r="1.8" fill="currentColor"/>');break;
    case 'p-damask':b=T(100,140,'<path d="M0,0C0,35 50,35 50,70C50,105 100,105 100,140M100,0C100,35 50,35 50,70C50,105 0,105 0,140"/>'+[[0,70],[100,70],[50,0],[50,140]].map(([x,y])=>`<circle cx="${x}" cy="${y-7}" r="5"/><circle cx="${x}" cy="${y+7}" r="5"/><circle cx="${x-7}" cy="${y}" r="5"/><circle cx="${x+7}" cy="${y}" r="5"/><circle cx="${x}" cy="${y}" r="1.6" fill="currentColor"/>`).join('')+'<path d="M50,52Q44,44 50,36Q56,44 50,52ZM50,88Q44,96 50,104Q56,96 50,88Z"/>');break;
    case 'p-stars':for(let i=0;i<110;i++){const x=1000-Math.pow(r(),1.5)*940,y=r()*320,k=r();if(k<.22){const s=3+r()*5;b+=`<path d="M${q(x)},${q(y-s)}L${q(x+s*.22)},${q(y-s*.22)}L${q(x+s)},${q(y)}L${q(x+s*.22)},${q(y+s*.22)}L${q(x)},${q(y+s)}L${q(x-s*.22)},${q(y+s*.22)}L${q(x-s)},${q(y)}L${q(x-s*.22)},${q(y-s*.22)}Z" fill="currentColor" stroke="none"/>`;}else b+=`<circle cx="${q(x)}" cy="${q(y)}" r="${q(.7+r()*1.3)}" fill="currentColor" stroke="none"/>`;}break;
    case 'p-compass':{const cx=840,cy=160,P=[];b+=`<circle cx="${cx}" cy="${cy}" r="152"/><circle cx="${cx}" cy="${cy}" r="143"/><circle cx="${cx}" cy="${cy}" r="104"/><circle cx="${cx}" cy="${cy}" r="30"/>`;
      for(let i=0;i<72;i++){const a=i*Math.PI/36,l=i%9?143-4:143-11;b+=`<path d="M${q(cx+l*Math.cos(a))},${q(cy+l*Math.sin(a))}L${q(cx+143*Math.cos(a))},${q(cy+143*Math.sin(a))}"/>`;}
      for(let i=0;i<32;i++){const a=i*Math.PI/16;b+=`<path d="M${q(cx+30*Math.cos(a))},${q(cy+30*Math.sin(a))}L${q(cx+104*Math.cos(a))},${q(cy+104*Math.sin(a))}" stroke-opacity=".5"/>`;}
      for(let i=0;i<16;i++){const a=-Math.PI/2+i*Math.PI/8,R=i%2?18:i%4?96:138;P.push([cx+R*Math.cos(a),cy+R*Math.sin(a)]);}
      b+=`<path d="M${P.map(([x,y])=>q(x)+','+q(y)).join('L')}Z"/>`;
      for(let i=0;i<16;i+=2){const [x,y]=P[i],[x2,y2]=P[(i+1)%16];b+=`<path d="M${cx},${cy}L${q(x)},${q(y)}L${q(x2)},${q(y2)}Z" fill="currentColor" fill-opacity=".22" stroke="none"/>`;}break;}
    case 'p-topo':for(const [cx,cy,r0,n] of [[790,120,16,13],[945,290,20,9],[560,250,12,8]]){const ph=[r()*6.3,r()*6.3,r()*6.3];for(let k=0;k<n;k++){const R=r0+k*17,amp=.05+k*.012,pts=[];for(let i=0;i<72;i++){const a=i*Math.PI/36,rr=R*(1+amp*(Math.sin(3*a+ph[0])+.6*Math.sin(5*a+ph[1])+.35*Math.sin(2*a+ph[2])));pts.push(q(cx+rr*Math.cos(a))+','+q(cy+rr*Math.sin(a)*.8));}b+=`<path d="M${pts.join('L')}Z"${k%5===4?' stroke-width="1.7"':''}/>`;}}break;
  }
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${b}</g></svg>`;
}

/* ── drawing: decision stamps ── */
function czStampArt(s,n){
  const id='czs'+(++czSeq),nm=String((n&&n.name)||'');
  if(s==='s-gold'){const ring=('Seal of '+theName(n||{pretitle:'Republic',name:nm})+' · ').toUpperCase(),fs=Math.max(4.2,Math.min(7,250/(ring.length*.74))).toFixed(2);
    return `<svg viewBox="0 0 120 134" aria-hidden="true"><defs><radialGradient id="${id}" cx=".38" cy=".32" r=".78"><stop offset="0" stop-color="#fff2c2"/><stop offset=".45" stop-color="#e5b94b"/><stop offset="1" stop-color="#9c7018"/></radialGradient><path id="${id}p" d="M60,60m-41,0a41,41 0 1,1 82,0a41,41 0 1,1 -82,0"/></defs>
<path d="M45,90L33,130L43,124L49,133L59,95Z" fill="#a8282a"/><path d="M75,90L87,130L77,124L71,133L61,95Z" fill="#8c1f22"/><path d="${czStarPts(60,60,36,57,52.5,0)}" fill="url(#${id})" stroke="#8a6516" stroke-width=".8"/><circle cx="60" cy="60" r="47" fill="none" stroke="#8a6516" stroke-width="1"/><circle cx="60" cy="60" r="35" fill="none" stroke="#8a6516" stroke-width=".9"/>
<text class="cz-st-ring" font-size="${fs}" fill="#674a0d"><textPath href="#${id}p">${esc(ring)}</textPath></text><text x="60" y="64" text-anchor="middle" class="cz-st-big" font-size="12" fill="#5c400a">ENACTED</text><path d="${czStarPts(48,72,5,3,1.2)}${czStarPts(60,73.5,5,3.4,1.4)}${czStarPts(72,72,5,3,1.2)}" fill="#6d4f10"/><path d="M42,51H78" stroke="#6d4f10" stroke-width=".8"/></svg>`;}
  if(s==='s-royal')return `<svg viewBox="0 0 176 108" aria-hidden="true" class="cz-ink-red"><defs><filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -3.4 3" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>
<g filter="url(#${id})" fill="currentColor" stroke="currentColor"><rect x="3" y="3" width="170" height="102" rx="5" fill="none" stroke-width="3.2"/><rect x="9" y="9" width="158" height="90" rx="2" fill="none" stroke-width="1"/><path d="M74,36L71,20L79,27L88,15L97,27L105,20L102,36Z" stroke="none"/><rect x="73" y="37" width="30" height="4.5" stroke="none"/><text x="88" y="64" text-anchor="middle" class="cz-st-mono" font-size="15.5" stroke="none" letter-spacing="2.2">ROYAL ASSENT</text><path d="M30,72H146" stroke-width="1.2"/><text x="88" y="88" text-anchor="middle" class="cz-st-it" font-size="10.5" stroke="none">Le Roy le veult</text></g></svg>`;
  if(s==='s-wax'){const r=rng(hash(nm+':wax')),pts=[];for(let i=0;i<26;i++){const a=i*Math.PI/13,rr=50+(r()-.5)*8;pts.push([60+rr*Math.cos(a),60+rr*Math.sin(a)]);}
    const mid=(a,b)=>((a[0]+b[0])/2).toFixed(2)+','+((a[1]+b[1])/2).toFixed(2);let d='M'+mid(pts[25],pts[0]);for(let i=0;i<26;i++)d+='Q'+pts[i][0].toFixed(2)+','+pts[i][1].toFixed(2)+' '+mid(pts[i],pts[(i+1)%26]);
    const ini=esc((nm.trim()[0]||'S').toUpperCase());
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}" cx=".4" cy=".35" r=".72"><stop offset="0" stop-color="#d9473c"/><stop offset=".6" stop-color="#a81e18"/><stop offset="1" stop-color="#6c0f0b"/></radialGradient></defs><path d="${d}Z" fill="url(#${id})"/><circle cx="60" cy="60" r="37" fill="#8f1712" fill-opacity=".45" stroke="#5e0b08" stroke-width="3.4"/><circle cx="59.2" cy="59.2" r="37" fill="none" stroke="#ec7a6d" stroke-opacity=".45" stroke-width="1"/>
<text x="59" y="75" text-anchor="middle" class="cz-st-big" font-size="42" fill="#e9786b" fill-opacity=".45">${ini}</text><text x="60" y="76" text-anchor="middle" class="cz-st-big" font-size="42" fill="#5c0a07">${ini}</text><path d="${czEll(43,33,15,6.5,-32)}" fill="#fff" fill-opacity=".16"/></svg>`;}
  if(s==='s-senate'){const r=rng(hash(nm+':senate')),pts=[];for(let i=0;i<28;i++){const a=i*Math.PI/14,rr=54+(r()-.5)*7;pts.push([62+rr*Math.cos(a),62+rr*Math.sin(a)]);}
    const mid=(a,b)=>((a[0]+b[0])/2).toFixed(2)+','+((a[1]+b[1])/2).toFixed(2);let d='M'+mid(pts[27],pts[0]);for(let i=0;i<28;i++)d+='Q'+pts[i][0].toFixed(2)+','+pts[i][1].toFixed(2)+' '+mid(pts[i],pts[(i+1)%28]);
    const wp=[];for(let i=0;i<8;i++){const th=(102+i*18)*Math.PI/180;wp.push([62+33*Math.cos(th),62+33*Math.sin(th),Math.atan2(Math.cos(th),-Math.sin(th))*180/Math.PI]);}
    const lv=laurelLeaves(wp,9.5,2.5),wreath=`<g fill="#e7c8f2" fill-opacity=".55">${lv}<g transform="matrix(-1 0 0 1 124 0)">${lv}</g></g>`;
    const ini=esc((nm.trim()[0]||'S').toUpperCase());
    return `<svg viewBox="0 0 124 124" aria-hidden="true"><defs><radialGradient id="${id}" cx=".4" cy=".34" r=".74"><stop offset="0" stop-color="#9a5bc0"/><stop offset=".6" stop-color="#5e2585"/><stop offset="1" stop-color="#341048"/></radialGradient></defs><path d="${d}Z" fill="url(#${id})"/><circle cx="62" cy="62" r="41" fill="#3c1356" fill-opacity=".5" stroke="#2a0b3c" stroke-width="3.2"/><circle cx="61.2" cy="61.2" r="41" fill="none" stroke="#c99be0" stroke-opacity=".45" stroke-width="1"/>${wreath}
${(t=>`<text x="62" y="55" text-anchor="middle" class="cz-st-roman" font-size="${Math.min(11.5,60/(Math.max(3,t.length)*.82)).toFixed(1)}" fill="#f1dcfa" fill-opacity=".85">${esc(t)}</text>`)((c=>c==='SPQ'?c+(nm.trim()[0]||'S').toUpperCase():c)((n?chamberOf(n):CH_SENATE).seal))}<text x="62" y="78" text-anchor="middle" class="cz-st-roman" font-size="21" fill="#f1dcfa" fill-opacity=".9">${ini}</text><path d="M44,61H80" stroke="#f1dcfa" stroke-opacity=".55" stroke-width=".9"/><path d="${czEll(45,35,15,6.5,-32)}" fill="#fff" fill-opacity=".14"/></svg>`;}
  return '<span class="cz-enx">Enacted</span>';
}
function czStamp(n){const s=cz(n).st;return s==='s-enacted'?'<div aria-hidden="true" class="stamp">Enacted</div>':`<div class="stamp cz-stamp cz-${s}" aria-hidden="true">${czStampArt(s,n)}</div>`;}

/* ── where it shows ── */
function czHeroCls(n){return czArmsOn(n)?' cz-wa':'';}
function czBanner(n){const c=cz(n),fl=czFramed(c.f,flagSVG(n.flag,'Flag of '+n.name));if(!(c.a&&c.a.on))return fl;
  return `<div class="cz-ban">${fl}<div class="cz-harms">${czArmsSVG(c.a,{motto:c.a.m?n.motto:'',label:'Coat of arms of '+n.name,scr:scrFor(n,'arms')})}</div></div>`;}
function czEpithet(n){const t=czTitle(n);return t?` <span class="cz-ep">${esc(t)}</span>`:'';}
function czEpiRow(n){const t=czTitle(n);return t?`<span class="cz-ep-s">${esc(t)}</span>`:'';}
function czSide(n){if(S.view!=='customise')CZ.open=false;czApplyDisplay();const t=czTitle(n);return t?`<span class="side-ep">${esc(t)}</span>`:'';}
function czFactRows(n){
  const c=cz(n),y=c.sy||{},out=[];
  if(c.a&&c.a.on)out.push(['Arms',`<span class="cz-fb-arms"><span class="cz-fb-bl">${esc(czBlazon(c.a))}</span>${czArmsSVG(c.a,{label:'Coat of arms of '+n.name,cls:'cz-fb-svg'})}</span>`]);
  if(y.hol||y.hd)out.push(['National holiday',esc(y.hol||'')+(y.hol&&y.hd?', ':'')+esc(czDate(y.hd))]);
  for(const [k,l] of [['flower','National flower'],['tree','National tree'],['bird','National bird'],['inst','National instrument'],['col','National colours']])if(y[k])out.push([l,esc(y[k])]);
  if(y.nick)out.push(['Capital nickname','“'+esc(y.nick)+'”']);
  return out;
}

/* ── personal display, on this device only ── */
function czLoadDisp(){let d={};try{d=JSON.parse(localStorage.getItem('statehood.display')||'{}')||{};}catch(e){d={};}
  return {acc:typeof d.acc==='string'&&czU(d.acc)&&UNLOCKS[d.acc].k==='accent'?d.acc:'a-teal',size:d.size==='l'?'l':'n',dens:d.dens==='c'?'c':'n',rm:d.rm===1?1:0,rate:d.rate==='d'||d.rate==='h'?d.rate:'b'};}
function czSaveDisp(){try{localStorage.setItem(CZ_DKEY,JSON.stringify(CZ.disp));}catch(e){}}
function czApplyDisplay(boot){
  const r=document.documentElement,d=CZ.disp;let acc=d.acc;
  if(UNLOCKS[acc].src!=='free'&&(boot||!(S.nation&&czMine().has(acc))))acc='a-teal';
  const set=(k,v)=>{if(v){if(r.getAttribute(k)!==v)r.setAttribute(k,v);}else if(r.hasAttribute(k))r.removeAttribute(k);};
  set('data-accent',acc==='a-teal'?'':acc.slice(2));set('data-size',d.size==='l'?'large':'');set('data-density',d.dens==='c'?'compact':'');set('data-motion',d.rm||sgSaverOn()?'reduce':'');
}
czApplyDisplay(true);/* at load S is not declared yet: an earned accent waits for the first render */
/* the game asks matchMedia before its dice and smooth scrolling; the reduced-motion choice answers it too */
(()=>{try{const mm=window.matchMedia&&window.matchMedia.bind(window);if(!mm)return;window.matchMedia=q=>{if((CZ.disp.rm||sgSaverOn())&&/prefers-reduced-motion:\s*reduce/.test(String(q)))return {matches:true,media:String(q),onchange:null,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){},dispatchEvent(){return false;}};return mm(q);};}catch(e){}})();

/* ── saving ── */
/* lb names the change for Undo; quiet saves without drawing the page again (the symbols, saved as they are typed) */
function czSave(fn,lb,quiet){
  CZ.hov=null;
  const n=S.nation,c=cz(n),o={a:c.a?clone(c.a):null,sy:clone(c.sy||{}),ds:c.ds};for(const f of Object.keys(CZ_KIND))o[f]=c[f];fn(o);
  const m=clone(n),s={};for(const f of Object.keys(CZ_KIND))if(o[f]&&o[f]!==CZ_DEF[f])s[f]=o[f];if(o.a)s.a=o.a;if(o.sy&&Object.keys(o.sy).length)s.sy=o.sy;if(o.ds==='t'||o.ds==='s')s.ds=o.ds;
  const was=n.cz&&typeof n.cz==='object'?clone(n.cz):null;
  if(JSON.stringify({...(was||{}),u:0})!==JSON.stringify({...s,u:0})){czUndoPush({cz:was},lb||'your design');try{gbBump(m,'cz',1,Date.now());}catch(e){}}
  m.cz=s;commit(m);if(!quiet)render();
}
function czLocked(id){const u=czU(id);return !u||(u.src!=='free'&&!czMine().has(id));}
function czPick(k,id){
  const kind=CZ_KIND[k];if(!kind||!S.nation)return false;
  if(id){const u=czU(id);if(!u||u.k!==kind)return false;if(czLocked(id)){toast('Locked. '+unlockHow(id));return false;}}else if(CZ_DEF[k]!=='')return false;
  czSave(o=>{o[k]=id||'';},CZ_LB[k]);return true;
}
function czArm(f,v){
  const n=S.nation;if(!n)return false;const a=clone(cz(n).a||czDefaultArms(n));
  if((f==='t0'||f==='t1'||f==='ct')&&czHas(CZ_TINCT,v)&&!czTnOk(v)){toast('Locked. '+unlockHow(CZ_TN_U[v]));return false;}
  if(f==='s'&&czHas(CZ_SHIELDS,v)){if(!czShOk(n,v)){toast('Locked. '+czShHow(v));return false;}a.s=v;}else if(f==='d'&&czHas(CZ_DIVS,v))a.d=v;else if((f==='t0'||f==='t1')&&czHas(CZ_TINCT,v))a.t[+f[1]]=v;else if(f==='ct'&&czHas(CZ_TINCT,v))a.ct=v;
  else if(f==='c'){if(v){const u=czU(v);if(!u||u.k!=='charge')return false;if(czLocked(v)){toast('Locked. '+unlockHow(v));return false;}}a.c=v||'';}
  else if(f==='m')a.m=v==='1'?1:0;else if(f==='on')a.on=v==='1'?1:0;else return false;
  if(f!=='on')a.on=1;
  if(f==='ct')try{UXP.data.folds['native:customise:cz-ctpop']=true;}catch(e){}
  czSave(o=>{o.a=a;},'the coat of arms');return true;
}
/* the flag designer lives here: it edits a draft (S.czFlag, flag scope 'c'), and Save flies it. While the Flag Studio
   designs an alliance's banner (fsAl: the alliance, its level, the banner as saved and the nation's draft put aside),
   the draft is the banner's and dirty means changed from the banner. A division's flag the same way (fsPv: the division,
   its name, its flag as saved and the nation's draft put aside; 2026-12-19-province-flags.js). */
let fsAl=null,fsPv=null;
const czFlagDirty=()=>fsAl?!!(S.czFlag&&JSON.stringify(S.czFlag)!==fsAl.base):fsPv?!!(S.czFlag&&JSON.stringify(S.czFlag)!==fsPv.base):!!(S.nation&&S.czFlag&&fgKey(S.czFlag)!==fgKey(S.nation.flag));
function czFlagBody(n){
  /* a draft follows the saved flag, which another tab or device may have changed (czFlagFollow) */
  if(!fsAl&&!fsPv){czFlagFollow();if(!S.czFlag){S.czFlag=clone(n.flag);S.czFlagBase=JSON.stringify(n.flag);}}
  const dirty=czFlagDirty();
  /* the flag is designed only in the Flag Studio; a draft left there unsaved can still be flown or dropped here */
  return `<div class="cu-st-open cz-st-top"><button type="button" class="btn" data-fst="open">Design in the Flag Studio</button><span class="hint">Your flag is designed in the Studio: every part on one screen, layers, a canton, borders, proportions, traditions, a vexillology check and your flag in use.</span></div>
    <div class="flag-preview-row"><div class="flag-frame" id="c-flag-prev">${flagSVG(S.czFlag,'Flag preview')}</div></div>
    ${dirty?`<div class="row cz-flagbar is-dirty"><button type="button" class="btn" data-act="cz-flag-save">Fly the unsaved design</button><button type="button" class="btn ghost" data-act="cz-flag-reset">Discard it</button><span class="hint" id="c-flag-dirty">Your flag has unsaved changes from the Studio.</span></div>`:''}`;
}
function czFlagMark(){const d=czFlagDirty(),el=document.getElementById('c-flag-dirty');if(el)el.textContent=d?'Your flag has unsaved changes.':'';const b=document.querySelector('.cz-flagbar');if(b)b.classList.toggle('is-dirty',d);}
function czFlagSave(){
  const n0=S.nation;if(!n0||!S.czFlag)return false;if(!czFlagDirty()){toast('Your flag is already flying as it is.');return false;}
  const m=clone(n0),now=Date.now();m.flag=clone(S.czFlag);m.log.unshift({t:now,k:'flag'});m.log=m.log.slice(0,60);
  m.fgH=(Array.isArray(n0.fgH)?n0.fgH:[]).concat({a:(Array.isArray(n0.fgH)&&n0.fgH.length?n0.fgH[n0.fgH.length-1].b:0)||n0.founded||0,b:now,f:clone(n0.flag)}).slice(-12);
  czUndoPush({flag:clone(n0.flag)},'the flag');commit(m);S.czFlag=null;render();toast('Your new flag is flying.');return true;
}
function czDisp(f,v){
  const d=CZ.disp;
  if(f==='acc'){const u=czU(v);if(!u||u.k!=='accent')return false;if(czLocked(v)){toast('Locked. '+unlockHow(v));return false;}d.acc=v;}
  else if(f==='size')d.size=v==='l'?'l':'n';else if(f==='dens')d.dens=v==='c'?'c':'n';else if(f==='rm')d.rm=v==='1'?1:0;else if(f==='rate')d.rate=v==='d'||v==='h'?v:'b';else return false;
  czSaveDisp();czApplyDisplay();render();return true;
}
/* the symbols save as they are typed: when a box is left (k: which one, for its tick), or with Enter */
function czSymSave(k){
  const d=CZ.sd||{},hd=d.hdd&&d.hdm?String(d.hdm).padStart(2,'0')+'-'+String(d.hdd).padStart(2,'0'):'';
  if(hd&&!czCleanSym({hd})){toast('That date doesn’t exist. Choose another day for the holiday.');return false;}
  const sy=czCleanSym({...d,hd})||{};for(const q of Object.keys(SYM_AT))if(!symOpen(S.nation,q))delete sy[q];
  if(JSON.stringify(sy)===JSON.stringify(cz(S.nation).sy||{}))return false;
  czSave(o=>{o.sy=sy;},'the national symbols',true);CZ.symOk=k||'';czSymTick();return true;
}
function czSymTick(){for(const el of document.querySelectorAll('.cz-sym-ok'))el.hidden=el.dataset.k!==CZ.symOk;}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="cz-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='cz-pick')czPick(el.dataset.k,el.dataset.id);
  else if(a==='cz-arm')czArm(el.dataset.f,el.dataset.v);
  else if(a==='cz-flag-save')czFlagSave();
  else if(a==='cz-flag-reset'){S.czFlag=null;render();}
  else if(a==='cz-theme')setTheme(el.dataset.v);
  else if(a==='cz-disp')czDisp(el.dataset.f,el.dataset.v);
  else if(a==='cz-ds')czSave(o=>{o.ds=el.dataset.v==='t'||el.dataset.v==='s'?el.dataset.v:'l';},'the decrees');
});
const czSymInput=e=>{const k=e.target.dataset&&e.target.dataset.czs;if(!k||!S.nation)return;if(!CZ.sd)CZ.sd=czSymDraft();CZ.sd[k]=e.target.value;
  if(e.type!=='change')return;
  if(k==='hdm'){const mx=+CZ.sd.hdm?CZ_MDAYS[+CZ.sd.hdm-1]:31;if(+CZ.sd.hdd>mx)CZ.sd.hdd='';}
  czSymSave(k==='hdm'||k==='hdd'?'hd':k);if(k==='hdm')render();};
document.addEventListener('input',czSymInput);document.addEventListener('change',czSymInput);
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='cz-sym-form'){e.preventDefault();const k=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.czs;czSymSave(k==='hdm'||k==='hdd'?'hd':k||'');}});
function czSymDraft(){const y=cz(S.nation).sy||{},o={};for(const [k] of CZ_SYM)o[k]=y[k]||'';o.hdd=y.hd?String(+y.hd.slice(3)):'';o.hdm=y.hd?String(+y.hd.slice(0,2)):'';return o;}

/* ── the Customise page ──
   Only the open section is put on the page (czCut), so only that one is drawn in full. In a closed one a tile is a bare
   mark with its piece's id: enough for the count beside the section's name (czDom), without its picture or how it is
   earned. A tile's picture is therefore given as a function, so it is not drawn for nothing.
   czPart(k,draw): what belongs to section k; czMark: the bare mark; czShell: a closed section that counts nothing */
CZ.bare=false;
function czPart(k,draw){const was=CZ.bare;CZ.bare=was||k!==CZ.sec;try{return draw();}finally{CZ.bare=was;}}
function czMark(id){return id&&UNLOCKS[id]?`<i data-ux-unlock="${esc(id)}"></i>`:'';}
function czShell(k,cls,num,title){return `<section class="cz-sec ${cls}" id="cz-sec-${k}"><h2 class="fs-l"><span class="fs-n">${num}</span>${title}</h2></section>`;}
function czTile(k,id,cur,ok,isNew,inner,label,cls){
  if(CZ.bare)return czMark(id);if(typeof inner==='function')inner=inner();
  const on=cur===id,lab=label?`<span>${esc(label)}</span>`:'';
  /* a locked one can be tried on: it shows on the preview, saved nowhere */
  if(!ok){const tr=!!(SHOP.tryOn&&SHOP.tryOn.id===id);return `<button type="button" data-ux-unlock="${esc(id)}" class="cz-tile locked${tr?' on':''}${cls?' '+cls:''}" data-act="cz-try" data-k="${k}" data-id="${esc(id)}" aria-pressed="${tr}"><span class="cz-tv" aria-hidden="true">${inner}</span>${lab?`<span class="cz-tn">${CZ_LOCK}${lab}</span><span class="cz-how">`:`<span class="cz-how">${CZ_LOCK}<span class="cz-sr">Locked. </span>`}${tr?'<b>Trying it on.</b> ':''}${esc(unlockHow(id))}</span></button>`;}
  return `<button type="button" id="cz-${k}-${id||'none'}" class="cz-tile${on?' on':''}${cls?' '+cls:''}" data-act="cz-pick" data-k="${k}" data-id="${esc(id)}" aria-pressed="${on}"><span class="cz-tv" aria-hidden="true">${inner}</span><span class="cz-tn">${lab}${isNew?'<span class="cz-new">New</span>':''}${on?CZ_TICK:''}</span></button>`;
}
/* the device's own look: accent, text size, density and motion (theme is beside them in Settings) */
function czDispRows(){
  const mine=S.nation?czMine():new Set(),has=id=>UNLOCKS[id].src==='free'||mine.has(id),dd=CZ.disp,fr=CZ.fresh;
  const accs=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k==='accent').sort((a,b)=>has(b)-has(a)).map(id=>{const k=id.slice(2),ok=has(id),on=(dd.acc===id&&ok)||(id==='a-teal'&&(dd.acc==='a-teal'||!has(dd.acc)));
    return ok?`<button type="button" id="cz-acc-${k}" class="cz-acc${on?' on':''}" data-act="cz-disp" data-f="acc" data-v="${id}" aria-pressed="${on}"><span class="cz-asw" data-a="${k}" aria-hidden="true"></span><span>${esc(UNLOCKS[id].n)}</span>${fr.has(id)?'<span class="cz-new">New</span>':''}</button>`
      :`<div data-ux-unlock="${esc(id)}" id="cz-acc-${k}" class="cz-acc locked"><span class="cz-asw" data-a="${k}" aria-hidden="true"></span><span class="cz-an">${CZ_LOCK}${esc(UNLOCKS[id].n)}</span><span class="cz-how">${esc(unlockHow(id))}</span></div>`;}).join('');
  return `<div class="cz-drow cz-drow-acc"><span class="cz-dl" id="cz-l-acc">Accent colour</span><div class="cz-accs" role="group" aria-labelledby="cz-l-acc">${accs}</div></div>
    ${czSeg('Text size','cz-l-sz',[['n','Normal'],['l','Large']],dd.size,'cz-disp','size')}
    ${czSeg('Density','cz-l-dn',[['n','Comfortable'],['c','Compact']],dd.dens,'cz-disp','dens')}
    ${czSeg('Motion','cz-l-rm',[['0','Full'],['1','Reduced']],String(dd.rm),'cz-disp','rm')}`;
}
/* who signs your decrees, with the opening of one as it now reads */
function czDsBody(n){
  const m=dsMode(n),nameless=!String(n.ruler||'').trim();
  return `${czSeg('Decrees are signed by','cz-l-ds',DS_MODES,m,'cz-ds','')}<p class="cz-ds-ex"><span class="lbl">As it reads</span> <span class="cz-ds-t">${esc(chamberOf(n).decree(n.name))}, …</span></p>`
    +(m==='l'&&nameless?`<p class="hint cz-ds-h">Your ${esc(n.leader||'leader')} has no name yet, so decrees give the title. <button type="button" class="linkish" data-act="go" data-v="settings" data-sg-tab="nation">Name your leader in Settings</button></p>`:'');
}
function czSeg(label,id,opts,cur,act,f){
  return `<div class="cz-drow"><span class="cz-dl" id="${id}">${label}</span><div class="seg cz-seg" role="group" aria-labelledby="${id}">${opts.map(([v,l])=>`<button type="button" id="${id}-${v}" class="seg-b${cur===v?' on':''}" data-act="${act}"${f?` data-f="${f}"`:''} data-v="${v}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div></div>`;
}
VIEWS_EXT.customise=now=>{
  const n=S.nation;if(!n)return '';
  CZ.hov=null;
  const mine=czMine(),has=id=>UNLOCKS[id].src==='free'||mine.has(id);
  if(!CZ.open){CZ.open=true;let seen=CZ.seenMem;if(!seen){let a=null;try{a=JSON.parse(localStorage.getItem(CZ_SKEY)||'null');}catch(e){}seen=new Set(Array.isArray(a)?a.filter(x=>typeof x==='string'):[]);}
    const held=[...mine].filter(id=>czU(id)&&UNLOCKS[id].src!=='free');CZ.fresh=new Set(held.filter(id=>!seen.has(id)));CZ.seenMem=new Set([...seen,...held]);try{localStorage.setItem(CZ_SKEY,JSON.stringify([...CZ.seenMem]));}catch(e){}CZ.sd=null;CZ.undo=[];CZ.symOk='';}
  const c=cz(n),fr=CZ.fresh,all=Object.keys(UNLOCKS),kinds={},U=k=>{const ids=kinds[k]||[];return ids.filter(has).concat(ids.filter(id=>!has(id)));};
  for(const id of all)(kinds[UNLOCKS[id].k]||(kinds[UNLOCKS[id].k]=[])).push(id);
  const got=all.filter(has).length,seed=hash(n.name)%9973;
  const tile=(k,id,inner,label,cls)=>czTile(k,id,c[k],!id||has(id),fr.has(id),inner,label,cls);
  const sec=(k,num,title,hint,body)=>`<section class="cz-sec" id="cz-sec-${k}"><h2 class="fs-l"><span class="fs-n">${num}</span>${title}</h2>${hint?`<p class="hint fs-hint">${hint}</p>`:''}${body()}</section>`;
  /* the arms designer: the shield stays in view beside its controls, tinctures are swatches, the charge's in a popover */
  const a=c.a||czDefaultArms(n),armB=(f,v,inner,label,on,isNew)=>`<button type="button" id="cz-a-${f}-${v||'none'}" class="cz-mt${on?' on':''}" data-act="cz-arm" data-f="${f}" data-v="${v}" aria-pressed="${on}"><span class="cz-mtv" aria-hidden="true">${inner}</span><span class="cz-mtn">${esc(label)}</span>${isNew?'<span class="cz-new">New</span>':''}</button>`;
  /* the five earned tinctures sit at the end, locked (with how to earn them) until their achievement or gift is in; the field's
     row carries data-czid, where an unlock's link lands */
  const tinc=(f,cur,lab)=>`<div class="cz-tincs" role="group" aria-label="${esc(lab)}">${Object.keys(CZ_TINCT).map(t=>{const u=CZ_TN_U[t],lk=!!u&&!has(u),nm=CZ_TINCT[t][0],how=lk?esc(unlockHow(u)):'';
    return `<button type="button" id="cz-a-${f}-${t}" class="cz-tinc${cur===t?' on':''}${lk?' locked':''}" data-act="cz-arm" data-f="${f}" data-v="${t}"${u&&f==='t0'?` data-czid="${u}"`:''} aria-pressed="${cur===t}" aria-label="${nm}${lk?', locked. '+how:''}" title="${nm}${lk?': '+how:CZ_METAL[t]?' (a metal)':' (a colour)'}">${czTnSw(t)}${lk?CZ_LOCK:''}${u&&fr.has(u)?'<span class="cz-tnew" aria-hidden="true"></span>':''}</button>`;}).join('')}</div>`;
  const tl=(l,t)=>`<p class="sw-l">${l} <b class="cz-tnm">${CZ_TINCT[t][0]}</b></p>`,tnLk=Object.values(CZ_TN_U).filter(u=>!has(u));
  const tr=SHOP.tryOn&&SHOP.tryOn.k==='c'?SHOP.tryOn.id:'';
  const charges=()=>U('charge').map(id=>has(id)?armB('c',id,czArmsSVG({...a,d:'plain',c:id,s:'heater'}),UNLOCKS[id].n,a.c===id,fr.has(id)):`<button type="button" data-ux-unlock="${esc(id)}" class="cz-mt locked${tr===id?' on':''}" data-act="cz-try" data-k="c" data-id="${esc(id)}" aria-pressed="${tr===id}" title="${esc(UNLOCKS[id].n)}: ${esc(unlockHow(id))}"><span class="cz-mtv" aria-hidden="true">${czArmsSVG({...a,d:'plain',c:id,s:'heater'})}</span><span class="cz-mtn">${CZ_LOCK}${esc(UNLOCKS[id].n)}</span><span class="cz-how">${tr===id?'<b>Trying it on.</b> ':''}${esc(unlockHow(id))}</span></button>`).join('');
  const rot=a.c&&(CZ_METAL[a.ct]?1:0)===(CZ_METAL[a.t[0]]?1:0)&&(a.d==='plain'||CZ_ORD[a.d]);
  const armsBody=()=>CZ.bare?U('charge').map(czMark).join(''):`<div class="cu-st-open cz-st-top"><button type="button" class="btn" data-ars="open">Design in the Arms Studio</button><span class="hint">More than the designer below: an ordinary over the division, two or three charges and where they stand, a charge in chief, and the full achievement with crest, supporters, mantling, compartment and your own motto.</span></div><div class="cz-arms-wrap"><figure class="cz-arms-fig">${czArmsSVG(a,{motto:a.m?n.motto:'',label:'Coat of arms of '+n.name,cls:'cz-arms-big',scr:scrFor(n,'arms')})}<figcaption><span class="lbl">Blazon</span><span class="cz-blazon">${esc(czBlazon(a))}</span></figcaption>
    ${czSeg('On your nation page','cz-l-on',[['1','Shown'],['0','Hidden']],c.a&&c.a.on?'1':'0','cz-arm','on')}</figure>
    <div class="cz-arms-ctl">
      <p class="sw-l">Shield</p><div class="cz-mgrid">${Object.keys(CZ_SHIELDS).map(s=>czShOk(n,s)?armB('s',s,czArmsSVG({...a,s,c:''}),CZ_SHIELDS[s],a.s===s)
        :`<span id="cz-a-s-${s}" class="cz-mt locked" role="img" aria-label="${esc(CZ_SHIELDS[s])}, locked. ${esc(czShHow(s))}" title="${esc(CZ_SHIELDS[s])}: ${esc(czShHow(s))}"><span class="cz-mtv" aria-hidden="true">${czArmsSVG({...a,s,c:''})}</span><span class="cz-mtn">${CZ_LOCK}${esc(CZ_SHIELDS[s])}</span></span>`).join('')}</div>
            <div class="cz-tinrow"><div>${tl('Field',a.t[0])}${tinc('t0',a.t[0],'Field')}</div></div>
      ${tnLk.length?`<p class="hint cz-tn-h">${CZ_LOCK}${esc(list(tnLk.map(u=>UNLOCKS[u].n)))} ${tnLk.length===1?'is earned with an achievement: tap it':'are earned with achievements: tap one'} to see how.</p>`:''}
      <p class="sw-l">Charge</p><div class="cz-mgrid cz-charges">${armB('c','','<span class="cz-none">None</span>','No charge',!a.c)}${charges()}</div>
      <p class="hint cz-arms-more">Divisions, a second tincture, the charge’s own tincture, ordinaries and the full achievement are designed in the <button type="button" class="linkish" data-ars="open">Arms Studio</button>.</p>
      ${czSeg('Motto scroll','cz-l-m',[['0','None'],['1','Show the motto']],String(a.m),'cz-arm','m')}${n.motto?'':'<p class="hint">Your nation has no motto yet. Add one in Settings and it appears on the scroll.</p>'}
      ${rot?'<p class="hint cz-rule">Heraldry’s rule of tincture puts metal (or, argent) on colour and colour on metal, so the charge stands out.</p>':''}
    </div></div>`;
  /* the national symbols save themselves as each box is left */
  const sd=CZ.sd||czSymDraft(),ok=k=>`<span class="cz-sym-ok" data-k="${k}"${CZ.symOk===k?'':' hidden'}>${CZ_TICK}Saved</span>`,fld=(k,l,max,ph)=>symOpen(n,k)?`<div class="field"><label for="cz-s-${k}">${l}${ok(k)}</label><input class="input" id="cz-s-${k}" data-czs="${k}" value="${esc(sd[k]||'')}" maxlength="${max}" placeholder="${esc('e.g. '+ph)}" autocomplete="off"></div>`
    :`<div class="field cz-sym-lock"><label for="cz-s-${k}">${CZ_LOCK}${l}</label><input class="input" id="cz-s-${k}" value="" disabled placeholder="Unlocks at ${esc(fmtPopShort(SYM_AT[k]))} people" aria-describedby="cz-s-${k}-h"><span class="hint" id="cz-s-${k}-h">${esc(fmtPop(popNow(n)))} now · brings ${SYM_GIFT.timber} timber and ${SYM_GIFT.iron} iron</span></div>`;
  const dayN=+sd.hdm?CZ_MDAYS[+sd.hdm-1]:31;
  const syBody=()=>`<form id="cz-sym-form" novalidate><div class="fields">
    ${fld('hol','National holiday',40,'Founding Day')}
    <div class="field"><span class="cz-flab" id="cz-hd-l">Date of the holiday${ok('hd')}</span><div class="cz-date" role="group" aria-labelledby="cz-hd-l"><select class="input" id="cz-s-hdd" data-czs="hdd" aria-label="Day"><option value="">Day</option>${Array.from({length:dayN},(_,i)=>`<option value="${i+1}"${String(i+1)===String(sd.hdd)?' selected':''}>${i+1}</option>`).join('')}</select><select class="input" id="cz-s-hdm" data-czs="hdm" aria-label="Month"><option value="">Month</option>${CZ_MON.map((m,i)=>`<option value="${i+1}"${String(i+1)===String(sd.hdm)?' selected':''}>${m}</option>`).join('')}</select></div></div>
    ${CZ_SYM.slice(1).map(([k,l,max,ph])=>fld(k,l,max,ph)).join('')}
  </div><button type="submit" class="cz-sr" tabindex="-1">Save symbols</button><p class="hint cz-symbar">Saved as you go: each box is kept as soon as you leave it. Shown in your factbook; leave a box empty to leave it out.</p></form>`;
  return `<header class="vh"><p class="eyebrow">College of Arms</p><h1>Customise</h1><p>How ${esc(theName(n))} presents itself to ${REGION}. Other players see your epithet, banner, arms, flag and symbols. Point at anything to see it on the preview; locked items can be tried on, and are earned with achievements, collections and prestige.</p></header>
  ${czDock(n)}
  ${czTools(n,got,all.length)}
  ${czNewStrip(n)}${czNear(n)}
  ${sec('t','I','Epithet','An epithet follows your nation’s name on your nation page, in the sidebar and in the Region table. Each one is earned.',
    ()=>czPart('t',()=>`<div class="cz-grid cz-g-t">${tile('t','',`<span class="cz-tt">${esc(n.name)}</span>`,'No epithet')}${U('title').map(id=>tile('t',id,`<span class="cz-tt">${esc(n.name)} <i>${esc(UNLOCKS[id].n)}</i></span>`,'')).join('')}</div>`))}
  ${sec('e','II','Flag','Its pattern, colours, emblem and layers. Emblems and patterns you earn join the designer; locked ones say how to earn them. Other players see the flag once you save it.',()=>czFlagBody(n))}
  ${sec('a','III','Coat of arms','Design arms in the old heraldic tinctures. They stand beside your flag and in your factbook. Shields, divisions and ten charges are free; more charges are earned.',()=>czPart('a',armsBody))}
  ${sec('y','IV','National symbols','A holiday, flower, tree, bird, instrument, colours and a nickname for '+esc(n.capital)+'. All optional. The holiday is yours from the start; the others unlock as your population grows, each with a gift of '+SYM_GIFT.timber+' timber and '+SYM_GIFT.iron+' iron.',()=>CZ.sec==='y'?scrCzBox(n)+syBody():'')}
  ${sec('b','I','Banner','The frame round your flag and the pattern behind it, at the top of your nation page, the border round that card, a frame for your motto, and how your capital is marked on the world map.',
    ()=>czPart('b',()=>{const bdIn=CZ.bare?'':idBdCardInner(n);return `<h3 class="sub-h">Card border</h3><p class="hint cz-bd-h">Every rank of prestige brings a grander border, and the card takes your rank’s border by itself. You can also choose one you have already earned.</p><div class="cz-grid cz-g-bd">${tile('bd','',()=>idBdSwatch(Math.min(ID_BD.length-1,achRankOf(n).i),bdIn,'cz-bdsw'),'Follows your rank')}${U('border').map(id=>tile('bd',id,()=>idBdSwatch(ID_BD.findIndex(b=>b[0]===id),bdIn,'cz-bdsw'),UNLOCKS[id].n)).join('')}</div>
    <h3 class="sub-h">Frame</h3><div class="cz-grid cz-g-f">${U('frame').map(id=>tile('f',id,()=>czFramed(id,flagSVG(n.flag,'')),UNLOCKS[id].n)).join('')}</div>
    <h3 class="sub-h">Pattern</h3><div class="cz-grid cz-g-p">${U('pattern').map(id=>tile('p',id,()=>`<span class="cz-pt">${id==='p-plain'?'':czPatSVG(id,seed,1)}</span>`,UNLOCKS[id].n)).join('')}</div>
    <h3 class="sub-h">Motto frame</h3><div class="cz-grid cz-g-m">${tile('m','',`<span class="cz-mf">${esc(n.motto||'Your motto')}</span>`,'No frame')}${U('motto').map(id=>tile('m',id,`<span class="cz-mf mf-${id.slice(2)}">${esc(n.motto||'Your motto')}</span>`,UNLOCKS[id].n)).join('')}</div>`;})
    /* moved to Map by czRearrange */
    +czPart('g',()=>`<h3 class="sub-h">Capital on the map</h3><div class="cz-grid cz-g-pn">${tile('pn','',()=>pnSVG('',n),'Standard')}${U('pin').map(id=>tile('pn',id,()=>pnSVG(id,n),UNLOCKS[id].n)).join('')}</div>`))}
  ${sec('s','II','Decrees','How each decision you enact is signed and stamped.',()=>czPart('s',()=>(CZ.bare?'':czDsBody(n))+`<h3 class="sub-h">Stamp</h3><div class="cz-grid cz-g-s">${U('stamp').map(id=>tile('st',id,()=>`<span class="cz-stv">${czStampArt(id,n)}</span>`,UNLOCKS[id].n)).join('')}</div>`))}
  ${sec('c','I','Currency','The national currency: its names, code and symbol, how amounts are written, and its banknote and coin. Other players see them on your nation page and in the Foreign Exchange Bureau.',()=>cuCzBody(n))}`;
};

