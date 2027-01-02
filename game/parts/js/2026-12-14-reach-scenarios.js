/* ───────── Forbidden Reach: scenario buttons (docs/forbidden-reach.md › 13; part 0, PR 13; #776) ─────────
   A tester sets a situation up at once, to test it, with one of the Reach's computer nations: "Start a war with me",
   "Besiege my capital" and "Offer me a pact". The server checks each one and refuses it outside the Reach (civic op
   frScenario, functions/fr-scenario.js); this game takes what it leaves:
     - a war is a grant (frGrant/{uid}, the tester tools' own, 2026-12-11-reach-tester-tools.js), applied once here as
       a computer nation's declaration is (npcWarTick): wars[npc] {t, by: 1} and a line in the record;
     - a siege is a document of the region's sieges, read with every other one (wrConnect), and shown on the computer
       nation's page as a player's siege is (wrSiegeBox);
     - a pact is an offer in the region's treaties, answered on the Diplomacy page.
   Every tester sees the page (Scenarios, in the menu and in the banner), inside the Reach alone; nobody sees it in a
   real region. The page is a lazy page (1250-lazy-pages.js): game/lazy/frscen.js, fetched the first time it is shown.
   What stays here works before it arrives: the war's grant, who may see the page, its menu entry and button, the
   computer nations to choose from, and the call.
   A later part adds its own scenario as an entry of FRS here and of FR_SCENARIOS on the server: that is the hook. */
const FRS=[
  {k:'war',n:'Start a war with me',d:'The computer nation you choose declares war on your test nation at once, as one does when it turns on a neighbour. From then on it strikes across the border as any computer nation at war does, until there is peace.'},
  {k:'siege',n:'Besiege my capital',d:'The computer nation you choose lays siege to your capital, and declares war first if it has not. The siege shows in your notices, on the map and on its page: fortify, call your allies, or surrender. A computer nation makes no final assault, so the siege lifts when its time is up, with a peace, or with a surrender.'},
  {k:'casus',n:'Send me a casus belli',d:'The computer nation you choose sends you a casus belli: a border dispute, and three demands. You see what a player would: the pop-up, the countdown on the map, the notice and the headline. Your time to answer runs from when you have the game open, so from now. Once it has passed you may begin the war; the computer nation will not.'},
  {k:'casuswar',n:'Go to war with me while I was away',d:'As if nobody had played your nation for 14 days, the computer nation you choose sends you a casus belli with no time to answer, and its war has begun. You see what a player sees who comes back: who is at war with them, what was demanded, and what they can do at once.'},
  {k:'undecl',n:'Declare war on me without a cause',d:'The computer nation you choose declares war on you without a casus belli. You see what a player attacked so sees: the pop-up, the countdown to its first attack on its page and on the map, the notice and the headline. The countdown is for a war between players: a computer nation strikes as in any war with one.'},
  {k:'casusans',n:'Answer my casus belli',d:'Send the computer nation you choose a casus belli first, on its page. It answers at once with a counter-offer: an apology, instead of all you demand. Take it and there is no war, or begin the war when its time to answer has passed. Where an apology is all you demand, it gives in.'},
  {k:'basesiege',n:'Besiege and take a base',d:'The computer nation you choose gets a military base on its land, the hex nearest to a base of yours, and declares war first if it has not. One of your divisions stands on that hex and besieges it. The final storm comes after two minutes and always wins here. Watch it on the Cities page, under Divisions, and on the map. The land stays the computer nation’s.'},
  {k:'cease',n:'Offer me a ceasefire',d:'The computer nation you choose offers you a ceasefire of two days, in a war that began with a casus belli: press “Go to war with me while I was away” first. Answer it on its page. You can also offer it one there yourself: it takes every ceasefire at once. Then try to attack it, and end the ceasefire early.'},
  {k:'peace',n:'Offer me peace',d:'The computer nation you choose offers you peace, each side keeping the land it holds, in a war that began with a casus belli: press “Go to war with me while I was away” first. Answer it in the war channel, in the chat, or on its page. You can also offer it peace yourself: it takes every offer that asks it for no land.'},
  {k:'ask',n:'Ask me for passage',d:'The computer nation you choose asks to let its armies over a few hexes of your land for a day, and promises you the same. Nobody else hears of it. Answer it in the War Room, under Passage: let it through or refuse, and tell your allies if you like. No army of its comes. To ask for passage yourself, choose a hex on the map that your divisions can reach only over the land of a computer nation: each of them lets you through at once.'},
  {k:'fade',n:'Let my army fade',d:'As if nobody had played your nation for as long as you choose, for its army alone: no nation fades in the Forbidden Reach. A day passes for your bases at once, and another at each press: see it on the Cities page. It lasts a day of the Reach, or until you choose that you play it again. An army that leaves does not come back.',solo:true,stages:true},
  {k:'pact',n:'Offer me a pact',d:'The computer nation you choose offers you a treaty: a non-aggression pact, unless you choose another kind. Answer it on the Diplomacy page, under Treaties.',kinds:true}];
/* how far the army fades (functions/ca-quit-core.js QUIT_STAGES) */
const FRS_ST={quiet:'Quiet: 14 days without a player',neglect:'Neglected: 25 days',unrest:'Unrest: 35 days',dormant:'Dormant: 50 days, and it leaves',active:'I play it again'};
const FRSC={npc:{},k:'nap',st:'quiet',busy:'',msg:{},err:{}};
const frsMay=()=>!!(FR_IN&&S.frIn&&S.nation&&!OBS&&!PV&&S.mode==='world');
/* the Reach's computer nations to choose from: neighbours (a border shared) first, each with what stands between them */
function frsNpcs(){
  const me=myId(),n=S.nation;let nb=new Set();
  try{const P=geoProfile(me);nb=new Set(((P&&P.nb)||[]).filter(b=>b.e).map(b=>b.id));}catch(e){}
  return npcsUp(null).map(x=>({id:x.id,name:x.name,nb:nb.has(x.id),war:!!(n&&warIn(n,x.id)),pact:(()=>{try{const T=tyPeace(me,x.id);return T?T.k:'';}catch(e){return '';}})()}))
    .sort((a,b)=>(b.nb-a.nb)||a.name.localeCompare(b.name));
}
/* the computer nation chosen for scenario k: the one picked, or the first neighbour */
function frsPick(k,L){L=L||frsNpcs();const v=FRSC.npc[k];return L.find(x=>x.id===v)||L[0]||null;}
/* the press: what the server did, in words */
function frsDone(k,r,x){
  const nm=(r&&r.name)||(x&&x.name)||'The computer nation',n=S.nation,cap=(n&&n.capital)||'your capital';
  if(k==='war')return `${nm} declares war on ${n?n.name:'your nation'}. It is in your record, and on its page, as soon as your game has taken it.`;
  if(k==='siege')return r&&r.again?`${nm}’s siege of ${cap} stands already.`:`${nm} has laid siege to ${cap}${r&&r.war?', and declared war first':''}. It shows in your notices and on its page.`;
  if(k==='casus')return r&&r.again?`${nm}’s casus belli stands already: you have until ${peaceWhen(r.w,Date.now())} to answer.`:`${nm} has sent you a casus belli. You have until ${peaceWhen(r&&r.w||Date.now(),Date.now())} to answer at the latest, and less from when your game has it open.`;
  if(k==='casuswar')return `${nm} is at war with ${n?n.name:'your nation'}: it came while you were away. Its war is in your record as soon as your game has taken it.`;
  if(k==='undecl')return `${nm} has declared war on ${n?n.name:'your nation'} without a casus belli. The war is in your record as soon as your game has taken it.`;
  if(k==='casusans')return r&&r.gave?`${nm} gives in to your casus belli, and apologises. There is no war.`:`${nm} offers you an apology instead of what you demand. Answer it in the war office, or on its page.`;
  if(k==='basesiege')return `Your division besieges ${r&&r.nm||'a base'} of ${nm}${r&&r.war?', which declared war first':''}. The final storm comes in two minutes.`;
  if(k==='cease')return `${nm} offers you a ceasefire of ${r&&r.n===1?'one day':(r&&r.n||2)+' days'}. You can take it until ${peaceWhen(r&&r.x||Date.now(),Date.now())}, on its page.`;
  if(k==='peace')return r&&r.again?`${nm}’s offer of peace stands already. Answer it in the war channel, or on its page.`:`${nm} offers you peace. Answer it in the war channel, or on its page.`;
  if(k==='ask')return r&&r.again?`${nm}’s request stands already. Answer it in the War Room, under Passage.`:`${nm} asks to cross your land. Answer it in the War Room, under Passage, before ${peaceWhen(r&&r.x||Date.now(),Date.now())}.`;
  if(k==='fade')return r&&r.st==='active'?'You command your army again. Its morale goes by the life at your bases from now on.':r&&r.st==='dormant'?'Your army leaves with your nation, its bases too, and its wars end.':`Your army counts as one nobody has commanded for ${({quiet:14,neglect:25,unrest:35})[r&&r.st]||14} days. A day passes for your bases now: see the Cities page.`;
  if(k==='pact')return r&&r.again?`${nm}’s offer waits for your answer on the Diplomacy page, under Treaties.`:`${nm} offers you ${tyA(r&&r.k||'nap')}. Answer it on the Diplomacy page, under Treaties.`;
  return 'Done.';
}
async function frsRun(k){
  const sc=FRS.find(s=>s.k===k);if(!sc||!frsMay()||FRSC.busy)return null;
  const x=sc.solo?null:frsPick(k);if(!x&&!sc.solo){FRSC.msg[k]='There is no computer nation to choose.';FRSC.err[k]=true;render();return null;}
  const d={op:'frScenario',s:k,...(x?{npc:x.id}:{})};if(sc.stages)d.st=FRS_ST[FRSC.st]?FRSC.st:'quiet';
  if(k==='siege'){const c=cellOf(S.nation.loc);if(c<0){FRSC.msg[k]='Your capital is not on the map yet.';FRSC.err[k]=true;render();return null;}d.c=c;}
  if(k==='basesiege'){const c=cbgSceneHex(x.id);if(c<0){FRSC.msg[k]=cabMine().length?`${x.name} has no land for a base.`:'Found a military base first, on the Cities page. It comes with a division.';FRSC.err[k]=true;render();return null;}d.c=c;}
  if(k==='ask'){const T=territory(),i=T.byId[myId()],hx=[];for(let c=0;c<MAP.N&&hx.length<4;c++)if(T.owner[c]===i&&MAP_T0[c]>0&&c!==cellOf(S.nation.loc))hx.push(c);if(!hx.length){FRSC.msg[k]='Your nation has no land that an army could cross yet.';FRSC.err[k]=true;render();return null;}d.hx=hx;}
  if(sc.kinds)d.k=TY_K[FRSC.k]?FRSC.k:'nap';
  FRSC.busy=k;FRSC.msg[k]='';FRSC.err[k]=false;render();
  try{const r=(await alReq(d))||{};FRSC.msg[k]=frsDone(k,r,x);FRSC.err[k]=false;toast(FRSC.msg[k]);
    /* its day is due now: the server is asked to run it at once */
    if(k==='fade'&&window.claude)window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});return r;}
  catch(e){FRSC.msg[k]=alErrText(e);FRSC.err[k]=true;return null;}
  finally{FRSC.busy='';render();}
}
/* the war's grant: the computer nation declares war, as in npcWarTick (nothing to say in the record's grant line: the
   declaration has a line of its own) */
Object.assign(FRG_APPLY,{war(n,x,c){
  const id=typeof x.npc==='string'?x.npc:'';if(!NPC_SET.has(id)||warIn(n,id))return '';
  const ts=c.now,nm=nameOf(id)||String(x.nm||'A computer nation').slice(0,80);
  if(n.wars&&n.wars[id]&&n.wars[id].t)n.wh=(n.wh||[]).concat({w:id,a:n.wars[id].t,b:(n.peace&&n.peace[id])||ts}).slice(-40);
  n.wars={...(n.wars||{}),[id]:{t:ts,by:1}};if(n.peace&&n.peace[id]){n.peace={...n.peace};delete n.peace[id];}
  n.log.unshift({t:ts,k:'npcwar',a:id,b:nm});toast(`${nm} has declared war on ${n.name}.`);return '';}});
/* the page: what the lazy file may use of the game (an object's keys survive minification; the game's names do not) */
LZ_API.frscen=()=>({S,FRS,FRSC,FRS_ST,TY_K,esc,render,go,frsMay,frsNpcs,frsPick,frsRun,warOk:()=>!!S.nation&&canFeature(S.nation,'war'),warAt:()=>featureAt('war'),fmtPop});
/* a menu page (EXT_PAGES), in the menu for a tester inside the Reach alone */
EXT_PAGES.push('frscen');NAV_LABELS.frscen='Scenarios';
NAV_ICONS.frscen=NAV_SVG('<path d="M4 5h16v14H4z"/><path d="M8 9l3 3-3 3M13 15h3"/>');
VIEWS_EXT.frscen=()=>{
  if(!frsMay())return `<div class="empty"><p class="empty-h">Scenarios</p><p>These are for testers, inside the Forbidden Reach.</p></div>`;
  const m=lzMod('frscen');if(m)return m.view();
  return `<p class="eyebrow">Forbidden Reach</p><h1 class="display">Scenarios</h1>${lzWait('frscen','the scenarios')}`;
};
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(frsMay())return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='frscen')})).filter(x=>x.items.length);};}
/* and the way to it: a button in the banner (frBar, 1230-forbidden-reach.js) */
function frsBarBtn(){return frsMay()?`<button type="button" class="btn ghost small fr-scen-b" data-act="frs-go">Scenarios</button>`:'';}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="frs-go"]');if(!el||!frsMay())return;go('frscen');});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.frScen=()=>({FRS,FRSC,frsMay,frsNpcs,frsPick,frsRun,frsDone,cap:()=>S.nation?cellOf(S.nation.loc):-1});}catch(e){}
