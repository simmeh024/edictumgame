/* ───────── Forbidden Reach: tester tools (docs/forbidden-reach.md › 12; part 0, PR 12; #775) ─────────
   The owner, 11 Dec 2026: "add the testers today". An admin grants a test nation materials, gold bars or a research
   era, or resets it, from the admin portal (Forbidden Reach › Testers › Tester tools) or, inside the Reach, from an
   admin's own test account (the banner's Tester tools). The server checks and logs each one and writes it as a grant,
   frGrant/{test account} in the Reach's database (functions/forbidden-tools.js); the tester's own game, which alone
   reads that document, applies each grant once to the nation that held the account when it was given, remembers it
   (n.frgd) and writes a line in its record. A game open at the time takes it at once, one closed when next opened.
   A research era is let into the save by the permit (frGiven); it waits until the nation has founded its laboratory.
   A later part adds its own grant to FRG_APPLY here, and to FR_TOOLS on the server: that is the hook.
   The Reach reset (functions/fr-reset.js; part 0, PR 18; #780) is a reset grant followed by its start's grants, which
   name the reset (af). Those reach only the nation the reset founds: the reset's id is kept in this browser as it
   dissolves the old nation (frgAfter), written on the next one (n.frrs), and frgDue gives them to that nation alone. */
const FRG={uid:'',un:null,g:[],ready:false,told:'',resetting:false};
const FRG_KEEP=40;
function frgNorm(g){return (Array.isArray(g)?g:[]).filter(x=>x&&typeof x.id==='string'&&x.id&&x.id.length<=40&&typeof x.k==='string'&&Number(x.t)>0).slice(-FRG_KEEP);}
function frgConnect(){if(typeof hmQuiet==='function'&&hmQuiet())return;
  if(!FR_IN||!S.frIn||!S.db||S.mode!=='world'||OBS||PV||!S.uid)return;const me=S.uid;if(FRG.uid===me&&FRG.un)return;
  if(FRG.un)try{FRG.un();}catch(e){}FRG.uid=me;FRG.g=[];FRG.ready=false;
  try{FRG.un=S.db.doc('frGrant/'+me).as('reach.grants').onSnapshot(s=>{FRG.g=frgNorm(s.exists?(s.data()||{}).g:[]);FRG.ready=true;frgApply();},()=>{FRG.ready=true;});}catch(e){FRG.ready=true;}
}
/* no wrapper here (nothing is wrapped after the pass's questions, test/map-speed.test.mjs): the game says when its save
   is read and when it changes ('edictum:sync'), and when it is saved. Its log line and the banner's button are in
   1230-forbidden-reach.js, for the same reason */
for(const ev of ['edictum:sync','edictum:saved'])window.addEventListener(ev,()=>{if(!FR_IN)return;try{frgConnect();frgApply();}catch(e){}});
/* The grants given before a reset never reach the nation founded after it. Its founding is this browser's clock and a
   grant's time the server's, so a clock running slow could make the new nation look older than the reset and reset it
   again: the ids of every grant there at the reset are carried over in this browser, and written into the new
   nation's record (n.frgd) at its first chance */
const frgCarryKey=()=>'edictum.frg.carry.'+S.uid;
function frgCarry(){try{const v=JSON.parse(localStorage.getItem(frgCarryKey())||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x&&x.length<=40).slice(-FRG_KEEP):[];}catch(e){return [];}}
/* the grants this nation has not taken: given to it (after its founding), and not applied yet. A start's grant (af) is
   this nation's only when that reset founded it (rs, its n.frrs) */
function frgDue(n,rs){const f=Number(n&&n.founded)||0,r=rs===undefined?n&&n.frrs:rs,done=new Set((Array.isArray(n&&n.frgd)?n.frgd:[]).concat(frgCarry()));
  return FRG.g.filter(x=>!done.has(x.id)&&(x.af?typeof r==='string'&&!!r&&x.af===r:Number(x.t)>f));}
/* the reset this browser carried out last, and when by its own clock (the clock a founding is dated by): the nation founded
   after it is that reset's */
const frgAfterKey=()=>'edictum.frg.after.'+S.uid;
function frgAfter(){try{const v=JSON.parse(localStorage.getItem(frgAfterKey())||'null');return v&&typeof v.r==='string'&&v.r&&v.r.length<=40&&Number(v.at)>0?{r:v.r,at:Number(v.at)}:null;}catch(e){return null;}}
/* each grant's own change to the record: the words for the record's line, '' for nothing to say, or null when it
   cannot be applied yet (it stays, and is tried again at the next save) */
const FRG_APPLY={
  mat(n,x,c){const g=x.g&&typeof x.g==='object'?x.g:{},st=c.st||(c.st=stockNow(c.n0,c.now)),got={};
    for(const r of RES){const v=Math.max(0,Math.floor(Number(g[r])||0));if(!v)continue;const was=st[r];st[r]=stockLimit(c.n0,r,st[r]+v,st[r]);const add=Math.round(st[r]-was);if(add>0)got[r]=add;}
    return costText(got)||'materials, but the stockpile was full';},
  gold(n,x){const k=Math.max(0,Math.floor(Number(x.n)||0));if(!k)return '';rareAdd(n,'gold',k);return qtyName(k,'gold');},
  era(n,x){const p=rsOf(n),e=x.e|0;if(!p)return null;if(e<2||e>RS_ERAS.length+(x.all?1:0))return '';
    const top=Math.min(RS_TIERS,(e-1)*4),b=rsBitsOf(p);
    for(let k=0;k<RS_TRACKS.length;k++)for(let t=1;t<=top;t++)for(let s=0;s<RS_PER;s++){const i=rsIdx(k,t,s);b[i>>3]|=1<<(i&7);}
    rsKeep(p,b);p.l=Math.max(p.l|0,rsLevelMax(b));return e>RS_ERAS.length?'every technology':`research up to the ${RS_ERAS[e-1][0]} era`;},
  /* everything: an era grant one past the last (an admin's own test nation; the server checks whose it is) */
  all(n,x){return FRG_APPLY.era(n,{e:RS_ERAS.length+1,all:1});},
};
function frgApply(){
  const n0=S.nation;if(!n0||!FR_IN||OBS||PV||S.mode!=='world'||!FRG.ready||FRG.uid!==S.uid||S.moving||S.dissolving)return;
  const carry=frgCarry(),have=new Set(Array.isArray(n0.frgd)?n0.frgd:[]),miss=carry.filter(id=>!have.has(id));
  if(carry.length&&!miss.length)try{localStorage.removeItem(frgCarryKey());}catch(e){}
  /* the nation founded after this browser's last reset is that reset's, and takes its start */
  const af=frgAfter(),stamp=!!af&&n0.frrs!==af.r&&Number(n0.founded)>=af.at;
  if(af&&n0.frrs===af.r)try{localStorage.removeItem(frgAfterKey());}catch(e){}
  const due=frgDue(n0,stamp?af.r:n0.frrs);if(!due.length&&!miss.length&&!stamp)return;
  /* a reset first, and alone: the nation is dissolved and the Ministry founds the next one (the Reach's dissolve), which
     takes none of the grants there now but the start of the newest reset among them */
  const resets=due.filter(x=>x.k==='reset');
  if(resets.length){if(FRG.resetting)return;FRG.resetting=true;
    const last=resets.reduce((a,b)=>Number(b.t)>Number(a.t)?b:a);
    try{localStorage.setItem(frgCarryKey(),JSON.stringify(carry.concat(FRG.g.filter(x=>x.af!==last.id).map(x=>x.id)).slice(-FRG_KEEP)));
      localStorage.setItem(frgAfterKey(),JSON.stringify({r:last.id,at:Date.now()}));}catch(e){}
    Promise.resolve().then(()=>dissolve()).catch(()=>{}).finally(()=>{FRG.resetting=false;});return;}
  const n=clone(n0),now=Date.now(),c={n0,now,st:null},lines=[];if(!Array.isArray(n.log))n.log=[];let took=0;
  if(stamp){n.frrs=af.r;took++;}
  if(miss.length){n.frgd=(Array.isArray(n.frgd)?n.frgd:[]).concat(miss).slice(-FRG_KEEP);took++;}
  for(const x of due){const f=Object.prototype.hasOwnProperty.call(FRG_APPLY,x.k)?FRG_APPLY[x.k]:null;if(!f)continue;
    const r=f(n,x,c);
    if(r===null){if(FRG.told!==x.id){FRG.told=x.id;toast('An admin granted your test nation a research era: it is applied once your National Laboratory is founded.');}continue;}
    n.frgd=(Array.isArray(n.frgd)?n.frgd:[]).concat(x.id).slice(-FRG_KEEP);took++;
    if(r){lines.push(r);n.log.unshift({t:now,k:'frgift',a:r,fx:typeof x.why==='string'?x.why.slice(0,300):''});}}
  if(!took)return;
  if(c.st){n.stock=roundStock(c.st);n.stockAt=now;n._stockSet=true;}
  n.log=n.log.slice(0,60);commit(n);
  if(lines.length)toast(`An admin granted ${n.name} ${lines.join('; ')}.`);
}
NORM_HOOKS.push((n,d)=>{if(Array.isArray(d.frgd)){const L=d.frgd.filter(x=>typeof x==='string'&&x&&x.length<=40).slice(-FRG_KEEP);if(L.length)n.frgd=L;}
  if(typeof d.frrs==='string'&&d.frrs&&d.frrs.length<=40)n.frrs=d.frrs;});
Object.assign(ST_LOG,{frgift:['land','Was granted {a} by an admin']});
Object.assign(NOTIF_K,{frgift:'Forbidden Reach'});

/* ── the tools themselves: one form, in the portal (an admin, outside the Reach) and in the Reach (an admin's own test
   account). Only admins open it, so the form is a lazy page (1250-lazy-pages.js): game/lazy/frtools.js, fetched the
   first time it is shown. What stays here works before it arrives: the form's state, who may use it, the portal's
   button that opens a tester's tools, the menu entry and the banner's button ── */
const FRT={open:'',busy:false,msg:'',err:false,ask:'',vals:{},pick:''};
const frtMay=()=>FR_IN?!!(S.frIn&&S.frAdmin&&!OBS&&!PV):!!S.isOwner;
/* what the lazy file may use of the game (an object's keys survive minification; the game's own names do not) */
LZ_API.frtools=()=>({S,FRT,RES,RS_ERAS,esc,resName,fmtPop,render,frtMay,adminRequest,inReach:()=>FR_IN});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="frt-open"]');if(!el||!frtMay())return;const uid=el.dataset.id||'';
  FRT.open=FRT.open===uid?'':uid;FRT.msg='';FRT.ask='';render();
});
/* the portal: under the testers' table, the tools of the tester whose row was opened */
function frtPortal(rows){
  if(FR_IN||!S.isOwner||!FRT.open)return '';
  const m=lzMod('frtools');if(m)return m.portal(rows);
  return `<section class="section frt-sec" aria-labelledby="frt-h"><h2 class="h2" id="frt-h">Tester tools</h2>${lzWait('frtools','the tester tools')}</section>`;
}
/* inside the Reach: a page of its own, for an admin's own test account, with any test nation of the region to choose */
/* a menu page (EXT_PAGES), which the menu shows only to an admin's own test account in the Reach (navGroups, 1230) */
EXT_PAGES.push('frtools');NAV_LABELS.frtools='Tester tools';
NAV_ICONS.frtools=NAV_SVG('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.8 16.9a1.6 1.6 0 0 0 2.3 2.3l5.5-5.5a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.1-.4-.4-2.1Z"/><path d="M17.5 14.5v6M14.5 17.5h6"/>');
VIEWS_EXT.frtools=()=>{
  if(!FR_IN||!frtMay())return `<div class="empty"><p class="empty-h">Tester tools</p><p>These are for admins, inside the Forbidden Reach.</p></div>`;
  const m=lzMod('frtools');if(m)return m.view();
  return `<p class="eyebrow">Forbidden Reach</p><h1 class="display">Tester tools</h1>${lzWait('frtools','the tester tools')}`;
};
/* and the way to it: a button in the banner (frBar), for an admin's own test account */
function frtBarBtn(){return FR_IN&&frtMay()&&S.nation?`<button type="button" class="btn ghost small fr-tools-b" data-act="frt-go">Tester tools</button>`:'';}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="frt-go"]');if(!el||!FR_IN||!frtMay())return;FRT.msg='';FRT.ask='';go('frtools');});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.frTools=()=>({FRG,FRT,FRG_APPLY,frgDue,frgApply,frgCarry,frgAfter,frtMay});}catch(e){}
