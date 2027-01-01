/* ───────── the founding edict: where the capital will stand ─────────
   The founding page asks only for the region. A new nation's first edict (FD_ID, at the top of its desk) is
   where to put the capital: three advisors each stick a numbered pin in the map, by the sea, on farmland and in
   the hills, and each answer settles the capital at its pin and moves the census like any other edict, so the
   first decision also shows how edicts work. The wording follows the type of state (fdFam): a kingdom's
   courtiers, a people's republic's committees and a borough's councillors argue the same three cases in their
   own voices. "Three other places" draws three more pins; "Choose a spot yourself" opens the map. If the nation
   settles some other way, the edict leaves the desk unanswered. It is appended to ISSUES here, after the
   catalogue is numbered, so no other edict's number moves. */
const FD_ID='fd-settle',FD_KIND=['By the sea','On farmland','In the hills'];
const FD_FX=['{CAP} rises by the sea, and its first harbour fine has already gone to a seagull','{CAP} rises among the fields, and its first harvest festival is already in the calendar','{CAP} rises in the hills, and every map of {N} now has very serious contour lines'];
const FD_TEXT={
  rep:{t:'The Provisional Committee on Where to Stand',
    q:'{N} has a constitution, a flag and a filing cabinet, but nowhere to put any of them. The Provisional Committee has spread a map across a borrowed ping-pong table and stuck three pins in it. Nobody may leave until a site for {CAP} is chosen, and the sandwiches are running out.',
    o:['“The sea is free trade with waves,” says shipping clerk Ottoline Marsh, tapping pin I on the coast of {P1}. “Put {CAP} by the water. Ships will come, money will follow, and the seagulls can be taxed later.”',
      '“You can’t eat a constitution,” says farmer Bertram Oakes, leaning on pin II in the good soil of {P2}. “Build {CAP} where the wheat grows tall. A fed republic is a happy republic.”',
      '“High ground wins arguments,” says retired colonel Agnes Strake, pressing pin III into the hills of {P3}. “Put {CAP} on a hill. Nobody invades uphill. Not twice.”']},
  crn:{t:'Where Shall the Throne Be Set Down?',
    q:'The throne of {N} has been carried about on a cart for three days, and the porters have filed a complaint. The Lord Chamberlain has unrolled the royal map, three courtiers have each stuck a pin in it, and the Crown must choose where the palace will stand.',
    o:['“A palace by the sea, Your Majesty,” purrs Admiral Lord Fennimore, pointing to pin I on the coast of {P1}. “Royal yachts, royal oysters, royal trade. And the view from the balcony is simply majestic.”',
      '“Your loyal subjects grow the finest turnips on the plains of {P2},” says the Master of the Royal Larder, beside pin II. “Set the throne among the fields and the banquets will never run short.”',
      '“A castle belongs on a hill,” insists Sir Gideon of the Battlements, planting pin III in the hills of {P3} and already drawing moats in the margin. “Walls, towers, and a very long staircase for the enemy.”']},
  imp:{t:'The Seat of the Eternal Empire, Wherever That Is',
    q:'The Empire of {N} is eternal, glorious and, as of this morning, homeless. The imperial map has been unrolled across three tables, and three generals have planted three gilded pins, each certain that history will agree with them.',
    o:['“An empire is built on sea lanes,” declares Grand Admiral Octavia Vane, saluting pin I on the coast of {P1}. “Raise the imperial capital at the water’s edge and the world will sail to us, bearing tribute.”',
      '“Armies march on their stomachs,” says Quartermaster-General Pell, nudging pin II onto the granaries of {P2}. “Raise {CAP} among the fields and no legion of ours will ever go hungry.”',
      '“The capital must look down on everything,” says Marshal Drago Kessel, driving pin III into the hills of {P3} with unnecessary force. “Especially on our enemies. And on the admirals.”']},
  sul:{t:'The Divan Considers a Spot for the Palace',
    q:'The Divan of {N} has met in a tent for three days, and the tent is complaining. The Grand Vizier has laid out a silk map with three jewelled pins, and the throne must decide where the palace, the bazaar and the very large fountain will go.',
    o:['“The sea brings the caravans of the waves,” says the Master of the Bazaar, stroking pin I on the coast of {P1}. “Build by the harbour and every merchant in the world will haggle at our gates.”',
      '“Gardens, Majesty,” sighs the Keeper of the Royal Orchards, pointing to pin II on the fertile plains of {P2}. “Pomegranates, roses and fountains. A palace should smell of fruit, not of fish.”',
      '“A fortress on the heights,” says the Agha of the Guard, his hand on pin III in the hills of {P3}. “From the walls we will see an enemy three days before he sees us, and fire the cannon twice for luck.”']},
  the:{t:'Where the Holy Pigeons Landed',
    q:'The Holy Synod of {N} prayed for a sign of where to build the holy city. Three signs arrived at once. Three priests now stand before a map, each holding a pin and a pigeon, and each insisting that theirs is the true one.',
    o:['“The fish came to me in a dream,” says Brother Anselm, placing pin I on the coast of {P1}. “Build {CAP} by the sea, where the faithful may fish on fast days and the sinners may be ferried away.”',
      '“Blessed are the fields,” intones Mother Hildegard, setting pin II in the farmland of {P2}. “Harvest festivals, bread for the poor and wine for the sacrament. Mostly for the sacrament.”',
      '“The mountain is closer to heaven,” whispers Father Basil, pointing to pin III in the hills of {P3}. “The climb is long and the pilgrims will complain, but complaining is good for the soul.”']},
  peo:{t:'The Five-Minute Plan for a Capital',
    q:'The People’s Congress of {N} has adopted a Five-Year Plan, but it needs somewhere to keep it. Three committees have each produced a report, a pin and a slogan. A site for {CAP} must be chosen before the next tea break, as decreed.',
    o:['“Workers of the docks, unite!” cries Comrade Ivo Brandt, pinning I to the coast of {P1}. “A port city exports the revolution, imports bananas and keeps the shipyards busy fulfilling the quota.”',
      '“Grain is the people’s gold,” says Comrade Lida Vosk of the Agricultural Collective, pinning II to the plains of {P2}. “Build {CAP} among the collective farms, and the bread queues will be short and cheerful.”',
      '“Iron for the people!” declares Comrade Engineer Petrov, pinning III to the hills of {P3}. “Build {CAP} beside the ore, and every citizen will have a shovel by spring.”']},
  col:{t:'The Governor’s Survey',
    q:'The Governor of {N} has arrived with a pith helmet, a rolled map and very little idea where anything is. Three surveyors have each placed a pin on the map, and each has sent a strongly worded memorandum.',
    o:['“The coast, Governor,” says Harbourmaster Quint, tapping pin I on the shore of {P1}. “Ships from home can unload the tea, the post and the next Governor without anyone having to wade.”',
      '“The plains of {P2} are uncommonly fertile,” writes the Colonial Agronomist beside pin II, enclosing a soil sample with the memorandum. “Build {CAP} there and the colony will feed itself, and possibly the Governor.”',
      '“The hills of {P3} are cooler,” says Surveyor Fitch at pin III, mopping his brow. “Better air, better defences and fewer mosquitoes. The Governor’s complexion will thank us.”']},
  bor:{t:'Where to Put the Town Hall',
    q:'The Borough Council of {N} has a mayor, a chain of office and a very nice ribbon, but nowhere to cut it. Three councillors have each stuck a pin in the map, and the meeting has overrun by four hours.',
    o:['“A seaside borough!” says Councillor Mabel Prout, pinning I to the seafront of {P1}. “A pier, a bandstand and ice cream. The tourists will pay for the bins.”',
      '“Allotments,” says Councillor Derek Hume firmly, pinning II to the fields of {P2}. “Every resident gets a vegetable patch. We will win the regional marrow competition by spring.”',
      '“The hill has the best view,” says Councillor Ruth Ames, pinning III to the high ground of {P3}. “And nobody can ever build a car park above us.”']}
};
ISSUES.push({id:FD_ID,c:'gov',fo:1,t:'{FDT}',q:'{FDQ}',o:[{t:'{FD1}',e:{econ:3,tour:3,wealth:1},fx:'{FDX1}'},{t:'{FD2}',e:{health:2,happy:3,env:2},fx:'{FDX2}'},{t:'{FD3}',e:{safety:3,mil:3,cons:1},fx:'{FDX3}'}]});
{const is=ISSUES[ISSUES.length-1];is.no=ISSUES.length;ISSUE_BY_ID[FD_ID]=is;}
/* the type of state, in the families chamberOf() speaks in */
function fdFam(n){
  const pt=stateBase(n),L=String((n&&n.leader)||'').trim();
  if(['Empire','Holy Empire','Tsardom'].includes(pt))return 'imp';if(['Sultanate','Emirate'].includes(pt))return 'sul';
  if(pt==='Theocracy')return 'the';if(pt==='People’s Republic')return 'peo';if(['Protectorate','Colony','Dominion'].includes(pt))return 'col';
  if(pt==='Borough')return 'bor';if(MONARCH_PRE.includes(pt)||MONARCH_LEADER.test(L))return 'crn';return 'rep';
}
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&n&&t.indexOf('{FD')>=0){const T=FD_TEXT[fdFam(n)],s=(S.fdSites&&S.fdSites.cells)||[];
    t=t.replace(/\{FD(T|Q|[123]|X[123])\}/g,(m,k)=>k==='T'?T.t:k==='Q'?T.q:k[0]==='X'?FD_FX[+k[1]-1]:T.o[+k-1]).replace(/\{P([123])\}/g,(m,k)=>{const c=s[+k-1];return c>=0?landName(c):'the map';});}
  return f.call(this,t,n,x);})(fill);
/* three free sites near one another: a coast, the best farmland and hills, each clear of other capitals */
/* what lies within two hexes of every land cell, worked out once per map (and warmed on the front page while
   the founder types, see foundWarm): the scan for the advisors' pins read it for every cell at founding */
let FD_RINGS=null;
function fdRings(){
  const key=MAP.N+'|'+RECL.sig;if(FD_RINGS&&FD_RINGS.key===key)return FD_RINGS;
  const food=new Float32Array(MAP.N),iron=new Float32Array(MAP.N),hill=new Uint8Array(MAP.N),done=new Uint8Array(MAP.N);
  const at=i=>{if(!done[i]){let f=0,h=0,o=0;for(const c of fdRing(i)){if(MAP.T[c]<2)continue;f+=CELL_RES.food[c];o+=CELL_RES.iron[c];if(MAP.T[c]>=3)h++;}food[i]=f;iron[i]=o;hill[i]=h;done[i]=1;}return i;};
  return FD_RINGS={key,at,food,iron,hill,all(){for(let i=0;i<MAP.N;i++)if(MAP.T[i]>=2)at(i);}};
}
function fdRing(i){const out=[i],seen=new Set(out);for(let r=0;r<2;r++)for(const a of out.slice()){for(let d=0;d<6;d++){const b=MAP.nbr[a*6+d];if(b>=0&&!seen.has(b)){seen.add(b);out.push(b);}}}return out;}
function fdSites(n,T){
  const key=String(n.seed)+':'+(S.fdRoll||0)+':'+rcInvCap(T),old=S.fdSites;
  if(old&&old.key===key&&old.cells.every(c=>c>=0&&!pickProblem(c,T)))return old.cells;
  const R=fdRings(),r=rng(hash(key+':fd')),caps=T.list.filter(x=>!x.me&&x.id!=='draft').map(x=>x.cap),cand=[],inv=rcInvCap(T);
  for(let i=0;i<MAP.N;i++){
    if(MAP.T[i]<2||MAP.T[i]===4||T.owner[i]>=0)continue;const k=MAP.comp[i];if(k<0||MAP.comps[k].size<40)continue;
    if(typeof tribeNear==='function'&&tribeNear(i,TRIBE_KEEP)>=0)continue;
    let d=1e9;for(const q of caps){const h=hexDist(i,q);if(h<d)d=h;}if(d<MIN_CAP_DIST+3)continue;
    /* nb: a visitor who came through a recruiting link is drawn towards the recruiter's capital */
    cand.push({i,sp:Math.min(d,14),coast:isCoastal(i),food:R.food[R.at(i)],hill:R.hill[i],iron:R.iron[i],j:r()*4,nb:inv>=0?-0.9*Math.max(0,hexDist(i,inv)-(MIN_CAP_DIST+7)):0});
  }
  const SC=[x=>x.coast?x.food*0.6+x.sp+x.j+x.nb:-1e9,x=>x.food*1.2+x.sp+x.j+x.nb,x=>x.hill>=3?x.hill*3+x.iron*2+x.sp+x.j+x.nb:-1e9];
  /* other places: a re-draw keeps clear of the places already offered (the jitter alone can draw the same
     three again), unless nothing else will do */
  const cells=[],seen=S.fdRoll?(S.fdSeen||[]):[],near=i=>seen.some(c=>hexDist(c,i)<4);
  for(const [s,score] of SC.entries()){
    const ok=(x,far)=>!cells.some(c=>hexDist(c,x.i)<6)&&(!cells.length||hexDist(cells[0],x.i)<=far),sorted=cand.slice().sort((a,b)=>score(b)-score(a));
    let got=-1;for(const avoid of seen.length?[true,false]:[false]){for(const far of [22,40,1e9]){for(const x of sorted){if(score(x)<=-1e9&&far<1e9)break;if(ok(x,far)&&!(avoid&&near(x.i))&&!pickProblem(x.i,T)){got=x.i;break;}}if(got>=0)break;}if(got>=0)break;}
    cells[s]=got;
  }
  S.fdSites={key,cells};
  const on=cells.filter(c=>c>=0);
  if(on.length){const xs=on.map(c=>MAP.cx[c]),ys=on.map(c=>MAP.cy[c]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    if(!S.mapViews)S.mapViews={};S.mapViews.found={z:clamp(0.8*Math.min(MAP.W/(x1-x0+14*HEX_W),MAP.H/(y1-y0+14*HEX_R)),2,7),cx:(x0+x1)/2,cy:(y0+y1)/2};}
  return cells;
}
/* the edict, with its map between the matter and the speeches, and its own way out instead of a veto */
issueView=(f=>function(v){
  const n=S.nation;if(S.openIssue!==FD_ID||!n||cellOf(n.loc)>=0)return f.apply(this,arguments);
  const cells=fdSites(n,territory()),key=FD_KIND.map((l,i)=>`<span><b>${roman(i+1)}</b> ${esc(l)}${cells[i]>=0?' · '+esc(landName(cells[i])):''}</span>`).join('');
  return f.apply(this,arguments)
    .replace(/(<p class="issue-q">)/,`<div class="fd-map">${mapBox('found','')}<p class="hint fd-key">${key}</p>${fdOwnHTML(n)}</div>$1`)
    .replace(/<div class="issue-foot">[\s\S]*?<\/div>/,`<div class="issue-foot fd-foot"><button type="button" class="btn ghost" data-act="fd-reroll">Three other places</button><button type="button" class="btn ghost" data-act="fd-own">Choose a spot yourself</button><span class="hint">The capital’s place is permanent. The land around it grows with land credits.</span></div>`);
})(issueView);
MAP_LAYERS.push({stage:'top',kinds:['found'],draw:M=>{
  if(!S.nation||S.openIssue!==FD_ID||!S.fdSites)return;const g=M.g;g.textAlign='center';g.textBaseline='alphabetic';
  S.fdSites.cells.forEach((c,k)=>{if(c<0)return;const [x,y]=M.scr(c);if(M.off(x,y))return;drawPin(g,x,y,M.col);g.font='700 14px '+MAP_FONT;mfxLabel(g,roman(k+1),x,y-24,M.col,3);});
  if(S.fdOwn>=0){const [x,y]=M.scr(S.fdOwn);if(!M.off(x,y)){drawPin(g,x,y,M.col);g.font='700 13px '+MAP_FONT;mfxLabel(g,'Your choice',x,y-24,M.col,3);}}
}});
/* a click on a pin points to its motion; a click anywhere else on the map chooses a spot of the player's own (6 Dec
   2026: "let them choose where to settle from there"), settled with Settle here (fd-own-go), which decides the edict
   with the motion of its kind (fdOwnKind) and puts the capital on that hex instead of the pin (S.fdUse) */
function fdOwnKind(c){return isCoastal(c)?0:MAP.T[c]>=3?2:1;}
function fdOwnHTML(n){
  const c=S.fdOwn;
  if(c>=0)return `<div class="fd-own on" id="fd-own" role="status"><p><b>Your own choice:</b> ${esc(placePhrase(c))} · ${esc(FD_KIND[fdOwnKind(c)].toLowerCase())}</p><div class="row"><button type="button" class="btn" data-act="fd-own-go">Settle ${esc(n.capital)} here</button><button type="button" class="linkish small" data-act="fd-own-x">Clear</button></div></div>`;
  return `<div class="fd-own" id="fd-own" role="status"><p class="hint">${S.fdOwnMsg?esc(S.fdOwnMsg):`Tap a pin to hear its advisor, or tap any free hex of land to choose where ${esc(n.capital)} stands yourself.`}</p></div>`;
}
function fdOwnShow(){const n=S.nation;if(!n)return;const el=document.getElementById('fd-own');if(el)el.outerHTML=fdOwnHTML(n);
  const fs=document.getElementById('fd-fs-own');if(fs)fs.innerHTML=S.fdOwn>=0?`<button type="button" class="btn small" data-act="fd-own-go">Settle here</button>`:'';redrawMaps();}
MAP_CLICK.push(ctx=>{
  if(ctx.kind!=='found'||!S.nation)return false;if(cellOf(S.nation.loc)>=0)return true;
  const k=((S.fdSites&&S.fdSites.cells)||[]).findIndex(c=>c>=0&&ctx.cell>=0&&hexDist(c,ctx.cell)<=1);
  if(k>=0){S.fdOwn=null;S.fdOwnMsg='';fdOwnShow();const b=document.querySelector(`[data-act="answer"][data-id="${FD_ID}"][data-o="${k}"]`);if(b&&!document.querySelector('.map-wrap.is-full')){b.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});b.focus({preventScroll:true});}return true;}
  if(ctx.cell>=0){const why=pickProblem(ctx.cell,territory());S.fdOwn=why?null:ctx.cell;S.fdOwnMsg=why;fdOwnShow();}
  return true;
});
mapFsBar=(f=>function(kind){return kind==='found'&&S.nation?`<div class="map-fs-bar"><p class="map-fs-t">Where ${esc(S.nation.capital)} will stand: tap a pin or any free hex</p><span id="fd-fs-own">${S.fdOwn>=0&&cellOf(S.nation.loc)<0?'<button type="button" class="btn small" data-act="fd-own-go">Settle here</button>':''}</span><button type="button" class="btn small" data-act="map-fs-close">Done</button></div>`:f.apply(this,arguments);})(mapFsBar);
/* an answer settles the capital at its pin, if the pin is still free */
answer=(f=>function(id,o){
  const n0=S.nation;if(id!==FD_ID||!n0||cellOf(n0.loc)>=0)return f.apply(this,arguments);
  /* offline, the edict stays open: its pins were drawn on a map without the other nations' land */
  {const lw=landWait();if(lw==='off'||lw==='stale'){toast(landMsg(lw));return;}}
  const T=territory(),own=S.fdUse>=0?S.fdUse:-1,c=own>=0?own:fdSites(n0,T)[o];S.fdUse=null;
  if(own>=0&&pickProblem(c,T)){S.fdOwn=null;S.fdOwnMsg=pickProblem(c,T);render();toast(S.fdOwnMsg);return;}
  if(!(c>=0)||pickProblem(c,T)){S.fdSites=null;render();toast('Another nation has just settled or claimed land near that pin. The advisors have moved their pins: choose again.');return;}
  const r=f.apply(this,arguments);S.mapPick=c;settle();if(S.landQ===c)S.landQk=o;if(own>=0){S.fdOwn=null;S.fdOwnMsg='';}return r;
})(answer);
resultView=(f=>function(){const h=f.apply(this,arguments);return S.result&&S.result.id===FD_ID&&S.nation?h.replace('<div class="row">',`<div class="row"><button class="btn" data-act="go" data-v="map">See ${esc(S.nation.name)} on the map</button>`).replace('<button class="btn" data-act="open"','<button class="btn ghost" data-act="open"'):h;})(resultView);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='fd-reroll'){S.fdSeen=(S.fdSeen||[]).concat(((S.fdSites&&S.fdSites.cells)||[]).filter(c=>c>=0));S.fdRoll=(S.fdRoll||0)+1;S.fdSites=null;render();return;}
  if(a==='fd-own'){go('map');return;}
  if(a==='fd-own-go'){const c=S.fdOwn;if(!(c>=0)||cellOf(S.nation.loc)>=0)return;if(document.querySelector('.map-wrap.is-full')){const x=document.querySelector('[data-act="map-fs-close"]');if(x)x.click();}
    S.fdUse=c;answer(FD_ID,fdOwnKind(c));if(S.fdUse!=null)S.fdUse=null;return;}
  if(a==='fd-own-x'){S.fdOwn=null;S.fdOwnMsg='';fdOwnShow();return;}
});
/* founding puts the edict at the top of the desk and opens it; settling some other way takes it off */
COMMIT_HOOKS.push((n,old)=>{
  if(!n||n.npc||!Array.isArray(n.inbox))return;const has=n.inbox.some(x=>x.id===FD_ID),placed=cellOf(n.loc)>=0;
  if(!old&&!has&&!placed&&!(n.answered||[]).length)n.inbox=[{id:FD_ID,at:(+n.founded||Date.now())-1}].concat(n.inbox).slice(0,edictCapAt(Date.now()));
  else if(has&&placed)n.inbox=n.inbox.filter(x=>x.id!==FD_ID);
});
found=(f=>function(){
  const had=S.nation,r=f.apply(this,arguments),n=S.nation;
  if(n&&n!==had&&cellOf(n.loc)<0){const x=n.inbox.find(e=>e.id===FD_ID);if(x){go('issues');edictOpen(FD_ID,x.at);}}
  return r;
})(found);

/* ───────── settling first: three plain choices, a card that does not go away, and the founding funnel ─────────
   Of the first nations founded, about one in four never placed its capital: the choice sat under three speeches
   in an edict, and an edict that was closed (or a tutorial that was hidden) left nothing on screen to ask again.
   Now the edict opens with three big buttons above the speeches, and every unsettled nation sees a "Place your
   capital" card at the top of its Nation page and its desk, whatever became of the edict (a div, not a
   section, so the Nation page's section folding cannot fold it away). A choice on the card
   answers the edict when it is still waiting (so the census moves as usual) and settles at the pin otherwise;
   either way the next stop is the map, where the land-credit claim and the first building are waiting.
   fdEvent sends the steps of the first days to the visit statistics (only when the visitor allowed them, and
   never with a player or nation): founded, settled, first claim, first building, back the next day. */
const FD_GAIN=['trade and tourism','health and happiness','safety and defence'];
function fdChoices(n,cls){
  const cells=fdSites(n,territory());
  return `<div class="fd-quick${cls||''}" role="group" aria-label="Where ${esc(n.capital)} will stand">${FD_KIND.map((l,k)=>cells[k]>=0?`<button type="button" class="btn fd-qb" data-act="fd-pick" data-o="${k}"><b>Settle ${esc(l.toLowerCase())}</b><span>${['Coast','Farmland','Hills'][k]} of ${esc(landName(cells[k]))} · ${FD_GAIN[k]}</span></button>`:'').join('')}<button type="button" class="btn ghost fd-qb" data-act="fd-own"><b>Choose on the map</b><span>Any free land</span></button></div>`;
}
function fdCard(n){
  if(!n||n.npc||OBS||cellOf(n.loc)>=0)return '';
  return `<div class="fd-card" role="region" aria-labelledby="fd-card-h"><p class="eyebrow">First things first</p><h2 class="h2" id="fd-card-h">Place your capital</h2><p class="muted">${esc(n.name)} is not on the map yet. Choose where ${esc(n.capital)} stands: your flag goes up, your borders form, and your first land credits are ready to spend.</p>${fdChoices(n)}</div>`;
}
issueView=(f=>function(v){
  const n=S.nation,h=f.apply(this,arguments);if(S.openIssue!==FD_ID||!n||cellOf(n.loc)>=0)return h;
  return h.replace(/(<p class="issue-q">)/,fdChoices(n,' fd-top')+'<p class="hint fd-or">Or hear the advisors out:</p>$1').replace('<button type="button" class="btn ghost" data-act="fd-own">Choose a spot yourself</button>','');
})(issueView);
nationView=(f=>function(v){return fdCard(S.nation)+f.apply(this,arguments);})(nationView);
issuesView=(f=>function(v){return fdCard(S.nation)+f.apply(this,arguments);})(issuesView);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act="fd-pick"]');if(!el||!S.nation)return;
  const n=S.nation,k=+el.dataset.o;if(cellOf(n.loc)>=0)return;
  {const lw=landWait();if(lw==='off'||lw==='stale'){toast(landMsg(lw));return;}}
  if((n.inbox||[]).some(x=>x.id===FD_ID)){answer(FD_ID,k);if(cellOf(S.nation.loc)>=0&&S.view!=='issues'){S.result=null;go('map');}return;}
  const T=territory(),c=fdSites(n,T)[k];
  if(!(c>=0)||pickProblem(c,T)){S.fdSites=null;render();toast('Another nation has just settled or claimed land near that place. Choose again.');return;}
  S.mapPick=c;settle();if(S.landQ===c)S.landQk=k;if(cellOf(S.nation.loc)>=0)go('map');
});
/* with the first building: name the capital. Port Alder is only a placeholder, so as soon as the quick first
   building is started, a box under it points to the task on the Nation page's list ("Name your first city"),
   where the tutorial pays for it as usual. */
function fdNameCard(n){
  if(!n||n.npc||OBS||!n.ffb||!capHolder(n)||!tutCapCity(n))return '';
  return `<section class="ffb fd-name" aria-labelledby="fd-name-h"><div class="ffb-b"><p class="eyebrow">While the builders work</p><h2 class="ffb-t" id="fd-name-h">Name your first city</h2>
    <p>${esc(n.capital||TUT_CAP0)} is only a placeholder. Choose a name every player in ${esc(REGION)} will see: it waits among your tasks, with its reward.</p></div>
    <div class="ffb-a"><button type="button" class="btn" data-act="tut-city">Name it</button><button type="button" class="linkish small" data-act="tut-go" data-v="nation" data-to="tut-h">Your tasks</button></div></section>`;
}
ffbCard=(f=>function(){return f.apply(this,arguments)+fdNameCard(S.nation);})(ffbCard);
/* new tasks: the open tasks of the list on the Nation page that this device has not shown yet put a (!) on Nation
   in the menu; opening the Nation page marks them seen (not every redraw of it: settling redraws it, and the
   naming task it unlocks must still be news) */
const fdSeenKey=n=>'edictum.tutSeen.'+(n&&n.seed);
function fdOpenTasks(n){if(!n||n.npc||tutHid(n))return [];try{const ph=tutPhase(n);if(ph==='fold')return [];if(ph==='sign')return ['charter'];
  if(ph==='fut')return tutGroup(n,tutL('future'),true).core.filter(x=>!x.ok&&!x.lock).map(x=>x.k);return tutPicks(n,ph).map(x=>x.k);}catch(e){return [];}}
function fdNewTasks(n){if(!n||n.npc||OBS)return 0;let seen=[];try{seen=JSON.parse(localStorage.getItem(fdSeenKey(n))||'[]');}catch(e){}return fdOpenTasks(n).filter(k=>!seen.includes(k)).length;}
navBadges=(f=>function(){const b=f.apply(this,arguments);if(S.view!=='nation'&&fdNewTasks(S.nation))(b.nation=b.nation||[]).push({h:'<span class="badge" aria-hidden="true">!</span>',t:'new tasks'});return b;})(navBadges);
function fdSeeTasks(n){try{const k=fdOpenTasks(n);if(!k.length)return;let seen=[];try{seen=JSON.parse(localStorage.getItem(fdSeenKey(n))||'[]');}catch(e){}localStorage.setItem(fdSeenKey(n),JSON.stringify([...new Set(seen.concat(k))].slice(-80)));}catch(e){}}
go=(f=>function(v){if(v==='nation')fdSeeTasks(S.nation);return f.apply(this,arguments);})(go);
/* the page a visit opens on counts as opened too, once */
let fdSeenFirst=false;nationView=(f=>function(){if(!fdSeenFirst){fdSeenFirst=true;fdSeeTasks(S.nation);}return f.apply(this,arguments);})(nationView);

/* the map's tabs reach the nation's own land too: its cities, and its states (or provinces, counties: the
   nation's own word), which can be switched on from here as well as from Customise */
mapTabs=(f=>function(on){
  const n=S.nation;if(!n||n.npc||OBS)return f.apply(this,arguments);let t2='States',pOn=false;try{t2=prvT2(n);pOn=prvOnRec(n);}catch(e){}
  const extra=`<button role="tab" class="stab" aria-selected="false" data-act="go" data-v="cities">Cities</button>`+(pOn?`<button role="tab" class="stab" aria-selected="false" data-act="go" data-v="provinces">${esc(t2)}</button>`:`<button type="button" class="stab stab-add" data-act="fd-prv-on" title="Divide your nation into ${esc(prvLow(t2))}">+ ${esc(t2)}</button>`);
  return f.apply(this,arguments).replace(/<\/div>$/,extra+'</div>');
})(mapTabs);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act="fd-prv-on"]');if(!el||!S.nation)return;prvSwitch(true);try{if(prvOnRec(S.nation))go('provinces');}catch(e){}});

/* Customise is open from the start (since Version 26 its tasks are a group of their own, Make the nation your own,
   and never hold up the main path) */
pgEligible=(f=>function(n,k){return k==='charter'?!!n:f.apply(this,arguments);})(pgEligible);
/* a visit to Customise ticks its task (after the page is drawn: the mark saves, which draws again) */
VIEWS_EXT.customise=(f=>function(){if(S.nation&&!S.nation.npc&&!OBS&&!tutDevGet().includes('u'))setTimeout(()=>tutMark('u'),0);return f.apply(this,arguments);})(VIEWS_EXT.customise);

/* the founding funnel */
function fdEvent(n,name,now){
  const key='edictum.funnel.'+(+n.founded||0);let had='';try{had=localStorage.getItem(key)||'';}catch(e){}
  if(had.split(',').includes(name))return;try{localStorage.setItem(key,had?had+','+name:name);}catch(e){}
  /* quick_found: 1 for a nation founded with Quick Found on the front page, 0 for the charter (Customize first) */
  const path=hmPathOf(n);
  try{if(typeof window.edictumStat==='function')window.edictumStat(name,{hours_since_founding:Math.round((now-(+n.founded||now))/3600000),...(path?{quick_found:path==='q'?1:0}:{})});}catch(e){}
}
const fdBuilt=n=>!!n&&((n.cities||[]).some(c=>(c.b||[]).length)||(n.bonce||[]).length>0);
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||OBS||!(+n.founded)||now-n.founded>7*DAY)return;
  if(!old||old.founded!==n.founded){fdEvent(n,'nation_founded',now);const p=hmPathOf(n);hmVisit('found');if(p)hmVisit(p==='q'?'fq':'ff');}
  if(cellOf(n.loc)>=0&&(!old||cellOf(old.loc)<0))fdEvent(n,'capital_settled',now);
  /* the first edict ruled on that is not the founding one (where the capital stands) */
  const realEd=x=>(x&&x.answered||[]).some(a=>a&&a.o>=0&&a.id!==FD_ID);
  if(realEd(n)&&!realEd(old))fdEvent(n,'first_edict',now);
  if((n.claims||[]).length&&!(old&&(old.claims||[]).length))fdEvent(n,'first_claim',now);
  if(fdBuilt(n)&&!fdBuilt(old))fdEvent(n,'first_building',now);
  if(now-n.founded>=DAY&&now-n.founded<2*DAY)fdEvent(n,'returned_next_day',now);
});

/* ───────── seven more buildings: Central Bank, Courthouse, Public Baths, Recycling Works, Nature Reserve,
   Observatory and Hanging Gardens, and the edicts that touch them ─────────
   Most of their work is done on completion (once). The rest runs through nbCity, called for every working
   city inside cityState: the Recycling Works' oil saving, the Nature Reserve's standing timber, and the
   small boosts some edicts grant. A boost is a policy (as with the warehouse edicts), so it is saved,
   shown and repealed like any other law, and it does nothing unless the nation has the building working.
   The Central Bank also steadies the national currency: the daily currency job (jobs/fx/engine.mjs) halves
   how far its value moves, and both sides halve the damage of forged notes.
   The Central Bank, the Observatory and the Diplomata take the five city upgrades (ugx: their upgrades do their own
   thing, set here, since they make nothing a day). nbCity keeps the best of each a nation holds as a.nbUg:
   each Central Bank upgrade lets 5 points less of a forgery's damage through (50% down to 25% at gold, on both
   sides, so the currency job reads it too); the Observatory's and the Diplomata's add to their base effect as
   other buildings' upgrades do (CX_LV: space projects 10% faster up to 20%, immigration +3% up to +6%). These are
   what the Intelligence Bureau's last blocks ask for (a Central Bank, Observatory or Diplomata upgraded). */
Object.assign(BUILDINGS,{
  cbank:{n:'Central Bank',c:'wealth',one:1,ugx:1,d:'Steadies your currency: its value moves half as far each day, and forged notes do half the damage, down to a quarter with its upgrades. Wealth +3 when completed. One per nation.',q:'Its vaults are three floors deep, its governor speaks only in hints, and its coffee is the strongest in the capital.',cost:{timber:25,iron:20,goods:40},h:12,once:{wealth:3},icon:'bank'},
  court:{n:'Courthouse',c:'soc',d:'Crime −4, Corruption −3 and Civil Rights +2 when completed. Uses 0.5 goods a day.',q:'Twelve jurors, one judge, and a clock that has run four minutes slow since the famous acquittal of 1931.',cost:{timber:15,goods:15},h:4,once:{crime:-4,corrupt:-3,civil:2},up:{goods:0.5},icon:'court'},
  baths:{n:'Public Baths',c:'soc',d:'Public Health +2, Happiness +2 and Equality +2 when completed. Uses 1 timber a day to heat the water.',q:'Senators and street sweepers sit in the same hot pool, and agree, for an hour, about the weather.',cost:{timber:20,iron:10},h:4,once:{health:2,happy:2,equal:2},up:{timber:1},icon:'baths'},
  recycle:{n:'Recycling Works',c:'prod',d:'Halves the oil used by the Factory and Power Station in the same city. Environment +2 when completed.',q:'Turns yesterday’s bottles into tomorrow’s bottles, and occasionally into a very confusing bench.',cost:{iron:15,goods:10},h:4,once:{env:2},icon:'recycle'},
  reserve:{n:'Nature Reserve',c:'soc',d:'Environment +5 and Tourism +2 when completed. Timber from the land around the city −25%, as the forest is left standing.',q:'Ten thousand hectares of forest, one ranger’s hut, and a heron that has never once been photographed in focus.',cost:{timber:10,food:10},h:2,once:{env:5,tour:2},icon:'reserve'},
  observ:{n:'Observatory',c:'soc',need:'hills',ugx:1,d:'Science +3 and Weirdness +1 when completed. Space projects build 10% faster, up to 20% with its upgrades: the Space Port, Orbital Elevator, Orbital Habitats and Lunar Colony.',q:'The astronomers sleep all day, argue all night, and once mistook the mayor’s porch light for a supernova.',cost:{timber:100,iron:75,goods:75},h:6,once:{sci:3,weird:1},icon:'observ'},
  gardens:{n:'Hanging Gardens',c:'won',w:1,d:'Environment +6 and Happiness +3 when completed, then food +4 a day.',q:'Seven terraces of figs, vines and lemon trees, watered from the top and admired from the bottom.',cost:{timber:50,food:40,goods:40},h:24,res:{food:[0,4]},once:{env:6,happy:3},icon:'gardens'}
});
/* where they unlock (indices of MILESTONES stay as they are) */
{const add=(p,...k)=>{const m=MILESTONES.find(m=>m.p===p);m.b=(m.b||[]).concat(k);};add(6,'baths');add(7,'court');add(8.5,'reserve');add(10,'recycle');add(12.5,'observ');add(15,'cbank');add(25,'gardens');}

/* the boosts some of the edicts below grant: each is a policy, and works only with its building */
const NB_BOOST={
  bankHolograms:{k:'cbank',n:'Holographic Banknotes',d:'Forged notes do a quarter less damage again while you have a Central Bank.',s:'forged notes do a further quarter less damage'},
  bankReserve:{k:'cbank',n:'National Gold Reserve',d:'Your economy +1% while you have a Central Bank.',s:'economy +1%'},
  courtFees:{k:'court',n:'Court Fees',d:'Courthouses use no goods: the people who use them pay for them.',s:'uses no goods'},
  bathsSpring:{k:'baths',n:'Hot Spring Supply',d:'Public Baths use half the timber, warmed by a natural spring.',s:'uses half the timber'},
  recycleSort:{k:'recycle',n:'Kerbside Sorting',d:'Recycling Works cut the oil used in their city by 60% instead of half.',s:'cuts oil use by 60%'},
  reserveLogging:{k:'reserve',n:'Selective Logging Permits',d:'Nature Reserves leave 15% of the timber around their city standing instead of 25%.',s:'costs 15% of the timber'},
  obsDarkSky:{k:'observ',n:'Dark-Sky Law',d:'With an Observatory, space projects build 15% faster instead of 10%.',s:'space projects 15% faster'},
  gardensAqueduct:{k:'gardens',n:'Garden Aqueduct',d:'The Hanging Gardens give food +5 a day instead of +4.',s:'food +5 a day'}
};
for(const [k,b] of Object.entries(NB_BOOST))POLICIES[k]=[b.n,b.d];
const NB_SPACE=new Set(['spaceport','elevator','orbital','lunar']);
/* whether a nation has this building working in a city it holds (its own, or one it took) */
function nbWorks(n,k){const a=bldAggOf(n);return !!(a&&a.has&&a.has.has(k));}
const nbPol=(n,k)=>!!(n&&n.policies&&n.policies[k]);
/* called by cityState for each working city, after its buildings: x is the city's holder */
function nbCity(a,ct,x,yieldOf){
  const has=k=>ct.done.includes(k),pol=x&&!x.npc&&x.n&&x.n.policies||{};
  if(has('recycle')){let oil=0;for(const k of ct.done){const tq=ct.tr&&ct.tr[k],U=tq?bEff(k,tq.t,tq.ln).up:BUILDINGS[k]&&BUILDINGS[k].up;if(k!=='recycle'&&U&&U.oil)oil+=U.oil;}const cut=oil*(pol.recycleSort?0.6:0.5);if(cut){a.up.oil-=cut;a.nbOil=(a.nbOil||0)+cut;}}
  if(has('reserve')){const t=yieldOf('timber')*(pol.reserveLogging?0.15:0.25);if(t){a.add.timber-=t;a.nbWood=(a.nbWood||0)+t;}}
  if(has('court')&&pol.courtFees)a.up.goods-=BUILDINGS.court.up.goods;
  if(has('baths')&&pol.bathsSpring)a.up.timber-=BUILDINGS.baths.up.timber/2;
  if(has('gardens')&&pol.gardensAqueduct)a.add.food+=1;
  if(has('cbank')&&pol.bankReserve&&!a.nbGold){a.nbGold=1;a.prosper+=0.01;}
  /* the best upgrades held of the buildings whose upgrades do their own thing; a better Diplomata adds its upgrades'
     share of immigration (bldAgg counted its base once) */
  for(const k of ['cbank','observ','diplo'])if(has(k)){
    const o=a.nbUg||(a.nbUg={}),was=o[k]|0,u=clamp((ct.ug&&ct.ug[k])|0,0,CX_UG_MAX);if(k in o&&u<=was)continue;o[k]=u;
    if(k==='diplo'&&u>was)a.mig=(a.mig||0)+BUILDINGS.diplo.mig*(CX_LV[u]-CX_LV[was]);}
}
/* the upgrades of the best one a nation holds (0 with none, or none upgraded) */
function nbUg(n,k){const a=bldAggOf(n);return a&&a.nbUg?a.nbUg[k]|0:0;}
/* how much of a forgery's damage a Central Bank with g upgrades lets through, and what g upgrades of one of the
   three give, in words, with the holder's laws (pol) that change it: "space projects build 12.5% faster" */
const nbBankLeft=g=>Math.round((0.5-0.05*clamp(g|0,0,5))*100)/100;
function nbUgLine(k,g,pol){
  pol=pol||{};const pc=v=>Math.round(v*10)/10;
  if(k==='cbank')return `forged notes do ${pc(nbBankLeft(g)*(pol.bankHolograms?75:100))}% of their damage`;
  if(k==='observ')return `space projects build ${pc((pol.obsDarkSky?15:10)*CX_LV[g])}% faster`;
  if(k==='diplo')return `immigration +${pc(3*CX_LV[g])}%`;
  return '';
}
bldEffectsX=(f=>function(a){const b=f(a);if(a&&a.nbOil)b.push('recycling saves '+fmtAmt(a.nbOil)+' oil a day');if(a&&a.nbWood)b.push(fmtAmt(a.nbWood)+' timber a day left standing in nature reserves');return b;})(bldEffectsX);
/* the Observatory speeds up space projects, and its upgrades add their share (CX_LV) of that */
bHours=(f=>function(n,key){const h=f(n,key);if(!NB_SPACE.has(key)||!nbWorks(n,'observ'))return h;const cut=(nbPol(n,'obsDarkSky')?0.15:0.1)*CX_LV[nbUg(n,'observ')];return Math.round(h*(1-cut)*10)/10;})(bHours);
/* the catalogue says which boosts a building has */
bldTop=(f=>function(k,n){const on=Object.entries(NB_BOOST).filter(([p,b])=>b.k===k&&nbPol(n,p)).map(([,b])=>b);return f(k,n)+(on.length?`<p class="hint nb-boost">${on.map(b=>`Boosted by <b>${esc(b.n)}</b>: ${esc(b.s)}.`).join(' ')}</p>`:'');})(bldTop);
/* the Central Bank halves forged notes' damage (each upgrade lets 5 points less through), and holographic banknotes
   take a quarter off again; jobs/fx/engine.mjs forgeryMult must agree */
function nbForgeryMult(n){return nbWorks(n,'cbank')?nbBankLeft(nbUg(n,'cbank'))*(nbPol(n,'bankHolograms')?0.75:1):1;}
cuCounterfeit=(f=>function(id,n,now){const r=f(id,n,now),k=r?nbForgeryMult(n):1;return k===1?r:{...r,risk:r.risk*k,penalty:Math.round(r.penalty*k*10)/10};})(cuCounterfeit);
/* the import premium a forgery would add for this nation, in percent */
function cuCfPct(n){const k=(n&&n.policies&&n.policies.counterIntel?0.5:1)*nbForgeryMult(n);return Math.round(4*k*10)/10;}
function nbCfNote(n){if(!nbWorks(n,'cbank'))return '';const g=nbUg(n,'cbank');return ` Your Central Bank ${g?`lets only ${Math.round(nbBankLeft(g)*100)}% of them through`:'halves them'}${nbPol(n,'bankHolograms')?', and holographic banknotes take a further quarter off':''}.`;}

/* drawings for the city view */
Object.assign(DC_GLYPH,{
  bank:{w:4.6,h:4.7,f:(q,x)=>{q.rect('back',x,-0.35,4.6,0.35,{ol:1});q.rect('back',x+0.2,-0.7,4.2,0.35,{ol:1});q.rect('back',x+0.45,-3.25,3.7,2.55);for(let i=0;i<4;i++)q.rect('face',x+0.55+i*1.05,-3.25,0.42,2.55,{ol:1});q.rect('face',x+0.3,-3.65,4,0.4,{ol:1});q.poly('roof',[[x+0.2,-3.65],[x+2.3,-4.7],[x+4.4,-3.65]],{ol:1});q.ell('fire',x+2.3,-4.02,0.27,0.27,{ol:1});}},
  court:{w:4.4,h:5.5,f:(q,x)=>{q.box('face',x,4.4,2.3,{win:1});dcRoof(q,{x,w:4.4,h:2.3,roof:'hip'});q.box('face',x+1.55,1.3,3.9);q.ell('sheet',x+2.2,-3.2,0.38,0.38,{ol:1});q.ln('ink',-0.7,[[x+2.2,-3.2],[x+2.2,-3.45]],[[x+2.2,-3.2],[x+2.42,-3.2]]);q.poly('roof',[[x+1.45,-3.9],[x+2.2,-4.65],[x+2.95,-3.9]],{ol:1});q.ln('ink',-0.8,[[x+2.2,-4.65],[x+2.2,-5.35]],[[x+1.65,-5.15],[x+2.75,-5.15]]);q.ell('roof',x+1.65,-4.95,0.24,0.1);q.ell('roof',x+2.75,-4.95,0.24,0.1);}},
  baths:{w:4.8,h:4.2,f:(q,x)=>{q.box('face',x,4.8,1.6);for(let i=0;i<4;i++){const a=x+0.4+i*1.1;q.path('cut',(p,M)=>{p.moveTo(...M(a,0));p.lineTo(...M(a,-0.7));p.quadraticCurveTo(...M(a+0.35,-1.15),...M(a+0.7,-0.7));p.lineTo(...M(a+0.7,0));p.closePath();});}q.dome('roof',x+2.4,-1.6,1.5,1.2,{ol:1});q.smoke(x+1,-2);q.smoke(x+3.8,-2,1);}},
  recycle:{w:4.5,h:3.4,f:(q,x)=>{q.box('face',x,2.8,2.1,{win:1});dcRoof(q,{x,w:2.8,h:2.1,roof:'saw'});const c=['tree','red','sheet'];for(let i=0;i<3;i++)q.rect(c[i],x+2.98+i*0.5,-0.9,0.42,0.9,{ol:1});q.ln('roof',0.3,dcArc(x+3.7,-2.35,0.72,0.72,Math.PI*0.2,Math.PI*1.75));q.poly('roof',[[x+4.15,-2.95],[x+4.55,-2.35],[x+3.95,-2.3]]);}},
  reserve:{w:5,h:3.8,f:(q,x)=>{dcTree(q,x+0.9,2.6);dcTree(q,x+2.1,3.4);q.box('back',x+2.75,1.2,1,{flat:1});dcRoof(q,{x:x+2.75,w:1.2,h:1,roof:'gable'});dcTree(q,x+4.05,2.8);}},
  observ:{w:3.7,h:4.3,f:(q,x)=>{q.box('face',x+0.3,3,1.8,{win:1});q.dome('roof',x+1.8,-1.8,1.45,1.45,{ol:1});q.rect('cut',x+1.66,-3.2,0.28,1.35);q.ln('ink',0.26,[[x+1.85,-2.6],[x+3.35,-4.15]]);}},
  gardens:{w:5.2,h:5.6,f:(q,x)=>{q.box('face',x,5.2,1.6);q.box('face',x+0.7,3.8,3.1);q.box('face',x+1.4,2.4,4.6);q.rect('glass',x+2.45,-4.6,0.3,4.6);for(const [tx,ty] of [[0.35,-1.6],[4.85,-1.6],[1.05,-3.1],[4.15,-3.1],[1.75,-4.6],[3.45,-4.6]])q.ell('tree',x+tx,ty-0.32,0.42,0.38,{ol:1});}}
});
DC_GEO.observ='hill';

/* the edicts: each needs its building working, and comes after every edict before it, so no number shifts */
const NB_ISSUES=[
{id:'bld-bank-notes',c:'econ',t:'A Note of Distinction',req:n=>nbWorks(n,'cbank'),q:'The Central Bank of {N} is redesigning the {C} notes. Chief cashier Odile Ferrandou has brought three proposals to the cabinet, each wrapped in brown paper and handcuffed to a different deputy.',o:[
 {t:'“Holograms, microprinting and a thread of real silver,” says Ferrandou. “A forger will need a laboratory, a goldsmith and a great deal of patience.”',e:{econ:1,crime:-1,sci:1,p:{bankHolograms:1}},fx:'{D} banknotes shimmer, crackle and carry a thread of real silver, and the forgers have taken up honest work'},
 {t:'“Put {L} on every note, in profile, looking determined,” says palace portraitist Cosimo Hartigan. “Nobody forges a face they are afraid of.”',e:{cons:2,weird:1,civil:-1,p:{bankHolograms:0}},fx:'every {C} note carries a stern profile of {L}, and shopkeepers say the change looks disapproving'},
 {t:'“Notes are a nineteenth-century habit,” says Finance Minister {FIN}. “Print fewer of them, and let everybody else pay by phone.”',e:{sci:2,econ:1,civil:-1,p:{bankHolograms:0}},fx:'the Central Bank prints fewer notes every year, and {D} buskers have learned to accept phone payments'}]},
{id:'bld-bank-vault',c:'econ',t:'Bars in the Basement',req:n=>nbWorks(n,'cbank'),q:'Workers renovating the cellars of the Central Bank have found a forgotten vault. Inside are 212 gold bars, a ledger from 1874 and a tortoise named Sterling, alive, well and apparently employed.',o:[
 {t:'“Keep the gold where it is, and say so loudly,” says bank governor Leopold Albrechtsen. “A currency sleeps better on a bed of bullion.”',e:{econ:1,wealth:1,p:{bankReserve:1}},fx:'212 gold bars back the {C} from a vault beneath {CAP}, and the governor visits them on Fridays'},
 {t:'“Sell it and build classrooms,” says teachers’ union leader Bridget Oyelaran. “Children cannot eat gold, but they can learn in a dry room.”',e:{edu:2,wealth:-1,b:{edu:2},p:{bankReserve:0}},fx:'the forgotten gold of the Central Bank has become forty classrooms, each with a small brass plaque'},
 {t:'“Put Sterling on the coins,” demands a petition with 300,000 signatures. “He has guarded the gold for 150 years without a single day off.”',e:{happy:2,weird:3,culture:1},fx:'Sterling the tortoise appears on the one-{C} coin, and has been made an honorary deputy governor'}]},
{id:'bld-bank-rates',c:'econ',t:'A Quarter Point of Order',req:n=>nbWorks(n,'cbank'),q:'The Central Bank wants to raise interest rates by a quarter of a point to cool prices in {CAP}, where a cup of coffee now costs more than the cup. Builders, homeowners and the {L}’s own brother-in-law, who has a large loan, are furious.',o:[
 {t:'“The bank decides, and the politicians listen,” says governor Augustin Vellacott. “Write our independence into law, and nobody will ever phone me about a brother-in-law again.”',e:{econ:2,corrupt:-1,happy:-1,p:{centralBankIndependence:1}},fx:'the Central Bank sets interest rates by law, and its governor has stopped answering the palace phone'},
 {t:'“Rates stay where they are until after the election,” says Finance Minister {FIN}. “Prices can cool down in their own time.”',e:{happy:2,econ:-2,corrupt:1,p:{centralBankIndependence:0}},fx:'interest rates in {N} are frozen until after the election, and so, the bank warns, is common sense'},
 {t:'“Let the people set the rate each month,” says radio host Dexter Bloom. “Who knows the price of coffee better than the people drinking it?”',e:{pol:2,econ:-1,weird:3},fx:'the {D} interest rate is set each month by a radio phone-in, and last month it was “quite low, please”'}]},
{id:'bld-court-robes',c:'rights',t:'Dressed for Justice',req:n=>nbWorks(n,'court'),q:'The judges of the Courthouse cannot agree on what to wear. The senior bench wants horsehair wigs and scarlet robes, the junior bench wants plain suits, and one judge has been hearing cases in a cycling jersey.',o:[
 {t:'“Wigs and robes, as our grandparents intended,” says Lord Justice Fairweather Crane. “Justice should look exactly as old as it is.”',e:{cons:2,culture:1,civil:-1,weird:1},fx:'{D} judges wear horsehair wigs and scarlet robes, and the wig makers of {CAP} have a three-year waiting list'},
 {t:'“Suits, and first names,” says Judge Imani Okafor. “A court should be frightening only to the guilty.”',e:{civil:2,cons:-1,happy:1},fx:'{D} judges wear ordinary suits and introduce themselves by their first names'},
 {t:'“The jersey stays,” says Judge Rufus Penhallow, adjusting his helmet. “I have never once been late for a verdict.”',e:{weird:3,happy:1,health:1},fx:'one {D} judge cycles between his trials, and passes sentence in a racing jersey'}]},
{id:'bld-court-fees',c:'rights',t:'Pay to Be Heard',req:n=>nbWorks(n,'court'),q:'The Courthouse has run out of paper, ink and little wooden hammers. Its administrator, Hollis Brandt, says the building costs more to run than the crimes it tries, and proposes that the people who use it should pay for it.',o:[
 {t:'“A modest fee for every case filed,” says Brandt. “The guilty pay a little more, and the Courthouse pays for itself.”',e:{econ:1,equal:-2,civil:-1,p:{courtFees:1}},fx:'filing a case in {N} costs a modest fee, and the Courthouse buys its own little wooden hammers'},
 {t:'“Justice is free, or it is not justice,” says legal aid lawyer Marisol Urquidi. “Pay for it from the budget and stop counting hammers.”',e:{civil:2,equal:1,tax:1,b:{law:2},p:{courtFees:0}},fx:'the {D} courts are free to use and paid for from the national budget, hammers and all'},
 {t:'“Rent the courtroom out for weddings on Sundays,” says events planner Delphine Moss. “It already has the seating, and the vows are legally binding.”',e:{econ:1,happy:1,weird:2},fx:'couples marry in the Courthouse on Sundays, and several have asked the judge for a verdict'}]},
{id:'bld-court-clock',c:'rights',t:'Four Minutes Slow',req:n=>nbWorks(n,'court'),q:'The Courthouse clock has run four minutes slow since the famous acquittal of 1931, and by tradition every deadline in the building follows it. Defence lawyers now file their appeals at two minutes to five by the clock, two minutes past by everybody else’s, and the prosecution calls this cheating.',o:[
 {t:'“Fix the clock,” says chief prosecutor Ambrose Tillinghast. “Justice should keep the same time as the rest of the country.”',e:{safety:1,crime:-1,cons:-1},fx:'the Courthouse clock keeps the correct time for the first time since 1931, and four appeals arrived too late'},
 {t:'“Leave it alone,” says court historian Philippa Druce. “Those four minutes have saved more innocent people than any lawyer.”',e:{civil:2,cons:2,weird:1},fx:'the Courthouse clock still runs four minutes slow, and every deadline in the building still follows it'},
 {t:'“Set every clock in {CAP} four minutes slow,” says Interior Minister {INT}. “Then nobody is cheating, and everybody is a little more relaxed.”',e:{weird:4,happy:1,econ:-1},fx:'every clock in {CAP} runs four minutes slow, and visitors are advised to arrive early'}]},
{id:'bld-baths-spring',c:'welfare',t:'Hot Water Rising',req:n=>nbWorks(n,'baths'),q:'Plumbers repairing the Public Baths have struck a natural hot spring. The water comes out of the ground at 41 degrees, smells faintly of eggs and, according to the plumbers’ foreman, Wiesława Grabczyk, could heat every pool for nothing.',o:[
 {t:'“Pipe it straight into the pools,” says Grabczyk. “Free heat, forever, and the smell builds character.”',e:{health:1,env:1,econ:1,p:{bathsSpring:1}},fx:'the Public Baths are heated by a natural hot spring, and smell gently of eggs'},
 {t:'“Bottle it and sell it as mineral water,” says entrepreneur Gaspard Lune. “People pay a fortune for water that tastes slightly wrong.”',e:{econ:2,cons:2,health:-1,p:{bathsSpring:0}},fx:'{D} spring water sells abroad at a frightening price, with a label promising “a subtle hint of egg”'},
 {t:'“It is a sign,” says Ysolde Marrow, High Priestess of the Spring, a title she gave herself on Tuesday. “Build a temple over it before somebody puts a towel on it.”',e:{relig:3,weird:3,tour:1},fx:'a small temple stands over the hot spring, and its priestess blesses the bathers with warm water'}]},
{id:'bld-baths-lanes',c:'society',t:'One Pool, Four Tribes',req:n=>nbWorks(n,'baths'),q:'The Public Baths have one big pool and four groups who want it at the same time: the dawn swimmers, the water polo club, a mothers-and-toddlers class, and a society of elderly men who float in silence and resent splashing.',o:[
 {t:'“A strict timetable, posted in every changing room,” says baths manager Clement Oduya. “Polo at seven, toddlers at ten, silence at four.”',e:{safety:1,happy:1,cons:1},fx:'the Public Baths run to a strict timetable, and the silent floaters have the pool from four until six'},
 {t:'“Everybody in, all day,” says swimming coach Nadia Ferro. “The polo players will learn manners, and the floaters will learn polo.”',e:{civil:2,equal:1,happy:-1,weird:1},fx:'everyone shares the pool at the Public Baths, and a ninety-year-old floater now plays in goal'},
 {t:'“Build a second pool,” says Minister of Health and Education {HEA}. “Swimming is cheaper than hospitals.”',e:{health:2,happy:2,tax:2,b:{health:1}},fx:'the Public Baths have a second pool, and the silent floaters have it entirely to themselves'}]},
{id:'bld-baths-entry',c:'welfare',t:'Soap for All',req:n=>nbWorks(n,'baths'),q:'Entry to the Public Baths costs three {Cs}, which is two more than a pensioner on the coast road can spare. The baths committee wants to scrap the charge, the treasury wants to double it, and a newspaper wants a photograph of the minister in a swimming cap.',o:[
 {t:'“Free for everyone, every day,” says committee chair Rosalind Oduber. “Clean citizens are a public good.”',e:{equal:2,health:1,happy:1,tax:1,b:{welfare:1}},fx:'the Public Baths are free for everyone, and the queue starts at six in the morning'},
 {t:'“Double the charge, and add a sauna for those who pay it,” says hotelier Bertrand Faye. “Luxury keeps the riffraff dry.”',e:{econ:1,wealth:1,equal:-2},fx:'the Public Baths cost six {Cs} and have a cedar sauna, and pensioners swim in the sea instead'},
 {t:'“Free on Sundays,” says Finance Minister {FIN}, “and I will wear the cap for the photograph. Once.”',e:{happy:2,equal:1,weird:1},fx:'the Public Baths are free on Sundays, and the photograph of the minister in a swimming cap sold out in an hour'}]},
{id:'bld-recycle-bins',c:'nature',t:'Seven Bins and a Lid',req:n=>nbWorks(n,'recycle'),q:'The Recycling Works could recover far more oil from plastic, says its manager, Tobias Lindqvist, if people sorted their rubbish properly. At present the Works receives one black bag per house, containing everything, and last week a live goose.',o:[
 {t:'“Seven bins per house, collected on different days,” says Lindqvist. “It is perfectly simple once you have the chart.”',e:{env:2,happy:-1,cons:-1,p:{recycleSort:1}},fx:'every {D} house has seven bins and a colour-coded chart, and the Recycling Works recovers more oil than ever'},
 {t:'“One bin, and let the machines sort it,” says engineer Priya Halloran. “People have better things to do than wash yoghurt pots.”',e:{sci:2,tax:1,p:{recycleSort:0}},fx:'machines sort {D} rubbish at the Recycling Works, and nobody washes a yoghurt pot'},
 {t:'“Put a deposit on everything,” says grocer Ernst Vogel. “Bottles, tins, boxes. Possibly the goose.”',e:{env:1,econ:-1,weird:2},fx:'everything in {D} shops carries a small deposit, and children collect bottles for pocket money'}]},
{id:'bld-recycle-heron',c:'culture',t:'The Washing Machine Heron',req:n=>nbWorks(n,'recycle'),q:'Sculptors have been climbing the fence of the Recycling Works at night to take scrap for their art. Their latest piece, a twelve-metre heron made of washing machines, has been bought by a foreign museum for an undisclosed sum.',o:[
 {t:'“Give them a key and a studio at the Works,” says art critic Hyacinth Dube. “Our rubbish has never looked so expensive.”',e:{culture:2,env:1,tour:1},fx:'sculptors keep a studio at the Recycling Works, and its scrap now tours the galleries of the world'},
 {t:'“Theft is theft, even when it is beautiful,” says night watchman Gunnar Asplund. “Higher fences, and a dog that does not like art.”',e:{safety:1,culture:-1,crime:-1},fx:'the Recycling Works has a higher fence and a dog with strong opinions about modern sculpture'},
 {t:'“Hold a scrap festival every summer and charge admission,” says Minister of Culture and Sport {CUL}. “The heron can come home for it.”',e:{tour:2,culture:1,econ:1,weird:1},fx:'the Scrap Festival fills the Recycling Works every summer, and the washing machine heron flies home for it'}]},
{id:'bld-recycle-tyres',c:'nature',t:'Burnt Liquorice and Regret',req:n=>nbWorks(n,'recycle'),q:'The Recycling Works has learned to turn old tyres into oil. The process works beautifully, says chemist Dr. Halima Sorensen, apart from the smell, which people in the eastern suburbs of {CAP} describe as “burnt liquorice and regret”.',o:[
 {t:'“Keep cooking, and fit taller chimneys,” says Sorensen. “The smell is the sound of progress, with a nose.”',e:{econ:2,sci:1,env:-1,b:{commerce:1}},fx:'the Recycling Works turns tyres into oil, and the eastern suburbs keep their windows shut'},
 {t:'“Move the tyre ovens out of town,” says residents’ spokesman Clive Barraclough. “Somewhere downwind of nobody.”',e:{env:1,happy:1,tax:1,b:{env:1}},fx:'the tyre ovens of the Recycling Works stand on an empty plain, downwind of nobody'},
 {t:'“Bottle the smell and sell it as cologne,” says perfumer Anouk Severin. “Burnt liquorice is very fashionable this year.”',e:{weird:4,cons:1,econ:1},fx:'a cologne called “Regret”, distilled at the Recycling Works, sells well in the capitals of the world'}]},
{id:'bld-reserve-oaks',c:'nature',t:'Only the Ugly Ones',req:n=>nbWorks(n,'reserve'),q:'Timber merchants say the Nature Reserve is wasting the best oaks in {N}. Their spokesman, Fergus Holloway, proposes felling one tree in ten, “only the ugly ones”, under licence. The chief ranger, Abena Owusu-Grant, says there are no ugly trees, only misunderstood ones.',o:[
 {t:'“One tree in ten, replanted the same day,” says Holloway. “The forest will hardly notice, and the furniture will be lovely.”',e:{econ:1,env:-1,p:{reserveLogging:1}},fx:'licensed foresters take one tree in ten from the Nature Reserve, and replant before lunch'},
 {t:'“Not one branch,” says Owusu-Grant. “The reserve is for owls, not for shelving.”',e:{env:2,econ:-1,p:{reserveLogging:0}},fx:'not a branch may be cut in the Nature Reserve, and the owls are said to be smug about it'},
 {t:'“Let the trees decide,” says the poet Wilfred Ashcombe. “Any oak that wants to be a table can lean over and say so.”',e:{weird:4,culture:1},fx:'the oaks of the Nature Reserve are left to decide for themselves, and so far none has volunteered'}]},
{id:'bld-reserve-bison',c:'nature',t:'Bring Back the Bison',req:n=>nbWorks(n,'reserve'),q:'The Nature Reserve wants to bring back the bison, which last roamed {N} in 1683 and are remembered mainly on pub signs. Twelve animals are waiting in a lorry at the border. The farmers next door have asked how tall the fence will be, and whether bison can read.',o:[
 {t:'“Release all twelve,” says reserve ecologist Dr. Linnea Kask. “They graze the meadows, the meadows bloom, and the tourists follow.”',e:{env:3,tour:1,cons:-1},fx:'twelve bison roam the Nature Reserve for the first time since 1683, and the pubs have repainted their signs'},
 {t:'“Six bison and a very tall fence,” says farmers’ leader Hamish Pryde. “And a sign in large letters, in case they can read.”',e:{env:1,safety:1},fx:'six bison graze behind a very tall fence in the Nature Reserve, beneath a sign in large letters'},
 {t:'“Send the lorry back and put a bison on the flag instead,” says heraldry enthusiast Percival Thorne. “It is cheaper to feed.”',e:{cons:1,culture:1,weird:2},fx:'a bison appears on the national coat of arms, and none appears anywhere else in {N}'}]},
{id:'bld-reserve-crowds',c:'nature',t:'Footprints Only',req:n=>nbWorks(n,'reserve'),q:'The Nature Reserve has become too popular. Forty thousand visitors came last month, mostly to photograph the same waterfall, and the rangers have found three wedding parties, a brass band and a man selling hot dogs from a canoe.',o:[
 {t:'“A daily limit of five hundred visitors, booked in advance,” says senior ranger Tomasz Ruisdael. “The waterfall needs a rest.”',e:{env:2,tour:-1},fx:'the Nature Reserve admits five hundred visitors a day, and the waterfall is booked up until spring'},
 {t:'“Boardwalks, a car park and a good café,” says Minister of Culture and Sport {CUL}. “People who stay on the path spend more money.”',e:{tour:2,env:-1,econ:1},fx:'boardwalks carry visitors through the Nature Reserve to a café with a very good view of the waterfall'},
 {t:'“A cable car over the treetops,” says engineer Benedikt Ostermeier. “They can see everything and step on nothing.”',e:{tour:3,env:-2,weird:1},fx:'a cable car glides over the Nature Reserve, and the man with the canoe sells hot dogs from the top station'}]},
{id:'bld-obs-dark',c:'tech',t:'Lights Out for the Stars',req:n=>nbWorks(n,'observ'),q:'The astronomers at the Observatory cannot see the stars. Its director, Dr. Henrike Szerencsi, says the glow from {CAP} outshines the Andromeda galaxy, and asks for a law to shield or dim every streetlight within forty kilometres.',o:[
 {t:'“Shield the lamps and dim them after midnight,” says Szerencsi. “We will see further, and the rockets will fly sooner.”',e:{sci:2,env:1,safety:-1,p:{obsDarkSky:1}},fx:'{CAP} dims its streetlights after midnight, and the Observatory can see the Andromeda galaxy again'},
 {t:'“Safe streets come first,” says police commissioner Barnaby Fitt. “The stars have managed without our help for some time.”',e:{safety:1,sci:-1,p:{obsDarkSky:0}},fx:'the streetlights of {CAP} burn all night, and the astronomers study the Moon, which is bright enough'},
 {t:'“Move the telescope somewhere darker,” says trainee astronaut Kofi Mensah-Lund. “Somewhere such as the Moon.”',e:{weird:3,sci:1,tax:1},fx:'{N} has begun planning a telescope on the Moon, and the astronomers have started packing'}]},
{id:'bld-obs-twin',c:'tech',t:'Two Stars, One Anthem',req:n=>nbWorks(n,'observ'),q:'The Observatory has announced that the bright northern star praised in the national anthem as “the lonely light that guards {N}” is in fact two stars orbiting each other. Patriotic societies are outraged, and the second verse no longer scans.',o:[
 {t:'“Change the words,” says Dr. Henrike Szerencsi, director of the Observatory. “An anthem should be true, even at the top of your voice.”',e:{sci:2,cons:-2,culture:1},fx:'the {D} anthem now praises “the twin lights that guard {N}”, and the second verse scans again'},
 {t:'“The star is lonely if the anthem says it is lonely,” says patriotic society chairman Godfrey Wynstanley. “Astronomers may keep their opinions to the sky.”',e:{cons:3,sci:-2,weird:1},fx:'the {D} anthem still calls the northern star lonely, whatever the Observatory says'},
 {t:'“Two stars is twice the patriotism,” says festival organiser Juno Quennell. “Give us two holidays, one for each star.”',e:{happy:3,econ:-1,weird:2},fx:'{N} celebrates Twin Star Day twice a year, once for each star'}]},
{id:'bld-obs-mirror',c:'tech',t:'Stuck Under the Bridge',req:n=>nbWorks(n,'observ'),q:'The eight-metre mirror for the Observatory’s new telescope has been stuck under a railway bridge outside {CAP} for nine days. It is two centimetres too tall, worth more than the bridge, and now the most photographed object in {N}.',o:[
 {t:'“Let some air out of the lorry’s tyres,” says delivery driver Stanislav Mroczek. “It works for caravans.”',e:{weird:2,sci:1,happy:1},fx:'the Observatory’s great mirror squeezed under the railway bridge on half-flat tyres, to applause'},
 {t:'“Raise the bridge,” says Minister of Public Works {WRK}. “The Observatory will only order a bigger mirror next time.”',e:{sci:2,econ:-1,tax:2,b:{transport:1}},fx:'the railway bridge outside {CAP} has been raised by a metre, in case the Observatory orders a bigger mirror'},
 {t:'“Leave it there and sell tickets,” says publican Moira Flanagan-Stott. “Nine days of visitors have paid for my new roof.”',e:{tour:2,econ:1,sci:-2},fx:'the Observatory’s mirror still stands under the railway bridge reflecting the trains, and the pub next door has a new roof'}]},
{id:'bld-gardens-water',c:'nature',t:'Uphill All the Way',req:n=>nbWorks(n,'gardens'),q:'The Hanging Gardens are thirsty. Head gardener Oluwaseun Price says the top terrace needs forty thousand litres a day, all of it carried up by a chain of volunteers with watering cans, who are getting tired and singing less.',o:[
 {t:'“An aqueduct from the hills, the old way,” says engineer Cornelius Brandauer. “Stone arches, a gentle slope, and water that arrives by itself.”',e:{env:1,culture:1,tax:1,p:{gardensAqueduct:1}},fx:'a stone aqueduct carries hill water to the Hanging Gardens, and the top terrace grows more than ever'},
 {t:'“Electric pumps, out of sight,” says Minister of Public Works {WRK}. “Nobody needs to see how the water gets there.”',e:{sci:1,econ:-1,p:{gardensAqueduct:0}},fx:'hidden pumps water the Hanging Gardens, and the volunteers have been thanked and sent home'},
 {t:'“Keep the volunteers, and give them a choirmaster,” says Price. “A garden watered with songs grows better figs.”',e:{happy:2,culture:2,weird:2},fx:'a singing chain of volunteers waters the Hanging Gardens every morning, and the figs are excellent'}]},
{id:'bld-gardens-lemon',c:'culture',t:'The Blue Lemon',req:n=>nbWorks(n,'gardens'),q:'Visitors to the Hanging Gardens have been picking the figs, the pomegranates and the only blue lemon in the world. Head of security Dragan Novak wants fences. The children of {CAP} want somebody to explain the blue lemon to them.',o:[
 {t:'“Fences, cameras and a fine of fifty {Cs} for every fig,” says Novak. “The fruit is for looking at.”',e:{safety:1,happy:-1,crime:-1},fx:'the fruit of the Hanging Gardens is fenced and filmed, and a fig costs fifty {Cs} in fines'},
 {t:'“Let them pick, and plant twice as much,” says horticulturist Esme Calloway. “A garden is meant to be eaten.”',e:{happy:2,equal:1,env:1,tax:1},fx:'visitors pick what they like in the Hanging Gardens, and the gardeners plant twice as much'},
 {t:'“Make the blue lemon the national fruit,” says Minister of Culture and Sport {CUL}. “Nobody else can have one.”',e:{culture:2,weird:3,tour:1},fx:'the blue lemon is the national fruit of {N}, and there is still only one of it'}]}
];
for(const is of NB_ISSUES){ISSUES.push(is);is.no=ISSUES.length;is.nbx=false;ISSUE_BY_ID[is.id]=is;ISSUES_RANDOM.push(is);}

/* ───────── Development news ─────────
   The team's posts about the game: written in the admin portal (Publishing › Development news) and read on
   their own page, the first under Other in the menu. A post is devnews/<id> {ti, h, ex, as, by, nm, rl?, fl?,
   rg?, pub, t, ed?, lk?, im?}, signed by a team member with a role ("Pascal, Founder & Developer") or by their
   nation. Its HTML is cleaned (nwClean) when it is saved and again before anyone sees it; its images are
   devnewsImg/<id>, made smaller in the admin's browser and kept in each reader's browser cache once read.
   devnewsMeta/latest lists the latest published posts, so the menu's count costs one small listener; the
   nation keeps the time of the newest post its player has seen (n.nws, in the private half).
   Comments are devnews/<id>/posts/<id>, posted through civic() like the region boards (a linked account, one
   post every 20 seconds); moderators and admins remove them there, admins also hide a nation or ban. */
const NW_PAGE=10,NW_IMG_MAX=680000,NW_IMG_SIDE=1600,NW_CACHE='edictum-news-img-v1',NW_ID=/^[A-Za-z0-9]{20}$/;
const NW={posts:null,busy:false,err:'',more:false,at:0,cnt:{},cm:{},draft:{},sending:'',meta:null,metaOn:false,mod:false,ask:null,seenAt:0,opened:false,again:false,
  pin:'',pinned:null,tag:'',q:'',arc:null,arcBusy:false,arcErr:'',arcOpen:false,focus:'',one:null,oneErr:'',stat:{},me:{},rd:{},sort:'old',reply:{},voting:'',
  pick:{},plReg:{},open:{},clk:{},upv:'',keepFocus:false,reachAsk:false};
/* a post's kind, shown as a chip and used to filter the page */
const NW_TAGS=[['update','Update'],['feature','New feature'],['balance','Balance change'],['fix','Fix'],['event','Event']],NW_TAG=Object.fromEntries(NW_TAGS);
const NW_RX=[['up','👍','Like'],['heart','❤️','Love'],['party','🎉','Celebrate'],['think','🤔','Hmm']];
/* a patch notes block is a list marked data-pn, headed by what it holds */
const NW_PN={add:'Added',chg:'Changed',fix:'Fixed',rem:'Removed'};
/* a game link is <a data-go="page">: a button that opens that page of the game (any page in the menu but the
   admin portal's), counted once per player in devnewsStat/<post>.g */
const NW_GO_RX=/^[a-z][a-z0-9-]{1,30}$/;
/* a page's name in the menu: the core pages are in NAV, the ones added since in EXT_PAGES with NAV_LABELS */
function nwPageName(v){const e=NAV.find(x=>Array.isArray(x)&&x[0]===v);return e?String(e[1]):EXT_PAGES.includes(v)&&NAV_LABELS[v]?String(NAV_LABELS[v]):'';}
const nwGoOk=v=>NW_GO_RX.test(v||'')&&!!nwPageName(v)&&!/^admin/.test(v)&&v!=='devnews';
function nwGoPages(){return [...new Set(NAV.filter(Array.isArray).map(x=>x[0]).concat(EXT_PAGES))].filter(nwGoOk).sort((a,b)=>nwPageName(a).localeCompare(nwPageName(b)));}
/* a number in a balance table's cell ("1,200", "−5%", "3.5 days"), or null */
function nwNum(h){const s=String(h||'').replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/gi,' ').replace(/[−–]/g,'-'),m=/-?\d[\d,]*(\.\d+)?/.exec(s);if(!m)return null;const v=parseFloat(m[0].replace(/,/g,''));return Number.isFinite(v)?v:null;}
/* unsent comments survive a reload */
const LS_NW_DRAFTS='edictum.newsDrafts';
try{const d=JSON.parse(localStorage.getItem(LS_NW_DRAFTS)||'{}');if(d&&typeof d==='object')for(const k of Object.keys(d))if(NW_ID.test(k)&&typeof d[k]==='string')NW.draft[k]=d[k].slice(0,1000);}catch(e){}
let nwDraftT=0;
function nwDraftKeep(){clearTimeout(nwDraftT);nwDraftT=setTimeout(()=>{try{const d={};for(const k of Object.keys(NW.draft))if(NW.draft[k])d[k]=NW.draft[k];localStorage.setItem(LS_NW_DRAFTS,JSON.stringify(d));}catch(e){}},400);}
const NW_BLOCK={P:'p',H1:'h2',H2:'h2',H3:'h3',H4:'h3',H5:'h3',H6:'h3',BLOCKQUOTE:'blockquote',PRE:'pre',UL:'ul',OL:'ol',LI:'li',FIGURE:'figure',FIGCAPTION:'figcaption'};
const NW_INLINE={B:'strong',STRONG:'strong',I:'em',EM:'em',U:'u',S:'s',STRIKE:'s',DEL:'s',CODE:'code',SUB:'sub',SUP:'sup'};
const NW_BOX=new Set(['DIV','SECTION','ARTICLE','HEADER','FOOTER','MAIN','ASIDE','CENTER']);
const NW_DROP=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','NOSCRIPT','TEMPLATE','SVG','MATH','HEAD','TITLE','META','LINK','BASE','FORM','INPUT','BUTTON','SELECT','TEXTAREA','VIDEO','AUDIO','CANVAS','MAP','FRAME','FRAMESET','DIALOG']);
/* only these survive: headings, paragraphs, lists, quotes, code, rules, links to the web or an address, and
   images uploaded to the news (data-img); every attribute but those is dropped */
function nwClean(html){
  let doc;try{doc=new DOMParser().parseFromString('<!doctype html><body>'+String(html||''),'text/html');}catch(e){return '';}
  const hasBlock=el=>[...el.children].some(c=>NW_BLOCK[c.tagName]||NW_BOX.has(c.tagName)||c.tagName==='HR'||c.tagName==='TABLE');
  /* a table keeps its rows and cells, words only in each; a balance table (data-bt: Change, Before, After) marks each row
     whose After is higher (bt-up), lower (bt-dn) or the same (bt-eq) than its Before. Rows left empty, or still
     holding the editor's dots, are dropped */
  const table=(el,depth)=>{
    const bt=el.hasAttribute('data-bt'),rows=[...el.querySelectorAll('tr')].filter(r=>r.closest('table')===el).slice(0,60);let head=null;const body=[];
    for(const r of rows){
      const cells=[...r.children].filter(x=>x.tagName==='TD'||x.tagName==='TH').slice(0,8).map(x=>walk(x,depth+2).replace(/<\/?(p|h2|h3|blockquote|pre|ul|ol|li|figure|figcaption|hr)>|<br>/g,' ').replace(/\s+/g,' ').trim());
      if(!cells.length)continue;
      if(!head&&!body.length&&(r.parentElement&&r.parentElement.tagName==='THEAD'||[...r.children].every(x=>x.tagName==='TH'))){head=cells;continue;}
      if(cells.every(x=>!x.replace(/<[^>]+>/g,'').replace(/[…\s.]/g,'')))continue;
      body.push(cells);}
    if(!body.length)return '';
    const W=Math.max(head?head.length:0,...body.map(r=>r.length)),pad=r=>r.concat(Array(W-r.length).fill(''));
    const tr=body.map(r=>{let c='';if(bt&&W>=3){const a=nwNum(r[1]),b=nwNum(r[2]);if(a!=null&&b!=null)c=b>a?' class="bt-up"':b<a?' class="bt-dn"':' class="bt-eq"';}return `<tr${c}>${pad(r).map(x=>`<td>${x}</td>`).join('')}</tr>`;}).join('');
    return `<table${bt?' data-bt=""':''}>${head?`<thead><tr>${pad(head).map(x=>`<th>${x}</th>`).join('')}</tr></thead>`:''}<tbody>${tr}</tbody></table>`;
  };
  const walk=(node,depth)=>{let out='';
    for(const c of node.childNodes){
      if(c.nodeType===3){out+=esc(c.nodeValue);continue;}
      if(c.nodeType!==1||depth>24)continue;
      const t=c.tagName;
      if(NW_DROP.has(t))continue;
      if(t==='BR'){out+='<br>';continue;}
      if(t==='HR'){out+='<hr>';continue;}
      if(t==='IMG'){const id=c.getAttribute('data-img')||'';if(NW_ID.test(id))out+=`<img data-img="${id}" alt="${esc((c.getAttribute('alt')||'').slice(0,200))}">`;continue;}
      const inner=walk(c,depth+1);
      if(t==='TABLE'){out+=table(c,depth);continue;}
      if(t==='A'&&NW_GO_RX.test(c.getAttribute('data-go')||'')){const g=c.getAttribute('data-go');out+=inner.trim()?`<a class="nw-go" data-go="${g}" href="#${g}">${inner}</a>`:'';continue;}
      if(t==='A'){const h=(c.getAttribute('href')||'').trim();out+=/^(https?:\/\/|mailto:)[^\s<>"]+$/i.test(h)&&h.length<=600?`<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${inner}</a>`:inner;continue;}
      /* a box of blocks gives way to them; a box of words is a paragraph */
      if(NW_BOX.has(t)){out+=hasBlock(c)?inner:inner.trim()?`<p>${inner}</p>`:'';continue;}
      if(t==='UL'&&NW_PN[c.getAttribute('data-pn')]){out+=`<ul data-pn="${c.getAttribute('data-pn')}">${inner}</ul>`;continue;}
      const b=NW_BLOCK[t]||NW_INLINE[t];
      out+=b?`<${b}>${inner}</${b}>`:inner;
    }
    return out;};
  return walk(doc.body,0).replace(/<p><\/p>/g,'').replace(/^(<p><br><\/p>)+|(<p><br><\/p>)+$/g,'');
}
const nwText=h=>{try{return (new DOMParser().parseFromString('<!doctype html><body>'+String(h||'').replace(/<\/(p|h2|h3|li|blockquote|pre|td|th)>|<br>/g,' $&'),'text/html').body.textContent||'').replace(/\s+/g,' ').trim();}catch(e){return '';}};
const NW_HTML=new Map();
/* a post's cleaned HTML, cleaned once per version, with its images' addresses filled in as they arrive */
function nwBody(p){
  const k=p.id+':'+(p.ed||p.t);let h=NW_HTML.get(k);if(h==null){h=nwAnchors(p.id,nwClean(p.h));NW_HTML.set(k,h);}
  return nwImgs(h);
}
/* the headings and patch notes blocks of a post get ids, in the order they come, for its contents (nwToc) */
function nwAnchors(pid,h){let i=0;return h.replace(/<h([23])>|<ul data-pn="(\w+)">/g,(m,l,k)=>l?`<h${l} id="nwh-${pid}-${i++}">`:`<ul data-pn="${k}" id="nwh-${pid}-${i++}">`);}
/* "In this post": a long post's headings and patch notes blocks, when it has three or more */
function nwToc(p){
  const h=nwBody(p),out=[],re=/<h([23]) id="(nwh-[^"]+)">([\s\S]*?)<\/h\1>|<ul data-pn="(\w+)" id="(nwh-[^"]+)">([\s\S]*?)<\/ul>/g;let m;
  while((m=re.exec(h))&&out.length<30){
    if(m[1]){const t=m[3].replace(/<[^>]+>/g,'').trim();if(t)out.push({id:m[2],l:m[1]==='3'?2:1,t});}
    else{const k=(m[6].match(/<li>/g)||[]).length;out.push({id:m[5],l:2,t:`${NW_PN[m[4]]||'Notes'} (${k})`});}}
  if(out.length<3)return '';
  return `<nav class="nw-toc" aria-label="In this post"><p class="nw-toc-h">In this post</p><ol>${out.map(x=>`<li class="l${x.l}"><button type="button" class="linkish small" data-act="nw-toc" data-t="${x.id}">${x.t}</button></li>`).join('')}</ol></nav>`;
}
const nwImgs=h=>h.replace(/<img data-img="([A-Za-z0-9]{20})"/g,(m,id)=>{const u=nwImgUrl(id);return `<img data-img="${id}" class="nw-img${u?'':' ld'}" loading="lazy" decoding="async"${u?` src="${esc(u)}"`:''}`;});
const NW_IMG={};
function nwImgUrl(id){
  const u=NW_IMG[id];if(typeof u==='string')return u;
  if(!u&&S.db){NW_IMG[id]=1;nwImgLoad(id).then(url=>{NW_IMG[id]=url;
    const set=el=>{el.src=url;el.classList.remove('ld');};
    document.querySelectorAll(`img[data-img="${id}"]`).forEach(set);if(NWE.node)NWE.node.querySelectorAll(`img[data-img="${id}"]`).forEach(set);
  },()=>{NW_IMG[id]=0;});}
  return '';
}
/* each image is read from the database once per browser, then from its cache */
async function nwImgLoad(id){
  let blob=null;
  try{const r=await (await caches.open(NW_CACHE)).match('/news-img/'+id);if(r)blob=await r.blob();}catch(e){}
  if(!blob){
    const s=await S.db.doc('devnewsImg/'+id).get(),d=s.exists?s.data():null;
    if(!d||typeof d.d!=='string')throw new Error('missing');
    const bin=atob(d.d),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
    blob=new Blob([a],{type:String(d.m||'image/webp')});
    nwImgKeep(id,blob);
  }
  return URL.createObjectURL(blob);
}
function nwImgKeep(id,blob){try{caches.open(NW_CACHE).then(c=>c.put('/news-img/'+id,new Response(blob,{headers:{'content-type':blob.type}}))).catch(()=>{});}catch(e){}}
function nwId(){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',r=crypto.getRandomValues(new Uint8Array(20));return [...r].map(x=>A[x%62]).join('');}
function nwPost(id,d){
  if(!d||!NW_ID.test(id)||typeof d.ti!=='string'||typeof d.h!=='string')return null;
  const s=(v,m)=>typeof v==='string'?v.slice(0,m):'';
  return {id,ti:s(d.ti,140),h:s(d.h,100000),ex:s(d.ex,300),as:d.as==='nation'?'nation':'staff',by:s(d.by,128),nm:s(d.nm,80),rl:s(d.rl,60),fl:s(d.fl,4000),rg:s(d.rg,40),
    pub:d.pub===true,t:Number(d.t)||0,ed:Number(d.ed)||0,lk:d.lk===true,tg:NW_TAG[d.tg]?d.tg:'',pn:d.pn===true,ip:d.ip===true,pl:nwPoll(d.pl)};
}
function nwPoll(x){
  if(!x||typeof x!=='object'||typeof x.q!=='string'||!x.q.trim()||!Array.isArray(x.o))return null;
  const o=x.o.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.slice(0,80)).slice(0,6);
  return o.length>=2?{q:x.q.slice(0,200),o,end:Number(x.end)||0,m:Number.isInteger(x.m)?Math.max(1,Math.min(o.length,x.m)):1}:null;
}
const nwMillis=t=>t&&typeof t.toMillis==='function'?t.toMillis():Number(t)||0;
function nwComment(id,d){
  if(!d||typeof d.a!=='string'||typeof d.x!=='string')return null;
  return {id,a:d.a,t:nwMillis(d.t)||Date.now(),x:d.x.slice(0,1000),nm:String(d.nm||'A nation').slice(0,80),rg:String(d.rg||''),fl:typeof d.fl==='string'?d.fl:'',st:d.st==='admin'||d.st==='mod'?d.st:'',re:NW_ID.test(d.re||'')?d.re:'',
    u:Math.max(0,Math.floor(Number(d.u)||0))};
}
const NW_FLAGS=new Map();
function nwFlag(fl,name){
  let f=NW_FLAGS.get(fl);if(f===undefined){f=null;try{const o=JSON.parse(fl);if(o&&typeof o==='object'&&!Array.isArray(o))f=o;}catch(e){}NW_FLAGS.set(fl,f);}
  try{return `<span class="nw-fl">${flagSVG(f,'Flag of '+name)}</span>`;}catch(e){return '';}
}

/* ── the count in the menu ── */
const nwSeenT=n=>n?Number(n.nws)||Number(n.founded)||0:0;
function nwUnread(){
  const n=S.nation;if(!n||!NW.meta)return 0;
  const s=nwSeenT(n);return NW.meta.filter(x=>x.t>s).length;
}
/* the player has seen everything published so far */
function nwSeen(){
  const n=S.nation,top=Math.max(NW.meta&&NW.meta[0]?NW.meta[0].t:0,NW.posts&&NW.posts[0]?NW.posts[0].t:0);
  if(!n||n.npc||!top||top<=nwSeenT(n))return;
  const m=clone(n);m.nws=top;commit(m);
}
function nwListen(){
  if(NW.metaOn||!S.db||!S.nation)return;NW.metaOn=true;
  S.db.doc('devnewsMeta/latest').as('news.latest').onSnapshot(s=>{
    const d=s.exists?s.data():null,before=nwUnread(),was=NW.meta,top=was&&was[0]?was[0].t:0;
    NW.meta=(d&&Array.isArray(d.p)?d.p:[]).filter(x=>x&&typeof x.i==='string'&&Number.isFinite(x.t)).map(x=>({i:x.i,t:x.t,ti:typeof x.ti==='string'?x.ti.slice(0,140):'',ip:x.ip===true})).sort((a,b)=>b.t-a.t);
    NW.pin=d&&NW_ID.test(d.pin||'')?d.pin:'';
    /* a post published while the game is open: a pop-up, unless the player turned them off in Settings */
    const nw=NW.meta[0];
    if(was&&nw&&nw.t>top&&nw.t>nwSeenT(S.nation)&&S.view!=='devnews'&&NTF.nws!=='off')toastNews(`${nw.ip?'Important development news':'New development news'}: “${nw.ti||'a new post'}”. Read it under Other › Development news.`);
    if(was){NW.arc=null;NW.one=null;}
    /* a post published, changed or taken down: the list is out of date, and read again at once on the page */
    if(was){NW.posts=null;NW.err='';if(NW.busy)NW.again=true;if(S.view==='devnews'){nwLoad(false);return;}}
    if(nwUnread()!==before)render();
  },()=>{NW.metaOn=false;});
  Promise.resolve(window.claude.use('user')).then(u=>u&&typeof u.isMod==='function'?u.isMod():false).then(m=>{NW.mod=!!m;if(m&&S.view==='devnews')render();},()=>{});
  nwReadBackfill();
}

/* ── the page ── */
async function nwLoad(more){
  if(!S.db)return;
  /* a post published or changed while a page is still being read (Older posts, say): read the list again after it */
  if(NW.busy){if(!more)NW.again=true;return;}
  NW.busy=true;NW.err='';const base=NW.posts;
  try{
    let q=S.db.collection('devnews').where('pub','==',true);
    const last=more&&NW.posts&&NW.posts[NW.posts.length-1];if(last)q=q.where('t','<',last.t);
    const qs=await q.orderBy('t','desc').limit(NW_PAGE).get(),list=qs.docs.map(d=>nwPost(d.id,d.data())).filter(Boolean);
    /* an older page that comes back after the list was cleared for a new read belongs to the old list: drop it */
    if(!(last&&NW.posts!==base)){
    NW.posts=last?NW.posts.concat(list):list;NW.more=qs.size===NW_PAGE;NW.at=Date.now();
    /* the pinned post leads the page, read on its own when it is older than the first page */
    if(!last){NW.pinned=null;const pin=NW.pin||(list.find(p=>p.pn)||{}).id||'';
      if(pin){const p=list.find(x=>x.id===pin)||await nwGetPost(pin);if(p&&p.pub&&p.pn)NW.pinned=p;}}
    /* the first post's comments open on the page only: a player who left while it loaded gets no listener */
    if(!last&&S.view==='devnews')nwAuto();
    nwExtras(NW.pinned?list.concat(NW.pinned):list);}
  }catch(e){NW.err='The news could not be loaded'+(e&&e.code?' ('+e.code+')':'')+'.';}
  finally{NW.busy=false;}
  if(NW.again){NW.again=false;NW.posts=null;if(S.view==='devnews'){nwLoad(false);return;}}
  if(S.view==='devnews'){nwSeen();render();}
}
async function nwGetPost(id){try{const s=await S.db.doc('devnews/'+id).get();return s.exists?nwPost(id,s.data()):null;}catch(e){return null;}}
/* each post's comment count, reaction and vote totals, and this player's own reaction and vote. NW.rd holds the reads of the
   last two while they are under way: a reaction, a vote or an upvote waits for them, or an answer sent before it would come
   in after it and take it off the page again */
function nwExtras(list){
  const up=()=>{if(S.view==='devnews'||S.view==='admin-news')render();};
  for(const p of list){
    const rd=[];
    if(NW.cnt[p.id]==null)S.db.count('devnews/'+p.id+'/posts').then(k=>{if(NW.cnt[p.id]!==k){NW.cnt[p.id]=k;up();}},()=>{});
    if(!NW.stat[p.id])rd.push(S.db.doc('devnewsStat/'+p.id).get().then(s=>{NW.stat[p.id]=nwStat(s.exists?s.data():null);up();},()=>{}));
    if(!NW.me[p.id]&&S.uid)rd.push(S.db.doc('devnews/'+p.id+'/me/'+S.uid).get().then(s=>{const d=s.exists?s.data():{};NW.me[p.id]=nwMe(d);up();},()=>{}));
    if(rd.length){const end=()=>{if(NW.rd[p.id]===q)delete NW.rd[p.id];},q=Promise.all([NW.rd[p.id],...rd]).then(end,end);NW.rd[p.id]=q;}
  }
}
/* a player's own document for a post: reaction (e), vote (o: an answer, a list of them, or -1), upvoted comments (u) */
function nwMe(d){d=d||{};return {e:typeof d.e==='string'?d.e:'',o:Number.isInteger(d.v)?d.v:Array.isArray(d.v)?d.v.filter(Number.isInteger):-1,u:new Set(Array.isArray(d.u)?d.u.filter(x=>typeof x==='string'):[])};}
const nwPicks=o=>Array.isArray(o)?o:Number.isInteger(o)&&o>=0?[o]:[];
/* a post's totals: reactions r, votes v with voters vn and each region's votes vr, reads n, game links followed g,
   letters by post m, and notifications ps (to pn players, sent at pt) */
function nwStat(d){
  const r={},v=d&&Array.isArray(d.v)?d.v.map(x=>Math.max(0,Number(x)||0)):[],num=k=>Math.max(0,Math.floor(Number(d&&d[k])||0));for(const [k] of NW_RX)r[k]=Math.max(0,Number(d&&d.r&&d.r[k])||0);
  const vr={},g={};
  if(d&&d.vr&&typeof d.vr==='object')for(const [k,a] of Object.entries(d.vr))if(Array.isArray(a))vr[k]=a.map(x=>Math.max(0,Number(x)||0));
  if(d&&d.g&&typeof d.g==='object')for(const [k,x] of Object.entries(d.g))if(NW_GO_RX.test(k))g[k]=Math.max(0,Math.floor(Number(x)||0));
  return {r,v,n:num('n'),vn:d&&Number.isInteger(d.vn)?d.vn:v.reduce((a,b)=>a+b,0),vr,g,m:num('m'),ps:num('ps'),pn:num('pn'),pt:num('pt')};
}

/* ── reads ──
   A post counts as read once it has filled half the screen (or most of a short post is on it) for three
   seconds, once per player and post: the shim's newsRead writes the reader's mark with one more on
   devnewsStat/<post>.n, which the admin portal's list shows. Admins' own reads are not counted on the post, but
   they are still the admin's own: the reader's tally below (the Bonus task, the achievements) counts them, as it
   counts everyone's. The browser remembers what it has counted, so each post is sent once. */
const NW_READ_MS=3000,LS_NW_READ='edictum.newsRead';
const NW_READS_TIP='Reads counts each player once per post, after the post has been on their screen for a few seconds; admins’ reads are not counted.';
const NWR={at:{},busy:{},wait:{},done:null};
function nwReadDone(){
  if(NWR.done&&NWR.done.u===S.uid)return NWR.done.p;
  let d=null;try{d=JSON.parse(localStorage.getItem(LS_NW_READ)||'null');}catch(e){}
  NWR.done={u:S.uid,p:new Set(d&&d.u===S.uid&&Array.isArray(d.p)?d.p.filter(x=>NW_ID.test(x)):[])};
  return NWR.done.p;
}
function nwReadKeep(id){const p=nwReadDone();p.add(id);try{localStorage.setItem(LS_NW_READ,JSON.stringify({u:S.uid,p:[...p].slice(-300)}));}catch(e){}}
function nwReadScan(){
  if(S.view!=='devnews'||document.hidden||!S.uid||OBS||!S.isOwner&&(!S.db||typeof S.db.newsRead!=='function')){NWR.at={};return;}
  const now=Date.now(),vh=window.innerHeight||0,done=nwReadDone(),on={};
  for(const el of document.querySelectorAll('article.nw-post')){
    const m=/^nw-([A-Za-z0-9]{20})$/.exec(el.id),id=m&&m[1];
    if(!id||el.classList.contains('nw-fold')||done.has(id)||NWR.busy[id]||NWR.wait[id]>now)continue;
    const r=el.getBoundingClientRect(),vis=Math.min(r.bottom,vh)-Math.max(r.top,0);
    if(vis<=0||vis<Math.min(r.height*.6,vh*.5))continue;
    on[id]=NWR.at[id]||now;
    if(now-on[id]>=NW_READ_MS)nwRead(id);
  }
  NWR.at=on;
}
function nwRead(id){
  /* an admin: nothing on the post, only the reader's own tally */
  if(S.isOwner){nwReadKeep(id);nwCountRead(id);return;}
  NWR.busy[id]=true;
  S.db.newsRead(id).then(()=>{nwReadKeep(id);const st=NW.stat[id];if(st)st.n++;nwCountRead(id);},
    /* refused: counted already (on another device, or for this account's earlier nation) or no longer published.
       A nation that has read nothing yet still counts what this browser has read, at once rather than at the
       next load (nwReadBackfill); otherwise tried again in a minute */
    e=>{if(e&&e.code==='not_granted'){nwReadKeep(id);nwReadBackfill();}else NWR.wait[id]=Date.now()+6e4;})
    .then(()=>{delete NWR.busy[id];});
}
setInterval(nwReadScan,1000);
/* the reader's own tally, for the achievements: posts read (n.nwr), and one read on the day it came out (n.nwd) */
const nwTallyOk=()=>{const n=S.nation;return !!(n&&!n.npc&&n.name&&!OBS&&S.mode!=='readonly');};
function nwCountRead(id){if(!nwTallyOk())return;const n=S.nation,p=nwPostOf(id),m=clone(n);m.nwr=(Number(n.nwr)||0)+1;if(p&&p.t&&Date.now()-p.t<DAY)m.nwd=1;commit(m);}
/* posts this browser counted before the tally existed */
function nwReadBackfill(){if(!nwTallyOk()||Number(S.nation.nwr)>0||!S.uid)return;const k=nwReadDone().size;if(k){const m=clone(S.nation);m.nwr=k;commit(m);}}
/* a vote: one more for the achievements (n.nwvn; n.nwv is the first), and a poll with a closing date waits in n.nwp
   for the bell to tell its results */
function nwCountVote(pid){
  if(!nwTallyOk())return;const n=S.nation,p=nwPostOf(pid),m=clone(n),now=Date.now();
  m.nwvn=Math.max(Number(n.nwvn)||0,n.nwv===1?1:0)+1;m.nwv=1;
  if(p&&p.pl&&p.pl.end>now)m.nwp=(Array.isArray(n.nwp)?n.nwp:[]).filter(x=>x.i!==pid&&x.e>now-30*DAY).concat({i:pid,e:p.pl.end,q:p.pl.q.slice(0,200)}).slice(-20);
  commit(m);
}
NORM_HOOKS.push((n,d)=>{
  for(const k of ['nwr','nwvn']){const v=Math.floor(Number(d&&d[k]));if(v>0)n[k]=Math.min(v,1e6);else delete n[k];}
  if(d&&d.nwd===1)n.nwd=1;else delete n.nwd;
  const p=d&&Array.isArray(d.nwp)?d.nwp.filter(x=>x&&NW_ID.test(x.i)&&Number.isFinite(x.e)&&typeof x.q==='string').slice(-20).map(x=>({i:x.i,e:x.e,q:x.q.slice(0,200)})):[];
  if(p.length)n.nwp=p;else delete n.nwp;
});
function nwStaff(){return !!S.isOwner||NW.mod;}
function nwByline(p){
  if(p.as==='nation')return `<p class="nw-by">${nwFlag(p.fl,p.nm)}<span class="nw-by-t"><b>${esc(p.nm)}</b><span class="nw-role">${p.rg&&REG_BY_ID[p.rg]?'Region of '+esc(REG_BY_ID[p.rg].name):'A nation of Edictum'}</span></span></p>`;
  return `<p class="nw-by"><span class="nw-av" aria-hidden="true">${esc((p.nm||'E').charAt(0).toUpperCase())}</span><span class="nw-by-t"><span><b>${esc(p.nm)}</b> ${STAFF_PILL}</span>${p.rl?`<span class="nw-role">${esc(p.rl)}</span>`:''}</span></p>`;
}
function nwArticle(p){
  const fresh=p.t>NW.seenAt&&NW.seenAt>0,c=NW.cm[p.id],open=!!c,k=NW.cnt[p.id],ask=NW.ask&&NW.ask.post===p.id&&!NW.ask.c?NW.ask.a:'';
  const ctl=S.isOwner?`<div class="nw-ctl" role="group" aria-label="Moderation of this post"><span class="nw-ctl-l">Staff</span><button type="button" class="btn ghost small" data-act="nw-edit" data-id="${p.id}">Edit</button><button type="button" class="btn ghost small" data-act="nw-lock" data-id="${p.id}">${p.lk?'Open comments':'Close comments'}</button><button type="button" class="btn ghost small adm-danger" data-act="nw-del" data-id="${p.id}">Delete post</button>
    ${ask==='del'?`<div class="adm-ask"><p>Delete “${esc(p.ti)}” with its images and comments? This cannot be undone.</p><div class="row"><button type="button" class="btn danger small" data-act="nw-del-yes" data-id="${p.id}">Yes, delete</button><button type="button" class="btn ghost small" data-act="nw-ask-no">Cancel</button></div></div>`:''}</div>`:'';
  const min=Math.max(1,Math.round(nwWords(p)/220)),pin=!!(NW.pinned&&NW.pinned.id===p.id&&!NW.focus);
  return `<article class="paper nw-post${pin?' pinned':''}" id="nw-${p.id}" aria-labelledby="nw-h-${p.id}">
    <p class="nw-date">${pin?'<span class="nw-pin">Pinned</span>':''}${p.ip?'<span class="nw-imp">Important</span>':''}${p.tg?`<button type="button" class="nw-tag t-${p.tg}" data-act="nw-tag" data-v="${p.tg}" title="Show every post of this kind">${esc(NW_TAG[p.tg])}</button>`:''}<time datetime="${new Date(p.t).toISOString()}">${esc(fmtDate(p.t))}</time>${p.ed?`<span>Updated ${esc(fmtDate(p.ed))}</span>`:''}<span>${min} min read</span>${fresh?'<span class="nw-new">New</span>':''}</p>
    <h2 class="nw-ti" id="nw-h-${p.id}">${esc(p.ti)}</h2>${nwByline(p)}${nwToc(p)}
    <div class="nw-body">${nwBody(p)}</div>${p.pl?nwPollView(p):''}
    <div class="nw-foot">${nwReacts(p)}<span class="nw-foot-a"><a class="linkish small" href="#devnews/${p.id}" data-act="nw-jump" data-id="${p.id}">${k?`${k} ${k===1?'comment':'comments'}`:'Comments'} ↓</a><button type="button" class="linkish small" data-act="nw-share" data-id="${p.id}">Copy link</button></span></div>${ctl}
    <section class="nw-cm" id="nw-cm-${p.id}" aria-label="Comments on ${esc(p.ti)}">
      <button type="button" class="btn ghost small nw-cm-t" data-act="nw-cm" data-id="${p.id}" aria-expanded="${open}" aria-controls="nw-cl-${p.id}">${open?'Hide the comments':k?`${k} ${k===1?'comment':'comments'}`:p.lk?'Comments are closed':'Comment on this post'}</button>
      ${open?nwComments(p,c):''}
    </section></article>`;
}
const NW_WORDS=new Map();
function nwWords(p){const k=p.id+':'+(p.ed||p.t);let w=NW_WORDS.get(k);if(w==null){w=nwText(p.h).split(' ').filter(Boolean).length;NW_WORDS.set(k,w);}return w;}
function nwReacts(p){
  const st=NW.stat[p.id],me=NW.me[p.id],mine=me?me.e:'',can=S.mode==='world'&&!!S.nation;
  return `<span class="nw-rx" role="group" aria-label="Reactions">${NW_RX.map(([k,e,l])=>{const n=st?st.r[k]||0:0;
    return `<button type="button" class="nw-rx-b${mine===k?' on':''}" data-act="nw-rx" data-id="${p.id}" data-v="${k}" aria-pressed="${mine===k}" title="${l}" aria-label="${l}${n?', '+n:''}"${can?'':' disabled'}><span aria-hidden="true">${e}</span>${n?`<span class="nw-rx-n">${n}</span>`:''}</button>`;}).join('')}</span>`;
}
/* a poll: the answers as buttons (or, where a nation may pick several, boxes to tick and a Vote button) until the nation
   votes or the poll closes, then the results; a closed poll names its winner. Anyone who sees the results may open them
   region by region (devnewsStat vr, counted since 11 November 2026) */
function nwPollView(p){
  const pl=p.pl,st=NW.stat[p.id],me=NW.me[p.id],mine=nwPicks(me&&me.o),closed=!!(pl.end&&Date.now()>pl.end),v=pl.o.map((_,i)=>st&&st.v[i]||0),tot=v.reduce((a,b)=>a+b,0);
  const multi=pl.m>1,voters=multi?(st?st.vn:0):tot,base=multi?voters:tot,top=Math.max(0,...v);
  const show=mine.length>0||closed||!!S.isOwner,hint=accountActionHint('comment'),busy=NW.voting===p.id,can=!busy&&!hint&&S.mode==='world',pick=NW.pick[p.id]||[];
  const opts=pl.o.map((o,i)=>{
    if(show){const pc=base?Math.round(v[i]*100/base):0,my=mine.includes(i),win=closed&&top>0&&v[i]===top;
      return `<li class="nw-pl-r${my?' mine':''}${win?' win':''}"><span class="nw-pl-bar" style="width:${pc}%"></span><span class="nw-pl-o">${esc(o)}${my?' <b class="nw-pl-me">Your vote</b>':''}${win?' <b class="nw-pl-win">Winner</b>':''}</span><span class="nw-pl-pc">${pc}%</span></li>`;}
    if(multi){const on=pick.includes(i),full=pick.length>=pl.m&&!on;
      return `<li><label class="nw-pl-c${on?' on':''}"><input type="checkbox" data-act="nw-pick" data-id="${p.id}" data-v="${i}"${on?' checked':''}${!can||full?' disabled':''}> ${esc(o)}</label></li>`;}
    return `<li><button type="button" class="btn ghost nw-pl-b" data-act="nw-vote" data-id="${p.id}" data-v="${i}"${can?'':' disabled'}>${esc(o)}</button></li>`;}).join('');
  let res='';
  if(closed&&top>0){const w=pl.o.filter((_,i)=>v[i]===top);
    res=w.length===1?`The results are in: “${esc(w[0])}” won, with ${base?Math.round(top*100/base):0}%.`:`The results are in: a tie between ${w.map(x=>'“'+esc(x)+'”').join(' and ')}.`;}
  const count=multi?`${voters} ${voters===1?'voter':'voters'}`:`${tot} ${tot===1?'vote':'votes'}`;
  const how=show?'':hint?'':multi?` · Pick up to ${pl.m}. One ballot per nation. You see the results after voting.`:' · One vote per nation. You see the results after voting.';
  return `<section class="nw-pl${closed?' done':''}" aria-label="Poll">${res?`<p class="nw-pl-res">${res}</p>`:''}<p class="nw-pl-q"><span class="nw-pl-l">${closed?'Final results':'Poll'}</span>${esc(pl.q)}</p><ol class="nw-pl-os">${opts}</ol>
    ${!show&&multi?`<p class="nw-pl-go"><button type="button" class="btn small" data-act="nw-vote-m" data-id="${p.id}"${can&&pick.length?'':' disabled'}>${busy?'Voting…':!pick.length?'Tick your answers':pick.length===1?'Vote for this answer':`Vote for these ${pick.length}`}</button></p>`:''}
    <p class="hint">${count}${closed?' · Closed':pl.end?` · Closes ${esc(fmtDate(pl.end))}`:''}${how}</p>${show&&st?nwPollRegions(p,st,multi?0:tot):''}</section>`;
}
/* the results region by region: each region's share of its own votes for every answer */
function nwPollRegions(p,st,tot){
  const rs=Object.entries(st.vr||{}).filter(([k,a])=>REG_BY_ID[k]&&a.some(x=>x>0)).sort((a,b)=>String(REG_BY_ID[a[0]].name).localeCompare(String(REG_BY_ID[b[0]].name)));
  if(!rs.length)return '';
  const open=!!NW.plReg[p.id],split=rs.reduce((s,[,a])=>s+a.reduce((x,y)=>x+y,0),0);
  const tbl=open?`<div class="tbl-wrap"><table class="tbl nw-pl-rt"><thead><tr><th>Region</th>${p.pl.o.map(o=>`<th class="num">${esc(o)}</th>`).join('')}<th class="num">Votes</th></tr></thead><tbody>${rs.map(([k,a])=>{const n=a.reduce((x,y)=>x+y,0),hi=Math.max(...a);
    return `<tr><th scope="row">${esc(REG_BY_ID[k].name)}</th>${p.pl.o.map((_,i)=>`<td class="num${hi>0&&a[i]===hi?' hi':''}">${n?Math.round((a[i]||0)*100/n):0}%</td>`).join('')}<td class="num">${n}</td></tr>`;}).join('')}</tbody></table></div>${tot&&split<tot?'<p class="hint">Votes cast before 11 November 2026 are not split by region.</p>':''}`:'';
  return `<p class="nw-pl-rb"><button type="button" class="linkish small" data-act="nw-pl-reg" data-id="${p.id}" aria-expanded="${open}">${open?'Hide the results by region':'Results by region'}</button></p>${tbl}`;
}
function nwCommentRow(p,x,kids){
  const me=x.a===S.uid,ask=NW.ask&&NW.ask.c===x.id?NW.ask.a:'',adminTarget=S.isOwner&&!me&&x.st!=='admin';
  const mine=NW.me[p.id],up=!!(mine&&mine.u&&mine.u.has(x.id)),canUp=!me&&S.mode==='world'&&!!S.nation&&NW.upv!==x.id;
  /* a reply from the team is its answer; the comment it answers says so */
  const ans=!!(x.st&&x.re),answered=!x.re&&!x.st&&!!(kids&&kids.some(y=>y.st));
  const acts=[`<button type="button" class="nw-up${up?' on':''}" data-act="nw-up" data-p="${p.id}" data-id="${x.id}" aria-pressed="${up}" aria-label="Upvote${x.u?', '+x.u:''}" title="${me?'Your own comment':'Upvote: a useful comment'}"${canUp?'':' disabled'}><span aria-hidden="true">▲</span>${x.u?`<span class="nw-up-n">${x.u}</span>`:''}</button>`,
    !x.re&&!p.lk&&S.mode==='world'?`<button type="button" class="linkish small" data-act="nw-c-re" data-p="${p.id}" data-id="${x.id}">Reply</button>`:'',
    me?`<button type="button" class="linkish small" data-act="nw-c-del" data-p="${p.id}" data-id="${x.id}">Delete</button>`:`<button type="button" class="linkish small" data-act="nw-c-rep" data-p="${p.id}" data-id="${x.id}">Report</button>`,
    nwStaff()&&!me?`<button type="button" class="linkish small nw-mod" data-act="nw-c-rm" data-p="${p.id}" data-id="${x.id}">Remove</button>`:'',
    adminTarget?`<button type="button" class="linkish small nw-mod" data-act="nw-c-hide" data-p="${p.id}" data-id="${x.id}">Hide nation…</button><button type="button" class="linkish small nw-mod" data-act="nw-c-ban" data-p="${p.id}" data-id="${x.id}">Ban player…</button>`:''].join('');
  const confirm=ask==='rm'?`Remove this comment by ${esc(x.nm)}? It is kept in the admin audit log.`:ask==='hide'?`Hide ${esc(x.nm)} from the other players? Its player still plays it and is told why. You can show it again in the admin portal, under Hidden nations.`:ask==='ban'?`Ban the player of ${esc(x.nm)}? Their nation, its posts and comments are deleted and the account can no longer play.`:'';
  return `<li class="nw-c${x.st?' staff':''}${ans?' nw-ans':''}" id="nwc-${x.id}"><div class="nw-c-h">${nwFlag(x.fl,x.nm)}<b>${esc(x.nm)}</b>${x.a===S.uid&&S.nation?shopBadge(S.nation,1):x.a&&S.world&&S.world[x.a]?shopBadge(S.world[x.a],1):''}${x.st==='admin'?(p.as==='staff'&&p.by===x.a?'<span class="staff-pill nw-dev">Developer</span>':STAFF_PILL):x.st==='mod'?MOD_PILL:''}${ans?'<span class="nw-ans-l">Team answer</span>':''}${answered?'<span class="nw-answered">Answered by the team</span>':''}${x.rg&&REG_BY_ID[x.rg]?`<span class="nw-c-r">${esc(REG_BY_ID[x.rg].name)}</span>`:''}<span class="post-t">${esc(rel(x.t))}</span></div>
    <p class="post-x">${esc(x.x)}</p><div class="nw-c-a">${acts}</div>
    ${confirm?`<div class="adm-ask"><p>${confirm}</p><div class="row"><button type="button" class="btn danger small" data-act="nw-c-${ask}-yes" data-p="${p.id}" data-id="${x.id}">${ask==='ban'?'Yes, ban':ask==='hide'?'Yes, hide it':'Yes, remove'}</button><button type="button" class="btn ghost small" data-act="nw-ask-no">Cancel</button></div></div>`:''}${kids&&kids.length?`<ol class="nw-cl nw-re">${kids.map(y=>nwCommentRow(p,y)).join('')}</ol>`:''}</li>`;
}
function nwComments(p,c){
  const list=c.list?c.list.filter(x=>!(S.mod&&S.mod[x.a]&&S.mod[x.a].hidden&&x.a!==S.uid)):null,busy=NW.sending===p.id,d=NW.draft[p.id]||'';
  const hint=accountActionHint('comment');
  const re=NW.reply[p.id]&&list?list.find(x=>x.id===NW.reply[p.id]):null;
  const form=p.lk?'<p class="hint">Comments are closed on this post.</p>':S.mode!=='world'?'<p class="hint">Reconnect to comment.</p>':hint?`<div class="info">${hint}</div>`:
    `<form class="rmb-form nw-cf" id="nw-cf-${p.id}" data-p="${p.id}">${re?`<p class="nw-reto">Replying to <b>${esc(re.nm)}</b> <button type="button" class="linkish small" data-act="nw-c-re-no" data-p="${p.id}">Cancel</button></p>`:''}<label class="lbl" for="nw-ct-${p.id}">${re?'Reply':'Comment'} as ${esc(fullName(S.nation))}</label><textarea class="input" id="nw-ct-${p.id}" data-p="${p.id}" maxlength="1000" rows="3" placeholder="Your thoughts on this post…">${esc(d)}</textarea><div class="rmb-bar"><span class="hint" id="nw-cc-${p.id}">${d.length} / 1000</span><button class="btn" type="submit"${busy?' disabled':''}>${busy?'Posting…':'Post comment'}</button></div></form>`;
  return `<div class="nw-cl-w" id="nw-cl-${p.id}">${c.err?`<p class="err">${esc(c.err)}</p>`:list==null?'<p class="hint">Loading the comments…</p>':!list.length?'<p class="hint">No comments yet.</p>':
    `${list.length>=100?'<p class="hint">The latest 100 comments.</p>':''}${nwThreads(p,list)}`}${form}</div>`;
}
/* top-level comments in the chosen order (oldest, newest or most upvoted first), each with its replies: the team's
   answers first, then the rest oldest first. A reply whose comment is gone stands alone */
function nwThreads(p,list){
  const ids=new Set(list.map(x=>x.id)),top=list.filter(x=>!x.re||!ids.has(x.re)),kids={};
  for(const x of list)if(x.re&&ids.has(x.re))(kids[x.re]=kids[x.re]||[]).push(x);
  for(const k of Object.keys(kids))kids[k].sort((a,b)=>(b.st?1:0)-(a.st?1:0)||a.t-b.t);
  if(NW.sort==='new')top.reverse();else if(NW.sort==='top')top.sort((a,b)=>(b.u||0)-(a.u||0)||a.t-b.t);
  const sort=top.length>1?`<div class="seg nw-sort" role="group" aria-label="Order of the comments">${[['old','Oldest first'],['new','Newest first'],['top','Most upvoted']].map(([v,l])=>`<button type="button" class="seg-b${NW.sort===v?' on':''}" data-act="nw-sort" data-v="${v}" aria-pressed="${NW.sort===v}">${l}</button>`).join('')}</div>`:'';
  return `${sort}<ol class="nw-cl">${top.map(x=>nwCommentRow(p,x,kids[x.id])).join('')}</ol>`;
}
/* the toolbar: search, the kinds of post and the archive, which all read devnewsMeta/archive */
function nwBar(){
  const chip=(v,l)=>`<button type="button" class="nw-chip${NW.tag===v?' on':''}" data-act="nw-tag" data-v="${v}" aria-pressed="${NW.tag===v}">${esc(l)}</button>`;
  return `<div class="nw-bar"><form class="nw-sf" role="search" id="nw-sf"><label class="u-sr" for="nw-q">Search the news</label><input class="input" id="nw-q" type="search" placeholder="Search every post…" value="${esc(NW.q)}" autocomplete="off"></form>
    <div class="nw-chips" role="group" aria-label="Kind of post">${chip('','All')}${NW_TAGS.map(([v,l])=>chip(v,l)).join('')}</div>
    <button type="button" class="linkish small nw-arc-t" data-act="nw-arc" aria-pressed="${NW.arcOpen}">${NW.arcOpen||NW.tag||NW.q.trim()?'Back to the latest posts':'Archive by month'}</button></div>`;
}
async function nwArchive(){
  if(NW.arc||NW.arcBusy||!S.db)return;NW.arcBusy=true;NW.arcErr='';
  try{const s=await S.db.doc('devnewsMeta/archive').get();let d=s.exists?s.data():null;
    /* posts from before the archive existed: read the latest hundred instead */
    if(!d){const qs=await S.db.collection('devnews').where('pub','==',true).orderBy('t','desc').limit(100).get();d={p:qs.docs.map(x=>nwPost(x.id,x.data())).filter(Boolean).map(p=>({i:p.id,t:p.t,ti:p.ti,ex:p.ex,tg:p.tg}))};}
    NW.arc=(d&&Array.isArray(d.p)?d.p:[]).filter(x=>x&&NW_ID.test(x.i||'')&&Number.isFinite(x.t)).map(x=>({i:x.i,t:x.t,ti:String(x.ti||'').slice(0,140),tg:NW_TAG[x.tg]?x.tg:'',ex:String(x.ex||'').slice(0,160)})).sort((a,b)=>b.t-a.t);}
  catch(e){NW.arcErr='The archive could not be loaded.';}
  NW.arcBusy=false;if(S.view==='devnews')render();
}
function nwArcView(){
  if(!NW.arc){nwArchive();return NW.arcErr?`<p class="err">${esc(NW.arcErr)}</p>`:'<p class="hint">Fetching the archive…</p>';}
  const q=NW.q.trim().toLowerCase(),hit=NW.arc.filter(x=>(!NW.tag||x.tg===NW.tag)&&(!q||(x.ti+' '+x.ex).toLowerCase().includes(q)));
  const what=[NW.tag?NW_TAG[NW.tag]:'',q?`“${NW.q.trim()}”`:''].filter(Boolean).join(' · ');
  if(!hit.length)return `<p class="hint nw-arc-n" role="status">No posts${what?' for '+esc(what):''}.</p>`;
  const months=[];for(const x of hit){const m=new Date(x.t).toLocaleDateString('en-GB',{month:'long',year:'numeric'});let g=months[months.length-1];if(!g||g.m!==m)months.push(g={m,l:[]});g.l.push(x);}
  return `<p class="hint nw-arc-n" role="status">${hit.length} ${hit.length===1?'post':'posts'}${what?' for '+esc(what):''}</p>${months.map(g=>`<section class="nw-month"><h2 class="nw-month-h">${esc(g.m)}</h2><ul class="nw-arc">${g.l.map(x=>`<li><a href="#devnews/${x.i}" data-act="nw-one" data-id="${x.i}"><span class="nw-arc-d">${esc(fmtDate(x.t))}${x.tg?` <span class="nw-tag t-${x.tg}">${esc(NW_TAG[x.tg])}</span>`:''}</span><b>${esc(x.ti)}</b>${x.ex?`<span class="nw-arc-x">${esc(x.ex)}</span>`:''}</a></li>`).join('')}</ul></section>`).join('')}`;
}
/* one post on its own, at #devnews/<id>: a shared link, or a result of the search */
function nwOneView(head){
  const id=NW.focus,p=NW.one&&NW.one.id===id?NW.one:(NW.posts||[]).concat(NW.pinned||[]).find(x=>x.id===id);
  const back='<p><button type="button" class="back" data-act="nw-all">← All development news</button></p>';
  if(!p){if(!NW.oneErr&&!NW.oneBusy){NW.oneBusy=true;nwGetPost(id).then(x=>{NW.oneBusy=false;if(x&&x.pub){NW.one=x;nwExtras([x]);}else NW.oneErr='This post is not published, or no longer exists.';if(S.view==='devnews')render();});}
    return head+back+(NW.oneErr?`<div class="info">${esc(NW.oneErr)}</div>`:'<p class="hint">Fetching the post…</p>');}
  if(!NW.cm[p.id])nwOpen(p.id);
  return head+back+`<div class="nw-list">${nwArticle(p)}</div>`;
}
function nwFocus(id){NW.focus=NW_ID.test(id||'')?id:'';NW.oneErr='';try{history.replaceState(null,'','#devnews'+(NW.focus?'/'+NW.focus:''));}catch(e){}}
/*@lazy-page pages*/
function nwView(){
  if(!NW.metaOn)nwListen();
  if(!NW.posts&&!NW.busy&&!NW.err&&S.db)nwLoad(false);
  const head=`<header class="vh"><p class="eyebrow">From the Edictum team</p><h1>Development news</h1><p>What we are building, what has changed and what comes next. Comment under any post: the team reads them all.</p></header>`;
  if(!S.db)return head+'<div class="info">The news needs a connection. It appears here when the game is connected.</div>';
  if(NW.focus)return nwOneView(head);
  if(NW.tag||NW.q.trim()||NW.arcOpen)return head+nwBar()+nwArcView();
  if(NW.err)return head+`<p class="err">${esc(NW.err)}</p><p><button type="button" class="btn ghost" data-act="nw-retry">Try again</button></p>`;
  if(!NW.posts)return head+'<p class="hint">Fetching the news…</p>';
  if(!NW.posts.length)return head+`<div class="info">No news yet. The first post appears here${S.isOwner?': write it in the admin portal, under Publishing.':'.'}</div>`;
  const list=NW.pinned?[NW.pinned].concat(NW.posts.filter(p=>p.id!==NW.pinned.id)):NW.posts;
  /* the newest post, the pinned one and any published since the last visit show in full; older ones fold to a card that
     opens on a click (NW.open), as does one whose comments are open or hold an unsent comment */
  const first=NW.posts[0],full=p=>p===first||!!(NW.pinned&&NW.pinned.id===p.id)||NW.seenAt>0&&p.t>NW.seenAt||!!NW.open[p.id]||!!NW.cm[p.id]||!!NW.draft[p.id];
  return head+nwBar()+`<div class="nw-list">${list.map(p=>full(p)?nwArticle(p):nwCard(p)).join('')}</div>${NW.more?`<p class="nw-more"><button type="button" class="btn ghost" data-act="nw-older"${NW.busy?' disabled':''}>${NW.busy?'Fetching…':'Older posts'}</button></p>`:''}`;
}
/* an older post, folded: its kind, date, title and opening words. A folded post is not counted as read */
function nwCard(p){
  const k=NW.cnt[p.id],min=Math.max(1,Math.round(nwWords(p)/220)),ex=p.ex.length>220?p.ex.slice(0,218).trim()+'…':p.ex;
  return `<article class="paper nw-post nw-fold" id="nw-${p.id}" aria-labelledby="nw-h-${p.id}">
    <p class="nw-date">${p.ip?'<span class="nw-imp">Important</span>':''}${p.tg?`<button type="button" class="nw-tag t-${p.tg}" data-act="nw-tag" data-v="${p.tg}" title="Show every post of this kind">${esc(NW_TAG[p.tg])}</button>`:''}<time datetime="${new Date(p.t).toISOString()}">${esc(fmtDate(p.t))}</time><span>${min} min read</span>${p.pl?'<span>Poll</span>':''}</p>
    <h2 class="nw-ti" id="nw-h-${p.id}"><button type="button" class="nw-fold-t" data-act="nw-unfold" data-id="${p.id}">${esc(p.ti)}</button></h2>
    ${ex?`<p class="nw-ex">${esc(ex)}</p>`:''}
    <p class="nw-fold-a"><button type="button" class="btn ghost small" data-act="nw-unfold" data-id="${p.id}">Read the post</button>${k?`<span class="hint">${k} ${k===1?'comment':'comments'}</span>`:''}</p></article>`;
}
function nwOpen(pid){
  if(NW.cm[pid]||!S.db)return;
  const c=NW.cm[pid]={list:null,err:'',off:null};
  c.off=S.db.collection('devnews/'+pid+'/posts').orderBy('t','desc').limit(100).as('news.posts').onSnapshot(qs=>{
    c.list=qs.docs.map(d=>nwComment(d.id,d.data())).filter(Boolean).reverse();
    if(c.list.length<100)NW.cnt[pid]=c.list.length;
    if(S.view==='devnews')render();
  },e=>{c.err='The comments could not be loaded.';if(S.view==='devnews')render();});
}
/* the newest post opens with its comments showing, once a visit, */
function nwAuto(){if(!NW.opened&&NW.posts&&NW.posts[0]&&S.db){NW.opened=true;nwOpen(NW.posts[0].id);
  /* and any post with an unsent comment, so the draft is in sight */
  for(const p of NW.posts.concat(NW.pinned||[]))if(NW.draft[p.id])nwOpen(p.id);}}
function nwClose(pid){const c=NW.cm[pid];if(!c)return;try{c.off&&c.off();}catch(e){}delete NW.cm[pid];}
async function nwSend(pid){
  const x=(NW.draft[pid]||'').trim();if(!x||NW.sending)return;
  NW.sending=pid;render();
  try{const api=await window.claude.use('civic');if(!api)throw Object.assign(new Error('Reconnect to comment.'),{code:'unavailable'});
    await api.request({op:'newsComment',post:pid,text:x.slice(0,1000),...(NW.reply[pid]?{re:NW.reply[pid]}:{})});NW.draft[pid]='';delete NW.reply[pid];nwDraftKeep();}
  catch(e){const c=e&&e.code;
    if(c==='news_reply_missing')delete NW.reply[pid];
    toast(['registration_required','moderated','banned','region_disabled','news_locked','news_missing','news_reply_missing','nation_required'].includes(c)?e.message:c==='quota_exceeded'?'One post every 20 seconds, across the region board and the news. Try again in a moment.':'The comment could not be posted. Try again in a moment.');
    if(c==='news_locked'||c==='news_missing'){NW.posts=null;nwLoad(false);}}
  NW.sending='';render();
  const t=document.getElementById('nw-ct-'+pid);if(t&&!NW.draft[pid])try{t.focus({preventScroll:true});}catch(e){}
}
/* a reaction (shown at once, put back if it fails) or a vote (one answer, or a list where the poll takes several), through civic() */
async function nwTally(pid,op,v){
  if(NW.voting)return;NW.voting=pid;
  if(NW.rd[pid]){render();await NW.rd[pid];}
  const me=NW.me[pid]||nwMe(null),st=NW.stat[pid]||nwStat(null),was={me:{...me,u:new Set(me.u)},st:{...st,r:{...st.r},v:st.v.slice()}};
  if(op==='newsReact'){if(me.e)st.r[me.e]=Math.max(0,(st.r[me.e]||0)-1);me.e=me.e===v?'':v;if(me.e)st.r[me.e]=(st.r[me.e]||0)+1;NW.me[pid]=me;NW.stat[pid]=st;}
  render();
  try{const api=await window.claude.use('civic');if(!api)throw Object.assign(new Error('Reconnect first.'),{code:'unavailable'});
    const r=await api.request(op==='newsReact'?{op,post:pid,e:v}:{op,post:pid,o:Array.isArray(v)?v.map(Number):Number(v)}),d=r&&r.data&&r.data.r?r.data:r;
    if(d&&d.r){const ns=nwStat(d);NW.stat[pid]={...st,r:ns.r,v:ns.v,vn:ns.vn,vr:ns.vr};NW.me[pid]={...me,e:d.e||'',o:Number.isInteger(d.o)||Array.isArray(d.o)?d.o:-1};
      if(op==='newsVote'){delete NW.pick[pid];nwCountVote(pid);}}}
  catch(e){NW.me[pid]=was.me;NW.stat[pid]=was.st;const c=e&&e.code;
    toast(['registration_required','moderated','banned','poll_closed','poll_voted','news_missing','nation_required'].includes(c)?e.message:op==='newsVote'?'The vote could not be counted. Try again in a moment.':'The reaction could not be saved.');
    if(c==='poll_voted'){achFlag('nwv');delete NW.me[pid];delete NW.stat[pid];nwExtras([{id:pid}]);}}
  NW.voting='';render();
}
/* an upvote on a comment, or taking it back: shown at once, put back if it fails */
async function nwUpvote(pid,cid){
  if(NW.rd[pid]&&!NW.upv){NW.upv=cid;render();await NW.rd[pid];NW.upv='';}
  const x=nwFind(pid,cid);if(!x||NW.upv||x.a===S.uid)return;
  const me=NW.me[pid]||(NW.me[pid]=nwMe(null)),on=!me.u.has(cid),flip=o=>{if(o)me.u.add(cid);else me.u.delete(cid);x.u=Math.max(0,(x.u||0)+(o?1:-1));};
  NW.upv=cid;flip(on);render();
  try{const api=await window.claude.use('civic');if(!api)throw Object.assign(new Error('Reconnect first.'),{code:'unavailable'});
    const r=await api.request({op:'newsUpvote',post:pid,comment:cid}),d=r&&r.data&&'u' in r.data?r.data:r;
    if(d&&Number.isInteger(d.u)){x.u=d.u;if(d.on)me.u.add(cid);else me.u.delete(cid);}}
  catch(e){flip(!on);const c=e&&e.code;
    toast(['registration_required','moderated','banned','news_missing','news_own','news_comment_missing','nation_required'].includes(c)?e.message:'The upvote could not be saved. Try again in a moment.');}
  NW.upv='';render();
}
/* a game link followed: counted once per player, post and page (civic newsClick); admins' clicks are not */
function nwClick(pid,v){
  const k=pid+':'+v;if(NW.clk[k]||S.isOwner||OBS||!S.nation)return;NW.clk[k]=1;
  Promise.resolve(window.claude.use('civic')).then(api=>api&&api.request({op:'newsClick',post:pid,go:v})).catch(()=>{});
}
function nwCopies(id){const out=[];for(const p of (NW.posts||[]).concat(NW.pinned||[],NW.one||[]))if(p&&p.id===id&&!out.includes(p))out.push(p);return out;}
function nwPostOf(id){return nwCopies(id)[0]||null;}
function nwFind(pid,cid){const c=NW.cm[pid];return c&&c.list?c.list.find(x=>x.id===cid):null;}
async function nwAct(a,pid,cid){
  const p=nwPostOf(pid),x=cid?nwFind(pid,cid):null;
  try{
    if(a==='nw-c-del'&&x&&x.a===S.uid){await S.db.doc('devnews/'+pid+'/posts/'+cid).delete();toast('Your comment was deleted.');}
    else if(a==='nw-c-rep'&&x){const r=await window.claude.use('report');if(r)r.open({kind:'post',target:x.a,post:'news:'+pid+':'+cid,reg:x.rg,name:x.nm,x:x.x.slice(0,600)});else toast('Reporting needs a connection.');}
    else if((a==='nw-c-rm'||a==='nw-c-ban'||a==='nw-c-hide')&&x){NW.ask={post:pid,c:cid,a:a.slice(5)};render();return;}
    else if(a==='nw-c-rm-yes'&&x&&nwStaff()){NW.ask=null;const api=await window.claude.use('civic');await api.request({op:'newsModerate',post:pid,comment:cid,reason:'Removed from development news'});toast('The comment was removed.');}
    else if(a==='nw-c-hide-yes'&&x&&S.isOwner){NW.ask=null;await adminRequest({op:'moderate',action:'hide',target:x.a,reason:'A comment on development news',name:x.nm});toast(`${x.nm} is hidden from other players.`);}
    else if(a==='nw-c-ban-yes'&&x&&S.isOwner){NW.ask=null;await admRemove(x.a,'A comment on development news',x.nm,true);toast(`The player of ${x.nm} is banned and the nation removed.`);}
    else if(a==='nw-lock'&&p&&S.isOwner){const s=await S.db.doc('devnews/'+pid).get(),d=s.exists?s.data():null;if(!d)return;
      if(p.lk)delete d.lk;else d.lk=true;d.by=S.uid;await S.db.doc('devnews/'+pid).set(d);const lk=!p.lk;for(const q of nwCopies(pid))q.lk=lk;toast(lk?'Comments on this post are closed.':'Comments on this post are open again.');}
    else if(a==='nw-del'&&p){NW.ask={post:pid,a:'del'};render();return;}
    else if(a==='nw-del-yes'&&p&&S.isOwner){NW.ask=null;await nwDelete(pid);if(NW.posts)NW.posts=NW.posts.filter(q=>q.id!==pid);if(NW.pinned&&NW.pinned.id===pid)NW.pinned=null;if(NW.one&&NW.one.id===pid)NW.one=null;NW.arc=null;if(NW.focus===pid)nwFocus('');toast('The post was deleted.');}
  }catch(e){NW.ask=null;toast('That did not work'+(e&&e.message?': '+e.message:'.'));}
  render();
}
/* a post goes with its images and comments, and leaves the index */
async function nwDelete(pid){
  await S.db.doc('devnewsStat/'+pid).delete().catch(()=>{});
  const s=await S.db.doc('devnews/'+pid).get(),d=s.exists?s.data():null;
  nwClose(pid);
  const cs=await S.db.collection('devnews/'+pid+'/posts').limit(500).get();
  await Promise.all(cs.docs.map(c=>S.db.doc('devnews/'+pid+'/posts/'+c.id).delete().catch(()=>{})));
  /* its readers' marks, a few hundred at a time */
  for(let i=0;i<50;i++){const rs=await S.db.collection('devnews/'+pid+'/rd').limit(400).get().catch(()=>null);if(!rs||!rs.size)break;
    await Promise.all(rs.docs.map(r=>S.db.doc('devnews/'+pid+'/rd/'+r.id).delete().catch(()=>{})));if(rs.size<400)break;}
  await S.db.doc('devnews/'+pid).delete();
  await Promise.all((d&&Array.isArray(d.im)?d.im:[]).filter(id=>NW_ID.test(id)).map(id=>S.db.doc('devnewsImg/'+id).delete().catch(()=>{})));
  await nwIndex();
}
/* devnewsMeta/latest: rebuilt from the published posts after every change an admin makes */
async function nwIndex(){
  const qs=await S.db.collection('devnews').where('pub','==',true).orderBy('t','desc').limit(400).get(),all=qs.docs.map(d=>nwPost(d.id,d.data())).filter(Boolean);
  const pin=all.find(p=>p.pn);
  await S.db.doc('devnewsMeta/latest').set({p:all.slice(0,20).map(p=>({i:p.id,t:p.t,ti:p.ti,...(p.ip?{ip:true}:{})})),...(pin?{pin:pin.id}:{})});
  await S.db.doc('devnewsMeta/archive').set({p:all.map(p=>({i:p.id,t:p.t,ti:p.ti,ex:p.ex.slice(0,140),...(p.tg?{tg:p.tg}:{})}))});
}

/*@lazy staff*/
/* ── the editor, in the admin portal ──
   A contenteditable with the browser's own editing commands. Its element lives across redraws (the page is
   redrawn from markup, which would lose the text and the caret): render() moves it into #nwe-host each time. */
const NWE={id:null,ti:'',as:'staff',nm:'',rl:'',lk:false,pub:false,t:0,tg:'',pn:false,ip:false,ip0:false,pm:1,gf:false,gpv:'',glv:'',pq:'',po:'',pend:'',cl:false,node:null,busy:false,err:'',msg:'',prev:false,up:0,dirty:false,ask:'',list:null,lbusy:false,lerr:'',lkErr:'',lask:''};
const LS_NWE_BY='edictum.newsByline',LS_NWE_DRAFT='edictum.newsDraft';
function nweByline(){let b={};try{b=JSON.parse(localStorage.getItem(LS_NWE_BY)||'{}')||{};}catch(e){}return {nm:typeof b.nm==='string'&&b.nm.trim()?b.nm.slice(0,80):'Pascal',rl:typeof b.rl==='string'?b.rl.slice(0,60):'Founder & Developer'};}
const NWE_TOOLS=[['bold','<b>B</b>','Bold (Ctrl+B)'],['italic','<i>I</i>','Italic (Ctrl+I)'],['underline','<u>U</u>','Underline (Ctrl+U)'],['strikeThrough','<s>S</s>','Strikethrough'],0,
  ['h2','H2','Heading'],['h3','H3','Subheading'],['p','¶','Paragraph'],['blockquote','“ ”','Quote'],['pre','{ }','Code block'],0,
  ['insertUnorderedList','• List','Bulleted list'],['insertOrderedList','1. List','Numbered list'],0,
  ['link','Link','Link (Ctrl+K)'],['unlink','Unlink','Remove the link'],['image','Image','Insert images'],['insertHorizontalRule','―','Divider'],0,
  ['patch','Patch notes','Insert a patch notes block: Added, Changed and Fixed'],['golink','→ Page','Game link: a button that opens a page of the game'],['btable','Table','Balance table: Change, Before, After. With the caret inside one, adds a row'],0,
  ['removeFormat','Clear','Clear the formatting'],['undo','↶','Undo (Ctrl+Z)'],['redo','↷','Redo (Ctrl+Y)']];
const nwePatch=(add,chg,fix)=>Object.entries({add,chg,fix}).map(([k,l])=>`<p><strong>${NW_PN[k]}</strong></p><ul data-pn="${k}">${(l&&l.length?l:['…']).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')+'<p><br></p>';
/* the changelog: merged pull requests since the last published post, sorted by their titles into a patch notes block */
const NWE_REPO='simmeh024/edictumgame';
/* the poll section stays as the writer left it when the page redraws (a save or a snapshot arriving).
   The click on its heading records it too: 'toggle' only fires a moment later, and a redraw in between
   would draw the section closed again, after which the old section's 'toggle' never reaches the page */
document.addEventListener('click',e=>{const s=e.target&&e.target.closest&&e.target.closest('.nwe-poll>summary');if(s)NWE.pOpen=!s.parentElement.open;},true);
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('nwe-poll'))NWE.pOpen=d.open;},true);
async function nweChangelog(){
  if(NWE.cl)return;NWE.cl=true;NWE.err='';render();
  try{
    const since=Math.max(0,...(NWE.list||[]).filter(p=>p.pub&&p.id!==NWE.id).map(p=>p.t));
    const r=await fetch(`https://api.github.com/repos/${NWE_REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=100`,{headers:{accept:'application/vnd.github+json'}});
    if(!r.ok)throw new Error('GitHub answered '+r.status);
    const prs=(await r.json()).filter(x=>x&&x.merged_at&&Date.parse(x.merged_at)>since).sort((a,b)=>Date.parse(a.merged_at)-Date.parse(b.merged_at));
    if(!prs.length){NWE.msg=since?'No pull requests were merged since the last post ('+fmtDate(since)+').':'No merged pull requests were found.';NWE.cl=false;render();return;}
    const L={add:[],chg:[],fix:[]};
    for(const x of prs){const t=String(x.title||'').replace(/\s+/g,' ').trim().slice(0,200);if(!t)continue;
      (/\b(fix|fixe[sd]|bug|crash|broken|wrong|missing|lost|stuck|jump)/i.test(t)?L.fix:/\b(improve|polish|faster|optimi[sz]|refactor|redesign|pass|tweak|quieter|smooth|update|rework|ux)\b/i.test(t)?L.chg:L.add).push(t);}
    const ed=NWE.node;ed.focus();const c=nweCaret();nweAt(c);
    document.execCommand('insertHTML',false,nwePatch(L.add,L.chg,L.fix));
    NWE.dirty=true;nweKeep();NWE.msg=`${prs.length} merged pull ${prs.length===1?'request':'requests'} since ${since?fmtDate(since):'the start'} went into the text. Rewrite them in players’ words before publishing.`;
  }catch(e){NWE.err='The pull requests could not be read: '+((e&&e.message)||'no connection')+'.';}
  NWE.cl=false;render();
}
async function nweList(){
  if(NWE.lbusy||!S.db)return;NWE.lbusy=true;NWE.lerr='';
  try{const qs=await S.db.collection('devnews').orderBy('t','desc').limit(100).get();NWE.list=qs.docs.map(d=>nwPost(d.id,d.data())).filter(Boolean);
    /* the reads and reactions as they are now, not as they were when this page last fetched them */
    for(const p of NWE.list)delete NW.stat[p.id];}
  catch(e){NWE.lerr='The posts could not be loaded'+(e&&e.code?' ('+e.code+')':'')+'.';}
  NWE.lbusy=false;if(S.view==='admin-news')render();
}
/* a moment as the yyyy-mm-dd of the admin's own calendar: the date field shows and saves local days (a UTC date was a
   day later west of UTC, so each save moved a poll's close a day on) */
function nweDay(t){const d=new Date(t),z=v=>String(v).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());}
function nweOpen(p){NWE.pOpen=false;
  const by=nweByline();
  Object.assign(NWE,{id:p?p.id:null,ti:p?p.ti:'',as:p&&p.as==='nation'?'nation':'staff',nm:p&&p.as==='staff'?p.nm:by.nm,rl:p&&p.as==='staff'?p.rl:by.rl,lk:!!(p&&p.lk),pub:!!(p&&p.pub),t:p?p.t:0,
    tg:p?p.tg:'',pn:!!(p&&p.pn),ip:!!(p&&p.ip),ip0:!!(p&&p.ip&&p.pub),pm:p&&p.pl?p.pl.m:1,gf:false,gpv:'',glv:'',pq:p&&p.pl?p.pl.q:'',po:p&&p.pl?p.pl.o.join('\n'):'',pend:p&&p.pl&&p.pl.end?nweDay(p.pl.end):'',
    err:'',msg:'',prev:false,dirty:false,ask:'',lkErr:''});
  const ed=document.createElement('div');
  ed.id='nwe-body';ed.className='nwe-body nw-body';ed.contentEditable='true';ed.spellcheck=true;
  ed.setAttribute('role','textbox');ed.setAttribute('aria-multiline','true');ed.setAttribute('aria-labelledby','nwe-body-l');
  ed.innerHTML=p?nwBody(p)||'<p><br></p>':'<p><br></p>';
  if(!p){let b=null;try{b=JSON.parse(localStorage.getItem(LS_NWE_DRAFT)||'null');}catch(e){}
    if(b&&typeof b.h==='string'&&(b.h||b.ti)){ed.innerHTML=nwImgs(nwClean(b.h))||'<p><br></p>';NWE.ti=String(b.ti||'').slice(0,140);NWE.msg='Your unsaved post from '+rel(Number(b.at)||Date.now())+' is back.';NWE.dirty=true;}}
  try{document.execCommand('defaultParagraphSeparator',false,'p');}catch(e){}
  ed.addEventListener('input',()=>{NWE.dirty=true;nweKeep();});
  ed.addEventListener('paste',e=>{const dt=e.clipboardData;if(!dt)return;
    const files=[...dt.files].filter(f=>/^image\//.test(f.type));if(files.length){e.preventDefault();nweUpload(files);return;}
    const h=dt.getData('text/html');if(h){e.preventDefault();document.execCommand('insertHTML',false,nwImgs(nwClean(h))||esc(dt.getData('text/plain')));}});
  ed.addEventListener('dragover',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();ed.classList.add('drag');}});
  ed.addEventListener('dragleave',()=>ed.classList.remove('drag'));
  ed.addEventListener('drop',e=>{ed.classList.remove('drag');const files=[...(e.dataTransfer?e.dataTransfer.files:[])].filter(f=>/^image\//.test(f.type));if(!files.length)return;e.preventDefault();
    try{const r=document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null;if(r){const s=getSelection();s.removeAllRanges();s.addRange(r);}}catch(err){}nweUpload(files);});
  ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();nweCmd('link');}});
  NWE.node=ed;
}
/* the caret as plain positions: a Range would follow the editor out of the page while a redraw moves it */
function nweCaret(){const ed=NWE.node,s=getSelection();if(!ed||!s.rangeCount||!ed.contains(s.anchorNode))return null;const r=s.getRangeAt(0);return [r.startContainer,r.startOffset,r.endContainer,r.endOffset];}
function nweAt(c){
  const ed=NWE.node,s=getSelection(),r=document.createRange();
  try{if(!c||!ed.contains(c[0])||!ed.contains(c[2]))throw 0;r.setStart(c[0],c[1]);r.setEnd(c[2],c[3]);}catch(e){r.selectNodeContents(ed);r.collapse(false);}
  s.removeAllRanges();s.addRange(r);
}
let nweKeepT=0;
function nweKeep(){clearTimeout(nweKeepT);nweKeepT=setTimeout(()=>{if(!NWE.node||NWE.id)return;try{localStorage.setItem(LS_NWE_DRAFT,JSON.stringify({ti:NWE.ti,h:nwClean(NWE.node.innerHTML),at:Date.now()}));}catch(e){}},700);}
function nweDrop(){clearTimeout(nweKeepT);try{localStorage.removeItem(LS_NWE_DRAFT);}catch(e){}}
function nweClose(){nweDrop();NWE.node=null;NWE.list=null;render();}
/* "3 answers", or what is wrong with them */
function nwePollCount(v){const n=String(v||'').split('\n').map(x=>x.trim()).filter(Boolean).length;return !n?'No answers yet.':n<2?'1 answer: a poll needs at least two.':n>6?`<b>${n} answers: a poll takes six at most.</b>`:`${n} answers.`;}
/* the selection as character positions in the editor's text, which outlive a redraw of its markup */
function nweOffs(){const ed=NWE.node,s=getSelection();if(!ed||!s.rangeCount||!ed.contains(s.anchorNode))return null;const r=s.getRangeAt(0),pre=document.createRange();pre.selectNodeContents(ed);pre.setEnd(r.startContainer,r.startOffset);const a=pre.toString().length;return [a,a+r.toString().length];}
function nweOffsAt(o){const ed=NWE.node;if(!ed||!o)return null;const w=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT);let k=0,c=[],t;
  while((t=w.nextNode())){const L=t.length;if(c.length<2&&o[0]<=k+L){c=[t,o[0]-k];}if(c.length===2&&o[1]<=k+L){return [c[0],c[1],t,o[1]-k];}k+=L;}return null;}
/* the toolbar's Link opens a field under it, remembering what was selected */
function nweLinkAsk(){const f=document.getElementById('nwe-lf'),i=document.getElementById('nwe-url');if(!f||!i)return;NWE.lk0=nweOffs();NWE.lf=true;f.hidden=false;nweLinkErr('');if(!i.value)i.value=NWE.lfv='https://';i.focus();i.select();}
/* the message is kept (NWE.lkErr), so a redraw of the page while it shows does not take it away. It has a field of its
   own: in NWE.lerr, the post list's error, it stopped the list loading until a reload */
function nweLinkErr(m){NWE.lkErr=m||'';const e=document.getElementById('nwe-lerr');if(e){e.textContent=m;e.hidden=!m;}}
function nweLinkDone(ok){const f=document.getElementById('nwe-lf'),i=document.getElementById('nwe-url');if(!f||!i)return;const u=i.value.trim();
  if(ok&&u&&u!=='https://'&&!/^(https?:\/\/|mailto:)[^\s<>"]+$/i.test(u)){nweLinkErr('A link needs an address starting with https:// or mailto:.');i.focus();return;}
  NWE.lf=false;NWE.lfv='';f.hidden=true;i.value='';nweLinkErr('');const c=NWE.lk0;NWE.lk0=null;
  const at=nweOffsAt(c);
  if(ok&&u&&u!=='https://'){NWE.lc=at||[NWE.node,NWE.node.childNodes.length,NWE.node,NWE.node.childNodes.length];NWE.lu=u;nweCmd('link');}else if(NWE.node){NWE.node.focus();nweAt(at);}}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nwe-link-ok"],[data-act="nwe-link-x"]');if(el)nweLinkDone(el.dataset.act==='nwe-link-ok');});
document.addEventListener('input',e=>{if(e.target.id==='nwe-url')NWE.lfv=e.target.value;});
document.addEventListener('keydown',e=>{if(e.target.id!=='nwe-url')return;if(e.key==='Enter'){e.preventDefault();nweLinkDone(true);}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();nweLinkDone(false);}});
/* the toolbar's Game link: a field under it to choose the page and the button's words (the selected words, if any),
   remembering where the caret was */
function nweGoAsk(){
  const f=document.getElementById('nwe-gf');if(!f||!NWE.node)return;NWE.gk0=nweOffs();
  let sel='';try{const s=getSelection();if(s.rangeCount&&NWE.node.contains(s.anchorNode))sel=s.toString().replace(/\s+/g,' ').trim().slice(0,60);}catch(e){}
  NWE.gf=true;f.hidden=false;const l=document.getElementById('nwe-gl');if(l&&sel){l.value=sel;NWE.glv=sel;}
  const p=document.getElementById('nwe-gp');if(p)p.focus();
}
function nweGoDone(ok){
  const f=document.getElementById('nwe-gf'),ed=NWE.node;if(!f||!ed)return;
  const v=(document.getElementById('nwe-gp')||{}).value||NWE.gpv||'',l=String(NWE.glv||'').replace(/\s+/g,' ').trim().slice(0,60);
  NWE.gf=false;f.hidden=true;const at=nweOffsAt(NWE.gk0);NWE.gk0=null;NWE.glv='';const li=document.getElementById('nwe-gl');if(li)li.value='';
  ed.focus();nweAt(at);
  if(ok&&nwGoOk(v)){document.execCommand('insertHTML',false,`<a data-go="${v}" href="#${v}">${esc(l||'Open '+nwPageName(v))}</a>&nbsp;`);NWE.dirty=true;nweKeep();}
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nwe-go-ok"],[data-act="nwe-go-x"]');if(el)nweGoDone(el.dataset.act==='nwe-go-ok');});
document.addEventListener('keydown',e=>{if(e.target.id!=='nwe-gl'&&e.target.id!=='nwe-gp')return;if(e.key==='Enter'){e.preventDefault();nweGoDone(true);}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();nweGoDone(false);}});
/* the toolbar's Table: a balance table (Change, Before, After) where the caret is, or, with the caret inside one, a row
   below the caret's row */
const nweTable=()=>`<table data-bt=""><thead><tr><th>Change</th><th>Before</th><th>After</th></tr></thead><tbody>${'<tr><td>…</td><td>…</td><td>…</td></tr>'.repeat(3)}</tbody></table><p><br></p>`;
function nweTableCmd(){
  const ed=NWE.node,s=getSelection(),n=s.rangeCount?s.anchorNode:null,el=n&&(n.nodeType===1?n:n.parentElement),tr=el&&el.closest?el.closest('tr'):null,tb=tr&&tr.closest('table');
  if(tb&&ed.contains(tb)){
    const row=document.createElement('tr');row.innerHTML='<td>…</td>'.repeat(Math.max(3,tr.children.length));
    if(tr.parentElement&&tr.parentElement.tagName==='THEAD'){const b=tb.tBodies[0]||tb.appendChild(document.createElement('tbody'));b.insertBefore(row,b.firstChild);}else tr.after(row);
    const r=document.createRange();r.selectNodeContents(row.cells[0]);s.removeAllRanges();s.addRange(r);return;}
  document.execCommand('insertHTML',false,nweTable());
}
/* a game link in a post opens its page, counted once (nwClick); in the editor and its preview it stays put */
/*@lazy-end*/
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.nw-body a.nw-go[data-go]');if(!a)return;e.preventDefault();
  if(a.closest('#nwe-body,.nwe-prev'))return;e.stopPropagation();
  const v=a.dataset.go,art=a.closest('article.nw-post'),m=art&&/^nw-([A-Za-z0-9]{20})$/.exec(art.id);
  if(!nwGoOk(v)){toast('That page is no longer in the game.');return;}
  if(m)nwClick(m[1],v);go(v);try{window.scrollTo(0,0);}catch(err){}},true);
/*@lazy staff*/
/* run a toolbar command where the caret is */
function nweCmd(c){
  const ed=NWE.node;if(!ed)return;
  if(c==='image'){const f=document.getElementById('nwe-file');if(f)f.click();return;}
  ed.focus();
  if(c==='patch'){document.execCommand('insertHTML',false,nwePatch());NWE.dirty=true;nweKeep();return;}
  if(c==='golink'){nweGoAsk();return;}
  if(c==='btable'){nweTableCmd();NWE.dirty=true;nweKeep();return;}
  try{document.execCommand('styleWithCSS',false,false);document.execCommand('defaultParagraphSeparator',false,'p');}catch(e){}
  if(['h2','h3','p','blockquote','pre'].includes(c)){const cur=String(document.queryCommandValue('formatBlock')||'').toLowerCase().replace(/[<>]/g,'');document.execCommand('formatBlock',false,'<'+(cur===c&&c!=='p'?'p':c)+'>');}
  else if(c==='link'){
    const c=NWE.lc;NWE.lc=null;
    const u=String(NWE.lu||'').trim();NWE.lu='';
    if(!c)return nweLinkAsk();
    if(!u||u==='https://')return;
    ed.focus();nweAt(c);
    if(c&&(c[0]!==c[2]||c[1]!==c[3]))document.execCommand('createLink',false,u);else document.execCommand('insertHTML',false,`<a href="${esc(u)}">${esc(u)}</a>`);
  }
  else document.execCommand(c,false,null);
  NWE.dirty=true;nweKeep();nweState();
}
/* the toolbar shows what applies where the caret is */
function nweState(){
  const ed=NWE.node;if(!ed||!ed.isConnected)return;const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode))return;
  let blk='';try{blk=String(document.queryCommandValue('formatBlock')||'').toLowerCase().replace(/[<>]/g,'');}catch(e){}
  document.querySelectorAll('.nwe-b[data-nwc]').forEach(b=>{const c=b.dataset.nwc;let on=null;
    if(['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList'].includes(c))try{on=document.queryCommandState(c);}catch(e){}
    else if(['h2','h3','blockquote','pre'].includes(c))on=blk===c;
    if(on!==null)b.setAttribute('aria-pressed',String(!!on));});
}
document.addEventListener('selectionchange',()=>{if(NWE.node&&S.view==='admin-news')nweState();});
/* images: at most NW_IMG_SIDE pixels on the long side and NW_IMG_MAX bytes (or the limits given), as WebP where the browser writes it
   (JPEG on a white ground where not); a small GIF goes as it is, so it keeps moving */
let NW_WEBP=null;
async function nwImgPrep(file,max=NW_IMG_MAX,side=NW_IMG_SIDE){
  if(!/^image\//.test(file.type))throw new Error(file.name+' is not an image.');
  let img;try{img=await createImageBitmap(file);}catch(e){img=await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>ok(i);i.onerror=()=>no(new Error(file.name+' could not be read.'));i.src=u;});}
  const W=img.width||img.naturalWidth,H=img.height||img.naturalHeight;if(!W||!H)throw new Error(file.name+' could not be read.');
  if(file.type==='image/gif'&&file.size<=max&&W<=4096&&H<=4096)return {blob:file,m:'image/gif',w:W,h:H};
  if(NW_WEBP===null)try{NW_WEBP=document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');}catch(e){NW_WEBP=false;}
  const type=NW_WEBP?'image/webp':'image/jpeg';let s=Math.min(1,side/Math.max(W,H));
  for(let k=0;k<6;k++,s*=.75){
    const w=Math.max(1,Math.round(W*s)),h=Math.max(1,Math.round(H*s)),cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const g=cv.getContext('2d');if(!NW_WEBP){g.fillStyle='#fff';g.fillRect(0,0,w,h);}g.drawImage(img,0,0,w,h);
    for(const q of [.86,.76,.64]){const b=await new Promise(r=>cv.toBlob(r,type,q));if(b&&b.size<=max)return {blob:b,m:type,w,h};}
  }
  throw new Error(file.name+' is too large, even made smaller.');
}
const nwB64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).replace(/^data:[^,]*,/,''));r.onerror=()=>no(r.error);r.readAsDataURL(blob);});
async function nweUpload(files){
  const ed=NWE.node;if(!ed||!S.db)return;
  let at=nweCaret();
  NWE.up+=Math.min(12,files.length);NWE.err=files.length>12?'Twelve images at a time: the rest were left out.':'';render();
  for(const f of files.slice(0,12)){
    try{
      const x=await nwImgPrep(f),id=nwId(),d=await nwB64(x.blob);
      await S.db.doc('devnewsImg/'+id).set({d,m:x.m,w:x.w,h:x.h,by:S.uid,t:Date.now()});
      const url=URL.createObjectURL(x.blob);NW_IMG[id]=url;nwImgKeep(id,x.blob);
      ed.focus();nweAt(at);
      document.execCommand('insertHTML',false,`<img data-img="${id}" alt="" src="${esc(url)}" class="nw-img"><p><br></p>`);
      at=nweCaret();NWE.dirty=true;nweKeep();
    }catch(e){NWE.err=(e&&e.message)||'An image could not be uploaded.';}
    NWE.up--;render();
  }
}
async function nweSave(pub){
  const ed=NWE.node,n=S.nation;if(!ed||NWE.busy)return;
  const ti=NWE.ti.trim().slice(0,140),h=nwClean(ed.innerHTML),ex=nwText(h).slice(0,280);
  NWE.err='';
  if(NWE.up)NWE.err='Wait until the images have finished uploading.';
  else if(!ti)NWE.err='Give the post a title.';
  else if(!ex&&!h.includes('<img'))NWE.err='Write the post first.';
  else if(h.length>100000)NWE.err='The post is too long: split it into two.';
  else if(NWE.as==='staff'&&!NWE.nm.trim())NWE.err='Sign the post with a name.';
  const po=NWE.po.split('\n').map(x=>x.trim().slice(0,80)).filter(Boolean),pend=NWE.pend?Date.parse(NWE.pend+'T23:59:59'):0;
  if(!NWE.err&&NWE.pq.trim()&&(po.length<2||po.length>6))NWE.err='A poll needs two to six answers, one on each line.';
  else if(!NWE.err&&!NWE.pq.trim()&&po.length)NWE.err='Give the poll a question, or clear its answers.';
  if(NWE.err){render();return;}
  NWE.busy=true;render();
  const now=Date.now(),id=NWE.id||nwId(),staff=NWE.as!=='nation'||!n;
  /* t is the publication time (a draft's: when it was started); publishing a draft makes it new, and a change
     to a published post keeps its place and says it was updated */
  const d={ti,h,ex,as:staff?'staff':'nation',by:S.uid,nm:staff?NWE.nm.trim().slice(0,80):String(n.name).slice(0,80),pub:!!pub,t:pub&&!NWE.pub?now:NWE.t||now};
  if(staff){const rl=NWE.rl.trim().slice(0,60);if(rl)d.rl=rl;try{localStorage.setItem(LS_NWE_BY,JSON.stringify({nm:d.nm,rl:rl}));}catch(e){}}
  else{const fl=JSON.stringify(n.flag||{});if(fl.length<=4000)d.fl=fl;d.rg=REG.id;}
  if(pub&&NWE.pub)d.ed=now;
  if(NWE.lk)d.lk=true;
  if(NW_TAG[NWE.tg])d.tg=NWE.tg;
  if(NWE.pn)d.pn=true;
  if(NWE.ip)d.ip=true;
  if(NWE.pq.trim())d.pl={q:NWE.pq.trim().slice(0,200),o:po,...(pend?{end:pend}:{}),...(NWE.pm>1?{m:Math.min(NWE.pm,po.length)}:{})};
  const im=[...new Set([...h.matchAll(/data-img="([A-Za-z0-9]{20})"/g)].map(m=>m[1]))];if(im.length)d.im=im.slice(0,40);
  try{
    await S.db.doc('devnews/'+id).set(d);
    /* one post is pinned at a time: pinning this one unpins the others */
    if(d.pn){const o=await S.db.collection('devnews').where('pn','==',true).get();
      await Promise.all(o.docs.filter(x=>x.id!==id).map(x=>{const v=x.data();delete v.pn;v.by=S.uid;return S.db.doc('devnews/'+x.id).set(v);}));}
    if(pub||NWE.pub||d.pn)await nwIndex();
    /* an important post is told by notification when it is first published, or first marked important once published */
    const was=NWE.pub,tell=!!(d.pub&&d.ip&&(!was||!NWE.ip0));Object.assign(NWE,{id,pub:d.pub,t:d.t,dirty:false,busy:false,ip0:!!(d.pub&&d.ip)});nweDrop();NW.posts=null;NWE.list=null;
    NWE.msg=pub?(was?'The post is updated.':'The post is published. Players see it under Development news, with a count in their menu.'):was?'The post is back to a draft: players no longer see it.':'The draft is saved. Only admins see it.';
    if(tell)nwePush(id);
  }catch(e){NWE.busy=false;NWE.err='The post could not be saved'+(e&&e.code?' ('+e.code+')':'')+'.';}
  render();
}
/* an important post just published: a notification on the devices of every player who asked for them, once
   (functions/letters.js, newsPush) */
async function nwePush(id){
  try{const api=await window.claude.use('letters');if(!api||typeof api.newsPush!=='function')throw new Error('no connection');
    const r=await api.newsPush(id),d=r&&r.data&&typeof r.data==='object'?r.data:r||{};
    NWE.msg+=d.again?' Its notification had already gone out.':` A notification went to ${d.players||0} ${d.players===1?'player':'players'} (${d.n||0} ${d.n===1?'device':'devices'}).`;}
  catch(e){NWE.msg+=' The notification could not be sent: '+((e&&e.message)||'no connection')+'.';}
  delete NW.stat[id];if(S.view==='admin-news')render();
}
function nwePreview(){
  const n=S.nation,staff=NWE.as!=='nation'||!n;
  const p={id:'preview',ti:NWE.ti.trim()||'Untitled',h:'',as:staff?'staff':'nation',nm:staff?NWE.nm.trim()||'Edictum team':n.name,rl:NWE.rl.trim(),fl:staff?'':JSON.stringify(n.flag||{}),rg:REG.id,t:NWE.t||Date.now(),ed:0,
    pl:nwPoll({q:NWE.pq,o:NWE.po.split('\n').map(x=>x.trim()),m:NWE.pm})};
  return `<section class="nwe-prev" aria-label="Preview"><p class="eyebrow">Preview: as players will see it</p><article class="paper nw-post"><p class="nw-date">${NWE.pn?'<span class="nw-pin">Pinned</span>':''}${NWE.ip?'<span class="nw-imp">Important</span>':''}${NW_TAG[NWE.tg]?`<span class="nw-tag t-${NWE.tg}">${esc(NW_TAG[NWE.tg])}</span>`:''}<time>${esc(fmtDate(p.t))}</time></p><h2 class="nw-ti">${esc(p.ti)}</h2>${nwByline(p)}<div class="nw-body">${nwImgs(nwClean(NWE.node?NWE.node.innerHTML:''))}</div>${p.pl?`<section class="nw-pl"><p class="nw-pl-q"><span class="nw-pl-l">Poll</span>${esc(p.pl.q)}</p><ol class="nw-pl-os">${p.pl.o.map(o=>`<li><span class="btn ghost nw-pl-b">${esc(o)}</span></li>`).join('')}</ol></section>`:''}</article></section>`;
}
function nweView(){
  const n=S.nation,by=NWE.as!=='nation',tools=NWE_TOOLS.map(t=>t?`<button type="button" class="nwe-b" data-nwc="${t[0]}" title="${esc(t[2])}" aria-label="${esc(t[2])}"${['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList','h2','h3','blockquote','pre'].includes(t[0])?' aria-pressed="false"':''}>${t[1]}</button>`:'<span class="nwe-sep" aria-hidden="true"></span>').join('');
  return `<button type="button" class="back" data-act="nwe-back">← All posts</button>
    <p class="eyebrow">Admin portal · Development news</p><h1 class="display">${NWE.id?(NWE.pub?'Edit a published post':'Edit a draft'):'Write a post'}</h1>
    ${NWE.msg?`<p class="hint nwe-msg" role="status">${esc(NWE.msg)}</p>`:''}
    <div class="field nwe-f"><label for="nwe-ti">Title</label><input class="input nwe-ti" id="nwe-ti" maxlength="140" value="${esc(NWE.ti)}" placeholder="What is new" autocomplete="off"></div>
    <fieldset class="nwe-as"><legend class="lbl">Post as</legend>
      <label class="nwe-opt"><input type="radio" name="nwe-as" value="staff"${by?' checked':''}><span><b>${esc(NWE.nm||'Pascal')}</b>${NWE.rl?` (${esc(NWE.rl)})`:''} ${STAFF_PILL}</span></label>
      ${by?`<div class="nwe-by"><div class="field"><label for="nwe-nm">Name</label><input class="input" id="nwe-nm" maxlength="80" value="${esc(NWE.nm)}" autocomplete="off"></div><div class="field"><label for="nwe-rl">Role</label><input class="input" id="nwe-rl" maxlength="60" value="${esc(NWE.rl)}" autocomplete="off"></div></div>`:''}
      ${n?`<label class="nwe-opt"><input type="radio" name="nwe-as" value="nation"${by?'':' checked'}><span class="nwe-opt-n">${nwFlag(JSON.stringify(n.flag||{}),n.name)}<b>${esc(n.name)}</b> <span class="hint">your nation, in ${esc(REG.name)}</span></span></label>`:''}
    </fieldset>
    <div class="nwe-meta"><div class="field"><label for="nwe-tg">Kind of post</label><select class="input" id="nwe-tg"><option value="">None</option>${NW_TAGS.map(([v,l])=>`<option value="${v}"${NWE.tg===v?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
      <label class="nwe-chk"><input type="checkbox" id="nwe-pn"${NWE.pn?' checked':''}> Pin to the top of the page <span class="hint">(unpins any other)</span></label>
      <label class="nwe-chk"><input type="checkbox" id="nwe-ip"${NWE.ip?' checked':''}> Important <span class="hint">(a notification when published, and pinned in the bell until read)</span></label></div>
    <p class="lbl" id="nwe-body-l">Text <button type="button" class="linkish small nwe-cl" data-act="nwe-cl"${NWE.cl?' disabled':''}>${NWE.cl?'Reading GitHub…':'Draft patch notes from merged pull requests'}</button></p>
    <div class="nwe-tools" role="toolbar" aria-label="Formatting" aria-controls="nwe-body">${tools}</div>
    <div class="nwe-lf" id="nwe-lf"${NWE.lf?'':' hidden'}><div class="field"><label for="nwe-url">Link to which address?</label><input class="input" id="nwe-url" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(NWE.lfv||'')}"></div><button type="button" class="btn small" data-act="nwe-link-ok">Add link</button><button type="button" class="btn ghost small" data-act="nwe-link-x">Cancel</button><p class="err" id="nwe-lerr" role="alert"${NWE.lkErr?'':' hidden'}>${esc(NWE.lkErr||'')}</p></div>
    <div class="nwe-lf" id="nwe-gf"${NWE.gf?'':' hidden'}><div class="field"><label for="nwe-gp">Open which page?</label><select class="input" id="nwe-gp">${nwGoPages().map(v=>`<option value="${v}"${NWE.gpv===v?' selected':''}>${esc(nwPageName(v))}</option>`).join('')}</select></div><div class="field"><label for="nwe-gl">Words on the button</label><input class="input" id="nwe-gl" maxlength="60" placeholder="Open the page" autocomplete="off" value="${esc(NWE.glv||'')}"></div><button type="button" class="btn small" data-act="nwe-go-ok">Add the button</button><button type="button" class="btn ghost small" data-act="nwe-go-x">Cancel</button></div>
    <div id="nwe-host" class="nwe-host"></div>
    <input type="file" id="nwe-file" accept="image/*" multiple hidden>
    <p class="hint">${NWE.up?`<b>Uploading ${NWE.up} ${NWE.up===1?'image':'images'}…</b> `:''}Paste or drop images into the text, or use Image. They are made smaller (at most ${NW_IMG_SIDE} pixels wide) before they upload. Links open in a new tab.</p>
    <details class="nwe-poll"${NWE.pq||NWE.po||NWE.pOpen?' open':''}><summary>Add a poll</summary>
      <div class="field"><label for="nwe-pq">Question</label><input class="input" id="nwe-pq" maxlength="200" value="${esc(NWE.pq)}" placeholder="Which region should open next?" autocomplete="off"></div>
      <div class="field"><label for="nwe-po">Answers, one on each line (two to six)</label><textarea class="input" id="nwe-po" rows="4" aria-describedby="nwe-pon">${esc(NWE.po)}</textarea><p class="hint" id="nwe-pon">${nwePollCount(NWE.po)}</p></div>
      <div class="field"><label for="nwe-pm">Each nation may pick</label><select class="input" id="nwe-pm">${[1,2,3,4,5,6].map(k=>`<option value="${k}"${NWE.pm===k?' selected':''}>${k===1?'one answer':'up to '+k+' answers'}</option>`).join('')}</select></div>
      <div class="field"><label for="nwe-pend">Closes after (optional)</label><input class="input" id="nwe-pend" type="date" value="${esc(NWE.pend)}"></div>
      <p class="hint">${NWE.pm>1?'One ballot per nation':'One vote per nation'}, guests too. Players see the results once they vote, and everyone once it closes, with the winner and a split by region; you see them always.${NWE.pub?' Changing the answers of a running poll mixes up its votes.':''}</p></details>
    <label class="nwe-chk"><input type="checkbox" id="nwe-lk"${NWE.lk?' checked':''}> Close the comments on this post</label>
    ${NWE.err?`<p class="err" role="alert">${esc(NWE.err)}</p>`:''}
    <div class="row nwe-acts"><button type="button" class="btn" data-act="nwe-pub"${NWE.busy||NWE.up?' disabled':''}>${NWE.busy?'Saving…':NWE.pub?'Update the post':'Publish'}</button>
      <button type="button" class="btn ghost" data-act="nwe-draft"${NWE.busy||NWE.up?' disabled':''}>${NWE.pub?'Unpublish to a draft':'Save as draft'}</button>
      <button type="button" class="btn ghost" data-act="nwe-prev" aria-pressed="${NWE.prev}">${NWE.prev?'Hide the preview':'Preview'}</button>
      ${NWE.pub&&NWE.id?`<button type="button" class="btn ghost" data-act="nwe-view">See it on the news page</button>`:''}</div>
    ${NWE.ask==='leave'?`<div class="adm-ask"><p>Leave without saving? Your changes since the last save are lost.</p><div class="row"><button type="button" class="btn danger small" data-act="nwe-leave-yes">Leave</button><button type="button" class="btn ghost small" data-act="nwe-leave-no">Keep editing</button></div></div>`:''}
    ${NWE.prev?nwePreview():''}`;
}
/* reach: reads as a share of the nations that played in the week after a post came out: the statistics' a7 for the night a
   week later (statsDays), or today's for a post less than a week old or older than the daily records */
const NW_REACH_TIP='Reads as a share of the nations that played in the week after the post came out (today’s count for a post less than a week old).';
function nwReachLoad(){if(ADMST.d['']||NW.reachAsk||!S.isOwner)return;NW.reachAsk=true;
  stKept('').then(k=>k||adminRequest({op:'stats',reg:''})).then(d=>{if(d)ADMST.d['']=d;if(S.view==='admin-news')render();},()=>{NW.reachErr=true;if(S.view==='admin-news')render();});}
function nwReach(p,st){
  const d=ADMST.d[''];if(!d||!st||!p.pub)return null;
  const now=Date.now(),want=p.t+7*DAY,key=new Date(want).toISOString().slice(0,10),h=want<now?(d.history||[]).find(x=>x&&x.d>=key&&x.a7>0&&!x.est):null,a7=h?h.a7:Number(d.a7)||0;
  return a7>0?{pc:Math.round(st.n*100/a7),a7,now:!h}:null;
}
const nwNone='<span class="hint" aria-label="None">—</span>';
function nwReachCell(p,st){
  if(!p.pub)return nwNone;const r=nwReach(p,st);
  if(!r)return ADMST.d['']||NW.reachErr?nwNone:'<span class="hint">…</span>';
  return `<span title="${r.pc}% of ${r.a7.toLocaleString('en-US')} nations${r.now?', today’s count':''}">${r.pc}%</span>`;
}
function nwClicksCell(st){
  const g=st?Object.entries(st.g||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]):[],k=g.reduce((a,[,n])=>a+n,0);
  return k?`<span title="${esc(g.map(([v,n])=>(nwPageName(v)||v)+': '+n).join(', '))}">${k.toLocaleString('en-US')}</span>`:nwNone;
}
function nwSentCell(st){
  if(!st||!(st.m||st.pt))return nwNone;const a=[];
  if(st.m)a.push(`${st.m.toLocaleString('en-US')} ${st.m===1?'letter':'letters'}`);
  if(st.pt)a.push(`<span title="${st.pn.toLocaleString('en-US')} ${st.pn===1?'player':'players'}">${st.ps.toLocaleString('en-US')} ${st.ps===1?'notification':'notifications'}</span>`);
  return a.join('<br>');
}
/*@lazy-view*/
function nwAdminView(){
  if(NWE.node)return admShell('admin-news',nweView());
  if(!NWE.list&&!NWE.lbusy&&!NWE.lerr)nweList();
  nwReachLoad();
  const L=NWE.list,ask=NWE.lask;
  return admShell('admin-news',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Development news</h1>
    <p class="lede">Posts about the game for every player, on the Development news page under Other. A newly published post shows a count beside the page in every player’s menu until they open it. Drafts are seen only by admins. ${esc(NW_READS_TIP)}</p>
    <div class="row"><button type="button" class="btn" data-act="nwe-new">Write a post</button><button type="button" class="btn ghost" data-act="go" data-v="devnews">Open the news page</button></div>
    ${NWE.lerr?`<p class="err">${esc(NWE.lerr)}</p>`:''}
    ${!L?`<p class="hint">${NWE.lbusy?'Fetching the posts…':''}</p>`:!L.length?'<p class="hint" data-none="book">No posts yet.</p>':`<div class="tbl-wrap nwe-tbl"><table class="tbl"><thead><tr><th>Title</th><th>State</th><th>Date</th><th class="num"><span title="${esc(NW_READS_TIP)}">Reads</span></th><th class="num"><span title="${esc(NW_REACH_TIP)}">Reach</span></th><th class="num">Comments</th><th class="num"><span title="Game links in the post followed, each counted once per player and page">Link clicks</span></th><th class="num"><span title="Letters by post that carried the post, and notifications sent for an important post">Sent</span></th><th>Signed</th><th><span class="u-sr">Actions</span></th></tr></thead><tbody>
      ${L.map(p=>{const st=NW.stat[p.id],rx=st?NW_RX.reduce((a,[k])=>a+(st.r[k]||0),0):0,vt=st?st.v.reduce((a,b)=>a+b,0):0;if(!st&&p.pub)nwExtras([p]);
        return `<tr><td><b>${esc(p.ti)}</b>${p.tg?` <span class="nw-tag t-${p.tg}">${esc(NW_TAG[p.tg])}</span>`:''}${p.pn?' <span class="chip nwe-live">Pinned</span>':''}${p.ip?' <span class="chip nwe-imp">Important</span>':''}${p.lk?' <span class="chip">Comments closed</span>':''}
          ${p.pub&&(rx||p.pl)?`<div class="hint nwe-tot">${rx?NW_RX.filter(([k])=>st.r[k]).map(([k,e])=>e+' '+st.r[k]).join(' · '):''}${p.pl?`${rx?' — ':''}Poll: ${p.pl.m>1?`${st?st.vn:0} ${st&&st.vn===1?'voter':'voters'}`:`${vt} ${vt===1?'vote':'votes'}`}${vt?' ('+p.pl.o.map((o,i)=>esc(o)+' '+(st.v[i]||0)).join(', ')+')':''}`:''}</div>`:''}</td><td><span class="chip${p.pub?' nwe-live':''}">${p.pub?'Published':'Draft'}</span></td><td>${esc(fmtDate(p.ed||p.t))}</td><td class="num nwe-rd">${!p.pub&&!(st&&st.n)?'<span class="hint" aria-label="None">—</span>':st?st.n.toLocaleString('en-US'):'<span class="hint">…</span>'}</td><td class="num">${nwReachCell(p,st)}</td><td class="num">${p.pub&&NW.cnt[p.id]!=null?NW.cnt[p.id].toLocaleString('en-US'):nwNone}</td><td class="num">${nwClicksCell(st)}</td><td class="num nwe-sent">${nwSentCell(st)}</td><td>${esc(p.nm)}${p.as==='staff'&&p.rl?` <span class="hint">(${esc(p.rl)})</span>`:''}</td>
        <td><div class="row"><button type="button" class="btn ghost small" data-act="nwe-edit" data-id="${p.id}">Edit</button><button type="button" class="btn ghost small adm-danger" data-act="nwe-del" data-id="${p.id}">Delete</button></div>
        ${ask===p.id?`<div class="adm-ask"><p>Delete “${esc(p.ti)}” with its images and comments?</p><div class="row"><button type="button" class="btn danger small" data-act="nwe-del-yes" data-id="${p.id}">Yes, delete</button><button type="button" class="btn ghost small" data-act="nwe-del-no">Cancel</button></div></div>`:''}</td></tr>`;}).join('')}
    </tbody></table></div>`}`);
}

/*@lazy-end*/
/* ── hooks ── */
EXT_PAGES.push('devnews');NAV_LABELS.devnews='Development news';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='other');if(g){g.l='Other';if(!g.v.includes('devnews'))g.v.unshift('devnews');}})();
NAV_WORDS.devnews='news updates changelog patch notes announcements development blog team comments';
VIEWS_EXT.devnews=now=>nwView(now);
ADM_VIEWS.push('admin-news');
NORM_HOOKS.push((n,d)=>{const t=Number(d&&d.nws);if(Number.isFinite(t)&&t>0)n.nws=t;});
navBadges=(f=>function(){const b=f.apply(this,arguments),k=NTF.nwc===0?0:nwUnread();if(k)(b.devnews=b.devnews||[]).push({h:`<span class="badge" aria-hidden="true">${k}</span>`,t:k===1?'1 new post':k+' new posts'});return b;})(navBadges);
shell=(f=>function(){if(S.view==='admin-news'&&S.isOwner)return nwAdminView();return f.apply(this,arguments);})(shell);
connect=(f=>async function(){const r=await f.apply(this,arguments);nwListen();return r;})(connect);
tick=(f=>function(){nwListen();return f.apply(this,arguments);})(tick);
go=(f=>function(v){
  /* a notice in the bell opening one post keeps it in focus (NW.keepFocus) */
  if(!NW.keepFocus&&(v!=='devnews'||S.view==='devnews'&&!S.noPush))NW.focus='';NW.keepFocus=false;
  if(v==='devnews'&&S.view!=='devnews'){NW.seenAt=nwSeenT(S.nation);NW.ask=null;NW.opened=false;nwSeen();if(NW.posts&&Date.now()-NW.at>6e4)NW.posts=null;else nwAuto();}
  if(v!=='devnews'&&S.view==='devnews')for(const k of Object.keys(NW.cm))nwClose(k);
  /* coming back to the portal page: the list, unless the editor holds unsaved changes */
  if(v==='admin-news'&&S.view!=='admin-news'){if(NWE.node&&!NWE.dirty)NWE.node=null;if(!NWE.node)NWE.list=null;}
  return f.apply(this,arguments);})(go);
/* what the next letters typed will be, with the caret alone (nothing selected): the browser keeps it only while the caret
   stays put */
const NWE_TYPE=['bold','italic','underline','strikeThrough'];
render=(f=>function(){
  /* keep the editor's element, and its caret, across the redraw; and with the caret alone, the bold, italic, underline and
     strike set for the next letters. A redraw moves the caret, which forgets them: a word typed after Bold was turned off
     came out bold when anything drew the page in between (CI, 8 December 2026: the rest of the post in bold) */
  const ed=NWE.node,was=!!(ed&&ed.isConnected),foc=was&&ed.contains(document.activeElement),sel=foc?nweCaret():null;
  /* and where the writer had scrolled to: in the box (an element taken out of the page forgets its scroll) and on the page
     (render puts the page back where it was while the box is still out, so a page scrolled down far came back shorter) */
  const top=was?ed.scrollTop:0,y0=window.scrollY;
  let ty=null;if(sel&&sel[0]===sel[2]&&sel[1]===sel[3])ty=NWE_TYPE.map(c=>{try{return document.queryCommandState(c);}catch(e){return null;}});
  const out=f.apply(this,arguments),host=ed&&document.getElementById('nwe-host');
  /* a page patched in place leaves the editor in its host (rpOwn): nothing to put back, and moving it would forget its
     scroll */
  if(host&&ed.parentNode!==host){host.appendChild(ed);
    if(top&&Math.abs(ed.scrollTop-top)>1)ed.scrollTop=top;
    if(was&&window.scrollY<y0-1)window.scrollTo({top:y0,left:0,behavior:'instant'});
    if(foc)try{ed.focus({preventScroll:true});nweAt(sel);
    if(ty){let back=false;NWE_TYPE.forEach((c,i)=>{if(ty[i]==null)return;let now=null;try{now=document.queryCommandState(c);}catch(e){}
      if(now!=null&&now!==ty[i]){try{document.execCommand('styleWithCSS',false,false);document.execCommand(c);back=true;}catch(e){}}});if(back)nweState();}
  }catch(e){}}
  return out;})(render);
document.addEventListener('input',e=>{
  const t=e.target,id=t&&t.id||'';
  if(id.startsWith('nw-ct-')){const p=t.dataset.p;NW.draft[p]=t.value.slice(0,1000);nwDraftKeep();const c=document.getElementById('nw-cc-'+p);if(c)c.textContent=NW.draft[p].length+' / 1000';return;}
  /* the search runs as the player types, keeping the box and its caret */
  if(id==='nw-q'){NW.q=t.value.slice(0,80);const at=t.selectionStart;render();const q=document.getElementById('nw-q');if(q){q.focus({preventScroll:true});try{q.setSelectionRange(at,at);}catch(e){}}return;}
  if(id==='nwe-pq'||id==='nwe-po'){NWE[id.slice(4)]=t.value;NWE.dirty=true;if(id==='nwe-po'){const c=document.getElementById('nwe-pon');if(c)c.innerHTML=nwePollCount(t.value);}return;}
  if(id==='nwe-gl'){NWE.glv=t.value.slice(0,60);return;}
  if(id==='nwe-ti'){NWE.ti=t.value.slice(0,140);NWE.dirty=true;nweKeep();return;}
  if(id==='nwe-nm'||id==='nwe-rl'){NWE[id.slice(4)]=t.value;NWE.dirty=true;const o=document.querySelector('.nwe-opt input[value="staff"]+span b');if(o&&id==='nwe-nm')o.textContent=t.value||'Pascal';}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if(t.name==='nwe-as'){NWE.as=t.value==='nation'?'nation':'staff';NWE.dirty=true;render();return;}
  if(t.id==='nwe-lk'){NWE.lk=t.checked;NWE.dirty=true;return;}
  if(t.id==='nwe-pn'){NWE.pn=t.checked;NWE.dirty=true;return;}
  if(t.id==='nwe-ip'){NWE.ip=t.checked;NWE.dirty=true;return;}
  if(t.id==='nwe-pm'){NWE.pm=Math.max(1,Math.min(6,Math.floor(Number(t.value))||1));NWE.dirty=true;render();return;}
  if(t.id==='nwe-gp'){NWE.gpv=t.value;return;}
  if(t.id==='nwe-tg'){NWE.tg=NW_TAG[t.value]?t.value:'';NWE.dirty=true;return;}
  if(t.id==='nwe-pend'){NWE.pend=/^\d{4}-\d{2}-\d{2}$/.test(t.value)?t.value:'';NWE.dirty=true;return;}
  if(t.id==='nwe-file'){const f=[...(t.files||[])];t.value='';if(f.length)nweUpload(f);}
});
document.addEventListener('submit',e=>{const f=e.target;if(f&&f.id==='nw-sf'){e.preventDefault();return;}if(!f||!f.id||!f.id.startsWith('nw-cf-'))return;e.preventDefault();nwSend(f.dataset.p);});
/* toolbar buttons keep the caret in the text */
document.addEventListener('mousedown',e=>{if(e.target.closest&&e.target.closest('.nwe-b'))e.preventDefault();});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('.nwe-b[data-nwc]');if(b){e.preventDefault();nweCmd(b.dataset.nwc);return;}
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a.slice(0,3)==='nw-'){
    if(a==='nw-retry'){NW.err='';NW.posts=null;nwLoad(false);render();return;}
    if(a==='nw-older'){nwLoad(true);render();return;}
    if(a==='nw-cm'){const id=el.dataset.id;if(NW.cm[id])nwClose(id);else nwOpen(id);render();const t=document.querySelector(`[data-act="nw-cm"][data-id="${id}"]`);if(t)try{t.focus({preventScroll:true});}catch(err){}return;}
    if(a==='nw-ask-no'){NW.ask=null;render();return;}
    if(a==='nw-tag'){NW.tag=NW.tag===el.dataset.v?'':el.dataset.v||'';NW.focus='';render();window.scrollTo(0,0);return;}
    if(a==='nw-arc'){if(NW.arcOpen||NW.tag||NW.q.trim()){NW.arcOpen=false;NW.tag='';NW.q='';}else NW.arcOpen=true;render();return;}
    if(a==='nw-one'){e.preventDefault();nwFocus(el.dataset.id);render();window.scrollTo(0,0);return;}
    if(a==='nw-all'){nwFocus('');render();return;}
    if(a==='nw-sort'){NW.sort=['new','top'].includes(el.dataset.v)?el.dataset.v:'old';render();return;}
    if(a==='nw-up'){nwUpvote(el.dataset.p,el.dataset.id);return;}
    if(a==='nw-pick'){const id=el.dataset.id,i=Number(el.dataset.v),p=nwPostOf(id),s=new Set(NW.pick[id]||[]);if(s.has(i))s.delete(i);else if(!p||!p.pl||s.size<p.pl.m)s.add(i);NW.pick[id]=[...s].sort((x,y)=>x-y);render();return;}
    if(a==='nw-vote-m'){const id=el.dataset.id;if((NW.pick[id]||[]).length)nwTally(id,'newsVote',NW.pick[id].slice());return;}
    if(a==='nw-pl-reg'){const id=el.dataset.id;NW.plReg[id]=!NW.plReg[id];render();return;}
    if(a==='nw-unfold'){const id=el.dataset.id;NW.open[id]=true;render();const h=document.getElementById('nw-h-'+id);if(h){h.tabIndex=-1;try{h.focus({preventScroll:true});}catch(err){}}return;}
    if(a==='nw-toc'){const t=document.getElementById(el.dataset.t||'');if(t){t.tabIndex=-1;t.scrollIntoView({block:'start'});try{t.focus({preventScroll:true});}catch(err){}}return;}
    if(a==='nw-jump'){e.preventDefault();const id=el.dataset.id;if(!NW.cm[id])nwOpen(id);render();const c=document.getElementById('nw-cm-'+id);if(c)c.scrollIntoView({block:'start'});const t=document.getElementById('nw-ct-'+id);if(t)try{t.focus({preventScroll:true});}catch(err){}return;}
    if(a==='nw-share'){const u=location.origin+location.pathname+'#devnews/'+el.dataset.id;
      Promise.resolve(navigator.clipboard&&navigator.clipboard.writeText(u)).then(()=>toast('The link to this post is copied.'),()=>toast('Copy this link: '+u));return;}
    if(a==='nw-rx'){nwTally(el.dataset.id,'newsReact',el.dataset.v);return;}
    if(a==='nw-vote'){nwTally(el.dataset.id,'newsVote',el.dataset.v);return;}
    if(a==='nw-c-re'){NW.reply[el.dataset.p]=el.dataset.id;render();const t=document.getElementById('nw-ct-'+el.dataset.p);if(t)try{t.focus();}catch(err){}return;}
    if(a==='nw-c-re-no'){delete NW.reply[el.dataset.p];render();return;}
    if(a==='nw-edit'&&S.isOwner){const p=nwPostOf(el.dataset.id);if(p){go('admin-news');nweOpen(p);render();}return;}
    if(/^nw-(c-(del|rep|rm|rm-yes|hide|hide-yes|ban|ban-yes)|lock|del|del-yes)$/.test(a))nwAct(a,el.dataset.p||el.dataset.id,el.dataset.p?el.dataset.id:'');
    return;
  }
  if(a.slice(0,4)!=='nwe-'||!S.isOwner)return;
  if(a==='nwe-new'){nweOpen(null);render();const t=document.getElementById('nwe-ti');if(t)t.focus();return;}
  if(a==='nwe-edit'){const p=NWE.list&&NWE.list.find(x=>x.id===el.dataset.id);if(p){nweOpen(p);render();}return;}
  if(a==='nwe-del'){NWE.lask=el.dataset.id;render();return;}
  if(a==='nwe-del-no'){NWE.lask='';render();return;}
  if(a==='nwe-del-yes'){NWE.lask='';nwDelete(el.dataset.id).then(()=>{NWE.list=null;NW.posts=null;toast('The post was deleted.');render();},err=>{toast('The post could not be deleted'+(err&&err.code?' ('+err.code+')':'')+'.');render();});return;}
  if(a==='nwe-pub'){nweSave(true);return;}
  if(a==='nwe-draft'){nweSave(false);return;}
  if(a==='nwe-prev'){NWE.prev=!NWE.prev;render();return;}
  if(a==='nwe-cl'){nweChangelog();return;}
  if(a==='nwe-view'){nweDrop();NWE.node=null;NW.posts=null;go('devnews');return;}
  if(a==='nwe-back'){if(NWE.dirty){NWE.ask='leave';render();return;}nweClose();return;}
  if(a==='nwe-leave-yes'){NWE.ask='';nweClose();return;}
  if(a==='nwe-leave-no'){NWE.ask='';render();return;}
});

/* ── the bell: an important post, pinned until it is read; the results of a poll the nation voted in, once it closes ── */
Object.assign(NOTIF_K,{nwip:'Development news',nwpoll:'Development news'});
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const n=S.nation,t=now||Date.now();if(n&&!n.npc&&!OBS){
  const seen=nwSeenT(n);for(const x of (NW.meta||[]).filter(x=>x.ip&&x.t>seen).slice(0,3))r.pin.push({k:'nwip',txt:`Important: “${x.ti||'a new post'}”. Read it now.`,go:'devnews',nw:x.i});
  let k=0;for(const x of n.nwp||[])if(x.e<=t&&t-x.e<14*DAY){r.ev.push({t:x.e,k:'nwpoll',txt:`The results are in: “${x.q}”. See how the vote went.`,go:'devnews',nw:x.i});k++;}
  if(k)r.ev.sort((a,b)=>b.t-a.t);}}catch(e){}return r;})(notifItems);
/* either opens that post on its own: this runs before the bell's own click, which opens the page */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-nw]');if(!el)return;const id=el.dataset.nw;if(NW_ID.test(id)){NW.focus=id;NW.oneErr='';NW.keepFocus=true;}},true);

