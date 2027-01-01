/* ───────── cabinet ───────── */
/* Seven ministers with names, skills, traits and loyalty. Skill above or below average moves the
   minister's department; traits add quirks. Issues can name ministers ({FIN}, {T:corrupt}), sack
   them or change their loyalty (cab), and hand power to one of them when the leader grows old (lead). */
const PORTFOLIOS=[['fin','Finance','Finance Minister'],['def','Defence','Defence Minister'],['for','Foreign Affairs','Foreign Minister'],['int','the Interior','Interior Minister'],['wrk','Public Works','Minister of Public Works'],['hea','Health and Education','Minister of Health and Education'],['cul','Culture and Sport','Minister of Culture and Sport']];
const PF_KEYS=PORTFOLIOS.map(p=>p[0]),PF=Object.fromEntries(PORTFOLIOS.map(p=>[p[0],p]));
const TRAITS={
  genius:['Genius','Their skill counts double.'],
  workaholic:['Workaholic','Their skill counts one and a half times.'],
  corrupt:['Corrupt','Skims 2% off your economy.'],
  honest:['Honest','Corruption falls when they take office. Loyalty never drops below 30.'],
  hawk:['Hawk','Army +3%, but computer nations like you 3 points less.'],
  dove:['Dove','Computer nations like you 3 points more, but army −3%.'],
  beloved:['Beloved','The public adores them. Sacking them costs happiness and upsets the cabinet.'],
  gaffe:['Gaffe-prone','Computer nations like you 2 points less.'],
  ambitious:['Ambitious','Wants your job, and resents every sacking.'],
  loyal:['Loyal','Loyalty never drops below 50.'],
  eccentric:['Eccentric','Weirdness rises when they take office.'],
  showman:['Showman','Games teams score 3 more. Tourism rises when they take office.'],
  penny:['Penny-pincher','Buildings cost 5% less, or 15% less if they run Public Works.']
};
const TRAIT_CLASH=[['hawk','dove'],['corrupt','honest'],['loyal','ambitious'],['genius','gaffe']];
const MIN_FIRST=['Ada','Bram','Celeste','Dmitri','Esme','Farouk','Greta','Hamish','Ines','Jonah','Kiri','Lionel','Mei','Nikolai','Odile','Pradeep','Quinn','Rosalind','Sanjay','Tamsin','Ulrich','Vesna','Wendell','Ximena','Yusuf','Zofia','Amara','Bertrand','Chiara','Desmond','Elif','Fergus','Gwendolyn','Hiroshi','Imogen','Jasper','Katya','Leopold','Marisol','Nnamdi','Ottilie','Percival','Rhiannon','Soren','Thandiwe','Viggo','Wilhelmina','Yara','Zoltan','Beatrix','Cosmo','Delphine','Ezra','Florian','Hester','Ignatius','Juniper','Magnus','Noor','Philippa'];
const MIN_LAST=['Abernathy','Bellweather','Castellano','Drummond','Eskildsen','Fairweather','Gallagher','Halloway','Ibarra','Jankowski','Kettleby','Lindqvist','Montague','Nakamura','Okonkwo','Pemberton','Quintero','Rasmussen','Sutherland','Thistlewood','Underhill','Valdivia','Whitcombe','Yamamoto','Zabini','Ashdown','Brightwater','Crabtree','Dunmore','Featherstone','Goodfellow','Hargreaves','Inglethorpe','Kowalczyk','Larkspur','Merriweather','Northcott','Oyelaran','Penhaligon','Ravensworth','Stavros','Trelawney','Umberfield','Vasquez','Winterbottom','Achterberg','Bramblecombe','Chakraborty','Delacroix','Esterhazy','Fitzwilliam','Grimaldi','Holmgren','Iwu','Jessop','Kipling','Lowell','Mbeki','Nightingale','Oakenshaw'];
const AGE_MS=2*DAY,SACK_MS=6*3600e3,SUCCESSION_AGE=72;
function genMinister(seed,k,now){
  const r=rng(hash(String(seed)+':min:'+k)),pick=a=>a[Math.floor(r()*a.length)];
  const tk=Object.keys(TRAITS).filter(t=>t!=='comeback'),tr=[pick(tk)];
  if(r()<0.3){const t2=pick(tk);if(t2!==tr[0]&&!TRAIT_CLASH.some(([a,b])=>(a===t2&&b===tr[0])||(b===t2&&a===tr[0])))tr.push(t2);}
  return {nm:pick(MIN_FIRST)+' '+pick(MIN_LAST),tr,sk:[1,2,2,3,3,3,3,4,4,5][Math.floor(r()*10)],lo:55+Math.floor(r()*26),ag:34+Math.floor(r()*30),t:now||0};
}
/* the next minister drawn from the nation's seed for a post, and never one who shares a name with someone in the
   cabinet, the minister leaving included: with 60 first names and 60 last, a successor drawn by the seed alone took the
   very name of the one they replaced about once in 500 nations ("Ada Drummond has resigned... Ada Drummond takes
   over"; CI, 4 Dec 2026). A clash is drawn again with the next number. */
function cabNames(n){const c=(n&&n.cab)||{};return new Set(PF_KEYS.map(p=>c[p]&&c[p].nm).filter(Boolean));}
function nextMinister(n,now){
  const on=cabNames(n);let m=null;
  for(let i=0;i<8;i++){m=genMinister(n.seed,n.cabSeq=(n.cabSeq||7)+1,now);if(!on.has(m.nm))break;}
  return m;
}
function defaultCabinet(seed,t){const c={};PF_KEYS.forEach((pf,i)=>{c[pf]=genMinister(seed,i,t);});return c;}
function normCab(d,seed,founded){
  const src=d.cab&&typeof d.cab==='object'?d.cab:null,out={};
  PF_KEYS.forEach((pf,i)=>{
    const m=src&&src[pf];
    if(!m||typeof m.nm!=='string'||!m.nm.trim()){out[pf]=genMinister(seed,i,founded);return;}
    const tr=Array.isArray(m.tr)?[...new Set(m.tr.filter(t=>TRAITS[t]))].slice(0,2):[];
    const nm=(v,def)=>typeof v==='number'&&isFinite(v)?v:def;
    out[pf]={nm:m.nm.trim().slice(0,40),tr,sk:clamp(Math.round(nm(m.sk,3)),1,5),lo:clamp(Math.round(nm(m.lo,60)),0,100),ag:clamp(Math.round(nm(m.ag,45)),20,95),t:nm(m.t,0)};
  });
  return out;
}
function cabOf(n){return (n&&n.cab)||defaultCabinet((n&&n.seed)||'1',(n&&n.founded)||0);}
function minMult(m){let k=m.tr.includes('genius')?2:m.tr.includes('workaholic')?1.5:1;if(m.lo<20)k*=0.5;return k;}
function minFx(pf,m){
  const z={prosper:0,army:0,aff:0,def:0,build:0,cost:0,growth:0,games:0},x=(m.sk-3)*minMult(m);
  if(pf==='fin')z.prosper+=0.02*x;if(pf==='def')z.army+=0.025*x;if(pf==='for')z.aff+=2*x;if(pf==='int')z.def+=0.02*x;if(pf==='wrk')z.build-=0.08*x;if(pf==='hea')z.growth+=0.03*x;if(pf==='cul')z.games+=3*x;
  for(const t of m.tr){if(t==='corrupt')z.prosper-=0.02;if(t==='hawk'){z.army+=0.03;z.aff-=3;}if(t==='dove'){z.aff+=3;z.army-=0.03;}if(t==='gaffe')z.aff-=2;if(t==='showman')z.games+=3;if(t==='penny')z.cost-=pf==='wrk'?0.15:0.05;}
  return z;
}
function cabFx(n){
  const z={prosper:0,army:0,aff:0,def:0,build:1,cost:1,growth:0,games:0};
  if(!n||n.npc||!n.name)return z;
  const cab=cabOf(n);
  for(const pf of PF_KEYS){const m=cab[pf];if(!m)continue;const f=minFx(pf,m);z.prosper+=f.prosper;z.army+=f.army;z.aff+=f.aff;z.def+=f.def;z.build+=f.build;z.cost+=f.cost;z.growth+=f.growth;z.games+=f.games;}
  bldCabFx(n,z);z.build=clamp(z.build,0.5,1.4);z.cost=clamp(z.cost,0.7,1);
  return z;
}
function fxWords(z,build){
  const pc=v=>(v>0?'+':'−')+Math.round(Math.abs(v)*100)+'%',out=[];
  if(Math.abs(z.prosper)>=0.005)out.push('economy '+pc(z.prosper));
  if(Math.abs(z.army)>=0.005)out.push('army '+pc(z.army));
  if(Math.abs(z.growth)>=0.005)out.push('growth '+pc(z.growth));
  if(Math.abs(z.def)>=0.005)out.push('hexes '+Math.round(Math.abs(z.def)*100)+'% '+(z.def>0?'harder':'easier')+' to take');
  const b=build?z.build-1:z.build;if(Math.abs(b)>=0.005)out.push('buildings '+Math.round(Math.abs(b)*100)+'% '+(b<0?'faster':'slower'));
  const c=build?z.cost-1:z.cost;if(Math.abs(c)>=0.005)out.push('buildings '+Math.round(Math.abs(c)*100)+'% '+(c<0?'cheaper':'dearer'));
  if(Math.abs(z.aff)>=0.5)out.push((z.aff>0?'+':'−')+Math.round(Math.abs(z.aff))+' affinity with computer nations');
  if(Math.abs(z.games)>=0.5)out.push('Games scores '+(z.games>0?'+':'−')+Math.round(Math.abs(z.games)));
  return out;
}
/* helpers issues may call in req */
function cabTrait(n,t,pf){const c=cabOf(n);return pf?!!(c[pf]&&c[pf].tr.includes(t)):PF_KEYS.some(p=>c[p]&&c[p].tr.includes(t));}
function cabLoyalty(n,pf){const m=cabOf(n)[pf];return m?m.lo:50;}
function leaderAge(n){
  if(!n)return 50;
  const la=typeof n.la==='number'?n.la:45+hash(String(n.seed||'1')+':la')%14,lt=typeof n.lt==='number'?n.lt:(n.founded||Date.now());
  return Math.floor(la+Math.max(0,b1Now()-lt)/AGE_MS);
}
function traitHolder(n,t){const c=cabOf(n);return PF_KEYS.find(p=>c[p]&&c[p].tr.includes(t));}
function setLoyalty(m,v){const floor=m.tr.includes('loyal')?50:m.tr.includes('honest')?30:0;m.lo=clamp(Math.round(v),floor,100);}
function appointMinister(n,pf,m,now){
  n.cab[pf]=Object.assign({},m,{t:now});
  if(m.tr.includes('honest'))applyEffects(n,{corrupt:-2});
  if(m.tr.includes('eccentric'))applyEffects(n,{weird:3});
  if(m.tr.includes('showman'))applyEffects(n,{tour:2});
}
function sackMinister(n,pf,replacement,now){
  if(!n.cab)n.cab=clone(cabOf(n));
  const old=n.cab[pf];if(!old){if(replacement)appointMinister(n,pf,replacement,now);return null;}
  const hit=old.tr.includes('beloved')?5:3;
  if(old.tr.includes('beloved'))applyEffects(n,{happy:-3});
  for(const p of PF_KEYS){if(p===pf||!n.cab[p])continue;const m=n.cab[p];setLoyalty(m,m.lo-hit-(m.tr.includes('ambitious')?6:0));}
  const rep=replacement||nextMinister(n,now);
  appointMinister(n,pf,rep,now);
  return old;
}
function cabEffect(n,spec){
  const now=Date.now();if(!n.cab)n.cab=clone(cabOf(n));
  for(const [key,val] of Object.entries(spec)){
    const targets=key==='all'?PF_KEYS.slice():PF[key]?[key]:[traitHolder(n,key)].filter(Boolean);
    for(const pf of targets){
      if(val==='sack'){const old=sackMinister(n,pf,null,now);if(old){n.log.unshift({t:now,k:'sack',a:PF[pf][2],b:old.nm});n.log=n.log.slice(0,60);}}
      else if(typeof val==='number'&&n.cab[pf])setLoyalty(n.cab[pf],n.cab[pf].lo+val);
    }
  }
}
function succeed(n,how){
  const now=Date.now();if(!n.cab)n.cab=clone(cabOf(n));
  if(how==='elect'){const m=genMinister(n.seed,n.cabSeq=(n.cabSeq||7)+1,now);n.ruler=m.nm;n.la=40+m.ag%20;}
  else{const m=n.cab[how];if(!m)return;n.ruler=m.nm;n.la=m.ag;appointMinister(n,how,nextMinister(n,now),now);}
  n.lt=now;n.log.unshift({t:now,k:'leader',a:n.leader,b:n.ruler});n.log=n.log.slice(0,60);
}
/* three candidates for a post: none shares a name with a sitting minister or with another candidate */
function cabCandidates(n){
  const on=cabNames(n),out=[],s=n.cabSeq||7;
  for(let j=0;out.length<3&&j<12;j++){const m=genMinister(n.seed,'c'+(s+j),Date.now());if(on.has(m.nm))continue;on.add(m.nm);out.push(m);}
  return out;
}
function appointFromPicker(pf,j){
  const now=Date.now(),wait=(S.nation.cabAt||0)+SACK_MS-now;
  if(wait>0){S.cabMsg=`The press will not stand for another sacking so soon. Try again in ${fmtDur(wait)}.`;render();return;}
  const n=clone(S.nation);n.cab=n.cab||clone(cabOf(n));
  const cand=cabCandidates(n)[j];if(!cand)return;
  const old=sackMinister(n,pf,cand,now);n.cabSeq=(n.cabSeq||7)+3;n.cabAt=now;
  if(old){n.log.unshift({t:now,k:'sack',a:PF[pf][2],b:old.nm});n.log=n.log.slice(0,60);}
  commit(n);S.cabPick=null;S.cabMsg='';render();
  toast(`${cand.nm} is the new ${PF[pf][2]}.${old?` ${old.nm} has cleared their desk.`:''}`);
}
function loyaltyWord(v){return v>=70?'Devoted':v>=45?'Steady':v>=20?'Restless':'Plotting';}

/* ───────── the Meridian Games ───────── */
/* A Games every week. Teams enter automatically whenever their nation acts during the week (a
   snapshot of their scores is saved in their own record); results are worked out from those
   snapshots after the week ends, so every player sees the same podiums. */
const GAMES_EPOCH=Date.UTC(2026,0,5),GAMES_WEEK=7*DAY,HOST_BONUS=8,FOCUS_BONUS=10;
const BID_COST={timber:60,goods:50,iron:20};
const NPC_SPORT={'npc-vellmark':'fencing','npc-karvesk':'ice hockey','npc-oskaloo':'frisbee','npc-brennoch':'bell ringing','npc-lucanto':'rowing','npc-tarrow':'polo','npc-marrowmere':'croquet','npc-ilsund':'sea swimming'};
const NPC_HOSTS=['npc-lucanto','npc-tarrow','npc-marrowmere','npc-vellmark','npc-oskaloo','npc-brennoch','npc-ilsund','npc-karvesk'];
/* points from buildings (ctxOf counts them): w for each, at most 15 */
const gevB=(x,k,w)=>Math.min(15,w*((x&&x[k])||0));
const GAME_EVENTS={
  national:{n:'',sport:1,f:s=>0.4*s.health+0.3*s.happy+0.15*s.weird+0.15*(100-s.corrupt)},
  athletics:{n:'Athletics',sport:1,f:s=>0.45*s.health+0.35*s.happy+0.2*(100-s.corrupt)},
  olympiad:{n:'Science Olympiad',f:s=>0.6*s.sci+0.4*s.edu},
  cookery:{n:'Grand Cookery Contest',f:s=>0.5*s.culture+0.3*s.tour+0.2*s.happy},
  song:{n:'Song Contest',f:s=>0.5*s.culture+0.3*s.weird+0.2*s.happy},
  chess:{n:'Chess Championship',f:s=>0.5*s.edu+0.3*s.sci+0.2*s.cons},
  regatta:{n:'Regatta',sport:1,f:(s,x)=>0.35*s.wealth+0.25*s.tour+0.25*s.health+15*x.coast},
  strongman:{n:'Strongman',sport:1,f:s=>0.5*s.mil+0.3*s.health+0.2*s.cons},
  architecture:{n:'Architecture Prize',f:(s,x)=>0.45*s.culture+0.35*s.wealth+Math.min(20,1.5*x.dev)},
  debate:{n:'Great Debate',f:s=>0.4*s.pol+0.3*s.civil+0.3*s.edu},
  tattoo:{n:'Military Tattoo',f:(s,x)=>0.6*s.mil+0.2*s.cons+Math.min(15,5*(x.forts+x.barracks))},
  /* seven more, drawn from GAMES_V3 on (round three) */
  marathon:{n:'Marathon',sport:1,f:(s,x)=>0.4*s.health+0.3*s.env+0.3*s.safety+gevB(x,'cities',3)},
  flowers:{n:'Flower Show',f:(s,x)=>0.5*s.env+0.3*s.culture+0.2*s.happy+gevB(x,'farm',3)},
  fire:{n:'Fire Brigade Games',sport:1,f:(s,x)=>0.4*s.safety+0.3*s.health+0.3*(100-s.crime)+gevB(x,'hospital',5)},
  tug:{n:'Tug of War',sport:1,f:(s,x)=>0.4*s.equal+0.3*s.health+0.3*s.cons+gevB(x,'barracks',5)},
  choir:{n:'Choir Festival',f:(s,x)=>0.4*s.relig+0.4*s.culture+0.2*s.happy+gevB(x,'halls',5)},
  inventors:{n:'Inventors’ Fair',f:(s,x)=>0.4*s.sci+0.3*s.econ+0.3*s.weird+gevB(x,'works',3)},
  paperwork:{n:'Paperwork Pentathlon',f:(s,x)=>0.4*(100-s.corrupt)+0.3*s.tax+0.3*s.edu+gevB(x,'univ',5)}
};
const EV_HINT={national:'health, happiness and a little weirdness',athletics:'health, happiness and clean sport',olympiad:'science and education',cookery:'culture and tourism',song:'culture, weirdness and happiness',chess:'education and science',regatta:'wealth, tourism and a harbour',strongman:'military, health and tradition',architecture:'culture, wealth and buildings',debate:'political freedom, civil rights and education',tattoo:'military, fortresses and barracks',marathon:'health, clean air, safety and cities to run through',flowers:'eco-friendliness, culture and farms',fire:'safety, health, low crime and hospitals',tug:'income equality, health, tradition and barracks',choir:'religion, culture and great halls to sing in',inventors:'science, economic freedom, weirdness and factories',paperwork:'clean government, income tax, education and universities'};
/* Games, round two (2026-11-23). Training sessions paid for in materials (TRAIN_PTS each, TRAIN_MAX a week, each dearer
   by TRAIN_STEP of the first: en.tr {event: sessions}); tactics for the day (en.m {event: 's' play safe | 'b' go for
   broke}) against a roll on the day that nobody sees until the Games end (GTAC: how far it can swing, steady without a
   choice); boycotts (en.bo 1 chosen, 2 at war with the host; en.bt when; en.bg goodwill already docked); the host's own
   pick of one event in place of one drawn (bid sw 'out>in', set at st, before its week); the host's opening ceremony
   with its mascot (bid ms, mn). GAMES_V2: the first edition with the roll on the day, so every podium before it stays
   exactly as it was. */
const GAMES_V2=46,TRAIN_PTS=3,TRAIN_MAX=3,TRAIN_STEP=0.5,BOY_GW=5,BOY_TOUR=4;
/* Games, round three (2026-12-07): seven more events (GEV_NEW) and five drawn a week instead of four, so six events with
   the host's national sport, both from GAMES_V3 (the week of Mon 14 Dec 2026). Every earlier edition draws four from the
   first ten exactly as before (the new keys come last, so the shuffle is the same), and no older podium moves */
const GAMES_V3=49,GEV_NEW=['marathon','flowers','fire','tug','choir','inventors','paperwork'];
/* the events week e may draw (and a host may swap in), and how many it draws besides the national sport */
const gmPool=e=>Object.keys(GAME_EVENTS).filter(k=>k!=='national'&&(e>=GAMES_V3||!GEV_NEW.includes(k)));
const gmDrawN=e=>e>=GAMES_V3?5:4;
/* the most a bid to host can count for. It was 600, which nations with some 100 buildings pass (bidStrength: 3 a building,
   5 a city), so their bids and raises all read 600 (VIT-NUYVO). From GM_BID_V (the week of Mon 4 Jan 2027) it is more than
   a nation with every city full can reach, and only keeps out a made-up number; earlier weeks keep 600, and their hosts. */
const GM_BID_V=52,GM_BID_MAX=20000,gmBidCap=e=>e>=GM_BID_V?GM_BID_MAX:600;
const gmNumW=k=>['no','one','two','three','four','five','six','seven','eight'][k]||String(k);
const TRAIN_COST={national:{food:30,goods:10},athletics:{food:30,goods:10},olympiad:{goods:20},cookery:{food:40},song:{goods:20},chess:{goods:20},regatta:{timber:20,goods:10},strongman:{food:30,iron:5},architecture:{timber:30,goods:10},debate:{goods:20},tattoo:{food:20,iron:10},marathon:{food:30,goods:10},flowers:{food:20,timber:10},fire:{goods:20,iron:5},tug:{food:30,goods:10},choir:{goods:20},inventors:{goods:10,iron:10},paperwork:{goods:20}};
const TRAIN_WHAT={national:'kit and meals for the squad',athletics:'kit and meals for the squad',olympiad:'textbooks and laboratory time',cookery:'ingredients to practise with',song:'studio time and costumes',chess:'books, boards and a coach',regatta:'boats and sails',strongman:'meals and iron weights',architecture:'models and timber',debate:'books and speech coaching',tattoo:'drill and brass polish',marathon:'running shoes and a great many bananas',flowers:'seeds, compost and a greenhouse',fire:'hoses, ladders and a practice fire',tug:'a long rope and hearty meals',choir:'sheet music and throat sweets',inventors:'spare parts and a shed to tinker in',paperwork:'forms, carbon paper and sharp pencils'};
const GTAC={'':{n:'Steady',d:4,h:'a little luck either way'},s:{n:'Play safe',d:1,h:'almost no luck either way'},b:{n:'Go for broke',d:14,h:'a big swing, up or down'}};
const edOf=t=>Math.floor((t-GAMES_EPOCH)/GAMES_WEEK);
const edStart=e=>GAMES_EPOCH+e*GAMES_WEEK;
const ordinal=k=>k+((k%100>=11&&k%100<=13)?'th':(['th','st','nd','rd'][k%10]||'th'));
/* each region holds its own Games, named after it (the Meridian Games in the Meridian Reach). Texts written
   with "Meridian Games" (edicts, help, achievements, the Museum) are shown with this region's name by gamesLocal */
const GAMES_WORD={meridian:'Meridian',frostmarch:'Frostmarch',northernpale:'Pale',driftlands:'Driftland',silentmoors:'Moorland',wildwood:'Wildwood',saffron:'Saffron',hollow:'Plateau',ashen:'Ashen',ironsteppe:'Steppe',gilded:'Gilded',verdantbasin:'Verdant',coralreach:'Coral',emberisles:'Ember',lanterncoast:'Lantern',jadeterraces:'Jade',highcrags:'Highcrag',cloudspine:'Cloudspine',obsidianrim:'Obsidian',ambershallows:'Amber',sunkenkingdoms:'Sunken Kingdoms',mistral:'Mistral',stormwrack:'Stormwrack',longvalley:'Valley',greywater:'Greywater',scatteredcrown:'Crown',terra:'Terra',
  cedarshore:'Cedar',inlandseas:'Inland',thornwood:'Thornwood',turquoise:'Turquoise',cypressbayou:'Bayou',rumcays:'Cays',jaguarhighlands:'Jaguar',
  acaciaplains:'Acacia',condorheights:'Condor',redoutback:'Outback',windward:'Pampas',australice:'Austral',
  birchlands:'Birch',storiedrealms:'Crownland',sardinecoast:'Sardine',peacockhills:'Peacock',vanillacoast:'Vanilla',fernlands:'Fern'};
function gamesWord(){const r=typeof REG!=='undefined'&&REG?REG:null;if(!r)return 'Meridian';return GAMES_WORD[r.id]||String(r.name||'Meridian').replace(/^The\s+/i,'').split(/\s+/)[0]||'Meridian';}
function gamesLocal(t){const w=gamesWord();return w==='Meridian'||typeof t!=='string'?t:t.replace(/Meridian Games/g,w+' Games');}
const edName=e=>'the '+ordinal(e+1)+' '+gamesWord()+' Games';
/* the week's draw: the host's national sport and four more (five from GAMES_V3); the host may swap one of them (gmSwapOf) */
function edDrawn(e){const r=rng(hash('games:'+e)),pool=gmPool(e);for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return ['national'].concat(pool.slice(0,gmDrawN(e)));}
function edEvents(e){const d=edDrawn(e);try{const s=gmSwapOf(e);if(s){const i=d.indexOf(s[0]);if(i>0&&!d.includes(s[1]))d[i]=s[1];}}catch(x){}return d;}
/* a swap the winning bid asked for ('out>in'), set before its week began */
const gmEvOk=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(GAME_EVENTS,k);
function gmSwapParse(sw){if(typeof sw!=='string')return null;const p=sw.split('>');return p.length===2&&p[0]!==p[1]&&gmEvOk(p[0])&&gmEvOk(p[1])&&p[0]!=='national'&&p[1]!=='national'?p:null;}
function gmSwapOf(e){if(e<GAMES_V2)return null;const W=typeof gwkSwap==='function'?gwkSwap(e):undefined;if(W!==undefined)return W;const b=gamesBids(e)[0],p=b&&b.sw&&b.st<edStart(e)?gmSwapParse(b.sw):null;return gmSwapFits(e,p)?p:null;}
/* a swap that week e can hold: drops one of its drawn events for one it may draw and has not */
function gmSwapFits(e,p){if(!p)return false;const d=edDrawn(e);return d.indexOf(p[0])>0&&!d.includes(p[1])&&gmPool(e).includes(p[1]);}
function gamesBids(e){
  const out=[];
  for(const x of allNations()){if(x.npc)continue;const bs=(x.n.games&&x.n.games.bids)||[];const b=bs.find(q=>q.e===e&&q.t<edStart(e));if(b)out.push({id:x.id,n:x.n,s:b.s,t:b.t,me:!!x.me,sw:b.sw||'',st:b.st||0,ms:b.ms||'',mn:b.mn||'',co:b.ct<edStart(e)&&b.co||''});}
  /* two allies who bid together count as one bid (2027-01-05-games-together.js): co is then the other, {id, n, s, me} */
  const L=typeof g5Pairs==='function'?g5Pairs(e,out):out.map(b=>({...b,co:null}));
  return L.sort((a,b)=>b.s-a.s||a.t-b.t);
}
/* the computer-run nation that hosts week e when nobody bids: one of this region's own (NPC_HOSTS is refilled per region) */
function npcHost(e){
  /* one that had fallen by the start of the week hosts nothing; with none left, their old grounds are used */
  const dn=npcDown(edStart(e)),up=dn.size?NPC_HOSTS.filter(id=>!dn.has(id)):NPC_HOSTS,H=up.length?up:NPC_HOSTS,L=H.length;return L?H[((e%L)+L)%L]:null;}
/* week e's host: as the server settled it (2027-01-05-games-settled.js), else worked out from the bids. co: the ally it hosts
   together with, {id, n}, or none */
function gamesHost(e){
  const W=typeof gwkHost==='function'?gwkHost(e):null;if(W)return W;
  const b=gamesBids(e);if(b.length)return {id:b[0].id,n:b[0].n,player:true,co:b[0].co?{id:b[0].co.id,n:b[0].co.n}:null};const id=npcHost(e);return {id,n:NPC_BY_ID[id],player:false,co:null};
}
/* a nation that hosts, alone or as one of two; the hosts' names; and the points a host's own crowd is worth, shared by two */
function gmIsHost(h,id){return !!h&&(h.id===id||!!(h.co&&h.co.id===id));}
function gmHostNm(h){return h&&h.n?h.n.name+(h.co&&h.co.n?' and '+h.co.n.name:''):'';}
function gmHomePts(h,id){return !gmIsHost(h,id)?0:h.co?HOST_BONUS/2:HOST_BONUS;}
function evName(ev,host){if(ev!=='national')return GAME_EVENTS[ev].n;const s=host.player?(host.n.sport||'football'):NPC_SPORT[host.id];return cap1(s);}
function ctxOf(id){
  const z={coast:0,dev:0,forts:0,barracks:0,cities:0,farm:0,hospital:0,halls:0,works:0,univ:0};
  /* the buildings the round-three events count, city by city */
  const more=b=>{z.cities++;for(const k of b){if(k==='farm')z.farm++;else if(k==='hospital')z.hospital++;else if(k==='cathedral'||k==='theatre')z.halls++;else if(k==='factory'||k==='asm')z.works++;else if(k==='university')z.univ++;}};
  if(NPC_SET.has(id)){for(const c of npcCities(id)){z.dev+=c.b.length;if(c.b.includes('harbour'))z.coast=1;if(c.b.includes('fortress'))z.forts++;if(c.b.includes('barracks'))z.barracks++;more(c.b);}return z;}
  const T=territory(),i=T.byId[id];if(i===undefined)return z;
  const CS=cityState(T);z.dev=CS.agg[i].dev;
  for(const ct of CS.all){if(!ct.active||ct.hi!==i)continue;if(ct.done.includes('harbour'))z.coast=1;else if(isCoastal(ct.c))z.coast=Math.max(z.coast,0.5);if(ct.done.includes('fortress'))z.forts++;if(ct.done.includes('barracks')||ct.mv&&ct.mv.some(b=>b.k==='barracks'))z.barracks++;more(ct.done);}
  return z;
}
/* Keep the nation record itself for building bonuses; only the stats may come from history. */
function baseScores(n,id,focus,tr,stats){
  const x=ctxOf(id),g=cabFx(n).games,p=pol(n),sc={};
  for(const k of Object.keys(GAME_EVENTS)){const E=GAME_EVENTS[k];let v=E.f(stats||n.s,x)+g;if(E.sport&&p.sportsAcademy)v+=8*lawX(n,'sportsAcademy');if(k===focus)v+=FOCUS_BONUS;v+=gmTrPts(tr,k);if(p.enhancedSport)v*=1+.1*lawX(n,'enhancedSport');sc[k]=Math.round(Math.max(0,v)*10)/10;}
  return sc;
}
const formOf=(id,e,ev)=>(hash(id+':'+e+':'+ev)%2401)/100-12;
/* training: points for the sessions booked on an event, sessions booked in all, and what the next one costs */
const gmTrPts=(tr,k)=>tr&&tr[k]>0?TRAIN_PTS*Math.min(TRAIN_MAX,Math.floor(tr[k])):0;
const gmTrUsed=tr=>tr?Object.values(tr).reduce((a,v)=>a+(v>0?Math.floor(v):0),0):0;
function gmTrCost(ev,used){const c=TRAIN_COST[ev]||{goods:20},k=1+TRAIN_STEP*used,o={};for(const r in c)o[r]=Math.round(c[r]*k);return o;}
/* the roll on the day: -1 to 1, the same for every reader, and counted only once the Games are over */
const gmRoll=(id,e,ev)=>(hash(id+':day:'+e+':'+ev)%2001)/1000-1;
const gmDay=(id,e,ev,tac)=>e>=GAMES_V2?GTAC[tac==='s'||tac==='b'?tac:''].d*gmRoll(id,e,ev):0;
const dqOf=(id,e)=>hash(id+':dq:'+e)%4===0;
function entryOf(n,e){return ((n&&n.games&&n.games.en)||[]).find(q=>q.e===e);}
/* A player's scores are capped at what its stats allow, plus 3, so a record cannot claim more than it could have had. A
   finished edition is capped at the stats the nation had when it ended (its history keeps them every few hours, the last
   90), so its podium no longer moves with the nation's stats today; only where the history no longer reaches back that
   far are today's stats the cap, as before. */
function gamesStatsAt(n,t){
  let best=null;for(const x of Array.isArray(n&&n.hist)?n.hist:[])if(x&&x.t<=t&&Array.isArray(x.s)&&(!best||x.t>best.t))best=x;
  return best?Object.fromEntries(STAT_KEYS.map((k,i)=>[k,Number.isFinite(+best.s[i])?+best.s[i]:(n.s||{})[k]])):null;
}
let gamesMemo={k:'',v:null};
function gamesResults(e){
  /* a week the server has settled stays as it was settled */
  const W=typeof gwkResults==='function'?gwkResults(e):null;if(W)return W;
  const past=e<edOf(b1Now()),end=edStart(e+1);
  const docs=allNations().filter(x=>!x.npc).map(x=>x.id+':'+((entryOf(x.n,e)||{}).t||0)+':'+(x.n.updatedAt||0)).join('|'),k=e+(past?'p':'c')+'#'+Math.floor(Date.now()/60000)+'#'+docs+'#'+gamesBids(e).map(b=>b.id+(b.co?'+'+b.co.id:'')+(b.sw||'')+(b.st<edStart(e)?'':'?')).join(',')+(typeof gwkRev==='function'?'#'+gwkRev():'');
  if(gamesMemo.k===k)return gamesMemo.v;
  const host=gamesHost(e),evs=edEvents(e),parts=[],boy=[];
  for(const x of allNations()){
    if(x.npc){parts.push({id:x.id,n:x.n,npc:true,sc:baseScores(npcAt(x.id,GAMES_EPOCH+e*GAMES_WEEK)||x.n,x.id,null),dq:false});continue;}
    const en=entryOf(x.n,e);if(!en)continue;
    /* a team that stays home (a boycott) is in no event, and is listed apart */
    if(en.bo&&!gmIsHost(host,x.id)){boy.push({id:x.id,n:x.n,me:!!x.me,bo:en.bo,bt:en.bt||en.t});continue;}
    {const st=past?gamesStatsAt(x.n,end):null,mx=baseScores(x.n,x.id,en.f||null,en.tr,st),sc={};for(const k of Object.keys(en.sc))sc[k]=Math.min(en.sc[k],(mx[k]||0)+3);parts.push({id:x.id,n:x.n,me:!!x.me,sc,f:en.f,m:en.m||null,tr:en.tr||null,dq:!!en.es&&dqOf(x.id,e),en});}
  }
  /* the Games, round four (2026-12-11-games-fun.js): what skill drills, cheers and, once the Games are over, dirty tricks
     add to each team in each event (x, with its parts) */
  const X=typeof g4Mods==='function'?g4Mods(e,parts,host,past):null;
  /* b: the score before the day itself (what the page shows during the week); d: the roll on the day, once it is over */
  const res={};
  for(const ev of evs)res[ev]=parts.filter(p=>!p.dq).map(p=>{const x=X?g4ModOf(X,p.id,ev):null,b=Math.max(0,(p.sc[ev]||0)+gmHomePts(host,p.id)+formOf(p.id,e,ev)+(x?x.v:0)),d=past?gmDay(p.id,e,ev,p.m&&p.m[ev]||''):0;return {p,v:Math.round(Math.max(0,b+d)*10)/10,b:Math.round(b*10)/10,d:Math.round(d*10)/10,x};}).sort((a,b)=>b.v-a.v||(a.p.id<b.p.id?-1:1));
  const v={e,host,evs,parts,res,boy,X,nov:typeof g4NovRes==='function'?g4NovRes(e,parts,host,past,end):null,ud:typeof g5Underdog==='function'?g5Underdog(e,parts,res,evs,past?end:Date.now()):null};gamesMemo={k,v};return v;
}
function medalsIn(R,id){const m={g:0,s:0,b:0,list:[]};for(const ev of R.evs){const i=R.res[ev].findIndex(r=>r.p.id===id);if(i===0)m.g++;else if(i===1)m.s++;else if(i===2)m.b++;if(i>=0&&i<3)m.list.push([ev,i]);}return m;}
function medalWords(m){return list([m.g?m.g+' gold':'',m.s?m.s+' silver':'',m.b?m.b+' bronze':''].filter(Boolean));}
function gamesMedals(n){const m=n&&n.games&&n.games.med;return m?m.g+m.s+m.b:0;}
function gamesHosting(n){const e=edOf(b1Now());if(gmIsHost(gamesHost(e),myId()))return true;const b=gamesBids(e+1);return !!(b.length&&(b[0].me||b[0].co&&b[0].co.me));}
function gamesEnter(n,now){
  const e=edOf(now);if(e<0)return;
  n.games=n.games||{en:[],bids:[],ref:[],cl:[],hc:[],med:{g:0,s:0,b:0}};
  const id=myId(),cur=entryOf(n,e),f=cur?cur.f:'',tr=cur&&cur.tr?{...cur.tr}:null;
  const en={e,t:now,f,sc:baseScores(n,id,f||null,tr),es:pol(n).enhancedSport?1:0};
  if(tr)en.tr=tr;if(cur&&cur.m)en.m={...cur.m};if(cur&&cur.bg)en.bg=1;
  if(cur&&cur.bo===1){en.bo=1;en.bt=cur.bt||now;}
  /* at war with the host, the team stays home, and goes again once there is peace */
  else if(gmWarHost(e,id,n)){en.bo=2;en.bt=cur&&cur.bo===2&&cur.bt?cur.bt:now;}
  /* skill drills, cheers and the week's trick stay with the entry */
  if(typeof g4Keep==='function')g4Keep(cur,en);
  n.games.en=n.games.en.filter(q=>q.e!==e).concat(en).slice(-12);
  gmBidMend(n,now);
}
/* the host of week e when this nation is at war with it (its allies' wars count, as on the map), else null */
function gmWarHost(e,id,n){
  try{const h=gamesHost(e);if(!h||!h.id||gmIsHost(h,id)||!h.n)return null;return atWar(id,h.id)||h.co&&atWar(id,h.co.id)?h:null;}catch(x){return null;}
}
function gamesPending(n,now){
  const g=n&&n.games;if(!g)return false;const cur=edOf(now),W=(e,w)=>typeof gwkWait==='function'&&gwkWait(e,w,now);
  return g.en.some(q=>q.e<cur&&!g.cl.includes(q.e)&&!W(q.e,'r'))||g.bids.some(b=>(b.e<=cur&&!g.ref.includes(b.e)&&!W(b.e,'o'))||(b.e<cur&&!g.hc.includes(b.e)&&!W(b.e,'r')));
}
/* a week is settled from the region as the server has it once that week began, a minute later for the saves made in its
   last seconds (regionSince); ask: from the clock, which has something waiting */
function gamesSure(now,ask){return regionSince(edStart(edOf(now))+60e3,ask);}
/* rewards for finished Games, refunds for lost bids; runs inside commit (gamesSure) */
function claimGames(n,now){
  const g=n.games;if(!g)return [];
  const cur=edOf(now),id=myId(),notes=[];
  /* a week the server settles waits for it: its host (o) from the week's start, its results (r) once it is over */
  const W=(e,w)=>typeof gwkWait==='function'&&gwkWait(e,w,now);
  for(const b of g.bids){
    if(b.e<=cur&&!g.ref.includes(b.e)&&!W(b.e,'o')){g.ref.push(b.e);const h=gamesHost(b.e),back=p=>{for(const r of RES)n.stock[r]=stockLimit(n,r,(n.stock[r]||0)+Math.floor((c3Stake(b)[r]||0)*p));};
      if(!gmIsHost(h,id)){back(1);notes.push(`Your bid to host ${edName(b.e)} lost, and the materials were returned.`);}
      /* two hosts share the cost: half of each stake comes back */
      else{if(h.co)back(.5);n.log.unshift({t:edStart(b.e),k:'hostwin',a:edName(b.e)});notes.push(h.co?`${gmHostNm(h)} will host ${edName(b.e)} together, and half your stake was returned.`:`${n.name} will host ${edName(b.e)}.`);}}
    if(b.e<cur&&!g.hc.includes(b.e)&&!W(b.e,'r')){g.hc.push(b.e);const h=gamesHost(b.e);if(gmIsHost(h,id)){
      /* every nation that stayed away costs the host a point of the tourism it brings, up to BOY_TOUR; two hosts share it all */
      let k=0;try{k=(gamesResults(b.e).boy||[]).length;}catch(x){}
      const p=h.co?.5:1;applyEffects(n,{tour:p*(5-Math.min(BOY_TOUR,k)),culture:p*2,happy:p*2,wealth:-p});n.log.unshift({t:edStart(b.e+1),k:'host',a:edName(b.e)});
      notes.push(`Hosting ${edName(b.e)} brought crowds of visitors${k?`, though ${k===1?'one nation':k+' nations'} stayed away`:''}.`);}}
  }
  for(const en of g.en){
    if(en.e>=cur||g.cl.includes(en.e)||W(en.e,'r'))continue;g.cl.push(en.e);
    if(en.bo&&!gmIsHost(gamesHost(en.e),id)){notes.push(en.bo===2?`Your team stayed home from ${edName(en.e)}: you were at war with its host.`:`Your team boycotted ${edName(en.e)} and stayed home.`);continue;}
    const R=gamesResults(en.e),m=medalsIn(R,id);
    if(en.es&&dqOf(id,en.e)){notes.push(`Your team was disqualified from ${edName(en.e)} for doping.`);applyEffects(n,{happy:-1});continue;}
    g.med.g+=m.g;g.med.s+=m.s;g.med.b+=m.b;
    const fx={};if(m.g+m.s+m.b){fx.happy=1.5*m.g+1*m.s+0.5*m.b;if(m.g)fx.culture=0.5*m.g;applyEffects(n,fx);n.log.unshift({t:edStart(en.e+1),k:'games',a:edName(en.e),fx:medalWords(m)});}
    if(!(m.g+m.s+m.b))n.log.unshift({t:edStart(en.e+1),k:'gres',a:edName(en.e)});
    /* wooden spoons, the Novelty Cup and how the nation's own trick went */
    if(typeof g4Claim==='function')try{g4Claim(n,en,R,id,notes);}catch(x){}
    /* personal bests and the Underdog medal */
    if(typeof g5Claim==='function')try{g5Claim(n,en,R,id,notes);}catch(x){}
    notes.push(`The results of ${edName(en.e)} are in. See how your team did on the Games page.`);
  }
  for(const k of ['ref','cl','hc'])g[k]=g[k].slice(-20);
  n.log=n.log.slice(0,60);
  return notes;
}
function placeBid(){
  const now=Date.now(),e=edOf(now)+1,n0=S.nation;
  if(!canFeature(n0,'host')){S.gamesMsg='Bidding to host unlocks at '+fmtPopShort(featureAt('host'))+' people.';render();return;}
  const g=n0.games||{bids:[]};if(g.bids.some(b=>b.e===e)){S.gamesMsg='You have already bid for '+edName(e)+'.';render();return;}
  const st=stockNow(n0,now),miss=lacking(BID_COST,st);
  if(miss.length){S.gamesMsg='A bid costs '+costText(BID_COST)+'. You need '+list(miss)+' more.';render();return;}
  const n=clone(n0);gamesEnter(n,now);
  for(const r of RES)st[r]-=BID_COST[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.games.bids=n.games.bids.concat({e,t:now,s:bidStrength(n)}).slice(-6);
  n.log.unshift({t:now,k:'bid',a:edName(e)});n.log=n.log.slice(0,60);
  commit(n);S.gamesMsg='';render();toast(`${n.name} has bid to host ${edName(e)}. The committee decides when this week’s Games end.`);
}
/* a bid for GM_BID_V that was cut to 600 gets its strength back, raises included, the next time its nation is saved */
function gmBidMend(n,now){
  if(edOf(now)+1!==GM_BID_V)return;const b=((n.games&&n.games.bids)||[]).find(q=>q.e===GM_BID_V);
  if(b&&b.s===600)b.s=clamp(bidStrength(n)+(b.r||0)*C3_RAISE_PTS,600,GM_BID_MAX);
}
function bidStrength(n){const x=ctxOf(myId()),T=territory(),i=T.byId[myId()],cities=i===undefined?0:cityState(T).agg[i].cities;return Math.round(n.s.culture+n.s.tour+0.5*n.s.wealth+3*x.dev+5*cities+2*cabFx(n).games);}
function setFocus(ev){const n=clone(S.nation),now=Date.now();gamesEnter(n,now);const en=entryOf(n,edOf(now));en.f=ev===en.f?'':ev;en.sc=baseScores(n,myId(),en.f||null,en.tr);commit(n);render();}
function podium(R,ev){
  const rows=R.res[ev].slice(0,3);
  return `<ol class="pod">${rows.map((r,i)=>`<li class="pod-${i}"><span class="medal m${i}" aria-label="${['Gold','Silver','Bronze'][i]}">${i+1}</span><span class="pod-n">${r.p.me?'<b>'+esc(r.p.n.name)+'</b>':esc(r.p.n.name)}</span><span class="pod-v">${r.v.toFixed(1)}</span></li>`).join('')}</ol>`;
}
function medalTable(cur){
  const eds=new Set();for(const x of allNations())if(!x.npc)for(const q of (x.n.games&&x.n.games.en)||[])if(q.e<cur&&!(typeof gwkWait==='function'&&gwkWait(q.e,'r',Date.now())))eds.add(q.e);
  const tab=new Map();
  for(const e of eds){const R=gamesResults(e);for(const ev of R.evs)R.res[ev].slice(0,3).forEach((r,i)=>{const t=tab.get(r.p.id)||{id:r.p.id,n:r.p.n,me:!!r.p.me,m:[0,0,0]};t.m[i]++;tab.set(r.p.id,t);});}
  const rows=[...tab.values()].sort((a,b)=>b.m[0]-a.m[0]||b.m[1]-a.m[1]||b.m[2]-a.m[2]);
  return {rows,eds:eds.size};
}
function gamesView(){
  const n=S.nation,now=Date.now(),e=edOf(now),host=gamesHost(e),evs=edEvents(e),en=entryOf(n,e),id=myId(),v2=e>=GAMES_V2,home=gmHomePts(host,id),away=!!(en&&en.bo&&!home);
  const msg=S.gamesMsg?`<p class="war-msg">${esc(S.gamesMsg)}</p>`:'';
  const head=`<header class="vh"><p class="eyebrow">Meridian Games Committee</p><h1>The Meridian Games</h1><p>Every week the nations of ${REGION} send teams to ${gmNumW(evs.length)} events. Your scores come from your census figures, your Minister of Culture and Sport, your buildings, the training you pay for and a dash of luck on the day. Your team enters automatically whenever you make a decision during the week, and its scores are updated each time. Medals lift your people’s spirits, and hosting brings the crowds.</p></header>`;
  const live=gamesResults(e),mine=en?en.sc:baseScores(n,id,null),st=stockNow(n,now),used=gmTrUsed(en&&en.tr);
  const evRows=evs.map(ev=>{
    const rows=live.res[ev],myRank=rows.findIndex(r=>r.p.id===id),focus=en&&en.f===ev;
    const proj=Math.max(0,(mine[ev]||0)+home+formOf(id,e,ev)+(typeof g4Mine==='function'?g4Mine(live,ev,id):0));
    const W0=gevWhy(n,id,e,ev,en?en.f:null,host.id,en&&en.tr,home),W=typeof g4WhyAdd==='function'?g4WhyAdd(W0,live,ev,id):W0;
    return `<li class="gev${focus?' focus':''}"><div class="gev-h"><b>${esc(evName(ev,host))}</b>${typeof gspEvTag==='function'?gspEvTag(e,ev):''}<span class="hint">${esc(EV_HINT[ev])}</span>${typeof g5BestTag==='function'?g5BestTag(n,ev):''}</div>
      <div class="gev-me"><span class="lbl">Your team</span><span class="gev-v">${en&&!away?proj.toFixed(1):'—'}</span><span class="gev-r">${away?'Staying home':en?(myRank>=0?ordinal(myRank+1)+' of '+rows.length+' so far':'Disqualified'):'Not entered'}</span></div>
      <div class="gev-lead"><span class="lbl">Leading</span>${rows.slice(0,3).map((r,i)=>`<span class="gl"><span class="medal m${i}">${i+1}</span>${r.p.me?'<b>'+esc(r.p.n.name)+'</b>':esc(r.p.n.name)}</span>`).join('')}</div>
      ${OBS||away?'':`<button class="btn${focus?'':' ghost'} small-btn" data-act="g-focus" data-ev="${ev}" aria-pressed="${!!focus}">${focus?'Training focus':'Focus training here'}</button>
      ${gmEvTools(e,ev,en,st,used,v2)}${typeof g4SkillHTML==='function'?g4SkillHTML(e,ev,en,away):''}${gevWhyHTML(W,en?proj:null,v2?(GTAC[(en&&en.m&&en.m[ev])||'']).d:0)}`}</li>`;
  }).join('');
  /* last week waits for the server to settle it, a few minutes after it ends */
  const wait=e-1>=0&&typeof gwkWait==='function'&&gwkWait(e-1,'r',now),last=e-1>=0&&!wait?gamesResults(e-1):null,lastMine=last?medalsIn(last,id):null,lastEntered=last&&entryOf(n,e-1);
  /* until the ceremony is watched, last week stays out of the medal table and the records */
  const hideLast=!!(last&&lastEntered&&!gcerSeen(e-1)),mt=medalTable(hideLast?e-1:e);
  const nextBids=gamesBids(e+1),myBid=(n.games&&n.games.bids||[]).find(b=>b.e===e+1),miss=lacking(BID_COST,st);
  const sw=gmSwapOf(e),boy=live.boy||[];
  return `${head}${msg}${c3Strip(n,now,{need:!myBid&&canFeature(n,'host')?BID_COST:null})}
  ${gmOpeningHTML(e,host)}${typeof gspNowHTML==='function'?gspNowHTML(e):''}
  <section class="games-now"><div class="gn-h"><div><p class="eyebrow">This week</p><h2 class="gn-t">${esc(cap1(edName(e)))}</h2><p class="muted">Hosted by ${host.co&&host.co.n?[host,host.co].map(h=>h.id===id?'<b>'+esc(h.n.name)+'</b> (you)':esc(h.n.name)).join(' and '):host.id===id?'<b>'+esc(host.n.name)+'</b> (you)':esc(host.n.name)} in ${esc(host.n.capital)}. Results in <b data-live="gclose" data-t="${edStart(e+1)}">${fmtWait(edStart(e+1)-now)}</b>.</p>
    ${sw?`<p class="hint">The host swapped the ${esc(evName(sw[0],host))} for the ${esc(evName(sw[1],host))}.</p>`:''}${boy.length?`<p class="hint gm-away">Staying away: ${boy.map(b=>(b.me?'<b>'+esc(b.n.name)+'</b>':esc(b.n.name))+(b.bo===2?' (at war with the host)':'')).join(', ')}.</p>`:''}</div>
    <div>${OBS?'':away?`<span class="pill">Staying home</span>`:en?`<span class="pill up">Your team is entered</span>`:`<button class="btn" data-act="g-enter">Send your team</button>`}</div></div>
    ${OBS?'':gmBoyHTML(e,host,en)}
    ${pol(n).enhancedSport?`<p class="hint">Enhanced Sport is legal in your nation: your scores are ${lawPct(1+.1*lawX(n,'enhancedSport'))}% higher, but one Games in four your team is disqualified.</p>`:''}
    <p class="hint">Pick one event to focus your training on for ${FOCUS_BONUS} more points, and book up to ${TRAIN_MAX} extra training sessions a week at +${TRAIN_PTS} each, paid for in materials, each dearer than the last${en&&!away?` (${Math.max(0,TRAIN_MAX-used)} left this week)`:''}.${v2?` On the day each event adds a roll nobody sees until the Games end: choose ${esc(GTAC.s.n.toLowerCase())} (±${GTAC.s.d}), ${esc(GTAC[''].n.toLowerCase())} (±${GTAC[''].d}) or ${esc(GTAC.b.n.toLowerCase())} (±${GTAC.b.d}).`:''} Scores shown include this week’s form${v2?', but not the day itself':''}.</p>
    <ul class="gevs">${evRows}</ul></section>
  ${typeof g4NowHTML==='function'?g4NowHTML(e,host,en,live,away):''}${typeof g5UdHTML==='function'?g5UdHTML(live,id,away):''}
  ${wait?`<section class="section" id="g-wait"><h2 class="h2">Last week: ${esc(cap1(edName(e-1)))}</h2><p class="muted">The judges are adding up the scores. The results appear here within the hour.</p></section>`:''}${last?(lastEntered&&!gcerSeen(e-1)?`<section class="section g-call" id="g-cer-call"><p class="eyebrow">The results are in</p><h2 class="h2">Last week: ${esc(cap1(edName(e-1)))}</h2><p class="muted">Hosted by ${esc(gmHostNm(last.host))}. The medals have been decided: see how your team did on the podium.</p><div class="row" style="margin-top:12px"><button class="btn" data-act="g-cer" data-e="${e-1}">See the results</button></div></section>`
    :`<section class="section"><h2 class="h2">Last week: ${esc(cap1(edName(e-1)))}</h2><p class="muted" style="margin-bottom:14px">Hosted by ${esc(gmHostNm(last.host))}. ${lastEntered?(lastMine.g+lastMine.s+lastMine.b?`Your team won ${esc(medalWords(lastMine))}.`:'Your team came home without a medal.'):'Your team did not take part.'}${lastEntered?` <button class="linkish" data-act="g-cer" data-e="${e-1}">Watch the medal ceremony</button>`:''}</p>
    <div class="pods">${last.evs.map(ev=>`<div class="podc"><p class="lbl-h">${esc(evName(ev,last.host))}</p>${podium(last,ev)}${typeof g4SpoonHTML==='function'?g4SpoonHTML(last,ev,id):''}</div>`).join('')}${typeof g4LastNovHTML==='function'?g4LastNovHTML(last,id):''}${typeof g5LastHTML==='function'?g5LastHTML(last,id):''}</div></section>`):''}
  <section class="section"><h2 class="h2">Medal table</h2>${mt.rows.length?`<p class="hint" style="margin-bottom:10px">All Games since players joined: ${mt.eds} so far.</p><div class="tbl-wrap"><table class="tbl mtab"><thead><tr><th>Nation</th><th class="c-pop">Gold</th><th class="c-pop">Silver</th><th class="c-pop">Bronze</th></tr></thead><tbody>${mt.rows.map(r=>`<tr class="${r.me?'me':''}"><td>${nationLink(r.id,r.n.name,r.me)}</td><td class="c-pop">${r.m[0]}</td><td class="c-pop">${r.m[1]}</td><td class="c-pop">${r.m[2]}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty"><p class="empty-h">No medals yet</p><p>The table fills up once the first Games with players in them are over.</p></div>`}</section>
  ${gamesRecordsHTML(hideLast?e-1:e)}${OBS?'':(typeof g5BestsHTML==='function'?g5BestsHTML(n,hideLast?e-1:-1):'')+gamesCabinetHTML(n)}
  ${typeof gspNextHTML==='function'?gspNextHTML(e):''}
  <section class="section"><h2 class="h2">Host ${esc(edName(e+1))}</h2>
    <p class="muted">Hosting adds ${HOST_BONUS} points to every event for your team, and brings tourism, culture and happiness once the Games are over, at a small cost to incomes. A bid costs ${costText(BID_COST)}, all returned if you lose. Until this week’s Games end you can raise your bid, or withdraw it and get three quarters of your stake back. The strongest bid wins: culture, tourism, wealth, cities and buildings all count.${typeof g5On==='function'&&g5On(e+1)?' Two allies can also bid together: their strengths are added, and they share the home points, the crowds and the cost.':''}</p>
    ${nextBids.length?`<ul class="bids">${nextBids.map((b,i)=>{const p0=gmSwapParse(b.sw),p=gmSwapFits(e+1,p0)?p0:null;return `<li><span>${i===0?'<span class="pill up">Leading</span> ':''}${b.me?'<b>'+esc(b.n.name)+'</b>':esc(b.n.name)}${b.co?' and '+(b.co.me?'<b>'+esc(b.co.n.name)+'</b>':esc(b.co.n.name)):''}${p?`<span class="hint gm-bsw"> · would swap the ${esc(evName(p[0],{player:true,n:b.n}))} for the ${esc(evName(p[1],{player:true,n:b.n}))}</span>`:''}</span><span class="num">Bid strength ${b.s}</span></li>`;}).join('')}</ul>`:`<p class="hint" style="margin-top:10px">No bids yet.${NPC_BY_ID[npcHost(e+1)]?` Without one, ${esc(NPC_BY_ID[npcHost(e+1)].name)} hosts.`:''}</p>`}
    <p class="hint gm-draw">Next week’s draw: the host’s national sport, ${esc(list(edDrawn(e+1).slice(1).map(k=>GAME_EVENTS[k].n)))}. The winning host may swap one of those ${gmNumW(gmDrawN(e+1))} for another event.</p>
    <div class="row" style="margin-top:14px"${OBS?' hidden':''}>${myBid?c3BidTools(n,myBid,st):!canFeature(n,'host')?`<span class="pill">Unlocks at ${fmtPopShort(featureAt('host'))} people</span>`:`<button class="btn" data-act="g-bid"${miss.length?' disabled':''}>Bid to host (strength ${bidStrength(n)})</button>`}</div>
    ${!OBS&&typeof g5CoHTML==='function'?g5CoHTML(n,e+1,myBid,nextBids,st):''}
    ${!OBS&&myBid?c3BidNote(n,myBid,st)+(typeof g5Led==='function'&&g5Led(nextBids)?'':gmSwapHTML(e+1,myBid)+`<div class="gm-bidm"><p class="lbl">If you win: your mascot</p>${gmPickHTML(e+1,myBid,{player:true,id,n})}</div>`):''}${!OBS&&!myBid&&miss.length?`<p class="hint" style="margin-top:8px">You need ${esc(list(miss))} more in your stockpile.</p>`:''}
  </section>`;
}

/* ── why a team scores what it does: each event's sum, part by part (the same sums as GAME_EVENTS) ── */
const GEV_PARTS={
  national:[['health',.4],['happy',.3],['weird',.15],['clean',.15]],
  athletics:[['health',.45],['happy',.35],['clean',.2]],
  olympiad:[['sci',.6],['edu',.4]],
  cookery:[['culture',.5],['tour',.3],['happy',.2]],
  song:[['culture',.5],['weird',.3],['happy',.2]],
  chess:[['edu',.5],['sci',.3],['cons',.2]],
  regatta:[['wealth',.35],['tour',.25],['health',.25],['coast',15]],
  strongman:[['mil',.5],['health',.3],['cons',.2]],
  architecture:[['culture',.45],['wealth',.35],['dev',1.5]],
  debate:[['pol',.4],['civil',.3],['edu',.3]],
  tattoo:[['mil',.6],['cons',.2],['forts',5]],
  marathon:[['health',.4],['env',.3],['safety',.3],['cities',3]],
  flowers:[['env',.5],['culture',.3],['happy',.2],['farm',3]],
  fire:[['safety',.4],['health',.3],['lawful',.3],['hospital',5]],
  tug:[['equal',.4],['health',.3],['cons',.3],['barracks',5]],
  choir:[['relig',.4],['culture',.4],['happy',.2],['halls',5]],
  inventors:[['sci',.4],['econ',.3],['weird',.3],['works',3]],
  paperwork:[['clean',.4],['tax',.3],['edu',.3],['univ',5]]
};
/* the buildings each round-three event counts (gevB), in words */
const GEV_BLD={cities:'Cities on the route',farm:'Farm Estates',hospital:'Hospitals',barracks:'Barracks',halls:'Grand Cathedrals and Theatres',works:'Factories and Assembly Plants',univ:'Universities'};
function gevPart(k,w,s,x){
  if(k==='clean')return [`${Math.round(w*100)}% of clean government (100 − corruption ${Math.round(s.corrupt)})`,w*(100-s.corrupt)];
  if(k==='coast')return [x.coast>=1?'A harbour in one of your cities':x.coast>0?'A coastal city (a harbour scores more)':'No coastal city or harbour',w*x.coast];
  if(k==='dev')return [`Buildings in your cities (${x.dev}, at most 20 points)`,Math.min(20,w*x.dev)];
  if(k==='forts')return [`Fortresses and barracks (${x.forts+x.barracks}, at most 15 points)`,Math.min(15,w*(x.forts+x.barracks))];
  if(k==='lawful')return [`${Math.round(w*100)}% of low crime (100 − crime ${Math.round(s.crime)})`,w*(100-s.crime)];
  if(GEV_BLD[k])return [`${GEV_BLD[k]} (${x[k]||0}, ${w} points each, at most 15)`,gevB(x,k,w)];
  return [`${Math.round(w*100)}% of ${STATS[k]?STATS[k].n:k} (${Math.round(s[k]||0)})`,w*(s[k]||0)];
}
/* rows of [words, points] and the total, which is the score shown for the event */
function gevWhy(n,id,e,ev,focus,hostId,tr,home){
  const x=ctxOf(id),p=pol(n),rows=(GEV_PARTS[ev]||[]).map(([k,w])=>gevPart(k,w,n.s,x));
  const g=cabFx(n).games;if(g)rows.push(['Your Minister of Culture and Sport',g]);
  if(GAME_EVENTS[ev].sport&&p.sportsAcademy)rows.push(['Sports academies',8*lawX(n,'sportsAcademy')]);
  if(focus===ev)rows.push(['Training focus on this event',FOCUS_BONUS]);
  const tp=gmTrPts(tr,ev);if(tp)rows.push([`Training sessions (${tp/TRAIN_PTS})`,tp]);
  let sum=Math.max(0,rows.reduce((a,r)=>a+r[1],0));
  if(p.enhancedSport){const es=.1*lawX(n,'enhancedSport');rows.push([`Enhanced Sport (+${lawPct(1+es)}%)`,sum*es]);sum*=1+es;}
  const hp=home!==undefined?home:hostId===id?HOST_BONUS:0;if(hp){rows.push([hp<HOST_BONUS?'Home crowd: you host these Games with an ally':'Home crowd: you host these Games',hp]);sum+=hp;}
  const luck=formOf(id,e,ev);rows.push([luck>=0?'Form on the day (luck)':'Form on the day (bad luck)',luck]);sum+=luck;
  return {rows,total:Math.max(0,sum)};
}
function gevWhyHTML(W,shown,day){
  const f=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(1);
  const drift=shown!=null&&Math.abs(shown-W.total)>=0.1?`<li class="gw-note"><span>Your entry keeps your figures from when it was saved; it catches up when you next act</span><span class="num">${f(shown-W.total)}</span></li>`:'';
  const dy=day?`<li class="gw-note"><span>Still to come: the day itself, revealed when the Games end</span><span class="num">±${day}</span></li>`:'';
  return `<details class="gw"><summary>Why this score</summary><ul>${W.rows.map(([t,v])=>`<li><span>${esc(t)}</span><span class="num">${f(v)}</span></li>`).join('')}${drift}<li class="gw-t"><span>Score</span><span class="num">${(shown!=null?shown:W.total).toFixed(1)}</span></li>${dy}</ul></details>`;
}

/* ── records: the best score ever in each event, who holds the most golds in it, and this nation's best Games ── */
let gamesRecMemo={k:'',v:null};
function gamesRecords(cur){
  const set=new Set();for(const x of allNations())if(!x.npc)for(const q of (x.n.games&&x.n.games.en)||[])if(q.e<cur&&!(typeof gwkWait==='function'&&gwkWait(q.e,'r',Date.now())))set.add(q.e);
  const eds=[...set].sort((a,b)=>a-b);
  const k=cur+'#'+eds.join(',')+'#'+allNations().filter(x=>!x.npc).map(x=>x.id+':'+(((x.n.games&&x.n.games.en)||[]).map(q=>q.e+'.'+q.t).join('.'))).join('|')+(typeof gwkRev==='function'?'#'+gwkRev():'');
  if(gamesRecMemo.k===k)return gamesRecMemo.v;
  const best={},golds={},mine=[],me=myId();
  for(const e of eds){const R=gamesResults(e),m=medalsIn(R,me);if(m.g+m.s+m.b)mine.push({e,m,host:gmHostNm(R.host)});
    for(const ev of R.evs){const top=R.res[ev][0];if(!top)continue;
      if(!best[ev]||top.v>best[ev].v)best[ev]={v:top.v,id:top.p.id,n:top.p.n,e,name:evName(ev,R.host)};
      const G=golds[ev]||(golds[ev]=new Map());const t=G.get(top.p.id)||{id:top.p.id,n:top.p.n,c:0};t.c++;G.set(top.p.id,t);}}
  const champ={};for(const [ev,G] of Object.entries(golds))champ[ev]=[...G.values()].sort((a,b)=>b.c-a.c||(a.id<b.id?-1:1))[0];
  const tot=m=>m.g+m.s+m.b;mine.sort((a,b)=>(b.m.g-a.m.g)||(tot(b.m)-tot(a.m))||(b.m.s-a.m.s)||(a.e-b.e));
  const v={eds:eds.length,best,champ,mine:mine[0]||null};gamesRecMemo={k,v};return v;
}
function gamesRecordsHTML(cur){
  const R=gamesRecords(cur),me=myId(),nm=(id,n)=>id===me?'<b>'+esc(n.name)+'</b>':esc(n.name);
  if(!R.eds)return `<section class="section" id="g-records"><h2 class="h2">Records and Hall of Champions</h2><p class="hint">Records begin once the first Games with players have finished.</p></section>`;
  const rows=GEV_KS.filter(ev=>R.best[ev]).map(ev=>{const b=R.best[ev],c=R.champ[ev];
    return `<tr><th scope="row">${esc(ev==='national'?'National sport':GAME_EVENTS[ev].n)}</th><td class="num">${b.v.toFixed(1)}</td><td>${nm(b.id,b.n)}<span class="hint"> · ${esc(cap1(edName(b.e)))}${ev==='national'?' ('+esc(b.name)+')':''}</span></td><td>${c?nm(c.id,c.n)+` <span class="hint">${c.c} gold${c.c===1?'':'s'}</span>`:''}</td></tr>`;}).join('');
  const my=R.mine?`<p class="gr-mine">Your best Games: <b>${esc(cap1(edName(R.mine.e)))}</b>, hosted by ${esc(R.mine.host)}: ${esc(medalWords(R.mine.m))}.</p>`:`<p class="hint">Your team has not won a medal yet. Its best Games will be kept here.</p>`;
  return `<section class="section" id="g-records"><h2 class="h2">Records and Hall of Champions</h2><p class="hint" style="margin-bottom:10px">From ${R.eds} finished Games.</p>${my}
    <div class="tbl-wrap"><table class="tbl grec"><thead><tr><th>Event</th><th class="num">Record</th><th>Set by</th><th>Most golds</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

/* ── the medal cabinet: keepsakes for medals won (Customise › Display and Titles) ── */
const GAMES_KEEP=[['a-bronze','m',1],['t-sporting','m',5],['a-silver','m',10],['t-golden','g',10],['t-unbeatable','g',25]];
function gamesCabinetHTML(n){
  const items=GAMES_KEEP.map(([id,w,t])=>{const u=UNLOCKS[id],have=gamesCount(n,w),ok=have>=t,kind=u.k==='accent'?'accent colour':'title';
    return `<li class="gcab${ok?' on':''}"><span class="gcab-m ${u.k==='accent'?'gcab-a" data-a="'+id.slice(2):'gcab-t'}" aria-hidden="true"></span><div class="gcab-x"><b>${esc(u.k==='title'?n.name+' '+u.n:u.n)}</b><span class="hint">${esc(cap1(kind))} · ${t} ${typeof g4KeepWord==='function'?g4KeepWord(w,t):(w==='g'?'gold':'medal')+(t===1?'':'s')}</span></div>
      ${ok?`<button class="btn ghost small-btn" data-act="cz-show" data-id="${id}">Use it</button>`:`<span class="gcab-p"><span class="gcab-bar" role="img" aria-label="${have} of ${t}"><i style="width:${Math.round(100*Math.min(1,have/t))}%"></i></span><span class="hint num">${have}/${t}</span></span>`}</li>`;}).join('');
  return `<section class="section" id="g-cabinet"><h2 class="h2">Medal cabinet</h2><p class="hint" style="margin-bottom:10px">Medals earn keepsakes for ${esc(n.name)}: accent colours for your screen and titles after your nation’s name.</p><ul class="gcabs">${items}</ul>${typeof g5CabHTML==='function'?g5CabHTML(n):''}</section>`;
}

/* ── the medal ceremony: opened from last week's results (the bell's notice of them leads to the button) ── */
const gcerKey=e=>'edictum.gcer.'+myId()+'.'+e;
function gcerSeen(e){try{return localStorage.getItem(gcerKey(e))==='1';}catch(x){return false;}}
function gcerMark(e){try{localStorage.setItem(gcerKey(e),'1');}catch(x){}}
function gcerFlag(n){try{return n&&n.flag?flagSVG(n.flag,''):'';}catch(x){return '';}}
function gamesCeremony(e){
  if(!(e>=0)||!S.nation)return;const R=gamesResults(e),me=myId(),m=medalsIn(R,me),entered=entryOf(S.nation,e);
  const step=(r,i)=>r?`<li class="gc-s gc-s${i}"><span class="gc-f">${gcerFlag(r.p.n)}</span><span class="gc-n">${r.p.id===me?'<b>'+esc(r.p.n.name)+'</b>':esc(r.p.n.name)}</span><span class="gc-v num">${r.v.toFixed(1)}</span><span class="gc-b"><span class="medal m${i}">${i+1}</span></span></li>`:'';
  const evs=R.evs.map((ev,k)=>{const rows=R.res[ev];return `<section class="gc-ev" style="--d:${k}"><h3>${esc(evName(ev,R.host))}</h3><ol class="gc-pod">${step(rows[1],1)}${step(rows[0],0)}${step(rows[2],2)}</ol>${typeof g4SpoonHTML==='function'?g4SpoonHTML(R,ev,me):''}</section>`;}).join('');
  const home=!!(entered&&entered.bo&&!gmIsHost(R.host,me));
  const sum=!entered?'Your team did not enter these Games.':home?(entered.bo===2?'Your team stayed home: you were at war with the host.':'Your team stayed home: you boycotted these Games.'):(m.g+m.s+m.b)?`Your team won ${esc(medalWords(m))}.`:'Your team came home without a medal this time.';
  /* the day itself, revealed: what each of the team's events gained or lost on the day, and how it was played */
  let day='';if(entered&&!home&&e>=GAMES_V2){const f=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(1);
    const li=R.evs.map(ev=>{const r=(R.res[ev]||[]).find(q=>q.p.id===me);if(!r)return '';const t=(entered.m&&entered.m[ev])||'';return `<li><span>${esc(evName(ev,R.host))}</span><span class="hint">${esc(GTAC[t].n)}</span><span class="num">${f(r.d||0)}</span></li>`;}).join('');
    if(li)day=`<div class="gc-day" style="--d:${R.evs.length}"><p class="lbl">On the day</p><ul>${li}</ul></div>`;}
  let d=document.getElementById('g-cer');if(d)d.remove();
  d=document.createElement('dialog');d.id='g-cer';d.className='g-cer';d.setAttribute('aria-labelledby','g-cer-h');
  d.innerHTML=`<div class="gc-in"><p class="eyebrow">Medal ceremony · hosted by ${esc(gmHostNm(R.host))}</p><h2 id="g-cer-h" tabindex="-1" autofocus>${esc(cap1(edName(e)))}</h2><div class="gc-evs">${evs}</div>
    <p class="gc-sum${m.g+m.s+m.b?' won':''}" style="--d:${R.evs.length}">${sum}</p>${day}${typeof g4CerHTML==='function'?g4CerHTML(R,e,me,entered,home,R.evs.length+1):''}${typeof g5CerHTML==='function'?g5CerHTML(R,e,me,S.nation,home||!entered,R.evs.length+2):''}<div class="row gc-act"><button class="btn" data-act="g-cer-close">Close</button></div></div>`;
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d||(ev.target.closest&&ev.target.closest('[data-act="g-cer-close"]')))d.close();});
  d.showModal();d.scrollTop=0;try{d.querySelector('#g-cer-h').focus({preventScroll:true});}catch(x){}gcerMark(e);const c=document.getElementById('g-cer-call');if(c)c.classList.add('seen');
}

/* ───────── the Games, round two (2026-11-23) ───────── */
/* The host's mascot: a shape from GM_MASC and a name from GM_NAMES, both chosen from lists (nothing typed, so nothing to
   moderate), kept on the host's bid (ms, mn); without a choice, one by the week and the host. Drawn in the host's
   colours */
const GM_MASC={blob:{n:'Blob'},star:{n:'Star'},ball:{n:'Ball'},drop:{n:'Raindrop'},sun:{n:'Sun'},flame:{n:'Flame'},cloud:{n:'Cloud'},box:{n:'Parcel'},bowl:{n:'Dish'},bear:{n:'Bear'},cat:{n:'Cat'},rabbit:{n:'Rabbit'},owl:{n:'Owl'},medal:{n:'Medal'},trophy:{n:'Trophy'},planet:{n:'Planet'},heart:{n:'Heart'},acorn:{n:'Acorn'},mushroom:{n:'Mushroom'},teapot:{n:'Teapot'},cactus:{n:'Cactus'},stamp:{n:'Rubber Stamp'},pigeon:{n:'Giant Pigeon'},duck:{n:'Concrete Duck'},cabinet:{n:'Filing Cabinet'},pothole:{n:'Pothole'}};
const gmMsOk=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(GM_MASC,k);
const GM_NAMES=['Champ','Momentum','Pip','Dash','Bolt','Medley','Hopper','Laurel','Goldie','Sprint','Ziggy','Pebble','Rally','Tempo','Nimbus','Biscuit','Sunny','Comet','Clover','Noodle','Waffle','Juniper','Zippy','Buttons','Fizz','Bramble','Marbles','Truffle','Jubilee','Scamper','Maple','Hurrah'];
/* the default mascot (no choice on the bid) is drawn from every shape and name from GM_MASC_V (Mon 14 Dec 2026); before
   it from the first nine shapes and sixteen names, as it always was, so no past week's mascot changes */
const GM_MASC_V=49;
const gmMsPool=e=>{const ks=Object.keys(GM_MASC);return e>=GM_MASC_V?ks:ks.slice(0,9);};
const gmMnPool=e=>e>=GM_MASC_V?GM_NAMES:GM_NAMES.slice(0,16);
const GM_MEDAL_SVG='<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M8.5 0h3l1 6-2.6.8zM15.5 0h-3l-1 6 2.6.8z" fill="#C0392B"/><circle cx="12" cy="10" r="5.2" fill="#E4B83C" stroke="#A5821F" stroke-width=".8"/><path d="M12 7.3l.8 1.7 1.9.2-1.4 1.3.4 1.9-1.7-1-1.7 1 .4-1.9-1.4-1.3 1.9-.2z" fill="#FFF3C4"/></svg>';
/* normalising a record's training and tactics: known events only, at most TRAIN_MAX sessions in all */
function gmTrClean(v){if(!v||typeof v!=='object')return null;const o={};let left=TRAIN_MAX;for(const k of Object.keys(v).filter(gmEvOk)){const c=Math.min(left,Math.max(0,Math.floor(+v[k]||0)));if(c>0){o[k]=c;left-=c;}}return Object.keys(o).length?o:null;}
function gmTacClean(v){if(!v||typeof v!=='object')return null;const o={};for(const k of Object.keys(GAME_EVENTS))if(v[k]==='s'||v[k]==='b')o[k]=v[k];return Object.keys(o).length?o:null;}
function gmDish(n){return typeof (n&&n.dish)==='string'&&n.dish.trim()?n.dish.trim().slice(0,40):'fish stew';}
/* week e's mascot; b: the bid to read (else the winning bid, when a player hosts) */
function gmMascOf(e,host,b){
  const ks=gmMsPool(e),nms=gmMnPool(e),h=hash(String(host&&host.id||'')+':masc:'+e);
  if(b===undefined&&host&&host.player){const w=gamesBids(e).find(q=>q.id===host.id);b=w||null;}
  const k=b&&gmMsOk(b.ms)?b.ms:ks[h%ks.length],nm=b&&GM_NAMES.includes(b.mn)?b.mn:nms[Math.floor(h/ks.length)%nms.length];
  return {k,nm,label:k==='bowl'?`${nm}, a bowl of ${gmDish(host&&host.n)}`:`${nm} the ${GM_MASC[k].n}`};
}
/* the host's colours: its map colour and the first other colour of its flag */
function gmCols(n){let a='#57A6DE';try{a=nationColor(n)||a;}catch(x){}let b='';for(const c of (n&&n.flag&&Array.isArray(n.flag.c))?n.flag.c:[]){const v=safeColor(c,'');if(v&&v!==String(a).toUpperCase()){b=v;break;}}return [a,b||'#F2C94C'];}
function gmStar(cx,cy,r){let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.5:r;p+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1);}return p+'Z';}
function gmMascotSVG(k,c1,c2,label){
  const ink='#1D2430',ln=`stroke="${ink}" stroke-opacity=".3" stroke-width="2.2" stroke-linejoin="round"`;let b='',fy=50,mo=1;
  if(k==='star'){b=`<path d="${gmStar(50,54,46)}" fill="${c1}" stroke="${c1}" stroke-width="10" stroke-linejoin="round"/>`;fy=56;}
  else if(k==='ball'){b=`<circle cx="50" cy="52" r="40" fill="${c1}" ${ln}/><path d="M22 24Q38 52 22 80M78 24Q62 52 78 80" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>`;fy=48;}
  else if(k==='drop'){b=`<path d="M50 6C50 6 86 46 86 63A36 36 0 0 1 14 63C14 46 50 6 50 6Z" fill="${c1}" ${ln}/><path d="M30 58Q30 46 38 38" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`;fy=60;}
  else if(k==='sun'){let r='';for(let i=0;i<12;i++){const a=i*Math.PI/6,p=(d,t)=>(50+d*Math.cos(a+t)).toFixed(1)+' '+(52+d*Math.sin(a+t)).toFixed(1);r+=`M${p(31,-.17)}L${p(47,0)}L${p(31,.17)}Z`;}b=`<path d="${r}" fill="${c2}"/><circle cx="50" cy="52" r="32" fill="${c1}" ${ln}/>`;fy=48;}
  else if(k==='flame'){b=`<path d="M50 4C58 24 82 34 82 62A32 32 0 0 1 18 62C18 46 30 38 35 24C39 35 45 38 47 40C50 30 47 16 50 4Z" fill="${c1}" ${ln}/><path d="M50 46C56 56 66 62 66 74A16 16 0 0 1 34 74C34 64 44 58 50 46Z" fill="${c2}" opacity=".85"/>`;fy=60;}
  else if(k==='cloud'){b=`<path d="M26 82A20 20 0 0 1 22 43A24 24 0 0 1 68 30A22 22 0 0 1 80 82Z" fill="${c1}" ${ln}/>`;fy=56;}
  else if(k==='box'){b=`<rect x="14" y="24" width="72" height="66" rx="10" fill="${c1}" ${ln}/><rect x="45" y="24" width="10" height="66" fill="${c2}"/><path d="M50 24C40 8 26 14 34 24ZM50 24C60 8 74 14 66 24Z" fill="${c2}" ${ln}/>`;fy=54;}
  else if(k==='bowl'){b=`<path d="M16 52C18 26 82 26 84 52Z" fill="${c2}" ${ln}/><circle cx="36" cy="40" r="3" fill="#fff" opacity=".6"/><circle cx="58" cy="36" r="2.5" fill="#fff" opacity=".6"/><path d="M8 50H92C92 76 74 92 50 92C26 92 8 76 8 50Z" fill="${c1}" ${ln}/>`;fy=66;}
  else if(k==='bear'){b=`<circle cx="23" cy="26" r="14" fill="${c1}" ${ln}/><circle cx="77" cy="26" r="14" fill="${c1}" ${ln}/><circle cx="23" cy="26" r="7" fill="${c2}"/><circle cx="77" cy="26" r="7" fill="${c2}"/><circle cx="50" cy="56" r="38" fill="${c1}" ${ln}/><ellipse cx="50" cy="70" rx="15" ry="11" fill="#fff" opacity=".35"/><ellipse cx="50" cy="62" rx="4.5" ry="3" fill="${ink}"/>`;fy=52;}
  else if(k==='cat'){b=`<path d="M14 44L20 6L46 28Z" fill="${c1}" ${ln}/><path d="M86 44L80 6L54 28Z" fill="${c1}" ${ln}/><path d="M21 34L24 16L37 28Z" fill="${c2}"/><path d="M79 34L76 16L63 28Z" fill="${c2}"/><ellipse cx="50" cy="58" rx="40" ry="35" fill="${c1}" ${ln}/><path d="M20 64L4 60M20 69L4 72M80 64L96 60M80 69L96 72" stroke="${ink}" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/><path d="M46 62.5H54L50 66.5Z" fill="${c2}"/>`;fy=54;}
  else if(k==='rabbit'){b=`<ellipse cx="35" cy="26" rx="10" ry="24" transform="rotate(-10 35 26)" fill="${c1}" ${ln}/><ellipse cx="65" cy="26" rx="10" ry="24" transform="rotate(10 65 26)" fill="${c1}" ${ln}/><ellipse cx="35" cy="28" rx="4.5" ry="16" transform="rotate(-10 35 28)" fill="${c2}"/><ellipse cx="65" cy="28" rx="4.5" ry="16" transform="rotate(10 65 28)" fill="${c2}"/><circle cx="50" cy="64" r="32" fill="${c1}" ${ln}/><path d="M46 68H54L50 71.5Z" fill="#FF9AA2"/>`;fy=60;}
  else if(k==='owl'){b=`<path d="M22 30L18 4L40 20ZM78 30L82 4L60 20Z" fill="${c1}" ${ln}/><ellipse cx="50" cy="56" rx="38" ry="40" fill="${c1}" ${ln}/><path d="M14 52C4 64 8 82 22 88C18 76 18 64 14 52ZM86 52C96 64 92 82 78 88C82 76 82 64 86 52Z" fill="${c2}" ${ln}/><circle cx="37" cy="46" r="12" fill="${c2}"/><circle cx="63" cy="46" r="12" fill="${c2}"/><ellipse cx="50" cy="80" rx="18" ry="11" fill="#fff" opacity=".3"/><path d="M42 78l4 4 4-4 4 4 4-4" fill="none" stroke="${ink}" stroke-opacity=".3" stroke-width="2" stroke-linejoin="round"/>`;fy=46;}
  else if(k==='medal'){b=`<path d="M26 0H44L56 34L42 40Z" fill="${c2}" ${ln}/><path d="M74 0H56L44 34L58 40Z" fill="${c2}" ${ln}/><path d="M74 0H56L44 34L58 40Z" fill="${ink}" opacity=".15"/><circle cx="50" cy="62" r="34" fill="${c1}" ${ln}/><circle cx="50" cy="62" r="30.5" fill="none" stroke="${c2}" stroke-width="2.5" stroke-opacity=".8"/>`;fy=58;}
  else if(k==='trophy'){b=`<path d="M20 20C4 20 4 46 24 48M80 20C96 20 96 46 76 48" fill="none" stroke="${c2}" stroke-width="6" stroke-linecap="round"/><rect x="43" y="66" width="14" height="14" fill="${c2}" ${ln}/><rect x="28" y="78" width="44" height="14" rx="4" fill="${c2}" ${ln}/><path d="M14 10H86C86 50 72 72 50 72C28 72 14 50 14 10Z" fill="${c1}" ${ln}/><rect x="12" y="7" width="76" height="7" rx="3" fill="${c2}" ${ln}/>`;fy=34;}
  else if(k==='planet'){const rg=w=>`<path d="M2 72A48 11 0 0 ${w} 98 72" fill="none" stroke="${c2}" stroke-width="6" transform="rotate(-8 50 72)"/>`;b=`${rg(1)}<circle cx="50" cy="50" r="34" fill="${c1}" ${ln}/><circle cx="62" cy="25" r="4.5" fill="#fff" opacity=".2"/><circle cx="77" cy="37" r="3" fill="#fff" opacity=".2"/>${rg(0)}`;fy=44;}
  else if(k==='heart'){b=`<path d="M50 92C20 72 6 56 6 36C6 20 18 10 31 10C40 10 46 15 50 23C54 15 60 10 69 10C82 10 94 20 94 36C94 56 80 72 50 92Z" fill="${c1}" ${ln}/><path d="M18 30C18 24 23 19 29 19" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>`;fy=44;}
  else if(k==='acorn'){b=`<path d="M16 42C16 78 36 96 50 96C64 96 84 78 84 42Z" fill="${c1}" ${ln}/><path d="M50 24C50 15 53 10 58 6" fill="none" stroke="#8A5A2B" stroke-width="4" stroke-linecap="round"/><path d="M10 46C10 18 90 18 90 46C90 50 10 50 10 46Z" fill="${c2}" ${ln}/><path d="M22 40L32 30M36 42L48 28M52 42L64 28M68 42L78 32" stroke="${ink}" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>`;fy=62;}
  else if(k==='mushroom'){b=`<path d="M24 46H76C78 66 82 84 72 94H28C18 84 22 66 24 46Z" fill="#F4E9D8" ${ln}/><path d="M4 52C4 22 26 6 50 6C74 6 96 22 96 52C96 56 4 56 4 52Z" fill="${c1}" ${ln}/><circle cx="28" cy="30" r="7" fill="${c2}"/><circle cx="54" cy="18" r="5.5" fill="${c2}"/><circle cx="74" cy="34" r="7.5" fill="${c2}"/><circle cx="46" cy="40" r="4.5" fill="${c2}"/>`;fy=68;}
  else if(k==='teapot'){b=`<path d="M20 50C4 48 2 74 22 76" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/><path d="M78 64C90 60 92 46 97 38L91 35C87 44 85 50 76 52Z" fill="${c1}" ${ln}/><ellipse cx="50" cy="62" rx="35" ry="30" fill="${c1}" ${ln}/><ellipse cx="50" cy="33" rx="21" ry="6.5" fill="${c2}" ${ln}/><circle cx="50" cy="24" r="5.5" fill="${c2}" ${ln}/>`;fy=60;}
  else if(k==='cactus'){const arm='M24 64H12V40M76 54H88V30';b=`<path d="${arm}" fill="none" stroke="${ink}" stroke-opacity=".3" stroke-width="17.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${arm}" fill="none" stroke="${c1}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><rect x="22" y="14" width="56" height="84" rx="28" fill="${c1}" ${ln}/><path d="M36 26V34M64 26V34M50 18V24M30 82V88M70 82V88M50 86V92" stroke="${ink}" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/><circle cx="44" cy="12" r="5" fill="${c2}"/><circle cx="56" cy="12" r="5" fill="${c2}"/><circle cx="50" cy="7" r="5" fill="${c2}"/><circle cx="50" cy="16" r="5" fill="${c2}"/><circle cx="50" cy="11.5" r="3" fill="#FFF3C4"/>`;fy=52;}
  else if(k==='stamp'){const ik='#B3261E';b=`<circle cx="50" cy="13" r="10.5" fill="${c2}" ${ln}/><path d="M43 21H57L61 35H39Z" fill="${c2}" ${ln}/><rect x="14" y="33" width="72" height="48" rx="8" fill="${c1}" ${ln}/><rect x="10" y="80" width="80" height="11" rx="3" fill="${ik}" ${ln}/><circle cx="6" cy="93" r="3" fill="${ik}"/><circle cx="13" cy="97.5" r="1.8" fill="${ik}"/><circle cx="94" cy="91" r="2.6" fill="${ik}"/><circle cx="87" cy="97" r="2" fill="${ik}"/><path d="M3 76L8 79M97 74L92 78" stroke="${ink}" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`;fy=55;}
  else if(k==='pigeon'){b=`<path d="M16 70L2 88L24 84Z" fill="${c1}" ${ln}/><path d="M38 90L34 98M38 90L38 98M38 90L42 98M62 90L58 98M62 90L62 98M62 90L66 98" stroke="#E58A8A" stroke-width="3" stroke-linecap="round"/><ellipse cx="50" cy="56" rx="38" ry="37" fill="${c1}" ${ln}/><path d="M15 64Q50 86 85 64Q85 74 80 79Q50 96 20 79Q15 74 15 64Z" fill="${c2}" opacity=".85"/><path d="M67 60C84 62 87 78 74 87C78 77 76 69 67 60Z" fill="${ink}" opacity=".14"/><path d="M52 61L73 57L75 66L54 70Z" fill="#E2B66B" stroke="#A8772F" stroke-width="1.5" stroke-linejoin="round"/><path d="M44 56Q50 51 56 56L50 68Z" fill="#4A4A52" ${ln}/><ellipse cx="50" cy="55" rx="5" ry="2.6" fill="#EDEDED"/>`;fy=44;mo=0;}
  else if(k==='duck'){const cc='#A9AEB4',cd='#8C9198';b=`<path d="M86 76L99 62L93 84Z" fill="${cc}" ${ln}/><ellipse cx="54" cy="81" rx="42" ry="15" fill="${cc}" ${ln}/><circle cx="50" cy="42" r="31" fill="${cc}" ${ln}/><circle cx="30" cy="27" r="1.6" fill="${cd}"/><circle cx="64" cy="20" r="1.4" fill="${cd}"/><circle cx="78" cy="88" r="1.6" fill="${cd}"/><circle cx="34" cy="90" r="1.4" fill="${cd}"/><circle cx="66" cy="31" r="1.2" fill="${cd}"/><path d="M71 22L65 30L69 36M22 85L31 81L35 87M58 76L62 82" fill="none" stroke="${ink}" stroke-opacity=".4" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="50" cy="56" rx="17" ry="6.5" fill="${cd}" ${ln}/><circle cx="45" cy="54.5" r="1.2" fill="${ink}" opacity=".5"/><circle cx="55" cy="54.5" r="1.2" fill="${ink}" opacity=".5"/><path d="M50 73L36 65V81ZM50 73L64 65V81Z" fill="${c1}" ${ln}/><circle cx="50" cy="73" r="4" fill="${c2}" ${ln}/>`;fy=40;mo=0;}
  else if(k==='cabinet'){b=`<rect x="16" y="32" width="68" height="64" rx="6" fill="${c1}" ${ln}/><rect x="26" y="3" width="22" height="22" rx="1" transform="rotate(-9 37 14)" fill="#fff" stroke="${ink}" stroke-opacity=".3"/><rect x="47" y="1" width="24" height="23" rx="1" transform="rotate(7 59 12)" fill="#FBF6E9" stroke="${ink}" stroke-opacity=".3"/><path d="M51 7H66M51 11H64M51 15H67" stroke="${ink}" stroke-opacity=".25" stroke-width="1.4" transform="rotate(7 59 12)"/><path d="M80 40L97 46L91 61L76 54Z" fill="#fff" stroke="${ink}" stroke-opacity=".3"/><rect x="10" y="13" width="80" height="22" rx="4" fill="${c1}" ${ln}/><rect x="10" y="13" width="80" height="22" rx="4" fill="#fff" opacity=".12"/><rect x="42" y="21" width="16" height="5" rx="2" fill="${c2}"/><rect x="16" y="35" width="68" height="4" fill="${ink}" opacity=".15"/><rect x="42" y="77" width="16" height="6" rx="1" fill="#fff" opacity=".8"/><rect x="40" y="86" width="20" height="5" rx="2" fill="${c2}"/>`;fy=52;}
  else if(k==='pothole'){b=`<rect x="6" y="22" width="88" height="72" rx="16" fill="#5B616B" ${ln}/><rect x="14" y="84" width="14" height="4" rx="1" fill="${c2}"/><rect x="43" y="84" width="14" height="4" rx="1" fill="${c2}"/><rect x="72" y="84" width="14" height="4" rx="1" fill="${c2}"/><path d="M30 60L18 56L12 60M70 64L82 68L88 63M47 77L45 83" fill="none" stroke="#2A2E35" stroke-width="1.8" stroke-linejoin="round"/><path d="M30 60C32 50 46 48 56 50C68 52 72 58 70 66C68 74 52 78 40 75C32 73 28 67 30 60Z" fill="#16191E" stroke="#3A3F47" stroke-width="2"/><ellipse cx="50" cy="69" rx="11" ry="3" fill="#3E6E9E" opacity=".75"/><path d="M24 70l3-3 3 2-1 3ZM74 54l3-2 2 3-3 1Z" fill="#7A808A"/><path d="M50 1L61 22H39Z" fill="${c1}" ${ln}/><path d="M45.6 9.5H54.4L56.6 14H43.4Z" fill="#fff"/><rect x="33" y="20" width="34" height="5" rx="2" fill="${c1}" ${ln}/>`;fy=40;mo=0;}
  else{b=`<path d="M52 10C75 8 92 28 90 52C88 77 71 92 48 91C25 90 8 73 10 49C12 27 29 12 52 10Z" fill="${c1}" ${ln}/><path d="M28 28C34 21 43 18 50 18" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>`;fy=48;}
  const eye=x=>`<ellipse cx="${x}" cy="${fy}" rx="6.5" ry="7.5" fill="#fff" ${ln}/><circle cx="${x+1}" cy="${fy+1}" r="3.8" fill="${ink}"/><circle cx="${x+2.4}" cy="${fy-1.2}" r="1.3" fill="#fff"/>`;
  const face=eye(37)+eye(63)+(mo?`<path d="M40 ${fy+12}Q50 ${fy+21} 60 ${fy+12}" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`:'')+`<circle cx="27" cy="${fy+11}" r="4.2" fill="#FF7A7A" opacity=".45"/><circle cx="73" cy="${fy+11}" r="4.2" fill="#FF7A7A" opacity=".45"/>`;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(label)}">${b}${face}</svg>`;
}
/* the opening ceremony that heads the Games page all week: the host's flag, motto and mascot; the host changes the mascot here */
function gmOpeningHTML(e,host){
  if(!host||!host.n)return '';
  const hn=host.n,cn=host.co&&host.co.n,mine=host.id===myId(),M=gmMascOf(e,host),[c1,c2]=gmCols(hn),motto=typeof hn.motto==='string'?hn.motto.trim().slice(0,90):'';
  let fl='';try{fl=flagSVG(hn.flag,'Flag of '+hn.name);}catch(x){}
  const myb=mine&&!OBS?c3MyBid(S.nation,e):null;
  return `<section class="gm-open" aria-labelledby="gm-open-h"><div class="gm-fl${cn?' g5-fl2':''}">${fl}${cn?gcerFlag(cn):''}</div>
    <div class="gm-ox"><p class="eyebrow">Opening ceremony</p><h2 class="gm-ot" id="gm-open-h">${esc(cap1(edName(e)))} open in ${esc(hn.capital)}</h2>
      <p class="muted">Hosted by ${mine?'<b>'+esc(hn.name)+'</b> (you)':esc(hn.name)}${host.co&&host.co.n?` together with ${host.co.id===myId()?'<b>'+esc(host.co.n.name)+'</b> (you)':esc(host.co.n.name)}`:''}${motto?`, under the motto <q class="gm-motto">${esc(motto)}</q>`:''}.</p></div>
    <figure class="gm-masc">${gmMascotSVG(M.k,c1,c2,M.label)}<figcaption><b>${esc(M.label)}</b><span class="hint">Official mascot</span></figcaption></figure>
    ${myb?`<div class="gm-host">${gmPickHTML(e,myb,host)}</div>`:''}</section>`;
}
function gmPickHTML(e,b,host){
  const M=gmMascOf(e,host,b),[c1,c2]=gmCols(host&&host.n);
  return `<div class="gm-pick" role="group" aria-label="Your Games mascot"><div class="field"><label for="gm-ms-${e}">Mascot</label><select class="input" id="gm-ms-${e}" data-gm="ms" data-e="${e}">${Object.keys(GM_MASC).sort((x,y)=>GM_MASC[x].n.localeCompare(GM_MASC[y].n)).map(k=>`<option value="${k}"${k===M.k?' selected':''}>${esc(GM_MASC[k].n)}</option>`).join('')}</select></div>
    <div class="field"><label for="gm-mn-${e}">Name</label><select class="input" id="gm-mn-${e}" data-gm="mn" data-e="${e}">${[...GM_NAMES].sort().map(v=>`<option value="${v}"${v===M.nm?' selected':''}>${v}</option>`).join('')}</select></div>
    <span class="gm-pv" aria-hidden="true">${gmMascotSVG(M.k,c1,c2,M.label)}</span><p class="hint">${esc(M.label)}. Everyone in ${esc(REG.the||REGION)} sees it at the opening ceremony.</p></div>`;
}
/* one event's training and tactics */
function gmEvTools(e,ev,en,st,used,v2){
  const k=(en&&en.tr&&en.tr[ev])||0,left=TRAIN_MAX-used,cost=gmTrCost(ev,used),miss=lacking(cost,st),tac=(en&&en.m&&en.m[ev])||'';
  const tr=`<span class="gev-tr">${left>0?`<button class="btn ghost small-btn" data-act="g-train" data-ev="${ev}"${miss.length?' disabled':''} title="${esc(cap1(TRAIN_WHAT[ev]||'training'))}">Train +${TRAIN_PTS} · ${esc(costText(cost))}</button>`:''}${k?`<span class="chip">Trained ×${k}</span>`:''}${left>0&&miss.length?`<span class="hint">Need ${esc(list(miss))} more</span>`:''}</span>`;
  const seg=v2?`<span class="gev-tac"><span class="lbl" id="gtac-${ev}">On the day</span><span class="seg" role="group" aria-labelledby="gtac-${ev}">${['s','','b'].map(t=>`<button type="button" class="seg-b${tac===t?' on':''}" data-act="g-tac" data-ev="${ev}" data-t="${t}" aria-pressed="${tac===t}" title="${esc(cap1(GTAC[t].h))}">${esc(GTAC[t].n)} ±${GTAC[t].d}</button>`).join('')}</span></span>`:'';
  return `<div class="gev-x">${tr}${seg}</div>`;
}
/* staying home: at war with the host, or a boycott */
function gmBoyHTML(e,host,en){
  if(!host||!host.n||gmIsHost(host,myId()))return '';
  const H=esc(gmHostNm(host)),C=esc(host.n.capital),npc=NPC_SET.has(host.id);
  if(en&&en.bo===2)return `<div class="war-box calm gm-boy"><p><b>Your team is staying home.</b> You are at war with ${host.co&&host.co.n?esc(atWar(myId(),host.id)?host.n.name:host.co.n.name):H}, so your athletes will not travel to ${C}. They go again if there is peace before these Games end.</p></div>`;
  if(en&&en.bo===1)return `<div class="war-box calm gm-boy"><p><b>You are boycotting these Games.</b> Your team stays home: no events and no medals this week. Every nation that stays away costs ${H} part of the tourism hosting brings.</p><div class="row"><button class="btn ghost" data-act="g-unboy">Send the team after all</button></div></div>`;
  if(S.gmBoyAsk)return `<div class="war-box calm gm-boy" role="group" aria-labelledby="gm-boy-h"><p id="gm-boy-h"><b>Boycott ${esc(edName(e))} in ${C}?</b> Your team stays home this week: it competes in nothing and wins no medals. Each nation that stays away costs the host 1 tourism of what hosting brings (up to ${BOY_TOUR}), and the whole region hears of it.${npc?` ${H} will think less of you (−${BOY_GW} goodwill).`:''} You can change your mind until the Games end.</p><div class="row"><button class="btn danger" data-act="g-boy">Boycott the Games</button><button class="btn ghost" data-act="g-boy-no">Keep competing</button></div></div>`;
  return `<p class="gm-boy-l"><button type="button" class="linkish small" data-act="g-boy-ask">Boycott these Games…</button></p>`;
}
/* the host's pick: swap one of next week's drawn events (four, five from GAMES_V3) for another, set on the bid */
function gmSwapHTML(e1,b){
  const d=edDrawn(e1),p0=gmSwapParse(b.sw),cur=gmSwapFits(e1,p0)?p0:null,ins=gmPool(e1).filter(k=>!d.includes(k));
  return `<div class="gm-swap" role="group" aria-labelledby="gm-sw-h"><p class="lbl" id="gm-sw-h">If you win: swap one event</p>
    <div class="row gm-sw-row"><div class="field"><label for="gm-sw-o">Drop</label><select class="input" id="gm-sw-o"><option value="">Choose…</option>${d.slice(1).map(k=>`<option value="${k}"${cur&&cur[0]===k?' selected':''}>${esc(GAME_EVENTS[k].n)}</option>`).join('')}</select></div>
    <div class="field"><label for="gm-sw-i">Hold instead</label><select class="input" id="gm-sw-i"><option value="">Choose…</option>${ins.map(k=>`<option value="${k}"${cur&&cur[1]===k?' selected':''}>${esc(GAME_EVENTS[k].n)}</option>`).join('')}</select></div>
    <button type="button" class="btn ghost small-btn" data-act="g-swap">${cur?'Change the swap':'Set the swap'}</button>${cur?`<button type="button" class="linkish small" data-act="g-swap-clear">Keep the draw</button>`:''}</div>
    <p class="hint">${cur?`If you win, your Games hold the ${esc(GAME_EVENTS[cur[1]].n)} in place of the ${esc(GAME_EVENTS[cur[0]].n)}.`:'Pick an event your nation is strong in. Every bidder can see the swap you ask for.'} It is settled when this week’s Games end.</p></div>`;
}
/* the actions */
function gmTrain(ev){
  const now=Date.now(),e=edOf(now),n0=S.nation;if(e<0||!gmEvOk(ev)||!edEvents(e).includes(ev))return;
  const cur=entryOf(n0,e);if(cur&&cur.bo&&gamesHost(e).id!==myId()){S.gamesMsg='Your team is staying home this week.';render();return;}
  const used=gmTrUsed(cur&&cur.tr);if(used>=TRAIN_MAX){S.gamesMsg=`Your team has trained ${TRAIN_MAX} times this week, the most it can.`;render();return;}
  const cost=gmTrCost(ev,used),st=stockNow(n0,now),miss=lacking(cost,st);
  if(miss.length){S.gamesMsg='This session costs '+costText(cost)+'. You need '+list(miss)+' more.';render();return;}
  const n=clone(n0);gamesEnter(n,now);const en=entryOf(n,e);
  for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  en.tr=Object.assign({},en.tr||{});en.tr[ev]=(en.tr[ev]||0)+1;en.sc=baseScores(n,myId(),en.f||null,en.tr);
  commit(n);S.gamesMsg='';render();
  const f=document.querySelector(`#main [data-act="g-train"][data-ev="${ev}"]`)||document.querySelector(`#main [data-act="g-focus"][data-ev="${ev}"]`);if(f)try{f.focus({preventScroll:true});}catch(x){}
  toast(`A training session for the ${evName(ev,gamesHost(e))}: ${TRAIN_WHAT[ev]||'training'}, +${TRAIN_PTS} points this week.`);
}
function gmSetTac(ev,t){
  const now=Date.now(),e=edOf(now);if(e<GAMES_V2||!(t===''||t==='s'||t==='b')||!gmEvOk(ev)||!edEvents(e).includes(ev))return;
  const n=clone(S.nation);gamesEnter(n,now);const en=entryOf(n,e);if(en.bo&&!gmIsHost(gamesHost(e),myId()))return;
  const m=Object.assign({},en.m||{});if(t)m[ev]=t;else delete m[ev];if(Object.keys(m).length)en.m=m;else delete en.m;
  commit(n);render();
  const f=document.querySelector(`#main [data-act="g-tac"][data-ev="${ev}"][data-t="${t}"]`);if(f)try{f.focus({preventScroll:true});}catch(x){}
}
function gmBoycott(on){
  const now=Date.now(),e=edOf(now),host=gamesHost(e),id=myId();if(e<0||!host||!host.n||gmIsHost(host,id))return;
  const n=clone(S.nation);gamesEnter(n,now);const en=entryOf(n,e);
  if(on){if(en.bo)return;en.bo=1;en.bt=now;
    if(NPC_SET.has(host.id)&&!en.bg){n.gw={...(n.gw||{})};n.gw[host.id]=clamp((n.gw[host.id]||0)-BOY_GW,-GW_MAX,GW_MAX);en.bg=1;}}
  else{if(en.bo!==1)return;delete en.bo;delete en.bt;}
  commit(n);S.gmBoyAsk=false;render();
  const f=document.querySelector(on?'#main [data-act="g-unboy"]':'#main [data-act="g-boy-ask"]');if(f)try{f.focus({preventScroll:true});}catch(x){}
  toast(on?`${n.name} is boycotting ${edName(e)}. The region will hear of it.`:`Your team is going to ${edName(e)} in ${host.n.capital} after all.`);
}
function gmSetSwap(clear){
  const now=Date.now(),e1=edOf(now)+1,n0=S.nation;if(!c3MyBid(n0,e1))return;
  let sw='';
  if(!clear){const o=(document.getElementById('gm-sw-o')||{}).value||'',i=(document.getElementById('gm-sw-i')||{}).value||'',d=edDrawn(e1);
    if(!o||!i){S.gamesMsg='Choose the event to drop and the one to hold instead.';render();return;}
    if(!d.includes(o)||d.includes(i)||!gmSwapFits(e1,gmSwapParse(o+'>'+i)))return;sw=o+'>'+i;}
  const n=clone(n0),b=c3MyBid(n,e1);if(sw){b.sw=sw;b.st=now;}else{delete b.sw;delete b.st;}
  commit(n);S.gamesMsg='';render();
  const f=document.querySelector('#main [data-act="g-swap"]');if(f)try{f.focus({preventScroll:true});}catch(x){}
  const p=gmSwapParse(sw);toast(p?`If you win, your Games hold the ${GAME_EVENTS[p[1]].n} in place of the ${GAME_EVENTS[p[0]].n}.`:'Your Games would keep the draw as it is.');
}
function gmSetMascot(e,k,v){
  const cur=edOf(Date.now());if(e!==cur&&e!==cur+1)return;if(e===cur&&gamesHost(e).id!==myId())return;
  if(k==='ms'?!gmMsOk(v):k==='mn'?!GM_NAMES.includes(v):true)return;
  const n0=S.nation,b0=c3MyBid(n0,e);if(!b0)return;
  const M=gmMascOf(e,{player:true,id:myId(),n:n0},b0),n=clone(n0),b=c3MyBid(n,e);b.ms=M.k;b.mn=M.nm;b[k]=v;
  commit(n);render();
}
document.addEventListener('click',ev=>{
  const b=ev.target&&ev.target.closest&&ev.target.closest('[data-act]');if(!b||!S.nation||OBS)return;const a=b.dataset.act;
  if(a==='g-train'){gmTrain(b.dataset.ev);return;}
  if(a==='g-tac'){gmSetTac(b.dataset.ev,b.dataset.t||'');return;}
  if(a==='g-boy-ask'){S.gmBoyAsk=true;render();const f=document.querySelector('#main [data-act="g-boy"]');if(f)try{f.focus({preventScroll:true});}catch(x){}return;}
  if(a==='g-boy-no'){S.gmBoyAsk=false;render();const f=document.querySelector('#main [data-act="g-boy-ask"]');if(f)try{f.focus({preventScroll:true});}catch(x){}return;}
  if(a==='g-boy'){gmBoycott(true);return;}
  if(a==='g-unboy'){gmBoycott(false);return;}
  if(a==='g-swap'){gmSetSwap(false);return;}
  if(a==='g-swap-clear'){gmSetSwap(true);return;}
});
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.gm||!S.nation||OBS)return;const id=t.id;gmSetMascot(+t.dataset.e,t.dataset.gm,t.value);const s=id&&document.getElementById(id);if(s)try{s.focus({preventScroll:true});}catch(x){}});

/* ── the Games in the region's chat: drawn by each game from the records, so nothing is written and every reader sees
   the same lines: each week's opening ceremony, the results (the gold medallists only once the reader has watched the
   ceremony, or when their team was not there), records broken, and boycotts. Region tab only ── */
let gmChatMemo={k:'',v:[]},gmRecMemo=new Map();
function gmChatLines(now){
  const e=edOf(now);if(e<0)return [];
  const k=e+'#'+Math.floor(now/60000)+'#'+dspSig()+(typeof gwkRev==='function'?'#'+gwkRev():'');if(gmChatMemo.k===k)return gmChatMemo.v;
  const out=[];
  for(const q of [e-1,e]){if(q<0)continue;const t0=edStart(q),h=gamesHost(q);
    out.push({id:'gm-open-'+q,t:t0+1000,sys:'games',gk:'open',e:q});
    for(const x of allNations()){if(x.npc||gmIsHost(h,x.id))continue;const en=entryOf(x.n,q);if(en&&en.bo&&en.bt)out.push({id:'gm-boy-'+q+'-'+x.id,t:Math.max(t0+2000,en.bt),sys:'games',gk:'boy',e:q,a:x.id,bo:en.bo});}}
  if(e>=1&&!(typeof gwkWait==='function'&&gwkWait(e-1,'r',now)))out.push({id:'gm-res-'+(e-1),t:edStart(e),sys:'games',gk:'res',e:e-1});
  /* cheers and tricks found out (the Games, round four) */
  if(typeof g4ChatLines==='function')try{g4ChatLines(e,out);}catch(x){}
  const v=out.filter(m=>m.t<=now&&now-m.t<8*DAY).sort((a,b)=>a.t-b.t);gmChatMemo={k,v};return v;
}
function gmChatMix(list){
  try{if(!Array.isArray(list)||!S.nation)return list;const L=gmChatLines(Date.now());if(!L.length)return list;
    /* a full window of lines (RGC_SHOW) reaches back only so far: nothing of ours goes above its first line */
    const floor=list.length>=RGC_SHOW&&list[0]?list[0].t:0,out=list.filter(m=>!(m&&m.sys==='games'));
    for(const m of L){if(m.t<floor)continue;const i=out.findIndex(x=>x&&x.t>m.t);out.splice(i<0?out.length:i,0,m);}
    return out;}catch(x){return list;}
}
/* the events whose best score ever fell at edition e: [{ev, name, id, n, v, old}] */
function gmRecordsBroken(e){
  const k=e+'#'+Math.floor(Date.now()/600000),c=gmRecMemo.get(e);if(c&&c.k===k)return c.v;let v=[];
  try{const R=gamesResults(e);if(R.parts.some(p=>!p.npc)){const B=gamesRecords(e).best;
    for(const ev of R.evs){const top=(R.res[ev]||[])[0],b=B[ev];if(top&&b&&top.v>b.v)v.push({ev,name:evName(ev,R.host),id:top.p.id,n:top.p.n.name,v:top.v,old:b.v});}}}catch(x){v=[];}
  gmRecMemo.set(e,{k,v});if(gmRecMemo.size>6)gmRecMemo.delete(gmRecMemo.keys().next().value);return v;
}
function gmChatLine(m){
  const host=gamesHost(m.e),hn=host&&host.n,when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`,me=myId();
  const who=(id,nm)=>id===me?`<b>${esc(nm)}</b>`:`<button type="button" class="linkish rgc-nm" data-act="visit" data-id="${esc(id)}">${esc(nm)}</button>`;
  let lab='The Games',fl='',x='';
  if(m.gk==='open'){if(!hn)return '';const M=gmMascOf(m.e,host),[c1,c2]=gmCols(hn);lab='The Games · Opening ceremony';fl=gmMascotSVG(M.k,c1,c2,M.label);
    x=`${esc(cap1(edName(m.e)))} open in <b>${esc(hn.capital)}</b>, hosted by ${host.player?who(host.id,hn.name):esc(hn.name)}${host.co&&host.co.n?' and '+who(host.co.id,host.co.n.name):''}. The mascot is ${esc(M.label)}. <a href="#games" data-act="go" data-v="games">Open the Games</a>`;}
  else if(m.gk==='boy'){const X=findNation(m.a),nm=X?X.n.name:'A nation';lab='The Games · Boycott';try{fl=X?flagSVG(X.n.flag,'Flag of '+nm):'';}catch(e){}
    x=m.bo===2?`${who(m.a,nm)} stays away from ${esc(edName(m.e))}: it is at war with ${host&&host.co?'one of its hosts':esc(hn?hn.name:'the host')}.`:`${who(m.a,nm)} is boycotting ${esc(edName(m.e))} in ${esc(hn?hn.capital:'the host’s capital')}.`;}
  else if(m.gk==='cheer'||m.gk==='scandal'){const o=typeof g4ChatBits==='function'?g4ChatBits(m,who):null;if(!o)return '';lab=o.lab;fl=o.fl;x=o.x;}
  else{lab='The Games · Results';fl=GM_MEDAL_SVG;
    const en=S.nation&&entryOf(S.nation,m.e),gate=!!(en&&!(en.bo&&!gmIsHost(host,me))&&!gcerSeen(m.e));
    if(gate)x=`The results of ${esc(edName(m.e))} are in. <button type="button" class="linkish" data-act="g-cer" data-e="${m.e}">See the results</button>`;
    else{const R=gamesResults(m.e),golds=R.evs.map(ev=>{const w=(R.res[ev]||[])[0];return w?`${esc(evName(ev,R.host))}, ${esc(w.p.n.name)}`:'';}).filter(Boolean),rec=gmRecordsBroken(m.e);
      x=`The results of ${esc(edName(m.e))} are in. ${golds.length?'Gold medals: '+golds.join('; ')+'.':'No medals were won.'}${rec.map(r=>` New record, ${esc(r.name)}: ${esc(r.n)} with ${r.v.toFixed(1)}.`).join('')}${typeof g4ChatRes==='function'?g4ChatRes(R):''}${typeof g5ChatRes==='function'?g5ChatRes(R):''} <a href="#games" data-act="go" data-v="games">Open the Games</a>`;}}
  return `<li class="rgc-l rgc-sys gm-chat gm-chat-${m.gk}${RGC.goto===m.id?' flash':''}" data-id="${esc(m.id)}"><p class="rgc-sh"><span>${esc(lab)}</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p><div class="rgc-sw"><span class="mflag sm gm-chat-fl${m.gk==='boy'||m.gk==='cheer'?'':' gm-chat-ic'}">${fl}</span><p class="rgc-x rgc-sx">${x}</p></div></li>`;
}

/* ── the Dispatch: the opening on each week's first day, records, the upset of the week and doping on the day the
   results are in, and boycotts on the day they are declared (dspBuild, beside dspGames) ── */
function dspGames2(C,out){
  const e=edOf(C.from),di=Math.round((C.from-edStart(e))/DAY);if(e<0)return;
  const host=gamesHost(e),hn=host&&host.n;
  if(di===0&&hn){
    const M=gmMascOf(e,host),sw=gmSwapOf(e),motto=dspClean(hn.motto,80),v={G:edName(e),CAP:dspClean(hn.capital,40),HOST:dspClean(gmHostNm(host),90)};
    out.push({k:'go:'+e,t:C.from,sec:'sport',kick:'The Games',w:5,h:dspT(dspPick(['{G} open in {CAP}','Flags up in {CAP} as {G} begin','{CAP} welcomes {G}'],C.no,'goh'),v),
      b:`${v.HOST} welcomed the teams of ${REG.the} to ${v.CAP}${motto?`, under the motto “${motto}”`:''}. The official mascot, ${dspClean(M.label,80)}, ${dspPick(['led the parade','lit the flame, carefully','fell over twice and was cheered both times','signed autographs until its pen ran dry','waved at everyone, including the opposition'],C.no,'gom')}.${sw?` The host has swapped the ${GAME_EVENTS[sw[0]].n} for the ${GAME_EVENTS[sw[1]].n}.`:''} This week’s events: ${list(edEvents(e).map(ev=>dspClean(evName(ev,host),40)))}.`,who:[host.id],go:'games',place:v.CAP.toUpperCase()});
  }
  if(di===0&&e>=1&&!(typeof gwkWait==='function'&&gwkWait(e-1,'r',Date.now()))){
    const q=e-1,R=gamesResults(q),G=edName(q);
    for(const r of gmRecordsBroken(q).slice(0,2)){const N=dspClean(r.n,40),EV=dspClean(r.name,40);
      out.push({k:'gr:'+q+':'+r.ev,t:C.from,sec:'sport',kick:'Records',w:6,h:`Record: ${N} scores ${r.v.toFixed(1)} in the ${EV}`,b:`${N} set a new record in the ${EV} at ${G}: ${r.v.toFixed(1)} points, beating the old mark of ${r.old.toFixed(1)}. The scoreboard has been photographed from several angles.`,who:[r.id],go:'games'});}
    /* the upset: a gold won from third place or lower before the day itself */
    if(q>=GAMES_V2){let best=null;
      for(const ev of R.evs){const rows=R.res[ev]||[];if(rows.length<3)continue;const w=rows[0],byB=rows.slice().sort((a,b)=>b.b-a.b||(a.p.id<b.p.id?-1:1)),rk=byB.indexOf(w);if(rk>=2&&(!best||rk>best.rk))best={ev,w,rk,lead:byB[0]};}
      if(best){const N=dspClean(best.w.p.n.name,40),EV=dspClean(evName(best.ev,R.host),40),L=dspClean(best.lead.p.n.name,40),broke=!!(best.w.p.m&&best.w.p.m[best.ev]==='b');
        out.push({k:'gu:'+q,t:C.from,sec:'sport',kick:'The Games',w:7,h:`Upset in the ${EV}: ${N} snatches gold`,b:`${N} went into the final day ${ordinal(best.rk+1)} in the ${EV}${broke?' and went for broke':''}, and came home with the gold. ${L}, who had led all week, is said to be studying the replay.`,who:[best.w.p.id,best.lead.p.id],go:'games'});}}
    if(typeof g5Dsp==='function')try{g5Dsp(C,out,q,R,G);}catch(x){}
    for(const p of R.parts){if(p.npc||!p.dq)continue;const N=dspClean(p.n.name,40),D=dspClean(p.n.demonym,40)||demonymOf(N);
      out.push({k:'gd:'+q+':'+p.id,t:C.from,sec:'sport',kick:'Scandal',w:7,h:`Doping scandal: ${D} team sent home from ${G}`,b:`The ${D} team has been disqualified from ${G} after tests found what its doctor calls “a vitamin”. Enhanced Sport is still legal in ${N}, and its athletes still glow faintly in the dark.`,who:[p.id],go:'games'});}
  }
  for(const q of [e-1,e]){if(q<0)continue;const hq=gamesHost(q);if(!hq||!hq.n)continue;
    for(const x of allNations()){if(x.npc||gmIsHost(hq,x.id))continue;const en=entryOf(x.n,q);if(!en||!en.bo||!dspIn(C,en.bt))continue;
      const N=dspClean(x.n.name,40),H=dspClean(gmHostNm(hq),90),HC=dspClean(hq.n.capital,40),G=edName(q);
      out.push({k:'gb:'+q+':'+x.id,t:en.bt,sec:'world',kick:'The Games',w:en.bo===2?4:6,h:en.bo===2?`${N} team stays home from ${G}`:`${N} boycotts ${G}`,
        b:en.bo===2?`With ${N} at war with ${H}, its athletes will not travel to ${HC}. The empty seats have been offered to the public.`:`${N} will not send a team to ${G} in ${HC}. ${H} says the athletes of ${N} “will be missed, a little”.`,who:[x.id,hq.id],go:'games',place:dspPlace(x.n)});}}
  /* the Novelty Cup and scandals (the Games, round four) */
  if(typeof g4Dsp==='function')try{g4Dsp(C,out,e,di);}catch(x){}
}

