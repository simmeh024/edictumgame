/*@eager: the tiers join BTIER, which every city, the economy and a save's works under way are read with as the game loads*/
/* ───────── tiers III and IV for Production and Society buildings (31 December 2026; docs/city-tiers.md) ─────────
   The owner asked for a tier III and IV on the Production and Society buildings, every step paid in gold and dear, as a gold
   sink. The thirteen with a tier II get both; the Harbour and the Map Room, which had a tier III, get a tier IV.
   - A line keeps its key from tier to tier, so what tsLine, ct2LineOf and the rest do for it goes on. At every retool the
     player may keep the line or take another.
   - What a line makes starts where gold at the tier below ended and doubles again: twice tier II's figures at tier III, four
     times at tier IV. Growth and the economy run into their usual limits (softLim). What it does beside that rises a step a
     tier (tierSp, tsStep). A good mood starts 5 higher a tier, as the five blocks before it gave.
   - Its upkeep rises by half a tier (2 oil, 3, 4), however many blocks it has.
   T34_P: the price classes. gold: the bars of the retool; ugg: of its five blocks; mat: the materials of the retool, then of
   the blocks, shared out over food, timber, iron, oil and goods by the building's own share (T34, m). They are asked as they
   stand (fix, steps): no surcharge; the cabinet's and research's discounts count, but never on gold.
   The numbers are mine, the Harbour's 95 bars and the World Gateway's 138 the measure: tune them freely. */
const T34_P={
  big:{3:{gold:5,ugg:[4,8,15,25,38],mat:[4500,1000,1600,2100,3000,3900]},4:{gold:20,ugg:[6,12,20,32,48],mat:[7000,1800,2600,3500,4800,6300]}},
  mid:{3:{gold:4,ugg:[3,6,10,17,25],mat:[3000,650,1050,1400,1950,2550]},4:{gold:12,ugg:[5,10,16,25,37],mat:[4500,1200,1700,2300,3100,4100]}},
  low:{3:{gold:3,ugg:[2,4,8,12,18],mat:[2000,450,720,950,1350,1750]},4:{gold:8,ugg:[4,8,12,19,28],mat:[3200,800,1200,1600,2150,2850]}},
  one:{4:{gold:8,ugg:[3,6,10,16,24],mat:[5500,1300,1900,2500,3300,4300]}}
};
/* m: the share of food, timber, iron, oil and goods; n: the names of tiers III and IV; l: each line's name at each */
const T34={
  farm:{p:'mid',m:[.1,.35,.2,.1,.25],n:['Agrarian Estates','National Breadbasket'],l:{grain:['Grand Grain Belt','National Grain Belt'],orchard:['Vineyard Estate','Orchard Province'],ranch:['Great Cattle Station','National Stud Farm'],fertiliser:['Nitrate Works','Agrochemical Works'],stores:['Strategic Grain Reserve','National Food Reserve']}},
  sawmill:{p:'mid',m:[.35,.05,.25,.1,.25],n:['Timber Combine','Forest Industries'],l:{lumber:['Grand Lumber Yard','National Lumber Yard'],paper:['Pulp and Paper Works','National Paper Works'],charcoal:['Retort Works','Carbon Works']}},
  factory:{p:'big',m:[.3,.2,.25,.15,.1],n:['Industrial Complex','Industrial Heartland'],l:{asm:['Mass Production Plant','Automated Plant'],steel:['Blast Furnace Works','National Steelworks'],clean:['Electric Works','Zero-Waste Works']}},
  market:{p:'big',m:[.35,.25,.1,.05,.25],n:['Merchants’ Quarter','Commercial Capital'],l:{covered:['Grand Arcade','Great Exhibition Hall'],trading:['Trading Company','Global Trading House']}},
  hospital:{p:'big',m:[.4,.2,.1,.05,.25],n:['Medical Centre','National Health Campus'],l:{teaching:['Medical School','Academy of Medicine'],military:['Veterans’ Medical Centre','National Veterans’ Hospital'],spa:['Grand Sanatorium','Thermal Spa Resort'],institute:['Institute of Epidemiology','National Health Institute']}},
  housing:{p:'big',m:[.3,.35,.15,.1,.1],n:['Model City','City of Tomorrow'],l:{tower:['Skyline Estate','Sky City'],garden:['Garden Township','Parkland City'],company:['Industrial Township','Workers’ City'],coop:['Co-operative District','Co-operative City'],welcome:['Arrivals District','City of Welcome']}},
  theatre:{p:'big',m:[.35,.25,.15,.05,.2],n:['Arts Quarter','Capital of Culture'],l:{opera:['Great Opera House','National Opera'],people:['People’s Playhouse','National People’s Theatre'],cinema:['Cinema Palace','National Film Theatre'],festival:['Festival Quarter','World Festival Park']}},
  tslodge:{p:'low',m:[.2,.3,.2,.05,.25],n:['Forest District','National Forest'],l:{managed:['Forestry District','National Forestry Estate'],sanctuary:['Ancient Woodland','National Forest Park']}},
  tsoasis:{p:'low',m:[.2,.3,.2,.05,.25],n:['Great Oasis','Desert Bloom'],l:{garden:['Palm Garden','Desert Eden'],solar:['Solar Field','Solar City']}},
  tsbeacon:{p:'low',m:[.2,.3,.2,.05,.25],n:['Coastal Station','Coastal Command'],l:{harbour:['Pilot Station','Sea Traffic Centre'],fishery:['Fishing Station','Ocean Fishery']}},
  tsobserv:{p:'low',m:[.2,.3,.2,.05,.25],n:['Summit Station','Roof of the Nation'],l:{institute:['Summit Institute','High Altitude Academy'],redoubt:['Mountain Fortress','Alpine Stronghold']}},
  tsmason:{p:'low',m:[.2,.3,.2,.05,.25],n:['Stone Guildhall','Grand Lodge of Masons'],l:{masons:['Grand Masons’ Guild','National Masons’ Guild'],workshops:['Stonecraft Works','Monument Works']}},
  tsgrain:{p:'low',m:[.2,.3,.2,.05,.25],n:['Grain Bourse','National Grain Exchange'],l:{harvest:['Great Harvest Exchange','National Harvest Exchange'],market:['Prairie Market','Grand Plains Market']}},
  harbour:{p:'big',m:[.42,.12,.1,.16,.2],n:['','Ocean Capital'],l:{admiralty:['','High Admiralty'],abyssal:['','Abyssal Institute']}},
  maproom:{p:'one',m:[.5,.1,.06,.06,.28],n:['','World Geographic Office'],l:{orders:['','Global Expedition Office'],terra:['','Institute of Terra Incognita']}}
};
/* what a line does beside its output, in words: t the tier, a the steps it starts with, b those it has at gold, G “gold III” */
const T34_W={
  'farm.stores':(t)=>`Its stores soften a famine: a full food shortage takes only ${Math.round(CT2_STORES[t]*100)}% of the room for people from your land, and wartime shortages of food do not sour this city’s mood.`,
  'hospital.military':t=>t>=4?'Half as many people are lost to war.':'A quarter fewer people are lost to war, half with two.',
  'hospital.institute':(t,a,b,G)=>`Public Health counts ${50*a}% more towards how many people your land can hold, ${50*b}% at ${G}. The best one counts.`,
  'housing.tower':(t,a,b,G)=>`On top of the high-rise flats, the towers give the city ${a} more building blocks, ${b} at ${G}.`,
  'housing.garden':(t,a,b,G)=>`Room for as many more people as ${a} new cities bring, ${b} at ${G}.`,
  'housing.coop':(t,a,b,G)=>`Income tax up to ${50+5*a}% no longer slows population growth, ${50+5*b}% at ${G}. The best one counts.`,
  'housing.welcome':(t,a,b,G)=>`Immigration +${4*a}%, +${4*b}% at ${G}. The best one counts.`,
  'theatre.people':()=>'War weariness costs this city half as much mood.',
  'theatre.cinema':(t,a,b,G)=>`War weariness grows ${10*a}% slower, ${10*b}% at ${G}. Two count, up to ${t>=4?50:42.5}% in all.`,
  'theatre.festival':t=>`One day a week it holds a festival: that day every city of yours within ${CT2_FEST_R+2*(t-2)} hexes, this one too, is in a better mood, +${CT2_FEST_MOOD+3*(t-2)}.`,
  'tslodge.managed':(t,a)=>`Building upgrades in this city are ${5*a}% faster.`,
  'tslodge.sanctuary':(t,a)=>`City mood +${2*a}.`,
  'tsoasis.garden':(t,a)=>`City mood +${2*a}.`,
  'tsoasis.solar':(t,a)=>`National oil upkeep ${2*a}% lower, up to 10% in all.`,
  'tsbeacon.harbour':(t,a)=>`Salvage voyages from this city are ${5*a}% faster.`,
  'tsbeacon.fishery':(t,a)=>`Food +${a} a day more for each fishing ground within three hexes.`,
  'tsobserv.institute':(t,a)=>`City mood +${a}.`,
  'tsobserv.redoubt':(t,a)=>`This city’s defence +${5*a}%.`,
  'tsmason.masons':(t,a)=>`Building construction in this city is ${5+5*a}% faster.`,
  'tsmason.workshops':(t,a)=>`Building upgrades in this city are ${5*a}% faster.`,
  'tsgrain.harvest':(t,a)=>`Food spoilage ${2*a}% lower, up to 10% in all.`,
  'tsgrain.market':(t,a)=>`City mood +${a}.`,
  'harbour.admiralty':()=>{const A=LND_RULES.adm;return `Its landing parties sail ${A.cap*5} hexes past the ${LND_RULES.max}-hex limit, ${A.cap*10} at gold IV, and its hostile landings reach ${A.h*5} hexes further, ${A.h*10} at gold IV. Everything else an Admiralty does goes on.`;},
  'harbour.abyssal':()=>`Its salvage ships haul ×3.5, rising to ×4 at gold IV, and sail ${DS_BLOCK_R} hexes further for each upgrade. Everything else an Abyssal Yard does goes on: three ships at sea, the early lookouts and the trench.`,
  'maproom.orders':()=>'Every expedition rolls +1, +2 at gold IV. The standing orders of tier III go on, with room for five trips a team, and more with each upgrade, up to fifteen in all.',
  'maproom.terra':()=>'Every expedition rolls +1, +2 at gold IV. Terra Incognita stays on your maps, all six kinds of it, and your first find at each place there brings a gold bar 60% of the time, rising to every time at gold IV.'
};
/* the shares of a sum of materials, each to the ten */
function t34Mat(sum,m){return m.map(s=>Math.round(sum*s/10)*10);}
/* a line at tier t, from its line at tier II (from: tier III, for the two buildings that had one) */
function t34Line(k,ln,t,nm){
  const from=k==='harbour'||k==='maproom'?3:2,L0=BTIER[k][from].lines[ln],x=2**(t-from),L={...L0,n:nm},pc=v=>Math.round(v*1000)/10,G='gold '+TIER_ROMAN[t];
  delete L.full;
  if(L0.res)L.res=Object.fromEntries(Object.entries(L0.res).map(([r,[a,b]])=>[r,[a*x,b*x]]));
  /* the Highland Institute made nothing at tier II: from tier III its laboratories do */
  if(k==='tsobserv'&&ln==='institute')L.res={goods:[0,2*x]};
  for(const f of ['growth','prosper','army'])if(L0[f])L[f]=Math.round(L0[f]*x*1000)/1000;
  if(L0.up)L.up=Object.fromEntries(Object.entries(L0.up).map(([r,v])=>[r,v+(t-2)*Math.ceil(v/2)]));
  if(k==='market')L.slots=ln==='trading'?t:t-2;
  const md=L0.mood??(CX_MOOD_B[k]>0?CX_MOOD_B[k]:0);if(md>0)L.mood=md+5*(t-from);
  /* the words: what doubles, then what does not */
  const RN={food:'food',timber:'timber',iron:'iron',oil:'oil',goods:'goods'},dbl=[],own=[];
  if(L.growth)dbl.push(`population growth +${pc(L.growth)}%`);
  if(L.prosper)dbl.push(`your economy +${pc(L.prosper)}%`);
  for(const [r,[a,b]] of Object.entries(L.res||{}))dbl.push(a?`${RN[r]} from the land around the city +${pc(a)}% and ${b} more a day`:`${RN[r]} +${b} a day`);
  if(L.army)dbl.push(`army strength +${pc(L.army)}%`);
  const sl=L.slots?L.slots===1?'one more trade deal slot':['','one','two','three','four'][L.slots]+' more trade deal slots':'';
  if(sl)own.push(cap1(sl)+'.');
  if(md>0)own.push(`The city’s mood +${L.mood}, and 1 more with each upgrade.`);else if(L.mood<0)own.push(`It costs the city ${-L.mood} mood.`);
  const w=T34_W[k+'.'+ln];if(w)own.push(w(t,t-1,t,G));
  if(L.up)own.push(`Uses ${list(Object.entries(L.up).map(([r,v])=>v+' '+RN[r]))} a day, however many upgrades it has.`);
  if(L.once)own.push(`${cap1(L.ow)} the first time you take this line.`);
  const all=dbl.length>1?dbl.slice(0,-1).join(', ')+', and '+dbl[dbl.length-1]:dbl.join(''),d0=all?`${cap1(all)}, doubling by ${G}.`:'';
  L.d=[d0,...own].filter(Boolean).join(' ');
  /* in one breath, for the help and the note when it is done: what doubles and the first of what is its own */
  const o1=w?w(t,t-1,t,G).split('. ')[0].replace(/\.$/,''):'';
  L.s=[all?`${all}, doubling by ${G}`:`the city’s mood +${L.mood}`,sl,o1?/^(Public Health|Terra)/.test(o1)?o1:o1[0].toLowerCase()+o1.slice(1):''].filter(Boolean).join('; ');
  return L;
}
for(const [k,q] of Object.entries(T34))for(const t of [3,4]){
  const P=T34_P[q.p][t];if(!P||!q.n[t-3])continue;
  const cost={},m=t34Mat(P.mat[0],q.m);RES.forEach((r,i)=>{if(m[i])cost[r]=m[i];});
  BTIER[k][t]={n:q.n[t-3],cost,fix:1,gold:P.gold,h:t===3?32:48,ug:t,uh:t===3?2:2.5,ugg:P.ugg,own:1,steps:P.mat.slice(1).map(v=>t34Mat(v,q.m)),
    lines:Object.fromEntries(Object.entries(q.l).map(([ln,N])=>[ln,t34Line(k,ln,t,N[t-3])]))};
}
/* the blocks' prices stand beside the tier (steps), read as the owner's own prices are (UP_PRICE) */
upPriced=(f=>function(k,to,tr){const T=tr>=3?bTier(k,tr):null;return T&&T.steps?T.steps[to-1]||null:f.apply(this,arguments);})(upPriced);
/* the World Geographic Office: every expedition rolls +1, +2 with all five blocks */
function t34Roll(n,now){const R=mrRoom(n,now);return R&&R.t>=4?R.ug>=5?2:1:0;}
EXP_MODS.push(n=>{const v=n?t34Roll(n):0;return v?[['the World Geographic Office',v]]:[];});

/* ── How to play › Cities and buildings ── */
/* the bars a whole climb of tier t takes */
function t34Bars(k,t){const T=bTier(k,t);return T?T.gold+T.ugg.reduce((a,b)=>a+b,0):0;}
tierHelp=(f=>function(){const h=f.apply(this,arguments);try{
  if(!h)return h;const by=t=>{const o={};for(const k of Object.keys(T34))if(T34[k].n[t-3])(o[t34Bars(k,t)]||(o[t34Bars(k,t)]=[])).push(BUILDINGS[k].n);return Object.keys(o).map(Number).sort((a,b)=>b-a).map(v=>`${v} bars for the ${list(o[v])}`).join('; ');};
  return h+` Production and Society buildings climb further, and every step of it takes gold bars. Five tier II upgrades open tier III, and the whole climb there, the retool and its five upgrades, takes ${by(3)}. Five tier III upgrades open tier IV: ${by(4)}. At each retool you may keep the building’s line or change to another; a line starts where gold at the tier below ended, and doubles again.`;}catch(e){return h;}})(tierHelp);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.T34=()=>({T34,T34_P,BTIER,BUILDINGS,bTier,bEff,tierSp,tsStep,upPriced,cxUpQuote,tierQuote,t34Bars,t34Roll,tierHelp,economy,cityState,territory});}catch(e){}
