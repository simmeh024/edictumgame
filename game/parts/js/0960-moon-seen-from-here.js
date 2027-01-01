/* ───────── the Moon, seen from here: eight early edicts about the Moon (21 November 2026) ─────────
   The owner asked for new edicts at the front of the game, so that a player finds out more about the Moon, early. Each
   tells something true about it: the one face it shows, the tides it raises in the ground, earthshine, its slow drift
   away, how it was born, moonquakes, the cold of its polar craters, and a piece of it that fell to Earth. The last ends
   with that piece in the hands of the nation's nine-year-olds, just before Class 4B writes (the prelude, SPX_AT).
   - Until the Space page is open (spOpen) they are never drawn at random (their req), and arrive in order: the first
     not yet answered or vetoed (issLast), once the nation has enacted MN_AT[k] edicts (n.ws.e, the count the letters
     and the prelude use). One at a time, and never straight after another (the latest decision is not one of them), so
     a nation already past the counts meets them spaced out. A follow-up, a letter from Willow Street or the prelude
     that is due goes first.
   - Once the page is open they are ordinary edicts: a nation that never met them may draw them like any other.
   - They are appended after every other edict, so no number moves (n.iseen keeps numbers). */
const MN_AT=[1,3,6,8,12,15,18,21];
const MN_ISSUES=[
{id:'mn-face',c:'culture',t:'The Same Face',q:'The best-selling children’s encyclopaedia in {N} says that the Moon has a “dark side”, where the Sun never shines. The astronomers of the university observatory have written in to complain. The Moon turns exactly once for each trip it makes around the world, which is why {N} only ever sees the same face of it, but its far side gets just as much sunlight as the near side. It is dark only in the sense that nobody standing in {N} has ever seen it. The publisher says the phrase sells books, and asks the government to leave the page alone.',o:[
 {t:'“Reprint the page, and put the far side of the Moon on the cover, in full sunlight,” says Minister of Health and Education {HEA}. “Children should learn that the Moon has a back, and that the back is not in the dark.”',e:{edu:2,sci:1,econ:-1},fx:'the children’s encyclopaedias of {N} have the far side of the Moon on the cover, in full sunlight'},
 {t:'“Let the children see for themselves,” says amateur astronomer Wilhelmina Achterberg-Osei. “A telescope night at every school, and a prize for the first child in each class who can explain why the Moon never turns round.”',e:{edu:1,sci:1,happy:1,tax:1},fx:'every school in {N} holds a telescope night once a term, and the children can explain why the Moon never turns round'},
 {t:'“The dark side is a figure of speech, like a broken heart,” says the Poet Laureate, Ambrose Fenwick-Darko. “Nobody corrects a love song with a stethoscope. Leave the poets their Moon.”',e:{culture:2,econ:1,edu:-1},fx:'the encyclopaedias of {N} still give the Moon a dark side, with a footnote the astronomers wrote themselves'}]},
{id:'mn-tide',c:'nature',t:'The Ground Is Breathing',q:'The national survey office has found that its measuring posts in {CAP} rise and fall by up to a third of a metre twice a day, and so does the rest of {N}, with everybody standing on it. Nobody had noticed, because everything goes up and down together. The cause is the Moon, which pulls on the solid ground just as it pulls on the sea. At sea the tides are simply taller, and they come about fifty minutes later each day, because the Moon rises about fifty minutes later. The surveyors want to know which height the official maps should give.',o:[
 {t:'“Measure everything at both tides and print the average,” says Surveyor General Cornelius Abernathy-Mensah. “A map should be right at lunchtime and at midnight, whatever the Moon is doing.”',e:{sci:2,cons:1,tax:1},fx:'every height on the official maps of {N} is the average of the Moon’s high tide in the ground and its low one'},
 {t:'“Put a tide table on the back of every bus ticket,” says harbour master Ingrid Solberg-Achebe. “One for the sea and one for the ground. If the Moon is lifting the whole country, people should know when.”',e:{edu:1,happy:1,tour:1},fx:'every bus ticket in {N} carries the day’s tides, for the sea and for the ground under it'},
 {t:'“A mountain is as high as the signpost says it is,” says Minister of Public Works {WRK}. “I am not repainting thirty thousand signposts because the Moon cannot keep still.”',e:{cons:2,econ:1,sci:-1},fx:'the signposts of {N} give the same heights as ever, whatever the Moon is doing to the ground beneath them'}]},
{id:'mn-earthshine',c:'nature',t:'The Old Moon in the New Moon’s Arms',q:'All week a thin crescent Moon has hung over {CAP} at dusk, with the rest of its round face showing as a faint grey ghost, which country people call the old moon in the new moon’s arms. A painter worked out the reason some five hundred years ago: the dark part is lit by sunlight bouncing off the Earth. The meteorologists at the university say that this earthshine is brighter when there is more cloud over the world, so measuring it every night would tell them whether the planet is sending more sunlight back into space, or less. They would like a small telescope on a mountain.',o:[
 {t:'“One small telescope, one mountain, every clear night for ten years,” says climatologist Dr. Henrietta Valdés-Okoro. “The Moon is a mirror held up to the whole planet. Somebody in {N} should be reading it.”',e:{sci:2,env:1,tax:1},fx:'a telescope on a mountain in {N} measures the earthshine on the Moon every clear night, to learn how much sunlight the world sends back'},
 {t:'“Switch off the streetlights on crescent evenings, so that everybody can see it,” says Councillor Barnaby Quist of the Dark Skies League. “Half of {CAP} has never seen the old moon at all.”',e:{env:2,happy:1,safety:-1},fx:'the streetlights of {N} go out on crescent evenings, so that everybody can see the old moon in the new moon’s arms'},
 {t:'“Make it a holiday,” says Minister of Culture {CUL}. “Lanterns, a crescent-shaped pastry and an evening off work. The scientists are welcome to come.”',e:{culture:2,happy:1,econ:-1},fx:'the Evening of the Old Moon is a {D} holiday, with lanterns and a crescent-shaped pastry'}]},
{id:'mn-leaving',c:'tech',t:'The Moon Is Leaving',q:'“THE MOON IS LEAVING US,” said the front page of the {CAP} Evening Courier on Tuesday, and the switchboards have been busy ever since. The story is true, but slow. The Moon drifts about four centimetres further from the Earth every year, about as fast as a fingernail grows, and it has been drifting for billions of years. It was measured by firing lasers at mirrors left on the Moon by the first people to walk there: of every hundred million billion particles of light sent up, about one comes back. The university would like a laser of its own.',o:[
 {t:'“Give us the laser,” says Professor Ottoline Haverkamp-Diallo of the university observatory. “If the Moon is going somewhere, {N} should know how far, to the millimetre, every clear night.”',e:{sci:3,tax:1,econ:-1},fx:'a {D} laser fires at the mirrors on the Moon every clear night, and catches about one particle of light in a hundred million billion'},
 {t:'“Calm everybody down,” says Minister of Health and Education {HEA}. “One poster: the Moon is leaving at the speed of a growing fingernail, and it will still be there for your grandchildren’s grandchildren’s grandchildren.”',e:{edu:2,happy:1},fx:'posters across {N} explain that the Moon is leaving at the speed of a growing fingernail, and that nobody need pack'},
 {t:'“Then we must give it a reason to stay,” says Mrs. Dorothea Plumtree, founder of the Society for Lunar Retention. “A song, sung to the Moon by the whole nation once a month. It has worked on my cats.”',e:{weird:3,culture:1,sci:-1},fx:'once a month the people of {N} sing to the Moon, in the hope that it will reconsider'}]},
{id:'mn-origin',c:'culture',t:'Where the Moon Came From',q:'The National Museum in {CAP} is building a hall about the Moon, and its trustees cannot agree on the first wall. Most scientists think the Moon was born about four and a half billion years ago, when a body the size of a small planet struck the young Earth and the wreckage gathered into a ball. Moon rock and Earth rock are so alike, down to the kinds of oxygen in them, that they might be twins. The young Moon sat much closer than it does now and looked many times larger in the sky. The trustees have three drafts for the wall.',o:[
 {t:'“Paint the collision across the whole back wall, as large as the wall allows,” says curator Dr. Magnus Ellery-Asante. “Children should walk in and see where the Moon came from: one enormous crash, then a very long tidy-up.”',e:{edu:2,sci:1,tax:1},fx:'the Moon Hall of the {D} National Museum opens with a painting of the crash that made the Moon, forty metres wide'},
 {t:'“Put every theory ever proposed on the wall, side by side, and let the visitors vote,” says trustee Rupert Ashdown-Kariuki. “A museum should start an argument, not end one.”',e:{pol:1,happy:1,sci:-1},fx:'visitors to the {D} National Museum vote on where the Moon came from, and the great crash leads, narrowly ahead of a giant cheese'},
 {t:'“Begin with our own story of the Moon,” says folklorist Agathe Nwosu-Lindqvist. “Our grandmothers had an account of it long before there were laboratories. The science can have the second room.”',e:{culture:2,relig:1,sci:-1},fx:'the Moon Hall of the {D} National Museum opens with the old {D} story of the Moon, and the science is in the second room'}]},
{id:'mn-quake',c:'tech',t:'The Moon Rang Like a Bell',q:'A geophysicist at the university has found the recordings made by the instruments the first crews left on the Moon, and one of them was played on the radio. When a spacecraft that had finished its work was crashed into the Moon on purpose, the whole Moon shook for nearly an hour, ringing like a bell, because its dry, cold rock hardly muffles a tremor. The Moon has quakes of its own as well, some lasting ten minutes, and it is very slowly shrinking as its insides cool, wrinkling like a grape on its way to becoming a raisin. The recording is now the most requested piece on {D} radio.',o:[
 {t:'“Fund a moonquake study,” says geophysicist Dr. Tobias Ferreira-Hallström. “Whoever builds on the Moon first will need to know where it shakes. Better that {N} knows before anybody else.”',e:{sci:2,safety:1,tax:1},fx:'{D} geophysicists keep a map of every moonquake ever recorded, for whoever builds on the Moon first'},
 {t:'“Press it as a record,” says producer Lulu Marchetti-Owusu. “The Moon, ringing for nearly an hour, uncut. Every copy sold buys a telescope for a school.”',e:{culture:2,edu:1,weird:1},fx:'the recording of the ringing Moon is a {D} best-seller, and every copy sold has bought a telescope for a school'},
 {t:'“If {N} ever builds there, it builds to quake rules,” says Minister of Public Works {WRK}. “Write the building code for the Moon now, while nobody is in a hurry.”',e:{safety:2,cons:1,econ:-1},fx:'{N} has a building code for the Moon, with a whole chapter on moonquakes and nothing yet to build'}]},
{id:'mn-cold',c:'world',t:'Colder Than Pluto',q:'Near the Moon’s poles there are craters whose floors have not seen sunlight for billions of years. Down there, at around minus 240 degrees, are some of the coldest places ever measured around the Sun, colder than the surface of Pluto, and some of them hold ice: water, frozen in the dark, some of it perhaps since before there were fish on Earth. A {D} mining company has announced that it means to own some of it, and has begun selling shares. The foreign ministry points out that an old treaty, signed by most of the world’s nations, says that nobody may claim the Moon.',o:[
 {t:'“Keep to the treaty, and say so out loud,” says Foreign Minister {FOR}. “The Moon belongs to nobody, and its ice belongs to whoever is thirsty there first.”',e:{pol:1,happy:1,econ:-1},fx:'{N} has declared that nobody may own the Moon, and the mining company’s shares are now collectors’ items'},
 {t:'“Let them sell shares,” says stockbroker Maximilian Oyelaran-Voss. “Nobody may own the Moon, but nobody said a word about owning a company that hopes to.”',e:{econ:2,wealth:1,corrupt:1},fx:'shares in a {D} company that hopes one day to melt ice on the Moon change hands in {CAP}, at prices nobody can explain'},
 {t:'“Fund the science first,” says glaciologist Dr. Signe Abara-Lindgren. “Ice that old is a diary of the whole solar system. Before anybody melts it, somebody should read it.”',e:{sci:2,edu:1,tax:1},fx:'{D} scientists are working out how to read the ancient ice of the Moon’s poles before anybody melts it'}]},
{id:'mn-piece',c:'econ',t:'A Piece of the Moon',q:'A dealer has brought a grey stone the size of a fist to the National Museum in {CAP} and named a price. It is a piece of the Moon. A large impact blasted it off the surface long ago, and it drifted through space until it fell into a desert on Earth, where a camel herder picked it up. Only a few hundred such stones are known. Its broken face shows the dust that the Moon’s first visitors complained about: as sharp as powdered glass, it clung to everything and smelled, they said, like spent gunpowder. Gram for gram, the dealer wants several times the price of gold.',o:[
 {t:'“Buy it, and put it where everybody can see it,” says museum director Constance Achebe-Rowntree. “There is only one Moon. The least {N} can do is own a small piece of it.”',e:{culture:2,tour:1,tax:1},fx:'a piece of the Moon is the star of the {D} National Museum, in a case that children press their noses against'},
 {t:'“The market has set a price, and the market can pay it,” says Finance Minister {FIN}. “Let a collector buy it. The Moon is not going anywhere, apart from four centimetres a year.”',e:{econ:1,wealth:1,culture:-1},fx:'a piece of the Moon sits in a private collection in {CAP}, and the Treasury has kept its money'},
 {t:'“Buy it, then let every child hold it,” says science teacher Ruth Mwangi-Thorsen. “Not behind glass. A thing from the Moon should be held, once, by every nine-year-old in {N}.”',e:{edu:2,sci:1,tax:1},fx:'a piece of the Moon tours the schools of {N} in a padded case, and every nine-year-old gets to hold it once'}]}];
const mnReq=n=>spOpen(n);
for(const is of MN_ISSUES){is.req=mnReq;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;ISSUES_RANDOM.push(is);}
const MN_N=MN_ISSUES.length,MN_IDS=MN_ISSUES.map(is=>is.id),mnK=id=>MN_IDS.indexOf(id);
/* the Moon edict this nation waits for (its place, 0 to 7), or -1: only before the Space page opens, the first not yet
   answered or vetoed, once the nation has enacted its count of edicts */
function mnNext(m){
  if(!m||m.npc||!m.name||spOpen(m,m.issueClock))return -1;
  const seen=issLast(m),e=mcEdicts(m);
  for(let k=0;k<MN_N;k++){if(seen.has(MN_IDS[k]))continue;return e>=MN_AT[k]?k:-1;}
  return -1;
}
/* due at this slot: none of them on the desk, and the latest decision was not one of them */
function mnDue(m){
  const k=mnNext(m);if(k<0||(m.inbox||[]).some(x=>mnK(x.id)>=0))return -1;
  const a=m.answered||[],last=a[a.length-1];return last&&mnK(last.id)>=0?-1:k;
}
nextEntry=(f=>function(m){
  const k=mnDue(m);
  if(k<0||wsChainDue(m)||wsDue(m)||spPreDue(m,m.issueClock))return f.apply(this,arguments);
  return {id:MN_IDS[k],at:m.issueClock};
})(nextEntry);
/* the tag on the card and the edict: “The Moon · 3 of 8” */
edictTopicBadge=(f=>function(is){const k=is?mnK(is.id):-1;return f.apply(this,arguments)+(k>=0?`<span class="edict-moon">The Moon · ${k+1} of ${MN_N}</span>`:'');})(edictTopicBadge);
/* Coming up (tutComing): the next one, while its count is not reached */
TUT_PATH.moon='<path d="M15.5 3.6A8.6 8.6 0 1 0 20.4 17 7 7 0 0 1 15.5 3.6z"/>';
function mnComing(n){
  if(!n||n.npc||spOpen(n))return null;
  const seen=issLast(n);let k=0;while(k<MN_N&&seen.has(MN_IDS[k]))k++;
  if(k>=MN_N||(n.inbox||[]).some(x=>mnK(x.id)>=0))return null;
  const need=MN_AT[k],have=Math.min(mcEdicts(n),need);
  return have<need?{ic:'moon',t:`${k?'Next':'First'} edict about the Moon`,d:`after ${need===1?'your first edict':need+' edicts'} · ${have} of ${need}`,p:have/need}:null;
}
/* How to play: the Space page's own section says they come first */
{const h=HELP_EXT.find(x=>x&&x.k==='space-page');if(h&&typeof h.body==='function'){const b=h.body;
  h.body=n=>String(b(n)).replace('Until then Space is not in the menu.</p>',`Until then Space is not in the menu.</p><p>Before it come ${MN_N} edicts about the Moon, one every few among your first ${MN_AT[MN_N-1]}, each with something true about it: the one face it shows, the tides it raises in the ground beneath you, the ice in its darkest craters. Once the page is open, any you have not met may turn up like any other edict.</p>`);}}
/* the browser tests' window into them (EDICTUM_PROBE.mn) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mn={ISSUES:MN_ISSUES,AT:MN_AT,IDS:MN_IDS,next:mnNext,due:mnDue,coming:mnComing};}catch(e){}

/* ───────── achievements, round five (14 November 2026): treaties, alliance pacts and projects, diplomatic gifts,
   letters and goodwill, city titles and walls, war, portraits, Mars and the belt, field digs, and moving region ─────────
   54 achievements for parts of the game that had few or none. Most read what the record or the region already holds:
   treaties and alliance relations as the server keeps them (TY.docs, the alliance's rel and pj), a city's title (blkTi)
   and walls, the portrait records (rpt, cpt, cdc, ptu), the colonies in space and the dig collections. Two things leave
   no lasting trace, so the tally keeps them, in a hook that runs before the honours office looks (as the tally itself
   does): diplomatic gifts sent (gft, gft:k:<kind>, gft:to:<nation>) and answered (gfr), whose lists keep only the last
   sixty days, and a treaty broken at once (tybrk), which tyPenalty marks on the save it makes (n._trb, dropped by its
   own hook later in the same save). A record whose gifts were never counted (no gfv) counts the gifts it still holds.
   It sits here, at the end, because its goals and words read constants from all over the script (PT_LOCK, AL_PJ). */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||!n.name||!n.tly||typeof n.tly!=='object')return [];
  const T=n.tly,bump=(k,t)=>gbBump(n,k,1,t||now);
  let all=false;if(!T.gfv){if(Object.keys(T).length>=TALLY_MAX)return [];T.gfv=1;all=true;}
  const os=new Set(all?[]:gfSent(old).map(g=>g.id)),or=new Set(all?[]:gfReplies(old).map(r=>r.id));
  for(const g of gfSent(n))if(!os.has(g.id)){bump('gft',g.t);bump('gft:k:'+g.k,g.t);bump('gft:to:'+g.to,g.t);}
  for(const r of gfReplies(n))if(!or.has(r.id))bump('gfr',r.t);
  if(n._trb)bump('tybrk',now);
  return [];
});
/* treaties between nations: those in force now (an ending one counts until its notice runs out) */
const aTyLive=x=>achM(x,'ty',()=>{try{const id=x.me?myId():x.id;return tyList(id).filter(T=>tyLive(T,x.now));}catch(e){return [];}});
const aTyK=(x,k)=>aTyLive(x).filter(T=>T.k===k).length;
/* Belt and Braces and Every Seal Affixed name the first three kinds; joint military training (later) is not asked of them */
const TY_ACH=['nap','trade','research'],TY_ALL=TY_ACH.reduce((s,k)=>s+TY_RULES.max[k],0);
achDef('dip','dip-ty1','b','Signed and Sealed','Have a treaty in force with another nation: a non-aggression pact, a trade agreement, a research pact, joint military training or open skies.',1,x=>aTyLive(x).length);
achDef('dip','dip-tyall','s','Belt and Braces','Have a non-aggression pact, a trade agreement and a research pact in force at once.',TY_ACH.length,x=>new Set(aTyLive(x).map(T=>T.k).filter(k=>TY_ACH.includes(k))).size);
achDef('dip','dip-tynap4','s','Live and Let Live','Have 4 non-aggression pacts in force at once.',4,x=>aTyK(x,'nap'));
achDef('dip','dip-tytr3','s','Most Favoured Nation',`Have ${TY_RULES.max.trade} trade agreements in force at once, as many as a nation may.`,TY_RULES.max.trade,x=>aTyK(x,'trade'));
achDef('dip','dip-tyrs3','s','Republic of Letters',`Have ${TY_RULES.max.research} research pacts in force at once, as many as a nation may.`,TY_RULES.max.research,x=>aTyK(x,'research'));
achDef('dip','dip-tyfull','g','Every Seal Affixed',`Fill every place for treaties at once: ${TY_RULES.max.nap} non-aggression pacts, ${TY_RULES.max.trade} trade agreements and ${TY_RULES.max.research} research pacts.`,TY_ALL,x=>TY_ACH.reduce((s,k)=>s+Math.min(aTyK(x,k),TY_RULES.max[k]),0));
achDef('dip','dip-tyold','s','Pacta Sunt Servanda','Keep a treaty in force for 30 days.',30,x=>Math.floor(aTyLive(x).reduce((m,T)=>Math.max(m,T.at>0?(x.now-T.at)/DAY:0),0)));
achDef('dip','dip-tybrk','b','A Scrap of Paper','Break a treaty at once, without giving notice.',1,x=>aT(x,'tybrk'),{sec:'Some promises are written in pencil.'});
/* alliances: their pacts and rivalries with other alliances, and their projects */
const aAlSrv=x=>{try{const A=allianceOf(x.id);return A&&A.srv?A:null;}catch(e){return null;}};
const AL_PJ_ALL=Object.values(AL_RULES.projects).reduce((s,p)=>s+p.max,0);
achDef('dip','dip-alpact','s','Entente Cordiale','Belong to an alliance that has a pact with another alliance.',1,x=>{const A=aAlSrv(x);return achYes(A&&Object.values(A.doc.rel||{}).some(r=>alRelLiveG(r,x.now)));},{fm:'bool',mp:1});
achDef('dip','dip-alrival','b','Needle Match','Belong to an alliance with a rival: another alliance it has named, or one that has named it.',1,x=>{const A=aAlSrv(x);return achYes(A&&Object.values(A.doc.rel||{}).some(r=>r&&r.k==='rival'));},{fm:'bool',mp:1});
achDef('dip','dip-alnew','g','Beacons, Books and Chronicles',`Belong to an alliance that has built ${AL_PJ.beacon[0]}, an ${AL_PJ.academy[0]} and a ${AL_PJ.chronicle[0]}.`,3,x=>{const A=aAlSrv(x);return A?['beacon','academy','chronicle'].filter(k=>num0(A.doc.pj&&A.doc.pj[k])>0).length:0;},{mp:1});
achDef('dip','dip-alpjall','g','Built to Last',`Belong to an alliance that has built every one of its ${Object.keys(AL_RULES.projects).length} projects to the last level.`,AL_PJ_ALL,x=>{const A=aAlSrv(x);return A?Object.entries(AL_RULES.projects).reduce((s,[k,p])=>s+Math.min(num0(A.doc.pj&&A.doc.pj[k]),p.max),0):0;},{mp:1});
/* diplomatic gifts (the tally above) */
achDef('dip','dip-gf1','b','A Small Token','Send another nation a diplomatic gift: a postcard, a banknote or the national dish.',1,x=>aT(x,'gft'));
achDef('dip','dip-gfkinds','b','Something for Everyone','Send every kind of diplomatic gift: a postcard, a banknote and the national dish.',Object.keys(GF_KINDS).filter(k=>k!=='chq').length,x=>aKeys(x,'gft:k:'));
achDef('dip','dip-gf25','s','Hamper Season','Send 25 diplomatic gifts.',25,x=>aT(x,'gft'));
achDef('dip','dip-gfto10','s','On Everyone’s List','Send diplomatic gifts to 10 different nations.',10,x=>aKeys(x,'gft:to:'));
achDef('dip','dip-gf100','g','Generous to a Fault','Send 100 diplomatic gifts. The post office has opened a counter just for you.',100,x=>aT(x,'gft'));
achDef('dip','dip-gfthx','b','Thank-You Note','Answer a diplomatic gift that another player sent you.',1,x=>aT(x,'gfr'),{mp:1});
achDef('dip','dip-gfthx25','s','Gracious Recipient','Answer 25 diplomatic gifts.',25,x=>aT(x,'gfr'),{mp:1});
/* letters, and goodwill */
achDef('dip','dip-dm15','s','The Diplomatic Bag','Write to 15 different nations.',15,x=>aKeys(x,'dm:'));
achDef('dip','dip-dm100','g','Prolific Correspondent','Send 100 letters.',100,x=>aT(x,'dm'));
achDef('dip','dip-gw40','s','Thick as Thieves',`Build goodwill of ${GW_MAX} with another nation, the most there is.`,GW_MAX,x=>Math.max(0,...Object.values(x.n.gw||{}).filter(v=>typeof v==='number'&&isFinite(v))));
/* city titles (BLK_TI: a finished building on every block, and at least so many blocks) */
const aTitles=x=>(x.n.cities||[]).map(c=>{try{return blkTi(c);}catch(e){return 0;}});
/* a title's step by its name (the ladder grew below Town and above Metropolis on 11 December 2026), its words, and how
   many cities hold it or more */
const tiStep=nm=>BLK_TI.findIndex(t=>t.n===nm)+1;
const tiWords=nm=>`a finished building on every block, and at least ${BLK_TI[tiStep(nm)-1].at} blocks`;
const aTiN=(x,nm)=>aTitles(x).filter(t=>t>=tiStep(nm)).length;
achDef('land','land-ti1','b','Town Charter',`Have a city earn the title of Town: ${tiWords('Town')}.`,1,x=>aTiN(x,'Town'));
achDef('land','land-ti2','s','Civic Ambition',`Have a city earn the title of Great City: ${tiWords('Great City')}.`,1,x=>aTiN(x,'Great City'));
achDef('land','land-ti3','g','The Big Smoke',`Have a city earn the title of Metropolis: ${tiWords('Metropolis')}.`,1,x=>aTiN(x,'Metropolis'));
achDef('land','land-ti3x3','p','Bright Lights','Have three cities with the title of Metropolis.',3,x=>aTiN(x,'Metropolis'));
achDef('land','land-tiall','g','Chartered Realm','Have at least five cities, every one of them a Town or more.',1,x=>{const t=aTitles(x);return achYes(t.length>=5&&t.every(v=>v>=tiStep('Town')));},{fm:'bool'});
/* city walls */
const aWalls=x=>(x.n.cities||[]).map(c=>{try{return cxWallLv(c,x.now);}catch(e){return 0;}});
const WALL_TOP=CX_WALL.length-1;
achDef('war','war-wall1','b','Stone by Stone','Build walls around a city.',1,x=>aWalls(x).filter(v=>v>=1).length);
achDef('war','war-wall3','s','Curtain Wall',`Raise a city’s walls to level ${WALL_TOP}, the highest.`,1,x=>aWalls(x).filter(v=>v>=WALL_TOP).length);
achDef('war','war-wall5','g','Ring of Stone',`Have walls at level ${WALL_TOP} around five cities.`,5,x=>aWalls(x).filter(v=>v>=WALL_TOP).length);
/* war */
const aFoes=x=>achM(x,'foes',()=>{const s=new Set();for(const k of Object.keys(x.n.tly||{}))if(/^(war|npcwar):/.test(k))s.add(k.split(':').slice(1).join(':'));for(const k of Object.keys(x.n.wars||{}))s.add(k);return s.size;});
achDef('war','war-declare5','s','Habitual Belligerent','Declare war 5 times.',5,x=>aT(x,'log:war'));
achDef('war','war-fronts3','g','Three Fronts','Be at war with three nations at once.',3,aFronts);
achDef('war','war-foes8','g','Enemies Everywhere','Fight wars against 8 different nations.',8,aFoes);
achDef('war','war-lost10','s','Tactical Retreat','Lose 10 hexes in war.',10,x=>aT(x,'lostc'),{sec:'Somebody else is redrawing your border, one hex at a time.'});
/* portraits of state */
const aPtLocks=x=>Array.isArray(x.n.ptu)?new Set(x.n.ptu.filter(id=>PT_LOCK[id])).size:0;
const PT_LOCK_N=Object.keys(PT_LOCK).length;
achDef('cab','cab-pt1','b','A Good Likeness','Give your head of government a face of their own in Customise › Portraits.',1,x=>{const r=!x.npc&&x.n.rpt;return achYes(!!r&&(!!(r.l&&Object.keys(r.l).length)||!!r.i||!!r.r||!!r.k));},{fm:'bool'});
achDef('cab','cab-ptcab','s','The Group Portrait',`Give every one of your ${PF_KEYS.length} ministers a look of their own in Customise › Portraits.`,PF_KEYS.length,x=>{if(x.npc)return 0;const c=cabOf(x.n),p=x.n.cpt||{};return PF_KEYS.filter(k=>c[k]&&p[k]&&p[k].n===c[k].nm).length;});
achDef('cab','cab-ptcode','b','Dress Code','Choose a dress code for your cabinet in Customise › Portraits.',1,x=>achYes(!x.npc&&!!ptCodeOf(x.n)),{fm:'bool'});
achDef('cab','cab-ptnick','s','Known to the People','Give your head of government a nickname they earned in office.',1,x=>achYes(!x.npc&&!!ptNick(x.n)),{fm:'bool'});
achDef('cab','cab-ptsit','b','Sitting for the Painter','Answer the court painter’s edict, whatever you ask to have painted.',1,x=>aAns(x,a=>a.o>=0&&a.id===PT_ISSUES[0].id));
achDef('cab','cab-ptlock5','s','Earned Finery','Earn 5 of the portrait pieces that only deeds unlock: hats, dress, rings and details.',5,aPtLocks);
achDef('cab','cab-ptlock','g','The Painter’s Favourite',`Earn ${PT_LOCK_N} of the portrait pieces that deeds unlock.`,PT_LOCK_N,aPtLocks);
/* Mars, as the Moon's honours read the Moon */
const achMars=x=>achM(x,'sp:mars',()=>{const o=!x.npc&&x.n.sp&&x.n.sp.mars;return o?spColony(SPB.mars,o,x.n.sp.tf):null;});
const achMarsC=x=>achM(x,'sp:marsC',()=>{if(!achMars(x))return null;const C=spWorld(SPB.mars).byId[x.me?myId():x.id];return C&&C.ok?C:null;});
const achMarsRun=(x,k)=>{const col=achMars(x);return col?col.blds.filter(b=>b.k===k&&b.d<=x.now).length:0;};
achDef('exp','sp-mars1','b','A Million Martians','Grow your Mars colony to a million people.',1,x=>achYes(!x.npc&&spMileHit(x.n,'mars',0)),{fm:'bool'});
achDef('exp','sp-mars10','s','Ten Million Under Red Skies','Grow your Mars colony to ten million people.',1,x=>achYes(!x.npc&&spMileHit(x.n,'mars',1)),{fm:'bool'});
achDef('exp','sp-mars-t50','s','Red Acres','Hold 50 tiles on Mars.',50,x=>{const C=achMarsC(x);return C?C.held.length:0;});
achDef('exp','sp-mars-cm8','s','Canyon Country',`Run ${SP_BLDS.mars.cm.max} Canyon Mines in your Mars colony.`,SP_BLDS.mars.cm.max,x=>achMarsRun(x,'cm'));
achDef('exp','sp-mars-os','g','Olympus Calling','Open the Olympus Spaceport on the slopes of a Martian volcano.',1,x=>achYes(achMarsRun(x,'os')),{fm:'bool'});
achDef('exp','sp-mars-all','g','A Second Home','Run one of every kind of building in your Mars colony.',Object.keys(SP_BLDS.mars).length,x=>Object.keys(SP_BLDS.mars).filter(k=>achMarsRun(x,k)).length);
achDef('exp','sp-mars-nb','s','Martian Neighbours','Have the colonies of two other nations border yours on Mars.',2,x=>{const C=achMarsC(x);return C?spNbrs(SPB.mars,C).length:0;});
/* the asteroid belt */
achDef('exp','bt-rs-all','g','The Whole Syllabus',`Finish all ${BT_RS.length} nodes of mining research for the belt.`,BT_RS.length,x=>!x.npc&&x.n.belt?btCount(x.n.belt.rd):0);
achDef('exp','bt-plat3','g','Thrice Struck','Strike platinum three times in the asteroid belt.',3,x=>{if(x.npc||!x.n.belt)return 0;const a=btWho(x);return a?a.strikes.length:0;});
/* the Museum's field digs */
const aDigs=x=>{try{return DIG_SETS.slice(0,2).map(sid=>[digHeld(x.n,sid),digSet(sid).items.length]);}catch(e){return [];}};
achDef('mus','mus-dig1','b','Trowel and Brush','Bring back an artefact from a field dig.',1,x=>aDigs(x).reduce((s,[h])=>s+h,0));
achDef('mus','mus-dighalf','s','Halfway Down the Trench','Find half of either field dig collection.',1,x=>achYes(aDigs(x).some(([h,L])=>L>0&&h*2>=L)),{fm:'bool'});
achDef('mus','mus-digall','g','Down to Bedrock','Complete both field dig collections, every artefact the diggers can find.',2,x=>aDigs(x).filter(([h,L])=>L>0&&h>=L).length);
/* moving region */
achDef('odd','odd-move','b','New Horizons','Move your nation to another region.',1,x=>Math.max(aT(x,'log:move'),x.npc?0:num0(x.n.mvN)));

const hot=window.claude&&window.claude.hot;
/* ───────── achievements: the new city titles and World Cities (11 December 2026) ─────────
   The owner: "add achievements, 1 world city, 5 land credits and an achievement, 3 world cities, achievement + 10 land
   credits, 5 world cities, unique customization, 10 world cities, 20, unique customization and platinum achievement, 50
   world cities = obsidian achievement and 3 unique customization". The land credits are the achievements' own (lc, in
   place of the tier's: achLc); the Obsidian one is a secret until it is earned, as every Obsidian is. The new steps
   below Town and between the old ones have one each, as Town, Great City and Metropolis have (round five). */
achDef('land','land-tivil','b','Parish Pump',`Have a city earn the title of Village: ${tiWords('Village')}.`,1,x=>aTiN(x,'Village'));
achDef('land','land-tismall','b','Main Street',`Have a city earn the title of Small Town: ${tiWords('Small Town')}.`,1,x=>aTiN(x,'Small Town'));
achDef('land','land-ticity','s','City Limits',`Have a city earn the title of City: ${tiWords('City')}.`,1,x=>aTiN(x,'City'));
achDef('land','land-timega','g','Concrete Horizon',`Have a city earn the title of Megalopolis: ${tiWords('Megalopolis')}.`,1,x=>aTiN(x,'Megalopolis'));
achDef('land','land-wc1','g','Centre of the World',`Have a city earn the title of World City: ${tiWords('World City')}.`,1,x=>aTiN(x,'World City'),{lc:5});
achDef('land','land-wc3','g','Global Village','Have three World Cities.',3,x=>aTiN(x,'World City'),{lc:10});
achDef('land','land-wc5','g','Skyline Collector','Have five World Cities.',5,x=>aTiN(x,'World City'),{u:'t-cosmo'});
achDef('land','land-wc10','p','A World of Cities','Have ten World Cities.',10,x=>aTiN(x,'World City'),{lc:20,u:'a-platinum'});
achDef('land','land-wc50','o','Ecumenopolis','Have fifty World Cities: one city from end to end of the world.',50,x=>aTiN(x,'World City'),{u:'c-skyline',us:['t-spires','a-citylights'],sec:OBS_HINT});
/* ───────── city sieges (7 December 2026) ─────────
   The owner: "each city to take over needs a siege, but base this on the population of the city, <1m only 30m, between
   1 and 3m 1hr, above 3m 2,5 hours. Force push an edict that can add or delay the timer with 50%, write 50 different
   edicts to make it more random".
   Every enemy city but a capital (whose siege is the day-long one of war, round two) is besieged before the battle that
   takes it. Selected on the map, its panel offers "Lay siege" where Attack was. The referee keeps the siege
   (functions/index.js csiege, csieges/), timed by the people living on the hex as this game counts them (ppHex, the
   panel's "People living here"): under a million 30 minutes, one to three million an hour, more than three million two
   and a half hours (csgMsFor; functions/war-rules.js csgMs). Once it is ready the Attack button is back for CSG_HOLD; the
   referee refuses a battle for the city without it (why 'csiege'). A raid takes no land and needs no siege; a battle
   for a city says so (ct: 1, attack()).
   Laying a siege puts one of 50 edicts (CSG_ISSUES) on the besieger's desk at once, drawn by the siege's id from those
   not answered lately. Each motion hastens the siege by half (sg 0.5) or draws it out by half again (sg 1.5); a gamble
   carries one for its win (sg) and one for its loss (g.sg). The answer goes to the referee (csiegeAdj), once, before the
   siege is ready; an edict still on the desk when its siege is ready, or taken, is struck off unanswered (syncInbox).
   The desk entry carries its siege: sg the id, sc the city, sn its nation, s0 when it began, ms how long it takes.
   A local game keeps its sieges in this browser (localStorage CSG_LS). */
const CSG_HOLD=24*3600000,CSG_MULTS=[0.5,1.5],CSG_MAX_ON=8,CSG_LS='edictum-csg';
const CSG_IC='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 21V9h2.5V6h2v3h1.5V6h2v3h1.5V6h2v3H19v12z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 21v-4.5a2 2 0 0 1 4 0V21" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
function csgMsFor(p){p=+p||0;return p<1?30*60000:p<=3?3600000:2.5*3600000;}
function csgDurWord(ms){return ms<=30*60000?'30 minutes':ms<=3600000?'an hour':'two and a half hours';}
/* its work done, as much later as a ceasefire stopped it (wrStill); the assault never goes in before that is over */
function csgDone(s){return (+(s&&s.t)||0)+regMs((+(s&&s.ms)||0)*(s&&CSG_MULTS.includes(s.m)?s.m:1))+((s&&s.pz)||0);}
function csgReady(s){return Math.max(csgDone(s),s&&s.cp?s.cp.x:0);}
function csgLive(s,now){return !!s&&s.st==='on'&&now<=csgDone(s)+regMs(CSG_HOLD);}
const CSG={docs:new Map(),rev:0,unsub:null,reg:'',busy:-1,timer:0,loaded:false,key:''};
function csgNorm(id,d){
  if(typeof id!=='string'||!id||!d||typeof d.a!=='string'||typeof d.d!=='string'||!Number.isInteger(d.c))return null;
  const x={id:id.slice(0,200),a:d.a,d:d.d,c:d.c,t:+d.t||0,ms:clamp(+d.ms||0,0,3*DAY),p:Math.max(0,+d.p||0),st:d.st==='took'?'took':'on',
    an:String(d.an||'').slice(0,40),dn:String(d.dn||'').slice(0,40),cn:String(d.cn||'').slice(0,40),reg:String(d.reg||'').slice(0,40)};
  if(CSG_MULTS.includes(d.m))x.m=d.m;return wrStill(x,d);
}
/* a local game's sieges, kept in this browser */
function csgAll(){if(!CSG.loaded){CSG.loaded=true;if(!S.db)try{const a=JSON.parse(localStorage.getItem(CSG_LS)||'[]');if(Array.isArray(a))for(const d of a){const x=csgNorm(d&&d.id,d);if(x&&x.reg==='local')CSG.docs.set(x.id,x);}}catch(e){}}return CSG.docs;}
function csgLocalSave(){try{const now=Date.now();localStorage.setItem(CSG_LS,JSON.stringify([...CSG.docs.values()].filter(x=>x.reg==='local'&&csgLive(x,now))));}catch(e){}}
function csgPut(x){if(!x)return;CSG.docs=new Map(csgAll());CSG.docs.set(x.id,x);CSG.rev++;if(x.reg==='local')csgLocalSave();csgArm();}
/* the city a siege is for on hex c: an active city, not a capital, on its holder's own hex */
function csgCity(T,c){if(!T||!(c>=0)||T.isCap[c])return null;const o=T.owner[c];if(!(o>=0))return null;const ct=cityState(T).byCell.get(c);return ct&&ct.hi===o?ct:null;}
function csgPeople(T,c){try{return Math.max(0,+ppHex(T,c)||0);}catch(e){return 0;}}
function csgLocal(x){return (x.reg==='local')===!S.db;}
/* this nation's siege of hex c of nation d still standing (the latest), or null */
function csgOf(d,c,now){now=now||Date.now();const me=myId();let best=null;for(const x of csgAll().values()){if(x.a!==me||x.d!==d||x.c!==c||!csgLive(x,now)||!csgLocal(x))continue;if(!best||x.t>best.t)best=x;}return best;}
function csgOn(now){const me=myId();return [...csgAll().values()].filter(x=>x.a===me&&csgLive(x,now)&&csgLocal(x));}
function csgAgainstMe(now){const me=myId();return [...csgAll().values()].filter(x=>x.d===me&&x.reg!=='local'&&csgLive(x,now));}
/* why the assault on hex c must wait for a siege, or '' */
function csgBlock(T,c,now){
  const ct=csgCity(T,c);if(!ct)return '';const x=T.list[T.owner[c]];if(!x||x.me)return '';try{if(wrRaidOn(x))return '';}catch(e){}
  const s=csgOf(x.id,c,now);if(!s)return `${ct.nm} is a city: lay siege to it before your army can storm it.`;
  const r=csgReady(s);return now<r?`The siege of ${ct.nm} is under way: the assault can go in at ${fmtTime(r)}${dayTail(r,now)}.`:'';
}
/* the region's city sieges, as the referee keeps them */
function csgConnect(){
  if(typeof hmQuiet==='function'&&hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!(typeof OBS!=='undefined'&&OBS&&S.obsOn))return;
  const reg=REG.id;if(CSG.reg===reg&&CSG.unsub)return;
  if(CSG.unsub)try{CSG.unsub();}catch(e){}
  CSG.reg=reg;CSG.loaded=true;
  try{CSG.unsub=S.db.collection('csieges').where('reg','==',reg).as('war.citysieges').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{const x=csgNorm(d.id,d.data()||{});if(x)m.set(d.id,x);}catch(e){}}
    CSG.docs=m;CSG.rev++;csgArm();
    /* the page is drawn again only when a siege of this nation's, either way, changed */
    const me=myId(),k=[...m.values()].filter(x=>x.a===me||x.d===me).map(x=>x.id+x.st+(x.m||'')+(x.pz||'')).sort().join('|');
    if(k===CSG.key)return;CSG.key=k;
    try{if(S.view==='map')mapNews();else if(typeof alTyping!=='function'||!alTyping())quietRender();}catch(e){}
  },e=>{console.warn('city sieges',e&&e.message);});}catch(e){}
}
wrConnect=(f=>function(){const r=f.apply(this,arguments);try{csgConnect();}catch(e){}return r;})(wrConnect);
/* the map's panel drawn again when this nation's next siege is ready */
function csgArm(){
  clearTimeout(CSG.timer);const now=Date.now();let next=Infinity;
  for(const x of csgOn(now)){const r=csgReady(x);if(r>now)next=Math.min(next,r);}
  if(next<Infinity)CSG.timer=setTimeout(()=>{try{if(S.view==='map')updateMapPanel();else quietRender();}catch(e){}csgArm();},Math.min(next-now+500,2147483000));
}
function csgWhyText(why,x){
  return why==='wait'?cundWaitSay(x.id):why==='pause'?caPzSay():why==='cease'?ccfWaitSay(x.id):why==='war'?`You are not at war with ${x.n.name}, so its cities cannot be besieged.`:why==='raid'?'This is a raid: your army takes no land, so it needs no siege.'
    :why==='grace'?`${x.n.name} may not be attacked just now.`:why==='many'?`Your army already holds ${CSG_MAX_ON} sieges. Storm one of them first.`
    :why==='fade'?`Nobody has given an order in ${x.n.name} for ${FADE.neglect} days or more, so there is nobody to fight.`
    :why==='coming_soon'?COMING_SOON:why==='maintenance'?MAINTENANCE:why==='banned'?'This account is banned, so its army cannot fight.'
    :why==='hidden'?(iAmHidden()?HID_WAR:`The moderators have hidden ${x.n.name} while they look into a report.`):why==='nation'?'Your nation has not reached the region yet. Try again in a moment.'
    :why==='gone'?`${x.n.name} is no longer a nation of this region.`:'The referee could not be reached, so the siege has not begun. Try again in a moment.';
}
async function csgStart(cell){
  if(CSG.busy>=0||!S.nation||OBS)return;
  if(iAmHidden()){toast(HID_WAR);return;}
  const T=territory(),fr=frontier(T),ct=csgCity(T,cell),now=Date.now();
  if(!ct||!fr.has(cell)){toast('That city can no longer be besieged.');updateMapPanel();return;}
  const x=T.list[T.owner[cell]];if(!x||x.me)return;
  {const why=wrAttackWhy(x);if(why){toast(why);return;}}
  if(wrRaidOn(x)||csgOf(x.id,cell,now)){updateMapPanel();return;}
  if(csgOn(now).length>=CSG_MAX_ON){toast(`Your army already holds ${CSG_MAX_ON} sieges. Storm one of them first.`);return;}
  const p=Math.round(csgPeople(T,cell)*1e4)/1e4;let res;
  if(S.db){
    CSG.busy=cell;updateMapPanel();
    const ask=async()=>{try{const api=await window.claude.use('referee');return api&&api.csiege?await api.csiege({d:x.id,c:cell,p,cn:ct.nm,dn:x.n.name}):{ok:false,why:'none'};}catch(e){return {ok:false,why:(e&&e.code)||'unavailable'};}};
    res=await ask();
    /* a war declared a moment ago may still be waiting to be saved, so the referee reads no war yet: send the save, and
       ask once more (as attack() does for a master spy's gift) */
    if(res&&!res.ok&&res.why==='war'&&S.nation&&warWith(x.id).war){await flushNow();if(S.nation)res=await ask();}
    CSG.busy=-1;if(!S.nation)return;
    if(!res||!res.ok){const t=csgWhyText(res&&res.why,x);S.warMsg=t;toast(t);updateMapPanel();return;}
  }else res={ok:true,id:`${myId()}_${x.id}_${cell}_${now}`,doc:{reg:'local',a:myId(),d:x.id,c:cell,t:now,ms:csgMsFor(p),p,st:'on',an:S.nation.name,dn:x.n.name,cn:ct.nm}};
  const s=csgNorm(res.id,res.doc);if(!s){updateMapPanel();return;}
  csgPut(s);
  let ent=null;
  if(!res.again){const n=clone(S.nation);n.log.unshift({t:s.t,k:'csiege',a:x.id,b:x.n.name,fx:ct.nm,c:cell});n.log=n.log.slice(0,60);ent=csgDesk(n,s,Date.now());commit(n);}
  const r=csgReady(s),t2=Date.now();
  S.warMsg=`Your army has laid siege to ${ct.nm}. The assault can go in at ${fmtTime(r)}${dayTail(r,t2)}.${ent?' An edict about the siege is on your desk: your answer may hasten it or draw it out.':''}`;
  toast(`The siege of ${ct.nm} has begun.`);updateMapPanel();redrawMaps();
}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act="csg-start"]');if(!b||b.disabled)return;e.preventDefault();csgStart(+b.dataset.c);});
/* the attack: a city waits for its siege */
attack=(f=>async function(){
  try{const cell=S.mapTarget;if(cell!=null&&S.nation&&!S.attacking){const why=csgBlock(territory(),cell,Date.now());if(why){S.warMsg=why;toast(why);updateMapPanel();return;}}}catch(e){}
  return f.apply(this,arguments);
})(attack);
/* the attack panel: Lay siege, the siege's clock, or the assault */
targetPanel=(f=>function(T,cell,reach){
  let h=f.apply(this,arguments);
  try{
    const ct=csgCity(T,cell),x=ct&&T.list[T.owner[cell]];if(!ct||!x||x.me||wrRaidOn(x))return h;
    const now=Date.now(),s=csgOf(x.id,cell,now),btn=/<button class="btn danger solid" data-act="attack"[^>]*>[^<]*<\/button>/;
    if(!btn.test(h))return h;
    if(!s){
      const p=csgPeople(T,cell),ms=csgMsFor(p),busy=CSG.busy===cell,full=csgOn(now).length>=CSG_MAX_ON;
      h=h.replace(btn,`<button class="btn danger solid" data-act="csg-start" data-c="${cell}"${busy||full||OBS?' disabled':''}>${busy?'Laying siege…':'Lay siege to '+esc(ct.nm)}</button>`);
      h=h.replace('</dl>',`</dl><p class="mp-note csg-tp"><b>A city is besieged before it is stormed.</b> ${esc(ct.nm)} has ${esc(cpFmt(p))} people, so its siege takes ${csgDurWord(ms)}; laying it uses no readiness. An edict on your desk will ask whether to hasten it by half or draw it out by half again.${full?` Your army already holds ${CSG_MAX_ON} sieges: storm one of them first.`:''}</p>`);
      h=h.replace('>Uses 1 readiness point.','>Laying the siege uses none; the assault, once it has stood, uses 1 readiness point.');
    }else{
      const r=csgReady(s);
      if(now<r){
        h=h.replace(btn,`<button class="btn danger solid" data-act="attack" disabled>Besieged until ${esc(fmtTime(r))}</button>`);
        h=h.replace('</dl>',`</dl><p class="mp-note csg-tp"><b>Your army besieges ${esc(ct.nm)}.</b> The assault can go in at ${esc(fmtTime(r))}${esc(dayTail(r,now))}, in ${esc(fmtDur(r-now))}${s.m?` (${s.m<1?'hastened':'drawn out'} by your edict)`:''}.</p>`);
        h=h.replace('>Uses 1 readiness point.','>The assault, once the siege has stood, uses 1 readiness point.');
      }else h=h.replace('</dl>',`</dl><p class="mp-note csg-tp"><b>The siege of ${esc(ct.nm)} has stood.</b> Storm it now: the siege holds until ${esc(fmtTime(r+CSG_HOLD))}${esc(dayTail(r+CSG_HOLD,now))}.</p>`);
    }
  }catch(e){}
  return h;
})(targetPanel);
/* the defender: a notice, and the bell */
function csgNotice(){
  if(!S.nation||S.mode!=='world')return '';const now=Date.now(),L=csgAgainstMe(now).sort((a,b)=>csgReady(a)-csgReady(b));if(!L.length)return '';
  const s=L[0],r=csgReady(s),more=L.length-1;
  return `<button class="notice war csg-n" data-act="go" data-v="map"><span class="notice-k">Siege</span><span>${esc(s.an||nameOf(s.a))} has laid siege to ${esc(s.cn||'one of your cities')}. ${now<r?`Its assault can come from ${esc(peaceWhen(r,now))}.`:'Its assault can come at any moment.'}${more===1?' One more of your cities is under siege.':more>1?` ${more} more of your cities are under siege.`:''} Win back land around it, or fortify it.</span><span class="notice-go">Open the map →</span></button>`;
}
warNotice=(f=>function(){let h='';try{h=csgNotice();}catch(e){}return h+f.apply(this,arguments);})(warNotice);
NOTIF_SOURCES.push((n,now)=>{const out=[];if(!n||S.mode!=='world')return out;for(const s of csgAgainstMe(now))out.push({t:s.t,k:'war',kl:'War office',txt:`${s.an||nameOf(s.a)} has laid siege to ${s.cn||'one of your cities'}. The assault can come from ${peaceWhen(csgReady(s),now)}.`,go:'map'});return out;});
logLine=(f=>function(l,n,id){if(l&&l.k==='csiege')return `${n&&n.name||'The nation'} laid siege to ${l.fx||'a city'} of ${l.b||'its enemy'}.`;return f.apply(this,arguments);})(logLine);

/* ── the siege's edict ── */
/* one not on the desk and not answered lately, drawn by the siege's id */
function csgPick(n,sid){
  const desk=new Set((n.inbox||[]).map(e=>e&&e.id)),seen=new Set((n.answered||[]).slice(-60).map(a=>a&&a.id));
  let P=CSG_ISSUES.filter(i=>!desk.has(i.id)&&!seen.has(i.id));if(!P.length)P=CSG_ISSUES.filter(i=>!desk.has(i.id));if(!P.length)return null;
  return P[Math.floor(rng(hash('csg:'+sid))()*P.length)];
}
function csgDesk(n,s,now){
  const is=csgPick(n,s.id);if(!is)return null;
  const ent={id:is.id,at:now,sg:s.id,sc:s.cn||'the city',sn:s.dn||'the enemy',s0:s.t,ms:s.ms};
  n.inbox=(Array.isArray(n.inbox)?n.inbox:[]).filter(e=>e&&e.id!==is.id).concat(ent);return ent;
}
/* an edict whose siege is ready, or over, is struck off (the desk's wrapper sits before the desk's memo, csgStale) */
function csgStale(x,now){
  const is=x&&ISSUE_BY_ID[x.id];if(!is||!is.csg)return false;if(typeof x.sg!=='string'||!(x.s0>0))return true;
  const s=CSG.docs.get(x.sg);if(s&&s.st!=='on')return true;
  return now>=x.s0+(x.ms||0);
}
NORM_HOOKS.push((n,d)=>{
  const src=Array.isArray(d&&d.inbox)?d.inbox:[];
  for(const x of Array.isArray(n.inbox)?n.inbox:[]){const is=x&&ISSUE_BY_ID[x.id];if(!is||!is.csg)continue;const y=src.find(z=>z&&z.id===x.id&&z.at===x.at);if(!y)continue;
    if(typeof y.sg==='string'&&y.sg.length<=200)x.sg=y.sg;x.sc=String(y.sc||'').slice(0,40);x.sn=String(y.sn||'').slice(0,40);
    if(Number.isFinite(y.s0)&&y.s0>0)x.s0=y.s0;if(Number.isFinite(y.ms))x.ms=clamp(y.ms,0,3*DAY);}
});
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&(t.indexOf('{SC}')>=0||t.indexOf('{SN}')>=0))t=t.replace(/\{SC\}/g,()=>x&&x.sc||'the city').replace(/\{SN\}/g,()=>x&&x.sn||'the enemy');
  return f.call(this,t,n,x);
})(fill);
/* under each motion: what it does to the siege's clock */
function csgOptLine(o,x){
  if(!o||!x||!(x.s0>0)||!(x.ms>0)||!CSG_MULTS.includes(o.sg))return '';const now=Date.now(),at=m=>{const t=x.s0+x.ms*m;return fmtTime(t)+dayTail(t,now);};
  const word=m=>m<1?'hastened by half':'drawn out by half again';
  const txt=o.g&&CSG_MULTS.includes(o.g.sg)?`If it comes off, the siege is ${word(o.sg)} (the assault at ${at(o.sg)}); if not, ${word(o.g.sg)} (at ${at(o.g.sg)}). It is due at ${at(1)}.`
    :`The siege is ${word(o.sg)}: the assault at ${at(o.sg)} instead of ${at(1)}.`;
  return `<p class="opt-odds csg-opt"><span class="gm-ic">${CSG_IC}</span><span>${esc(txt)}</span></p>`;
}
gmbOdds=(f=>function(o,n,x){const h=f.apply(this,arguments);try{const is=x&&ISSUE_BY_ID[x.id];if(is&&is.csg)return csgOptLine(o,x)+h;}catch(e){}return h;})(gmbOdds);
/* the answer: the referee hastens the siege or draws it out, once */
async function csgAdjust(ent,m){
  if(!ent||!CSG_MULTS.includes(m))return;
  const say=s=>{const r=csgReady(s);toast(`The siege of ${s.cn||ent.sc||'the city'} is ${s.m<1?'hastened':'drawn out'}: the assault can go in at ${fmtTime(r)}${dayTail(r,Date.now())}.`);try{if(S.view==='map')updateMapPanel();}catch(e){}};
  if(!S.db){const s0=csgAll().get(ent.sg);if(s0&&s0.st==='on'&&!s0.m&&Date.now()<csgReady(s0)){const s={...s0,m};csgPut(s);say(s);}return;}
  let res=null;
  for(let i=0;i<2;i++){
    try{const api=await window.claude.use('referee');res=api&&api.csiegeAdj?await api.csiegeAdj({id:ent.sg,m}):{ok:false,why:'none'};}catch(e){res={ok:false,why:(e&&e.code)||'unavailable'};}
    if(res&&res.why==='unavailable'&&i===0){await sleep(4000);continue;}break;
  }
  if(res&&res.ok&&res.doc){const s=csgNorm(res.id||ent.sg,res.doc);if(s){csgPut(s);say(s);}return;}
  toast(res&&res.why==='late'?`The siege of ${ent.sc||'the city'} was already ready, so the edict did not change it.`:res&&res.why==='gone'?`The siege of ${ent.sc||'the city'} is over, so the edict did not change it.`:'The referee could not be reached, so the siege keeps its time.');
}
answer=(f=>function(id,o,how){
  const is=ISSUE_BY_ID[id];if(!is||!is.csg||!S.nation)return f.apply(this,arguments);
  const ent=(S.nation.inbox||[]).find(x=>x&&x.id===id),op=is.o[o];let m=0;
  try{if(ent&&ent.sg&&op){const gm=op.g?gmbRoll(S.nation,id,ent,op.g.p):null;m=gm&&!gm.ok?op.g.sg:op.sg;}}catch(e){m=0;}
  const r=f.apply(this,arguments);
  try{if(m&&ent&&S.nation&&!(S.nation.inbox||[]).some(x=>x&&x.id===id&&x.at===ent.at))csgAdjust(ent,m);}catch(e){}
  return r;
})(answer);

/* the fifty edicts of a siege: every motion hastens it (sg 0.5) or draws it out (sg 1.5); a gamble's loss carries its own */
const CSG_ISSUES=[
{id:'csg-ladders',c:'world',t:'The Ladder Question',q:'The engineers have measured the walls of {SC} with a long piece of string and found them taller than every ladder the army owns. Nobody has told the defenders, who have been watching the measuring with interest.',o:[
 {t:'“Tie the ladders together two by two,” says Defence Minister {DEF}. “Wobbly, yes. Tall, certainly.”',e:{mil:1,health:-1,safety:-1},fx:'{D} soldiers went up the walls of {SC} on ladders tied two by two, and most of them came down on the right side',sg:0.5},
 {t:'“Order proper ladders from the joiners of {CAP},” says Works Minister {WRK}. “Seasoned oak, brass fittings and a guarantee.”',e:{econ:1,wealth:-1,mil:1},fx:'the army outside {SC} is waiting for a delivery of very fine oak ladders from {CAP}',sg:1.5},
 {t:'“Build a ramp of earth against the wall,” says chief sapper Bertil Augenmole. “If the rain holds off, we walk in.”',e:{mil:2,env:-1},fx:'a great ramp of earth rose against the walls of {SC} in one dry afternoon',sg:0.5,g:{p:0.5,w:'the rain holds off',l:'the rain comes and the ramp turns to soup',e:{mil:-1,env:-2,happy:-1},fx:'the earth ramp at {SC} slid back into the fields in the rain, and the army is digging it out again',sg:1.5}}]},
{id:'csg-well',c:'world',t:'The Well Outside the Walls',q:'{SC} draws its water from a single well just outside its walls, and every morning a line of water carriers walks out to it under a white flag. A colonel has noticed.',o:[
 {t:'“Leave the well alone,” says Health Minister {HEA}. “We are besieging a city, not a kettle.”',e:{health:1,civil:1},fx:'the well outside {SC} stays open, and {D} sentries wave at the water carriers every morning',sg:1.5},
 {t:'“Cap the well,” says Defence Minister {DEF}. “Thirsty cities open their gates.”',e:{mil:1,health:-1,happy:-1},fx:'{D} engineers capped the well outside {SC}, and the water carts of the city stand empty',sg:0.5},
 {t:'“Sell them the water at a fair price,” says Finance Minister {FIN}. “Paid in the keys to the gate.”',e:{wealth:2,econ:1},fx:'{SC} bought its water from {N} with the keys to its east gate',sg:0.5,g:{p:0.33,w:'the city pays in keys',l:'the city digs a well of its own',e:{wealth:-1,happy:-1},fx:'{SC} dug a new well in its main square, and the {D} water stall outside sold nothing all week',sg:1.5}}]},
{id:'csg-band',c:'culture',t:'The Regimental Band',q:'The army’s band has offered to play outside the walls of {SC}. It knows eleven marches, two waltzes and one song about a goat, and it is willing to play all of them as often as it takes.',o:[
 {t:'“Play all night,” says Defence Minister {DEF}. “Nobody can hold a wall on no sleep.”',e:{culture:1,happy:-1,mil:1},fx:'the {D} army band played outside {SC} all night, and the defenders yawn on the walls',sg:0.5},
 {t:'“Play their own anthem, badly,” says bandmaster Clement Brassington. “They will come out to make us stop.”',e:{weird:2,mil:1},fx:'the {D} band played the anthem of {SN} so badly under the walls of {SC} that the gate opened to make it stop',sg:0.5,g:{p:0.5,w:'they come out to make it stop',l:'they sing it back, louder and in tune',e:{weird:1,mil:-1},fx:'the defenders of {SC} sang their anthem back at the {D} band, in four parts, and morale on the walls has never been higher',sg:1.5}},
 {t:'“A concert at teatime and not a note after,” says Culture Minister {CUL}. “A siege is no reason to forget our manners.”',e:{culture:2,happy:1},fx:'the {D} army band plays a short concert outside {SC} every afternoon at four',sg:1.5}]},
{id:'csg-tunnel',c:'world',t:'Under the Walls',q:'The sappers say the ground under {SC} is soft, sandy and perfect for a tunnel. They have already started, unofficially, and would now like it to be official.',o:[
 {t:'“Dig straight for the city cellars,” says chief sapper Bertil Augenmole. “We come up in their wine and they never see us coming.”',e:{mil:2,sci:1},fx:'the tunnel came up in a wine cellar inside {SC}, and the defenders were too surprised to argue',sg:0.5,g:{p:0.5,w:'the tunnel comes up in the right cellar',l:'the tunnel comes up in our own camp',e:{mil:-1,safety:-1,weird:1},fx:'the sappers’ tunnel came up behind the {D} camp’s own latrines, and everyone has agreed not to speak of it',sg:1.5}},
 {t:'“Forget tunnels,” says Defence Minister {DEF}. “Storm the gate tonight, above ground, like civilised people.”',e:{mil:1,health:-2},fx:'{D} troops stormed the gate of {SC} by night, above ground',sg:0.5},
 {t:'“A proper tunnel, with props, lamps and a tea room,” says Works Minister {WRK}. “Nobody is buried on my watch.”',e:{safety:1,sci:1,econ:-1},fx:'a tunnel with props, lamps and a small tea room creeps towards {SC}',sg:1.5}]},
{id:'csg-letters',c:'rights',t:'Letters Over the Wall',q:'People inside {SC} have been throwing letters over the walls, wrapped round stones and addressed to cousins in {N}. Some of the stones have been quite large.',o:[
 {t:'“Deliver every one, unopened,” says Interior Minister {INT}. “A cousin is a cousin.”',e:{civil:2,happy:1},fx:'the {D} post delivers the letters thrown from the walls of {SC}, and some answers have gone back over',sg:1.5},
 {t:'“Read them first,” says Defence Minister {DEF}. “Somebody in there will complain about a rotten gate.”',e:{civil:-2,mil:1},fx:'{D} officers read every letter thrown from {SC}, and one about a rotten gate was very useful',sg:0.5},
 {t:'“Throw back leaflets promising cake to whoever opens a gate,” says Finance Minister {FIN}. “Everyone has a price, and it is usually cake.”',e:{wealth:-1,weird:1},fx:'somebody in {SC} wanted cake badly enough to open the north gate',sg:0.5,g:{p:0.67,w:'somebody wants cake badly enough',l:'the defenders take the offer of cake as an insult',e:{wealth:-1,mil:-1},fx:'the defenders of {SC} took the {D} cake leaflets as a grave insult and have sworn never to surrender to bakers',sg:1.5}}]},
{id:'csg-goats',c:'weird',t:'Three Hundred Goats',q:'A farmer from the hills above {SC} has arrived in the camp with three hundred goats. She says they can knock down any gate in the region and would like to be paid per goat.',o:[
 {t:'“Drive the goats at the gate,” says the farmer, Mabli Hornbeck. “They have done it before. Ask anyone.”',e:{weird:2,mil:1},fx:'three hundred goats butted the gate of {SC} until it gave way, and Mabli Hornbeck was paid per goat',sg:0.5,g:{p:0.33,w:'the goats butt the gate open',l:'the goats eat the siege engines',e:{weird:2,mil:-1,wealth:-1},fx:'the goats ate two siege towers and a general’s hat, and the siege of {SC} starts again at the rope stage',sg:1.5}},
 {t:'“Buy the goats and feed the army,” says Defence Minister {DEF}. “A well-fed soldier climbs faster.”',e:{mil:1,health:1,wealth:-1},fx:'the {D} army outside {SC} ate very well this week, and climbed faster for it',sg:0.5},
 {t:'“Send her home with a thank-you note,” says Interior Minister {INT}. “This is a war, not a petting farm.”',e:{civil:1,happy:1},fx:'Mabli Hornbeck and her goats went home with a thank-you note from the government of {N}',sg:1.5}]},
{id:'csg-fog',c:'nature',t:'Fog on the River',q:'A thick fog has rolled up the river and settled round {SC}. The sentries cannot see the walls, the walls cannot see the sentries, and a heron has walked into the general’s tent twice.',o:[
 {t:'“Attack in the fog,” says Defence Minister {DEF}. “They cannot shoot what they cannot see.”',e:{mil:1,safety:-1},fx:'{D} troops crept up to the walls of {SC} under cover of fog',sg:0.5},
 {t:'“Send the boats up the river under it,” says Admiral Fenwick Salt. “Quietly. Mind the heron.”',e:{mil:2},fx:'{D} boats slipped up the river under the fog and landed below the walls of {SC}',sg:0.5,g:{p:0.5,w:'the fog hides the boats',l:'the fog lifts halfway up the river',e:{mil:-2,happy:-1},fx:'the fog lifted with the {D} boats halfway up the river, in full view of {SC}, and they rowed back very fast',sg:1.5}},
 {t:'“Wait for it to lift,” says Health Minister {HEA}. “Half the army has a cold already.”',e:{health:2,mil:-1},fx:'the {D} army waits out the fog round {SC} with hot drinks and handkerchiefs',sg:1.5}]},
{id:'csg-lunch',c:'world',t:'An Invitation to Lunch',q:'The mayor of {SC} has sent out a note on good paper, inviting the commander of our army to discuss terms “over lunch, at one, in the town hall, smart casual”.',o:[
 {t:'“Go to lunch,” says Foreign Minister {FOR}. “Nobody ever surrendered on an empty stomach.”',e:{civil:1,happy:1,mil:-1},fx:'the commander of the {D} army lunched with the mayor of {SC}, and the talks go on over pudding',sg:1.5},
 {t:'“Lunch is a trick,” says Defence Minister {DEF}. “Tell the mayor the gates open at noon or we open them.”',e:{mil:1,civil:-1},fx:'the mayor of {SC} was told the gates open at noon or the army opens them',sg:0.5},
 {t:'“Go to lunch, and bring the cavalry,” says the commander, General Ottoline Grieve. “Smart casual.”',e:{mil:1,weird:1},fx:'the mayor of {SC} was so charmed at lunch that nobody shut the gate behind the cavalry',sg:0.5,g:{p:0.5,w:'the gate is left open after lunch',l:'the mayor sees the cavalry and keeps the pudding',e:{civil:-1,mil:-1},fx:'the mayor of {SC} spotted the {D} cavalry from the town hall window, cancelled the pudding and barred every gate',sg:1.5}}]},
{id:'csg-bells',c:'culture',t:'The Bells of the City',q:'The bells of {SC} ring every hour, day and night, to keep the spirits of the city up. They are also keeping the {D} army awake.',o:[
 {t:'“Bribe the bell-ringer to ring the all-clear at midnight,” says Finance Minister {FIN}. “When they come out to celebrate, we go in.”',e:{corrupt:1,wealth:-1},fx:'the bells of {SC} rang the all-clear at midnight, and the {D} army walked in on the celebrations',sg:0.5,g:{p:0.5,w:'the bell-ringer takes the money and rings the all-clear',l:'the bell-ringer takes the money and rings the alarm',e:{corrupt:2,wealth:-1,mil:-1},fx:'the bell-ringer of {SC} took the {D} money and rang the alarm, and is now the richest man in the city',sg:1.5}},
 {t:'“Let them ring,” says Culture Minister {CUL}. “We will set our watches by them.”',e:{relig:1,culture:1},fx:'the {D} army round {SC} keeps time by the city’s bells',sg:1.5},
 {t:'“Shoot through the bell ropes,” says Defence Minister {DEF}. “A city that cannot ring its bells cannot call its guard.”',e:{mil:1,relig:-2},fx:'{D} marksmen shot through the bell ropes of {SC}, and the city fell silent',sg:0.5}]},
{id:'csg-rations',c:'welfare',t:'The Army Cook',q:'The army’s cook reports that the stores outside {SC} are running low. He has two plans, one involving very small portions and one involving a feast, and he has already made the gravy for the second.',o:[
 {t:'“Short rations, short siege,” says Defence Minister {DEF}. “Hungry soldiers do not dawdle.”',e:{health:-1,happy:-1,mil:1},fx:'the {D} army outside {SC} is on short rations, and in a hurry',sg:0.5},
 {t:'“A feast every night,” says the cook, Gustave Ladlewright. “A happy army is a patient army.”',e:{happy:2,wealth:-1},fx:'the {D} army outside {SC} feasts every night, and is in no hurry at all',sg:1.5},
 {t:'“Roast an ox where they can smell it,” says Interior Minister {INT}. “Then open the gate for dinner.”',e:{weird:1,wealth:-1},fx:'the smell of roast ox drifted over the walls of {SC}, and the gate opened for dinner',sg:0.5,g:{p:0.67,w:'the smell drifts over the walls',l:'the wind blows the other way',e:{wealth:-1,happy:-1},fx:'the wind blew the smell of roast ox back over the {D} camp, and the army ate the whole thing in one sitting',sg:1.5}}]},
{id:'csg-trebuchet',c:'tech',t:'The Big Trebuchet',q:'The army’s engineers have drawn up a trebuchet so large that the plans need three tables. They say it will throw a piano over the walls of {SC}. Nobody has asked why a piano.',o:[
 {t:'“Build the big one,” says chief engineer Ottilie Countermass. “Pianos are only the beginning.”',e:{sci:2,mil:1},fx:'the great {D} trebuchet threw a piano over the walls of {SC}, and the defenders lost their nerve',sg:0.5,g:{p:0.5,w:'the counterweight drops true',l:'the counterweight drops on the trebuchet',e:{sci:1,econ:-1,mil:-1},fx:'the counterweight of the great {D} trebuchet dropped onto the trebuchet, and the piano is now firewood',sg:1.5}},
 {t:'“Use the cannons we already have,” says Defence Minister {DEF}. “They work, and nobody has to carry a piano.”',e:{mil:1,env:-1},fx:'the {D} cannons pound the walls of {SC} the ordinary way',sg:0.5},
 {t:'“Hold a competition for the best siege engine,” says Works Minister {WRK}. “The prize is a medal and the first shot.”',e:{sci:2,edu:1},fx:'{N} holds a competition for the best siege engine, and the entries are still arriving outside {SC}',sg:1.5}]},
{id:'csg-press',c:'rights',t:'The Press Arrives',q:'Reporters from every newspaper in {N} have arrived at the siege of {SC}, with notebooks, cameras and a great many questions about the coffee in the officers’ tent.',o:[
 {t:'“Keep them back and hold briefings,” says Interior Minister {INT}. “Long ones, every morning.”',e:{safety:1,civil:-1},fx:'reporters at the siege of {SC} attend a very long briefing every morning',sg:1.5},
 {t:'“Let them interview the defenders,” says Foreign Minister {FOR}. “On air, the defenders will admit they are bored.”',e:{civil:2},fx:'the defenders of {SC} admitted on the evening news that they were bored, and opened the gate the next day',sg:0.5,g:{p:0.5,w:'the defenders admit they are bored',l:'the defenders become heroes overnight',e:{civil:1,happy:-2},fx:'the defenders of {SC} were national heroes by the evening news, and every reporter now wants to interview the mayor',sg:1.5}},
 {t:'“Put them with the front ranks,” says Defence Minister {DEF}. “Nothing hurries a soldier like a camera.”',e:{mil:1,civil:1},fx:'reporters march with the front ranks at {SC}, and the soldiers have never moved faster',sg:0.5}]},
{id:'csg-gatehouse',c:'world',t:'A Friend in the Gatehouse',q:'One of our spies has found work in the gatehouse of {SC}, making the guards’ tea. She sends word that the gate key hangs on a nail beside the kettle.',o:[
 {t:'“Have her open the gate tonight,” says Defence Minister {DEF}. “Then make the tea as usual.”',e:{mil:1,civil:-1},fx:'the gate of {SC} swung open at midnight, and the guards’ tea was ready as usual',sg:0.5},
 {t:'“Keep her where she is,” says Foreign Minister {FOR}. “One city is not worth our best tea-maker.”',e:{safety:1,mil:-1},fx:'a {D} spy still makes the tea in the gatehouse of {SC}, and still listens',sg:1.5},
 {t:'“Open the gate and get out,” says the spymaster, Hollis Underwood. “If she is quick, both.”',e:{mil:2},fx:'the gate of {SC} swung open and a tea-maker slipped out through it',sg:0.5,g:{p:0.5,w:'she slips out as the gate swings',l:'she is caught with the key',e:{mil:-1,happy:-1},fx:'a {D} spy was caught in the gatehouse of {SC} with the key in her hand, and the city now makes its own tea',sg:1.5}}]},
{id:'csg-market',c:'econ',t:'Market Day',q:'It is market day in {SC}, and a line of traders with carts of cheese, onions and lamp oil has formed on the road through the {D} lines. They would like to pass, and have offered samples.',o:[
 {t:'“Let the market run,” says Finance Minister {FIN}. “We can sell to both sides.”',e:{econ:2,wealth:1},fx:'market day goes on in {SC}, and {D} traders sell cheese on both sides of the walls',sg:1.5},
 {t:'“Close the roads,” says Defence Minister {DEF}. “Not one onion goes in.”',e:{econ:-1,mil:1},fx:'not one onion reached market day in {SC}',sg:0.5},
 {t:'“Send soldiers in dressed as cheese sellers,” says Interior Minister {INT}. “Nobody questions a cheese seller.”',e:{weird:2,mil:1},fx:'{D} soldiers dressed as cheese sellers walked through the gate of {SC} and nobody questioned the cheese',sg:0.5,g:{p:0.5,w:'nobody questions the cheese',l:'the cheese is questioned',e:{weird:1,mil:-1},fx:'a guard at {SC} asked a {D} cheese seller about the cheese, and the answers were not convincing',sg:1.5}}]},
{id:'csg-stars',c:'weird',t:'What the Stars Say',q:'The court astrologer has cast the stars of the siege of {SC} and reports that they favour an attack on Thursday, or else never. Today is not Thursday.',o:[
 {t:'“Stars or no stars, attack before Thursday,” says Defence Minister {DEF}. “I do not take orders from planets.”',e:{mil:1,relig:-1},fx:'the {D} army attacked {SC} without waiting for the stars',sg:0.5},
 {t:'“Wait for a lucky day,” says the astrologer, Morwenna Starcrossed. “Thursday, or one like it.”',e:{relig:1,weird:1},fx:'the {D} army waits outside {SC} for a lucky day',sg:1.5},
 {t:'“Read the defenders’ stars aloud from the walls,” says Culture Minister {CUL}. “Make them very gloomy stars.”',e:{weird:2},fx:'the defenders of {SC} heard their stars read aloud, and gave up before Thursday',sg:0.5,g:{p:0.5,w:'the defenders believe every word',l:'the defenders have an astrologer of their own',e:{weird:2,mil:-1},fx:'the astrologer of {SC} read the {D} army’s stars back over the walls, and they were even gloomier',sg:1.5}}]},
{id:'csg-pigeons',c:'nature',t:'The Pigeon Post',q:'{SC} sends its messages out by carrier pigeon, a steady stream of them over the {D} camp every morning. One landed on the general’s breakfast.',o:[
 {t:'“Release the falcons,” says Defence Minister {DEF}. “No pigeon leaves that city.”',e:{mil:1,env:-1},fx:'{D} falcons patrol the sky over {SC}, and no pigeon gets out',sg:0.5},
 {t:'“Catch one, and send it home with an order to surrender,” says Foreign Minister {FOR}. “In their own commander’s hand.”',e:{mil:1,corrupt:1},fx:'a pigeon flew into {SC} with a forged order to surrender, and the garrison obeyed it',sg:0.5,g:{p:0.5,w:'the forgery passes',l:'they spot our spelling',e:{mil:-1},fx:'the garrison of {SC} spotted three spelling mistakes in the forged order and sent the pigeon back with corrections',sg:1.5}},
 {t:'“Let the pigeons fly,” says Interior Minister {INT}. “Their mothers will want to know they are well.”',e:{env:1,civil:1},fx:'the pigeons of {SC} fly freely over the {D} camp, and the general eats breakfast indoors',sg:1.5}]},
{id:'csg-monastery',c:'culture',t:'The Monastery on the Hill',q:'An old monastery stands on the hill above {SC}, with a view straight into the city’s streets. The monks have offered the army their prayers, their honey and, for a small donation, the view.',o:[
 {t:'“Leave the monks in peace,” says Culture Minister {CUL}. “Buy the honey.”',e:{relig:2,culture:1},fx:'the monks above {SC} pray in peace, and the {D} army buys their honey',sg:1.5},
 {t:'“Ask the abbot to talk to the mayor,” says Foreign Minister {FOR}. “Monks are very persuasive. It is their whole job.”',e:{relig:1,civil:1},fx:'the abbot of the monastery above {SC} talked the mayor round in an afternoon',sg:0.5,g:{p:0.5,w:'the abbot talks the mayor round',l:'the abbot takes the city’s side',e:{relig:1,mil:-1},fx:'the abbot came down from the hill and joined the defenders of {SC}, and the monks now pray for the other side',sg:1.5}},
 {t:'“Put the guns on the monastery roof,” says Defence Minister {DEF}. “Best view in the region.”',e:{mil:2,relig:-2},fx:'{D} guns on the monastery roof look down into every street of {SC}',sg:0.5}]},
{id:'csg-fireworks',c:'weird',t:'The New Year Fireworks',q:'The fireworks for the New Year celebrations in {CAP} are in a store behind the camp at {SC}. A colonel has been looking at them in a thoughtful way.',o:[
 {t:'“Save them for the victory,” says Culture Minister {CUL}. “We will want something to set off.”',e:{happy:1,culture:1},fx:'the {D} fireworks wait in their store for the fall of {SC}',sg:1.5},
 {t:'“Fire them over the walls,” says the colonel, Ambrose Petardsby. “They will think the whole army has arrived.”',e:{weird:1,mil:1},fx:'the defenders of {SC} took the {D} fireworks for a great army arriving, and fled the walls',sg:0.5,g:{p:0.5,w:'the defenders think a great army has arrived',l:'the defenders think it is a party',e:{happy:1,mil:-1,weird:1},fx:'the defenders of {SC} thought the {D} fireworks were a party and danced on the walls till dawn',sg:1.5}},
 {t:'“Fire them at the gate,” says Defence Minister {DEF}. “Rockets are rockets.”',e:{mil:1,safety:-1},fx:'the New Year fireworks of {N} went off against the gate of {SC}, several months early',sg:0.5}]},
{id:'csg-bonds',c:'econ',t:'Paying for the Siege',q:'The siege of {SC} is costing more than the Treasury planned for, mostly in boots, ropes and tea. The Finance Ministry has some ideas, and has costed all of them.',o:[
 {t:'“A siege tax buys more guns,” says Finance Minister {FIN}. “Short, sharp and over by spring.”',e:{tax:2,happy:-1,mil:1},fx:'a siege tax buys the guns now firing on {SC}',sg:0.5},
 {t:'“Sell war bonds, paid out when the city falls,” says the Treasury’s bond clerk, Perpetua Ledgerwood. “Everyone likes a sure thing.”',e:{wealth:1,econ:1},fx:'{D} war bonds on the fall of {SC} sold out in a day, and paid for the last push',sg:0.5,g:{p:0.5,w:'the bonds sell out in a day',l:'nobody buys a bond on a city that has not fallen',e:{wealth:-1,econ:-1},fx:'nobody bought the {D} war bonds on {SC}, and the Treasury has a great many of them left',sg:1.5}},
 {t:'“No new taxes in wartime,” says Interior Minister {INT}. “The army can make do with fewer ropes.”',e:{happy:1,mil:-1},fx:'the army outside {SC} makes do with what it has',sg:1.5}]},
{id:'csg-volunteers',c:'society',t:'Volunteers From Home',q:'A train of volunteers has arrived at the siege of {SC} from {CAP}: shop assistants, retired teachers, a choir and a man who says he once saw a castle.',o:[
 {t:'“Make them a regiment of their own,” says Interior Minister {INT}. “Under a volunteer colonel.”',e:{mil:1,civil:1},fx:'the volunteers from {CAP} fought like veterans at the walls of {SC}',sg:0.5,g:{p:0.67,w:'the volunteers fight like veterans',l:'the volunteers argue about who is colonel',e:{happy:-1,mil:-1},fx:'the volunteers at {SC} are still arguing about which of them is colonel, and the choir has formed a faction',sg:1.5}},
 {t:'“Put them on the ladders,” says Defence Minister {DEF}. “Enthusiasm climbs walls.”',e:{mil:1,health:-1,happy:-1},fx:'volunteers from {CAP} went up the ladders at {SC} beside the regulars',sg:0.5},
 {t:'“Put them in the kitchens and the field hospital,” says Health Minister {HEA}. “And the choir can sing to the wounded.”',e:{health:2,happy:1},fx:'volunteers from {CAP} run the kitchens and the hospital at {SC}, and the choir sings every evening',sg:1.5}]},
{id:'csg-ballad',c:'culture',t:'A Ballad of the Siege',q:'A poet in the camp has written a ballad about the siege of {SC}. It has forty verses, a chorus about mud and a very sad part about a horse.',o:[
 {t:'“Publish it at home first,” says Culture Minister {CUL}. “Forty verses deserve a proper book.”',e:{culture:2,happy:1},fx:'a ballad of the siege of {SC} is the best-selling book in {N}',sg:1.5},
 {t:'“Sing it at the walls, in their own dialect,” says the poet, Aurelio Quillfeather. “The part about the horse will break them.”',e:{culture:2,weird:1},fx:'the defenders of {SC} wept at the part about the horse and opened the gate',sg:0.5,g:{p:0.33,w:'the defenders weep and open the gate',l:'the defenders write a better one',e:{culture:1,happy:-1},fx:'the defenders of {SC} answered with a ballad of fifty verses, and critics in {CAP} prefer theirs',sg:1.5}},
 {t:'“Sing it on the march,” says Defence Minister {DEF}. “It is very good for keeping step.”',e:{mil:1,culture:1},fx:'the {D} army marches on {SC} to forty verses and a chorus about mud',sg:0.5}]},
{id:'csg-cat',c:'weird',t:'The Cat From the City',q:'A ginger cat has walked out of {SC}, through the {D} lines and into the general’s tent, where it has eaten his sausage and fallen asleep on the map.',o:[
 {t:'“Tie a message to its collar,” says Foreign Minister {FOR}. “Cats always go home.”',e:{weird:2},fx:'a ginger cat carried a {D} message to the mayor of {SC}, who surrendered to it',sg:0.5,g:{p:0.5,w:'the cat takes the message to the mayor',l:'the cat takes it to a fishmonger',e:{weird:2,mil:-1},fx:'the cat took the {D} message to a fishmonger in {SC}, who wrapped a herring in it',sg:1.5}},
 {t:'“Adopt it as the regiment’s mascot,” says Culture Minister {CUL}. “Look at it. It is clearly on our side.”',e:{happy:2},fx:'a ginger cat is the new mascot of the {D} army outside {SC}, and sleeps on the map',sg:1.5},
 {t:'“Follow it back,” says Defence Minister {DEF}. “A cat always knows a way in.”',e:{mil:1,weird:1},fx:'{D} scouts followed a ginger cat back into {SC} through a hole nobody had noticed',sg:0.5}]},
{id:'csg-camp',c:'society',t:'A Town Outside the Town',q:'The {D} camp outside {SC} has grown into a town of its own, with shops, a newspaper, a barber and a small but lively debating society that meets in the latrine queue.',o:[
 {t:'“Give it a mayor,” says Interior Minister {INT}. “If we are staying, we may as well vote.”',e:{civil:1,econ:1},fx:'the camp outside {SC} has elected a mayor, and a parking warden',sg:1.5},
 {t:'“Pack it all up and attack,” says Defence Minister {DEF}. “We came for their town, not to build ours.”',e:{mil:1,econ:-1},fx:'the town outside {SC} was packed into carts in one morning and the army moved up',sg:0.5},
 {t:'“Offer the people of the city jobs in ours,” says Finance Minister {FIN}. “Better pay, shorter queues.”',e:{econ:1,wealth:-1},fx:'half of {SC} walked out to work in the {D} camp, and the gate was left open behind them',sg:0.5,g:{p:0.5,w:'half the city walks out to work',l:'they come out for lunch and go back',e:{wealth:-1},fx:'the people of {SC} came out to the {D} camp for lunch every day and went home every evening',sg:1.5}}]},
{id:'csg-cheese',c:'weird',t:'Out of Stones',q:'The catapults outside {SC} have run out of stones. The quartermaster reports, however, a large surplus of very hard cheese, bought cheaply from a dairy that has stopped answering letters.',o:[
 {t:'“Launch the cheese,” says Defence Minister {DEF}. “It is harder than their walls.”',e:{weird:2,mil:1},fx:'the {D} catapults bombarded {SC} with very hard cheese, and the walls gave first',sg:0.5,g:{p:0.5,w:'the cheese is harder than the walls',l:'the defenders eat it',e:{weird:2,happy:-1},fx:'the defenders of {SC} ate every cheese the {D} catapults threw, and sent a note asking for crackers',sg:1.5}},
 {t:'“Wait for a cart of proper stones,” says Finance Minister {FIN}. “I will not have the army throwing food.”',e:{wealth:-1,econ:1},fx:'the catapults outside {SC} wait for a cart of proper stones',sg:1.5},
 {t:'“Pull down the old field walls for stones,” says Works Minister {WRK}. “The farmers can have new ones after.”',e:{mil:1,env:-1},fx:'the old field walls round {SC} went into the catapults one stone at a time',sg:0.5}]},
{id:'csg-feast',c:'culture',t:'A Feast Day in the City',q:'Tomorrow is the great feast day of {SC}. The defenders have sent out a polite request for a day of truce, so that they can eat, dance and ring the bells in peace.',o:[
 {t:'“Grant the truce,” says Foreign Minister {FOR}. “We are not monsters, and it is only a day.”',e:{relig:1,civil:1,happy:1},fx:'the {D} army kept a day of truce for the feast of {SC}',sg:1.5},
 {t:'“Attack while they feast,” says Defence Minister {DEF}. “Full stomachs, slow feet.”',e:{mil:1,relig:-2},fx:'the {D} army struck {SC} in the middle of its feast day',sg:0.5},
 {t:'“Grant it, and join the feast,” says Culture Minister {CUL}. “By the second bottle the mayor will agree to anything.”',e:{culture:1,happy:1},fx:'by the second bottle at the feast of {SC}, the mayor had agreed to terms',sg:0.5,g:{p:0.5,w:'the mayor agrees to terms',l:'our officers agree to theirs',e:{happy:1,mil:-1},fx:'by the second bottle at the feast of {SC}, the {D} officers had agreed to the city’s terms, and nobody can remember what they were',sg:1.5}}]},
{id:'csg-generals',c:'gov',t:'Two Generals',q:'The two generals outside {SC} cannot agree. General Ironsby wants to storm the walls at dawn; General Mossgrave wants to sit tight until the city runs out of jam. They have stopped speaking and communicate by note.',o:[
 {t:'“General Ironsby is right,” says Defence Minister {DEF}. “Dawn. Walls. Done.”',e:{mil:1,health:-1},fx:'General Ironsby’s men stormed the walls of {SC} at dawn',sg:0.5},
 {t:'“General Mossgrave is right,” says Health Minister {HEA}. “Nobody holds out without jam.”',e:{safety:1,mil:-1},fx:'General Mossgrave’s army sits outside {SC} and waits for the jam to run out',sg:1.5},
 {t:'“Let both try at once, at different gates,” says Interior Minister {INT}. “The city cannot watch two generals.”',e:{mil:2},fx:'the city of {SC} could not watch two generals at two gates',sg:0.5,g:{p:0.5,w:'the city cannot watch both gates',l:'the generals get in each other’s way',e:{mil:-1,happy:-1},fx:'Generals Ironsby and Mossgrave met in the middle outside {SC}, each blocking the other, and are writing notes again',sg:1.5}}]},
{id:'csg-moat',c:'nature',t:'The Moat',q:'{SC} has a deep moat full of something green that nobody wants to name. A sergeant who fell in has been given a week off and a medal.',o:[
 {t:'“Fill it with sandbags,” says Works Minister {WRK}. “A great many sandbags.”',e:{mil:1,econ:-1},fx:'the moat of {SC} is filled with {D} sandbags',sg:0.5},
 {t:'“Float across on a pontoon of barrels,” says Admiral Fenwick Salt. “Empty barrels. Check they are empty.”',e:{mil:1,sci:1},fx:'a pontoon of empty barrels carried the {D} army over the moat of {SC}',sg:0.5,g:{p:0.33,w:'the barrels float',l:'the barrels were full',e:{weird:1,mil:-1},fx:'the barrels of the {D} pontoon were full of pickled herring and sank at once into the moat of {SC}',sg:1.5}},
 {t:'“Drain it slowly into the river,” says Health Minister {HEA}. “Slowly. Nobody else falls in.”',e:{env:1,health:1},fx:'the moat of {SC} drains slowly into the river, and nobody else has fallen in',sg:1.5}]},
{id:'csg-defector',c:'world',t:'The Officer Who Came Over',q:'An officer of the garrison of {SC} has slipped out at night and come over to the {D} lines with a rolled-up plan of the walls and a request for a pension.',o:[
 {t:'“Pay him and use the plans,” says Defence Minister {DEF}. “Pensions are cheaper than ladders.”',e:{mil:1,corrupt:1,wealth:-1},fx:'an officer of {SC} drew the {D} army a plan of the walls in return for a pension',sg:0.5},
 {t:'“Check every line before we trust it,” says Foreign Minister {FOR}. “A man who changes sides once can draw a map twice.”',e:{safety:1},fx:'{D} officers are checking a plan of the walls of {SC} line by line',sg:1.5},
 {t:'“Use the plans tonight,” says the colonel, Ambrose Petardsby. “No time like the present.”',e:{mil:2},fx:'the {D} army used a defector’s plan to find the weak wall of {SC} the same night',sg:0.5,g:{p:0.5,w:'the plans are true',l:'the plans are of another city',e:{mil:-1,weird:1},fx:'the defector’s plan turned out to be of a different city altogether, and the {D} army spent a night attacking a duck pond',sg:1.5}}]},
{id:'csg-medals',c:'gov',t:'Medals in Advance',q:'The army outside {SC} has asked for the victory medals to be struck now, “for morale”. The Mint has a design ready: a castle, a laurel wreath and the date left blank.',o:[
 {t:'“No medal before the victory,” says Finance Minister {FIN}. “That is what victories are for.”',e:{wealth:1,happy:-1},fx:'the medals for the fall of {SC} wait at the Mint, the date still blank',sg:1.5},
 {t:'“Strike them now,” says Defence Minister {DEF}. “A soldier who has his medal fights to deserve it.”',e:{mil:1,wealth:-1},fx:'every soldier outside {SC} wears a victory medal, and fights to deserve it',sg:0.5},
 {t:'“Strike them and show them to the defenders,” says Culture Minister {CUL}. “They will want one too.”',e:{culture:1,weird:1},fx:'the defenders of {SC} wanted a {D} medal so badly they surrendered to get one',sg:0.5,g:{p:0.67,w:'the defenders want one too',l:'the defenders laugh at the design',e:{culture:-1,mil:-1},fx:'the defenders of {SC} laughed so hard at the {D} medal that it is now sold as a joke in their shops',sg:1.5}}]},
{id:'csg-banners',c:'culture',t:'Banners on the Hills',q:'The army proposes to hang great banners in the colours of {N} on every hill round {SC}, so that the city wakes to see itself surrounded by flags.',o:[
 {t:'“One banner, beautifully made,” says Culture Minister {CUL}. “Quality, not quantity.”',e:{culture:2},fx:'a single beautiful {D} banner hangs on the hill above {SC}, and the city admires it',sg:1.5},
 {t:'“Hang their own flag upside down on our camp,” says Interior Minister {INT}. “They will come out in a fury, and the gate will be open.”',e:{weird:1,mil:1},fx:'the defenders of {SC} rushed out in fury at their upside-down flag, leaving the gate open behind them',sg:0.5,g:{p:0.5,w:'they rush out in fury',l:'they take it as our surrender',e:{weird:1,mil:-1},fx:'the defenders of {SC} took the upside-down flag as a {D} surrender and have been celebrating for two days',sg:1.5}},
 {t:'“Every hill, every colour,” says Defence Minister {DEF}. “Let them count how many we are.”',e:{mil:1,culture:1},fx:'{D} banners fly from every hill round {SC}',sg:0.5}]},
{id:'csg-postern',c:'culture',t:'The Forgotten Gate',q:'A museum in {CAP} has found an old map of {SC} that shows a small postern gate in the north wall, bricked up two hundred years ago and forgotten by everyone but the map.',o:[
 {t:'“Find the forgotten gate,” says Culture Minister {CUL}. “History is on our side, and so is the map.”',e:{culture:1,mil:1},fx:'the forgotten postern gate of {SC} was still there, and still bricked up very badly',sg:0.5,g:{p:0.5,w:'the postern gate is still there',l:'the postern gate is now a bakery',e:{weird:1,mil:-1},fx:'the forgotten gate of {SC} turned out to be a bakery, and the {D} soldiers who broke in bought buns and left',sg:1.5}},
 {t:'“Have the historians study it properly first,” says the museum keeper, Philippa Dustwhistle. “Old maps lie.”',e:{edu:1,culture:1},fx:'historians in {CAP} are studying an old map of {SC} with a magnifying glass',sg:1.5},
 {t:'“Ignore old maps,” says Defence Minister {DEF}. “Take the main road and the main gate.”',e:{mil:1,health:-1},fx:'the {D} army ignored the old map and took the main road to {SC}',sg:0.5}]},
{id:'csg-bribe',c:'econ',t:'A Quiet Word With the Commander',q:'A merchant who trades with {SC} says the garrison commander is short of money and fond of horses, and could be persuaded to look the other way for the right price, or the right horse.',o:[
 {t:'“Pay him,” says Finance Minister {FIN}. “It is cheaper than a battle.”',e:{corrupt:2,wealth:-1},fx:'the commander of {SC} looked the other way, and owns a fine new horse',sg:0.5},
 {t:'“We do not buy cities,” says Interior Minister {INT}. “We take them honestly, or not at all.”',e:{corrupt:-1,civil:1},fx:'{N} refused to bribe the commander of {SC}',sg:1.5},
 {t:'“Half now, half when the gate opens,” says the merchant, Silvio Purseworth. “Commanders love an instalment plan.”',e:{corrupt:1,wealth:-1},fx:'the commander of {SC} opened the gate for the second instalment',sg:0.5,g:{p:0.5,w:'the commander likes the arithmetic',l:'the commander keeps the first half',e:{corrupt:2,wealth:-1},fx:'the commander of {SC} kept the first instalment and bought a horse with it, and the gate stays shut',sg:1.5}}]},
{id:'csg-farms',c:'nature',t:'The Farms Round the Walls',q:'The farmers round {SC} have come to the {D} camp with their hats in their hands. Their harvest is in the fields between the army and the walls, and they would like to keep it.',o:[
 {t:'“Spare the fields, and pay for what we eat,” says Finance Minister {FIN}. “We may own these farms next week.”',e:{wealth:-1,civil:1,happy:1},fx:'the {D} army pays for every turnip it eats round {SC}',sg:1.5},
 {t:'“Hire them to dig our trenches,” says Works Minister {WRK}. “Nobody digs like a farmer.”',e:{econ:1},fx:'the farmers round {SC} dug the {D} trenches in a week',sg:0.5,g:{p:0.5,w:'they dig like moles',l:'they dig very slowly on purpose',e:{econ:-1,mil:-1},fx:'the farmers round {SC} are digging the {D} trenches very, very slowly, and charging by the hour',sg:1.5}},
 {t:'“Take what the army needs,” says Defence Minister {DEF}. “Soldiers must eat.”',e:{mil:1,civil:-2},fx:'the {D} army took the harvest round {SC}',sg:0.5}]},
{id:'csg-wedding',c:'society',t:'A Wedding in the Camp',q:'Two soldiers in the camp outside {SC} have fallen in love and would like to marry, now, in the camp, with the whole regiment as guests and the walls of the city as a backdrop.',o:[
 {t:'“A proper wedding, cake and all,” says Culture Minister {CUL}. “The siege can wait an afternoon.”',e:{happy:2,culture:1},fx:'two soldiers were married outside {SC}, and the cake was very large',sg:1.5},
 {t:'“After the siege,” says Defence Minister {DEF}. “Then a double celebration.”',e:{mil:1,happy:-1},fx:'a wedding in the {D} camp waits for the fall of {SC}',sg:0.5},
 {t:'“Marry them in front of the gate and invite the defenders,” says Foreign Minister {FOR}. “Everybody comes to a wedding.”',e:{happy:1,weird:1},fx:'the defenders of {SC} came out for the wedding cake and did not go back',sg:0.5,g:{p:0.5,w:'the defenders come out for the cake',l:'the defenders throw rice, then rocks',e:{happy:-1,mil:-1},fx:'the defenders of {SC} threw rice at the {D} wedding, then rocks, and the bride has asked for the war to go on',sg:1.5}}]},
{id:'csg-clock',c:'weird',t:'The Siege Clock',q:'An officer has built a giant clock on a tower facing {SC}, with a single hand counting down to the assault. The whole city can see it. Half the army thinks it is genius; the other half thinks it rather gives the game away.',o:[
 {t:'“Set it an hour early,” says Defence Minister {DEF}. “Then come an hour earlier than that.”',e:{mil:1,weird:1},fx:'the siege clock outside {SC} runs an hour fast, and so does the army',sg:0.5},
 {t:'“Stop the clock, and let them guess,” says Interior Minister {INT}. “A city that cannot count down cannot sleep.”',e:{weird:2},fx:'the siege clock of {SC} stopped at five to midnight, and the city has not slept since',sg:0.5,g:{p:0.5,w:'the city panics',l:'the city relaxes',e:{weird:1,mil:-1},fx:'the people of {SC} decided a stopped clock meant the {D} army had given up, and are holding a fair',sg:1.5}},
 {t:'“Set it a day slow, and keep to it,” says Foreign Minister {FOR}. “Honesty unsettles people.”',e:{safety:1,civil:1},fx:'the siege clock outside {SC} keeps honest time, a day slow',sg:1.5}]},
{id:'csg-cannon',c:'culture',t:'Naming the Big Gun',q:'The army’s largest gun, hauled into place before {SC} by forty horses, cannot be fired until it has a name. That is tradition, and the gunners will not budge.',o:[
 {t:'“Call it anything, and fire it now,” says Defence Minister {DEF}. “Gun. Call it Gun.”',e:{mil:1,culture:-1},fx:'a gun called Gun opened fire on {SC}',sg:0.5},
 {t:'“Let the soldiers name it,” says Interior Minister {INT}. “They will choose something rousing.”',e:{happy:1},fx:'the soldiers named the great gun Big Bertrand, and it hit the gate of {SC} first time',sg:0.5,g:{p:0.33,w:'they name it something rousing',l:'they name it after the general’s mother',e:{happy:1,mil:-1},fx:'the soldiers named the great gun after the general’s mother, and he refuses to give the order to fire her',sg:1.5}},
 {t:'“A national competition to name it,” says Culture Minister {CUL}. “Entries close in a week.”',e:{culture:1,happy:2},fx:'all of {N} is naming the great gun outside {SC}, and entries close next week',sg:1.5}]},
{id:'csg-bees',c:'nature',t:'The Beekeeper',q:'A beekeeper from a nearby village has offered the army twenty hives of bees, which she says are very bad-tempered and have never liked {SC}.',o:[
 {t:'“Throw the hives over the walls,” says the beekeeper, Hesketh Waxley. “They know what to do.”',e:{mil:1,env:-1},fx:'twenty hives of bad-tempered bees cleared the walls of {SC} in minutes',sg:0.5,g:{p:0.5,w:'the bees go for the defenders',l:'the wind changes',e:{health:-1,mil:-1},fx:'the wind changed, and twenty hives of bad-tempered bees went for the {D} army instead',sg:1.5}},
 {t:'“Leave the bees out of it,” says Health Minister {HEA}. “Bees did nothing to deserve a war.”',e:{env:1,health:1},fx:'the bees near {SC} stay in their hives, and the beekeeper sells the army honey',sg:1.5},
 {t:'“Borrow her smoke instead,” says Defence Minister {DEF}. “Smoke the defenders off the walls.”',e:{mil:1,env:-1},fx:'{D} smoke pots cleared the walls of {SC}, beekeeper-style',sg:0.5}]},
{id:'csg-chess',c:'culture',t:'A Game of Chess',q:'The commander of {SC} has sent out a chessboard and a challenge: one game against our general, and the loser gives way. He has, he mentions, never lost.',o:[
 {t:'“Accept,” says Culture Minister {CUL}. “Our general has been practising since school.”',e:{culture:1,edu:1},fx:'the {D} general won at chess in thirty moves, and the commander of {SC} kept his word',sg:0.5,g:{p:0.5,w:'our general wins in thirty moves',l:'their commander wins in twelve',e:{culture:1,mil:-1},fx:'the commander of {SC} won in twelve moves, and the {D} army is honour-bound to wait',sg:1.5}},
 {t:'“Accept, and attack while he thinks,” says Defence Minister {DEF}. “Chess players think for a very long time.”',e:{mil:1,civil:-1},fx:'the {D} army stormed {SC} while its commander thought about his ninth move',sg:0.5},
 {t:'“Decline politely and send him a better chessboard,” says Foreign Minister {FOR}. “Good manners cost nothing.”',e:{civil:1,edu:1},fx:'the commander of {SC} has a fine new chessboard from {N}, and no game to play on it',sg:1.5}]},
{id:'csg-rats',c:'welfare',t:'Rats in the Stores',q:'Rats have got into the army’s grain store outside {SC}. They are large, well organised and appear to have a leader.',o:[
 {t:'“Build proper granaries, of stone,” says Works Minister {WRK}. “It takes a week, and keeps out any rat.”',e:{econ:1,health:1},fx:'stone granaries rise in the {D} camp outside {SC}, and the rats are leaving',sg:1.5},
 {t:'“Herd the rats towards the city,” says the rat-catcher, Oswin Whiskerley. “With the right whistle, they go where you point.”',e:{weird:2,health:-1},fx:'the rats of the {D} camp marched into {SC} to a whistled tune, and the city could think of nothing else',sg:0.5,g:{p:0.5,w:'the rats go where he points',l:'the rats follow the whistler instead',e:{weird:2,health:-1},fx:'the rats followed Oswin Whiskerley’s whistle round and round the {D} camp, and so, eventually, did the army',sg:1.5}},
 {t:'“Eat faster, attack sooner,” says Defence Minister {DEF}. “No grain, no rats.”',e:{mil:1,health:-1},fx:'the {D} army ate its grain before the rats could, and moved on {SC}',sg:0.5}]},
{id:'csg-whiteflag',c:'world',t:'A White Flag, Briefly',q:'A white flag was seen on a tower of {SC} this morning. It was taken down again after a few minutes. Nobody on our side is sure whether it was a surrender or the washing.',o:[
 {t:'“Treat it as a surrender and march in,” says Defence Minister {DEF}. “They raised it. That counts.”',e:{mil:1,civil:-1},fx:'the {D} army marched on {SC} under the city’s own white flag',sg:0.5},
 {t:'“Send an envoy to ask what it meant,” says Foreign Minister {FOR}. “Politely, and with a bag for the washing.”',e:{civil:1},fx:'a {D} envoy has gone to {SC} to ask about a white flag',sg:1.5},
 {t:'“Raise a white flag of our own and see what happens,” says Interior Minister {INT}. “Two can be confusing.”',e:{weird:2},fx:'{SC} opened its gate to accept the {D} surrender, and the {D} army walked in',sg:0.5,g:{p:0.5,w:'they open the gate to accept our surrender',l:'they think we have surrendered',e:{weird:1,mil:-1},fx:'{SC} thinks {N} has surrendered, and has sent a list of demands',sg:1.5}}]},
{id:'csg-mud',c:'nature',t:'The Mud',q:'The roads round {SC} have turned to a mud so deep that a cannon sank in it to the axles overnight and a colonel lost a boot that has not been seen since.',o:[
 {t:'“Lay planks and push on,” says Defence Minister {DEF}. “Every plank in the region.”',e:{mil:1,econ:-1},fx:'the {D} army laid planks across the mud and pushed on to {SC}',sg:0.5},
 {t:'“Wait for the frost,” says Works Minister {WRK}. “Frozen mud is a road.”',e:{safety:1,econ:-1},fx:'the {D} army waits for frost outside {SC}',sg:1.5},
 {t:'“Put the guns on sledges,” says the colonel, Ambrose Petardsby, in one boot. “Mud is only wet snow.”',e:{mil:1,sci:1},fx:'the {D} guns glided to the walls of {SC} on sledges',sg:0.5,g:{p:0.5,w:'the sledges glide',l:'the sledges sink',e:{mil:-1,econ:-1},fx:'the {D} sledges sank in the mud outside {SC}, and the colonel lost his other boot',sg:1.5}}]},
{id:'csg-ghost',c:'weird',t:'The Ghost on the Walls',q:'Sentries report a pale figure walking the walls of {SC} every night at midnight, carrying a lantern and wailing. The defenders say it is the city’s founder, who has never liked visitors.',o:[
 {t:'“There are no ghosts,” says Defence Minister {DEF}. “Attack at midnight and find out.”',e:{mil:1,relig:-1},fx:'the {D} army attacked {SC} at midnight, ghost or no ghost',sg:0.5},
 {t:'“Dress one of ours as a bigger ghost,” says Interior Minister {INT}. “With two lanterns.”',e:{weird:2},fx:'the defenders of {SC} fled from two ghosts, one of them theirs',sg:0.5,g:{p:0.5,w:'the defenders flee both ghosts',l:'their ghost is the better actor',e:{weird:1,mil:-1},fx:'the ghost of {SC} out-wailed the {D} ghost, and the {D} sentries now refuse night duty',sg:1.5}},
 {t:'“Fetch a priest and wait for daylight,” says Culture Minister {CUL}. “Some things one does not rush.”',e:{relig:2,weird:1},fx:'a priest blessed the {D} lines outside {SC}, and the army attacks only by day',sg:1.5}]},
{id:'csg-reserves',c:'gov',t:'More Soldiers',q:'The general outside {SC} writes that the walls are long and the army is not. He asks for more soldiers, “as many as possible, by Tuesday”.',o:[
 {t:'“Offer every recruit a free hat,” says Finance Minister {FIN}. “A good hat. Nobody can resist a good hat.”',e:{mil:1,wealth:-1},fx:'thousands of {D} recruits in new hats reached {SC} by Tuesday',sg:0.5,g:{p:0.67,w:'the hat is very popular',l:'everyone takes the hat and goes home',e:{wealth:-1,mil:-1},fx:'thousands of people took the free {D} hat and went home, and the general outside {SC} is still waiting',sg:1.5}},
 {t:'“No more call-ups,” says Interior Minister {INT}. “The army has what it has.”',e:{happy:1,econ:1},fx:'no more {D} soldiers are called up for {SC}',sg:1.5},
 {t:'“Call up the reserves,” says Defence Minister {DEF}. “All of them.”',e:{mil:2,econ:-1,happy:-1},fx:'the reserves of {N} marched to {SC}',sg:0.5}]},
{id:'csg-kites',c:'tech',t:'Kites Over the Walls',q:'Children of the camp followers have been flying kites outside {SC}, and one drifted right over the walls. An engineer has been staring at the sky ever since.',o:[
 {t:'“Big kites, with soldiers on them,” says the engineer, Ottilie Countermass. “Light soldiers.”',e:{sci:2,weird:1},fx:'{D} soldiers sailed over the walls of {SC} on great kites',sg:0.5,g:{p:0.5,w:'the wind is kind',l:'the wind is not',e:{weird:1,mil:-1},fx:'the wind took the {D} kite soldiers three valleys away from {SC}, and they are walking back',sg:1.5}},
 {t:'“Use kites to spy on the weak walls,” says Defence Minister {DEF}. “Small ones, with eyes.”',e:{sci:1,mil:1},fx:'{D} kites found a weak wall in {SC}',sg:0.5},
 {t:'“Let the children fly them, and hold a kite festival,” says Culture Minister {CUL}. “Both sides can watch.”',e:{happy:2,culture:1},fx:'a kite festival is held outside {SC}, and the defenders watch from the walls',sg:1.5}]},
{id:'csg-archives',c:'culture',t:'The Archives',q:'{SC} holds old archives: charters, ledgers and a letter said to be the first ever complaint about the weather. Historians beg the army to be careful.',o:[
 {t:'“Go carefully, street by street,” says Culture Minister {CUL}. “History is in there.”',e:{culture:2,edu:1},fx:'the {D} army advances on {SC} street by street, round the archives',sg:1.5},
 {t:'“History will forgive a quick siege,” says Defence Minister {DEF}. “It always does.”',e:{mil:1,culture:-2},fx:'the {D} army pressed hard on {SC}, archives or not',sg:0.5},
 {t:'“Promise to keep the archives safe if they surrender,” says Foreign Minister {FOR}. “Archivists are very persuasive people.”',e:{culture:1,civil:1},fx:'the archivists of {SC} persuaded the mayor to surrender, for the sake of the first complaint about the weather',sg:0.5,g:{p:0.5,w:'the archivists persuade the mayor',l:'the archivists barricade the library',e:{culture:1,mil:-1},fx:'the archivists of {SC} have barricaded themselves in the library with every charter, and will not come out',sg:1.5}}]},
{id:'csg-birthday',c:'gov',t:'A National Birthday',q:'Today is the anniversary of the founding of {N}, and the army outside {SC} would like to mark it somehow. Suggestions have been arriving all morning.',o:[
 {t:'“A salute of every gun at once, at the walls,” says the master gunner, Rosalind Brassbound. “Happy birthday, {N}.”',e:{mil:1,happy:1},fx:'every {D} gun fired at once on the anniversary of {N}, and the walls of {SC} cracked',sg:0.5,g:{p:0.5,w:'the walls crack',l:'the guns all jam at once',e:{mil:-1,happy:-1},fx:'every {D} gun jammed at once in the birthday salute outside {SC}, and the defenders sang happy birthday back',sg:1.5}},
 {t:'“Take the city as a birthday present,” says Defence Minister {DEF}. “Before the cake.”',e:{mil:1,happy:1,health:-1},fx:'the {D} army stormed {SC} on the birthday of {N}',sg:0.5},
 {t:'“A day of rest and a parade in the camp,” says Culture Minister {CUL}. “The city will still be there tomorrow.”',e:{happy:2,culture:1},fx:'the {D} army held a birthday parade outside {SC}',sg:1.5}]},
{id:'csg-union',c:'rights',t:'The Ladder Carriers’ Union',q:'The ladder carriers outside {SC} have formed a union. They are asking for overtime, a tea break every hour and a ruling on who carries the heavy end.',o:[
 {t:'“Pay the overtime,” says Finance Minister {FIN}. “Happy carriers carry faster.”',e:{equal:1,wealth:-1},fx:'the ladder carriers outside {SC} are on overtime, and carry very fast',sg:0.5},
 {t:'“Hold talks,” says Interior Minister {INT}. “Proper talks, with minutes.”',e:{civil:1,equal:1},fx:'talks with the ladder carriers outside {SC} are in their third day, with minutes',sg:1.5},
 {t:'“Let the soldiers carry their own ladders,” says Defence Minister {DEF}. “Every one of them has two arms.”',e:{mil:1,equal:-1},fx:'the soldiers outside {SC} carry their own ladders',sg:0.5,g:{p:0.5,w:'the soldiers shrug and carry them',l:'the soldiers join the union',e:{equal:1,mil:-1},fx:'the soldiers outside {SC} have joined the ladder carriers’ union, and want to talk about the heavy end',sg:1.5}}]},
{id:'csg-dog',c:'weird',t:'The Regiment’s Dog',q:'The regiment’s dog, a large and enthusiastic animal called Brigadier, has found a gap under the wall of {SC} and keeps going in and coming back with sausages.',o:[
 {t:'“Follow Brigadier,” says Defence Minister {DEF}. “Wherever the dog goes, we go.”',e:{mil:1,weird:1},fx:'{D} soldiers followed Brigadier the dog through a gap under the wall of {SC}',sg:0.5,g:{p:0.5,w:'the gap is wide enough for soldiers',l:'the gap is just wide enough for a dog',e:{weird:2,mil:-1},fx:'a {D} sergeant followed Brigadier the dog under the wall of {SC} and is stuck there, and the dog keeps bringing him sausages',sg:1.5}},
 {t:'“Promote the dog,” says Culture Minister {CUL}. “He has done more than some colonels.”',e:{happy:2},fx:'Brigadier the dog was promoted outside {SC}, and still fetches sausages',sg:1.5},
 {t:'“Widen the gap,” says Works Minister {WRK}. “Quietly. Tell the dog to keep going.”',e:{mil:1,sci:1},fx:'{D} sappers widened the gap Brigadier the dog found under the wall of {SC}',sg:0.5}]},
{id:'csg-tourists',c:'econ',t:'Siege Tourism',q:'Tourists from {CAP} have started coming out to watch the siege of {SC} from the hills, with picnics and opera glasses. A tour company is running coaches twice a day.',o:[
 {t:'“Charge them,” says Finance Minister {FIN}. “A viewing fee, and a programme.”',e:{tour:2,wealth:1},fx:'tourists pay to watch the siege of {SC} from the hills, programme included',sg:1.5},
 {t:'“Send them home,” says Defence Minister {DEF}. “A war is not a show.”',e:{mil:1,tour:-1},fx:'the tour coaches to {SC} have been sent back to {CAP}',sg:0.5},
 {t:'“Give them a show,” says Culture Minister {CUL}. “An assault at three, with commentary.”',e:{tour:2,culture:1},fx:'the assault on {SC} went in at three sharp, with commentary, and the tourists applauded',sg:0.5,g:{p:0.5,w:'the assault goes in on time',l:'the commentary gives the plan away',e:{tour:1,mil:-1},fx:'the commentator at {SC} read out the whole plan of attack to the crowd, and the defenders were listening',sg:1.5}}]},
{id:'csg-prophet',c:'weird',t:'A Prophet in the Camp',q:'A wandering prophet has arrived in the camp outside {SC} and announced that the city will fall “when the third crow sits on the gate”. Soldiers have begun counting crows.',o:[
 {t:'“Release three crows at the gate,” says Interior Minister {INT}. “Prophecy is a matter of logistics.”',e:{weird:2},fx:'three crows sat on the gate of {SC}, and the city believed the prophecy',sg:0.5,g:{p:0.5,w:'the crows sit on the gate',l:'the crows fly into our camp',e:{weird:2,mil:-1},fx:'the three crows settled on the {D} general’s tent instead, and the prophet has begun to look worried',sg:1.5}},
 {t:'“Send the prophet away,” says Defence Minister {DEF}. “My soldiers count enemies, not crows.”',e:{mil:1,relig:-1},fx:'the prophet left the camp outside {SC}, and the soldiers stopped counting crows',sg:0.5},
 {t:'“Let him stay and wait for the crows,” says Culture Minister {CUL}. “It would be rude to rush a prophecy.”',e:{relig:1,weird:1},fx:'the {D} army outside {SC} waits for the third crow',sg:1.5}]}
];
const CSG_SET=new Set(CSG_ISSUES.map(i=>i.id));
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.csg={CSG,CSG_ISSUES,CSG_HOLD,CSG_MULTS,CSG_MAX_ON,csgMsFor,csgDurWord,csgReady,csgLive,csgNorm,csgCity,csgPeople,csgOf,csgOn,csgAgainstMe,csgBlock,csgPick,csgDesk,csgStale,csgOptLine,csgNotice,csgStart,csgAdjust,csgPut};}catch(e){}
/* The questions a pass keeps (see passRun), wrapped here at the very end, after every section and before the game
   starts, so that each wraps every hook added before it; and the passes themselves: a page drawn (render, round all of
   its hooks), the map panel drawn on its own (updateMapPanel) and a map drawn (drawMap, plates included). */
territory=(f=>function(extra){return extra||!PASS.m?f.apply(this,arguments):passGet('terr',TERR_AT==null?'':TERR_AT,()=>f.call(this));})(territory);
politics=(f=>function(){return PASS.m?passGet('pol','',()=>f.call(this)):f.call(this);})(politics);
atWar=(f=>function(a,b){return PASS.m?passGet('war',a+'\u0001'+b,()=>f.call(this,a,b)):f.call(this,a,b);})(atWar);
warWith=(f=>function(id){return PASS.m&&S.nation?passGet('ww',myId()+'\u0001'+id,()=>f.call(this,id)):f.call(this,id);})(warWith);
protectedNow=(f=>function(id){return PASS.m?passGet('prot',id,()=>f.call(this,id)):f.call(this,id);})(protectedNow);
frontier=(f=>function(T){return PASS.m?passGet('front',T,()=>f.call(this,T)):f.call(this,T);})(frontier);
cityState=(f=>function(T){return PASS.m&&T?passGet('city',T,()=>f.call(this,T)):f.apply(this,arguments);})(cityState);
mpHarbours=(f=>function(T){return PASS.m&&T?passGet('harb',T,()=>f.call(this,T)):f.apply(this,arguments);})(mpHarbours);
landCredits=(f=>function(n){return PASS.m&&n&&typeof n==='object'?passGet('lcr',n,()=>f.call(this,n)):f.apply(this,arguments);})(landCredits);
render=(f=>function(){return PASS.m?f.apply(this,arguments):passRun(f,this,arguments);})(render);
updateMapPanel=(f=>function(){return PASS.m?f.apply(this,arguments):passRun(f,this,arguments);})(updateMapPanel);
drawMap=(f=>function(cv,P){return PASS.m?f.apply(this,arguments):passRun(f,this,arguments);})(drawMap);

