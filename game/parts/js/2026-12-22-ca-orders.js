/* ───────── Citadel Ares: orders for units (#819; docs/ca-orders.md; ideas 71, 81, 83 and 85) ─────────
   A nation orders any model it holds, 1 to 500 units at a time, at a base's factory: the Motor Pool builds tanks, the
   Armoury small arms. The server keeps each order (caForces/{uid}/ord/{id}, functions/ca-order.js), the region's resolver
   brings its batches in, and an order called off gives back the price of the units not built.
   The Cities page shows the orders and the form between the base buildings and the divisions, from two lazy pages
   (docs/game-source.md › Lazy pages): caordercore, the rules (written from functions/ca-order-core.js, which the server
   runs, by node tools/ca-order-lazy.mjs) and caorders, the drawing and the buttons. This part keeps what must work before
   they arrive: following the nation's open orders and its designs while the Cities page is open, asking the server for a
   batch that is done, the clicks, and the materials:
   - an order's price is set aside in the saved record first, n.coe {id, r, t}, as a base's is in n.cbe; its id is the
     order's own, so a request sent twice places one order;
   - what an order called off gives back goes into the stock once: n.cor lists the orders whose materials are back. It
     goes back in full, above the warehouses' limit too: it came out of this stock.
   Dark: followed, drawn and sent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is
   off. The section carries data-ca="ca1". */
/* all: the open orders by id (null until read); des: the design records by model; kept: a payment known to have paid for
   nothing; f: the form */
const COR={all:null,des:null,key:'',off:[],reads:0,err:'',busy:false,msg:'',ui:{},f:{b:'',m:'',c:'10',to:''},kept:'',at:0,asked:0,t:0};
LZ_API.caordercore=()=>({});
/* a price in words, as a base's is, its thousands set apart */
const corCost=P=>cabCost(P).replace(/(^| )(\d{4,})/g,(m,a,d)=>a+Number(d).toLocaleString('en-GB'));
LZ_API.caorders=()=>({S,COR,CAB,CAB_LV,esc,list,render,toast,fmtWait,caCfg,caHere,regMs,cabMine,cabActs,corCost,cabSaved,stockNow,rareNow,num0,lzMod,corEsc,corPay,corTake,corDue,cmpOrderWarn});
const COR_ID=/^co[A-Za-z0-9]{10}$/,COR_RES=['iron','oil','goods'],COR_BACK=40;
/* what may come back into the stock: what an offer for passage holds too (#927) */
const COR_ALL=['food','timber',...COR_RES];
function corClean(r,l=COR_RES){if(!r||typeof r!=='object')return null;const o={};for(const k of l.concat('gold')){const v=Number(r[k]);if(Number.isFinite(v)&&v>0&&v<=WH_RECORD_MAX)o[k]=Math.round(v);}return Object.keys(o).length?o:null;}
/* a purse in the saved record: a payment set aside under its id (field esc, {id, r, t}, ids as ID), and the ids whose
   materials are back in the stock (field got, ids as BK). The orders' here, the refits' in 2026-12-23-ca-refits.js */
const corHeld=(n,esc,ID)=>{const e=n&&n[esc];return e&&typeof e==='object'&&typeof e.id==='string'&&ID.test(e.id)&&e.r&&typeof e.r==='object'?e:null;};
const corEsc=n=>corHeld(n,'coe',COR_ID),corGot=n=>Array.isArray(n&&n.cor)?n.cor:[];
/* the steps of a commit (n[step]): pk {id, r} sets a price aside, one at a time; rel id gives it back; drop id lets it go,
   spent; back {o: [{id, r}], open: [ids]} takes in what was called off gives back, each once */
function corPurse(step,esc,got0,ID,BK){
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];const J=n[step];delete n[step];if(!J||typeof J!=='object')return [];now=now||Date.now();
  let st=null;const S0=()=>st||(st=stockNow(n,now)),e=corHeld(n,esc,ID),au=()=>n.au&&Number.isFinite(n.au.v)?n.au.v:0;
  /* in full. The most a stock may hold when it is read again (n.whPeak) goes up with it where it passes the limit */
  const back=r=>{const s=S0();for(const k of COR_ALL)if(r[k]>0){s[k]=num0(s[k])+r[k];if(s[k]>stockCap(n,now))n.whPeak=Math.min(WH_RECORD_MAX,Math.max(num0(n.whPeak),Math.ceil(s[k])));}
    if(r.gold>0)n.au={v:Math.min(GD_MAX_V,au()+r.gold),t:n.au&&n.au.t||now};};
  if(J.pk&&!e&&typeof J.pk.id==='string'&&ID.test(J.pk.id)){const r=corClean(J.pk.r),s=S0();
    if(r&&COR_RES.every(k=>num0(s[k])+1e-6>=(r[k]||0))&&au()+1e-6>=(r.gold||0)){for(const k of COR_RES)if(r[k])s[k]=num0(s[k])-r[k];
      if(r.gold)n.au={v:Math.round((au()-r.gold)*1e4)/1e4,t:n.au.t};n[esc]={id:J.pk.id,r,t:now};}}
  if(J.rel&&e&&e.id===J.rel){back(e.r);delete n[esc];}
  if(J.drop&&e&&e.id===J.drop)delete n[esc];
  if(J.back&&Array.isArray(J.back.o)){let got=Array.isArray(n[got0])?n[got0]:[];const open=Array.isArray(J.back.open)?J.back.open:[];
    for(const o of J.back.o){const r=o&&corClean(o.r,COR_ALL);if(!r||!BK.test(o.id)||got.includes(o.id))continue;back(r);got=got.concat(o.id);}
    /* one still open stays listed, however many came after it: it would be taken in again */
    n[got0]=got.filter((id,i)=>i>=got.length-COR_BACK||open.includes(id));}
  if(st){n.stock=roundStock(st);n.stockAt=now;}
  return [];
});
NORM_HOOKS.push((n,d)=>{const e=d&&d[esc],r=e&&typeof e==='object'?corClean(e.r):null;
  if(r&&typeof e.id==='string'&&ID.test(e.id)&&typeof e.t==='number'&&isFinite(e.t)&&e.t>0)n[esc]={id:e.id,r,t:e.t};else delete n[esc];
  const b=[...new Set((d&&Array.isArray(d[got0])?d[got0]:[]).filter(x=>typeof x==='string'&&BK.test(x)))].slice(-300);if(b.length)n[got0]=b;else delete n[got0];});
}
corPurse('_co','coe','cor',COR_ID,COR_ID);
function corPay(k,v){const n=clone(S.nation);n._co={[k]:v};commit(n);}
/* what orders called off give back, into the stock: once each. A commit that did not go through is tried again a few
   seconds later. → what came back, or null */
function corTake(){
  const n=S.nation,now=Date.now();if(!COR.all||!n||S.mode!=='world'||OBS||PV||!caHere('ca1'))return null;
  const due=[...COR.all.values()].filter(o=>o.st==='off'&&corClean(o.rf)&&!corGot(n).includes(o.id));
  if(!due.length||now-COR.at<3000)return null;
  corPay('back',{o:due.map(o=>({id:o.id,r:o.rf})),open:[...COR.all.keys()]});
  if(!due.every(o=>corGot(S.nation).includes(o.id))){COR.at=now;return null;}
  const sum={};for(const o of due)for(const [k,v] of Object.entries(corClean(o.rf)))sum[k]=(sum[k]||0)+v;
  toast(`Back in your stock: ${corCost(sum)}.`);return sum;
}
/* a batch is done: the server is asked to bring it in at once, once every 30 seconds at most, as for a march (cmrDue) */
function corDue(){
  clearTimeout(COR.t);const K=lzMod('caordercore');if(!COR.key||!COR.all||!K)return;
  const now=Date.now();let soon=Infinity;
  for(const o of COR.all.values()){const at=o.due?K.ordNext(o,o.n):null;if(at!==null)soon=Math.min(soon,Math.max(at,o.wt||0));}/* wt: it waited while nobody played (#851) */
  if(soon===Infinity)return;
  if(soon<=now){if(now-COR.asked>=30000){COR.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}soon=COR.asked+30000;}
  COR.t=setTimeout(()=>{try{corDue();if(S.view==='cities')render();}catch(e){}},Math.min(Math.max(1000,soon-now+1500),6*3600000));
}
function corStop(){for(const f of COR.off)try{f();}catch(e){}clearTimeout(COR.t);Object.assign(COR,{off:[],key:'',all:null,des:null,err:'',ui:{},msg:'',kept:''});}
/* the open orders and the designs, while the Cities page of a nation with a base is open where ca1 is on */
function corFollow(){
  const on=!!(S.db&&S.nation&&S.uid&&REG&&S.view==='cities'&&caHere('ca1')&&cabMine().length),key=on?S.uid+'|'+REG.id:'';
  if(key===COR.key)return;
  corStop();if(!on)return;
  COR.key=key;const at='caForces/'+S.uid+'/',mine=()=>COR.key===key,drawn=()=>{if(S.view==='cities')render();},bad=()=>{COR.err='Your orders could not be read just now.';drawn();};
  COR.off.push(S.db.collection(at+'ord').where('open','==',true).limit(300).as('ca.orders').onSnapshot(qs=>{COR.reads++;if(!mine())return;
    COR.all=new Map(qs.docs.map(d=>[d.id,Object.assign({},d.data(),{id:d.id})]).filter(([,o])=>o.reg===REG.id));COR.err='';
    corTake();corDue();const u=lzMod('caorders');if(u)try{u.settle();}catch(e){}drawn();},bad));
  COR.off.push(S.db.collection(at+'des').limit(300).as('ca.order-designs').onSnapshot(qs=>{COR.reads++;if(!mine())return;
    const d={};for(const s of qs.docs)d[s.id]=s.data()||{};COR.des=d;drawn();},bad));
}
shell=(f=>function(){try{corFollow();if(COR.key)corTake();}catch(e){}return f.apply(this,arguments);})(shell);
/* the Cities page: the section, before the divisions */
citiesView=(f=>function(){const h=f.apply(this,arguments);if(!caHere('ca1')||!S.nation||cellOf(S.nation.loc)<0||!cabMine().length)return h;let x='';
  try{const c=lzMod('caordercore'),u=lzMod('caorders');x=c&&u?u.section():`<section class="section" data-ca="ca1" aria-label="Unit orders">${lzWait(c?'caorders':'caordercore','your orders')}</section>`;}catch(e){x='';}
  const i=Math.max(h.indexOf('id="cdv-sec"'),h.indexOf('aria-label="Divisions"')),j=i<0?-1:h.lastIndexOf('<section',i);return j<0?h+x:h.slice(0,j)+x+h.slice(j);})(citiesView);
for(const ev of ['click','input','change'])document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('[data-cor]');if(!el||!S.nation||!caHere('ca1'))return;const u=lzMod('caorders');if(u)u.on(e,el);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caOrders={COR,corEsc,corTake,corDue,stock:()=>Object.assign(stockNow(S.nation,Date.now()),{gold:rareNow(S.nation,'gold',Date.now())}),mods:()=>({core:lzMod('caordercore'),ui:lzMod('caorders')})};}catch(e){}
