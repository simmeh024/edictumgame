/*@eager: the Club's rewards are in cz.u from the first read and save, and the cleaners drop a shield, charge, emblem, pattern, coin face or portrait piece they do not know*/
/* ───────── A Club reward beside every rank-up in Par Pari (24 December 2026; docs/par-pari.md › Club rewards at every rank-up) ─────────
   The owner asked (24 December 2026) for a second, premium reward at every rank-up for members of The Chancery Club, saw all
   of them drawn and said "Build it as shown". Three seasons, a reward for every rank (Lapis’
   three, new with that rank the same day, are a flag pattern, a foil ornament and a postage stamp): the Parade Armoury (the preseason), the Golden House
   (Season I) and the Treasure Houses (Season II). They are looks and nothing else. A rank reached as a member opens its Club
   reward, joining opens every rank reached that season, and what is open stays, also after leaving. The server alone
   decides (functions/parpari-core.js PP_CLUB_RUNGS and ppClubRise; functions/shop.js settle): the ranks opened are prc on the
   account's Shop record, and other nations' pieces are in their finery like a pack's (src 'ppclub', SHOP_IDS). The lists
   here are the core's; test/par-pari-club-page.test.mjs keeps them the same.
   Here is what must be known the moment a nation is drawn: the names, the places, and a plain stand-in for each piece. The
   drawings are the lazy page game/lazy/pcart.js, asked for the first time one is about to show (pcArt); the room where the
   rewards stand, the pop-up's half and the Club page's part are game/lazy/ppclub.js. The free rewards of Lapis (PCL_FREE)
   are drawn there too, so the script that loads before play stays small; for the rest they are rewards of a rank or a
   crate as any other (2026-12-21-colosseum.js, 2026-12-26-par-pari-rankups.js, 2026-12-27-par-pari-olympia.js). */
const PCL_SETS=[
  ['The Parade Armoury','np-parade=Polished Bronze|lp-i-giltlaurel=Gilded Laurel|sh-gorgon=Gorgon Shield|ls-s-signet=The Patron’s Signet|s-patron=By Order of the Patron|pb-paradehelm=The Parade Helmet|c-eaglestd+e-eaglestd=Eagle Standard|px-silver=Beaten Silver|f-shields=Frame of Shields|cm-beatengold=Beaten Gold|p-paradehorses=Horses on Parade|cd-armoury=The Armoury by Lamplight|te-chased=Chased Silver|cn-swordsmith=The Swordsmith|fp-vexillum=The Vexillum|po-swords=Crossed Swords|lm-armourer=Armourer’s Post|pn-goldtrophy=The Golden Trophy|tb-goldchain=Chain of Gold|mo-silvereagle=The Silver Eagle|rp-goldhelm=The Golden Helm+pa-gold=Gold for the Winner+t-armourmaster=Master of the Armoury'],
  ['The Golden House','np-nacre=Mother-of-Pearl|lp-i-fresco=Palace Fresco|sh-sunshield=Shield of the Sun|ls-s-amethyst=The Amethyst|s-goldenhouse=Signed in the Golden House|pb-turningroom=The Turning Room|c-peacock+e-peacock=The Peacock|px-purplegold=Purple Stone and Gold|f-palace=Palace Columns|cm-cameo+cf-cameo=Cameo|p-palacegarden=The Palace Garden|cd-goldenhouse=The Golden House at Dusk|te-gemfloor=Floor of Gems|cn-palacefront=The Palace Front|fp-coffers=Coffered Ceiling|po-goldvine=Vine of Gold|lm-peacock=Peacock Post|pn-colossus=The Colossus|tb-goldgarland=Garland of Gold|mo-gardenpavilion=The Garden Pavilion|rp-suncrown=Crown of the Sun+pa-ceiling=The Opening Ceiling+t-goldenhouse=of the Golden House'],
  ['The Treasure Houses','np-ivorygold=Ivory and Gold|lp-i-goldblue=Gold on Blue|sh-nike=Shield of Victory|ls-s-lapis=Griffin in Lapis|s-treasury=Entered in the Treasury|pb-sphinx=The Sphinx|c-goldgriffin+e-goldgriffin=The Griffin|px-bronzedoors=Bronze Doors|f-griffins=Frame of the Griffins|cf-wingedhorse=The Winged Horse|p-procession=Procession of Gifts|cd-treasurenight=Treasure Houses by Night|te-ivory=Ivory Inlay|cn-treasurehouse=The Treasure House|fp-pediment=Temple Gable|po-palmettes=Palmettes|lm-wingedpost=Winged Post|pn-eternalflame=The Eternal Flame|tb-goldkey=Key of Gold|mo-moonvictory=Victory on the Moon|rp-goldolive=The Golden Olive+pa-wings=The Wings of Victory+t-treasurekeeper=Keeper of the Treasures']];
const PCL_KIND={np:'plate',lp:'paper',sh:'shield',ls:'seal',s:'stamp',pb:'ppback',c:'charge',e:'emblem',px:'pptex',f:'frame',cm:'cumetal',cf:'cuface',p:'pattern',cd:'card',te:'territory',cn:'cunote',pn:'pin',tb:'boundary',mo:'dome',rp:'portrait',pa:'ppwin',t:'title',fp:'fpat',po:'pporn',lm:'postmark'};
/* {id: [the season, the rank 1 to 21]}, and each season's ids by rank */
const PCL_AT=Object.create(null),PCL_RUNGS=PCL_SETS.map(([,s],k)=>s.split('|').map((x,r)=>{let nm='';return !x?[]:x.split('+').reverse().map(y=>{const [id,n]=y.split('=');nm=n||nm;PCL_AT[id]=[k,r+1];
  Object.defineProperty(UNLOCKS,id,{value:{k:PCL_KIND[id.split('-')[0]],n:nm,src:'ppclub'},enumerable:false,configurable:true,writable:true});SHOP_IDS.ppclub.push(id);return id;}).reverse();}));
SHOP_FROM.ppclub='the Club rewards in Par Pari';
/* the free rewards of Lapis' ranks that the same lazy page draws; PCL_ART: every piece it draws, the Club's and these */
const PCL_FREE=['p-dolphins','px-bathtiles','te-bathfloor','sh-ram','c-trident','e-trident','p-warships','tb-rollwater','s-verdict','te-moonlit','c-wrestlers','e-wrestlers','po-moons','pw-gamesdial'];
const PCL_ART=Object.assign(Object.create(PCL_AT),Object.fromEntries(PCL_FREE.map(id=>[id,1])));
/* the season under way (0 the preseason, until 28 January 2027), whose rewards can still be won */
const pclSeason=t=>[Date.UTC(2027,0,28),Date.UTC(2027,1,28),Date.UTC(2027,2,28)].filter(x=>(t||shopNow())>=x).length;
function pclOn(id){const a=PCL_AT[id];return !!a&&a[0]===pclSeason();}
const pclRanks=v=>pruRanks(v);
/* the pieces of the ranks opened */
function pclIds(rc){const r=pclRanks(rc);return PCL_RUNGS.flatMap((s,k)=>s.slice(0,r[k]).flat());}
function pclHow(id){const [k,r]=PCL_AT[id],nm=pruName(r),w=PRU_SEASONS[k][1];return k<pclSeason()?`Was the Club reward at ${nm} in ${w}, which is over.`:`The Club reward at ${nm} in ${w} (${PRU_WHEN[k]}), for members of The Chancery Club.`;}
/* a locked one leads to the room it stands in */
uxUnlockInfo=(f=>function(id){return PCL_AT[id]?{label:'See the Club rewards',view:'parpari',target:'.pru-road',setup:()=>pclOpen(PCL_AT[id][0],PCL_AT[id][1])}:f(id);})(uxUnlockInfo);
function pclOpen(k,r){PRP.match=null;PRP.studio=PRP.boards=PRP.rec=false;PRP.tu=null;PRP.rs=k;PRP.cv=1;PRP.cr=r?PCL_RUNGS[k].slice(0,r).filter(x=>x.length).length:0;}

/* ── the drawings ── */
LZ_API.pcart=()=>({PZ_KIT,esc,FG_PAT});
const PCL_V={card:['armoury','goldenhouse','treasurenight'],wax:['signet','amethyst','lapis'],paper:['laurels','laurelh','frescoh','frescos','frescob','blueh','bluef','bluew']},PCL_PIN=['pn-goldtrophy','pn-colossus','pn-eternalflame'];
const PCL={ask:false,miss:false},PK_CLUB=new Set([...['mo-silvereagle','mo-gardenpavilion','mo-moonvictory'].map(k=>'dome:'+k),...PCL_PIN.map(k=>'pin:'+k),...Object.keys(PCL_V).flatMap(k=>PCL_V[k].map(v=>k+':'+v))]);
/* the page, or null while it is on its way; drawn: a stand-in is about to be drawn, so what shows is drawn again */
function pcArt(drawn){
  try{const m=LZ.mods.pcart;if(m)return m;if(drawn)PCL.miss=true;
    if(!PCL.ask&&!LZ.bad.pcart){PCL.ask=true;lzLoad('pcart').then(pcCome,()=>{PCL.ask=false;});}
  }catch(e){}
  return null;
}
function pcCome(){
  const m=LZ.mods.pcart;if(!m)return;for(const id of PCL_PIN)SHOP_PIN[id]=m.pin(id)||SHOP_PIN[id];
  try{const el=document.createElement('style');el.id='pcl-art';el.textContent=':root{'+Object.keys(PCL_V).flatMap(k=>PCL_V[k].map(v=>`--pc-${v}:url("${pkUrl(k,v)}")`)).join(';')+'}';document.head.appendChild(el);}catch(e){}
  czVer++;try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
  if(PCL.miss&&S.nation&&!document.hidden&&!(S.view==='parpari'&&PRP.tick))lzDraw();
}
pkMod=(f=>function(kind,id){return PK_CLUB.has(kind+':'+id)?pcArt():f(kind,id);})(pkMod);
/* the gold marks beside a name in Par Pari: cg on a side says which (1 the sword, 2 the laurel, 4 the olive wreath) */
const pclMark=k=>{const m=pcArt();return m?m.mark(k):'';};
function pclWinArt(a){const m=pcArt(1);return m?m.win(a):'';}

/* ── shields: the gold rim always; the Gorgon, the sun or Victory herself where the shield carries no charge ── */
const PCL_RND='M50,12A48,48 0 1 1 49.9,12Z',PCL_NIKE='M2,3H98C99.4,48 91,90 50,117C9,90 .6,48 2,3Z',PCL_IN={r:'M50,19.4A40.6,40.6 0 1 1 49.9,19.4Z',n:'M9,10.4H91C91.4,49 83.4,84 50,107.4C16.6,84 8.6,49 9,10.4Z'};
const PCL_SH={gorgon:PCL_RND,sunshield:PCL_RND,nike:PCL_NIKE,ram:PCL_RND},pclSh=a=>a&&czHas(PCL_SH,a.s);
for(const k in PCL_SH){CZ_SHIELDS[k]=UNLOCKS['sh-'+k].n.replace(' shield','');CZ_SH_SHOP[k]='sh-'+k;}
czShieldPath=(f=>function(s){return czHas(PCL_SH,s)?PCL_SH[s]:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){
  const h=f.apply(this,arguments);if(!pclSh(a))return h;
  const bare=a.c||a.c2||a.sm||a.cq?0:a.d==='plain'&&!a.or?2:1,m=pcArt(1),i=a.s==='nike'?PCL_IN.n:PCL_IN.r;
  return h.replace(/<path d="[^"]*" class="cz-ol"/,x=>(m?m.arms(a.s,bare):`<path d="${PCL_SH[a.s]+i}" fill="#d9a23a" fill-rule="evenodd" stroke="#5e3b0b"/>`)+x);
})(czArmsSVG);
czChargePos=(f=>function(a){if(!pclSh(a)||a.s==='nike')return f.apply(this,arguments);let y=60,s=.6;if(a.d==='chief'){y=70;s*=.74;}else if(a.d==='bordure')s*=.8;else if(CZ_ORD[a.d])s*=.92;return {x:50,y,s};})(czChargePos);
czDivBody=(f=>function(d,b,sp){return d==='bordure'&&(sp===PCL_RND||sp===PCL_NIKE)?`<path d="${sp===PCL_RND?PCL_IN.r:PCL_IN.n}" fill="none" stroke="${b}" stroke-width="15"/>`:f.apply(this,arguments);})(czDivBody);
agLayer=(f=>function(key,m){const s=String(key).slice(3);return f.call(this,key,String(key).startsWith('sh|')&&czHas(PCL_SH,s)?`<path d="${s==='nike'?PCL_IN.n:PCL_IN.r}"/>`:m);})(agLayer);
czChargeSpots=(f=>function(a){
  const sp=f.apply(this,arguments);if(!pclSh(a)||a.cn!==2&&a.cn!==3||a.ca&&a.ca!=='pale'&&a.ca!=='fess')return sp;
  const p=czChargePos(a);return czArrFit(a,sp,typeof a.px==='number'?a.px:p.x,typeof a.py==='number'?a.py:p.y,a.ps||1);
})(czChargeSpots);

/* ── the eagle standard, the peacock and the griffin, and Lapis' trident and wrestlers, for the arms and the flag ── */
const PCL_CH={eaglestd:['eagle','an eagle standard'],peacock:['dove','a peacock in its pride'],goldgriffin:['lion','a griffin seated'],trident:['key','a trident'],wrestlers:['tower','two wrestlers']};
czCharge=(f=>function(k,c,d,flat){if(!czHas(PCL_CH,k))return f.apply(this,arguments);const m=pcArt(1);return m?m.charge(k,c,d,flat):f.call(this,PCL_CH[k][0],c,d,flat);})(czCharge);
for(const k in PCL_CH){const e='e-'+k;CZ_CHB[k]=PCL_CH[k][1];EMBLEMS[e]=UNLOCKS[e].n;if(!CZ_EMBS.includes(e))CZ_EMBS.push(e);FG_EU.add(e);}
czEmblemSVG=(f=>function(e,x,y,r,col){const k=String(e).slice(2);if(!czHas(PCL_CH,k))return f.apply(this,arguments);
  const s=r/44;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(k,col,'rgba(0,0,0,.34)',1)}</g>`;})(czEmblemSVG);

/* ── the frames round the flag ── */
Object.assign(CZ_FR,{'f-shields':[41,41,218,41],'f-palace':[42,40,216,32],'f-griffins':[36,36,228,36]});
czFrameArt=(f=>function(fr,H,id){const a=PCL_AT[fr];if(!a||!CZ_FR[fr])return f.apply(this,arguments);const m=pcArt(1);return m?m.frame(fr,H):[`<rect x="4" y="4" width="292" height="${H-8}" rx="6" fill="#d9a23a" stroke="#5e3b0b" stroke-width="3"/>`,''];})(czFrameArt);

/* ── the passport's covers, its foil ornaments and the dial in its paper, the banners, the stamps, the banknotes ── */
ppOrnament=(f=>function(o,paint){if(!PCL_ART[o])return f.apply(this,arguments);const m=pcArt(1);return m?m.orn(o,paint):f.call(this,'po-rule',paint);})(ppOrnament);
ppWmBld=(f=>function(w,n,ink){if(!PCL_ART[w])return f.apply(this,arguments);const m=pcArt(1);return m?m.water(w,ink):f.call(this,'pw-seal',n,ink);})(ppWmBld);
ppTexture=(f=>function(x,id,col){if(!PCL_ART[x])return f.apply(this,arguments);const m=pcArt(1);return ['',m?m.cover(x,col):''];})(ppTexture);
czPatSVG=(f=>function(p,seed,mini){
  if(!PCL_ART[p])return f.apply(this,arguments);const m=pcArt(1),c='czp'+(mini?' mini':'');
  return m?m.banner(p,c):`<svg class="${c}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="M0,30H1000M0,290H1000" stroke="currentColor" stroke-width="12" opacity=".6"/></svg>`;})(czPatSVG);
czStampArt=(f=>function(s,n){
  if(!PCL_ART[s])return f.apply(this,arguments);const m=pcArt(1);
  return `<svg viewBox="0 0 176 96" aria-hidden="true">${m?m.stamp(s):`<ellipse cx="88" cy="48" rx="68" ry="42" fill="none" stroke="#9a6508" stroke-width="3.4"/><text x="88" y="52" text-anchor="middle" class="cz-st-big" font-size="11" fill="#9a6508">${esc(UNLOCKS[s].n.toUpperCase().slice(0,18))}</text>`}</svg>`;})(czStampArt);
for(const k of ['swordsmith','palacefront','treasurehouse']){CU_PATS[k]=UNLOCKS['cn-'+k].n;CU_LOCK.pat[k]='cn-'+k;}
cuPattern=(f=>function(pat,id,ink,n){
  if(!PCL_AT['cn-'+pat])return f.apply(this,arguments);
  const m=pcArt(1),[w,h,b]=m?m.note(pat,ink):[12,12,`<path d="M0,6H12M6,0V12" stroke="${ink}" stroke-width=".4"/>`];
  return `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${b}</pattern>`;})(cuPattern);

/* ── the postage: the flag's stamp until the drawing is here ── */
dmStampN=(f=>function(n,lm,t){
  if(!PCL_AT[lm])return f.apply(this,arguments);const m=pcArt(1),h=f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm '+lm+(m?' pcl-post':''));
  return m?h.replace(/<span class="dm-pm-in">[^]*?<small>POSTAGE<\/small><\/span>/,()=>m.post(lm,esc(String(n.name||'').toUpperCase()))):h;})(dmStampN);

/* ── the flag patterns, in the flag's own colours: a cloth hung from its bar, with a border and a fringe; a ceiling of sunk
   squares, a flower of metal in each and a wide one in the middle; a temple's front, the emblem in its gable ── */
{const F=(k,at,pfb,u,f)=>{FG_PAT[k]=(a,b,c,d,R)=>[f(a,b,c||b,R),...at];PATTERNS[k]=[UNLOCKS['fp-'+k].n,3];FG_PU[k]='fp-'+k;FG_PFB[k]=pfb;FG_UNDER[k]=u;},D=(d,f,x)=>`<path d="${d}" fill="${f}"${x||''}/>`;
  F('vexillum',[150,94,.84],'border',1,(a,b,c,R)=>{let t='';for(let i=0;i<18;i++)t+=`M${76+i*8.7},158V176`;
    return R(0,0,300,200,a)+R(56,18,188,8,c)+D('M50,12h8v20h-8ZM242,12h8v20h-8Z',c)+R(70,26,160,132,b)+D('M70,160H230'+t,'none',` stroke="${c}" stroke-width="4.6"`)+D('M80,34H220V148H80Z','none',` stroke="${c}" stroke-width="3.6"`);});
  F('coffers',[150,100,.7],'border',1,(a,b,c,R)=>{let g='',r='';for(let y=0;y<4;y++)for(let x=0;x<6;x++){if((x===2||x===3)&&(y===1||y===2))continue;const X=x*50+25,Y=y*50+25;g+=`M${X-18},${Y-18}h36v36h-36Z`;r+=`M${X},${Y-10}Q${X+2.6},${Y-2.6} ${X+10},${Y}Q${X+2.6},${Y+2.6} ${X},${Y+10}Q${X-2.6},${Y+2.6} ${X-10},${Y}Q${X-2.6},${Y-2.6} ${X},${Y-10}Z`;}
    return R(0,0,300,200,a)+D(g+'M107,57h86v86h-86Z',b)+D(r,c)+D('M113,63h74v74h-74Z','none',` stroke="${c}" stroke-width="3"`);});
  F('pediment',[150,57,.4],'bi-h',1,(a,b,c,R)=>{let p='',l='';for(let i=0;i<6;i++){const x=23+i*46;p+=`M${x},104h24v70h-24Z`;l+=`M${x+8},106v66M${x+16},106v66`;}
    return R(0,0,300,200,a)+D('M0,88L150,6L300,88Z',b)+D('M14,82L150,8.6L286,82','none',` stroke="${c}" stroke-width="5"`)+R(0,86,300,12,c)+D(p,b)+D(l,'none',` stroke="${a}" stroke-width="2.4"`)+R(8,174,284,10,c)+R(0,184,300,16,b);});}

/* ── the coins: beaten gold with the hammer's marks, no two nations' the same way round; a cameo of the leader, white on
   brown stone; and the winged horse ── */
CU_METALS.beatengold=['Beaten gold','#EFC75A','#6B420A'];CU_LOCK.met.beatengold='cm-beatengold';CU_METALS.cameo=['Cameo','#8A4A2C','#F6EAD8'];CU_LOCK.met.cameo='cm-cameo';
CU_CEMB.cameo='Cameo of the leader';CU_LOCK.emb.cameo='cf-cameo';CU_CEMB.wingedhorse='Winged horse';CU_LOCK.emb.wingedhorse='cf-wingedhorse';
let PCL_N=null;
CU_FACE.cameo=(dev,field)=>{const n=PCL_N;if(!n)return '';const s=cuSubject(n,Object.assign({},cuOf(n),{note:Object.assign({},cuOf(n).note,{por:'leader'})}),100,{});
  return `<ellipse cx="60" cy="47" rx="17.6" ry="19.4" fill="#d9a23a" stroke="#4a2a08" stroke-width=".6"/><ellipse cx="60" cy="47" rx="15.8" ry="17.6" fill="#7a3a20"/><ellipse cx="60" cy="47" rx="15.8" ry="17.6" fill="#fff" opacity=".08"/>`+(s.k==='bust'?`<g transform="translate(60 47) scale(.36) translate(-48 -56)">${ptSilhouette(s,'#fbf1e2')}</g>`:'');};
CU_FACE.wingedhorse=(dev,field)=>{const m=pcArt(1);return m?m.face('wingedhorse',dev,field):'';};
cuCoinSVG0=(f=>function(n,c){PCL_N=n;try{return f.apply(this,arguments);}finally{PCL_N=null;}})(cuCoinSVG0);
cuCoinBase=(f=>function(id,n,c){
  const B=f.apply(this,arguments);if(c.coin.met!=='beatengold')return B;
  const m=pcArt(1);if(!m)return B;const h=c.coin.shape==='holed'?'M60 49a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z':c.coin.shape==='sqhole'?'M50 50h20v20H50Z':'';
  return {...B,defs:B.defs+`<clipPath id="${id}pc"><path d="${cuShapePath(c.coin.shape,c.coin.sides)+h}" clip-rule="evenodd"/></clipPath>`,disc:B.disc+`<g clip-path="url(#${id}pc)"><g transform="rotate(${hash(String(n.seed||n.name||''))%360} 60 60)">${m.hammer()}</g></g>`};
})(cuCoinBase);

/* ── the markers beside the capital: a flame that burns on the map, a glint on the other two ── */
SHOP_PIN['pn-goldtrophy']=SHOP_PIN['pn-colossus']=SHOP_PIN['pn-eternalflame']='<path d="M56,46.5V40H68V46.5ZM59,40L60.6,14H63.4L65,40Z" fill="#d9a23a" stroke="currentColor" stroke-width=".8"/>';
for(const id of PCL_PIN){PK_PINS.add(id);sgPinLayer(id,[['M56,46.5V40H68V46.5ZM59,40L60.6,14H63.4L65,40Z','#d9a23a']]);}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[],at=[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}const k=PCL_PIN.indexOf(pin);if(k<0)return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-26*u;for(let j=0;j<4&&boxes.some(q=>q.x<bx+18*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);j++){by+=6;top+=6;}
    const z=.62*u,p=[[13,-32],[33,-30],[22,-31]][k];at.push([k,bx+(p[0]-7)*z,by+p[1]*z,z]);});
  M.cv._pclPin=at;
}});
MFX_LAYERS.push({busy:(f,rm)=>!rm&&!!(f.cv&&f.cv._pclPin&&f.cv._pclPin.length),draw:(f,g,t,rm)=>{
  const L=f.cv&&f.cv._pclPin;if(!L||!L.length||rm)return;
  for(const [k,x,y,z] of L){if(k===2){proFlame(g,x,y,z*3.4,t/1000);continue;}
    const p=((t/1000+x*.13)%4.2)/.9;if(p>1)continue;const r=z*8*Math.sin(p*Math.PI);g.save();g.translate(x,y);g.rotate(p*.8);g.fillStyle='#fffbe0';g.globalAlpha=.95;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.16:r;g.lineTo(q*Math.cos(a),q*Math.sin(a));}g.closePath();g.fill();g.restore();}
}});

/* ── the land and the border: the lazy page gives their layers as paths in the map's units, kept a drawing's life; far out,
   and until it is here, the land is its own colour and the border three plain lines ── */
const PCL_TE={'te-chased':['#cdd6df',.82],'te-gemfloor':['#1b1330',.94],'te-ivory':['#f1e5c8',.9],'te-bathfloor':['#2274a8',.9],'te-moonlit':['#22335f',.9]},PCL_TB={'tb-rollwater':['#0d2c55','#2f78b8','#eaf7ff'],'tb-goldchain':['#3b2206','#e2ad43','#fff0b4'],'tb-goldgarland':['#3b2206','#e2ad43','#c3203a'],'tb-goldkey':['#3b2206','#e2ad43','#17357f']};
CTG_TE.push(...Object.keys(PCL_TE));MLK_TE.push(...Object.keys(PCL_TE));CTG_TB.push(...Object.keys(PCL_TB));
const PCL_KEEP=new WeakMap();
function pclLayers(T,o,k,make){let m=PCL_KEEP.get(T);if(!m)PCL_KEEP.set(T,m=new Map());const key=o+k;if(!m.has(key))m.set(key,make().filter(x=>x[0]).map(([d,...r])=>[new Path2D(d),...r]));return m.get(key);}
function pclPaint(g,L,near){for(const [p,f,s,w,n] of L){if(n&&!near)continue;if(f){g.fillStyle=f;g.fill(p);}if(s&&w){g.strokeStyle=s;g.lineWidth=w;g.stroke(p);}}}
ctgFinish=(f=>function(g,M,o,cells,te,col){
  const D=PCL_TE[te];if(!D)return f.apply(this,arguments);const px=M.s*HEX_W;
  g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.4);g.globalAlpha=D[1];g.fillStyle=D[0];g.fill();g.globalAlpha=.16;g.fillStyle=col;g.fill();g.globalAlpha=1;
  const m=!M.draft&&px>=9&&pcArt(1);if(!m||!cells.length)return;g.lineJoin=g.lineCap='round';
  /* a wide view of a wide land has few hexes on screen at a time, so only those in view are drawn */
  pclPaint(g,m.land(te,cells.map(i=>[MAP.cx[i],MAP.cy[i]])).map(([d,...r])=>[new Path2D(d),...r]),px>=14);
})(ctgFinish);
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  const D=PCL_TB[tb];if(!D)return f.apply(this,arguments);const s=M.s,T=M.T,out=(i,j)=>j<0||T.owner[j]!==o,m=!M.draft&&HEX_R*s>=6.5&&pcArt(1);g.lineJoin=g.lineCap='round';
  if(!m){g.beginPath();edgeList(g,cells,out);for(const [c,w,b] of [[M.col.sheet,3.2,5.6],[D[0],2.3,4.2],[D[1],1.5,3],[D[2],.6,1]]){g.strokeStyle=c;g.lineWidth=Math.max(w,b*(mine?1:.84)/s);g.stroke();}return;}
  pclPaint(g,pclLayers(T,o,tb,()=>{const all=[],seg=[];let px=0,py=0;for(let i=0;i<MAP.N;i++)if(T.owner[i]===o)all.push(i);edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);}},all,out);return m.border(tb,mdLoops(seg));}),HEX_R*s>=9);
})(ctgBorder);
/* the same for the picture of the land in the Shop and Customise (0660, ctgLandSVG) */
function pclLandSVG(te,own,ownD){const D=PCL_TE[te],m=pcArt(1);return `<path d="${ownD}" fill="${D[0]}" fill-opacity="${D[1]}"/>`+(m?m.layers(m.land(te,own.map(c=>[c.x,c.y]))):'');}
function pclBorderSVG(tb,sides){const m=pcArt(1);if(m)return m.layers(m.border(tb,mdLoops(sides.map(([a,b])=>[a[0],a[1],b[0],b[1]]))));
  const d=sides.map(([a,b])=>`M${a}L${b}`).join('');return PCL_TB[tb].map((c,i)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${[3.4,2.4,.8][i]}" stroke-linecap="round"/>`).join('');}

/* ── the nation cards, the letter papers and the seals: CSS, their pictures --pc-… ── */
czHeroCls=(f=>function(n){try{const c=cz(n);if(PCL_AT[c.cd])pcArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(PCL_AT[cd])pcArt();return f.apply(this,arguments);})(shopCardMini);
const pclAsk=h=>{if(typeof h==='string'&&/lp-i-(giltlaurel|fresco|goldblue)/.test(h))pcArt();return h;};
czArt=(f=>function(){return pclAsk(f.apply(this,arguments));})(czArt);rcUlArt=(f=>function(){return pclAsk(f.apply(this,arguments));})(rcUlArt);lpClass=(f=>function(){return pclAsk(f.apply(this,arguments));})(lpClass);
{let css='';const V=(k,z)=>z?`var(--pc-${k},none)`:'',add=(id,v)=>{LP_X[id]={n:UNLOCKS[id].n,ff:"'Bodoni Moda',Georgia,serif",...v};css+=`.${id}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${LP_X[id].ff};background-position:${v.po}}`;};
  add('lp-i-giltlaurel',{bg:'#fbf3dc',ink:'#33240f',bd:'#c8922c',acc:'#8a5a12',pat:`${V('laurelh',1)},${V('laurels',1)},${V('laurels',1)},linear-gradient(#fdf7e4,#f6eaca)`,ps:'74px auto,17px auto,17px auto,100% 100%',pr:'no-repeat,repeat-y,repeat-y,no-repeat',po:'50% 5px,4px 0,calc(100% - 4px) 0,0 0'});
  add('lp-i-fresco',{bg:'#f7ecd2',ink:'#3a1a12',bd:'#a32d22',acc:'#a32d22',pat:`${V('frescoh',1)},${V('frescoh',1)},${V('frescob',1)},${V('frescos',1)},${V('frescos',1)},linear-gradient(#f9efd8,#f2e2bd)`,ps:'44px 19px,44px 19px,46px auto,15px 23px,15px 23px,100% 100%',pr:'repeat-x,repeat-x,no-repeat,repeat-y,repeat-y,no-repeat',po:'50% 0,50% 100%,50% calc(100% - 23px),0 0,100% 0,0 0'});
  add('lp-i-goldblue',{bg:'#fbf5e6',ink:'#14234a',bd:'#17357f',acc:'#8a5a12',pat:`${V('blueh',1)},${V('bluef',1)},${V('bluew',1)},linear-gradient(#fdf8ea,#f4ead0)`,ps:'38px 24px,38px 24px,34px auto,100% 100%',pr:'repeat-x,repeat-x,no-repeat,no-repeat',po:'50% 0,50% 100%,50% calc(100% - 28px),0 0'});
  try{const el=document.createElement('style');el.id='lp-papers-pcl';el.textContent=css;document.head.appendChild(el);}catch(e){}}
dmWaxN=(f=>function(n,ls){if(!n||!PCL_AT[ls])return f.apply(this,arguments);pcArt();return `<span class="dm-wax pcl-wax ${ls}" aria-hidden="true"></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)Object.assign(LS_HEX,{'ls-s-signet':'#7A1420','ls-s-amethyst':'#7A3FB0','ls-s-lapis':'#1F3F9A'});

/* ── the leader's headwear (46 to 48): the golden helm, the crown of the sun, the golden olive ── */
const PCL_HAT=46,PCL_HS=[.82,.84,.96];
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===PCL_HAT)PT_ROW_BY.w[2].push('The Golden Helm','Crown of the Sun','The Golden Olive');
['rp-goldhelm','rp-suncrown','rp-goldolive'].forEach((id,i)=>{const w='w'+(PCL_HAT+i);PT_SHOP[w]=id;PT_SHOP_BY[id]=w;PT_HAT_S[PCL_HAT+i]=PCL_HS[i];});
PT_PACK_N.ppclub='Club reward in Par Pari';
/* the outline of each, for the leader on a coin or a seal, where a bust is one flat shape */
const PCL_OUT=['M24,38C22,20 36,8 52,8C68,8 78,18 78,34L88,38C84,42 76,42 70,40L28,44ZM40,10C44,-2 66,-4 82,8C88,14 88,24 84,30C78,18 66,10 52,9Z','M22,36L18,20L30,26L32,8L42,20L50,2L58,20L68,8L70,26L82,20L78,36Q50,28 22,36Z','M22,40C22,24 34,14 50,13C66,14 78,24 78,40L72,42C70,30 62,22 50,21C38,22 30,30 28,42Z'];
ptBust=(f=>function(seed,look,old){
  const L=look||{},k=(L.w|0)-PCL_HAT;if(k<0||k>2)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,w:0},old),m=pcArt(1),a=ptK(PCL_OUT[k]);
  return {...o,lay:o.lay+(m?`<g>${m.hat(k)}</g>`:a),list:[...o.list,a],s:Math.min(o.s||1,PCL_HS[k])};
})(ptBust);

/* ── a piece as a small picture: what the rank-ups' pictures (pruFig) and the Shop's do not draw yet ── */
function pclFig(id,n){
  const k=UNLOCKS[id].k,m=k==='ppwin'&&pcArt(1);
  return k==='portrait'||k==='pin'?shpPiece(id,n,'ppclub'):k==='ppwin'?m?m.show(m.index(PCL_RUNGS.map(at=>({at}))).get(id),pclWho(n)):'':'';
}
pruFig=(f=>function(id,n){let h='';if(n&&PCL_AT[id])try{h=pclFig(id,n)||shopArt(id,n);}catch(e){h='';}const k=h&&UNLOCKS[id].k;return k==='portrait'||k==='pin'||k==='ppwin'||k==='plate'||k==='dome'||k==='ppback'?h:f.apply(this,arguments);})(pruFig);
/* whose picture it is: the name, the flag, and the leader as the game draws them, in the headwear of season k */
function pclWho(n){const l=n.rpt&&n.rpt.l||{};return {name:esc(String(n.name||'').toUpperCase()),flag:flagSVG(n.flag,''),bust:k=>ptBust(ptLeadSeed(n),{...l,...(k<0?{}:{w:PCL_HAT+k})})};}
if(typeof UL_NOTE==='object')UL_NOTE.ppback=UL_NOTE.ppwin=['Par Pari','the Card Studio'];
/* what a nation wears of them, for "spotted on" and the Shop's own count */
function pclWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},a=c.a||{},P=n.pp&&n.pp.c||{};
  return [...new Set([CZ_SH_SHOP[a.s],a.c,a.c2,n.flag&&n.flag.e,CU_LOCK.pat[N.pat],CU_LOCK.met[K.met],CU_LOCK.emb[K.emb],P.tex,P.orn,FG_PU[n.flag&&n.flag.p],...Object.values(c),...shopPtWorn(n)].filter(id=>typeof id==='string'&&PCL_AT[id]))];}
/* the win's scenes for the Card Studio: those held, and this season's */
const pclWins=()=>SHOP_IDS.ppclub.filter(id=>UNLOCKS[id].k==='ppwin').map(id=>({a:id.slice(3),id,n:UNLOCKS[id].n,own:shopHeld(S.nation).includes(id)})).filter(x=>x.own||pclOn(x.id));

/* ── the room, the pop-up's half and the Club page's part (game/lazy/ppclub.js) ── */
/* may this leader be drawn whole already: the newer looks' drawings (portrait ten) are here, or it uses none of them */
function pclFull(n){try{return pt10On||!pt10Uses(n.rpt&&n.rpt.l||{});}catch(e){return true;}}
/* what putting a piece on, and taking it off again, needs */
const pclFit=()=>({clone,commit:n=>commit(n),bump:()=>{czVer++;},locked:id=>czLocked(id),arms:n=>czDefaultArms(n,1),field:k=>Object.keys(CZ_KIND).find(f=>CZ_KIND[f]===k),cuOf:n=>cuOf(n),cuClean:c=>cuClean(c),lock:CU_LOCK,hat:id=>PT_SHOP_BY[id],look:l=>ptLookNorm(l)});
/* what the Club room's page needs of the Season Pass: filled by its own part (2026-12-31-season-pass.js) */
let pclPass=()=>null;
LZ_API.ppclub=()=>({S,PRP,SHOP,esc,RUNGS:PCL_RUNGS,season:pclSeason,art:()=>pcArt(1),who:n=>pclWho(n),full:pclFull,rank:r=>pruName(r),
  ranks:()=>pruRanks(S.nation&&S.nation.pprk),open:()=>pclRanks(SHOP.doc&&SHOP.doc.prc),ranksOf:v=>pclRanks(v),now:()=>shopNow(),member:()=>shopMember(),status:f=>shopStatus(f),price:p=>shopPay(p),
  sells:p=>shopSells(p),plan:()=>cr4Plan(),PLAN:CR4_PLAN,cta:(p,l)=>shopCta(p,l),epithet:n=>czTitle(n),seal:()=>clubSealSVG('csl-member'),worth:()=>cpkWorth(),
  own:pclOwn,tryK:id=>spotTryK(id),tryOn:(id,k)=>spotTry(id,k),show:id=>unlockShow(id),render:()=>render(),toast:x=>toast(x),call:x=>cbCall(x),
  fit:pclFit(),pass:pclPass()});
/* a piece Customise cannot try on, on the nation itself: its own arms, passport, coin, banknote or leader */
function pclOwn(id){
  const n=S.nation,k=UNLOCKS[id].k,v=id.slice(3);
  return k==='shield'?czArmsSVG({...(cz(n).a||czDefaultArms(n,1)),s:v,on:1}):k==='pptex'||k==='pporn'?ppCoverSVG(n,{...ppDesign(n).c,[k==='pptex'?'tex':'orn']:id}):k==='fpat'?flagSVG({...n.flag,p:v},''):k==='cumetal'?cuCoinSVG(n,shopCbCur(n,{},{met:v}),{label:''}):k==='cuface'?cuCoinSVG(n,shopCbCur(n,{},{emb:v}),{label:''})
    :k==='cunote'?cuNoteSVG(n,shopCbCur(n,{pat:v},{}),{label:''}):k==='portrait'?shpPiece(id,n,'ppclub',1):'';
}
const pclMod=()=>{try{return LZ.bad.ppclub||LZ.bad.pcart?null:pcArt(1)&&lzMod('ppclub');}catch(e){return null;}};
/* the Club's page in the Shop for a nation that is no member: '' and it stays as it was */
function pclPage(){try{if(pclSeason()>=PCL_SETS.length||LZ.bad.ppclub||LZ.bad.pcart)return '';const m=pclMod();return m?m.page():lzWait('ppclub','the Club');}catch(e){return '';}}
/* a member's page there: the way to the room */
const pclLine=()=>{try{const m=pclMod();return m?m.line():'';}catch(e){return '';}};
/* a visitor to a nation's page sees the Club rewards it has opened */
visitView=(f=>function(){
  const h=f.apply(this,arguments);try{const x=S.visit&&findNation(S.visit),n=x&&!x.me&&!x.npc&&x.n;if(!n||S.mode!=='world')return h;
    const o=PCL_RUNGS.map(s=>{let r=s.length;while(r&&!s[r-1].every(id=>czHolds(n,id,n.cz)))r--;return r;});if(!o.some(Boolean))return h;
    const m=pclMod(),i=h.indexOf('<div class="nation-grid vs-top">');return !m?h:i<0?h+m.visit(n,o):h.slice(0,i)+m.visit(n,o)+h.slice(i);}catch(e){return h;}
})(visitView);
/* every "See it in the Shop" of one of these leads to the room; and the buttons that are not only on the Par Pari page */
go=(f=>function(v){if(v==='shop'&&SHOP.dr==='ppclub'){SHOP.dr='';pclOpen(Math.min(pclSeason(),PCL_SETS.length-1));return f.call(this,'parpari');}return f.apply(this,arguments);})(go);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="pcl-"]');if(!el)return;const a=el.dataset.act,D=document.getElementById('prc-dlg');
  if(a==='pcl-undo'){const m=pclMod();if(m)m.undo();return;}
  if(D)D.remove();
  if(a==='pcl-club'){SHOP.tab='club';SHOP.dr='';go('shop');try{window.scrollTo(0,0);}catch(x){}}
  else if(a==='pcl-room'){const at=PCL_AT[el.dataset.id]||[Math.min(pclSeason(),PCL_SETS.length-1),0];pclOpen(at[0],at[1]);go('parpari');setTimeout(()=>{const r=document.querySelector('.pru-road');if(r)r.scrollIntoView({block:'start'});},350);}
});

/* the browser check's window (test/par-pari-club-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pcl={hats:()=>PT_ROW_BY.w[2].slice(PCL_HAT,PCL_HAT+3),AT:PCL_AT,RUNGS:PCL_RUNGS,SETS:PCL_SETS,season:pclSeason,on:pclOn,ids:pclIds,how:pclHow,art:pcArt,mod:pclMod,name:id=>UNLOCKS[id].n,arms:a=>czArmsSVG(a),post:(n,id)=>dmStampN(n,id,Date.now()),fig:(id,n)=>pruFig(id,n),piece:(id,n)=>shpArt(id,n,'ppclub',1),
  hero:(n,o)=>hero(shopPv(n,o)),shop:()=>SHOP,mine:()=>[...czMine()],enumShop:()=>{shopEnum();czVer++;},locked:id=>czLocked(id),worn:n=>shopWornOf(n,'ppclub'),cz:n=>cz(n)};}catch(e){}
