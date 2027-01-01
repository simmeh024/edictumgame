/* ───────── How to play: "Why can’t I …?" (1 January 2027; docs/help.md) ─────────
   The questions players ask when a button stays grey, each answered by looking at the reader's own nation. An item of
   HWY_LIST: k its key, t what follows "Why can’t I", q how a player might type it (for the guide's search), to the topic
   that explains it, v and b the page that does it and the words on the button there, and f(n, now), the conditions as
   they stand now: rows {ok, t, d, to}, ok true (met), false (not met, d says what to do about it) or null (worth
   knowing, and nothing to tick off). t and d are HTML.
   No rule lives here. Every limit, price and figure comes from the function or constant the game itself asks, so a rule
   changed there is changed here; what a player typed (names of nations, cities and alliances) goes through esc(). A
   condition of something that is not open to everyone yet is left out: this page never names it. */
/*@lazy help*/
const HWY_MAX=7;
const hwyRow=(ok,t,d,to)=>({ok,t,...(d?{d}:{}),...(to?{to}:{})});
const hwyYes=(t,d,to)=>hwyRow(true,t,d,to),hwyNo=(t,d,to)=>hwyRow(false,t,d,to),hwyTip=(t,d,to)=>hwyRow(null,t,d,to);
/* the rows of a check, each worked out on its own: one that fails is left out, and marks the answer as not whole (gap) */
function hwyRows(L){
  const o=[];
  for(const f of L){let r=null;try{r=f();}catch(e){o.gap=1;continue;}for(const x of Array.isArray(r)?r:[r])if(x&&x.t)o.push(x);}
  return o;
}
const hwyNum=(k,one,many)=>`${fmt0(k)} ${k===1?one:many}`;
/* some of what a nation has: "your city", "all 3 of your cities", "2 of your 3 cities" */
const hwyPart=(k,all,one,many)=>all===1?`your ${one}`:k===all?`all ${fmt0(all)} of your ${many}`:`${fmt0(k)} of your ${fmt0(all)} ${many}`;
const hwyPeople=p=>`${esc(fmtPop(p))} people`;
/* the first few of some nations, by name */
const hwyNames=(L,m=3)=>list(L.slice(0,m).map(x=>esc(x.n.name)).concat(L.length>m?[`${fmt0(L.length-m)} more`]:[]));
/* not settled yet: that comes first */
const hwyOn=n=>cellOf(n.loc)>=0;
const hwyOff=()=>[hwyNo('Your nation is not on the map yet.','Choose a place for your capital on the World map first.','start'),hwyTip('Once your capital stands, this answer checks everything else for you.')];
/* what needs the other players: a connection, and an account in good standing */
function hwyNet(){
  if(S.banned)return hwyNo('Multiplayer actions are unavailable while this account is banned.','Contact support for help.','account-types');
  if(S.mode!=='world')return hwyNo('Your game is not connected to the other players just now.','Check your connection, then reload the page.');
  const a=accountInfo();
  if(a&&a.reason==='moderated')return hwyNo('Multiplayer actions are unavailable while this nation is under moderation.','Contact support for help.','account-types');
  return hwyYes('You are connected to the other players.');
}
/* the people something asks for */
function hwyPop(n,now,at,what){
  const p=popNow(n,now);
  return p>=at-1e-9?hwyYes(`You have ${hwyPeople(p)}; ${what} opens at ${esc(fmtPopShort(at))}.`)
    :hwyNo(`You have ${hwyPeople(p)}; ${what} opens at ${esc(fmtPopShort(at))}.`,'Your people grow towards what your land can support: claim land, found cities and build.','pop');
}
/* a price against the stockpile; what: "A new city costs" */
function hwyPay(n,now,cost,what){
  const miss=lacking(cost,stockNow(n,now));
  return miss.length?hwyNo(`${what} ${costText(cost)}. You need ${list(miss)} more.`,'Wait for your stockpile to fill, or swap a surplus at the Bureau’s market on the Trade page.','trade')
    :hwyYes(`${what} ${costText(cost)}, and your stores have it.`);
}
/* the places a nation's people allow it in alliances, and the types it has not joined yet */
function hwySeats(n,now){
  const held=alSeatsHeld(myId()),all=alSeatsFor(popNow(n,now));
  return held<all?hwyYes(`You use ${held} of the ${hwyNum(all,'alliance place','alliance places')} your people allow.`):hwyNo(esc(alSeatsMsg()),'','alli');
}
const hwyTypes=()=>AL_TY_KEYS.filter(t=>!alMine(null,t));
function hwyKinds(){
  const f=hwyTypes(),nm=t=>esc(AL_TY_UI[t].n.toLowerCase());
  return f.length?hwyYes(`A nation belongs to one alliance of each type, and you have none yet of these: ${list(f.map(nm))}.`)
    :hwyNo('You already belong to an alliance of every type.','Leave one of them first.','alli');
}
/* the scientists' petition, which founds the research programme */
function hwyPetition(n,now){
  const e=mcEdicts(n),dv=n.nrx&&Number.isInteger(n.nrx.dv)?n.nrx.dv:-1,at=dv>=0?Math.max(RS_AT,dv+RS_AGAIN):RS_AT;
  if((syncInbox(n,now).inbox||[]).some(x=>x.id===RS_ID))return hwyNo('Your scientists’ petition for a laboratory is on your Edicts desk.','Open it and grant it: that founds the research programme.','issues');
  if(rsDue(n))return hwyNo(`You have enacted ${hwyNum(e,'edict','edicts')}, so your scientists’ petition arrives with a coming edict.`,'Keep a place free on your desk, and grant it when it comes.','issues');
  return hwyNo(`You have enacted ${hwyNum(e,'edict','edicts')}; your scientists petition the government at ${fmt0(at)}.`,dv>=0?'You set their petition aside, so they wait a little before they ask again.':'Answer the edicts on your desk. Each one you enact counts; a veto does not.','issues');
}
const HWY_LIST=[
  {k:'claim',t:'claim land',q:['why can i not claim','cannot claim a hex','claim button is grey','no land credits','why is this hex not free','cannot expand my borders'],to:'land',v:'map',b:'Open the World map',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    return hwyRows([
      ()=>{const w=landWaitWhy();return !w?null:w==='wait'?hwyTip(esc(landMsg(w))):hwyNo(esc(landMsg(w)));},
      ()=>lcPaused(n)?hwyNo(`Your land credits are paused, with ${fmt0(lcStored(n))} in store.`,'Turn them on again in Settings, under Land.','settings'):null,
      ()=>{if(lcPaused(n))return null;const c=landCredits(n);
        return c>=1?hwyYes(`You have ${hwyNum(c,'land credit','land credits')}; each hex costs one.`)
          :hwyNo('You have 0 land credits; each hex costs one.',`The next comes at ${hwyPeople(nextCreditAt(n))}. Milestones and achievements bring more.`,'pop');},
      ()=>{const L=claimLimit(n);return L.room>=1?hwyYes(`You hold ${fmt0(L.held)} of the ${fmt0(HEX_MAX)} hexes a nation may hold.`):hwyNo(esc(claimShortWhy(1,landCredits(n),0)));},
      ()=>{const k=claimFrontier(territory()).size;
        return k?hwyYes(`${hwyNum(k,'free hex','free hexes')} beside your land can be claimed now.`)
          :hwyNo('No free land within your reach touches your borders.',`A finished Harbour in a city on the coast reaches free shores up to ${mpHarbourReach(n)} hexes across water. Other nations may also sell you land.`,'landdeals');},
      ()=>{const r=(n.cities||[]).filter(c=>c&&c.c>=0).map(cityReach);return hwyTip(`A hex must touch your borders and lie within ${CAP_REACH} hexes of your capital${r.length?`, or ${Math.max(...r)} of your best-placed city`:''}.`);}
    ]);}},
  {k:'city',t:'found another city',q:['why can i not found a city','cannot build a new city','how many cities can i have','city limit reached','no place for a city'],to:'cities',v:'cities',b:'Open Cities',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const T=territory(),mi=T.byId[myId()];
    return hwyRows([
      ()=>{const why=cityLimitProblem(T,mi),have=cityList(n).filter(c=>!c.cq).length;
        return why?hwyNo(esc(helpTxt(why)),'More people and more land each allow more cities.','pop'):hwyYes(`You have founded ${have} of the ${hwyNum(maxCities(T,mi),'city','cities')} your nation may have now.`);},
      ()=>{const k=siteSpots(T).length;
        return k?hwyYes(`A city could stand on ${hwyNum(k,'hex','hexes')} of your land.`):hwyNo(`None of your land has room for another city: cities stand at least ${CITY_MIN_DIST} hexes apart.`,'Claim land further from your cities, then look again.','land');},
      ()=>hwyPay(n,now,CITY_COST,'A new city costs')
    ]);}},
  {k:'build',t:'build something in my city',q:['why can i not build','build button is grey','no free block in my city','cannot place a building','why is this building locked'],to:'city-build',v:'cities',b:'Open Cities',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const mine=myCityStates().mine,act=mine.filter(c=>c.active),free=act.filter(c=>!blkProblem(c)),occ=mine.length-act.length,left=c=>slotsOf(c)-blkUsed(c);
    if(!act.length)return [hwyNo('You have no city you can build in just now.',occ?'Your cities are occupied: take them back first.':'Your capital counts as your first city. Give the map a moment to load, then look again.',occ?'war':'cities')];
    const ct=free.slice().sort((a,b)=>left(b)-left(a))[0];
    return hwyRows([
      ()=>ct?hwyYes(`${cap1(hwyPart(free.length,act.length,'city','cities'))} ${free.length===1?'has':'have'} an empty block.`)
        :hwyNo(`Every block in ${hwyPart(act.length,act.length,'city','cities')} is in use.`,'A city gains blocks as its own people grow. You can also demolish a building you no longer need.','city-build'),
      ()=>{if(!ct)return null;const st=stockNow(n,now),can=[],dear=[],nm=esc(ct.nm);
        for(const k of Object.keys(BUILDINGS)){if(BUILDINGS[k].hid)continue;const p=buildProblem(n,ct,k,st);if(!p)can.push(k);else if(p.k==='cost')dear.push([k,p.t,Object.values(bCost(n,k)||{}).reduce((a,v)=>a+v,0)]);}
        if(can.length)return hwyYes(`${nm} has the room, the plans and the materials for ${hwyNum(can.length,'building','different buildings')} now.`);
        if(dear.length){const [k,t]=dear.sort((a,b)=>a[2]-b[2])[0];return hwyNo(`Your stores are too low for anything ${nm} could build.`,`The smallest is the ${esc(BUILDINGS[k].n)}. ${esc(t)}`,'trade');}
        return hwyNo(`${nm} has nothing left that it may build now.`,'The Build tab says under each building what it waits for: more people, another building, a coast or hills, or research.','city-build');},
      ()=>{const w=bqRoomWhy(n,now,1);return w?hwyNo(esc(w),'','city-build'):null;},
      ()=>{const b=act.filter(c=>c.prog.length).length;return b?hwyTip(`The builders are busy in ${hwyPart(b,act.length,'city','cities')}. Anything you add there waits its turn in the queue.`):null;},
      ()=>occ?hwyTip(`${hwyNum(occ,'of your cities is','of your cities are')} occupied. Nothing can be built there until you take it back.`,'','war'):null
    ]);}},
  {k:'upgrade',t:'upgrade a building',q:['why can i not upgrade','upgrade button is grey','cannot upgrade my building','retool to tier ii not possible','builders are busy'],to:'city-upgrades',v:'cities',b:'Open Cities',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const act=myCityStates().mine.filter(c=>c.active&&c.rec),st=stockNow(n,now),todo=[],tiers=[];
    for(const ct of act)for(const b of ct.rec.b||[]){
      if(!b||b.d>now||!BUILDINGS[b.k])continue;const u=cxUps(b,now);
      if(cxUpgradable(b.k)&&u<CX_UG_MAX)todo.push({ct,b,p:cxUpProblem(n,ct,b.k,st,now)});
      const to=bTierNext(b.k,cxTier(b,now).t);if(to&&u>=bTierFrom(b.k,to))tiers.push(b);}
    const busy=act.filter(c=>cxUpBusy(c.rec,now)).length,ready=todo.filter(x=>!x.p),dear=todo.filter(x=>/^You need/.test(x.p||''));
    return hwyRows([
      ()=>todo.length?hwyYes(`${hwyNum(todo.length,'finished building has','finished buildings have')} upgrades left to do.`)
        :hwyNo('You have no finished building with an upgrade left.',`Finish a building first. One with all ${CX_UG_MAX} upgrades can often be retooled to a higher tier.`,'city-upgrades'),
      ()=>{if(!todo.length)return null;
        if(ready.length)return hwyYes(ready.length===1?'You have the materials for one upgrade now.':`You have the materials for any of ${fmt0(ready.length)} upgrades now. Each city does one at a time.`);
        if(dear.length){const x=dear[0];return hwyNo('Your stores are too low for the upgrades you could start.',`The ${esc(BUILDINGS[x.b.k].n)} in ${esc(x.ct.nm)}: ${esc(x.p.charAt(0).toLowerCase()+x.p.slice(1))}`,'trade');}
        return hwyNo('The builders are busy in every city that has something to upgrade.','Each city works on one upgrade or retool at a time. Add the next one to the queue and it starts by itself.','city-upgrades');},
      ()=>{const w=bqRoomWhy(n,now,1);return w?hwyNo(esc(w),'','city-build'):null;},
      ()=>busy&&ready.length?hwyTip(`An upgrade or a retool is under way in ${hwyPart(busy,act.length,'city','cities')}.`):null,
      ()=>tiers.length?hwyTip(`${hwyNum(tiers.length,'building has','buildings have')} the upgrades for a retool to the next tier.`,'','city-upgrades'):null
    ]);}},
  {k:'war',t:'declare war',q:['why can i not declare war','cannot attack my neighbour','war button missing','when can i start a war','war is locked'],to:'war',v:'diplomacy',b:'Open Diplomacy',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    return hwyRows([
      ()=>iAmHidden()?hwyNo(esc(HID_WAR)):null,
      ()=>hwyPop(n,now,featureAt('war'),'declaring war'),
      ()=>pol(n).pacifistConstitution?hwyNo('Your pacifist constitution forbids declaring war.','An edict may give you the chance to change it, or you can repeal it by decree on the Government page.','cab'):null,
      ()=>{if(civicRegistered())return hwyYes('Your sign-in is linked, so you may declare war on other players too.');const a=accountInfo();
        return a&&a.kind==='guest'?hwyNo('You play as a guest, and a war on another player needs a linked sign-in.','Link one in your account menu. Wars on computer nations need none.','account-types')
          :hwyTip('A war on another player needs a linked sign-in. Wars on computer nations need none.','','account-types');},
      ()=>{let k=0;for(const x of allNations()){
          if(x.me||x.hid||!x.n||!x.npc&&(!canFeature(x.n,'war')||x.n.shd>now)||sameAlliance(myId(),x.id))continue;
          const w=warWith(x.id);if(w.war||w.truceUntil>now||tyWarBlock(x.id))continue;k++;}
        return k?hwyYes(`${hwyNum(k,'nation here has','nations here have')} no alliance, pact or truce that protects them from you.`):hwyNo('Every nation here is protected from a war with you just now.','Wait for a truce to end, or end a pact on the Diplomacy page.','war');},
      ()=>hwyTip(`Some nations are always off limits: your allies, those with a pact or a truce with you, and players with fewer than ${esc(fmtPopShort(featureAt('war')))} people.`)
    ]);}},
  {k:'attack',t:'attack a hex',q:['why can i not attack','attack button is grey','no readiness left','enemy is out of reach','army will not attack'],to:'war',v:'map',b:'Open the World map',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const E=enemies(),W=E.map(x=>({n:x.n,id:x.id,w:warWith(x.id)}));
    return hwyRows([
      ()=>iAmHidden()?hwyNo(esc(HID_WAR)):null,
      ()=>E.length?hwyYes(`You are at war with ${hwyNames(E)}.`):hwyNo('You are not at war with anyone.','Declare war on a nation first, on its page or on the map.','war'),
      ()=>{const L=W.filter(x=>x.w.iOffered);return !L.length?null:(L.length===W.length?hwyNo:hwyTip)(`Your army holds its fire against ${hwyNames(L)} while your peace offer stands.`,'Withdraw the offer to attack again.');},
      ()=>{if(!E.length||W.every(x=>x.w.iOffered))return null;const k=frontier(territory()).size;return k?hwyYes(`${hwyNum(k,'enemy hex is','enemy hexes are')} within reach of your army.`):hwyNo(esc(OUT_OF_REACH),'','land');},
      ()=>{const r=readiness(n,now);return r.r>=1?hwyYes(`Your army has ${r.r} of ${r.max} readiness, and an attack takes one.`):hwyNo(`Your army has none of its ${r.max} readiness left, and an attack takes one.`,r.next?`The next comes in ${esc(fmtDur(r.next))}.`:'');},
      ()=>{const why=conqCap(n,now);if(why)return hwyNo(esc(why));const g=gsDay(n,now);return hwyYes(`Your army has taken ${g.k} of the ${g.cap} hexes it may take in any ${Math.round(g.w/3600000)} hours.`);},
      ()=>{const L=W.filter(x=>x.w.war&&x.w.direct&&x.w.byMe&&x.w.g==='b'&&wrTakenIn(n,x.id,x.w.since)>=BORDER_CAP);
        return L.length?(L.length===W.length?hwyNo:hwyTip)(`Your border war with ${hwyNames(L)} has reached its limit of ${BORDER_CAP} hexes.`,'Make peace, or end this war and declare another.'):null;},
      ()=>{const L=W.filter(x=>wrSafeUntil(x.n,now)>now);return L.length?hwyTip(`Nobody may attack ${esc(L[0].n.name)} until ${esc(peaceWhen(wrSafeUntil(L[0].n,now),now))}.`):null;}
    ]);}},
  {k:'deal',t:'make a trade deal',q:['why can i not trade','cannot offer a deal','no free deal slot','trade offer refused','how many trade deals can i have'],to:'trade',v:'trade',b:'Open Trade',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    return hwyRows([
      ()=>{const s=dealSlots(),m=maxDeals();return s<m?hwyYes(`You have ${s} of ${m} deals and offers.`):hwyNo(`You already have ${m} deals and offers, as many as you may.`,'End one, or withdraw an offer, before you propose another.','trade');},
      ()=>{const E=economy(),L=RES.filter(r=>spareOf(E,myId(),r)>=0.05);return L.length?hwyYes(`You have some ${list(L.map(resName))} to spare each day.`):hwyTip('You have nothing to spare each day just now, and a computer nation only signs for what you can spare.','Raise what your land and cities make first.','trade');},
      ()=>{const E=enemies();return E.length?hwyTip(`You cannot trade with ${hwyNames(E)} while you are at war.`,'','war'):null;},
      ()=>{const me=myId(),L=allNations().filter(x=>!x.me&&x.n&&(sxEmb(me,x.id)||sxEmb(x.id,me)));return L.length?hwyTip(`An embargo stands between you and ${hwyNames(L)}: no deal can be signed.`):null;},
      ()=>hwyTip('A player may take trade offers only from allies and neighbours, or from nobody. The form says so when you choose them.')
    ]);}},
  {k:'market',t:'use the Bureau’s market',q:['why can i not exchange resources','the bureau market is closed','market takes no more today','cannot swap goods'],to:'trade',v:'trade',b:'Open Trade',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const st=stockNow(n,now);
    return hwyRows([
      ()=>{const left=Math.max(0,GB.MKT_DAY-gbSold(n,now));return left>=1?hwyYes(`The market takes ${hwyNum(Math.floor(left),'more unit','more units')} from you today, of ${GB.MKT_DAY} a day.`):hwyNo(esc(gbClosed(now)));},
      ()=>{const L=RES.filter(r=>st[r]>=1),r=L.sort((a,b)=>st[b]-st[a])[0];return r?hwyYes(`You have something to hand over: ${fmtStock(st[r])} ${resName(r)}, for one.`):hwyNo('Your stores are empty, so you have nothing to hand over.','Wait for your stockpile to fill.','trade');},
      ()=>{const cap=stockCap(n),L=RES.filter(r=>cap-st[r]>=1);return L.length?hwyYes(`Your stores have room for ${L.length===RES.length?'every resource':list(L.map(resName))}.`):hwyNo(`Your stores are full: they hold ${fmt0(cap)} of each.`,'Spend something first, or build a Warehouse.','warehouses');},
      ()=>hwyTip(`What you hand over must fetch at least one whole unit, at a price that falls through the day from ${Math.round(GB.MKT_HI*100)}% of its worth to ${Math.round(GB.MKT_LO*100)}%.`)
    ]);}},
  {k:'join',t:'join an alliance',q:['why can i not join an alliance','no free alliance slot','alliance is full','cannot send a request to an alliance','invitation only'],to:'alli',v:'alliance',b:'Open Alliance',f:(n,now)=>{
    const me=myId();
    return hwyRows([
      hwyNet,()=>hwySeats(n,now),hwyKinds,
      ()=>{if(S.mode!=='world')return null;const all=[...politics().al.values()].filter(A=>A.srv&&!A.npc&&!(A.members||[]).includes(me)),inv=all.filter(A=>(A.invited||[]).includes(me)),ask=all.filter(A=>(A.pending||[]).includes(me)),free=hwyTypes(),
          open=all.filter(A=>free.includes(A.ty||'def')&&!alFull(A)&&A.doc&&(A.doc.acc==='open'||A.doc.acc==='apply')),foe=open.filter(A=>A.members.some(m=>warWith(m).war)),k=open.length-foe.length;
        return [inv.length?hwyYes(`${list(inv.slice(0,3).map(A=>esc(A.name)))} ${inv.length===1?'has':'have'} invited you.`):null,
          k?hwyYes(`${hwyNum(k,'alliance here takes','alliances here take')} new members or requests.`):inv.length?null:hwyNo('No alliance of a type you lack is taking members here just now.','Ask a leader for an invitation, or found one of your own.','alli'),
          ask.length?hwyTip(`Your request to ${list(ask.slice(0,3).map(A=>esc(A.name)))} waits for an answer from its leader or an officer.`):null,
          foe.length?hwyTip(`You are at war with a member of ${list(foe.slice(0,3).map(A=>esc(A.name)))}. Make peace before you join.`,'','war'):null];}
    ]);}},
  {k:'found',t:'found an alliance',q:['why can i not found an alliance','cannot create an alliance','how do i start my own alliance','found alliance button is grey'],to:'alli',v:'alliance',b:'Open Alliance',f:(n,now)=>hwyRows([
      hwyNet,()=>hwyPop(n,now,featureAt('alli'),'founding an alliance'),()=>hwySeats(n,now),hwyKinds,
      ()=>canFeature(n,'alli')?null:hwyTip('You can join an alliance sooner than you can found one.','','alli')
    ])},
  {k:'exp',t:'send an expedition',q:['why can i not send an expedition','explorers are still out','place is out of reach','nothing left to explore','cannot explore'],to:'exp',v:'explore',b:'Open Expeditions',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const D=discoveries(),me=myId(),R=expRange(n),near=[];
    for(let i=0;i<SITES.length;i++){if(D.has(i)&&D.get(i).id===me||!xpSeen(i,n,D))continue;const P=expPlan(n,i);if(P.d<=R)near.push(P);}
    near.sort((a,b)=>a.d-b.d);
    return hwyRows([
      ()=>{if(expFree(n))return hwyYes('You have a team at home, ready to leave.');
        if(expBack(n,now))return hwyNo('A team is home with a report you have not read.','Read it on the Expeditions page, and the team can leave again.','exp');
        const t=[n.exp,n.exp2,n.exp3].filter(e=>e&&e.t1>now).map(e=>e.t1-now);return hwyNo('Every team of yours is out.',t.length?`The next is home in ${esc(fmtDur(Math.min(...t)))}.`:'One can set out again when it is home.','exp');},
      ()=>near.length?hwyYes(`${hwyNum(near.length,'place','places')} you have not discovered yet ${near.length===1?'lies':'lie'} within the ${R} hexes your explorers can travel.`)
        :hwyNo(`Nothing you have yet to discover lies within the ${R} hexes your explorers can travel.`,`Claim land towards the places on the map, or go further with the outfitters’ upgrades${pol(n).navalFleet?'':' or a navy'}.`,'exp'),
      ()=>near.length?hwyPay(n,now,near[0].cost,'The nearest one takes'):null,
      ()=>{const L=near.filter(P=>P.owner&&warWith(P.owner.id).war);return L.length?hwyTip(`${hwyNum(L.length,'place lies','places lie')} on the land of a nation you are at war with. Your explorers cannot cross it until there is peace.`,'','war'):null;}
    ]);}},
  {k:'spy',t:'spy on a nation',q:['why can i not send a spy','no agent is free','covert operations are closed','spy button is grey','all agents are busy'],to:'spies',v:'intel',b:'Open Intelligence',f:(n,now)=>{
    const a=agents(n,now);
    return hwyRows([
      ()=>a.r>=1?hwyYes(`${cap1(hwyPart(a.r,a.max,'agent','agents'))} ${a.r===1?'is':'are'} free.`):a.next?hwyNo('None of your agents is free.',`The next is back in ${esc(fmtDur(a.next))}.`,'spies'):hwyNo('Every agent of yours is on home duty.','Call one back on the roster.','spies'),
      ()=>{const at=(n.founded||0)+CV_NEW,nx=cvNextAt(n,now);
        return at>now?hwyTip(`A military mission needs only a free agent. Covert operations open on ${esc(fmtDate(at))}, when your service is set up.`,'','covert')
          :nx>now?hwyTip(`Your service runs one covert operation every ${esc(buGapWords(n))}. The next is possible in ${esc(fmtDur(nx-now))}.`,'','covert'):hwyYes('Your service is ready for a covert operation.','','covert');},
      ()=>{const k=allNations().filter(x=>!x.me&&x.n&&cvProtected(x,now)).length;return k?hwyTip(`${hwyNum(k,'nation here is','nations here are')} too young for a covert operation against them.`,'','covert'):null;},
      ()=>{const st=stockNow(n,now);return CV_KEYS.some(c=>!lacking(cvOpCost(c,false),st).length)?null:hwyTip('Your stores are too low for any covert operation. A military mission needs only a free agent.','','trade');}
    ]);}},
  {k:'lab',t:'start research',q:['why can i not do research','how do i get a laboratory','research page is closed','when does research open','scientists petition'],to:'research',v:'research',b:'Open the Research Lab',f:(n,now)=>{
    const p=rsOf(n);
    if(!p)return hwyRows([()=>hwyPetition(n,now),()=>hwyTip('After the petition you choose a site and build the laboratory, stage by stage.','','research')]);
    return hwyRows([
      ()=>hwyYes('Your government has granted the scientists’ petition.'),
      ()=>rsPlaced(n)?hwyYes('The laboratory has its site.'):hwyNo('The laboratory has no site yet.','Choose one on the Research Lab page.','research'),
      ()=>{if(rsActive(n))return hwyYes('The laboratory is at work.');const why=rsIdleWhy(n);if(why)return hwyNo(esc(why),'','research');
        return rsPlaced(n)?hwyNo('The laboratory is not open yet.','The Research Lab page shows the next stage, what it costs and how long it takes.','research'):null;}
    ]);}},
  {k:'tech',t:'research a technology',q:['why can i not research this','technology is locked','not enough research credits','next tier is closed','study already under way'],to:'research',v:'research',b:'Open the Research Lab',f:(n,now)=>{
    const p=rsOf(n);
    if(!p||!rsActive(n))return hwyRows([()=>hwyNo('Your laboratory is not at work.',p?esc(rsIdleWhy(n))||'It has still to be built and opened, on the Research Lab page.':'Your scientists petition the government for one first.','research'),()=>p?null:hwyPetition(n,now)]);
    const t=rsNow(),b=rsBitsOf(p),bal=rsBal(n,t),st=stockNow(n,now),on=new Set((p.q||[]).map(e=>e[0])),open=[];
    for(let i=0;i<RS_N;i++)if(!rsHas(b,i)&&!on.has(i)&&!rsWhy(n,i,t).length)open.push({i,c:rsPrice(n,i,t)});
    open.sort((x,y)=>x.c-y.c);const pay=open.filter(x=>x.c<=bal+1e-6),can=pay.filter(x=>!lacking(rsMat(x.i),st).length),lo=open[0];
    return hwyRows([
      ()=>hwyYes('Your laboratory is at work.'),
      ()=>open.length?hwyYes(`${hwyNum(open.length,'technology is','technologies are')} open to you now.`)
        :hwyNo('No technology is open to you just now.','Finish the tier you are in, or the study under way. Some tiers also ask for progress in another category, a building or more cities: the technology’s own page says which.','research'),
      ()=>{if(!lo)return null;const s=`You have ${hwyNum(Math.floor(bal+1e-6),'research credit','research credits')}; the cheapest, ${esc(RS[lo.i].n)}, costs ${fmt0(lo.c)}.`,r=rsRate(n,t);
        return pay.length?hwyYes(s):hwyNo(s,r>0?`Your laboratory makes ${fmtAmt(r)} a day, so that is about ${esc(fmtDur((lo.c-bal)/r*DAY))} away.`:'','research');},
      ()=>{if(!pay.length)return null;return can.length?hwyYes(`You can pay for ${fmt0(can.length)} of them now, materials included.`)
        :hwyNo('Your stores are short of the materials for those you have the credits for.',`${esc(RS[pay[0].i].n)} needs ${list(lacking(rsMat(pay[0].i),st))} more.`,'trade');},
      ()=>on.size?hwyTip(`${hwyNum(on.size,'study is','studies are')} under way. Each category runs one at a time.`):null
    ]);}},
  {k:'air',t:'open an airport or an air route',q:['why can i not build an airport','cannot open an air route','no free gate','airport is out of reach','where are the air routes'],to:'airroutes',v:'airroutes',b:'Open Air routes',f:(n,now)=>{
    if(!hwyOn(n))return hwyOff();
    const T=territory(),P=airPorts(T,now),mine=P.of.get(T.byId[myId()])||[],L=Array.isArray(n.air)?n.air:[];
    if(!mine.length)return hwyRows([
      ()=>hwyNo('You have no finished Airport.',nationHas(n,'airport')?'One is under way: routes open when it is ready.':'Build one in a city of yours, on its Build tab.','city-build'),
      ()=>bldUnlocked(n,'airport')?hwyYes('You have the people for an Airport.'):hwyPop(n,now,bldUnlockAt('airport'),'the Airport'),
      ()=>{const need=BUILDINGS.airport.needB||[],miss=need.filter(k=>!nationBuilt(n,k,now)),nm=k=>esc(BUILDINGS[k].n);
        return !need.length?null:miss.length?hwyNo(`An Airport needs ${list(need.map(nm))} in your cities, and you have no ${miss.map(nm).join(' and no ')}.`,'Any of your cities will do.','city-build'):hwyYes(`You have what an Airport needs first: ${list(need.map(nm))}.`);}
    ]);
    const gates=mine.reduce((a,p)=>a+p.gates,0),free=mine.reduce((a,p)=>a+Math.max(0,p.gates-L.filter(r=>r.a===p.c).length),0);
    return hwyRows([
      ()=>hwyYes(`You have ${hwyNum(mine.length,'finished Airport','finished Airports')}.`),
      ()=>free?hwyYes(`${cap1(hwyPart(free,gates,'gate','gates'))} ${free===1?'is':'are'} free.`):hwyNo(gates===1?'The one gate of your Airport is taken.':`All ${fmt0(gates)} gates of your Airports are taken.`,'Close a route, or retool an Airport to its next tier for another gate.','airroutes'),
      ()=>L.length<AIR_RULES.max?hwyYes(`You keep ${L.length} of the ${AIR_RULES.max} routes a nation may.`):hwyNo(`You keep ${AIR_RULES.max} routes, the most a nation may.`,'Close one first.','airroutes'),
      ()=>{let k=0;for(const q of P.at.values())if(mine.some(p=>p.c!==q.c&&hexDist(p.c,q.c)<=airReach(p,q)))k++;
        return k?hwyYes(`${hwyNum(k,'Airport lies','Airports lie')} within reach of yours.`):hwyNo('No other Airport lies within reach of yours.','Upgrade your Airport to fly further, or build a second one.','airroutes');},
      ()=>hwyPay(n,now,airPrice(),'Opening a route costs'),
      ()=>hwyTip('A route also burns oil every day, and stays on the ground during a war, an embargo or closed airspace.','','airroutes')
    ]);}},
  {k:'moon',t:'go to the Moon',q:['why can i not go to the moon','how do i open the space page','cannot start a mission','when can i build a moon colony','lunar colony is locked'],to:'mission-control',v:'space',b:'Open Space',f:(n,now)=>{
    if(n.sp&&n.sp.moon)return [hwyYes('You already have a colony on the Moon.')];
    const w=mcOf(n),cr=mcCr(n,now);
    return hwyRows([
      ()=>{if(spOpen(n,now))return hwyYes('The Space page is open to you.');const e=mcEdicts(n),at=spPreAt(n);
        if((syncInbox(n,now).inbox||[]).some(x=>x.id===SPX_ID))return hwyNo('The edict that opens the Space page is on your desk.','Answer it: whatever you decide opens the page.','issues');
        return e>=at?hwyNo(`You have enacted ${hwyNum(e,'edict','edicts')}, so the one that opens the Space page comes next.`,'Keep a place free on your desk.','issues'):hwyNo(`You have enacted ${hwyNum(e,'edict','edicts')}; the Space page opens with an edict that comes at ${fmt0(at)}.`,'Answer the edicts on your desk. A veto does not count.','issues');},
      ()=>!spOpen(n,now)||cr>=1?null:w&&w.a?hwyYes(`${esc(w.a.nm)} is founded.`):hwyNo('You have no space agency yet.',hwyOn(n)?'Found one on the Space page.':'Place your capital on the map, then found one on the Space page.','mission-control'),
      ()=>{if(cr>=1)return null;const k=MC_CHAIN.filter(m=>mcDone(n,m,now)).length,s=w&&w.a&&!mcDone(n,LUNAR_MS,now)?mcNextStep(n,now):null;
        return mcDone(n,LUNAR_MS,now)?hwyYes('Your agency has flown its first habitat test.'):hwyNo(`Your agency has flown ${k} of its ${MC_CHAIN.length} missions, and not yet the first habitat test.`,s&&s.t?esc(helpTxt(s.t)):'The Space page shows the next mission.','mission-control');},
      ()=>cr>=1?null:hwyPop(n,now,bldUnlockAt('lunar'),'the Lunar Colony wonder'),
      ()=>{if(cr>=2)return hwyYes('The Lunar Colony wonder is finished.');const b=mcLunarBld(n);return cr===1?hwyNo('The Lunar Colony wonder is still being built.',b&&b.d>now?`It is ready in ${esc(fmtDur(b.d-now))}.`:'','space-page'):hwyNo('The Lunar Colony wonder is not built yet.','It comes after the habitat test, in one of your cities.','space-page');},
      ()=>cr>=2?hwyPay(n,now,SP_LANDC.moon,'The landing takes'):null
    ]);}},
  {k:'law',t:'pass or repeal a law by decree',q:['why can i not repeal a policy','not enough mandate','cannot pass a law','how do i get rid of a law','repeal button is grey'],to:'cab',v:'government',b:'Open Government',f:(n,now)=>hwyRows([
      ()=>mdOk(n,'repeal',now)?hwyYes(`You have ${mdFmt(mdNow(n,now))} of ${mdCap(n)} mandate; repealing a law costs ${mdCost(n,'repeal')}.`):hwyNo(esc(mdShort(n,'repeal',now)),`Mandate refills with your approval, now ${Math.round(govApproval(n.s))}%.`,'cab'),
      ()=>{const k=Object.keys(n.policies||{}).filter(x=>n.policies[x]&&POLICIES[x]).length;return k?hwyYes(`You have ${hwyNum(k,'law','laws')} in force that a decree could repeal.`):hwyNo('You have no law in force to repeal.','Laws come from the edicts you answer.','issues');},
      ()=>{const L=gvRecent(n,now),d=Math.round(MD_RESTORE_MS/DAY);if(!L.length)return hwyTip(`A decree can bring back a law repealed in the last ${d} days. You have none.`);
        const s=`${list(L.slice(0,3).map(r=>esc(POLICIES[r[0]][0])))} went in the last ${d} days, so a decree can still bring ${L.length===1?'it':'them'} back for ${mdCost(n,'restore')} mandate${L.length===1?'':' each'}.`;return mdOk(n,'restore',now)?hwyYes(s):hwyTip(s,esc(mdShort(n,'restore',now)));},
      ()=>hwyTip('A decree cannot pass a new law. New laws come only from the edicts on your desk.','','issues')
    ])},
  {k:'move',t:'move to another region',q:['why can i not move my nation','change region','move button is grey','moved too recently','how do i switch regions'],to:'world',v:'world',b:'Open the World page',f:(n,now)=>hwyRows([
      ()=>S.mode==='world'&&!RCTRL.ready?hwyNo('The game has not heard yet which regions are open.','Wait a moment, or reload the page.'):null,
      ()=>regBlocked()?hwyNo(esc(regionMessage(n.reg||REG.id))):null,
      ()=>{const w=moveWait(n,now),d=Math.round(MOVE_CD/DAY);return w>0?hwyNo(`You moved too recently: ${d} days must pass between two moves.`,`The next move is possible in ${esc(fmtWait(w))}.`,'world'):hwyYes(n.mvAt?`Your last move was more than ${d} days ago.`:'You have not moved before, so there is nothing to wait for.');},
      ()=>{const L=REGIONS.filter(R=>R.id!==REG.id&&!regDisabled(R.id)),k=L.filter(R=>!regFull(R.id)).length;
        return k?hwyYes(`${hwyNum(k,'other region has','other regions have')} room for you.`):hwyNo(L.length?'Every other region is full just now.':'No other region is open just now.','Look again later: places come free as nations move or go quiet.','world');},
      ()=>{if(!hwyOn(n))return null;const P=movePlan(n),b=P.left.length;return hwyTip(`A move leaves your land${b?` and ${hwyNum(b,'city','cities')}`:''} behind, and costs ${hwyNum(P.lose,'land credit','land credits')}.`,'','world');}
    ])},
  {k:'chat',t:'write in the chat',q:['why can i not chat','cannot send a message','chat is not working','chat is locked','message limit for guests'],to:'chat',v:'region',b:'Open the Region page',f:(n,now)=>{
    const net=hwyNet();
    return hwyRows([
      ()=>net,
      ()=>{if(net.ok===false)return null;const w=rgcWrite();return w&&w.why?hwyNo(esc(w.why),'','chat'):hwyYes('Nothing stops you from writing in your region’s chat.');},
      ()=>dmx(n).rc===0?hwyNo('You have switched the chat off.','Turn it on again in Settings, under Chat.','settings'):null,
      ()=>{if(net.ok===false||!rgcGuest())return null;const t=rgcGuestTimes(),left=RGC_GUEST-t.length;
        if(left>0&&!(RGC.gw>now))return hwyYes(`As a guest you have ${left} of ${RGC_GUEST} lines left this hour.`);
        const at=Math.max(num0(RGC.gw),t.length>=RGC_GUEST?t[t.length-RGC_GUEST]+3600000:0);return hwyNo(`You have sent the ${RGC_GUEST} lines a guest may send in an hour.`,`You can write again at ${esc(fmtTime(at))}. Link a sign-in to chat freely.`,'account-types');},
      ()=>hwyTip(`A line holds at most ${RGC_TEXT} characters.`),
      ()=>hwyTip('A private letter is another matter: some players take letters only from allies and neighbours, or from nobody.')
    ]);}},
  {k:'edict',t:'get a new edict',q:['why am i not getting edicts','no new edicts','my desk is full','when does the next edict come','edicts stopped arriving'],to:'issues',v:'issues',b:'Open Edicts',f:(n,now)=>{
    const v=syncInbox(n,now),k=deskN(v.inbox),cap=edictCapAt(now),full=k>=cap,away=awayOn(n,now);
    return hwyRows([
      ()=>full?hwyNo(`Your desk is full: ${k} of ${cap} edicts.`,'Vote on or veto an edict to receive new ones.','issues'):hwyYes(`Your desk has room: ${k} of ${cap} edicts.`),
      ()=>away?hwyNo(`Holiday mode is on until ${esc(awayWhen(n.away.b))}, and no edicts arrive before then.`,'End it sooner in Settings, under Edicts.','settings'):hwyYes('Holiday mode is off.'),
      ()=>{if(full||away)return null;const w=awayAdd(v,v.issueClock,regMs(n.freq*60000))-now;return Number.isFinite(w)?hwyTip(w>0?`The next edict comes in ${esc(fmtDur(w))}.`:'The next edict is due any moment.'):null;},
      ()=>hwyTip(`You receive edicts at this pace: ${esc(freqLabel(n.freq).toLowerCase())}.`,'Change it in Settings, under Edicts.','settings')
    ]);}}
];
/* the answer to one question for nation n: {item, rows, ok}, or null for a key there is no question for. The conditions
   not met come first, then those that are, then what is worth knowing. ok: false when something is missing, true when
   every condition that can be checked is met, null when that cannot be said */
function hwyCheck(k,n,now=Date.now()){
  const item=HWY_LIST.find(x=>x.k===k);if(!item)return null;
  let L=[],gap=false;
  if(n&&!n.npc)try{const r=item.f(n,now)||[];gap=!!r.gap;L=r.filter(x=>x&&x.t);}catch(e){L=[];gap=true;}
  const of=v=>L.filter(x=>x.ok===v),no=of(false),yes=of(true);
  return {item,rows:no.concat(yes,of(null)).slice(0,HWY_MAX),ok:no.length?false:gap||!yes.length?null:true};
}
/*@lazy-end*/
