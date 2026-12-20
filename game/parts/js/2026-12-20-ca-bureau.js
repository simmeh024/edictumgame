/* ───────── Citadel Ares: the Design Bureau (#812; docs/ca-bureau.md; ideas 63 and 494) ─────────
   A page of its own with a design office for each branch: the Tank Design Office and the Small Arms Design Office for
   now (the artillery office comes with #874, the ship and warplane offices later). Each office is laid out like the
   Research Lab: one large drawing of the model chosen, its five design phases and their progress, and its six sections
   with the mark they make.
   The nation's designs are the server's records (caForces/{uid}/des/{model}, functions/ca-designs.js, #796), followed
   while the page is open (ca.designs); a tier I blueprint the nation has no record of reads as the blueprint, Mk 1.
   Two lazy pages draw it (docs/game-source.md › Lazy pages): cabureaucore, the catalogue (written from the server's
   functions/ca-models.json and ca-designs.js by node tools/ca-bureau-lazy.mjs: never edit it by hand), and cabureau, the
   page itself. This part keeps what must work before they arrive: the menu entry, the address (#designbureau,
   #designbureau/arms), following the records, and the clicks.
   Dark: the menu shows the page, the address opens it and the records are read only where Citadel Ares 1 is on
   (caHere('ca1')): the Forbidden Reach while the switch is off. Elsewhere #designbureau opens the nation's page.
   Later parts hook in here: the five design phases (#814) and the section upgrades (#815) add their state to CDB and
   their buttons to the page's hooks (cabureau.js › HOOKS); the kits of parts (#817, #818) replace its drawing. */
const CDB={tab:'tanks',sel:{},des:null,key:'',off:[],reads:0,err:''};
/* the offices the page opens, in the order of its tabs (issue #812: the tanks first) */
const CDB_TABS=['tanks','arms'];
const cdbOn=()=>!!(S.nation&&!OBS&&!PV&&caHere('ca1'));
LZ_API.cabureaucore=()=>({});
LZ_API.cabureau=()=>({S,CDB,CDB_TABS,esc,render,lzMod,cdbShow,roman});
function cdbStop(){for(const f of CDB.off)try{f();}catch(e){}CDB.off=[];CDB.key='';CDB.des=null;CDB.err='';}
/* the nation's design records, while the page is open where ca1 is on; dropped again when it is left */
function cdbFollow(){
  const on=!!(S.db&&S.uid&&S.view==='designbureau'&&cdbOn()),key=on?S.uid+'|'+REG.id:'';
  if(key===CDB.key)return;
  cdbStop();if(!on)return;
  CDB.key=key;const uid=S.uid,drawn=()=>{if(S.view==='designbureau')render();};
  CDB.off.push(S.db.collection('caForces/'+uid+'/des').limit(300).as('ca.designs').onSnapshot(qs=>{CDB.reads++;if(CDB.key!==key)return;
    const d={};for(const s of qs.docs)d[s.id]=s.data()||{};CDB.des=d;CDB.err='';drawn();},
    ()=>{CDB.err='Your designs could not be read just now.';drawn();}));
}
shell=(f=>function(){try{cdbFollow();}catch(e){}return f.apply(this,arguments);})(shell);
/* in the menu as Design Bureau, beside the Research Lab, only where ca1 is on */
EXT_PAGES.push('designbureau');NAV_LABELS.designbureau='Design Bureau';
NAV_WORDS.designbureau='design bureau office tank tanks small arms rifle blueprint blueprints model models mark army military';
NAV_ICONS.designbureau=NAV_SVG('<path d="M4 20 12 4l8 16"/><path d="M7.2 13.6h9.6"/><circle cx="12" cy="4" r="1.4"/><path d="M3 20h18"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='nation');if(!g||g.v.includes('designbureau'))return;const i=g.v.indexOf('research'),j=g.v.indexOf('cities');g.v.splice(i>=0?i+1:j>=0?j+1:g.v.length,0,'designbureau');})();
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(cdbOn())return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='designbureau')})).filter(x=>x.items.length);};}
/* the address: #designbureau opens the first office, #designbureau/<office> that office; where ca1 is off, the nation */
function cdbHash(){if(S.view!=='designbureau')return;const h='#designbureau'+(CDB.tab===CDB_TABS[0]?'':'/'+CDB.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function cdbShow(t){if(!CDB_TABS.includes(t))return;CDB.tab=t;cdbHash();render();}
uxHashView=(f=>function(h){const m=/^designbureau(?:\/([a-z]+))?$/.exec(h||'');if(!m)return f.apply(this,arguments);
  if(!caHere('ca1'))return 'nation';CDB.tab=CDB_TABS.includes(m[1])?m[1]:CDB_TABS[0];return 'designbureau';})(uxHashView);
go=(f=>function(v,...a){const r=f.call(this,v==='designbureau'&&!cdbOn()?'nation':v,...a);if(S.view==='designbureau')cdbHash();return r;})(go);
VIEWS_EXT.designbureau=now=>{
  if(!cdbOn()){setTimeout(()=>{if(S.view==='designbureau'&&!cdbOn())go('nation');},0);return '';}
  const c=lzMod('cabureaucore'),u=lzMod('cabureau');if(c&&u)return u.view(now||Date.now());
  return `<header class="vh" data-ca="ca1"><p class="eyebrow">Armed forces</p><h1>Design Bureau</h1></header>${lzWait(c?'cabureau':'cabureaucore','the Design Bureau')}`;
};
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cdb]');if(!el||S.view!=='designbureau'||!cdbOn())return;const u=lzMod('cabureau');if(u)u.on(e,el);});
document.addEventListener('keydown',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.cdb!=='tab'||!cdbOn())return;const u=lzMod('cabureau');if(u)u.key(e,t);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caBureau={CDB,CDB_TABS,cdbOn,cdbFollow,mods:()=>({core:lzMod('cabureaucore'),ui:lzMod('cabureau')})};}catch(e){}
