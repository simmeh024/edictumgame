/*@eager: the four buildings join BUILDINGS and BTIER, which the cities, the economy and the Build tab read as the game loads*/
/* ───────── four more Wealth buildings (21 December 2026, the owner's word) ─────────
   The owner picked all four from a list of ideas on 21 December 2026 ("build all four as proposed") and has them unlock
   at 75 million people. Each is one per nation, in the gold Wealth group (2026-12-21-wealth.js), and retools at tier II
   to one of two lines (BTIER). Their upgrades do their own thing (ugx), a little more each block (the second number in
   WL_CUS, WL_CNT and WL_AU), as the Treasury's do; a line starts where gold tier I ends. The best one a nation holds
   counts (wlOf: from its records, in the cities it still holds where the map says so).
   Customs House (needs a Market Hall): goods +WL_CUS a day for each trade deal in force (wlDeals: not one between two
     nations at war). Board of Customs: the Bonded Warehouse (and one more trade deal slot, maxDeals) or the Tariff Office.
   Counting House: the daily upkeep of the buildings in the cities a nation holds (cityState's agg.up) WL_CNT less.
     Accountancy: the Clearing House, or the Guild of Accountants (and Corruption −4 when it opens).
   Assay Office (needs a Gold Mine): Gold Mines dig WL_AU more (gdState's rate, gdDug's bars). The idea was deposits that
     last half as long again, but a deposit is the region's and runs out on its clock for everyone (GD_LIFE), so the
     Office gives the same gold the other way: half as much again from each deposit. Bullion Exchange: the Bullion Vault
     (foreign counterfeits, credit downgrades and trade sabotage WL_VAULT points less likely to succeed, cvOdds) or the
     Gold Exchange (goods +WL_GOLDX a day for each bar a day the mines dig).
   Savings Bank: population growth +3% (growth, which the game raises with the blocks as it does for any building),
     Happiness +1 when it opens, and income tax above TX_GROW slows growth WL_TAX as much (ct2TaxFree, the way the
     Housing Co-operative frees tax points). People's Bank: the Postal Savings Bank (immigration +4%, the best one, as a
     Newcomers' Quarter's) or the Building Society (capacityOf: room for WL_BS more people, times its blocks, over the
     share of the nation's cities that have Housing Estates).
   The goods from deals and gold go into the economy's output, and the upkeep saved comes off its demand, in rsEcon,
   which economy() calls once the cities are counted. Nothing new is stored; the server knows only the build hours
   (functions/build-rules.js BQ_B). Their pictures are to come (BLD_ART). Tests: test/wealth-buildings.test.mjs. */
const WL_CUS={1:[2,0.2],bonded:[3,0.2],tariff:[4.5,0.2]},WL_CNT={1:[0.15,0.01],clearing:[0.3,0.01],guild:[0.2,0.01]},
  WL_AU={1:[0.5,0.05],vault:[0.75,0.05],goldx:[0.75,0.05]},WL_VAULT=20,WL_VAULT_K=['c','r','d'],WL_GOLDX=5,WL_TAX=0.5,
  WL_BS=0.05,WL_KEYS=['customs','counting','assay','savings'];
/* what one of them does at its tier, line and blocks (w {l, ln, u}): the table's base and a little more each block */
function wlAmt(tb,w){const e=(w&&w.l>=2&&tb[w.ln])||tb[1],u=w?clamp(w.u|0,0,CX_UG_MAX):0;return Math.round((e[0]+e[1]*u)*1000)/1000;}
const wlPct=v=>Math.round(v*1000)/10,wlNum=v=>String(Math.round(v*10)/10);
const wlAt=(tb,l,ln,u)=>wlAmt(tb,{l,ln,u});
Object.assign(BUILDINGS,{
  customs:{n:'Customs House',c:'wealth',one:1,ugx:1,icon:'customs',needB:['market'],
    d:`Weighs every crate that crosses the border. Goods +${wlNum(wlAt(WL_CUS,1,'',0))} a day for each trade deal in force (not one between nations at war), up to +${wlNum(wlAt(WL_CUS,1,'',5))} with all five upgrades. Uses 1 goods a day. One per nation. Retooled to the Board of Customs: a Bonded Warehouse (+${wlNum(wlAt(WL_CUS,2,'bonded',0))} a deal and one more trade deal slot) or a Tariff Office (+${wlNum(wlAt(WL_CUS,2,'tariff',0))} a deal).`,
    q:'A brass scale the size of a cart, a ledger for every harbour, and an officer who can smell undeclared cheese through oak.',cost:{timber:40,goods:30,iron:10},h:6,up:{goods:1}},
  counting:{n:'Counting House',c:'wealth',one:1,ugx:1,icon:'counting',
    d:`Clerks who count every nail. The daily upkeep of your buildings, in every city you hold, is ${wlPct(wlAt(WL_CNT,1,'',0))}% less, up to ${wlPct(wlAt(WL_CNT,1,'',5))}% with all five upgrades. Uses 1 goods a day. One per nation. Retooled to Accountancy: a Clearing House (${wlPct(wlAt(WL_CNT,2,'clearing',0))}% less) or a Guild of Accountants (${wlPct(wlAt(WL_CNT,2,'guild',0))}% less, and Corruption −4 when it opens).`,
    q:'Forty desks, forty abacuses, and one window, which is kept shut in case a draught moves a decimal point.',cost:{timber:35,goods:35,iron:10},h:6,up:{goods:1}},
  assay:{n:'Assay Office',c:'wealth',one:1,ugx:1,icon:'assay',needB:['goldmine'],
    d:`Assayers test every bar and find the gold the miners left behind. Your Gold Mines dig ${wlPct(wlAt(WL_AU,1,'',0))}% more, up to ${wlPct(wlAt(WL_AU,1,'',5))}% with all five upgrades: as much again as a deposit lasting half as long again would give. Uses 1 goods a day. One per nation. Retooled to the Bullion Exchange: a Bullion Vault (${wlPct(wlAt(WL_AU,2,'vault',0))}% more, and foreign agents ${WL_VAULT} points less likely to forge your money, downgrade your credit or sabotage your trade) or a Gold Exchange (${wlPct(wlAt(WL_AU,2,'goldx',0))}% more, and goods +${WL_GOLDX} a day for each gold bar your mines dig a day).`,
    q:'Crucibles, acid, a balance that weighs an eyelash, and a chief assayer who has not trusted a shiny thing since 1911.',cost:{timber:30,iron:30,goods:20},h:8,up:{goods:1}},
  savings:{n:'Savings Bank',c:'wealth',one:1,icon:'savings',
    d:`Thrift, with interest. Population growth +3%, more with its upgrades, and Happiness +1 when it opens. Income tax above ${TX_GROW}% slows population growth only half as much. Uses 1 goods a day. One per nation. Retooled to the People’s Bank: a Postal Savings Bank (immigration +4%) or a Building Society (room for up to ${wlPct(WL_BS)}% more people).`,
    q:'A savings book for every child, a penny for every book, and a manager who knows each depositor’s birthday and balance by heart.',cost:{timber:40,goods:30,iron:10},h:6,growth:0.03,up:{goods:1},once:{happy:1}}
});
BTIER.customs={2:{n:'Board of Customs',cost:{food:416,timber:120,iron:30,goods:120},h:24,ug:2,uh:1.5,lines:{
  bonded:{n:'Bonded Warehouse',s:`goods +${wlNum(wlAt(WL_CUS,2,'bonded',0))} a day for each trade deal, rising to +${wlNum(wlAt(WL_CUS,2,'bonded',5))} at gold II, and one more trade deal slot`,d:`Goods +${wlNum(wlAt(WL_CUS,2,'bonded',0))} a day for each trade deal in force, and one more trade deal slot: goods wait in bond, duty unpaid, until a buyer is found. Uses 2 goods a day.`,up:{goods:2}},
  tariff:{n:'Tariff Office',s:`goods +${wlNum(wlAt(WL_CUS,2,'tariff',0))} a day for each trade deal, rising to +${wlNum(wlAt(WL_CUS,2,'tariff',5))} at gold II`,d:`Goods +${wlNum(wlAt(WL_CUS,2,'tariff',0))} a day for each trade deal in force. Uses 2 goods a day.`,up:{goods:2}}}}};
BTIER.counting={2:{n:'Accountancy',cost:{food:416,timber:120,iron:30,goods:120},h:24,ug:2,uh:1.5,lines:{
  clearing:{n:'Clearing House',s:`building upkeep ${wlPct(wlAt(WL_CNT,2,'clearing',0))}% less, ${wlPct(wlAt(WL_CNT,2,'clearing',5))}% at gold II`,d:`The daily upkeep of your buildings is ${wlPct(wlAt(WL_CNT,2,'clearing',0))}% less: every bill is settled against another before a coin moves. Uses 2 goods a day.`,up:{goods:2}},
  guild:{n:'Guild of Accountants',s:`building upkeep ${wlPct(wlAt(WL_CNT,2,'guild',0))}% less, ${wlPct(wlAt(WL_CNT,2,'guild',5))}% at gold II, and Corruption −4 when it opens`,d:`The daily upkeep of your buildings is ${wlPct(wlAt(WL_CNT,2,'guild',0))}% less, and Corruption −4 when it opens. Uses 2 goods a day.`,up:{goods:2},once:{corrupt:-4},ow:'Corruption −4'}}}};
BTIER.assay={2:{n:'Bullion Exchange',cost:{food:416,timber:100,iron:100,goods:80},h:24,ug:2,uh:1.5,lines:{
  vault:{n:'Bullion Vault',s:`Gold Mines dig ${wlPct(wlAt(WL_AU,2,'vault',0))}% more, ${wlPct(wlAt(WL_AU,2,'vault',5))}% at gold II, and counterfeits, credit downgrades and trade sabotage against you ${WL_VAULT} points less likely to succeed`,d:`Your Gold Mines dig ${wlPct(wlAt(WL_AU,2,'vault',0))}% more. Foreign agents are ${WL_VAULT} points less likely to succeed in counterfeiting your currency, downgrading your credit rating or sabotaging your trade deals. Uses 2 goods a day.`,up:{goods:2}},
  goldx:{n:'Gold Exchange',s:`Gold Mines dig ${wlPct(wlAt(WL_AU,2,'goldx',0))}% more, ${wlPct(wlAt(WL_AU,2,'goldx',5))}% at gold II, and goods +${WL_GOLDX} a day for each gold bar they dig a day`,d:`Your Gold Mines dig ${wlPct(wlAt(WL_AU,2,'goldx',0))}% more, and goods +${WL_GOLDX} a day for each gold bar they dig a day, from the dealers on its floor. Uses 2 goods a day.`,up:{goods:2}}}}};
BTIER.savings={2:{n:'People’s Bank',cost:{food:416,timber:120,iron:30,goods:120},h:24,ug:2,uh:1.5,lines:{
  postal:{n:'Postal Savings Bank',s:'population growth +6%, income tax slowing growth half as much, and immigration +4%, +8% at gold II',d:`Population growth +6%, and income tax above ${TX_GROW}% slows growth only half as much. A savings book at every post office: immigration +4%. The best one counts. Uses 2 goods a day.`,growth:0.06,mig:0.04,up:{goods:2}},
  society:{n:'Building Society',s:`population growth +6%, income tax slowing growth half as much, and room for up to ${wlPct(WL_BS)}% more people, ${wlPct(WL_BS*2)}% at gold II`,d:`Population growth +6%, and income tax above ${TX_GROW}% slows growth only half as much. Mortgages for every street: your land has room for up to ${wlPct(WL_BS)}% more people, as many of your cities as have Housing Estates counting. Uses 2 goods a day.`,growth:0.06,up:{goods:2}}}}};
{const m=MILESTONES.find(m=>m.p===75);if(m)m.b=(m.b||[]).concat(WL_KEYS);}

/* the best finished one of building k in the cities of n's records (only the cities it holds, when T and i say where
   it stands): {l tier, ln line ('' at tier I), u upgrades, d when it was finished}, or null */
function wlOf(n,k,now,T,i){
  if(!n||n.npc||!Array.isArray(n.cities))return null;now=now||Date.now();let best=null;
  for(const c of n.cities){
    if(!c||!Array.isArray(c.b))continue;if(T&&i!==undefined&&T.owner&&T.owner[c.c]!==i)continue;
    for(const b of c.b){
      if(!b||b.k!==k||!(b.d<=now))continue;
      const t=cxTier(b,now),l=t.t>=2?2:1,u=clamp(cxUps(b,now)|0,0,CX_UG_MAX),s=l*10+u;
      if(!best||s>best.s)best={l,ln:l>=2?bTierLineKey(k,2,t.ln):'',u,d:b.d,s};
    }
  }
  return best;
}
/* the trade deals each nation has in force: both sides on the map, and not at war with each other */
function wlDeals(T){
  const m=new Map();let dl=null;try{dl=collectDeals();}catch(e){return m;}
  for(const d of (dl&&dl.active)||[]){
    if(T.byId[d.a]===undefined||T.byId[d.b]===undefined)continue;
    if(typeof atWar==='function'&&atWar(d.a,d.b))continue;
    for(const id of [d.a,d.b])m.set(id,(m.get(id)||0)+1);
  }
  return m;
}
/* in the economy, once the cities are counted: the Customs House's and the Gold Exchange's goods, and the upkeep the
   Counting House saves; what each did is kept on the nation's city aggregate for its list of effects */
function wlEcon(T,prod,dem,now){
  now=now||Date.now();const CS=cityState(T);let deals=null;
  T.list.forEach((x,i)=>{
    const n=x&&x.n,a=CS.agg[i];if(!n||x.npc||!a)return;
    a.wlCus=a.wlUp=a.wlAu=null;
    const cu=wlOf(n,'customs',now,T,i),cn=wlOf(n,'counting',now,T,i),au=wlOf(n,'assay',now,T,i);
    if(cu){if(!deals)deals=wlDeals(T);const c=deals.get(x.id)||0,g=c*wlAmt(WL_CUS,cu);if(g>0)prod.goods[i]+=g;a.wlCus={c,g};}
    if(cn){const cut=wlAmt(WL_CNT,cn),o={};let any=false;
      for(const r of RES){const v=Math.max(0,(a.up&&a.up[r])||0)*cut;if(v>0){dem[r][i]=Math.max(0,dem[r][i]-v);o[r]=v;any=true;}}
      if(any)a.wlUp=o;}
    if(au&&au.ln==='goldx'){let bars=0;for(const [c,b] of gdMines(n)){const s=gdState(c,b,now,T,i);if(s&&s.st==='dig')bars+=s.r;}
      const g=bars*WL_GOLDX;if(g>0){prod.goods[i]+=g;a.wlAu={bars,g};}}
  });
}
rsEcon=(f=>function(T,prod,dem){const r=f.apply(this,arguments);try{wlEcon(T,prod,dem);}catch(e){}return r;})(rsEcon);
/* the Assay Office: how much more the Gold Mines dig */
function wlAuOf(n,now,T,i){const w=wlOf(n,'assay',now,T,i);return w?wlAmt(WL_AU,w):0;}
/* the nation whose records hold city record c, when the map does not say: the player's own */
const wlRecOf=c=>S.nation&&Array.isArray(S.nation.cities)&&S.nation.cities.includes(c)?S.nation:null;
gdState=(f=>function(c,b,now,T,mi){
  const s=f.apply(this,arguments);
  try{if(s&&s.st==='dig'&&s.r>0){const n=T&&mi!==undefined&&T.list&&T.list[mi]?T.list[mi].n:wlRecOf(c),k=wlAuOf(n,now,T,mi);if(k>0)return Object.assign({},s,{r:s.r*(1+k),au:k});}}catch(e){}
  return s;
})(gdState);
/* the bars dug between t0 and t1: the Office's share for the part of that time it stood */
gdDug=(f=>function(n,t0,t1,T,mi){
  const v=f.apply(this,arguments);if(!(v>0)||!(t1>t0))return v;
  try{const w=wlOf(n,'assay',t1,T,mi);if(!w)return v;const sh=clamp((t1-Math.max(t0,w.d))/(t1-t0),0,1);return v*(1+wlAmt(WL_AU,w)*sh);}catch(e){return v;}
})(gdDug);
/* the Bullion Vault: foreign operations against a nation's money */
function wlVault(n,now){const w=wlOf(n,'assay',now);return !!w&&w.ln==='vault';}
cvOdds=(f=>function(me,x,k,rv,o){
  const r=f.apply(this,arguments);
  try{if(r&&WL_VAULT_K.includes(k)&&x&&!x.npc&&wlVault(x.n,o&&o.now)){
    const ps=r.ps.concat([['their Bullion Vault',-WL_VAULT]]),K=CV_KINDS[k]||CV_KINDS.s;let p=K.base;for(const a of ps)p+=a[1];
    return Object.assign({},r,{ps,p:clamp(p,10,90)});}}catch(e){}
  return r;
})(cvOdds);
buT3Def=(f=>function(n,now){const d=f.apply(this,arguments);try{if(wlVault(n,now))return d.concat([['Bullion Vault',`−${WL_VAULT} success against counterfeits, credit downgrades and trade sabotage`]]);}catch(e){}return d;})(buT3Def);
/* the Savings Bank: income tax above TX_GROW slows growth half as much (rateOf counts the points ct2TaxFree frees) */
ct2TaxFree=(f=>function(n,now){
  const v=f.apply(this,arguments);
  try{if(!wlOf(n,'savings',now))return v;const t=+(n.s&&n.s.tax)||0,over=Math.max(0,t-TX_GROW-v);return over>0?Math.round((v+over*WL_TAX)*100)/100:v;}catch(e){return v;}
})(ct2TaxFree);
/* the Building Society: more room for people, over the share of the nation's cities with Housing Estates */
function wlRoom(n,now){
  const w=wlOf(n,'savings',now);if(!w||w.ln!=='society')return 0;now=now||Date.now();
  const cs=cityList(n);if(!cs.length)return 0;const h=cs.filter(c=>(c.b||[]).some(b=>b&&b.k==='housing'&&b.d<=now)).length;
  return Math.round(WL_BS*CX_LV[clamp(w.u|0,0,CX_UG_MAX)]*h/cs.length*10000)/10000;
}
capacityOf=(f=>function(id,n){const v=f.apply(this,arguments);try{const m=n&&!n.npc?wlRoom(n):0;return m>0?Math.round(v*(1+m)*100)/100:v;}catch(e){return v;}})(capacityOf);
/* the Bonded Warehouse's trade deal slot */
function wlSlots(){try{const w=wlOf(S.nation,'customs');return w&&w.ln==='bonded'?1:0;}catch(e){return 0;}}
maxDeals=(f=>function(){return f.apply(this,arguments)+wlSlots();})(maxDeals);
/* what the next upgrade block brings (the upgrade panel), at the tier and line the nation's one stands at */
const WL_UG={
  customs:w=>`goods +${wlNum(wlAmt(WL_CUS,w))} a day for each trade deal`,
  counting:w=>`building upkeep ${wlPct(wlAmt(WL_CNT,w))}% less`,
  assay:w=>`Gold Mines dig ${wlPct(wlAmt(WL_AU,w))}% more`
};
nbUgLine=(f=>function(k,g,pol){
  if(!WL_UG[k])return f.apply(this,arguments);
  let w=null;try{w=wlOf(S.nation,k);}catch(e){w=null;}
  return WL_UG[k]({l:w?w.l:1,ln:w?w.ln:'',u:g});
})(nbUgLine);
bldEffectsX=(f=>function(a){
  const b=f.apply(this,arguments);
  try{
    if(a&&a.wlCus&&a.wlCus.g>0)b.push(`customs duties: goods +${fmtAmt(a.wlCus.g)} a day from ${a.wlCus.c} trade deal${a.wlCus.c===1?'':'s'}`);
    if(a&&a.wlUp)b.push('the Counting House saves '+Object.entries(a.wlUp).map(([r,v])=>fmtAmt(v)+' '+r).join(', ')+' a day of upkeep');
    if(a&&a.wlAu)b.push(`the Gold Exchange: goods +${fmtAmt(a.wlAu.g)} a day`);
  }catch(e){}
  return b;
})(bldEffectsX);

/* drawings for the city view and the icons */
Object.assign(DC_GLYPH,{
  customs:{w:6,h:3.3,f:(q,x)=>{q.box('face',x,5.6,2.2,{flat:1});q.poly('roof',[[x-0.2,-2.2],[x+2.8,-3.3],[x+5.8,-2.2]],{ol:1});
    for(const cx of [0.55,1.5,3.7,4.65])q.rect('cut',x+cx,-1.7,0.4,1.0);q.rect('back',x+2.4,-1.3,0.8,1.3,{ol:1});q.rect('flag',x+2.7,-4.3,0.9,0.5);}},
  counting:{w:4,h:4.3,f:(q,x)=>{q.box('face',x,3.8,3.2,{flat:1});q.poly('roof',[[x-0.2,-3.2],[x+1.9,-4.3],[x+4,-3.2]],{ol:1});
    for(const cy of [-2.8,-1.7])for(const cx of [0.45,1.6,2.75])q.rect('cut',x+cx,cy,0.6,0.7);q.rect('back',x+1.5,-0.9,0.8,0.9,{ol:1});}},
  assay:{w:4.6,h:4.2,f:(q,x)=>{q.box('face',x,4.2,2.2,{flat:1});q.rect('face',x+1.6,-4.2,1,2,{ol:1});q.rect('roof',x+1.4,-4.4,1.4,0.3);
    q.rect('cut',x+0.55,-1.6,0.6,0.9);q.rect('cut',x+3.05,-1.6,0.6,0.9);q.rect('back',x+1.7,-1.1,0.8,1.1,{ol:1});}},
  savings:{w:4.6,h:3.6,f:(q,x)=>{q.box('face',x,4.2,2.3,{flat:1});q.poly('roof',[[x-0.2,-2.3],[x+2.1,-3.6],[x+4.4,-2.3]],{ol:1});
    for(const cx of [0.5,1.3,2.6,3.4])q.rect('cut',x+cx,-1.8,0.3,1.8);q.rect('back',x+1.75,-1.1,0.7,1.1,{ol:1});}}
});
Object.assign(BLD_ICO,{
  customs:'<path d="M3.5 20.5h17"/><path d="M5 20.5V10l7-4.5 7 4.5v10.5"/><path d="M9.5 20.5v-4.5h5v4.5"/><path d="M12 5.5V2.5h3.5v2h-3.5"/><path d="M8 12h8"/>',
  counting:'<rect x="4" y="4.5" width="16" height="15" rx="1"/><path d="M4 9.5h16M4 14.5h16"/><circle cx="8" cy="9.5" r="1.3"/><circle cx="12" cy="14.5" r="1.3"/><circle cx="15.5" cy="9.5" r="1.3"/><circle cx="8.5" cy="14.5" r="1.3"/>',
  assay:'<path d="M12 4v15.5M8 20.5h8M5 7.5h14"/><path d="M5 7.5 2.5 13h5Z"/><path d="M19 7.5 16.5 13h5Z"/><circle cx="12" cy="4" r="1"/>',
  savings:'<path d="M3.5 20.5h17"/><path d="M4 9.5 12 4.5l8 5Z"/><rect x="7" y="12" width="10" height="6.5" rx="1"/><path d="M10.5 14.5h3"/>'
});
/* the test probe: what test/wealth-buildings-page.mjs reads */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.WL=()=>({WL_CUS,WL_CNT,WL_AU,WL_VAULT,WL_GOLDX,WL_TAX,WL_BS,WL_KEYS,wlOf,wlAmt,wlDeals,wlRoom,wlSlots,wlVault,wlAuOf,economy,cityState,territory,bldAggOf,cvOdds,CV_KINDS,ct2TaxFree,rateOf,capacityOf,maxDeals,gdState,gdDug,nbUgLine,bldEffectsX,buT3Def,BUILDINGS,BTIER,MILESTONES,myId,S});}catch(e){}
