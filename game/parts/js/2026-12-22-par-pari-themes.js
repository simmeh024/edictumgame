/*@eager: the themes won (n.ppw) and mastered (n.ppm) must outlive the first read and save, and the titles and the Polymath of the Arena must be known to Customise and the achievements from the start, as the crates' are*/
/* ───────── Par Pari's themes: the masters' titles and the Polymath of the Arena (22 December 2026; docs/par-pari.md › Themes) ─────────
   The owner asked (20 December 2026) for a theme to every match, its cards close to it, and took every idea for it:
   among them a laurel for 10, 25 and 50 wins in a theme, the gold one with the theme's title, and the Polymath of the Arena, an
   achievement for winning in all twelve themes played all year. The rules are functions/parpari-core.js (PP_THEMES,
   PP_STD); the Par Pari page (game/lazy/parpari.js) draws the themes. Kept here, from the start: the nation's own record
   of the themes it has won (n.ppw, a bit for each of the twelve in PP_STD's order) and mastered (n.ppm), public like
   n.ppc. The page sets them from the ladder record it reads (pptSync); the save holds them to that record's results
   (ppThemeKeep, functions/civic.js). test/par-pari-themes.test.mjs keeps PPT_STD and PPT_GOLD the same as the core's. */
const PPT_STD=['treasury','forum','legion','academy','tour','temple','games','green','law','plague','court','market'];
const PPT_N={treasury:'the Treasury',forum:'the Forum',legion:'the Legion',academy:'the Academy',tour:'the Grand Tour',temple:'the Temple',games:'Bread and Games',
  green:'the Green Earth',law:'Law and Order',plague:'the Plague Year',court:'the Emperor’s Court',market:'the Market'};
const PPT_ALL=(1<<PPT_STD.length)-1,PPT_GOLD=50;
const pptBits=(n,f)=>Math.floor(+(n&&n[f])||0)&PPT_ALL;
/* kept as the nation is read: twelve bits each, nothing else */
NORM_HOOKS.push((n,d)=>{for(const f of ['ppw','ppm']){const v=d&&Number.isInteger(d[f])?d[f]&PPT_ALL:0;if(v)n[f]=v;else delete n[f];}});
/* the masters' titles: "the Master of the Legion", one for the gold laurel of each theme */
Object.assign(UNLOCKS,Object.fromEntries(PPT_STD.map(k=>['t-ppm-'+k,{k:'title',n:'the Master of '+PPT_N[k],src:'ppmaster'}])));
UNLOCK_SOURCES.push({earned:n=>PPT_STD.filter((k,i)=>(pptBits(n,'ppm')>>i)&1).map(k=>'t-ppm-'+k),
  how:id=>{const k=/^t-ppm-([a-z]+)$/.test(id)?id.slice(6):'';return PPT_N[k]?`Win ${PPT_GOLD} Par Pari matches in ${PPT_N[k]}, attacking or defending: its gold laurel.`:null;}});
achDef('odd','odd-pppolymath','g','Polymath of the Arena','Win a Par Pari match in every one of its twelve themes.',1,x=>achYes(pptBits(x.n,'ppw')===PPT_ALL),
  {fm:'bool',sec:'The Treasury and the Temple, the Legion and the Academy, the Forum and the Market: the Magister says a nation is only known by the company it beats.'});
/* the page has read the ladder record's themes (tr: {theme: [won, lost, drawn]}): a theme won or mastered for the first
   time goes into the nation's record, and a new title is told. Not before the nation's own save is read (pruSync says why) */
function pptSync(tr){
  const n=S.nation;if(!n||n.npc||OBS||!S.ownIn||!tr||typeof tr!=='object')return;
  let w=0,m=0;
  PPT_STD.forEach((k,i)=>{const won=Array.isArray(tr[k])?Math.floor(+tr[k][0]||0):0;if(won>=1)w|=1<<i;if(won>=PPT_GOLD)m|=1<<i;});
  const w0=pptBits(n,'ppw'),m0=pptBits(n,'ppm'),nw=w&~w0,nm=m&~m0;
  if(!nw&&!nm)return;
  const x=clone(n);x.ppw=w0|w;if(m0|m)x.ppm=m0|m;commit(x);if(S.nation!==x)return;
  PPT_STD.forEach((k,i)=>{if((nm>>i)&1)toast(`${PPT_N[k][0].toUpperCase()+PPT_N[k].slice(1)}: fifty wins and its gold laurel. A new title for Customise: the Master of ${PPT_N[k]}.`);});
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppt={PPT_STD,PPT_GOLD,pptSync,pptBits};}catch(e){}
