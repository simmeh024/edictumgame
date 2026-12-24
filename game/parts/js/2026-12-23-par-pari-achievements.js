/*@eager: the achievements must be in the register and checked at every commit from the start, and the nation's Par Pari figures (n.ppo) must outlive the first read and save, as the themes' bits do*/
/* ───────── Par Pari's achievements (23 December 2026; docs/par-pari.md › Achievements) ─────────
   The owner asked (21 December 2026): "add achievements to par pari, each rank should give achievements as well as
   losses, wins, ties and some rare ones that are very hard to do". A category of their own in the register, before
   Odd and secret: one for every group from Paper to Porphyry, for matches won, lost and drawn (a draw is rare: twenty
   cards turned and every one level), for defences held and runs of wins, and the rare ones, which the server sees in a
   match and keeps on the ladder record for good (fx, functions/parpari-core.js ppFeats): a win in sudden death, 5–0,
   an upset, the Giant Killer, a win from behind, a whole day of attacks won; nations beaten in many regions; the
   twelve themes mastered. The two Par Pari achievements made before (the Polymath of the Arena and the Victor of the
   First Games) join the category; their ids stay.
   The achievements read the nation's own figures, n.ppo {w won, l lost, d drawn, h defences held, r the longest run,
   g the highest group, b the regions beaten, m the themes mastered, f the feats, and beside them
   the middle way's bits (2026-12-30-par-pari-middle.js)}: the page copies them from the ladder
   record each time it reads it (ppoSync, from the server's me.ho, ppHonours), and a save holds them to that record
   (ppHonoursKeep, functions/civic.js). test/par-pari-achievements.test.mjs keeps PPO_K, PPO_FEAT and PPO_N the same
   as the rules'. The General Staff's n.ppa is another thing: these are n.ppo. */
ACH_CATS.splice(ACH_CATS.length-1,0,['pp','Par Pari']);ACH_CAT.pp='Par Pari';
const PPO_K=['w','l','d','h','r','g','b','m','f'],PPO_FEAT={sd:1,sweep:2,upset:4,giant:8,back:16,day:32,bull:64};
/* the rules' numbers the words say: the Seals of an upset and of a giant, the matches of a day, the wins of a gold laurel */
const PPO_N={UPSET:150,GIANT:250,TICKETS:25,GOLD:50,THEMES:12,TOP:6};
function ppoClean(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const out={};
  for(const k of PPO_K){const v=Number.isFinite(+o[k])&&+o[k]>0?Math.floor(+o[k]):0,x=k==='f'?v&16383:Math.min(v,k==='g'?PPO_N.TOP:k==='m'?PPO_N.THEMES:1e7);if(x)out[k]=x;}
  return Object.keys(out).length?out:null;
}
/* kept as the nation is read: those nine whole numbers, nothing else */
NORM_HOOKS.push((n,d)=>{const o=ppoClean(d&&d.ppo);if(o)n.ppo=o;else delete n.ppo;});
const ppo=(n,k)=>{const o=n&&n.ppo;return o&&Number.isFinite(+o[k])?Math.max(0,Math.floor(+o[k])):0;};
const ppoFeat=(n,b)=>achYes(ppo(n,'f')&b);
const ppoPlayed=n=>ppo(n,'w')+ppo(n,'l')+ppo(n,'d');

/* the ranks: the groups, Paper (a first match) to Porphyry, by the figure g, which still counts them without Lapis (PP_HO_TOP
   in functions/parpari-core.js): the saves hold it so. Lapis has a bit in f instead (PP_HO_LAPIS) */
[['pp-paper','b','The Cards Turn',0,'Play your first match of Par Pari, and take your place in Paper.'],
 ['pp-parchment','b','Signed on Parchment',1,'Reach the Parchment group of Par Pari.'],
 ['pp-vellum','s','Bound in Vellum',2,'Reach the Vellum group of Par Pari.'],
 ['pp-bronze','s','Struck in Bronze',3,'Reach the Bronze group of Par Pari.'],
 ['pp-marble','g','Carved in Marble',4,'Reach the Marble group of Par Pari.'],
 ['pp-lapis','g','Set in Lapis',-1,'Reach the Lapis group of Par Pari.'],
 ['pp-gold','p','Gold Leaf',5,'Reach the Gold group of Par Pari.'],
 ['pp-porphyry','x','Clad in Porphyry',6,'Reach Porphyry, the top group of Par Pari.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,1,x=>achYes(g<0?ppo(x.n,'f')&8192:g?ppo(x.n,'g')>=g:ppoPlayed(x.n)>=1),{fm:'bool'}));
/* won, attacking or defending, every season */
[['pp-win1','b','Tiro',1,'Win a match of Par Pari, attacking or defending.'],
 ['pp-win10','b','The Crowd Takes Notice',10,'Win 10 Par Pari matches.'],
 ['pp-win50','s','Veteranus',50,'Win 50 Par Pari matches.'],
 ['pp-win100','g','Primus Palus',100,'Win 100 Par Pari matches, and stand first among the gladiators of the school.'],
 ['pp-win250','g','Hero of the Sand',250,'Win 250 Par Pari matches.'],
 ['pp-win500','p','Rudiarius',500,'Win 500 Par Pari matches, and take the wooden sword of a gladiator set free.'],
 ['pp-win1000','x','Mille Victoriae',1000,'Win 1,000 Par Pari matches.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,g,x=>ppo(x.n,'w'),g===1?{fm:'bool'}:{}));
/* lost: the cards turn again */
[['pp-loss1','b','Pollice Verso',1,'Lose a match of Par Pari. The crowd’s thumbs turned; the cards will turn again.'],
 ['pp-loss10','b','Dust Yourself Off',10,'Lose 10 Par Pari matches, and come back for more.'],
 ['pp-loss50','s','Sand in the Teeth',50,'Lose 50 Par Pari matches.'],
 ['pp-loss100','s','Gracious in Defeat',100,'Lose 100 Par Pari matches, and shake every hand.'],
 ['pp-loss250','g','Morituri Te Salutant',250,'Lose 250 Par Pari matches. Those about to lose salute you.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,g,x=>ppo(x.n,'l'),g===1?{fm:'bool'}:{}));
/* drawn: twenty cards turned and every one level, which hardly ever happens */
[['pp-draw1','g','Par Pari Refertur',1,'Draw a match of Par Pari: twenty cards turned, and not one between you. Like for like.'],
 ['pp-draw2','p','Twice Alike',2,'Draw two Par Pari matches.'],
 ['pp-draw3','x','Mirror Image',3,'Draw three Par Pari matches.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,g,x=>ppo(x.n,'d'),g===1?{fm:'bool'}:{}));
/* defences held: the two cards the nation leaves to play while its player is away */
[['pp-hold1','b','Hold the Gate',1,'Win a Par Pari match as the defender, while your defence plays for you.'],
 ['pp-hold25','s','The Wall Holds',25,'Hold 25 defences in Par Pari.'],
 ['pp-hold100','g','Unbreached',100,'Hold 100 defences in Par Pari.'],
 ['pp-hold250','p','Keeper of the Gate',250,'Hold 250 defences in Par Pari.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,g,x=>ppo(x.n,'h'),g===1?{fm:'bool'}:{}));
/* runs: attacks won in a row */
[['pp-run3','b','Three in a Row',3,'Win three Par Pari attacks in a row.'],
 ['pp-run5','s','On a Roll',5,'Win five Par Pari attacks in a row.'],
 ['pp-run10','g','Ten Without a Fall',10,'Win ten Par Pari attacks in a row.'],
 ['pp-run20','p','Twenty Unbeaten',20,'Win twenty Par Pari attacks in a row.'],
 ['pp-run30','x','The Crowd on Its Feet',30,'Win thirty Par Pari attacks in a row.'],
 ['pp-run50','o','Invictus',50,'Win fifty Par Pari attacks in a row. Unconquered.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,g,x=>ppo(x.n,'r'),t==='o'?{sec:'The arena gives one title rarely: to the nation that comes back from every attack with the laurel, again and again and again.'}:{}));
/* the feats, seen by the server in the match itself */
[['pp-sudden','b','Sudden Death','sd','Win a Par Pari match in sudden death.'],
 ['pp-sweep','g','Five for Five','sweep','Win a Par Pari match 5–0: every card to you.'],
 ['pp-upset','g','The Underdog','upset',`Beat a nation ${PPO_N.UPSET} Seals or more above you in Par Pari.`],
 ['pp-giant','p','Giant Killer','giant',`Beat a nation ${PPO_N.GIANT} Seals or more above you in Par Pari.`],
 ['pp-back','p','From Behind','back','Lose both of your own picks in a Par Pari match, and still win it.'],
 ['pp-day','x','Dawn to Dusk','day',`Win ${PPO_N.TICKETS} Par Pari attacks in one day.`]]
  .forEach(([id,t,nm,k,d])=>achDef('pp',id,t,nm,d,1,x=>ppoFeat(x.n,PPO_FEAT[k]),{fm:'bool'}));
/* the world: nations beaten from many regions, a computer nation's too */
[['pp-reg5','s','Far and Wide',5,'Beat nations from 5 regions in Par Pari.'],
 ['pp-reg12','g','Across the Seas',12,'Beat nations from 12 regions in Par Pari.'],
 ['pp-reg20','x','Orbis Terrarum',20,'Beat nations from 20 regions in Par Pari: the whole world, near enough.']]
  .forEach(([id,t,nm,g,d])=>achDef('pp',id,t,nm,d,g,x=>ppo(x.n,'b')));
/* the twelve themes, each mastered: fifty wins and its gold laurel in every one */
achDef('pp','pp-master12','o','Master of the Twelve',`Win ${PPO_N.GOLD} Par Pari matches in every one of the twelve themes: all twelve gold laurels.`,PPO_N.THEMES,x=>ppo(x.n,'m'),
  {sec:'Every theme in the arena has its master. One nation, one day, may be master of them all.'});
/* the two made before, in the category with the rest (their ids, and so every record of them, stay) */
for(const id of ['odd-pppolymath','odd-ppvictor'])if(ACH_BY_ID[id])ACH_BY_ID[id].c='pp';

/* the page has read the ladder record's figures (the server's me.ho): what is higher than the nation's own goes into
   its record, and the commit tells any achievement it earns. Never lower: a figure the record no longer shows (an early
   win a later season forgot) stays, and the save holds it to the record when anything new is claimed. Not before the
   nation's own save is read (pruSync says why) */
function ppoSync(h){
  const n=S.nation;if(!n||n.npc||OBS||!S.ownIn)return;
  const o=ppoClean(h);if(!o)return;
  const was=ppoClean(n.ppo)||{},nx={};let grew=false;
  for(const k of PPO_K){const v=k==='f'?(was.f||0)|(o.f||0):Math.max(was[k]||0,o[k]||0);if(v)nx[k]=v;if(v!==(was[k]||0))grew=true;}
  if(!grew)return;
  const x=clone(n);x.ppo=nx;commit(x);
}
/* the Par Pari achievements as the record page draws them: earned or not, how far along, a secret one hidden until
   earned; the register opened at the category, or at one of them */
function ppoRows(){
  const n=S.nation,had=(n&&n.ach)||{},x=achCtx(n,myId(),Date.now(),true),rows=[];
  for(const a of ACH){if(a.c!=='pp'||!achOn(a))continue;const r=achVal(a,x),on=!!had[a.id];
    rows.push({id:a.id,t:a.t,tn:ACH_TIER[a.t].n,n:a.sec&&!on?'A secret achievement':a.n,d:a.sec&&!on?'Kept secret until it is earned.':a.d,on,due:!on&&achMet(r),v:Math.min(r.v,r.g),g:r.g,bool:a.fm==='bool',sec:!!(a.sec&&!on),medal:achMedal(a.t)});}
  return rows;
}
function ppoCat(){S.achFor=null;S.achCat='pp';S.achF='all';}
function ppoGo(id){uxOpen('achievements',ppoCat,id&&ACH_BY_ID[id]?'#'+CSS.escape('ach-'+id):'#ach-list');}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppo={PPO_K,PPO_FEAT,PPO_N,ppoSync,ppoRows,ppoClean};}catch(e){}
