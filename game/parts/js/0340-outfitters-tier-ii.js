/* ───────── the outfitters, tier II (23 November 2026) ─────────
   A track with all five blocks can be refitted to tier II, in one of three lines chosen for good (as a Factory is
   retooled, BTIER). The refit is a job in the workshop (XU2_REFIT_MUL times the track's base, XU2_REFIT_H hours), then
   five more blocks, grey II to gold II, each costing XU2_UG times its tier I block and taking XU2_UH times as long. No
   building is needed for them. Tier I's own effects stay; a line adds a little more of its own, block by block (xb).
   Record: n.xl {track: line} (the refits done), n.x2 {track: blocks 1-5}; the workshop's n.xuw carries x 2 for a tier
   II job, u 0 and ln for the refit itself; n.xul the same for the last one finished. Every purple and gold block, tier I
   and tier II, is worth a land credit (xuCredits, next to the other land credits); n.xcr counts the ones the nation has
   been told of. The second team has no tier II. Tier III (7 December 2026) follows below, with gold on the price, and
   raises the credits to XU_CR_MAX, 42. */
const XU2_UG=2,XU2_UH=1.5,XU2_REFIT_MUL=3,XU2_REFIT_H=12,XU_CR_MAX=42;
const XU2={
  gear:{n:'Expedition Kit',lines:{
    path:{n:'Pathfinders’ Kit',s:'+1 roll at one kind of lost place for each block, from pirate coves to lost observatories.'},
    envoy:{n:'Envoys’ Kit',s:'20% less goodwill lost on foreign land for each block, none at gold II. Foreign soil costs 1 less on the roll from blue II, nothing from gold II.'},
    survey:{n:'Surveyors’ Kit',s:'Remarkable finds bring 10% more for each block. At gold II a find 5 over is remarkable, not 6.'}}},
  mules:{n:'Caravan Trains',lines:{
    camel:{n:'Camel Trains',s:'Journeys 3% quicker for each block, on top of the mules’ own.'},
    packs:{n:'Heavy Packs',s:'Every expedition that finds something carries home 3 goods for each block, and a find’s own goods, food or oil are 5% more.'},
    ponies:{n:'Pack Ponies',s:'Fleeting parties bring home 4% more for each block, within each bonus’s cap.'}}},
  depots:{n:'Forward Camps',lines:{
    long:{n:'Long Lines',s:'+2 hexes of reach for each block, for expeditions and fleeting parties.'},
    allied:{n:'Allied Depots',s:'+1 hex of reach for each block. At gold II, distances count from your allies’ land too.'},
    way:{n:'Way Stations',s:'Journeys of more than 30 hexes are 5% quicker for each block.'}}},
  rations:{n:'Tinned Provisions',lines:{
    hard:{n:'Hardtack',s:'4% less food and oil per expedition for each block, on top of the rations’ own.'},
    pres:{n:'Preserves',s:'Fleeting parties’ bonuses last 5% longer for each block.'},
    stores:{n:'Emergency Stores',s:'A lost expedition gives back 10% of its food and oil for each block. From blue II, losing one upsets nobody at home.'}}},
  nat:{n:'Royal Society',lines:{
    coll:{n:'Collectors',s:'3% more chance of a curio on each first find for each block.'},
    notes:{n:'Field Notes',s:'Every first find gives your laboratory 1 Research Credit for each block.'},
    lect:{n:'Lecturers',s:'First finds raise your figures 4% more for each block: culture, science, tourism and the rest.'}}},
  maps:{n:'Forgotten Charts',lines:{
    lost:{n:'Lost Atlas',s:'One new kind of lost place on your map for each block: whale graveyards, glass deserts, crater lakes, giants’ stairs and hermits’ libraries.'},
    alm:{n:'Almanacs',s:'See fleeting finds 20 minutes before they appear, for each block.'},
    treas:{n:'Treasure Maps',s:'Lost places give 10% more for each block.'}}},
  swift:{n:'Flying Columns',lines:{
    out:{n:'Outriders',s:'Fleeting parties travel 4% faster for each block, on top of the 20%.'},
    turn:{n:'Quick Turnaround',s:'Parties rest 2 minutes less for each block, down to 10 minutes at gold II.'},
    charm:{n:'Lucky Charms',s:'A party’s roll of 1 is rolled again at grey II, up to a roll of 5 at gold II; the better roll stands.'}}}
};
const XU2_KEYS=Object.keys(XU2);
/* the line a track was refitted as ('' for none), counting a refit whose time is up before the save that writes it */
function xuLine(n,k,now){
  if(!n||!XU2[k])return '';const w=n.xuw;
  if(w&&w.k===k&&w.x===2&&!w.u&&typeof w.ln==='string'&&Object.hasOwn(XU2[k].lines,w.ln)&&w.d<=(now||Date.now()))return w.ln;
  const l=n.xl&&n.xl[k];return typeof l==='string'&&Object.hasOwn(XU2[k].lines,l)?l:'';
}
/* tier II blocks fitted, 0 to 5 */
function xu2Lv(n,k,now){
  if(!xuLine(n,k,now))return 0;let b=(n.x2&&n.x2[k])|0;const w=n.xuw;
  if(w&&w.k===k&&w.x===2&&w.u>0&&w.d<=(now||Date.now()))b=Math.max(b,w.u|0);return clamp(b,0,5);
}
/* the blocks of one line: 0 when the track was refitted as another, or not at all */
function xb(n,k,ln){return n&&n.xl||n&&n.xuw&&n.xuw.x===2?(xuLine(n,k)===ln?xu2Lv(n,k):0):0;}
/* Old maps' reach into the lost places: its five blocks, then the Lost Atlas's five (LOST2_KINDS lv 6-10) */
function xuMapsLv(n){return xuLv(n,'maps')+xb(n,'maps','lost');}
const xu2All=(n,now)=>XU2_KEYS.reduce((a,k)=>a+xu2Lv(n,k,now),0);
/* a tier II job's price and hours: i a block (0-4), or -1 for the refit */
function xu2Cost(k,i){const U=XU[k],m=i<0?XU2_REFIT_MUL:(U.mul||XU_MUL)[i]*XU2_UG,o={};for(const r in U.base)o[r]=Math.max(1,Math.round(U.base[r]*m));return o;}
function xu2Hours(k,i){return i<0?XU2_REFIT_H:Math.round((XU[k].h||XU_H)[i]*XU2_UH*10)/10;}
function xuJobCost(w){return w&&w.x===3?xu3Cost(w.k,w.u>0?w.u-1:-1):w&&w.x===2?xu2Cost(w.k,w.u>0?w.u-1:-1):xuCost(w.k,w.u-1);}
/* a job in words: "Trekking gear, green", "the refit of Trekking gear as Envoys’ Kit", "Envoys’ Kit, purple II" */
function xuJobName(w,n){
  if(!w||!XU[w.k])return 'an upgrade';if(w.x===3)return xu3JobName(w,n);if(w.x!==2)return `${XU[w.k].n}, ${XU_COL[w.u-1]}`;
  if(!w.u){const L=XU2[w.k]&&XU2[w.k].lines[w.ln];return `the refit of ${XU[w.k].n}${L?' as '+L.n:''}`;}
  const ln=n?xuLine(n,w.k):'',L=ln&&XU2[w.k].lines[ln];return `${L?L.n:XU2[w.k].n}, ${XU_COL[w.u-1]} II`;
}
/* a finished job written into the record (the save's COMMIT_HOOKS, and before a new job starts) */
function xuSettle(n,now){
  const w=n&&n.xuw;if(!w||!(w.d<=now)||!XU[w.k])return;
  if(w.x===3){xu3Settle(n,w,now);delete n.xuw;return;}
  if(w.x===2){const k=w.k;if(XU2[k]){
    if(!w.u){if(Object.hasOwn(XU2[k].lines,w.ln)){n.xl=Object.assign({},n.xl||{},{[k]:w.ln});n.xul={k,u:0,t:w.d,x:2,ln:w.ln};}}
    else if(xuLine(n,k,now)){n.x2=Object.assign({},n.x2||{});n.x2[k]=Math.max(n.x2[k]|0,clamp(w.u|0,1,5));n.xul={k,u:n.x2[k],t:w.d,x:2};}}}
  else{n.xu=Object.assign({},n.xu||{});n.xu[w.k]=Math.max(n.xu[w.k]|0,clamp(w.u|0,1,xuMax(w.k)));n.xul={k:w.k,u:n.xu[w.k],t:w.d};}
  delete n.xuw;
}
/* what tier II block i of a line adds, and what the line does with b blocks */
const xuPl=k=>sitePl(LOST2_KINDS[k].n);
function xu2LvText(k,ln,i){
  const b=i+1;
  switch(ln){
    case 'path':{const K=LOST_KINDS[LOST_ORDER[i]];return K?`+1 roll at ${sitePl(K.n)}`:'';}
    case 'envoy':return `${20*b}% less goodwill lost on foreign land${b===3?'; foreign soil costs 1 less on the roll':b===5?'; foreign soil costs nothing on the roll':''}`;
    case 'survey':return `remarkable finds bring ${150+10*b}%${b===5?'; 5 over is remarkable':''}`;
    case 'camel':return `−3% journey time, ${30+3*b}% in all`;
    case 'packs':return `3 more goods from every find, and its own stock +5%`;
    case 'ponies':return `fleeting parties bring home ${4*b}% more`;
    case 'long':return `+2 hexes of reach, ${15+2*b} from depots in all`;
    case 'allied':return `+1 hex of reach${b===5?', and distances count from your allies’ land':''}`;
    case 'way':return `journeys over 30 hexes ${5*b}% quicker`;
    case 'hard':return `−4% food and oil, ${40+4*b}% in all`;
    case 'pres':return `fleeting bonuses last ${5*b}% longer`;
    case 'stores':return `a lost expedition gives back ${10*b}% of its supplies${b===3?'; losing one upsets nobody':''}`;
    case 'coll':return `${30+3*b}% chance of a curio`;
    case 'notes':return `${b} Research ${b===1?'Credit':'Credits'} from every first find`;
    case 'lect':return `first finds raise your figures ${4*b}% more`;
    case 'lost':{const k2=LOST2_ORDER[i];return k2?xuPl(k2)+' on your map':'';}
    case 'alm':return `fleeting finds show ${20*b} minutes early`;
    case 'treas':return `lost places give ${10*b}% more`;
    case 'out':return `fleeting parties travel ${20+4*b}% faster in all`;
    case 'turn':return `parties rest ${20-2*b} minutes`;
    case 'charm':return `a party’s roll of ${b===1?'1':'1 to '+b} is rolled again`;
  }
  return '';
}
function xu2NowText(k,ln,b){
  if(!b)return 'No tier II blocks yet.';
  switch(ln){
    case 'path':return `+1 roll at ${list(LOST_ORDER.slice(0,b).map(q=>sitePl(LOST_KINDS[q].n)))}.`;
    case 'envoy':return `${b>=5?'No goodwill':20*b+'% less goodwill'} lost on foreign land${b>=5?', and foreign soil costs nothing on the roll':b>=3?', and foreign soil costs 1 less on the roll':''}.`;
    case 'lost':return `Shows ${list(LOST2_ORDER.slice(0,b).map(xuPl))}.`;
    case 'charm':return `A party’s roll of ${b===1?'1':'1 to '+b} is rolled again, and the better roll stands.`;
  }
  return cap1(xu2LvText(k,ln,b-1))+'.';
}
/* the bell's words for a finished job, with the land credit a purple or gold block brings */
function xuDoneText(n,w){
  if(w.x===3)return xu3DoneText(n,w);
  if(w.x===2){const L=XU2[w.k]&&(w.ln?XU2[w.k].lines[w.ln]:XU2[w.k].lines[xuLine(n,w.k)]);if(!L)return `The outfitters have finished work on ${XU[w.k].n}.`;
    if(!w.u)return `The outfitters have refitted ${XU[w.k].n} as ${L.n}. Its five tier II blocks can begin.`;
    return `The outfitters have finished ${L.n}, ${XU_COL[w.u-1]} II: ${xu2LvText(w.k,w.ln||xuLine(n,w.k),w.u-1)}.${w.u>=4?' And a land credit for the map.':''}`;}
  return `The outfitters have finished ${XU[w.k].n}, ${XU_COL[w.u-1]}: ${xuLvText(w.k,w.u-1)}.${w.u>=4&&xuMax(w.k)===5?' And a land credit for the map.':''}`;
}
/* why a track's next tier II job (the refit, or its next block) cannot go into the workshop now, or '' */
function xu2Why(n,k,now){
  now=now||Date.now();if(!XU2[k])return 'This upgrade has no tier II.';if(xuLv(n,k,now)<5)return 'Fit all five blocks first.';
  const ln=xuLine(n,k,now),b=xu2Lv(n,k,now);if(ln&&b>=5)return 'Every block is fitted, tier II too.';
  const w=n.xuw&&n.xuw.d>now?n.xuw:null;if(w)return w.k===k?'This one is in the workshop.':`The workshop is busy with ${xuJobName(w,n)} for ${fmtDur(w.d-now)}.`;
  const miss=lacking(xu2Cost(k,ln?b:-1),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
/* the refit as a line (ln), or the next tier II block (no ln) */
function xu2Start(k,ln){
  const n0=S.nation,now=Date.now();if(!n0||!XU2[k])return;const cur=xuLine(n0,k,now);
  if(ln?(cur||!Object.hasOwn(XU2[k].lines,ln)):!cur)return;
  const why=xu2Why(n0,k,now);if(why){toast(why);return;}
  const n=clone(n0),b=xu2Lv(n0,k,now),i=ln?-1:b,cost=xu2Cost(k,i),h=xu2Hours(k,i),st=stockNow(n0,now);
  xuSettle(n,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.xuw={k,u:ln?0:b+1,s:now,d:now+regMs(h*3600e3),p:cost,x:2};if(ln)n.xuw.ln=ln;S.xuPick=null;commit(n);render();
  toast(ln?`The outfitters have started refitting ${XU[k].n} as ${XU2[k].lines[ln].n}. Ready in ${fmtDur(h*3600e3)}.`:`The outfitters have started on ${XU2[k].lines[cur].n}, ${XU_COL[b]} II. Ready in ${fmtDur(h*3600e3)}.`);
}

/* ── the effects (the expedition and fleeting-party code asks these) ── */
/* Envoys' Kit: the share of goodwill still lost on foreign land */
function xuGwK(n){return 1-0.2*xb(n,'gear','envoy');}
/* Surveyors' Kit: how far over is remarkable (stamped on the expedition as it sets out) */
function xuGreatAt(n){return xb(n,'gear','survey')>=5?5:6;}
/* a first find's multipliers: e for the figures that rise, s for the stock it brings. Remarkable (with the Surveyors'
   Kit), a lost place (Treasure Maps), Lecturers (the figures) and Heavy Packs (the stock) */
function xuFindK(n,K,o){
  const g=o==='great'?1.5+0.1*xb(n,'gear','survey'):1,l=K&&K.lost?1+0.1*xb(n,'maps','treas'):1;
  return {e:Math.round(g*l*(1+0.04*xb(n,'nat','lect'))*1000)/1000,s:Math.round(g*l*(1+0.05*xb(n,'mules','packs'))*1000)/1000};
}
/* Heavy Packs: goods from every expedition that finds something, first or not */
function xuPacks(n,now,rep){
  const b=xb(n,'mules','packs');if(!b)return;const v=3*b,sk=stockNow(n,now);sk.goods=stockLimit(n,'goods',sk.goods+v,sk.goods);
  n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;rep.notes.push(`Heavy Packs: the mules carried home ${v} goods.`);
}
/* Emergency Stores: a lost expedition's food and oil, in part (its price is stamped on it as it sets out, c) */
function xuStores(n,e,now,rep){
  const b=xb(n,'rations','stores'),c=e&&e.c;if(!b||!c)return;const sk=stockNow(n,now),back={};
  for(const r of ['food','oil']){const v=Math.floor((c[r]|0)*0.1*b);if(v>0){back[r]=v;sk[r]=stockLimit(n,r,sk[r]+v,sk[r]);}}
  if(Object.keys(back).length){n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;rep.notes.push(`Emergency Stores: ${costText(back)} came home unused.`);}
}
const xuCalm=n=>xb(n,'rations','stores')>=3;
/* Field Notes: Research Credits for the laboratory from a first find (the server allows them: functions/research-rules.js
   rsFieldNotes, from the first finds a save adds) */
function xuNotes(n,si,now,rep){
  const b=xb(n,'nat','notes');if(!b)return;
  try{const p=typeof rsOf==='function'?rsOf(n):null;if(!p||!p.i){rep.notes.push('Field Notes: your explorers’ notebooks wait for a laboratory to read them.');return;}
    if(typeof rsAccrue==='function')rsAccrue(n,now);p.re=Math.round(((+p.re||0)+b)*100)/100;if(typeof rsLog==='function')rsLog(n,'fn',si,b,now);
    rep.notes.push(`Field Notes: ${b} Research ${b===1?'Credit':'Credits'} for the laboratory.`);}catch(e){}
}
/* Way Stations: a long journey's time */
function xuWayK(n,d){return d>30?1-0.05*xb(n,'depots','way'):1;}
/* Allied Depots at gold II: distances from the nation's land or any ally's (every alliance it belongs to) */
function xuAllies(){try{const me=myId(),o=new Set();for(const A of alliancesOf(me))for(const m of A.members||[])if(m!==me)o.add(m);return [...o];}catch(e){return [];}}
let xuDM={T:null,k:'',d:null};
function xuFlDist(n,T,mi){
  if(!(xb(n,'depots','allied')>=5))return flDist(T,mi);
  const A=xuAllies().map(id=>T.byId[id]).filter(j=>j!==undefined&&j!==mi);if(!A.length)return flDist(T,mi);
  const key=mi+'|'+A.join(',');if(xuDM.T===T&&xuDM.k===key&&xuDM.d)return xuDM.d;
  const N=MAP.N,d=new Int16Array(N).fill(-1),q=new Int32Array(N),own=new Set([mi,...A]);let h=0,tl=0;
  for(let c=0;c<N;c++)if(own.has(T.owner[c])){d[c]=0;q[tl++]=c;}
  while(h<tl){const c=q[h++],v=d[c]+1;for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&d[j]<0){d[j]=v;q[tl++]=j;}}}
  xuDM={T,k:key,d};return d;
}
function xuDist(n,T,mi,cell){const d=expDist(T,mi,cell);if(!(xb(n,'depots','allied')>=5))return d;const a=xuFlDist(n,T,mi)[cell];return a>=0&&a<d?a:d;}
/* Lucky Charms: a party's low roll rolled again, from its own seed, and the better stands */
function xuCharm(n,r,seed){const b=xb(n,'swift','charm');if(!b||r>b)return r;return Math.max(r,1+hash(seed+'|charm')%20);}
/* Pack Ponies (m, the haul) and Preserves (h, how long it lasts), for a party's bonuses as every viewer works them out */
function xuFlK(n){return {m:1+0.04*xb(n,'mules','ponies'),h:1+0.05*xb(n,'rations','pres')};}
/* Almanacs: the fleeting finds that appear within the forecast, soonest first */
function xuAlmMs(n){return 20*60000*xb(n,'maps','alm');}
function flSoon(n,t){const ms=xuAlmMs(n);if(!ms)return [];return flSpawns(t+1,t+ms).filter(s=>s.b>t&&s.c>=0);}
function flSoonHTML(n,t){
  const L=flSoon(n,t);if(!L.length)return '';const T=territory(),mi=T.byId[myId()],D=mi===undefined?null:xuFlDist(n,T,mi),rg=flRange(n);
  return L.slice(0,4).map(s=>{const K=flKindOf(s),d=D?Math.max(0,D[s.c]):null;
    return `<li class="xp-item xp-fl xp-alm"><span class="xp-glyph" aria-hidden="true">${flIconSVG(s,'fl-svg')}</span><div class="xp-ib"><div class="xp-it"><div class="xp-tt"><h3>${esc(K.n)} ${xpPill('Almanac','sm')}</h3><p class="xp-meta">${esc(cap1(terrName(s.c).toLowerCase()))} on ${esc(landName(s.c))}${d!=null?` · ${d} ${d===1?'hex':'hexes'}${d>rg?', out of reach':''}`:''} · appears in <b data-live="exp" data-t="${s.b}">${fmtDur(s.b-t)}</b></p></div></div></div></li>`;}).join('');
}
/* Pathfinders' Kit and Envoys' Kit on an expedition's roll */
EXP_MODS.push((n,si,T)=>{
  if(!n||!(si>=0))return [];const st=SITES[si];if(!st)return [];const out=[];
  const p=xb(n,'gear','path');if(p&&st.lost){const i=LOST_ORDER.indexOf(st.k);if(i>=0&&i<p)out.push(['pathfinders’ kit',1]);}
  const v=xb(n,'gear','envoy');if(v>=3&&T){const mi=T.byId[myId()],o=T.owner[st.c];if(o>=0&&o!==mi)out.push(['envoys’ kit',v>=5?2:1]);}
  return out;
});
/* the land credits the outfitters pay, told once each (the first time: the back pay for blocks fitted before) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return [];const c=xuCredits(n),t=n.xcr|0;if(c<=t)return [];n.xcr=Math.min(c,XU_CR_MAX);const add=c-t;
  return [t?`${add===1?'A land credit':add+' land credits'} from the outfitters, for a purple or gold block. Spend ${add===1?'it':'them'} on the map.`
    :`The Land Office pays ${add===1?'a land credit':add+' land credits'} for your outfitters’ purple and gold blocks, one for each. Spend ${add===1?'it':'them'} on the map.`];
});
/* the daily desk may ask for a tier II job too */
xuDeskOk=(f=>function(n){if(f.apply(this,arguments))return true;try{const now=Date.now();if(n.xuw&&n.xuw.d>now)return false;return XU2_KEYS.some(k=>xuLv(n,k,now)>=5&&!(xuLine(n,k,now)&&xu2Lv(n,k,now)>=5));}catch(e){return false;}})(xuDeskOk);
/* the Museum: a curio from each of the Lost Atlas's places (brought home from a lost place, always) */
UNLOCKS['t-chartmaker']={k:'title',n:'the Chartmaker',src:'set'};
{const xc=k=>colF(n=>Array.isArray(n&&n.xcu)&&n.xcu.includes(k)),H=k=>`A curio from a lost place you discovered first: ${LOST2_KINDS[k].n.toLowerCase()}.`;
  const s={id:'curios2',n:'Curios of the Lost Atlas',d:'Strange things from the places only the Lost Atlas shows, one from each kind your explorers found first.',u:['t-chartmaker'],fx:{culture:1,sci:1},items:[
  ['xc-whale','A Whale’s Ear Bone','fossil','#D9D2C0','r','From the whale graveyard. Hold it to your ear and you hear the sea, and a faint, offended humming.',H('whale'),xc('whale')],
  ['xc-glass','A Lump of Desert Glass','crystal','#5FA36A','r','Green, smooth and warm, from the glass desert. The jeweller who valued it would only say “hm”.',H('glass'),xc('glass')],
  ['xc-crater','A Bottle of Crater Blue','bottle','#2F7FB8','r','Water from the crater lake, still blue in the bottle, which water is not supposed to be.',H('crater'),xc('crater')],
  ['xc-stair','A Giant’s Bootprint, in Plaster','tablet','#6E6A64','l','Taken from the top step of the giants’ stair. The boot was a size 61.',H('stair'),xc('stair')],
  ['xc-hermit','The Hermit’s Overdue Book','scroll','#7A4A2A','l','Borrowed from the hermit’s library and three hundred years overdue. The fine is being negotiated.',H('hermit'),xc('hermit')]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}
/* the map's glyphs for them */
Object.assign(XP_IC,{
  whale:'M3 17c3-1 4-4 9-4s6 3 9 4M6 13.5v3.5M9 12.5v4.5M12 12v5M15 12.5v4.5M18 13.5v3.5M3 20h18',
  glass:'M3 20h18M5 20l3-6 3 3 3-7 3 5 2-2 2 7M14 10l1-3',
  crater:'M2 18l5-9 3 3h4l3-3 5 9zM8 15c2 1 6 1 8 0',
  stair:'M3 20h18M4 20v-3h4v-3h4v-3h4V8h4v12',
  hermit:'M4 20V8l8-5 8 5v12M8 20v-9h8v9M10 13h4M10 16h4'
});
/* How to play: tier II and the land credits, after the outfitters' own section */
{const h=HELP_EXT.find(x=>x.k==='outfitters');if(h){const f=h.body;h.body=n=>f(n)+`<p><b>Tier II.</b> A track with all five blocks can be refitted to tier II, in one of three lines; the choice is for good. The refit takes ${XU2_REFIT_H} hours in the workshop, and five more blocks follow (grey II to gold II), each costing twice its tier I block and taking half as long again. No building is needed for them. The track keeps everything tier I gave it, and the line adds a little more of its own: ${esc(XU2_KEYS.map(k=>XU[k].n+' becomes '+XU2[k].n+' ('+Object.values(XU2[k].lines).map(L=>L.n).join(', ')+')').join('; '))}.</p>
<p><b>Land credits.</b> Every purple and gold block at the outfitters, tier I and tier II, is worth a land credit: two for each track at gold, four at gold II, ${XU_CR_MAX} in all. Blocks fitted before this rule were paid at once.</p>
<p><b>The Lost Atlas.</b> Old maps refitted as the Lost Atlas show ${LOST2_ORDER.length} more kinds of lost place, one for each tier II block: ${esc(list(LOST2_ORDER.map(xuPl)))}. Each region hides about ${LOST_PER} of each. They are harder still (difficulty ${Math.min(...LOST2_ORDER.map(k=>LOST2_KINDS[k].dc))} to ${Math.max(...LOST2_ORDER.map(k=>LOST2_KINDS[k].dc))}), and each brings home a curio for the Museum.</p>`;}}

/* ───────── the outfitters, tier III (7 December 2026) ─────────
   The owner: "lets add Tier III outfittery buildings, each give 2 choices, requires gold as well … go for the cheaper
   option for gold, Tier IV will have the more expensive requirements, T3 is just to get the gold going".
   A track at gold II can be refitted to tier III, once and for good, in one of two lines, and five more blocks follow
   (grey III to gold III). Every price carries gold bars: XU3_REFIT_GOLD for the refit and XU3_GOLD for the blocks (13 a
   track, 91 for all seven). In materials the refit costs XU3_REFIT_MUL times the track's base and takes XU3_REFIT_H
   hours; each block costs XU3_UG times its tier I block and takes XU3_UH times as long. Tier III needs an Explorers' Club
   (XU3_REQ). Tiers I and II keep everything they give, and a line adds a little more of its own, block by block (x3).
   Purple III and gold III are a land credit each (xuCredits), 42 from the outfitters in all. With every other track
   refitted to tier III, a nation with a second team may raise a third (XU3_TEAM: one block, gold on its price too).
   Record: n.xl3 {track: line}, n.x3 {track: blocks 1-5, team: 1}; the workshop's n.xuw carries x 3 and g, the bars paid
   (u 0 and ln for the refit, k team and u 1 for the third team); n.xul likewise. Gold is spent with rareAdd on the
   record before its save, which the gold section's COMMIT hook lays on n.au after banking what the mines dug; a
   cancelled job gives its bars back the same way. */
const XU3_GOLD=[1,1,2,2,3],XU3_REFIT_GOLD=4,XU3_UG=3,XU3_UH=2,XU3_REFIT_MUL=4,XU3_REFIT_H=18,XU3_REQ={k:['xclub']};
const XU3_TEAM={n:'A third team',gold:30,mul:3,h:24};
const XU3={
  gear:{n:'Summit Gear',lines:{
    alpine:{n:'Alpine Kit',s:'A roll 1 short of the mark is a find all the same, on a 10% chance for each block. At gold III, a roll up to 2 short is always a find.'},
    prosp:{n:'Prospectors’ Kit',s:'Every expedition that finds something has a 3% chance for each block of bringing home a gold bar. From blue III, a remarkable find always brings one.'}}},
  mules:{n:'Steam Wagons',lines:{
    engine:{n:'Road Engines',s:'Journeys 3% quicker for each block, on top of the mules’ and tier II’s.'},
    trade:{n:'Trade Caravans',s:'Every expedition that comes home sells what is left of its stores: 4 goods for each block, whatever it found.'}}},
  depots:{n:'Base Camps',lines:{
    colony:{n:'Colonial Depots',s:'+1 hex of reach for each block. At gold III, distances count from every place your explorers discovered first as well.'},
    sea:{n:'Sea Depots',s:'Hexes over water count 10% less for each block, half at gold III, so islets and far coasts come into reach.'}}},
  rations:{n:'Commissariat',lines:{
    kitchen:{n:'Field Kitchens',s:'3% less food per expedition for each block. At gold III, expeditions take no oil at all.'},
    forage:{n:'Foragers',s:'Every expedition brings home 8 food for each block, whatever it found.'}}},
  nat:{n:'National Academy',lines:{
    cur:{n:'Curators',s:'2% more chance of a curio on each first find for each block. At gold III, a curio comes home with a second: one you lack, from a kind of place you found before.'},
    spec:{n:'Specimen Trade',s:'A curio the Museum already has is sold to a foreign museum for 25 goods for each block. At gold III it fetches a gold bar instead.'}}},
  maps:{n:'Great Atlas',lines:{
    gchart:{n:'Prospectors’ Charts',s:'Gold deposits show on your map 6 hours before they appear for each block, 30 hours at gold III.'},
    rival:{n:'Rival Charts',s:'See where other nations’ expeditions are bound: those within your reach at grey III, all of them from green III, when they get back from blue III, their fleeting parties from purple III, and +1 on your roll when you race one at gold III.'}}},
  swift:{n:'Mounted Rangers',lines:{
    air:{n:'Airships',s:'Fleeting parties travel 4% faster and reach 2 hexes further for each block.'},
    twin:{n:'Twin Parties',s:'Parties rest 1 minute less for each block. At gold III, two fleeting parties can be out at once.'}}}
};
const XU3_KEYS=Object.keys(XU3);
/* the line a track was refitted as at tier III ('' for none), counting a refit whose time is up before the save */
function xu3Line(n,k,now){
  if(!n||!XU3[k])return '';const w=n.xuw;
  if(w&&w.k===k&&w.x===3&&!w.u&&typeof w.ln==='string'&&Object.hasOwn(XU3[k].lines,w.ln)&&w.d<=(now||Date.now()))return w.ln;
  const l=n.xl3&&n.xl3[k];return typeof l==='string'&&Object.hasOwn(XU3[k].lines,l)?l:'';
}
/* tier III blocks fitted, 0 to 5; for the third team, 0 or 1 */
function xu3Lv(n,k,now){
  if(!n)return 0;const w=n.xuw,due=!!(w&&w.k===k&&w.x===3&&w.u>0&&w.d<=(now||Date.now()));
  if(k==='team')return (n.x3&&n.x3.team)>=1||due?1:0;
  if(!xu3Line(n,k,now))return 0;let b=(n.x3&&n.x3[k])|0;if(due)b=Math.max(b,w.u|0);return clamp(b,0,5);
}
/* the blocks of one tier III line: 0 when the track was refitted as the other, or not at all */
function x3(n,k,ln){return n&&(n.xl3||n.xuw&&n.xuw.x===3)?(xu3Line(n,k)===ln?xu3Lv(n,k):0):0;}
const xu3All=(n,now)=>XU3_KEYS.reduce((a,k)=>a+xu3Lv(n,k,now),0);
/* a tier III job's materials, gold bars and hours: i a block (0-4), or -1 for the refit; the third team is k 'team' */
function xu3Cost(k,i){
  const U=XU[k],o={};if(!U)return o;const m=k==='team'?XU3_TEAM.mul:i<0?XU3_REFIT_MUL:(U.mul||XU_MUL)[i]*XU3_UG;
  for(const r in U.base)o[r]=Math.max(1,Math.round(U.base[r]*m));return o;
}
function xu3Gold(k,i){return k==='team'?XU3_TEAM.gold:i<0?XU3_REFIT_GOLD:XU3_GOLD[i]||0;}
function xu3Hours(k,i){return k==='team'?XU3_TEAM.h:i<0?XU3_REFIT_H:(XU[k].h||XU_H)[i]*XU3_UH;}
const xu3JobI=w=>w.k==='team'?0:w.u>0?w.u-1:-1;
function xu3JobGold(w){return w&&w.x===3&&XU[w.k]?xu3Gold(w.k,xu3JobI(w)):0;}
/* the bars a job in the workshop was paid with, never more than its price */
function xu3PaidGold(w){const g=Number(w&&w.g);return Number.isFinite(g)&&g>0?Math.min(Math.round(g),xu3JobGold(w)):0;}
/* a track's name at tier II: its line's, or the track's own */
function xu2Name(n,k){const l=n?xuLine(n,k):'';return l&&XU2[k]?XU2[k].lines[l].n:XU[k].n;}
/* a job in words: "the refit of Envoys’ Kit as Alpine Kit", "Alpine Kit, purple III", "a third team" */
function xu3JobName(w,n){
  if(w.k==='team')return 'a third team';const T=XU3[w.k];if(!T)return 'an upgrade';
  if(!w.u){const L=T.lines[w.ln];return `the refit of ${xu2Name(n,w.k)}${L?' as '+L.n:''}`;}
  const ln=n?xu3Line(n,w.k):'',L=ln&&T.lines[ln];return `${L?L.n:T.n}, ${XU_COL[w.u-1]} III`;
}
/* a finished tier III job written into the record (xuSettle, which deletes the job) */
function xu3Settle(n,w,now){
  const k=w.k;
  if(k==='team'){n.x3=Object.assign({},n.x3||{},{team:1});n.xul={k,u:1,t:w.d,x:3};return;}
  if(!XU3[k])return;
  if(!w.u){if(Object.hasOwn(XU3[k].lines,w.ln)){n.xl3=Object.assign({},n.xl3||{},{[k]:w.ln});n.xul={k,u:0,t:w.d,x:3,ln:w.ln};}}
  else if(xu3Line(n,k,now)){n.x3=Object.assign({},n.x3||{});n.x3[k]=Math.max(n.x3[k]|0,clamp(w.u|0,1,5));n.xul={k,u:n.x3[k],t:w.d,x:3};}
}
/* a tier III job as the save reads it back (the outfitters' NORM hook has checked its k and times) */
function xu3NormJob(w){
  const team=w.k==='team';
  if(team){if(w.u!==1)return null;}
  else if(!XU3[w.k]||!Number.isInteger(w.u)||w.u<0||w.u>5||!w.u&&!Object.hasOwn(XU3[w.k].lines,w.ln))return null;
  const o={k:w.k,u:w.u,s:w.s,d:w.d,x:3};if(!team&&!w.u)o.ln=w.ln;
  const p=paidClean(w.p,xuJobCost(o));if(p)o.p=p;const g=xu3PaidGold({...o,g:w.g});if(g)o.g=g;return o;
}
/* the lines chosen and their blocks, and the third team */
function xu3Norm(n,d){
  if(!d)return;const o={},b={};
  if(d.xl3&&typeof d.xl3==='object'&&!Array.isArray(d.xl3))for(const k of XU3_KEYS){const ln=d.xl3[k];if(typeof ln!=='string'||!Object.hasOwn(XU3[k].lines,ln))continue;o[k]=ln;const v=d.x3&&d.x3[k];if(Number.isInteger(v)&&v>0)b[k]=Math.min(v,5);}
  if(d.x3&&typeof d.x3==='object'&&d.x3.team===1)b.team=1;
  if(Object.keys(o).length)n.xl3=o;if(Object.keys(b).length)n.x3=b;
}
/* what tier III block i of a line adds, and what the line does with b blocks */
function xu3LvText(k,ln,i){
  const b=i+1;
  switch(ln){
    case 'alpine':return b>=5?'a roll up to 2 short is always a find':`a roll 1 short is a find on a ${10*b}% chance`;
    case 'prosp':return `a ${3*b}% chance of a gold bar from every find${b>=3?'; a remarkable find always brings one':''}`;
    case 'engine':return `−3% journey time, ${3*b}% in all from Road Engines`;
    case 'trade':return `${4*b} goods from every expedition home`;
    case 'colony':return `+1 hex of reach${b>=5?', and distances count from your first finds':''}`;
    case 'sea':return `hexes over water count ${10*b}% less`;
    case 'kitchen':return `−3% food, ${3*b}% in all from Field Kitchens${b>=5?'; no oil at all':''}`;
    case 'forage':return `${8*b} food from every expedition home`;
    case 'cur':return `${2*b}% more chance of a curio${b>=5?'; a second curio with each':''}`;
    case 'spec':return b>=5?'a curio already in the Museum fetches a gold bar':`a curio already in the Museum sells for ${25*b} goods`;
    case 'gchart':return `gold deposits show ${6*b} hours before they appear`;
    case 'rival':return ['rival expeditions within your reach on your charts','every rival expedition in the region','when each rival expedition gets back','rivals’ fleeting parties too','+1 on the roll when you race a rival'][i]||'';
    case 'air':return `fleeting parties ${4*b}% faster and ${2*b} ${b===1?'hex':'hexes'} further`;
    case 'twin':return b>=5?'parties rest 5 minutes less, and two can be out at once':`parties rest ${b} ${b===1?'minute':'minutes'} less`;
  }
  return '';
}
function xu3NowText(k,ln,b){
  if(!b)return 'No tier III blocks yet.';
  if(ln==='rival')return `Your charts show ${b>=2?'every rival expedition in the region':'rival expeditions within your reach'}${b>=3?', when each gets back':''}${b>=4?', and rivals’ fleeting parties':''}${b>=5?'; +1 on the roll when you race one':''}.`;
  return cap1(xu3LvText(k,ln,b-1))+'.';
}
/* the bell's words for a finished tier III job, with the land credit a purple or gold block brings */
function xu3DoneText(n,w){
  if(w.k==='team')return 'The outfitters have raised a third team: three expeditions can be out at once.';
  const T=XU3[w.k];if(!T)return `The outfitters have finished work on ${XU[w.k].n}.`;
  const ln=w.ln||xu3Line(n,w.k),L=T.lines[ln];if(!L)return `The outfitters have finished work on ${XU[w.k].n}.`;
  if(!w.u)return `The outfitters have refitted ${xu2Name(n,w.k)} as ${L.n}. Its five tier III blocks can begin.`;
  return `The outfitters have finished ${L.n}, ${XU_COL[w.u-1]} III: ${xu3LvText(w.k,ln,w.u-1)}.${w.u>=4?' And a land credit for the map.':''}`;
}
/* why a track's next tier III job (the refit, its next block, or the third team) cannot go into the workshop now, or '' */
function xu3Why(n,k,now){
  now=now||Date.now();
  if(k==='team'){if(!xpTeamOpen(n))return 'Raise a second team first.';if(xu3Lv(n,'team',now))return 'The third team is raised.';
    const left=XU3_KEYS.filter(q=>!xu3Line(n,q,now)).length;if(left)return `Refit every other upgrade to tier III first: ${left} still to go.`;}
  else{if(!XU3[k])return 'This upgrade has no tier III.';if(!xuLine(n,k,now)||xu2Lv(n,k,now)<5)return 'Fit all five tier II blocks first.';
    if(xu3Line(n,k,now)&&xu3Lv(n,k,now)>=5)return 'Every block is fitted, tier III too.';}
  const w=n.xuw&&n.xuw.d>now?n.xuw:null;if(w)return w.k===k?'This one is in the workshop.':`The workshop is busy with ${xuJobName(w,n)} for ${fmtDur(w.d-now)}.`;
  if(!xuHave(n,XU3_REQ,now))return `Tier III needs ${xuReqText(XU3_REQ)} in one of your cities.`;
  const i=k==='team'?0:xu3Line(n,k,now)?xu3Lv(n,k,now):-1,miss=lacking(xu3Cost(k,i),stockNow(n,now)),g=xu3Gold(k,i),gm=xu3GoldShort(n,g,now);
  if(miss.length||gm)return `You need ${list(miss.concat(gm?[`${gm} gold ${gm===1?'bar':'bars'}`]:[]))} more.`;
  return '';
}
/* the bars still missing for a price of g */
function xu3GoldShort(n,g,now){const h=rareNow(n,'gold',now);return g>0&&h+1e-9<g?Math.ceil(g-h):0;}
/* the refit as a line (ln), the next tier III block (no ln), or the third team (k 'team') */
function xu3Start(k,ln){
  const n0=S.nation,now=Date.now();if(!n0||!(XU3[k]||k==='team'))return;
  const cur=k==='team'?'':xu3Line(n0,k,now);if(k!=='team'&&(ln?(cur||!Object.hasOwn(XU3[k].lines,ln)):!cur))return;
  const why=xu3Why(n0,k,now);if(why){toast(why);return;}
  const n=clone(n0),i=k==='team'?0:ln?-1:xu3Lv(n0,k,now),cost=xu3Cost(k,i),g=xu3Gold(k,i),h=xu3Hours(k,i),st=stockNow(n0,now);
  xuSettle(n,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  if(g>0)rareAdd(n,'gold',-g);
  n.xuw={k,u:k==='team'?1:ln?0:i+1,s:now,d:now+regMs(h*3600e3),p:cost,x:3,g};if(ln)n.xuw.ln=ln;S.xuPick3=null;commit(n);render();
  const ready=` Ready in ${fmtDur(h*3600e3)}.`,paid=` It took ${g} gold ${g===1?'bar':'bars'}.`;
  toast(k==='team'?`The outfitters have started raising a third team.${paid}${ready}`:ln?`The outfitters have started refitting ${xu2Name(n0,k)} as ${XU3[k].lines[ln].n}, tier III.${paid}${ready}`:`The outfitters have started on ${XU3[k].lines[cur].n}, ${XU_COL[i]} III.${paid}${ready}`);
}
/* ── on the card ── */
/* a price in gold bars, as a small gold square beside the materials */
const xu3GoldTag=g=>`<span class="xu-gold" title="${g} gold ${g===1?'bar':'bars'}">${resIco('gold','s')}${g} gold</span>`;
/* "Short of 3 gold", with the way to the nation market (rare-mk, in the gold section) */
function xu3GoldShortHTML(n,g,now){const m=xu3GoldShort(n,g,now);return m?`<span class="ux-short">Short of ${m} gold.<button type="button" class="linkish small" data-act="rare-mk" data-r="gold">Trade for gold</button></span>`:'';}
const xu3ReqNeed=(n,now)=>{const h=xuHave(n,XU3_REQ,now);return h?`<span class="xu-need ok">Needs ${esc(xuReqText(XU3_REQ))}: ${esc(cityLabel(n,h.c))} has one</span>`:`<span class="xu-need no">Needs ${esc(xuReqText(XU3_REQ))}. ${dlReqBtn(n,XU3_REQ)}</span>`;};
/* a track at gold II: its tier III refit and lines, then the line's five blocks */
function xu3Row(n,k,now,w,L,ln,ic){
  const T3=XU3[k];if(!T3)return null;
  const wip=w&&w.k===k&&w.x===3,l3=xu3Line(n,k,now),b3=l3?xu3Lv(n,k,now):0,refit=wip&&!w.u,LN2=XU2[k].lines[ln],L3=l3?T3.lines[l3]:null,why=xu3Why(n,k,now),short=/^You need/.test(why);
  const blocks=l3?Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]}${i<b3?' on':wip&&w.u===i+1?' wip':''}"></i>`).join(''):Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]} on"></i>`).join('');
  const head=`<div class="xu-t"><b>${esc(L3?L3.n:LN2.n)} <span class="tier-b${L3?' tier-b3':''}" role="img" aria-label="Tier ${L3?'III':'II'}" title="${L3?`Tier III: ${esc(LN2.n)} refitted as ${esc(L3.n)}`:`Tier II: ${esc(XU[k].n)} refitted as ${esc(LN2.n)}`}">${L3?'III':'II'}</span></b><span class="ugb xu-blk" role="img" aria-label="${L3?`${b3} of 5 tier III blocks`:'5 of 5 tier II blocks'}">${blocks}</span></div>`;
  const now1=`<p class="xu-now">${esc(xuNowText(n,k,L))} ${esc(xu2NowText(k,ln,5))}${L3&&b3?' '+esc(xu3NowText(k,l3,b3)):''}</p>`;
  const shortH=(c,g)=>short?dlShortHTML(c,stockNow(n,now))+xu3GoldShortHTML(n,g,now):'';
  let body='';
  if(refit){const RL=T3.lines[w.ln];body=`<p class="xu-next">Refitting as ${esc(RL?RL.n:T3.n)}, tier III.</p><div class="xu-f"><span class="xu-need ok">${esc(T3.n)}: its five blocks start when the refit is done</span><span class="xp-pill sm">In the workshop</span></div>`;}
  else if(!L3){const pk=S.xuPick3===k,c=xu3Cost(k,-1),g=xu3Gold(k,-1),soft=why&&!short;
    body=`<p class="xu-next">Tier III: ${esc(T3.n)} · ${esc(costText(c))} + ${xu3GoldTag(g)} · ${XU3_REFIT_H} h · five more blocks follow</p><div class="xu-f">${xu3ReqNeed(n,now)}<button type="button" class="btn xu-btn${soft?' ghost':''}" data-act="xu-refit3" data-k="${k}" aria-expanded="${pk}">${pk?'Not now':'Refit to tier III'}</button></div>`
      +(pk?`<div class="tier-pick xu-pick" id="xu-pick3-${k}" role="group" aria-label="What ${esc(LN2.n)} becomes"><p class="hint">Choose one of two lines; the choice is for good. Its five tier III blocks then follow, each costing three times its tier I block and gold bars (${XU3_GOLD.join(', ')}), and the track keeps everything it does now.${soft?' '+esc(why):''}</p><ul class="tier-l">${Object.entries(T3.lines).map(([lk,LL])=>`<li><b>${esc(LL.n)}</b><span class="hint">${esc(LL.s)}</span><button type="button" class="btn small-btn" data-act="xu-fit3" data-k="${k}" data-ln="${lk}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Refit as ${esc(LL.n)}</button></li>`).join('')}</ul>${shortH(c,g)}</div>`:'');}
  else if(b3<5){const c=xu3Cost(k,b3),g=xu3Gold(k,b3),bw=wip&&w.u===b3+1;
    const btn=bw?'<span class="xp-pill sm">In the workshop</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="xu-up3" data-k="${k}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Upgrade</button>`;
    body=`<p class="xu-next">${esc(cap1(XU_COL[b3]))} III: ${esc(xu3LvText(k,l3,b3))} · ${esc(costText(c))} + ${xu3GoldTag(g)} · ${xu3Hours(k,b3)} h${b3>=3?' · +1 land credit':''}</p><div class="xu-f">${xu3ReqNeed(n,now)}${btn}</div>${shortH(c,g)}`;}
  else body='<p class="xu-next">Every block fitted, tier III too.</p>';
  return `<li class="xu-row xu-t2${L3?' xu-t3':''}${b3>=5?' done':''}" data-k="${k}">${ic}<div class="xu-b">${head}${now1}${body}</div></li>`;
}
/* the second team's row, once some track has reached gold II: the third team ({on, done, body}), or null */
function xu3TeamRow(n,now,w){
  const on=xu3Lv(n,'team',now)>=1;if(on)return {on:true,done:true,body:'<p class="xu-next">Every block fitted, tier III too.</p>'};
  if(!XU3_KEYS.some(k=>xu2Lv(n,k,now)>=5))return null;
  const wip=w&&w.k==='team'&&w.x===3,why=xu3Why(n,'team',now),short=/^You need/.test(why),c=xu3Cost('team',0),g=xu3Gold('team',0),got=XU3_KEYS.filter(q=>xu3Line(n,q,now)).length;
  const need=got>=XU3_KEYS.length?xu3ReqNeed(n,now):`<span class="xu-need no">Needs every other upgrade refitted to tier III: ${got} of ${XU3_KEYS.length}</span>`;
  const btn=wip?'<span class="xp-pill sm">In the workshop</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="xu-up3" data-k="team"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Raise it</button>`;
  return {on:false,done:false,body:`<p class="xu-next">Tier III: ${esc(XU3_TEAM.n.toLowerCase())}, so three expeditions can be out at once · ${esc(costText(c))} + ${xu3GoldTag(g)} · ${XU3_TEAM.h} h</p><div class="xu-f">${need}${btn}</div>${short?dlShortHTML(c,stockNow(n,now))+xu3GoldShortHTML(n,g,now):''}`};
}

/* ── the effects ── */
/* Alpine Kit: whether a roll short of the mark (by short) is a find all the same: up to 2 short at gold III, else 1 short
   on a chance of 10% a block from the expedition's own seed (when it set out, and where to) */
function xuAlpine(e,short){if(!(short>=1)||!(e.al>0))return false;if(e.al>=5)return short<=2;if(short!==1)return false;return hash(`${e.t0}|${e.s}|alpine`)%100<10*e.al;}
/* Prospectors' Kit: a gold bar from a find, on the expedition's own seed; from blue III always from a remarkable one */
function xuProspect(n,e,o,rep){
  const b=x3(n,'gear','prosp');if(!b)return;if(!(o==='great'&&b>=3)&&hash(`${e.t0}|${e.s}|prospect`)%1000>=30*b)return;
  rareAdd(n,'gold',1);rep.notes.push('Prospectors’ Kit: your explorers panned a gold bar on the way home.');
}
/* Trade Caravans and Foragers: what every expedition brings home, whatever it found */
function xuHome(n,now,rep){
  const t=x3(n,'mules','trade'),f=x3(n,'rations','forage');if(!t&&!f)return;const sk=stockNow(n,now);
  if(t)sk.goods=stockLimit(n,'goods',sk.goods+4*t,sk.goods);if(f)sk.food=stockLimit(n,'food',sk.food+8*f,sk.food);
  n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;
  if(t)rep.notes.push(`Trade Caravans: what was left of the stores sold for ${4*t} goods.`);
  if(f)rep.notes.push(`Foragers: your explorers brought home ${8*f} food.`);
}
/* Curators at gold III: with a curio from a first find, a second one the Museum lacks, from a kind of place the nation
   found before (in this region's record), chosen by the expedition's own seed */
function xuCurio2(n,e,rep){
  if(x3(n,'nat','cur')<5||typeof COL_BY_ID==='undefined')return;const have=new Set(n.xcu||[]);
  const ks=[...new Set((n.disc||[]).filter(x=>x&&(x.o==='found'||x.o==='great')&&SITES[x.s]).map(x=>SITES[x.s].k))].filter(k=>!have.has(k)&&SITE_KINDS[k]&&!SITE_KINDS[k].tribe&&COL_BY_ID['xc-'+k]);
  if(!ks.length)return;const k=ks[hash(`${e.t0}|${e.s}|curator`)%ks.length],it=COL_BY_ID['xc-'+k];n.xcu=(n.xcu||[]).concat(k);
  rep.notes.push(`Curators: a second curio for the Museum, ${it.n}, from the ${sitePl(SITE_KINDS[k].n)} you found before.`);
}
/* Specimen Trade: a curio the Museum already has, sold for goods, or at gold III for a gold bar */
function xuSpecimen(n,e,now,rep){
  const b=x3(n,'nat','spec');if(!b)return;
  if(b>=5){rareAdd(n,'gold',1);rep.notes.push('Specimen Trade: the Museum already had this curio, so a foreign museum paid a gold bar for it.');return;}
  const v=25*b,sk=stockNow(n,now);sk.goods=stockLimit(n,'goods',sk.goods+v,sk.goods);n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;
  rep.notes.push(`Specimen Trade: the Museum already had this curio, so it was sold to a foreign museum for ${v} goods.`);
}
/* Colonial Depots at gold III: the places the nation discovered first, as base camps distances also count from */
function xu3Camps(n){if(x3(n,'depots','colony')<5)return [];const out=new Set();for(const e of (n&&n.disc)||[])if(e&&e.f&&SITES[e.s])out.add(SITES[e.s].c);return [...out].sort((a,b)=>a-b);}
/* distances from the nation's land (base: its distance map, 0 on its own hexes and its allies' with Allied Depots at gold
   II) and the base camps, a hex over water costing 1 − sea/10 (Sea Depots): Dial's buckets on tenths of a hex. A cell
   keeps base's distance where that is shorter */
function xu3Field(base,camps,sea){
  const N=MAP.N,W=10,ww=W-sea,INF=0x3fffffff,dist=new Int32Array(N).fill(INF),B=Array.from({length:W+1},()=>[]);let left=0;
  for(let c=0;c<N;c++)if(base[c]===0){dist[c]=0;B[0].push(c);left++;}
  for(const c of camps)if(c>=0&&c<N&&dist[c]){dist[c]=0;B[0].push(c);left++;}
  for(let cur=0;left>0;cur++){const q=B[cur%(W+1)];
    while(q.length){const c=q.pop();left--;if(dist[c]!==cur)continue;
      for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j<0)continue;const nd=cur+(MAP.T[j]<2?ww:W);if(nd<dist[j]){dist[j]=nd;B[nd%(W+1)].push(j);left++;}}}}
  const out=new Int16Array(N);
  for(let c=0;c<N;c++){const v=dist[c]>=INF?-1:Math.round(dist[c]/W),b=base[c];out[c]=b>=0&&(v<0||b<v)?b:v;}
  return out;
}
let XU3D={T:null,k:'',base:null,d:null};
xuFlDist=(f=>function(n,T,mi){
  const base=f.apply(this,arguments),sea=x3(n,'depots','sea'),camps=xu3Camps(n);if(!sea&&!camps.length)return base;
  const key=mi+'|'+sea+'|'+camps.join(',');if(XU3D.T===T&&XU3D.k===key&&XU3D.base===base&&XU3D.d)return XU3D.d;
  const d=xu3Field(base,camps,sea);XU3D={T,k:key,base,d};return d;
})(xuFlDist);
xuDist=(f=>function(n,T,mi,cell){
  const d=f.apply(this,arguments);if(!x3(n,'depots','sea')&&x3(n,'depots','colony')<5)return d;
  try{const v=xuFlDist(n,T,mi)[cell];return v>=0&&v<d?v:d;}catch(e){return d;}
})(xuDist);
/* Prospectors' Charts: the deposits about to appear within the forecast, soonest first ({…deposit, a: when}) */
function xu3GoldSoon(n,t){
  const b=x3(n,'maps','gchart');if(!b)return [];const ms=6*3600e3*b,out=[];
  for(let k=0;k<GD_N;k++){const d=gdLaneAt(k,t);let at;if(d){if(d.e-t>ms)continue;at=d.e;}else{at=gdStart(k);if(!(at>t&&at-t<=ms))continue;}
    const nx=gdLaneAt(k,at);if(nx&&nx.a>t&&MAP.T[nx.c]>=2)out.push(nx);}
  return out.sort((a,b)=>a.a-b.a);
}
function xu3SoonAt(cell,t){try{return xu3GoldSoon(S.nation,t).find(d=>d.c===cell)||null;}catch(e){return null;}}
/* on the map: the coming deposits as a dashed outline of the gold bar, where the bar will be */
function xu3GoldGlyphs(M){
  const n=S.nation;if(!n||n.npc)return;let L;try{L=xu3GoldSoon(n,Date.now());}catch(e){return;}if(!L.length)return;
  const {g,s,ox,oy,w,h}=M,hx=HEX_W*s,W=clamp(hx*0.55,GD_PX,24),k=W/9.4,dx=hx>=24?hx*0.24:0,dy=hx>=24?hx*0.2:0;
  for(const d of L){const x=MAP.cx[d.c]*s+ox+dx,y=MAP.cy[d.c]*s+oy+dy;if(x<-W||y<-W||x>w+W||y>h+W)continue;
    g.save();g.translate(x,y);g.scale(k,k);
    g.beginPath();g.arc(0,0.4,6.8,0,Math.PI*2);g.fillStyle='rgba(255,206,64,.14)';g.fill();
    g.beginPath();g.moveTo(-4.7,2.6);g.lineTo(4.7,2.6);g.lineTo(3.1,-1.7);g.lineTo(-3.1,-1.7);g.closePath();g.fillStyle='rgba(217,165,20,.3)';g.fill();
    g.setLineDash([1.5,1.1]);g.strokeStyle='#7a5606';g.lineWidth=1.1/k;g.lineJoin='round';g.stroke();g.restore();}
}
MAP_LAYERS.push({stage:'screen',kinds:['main','visit','found'],draw:xu3GoldGlyphs});
MAP_TIP.push(({kind,cell})=>{if(cell<0||kind==='mini')return '';const now=Date.now(),d=xu3SoonAt(cell,now);return d?`Gold deposit in ${fmtDur(d.a-now)} (Prospectors’ Charts)`:'';});
inspectFacts=(f=>function(T,cell,noHead){const h=f.apply(this,arguments);try{const now=Date.now(),d=xu3SoonAt(cell,now);if(d)return h.replace(/<\/dl>$/,`<div><dt>Gold to come</dt><dd>${esc(`Prospectors’ Charts: a gold deposit appears here in ${fmtDur(d.a-now)}, and lasts ${fmtDur(d.e-d.a)}.`)}</dd></div></dl>`);}catch(e){}return h;})(inspectFacts);
/* and on gold's own card (the gold section's goldBd, wrapped before it is handed to RARE_FN) */
goldBd=(f=>function(n,now){const h=f.apply(this,arguments);try{const L=xu3GoldSoon(n,now);if(!x3(n,'maps','gchart'))return h;
  return h+`<h3 class="rbd-sec">Prospectors’ Charts</h3>${L.length?`<table class="rbd-t">${L.map(d=>`<tr><td>${esc(cap1(terrName(d.c).toLowerCase()))} on ${esc(landName(d.c))}</td><td>in ${esc(fmtDur(d.a-now))}</td></tr>`).join('')}</table>`:`<p class="rbd-note">No new deposit appears in the next ${6*x3(n,'maps','gchart')} hours.</p>`}`;}catch(e){return h;}})(goldBd);
/* Rival Charts: other nations' expeditions (n.xb, in the shared half) and, from purple III, their fleeting parties */
function xu3Rivals(n,now){
  const b=x3(n,'maps','rival');if(!b)return [];const T=territory(),mi=T.byId[myId()],rg=expRange(n),me=myId(),out=[];
  for(const [id,d] of tradeDocs()){if(id===me||!d)continue;const nm=String(d.name||'Another nation');
    for(const x of [].concat(d.xb||[])){if(!x||!Number.isInteger(x.s)||!SITES[x.s]||!Number.isFinite(x.t)||x.t<=now)continue;
      if(b<2){if(mi===undefined)continue;let dd;try{dd=xuDist(n,T,mi,SITES[x.s].c);}catch(e){continue;}if(!(dd<=rg))continue;}
      out.push({id,nm,t:x.t,si:x.s});}
    if(b>=4)for(const e of [].concat(d.fl||[])){if(!e||e.hb!=null||typeof e.k!=='string'||!(e.a>now))continue;const s=flByKey(e.k);if(s)out.push({id,nm,t:e.a,fl:s});}}
  return out.sort((a,b)=>a.t-b.t||(a.nm<b.nm?-1:1));
}
function xpRivalCharts(n,now){
  const b=x3(n,'maps','rival');if(!b)return '';let R=[];try{R=xu3Rivals(n,now);}catch(e){R=[];}
  const mine=new Set([n.exp,n.exp2,n.exp3].filter(Boolean).map(e=>e.s)),open=S.rcOpen!=null?S.rcOpen:!navNarrow();
  const rows=R.slice(0,12).map(r=>{const when=b>=3?` · ${r.fl?'arrives':'back'} in <b data-live="exp" data-t="${r.t}">${fmtDur(r.t-now)}</b>`:'';
    if(r.fl)return `<li class="xp-rc-r"><b>${esc(r.nm)}</b>’s party is bound for ${esc(flKindOf(r.fl).a)} ${esc(placePhrase(r.fl.c))}${when}</li>`;
    return `<li class="xp-rc-r${mine.has(r.si)?' race':''}"><b>${esc(r.nm)}</b>’s expedition is bound for ${esc(xpThe(r.si))}${when}${mine.has(r.si)?` ${xpPill(b>=5?'You are racing it: +1 on your roll':'Your team is bound there too','warn sm')}`:''}</li>`;}).join('');
  return `<details class="xu xp-rc" id="xp-rc"${open?' open':''}><summary><span class="eyebrow">Rival Charts</span><span class="xp-ot">${R.length?`${R.length} in the field`:'Nobody in the field'}</span></summary>
    <p class="xu-intro">${esc(xu3NowText('maps','rival',b))}</p>${rows?`<ul class="xp-rc-l">${rows}</ul>${R.length>12?`<p class="hint">And ${R.length-12} more.</p>`:''}`:`<p class="hint">No other nation has ${b>=4?'an expedition or a party':'an expedition'} out${b<2?' to a place within your reach':''} just now.</p>`}</details>`;
}
document.addEventListener('toggle',e=>{const el=e.target;if(el&&el.id==='xp-rc')S.rcOpen=el.open;},true);
/* Rival Charts at gold III, and the Alpine Kit's stamp: on an expedition's roll */
EXP_MODS.push((n,si,T)=>{
  if(!n||!(si>=0)||x3(n,'maps','rival')<5)return [];const now=Date.now();
  return xpRivals(si,now).some(r=>r.t>now)?[['racing a rival (rival charts)',1]]:[];
});
/* Twin Parties at gold III: the party card says how the second party stands */
flPartyCard=(f=>function(n,t){
  const r=f.apply(this,arguments);
  try{if(!r||!r.html||flSlots(n)<2||S.flRolling||S.flShow)return r;
    const out=flParties(n).filter(e=>e.a>t),bz=flBusy(n,t);let x='';
    if(out.length>=2){const e=out[1],s=flByKey(e.k);x=`<b>The second party</b> is bound for ${esc(s?flKindOf(s).a:'a fleeting find')}, arriving in <b data-live="exp" data-t="${e.a}">${fmtDur(e.a-t)}</b>.`;}
    else if(bz.length===1)x='<b>Twin Parties:</b> a second party is packed and can set out now.';
    else if(bz.length>=2)x=`<b>Twin Parties:</b> both parties are resting. The next can set out in <b data-live="exp" data-t="${bz[0]}">${fmtDur(bz[0]-t)}</b>.`;
    if(!x)return r;return Object.assign({},r,{html:r.html.replace('<div class="xp-pills xp-foot">',`<p class="xp-t2-x xp-fl2">${x}</p><div class="xp-pills xp-foot">`)});}catch(e){return r;}
})(flPartyCard);
/* the daily desk may ask for a tier III job too */
xuDeskOk=(f=>function(n){if(f.apply(this,arguments))return true;try{const now=Date.now();if(n.xuw&&n.xuw.d>now||!xuHave(n,XU3_REQ,now))return false;return XU3_KEYS.some(k=>xu2Lv(n,k,now)>=5&&!(xu3Line(n,k,now)&&xu3Lv(n,k,now)>=5));}catch(e){return false;}})(xuDeskOk);
/* achievements */
achDef('exp','exp-kit3','g','The Gilded Kit','Take an upgrade at the outfitters to gold III.',1,x=>achYes(XU3_KEYS.some(k=>xu3Lv(x.n,k)>=5)),{fm:'bool'});
achDef('exp','exp-kit3-all','p','Kitted in Gold',`Take all ${XU3_KEYS.length} upgrades at the outfitters to gold III.`,XU3_KEYS.length,x=>XU3_KEYS.filter(k=>xu3Lv(x.n,k)>=5).length);
/* How to play: tier III, after tier II */
{const h=HELP_EXT.find(x=>x.k==='outfitters');if(h){const f=h.body;h.body=n=>f(n)+`<p><b>Tier III.</b> A track with all five tier II blocks can be refitted to tier III, in one of two lines, once your nation has ${esc(xuReqText(XU3_REQ))}. The choice is for good. Tier III is the first to cost <b>gold bars</b>: ${XU3_REFIT_GOLD} for the refit, then ${esc(list(XU3_GOLD.map(String)))} for its five blocks (grey III to gold III), ${XU3_REFIT_GOLD+XU3_GOLD.reduce((a,v)=>a+v,0)} a track. It also costs materials (${XU3_REFIT_MUL} times the track’s base for the refit, ${XU3_UG} times a tier I block for each block) and time (${XU3_REFIT_H} hours for the refit, twice a tier I block’s for each block). Cancel a job and its gold comes back with its materials. Purple III and gold III are a land credit each, ${XU_CR_MAX} from the outfitters in all. The lines: ${esc(XU3_KEYS.map(k=>XU2[k].n+' becomes '+XU3[k].n+' ('+Object.values(XU3[k].lines).map(L=>L.n).join(' or ')+')').join('; '))}.</p>
<p><b>A third team.</b> Once every other track is refitted to tier III, a nation with a second team can raise a third, so three expeditions can be out at once: ${XU3_TEAM.gold} gold bars, ${esc(costText(xu3Cost('team',0)))} and ${XU3_TEAM.h} hours.</p>`;}}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.XU3={XU3,XU3_KEYS,XU3_GOLD,XU3_REFIT_GOLD,XU3_TEAM,XU_CR_MAX,xu3Line,xu3Lv,x3,xu3Cost,xu3Gold,xu3Hours,xu3Why,xu3Start,xuSettle,xuCredits,xuJobCost,xuJobName,xu3GoldSoon,xu3Rivals,xuFlDist,xuDist,flSlots,flBusy,flPlan,flRange,expFree,expPlan,expOdds,expOutcome,xpTeam3Open,rareNow,xpOutfitters,territory,myId,SITES,MAP,stockNow,xuCurio,xuParty,xuTimeK,xuReach,xuResK};}catch(e){}

/* ───────── Round 11, K: city populations, and building blocks that grow with them ─────────
   Every city has its own population. A nation's cities hold its urban share (the almanac's “living in
   towns and cities”) and the countryside holds the rest. The holder's capital takes the largest part;
   other cities share the remainder by weight: the land and yields of their district, their completed
   buildings, a coast or a river, and their age. Shares are worked out per cityState, set of records and
   minute (cpState), so every viewer gets the same figures; a city's population is its share times its
   holder's population. Computer-run nations' cities follow the same rule.
   Building blocks grow with a city's own population on an exponential scale: every block needs 1.45 times
   the people of the one before (BLK_NEED; 1.6 until 2026-11-11), up to 25. A capital always has at least 6
   and any other city 4. Rare issues add permanent bonuses through the `blk` effect (n.blk, for every city
   and for the capital, each between −4 and +8). Milestones add more (blkMs): the city's age, its buildings
   upgraded to gold, gold Housing Estates, its titles, and for the capital the edicts its nation has decided.
   A city with more buildings than blocks keeps them all and builds nothing new until it has room again.
   Computer-run cities get blocks by the population rule, for display. */
const BLK_MAX=25,BLK_LO=-4,BLK_HI=8,BLK_R=1.45,BLK_CAP0=6,BLK_CITY0=4;
/* BLK_NEED[b]: the people (millions) a city needs for b blocks on the curve, 2 significant figures */
const BLK_NEED=[0];for(let b=1;b<=BLK_MAX;b++)BLK_NEED.push(+(2*Math.pow(BLK_R,b-6)).toPrecision(2));
function blkCurve(pop){let b=0;while(b<BLK_MAX&&pop>=BLK_NEED[b+1]-1e-9)b++;return b;}
function blkBase(pop,cap){return Math.max(cap?BLK_CAP0:BLK_CITY0,blkCurve(pop));}
function blkBonus(n){const b=n&&n.blk,v=k=>b&&typeof b==='object'?clamp(Math.round(+b[k]||0),BLK_LO,BLK_HI):0;return {all:v('all'),cap:v('cap')};}

/* ── milestone blocks (2026-11-11), on top of the curve and the edicts' bonus, all within BLK_MAX. Worked out from the
   records each time, so the only thing saved is a city's title (record field ti, 1–3, which only ever goes up):
   - age: +1 when a city has stood 5, 15 and 45 years (10, 30 and 90 days); a capital counts from its nation's founding,
     unless its government moved there (capMoves): then from its own
   - gold: +1 for every 3 of its buildings upgraded to gold, at most +2
   - high-rise flats: +1 while its Housing Estates are upgraded to gold
   - titles: Village, Small Town, Town, City, Great City, Metropolis, Megalopolis and World City, +1 each but the last (a
     World City has all 25 blocks built already), earned by a save that finds a finished building on every block, and at
     least 4, 5, 6, 8, 10, 15, 20 or 25 of them (blkTiDue and the commit hook after it)
   - edicts, for the capital only: +1 at 250, 500, 1,000 and 2,000 edicts decided
   Computer-run cities, which have no records, get none. ── */
const BLK_AGE=[5,15,45],BLK_GOLD=3,BLK_GOLD_MAX=2,BLK_DEC=[250,500,1000,2000];
/* the titles, smallest first. Village, Small Town, City, Megalopolis and World City joined Town, Great City and Metropolis
   on 11 December 2026 (the owner: "white for village, grey for small town, green for city, blue for megalopolis and purple
   for World city"; bronze, teal and cyan for the three between are this build's). at: the buildings it needs; b: the
   blocks it gives (a World City has all 25 already); c: the colour of the city's border and title chip (.ti-<c>).
   A record keeps its step on this ladder as tl (1 to 8). Records from before keep ti (1 to 3: Town, Great City,
   Metropolis), which every title still writes for pages on an older build, and which blkTi reads as the step it stands
   for: a Town of before is a Village and a Small Town too. An older page drops tl, and keeps ti, so a city loses only
   the new steps there, and earns them again, one a save, as its buildings still stand on every block. */
const BLK_TI=[{n:'Village',at:4,b:1,c:'white'},{n:'Small Town',at:5,b:1,c:'grey'},{n:'Town',at:6,b:1,c:'bronze'},{n:'City',at:8,b:1,c:'green'},{n:'Great City',at:10,b:1,c:'teal'},{n:'Metropolis',at:15,b:1,c:'cyan'},{n:'Megalopolis',at:20,b:1,c:'blue'},{n:'World City',at:25,b:0,c:'purple'}];
/* a city record's title: its step on the ladder, 0 (none) to 8, the higher of tl and what ti stands for (literals, so
   this reads a record before BLK_TI is set) */
const blkTi=rec=>{if(!rec)return 0;const l=Number.isInteger(rec.tl)&&rec.tl>0?Math.min(8,rec.tl):0,o=Number.isInteger(rec.ti)&&rec.ti>0?[0,3,5,6][Math.min(3,rec.ti)]:0;return Math.max(l,o);};
/* the old field for a step: how many of Town, Great City and Metropolis it holds */
const blkTiOld=l=>l>=6?3:l>=5?2:l>=3?1:0;
/* the blocks the titles up to step l give */
const blkTiB=l=>BLK_TI.slice(0,l).reduce((s,t)=>s+t.b,0);
/* a title's step, by its name: the achievements and the tests read the ladder this way */
const blkTiAt=nm=>BLK_TI.findIndex(t=>t.n===nm)+1;
/* when a city was founded: its record's t, or its nation's founding for a capital (one it did not move to) and for a
   record without one */
function blkBorn(ct){
  const r=ct&&ct.rec,f=ct&&ct.fn&&Number.isFinite(ct.fn.founded)?ct.fn.founded:0;if(!r)return 0;
  return ct.cap&&!capMoves(ct.fn).length||!(r.t>0)?f||r.t||0:r.t;
}
/* one city's milestones: v, the blocks they add; for each kind, g the blocks it gives, have the figure it counts and
   nx the next step (a time for age, a count for gold and edicts, a title) */
function blkMs(ct,doc,now){
  now=now||Date.now();const o={v:0,age:null,gold:null,high:null,ti:null,dec:null};if(!ct||ct.npc||!ct.rec)return o;
  const t0=blkBorn(ct);
  if(t0>0){const y=Math.max(0,(now-t0)/YEAR_MS),g=BLK_AGE.filter(a=>y>=a).length;o.age={g,have:y,nx:g<BLK_AGE.length?t0+BLK_AGE[g]*YEAR_MS:null};}
  const ug=ct.ug||{},done=ct.done||[],gold=done.filter(k=>ug[k]>=5||!!(ct.tr&&ct.tr[k])).length,gg=Math.min(BLK_GOLD_MAX,Math.floor(gold/BLK_GOLD));
  o.gold={g:gg,have:gold,nx:gg<BLK_GOLD_MAX?(gg+1)*BLK_GOLD:null};
  const hs=done.includes('housing'),hq=!!(ct.tr&&ct.tr.housing),tw=hq&&typeof ct2LineOf==='function'&&ct2LineOf(ct,'housing')==='tower'?Math.max(1,(ct.tr.housing.t|0)-1):0;
  o.high={g:hs&&(hq||ug.housing>=5)?1+(tw?tw+(ug.housing>=5?1:0):0):0,have:hs?(hq?5:ug.housing||0):-1};if(tw){o.high.tw=tw;o.high.g2=ug.housing||0;}
  const ti=blkTi(ct.rec);o.ti={g:blkTiB(ti),have:ti,nx:ti<BLK_TI.length?BLK_TI[ti]:null};
  if(ct.cap){const d=doc?decisions(doc):0,g=BLK_DEC.filter(a=>d>=a).length;o.dec={g,have:d,nx:g<BLK_DEC.length?BLK_DEC[g]:null};}
  for(const k of ['age','gold','high','ti','dec'])if(o[k])o.v+=o[k].g;
  return o;
}
/* what the milestones have given, in a few words each: '5 years standing', 'the title Town' */
function blkMsGot(ms){
  const out=[];if(!ms)return out;
  if(ms.age&&ms.age.g)out.push(`${BLK_AGE[ms.age.g-1]} years standing`);
  if(ms.gold&&ms.gold.g)out.push(`${ms.gold.g*BLK_GOLD} buildings in gold`);
  if(ms.high&&ms.high.g)out.push(ms.high.tw?'towers':'high-rise flats');
  if(ms.ti&&ms.ti.g)out.push(ms.ti.have===1?`the title ${BLK_TI[0].n}`:`the titles up to ${BLK_TI[ms.ti.have-1].n}`);
  if(ms.dec&&ms.dec.g)out.push(`${fmt0(BLK_DEC[ms.dec.g-1])} edicts decided`);
  return out;
}
const blkYrDays=y=>Math.round(y*YEAR_MS/DAY);
/* every milestone with how far the city has come, for the details under its blocks: [text, blocks given, at most] */
function blkMsRows(ct,ms){
  const rows=[],nm=ct.nm,n=v=>v===1?'one':String(v);
  if(ms.age){const a=ms.age,y=Math.floor(a.have);rows.push([`Age: +1 at ${list(BLK_AGE.map(String))} years (${list(BLK_AGE.map(v=>String(blkYrDays(v))))} days). ${nm} is ${y} ${y===1?'year':'years'} old${a.nx?`; the next block comes on ${fmtDate(a.nx)}`:''}.`,a.g,BLK_AGE.length]);}
  if(ms.gold){const g=ms.gold;rows.push([`Buildings in gold: +1 for every ${BLK_GOLD} upgraded to gold, up to +${BLK_GOLD_MAX}. ${g.have?`${cap1(n(g.have))} so far`:'None yet'}${g.nx?`; the next block comes at ${g.nx} in gold`:''}.`,g.g,BLK_GOLD_MAX]);}
  if(ms.high){const h=ms.high;rows.push(h.tw>1?[`High-rise flats and towers: +1 for the Housing Estates upgraded to gold, +1 for each tier of the towers past the first, and +1 more when they reach gold ${TIER_ROMAN[h.tw+1]}. ${h.g>=h.tw+2?'Done.':`${h.g2} of 5 tier ${TIER_ROMAN[h.tw+1]} upgrades so far.`}`,h.g,h.tw+2]:h.tw?[`High-rise flats and towers: +1 for the Housing Estates upgraded to gold, +1 for the Tower Estate, and +1 more when it reaches gold II. ${h.g>=3?'Done.':`${h.g2} of 5 tier II upgrades so far.`}`,h.g,3]:[`High-rise flats: +1 while the Housing Estates here are upgraded to gold. ${h.have<0?'No Housing Estates yet.':h.g?'Done.':`${h.have?`${h.have} of 5 upgrades so far`:'Not upgraded yet'}.`}`,h.g,1]);}
  if(ms.ti){const t=ms.ti,L=BLK_TI[BLK_TI.length-1];rows.push([`Titles: ${list(BLK_TI.map(q=>q.n))}, +1 each but ${L.n}, which needs all ${BLK_MAX} blocks built. A city earns the next when a finished building stands on every block, with at least ${list(BLK_TI.map(q=>String(q.at)))} buildings. ${t.have?`${nm} is a ${BLK_TI[t.have-1].n}. `:''}${t.nx?`Next: ${t.nx.n}, with at least ${t.nx.at} buildings.`:`${nm} holds every title.`}`,t.g,blkTiB(BLK_TI.length)]);}
  if(ms.dec){const d=ms.dec;rows.push([`Edicts decided, for the capital: +1 at ${list(BLK_DEC.map(v=>fmt0(v)))}. ${fmt0(d.have)} so far.`,d.g,BLK_DEC.length]);}
  return rows;
}

/* a city population, in millions, in words: 842,000, 3.2 million, 1.4 billion */
function cpFmt(v){
  v=Math.max(0,+v||0);
  if(v<0.0095)return fmt0(Math.round(v*1e4)*100);
  if(v<0.9995)return fmt0(Math.round(v*1e3)*1000);
  const d=(x,u)=>x.toFixed(1).replace(/\.0$/,'')+' '+u;
  if(v<99.95)return d(v,'million');if(v<999.5)return Math.round(v)+' million';
  if(v<99950)return d(v/1000,'billion');if(v<999500)return Math.round(v/1000)+' billion';
  return (v/1e6).toFixed(2).replace(/\.?0+$/,'')+' trillion';
}

/* ── the weight of one city ── */
const CP_BLD={housing:0.4,harbour:0.3,market:0.25,university:0.22,hospital:0.18,theatre:0.12,factory:0.15,rail:0.22,airport:0.25,stadium:0.1,power:0.12,
  exchange:0.2,freeport:0.2,vfarm:0.3,hyperloop:0.35,arcology:0.8,orbital:0.6,elevator:0.5,spaceport:0.2,library:0.2,colossus:0.2,cathedral:0.15,palace:0.15,parliament:0.15,monastery:0.1};
function cpBld(k){const B=BUILDINGS[k];if(!B)return 0;if(k in CP_BLD)return CP_BLD[k];return (B.w?0.15:0.08)+(B.growth||0)*3+(B.prosper||0)*4+(B.room?Math.min(0.6,Math.log10(1+B.room)*0.15):0);}
/* o: {cells, y (yield score), blds, coast, river, age (game years; null for an old city), jit} */
function cpW(o){
  const land=0.5+0.025*Math.min(19,o.cells||0)+0.006*Math.min(120,o.y||0),b=1+(o.blds||[]).reduce((s,k)=>s+cpBld(k),0);
  const age=o.age==null?1:0.4+0.6*Math.min(1,Math.sqrt(Math.max(0,o.age)/8));
  return land*b*(o.coast?1.2:1)*(o.river?1.12:1)*age*(o.jit||1);
}
function cpIn(ct,now,old){
  let y=0;for(const c of ct.popDist||ct.dist)y+=CELL_RES.food[c]*0.4+CELL_RES.timber[c]+CELL_RES.iron[c]*1.6+CELL_RES.oil[c]*2.5;
  let age=null;
  if(!old&&!ct.npc){const r=(ct.fn&&Array.isArray(ct.fn.cities)?ct.fn.cities:[]).find(q=>q.id===ct.id);age=r&&r.t?Math.max(0,now-r.t)/YEAR_MS:1;}
  let river=false;try{river=typeof riverOf==='function'&&!!riverOf(ct.c);}catch(e){}
  return {cells:(ct.popDist||ct.dist).length,y,blds:ct.done,coast:isCoastal(ct.c),river,age,jit:0.95+(hash(ct.fid+':'+ct.c)%11)/100};
}
/* the share of a nation living in towns and cities: the almanac's own formula (with J's fading bonuses, where present, as the almanac sees them) */
function cpUrban(n,cities,id){let s=(n&&n.s)||{};if(id&&typeof flStatsOf==='function')try{s=flStatsOf(id,n)||s;}catch(e){}const p=pol(n),v=(k,d)=>typeof s[k]==='number'?s[k]:d;return clamp(30+Math.max(1,cities)*5+v('wealth',45)*0.25+v('sci',40)*0.1-(p.rewilding?3:0),15,96);}

/* ── every city's share of its holder's people, memoised per cityState, records and minute ── */
let cpM={T:null,v:null,b:-1,t:-1e9,docs:[],by:new Map(),nat:new Map()};
const cpKey=ct=>ct.fid+':'+ct.c;
/* the main territory for calls that pass none, reused while the records are unchanged (for 40 ms at most) */
let cpTC={t:-1e9,T:null,n:null,w:null};
function cpTerr(){const t=performance.now();if(!cpTC.T||cpTC.n!==S.nation||cpTC.w!==S.world||t-cpTC.t>40)cpTC={t,T:territory(),n:S.nation,w:S.world};return cpTC.T;}
/* The same territory, minute and records keep the shares as they are, without drawing every city of the region again
   (cityState): outside a page's pass (an idle moment, a timer) each call drew them afresh, so a loop over a nation's
   cities (the Flock teaser's weights, fkCityW) drew the region once per city, minutes on a large nation (29 Nov 2026).
   The 40 ms count from the end of the work, not its start */
function cpState(T){
  T=T||cpTerr();const t=performance.now();
  if(cpM.T===T&&t-cpM.t<40)return cpM;
  const b=Math.floor(Date.now()/60000),docs=T.list.map(x=>x.n);
  if(cpM.T===T&&cpM.b===b&&cpM.docs.length===docs.length&&docs.every((d,i)=>d===cpM.docs[i])){cpM.t=performance.now();return cpM;}
  const CS=cityState(T);
  const now=b*60000,by=new Map(),nat=new Map(),groups=new Map();
  for(const ct of CS.all){if(!ct.active||!(ct.hi>=0))continue;let g=groups.get(ct.hi);if(!g)groups.set(ct.hi,g=[]);g.push(ct);}
  for(const [hi,list] of groups){
    const x=T.list[hi];if(!x)continue;
    const urb=cpUrban(x.n,list.length,x.id)/100,ws=[];let own=null,sum=0,mx=0;
    for(const ct of list){const mine=ct.cap&&ct.fid===x.id,w=cpW(cpIn(ct,now,mine))*(ct.cap&&!mine?1.3:1),q={ct,w};if(mine)own=q;else{ws.push(q);sum+=w;if(w>mx)mx=w;}}
    if(own){own.w=Math.max(1.5*own.w+0.3*sum,1.15*mx);ws.push(own);}
    const tot=sum+(own?own.w:0)||1;
    for(const q of ws)by.set(cpKey(q.ct),{sh:urb*q.w/tot,hi,cap:q===own});
    nat.set(hi,{urban:urb*100,cities:list.length,cap:own?urb*own.w/tot:null});
  }
  cpM={T,v:CS,b,t:performance.now(),docs,by,nat};return cpM;
}
/* a city's population in millions (0 for a city that lies empty) */
function cpPop(ct,T){const M=cpState(T),e=ct&&M.by.get(cpKey(ct));if(!e)return 0;const x=M.T.list[e.hi];return x&&isFinite(x.pop)?e.sh*x.pop:0;}
/* a nation's capital, for the skylines: its own population, or a share of the nation where it is no city */
let cpCM={t:-1e9,m:new Map()};
function cpCapPop(x){
  const t=performance.now();if(t-cpCM.t>40)cpCM={t,m:new Map()};
  let v=cpCM.m.get(x.id);if(v!==undefined)return v;
  const M=cpM.T&&t-cpM.t<40?cpM:cpState(),e=M.by.get(x.id+':'+x.cap),h=e&&M.T.list[e.hi];
  v=h?e.sh*h.pop:(typeof x.pop==='number'?x.pop*cpUrban(x.n,1)/100:NaN);
  cpCM.m.set(x.id,v);return v;
}
/* the almanac: the capital's share, and the cities by size */
function cpCapShare(id,def){try{const T=territory(),i=T.byId[id],e=i===undefined?null:cpState(T).nat.get(i);return e&&e.cap!=null?e.cap:def;}catch(e){return def;}}
function cpAlmanac(A){
  try{const T=territory(),i=T.byId[A.x.id];if(i===undefined)return null;const M=cpState(T),out=[];
    for(const ct of M.v.all){const e=M.by.get(cpKey(ct));if(!e||e.hi!==i)continue;out.push([e.cap?(A.n.capital||ct.nm)+' (capital)':ct.nm,e.sh*A.people]);}
    return out.length?out.sort((a,b)=>b[1]-a[1]):null;}catch(e){return null;}
}
/* the holder's own capital first, then by population; empty cities last */
function cpSorted(cs,T){const M=cpState(T),k=ct=>{const e=M.by.get(cpKey(ct));return e?(e.cap?2:1):0;};return cs.slice().sort((a,b)=>k(b)-k(a)||cpPop(b,T)-cpPop(a,T));}

/* ── building blocks ── */
/* the founder's record as it is now (cityState keeps the record it was built from) */
function cpDoc(ct,T){const M=cpState(T),i=M.T.byId[ct.fid],x=i===undefined?null:M.T.list[i];return x?x.n:ct.fn;}
function blkOf(ct,T){
  const pop=cpPop(ct,T),cap=!!ct.cap,base=blkBase(pop,cap),doc=cpDoc(ct,T),bo=blkBonus(doc),add=bo.all+(cap?bo.cap:0),ms=blkMs(ct,doc),n=clamp(base+add+ms.v,1,BLK_MAX);
  return {n,base,add,ms,pop,cap,bo,next:n<BLK_MAX&&base<BLK_MAX?BLK_NEED[base+1]:null};
}
function blkUsed(ct){return ct.done.length+ct.prog.length;}
function blkFullText(ct,busy,T){
  const b=blkOf(ct,T),u=blkUsed(ct);
  if(u>b.n)return `${ct.nm}: ${u} of ${b.n} blocks used. There is no room to build until the city grows.`;
  return `All ${b.n} blocks in ${ct.nm} are in use${busy?', counting the queue':''}. Demolish a building to make room${b.next?`, or wait for the city to grow: the next block comes at ${cpFmt(b.next)} people`:''}.`;
}
function blkFullHtml(ct,busy){
  const b=blkOf(ct),u=blkUsed(ct);
  return u>b.n?`<p class="err">${u} of ${b.n} blocks used: no room to build until the city grows.</p>`:`<p class="err">${esc(blkFullText(ct,busy))}</p>`;
}
function blkProblem(ct){const b=blkOf(ct),u=blkUsed(ct);return u>=b.n?{k:'room',t:u>b.n?`${u} of ${b.n} blocks used: no room to build until the city grows.`:`All ${b.n} blocks are in use.`}:null;}
function blkFreeRow(k){return k>0?`<li class="bld bld-free"><span class="b-ic b-ic-free" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" focusable="false"><path d="M12 7v10M7 12h10"/></svg></span><div class="bld-m"><p class="bld-n">${k===1?'One empty block':k+' empty blocks'}</p></div></li>`:'';}
/* where a city's bonus blocks came from: the issues that gave them */
function blkSrc(n,cap){
  const b=blkBonus(n),tot=b.all+(cap?b.cap:0);if(!tot)return [];
  const h=(n&&n.blk&&Array.isArray(n.blk.h))?n.blk.h:[],out=[],sg=v=>(v>0?'+':'−')+Math.abs(v);let sum=0;
  for(const e of h.slice().reverse()){const v=(e.a||0)+(cap?(e.c||0):0);if(!v)continue;sum+=v;const is=ISSUE_BY_ID[e.i];let t=is?is.t:'';try{if(is)t=fill(is.t,n,null);}catch(err){}out.push(`${sg(v)} from ${t?'‘'+t+'’':'an earlier decision'}`);}
  if(sum!==tot)out.push(out.length?`${sg(tot)} in all`:`${sg(tot)} from your decisions`);
  return out;
}
function blkMeter(n,u,q){
  const tot=Math.max(n,u),cells=[];for(let i=0;i<tot;i++)cells.push(`<i class="${i>=n?'over':i<u-q?'on':i<u?'on wip':''}"></i>`);
  return `<span class="blk-m" role="img" aria-label="${u} of ${n} building blocks used">${cells.join('')}</span>`;
}
function blkCard(ct,T,used,slots){
  if(!ct.active)return `<p class="hint city-slots">${used} of ${slots} blocks used</p>`;
  const b=blkOf(ct,T),q=ct.prog.length,src=blkSrc(cpDoc(ct,T),ct.cap),got=blkMsGot(b.ms),rows=blkMsRows(ct,b.ms);
  return `<div class="blk-box city-slots">
    <p class="blk-h"><span class="blk-l">Blocks <b>${used} of ${b.n}</b></span>${blkMeter(b.n,used,q)}</p>
    ${used>b.n?`<p class="err blk-over">${used} of ${b.n} blocks used: no room to build until the city grows.</p>`:''}
    <p class="hint blk-nx">${b.n-(b.seat||0)>=BLK_MAX?`${esc(ct.nm)} has the most blocks a city can have.`:b.next?`The next block comes at <b>${cpFmt(b.next)}</b> people${b.pop>0?` (${cpFmt(b.pop)} now)`:''}.`:''}${q?' Queued buildings take a block too.':''}</p>
    ${b.seat?`<p class="hint blk-seat">+${b.seat} as a capital, for anything but military buildings.</p>`:''}
    ${got.length?`<p class="hint blk-ms">+${b.ms.v} from milestones: ${esc(list(got))}.</p>`:''}
    ${src.length?`<p class="hint blk-src">${esc(src.join(' · '))}</p>`:''}
    ${rows.length?`<details class="blk-mx" data-keep="blkMx"${S.blkMx?' open':''}><summary>More blocks for ${esc(ct.nm)}</summary><ul class="cx-parts blk-ml">${rows.map(([t,g,mx])=>`<li><span>${esc(t)}</span><b class="${g>=mx?'up':''}">+${g} of ${mx}</b></li>`).join('')}</ul></details>`:''}
  </div>`;
}
function cpCardPop(ct,T){if(!ct.active)return '';const p=cpPop(ct,T);return p>0?`<p class="city-pop"><b>${cpFmt(p)}</b> people</p>`:'';}
function cpSummary(T,n){
  const i=T.byId[myId()],M=cpState(T),e=i===undefined?null:M.nat.get(i);if(!e)return '';
  let sh=0;for(const [,q] of M.by)if(q.hi===i)sh+=q.sh;
  const P=T.list[i].pop,c=sh*P;
  return `<p class="hint cp-sum">Your cities are home to <b>${cpFmt(c)}</b> of your ${cpFmt(P)} people (${Math.round(sh*100)}%); the other ${cpFmt(Math.max(0,P-c))} live in the countryside. Each city’s building blocks grow with its own population.</p>`;
}
/* the city line on the map panel and in the tile inspector */
function cpRows(ct,T,row){const b=blkOf(ct,T),u=blkUsed(ct);return row('Population',ct.active?cpFmt(b.pop):'Lies empty')+row('Building blocks',`${u} of ${b.n} in use${u>b.n?', no room to build':''}`);}
function cpPanelCity(ct,T){return `<dl class="mp-dl cp-dl">${cpRows(ct,T,(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`)}${(()=>{const b=blkOf(ct,T);return b.next&&b.n<BLK_MAX?`<div><dt>Next block</dt><dd>At ${cpFmt(b.next)} people</dd></div>`:'';})()}</dl>`;}
function cpListPop(ct,T){const b=blkOf(ct,T);return `<span class="cl-p">${cpFmt(b.pop)} people · ${b.n} blocks</span>`;}

/* ── map labels: a small population line under a city's name, where it fits ── */
/* each drawing of the cities starts here: fresh shares for this map, and a record of the lines drawn (cv._cp, for tests) */
function cpFrame(g,T){cpState(T);if(g.canvas)g.canvas._cp={lines:[],boxes:null};}
const cpRec=(g,b,t,boxes)=>{const r=g.canvas&&g.canvas._cp;if(r){r.lines.push(Object.assign({t},b));r.boxes=boxes;}};
function cpLine(g,ct,T,px,y,Rp,boxes,col){
  if(Rp<7.5)return;const pop=cpPop(ct,T);if(!(pop>0))return;
  const fs=Math.round((Rp<12?9:10)*(typeof axMapL==='function'?axMapL():1)),t=cpFmt(pop);g.save();g.font='500 '+fs+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='alphabetic';
  const tw=mapTW(g,t),b={x:px-tw/2-2,y:y,w:tw+4,h:fs+2};
  if(!dcHit(b,boxes)){boxes.push(b);cpRec(g,b,t,boxes);g.globalAlpha*=0.8;mfxLabel(g,t,px,y+fs-1,col,2.4);}
  g.restore();
}
/* capitals: the name and population under the skyline, close up only, after every other label has its place */
function cpCapLines(g,T,q,Rp,boxes,col,mini){
  if(mini||Rp<((typeof axMapMore==='function'&&axMapMore())?9:14.5)||!q.length)return;
  const fs=Math.round(10*(typeof axMapL==='function'?axMapL():1));g.save();g.textAlign='center';g.textBaseline='alphabetic';
  for(const [ct,pl,px] of q){
    const pop=cpPop(ct,T);if(!(pop>0))continue;
    const t=(ct.nm?(DC_LOOK.star&&DC_LOOK.star(ct)?'★ ':'')+ct.nm+' · ':'')+cpFmt(pop);g.font='italic 500 '+fs+'px '+MAP_FONT;
    const tw=mapTW(g,t),y=pl.b.y+pl.b.h-1,b={x:px-tw/2-2,y,w:tw+4,h:fs+3};
    if(dcHit(b,boxes))continue;boxes.push(b);cpRec(g,b,t,boxes);g.globalAlpha=0.85;mfxLabel(g,t,px,y+fs,col,2.6);g.globalAlpha=1;
    try{scrMapCap(g,ct,px,y+fs+1,fs,boxes,col);}catch(e){}
  }
  g.restore();
}

/* ── the `blk` issue effect: {all:k} and/or {cap:k}, k a whole number from −3 to 3 ── */
let BLK_LAST=null;
function blkApply(n,v){
  if(!v||typeof v!=='object')return;
  const o=blkBonus(n),d={all:0,cap:0};
  for(const k of ['all','cap']){const q=clamp(Math.round(+v[k]||0),-3,3);if(!q)continue;const nv=clamp(o[k]+q,BLK_LO,BLK_HI);d[k]=nv-o[k];o[k]=nv;}
  const h=n.blk&&Array.isArray(n.blk.h)?n.blk.h.slice():[];
  n.blk={all:o.all,cap:o.cap,h};BLK_LAST={n,d};
}
/* the result screen: what changed, in plain words, and where it came from (kept for the city cards) */
function blkNotes(n,v,ent,now){
  const d=BLK_LAST&&BLK_LAST.n===n?BLK_LAST.d:{all:0,cap:0};BLK_LAST=null;
  if(!v||typeof v!=='object')return [];
  if(n.blk&&ent&&ent.id&&(d.all||d.cap)){const e={i:ent.id,t:now};if(d.all)e.a=d.all;if(d.cap)e.c=d.cap;n.blk.h=(n.blk.h||[]).concat(e).slice(-12);}
  const out=[],b=blkBonus(n),cnt=k=>Math.abs(k)===1?'a building block':Math.abs(k)+' building blocks';
  for(const k of ['all','cap']){
    const ask=clamp(Math.round(+v[k]||0),-3,3),got=d[k];if(!ask)continue;
    const who=k==='all'?'Every city':`Your capital, ${n.capital},`;
    let t=got?`${who} ${got>0?'gains':'loses'} ${cnt(got)}`:`${k==='all'?'Your cities':'Your capital'} ${ask>0?`already ${k==='all'?'have':'has'} the most extra blocks decisions can give (+${BLK_HI})`:`already ${k==='all'?'have':'has'} lost the most blocks decisions can take (−${-BLK_LO})`}`;
    if(got&&got!==ask)t+=`, which is the ${got>0?'most':'least'} decisions allow (${b[k]>0?'+':b[k]<0?'−':''}${Math.abs(b[k])} in all)`;
    if(got<0)t+='. Buildings already standing stay; a city with no free block must grow before it builds again';
    out.push(['Building blocks',t+'.']);
  }
  return out;
}
NORM_HOOKS.push((n,d)=>{
  delete n.blk;const b=d&&d.blk;if(!b||typeof b!=='object')return;
  const a=clamp(Math.round(+b.all||0),BLK_LO,BLK_HI),c=clamp(Math.round(+b.cap||0),BLK_LO,BLK_HI);
  const h=Array.isArray(b.h)?b.h.filter(e=>e&&typeof e.i==='string'&&e.i.length>0&&e.i.length<=60).slice(-12).map(e=>{const o={i:e.i,t:typeof e.t==='number'&&isFinite(e.t)?e.t:0},ea=clamp(Math.round(+e.a||0),-12,12),ec=clamp(Math.round(+e.c||0),-12,12);if(ea)o.a=ea;if(ec)o.c=ec;return o;}).filter(e=>e.a||e.c):[];
  if(a||c||h.length)n.blk={all:a,cap:c,h};
});

/* city titles: a save that finds a finished building on every block of one of the player's own cities, held by them,
   with at least as many buildings as the next title asks for, gives the city that title (record field tl, and ti for
   older pages, kept by cxCityExtras). One step a save, so the block a title adds has to be filled before the next. A
   building that stands at a base now (ct.mv, #808) is in the record, and fills no block. */
function blkTiDue(n,T,now){
  const out=[];if(!n||n.npc||!n.name||!Array.isArray(n.cities)||cellOf(n.loc)<0)return out;
  const me=myId(),hi=T.byId[me];if(hi===undefined)return out;const CS=cityState(T);
  for(const c of n.cities){
    const ti=blkTi(c);if(ti>=BLK_TI.length)continue;
    const fin=(c.b||[]).filter(b=>BUILDINGS[b.k]&&b.d<=now).length;if(fin<BLK_TI[ti].at)continue;
    const ct=CS.all.find(q=>q.fid===me&&q.id===c.id);if(!ct||!ct.active||ct.hi!==hi)continue;
    const bl=blkOf(ct,T);bl.n+=(ct.mv||[]).filter(b=>b.d<=now).length;if(fin>=bl.n-(bl.seat||0))out.push({c,ti:ti+1});
  }
  return out;
}
COMMIT_HOOKS.push((n,old,now)=>{
  let due=[];try{due=blkTiDue(n,territory(),now);}catch(e){return [];}
  return due.map(({c,ti})=>{c.tl=ti;const o=blkTiOld(ti);if(o)c.ti=o;const T=BLK_TI[ti-1];
    return T.b?`${cityLabel(n,c)} is now a ${T.n}: a finished building stands on every block, and the title adds one more.`:`${cityLabel(n,c)} is now a ${T.n}: a finished building stands on every one of its ${BLK_MAX} blocks, the most a city can have.`;});
});
/* a city's title as a chip, for its card and the Nation page's list of cities */
function blkTiChip(rec){const ti=blkTi(rec);if(!ti)return '';const T=BLK_TI[ti-1];return `<span class="chip blk-ti ti-${T.c}" title="${T.b?'A city title: one more building block':`A city title: all ${BLK_MAX} blocks built`}">${T.n}</span>`;}
/* the classes that colour a city's border by its title, ' ti ti-<colour>', or '' without one */
function blkTiCls(rec){const ti=blkTi(rec);return ti?` ti ti-${BLK_TI[ti-1].c}`:'';}

/* the achievement No Vacancies: every block of the capital in use, whatever the capital's size */
function blkAchParts(x){
  const c=(x.n.cities||[])[0];if(!c||cellOf(x.n.loc)<0)return [['Settle your nation and fill its capital',false]];
  let done=(c.b||[]).filter(b=>b.d<=x.now).length,n=BLK_CAP0;
  try{const T=territory(),ct=cityState(T).all.find(q=>q.fid===x.id&&q.cap);if(ct){n=blkOf(ct,T).n;done-=(ct.mv||[]).filter(b=>b.d<=x.now).length;}}catch(e){}
  return [[`${done} of ${n} blocks in your capital hold finished buildings`,done>=n]];
}

/* How to play: the curve, the cap and the bonuses */
function blkHelp(){
  const at=b=>cpFmt(BLK_NEED[b]),iss=ISSUES.filter(i=>!i.fo&&(!i.ca||caIssueOn(i))&&!/\{/.test(i.t)&&i.o.some(o=>o.e&&o.e.blk)).map(i=>'‘'+i.t+'’').slice(0,3);
  return `Every city has its own population: your cities hold the share of your people that lives in towns and cities, the capital the largest part and the others by the land and yields around them, their buildings (housing, a harbour, a market or a university draw people most), a coast or a river, and their age. The rest live in the countryside.</p>
      <p>A city has a building block for each building, and its blocks grow with its own population: a capital always has at least ${BLK_CAP0} and a new city ${BLK_CITY0}, and each block beyond needs about ${BLK_R} times as many people as the one before: ${BLK_CAP0+1} blocks at ${at(BLK_CAP0+1)} people, 10 at ${at(10)}, 14 at ${at(14)}, 20 at ${at(20)}, and the most a city can have, ${BLK_MAX}, at ${at(BLK_MAX)}. Some rare edicts add or take away blocks for good${iss.length?`, such as ${list(iss)}`:''}, either for every city (new ones included) or for the capital alone, up to +${BLK_HI} or down to −${-BLK_LO} each. A city with more buildings than blocks, after its people leave or a decision takes blocks away, keeps every building but can’t start another until it has room again.</p>
      <p>Cities earn more blocks with milestones too: +1 when a city has stood ${list(BLK_AGE.map(String))} years (${list(BLK_AGE.map(v=>String(blkYrDays(v))))} days; a capital counts from your founding); +1 for every ${BLK_GOLD} of its buildings upgraded to gold, up to +${BLK_GOLD_MAX}; +1 while its Housing Estates are upgraded to gold, for their high-rise flats; the titles ${list(BLK_TI.map(t=>t.n))}, +1 each but the last (a ${BLK_TI[BLK_TI.length-1].n} has every block built), which a city earns when a finished building stands on every block, with at least ${list(BLK_TI.map(t=>String(t.at)))} buildings, and which colour its border from white to purple; and for the capital, +1 at ${list(BLK_DEC.map(v=>fmt0(v)))} edicts decided. Under each city’s blocks, “More blocks” shows how far it has come.</p>
      <details class="blk-help"><summary>Blocks by population</summary><div class="blk-tbl">${Array.from({length:BLK_MAX-BLK_CITY0},(_,j)=>j+BLK_CITY0+1).map(b=>`<span><b>${b}</b> ${at(b)}</span>`).join('')}</div></details><p>`;
}

