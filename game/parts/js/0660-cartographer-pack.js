/* ───────── the Cartographer's Pack: the nation's land as every player in the region sees it ─────────
   Four finishes for the land (cz te, where the Founder's Gilt sits), three lines for its border (cz tb), three map
   colours (n.mapc, chosen in Settings among the others: CTG_MC, beside nationColor), the Wind Rose beside the capital
   (a pin), the epithet "the Surveyor" and the Blueprint look for the poster (PST_LOOKS.blueprint: anyone may try it in
   the poster dialog, saving it needs the pack). Other players' maps show a piece only while the server's finery list
   has it (czHolds). Under a lens the land keeps the lens's plain colours. A finish or a border line can be tried on
   the player's own world map from the Shop (CTG.try): only they see it there, the poster leaves it out, and nothing
   is saved. */
const CTG={try:null},CTG_TE=['te-hatch','te-stipple','te-wash','te-grid','te-fret'],CTG_TB=['tb-survey','tb-pearl','tb-ribbon'];
/* three sets of dots for the stippled finish, in hex radii from a hex's centre; each hex takes one of them */
/* the Mayan Pack's land: a stepped fret in each hex (a flight of steps and a hook), in hex radii from its centre */
const CTG_FRET=[[-.5,.42],[-.5,.18],[-.27,.18],[-.27,-.06],[-.04,-.06],[-.04,-.42],[.5,-.42],[.5,.3],[.13,.3],[.13,-.13],[.3,-.13]];
const CTG_DOTS=[[-.42,-.3,.12,-.52,.5,-.12,-.18,.18,.34,.4,-.5,.36,.02,-.08],[.36,-.36,-.3,-.46,-.02,.3,.52,.16,-.48,.08,.16,.56,-.22,-.12],[-.08,-.5,.44,-.3,-.44,-.12,.22,.12,-.2,.46,.5,.42,-.04,.04]];
/* a colour mixed toward black (f < 0) or toward white (f > 0) */
function ctgMix(hex,f){const c=safeColor(hex,'#57A6DE');return '#'+[1,3,5].map(i=>{const x=parseInt(c.slice(i,i+2),16),y=Math.round(f<0?x*(1+f):x+(255-x)*f);return Math.max(0,Math.min(255,y)).toString(16).padStart(2,'0');}).join('');}
/* a dark paper (the dark theme, the Night and Blueprint posters): border lines are then drawn light */
function ctgDark(hex){const c=safeColor(hex,'');if(!c)return false;return (0.2126*parseInt(c.slice(1,3),16)+0.7152*parseInt(c.slice(3,5),16)+0.0722*parseInt(c.slice(5,7),16))/255<0.4;}
/* the finish and the border line a nation on the map wears (cz: held, or tried on by the player on their own map). The
   map's territory is kept while borders stay put, with the nation records it was made from: the current record is read
   instead, so a change of look shows at the next drawing. */
function ctgLook(x){let c=null;try{c=cz(x.me&&S.nation?S.nation:(S.world&&S.world[x.id])||x.n);}catch(e){c=null;}return {te:c&&CTG_TE.includes(c.te)?c.te:'',tb:c&&CTG_TB.includes(c.tb)?c.tb:''};}
/* a finish over a nation's land: only its hexes in view (cells), clipped to them */
function ctgFinish(g,M,o,cells,te,col){
  const s=M.s,T=M.T,out=(i,j)=>j<0||T.owner[j]!==o;
  g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.4);g.clip();
  if(te==='te-wash'){/* the map colourist's way: the colour laid on deep along the border, paling inward */
    g.beginPath();edgeList(g,cells,out);g.lineJoin='round';g.lineCap='round';g.strokeStyle=col;
    g.globalAlpha=0.3;g.lineWidth=HEX_R*1.6;g.stroke();g.globalAlpha=0.5;g.lineWidth=HEX_R*0.75;g.stroke();return;}
  if(M.draft||s*HEX_W<7)return;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  x0-=HEX_R;x1+=HEX_R;y0-=HEX_R;y1+=HEX_R;const ink=ctgMix(col,ctgDark(M.col.sheet)?0.55:-0.5);g.lineCap='butt';
  if(te==='te-hatch'){/* the engraver's cross-hatching, in a deep shade of the land's own colour, lined up across the region */
    const sp=HEX_R*0.5,h=y1-y0;g.beginPath();for(let x=Math.floor((x0-h)/sp)*sp;x<x1;x+=sp){g.moveTo(x,y1);g.lineTo(x+h,y0);}
    g.globalAlpha=0.42;g.strokeStyle=ink;g.lineWidth=0.7/s;g.stroke();
    if(s*HEX_W>=12){g.beginPath();for(let x=Math.floor((x0-h)/(2*sp))*2*sp;x<x1;x+=2*sp){g.moveTo(x,y0);g.lineTo(x+h,y1);}g.globalAlpha=0.3;g.stroke();}}
  else if(te==='te-stipple'){/* stippled ink, dot by dot: the same dots in a hex every time */
    const r=Math.max(0.5,0.7/s);g.beginPath();
    for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i],D=CTG_DOTS[i%3];for(let k=0;k<D.length;k+=2){const px=x+D[k]*HEX_R,py=y+D[k+1]*HEX_R;g.moveTo(px+r,py);g.arc(px,py,r,0,2*Math.PI);}}
    g.globalAlpha=0.55;g.fillStyle=ink;g.fill();}
  else if(te==='te-fret'){/* the Mayan Pack's stepped fret, one to a hex, every other one turned the other way */
    g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i],m=i%2?-1:1;CTG_FRET.forEach(([u,v],k)=>{const px=x+u*m*HEX_R,py=y+v*HEX_R;if(k)g.lineTo(px,py);else g.moveTo(px,py);});}
    g.globalAlpha=0.5;g.strokeStyle=ink;g.lineJoin='miter';g.lineWidth=Math.max(0.8/s,HEX_R*0.1);g.stroke();}
  else if(te==='te-grid'){/* a surveyor's grid, a hex's width to a square, lined up across the region, with a cross where lines meet */
    const sp=HEX_W,gx0=Math.floor(x0/sp)*sp,gy0=Math.floor(y0/sp)*sp;g.beginPath();
    for(let x=gx0;x<=x1;x+=sp){g.moveTo(x,y0);g.lineTo(x,y1);}for(let y=gy0;y<=y1;y+=sp){g.moveTo(x0,y);g.lineTo(x1,y);}
    g.globalAlpha=0.34;g.strokeStyle=ink;g.lineWidth=0.6/s;g.stroke();
    if(s*HEX_W>=16){const c=sp*0.14;g.beginPath();for(let x=gx0;x<=x1;x+=sp)for(let y=gy0;y<=y1;y+=sp){g.moveTo(x-c,y);g.lineTo(x+c,y);g.moveTo(x,y-c);g.lineTo(x,y+c);}g.globalAlpha=0.6;g.lineWidth=1.1/s;g.stroke();}}
}
/* a border line round a nation's land (mine: the player's own on their own map, a little bolder). The dash lengths are
   map units, so the pattern fits a hex's side: each side starts it again and ends where the next begins. */
function ctgBorder(g,M,o,cells,tb,col,mine){
  const s=M.s,T=M.T,R=HEX_R,dk=ctgDark(M.col.sheet),line=ctgMix(col,dk?0.6:-0.58),edges=()=>{g.beginPath();edgeList(g,cells,(i,j)=>j<0||T.owner[j]!==o);};
  g.lineJoin='round';
  if(tb==='tb-ribbon'){/* a ribbon just inside the border: the colour deep, a pale thread and a dark one, then the line */
    g.save();g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();edges();g.lineCap='butt';
    g.strokeStyle=ctgMix(col,-0.45);g.lineWidth=R*0.8;g.stroke();g.strokeStyle=M.col.sheet;g.lineWidth=R*0.62;g.stroke();g.strokeStyle=col;g.lineWidth=R*0.48;g.stroke();g.restore();
    edges();g.lineCap='round';g.strokeStyle=line;g.lineWidth=(mine?2.4:1.6)/s;g.stroke();return;}
  edges();g.lineCap='round';g.strokeStyle=M.col.sheet;g.globalAlpha=0.8;g.lineWidth=(mine?4.4:3.4)/s;g.stroke();g.globalAlpha=1;
  if(tb==='tb-survey'){/* the map-maker's mark for a frontier: dash, dot, dash */
    g.setLineDash([R*0.68,R*0.16,0.001,R*0.16]);g.lineDashOffset=R*0.34;g.strokeStyle=line;g.lineWidth=(mine?2.6:1.9)/s;g.stroke();g.setLineDash([]);g.lineDashOffset=0;return;}
  /* pearls strung along the border on a fine thread, three to a side */
  g.strokeStyle=ctgMix(col,dk?0.4:-0.4);g.lineWidth=1/s;g.stroke();
  g.setLineDash([0.001,R/3]);g.strokeStyle=ctgMix(col,-0.62);g.lineWidth=Math.max(R*0.32,(mine?4:3.4)/s);g.stroke();
  g.strokeStyle=ctgMix(col,0.85);g.lineWidth=Math.max(R*0.2,(mine?2.6:2.1)/s);g.stroke();g.setLineDash([]);
}
/* the finishes go on with the land, under the borders; the border lines over them */
MAP_LAYERS.push({stage:'land',kinds:['main','visit'],draw:M=>{
  if(lensOn(M.kind))return;const g=M.g,T=M.T;
  for(const [o,cells] of M.byO){const x=T.list[o];if(!x||x.npc||!cells.length)continue;const te=ctgLook(x).te;if(!te)continue;
    g.save();try{ctgFinish(g,M,o,cells,te,x.col);}finally{g.restore();}}
}});
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(lensOn(M.kind))return;const g=M.g,T=M.T;
  for(const [o,cells] of M.byO){const x=T.list[o];if(!x||x.npc||!cells.length)continue;const tb=ctgLook(x).tb;if(!tb)continue;
    /* a poster draws its own nation's border itself, over the band of its colour (see the poster) */
    if(PST.run&&o===PST.run.mi)continue;
    g.save();try{ctgBorder(g,M,o,cells,tb,x.col,!!x.me&&M.kind==='main');}finally{g.restore();}}
}});
/* a nation with a border line of its own has no plain one under it */
lensEdge=(f=>function(T,o,kind){const x=T.list[o];if(x&&!x.npc&&(kind==='main'||kind==='visit')&&!lensOn(kind)&&ctgLook(x).tb)return 'rgba(0,0,0,0)';return f.apply(this,arguments);})(lensEdge);
/* leaving the map takes off what was being tried on there */
go=(f=>function(v){if(CTG.try&&v!=='map'){CTG.try=null;czVer++;}return f.apply(this,arguments);})(go);
/* the note of what is being tried on, right above the world map (the map's panel is a closed sheet on a phone) */
mapBox=(f=>function(kind){const h=f.apply(this,arguments);return kind==='main'?ctgTryNote()+h:h;})(mapBox);
function ctgTryNote(){const t=CTG.try,u=t&&czU(t.id);if(!u||S.view!=='map')return '';
  return `<div class="ctg-try" role="status"><p><b>Trying on: ${esc(u.n)}.</b> Only you see it, on your own map, and nothing is saved.</p><p class="ctg-try-b"><button type="button" class="btn sm" data-act="ctg-shop">Back to the pack</button><button type="button" class="linkish small" data-act="ctg-try-off">Take it off</button></p></div>`;}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="ctg-"]');if(!el)return;const a=el.dataset.act,n=S.nation,placed=!!n&&cellOf(n.loc)>=0;
  if(a==='ctg-shop'){e.preventDefault();if(PST.open)pstHide();const tid=CTG.try&&CTG.try.id,tu=tid&&czU(tid);if(CTG.try){CTG.try=null;czVer++;}const p=tu&&SHOP_IDS[tu.src]?tu.src:(el.dataset.p&&SHOP_IDS[el.dataset.p]?el.dataset.p:'cartopack');
    if(S.view==='map'&&el.closest('.ctg-try')){redrawMaps();mlkShop(p,tid||'');return;}SHOP.dr=p;SHOP.drNew=true;go('shop');}
  else if(a==='ctg-try'){const id=el.dataset.id,u=czU(id),k=u&&u.k==='territory'?'te':u&&u.k==='boundary'?'tb':'';if(!k||!placed)return;
    CTG.try={k,id};czVer++;go('map');toast(`Trying on ${u.n}: only you see it, on your own map.`);}
  else if(a==='ctg-try-off'){CTG.try=null;czVer++;render();redrawMaps();}
  else if(a==='ctg-poster'){if(!placed)return;PST.look='blueprint';go('map');setTimeout(()=>{PST.back=null;pstShow();},80);}
  else if(a==='ctg-mc-set'){czTabFor('cz-sec-g');uxOpen('customise',null,'#cz-sec-g');}
});
/* held map colours and the poster look are chosen elsewhere: Customise's search sends the player there */
czShow=(f=>function(id){const u=czU(id);
  if(u&&u.k==='mapcol'){SG.tab='nation';uxOpen('settings',null,'.mapc-row');return;}
  if(u&&u.k==='poster'){if(!S.nation||cellOf(S.nation.loc)<0)return;PST.look='blueprint';go('map');setTimeout(()=>{PST.back=null;pstShow();},80);return;}
  return f.apply(this,arguments);})(czShow);
/* ───────── the map page's "Your map look": how the player's land looks on the world map, from the map itself ─────────
   Under "Your territory" on the map page: the map colour, with every colour there is (the locked ones too, each saying
   how it is had), and the hex backgrounds (the land finishes, cz te), each drawn in the player's own colour. Closed
   until opened (a line with the colour and the background), and kept as the player leaves it. A colour the player may
   wear is worn at once, saved as Settings saves it and the map drawn again; a hex background held opens
   Customise › Finery › Land. A locked colour from the tutorial says which task earns it; a locked piece of the Shop
   (shown while its pack is on sale) opens that pack's Shop drawer over the map page, not the Shop page. The drawer over
   the map leads with "How it looks on <nation>": the player's own land round the capital as it is now, then in each hex
   background of the pack (the one chosen first), each to be tried on the map itself (CTG.try). Closing it returns to
   the map where it was, the focus on the piece it was opened from. */
const MLK={id:''},MLK_TE=['te-hatch','te-stipple','te-wash','te-grid','te-scales','te-fret','te-gilt','te-snow','te-olive'];
const mlkPack=p=>(SHOP_FROM[p]||'the Shop').replace(/^the /,'');
/* the colour the player chose for the map, by name, while they may wear it ('' while it comes from the flag) */
function mlkMcName(n){const c=safeColor(n&&n.mapc,'');if(!c||nationColor(n)!==c)return '';return MAP_COLORS[c]||(tutMapcOf(c)||{}).mapcN||(CTG_MC[c]||[])[1]||mcGiftName(c)||'';}
/* a piece of the Shop as its lock says it: the pack and its price (the full one struck through in a sale) */
function mlkLockTxt(p){const pr=shopPrice(p);return `${esc(mlkPack(p))}${pr?` · ${shopWas(p)}${esc(pr)}`:''}`;}
function mlkLockSay(p){const pr=shopPrice(p);return `${mlkPack(p)} in the Shop${pr?', '+pr:''}`;}
/* the hex backgrounds to show: held, or for sale (a pack off sale stays out, as in Settings and Customise) */
function mlkTes(n){return MLK_TE.filter(id=>UNLOCKS[id]).map(id=>({id,p:UNLOCKS[id].src,own:czHolds(n,id,n.cz)})).filter(x=>x.own||shopSells(x.p));}
/* the card is closed until the player opens it, and stays as they leave it (on this device) */
const MLK_OPEN='statehood.mlkopen.v1';
function mlkIsOpen(){if(MLK.open===undefined)try{MLK.open=localStorage.getItem(MLK_OPEN)==='1';}catch(e){MLK.open=false;}return !!MLK.open;}
function mlkToggle(){MLK.open=!mlkIsOpen();try{localStorage.setItem(MLK_OPEN,MLK.open?'1':'');}catch(e){}
  updateMapPanel();const b=document.querySelector('#map-panel .mlk-tg');if(b)b.focus({preventScroll:true});}
const MLK_CV='<svg class="mlk-cv" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* a colour chosen on the card is worn at once: saved like Settings saves it, and the map drawn again in it */
function mlkMcSet(c){
  const n0=S.nation;if(!n0)return;c=c?safeColor(c,''):'';
  if(c&&!(tutMapcOk(n0,c)&&ctgMcOk(n0,c)))return;
  if(safeColor(n0.mapc,'')===c)return;
  const n=clone(syncInbox(n0,Date.now()));n.mapc=c;commit(n);
  if(!S.nation||safeColor(S.nation.mapc,'')!==c)return;
  if(S.settings)S.settings.mapc=c;/* Settings shows it too, any other change waiting there kept */
  /* only the map panel and the map change: the rest of the page stays as it is, not drawn again (nor moved) */
  updateMapPanel();redrawMaps();
  requestAnimationFrame(()=>{const b=document.querySelector(`#map-panel .mlk [data-act="mlk-mc"][data-val="${c}"]`);if(b)b.focus({preventScroll:true});});
  const nm=c?MAP_COLORS[c]||(tutMapcOf(c)||{}).mapcN||(CTG_MC[c]||[])[1]||mcGiftName(c)||'That colour':'';
  toast(c?`${nm} is your map colour now, for every player in your region.`:'Your land on the map takes its colour from your flag again.');
}
function mlkCard(n){
  if(!n||cellOf(n.loc)<0)return '';
  let c={};try{c=cz(n)||{};}catch(e){}
  const cur=MLK_TE.includes(c.te)&&UNLOCKS[c.te]?c.te:'',col=nationColor(n),mcN=mlkMcName(n),mc=mcN?safeColor(n.mapc,''):'';
  const open=mlkIsOpen(),teN=cur?UNLOCKS[cur].n:'Plain';
  const head=`<h3 class="mlk-h" id="mlk-h"><button type="button" class="mlk-tg" data-act="mlk-tg" aria-expanded="${open}" aria-controls="mlk-b"><span class="mlk-tx"><span class="mlk-tt">Your map look</span><span class="mlk-sum"><span class="hexchip mlk-chip" style="--hx:${col}" aria-hidden="true"></span><span class="mlk-sum-t">${esc(mcN||'Flag colour')} · ${esc(teN)}</span></span></span>${MLK_CV}</button></h3>`;
  if(!open)return `<section class="mlk" aria-labelledby="mlk-h">${head}<div class="mlk-b" id="mlk-b" hidden></div></section>`;
  if(S.mode==='world'&&!SHOP.cfg){const P=shopStatus();if(P)P.then(()=>{if(S.view==='map'&&SHOP.cfg)updateMapPanel();});}
  const sw=(x,nm,how)=>`<button type="button" class="sw${mc===x?' on':''}" style="--sw:${x}" data-act="mlk-mc" data-val="${x}" aria-pressed="${mc===x}" aria-label="Map colour: ${esc(nm)}${how?', '+esc(how):''}" title="${esc(nm)}${how?', '+esc(how):''}"></button>`;
  const locks=[];
  let sws=`<button type="button" class="chip-btn mlk-flag${!mc?' on':''}" data-act="mlk-mc" data-val="" aria-pressed="${!mc}">Match my flag</button>`+Object.keys(MAP_COLORS).map(x=>sw(x,MAP_COLORS[x],'')).join('');
  for(const s of tutMapcs()){const nm=s.mapcN;
    if(tutMapcOk(n,s.mapc)){sws+=sw(s.mapc,nm,'earned in the tutorial');continue;}
    const how=mapcHow(n,s);locks.push(`<li>${CZ_LOCK}<span><b>${esc(nm)}</b>: ${esc(how)}</span></li>`);
    sws+=`<button type="button" class="sw sw-lock" style="--sw:${s.mapc}" data-act="mlk-mc-lock" data-k="${esc(s.k)}" aria-label="Map colour: ${esc(nm)}, locked. ${esc(how)}" title="${esc(nm)}: ${esc(how)}">${CZ_LOCK}</button>`;}
  const cl={};
  for(const x of Object.keys(CTG_MC)){const nm=CTG_MC[x][1],mp=mcPackOf(x);
    if(ctgMcOk(n,x)){sws+=sw(x,nm,'from the '+mlkPack(mp));continue;}
    if(!shopSells(mp))continue;(cl[mp]=cl[mp]||[]).push(nm);
    sws+=`<button type="button" class="sw sw-lock" style="--sw:${x}" data-act="mlk-shop" data-p="${esc(mp)}" data-mc="${x}" aria-label="Map colour: ${esc(nm)}, locked. Part of the ${esc(mlkLockSay(mp))}" title="${esc(nm)}: part of the ${esc(mlkPack(mp))} in the Shop">${CZ_LOCK}</button>`;}
  for(const mp of Object.keys(cl))locks.push(`<li>${CZ_LOCK}<span><b>${list(cl[mp].map(esc))}</b>: ${mlkLockTxt(mp)}</span></li>`);
  /* the New Year gift's colour, once its box is open (never shown locked, like the gifts' below) */
  if(ctgMcOk(n,NY27_MC))sws+=sw(NY27_MC,NY27_MCN,'a New Year gift');
  /* the 100-nation gift's colour, once its box is open (never shown locked: it cannot be had any other way) */
  if(ctgMcOk(n,M100_MC))sws+=sw(M100_MC,M100_MCN,'a gift for 100 nations');
  if(ctgMcOk(n,M200_MC))sws+=sw(M200_MC,M200_MCN,'a gift for 200 nations');
  if(ctgMcOk(n,M300_MC))sws+=sw(M300_MC,M300_MCN,'a gift for 300 nations');
  for(const [c,nm] of [[M750_MC,M750_MCN],[M750_MC2,M750_MC2N]])if(ctgMcOk(n,c))sws+=sw(c,nm,'a gift for 750 nations');
  if(ctgMcOk(n,M1000_MC))sws+=sw(M1000_MC,M1000_MCN,'a gift for 1,000 nations');
  /* the hex backgrounds: Plain and those held first, then those locked, under a line for each pack and its price */
  const tes=mlkTes(n),anyLock=tes.some(x=>!x.own);
  const tile=(id,name,x)=>{const lock=!!x&&!x.own;return `<button type="button" class="mlk-t${lock?' lock':''}${cur===id?' on':''}" data-act="${lock?'mlk-shop':'mlk-cz'}"${id?` data-id="${id}"`:''}${lock?` data-p="${x.p}" aria-label="${esc(name)}, locked. ${esc(mlkLockSay(x.p))}: see how it looks on ${esc(n.name)}"`:''}><span class="mlk-tv" aria-hidden="true">${ctgLandSVG(n,{mini:1,te:id})}</span><span class="mlk-tn">${esc(name)}</span>${cur===id?'<span class="mlk-ts">Wearing</span>':''}</button>`;};
  let tiles='';
  if(tes.length){tiles=`<div class="mlk-tes" role="group" aria-label="Hex backgrounds you have">${tile('','Plain',null)}${tes.filter(x=>x.own).map(x=>tile(x.id,UNLOCKS[x.id].n,x)).join('')}</div>`;
    for(const p of [...new Set(tes.filter(x=>!x.own).map(x=>x.p))])
      tiles+=`<p class="mlk-gh" id="mlk-g-${p}">${CZ_LOCK}<span>${mlkLockTxt(p)}</span></p><div class="mlk-tes" role="group" aria-labelledby="mlk-g-${p}">${tes.filter(x=>!x.own&&x.p===p).map(x=>tile(x.id,UNLOCKS[x.id].n,x)).join('')}</div>`;}
  return `<section class="mlk open" aria-labelledby="mlk-h">${head}<div class="mlk-b" id="mlk-b">
    <p class="hint mlk-hint">How ${esc(n.name)} looks on the world map, to every player in your region.</p>
    <div class="mlk-r"><span class="hexchip mlk-chip" style="--hx:${col}" aria-hidden="true"></span><span class="mlk-l">Map colour</span><b>${mcN?esc(mcN):'From your flag'}</b><button type="button" class="linkish small" data-act="mlk-mc-set">More in Customise</button></div>
    <div class="mlk-sws" role="group" aria-label="Map colours: choose one to wear it on the map at once">${sws}</div>
    ${locks.length?`<ul class="mlk-locks">${locks.join('')}</ul>`:''}
    <div class="mlk-r nc"><span class="mlk-l">Hex background</span><b>${esc(teN)}</b><button type="button" class="linkish small" data-act="mlk-cz">Change in Customise</button></div>
    ${tiles}
    ${anyLock?'<p class="hint mlk-foot">Choose a locked one to see it on your own land, in the Shop.</p>':''}
  </div></section>`;
}
/* the Shop's drawer over the map page: the same drawer as on the Shop page, a step above the map (full screen too) */
function mlkDrawer(n){
  if(S.view!=='map'||!SHOP.dr||!n)return '';
  if(!SHOP.cfg)shopStatus();else shopLocalPrices();
  const t=shopNow();try{return shopDrawer(n,t,shopCards(n,t));}catch(e){SHOP.dr='';return '';}
}
/* "How it looks on <nation>": the player's land now, then in each hex background of the pack, the one chosen first */
function mlkGallery(n,p){
  if(S.view!=='map'||!n||cellOf(n.loc)<0)return '';
  let ids=MLK_TE.filter(id=>UNLOCKS[id]&&UNLOCKS[id].src===p);if(!ids.length)return '';
  if(ids.includes(MLK.id))ids=[MLK.id,...ids.filter(id=>id!==MLK.id)];
  let c={};try{c=cz(n)||{};}catch(e){}
  const cur=MLK_TE.includes(c.te)?c.te:'',tb=CTG_TB.includes(c.tb)?c.tb:'';
  const fig=(cls,svg,cap)=>`<figure class="ctg-fig mlk-fig${cls}">${svg}<figcaption>${cap}</figcaption></figure>`;
  let h=fig(' now',ctgLandSVG(n,{te:cur,tb}),`<b>Your land now</b><span class="hint">${cur&&UNLOCKS[cur]?esc(UNLOCKS[cur].n):'Plain'}</span>`);
  for(const id of ids){const own=czHolds(n,id,n.cz),nm=UNLOCKS[id].n;
    const act=cur===id?'<span class="hint">You wear it</span>':own?'<button type="button" class="linkish small" data-act="mlk-cz" data-id="'+id+'">Yours: wear it in Customise</button>':`<button type="button" class="linkish small" data-act="ctg-try" data-id="${id}">Try it on your map</button>`;
    h+=fig(id===MLK.id?' on':'',ctgLandSVG(n,{te:id,tb}),`<b>${esc(nm)}</b>${act}`);}
  return `<section class="mlk-gal" aria-labelledby="mlk-gal-h"><h3 class="mlk-gal-h" id="mlk-gal-h">How it looks on ${esc(n.name)}</h3>
    <p class="hint">Your own land round ${esc(n.capital)}${ids.length>1?', in each hex background of this pack':''}, as every player in your region would see it.</p>
    <div class="ctg-figs mlk-figs">${h}</div></section>`;
}
function mlkShop(p,id){
  if(!SHOP_IDS[p]||S.view!=='map')return;
  MLK.id=id&&UNLOCKS[id]&&UNLOCKS[id].src===p?id:'';SHOP.drNew=!SHOP.dr;SHOP.dr=p;SHOP.gift=null;
  SHOP.rv=[p,...SHOP.rv.filter(x=>x!==p)].slice(0,6);shopLsSet('rv',SHOP.rv);
  render();requestAnimationFrame(()=>{const d=document.querySelector('.shop-dr');if(d){d.scrollTop=0;d.focus({preventScroll:true});}});
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="mlk-"]');if(!el)return;const a=el.dataset.act,n=S.nation;if(!n)return;
  if(a==='mlk-tg')mlkToggle();
  else if(a==='mlk-mc'){const v=el.dataset.val||'',c=v?safeColor(v,''):'';if(v&&!c)return;mlkMcSet(c);}
  else if(a==='mlk-mc-set'){czTabFor('cz-sec-g');uxOpen('customise',null,'#cz-sec-g');}
  else if(a==='mlk-mc-lock'){const s=TUT_BY[el.dataset.k];if(s)toast(`${s.mapcN} is not yours yet. ${mapcHow(n,s)}`);}
  else if(a==='mlk-cz'){czTabFor('cz-sec-g');uxOpen('customise',null,'.cz-g-te');}/* only the open section of Customise is drawn in full */
  else if(a==='mlk-shop')mlkShop(el.dataset.p,el.dataset.id||'');
});
/* closed over the map, the focus goes back to the piece the drawer was opened from */
shopDrClose=(f=>function(){
  const map=S.view==='map'&&!!SHOP.dr,id=MLK.id,p=SHOP.dr,r=f.apply(this,arguments);MLK.id='';
  if(map)requestAnimationFrame(()=>{const b=(id&&document.querySelector(`.mlk [data-act="mlk-shop"][data-id="${id}"]`))||document.querySelector(`.mlk [data-act="mlk-shop"][data-p="${p}"]`)||document.querySelector('.mlk-tg');
    if(b)b.focus({preventScroll:true});});
  return r;})(shopDrClose);
/* the pack's map colours in Settings, after the tutorial's: chosen like the others once held, locked (a way to the
   Shop) while the pack is on sale, left out otherwise */
function ctgMcSw(n,st){
  return Object.keys(CTG_MC).map(c=>{const nm=CTG_MC[c][1],mp=mcPackOf(c),pk=mlkPack(mp);
    if(ctgMcOk(n,c))return `<button type="button" class="sw${st.mapc===c?' on':''}" style="--sw:${c}" data-act="mapc" data-val="${c}" aria-pressed="${st.mapc===c}" aria-label="Map colour: ${nm}, from the ${esc(pk)}" title="${nm}, from the ${esc(pk)}"></button>`;
    return shopSells(mp)||shopOwns(mp)?`<button type="button" class="sw sw-lock" style="--sw:${c}" data-act="ctg-shop" data-p="${esc(mp)}" aria-label="Map colour: ${nm}, locked. Part of the ${esc(pk)} in the Shop." title="${nm}: part of the ${esc(pk)} in the Shop">${CZ_LOCK}</button>`:'';}).join('');
}
/* the New Year gift's map colour in Settings, after the pack's: only once its box is open */
function ny27McSw(n,st){
  if(!ctgMcOk(n,NY27_MC))return '';
  return `<button type="button" class="sw${st.mapc===NY27_MC?' on':''}" style="--sw:${NY27_MC}" data-act="mapc" data-val="${NY27_MC}" aria-pressed="${st.mapc===NY27_MC}" aria-label="Map colour: ${NY27_MCN}, a New Year gift" title="${NY27_MCN}, a New Year gift"></button>`;
}
/* the 100-nation gift's map colour in Settings, after the pack's: only once its box is open */
function m100McSw(n,st){
  if(!ctgMcOk(n,M100_MC))return '';
  return `<button type="button" class="sw${st.mapc===M100_MC?' on':''}" style="--sw:${M100_MC}" data-act="mapc" data-val="${M100_MC}" aria-pressed="${st.mapc===M100_MC}" aria-label="Map colour: ${M100_MCN}, a gift for 100 nations" title="${M100_MCN}, a gift for 100 nations"></button>`;
}
/* and the 200-nation gift's, after it */
function m200McSw(n,st){
  if(!ctgMcOk(n,M200_MC))return '';
  return `<button type="button" class="sw${st.mapc===M200_MC?' on':''}" style="--sw:${M200_MC}" data-act="mapc" data-val="${M200_MC}" aria-pressed="${st.mapc===M200_MC}" aria-label="Map colour: ${M200_MCN}, a gift for 200 nations" title="${M200_MCN}, a gift for 200 nations"></button>`;
}
/* and the 300-nation gift's, last */
function m300McSw(n,st){
  if(!ctgMcOk(n,M300_MC))return '';
  return `<button type="button" class="sw${st.mapc===M300_MC?' on':''}" style="--sw:${M300_MC}" data-act="mapc" data-val="${M300_MC}" aria-pressed="${st.mapc===M300_MC}" aria-label="Map colour: ${M300_MCN}, a gift for 300 nations" title="${M300_MCN}, a gift for 300 nations"></button>`;
}
/* and the 750-nation gift's two, after it */
function m750McSw(n,st){
  return [[M750_MC,M750_MCN],[M750_MC2,M750_MC2N]].filter(([c])=>ctgMcOk(n,c)).map(([c,nm])=>`<button type="button" class="sw${st.mapc===c?' on':''}" style="--sw:${c}" data-act="mapc" data-val="${c}" aria-pressed="${st.mapc===c}" aria-label="Map colour: ${nm}, a gift for 750 nations" title="${nm}, a gift for 750 nations"></button>`).join('');
}
/* land in a picture, for the Shop and Customise: the player's own hexes round their capital when the nation is on
   the map (opts.big: a wider ring), otherwise a small made-up patch (always for opts.mini); in a finish (te), with a
   border line (tb), in a colour (col, else the nation's). Stroke widths are given in pixels at the picture's width (px). */
const CTG_PATCH=[[0,0],[1,0],[2,0],[-1,1],[0,1],[1,1],[2,1],[0,2],[1,2]];
function ctgCells(n,r){
  try{if(!n||n!==S.nation||cellOf(n.loc)<0)return null;const T=territory(),mi=T.list.findIndex(x=>x.me);if(mi<0)return null;
    const cap=T.list[mi].cap,X=MAP.cx[cap],Y=MAP.cy[cap],out=[];let own=0;
    for(const [c] of ringCells(cap,r)){const o=T.owner[c];if(o===mi)own++;out.push({x:wrapNear(MAP.cx[c],X)-X,y:MAP.cy[c]-Y,own:o===mi,col:o>=0&&o!==mi?T.list[o].col:'',sea:MAP.T[c]<2});}
    return own>=4?out:null;}catch(e){return null;}
}
function ctgLandSVG(n,o){
  o=o||{};const mini=!!o.mini,col=safeColor(o.col,'')||nationColor(n),te=o.te||'',tb=o.tb||'',id='ctg'+(++czSeq),q=v=>(+v).toFixed(2),R=HEX_R;
  let cells=mini?null:ctgCells(n,o.big?4:3);const real=!!cells;
  if(!cells)cells=CTG_PATCH.map(([c,r])=>({x:(c+(r%2?.5:0))*HEX_W,y:r*R*1.5,own:true,col:'',sea:false}));
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const c of cells){x0=Math.min(x0,c.x);x1=Math.max(x1,c.x);y0=Math.min(y0,c.y);y1=Math.max(y1,c.y);}
  x0-=HEX_W*0.75;x1+=HEX_W*0.75;y0-=R*1.25;y1+=R*1.25;const W=x1-x0,H=y1-y0,px=mini?88:o.big?480:240,u=W/px;
  const hx=c=>'M'+[0,1,2,3,4,5].map(k=>q(c.x+HCX[k]*R)+','+q(c.y+HCY[k]*R)).join('L')+'Z',own=cells.filter(c=>c.own),ownD=own.map(hx).join('');
  /* the border: every side of an own hex that no other own hex shares */
  const sides=new Map(),pt=(c,k)=>[c.x+HCX[k]*R,c.y+HCY[k]*R],kk=p=>Math.round(p[0]*4)+','+Math.round(p[1]*4);
  for(const c of own)for(let k=0;k<6;k++){const a=pt(c,k),b=pt(c,(k+1)%6),ka=kk(a),kb=kk(b),key=ka<kb?ka+'|'+kb:kb+'|'+ka;sides.set(key,sides.has(key)?null:[a,b]);}
  const edge=[...sides.values()].filter(Boolean).map(([a,b])=>`M${q(a[0])},${q(a[1])}L${q(b[0])},${q(b[1])}`).join('');
  const ink=ctgMix(col,-0.5),line=ctgMix(col,-0.58),S2=(d,stroke,w,x)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${q(w)}"${x||''}/>`;
  let b=`<rect x="${q(x0)}" y="${q(y0)}" width="${q(W)}" height="${q(H)}" fill="var(--${real?'sea':'land'})"/>`;
  if(real){const land=cells.filter(c=>!c.own&&!c.sea).map(hx).join('');if(land)b+=`<path d="${land}" fill="var(--land)"/>`;
    const by=new Map();for(const c of cells)if(!c.own&&c.col){if(!by.has(c.col))by.set(c.col,[]);by.get(c.col).push(hx(c));}
    for(const [c,ds] of by)b+=`<path d="${ds.join('')}" fill="${c}" fill-opacity=".45"/>`+S2(ds.join(''),c,0.9*u,' stroke-opacity=".5"');}
  b+=`<path d="${ownD}" fill="var(--land)"/><path d="${ownD}" fill="${col}" fill-opacity=".55"/>`;
  /* the finish, clipped to the land */
  let f='';
  if(te==='te-hatch'){const sp=R*0.5;let d1='',d2='';for(let x=Math.floor((x0-H)/sp)*sp;x<x1;x+=sp)d1+=`M${q(x)},${q(y1)}L${q(x+H)},${q(y0)}`;for(let x=Math.floor((x0-H)/(2*sp))*2*sp;x<x1;x+=2*sp)d2+=`M${q(x)},${q(y0)}L${q(x+H)},${q(y1)}`;
    f=S2(d1,ink,0.7*u,' stroke-opacity=".45"')+S2(d2,ink,0.7*u,' stroke-opacity=".3"');}
  else if(te==='te-stipple'){let d='';const r=Math.max(0.5,0.7*u);own.forEach((c,i)=>{const D=CTG_DOTS[i%3];for(let k=0;k<D.length;k+=2){const x=c.x+D[k]*R,y=c.y+D[k+1]*R;d+=`M${q(x-r)},${q(y)}a${q(r)},${q(r)} 0 1 0 ${q(2*r)},0a${q(r)},${q(r)} 0 1 0 ${q(-2*r)},0`;}});f=`<path d="${d}" fill="${ink}" fill-opacity=".55"/>`;}
  else if(te==='te-wash')f=S2(edge,col,R*1.6,' stroke-opacity=".3" stroke-linecap="round" stroke-linejoin="round"')+S2(edge,col,R*0.75,' stroke-opacity=".5" stroke-linecap="round" stroke-linejoin="round"');
  else if(te==='te-grid'){const sp=HEX_W;let d='';for(let x=Math.floor(x0/sp)*sp;x<=x1;x+=sp)d+=`M${q(x)},${q(y0)}V${q(y1)}`;for(let y=Math.floor(y0/sp)*sp;y<=y1;y+=sp)d+=`M${q(x0)},${q(y)}H${q(x1)}`;f=S2(d,ink,0.6*u,' stroke-opacity=".4"');}
  else if(te==='te-fret'){let d='';own.forEach((c,i)=>{const m=i%2?-1:1;d+='M'+CTG_FRET.map(([a,v])=>q(c.x+a*m*R)+','+q(c.y+v*R)).join('L');});f=S2(d,ink,Math.max(0.8*u,R*0.1),' stroke-opacity=".55" stroke-linejoin="miter"');}
  else if(te==='te-scales'){let d='';const r=R*.36;own.forEach(c=>{for(const [a,v] of BST_SCALE){const cx=c.x+a*R,cy=c.y+v*R;d+=`M${q(cx-r)},${q(cy)}a${q(r)},${q(r)} 0 0 0 ${q(2*r)},0`;}});f=S2(d,ink,Math.max(0.7*u,R*0.08),' stroke-opacity=".5"');}
  else if(te==='te-gilt'){let d='';for(let x=x0-H;x<x1;x+=R*.42)d+=`M${q(x)},${q(y1)}L${q(x+H)},${q(y0)}`;f=S2(d,'rgba(150,112,36,.5)',0.7*u);}
  else if(te==='te-lights'){let w='',gl='',sn='';own.forEach((c,i)=>{const wx=c.x+(i%2?.16:-.16)*R,wy=c.y+((i%3)-1)*.12*R;gl+=`M${q(wx-R*.66)},${q(wy)}a${q(R*.66)},${q(R*.66)} 0 1 0 ${q(R*1.32)},0a${q(R*.66)},${q(R*.66)} 0 1 0 ${q(-R*1.32)},0`;w+=`M${q(wx-R*.19)},${q(wy-R*.24)}h${q(R*.38)}v${q(R*.48)}h${q(-R*.38)}Z`;for(const [a,b,r] of [[-.5,.42,.08],[.46,-.5,.07],[.52,.46,.06]])sn+=`M${q(c.x+a*R-r*R)},${q(c.y+b*R)}a${q(r*R)},${q(r*R)} 0 1 0 ${q(2*r*R)},0a${q(r*R)},${q(r*R)} 0 1 0 ${q(-2*r*R)},0`;});f=`<path d="${ownD}" fill="#0b1629" fill-opacity=".26"/><path d="${gl}" fill="#f6c945" fill-opacity=".24"/><path d="${w}" fill="#f6c945" stroke="#7a5200" stroke-width="${q(Math.max(.3*u,R*.05))}"/><path d="${sn}" fill="#fff" fill-opacity=".9"/>`;}
  else if(te==='te-snow'){/* the Winter Pack's Fresh Snowfall: two drifts in every hex, a shadow under each, and flakes */
    let sn='',sh='',fl='';const E=(x,y,rx,ry)=>`M${q(x-rx)},${q(y)}a${q(rx)},${q(ry)} 0 1 0 ${q(2*rx)},0a${q(rx)},${q(ry)} 0 1 0 ${q(-2*rx)},0`;
    own.forEach((c,i)=>{for(const [a,v,rx,ry] of WP_SNOW[i%3]){sn+=E(c.x+a*R,c.y+v*R,rx*R,ry*R);sh+=E(c.x+a*R,c.y+v*R+R*.07,rx*R,ry*R);}for(const [a,v] of WP_FLAKE)fl+=E(c.x+a*R,c.y+v*R,R*.05,R*.05);});
    f=`<path d="${ownD}" fill="#fff" fill-opacity=".2"/><path d="${sh}" fill="${ctgMix(col,-0.55)}" fill-opacity=".3"/><path d="${sn}" fill="#f6fafd" fill-opacity=".92"/><path d="${fl}" fill="#fff"/>`;}
  else if(te==='te-olive'){/* the Spartan Pack's Olive Terraces: two terrace walls across every hex, an olive on each step */
    let tr='',ol='';own.forEach(c=>{for(const [ax,ay,bx,by] of SP_TER)tr+=`M${q(c.x+ax*R)},${q(c.y+ay*R)}L${q(c.x+bx*R)},${q(c.y+by*R)}`;
      for(const [a,v] of SP_OLIVE)ol+=`M${q(c.x+a*R-R*.07)},${q(c.y+v*R)}a${q(R*.07)},${q(R*.07)} 0 1 0 ${q(R*.14)},0a${q(R*.07)},${q(R*.07)} 0 1 0 ${q(-R*.14)},0`;});
    f=`<path d="${ownD}" fill="#d9d08a" fill-opacity=".16"/>`+S2(tr,ctgMix(col,-0.5),Math.max(0.8*u,R*.09),' stroke-opacity=".3" stroke-linecap="round"')+S2(tr,'#8d7a46',Math.max(0.8*u,R*.09),' stroke-opacity=".75" stroke-linecap="round"')+`<path d="${ol}" fill="#5f7544" fill-opacity=".8"/>`;}
  else if(te==='te-sand'){/* Par Pari's Raked Sand (2026-12-21-colosseum.js, which draws it on the map): the arena's sand, raked in three
       arcs a hex, a trapdoor of the hypogeum in one hex of seven */
    let rk='',td='';own.forEach((c,i)=>{for(const k of [-.4,0,.4])rk+=`M${q(c.x-.62*R)},${q(c.y+k*R)}Q${q(c.x)},${q(c.y+k*R-.2*R)} ${q(c.x+.62*R)},${q(c.y+k*R)}`;
      if(i%7===3){const z=R*.26,x=c.x+R*.18,y=c.y-R*.18;td+=`M${q(x-z/2)},${q(y-z/2)}h${q(z)}v${q(z)}h${q(-z)}ZM${q(x-z/2)},${q(y)}h${q(z)}`;}});
    f=`<path d="${ownD}" fill="#e3c27e" fill-opacity=".5"/>`+S2(rk,'#a8834a',Math.max(0.8*u,R*.05),' stroke-opacity=".55" stroke-linecap="round"')+(td?S2(td,'#5b4630',Math.max(0.7*u,R*.04),' stroke-opacity=".7"'):'');}
  if(f)b+=`<defs><clipPath id="${id}"><path d="${ownD}"/></clipPath></defs><g clip-path="url(#${id})">${f}</g>`;
  /* the line round it */
  const rnd=' stroke-linecap="round" stroke-linejoin="round"';
  if(te==='te-gilt'&&!tb)b+=S2(edge,'#6b4e12',3.6*u,rnd)+S2(edge,'#d6b25c',1.7*u,rnd)+`<defs><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0be" stop-opacity="0"/><stop offset=".5" stop-color="#fff0be" stop-opacity=".9"/><stop offset="1" stop-color="#fff0be" stop-opacity="0"/></linearGradient></defs>`+S2(edge,`url(#${id}s)`,1.7*u,' class="shop-shim"');
  else if(tb==='tb-survey')b+=S2(edge,'var(--sheet)',3.4*u,rnd+' stroke-opacity=".8"')+S2(edge,line,1.9*u,` stroke-linecap="round" stroke-dasharray="${q(R*.68)} ${q(R*.16)} 0.01 ${q(R*.16)}" stroke-dashoffset="${q(R*.34)}"`);
  else if(tb==='tb-pearl')b+=S2(edge,'var(--sheet)',3.4*u,rnd+' stroke-opacity=".8"')+S2(edge,ctgMix(col,-0.4),u,rnd)+S2(edge,ctgMix(col,-0.62),Math.max(R*.32,3.4*u),` stroke-linecap="round" stroke-dasharray="0.01 ${q(R/3)}"`)+S2(edge,ctgMix(col,0.85),Math.max(R*.2,2.1*u),` stroke-linecap="round" stroke-dasharray="0.01 ${q(R/3)}"`);
  else if(tb==='tb-fairy')b+=S2(edge,'var(--sheet)',3.4*u,rnd+' stroke-opacity=".8"')+S2(edge,'#2b2f3a',Math.max(R*.1,1.1*u),rnd)+['#f6c945','#e0564b','#6cc47a'].map((cl,j)=>S2(edge,cl,Math.max(R*.34,3*u),` stroke-linecap="round" stroke-dasharray="0.01 ${q(R)}" stroke-dashoffset="${q(-j*R/3)}"`)).join('');
  else if(tb==='tb-sledge')b+=S2(edge,'var(--sheet)',5.4*u,rnd+' stroke-opacity=".8"')+S2(edge,line,Math.max(R*.4,4.2*u),rnd)+S2(edge,'#f4f8fb',Math.max(R*.26,2.6*u),rnd)+S2(edge,line,Math.max(R*.1,1.4*u),` stroke-linecap="round" stroke-dasharray="0.01 ${q(R*.34)}"`);
  else if(tb==='tb-spears')b+=S2(edge,'var(--sheet)',5.2*u,rnd+' stroke-opacity=".8"')+S2(edge,line,Math.max(R*.34,3.8*u),rnd)+S2(edge,'#b5873f',Math.max(R*.2,2*u),rnd)+S2(edge,'#f0e4c8',Math.max(R*.44,4.8*u),` stroke-linecap="butt" stroke-dasharray="${q(Math.max(R*.05,.8*u))} ${q(Math.max(R*.3,4.4*u))}"`);
  else if(tb==='tb-ribbon')b+=`<defs><clipPath id="${id}r"><path d="${ownD}"/></clipPath></defs><g clip-path="url(#${id}r)">${S2(edge,ctgMix(col,-0.45),R*.8)}${S2(edge,'var(--sheet)',R*.62)}${S2(edge,col,R*.48)}</g>`+S2(edge,line,1.6*u,rnd);
  /* the New Year gift's Sparkler: a gold fuse, beads of light along it, pink and teal sparks between them */
  else if(tb==='tb-sparkler')b+=S2(edge,'var(--sheet)',4.6*u,rnd+' stroke-opacity=".8"')+S2(edge,'#7a5718',Math.max(R*.16,2.2*u),rnd)+S2(edge,'#f3d27a',Math.max(R*.08,1.1*u),rnd)
    +S2(edge,'#ffd45a',Math.max(R*.34,3.6*u),` stroke-linecap="round" stroke-opacity=".55" stroke-dasharray="0.01 ${q(R/3)}"`)+S2(edge,'#fffbe6',Math.max(R*.15,1.6*u),` stroke-linecap="round" stroke-dasharray="0.01 ${q(R/3)}"`)
    +['#ff3fa4','#3cc4c8'].map((cl,j)=>S2(edge,cl,Math.max(R*.1,1.2*u),` stroke-linecap="round" stroke-dasharray="0.01 ${q(R*2/3)}" stroke-dashoffset="${q(-R/6-j*R/3)}"`)).join('');
  /* Par Pari's Podium Wall (2026-12-21-colosseum.js): the arena wall's marble face, its coping in the nation's colour, the net's posts */
  else if(tb==='tb-podium')b+=S2(edge,'var(--sheet)',5.4*u,rnd+' stroke-opacity=".85"')+S2(edge,'#efe6d2',Math.max(R*.36,4*u),' stroke-linejoin="round"')+S2(edge,ctgMix(col,-0.35),Math.max(R*.1,1.1*u),rnd)
    +S2(edge,'#5b4a3a',Math.max(R*.44,4.6*u),` stroke-dasharray="${q(Math.max(R*.05,.8*u))} ${q(Math.max(R*.26,3.6*u))}"`);
  else b+=S2(edge,col,1.4*u,rnd);
  /* the capital, at the middle of the player's own land */
  if(real&&o.cap!==0)b+=`<circle r="${q(2.6*u+1.2)}" fill="var(--ink)" stroke="var(--sheet)" stroke-width="${q(1.4*u)}"/>`;
  return `<svg class="ctg-land${mini?' mini':o.big?' big':''}" viewBox="${q(x0)} ${q(y0)} ${q(W)} ${q(H)}" aria-hidden="true">${b}</svg>`;
}
/* the Blueprint poster, small: the sheet, its grid, a patch of land and the name */
function ctgPosterMini(n){
  const L=PST_LOOKS.blueprint,q=v=>(+v).toFixed(2),k=0.62,ox=12,oy=27;let grid='',land='';
  for(let x=7;x<54;x+=4)grid+=`M${x},19V59`;for(let y=19;y<60;y+=4)grid+=`M6,${y}H54`;
  for(const [c,r] of CTG_PATCH){const cx=ox+(c+(r%2?.5:0))*HEX_W*k,cy=oy+r*HEX_R*1.5*k;land+='M'+[0,1,2,3,4,5].map(j=>q(cx+HCX[j]*HEX_R*k)+','+q(cy+HCY[j]*HEX_R*k)).join('L')+'Z';}
  return `<svg class="ctg-pst" viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" fill="${L.paper}"/><rect x="2.5" y="2.5" width="55" height="75" fill="none" stroke="${L.ink}" stroke-width=".6"/>
<text x="30" y="13" text-anchor="middle" font-family="Georgia,serif" font-size="5.6" fill="${L.ink}">${esc(String(n&&n.name||'Your nation').slice(0,18))}</text><path d="${grid}" stroke="${L.ink}" stroke-opacity=".16" stroke-width=".3"/><rect x="6" y="19" width="48" height="40" fill="none" stroke="${L.ink}" stroke-width=".5"/>
<path d="${land}" fill="${nationColor(n)}" fill-opacity=".5" stroke="${L.ink}" stroke-width=".45"/><path d="M8,66H52M8,70.5H38" stroke="${L.ink2}" stroke-width="1.2"/></svg>`;
}
/* the passport's last page carries the inscription in brass, inside an engraved border; the page's text stays as it was */
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-founder')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],br=dark?'#e2c27a':'#7a5a17',lt=dark?'#a8894a':'#b8933f',txt=dark?'#d6dbea':'#4d4a40';
  const box=`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="3" fill="${bg}" fill-opacity=".94" stroke="${br}" stroke-width="1.6"/><rect x="26.5" y="132.5" width="247" height="57" rx="1.5" fill="none" stroke="${lt}" stroke-width=".6" stroke-dasharray="1 1.5"/>
<text x="150" y="153" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="7.6" letter-spacing=".9" fill="${br}">FOUNDING SUPPORTER · FIRST EDITION</text><path d="M96,162H140M160,162H204" stroke="${lt}" stroke-width=".6"/><path d="${czStarPts(150,162,8,3.6,1.5)}" fill="${br}"/>
<text x="150" y="178" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="11" fill="${txt}">${founderNo(n)?'Founder '+founderNoTxt(founderNo(n))+', among the first to write Edictum.':'Among the first to help write the world of Edictum.'}</text></g>`;
  return h.replace(/(<svg x="168" y="300")/,()=>box+'<svg x="168" y="300"');
})(ppObsSVG);

/* ── the certificate: in the player's museum, to print or to download ── */
function shopCertSVG(n,at,uid){
  const fno=+(SHOP.doc&&SHOP.doc.fno)||0,id='crt'+(++czSeq),q=v=>(+v).toFixed(1),no='FE-'+(hash(String(uid||'')+':'+at)%9000000+1000000);
  let rim='';for(const [x,y,a] of czPerim(34,34,1032,712,96))rim+=`<ellipse cx="${q(x)}" cy="${q(y)}" rx="9" ry="3.4" transform="rotate(${q(a+45)} ${q(x)} ${q(y)})"/>`;
  const ros=(cx,cy)=>{let s='';for(let i=0;i<24;i++)s+=`<ellipse cx="${cx}" cy="${cy}" rx="22" ry="7" transform="rotate(${i*7.5} ${cx} ${cy})"/>`;return s;};
  const nm=fullName(n),fs=Math.max(30,Math.min(54,1500/Math.max(12,nm.length)));
  return `<svg class="shop-cert-svg" viewBox="0 0 1100 780" role="img" aria-label="${esc('Certificate of Founding Support for '+nm+', purchased '+shopDate(at))}" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="${id}" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#fbf6e6"/><stop offset=".8" stop-color="#f1e6c6"/><stop offset="1" stop-color="#e2cf9c"/></radialGradient><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b5714"/><stop offset=".5" stop-color="#c39a3e"/><stop offset="1" stop-color="#8c6519"/></linearGradient></defs>
<rect width="1100" height="780" fill="url(#${id})"/><g fill="none" stroke="#3b3326" stroke-width=".7" opacity=".75">${rim}</g>
<rect x="18" y="18" width="1064" height="744" fill="none" stroke="#2b2418" stroke-width="3"/><rect x="52" y="52" width="996" height="676" fill="none" stroke="#2b2418" stroke-width="1.4"/><rect x="58" y="58" width="984" height="664" fill="none" stroke="url(#${id}b)" stroke-width="1.2"/>
<g fill="none" stroke="#8e6a22" stroke-width=".8">${ros(90,90)+ros(1010,90)+ros(90,690)+ros(1010,690)}</g>
<text x="550" y="150" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="40" letter-spacing="6" fill="#2b2418">CERTIFICATE</text>
<text x="550" y="190" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="19" letter-spacing="7" fill="#7a5a17">OF FOUNDING SUPPORT</text>
<text x="550" y="262" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="24" fill="#3b3326">The Bureau of National Finery certifies that</text>
<text x="550" y="${q(330+fs*.3)}" text-anchor="middle" font-family="'Bodoni Moda',Georgia,serif" font-weight="600" font-size="${q(fs)}" fill="#1f1a12">${esc(nm)}</text>
<text x="550" y="420" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-size="24" fill="#3b3326">was among the first to help write the world of Edictum,</text>
<text x="550" y="452" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-size="24" fill="#3b3326">a Founding Supporter of the First Edition.</text>
<text x="550" y="512" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="15" letter-spacing="2" fill="#5c4a2a">${fno?'FOUNDER '+esc(founderNoTxt(fno).toUpperCase())+' · ':''}PURCHASED ${esc(shopDate(at).toUpperCase())}</text>
<g transform="translate(470,548)">${czStampArt('s-firsted',n).replace(/^<svg viewBox="0 0 168 96"/,'<svg width="168" height="96" viewBox="0 0 168 96"')}</g>
<path d="M150,676H420M680,676H950" stroke="#3b3326" stroke-width="1"/><text x="285" y="700" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="12" letter-spacing="1.5" fill="#5c4a2a">KEEPER OF THE BUREAU</text>
<text x="285" y="664" text-anchor="middle" font-family="'Great Vibes',cursive" font-size="34" fill="#23305e">The Keeper</text><text x="815" y="700" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-size="12" letter-spacing="1.5" fill="#5c4a2a">CERTIFICATE Nº ${no}</text>
<text x="815" y="664" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-style="italic" font-size="20" fill="#3b3326">${esc(annoOf(n,at))}</text></svg>`;
}
function shopCertHTML(n){
  const at=SHOP.doc&&SHOP.doc.owns&&SHOP.doc.owns.founder;if(!at||!n)return '';
  return `<section class="shop-cert" id="shop-cert" aria-labelledby="shop-cert-h"><h2 class="h2" id="shop-cert-h">Certificate of Founding Support</h2><div class="shop-cert-frame">${shopCertSVG(n,at,S.uid)}</div>
    <div class="row"><button type="button" class="btn ghost" data-act="shop-cert-print">Print certificate</button><button type="button" class="btn ghost" data-act="shop-cert-dl">Download (SVG)</button></div></section>`;
}
museumView=(f=>function(now){
  const h=f.apply(this,arguments),vis=!!(S.museumFor&&S.museumFor!==myId()),hall=S.muHall||'entrance';
  if(hall!=='entrance'||!S.nation)return h;
  const W=(!vis&&shopOwns('founder')?shopCertHTML(S.nation):'')+fwallHTML();
  if(h.includes('<div class="mu-hall" data-hall="entrance">')&&h.includes('<div class="mw-top">'))return h.replace('<div class="mw-top">',()=>W+'<div class="mw-top">');
  return h.replace('<div class="mu-hall" data-hall="entrance">',()=>'<div class="mu-hall" data-hall="entrance">'+W);
})(museumView);
/* founders/<uid> {no, n, reg, at}: every founding nation, by number, written only by the server; read once a while */
const FWALL={list:null,at:0,busy:false,all:false};
function fwallLoad(){
  if(FWALL.busy||!S.db||S.mode!=='world'||Date.now()-FWALL.at<5*60000)return;FWALL.busy=true;FWALL.at=Date.now();
  S.db.collection('founders').orderBy('no').limit(1000).get().then(qs=>{FWALL.list=qs.docs.map(d=>({id:d.id,...d.data()})).filter(x=>Number.isInteger(x.no));},()=>{if(!FWALL.list)FWALL.list=null;})
    .finally(()=>{FWALL.busy=false;if(S.view==='museum'&&!document.hidden)render();});
}
function fwallHTML(){
  fwallLoad();const L=FWALL.list,open=shopNow()<shopUntil(),me=S.uid,show=L?(FWALL.all?L:L.slice(0,120)):[];
  const plaque=x=>`<li class="fwall-p${x.id===me?' me':''}"><span class="fwall-no">${esc(founderNoTxt(x.no))}</span><b>${esc(x.n||'A founding nation')}</b><span class="fwall-r">${esc(regName(x.reg))}</span></li>`;
  const body=L==null?'<p class="hint">The wall is being read…</p>':L.length?`<ol class="fwall-l">${show.map(plaque).join('')}</ol>${L.length>show.length?`<button type="button" class="linkish" data-act="fwall-all">Show all ${L.length} founders</button>`:''}`:'<p class="hint">No names yet. The first to support Edictum will be engraved here as founder No. 0001.</p>';
  return `<section class="fwall" id="fwall" aria-labelledby="fwall-h"><p class="eyebrow">Engraved in brass, in the order they came</p><h2 class="h2" id="fwall-h">The Founders’ Wall</h2>
    <p class="hint">Every nation that backed Edictum with the Founder’s Package, in every region, numbered by when it joined.${open&&!shopOwns('founder')?' <button type="button" class="linkish small" data-act="fdr-shop">Add your nation</button>':''}</p>${body}</section>`;
}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-act="fwall-all"]');if(a){FWALL.all=true;render();}});
function shopCertPrint(){
  const n=S.nation,at=SHOP.doc&&SHOP.doc.owns&&SHOP.doc.owns.founder;if(!n||!at)return;
  const w=window.open('','_blank');if(!w){toast('Allow pop-ups for this page to print the certificate.');return;}
  const css=[...document.querySelectorAll('link[rel="stylesheet"]')].map(l=>`<link rel="stylesheet" href="${esc(l.href)}">`).join('');
  w.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc('Certificate of Founding Support · '+n.name)}</title>${css}<style>@page{size:A4 landscape;margin:10mm}html,body{margin:0;background:#fff}svg{display:block;width:100%;height:auto}</style></head><body>${shopCertSVG(n,at,S.uid)}</body></html>`);
  w.document.close();
  const go=()=>{try{w.focus();w.print();}catch(e){}};if(w.document.fonts&&w.document.fonts.ready)w.document.fonts.ready.then(()=>setTimeout(go,150));else setTimeout(go,400);
}
function shopCertDownload(){
  const n=S.nation,at=SHOP.doc&&SHOP.doc.owns&&SHOP.doc.owns.founder;if(!n||!at)return;
  shopSave('<?xml version="1.0" encoding="UTF-8"?>\n'+shopCertSVG(n,at,S.uid),'image/svg+xml','certificate-of-founding-support-'+shopSlug(n.name)+'.svg');
}
function shopSlug(s){return String(s||'nation').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'nation';}
function shopSave(text,type,name){
  try{const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);}
  catch(e){toast('Your browser did not allow the download.');}
}

/* ── previews: the player's own nation, wearing what it would wear ── */
function shopPv(n,over){const m={...n,cz:{...(n.cz&&typeof n.cz==='object'?n.cz:{}),...over}};SHOP.pvSet.add(m);return m;}
function shopLandSVG(n,mini,plain){
  const col=safeColor(n&&n.mapc,'')||mapColor(n&&n.flag),R=mini?11:22,w=Math.sqrt(3)*R,id='shl'+(++czSeq),cells=[[0,0],[1,0],[2,0],[-1,1],[0,1],[1,1],[2,1],[0,2],[1,2]],q=v=>(+v).toFixed(1);
  const pts=([c,r])=>{const cx=(c+(r%2?.5:0))*w+w*1.5,cy=r*R*1.5+R*1.4;return Array.from({length:6},(_,k)=>{const a=Math.PI/180*(60*k-30);return q(cx+R*Math.cos(a))+','+q(cy+R*Math.sin(a));}).join(' ');};
  const W=w*5,H=R*1.5*3+R*1.2,hex=cells.map(c=>`<polygon points="${pts(c)}"/>`).join('');
  let hat='';if(!plain)for(let x=-H;x<W;x+=R*.42)hat+=`<path d="M${q(x)},${q(H)}L${q(x+H)},0"/>`;
  return `<svg class="shop-land${mini?' mini':''}${plain?'':' gilt'}" viewBox="0 0 ${q(W)} ${q(H)}" aria-hidden="true"><defs><clipPath id="${id}">${hex}</clipPath><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0be" stop-opacity="0"/><stop offset=".5" stop-color="#fff0be" stop-opacity=".9"/><stop offset="1" stop-color="#fff0be" stop-opacity="0"/></linearGradient></defs>
<rect width="${q(W)}" height="${q(H)}" fill="var(--land)"/><g fill="${col}" fill-opacity=".55" stroke="${col}" stroke-opacity=".35" stroke-width=".8">${hex}</g>
${plain?`<g fill="none" stroke="${col}" stroke-width="1.4">${hex}</g>`:`<g clip-path="url(#${id})" stroke="rgba(150,112,36,.5)" stroke-width=".7">${hat}</g><g fill="none" stroke="#6b4e12" stroke-width="${mini?2.6:4}" stroke-linejoin="round" clip-path="none">${hex}</g><g fill="none" stroke="#d6b25c" stroke-width="${mini?1.2:1.8}">${hex}</g><g class="shop-shim" fill="none" stroke="url(#${id}s)" stroke-width="${mini?1.2:1.8}">${hex}</g>`}</svg>`;
}
function shopCardMini(n,cd){return `<span class="shop-cm ${cd||'cd-classic'}"><span class="shop-cm-k">The ${esc(n.pretitle)} of</span><b>${esc(n.name)}</b><i></i></span>`;}
/* a cosmetic as a small picture, for the Shop's lists and Customise's new rows */
function shopArt(id,n){
  const u=UNLOCKS[id],seed=hash(n.name||'x')%9973;if(!u)return '';
  switch(u.k){
    case 'title':return `<span class="cz-tt">${esc(n.name)} <i>${esc(u.n)}</i></span>`;
    case 'accent':return `<span class="cz-asw" data-a="${esc(id.slice(2))}"></span>`;
    case 'stamp':return `<span class="cz-stv">${czStampArt(id,n)}</span>`;
    case 'pattern':return `<span class="cz-pt">${czPatSVG(id,seed,1)}</span>`;
    case 'frame':return czFramed(id,flagSVG(n.flag,''));
    case 'pin':return pnSVG(id,n);
    case 'badge':return FOUNDER_PILL;
    case 'card':return shopCardMini(n,id);
    case 'inscription':return '<span class="shop-ins-mini">Founding Supporter<br>· First Edition ·</span>';
    case 'territory':return ctgLandSVG(n,{mini:1,te:id});
    case 'boundary':return ctgLandSVG(n,{mini:1,tb:id});
    case 'mapcol':return ctgLandSVG(n,{mini:1,col:Object.keys(CTG_MC).find(c=>CTG_MC[c][0]===id)});
    case 'poster':return ctgPosterMini(n);
  }
  return '';
}

/* ── the Shop page ── */
function shopNotice(n){
  const out=[],cfg=SHOP.cfg;
  if(S.mode!=='world')out.push('<p class="notice shop-note">You are offline. What you own is shown as this device last saw it, and buying waits until you reconnect.</p>');
  else if(cfg&&!cfg.on)out.push('<p class="notice shop-note">The Bureau of National Finery is not open yet. Nothing can be bought for the moment.</p>');
  if(shopSaleOn()){const sl=shopCat().sale,end=Date.parse(sl.until)-1000;const only=[].concat(sl.products||[]).map(p=>(shopCatP(p)||{}).name||p).filter(Boolean);
    out.push(`<p class="notice shop-note shop-sale" role="note"><b>${esc(sl.name||'A sale')}: ${sl.pct}% off</b> until ${esc(new Date(end).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'}))}, 23:59 UTC. ${only.length?esc(only.length===1?'The '+only[0]+', for you or as a gift; everything else is its usual price.':only.join(', ')+', for you or as a gift; everything else is its usual price.'):'The Founder’s Package and every pack, for you or as a gift; the Chancery Club is its usual price.'} The checkout shows the exact sum.</p>`);}
  /* the basket discount, on the Shop itself (not in a drawer, whose own lines say it) */
  if(!SHOP.dr&&shopDealOn())out.push(`<p class="notice shop-note shop-deal-n" role="note">${SHOP_BAG_SVG}<span><b>Basket discount: ${esc(shopBundleText())}.</b> Choose “Add” on any pack and pay for them together in one checkout, where the discount is taken off. The Founder’s Package and gifts are not counted.${shopSaleOn()?' For a pack on sale, your basket gets the sale price or the basket discount, whichever saves more.':''}</span></p>`);
  if(cfg&&cfg.on&&cfg.env!=='live')out.push(`<p class="notice shop-note shop-test"><b>Test mode.</b> Payments go to Paddle’s sandbox: use Paddle’s test cards, and no real money changes hands.</p>`);
  if(S.mode==='world'&&!shopLinked())out.push(`<div class="notice shop-note shop-link"><p><b>Purchases belong to your account</b>, so they need a linked sign-in: Google, Discord, Microsoft or an email address. Then they follow you to every device, and to any nation you found later.</p><div class="row"><button type="button" class="btn" data-act="acct-open">Link a sign-in</button>${typeof accountCompareButton==='function'?accountCompareButton():''}</div></div>`);
  if(SHOP.err)out.push(`<div class="notice shop-note shop-err" role="alert"><p>${SHOP.err==='link'?'Purchases belong to your account, so link a sign-in first (Google, Discord, Microsoft or email). Nothing was charged.'+(SHOP.after?' Your checkout opens by itself as soon as it is linked.':''):esc(SHOP.err)}</p><div class="row">${SHOP.err==='link'?'<button type="button" class="btn" data-act="acct-open">Link a sign-in</button>':''}<button type="button" class="linkish small" data-act="shop-dismiss">Dismiss</button></div></div>`);
  if(SHOP.sent)out.push(`<div class="notice shop-note shop-sent" role="status"><p><b>Gift paid.</b> ${esc(cap1(SHOP_WHAT[SHOP.sent.p]||'your gift'))} goes to ${esc(SHOP.sent.name)} once Paddle confirms the payment, usually within seconds. They see your nation’s name with it.</p><div class="row"><button type="button" class="linkish small" data-act="shop-sent-ok">Done</button></div></div>`);
  if(SHOP.wait){const p=SHOP.wait.p,nm=p==='bag'?'your basket: '+shopAnd((SHOP.wait.ps||[]).map(shopThe)):shopClub(p)?'your Chancery Club membership':shopThe(p);
    out.push(`<div class="notice shop-note shop-wait" role="status"><p><b>Payment received by Paddle.</b> Waiting for confirmation of ${nm}; it usually takes a few seconds. You can leave this page: it arrives on every device once confirmed.</p><div class="row"><button type="button" class="btn ghost" data-act="shop-check"${SHOP.checking?' disabled':''}>${SHOP.checking?'Checking…':'Check again'}</button></div></div>`);}
  else{const pend=SHOP.doc&&SHOP.doc.pend||{},open=Object.keys(pend).filter(p=>!shopSettled(p)&&!(SHOP.open&&(SHOP.open.ps||[SHOP.open.p]).includes(p))&&!(SHOP.shut[p]>=pend[p]));
    if(open.length&&S.mode==='world')out.push(`<div class="notice shop-note" role="status"><p>A checkout was opened in the last two hours. If you paid, it appears here once Paddle confirms it.</p><div class="row"><button type="button" class="btn ghost" data-act="shop-check"${SHOP.checking?' disabled':''}>${SHOP.checking?'Checking…':'Check for a payment'}</button></div></div>`);}
  const notes=(SHOP.doc&&Array.isArray(SHOP.doc.notes)?SHOP.doc.notes:[]).filter(x=>x&&x.k==='late');
  if(notes.length)out.push('<p class="notice shop-note">A Founder’s Package payment completed after the sale had ended, so it is being refunded in full. If the refund cannot be made, the package is delivered instead.</p>');
  return out.join('');
}
function shopCta(p,label,card){
  const cfg=SHOP.cfg,on=!!(cfg&&cfg.on),busy=SHOP.busy===p,wait=SHOP.wait&&(SHOP.wait.ps||[SHOP.wait.p]).includes(p),opened=SHOP.open&&SHOP.open.p===p&&!SHOP.open.to;
  if(wait)return `<span class="shop-state">Awaiting confirmation…</span>`;
  if(!on||S.mode!=='world')return `<button type="button" class="btn" disabled>${esc(label)}</button>${cfg&&!cfg.on?'<span class="hint">Not on sale yet.</span>':''}`;
  const deal=card?'':shopDeal(p);
  return `<button type="button" class="btn shop-buy" data-act="shop-buy" data-p="${p}"${busy||SHOP.busy?' disabled':''} aria-describedby="shop-${p}-price">${busy?'Opening the checkout…':opened?'Checkout open: reopen it':esc(label)}</button>${shopBagBtn(p,card)}${deal?`<span class="shop-deal">${SHOP_BAG_SVG}${esc(deal)}</span>`:''}`;
}
/* ── the basket: one-off purchases for the player's own nation, paid together in one checkout (functions/shop.js,
   basket). It is kept on this device (edictum.shop.bag); what is owned since, included in something owned or no longer
   on sale leaves it by itself. Gifts and the Chancery Club are bought on their own. ── */
const SHOP_BAG_MAX=10;
const SHOP_BAG_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5h18l-1.7 8.8a2 2 0 0 1-2 1.7H6.7a2 2 0 0 1-2-1.7Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.5 9.5 10.5 4M16.5 9.5 13.5 4M9 13v3.5M12 13v3.5M15 13v3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
const shopCatP=p=>{const c=shopCat();return c&&c.products&&c.products[p]||null;};
function shopThe(p){const P=shopCatP(p);return SHOP_WHAT[p]||(P?'the '+P.name:p);}
function shopAnd(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];}
/* included in something this account owns (the card pack in the Founder's Package) */
function shopIncl(p){const c=shopCat();return !!c&&Object.entries(c.products).some(([k,P])=>k!==p&&shopOwns(k)&&Array.isArray(P.includes)&&P.includes.includes(p));}
function shopBagOk(p){
  const P=shopCatP(p),t=shopNow();if(!P||P.kind!=='once'||P.giftOnly||!shopSells(p)||shopOwns(p)||shopIncl(p))return false;
  const u=Date.parse(P.until);return p==='founder'?t<shopUntil():!(isFinite(u)&&t>=u);
}
/* what the basket holds that can be paid for now, in the Shop's order */
function shopBag(){return SHOP_PRODUCTS.filter(p=>SHOP.bag.includes(p)&&shopBagOk(p));}
/* something in the basket that already includes p */
function shopBagVia(p){return shopBag().find(q=>q!==p&&((shopCatP(q)||{}).includes||[]).includes(p))||'';}
function shopBagSave(){shopLsSet('bag',SHOP.bag);}
function shopBagDrop(ps){SHOP.bag=SHOP.bag.filter(q=>!ps.includes(q));shopBagSave();}
function shopBagAdd(p){
  if(!shopBagOk(p)||shopBag().includes(p))return;
  const via=shopBagVia(p);if(via){toast(`${cap1(shopThe(via))} in your basket already includes ${shopThe(p)}.`);return;}
  /* the Founder's Package brings the card pack with it: in one basket the card pack would be paid for twice */
  const inc=(shopCatP(p).includes||[]).filter(q=>SHOP.bag.includes(q)),was=shopBag();
  SHOP.bag=[...SHOP.bag.filter(q=>!inc.includes(q)&&q!==p),p].slice(-SHOP_BAG_MAX);shopBagSave();
  if(inc.length)toast(`${cap1(shopThe(p))} includes ${shopAnd(inc.map(shopThe))}, so ${inc.length===1?'it':'they'} left your basket.`);
  else shopDealToast(was);
  render();
}
/* what the basket discount is now, said once it changes: after an add or a removal (was: the basket before) */
function shopDealToast(was){
  if(!shopBundle())return;
  const ps=shopBag(),b0=shopBagDisc(was).b,d=shopBagDisc(ps),k=shopBundleLines(ps).length,nudge=shopBundleNudge(ps);
  if(d.b>b0)toast(`Basket discount: ${d.b}% off ${shopPacksW(d.lines.length)}.${nudge?' '+nudge:''}`);
  else if(d.b&&d.b<b0)toast(`Basket discount now ${d.b}% off.${nudge?' '+nudge:''}`);
  else if(b0&&!d.b)toast(k>=2?'The sale now takes more off this basket than the basket discount.':`No basket discount with ${k?'one pack':'no packs'}.${nudge?' '+nudge:''}`);
  else if(!d.b&&k===1&&nudge&&shopDealOn()&&ps.length>was.length)toast(`In your basket. ${nudge.replace(/^One more pack and both/,'Add a second pack and both')}`);
}
function shopBagDel(p){
  const was=shopBag();SHOP.bag=SHOP.bag.filter(q=>q!==p);shopBagSave();shopDealToast(was);render();
  /* the row (or button) is gone: keep the reader where they were */
  requestAnimationFrame(()=>{const b=document.querySelector(`[data-act="shop-bag"][data-p="${p}"]`)||document.querySelector('.shop-dr');if(b)b.focus({preventScroll:true});});
}
/* an amount in a currency's smallest unit; a whole amount of ten or more without its cents, as the rounded local prices are
   (MX$39, not MX$39.00) */
function shopMoney(cur,minor){try{const f=new Intl.NumberFormat('en-IE',{style:'currency',currency:cur}),d=Math.pow(10,f.resolvedOptions().maximumFractionDigits);return minor%d===0&&minor>=10*d?new Intl.NumberFormat('en-IE',{style:'currency',currency:cur,minimumFractionDigits:0,maximumFractionDigits:0}).format(minor/d):f.format(minor/d);}catch(e){return '';}}
/* ── the basket discount (the catalogue's bundle; functions/shop-core.js, checkoutDiscount): two packs in one basket 15%
   off, three or more 25%, the Founder's Package neither counted nor discounted. One discount per checkout: with a pack on
   sale the basket gets whichever of the two takes more off at list prices, as the server does. ── */
function shopBundle(){const c=shopCat(),b=c&&c.bundle;return b&&Array.isArray(b.tiers)?{tiers:b.tiers.filter(t=>Array.isArray(t)&&t[0]>=2&&t[1]>0&&t[1]<100).sort((x,y)=>x[0]-y[0]),except:[].concat(b.except||[])}:null;}
function shopBundleLines(ps){const c=shopCat(),b=shopBundle();if(!b)return [];return ps.filter(p=>{const P=c.products[p];return P&&P.kind==='once'&&!P.giftOnly&&!b.except.includes(p);});}
function shopBundleOff(ps){const b=shopBundle();if(!b)return 0;const n=shopBundleLines(ps).length;let pct=0;for(const [m,v] of b.tiers)if(n>=m)pct=v;return pct;}
/* what the basket's one discount is: {b: pct, lines} for the basket's, {b: 0} for the sale's or none */
function shopBagDisc(ps){const bp=shopBundleOff(ps),lines=shopBundleLines(ps),amt=p=>(shopCatP(p)||{}).amount||0;
  const saleSave=ps.reduce((a,p)=>a+amt(p)*shopSaleOff(p),0),bSave=bp?lines.reduce((a,p)=>a+amt(p)*bp,0):0;
  return bp&&bSave>saleSave?{b:bp,lines}:{b:0,lines:[]};}
/* the next tier, to say what one more pack would bring: {need, pct} or null */
function shopBundleNext(ps){const b=shopBundle();if(!b)return null;const n=shopBundleLines(ps).length,t=b.tiers.find(([m])=>m>n);return t?{need:t[0]-n,pct:t[1],at:t[0]}:null;}
function shopBundleText(){const b=shopBundle();if(!b||!b.tiers.length)return '';const w=['','one','two','three','four','five','six','seven','eight','nine','ten'];
  return b.tiers.map(([m,v],i)=>(i===b.tiers.length-1&&b.tiers.length>1?w[m]+' or more':w[m])+' packs '+v+'% off').join(', ');}
/* ── the basket discount made plain (4 Dec 2026): a line at the top of the Shop, one on each pack saying what adding it
   brings, the saving in the basket's bar and drawer, each line's own price there, and a toast when the discount changes ── */
function shopNumW(k){return ['no','one','two','three','four','five','six','seven','eight','nine','ten'][k]||String(k);}
/* the packs that count for the discount and could go in a basket now (those already in it among them) */
function shopBundleAvail(){return shopBundle()?shopBundleLines(SHOP_PRODUCTS.filter(p=>shopBagOk(p))):[];}
/* worth saying at all: the Shop is open and the player could still put two packs that count in one basket */
function shopDealOn(){return !!(SHOP.cfg&&SHOP.cfg.on&&S.mode==='world'&&shopBundleAvail().length>=2);}
/* "both packs", "all three packs" */
function shopPacksW(k){return k===2?'both packs':'all '+shopNumW(k)+' packs';}
/* one more pack's worth: "One more pack and all three are 25% off.", only where the cheapest pack the player could add
   would bring it (with a pack on sale the basket gets whichever discount saves more, so a tier is not always a promise) */
function shopBundleNudge(ps){const nx=shopBundleNext(ps);if(!nx)return '';
  const amt=p=>(shopCatP(p)||{}).amount||0,can=shopBundleAvail().filter(p=>!ps.includes(p)&&!shopBagVia(p)).sort((x,y)=>amt(x)-amt(y));
  if(can.length<nx.need||shopBagDisc([...ps,...can.slice(0,nx.need)]).b!==nx.pct)return '';
  return `${nx.need===1?'One more pack':cap1(shopNumW(nx.need))+' more packs'} and ${nx.at===2?'both':'all '+shopNumW(nx.at)} are ${nx.pct}% off.`;}
/* what putting pack p in the basket brings, for its card and its drawer: '' where it does not count or would not change */
function shopDeal(p){
  if(!shopDealOn()||!shopBundleLines([p]).length||!shopBagOk(p)||shopBagVia(p))return '';
  const ps=shopBag(),b=shopBundle();
  if(ps.includes(p)){const d=shopBagDisc(ps);return d.b&&d.lines.includes(p)?`${d.b}% off in your basket`:'';}
  const w=[...ps,p],d=shopBagDisc(w),k=shopBundleLines(w).length,now=shopBagDisc(ps).b;
  if(d.b)return k===2?`Add it: ${d.b}% off both packs`:d.b>now?`Add it: ${d.b}% off ${shopPacksW(k)}`:`Add it: ${d.b}% off this one too`;
  /* nothing in the basket counts yet: the tiers, unless the pack is on sale (its sale price may beat a pair's discount) */
  if(k>1||shopSaleOff(p))return '';
  const ord=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'];
  return b.tiers.map(([m,v],i)=>i?`${v}% with a ${ord[m]||m+'th'}`:`${v}% off with a ${ord[m]||m+'th'} pack`).join(', ');}
/* the basket's discount in a sentence, with what it saves: for the bar and the basket's drawer */
function shopBagDealNow(ps,sum){
  const sv=sum.save?` · you save ${esc(sum.save)}`:'',bp=shopBundleOff(ps);
  if(sum.b)return `<b>Basket discount: ${sum.b}% off ${shopPacksW(sum.lines.length)}</b>${sv}`;
  if(bp&&sum.save)return `<b>Sale price</b>: it takes more off than the ${bp}% basket discount, so it is the one you get${sv}`;
  return sum.save?`<b>On sale</b>${sv}`:'';}
/* the basket's sum in euros, and in the player's own currency once Paddle has priced every item in it */
function shopBagSum(ps){
  const c=shopCat(),cur=c&&c.currency||'EUR',L=SHOP.local,d=shopBagDisc(ps);
  /* each line as Paddle will take it: the basket's percentage off its packs, or the sale's off the lines on sale */
  const cut=(p,m)=>d.b?(d.lines.includes(p)?Math.round(m*(100-d.b)/100):m):shopCut(p,m);
  const eur=shopMoney(cur,ps.reduce((a,p)=>a+cut(p,(shopCatP(p)||{}).amount||0),0));
  const loc=L&&L.a&&ps.every(p=>Number.isFinite(L.a[p]))?shopMoney(L.cur,ps.reduce((a,p)=>a+cut(p,L.a[p]),0)):'';
  /* on sale or with the basket discount: the full sum too, struck through beside it */
  const off=d.b||ps.some(p=>shopSaleOff(p));
  const was=off?shopMoney(cur,ps.reduce((a,p)=>a+((shopCatP(p)||{}).amount||0),0)):'';
  const wasLoc=off&&loc?shopMoney(L.cur,ps.reduce((a,p)=>a+L.a[p],0)):'';
  /* what the discount saves, in the currency the sum is shown in */
  const full=(f,a)=>ps.reduce((s,p)=>s+(f?cut(p,a(p)):a(p)),0),eurA=p=>(shopCatP(p)||{}).amount||0,locA=p=>L.a[p];
  const sv=off?(loc?full(0,locA)-full(1,locA):full(0,eurA)-full(1,eurA)):0,save=sv>0?shopMoney(loc?L.cur:cur,sv):'';
  /* each line: its full price and what it costs in this basket, in the player's currency where Paddle has priced it */
  const rows={};for(const p of ps){const lc=L&&L.a&&Number.isFinite(L.a[p]),m=lc?L.a[p]:eurA(p),c2=lc?L.cur:cur,m2=cut(p,m);
    rows[p]={full:shopMoney(c2,m),pay:shopMoney(c2,m2),off:m2<m};}
  return {eur,loc,pay:loc||eur,was,wasLoc,b:d.b,lines:d.lines,save,rows};
}
function shopBagBtn(p,card){
  if(!shopBagOk(p))return '';
  const via=shopBagVia(p),nm=(shopCatP(p)||{}).name||p;
  if(via)return `<span class="shop-bag-via">${SHOP_BAG_SVG}${card?'With '+esc((shopCatP(via)||{}).name||via):'Comes with '+esc(shopThe(via))+' in your basket'}</span>`;
  const on=shopBag().includes(p);
  return `<button type="button" class="btn ghost${card?' sm':''} shop-bag-b${on?' on':''}" data-act="${on?'shop-bag-del':'shop-bag'}" data-p="${p}" aria-label="${on?'In your basket: take the '+esc(nm)+' out':'Add the '+esc(nm)+' to your basket'}"${SHOP.busy?' disabled':''}>${SHOP_BAG_SVG}<span>${on?(card?'Added':'In your basket'):(card?'Add':'Add to basket')}</span></button>`;
}
function shopBagCta(ps,label){
  const cfg=SHOP.cfg,on=!!(cfg&&cfg.on),busy=SHOP.busy==='bag',opened=SHOP.open&&SHOP.open.p==='bag'&&(SHOP.open.ps||[]).join()===ps.join();
  if(!on||S.mode!=='world')return `<button type="button" class="btn" disabled>${esc(label)}</button>`;
  return `<button type="button" class="btn shop-buy" data-act="shop-buy" data-p="bag"${SHOP.busy?' disabled':''}>${busy?'Opening the checkout…':opened?'Checkout open: reopen it':esc(label)}</button>`;
}
/* at the foot of the Shop while the basket holds something (not behind an open drawer, whose own buttons are the only ones) */
function shopBagBar(){
  const ps=shopBag();if(!ps.length||SHOP.dr||SHOP.wait&&SHOP.wait.p==='bag')return '';
  const n=ps.length,sum=shopBagSum(ps),now=shopBagDealNow(ps,sum),nudge=shopBundleNudge(ps);
  return `<div class="shop-bagbar" role="region" aria-label="Your basket"><span class="shop-bagbar-i" aria-hidden="true">${SHOP_BAG_SVG}<b>${n}</b></span>
    <span class="shop-bagbar-t" aria-live="polite"><b>${n} item${n===1?'':'s'} in your basket · ${sum.was?`<s class="shop-was">${esc(sum.wasLoc||sum.was)}</s> `:''}${esc(sum.pay)}</b>${now||nudge?`<span class="shop-bagbar-d">${now}${now&&nudge?' · ':''}${nudge}</span>`:''}<span class="hint">${esc(ps.map(p=>(shopCatP(p)||{}).name||p).join(', '))}</span></span>
    <span class="shop-bagbar-a"><button type="button" class="btn ghost sm" data-act="shop-open" data-p="bag">Review</button>${shopBagCta(ps,n===1?'Pay · '+sum.pay:'Pay for all '+n+' · '+sum.pay)}</span></div>`;
}
/* the basket discount under the basket's list: what it takes off and saves, the tiers with the one reached marked, what
   one more pack would bring, and what does not count */
function shopBagOffHTML(ps,sum){const b=shopBundle(),lines=shopBundleLines(ps),n=lines.length,dn=shopBagDealNow(ps,sum),nudge=shopBundleNudge(ps);
  const now=dn?`<p class="shop-bag-off" role="note">${dn}${sum.was?` <span class="shop-bag-tot"><s class="shop-was">${esc(sum.wasLoc||sum.was)}</s> ${esc(sum.pay)}</span>`:''}</p>`:'';
  /* the ladder: one pack at its own price, then each tier; the one this basket has reached is marked */
  const reach=shopBundleOff(ps);
  const steps=b&&b.tiers.length&&(n>=2||shopBundleAvail().length>=2)?[[1,0],...b.tiers]:[];
  const ladder=steps.length?`<ol class="shop-tiers" aria-label="The basket discount">${steps.map(([m,v],i)=>{const on=n>0&&v===reach,last=i===steps.length-1&&i>0;
    return `<li class="${on?'on':''}"${on?' aria-current="true"':''}><b>${m}${last?'+':''} pack${m===1?'':'s'}</b> <span>${v?v+'% off':'full price'}</span></li>`;}).join('')}</ol>`:'';
  const more=nudge?`<p class="hint shop-bag-more">${nudge}</p>`:'';
  const out=b?ps.filter(p=>!lines.includes(p)):[];
  const not=out.length&&n?`<p class="hint shop-bag-more">${esc(cap1(shopAnd(out.map(shopThe))))} ${out.length===1?'is':'are'} not counted for the basket discount and ${out.length===1?'keeps its':'keep their'} own price.</p>`:'';
  return ladder+now+more+not;}
/* the basket's drawer: each item, its price and a way out, the sum, and one button for all of it */
function shopBagSec(n,t){
  const ps=shopBag(),cards=shopCards(n,t),sum=shopBagSum(ps),w=SHOP.wait&&SHOP.wait.p==='bag';
  const row=p=>{const c=cards.find(x=>x.p===p),nm=(shopCatP(p)||{}).name||p;let a='';try{a=c?c.art():'';}catch(e){}
    return `<li class="shop-bag-r"><span class="shop-mini-v" aria-hidden="true">${a}</span><span class="shop-bag-n"><b>${esc(nm)}</b>${c?`<span class="hint">${esc(c.pitch)}</span>`:''}</span><span class="shop-bag-pr">${(r=>r?(r.off?`<s class="shop-was">${esc(r.full)}</s> `:'')+esc(r.pay):esc(shopPay(p)))(sum.rows[p])}</span><button type="button" class="linkish small" data-act="shop-bag-del" data-p="${p}" aria-label="Take the ${esc(nm)} out of your basket">Remove</button></li>`;};
  return `<section class="shop-item shop-bag" aria-labelledby="shop-bag-h">
    <div class="shop-head"><div><p class="eyebrow">One checkout · one payment</p><h2 class="h2" id="shop-bag-h">Your basket</h2></div>${ps.length?`<p class="shop-price" id="shop-bag-price">${sum.was?`<s class="shop-was">${esc(sum.was)}</s> `:''}${esc(sum.eur)}<span>in all</span>${sum.loc?`<span class="shop-local">${esc(sum.loc)} in your currency</span>`:''}</p>`:''}</div>
    ${ps.length?`<p>Everything in your basket is paid for together, in one checkout. Each piece is yours for good, and if one of them is ever refunded, the others stay yours.</p>
      <ul class="shop-bag-l">${ps.map(row).join('')}</ul>
      ${shopBagOffHTML(ps,sum)}
      <div class="row shop-row">${shopBagCta(ps,ps.length===1?'Pay · '+sum.pay:'Pay for all '+ps.length+' · '+sum.pay)}<button type="button" class="linkish small" data-act="shop-bag-clear">Empty the basket</button></div>`
    :w?'':`<p class="hint">Your basket is empty. Choose “Add to basket” on any pack to pay for several in one checkout${shopBundleText()?': '+esc(shopBundleText())+'.':'.'}</p>`}
    <p class="hint">Gifts and the Chancery Club are bought on their own.</p>
  </section>`;
}
/* the pieces of pack p that nation n wears now (another player's: only those the server lists for it, czHolds) */
function shopWornOf(n,p){if(!n||!SHOP_IDS[p])return [];const c=cz(n),on=p==='valpack'?shopVpWorn(n,c):p==='sparpack'?shopSpWorn(n,c):p==='winterpack'?shopWpWorn(n,c):p==='beastpack'?shopBeastWorn(n,c):p==='afripack'?shopAfWorn(n,c):p==='mayapack'?shopMayaWorn(n,c):p==='embpack'?shopEmbWorn(n,c):p==='cartopack'?shopCtgWorn(n,c):p==='tulippack'?shopTlWorn(n,c):p==='cbpack'?shopCbWorn(n,c):p==='sailpack'?[c.a&&c.a.s==='rope'?'sh-rope':'',c.a&&c.a.c==='c-kraken'?'c-kraken':'',n.flag&&n.flag.e==='e-kraken'?'e-kraken':'',...SHOP_IDS.sailpack.filter(id=>Object.values(c).includes(id))].filter(Boolean):p==='bfpack'?[c.a&&c.a.s==='midnight'?'sh-midnight':'',c.a&&c.a.c==='c-nowl'?'c-nowl':'',n.flag&&n.flag.e==='e-nowl'?'e-nowl':'',...SHOP_IDS.bfpack.filter(id=>Object.values(c).includes(id))].filter(Boolean):p==='orpack'?[c.a&&c.a.s==='scutum'?'sh-scutum':'',c.a&&c.a.c==='c-aquila'?'c-aquila':'',n.flag&&n.flag.e==='e-aquila'?'e-aquila':'',...SHOP_IDS.orpack.filter(id=>Object.values(c).includes(id))].filter(Boolean):p==='bfpack'?[c.a&&c.a.s==='midnight'?'sh-midnight':'',c.a&&c.a.c==='c-nowl'?'c-nowl':'',n.flag&&n.flag.e==='e-nowl'?'e-nowl':''].filter(Boolean):SHOP_IDS[p].filter(id=>Object.values(c).includes(id));
  if(p!=='mayapack'&&SHOP_IDS[p]){const pw=shopPtWorn(n).filter(id=>SHOP_IDS[p].includes(id)&&!on.includes(id));on.push(...pw);}
  return n===S.nation?on:on.filter(id=>czHolds(n,id,n.cz));}
function shopWorn(p){const n=S.nation;if(!n)return '';const on=shopWornOf(n,p);
  const onCd=on.filter(id=>UNLOCKS[id].k==='card');
  return p==='idpack'?(onCd.length?` You are using the ${esc(UNLOCKS[onCd[0]].n)} card.`:' Not in use: you have the classic card.'):on.length?` You are wearing ${on.length===SHOP_IDS[p].length?'all '+on.length:on.length+' of '+SHOP_IDS[p].length} pieces.`:' None of it is in use yet.';}
/* ── Spotted on (shop idea 16, 4 Dec 2026): another player's nation page names the Shop pieces it wears, each with its
   pack, a way to try it on in Customise (where Customise can) and a way to the pack in the Shop. Only what the server lists
   for that nation counts (czHolds), so nothing a record merely claims is shown. ── */
const SPOT_MAX=8;
/* [{id, p}] that nation n wears, by pack in the Shop's order, the Club's collection last */
function spotWorn(n){if(!n||n.npc||n===S.nation)return [];const out=[];
  for(const p of [...SHOP_PRODUCTS.filter(q=>SHOP_IDS[q]&&q!=='vip'),'vip'])for(const id of shopWornOf(n,p))if(UNLOCKS[id]&&!out.some(x=>x.id===id))out.push({id,p});
  return out;}
/* the Customise field a piece can be tried on in ('c' for a charge), or '' */
function spotTryK(id){const u=czU(id);if(!u)return '';if(u.k==='charge')return 'c';return Object.keys(CZ_KIND).find(f=>CZ_KIND[f]===u.k)||'';}
function spotHTML(x){
  const n=x&&x.n;if(!n||x.npc||x.me||x.prev||S.mode!=='world')return '';
  let w=[];try{w=spotWorn(n);}catch(e){w=[];}if(!w.length)return '';
  const row=({id,p})=>{const u=UNLOCKS[id],mine=!czLocked(id),k=mine?'':spotTryK(id),sold=p==='vip'?shopSells('vip')||shopSells('vipyear')||shopSells('vipq'):shopSells(p)&&(p!=='founder'||shopNow()<shopUntil());
    let art='';try{art=shopArt(id,n);}catch(e){art='';}
    return `<li class="spot-r"><span class="spot-v" aria-hidden="true">${art}</span><span class="spot-n"><b>${esc(cap1(u.n))}</b><span class="hint">from ${esc(SHOP_FROM[p]||'the Shop')}${sold?'':' · no longer sold'}${mine?' · in your wardrobe too':''}</span></span>
      <span class="spot-a">${k?`<button type="button" class="linkish small" data-act="shop-spot-try" data-id="${esc(id)}" data-k="${k}">Try it on</button>`:''}${sold&&!mine?`<button type="button" class="linkish small" data-act="shop-spot-pack" data-p="${p}">${p==='vip'?'See the Club':'See the pack'}</button>`:''}</span></li>`;};
  const more=w.length-SPOT_MAX;
  return `<section class="spot" aria-labelledby="spot-h"><h2 class="lbl-h" id="spot-h">Finery spotted on ${esc(theName(n))}</h2>
    <ul class="spot-l">${w.slice(0,SPOT_MAX).map(row).join('')}</ul>${more>0?`<p class="hint">and ${more} more piece${more===1?'':'s'} from the Shop.</p>`:''}</section>`;}
/* the visit page carries it under the nation's card and its buttons */
visitView=(f=>function(now){const h=f.apply(this,arguments);if(!S.visit)return h;const x=findNation(S.visit);if(!x||x.me)return h;
  const sp=spotHTML(x);if(!sp)return h;const at=h.indexOf('<div class="nation-grid vs-top">');return at<0?h+sp:h.slice(0,at)+sp+h.slice(at);})(visitView);
function spotTry(id,k){const u=czU(id);if(!u||!k||!czLocked(id))return;if(SHOP_PRODUCTS.includes(u.src))shopSeen('spot',u.src);go('customise');SHOP.tryOn={k,id};czVer++;render();
  toast(`Trying on ${cap1(u.n)}, from ${SHOP_FROM[u.src]||'the Shop'}. It shows on your nation here in Customise until you leave the page.`);
  try{window.edictumStat&&window.edictumStat('shop_spot_try',{product:SHOP_PRODUCTS.indexOf(u.src)});}catch(e){}}
function spotPack(p){if(!SHOP_IDS[p])return;shopSeen('spot',p);go('shop');SHOP.drNew=true;SHOP.dr=p;SHOP.gift=null;render();
  try{window.edictumStat&&window.edictumStat('shop_spot_pack',{product:SHOP_PRODUCTS.indexOf(p)});}catch(e){}}
/* ── Wear it all (shop idea 19, 4 Dec 2026): a pack's Customise pieces put on in one go, one per place (the card, the
   banner, the epithet, the frame, the stamp, the pin, the land and its border, the letters' paper, seal, sign and postmark,
   the shield and the arms' charge), saved as one change that Undo takes back. The flag, the portraits and the money keep
   the designs their studios hold. ── */
function shopWearPlan(n,p){const set={},used=[];let sh='',ch='';
  for(const id of SHOP_IDS[p]||[]){const u=czU(id);if(!u||czLocked(id))continue;
    if(u.k==='charge'){if(!ch){ch=id;used.push(id);}continue;}
    if(u.k==='shield'){const s=Object.keys(CZ_SH_SHOP).find(k=>CZ_SH_SHOP[k]===id);if(s&&!sh){sh=s;used.push(id);}continue;}
    const f=Object.keys(CZ_KIND).find(k=>CZ_KIND[k]===u.k);if(f&&!set[f]){set[f]=id;used.push(id);}}
  /* what is worn already needs no change */
  const c=n?cz(n):{},a=c.a||{},todo=used.filter(id=>{const u=czU(id);return u.k==='charge'?a.c!==id:u.k==='shield'?CZ_SH_SHOP[a.s]!==id||!a.on:c[Object.keys(set).find(f=>set[f]===id)]!==id;});
  return {set,sh,ch,used,todo};}
function shopWearBtn(p){const n=S.nation;if(!n||!SHOP_IDS[p]||p==='vip'||!shopOwns(p)&&!shopIncl(p))return '';let w;try{w=shopWearPlan(n,p);}catch(e){return '';}
  return w.todo.length>1?`<button type="button" class="btn" data-act="shop-wear" data-p="${p}">Wear it all</button>`:'';}
const SHOP_WEAR_LB='your look from before the pack';
function shopWearAll(p){const n=S.nation;if(!n||!SHOP_IDS[p])return;const w=shopWearPlan(n,p);
  if(!w.todo.length){toast(`You are already wearing everything from ${shopThe(p)} that Customise holds.`);return;}
  /* the drawer closes, so the toast's Undo is not under it */
  if(SHOP.dr){SHOP.dr='';if(SHOP.gift)SHOP.gift=null;}
  czSave(o=>{Object.assign(o,w.set);if(w.sh||w.ch){const a=o.a||czDefaultArms(n,1);o.a={...a,on:1,...(w.sh?{s:w.sh}:{}),...(w.ch?{c:w.ch}:{})};}},SHOP_WEAR_LB);
  SHOP.wearN=CZ.undo.length;SHOP.wearP='';
  toast({m:`Wearing ${w.used.length} pieces from ${shopThe(p)}. Your flag, portraits and money keep their designs; their pieces wait in their studios.`,act:{a:'shop-wear-undo',l:'Undo'}});
  try{window.edictumStat&&window.edictumStat('shop_wear_all',{product:SHOP_PRODUCTS.indexOf(p),n:w.used.length});}catch(e){}}
function shopWearUndo(){const e=CZ.undo[CZ.undo.length-1];if(e&&e.lb===SHOP_WEAR_LB&&CZ.undo.length===SHOP.wearN){SHOP.wearN=0;czUndo();}else toast('That change was followed by another. Undo it in Customise.');}
function shopOwned(p,extra){const at=SHOP.doc&&SHOP.doc.owns&&SHOP.doc.owns[p];extra=(extra||'')+shopWearBtn(p);return `<p class="shop-owned"><span class="chip ok">Owned</span> since ${esc(shopDate(at))}.${shopGiftFrom(p)?' A gift from '+esc(shopGiftFrom(p))+'.':''}${SHOP.doc&&SHOP.doc.fg===p?' Your founder’s thank-you gift.':''}${shopWorn(p)}${SHOP.cached?' <span class="hint">(as this device last saw it)</span>':''}</p><div class="row shop-row">${extra||''}<button type="button" class="btn ghost" data-act="go" data-v="customise">Equip in Customise</button></div>`;}
function shopFounder(n,t){
  const until=shopUntil(),open=t<until,own=shopOwns('founder');
  if(!own&&!open)return `<section class="shop-item shop-ended" aria-labelledby="shop-f-h"><p class="eyebrow">Sale ended</p><h2 class="h2" id="shop-f-h">The Founder’s Package</h2><p>The sale ended on 1 February 2027 at 23:59:59 UTC. Thank you to everyone who helped write the world of Edictum. The founder cosmetics stay with those who have them, and are not sold again.</p></section>`;
  const left=until-t,days=Math.floor(left/DAY),hrs=Math.floor(left%DAY/36e5);
  const when=open?`<p class="shop-deadline">On sale until <time datetime="2027-02-01T23:59:59Z">1 February 2027, 23:59:59 UTC</time>, which is ${esc(shopLocal(until-1000))} where you are. ${left<2*DAY?`<b>${days?days+' day'+(days===1?'':'s')+' and ':''}${hrs} hour${hrs===1?'':'s'} left.</b>`:`${days} days left.`}</p>`:'<p class="shop-deadline">The sale has ended. Yours stays yours.</p>';
  const pvs=[['banner','Banner'],['stamp','Decision stamp'],['passport','Passport'],['land','Land']];
  const pvN=shopPv(n,{p:'p-firsted',f:'f-engraver',bg:'bg-founder',st:'s-firsted',ins:'in-founder',te:'te-gilt',pn:'pn-founder'});
  let pv='';
  try{
    if(SHOP.pv==='stamp')pv=`<div class="shop-pv-decree"><p class="form-code">${esc(chamberOf(n).form)} · ${esc(annoOf(n))}</p><p class="shop-pv-dt">${esc(chamberOf(n).decree(n.name))}, it is enacted that the Bureau of National Finery shall remain unimpressed.</p><div class="stamp cz-stamp cz-s-firsted" aria-hidden="true">${czStampArt('s-firsted',n)}</div></div>`;
    else if(SHOP.pv==='passport')pv=`<div class="shop-pv-pp">${ppObsSVG(pvN,ppDesign(n))}</div>`;
    else if(SHOP.pv==='land')pv=`<div class="shop-pv-land"><figure>${shopLandSVG(n,0,1)}<figcaption>Your land now</figcaption></figure><figure>${shopLandSVG(n,0)}<figcaption>With Founder’s Gilt</figcaption></figure></div>`;
    else pv=`<div class="shop-pv-hero" inert>${hero(pvN)}</div>`;
  }catch(e){pv='<p class="hint">The preview could not be drawn.</p>';}
  const items=[['Founding Supporter badge','Always beside your nation’s name: on its card, on the region board, in Messages and in the Assembly.'],['First Edition banner','Engraved security paper, printed in your flag’s own colours.'],
    ['Engraver’s flag frame','Fine hatching, a double rule and brass rosettes.'],['First Edition decision stamp','“Enacted · First Edition”, in brass, on every decision you enact.'],
    ['Founder’s capital marker','A brass medallion beside your capital on the world map.'],['Founder’s Gilt','A brass edge, fine hatching and a quiet shimmer on your land, seen by every player in your region. Your map colour stays your own.'],
    ['Two flag designs and two flag emblems','Founder’s Dawn, Charter Bordure, the Keystone and the Founder’s Rosette, for founders’ flags only, in the flag designer.'],
    ['Keystone ring and Founder’s rosette','For the portraits of your government: an arch of dressed stones round your head of government, a keystone at the top, and a pleated ribbon rosette for any of them to wear.'],
    ['The whole Nation Identity Card Pack','Seven card designs, two of them animated, two letter papers and two portrait pieces. Worth '+shopPrice('idpack',true)+' on its own.'],
    ['Your founder’s number','Engraved on your certificate and passport, shown on your badge, and on the Founders’ Wall in every museum.'],
    ['Passport inscription','“Founding Supporter · First Edition” in brass lettering on your passport.'],['A personal certificate','With your nation’s name and the date, in your museum, to print or download.'],
    ['One Month at the Chancery','In recognition of your early support for Edictum, the Founder’s Package includes thirty complimentary days of Chancery Club membership, granting access to its privileges and extended administrative conveniences. Never a subscription: nothing renews, and nothing is charged.']];
  return `<section class="shop-item shop-founder" aria-labelledby="shop-f-h">
    <div class="shop-head"><div><p class="eyebrow">Permanent · one payment · not sold after 1 February 2027</p><h2 class="h2" id="shop-f-h">The Founder’s Package</h2></div><p class="shop-price" id="shop-founder-price">${shopWas('founder')}${esc(shopPrice('founder'))}<span>once</span>${shopLocalTag('founder')}</p></div>
    <p>For those who were here at the start. Seven pieces of founder finery, two for your portraits and a certificate, each yours to wear or to leave in the drawer, and a month at the Chancery. They bring no prestige and no rank: only the satisfaction of having been early.</p>
    ${when}${typeof fdShopHTML==='function'?fdShopHTML(t):''}
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b> ${esc(b)}</li>`).join('')}</ul>
    <div class="shop-pv"><div class="seg shop-seg" role="group" aria-label="Preview the Founder’s Package on your nation">${pvs.map(([k,l])=>`<button type="button" class="seg-b${SHOP.pv===k?' on':''}" data-act="shop-pv" data-v="${k}" aria-pressed="${SHOP.pv===k}">${l}</button>`).join('')}</div>
      <div class="shop-pv-box" aria-live="polite"><p class="shop-pv-l">Preview: ${esc(n.name)}${SHOP.pv==='banner'?', with the badge, banner and frame':SHOP.pv==='land'?', on the world map':''}</p>${pv}</div></div>
    ${shopPtSec(n,'founder')}
    ${own?shopOwned('founder','<button type="button" class="btn ghost" data-act="shop-cert">See your certificate</button>'):`<div class="row shop-row">${open?shopCta('founder','Buy the Founder’s Package · '+shopPay('founder')):''}</div>`}${open?shopGiftHTML('founder'):''}
  </section>`;
}
function shopIdPack(n){
  const own=shopOwns('idpack'),cds=SHOP_IDS.idpack.filter(id=>UNLOCKS[id].k==='card'),lps=SHOP_IDS.idpack.filter(id=>UNLOCKS[id].k==='paper'),cur=cds.includes(SHOP.cd)?SHOP.cd:cds[0];
  const blurb={'cd-ledger':'Cream register paper with blue rules, a double red margin and binder holes, typed like a consular register.','cd-atlas':'Map paper: a graticule, contour lines and a compass rose, in sepia and sea green.','cd-civic':'A clean modern card: a band of your nation’s colour, a dot grid, bold type and plenty of air.',
    'cd-embassy':'Midnight blue vellum inside a gold double rule, with faint engraving and gilt lettering.','cd-telegram':'Buff telegram form under a red printed header, the name typed on pasted tape.',
    'cd-holo':'Animated. Pearl security film: a rainbow sheen crosses the card and a foil seal turns in the corner.','cd-starlit':'Animated. A night sky that twinkles behind your name, with the odd shooting star.'};
  const anim=id=>id==='cd-holo'||id==='cd-starlit';
  let pv='';try{pv=`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:cur}))}</div>`;}catch(e){pv='';}
  const papers=lps.map(id=>`<li class="shop-lp"><span class="lp-sw ${lpClass(id)}" aria-hidden="true"><i></i><i></i><i></i></span><span><b>${esc(UNLOCKS[id].n)}</b><span class="hint">${id==='lp-i-embassy'?'Matches Embassy Vellum.':'Matches Telegram.'}</span></span></li>`).join('');
  return `<section class="shop-item shop-idpack" aria-labelledby="shop-i-h">
    <div class="shop-head"><div><p class="eyebrow">Permanent · one payment</p><h2 class="h2" id="shop-i-h">Nation Identity Card Pack</h2></div><p class="shop-price" id="shop-idpack-price">${shopWas('idpack')}${esc(shopPrice('idpack'))}<span>once</span>${shopLocalTag('idpack')}</p></div>
    <p>Seven designs for your nation card, two of them animated, two letter papers for your Messages, and two pieces for the portraits of your government. Switch between them, or back to the classic card, in Customise whenever you like. Your rank’s border stays exactly as it is.</p>
    <div class="shop-pv"><div class="seg shop-seg" role="group" aria-label="Preview a card design">${cds.map(id=>`<button type="button" class="seg-b${cur===id?' on':''}" data-act="shop-cd" data-v="${id}" aria-pressed="${cur===id}">${esc(UNLOCKS[id].n)}${anim(id)?' <span class="shop-anim" title="Animated">✦</span>':''}</button>`).join('')}</div>
      <div class="shop-pv-box" aria-live="polite"><p class="shop-pv-l">${esc(UNLOCKS[cur].n)}: ${esc(blurb[cur]||'')}</p>${pv}</div></div>
    ${papers?`<h3 class="sub-h">Letter papers</h3><ul class="shop-lps">${papers}</ul>`:''}
    <h3 class="sub-h">For your portraits</h3><p class="hint">The Microprint ring: your nation’s name in tiny letters round your head of government, as on the security lines of an identity card. Hologram ink: a rainbow foil that drifts across the portrait, like the Holographic Seal card.</p>
    ${shopPtSec(n,'idpack')}
    ${own?shopOwned('idpack'):shopOwns('founder')?'<p class="shop-owned"><span class="chip ok">Included</span> It comes with your Founder’s Package. <button type="button" class="linkish small" data-act="go" data-v="customise">Equip in Customise</button></p>':`<div class="row shop-row">${shopCta('idpack','Buy the card pack · '+shopPay('idpack'))}</div>`}${shopGiftHTML('idpack')}
  </section>`;
}
/* a gift for another player's nation: theirs once paid, and they see which nation gave it */
function shopGiftHTML(p){
  if(!shopSells(p))return '';
  const label=p==='giftvip'?'Give a month of the Club as a gift':'Give it as a gift';
  if(!(SHOP.gift&&SHOP.gift.p===p))return `<div class="row shop-row"><button type="button" class="linkish" data-act="shop-gift-open" data-p="${p}">${label}${p==='giftvip'?' · '+esc(shopPay('giftvip')):''}</button></div>`;
  const opts=allNations().filter(x=>!x.me&&!x.npc&&x.n&&x.n.name).sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name)));
  return `<div class="shop-gift" role="group" aria-label="${esc(label)}"><p><b>${esc(label)}.</b> ${p==='giftvip'?'The month begins when it is paid, or where their own paid membership ends. ':''}It goes to the nation you choose, which sees your nation’s name with it. Gifts go to player nations founded at least a week ago that do not already have it.</p>
    ${opts.length?`<label class="field shop-gift-f"><span class="lbl">For</span><select id="shop-gift-to"><option value="">Choose a nation in your region…</option>${opts.map(x=>`<option value="${esc(x.id)}"${SHOP.gift.to===x.id?' selected':''}>${esc(x.n.name)}</option>`).join('')}</select></label>`:'<p class="hint">There are no other player nations in your region yet.</p>'}
    <div class="row shop-row">${opts.length?`<button type="button" class="btn" data-act="shop-gift-buy" data-p="${p}"${SHOP.busy?' disabled':''}>${SHOP.busy===p?'Opening the checkout…':'Pay for the gift · '+esc(shopPay(p))}</button>`:''}<button type="button" class="btn ghost" data-act="shop-gift-open" data-p="${p}">Cancel</button></div></div>`;
}
/* the Chancery seals: which are held, which is shown, and how many months have been counted */
function clubSealHTML(n,t){
  const v=shopVip(),sl=clubSeals(),ids=Object.keys(sl).filter(id=>SEAL_INFO[id]);if(!ids.length)return '';
  const m=clubTenure(v,t),on=!!(SHOP.cfg&&SHOP.cfg.on)&&S.mode==='world',auto=clubSealAuto(SHOP.doc),none=!!SHOP.doc&&SHOP.doc.seal==='';
  let cur='';try{const x=clubSealOf(S.nation);cur=x?x.id:'';}catch(e){cur='';}
  const tiles=ids.map(id=>{const h=clubSealHeld(id,v,t),need=sl[id],sel=cur===id;
    return `<li class="club-sl${h?' held':''}${sel?' on':''}"><span class="club-sl-v">${clubSealSVG(id)}</span><span class="club-sl-n">${esc(SEAL_INFO[id].n)}<span class="hint">${need?(need>=24?'Two years':need+' months')+' of membership, kept':'While you are a member'}</span></span>${sel?'<span class="chip ok">Shown</span>':h&&on?`<button type="button" class="btn ghost sm" data-act="shop-seal" data-id="${id}"${SHOP.busy?' disabled':''}>Show it</button>`:h?'':`<span class="hint">${need?'Not yet':'Members only'}</span>`}</li>`;}).join('');
  const hint=!v?'Members may show a seal beside their nation’s name: on its page, in chat, on the region board, in the Assembly (its proposals, votes, endorsements and the Delegate’s chair) and on its treaties. The wax seal lasts while you are a member; the brass, silver, gold and Grand seals come with the months and are kept for good. A member shows the best seal it holds unless it chooses another, or none.'
    :`${shopMember()?'You have been a member for':'You were a member for'} ${m} month${m===1?'':'s'}. ${cur?(auto?`Your ${SEAL_INFO[cur].n} shows beside your nation’s name for every player: the best seal you hold, moving up as your months add up. Choose another below, or none.`:'Your seal shows beside your nation’s name for every player.'):none?'No seal shows beside your nation’s name, as you chose. Choose one below, or show the best you hold.':'No seal shows beside your nation’s name: choose one if you would like other players to see it.'}`;
  return `<h3 class="sub-h">Chancery seals</h3><p class="hint">${esc(hint)}</p><ul class="club-sls">${tiles}</ul>${v&&on&&(cur||!auto)?`<div class="row shop-row">${cur?`<button type="button" class="linkish small" data-act="shop-seal" data-id=""${SHOP.busy?' disabled':''}>Show no seal</button>`:''}${!auto&&clubSealBest(v,t)?`<button type="button" class="linkish small" data-act="shop-seal" data-id="auto"${SHOP.busy?' disabled':''}>Show the best I hold, as my months add up</button>`:''}</div>`:''}`;
}
/* free play beside the Club, at a glance */
function clubCompare(){
  const no='<span aria-hidden="true">—</span><span class="sr">Not included</span>';
  const rows=[['Waiting edicts on your desk','5','10'],['Works waiting in the construction queue','5','8'],['How often edicts arrive','The pace you choose','The same pace'],
    ['The Club’s collection','Try it on in Customise','One piece a month, kept for good'],['A Chancery seal beside your name',no,'Wax, then brass, silver, gold and Grand'],
    ['Design presets',no,'5'],['Bureau of Statistics','Region trends, budget and flows','Also your own dashboard, records and weekly report'],
    ['National Chronicle',no,'12 months, to read, export or print'],['Chancery Cases',no,'A story each month, decided by you, and an epithet to keep'],['Club stationery for letters',no,'Crest paper and a gold seal'],['Your letter desk','Pins and five labels on conversations','Also your own labels, pinned letters and 12 templates'],['Your layout','Your own menu','Also your own order of the Overview, and a compact layout'],
    ['Posters of your nation','Atlas, Antique and Night, screen size','Also Chancery, Engraved and Watercolour, and a print size'],
    ['Prestige, rank, resources, strength','Earned in play','The same: nothing here adds any']];
  return `<div class="shop-cmp-w"><table class="shop-cmp"><caption class="sr">Playing free, and as a member of the Chancery Club</caption><thead><tr><th scope="col"><span class="sr">What</span></th><th scope="col">Free</th><th scope="col">Chancery Club</th></tr></thead><tbody>${rows.map(([a,b,c])=>`<tr><th scope="row">${esc(a)}</th><td>${b===no?b:esc(b)}</td><td>${c===no?c:esc(c)}</td></tr>`).join('')}</tbody></table></div>`;
}
