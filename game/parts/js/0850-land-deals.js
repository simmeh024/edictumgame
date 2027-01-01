/* ───────── land deals: hexes sold, swapped, given, auctioned and ransomed between players (21 November 2026) ─────────
   Asked by the owner ("add a land trading system", ideas first); picked 1 hex sales, 3 open and uneven swaps, 4 whole
   provinces, 6 gifts, 7 payment set aside, 8 instalments, 9 a land valuer, 10 stamp duty, 11 a land market, 12 for-sale
   signs on the map, 14 auctions, 16 the map's rules, 19 ransoms and 22 news, history, honours and land prices. Deals are
   the server's (land/{uid}_{x}, functions/land.js; LD_RULES is its rules' copy, test/land.test.mjs checks they match),
   kept in LD.docs by ldConnect. A nation selects hexes on the main map (its own to give, another player's to
   receive), says what each side pays (stock now, and instalments from the side that receives the land) and offers it
   to that player, lists its land on the region's land market at a price, or puts it up for auction.
   A payer's game sets its payment aside in its own record first (n.lne [{id, r, t}], read by the server before it takes
   the offer, the purchase or the bid). Once agreed, each game hands over its own hexes (n.bx, as border swaps do: only a
   hex's holder can give it away) and tells the server (ldCede); once every side has, the deal is done and each payee's
   game takes in what was set aside for it, less the stamp duty (n.lnr keeps what it took). Called off, the payments go
   back and land already handed over is handed back. Instalments are set aside one a day by the receiving side's game;
   more than LD_RULES.grace behind, the payee's game calls the deal in and the land goes back. The land must touch the
   side that receives it unless land is swapped both ways, never holds a capital, a city of the giver's or a region wonder's site, and never cuts the
   giver's land in two. Nations at war deal in nothing but ransoms: land taken in war going back to its nation. */
const LD_RULES={hexes:40,open:8,auctions:2,offer:604800000,list:1209600000,hours:[24,48],snipe:600000,raise:0.05,settle:259200000,duty:0.1,max:5000,perDay:500,days:[7,14,30],grace:2,keep:2592000000};
const LD_DOC=/^[\w-]{1,128}_[a-z0-9]{8,16}$/,LD_KEY=/^[\w-]{1,128}_[a-z0-9]{8,16}(~\d{1,2})?$/,LD_OPEN_ST=['offered','listed','open'];
const LD={docs:new Map(),rev:0,reg:'',unsub:null,ready:false,live:false,err:'',busy:'',msg:'',ed:null,view:'',ask:{},tries:{},stepBusy:false,said:new Set()};
const ldKey=(id,k)=>k?id+'~'+k:id;
function ldPayClean(r,max){if(r==null)return {};if(typeof r!=='object'||Array.isArray(r))return null;const o={};for(const [k,v] of Object.entries(r)){if(!RES.includes(k)||!Number.isInteger(v)||v<0||v>max)return null;if(v)o[k]=v;}return o;}
const ldTotal=r=>Object.values(r||{}).reduce((s,v)=>s+(Number(v)||0),0);
const ldNet=v=>Math.floor((Number(v)||0)*(1-LD_RULES.duty)+1e-9);
function ldNetPay(r){const o={};for(const [k,v] of Object.entries(r||{})){const q=ldNet(v);if(q)o[k]=q;}return o;}
function ldMinBid(D){const b=Array.isArray(D&&D.bids)?D.bids:[],top=b.length?Number(b[b.length-1].v)||0:0;return top?Math.max(top+1,Math.ceil(top*(1+LD_RULES.raise))):Math.max(1,Number(D&&D.res)||1);}
function ldDue(D,now){if(!D||!D.ins||!(Number(D.dt)>0))return 0;return Math.max(0,Math.min(D.ins.n,Math.floor((now-Number(D.dt))/DAY)));}
function ldBehind(D,now){return Math.max(0,ldDue(D,now)-(Number(D&&D.pd)||0));}
function ldNorm(id,d){
  if(!LD_DOC.test(id)||!d||typeof d!=='object')return null;
  const n=v=>typeof v==='number'&&isFinite(v)?v:0,s=(v,m)=>typeof v==='string'?v.slice(0,m||128):'';
  /* a peace moves more of them than a deal may (#848; functions/ca-peace-core.js PEACE_HEX_MAX) */
  const cells=v=>Array.isArray(v)?v.filter(c=>Number.isInteger(c)&&c>=0&&c<MAP.N).slice(0,d.pw?400:LD_RULES.hexes):[];
  const st=['offered','listed','open','agreed','done','default','void','closed'].includes(d.st)?d.st:'';if(!st)return null;
  let ins=null;if(d.ins&&typeof d.ins==='object'&&(d.ins.by==='a'||d.ins.by==='b')&&LD_RULES.days.includes(d.ins.n)){const r=ldPayClean(d.ins.r,LD_RULES.perDay);if(r&&ldTotal(r))ins={by:d.ins.by,r,n:d.ins.n};}
  const bids=Array.isArray(d.bids)?d.bids.filter(b=>b&&typeof b.by==='string'&&Number.isInteger(b.v)).slice(-30).map(b=>({by:s(b.by),bn:s(b.bn,80),v:b.v,t:n(b.t)})):[];
  const f={};if(d.f&&typeof d.f==='object')for(const [u,v] of Object.entries(d.f))if(typeof v==='number'&&isFinite(v))f[u]=v;
  return {id,reg:s(d.reg),cv:n(d.cv),k:['deal','list','auction'].includes(d.k)?d.k:'deal',a:s(d.a),an:s(d.an,80),b:s(d.b),bn:s(d.bn,80),ga:cells(d.ga),gb:cells(d.gb),pa:ldPayClean(d.pa,LD_RULES.max)||{},pb:ldPayClean(d.pb,LD_RULES.max)||{},ins,
    ds:s(d.ds,40),ro:d.ro===1?1:0,val:n(d.val),st,t:n(d.t),x:n(d.x),end:n(d.end),cur:RES.includes(d.cur)?d.cur:'',res:n(d.res),bids,at:n(d.at),ca:n(d.ca),cb:n(d.cb),dt:n(d.dt),pd:n(d.pd),pt:n(d.pt),vt:n(d.vt),why:s(d.why,16),by:s(d.by),f,cas:s(d.cas,40),pw:s(d.pw,260)};
}
/* as things stand now: an offer or a listing past its time has lapsed, an auction past its end waits to be closed, and a
   deal drawn on another map's numbers holds no hex of this one */
function ldSt(D,now){
  if(D.cv&&!mapSame(D.cv)&&(LD_OPEN_ST.includes(D.st)||D.st==='agreed'))return 'void';
  if((D.st==='offered'||D.st==='listed')&&now>=D.x)return 'lapsed';
  if(D.st==='open'&&now>=D.end)return 'ended';
  return D.st;
}
const ldSide=(D,me)=>D.a===me?'a':D.b===me?'b':'';
const ldGives=(D,side)=>side==='a'?D.ga:side==='b'?D.gb:[];
const ldGets=(D,side)=>side==='a'?D.gb:side==='b'?D.ga:[];
const ldOther=(D,side)=>side==='a'?D.b:D.a;
const ldPays=(D,side)=>side==='a'?D.pa:side==='b'?D.pb:{};
const ldWho=(D,side)=>side==='a'?D.a:D.b;
const ldNm=(D,side)=>{const id=ldWho(D,side);if(!id)return 'a buyer';const x=findNation(id);return x?x.n.name:(side==='a'?D.an:D.bn)||'a former nation';};
function ldConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(LD.reg===reg&&LD.unsub)return;
  if(LD.unsub)try{LD.unsub();}catch(e){}
  LD.reg=reg;LD.ready=false;LD.live=false;ldIdx=null;
  try{LD.unsub=S.db.collection('land').where('reg','==',reg).as('land.deals').onSnapshot(qs=>{
    /* live: the list is the server's, not the copy this browser had kept, which it may only confirm (qs.same). What is
       settled once (ldStep) waits for it: an old copy lacks a deal agreed on another device, or has it still on offer, and
       the payment set aside for it went back into the stock while the other side was paid as well */
    if(qs.same&&LD.ready){if(qs.fromCache||LD.live)return;LD.live=true;setTimeout(()=>{try{ldStep();}catch(e){}},0);return;}
    if(!qs.fromCache)LD.live=true;
    const m=new Map();for(const d of qs.docs){try{const D=ldNorm(d.id,d.data()||{});if(D)m.set(d.id,D);}catch(e){}}
    LD.docs=m;LD.rev++;LD.ready=true;LD.err='';ldIdx=null;NVX.ver++;
    setTimeout(()=>{try{ldStep();}catch(e){}},0);
    /* the map key's Land for sale switch is drawn with the page: when land comes up for sale (or the last of it goes) after
       the map page was drawn, draw the page again so the switch is there (land-e2e, 29 Nov 2026); otherwise only the map */
    if(['diplomacy','visit','stats'].includes(S.view)&&!alTyping())quietRender();else if(S.view==='map'){if((ldIndex().size>0)!==!!LD.saleShown&&!alTyping())quietRender();else mapNews();}
  },e=>{LD.err=(e&&e.message)||'unavailable';LD.ready=true;LD.live=false;},{sure:true});}catch(e){LD.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{ldConnect();}catch(e){}return r;})(connect);
const ldEscOf=n=>Array.isArray(n&&n.lne)?n.lne:[];
const ldGot=n=>Array.isArray(n&&n.lnr)?n.lnr:[];
const ldSeen=n=>Array.isArray(n&&n.lnl)?n.lnl:[];
function ldCan(){return !!S.nation&&!OBS&&!PV&&!tabPassive&&S.mode==='world'&&!!S.db;}
async function ldAct(op,d,done,quiet){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}
  if(S.mode!=='world'){toast('Land deals need the online game.');return null;}
  if(LD.busy)return null;LD.busy=op;LD.msg='';if(!quiet)render();
  try{const r=(await alReq(Object.assign({op},d)))||{};if(done)done(r);return r;}
  catch(e){LD.msg=alErrText(e);if(!quiet)toast(LD.msg);return {err:e,code:e&&e.details&&e.details.code||''};}
  finally{LD.busy='';if(!quiet)render();else{updateMapPanel();}}
}

/* ── payments set aside, taken back, let go and taken in: inside a commit, where the stock is reckoned (n._ld) ──
   pk [{id, r}] sets entry id to r (taking the difference from the stock, or giving it back); rel [ids] gives entries
   back; drop [ids] lets entries go (paid); col [{key, r}] takes in a payment once (n.lnr); log [{D, side}] writes a
   finished deal into the history and the tallies once (n.lnl) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];const J=n._ld;delete n._ld;if(!J||typeof J!=='object')return [];now=now||Date.now();
  let st=null;const S0=()=>st||(st=stockNow(n,now)),L=()=>ldEscOf(n);
  for(const p of J.pk||[]){
    const r=p&&typeof p.id==='string'&&LD_KEY.test(p.id)?ldPayClean(p.r,LD_RULES.max):null;if(!r)continue;
    const cur=L().find(e=>e.id===p.id),had=cur?cur.r:{},s=S0();
    if(RES.some(k=>(r[k]||0)-(had[k]||0)>0&&num0(s[k])+1e-6<(r[k]||0)-(had[k]||0)))continue;
    for(const k of RES){const d=(r[k]||0)-(had[k]||0);if(d>0)s[k]=num0(s[k])-d;else if(d<0)s[k]=stockLimit(n,k,num0(s[k])-d,s[k]);}
    n.lne=L().filter(e=>e.id!==p.id).concat(ldTotal(r)?[{id:p.id,r,t:now}]:[]).slice(-40);
  }
  for(const id of J.rel||[]){const e=L().find(x=>x.id===id);if(!e)continue;const s=S0();for(const [k,v] of Object.entries(e.r))s[k]=stockLimit(n,k,num0(s[k])+v,s[k]);n.lne=L().filter(x=>x.id!==id);}
  for(const id of J.drop||[])n.lne=L().filter(x=>x.id!==id);
  for(const c of J.col||[]){if(!c||typeof c.key!=='string'||ldGot(n).includes(c.key))continue;const r=ldPayClean(c.r,LD_RULES.max)||{},s=S0();
    for(const [k,v] of Object.entries(r))s[k]=stockLimit(n,k,num0(s[k])+v,s[k]);n.lnr=ldGot(n).concat(c.key).slice(-300);if(!c.cas)gbBump(n,'ldin',ldTotal(r),now);}
  for(const x of J.log||[])ldLogIt(n,x.D,x.side,x.key,now);
  if(st){n.stock=roundStock(st);n.stockAt=now;}
  if(Array.isArray(n.lne)&&!n.lne.length)delete n.lne;
  return [];
});
NORM_HOOKS.push((n,d)=>{
  const tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(d&&Array.isArray(d.lne)){const a=d.lne.filter(e=>e&&typeof e.id==='string'&&LD_KEY.test(e.id)&&tm(e.t)&&ldPayClean(e.r,LD_RULES.max)).slice(-40).map(e=>({id:e.id,r:ldPayClean(e.r,LD_RULES.max),t:e.t}));if(a.length)n.lne=a;else delete n.lne;}else delete n.lne;
  for(const k of ['lnr','lnl']){if(d&&Array.isArray(d[k])){const a=[...new Set(d[k].filter(v=>typeof v==='string'&&v.length<=160))].slice(-300);if(a.length)n[k]=a;else delete n[k];}else delete n[k];}
});
/* set a payment aside now, and wait for the save that holds it: true once the server can read it there */
async function ldSetAside(id,r){
  const n=clone(S.nation);n._ld={pk:[{id,r}]};commit(n);
  const e=ldEscOf(S.nation).find(x=>x.id===id);if(!e||RES.some(k=>(e.r[k]||0)<(r[k]||0)))return false;
  try{saveSoon();await flushNow();}catch(err){}
  return !(remoteDirty||remoteBusy||saveFailed);
}
function ldGiveBack(ids){const ok=ids.filter(id=>ldEscOf(S.nation).some(e=>e.id===id));if(!ok.length)return;const n=clone(S.nation);n._ld={rel:ok};commit(n);}

/* ── the map's rules: what may change hands ── */
function ldSiteCells(){const out=new Set();for(const f of [()=>wndCell(),()=>lthCell(),()=>damCell()]){try{const c=f();if(c>=0)out.add(c);}catch(e){}}return out;}
function ldCityCells(n){const out=new Set();try{for(const c of cityList(n))if(c&&c.c>=0)out.add(c.c);}catch(e){}return out;}
/* the hexes of nation index i that reach its capital over its own land, without the hexes in skip */
function ldReach(T,i,skip){
  const cap=T.list[i]&&T.list[i].cap,seen=new Uint8Array(MAP.N);if(!(cap>=0)||T.owner[cap]!==i)return seen;
  const q=[cap];seen[cap]=1;while(q.length){const c=q.pop();for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||seen[v]||T.owner[v]!==i||(skip&&skip.has(v)))continue;seen[v]=1;q.push(v);}}
  return seen;
}
/* hexes of nation gi that would be left cut off from its capital without cells */
function ldCuts(T,gi,cells){
  const skip=new Set(cells),a=ldReach(T,gi),b=ldReach(T,gi,skip);let k=0;
  for(let c=0;c<MAP.N;c++)if(a[c]&&!b[c]&&!skip.has(c))k++;return k;
}
/* every hex of cells joins the land of nation ri, edge to edge, directly or through the others */
function ldTouches(T,ri,cells){
  if(ri===undefined||!cells.length)return false;const set=new Set(cells),ok=new Set(),q=[];
  for(const c of cells)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&T.owner[v]===ri){ok.add(c);q.push(c);break;}}
  while(q.length){const c=q.pop();for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&set.has(v)&&!ok.has(v)){ok.add(v);q.push(v);}}}
  return ok.size===set.size;
}
/* a ransom: every hex is land taken in war from the side that receives it, held by the side that gives it */
function ldRansom(T,gi,ri,cells){return !!cells.length&&ri!==undefined&&cells.every(c=>T.occ&&T.occ[c]&&T.owner[c]===gi&&T.orig[c]===ri);}
/* what is wrong with nation gi giving cells to nation ri (undefined: anyone, a listing), or '' */
function ldGiveWhy(T,gi,ri,cells,me,swap=false){
  if(!cells.length)return '';if(gi===undefined)return 'That nation is not on the map.';
  const who=gi===T.byId[me]?'your':esc(T.list[gi].n.name)+'’s',ro=ldRansom(T,gi,ri,cells),cities=ldCityCells(T.list[gi].n),sites=ldSiteCells();
  if(cells.length>LD_RULES.hexes)return `A side gives at most ${LD_RULES.hexes} hexes in one deal.`;
  for(const c of cells){
    if(T.owner[c]!==gi)return `A hex on ${esc(landName(c))} is not ${who} land.`;
    if(T.isCap[c])return `A capital cannot change hands (${esc(landName(c))}).`;
    if(cities.has(c)&&!ro)return `A hex with one of ${who} cities cannot change hands (${esc(landName(c))}).`;
    if(sites.has(c))return `The site of the region’s wonder cannot change hands (${esc(landName(c))}).`;
  }
  if(ri!==undefined&&!swap&&!ldTouches(T,ri,cells))return `The land must touch ${ri===T.byId[me]?'yours':esc(T.list[ri].n.name)+'’s'}: every hex next to it, or next to another hex of the deal.`;
  const cut=ro?0:ldCuts(T,gi,cells);if(cut)return `That would cut ${cut===1?'a hex':cut+' hexes'} of ${who} land off from ${gi===T.byId[me]?'your':'its'} capital.`;
  return '';
}

/* ── the land valuer: what land is worth, in stock at today's market prices ── */
function ldHexWorth(c){
  if(!(c>=0)||MAP.T[c]<2)return 0;let w=12+6*((CELL_RES.food[c]||0)+(CELL_RES.timber[c]||0)+(CELL_RES.iron[c]||0))+4*(CELL_RES.oil[c]||0);
  try{if(IRON_DEP[c])w+=20;}catch(e){}try{if(SITE_AT.has(c))w+=12;}catch(e){}
  try{const R=rvData();if(R&&R.at&&R.at.has(c))w+=6;}catch(e){}
  for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&MAP.T[v]<2){w+=4;break;}}
  return w;
}
const ldWorthOf=cells=>cells.reduce((s,c)=>s+ldHexWorth(c),0);
function ldPrices(){try{const p=economy().price;return p&&typeof p==='object'?p:null;}catch(e){return null;}}
const ldPrice=r=>{const p=ldPrices();return p&&p[r]>0?p[r]:1;};
const ldValue=r=>Object.entries(r||{}).reduce((s,[k,v])=>s+v*ldPrice(k),0);
/* what the region's buyers have paid lately against the valuer's worth: the median of the last 30 days' sales, once
   there are three; 1 before */
function ldMarket(now){
  now=now||Date.now();const q=[];
  for(const D of LD.docs.values()){if(D.st!=='done'&&D.st!=='default')continue;if(now-(D.dt||D.at)>30*DAY||!(D.val>0))continue;
    const got=D.ga.length&&!D.gb.length?ldValue(D.pb)+(D.ins?ldValue(D.ins.r)*D.ins.n:0)-ldValue(D.pa):D.gb.length&&!D.ga.length?ldValue(D.pa)+(D.ins?ldValue(D.ins.r)*D.ins.n:0)-ldValue(D.pb):0;
    if(got>0)q.push(got/D.val);}
  if(q.length<3)return {f:1,n:q.length};q.sort((a,b)=>a-b);return {f:clamp(q[Math.floor(q.length/2)],0.5,2.5),n:q.length};
}
function ldSuggest(worth,r,now){return Math.max(1,Math.ceil(worth*ldMarket(now).f/ldPrice(r)));}
const ldPayWords=r=>RES.filter(k=>r&&r[k]).map(k=>`${fmt0(r[k])} ${resName(k)}`).join(', ');
const ldHexWords=k=>k===1?'a hex':k+' hexes';
function ldWhere(cells){if(!cells.length)return '';const L=[...new Set(cells.map(c=>landName(c)))];return 'on '+esc(L[0])+(L.length>1?` and ${L.length-1===1?'one other land':(L.length-1)+' other lands'}`:'');}

/* ── what each side gives, in words ── */
function ldSideWords(D,side,me){
  const who=ldWho(D,side),you=who&&who===me,land=ldGives(D,side),pay=ldPays(D,side),parts=[];
  if(land.length)parts.push(`${ldHexWords(land.length)} ${ldWhere(land)}${D.ds&&land.length===(side==='a'?D.ga:D.gb).length&&side==='a'?` (the whole province of ${esc(D.ds)})`:''}`);
  if(ldTotal(pay))parts.push(esc(ldPayWords(pay)));
  if(D.ins&&D.ins.by===side)parts.push(`${esc(ldPayWords(D.ins.r))} a day for ${D.ins.n} days`);
  if(!parts.length)return '';
  return `${you?'You':esc(ldNm(D,side))} ${you?'give':'gives'} ${parts.join(', then ')}`;
}
function ldKindWord(D){
  if(D.cas)return 'Casus belli settled';if(D.pw)return 'Peace terms';
  if(D.k==='auction')return 'Auction';if(D.k==='list')return 'For sale';if(D.ro)return 'Ransom';
  const la=D.ga.length,lb=D.gb.length,pa=ldTotal(D.pa)>0||(D.ins&&D.ins.by==='a'),pb=ldTotal(D.pb)>0||(D.ins&&D.ins.by==='b');
  if(la&&lb)return 'Swap';if(la)return pb?'Sale':'Gift';return pa?'Purchase':'Gift asked for';
}
function ldStatusWords(D,now,me){
  const s=ldSt(D,now),side=ldSide(D,me);
  if(s==='offered')return `Offered by ${D.a===me?'you':esc(ldNm(D,'a'))} on ${esc(fmtDate(D.t))}; waits until ${esc(fmtDate(D.x))}.`;
  if(s==='listed')return `On the land market until ${esc(fmtDate(D.x))}.`;
  if(s==='open'){const b=D.bids[D.bids.length-1];return `${b?`Top bid ${fmt0(b.v)} ${resName(D.cur)} by ${b.by===me?'you':esc(b.bn||nameOf(b.by))}`:`Reserve ${fmt0(D.res)} ${resName(D.cur)}, no bid yet`}. Closes in ${esc(fmtDur(D.end-now))}.`;}
  if(s==='ended')return 'The auction has closed; the result is being written down.';
  if(s==='lapsed')return 'Lapsed with no answer.';
  if(s==='agreed'){const wait=[];if(D.ga.length&&!D.ca)wait.push(D.a===me?'you':ldNm(D,'a'));if(D.gb.length&&!D.cb)wait.push(D.b===me?'you':ldNm(D,'b'));return `Agreed on ${esc(fmtDate(D.at))}. The land is being handed over${wait.length?` (waiting for ${esc(list(wait))})`:''}.`;}
  if(s==='done'){if(D.ins&&D.pd<D.ins.n){const be=ldBehind(D,now);return `Done on ${esc(fmtDate(D.dt))}. Instalments: ${D.pd} of ${D.ins.n} paid${be?`, ${be} late`:''}.`;}return `Done on ${esc(fmtDate(D.dt))}.`;}
  if(s==='default')return `Called in on ${esc(fmtDate(D.vt))}${D.why==='stopped'?' (the payments stopped)':' (instalments were late)'}: the land goes back.`;
  if(s==='closed')return 'The auction closed with no bid.';
  const why={declined:'Declined',withdrawn:'Withdrawn',lost:'Called off: a hex could no longer be handed over',late:'Called off: the land was not handed over in time',gone:'Called off: a nation is gone'}[D.why]||'Called off';
  return `${why}${D.vt?' on '+esc(fmtDate(D.vt)):''}.`;
}
/* a small drawing of the hexes: each in the colour of the nation giving it */
function ldMiniSVG(D,w,h){
  const all=D.ga.map(c=>[c,D.a]).concat(D.gb.map(c=>[c,D.b]));if(!all.length)return '';
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [c] of all){x0=Math.min(x0,MAP.cx[c]);x1=Math.max(x1,MAP.cx[c]);y0=Math.min(y0,MAP.cy[c]);y1=Math.max(y1,MAP.cy[c]);}
  const pad=HEX_R*1.2,W=x1-x0+pad*2,H=y1-y0+pad*2,col=id=>{const d=id?docOf(id):null;return d?nationColor(d):'#888';};
  return `<svg viewBox="${(x0-pad).toFixed(1)} ${(y0-pad).toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}" width="${w}" height="${h}" role="img" aria-label="The land in this deal" preserveAspectRatio="xMidYMid meet">${all.map(([c,id])=>`<circle cx="${MAP.cx[c].toFixed(1)}" cy="${MAP.cy[c].toFixed(1)}" r="${(HEX_R*0.95).toFixed(1)}" fill="${esc(col(id))}"/>`).join('')}</svg>`;
}

/* ── the deal being drawn on the map (LD.ed) ── */
function ldNew(to,ga,gb){return {k:'deal',to:to||'',ga:new Set(ga||[]),gb:new Set(gb||[]),pa:{},pb:{},ins:false,insN:LD_RULES.days[0],insR:{},cur:'goods',res:0,hours:LD_RULES.hours[0],vr:'goods',last:(ga&&ga[0])??-1,ds:''};}
function ldOpen(E){LD.ed=E;LD.msg='';LD.view='';S.mapCell=null;S.mpMode='';const T=territory(),c=[...E.ga,...E.gb][0],i=T.byId[myId()];if(c!=null)centerMain(c,NEAR_Z/2);else if(i!==undefined)centerMain(T.list[i].cap,NEAR_Z/2);go('map');}
function ldToggle(E,c){
  const T=territory(),me=myId(),mi=T.byId[me],o=T.owner[c];LD.msg='';
  if(o<0){LD.msg='Nobody holds that hex.';return;}
  if(o===mi){if(T.isCap[c]){LD.msg='Your capital cannot change hands.';return;}if(E.ga.has(c))E.ga.delete(c);else if(E.ga.size<LD_RULES.hexes){E.ga.add(c);E.last=c;}else LD.msg=`At most ${LD_RULES.hexes} hexes a side.`;E.ds='';return;}
  const x=T.list[o];if(!x||x.npc||x.hid){LD.msg='Land deals are made with other players.';return;}
  if(E.k!=='deal'){LD.msg='A listing or an auction sells your own land only.';return;}
  if(E.to&&E.to!==x.id){LD.msg=`This deal is with ${nameOf(E.to)}: select their hexes, or choose another nation above.`;return;}
  E.to=x.id;if(E.gb.has(c))E.gb.delete(c);else if(E.gb.size<LD_RULES.hexes)E.gb.add(c);else LD.msg=`At most ${LD_RULES.hexes} hexes a side.`;
}
/* the whole province the hex last selected lies in: every hex of it that may change hands */
function ldProvOf(E){
  if(!(E.last>=0))return null;const T=territory(),mi=T.byId[myId()];if(T.owner[E.last]!==mi)return null;
  let p=null;try{p=prvAt(T,E.last);}catch(e){p=null;}if(!p||!Array.isArray(p.cells)||p.o!==mi)return null;
  const cities=ldCityCells(S.nation),sites=ldSiteCells(),cells=p.cells.filter(c=>T.owner[c]===mi),ok=cells.filter(c=>!T.isCap[c]&&!cities.has(c)&&!sites.has(c));
  return {nm:p.nm,cells,ok,whole:ok.length===cells.length};
}
function ldDraftDeal(E){
  const D={k:E.k,a:myId(),b:E.k==='deal'?E.to:'',ga:[...E.ga],gb:E.k==='deal'?[...E.gb]:[],pa:E.k==='deal'?ldPayClean(E.pa,LD_RULES.max)||{}:{},pb:E.k==='auction'?{}:ldPayClean(E.pb,LD_RULES.max)||{},ins:null,ds:E.ds,ro:0,cur:E.cur,res:E.res,bids:[]};
  const by=D.ga.length&&!D.gb.length?'b':D.gb.length&&!D.ga.length?'a':'';
  if(E.ins&&by&&E.k!=='auction'){const r=ldPayClean(E.insR,LD_RULES.perDay);if(r&&ldTotal(r))D.ins={by,r,n:E.insN};}
  return D;
}
/* what stops the drawn deal being sent, as words */
function ldProblems(E,T){
  const me=myId(),mi=T.byId[me],D=ldDraftDeal(E),out=[];
  if(!D.ga.length&&!D.gb.length)out.push(E.k==='deal'?'Select hexes on the map: yours to give, theirs to receive.':'Select the hexes of yours to sell.');
  if(E.k==='deal'&&!E.to)out.push('Choose the nation the deal is with.');
  const ri=E.k==='deal'&&E.to?T.byId[E.to]:undefined;
  if(E.k==='deal'&&E.to&&ri===undefined)out.push(`${esc(nameOf(E.to))} is not on the map.`);
  const ro=ri!==undefined&&(ldRansom(T,mi,ri,D.ga)||ldRansom(T,ri,mi,D.gb))&&(!D.ga.length||ldRansom(T,mi,ri,D.ga))&&(!D.gb.length||ldRansom(T,ri,mi,D.gb));
  const swap=E.k==='deal'&&D.ga.length>0&&D.gb.length>0;
  const w1=ldGiveWhy(T,mi,E.k==='deal'?ri:undefined,D.ga,me,swap);if(w1)out.push(w1);
  if(ri!==undefined){const w2=ldGiveWhy(T,ri,mi,D.gb,me,swap);if(w2)out.push(w2);
    if(!ro&&atWar(me,E.to))out.push(`You are at war with ${esc(nameOf(E.to))}: only a ransom (land taken in war going back to its nation) can be agreed.`);
    try{if(!rchLets(docOf(E.to),E.to,me,'t'))out.push(`${esc(nameOf(E.to))} takes no trade offers from you.`);}catch(e){}}
  if(E.k==='list'&&!ldTotal(D.pb))out.push('Set the price.');
  if(E.k==='auction'&&!(E.res>=1))out.push('Set the reserve: the least you would take.');
  if(E.ins&&!D.ins)out.push(D.ga.length&&D.gb.length?'Instalments are paid only when land goes one way.':'Set how much is paid each day.');
  const st=stockNow(S.nation,Date.now());for(const k of RES)if((D.pa[k]||0)>num0(st[k])+1e-6)out.push(`You have only ${fmt0(Math.floor(num0(st[k])))} ${resName(k)} to set aside.`);
  return {out,D,ro,ri};
}
function ldPayRow(pre,r,label,max){
  return `<fieldset class="ld-pay"><legend class="cz-flab">${label}</legend><div class="ld-pay-g">${RES.map(k=>`<label class="ld-res" title="${esc(resName(k))}">${resIco(k)}<input class="input ld-num" type="number" inputmode="numeric" min="0" max="${max||LD_RULES.max}" step="1" id="ld-${pre}-${k}" data-ld-pay="${pre}" data-res="${k}" value="${r[k]||''}" aria-label="${esc(resName(k))}"></label>`).join('')}</div></fieldset>`;
}
function ldEditorHTML(){
  const E=LD.ed;if(!E||!S.nation)return '';const me=myId(),T=territory(),now=Date.now(),busy=LD.busy?' disabled':'';
  const peers=allNations().filter(x=>!x.me&&!x.npc&&T.byId[x.id]!==undefined).sort((a,b)=>a.n.name.localeCompare(b.n.name));
  const {out,D,ro}=ldProblems(E,T),by=D.ga.length&&!D.gb.length?'b':D.gb.length&&!D.ga.length?'a':'';
  const opt=(v,l,on)=>`<option value="${esc(v)}"${on?' selected':''}>${l}</option>`;
  const withSel=`<label class="field"><span class="cz-flab">With</span><select class="input" id="ld-with">${E.k==='deal'&&!E.to?opt('','Choose a nation…',true):''}${peers.map(x=>opt(x.id,esc(x.n.name),E.k==='deal'&&E.to===x.id)).join('')}${opt('@list','Anyone: list it on the land market',E.k==='list')}${opt('@auction','Anyone: put it up for auction',E.k==='auction')}</select></label>`;
  const P=ldProvOf(E),prov=P&&P.ok.some(c=>!E.ga.has(c))?`<button type="button" class="btn ghost sm" data-act="ld-prov">Add the whole province of ${esc(P.nm)}${P.whole?'':' (all it can give)'}</button>`:'';
  const wa=ldWorthOf(D.ga),wb=ldWorthOf(D.gb),net=Math.round((wa-wb)*ldMarket(now).f),vr=E.k==='auction'?E.cur:E.vr;
  const valuer=`<div class="ld-val"><p><b>Land valuer.</b> ${D.ga.length?`${D.ga.length===1?'The hex you give is':`The ${D.ga.length} hexes you give are`} worth about ${fmt0(ldSuggest(wa,vr,now))} ${resName(vr)}`:''}${D.ga.length&&D.gb.length?'; ':''}${D.gb.length?`${D.ga.length?'the':'The'} ${D.gb.length===1?'hex':D.gb.length+' hexes'} you receive ${D.ga.length?'':(D.gb.length===1?'is worth ':'are worth ')}about ${fmt0(ldSuggest(wb,vr,now))} ${resName(vr)}`:''}${D.ga.length||D.gb.length?', at today’s market prices':'Select hexes to see what they are worth'}.${ldMarket(now).n>=3?' Recent sales in the region are counted in.':''}</p>
    ${D.ga.length||D.gb.length?`<div class="row"><label class="ld-vr"><span class="sr-only">Price in</span><select class="input" id="ld-vr">${RES.map(k=>opt(k,esc(resName(k)),k===vr)).join('')}</select></label>${E.k==='auction'?`<button type="button" class="btn ghost sm" data-act="ld-suggest">Use ${fmt0(Math.max(1,Math.round(ldSuggest(Math.max(0,wa-wb),vr,now)*0.75)))} as the reserve</button>`:net!==0?`<button type="button" class="btn ghost sm" data-act="ld-suggest">${net>0?(E.k==='deal'?'Ask them to pay':'Ask'):'Offer to pay'} ${fmt0(ldSuggest(Math.abs(wa-wb),vr,now))} ${esc(resName(vr))}</button>`:''}</div>`:''}</div>`;
  let pay='';
  if(E.k==='deal')pay=ldPayRow('pb',E.pb,E.to?esc(nameOf(E.to))+' pays':'They pay')+ldPayRow('pa',E.pa,'You pay (set aside from your stock when you send it)');
  else if(E.k==='list')pay=ldPayRow('pb',E.pb,'Price');
  else pay=`<div class="ld-auc"><label class="field"><span class="cz-flab">Bids in</span><select class="input" id="ld-cur">${RES.map(k=>opt(k,esc(resName(k)),k===E.cur)).join('')}</select></label><label class="field"><span class="cz-flab">Reserve</span><input class="input ld-num" type="number" min="1" max="${LD_RULES.max}" step="1" id="ld-res" value="${E.res||''}"></label><label class="field"><span class="cz-flab">Runs for</span><select class="input" id="ld-hours">${LD_RULES.hours.map(h=>opt(String(h),h+' hours',h===E.hours)).join('')}</select></label></div>`;
  const insOk=by&&E.k!=='auction'&&(E.k==='deal'||by==='b');
  const ins=insOk?`<label class="ld-chk"><input type="checkbox" id="ld-ins"${E.ins?' checked':''}> Paid over time: ${by==='a'?'you pay':E.k==='deal'&&E.to?esc(nameOf(E.to))+' pays':'the buyer pays'} a day at a time once the land has moved</label>${E.ins?`<div class="ld-insb"><label class="field"><span class="cz-flab">For</span><select class="input" id="ld-insn">${LD_RULES.days.map(v=>opt(String(v),v+' days',v===E.insN)).join('')}</select></label>${ldPayRow('ins',E.insR,'Each day',LD_RULES.perDay)}<p class="hint">More than ${LD_RULES.grace} days behind, the deal is called in: the land goes back and what was paid stays paid.</p></div>`:''}`:'';
  const dl=[];if(E.k!=='auction'&&ldTotal(D.pb))dl.push(`you receive ${esc(ldPayWords(ldNetPay(D.pb)))} of ${esc(ldPayWords(D.pb))}`);if(E.k==='deal'&&ldTotal(D.pa))dl.push(`${E.to?esc(nameOf(E.to)):'they'} ${E.to?'receives':'receive'} ${esc(ldPayWords(ldNetPay(D.pa)))} of ${esc(ldPayWords(D.pa))}`);
  const duty=`<p class="hint">Stamp duty: a tenth of every payment is lost on the way${dl.length?`, so ${dl.join(' and ')}`:''}.</p>`;
  const kind=ldKindWord(D)+(ro?' (ransom)':'');
  return `<section class="mp-tools bd-ed ld-ed"><p class="eyebrow">Land deal · ${esc(kind)}</p><h2 class="mp-h">${E.k==='deal'?(E.to?`With ${esc(nameOf(E.to))}`:'Choose who it is with'):E.k==='list'?'List land for sale':'Put land up for auction'}</h2>
    <p class="hint">Select hexes on the map: yours to give${E.k==='deal'?', theirs to receive':''}. Select a hex again to take it out.</p>${withSel}
    <ul class="bd-leg"><li><span class="bd-sw" style="background:${esc(nationColor(S.nation))}"></span>You give <small>${D.ga.length}</small></li>${E.k==='deal'?`<li><span class="bd-sw" style="background:${esc(E.to&&docOf(E.to)?nationColor(docOf(E.to)):'#888')}"></span>You receive <small>${D.gb.length}</small></li>`:''}</ul>
    ${prov?`<div class="row">${prov}</div>`:''}${E.ds?`<p class="hint">The whole province of ${esc(E.ds)}.</p>`:''}
    ${valuer}${pay}${ins}${duty}
    ${out.length?`<ul class="ld-probs">${out.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}${LD.msg?`<p class="err">${esc(LD.msg)}</p>`:''}
    <div class="row"><button type="button" class="btn" data-act="ld-send"${out.length?' disabled':''}${busy}>${E.k==='deal'?'Offer the deal':E.k==='list'?'List it':'Start the auction'}</button><button type="button" class="btn ghost" data-act="ld-ed-x">Cancel</button></div></section>`;
}
MAP_PANEL_TOP.unshift(()=>ldEditorHTML());
mapPanel0=(f=>function(){return LD.ed?'':f.apply(this,arguments);})(mapPanel0);
MAP_CLICK.unshift(ctx=>{if(ctx.kind!=='main'||!LD.ed||!S.nation||ctx.cell==null||ctx.cell<0)return false;ldToggle(LD.ed,ctx.cell);return true;});

/* ── sending, answering, buying and bidding ── */
const ldX=()=>{let s='';while(s.length<12)s+=Math.random().toString(36).slice(2);return s.slice(0,12);};
async function ldSend(){
  const E=LD.ed;if(!E||LD.busy)return;const T=territory(),{out,D,ro}=ldProblems(E,T);if(out.length){LD.msg=out[0].replace(/<[^>]+>/g,'');updateMapPanel();return;}
  const x=ldX(),id=myId()+'_'+x,val=Math.round(ldWorthOf(D.ga.length?D.ga:D.gb));
  if(ldTotal(D.pa)){LD.busy='ldSetAside';updateMapPanel();const ok=await ldSetAside(id,D.pa);LD.busy='';if(!ok){ldGiveBack([id]);LD.msg='Your payment could not be set aside just now. Try again in a moment.';updateMapPanel();return;}}
  const body={x,k:E.k,cv:MAP_NUM,ga:D.ga,gb:D.gb,pa:D.pa,pb:D.pb,ds:E.ds||'',val,...(D.ins?{ins:D.ins}:{}),...(E.k==='deal'?{to:E.to,ro:ro?1:0}:{}),...(E.k==='auction'?{cur:E.cur,res:E.res,hours:E.hours}:{})};
  const r=await ldAct('ldOffer',body,null,true);
  if(!r||r.err){ldGiveBack([id]);updateMapPanel();return;}
  LD.ed=null;toast(E.k==='deal'?`Your land deal is offered to ${nameOf(E.to)}.`:E.k==='list'?'Your land is on the market.':'The auction has begun.');updateMapPanel();redrawMaps();
}
/* yes to an offer, or buying a listing: the price set aside first */
async function ldTake(id){
  const D=LD.docs.get(id);if(!D||LD.busy)return;const pay=D.pb;
  if(ldTotal(pay)){LD.busy='ldSetAside';render();const ok=await ldSetAside(id,pay);LD.busy='';if(!ok){ldGiveBack([id]);toast('The payment could not be set aside: check your stock, then try again.');render();return;}}
  const r=await ldAct('ldAnswer',{id,yes:true});
  if(!r||r.err){ldGiveBack([id]);return;}
  toast(D.st==='listed'?'Bought. The land is being handed over.':'Agreed. The land is being handed over.');setTimeout(()=>{try{ldStep();}catch(e){}},400);
}
async function ldBidNow(id,v){
  const D=LD.docs.get(id);if(!D||LD.busy)return;const before=(ldEscOf(S.nation).find(e=>e.id===id)||{}).r||null;
  LD.busy='ldSetAside';render();const ok=await ldSetAside(id,{[D.cur]:v});LD.busy='';
  const undo=()=>{const mine=D.bids.filter(b=>b.by===myId()).pop();const n=clone(S.nation);n._ld=mine&&before?{pk:[{id,r:{[D.cur]:mine.v}}]}:{rel:[id]};commit(n);};
  if(!ok){undo();toast('That bid could not be set aside: check your stock, then try again.');render();return;}
  const r=await ldAct('ldBid',{id,v});if(!r||r.err){undo();return;}
  if(LD.typed)delete LD.typed[id];
  toast(`You bid ${fmt0(v)} ${resName(D.cur)}.`);
}
/* a bid being typed is kept while the page is drawn again (a save, a snapshot): the box used to come back at the lowest
   bid, and Bid then bid that (the land test raising a bid to 6 bid 4 whenever a snapshot came between, 27 Nov 2026).
   Kept only while it is at least the lowest bid; the box shows the lowest bid once another bid passes it */
document.addEventListener('input',e=>{const f=e.target;if(f&&f.id&&f.id.startsWith('ld-bid-'))(LD.typed||(LD.typed={}))[f.id.slice(7)]=f.value;});

/* ── the steps each game takes on its own: hand over its land, give back what a called-off deal brought it, let its
   payments go or take them back, take in what it is paid, pay its instalments, call in late ones, close auctions ── */
function ldWait(key,ms){LD.ask[key]=Date.now()+ms;}
const ldReady=key=>Date.now()>=(LD.ask[key]||0);
async function ldCall(key,op,d){
  const k=(LD.tries[key]||0)+1;LD.tries[key]=k;ldWait(key,Math.min(30*60e3,20000*k));
  try{const r=await alReq(Object.assign({op},d));LD.tries[key]=0;return r||{};}catch(e){return {err:e,code:e&&e.details&&e.details.code||''};}
}
async function ldStep(){
  if(!ldCan()||LD.stepBusy||!LD.live||cellOf(S.nation.loc)<0)return;LD.stepBusy=true;
  try{await ldStepIn();}catch(e){console.warn('ldStep',e);}finally{LD.stepBusy=false;}
}
async function ldStepIn(){
  const me=myId(),now=Date.now(),T=territory(),mi=T.byId[me];if(mi===undefined)return;
  const docs=[...LD.docs.values()],mine=docs.filter(D=>D.a===me||D.b===me);
  /* 1. hand over this nation's land in a deal agreed, or call it off */
  for(const D of mine){
    if(D.st!=='agreed')continue;const side=ldSide(D,me),give=ldGives(D,side),other=ldOther(D,side),key='cede:'+D.id;
    if(give.length&&!(side==='a'?D.ca:D.cb)){
      if(!ldReady(key))continue;
      /* the land of a peace (pw): all of it is written down, as the server asks. What this nation holds no longer, or is a
         capital, stays as it is on the map (territory), and the rest goes */
      if(ldSt(D,now)==='void'||!D.pw&&give.some(c=>T.owner[c]!==mi||T.isCap[c])){
        /* handed over already, in a save the server has not read yet: tell it again rather than call it off */
        const bx=S.nation.bx||[],sent=give.every(c=>bx.some(e=>e.c===c&&e.to===other&&e.t>=D.at-120000));
        if(!sent){
          /* the server takes this page's word for it, and it is for good: only on its own wars and free cities, and on its
             nations read again since the land was first seen missing (sureOf). A deal of another map's numbers needs none */
          if(ldSt(D,now)!=='void'&&!(wrHeard()&&FC.live&&sureOf(key,true,now)))continue;
          await ldCall(key,'ldFail',{id:D.id,why:'lost'});return;
        }
      }else sureOf(key,false,now);
      const bx=S.nation.bx||[],need=give.filter(c=>!bx.some(e=>e.c===c&&e.to===other&&e.t>=D.at-120000));
      if(need.length){const n=clone(S.nation),t0=Math.max(now,D.at+1);const towns=D.cas?ldCityCells(n):null;n.bx=(n.bx||[]).concat(need.map((c,k)=>({c,t:t0+k,to:other,fr:me,...(towns&&towns.has(c)?{ci:1}:{})})));commit(n);redrawMaps();}
      try{saveSoon();await flushNow();}catch(e){}if(remoteDirty||remoteBusy||saveFailed){ldWait(key,20000);return;}
      const r=await ldCall(key,'ldCede',{id:D.id});if(r&&!r.err&&r.done)setTimeout(()=>{try{ldStep();}catch(e){}},500);return;
    }
    const os=side==='a'?'b':'a';
    if(ldGives(D,os).length&&!(os==='a'?D.ca:D.cb)&&now-D.at>LD_RULES.settle&&ldReady('late:'+D.id)){await ldCall('late:'+D.id,'ldFail',{id:D.id,why:'late'});return;}
  }
  /* 2. land a called-off deal brought this nation goes back; and land bought on instalments, once called in */
  const back=[];
  for(const D of mine){
    const side=ldSide(D,me),other=ldOther(D,side);if(!other)continue;
    let cells=[];
    if(D.st==='void'&&D.at)cells=ldGets(D,side);else if(D.st==='default'&&D.ins&&D.ins.by===side)cells=ldGets(D,side);
    if(!cells.length)continue;const since=D.vt||D.at,bx=S.nation.bx||[];
    for(const c of cells)if(T.owner[c]===mi&&!T.isCap[c]&&!bx.some(e=>e.c===c&&e.to===other&&e.t>=since)&&!back.some(b=>b.c===c))back.push({c,to:other,t:Math.max(now,since+1)});
  }
  /* 3. payments set aside: let go once paid, given back once not needed; 4. payments to take in; 5. the history */
  const J={rel:[],drop:[],col:[],log:[]};
  for(const e of ldEscOf(S.nation)){
    const [id,ks]=e.id.split('~'),k=+ks||0,D=LD.docs.get(id),age=now-e.t;
    /* a finished deal is kept LD_RULES.keep, so one that is gone before then never came about (the other nation dissolved,
       say): its payment goes back. Until 28 December 2026 a player away for a week lost it */
    if(!D){if(age>10*60e3)(age<LD_RULES.keep?J.rel:J.drop).push(e.id);continue;}
    const s=ldSt(D,now),side=ldSide(D,me);
    if(k){if(D.pd>=k)J.drop.push(e.id);else if(s==='void'||s==='default')J.rel.push(e.id);continue;}
    if(s==='done'||s==='default'){if(side)J.drop.push(e.id);else J.rel.push(e.id);continue;}
    if(s==='agreed'){if(!side)J.rel.push(e.id);continue;}
    if(s==='void'||s==='closed'||s==='lapsed'){J.rel.push(e.id);continue;}
    if((s==='open'||s==='ended')&&age>120000){const top=D.bids[D.bids.length-1];if(!top||top.by!==me)J.rel.push(e.id);continue;}
    if((s==='offered'||s==='listed')&&side!=='a'&&age>10*60e3)J.rel.push(e.id);
  }
  const got=ldGot(S.nation),seen=ldSeen(S.nation);
  for(const D of mine){
    const side=ldSide(D,me);if(!side)continue;const os=side==='a'?'b':'a';
    if(D.st==='done'||D.st==='default'){const lump=ldPays(D,os);if(ldTotal(lump)&&!got.includes(D.id))J.col.push({key:D.id,r:ldNetPay(lump),cas:!!D.cas});}
    if(D.ins&&D.ins.by===os)for(let k=1;k<=D.pd;k++){const key=ldKey(D.id,k);if(!got.includes(key))J.col.push({key,r:ldNetPay(D.ins.r)});}
    if((D.st==='done'||D.st==='default')&&!seen.includes(D.id))J.log.push({D,side,key:D.id});
    if(D.st==='default'&&!seen.includes(D.id+'~x'))J.log.push({D,side,key:D.id+'~x'});
    if(D.st==='done'&&D.ins&&D.pd>=D.ins.n&&!seen.includes(D.id+'~p'))J.log.push({D,side,key:D.id+'~p'});
    if(D.st==='void'&&D.at&&!seen.includes(D.id+'~v'))J.log.push({D,side,key:D.id+'~v'});
  }
  if(back.length||J.rel.length||J.drop.length||J.col.length||J.log.length){
    const n=clone(S.nation);if(back.length){n.bx=(n.bx||[]).concat(back.map((b,k)=>({c:b.c,t:b.t+k,to:b.to,fr:me})));for(const b of back)n.log.unshift({t:now,k:'land',a:b.to,b:nameOf(b.to),fx:`handed a hex on ${landName(b.c)} back to ${nameOf(b.to)}.`});n.log=n.log.slice(0,60);}
    n._ld=J;commit(n);if(back.length)redrawMaps();
    if(J.col.length&&!LD.said.has('col:'+J.col.map(c=>c.key).join())){LD.said.add('col:'+J.col.map(c=>c.key).join());const tot={};for(const c of J.col)for(const [k,v] of Object.entries(c.r))tot[k]=(tot[k]||0)+v;if(ldTotal(tot))toast(`${J.col.every(c=>c.cas)?'Reparations':'Land deals'}: ${ldPayWords(tot)} paid into your stock.`);}
  }
  /* 6. instalments this nation owes: one set aside and counted a day; 7. late ones it is owed called in */
  for(const D of mine){
    if(D.st!=='done'||!D.ins)continue;const side=ldSide(D,me);
    if(D.ins.by===side){const k=D.pd+1,key='pay:'+D.id;if(k>D.ins.n||ldDue(D,now)<k||!ldReady(key))continue;
      const ek=ldKey(D.id,k);if(!ldEscOf(S.nation).some(e=>e.id===ek)){const st=stockNow(S.nation,now);if(RES.some(r=>(D.ins.r[r]||0)>num0(st[r])+1e-6)){ldWait(key,30*60e3);continue;}
        const ok=await ldSetAside(ek,D.ins.r);if(!ok){ldWait(key,60000);return;}}
      else{try{saveSoon();await flushNow();}catch(e){}}
      await ldCall(key,'ldPay',{id:D.id,k});return;}
    if(D.ins.by!==side&&D.pd<D.ins.n&&ldBehind(D,now)>LD_RULES.grace&&ldReady('call:'+D.id)){await ldCall('call:'+D.id,'ldCall',{id:D.id});return;}
  }
  /* 8. an auction this nation ran or bid at, past its end */
  for(const D of docs){if(ldSt(D,now)!=='ended'||!(D.a===me||D.bids.some(b=>b.by===me))||!ldReady('close:'+D.id))continue;await ldCall('close:'+D.id,'ldClose',{id:D.id});return;}
}
setInterval(()=>{try{ldStep();}catch(e){}},15000);
/* a finished deal into the history and the tallies, once (n.lnl) */
function ldLogIt(n,D,side,key,now){
  if(ldSeen(n).includes(key))return;n.lnl=ldSeen(n).concat(key).slice(-300);if(!Array.isArray(n.log))n.log=[];
  const os=side==='a'?'b':'a',other=ldOther(D,side),on=ldNm(D,os),gave=ldGives(D,side),gotL=ldGets(D,side),paid=ldPays(D,side),got=ldPays(D,os),insPay=D.ins&&D.ins.by===side,insGet=D.ins&&D.ins.by===os;
  const line=fx=>{n.log.unshift({t:now,k:'land',a:other||'',b:on.slice(0,60),fx:fx.slice(0,240)});n.log=n.log.slice(0,60);};
  if(key.endsWith('~x')){line(insPay?`stopped paying for ${ldHexWords(gotL.length)} ${ldWhere(gotL).replace(/<[^>]+>/g,'')} and handed the land back to ${on}.`:`called in ${on}’s instalments: ${ldHexWords(gave.length)} came back.`);return;}
  if(key.endsWith('~p')){if(insPay)gbBump(n,'ldpaid',1,now);line(insPay?`paid off its land from ${on}.`:`was paid in full by ${on} for its land.`);return;}
  if(key.endsWith('~v'))return;
  /* what a casus belli that was settled asked: no trade, so it counts for nothing */
  if(D.cas){const did=[gave.length||gotL.length?`handed over ${ldHexWords((gave.length?gave:gotL).length)} ${ldWhere(gave.length?gave:gotL).replace(/<[^>]+>/g,'')}`:'',ldTotal(D.pa)?`paid ${ldPayWords(D.pa)}`:''].filter(Boolean).join(' and ');line(side==='a'?`met ${on}’s demands: ${did}.`:`had its demands met: ${on} ${did}.`);return;}
  const where=cells=>ldWhere(cells).replace(/<[^>]+>/g,'');
  if(D.pw){line(`${[gave.length?`handed ${ldHexWords(gave.length)} ${where(gave)} back to ${on}`:'',gotL.length?`got ${ldHexWords(gotL.length)} ${where(gotL)} back from ${on}`:''].filter(Boolean).join(' and ')}, as their peace says.`);return;}
  let fx='';
  if(D.k==='auction'&&side==='b'){fx=`won ${on}’s auction for ${ldHexWords(gotL.length)} ${where(gotL)} with a bid of ${ldPayWords(D.pb)}.`;gbBump(n,'ldwin',1,now);}
  else if(D.k==='auction'){fx=`sold ${ldHexWords(gave.length)} ${where(gave)} at auction to ${on} for ${ldPayWords(D.pb)}.`;gbBump(n,'ldauc',1,now);}
  else if(gave.length&&gotL.length)fx=`swapped ${ldHexWords(gave.length)} ${where(gave)} for ${ldHexWords(gotL.length)} of ${on}’s ${where(gotL)}${ldTotal(paid)?`, paying ${ldPayWords(paid)}`:''}${ldTotal(got)?`, receiving ${ldPayWords(got)}`:''}.`;
  else if(gave.length)fx=ldTotal(got)||insGet?`${D.ro?'ransomed':'sold'} ${ldHexWords(gave.length)} ${where(gave)}${D.ds?` (the province of ${D.ds})`:''} to ${on}${ldTotal(got)?` for ${ldPayWords(got)}`:''}${insGet?`${ldTotal(got)?' and':' for'} ${ldPayWords(D.ins.r)} a day for ${D.ins.n} days`:''}.`:`gave ${ldHexWords(gave.length)} ${where(gave)} to ${on}.`;
  else fx=ldTotal(paid)||insPay?`${D.ro?'bought back':'bought'} ${ldHexWords(gotL.length)} ${where(gotL)}${D.ds?` (the province of ${D.ds})`:''} from ${on}${ldTotal(paid)?` for ${ldPayWords(paid)}`:''}${insPay?`${ldTotal(paid)?' and':' for'} ${ldPayWords(D.ins.r)} a day for ${D.ins.n} days`:''}.`:`received ${ldHexWords(gotL.length)} ${where(gotL)} as a gift from ${on}.`;
  line(fx);
  if(gave.length&&gotL.length)gbBump(n,'ldswap',1,now);
  else if(gave.length&&(ldTotal(got)||insGet))gbBump(n,'ldsell',1,now);
  else if(gave.length)gbBump(n,'ldgift',1,now);
  else if(gotL.length&&(ldTotal(paid)||insPay))gbBump(n,'ldbuy',1,now);
  if(D.ds)gbBump(n,'ldprov',1,now);
  if(D.ro)gbBump(n,'ldransom',1,now);
  if(gotL.length){gbBump(n,'ldhex',gotL.length,now);if(gotL.length>=10)gbBump(n,'ldbig',1,now);}
}

/* ── the region's listings and auctions, by hex ── */
let ldIdx=null;
function ldIndex(){
  const now=Date.now(),key=LD.rev+'|'+Math.floor(now/60000);if(ldIdx&&ldIdx.key===key)return ldIdx.m;
  const m=new Map();for(const D of LD.docs.values()){const s=ldSt(D,now);if(s!=='listed'&&s!=='open')continue;for(const c of D.ga){const a=m.get(c);if(a)a.push(D);else m.set(c,[D]);}}
  ldIdx={key,m};return m;
}
/* why this nation cannot buy listing D, or bid at auction D, or '' */
function ldBuyWhy(D,now){
  const me=myId(),T=territory(),mi=T.byId[me],ai=T.byId[D.a];
  if(D.a===me)return 'This is your own land.';
  if(ai===undefined||mi===undefined)return 'Both nations need land on the map.';
  if(atWar(me,D.a))return `You are at war with ${nameOf(D.a)}.`;
  const w=ldGiveWhy(T,ai,mi,D.ga,me);if(w)return w.replace(/<[^>]+>/g,'');
  const st=stockNow(S.nation,now),need=D.k==='auction'?{[D.cur]:ldMinBid(D)}:D.pb;
  for(const k of RES)if((need[k]||0)>num0(st[k])+1e-6)return `You need ${fmt0(need[k])} ${resName(k)}; you have ${fmt0(Math.floor(num0(st[k])))}.`;
  return '';
}
function ldListingHTML(D,now,inMap){
  const s=ldSt(D,now),why=ldBuyWhy(D,now),busy=LD.busy?' disabled':'',me=myId(),top=D.bids[D.bids.length-1];
  const head=`<b>${esc(ldNm(D,'a'))}</b>${idBadge(D.a)} ${D.k==='auction'?'auctions':'sells'} ${ldHexWords(D.ga.length)} ${ldWhere(D.ga)}${D.ds?` (the province of ${esc(D.ds)})`:''}`;
  const worth=ldWorthOf(D.ga),vr=D.k==='auction'?D.cur:(RES.find(k=>D.pb[k])||'goods');
  const price=D.k==='auction'?`${top?`Top bid <b>${fmt0(top.v)} ${esc(resName(D.cur))}</b>${top.by===me?' (yours)':''}`:`Reserve <b>${fmt0(D.res)} ${esc(resName(D.cur))}</b>`} · closes in ${esc(fmtDur(D.end-now))}`:`For <b>${esc(ldPayWords(D.pb))}</b>${D.ins?`, then ${esc(ldPayWords(D.ins.r))} a day for ${D.ins.n} days`:''}`;
  let act='';
  if(D.a===me)act=s==='listed'||(s==='open'&&!D.bids.length)?`<button type="button" class="btn ghost sm" data-act="ld-wd" data-id="${esc(D.id)}"${busy}>Withdraw</button>`:'';
  else if(D.k==='auction'){const min=ldMinBid(D);const typed=Math.round(+((LD.typed||{})[D.id])||0);act=`<label class="ld-bidf"><span class="sr-only">Your bid</span><input class="input ld-num" type="number" min="${min}" max="${LD_RULES.max}" step="1" id="ld-bid-${esc(D.id)}" value="${typed>=min?typed:min}"></label><button type="button" class="btn sm" data-act="ld-bid" data-id="${esc(D.id)}"${why?' disabled':''}${busy}>Bid</button>`;}
  else act=`<button type="button" class="btn sm" data-act="ld-buy" data-id="${esc(D.id)}"${why?' disabled':''}${busy}>Buy</button>`;
  return `<div class="ld-lst"><p>${head}. ${price}.</p><p class="hint">Land valuer: worth about ${fmt0(ldSuggest(worth,vr,now))} ${esc(resName(vr))}.${why&&D.a!==me?' '+esc(why):''}</p><div class="row">${act}${inMap?'':`<button type="button" class="btn ghost sm" data-act="ld-show" data-id="${esc(D.id)}">Show on the map</button>`}</div></div>`;
}
MAP_PANEL.push(()=>{
  const c=S.mapCell;if(c==null||c<0||LD.ed||!S.nation||S.mode!=='world'||OBS)return '';
  const T=territory(),me=myId(),mi=T.byId[me],o=T.owner[c],now=Date.now();let h='';
  for(const D of ldIndex().get(c)||[])h+=ldListingHTML(D,now,true);
  if(mi!==undefined&&o===mi&&!T.isCap[c])h+=`<div class="row"><button type="button" class="btn ghost sm" data-act="ld-start" data-c="${c}">Trade this land…</button></div>`;
  else if(mi!==undefined&&o>=0&&o!==mi&&T.list[o]&&!T.list[o].npc&&!T.list[o].hid&&!T.isCap[c]){const back=T.occ&&T.occ[c]&&T.orig[c]===mi;h+=`<div class="row"><button type="button" class="btn ghost sm" data-act="ld-ask" data-c="${c}">${back?'Buy this hex back…':'Ask to buy or swap this hex…'}</button></div>`;}
  return h?`<div class="ld-hex" style="margin-top:14px"><p class="lbl">Land deals</p>${h}</div>`:'';
});
MAP_TIP.unshift(ctx=>{
  if(ctx.kind!=='main'&&ctx.kind!=='visit')return null;
  const E=ctx.kind==='main'?LD.ed:null;if(E){if(E.ga.has(ctx.cell))return 'You give this hex';if(E.gb.has(ctx.cell))return 'You would receive this hex';return null;}
  if(!mapOpt('mp-landsale',true))return null;const L=ldIndex().get(ctx.cell);if(!L)return null;const now=Date.now();
  return L.map(D=>{const top=D.bids[D.bids.length-1];return D.k==='auction'?`At auction (${ldNm(D,'a')}): ${top?'top bid '+fmt0(top.v):'reserve '+fmt0(D.res)} ${resName(D.cur)}, closes in ${fmtDur(D.end-now)}`:`For sale by ${ldNm(D,'a')}: ${ldHexWords(D.ga.length)} for ${ldPayWords(D.pb)}`;}).join(' · ');
});
MAP_CONTROLS.push(()=>{const on=ldIndex().size>0;LD.saleShown=on;return on?`<label class="mig-tog mfx-tog"><input type="checkbox" data-mp-opt="landsale"${mapOpt('mp-landsale',true)?' checked':''}> Land for sale</label>`:'';});
MAP_LEGEND.push(()=>ldIndex().size&&mapOpt('mp-landsale',true)?'<span class="lg ld-key">Gold hatching and a flag: land for sale or at auction</span>':'');
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  const {g,s}=M,inV=c=>MAP.cx[c]>=M.x0-HEX_W&&MAP.cx[c]<=M.x1+HEX_W&&MAP.cy[c]>=M.y0-HEX_W&&MAP.cy[c]<=M.y1+HEX_W;
  const E=M.kind==='main'?LD.ed:null;
  if(E){for(const [set,col] of [[E.ga,M.col.accent],[E.gb,M.col.stamp]]){const cells=[...set].filter(inV);if(!cells.length)continue;g.globalAlpha=0.32;g.fillStyle=col;g.beginPath();for(const c of cells)hexFill(g,c,HEX_R-0.4);g.fill();g.globalAlpha=1;g.strokeStyle=col;g.lineWidth=2.4/s;g.beginPath();for(const c of cells)hexPath(g,c,HEX_R-1);g.stroke();}return;}
  if(!mapOpt('mp-landsale',true))return;const idx=ldIndex();if(!idx.size)return;
  const gold='#C9A227',done=new Set();g.strokeStyle=gold;
  for(const [c,L] of idx){if(!inV(c))continue;g.globalAlpha=0.55;g.lineWidth=1/s;g.beginPath();const x=MAP.cx[c],y=MAP.cy[c],r=HEX_R*0.62;g.moveTo(x-r,y+r*0.5);g.lineTo(x+r*0.5,y-r);g.moveTo(x-r*0.4,y+r);g.lineTo(x+r,y-r*0.4);g.stroke();
    g.globalAlpha=0.9;g.lineWidth=1.6/s;g.beginPath();hexPath(g,c,HEX_R-0.8);g.stroke();
    for(const D of L){if(done.has(D.id)||D.ga[0]!==c)continue;done.add(D.id);
      /* the sign: a post with a pennant, on the first hex of each listing */
      g.globalAlpha=1;g.lineWidth=1.4/s;g.strokeStyle=M.col.ink;g.beginPath();g.moveTo(x,y+HEX_R*0.55);g.lineTo(x,y-HEX_R*0.7);g.stroke();
      g.fillStyle=D.k==='auction'?M.col.stamp:gold;g.beginPath();g.moveTo(x,y-HEX_R*0.7);g.lineTo(x+HEX_R*0.6,y-HEX_R*0.48);g.lineTo(x,y-HEX_R*0.26);g.closePath();g.fill();g.strokeStyle=gold;}}
  g.globalAlpha=1;
}});

/* ── the Diplomacy page's Land tab ── */
function ldBadge(now){if(S.mode!=='world'||!LD.docs.size)return 0;const me=myId();let k=0;for(const D of LD.docs.values()){if(D.cas)continue;const s=ldSt(D,now);if(s==='offered'&&D.b===me)k++;if(s==='open'&&D.bids.some(b=>b.by===me)&&D.bids[D.bids.length-1].by!==me)k++;}return k;}
function ldCard(D,now){
  const me=myId(),s=ldSt(D,now),side=ldSide(D,me),busy=LD.busy?' disabled':'',acts=[];
  const lines=[ldSideWords(D,'a',me),D.b?ldSideWords(D,'b',me):''].filter(Boolean);
  if(s==='offered'&&D.b===me){acts.push(`<button type="button" class="btn sm" data-act="ld-yes" data-id="${esc(D.id)}"${busy}>${ldTotal(D.pb)?`Accept and pay ${esc(ldPayWords(D.pb))}`:'Accept'}</button>`,`<button type="button" class="btn ghost sm" data-act="ld-no" data-id="${esc(D.id)}"${busy}>Decline</button>`);}
  if((s==='offered'||s==='listed'||(s==='open'&&!D.bids.length))&&D.a===me)acts.push(`<button type="button" class="btn ghost sm" data-act="ld-wd" data-id="${esc(D.id)}"${busy}>Withdraw</button>`);
  if(s==='done'&&D.ins&&D.pd<D.ins.n&&D.ins.by===side)acts.push(`<button type="button" class="btn ghost sm" data-act="ld-stop" data-id="${esc(D.id)}"${busy}>Stop paying (the land goes back)</button>`);
  acts.push(`<button type="button" class="btn ghost sm" data-act="ld-show" data-id="${esc(D.id)}">Show on the map</button>`);
  const why=s==='offered'&&D.b===me?ldAnswerWhy(D,now):'';
  return `<li class="dpt-i bd-card ld-card"><div class="bd-card-h"><span class="bd-mini">${ldMiniSVG(D,120,80)}</span><div><p class="eyebrow">${esc(ldKindWord(D))}</p><b>${D.a===me?(D.b?`With ${esc(ldNm(D,'b'))}`:'Your land'):`From ${esc(ldNm(D,'a'))}`}</b>${lines.map(t=>`<p>${t}.</p>`).join('')}<p class="hint">${ldStatusWords(D,now,me)}${ldTotal(ldPays(D,side==='a'?'b':'a'))&&side?` You receive ${esc(ldPayWords(ldNetPay(ldPays(D,side==='a'?'b':'a'))))} after stamp duty.`:''}</p>${why?`<p class="err">${esc(why)}</p>`:''}</div></div><div class="row">${acts.join('')}</div></li>`;
}
/* why this nation cannot accept offer D now, or '' */
function ldAnswerWhy(D,now){
  const me=myId(),T=territory(),mi=T.byId[me],ai=T.byId[D.a];
  if(ai===undefined||mi===undefined)return 'Both nations need land on the map.';
  const ro=(ldRansom(T,ai,mi,D.ga)||!D.ga.length)&&(ldRansom(T,mi,ai,D.gb)||!D.gb.length);
  if(atWar(me,D.a)&&!ro)return `You are at war with ${nameOf(D.a)}: only a ransom can be agreed.`;
  const swap=D.k==='deal'&&D.ga.length>0&&D.gb.length>0;
  const w=ldGiveWhy(T,mi,ai,D.gb,me,swap)||ldGiveWhy(T,ai,mi,D.ga,me,swap);if(w)return w.replace(/<[^>]+>/g,'');
  const st=stockNow(S.nation,now);for(const k of RES)if((D.pb[k]||0)>num0(st[k])+1e-6)return `You need ${fmt0(D.pb[k])} ${resName(k)} to pay; you have ${fmt0(Math.floor(num0(st[k])))}.`;
  return '';
}
function ldTab(now){
  if(S.mode!=='world')return '<p class="muted">Land deals need the online game.</p>';
  /* a counter-offer to a casus belli is answered in the war office; once settled, its land and payments show here */
  const me=myId(),all=[...LD.docs.values()].filter(D=>!D.cas||D.at).sort((a,b)=>b.t-a.t);
  const toMe=all.filter(D=>ldSt(D,now)==='offered'&&D.b===me);
  const mineOpen=all.filter(D=>D.a===me&&['offered','listed','open','ended'].includes(ldSt(D,now)));
  const going=all.filter(D=>(D.a===me||D.b===me)&&(D.st==='agreed'||(D.st==='done'&&D.ins&&D.pd<D.ins.n)));
  const market=all.filter(D=>D.a!==me&&['listed','open'].includes(ldSt(D,now)));
  const past=all.filter(D=>(D.a===me||D.b===me)&&!toMe.includes(D)&&!mineOpen.includes(D)&&!going.includes(D)&&now-(D.vt||D.dt||D.at||D.t)<LD_RULES.keep).slice(0,8);
  const sec=(t,L,f,empty)=>`<section class="section ld-sec"><h2 class="h2">${t}</h2>${L.length?`<ul class="dpt-l">${L.map(f).join('')}</ul>`:empty?`<p class="muted">${empty}</p>`:''}</section>`;
  const mk=D=>`<li class="dpt-i bd-card ld-card"><div class="bd-card-h"><span class="bd-mini">${ldMiniSVG(D,120,80)}</span><div>${ldListingHTML(D,now,false)}</div></div></li>`;
  return `${LD.msg?`<p class="war-msg">${esc(LD.msg)}</p>`:''}
    ${toMe.length?sec('Offered to you',toMe,D=>ldCard(D,now)):''}
    ${going.length?sec('Being handed over and paid',going,D=>ldCard(D,now)):''}
    ${sec('Your offers, listings and auctions',mineOpen,D=>ldCard(D,now),'None open. Select a hex of yours on the map and choose <b>Trade this land</b>, or a neighbour’s hex and <b>Ask to buy or swap</b>.')}
    ${sec('Land market',market,mk,'No land is for sale in the region just now.')}
    ${past.length?sec('Your recent land deals',past,D=>ldCard(D,now)):''}
    <section class="section"><div class="row"><button type="button" class="btn ghost" data-act="ld-new">Draw a land deal on the map</button><button type="button" class="btn ghost" data-act="ld-prices">Land prices in the region</button></div>
    <p class="hint">Land changes hands for stock, for other land or as a gift. The price is set aside from the payer’s stock until the land has moved; stamp duty takes a tenth of every payment. Land must touch the nation it goes to, and no capital, city or region wonder’s site can change hands. Nations at war deal only in ransoms of land taken in war.</p></section>`;
}

/* ── clicks and fields ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="ld-"]');if(!el||!S.nation)return;
  const a=el.dataset.act,id=el.dataset.id||'',D=id?LD.docs.get(id):null,now=Date.now();
  if(a==='ld-start'){const c=+el.dataset.c;if(c>=0)ldOpen(ldNew('',[c],[]));return;}
  if(a==='ld-ask'){const c=+el.dataset.c,T=territory(),o=T.owner[c];if(c>=0&&o>=0&&T.list[o])ldOpen(ldNew(T.list[o].id,[],[c]));return;}
  if(a==='ld-new'){ldOpen(ldNew('',[],[]));return;}
  if(a==='ld-ed-x'){LD.ed=null;LD.msg='';updateMapPanel();redrawMaps();return;}
  if(a==='ld-prov'){const E=LD.ed,P=E&&ldProvOf(E);if(!P)return;for(const c of P.ok)if(E.ga.size<LD_RULES.hexes)E.ga.add(c);E.ds=P.whole&&P.cells.every(c=>E.ga.has(c))?P.nm:'';updateMapPanel();redrawMaps();return;}
  if(a==='ld-suggest'){const E=LD.ed;if(!E)return;const D=ldDraftDeal(E),wa=ldWorthOf(D.ga),wb=ldWorthOf(D.gb);
    if(E.k==='auction'){E.res=Math.max(1,Math.round(ldSuggest(Math.max(0,wa-wb),E.cur,now)*0.75));}
    else{const v=ldSuggest(Math.abs(wa-wb),E.vr,now);if(wa>=wb){E.pb={[E.vr]:Math.min(LD_RULES.max,v)};E.pa={};}else{E.pa={[E.vr]:Math.min(LD_RULES.max,v)};E.pb={};}}
    updateMapPanel();return;}
  if(a==='ld-send'){ldSend();return;}
  if(a==='ld-yes'||a==='ld-buy'){if(D)ldTake(id);return;}
  if(a==='ld-no'){ldAct('ldAnswer',{id,yes:false},()=>toast('Declined.'));return;}
  if(a==='ld-wd'){ldAct('ldWithdraw',{id},()=>toast('Withdrawn.'));return;}
  if(a==='ld-bid'){const f=document.getElementById('ld-bid-'+id),v=Math.round(+(f&&f.value)||0);if(!D)return;if(!(v>=ldMinBid(D))){toast(`The next bid must be at least ${fmt0(ldMinBid(D))}.`);return;}ldBidNow(id,v);return;}
  if(a==='ld-stop'){if(!D)return;if(!confirm(`Stop paying for this land? It goes back to ${ldNm(D,D.ins&&D.ins.by==='a'?'b':'a')}, and what you have paid stays paid.`))return;ldAct('ldCall',{id},()=>{toast('Payments stopped. The land goes back.');setTimeout(()=>{try{ldStep();}catch(e){}},400);});return;}
  if(a==='ld-show'){if(!D)return;const c=D.ga[0]??D.gb[0];LD.view=id;if(c!=null){S.mapCell=c;centerMain(c,NEAR_Z/2);}go('map');return;}
  if(a==='ld-prices'){S.statsFor=null;S.statsTab='landp';S.statsKeep=true;go('stats');return;}
});
document.addEventListener('change',e=>{
  const t=e.target,E=LD.ed;if(!t||!E)return;
  if(t.id==='ld-with'){const v=t.value;if(v==='@list'||v==='@auction'){E.k=v.slice(1);E.to='';E.gb.clear();E.pa={};if(E.k==='auction')E.ins=false;}else{E.k='deal';if(v!==E.to){E.to=v;E.gb.clear();}}updateMapPanel();redrawMaps();return;}
  if(t.dataset&&t.dataset.ldPay){ldKeepPay(t,E);updateMapPanel();return;}
  if(t.id==='ld-ins'){E.ins=!!t.checked;updateMapPanel();return;}
  if(t.id==='ld-insn'){const v=+t.value;E.insN=LD_RULES.days.includes(v)?v:LD_RULES.days[0];return;}
  if(t.id==='ld-vr'){E.vr=RES.includes(t.value)?t.value:'goods';updateMapPanel();return;}
  if(t.id==='ld-cur'){E.cur=RES.includes(t.value)?t.value:'goods';updateMapPanel();return;}
  if(t.id==='ld-res'){E.res=clamp(Math.round(+t.value||0),0,LD_RULES.max);updateMapPanel();return;}
  if(t.id==='ld-hours'){const v=+t.value;E.hours=LD_RULES.hours.includes(v)?v:LD_RULES.hours[0];return;}
});
/* a price or reserve being typed goes into the editor's record with each keystroke, without drawing the panel again. Kept
   only on change, it was lost when a land update drew the panel again between the typing and the change (the fields are
   drawn from the record): the land test's listing went out with no price and Send stayed disabled, CI 5 Dec 2026 */
function ldKeepPay(t,E){const k=t.dataset.res,w=t.dataset.ldPay,v=clamp(Math.round(+t.value||0),0,w==='ins'?LD_RULES.perDay:LD_RULES.max),o=w==='ins'?E.insR:w==='pa'?E.pa:E.pb;if(v)o[k]=v;else delete o[k];}
document.addEventListener('input',e=>{
  const t=e.target,E=LD.ed;if(!t||!E)return;
  if(t.dataset&&t.dataset.ldPay)ldKeepPay(t,E);
  else if(t.id==='ld-res')E.res=clamp(Math.round(+t.value||0),0,LD_RULES.max);
});

/* ── the bell, the region's happenings, the history and the Statistics page's land prices ── */
NOTIF_SOURCES.push((n,now)=>{
  const me=myId(),out=[];if(!LD.docs.size)return out;const k='land',kl='Land deals',go='diplomacy';
  for(const D of LD.docs.values()){if(D.cas||D.pw)continue;const s=ldSt(D,now),side=ldSide(D,me);
    if(s==='offered'&&D.b===me)out.push({t:D.t,k,kl,go,txt:`${ldNm(D,'a')} offers you a land deal (${ldKindWord(D).toLowerCase()}). See it on the Diplomacy page’s Land tab.`});
    if(D.st==='agreed'&&D.a===me&&D.at)out.push({t:D.at,k,kl,go,txt:D.k==='auction'?`${ldNm(D,'b')} won your auction with ${ldPayWords(D.pb)}. The land is being handed over.`:`${ldNm(D,'b')} ${D.k==='list'?'bought your land':'accepted your land deal'}. The land is being handed over.`});
    if(s==='open'&&side!=='a'&&D.bids.some(b=>b.by===me)){const top=D.bids[D.bids.length-1];if(top.by!==me)out.push({t:top.t,k,kl,go,txt:`${top.bn||nameOf(top.by)} outbid you at ${ldNm(D,'a')}’s auction: ${fmt0(top.v)} ${resName(D.cur)}.`});}
    if(D.st==='done'&&D.ins&&D.ins.by===side&&ldBehind(D,now)>0)out.push({t:D.dt+(D.pd+1)*DAY,k,kl,go,txt:`An instalment for land from ${ldNm(D,side==='a'?'b':'a')} is late: ${ldPayWords(D.ins.r)} a day. More than ${LD_RULES.grace} late, the land goes back.`});
    if(D.st==='default'&&side&&now-D.vt<7*DAY)out.push({t:D.vt,k,kl,go,txt:D.ins&&D.ins.by===side?`Your instalments to ${ldNm(D,side==='a'?'b':'a')} were called in: the land goes back.`:`${ldNm(D,side==='a'?'b':'a')}’s instalments were called in: the land comes back to you.`});
    if(D.st==='void'&&side&&D.at&&now-D.vt<7*DAY&&(D.why==='lost'||D.why==='late'))out.push({t:D.vt,k,kl,go,txt:`A land deal with ${ldNm(D,side==='a'?'b':'a')} was called off: ${D.why==='lost'?'a hex could no longer be handed over':'the land was not handed over in time'}. Payments go back.`});}
  return out;
});
/* one line for a finished deal, told from its offerer's side */
function ldHapText(D,nm){
  const on=esc(ldNm(D,'b')),la=D.ga.length,lb=D.gb.length,pay=r=>esc(ldPayWords(r));
  if(D.cas)return `${nm} met ${on}’s demands: it ${[la?`handed over ${ldHexWords(la)} ${ldWhere(D.ga)}`:'',ldTotal(D.pa)?`paid ${pay(D.pa)}`:''].filter(Boolean).join(' and ')}.`;
  if(D.pw)return `${[la?`${nm} handed ${ldHexWords(la)} ${ldWhere(D.ga)} back to ${on}`:'',lb?`${on} handed ${ldHexWords(lb)} ${ldWhere(D.gb)} back to ${nm}`:''].filter(Boolean).join(', and ')}, as their peace says.`;
  if(D.k==='auction')return `${on} won ${nm}’s auction for ${ldHexWords(la)} ${ldWhere(D.ga)} with a bid of ${pay(D.pb)}.`;
  if(la&&lb)return `${nm} and ${on} swapped land: ${ldHexWords(la)} ${ldWhere(D.ga)} for ${ldHexWords(lb)} ${ldWhere(D.gb)}.`;
  const ins=D.ins?` and ${pay(D.ins.r)} a day for ${D.ins.n} days`:'';
  if(la)return ldTotal(D.pb)||D.ins?`${nm} ${D.ro?'gave back':'sold'} ${ldHexWords(la)} ${ldWhere(D.ga)}${D.ds?`, the whole province of ${esc(D.ds)},`:''} to ${on}${ldTotal(D.pb)?` for ${pay(D.pb)}`:''}${ldTotal(D.pb)?ins:ins.replace(' and',' for')}.`:`${nm} gave ${ldHexWords(la)} ${ldWhere(D.ga)} to ${on}.`;
  return ldTotal(D.pa)||D.ins?`${nm} ${D.ro?'bought back':'bought'} ${ldHexWords(lb)} ${ldWhere(D.gb)}${D.ds?`, the whole province of ${esc(D.ds)},`:''} from ${on}${ldTotal(D.pa)?` for ${pay(D.pa)}`:''}${ldTotal(D.pa)?ins:ins.replace(' and',' for')}.`:`${on} gave ${ldHexWords(lb)} ${ldWhere(D.gb)} to ${nm}.`;
}
HAP_SOURCES.push((x,now)=>{
  const out=[];if(!LD.docs.size)return out;const id=x.me?myId():x.id,nm=nationLink(x.id,x.n.name,x.me);
  for(const D of LD.docs.values()){if(D.a!==id)continue;
    if((D.st==='done'||D.st==='default')&&now-D.dt<30*DAY)out.push({t:D.dt,txt:ldHapText(D,nm)});
    if(D.st==='default'&&now-D.vt<30*DAY)out.push({t:D.vt,txt:`The instalments for land between ${nm} and ${esc(ldNm(D,'b'))} were called in, and the land went back.`});}
  return out;
});
logLine=(f=>function(l,n,id){return l&&l.k==='land'?`${n.name} ${l.fx||'traded land.'}`:f.apply(this,arguments);})(logLine);
{const i=STAT_TABS.findIndex(t=>t[0]==='trends');STAT_TABS.splice(i<0?STAT_TABS.length:i+1,0,['landp','Land prices']);const g=ST_GROUPS.find(g=>g[0]==='eco');if(g&&!g[2].includes('landp'))g[2].push('landp');}
fpStats=(f=>function(tab,body,x,A){if(tab==='landp')return ldPricesTab();return f.apply(this,arguments);})(fpStats);
function ldPricesTab(){
  if(S.mode!=='world')return `<div class="empty"><p class="empty-h">Land prices</p><p>Land is traded in the online game.</p></div>`;
  const now=Date.now(),L=[...LD.docs.values()].filter(D=>!D.cas&&!D.pw&&(D.st==='done'||D.st==='default')&&now-D.dt<30*DAY).sort((a,b)=>b.dt-a.dt);
  const paid=D=>{const la=D.ga.length,lb=D.gb.length;if(la&&!lb)return {h:la,v:ldValue(D.pb)+(D.ins?ldValue(D.ins.r)*D.ins.n:0)-ldValue(D.pa),r:D.pb};if(lb&&!la)return {h:lb,v:ldValue(D.pa)+(D.ins?ldValue(D.ins.r)*D.ins.n:0)-ldValue(D.pb),r:D.pa};return {h:la+lb,v:0,r:{}};};
  const sales=L.map(D=>({D,...paid(D)})).filter(x=>x.v>0),hexes=L.reduce((s,D)=>s+D.ga.length+D.gb.length,0);
  const per=sales.length?sales.reduce((s,x)=>s+x.v,0)/sales.reduce((s,x)=>s+x.h,0):0,M=ldMarket(now),open=[...LD.docs.values()].filter(D=>['listed','open'].includes(ldSt(D,now)));
  const top=sales.slice().sort((a,b)=>b.v-a.v)[0];
  const fig=(v,l)=>`<div class="sb-fig"><b>${v}</b><span>${l}</span></div>`;
  return `<section class="section"><h2 class="h2">Land prices in ${esc(REGION)}</h2><p class="hint">Every land deal finished in the region in the last 30 days. Prices are counted in goods at today’s market prices (each resource by how scarce it is in the region).</p>
    <div class="ld-figs">${fig(fmt0(L.length),'deals done')}${fig(fmt0(hexes),'hexes changed hands')}${fig(sales.length?fmt0(per/ldPrice('goods')):'–','goods a hex, on average')}${fig(fmt0(open.length),'on the market now')}</div>
    <p>${M.n>=3?`Buyers have paid about ${Math.round(M.f*100)}% of what the land valuer reckons land is worth, so the valuer’s suggestions are scaled to match.`:'Once three sales have been made, the land valuer’s suggestions follow what buyers really pay.'}${top?` The dearest deal: ${ldHapText(top.D,esc(ldNm(top.D,'a')))}`:''}</p></section>
    ${L.length?`<section class="section"><h2 class="h2">Recent deals</h2><ul class="dpt-l">${L.slice(0,15).map(D=>`<li class="dpt-i"><span class="hint">${esc(fmtDate(D.dt))}</span> ${ldHapText(D,esc(ldNm(D,'a')))}</li>`).join('')}</ul></section>`:''}`;
}
HELP_EXT.push({k:'landdeals',t:'Land deals',body:()=>`<p>Land can change hands between players of a region: sold for stock, swapped for other land (evenly or not, with stock on top), given as a gift, or bought back after a war. Select a hex of yours on the map and choose <b>Trade this land</b>, or another player’s hex and <b>Ask to buy or swap</b>; select more hexes on the map, say what each side pays, and offer it. <b>Add the whole province</b> takes every hex of one of your provinces at once. You can also list land on the region’s land market at a price anyone whose land touches it may pay, or put it up for auction for ${list(LD_RULES.hours.map(h=>h+' hours'))}: a bid must beat the last by ${Math.round(LD_RULES.raise*100)}%, and a bid in the last ten minutes keeps it open ten minutes more.</p>
  <p>What a nation pays is set aside from its stock as soon as it offers, accepts or bids, and goes back if the deal falls through. Once a deal is agreed, each side hands over its own land within ${LD_RULES.settle/DAY} days; then each side is paid. Stamp duty takes ${Math.round(LD_RULES.duty*100)}% of every payment. Land can also be paid for over ${list(LD_RULES.days.map(d=>d+' days'))}, a day at a time: more than ${LD_RULES.grace} payments late, the deal is called in and the land goes back, and what was paid stays paid.</p>
  <p>Land must touch the nation it goes to (each hex next to its land, or next to another hex of the deal), except when both sides swap land; swaps may include islands and other land away from the recipient. A capital, a hex with a city, and the site of a region wonder cannot change hands, and no deal may cut a nation’s land off from its capital. Nations at war deal only in ransoms: land taken in war going back to its nation. The <b>land valuer</b> suggests a price from what the land yields (food, timber, iron, oil, an iron deposit, a river, a coast, a site) and what buyers in the region have paid lately. Up to ${LD_RULES.open} deals open at once, ${LD_RULES.hexes} hexes a side. The Statistics page’s <b>Land prices</b> tab shows the region’s recent deals.</p>`});

/* for the browser test (test/land-e2e.mjs) */
function ldProbe(){return {LD,LD_RULES,ldSt,ldIndex,ldStep,ldNew,ldOpen,ldProblems,ldDraftDeal,ldGiveWhy,ldTouches,ldCuts,ldWorthOf,ldSuggest,ldMarket,ldBuyWhy,ldAnswerWhy,ldEscOf,ldGot,ldSeen,
  held:id=>{const T=territory(),i=T.byId[id],out=[];if(i===undefined)return out;const cities=ldCityCells(T.list[i].n);for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&!T.isCap[c]&&!cities.has(c))out.push(c);return out;},
  /* hexes of nation id that touch nation to's land, giving which cuts nothing off */
  border:(id,to,k)=>{const T=territory(),i=T.byId[id],j=T.byId[to];if(i===undefined||j===undefined)return [];const cities=ldCityCells(T.list[i].n),out=[];
    for(let c=0;c<MAP.N&&out.length<(k||1);c++){if(T.owner[c]!==i||T.isCap[c]||cities.has(c))continue;let nb=false;for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&T.owner[v]===j)nb=true;}if(nb&&!ldCuts(T,i,[c]))out.push(c);}return out;},
  owner:c=>{const T=territory(),o=T.owner[c];return o>=0?T.list[o].id:'';},
  /* the free land nearest nation id's capital where a nation may settle, and settling there (a neighbour for the test) */
  near:id=>{const T=territory(),i=T.byId[id];if(i===undefined)return -1;const cap=T.list[i].cap;let best=-1,bd=1e9;for(let c=0;c<MAP.N;c++){if(MAP.T[c]<2||MAP.T[c]===4||T.owner[c]>=0||MAP.comp[c]!==MAP.comp[cap])continue;const d=hexDist(c,cap);if(d<bd&&!pickProblem(c,T)){bd=d;best=c;}}return best;},
  settleAt:c=>{S.mapPick=c;settle();return cellOf(S.nation.loc);},
  /* claim the free hex of this nation's frontier nearest nation to's land (to make the two neighbours); -1 when none */
  reach:to=>{const T=territory(),j=T.byId[to];if(j===undefined||landCredits(S.nation)<1)return -1;const dist=new Int32Array(MAP.N).fill(-1),q=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===j){dist[c]=0;q.push(c);}
    for(let h=0;h<q.length;h++){const c=q[h];for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&dist[v]<0){dist[v]=dist[c]+1;q.push(v);}}}
    let best=-1;for(const c of claimFrontier(T))if(dist[c]>0&&(best<0||dist[c]<dist[best]))best=c;if(best<0)return -1;writeClaims([best],'test claim');return best;},
  stock:()=>stockNow(S.nation,Date.now()),ui:()=>{updateMapPanel();redrawMaps();}};}

/* ── achievements ── */
achDef('dip','dip-ldsell','b','Sold!','Sell land to another nation for a price.',1,x=>aT(x,'ldsell'),{mp:1});
achDef('dip','dip-ldbuy','b','Real Estate','Buy land from another nation.',1,x=>aT(x,'ldbuy'),{mp:1});
achDef('dip','dip-ldswap','b','Even Stevens','Swap land with another nation in a land deal.',1,x=>aT(x,'ldswap'),{mp:1});
achDef('dip','dip-ldgift','b','With Our Compliments','Give land to another nation as a gift.',1,x=>aT(x,'ldgift'),{mp:1});
achDef('dip','dip-ldprov','s','A Province Changes Hands','Sell or buy a whole province in one deal.',1,x=>aT(x,'ldprov'),{mp:1});
achDef('dip','dip-ldwin','s','Going, Going, Gone','Win an auction for land.',1,x=>aT(x,'ldwin'),{mp:1});
achDef('dip','dip-ldauc','b','Under the Hammer','Sell land at auction.',1,x=>aT(x,'ldauc'),{mp:1});
achDef('dip','dip-ldransom','s','Ransom','Buy back land taken from you in war, or sell such land back.',1,x=>aT(x,'ldransom'),{mp:1});
achDef('dip','dip-ldbig','g','The Great Purchase','Receive 10 or more hexes in a single land deal.',1,x=>aT(x,'ldbig'),{mp:1});
achDef('dip','dip-ldbaron','s','Land Baron','Receive 25 hexes in land deals.',25,x=>aT(x,'ldhex'),{mp:1});
achDef('dip','dip-ldpaid','b','On Credit','Pay off land bought in instalments.',1,x=>aT(x,'ldpaid'),{mp:1});

