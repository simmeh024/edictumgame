/* ───────── Citadel Ares: refits at the base (#821; docs/ca-refits.md; ideas 130, 131, 133 and 483) ─────────
   A refit brings a battalion's units up to the mark their model has now, at its base, in the bays of the factory that
   builds them. The server keeps each on its battalion, in the army record (functions/ca-refit.js), and the region's
   resolver ends it. The divisions' page (game/lazy/cadivs.js) shows them, from two lazy pages: carefitcore, the rules
   (written from functions/ca-refit-core.js, which the server runs, by node tools/ca-refit-lazy.mjs) and carefits, the
   drawing and the buttons. This part keeps what must work before they arrive, and on every page:
   - a refit's price is set aside in the saved record first, n.cfe {id, r, t}, under the payment's id, so a request sent
     twice pays once; and what a refit called off gives back goes into the stock once, n.cfb. Both are an order's purse
     (corPurse, 2026-12-22-ca-orders.js);
   - a refit that is done is asked for at once, and so is a division's drill (#805, docs/ca-drills.md);
   - Keep current: while a division has it, the nation's designs are followed, and the next battalion behind goes in when a
     bay is free and the stock pays. It is the game that asks, because the stock is the saved record's: nothing goes in
     while the game is closed;
   - the pop-up of a casus belli, or of the war it led to, has a button for refits when a division at home is behind
     (CAS_READY, 2026-12-23-ca-casus.js). The designs are followed for it while one against this nation stands.
   It follows nothing else: the army record is the divisions' listener. Dark: only where Citadel Ares 1 is on
   (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* des: the design records by model, while a division keeps current or a casus belli against the nation stands; at: the place the message msg is about; kept: a payment
   known to have paid for nothing; auto: when Keep current last looked, wait: until when it does not ask again */
const CRF={des:null,key:'',off:[],reads:0,msg:'',at:'',ui:{},kept:'',took:0,asked:0,t:0,auto:0,wait:0,k:0};
const CRF_ID=/^cf[A-Za-z0-9]{10}$/,CRF_ONE=/^cf[A-Za-z0-9]{10}_[0-9]{1,2}$/;
LZ_API.carefitcore=()=>({});
/* the drill's rules (#805, functions/ca-drill-core.js), which the divisions' page asks for itself */
LZ_API.cadrillcore=()=>({});
LZ_API.carefits=()=>({S,CRF,CDV,COR,CAB,esc,list,render,toast,fmtWait,caCfg,caHere,regMs,cabMine,cabActs,corCost,cabSaved,stockNow,rareNow,num0,lzMod,crfEsc,crfPay,crfTake,crfDue});
corPurse('_cf','cfe','cfb',CRF_ID,CRF_ONE);
const crfEsc=n=>corHeld(n,'cfe',CRF_ID),crfGot=n=>Array.isArray(n&&n.cfb)?n.cfb:[];
function crfPay(k,v){const n=clone(S.nation);n._cf={[k]:v};commit(n);}
/* the nation's own game, its save read, where refits are on */
const crfMine=()=>!!(S.nation&&S.uid&&S.mode==='world'&&S.ownIn&&CDV.army&&cabActs()&&caHere('ca1'));
/* what comes back into the stock, once each by its id: what refits called off give back, and what other parts add here, each
   with a line of its own (say; an offer for passage: 2027-01-15-ca-ask.js). One that gives null has not been read yet: nothing is
   taken until it is, as an id that nobody names any more is forgotten, and would be taken again. */
const CRF_BACKS=[()=>Array.isArray(CDV.army.rfo)?CDV.army.rfo:[]];
/* A commit that did not go through is tried again a few seconds later. → what came back, or null */
function crfTake(){
  if(!crfMine())return null;const l=CRF_BACKS.map(f=>f());if(l.includes(null))return null;
  const now=Date.now(),all=l.flat().filter(x=>x&&CRF_ONE.test(x.id)),due=all.filter(x=>corClean(x.r,COR_ALL)&&!crfGot(S.nation).includes(x.id));
  if(!due.length||now-CRF.took<3000)return null;
  crfPay('back',{o:due.map(x=>({id:x.id,r:x.r})),open:all.map(x=>x.id)});
  if(!due.every(x=>crfGot(S.nation).includes(x.id))){CRF.took=now;return null;}
  const sum={},own={};for(const x of due){const r=corClean(x.r,COR_ALL);for(const [k,v] of Object.entries(r)){sum[k]=(sum[k]||0)+v;if(!x.say)own[k]=(own[k]||0)+v;}if(x.say)toast(x.say(corCost(r)));}
  if(Object.keys(own).length)toast(`Back in your stock: ${corCost(own)}.`);return sum;
}
/* every refit of the army record */
const crfAll=()=>{const A=CDV.army||{};return [...Object.values(A.div||{}).map(d=>d&&d.s),...Object.values(A.rs||{})].flatMap(l=>Array.isArray(l)?l:[]).map(sl=>sl&&sl.rf).filter(r=>r&&Number.isFinite(r.s)&&r.ms>0);};
/* the drills under way (#805, functions/ca-drill-core.js): their end is asked for with the refits' */
const crfDrills=()=>Object.values(CDV.army&&CDV.army.div||{}).map(d=>d&&d.dl).filter(l=>l&&l.due&&l.end>0).map(l=>({s:l.end,ms:0}));
/* a refit or a drill is done: the server is asked to bring it in at once, once every 30 seconds at most, as for a batch (corDue) */
function crfDue(){
  clearTimeout(CRF.t);if(!CDV.key||!caHere('ca1'))return;
  const now=Date.now();let soon=Infinity;
  for(const r of crfAll().concat(crfDrills()))soon=Math.min(soon,r.s>now?r.s:r.s+r.ms);
  if(soon===Infinity)return;
  if(soon<=now){if(now-CRF.asked>=30000){CRF.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}soon=CRF.asked+30000;}
  CRF.t=setTimeout(()=>{try{crfDue();if(S.view==='cities')render();}catch(e){}},Math.min(Math.max(1000,soon-now+1500),6*3600000));
}
/* Keep current: does a division of the nation have it? */
const crfKeeps=()=>Object.values(CDV.army&&CDV.army.div||{}).some(d=>d&&d.kc===true);
/* it looks every minute, and at every change of the army or the designs, but not more than once in five seconds */
function crfKeep(){
  clearTimeout(CRF.k);if(!CRF.key||!crfMine()||!crfKeeps())return;
  const now=Date.now();CRF.k=setTimeout(()=>{try{crfKeep();}catch(e){}},Math.max(60000,CRF.wait-now));
  if(!CRF.des||now<CRF.wait||now-CRF.auto<5000)return;
  if(['cadivcore','cadivs','caordercore','carefitcore'].map(lzMod).some(m=>!m))return;
  const u=lzMod('carefits');if(!u)return;CRF.auto=now;u.keep();
}
function crfStop(){for(const f of CRF.off)try{f();}catch(e){}clearTimeout(CRF.k);Object.assign(CRF,{off:[],key:'',des:null,wait:0});}
/* a casus belli sent to this nation stands, or the war it led to, and it has a base to refit at */
const crfThreat=()=>casHere()&&cabMine().length>0&&[...CCB.in.values()].some(c=>c&&c.open===true&&(c.st==='on'||c.st==='war'));
/* the factory that refits the models of an office (RF_FAC, functions/ca-refit-core.js), here before the lazy page is */
const CRF_FAC={tanks:'motor',arms:'armoury'};
/* would Refit all have something to do: a division at home with a battalion behind its model's mark or with battered units (#849), not in refit, and the
   factory for it at the base. False while the designs are not known */
function crfOld(){
  const D=CRF.des||COR.des;if(!D||!crfMine())return false;const B=new Map(cabMine().map(b=>[b.id,b]));
  return Object.values(CDV.army.div||{}).some(d=>!!d&&!d.mr&&Array.isArray(d.s)&&d.s.some(sl=>{
    const r=sl&&!sl.rf&&Object.prototype.hasOwnProperty.call(D,sl.m)?D[sl.m]:null,b=r&&B.get(d.b),f=b&&b.bb&&b.bb[CRF_FAC[r.ws]];
    return !!f&&f.lv>0&&(sl.bt>0||Object.entries(sl.u||{}).some(([k,c])=>c>0&&Number(k)<r.mark));}));
}
/* to Refit all: the divisions on the Cities page, once their lazy pages have drawn them */
function crfGo(){go('cities');let k=0;const f=()=>{if(S.view!=='cities')return;if(document.getElementById('cdv-sec')||++k>50){tutGo('cities','',k>50?'cab-sec':'cdv-sec');return;}setTimeout(f,100);};f();}
/* the designs came in while such a pop-up was up: it is drawn again, now with its button */
function crfPop(){
  const o=document.getElementById('cas-dlg'),u=casUI();if(!o||!u||!o.querySelector('.cas-pop')||o.querySelector('[data-k="refit"]')||!crfOld())return;
  for(const c of CCB.in.values())for(const k of ['','w'])if(o.dataset.id===c.id+k){o.remove();u.pop(c,k);return;}
}
/* the designs, while a division keeps current, the nation is threatened, or its War Room or Armed Forces page is open (#861, #806: they say which
   refits are due); and what a new army record brings */
let crfSeen=null;
function crfFollow(){
  const on=!!(S.db&&REG&&crfMine()&&(crfKeeps()||crfThreat()||S.view==='war'||S.view==='army')),key=on?S.uid+'|'+REG.id:'';
  if(key!==CRF.key){crfStop();if(on){CRF.key=key;
    CRF.off.push(S.db.collection('caForces/'+S.uid+'/des').limit(300).as('ca.refit-designs').onSnapshot(qs=>{CRF.reads++;if(CRF.key!==key)return;const d={};for(const s of qs.docs)d[s.id]=s.data()||{};CRF.des=d;CRF.auto=0;crfKeep();crfPop();},()=>{}));}}
  if(CDV.army!==crfSeen){crfSeen=CDV.army;crfDue();const u=crfEsc(S.nation)?lzMod('carefits'):null;if(u)u.settle();}
  crfTake();if(CRF.key)crfKeep();
}
shell=(f=>function(){try{crfFollow();}catch(e){}return f.apply(this,arguments);})(shell);
/* a casus belli comes in without the page being drawn */
casTick=(f=>function(){const r=f.apply(this,arguments);try{crfFollow();}catch(e){}return r;})(casTick);
for(const ev of ['click','change'])document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('[data-crf]');if(!el||!S.nation||!caHere('ca1'))return;const u=lzMod('carefits');if(u)u.on(e,el);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caRefits={CRF,crfEsc,crfTake,crfDue,crfKeep,crfOld,mods:()=>({core:lzMod('carefitcore'),ui:lzMod('carefits')})};}catch(e){}
