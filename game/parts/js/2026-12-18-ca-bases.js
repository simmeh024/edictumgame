/* ───────── Citadel Ares: found a Military Base (#797; docs/ca-bases.md; ideas 38, 40, 51, 438 and 477) ─────────
   A Military Base is a new kind of city, founded on the nation's own land from the Cities page or from the map. It is
   not one of the nation's cities: it does not count against the city cap, has no shops or houses, and does not trade,
   tax or grow, so nothing of the economy ever sees it (it is not in n.cities). Its name is made by kind, Fort or Camp,
   then a word (Fort Ardent, Camp Marrow). Its drawing shows walls, barracks and a flag mast flying the nation's colour,
   and nothing of what is inside.

   The server founds it (functions/ca-bases.js, civic op caBase): it seals the founding in the army ledger, writes the
   base where only the nation reads it (caForces/{uid}/bas/{id}) and puts it in the nation's public summary, and that on
   the region's base map: one document (caBaseMap/{reg}, docs/ca-base-map.md, #1200), which every page of the region
   follows to draw the bases and keep them apart. This page checks every
   rule of the place (cabSpotWhy, between the cab-rules marks: one unit test per rule in test/ca-bases.test.mjs); the
   server checks again the ones it can read for itself: the map and its land, free cities, and the gap between bases,
   foreign ones too. Whose land a hex is, and what of a nation's stands on it, only the game works out (territory()).
   The price (bases.price.*) is set aside first, as a land deal's payment is (n.cbe, below): taken from the stock into
   the saved record and saved, so that the server founds the base only when the record holds it. A city or a gold town
   may not then be founded on a base's hex.

   How many bases a nation may hold, and their levels (#798; functions/ca-base-levels.js): one from 10 million people,
   two from 25 million, three from 50 million and four from 100 million (bases.popFor), and one each for a General
   Staff and High Command; the base Muster Day gives does not count. A base is founded an Outpost and raised a level at a
   time (Camp, Fort, Garrison, Command Base), for materials, gold bars from Fort and hours of the region's own time: the
   price is set aside as a founding's is, and the region's resolver raises the level when the hours are up (the page
   asks it at once, op caResolve). Each level has its divisions and building slots (bases.level.*).

   Dark: everything here is drawn, followed and sent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden
   Reach while the switch is off. Its outermost elements carry data-ca="ca1" (docs/forbidden-reach.md › The ship-dark
   gate). A real region follows no base, draws none and offers none. */
/* cab-rules */
/* a base's kind, by the first word of its name; Air Station and Naval Station come with part 2. The server's
   BASE_KINDS, BASE_LAND and BASE_WORDS are the same (test/ca-bases.test.mjs) */
const CAB_KINDS=Object.freeze({fort:'Fort',camp:'Camp',air:'Air Station',sea:'Naval Station'}),CAB_LAND=Object.freeze(['fort','camp']);
const CAB_WORDS=Object.freeze([
  'Ardent','Marrow','Vigil','Steadfast','Thorne','Halberd','Ironmoor','Ashgrove',
  'Valour','Redwater','Bracken','Kestrel','Harrow','Merrin','Caldor','Wendle',
  'Stanmore','Corvin','Dunmere','Fallow','Granite','Holloway','Ivory','Juniper',
  'Kellen','Larkspur','Mallory','Northgate','Oakhurst','Pellam','Quarry','Rookwood',
  'Sentinel','Tamsin','Umber','Vantage','Warden','Yarrow','Zephyr','Alder',
  'Briar','Cinder','Drummond','Ember','Flint','Gallant','Hearth','Ironside',
  'Jasper','Keystone','Lantern','Nettle','Onyx','Palisade','Talon','Upland',
  'Vesper','Whitcombe','Wyvern','Bramble','Cairn','Dauntless','Ensign','Foxley'
]);
/* what founding costs, by material (bases.price.<material>); what a payment set aside may hold (an upgrade's gold bars
   too); the levels' names (the server's BASE_LEVELS); the most bases the public summary shows (the server's MAX_BASES) */
const CAB_RES=Object.freeze(['timber','iron','goods']),CAB_PAYRES=Object.freeze(['timber','iron','goods','gold']),CAB_LV=Object.freeze(['','Outpost','Camp','Fort','Garrison','Command Base']),CAB_MAX=12;
/* the bases this page knows: its own (mine, from caForces/{uid}/bas) and the region's (pub, uid → bases, from caBaseMap/{reg};
   sum, uid → the summary's Military Power title and the rest: game/parts/js/2026-12-22-ca-power.js) */
const CAB={mine:null,pub:new Map(),sum:new Map(),off:[],key:'',ver:0,reads:0,busy:false,msg:'',mc:-1,err:''};
function cabName(k,w){return Object.prototype.hasOwnProperty.call(CAB_KINDS,k)&&CAB_WORDS.includes(w)?CAB_KINDS[k]+' '+w:'';}
function cabMine(){return Array.isArray(CAB.mine)?CAB.mine:[];}
/* the bases that count against the limit and the price's number: all but the one Muster Day gave (#807 marks it mu) */
function cabCounted(){return cabMine().filter(b=>b&&b.mu!==true).length;}
/* every payment a base took: its founding's, each upgrade's, its buildings' and its divisions' readiness raises (rdp), and
   those the base took that stood there before it fell (py, #832; the server's basePays, #799, #802) */
function cabPays(b){const out=[];if(b&&typeof b.pay==='string')out.push(b.pay);if(b&&b.up&&typeof b.up.pay==='string')out.push(b.up.pay);for(const u of b&&Array.isArray(b.ups)?b.ups:[])if(u&&typeof u.pay==='string')out.push(u.pay);
  for(const x of Object.values(b&&b.bb||{}))if(x&&x.lv>=1&&x.lv<=5)for(const y of Array.isArray(x.pays)?x.pays:[])if(typeof y==='string')out.push(y);if(b&&b.bu&&typeof b.bu.pay==='string')out.push(b.bu.pay);
  for(const y of (Array.isArray(b&&b.rdp)?b.rdp:[]).filter(y=>typeof y==='string'&&/^cb[A-Za-z0-9]{10}$/.test(y)).slice(-20))out.push(y);
  for(const y of Array.isArray(b&&b.py)?b.py:[])if(typeof y==='string')out.push(y);return out;}
/* every base of the region, once: {id, hex, lv, nm, uid, mine} (this nation's from its own documents) */
function cabAll(){
  const me=myId(),out=cabMine().map(b=>({id:b.id,hex:b.c,lv:b.lv||1,nm:b.nm||'',uid:me,mine:true}));
  for(const [uid,list] of CAB.pub)if(uid!==me)for(const b of list)if(b&&Number.isInteger(b.hex))out.push({id:b.id,hex:b.hex,lv:b.lv||1,nm:b.nm||'',uid,mine:false});
  return out;
}
function cabAt(c){return cabAll().find(b=>b.hex===c)||null;}
/* the hexes kept for the region's wonders: the Great Statue, the Lighthouse, the Dam and the Hall of Edicts */
function cabWonderCells(){return [()=>wndCell(),()=>lthCell(),()=>damCell(),()=>halCell()].map(f=>{try{return f();}catch(e){return -1;}}).filter(c=>Number.isInteger(c)&&c>=0);}
/* the price of the nation's nth base, or null while the config has none */
function cabPrice(nth){
  const out={};for(const r of CAB_RES){const v=caCfg('bases.price.'+r);if(!Array.isArray(v)||!v.length)return null;const x=v[Math.min(Math.max(1,nth),v.length)-1];if(x>0)out[r]=x;}
  return out;
}
/* where a base may stand, as a sentence, or '' where it may. In this order: the nation is on the map; the hex is land,
   and its own; it is empty (no city, free city, gold town or base); it is no gold deposit, river or wonder site; and it
   is at least bases.gap hexes from every base, foreign ones too (the server checks that one again) */
function cabSpotWhy(c,T,now){
  const mi=T.byId[myId()];if(mi===undefined)return 'Settle your nation on the map first.';
  if(!(Number.isInteger(c)&&c>=0&&c<MAP.N)||MAP.T[c]<2||isLake(c))return 'A base must stand on land.';
  if(T.owner[c]!==mi)return 'A base can only be founded on your own land.';
  const ct=cityState(T).all.find(x=>x.c===c);if(ct)return `${ct.nm} stands on this hex. A base needs an empty one.`;
  if(fcFreeAt(c))return 'A free city stands on this hex. A base needs an empty one.';
  const gt=gtAtCell(T,c,now);if(gt)return `The gold town ${gt.t.nm} stands on this hex. A base needs an empty one.`;
  const b=cabAt(c);if(b)return `${b.nm||'A base'} already stands on this hex.`;
  if(gdAt(c,now))return 'A base may not stand on a gold deposit.';
  const rv=riverOf(c);if(rv)return `A base may not stand on a river${rv.name?`, and the ${rv.name} runs through this hex`:''}.`;
  if(cabWonderCells().includes(c))return 'This hex is kept for a wonder. A base may not stand on it.';
  const gap=caCfg('bases.gap');if(!(gap>0))return 'Military bases are not ready yet.';
  for(const x of cabAll()){if(hexDist(c,x.hex)<gap)return `That is too close to ${x.nm||'another base'}. Bases stand at least ${gap} hexes apart, foreign ones too.`;}
  return '';
}
/* and how many (the server's basesAllowed): one from bases.popFor's first value of people, two from its second…, and one
   each for a General Staff and its High Command. → {may, gs, next, need} or null while the config has none */
function cabAllowed(now){
  const need=caCfg('bases.popFor');if(!Array.isArray(need)||!need.length||!S.nation)return null;
  const pop=popNow(S.nation,now)*1e6;let gs=0;try{gs=Math.min(2,gsOwn(S.nation,now).l|0);}catch(e){gs=0;}
  return {may:need.filter(p=>pop>=p).length+gs,gs,next:need.find(p=>pop<p)||0,need};
}
function cabLimitWhy(now){
  const A=cabAllowed(now||Date.now());if(!A)return 'Military bases are not ready yet.';
  if(cabCounted()<A.may&&cabMine().length<CAB_MAX)return '';
  if(!A.may)return `A nation needs ${fmtPopShort(A.need[0]/1e6)} people for its first military base.`;
  const more=[A.next?'at '+fmtPopShort(A.next/1e6)+' people':'',A.gs<1?'with a General Staff':A.gs<2?'when its General Staff becomes High Command':''].filter(Boolean);
  return `${S.nation.name} holds as many military bases as it may: ${A.may}.${more.length?' One more comes '+more.join(', or ')+'.':''}`;
}
function cabProblem(c,T,now){return cabSpotWhy(c,T,now)||cabLimitWhy(now);}
/* cab-rules end */

/* follow the nation's own bases and the region's base map, one document, while ca1 is on here, and stop when it is off. Checked
   as each page is drawn, through shell (as the config's numbers are: game/parts/js/2026-12-12-ca-config.js) */
function cabStop(){for(const f of CAB.off)try{f();}catch(e){}CAB.off=[];CAB.key='';CAB.mine=null;CAB.pub=new Map();CAB.sum=new Map();CAB.ver++;}
function cabFollow(){
  const on=!!(S.db&&S.nation&&S.uid&&REG&&caHere('ca1')),key=on?S.uid+'|'+REG.id:'';
  if(key===CAB.key)return;
  cabStop();if(!on)return;
  CAB.key=key;const uid=S.uid,reg=REG.id,drawn=()=>{CAB.ver++;CAB.err='';if(S.view==='map'){try{updateMapPanel();redrawMaps();}catch(e){render();}}else render();};
  CAB.off.push(S.db.collection('caForces/'+uid+'/bas').as('ca.bases').onSnapshot(qs=>{CAB.reads++;if(CAB.key!==key)return;
    CAB.mine=qs.docs.map(d=>Object.assign({},d.data(),{id:d.id})).filter(b=>Number.isInteger(b.c)).sort((a,b)=>(a.at||0)-(b.at||0));drawn();cabSettleSoon();cabDue();},
    ()=>{CAB.err='Your bases could not be read just now.';}));
  CAB.off.push(S.db.doc('caBaseMap/'+reg).as('ca.base-map').onSnapshot(s=>{CAB.reads++;if(CAB.key!==key)return;const all=s.exists&&(s.data()||{}).n||{},n=v=>typeof v==='number'&&Number.isFinite(v)?v:0;
    CAB.sum=new Map(Object.keys(all).map(id=>{const x=all[id]||{};return [id,{title:String(x.title||''),bases:Array.isArray(x.bases)?x.bases:[],mb:n(x.mb),bl:n(x.bl),wn:n(x.wn),ag:n(x.ag),lv:n(x.lv)}];}));CAB.pub=new Map([...CAB.sum].map(([id,x])=>[id,x.bases]));drawn();},
    ()=>{CAB.err='The region’s bases could not be read just now.';}));
}
shell=(f=>function(){try{cabFollow();}catch(e){}return f.apply(this,arguments);})(shell);

/* a base's name for a hex: the kind its ground suggests (a Fort on hills and mountains, a Camp below), and a word drawn
   for the hex, passing over the words the nation's bases have; "Another name" moves on (S.cabTry) */
function cabKindFor(c){return MAP.T[c]>=3?'fort':'camp';}
function cabIdea(c,k,t){
  const used=new Set(cabMine().map(b=>b.w)),s=hash(REG.id+':base:'+c);let w=CAB_WORDS[0];
  for(let i=0;i<CAB_WORDS.length;i++){const x=CAB_WORDS[(s+t+i)%CAB_WORDS.length];if(!used.has(x)){w=x;break;}}
  return {c,k,w,nm:cabName(k,w)};
}
/* the hex being founded on keeps its kind and name choice (S.cabSel); any other hex has its suggestion */
function cabSelect(c){if(!S.cabSel||S.cabSel.c!==c)S.cabSel={c,k:cabKindFor(c),t:0};return S.cabSel;}
function cabPick(c){const x=S.cabSel&&S.cabSel.c===c?S.cabSel:null;return cabIdea(c,x?x.k:cabKindFor(c),x?x.t:0);}
/* a page that only looks (an admin observing, a player view) founds nothing */
function cabActs(){return !((typeof OBS!=='undefined'&&OBS)||(typeof PV!=='undefined'&&PV));}
/* up to three places a base could stand, nearest the capital first and each bases.gap from the others: a few hundred
   hexes are looked at, once for each change of the map, the bases or the minute */
let cabSiteMemo={};
function cabSites(T,now){
  const mi=T.byId[myId()],cap=cellOf(S.nation&&S.nation.loc),gap=caCfg('bases.gap'),min=Math.floor(now/60000);
  if(mi===undefined||cap<0||!(gap>0))return [];
  if(cabSiteMemo.T===T&&cabSiteMemo.v===CAB.ver&&cabSiteMemo.m===min)return cabSiteMemo.out;
  const cand=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===mi&&MAP.T[c]>=2)cand.push([hexDist(c,cap),c]);
  cand.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const out=[];let looked=0;
  for(const [d,c] of cand){if(out.length>=3||looked>=600)break;if(d<2)continue;looked++;
    if(out.some(x=>hexDist(x,c)<gap))continue;if(!cabSpotWhy(c,T,now))out.push(c);}
  cabSiteMemo={T,v:CAB.ver,m:min,out};return out;
}

/* ── the drawing: walls, two rows of barracks and a flag mast flying the nation's colour. Nothing of what is inside ── */
/* as SVG, in the theme's own colours (CSS variables, light and dark alike): lv grows it (#798), flag is the nation's
   colour */
function cabSVG(lv,flag,label,cls){
  const L=Math.max(1,Math.min(5,lv||1)),m=[];for(let i=0;i<7;i++)m.push(`<rect class="cab-w" x="${(8+i*44/6).toFixed(1)}" y="19" width="4" height="5"/>`);
  const towers=L>=2?`<rect class="cab-w" x="4" y="17" width="10" height="12"/><rect class="cab-w" x="50" y="17" width="10" height="12"/>`:'';
  const rows=[30,38].concat(L>=4?[44]:[]).map(y=>`<rect class="cab-b" x="15" y="${y}" width="34" height="5" rx="1"/>`).join('');
  return `<svg class="cab-svg${cls?' '+cls:''}" viewBox="0 0 64 64" role="img" aria-label="${esc(label||'A military base')}" focusable="false"><title>${esc(label||'A military base')}</title>`+
    `<rect class="cab-w" x="8" y="24" width="48" height="32" rx="1"/>${m.join('')}${towers}${rows}<path class="cab-g" d="M28 56v-6a4 4 0 0 1 8 0v6z"/>`+
    `<line class="cab-m" x1="32" y1="25" x2="32" y2="4"/><path class="cab-f" d="M32 4.5h14l-3.5 3.5 3.5 3.5h-14z" style="fill:${esc(flag||'var(--stamp)')}"/></svg>`;
}
/* on the map's canvas, in its own colours (col, read from the same CSS variables): W the glyph's width */
function cabGlyph(g,x,y,W,col,flag){
  const u=W/16;g.save();g.translate(x,y);g.lineJoin='round';g.lineWidth=Math.max(1,u*1.1);g.strokeStyle=col.ink;g.fillStyle=col.sheet;
  g.beginPath();g.rect(-7*u,-3*u,14*u,10*u);g.fill();g.stroke();
  for(let i=0;i<4;i++){g.beginPath();g.rect((-7+i*4)*u,-5.2*u,2*u,2.2*u);g.fill();g.stroke();}
  g.globalAlpha=0.6;g.fillStyle=col.ink;g.fillRect(-5*u,-1*u,10*u,2*u);g.fillRect(-5*u,2.4*u,10*u,2*u);g.globalAlpha=1;
  g.beginPath();g.moveTo(0,-3*u);g.lineTo(0,-11*u);g.stroke();
  g.fillStyle=flag||col.stamp;g.beginPath();g.moveTo(0,-11*u);g.lineTo(6*u,-11*u);g.lineTo(4.6*u,-9.6*u);g.lineTo(6*u,-8.2*u);g.lineTo(0,-8.2*u);g.closePath();g.fill();
  g.lineWidth=Math.max(0.6,u*0.5);g.stroke();g.restore();
}
/* a base's colours: its nation's, as the map paints its land */
function cabFlag(T,uid){try{const i=T.byId[uid];return i===undefined?'':mapTerrCol(T,i,'main')||T.list[i].col||'';}catch(e){return '';}}
let cabDrawn=0;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!caHere('ca1'))return;const {g,s,col,T}=M;if(!T)return;const W=clamp(HEX_W*s*0.8,13,30),fs=Math.round(10.5*(typeof axMapL==='function'?axMapL():1));let n=0;
  g.font='italic 600 '+fs+'px '+MAP_FONT;g.textAlign='center';
  for(const b of cabAll()){const [x,y]=M.scr(b.hex);if(M.off(x,y))continue;n++;cabGlyph(g,x,y,W,col,cabFlag(T,b.uid));
    if(s*HEX_W<9||!b.nm)continue;const tw=mapTW(g,b.nm),bx={x:x-tw/2-2,y:y+W*0.5,w:tw+4,h:fs+3};
    if(M.boxes&&M.boxes.some(q=>q.x<bx.x+bx.w&&bx.x<q.x+q.w&&q.y<bx.y+bx.h&&bx.y<q.y+q.h))continue;if(M.boxes)M.boxes.push(bx);mfxLabel(g,b.nm,x,y+W*0.5+fs,col,3);}
  /* at the map's edge the globe shows a second turn, drawn after the first: count them together (test/ca-base-e2e.mjs) */
  cabDrawn=M.first?n:cabDrawn+n;
}});
const CAB_ICO=`<svg class="lg-ico cab-ico" viewBox="0 0 64 64" aria-hidden="true"><rect class="cab-w" x="8" y="24" width="48" height="32"/><rect class="cab-b" x="15" y="31" width="34" height="6"/><line class="cab-m" x1="32" y1="25" x2="32" y2="4"/><path class="cab-f" d="M32 4.5h14l-3.5 3.5 3.5 3.5h-14z" style="fill:var(--stamp)"/></svg>`;
MAP_LEGEND.push(()=>caHere('ca1')&&cabAll().length?`<span class="lg" data-ca="ca1">${CAB_ICO}Military base</span>`:'');
MAP_TIP.push(({kind,cell})=>{if(cell<0||kind==='mini'||!caHere('ca1'))return '';try{const b=cabAt(cell);if(!b)return '';const T=territory(),i=T.byId[b.uid];
  return `${b.nm||'A military base'} (${b.mine?'your military base':'military base'+(i!==undefined?' of '+T.list[i].n.name:'')})`;}catch(e){return '';}});

/* ── a base's card, on the map's side panel and the Cities page ── */
function cabCardHTML(b,T,where){
  const i=T.byId[b.uid],who=i!==undefined?T.list[i].n.name:'',own=b.mine,p=own?cabMine().find(x=>x.id===b.id):null;
  return `<div class="cab-card${where==='mp'?' cab-mp':''}" data-id="${esc(b.id)}">${cabSVG(b.lv,cabFlag(T,b.uid),b.nm,'cab-pic')}<div class="cab-tx">`+
    `<p class="eyebrow">${own?'Your military base':'Military base'+(who?' of '+esc(who):'')}</p><p class="cab-nm"><b>${esc(b.nm||'A military base')}</b> <span class="chip">${esc(CAB_LV[b.lv]||CAB_LV[1])}</span></p>`+
    `<p class="hint">${esc(cap1(placePhrase(b.hex)))}${p&&p.at?` · founded ${esc(fmtDate(p.at))}`:''}</p>`+
    (cabLvText(b.lv||1)?`<p class="hint cab-lv">${esc(cabLvText(b.lv||1))}</p>`:'')+(p?cabUpHTML(p,Date.now()):'')+
    (where!=='mp'?`<p><button type="button" class="linkish small" data-act="cab-show" data-c="${b.hex}">Show on the map</button></p>`:'')+`</div></div>`;
}
/* a level's divisions and building slots (bases.level.*), as a phrase; '' while the config has none */
function cabLvText(lv){const d=caCfg('bases.level.divisions'),s=caCfg('bases.level.slots'),D=Array.isArray(d)?d[lv-1]:0,N=Array.isArray(s)?s[lv-1]:0;
  return D>0&&N>0?`${CAB_LV[lv]}: ${D} division${D===1?'':'s'}, ${N} building slots${lv===1?', the first factory free':''}`:'';}
/* raising a base to level `to` (2 to 5): its price (materials, and gold bars from Fort) and hours of the region's own
   time, as the server's baseUpPrice and baseUpHours; null or 0 while the config has none */
function cabUpPrice(to){if(!(to>=2&&to<=5))return null;const out={};for(const r of CAB_PAYRES){const v=caCfg('bases.up.'+r);if(!Array.isArray(v)||!(v[to-2]>=0))return null;if(v[to-2]>0)out[r]=v[to-2];}return out;}
function cabUpHours(to){const v=caCfg('bases.up.hours');return Array.isArray(v)&&v[to-2]>0?v[to-2]:0;}
const cabCost=P=>[costText(P),P.gold?P.gold+' gold bar'+(P.gold===1?'':'s'):''].filter(Boolean).join(', ');
const cabHrs=h=>h<1?Math.max(1,Math.round(h*60))+' minutes':h+(h===1?' hour':' hours');
/* what the nation lacks of a price, gold bars included */
function cabLack(P,now){const st=cabHave(now),out=lacking(P,st);if(P.gold>0&&num0(st.gold)+1e-6<P.gold)out.push(Math.ceil(P.gold-num0(st.gold))+' gold bars');return out;}
/* the upgrade on a base's card (the nation's own): under way with the real time left (the quote is in the region's own
   hours, as every quote is), or the next level with its price and the button */
function cabUpHTML(p,now){
  if(!cabActs())return '';const lv=p.lv||1,up=p.up,msg=CAB.msg&&CAB.mc===p.id?`<p class="war-msg" role="alert">${esc(CAB.msg)}</p>`:'';
  if(up&&up.lv>lv){const left=up.end-now;return `<p class="hint cab-up">Becoming a ${esc(CAB_LV[up.lv]||'')}: ${left>0?'ready in '+esc(fmtWait(left)):'finishing…'}</p>`;}
  const to=lv+1,P=cabUpPrice(to),h=cabUpHours(to);if(lv>=5||!P||!h)return msg;
  const miss=cabLack(P,now);
  return `<div class="cab-up"><p class="hint">Next, ${esc(cabLvText(to))}. Raising it costs ${esc(cabCost(P))} and takes ${esc(cabHrs(h))}.</p>`+
    `<button type="button" class="btn sm" data-act="cab-up" data-id="${esc(p.id)}"${miss.length||CAB.busy?' disabled':''}>${CAB.busy&&CAB.mc===p.id?'Raising…':'Raise to '+esc(CAB_LV[to])}</button>`+
    (miss.length?`<p class="hint">You need ${esc(list(miss))} more.</p>`:'')+msg+`</div>`;
}
/* the form for a hex: its name (Another name), its kind, the price, and the button; or why a base cannot stand there */
/* what a base founded comes with: its starter division (#820, functions/ca-starter.js) */
const cabStarter=()=>{const v=caCfg('starter.units')||[],u=['Bolt-action rifle','Landship'].map((m,i)=>v[i]>0?`${v[i]} ${m}${v[i]===1?'':'s'}`:'').filter(Boolean);return u.length?` It comes with a division of ${list(u)}, free.`:'';};
function cabFormHTML(c,T,now){
  const why=cabProblem(c,T,now),nth=cabCounted()+1,price=cabPrice(nth);
  const msg=CAB.msg&&CAB.mc===c?`<p class="war-msg" role="alert">${esc(CAB.msg)}</p>`:'';
  if(why)return `<p class="hint cab-why">${esc(why)}</p>${msg}`;
  if(!price)return `<p class="hint cab-why">Military bases are not ready yet.</p>`;
  const P=cabPick(c),miss=lacking(price,cabHave(now)),busy=CAB.busy;
  return `<div class="cab-form" data-c="${c}"><div class="cab-row">${cabSVG(1,cabFlag(T,myId()),P.nm,'cab-pic cab-sm')}<div><p class="cab-nm"><b>${esc(P.nm)}</b></p>`+
    `<button type="button" class="linkish small" data-act="cab-name" data-c="${c}">Another name</button></div></div>`+
    `<fieldset class="cab-kinds"><legend class="lbl">Its kind</legend>${CAB_LAND.map(k=>`<label><input type="radio" name="cab-k-${c}" data-act="cab-kind" data-c="${c}" value="${k}"${P.k===k?' checked':''}> ${CAB_KINDS[k]}</label>`).join(' ')}</fieldset>`+
    `<p class="hint">Your ${cabOrd(nth)} base costs ${esc(costText(price))}.${esc(cabStarter())} It does not count as one of your cities.</p>`+
    `<button type="button" class="btn" data-act="cab-found" data-c="${c}"${miss.length||busy?' disabled':''}>${busy&&CAB.mc===c?'Founding…':'Found '+esc(P.nm)}</button>`+
    (miss.length?`<p class="hint">You need ${esc(list(miss))} more.</p>`:'')+msg+`</div>`;
}
function cabOrd(n){return ['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'][n-1]||n+'th';}
/* the map's side panel: a base on the hex, any nation's; on a hex of your own land, the founding form */
MAP_PANEL.push(ctx=>{
  const c=ctx&&ctx.cell;if(!(c>=0)||!caHere('ca1')||!S.nation)return '';
  try{const T=territory(),now=Date.now(),b=cabAt(c),mi=T.byId[myId()];
    if(b)return `<section class="cab-panel" data-ca="ca1" aria-label="Military base">${cabCardHTML(b,T,'mp')}</section>`;
    if(mi===undefined||T.owner[c]!==mi||cityState(T).byCell.get(c)||!cabActs()||(typeof cbgRuinAt==='function'&&cbgRuinAt(c)))return '';
    return `<section class="cab-panel" data-ca="ca1" aria-label="Found a military base"><h3 class="lbl-h">Found a military base here</h3>${cabFormHTML(c,T,now)}</section>`;}catch(e){return '';}
});

/* the Cities page: the nation's bases under its cities, and where the next could stand */
function cabCitiesHTML(){
  if(!caHere('ca1')||!S.nation||cellOf(S.nation.loc)<0)return '';
  const T=territory(),now=Date.now(),mine=cabAll().filter(b=>b.mine),nth=cabCounted()+1,price=cabPrice(nth),A=cabAllowed(now);
  let h=`<section class="section cab-sec" id="cab-sec" data-ca="ca1" aria-labelledby="cab-h"><h2 class="h2" id="cab-h">Military bases</h2>`+
    `<p class="hint">A military base houses your soldiers. It stands on your own land, on an empty hex at least ${esc(String(caCfg('bases.gap')||''))} hexes from any other base, never on a gold deposit, a river or a wonder’s site. It is not one of your cities: it has no shops or houses, and it does not trade, pay taxes or grow.</p>`;
  if(A&&A.may)h+=`<p class="hint">${esc(S.nation.name)} may hold ${A.may} military base${A.may===1?'':'s'}: one from ${esc(fmtPopShort(A.need[0]/1e6))} people, more as it grows, and one each for a General Staff and High Command.</p>`;
  if(CAB.mine===null)h+=`<p class="muted">Looking for your bases…</p>`;
  else if(mine.length)h+=`<div class="cab-list">${mine.map(b=>cabCardHTML(b,T,'cx')).join('')}</div>`;
  else h+=`<p class="muted">${esc(S.nation.name)} has no military base yet.</p>`;
  if(CAB.err)h+=`<p class="err">${esc(CAB.err)}</p>`;
  const left=CAB.busy?null:cabLeft();
  if(left&&cabActs())h+=`<p class="hint cab-left">${esc(cabCost(left.r))} ${Object.keys(left.r).length===1?'is':'are'} set aside for ${left.r.food?'a drill':'a base or an upgrade'} that did not go through. It goes to the next, or <button type="button" class="linkish" data-act="cab-back">give it back</button>.</p>`;
  const lim=cabLimitWhy(now);
  if(!cabActs()){}
  else if(lim)h+=`<p class="hint">${esc(lim)}</p>`;
  else if(price&&CAB.mine!==null){
    const sites=cabSites(T,now),miss=lacking(price,cabHave(now));
    h+=`<h3 class="h3">Found a base</h3><p class="hint">Your ${cabOrd(nth)} base costs ${esc(costText(price))}.${esc(cabStarter())}${miss.length?` You need ${esc(list(miss))} more.`:''}</p>`;
    h+=sites.length?`<ul class="cab-sites">${sites.map(c=>{const P=cabPick(c);return `<li><span>${esc(cap1(placePhrase(c)))}</span> <button type="button" class="btn sm" data-act="cab-found" data-c="${c}"${miss.length||CAB.busy?' disabled':''}>Found ${esc(P.nm)}</button> <button type="button" class="linkish small" data-act="cab-show" data-c="${c}">Map</button></li>`;}).join('')}</ul>`
      :`<p class="hint">No hex of your land can take a base just now.</p>`;
    h+=`<p class="hint">Or pick any hex of your land on the <button type="button" class="linkish" data-act="go" data-v="map">map</button>, and found it from there.</p>`;
    if(CAB.msg&&CAB.mc>=0&&!S.cabOnMap)h+=`<p class="war-msg" role="alert">${esc(CAB.msg)}</p>`;
  }
  return h+`</section>`;
}
citiesView=(f=>function(){const h=f.apply(this,arguments);let x='';try{x=cabCitiesHTML();}catch(e){x='';}return h+x;})(citiesView);

/* ── the price, set aside first (functions/ca-bases.js): taken from the stock into the saved record, n.cbe {id, r, t},
   one at a time, inside a commit where the stock is reckoned (n._cb: pk {id, r} sets it aside, rel id gives it back,
   drop id lets it go, spent). The server founds a base only when the saved record holds a payment that covers its price
   and has founded no base before (the base keeps its id: pay) ── */
const CAB_PAY=/^cb[A-Za-z0-9]{10}$/;
/* what a payment set aside may hold: what is taken from the stock (food for a drill, #805), and gold bars */
const CAB_STK=Object.freeze(['food',...CAB_RES]),CAB_SET=Object.freeze([...CAB_STK,'gold']);
function cabPayId(){const a='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',r=new Uint32Array(10);crypto.getRandomValues(r);let s='cb';for(const x of r)s+=a[x%a.length];return s;}
function cabPayClean(r){if(!r||typeof r!=='object')return null;const out={};for(const k of CAB_SET){const v=Number(r[k]);if(Number.isFinite(v)&&v>0&&v<=1e6)out[k]=Math.round(v);}return Object.keys(out).length?out:null;}
function cabEsc(n){const e=n&&n.cbe;return e&&typeof e==='object'&&typeof e.id==='string'&&CAB_PAY.test(e.id)&&e.r&&typeof e.r==='object'?e:null;}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];const J=n._cb;delete n._cb;if(!J||typeof J!=='object')return [];now=now||Date.now();
  /* gold bars (an upgrade's, from Fort on) are held in n.au, which the gold's own hook (earlier in the script) has
     brought up to now in this commit */
  let st=null;const S0=()=>st||(st=stockNow(n,now)),e=cabEsc(n),au=()=>n.au&&Number.isFinite(n.au.v)?n.au.v:0;
  if(J.pk&&!e&&typeof J.pk.id==='string'&&CAB_PAY.test(J.pk.id)){const r=cabPayClean(J.pk.r),s=S0();
    if(r&&CAB_STK.every(k=>num0(s[k])+1e-6>=(r[k]||0))&&au()+1e-6>=(r.gold||0)){for(const k of CAB_STK)if(r[k])s[k]=num0(s[k])-r[k];
      if(r.gold)n.au={v:Math.round((au()-r.gold)*1e4)/1e4,t:n.au.t};n.cbe={id:J.pk.id,r,t:now};}}
  if(J.rel&&e&&e.id===J.rel){const s=S0();for(const k of CAB_STK)if(e.r[k]>0)s[k]=stockLimit(n,k,num0(s[k])+e.r[k],s[k]);
    if(e.r.gold>0)n.au={v:Math.min(GD_MAX_V,au()+e.r.gold),t:n.au&&n.au.t||now};delete n.cbe;}
  if(J.drop&&e&&e.id===J.drop)delete n.cbe;
  if(st){n.stock=roundStock(st);n.stockAt=now;}
  return [];
});
NORM_HOOKS.push((n,d)=>{const e=d&&d.cbe,r=e&&typeof e==='object'?cabPayClean(e.r):null;
  if(r&&typeof e.id==='string'&&CAB_PAY.test(e.id)&&typeof e.t==='number'&&isFinite(e.t)&&e.t>0)n.cbe={id:e.id,r,t:e.t};else delete n.cbe;});
/* set the price aside, and wait for the save that holds it: true once the server can read it there */
async function cabSetAside(id,r){
  const n=clone(S.nation);n._cb={pk:{id,r}};commit(n);
  const e=cabEsc(S.nation);if(!e||e.id!==id)return false;
  return cabSaved();
}
async function cabSaved(){try{saveSoon();await flushNow();}catch(err){}return !(remoteDirty||remoteBusy||saveFailed);}
function cabPayDo(k,id){const e=cabEsc(S.nation);if(!e||e.id!==id)return;const n=clone(S.nation);n._cb={[k]:id};commit(n);}
/* a payment still set aside while no founding is under way is let go once the bases read show it founded one. One that
   founded none (the server gave no answer, or the page closed in between) stays set aside: it goes to the next base, or
   back to the stock when the player asks (the Cities page). Nothing here waits on a clock */
function cabSettle(){
  const e=cabEsc(S.nation);if(!e||CAB.busy||CAB.mine===null||!caHere('ca1'))return;
  if(CAB.mine.some(b=>cabPays(b).includes(e.id)))cabPayDo('drop',e.id);
}
let cabSettleQ=false;
function cabSettleSoon(){if(cabSettleQ||!cabEsc(S.nation))return;cabSettleQ=true;setTimeout(()=>{cabSettleQ=false;try{cabSettle();}catch(e){}},0);}
/* the payment set aside that founded no base yet, or null */
function cabLeft(){const e=cabEsc(S.nation);return e&&Array.isArray(CAB.mine)&&!CAB.mine.some(b=>cabPays(b).includes(e.id))?e:null;}
/* what the nation has towards a base or an upgrade: its stock and gold bars, and what it has set aside already */
function cabHave(now){const st=stockNow(S.nation,now),e=cabLeft();st.gold=rareNow(S.nation,'gold',now);if(e)for(const k of CAB_SET)if(e.r[k]>0)st[k]=num0(st[k])+e.r[k];return st;}
/* a payment that covers the price: each material at least the price's */
const cabCovers=(r,p)=>Object.entries(p).every(([k,v])=>(r[k]||0)>=v);

/* ── founding: the price set aside and saved, then the server founds it ── */
async function cabFound(c){
  if(CAB.busy||!caHere('ca1')||!S.nation||!cabActs())return;
  CAB.mc=c;S.cabOnMap=S.view==='map';
  const say=m=>{CAB.msg=m;if(S.view==='map'){try{updateMapPanel();}catch(e){render();}}else render();};
  /* the price goes by the base's number, so the nation's bases must have been read */
  if(CAB.mine===null)return say('Your bases are still being read. Try again in a moment.');
  cabSettle();
  const T=territory(),now=Date.now(),why=cabProblem(c,T,now),price=cabPrice(cabCounted()+1);
  if(why)return say(why);
  if(!price)return say('Military bases are not ready yet.');
  const miss=lacking(price,cabHave(now));if(miss.length)return say('You need '+list(miss)+' more.');
  const P=cabPick(c);CAB.busy=true;say('');
  const r=await cabPaid(price,op=>op({op:'caBase',c,k:P.k,w:P.w}),say,'The base could not be founded just now.');
  if(!r)return;
  const b=r.base;
  if(Array.isArray(CAB.mine)&&!CAB.mine.some(x=>x.id===b.id)){CAB.mine=CAB.mine.concat([b]);CAB.ver++;}
  S.cabSel=null;CAB.msg='';CAB.mc=-1;
  if(S.view==='map'){try{updateMapPanel();redrawMaps();}catch(e){render();}}else render();
  toast(`${b.nm} has been founded ${placePhrase(b.c)}${r.starter&&r.starter.div?', with a division of its own':''}.`);
}
/* a price set aside and saved, then the server asked for what it pays (ask(send) sends one civic request, with the
   payment's id). A payment set aside before that paid for nothing goes to this price when it covers it; one that does not
   goes back to the stock first, and the price is set aside anew. Refused: the payment goes back. With no answer it may
   have paid: the bases read settle it (cabSettle), and if none has its id it stays set aside for the next price.
   → the server's answer (with base, a readiness raise's rd, #802, an alert's al, a drill's dl or a request for passage, ask), or null once say() has said why. CAB.busy is set
   by the caller and cleared here */
async function cabPaid(price,ask,say,fail){
  let was=cabLeft();if(was&&!cabCovers(was.r,price)){cabPayDo('rel',was.id);was=null;}
  const pay=was?was.id:cabPayId();
  let held=false;try{held=was?await cabSaved():await cabSetAside(pay,price);}catch(e){held=false;}
  if(!held){CAB.busy=false;if(!was)cabPayDo('rel',pay);say('The price could not be set aside just now. Try again in a moment.');return null;}
  let r=null;
  try{const api=await window.claude.use('civic');r=await ask(d=>api.request(Object.assign(d,{pay})));}
  catch(e){CAB.busy=false;if(e&&e.details&&e.details.code)cabPayDo('rel',pay);else cabSettleSoon();say((e&&e.message)||fail);return null;}
  CAB.busy=false;
  if(!r||!r.ok||!(r.base||r.rd||r.al||r.dl||r.ask)){cabSettleSoon();say(fail);return null;}
  cabPayDo('drop',pay);return r;
}
/* raising a base a level: its price set aside and saved, then the server starts the upgrade (op caBaseUp), and the
   region's resolver ends it when its hours are up */
async function cabUp(id){
  if(CAB.busy||!caHere('ca1')||!S.nation||!cabActs())return;
  CAB.mc=id;const say=m=>{CAB.msg=m;if(S.view==='map'){try{updateMapPanel();}catch(e){render();}}else render();};
  if(CAB.mine===null)return say('Your bases are still being read. Try again in a moment.');
  cabSettle();
  const b=cabMine().find(x=>x.id===id),now=Date.now();if(!b)return say('No such base of yours.');
  if(b.up)return say(`${b.nm||'This base'} is being raised a level already.`);
  const to=(b.lv||1)+1,P=cabUpPrice(to);if(to>5||!P||!cabUpHours(to))return say(to>5?'A Command Base has no higher level.':'Base upgrades are not ready yet.');
  const miss=cabLack(P,now);if(miss.length)return say('You need '+list(miss)+' more.');
  CAB.busy=true;say('');
  const r=await cabPaid(P,op=>op({op:'caBaseUp',id}),say,'The base could not be raised just now.');
  if(!r)return;
  if(Array.isArray(CAB.mine)){CAB.mine=CAB.mine.map(x=>x.id===id?Object.assign({},x,{up:r.base.up}):x);CAB.ver++;}
  CAB.msg='';CAB.mc=-1;cabDue();
  if(S.view==='map'){try{updateMapPanel();}catch(e){render();}}else render();
  toast(`${b.nm} is being raised to a ${CAB_LV[to]}.`);
}
/* an upgrade or a building (#799) whose hours are up is the region's resolver's to end (functions/ca-base-levels.js,
   functions/ca-base-bld.js): its tick finds it within minutes, and the page asks at once (op caResolve), for each base
   once every 30 seconds at most (one asked within them is asked again when they are over). A timer waits for the next
   one due; the bases read bring the new level */
const cabAsked=new Map();let cabDueT=0;
function cabDue(){
  clearTimeout(cabDueT);if(!caHere('ca1')||!Array.isArray(CAB.mine))return;
  const now=Date.now();let soon=Infinity,ask=false;
  for(const b of CAB.mine)for(const u of [b&&b.up,b&&b.bu]){if(!u||!(u.end>0))continue;
    if(u.end<=now){const a=cabAsked.get(b.id)||0;if(a>now)soon=Math.min(soon,a);else{cabAsked.set(b.id,now+30000);ask=true;}}else soon=Math.min(soon,u.end);}
  if(ask)window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});
  const wait=(soon<Infinity?soon:now+30000)-now;
  if(soon<Infinity||ask)cabDueT=setTimeout(()=>{try{cabDue();if(S.view==='map')updateMapPanel();else if(S.view==='cities')render();}catch(e){}},Math.min(Math.max(1000,wait+1500),6*3600000));
}
/* a city or a gold town is not founded on a base's hex (where Citadel Ares 1 is on, as the bases are) */
citySpotProblem=(f=>function(cell){const w=f.apply(this,arguments);if(w||!caHere('ca1'))return w;const b=cabAt(cell);return b?`${b.nm||'A military base'} stands on this hex.`:'';})(citySpotProblem);
gtFoundWhy=(f=>function(n,cell){const w=f.apply(this,arguments);if(w||!caHere('ca1'))return w;const b=cabAt(cell);return b?`${b.nm||'A military base'} stands on this hex.`:'';})(gtFoundWhy);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="cab-"]');if(!el||!S.nation||!caHere('ca1'))return;const a=el.dataset.act,c=+el.dataset.c;
  if(a==='cab-back'){e.preventDefault();const x=CAB.busy?null:cabLeft();if(x&&cabActs()){cabPayDo('rel',x.id);render();toast(`${cabCost(x.r)} went back to your stock.`);}return;}
  if(a==='cab-up'){e.preventDefault();cabUp(el.dataset.id);return;}
  if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;
  if(a==='cab-found'){e.preventDefault();cabFound(c);}
  else if(a==='cab-name'){e.preventDefault();cabSelect(c).t++;if(S.view==='map'){try{updateMapPanel();}catch(err){render();}}else render();}
  /* the hex is picked again after go('map'): opening the map lets the land-credit coach (lcPick) pick a block to claim
     for a nation that still has credits to spend, which would put the base out of the panel */
  else if(a==='cab-show'){e.preventDefault();CAB.msg='';centerMain(c,NEAR_Z);const pick=()=>{S.mapSel=null;S.mapCell=c;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.mapInspect=null;};pick();if(S.view!=='map'){go('map');pick();}updateMapPanel();redrawMaps();}
});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.act!=='cab-kind'||!S.nation||!caHere('ca1'))return;const c=+el.dataset.c;
  if(!CAB_LAND.includes(el.value)||!Number.isSafeInteger(c))return;cabSelect(c).k=el.value;if(S.view==='map'){try{updateMapPanel();}catch(err){render();}}else render();});
/* for the tests (test/ca-base-e2e.mjs): the state, the rules, and a click on a hex of the main map as a player's */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caBases={CAB,CAB_WORDS,CAB_KINDS,CAB_LV,cabAll,cabMine,cabAt,cabSites,cabProblem,cabSpotWhy,cabPrice,cabPick,cabSVG,cabFound,cabUp,cabUpPrice,cabUpHours,cabLvText,cabAllowed,cabLimitWhy,cabCounted,drawn:()=>cabDrawn,
  sites:()=>cabSites(territory(),Date.now()),why:c=>cabProblem(c,territory(),Date.now()),cityWhy:c=>citySpotProblem(c,territory()),dist:(a,b)=>hexDist(a,b),stock:()=>stockNow(S.nation,Date.now()),
  click:c=>{const cv=document.querySelector('canvas.map-cv[data-map="main"]');if(!cv)return false;centerMain(c,NEAR_Z);mapClick(cv,c,null);redrawMaps();return true;},
  paint:()=>{try{updateMapPanel();redrawMaps();}catch(e){render();}}};}catch(e){}
