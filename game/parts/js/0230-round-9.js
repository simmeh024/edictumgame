/* ───────── round 9 (b): the Daily Dispatch ───────── */
/* A newspaper for each region, one edition per UTC day, numbered from DSP_EPOCH. Every story is worked
   out from the region's records (answered issues, logs, museum finds and honours), the computer nations'
   daily laws, the Games, and DISPATCH_SOURCES; every choice of story, wording and layout is seeded by the
   region and the edition number, so every reader sees the same paper from the same records. Today's
   edition fills in as the day runs; the seven before it are rebuilt from the records' timestamps.
   Saved in n.dsp: ads (classified advertisements, {i,t,x,r,e?}), a (the first answers of each day,
   [t,id,o,fx?], so the paper keeps them after n.answered moves on), c (decisions per day, [no,count]) and
   s (the last edition opened, for the bell). */
const DSP_EPOCH=Date.UTC(2026,0,1),DSP_BACK=7,DSP_PER=4,DSP_AD_LIFE=3*DAY,DSP_AD_MAX=2,DSP_AD_LEN=140,DSP_AD_DAY=4,DSP_AD_KEEP=12*DAY,DSP_AD_COST={goods:6},DSP_HIDE_KEY='statehood.dsp.hide.v1';
/* the archive (papers/, kept DSP_KEEP days, filed DSP_LAG after an edition closes, by a page open DSP_WARM or more), the
   press (press/, read every DSP_PRESS_TTL), the press office (a push lifts a story's rank by DSP_PUSH; a burial works
   DSP_BURY_OK times in a hundred and costs corruption) and the sections of the classifieds */
const DSP_KEEP=60,DSP_LAG=36e5,DSP_WARM=45000,DSP_PAPER_RETRY=60000,DSP_PAPER_MAX=280000,DSP_PACK_V=1,DSP_PRESS_TTL=5*60000,DSP_NM_MAX=40,DSP_MO_MAX=90,DSP_PUSH=4,DSP_BURY_OK=65,DSP_BURY_CORRUPT=2;
const DSP_AD_CATS=[['sale','For sale'],['want','Wanted'],['trade','Trade offers'],['note','Notices'],['heart','Lonely hearts']],DSP_AD_CAT=new Map(DSP_AD_CATS);
const dspNoOf=t=>Math.floor((t-DSP_EPOCH)/DAY)+1,dspStartOf=no=>DSP_EPOCH+(no-1)*DAY;
const DSP_SECS=[['politics','Politics'],['world','World'],['business','Business'],['crime','Crime and the courts'],['society','Society'],['sport','Sport'],['culture','Culture']];
const DSP_SECSET=new Set(['front'].concat(DSP_SECS.map(s=>s[0])));
const DSP_CAT={gov:'politics',rights:'politics',world:'world',econ:'business',tech:'business',society:'society',welfare:'society',nature:'society',culture:'culture',weird:'culture'};
const DSP_KICK={gov:'Government',rights:'Rights',world:'Foreign affairs',econ:'Economy',tech:'Science',society:'Home affairs',welfare:'Health and welfare',nature:'Environment',culture:'Arts and leisure',weird:'Curiosities'};
const DSP_GO={nation:'Your nation',issues:'Your edicts',map:'The map',diplomacy:'Diplomacy',trade:'Trade',games:'The Games',museum:'The museum',achievements:'Achievements',government:'Government',cities:'Cities',explore:'Expeditions',settings:'Settings',assembly:'The Assembly',intel:'Intelligence',region:'The region'};
const DSP_DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],DSP_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function dspDate(no){const d=new Date(dspStartOf(no));return DSP_DAYS[d.getUTCDay()]+' '+d.getUTCDate()+' '+DSP_MONTHS[d.getUTCMonth()]+' '+d.getUTCFullYear();}
function dspShort(no){const d=new Date(dspStartOf(no));return DSP_DAYS[d.getUTCDay()].slice(0,3)+' '+d.getUTCDate()+' '+DSP_MONTHS[d.getUTCMonth()].slice(0,3);}
const dspH=(no,k)=>hash(REG.id+':dsp:'+no+':'+k);
const dspPick=(a,no,k)=>a[dspH(no,k)%a.length];
function dspClean(v,max){return String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);}
function dspT(t,v){return String(t).replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?v[k]:m);}
function dspVars(n){
  const name=dspClean(n&&n.name,40)||'a nation',an=dspClean(n&&n.animal,30)||'otter',cu=dspClean(n&&n.currency,30)||'crown';
  return {N:name,D:dspClean(n&&n.demonym,40)||demonymOf(name),CAP:dspClean(n&&n.capital,40)||'the capital',L:dspClean(n&&n.leader,40)||'Leader',A:an,As:plural(an),C:cu,Cs:plural(cu),PRE:dspClean(n&&n.pretitle,40)||'Republic',R:REGION,RT:REG.the,RTc:cap1(REG.the)};
}
const dspStrip=s=>String(s).replace(/[.!?…:;,]+$/,'');
const dspK=k=>k===1?'1 hex':k+' hexes';

/* ───── words ───── */
const DSP_HL=[
  '{N} rules on “{T}”','{CAP} settles “{T}”','New law in {N}: {F}','{N} decides the matter of “{T}”','Government of {N} acts on “{T}”','“{T}”: {N} makes up its mind','{L} of {N} signs “{T}” measure',
  'Shock in {CAP}: {F}','{D} uproar as “{T}” ends in law','You will not believe what {N} just did','Scenes in {CAP} as the {L} picks a side','Exclusive: {Fc}','{N} goes there','Mayhem, mild: {N} rules on “{T}”','{As} unavailable for comment as {N} legislates','Neighbours stare as {N} settles “{T}”',
  '“{T}”: the sequel nobody ordered','{Tq}? {N} says yes, sort of','{T0}: case closed in {CAP}','{Tq}, the {D} cut','Requiem for “{T}”','{Tq}: {N} has the last word, for now','Keep calm and legislate: {N} versus “{T}”','And the winner of “{T}” is… {N}','Reader, they passed it: “{T}”','{Tq}: not a drill in {CAP}'
];
const DSP_QUOTE=[
  '“This is what the people wanted,” said a government spokesperson, “or very nearly.”',
  'A spokesperson for the {L} described the decision as “bold, historic and mostly reversible”.',
  'Opposition figures called it a disgrace, then asked whether it applied to them.',
  'Asked for comment, a passer-by in {CAP} said, “Is that new?”',
  'The nation’s {As} are said to be watching closely.',
  'Markets in {CAP} reacted with a small, dignified shrug.',
  'The measure takes effect at once, or whenever the printers are fixed.',
  'Critics say the decision was rushed. Supporters say it was rushed in the good way.',
  'Officials insist the move was planned all along, and have produced a freshly dated memo to prove it.',
  'A snap poll found 52% of {D} citizens in favour, 31% against and 17% busy.',
  'Lawyers in {CAP} are already billing for their first opinions.',
  'The {L} was later seen leaving the cabinet room looking pleased with someone.',
  'Neighbouring capitals are said to be taking notes, mostly in the margins.',
  'A small crowd gathered in {CAP} to see what a historic moment looks like. Most had left by lunch.',
  'The civil service has promised guidance “in due course”, a phrase it has since trademarked.',
  'Historians say there is no precedent for this. Pundits say there is, and that it went badly.',
  'Asked whether more changes would follow, the {L}’s office said, “Inevitably.”',
  'Bookmakers in {CAP} have stopped taking bets on what {N} does next.',
  'A government leaflet explaining the change runs to forty pages, three of them blank on purpose.',
  'One minister described the debate as “lively”. Another described it as “Tuesday”.',
  'Satirists in {CAP} said they could not have made it up, and asked for a pay rise.',
  'Celebrations were brief, orderly and, by law, slightly louder than before.',
  'The {D} press called it “a turning point”. The {D} press says that most days.',
  'Nobody has yet explained it to the {As}, who seem to have taken it well.'
];
const DSP_NPC_HL=['Meanwhile in {N}: {F}','{N} passes a law before lunch, again','{CAP} acts on “{T}”','{L} of {N} settles “{T}”','The view from {CAP}: “{T}”','{N} keeps busy with “{T}”','Steady as ever, {N} rules on “{T}”','{D} officials tidy up “{T}”','Another day, another decree in {N}','{N} does its daily law','Across the border: {Fc}','{N} sticks to character on “{T}”'];
const DSP_SLOW=[
  ['Nothing happens in {RT}, again','Our reporters searched {RT} from end to end for news today and found a lost umbrella, two rumours and a press release about a press release. The umbrella has been handed in.'],
  ['{RTc} holds its breath; nobody notices','A day of calm settled over {RT}. Ministers were seen reading the newspaper, which this newspaper takes as a compliment.'],
  ['Calm before the storm, says man who always says that','Weather-watchers, political pundits and one retired harbourmaster agree that something is bound to happen soon. They have agreed on this every day since records began.'],
  ['Exclusive: everything is fine','After an exhaustive investigation, the Dispatch can reveal that {RT} is, for now, entirely all right. We will keep looking.'],
  ['Slow day in {RT} declared a public holiday, retrospectively','With no wars, scandals or new laws to report, the editor has gone home early. The printers have asked us to fill this space, so here it is, filled.'],
  ['A quiet day, and long may it last','Nobody declared anything, nobody signed anything and nobody fell out with anybody. Historians are already calling it “Tuesday-like”.']
];
const DSP_NOTE=[
  'The lost property office in {CAP} reports a record week for umbrellas.','A pigeon was elected to a parish council near {CAP}, unopposed.','Clocks in {CAP} will go forward an hour, then think better of it.',
  'Road works on the {CAP} bypass are now in their ninth year.','Rumours of tea rationing denied, then denied again, louder.','The national archives of {N} have misfiled the national archives.',
  'A survey finds most citizens of {RT} are happy with surveys.','A traffic light in {CAP} stayed green for a record four minutes.','Library fine of 1,200 years forgiven after the book turned up.',
  'Choir practice cancelled in {CAP}; the choir did not notice.','Brass band audition results posted, loudly.','Ferry to {CAP} delayed by a very determined seal.',
  'Cheese festival in {N} declared a success by the cheese.','The {N} postal service delivered a letter on time and has asked for privacy.','Statue in {CAP} cleaned; locals no longer recognise it.',
  'Kite-flying championship postponed for lack of wind, then for too much.'
];
const DSP_MOTTO=['All the news that fits, and some that doesn’t','Printed fresh, read stale','Fearless, independent and mostly accurate','The paper of record, and of some rumours','Late, but never wrong','Read by everyone, believed by most','Ink to the elbows since breakfast','Today’s news, tomorrow’s fish wrapper','We print it so you don’t have to remember it','Facts are sacred, opinions are cheaper','Without fear, favour or a proofreader','Approved by no one','Hot off the press, cold by lunch','If it happened, we heard about it eventually','Afraid of nothing except the lawyers','Your window on the region, recently cleaned','Accurate to the nearest rumour','Still cheaper than a minister','Comment is free, the crossword is extra','Sound judgement, loud headlines','Never knowingly under-headlined','The truth, the whole truth and the weather','News you can use, and some you can’t','Proudly unbribed since the last bribe','First with the news, second with the facts','Folded with care, read with suspicion','Speaking truth to power, then waiting for a reply','The only paper that matters, says the paper'];
const DSP_SIGNS=['The Ballot Box','The Rubber Stamp','The Border Post','The Treasury Cat','The Gavel','The Lighthouse','The Tea Urn','The Ribbon Cutter','The Committee','The Weathervane','The Lost Umbrella','The Flagpole'];
const DSP_SCOPE=[
  'A neighbour will borrow something and return it slightly worse. Be gracious, then invoice.','The stars favour bold decisions. The treasury favours cheaper ones.','Someone in {CAP} is drafting a memo about you. It is mostly complimentary.',
  'Avoid signing anything before lunch. After lunch, avoid reading it.','A {A} crosses your path. This means nothing, but tell nobody.','Venus is in the ministry of finance, which explains the budget.',
  'Your lucky number is the number of laws you pass today. Keep it small.','An old ally remembers your birthday. Check what they want.','A good day for parades and a bad day for parking.',
  'The planets suggest a new flag. Your flag-makers suggest calm.','Expect a letter. It may be from a neighbour, or from the gas board.','Mars rises over {CAP}. Keep the army busy with paperwork.',
  'Unexpected wealth arrives in {Cs}. It leaves shortly afterwards, in the same currency.','Trust your instincts, but have the civil service check them.','A rival will compliment your capital. Count the spoons afterwards.',
  'Mercury is in retrograde, which is why the trains are too.','You will meet a tall, dark stranger. It is a lamppost. Apologise anyway.','A small decision today becomes a public holiday in fifty years. Choose a nice one.',
  'The moon enters the house of parliament. Expect noise.','Your stars are aligned. Your borders, slightly less so.','Saturn advises patience. The opposition advises the opposite.',
  'Someone will ask what {N} is for. Have an answer, or a brass band.','Good fortune in trade, poor fortune in naming things.','The {A} is restless. Feed it, then hold a referendum.'
];
const DSP_VIEW=[
  ['On committees','Every great achievement in the history of {RT} began as an idea and ended as a committee. We see no reason to change a winning formula, and have formed a committee to say so.'],
  ['In praise of small nations','A small nation can turn round in a day, change its flag before lunch and still be home for tea. Larger nations should take note, if they can find a pen.'],
  ['Why we print the weather','Readers ask why we print the weather when they can see it out of the window. The answer is that the window does not have a masthead.'],
  ['A word on rumours','This newspaper does not print rumours. It prints things that people have said loudly, which is entirely different.'],
  ['On borders','A border is a line on a map that everyone agrees on until someone wants the bit with the river. We urge all nations to admire the river from where they are.'],
  ['On new laws','Another day, another fistful of laws. We have nothing against laws, in moderation, which is one thing they are rarely passed in.'],
  ['The case for a quiet day','Nothing much happening is underrated. It is how bridges stay up, trains run and editors get to leave on time.'],
  ['On neighbours','The nations of {RT} have been neighbours longer than anyone can remember, and have argued about the fence for exactly as long. This is called diplomacy.'],
  ['On the small print','We read the small print so that you do not have to. Today it said “see overleaf”. We are still looking for overleaf.'],
  ['The editor regrets','The editor regrets nothing, apart from the crossword.']
];
const DSP_FIX=[
  'In yesterday’s edition we said {N} had a navy. It has a boat. We apologise to the boat.','We wrongly described the {L} of {N} as “tall”. The {L} is of average height and very good posture.',
  'Our crossword answer for 14 down should have been “parliament”, not “a lot of shouting”.','A headline yesterday called a minister “gormless”. We meant “tireless”. We regret the typing.',
  'The weather we forecast for {CAP} happened somewhere else. We have spoken to the weather.','Contrary to our report, the {As} of {N} did not vote. They abstained.',
  'Our obituary of the {CAP} tram service was premature. It was merely late.','Yesterday’s horoscope for The Gavel was intended for The Tea Urn. Readers born under either may now panic accordingly.',
  'We said the {CAP} festival drew “thousands”. It drew dozens of very enthusiastic people.','We misspelled the name of {N} in yesterday’s edition, twice, in different ways.'
];
const DSP_LETTER=[
  'Dear Editor, I write to complain that the weather forecast in your last edition was accurate. This is not what I buy a newspaper for.','Dear Editor, Is anyone else concerned that the {A} on our stamps looks smug?',
  'Dear Editor, Your crossword clue “Government, nine letters” has caused a constitutional crisis in our household.','Dear Editor, I have counted the laws passed in {RT} this week. There are too many of them, and also not enough.',
  'Dear Editor, My neighbour has started calling himself a nation. Should I be worried, or should I recognise him?','Dear Editor, The bus in {CAP} was on time this morning. I trust someone will be held responsible.',
  'Dear Editor, The price of your newspaper has not risen in a week. What are you hiding?','Dear Editor, Our minister of culture was seen at the opera, awake. Surely a first.',
  'Dear Editor, Why do other nations get all the interesting scandals? We have had nothing since the incident with the {A}.','Dear Editor, I am ninety-three and have outlived four governments, two currencies and a very determined goose. Please print this so my grandchildren believe me.',
  'Dear Editor, Could you please stop printing horoscopes? Mine keeps coming true and it is unsettling.','Dear Editor, The new bypass will destroy a meadow that has been in my family for generations, in the sense that we have looked at it.',
  'Dear Editor, In my day we answered our own edicts, by hand, uphill.','Dear Editor, I have written to you every day for eleven years. Today I have nothing to say, and I wanted you to hear it from me first.'
];
const DSP_SIGNOFF=['Mrs E. Pargeter','A. Concerned','Disgusted, of {CAP}','Name and address supplied','Col. (retd) H. Fothergill','A {D} pensioner','Dr R. Ambleside','The Misses Thorne','A regular reader','Name withheld on the advice of my lawyer'];
const DSP_JOKE_AD=[
  'LOST: one navy. Answers to “Admiral”. Last seen heading for {CAP}. Reward offered.','FOR SALE: constitution, one careful owner, some amendments. Offers.','WANTED: experienced minister. Must be good with crowds and better with excuses.',
  'FREE TO GOOD HOME: {A}, house-trained, bites only when legislating.','SEEKING neighbour for long walks along the border. No tanks.','TO LET: embassy with sea view, slightly bugged.',
  'RECIPE WANTED for {DISH} that does not start an argument.','CHOIR seeks tenors. Must know the national anthem of {N}, all forty verses.','FOUND: a treaty, signed, unclear by whom. Collect from the foreign office in {CAP}.',
  'PERSONAL: small nation, good sense of humour, own flag, seeks larger nation for trade and maybe more.','AUCTION: surplus rubber stamps, assorted, all still say “APPROVED”.','SWAP: one slightly used five-year plan for anything with a garden.',
  'BIRDWATCHERS: the {A} has been seen near {CAP}. Please stop telling it.','WANTED: a map of {RT} that agrees with the other maps.','SPACE TO RENT in this newspaper. You are reading it. Enquire within.',
  'FOR SALE: crown, slightly dented, one monarch’s worth of wear. No time-wasters.'
];
const DSP_WX={
  cold:['snow','sleet','freezing fog','blizzards in the hills','hail the size of good intentions','ice on the ministry steps','light snow, heavy opinions'],
  cool:['drizzle','grey, then greyer','showers, some of them sideways','brisk winds','fog','low cloud','bright spells between meetings'],
  mild:['sunny intervals','light showers','mild and agreeable','cloud, briefly','a pleasant breeze','patchy rain'],
  warm:['hot','sweltering','dry heat','sunshine, relentless','humid','thunder by teatime'],
  wet:['downpours','monsoon rain','steam rising from the pavements','rain, then more rain'],
  dry:['dust','a sandstorm by noon','bone dry','a mirage of rain']
};
const DSP_WX_TAIL=['with occasional {As}','clearing by lunch','and a 40% chance of a referendum','winds from the opposition benches','visibility good, morale fair','feeling like a Monday','with patches of bureaucracy','and a light drizzle of rumours','outlook unchanged since the last government','turning philosophical by evening','with a risk of parades','and brief spells of optimism'];

/* ───── reading the records ───── */
const dspIn=(C,t)=>typeof t==='number'&&t>=C.from&&t<C.to&&t<=C.now;
function dspPlace(n){return dspClean(n&&n.capital,40).toUpperCase();}
function dspIssueTitle(is,n){let t='';try{t=fill(is.t,n,null);}catch(e){t=String(is.t||'').replace(/\{[^}]*\}/g,'');}return dspClean(t,90)||'an awkward question';}
/* the first DSP_PER decisions a player made in the edition's day, from n.answered and the n.dsp.a archive */
function dspAnswers(n,C){
  const mv=n.mvAt||0,by=new Map();
  for(const a of n.answered||[])if(a&&a.o>=0&&dspIn(C,a.t)&&a.t>=mv&&typeof a.id==='string')by.set(a.t+'|'+a.id,{t:a.t,id:a.id,o:a.o,fx:dspClean(a.fx,240)});
  for(const e of (n.dsp&&Array.isArray(n.dsp.a))?n.dsp.a:[]){if(!Array.isArray(e))continue;const [t,id,o,fx]=e;if(dspIn(C,t)&&t>=mv&&typeof id==='string'&&!by.has(t+'|'+id))by.set(t+'|'+id,{t,id,o,fx:typeof fx==='string'?dspClean(fx,240):''});}
  return [...by.values()].sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1)).slice(0,DSP_PER);
}
function dspIssueStories(x,C,out){
  const n=x.n,V=dspVars(n);
  for(const a of dspAnswers(n,C)){
    const is=ISSUE_BY_ID[a.id],opt=is&&is.o&&is.o[a.o];if(!opt)continue;
    let fx=a.fx;if(!fx){try{fx=dspClean(fill(opt.fx,n,null),240);}catch(e){fx='';}}
    fx=dspStrip(fx);if(!fx)continue;
    const T=dspIssueTitle(is,n),k='i:'+x.id+':'+a.t+':'+a.id,v={...V,T,Tq:dspStrip(T),T0:dspStrip(T.replace(/^The /,'')),F:fx,Fc:cap1(fx)};
    let h='';for(let j=0;j<4&&!h;j++){const tp=dspPick(DSP_HL,C.no,'h'+j+':'+k);if(/\{Fc?\}/.test(tp)&&fx.length>72)continue;const c=dspT(tp,v);if(c.length<=110)h=c;}
    if(!h)h=dspT(DSP_HL[0],v);
    const b=`Following new legislation in ${V.N}, ${fx}. `+dspT(dspPick(DSP_QUOTE,C.no,'q:'+k),V);
    out.push({k,t:a.t,sec:DSP_CAT[is.c]||'society',kick:DSP_KICK[is.c]||'Legislation',h,b,who:[x.id],w:6+(is.c==='weird'?1:0),go:'nation',place:dspPlace(n)});
  }
}
/* stories from a player's log: the same events the Region page shows as happenings */
const DSP_LOG={
  found:{sec:'politics',w:7,kick:'New nation',go:'nation',h:['A new nation is born: {N}','Welcome to {RT}, {N}','{N} appears on the map, and on our letterhead'],b:'The {PRE} of {N} was founded in {RT} today, with {CAP} as its capital and the {A} as its national animal. Neighbours are advised to wave.'},
  settle:{sec:'society',w:4,kick:'Home affairs',go:'map',h:['{N} settles on {A1}','{N} plants its flag on {A1}'],b:'Surveyors confirm that {CAP} now stands on {A1}. Estate agents are calling the area “up and coming”.'},
  war:{sec:'world',w:9,kick:'War',go:'map',h:['{N} declares war on {X}','War: {N} against {X}','{N} and {X} at war'],b:'Diplomats in {CAP} say the talking is over. Map shops in both capitals report brisk trade.'},
  npcwar:{sec:'world',w:9,kick:'War',go:'map',h:['{X} declares war on {N}','{X} marches on {N}'],b:'The government of {X} says {N} had it coming. {N} says it would like to see the paperwork.'},
  peace:{sec:'world',w:8,kick:'Peace',go:'map',h:['Peace between {N} and {X}','{N} and {X} lay down their arms','Bunting out as {N} makes peace with {X}'],b:'{N} has made peace with {X}{RET}. The bunting is being retrieved from storage.'},
  alfound:{sec:'world',w:6,kick:'Diplomacy',go:'diplomacy',h:['New alliance: {B}','{N} founds {B}'],b:'{N} has founded {B}. Membership benefits are said to include mutual defence, a newsletter and a very long table.'},
  aljoin:{sec:'world',w:5,kick:'Diplomacy',go:'diplomacy',h:['{N} joins {B}','{B} gains a member: {N}'],b:'{N} has signed up to {B}. The welcome pack is in the post.'},
  aladmit:{sec:'world',w:5,kick:'Diplomacy',go:'diplomacy',h:['{N} admits {X} to {FX}'],b:'{X} is now a member of {FX}. Both sides describe the arrangement as “a beautiful friendship, with clauses”.'},
  alleave:{sec:'world',w:6,kick:'Diplomacy',go:'diplomacy',h:['{N} quits {B}','{N} walks out of {B}'],b:'Sources describe the parting as “amicable, mostly”. The leaving card has yet to be signed.'},
  aldisband:{sec:'world',w:6,kick:'Diplomacy',go:'diplomacy',h:['{B} is no more','{N} dissolves {B}'],b:'{N} has wound up {B}. The alliance’s headed notepaper will be recycled.'},
  alremove:{sec:'world',w:6,kick:'Diplomacy',go:'diplomacy',h:['{N} expels {X} from {FX}'],b:'Officials in {CAP} declined to say what {X} had done, but said it knew.'},
  npcleft:{sec:'world',w:5,kick:'Diplomacy',go:'diplomacy',h:['{X} walks out of {FX}'],b:'{X} says its values have drifted too far from those of {N}. {N} says it never liked the drift anyway.'},
  trade:{sec:'business',w:5,kick:'Trade',go:'trade',h:['{N} and {X} sign a trade deal','Deal done: {N} and {X}','Ships to sail between {N} and {X}'],b:'The terms were not disclosed, but both sides say they won.'},
  tradeend:{sec:'business',w:4,kick:'Trade',go:'trade',h:['{N} ends its trade deal with {X}'],b:'Warehouses in {CAP} report a sudden surplus of opinions.'},
  caught:{sec:'crime',w:7,kick:'Espionage',go:'diplomacy',h:['{D} spy caught in {X}','Spy from {N} arrested in {X}'],b:'A spy from {N} was arrested in {X}, reportedly while asking for directions to the ministry of defence.'},
  mile:{sec:'society',w:6,kick:'Milestone',go:'nation',h:['{N} passes {A1} people','Population of {N} tops {A1}'],b:'Census officials in {CAP} counted twice to be sure.{BB}'},
  leader:{sec:'politics',w:7,kick:'Leadership',go:'government',h:['{N} has a new leader: {A1} {B}','All change at the top in {N}'],b:'{A1} {B} now leads {N}. The portraits in the government offices of {CAP} are being replaced, along with a quantity of personalised stationery.'},
  retire:{sec:'politics',w:4,kick:'Cabinet',go:'government',h:['{A1} of {N} retires','Farewell to {N}’s {A1}'],b:'{N}’s {A1}{BC} has retired, and {FX} has taken over. There was cake.'},
  resign:{sec:'politics',w:5,kick:'Cabinet',go:'government',h:['{B} resigns in {N}','Resignation rocks {CAP}'],b:'{N}’s {A1}, {B}, has resigned. {FX} takes over, and has already moved the furniture.'},
  sack:{sec:'politics',w:6,kick:'Cabinet',go:'government',h:['{N} sacks its {A1}','{B} shown the door in {CAP}'],b:'{N}’s {A1}, {B}, has been dismissed. Colleagues say they had seen it coming since the incident with the stapler.'},
  cat:{sec:'politics',w:6,kick:'Classification',go:'nation',h:['{N} is now a {B}','{N} reclassified: {B}'],b:'The Office of Classifications has moved {N} from {A1} to {B}. The stationery is being reprinted.'},
  repeal:{sec:'politics',w:4,kick:'Decree',go:'government',h:['{N} repeals {B} by decree'],b:'{B} is no more, by order of the {L}. Officials who had only just learned how it worked are said to be relieved.'},
  parade:{sec:'society',w:6,kick:'Decree',go:'government',h:['{N} holds a parade in {CAP}','Bands and bunting in {CAP}','{CAP} turns out for the parade'],b:'The {L} took the salute as {CAP} filled with bands, banners and a great many flags. Officials put the cost at close to a third of a day’s work and called it money well spent.'},
  flag:{sec:'culture',w:3,kick:'Symbols',go:'settings',h:['{N} unveils a new flag'],b:'Flag experts in {CAP} are calling it “a flag”, which locals have taken as praise.'},
  disc:{sec:'culture',w:6,kick:'Exploration',go:'explore',h:['{D} explorers find {FX}','Discovery: {FX}'],b:'An expedition from {N} has discovered {FX}. Tour operators are already printing postcards.'},
  incident:{sec:'world',w:4,kick:'Exploration',go:'explore',h:['{D} explorers stray onto {X} land'],b:'Explorers from {N} were found on {X} soil near {FX}, holding the map upside down.'},
  city:{sec:'society',w:5,kick:'Cities',go:'cities',h:['{N} founds the city of {A1}','A new city rises: {A1}'],b:'{N} has founded {A1} on {FX}. Its first bylaw concerns parking.'},
  rvren:{sec:'society',w:3,kick:'Rivers',go:'map',h:['{N} names a river {A1}','A river in {N} is now {A1}'],b:'Cartographers in {CAP} have put a new name on the map: {A1}. Their colleagues across the region are reaching for the eraser.'},
  wtren:{sec:'society',w:3,kick:'Lakes and seas',go:'map',h:['{N} names {A1}','A new name on the water: {A1}'],b:'Chart makers in {CAP} have written {A1} across the water. The fish have not been told.'},
  mrren:{sec:'society',w:3,kick:'Mountains',go:'map',h:['{N} names {A1}','The mountains have a new name: {A1}'],b:'Surveyors from {CAP} have hauled a new name up into the mountains: {A1}. The goats on the summit are reserving judgement.'},
  capmove:{sec:'politics',w:8,kick:'Capital',go:'map',h:['{N} moves its capital to {B}','{B} is the new capital of {N}','Government of {N} packs its bags for {B}'],b:'{N} has made {B}, on {FX}, its capital in place of {A1}. Ministers travelled first, the filing cabinets follow by cart, and {A1} is said to be looking forward to the quiet.'},
  cityren:{sec:'society',w:3,kick:'Cities',go:'cities',h:['{B} becomes {A1}'],b:'{N} has renamed the city of {B} to {A1}. Residents have until Friday to update their letterheads.'},
  natren:{sec:'politics',w:7,kick:'Names',go:'nation',h:['{B} is now {A1}','{B} changes its name to {A1}','A new name on the map: {A1}'],b:'{B} has taken the name {A1}. Sign-makers in {CAP} are working double shifts, and a great deal of headed notepaper is on its way to the recycling.'},
  cityab:{sec:'society',w:4,kick:'Cities',go:'cities',h:['{N} abandons {A1}'],b:'The last resident of {A1}, on {FX}, turned off the lights on the way out.'},
  wonder:{sec:'culture',w:7,kick:'Wonders',go:'cities',h:['{N} completes the {B}','A wonder for {N}: the {B}'],b:'The {B} in {A1} is finished at last. Visitors are asked not to touch it, lean on it or ask how much it cost.'},
  cede:{sec:'world',w:5,kick:'Borders',go:'map',h:['{N} cedes land to {X}'],b:'{N} has handed a border hex on {FX} to {X}. Both sides say it was the right thing to do, which is suspicious.'},
  hand:{sec:'world',w:6,kick:'War',go:'map',h:['{N} hands conquered land to {X}','Spoils of war go to {X}'],b:'{N} has handed {X} a hex on {FX} that its army took in war. The new owners are still learning the street names.'},
  take:{sec:'world',w:6,kick:'Borders',go:'map',h:['{N} annexes a border hex from {X}'],b:'{N} has taken a border hex on {FX} from {X}. New signposts went up before the old ones came down.'},
  rec:{sec:'business',w:4,kick:'Land',go:'map',h:['{N} wins land from the sea','{N} reclaims {AN} off {FX}'],b:'Engineers from {N} have reclaimed {AN} from the sea off {FX}. The fish have lodged a complaint.'},
  hostwin:{sec:'sport',w:6,kick:'The Games',go:'games',h:['{N} hosts {A1}','{A1} come to {CAP}'],b:'{N} has won the right to host {A1}. Its teams score {HB} more in every event, and its hotels charge considerably more for every room.'},
  bid:{sec:'sport',w:3,kick:'The Games',go:'games',h:['{N} bids to host {A1}'],b:'{N} has put in a bid to host {A1}. The committee decides when this week’s Games end.'},
  bidoff:{sec:'sport',w:3,kick:'The Games',go:'games',h:['{N} withdraws its Games bid'],b:'{N} no longer wishes to host {A1}. The committee has kept the brochure.'}
};
function dspLogStories(x,C,out,byId){
  const n=x.n,V=dspVars(n),mv=n.mvAt||0,conq=new Map(),pairs=C.pairs;
  const nm=id=>{const y=byId.get(id);return y?dspClean(y.n.name,40):null;};
  for(const l of n.log||[]){
    if(!l||!dspIn(C,l.t)||l.t<mv)continue;
    const k0='l:'+x.id+':'+l.t+':'+l.k;
    if(l.k==='move'){if(l.b!==REG.id)continue;const v={...V,FROM:regName(l.a),FROMT:regThe(l.a)};
      out.push({k:k0,t:l.t,sec:'world',kick:'Arrivals',w:7,h:dspT(dspPick(['{N} moves in from {FROM}','New neighbours: {N} arrives from {FROMT}','{N} unpacks in {RT}'],C.no,'h:'+k0),v),b:dspT('Removal vans were seen leaving {FROMT} as {N} settled in {RT}. It brings its people, its laws and a great many boxes marked “miscellaneous”.',v),who:[x.id],go:'map',place:dspPlace(n)});continue;}
    if(l.k==='conq'||(l.k==='lost'&&NPC_SET.has(l.a))){const key=l.k+':'+l.a;const g=conq.get(key)||{k:l.k,a:l.a,b:l.b,t:l.t,c:0,lands:[]};g.c++;g.t=Math.min(g.t,l.t);if(l.fx&&!g.lands.includes(l.fx))g.lands.push(dspClean(l.fx,60));conq.set(key,g);continue;}
    const D=skDspSafe(l,n)||DSP_LOG[l.k];if(!D)continue;
    if(l.k==='trade'||l.k==='peace'){const p=l.k+':'+[x.id,l.a].sort().join('|');if(pairs.has(p))continue;pairs.add(p);}
    const X=nm(l.a)||dspClean(l.b,60)||'a former nation';
    const v={...V,X,A1:dspClean(l.a,60),B:dspClean(l.b,60),FX:dspClean(l.k==='disc'&&SITES[+l.a]?siteName(+l.a):l.fx,120),RET:l.fx==='return'?', handing back the land it had taken':'',BB:l.b?` ${V.N} is now a ${dspClean(l.b,60)}.`:'',BC:l.b?', '+dspClean(l.b,60)+',':'',AN:l.a==='1'?'a hex':dspClean(l.a,6)+' hexes',HB:String(HOST_BONUS)};
    if(l.k==='retire'&&!l.b)v.BC='';
    const who=[x.id];if(['war','npcwar','peace','aladmit','alremove','npcleft','trade','tradeend','caught','incident','cede','hand','take'].includes(l.k)&&byId.has(l.a))who.push(l.a);
    out.push({k:k0,t:l.t,sec:D.sec,kick:D.kick,w:D.w,h:dspT(dspPick(D.h,C.no,'h:'+k0),v),b:dspT(D.b,v),who,go:D.go,place:dspPlace(n)});
  }
  for(const g of conq.values()){
    const X=nm(g.a)||dspClean(g.b,60)||'a former nation',lands=list(g.lands.slice(0,3))||'the border',k0='c:'+x.id+':'+g.k+':'+g.a;
    const v=g.k==='conq'?{...V,X,K:dspK(g.c),LANDS:lands}:{...V,N:X,X:V.N,K:dspK(g.c),LANDS:lands};
    out.push({k:k0,t:g.t,sec:'world',kick:'War',w:8,h:dspT(dspPick(['{N} seizes {K} from {X}','{X} loses {K} to {N}','Advance: {N} takes {K} from {X}'],C.no,'h:'+k0),v),b:dspT('Troops from {N} took ground around {LANDS}. {X} described the move as “very rude”.',v),who:g.k==='conq'?[x.id].concat(byId.has(g.a)?[g.a]:[]):[g.a,x.id],go:'map',place:dspPlace(n)});
  }
  /* land claims: a short item for anyone who staked out two or more hexes */
  const cl=(Array.isArray(n.claims)?n.claims:[]).filter(c=>c&&dspIn(C,c.t)&&c.t>=mv).length;
  if(cl>=2)out.push({k:'cl:'+x.id,t:C.from,sec:'business',kick:'Land',w:3,h:dspT('{N} claims {K} of new land',{...V,K:dspK(cl)}),b:dspT('Surveyors from {N} staked out {K} today. The neighbours have been sent a polite note.',{...V,K:dspK(cl)}),who:[x.id],go:'map',place:dspPlace(n)});
}
/* museum finds and honours */
function dspHonours(x,C,out){
  const n=x.n,V=dspVars(n),mv=n.mvAt||0,ok=t=>dspIn(C,t)&&t>=mv;
  try{if(n.coll&&typeof n.coll==='object'){
    if(ok(n.colB)){const k=Object.values(n.coll).filter(t=>t===n.colB).length;out.push({k:'mu:'+x.id,t:n.colB,sec:'culture',kick:'Museums',w:5,h:dspT('{N} opens its Museum of Progress',V),b:dspT(`Curators in {CAP} have put ${k===1?'one artefact':k+' artefacts'} on display. Admission is free, and so, the curators say, is the advice.`,V),who:[x.id],go:'museum',place:dspPlace(n)});}
    for(const id of Object.keys(n.coll)){const a=COL_BY_ID[id],t=n.coll[id];if(!a||a.r!=='l'||!ok(t)||t===n.colB)continue;out.push({k:'ml:'+x.id+':'+id,t,sec:'culture',kick:'Museums',w:5,h:dspT('A legendary find for {N}',V),b:`${V.N} has added ${dspClean(colIn(a,n),90)} to its Museum of Progress. Queues are expected.`,who:[x.id],go:'museum',place:dspPlace(n)});}
    for(const id of Object.keys(n.colS||{})){const s=COL_SET_BY_ID[id],t=n.colS[id];if(!s||!ok(t)||t===n.colB)continue;out.push({k:'ms:'+x.id+':'+id,t,sec:'culture',kick:'Museums',w:4,h:dspT('{N} completes a collection',V),b:`${V.N} has completed ${dspClean(colSetThe(s),80)} collection in its Museum of Progress. The curators have run out of plinths.`,who:[x.id],go:'museum',place:dspPlace(n)});}
  }}catch(e){}
  try{if(n.ach&&typeof n.ach==='object')for(const g of achGroups(n,C.from)){if(!ok(g.t))continue;const big=g.as.filter(a=>a.t==='g'||a.t==='p');if(!big.length)continue;const a=big[0],w=a.sec?'a secret '+achTierWord(a.t)+' achievement':`the ${achTierWord(a.t)} achievement ${achQ(a.n)}`;
    out.push({k:'ah:'+x.id+':'+g.t,t:g.t,sec:'society',kick:'Honours',w:4,h:dspT(a.sec?'{N} earns a secret honour':`{N} earns ${achQ(a.n)}`,V),b:`${V.N} has earned ${w}${big.length>1?` and ${big.length-1} more`:''}. The honours office has ordered more ribbon.`,who:[x.id],go:'achievements',place:dspPlace(n)});}}catch(e){}
}
/* the computer nations pass one law a day each */
function dspNpcStories(all,C,out){
  for(const x of all){if(!x.npc)continue;const n=x.n,V=dspVars(n),vo=NPC_VOICE[x.id];
    for(const l of n.laws||[]){if(!l||!dspIn(C,l.t))continue;const is=ISSUE_BY_ID[l.id];if(!is)continue;
      const fx=dspStrip(dspClean(l.fx,240));if(!fx)continue;const T=dspIssueTitle(is,n),k='n:'+x.id+':'+l.d,v={...V,T,F:fx,Fc:cap1(fx)};
      let h='';for(let j=0;j<4&&!h;j++){const tp=dspPick(DSP_NPC_HL,C.no,'h'+j+':'+k);if(/\{Fc?\}/.test(tp)&&fx.length>72)continue;const c=dspT(tp,v);if(c.length<=110)h=c;}
      if(!h)h=dspT(DSP_NPC_HL[1],v);
      let b=`Following new legislation in ${V.N}, ${fx}.`;
      if(vo&&vo.lines&&vo.lines.length&&dspH(C.no,'v:'+k)%3===0)b+=` A statement from ${dspClean(vo.sign,80)} added: “${dspStrip(dspClean(dspPick(vo.lines,C.no,'vl:'+k),200))}.”`;
      out.push({k,t:l.t,sec:DSP_CAT[is.c]||'world',kick:'Neighbours',w:4,h,b,who:[x.id],place:dspPlace(n)});}
  }
}
/* the Games: results on the Monday a week ends, a preview on the other days */
function dspGames(C,out){
  const e=edOf(C.from),di=Math.round((C.from-edStart(e))/DAY);
  if(di===0&&e>=1){
    if(gwkWait(e-1,'r',Date.now()))return;
    const R=gamesResults(e-1),tab=new Map();if(!R||!R.evs)return;
    for(const ev of R.evs)(R.res[ev]||[]).slice(0,3).forEach((r,i)=>{const id=r.p.id,m=tab.get(id)||{id,n:r.p.n,npc:!!r.p.npc,g:0,s:0,b:0};m['gsb'[i]]++;tab.set(id,m);});
    const rows=[...tab.values()].sort((a,b)=>b.g-a.g||b.s-a.s||b.b-a.b||(a.id<b.id?-1:1));if(!rows.length)return;
    const top=rows[0],G=edName(e-1),golds=R.evs.map(ev=>{const w=(R.res[ev]||[])[0];return w?`${evName(ev,R.host)}, ${dspClean(w.p.n.name,40)}`:null;}).filter(Boolean);
    const v={W:dspClean(top.n.name,40),G,HOST:dspClean(gmHostNm(R.host),90)};
    out.push({k:'g:'+(e-1),t:C.from,sec:'sport',kick:'The Games',w:rows.some(m=>!m.npc&&(m.g||m.s||m.b))?8:5,h:dspT(dspPick(['{W} tops the medal table at {G}','Gold rush for {W} at {G}','{G}: {W} takes the honours'],C.no,'gh'),v),
      b:`${cap1(G)}, hosted by ${v.HOST}, are over. Gold medals: ${golds.join('; ')}. ${v.W} finished top with ${medalWords(top)}.`,who:rows.slice(0,6).map(m=>m.id),go:'games',place:dspPlace(R.host.n)});
  }else if(e>=0){
    const host=gamesHost(e),evs=edEvents(e).map(ev=>evName(ev,host));let k=0;
    for(const x of allNations()){if(x.npc)continue;const en=entryOf(x.n,e);if(en&&en.t<C.to&&en.t<=C.now)k++;}
    const v={G:edName(e),CAP:dspClean(host.n.capital,40),HOST:dspClean(gmHostNm(host),90)};
    out.push({k:'gp:'+e+':'+di,t:C.from,sec:'sport',kick:'The Games',w:3,h:dspT(di===6?'Final day of {G} in {CAP}':'{G} under way in {CAP}',v),b:`Day ${di+1} of 7, hosted by ${v.HOST}. This week’s events: ${list(evs)}. ${k?k+(k===1?' player team has':' player teams have'):'No player teams have'} entered so far, along with every computer nation. Results next Monday.`,who:[host.id],go:'games',place:v.CAP.toUpperCase()});
  }
}
/* stories from other features, checked: the contract is in the Round 9 hooks */
function dspExt(C){
  const out=[],seen=new Set();
  for(const s of runHooks(DISPATCH_SOURCES,{from:C.from,to:C.to,now:C.now,reg:REG.id}).slice(0,200)){
    if(!s||typeof s!=='object'||!dspIn(C,+s.t))continue;
    const h=dspClean(s.h,160),k=typeof s.k==='string'?s.k.slice(0,100):'';if(!h||!k||seen.has(k))continue;seen.add(k);
    const sec=DSP_SECSET.has(s.sec)?s.sec:'politics',pre=k.split(':')[0],go=typeof s.go==='string'&&DSP_GO[s.go]?s.go:pre==='asm'?'assembly':pre==='cov'?'intel':sec==='crime'?'intel':sec==='politics'?'assembly':null;
    out.push({k:'x:'+k,t:+s.t,sec,kick:sec==='crime'?'Crime':sec==='front'?'Breaking':(DSP_SECS.find(q=>q[0]===sec)||['','News'])[1],h,b:dspClean(s.b,500),who:Array.isArray(s.who)?[...new Set(s.who.filter(v=>typeof v==='string'&&v&&v.length<=60))].slice(0,8):[],w:clamp(Math.round(+s.w||5),1,10),go,ext:1});
  }
  return out;
}
/* evergreen copy for a quiet day: never an empty paper */
function dspFillers(all,C,out,real){
  const npcs=all.filter(x=>x.npc),pool=[];
  if(!real){const [h,b]=dspPick(DSP_SLOW,C.no,'slow');pool.push({k:'f:slow',t:C.from,sec:'front',kick:'Slow news day',w:6,h:dspT(h,{RT:REG.the,RTc:cap1(REG.the)}),b:dspT(b,{RT:REG.the,RTc:cap1(REG.the)}),who:[],fill:1});}
  for(const x of npcs){const n=x.n,V=dspVars(n),base=NPC_BASE[x.id],vo=NPC_VOICE[x.id];
    if(base&&base.fx&&base.fx.length){const fx=dspStrip(dspPick(base.fx,C.no,'ar:'+x.id));pool.push({k:'f:ar:'+x.id,t:C.from,sec:'culture',kick:'From the archives',w:3,h:dspT(dspPick(['From the archives: {N}','{N}, as it was','Looking back in {CAP}'],C.no,'arh:'+x.id),V),b:`Long before this newspaper existed, ${V.N} decided that ${fx}. Historians say it seemed like a good idea at the time.`,who:[x.id],fill:1,place:dspPlace(n)});}
    if(vo&&vo.lines&&vo.lines.length)pool.push({k:'f:ov:'+x.id,t:C.from,sec:'world',kick:'Overheard',w:3,h:dspT(dspPick(['Overheard in {CAP}','Word from {CAP}','{N} speaks its mind'],C.no,'ovh:'+x.id),V),b:`A statement from ${dspClean(vo.sign,80)}: “${dspStrip(dspPick(vo.lines,C.no,'ov:'+x.id))}.”`,who:[x.id],fill:1,place:dspPlace(n)});
    if(n.dish)pool.push({k:'f:fd:'+x.id,t:C.from,sec:'society',kick:'Food and drink',w:3,h:dspT('Our critic eats {DISH} in {CAP}',{...V,DISH:dspClean(n.dish,40)}),b:`Our restaurant critic spent the day in ${V.CAP} eating ${dspClean(n.dish,40)}. Verdict: ${dspPick(['“historic, in every sense”','“a dish with opinions”','“better than the reviews, worse than the prices”','“bold, brave and somewhat chewy”','“would eat again, under supervision”'],C.no,'fdv:'+x.id)}.`,who:[x.id],fill:1,place:dspPlace(n)});
    if(n.sport)pool.push({k:'f:sp:'+x.id,t:C.from,sec:'sport',kick:'Sport',w:3,h:dspT('{N} {SP} season opens',{...V,SP:dspClean(n.sport,30)}),b:`The ${dspClean(n.sport,30)} season has begun in ${V.N}. ${dspPick(['Pundits predict a close finish and a long argument.','Tickets sold out in minutes, mostly to the players’ relatives.','The referee has asked for police protection, as is traditional.','The opening match was abandoned for an excellent reason that nobody can now remember.'],C.no,'spv:'+x.id)}`,who:[x.id],fill:1,place:dspPlace(n)});
  }
  pool.sort((a,b)=>dspH(C.no,'fo:'+a.k)-dspH(C.no,'fo:'+b.k));
  if(!real){const i=pool.findIndex(p=>p.k==='f:slow');if(i>0)pool.unshift(pool.splice(i,1)[0]);}
  const want=Math.max(0,10-real),secs=new Set();
  /* spread the fillers over the sections before doubling up */
  const pick=[];for(const p of pool){if(pick.length>=want)break;if(p.sec!=='front'&&secs.has(p.sec))continue;secs.add(p.sec);pick.push(p);}
  for(const p of pool){if(pick.length>=want)break;if(!pick.includes(p))pick.push(p);}
  out.push(...pick);
}

/* ───── figures ───── */
function dspHist(n){return (Array.isArray(n.hist)?n.hist:[]).filter(e=>e&&typeof e.t==='number'&&isFinite(e.t)&&typeof e.p==='number'&&isFinite(e.p));}
function dspPopAt(x,t){
  const n=x.n;if(x.npc)return npcPop(n,t);
  if(t>=(n.popAt||0))return popNow(n,t);
  const h=dspHist(n).concat([{t:n.popAt,p:n.pop}]).sort((a,b)=>a.t-b.t);let a=null,b=null;
  for(const e of h){if(e.t<=t)a=e;else{b=e;break;}}
  if(a&&b)return a.p+(b.p-a.p)*(t-a.t)/Math.max(1,b.t-a.t);
  return (a||b).p;
}
function dspIncomeAt(x,t){
  const n=x.n;if(x.npc){const o=npcAt(x.id,t)||n;return income(o.s)*prodOf(n,t);}
  const h=dspHist(n).filter(e=>e.t<=t&&Array.isArray(e.s)&&e.s.length===STAT_KEYS.length),last=h[h.length-1],e=last&&+last.e>0?+last.e:1;
  if(!last||t>=(n.updatedAt||0))return incomeW(wealthW(n))*e*prodOf(n,t);
  return histIncome(last);
}
function dspFigures(all,C,st,byId){
  const T=Math.min(C.to-1,C.now),rows=[],nm=x=>dspClean(x.n.name,40),pct=g=>(g>=0?'+':'−')+(Math.abs(g)*100).toFixed(Math.abs(g)>=0.1?1:2)+'%';
  let best=null;for(const x of all){const n=x.n,t0=x.npc?C.from:Math.max(C.from,n.mvAt||0,n.founded||0);if(t0>=T-60000)continue;const p0=dspPopAt(x,t0),p1=dspPopAt(x,T);if(!(p0>0)||!isFinite(p1))continue;const g=p1/p0-1;if(!best||g>best.g+1e-12||(Math.abs(g-best.g)<=1e-12&&x.id<best.x.id))best={x,g};}
  rows.push(best&&best.g>1e-6?{l:'Fastest growing',id:best.x.id,v:nm(best.x),s:pct(best.g)+(C.live?' so far today':' on the day')}:{l:'Fastest growing',v:'Nobody',s:'Demographers blame the weather'});
  let land=null;for(const x of all){if(x.npc)continue;const n=x.n,mv=n.mvAt||0,k=(Array.isArray(n.claims)?n.claims:[]).filter(c=>c&&dspIn(C,c.t)&&c.t>=mv).length+(Array.isArray(n.conq)?n.conq:[]).filter(c=>c&&dspIn(C,c.t)&&c.t>=mv).length;if(k&&(!land||k>land.k||(k===land.k&&x.id<land.x.id)))land={x,k};}
  if(land)rows.push({l:'Biggest land grab',id:land.x.id,v:nm(land.x),s:dspK(land.k)});
  let rich=null;for(const x of all){const v=dspIncomeAt(x,T);if(isFinite(v)&&(!rich||v>rich.v+1e-9||(Math.abs(v-rich.v)<=1e-9&&x.id<rich.x.id)))rich={x,v};}
  if(rich)rows.push({l:'Highest income',id:rich.x.id,v:nm(rich.x),s:fmt0(rich.v)+' '+plural(dspClean(rich.x.n.currency,30)||'crown')+' a head'});
  let busy=null;for(const x of all){if(x.npc)continue;const n=x.n,mv=n.mvAt||0,kc=mv<=C.from&&n.dsp&&Array.isArray(n.dsp.c)?((n.dsp.c.find(e=>e[0]===C.no)||[])[1]||0):0,k=Math.max(kc,(n.answered||[]).filter(a=>a&&a.o>=0&&dspIn(C,a.t)&&a.t>=mv).length);if(k&&(!busy||k>busy.k||(k===busy.k&&x.id<busy.x.id)))busy={x,k};}
  if(busy)rows.push({l:'Busiest parliament',id:busy.x.id,v:nm(busy.x),s:busy.k+(busy.k===1?' decision':' decisions')});
  /* the market: deals signed today, and live prices while the edition is open */
  const deals=st.filter(s=>s.k.startsWith('l:')&&/:trade$/.test(s.k)).length;
  const words={food:['steady','peckish','well fed','in demand'],timber:['firm','knotty','solid','creaking'],iron:['sulky','unbending','rusty','in good shape'],oil:['slippery','crude','refined','volatile'],goods:['cheerful','in a good mood','overpriced','on special offer']};
  let market=RES.map(r=>`${RES_INFO[r][0]} ${dspPick(words[r],C.no,'mk:'+r)}`).join(', ')+'.',prices=null;
  if(C.live){try{const E=economy();prices=RES.map(r=>({r:RES_INFO[r][0],v:E.price[r]}));}catch(e){prices=null;}}
  return {rows,deals,market,prices};
}
/* the weather, from the region's latitude and wetness and the time of year */
function dspWeather(no){
  const r=rng(dspH(no,'wx')),g=REG.geo||{lat:[50,40],wet:0},lat=(g.lat[0]+g.lat[1])/2,d=new Date(dspStartOf(no)),doy=(dspStartOf(no)-Date.UTC(d.getUTCFullYear(),0,1))/DAY;
  const base=clamp(26-(Math.abs(lat)-22)*0.42,-12,31),season=Math.cos((doy-196)/365*2*Math.PI)*Math.min(11,Math.abs(lat)/5)*(lat<0?-1:1);
  const places=(REG_MER?REGION_MER.outer.slice():(REG.lands||[]).slice()).concat(REG.frontier||[]).concat(NPC_NATIONS.map(x=>x.capital)).filter(Boolean);
  const animals=NPC_NATIONS.map(x=>x.animal).filter(Boolean),out=[];
  for(let i=0;i<3&&places.length;i++){
    const p=places.splice(Math.floor(r()*places.length),1)[0],deg=Math.round(base+season+(r()-0.5)*7);
    const band=deg<3?'cold':deg<11?'cool':deg<19?'mild':'warm',wet=g.wet>0.45&&r()<0.5?'wet':g.wet<-0.35&&r()<0.5?'dry':band;
    const pool=DSP_WX[wet],c=pool[Math.floor(r()*pool.length)],tl=DSP_WX_TAIL[Math.floor(r()*DSP_WX_TAIL.length)].replace('{As}',plural(animals.length?animals[Math.floor(r()*animals.length)]:'otter'));
    out.push({p:dspClean(p,40),c:c+', '+tl,d:deg});
  }
  return wxDispatch(no,out);
}
/* classified advertisements live in this edition's day, plus a few from the house when it is thin */
function dspAdsOf(players,C){
  const out=[];
  for(const x of players){const n=x.n,mv=n.mvAt||0;for(const ad of (n.dsp&&Array.isArray(n.dsp.ads))?n.dsp.ads:[]){
    if(!ad||ad.r!==REG.id||typeof ad.t!=='number'||ad.t<mv||ad.t>C.now)continue;
    const until=Math.min(ad.t+DSP_AD_LIFE,typeof ad.e==='number'&&ad.e>0?ad.e:Infinity);
    if(!(C.live?until>C.now:(ad.t<C.to&&until>C.from)))continue;
    /* struck out by the moderators (press/<region>.x): gone, except to its advertiser, who is told */
    const off=dspAdOff(x.id,ad.i);if(off&&!x.me)continue;
    out.push(Object.assign({key:x.id+':'+ad.i,id:x.id,i:ad.i,t:ad.t,x:dspClean(ad.x,DSP_AD_LEN),by:dspClean(x.n.name,40),me:!!x.me,until,c:DSP_AD_CAT.has(ad.c)?ad.c:''},ad.bx?{bx:1}:{},off?{off:1}:{}));}}
  out.sort((a,b)=>a.t-b.t||(a.key<b.key?-1:1));
  return out;
}
function dspJokes(npcs,C,k){
  const out=[],used=new Set();
  for(let j=0;out.length<k&&j<20;j++){const i=dspH(C.no,'ja:'+j)%DSP_JOKE_AD.length;if(used.has(i)||!npcs.length)continue;used.add(i);const x=npcs[dspH(C.no,'jn:'+j)%npcs.length],V=dspVars(x.n);
    out.push({key:'house:'+i,joke:1,x:dspT(DSP_JOKE_AD[i],{...V,DISH:dspClean(x.n.dish,40)||'the national dish'}),by:V.N,id:x.id});}
  return out;
}

/* ───── the edition ───── */
let dspMemo=new Map(),dspLast={ms:0,no:0,at:0};
function dspSig(){let s='';for(const x of allNations())if(!x.npc)s+=x.id+':'+(x.n.updatedAt||0)+'|';return s;}
/* dspXRev: bumped when something a story source reads outside the nations' records arrives (the Community Board's topics) */
let dspXRev=0;
function dspKey(no,now){const sig=dspSig(),live=no>=dspNoOf(now);return REG.id+'#'+no+'#'+sig+'#'+DISPATCH_SOURCES.length+'.'+dspXRev+(live?'#'+npcRev+'#'+Math.floor(now/60000):'');}
function dspEdition(no,now){
  now=now||Date.now();no=Math.min(no,dspNoOf(now));
  const k=dspKey(no,now),m=dspMemo.get(no);if(m&&m.k===k)return m.v;
  const t0=performance.now(),v=dspBuild(no,now);v.key=k;v.ms=performance.now()-t0;dspLast={ms:v.ms,no,at:now};
  dspMemo.delete(no);dspMemo.set(no,{k,v,at:now,l:dspLateKey()});while(dspMemo.size>DSP_BACK+4)dspMemo.delete(dspMemo.keys().next().value);
  return v;
}
/* The edition for what stands beside the paper, the bell's line and the map's news pins: a minute old at most, and never
   from before the player's own last change. Every save of any nation had it made again for them, 0.02 to 0.06 s on a
   laptop, some thirty times a minute on a busy evening (30 December 2026); whoever reads the paper gets it as it is now */
const DSP_LATE=60e3;
function dspLateKey(){return REG.id+'#'+dspXRev+'#'+(S.nation?S.nation.updatedAt||0:'');}
function dspLate(no,now){const m=dspMemo.get(no);return m&&m.l===dspLateKey()&&Math.abs(now-m.at)<DSP_LATE?m.v:dspEdition(no,now);}
/* the press office (the page's dspPoAct): a player's n.dsp.p entry for this edition, [edition, 'u' push | 'b' bury,
   story key, time], about a story that names them. A burial works or fails by the edition's seed, the same for
   every reader; one that fails makes the front page */
function dspPress(players,C,st){
  for(const x of players){
    const e=dspPoOf(x.n,C.no);if(!e||typeof e[2]!=='string'||!dspIn(C,e[3]))continue;
    const s=st.find(q=>q.k===e[2]&&q.who.includes(x.id));if(!s||s.fill)continue;
    if(e[1]==='u')s.r+=DSP_PUSH;
    else if(e[1]==='b'){
      if(dspBuryOk(C.no,x.id,s.k)){s.bur=1;s.r-=50;continue;}
      const N=dspClean(x.n.name,40);s.h=cap1(`The story ${N} tried to bury: ${s.h}`).slice(0,160);
      s.b=`${N}’s press office asked this newspaper not to print what follows. ${s.b||''}`.trim().slice(0,500);s.kick='Exclusive';s.r+=DSP_PUSH+2;
    }
  }
}
function dspBuild(no,now){
  const from=dspStartOf(no),to=from+DAY,C={no,from,to,now,live:now<to,pairs:new Set()};
  const all=allNations(),byId=new Map(all.map(x=>[x.id,x])),players=all.filter(x=>!x.npc&&x.n&&x.n.name&&((x.n.mvAt||0)<to)&&((x.n.founded||0)<to)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),npcs=all.filter(x=>x.npc).sort((a,b)=>a.id<b.id?-1:1);
  let st=[];
  for(const x of players){try{dspIssueStories(x,C,st);}catch(e){}try{dspLogStories(x,C,st,byId);}catch(e){}try{dspHonours(x,C,st);}catch(e){}}
  try{dspNpcStories(npcs,C,st);}catch(e){}
  try{dspGames(C,st);}catch(e){}
  try{dspGames2(C,st);}catch(e){}
  try{st=st.concat(dspExt(C));}catch(e){}
  {const seen=new Set();st=st.filter(s=>s&&s.h&&!seen.has(s.k)&&seen.add(s.k));}
  for(const s of st){s.h=cap1(s.h);if(!s.place&&s.who&&byId.has(s.who[0]))s.place=dspPlace(byId.get(s.who[0]).n);}
  const real=st.filter(s=>!s.k.startsWith('gp:')).length;
  try{dspFillers(npcs,C,st,real);}catch(e){}
  for(const s of st){s.who=(s.who||[]).filter((v,i,a)=>a.indexOf(v)===i);s.r=s.w+(s.sec==='front'?2:0)+(dspH(no,'r:'+s.k)%1000)/1000*1.5;}
  try{dspPress(players,C,st);}catch(e){}
  st.sort((a,b)=>b.r-a.r||(a.k<b.k?-1:1));
  /* the front page: a lead and three more, from different nations where possible; a buried story makes neither */
  const top=st.filter(s=>!s.bur),lead=top[0]||null,second=[],seenWho=new Set(lead?lead.who.slice(0,1):[]);
  for(const s of top.slice(1)){if(second.length>=3)break;const a=s.who[0]||s.k;if(seenWho.has(a))continue;second.push(s);seenWho.add(a);}
  for(const s of top.slice(1)){if(second.length>=3)break;if(!second.includes(s))second.push(s);}
  const rest=st.filter(s=>s!==lead&&!second.includes(s)),bySec={},brief=[];
  for(const s of rest){const sec=s.sec==='front'||s.bur?null:s.sec;if(sec&&s.w>=3&&(bySec[sec]=bySec[sec]||[]).length<5)bySec[sec].push(s);else brief.push(s);}
  /* "Today in brief" is never empty: borrow the smallest items, then the notes */
  if(brief.length<3){const movable=rest.filter(s=>!brief.includes(s)&&bySec[s.sec]&&bySec[s.sec].length>1).reverse();for(const s of movable){if(brief.length>=3)break;bySec[s.sec]=bySec[s.sec].filter(q=>q!==s);brief.push(s);}}
  const notes=[];for(let j=0;brief.length+notes.length<4&&j<8;j++){const x=npcs[dspH(no,'nx:'+j)%npcs.length],t=dspT(dspPick(DSP_NOTE,no,'nt:'+j),dspVars(x&&x.n));if(!notes.includes(t))notes.push(t);}
  const secs=DSP_SECS.filter(([k])=>bySec[k]&&bySec[k].length).map(([k,l])=>({k,l,st:bySec[k]}));
  const figs=dspFigures(npcs.concat(players),C,st,byId);
  /* the stars: eleven nations the day picks (the reader's own is added on the page), in alphabetical order */
  const byName=(a,b)=>String(a.n.name).localeCompare(String(b.n.name))||(a.id<b.id?-1:1);
  const scopes=players.slice().sort((a,b)=>dspH(no,'sc:'+a.id)-dspH(no,'sc:'+b.id)||(a.id<b.id?-1:1)).slice(0,11).sort(byName).map(x=>dspScope(x,no));
  const letters=[],had=new Set();for(let j=0;letters.length<2&&j<6;j++){const t=dspPick(DSP_LETTER,no,'lt:'+j);if(had.has(t))continue;had.add(t);const x=npcs[dspH(no,'lw:'+j)%npcs.length],V=dspVars(x&&x.n);letters.push({x:dspT(t,V),by:dspT(dspPick(DSP_SIGNOFF,no,'ls:'+j),V)+', '+V.CAP});}
  const vw=dspPick(DSP_VIEW,no,'view'),fx=npcs.length?dspT(dspPick(DSP_FIX,no,'fix'),dspVars(npcs[dspH(no,'fixn')%npcs.length].n)):'';
  return {no,from,to,live:C.live,real,all:st,lead,second,brief:brief.slice(0,8),notes:notes.slice(0,Math.max(0,4-brief.length)),secs,figs,wx:dspWeather(no),scopes,letters,
    view:{h:vw[0],x:dspT(vw[1],{RT:REG.the})},fix:fx,motto:dspPick(DSP_MOTTO,no,'motto'),price:1+dspH(no,'price')%3};
}
/* the edition's stories about one nation */
const dspAbout=(E,id)=>E.all.filter(s=>s.who.includes(id));

/* ───── the press: press/<region>, which only the server writes (functions/civic.js, paper; functions/admin.js):
   nm and mo, the paper's name and motto as the Assembly's Delegate chose them (by, bn, t), and x, the classified
   advertisements the moderators struck out ({<player>_<ad id>: time}), and fk, the Flock peeps they removed
   ({<player>_<peep time>: time}, functions/admin.js). Read on opening the paper or Flock, then every few minutes while
   one is open. ───── */
const PRESS={reg:'',d:null,at:0,busy:false,sig:'',rev:0};
function pressClean(d){
  const o={nm:'',mo:'',by:'',bn:'',t:0,x:new Set(),fk:new Set()};if(!d||typeof d!=='object')return o;
  o.nm=dspClean(d.nm,DSP_NM_MAX);o.mo=dspClean(d.mo,DSP_MO_MAX);o.by=dspClean(d.by,128);o.bn=dspClean(d.bn,40);o.t=typeof d.t==='number'&&isFinite(d.t)?d.t:0;
  if(d.x&&typeof d.x==='object')for(const k of Object.keys(d.x).slice(0,4000))if(/^[\w-]{1,128}_[a-z0-9]{1,12}$/.test(k))o.x.add(k);
  if(d.fk&&typeof d.fk==='object')for(const k of Object.keys(d.fk).slice(0,8000))if(/^[\w-]{1,128}_\d{10,16}$/.test(k))o.fk.add(k);
  return o;
}
function pressDoc(){return PRESS.reg===REG.id?PRESS.d:null;}
function pressLoad(force){
  if(!S.db||S.mode==='local'||PRESS.busy)return;
  if(!force&&PRESS.reg===REG.id&&Date.now()-PRESS.at<DSP_PRESS_TTL)return;
  const reg=REG.id;PRESS.busy=true;
  Promise.resolve().then(()=>S.db.doc('press/'+reg).get()).then(s=>{
    const o=pressClean(s&&s.exists?s.data():null),sig=JSON.stringify([reg,o.nm,o.mo,o.bn,o.t,[...o.x].sort(),[...o.fk].sort()]),ch=sig!==PRESS.sig;
    Object.assign(PRESS,{reg,d:o,at:Date.now(),busy:false,sig});if(ch){PRESS.rev++;if(typeof fkStrikeSweep==='function')fkStrikeSweep();if((S.view==='dispatch'||S.view==='flock')&&reg===REG.id)render();}
  },()=>{if(PRESS.reg!==reg)PRESS.d=null;Object.assign(PRESS,{reg,at:Date.now(),busy:false});});
}
/* the paper's name: the Delegate's choice, or its own */
function dspTitle(){const d=pressDoc();return d&&d.nm?d.nm:'The Daily Dispatch';}
function dspTitleShort(){const d=pressDoc();return d&&d.nm?d.nm.replace(/^the\s+/i,''):'Dispatch';}
const dspAdOff=(uid,i)=>{const d=pressDoc();return !!(d&&d.x.has(uid+'_'+i));};

/* ───── the archive: papers/<region>_<edition>, an edition as it went to press (firestore.rules). The first reader of
   the region to open the paper an hour or more after an edition closed files it, within DSP_BACK days; from then on
   every reader gets that copy, however the records move on, and it stays on file for DSP_KEEP days of back issues.
   Classified advertisements are not filed: they come from the records while they are kept (DSP_AD_KEEP), so one the
   moderators strike out goes from every edition. ───── */
const PAPERS=new Map(),DSP_T0=Date.now();
/* reg: another region's paper, read from its archive (dspShown); this region's when left out */
const dspPaperKey=(no,reg)=>(reg||REG.id)+'#'+no;
function dspFrozen(no,reg){const c=PAPERS.get(dspPaperKey(no,reg));return c&&c.st==='ok'?c.E:null;}
function dspPaperState(no,reg){const c=PAPERS.get(dspPaperKey(no,reg));return c?c.st:'';}
function dspPackSt(s){return {k:String(s.k).slice(0,120),t:s.t,sec:s.sec,kick:s.kick||'',h:s.h,b:s.b||'',who:(s.who||[]).slice(0,8),go:s.go||'',place:s.place||'',...(s.bur?{bur:1}:{})};}
function dspPack(E){
  const m={};for(const s of E.all)for(const id of s.who)m[id]=(m[id]||0)+1;const P=pressDoc();
  return JSON.stringify({v:DSP_PACK_V,title:dspTitle(),motto:P&&P.mo?P.mo:E.motto,price:E.price,real:E.real,lead:E.lead?dspPackSt(E.lead):null,second:E.second.map(dspPackSt),brief:E.brief.map(dspPackSt),notes:E.notes,
    secs:E.secs.map(q=>({k:q.k,st:q.st.map(dspPackSt)})),figs:{rows:E.figs.rows,deals:E.figs.deals,market:E.figs.market},wx:{l:E.wx.map(w=>({p:w.p,c:w.c,d:w.d})),season:E.wx.season||''},
    scopes:E.scopes,letters:E.letters.map(l=>({x:l.x,by:l.by})),view:E.view,fix:E.fix,m});
}
/* a filed edition, read as the game reads any record: checked field by field */
function dspThawSt(s){
  if(!s||typeof s!=='object')return null;const h=dspClean(s.h,160);if(!h)return null;
  return {k:dspClean(s.k,120)||h,t:typeof s.t==='number'&&isFinite(s.t)?s.t:0,sec:DSP_SECSET.has(s.sec)?s.sec:'politics',kick:dspClean(s.kick,40),h,b:dspClean(s.b,500),
    who:Array.isArray(s.who)?[...new Set(s.who.filter(v=>typeof v==='string'&&v&&v.length<=60))].slice(0,8):[],go:typeof s.go==='string'&&DSP_GO[s.go]?s.go:'',place:dspClean(s.place,40),w:3,...(s.bur?{bur:1}:{})};
}
function dspThaw(d,no){
  let o=null;try{o=JSON.parse(d&&d.j);}catch(e){o=null;}if(!o||typeof o!=='object'||o.v!==DSP_PACK_V)return null;
  const arr=(a,f,max)=>(Array.isArray(a)?a:[]).slice(0,max).map(f).filter(Boolean),str=(v,max)=>dspClean(v,max);
  const lead=dspThawSt(o.lead),second=arr(o.second,dspThawSt,3),brief=arr(o.brief,dspThawSt,8);
  const secs=arr(o.secs,q=>{const S0=q&&DSP_SECS.find(x=>x[0]===q.k);if(!S0)return null;const st=arr(q.st,dspThawSt,5);return st.length?{k:S0[0],l:S0[1],st}:null;},7);
  const F=o.figs&&typeof o.figs==='object'?o.figs:{},rows=arr(F.rows,r=>r&&typeof r==='object'&&str(r.l,40)?{l:str(r.l,40),...(typeof r.id==='string'&&r.id.length<=60?{id:r.id}:{}),v:str(r.v,60),s:str(r.s,120)}:null,6);
  const wx=arr(o.wx&&o.wx.l,w=>w&&typeof w==='object'&&str(w.p,40)?{p:str(w.p,40),c:str(w.c,240),d:Math.round(+w.d)||0}:null,3);wx.season=str(o.wx&&o.wx.season,40);
  const scopes=arr(o.scopes,s=>s&&typeof s==='object'&&str(s.name,40)?{id:str(s.id,60),name:str(s.name,40),sign:str(s.sign,40),line:str(s.line,300)}:null,12);
  const m={};if(o.m&&typeof o.m==='object')for(const k of Object.keys(o.m).slice(0,3000))if(k.length<=60&&Number.isInteger(o.m[k])&&o.m[k]>0&&o.m[k]<1000)m[k]=o.m[k];
  const all=[lead,...second,...brief,...secs.flatMap(q=>q.st)].filter(Boolean);
  return {no,from:dspStartOf(no),to:dspStartOf(no)+DAY,live:false,frozen:true,by:str(d.by,128),title:str(o.title,DSP_NM_MAX)||'The Daily Dispatch',motto:str(o.motto,DSP_MO_MAX),
    price:clamp(Math.round(+o.price)||1,1,3),real:Math.max(0,Math.round(+o.real)||0),all,lead,second,brief,notes:arr(o.notes,t=>str(t,300)||null,4),secs,
    figs:{rows,deals:Math.max(0,Math.round(+F.deals)||0),market:str(F.market,300),prices:null},wx,scopes,letters:arr(o.letters,l=>l&&typeof l==='object'&&str(l.x,600)?{x:str(l.x,600),by:str(l.by,160)}:null,2),
    view:{h:str(o.view&&o.view.h,160),x:str(o.view&&o.view.x,600)},fix:str(o.fix,400),m};
}
function dspFetchPaper(no,reg){
  reg=reg||REG.id;const away=reg!==REG.id,k=dspPaperKey(no,reg),c=PAPERS.get(k),now=Date.now();
  /* known missing, and this page may file it now: file it (if another reader got there first, the write is refused and it is read again) */
  if(!away&&c&&c.st==='none'&&!c.tried&&dspCanFreeze(no,now)){dspFreeze(no,now);return;}
  if(c&&(c.st==='ok'||c.st==='loading'||now-(c.at||0)<DSP_PAPER_RETRY))return;
  if(!S.db||S.mode==='local'){PAPERS.set(k,{st:'none',at:now,tried:1});return;}
  PAPERS.set(k,{st:'loading',at:now,tried:c&&c.tried,was:c?c.st:''});
  /* only the paper on the page draws it again: another region's that the reader has paged past does not */
  const shown=()=>S.view==='dispatch'&&(away?dspRegShown().id===reg:reg===REG.id);
  Promise.resolve().then(()=>S.db.doc('papers/'+reg+'_'+no).get()).then(s=>{
    const d=s&&s.exists?s.data():null,E=d&&d.r===reg&&d.no===no?dspThaw(d,no):null,prev=PAPERS.get(k)||{};
    PAPERS.set(k,E?{st:'ok',E,at:Date.now()}:{st:'none',at:Date.now(),tried:prev.tried});
    if(!E&&!away&&reg===REG.id)dspFreeze(no,Date.now());
    if(shown())render();
  },()=>{PAPERS.set(k,{st:'err',at:Date.now()});if(shown())render();});
}
/* filing: only a player of this region (the rules check), never while observing, once the page has had time to hear
   the region's records, and only an edition that closed at least DSP_LAG ago (saves can land a little late) */
function dspCanFreeze(no,now){
  const n=S.nation,today=dspNoOf(now);
  return S.mode==='world'&&!OBS&&!!S.db&&!!S.uid&&!!n&&!!n.name&&!n.npc&&(n.reg||'meridian')===REG.id&&no<today&&no>=today-DSP_BACK&&now>=dspStartOf(no)+DAY+DSP_LAG&&now-DSP_T0>=DSP_WARM;
}
function dspFreeze(no,now){
  const k=dspPaperKey(no),c=PAPERS.get(k);if(!c||c.st!=='none'||c.tried||!dspCanFreeze(no,now))return;
  c.tried=1;let j='';try{j=dspPack(dspEdition(no,now));}catch(e){return;}if(!j||j.length>DSP_PAPER_MAX)return;
  const reg=REG.id;
  Promise.resolve().then(()=>S.db.doc('papers/'+reg+'_'+no).set({r:reg,no,by:S.uid,v:DSP_PACK_V,j})).then(()=>{const F=dspThaw({j,by:S.uid},no);if(F&&reg===REG.id){PAPERS.set(k,{st:'ok',E:F,at:Date.now()});if(S.view==='dispatch')render();}},
    /* most likely another reader filed it first: read theirs in a few seconds */
    ()=>{const x=PAPERS.get(k);if(x&&x.st==='none')x.at=Date.now()-DSP_PAPER_RETRY+8000;});
}
/* an admin sends an edition back, to be filed again from the records */
function dspReprint(no,reg){
  if(!S.isOwner||!S.db)return;reg=reg&&REG_BY_ID[reg]?reg:REG.id;
  Promise.resolve().then(()=>S.db.doc('papers/'+reg+'_'+no).delete()).then(()=>{PAPERS.delete(dspPaperKey(no,reg));toast(reg===REG.id?'The edition will be filed again from the records.':`The edition will be filed again by the next reader in ${REG_BY_ID[reg].the}.`);render();},()=>toast('The edition could not be sent back.'));
}

/* ───── the other regions' papers: the arrows at the top of the page go round every open region's newspaper. Only the
   reader's own region prints today's edition, worked out from the records this page holds; another region's paper is
   read from its archive (papers/), the edition the reader chose or else the newest one filed in the last week. ───── */
function dspRegs(){return REGIONS.filter(R=>R.id===REG.id||!regDisabled(R.id));}
const dspAwayOk=()=>!!S.db&&S.mode!=='local';
function dspRegShown(){const id=S.dspReg;return id&&id!==REG.id&&REG_BY_ID[id]&&dspAwayOk()&&!regDisabled(id)?REG_BY_ID[id]:REG;}
/* the paper on the page: {R, away, no}; auto when away and the reader chose no edition */
function dspShown(now){
  const today=dspNoOf(now),R=dspRegShown(),away=R!==REG,n=S.dspNo;
  if(Number.isInteger(n)&&n<today&&n>=today-DSP_KEEP&&n>=1)return {R,away,no:n};
  if(!away)return {R,away,no:today};
  /* the newest on file, fetched one day at a time: an edition nobody filed is passed over, one still being read waits */
  for(let k=today-1;k>=Math.max(1,today-DSP_BACK);k--){const c=PAPERS.get(dspPaperKey(k,R.id));if(c&&(c.st==='none'||c.st==='loading'&&c.was==='none'))continue;return {R,away,no:k,auto:true};}
  return {R,away,no:Math.max(1,today-1),auto:true,none:true};
}
function dspRegNav(R){
  const L=dspRegs();if(L.length<2||!dspAwayOk())return '';
  const i=Math.max(0,L.indexOf(R)),prev=L[(i-1+L.length)%L.length],next=L[(i+1)%L.length],home=R===REG;
  const arrow=(Q,d)=>`<button type="button" class="dsp-rg-b dsp-rg-${d}" data-act="dsp-rg" data-v="${esc(Q.id)}" aria-label="${d==='p'?'Previous':'Next'} region: the newspaper of ${esc(Q.the)}" title="${esc(Q.name)}">${d==='p'?'<span class="dsp-rg-a" aria-hidden="true">‹</span>':''}<span class="dsp-rg-nm">${esc(Q.name)}</span>${d==='n'?'<span class="dsp-rg-a" aria-hidden="true">›</span>':''}</button>`;
  const opts=L.map(Q=>`<option value="${esc(Q.id)}"${Q===R?' selected':''}>${esc(Q.name)}${Q===REG?(OBS?' (observing)':' (your region)'):''}</option>`).join('');
  return `<nav class="dsp-rg" aria-label="The regions’ newspapers">${arrow(prev,'p')}
    <div class="dsp-rg-c"><label class="u-sr" for="dsp-rg-sel">The newspaper of</label><select id="dsp-rg-sel" class="dsp-rg-sel">${opts}</select>
      <span class="dsp-rg-s">${home?(OBS?'The region you observe':'Your region'):`<button type="button" class="linkish small" data-act="dsp-rg" data-v="${esc(REG.id)}">Back to ${esc(OBS?REG.name:'your region')}</button>`} · ${i+1} of ${L.length}</span></div>
    ${arrow(next,'n')}</nav>`;
}
/* after a switch the focus stays on the control that made it */
function dspRegGo(id,focus){
  S.dspReg=id&&id!==REG.id&&REG_BY_ID[id]?id:'';S.dspMineI=0;S.dspCat='';render();dspHash();
  const el=focus&&document.querySelector(focus);if(el)el.focus();
}

/* ───── the page ───── */
const DSP_MQ=(()=>{try{return window.matchMedia('(max-width:820px)');}catch(e){return null;}})();
const dspNarrow=()=>!!(DSP_MQ&&DSP_MQ.matches);
try{if(DSP_MQ&&DSP_MQ.addEventListener)DSP_MQ.addEventListener('change',()=>{if(S.view==='dispatch')render();});}catch(e){}
function dspHidden(){try{const v=JSON.parse(localStorage.getItem(DSP_HIDE_KEY)||'[]');return new Set(Array.isArray(v)?v.filter(k=>typeof k==='string'):[]);}catch(e){return new Set();}}
function dspSetHidden(s){try{localStorage.setItem(DSP_HIDE_KEY,JSON.stringify([...s].slice(-200)));}catch(e){}}
function dspMyAds(n,now){const me=myId();return ((n&&n.dsp&&n.dsp.ads)||[]).filter(a=>a.r===REG.id&&a.t>=((n&&n.mvAt)||0)&&a.t<=now&&Math.min(a.t+DSP_AD_LIFE,a.e||Infinity)>now&&!dspAdOff(me,a.i));}
/* the classified advertisements of an edition's day, from the records (never filed), and the house's own when thin */
function dspAdsFor(no,now){
  const from=dspStartOf(no),to=from+DAY,C={no,from,to,now,live:now<to},all=allNations(),by=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  const players=all.filter(x=>!x.npc&&x.n&&x.n.name&&((x.n.mvAt||0)<to)&&((x.n.founded||0)<to)).sort(by),npcs=all.filter(x=>x.npc).sort(by);
  const ads=dspAdsOf(players,C),live=ads.filter(a=>!a.off).length;
  return {ads,jokes:live<3?dspJokes(npcs,C,3-live):[]};
}
/* boxed: a Club member's choice, vouched for by the server (finery bx) for everyone but the advertiser */
function dspBoxed(a){if(!a||!a.bx||a.joke)return false;try{return a.me?shopMember(a.t):((SHOP.bx&&SHOP.bx.get(a.id))||0)>a.t;}catch(e){return false;}}
/* a horoscope for the reader too, whoever the stars picked today */
function dspScope(x,no){const f=new Date(x.n.founded||0);return {id:x.id,name:dspClean(x.n.name,40),sign:DSP_SIGNS[isFinite(f.getTime())?f.getUTCMonth():0],line:dspT(dspPick(DSP_SCOPE,no,'hs:'+x.id),dspVars(x.n))};}
function dspScopesFor(E){
  const me=myId(),n=S.nation;let list=E.scopes.slice(0,12);
  if(n&&n.name&&!n.npc&&me&&!list.some(s=>s.id===me)&&(n.founded||0)<E.to)list=list.slice(0,11).concat([dspScope({id:me,n},E.no)]).sort((a,b)=>a.name.localeCompare(b.name)||(a.id<b.id?-1:1));
  return list;
}
/* where a story sits in the edition, for the press office */
function dspWhere(E,s){
  if(E.lead===s)return 'the lead story';if(E.second.includes(s))return 'on the front page';if(E.brief.includes(s))return 'in brief';
  const q=E.secs.find(q=>q.st.includes(s));return q?'in '+q.l:'not printed today';
}
/* ── the paper's pictures, printed in halftone ──
   A picture is an SVG plate drawn through a halftone screen: an SVG filter takes the picture's lightness, adds a 45° dot
   screen and cuts it at a threshold, so it prints as dots of the page's own ink. On a dark sheet the second filter takes
   the light parts instead, so the picture stays a positive. The lead story gets a locator map of the nation it is about
   when the story is about land (its land dark, its neighbours grey, the sea white: drawn once on a canvas), else that
   nation's flag; the other front-page stories and the top story of each section get the flag of the nation they name;
   the Great Statue's stories print the statue. Sizes: l 360×240 (7-unit screen), s 240×160 and p 240×320 (6-unit): any finer and a
   screen at one pixel per unit falls between the pixels and prints as stripes. */
const DSP_PLATE={l:[360,240,'l'],s:[240,160,'s'],p:[240,320,'s']},DSP_MAPPY=/^(War|Peace|Land|Borders|New nation|New city|Arrivals|Cities|Exploration|Home affairs)$/;
function dspHtCell(w){
  const h=w/2,G=(id,x,y)=>`<radialGradient id='${id}' gradientUnits='userSpaceOnUse' cx='${x}' cy='${y}' r='${h}'><stop offset='0' stop-color='black'/><stop offset='1' stop-color='white'/></radialGradient>`;
  /* one cell of a 45° screen: dots at the centre and the corners, each point holding its distance to the nearest dot */
  const s=`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${w}'><defs>${G('c',h,h)}${G('a',0,0)}${G('b',w,0)}${G('d',0,w)}${G('e',w,w)}</defs><rect width='${w}' height='${w}' fill='url(#c)'/>`
    +`<path d='M0,0H${h}L0,${h}Z' fill='url(#a)'/><path d='M${w},0V${h}L${h},0Z' fill='url(#b)'/><path d='M0,${w}V${h}L${h},${w}Z' fill='url(#d)'/><path d='M${w},${w}H${h}L${w},${h}Z' fill='url(#e)'/></svg>`;
  return 'data:image/svg+xml,'+s.replace(/</g,'%3C').replace(/>/g,'%3E').replace(/#/g,'%23');
}
function dspHtFilter(id,w,dark){
  /* lightness, a gentler curve (flags are mostly strong colours); on a dark sheet turned round, since ink is light there,
     and held between a light screen and dense dots so a white stripe is no solid block */
  const tone=dark?'<feFuncR type="table" tableValues=".9 .72 .56 .43 .32"/><feFuncG type="table" tableValues=".9 .72 .56 .43 .32"/><feFuncB type="table" tableValues=".9 .72 .56 .43 .32"/>'
    :'<feFuncR type="gamma" exponent=".62"/><feFuncG type="gamma" exponent=".62"/><feFuncB type="gamma" exponent=".62"/>';
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0"/>
    <feComponentTransfer result="tone">${tone}</feComponentTransfer><feImage href="${dspHtCell(w)}" x="0" y="0" width="${w}" height="${w}" preserveAspectRatio="none" result="cell"/><feTile in="cell" result="screen"/>
    <feComposite in="tone" in2="screen" operator="arithmetic" k2="1" k3="1" k4="-.46" result="sum"/><feComponentTransfer in="sum" result="bw"><feFuncR type="linear" slope="12" intercept="-5.5"/></feComponentTransfer>
    <feColorMatrix in="bw" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 0 1" result="a"/><feFlood flood-color="currentColor"/><feComposite in2="a" operator="in"/></filter>`;
}
let DSP_DEFS='';
/* the masthead's device: an engraved globe on its meridian, between two stars */
const DSP_DEVICE='<svg viewBox="0 0 120 44"><g fill="none" stroke="currentColor" stroke-width="1.15"><circle cx="60" cy="22" r="17.5"/><ellipse cx="60" cy="22" rx="7.5" ry="17.5"/><ellipse cx="60" cy="22" rx="13.5" ry="17.5"/><path d="M42.5 22h35M45.3 13h29.4M45.3 31h29.4"/><path d="M60 1.5v41" stroke-width=".9"/><circle cx="60" cy="22" r="20.5" stroke-width=".7"/><path d="M8 22h22M90 22h22" stroke-width=".8"/></g><path fill="currentColor" d="M35 22l2-1.2 1.2-2 1.2 2 2 1.2-2 1.2-1.2 2-1.2-2zM78.6 22l2-1.2 1.2-2 1.2 2 2 1.2-2 1.2-1.2 2-1.2-2z"/></svg>';
const dspHtDefs=()=>DSP_DEFS||(DSP_DEFS=`<svg class="dsp-defs" width="0" height="0" aria-hidden="true" focusable="false">${['l','s'].map(k=>dspHtFilter('dsp-ht-'+k,k==='l'?7:6,false)+dspHtFilter('dsp-htd-'+k,k==='l'?7:6,true)).join('')}</svg>`);
/* a plate: the drawing goes through the screen; marks drawn over it (a capital's dot and name) stay crisp. A map keeps the
   plain screen on a dark sheet too (dsp-ht-m): ink for land, the sea left dark, a night map rather than a negative */
function dspPlate(size,inner,label,over,map){
  const [w,h,f]=DSP_PLATE[size];
  return `<svg class="dsp-plate dsp-plate-${size}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><g class="dsp-ht ${map?'dsp-ht-m':'dsp-ht-'+f}">${inner}</g>${over||''}</svg>`;
}
/* a picture that is itself an SVG (a flag, the statue), set into the plate at its size */
const dspFit=(svg,w,h)=>String(svg).replace(/^<svg\b([^>]*)>/,(m,a)=>`<svg${a.replace(/\s(?:role|aria-label|class|width|height)="[^"]*"/g,'')} x="0" y="0" width="${w}" height="${h}" aria-hidden="true">`);
/* the locator map of a nation: its land, its neighbours and the sea, drawn once on a canvas (per territory and nation) */
const DSP_MAPS=new WeakMap();
function dspLocator(x){
  let T;try{T=territory();}catch(e){return null;}
  let memo=DSP_MAPS.get(T);if(!memo)DSP_MAPS.set(T,memo=new Map());if(memo.has(x.id))return memo.get(x.id);
  let out=null;
  try{
    const oi=T.byId[x.id],own=[];if(oi!==undefined)for(let c=0;c<MAP.N;c++)if(T.owner[c]===oi)own.push(c);
    if(own.length&&typeof document!=='undefined'){
      const cap=cellOf(x.n.loc),W=MAP.W,ref=MAP.cx[cap>=0?cap:own[0]],ux=c=>{let v=MAP.cx[c];if(v-ref>W/2)v-=W;else if(ref-v>W/2)v+=W;return v;};
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const c of own){const v=ux(c);x0=Math.min(x0,v);x1=Math.max(x1,v);y0=Math.min(y0,MAP.cy[c]);y1=Math.max(y1,MAP.cy[c]);}
      /* the land with room round it, at 3:2, never closer in than 28 hexes across */
      const pad=Math.max(x1-x0,y1-y0)*.4+4*HEX_W;let cw=Math.max(x1-x0+2*pad,28*HEX_W),ch=y1-y0+2*pad;if(cw/ch<1.5)cw=ch*1.5;else ch=cw/1.5;
      const fx=(x0+x1)/2-cw/2,fy=(y0+y1)/2-ch/2,[PW,PH]=DSP_PLATE.l,k=PW/cw,cv=document.createElement('canvas');cv.width=PW;cv.height=PH;
      const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,PW,PH);g.setTransform(k,0,0,k,-fx*k,-fy*k);
      /* two passes: every land hex a little too big in black, then each at its size in its grey, which leaves a coastline;
         the greys are picked for the screen: own land solid, neighbours about half, unclaimed land a light dot, sea none */
      const hex=(cx,cy,r)=>{g.beginPath();g.moveTo(cx+HCX[0]*r,cy+HCY[0]*r);for(let q=1;q<6;q++)g.lineTo(cx+HCX[q]*r,cy+HCY[q]*r);g.closePath();g.fill();};
      for(const pass of [0,1])for(let c=0;c<MAP.N;c++){if(MAP.T[c]<2)continue;const cy=MAP.cy[c];if(cy<fy-2*HEX_R||cy>fy+ch+2*HEX_R)continue;const o=T.owner[c];
        for(const dx of [0,-W,W]){const cx=MAP.cx[c]+dx;if(cx<fx-2*HEX_W||cx>fx+cw+2*HEX_W)continue;
          if(pass){g.fillStyle=o===oi?'#0a0a0a':o>=0?'#474747':'#8f8f8f';hex(cx,cy,HEX_R*1.06);}else{g.fillStyle='#000';hex(cx,cy,HEX_R*1.36);}}}
      const cc=cap>=0?cap:own[0];
      out={src:cv.toDataURL('image/png'),px:Math.round((ux(cc)-fx)*k*10)/10,py:Math.round((MAP.cy[cc]-fy)*k*10)/10,cap:cap>=0?dspClean(x.n.capital,40):''};
    }
  }catch(e){out=null;}
  memo.set(x.id,out);return out;
}
/* the picture for a story, as a figure with its caption; '' when it names nothing to show */
function dspPic(s,size,byId){
  if(!s)return '';
  const fig=(cls,plate,cap)=>`<figure class="dsp-pic dsp-pic-${cls}">${plate}<figcaption class="dsp-cap">${cap}</figcaption></figure>`;
  if(/Great Lighthouse/.test(s.kick||'')){try{const L=lthState(),nm=lthName(),d=Math.min(L.done,LTH_N);
    return fig(size==='l'?'p':'s',dspPlate(size==='l'?'p':'s',dspFit(lthSVG(L.done,L.frac,{}),...DSP_PLATE[size==='l'?'p':'s']),nm),`${esc(nm)}${d>=LTH_N?', lit.':`, at phase ${d+1} of ${LTH_N}: ${esc(LTH_PH[d][0].toLowerCase())}.`}`);}catch(e){return '';}}
  if(s.go==='wonder'||/Great Statue/.test(s.kick||'')){try{const W=wndState(),nm=wndName(),done=Math.min(W.done,WND_N);
    return fig(size==='l'?'p':'s',dspPlate(size==='l'?'p':'s',dspFit(wndSVG(W.done,W.frac,{}),...DSP_PLATE[size==='l'?'p':'s']),nm),`${esc(nm)}${done>=WND_N?', finished.':`, at stage ${done+1} of ${WND_N}: ${esc(WND_PH[done][0].toLowerCase())}.`}`);}catch(e){return '';}}
  const x=s.who.map(id=>byId.get(id)).find(y=>y&&y.n&&y.n.name);if(!x)return '';
  const nm=dspClean(x.n.name,40);
  if(size==='l'&&(DSP_MAPPY.test(s.kick||'')||['map','cities','explore'].includes(s.go))){const L=dspLocator(x);
    if(L){const lx=L.px>250?L.px-9:L.px+9,anchor=L.px>250?'end':'start';
      const over=`<circle class="dsp-capdot" cx="${L.px}" cy="${L.py}" r="4.2"/>${L.cap?`<text class="dsp-capname" x="${lx}" y="${L.py+4}" text-anchor="${anchor}">${esc(L.cap)}</text>`:''}`;
      return fig('l',dspPlate('l',`<image href="${L.src}" x="0" y="0" width="360" height="240" preserveAspectRatio="none"/>`,`Map of ${nm} and the land around it`,over,true),`${esc(nm)}, printed solid, and the land around it.${L.cap?` The dot marks ${esc(L.cap)}.`:''}`);}}
  let f='';try{f=flagSVG(x.n.flag,'');}catch(e){return '';}
  const [w,h]=DSP_PLATE[size];
  return fig(size,dspPlate(size,dspFit(f,w,h),'The flag of '+nm),size==='l'?`The flag of ${esc(fullName(x.n))}.`:`${esc(nm)}’s flag.`);
}
function dspStory(s,lvl,cls,byId,M,pic){
  const me=myId(),mine=s.who.includes(me),links=[];
  if(mine&&s.go&&DSP_GO[s.go])links.push(`<button class="linkish small" data-act="go" data-v="${s.go}">${DSP_GO[s.go]} →</button>`);
  for(const id of s.who){if(id===me)continue;const x=byId.get(id);if(x)links.push(`<button class="linkish small" data-act="visit" data-id="${esc(id)}">${esc(x.n.name)}</button>`);if(links.length>=4)break;}
  const dl=s.place&&cls!=='dsp-lead'?`<span class="dsp-dl">${esc(s.place)}.</span> `:'';
  return `<article class="dsp-st ${cls}${pic?' has-pic':''}${mine?' mine':''}"${mine&&M?` id="dsp-m-${M.i++}"`:''}><p class="dsp-kick"><span>${esc(s.kick||'News')}</span>${mine?'<span class="chip you">You</span>':''}</p>
    <${lvl} class="dsp-h">${esc(s.h)}</${lvl}>${pic||''}${s.b?`<p class="dsp-b${cls==='dsp-lead'&&s.b.length>=120?' dc':''}">${dl}${esc(s.b)}</p>`:''}${links.length?`<p class="dsp-links">${links.join('')}</p>`:''}</article>`;
}
/* reading it: the bell's mark, and a streak of days read in a row (Paper Round) */
function dspMarkRead(today){
  const n=S.nation;if(!n||S.mode==='readonly'||S.dspMarking||((n.dsp&&n.dsp.s)||0)>=today)return;
  S.dspMarking=1;setTimeout(()=>{S.dspMarking=0;if(!S.nation||((S.nation.dsp&&S.nation.dsp.s)||0)>=today)return;const m=clone(S.nation),d=m.dsp=Object.assign({},m.dsp||{}),last=d.s||0;
    d.rs=last===today-1?Math.min(9999,(d.rs||1)+1):1;d.rb=Math.max(d.rb||0,d.rs);d.s=today;commit(m);refreshBell(Date.now());},0);
}
/* which editions put the reader's nation on the front page: checked once a day, from the filed copy when there is one */
function dspFrontCheck(now){
  const n=S.nation,me=myId();if(!n||!n.name||n.npc||!me||S.mode!=='world'||OBS||S.dspFrontBusy)return;
  const today=dspNoOf(now),from=Math.max(((n.dsp&&n.dsp.fq)||0)+1,today-DSP_BACK,dspNoOf(n.founded||now));if(from>today-1)return;
  S.dspFrontBusy=1;
  /* a moment later, so yesterday's filed copy has usually arrived */
  setTimeout(()=>{S.dspFrontBusy=0;const n0=S.nation;if(!n0||((n0.dsp&&n0.dsp.fq)||0)>=today-1)return;let lead=0,front=0;
    try{for(let no=from;no<=today-1;no++){const E=dspFrozen(no)||dspEdition(no,Date.now()),on=s=>!!s&&s.who.includes(me);if(on(E.lead))lead++;if(on(E.lead)||E.second.some(on))front++;}}catch(e){return;}
    const m=clone(n0),d=m.dsp=Object.assign({},m.dsp||{}),t=Date.now();d.fq=today-1;
    if(lead)dspBump(m,'dsp:lead',t,lead);if(front)dspBump(m,'dsp:front',t,front);commit(m);},1500);
}
function dspBump(n,k,now,by){if(!n.tly||typeof n.tly!=='object')n.tly={};n.tlf=n.tlf||{};if(Object.keys(n.tly).length>=TALLY_MAX&&!(k in n.tly))return;n.tly[k]=(n.tly[k]||0)+(by||1);if(!n.tlf[k])n.tlf[k]=now;}

