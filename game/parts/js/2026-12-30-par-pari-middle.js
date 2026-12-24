/*@eager: the titles must be known to Customise and the achievements to the register from the start, as the themes' and the achievements' parts are*/
/* ───────── Par Pari's middle way: its masters' titles and its achievements (24 December 2026; docs/par-pari.md › The middle) ─────────
   The owner asked for "a way to do something for totally average nations, like add cards and themes for closest to the
   middle": Middle cards, won by the number nearest 50, and three themes of them, one offered before every match. The rules are
   functions/parpari-core.js (PP_MIDS, ppMidBits), the cards the Par Pari page's (game/lazy/parpari.js). What a nation won
   there is not in the twelve themes' own bits (n.ppw, n.ppm: 2026-12-22-par-pari-themes.js) but with the feats in its Par
   Pari figures, n.ppo's f (2026-12-23-par-pari-achievements.js): a win and the gold laurel of each of the three, read by
   the server from the ladder record, and bull, a match won with a bullseye. test/par-pari-middle.test.mjs keeps the bits
   the same as the rules'. */
const PPMW_N={mean:'the Golden Mean',fence:'the Fence',subura:'the Subura'},PPMW_WON={mean:128,fence:256,subura:512},PPMW_GOLD={mean:1024,fence:2048,subura:4096};
const ppmwSum=o=>Object.values(o).reduce((a,b)=>a|b,0),ppmwHas=(n,b)=>(ppo(n,'f')&b)===b;
/* the masters' titles, beside those of the twelve */
Object.assign(UNLOCKS,Object.fromEntries(Object.keys(PPMW_N).map(k=>['t-ppm-'+k,{k:'title',n:'the Master of '+PPMW_N[k],src:'ppmidmaster'}])));
UNLOCK_SOURCES.push({earned:n=>Object.keys(PPMW_N).filter(k=>ppmwHas(n,PPMW_GOLD[k])).map(k=>'t-ppm-'+k),
  how:id=>{const k=/^t-ppm-([a-z]+)$/.test(id)?id.slice(6):'';return PPMW_N[k]?`Win ${PPO_N.GOLD} Par Pari matches in ${PPMW_N[k]}, attacking or defending: its gold laurel.`:null;}});
[['pp-mid1','b','Perfectly Adequate','Win a Par Pari match in a theme of the middle way: the Golden Mean, the Fence or the Subura.',n=>ppo(n,'f')&ppmwSum(PPMW_WON)],
 ['pp-mid3','s','No Strong Feelings','Win a Par Pari match in each of the middle way’s three themes.',n=>ppmwHas(n,ppmwSum(PPMW_WON))],
 ['pp-bull','s','Dead Centre','Win a Par Pari match in which your nation played a Middle card with exactly 50: a bullseye.',n=>ppoFeat(n,PPO_FEAT.bull)],
 ['pp-midgold','g','Nothing in Excess',`Win ${PPO_N.GOLD} Par Pari matches in the Golden Mean, and take its gold laurel.`,n=>ppmwHas(n,PPMW_GOLD.mean)],
 ['pp-midmaster','p','Extremely Average',`Take the gold laurel in all three themes of the middle way: ${PPO_N.GOLD} wins in each.`,n=>ppmwHas(n,ppmwSum(PPMW_GOLD))]]
  .forEach(([id,t,nm,d,has])=>achDef('pp',id,t,nm,d,1,x=>achYes(has(x.n)),{fm:'bool'}));
/* the page has read the figures (ppoSync): a gold laurel new to the nation is told, with its title */
ppoSync=(f=>function(){
  const was=ppo(S.nation,'f'),r=f.apply(this,arguments),now=ppo(S.nation,'f');
  for(const k of Object.keys(PPMW_N))if((now&~was)&PPMW_GOLD[k])toast(`${PPMW_N[k][0].toUpperCase()+PPMW_N[k].slice(1)}: fifty wins and its gold laurel. A new title for Customise: the Master of ${PPMW_N[k]}.`);
  return r;})(ppoSync);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppmw={PPMW_N,PPMW_WON,PPMW_GOLD};}catch(e){}
