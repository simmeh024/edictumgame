/* ───────── Citadel Ares: the Armed Forces page (#806; docs/ca-army.md; ideas 19, 58, 128 and 279) ─────────
   A page of its own (#army) for the nation's whole army, in the menu after Cities: a simple view with a line for each division, which
   a player starts with, and an expert view with the Order of Battle. This part keeps the hooks: the menu, the address, the page that asks for its lazy
   pages, the view chosen, what is folded, and drawing it again as news comes in. The page itself is caarmy (game/lazy/caarmy.js), drawn from what
   the game follows already; it opens no listener of its own. One read belongs to it: the designs, while it is open
   (ca.refit-designs, 2026-12-23-ca-refits.js). castrcore is the server's strength formula (functions/ca-strength-core.js).
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. Elsewhere the menu has no such
   entry and the address shows the Nation page, as an address the game does not know does. */
/* sig, min: what the page was last drawn from, and in which minute */
const CAY={sig:'',min:0};
const cayHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation&&S.mode==='world';
const CAY_MODS=['caarmy','cadivcore','careadycore','cadivs','camarchcore','castrcore','cabattle','caordercore'];
const cayMod=()=>{const l=CAY_MODS.map(k=>lzMod(k));return l.every(Boolean)?l[0]:null;};

/* ── the view ── simple until the player chooses the other one; kept on this device */
const CAY_KEY='statehood.armyView';
const cayExpert=()=>{try{return localStorage.getItem(CAY_KEY)==='expert';}catch(e){return CAY.view==='expert';}};
function cayView(k){CAY.view=k;try{if(k==='expert')localStorage.setItem(CAY_KEY,k);else localStorage.removeItem(CAY_KEY);}catch(e){}render();}
/* ── what is folded ── a base starts open where there is room, or when it is the only one; a division and a reserve start folded. What the player chose
   is kept for the visit, by the game's own memory for folding parts (uxDetailKey: data-uxk) */
const cayOpen=k=>{const shut=UXP.data.folds['native:army:'+k];return typeof shut==='boolean'?!shut:/^b:/.test(k)&&(cabMine().length<2||!cwmPhone());};

LZ_API.castrcore=()=>({});
LZ_API.caarmy=()=>({S,CDV,CAB,CAB_LV,COR,CRF,esc,caCfg,cabMine,lzMod,regMs,fmtWait,fmtPopShort,cellOf,open:cayOpen,expert:cayExpert,locked:cpwLocked,title:()=>CPW_TITLES[cpwTitle(S.uid)]});

/* ── the page ── */
EXT_PAGES.push('army');NAV_LABELS.army='Armed Forces';
const caySig=()=>[CAB.ver,CDV.reads,CDV.err,CMR.reads,CRF.reads,COR.reads,cabMine().length].join('|');
VIEWS_EXT.army=now=>{
  now=now||Date.now();if(!cayHere())return nationView(syncInbox(S.nation,now),now);
  CAY.sig=caySig();CAY.min=Math.floor(now/60000);
  const m=cayMod();return m?m.page(now):`<header class="vh" data-ca="ca1"><p class="eyebrow">Ministry of war</p><h1>Armed Forces</h1></header>${lzWait(CAY_MODS.find(k=>!lzMod(k))||'caarmy','your armed forces')}`;
};
/* news of the army draws the page again. So does a minute that passed, for what counts down, unless the player is at something on it */
const cayBusy=()=>{const a=document.activeElement,c=document.querySelector('.cay');return Object.keys(CDV.ui).length>0||!!(a&&c&&c.contains(a));};
setInterval(()=>{try{
  if(S.view!=='army'||document.hidden||!cayHere()||!cayMod())return;
  if(caySig()!==CAY.sig){quietRender();return;}
  const min=Math.floor(Date.now()/60000);if(min!==CAY.min&&!cayBusy())quietRender();}catch(e){}},1000);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cay-view"],[data-act="cay-divs"],[data-act="cay-bases"]');if(!el||!cayHere())return;e.preventDefault();
  const a=el.dataset.act;if(a==='cay-view')cayView(el.dataset.k==='expert'?'expert':'simple');else tutGo('cities','',a==='cay-divs'?'cdv-sec':'cab-sec');});

/* ── the menu ── after Cities */
NAV_WORDS.army='armed forces army military order of battle divisions battalions bases readiness strength experience marks refit troops units soldiers counter table';
NAV_ICONS.army=NAV_SVG('<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.4 7 9 4.1-1.6 7-4.7 7-9V6Z"/><path d="m8.5 11.5 3.5-2.5 3.5 2.5M8.5 15l3.5-2.5 3.5 2.5"/>');
{const g=NAV_GROUPS.find(x=>x.k==='nation');if(g&&!g.v.includes('army'))g.v.splice(g.v.indexOf('cities')+1||g.v.length,0,'army');}
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(cayHere())return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='army')})).filter(x=>x.items.length);};}
Object.defineProperty(NAV_PARENT,'army',{enumerable:true,configurable:true,get:()=>cayHere()?undefined:'nation'});
/* for the tests (test/ca-army-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caArmy={CAY,here:cayHere,mod:cayMod,mods:()=>Object.fromEntries(CAY_MODS.map(k=>[k,lzMod(k)])),open:cayOpen,expert:cayExpert,sig:caySig};}catch(e){}
