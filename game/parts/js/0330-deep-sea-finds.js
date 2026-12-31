/* ───────── deep-sea finds (2026-11-26): fleeting finds out at sea, reached by a salvage ship from a Harbour ─────────
   The open sea has fleeting finds of its own: pearl beds, treasure galleons, bullion steamers, sea-floor meteorites
   and more (the kinds marked ds in FL_KINDS), up to DS_DL hexes from land. They come from lanes of their own after the
   land's eight (flFrame and flSite hand lanes from FL_LANES on to dsFrame and dsSite), as many as the region's sea near
   land holds: about one find for every DS_PER hexes of it, so a wide ocean carries more (the lanes are worked out from
   the map as it was made, so every viewer counts the same). Each lane owns its own points of a lattice five hexes
   apart, as the land's do. A find lies at a depth, from its distance to land: the shelf (1 to 3 hexes out), deep water
   (4 to 7) or the abyss (8 to 12), and each kind keeps to its own depth.
   A salvage ship sails from one of the nation's Harbours, by sea (lakes do not count): DS_REACH hexes, DS_BLOCK_R more
   for each upgrade block of that Harbour (a Grand Port counts as gold, and a Salvage Port adds 3 a block again), and
   DS_NAVY_R more with a navy (55 at first; 60 since 27 Nov 2026, when every reach grew by 5). Deep water needs a blue
   Harbour or better, the abyss a gold one or a Grand Port, and the ship of a Harbour deep enough must reach the find
   too: when only shallower Harbours do, the reason names the deep one and how far short it falls (dsFarWhy). The haul
   is the find's bonus times the tier the roll gives times the Harbour's multiplier (CX_LV: ×1, and ×2 at gold; ×2 for a
   Grand Port; ×2.5 to ×3 for a Salvage Port) times the share of its place (DS_PLACE: the five shares 30, 25, 20, 15 and
   10%, as ×1.5 to ×0.5 of an even fifth). The deep sea's bonuses have caps of their own (flTotals).
   A voyage is kept in n.fl like a party (the same five places, the same d20), with the harbour it sailed from (hb), its
   multiplier ×100 (hm) and level (hl) stamped on it. One ship sails at a time, two with a Salvage Port; each rests
   DS_CD in dock after it arrives, DS_DMG_CD after a natural 1. A haul may bring home a curio for the Museum's
   Treasures of the Deep (n.fl's cu), and is counted in the tally (ds, ds:h<level>, ds:b<depth>, ds:gold, ds:leg,
   ds:abyss:leg) for the achievements and the admin portal's statistics. */
const DS_PER=2200,DS_MINL=8,DS_MAXL=48,DS_MIN=6*FL_H,DS_MAX=48*FL_H,DS_GAP_P=0.35,DS_SEA_P=0.12,DS_DL=12,DS_BANDS=[3,7],
  DS_REACH=60,DS_BLOCK_R=4,DS_NAVY_R=15,DS_CD=45*60000,DS_DMG_CD=3*FL_H,DS_PLACE=[1,1.5,1.25,1,0.75,0.5],DS_SOON=30*60000,DS_HM_MAX=420,DS_CU_P=0.2,
  DS_BAND_N=['on the shelf','in deep water','in the abyss','in the trench'],DS_BAND_S=['Shelf','Deep water','Abyss','Trench'],
  DS_BAND_NEED=['any Harbour reaches it','needs a blue Harbour or better','needs a gold Harbour or a Grand Port','needs an Abyssal Yard'],
  DS_HL_N=['Harbour','grey Harbour','green Harbour','blue Harbour','purple Harbour','gold Harbour','Grand Port','Salvage Port','Admiralty','Abyssal Yard'];
/* the trench (13 December 2026): open sea DS_TR[0] to DS_TR[1] hexes from land, deeper than the abyss, which only an
   Abyssal Yard (the Harbour's tier III salvage line) reaches. Its finds (the kinds with bd 3, dealt by tw) come from
   lanes of their own from DS_TR_K0, after every deep lane there can be, about one for every DS_TR_PER hexes of trench
   (DS_TR_MINL to DS_TR_MAXL lanes, none with fewer than DS_TR_MIN hexes): the deep sea's own finds stay where they
   were. A trench haul may bring home a curio of the Treasures of the Trench, and gold bars: DS_TR_GOLD is the chance
   in a hundred by the roll's tier (1 to 4), two bars from a legendary haul. An Abyssal Yard sends three ships, its
   lookouts see deep finds DS_TR_SOON early, and its ships sail DS_BLOCK_R more a block past a gold Salvage Port's. */
const DS_TR=[13,15],DS_TR_K0=FL_LANES+DS_MAXL,DS_TR_PER=2400,DS_TR_MIN=150,DS_TR_MINL=2,DS_TR_MAXL=8,DS_TR_GOLD=[0,25,30,40,60],DS_TR_SOON=60*60000,
  DS_SHIP_W=['one','two','three'],DS_SHIP_ORD=['first','second','third'];
const DS_KEYS=FL_KEYS.filter(k=>FL_KINDS[k].ds),DS_PLAIN=DS_KEYS.filter(k=>FL_KINDS[k].sea==null&&FL_KINDS[k].w>0),DS_SEA_KINDS=[0,1,2,3].map(s=>DS_KEYS.filter(k=>FL_KINDS[k].sea===s)),
  DS_TR_KINDS=DS_KEYS.filter(k=>FL_KINDS[k].bd===3&&FL_KINDS[k].tw>0);
const DS_LATE=['Your ship reached the spot to find a slick of oil, a floating crate of nothing, and the wake of someone else’s ship.',
  'Whatever lay here has gone back to the deep. The divers went down anyway and came up with a very surprised crab.',
  'They arrived in good time for a find that was no longer there. The captain blames the tide tables, loudly.'];
const DS_CLEAN=['By the time your ship dropped anchor, five other ships had stripped {K} bare. The divers took photographs of the empty hold and called it research.',
  'Your ship arrived sixth, to find {K} picked clean and a queue of rowing boats selling souvenirs. They bought a postcard of a pearl.',
  'All five places were taken. Your crew stayed for the fish supper on the other ships’ decks, which was excellent.',
  'Your ship found {K} already picked clean, so the divers mapped the sea bed thoroughly and pronounced it “very wet”.'];
const DS_MISHAP='Your ship claimed a place, then spent most of the voyage untangling the diving lines. They brought home a little, and a sea shanty nobody asked for.';
const dsMult=(hm,place)=>clamp(Number.isFinite(+hm)&&+hm>0?+hm:100,100,DS_HM_MAX)/100*(DS_PLACE[place]||1);

/* ── the sea's lattice: distance to land, depth, and each lane's cells by depth ── */
let DSG=null;
/* e: the era (flEra), as for the fleeting finds' lattice: 0 the old map's (as it always was), 1 the whole map's */
function dsGrid(e){
  e=SOUTH&&e?1:0;if(!DSG||DSG.reg!==REG.id||DSG.N!==MAP.N)DSG={reg:REG.id,N:MAP.N,g:[null,null]};if(DSG.g[e])return DSG.g[e];
  const old=SOUTH&&!e,F=old?front5():null;
  const t0=performance.now(),N=old?FRONT_N:MAP.N,ROWS=old?FRONT_ROWS:MAP.ROWS,C=MAP.COLS,T=MAP_T0,nb=old?F.nbr:MAP.nbr,lk=LAKE||lakeMap(),dl=new Int16Array(N).fill(-1),near=new Int32Array(N).fill(-1),q=new Int32Array(N);let h=0,tl=0;
  for(let c=0;c<N;c++)if(T[c]>=2){dl[c]=0;near[c]=c;q[tl++]=c;}
  while(h<tl){const c=q[h++];if(dl[c]>DS_DL+3)continue;for(let d=0;d<6;d++){const j=nb[c*6+d];if(j>=0&&dl[j]<0){dl[j]=dl[c]+1;near[j]=near[c];q[tl++]=j;}}}
  const band=new Int8Array(N).fill(-1);let cnt=0;
  for(let c=0;c<N;c++){if(T[c]>=2||lk[c]||dl[c]<1||dl[c]>DS_DL)continue;const r=(c/C)|0,x=c%C;if(r<1||x<1||r>=ROWS-1||x>=C-1||SITE_AT.has(c))continue;
    band[c]=dl[c]<=DS_BANDS[0]?0:dl[c]<=DS_BANDS[1]?1:2;cnt++;}
  const L=cnt?clamp(Math.round(cnt/(DS_PER*0.72)),DS_MINL,DS_MAXL):0,lanes=Array.from({length:L},()=>[[],[],[]]);
  if(L)for(let r=2,j=0;r<ROWS-1;r+=FL_SPACE,j++)for(let x=2+(j&1?2:0);x<C-1;x+=FL_SPACE){
    const c=r*C+x,cells=[c];for(let d=0;d<6;d++){const y=nb[c*6+d];if(y>=0)cells.push(y);}
    const ok=cells.filter(y=>band[y]>=0);if(!ok.length)continue;const k=hash('dspt:'+REG.id+':'+x+':'+r)%L;for(const y of ok)lanes[k][band[y]].push(y);}
  /* the trench: its hexes (tb), how many (tc), its lanes (TL) and each lane's hexes (tl, trl here), on the same lattice */
  const tb=new Uint8Array(N);let tc=0;
  for(let c=0;c<N;c++){if(T[c]>=2||lk[c]||dl[c]<DS_TR[0]||dl[c]>DS_TR[1])continue;const r=(c/C)|0,x=c%C;if(r<1||x<1||r>=ROWS-1||x>=C-1||SITE_AT.has(c))continue;tb[c]=1;tc++;}
  const TL=tc>=DS_TR_MIN?clamp(Math.round(tc/DS_TR_PER),DS_TR_MINL,DS_TR_MAXL):0,trl=Array.from({length:TL},()=>[]);
  if(TL)for(let r=2,j=0;r<ROWS-1;r+=FL_SPACE,j++)for(let x=2+(j&1?2:0);x<C-1;x+=FL_SPACE){
    const c=r*C+x,cells=[c];for(let d=0;d<6;d++){const y=nb[c*6+d];if(y>=0)cells.push(y);}
    const ok=cells.filter(y=>tb[y]);if(!ok.length)continue;const k=hash('dstr:'+REG.id+':'+x+':'+r)%TL;for(const y of ok)trl[k].push(y);}
  return DSG.g[e]={reg:REG.id,N,L,lanes,band,dl,near,cnt,tc,TL,tl:trl,ms:performance.now()-t0};
}
function dsLanes(e){return dsGrid(e).L;}
/* the most deep lanes of either era: a lane past its own era's count has no frames */
function dsLanesMax(){return SOUTH?Math.max(dsLanes(0),dsLanes(1)):dsLanes(0);}
/* the trench's lanes (from DS_TR_K0), in an era and the most of either */
function dsTrLanes(e){return dsGrid(e).TL;}
function dsTrMax(){return SOUTH?Math.max(dsTrLanes(0),dsTrLanes(1)):dsTrLanes(0);}
/* whether sea lane k (FL_LANES or more) has frames in era e: a deep lane within its era's count, or a trench lane */
function dsLaneOk(k,e){return k>=DS_TR_K0?k-DS_TR_K0<dsTrLanes(e):k>=FL_LANES&&k<FL_LANES+dsLanes(e);}
/* every sea lane there may be: the deep lanes, then the trench's */
function dsLaneKs(){const out=[],L=dsLanesMax(),M=dsTrMax();for(let k=FL_LANES;k<FL_LANES+L;k++)out.push(k);for(let k=DS_TR_K0;k<DS_TR_K0+M;k++)out.push(k);return out;}
/* a deep lane's cells where a kind may lie: its depth's (a trench lane's, for the trench's kinds only) */
function dsCands(k,kind,e){const K=FL_KINDS[kind];if(k>=DS_TR_K0){const t=dsGrid(e).tl[k-DS_TR_K0];return t&&K&&K.ds&&K.bd===3?t:[];}
  const l=dsGrid(e).lanes[k-FL_LANES];return l&&K&&K.ds&&K.bd<3?l[K.bd]:[];}
/* the stretches of a deep lane k in frame f, as flFrame's: 6 to 48 hours, a third of them quiet */
function dsFrame(k,f){
  const key='D'+REG.id+':'+k+':'+f;let out=flMemo.get(key);if(out)return out;if(flMemo.size>3000)flMemo.clear();
  const F0=flOff(k)+f*FL_FRAME,end=F0+FL_FRAME,r=rng(hash('dsf:'+REG.id+':'+k+':'+f));out=[];let pos=F0,j=0;
  while(end-pos>=DS_MIN){
    const gap=r()<DS_GAP_P;let L=gap?DS_MIN+r()*14*FL_H:DS_MIN+(DS_MAX-DS_MIN)*Math.pow(r(),2.2);L=Math.round(L/60000)*60000;
    if(end-pos-L<DS_MIN)L=end-pos;let sea=-1;
    if(!gap&&r()<DS_SEA_P){const I=flSeason(pos),se=I.end;
      if(se-pos>=DS_MIN){if(pos+L<=se)sea=I.si;else{const L2=se-pos,rest=end-pos-L2;if(rest>=DS_MIN||rest<=0){L=L2;sea=I.si;}}}}
    out.push({k,f,j,b:pos,L,gap,sea});pos+=L;j++;}
  flMemo.set(key,out);return out;
}
/* a storm or blizzard at sea in the hours before a stretch begins sends a freighter down in the lane's deep water */
function dsWxAt(k,b,e){
  const cells=dsCands(k,'foundered',e),L=dsLanes(e);if(!cells.length||!L)return null;
  for(const dt of [0.5,1.5,2.5]){let W;try{W=wxSys(b-dt*FL_H);}catch(e){return null;}
    for(const q of W){if(q.e<0.3||(q.s.type!=='storm'&&q.s.type!=='blizzard')||hash('dsw:'+q.s.id)%L!==k-FL_LANES)continue;const lim=wxCore(q.e)+0.25,hc=cells.filter(c=>wxDist(q,MAP.cx[c],MAP.cy[c])<lim);if(hc.length)return {cells:hc,s:q.s};}}
  return null;
}
/* the find of one deep stretch, decided once: the season's kind, the storm's, or one of the plain kinds by weight */
function dsSite(seg){
  const key=REG.id+':'+seg.k+':'+seg.f+':'+seg.j;let s=flMemo.get('S'+key);if(s)return s;
  const r=rng(hash('dss:'+key)),x={p:seaPhase(seg.b+seg.L/2)},pick=a=>a[Math.floor(r()*a.length)],era=flEra(seg.k,seg.f);let kind=null,cell=-1,wx=null;
  const place=kd=>{const K=FL_KINDS[kd],a=dsCands(seg.k,kd,era),c=K.fs?a.filter(q=>{try{return !!K.f(q,x);}catch(e){return false;}}):a;return c.length?pick(c):-1;};
  /* a trench lane deals the trench's kinds by tw, and nothing else */
  const tr=seg.k>=DS_TR_K0;
  if(tr){const pool=DS_TR_KINDS.slice();while(pool.length&&!kind){let tot=0;for(const kd of pool)tot+=FL_KINDS[kd].tw;let u=r()*tot,kd=pool[pool.length-1];for(const q of pool){u-=FL_KINDS[q].tw;if(u<0){kd=q;break;}}
    const c=place(kd);if(c>=0){kind=kd;cell=c;}else pool.splice(pool.indexOf(kd),1);}}
  if(!tr&&seg.sea>=0)for(const kd of DS_SEA_KINDS[seg.sea]){const c=place(kd);if(c>=0){kind=kd;cell=c;break;}}
  if(!kind&&!tr){const w=dsWxAt(seg.k,seg.b,era),u=r();if(w&&u<0.8){kind='foundered';cell=pick(w.cells);wx=w.s.name||wxPhrase(w.s);}}
  if(!kind&&!tr){const pool=DS_PLAIN.slice();while(pool.length&&!kind){let tot=0;for(const kd of pool)tot+=FL_KINDS[kd].w;let u=r()*tot,kd=pool[pool.length-1];for(const q of pool){u-=FL_KINDS[q].w;if(u<0){kd=q;break;}}
    const c=place(kd);if(c>=0){kind=kd;cell=c;}else pool.splice(pool.indexOf(kd),1);}}
  const K=FL_KINDS[kind||'pearls'];
  s={key,k:seg.k,f:seg.f,j:seg.j,b:seg.b,L:seg.L,e:seg.b+seg.L,kind:kind||'pearls',c:cell,sea:K.sea!=null?K.sea:-1,wx,ds:1,bd:K.bd};
  flMemo.set('S'+key,s);return s;
}
/* the deep-sea finds alive at t (not on a hex since filled in), and those that appeared in [t0, t1) */
function dsAlive(t){
  t=t==null?flNow():t;const out=[];
  for(const k of dsLaneKs()){const f=flFrameOf(k,t);if(!dsLaneOk(k,flEra(k,f)))continue;for(const g of dsFrame(k,f)){if(g.gap||t<g.b||t>=g.b+g.L)continue;const s=dsSite(g);if(s.c>=0&&MAP.T[s.c]<2)out.push(s);}}
  return out.sort((a,b)=>a.e-b.e||a.k-b.k);
}
function dsSpawns(t0,t1){
  const out=[];
  for(const k of dsLaneKs())for(let f=flFrameOf(k,t0);f<=flFrameOf(k,t1);f++){if(!dsLaneOk(k,flEra(k,f)))continue;for(const g of dsFrame(k,f)){if(g.gap||g.b<t0||g.b>=t1)continue;const s=dsSite(g);if(s.c>=0&&MAP.T[s.c]<2)out.push(s);}}
  return out.sort((a,b)=>a.b-b.b||a.k-b.k);
}
/* where a deep find lies, for a headline: off the nearest city of anybody's within 14 hexes, or off its landmass */
function dsOff(c){
  try{let best=null,bd=15;for(const ct of cityState(territory()).all){if(!ct.active)continue;const d=hexDist(ct.c,c);if(d<bd){bd=d;best=ct;}}if(best)return 'off '+best.nm;}catch(e){}
  const p=placePhrase(c);return p.replace(/^out at sea /,'');
}
/* a hex of open sea, in words: out at sea off the nearest landmass (placePhrase knew only land and lakes) */
placePhrase=(f=>function(i){
  try{if(i>=0&&i<MAP.N&&MAP.T[i]<2&&!isLake(i)){const G0=dsGrid(0),G=i<G0.N&&G0.near[i]>=0?G0:dsGrid(1),c=i<G.N?G.near[i]:-1,k=c>=0?MAP.comp[c]:-1,L=k>=0?MAP.comps[k]:null;return L&&L.name?'out at sea off '+L.name:'out at sea';}}catch(e){}
  return f.apply(this,arguments);})(placePhrase);

/* ── harbours and ships ── */
/* every Harbour the nation has working, in a city it holds on the sea: its haul multiplier (hm, ×100), its level (hl),
   how far its ship sails (reach), what it adds to the roll and how deep it reaches (band); the best first */
function dsHarbours(n){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined||!n)return [];let CS;try{CS=cityState(T);}catch(e){return [];}
  /* an Admiralty counts as a navy for every Harbour (13 December 2026) */
  const mine=CS.all.filter(ct=>ct.hi===mi&&ct.active&&ct.done.includes('harbour')&&isCoastal(ct.c)),out=[];
  const navy=!!pol(n).navalFleet||mine.some(ct=>dsHbLine(ct)==='admiralty');
  for(const ct of mine)out.push(dsHbInfo(ct,navy));
  return out.sort((a,b)=>b.hm-a.hm||b.reach-a.reach||a.c-b.c);
}
/* a Harbour's line at tier II or III (cityState's city), or '' */
function dsHbLine(ct){const tq=ct&&ct.tr&&ct.tr.harbour;return tq&&tq.t>=2?bTierLineKey('harbour',tq.t,tq.ln):'';}
/* at tier III (t3, 13 December 2026) an Admiralty (adm) hauls as a Grand Port; an Abyssal Yard (ab) hauls ×3 rising to
   ×3.5, sails as far as a gold Salvage Port and DS_BLOCK_R more a block, and reaches the trench (band 3) */
function dsHbInfo(ct,navy){
  /* at tier IV (31 December 2026) its five new blocks count on top of tier III's five */
  const tq=ct.tr&&ct.tr.harbour,u=Math.min(CX_UG_MAX,Math.max(0,(ct.ug&&ct.ug.harbour)|0))+(tq&&tq.t>=4?CX_UG_MAX:0),t2=!!(tq&&tq.t>=2),t3=!!(tq&&tq.t>=3),t4=!!(tq&&tq.t>=4),ln=t2?bTierLineKey('harbour',tq.t,tq.ln):'',sv=ln==='salvage',ab=t3&&ln==='abyssal',adm=t3&&ln==='admiralty';
  return {c:ct.c,nm:ct.nm,u,t2,t3,...(t4?{t4}:{}),ln,sv,ab,adm,fast:typeof tsLine==='function'&&tsLine(ct,'tsbeacon')==='harbour'?typeof tsStep==='function'?tsStep(ct,'tsbeacon'):1:0,hl:ab?9:adm?8:sv?7:t2?6:u,hm:Math.round((ab?3+0.1*u:sv?2.5+0.1*u:t2?2:CX_LV[u])*100),
    reach:DS_REACH+(ab?(DS_BLOCK_R+3)*CX_UG_MAX+DS_BLOCK_R*u:t2?DS_BLOCK_R*CX_UG_MAX+(sv?3*u:0):DS_BLOCK_R*u)+(navy?DS_NAVY_R:0),roll:t2||u>=5?2:u>=3?1:0,band:ab?3:t2||u>=5?2:u>=3?1:0};
}
/* “blue Harbour”, “Grand Port”, “Salvage Port”, “Abyssal Yard”; and with the city, “Portwick’s blue Harbour” */
function dsHbWord(H){return H.ab?H.t4?'Abyssal Institute':'Abyssal Yard':H.adm?H.t4?'High Admiralty':'Admiralty':H.sv?'Salvage Port':H.t2?'Grand Port':H.u?CX_UG[H.u-1].c+' Harbour':'Harbour';}
function dsHbName(H){return `${H.nm}’s ${dsHbWord(H)}`;}
function dsHbCity(c){try{const ct=cityState(territory()).all.find(x=>x.c===c);return ct?ct.nm:'';}catch(e){return '';}}
function dsDock(n){try{const T=territory(),mi=T.byId[myId()];return cityState(T).all.some(ct=>ct.hi===mi&&ct.active&&ct.done.includes('dockyard'));}catch(e){return false;}}
/* hexes by sea from a harbour city, up to reach (cells: every hex reached); a few kept */
const DS_SD=new Map();
function dsSeaDist(c,reach){
  const key=REG.id+'|'+(typeof RECL!=='undefined'&&RECL?RECL.sig:'')+'|'+c+'|'+reach;let d=DS_SD.get(key);if(d)return d;
  const lk=LAKE||lakeMap(),sea=j=>MAP.T[j]<2&&!lk[j],q=[];d=new Int16Array(MAP.N).fill(-1);
  for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&sea(j)&&d[j]<0){d[j]=1;q.push(j);}}
  for(let h=0;h<q.length;h++){const a=q[h];if(d[a]>=reach)continue;for(let k=0;k<6;k++){const j=MAP.nbr[a*6+k];if(j>=0&&d[j]<0&&sea(j)){d[j]=d[a]+1;q.push(j);}}}
  d.cells=q;if(DS_SD.size>=16)DS_SD.delete(DS_SD.keys().next().value);DS_SD.set(key,d);return d;
}
/* the sea some harbours' ships reach, as one mask (every harbour's, or the ports the small map shows); a few kept */
const DSU=new Map();
function dsReachSetOf(H){
  const k=REG.id+'|'+H.map(h=>h.c+':'+h.reach).join(',');let U=DSU.get(k);if(U)return U;
  U=new Uint8Array(MAP.N);for(const h of H)for(const c of dsSeaDist(h.c,h.reach).cells)U[c]=1;if(DSU.size>=4)DSU.delete(DSU.keys().next().value);DSU.set(k,U);return U;
}
function dsReachSet(n){return dsReachSetOf(n?dsHarbours(n):[]);}
/* the harbours whose ship reaches a find, with the distance (d): those deep enough first, the richest haul first */
function dsReachOf(s,H){const out=[];for(const h of H){const d=dsSeaDist(h.c,h.reach)[s.c];if(d>=1&&d<=h.reach)out.push(Object.assign({d},h));}return out;}
function dsFit(s,H){return dsReachOf(s,H).filter(o=>o.band>=s.bd).sort((a,b)=>b.hm-a.hm||a.d-b.d);}
/* the voyages: at sea, in dock (resting after it arrives), the reports waiting, and when a ship is free */
function dsVoyages(n){return ((n&&n.fl)||[]).filter(e=>e&&e.hb!=null).sort((a,b)=>a.s-b.s);}
/* ships: one, two with a Salvage Port, three with an Abyssal Yard */
function dsShips(n){const H=dsHarbours(n);return H.some(h=>h.ab)?3:H.some(h=>h.sv)?2:1;}
const dsShipsBusy=k=>k>2?'All three of your ships are':k>1?'Both your ships are':'Your salvage ship is';
const dsRest=e=>e.r===1?DS_DMG_CD:DS_CD;
function dsAtSea(n,t){return dsVoyages(n).filter(e=>e.a>t);}
function dsInDock(n,t){return dsVoyages(n).filter(e=>e.a<=t&&e.a+dsRest(e)>t);}
function dsDue(n,t){return dsVoyages(n).filter(e=>!e.h&&e.a<=t);}
/* which ships are free in port at t, by index: a voyage names its ship (sh: 0, or 1 for a Salvage Port's second); one
   sent before ships had names takes the first ship not named */
function dsFreeShips(n,t){
  const k=dsShips(n),B=dsVoyages(n).filter(e=>e.s<=t&&e.a+dsRest(e)>t),used=new Set(),named=e=>e.sh===0||e.sh===1||e.sh===2,m=Math.max(2,k);
  for(const e of B)if(named(e))used.add(e.sh);
  for(const e of B)if(!named(e))for(let i=0;i<m;i++)if(!used.has(i)){used.add(i);break;}
  const out=[];for(let i=0;i<k;i++)if(!used.has(i))out.push(i);return out;
}
function dsFreeAt(n,t){if(dsFreeShips(n,t).length)return 0;const B=dsVoyages(n).filter(e=>e.s<=t&&e.a+dsRest(e)>t);return B.length?Math.min(...B.map(e=>e.a+dsRest(e))):0;}
/* the ports a player chose (n.shp, in the private half; n.dsp is the Dispatch's classifieds): each ship's home port (p: a harbour city's cell, or null) and
   how the port is chosen when no home port can go (r: h the best haul, f the fastest voyage, c the cheapest) */
const DS_RULES=[['h','the best haul'],['f','the fastest voyage'],['c','the cheapest voyage']];
function dsPrefs(n){const d=n&&n.shp&&typeof n.shp==='object'?n.shp:{},p=Array.isArray(d.p)?d.p:[];return {p:[0,1,2].map(i=>Number.isInteger(p[i])&&p[i]>=0?p[i]:null),r:DS_RULES.some(x=>x[0]===d.r)?d.r:'h'};}
const dsMins=o=>Math.max(1,Math.round(Math.max(12,Math.min(90,15+75*Math.min(1,o.d/Math.max(1,o.reach))))*(o.fast?1-0.05*o.fast:1)));
const dsCostSum=o=>{const c=flCost(o.d);return RES.reduce((a,r)=>a+(c[r]||0),0);};
/* the harbours that can go, the rule's choice first; any that would arrive after the find is gone come last */
function dsByRule(fit,r,s,t){
  const late=o=>t+dsMins(o)*60000>=s.e?1:0,key=r==='f'?(a,b)=>dsMins(a)-dsMins(b):r==='c'?(a,b)=>dsCostSum(a)-dsCostSum(b):()=>0;
  return fit.slice().sort((a,b)=>late(a)-late(b)||key(a,b)||b.hm-a.hm||a.d-b.d);
}
/* the port chosen for a find, kept on this device until the find is gone (S.dsHb by key, S.dsHbE when each ends) */
const DS_PICK_KEY='edictum.dsPort';
function dsPicks(){
  if(!S.dsHb){const v={},E={};try{const o=JSON.parse(localStorage.getItem(DS_PICK_KEY)||'{}')||{},now=Date.now();for(const k in o){const q=o[k];if(Array.isArray(q)&&Number.isInteger(q[0])&&q[1]>now){v[k]=q[0];E[k]=q[1];}}}catch(e){}S.dsHb=v;S.dsHbE=E;}
  return S.dsHb;
}
function dsPick(k){const v=dsPicks()[k];return Number.isInteger(v)?v:null;}
function dsSetPick(k,c){
  dsPicks();const s=flByKey(k),v=Object.assign({},S.dsHb),E=Object.assign({},S.dsHbE||{});
  if(c==null){delete v[k];delete E[k];}else{v[k]=c;E[k]=s&&s.e?s.e:Date.now()+2*DAY;}
  S.dsHb=v;S.dsHbE=E;try{const o={},now=Date.now();for(const q in v)if(E[q]>now)o[q]=[v[q],E[q]];localStorage.setItem(DS_PICK_KEY,JSON.stringify(o));}catch(e){}
}
/* the roll's modifiers at sea: science and education as for a party, the navy, a Naval Dockyard, the Harbour (blue +1,
   gold or a Grand Port +2), a genius, and the weather over the find on arrival (calm seas +1) */
function dsParts(n,s,hb,ta){
  const sx=flStatsOf(myId(),n)||n.s,p=pol(n),out=[],sci=Math.floor(sx.sci/20),edu=Math.floor(n.s.edu/25);
  if(sci)out.push(['science',sci]);if(edu)out.push(['education',edu]);
  if(p.navalFleet)out.push(['the navy',2]);
  if(dsDock(n))out.push(['a Naval Dockyard',1]);
  if(hb&&hb.roll)out.push(['the '+dsHbWord(hb),hb.roll]);
  if(cabTrait(n,'genius'))out.push(['a genius in the cabinet',1]);
  let o=null;try{o=wxOver(s.c,ta);}catch(e){}
  if(o&&WX_TYPES[o.s.type]&&WX_TYPES[o.s.type].exp<0)out.push([(o.s.type==='storm'?'a storm':wxPhrase(o.s))+' over the find on arrival',WX_TYPES[o.s.type].exp]);else out.push(['calm seas on arrival',1]);
  return out;
}
/* hexes by sea from the nearest of some harbours to every hex, however far (d), and which of them is nearest (src, an
   index into H): for saying how far short a harbour's ship falls. One search for them all, a few kept */
const DS_FD=new Map();
function dsFarDist(H){
  const key=REG.id+'|'+(typeof RECL!=='undefined'&&RECL?RECL.sig:'')+'|'+H.map(h=>h.c).join(',');let r=DS_FD.get(key);if(r)return r;
  const lk=LAKE||lakeMap(),sea=j=>MAP.T[j]<2&&!lk[j],d=new Int16Array(MAP.N).fill(-1),src=new Int16Array(MAP.N).fill(-1),q=[];
  H.forEach((h,i)=>{for(let k=0;k<6;k++){const j=MAP.nbr[h.c*6+k];if(j>=0&&sea(j)&&d[j]<0){d[j]=1;src[j]=i;q.push(j);}}});
  for(let x=0;x<q.length;x++){const a=q[x];for(let k=0;k<6;k++){const j=MAP.nbr[a*6+k];if(j>=0&&d[j]<0&&sea(j)){d[j]=d[a]+1;src[j]=src[a];q.push(j);}}}
  r={d,src};if(DS_FD.size>=6)DS_FD.delete(DS_FD.keys().next().value);DS_FD.set(key,r);return r;
}
/* why no harbour's ship can sail to a find (all: those whose ship reaches it, every one too shallow): out of everyone's
   reach, or reached only by shallower harbours. A Harbour deep enough is named when its ship falls short, with how far
   the find is and how far it sails (g: that harbour, fd its distance), so a gold Harbour too far away never reads as
   a missing gold Harbour */
function dsFarWhy(s,H,all){
  const deep=H.filter(h=>h.band>=s.bd),rg=Math.max(...H.map(h=>h.reach)),need=s.bd===3?'the trench needs an Abyssal Yard':s.bd===2?'the abyss needs a gold Harbour or a Grand Port':'deep water needs a blue Harbour or better';
  let g=null;if(deep.length){const F=dsFarDist(deep),fd=F.d[s.c];if(fd>=1&&deep[F.src[s.c]])g=Object.assign({fd},deep[F.src[s.c]]);}
  if(!all.length)return {g,why:g?`Out of reach: ${g.fd} hexes by sea from ${dsHbName(g)}, and its ship sails ${g.reach}.`:`Out of reach: your ships sail ${rg} hexes by sea.`};
  const near=all.length>2?`${all.length} of your Harbours`:list(all.map(dsHbName));
  if(g)return {g,why:`Too far for ${dsHbName(g)}: ${g.fd} hexes by sea, and its ship sails ${g.reach}. ${near} ${all.length>1?'reach':'reaches'} it, but ${need}.`};
  if(deep.length)return {g,why:`No sea route leads there from ${deep.length>2?'your deeper Harbours':list(deep.map(dsHbName))}, and ${near} ${all.length>1?'are':'is'} too shallow: ${need}.`};
  return {g,why:`Too deep for your harbours: ${need}.`};
}
/* everything about sending a ship to a find now: the harbour (how: the one chosen for this find if it can go, else a free
   ship's home port if it gets there in time, else the rule's choice), the ship that sails (sh: the one whose home port it
   is, or one whose home port cannot go), the voyage, the cost, the roll, and why not; why the find is beyond every
   harbour's reach (rw), even while the ship is busy, so the list still files it among those out of reach; with no
   harbour to sail from, the distance (d) is from the harbour that comes nearest to sailing (dh names it). pref left out
   is the port remembered for the find (dsPick); null asks for none */
function dsPlan(n,s,t,pref){
  t=t==null?flNow():t;const H=dsHarbours(n),st=flState(s,t),me=myId(),P=(n&&n.fl)||[],all=dsReachOf(s,H),fit=all.filter(o=>o.band>=s.bd).sort((a,b)=>b.hm-a.hm||a.d-b.d);
  if(pref===undefined)pref=dsPick(s.key);
  const PR=dsPrefs(n),fs=dsFreeShips(n,t),ships=fs.length?fs:Array.from({length:dsShips(n)},(x,i)=>i),inTime=o=>t+dsMins(o)*60000<s.e;
  let hb=fit.find(o=>o.c===pref)||null,how=hb?'pick':'';
  if(!hb)for(const i of ships){const o=fit.find(q=>q.c===PR.p[i]&&inTime(q));if(o){hb=o;how='home';break;}}
  if(!hb&&fit.length){hb=dsByRule(fit,PR.r,s,t)[0];how='rule';}
  const sh=hb?(ships.find(i=>PR.p[i]===hb.c)??ships.find(i=>!fit.some(q=>q.c===PR.p[i]))??ships[0]):ships[0],rg=H.length?Math.max(...H.map(h=>h.reach)):DS_REACH,lake=!hb&&H.length&&H.every(h=>!dsSeaDist(h.c,h.reach).cells.length);
  const far=!hb&&H.length&&!lake?dsFarWhy(s,H,all):null,rw=!H.length?'Build a Harbour in a coastal city, and a salvage ship can sail from it.':lake?'Your Harbours open onto lakes, not the open sea. Build one in a city on the sea coast.':far?far.why:'',nr=all.length?all.reduce((a,o)=>o.d<a.d?o:a):null,ds=hb||(far&&far.g?Object.assign({},far.g,{d:far.g.fd}):nr),d=ds?ds.d:null,dh=ds?dsHbName(ds):'';
  const mins=hb?dsMins(hb):null,ta=hb?t+mins*60000:null,cost=flCost(hb?hb.d:0),parts=hb?dsParts(n,s,hb,ta):[],mod=parts.reduce((a,q)=>a+q[1],0);
  const ahead=ta?st.list.filter(e=>e.id!==me&&e.place>=0&&e.a<=ta).length:0,fa=dsFreeAt(n,t);let why='';
  if(t>=s.e)why='It has gone.';
  else if(P.some(e=>e.k===s.key)){const e=st.list.find(q=>q.id===me);why=!e?'Your ship has been here already. Each nation may claim a find once.':e.a>t?`Your salvage ship is on its way here, arriving in ${fmtDur(e.a-t)}.`:e.place>0?`You hold the ${FL_ORD[e.place]} of its five places.`:'Your ship found it picked clean. Each nation may claim a find once.';}
  else if(st.full)why='Picked clean: all five places are taken.';
  else if(!H.length)why=rw;
  else if(fa)why=`${dsShipsBusy(dsShips(n))} busy: the next can sail in ${fmtDur(fa-t)}.`;
  else if(rw)why=rw;
  else if(ta>=s.e)why=`It vanishes in ${fmtDur(s.e-t)}, and your ship needs ${fmtDur(mins*60000)} to get there.`;
  else{const lack=lacking(cost,stockNow(n,Date.now()));if(lack.length)why=`You need ${list(lack)} more.`;}
  return {hb,how,sh,rule:PR.r,opts:fit,all,H,d,dh,rg,rw,mins,ta,fa,cost,parts,mod,why,st,ahead};
}
/* one search over the open sea from a find, so every harbour's distance to it is known at once (a harbour is one hex
   beyond its nearest sea hex, as dsSeaDist counts); a few kept */
const DS_FROM=new Map();
function dsDistFrom(c){
  const key=REG.id+'|'+(typeof RECL!=='undefined'&&RECL?RECL.sig:'')+'|'+c;let d=DS_FROM.get(key);if(d)return d;
  const lk=LAKE||lakeMap(),sea=j=>MAP.T[j]<2&&!lk[j],q=[c];d=new Int16Array(MAP.N).fill(-1);d[c]=0;
  for(let x=0;x<q.length;x++){const a=q[x];for(let k=0;k<6;k++){const j=MAP.nbr[a*6+k];if(j>=0&&d[j]<0&&sea(j)){d[j]=d[a]+1;q.push(j);}}}
  if(DS_FROM.size>=4)DS_FROM.delete(DS_FROM.keys().next().value);DS_FROM.set(key,d);return d;
}
function dsHbDist(D,c){let m=-1;for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&D[j]>=0&&(m<0||D[j]+1<m))m=D[j]+1;}return m;}
/* every harbour as a choice for a find (P from dsPlan): those that can go, with the haul, distance, voyage, cost and
   roll, tagged the best haul, the fastest and the cheapest where they differ, and as a ship's home port; then those that
   cannot, with why (a lake, too far, no sea route, too shallow, too slow) */
function dsPortRows(n,s,t,P){
  const PR=dsPrefs(n),D=dsDistFrom(s.c),rows=P.H.map(h=>{
    const o=P.all.find(q=>q.c===h.c),home=[0,1].filter(i=>PR.p[i]===h.c);let why='';
    if(!dsSeaDist(h.c,h.reach).cells.length)why='Opens onto a lake, not the open sea';
    else if(!o){const fd=dsHbDist(D,h.c);why=fd>=1?`Too far: ${fd} hexes by sea, and its ship sails ${h.reach}`:'No sea route leads there';}
    else if(o.band<s.bd)why=s.bd===2?'Too shallow: the abyss needs a gold Harbour or a Grand Port':'Too shallow: deep water needs a blue Harbour or better';
    const mins=o?dsMins(o):null;if(!why&&t+mins*60000>=s.e)why=`Too slow: the voyage takes ${fmtDur(mins*60000)}, and the find is gone in ${fmtDur(s.e-t)}`;
    return {h,c:h.c,d:o?o.d:null,mins,cost:o?flCost(o.d):null,sum:o?dsCostSum(o):0,mod:o&&!why?dsParts(n,s,o,t+mins*60000).reduce((a,q)=>a+q[1],0):null,why,home,tags:[],sel:!!(P.hb&&P.hb.c===h.c)};});
  const ok=rows.filter(r=>!r.why),tag=(f,best,label)=>{const v=ok.map(f),b=best(...v);if(v.some(x=>x!==b))for(const r of ok)if(f(r)===b)r.tags.push(label);};
  if(ok.length>1){tag(r=>r.h.hm,Math.max,'Best haul');tag(r=>r.mins,Math.min,'Fastest');tag(r=>r.sum,Math.min,'Cheapest');}
  return ok.sort((a,b)=>b.h.hm-a.h.hm||a.d-b.d).concat(rows.filter(r=>r.why));
}
/* the picker's list: each port that can go as a button, each that cannot greyed with why (six at most), and a way back to
   the game's own choice once one is chosen for this find */
function dsPortList(n,s,t,P){
  const R=dsPortRows(n,s,t,P),k2=dsShips(n)>1,ks=dsShips(n),ok=R.filter(r=>!r.why),no=R.filter(r=>r.why),no6=no.slice(0,6),key=esc(s.key);
  const chips=r=>r.home.filter(i=>i<ks).map(i=>k2?`Ship ${DS_SHIP_W[i]}’s home`:'Home port').concat(r.tags).map(x=>`<span class="ds-chip">${esc(x)}</span>`).join('');
  const one=r=>`<button type="button" class="ds-pr${r.sel?' on':''}" data-act="ds-port" data-k="${key}" data-c="${r.c}" aria-pressed="${r.sel}"><span class="ds-pr-n">${esc(dsHbName(r.h))}${chips(r)}</span><span class="ds-pr-f">×${fmtAmt(r.h.hm/100)} haul · ${r.d} ${r.d===1?'hex':'hexes'} · ${fmtDur(r.mins*60000)} · ${esc(costText(r.cost))} · d20 ${r.mod>=0?'+':'−'} ${Math.abs(r.mod)}</span></button>`;
  const off=r=>`<div class="ds-pr off" aria-disabled="true"><span class="ds-pr-n">${esc(dsHbName(r.h))}${chips(r)}</span><span class="ds-pr-f">${esc(r.why)}</span></div>`;
  const back=dsPick(s.key)!=null?`<button type="button" class="linkish small ds-pr-auto" data-act="ds-port" data-k="${key}" data-c="">Forget my choice for this find</button>`:'';
  return `<div class="ds-prs" role="group" aria-label="Sail from">${ok.map(one).join('')}${no6.map(off).join('')}${no.length>no6.length?`<p class="hint ds-pr-more">And ${no.length-no6.length} more that cannot go.</p>`:''}${back}</div>`;
}
/* the picker on a find's row: a fold showing the port and why it was chosen, opening to every port (S.dsPortOpen, one at
   a time); its list is worked out only when open */
function dsPortWhy(P){return P.how==='pick'?'your choice':P.how==='home'?'home port':P.how==='rule'&&P.opts.length>1?DS_RULES.find(x=>x[0]===P.rule)[1]:'';}
function dsPortFold(n,s,t,P){
  if(!P.H.length)return '';const open=S.dsPortOpen===s.key,w=dsPortWhy(P);
  const sum=P.hb?`From ${esc(dsHbName(P.hb))} · ×${fmtAmt(P.hb.hm/100)}${w?` <small>${esc(w)}</small>`:''}`:'No port can go';
  return `<details class="ds-pp" data-dspp data-k="${esc(s.key)}"${open?' open':''}><summary class="xp-pill ds-pps${P.hb?'':' warn'}" aria-label="Sail from: ${P.hb?esc(dsHbName(P.hb)):'no port can go'}. Compare the ports">${sum}</summary>${open?dsPortList(n,s,t,P):''}</details>`;
}
/* the home ports (one for each ship) and the rule for the finds no home port can go to, as n.shp keeps them */
function dsHomeHTML(n,H){
  const PR=dsPrefs(n),k=dsShips(n),opt=i=>`<option value=""${PR.p[i]==null||!H.some(h=>h.c===PR.p[i])?' selected':''}>None</option>`+H.map(h=>`<option value="${h.c}"${PR.p[i]===h.c?' selected':''}>${esc(dsHbName(h))} · ×${fmtAmt(h.hm/100)} · ${h.reach} hexes</option>`).join('');
  const sel=(i,l)=>`<label class="ds-hl"><span>${l}</span><select data-dshp data-i="${i}">${opt(i)}</select></label>`;
  return `<div class="ds-home">${sel(0,k>1?'Ship one’s home port':'Home port')}${k>1?sel(1,'Ship two’s home port'):''}${k>2?sel(2,'Ship three’s home port'):''}<label class="ds-hl"><span>${PR.p.some(c=>c!=null&&H.some(h=>h.c===c))?'Otherwise, sail for':'Sail for'}</span><select data-dsrule>${DS_RULES.map(([v,l])=>`<option value="${v}"${PR.r===v?' selected':''}>${cap1(l)}</option>`).join('')}</select></label></div>`;
}
/* the harbours whose reach the small map draws: the port the selected find would sail from, else the home ports, else all */
function dsMapPorts(n,t){
  const H=dsHarbours(n);if(!H.length)return {H,lab:''};
  const s=S.xpSel&&S.xpSel[0]==='g'?flByKey(S.xpSel.slice(1)):null;
  if(s&&s.ds){const P=dsPlan(n,s,t),h=P.hb&&H.find(q=>q.c===P.hb.c);if(h)return {H:[h],lab:`Reach from ${h.nm}`};}
  const PR=dsPrefs(n),hp=H.filter(h=>PR.p.includes(h.c));if(hp.length)return {H:hp,lab:`Reach from ${list(hp.map(h=>h.nm))}`};
  return {H,lab:'Ship reach'};
}
const dsFar=why=>/^Out of reach|^Too deep|^Too far|^No sea route|^Build a Harbour|^Your Harbours open onto lakes/.test(why||'');
function dsSend(key,pref){
  const n0=S.nation,s=flByKey(key);if(!n0)return;if(!s||!s.ds){toast('That find has gone.');return;}if(pref===undefined)pref=dsPick(key);
  const t=flNow(),P=dsPlan(n0,s,t,pref);if(P.why){toast(P.why);return;}
  const now=Date.now(),n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=P.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.fl=(n.fl||[]).concat({k:key,s:t,a:P.ta,r:1+hash(myId()+'|'+key+'|'+t+'|ds')%20,m:P.mod,hb:P.hb.c,hm:P.hb.hm,hl:P.hb.hl,sh:P.sh}).slice(-FL_N);
  commit(n);render();redrawMaps();
  toast(`${dsShips(n0)>1?`Your ${DS_SHIP_ORD[P.sh]||'first'} ship`:'The salvage ship'} sails from ${P.hb.nm} for ${flKindOf(s).a} ${placePhrase(s.c)}. It arrives in ${fmtDur(P.mins*60000)}.`);
}
function dsBump(n,k){if(!n.tly||typeof n.tly!=='object')n.tly={};n.tlf=n.tlf||{};if(Object.keys(n.tly).length>=TALLY_MAX&&!(k in n.tly))return;n.tly[k]=(n.tly[k]||0)+1;if(!n.tlf[k])n.tlf[k]=Date.now();}
/* on hearing a ship's report (flHear, before it saves): the tally, a curio for the Museum, and the harbour's part */
function dsHeard(n,e,rep){
  const s=flByKey(rep.key),K=FL_KINDS[rep.kind],bd=s?s.bd:K&&K.ds?K.bd:0,hl=clamp(e.hl|0,0,DS_HL_N.length-1);rep.bd=bd;
  if(rep.place>0){
    dsBump(n,'ds');dsBump(n,'ds:h'+hl);dsBump(n,'ds:b'+bd);if(hl>=5)dsBump(n,'ds:gold');if(rep.tier===4){dsBump(n,'ds:leg');if(bd===2)dsBump(n,'ds:abyss:leg');if(bd===3)dsBump(n,'ds:trench:leg');}
    /* a curio: a chance at every haul, more from a richer Harbour and half as much again from a legendary haul; the
       tiara lies only in the abyss */
    const pch=Math.min(0.9,DS_CU_P*dsMult(e.hm,3)*(rep.tier===4?1.5:1)),u=(hash(myId()+'|'+e.k+'|'+e.a+'|cu')%1000)/1000;
    /* from the trench, a curio of the Treasures of the Trench instead (DS_TR_CURIOS), and perhaps gold bars */
    if(u<pch){const own=colOwned(n),miss=(bd===3?DS_TR_CURIOS:DS_CURIOS).filter(id=>!own[id]&&!flHas(n,q=>q.cu===id)&&(id!=='td-tiara'||bd===2));if(miss.length)e.cu=miss[hash(myId()+'|'+e.k+'|pick')%miss.length];}
    if(bd===3&&rep.tier>=1&&hash(myId()+'|'+e.k+'|'+e.a+'|au')%100<(DS_TR_GOLD[rep.tier]||0)){const g=rep.tier===4?2:1;rareAdd(n,'gold',g);dsBump(n,'ds:trench:au');
      rep.notes.push(`The divers found ${g===1?'a gold bar':'two gold bars'} on the floor of the trench.`);}
    const city=dsHbCity(e.hb);
    rep.notes.push(`${city?city+'’s':'Your'} ${DS_HL_N[hl]} hauled it home: ×${fmtAmt(dsMult(e.hm,3))}${rep.place!==3?`, and ×${fmtAmt(DS_PLACE[rep.place])} for arriving ${FL_ORD[rep.place]}`:''}.`);}
  if(e.r===1)rep.notes.push('The ship scraped a reef on the way home and needs 3 hours in dock before it sails again.');
}

/* ── on the map: a chest with bubbles, for the main map's marker and the small map's ── */
function dsChest(g,x,y,R,col,dk){
  const k=R/8.6,gold=dk?'#e6bd45':'#b8891c';g.save();g.translate(x,y);g.scale(k,k);g.lineJoin='round';g.lineCap='round';g.lineWidth=1.1;g.strokeStyle=col.ink;
  g.beginPath();g.moveTo(-5,-0.4);g.quadraticCurveTo(-5,-4.4,0,-4.4);g.quadraticCurveTo(5,-4.4,5,-0.4);g.closePath();g.fillStyle=gold;g.fill();g.stroke();
  g.beginPath();g.rect(-5,-0.4,10,5);g.fill();g.stroke();
  g.beginPath();g.rect(-1,-1.2,2,2.6);g.fillStyle=col.ink;g.fill();
  g.beginPath();g.arc(5.4,-5.6,0.95,0,FL_TAU);g.moveTo(4.1,-7.3);g.arc(3.5,-7.3,0.6,0,FL_TAU);g.lineWidth=0.8;g.strokeStyle=col.accent;g.stroke();
  g.restore();
}
function dsIconSVG(cls){return `<svg class="${cls||'fl-svg'} ds-svg" width="18" height="18" viewBox="-8 -8 16 16" aria-hidden="true"><path d="M-5-.4C-5-3 -2.8-4.4 0-4.4S5-3 5-.4zM-5-.4h10v5h-10z" class="ds-cb"/><path d="M-1-1.2h2v2.6h-2z" class="ds-lk"/><circle cx="5.4" cy="-5.6" r=".95" class="ds-bb"/><circle cx="3.5" cy="-7.3" r=".6" class="ds-bb"/></svg>`;}
/* the side panel: the find, its depth, its places, the haul from your best harbour (or the one you choose), the voyage */
function dsCard(s){
  const n=S.nation,t=flNow(),K=flKindOf(s),st=flState(s,t),P=dsPlan(n,s,t),me=myId(),left=s.e-t,hm=P.hb?P.hb.hm/100:1;
  const who=st.got.map(e=>(e.id===me?'you':nameOf(e.id))+(e.first?' (first)':''));
  const fx=K.fx.filter(([q])=>q!=='rp'||typeof btRP==='function').map(([q,v,mode,h])=>`${esc(flFxText(q,v*hm))}, ${flFxRule(mode,h)}`).join('<br>');
  const row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const w=dsPortWhy(P),from=P.H.length?`${P.hb?`<b>${esc(dsHbName(P.hb))}</b> · ×${fmtAmt(hm)}${w?` <span class="hint">(${esc(w)})</span>`:''}`:'<span class="hint">No port can go</span>'}`:'';
  return `<section class="fl-card ds-card" aria-labelledby="fl-card-h"><p class="nws-eb fl-eb">${dsIconSVG()}<span>Deep-sea find · ${esc(DS_BAND_S[s.bd])}${s.sea>=0?' · '+FL_SEAS[s.sea]:''}</span>${st.mine?'<span class="chip you">Claimed</span>':st.going?'<span class="chip you">On the way</span>':''}</p>
    <h2 class="mp-h" id="fl-card-h" tabindex="-1">${esc(K.n)}</h2><p class="muted">${esc(cap1(K.d))}, ${esc(placePhrase(s.c))}.${s.wx?` Sent down by ${esc(s.wx)}.`:''}</p>
    <div class="fl-time"><span class="bar fl-tbar${left<FL_H?' warn':''}"><i style="width:${(clamp(left/s.L,0,1)*100).toFixed(1)}%"></i></span><span class="hint">Gone in <b>${fmtDur(left)}</b>, at ${fmtTime(s.e)}. It turned up ${fmtDur(t-s.b)} ago.</span></div>
    <dl class="mp-dl">${row('Places',`${st.taken} of 5 taken${who.length?': '+esc(list(who)):''}${st.way.length?`<br><span class="hint">${st.way.length} ${st.way.length===1?'ship':'ships'} on the way</span>`:''}`)}
    ${row('Depth',`${esc(DS_BAND_S[s.bd])}: ${esc(DS_BAND_NEED[s.bd])}`)}
    ${row('Bonus',fx+(P.hb?`<br><span class="hint">With ×${fmtAmt(hm)} from the harbour, for a fair share in third place. First place takes ×1.5 of that, fifth ×0.5.</span>`:''))}
    ${P.H.length?row('Sails from',from):''}${P.hb?row('Distance',`${P.d} ${P.d===1?'hex':'hexes'} by sea`)+row('Voyage',fmtDur(P.mins*60000))+row('Cost',esc(costText(P.cost)))+row('Your roll',`d20 ${P.mod>=0?'+':'−'} ${Math.abs(P.mod)}`):P.d!=null?row('Distance',`${P.d} ${P.d===1?'hex':'hexes'} by sea${P.dh?` from ${esc(P.dh)}`:''}`):''}</dl>
    ${P.H.length>1?`<div class="ds-card-ports"><p class="hint">Compare the ports: choose one for this find.</p>${dsPortList(n,s,t,P)}</div>`:''}
    ${P.why?`<p class="hint" style="margin-top:10px">${esc(P.why)}</p>`:P.ahead?`<p class="hint" style="margin-top:10px">As things stand, ${P.ahead} ${P.ahead===1?'ship gets':'ships get'} there before yours${P.ahead>=FL_PLACES?': you would find it picked clean':''}.</p>`:''}
    <div class="row" style="margin-top:12px">${P.why?'':`<button class="btn" data-act="ds-send" data-k="${esc(s.key)}">Send the salvage ship</button>`}<button class="btn ghost" data-act="go" data-v="explore">Expeditions</button><button class="btn ghost" data-act="fl-close">Close</button></div></section>`;
}

/* ── the Expeditions page: the salvage ship's card, each deep find in the list, the small map's layer ── */
function dsShipCard(n,t){
  const H=dsHarbours(n),k=dsShips(n),best=H[0]||null,rg=H.length?Math.max(...H.map(h=>h.reach)):0,due=dsDue(n,t);
  const hd=`<div class="xp-hd"><p class="eyebrow">${k>1?'Salvage ships':'Salvage ship'}</p>${H.length?xpPill(`${rg}-hex reach by sea`):''}</div>`;
  if(S.flShow&&S.flShow.ship)return {html:`<section class="xp-card xp-ship xp-wide" aria-labelledby="xp-ds-h">${hd}${flRepHTML(S.flShow,S.flRolling,due.length)}</section>`,line:''};
  const L=dsAlive(t),near=H.length?L.filter(s=>dsFit(s,H).length).length:0,sea=dsAtSea(n,t),fa=dsFreeAt(n,t);
  let eb,h,lede,acts='',bar='',idle=true,die=`<div class="xp-die xp-die-s">${flDie(null,'')}</div>`;
  const lake=H.length&&H.every(h=>!dsSeaDist(h.c,h.reach).cells.length);
  if(!H.length||lake){eb='No harbour';h=lake?'Your harbours are on lakes':'A ship needs a harbour';lede=lake?'A salvage ship needs the open sea, and every Harbour you have opens onto a lake. Build one in a city on the sea coast, and its ship can sail to the treasures out at sea.':'Build a Harbour in a coastal city, and a salvage ship can sail from it to the treasures out at sea. Every upgrade of the Harbour makes its hauls richer and its voyages longer.';acts=`<div class="xp-acts"><button class="btn ghost" type="button" data-act="go" data-v="cities">Your cities</button></div>`;}
  else if(due.length){const s=flByKey(due[0].k);eb='In port';h=`Back from ${esc(s?flKindOf(s).a:'its voyage')}`;lede='The captain is on the quay with the news.';acts=`<div class="xp-acts"><button class="btn" type="button" data-act="ds-report">Hear the report</button></div>`;idle=false;die=flSealed();}
  else if(sea.length){const o=sea[0],s=flByKey(o.k),city=dsHbCity(o.hb);eb='At sea';h=`Bound for ${esc(s?flKindOf(s).a:'a deep-sea find')}`;die=flSealed();
    lede=`Arrives in <b data-live="exp" data-t="${o.a}">${fmtDur(o.a-t)}</b>${city?`, out of ${esc(city)}`:''}. The die is already cast; you learn the result when the ship is back.${sea.length>1?(sea.length>2?' Your other two ships are at sea too.':k>2?' Another of your ships is at sea too.':' Your second ship is at sea too.'):k>1&&!fa?(k>2?' Your other ships are ready in port.':' Your second ship is ready in port.'):''}`;
    bar=`<span class="bar exp-bar"><i data-live="expbar" data-s="${o.s}" data-d="${o.a}" style="width:${clamp((t-o.s)/(o.a-o.s)*100,0,100).toFixed(1)}%"></i></span>`;}
  else if(fa){eb='In dock';h='Taking on stores';lede=`The ship can sail again in <b data-live="exp" data-t="${fa}">${fmtDur(fa-t)}</b>.${dsInDock(n,t).some(e=>e.r===1)?' It scraped a reef last time, and the shipwrights are still at it.':''}`;}
  else{eb='Ready';h=k>2?'Three ships are provisioned':k>1?'Two ships are provisioned':'A ship is provisioned';const c=L.length,fw=c===1?'find is':'finds are';
    lede=!c?'Nothing is about at sea just now. Something new turns up every few hours.':near?`${c} deep-sea ${fw} about, ${near} within your ships’ reach. They are in the list below.`:`${c} deep-sea ${fw} about, none within your ships’ reach. Every Harbour upgrade adds ${DS_BLOCK_R} hexes, and blue and gold Harbours reach deeper water.`;}
  const line=H.length?`<b>Salvage ship:</b> ${esc(eb.toLowerCase())}${near?`, ${near} ${near===1?'find':'finds'} in reach`:''}. <button type="button" class="linkish small" data-act="xp-f" data-v="ds">Deep sea</button>`:'';
  const PR=dsPrefs(n),hp=H.find(q=>q.c===PR.p[0]),pills=hp?xpPill(`Home port: ${esc(dsHbName(hp))}, haul ×${fmtAmt(hp.hm/100)}`)+xpPill('The first five ships share each find'):best?xpPill(`Best: ${esc(dsHbName(best))}, haul ×${fmtAmt(best.hm/100)}`)+xpPill('The first five ships share each find'):xpPill('Harbour upgrades make the hauls richer');
  const home=H.length&&!lake?dsHomeHTML(n,H):'';
  return {html:`<section class="xp-card xp-ship${idle?' xp-idle':''}" aria-labelledby="xp-ds-h">${hd}<div class="xp-st">${die}<div class="xp-st-t"><p class="eyebrow xp-eb-a">${eb}</p><h2 class="xp-h" id="xp-ds-h">${h}</h2></div></div><p class="xp-lede">${lede}</p>${bar}${acts}${home}
    <div class="xp-pills xp-foot">${pills}</div></section>`,line};
}
/* one deep find in the list: its time left as a ring, its places, the odds, its bonus from your best harbour, the cost */
function dsItemHTML(s,P,n,t){
  const st=flState(s,t),K=flKindOf(s),left=s.e-t,busy=/busy: the next can sail/.test(P.why||''),why=busy&&dsFar(P.rw)?P.rw:P.why||'',far=dsFar(why),lack=/^You need/.test(why),id='g'+s.key,me=myId(),hm=P.hb?P.hb.hm/100:1;
  const tmr=`<span class="xp-tmr${left<FL_H?' warn':''}" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="xp-tm-t" cx="24" cy="24" r="20"/><circle class="xp-tm-a" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${(clamp(left/s.L,0.03,1)*100).toFixed(1)} 100" transform="rotate(-90 24 24)"/></svg>${dsIconSVG('fl-svg xp-tm-i')}</span>`;
  const wait=busy&&!far&&P.fa?xpPill(`${dsShips(n)>2?'All three ships busy':dsShips(n)>1?'Both ships busy':'Ship busy'}: sails in <b data-live="exp" data-t="${P.fa}">${fmtDur(P.fa-t)}</b>`):'';
  const go=!why?`<button class="linkish small" type="button" data-act="ds-map" data-k="${esc(s.key)}">Map</button><button class="btn" type="button" data-act="ds-send" data-k="${esc(s.key)}">Send the ship</button>`
    :`${busy&&!far?wait:xpPill(esc(why),far||lack||/^Picked|vanishes|gone/.test(why)?'warn':'')}${lack?`<button class="linkish small" type="button" data-act="gb-market">Buy at the market</button>`:''}<button class="linkish small" type="button" data-act="ds-map" data-k="${esc(s.key)}">Map</button>`;
  const pips=`<span class="xp-pips" aria-hidden="true">${[0,1,2,3,4].map(i=>{const e=st.got[i];return `<i class="${e?(e.id===me?'me':'on'):''}"></i>`;}).join('')}</span><span class="xp-pl2">${st.taken} of ${FL_PLACES} places taken${st.way.length?`, ${st.way.length} on the way`:''}</span>`;
  const odds=!far&&!st.full&&!st.mine&&!st.going&&P.hb&&left>0?flOddsHTML(P.mod,P.ahead===0):'';
  const fx=(K.fx||[]).filter(([q])=>q!=='rp'||typeof btRP==='function').map(([q,v,mode,h])=>`<span class="xp-pill rew" title="${esc(flFxRule(mode,h))}, a fair share in third place">${esc(flFxText(q,v*hm))}</span>`).join('');
  const cost=P.hb&&P.cost?RES.filter(r=>P.cost[r]).map(r=>`<span>${resIco(r,'s')}${P.cost[r]} ${esc(resName(r))}</span>`).join(''):'';
  const ahead=!why&&P.ahead?xpPill(`${P.ahead} ${P.ahead===1?'ship gets':'ships get'} there before yours`,P.ahead>=FL_PLACES?'warn':''):'';
  const from=dsPortFold(n,s,t,P);
  return `<li class="xp-item xp-fl xp-ds${far?' xp-far':''}${st.mine?' mine':''}${S.xpSel===id?' is-sel':''}" id="${xpItemId(id)}" tabindex="-1">${tmr}<div class="xp-ib">
    <div class="xp-it"><div class="xp-tt"><h3>${esc(K.n)} ${xpPill(esc(DS_BAND_S[s.bd]),'sm'+(s.bd>=2?' seal':''))}${s.sea>=0?' '+xpPill(esc(cap1(FL_SEAS[s.sea])),'sm'):''}${st.mine?' '+xpPill('Claimed','rew sm'):st.going?' '+xpPill('On the way','rew sm'):''}</h3><p class="xp-meta">${esc(cap1(placePhrase(s.c)))}${P.d!=null?` · ${P.d} ${P.d===1?'hex':'hexes'} by sea`:''} · <span class="xp-nw${left<FL_H?' xp-soon':''}">gone in <b data-live="exp" data-t="${s.e}">${fmtDur(left)}</b></span></p></div><div class="xp-go">${go}</div></div>
    ${odds}<div class="xp-rw"><span class="xp-places">${pips}</span>${fx}${from}${ahead}<span class="xp-cost">${cost}</span></div></div></li>`;
}
function dsDestList(n,t){const L=dsAlive(t),near=[],far=[];for(const s of L){const P=dsPlan(n,s,t);(dsFar(P.why)||dsFar(P.rw)?far:near).push(dsItemHTML(s,P,n,t));}return {near,far,count:L.length};}
function dsListHTML(n,t,ds){
  const H=dsHarbours(n),lake=H.length&&H.every(h=>!dsSeaDist(h.c,h.reach).cells.length);
  let out=(H.length?lake?'':`<li class="xp-note ds-home-li">${dsHomeHTML(n,H)}</li>`:'<li class="xp-note">Deep-sea finds are reached by a salvage ship from a Harbour. Build one in a coastal city to send it.</li>')+dsSoonHTML(n,t)+ds.near.join('');
  if(!ds.count)out+='<li class="xp-note">Nothing is about at sea just now. Something new turns up every few hours.</li>';
  else if(!S.xpNear&&ds.far.length)out+=S.dsFar?ds.far.join('')+`<li class="xp-li-more"><button type="button" class="btn ghost" data-act="ds-far">Hide the deep-sea finds out of reach</button></li>`:`<li class="xp-li-more"><button type="button" class="btn ghost" data-act="ds-far">Show ${ds.far.length} more deep-sea ${ds.far.length===1?'find':'finds'} out of reach</button></li>`;
  else if(!ds.near.length)out+='<li class="xp-note">No deep-sea find is within your ships’ reach just now.</li>';
  return out;
}
/* a Salvage Port's lookouts: the deep finds that turn up within its ships' reach in the next half hour (the next hour
   with an Abyssal Yard) */
function dsSoon(n,t){const H=dsHarbours(n),w=H.some(h=>h.ab)?DS_TR_SOON:H.some(h=>h.sv)?DS_SOON:0;if(!w)return [];const U=dsReachSet(n);return dsSpawns(t+1,t+w).filter(s=>s.b>t&&U[s.c]);}
function dsSoonHTML(n,t){
  return dsSoon(n,t).slice(0,3).map(s=>{const K=flKindOf(s);
    return `<li class="xp-item xp-fl xp-ds xp-alm"><span class="xp-glyph" aria-hidden="true">${dsIconSVG('fl-svg')}</span><div class="xp-ib"><div class="xp-it"><div class="xp-tt"><h3>${esc(K.n)} ${xpPill('Lookouts','sm')}</h3><p class="xp-meta">${esc(cap1(placePhrase(s.c)))} · ${esc(DS_BAND_S[s.bd].toLowerCase())} · appears in <b data-live="exp" data-t="${s.b}">${fmtDur(s.b-t)}</b></p></div></div></div></li>`;}).join('');
}
/* the small map: a dotted line round the sea your ships reach, and each deep find as a chest (faint out of reach) */
function dsXpMap(M,items,sel,t){
  const n=S.nation;if(!n||!M.scr)return;const g=M.g,col=M.col,dk=rlfDark(col),U=dsHarbours(n).length?dsReachSet(n):null,MP=U?dsMapPorts(n,t):null,O=MP&&MP.H.length?dsReachSetOf(MP.H):null;
  if(O){const cells=[];for(let c=0;c<MAP.N;c++){if(!O[c])continue;const x=MAP.cx[c],y=MAP.cy[c];if(x<M.x0||x>M.x1||y<M.y0||y>M.y1)continue;cells.push(c);}
    if(cells.length){g.save();g.setTransform(M.dpr*M.s,0,0,M.dpr*M.s,M.dpr*M.ox,M.dpr*M.oy);g.beginPath();edgeList(g,cells,(i,j)=>j>=0&&!O[j]&&MAP.T[j]<2);
      g.setLineDash([2/M.s,3/M.s]);g.lineCap='round';g.strokeStyle=col.accent;g.globalAlpha=0.8;g.lineWidth=1.6/M.s;g.stroke();g.setLineDash([]);g.restore();}}
  for(const s of dsAlive(t)){const [x,y]=M.scr(s.c);if(M.off(x,y))continue;const left=clamp((s.e-t)/s.L,0,1),far=!(U&&U[s.c]);g.globalAlpha=far?0.5:1;
    g.beginPath();g.arc(x,y,9.5,0,FL_TAU);g.fillStyle=col.sheet;g.fill();g.lineWidth=2.6;g.strokeStyle=col.coast||col.ink;g.stroke();
    g.beginPath();g.arc(x,y,9.5,-Math.PI/2,-Math.PI/2+FL_TAU*Math.max(0.03,left));g.strokeStyle=s.e-t<FL_H?col.down:col.accent;g.stroke();
    dsChest(g,x,y,7.5,col,dk);g.globalAlpha=1;
    if(sel==='g'+s.key){g.beginPath();g.arc(x,y,16,0,FL_TAU);g.lineWidth=2.6;g.strokeStyle=col.accent;g.stroke();}
    items.push({x,y,id:'g'+s.key});}
}
function dsXpLegend(n){const MP=dsHarbours(n).length?dsMapPorts(n,flNow()):null;return `<span>${dsIconSVG('xp-lg-ds')}Deep-sea find</span>${MP?`<span><svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7h20" class="xp-lg-sh"/></svg>${esc(MP.lab)}</span>`:''}`;}
/* what the Expeditions page redraws for: the finds at sea, the ships at sea, in port and in dock */
function dsSig(n,t){try{return dsAlive(t).map(s=>s.key).join(',')+'|'+dsAtSea(n,t).length+dsDue(n,t).length+(dsFreeAt(n,t)?1:0);}catch(e){return '';}}

/* ── the bell: a deep find within your ships' reach (one in each eight hours, as the land's) ── */
let dsNM={k:'',v:[]};
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||cellOf(n.loc)<0)return [];const t=flNow(),k=Math.floor(t/600000)+'|'+myId()+'|'+REG.id;if(dsNM.k===k)return dsNM.v;
  const v=[],H=dsHarbours(n);
  if(H.length&&flRvReady()){const blk=new Set();
    for(const s of dsSpawns(t-DAY,t)){const b=Math.floor(s.b/(8*FL_H));if(blk.has(b)||s.b<(n.founded||0))continue;const o=dsFit(s,H)[0];if(!o)continue;blk.add(b);const K=flKindOf(s);
      v.push({t:s.b,k:'fleet',kl:'Harbour Master',txt:`${cap1(K.a)} has turned up ${placePhrase(s.c)}, ${o.d} ${o.d===1?'hex':'hexes'} by sea from ${o.nm}, for about ${Math.max(6,Math.round(s.L/FL_H))} hours.`,go:'explore'});}}
  dsNM={k,v};return v;
});
/* ── the Daily Dispatch: the most newsworthy finds at sea ── */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const from=+ctx.from||0,to=Math.min(+ctx.to||0,flNow());if(!(to>from)||to-from>3*DAY)return [];
  const out=[];let L=[];try{L=dsSpawns(from,to);}catch(e){return [];}
  for(const s of L){const K=flKindOf(s),w=K.nw+(s.wx?1:0);if(w<7)continue;const hrs=Math.max(6,Math.round(s.L/FL_H));
    out.push({t:s.b,sec:'world',h:cap1(K.h.replace('{P}',dsOff(s.c))),b:`${cap1(K.d)}, ${placePhrase(s.c)}.${s.wx?` ${s.wx} sent it down.`:''} It should be there for about ${hrs} hours, and the first five salvage ships to arrive may claim it.`,who:[],w:Math.min(8,w-1),k:'ds:'+s.key});}
  return out.sort((a,b)=>b.w-a.w||a.t-b.t).slice(0,2);
});
/* ── How to play ── */
HELP_EXT.push({k:'deepsea',t:'Deep-sea finds',body:n=>`<p>Out at sea there are fleeting finds of their own: <b>deep-sea finds</b>. Pearl beds and floating ambergris on the shelf near the coast; treasure galleons, sunken league galleys and freighters sent down by storms in deep water; and in the abyss, bullion steamers’ strongrooms, sea-floor meteorites, whale falls and lost bathyspheres. Four turn up only in their season: whales passing in spring, a coral reef spawning in summer, a wreck the autumn swell uncovers, and a ghost ship frozen into a winter iceberg. Each lasts <b>6 to 48 hours</b>, and the wider the region’s sea, the more there are.</p>
<p><b>Salvage ships.</b> A party on foot cannot reach them: a <b>salvage ship</b> sails from one of your <b>Harbours</b>, by sea. It reaches ${DS_REACH} hexes, <b>${DS_BLOCK_R} more for each upgrade block</b> of that Harbour, and ${DS_NAVY_R} more with a navy. The shelf is open to any Harbour; deep water needs a <b>blue</b> Harbour or better, and the abyss a <b>gold</b> one. Depth and distance both count: a gold Harbour’s ship must still reach the find, and when only a shallower Harbour does, the find says which deep one falls short and by how much. <b>Choosing the port.</b> Each find on the Expeditions page says which Harbour its ship would sail from; open it to compare every port side by side (the haul, the distance, the voyage, the cost and the roll, with the best haul, the fastest and the cheapest marked), and to see why the others cannot go: too far, too shallow, too slow, or on a lake. A port you choose for a find is kept on this device until the find is gone. On the salvage ship’s card you can set a <b>home port</b>, used for every find it can reach in time, and say how to choose the rest: for the best haul, the fastest voyage or the cheapest. With a Salvage Port’s two ships, each has a home port of its own. The small map draws the reach of the port in use: the one the selected find would sail from, or your home ports. A voyage costs ${esc(costText(flCost(0)))} plus a little more with distance and takes 15 to 90 minutes. One ship sails at a time, and it rests 45 minutes in dock after it arrives, or 3 hours if it rolled a 1 and scraped a reef.</p>
<p><b>Harbour upgrades raise the haul.</b> The bonus a ship brings home is multiplied by its Harbour: ×1 with no upgrades, ×1.1 grey, ×1.25 green, ×1.45 blue, ×1.7 purple and <b>×2 gold</b>. A gold Harbour can be retooled to a <b>Grand Port</b> (×2, and as far and deep as gold) in one of three lines: a Fishing Fleet, a Merchant Port, or a <b>Salvage Port</b>, whose ships haul ×2.5, rising to ×3 at gold II, sail 3 hexes further for each block, see deep finds half an hour before they appear, and come two at a time. A blue Harbour adds 1 to the roll and a gold one or a Grand Port 2.</p>
<p><b>Tier III and the trench.</b> A Grand Port at gold II can be retooled again, for gold bars, to tier III: an <b>Admiralty</b>, which hauls as a Grand Port and counts as a navy for every Harbour, or an <b>Abyssal Yard</b>, whose three ships haul ×3, rising to ×3.5 at gold III, sail as far as a gold Salvage Port’s and ${DS_BLOCK_R} hexes more for each block, and see deep finds an hour before they appear. Only its ships reach <b>the trench</b>, ${DS_TR[0]} to ${DS_TR[1]} hexes from land and deeper than the abyss, where treasure fleets, black smokers and the bones of leviathans lie. A trench haul may bring home a curio of the <b>Treasures of the Trench</b>, and gold bars: two from a legendary haul.</p>
<p><b>The first five ships.</b> As on land, the first five to arrive claim a find, and the roll sets the tier. At sea the share also depends on the place: the first ship takes ×1.5, then ×1.25, ×1, ×0.75 and ×0.5 for the fifth. The roll counts science and education, the navy (+2), a Naval Dockyard (+1), the Harbour, a genius in the cabinet, and the weather over the find on arrival: calm seas add 1, fog or a storm take it away. The deep sea’s bonuses have <b>caps of their own</b>, alongside the land’s.</p>
<p><b>Fishing grounds and whales.</b> Close in, the map shows a small fish on the <b>fishing grounds</b>, on water right beside the land, and a small whale where <b>whales</b> swim, two or three hexes off the coast. Every city with a Harbour within ${FS_FISH_R} hexes of a fishing ground takes <b>${FS_FISH_FOOD} more food a day</b> from it, for each one in reach, whoever holds the water; whales within ${FS_WHALE_R} hexes bring <b>Tourism +${FS_WHALE_TOUR}</b>, once, for each city whose Harbour can send out whale-watching boats. They never move. A Harbour’s purple upgrade also ships <b>${FS_HB_GOODS[0]} more goods a day</b>, and gold (or a Grand Port) ${FS_HB_GOODS[1]}.</p>
<p><b>Treasures of the Deep.</b> Each haul may bring home a curio for the Museum, more often from a richer Harbour and after a legendary haul. Half the set brings 2 land credits, the whole set 7 more and the title “the Salvor”.</p>`});

/* ── the Museum: Treasures of the Deep, one curio at a time (dsHeard stamps it on the voyage, cu) ── */
UNLOCKS['t-salvor']={k:'title',n:'the Salvor',src:'set'};
const DS_CURIOS=['td-doubloon','td-ambergris','td-pearl','td-bell','td-goblet','td-key','td-porthole','td-tiara'];
const tdHas=id=>colF(n=>flHas(n,e=>e.cu===id));
{const s={id:'deepsea',n:'Treasures of the Deep',d:'Curios hauled up from the sea bed by salvage ships, one voyage at a time. The richer the harbour, the likelier a ship brings one home.',u:['t-salvor'],fx:{tour:1,wealth:1},ds:1,items:[
  ['td-doubloon','The Galleon’s Doubloon','coin','#C9A227','c','A gold coin from a sunken galleon, stamped with a king nobody remembers and bitten by a pirate everybody does.','A chance at any deep-sea haul.',tdHas('td-doubloon')],
  ['td-ambergris','A Lump of Ambergris','rock','#9A8F78','c','Grey, waxy and worth a fortune. The curators keep it under glass, mainly for the smell.','A chance at any deep-sea haul.',tdHas('td-ambergris')],
  ['td-pearl','A Pearl the Size of a Grape','orb','#E8E2D6','u','Found by a diver who thought it was a marble and nearly used it in a game.','A chance at any deep-sea haul.',tdHas('td-pearl')],
  ['td-bell','The Ship’s Bell','bell','#A0783C','u','It came up still ringing, or so the crew swear, and has been polished every morning since.','A chance at any deep-sea haul.',tdHas('td-bell')],
  ['td-goblet','The League Goblet','goblet','#B8B8C0','u','A silver goblet from a galley of the old harbour league, engraved with a toast to fair winds and low taxes.','A chance at any deep-sea haul.',tdHas('td-goblet')],
  ['td-key','The Strongroom Key','key','#7A6A4F','r','The purser’s key to a bullion steamer’s strongroom. The divers did not have it at the time, which explains the cutting torch.','A chance at any deep-sea haul.',tdHas('td-key')],
  ['td-porthole','The Bathysphere’s Porthole','periscope','#3E6F8C','r','A porthole of glass ten centimetres thick, still faintly smudged by the nose of a curious fish.','A chance at any deep-sea haul.',tdHas('td-porthole')],
  ['td-tiara','The Drowned Queen’s Tiara','tiara','#7FB8C9','l','Pearls and sea-green stones on a band of gold, lost with a queen’s ship in the abyss and brought up by yours.','A chance at a haul from the abyss.',tdHas('td-tiara')]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}
/* half the set brings 2 land credits and the whole of it 7 more, counted from the curios held, as a field dig's */
function dsCredits(n){if(!n||n.npc)return 0;const s=COL_SET_BY_ID.deepsea;if(!s)return 0;const own=colOwned(n),h=s.items.filter(a=>own[a.id]).length,L=s.items.length;return (h*2>=L?2:0)+(h>=L?7:0);}
landEarned=(f=>function(n){return f.apply(this,arguments)+dsCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+dsCredits(n);})(earnedAt);
colRewardWords=(f=>function(s){if(!s||!s.ds)return f(s);return '2 land credits at half way and 7 more when complete, and '+f(s);})(colRewardWords);

/* ── achievements ── */
achDef('exp','ds-first','b','Salvage Rights','Bring home a haul from a deep-sea find.',1,x=>aT(x,'ds'));
achDef('exp','ds-ten','s','Ten Fathoms','Bring home 10 hauls from deep-sea finds.',10,x=>aT(x,'ds'));
achDef('exp','ds-gold','s','Golden Hull','Bring home a haul in a ship from a gold Harbour or a Grand Port.',1,x=>aT(x,'ds:gold'));
achDef('exp','ds-abyss','g','Out of the Abyss','Bring home a legendary haul from a find in the abyss.',1,x=>aT(x,'ds:abyss:leg'));

/* ── clicks ── */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act^="ds-"]');if(!el)return;const a=el.dataset.act,k=el.dataset.k;
  if(a==='ds-send'){dsSend(k);return;}
  if(a==='ds-port'){const c=el.dataset.c;dsSetPick(k,c===''||c==null?null:+c);S.dsPortOpen=null;if(S.view==='map')updateMapPanel();else{render();redrawMaps();}return;}
  if(a==='ds-report'){S.flShow=null;flHear(true);return;}
  if(a==='ds-far'){S.dsFar=!S.dsFar;render();return;}
  if(a==='ds-map'){const s=flByKey(k);if(!s)return;centerMain(s.c,NEAR_Z);S.flSel=k;S.mapSel=null;S.mapCell=null;S.mapTarget=null;S.mapSite=null;S.nwsOpen=null;S.trSel=null;go('map');return;}
});
/* the home ports and the rule are the nation's (n.shp), so they follow the player to another device */
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||(el.dataset.dshp==null&&el.dataset.dsrule==null)||!S.nation)return;
  const n=clone(S.nation),PR=dsPrefs(n);if(el.dataset.dshp!=null)PR.p[el.dataset.i==='2'?2:el.dataset.i==='1'?1:0]=el.value===''?null:+el.value;else PR.r=el.value;
  n.shp={p:PR.p,r:PR.r};commit(n);render();redrawMaps();});
/* a find's port picker opens one at a time; its list is drawn on opening (toggle does not bubble: caught on the way down) */
document.addEventListener('toggle',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.dspp==null)return;const k=el.dataset.k;
  if(el.open){if(S.dsPortOpen!==k){S.dsPortOpen=k;render();}}else if(S.dsPortOpen===k){S.dsPortOpen=null;render();}},true);
/* the browser tests' window (EDICTUM_PROBE, DS) */
function dsProbe(){return {grid:dsGrid,lanes:dsLanes,alive:dsAlive,spawns:dsSpawns,harbours:dsHarbours,hbInfo:dsHbInfo,plan:dsPlan,send:dsSend,seaDist:dsSeaDist,reachSet:dsReachSet,farDist:dsFarDist,farWhy:dsFarWhy,prefs:dsPrefs,freeShips:dsFreeShips,byRule:dsByRule,mins:dsMins,pick:dsPick,setPick:dsSetPick,portRows:dsPortRows,distFrom:dsDistFrom,hbDist:dsHbDist,mapPorts:dsMapPorts,
  voyages:dsVoyages,ships:dsShips,freeAt:dsFreeAt,due:dsDue,mult:dsMult,credits:dsCredits,soon:dsSoon,hear:()=>flHear(true),KINDS:DS_KEYS,PLACE:DS_PLACE,CURIOS:DS_CURIOS,REACH:DS_REACH,BLOCK_R:DS_BLOCK_R,
  flBonusList,flTotals,flHeld,flByKey,flState,flClaims,flNow,flDebug,placePhrase,me:myId,help:()=>helpProbe().HELP_EXT.find(h=>h.k==='deepsea'),BTIER:()=>BTIER.harbour};}

/* ───────── the outfitters' buildings, workshop, curios and card (the data and effects: "the outfitters" by the sites) ───────── */
/* four new buildings: each opens better blocks at the outfitters, and does a little besides */
Object.assign(BUILDINGS,{
  outfit:{n:'Outfitters’ Guild',c:'soc',icon:'flag',d:'Makes the kit for your expeditions: opens the purple and gold blocks of Trekking gear and the purple block of Light rations at the outfitters. Goods +1 a day.',q:'Boots, ropes, tinned peaches and a compass that is definitely a compass this time.',cost:{timber:15,goods:15,iron:5},h:3,res:{goods:[0,1]}},
  caravan:{n:'Caravanserai',c:'prod',icon:'market',d:'An inn for travellers and their animals: opens better blocks of Pack mules, Supply depots and Swift parties at the outfitters. Goods +1.5 a day.',q:'Forty camels, two hundred travellers and one bathroom, which has a waiting list.',cost:{timber:20,food:10,goods:10},h:4,res:{goods:[0,1.5]}},
  maproom:{n:'Map Room',c:'soc',one:1,icon:'tower',d:'Keeps the nation’s old maps: opens Old maps at the outfitters, which show lost places other nations cannot see. Culture +2 when completed, then goods +1 a day. One per nation.',q:'Ten thousand maps, nine thousand of them wrong in interesting ways.',cost:{timber:15,goods:25},h:5,res:{goods:[0,1]},once:{culture:2}},
  xclub:{n:'Explorers’ Club',c:'soc',one:1,icon:'column',needB:['outfit','maproom'],d:'Where your explorers drink, boast and plan: opens A second team at the outfitters, so two expeditions can be out at once. Tourism +2 and Culture +2 when completed. Needs an Outfitters’ Guild and a Map Room. One per nation.',q:'Leather chairs, a stuffed bear and a member who insists he discovered the Moon.',cost:{timber:40,goods:50,iron:20},h:12,once:{tour:2,culture:2}}
});
{const add=(p,...k)=>{const m=MILESTONES.find(m=>m.p===p);if(m)m.b=(m.b||[]).concat(k);};add(6,'maproom');add(7,'outfit');add(8.5,'caravan');add(20,'xclub');}
/* a building a nation has finished, in any city */
function nationBuilt(n,key,now){now=now||Date.now();return cityList(n).some(c=>(c.b||[]).some(b=>b.k===key&&b.d<=now));}
/* which blocks at the outfitters a building opens: {key: [[track, block index], …]} */
let XU_BY_B=null;
function xuByB(){if(XU_BY_B)return XU_BY_B;const o={};for(const k of XU_KEYS)XU[k].req.forEach((q,i)=>{if(q)for(const b of q.k)(o[b]=o[b]||[]).push([k,i,q]);});return XU_BY_B=o;}
/* on the Cities page: what a building does for explorers */
function xpBldNote(key){
  const L=xuByB()[key],out=[];
  if(L&&L.length)out.push(`For explorers: opens ${list(L.map(([k,i,q])=>`${XU[k].n} ${XU_COL[i]}${q.ug?` (upgraded to ${XU_COL[q.ug-1]})`:q.wl?` (at Tier ${q.wl})`:''}`))} at the outfitters.`);
  const I=ibBldNote(key);if(I)out.push(I);
  return out.join(' ');
}
/* the workshop: one upgrade at a time; finished ones are written into n.xu (tier II: n.xl, n.x2) on the next save */
COMMIT_HOOKS.push((n,old,now)=>{xuSettle(n,now||Date.now());return [];});
NORM_HOOKS.push((n,d)=>{
  if(d&&d.xu&&typeof d.xu==='object'&&!Array.isArray(d.xu)){const o={};for(const k of XU_KEYS){const v=d.xu[k];if(Number.isInteger(v)&&v>0)o[k]=Math.min(v,xuMax(k));}if(Object.keys(o).length)n.xu=o;}
  const w=d&&d.xuw;if(w&&XU[w.k]&&Number.isFinite(w.s)&&Number.isFinite(w.d)&&w.d>w.s&&w.d-w.s<=2*DAY){
    /* tier II (x 2): a block u 1-5 of the track's line, or the refit itself (u 0, ln the line chosen) */
    if(w.x===2){if(XU2[w.k]&&Number.isInteger(w.u)&&w.u>=0&&w.u<=5&&(w.u>0||Object.hasOwn(XU2[w.k].lines,w.ln))){const o={k:w.k,u:w.u,s:w.s,d:w.d,x:2};if(!w.u)o.ln=w.ln;const p=paidClean(w.p,xuJobCost(o));if(p)o.p=p;n.xuw=o;}}
    /* tier III (x 3): as tier II, with the gold paid (g, no more than the job's price); the third team is k team, u 1 */
    else if(w.x===3){const o=xu3NormJob(w);if(o)n.xuw=o;}
    else if(!w.x&&Number.isInteger(w.u)&&w.u>=1&&w.u<=xuMax(w.k)){const o={k:w.k,u:w.u,s:w.s,d:w.d};const p=paidClean(w.p,xuCost(w.k,w.u-1));if(p)o.p=p;n.xuw=o;}}
  const l=d&&d.xul;if(l&&XU[l.k]&&Number.isInteger(l.u)&&Number.isFinite(l.t)){n.xul={k:l.k,u:l.u,t:l.t};if(l.x===2&&XU2[l.k]){n.xul.x=2;if(!l.u&&Object.hasOwn(XU2[l.k].lines,l.ln))n.xul.ln=l.ln;}
    else if(l.x===3&&(XU3[l.k]||l.k==='team')){n.xul.x=3;if(!l.u&&XU3[l.k]&&Object.hasOwn(XU3[l.k].lines,l.ln))n.xul.ln=l.ln;}}
  xu3Norm(n,d);
  /* the lines chosen and their tier II blocks */
  if(d&&d.xl&&typeof d.xl==='object'&&!Array.isArray(d.xl)){const o={},b={};for(const k of Object.keys(XU2)){const ln=d.xl[k];if(typeof ln!=='string'||!Object.hasOwn(XU2[k].lines,ln))continue;o[k]=ln;const v=d.x2&&d.x2[k];if(Number.isInteger(v)&&v>0)b[k]=Math.min(v,5);}
    if(Object.keys(o).length)n.xl=o;if(Object.keys(b).length)n.x2=b;}
  if(d&&Number.isInteger(d.xcr)&&d.xcr>0)n.xcr=Math.min(d.xcr,XU_CR_MAX);
  if(d&&Array.isArray(d.xcu)){const v=[...new Set(d.xcu.filter(k=>typeof k==='string'&&SITE_KINDS[k]))];if(v.length)n.xcu=v;}
});
/* why the next block of a track cannot go into the workshop now, or '' */
function xuWhy(n,k,now){
  now=now||Date.now();const L=xuLv(n,k,now);if(L>=xuMax(k))return 'Every block is fitted.';
  if(n.xuw&&n.xuw.d>now)return n.xuw.k===k?'This one is in the workshop.':`The workshop is busy with ${xuJobName(n.xuw)} for ${fmtDur(n.xuw.d-now)}.`;
  const q=XU[k].req[L];if(q&&!xuHave(n,q,now))return `Needs ${xuReqText(q)} in one of your cities.`;
  const miss=lacking(xuCost(k,L),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
function xuStart(k){
  const n0=S.nation,now=Date.now();if(!n0||!XU[k])return;const why=xuWhy(n0,k,now);if(why){toast(why);return;}
  const n=clone(n0),L=xuLv(n0,k,now),cost=xuCost(k,L),st=stockNow(n0,now),h=xuHours(k,L);
  xuSettle(n,now);
  for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.xuw={k,u:L+1,s:now,d:now+regMs(h*3600e3),p:cost};commit(n);render();
  toast(`The outfitters have started on ${XU[k].n}, ${XU_COL[L]}. Ready in ${fmtDur(h*3600e3)}.`);
}
function xuCancel(){
  const n0=S.nation,now=Date.now();if(!n0||!n0.xuw||n0.xuw.d<=now)return;const n=clone(n0),w=n.xuw,st=stockNow(n0,now),p=paidClean(w.p,xuJobCost(w))||xuJobCost(w);
  for(const r of RES)if(p[r])st[r]=stockLimit(n,r,st[r]+p[r],st[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const g=w.x===3?xu3PaidGold(w):0;if(g>0)rareAdd(n,'gold',g);delete n.xuw;commit(n);render();
  toast(g>0?`${cap1(xuJobName(w,n0))} is off the workbench. Its materials are back in the stockpile, and its ${g} gold ${g===1?'bar is':'bars are'} back too.`:`${cap1(xuJobName(w,n0))} is off the workbench, and its materials are back in the stockpile.`);
}
/* the bell: an upgrade finished */
NOTIF_SOURCES.push((n,now)=>{if(!n||n.npc)return [];const out=[],w=n.xuw,l=n.xul;
  if(w&&w.d<=now&&now-w.d<3*DAY)out.push({t:w.d,k:'exp',kl:'Society of Explorers',txt:xuDoneText(n,w),go:'explore'});
  else if(l&&XU[l.k]&&now-l.t<3*DAY&&now>=l.t)out.push({t:l.t,k:'exp',kl:'Society of Explorers',txt:xuDoneText(n,l),go:'explore'});
  return out;});
/* fleeting parties: Swift parties travel faster and rest less, and at gold roll 1 higher */
const XU_FLMOD=n=>xuParty(n).roll?[['swift parties',1]]:[];
/* achievements */
achDef('exp','exp-kit1','b','Kitted Out','Fit your explorers’ first upgrade at the outfitters.',1,x=>achYes(xuAll(x.n)>=1),{fm:'bool'});
achDef('exp','exp-kit-gold','g','Gold Standard','Take an upgrade at the outfitters to its gold block.',1,x=>achYes(XU_KEYS.some(k=>xuMax(k)===5&&xuLv(x.n,k)>=5)),{fm:'bool'});
achDef('exp','exp-kit-all','p','The Full Kit',`Fit every block at the outfitters, all ${XU_TOTAL} of them.`,XU_TOTAL,x=>xuAll(x.n));
achDef('exp','exp-lost1','s','Off the Map','Be the first to find a lost place, one that only the right old maps show.',1,x=>achYes((x.n.disc||[]).some(e=>e.f&&SITES[e.s]&&SITES[e.s].lost)),{fm:'bool'});
achDef('exp','exp-team2','g','Two Teams','Raise a second expedition team at the outfitters.',1,x=>achYes(xpTeamOpen(x.n)),{fm:'bool'});
/* the Museum: a curio from each kind of place your explorers found first, brought home by field naturalists (and always
   from a lost place) */
UNLOCKS['t-naturalist']={k:'title',n:'the Naturalist',src:'set'};
{const xc=k=>colF(n=>Array.isArray(n&&n.xcu)&&n.xcu.includes(k)),H=k=>`A curio from ${SITE_KINDS[k].lost?'a lost place':'a site'} you discovered first: ${SITE_KINDS[k].n.toLowerCase()}.`;
  const s={id:'curios',n:'Expedition Curios',d:'Small wonders brought home by field naturalists, one from each kind of place your explorers found first.',u:['t-naturalist'],fx:{culture:1,sci:1},items:[
  ['xc-falls','A Bottle of Falls Water','bottle','#5E8CA8','c','Collected at the foot of a waterfall taller than a cathedral. It is ordinary water, but it is very proud of itself.',H('falls'),xc('falls')],
  ['xc-peak','A Summit Pebble','rock','#8A8F96','u','Carried down from an unclimbed peak by a climber who wanted proof and had no camera.',H('peak'),xc('peak')],
  ['xc-ruins','A Lost City’s Door Key','key','#B8862B','r','It opens a door that is no longer there, which has not stopped three locksmiths trying.',H('ruins'),xc('ruins')],
  ['xc-idol','The Idol’s Little Toe','statuette','#7A6F5A','r','Broken off a great stone idol in a bog. The idol has not complained, which worries everyone.',H('idol'),xc('idol')],
  ['xc-grove','An Acorn Older Than Kings','acorn','#8A6A3A','u','Picked up in a grove older than any kingdom. Nobody dares to plant it.',H('grove'),xc('grove')],
  ['xc-meteor','A Sliver of Sky Iron','crystal','#6F6A75','r','Cut from the meteorite in the crater. It is slightly warm, and the scientists would like it to stop.',H('meteor'),xc('meteor')],
  ['xc-springs','A Jar of Spa Mud','jar','#9C6B3F','c','From the hot springs. Recommended by doctors, who would rather not be named.',H('springs'),xc('springs')],
  ['xc-wreck','A Doubloon','coin','#E4B83C','u','The only coin left in the treasure wreck by the time the paperwork was done.',H('wreck'),xc('wreck')],
  ['xc-colony','A Feather from the Rookery','feather','#2F4A6A','c','Shed by a member of the lost colony, who looked deeply unimpressed.',H('colony'),xc('colony')],
  ['xc-cave','A Rubbing of the Painted Wall','scroll','#B3302A','u','Charcoal on paper: a hunter, a deer and what may be the first tax inspector.',H('cave'),xc('cave')],
  ['xc-valley','Seeds from the Hidden Valley','bean','#3E9B5C','c','The valley grew everything better. So far the seeds have grown one very large bean.',H('valley'),xc('valley')],
  ['xc-seep','A Vial of Seep Oil','bottle','#3A3A3A','c','Black, thick and, according to the label, not for drinking.',H('seep'),xc('seep')],
  ['xc-stones','A Chip of Standing Stone','tablet','#7D7D86','u','Taken from the ring of stones by somebody who has since had a run of very bad luck.',H('stones'),xc('stones')],
  ['xc-monastery','A Flask of the Green Liqueur','bottle','#3E9B5C','r','From the cliff monastery. Medically interesting, as the doctor said, before lying down.',H('monastery'),xc('monastery')],
  ['xc-cove','The Parrot’s Ring','ring','#C0392B','r','The parrot’s, not the pirate’s. The parrot is said to be there still, and still owed money.',H('cove'),xc('cove')],
  ['xc-petrified','A Stone Pine Cone','fossil','#8A7A66','r','From the petrified forest. It was a pine cone once, and then it was a very long time.',H('petrified'),xc('petrified')],
  ['xc-icecave','A Shard of Blue Ice','crystal','#6AA5F0','l','From the ice cave. It should have melted months ago, and simply has not.',H('icecave'),xc('icecave')],
  ['xc-temple','The Temple’s Small Bell','bell','#B8862B','l','It rings at high water, even in the Museum, which is a long way from any water.',H('temple'),xc('temple')],
  ['xc-observatory','A Brass Star Finder','compass','#D4A52A','l','From the lost observatory. It points at a star nobody has named, and refuses to point anywhere else.',H('observatory'),xc('observatory')]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}
/* How to play */
HELP_EXT.push({k:'outfitters',t:'The outfitters and lost places',body:n=>`<p><b>The outfitters</b>, on the Expeditions page, fit out your explorers. There are seven upgrades with five blocks each, in the colours of a city building’s upgrades (grey, green, blue, purple, gold), and a single block for a second team. Each block costs a little more and takes longer than the last, and one upgrade is in the workshop at a time; cancel it and the materials come back.</p>
<p><b>Buildings open the better blocks.</b> The grey block is open to everyone. Each block after it needs a building in one of your cities, or that building upgraded far enough: ${esc(list(XU_KEYS.filter(k=>k!=='team').map(k=>XU[k].n+' ('+XU[k].req.map((q,i)=>q?XU_COL[i]+': '+xuReqText(q):'').filter(Boolean).join('; ')+')')))}; and a second team needs ${esc(xuReqText(XU.team.req[0]))}, which needs an Outfitters’ Guild and a Map Room. Every building that opens a block says so on the Cities page.</p>
<p><b>What they do.</b> Trekking gear adds 1 to the roll in more and more kinds of land, and 1 more everywhere at gold. Pack mules cut 6% off the journey for each block, Supply depots add 3 hexes of reach (for fleeting parties too), and Light rations take 8% off the food and oil. Field naturalists give each first find a 6% chance for every block of bringing home a curio for the Museum. Swift parties make fleeting parties quicker and their rest shorter, and add 1 to their roll at gold.</p>
<p><b>Lost places.</b> Each region also hides ${LOST_ORDER.length*LOST_PER} lost places of ${LOST_ORDER.length} kinds (${esc(list(LOST_ORDER.map(k=>sitePl(LOST_KINDS[k].n))))}), harder to find (difficulty ${Math.min(...LOST_ORDER.map(k=>LOST_KINDS[k].dc))} to ${Math.max(...LOST_ORDER.map(k=>LOST_KINDS[k].dc))}) and worth more. Nobody sees one until their old maps show its kind: Old maps’ grey block (which needs a Map Room) shows pirate coves, and each block after it one more kind. Once somebody has found one, it is on every map under the name its finder gave it, and its finder always brings home its curio.</p>`});
/* the daily desk: whether today may ask for an upgrade (one whose next block the nation's buildings allow, with the
   workshop free), for a building or upgrade that opens a block, or for an expedition to a lost place */
function xuDeskOk(n){const now=Date.now();if(n.xuw&&n.xuw.d>now)return false;return XU_KEYS.some(k=>{const L=xuLv(n,k,now);if(L>=xuMax(k))return false;const q=XU[k].req[L];return !q||!!xuHave(n,q,now);});}
/* the buildings that would open the next block of a track and that the nation can start now: one it has built, to
   upgrade (a block, or a Warehouse's level); otherwise one that one of its cities could put up today, but for the
   materials or a builder busy with something else (coast, hills, one per nation, the buildings it needs first) */
function xuNeeds(n){
  const now=Date.now(),out=new Set();let mine=null;
  const canBuild=b=>{try{if(!mine)mine=myCityStates().mine;const st=stockNow(n,now);return mine.some(ct=>{const p=buildProblem(n,ct,b,st);return !p||p.k==='cost'||p.k==='busy';});}catch(e){return false;}};
  for(const k of XU_KEYS){const L=xuLv(n,k,now);if(L>=xuMax(k))continue;const q=XU[k].req[L];if(!q||xuHave(n,q,now))continue;
    for(const b of q.k){if(!BUILDINGS[b]||out.has(b))continue;if((q.ug||q.wl)&&nationBuilt(n,b,now)){out.add(b);continue;}if(canBuild(b))out.add(b);}}
  return [...out];
}
function xuLostOk(n){if(!expFree(n))return false;const T=territory(),mi=T.byId[myId()];if(mi===undefined)return false;const D=flDist(T,mi),rg=expRange(n),R=discoveries();
  return SITES.some((st,si)=>st.lost&&!R.has(si)&&xpSeen(si,n)&&D[st.c]>=0&&D[st.c]<=rg);}
/* the outfitters' card, above the small map */
function xpOutfitters(n,now){
  const w=n.xuw&&n.xuw.d>now?n.xuw:null,have=xuAll(n,now),have2=xu2All(n,now),have3=xu3All(n,now),open=S.xuOpen!=null?S.xuOpen:!navNarrow(),cr=xuCredits(n);
  const sum=[];{const g=xuLv(n,'gear',now);if(g)sum.push(`+1 roll in ${[3,5,6,8][Math.min(g,4)-1]} kinds of land${g>=5?', +1 more everywhere':''}`);}
  for(const [k,f] of [['mules',L=>`−${6*L}% journey time`],['depots',L=>`+${3*L} hexes of reach`],['rations',L=>`−${8*L}% food and oil`],['nat',L=>`${6*L}% chance of a curio`],['maps',L=>`${L} ${L===1?'kind':'kinds'} of lost place`],['swift',()=>'quicker fleeting parties'],['team',()=>'a second team']]){const L=xuLv(n,k,now);if(L)sum.push(f(L));}
  for(const k of XU2_KEYS){const ln=xuLine(n,k,now),b=xu2Lv(n,k,now),l3=xu3Line(n,k,now),b3=l3?xu3Lv(n,k,now):0;if(l3)sum.push(`${XU3[k].lines[l3].n}${b3?`, ${b3} of 5 tier III`:''}`);else if(ln)sum.push(`${XU2[k].lines[ln].n}${b?`, ${b} of 5 tier II`:''}`);}
  if(xpTeam3Open(n))sum.push('a third team');
  const crTag=i=>i>=3?' · +1 land credit':'';
  const rows=XU_KEYS.map(k=>{
    const U=XU[k],L=xuLv(n,k,now),max=xuMax(k),wip=w&&w.k===k,T2=XU2[k]&&L>=max,ln=T2?xuLine(n,k,now):'',b=ln?xu2Lv(n,k,now):0,refit=wip&&w.x===2&&!w.u;
    const ic=`<span class="xu-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${U.ic}"/></svg></span>`;
    if(!T2){
      const nx=L<max?L:-1,q=nx>=0?U.req[nx]:null,hv=q?xuHave(n,q,now):{},why=nx>=0?xuWhy(n,k,now):'';
      const blocks=Array.from({length:max},(_,i)=>`<i class="ugb-${XU_COL[i]}${i<L?' on':wip&&i===L?' wip':''}"></i>`).join('');
      let need='';
      if(nx>=0)need=!q?'<span class="xu-need ok">Open to everyone</span>':hv?`<span class="xu-need ok">Needs ${esc(xuReqText(q))}: ${esc(cityLabel(n,hv.c))} has one</span>`
        :`<span class="xu-need no">Needs ${esc(xuReqText(q))}${q.k.every(b=>!bldUnlocked(n,b))?`, which opens at ${esc(fmtPopShort(Math.min(...q.k.map(bldUnlockAt))))} people`:''}. ${dlReqBtn(n,q)}</span>`;
      const btn=nx<0?'':wip?'<span class="xp-pill sm">In the workshop</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="xu-up" data-k="${k}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Upgrade</button>`;
      const t3=k==='team'&&L>=max?xu3TeamRow(n,now,w):null;
      return `<li class="xu-row${L>=max&&!(t3&&!t3.done)?' done':''}${t3&&t3.on?' xu-t3':''}" data-k="${k}">${ic}<div class="xu-b">
      <div class="xu-t"><b>${esc(t3&&t3.on?XU3_TEAM.n:U.n)}${t3&&t3.on?' <span class="tier-b tier-b3" role="img" aria-label="Tier III">III</span>':''}</b><span class="ugb xu-blk" role="img" aria-label="${L} of ${max} ${max===1?'block':'blocks'}">${blocks}</span></div>
      ${L?`<p class="xu-now">${esc(t3&&t3.on?'Three expeditions can be out at once.':xuNowText(n,k,L))}</p>`:''}
      ${nx>=0?`<p class="xu-next">${esc(cap1(XU_COL[nx]))}: ${esc(xuLvText(k,nx))} · ${esc(costText(xuCost(k,nx)))} · ${xuHours(k,nx)} h${max===5?crTag(nx):''}</p><div class="xu-f">${need}${btn}</div>${/^You need/.test(why)?dlShortHTML(xuCost(k,nx),stockNow(n,now)):''}`:t3?t3.body:'<p class="xu-next">Every block fitted.</p>'}</div></li>`;}
    /* tier II: the refit's lines, then the line's five blocks */
    const T=XU2[k],LN=ln?T.lines[ln]:null,why=xu2Why(n,k,now),short=/^You need/.test(why);
    /* tier III, once gold II is fitted: the refit to one of two lines, then five blocks bought with gold too */
    if(ln&&b>=5){const R=xu3Row(n,k,now,w,L,ln,ic);if(R)return R;}
    const blocks=ln?Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]}${i<b?' on':wip&&w.x===2&&w.u===i+1?' wip':''}"></i>`).join(''):Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]} on"></i>`).join('');
    const head=`<div class="xu-t"><b>${esc(ln?LN.n:U.n)}${ln?` <span class="tier-b" role="img" aria-label="Tier II" title="Tier II: ${esc(U.n)} refitted as ${esc(LN.n)}">II</span>`:''}</b><span class="ugb xu-blk" role="img" aria-label="${ln?`${b} of 5 tier II blocks`:'5 of 5 blocks'}">${blocks}</span></div>`;
    const now1=`<p class="xu-now">${esc(xuNowText(n,k,L))}${ln&&b?' '+esc(xu2NowText(k,ln,b)):''}</p>`;
    let body='';
    if(refit)body=`<p class="xu-next">Refitting as ${esc(T.lines[w.ln].n)}, tier II.</p><div class="xu-f"><span class="xu-need ok">${esc(T.n)}: its five blocks start when the refit is done</span><span class="xp-pill sm">In the workshop</span></div>`;
    else if(!ln){const pk=S.xuPick===k,c=xu2Cost(k,-1);
      body=`<p class="xu-next">Tier II: ${esc(T.n)} · ${esc(costText(c))} · ${XU2_REFIT_H} h · five more blocks follow</p><div class="xu-f"><span class="xu-need ok">All five blocks fitted</span><button type="button" class="btn xu-btn${why&&!short?' ghost':''}" data-act="xu-refit" data-k="${k}" aria-expanded="${pk}">${pk?'Not now':'Refit to tier II'}</button></div>`
        +(pk?`<div class="tier-pick xu-pick" id="xu-pick-${k}" role="group" aria-label="What ${esc(U.n)} becomes"><p class="hint">Choose a line; the choice is for good. Its five tier II blocks then follow, each costing twice its tier I block and taking half as long again, and the track keeps everything it does now.${why&&!short?' '+esc(why):''}</p><ul class="tier-l">${Object.entries(T.lines).map(([lk,L])=>`<li><b>${esc(L.n)}</b><span class="hint">${esc(L.s)}</span><button type="button" class="btn small-btn" data-act="xu-fit" data-k="${k}" data-ln="${lk}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Refit as ${esc(L.n)}</button></li>`).join('')}</ul>${short?dlShortHTML(c,stockNow(n,now)):''}</div>`:'');}
    else if(b<5){const c=xu2Cost(k,b),bw=wip&&w.x===2&&w.u===b+1;
      const btn=bw?'<span class="xp-pill sm">In the workshop</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="xu-up2" data-k="${k}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Upgrade</button>`;
      body=`<p class="xu-next">${esc(cap1(XU_COL[b]))} II: ${esc(xu2LvText(k,ln,b))} · ${esc(costText(c))} · ${xu2Hours(k,b)} h${crTag(b)}</p><div class="xu-f"><span class="xu-need ok">Tier II needs no building</span>${btn}</div>${short?dlShortHTML(c,stockNow(n,now)):''}`;}
    else body='<p class="xu-next">Every block fitted, tier II too.</p>';
    return `<li class="xu-row${ln?' xu-t2':''}${b>=5?' done':''}" data-k="${k}">${ic}<div class="xu-b">${head}${now1}${body}</div></li>`;}).join('');
  const ws=w?`<div class="xu-ws"><div class="xu-ws-t"><span><b>In the workshop:</b> ${esc(xuJobName(w,n))}</span><b data-live="exp" data-t="${w.d}">${fmtDur(w.d-now)}</b></div><span class="bar exp-bar"><i data-live="expbar" data-s="${w.s}" data-d="${w.d}" style="width:${clamp((now-w.s)/(w.d-w.s)*100,0,100).toFixed(1)}%"></i></span><div class="xu-ws-f"><span class="hint">One upgrade at a time.</span><button type="button" class="linkish small" data-act="xu-cancel">Cancel</button></div></div>`:'';
  return `<details class="xu" id="xu"${open?' open':''}><summary><span class="eyebrow">The outfitters</span><span class="xp-ot">${have} of ${XU_TOTAL} blocks${have2?` · ${have2} tier II`:''}${have3?` · ${have3} tier III`:''}${w?' · one in the workshop':''}</span></summary>
    <p class="xu-intro">Upgrade your explorers’ kit. The first block is open to everyone; better ones need the right buildings in your cities. Every purple and gold block is worth a land credit${cr?` (${cr} so far)`:''}. A track with all five can be refitted to tier II, and at gold II to tier III, which costs gold bars too.</p>
    ${sum.length?`<div class="xp-pills">${sum.map(t=>xpPill(esc(t),'rew')).join('')}</div>`:''}${ws}<ul class="xu-list">${rows}</ul></details>`;
}
document.addEventListener('toggle',e=>{const el=e.target;if(el&&el.id==='xu')S.xuOpen=el.open;},true);
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act^="xu-"]');if(!el)return;const a=el.dataset.act;
  if(a==='xu-up'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}xuStart(el.dataset.k);return;}
  if(a==='xu-cancel'){xuCancel();return;}
  /* tier II: open the lines (xu-refit), refit as one (xu-fit), the next block (xu-up2) */
  if(a==='xu-refit'){const k=el.dataset.k;S.xuPick=S.xuPick===k?null:k;render();if(S.xuPick)setTimeout(()=>{const b=document.querySelector(`[data-act="xu-fit"][data-k="${CSS.escape(k)}"]`);if(b)try{b.focus({preventScroll:false});}catch(err){}},0);return;}
  if(a==='xu-fit'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}xu2Start(el.dataset.k,el.dataset.ln);return;}
  if(a==='xu-up2'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}xu2Start(el.dataset.k);return;}
  /* tier III: open its two lines (xu-refit3), refit as one (xu-fit3), the next block or the third team (xu-up3) */
  if(a==='xu-refit3'){const k=el.dataset.k;S.xuPick3=S.xuPick3===k?null:k;render();if(S.xuPick3)setTimeout(()=>{const b=document.querySelector(`[data-act="xu-fit3"][data-k="${CSS.escape(k)}"]`);if(b)try{b.focus({preventScroll:false});}catch(err){}},0);return;}
  if(a==='xu-fit3'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}xu3Start(el.dataset.k,el.dataset.ln);return;}
  if(a==='xu-up3'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}xu3Start(el.dataset.k);return;}
});
