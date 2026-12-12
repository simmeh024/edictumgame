/* ───────── the Citadel Ares numbers (#785; docs/ca-config.md) ─────────
   Every balance number of Operation Citadel Ares, Pax Aeterna and Doctrina Imperii is an entry of the server's config
   (functions/ca-config.json), never a number written into the game. The game is built with the entries players may see
   and their defaults (CA_CFG_PUB: build.py writes them in, never one marked secret), and reads what an admin changed
   from caCfg/<part>, one document per part that only the server writes. A part's document is followed only while the
   part is on (caHere): in the Forbidden Reach now, in the real regions once its switch is on, so a real region reads
   nothing of it before then.
   For a builder: caCfg('drill.minutes') is the number to use: the admin's value, else the default, else undefined
   while it has no value yet (show the feature as not ready rather than guess one). caCfgV(part) is the version of the
   numbers the page has.
   caCfgBad and caCfgEff are the game's copy of functions/ca-config-core.js's valueError and effective (the game cannot
   import it): test/ca-config.test.mjs proves they answer the same for every entry. */
const CA_CFG_PUB=/*CA_CFG_PUBLIC*/{};
const CACFG={docs:Object.create(null),off:Object.create(null),memo:Object.create(null),reads:0,err:''};
function caCfgBad(e,v){
  if(!e)return 'a known number';
  if(e.type==='bool')return typeof v==='boolean'?'':'yes or no';
  const whole=e.type==='int'||e.type==='ints',list=e.type==='ints'||e.type==='nums';
  const one=x=>typeof x!=='number'||!Number.isFinite(x)||(whole&&!Number.isInteger(x))||x<e.min||x>e.max;
  const what=`${whole?'whole numbers':'numbers'} from ${e.min} to ${e.max}`;
  if(!list)return one(v)?(whole?'a whole number':'a number')+` from ${e.min} to ${e.max}`:'';
  const [lo,hi]=e.len||[1,50];
  if(!Array.isArray(v)||v.length<lo||v.length>hi)return `a list of ${lo===hi?lo:`${lo} to ${hi}`} ${what}`;
  if(v.some(one))return `a list of ${what}`;
  if(e.rising&&v.some((x,i)=>i&&x<v[i-1]))return 'a list where each is no smaller than the one before';
  return '';
}
function caCfgEff(entries,over){
  const o=over&&typeof over==='object'&&!Array.isArray(over)?over:{},has=(x,k)=>Object.prototype.hasOwnProperty.call(x,k),out={};
  for(const k of Object.keys(entries).sort()){const e=entries[k];const v=has(o,k)&&caCfgBad(e,o[k])===''?o[k]:has(e,'def')?e.def:null;out[k]=Array.isArray(v)?Object.freeze(v.slice()):v;}
  return Object.freeze(out);
}
/* the parts that have numbers players may see */
const CA_CFG_PARTS=[...new Set(Object.values(CA_CFG_PUB).map(e=>e.part))].sort();
/* a part's numbers, worked out again only when its document changes */
function caCfgVals(part){
  const d=CACFG.docs[part]||null,m=CACFG.memo[part];if(m&&m.d===d)return m.v;
  const own=Object.fromEntries(Object.entries(CA_CFG_PUB).filter(([,e])=>e.part===part));
  const v=caCfgEff(own,d&&d.over);CACFG.memo[part]={d,v};return v;
}
function caCfg(key){const e=Object.prototype.hasOwnProperty.call(CA_CFG_PUB,key)?CA_CFG_PUB[key]:null;if(!e)return undefined;const v=caCfgVals(e.part)[key];return v===null?undefined:v;}
function caCfgV(part){const d=CACFG.docs[part];return d&&Number(d.v)||0;}
/* follow each part's document while the part is on here, and stop when it is off (a page that left the Reach) */
function caCfgFollow(){
  if(!S.db)return;
  for(const p of CA_CFG_PARTS){
    const on=caHere(p);
    if(on&&!CACFG.off[p]){
      CACFG.off[p]=S.db.doc('caCfg/'+p).as('ca.config').onSnapshot(s=>{CACFG.reads++;CACFG.docs[p]=s&&s.exists?s.data():null;CACFG.err='';render();},
        ()=>{CACFG.err='The Citadel Ares numbers could not be refreshed.';});
    }else if(!on&&CACFG.off[p]){try{CACFG.off[p]();}catch(e){}delete CACFG.off[p];delete CACFG.docs[p];}
  }
}
/* checked as each page is drawn (render draws a nation's page through shell; the switches' listener draws the page
   again when one changes). Through shell, not render: a dated part never wraps render, whose last wrappers are the
   map's pass and the scroll hold (test/map-speed.test.mjs, test/scroll-speed.test.mjs) */
shell=(f=>function(){try{caCfgFollow();}catch(e){}return f.apply(this,arguments);})(shell);

/* ── the admin portal's page, Numbers › Citadel Ares numbers. Only admins open it, so it is a lazy page
   (1250-lazy-pages.js): game/lazy/cacfg.js draws it and handles its buttons. What stays here: its state, the fetch, the
   menu's icon and the route ── */
const CFGA={d:null,busy:false,err:'',edit:{},note:'',msg:'',warn:'',saving:false,ask:false};
ADM_ICONS['admin-cacfg']=NAV_SVG('<path d="M4 5h12M4 10h12M4 15h12"/><circle cx="7" cy="5" r="1.6"/><circle cx="13" cy="10" r="1.6"/><circle cx="9" cy="15" r="1.6"/>');
async function cfgaLoad(){
  if(CFGA.busy)return;CFGA.busy=true;CFGA.err='';if(S.view==='admin-cacfg')render();
  try{CFGA.d=await adminRequest({op:'caCfg'});}catch(e){CFGA.err=e.message||'The numbers could not be fetched.';}
  CFGA.busy=false;if(S.view==='admin-cacfg')render();
}
/* what the lazy file may use of the game (an object's keys survive minification; the game's own names do not) */
LZ_API.cacfg=()=>({S,CFGA,esc,render,adminRequest,adminTime,toast,cfgaLoad,fmt0});
function cfgaView(){
  if(!CFGA.d&&!CFGA.busy&&!CFGA.err)setTimeout(cfgaLoad,0);
  const m=lzMod('cacfg');
  return admShell('admin-cacfg',m?m.view():'<p class="eyebrow">Admin portal</p><h1 class="display">Citadel Ares numbers</h1>'+lzWait('cacfg','the numbers'));
}
ADM_VIEWS.push('admin-cacfg');
shell=(f=>function(){if(S.view==='admin-cacfg'&&S.isOwner)return cfgaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-cacfg'&&S.view!=='admin-cacfg')Object.assign(CFGA,{d:null,err:'',msg:'',warn:'',ask:false});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caCfg={CA_CFG_PUB,CA_CFG_PARTS,CACFG,CFGA,caCfg,caCfgV,caCfgEff,caCfgBad,caCfgFollow};}catch(e){}
