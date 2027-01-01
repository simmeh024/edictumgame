/*@eager: ISSUES is numbered as the game loads, and a nation remembers the edicts it has seen by number*/
/* ───────── edicts that give an Airport more gates (1 January 2027; docs/gate-edicts.md) ─────────
   The owner asked for "10 randomized edicts that expand the number of gates an airport has": gat-*, all random, for a
   nation with an Airport that has room for another gate. In each, one answer adds a gate, one adds two at a higher price
   and one adds none. {APT} in a text is the city of the Airport it is about, drawn from the nation's own (gatPort), and
   e.gate is how many gates an answer adds to it: they are kept on the building (b.gx, cxBldExtras), at most AIR_RULES.more
   beside those of its tier. The other effects are the economy edicts' (2026-12-22-economy-edicts.js).
   Written once, never moved: a new edict goes after the last one, in a list of its own. */
const GAT_ISSUES=[
{id:'gat-mop-door',c:'society',t:'The Door Behind the Mops',q:'A cleaner at the Airport in {APT} was looking for a bucket, moved a cupboard and found a door. Behind it is a complete gate: forty seats, a carpet, a desk with a pen on a chain, and a window with a view of the runway. It was built, opened by a minister and then mislaid. The clock on its wall is right. Nobody knows who has been winding it.',o:[
 {t:'“Dust it, and put a flight on it,” says cleaner Winnifred Castlebury. “I have done the windows already.”',e:{gate:1,happy:1,tax:1},fx:'the newest gate in {N} is twenty years old, and people ask for it by name'},
 {t:'“Then move every cupboard in the building,” says surveyor Tobias Ellwanger. “A place that can lose one gate has lost two.”',e:{gate:2,econ:-1,stk:{goods:-1}},fx:'the Airport in {APT} has found another gate behind the coffee machine, and a man who had been waiting there since spring'},
 {t:'“Find out who winds that clock,” says Interior Minister {INT}. “Then shut the door again, quietly.”',e:{safety:2,happy:-1},fx:'the clock behind the cupboard in {APT} is watched day and night, and is still right'}]},
{id:'gat-apron-bus',c:'econ',t:'A Tour of the Tarmac',q:'The Airport in {APT} has more flights than gates, so some passengers go out to their aircraft by bus. The ride takes four minutes. Driver Osric Penhallick makes it last twenty-five. He shows them the fire station, the lamp post that a wing once touched, and his brother-in-law, who waves. Some people have missed their flight on purpose to go round again. The airlines would like a door with an aircraft behind it.',o:[
 {t:'“Paint two more stands beside the building and buy two flights of stairs,” says apron manager Ludmila Garforde. “People have legs.”',e:{gate:2,health:1,tour:-2,stk:{iron:-1}},fx:'passengers in {APT} walk to their aircraft, in the rain, with dignity'},
 {t:'“I have a new bit about the windsock,” says Osric Penhallick.',e:{tour:2,culture:1,econ:-2},fx:'the bus tour of the tarmac in {APT} sells more tickets than two of the airlines'},
 {t:'“One proper gate, with a roof on it,” says airline planner Cyprian Oxenford. “The bus can have the rest.”',e:{gate:1,econ:1,tax:1},fx:'half of the travellers in {APT} step straight into their aircraft, and the other half have met the brother-in-law'}]},
{id:'gat-perfume-maze',c:'econ',t:'Past the Perfume',q:'The shop at the Airport in {APT} began as a shelf that sold mints. It has since swallowed the bookstall, the chapel and the benches, and it stands where two more gates were meant to be. To reach an aircraft you walk six hundred metres past perfume, cheese and watches, with a bend every few steps, so that you never see the end. Last month thirty people missed their flight inside it. One of them now works there.',o:[
 {t:'“Two gates, one straight corridor, and the mints may stay,” says gate agent Rosamund Tickleford.',e:{gate:2,happy:1,econ:-2,inc:['goods',-0.15,5]},fx:'you can see the aircraft from the front door in {APT}, and travellers keep stopping to look at it'},
 {t:'“Take one gate, and leave me the bends,” says shopkeeper Valentin Ashgrave. “People buy at a bend.”',e:{gate:1,econ:1,equal:-1,happy:-1},fx:'a gate has opened in {APT}, between the watches and the cheese, and is on offer this week'},
 {t:'“I have seen the figures. Sell the runway and keep the shop,” says Finance Minister {FIN}. “I am only half joking.”',e:{econ:2,wealth:1,happy:-2},fx:'the shop in {APT} has a second floor, and rescue teams with biscuits patrol the perfume'}]},
{id:'gat-cabbage-strip',c:'nature',t:'The Cabbages Beside the Runway',q:'Where the next gates of {APT} ought to be, there is a field of cabbages. It belongs to Agatha Fernsbury, who is eighty-four. Every year since the runway came she has been offered money for it, and every year she has sent the letter back with a cabbage. This spring she has changed her mind. She will sell, if a gate is named after Clementine, the best cow she ever had. The airlines do not know how to print that on a ticket.',o:[
 {t:'“Gate Clementine it is,” says airport announcer Phineas Larkspurre. “It sounds better than B4, and I am the one who has to say it.”',e:{gate:1,happy:1,env:-1},fx:'flights from {APT} leave on time from Gate Clementine, under a portrait of her looking thoughtful'},
 {t:'“Buy all of it, at three times the price, and build two,” says property agent Drusilla Kingscott. “She can name them both. She can name my car.”',e:{gate:2,happy:1,tax:2,env:-2},fx:'travellers in {APT} are asked to keep Gate Clementine and Gate Buttercup apart, as people once had to'},
 {t:'“It is good soil, and there is not much of it,” says agronomist Leopold Munkerton. “Aircraft can wait. Cabbages cannot.”',e:{env:2,cons:1,econ:-1},fx:'aircraft in {APT} queue behind a field of cabbages, and the cabbages have doubled in price'}]},
{id:'gat-orphan-plane',c:'rights',t:'Whose Aeroplane Is This?',q:'An aircraft has been standing against the terminal in {APT} for eight years, exactly where a gate should open. It has no engines, no papers and no owner. Every airline has been asked, and every airline has looked at the ceiling. By law a thing cannot be moved until somebody admits to it. Meanwhile someone has hung curtains in the windows, and on Sundays there is a smell of soup.',o:[
 {t:'“I admit to it,” says retired lawyer Hortensia Peverstone. “There. Now tow it away before I change my mind.”',e:{gate:1,stk:{iron:0.5},corrupt:1},fx:'there is a new gate in {APT}, and one lawyer in {N} has owned an aircraft for a quarter of an hour'},
 {t:'“Saw off the nose and the tail, and it is a corridor,” says welder Casimir Dapplewood. “It would lead to two gates, and it has seats.”',e:{gate:2,sci:1,safety:-2,stk:{iron:-1}},fx:'passengers in {APT} walk through one aircraft to get to another, and a few of them sit down too soon'},
 {t:'“First the soup,” says social worker Philomena Tuppenworth. “Somebody lives there, and it is cold outside.”',e:{equal:2,happy:1,econ:-1},fx:'the aircraft in {APT} has a doorbell, a postman and a family of five, and still no engines'}]},
{id:'gat-gate-seventeen',c:'gov',t:'Please Go to Gate 17',q:'The sign in the hall of the Airport in {APT} points the way to gates 1 to 20. There have never been that many. A mayor ordered it in a good year, for the future, and the future is late. Travellers go looking. A school class was found behind the boiler house, still walking in pairs, and a bishop has written a letter. The sign maker says that a new sign would cost nearly as much as a gate.',o:[
 {t:'“Signs should tell the truth. It is cheaper,” says proofreader Ambrose Fennimoor.',e:{corrupt:-1,edu:1,econ:-1},fx:'the sign in {APT} shows only the gates there are, and the hall looks twice as big and half as hopeful'},
 {t:'“Then build Gate 17,” says former mayor Erasmus Underhaye. “I only want my sign to be less wrong.”',e:{gate:1,happy:1,corrupt:1},fx:'there is a Gate 17 in {APT} at last, and people ask to be sent there'},
 {t:'“Two gates, and paint out the rest,” says sign maker Minerva Stallybrook. “I charge by the number.”',e:{gate:2,tax:1,stk:{timber:-1.5}},fx:'the Airport in {APT} has more gates and a shorter sign, and the bishop has written again, to say thank you'}]},
{id:'gat-red-carpet',c:'gov',t:'The Gate That Nobody May Use',q:'Beside the other gates of {APT} there is one for visiting heads of state. It has a red carpet, a palm and a bowl of grapes. It was last used three years ago, by a president who had been sent to the wrong city. The carpet is brushed every morning all the same, and the grapes are changed. In the next hall six hundred people sit on their suitcases and watch, through the glass, a man brushing a carpet.',o:[
 {t:'“Open the door,” says traveller Juniper Haverstoke, from her suitcase. “We will wipe our feet.”',e:{gate:1,equal:2,cons:-2},fx:'ordinary people in {APT} board their aircraft over a red carpet, slowly, and waving'},
 {t:'“And when a queen comes, where do I put her?” says Foreign Minister {FOR}. “On a suitcase?”',e:{cons:2,tour:1,equal:-2},fx:'the grapes in {APT} are fresh every morning, and no queen has come'},
 {t:'“Open it, and build one beside it while my men are here,” says contractor Barnabas Whitlocke. “The carpet is long enough for two.”',e:{gate:2,equal:1,tax:2},fx:'the red carpet in {APT} has been cut in half, and both halves lead to the seaside'}]},
{id:'gat-big-top',c:'weird',t:'Now Boarding in the Big Top',q:'The Zambelloni Circus has gone bankrupt next door to the Airport in {APT}, and offers its tent in place of its debts. It is striped, it is dry, and it holds two thousand people. The airport needs exactly such a thing. An engineer has been round with a tape, and an aircraft would fit against either door. The acrobats are included. So is a sea lion, who has already learnt to check tickets, or at any rate to take them.',o:[
 {t:'“Two doors, two gates, open by Friday,” says ringmaster Octavian Zambelloni. “I will announce the flights myself.”',e:{gate:2,culture:1,safety:-2,tax:1},fx:'flights from {APT} are announced with a drum roll, and delays with a sad trombone'},
 {t:'“One gate, of brick, by people who build for a living,” says structural engineer Henrike Vellacourt. “A tent is a sail with people in it.”',e:{gate:1,safety:1,culture:-1,stk:{timber:-0.5}},fx:'the new gate in {APT} has four walls and no stripes, and children are told that the tent went to live on a farm'},
 {t:'“Pay their debts and let them perform,” says theatre critic Lavinia Wimpleton. “A country needs a circus more than it needs a queue.”',e:{culture:2,happy:1,stk:{goods:-1}},fx:'the circus plays every night beside the runway in {APT}, and pilots dip a wing to the trapeze'}]},
{id:'gat-mosaic-floor',c:'culture',t:'A Fish, a Bather and Half a Goat',q:'Workmen digging the foundations of a new gate in {APT} have struck a floor. It is eighteen centuries old. It belonged to a bathhouse, and shows a fish, a bather and half a goat in small coloured stones. The other half of the goat is under the place for a second gate. Archaeologists have put a rope around everything and are brushing. The digger stands by with its engine running, by the hour.',o:[
 {t:'“Build over it, with a floor of glass,” says architect Seraphine Yarborne. “People will have something to look at while they are late.”',e:{gate:1,culture:2,tax:1,econ:-1},fx:'travellers in {APT} board their aircraft across a bathhouse, and lift their feet over the fish'},
 {t:'“Lift it out stone by stone, and dig for both,” says museum director Ignatia Kettlestane. “We have glue, and we have a photograph.”',e:{gate:2,culture:-2,stk:{goods:-0.5}},fx:'the mosaic of {APT} hangs in a museum, and has a fish, a bather and a whole goat, though not the same goat'},
 {t:'“Switch that digger off,” says archaeologist Bertrand Hobblethwaite. “The goat has waited for eighteen centuries. So can you.”',e:{culture:2,sci:1,econ:-2},fx:'the bathhouse in {APT} is open to visitors, who come by train'}]},
{id:'gat-chess-gate',c:'society',t:'White Moves First, and Leaves First',q:'Two airlines have both been sold the same gate in {APT}, for the same minute of every morning. The airport calls it a printing error. So each day at 7.40 two captains sit down at the desk and settle it with a game of chess. The passengers of both flights stand around the board, bring coffee and give advice, and the loser leaves at noon. The betting is said to be worth more than the freight.',o:[
 {t:'“Build a second one. It is not a difficult position,” says Captain Evangeline Starkwell. “I am two pawns down, and I have a flight to catch.”',e:{gate:1,econ:1,culture:-1},fx:'both flights leave {APT} at 7.40, and their captains finish the game over the radio'},
 {t:'“Build two. Next year they will sell it three times,” says timetable clerk Osbert Jessamine. “I know them.”',e:{gate:2,corrupt:1,stk:{iron:-1,goods:-0.5}},fx:'the Airport in {APT} has more gates than mistakes, for now'},
 {t:'“Leave it, and sell tickets,” says Minister of Culture and Sport {CUL}. “It is the one sport for which we are on time.”',e:{culture:2,tour:1,econ:-2},fx:'the morning game in {APT} is shown live, and an airline has hired a grandmaster who cannot fly'}]}
];
/* the city whose Airport edict id is about: one of the nation's own, with room for a gate if any has it, the same one all
   through the edict; on the result page the one that got the gates (GAT_LAST), which may be full now */
let GAT_LAST={id:'',c:-1};
function gatPort(n,id,now=Date.now()){
  const L=n&&!n.npc?cityList(n).map(c=>({c,q:airBld(c,now)})).filter(x=>x.q):[],R=S.result,was=R&&R.id===id&&GAT_LAST.id===id&&L.find(x=>x.c.c===GAT_LAST.c);if(was)return was;
  const room=L.filter(x=>x.q.x<AIR_RULES.more),k=x=>hash(id+'|'+x.c.c);
  return (room.length?room:L).reduce((a,b)=>!a||k(b)>k(a)?b:a,null);
}
function gatOpen(n){try{const x=nbWorks(n,'airport')&&gatPort(n,'');return !!x&&x.q.x<AIR_RULES.more;}catch(e){return false;}}
/* after every older edict, so no edict's number moves */
for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.w=2;ISSUES_RANDOM.push(is);}
/* which edict a text is of, as the visitors' edicts find theirs (gwyOf): counted again once the texts are in (0005-late-texts.js) */
let GAT_AT=new Map();
function gatOf(t){if(!GAT_AT.has(t))GAT_AT=new Map(GAT_ISSUES.flatMap(is=>[is.t,is.q,...is.o.flatMap(o=>[o.t,o.fx])].map(x=>[x,is.id])));return GAT_AT.get(t)||'';}
fill=(f=>function(t,n,x){
  let s=t;if(typeof s==='string'&&s.indexOf('{APT}')>=0){let p=null;try{p=gatPort(n,gatOf(t));}catch(e){}s=s.split('{APT}').join(p?cityLabel(n,p.c):n&&n.capital||'the capital');}
  return f.call(this,s,n,x);
})(fill);
/* how many gates an answer adds there: what it says, or what there is room for */
const gatAdd=(p,g)=>p?clamp(AIR_RULES.more-p.q.x,0,g|0):0;
const gatN=v=>`${['no','one','two','three','four'][v]||v} more ${v===1?'gate':'gates'}`;
/* before the vote, on the answer's card (jveOptLine) */
function gatWords(n,g,id){
  const p=gatPort(n,id),v=gatAdd(p,g);if(!v)return [p?'there is no room for another gate at your Airports':'you have no Airport to give a gate'];
  return [`${gatN(v)} at the Airport in ${cityLabel(n,p.c)} (${airGates(p.q.t,p.q.x)} → ${airGates(p.q.t,p.q.x+v)})`];
}
/* the answer: the gates are on the building at once */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[];
  try{const g=opt&&opt.e&&opt.e.gate;if(!g||!n||n.npc)return notes;
    const id=(ent&&ent.id)||(prior&&prior.id)||'',p=gatPort(n,id,now||Date.now()),v=gatAdd(p,g),b=v&&(p.c.b||[]).find(b=>b&&b.k==='airport');if(!b)return notes;
    b.gx=p.q.x+v;GAT_LAST={id,c:p.c.c};const all=airGates(p.q.t,b.gx);
    notes.push(['Airport',`${cap1(gatN(v))} at the Airport in ${cityLabel(n,p.c)}. It has ${all} now, so ${all} routes can start there.`]);
  }catch(e){console.warn('gate edicts',e);}
  return notes;
})(geoAfter);
