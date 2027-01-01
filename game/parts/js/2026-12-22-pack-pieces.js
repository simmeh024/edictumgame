/* ───────── The packs' pieces for the newer parts of the game (22 December 2026; docs/shop.md › Pieces for the newer parts) ─────────
   The owner asked (22 December 2026) for new pieces in every pack for the systems that came since, and for better art in
   all of them. Each pack has three more, registered in 0650 and granted like the rest:
   - a nameplate (cz.np): a plate behind the nation's name in the region chat, in CSS alone (.npl, css/2026-12-22-pack-pieces.css);
   - a landmark under a glass dome (cz.mo) beside the nation's colony on the Moon and on Mars;
   - a whole back for its Par Pari cards (cd.w), kept in the Card Studio (functions/parpari-core.js draws it).
   The pictures (the domes, the capital markers drawn again, the engraving on the older card designs, the packs' painted
   scenes in the Shop) are the lazy page game/lazy/packart.js, asked for the first time one of them is about to show. Until
   it is here, and if it never comes, the markers keep their plain drawings and the rest is simply not drawn. */
LZ_API.packart=()=>({});
const PKA={ask:false,url:Object.create(null),img:Object.create(null)};
const PK_PINS=new Set(['pn-djenne','pn-windrose','pn-auction','pn-bullion','pn-light','pn-tag','pn-forum','pn-founder','pn-stave','pn-tvtower','pn-frontier','pn-keep','pn-pagoda','pn-statecake','pn-glassspire','pn-beanstalk']);
/* the pictures that live in a page of their own: the Saga Pack's (game/lazy/sagaart.js, asked for by sgArt), the
   Retro Pack's (game/lazy/retroart.js, rtArt), the Identity Card Pack's (game/lazy/idcardart.js, idcArt), the Medieval Pack's
   (game/lazy/medart.js, mdArt), the Floating World Pack's (game/lazy/fwart.js, fwArt), the State Banquet Pack's
   (game/lazy/sqart.js, sqArt), the Stained Glass Pack's (game/lazy/vtart.js, vtArt) and the Once Upon a Nation Pack's
   (game/lazy/ouart.js, ouArt) */
const PK_SAGA=new Set(['scene:sagapack','dome:mo-worldtree','pin:pn-stave','card:longship','wax:raven','post:longship']);
const PK_RETRO=new Set(['scene:retropack','dome:mo-jukebox','pin:pn-tvtower','card:coastroad','wax:disc','post:caravan']);
const PK_IDC=new Set(['pin:pn-frontier',...['waves','page','daylight','glow','fibres','steel','cut'].map(k=>'card:'+k)]);
const PK_MED=new Set(['scene:medpack','dome:mo-cathedral','pin:pn-keep','card:margin','wax:rider','post:snail',...['head','bar','curl','foot','vine','tip','initial'].map(k=>'paper:'+k)]);
const PK_FW=new Set(['scene:floatpack','dome:mo-moonrabbits','pin:pn-pagoda','card:sea','wax:knot','post:crane',...['cloud','dusk','reeds','tuft'].map(k=>'paper:'+k)]);
const PK_SQ=new Set(['scene:banqpack','dome:mo-cheesemine','pin:pn-statecake','card:table','wax:tart','post:trolley',...['board','title','bell','cook','ledge','head','frame','drop','cord'].map(k=>'paper:'+k)]);
const PK_VT=new Set(['scene:glasspack','dome:mo-earthlight','pin:pn-glassspire','card:nave','wax:bull','post:river',...['gems','panel','banner','boss','donor','donorr','strip','cast'].map(k=>'paper:'+k)]);
const PK_OU=new Set(['scene:talepack','dome:mo-cowcame','pin:pn-beanstalk','card:far','wax:apple','post:wolf',...['page','chap','wood','braid','night','tower','moon','plate'].map(k=>'paper:'+k)]);
let pkMod=(kind,id)=>PK_OU.has(kind+':'+id)?ouArt():PK_VT.has(kind+':'+id)?vtArt():PK_SQ.has(kind+':'+id)?sqArt():PK_FW.has(kind+':'+id)?fwArt():PK_MED.has(kind+':'+id)?mdArt():PK_SAGA.has(kind+':'+id)?sgArt():PK_RETRO.has(kind+':'+id)?rtArt():PK_IDC.has(kind+':'+id)?idcArt():pkArt();
const PK_CARDS=new Set(['chart','delft','treasury','marble','stela','bestiary','midnight','ledger','atlas','civic'].map(k=>'cd-'+k));
/* the pictures, or null while they are on their way (asked for once) */
function pkArt(){
  try{const m=LZ.mods.packart;if(m)return m;
    if(!PKA.ask&&'packart' in LZ_API&&!LZ.bad.packart){PKA.ask=true;lzLoad('packart').then(pkCome,()=>{PKA.ask=false;});}
  }catch(e){}
  return null;
}
/* they have come: the markers' new drawings, the cards' engraving (as --pk-<design>, which the card's own CSS lays under
   its text), and every map drawn again */
function pkCome(){
  const m=LZ.mods.packart;if(!m)return;
  for(const id of PK_PINS)if(!PK_SAGA.has('pin:'+id)&&!PK_RETRO.has('pin:'+id)&&!PK_IDC.has('pin:'+id)&&!PK_MED.has('pin:'+id)&&!PK_FW.has('pin:'+id)&&!PK_SQ.has('pin:'+id)&&!PK_VT.has('pin:'+id)&&!PK_OU.has('pin:'+id))SHOP_PIN[id]=m.pin(id)||SHOP_PIN[id];
  try{const el=document.createElement('style');el.id='pk-cards';el.textContent=':root{'+[...PK_CARDS].map(id=>`--pk-${id.slice(3)}:url("${pkUrl('card',id.slice(3))}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}
/* a picture's address (a blob, made once), '' while the pictures are not here */
function pkUrl(kind,id){
  const k=kind+':'+id;if(PKA.url[k])return PKA.url[k];
  const m=pkMod(kind,id),s=m&&m[kind]?m[kind](id):'';if(!s)return '';
  try{return PKA.url[k]=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));}catch(e){return '';}
}
/* a picture for a canvas: null until the browser has it, then the maps are drawn again */
function pkImg(key,make,again){
  const o=PKA.img[key];if(o)return o.ok?o.img:null;const s=make();if(!s)return null;
  const img=new Image(),r=PKA.img[key]={img,ok:false};img.onload=()=>{r.ok=true;try{again();}catch(e){}};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);return null;
}
/* a capital marker for the map, in the map's ink with a rim of its paper round it, or null (the plain drawing stands) */
function pkPin(id,col){
  if(!PK_PINS.has(id))return null;const m=pkMod('pin',id);if(!m)return null;
  return pkImg(`pin:${id}:${col.ink}:${col.sheet}`,()=>{const b=m.pin(id),rim=b.replace(/<[^>]*\sopacity="[^"]*"[^>]*\/>/g,'').replace(/ (fill|stroke|stroke-width)="[^"]*"/g,'');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 3 44 44" width="176" height="176" color="${esc(col.ink)}"><g fill="${esc(col.sheet)}" stroke="${esc(col.sheet)}" stroke-width="3.4" stroke-linejoin="round">${rim}</g>${b}</svg>`;},redrawMaps);
}
/* the older card designs have an engraving along their foot, once it is here */
czHeroCls=(f=>function(n){try{if(PK_CARDS.has(cz(n).cd))pkArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);

/* ── the nameplate in the region chat: on the name at the head of a line. The marks beside it (a role's among them) stay
   as they are, and a line the Edictum team signs never has one ── */
rgcLine=(f=>function(m,run,by){
  const h=f.apply(this,arguments);
  try{
    if(run||typeof h!=='string'||!m||m.sys||m.tm||!m.a||!by)return h;
    const x=by.get(m.a),p=x&&!x.npc?cz(x.n).np:'';
    return p?h.replace(/class="((?:linkish )?rgc-nm)(?=[ "])/,`class="$1 npl ${p}`):h;
  }catch(e){}
  return h;
})(rgcLine);
const pkPlate=(id,name)=>`<span class="npl ${esc(id)}">${esc(name)}</span>`;

/* ── the landmark under its dome, beside the colony it belongs to: the player's own, and those of the nations of their
   region whose finery the server lists (czHolds, as everywhere). Drawn before the names, so a name is never covered ── */
function pkDomes(g,B,W,s,ox,oy,w,h){
  const u=HEX_W*s,z=clamp(20+u*1.6,22,72);let k=0;
  for(const C of W.cols){
    if(!C.ok||!C.held.length)continue;const x=spX(B,C.c)*s+ox,y=spY(B,C.c)*s+oy;if(x<-z||x>w+z||y<-z||y>h+z)continue;
    const n=C.me?S.nation:S.world&&S.world[C.id];if(!n)continue;const id=cz(n).mo;if(!id)continue;
    const img=pkImg('dome:'+id,()=>{const m=pkMod('dome',id);return m?m.dome(id).replace('viewBox','width="288" height="288" viewBox'):'';},spRedraw);
    if(img)g.drawImage(img,x-z*1.02,y-z*.8,z,z);
    if(++k>40)break;
  }
}
spLabels=(f=>function(cv,g,B,W,P,s,ox,oy,w,h,lod,teaser){
  if(!teaser&&!mcChartCv(cv))try{pkDomes(g,B,W,s,ox,oy,w,h);}catch(e){}
  return f.apply(this,arguments);
})(spLabels);

/* ── the Par Pari backs: the picture (from the rules' module, once it is here), and the list the Card Studio offers: the
   packs' owned, and those still sold ── */
function pkBackSvg(w){try{const c=lzMod('ppcore');return c?c.ppPackBackSvg(w):'';}catch(e){return '';}}
function pkBacks(){
  const t=shopNow();
  return SHOP_PRODUCTS.filter(p=>SHOP_IDS[p]&&p!=='vip').flatMap(p=>SHOP_IDS[p].filter(id=>UNLOCKS[id].k==='ppback').map(id=>({w:id.slice(3),p,own:shopOwns(p)||shopIncl(p),pack:(shopCatP(p)||{}).name||''})))
    .filter(b=>b.own||shopSells(b.p)&&(b.p!=='founder'||t<shopUntil()))
    /* and the Club's rewards for a rank (2026-12-30-par-pari-club.js): the ones held, and this season's */
    .concat(SHOP_IDS.ppclub.filter(id=>UNLOCKS[id].k==='ppback').map(id=>({w:id.slice(3),p:'ppclub',id,own:shopHeld(S.nation).includes(id),pack:'the Club'})).filter(b=>b.own||pclOn(b.id)));
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.pk={art:pkArt,url:pkUrl,pin:pkPin,plate:pkPlate,backs:pkBacks,back:pkBackSvg,st:PKA,line:(m,by)=>rgcLine(m,false,by,'x',false,new Map())};}catch(e){}
