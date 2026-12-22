/* ───────── Customise around the Studios (19 November 2026) ─────────
   The page opens on a row of Studio cards (Flag, Arms, Notes and coins, Script, Portraits, Passport), each with the
   nation's design as it is now and a note when a draft waits, and Match my flag. The sections sit in four groups by what
   they decorate (CZ_TABS): Symbols of state · Places and people · Your pages · Paperwork. A new Map section holds the map
   colour (from Settings), the capital marker (from Banner) and the land's finish and border; the rest of Finery went where
   each piece is seen (the badge to Epithet, the card design to Banner, the inscription to Passport), and the Chancery
   Club's saved looks and seals sit under the Studio cards. The arms section keeps quick picks; division, second tincture
   and the charge's tincture are the Arms Studio's. Below 1180px Customise opens on the list of sections with a picture and
   a line of what is on now (CZ.home); a section opens under "All of Customise" and Back returns. Each Studio's unsaved work
   is kept on the device (stDraft*), every Studio's bar can open the others, the own nation's page has pencils on the
   flag, arms, banner and motto, and Customise's search also finds what the Studios offer. All of it is rearranged as text
   before czCut (VIEWS_EXT.customise, outermost), so only the open section is ever drawn in full. */
CZ_TABS.splice(0,CZ_TABS.length,['id','Symbols of state',['e','a','y','t']],['ppl','Places and people',['g','v','r']],['look','Your pages',['b','n','w','p']],['money','Paperwork',['s','l','c']]);
{const by=new Map(CZ_SECS.map(s=>[s[0],s]));by.set('g',['g','Map','map colour capital marker pin land hex background border territory finish moon landmark dome']);by.delete('z');
  if(by.has('t'))by.set('t',['t',by.get('t')[1],by.get('t')[2]+' badge nameplate chat']);
  const o=CZ_TABS.flatMap(t=>t[2]).filter(k=>by.has(k)).map(k=>by.get(k));CZ_SECS.splice(0,CZ_SECS.length,...o);}
CZ_SLUG.g='map';CZ_SEC_SUB.g='Colour, capital and land';
Object.assign(CZ_SEC_OF,{badge:'t',card:'b',inscription:'p',territory:'g',boundary:'g',mapcol:'g',poster:'g',pin:'g',plate:'t',dome:'g'});
CZ_LB.tb=CZ_LB.tb||'the border on the map';
CZ_RESET.g=['pn','te','tb','mo'];if(CZ_RESET.b)CZ_RESET.b=CZ_RESET.b.filter(k=>k!=='pn');if(CZ_RESET.t)CZ_RESET.t=[...new Set([...CZ_RESET.t,'bg','np'])];
if(!CZ_SLUG[CZ.sec]||CZ.sec==='z'){CZ.sec='g';}CZ.tab=czTabOf(CZ.sec);
const czNarrow=()=>{try{return matchMedia('(max-width:1179px)').matches;}catch(e){return false;}};
Object.assign(CZ,{home:false,jump:false,pushed:false});

/* ── text surgery on the page as drawn, before czCut ── */
function czSecSpan(h,k){
  const m=new RegExp(`<section class="cz-sec[^"]*" id="cz-sec-${k}"[^>]*>`).exec(h);if(!m)return null;
  let d=1,t;const tag=/<\/?section\b/g;tag.lastIndex=m.index+m[0].length;while(d&&(t=tag.exec(h)))d+=t[0][1]==='/'?-1:1;if(d)return null;
  return [m.index,h.indexOf('>',t.index)+1];
}
const czInSec=(h,k,html)=>{const r=czSecSpan(h,k);if(!r||!html)return h;const e=r[1]-'</section>'.length;return h.slice(0,e)+html+h.slice(e);};
/* the end of an element that opens at i (a div), its own nested divs counted */
function czElEnd(h,i){let d=0;const tag=/<\/?div\b/g;tag.lastIndex=i;let t;while((t=tag.exec(h))){d+=t[0][1]==='/'?-1:1;if(!d)return h.indexOf('>',t.index)+1;}return -1;}
/* Finery, row by row: each starts at its heading */
function czFineryRows(body){
  const out={},parts=body.split(/(?=<h3 class="sub-h">)/).slice(1);
  for(const p of parts){
    const k=/cz-g-bg|cz-fixed/.test(p)&&/>Badge</.test(p)?'bg':/cz-g-cd/.test(p)?'cd':/cz-g-ins/.test(p)?'ins':/cz-g-te/.test(p)?'te':/cz-g-tb/.test(p)?'tb':/cz-g-np/.test(p)?'np':/cz-g-mo/.test(p)?'mo':/club-sls/.test(p)?'seals':/pre-slots|pre-name|>Design presets</.test(p)?'pre':'';
    if(k)out[k]=(out[k]||'')+p;
  }
  return out;
}
function czMapColRow(n){
  const mc=safeColor(n.mapc,'')&&ctgMcOk(n,safeColor(n.mapc,''))?safeColor(n.mapc,''):'',col=nationColor(n);
  const sw=(x,nm,how)=>`<button type="button" class="sw${mc===x?' on':''}" style="--sw:${x}" data-act="mlk-mc" data-val="${x}"${CTG_MC[x]?` data-czid="${esc(CTG_MC[x][0])}"`:''} aria-pressed="${mc===x}" aria-label="Map colour: ${esc(nm)}${how?', '+esc(how):''}" title="${esc(nm)}${how?', '+esc(how):''}"></button>`;
  let s=`<button type="button" class="chip-btn${!mc?' on':''}" data-act="mlk-mc" data-val="" aria-pressed="${!mc}">Match my flag</button>`+Object.keys(MAP_COLORS).map(x=>sw(x,MAP_COLORS[x],'')).join('');
  for(const t of tutMapcs()){if(tutMapcOk(n,t.mapc)){s+=sw(t.mapc,t.mapcN,'earned in the tutorial');continue;}const how=mapcHow(n,t);
    s+=`<button type="button" class="sw sw-lock" style="--sw:${t.mapc}" data-act="mlk-mc-lock" data-k="${esc(t.k)}" aria-label="Map colour: ${esc(t.mapcN)}, locked. ${esc(how)}" title="${esc(t.mapcN)}: ${esc(how)}">${CZ_LOCK}</button>`;}
  for(const x of Object.keys(CTG_MC)){const nm=CTG_MC[x][1],mp=mcPackOf(x),pk=mlkPack(mp),earned=typeof SHOP_FROM==='undefined'||!SHOP_FROM[mp];
    /* a colour earned outside the Shop (Par Pari's crates) says where it comes from, and shows locked until it is held */
    const how=earned&&typeof unlockHow==='function'?unlockHow(CTG_MC[x][0]):'';
    if(ctgMcOk(n,x)){s+=sw(x,nm,earned&&how?how.replace(/\.$/,'').replace(/^From /,'from '):'from the '+pk);continue;}
    if(earned&&how){s+=`<button type="button" class="sw sw-lock" style="--sw:${x}" data-act="cz-show" data-id="${esc(CTG_MC[x][0])}" data-czid="${esc(CTG_MC[x][0])}" aria-label="Map colour: ${esc(nm)}, locked. ${esc(how)}" title="${esc(nm)}: ${esc(how)}">${CZ_LOCK}</button>`;continue;}
    if(typeof shopSells==='function'&&shopSells(mp))s+=`<button type="button" class="sw sw-lock" style="--sw:${x}" data-act="mlk-shop" data-p="${esc(mp)}" data-mc="${x}" aria-label="Map colour: ${esc(nm)}, locked: in the ${esc(pk)}" title="${esc(nm)}: in the ${esc(pk)}">${CZ_LOCK}</button>`;}
  if(ctgMcOk(n,NY27_MC))s+=sw(NY27_MC,NY27_MCN,'a New Year gift');
  if(ctgMcOk(n,M100_MC))s+=sw(M100_MC,M100_MCN,'a gift for 100 nations');
  if(ctgMcOk(n,M200_MC))s+=sw(M200_MC,M200_MCN,'a gift for 200 nations');
  if(ctgMcOk(n,M300_MC))s+=sw(M300_MC,M300_MCN,'a gift for 300 nations');
  for(const [c,nm] of [[M750_MC,M750_MCN],[M750_MC2,M750_MC2N]])if(ctgMcOk(n,c))s+=sw(c,nm,'a gift for 750 nations');
  if(ctgMcOk(n,M1000_MC))s+=sw(M1000_MC,M1000_MCN,'a gift for 1,000 nations');
  const nm=mc?MAP_COLORS[mc]||(tutMapcOf(mc)||{}).mapcN||(CTG_MC[mc]||[])[1]||mcGiftName(mc)||'your chosen colour':'';
  return `<h3 class="sub-h">Colour of your land</h3><div class="mapc-prev"><span class="hexchip" style="--hx:${col}" aria-hidden="true"></span><span class="hint">${mc?`Your land is shaded in ${esc(String(nm).toLowerCase())} on the world map.`:'Your land takes its colour from your flag.'} Saved at once.</span></div><div class="mapc-row cz-mapc" role="group" aria-label="Colour of your land">${s}</div>`;
}
function czRearrange(h,n){
  /* Finery goes where each piece is seen; its Club rows go under the Studio cards */
  let club='';const zr=czSecSpan(h,'z');
  if(zr){const rows=czFineryRows(h.slice(zr[0],zr[1]));h=h.slice(0,zr[0])+h.slice(zr[1]);
    h=czInSec(h,'t',(rows.bg||'')+(rows.np||''));h=czInSec(h,'b',rows.cd||'');h=czInSec(h,'p',rows.ins||'');
    club=(rows.pre||'')+(rows.seals||'');CZ.mapRows=(rows.te||'')+(rows.tb||'')+(rows.mo||'');}
  else CZ.mapRows='';
  /* the capital's marker leaves Banner for Map */
  let pin='';{const b=czSecSpan(h,'b');if(b){const at=h.indexOf('<h3 class="sub-h">Capital on the map</h3>',b[0]);if(at>0&&at<b[1]){const g=h.indexOf('<div class="cz-grid cz-g-pn"',at),e=g>0?czElEnd(h,g):-1;
    if(e>0&&e<=b[1]){pin=h.slice(at,e);h=h.slice(0,at)+h.slice(e);h=h.replace(', and how your capital is marked on the world map.','.');}}}}
  if(!czSecSpan(h,'g')){
    const map=`<section class="cz-sec cz-map" id="cz-sec-g"><h2 class="fs-l"><span class="fs-n">I</span>Map</h2><p class="hint fs-hint">How ${esc(theName(n))} looks on the world map to every player in your region: the colour of its land, the marker on its capital, and the finish and border of its land.</p>${czMapColRow(n)}${pin}${CZ.mapRows||''}</section>`;
    const c=h.indexOf('<section class="cz-sec" id="cz-sec-c"');h=c>0?h.slice(0,c)+map+h.slice(c):h+map;}
  /* each section's numeral counts within its new group */
  const num={};for(const [,,ks] of CZ_TABS){let i=0;for(const k of ks)if(new RegExp(`id="cz-sec-${k}"`).test(h))num[k]=roman(++i);}
  h=h.replace(/(<section class="cz-sec[^"]*" id="cz-sec-(\w)"[^>]*><h2 class="fs-l"><span class="fs-n">)(\w+)(<\/span>)/g,(m,a,k,v,b)=>a+(num[k]||v)+b);
  /* the Studio cards, above the dock */
  const i=h.indexOf('<div class="cz-dock');if(i>=0)h=h.slice(0,i)+czStudios(n,club)+h.slice(i);
  return h;
}

/* ── the Studio cards ── */
const SDR_KEY=k=>'edictum.st.'+k+'.'+(myId()||'local');
function sdrLoad(k){try{const o=JSON.parse(localStorage.getItem(SDR_KEY(k))||'null');return o&&typeof o==='object'&&'d' in o&&typeof o.b==='string'?o:null;}catch(e){return null;}}
function sdrKeep(k,d,b){try{localStorage.setItem(SDR_KEY(k),JSON.stringify({d,b,t:Date.now()}));}catch(e){}}
function sdrDrop(k){try{localStorage.removeItem(SDR_KEY(k));}catch(e){}}
/* a flag draft is kept with the flag it started from (not the one flying when it was kept), marked SDR_FB: a draft kept
   before 15 December 2026 could be an older design kept as a draft of a newer flag (VIT-XAQ9R), so it no longer counts */
const SDR_FB='f2:';
const sdrBase={flag:n=>SDR_FB+fgKey(n.flag,1),arms:n=>JSON.stringify(cz(n).a||null),script:n=>JSON.stringify(n.scr||null),notes:n=>JSON.stringify([n.cur||null,n.currency||''])};
/* a draft on this device only counts while the design it started from is still the saved one */
function sdrValid(k){const n=S.nation,s=n&&sdrLoad(k);if(!s)return null;try{if(s.b===sdrBase[k](n))return s;}catch(e){}sdrDrop(k);return null;}
function sdrWaiting(k){
  try{if(k==='flag')return !!(!fsAl&&!fsPv&&S.czFlag&&czFlagDirty())||!!sdrValid('flag');if(k==='arms')return !!sdrValid('arms');if(k==='script')return !!sdrValid('script');if(k==='notes')return czCuDirty()||!!sdrValid('notes');}catch(e){}return false;
}
function sdrFlagRestore(){const n=S.nation;if(!n)return;czFlagFollow();if(S.czFlag)return;const s=sdrValid('flag');if(s&&s.d&&typeof s.d==='object'){S.czFlag=s.d;S.czFlagBase=JSON.stringify(n.flag);czFlagFollow();}}
function sdrFlagSync(){const n=S.nation;if(!n||fsAl||fsPv)return;try{if(S.czFlag&&czFlagDirty()){let b=n.flag;try{if(S.czFlagBase)b=JSON.parse(S.czFlagBase);}catch(e){}sdrKeep('flag',S.czFlag,SDR_FB+fgKey(b,1));}else sdrDrop('flag');}catch(e){}}
function czStudios(n,club){
  let note='',arms='',scr='',pt='',pp='';
  try{note=cuNoteSVG(n,cuOf(n),{mini:1});}catch(e){}
  try{arms=czArmsSVG(cz(n).a||czDefaultArms(n,1),{shield:1});}catch(e){}
  try{scr=scrLine(n,n.name,{cls:'scr-cz'});}catch(e){}
  try{pt=cvMed(ptLead(n,{cls:'cv-med-s'}));}catch(e){}
  try{pp=ppCoverSVG(n,ppDesign(n).c,{cls:'cz-stc-pp'});}catch(e){}
  const card=(k,attrs,v,name,sub)=>{const w=sdrWaiting(k);return `<button type="button" class="cz-stc cz-stc-${k}${w?' draft':''}" ${attrs}><span class="cz-stc-v" aria-hidden="true">${v}</span><span class="cz-stc-t"><span class="cz-stc-n">${name}</span><span class="cz-stc-s">${w?'<b>Draft waiting</b>':sub}</span></span></button>`;};
  return `<section class="cz-studios" id="cz-studios" aria-labelledby="cz-st-h"><div class="cz-st-hd"><h2 class="cz-st-h" id="cz-st-h">Studios</h2><p class="hint">Each part of your nation’s look, designed on one screen.</p><button type="button" class="btn ghost small cz-match" data-act="cz-match">Match my flag</button></div>
    <div class="cz-st-row">
      ${card('flag','data-fst="open"',flagSVG(n.flag,''),'Flag Studio','Pattern, colours, emblem, layers')}
      ${card('arms','data-ars="open"',arms,'Arms Studio','Shield, charges, the full achievement')}
      ${card('notes','data-cst="open"',note,'Note Studio','Banknotes and coins')}
      ${card('script','data-scs="open"',`<span class="cz-stc-scr">${scr}</span>`,'Script Studio','Your nation’s own letters')}
      ${card('portraits','data-act="pt-edit" data-v="lead"',pt,'Portraits','The leader, the cabinet, the mayors')}
      ${card('passport','data-act="cz-sec" data-v="p"',`<span class="cz-stc-ppw">${pp}</span>`,'Passport','Cover, pages and entry stamp')}
    </div>${club?`<div class="cz-club">${club}</div>`:''}</section>`;
}

/* ── Match my flag: the flag's colours carried to the arms, the banknotes, the passport and the wax seal, as one change ── */
const czRGB=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h||''));if(!m)return null;const v=parseInt(m[1],16);return [v>>16&255,v>>8&255,v&255];};
const czDist=(a,b)=>{const x=czRGB(a),y=czRGB(b);if(!x||!y)return 1e9;const r=(x[0]+y[0])/2;return (2+r/256)*(x[0]-y[0])**2+4*(x[1]-y[1])**2+(2+(255-r)/256)*(x[2]-y[2])**2;};
const czNearest=(hex,opts,skip)=>{let best=null,bd=Infinity;for(const [k,v] of opts){if(skip&&skip.includes(k))continue;const d=czDist(hex,v);if(d<bd){bd=d;best=k;}}return best;};
const LS_HEX={'ls-red':'#B3261E','ls-blue':'#1F4E99','ls-green':'#2E6B3F','ls-black':'#2A2A2A','ls-gold':'#C9A227','ls-violet':'#6A3D9A','ls-copper':'#B66A3C'};
function czMatchFlag(){
  const n0=S.nation;if(!n0||OBS)return;const cols=(Array.isArray(n0.flag&&n0.flag.c)?n0.flag.c:[]).map(c=>safeColor(c,'')).filter(Boolean);if(!cols.length)return;
  const m=clone(syncInbox(n0,Date.now())),said=[];
  czUndoPush({cz:n0.cz?clone(n0.cz):null,cur:n0.cur?clone(n0.cur):null,pp:n0.pp?clone(n0.pp):null},'the colours, before Match my flag');
  /* the arms: the nearest heraldic tinctures held */
  try{const tn=Object.keys(CZ_TINCT).filter(t=>czTnOk(t)&&!CZ_FUR[t]).map(t=>[t,CZ_TINCT[t][1]]),a=clone(cz(n0).a||czDefaultArms(n0,1));a.t=Array.isArray(a.t)?a.t.slice():['or','azure'];
    a.t[0]=czNearest(cols[0],tn)||a.t[0];a.t[1]=czNearest(cols[1]||cols[0],tn,[a.t[0]])||a.t[1];if(a.c)a.ct=czNearest(cols[2]||cols[1]||cols[0],tn,[a.t[0]])||a.ct;
    m.cz=Object.assign({},m.cz||{},{a});said.push(`arms in ${CZ_TINCT[a.t[0]][0].toLowerCase()} and ${CZ_TINCT[a.t[1]][0].toLowerCase()}`);}catch(e){}
  /* the wax seal: the nearest held colour */
  try{const held=Object.keys(LS_HEX).filter(id=>UNLOCKS[id]&&!czLocked(id)).map(id=>[id,LS_HEX[id]]),ls=czNearest(cols[0],held);if(ls){m.cz=Object.assign({},m.cz||{},{ls});said.push('a matching wax seal');}}catch(e){}
  /* the banknotes follow the flag when they keep no colours of their own */
  if(czCuDirty())said.push('banknotes left as they are (they have unsaved changes)');
  else try{if(m.cur&&m.cur.note){const nt=m.cur.note;delete nt.c1;delete nt.c2;delete nt.bkc;if(nt.ov&&typeof nt.ov==='object')for(const v of Object.values(nt.ov))if(v&&typeof v==='object'){delete v.c1;delete v.c2;}}said.push('banknotes in the flag’s colours');}catch(e){}
  /* the passport cover: the nearest colour held */
  try{const held=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k==='ppcol'&&!czLocked(id)&&UNLOCKS[id].v).map(id=>[id,UNLOCKS[id].v]),col=czNearest(cols[0],held);
    if(col){m.pp=clone(m.pp||{});m.pp.c=Object.assign({},m.pp.c||{},{col});said.push(`a ${String(UNLOCKS[col].n).toLowerCase()} passport`);}}catch(e){}
  commit(m);czVer++;render();toast(`Matched to your flag: ${list(said)}. Undo puts them back.`);
}
/* Undo also knows the map colour, the currency and the passport */
czUndo=(f=>function(){
  const e=CZ.undo[CZ.undo.length-1];if(!e||!S.nation||!('cur' in e||'pp' in e||'mapc' in e))return f.apply(this,arguments);
  CZ.undo.pop();const m=clone(S.nation);
  if('cz' in e){if(e.cz)m.cz=clone(e.cz);else delete m.cz;}
  if('cur' in e){if(e.cur)m.cur=clone(e.cur);else delete m.cur;}
  if('pp' in e){if(e.pp)m.pp=clone(e.pp);else delete m.pp;}
  if('mapc' in e){if(e.mapc)m.mapc=e.mapc;else delete m.mapc;if(S.settings)S.settings.mapc=e.mapc||'';}
  SHOP.tryOn=null;CZ.hov=null;CZ.sd=null;commit(m);czVer++;render();toast(`Undone: ${e.lb} is back as it was.`);
})(czUndo);
mlkMcSet=(f=>function(c){const was=S.nation?safeColor(S.nation.mapc,''):'';const r=f.apply(this,arguments);
  if(S.nation&&safeColor(S.nation.mapc,'')!==was){czUndoPush({mapc:was},'the map colour');if(S.view==='customise')render();}return r;})(mlkMcSet);

VIEWS_EXT.customise=(f=>function(now){
  if(S.nation)sdrFlagRestore();
  let h=f.apply(this,arguments);
  if(!S.nation||typeof h!=='string'||!h.includes('id="cz-dock"'))return h;
  try{h=czRearrange(h,S.nation);}catch(e){console.error(e);}
  try{sdrFlagSync();if(czCuDirty())sdrKeep('notes',CU.d,sdrBase.notes(S.nation));}catch(e){}
  return h;
})(VIEWS_EXT.customise);

/* ── the list of sections: a line of what is on now, and on a phone a picture ── */
function czNow(k,n){
  const c=cz(n),U=id=>id&&UNLOCKS[id]?cap1(UNLOCKS[id].n):'';
  try{switch(k){
    case 'e':{const f=n.flag||{},p=(PATTERNS[f.p]||[])[0]||'',e=f.e&&f.e!=='none'?EMBLEMS[f.e]||'':'';return [p,e&&e.toLowerCase()].filter(Boolean).join(' with ');}
    case 'a':{const a=c.a;if(!a)return 'The arms you started with';return [CZ_SHIELDS[a.s]||'',a.c&&UNLOCKS[a.c]?UNLOCKS[a.c].n.toLowerCase():''].filter(Boolean).join(' · ')+(a.on?'':' · hidden');}
    case 'y':{const s=n.scr&&n.scr.f;return [s&&SCR_FAM[s]?SCR_FAM[s]+' script':'',cz(n).sy&&cz(n).sy.hol?cz(n).sy.hol:''].filter(Boolean).join(' · ')||CZ_SEC_SUB.y;}
    case 't':return czTitle(n)?`${n.name} ${czTitle(n)}`:'No epithet';
    case 'g':{const mc=safeColor(n.mapc,'');return (mc?MAP_COLORS[mc]||(tutMapcOf(mc)||{}).mapcN||(CTG_MC[mc]||[])[1]||'Your own colour':'Matches the flag')+(c.pn?' · '+U(c.pn).toLowerCase():'');}
    case 'b':return [U(c.f),U(c.p)].filter(Boolean).join(' · ')||'Plain frame';
    case 's':return [(DS_MODES.find(d=>d[0]===dsMode(n))||[])[1]||'',U(c.st)].filter(Boolean).join(' · ');
    case 'l':return [U(c.lp),U(c.ls)].filter(Boolean).join(' · ')||CZ_SEC_SUB.l;
    case 'c':{const u=cuOf(n);return [u.nm,u.sy].filter(Boolean).join(' · ');}
    case 'p':{const d=ppDesign(n);return d&&d.c&&UNLOCKS[d.c.col]?U(d.c.col)+' cover':CZ_SEC_SUB.p;}
  }}catch(e){}
  return CZ_SEC_SUB[k]||'';
}
function czThumb(k,n){
  try{switch(k){
    case 'e':return `<span class="mflag">${flagSVG(n.flag,'')}</span>`;
    case 'a':return czArmsSVG(cz(n).a||czDefaultArms(n,1),{shield:1});
    case 'g':return `<span class="hexchip" style="--hx:${nationColor(n)}"></span>`;
    case 'c':return cuNoteSVG(n,cuOf(n),{mini:1});
    case 'r':return cvMed(ptLead(n,{cls:'cv-med-s'}));
    case 'b':return czBanner(n);
    case 'y':return scrLine(n,n.name.slice(0,4),{cls:'scr-cz'});
  }}catch(e){}
  return '';
}
czRail=(f=>function(present){
  const n=S.nation,h=f.apply(this,arguments);if(!n)return h;
  return h.replace(/(<button type="button" class="cz-go[^"]*" id="cz-go-(\w)"[^>]*>)(<span class="cz-go-l">[\s\S]*?<\/span>)/g,(m,a,k,l)=>{const t=czNow(k,n);return `${a}<span class="cz-go-th" aria-hidden="true">${czThumb(k,n)}</span><span class="cz-go-tx">${l}${t&&t!==CZ_SEC_SUB[k]?`<span class="cz-go-s">${esc(t)}</span>`:''}`;})
    .replace(/(<span class="cz-go-n" data-czn="\w"[^>]*>[\s\S]*?<\/span>)(<\/button>)/g,'$1</span>$2');
})(czRail);

/* ── on a phone: the list first, a section on its own, Back to the list ── */
czSecSet=(f=>function(){CZ.jump=true;setTimeout(()=>{CZ.jump=false;},0);return f.apply(this,arguments);})(czSecSet);
go=(f=>function(v){
  if(v==='customise'){if(CZ.jump)CZ.home=false;else if(S.view!=='customise'||(czNarrow()&&!CZ.home))CZ.home=true;}
  return f.apply(this,arguments);})(go);
uxHashView=(f=>function(h){const r=f.apply(this,arguments);if(h==='customise')CZ.home=true;else if(/^customise\/[a-z]+$/.test(h||''))CZ.home=false;return r;})(uxHashView);
czHash=(f=>function(){if(S.view!=='customise')return;if(czNarrow()&&CZ.home){try{if(location.hash!=='#customise')history.replaceState(history.state,'','#customise');}catch(e){}return;}return f.apply(this,arguments);})(czHash);
czSetSec=(f=>function(k){
  const was=CZ.home&&czNarrow()&&S.view==='customise';CZ.home=false;
  if(was&&CZ_SLUG[k]){try{history.pushState(history.state,'','#customise/'+CZ_SLUG[k]);CZ.pushed=true;}catch(e){}}
  const r=f.apply(this,arguments);if(was)window.scrollTo({top:0,left:0,behavior:'instant'});return r;})(czSetSec);
function czHomeGo(){
  if(CZ.pushed&&/^#customise\/[a-z]+$/.test(location.hash)){CZ.pushed=false;try{history.back();return;}catch(e){}}
  CZ.home=true;CZ.q='';render();czHash();window.scrollTo({top:0,left:0,behavior:'instant'});
}
extView=(f=>function(v){
  const h=f.apply(this,arguments);if(v!=='customise'||typeof h!=='string'||!h.includes('id="cz-lay"'))return h;
  return h.replace('<div class="cz-lay" id="cz-lay">',`<div class="cz-lay" id="cz-lay" data-home="${CZ.home?'1':''}">`)
    .replace('<div class="cz-main">','<div class="cz-main"><div class="cz-bar"><button type="button" class="cz-back" data-act="cz-home"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>All of Customise</button></div>');
})(extView);

/* ── each section: what in it is closest to being earned ── */
function czNearIn(k,n){
  const mine=czMine();let best=null,m=null;const rows=()=>m||(m=new Map(achState({id:myId(),n,me:true}).rows.map(q=>[q.a.id,q])));
  for(const id of Object.keys(UNLOCKS)){const u=UNLOCKS[id];if(u.src==='free'||mine.has(id)||shopIs(id))continue;
    const sec=CZ_SEC_OF[u.k]||(UNLOCK_PP_TAB[u.k]?'p':'');if(sec!==k)continue;
    let p=null;try{p=czProg(id,n,rows);}catch(e){p=null;}if(p&&p.f>0&&p.f<1&&(!best||p.f>best.f))best={id,...p};}
  return best;
}
czDom=(f=>function(){
  const r=f.apply(this,arguments);if(S.view!=='customise'||!S.nation)return r;
  const s=document.getElementById('cz-sec-'+CZ.sec);if(!s||s.dataset.lazy||s.querySelector('.cz-near1'))return r;
  let b=null;try{b=czNearIn(CZ.sec,S.nation);}catch(e){b=null;}if(!b)return r;
  const u=UNLOCKS[b.id],p=document.createElement('p');p.className='cz-near1';
  p.innerHTML=`<span class="lbl">Closest here</span> <b>${esc(cap1(u.n))}</b>, ${Math.floor(b.f*100)}% of the way${b.txt?`: ${esc(b.txt)}`:''} <button type="button" class="linkish small" data-act="cz-show" data-id="${esc(b.id)}">Show it</button>`;
  const hint=s.querySelector(':scope>.fs-hint');if(hint)hint.after(p);else{const h2=s.querySelector(':scope>h2');if(h2)h2.after(p);}
  return r;
})(czDom);

/* ── Studio drafts: each Studio's unsaved work is kept on this device until it is saved or thrown away ── */
asOpen=(f=>function(){const s=sdrValid('arms'),r=f.apply(this,arguments);if(s&&s.d&&typeof s.d==='object'){AS.d=s.d;try{asPaint();}catch(e){}toast('Your unsaved arms are back where you left them.');}return r;})(asOpen);
asPaint=(f=>function(){const r=f.apply(this,arguments);try{if(AS.on&&S.nation){if(asDirty())sdrKeep('arms',AS.d,sdrBase.arms(S.nation));else sdrDrop('arms');}}catch(e){}return r;})(asPaint);
scsOpen=(f=>function(){const s=sdrValid('script'),r=f.apply(this,arguments);if(s&&s.d&&typeof s.d==='object'){SCS.d=s.d;try{scsPaint();}catch(e){}toast('Your unsaved script is back where you left it.');}return r;})(scsOpen);
scsPaint=(f=>function(){const r=f.apply(this,arguments);try{if(SCS.on&&S.nation){if(scsDirty())sdrKeep('script',SCS.d,sdrBase.script(S.nation));else sdrDrop('script');}}catch(e){}return r;})(scsPaint);
cstOpen=(f=>function(){if(S.nation&&!CU.d){const s=sdrValid('notes');if(s&&s.d&&typeof s.d==='object')CU.d=s.d;}return f.apply(this,arguments);})(cstOpen);
cstPaint=(f=>function(){const r=f.apply(this,arguments);try{if(CST.on&&S.nation){if(czCuDirty())sdrKeep('notes',CU.d,sdrBase.notes(S.nation));else sdrDrop('notes');}}catch(e){}return r;})(cstPaint);
fsOpen=(f=>function(){sdrFlagRestore();return f.apply(this,arguments);})(fsOpen);
fsPaint=(f=>function(){const r=f.apply(this,arguments);sdrFlagSync();return r;})(fsPaint);

/* ── every Studio's bar can open the others ── */
const STU_ALL=[['flag','Flag Studio'],['arms','Arms Studio'],['notes','Note Studio'],['script','Script Studio']];
/* whether this nation may open a Studio yet (one opened by an edict is not offered before it) */
let stuHas=k=>true;
/* its own class: .cst-sw is a colour swatch (22 px square), which squeezed this label over Undo and Redo */
const stuSwitch=cur=>`<label class="cst-stsw"><span class="cz-sr">Open another Studio</span><select class="cst-swsel" data-st-sw="${cur}"><option value="">Other Studios…</option>${STU_ALL.filter(s=>s[0]!==cur&&stuHas(s[0])).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label>`;
const stuBar=(cur,h)=>typeof h==='string'?h.replace('</h2>','</h2>'+stuSwitch(cur)):h;
fsBar=(f=>function(){return stuBar('flag',f.apply(this,arguments));})(fsBar);
asBar=(f=>function(){return stuBar('arms',f.apply(this,arguments));})(asBar);
cstBar=(f=>function(){return stuBar('notes',f.apply(this,arguments));})(cstBar);
scsBar=(f=>function(){return stuBar('script',f.apply(this,arguments));})(scsBar);
function stuClose(k){try{if(k==='flag')fsClose();else if(k==='arms')asClose();else if(k==='notes')cstClose();else if(k==='script')scsClose();}catch(e){}}
function stuOpen(k){try{if(k==='flag')fsOpen();else if(k==='arms')asOpen();else if(k==='notes')cstOpen('note');else if(k==='script')scsOpen();}catch(e){}}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.stSw||!t.value||!S.nation)return;const from=t.dataset.stSw,to=t.value;
  if(!STU_ALL.some(s=>s[0]===to)||!stuHas(to))return;stuClose(from);setTimeout(()=>stuOpen(to),0);});

/* ── pencils on the own nation's page ── */
const PEN_I='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12z"/><path d="M9.5 4l2.5 2.5"/></svg>';
const czPen=(attrs,label,cls)=>`<button type="button" class="hero-pen ${cls}" ${attrs} aria-label="${esc(label)}" title="${esc(label)}">${PEN_I}</button>`;
hero=(f=>function(n){
  let h=f.apply(this,arguments);if(n!==S.nation||S.view!=='nation'||OBS||PV||typeof h!=='string')return h;
  try{
    h=h.replace(/(<div[^>]*data-vt="hero-flag"[^>]*>)/,m=>m.replace(/class="/,'class="hero-penh ')+czPen('data-act="hero-pen" data-v="flag"','Change the flag in the Flag Studio','hero-pen-flag'));
    h=h.replace(/(<div class="cz-harms">)/,'$1'+czPen('data-act="hero-pen" data-v="arms"','Change the arms in the Arms Studio','hero-pen-arms'));
    h=h.replace(/(<p class="hero-motto[^"]*"[^>]*>[\s\S]*?)(<\/p>)/,(m,a,b)=>a+czPen('data-act="cz-jump" data-to=".cz-g-m"','Change the motto’s frame in Customise','hero-pen-motto')+b);
    h=h.replace(/(<section class="hero[^"]*"[^>]*>)/,'$1'+czPen('data-act="cz-jump" data-to="#cz-sec-b"','Change the banner in Customise','hero-pen-banner'));
  }catch(e){}
  return h;
})(hero);
function czJump(to){if(!S.nation||typeof to!=='string'||!to)return;const m=/#cz-sec-(\w)/.exec(to),k=m?m[1]:to==='.cz-g-m'||to==='.cz-g-f'?'b':'';if(k)czTabFor('cz-sec-'+k);uxOpen('customise',null,to);}

/* ── the search also finds what the Studios offer ── */
function stuFinds(q){
  const w=sgFold(q).split(/\s+/).filter(Boolean);if(!w.length)return [];const hit=t=>{const s=sgFold(t);return w.every(x=>s.includes(x));};const out=[];
  const add=(st,kind,name,tab,sel,extra)=>{if(out.length<24&&hit(name+' '+kind))out.push({st,kind,name,tab,sel,...(extra||{})});};
  for(const [k,v] of Object.entries(PATTERNS))add('flag','Flag pattern',v[0],'style','#c-p-'+k);
  for(const [k,v] of Object.entries(EMBLEMS))if(k!=='none')add('flag','Emblem',v,'charges','#c-e-'+k);
  for(const [k,v] of Object.entries(CZ_SHIELDS))add('arms','Shield',v,'shield','#as-s-'+k);
  for(const [k,v] of Object.entries(CZ_DIVS))if(k!=='plain')add('arms','Division',v,'shield','#as-d-'+k);
  for(const [k,v] of Object.entries(CZ_TINCT))add('arms','Tincture',v[0],'tinct',`[data-ars="set"][data-f="t0"][data-v="${k}"]`);
  for(const [k,v] of Object.entries(SCR_FAM))add('script','Script family',v,'style',`[data-scs="set"][data-f="f"][data-v="${k}"]`);
  for(const [k,v] of Object.entries(CU_PATS))add('notes','Engraving',v,'style',`[data-f="note.pat"][data-v="${k}"]`);
  for(const [k,v] of Object.entries(CU_FXS))add('notes','Note effect',v,'fx','');
  for(const [k,v] of Object.entries(CU_BKS))add('notes','Back of the note',v,'back',`[data-v="${k}"]`);
  for(const [k,v] of Object.entries(CU_FLAV))add('notes','Note style',v.nm||k,'style',`[data-v="${k}"]`);
  for(const [k,v] of Object.entries(CU_METALS))add('notes','Coin metal',v[0],'metal',`[data-f="coin.met"][data-v="${k}"]`,{coin:1});
  for(const [k,v] of Object.entries(CU_SHAPES))add('notes','Coin shape',v,'metal',`[data-f="coin.shape"][data-v="${k}"]`,{coin:1});
  return out;
}
const STU_NAME={flag:'Flag Studio',arms:'Arms Studio',notes:'Note Studio',script:'Script Studio'};
czFilterPaint=(f=>function(){
  const r=f.apply(this,arguments);const box=document.getElementById('cz-res');if(!box||!CZ.q.trim())return r;
  const F=stuFinds(CZ.q.trim());if(!F.length)return r;
  const html=`<div class="cz-res-st"><h3 class="sub-h">In the Studios <span class="hint">${F.length}</span></h3><div class="cz-res-stl">${F.map((x,i)=>`<button type="button" class="chip-btn" data-act="st-find" data-i="${i}"><span>${esc(x.name)}</span><span class="hint">${esc(x.kind)} · ${STU_NAME[x.st]}</span></button>`).join('')}</div></div>`;
  CZ.stuFinds=F;const none=box.querySelector('.cz-res-none');if(none)none.remove();
  const hd=box.querySelector('.cz-res-secs')||box.querySelector('.cz-res-hd');if(hd)hd.insertAdjacentHTML('afterend',html);else box.insertAdjacentHTML('afterbegin',html);
  return r;
})(czFilterPaint);
function stuFindGo(x){
  if(!x)return;const pulse=root=>{if(!x.sel)return;setTimeout(()=>{const el=document.querySelector(root+' '+x.sel);if(el){el.scrollIntoView({block:'center'});el.classList.add('cz-pulse');setTimeout(()=>el.classList.remove('cz-pulse'),2400);}},60);};
  if(x.st==='flag'){FS.tab=x.tab;fsOpen();pulse('#fg-st');}
  else if(x.st==='arms'){AS.tab=x.tab;asOpen();pulse('#ar-st');}
  else if(x.st==='script'){SCS.tab=x.tab;scsOpen();pulse('#sc-st');}
  else if(x.st==='notes'){if(x.coin)CST.ctab=x.tab;else CST.tab=x.tab;cstOpen(x.coin?'coin':'note');pulse('#cu-st');}
}

/* ── the controls ── */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='cz-home')czHomeGo();
  else if(a==='cz-match')czMatchFlag();
  else if(a==='hero-pen'){e.preventDefault();if(el.dataset.v==='flag')fsOpen();else if(el.dataset.v==='arms')asOpen();}
  else if(a==='cz-jump'){e.preventDefault();e.stopPropagation();czJump(el.dataset.to);}
  else if(a==='st-find'){const x=(CZ.stuFinds||[])[+el.dataset.i];stuFindGo(x);}
  else if(a==='sg-mapc-cz'){czTabFor('cz-sec-g');uxOpen('customise',null,'#cz-sec-g');}
});
/* links that sent a map colour to Settings now open Customise › Map */
czShow=(f=>function(id){const u=czU(id);if(u&&u.k==='mapcol'){czTabFor('cz-sec-g');uxOpen('customise',null,'#cz-sec-g');return;}return f.apply(this,arguments);})(czShow);
{const e=UX_SETTINGS.find(x=>x.v==='focus:set-mapc');if(e)Object.assign(e,{l:'Map colour (Customise › Map)',view:'customise',target:'#cz-sec-g',setup:()=>czSecSet('g')});
  const z=UX_SETTINGS.find(x=>x.v==='focus:cz-sec-z');if(z)Object.assign(z,{l:'Map: colour, capital marker and land',target:'#cz-sec-g',setup:()=>czSecSet('g')});}
UX_SETTINGS.push({v:'focus:cz-studios',l:'Studios: flag, arms, notes, script',g:'Customise',words:'studio studios flag arms banknote note coin script portrait passport design designer',view:'customise',target:'#cz-studios'},
  {v:'focus:cz-match',l:'Match my flag',g:'Customise',words:'match my flag colours colors same colours harmonise',view:'customise',target:'#cz-studios .cz-match'});
/* Settings › Your nation: the map colour now lives in Customise › Map */
sgArrange=(f=>function(R,n){f.apply(this,arguments);const mc=R.querySelector('#set-mapc');if(!mc)return;
  mc.innerHTML=`<legend class="sg-ch">Map colour</legend><p class="hint">Your land’s colour on the map is chosen in Customise › Map, with your capital’s marker and the finish of your land. It is saved at once there.</p><p><button type="button" class="btn ghost small" data-act="sg-mapc-cz">Open Customise › Map</button></p>`;})(sgArrange);
for(const [k,v] of Object.entries({'Symbols of state':'Symboles de l’État','Places and people':'Lieux et personnes','Your pages':'Vos pages','Paperwork':'Papiers officiels','Studios':'Ateliers',
  'Match my flag':'Assortir à mon drapeau','All of Customise':'Toute la personnalisation','Draft waiting':'Brouillon en attente','Other Studios…':'Autres ateliers…','Closest here':'Le plus proche ici',
  'In the Studios':'Dans les ateliers','Colour of your land':'Couleur de votre territoire','Open Customise › Map':'Ouvrir Personnaliser › Carte'}))if(!(k in FR_UI))FR_UI[k]=v;

/* ───────── Christmas on Willow Street: The Twenty-Five Lights (xmas-2026) ─────────
   A seasonal story beside the edicts, never in them. From 1 to 25 December 2026 one letter arrives each day at 00:00 UTC
   (XM_EV, xmAt); every letter that has arrived can be opened at once, in order, until the calendar closes at 00:00 UTC on
   7 January 2027, and stays to be read after that. A vague note comes first, on 30 November (letter 0, the prequel), and
   any answer to it is worth XM_LAND land credits. Each of the twenty-five has three answers; each answer brings its own
   keepsake for the Museum's Christmas case and a small bundle of materials (even above the storage limit, like the
   milestone gifts: xsMax), and letters 5, 10, 15, 20, 24 and 25 add pieces for Customise for everyone who answers.
   The answers are the record: n.xm {id, c: [{id: letter, o: answer, t: when, f: the government it was addressed to}]},
   in the shared half, so other players' games see the Customise pieces and the land credits they earn, and so the
   server's permit (functions/xmas-rules.js) can hold every new answer to its date, its order and its three answers by the
   server's own clock. Nothing here touches the edict desk, its timers, Mara's regular letters (n.ws, read only to greet
   a player who knows her) or the count of enacted edicts.
   XM_STORY is a content catalogue (scripts/split-content.mjs keeps its text with the edicts'). Its text uses Mara's
   [[condition|yes|no]] (xmDsl) and {placeholders} (xmFill). Conditions: an earlier answer (key:id, key:a/b), K (the
   player knows Mara from her letters), G (the lamp she calls Gerald), B (her bakery is open), T (Tomas works there),
   f:<family>, with ! and &. */
const XM_STORY={
/* how each family of government is addressed, and the three voices that answer (the Willow Street letters' own) */
fam:{
 rep:{to:'Dear Senators,',house:'the Senate',seal:'the Senate’s seal',bldg:'the Senate House',W:'Senator Imelda Fettle',P:'Senator Rosalind Nettleship',O:'Clerk of Correspondence Percival Cutteridge',body:'Senate',msgr:'the Senate’s own messenger',depot:'the public works depot'},
 crn:{to:'To the Crown,',house:'the Palace',seal:'the royal seal',bldg:'the Palace',W:'Private Secretary Harriet Fenwicke',P:'Keeper of the Privy Purse Edgar Inchbald',O:'Comptroller of the Household Sir Lionel Blandish',body:'Crown',msgr:'a royal messenger in livery',depot:'the Royal Mews'},
 imp:{to:'Most Excellent Imperial Council,',house:'the Imperial Council',seal:'the imperial eagle',bldg:'the Imperial Palace',W:'Under-Secretary for Petitions Agatha Bottrell',P:'Count Leopold Westmacott',O:'District Prefect Hugo Bastable',body:'Imperial Council',msgr:'an imperial courier on a grey horse',depot:'the Imperial Corps of Engineers'},
 sul:{to:'Honoured members of the Divan,',house:'the Divan',seal:'the seal of the Divan',bldg:'the Gate of the Divan',W:'Councillor Leonie Kemble',P:'Lucan Corless',O:'Osbert Gedge',body:'Divan',msgr:'a messenger of the Divan',depot:'the Divan’s granary'},
 the:{to:'Dear Members of the Holy Synod,',house:'the Holy Synod',seal:'the Synod’s seal',bldg:'the Cathedral',W:'Canon Hilary Merridew',P:'Elder Martha Loveridge',O:'Archdeacon Septimus Dainty',body:'Holy Synod',msgr:'a deacon of the Synod',depot:'the Synod’s almonry'},
 peo:{to:'Dear Comrade Delegates,',house:'the People’s Congress',seal:'the stamp of the People’s Congress',bldg:'the Hall of the People',W:'Delegate Vera Oakshott',P:'Arthur Tunnicliffe',O:'Secretary Norman Gribble',body:'People’s Congress',msgr:'a delegate of the People’s Congress',depot:'the People’s Bread Fleet'},
 col:{to:'To the Governor in Council,',house:'the Governor’s Council',seal:'the Governor’s seal',bldg:'Government House',W:'Councillor Hester Lamplugh',P:'Financial Secretary Edwin Raikes',O:'Principal Secretary Ambrose Satterthwaite',body:'Governor’s Council',msgr:'the Governor’s aide-de-camp',depot:'the Public Works Department'},
 bor:{to:'Dear Councillors,',house:'the Borough Council',seal:'the Borough crest',bldg:'the Town Hall',W:'Councillor Hilda Hazeldine, who represents Willow Street',P:'Councillor Doris Treadwell',O:'Conservation Officer Barnaby Scattergood',body:'Borough Council',msgr:'the Mayor, in the chain',depot:'the Borough depot'}},
/* the note before the first letter (30 November): it says as little as it can */
pre:{t:'A Note Under the Door',
 q:['[[K|You know my handwriting by now.|My name is Mara Bell, of number fourteen, Willow Street. You do not know me yet.]] This is a short note, because I am not supposed to be writing it until tomorrow.',
  'Something is being planned on Willow Street, and I have promised to say nothing about it. Ada has borrowed my tape measure and is going from door to door. The committee has ordered a great deal of paper. At number nine, the light went off early again.',
  'I will write properly in the morning. Until then, could {H} keep a little room on its desk?'],
 o:[
 {id:'room',by:'W',a:'Tell her we will keep the room',b:'Whatever it is, a street that plans in secret is a street that cares about something.',r:'Mara Bell answers on the back of an envelope: Thank you. Tomorrow, then. The envelope smells faintly of cinnamon.',fx:'{H} is keeping a little room on its desk for Willow Street'},
 {id:'ask',by:'P',a:'Ask her, gently, what is being planned',b:'It is our job to know things. It is also our job to know when not to.',r:'Mara Bell replies with one word, underlined twice: Tomorrow. Ada has added a drawing of a window, which may or may not be a clue.',fx:'{H} has asked Willow Street what it is planning, and been told: tomorrow'},
 {id:'file',by:'O',a:'Open a file',b:'Reference W/0, Willow Street, Matters Pending. Every great undertaking begins with an empty folder.',r:'File W/0 is opened, labelled and placed on top of the pile, where it stays empty for exactly one night.',fx:'{H} has opened file W/0, Willow Street, Matters Pending'}]},
/* the twenty-five: t title, k what the answer is remembered as, q the letter, o the three answers ({W} {P} {O} speak,
   a the first words, b the rest, r what came of it, fx the ruling as recorded, k [keepsake, icon, words], g materials,
   x a flag emblem as well, v a family's own words); cz the pieces for Customise for everyone who answers; from 'ada' */
ch:[
{t:'The Cancellation Notice',k:'org',
 q:['[[K|You know me already: Mara Bell, of number fourteen, Willow Street|My name is Mara Bell. I live at number fourteen, Willow Street, with my daughter Ada, who is nine and has opinions]][[G|, under the lamp Ada named Gerald]]. I am writing about Christmas, which has been cancelled.',
  'Not all of Christmas, to be fair to the Willow Street Festivities Committee: only ours. The decorations have vanished from the school store, {OVEN} has started making a noise like a tractor, and the committee has spent its entire budget printing the cancellation notices. There are two hundred of them. They are embossed.',
  'Ada read hers at breakfast and announced that Willow Street will have twenty-five lit windows by Christmas Day, one for every day until then. She asked me to write to {H} first, because {H} has the most windows.'],
 o:[
 {id:'state',by:'W',a:'Sponsor it properly',b:'{HC} pays for the lights, the tree and the biscuits, and puts its name on a very small plaque. Christmas should not depend on a committee’s printing budget.',r:'A cheque reaches number fourteen before lunch, sealed with {SEAL}. The committee calls it irregular. Ada calls it a start, and draws window number one on the back of a cancellation notice.',fx:'{H} sponsors Christmas on Willow Street',k:['The Patron’s Plaque','plaque','A very small brass plaque. It says who paid, in very small letters.'],g:{goods:2,food:10}},
 {id:'street',by:'P',a:'Give the street a tin, a list and our blessing',b:'Neighbours who organise their own Christmas will organise the rest of the year afterwards, and that is no bad thing.',r:'Mara Bell knocks on thirty doors with a biscuit tin. It comes back heavy with coins, buttons, one foreign banknote and, from number nine, a folded note that says only: Good luck.',fx:'Willow Street organises its own Christmas, with a tin and a list',k:['The Collection Tin','box','Coins, buttons, one foreign banknote and a note from number nine.'],g:{food:30}},
 {id:'cttee',by:'O',a:'Establish the Extraordinary Commission for the Restoration of Christmas on Willow Street',b:'With a seal, a letterhead and Miss Ada Bell as Secretary. Only a more official committee can uncancel what a committee has cancelled.',r:'The Commission meets at Ada’s kitchen table. Its first minute reverses the cancellation and its second orders biscuits. Its seal is half a potato, carved by the Secretary, and {H} recognises it in writing.',fx:'an Extraordinary Commission, Secretary Ada Bell, has uncancelled Christmas on Willow Street',k:['The Potato Seal','seal','Half a potato, carved by the Secretary. Recognised in writing.'],g:{timber:20}}]},

{t:'A Box in the Attic',k:'box',
 q:['The decorations were not stolen after all. {TOMAS} found them in the attic of the school hall, behind the nativity donkey, in a box labelled in very neat capitals on an old post-office sorting slip: WILLOW ST. CHRISTMAS. DO NOT THROW AWAY. A.R., No. 9.',
  'Inside are paper chains gone soft with age, forty glass baubles (eleven unbroken) and what the committee calls the historical collection: a commemorative plate from every Christmas since 1974, the minutes of every meeting, bound, and a stuffed owl in a paper crown that nobody will admit to.',
  'Ada wants to know what we should do with it.[[org:cttee| As Secretary of the Commission, she would like the answer in writing.]][[org:state| She points out that it is now, technically, {H}’s box.]][[org:street| The street’s tin will run to glue, string or a glass case, but not to all three.]]'],
 o:[
 {id:'restore',by:'W',a:'Mend what can be mended',b:'Glue the chains, rehang the eleven baubles and let the street see the decorations it saw fifty years ago. Old things that survive deserve a turn.',r:'Ada spends a weekend with glue and patience. The eleven baubles go up on the first lamp-post, and four people stop in the street to say they remember them. One of them is crying, and says it is the cold.',fx:'the old decorations of Willow Street have been mended and hung',k:['The Eleventh Bauble','bauble','Glass, fifty years old, glued once and lovingly.'],g:{timber:10,iron:5}},
 {id:'new',by:'P',a:'Make new ones together, in the school hall',b:'Old decorations remind people of Christmas. New ones remind them of each other.',r:'Sixty people turn up with scissors. The new paper chain is four hundred metres long and goes round the street twice, and the old one is folded carefully back into its box.',fx:'Willow Street has made four hundred metres of new paper chain',k:['A Metre of the New Chain','chain','One metre of four hundred, signed by whoever cut it.'],g:{timber:20}},
 {id:'exhibit',by:'O',a:'Exhibit the historical collection',b:'Fifty years of commemorative plates is heritage, the minutes are a primary source, and the owl is clearly important to someone.',r:'The exhibition opens in the school corridor. Visitors are moved by the plates and unsettled by the owl, which Ada names Councillor Hoot and seats at the end of every meeting.',fx:'the historical collection of Willow Street is on display, owl included',k:['Councillor Hoot’s Crown','crown','Paper, slightly chewed. The owl kept his seat.'],g:{goods:2,food:10}}]},

{t:'The Tree Application',k:'tree',
 q:['Ada would like a Christmas tree, and has filled in the application form herself. It is eleven pages long. Question seven asks for the intended height of the tree, and she has written “tall”. Question nine asks for its purpose, and she has written “Christmas”, and underlined it.',
  '[[org:state|As {H} is paying, the form has come to {H}.]][[org:cttee|The Commission approved the application unanimously and forwards it to {H} “for the tree part”.]][[org:street|The street’s tin could buy a tree, but not the permit to stand one up.]] [[box:restore|The eleven old baubles need somewhere to hang.]][[box:new|There are four hundred metres of paper chain looking for something to go round.]][[box:exhibit|Councillor Hoot would like to see the tree from the exhibition window.]]'],
 o:[
 {id:'grand',by:'W',a:'A grand public tree in the square, fourteen metres, delivered by lorry',b:'If Willow Street is going to have a Christmas, it should be visible from the next street, and the one after that.',r:'The lorry needs three attempts to reverse into the square. The tree goes up to applause and stays up to more, and Ada measures it with a ball of string: tall, as requested.',fx:'a fourteen-metre tree stands in the square at the end of Willow Street',k:['The Application, Page Seven','paper','Intended height: “tall”.'],g:{oil:7}},
 {id:'court',by:'P',a:'A living tree in a tub, in the courtyard behind number twelve',b:'Plant it in the park in spring, and the street will have a tree that remembers this Christmas for sixty years.',r:'The tree is small, alive and slightly offended at being moved. Ada waters it every morning before school and reads it the newspaper, which she says is good for the roots.',fx:'a living tree stands in the courtyard of number twelve, to be planted in spring',k:['The Courtyard Watering Can','can','Used every morning before school.'],g:{food:30}},
 {id:'door',by:'O',a:'Issue a doorstep tree to every front door',b:'Thirty trees, one per household, each with its own small certificate. Equality of tree is a principle.',r:'Thirty small trees appear on thirty doorsteps. The one at number nine is taken in every night and put out again every morning, without a word, which Ada counts as taking part.',fx:'every front door on Willow Street has its own small certified tree',k:['Doorstep Tree Certificate No. 9','paper','Issued to number nine. Taken in every night.'],g:{timber:20}}]},

{t:'Ada’s Twenty-Five Windows',k:'win',
 q:['Ada has made a list of the twenty-five windows. She asked twenty-five households, and twenty-four said yes. Number nine has not answered, and she has written him down in pencil, “in case”.',
  'The windows have to match, Ada says, or it is just a street with some lights on. She has three proposals, and she has asked {H} to choose, because the street would argue about it until Easter. [[tree:grand|Whatever we choose must be visible from the top of the tree, which she has not yet been allowed to climb.]][[tree:court|She would like the courtyard tree to be able to see them.]][[tree:door|She says the windows should match the doorstep trees, “so it looks planned”.]]'],
 o:[
 {id:'star',by:'P',a:'Paper stars, one in every window',b:'Cut them at the kitchen table, everybody together. Four hundred stars is a lot of evenings, and the evenings are the point.',r:'Ada cuts most of the four hundred herself and gets a blister shaped like a star. At dusk the windows look as if the sky has come down to see the street.',fx:'every lit window on Willow Street has a paper star',k:['Star Number Four Hundred','star','The last one Ada cut, the night of the blister.'],g:{goods:2,food:10}},
 {id:'candle',by:'O',a:'Electric candles, inspected by the fire brigade',b:'Each one tested, labelled and switched on at dusk by a timer, so that nobody leaves a real flame by the curtains.',r:'The fire brigade inspects all twenty-five windows and stays for tea at four of them. At six o’clock every candle on the street comes on at once, and somebody cheers.',fx:'every lit window on Willow Street has an electric candle, inspected',k:['The Inspected Candle','candle','Tested, labelled and switched on by a timer.'],g:{oil:7}},
 {id:'paint',by:'W',a:'Paint a winter scene on every window',b:'Let every house paint its own. They will not match, and that is how you will know they belong to people.',r:'Ada paints {LAMP} on her window, with a face and a scarf. No two scenes match, and the street looks like a gallery that has been snowed on.',fx:'every lit window on Willow Street has a painted winter scene',k:['Ada’s Painted Pane','pane','A lamp-post with a face and a scarf.'],g:{food:15,timber:10}}]},

{t:'The Bakery Petition',k:'bake',cz:['e-gingerstar'],
 q:['[[B|Willow Street has presented my own bakery with a petition, which is a strange thing to receive across your own counter. It has two hundred and twelve signatures and asks for Christmas baking “in quantity”.|Willow Street has presented me with a petition. It has two hundred and twelve signatures and asks me to do the street’s Christmas baking “in quantity”, which is flattering, since mine is the oven that sounds like a tractor.]]',
  'Tomas has looked at the oven and says it will do one thing well before Christmas, perhaps two, but not three. The street cannot agree which.'],
 o:[
 {id:'bread',by:'W',a:'Christmas bread, plaited, enough for every table',b:'Bread is what people come back for. A plait for every house, and the recipe written down this time.',r:'The Willow Street plait is golden, enormous and slightly lopsided on the left, [[B|like everything from that oven|which Tomas blames on the oven]]. Two hundred and twelve loaves go out in two days.',fx:'Willow Street bakes a plaited Christmas loaf for every table',k:['The Willow Street Plait','loaf','Golden, enormous, lopsided on the left.'],g:{food:30}},
 {id:'biscuit',by:'P',a:'Spiced biscuits, stamped with every house number',b:'A biscuit for every door, so that nobody can say the street forgot them.',r:'Tomas carves thirty stamps from an old chopping board, and every house gets biscuits with its own number on. Number nine’s are left on his step, and the tin comes back empty.',fx:'every house on Willow Street has biscuits stamped with its own number',k:['Biscuit Stamp No. 14','biscuit','Carved from an old chopping board.'],g:{goods:2,food:10}},
 {id:'ginger',by:'O',a:'A gingerbread model of {BLDG}',b:'At one-twentieth scale, with icing windows. It will be ambitious, structurally unwise and talked about for years.',r:'The gingerbread {BLDGN} takes four days and a scaffold of chopsticks. On the fifth day one wing collapses, and is declared a ruin of historic interest.',fx:'a gingerbread {BLDGN} stands, mostly, on Willow Street',k:['The Gingerbread Ruin','house','One wing of the gingerbread {BLDGN}, of historic interest.'],g:{timber:10,iron:5}}]},

{t:'An Unsigned Letter',k:'clue6',
 q:['This one is not from me. It was left, unsealed, in the box where the street posts its ideas for Christmas, addressed “To the Government, please”. I have copied it out exactly:',
  '“Dear Government. For Christmas please can you find the parcel that never came. It was posted a long time ago and it has a star in it. It is not for me. Thank you.”',
  'It is written in pencil on the back of an old post-office sorting slip, like the label on the decorations box, and it is not signed. I would like to know who wrote it, and so, I think, would you.'],
 o:[
 {id:'post',by:'O',a:'Ask the Post Office',b:'Every letter leaves a trail, and every trail ends in a form.',r:'The Post Office confirms that slips of that kind were last printed in 1986, and that the only person known to keep a supply retired from the night shift at the central sorting office. It does not give a name. It does give a form.',fx:'the Post Office has traced the paper, if not the writer',k:['A 1986 Sorting Slip','paper','The kind the Post Office stopped printing.'],g:{iron:9}},
 {id:'school',by:'W',a:'Ask the school, gently',b:'That is a child’s pencil and a child’s spelling. Children ask for presents for other people more often than we give them credit for.',r:'The headteacher looks at the handwriting for a long time, says nothing, and asks whether the government would like a biscuit. The government would.',fx:'the headteacher recognised the handwriting, and kept the secret',k:['The Headteacher’s Biscuit','biscuit','Offered instead of an answer. Accepted.'],g:{food:30}},
 {id:'nbr',by:'P',a:'Ask the neighbours',b:'Somebody on that street still keeps a drawer full of old sorting slips, and the street will know who.',r:'The neighbours agree on one thing: only one house on Willow Street has a drawer full of sorting slips, and nobody has been inside it for years. Nobody says which house, and everybody looks at the same door.',fx:'the neighbours know whose drawer the paper came from, and will not say',k:['The Street’s Best Guess','paper','Thirty neighbours, one door, nobody saying which.'],g:{timber:20}}]},

{t:'The Lights Go Out',k:'light',
 q:['On Monday evening every streetlight on Willow Street went out at once[[G|, Gerald included]]. The lighting department says the fault is in a cable under the market square, and that the market square is booked until January.',
  '[[win:star|The paper stars still show in the windows, from inside.]][[win:candle|Our electric candles are still lit, so the street looks like a cake in a power cut.]][[win:paint|Nobody can see the painted windows in the dark, which several people say is a relief.]]',
  'Ada walks home from school at half past four, when it is already dark. I would like her to be able to see the pavement.[[K| I have written that sentence to you before.]]'],
 o:[
 {id:'repair',by:'W',a:'Send the electricians tonight',b:'Dig up the square if we must. A street getting ready for Christmas in the dark is a street being told that it does not matter.',r:'The electricians work through the night under a borrowed floodlight. By morning every lamp is lit[[G|, Gerald first]], and the square has a neat new scar that the market will cover.',fx:'the streetlights of Willow Street were mended overnight',k:['The Spare Bulb','bulb','Kept in case. Not needed, yet.'],g:{iron:9}},
 {id:'lantern',by:'P',a:'Give every door a tin lantern',b:'Until the cable is mended, let the street light itself. People who carry a lantern stop to talk.',r:'Two hundred tin lanterns go out, one for every door. For a week Willow Street glows from the pavement up. Number nine’s lantern stays on his step, unlit, but he does not send it back.',fx:'every door on Willow Street has a tin lantern',k:['A Tin Lantern','lantern','One of two hundred. One stayed unlit on a step.'],g:{iron:5,oil:4}},
 {id:'candle',by:'O',a:'Declare a candlelit evening at {BAKERYQ}',b:'If the street must sit in the dark, it may as well sit in the dark together, with something warm.',r:'Forty people squeeze into {BAKERYQ} by candlelight, and {BAKE} runs out by eight. Nobody can see well enough to complain about anything, and nobody does.',fx:'Willow Street spent its dark evening together, by candlelight',k:['The Candlelit Receipt','candle','Forty people, one evening, everything eaten by eight.'],g:{food:30}}]},

{t:'The Unlicensed Snowman',k:'snow',
 q:['It snowed on Sunday, and on Monday there was a snowman outside number seven. He is two metres tall, wears the committee chairman’s scarf, and has no permit of any kind.',
  'The committee has written to say that he obstructs the pavement. Ada has written to say that he does not obstruct anything; he stands. Both letters are enclosed. [[light:repair|He stands under a freshly mended lamp, which shows him off.]][[light:lantern|Somebody has hung a tin lantern from his arm.]][[light:candle|He was built by the people leaving the candlelit evening, which explains the carrot.]]'],
 o:[
 {id:'permit',by:'O',a:'Debate his permit properly',b:'A motion, a seconder and a vote. The Senate has passed less important things before lunch.',r:'The motion passes on a show of mittens, 58 to 3. The snowman receives Permit No. 1, laminated, and Ada pins it to his scarf.',fx:'the snowman outside number seven stands with full permission',k:['Snowman Permit No. 1','stamp','Laminated against the weather.'],g:{goods:2,food:10},
  v:{crn:{a:'Grant him royal patronage',b:'By Appointment to the Crown, Snowman. It costs the Palace nothing, and he will not let it go to his head.',r:'The warrant arrives on cream card under a red seal. The snowman stands a little straighter, which the weather service puts down to frost.',kn:'The Snowman’s Royal Warrant'},
   imp:{a:'Issue him an imperial licence to stand',b:'Stamped, countersigned and bearing the eagle. In an empire even the snow should know whose it is.',r:'The licence has an eagle on it larger than the snowman’s head. Ada tapes it to his chest, where it looks like a medal.',kn:'The Snowman’s Imperial Licence'},
   sul:{a:'Grant him a firman to stand at the gate of number seven',b:'The Divan has granted firmans to merchants, poets and one camel. A snowman is within precedent.',r:'The firman is read aloud at the gate of number seven, which is a garden gate, to an audience of nine and a dog.',kn:'The Snowman’s Firman'},
   the:{a:'Bless him, and permit him',b:'It is the season of light. He may stand in it, with a blessing and a small permit for the pavement.',r:'The snowman is blessed with a careful, small amount of water, which freezes at once and is taken as a sign.',kn:'The Snowman’s Blessing'},
   peo:{a:'Register him as a worker of the street',b:'He works outdoors in all weathers for no pay. He is clearly one of us, and he should have a card.',r:'The snowman receives a worker’s card and a ration of carrots, and is elected unopposed to the street committee, where he abstains on everything.',kn:'The Snowman’s Worker’s Card'},
   col:{a:'Licence him under the Governor’s hand',b:'Forward the papers tonight and the Governor will sign them with the breakfast post.',r:'The licence comes back with the breakfast post, signed, with a note in the margin: “Splendid fellow.”',kn:'The Snowman’s Licence'},
   bor:{a:'Put his permit on the agenda',b:'Any Other Business, Thursday. The Borough Council will approve anything if it is the last item before the biscuits.',r:'The permit is granted under Any Other Business, subject to conditions, the main condition being January.'}}},
 {id:'art',by:'P',a:'Declare him public art',b:'Then he cannot be an obstruction. He is an installation, and installations are encouraged.',r:'The snowman gets a plinth, a plaque and a small queue. The art critic of the Dispatch calls him “bold, temporary, a comment on permanence”, and he does not reply.',fx:'the snowman outside number seven is public art, on a plinth',k:['The Plinth Plaque','plaque','“Untitled (Snowman), 2026. Snow, coal, carrot.”'],g:{timber:20}},
 {id:'insp',by:'W',a:'Appoint him Honorary Winter Inspector',b:'Somebody should inspect the winter. He is already outside, and he does not feel the cold.',r:'The Honorary Winter Inspector receives a peaked cap, a clipboard and the right to inspect any weather on Willow Street. Ada writes his first report for him: “Snow: yes.”',fx:'the snowman outside number seven is Honorary Winter Inspector',k:['The Inspector’s Cap','cap','Peaked, regulation, slightly damp.'],g:{food:30}}]},

{t:'The Market Square',k:'mkt',
 q:['The square at the end of the street has room for twelve stalls, and forty people want one. [[tree:grand|Two of the twelve are behind the tree.]][[tree:court|The tree is in the courtyard, so the whole square is free.]][[tree:door|The doorstep trees have been carried out to line it, which makes it look like a forest that has queued.]]',
  'The committee would like a decision by Friday, so that it can object to it by Monday. [[snow:permit|The snowman, as a permitted structure, has asked for a pitch of his own.]][[snow:art|The snowman has been moved to the centre as a sculpture, which costs one stall.]][[snow:insp|The Honorary Winter Inspector has inspected the square and found it “snowy”.]]'],
 o:[
 {id:'craft',by:'P',a:'Give the stalls to people who make things',b:'Knitters, carvers, the man who makes birdhouses from old drawers. Things you cannot buy anywhere else.',r:'The craft market sells out of knitted baubles by noon and birdhouses by two. The man who makes them from old drawers takes orders for March.',fx:'the Willow Street market is a craft market',k:['A Knitted Bauble','bauble','Sold out by noon. You got one.'],g:{goods:2,food:10}},
 {id:'food',by:'W',a:'Give the stalls to food',b:'Chestnuts, soup, hot cider and {BAKES}. In December a market is somewhere to get warm.',r:'The square smells of chestnuts for a fortnight. A soup stall run by three grandmothers takes no money and somehow makes more than the others.',fx:'the Willow Street market is a food market',k:['The Chestnut Bag','bag','Still warm, somehow.'],g:{food:30}},
 {id:'kids',by:'O',a:'Give the square to the children',b:'A carousel, a post office for letters to whoever children write to, and nobody over twelve in charge of anything.',r:'The carousel is hand-cranked by volunteers in shifts. The children’s post office receives four hundred letters in its first week, one of them, in pencil, addressed to the government.',fx:'the Willow Street market belongs to the children',k:['A Carousel Ticket','ticket','Valid for one turn, cranked by hand.'],g:{timber:20}}]},

{t:'One Chair Too Few',k:'chair',cz:['ps-bauble'],
 q:['At last night’s planning meeting in the school hall we had one chair too few. The person without one was Mrs Yewande Okoro-Lind, who moved into number seventeen in October with her son Felix, and whom nobody had introduced to anybody. That is our fault, not hers.',
  'She stood at the back for an hour and volunteered for everything, including two things nobody had suggested yet. Felix is in Ada’s class and has already been put in charge of string. [[mkt:craft|She knits, it turns out, faster than the craft stall can sell.]][[mkt:food|She brought soup to the market on Saturday, and it was the soup the grandmothers asked about.]][[mkt:kids|She ran the children’s post office for an afternoon and answered eleven letters in four languages.]]',
  'I would like her to know she is welcome, and I would like it to be more than a chair.'],
 o:[
 {id:'chair',by:'P',a:'Have Tomas make her a chair, with her name carved on the back',b:'A seat that is hers, at every meeting from now on. Belonging is a piece of furniture.',r:'Tomas makes the chair from an old door. Mrs Okoro-Lind sits in it at the next meeting and is elected treasurer before she can stand up again.',fx:'Mrs Okoro-Lind of number seventeen has a chair of her own',k:['The Chair from an Old Door','chair','Made by Tomas. Her name is on the back.'],g:{timber:20}},
 {id:'dish',by:'W',a:'Ask her to bring a dish from home, and serve it first',b:'Every street’s Christmas began as somebody else’s. Let hers be part of ours.',r:'She brings jollof rice in a pot the size of a drum and a tray of cardamom buns, one from each grandmother. Both go first, as promised, and both go fast. Ada writes the recipes on a card.',fx:'Mrs Okoro-Lind’s cooking opens the street’s Christmas',k:['The Recipe Card from Number Seventeen','paper','In Ada’s best handwriting, with two corrections.'],g:{food:30}},
 {id:'count',by:'O',a:'Appoint her Official Counter of the Lights',b:'Every project needs one person who knows the number. She will be on every doorstep by Christmas, and every doorstep will know her.',r:'Mrs Okoro-Lind takes the job with a clipboard and a clicker. By Sunday she has met every household on the street and knows which ones have cats.',fx:'Mrs Okoro-Lind is Official Counter of the Lights',k:['The Counter’s Clicker','badge','Clicked twenty-five times, then twice more to be sure.'],g:{iron:9}}]},

{t:'The Great Wrapping Shortage',k:'wrap',
 q:['Willow Street has run out of wrapping paper. So has the shop on the corner, and the shop after that has started selling brown paper at prices Ada calls criminal.',
  '[[chair:count|Mrs Okoro-Lind has counted the presents still to wrap: three hundred and eleven.|There are, by Ada’s count, three hundred and eleven presents still to wrap.]] Ada says she knows a neighbour with a drawer full of old sorting slips, but that she is not allowed to say who.'],
 o:[
 {id:'paper',by:'P',a:'Wrap them in newspaper',b:'The Dispatch prints forty pages a day, and most of it is better used on the outside of a present.',r:'Every present on Willow Street is wrapped in the Dispatch. One child unwraps a bicycle pump and spends Christmas morning reading about drainage.',fx:'Willow Street wrapped its Christmas in the Dispatch',k:['The Christmas Dispatch, Folded','paper','Read on the outside of a bicycle pump.'],g:{timber:20}},
 {id:'cloth',by:'W',a:'Use cloth, and hand it back',b:'Tea towels, scarves, old curtains. Wrap the present, keep the cloth, wrap something else next year.',r:'The street wraps in tea towels and curtains. The cloth goes round the street three times by Christmas, and somebody receives their own scarf back, around a jar of jam.',fx:'Willow Street wraps its presents in cloth that comes back',k:['The Travelling Tea Towel','cloth','Round the street three times by Christmas.'],g:{goods:2,food:10}},
 {id:'forms',by:'O',a:'Release the surplus stationery of {H}',b:'Four pallets of forms that were replaced before they were ever used. They are thick, they are crisp, and some have a very handsome crest.',r:'Four pallets of forms arrive on a lorry. Every present on the street is wrapped in Form W/25 (Application for Permission to Apply), and several are wrapped in triplicate.',fx:'Willow Street wrapped its Christmas in the surplus forms of {H}',k:['Form W/25, in Triplicate','paper','Application for Permission to Apply. Excellent wrapping.'],g:{food:15,timber:10}}]},

{t:'A Choir of Disagreement',k:'song',
 q:['The Willow Street choir has twenty-two members and three opinions. The traditionalists want the old carols, the music teacher has written a song about the street, and the children want to sing whatever they like, loudly, with a triangle.',
  'They have agreed to let {H} decide, mainly so that they can all blame you. [[chair:count|Mrs Okoro-Lind, who counts things, says it is twenty-two people with forty-four opinions.]][[chair:chair|Mrs Okoro-Lind, as treasurer, has asked that whatever is chosen should not need new sheet music.]][[chair:dish|Mrs Okoro-Lind has offered a song from home as well, which made it four opinions.]] [[wrap:forms|They have written their positions on the back of your surplus forms.]][[wrap:paper|The music teacher’s song was printed in the Dispatch, so half the street has already unwrapped it.]]'],
 o:[
 {id:'carol',by:'W',a:'The old carols, sung properly',b:'People have sung them in the cold for two hundred years because they work.',r:'The choir sings the old carols in four parts, and on the last verse the whole street joins in, mostly in the right key.',fx:'the Willow Street choir sings the old carols',k:['The Carol Sheet','music','Four parts. The second verse is pencilled in.'],g:{food:30}},
 {id:'local',by:'P',a:'The new song, ‘Twenty-Five Lights’',b:'A street with a song of its own will sing it next year too, and the year after.',r:'“Twenty-Five Lights” has five verses, one of them about a lamp-post[[G| called Gerald]], and a chorus simple enough for the man who sells chestnuts. By Friday the whole square hums it.',fx:'Willow Street has a song of its own, “Twenty-Five Lights”',k:['“Twenty-Five Lights”, the Score','music','Five verses, one chorus, one lamp-post.'],g:{goods:2,food:10}},
 {id:'kids',by:'O',a:'Hand it to the children',b:'Ada’s class has rehearsed something with a triangle. It will not be good. It will be unforgettable.',r:'Ada’s class performs a song of its own invention, with eleven verses and a triangle solo. The audience weeps, partly from emotion and partly from the triangle.',fx:'the children of Willow Street will sing, with a triangle',k:['The Triangle','triangle','Eleven verses. One solo. Nobody has forgotten it.'],g:{timber:20}}]},

{t:'The Parcel Without a Nation',k:'clue13',
 q:['The Post Office has been clearing its dead-letter room for Christmas[[clue6:post|, prompted, it says, by the government’s questions about a sorting slip]], and has found a parcel that nobody knows what to do with.',
  'It is addressed, in faded ink, to A. Rook, 9 Willow Street. The stamp is from the Free State of Ostravel, which stopped existing forty-one years ago, and the Post Office cannot decide whose parcel it now is, or whose rules apply to it. Until somebody rules, it stays where it is.',
  'A. Rook is the man at number nine. [[K|He is the one who abstained on the lamp, years ago, because he likes the dark. ]]The label on the decorations box was signed A.R., No. 9. [[clue6:post|The Post Office remembers that he worked its night shift for thirty years.]][[clue6:school|When I told the headteacher, she said “Ah”, and nothing else.]][[clue6:nbr|The neighbours were right about the drawer.]]'],
 o:[
 {id:'stamp',by:'O',a:'Trace it by the stamp',b:'A postal historian can date a stamp to the week, and a week can tell us a great deal.',r:'The stamp was printed in the last week of the Ostravel post, in the December the border closed, and the parcel was posted the day before. It has been waiting ever since. It goes into {H}’s safekeeping until somebody decides how it should reach number nine.',fx:'the parcel was posted the day before Ostravel closed its border',k:['The Last Stamp of Ostravel','stamp','Printed in the final week of a nation.'],g:{oil:7}},
 {id:'contents',by:'P',a:'Trace it by what is inside, without opening it',b:'Customs has a machine for that, and an officer who has waited all year to use it on something interesting.',r:'The X-ray shows a small tin star, a folded letter and a key. The customs officer looks at it for a long time and asks to be kept informed. The parcel goes into {H}’s safekeeping until somebody decides how it should reach number nine.',fx:'the parcel holds a tin star, a letter and a key',k:['The Customs X-Ray','xray','A star, a letter and a key, in grey.'],g:{iron:9}},
 {id:'note',by:'W',a:'Trace it by the note under the string',b:'Somebody tucked a note under the string, and notes under string are meant for whoever carries the parcel.',r:'The note says, in a hand that worried about the post: “For the window, so I can find you. R.” Nobody at the Post Office knows who R. is, and everybody wants to. The parcel goes into {H}’s safekeeping until somebody decides how it should reach number nine.',fx:'a note on the parcel says: “For the window, so I can find you. R.”',k:['A Copy of the Note','paper','“For the window, so I can find you. R.”'],g:{food:30}}]},

{t:'A Very Small Workshop',k:'craft',
 q:['Tomas has turned his garden shed into a workshop for Christmas presents. It is very small. Ada can stand up in it; Tomas cannot.',
  'Half the street has brought him something broken, and the other half something to make things from. He would like to choose one kind of work and do it well, and he has asked me to ask {H}, because he says {H} likes deciding things. [[chair:chair|He has not stopped making chairs since Mrs Okoro-Lind’s, and has three spare.]] [[wrap:forms|He has built a shelf out of your surplus forms, and it is holding.]]'],
 o:[
 {id:'toys',by:'W',a:'Mend the broken toys',b:'A mended toy is a present twice: once when it was new and once when it comes back.',r:'Tomas mends forty-one toys, including a wind-up bird that has not sung since 1979 and now will not stop.',fx:'the Willow Street workshop mends toys',k:['The Wind-up Bird','bird','Silent since 1979. Now it will not stop.'],g:{iron:9}},
 {id:'sew',by:'P',a:'Sew gifts from the cloth the street brings',b:'Mittens, scarves, a hat for the snowman. Warm things go furthest in December.',r:'The workshop turns curtains, coats and one surrendered wedding dress into sixty pairs of mittens. The snowman gets a hat[[snow:insp|, regulation issue for an inspector]].',fx:'the Willow Street workshop sews mittens for the street',k:['A Patchwork Mitten','mitten','Once a curtain, once a coat, once a wedding dress.'],g:{goods:2,food:10}},
 {id:'carve',by:'O',a:'Carve wooden keepsakes for every house',b:'Something small and solid, with the house number on it, that will still be in a drawer in fifty years.',r:'Tomas carves thirty small wooden stars from the offcuts of the tree[[tree:door|s]], each with a house number on the back. Number nine’s is the last one finished, and the best.',fx:'the Willow Street workshop carves a wooden star for every house',k:['A Carved House Star','star','Number fourteen, on the back.'],g:{timber:20}}]},

{t:'The Empty Shop Window',k:'shop',cz:['p-frost'],
 q:['The old haberdashery at number twenty has been empty for three years. Its owner has offered it to the street until January, rent free, on one condition: nobody moves the mannequin.',
  'It has a big window, a back room with a kettle, and a radiator that works if you kick it. The street has three ideas for it. Tomas’s shed is full to the roof with {CRAFTS}.[[box:exhibit| Councillor Hoot needs a bigger room.]]'],
 o:[
 {id:'hall',by:'W',a:'Make it a warm room',b:'Tea, chairs and that radiator. Somewhere to sit for anyone who would rather not be on their own in December, and no reason needed.',r:'The warm room opens with fourteen chairs and a kettle that never quite cools. On its busiest evening forty people come, and on its quietest, one, who stays three hours and leaves a thank-you note.',fx:'number twenty is a warm room for anyone who needs one',k:['The Warm Room Teapot','cup','Never quite cool.'],g:{food:30}},
 {id:'workshop',by:'P',a:'Move the workshop in',b:'Tomas cannot stand up in his shed. Here he can, and the street can watch through the window.',r:'The workshop moves in, and the window fills with {CRAFTS}. Children press their noses to the glass; Tomas waves, and then has to clean it.',fx:'the Willow Street workshop works in the window of number twenty',k:['The Workshop Price List','paper','Every item: free. Tomas wrote it.'],g:{goods:2,food:10}},
 {id:'exhibit',by:'O',a:'Hold a festive exhibition',b:'[[box:exhibit|Councillor Hoot and the plates deserve a proper gallery.|Fifty years of Willow Street Christmases deserve a proper gallery, plates and all.]] With labels.',r:'“Willow Street at Christmas, 1974 to Now” has labels, a guest book and the mannequin, dressed as a former committee chairman. By the door, framed, hang the old box labels in neat capitals, signed A.R., No. 9.',fx:'number twenty holds an exhibition of fifty Willow Street Christmases',k:['The Exhibition Guest Book','book','“Very moving. The owl less so.”'],g:{timber:20}}]},

{t:'The Weather Office Regrets…',k:'storm',
 q:['The Weather Office regrets to announce a blizzard on Thursday and Friday, and regrets it at length, in a press release of four pages. [[snow:insp|The Honorary Winter Inspector, for once, has something to inspect, and has been issued a second clipboard.]][[snow:permit|The snowman’s permit has been extended to cover blizzards.]][[snow:art|The art critic of the Dispatch says the snowman is about to be “completed by the weather”.]]',
  'There are presents to deliver, {BAKE} to bake, and old people at the end of the street who should not be walking anywhere.[[light:lantern| The tin lanterns are coming back out of cupboards.]]'],
 o:[
 {id:'shelter',by:'W',a:'Open warm shelters',b:'{WARMROOMC}, with blankets and a rota. Nobody on Willow Street spends the blizzard cold and alone.',r:'[[light:lantern|The tin lanterns come out again and line the way to the shelter, door by door. ]]Thirty people sleep in the shelter on Thursday night, and in the morning thirty blankets are folded and returned.',fx:'Willow Street sat out the blizzard in a warm shelter',k:['The Blizzard Blanket','cloth','Thirty of them, one night, all returned.'],g:{oil:7}},
 {id:'deliver',by:'P',a:'Protect the deliveries',b:'Sledges, volunteers and a list. Christmas does not stop for weather; it just goes slower.',r:'Eleven sledges carry presents, {BAKE} and prescriptions down a street nobody can drive on. Ada runs the list and crosses things off in red.[[light:lantern| Every sledge carries a tin lantern.]]',fx:'the deliveries of Willow Street went through the blizzard on sledges',k:['A Sledge Runner','sledge','Eleven sledges, one list, everything crossed off in red.'],g:{timber:20}},
 {id:'indoors',by:'O',a:'Move every festivity indoors until it passes',b:'Concerts, market and meetings, under a roof, with a fire inspection.',r:'The market moves into {WARMROOM}, the choir rehearses {SONG} in the corridor, and the snowman, alone outside, has the street to himself.',fx:'Willow Street moved its Christmas indoors for the blizzard',k:['The Fire Inspection Certificate','paper','Indoors, safely, for the duration.'],g:{food:30}}]},

{t:'The Missing Delivery',k:'supply',
 q:['The flour for {BAKE} did not come. The lorry is stuck where the blizzard left it, somewhere near the motorway, with forty sacks of flour and all the butter.',
  'Tomas says {KITCHEN} can bake through the night if we have flour by tomorrow morning, and that without it Willow Street will have a very long table with nothing on it.[[storm:deliver| The sledges are still out, but they cannot reach the motorway.]]'],
 o:[
 {id:'nbr',by:'W',a:'Ask every kitchen for one cup',b:'There are three hundred kitchens near Willow Street, and every one of them has a bag of flour at the back of a cupboard.',r:'Flour arrives in cups, jugs, a vase and a hat. It weighs out at forty-one kilos, three different kinds, and {BAKE} comes out speckled and perfect.',fx:'Willow Street baked its Christmas with a cup of flour from every kitchen',k:['The Vase of Flour','cup','One of a cup, a jug, a hat and a vase.'],g:{food:30}},
 {id:'merch',by:'P',a:'Ask the chain bakery on the high street',b:'They have a warehouse full of flour and a reputation that could use a Christmas.',r:'The chain bakery sends ten sacks, a manager and a press photographer. The manager stays to help, gets flour on his tie and is seen, later, singing.',fx:'the chain bakery on the high street saved Willow Street’s Christmas baking',k:['The Manager’s Tie','cloth','Floury. He was seen, later, singing.'],g:{goods:2,food:10}},
 {id:'public',by:'O',a:'Send a truck from {DEPOT}',b:'A tow, a gritter and a driver who knows the motorway. That is what public works are for, in the end.',r:'A truck from {DEPOT} tows the lorry out at dawn. The driver refuses a loaf, accepts two, and has his photograph taken with Ada.',fx:'the flour reached Willow Street behind a truck from {DEPOT}',k:['The Driver’s Logbook','book','“Tow lorry. Refuse loaf. Accept two.”'],g:{oil:7}}]},

{t:'An Invitation Returned',k:'invite',
 q:['Every house on Willow Street was invited to the Longest Table on Christmas Eve. Twenty-nine invitations came back with a yes, a no or a recipe. One came back unopened, from number nine, with RETURN TO SENDER written across it in very neat capitals.',
  'Mr Rook has lived at number nine for longer than anybody. [[K|He is the man who abstained on the lamp, years ago, because he likes the dark. ]]He has kept to himself for as long as I have known him, and he is entitled to.[[light:lantern| His lantern is still on the step, unlit.]][[tree:door| His doorstep tree still goes in every night and out every morning.]]',
  'I do not want to drag him to a party. I would like him to know that the door is open, and that nobody will be offended if he does not come through it.'],
 o:[
 {id:'plate',by:'W',a:'Send a plate, not a speech',b:'{BAKEC} on his step, and a note that says no reply is needed. Kindness that asks for nothing is easier to accept.',r:'Ada leaves the plate on the step with a note: “No reply needed.” The next morning the plate is back on the step, washed and dried, with nothing on it. Ada says that is a reply.',fx:'number nine was sent a plate, and no speech',k:['The Washed Plate','plate','Came back clean, with nothing on it. A reply.'],g:{food:30}},
 {id:'task',by:'P',a:'Ask for his help, not his company',b:'He sorted the city’s post for thirty years, and the street has four hundred Christmas cards and no idea how to deliver them.',r:'The cards go in a box on his step on Monday. On Tuesday they come back sorted by street, by number and, for reasons he does not explain, by the weight of the stamp.',fx:'number nine sorted the street’s Christmas cards',k:['The Sorted Cards','paper','By street, by number and by the weight of the stamp.'],g:{timber:20}},
 {id:'chair',by:'O',a:'Keep a chair for him, and say so',b:'A chair with his name on a card, at the end of the table, and a note to say it will be there whether he comes or not.',r:'He does not answer. But on Wednesday the card on the chair has been straightened, and Mrs Okoro-Lind, who notices things, says the chair has moved two centimetres closer to the table.',fx:'a chair waits for number nine at the end of the Longest Table',k:['The Straightened Name Card','paper','Two centimetres closer to the table.'],g:{iron:9}}]},

{t:'The Longest Table',k:'meal',
 q:['The Longest Table will run from number two to number thirty: ninety-one metres, nineteen kitchen tables, two doors laid flat and an ironing board.',
  'The question is who brings what.[[chair:dish| Mrs Okoro-Lind has already promised the jollof rice and the cardamom buns, and nobody else is allowed near either.]][[bake:bread| The plaits are already promised.]][[bake:biscuit| The biscuits are already promised, one per place, numbered.]][[bake:ginger| The gingerbread ruin is to be the centrepiece, if it lasts.]]'],
 o:[
 {id:'potluck',by:'W',a:'Everybody brings one dish',b:'Whatever they cook best, or whatever their grandmother did. A table where every plate came from a different kitchen.',r:'Ninety-four dishes arrive, eleven of them potato salad, no two the same. Mrs Okoro-Lind’s jollof rice goes first[[chair:dish| again]], and {BAKE} is passed down the table hand to hand.',fx:'the Longest Table is a feast of ninety-four kitchens',k:['The Eleventh Potato Salad','bowl','Ninety-four dishes. Eleven of them potato salad.'],g:{food:30}},
 {id:'courses',by:'P',a:'Each house takes one course, in order',b:'Soup from the odd numbers, mains from the evens, pudding from whoever has the biggest oven. Organised, fair and impossible to forget.',r:'The meal is served in nine courses by thirty households along ninety-one metres, and reaches the far end only slightly cold. Number nine is down for the cheese course, in pencil.',fx:'the Longest Table is served in nine courses, house by house',k:['The Menu in Nineteen Hands','paper','Nine courses, ninety-one metres.'],g:{food:15,timber:10}},
 {id:'bakery',by:'O',a:'[[B|The bakery|Mara Bell’s kitchen]] feeds the table, and everybody else washes up',b:'One kitchen cooks, thirty wash up. The most efficient Christmas ever planned, and the washing-up will be legendary.',r:'{BAKEC} for two hundred, baked in shifts through the night. The washing-up rota has thirty names and a supervisor[[snow:insp|, the Honorary Winter Inspector, who is excused]].',fx:'[[B|the bakery|number fourteen]] feeds the Longest Table, and the street washes up',k:['The Washing-up Rota','paper','Thirty names and a supervisor.'],g:{goods:2,food:10}}]},

{t:'The Star at the Top',k:'star',cz:['c-willowstar'],
 q:['[[tree:grand|The tree in the square is fourteen metres tall and has no star.]][[tree:court|The courtyard tree is short enough that Ada can reach its top, and it has no star.]][[tree:door|We have thirty doorstep trees and no single top, so the street has decided on one star, on a wire across the road, above all of them.]]',
  'Everybody agrees it should be the last decoration to go up, on Christmas Eve, and nobody agrees who should make it.[[box:restore| There is a twelfth bauble in the old box, cracked, that Ada thinks could be part of it.]][[box:exhibit| Councillor Hoot has been proposed, and rejected.]]'],
 o:[
 {id:'ada',by:'W',a:'Ask Ada to make it',b:'It was her idea, all twenty-five windows of it. Whatever she makes will be the right star.',r:'Ada makes the star from card, crayon and the foil from the {BAKES} wrapping. It has seven points, because she ran out of room for the eighth, and it is perfect.',fx:'Ada’s seven-pointed star is ready for the top',k:['Ada’s Seven-Pointed Star','star','Card, crayon and foil. She ran out of room for the eighth.'],x:'e-xstar-ada',g:{timber:20}},
 {id:'craft',by:'P',a:'Ask the local craftspeople',b:'Tomas, the workshop, the birdhouse man, anyone with good hands. Let it be the best-made thing on the street.',r:'The workshop makes [[craft:carve|a wooden star, carved from the offcuts]][[craft:sew|a quilted star, stuffed with wool]][[craft:toys|a tin star, cut from an old toy train]], polished, signed and fitted with a bulb. Tomas climbs the ladder; everybody else holds it.',fx:'the workshop’s star is ready for the top',k:['The Workshop Star','star','Made by the best hands on the street.'],x:'e-xstar-craft',g:{iron:9}},
 {id:'street',by:'O',a:'Ask every house for one thing to put in it',b:'A button, a bauble, a key, a scrap of a coat. A star made of the whole street.',r:'The star is made of a button from number two, a spoon from number eleven, two hundred other things and a sorting slip from number nine, left on the step without a word. It shines unevenly, and everybody can find their bit.',fx:'a patchwork star made of the whole street is ready for the top',k:['The Patchwork Star','star','Two hundred things. One is a sorting slip from number nine.'],x:'e-xstar-street',g:{goods:2,food:10}}]},

{t:'The Committee’s Final Objection',k:'obj',
 q:['The Willow Street Festivities Committee has one objection left, and it is a good one. The Longest Table needs the road closed. Closing a road needs an order. An order takes twenty-eight days, and Christmas Eve is in three.',
  '[[org:cttee|The Extraordinary Commission (Secretary: A. Bell) has responded by objecting to the objection, in writing, under the potato seal.]][[org:state|As {H} is the patron of Christmas on Willow Street, the committee says this is now your problem, and it is right.]][[org:street|The street has collected three hundred signatures for the closure, but signatures are not an order.]]'],
 o:[
 {id:'overrule',by:'W',a:'Put it to an emergency vote',b:'The Senate can close one road for one night by a simple majority, if it votes before the tea goes cold.',r:'The emergency motion passes 61 to 4 before the tea goes cold. The four ask for their objection to be minuted, and Ada minutes it.',fx:'the road is closed for the Longest Table, by order',k:['The Emergency Vote, Minuted','paper','The objection, overruled in proper form.'],g:{oil:7},
  v:{crn:{a:'Issue a Royal Warrant closing the road for one night',b:'The Crown has closed roads for coronations, horses and once for a duck. A street’s Christmas will do.',r:'The warrant is delivered by a footman in a hat, who reads it aloud, closes the road himself and stays for the soup.',kn:'The Royal Warrant for One Night'},
   imp:{a:'Issue an Imperial Decree, with the large seal',b:'An empire that cannot close a road for Christmas is not much of an empire.',r:'The decree is read aloud from the highest point on Willow Street, which is the bus shelter. The committee bows, slightly, and withdraws.',kn:'The Imperial Decree of the Road'},
   sul:{a:'Send a firman of the Divan, to be read at the gate',b:'Read at sunset and the road is closed by nightfall. The committee may petition, in the usual way, after Christmas.',r:'The firman is read at the end of the street at sunset. By nightfall the barrier is up, and the committee has filed its petition for the twenty-seventh.',kn:'The Firman of the Road'},
   the:{a:'Declare Christmas Eve on Willow Street a feast day',b:'On a feast day the road belongs to the procession, and the procession is the table.',r:'The Synod declares the feast. The Longest Table is officially a procession that has sat down, and the committee, being devout, does not object.',kn:'The Feast Day Proclamation'},
   peo:{a:'Merge the committee into the People’s Festive Commission',b:'Its objection becomes our objection, and we withdraw it unanimously.',r:'The committee is merged at six, objects to itself at seven and withdraws at five past. Its members receive commission badges and are delighted.',kn:'The Commission Badge'},
   col:{a:'Make an Order in Council, signed tonight',b:'The Governor can close a road with one stroke of the pen, and the pen is right here.',r:'The Order in Council is signed at nine and pinned to the lamp-post at ten. The committee files it, with respect, under “Precedents”.',kn:'The Order in Council'},
   bor:{a:'Call an extraordinary meeting of the Borough Council',b:'Quorate by seven, carried by half past, biscuits by eight.',r:'The meeting is quorate by seven and the motion carried by half past. Councillor Hazeldine, who represents Willow Street, brings the biscuits.',kn:'The Extraordinary Minutes'}}},
 {id:'role',by:'P',a:'Give the committee the job of closing it',b:'Hi-vis vests, a barrier and the honour of opening the table. An objection is often an offer to help that nobody has asked for yet.',r:'The committee closes the road at six sharp, in matching vests. The chairman makes a speech, which is long, and ends it, unexpectedly, by saying that it is a good street.',fx:'the committee itself closes the road for the Longest Table',k:['The Committee’s Hi-Vis Vest','vest','Matching. Worn with pride, eventually.'],g:{food:30}},
 {id:'paper',by:'O',a:'Grant the order in full, all twenty-eight days, backdated by twenty-five',b:'Rules are rules, including the rule that lets us backdate them.',r:'Road Closure Order No. 1 is granted on the twenty-first of December, with effect from the twenty-sixth of November[[snow:insp|, countersigned by the Honorary Winter Inspector]]. The committee has never been so thoroughly outdone, and says so, with respect.',fx:'Road Closure Order No. 1 was granted, backdated by twenty-five days',k:['Road Closure Order No. 1','paper','In force twenty-five days before it was granted.'],g:{timber:20}}]},

{t:'Who Sent the Letter?',k:'deliv',
 q:['Ada has told me who wrote the letter asking for the parcel. She did.',
  'She wrote it for Mr Rook. He gives her old sorting slips to draw on, and one afternoon in November, while she was drawing on his step, he told her about his sister Rosa, who stayed in Ostravel when he came here, and who wrote to say she was sending him something for Christmas, the winter the border closed. It never came. He told Ada it did not matter, and Ada says that is what grown-ups say when it does.',
  '[[clue6:post|It was the sorting slip that gave her away, as the Post Office said it would.]][[clue6:school|The headteacher knew her handwriting all along, and kept the secret, which Ada says was correct.]][[clue6:nbr|The drawer the neighbours would not name was his, and so was the paper.]] [[clue13:stamp|The parcel was posted the day before the border closed.]][[clue13:contents|Inside it, the customs machine said, are a tin star, a letter and a key.]][[clue13:note|Rosa’s note says: “For the window, so I can find you.”]]',
  'The parcel is still in {H}’s safekeeping. Ada would like it to reach him before Christmas, and would like it not to be a fuss, and I am not sure both are possible.'],
 o:[
 {id:'ada',by:'W',a:'Let Ada take it to him',b:'She found it. She should be the one who knocks, with a note from us to say it arrived late, and that we are sorry.',r:'Ada knocks at number nine with the parcel and the government’s note. The door opens a little, and then more. She is inside for an hour, and comes home and goes straight to bed, and says only that he cried, and so did she, and that it was allowed.',fx:'Ada delivered the parcel to number nine herself',k:['Ada’s Covering Note','paper','“Sorry it was late. From the Government (and Ada).”'],g:{food:30}},
 {id:'official',by:'O',a:'Deliver it officially, with a letter of apology',b:'Forty-one years late is a failure of the post. A state should apologise for its failures in person, with a signature.',r:'{MSGRC} arrives in a proper coat, reads the apology aloud on the step and puts the parcel into Mr Rook’s hands. He says thank you and closes the door. An hour later, the curtains open an inch.',fx:'the parcel was delivered to number nine by {MSGR}, with an apology',k:['The Letter of Apology','paper','Forty-one years late. Signed.'],g:{oil:7}},
 {id:'round',by:'P',a:'Send it on the night round',b:'Ask his old colleagues from the sorting office to deliver it at four in the morning, the way he used to.',r:'Three retired postmen deliver the parcel at four in the morning, on foot, in their old caps. Mr Rook is awake; he has always been awake at four. He invites them in, which nobody on Willow Street has ever seen him do.',fx:'the parcel reached number nine on the old night round',k:['A Night-Round Cap Badge','badge','Four in the morning, on foot, as it used to be.'],g:{iron:9}}]},

{t:'The Last Unlit Window',k:'nine',
 q:['Twenty-four windows on Willow Street are lit. The last dark one is at number nine.',
  '[[deliv:ada|Since Ada took him the parcel his curtains have stayed closed, but his door has opened twice, both times for Ada.]][[deliv:official|Since the messenger came, his curtains have stayed an inch open.]][[deliv:round|Since the night round, the postmen have been back twice, and he has let them in both times.]] Inside the parcel were a tin star, Rosa’s letter and the key to a house that, Ada says, is not there any more.',
  'Nobody on the street has said a word about the window, which is the kindest thing I have seen this street do. But I think he may want help, and I do not think he will ask for it.'],
 o:[
 {id:'food',by:'W',a:'Bring him supper, and nothing else',b:'Soup and {BAKE}, carried by Ada, and no questions about the window.',r:'Ada brings soup and {BAKES}. He asks her in, and they eat at his kitchen table under the tin star, which he has hung in the window. At nine o’clock his window lights up. He did it himself.',fx:'Ada brought supper to number nine, and his window is lit',k:['The Bowl, Returned Warm','bowl','Supper at number nine. He lit the window himself.'],g:{food:30}},
 {id:'company',by:'P',a:'Offer an hour of company',b:'Mara, Ada and Tomas, for one hour, and no speeches. If he would rather be alone, they say goodnight at the door.',r:'He lets them in. They talk about the post, and about Ostravel, which had blue trams and very bad coffee. When they leave he walks them to the door, and behind him the window with the tin star stays lit.',fx:'number nine had company for an hour, and his window is lit',k:['The Hall Light','bulb','He leaves it on now.'],g:{goods:2,food:10}},
 {id:'decorate',by:'O',a:'Offer to help him hang it, if he wants',b:'Rosa sent a star for the window. A star needs a hook, a hook needs a drill, and Tomas has one. Offer, and let him say no.',r:'He says yes, which surprises everybody, including him. Tomas fixes the hook and Mr Rook hangs the star himself. That night the window at number nine is lit for the first time in forty-one years, and the whole street pretends not to look, and looks.',fx:'Mr Rook hung Rosa’s star in the window of number nine',k:['The Window Hook','hook','Fixed by Tomas. The star hung by Mr Rook.'],g:{timber:20}}]},

{t:'The Night Before',k:'begin',cz:['tb-fairy','pn-xtree','p-wrapping','ls-x-holly','t-lamplighter'],
 q:['Everything is ready. [[tree:grand|The tree in the square is dressed]][[tree:court|The courtyard tree is dressed]][[tree:door|The thirty doorstep trees are dressed]], there are [[win:star|paper stars]][[win:candle|electric candles]][[win:paint|painted scenes]] in all twenty-five windows, [[star:ada|Ada’s seven-pointed star]][[star:craft|the workshop’s star]][[star:street|the patchwork star]] is waiting at the foot of the ladder, {BAKE} is cooling on every windowsill, and the road is closed [[obj:overrule|by order]][[obj:role|by the committee, in vests]][[obj:paper|by an order backdated to November]].',
  'Mr Rook has said he will come. He says he will sit at the end, and that nobody is to make a fuss, and nobody will. [[invite:chair|He will sit in the chair with his name on it.]][[invite:task|He is bringing the Christmas cards, sorted, to hand out.]][[invite:plate|He is bringing a plate, washed, with something on it.]]',
  'The only question left is how it begins.'],
 o:[
 {id:'lamps',by:'W',a:'Light every lamp at once',b:'And {LAMP} last, switched on by Ada, at six o’clock.',r:'At six the lamps come on one after another down the street[[light:lantern|, with two hundred tin lanterns held up beneath them]], and Ada switches on {LAMP} last. The street says “oh”, all at once.',fx:'Willow Street’s Christmas began with every lamp lit at once',k:['The Six O’Clock Switch','bulb','{LAMPC} last, by Ada.'],g:{oil:7}},
 {id:'choir',by:'P',a:'Begin with the choir',b:'{SONGQ}, from the top of the street to the bottom, and everybody follows.',r:'The choir starts at number two with {SONG}, and by number thirty there are three hundred people singing[[song:kids|, and one triangle]].',fx:'Willow Street’s Christmas began with the choir',k:['The First Note','music','Sung at number two, still going at number thirty.'],g:{food:30}},
 {id:'doors',by:'O',a:'Open every front door at once',b:'On the stroke of six every house opens its door and carries its dish out, and [[B|the bakery|number fourteen]] opens last.',r:'Thirty doors open at once, including the one at number nine. Mr Rook stands on his step for a whole minute, then comes down to the table with a plate.',fx:'Willow Street’s Christmas began with every door open',k:['The Door Knocker','badge','Thirty doors at once, including number nine.'],g:{goods:2,food:10}}]},

{t:'A Letter Beneath the Tree',k:'keep',from:'ada',cz:['te-lights','sh-snowcap','a-holly','cd-willow','rp-papercrown'],
 q:['This is a thank-you letter. Mum says you have to write one even if you already said thank you in person, and we did not, because you were not here, so this is both.',
  'Thank you for [[org:state|paying for Christmas when the committee spent it all on notices]][[org:street|letting us do it ourselves, which was harder and better]][[org:cttee|making me Secretary, which I still am]]. Thank you for [[tree:grand|the tree, which was tall, like I wrote]][[tree:court|the little tree, which goes to the park in spring and I will visit it]][[tree:door|thirty trees, which is the most trees a street has ever had]], and the [[win:star|stars (I cut most of them)]][[win:candle|candles (the fire brigade said they were very good)]][[win:paint|paintings (mine was best, Felix says his was)]]. Thank you for making the snowman [[snow:permit|legal]][[snow:art|art]][[snow:insp|an inspector (he did a good job until he melted a bit)]]. [[song:carol|We sang the old carols and everybody knew the words except the second verse.]][[song:local|“Twenty-Five Lights” is stuck in everybody’s head and Mum says that is your fault.]][[song:kids|We did our song with the triangle. People cried. Felix says it was the triangle.]]',
  'Mrs Okoro-Lind [[chair:chair|sat in her chair]][[chair:dish|made the jollof rice again]][[chair:count|counted all twenty-five lights, twice]]. Tomas says the {BAKES} was the best he ever made, and that the oven [[B|still runs hot on the left|is still a tractor]].',
  'The best window was Mr Rook’s, because it was last, and because it was his. [[nine:decorate|The star is still up.]][[nine:company|He leaves the window lit now.]][[nine:food|He came to the table.]] He is writing back to Rosa, at the address in her letter, even though it is forty-one years old. The Post Office says it will try very hard.',
  'Mum says the street should keep one thing for next year, and that you should choose, because you are good at choosing now.'],
 o:[
 {id:'windows',by:'W',a:'Keep the twenty-five windows',b:'Every December, one more window each day, until the whole street is lit. Ada’s idea, for as long as the street wants it.',r:'Willow Street votes to light twenty-five windows every December. Ada writes the rule on the first page of a new book, and leaves the other pages for the years after.',fx:'Willow Street will light twenty-five windows every December',k:['The Window Book','book','A rule on page one, and pages for the years after.'],g:{iron:9}},
 {id:'table',by:'P',a:'Keep the Longest Table',b:'Every Christmas Eve, from number two to number thirty, with whatever chairs there are. There will always be one too few, and then there won’t.',r:'The Longest Table becomes a fixture. Mrs Okoro-Lind keeps the list, Tomas keeps the ironing board, and the chair at the end is kept for Mr Rook.',fx:'Willow Street will set the Longest Table every Christmas Eve',k:['The Ironing Board','table','One leg of the Longest Table, kept by Tomas.'],g:{timber:20}},
 {id:'letters',by:'O',a:'Keep the letters',b:'Every December the street writes to {H}, and {H} writes back. A government that answers its letters at Christmas may get into the habit.',r:'Every December Willow Street will write to {H}, and {H} will reply. Ada has already started next year’s letter. It begins: “{TO0}, as you will remember…”',fx:'Willow Street and {H} will exchange letters every December',k:['Ada’s Pen','pen','Next year’s letter has already begun.'],g:{goods:2,food:10}}]}
],
/* the snow globe everyone who answers letter 25 keeps: its scene and the words on its base come from the answers */
globe:'A snow globe of Willow Street, Christmas 2026: [[tree:grand|a fourteen-metre tree in the square]][[tree:court|a small living tree in a courtyard]][[tree:door|thirty doorstep trees]], [[win:star|paper stars]][[win:candle|electric candles]][[win:paint|painted winter scenes]] in twenty-five windows, [[snow:permit|a snowman with his papers]][[snow:art|a snowman on a plinth]][[snow:insp|a snowman in an inspector’s cap]], and [[star:ada|Ada’s seven-pointed star]][[star:craft|the workshop’s star]][[star:street|a patchwork star]] on top. In the window of number nine hangs a tin star. Shake it, and snow falls on the Longest Table.[[keep:windows| On the base: “Twenty-five lights, every December”.]][[keep:table| On the base: “The Longest Table, every Christmas Eve”.]][[keep:letters| On the base: “{TO0}, as you will remember…”]]'
};

/* the calendar (xmas-2026): dates are written in, never worked out from "this December", so the 2026 letters do not
   come back next year; a later edition is a new id with its own letters. The prequel (letter 0) from pre; letter d at
   00:00 UTC on d December; answers until close (00:00 UTC, 7 January 2027), then a record to read */
const XM_EV={id:'xmas-2026',pre:Date.UTC(2026,10,30),start:Date.UTC(2026,11,1),days:25,close:Date.UTC(2027,0,7)};
const XM_LAND=5,XM_CZD=[5,10,15,20,24,25],XM_KEYS=XM_STORY.ch.map(c=>c.k),XM_RES_KEY='edictum.xm.clock',XM_PV_KEY='edictum.xm.preview';
const xmAt=d=>d===0?XM_EV.pre:XM_EV.start+(d-1)*DAY;

/* ── the time: the server's (a civic call, xmClock, gives its clock; the difference is kept on this device), so a phone
   set to the wrong date neither opens tomorrow's letter nor counts down wrongly. The server's permit holds every answer
   to its own clock anyway (functions/xmas-rules.js). On a development host (localhost, the staging site) ?xmas=<date>
   previews the calendar at that moment: what is answered then stays in this tab (sessionStorage) and is never saved. ── */
const XMC={skew:0,known:false,at:0,busy:false};
try{const c=JSON.parse(localStorage.getItem(XM_RES_KEY)||'null');if(c&&Number.isFinite(c.s)&&Math.abs(c.s)<30*DAY&&Date.now()-c.at<14*DAY){XMC.skew=c.s;XMC.at=c.at;XMC.cached=true;}}catch(e){}
const xmDevHost=()=>{try{const h=location.hostname;return h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h.endsWith('.localhost')||/(^|\.)edictum-staging\./.test(h);}catch(e){return false;}};
const XMP={t:null,base:0,c:[]};
try{const q=new URLSearchParams(location.search).get('xmas');if(q&&xmDevHost()){const t=Date.parse(q);if(Number.isFinite(t)){XMP.t=t;XMP.base=Date.now();try{const s=JSON.parse(sessionStorage.getItem(XM_PV_KEY)||'null');if(s&&s.t===q&&Array.isArray(s.c))XMP.c=s.c;}catch(e){}XMP.q=q;}}}catch(e){}
const xmPreview=()=>XMP.t!=null;
function xmNow(){return XMP.t!=null?XMP.t+(Date.now()-XMP.base):Date.now()+XMC.skew;}
function xmSync(force){
  if(xmPreview()||XMC.busy)return Promise.resolve();
  if(!S||S.mode!=='world'||!S.uid){XMC.known=true;return Promise.resolve();}
  if(!force&&XMC.known&&Date.now()-XMC.at<30*60e3)return Promise.resolve();
  XMC.busy=true;const t0=Date.now();
  return cbCall({op:'xmClock'}).then(r=>{const t1=Date.now();if(r&&Number.isFinite(r.now)){XMC.skew=Math.round(r.now-(t0+t1)/2);XMC.at=t1;XMC.known=true;XMC.cached=false;
    try{localStorage.setItem(XM_RES_KEY,JSON.stringify({s:XMC.skew,at:t1}));}catch(e){}}})
    .catch(()=>{}).then(()=>{XMC.busy=false;});
}
/* answers need a server time this session, or one this device kept from a day or two ago (offline: the save waits) */
const xmClockOk=()=>xmPreview()||XMC.known||!!XMC.cached||!S||S.mode!=='world';
function xmPhase(now){return now<XM_EV.pre?'before':now<XM_EV.start?'pre':now<XM_EV.close?'live':'closed';}
const xmArrived=now=>now<XM_EV.start?0:Math.min(XM_EV.days,Math.floor((now-XM_EV.start)/DAY)+1);
const xmSeason=now=>now>=XM_EV.pre&&now<XM_EV.close;

/* ── the record: n.xm {id, c: [{id, o, t, f}]}: letter (0 the prequel), answer, when, the government it was written to.
   The twenty-five in order, none after a gap; a record of another edition is not this one's ── */
function xmNorm(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.id!==XM_EV.id||!Array.isArray(raw.c))return null;
  const seen=new Set(),c=[];
  for(const e of raw.c.slice(0,40)){if(!e||typeof e!=='object')continue;const id=e.id,o=e.o;
    if(!Number.isInteger(id)||id<0||id>XM_EV.days||seen.has(id)||!Number.isInteger(o)||o<0||o>2||!Number.isFinite(e.t)||e.t<=0)continue;
    seen.add(id);const x={id,o,t:Math.round(e.t)};if(typeof e.f==='string'&&XM_STORY.fam[e.f])x.f=e.f;c.push(x);}
  c.sort((a,b)=>a.id-b.id);
  const out=[];let next=1;for(const x of c){if(x.id===0){out.push(x);continue;}if(x.id!==next)break;out.push(x);next++;}
  return out.length?{id:XM_EV.id,c:out}:null;
}
NORM_HOOKS.push((n,d)=>{const x=xmNorm(d&&d.xm);if(x)n.xm=x;else delete n.xm;});
/* the answers to show: a preview's own, or the record's */
function xmRec(n){if(xmPreview()&&n&&n===S.nation)return XMP.c;const x=n&&n.xm&&n.xm.id===XM_EV.id?n.xm.c:null;return Array.isArray(x)?x:[];}
const xmAns=(n,d)=>xmRec(n).find(x=>x.id===d)||null;
const xmCount=n=>xmRec(n).filter(x=>x.id>0).length;
/* what the answers before letter d (all of them when d is past 25) are remembered as: {org:'cttee', …} */
function xmFlags(n,d){const f={};for(const x of xmRec(n))if(x.id>0&&x.id<(d||99)){const c=XM_STORY.ch[x.id-1],o=c&&c.o[x.o];if(o)f[c.k]=o.id;}return f;}
/* what the player knows of Mara from her own letters (n.ws): only what those letters have already told */
function xmKnows(n){
  let w=null;try{w=typeof wsOf==='function'?wsOf(n):null;}catch(e){w=null;}
  const k=!!(w&&w.c&&w.c.length),x=(w&&w.x)||{};
  return {K:k,G:k&&w.c.length>=2&&x.lp==='on',B:k&&x.bk==='open',T:k&&x.tm==='in',HL:k&&x.bk==='open'&&w.c.length>=4};
}
function xmFamOf(n){let f='rep';try{f=fdFam(n);}catch(e){}return XM_STORY.fam[f]?f:'rep';}

/* ── the words: Mara's conditions and the placeholders ── */
const XM_DSL=/\[\[([^|\][]+)\|([^|\][]*)(?:\|([^|\][]*))?\]\]/g;
function xmTerm(t,C){
  if(['K','G','B','T','HL'].includes(t))return !!C.k[t];
  const i=t.indexOf(':');if(i<0)return false;const k=t.slice(0,i),v=t.slice(i+1).split('/');
  if(k==='f')return v.includes(C.fam);
  return v.includes(C.f[k]);
}
function xmCond(s,C){return String(s).split('&').every(t=>{t=t.trim();const no=t[0]==='!',r=xmTerm(no?t.slice(1):t,C);return no?!r:r;});}
function xmCtx(n,d){
  const a=n?xmAns(n,d):null,fam=a&&a.f?a.f:xmFamOf(n),F=XM_STORY.fam[fam],k=xmKnows(n),f=xmFlags(n,d);
  return {n,d,fam,F,k,f};
}
function xmFill(t,C){
  const F=C.F,f=C.f,k=C.k,nm=C.n&&C.n.name||'';
  let s=String(t==null?'':t).replace(XM_DSL,(m,c,yes,no)=>xmCond(c,C)?yes:(no||''));
  const bake={bread:'the Willow Street plait',biscuit:'the numbered biscuits',ginger:'what is left of the gingerbread '+F.bldg.replace(/^the /,'')}[f.bake]||'the Christmas baking';
  const P={H:F.house,HC:cap1(F.house),HN:F.house.replace(/^the /,''),TO0:F.to.replace(/,$/,''),SEAL:F.seal,BLDG:F.bldg,BLDGN:F.bldg.replace(/^the /,''),
    MSGR:F.msgr,MSGRC:cap1(F.msgr),DEPOT:F.depot,BODY:F.body,NAME:nm,
    OVEN:k.B?(k.HL?'the bakery’s oven, which has always run hot on the left,':'the bakery’s oven,'):'my oven at home, which is older than I am,',
    TOMAS:k.T?'Tomas, who works with me at the bakery,':'Tomas, who used to work at the bread factory and now mends things for half the street,',
    KITCHEN:k.B?'the bakery':'my kitchen',BAKERYQ:k.B?'the bakery':'the school hall',
    LAMP:k.G?'Gerald':'the lamp outside number fourteen',LAMPC:k.G?'Gerald':'The lamp outside number fourteen',
    BAKE:bake,BAKEC:cap1(bake),BAKES:{bread:'plait',biscuit:'biscuits',ginger:'gingerbread'}[f.bake]||'bread',
    SONG:{carol:'the old carols',local:'“Twenty-Five Lights”',kids:'the children’s song'}[f.song]||'the carols',
    SONGQ:{carol:'The old carols',local:'‘Twenty-Five Lights’',kids:'The children’s song, with the triangle'}[f.song]||'The carols',
    CRAFTS:{toys:'mended toys',sew:'mittens',carve:'wooden stars'}[f.craft]||'presents',
    WARMROOM:f.shop==='hall'?'the warm room':'the school hall',WARMROOMC:f.shop==='hall'?'The warm room at number twenty':'The school hall'};
  return s.replace(/\{([A-Z0-9]+)\}/g,(m,x)=>x in P?P[x]:m).replace(/[ \t]+/g,' ').replace(/ +([,.;:!?…’”])/g,'$1').trim();
}
/* letter d (0 the prequel) */
const xmCh=d=>d===0?XM_STORY.pre:XM_STORY.ch[d-1];
/* an answer as its government gives it: words, keepsake and gift */
function xmOpt(C,d,i){
  const o=xmCh(d).o[i];if(!o)return null;const v=o.v&&o.v[C.fam]||{},F=C.F,who=F[o.by]||F.W;
  const a=xmFill(v.a||o.a,C),b=xmFill(v.b||o.b,C);
  return {id:o.id,i,who,a,b,say:`“${a},” says ${who}.${b?` “${b}”`:''}`,r:xmFill(v.r||o.r,C),fx:xmFill(o.fx,C),
    k:o.k?[xmFill(v.kn||o.k[0],C),o.k[1],xmFill(o.k[2],C)]:null,g:o.g||{},x:o.x||''};
}
const xmGift=(d,i)=>{const o=d>0&&XM_STORY.ch[d-1]&&XM_STORY.ch[d-1].o[i];return o?o.g:{};};

/* ── gifts: the keepsakes are the answers themselves (the Museum's Christmas case); the materials, given with the
   answer, may stand above the storage limit (xsMax); the prequel's land credits count with every player's land ── */
xsMax=(f=>function(n){const b=f.apply(this,arguments);let m=0;try{const t={};for(const x of (n&&n.xm&&n.xm.id===XM_EV.id?n.xm.c:[]))if(x.id>0)for(const [r,v] of Object.entries(xmGift(x.id,x.o)))t[r]=(t[r]||0)+v;m=Math.max(0,...Object.values(t));}catch(e){m=0;}return b+m;})(xsMax);
const xmLand=n=>n&&!n.npc&&n.xm&&n.xm.id===XM_EV.id&&n.xm.c.some(x=>x.id===0)?XM_LAND:0;
landEarned=(f=>function(n){return f.apply(this,arguments)+xmLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+xmLand(n);})(earnedAt);

/* ── answering: one commit holds the answer and its gift together; a letter already answered, out of order, not yet
   arrived or closed is refused here (and by the server's permit). The answer is shown as sealed only once a save that
   carries it is in (XMS.pend, below) ── */
const XMS={open:null,res:null,pick:-1,pend:null,err:'',busy:false,seen:0};
function xmCan(n,d,now){
  if(!n||n.npc||!Number.isInteger(d)||d<0||d>XM_EV.days)return 'none';
  if(xmAns(n,d))return 'done';
  if(now<xmAt(d))return 'early';
  if(now>=XM_EV.close)return 'closed';
  if(d>0&&d!==xmCount(n)+1)return 'order';
  return 'ok';
}
function xmAnswer(d,i){
  const n=S.nation,now=xmNow();
  if(!n||XMS.busy)return;
  if(!Number.isInteger(i)||i<0||i>2)return;
  const why=xmCan(n,d,now);
  if(why!=='ok'){XMS.err={done:'This letter is already answered.',early:'This letter has not arrived yet.',closed:'The calendar has closed: letters can be read, no longer answered.',order:'Answer the letters in order: the one before this is still waiting.',none:''}[why]||'';render();return;}
  if(xmPreview()){XMP.c=XMP.c.concat({id:d,o:i,t:now,f:xmFamOf(n)});try{sessionStorage.setItem(XM_PV_KEY,JSON.stringify({t:XMP.q,c:XMP.c}));}catch(e){}XMS.res=d;XMS.pick=-1;XMS.err='';render();return;}
  if(OBS||PV||tabPassive||S.mode==='readonly'){XMS.err='This tab is read-only, so letters cannot be answered here.';render();return;}
  if(!xmClockOk()){XMS.err='Checking the time with the region first. Try again in a moment.';xmSync(true).then(()=>{if(S.view==='christmas')render();});render();return;}
  XMS.busy=true;
  try{
    const m=clone(n),t=Date.now(),g=xmGift(d,i);
    const x=xmNorm(m.xm)||{id:XM_EV.id,c:[]};x.c=x.c.concat({id:d,o:i,t:Math.round(now),f:xmFamOf(n)});m.xm=x;
    if(RES.some(r=>g[r])){const st=stockNow(m,t);for(const r of RES)if(g[r])st[r]=num0(st[r])+g[r];xsMark(m,st,t);m.stock=roundStock(st);m.stockAt=t;m._stockSet=true;}
    commit(m);
    XMS.pend=S.mode==='world'?{d,c:commitNo,at:Date.now(),slow:false}:null;
    XMS.res=d;XMS.pick=-1;XMS.err='';
    if(S.mode==='world')saveSoon();
  }finally{XMS.busy=false;}
  render();window.scrollTo(0,0);
}
/* the save that carries the answer: writeRemote notes the commit it sent; once one at or past the answer's is in, the
   answer is sealed. The server's permit says how many letters it kept (edictum:saved, detail.xm): one it did not keep (sent
   after the calendar closed, or out of order) is taken back out of this page's record, so it never looks answered. */
let xmSentC=-1;
writeRemote=(f=>async function(){const c=commitNo;xmSentC=c;return f.apply(this,arguments);})(writeRemote);
window.addEventListener('edictum:saved',e=>{
  const p=XMS.pend;if(!p)return;const det=e&&e.detail&&typeof e.detail==='object'?e.detail:null;
  if(xmSentC<p.c)return;
  const kept=det&&det.xm&&typeof det.xm==='object'?det.xm:null;
  XMS.pend=null;
  if(kept&&S.nation){const n=S.nation,had=xmAns(n,p.d);const ok=p.d===0?kept.p===1:kept.n>=p.d;
    if(had&&!ok){const m=clone(n);m.xm=xmNorm(m.xm);if(m.xm){m.xm.c=m.xm.c.filter(x=>x.id!==p.d&&(p.d===0||x.id<p.d));if(!m.xm.c.length)delete m.xm;}else delete m.xm;commit(m);XMS.res=null;XMS.err='The region did not accept that answer: the calendar had closed, or another device answered first. Nothing was lost.';}}
  if(S.view==='christmas')render();
});
/* not in after a while: the answer waits on this device, and goes with the game's next save */
setInterval(()=>{const p=XMS.pend;if(p&&!p.slow&&Date.now()-p.at>8000){p.slow=true;if(S.view==='christmas')render();}},2000);

/* ── the unlocks: everyone who answers letter 5, 10, 15, 20, 24 or 25 gets that letter's pieces; letter 20's answer
   adds its star to the flag's emblems ── */
Object.assign(UNLOCKS,{
  'e-gingerstar':{k:'emblem',n:'Gingerbread Star',src:'xmas'},'ps-bauble':{k:'ppshape',n:'Christmas Bauble',src:'xmas'},'p-frost':{k:'pattern',n:'Frost on Glass',src:'xmas'},
  'c-willowstar':{k:'charge',n:'Willow Star',src:'xmas'},'e-xstar-ada':{k:'emblem',n:'Ada’s Star',src:'xmas'},'e-xstar-craft':{k:'emblem',n:'Workshop Star',src:'xmas'},'e-xstar-street':{k:'emblem',n:'Patchwork Star',src:'xmas'},
  'tb-fairy':{k:'boundary',n:'Fairy Lights',src:'xmas'},'pn-xtree':{k:'pin',n:'Willow Square Tree',src:'xmas'},'p-wrapping':{k:'pattern',n:'Wrapping Paper',src:'xmas'},'ls-x-holly':{k:'seal',n:'Holly Seal',src:'xmas'},'t-lamplighter':{k:'title',n:'the Lamplighter',src:'xmas'},
  'te-lights':{k:'territory',n:'Twenty-Five Lights',src:'xmas'},'sh-snowcap':{k:'shield',n:'Snow-Capped shield',src:'xmas'},'a-holly':{k:'accent',n:'Holly Red',src:'xmas'},'cd-willow':{k:'card',n:'Willow Street at Night',src:'xmas'},'rp-papercrown':{k:'portrait',n:'Paper Crown',src:'xmas'}});
function xmUnlocks(n){
  const out=[];if(!n||n.npc||!n.xm||n.xm.id!==XM_EV.id)return out;
  for(const x of n.xm.c){if(x.id<1)continue;const c=XM_STORY.ch[x.id-1];if(!c)continue;if(c.cz)out.push(...c.cz);const o=c.o[x.o];if(o&&o.x)out.push(o.x);}
  return out;
}
const XM_CZ_ALL=XM_STORY.ch.flatMap(c=>(c.cz||[]).concat(c.o.map(o=>o.x).filter(Boolean)));
UNLOCK_SOURCES.push({earned:n=>xmUnlocks(n),how:id=>{if(!XM_CZ_ALL.includes(id))return null;const d=XM_STORY.ch.findIndex(c=>(c.cz||[]).includes(id)||c.o.some(o=>o.x===id))+1;
  return d===20&&id.startsWith('e-xstar')?'Christmas on Willow Street, 2026: the star chosen in letter 20.':`Christmas on Willow Street, 2026: everyone who answered letter ${d} received it.`;}});
const xmCzName=id=>UNLOCKS[id]?UNLOCKS[id].n:id;
const XM_CZ_KIND={emblem:'Flag emblem',ppshape:'Passport stamp',pattern:'Banner pattern',charge:'Arms charge',boundary:'Border on the map',pin:'Beside the capital',seal:'Letter seal',title:'Epithet',territory:'Land on the map',shield:'Shield',accent:'Colour',card:'Nation card',portrait:'Portrait'};

/* ── the page: the street, the twenty-five windows, the letters ── */
const XM_WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty','twenty-one','twenty-two','twenty-three','twenty-four','twenty-five'];
const XM_WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],XM_MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const xmDayU=t=>{const x=new Date(t);return `${XM_WD[x.getUTCDay()]} ${x.getUTCDate()} ${XM_MO[x.getUTCMonth()]}`;};
function xmLocal(t){try{const x=new Date(t),tm=x.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),ld=`${XM_WD[x.getDay()]} ${x.getDate()} ${XM_MO[x.getMonth()]}`;return ld===xmDayU(t)?tm+' your time':ld+', '+tm+' your time';}catch(e){return '';}}
function xmIn(ms){if(ms<=0)return 'now';const m=Math.round(ms/6e4),d=Math.floor(m/1440),h=Math.floor((m%1440)/60),mm=m%60;
  return d?`in ${d} day${d>1?'s':''}${h?` ${h} h`:''}`:h?`in ${h} h${mm?` ${mm} min`:''}`:`in ${mm} min`;}
/* a window's state: lit (answered), open (the next to answer), wait (arrived, an earlier one first), locked (not yet), closed */
function xmWin(n,d,now){if(XMS.pend&&XMS.pend.d===d&&n===S.nation)return 'pend';if(xmAns(n,d))return 'lit';if(now>=XM_EV.close)return 'closed';if(now<xmAt(d))return 'locked';return d===xmCount(n)+1?'open':'wait';}

/* the street at night: eight houses of Willow Street and the square, the twenty-five numbered windows where the
   calendar puts them, and what the answers built: the tree, the lights, the snowman, the market, the table, the star,
   the shop at number twenty and, last, number nine's window. One drawing, no script, no animation but falling snow
   (left still for reduced motion) */
const XM_WINXY={1:[490,262],2:[324,192],3:[178,132],4:[496,150],5:[26,182],6:[138,194],7:[432,182],8:[324,124],9:[770,124],10:[652,134],11:[616,196],12:[138,132],13:[616,134],14:[714,124],15:[370,124],16:[770,186],17:[76,182],18:[652,196],19:[178,194],20:[714,186],21:[370,192],22:[556,150],23:[232,266],24:[562,262]};
const XM_DOORS=[105,170,283,360,541,648,805];
function xmStar(cx,cy,r,pts){let p='';const k=pts||5;for(let i=0;i<k*2;i++){const a=-Math.PI/2+i*Math.PI/k,rr=i%2?r*.45:r;p+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(1)+','+(cy+rr*Math.sin(a)).toFixed(1);}return p+'Z';}
function xmScene(n,now){
  const f=xmFlags(n,99),k=xmKnows(n),lit=d=>!!xmAns(n,d),nine=lit(23),r=rng(hash('xm-sky'));
  let s=`<svg class="xm-svg" viewBox="0 0 1000 440" role="img" aria-labelledby="xm-scene-t"><title id="xm-scene-t">${esc(xmSceneWords(n,f))}</title>
  <defs><linearGradient id="xm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1629"/><stop offset="1" stop-color="#26385a"/></linearGradient>
  <linearGradient id="xm-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f1b23e"/></linearGradient>
  <radialGradient id="xm-halo"><stop offset="0" stop-color="#f6c945" stop-opacity=".55"/><stop offset="1" stop-color="#f6c945" stop-opacity="0"/></radialGradient></defs>
  <rect width="1000" height="440" fill="url(#xm-sky)"/>`;
  for(let i=0;i<60;i++)s+=`<circle cx="${(r()*1000).toFixed(0)}" cy="${(r()*110).toFixed(0)}" r="${(r()*1.2+.3).toFixed(1)}" fill="#dfe8ff" opacity="${(r()*.6+.3).toFixed(2)}"/>`;
  s+='<circle cx="948" cy="52" r="17" fill="#f3efd9"/><circle cx="941" cy="47" r="17" fill="#13203a" opacity=".25"/><path d="M0 150h60v-30h50v40h70v-50h60v30h90v-40h70v50h80v-30h60v20h90v-45h70v35h80v-25h60v45h80V440H0z" fill="#17233b"/>';
  for(const [x,w,top,pk,col] of [[10,112,160,128,'#7d4f3e'],[122,96,108,0,'#4f6275'],[218,88,150,118,'#3f4450'],[306,108,100,0,'#8a7656'],[414,66,160,0,'#6e5c4c'],[480,122,122,70,'#8e5a4a'],[602,92,116,88,'#5f4a63'],[694,124,104,0,'#3e5d58']]){
    if(pk)s+=`<path d="M${x-4} ${top}L${x+w/2} ${pk}L${x+w+4} ${top}z" fill="#2b2f3a"/><path d="M${x-4} ${top}L${x+w/2} ${pk}L${x+w+4} ${top}" fill="none" stroke="#eef4f8" stroke-width="5" stroke-linejoin="round"/>`;
    s+=`<rect x="${x}" y="${top}" width="${w}" height="${340-top}" fill="${col}"/>`;
    if(!pk)s+=`<rect x="${x-3}" y="${top-6}" width="${w+6}" height="8" fill="#2b2f3a"/><rect x="${x-3}" y="${top-9}" width="${w+6}" height="5" rx="2.5" fill="#eef4f8"/>`;}
  s+='<rect x="36" y="112" width="12" height="24" fill="#5b3a2e"/><rect x="34" y="109" width="16" height="5" rx="2" fill="#eef4f8"/><rect x="574" y="80" width="12" height="26" fill="#6e463a"/><rect x="572" y="77" width="16" height="5" rx="2" fill="#eef4f8"/><rect x="330" y="80" width="12" height="16" fill="#6c5c42"/><rect x="328" y="77" width="16" height="5" rx="2" fill="#eef4f8"/>';
  s+='<rect x="818" y="300" width="182" height="40" fill="#1c2a44"/><path d="M826 326h168M826 334h168" stroke="#5d6b85" stroke-width="2"/>';
  for(let x=830;x<=990;x+=16)s+=`<path d="M${x} 322v18" stroke="#5d6b85" stroke-width="2"/>`;
  s+='<text x="909" y="316" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="9" fill="#8b99b3" letter-spacing="1.5">WILLOW SQUARE</text>';
  /* number six: the old shoe shop, or Mara's bakery for a player whose letters opened it */
  if(k.B){s+='<rect x="18" y="244" width="70" height="14" fill="#2b2f3a"/><text x="53" y="254.5" text-anchor="middle" font-family="Bodoni Moda,Georgia,serif" font-style="italic" font-size="10" fill="#f6c945">Bakery</text><rect x="20" y="262" width="66" height="64" fill="#f3d58a" stroke="#2b2f3a" stroke-width="2"/><path d="M20 304h66" stroke="#8a5a3a" stroke-width="2"/>';
    if(f.bake==='ginger')s+='<path d="M34 302v-16l12-10 12 10v16z" fill="#b97a3e"/><path d="M34 286l12-10 12 10" stroke="#fff" stroke-dasharray="2 2" fill="none"/><path d="M58 302l6-8v8z" fill="#8a5a2a"/>';
    else if(f.bake==='biscuit')for(let i=0;i<5;i++)s+=`<circle cx="${30+i*11}" cy="296" r="4.5" fill="#d29a5a"/>`;
    else for(let i=0;i<3;i++)s+=`<ellipse cx="${34+i*18}" cy="296" rx="8" ry="5.5" fill="#c98a4b"/>`;}
  else s+='<rect x="18" y="244" width="70" height="14" fill="#2b2f3a"/><text x="53" y="254.5" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="8.5" fill="#7d8696" letter-spacing="2">SHOES</text><rect x="20" y="262" width="66" height="64" fill="#1c2638" stroke="#2b2f3a" stroke-width="2"/><path d="M28 314h20l4-6h-12l-2-6h-6z" fill="#2c374d"/>';
  /* number twenty: to let, until letter 15 */
  s+='<rect x="704" y="244" width="86" height="12" fill="#2b2f3a"/>';
  if(!f.shop)s+='<rect x="704" y="258" width="86" height="68" fill="#1c2638" stroke="#2b2f3a" stroke-width="2"/><rect x="726" y="280" width="42" height="16" fill="#e9dcc0"/><text x="747" y="291.5" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="8" fill="#5b3a2e">TO LET</text><path d="M776 326v-34m-5 4h10" stroke="#2c374d" stroke-width="3"/><circle cx="776" cy="288" r="4" fill="#2c374d"/>';
  else{s+=`<text x="747" y="253" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="7.5" fill="#f6c945" letter-spacing="1">${{hall:'WARM ROOM',workshop:'WORKSHOP',exhibit:'EXHIBITION'}[f.shop]}</text><rect x="704" y="258" width="86" height="68" fill="#f3d58a" stroke="#2b2f3a" stroke-width="2"/>`;
    if(f.shop==='hall')s+='<rect x="714" y="306" width="50" height="4" fill="#8a5a3a"/><path d="M718 310v14M760 310v14" stroke="#8a5a3a" stroke-width="2"/><path d="M724 306v-6h6v6M742 306v-6h6v6" fill="#fff" stroke="#8a5a3a"/>';
    if(f.shop==='workshop'){const it={toys:'<circle r="5" fill="#5a8fb0"/>',sew:'<path d="M-4 6v-8c0-3 2-4 4-4s3 2 3 4v8z" fill="#c5624f"/>',carve:`<path d="${xmStar(0,0,6)}" fill="#b98a5a"/>`}[f.craft]||'';for(const [a,b] of [[718,276],[738,276],[758,276],[718,298],[738,298],[758,298]])s+=`<g transform="translate(${a} ${b})">${it}</g>`;s+='<path d="M710 286h56M710 308h56" stroke="#8a5a3a" stroke-width="2"/>';}
    if(f.shop==='exhibit')s+='<rect x="712" y="268" width="18" height="14" fill="#fff" stroke="#8a5a3a" stroke-width="2"/><rect x="736" y="268" width="18" height="14" fill="#fff" stroke="#8a5a3a" stroke-width="2"/><rect x="712" y="290" width="18" height="14" fill="#fff" stroke="#8a5a3a" stroke-width="2"/>'+(f.box==='exhibit'?'<g transform="translate(745 302)"><ellipse rx="7" ry="9" fill="#7a5a3a"/><circle cx="-2.5" cy="-3" r="2" fill="#f3efd9"/><circle cx="2.5" cy="-3" r="2" fill="#f3efd9"/></g>':'');
    s+='<path d="M776 326v-34m-5 4h10" stroke="#5b3a2e" stroke-width="3"/><circle cx="776" cy="288" r="4" fill="#5b3a2e"/>';}
  /* the arch of number twelve, and the courtyard tree behind it */
  s+='<path d="M424 340V280a23 23 0 0 1 46 0v60z" fill="#121a2b"/>';
  if(f.tree==='court')s+='<path d="M447 282l12 34h-7l9 22h-28l9-22h-7z" fill="#2f6a48"/><rect x="440" y="334" width="14" height="6" fill="#8a5a3a"/>';
  for(const [x,w,no] of [[94,22,'6'],[158,24,'7'],[272,22,'9'],[348,24,'11'],[529,24,'14'],[636,24,'17'],[796,18,'20']])
    s+=`<rect x="${x}" y="272" width="${w}" height="68" rx="2" fill="#2a1d1a"/><rect x="${x+3}" y="276" width="${w-6}" height="12" fill="${no==='9'&&!nine?'#1a2232':'#e9c46a'}" opacity=".85"/><text x="${x+w/2}" y="286" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="8.5" fill="#3a2a10">${no}</text>`;
  /* number nine's other windows: curtained until the last window is lit */
  for(const [x,y] of [[232,176],[270,176]])s+=`<rect x="${x}" y="${y}" width="30" height="40" fill="${nine?'url(#xm-lit)':'#1a2232'}" stroke="#0f1828"/>${nine?'':`<path d="M${x} ${y}q8 22 0 40M${x+30} ${y}q-8 22 0 40" stroke="#4a3f52" stroke-width="7" fill="none"/>`}`;
  for(let d=1;d<=25;d++)s+=xmWinSVG(n,d,now,f);
  s+='<rect x="0" y="340" width="1000" height="22" fill="#cfd8e2"/><rect x="0" y="362" width="1000" height="78" fill="#e6ecf2"/><path d="M0 362h1000" stroke="#a9b6c4" stroke-width="2"/><path d="M40 404h120M260 410h140M520 402h90M700 412h130" stroke="#d4dce5" stroke-width="3" stroke-linecap="round"/>';
  for(const x of [226,476,812])s+=`<circle cx="${x+9}" cy="238" r="${f.light==='repair'?42:30}" fill="url(#xm-halo)"/><path d="M${x} 352V234q0-6 7-6h4" stroke="#1a2232" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M${x+4} 228h11l-2 9h-7z" fill="#f6c945" stroke="#1a2232" stroke-width="1.4" stroke-linejoin="round"/>`;
  if(k.G)s+='<text x="476" y="368" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="8" fill="#5d6b85">GERALD</text>';
  if(f.light==='lantern')for(const x of XM_DOORS){const on=x!==283||nine;s+=`<g transform="translate(${x+16} 326)"><rect x="-4" y="-2" width="8" height="12" rx="1.5" fill="${on?'#f6c945':'#4a5368'}" stroke="#1a2232"/>${on?'<circle cy="4" r="10" fill="url(#xm-halo)"/>':''}</g>`;}
  if(f.tree==='door')for(const x of XM_DOORS)s+=`<path d="M${x-26} 340l8-22 8 22z" fill="#2f6a48"/><rect x="${x-20}" y="338" width="4" height="4" fill="#5b3a2e"/>`;
  if(f.tree==='grand'){s+='<rect x="906" y="330" width="12" height="20" fill="#4a3020"/><path d="M912 150L966 250H944L982 334H842L880 250H858z" fill="#2c6646"/>';
    if(f.box==='new')s+='<path d="M876 236q36 14 72 0M864 286q48 18 96 0M850 322q62 14 124 0" stroke="#e05a4a" stroke-width="2.5" fill="none" stroke-dasharray="4 3"/>';
    else{const bc=['#e8bd48','#b8473c','#cfe3f0','#7aa6d6'],rr=rng(hash('xm-baubles'));for(let i=0;i<(f.box==='restore'?11:7);i++){const yy=190+rr()*135,half=(yy-150)*.38;s+=`<circle cx="${(912+(rr()*2-1)*half*.85).toFixed(0)}" cy="${yy.toFixed(0)}" r="3.6" fill="${bc[i%4]}"/>`;}}
    if(f.box==='exhibit')s+='<g transform="translate(894 336)"><ellipse rx="8" ry="10" fill="#7a5a3a"/><circle cx="-3" cy="-4" r="2.4" fill="#f3efd9"/><circle cx="3" cy="-4" r="2.4" fill="#f3efd9"/></g>';}
  if(f.snow){const lift=f.snow==='art'?14:0;
    if(f.snow==='art')s+='<rect x="368" y="338" width="48" height="16" fill="#8b95a5"/><rect x="380" y="343" width="24" height="6" fill="#d8b04a"/>';
    s+=`<g transform="translate(392 ${-lift})"><circle cy="332" r="17" fill="#f4f7fa"/><circle cy="306" r="12" fill="#f4f7fa"/><circle cy="287" r="9" fill="#f4f7fa"/><path d="M-9 296h18" stroke="#b8473c" stroke-width="4"/><path d="M-9 296l-3 10" stroke="#b8473c" stroke-width="3"/><path d="M2 287l9 2-9 2z" fill="#e07b2a"/><circle cx="-3" cy="284" r="1.3" fill="#222"/><circle cx="3" cy="284" r="1.3" fill="#222"/>`
      +(f.snow==='insp'?'<path d="M-10 280h20l-2-7H-8z" fill="#2f4a6b"/><path d="M-12 280h18" stroke="#1d2f45" stroke-width="2.5"/><rect x="12" y="300" width="10" height="14" fill="#e9dcc0" stroke="#5b3a2e"/>':'<path d="M-7 279h14v-9H-7z" fill="#222"/><path d="M-10 279h20" stroke="#222" stroke-width="2"/>')+'</g>';
    if(f.snow==='permit')s+='<path d="M424 352v-36" stroke="#5b3a2e" stroke-width="2"/><rect x="408" y="300" width="34" height="16" fill="#f4efe2" stroke="#5b3a2e"/><text x="425" y="311" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="7" fill="#3a2a10">PERMIT</text>';}
  if(f.mkt){const aw={craft:['#b8473c','#f4efe2'],food:['#2f6a48','#f4efe2'],kids:['#3a6fb0','#f2c94c']}[f.mkt];
    [24,112,200].forEach((x,i)=>{s+=`<path d="M${x+4} 428V384M${x+76} 428V384" stroke="#5b3a2e" stroke-width="3"/><rect x="${x}" y="408" width="80" height="20" fill="#8a5a3a"/>`;
      for(let j=0;j<8;j++)s+=`<path d="M${x+j*10} 372h10v12q-5 5-10 0z" fill="${aw[j%2]}"/>`;
      if(f.mkt==='food')s+=`<path d="M${x+28} 404q-4-6 0-12M${x+40} 404q-4-6 0-12M${x+52} 404q-4-6 0-12" stroke="#f4f7fa" stroke-width="1.6" fill="none" opacity=".8"/>`;
      if(f.mkt==='craft')s+=`<circle cx="${x+22}" cy="404" r="4" fill="#e8bd48"/><circle cx="${x+40}" cy="404" r="4" fill="#7aa6d6"/><circle cx="${x+58}" cy="404" r="4" fill="#b8473c"/>`;
      if(f.mkt==='kids'&&i===1)s+=`<path d="M${x+40} 360l-22 12h44z" fill="#f2c94c"/>`;});}
  if(f.meal){s+='<rect x="470" y="400" width="512" height="6" fill="#f4f7fa"/><rect x="470" y="406" width="512" height="5" fill="#b98a5a"/>';
    for(let x=480;x<980;x+=40)s+=`<path d="M${x} 411v18" stroke="#5b3a2e" stroke-width="2"/>`;
    const rr=rng(hash('xm-table')),pal=['#e8bd48','#b8473c','#7c9a5a','#c98a4b','#d97b6c','#f4efe2'];
    for(let x=484;x<976;x+=f.meal==='courses'?24:16)s+=f.meal==='bakery'?`<ellipse cx="${x}" cy="397" rx="7" ry="4" fill="#c98a4b"/>`:`<ellipse cx="${x}" cy="398" rx="${f.meal==='courses'?7:5}" ry="3" fill="${f.meal==='courses'?'#f4efe2':pal[Math.floor(rr()*pal.length)]}"/>`;
    if(f.invite==='chair')s+='<rect x="984" y="384" width="12" height="16" fill="#b98a5a"/><rect x="985" y="388" width="10" height="5" fill="#f4efe2"/>';}
  if(f.star){const col={ada:'#f2c94c',craft:{carve:'#b98a5a',sew:'#d97b6c',toys:'#c9ced6'}[f.craft]||'#e8bd48',street:'#e8bd48'}[f.star],at=f.tree==='grand'?[912,146,13]:f.tree==='court'?[447,276,8]:[528,57,11];
    if(f.tree==='door')s+='<path d="M330 70Q541 40 700 80" stroke="#8b99b3" stroke-width="1.2" fill="none"/>';
    s+=`<circle cx="${at[0]}" cy="${at[1]}" r="${at[2]*2.4}" fill="url(#xm-halo)"/><path d="${xmStar(at[0],at[1],at[2],f.star==='ada'?7:5)}" fill="${col}" stroke="${f.star==='street'?'#b8473c':'#7a5200'}" stroke-width="${f.star==='street'?1.6:.8}"${f.star==='street'?' stroke-dasharray="3 2"':''}/>`;}
  return s+'</svg>';
}
/* the snow over the street: the same 46 flakes, from the same seed, where the circles were (cx of 1000, cy of 440); and
   the ring round each window ready to open (its edge: 3 wide, centred on the window's outline) */
function xmSnow(n,now){
  const rs=rng(hash('xm-snow'));let s='<div class="xm-snow" aria-hidden="true">';
  if(n)for(let d=1;d<=25;d++){if(xmWin(n,d,now)!=='open')continue;
    const [x,y,w,h,r]=d===25?[541-14.5,98-14.5,29,29,1]:[XM_WINXY[d][0]-1.5,XM_WINXY[d][1]-1.5,33,43,0];
    s+=`<b class="xm-ring${r?' r':''}" style="left:${(x/10).toFixed(2)}%;top:${(y/4.4).toFixed(2)}%;width:${(w/10).toFixed(2)}%;height:${(h/4.4).toFixed(2)}%"></b>`;}
  for(let i=0;i<46;i++){const d=(rs()*9).toFixed(1),cx=rs()*1000,cy=rs()*380,r=rs()*1.6+.6,op=(rs()*.5+.4).toFixed(2);
    s+=`<i style="animation-delay:-${d}s;left:${((cx-r)/10).toFixed(2)}%;top:${((cy-r)/4.4).toFixed(2)}%;width:${(r/5).toFixed(2)}%;opacity:${op}"></i>`;}
  return s+'</div>';
}
function xmWinSVG(n,d,now,f){
  const st=xmWin(n,d,now),round=d===25,[x,y]=round?[541,98]:XM_WINXY[d];
  const fill={lit:'url(#xm-lit)',pend:'url(#xm-lit)',open:'#22324d',wait:'#1e2b44',locked:'#2a3754',closed:'#1a2232'}[st];
  const stroke={lit:'#7a5200',pend:'#f6c945',open:'#f6c945',wait:'#c9a640',locked:'#141d31',closed:'#141d31'}[st];
  const dash=st==='wait'||st==='pend'?' stroke-dasharray="4 3"':'',sw=st==='open'?3:dash?2:1.2,op=st==='pend'?' fill-opacity=".45"':'';
  const ink={lit:'#5a3a08',pend:'#5a3a08',open:'#ffe9a8',wait:'#d9c27a',locked:'#6b7da0',closed:'#c9ced6'}[st];
  let g=`<g class="xm-w s-${st}" data-xm="win" data-d="${d}">`;
  if(round)g+=`<circle class="xm-g" cx="${x}" cy="${y}" r="13" fill="${fill}"${op} stroke="${stroke}" stroke-width="${sw}"${dash}/><text x="${x}" y="${y+3.5}" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="10" font-weight="500" fill="${ink}">25</text>`;
  else{g+=`<rect class="xm-g" x="${x}" y="${y}" width="30" height="40" rx="1" fill="${fill}"${op} stroke="${stroke}" stroke-width="${sw}"${dash}/>`;
    if(st==='lit'){
      if(d===23)g+=`<path d="${xmStar(x+15,y+22,7)}" fill="#dfe5ea" stroke="#6b7480" stroke-width=".8"/>`;
      else if(f.win==='star')g+=`<path d="${xmStar(x+15,y+22,6)}" fill="#fff8e0" stroke="#c98a1c" stroke-width=".8"/>`;
      else if(f.win==='candle')g+=`<rect x="${x+13}" y="${y+22}" width="4" height="13" fill="#fffdf4" stroke="#c98a1c" stroke-width=".6"/><path d="M${x+15} ${y+14}c2 2 2 4 0 6-2-2-2-4 0-6z" fill="#e2731c"/>`;
      else if(f.win==='paint')g+=`<path d="M${x+2} ${y+34}q8-9 13-3t13-3v10H${x+2}z" fill="#ffffff" opacity=".9"/><path d="M${x+20} ${y+30}l4-10 4 10z" fill="#3f7a52"/><circle cx="${x+9}" cy="${y+18}" r="2" fill="#ffffff"/>`;
      g+=`<path d="M${x} ${y+40}h30" stroke="#eef4f8" stroke-width="3"/>`;}
    if(st==='closed')g+=`<rect x="${x+1}" y="${y+1}" width="13.5" height="38" fill="#59606d"/><rect x="${x+15.5}" y="${y+1}" width="13.5" height="38" fill="#59606d"/><path d="M${x+3} ${y+10}h10M${x+3} ${y+18}h10M${x+3} ${y+26}h10M${x+18} ${y+10}h10M${x+18} ${y+18}h10M${x+18} ${y+26}h10" stroke="#454b57" stroke-width="1.2"/>`;
    g+=`<text x="${x+4}" y="${y+11}" font-family="IBM Plex Mono,monospace" font-size="9.5" font-weight="500" fill="${ink}">${d}</text>`;}
  if(XM_CZD.includes(d)){const [mx,my]=round?[x+12,y-11]:[x+25,y+5];g+=`<path d="${xmStar(mx,my,5)}" fill="#c9b3ff" stroke="#2a1a50" stroke-width=".8"/>`;}
  return g+'</g>';
}
function xmSceneWords(n,f){
  const w=[`Willow Street at night, ${xmCount(n)} of 25 windows lit`];
  if(f.tree)w.push({grand:'a grand tree in the square',court:'a small tree in the courtyard of number twelve',door:'a small tree on every doorstep'}[f.tree]);
  if(f.snow)w.push({permit:'a snowman with a permit',art:'a snowman on a plinth',insp:'a snowman in an inspector’s cap'}[f.snow]);
  if(f.mkt)w.push({craft:'craft stalls',food:'food stalls',kids:'a children’s carousel'}[f.mkt]);
  if(f.meal)w.push('the Longest Table');if(f.star)w.push('a star at the top');
  return w.join(', ')+'.';
}

/* keepsake pictures for the Christmas case (40 × 40) */
const XM_IC={
plaque:'<rect x="7" y="12" width="26" height="16" rx="2" fill="#d8b04a"/><circle cx="11" cy="20" r="1.3" fill="currentColor"/><circle cx="29" cy="20" r="1.3" fill="currentColor"/><path d="M15 18h10M15 22h7"/>',
box:'<rect x="7" y="17" width="26" height="15" rx="1.5" fill="#c9a36b"/><rect x="5" y="12" width="30" height="6" rx="1.5" fill="#b38a52"/><path d="M16 23h8"/>',
seal:'<path d="M9 22c0-8 5-12 11-12s11 4 11 12-5 10-11 10S9 30 9 22z" fill="#d9bf86"/><circle cx="20" cy="22" r="5.5"/><path d="M17.5 22h5M20 19.5v5"/>',
bauble:'<path d="M20 5v4"/><rect x="16.5" y="9" width="7" height="4" rx="1" fill="#d8b04a"/><circle cx="20" cy="24" r="10.5" fill="#b8473c"/><path d="M12.5 22c5 3 10 3 15 0" stroke="#fff" stroke-opacity=".7"/>',
chain:'<ellipse cx="12" cy="20" rx="6" ry="4" stroke="#c0392b" stroke-width="2.4"/><ellipse cx="20" cy="20" rx="6" ry="4" stroke="#2e8b57" stroke-width="2.4"/><ellipse cx="28" cy="20" rx="6" ry="4" stroke="#d8a21a" stroke-width="2.4"/>',
crown:'<path d="M8 29l-1-14 7 6 6-9 6 9 7-6-1 14z" fill="#f1e3b5"/><path d="M8 29h24"/>',
paper:'<path d="M11 6h13l6 6v22H11z" fill="#f4efe2"/><path d="M24 6v6h6M15 18h11M15 22h11M15 26h7"/>',
ticket:'<path d="M6 13h28v4a3 3 0 0 0 0 6v4H6v-4a3 3 0 0 0 0-6z" fill="#f1d27a"/><path d="M14 13v14" stroke-dasharray="2 2"/>',
can:'<path d="M10 16h16v15H10z" fill="#7fa7b5"/><path d="M26 20l8-6M13 16c0-5 10-5 10 0"/>',
star:'<path d="M20 5l4.2 9.3 10.1 1-7.6 6.8 2.2 9.9L20 26.9 11.1 32l2.2-9.9-7.6-6.8 10.1-1z" fill="#e8bd48"/>',
candle:'<rect x="16" y="17" width="8" height="16" rx="1" fill="#f4efe2"/><path d="M20 17v-3"/><path d="M20 5c3.4 3 3.4 6.4 0 8.5-3.4-2.1-3.4-5.5 0-8.5z" fill="#f2b632" stroke="#d4891c"/>',
pane:'<rect x="9" y="7" width="22" height="27" rx="1" fill="#bcd6e6"/><path d="M20 7v27M9 20h22"/><circle cx="14.5" cy="13.5" r="2.2" fill="#f2b632" stroke="none"/>',
loaf:'<path d="M6 27c0-9 6-14 14-14s14 5 14 14c0 2-2 3-4 3H10c-2 0-4-1-4-3z" fill="#c98a4b"/><path d="M14 18l3 7M20 16l3 8M26 18l2 6"/>',
biscuit:'<circle cx="20" cy="20" r="12" fill="#d29a5a"/><text x="20" y="24.5" text-anchor="middle" font-size="11" font-family="IBM Plex Mono,monospace" fill="#5a3a1a" stroke="none">14</text>',
house:'<path d="M8 33V18l12-10 12 10v15z" fill="#b97a3e"/><path d="M8 18l12-10 12 10" stroke="#fff" stroke-dasharray="2 2"/><rect x="17" y="24" width="6" height="9" fill="#7a4a22"/>',
bulb:'<path d="M14 18a6 6 0 1 1 12 0c0 3-2 4-2.5 7h-7c-.5-3-2.5-4-2.5-7z" fill="#f6d36b"/><path d="M17 28h6M17.5 31h5"/>',
lantern:'<path d="M16 9h8M20 5v4"/><rect x="13" y="11" width="14" height="19" rx="2" fill="#f6d36b"/><path d="M13 16h14M13 25h14M11 32h18"/>',
cap:'<path d="M8 24c0-8 5-12 12-12s12 4 12 12z" fill="#2f4a6b"/><path d="M6 24h22c3 0 6 1 7 3H8z" fill="#1d2f45"/><circle cx="20" cy="17" r="2" fill="#e8bd48" stroke="none"/>',
bag:'<path d="M11 13h18l-2 20H13z" fill="#d6b48a"/><path d="M11 13l2-5h14l2 5"/><circle cx="17" cy="24" r="2" fill="#7a4a22" stroke="none"/><circle cx="23" cy="27" r="2" fill="#7a4a22" stroke="none"/>',
chair:'<path d="M13 6h12v14H13z" fill="#b98a5a"/><path d="M13 6v28M25 20v14M11 20h16M13 27h12"/>',
cloth:'<path d="M7 11c4-3 8 3 13 0s9 3 13 0v19c-4 3-8-3-13 0s-9-3-13 0z" fill="#d97b6c"/><path d="M7 18c4-3 8 3 13 0s9 3 13 0" stroke="#fff" stroke-opacity=".75"/>',
music:'<path d="M11 6h18v28H11z" fill="#f4efe2"/><path d="M14 12h12M14 16h12M14 20h12"/><circle cx="17" cy="28" r="2" fill="currentColor"/><path d="M19 28v-7"/>',
triangle:'<path d="M20 7l11 22H9z"/><path d="M28 9l6-4" stroke-width="2"/>',
xray:'<rect x="8" y="8" width="24" height="24" rx="2" fill="#2b3442"/><path d="M20 12l2 4 4 .5-3 2.5 1 4-4-2-4 2 1-4-3-2.5 4-.5z" stroke="#cfe3f0"/><path d="M13 28h8M26 25v5" stroke="#cfe3f0"/>',
bird:'<ellipse cx="18" cy="22" rx="10" ry="7" fill="#5a8fb0"/><circle cx="25" cy="16" r="5" fill="#5a8fb0"/><path d="M30 16l4 1-4 1M13 29v4M21 29v4M9 20l-4-4"/>',
mitten:'<path d="M14 33V17c0-6 3-9 7-9s6 3 6 8v4l3-3c2 0 3 2 2 4l-5 6v6z" fill="#c5624f"/><path d="M14 29h13" stroke="#fff"/>',
cup:'<path d="M9 18h20v8a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" fill="#8fb3a8"/><path d="M29 20c4 0 4 6 0 6M15 14c0-3 3-3 3-6M21 14c0-3 3-3 3-6"/>',
book:'<path d="M9 8h20v26H9z" fill="#7a4a6e"/><path d="M12 8v26M15 14h10"/>',
sledge:'<path d="M5 29h25c3 0 4-2 4-4"/><path d="M10 29v-6M26 29v-6"/><rect x="8" y="19" width="20" height="4" fill="#b98a5a"/>',
plate:'<ellipse cx="20" cy="22" rx="14" ry="8" fill="#eef2f4"/><ellipse cx="20" cy="22" rx="8" ry="4.5"/>',
bowl:'<path d="M7 19h26c0 8-6 13-13 13S7 27 7 19z" fill="#c7a27c"/><path d="M15 15c0-3 2-3 2-6M23 15c0-3 2-3 2-6"/>',
badge:'<circle cx="20" cy="16" r="9" fill="#d8b04a"/><path d="M15 24l-3 10 8-4 8 4-3-10"/><circle cx="20" cy="16" r="4.5"/>',
vest:'<path d="M12 8l4 3h8l4-3 4 6-3 4v16H11V18l-3-4z" fill="#d6e83a"/><path d="M11 24h18" stroke="#c0c6cc" stroke-width="2.5"/>',
hook:'<path d="M20 7v13a6 6 0 1 1-6 6" stroke-width="2.4"/><circle cx="20" cy="7" r="2.2" fill="currentColor"/>',
table:'<rect x="5" y="15" width="30" height="5" fill="#b98a5a"/><path d="M9 20v13M31 20v13M14 20v8M26 20v8"/>',
pen:'<path d="M9 31l3-8L27 8l5 5-15 15z" fill="#2f4a6b"/><path d="M9 31l3-3"/>',
stamp:'<rect x="8" y="8" width="24" height="24" fill="#f4efe2" stroke-dasharray="2 1.6"/><rect x="12" y="12" width="16" height="16" fill="#6f8fb3"/><path d="M16 23l4-6 4 6"/>',
globe:'<circle cx="20" cy="17" r="12" fill="#cfe3f0"/><path d="M11 34h18l-2-6H13z" fill="#7a4a22"/><path d="M20 9l5.5 12h-11z" fill="#3f7a52" stroke="none"/><circle cx="20" cy="8.5" r="1.8" fill="#e8bd48" stroke="none"/>'};
const xmIcon=(k,cls)=>`<svg class="${cls||'xm-ic'}" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${XM_IC[k]||XM_IC.paper}</svg>`;
/* the snow globe, drawn from the answers */
function xmGlobeSVG(n){
  const f=xmFlags(n,99),t=f.tree||'grand',tr=t==='door'?'<path d="M22 40l3-7 3 7zM34 40l3-7 3 7zM46 40l3-7 3 7z" fill="#3f7a52"/>':t==='court'?'<path d="M31 40l5-12 5 12z" fill="#3f7a52"/>':'<path d="M28 40l8-22 8 22z" fill="#3f7a52"/>';
  return `<svg class="xm-globe-svg" viewBox="0 0 72 72" aria-hidden="true" focusable="false"><circle cx="36" cy="32" r="26" fill="#cfe3f0" stroke="#7f9fb3" stroke-width="1.2"/><rect x="14" y="40" width="44" height="3" fill="#eef4f8"/><rect x="17" y="30" width="10" height="10" fill="#8e5a4a"/><rect x="45" y="29" width="10" height="11" fill="#5f4a63"/><rect x="19.5" y="32.5" width="5" height="5" fill="#f4c450"/><rect x="47.5" y="32" width="5" height="5" fill="#f4c450"/>${tr}<path d="${xmStar(36,t==='grand'?17:t==='court'?26:24,2.6,f.star==='ada'?7:5)}" fill="#e8bd48"/><path d="M16 58h40l-4 10H20z" fill="#7a4a22"/><g fill="#fff"><circle cx="24" cy="16" r="1"/><circle cx="48" cy="14" r="1"/><circle cx="54" cy="24" r="1"/><circle cx="18" cy="26" r="1"/><circle cx="40" cy="10" r="1"/></g></svg>`;
}
const xmGlobeWords=n=>xmFill(XM_STORY.globe,{n,d:99,fam:xmFamOf(n),F:XM_STORY.fam[xmFamOf(n)],k:xmKnows(n),f:xmFlags(n,99)});
const xmResChips=g=>RES.filter(r=>g[r]).map(r=>`<span class="xm-res">${resIco(r)}+${g[r]} ${esc(resName(r))}</span>`).join('');
/* a Customise piece as a small picture (where the game can draw one) and its name */
function xmCzPic(id){
  const u=UNLOCKS[id];if(!u)return '';
  try{
    if(u.k==='emblem')return `<svg viewBox="0 0 100 100" class="xm-czp" aria-hidden="true">${czEmblemSVG(id,50,50,38,'#e8bd48')}</svg>`;
    if(u.k==='charge')return `<svg viewBox="0 0 100 100" class="xm-czp" aria-hidden="true">${czCharge(id.slice(2),'#e8bd48','#151515')}</svg>`;
    if(u.k==='pattern')return `<span class="xm-czp xm-czpat">${czPatSVG(id,7,1)}</span>`;
    if(u.k==='territory'||u.k==='boundary')return `<span class="xm-czp">${ctgLandSVG(S.nation,{mini:1,[u.k==='territory'?'te':'tb']:id})}</span>`;
    if(u.k==='pin')return `<span class="xm-czp">${pnSVG(id,S.nation)}</span>`;
    if(u.k==='ppshape')return `<svg class="xm-czp" viewBox="0 0 122 66" aria-hidden="true">${ppStampBody({sh:id,bd:'pb-single',ink:'pi-red',ic:'',t1:'Willow St',t2:'25 LIGHTS',nm:'Willow St'},XM_EV.start,'xmps'+(++czSeq),false)}</svg>`;
  }catch(e){}
  return `<span class="xm-czp xm-czt">${esc(u.n)}</span>`;
}

/* ── the page (#christmas): the calendar; a letter (XMS.open); what came of an answer (XMS.res) ── */
function xmView(){
  const n=S.nation;if(!n)return '';
  if(!XMC.known&&!XMC.busy&&S.mode==='world')xmSync().then(()=>{if(S.view==='christmas')render();});
  const now=xmNow();
  const pv=xmPreview()?`<p class="xm-pv" role="note"><b>Preview</b> · the calendar at ${esc(xmDayU(now))} ${String(new Date(now).getUTCHours()).padStart(2,'0')}:${String(new Date(now).getUTCMinutes()).padStart(2,'0')} UTC. Answers here stay in this tab and give nothing. <a href="${esc(location.pathname)}#christmas">Leave the preview</a></p>`:'';
  if(XMS.res!=null&&xmAns(n,XMS.res))return pv+xmResultHTML(n,XMS.res,now);
  if(XMS.open!=null)return pv+xmLetterHTML(n,XMS.open,now);
  return pv+xmCalHTML(n,now);
}
function xmCalHTML(n,now){
  const ph=xmPhase(now),done=xmCount(n),arr=xmArrived(now),wait=ph==='live'?arr-done:0,pre=xmAns(n,0);
  const pips=Array.from({length:25},(_,i)=>`<i class="${i<done?'on':ph==='live'&&i<arr?'wait':''}"></i>`).join('');
  let main='',act='';
  if(ph==='before')main=`<p class="xm-say">The street is quiet for now. The first note arrives ${esc(xmDayU(XM_EV.pre))} at 00:00 UTC, ${esc(xmIn(XM_EV.pre-now))}.</p>`;
  else if(ph==='pre')main=`<p class="xm-say">The first letter arrives ${esc(xmDayU(XM_EV.start))} at 00:00 UTC (${esc(xmLocal(XM_EV.start))}), ${esc(xmIn(XM_EV.start-now))}.</p>`;
  else if(ph==='closed')main=`<p class="xm-say">The calendar closed on ${esc(fmtDayUTC(XM_EV.close))}. You lit ${XM_WORDS[done]} of twenty-five windows.</p><p class="hint">Your letters, your answers and your gifts stay here to read.</p>`;
  else if(done===25){main='<p class="xm-say">All twenty-five lights are lit. Merry Christmas from Willow Street.</p>';act='<button type="button" class="btn ghost" data-xm="open" data-d="25">Read Ada’s letter again</button>';}
  else{main=wait>0?`<p class="xm-say">${cap1(XM_WORDS[wait])} letter${wait>1?'s are':' is'} waiting.</p>`:'<p class="xm-say">You are up to date.</p>';
    if(wait>0)act=`<button type="button" class="btn" data-xm="open" data-d="${done+1}">Open letter ${done+1} · ${esc(XM_STORY.ch[done].t)}</button>${wait>1?'<p class="hint">They open one after another, with no waiting in between. Nothing is lost for answering late.</p>':''}`;}
  const times=[];
  if(ph!=='closed'){
    times.push(['Every day','A new letter at 00:00 UTC ('+esc(xmLocal(XM_EV.start).replace(/^.*?, /,''))+'), 1 to 25 December']);
    if((ph==='live'||ph==='pre')&&arr<25)times.push(['Next',`Letter ${arr+1} arrives ${esc(xmDayU(xmAt(arr+1)))} at 00:00 UTC, ${esc(xmIn(xmAt(arr+1)-now))}`]);
    if(ph==='live'&&arr===25)times.push(['Arrived','All twenty-five letters have arrived']);
    times.push(['Answer by',`${esc(fmtDayUTC(XM_EV.close-60e3))}, 23:59 UTC. After that the calendar is a record you can read`]);}
  const keeps=xmRec(n).filter(x=>x.id>0).map(x=>{const o=xmOpt(xmCtx(n,x.id),x.id,x.o);return o&&o.k?`<span title="${esc(o.k[0])}">${xmIcon(o.k[1])}</span>`:'';}).join('');
  const czGot=xmPreview()?[]:xmUnlocks(n);
  const czDays=`<div class="xm-czdays"><p class="lbl">Customise gifts</p><p>${XM_CZD.map(d=>{const g=!!xmAns(n,d),c=XM_STORY.ch[d-1].cz;return `<span class="xm-czd${g?' got':''}"><b>${d}</b> ${c.length>1?XM_WORDS[c.length]+' pieces':esc(xmCzName(c[0]))}${g?' ✓':''}</span>`;}).join('')}</p></div>`;
  const tiles=Array.from({length:25},(_,i)=>xmTile(n,i+1,now)).join('');
  const preCard=ph!=='before'?xmPreCard(n,now):'';
  return `<header class="vh xm-vh"><p class="eyebrow">Seasonal story · 1 December to 6 January</p><h1>Christmas on Willow Street</h1><p class="xm-sub">The Twenty-Five Lights</p>
    <p>Willow Street’s Christmas has been cancelled, and Ada Bell wants twenty-five lit windows by Christmas Day. Mara Bell writes to ${esc(XM_STORY.fam[xmFamOf(n)].house)} once a day. Every answer lights a window and brings a gift. These letters sit beside your edicts and never take an edict slot.</p></header>
  ${preCard}
  <figure class="xm-scene"><div class="xm-scene-x"><div class="xm-art">${xmScene(n,now)}${xmSnow(n,now)}</div></div><figcaption class="xm-cap"><span class="xm-swipe"><b>Swipe the street sideways.</b></span><span class="xm-key"><i class="k-lit"></i>Answered</span><span class="xm-key"><i class="k-open"></i>Ready to open</span><span class="xm-key"><i class="k-wait"></i>Arrived, answer the one before first</span><span class="xm-key"><i class="k-lock"></i>Not arrived yet</span><span class="xm-key"><i class="k-closed"></i>Closed unanswered</span><span class="xm-key"><svg width="13" height="13" viewBox="0 0 20 20" aria-hidden="true"><path d="${xmStar(10,10.5,9)}" fill="#c9b3ff" stroke="#2a1a50"/></svg>Customise gifts</span><span>Tap a window, or use the list below.</span></figcaption></figure>
  <section class="xm-status" aria-label="Progress">
    <div><p class="xm-count"><b>${done}</b> of 25 lights lit</p><div class="xm-pips" aria-hidden="true">${pips}</div>${main}${act}${XMS.err&&XMS.open==null?`<p class="xm-err" role="alert">${esc(XMS.err)}</p>`:''}</div>
    <div>${times.length?`<ul class="xm-times">${times.map(([a,b])=>`<li><b>${esc(a)}</b><span>${b}</span></li>`).join('')}</ul>`:''}
      ${done?`<div><p class="lbl">Your Christmas case · ${done} keepsake${done>1?'s':''} <button type="button" class="linkish small" data-xm="case">in the Museum</button></p><p class="xm-case">${keeps}</p></div>`:''}
      ${czGot.length?`<p class="xm-czgot">${czGot.map(id=>`<span class="chip">${esc(xmCzName(id))}</span>`).join(' ')}</p>`:''}
      ${czDays}</div>
  </section>
  <section class="section xm-sec" aria-labelledby="xm-all-h"><h2 class="h2" id="xm-all-h">All twenty-five letters</h2><ul class="xm-grid">${tiles}</ul></section>
  ${done||pre?`<section class="section xm-sec" id="xm-file"><details${ph==='closed'?' open':''}><summary class="h2">The correspondence so far</summary><ol class="xm-file">${xmRec(n).map(x=>{const c=xmCh(x.id),o=xmOpt(xmCtx(n,x.id),x.id,x.o);return o?`<li><span class="xm-fn">${x.id?roman(x.id):'0'}</span><span><b>${esc(c.t)}</b><span class="xm-fo">Answered ${esc(fmtDate(x.t))} · ${esc(cap1(o.fx))}</span><span class="xm-fr">${esc(o.r)}</span></span></li>`:'';}).join('')}</ol></details></section>`:''}`;
}
function xmPreCard(n,now){
  const a=xmAns(n,0),c=XM_STORY.pre;
  if(a){const o=xmOpt(xmCtx(n,0),0,a.o);return `<section class="xm-prec done"><p class="lbl">Before the first light</p><p><b>${esc(c.t)}</b> · answered. ${esc(o?cap1(o.fx)+'.':'')} <button type="button" class="linkish small" data-xm="open" data-d="0">Read it again</button></p></section>`;}
  if(now>=XM_EV.close)return '';
  return `<section class="xm-prec"><p class="lbl">Before the first light</p><p><b>A note has been pushed under the door.</b> Answer it, any way you like, for ${XM_LAND} land credits.</p><p><button type="button" class="btn" data-xm="open" data-d="0">Read the note</button></p></section>`;
}
function xmTile(n,d,now){
  const st=xmWin(n,d,now),c=XM_STORY.ch[d-1],a=xmAns(n,d);
  const t=st==='locked'?`Letter ${d}`:c.t;
  const s={lit:a?cap1(xmOpt(xmCtx(n,d),d,a.o).fx):'',pend:'Sending your answer…',open:'Ready to open',wait:`Arrived ${xmDayU(xmAt(d))} · answer letter ${xmCount(n)+1} first`,locked:`Arrives ${xmDayU(xmAt(d))}`,closed:'Closed unanswered'}[st];
  const can=st!=='locked'&&st!=='closed';
  return `<li><button type="button" class="xm-tile ${st}"${can?` data-xm="open" data-d="${d}"`:' aria-disabled="true"'} aria-label="${esc(`Letter ${d}: ${t}. ${s}`)}"><span class="n">${d}</span><span class="t">${esc(t)}</span><span class="s">${esc(s)}</span>${c.cz?`<span class="ctag">+${c.cz.length} for Customise</span>`:''}</button></li>`;
}
function xmLetterHTML(n,d,now){
  const c=xmCh(d),a=xmAns(n,d),st=d===0?(a?'lit':now<XM_EV.pre?'locked':now>=XM_EV.close?'closed':'open'):xmWin(n,d,now);
  const back='<button type="button" class="back" data-xm="cal">← Christmas on Willow Street</button>';
  if(st==='locked'||!c)return `${back}<div class="empty"><p class="empty-h">This letter has not arrived yet</p><p>It arrives ${esc(xmDayU(xmAt(d)))} at 00:00 UTC.</p></div>`;
  if(st==='wait'){const nx=xmCount(n)+1;return `${back}<article class="paper xm-paper"><p class="form-code">Christmas letter ${d} of 25 · arrived ${esc(fmtDayUTC(xmAt(d)))}</p><h1 class="xm-lt">${esc(c.t)}</h1>
    <p class="issue-recap ws-recap" role="note"><span class="issue-recap-from">This letter has arrived and is waiting for you.</span><span>Mara writes in order, and this letter depends on what you answer before it. Answer letter ${nx}, “${esc(XM_STORY.ch[nx-1].t)}”, first; the ones after it open straight away.</span></p>
    <p><button type="button" class="btn" data-xm="open" data-d="${nx}">Open letter ${nx}</button></p></article>`;}
  const C=xmCtx(n,d),F=C.F,ada=c.from==='ada',done=!!a;
  const prev=d>1?xmAns(n,d-1):null;
  const recap=prev?`<p class="issue-recap ws-recap" role="note"><span class="issue-recap-from">Letter ${roman(d-1)}, “${esc(XM_STORY.ch[d-2].t)}”</span><span>Your answer: ${esc(cap1(xmOpt(xmCtx(n,d-1),d-1,prev.o).fx))}.</span></p>`:'';
  const wait=xmPhase(now)==='live'?xmArrived(now)-xmCount(n):0;
  const ahead=!done&&d>0&&wait>1?`<p class="hint">Arrived ${esc(xmDayU(xmAt(d)))}. After this one, ${wait-1===1?'one more letter is':XM_WORDS[wait-1]+' more letters are'} waiting.</p>`:'';
  const paras=c.q.map(p=>xmFill(p,C)).filter(Boolean).map(p=>/^“.*”$/.test(p)&&d===6?`<p class="xm-quote">${esc(p)}</p>`:`<p>${esc(p)}</p>`).join('');
  const L=`<div class="ws-letter xm-letter"><p class="ws-addr">${ada?'Ada Bell (aged nine and three-quarters)':'Mara Bell'}<br>14 Willow Street<br>${esc(n.capital||'')}</p><p class="ws-to">${ada?`Dear ${esc(F.house.replace(/^the /,''))} (and whoever reads these),`:esc(F.to)}</p>${paras}<p class="ws-sign">${ada?'Love from':'Warmly,'}<span class="ws-name">${ada?'Ada Bell':'Mara Bell'}</span>${ada&&C.f.org==='cttee'?'<span class="xm-sec-sig">Secretary</span>':''}</p></div>`;
  const czB=c.cz?xmCzBlock(c,d,done):'',globe=d===25&&!done?`<div class="xm-globe">${xmGlobeSVG(n)}<div><p class="lbl">Commemorative keepsake · for everyone who answers letter 25</p><p><b>Christmas on Willow Street — 2026</b></p><p class="hint">A snow globe for your Museum. Its scene and the words on its base come from your own answers.</p></div></div>`:'';
  const land=d===0&&!done?`<p class="xm-land" role="note"><b>+${XM_LAND} land credits</b> for answering, whichever answer you give.</p>`:'';
  const closed=st==='closed'&&!done;
  const opts=c.o.map((x,i)=>{
    const o=xmOpt(C,d,i),mine=done&&a.o===i,not=done&&!mine;
    const gift=not||d===0?'':`<div class="xm-gift">${xmIcon(o.k[1])}<span class="g-k">${mine?'You received':'Gift'} · Christmas keepsake</span><span class="g-n">${esc(o.k[0])}</span><span class="g-d">${esc(o.k[2])}</span><span class="g-r">${xmResChips(o.g)}${o.x?`<span class="chip">Flag emblem: ${esc(xmCzName(o.x))}</span>`:''}</span></div>`;
    let tail='';
    if(!done&&!closed&&XMS.pick===i)tail=`<div class="xm-confirm" role="group" aria-label="Confirm answer ${i+1}"><p><b>Answer with ${i+1}?</b> ${d===0?`You receive ${XM_LAND} land credits.`:`You receive <b>${esc(o.k[0])}</b>${RES.filter(r=>o.g[r]).map(r=>`, ${o.g[r]} ${esc(resName(r))}`).join('')}${o.x?`, the flag emblem ${esc(xmCzName(o.x))}`:''}${c.cz?`, and ${c.cz.length>1?XM_WORDS[c.cz.length]+' pieces for Customise':esc(xmCzName(c.cz[0]))}`:''}${d===25?' and the snow globe':''}.`}</p><p class="hint">Each letter is answered once: the other gifts go unclaimed, and Mara will remember what you chose.${RES.some(r=>o.g[r])?' Gifts can take a store above its storage limit; income to that store waits until some is used.':''}</p><div class="row"><button type="button" class="btn" data-xm="seal" data-d="${d}" data-i="${i}">Confirm and seal</button><button type="button" class="btn ghost" data-xm="unpick">Back</button></div></div>`;
    return `<li class="opt xm-opt${mine?' mine':''}${not?' not':''}"><span class="opt-n" aria-hidden="true">${i+1}</span><div class="opt-b"><p>${esc(o.say)}</p>${gift}${mine?'<p class="xm-mine">Your answer</p>':''}${not?'<p class="hint">Not chosen</p>':''}${!done&&!closed&&XMS.pick!==i?`<p><button type="button" class="btn ghost" data-xm="pick" data-i="${i}">Choose this</button></p>`:''}${tail}</div></li>`;
  }).join('');
  const out=done?`<div class="ws-out"><h2 class="lbl-h">From Willow Street</h2><p>${esc(xmOpt(C,d,a.o).r)}</p></div>`:'';
  return `${back}<article class="paper xm-paper">
    <p class="form-code">${d?`Christmas letter ${d} of 25`:'Before the first light'} · Willow Street · ${esc(F.body)} of ${esc(n.name)} · ${esc(fmtDayUTC(xmAt(d)))}</p>
    <p><span class="edict-story">Seasonal story · ${d?`Letter ${roman(d)} of XXV`:'A note before the letters'}</span></p>
    <h1 class="xm-lt">${esc(c.t)}</h1>
    ${recap}${ahead}${L}${czB}${globe}${land}
    ${XMS.err?`<p class="xm-err" role="alert">${esc(XMS.err)}</p>`:''}
    ${closed?'<p class="xm-err" role="note">The calendar has closed. This letter can be read, no longer answered.</p>':''}
    <ol class="opts" aria-label="Answers">${opts}</ol>${out}</article>`;
}
function xmCzBlock(c,d,got){
  const sp=c.cz.includes('te-lights'),head=got?'For Customise · received':`Customise gifts · ${c.cz.length>1?XM_WORDS[c.cz.length]+' pieces':'one piece'} for everyone who answers letter ${d}, whichever answer you give`;
  return `<section class="xm-czb"><p class="lbl">${head}</p>${sp?`<figure class="xm-map">${ctgLandSVG(S.nation,{big:1,te:'te-lights',tb:'tb-fairy'})}<figcaption class="hint">Your land on the map from Christmas Day: Twenty-Five Lights inside and the Fairy Lights border round it, for every player in the region to see.</figcaption></figure>`:''}
    <div class="xm-czs">${c.cz.map(id=>`<div class="xm-czc${id==='te-lights'?' sp':''}">${xmCzPic(id)}<div><p class="lbl">${esc(XM_CZ_KIND[UNLOCKS[id].k]||'')}</p><p><b>${esc(xmCzName(id))}</b></p></div></div>`).join('')}</div>
    ${got?'<p><button type="button" class="linkish small" data-act="go" data-v="customise">Try them on in Customise</button></p>':''}</section>`;
}
function xmResultHTML(n,d,now){
  const c=xmCh(d),a=xmAns(n,d),C=xmCtx(n,d),o=xmOpt(C,d,a.o),done=xmCount(n),ph=xmPhase(now),arr=xmArrived(now),wait=ph==='live'?arr-done:0;
  const p=XMS.pend&&XMS.pend.d===d?XMS.pend:null;
  const seal=xmPreview()?'<p class="xm-pv" role="note">Preview: nothing was saved or given.</p>':p?(p.slow?'<div class="xm-retry" role="status"><b>Not sent yet</b><span>Your answer is kept on this device and goes to the region with the game’s next save. The window lights for good once it is in.</span></div>':'<p class="xm-saving" role="status"><span class="xm-spin" aria-hidden="true"></span>Sealing your answer…</p>'):'';
  let next='';
  if(d===0)next=done<arr&&ph==='live'?`<button type="button" class="btn" data-xm="open" data-d="${done+1}">Open letter ${done+1} · ${esc(XM_STORY.ch[done].t)}</button>`:'<button type="button" class="btn ghost" data-xm="cal">Back to the calendar</button>';
  else if(done<25&&wait>0)next=`<button type="button" class="btn" data-xm="open" data-d="${done+1}">Open letter ${done+1} · ${esc(XM_STORY.ch[done].t)}</button>${wait>1?`<p class="hint">${cap1(XM_WORDS[wait-1])} more after that.</p>`:''}`;
  else if(ph==='live'&&arr<25)next=`<p>Letter ${arr+1} arrives ${esc(xmDayU(xmAt(arr+1)))} at 00:00 UTC (${esc(xmLocal(xmAt(arr+1)))}), ${esc(xmIn(xmAt(arr+1)-now))}.</p><p><button type="button" class="btn ghost" data-xm="cal">Back to the calendar</button></p>`;
  else next='<button type="button" class="btn ghost" data-xm="cal">Back to the calendar</button>';
  const got=d===0?`<p class="xm-land"><b>+${XM_LAND} land credits</b> to spend on the map. <button type="button" class="linkish small" data-act="go" data-v="map">Open the map</button></p>`
    :`<div class="xm-gift">${xmIcon(o.k[1])}<span class="g-k">Christmas keepsake · in your Museum</span><span class="g-n">${esc(o.k[0])}</span><span class="g-d">${esc(o.k[2])}</span><span class="g-r">${xmResChips(o.g)}${o.x?`<span class="chip">Flag emblem: ${esc(xmCzName(o.x))}</span>`:''}</span></div><p>Window ${d} on Willow Street is lit. ${done} of 25.</p>`;
  return `<button type="button" class="back" data-xm="cal">← Christmas on Willow Street</button><article class="paper xm-paper">
    <p class="form-code">Answered · ${d?`Christmas letter ${d} of 25`:'Before the first light'} · ${esc(C.F.body)} of ${esc(n.name)} · ${esc(fmtDate(a.t))}, ${esc(fmtTime(a.t))}</p>
    <h1 class="xm-lt">${esc(c.t)}</h1>${seal}
    <p class="result-fx">${esc(cap1(o.fx))}.</p>
    <div class="ws-out"><h2 class="lbl-h">From Willow Street</h2><p>${esc(o.r)}</p></div>
    <div class="xm-got"><h2 class="lbl-h">Received</h2>${got}</div>
    ${c.cz?xmCzBlock(c,d,true):''}
    ${d===25?`<div class="xm-globe">${xmGlobeSVG(n)}<div><p class="lbl">Commemorative keepsake · in your Museum for good</p><p><b>Christmas on Willow Street — 2026</b></p><p class="hint">${esc(xmGlobeWords(n))}</p></div></div>`:''}
    <div class="xm-next">${next}</div></article>`;
}
VIEWS_EXT.christmas=()=>xmView();
/* clicks: a window, a tile, an answer picked, sealed or put back */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-xm]');if(!el||S.view!=='christmas')return;
  const a=el.dataset.xm,d=+el.dataset.d;
  if(a==='case'){S.muHall='xmas';S.museumFor=null;go('museum');return;}
  if(a==='win'){const st=xmWin(S.nation,d,xmNow());if(st==='locked'||st==='closed'){toast(st==='locked'?`Letter ${d} arrives ${xmDayU(xmAt(d))} at 00:00 UTC.`:'The calendar has closed.');return;}}
  if(a==='open'||a==='win'){XMS.open=d;XMS.res=null;XMS.pick=-1;XMS.err='';render();window.scrollTo(0,0);return;}
  if(a==='cal'){XMS.open=null;XMS.res=null;XMS.pick=-1;XMS.err='';render();window.scrollTo(0,0);return;}
  if(a==='pick'){XMS.pick=+el.dataset.i;XMS.err='';render();const f=document.querySelector('.xm-confirm .btn');if(f)try{f.focus({preventScroll:false});}catch(err){}return;}
  if(a==='unpick'){XMS.pick=-1;render();return;}
  if(a==='seal'){if(XMS.open!==d)return;xmAnswer(d,+el.dataset.i);return;}
});
/* leaving the page puts the letter away */
go=(f=>function(v){if(v!=='christmas'){XMS.open=null;XMS.res=null;XMS.pick=-1;XMS.err='';}else xmSync();return f.apply(this,arguments);})(go);

/* ── in the menu while the season lasts (30 November to 6 January), under Your nation after Edicts, with a count of
   the letters waiting; afterwards the page stays at its address, linked from the Edicts page and the Museum ── */
EXT_PAGES.push('christmas');NAV_LABELS.christmas='Christmas';
NAV_WORDS.christmas='christmas willow street advent calendar letters mara ada windows lights seasonal december festive';
NAV_ICONS.christmas=NAV_SVG('<path d="M12 2.8l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/><path d="M9 21h6"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='nation');if(g&&!g.v.includes('christmas'))g.v.splice(g.v.indexOf('issues')+1,0,'christmas');})();
navGroups=(f=>function(){const out=f.apply(this,arguments);let show=true;try{show=xmSeason(xmNow())||navCur()==='christmas';}catch(e){}
  return show?out:out.map(g=>({...g,items:g.items.filter(([v])=>v!=='christmas')})).filter(g=>g.items.length);})(navGroups);
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{const t=xmNow();if(n&&!n.npc&&xmSeason(t)){
  const w=xmPhase(t)==='live'?xmArrived(t)-xmCount(n):0,p=xmAns(n,0)?0:1;
  if(w+p>0){const x=out.christmas||(out.christmas={k:0,w:[],at:[],e:0,d:0});x.k+=w+p;if(p)x.w.push('a note from Willow Street');if(w)x.w.push(w===1?'a Christmas letter waiting':w+' Christmas letters waiting');}}}catch(e){}return out;})(nvxCompute);

/* ── on the Edicts page: the season's card, above the desk; it never counts as an edict ── */
issuesView=(f=>function(v,now){
  const h=f.apply(this,arguments),n=S.nation;if(!n||n.npc)return h;
  let card='';try{const t=xmNow(),ph=xmPhase(t);if(ph==='before'||(ph==='closed'&&!xmRec(n).length))return h;
    const done=xmCount(n),w=ph==='live'?xmArrived(t)-done:0,p=!xmAns(n,0)&&ph!=='closed';
    const say=ph==='closed'?`The calendar has closed: ${done} of 25 lights lit. Your letters stay to read.`:ph==='pre'?(p?'A note has been pushed under the door.':'The first letter arrives tomorrow.'):w>0?`${cap1(XM_WORDS[w])} letter${w>1?'s are':' is'} waiting. ${done} of 25 lights lit.`:`${done} of 25 lights lit. ${done<25?'The next letter arrives at 00:00 UTC.':'Merry Christmas.'}`;
    card=`<section class="xm-desk" aria-labelledby="xm-desk-h"><p class="eyebrow" id="xm-desk-h">Seasonal story · Christmas on Willow Street</p><p><b>${esc(say)}</b>${p&&ph!=='pre'?' A note is waiting too.':''} These letters never take an edict slot.</p><p><button type="button" class="btn small${w>0||p?'':' ghost'}" data-act="go" data-v="christmas">Open the calendar</button></p></section>`;}catch(e){card='';}
  return card?h.replace('<div class="issue-meta">',()=>card+'<div class="issue-meta">'):h;
})(issuesView);

/* ── the Museum's Christmas case: the keepsakes of the answers, and the snow globe ── */
MU_HALLS.splice(MU_HALLS.length-1,0,['xmas','Christmas case']);MU_NO.xmas='XV';MU_HALL_NM.xmas='The Christmas Case';
MU_WALL.xmas='Christmas on Willow Street, 2026: one keepsake for every letter answered, and a snow globe for the last.';
museumView=(f=>function(now){
  if(S.muHall!=='xmas')return f.apply(this,arguments);
  const x=muTarget();if(!x)return f.apply(this,arguments);
  const html=f.apply(this,arguments),n=x.n,vis=!!(S.museumFor&&S.museumFor!==myId()),rec=(n.xm&&n.xm.id===XM_EV.id?n.xm.c:[]).filter(e=>e.id>0);
  let body;
  try{body=rec.length?`<ul class="xm-shelf">${rec.map(e=>{const o=xmOpt(xmCtx(n,e.id),e.id,e.o);return `<li>${xmIcon(o.k[1],'xm-ic big')}<span><b>${esc(o.k[0])}</b><span class="hint">Letter ${roman(e.id)} · ${esc(XM_STORY.ch[e.id-1].t)}</span><span class="g-d">${esc(o.k[2])}</span></span></li>`;}).join('')}</ul>
    ${rec.some(e=>e.id===25)?`<div class="xm-globe">${xmGlobeSVG(n)}<div><p class="lbl">Commemorative keepsake</p><p><b>Christmas on Willow Street — 2026</b></p><p class="hint">${esc(xmGlobeWords(n))}</p></div></div>`:''}
    <p class="hint">${rec.length} of 25 keepsakes. ${vis?'':`<button type="button" class="linkish small" data-act="go" data-v="christmas">Open the calendar</button>`}</p>`
    :muEmpty('The case is empty',vis?'This nation answered none of the Christmas letters.':'Answer the Christmas letters from Willow Street (1 to 25 December 2026), and a keepsake from each answer goes here.');}
  catch(e){body=muEmpty('This hall is closed for cleaning',esc(e.message));}
  return html.replace(/(<div class="mu-hall" data-hall="[a-z]+">(?:<p class="mu-wall">[\s\S]*?<\/p>)?)[\s\S]*?(<\/div>\s*<nav class="mu-walk")/,(m0,a,b)=>a+body+b);
})(museumView);

/* ── the chat: from 30 November a green line from the system in every region's chat and the World tab, with the way
   to the calendar. Drawn by each game, so nothing is written, and it is the same for everyone ── */
const XM_CHAT={id:'xm-fest-2026',t:XM_EV.pre,sys:'xmas',x:'The festive season has started. Visit Willow Street now.'};
function xmChatMix(list){try{const t=xmNow();if(!xmSeason(t)||!Array.isArray(list))return list;const out=list.filter(m=>m&&m.id!==XM_CHAT.id),i=out.findIndex(m=>m.t>XM_CHAT.t);out.splice(i<0?out.length:i,0,XM_CHAT);return out;}catch(e){return list;}}
function xmChatLine(m){
  return `<li class="rgc-l rgc-sys xm-chat${RGC.goto===m.id?' flash':''}" data-id="${esc(m.id)}"><p class="rgc-sh"><span>System · Christmas on Willow Street</span><time datetime="${new Date(m.t).toISOString()}">${esc(fmtDate(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm xm-chat-fl" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${xmStar(12,12.5,9)}" fill="currentColor"/></svg></span><p class="rgc-x rgc-sx">The festive season has started. <a href="#christmas" data-act="go" data-v="christmas">Visit Willow Street now</a></p></div></li>`;
}
rgcLine=(f=>function(m){return m&&m.sys==='xmas'?xmChatLine(m):f.apply(this,arguments);})(rgcLine);

/* ── once a season begins, the clock is checked with the server for the countdown ── */
setTimeout(()=>{try{if(S.nation&&xmSeason(Date.now()+XMC.skew))xmSync();}catch(e){}},4000);

/* ── the Christmas pieces for Customise: how each is drawn ── */
/* flag emblems: the Gingerbread Star (letter 5) and the three stars of letter 20 */
const XM_EMB={'e-gingerstar':'Gingerbread Star','e-xstar-ada':'Ada’s Star','e-xstar-craft':'Workshop Star','e-xstar-street':'Patchwork Star'};
for(const [id,nm] of Object.entries(XM_EMB)){EMBLEMS[id]=nm;if(!CZ_EMBS.includes(id))CZ_EMBS.push(id);}
function xmEmbBody(e){
  const q=v=>(+v).toFixed(2);
  if(e==='e-gingerstar')return `<path d="${xmStar(50,52,40)}" fill="#b97a3e" stroke="#7a4a22" stroke-width="2.4" stroke-linejoin="round"/><path d="${xmStar(50,52,31)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="4 4" stroke-linecap="round"/><circle cx="43" cy="47" r="3" fill="#fff"/><circle cx="57" cy="47" r="3" fill="#fff"/><path d="M42 60q8 6 16 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;
  if(e==='e-xstar-ada')return `<path d="${xmStar(50,52,41,7)}" fill="#f2c94c" stroke="#e0565b" stroke-width="3" stroke-linejoin="round"/><path d="${xmStar(50,52,30,7)}" fill="none" stroke="#3a7bd5" stroke-width="2.2" stroke-linejoin="round" stroke-dasharray="7 3"/><circle cx="50" cy="52" r="5" fill="#45a35a"/>`;
  if(e==='e-xstar-craft')return `<path d="${xmStar(50,52,41)}" fill="#d8a92e" stroke="#7a5200" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 13V91M13 40L87 64M13 64L87 40" stroke="#7a5200" stroke-width="1.4" stroke-opacity=".45"/><path d="${xmStar(50,52,14)}" fill="#f6e3a1" stroke="#7a5200" stroke-width="1.2"/>`;
  if(e==='e-xstar-street'){const cols=['#b8473c','#3a6fb0','#e8bd48','#45a35a','#7a4a6e'];let p='';for(let i=0;i<10;i++){const a0=-Math.PI/2+i*Math.PI/5,a1=-Math.PI/2+(i+1)*Math.PI/5,r0=i%2?18.5:41,r1=(i+1)%2?18.5:41;
    p+=`<path d="M50 52L${q(50+r0*Math.cos(a0))} ${q(52+r0*Math.sin(a0))}L${q(50+r1*Math.cos(a1))} ${q(52+r1*Math.sin(a1))}Z" fill="${cols[i%5]}"/>`;}
    return p+`<path d="${xmStar(50,52,41)}" fill="none" stroke="#2b2f3a" stroke-width="2" stroke-dasharray="5 2.4" stroke-linejoin="round"/>`;}
  return '';
}
czEmblemSVG=(f=>function(e,x,y,r,col){if(!XM_EMB[e])return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${xmEmbBody(e)}</g>`;})(czEmblemSVG);
/* the Willow Star for the arms (letter 20): a star in a ring of willow leaves */
CZ_CHB.willowstar='a Willow Star';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='willowstar')return f.apply(this,arguments);
  let lv='';for(let i=0;i<10;i++){const a=i*Math.PI/5,x=50+36*Math.cos(a),y=52+36*Math.sin(a),deg=a*180/Math.PI+90;lv+=`<path d="M0 -7Q4 0 0 7Q-4 0 0 -7Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(0)})"/>`;}
  return czSil([[xmStar(50,52,26),0]],c,d,flat)+`<g fill="${c}" stroke="${d}" stroke-width="1.4">${lv}</g><circle cx="50" cy="52" r="36" fill="none" stroke="${d}" stroke-width="1.2" stroke-opacity=".6"/>`;
})(czCharge);
/* banner patterns: Frost on Glass (letter 15) and Wrapping Paper (letter 24) */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-frost'&&p!=='p-wrapping')return f.apply(this,arguments);
  const r=rng(seed||29),q=v=>(+v).toFixed(1);let o='';
  if(p==='p-frost'){/* frost ferns growing in from the right-hand corners */
    for(let k=0;k<9;k++){const x0=1000-r()*330,y0=k%2?320:0,len=90+r()*170,a=(k%2?-1:1)*(Math.PI/2+.3+r()*.9);let x=x0,y=y0;
      for(let s=0;s<8;s++){const l=len/8,nx=x+l*Math.cos(a+(r()-.5)*.5)*(k%3?-1:1)*-1,ny=y+l*Math.sin(a);o+=`M${q(x)},${q(y)}L${q(nx)},${q(ny)}`;
        const b=l*.7;o+=`M${q(nx)},${q(ny)}l${q(b*Math.cos(a+.8))},${q(b*Math.sin(a+.8))}M${q(nx)},${q(ny)}l${q(b*Math.cos(a-.8))},${q(b*Math.sin(a-.8))}`;x=nx;y=ny;}}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="${o}" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`;}
  for(let x=-320;x<1000;x+=70)o+=`M${x},320L${x+320},0`;
  let st='';for(let i=0;i<26;i++)st+=`<path d="${xmStar(420+r()*580,10+r()*300,5+r()*5)}"/>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="${o}" fill="none" stroke="currentColor" stroke-width="7" stroke-opacity=".5"/><g fill="currentColor" fill-opacity=".7">${st}</g></svg>`;
})(czPatSVG);
/* the land and its border on the map (letters 25 and 24): Twenty-Five Lights, a lit window in every hex under a little
   snow, the same window in the same place every time; Fairy Lights, a dark wire with yellow, red and green bulbs */
CTG_TE.push('te-lights');CTG_TB.push('tb-fairy');MLK_TE.push('te-lights');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-lights')return f.apply(this,arguments);
  if(M.draft||M.s*HEX_W<7)return;
  const R=HEX_R;g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.globalAlpha=0.26;g.fillStyle='#0b1629';g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.fill();
  const big=M.s*HEX_W>=11;
  for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i],ox=(i%2?.16:-.16)*R,oy=((i%3)-1)*.12*R,wx=x+ox,wy=y+oy;
    g.globalAlpha=0.24;g.fillStyle='#f6c945';g.beginPath();g.arc(wx,wy,R*.66,0,Math.PI*2);g.fill();
    g.globalAlpha=0.95;g.fillRect(wx-R*.19,wy-R*.24,R*.38,R*.48);
    if(big){g.globalAlpha=0.8;g.strokeStyle='#7a5200';g.lineWidth=Math.max(.5/M.s,R*.05);g.strokeRect(wx-R*.19,wy-R*.24,R*.38,R*.48);g.beginPath();g.moveTo(wx,wy-R*.24);g.lineTo(wx,wy+R*.24);g.moveTo(wx-R*.19,wy);g.lineTo(wx+R*.19,wy);g.stroke();
      g.fillStyle='#ffffff';g.globalAlpha=0.9;for(const [u,v,r] of [[-.5,.42,.08],[.46,-.5,.07],[.52,.46,.06],[-.2,-.62,.05]]){g.beginPath();g.arc(x+u*R,y+v*R,r*R,0,Math.PI*2);g.fill();}}}
  g.globalAlpha=1;
})(ctgFinish);
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-fairy')return f.apply(this,arguments);
  const s=M.s,T=M.T,R=HEX_R,edges=()=>{g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);};
  g.lineJoin='round';edges();g.lineCap='round';g.strokeStyle=M.col.sheet;g.globalAlpha=0.8;g.lineWidth=(mine?4.4:3.4)/s;g.stroke();g.globalAlpha=1;
  g.strokeStyle='#2b2f3a';g.lineWidth=Math.max(R*.1,1.1/s);g.stroke();
  ['#f6c945','#e0564b','#6cc47a'].forEach((c,j)=>{g.setLineDash([0.001,R]);g.lineDashOffset=-j*R/3;g.strokeStyle=c;g.lineWidth=Math.max(R*.34,(mine?3.6:3)/s);g.stroke();});
  g.setLineDash([]);g.lineDashOffset=0;
})(ctgBorder);
shopCtgWorn=(f=>function(n,c){return f.apply(this,arguments).filter(id=>id!=='te-lights'&&id!=='tb-fairy');})(shopCtgWorn);
/* the Willow Square Tree beside the capital (letter 24) */
SHOP_PIN['pn-xtree']='<path d="M58,8L68,26H63L71,40H45L53,26H48Z" fill="#2f6a48" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><rect x="56" y="40" width="4" height="6" fill="#5b3a2e"/><path d="M58,2.6l1.3,2.7 3,.4-2.2,2 .6,2.9-2.7-1.5-2.7,1.5.6-2.9-2.2-2 3-.4z" fill="#e8bd48"/><circle cx="54" cy="30" r="1.6" fill="#e0564b"/><circle cx="62" cy="34" r="1.6" fill="#f6c945"/><circle cx="57" cy="20" r="1.4" fill="#f6c945"/>';
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-xtree')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const k=0.5*u;g.save();g.translate(bx-48*k,by-46*k);g.scale(k,k);
    const tr=new Path2D('M58,8L68,26H63L71,40H45L53,26H48Z');g.lineJoin='round';g.lineWidth=4.5/k*0.5;g.strokeStyle=M.col.sheet;g.stroke(tr);g.fillStyle='#2f6a48';g.fill(tr);g.lineWidth=1.6;g.strokeStyle=M.col.ink;g.stroke(tr);
    g.fillStyle='#5b3a2e';g.fillRect(56,40,4,6);g.fillStyle='#e8bd48';g.fill(new Path2D(xmStar(58,6,4.2)));
    for(const [cx,cy,c] of [[54,30,'#e0564b'],[62,34,'#f6c945'],[57,20,'#f6c945']]){g.fillStyle=c;g.beginPath();g.arc(cx,cy,1.8,0,Math.PI*2);g.fill();}
    g.restore();});
}});
/* the Holly Seal on letters (letter 24) */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-x-holly'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-x-holly" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 12c-3-4-7-3-8-1 2 0 3 1.5 3 1.5s-2 1-2 2.5c2-1 4.5-1 7-3z" fill="#2f6a48"/><path d="M12 12c3-4 7-3 8-1-2 0-3 1.5-3 1.5s2 1 2 2.5c-2-1-4.5-1-7-3z" fill="#2f6a48"/><circle cx="10.5" cy="13.6" r="1.7" fill="#ff8a7a"/><circle cx="13.5" cy="14" r="1.7" fill="#ff8a7a"/><circle cx="12" cy="11.4" r="1.7" fill="#ff8a7a"/></svg></span>`;})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-x-holly']='#A3352B';
/* the Snow-Capped shield (letter 25): the heater's outline, with snow lying along the top */
CZ_SHIELDS.snowcap='Snow-Capped';CZ_SH_SHOP.snowcap='sh-snowcap';
czShieldPath=(f=>function(s){return s==='snowcap'?'M6,6H94V48C94,80 74,102 50,116C26,102 6,80 6,48Z':f.apply(this,arguments);})(czShieldPath);
const XM_SNOWCAP='<path d="M4.5,4.5H95.5V13C91,16 88.5,10.5 84,14C80,17.5 77,11.5 72.5,15C68.5,18 65.5,12.5 61,16C57,19 53.5,13 49,16.5C45,19.5 41.5,13 37.5,16C33,19 30,12 25.5,15.5C21,18.5 18.5,12 14,15C10,17.5 8,12.5 4.5,14.5Z" fill="#f4f7fa" stroke="#9fb4c4" stroke-width=".8" stroke-linejoin="round"/>';
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);if(!a||a.s!=='snowcap')return h;return h.replace(/(<path d="[^"]*" class="cz-ol"[^>]*\/>)/,m=>m+XM_SNOWCAP);})(czArmsSVG);
/* the Paper Crown for the leader's portrait (letter 25): the headwear after the last one there is (26) */
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===26)PT_ROW_BY.w[2].push('Paper crown');
PT_HAT_S[26]=.96;PT_SHOP.w26='rp-papercrown';PT_SHOP_BY['rp-papercrown']='w26';
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.w!==26)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,w:0},old),c='M35 38.4Q48 35.2 61.4 32L61.6 26.2L57.8 29.4L55.4 22.2L51.4 28.2L48.4 20.6L45 28.4L41.2 23.2L39.2 30.2L35.4 26.4Z';
  const crown=`<path class="F" d="${c}"/>`+ptL(c,.55,.9)+ptL('M35.6 34.6Q48.2 31.6 61.5 28.6',.4,.7)+`<path class="f" d="${ptC(42.4,33.4,.55)+ptC(48.6,32,.55)+ptC(54.8,30.6,.55)}"/>`;
  return {...o,lay:o.lay+crown,list:[...o.list,crown],s:.96};
})(ptBust);
ptLockWords=(f=>function(id){return id==='w26'?unlockHow('rp-papercrown'):f.apply(this,arguments);})(ptLockWords);
/* the colour Holly Red (letter 25), kept on this device like every colour: read again now that it is known */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-holly')CZ.disp.acc='a-holly';}catch(e){}
/* Customise's pickers for cards, land and borders list the Shop's pieces: the Christmas ones join them */
shopFineryHTML=(f=>function(n){
  let h=f.apply(this,arguments);const c=cz(n),mine=czMine();
  for(const [k,id] of [['cd','cd-willow'],['te','te-lights'],['tb','tb-fairy']]){
    const at=h.indexOf(`<div class="cz-grid cz-g-${k}">`);if(at<0)continue;const end=czElEnd(h,at);if(end<0)continue;
    let art='';try{art=shopArt(id,n);}catch(e){art='';}
    h=h.slice(0,end-6)+czTile(k,id,c[k],mine.has(id),false,art,UNLOCKS[id].n)+h.slice(end-6);}
  return h;
})(shopFineryHTML);
/* an answer that earns pieces changes what czMine has: ask it again */
COMMIT_HOOKS.push((n,prev)=>{try{if(n&&prev&&xmUnlocks(n).length!==xmUnlocks(prev).length)czVer++;}catch(e){}});
/* the browser tests' window into the calendar (test/xmas.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.xm={XMS,XMC,XMP,XM_EV,xmNow,xmRec,xmCount,xmUnlocks,xmLand,xmPhase,xmArrived,landCredits:n=>landCredits(n),czMine:()=>czMine()};}catch(e){}

